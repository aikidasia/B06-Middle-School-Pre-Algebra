export type SlopeCategory = 'positive' | 'negative' | 'zero' | 'undefined';

export interface GridPoint {
  x: number;
  y: number;
}

export interface BeamSegment {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'run' | 'rise';
}

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  goalText: string;
  stationA: GridPoint;
  stationB: GridPoint;
  /** Reduced target slope rise (Δy) and run (Δx). For undefined slope, targetRun = 0, targetRise = 1. For zero slope, targetRise = 0, targetRun = 1. */
  targetRise: number;
  targetRun: number;
  slopeCategory: SlopeCategory;
  slopeDisplay: string;
  requiredTriangles: number;
  requireDistinctSizes: boolean;
  /** Minimum total span length required for zero/undefined slope levels */
  minSpanLength?: number;
  proofTakeaway: string;
  hintText: string;
}

export interface DetectedTriangle {
  id: string;
  corner: GridPoint;
  horizEnd: GridPoint;
  vertEnd: GridPoint;
  leftVertex: GridPoint;
  rightVertex: GridPoint;
  rise: number; // signed left-to-right
  run: number;  // positive
  simplifiedRise: number;
  simplifiedRun: number;
  bothOnCable: boolean;
  slopeMatches: boolean;
  isValid: boolean;
  reason: string;
  /** Parametric t along stationA -> stationB of the triangle midpoint for gondola pass order */
  cableT: number;
}

export interface DetectedSpan {
  id: string;
  start: GridPoint;
  end: GridPoint;
  kind: 'run' | 'rise';
  length: number;
  onCable: boolean;
  isValid: boolean;
  reason: string;
  cableT: number;
}

export interface EvaluationResult {
  triangles: DetectedTriangle[];
  spans: DetectedSpan[];
  validCount: number;
  distinctSizeCount: number;
  faults: {
    x: number;
    y: number;
    cableT: number;
    message: string;
  }[];
  passed: boolean;
  summaryReason: string;
}

export interface SaveData {
  schemaVersion: number;
  completedLevels: number[];
  highScore: number;
  currentLevelIndex: number;
}

export interface GameHandle {
  state: {
    screen: 'title' | 'playing' | 'gameover';
    score: number;
    lives: number;
    levelIndex: number;
    levelName: string;
    beamCount: number;
    validTriangles: number;
    gondolaState: 'idle' | 'running' | 'derailed' | 'arrived';
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  loadLevel(index: number): void;
  placeBeam(x1: number, y1: number, x2: number, y2: number): boolean;
  launch(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
