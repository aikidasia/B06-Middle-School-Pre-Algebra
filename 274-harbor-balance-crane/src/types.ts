export type EquationForm = 'px_plus_q' | 'p_group_x_plus_q';

export type ShipType = 'bulk' | 'speed' | 'mystery';

export type OperationKind = 'add' | 'sub' | 'div' | 'mul';

export interface OperationAction {
  kind: OperationKind;
  value: number;
  label: string;
  category: 'ballast' | 'factor';
}

export interface EquationState {
  id: number;
  form: EquationForm;
  p: number;
  q: number;
  r: number;
  initialP: number;
  initialQ: number;
  initialR: number;
  solutionX: number;
  step: 0 | 1 | 2;
  encryptedSign: boolean;
  signRevealed: boolean;
  tilted: boolean;
  tiltDir: -1 | 0 | 1;
  cleanSolve: boolean;
}

export interface OperationResult {
  ok: boolean;
  solved: boolean;
  tiltDir: -1 | 0 | 1;
  message: string;
  nextState: EquationState;
}

export interface ShipWaveConfig {
  id: ShipType;
  name: string;
  subtitle: string;
  spriteKey: string;
  equationsCount: number;
  timeLimitSec?: number;
  encrypted?: boolean;
}

export type ScreenMode = 'title' | 'playing' | 'gameover';

export interface GamePublicState {
  screen: ScreenMode;
  score: number;
  lives: number;
  streak: number;
  bestStreak: number;
  solvedCount: number;
  totalEquations: number;
  shipIndex: number;
  shipType: ShipType;
  equationIndex: number;
  equationText: string;
  equationStep: number;
  tilted: boolean;
  bothSides: boolean;
  timerSec: number | null;
  player: {
    x: number;
    y: number;
    state: string;
  };
}

export interface GameHandle {
  state: GamePublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  applyOp(kind: OperationKind, value: number, bothSides?: boolean): boolean;
  quickReset(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
