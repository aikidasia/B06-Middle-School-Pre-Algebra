export type SolidType =
  | 'rectangular_prism'
  | 'triangular_prism'
  | 'hexagonal_prism'
  | 'square_pyramid'
  | 'triangular_pyramid';

export type ShapeType =
  | 'triangle'
  | 'rectangle'
  | 'trapezoid'
  | 'pentagon'
  | 'hexagon';

export type GameMode = 'studio' | 'rush';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type RoundPhase = 'aiming' | 'slicing' | 'revealed';

export interface PlaneConfig {
  /** Pitch angle in degrees (-90 to 90). 0 = horizontal, 90 = vertical */
  pitch: number;
  /** Yaw angle in degrees (-180 to 180) */
  yaw: number;
  /** Signed offset along plane normal (-0.85 to 0.85) */
  offset: number;
}

export interface CrystalLayerSpec {
  solid: SolidType;
  color: string;
  emissive: string;
  scale: number;
  targetShape: ShapeType;
  targetPlane: PlaneConfig;
  /** Tolerance in degrees for PERFECT / GREAT angle match bonuses */
  toleranceDeg: number;
  promptHint: string;
  mathFact: string;
  /** If true, crystal gently rotates/warps during aiming (nested core peeling) */
  warping?: boolean;
}

export interface ChallengeSpec {
  id: string;
  title: string;
  layers: CrystalLayerSpec[];
}

export interface SliceOutcome {
  predicted: ShapeType;
  actual: ShapeType;
  actualLabel: string;
  isMatch: boolean;
  angleDeltaDeg: number;
  precisionTier: 'perfect' | 'great' | 'good' | 'none';
  pointsEarned: number;
  angleBonus: number;
  streakMultiplier: number;
  mathFact: string;
  hasNextLayer: boolean;
}

export interface GameHudSnapshot {
  screen: ScreenState;
  mode: GameMode;
  phase: RoundPhase;
  score: number;
  bestScore: number;
  streak: number;
  roundIndex: number;
  totalRounds: number;
  layerIndex: number;
  totalLayers: number;
  timeRemaining: number;
  solidName: string;
  solidType: SolidType;
  challengeTitle: string;
  promptHint: string;
  targetShape: ShapeType;
  isWarping: boolean;
  plane: PlaneConfig;
  angleDeltaDeg: number;
  alignmentRatio: number; // 0..1
  inPrecisionZone: boolean;
  hasIntersection: boolean;
  selectedPrediction: ShapeType | null;
  lastOutcome: SliceOutcome | null;
  muted: boolean;
  accuracyPct: number;
  cutsCompleted: number;
  correctPredictions: number;
}

export interface GameHandle {
  state: {
    screen: ScreenState;
    mode: GameMode;
    phase: RoundPhase;
    score: number;
    lives: number;
    streak: number;
    roundIndex: number;
    timeRemaining: number;
    solidType: SolidType;
    selectedPrediction: ShapeType | null;
    plane: PlaneConfig;
    player: { pitch: number; yaw: number; offset: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startMode(mode: GameMode): void;
  setPlane(partial: Partial<PlaneConfig>): void;
  selectPrediction(shape: ShapeType): void;
  fireLaser(): void;
  nextStep(): void;
  alignToTarget(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
