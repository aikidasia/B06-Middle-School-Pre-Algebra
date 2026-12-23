export type ScreenMode = 'title' | 'playing' | 'feedback' | 'gameover';

export type LegType = 'price' | 'speed';

export interface OfferOption {
  id: 'A' | 'B';
  name: string;
  /** Total dollars for 'price', or total kilometers for 'speed' */
  totalValue: number;
  /** Bundle size in kg for 'price', or hours for 'speed' */
  quantity: number;
  /** Exact per-1 unit rate (totalValue / quantity) */
  unitRate: number;
}

export interface RelayLeg {
  index: number;
  type: LegType;
  fromCity: string;
  toCity: string;
  optionA: OfferOption;
  optionB: OfferOption;
  winner: 'A' | 'B';
}

export interface LegOutcome {
  leg: RelayLeg;
  picked: 'A' | 'B';
  correct: boolean;
  perfectRateBonus: boolean;
  budgetDelta: number;
  scoreDelta: number;
}

export interface SavedStats {
  schemaVersion: number;
  bestScore: number;
  bestBudget: number;
  relaysCompleted: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  budget: number;
  maxBudget: number;
  legIndex: number;
  totalLegs: number;
  correctCount: number;
  perfectBonuses: number;
  dialA: number;
  dialB: number;
  currentLegType: LegType | null;
  player: {
    x: number;
    y: number;
    budget: number;
    legIndex: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setDial(side: 'A' | 'B', value: number): void;
  pickOption(side: 'A' | 'B'): void;
  nextLeg(): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
