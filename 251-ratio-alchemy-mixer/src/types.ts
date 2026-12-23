export type PigmentId = 'indigo' | 'saffron' | 'crimson' | 'emerald' | 'cobalt';

export interface PigmentDef {
  id: PigmentId;
  name: string;
  hex: string;
  num: number;
  highlightHex: string;
}

export type TargetType = 'total' | 'pigmentA' | 'pigmentB';

export interface RatioGuideRow {
  label: string;
  a: number;
  b: number;
}

export interface RatioOrder {
  id: string;
  textileName: string;
  pigmentA: PigmentId;
  pigmentB: PigmentId;
  baseA: number;
  baseB: number;
  targetType: TargetType;
  targetValue: number;
  expectedA: number;
  expectedB: number;
  expectedTotal: number;
  guideRows: RatioGuideRow[];
  isRoyal?: boolean;
  hint?: string;
}

export interface ShiftDef {
  shiftNumber: number;
  title: string;
  orders: RatioOrder[];
  royalCommission: RatioOrder;
  unlockPigment?: PigmentId;
}

export type BatchStatus = 'perfect' | 'wrong_volume' | 'off_ratio';

export interface BatchEvaluation {
  status: BatchStatus;
  pouredA: number;
  pouredB: number;
  pouredTotal: number;
  expectedA: number;
  expectedB: number;
  expectedTotal: number;
  targetColorHex: string;
  pouredColorHex: string;
  targetColorNum: number;
  pouredColorNum: number;
  title: string;
  message: string;
  starsEarned: number;
  simplifiedBase: string;
  simplifiedPoured: string;
}

export type VatPhase = 'idle' | 'pouring' | 'matched' | 'botched' | 'rinsing';

export interface SaveProgress {
  schemaVersion: number;
  bestStars: number;
  highestShift: number;
  royalCommissionsCompleted: number;
  unlockedPigments: PigmentId[];
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  shift: number;
  orderIndex: number;
  totalOrdersInShift: number;
  isRoyal: boolean;
  score: number;
  stars: number;
  streak: number;
  rinsesThisOrder: number;
  rinsesThisShift: number;
  amountA: number;
  amountB: number;
  vatPhase: VatPhase;
  lives: number;
  player: {
    x: number;
    y: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setAmounts(a: number, b: number): void;
  pour(): void;
  rinse(): void;
  nextOrder(): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
