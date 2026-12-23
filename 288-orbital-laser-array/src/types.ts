export type GameScreen = 'title' | 'playing' | 'gameover';
export type ControlMode = 'dial' | 'equation';

export interface DriftConfig {
  /** Axis or vector of oscillation from the anchor point */
  dx: number;
  dy: number;
  /** Oscillation speed in radians per second */
  speed: number;
  /** Initial phase offset in radians */
  phase: number;
}

export interface Beacon {
  id: number;
  /** Base/anchor grid coordinates (where it intersects the target line) */
  anchorX: number;
  anchorY: number;
  /** Current live grid coordinates */
  x: number;
  y: number;
  /** Optional orbital drift parameters */
  drift?: DriftConfig;
  /** True while the player's live beam currently threads this beacon */
  aligned: boolean;
  /** True after a successful laser fire locks this beacon */
  locked: boolean;
  /** Lock flash timer (seconds) */
  lockFlash: number;
}

export interface WaveConfig {
  waveNumber: number;
  title: string;
  hint: string;
  recommendedMode: ControlMode;
  targetRise: number;
  targetRun: number;
  targetB: number;
  beacons: Array<{
    x: number;
    y: number;
    drift?: DriftConfig;
  }>;
  /** Initial emitter/slope settings for the wave */
  startB: number;
  startRise: number;
  startRun: number;
  /** Whether to show coordinate labels next to beacons */
  showCoords: boolean;
}

export interface ParsedEquation {
  valid: boolean;
  rise: number;
  run: number;
  b: number;
  error?: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  bestScore: number;
  lives: number;
  wave: number;
  streak: number;
  bestStreak: number;
  player: {
    b: number;
    rise: number;
    run: number;
    mode: ControlMode;
    alignedCount: number;
    totalBeacons: number;
    allAligned: boolean;
    equation: string;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setBeam(rise: number, run: number, b: number): void;
  fire(): boolean;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
