export type ApparatusType = 'spinner' | 'coin' | 'die' | 'marble_bag';

export interface StageOutcome {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  /** Advertised weight (integer count of equal slices / faces / marbles) */
  advertisedWeight: number;
  /** Actual true weight used during trials before any auto-swap */
  trueWeight: number;
  /** Optional post-swap weight triggered after swapThreshold trials */
  swappedWeight?: number;
}

export interface StageConfig {
  name: string;
  type: ApparatusType;
  outcomes: StageOutcome[];
}

export interface MysteryTwist {
  triggerTrial: number;
  title: string;
  description: string;
  /** If true, true weights switch to swappedWeight at triggerTrial (rigging the odds). If false, it's a fair cosmetic/ticket bonus! */
  changesProbabilities: boolean;
}

export interface BoothConfig {
  id: string;
  index: number;
  name: string;
  shortName: string;
  subtitle: string;
  stage1: StageConfig;
  stage2: StageConfig;
  targetLabel: string;
  /** Predicate on (stage1Id, stage2Id) identifying favorable compound outcomes */
  isFavorable: (s1Id: string, s2Id: string) => boolean;
  /** True verdict of the official booth */
  isRigged: boolean;
  /** Explanation shown in the Auditor Verdict Report */
  auditExplanation: string;
  /** Optional hidden mystery multiplier or auto probability swap */
  twist?: MysteryTwist;
}

export interface CompoundOutcome {
  key: string; // `${s1.id}|${s2.id}`
  s1Id: string;
  s2Id: string;
  s1Label: string;
  s2Label: string;
  s1Short: string;
  s2Short: string;
  s1Color: string;
  s2Color: string;
  isFavorable: boolean;
  /** Exact theoretical probability based on advertised weights */
  theoProb: number;
  theoNum: number;
  theoDen: number;
}

export interface TheoChoice {
  label: string;
  num: number;
  den: number;
  pct: number;
  isCorrect: boolean;
}

export interface BoothProgress {
  audited: boolean;
  verdictCorrect: boolean;
  playerVerdict: 'fair' | 'rigged' | null;
  theoLocked: boolean;
  theoBonusAwarded: boolean;
  trials: number;
  counts: Record<string, number>;
  selectedKeys: string[];
  twistTriggered: boolean;
  convergedOnce: boolean;
  /** Custom Stage 1 weights if tuned by player (null = official booth) */
  customStage1Weights: number[] | null;
}

export type DiagramMode = 'tree' | 'grid';
export type ScreenState = 'title' | 'playing' | 'gameover';

export interface GameSnapshot {
  screen: ScreenState;
  score: number;
  highScore: number;
  lives: number;
  boothIndex: number;
  boothName: string;
  diagramMode: DiagramMode;
  trials: number;
  targetHits: number;
  theoProb: number;
  expProb: number;
  converged: boolean;
  diverged: boolean;
  theoLocked: boolean;
  twistTriggered: boolean;
  badgesEarned: number;
  totalBooths: number;
  muted: boolean;
  player: {
    x: number;
    y: number;
    auditorRank: string;
  };
}

export interface GameHandle {
  state: GameSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectBooth(index: number): void;
  setDiagramMode(mode: DiagramMode): void;
  runTrials(count: number): void;
  lockTheoreticalAnswer(correct: boolean): void;
  stampVerdict(verdict: 'fair' | 'rigged'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
