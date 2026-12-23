export type VesselShape = 'cylinder' | 'cone' | 'sphere';

export type GameScreen = 'title' | 'playing' | 'gameover';

export type PourPhase =
  | 'idle'
  | 'moving_to_vessel'
  | 'pouring'
  | 'resolving'
  | 'result';

export type PourOutcome = 'exact' | 'overflow' | 'underfill' | 'step_complete';

export interface VesselSpec {
  id: string;
  label: string;
  shape: VesselShape;
  radius: number;
  /** For spheres, height equals 2 * radius. */
  height: number;
  /** Optional custom tag shown on the mold (e.g., missing dimension emphasis). */
  highlightDim?: 'r' | 'h';
  /** Number of horizontal glowing grid divisions on the glass exterior (e.g., 3 for thirds). */
  gridDivisions?: number;
}

export interface OrderSpec {
  id: number;
  kind: 'discovery' | 'volume' | 'missing_dim';
  badge: string;
  title: string;
  prompt: string;
  /** Total volume in terms of pi (i.e., V = totalVolumePi * pi). */
  totalVolumePi: number;
  /** Number of sequential pours to complete this order (3 for the 3-cones discovery, 1 otherwise). */
  pourSteps: number;
  /** Expected target fill ratio on the winning mold (usually 1.0; 2/3 for sphere-in-bounding-cylinder discovery). */
  targetFillRatio: number;
  /** Human-readable description of the crucible's source volume (in pi mode and 3.14 mode). */
  sourceLabelPi: string;
  sourceLabelDecimal: string;
  /** Educational math explanation shown upon exact completion. */
  mathTakeawayPi: string;
  mathTakeawayDecimal: string;
  candidates: VesselSpec[];
}

export interface GameState {
  screen: GameScreen;
  score: number;
  lives: number;
  streak: number;
  bestStreak: number;
  orderIndex: number;
  totalCuratedOrders: number;
  endlessMode: boolean;
  selectedVesselIndex: number;
  pourPhase: PourPhase;
  poursDoneInOrder: number;
  poursRequiredInOrder: number;
  crucibleHeat: number; // 0.0 (cherry red) to 1.0 (bright white)
  puddleCount: number;
  slowPourActive: boolean;
  piMode: 'pi' | 'decimal';
  lastOutcome: PourOutcome | null;
  player: {
    x: number;
    y: number;
    z: number;
    selectedVessel: string;
  };
}

export interface GameHandle {
  state: GameState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectVessel(index: number): void;
  triggerPour(): void;
  nextOrder(): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
