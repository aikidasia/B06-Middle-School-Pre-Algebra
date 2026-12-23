export type ScreenState = 'title' | 'playing' | 'gameover';

export type PlotMode = 'amber' | 'cyan' | 'dispatch';

export type SolutionType = 'unique' | 'no_solution' | 'infinite';

export interface GridPoint {
  x: number;
  y: number;
}

/**
 * Linear equation stored in canonical form: a*x + b*y = c
 * plus slope-intercept metadata for hints and human-readable display.
 */
export interface LinearEquation {
  display: string;
  a: number;
  b: number;
  c: number;
  yIntercept: number; // integer y-intercept on [-6, 6]
  slopeText: string;  // e.g. "1", "-2/3", "0"
  samplePoint: GridPoint; // a second clean integer point on the line
}

export interface MissionConfig {
  id: number;
  codename: string;
  amber: LinearEquation;
  cyan: LinearEquation;
  solutionType: SolutionType;
  intersection: GridPoint | null;
}

export interface FeedbackState {
  text: string;
  kind: 'success' | 'error' | 'info';
}

export interface GameStateSnapshot {
  screen: ScreenState;
  missionIndex: number;
  missionCount: number;
  missionCodename: string;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  rescuesCompleted: number;
  victory: boolean;
  mode: PlotMode;
  amberPoints: GridPoint[];
  cyanPoints: GridPoint[];
  amberEquation: string;
  cyanEquation: string;
  hintActive: boolean;
  resolving: boolean;
  feedback: FeedbackState | null;
  player: {
    x: number;
    y: number;
    mode: PlotMode;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMission(): void;
  plotGridPoint(x: number, y: number): void;
  flagSpecial(type: 'no_solution' | 'infinite'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
