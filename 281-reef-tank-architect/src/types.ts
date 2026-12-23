export type PrismKind = 'rect' | 'tri';

export type RotationDeg = 0 | 90 | 180 | 270;

export interface Vec2 {
  x: number;
  z: number;
}

export interface PrismModuleSpec {
  id: string;
  label: string;
  kind: PrismKind;
  /** Local X dimension in meters (for right triangle: leg A along +X) */
  width: number;
  /** Local Z dimension in meters (for right triangle: leg B along +Z) */
  depth: number;
  /** Vertical height in meters along +Y */
  height: number;
  /** Accent tint for subtle architectural distinction */
  accentColor: string;
}

export interface PlacedPrism {
  spec: PrismModuleSpec;
  /** Integer grid anchor X (meters) */
  gx: number;
  /** Integer grid anchor Z (meters) */
  gz: number;
  /** Rotation in 90-degree increments around Y */
  rot: RotationDeg;
}

export interface PillarSpec {
  /** Integer grid X of pillar min corner */
  gx: number;
  /** Integer grid Z of pillar min corner */
  gz: number;
  width: number;
  depth: number;
  height: number;
}

export interface SuggestedPlacement {
  moduleId: string;
  gx: number;
  gz: number;
  rot: RotationDeg;
}

export interface ExhibitLevel {
  id: number;
  name: string;
  clientName: string;
  brief: string;
  gridWidth: number;
  gridDepth: number;
  pillars: PillarSpec[];
  modules: PrismModuleSpec[];
  suggestedPlacements: SuggestedPlacement[];
  patienceSeconds: number;
}

export interface WeldedSeam {
  id: string;
  prismAId: string;
  prismBId: string;
  p0: Vec2;
  p1: Vec2;
  length: number;
  height: number;
  area: number;
}

export interface PrismBreakdown {
  id: string;
  label: string;
  kind: PrismKind;
  width: number;
  depth: number;
  height: number;
  hypotenuse: number;
  baseArea: number;
  perimeter: number;
  volume: number;
  rawSurfaceArea: number;
}

export interface CompositeMetrics {
  totalVolume: number;
  rawSurfaceArea: number;
  totalSeamArea: number;
  exteriorSurfaceArea: number;
  seams: WeldedSeam[];
  isConnected: boolean;
  breakdowns: PrismBreakdown[];
}

export type GameScreen = 'title' | 'playing' | 'review' | 'gameover';

export interface LevelProgress {
  stars: number;
  bestScore: number;
}

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  totalScore: number;
  levels: Record<number, LevelProgress>;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    score: number;
    lives: number;
    levelId: number;
    levelName: string;
    placedCount: number;
    requiredCount: number;
    isConnected: boolean;
    xrayMode: boolean;
    patiencePct: number;
    totalVolume: number;
    exteriorSurfaceArea: number;
    rawSurfaceArea: number;
    totalSeamArea: number;
    seamCount: number;
    starsEarned: number;
    player: { x: number; y: number; z: number };
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startLevel(levelId?: number): void;
  toggleXray(): void;
  autoPlaceBlueprint(): void;
  submitValues(volume: number, glassArea: number): { ok: boolean; reason: string };
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
