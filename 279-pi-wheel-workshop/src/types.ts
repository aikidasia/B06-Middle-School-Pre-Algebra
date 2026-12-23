export type StageKind =
  | 'roll_diameter'
  | 'roll_radius'
  | 'wedge_area'
  | 'semicircle'
  | 'composite'
  | 'dual_gear';

export type MeasureMode = 'r' | 'd';

export type InventorMood = 'idle' | 'measure' | 'cheer' | 'duck';

export type StagePhase =
  | 'calibrate'
  | 'roll'
  | 'slice'
  | 'unfold'
  | 'answer'
  | 'answer2'
  | 'snap'
  | 'crank'
  | 'complete';

export interface AnswerChoice {
  label: string;
  value: number;
  correct: boolean;
  errorMsg?: string;
}

export interface StageConfig {
  id: number;
  title: string;
  shortTitle: string;
  kind: StageKind;
  unit: 'cm' | 'm';
  prompt: string;
  hint: string;
  summaryFormula: string;
  successNote: string;
  targetR: number;
  targetD: number;
  targetC?: number;
  targetA?: number;
  targetPerimeter?: number;
  defaultMode: MeasureMode;
  sliderMin: number;
  sliderMax: number;
  initialInput: number;
  /** For composite stage: rectangle dimensions */
  rectW?: number;
  rectH?: number;
  /** For dual gear stage: secondary wheel target radius/diameter */
  targetR2?: number;
  targetD2?: number;
  /** Multiple choice verification steps (Area / Perimeter) */
  question1?: string;
  choices1?: AnswerChoice[];
  question2?: string;
  choices2?: AnswerChoice[];
}

export interface WorkshopPublicState {
  screen: 'title' | 'playing' | 'gameover';
  score: number;
  lives: number;
  stageIndex: number;
  stageId: number;
  stageTitle: string;
  phase: StagePhase;
  measureMode: MeasureMode;
  inputValue: number;
  currentR: number;
  currentD: number;
  activeWheel: 1 | 2;
  rollProgress: number;
  wedgeCount: number;
  unfolded: boolean;
  mistakes: number;
  completedStages: number;
  player: {
    mood: InventorMood;
  };
}

export interface GameHandle {
  state: WorkshopPublicState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startGame(): void;
  goToStage(index: number): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
