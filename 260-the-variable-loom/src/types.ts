export type TileKind = 'var' | 'num' | 'op' | 'paren';

export interface TileSpec {
  id: string;
  label: string;
  value: string;
  kind: TileKind;
}

export type TapestryMotif =
  | 'diamond'
  | 'chevron'
  | 'medallion'
  | 'lattice'
  | 'stripes'
  | 'star';

export interface TapestryPalette {
  primary: string;
  secondary: string;
  accent: string;
  trim: string;
}

export interface LoomOrder {
  id: number;
  customer: string;
  title: string;
  phrase: string;
  variable: string;
  varValue: number;
  canonicalExpr: string;
  expectedFn: (v: number) => number;
  targetValue: number;
  tiles: TileSpec[];
  invertedTrapFn?: (v: number) => number;
  trapHint?: string;
  hint: string;
  palette: TapestryPalette;
  motif: TapestryMotif;
  rewardCoins: number;
  threadCost: number;
}

export type LoomStateMode =
  | 'idle'
  | 'demo'
  | 'weaving_success'
  | 'weaving_fail'
  | 'complete_success'
  | 'complete_fail'
  | 'recycling';

export interface WeaveRequest {
  success: boolean;
  palette: TapestryPalette;
  motif: TapestryMotif;
  failStyle?: 'inverted' | 'tangled' | 'short';
  onComplete: () => void;
}

export interface SaveData {
  schemaVersion: number;
  orderIndex: number;
  coins: number;
  thread: number;
  streak: number;
  bestStreak: number;
  completedCount: number;
}

export interface GameRuntimeState {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  orderIndex: number;
  orderTitle: string;
  streak: number;
  thread: number;
  plugged: boolean;
  blueprint: string;
  loomMode: LoomStateMode;
  player: {
    coins: number;
    thread: number;
    streak: number;
    completedCount: number;
  };
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
