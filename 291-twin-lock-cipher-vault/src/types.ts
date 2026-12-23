export type VariableName = 'x' | 'y';
export type StrategyMode = 'elimination' | 'substitution';
export type PuzzlePhase = 'reduce' | 'solve_first' | 'back_sub' | 'unlocked';
export type GameScreen = 'title' | 'playing' | 'level_clear' | 'victory' | 'gameover';

export interface LinearEquation {
  /** Coefficient of x */
  a: number;
  /** Coefficient of y */
  b: number;
  /** Constant term on RHS: a*x + b*y = c */
  c: number;
  /** Optional hint to display this row pre-isolated (e.g. y = 2x + 1) */
  preIsolated?: VariableName;
}

export interface VaultLevel {
  id: number;
  roman: string;
  name: string;
  subtitle: string;
  eqA: LinearEquation;
  eqB: LinearEquation;
  solX: number;
  solY: number;
  timeLimit: number;
  /** Seconds between voltage surges in Phase 1 (0 = no surges) */
  surgeInterval: number;
  recommended: StrategyMode;
}

export interface IsolatedExpression {
  sourceRow: 'A' | 'B';
  variable: VariableName;
  otherVar: VariableName;
  /** variable = coeffOther * otherVar + constant */
  coeffOther: number;
  constant: number;
  /** Formatted right-hand expression e.g. "2x + 1" */
  exprText: string;
}

export interface ReducedEquation {
  variable: VariableName;
  coeff: number;
  rhs: number;
  /** Optional intermediate step shown on substitution */
  expansionSteps?: string[];
  method: StrategyMode;
}

export interface BackSubState {
  sourceRow: 'A' | 'B';
  knownVar: VariableName;
  knownVal: number;
  targetVar: VariableName;
  targetCoeff: number;
  targetRhs: number;
  substitutedText: string;
  simplifiedText: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  levelIndex: number;
  levelCount: number;
  levelName: string;
  score: number;
  streak: number;
  lives: number;
  timeLeft: number;
  timeLimit: number;
  strategy: StrategyMode;
  phase: PuzzlePhase;
  eqA: LinearEquation;
  eqB: LinearEquation;
  multA: number;
  multB: number;
  solvedX: number | null;
  solvedY: number | null;
  surgeWarning: boolean;
  surgeCount: number;
  player: {
    x: number;
    y: number;
    phase: PuzzlePhase;
    strategy: StrategyMode;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  triggerSurge?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
