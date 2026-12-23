export type SegmentType =
  | 'steady'
  | 'sprint'
  | 'pause'
  | 'reverse'
  | 'accel'
  | 'decel';

export type GraphMode = 'distance' | 'speed';

export type MissionCategory = 'storyboard' | 'stunt' | 'sandbox';

export interface SegmentMeta {
  type: SegmentType;
  label: string;
  shortLabel: string;
  kind: 'Linear' | 'Nonlinear' | 'Stop';
  cardClass: 'linear' | 'nonlinear' | 'stop' | 'reverse';
  color: string;
  deltaDist: number; // change in distance over 2s slot
  slopeHint: string;
  description: string;
}

export interface CheckpointGoal {
  time: number;
  distance: number;
  tolerance: number;
  requireStopped?: boolean;
  label: string;
}

export interface StuntLoopSpec {
  startDist: number;
  endDist: number;
  minEntrySpeed: number; // m/s required to clear loop
}

export interface HeadwindSpec {
  startTime: number;
  endTime: number;
  startDist: number;
  endDist: number;
  dragSpeed: number; // m/s subtracted from rover speed
}

export interface MissionDef {
  id: string;
  category: MissionCategory;
  takeLabel: string;
  title: string;
  objective: string;
  directorTip: string;
  slotCount: number;
  slotDuration: number; // seconds per slot (2s)
  initialDistance: number;
  targetSegments?: SegmentType[]; // renders ghost curve
  checkpoints: CheckpointGoal[];
  stuntLoop?: StuntLoopSpec;
  headwind?: HeadwindSpec;
  droneFollowsTarget?: boolean;
  starterSegments?: SegmentType[];
}

export interface SimSample {
  t: number;
  plannedDist: number;
  actualDist: number;
  plannedSpeed: number;
  actualSpeed: number;
  accel: number;
  activeSlotIndex: number;
  activeSegment: SegmentType | null;
  inLoop: boolean;
  loopProgress: number; // 0..1 around 360 deg
  loopStalled: boolean;
  loopCleared: boolean;
  inWind: boolean;
  statusTag: string;
}

export interface EvalResult {
  passed: boolean;
  stars: number;
  accuracy: number; // 0..100
  headline: string;
  feedback: string;
  checkpointHits: boolean[];
}

export interface SaveData {
  schemaVersion: number;
  completedIds: string[];
  bestStars: Record<string, number>;
  lastMissionId: string;
}

export interface GameStateSnapshot {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  missionId: string;
  graphMode: GraphMode;
  isPlaying: boolean;
  currentTime: number;
  totalDuration: number;
  segments: (SegmentType | null)[];
  selectedSlot: number;
  completedCount: number;
  player: {
    distance: number;
    speed: number;
    inLoop: boolean;
    loopStalled: boolean;
    inWind: boolean;
  };
}

export interface GameHandle {
  state: GameStateSnapshot;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  loadMission(id: string): void;
  setSegments(segs: (SegmentType | null)[]): void;
  setGraphMode(mode: GraphMode): void;
  playTimeline(): void;
  rewindTimeline(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
