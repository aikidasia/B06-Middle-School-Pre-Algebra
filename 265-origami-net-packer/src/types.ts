export type SolidType = 'rectangular_prism' | 'triangular_prism' | 'square_pyramid';

export type WrapPattern = 'polka' | 'stripes' | 'stars' | 'gingham';

export type FaceShape = 'rectangle' | 'triangle';

export interface FaceSpec {
  id: string;
  label: string;
  shape: FaceShape;
  /** Width (for rectangle) or base (for triangle) in cm */
  dimA: number;
  /** Height (for rectangle) or perpendicular altitude (for triangle) in cm */
  dimB: number;
  /** Exact area in cm² */
  area: number;
  /** Friendly formula hint, e.g. "4 × 3" or "½ × 6 × 4" */
  formulaHint: string;
  /** Whether this face is hidden when resting closed on the table (bottom/back) */
  isHiddenWhenClosed?: boolean;
}

export interface ScrapTileSpec {
  id: string;
  label: string;
  /** Width in cm grid cells */
  w: number;
  /** Height in cm grid cells */
  h: number;
  /** Exact area in cm² */
  area: number;
  /** Visual note if this tile represents two triangles paired into a rectangle */
  pairNote?: string;
  color: string;
}

export interface ScrapBudgetSpec {
  gridCols: number;
  gridRows: number;
  tiles: ScrapTileSpec[];
}

export interface LevelConfig {
  id: number;
  orderNumber: string;
  title: string;
  client: string;
  solidType: SolidType;
  solidLabel: string;
  wrapPattern: WrapPattern;
  wrapName: string;
  /** Dimensions in cm */
  dims: {
    length: number; // X width / base
    width: number;  // Z depth / base
    height: number; // Y height (for prism) or triangle altitude (for tri prism) or slant height (for pyramid)
    slant?: number; // slant side for triangular prism
  };
  /** Visual scale factor (world units per cm) so every solid fits nicely on the table */
  worldScale: number;
  faces: FaceSpec[];
  totalSurfaceArea: number;
  tip: string;
  scrapBudget?: ScrapBudgetSpec;
}

export type GameScreen = 'title' | 'playing' | 'gameover';

export type OrderPhase = 'unfold_measure' | 'scrap_pack' | 'folding_result';

export interface SaveData {
  schemaVersion: number;
  unlockedLevel: number;
  completedLevels: number[];
  starsByLevel: Record<number, number>;
  highScore: number;
}

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  levelIndex: number;
  levelTitle: string;
  phase: OrderPhase;
  foldAmount: number;
  measuredFaceIds: string[];
  totalFaces: number;
  measuredSum: number;
  orderedArea: number;
  targetArea: number;
  scrapPackedCount: number;
  scrapTotalCount: number;
  player: { x: number; y: number; z: number };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  selectLevel(index: number): void;
  setFold(t: number): void;
  measureFace(faceId: string): void;
  measureAllFaces(): void;
  submitOrder(orderedCm2?: number): void;
  autoPackScrap(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
