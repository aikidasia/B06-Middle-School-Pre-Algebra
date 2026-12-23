export type ShapeKind = 'parallelogram' | 'triangle' | 'trapezoid' | 'multipanel';

export type OrderPhase =
  | 'trim_bolt'
  | 'duplicate'
  | 'slice'
  | 'snap'
  | 'halve'
  | 'complete';

export interface Vec2 {
  x: number;
  y: number;
}

export interface SailOrder {
  id: number;
  name: string;
  subtitle: string;
  kind: ShapeKind;
  /** Bottom base length in feet */
  base: number;
  /** Top base length in feet (trapezoid / multipanel) */
  topBase?: number;
  /** Perpendicular height in feet */
  height: number;
  /** Horizontal shear offset in feet (top-left x relative to bottom-left x = 0) */
  shearOffset: number;
  /** Expected target area in sq ft */
  targetArea: number;
  /** Formula string shown upon completion */
  formulaText: string;
  /** Short pedagogical tip */
  lessonNote: string;
  /** Base shillings reward for a clean zero-waste cut */
  baseReward: number;
  /** Whether to show a subtle tutorial chalk hint line */
  showGuideHint?: boolean;
  /** For multipanel: total bolt width in feet */
  boltWidth?: number;
  /** For multipanel: corner triangle base in feet */
  cornerTriBase?: number;
}

export interface OrderRecord {
  completed: boolean;
  bestProfit: number;
  bestAccuracy: number;
}

export interface SaveData {
  schemaVersion: number;
  totalProfit: number;
  highestUnlocked: number;
  records: Record<number, OrderRecord>;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  orderId: number;
  orderName: string;
  phase: OrderPhase;
  score: number;
  profit: number;
  boltRemaining: number;
  fabricWaste: number;
  orderWaste: number;
  accuracyPct: number;
  lives: number;
  player: { x: number; y: number };
  completedOrders: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startOrder(orderId: number): void;
  performContextAction(): void;
  performAutoCleanSlice(): void;
  performAutoSnap(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
