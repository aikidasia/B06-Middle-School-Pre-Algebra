export type ScreenState = 'title' | 'playing' | 'gameover';

export type GamePhase =
  | 'title'
  | 'sampling_a'
  | 'scaling_a'
  | 'sampling_b'
  | 'scaling_b'
  | 'dotplot_compare'
  | 'round_summary'
  | 'gameover';

export type TileTerrain = 'water' | 'lilypad' | 'cattail' | 'shoreline_bias';

export interface GridCell {
  col: number;
  row: number;
  coordLabel: string; // e.g., "D5"
  terrain: TileTerrain;
  frogCount: number;
  isBiasTrap: boolean;
  sampled: boolean;
  isDeepInterior: boolean;
}

export interface SampleRecord {
  col: number;
  row: number;
  coordLabel: string;
  frogCount: number;
  isBiasTrap: boolean;
}

export interface ReserveData {
  id: 'A' | 'B';
  name: string;
  subtitle: string;
  accentColor: string;
  gridSize: number; // 8 -> 64 total quadrats
  totalQuadrats: number;
  cells: GridCell[][];
  truePopulation: number;
  trueMean: number;
  samples: SampleRecord[];
  estimatedPopulation: number | null;
  scalingAccuracyPct: number;
}

export interface SampleStats {
  count: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  biasCount: number;
}

export interface ConservationQuestion {
  prompt: string;
  focusLabel: string;
  choices: { id: string; label: string }[];
  correctChoiceId: string;
  explanation: string;
}

export interface RoundConfig {
  roundNumber: number;
  missionTitle: string;
  baseSampleTarget: number;
  reserveA: {
    name: string;
    subtitle: string;
    targetMean: number;
    spread: number;
    biasBoost: number;
    shorelineRows: number[];
  };
  reserveB: {
    name: string;
    subtitle: string;
    targetMean: number;
    spread: number;
    biasBoost: number;
    shorelineRows: number[];
  };
  questionType: 'higher_center' | 'lower_spread' | 'conservation_grant';
}

export interface UpgradeState {
  droneRangeLevel: number; // 1..3 (Lv 1: rows 2..7 reachable; Lv 2+: all rows 0..7 + faster flight)
  biasDetector: boolean;   // Highlights shoreline bias traps clearly
  wideScan: boolean;       // +1 bonus sample per reserve & faster scan
}

export interface RoundScoreBreakdown {
  roundNumber: number;
  scalingScoreA: number;
  scalingScoreB: number;
  biasPenalty: number;
  conservationBonus: number;
  totalRoundScore: number;
  grantsEarned: number;
  conservationCorrect: boolean;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  phase: GamePhase;
  score: number;
  lives: number;
  grants: number;
  roundNumber: number;
  totalRounds: number;
  activeReserve: 'A' | 'B';
  samplesCollected: number;
  sampleTarget: number;
  biasTrapsHit: number;
  player: { col: number; row: number; coord: string };
  upgrades: UpgradeState;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startNewGame(): void;
  randomizeAndDrop(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
