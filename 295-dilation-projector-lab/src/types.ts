export interface Point {
  x: number;
  y: number;
}

export interface PolygonSlide {
  id: string;
  name: string;
  tier: number;
  vertices: Point[];
  labels: string[];
  targetK: number;
}

export const LENS_STOPS = [0.25, 0.5, 0.75, 1.5, 2, 2.5, 3, 4] as const;
export type LensStop = (typeof LENS_STOPS)[number];

export type GameScreen = 'title' | 'playing' | 'gameover';

export type ProjectionPhase = 'idle' | 'projecting' | 'aligned' | 'missed';

export interface GameStateSnapshot {
  screen: GameScreen;
  score: number;
  lives: number;
  timeLeft: number;
  streak: number;
  bestStreak: number;
  alignments: number;
  attempts: number;
  cracks: number;
  slideIndex: number;
  tier: number;
  selectedK: number;
  targetK: number;
  phase: ProjectionPhase;
  highScore: number;
  player: {
    x: number;
    y: number;
    k: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  start(): void;
  selectK(k: number): void;
  fire(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
