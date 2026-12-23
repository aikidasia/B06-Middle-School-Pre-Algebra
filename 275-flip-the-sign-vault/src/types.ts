export type InequalityOp = '<' | '>' | '<=' | '>=';

export type SolveStage = 'step1' | 'step2' | 'align' | 'echo_offer' | 'resolved';

export type ScreenState = 'title' | 'playing' | 'gameover';

export type PuzzleForm = 'mul' | 'div';

export interface OperationChoice {
  id: string;
  label: string;
  isCorrect: boolean;
  isNegativeFactor?: boolean;
  hint: string;
}

export interface InequalityPuzzle {
  id: string;
  vaultIndex: number;
  artifactName: string;
  artifactFrame: number; // 0..3 in vault_artifacts_4x1
  isEcho: boolean;
  form: PuzzleForm;
  /** For 'mul': coeff * x + constant op rhs. For 'div': x / coeff + constant op rhs */
  coeff: number;
  constant: number;
  rhs: number;
  initialOp: InequalityOp;
  /** After step 1: coeff * x op rhs1 (or x / coeff op rhs1) */
  rhsAfterStep1: number;
  /** Final numeric boundary x [finalOp] solution */
  solution: number;
  /** True when coeff < 0 (requires flipping inequality sign in Step 3) */
  needsFlip: boolean;
  finalOp: InequalityOp;
  isClosedEndpoint: boolean;
  step1Choices: OperationChoice[];
  step2Choices: OperationChoice[];
}

export interface VaultSaveData {
  schemaVersion: number;
  highScore: number;
  totalVaultsCracked: number;
  totalEchoesCracked: number;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  streak: number;
  maxStreak: number;
  vaultIndex: number;
  totalVaults: number;
  echoesCracked: number;
  stage: SolveStage;
  isEchoActive: boolean;
  railFlipped: boolean;
  currentOp: InequalityOp;
  chosenClosed: boolean;
  solution: number;
  needsFlip: boolean;
  victory: boolean;
  player: {
    x: number;
    y: number;
    aimDir: 'left' | 'right';
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  chooseOperation(index: number): void;
  toggleSign(): void;
  toggleEndpoint(): void;
  fireLaser(): void;
  acceptEcho(): void;
  skipEcho(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
