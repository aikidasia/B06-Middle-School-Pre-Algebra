export interface GridPoint {
  x: number;
  y: number;
}

export type MissionKind =
  | 'plot'
  | 'reflect'
  | 'distance_plot'
  | 'distance_measure'
  | 'comet';

export type ReflectionAxis = 'x' | 'y';
export type CardinalDir = 'left' | 'right' | 'up' | 'down';

export interface Mission {
  id: string;
  phase: 1 | 2 | 3;
  kind: MissionKind;
  /** Target point to plot (for plot, reflect, distance_plot, comet). */
  target?: GridPoint;
  /** Source / anchor beacon already on the grid (for reflect, distance_plot, distance_measure). */
  anchor?: GridPoint;
  /** Second beacon already on the grid (for distance_measure). */
  secondBeacon?: GridPoint;
  /** Reflection axis (for reflect). */
  axis?: ReflectionAxis;
  /** Movement direction & distance (for distance_plot). */
  direction?: CardinalDir;
  distance?: number;
  /** Candidate choices (for distance_measure). */
  choices?: number[];
  /** Countdown duration in seconds (for comet). */
  timeLimit?: number;
  /** HTML-formatted mission prompt for the HUD ribbon. */
  promptHtml: string;
  /** Plain-text mission prompt for state inspection. */
  promptText: string;
  /** Short badge label. */
  tag: string;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export interface SurveyStats {
  score: number;
  streak: number;
  bestStreak: number;
  shield: number; // 0..100
  attempts: number;
  correct: number;
  cometsCaught: number;
  cometsTotal: number;
  missionIndex: number; // 0-based core mission index
  totalMissions: number;
  victory: boolean;
}

export interface SavedRecords {
  highScore: number;
  bestAccuracy: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  shield: number;
  streak: number;
  phase: number;
  missionIndex: number;
  totalMissions: number;
  activeMissionKind: MissionKind | null;
  activePrompt: string;
  target: GridPoint | null;
  distanceAnswer: number | null;
  player: { x: number; y: number };
  cometActive: boolean;
  cometTimeLeft: number;
  accuracy: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startSurvey(): void;
  plotCoord(x: number, y: number): boolean;
  answerDistance(val: number): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
