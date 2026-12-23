export type NumberFormat = 'int' | 'dec' | 'frac';

export interface RationalUnit {
  num: number;
  den: number;
  format: NumberFormat;
}

export interface LevelConfig {
  id: number;
  sectorName: string;
  category: string;
  expression: string;
  unit: RationalUnit;
  /** Starting signed count in multiples of unit */
  startUnits: number;
  /** Operation type */
  op: 'add' | 'sub';
  /** Second operand in multiples of unit (can be positive or negative) */
  operandUnits: number;
  /** Exact target net charge in multiples of unit */
  targetUnits: number;
  /** Concise prompt shown in the status bar at level start */
  prompt: string;
  /** Detailed hint shown in the Help/Hint modal */
  hint: string;
  /** Mathematical takeaway shown when the sector is stabilized */
  takeaway: string;
  /** Whether to highlight the Zero-Pair button as a helpful cue */
  highlightZeroPair?: boolean;
}

export type InteractionMode = 'pair' | 'extract';
export type GameScreen = 'title' | 'playing' | 'level_complete' | 'victory';

export interface ReactorTelemetry {
  screen: GameScreen;
  levelIndex: number;
  levelCount: number;
  score: number;
  streak: number;
  attempts: number;
  correctCount: number;
  posCount: number;
  negCount: number;
  netUnits: number;
  predictedUnits: number;
  mode: InteractionMode;
  extractedPos: number;
  extractedNeg: number;
  zeroPairsSpawned: number;
  pairsAnnihilated: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  currentLevel: number;
  score: number;
  highScore: number;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    levelIndex: number;
    levelCount: number;
    netUnits: number;
    targetUnits: number;
    predictedUnits: number;
    ionCount: number;
    player: { x: number; y: number; mode: InteractionMode };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(levelIdx?: number): void;
  addIon(sign: 1 | -1): void;
  spawnZeroPair(): void;
  annihilateAllPairs(): void;
  setMode(mode: InteractionMode): void;
  setPrediction(units: number): void;
  attemptStabilize(): boolean;
  nextLevel(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
