export type RuleType = 'merger' | 'splitter' | 'power' | 'inverter' | 'zero';

export type ExprNode =
  | { kind: 'pow'; base: string; exp: number }
  | { kind: 'one' }
  | { kind: 'recip'; inner: ExprNode }
  | { kind: 'mul'; left: ExprNode; right: ExprNode }
  | { kind: 'div'; num: ExprNode; den: ExprNode }
  | { kind: 'nested'; inner: ExprNode; exp: number };

export interface RuleGearSpec {
  id: RuleType;
  name: string;
  lawName: string;
  formula: string;
  keyNum: number;
  colorHex: string;
  colorInt: number;
  spriteKey: string;
  spritePath: string;
}

export interface CustomGearPart {
  id: string;
  name: string;
  effect: string;
  bonusTag: string;
  colorHex: string;
  colorInt: number;
}

export interface EquationSpec {
  id: string;
  tier: number;
  base: string;
  initial: ExprNode;
  target: ExprNode;
  targetText: string;
}

export interface RuleStepResult {
  valid: boolean;
  rule: RuleType;
  nextExpr?: ExprNode;
  stepMath?: string;
  overloadTitle?: string;
  overloadReason?: string;
  expandedCorrection?: string;
  recommendedRule?: RuleType;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  solved: number;
  streak: number;
  tier: number;
  surgeCharge: number;
  surgeActive: boolean;
  surgeMultiplier: number;
  sparks: number;
  rhythmRemaining: number;
  rhythmDuration: number;
  currentExpr: string;
  targetExpr: string;
  validRules: RuleType[];
  unlockedParts: string[];
  installedParts: string[];
  muted: boolean;
  player: {
    x: number;
    y: number;
    overloads: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  applyRule?(rule: RuleType): void;
  startGame?(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
