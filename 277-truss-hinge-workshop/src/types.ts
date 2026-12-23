export type TrussVerdict = 'unique' | 'multiple' | 'impossible';

export type ChallengeMode = 'SSS' | 'SAS' | 'ASA' | 'AAA' | 'SSA';

export type PartKind = 'side' | 'angle';

export interface TrussPart {
  id: string;
  kind: PartKind;
  value: number; // meters for side, degrees for angle
  label: string; // e.g., "6m" or "60°"
  slotRole: 'base' | 'left' | 'right';
}

export interface TrussChallenge {
  id: string;
  spanCode: string;
  mode: ChallengeMode;
  modeLabel: string;
  parts: [TrussPart, TrussPart, TrussPart];
  verdict: TrussVerdict;
  formulaSummary: string;
  explanation: string;
  hasTremor?: boolean;
  truckTons: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface TriangleGeometry {
  /** Base left pin A in meters (usually (0,0)) */
  a: Vec2;
  /** Base right pin B in meters (usually (baseLen, 0)) */
  b: Vec2;
  /** Apex pin C in meters (y < 0 is upward on screen) */
  c: Vec2;
  /** Secondary apex C2 for SSA ambiguous case */
  cAlt?: Vec2;
  /** Side lengths (ab, ac, bc) in meters */
  sideAB: number;
  sideAC: number;
  sideBC: number;
  /** Interior angles in degrees */
  angleA: number;
  angleB: number;
  angleC: number;
  /** Whether the triangle closes */
  closes: boolean;
  /** Reason if impossible */
  failReason?: 'side_inequality' | 'angle_sum';
  /** For SSS fail: left arm length and right arm length along base */
  leftArmLen?: number;
  rightArmLen?: number;
  /** For ASA fail: diverging ray angles in degrees */
  rayAngleA?: number;
  rayAngleB?: number;
}

export type GameScreen = 'title' | 'playing' | 'gameover' | 'victory';

export type RoundPhase =
  | 'pinning'
  | 'animating_hinge'
  | 'verdict'
  | 'truck_test'
  | 'feedback';

export interface GameStateSnapshot {
  screen: GameScreen;
  phase: RoundPhase;
  score: number;
  highScore: number;
  combo: number;
  bestCombo: number;
  lives: number;
  maxLives: number;
  contractIndex: number;
  totalContracts: number;
  pinnedCount: number;
  currentVerdict: TrussVerdict | null;
  currentMode: ChallengeMode | null;
  tremorActive: boolean;
  player: {
    pinnedParts: number;
    combo: number;
    score: number;
  };
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestCombo: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  pinNextPart(): boolean;
  submitVerdict(verdict: TrussVerdict): void;
  nextContract(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
