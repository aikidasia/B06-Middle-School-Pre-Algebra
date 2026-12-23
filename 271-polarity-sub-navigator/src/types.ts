export type Operator = 'mul' | 'div';

export interface RationalFactor {
  label: string;
  value: number;
  isNegative: boolean;
}

export interface ExpressionPart {
  kind: 'fixed' | 'slot' | 'op' | 'paren';
  /** For 'fixed': the constant RationalFactor */
  factor?: RationalFactor;
  /** For 'slot': index in the level's programmable slots (0, 1, ...) */
  slotIndex?: number;
  /** For 'op': 'mul' or 'div' */
  op?: Operator;
  /** For 'paren': '(' or ')' */
  paren?: '(' | ')';
}

export interface KelpHazardConfig {
  /** Coordinate on the signed track */
  coord: number;
  /** Whether this kelp drifts vertically across the track lane */
  drifting?: boolean;
  /** Vertical drift speed in rad/s */
  driftSpeed?: number;
  /** Initial phase offset in radians */
  driftPhase?: number;
  /** Vertical drift amplitude in pixels */
  driftAmp?: number;
}

export interface LevelConfig {
  id: number;
  name: string;
  briefing: string;
  startCoord: number;
  targetCoord: number;
  minCoord: number;
  maxCoord: number;
  currentKnots: number;
  /** Expression structure for display & evaluation */
  parts: ExpressionPart[];
  /** Number of programmable slots in this level */
  slotCount: number;
  /** Available factor chips in the console bank */
  choices: RationalFactor[];
  /** Kelp hazard placements */
  kelp: KelpHazardConfig[];
}

export interface SignStep {
  label: string;
  value: number;
  isNegative: boolean;
  flipped: boolean;
  headingAfter: 1 | -1;
}

export interface EvaluationResult {
  complete: boolean;
  valid: boolean;
  value: number | null;
  negativeCount: number;
  finalHeading: 1 | -1;
  steps: SignStep[];
  summaryText: string;
}

export type RunPhase = 'title' | 'programming' | 'igniting' | 'moving' | 'captured' | 'tangled' | 'missed' | 'victory';

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  phase: RunPhase;
  levelIndex: number;
  levelCount: number;
  score: number;
  lives: number;
  attemptsOnLevel: number;
  targetCoord: number;
  droneCoord: number;
  droneHeading: 1 | -1;
  selectedSlots: (string | null)[];
  player: {
    x: number;
    y: number;
    coord: number;
    heading: 1 | -1;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectChip(chipIndex: number): void;
  launch(): void;
  nextLevel(): void;
  resetLevel(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
