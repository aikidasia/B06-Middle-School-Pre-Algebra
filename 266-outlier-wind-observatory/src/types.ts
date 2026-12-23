export type ScreenState = 'title' | 'playing' | 'gameover';
export type GameMode = 'campaign' | 'sandbox';
export type HandleKey = 'min' | 'q1' | 'med' | 'q3' | 'max';

export interface DotPoint {
  id: number;
  value: number;
  /** Animated x value in data units for smooth hurricane/reset transitions */
  displayValue: number;
  /** Whether this dot is a hurricane shifting outlier */
  shifting?: boolean;
  /** Base value for shifting outlier oscillation */
  baseValue?: number;
}

export interface StatsSummary {
  count: number;
  sorted: number[];
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
  iqr: number;
  range: number;
  mean: number;
  mad: number;
  lowerFence: number;
  upperFence: number;
  meanPull: number;
}

export interface BoxHandles {
  min: number;
  q1: number;
  med: number;
  q3: number;
  max: number;
}

export interface HandleErrorMap {
  min?: 'low' | 'high';
  q1?: 'low' | 'high';
  med?: 'low' | 'high';
  q3?: 'low' | 'high';
  max?: 'low' | 'high';
}

export interface ScenarioDef {
  id: string;
  index: number;
  name: string;
  tag: string;
  brief: string;
  hint: string;
  axisMin: number;
  axisMax: number;
  tickStep: number;
  initialDots: number[];
  initialHandles: BoxHandles;
  overload?: boolean;
  hurricane?: boolean;
  shiftingIndices?: number[];
  windBaseSpeed: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedCount: number;
  completedIds: string[];
  highScore: number;
  bestAccuracy: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  mode: GameMode;
  score: number;
  lives: number;
  scenarioIndex: number;
  scenarioId: string;
  unlockedCount: number;
  completedCount: number;
  overloadActive: boolean;
  sandboxAutoSync: boolean;
  dots: number[];
  handles: BoxHandles;
  stats: StatsSummary;
  player: {
    selectedDotId: number | null;
    activeHandle: HandleKey | null;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectScenario(index: number): void;
  setMode(mode: GameMode): void;
  submitReport(): boolean;
  setHandles(handles: Partial<BoxHandles>): void;
  snapHandlesToAnswer(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
