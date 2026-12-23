export type ProblemType = 'total' | 'difference';
export type HeavierSide = 'freight' | 'passenger';
export type MedalTier = 'none' | 'bronze' | 'silver' | 'gold';
export type GameScreen = 'title' | 'playing' | 'gameover';

export interface LevelDef {
  id: number;
  code: string;
  name: string;
  ratioP: number;
  ratioF: number;
  problemType: ProblemType;
  givenValue: number;
  heavier?: HeavierSide;
  carCap?: number;
  orderHtml: string;
  orderPlain: string;
  hintText: string;
  expectedPassTons: number;
  expectedFreightTons: number;
}

export interface YardUpgrade {
  id: string;
  name: string;
  desc: string;
  requiredClears: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevelId: number;
  medals: Record<number, MedalTier>;
  highScore: number;
  totalScore: number;
}

export interface DispatchEvaluation {
  ok: boolean;
  reason: 'ok' | 'ratio' | 'cap' | 'value';
  message: string;
  passTons: number;
  freightTons: number;
  activeBoxCount: number;
}

export interface BoardState {
  screen: GameScreen;
  levelIndex: number;
  levelId: number;
  passBoxes: number;
  freightBoxes: number;
  perBoxValue: number;
  attempts: number;
  stamped: boolean;
  alarmTimer: number;
  score: number;
  lives: number;
  clearedCount: number;
  player: {
    passBoxes: number;
    freightBoxes: number;
    perBoxValue: number;
  };
}

export interface GameHandle {
  state: BoardState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  setBoard(passBoxes: number, freightBoxes: number, perBoxValue: number): void;
  stamp(): DispatchEvaluation;
  loadLevel(index: number): void;
  startGame(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
