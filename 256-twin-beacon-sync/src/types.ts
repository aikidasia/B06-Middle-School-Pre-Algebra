export type ShiftMode = 'lcm' | 'gcf';

export type GameModeOption = 'mixed' | 'lcm' | 'gcf';

export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type VennRegion = 'left' | 'shared' | 'right';

export interface FactorToken {
  id: string;
  prime: number;
  region: VennRegion;
}

export interface VennData {
  a: number;
  b: number;
  leftOnly: FactorToken[];
  shared: FactorToken[];
  rightOnly: FactorToken[];
  allTokens: FactorToken[];
}

export interface ShiftPuzzle {
  shiftNumber: number;
  mode: ShiftMode;
  a: number;
  b: number;
  answer: number;
  maxDial: number;
  timeLimit: number;
  venn: VennData;
  flavorTitle: string;
}

export interface AttemptResult {
  correct: boolean;
  status: 'harmony' | 'packed' | 'too_late' | 'too_small' | 'phase_mismatch' | 'leftovers';
  headline: string;
  detail: string;
  westActive?: boolean;
  eastActive?: boolean;
  westRem?: number;
  eastRem?: number;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  totalShiftsCleared: number;
  preferredMode: GameModeOption;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  streak: number;
  shiftNumber: number;
  totalShifts: number;
  modeOption: GameModeOption;
  shiftMode: ShiftMode;
  paused: boolean;
  timeRemaining: number;
  dialValue: number;
  targetAnswer: number;
  a: number;
  b: number;
  selectedFactorIds: string[];
  player: {
    dialValue: number;
    paused: boolean;
    streak: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(mode?: GameModeOption): void;
  setDial(value: number): void;
  submit(): AttemptResult | null;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
