export type GameScreen = 'title' | 'playing' | 'promotion' | 'lecture' | 'gameover';

export type ShiftMode = 'mixed' | 'interest' | 'error';

export type InterestTargetType = 'interest' | 'total';

export interface SimpleInterestTicket {
  kind: 'interest';
  id: string;
  badge: string;
  title: string;
  prompt: string;
  principal: number;
  ratePct: number; // e.g., 5 for 5%
  timeYears: number; // e.g., 0.5 for 6 months
  timeDisplay: string; // e.g., "6 months" or "2 years"
  isMonths: boolean;
  rawMonths?: number; // e.g., 6 when timeDisplay is "6 months"
  targetType: InterestTargetType;
  expectedInterest: number;
  expectedAnswer: number; // expectedInterest or principal + expectedInterest
}

export interface PercentErrorTicket {
  kind: 'error';
  id: string;
  badge: string;
  title: string;
  prompt: string;
  itemUnit: string; // "$" or "coins"
  estimate: number;
  actual: number;
  expectedErrorPct: number; // e.g., 4 for 4%
}

export type AuditTicket = SimpleInterestTicket | PercentErrorTicket;

export interface RankInfo {
  day: number;
  title: string;
  quota: number;
  shiftSeconds: number;
}

export interface SaveData {
  schemaVersion: number;
  highestDay: number;
  bestRank: string;
  lifetimeBalanced: number;
  lifetimeTickets: number;
  highScore: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  mode: ShiftMode;
  day: number;
  rank: string;
  score: number;
  lives: number;
  quotaDone: number;
  quotaTarget: number;
  timeRemaining: number;
  shiftDuration: number;
  attempts: number;
  correctCount: number;
  player: { x: number; y: number; rank: string };
  currentTicket: AuditTicket | null;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(day?: number): void;
  solveCurrentForTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
