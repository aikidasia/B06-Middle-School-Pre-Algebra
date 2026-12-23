export interface Point {
  x: number;
  y: number;
}

export type TranslateCommand = {
  type: 'translate';
  dx: number;
  dy: number;
};

export type ReflectCommand = {
  type: 'reflect';
  axis: 'x' | 'y';
};

export type RotateCommand = {
  type: 'rotate';
  angle: 90 | -90 | 180; // 90 = 90° CCW, -90 = 90° CW, 180 = 180°
};

export type TransformCommand = TranslateCommand | ReflectCommand | RotateCommand;

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  budget: number;
  start: Point[];
  target: Point[];
  solution: TransformCommand[];
  hint: string;
}

export type ScreenMode = 'title' | 'playing' | 'gameover';
export type PlaybackStatus = 'editing' | 'playing' | 'won' | 'missed';

export interface TrailGhost {
  vertices: Point[];
  alpha: number;
  color: string;
  stepIndex: number;
}

export interface StepGhost {
  vertices: Point[];
  stepIndex: number;
  label: string;
}

export interface SparkParticle {
  x: number; // grid coords
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface SaveData {
  schemaVersion: number;
  currentLevelIndex: number;
  completedLevels: number[];
  bestScore: number;
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  levelIndex: number;
  levelId: number;
  levelName: string;
  totalLevels: number;
  budget: number;
  status: PlaybackStatus;
  commandsCount: number;
  completedCount: number;
  muted: boolean;
  player: {
    x: number;
    y: number;
    vertices: Point[];
  };
  targetVertices: Point[];
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadLevel(index: number): void;
  addCommand(cmd: TransformCommand): boolean;
  removeCommand(index: number): void;
  clearCommands(): void;
  playSequence(): void;
  rewind(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
