export type GameScreen = 'title' | 'playing' | 'gameover';

export type InspectionMode = 'graph' | 'mapping' | 'table';

export interface Point2D {
  x: number;
  y: number;
}

export interface GraphData {
  kind: 'points' | 'curve';
  /** Discrete points on [-5, 5] x [-4, 4] when kind === 'points' */
  points: Point2D[];
  /** Polyline curve segments when kind === 'curve' (each polyline is an ordered list of points) */
  polylines: Point2D[][];
  /** Optional conflict x coordinate for educational highlight */
  conflictX?: number;
  /** Optional label for the curve/data type */
  subtitle: string;
}

export interface MappingWire {
  fromIdx: number;
  toIdx: number;
}

export interface MappingData {
  inputs: number[];
  outputs: number[];
  wires: MappingWire[];
  conflictInputIdx?: number;
}

export interface TableRow {
  x: number;
  y: number;
}

export interface TableData {
  rows: TableRow[];
  conflictX?: number;
  conflictRowIndices?: [number, number];
}

export interface ControllerUnit {
  id: number;
  serial: string;
  mode: InspectionMode;
  isFunction: boolean;
  reason: string;
  glitchy: boolean;
  graph?: GraphData;
  mapping?: MappingData;
  table?: TableData;
  timeLimit: number;
}

export interface SaveRecords {
  highScore: number;
  bestStreak: number;
}

export interface ShiftSummary {
  score: number;
  highScore: number;
  certifiedCount: number;
  totalInspected: number;
  bestStreak: number;
  tierName: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  multiplier: number;
  tier: number;
  certifiedCount: number;
  unitMode: InspectionMode | null;
  unitIsFunction: boolean | null;
  unitGlitchy: boolean;
  scannerX: number;
  scannerHits: number;
  player: { x: number; y: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  stamp(choiceIsFunction: boolean): void;
  setScannerX(gridX: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
