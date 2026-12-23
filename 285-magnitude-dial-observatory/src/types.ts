export type ScaleMode = 'telescope' | 'microscope';

export type MissionType = 'normalize' | 'multiply' | 'divide' | 'add' | 'subtract';

export type SpecimenKey = 'spec_exoplanet' | 'spec_pulsar' | 'spec_virus' | 'spec_dna';

export type GamePhase = 'title' | 'playing' | 'summary';

export interface SciNum {
  coeff: number;
  exp: number;
}

export interface Mission {
  id: number;
  tier: 1 | 2 | 3;
  type: MissionType;
  scale: ScaleMode;
  specimen: SpecimenKey;
  title: string;
  description: string;
  unit: string;
  /** Primary measurement (for normalize: the unnormalized raw input; for ops: Term A) */
  termA: SciNum;
  /** Secondary measurement for binary operations */
  termB?: SciNum;
  /** Whether to display Term A in standard expanded notation initially (e.g. 3,840,000) */
  showExpandedA?: boolean;
  /** Exact normalized target answer */
  target: SciNum;
}

export interface ObservatoryState {
  screen: 'title' | 'playing' | 'gameover';
  mode: 'expedition' | 'endless';
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  multiplier: number;
  streak: number;
  maxStreak: number;
  missionIndex: number;
  totalExpeditionMissions: number;
  completedCount: number;
  attemptsCount: number;
  scale: ScaleMode;
  currentMission: Mission | null;
  /** Current player dial values */
  playerCoeff: number;
  playerExp: number;
  /** For add/subtract: Term B's current shifted representation for exponent alignment */
  alignCoeffB: number;
  alignExpB: number;
  isAligned: boolean;
  isNormalized: boolean;
  isBlurred: boolean;
  /** True when the player computed a numerically equivalent unnormalized answer and must re-index */
  needsReindex: boolean;
  player: {
    scale: ScaleMode;
    coeff: number;
    exp: number;
    focused: boolean;
  };
}

export interface GameHandle {
  state: ObservatoryState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(mode?: 'expedition' | 'endless'): void;
  toggleScale(): void;
  shiftDecimal(dir: 1 | -1): void;
  setAnswer(coeff: number, exp: number): void;
  submitAnswer(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
