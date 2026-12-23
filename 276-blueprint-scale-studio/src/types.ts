export type ScreenState = 'title' | 'playing' | 'gameover';

export type CommissionPhase = 'length' | 'area' | 'parade' | 'complete';

export type PropKind = 'balsa_pavilion' | 'balsa_tower' | 'balsa_tree';

export interface PropPlacement {
  kind: PropKind;
  /** Offset relative to courtyard edges in normalized units */
  side: 'top' | 'bottom' | 'left' | 'right' | 'tl' | 'tr' | 'bl' | 'br';
  scale: number;
  rotation?: number;
}

export interface Commission {
  id: number;
  name: string;
  subtitle: string;
  scaleFactor: number; // k: 1 cm = k m
  bpWidth: number;     // blueprint width in cm
  bpLength: number;    // blueprint length in cm
  startWidth: number;  // initial plaza width in m (deliberately off-target)
  startLength: number; // initial plaza length in m
  maxRealW: number;    // max draggable width in m
  maxRealL: number;    // max draggable length in m
  props: PropPlacement[];
}

export interface FeedbackMessage {
  tone: 'error' | 'success' | 'info';
  title: string;
  detail: string;
}

export interface CommissionResult {
  commission: Commission;
  ribbonsEarned: number;
  scoreBonus: number;
  mistakes: number;
  elapsedSeconds: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  ribbons: number;
  maxRibbons: number;
  commissionIndex: number;
  totalCommissions: number;
  commissionName: string;
  scaleFactor: number;
  phase: CommissionPhase;
  bpWidth: number;
  bpLength: number;
  bpArea: number;
  currentWidth: number;
  currentLength: number;
  targetWidth: number;
  targetLength: number;
  pavingOrder: number;
  targetArea: number;
  elapsedSeconds: number;
  mistakes: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  setDimensions(w: number, l: number): void;
  lockDimensions(): void;
  setPavingOrder(area: number): void;
  deliverPaving(): void;
  nextCommission(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
