export type TermType = 'x2' | 'x' | 'y' | 'const';

export interface TermSpec {
  type: TermType;
  coeff: number;
}

export interface ShiftConfig {
  id: number;
  title: string;
  subtitle: string;
  terms: TermSpec[];
  speed: number; // px/sec along conveyor
  activeGates: number; // 1, 2, or 3
  hint: string;
}

export type TrackId =
  | 'intake'
  | 'upper'
  | 'lower'
  | 'centerFromUpper'
  | 'centerFromLower'
  | 'center'
  | 'returnUpper'
  | 'returnLower';

export interface DiverterGateState {
  id: string;
  label: string;
  x: number;
  y: number;
  enabled: boolean;
  /** false = default branch, true = alternate branch */
  flipped: boolean;
  defaultTarget: TrackId;
  altTarget: TrackId;
}

export interface TileStateSnapshot {
  id: number;
  type: TermType;
  coeff: number;
  label: string;
  x: number;
  y: number;
  track: TrackId;
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  highestShift: number;
}

export type ScreenState = 'title' | 'playing' | 'shift_clear' | 'victory';

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  shift: number;
  totalShifts: number;
  streak: number;
  jams: number;
  jammed: boolean;
  mergesLeft: number;
  sourceExpression: string;
  currentExpression: string;
  targetExpression: string;
  tiles: TileStateSnapshot[];
  gates: Array<{ id: string; flipped: boolean; enabled: boolean }>;
  player: { x: number; y: number; draggingTileId: number | null };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(shiftIndex?: number): void;
  toggleGate(gateId: string): boolean;
  attemptMerge(tileIdA: number, tileIdB: number): 'merged' | 'canceled' | 'jammed' | 'invalid';
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
