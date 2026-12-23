export type GameScreen = 'title' | 'playing' | 'day_summary' | 'victory' | 'gameover';

export type RuleKind = 'markup' | 'discount' | 'tax' | 'tip';

export interface PriceStep {
  label: string;
  percent: number; // positive for increase (+20), negative for decrease (-20)
  multiplier: number; // e.g. 1.20 or 0.80
  kind: RuleKind;
}

export interface OrderSpec {
  id: string;
  day: number;
  customerIndex: number; // 0..3 frame in customers_sheet_4x1
  customerName: string;
  itemIndex: number; // 0..7 frame in items_sheet_4x2
  itemName: string;
  baseCents: number; // e.g. 5000 = $50.00
  wholesaleCents: number; // cost floor for margin display
  steps: PriceStep[];
  distractors: number[]; // smart Grade 7 distractor multipliers
  clearanceEvent?: boolean;
  mathInsight: string;
}

export interface DayConfig {
  day: number;
  title: string;
  subtitle: string;
  orders: OrderSpec[];
}

export interface MultiplierCard {
  id: string;
  multiplier: number;
  label: string; // e.g. "× 1.20"
  hint: string; // e.g. "+20%" or "-20%" or "distractor"
  used: boolean;
}

export interface TapeLine {
  label: string;
  multiplierLabel?: string;
  cents: number;
}

export interface CheckoutFeedback {
  ok: boolean;
  title: string;
  detail: string;
  mathBreakdown: string;
  insight: string;
  profitDeltaCents: number;
  expectedCents: number;
  enteredCents: number;
}

export interface PersistedRecords {
  highScore: number;
  bestStreak: number;
  daysCleared: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  day: number;
  totalDays: number;
  dayTitle: string;
  orderIndex: number;
  ordersInDay: number;
  score: number;
  lives: number;
  maxLives: number;
  fundsCents: number;
  warningActive: boolean;
  streak: number;
  bestStreak: number;
  correctCount: number;
  totalAttempted: number;
  highScore: number;
  flipperCents: number;
  tapeCents: number;
  expectedCents: number;
  selectedMultipliers: number[];
  awaitingNext: boolean;
  player: {
    x: number;
    y: number;
    funds: number;
    reputation: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectCard(multiplier: number): boolean;
  syncFlipper(): void;
  ringUp(): void;
  nextCustomer(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
