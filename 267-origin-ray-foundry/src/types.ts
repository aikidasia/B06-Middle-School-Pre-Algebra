export interface Point2D {
  x: number;
  y: number;
}

export type RepresentationType = 'table' | 'equation' | 'mixed';

export type FaultReason = 'none' | 'y_intercept' | 'curve' | 'inconsistent_ratio';

export interface MachineProblem {
  id: string;
  wave: number;
  representation: RepresentationType;
  isProportional: boolean;
  /** True constant of proportionality k = y/x when isProportional is true; null otherwise. */
  k: number | null;
  /** Human-readable fraction or decimal string for k (e.g. "2", "1.5", "2/3"). */
  kLabel: string;
  /** Formatted equation string when shown (e.g. "y = 1.5x", "y = 2x + 3"). */
  equationText: string | null;
  /** Plotted coordinate pairs on the 0..12 blueprint grid. */
  points: Point2D[];
  /** Diagnostic fault category for educational feedback. */
  faultReason: FaultReason;
  /** Concise feedback explanation shown after resolution. */
  explanation: string;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  maxStreak: number;
  wave: number;
  unitInWave: number;
  unitsPerWave: number;
  machinesCleared: number;
  attempts: number;
  correctCount: number;
  muted: boolean;
  player: {
    x: number;
    y: number;
    aimAngleRad: number;
    aimSlope: number;
  };
  currentMachine: {
    id: string;
    isProportional: boolean;
    k: number | null;
    representation: RepresentationType;
  } | null;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  fireAt(gridX: number, gridY: number): void;
  rejectCurrent(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
