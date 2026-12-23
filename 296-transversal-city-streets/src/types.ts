export type AngleRuleId =
  | 'corresponding'
  | 'alternate_interior'
  | 'co_interior'
  | 'triangle_sum'
  | 'exterior_angle';

export interface AngleRuleMeta {
  id: AngleRuleId;
  label: string;
  shortLabel: string;
  relationTag: string;
  explanation: string;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface RoadDef {
  id: string;
  name: string;
  p1: Point2D;
  p2: Point2D;
  kind: 'parallel' | 'transversal' | 'base';
  /** Optional chevron arrow positions along parallel roads (0..1 parametric t) */
  parallelMarkers?: number[];
  /** Streetcar flow direction (+1 from p1->p2, -1 from p2->p1, or 0 for both) */
  flowDir?: 1 | -1;
}

export interface AngleArcDef {
  /** Center intersection coordinates in 1200x700 world space */
  cx: number;
  cy: number;
  /** Start and end angles in degrees (clockwise in canvas coords, endDeg > startDeg) */
  startDeg: number;
  endDeg: number;
  /** Radius of the rendered glowing arc */
  radius: number;
  /** Display label on the arc badge (e.g. "64°", "2x + 14°", "?") */
  label: string;
  /** Visual role */
  role: 'given' | 'target';
  /** Color accent override */
  color?: string;
}

export interface SignalChallenge {
  id: string;
  code: string;
  intersection: Point2D;
  prompt: string;
  /** Target arcs & given arcs displayed when this signal is active or on the map */
  givenArcs: AngleArcDef[];
  targetArc: AngleArcDef;
  /** Optional shaded triangle polygon to clarify triangle puzzles */
  highlightTriangle?: Point2D[];
  /** Optional dashed connector between paired angle centers */
  pairConnector?: [Point2D, Point2D];
  /** Correct angle rule */
  correctRule: AngleRuleId;
  /** Rule choices offered in the dock */
  ruleChoices: AngleRuleId[];
  /** Whether the numeric answer is a degree measure or an algebraic x-value */
  answerKind: 'angle' | 'x';
  /** Exact integer answer */
  correctValue: number;
  /** Smart multiple-choice options including the correct value */
  valueChoices: number[];
  /** Educational hint shown if the player triggers a Gridlock Jam */
  jamHint: string;
  /** Resolved label shown on the target arc once synchronized (e.g. "64°" or "x = 22 (58°)") */
  solvedLabel: string;
}

export interface DistrictDef {
  id: number;
  code: string;
  name: string;
  subtitle: string;
  roads: RoadDef[];
  challenges: SignalChallenge[];
  /** Decorative city park polygons in world space */
  parks: { x: number; y: number; w: number; h: number }[];
}

export type SignalStatus = 'pending' | 'synced' | 'jammed';

export interface Streetcar {
  id: number;
  roadId: string;
  t: number; // 0..1 along road
  dir: 1 | -1;
  baseSpeed: number;
  speed: number;
  boostTimer: number;
  stopped: boolean;
  braking: boolean;
  color: string;
  length: number;
}

export interface PulseWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface FloatingCallout {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

export type ScreenMode = 'title' | 'playing' | 'district_complete' | 'gameover';

export interface PersistedProgress {
  unlockedDistrict: number; // 0-based max unlocked index
  clearedDistricts: number[];
  bestScore: number;
}

export interface PublicGameState {
  screen: ScreenMode;
  score: number;
  lives: number;
  combo: number;
  maxCombo: number;
  districtIndex: number;
  districtName: string;
  syncedCount: number;
  totalSignals: number;
  activeChallengeId: string | null;
  jammedSignals: string[];
  player: { x: number; y: number };
}

export interface GameHandle {
  state: PublicGameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectDistrict(index: number): void;
  selectChallenge(id: string): void;
  submitCalibration(rule: AngleRuleId, value: number): boolean;
  clearJam(id: string): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
