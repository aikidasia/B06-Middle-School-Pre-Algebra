export type AngleRule = 'vertical' | 'complementary' | 'supplementary' | 'adjacent';

export interface LinearExpr {
  coeff: number;
  constant: number;
  text: string;
}

export interface AngleProblem {
  rule: AngleRule;
  totalDegrees: number | null; // 90 for complementary, 180 for supplementary, T for adjacent, null for vertical
  exprA: LinearExpr;
  exprB: LinearExpr;
  xSolution: number;
  angleA: number;
  angleB: number;
  targetSlot: 'A' | 'B';
  targetDegrees: number;
  equationText: string;
  hintText: string;
}

export type JunctionStatus = 'unsolved' | 'locked' | 'cracked';

export interface JunctionNode {
  id: number;
  ring: number; // 0 = inner, 1 = outer
  indexInRing: number;
  angleRad: number; // Polar angle on the dome (0..2pi)
  radiusNorm: number; // Normalized radius (0..1 of dome radius)
  paneColor: number; // Hex color for stained-glass pane
  paneColorHex: string;
  paneAccentHex: string;
  problem: AngleProblem;
  status: JunctionStatus;
  crackedOnce: boolean;
  sunlit: boolean;
  x: number; // World/canvas coordinates updated by layout
  y: number;
}

export interface BlueprintDef {
  id: string;
  roman: string;
  name: string;
  subtitle: string;
  rings: { count: number; radiusNorm: number; angleOffsetRad: number }[];
  difficulty: 1 | 2 | 3 | 4;
  allowedRules: AngleRule[];
  sunbeamSpeed: number; // radians per second
  sunbeamArcRad: number;
}

export type ScreenMode = 'title' | 'playing' | 'victory' | 'gameover';

export interface SaveData {
  highScore: number;
  unlockedBlueprintIndex: number;
  completedBlueprints: string[];
}

export interface GameStateSnapshot {
  screen: ScreenMode;
  score: number;
  lives: number;
  maxLives: number;
  streak: number;
  bestStreak: number;
  restorations: number;
  blueprintIndex: number;
  blueprintName: string;
  solvedCount: number;
  totalCount: number;
  selectedJunctionId: number | null;
  inspectionStep: 1 | 2;
  sunlitJunctionIds: number[];
  player: {
    activeJunctionId: number | null;
    dialDegrees: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  selectJunction(id: number): void;
  startBlueprint(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
