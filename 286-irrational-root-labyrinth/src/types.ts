export type ScreenState = 'title' | 'playing' | 'gameover' | 'victory';

export type RootKind = 'square' | 'cube';

export interface RootPuzzleSpec {
  id: string;
  kind: RootKind;
  radicand: number;
  label: string;        // e.g. "√50" or "∛30"
  trueValue: number;    // Math.sqrt(50) or Math.cbrt(30)
  minInt: number;       // Number line min integer
  maxInt: number;       // Number line max integer
  intLow: number;       // e.g. 7
  intHigh: number;      // e.g. 8
  tenthLow: number;     // e.g. 7.0
  tenthHigh: number;    // e.g. 7.1
}

export interface VaultItemSpec {
  label: string;        // e.g. "3/4", "√11", "0.333..."
  isRational: boolean;
  explanation: string;  // e.g. "0.333... = 1/3 is a repeating decimal (Rational)."
}

export interface VaultPuzzleSpec {
  id: string;
  title: string;
  items: VaultItemSpec[];
}

export interface ChamberDoorPlacement {
  x: number;
  type: 'root' | 'vault';
  rootPuzzle?: RootPuzzleSpec;
  vaultPuzzle?: VaultPuzzleSpec;
}

export interface GolemPlacement {
  x: number;
  minX: number;
  maxX: number;
  patrolSpeed: number;
  chaseSpeed: number;
}

export interface ChamberSpec {
  index: number;
  name: string;
  subtitle: string;
  worldWidth: number;
  spawnX: number;
  exitX: number;
  doors: ChamberDoorPlacement[];
  golems: GolemPlacement[];
}

export interface SavedProgress {
  schemaVersion: number;
  highScore: number;
  highestChamber: number;
}

export interface GameDebugState {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  maxLives: number;
  chamber: number;
  totalChambers: number;
  unlockedCount: number;
  totalLocks: number;
  activePuzzle: 'none' | 'root' | 'vault';
  golemAlerted: boolean;
  player: { x: number; y: number; vx: number; vy: number };
}

export interface GameHandle {
  state: GameDebugState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  openNearestLock?(): boolean;
  triggerGolemAlert?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
