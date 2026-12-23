export type Side = 'left' | 'right';
export type SolutionType = 'unique' | 'none' | 'infinite';
export type GameScreen = 'title' | 'playing' | 'puzzle' | 'gameover' | 'victory';

export interface VarNode {
  kind: 'var';
  id: string;
  coeff: number;
}

export interface ConstNode {
  kind: 'const';
  id: string;
  value: number;
}

export interface GroupNode {
  kind: 'group';
  id: string;
  coeff: number;
  xCoeff: number;
  constant: number;
}

export type ExprNode = VarNode | ConstNode | GroupNode;

export interface EquationState {
  left: ExprNode[];
  right: ExprNode[];
}

export interface LevelSpec {
  id: number;
  title: string;
  tier: string;
  hint: string;
  initial: {
    left: Omit<VarNode, 'id'>[] | Array<Omit<VarNode, 'id'> | Omit<ConstNode, 'id'> | Omit<GroupNode, 'id'>>;
    right: Array<Omit<VarNode, 'id'> | Omit<ConstNode, 'id'> | Omit<GroupNode, 'id'>>;
  };
}

export type BalanceOp =
  | { kind: 'addVar'; coeff: number; label: string }
  | { kind: 'addConst'; value: number; label: string }
  | { kind: 'divide'; divisor: number; label: string };

export interface EquationEval {
  solutionType: SolutionType;
  uniqueValue: number | null; // integer or clean decimal if unique
  uniqueLabel: string | null; // e.g. "5" or "-3" or "3/2"
  hasGroups: boolean;
  canCombineLeft: boolean;
  canCombineRight: boolean;
  isSolvedUnique: boolean;
  isCancelledContradiction: boolean;
  isCancelledIdentity: boolean;
  divideFactor: number | null;
  leftX: number;
  leftC: number;
  rightX: number;
  rightC: number;
}

export interface PipePuzzleState {
  active: boolean;
  targets: number[];
  reels: number[];
  locked: boolean[];
  timeLeft: number;
  maxTime: number;
  spinTimer: number;
  spinInterval: number;
}

export interface GameRuntimeState {
  screen: GameScreen;
  score: number;
  lives: number;
  maxLives: number;
  levelIndex: number;
  totalLevels: number;
  streak: number;
  bestStreak: number;
  pressure: number;
  stepsTaken: number;
  endless: boolean;
  muted: boolean;
  player: {
    x: number;
    y: number;
    equation: string;
    solutionType: SolutionType;
  };
  puzzle: PipePuzzleState;
}

export interface GameHandle {
  state: GameRuntimeState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startShift(): void;
  triggerPuzzleForTest(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
