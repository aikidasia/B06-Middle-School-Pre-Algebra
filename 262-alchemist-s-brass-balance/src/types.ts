export type EquationKind = 'add' | 'mul';

export interface PuzzleDef {
  id: number;
  kind: EquationKind;
  /** Number of mystery pouches (x) on the left pan initially */
  pouches: number;
  /** Number of known grams on the left pan initially */
  leftGrams: number;
  /** Number of known grams on the right pan initially */
  rightGrams: number;
  /** The true value of x */
  solution: number;
  /** Suggested subtraction buttons to display on the brass tray */
  subOptions: number[];
  /** Suggested division buttons to display on the brass tray */
  divOptions: number[];
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface PanState {
  leftPouches: number;
  leftGrams: number;
  rightPouches: number;
  rightGrams: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  coins: number;
  bestScore: number;
  lives: number;
  level: number;
  totalLevels: number;
  equation: string;
  mistakesOnPuzzle: number;
  perfectSolves: number;
  hintVisible: boolean;
  isAnimating: boolean;
  pans: PanState;
  player: {
    x: number;
    y: number;
  };
}

export interface SaveData {
  schemaVersion: number;
  bestCoins: number;
  puzzlesCompleted: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  applySubtract(amount: number): void;
  applyDivide(divisor: number): void;
  triggerOneSideMistake(side: 'left' | 'right'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
