export interface Point2D {
  x: number;
  y: number;
}

export interface MissionDef {
  id: number;
  code: string;
  title: string;
  brief: string;
  start: Point2D;
  target: Point2D;
  isExactInteger: boolean;
  difficulty: 'CADET' | 'DISPATCH' | 'VETERAN' | 'ENDLESS';
}

export interface DroneUpgrades {
  batteryTier: number; // 0..3 -> max range 14, 18, 23, 28 km
  rotorTier: number;   // 0..2 -> flight speed multiplier
  radarTier: number;   // 0..2 -> enhanced radar pulse rings
}

export interface SaveData {
  schemaVersion: number;
  highScore: number;
  bestStreak: number;
  highestMissionIndex: number;
  exactVectorsTotal: number;
  upgrades: DroneUpgrades;
}

export type ScreenState = 'title' | 'playing' | 'gameover';

export type FlightPhase =
  | 'planning'   // Waiting for dx/dy & battery allocation
  | 'scanning'   // Battery range ring sweeping out
  | 'flying'     // Drone flying along diagonal vector
  | 'docked'     // Mission succeeded! Green radar ping
  | 'hovering';  // Underestimated charge -> safe hover short of pad

export interface FlightResult {
  success: boolean;
  exact: boolean;
  firstTry: boolean;
  overcharged: boolean;
  allocatedCharge: number;
  trueDistance: number;
  shortfall: number;
  pointsEarned: number;
  upgradeUnlocked: string | null;
}

export interface GameStateSnapshot {
  screen: ScreenState;
  score: number;
  lives: number;
  streak: number;
  missionIndex: number;
  missionCode: string;
  phase: FlightPhase;
  start: Point2D;
  target: Point2D;
  dx: number;
  dy: number;
  legsPlaced: boolean;
  trueDistance: number;
  maxBattery: number;
  exactVectors: number;
  player: {
    x: number;
    y: number;
    gridX: number;
    gridY: number;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  snapLegs(): void;
  launch(charge: number): void;
  nextMission(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
