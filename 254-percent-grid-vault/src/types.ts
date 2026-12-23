export type GameScreen = 'title' | 'playing' | 'gameover';

export type ConduitMode = 'percent' | 'decimal' | 'fraction' | 'percent_of_number';

export interface ConduitChallenge {
  id: number;
  sector: number;
  sectorName: string;
  mode: ConduitMode;
  prompt: string;
  subLabel: string;
  targetCells: number;
  baseNumber?: number;
  percentValue?: number;
  hint: string;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  conduitsCleared: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  conduitIndex: number;
  totalConduits: number;
  targetCells: number;
  chargedCells: number;
  breakerTripped: boolean;
  fuseCooldown: number;
  precisionActive: boolean;
  precisionCharges: number;
  magnetCharges: number;
  victory: boolean;
  player: {
    x: number;
    y: number;
    cursorRow: number;
    cursorCol: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame?: () => void;
  engageConduit?: () => void;
  setChargeCount?: (count: number) => void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
