export type ScreenMode = 'title' | 'hub' | 'playing' | 'module_complete' | 'gameover';

export type AssociationType = 'positive' | 'negative' | 'nonlinear' | 'none';

export type ScatterPhase = 'classify' | 'outliers' | 'trendline' | 'forecast';

export interface ScatterPoint {
  id: number;
  x: number;
  y: number;
  isOutlier?: boolean;
  label?: string;
}

export interface ScatterModule {
  id: string;
  kind: 'scatter';
  sectorNumber: number;
  title: string;
  shortName: string;
  sectorTag: string;
  icon: 'solar' | 'wind' | 'battery';
  hubPos: { x: number; y: number }; // normalized 0..1 on hub canvas
  brief: string;
  xLabel: string;
  xUnit: string;
  yLabel: string;
  yUnit: string;
  xMin: number;
  xMax: number;
  xStep: number;
  yMin: number;
  yMax: number;
  yStep: number;
  association: AssociationType;
  points: ScatterPoint[];
  initialHandles: { x1: number; y1: number; x2: number; y2: number };
  /** For nonlinear module, skips straight-line fitting and displays a curved band */
  curveFn?: (x: number) => number;
  forecast: {
    mode: 'interpolation' | 'extrapolation' | 'curve';
    targetX: number;
    prompt: string;
    hint: string;
    expectedY: number;
    tolerance: number;
    choices: number[];
  };
}

export interface TwoWayCellTarget {
  row: number;
  col: number;
  /** Expected percentage as integer (0..100), e.g., 60 for 60% */
  expectedPct: number;
  formulaHint: string;
}

export interface TwoWayTableModule {
  id: string;
  kind: 'table';
  sectorNumber: number;
  title: string;
  shortName: string;
  sectorTag: string;
  icon: 'survey' | 'grid';
  hubPos: { x: number; y: number };
  brief: string;
  frequencyMode: 'row' | 'column';
  rowHeaderTitle: string;
  colHeaders: [string, string];
  rowLabels: [string, string];
  counts: [[number, number], [number, number]];
  targets: TwoWayCellTarget[];
  insightQuestion: {
    prompt: string;
    options: { id: string; label: string }[];
    correctId: string;
    explanation: string;
  };
}

export type DatasetModule = ScatterModule | TwoWayTableModule;

export interface ResidualStats {
  slope: number;
  intercept: number;
  aboveCount: number;
  belowCount: number;
  onLineCount: number;
  meanSignedResidual: number;
  rmse: number;
  optimalSlope: number;
  optimalIntercept: number;
  optimalRmse: number;
  fitScore: number; // 0..100
  isBalanced: boolean;
}

export interface SaveData {
  schemaVersion: number;
  completedModules: string[];
  highScore: number;
  totalScore: number;
  moduleBestScores: Record<string, number>;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  completedCount: number;
  totalModules: number;
  activeModuleId: string | null;
  phase: ScatterPhase | 'table_fill' | 'table_insight' | null;
  player: {
    activeSector: number;
    gridPowerPct: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  openModule(moduleId: string): void;
  triggerPulse(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
