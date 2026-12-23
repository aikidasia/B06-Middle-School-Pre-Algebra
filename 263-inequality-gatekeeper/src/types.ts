export type InequalityOp = '<' | '<=' | '>' | '>=';
export type CircleType = 'open' | 'closed';
export type RayDir = 'left' | 'right';
export type GameScreen = 'title' | 'playing' | 'gameover';
export type WavePhase = 'configuring' | 'testing' | 'feedback' | 'transition';

export interface RideAttraction {
  id: string;
  name: string;
  iconFrame: number; // 0: coaster, 1: ferris, 2: drop tower, 3: bumper car
  unlockAtWave: number;
  tagline: string;
}

export interface RiderSpec {
  value: number;
  kind: 'kid' | 'adult' | 'vip';
  isVip?: boolean;
}

export interface WaveRule {
  waveNumber: number;
  rideIndex: number;
  metricName: 'Height' | 'Weight';
  variable: 'h' | 'w';
  unit: 'cm' | 'kg';
  phrasePrefix: string; // e.g. "At least", "Under", "No more than"
  boundary: number;
  operator: InequalityOp;
  expectedCircle: CircleType;
  expectedRay: RayDir;
  minTick: number;
  maxTick: number;
  tickStep: number;
  riders: RiderSpec[];
  hasVipRush: boolean;
  tutorialHint?: string;
}

export interface GateConfig {
  boundary: number;
  circle: CircleType;
  ray: RayDir;
  locked: boolean;
}

export interface SaveProgress {
  schemaVersion: number;
  highScore: number;
  bestWave: number;
  unlockedBlueprints: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  phase: WavePhase;
  score: number;
  highScore: number;
  lives: number;
  wave: number;
  blueprints: number;
  streak: number;
  gate: GateConfig;
  target: {
    boundary: number;
    circle: CircleType;
    ray: RayDir;
    operator: InequalityOp;
    ruleText: string;
  };
  player: { x: number; y: number };
  activeRiders: number;
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setGate(boundary: number, circle: CircleType, ray: RayDir): void;
  lockGate(): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
