export type ScreenMode = 'title' | 'playing' | 'gameover' | 'victory';

export type ChallengeType =
  | '2d-hypotenuse'
  | '2d-missing-leg-b'
  | '2d-missing-leg-a'
  | '3d-box-diagonal'
  | 'converse-90';

export interface AnchorRouteOption {
  id: string;
  label: string;
  /** Offset in Y on the target tower (meters in world scale) */
  yOffset: number;
  /** Whether this route passes through the live electrical power arc */
  hitsHazard: boolean;
}

export interface LevelConfig {
  id: number;
  districtIndex: number;
  districtName: string;
  title: string;
  type: ChallengeType;
  /** 2D horizontal run a, vertical drop b, hypotenuse c */
  a: number;
  b: number;
  c: number;
  /** Optional 3D cargo box dimensions (l, w, h) */
  boxL?: number;
  boxW?: number;
  boxH?: number;
  /** Exact target value for numeric challenges */
  targetValue: number;
  /** Allowed absolute tolerance (meters) */
  tolerance: number;
  /** Slider bounds */
  minVal: number;
  maxVal: number;
  step: number;
  initialGuess: number;
  /** For converse-90: true if a^2 + b^2 === c^2 */
  isRightAngle?: boolean;
  /** Optional live power-line electrical arc hazard */
  hasHazard?: boolean;
  routes?: AnchorRouteOption[];
  prompt: string;
  hint: string;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  levelIndex: number;
  totalLevels: number;
  districtIndex: number;
  completedLevels: number[];
  currentValue: number;
  selectedRouteIndex: number;
  cableStatus: 'idle' | 'testing' | 'taut' | 'snapped' | 'slack' | 'zapped';
  player: {
    x: number;
    y: number;
    z: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectLevel(index: number): void;
  setAnswer(value: number): void;
  selectRoute(index: number): void;
  submitTest(): void;
  submitConverse(isRight: boolean): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
