export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type MissionKind = 'zero-pair' | 'abs-exact' | 'abs-compare' | 'abs-distance';

export interface GateChoice {
  elevation: number; // -26 to +26
  label: string;     // Displayed badge text (e.g. "-14m" or "16m")
  isCorrect: boolean;
}

export interface MathMission {
  id: number;
  kind: MissionKind;
  prompt: string;
  subPrompt: string;
  explanation: string;
  /** For zero-pair: first beacon elevation to survey before matching its opposite */
  firstElevation?: number;
  /** Reference elevations highlighted on the vertical depth gauge */
  referenceElevations: number[];
  /** Target elevation (for zero-pair or abs-exact) */
  targetElevation?: number;
  /** 3 passage choices (1 correct, 2 distractors) */
  choices: GateChoice[];
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  missionsCompletedTotal: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  shieldActive: boolean;
  streak: number;
  bestStreak: number;
  missionIndex: number;
  totalMissions: number;
  missionKind: MissionKind | null;
  missionPrompt: string;
  sonarCooldown: number;
  player: {
    x: number;
    y: number;
    elevation: number;
    vy: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  triggerSonar(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
