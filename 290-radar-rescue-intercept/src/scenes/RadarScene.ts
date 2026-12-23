import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  FeedbackState,
  GameStateSnapshot,
  GridPoint,
  MissionConfig,
  PlotMode,
  ScreenState,
} from '../types';
import {
  GRID_MAX,
  GRID_MIN,
  MISSIONS,
  clipLineToGrid,
  doesPlottedLineMatchEquation,
  pointsEqual,
} from '../missions';
import { RadarAudio } from '../audio';
import { saveRecords } from '../storage';

interface RadarLayout {
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  gridSize: number; // total pixel width/height of the [-6, 6] grid
  cellSize: number; // pixels per 1 grid unit
  left: number;
  top: number;
  right: number;
  bottom: number;
  isPortrait: boolean;
}

interface TrailEcho {
  x: number;
  y: number;
  color: number;
  radius: number;
  alpha: number;
  maxLife: number;
  life: number;
}

interface PingRing {
  x: number;
  y: number;
  color: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

const MAX_LIVES = 4;
const COLOR_EMERALD = 0x19d68e;
const COLOR_AMBER = 0xffae2b;
const COLOR_CYAN = 0x00e5ff;
const COLOR_DANGER = 0xff4d5a;

export class RadarScene extends Phaser.Scene {
  public readonly bus = new EventEmitter();
  private audio!: RadarAudio;

  // Game state
  private screen: ScreenState = 'title';
  private missionIndex = 0;
  private score = 0;
  private highScore = 0;
  private lives = MAX_LIVES;
  private streak = 0;
  private bestStreak = 0;
  private rescuesCompleted = 0;
  private victory = false;
  private mode: PlotMode = 'amber';
  private amberPoints: GridPoint[] = [];
  private cyanPoints: GridPoint[] = [];
  private hintActive = false;
  private feedback: FeedbackState | null = null;
  private paused = false;

  // Resolution / animation state
  private resolving = false;
  private resolveTimer = 0;
  private resolveOutcome: 'none' | 'success' | 'fail' = 'none';
  private resolveTargetGrid: GridPoint | null = null;
  private flashAlpha = 0;
  private flashColor = COLOR_EMERALD;

  // Radar & entity kinematics
  private layout: RadarLayout = {
    width: 1280,
    height: 720,
    centerX: 480,
    centerY: 380,
    gridSize: 520,
    cellSize: 40,
    left: 220,
    top: 120,
    right: 740,
    bottom: 640,
    isPortrait: false,
  };
  private sweepAngle = -Math.PI / 2;
  private hoverGrid: GridPoint | null = null;
  private pointerDownPos: { x: number; y: number } | null = null;
  private elapsedSec = 0;

  // Ship motion t in [0, 1] along their clipped line
  private amberShipT = 0.15;
  private cyanShipT = 0.85;
  private echoSpawnAccum = 0;
  private echoes: TrailEcho[] = [];
  private rings: PingRing[] = [];

  // Chopper state in grid coordinates (can go slightly outside [-6, 6] for standby pad)
  private chopperGrid = { x: -5.4, y: -5.4 };
  private chopperStart = { x: -5.4, y: -5.4 };
  private chopperTarget = { x: -5.4, y: -5.4 };
  private chopperFlightT = 1;
  private chopperFlightDuration = 0.85;
  private chopperHeading = 0;
  private rotorAngle = 0;

  // Phaser display objects
  private bgImage!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private rotorGfx!: Phaser.GameObjects.Graphics;
  private flashRect!: Phaser.GameObjects.Rectangle;
  private shipAmber!: Phaser.GameObjects.Image;
  private shipCyan!: Phaser.GameObjects.Image;
  private chopperSprite!: Phaser.GameObjects.Image;
  private axisTexts: Phaser.GameObjects.Text[] = [];
  private coordTooltip!: Phaser.GameObjects.Text;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'RadarScene' });
  }

  public configure(audio: RadarAudio, initialHighScore: number, initialBestStreak: number): void {
    this.audio = audio;
    this.highScore = initialHighScore;
    this.bestStreak = initialBestStreak;
  }

  preload(): void {
    this.load.image('ocean_radar_bg', 'assets/backgrounds/ocean_radar_bg.png');
    this.load.image('chopper', 'assets/sprites/chopper.png');
    this.load.image('ship_amber', 'assets/sprites/ship_amber.png');
    this.load.image('ship_cyan', 'assets/sprites/ship_cyan.png');
  }

  create(): void {
    // Reset visual collections on scene restart
    this.axisTexts = [];
    this.echoes = [];
    this.rings = [];
    this.resolving = false;
    this.resolveOutcome = 'none';

    this.bgImage = this.add.image(0, 0, 'ocean_radar_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.bgImage.setTint(0x9ec4d8);

    this.gridGfx = this.add.graphics().setDepth(2);
    this.dynamicGfx = this.add.graphics().setDepth(4);

    this.shipAmber = this.add.image(0, 0, 'ship_amber').setOrigin(0.5, 0.5).setDepth(6);
    this.shipCyan = this.add.image(0, 0, 'ship_cyan').setOrigin(0.5, 0.5).setDepth(6);
    this.chopperSprite = this.add.image(0, 0, 'chopper').setOrigin(0.5, 0.5).setDepth(8);
    this.rotorGfx = this.add.graphics().setDepth(9);

    this.coordTooltip = this.add
      .text(0, 0, '(0, 0)', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '13px',
        color: '#19d68e',
        backgroundColor: 'rgba(4, 15, 28, 0.90)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(12)
      .setVisible(false);

    this.flashRect = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, COLOR_EMERALD, 0)
      .setOrigin(0, 0)
      .setDepth(15);

    this.handleResize(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Input handlers on the radar canvas
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.resolving) {
        this.hoverGrid = null;
        return;
      }
      this.hoverGrid = this.screenToGrid(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.resolving) return;
      this.pointerDownPos = { x: pointer.x, y: pointer.y };
      const snapped = this.screenToGrid(pointer.x, pointer.y);
      this.hoverGrid = snapped;
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.resolving) return;
      const down = this.pointerDownPos;
      this.pointerDownPos = null;
      if (down && Math.hypot(pointer.x - down.x, pointer.y - down.y) > 28) {
        return;
      }
      const snapped = this.screenToGrid(pointer.x, pointer.y);
      if (snapped) {
        this.handleGridTap(snapped);
      }
    });

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.emitState();
    this.renderDynamicFrame();
  }

  public getCurrentMission(): MissionConfig {
    return MISSIONS[Math.min(this.missionIndex, MISSIONS.length - 1)];
  }

  public getStateSnapshot(): GameStateSnapshot {
    const m = this.getCurrentMission();
    return {
      screen: this.screen,
      missionIndex: this.missionIndex,
      missionCount: MISSIONS.length,
      missionCodename: m.codename,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: MAX_LIVES,
      streak: this.streak,
      bestStreak: this.bestStreak,
      rescuesCompleted: this.rescuesCompleted,
      victory: this.victory,
      mode: this.mode,
      amberPoints: this.amberPoints.map((p) => ({ ...p })),
      cyanPoints: this.cyanPoints.map((p) => ({ ...p })),
      amberEquation: m.amber.display,
      cyanEquation: m.cyan.display,
      hintActive: this.hintActive,
      resolving: this.resolving,
      feedback: this.feedback ? { ...this.feedback } : null,
      player: {
        x: Math.round(this.chopperGrid.x * 100) / 100,
        y: Math.round(this.chopperGrid.y * 100) / 100,
        mode: this.mode,
      },
    };
  }

  private emitState(): void {
    this.bus.emit('state', this.getStateSnapshot());
  }

  // ---------- Public Game Actions ----------

  public startNewGame(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playPing();
    this.screen = 'playing';
    this.missionIndex = 0;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.streak = 0;
    this.rescuesCompleted = 0;
    this.victory = false;
    this.setupMission(0);
    this.emitState();
  }

  private setupMission(index: number): void {
    this.missionIndex = index;
    this.mode = 'amber';
    this.amberPoints = [];
    this.cyanPoints = [];
    this.hintActive = false;
    this.resolving = false;
    this.resolveOutcome = 'none';
    this.resolveTargetGrid = null;
    this.resolveTimer = 0;
    this.feedback = null;
    this.echoes = [];
    this.rings = [];
    this.amberShipT = 0.12;
    this.cyanShipT = 0.88;
    this.resetChopperToPad();
  }

  private resetChopperToPad(): void {
    this.chopperGrid = { x: -5.35, y: -5.35 };
    this.chopperStart = { x: -5.35, y: -5.35 };
    this.chopperTarget = { x: -5.35, y: -5.35 };
    this.chopperFlightT = 1;
    this.chopperHeading = -Math.PI / 4;
  }

  public selectMode(nextMode: PlotMode): void {
    if (this.screen !== 'playing' || this.resolving) return;
    if (nextMode === 'dispatch' && (this.amberPoints.length < 2 || this.cyanPoints.length < 2)) {
      this.feedback = {
        text: 'Plot both Amber and Cyan tracks first before dispatching.',
        kind: 'info',
      };
      this.audio?.playError();
      this.emitState();
      return;
    }
    this.mode = nextMode;
    this.audio?.playClick();
    if (nextMode === 'amber' && this.amberPoints.length === 2) {
      this.amberPoints = [];
    } else if (nextMode === 'cyan' && this.cyanPoints.length === 2) {
      this.cyanPoints = [];
    }
    this.emitState();
  }

  public undoPoint(): void {
    if (this.screen !== 'playing' || this.resolving) return;
    this.audio?.playClick();
    if (this.mode === 'dispatch') {
      this.cyanPoints.pop();
      this.mode = 'cyan';
    } else if (this.mode === 'cyan') {
      if (this.cyanPoints.length > 0) {
        this.cyanPoints.pop();
      } else if (this.amberPoints.length > 0) {
        this.amberPoints.pop();
        this.mode = 'amber';
      }
    } else if (this.amberPoints.length > 0) {
      this.amberPoints.pop();
    }
    this.feedback = null;
    this.emitState();
  }

  public clearCurrent(): void {
    if (this.screen !== 'playing' || this.resolving) return;
    this.audio?.playClick();
    if (this.mode === 'amber') {
      this.amberPoints = [];
    } else if (this.mode === 'cyan') {
      this.cyanPoints = [];
    } else {
      this.amberPoints = [];
      this.cyanPoints = [];
      this.mode = 'amber';
    }
    this.feedback = null;
    this.emitState();
  }

  public toggleHint(): void {
    if (this.screen !== 'playing' || this.resolving) return;
    this.audio?.playClick();
    this.hintActive = !this.hintActive;
    if (this.hintActive) {
      const m = this.getCurrentMission();
      if (this.mode === 'amber') {
        this.feedback = {
          text: `HINT (Alpha): Start at y-intercept (0, ${m.amber.yIntercept}), slope = ${m.amber.slopeText}.`,
          kind: 'info',
        };
      } else if (this.mode === 'cyan') {
        this.feedback = {
          text: `HINT (Bravo): Start at y-intercept (0, ${m.cyan.yIntercept}), slope = ${m.cyan.slopeText}.`,
          kind: 'info',
        };
      } else {
        this.feedback = {
          text: 'HINT: Tap where the two tracks cross — or flag Parallel / Same Line.',
          kind: 'info',
        };
      }
    }
    this.emitState();
  }

  public handleGridTap(pt: GridPoint): void {
    if (this.screen !== 'playing' || this.resolving) return;
    this.audio?.unlockAndStartBgm();

    if (this.mode === 'amber') {
      if (this.amberPoints.length === 1 && pointsEqual(this.amberPoints[0], pt)) {
        this.amberPoints = [];
        this.audio?.playClick();
        this.emitState();
        return;
      }
      if (this.amberPoints.length >= 2) {
        this.amberPoints = [pt];
        this.audio?.playClick();
      } else {
        this.amberPoints.push(pt);
        this.spawnPing(pt, COLOR_AMBER);
        if (this.amberPoints.length === 2) {
          this.audio?.playLock();
          this.feedback = null;
          this.mode = this.cyanPoints.length < 2 ? 'cyan' : 'dispatch';
        } else {
          this.audio?.playClick();
        }
      }
      this.emitState();
      return;
    }

    if (this.mode === 'cyan') {
      if (this.cyanPoints.length === 1 && pointsEqual(this.cyanPoints[0], pt)) {
        this.cyanPoints = [];
        this.audio?.playClick();
        this.emitState();
        return;
      }
      if (this.cyanPoints.length >= 2) {
        this.cyanPoints = [pt];
        this.audio?.playClick();
      } else {
        this.cyanPoints.push(pt);
        this.spawnPing(pt, COLOR_CYAN);
        if (this.cyanPoints.length === 2) {
          this.audio?.playLock();
          this.feedback = null;
          this.mode = this.amberPoints.length < 2 ? 'amber' : 'dispatch';
        } else {
          this.audio?.playClick();
        }
      }
      this.emitState();
      return;
    }

    // Dispatch mode: verify both plotted tracks + tapped intersection coordinate
    this.evaluateDispatch({ kind: 'point', pt });
  }

  public flagSpecialCase(special: 'no_solution' | 'infinite'): void {
    if (this.screen !== 'playing' || this.resolving) return;
    this.audio?.unlockAndStartBgm();
    if (this.amberPoints.length < 2 || this.cyanPoints.length < 2) {
      this.audio?.playError();
      this.feedback = {
        text: 'Plot both Amber and Cyan lines on the radar before flagging special routes!',
        kind: 'info',
      };
      this.emitState();
      return;
    }
    this.evaluateDispatch({ kind: 'special', special });
  }

  private evaluateDispatch(
    attempt: { kind: 'point'; pt: GridPoint } | { kind: 'special'; special: 'no_solution' | 'infinite' }
  ): void {
    const mission = this.getCurrentMission();
    const amberValid = doesPlottedLineMatchEquation(this.amberPoints, mission.amber);
    const cyanValid = doesPlottedLineMatchEquation(this.cyanPoints, mission.cyan);

    if (!amberValid || !cyanValid) {
      const targetPt =
        attempt.kind === 'point'
          ? attempt.pt
          : { x: 0, y: 0 };
      let msg = '';
      if (!amberValid && !cyanValid) {
        msg = `Both tracks are off-course! Check Alpha (${mission.amber.display}) and Bravo (${mission.cyan.display}).`;
      } else if (!amberValid) {
        msg = `Alpha (Amber) track is off-course! Check ${mission.amber.display} (y-int: ${mission.amber.yIntercept}).`;
      } else {
        msg = `Bravo (Cyan) track is off-course! Check ${mission.cyan.display} (y-int: ${mission.cyan.yIntercept}).`;
      }
      this.triggerFailure(targetPt, msg, !amberValid ? 'amber' : 'cyan');
      return;
    }

    // Both plotted lines are mathematically accurate! Now check the intercept / special flag.
    if (attempt.kind === 'point') {
      if (
        mission.solutionType === 'unique' &&
        mission.intersection &&
        pointsEqual(attempt.pt, mission.intersection)
      ) {
        this.triggerSuccess(
          attempt.pt,
          `INTERCEPT CONFIRMED AT (${attempt.pt.x}, ${attempt.pt.y})! Rescue complete.`
        );
      } else if (mission.solutionType === 'no_solution') {
        this.triggerFailure(
          attempt.pt,
          'Chopper over empty ocean! These tracks are parallel — use NO SOLUTION.',
          'dispatch'
        );
      } else if (mission.solutionType === 'infinite') {
        this.triggerFailure(
          attempt.pt,
          'Both ships share the exact same line! Use INFINITELY MANY.',
          'dispatch'
        );
      } else {
        this.triggerFailure(
          attempt.pt,
          `Chopper drifted over empty ocean at (${attempt.pt.x}, ${attempt.pt.y})! Tap where both lines cross.`,
          'dispatch'
        );
      }
      return;
    }

    // Special flag attempt
    if (attempt.special === 'no_solution') {
      if (mission.solutionType === 'no_solution') {
        this.triggerSuccess(
          { x: 0, y: 0 },
          'PARALLEL ROUTES VERIFIED — No intersection exists. Vessels cleared!'
        );
      } else if (mission.solutionType === 'infinite') {
        this.triggerFailure(
          { x: 0, y: 0 },
          'Lines overlap completely, not parallel! Use INFINITELY MANY.',
          'dispatch'
        );
      } else {
        this.triggerFailure(
          { x: 0, y: 0 },
          'These tracks DO intersect! Tap their crossing point on the radar.',
          'dispatch'
        );
      }
    } else {
      if (mission.solutionType === 'infinite') {
        this.triggerSuccess(
          { x: 0, y: mission.amber.yIntercept },
          'COINCIDENT ROUTES VERIFIED — Infinitely many intercept points!'
        );
      } else if (mission.solutionType === 'no_solution') {
        this.triggerFailure(
          { x: 0, y: 0 },
          'Lines are parallel and never meet! Use NO SOLUTION.',
          'dispatch'
        );
      } else {
        this.triggerFailure(
          { x: 0, y: 0 },
          'These tracks cross at a single point! Tap their (x, y) intersection.',
          'dispatch'
        );
      }
    }
  }

  private triggerSuccess(targetGrid: GridPoint, message: string): void {
    this.resolving = true;
    this.resolveOutcome = 'success';
    this.resolveTimer = 1.65;
    this.resolveTargetGrid = targetGrid;

    this.streak += 1;
    this.rescuesCompleted += 1;
    const earned = 100 + Math.min(this.streak - 1, 5) * 25;
    this.score += earned;
    if (this.score > this.highScore) this.highScore = this.score;
    if (this.streak > this.bestStreak) this.bestStreak = this.streak;
    void saveRecords({ highScore: this.highScore, bestStreak: this.bestStreak });

    this.feedback = { text: `${message} (+${earned})`, kind: 'success' };
    this.launchChopperTo(targetGrid, 0.72);
    this.audio?.playDispatch();
    this.audio?.playRescue();
    this.flashColor = COLOR_EMERALD;
    this.flashAlpha = 0.28;
    this.spawnPing(targetGrid, COLOR_EMERALD);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(18);
    }
    this.emitState();
  }

  private triggerFailure(targetGrid: GridPoint, message: string, nextModeAfter: PlotMode): void {
    this.resolving = true;
    this.resolveOutcome = 'fail';
    this.resolveTimer = 1.35;
    this.resolveTargetGrid = targetGrid;

    this.lives = Math.max(0, this.lives - 1);
    this.streak = 0;
    this.feedback = { text: message, kind: 'error' };

    // Chopper drifts slightly off-course over empty ocean
    const driftTarget = {
      x: Math.max(GRID_MIN + 0.5, Math.min(GRID_MAX - 0.5, targetGrid.x + 0.45)),
      y: Math.max(GRID_MIN + 0.5, Math.min(GRID_MAX - 0.5, targetGrid.y - 0.35)),
    };
    this.launchChopperTo(driftTarget, 0.7);
    this.audio?.playError();
    this.flashColor = COLOR_DANGER;
    this.flashAlpha = 0.24;
    this.spawnPing(targetGrid, COLOR_DANGER);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([20, 40, 20]);
    }

    // Prepare mode to return to after error beat
    this.mode = nextModeAfter;
    if (nextModeAfter === 'amber') this.amberPoints = [];
    if (nextModeAfter === 'cyan') this.cyanPoints = [];
    this.emitState();
  }

  private launchChopperTo(target: GridPoint, duration: number): void {
    this.chopperStart = { ...this.chopperGrid };
    this.chopperTarget = { ...target };
    this.chopperFlightT = 0;
    this.chopperFlightDuration = duration;
    const startPx = this.gridToScreen(this.chopperStart.x, this.chopperStart.y);
    const endPx = this.gridToScreen(this.chopperTarget.x, this.chopperTarget.y);
    if (Math.hypot(endPx.x - startPx.x, endPx.y - startPx.y) > 4) {
      this.chopperHeading = Math.atan2(endPx.y - startPx.y, endPx.x - startPx.x) + Math.PI / 2;
    }
  }

  private spawnPing(pt: GridPoint, color: number): void {
    const px = this.gridToScreen(pt.x, pt.y);
    this.rings.push({
      x: px.x,
      y: px.y,
      color,
      radius: 4,
      maxRadius: Math.max(46, this.layout.cellSize * 1.6),
      alpha: 0.95,
    });
  }

  // ---------- Pause / Sim Loop ----------

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public stepSim(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(dt, 0.05);
    this.elapsedSec += clampedDt;

    // Radar sweep
    this.sweepAngle = (this.sweepAngle + clampedDt * 0.85) % (Math.PI * 2);

    // Rotor spin
    this.rotorAngle = (this.rotorAngle + clampedDt * 24) % (Math.PI * 2);

    // Screen flash decay
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.75);
    }

    // Ship motion along tracks
    this.amberShipT = (this.amberShipT + clampedDt * 0.085) % 1;
    this.cyanShipT = (this.cyanShipT + clampedDt * 0.085) % 1;

    // Chopper flight interpolation
    if (this.chopperFlightT < 1) {
      this.chopperFlightT = Math.min(1, this.chopperFlightT + clampedDt / this.chopperFlightDuration);
      const ease = 1 - Math.pow(1 - this.chopperFlightT, 3);
      this.chopperGrid.x = this.chopperStart.x + (this.chopperTarget.x - this.chopperStart.x) * ease;
      this.chopperGrid.y = this.chopperStart.y + (this.chopperTarget.y - this.chopperStart.y) * ease;
    }

    // Spawn trail echoes periodically
    this.echoSpawnAccum += clampedDt;
    if (this.echoSpawnAccum >= 0.14) {
      this.echoSpawnAccum = 0;
      if (this.shipAmber.visible) {
        this.echoes.push({
          x: this.shipAmber.x,
          y: this.shipAmber.y,
          color: COLOR_AMBER,
          radius: 4.5,
          alpha: 0.65,
          life: 0,
          maxLife: 1.1,
        });
      }
      if (this.shipCyan.visible) {
        this.echoes.push({
          x: this.shipCyan.x,
          y: this.shipCyan.y,
          color: COLOR_CYAN,
          radius: 4.5,
          alpha: 0.65,
          life: 0,
          maxLife: 1.1,
        });
      }
      if (this.chopperFlightT < 1 || this.resolveOutcome === 'success') {
        this.echoes.push({
          x: this.chopperSprite.x,
          y: this.chopperSprite.y,
          color: this.resolveOutcome === 'fail' ? COLOR_DANGER : COLOR_EMERALD,
          radius: 5,
          alpha: 0.72,
          life: 0,
          maxLife: 0.9,
        });
      }
      if (this.echoes.length > 48) {
        this.echoes.splice(0, this.echoes.length - 48);
      }
    }

    // Update echoes & ping rings
    for (let i = this.echoes.length - 1; i >= 0; i--) {
      const e = this.echoes[i];
      e.life += clampedDt;
      if (e.life >= e.maxLife) {
        this.echoes.splice(i, 1);
      }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += clampedDt * 95;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.radius >= r.maxRadius) {
        this.rings.splice(i, 1);
      }
    }

    // Resolution timer
    if (this.resolving) {
      this.resolveTimer -= clampedDt;
      if (this.resolveOutcome === 'success' && this.resolveTargetGrid && Math.random() < clampedDt * 2.5) {
        this.spawnPing(this.resolveTargetGrid, COLOR_EMERALD);
      }
      if (this.resolveTimer <= 0) {
        if (this.resolveOutcome === 'success') {
          if (this.missionIndex + 1 >= MISSIONS.length) {
            this.screen = 'gameover';
            this.victory = true;
            this.resolving = false;
            this.audio?.playComplete();
            this.emitState();
          } else {
            this.setupMission(this.missionIndex + 1);
            this.audio?.playPing();
            this.emitState();
          }
        } else {
          if (this.lives <= 0) {
            this.screen = 'gameover';
            this.victory = false;
            this.resolving = false;
            this.emitState();
          } else {
            this.resolving = false;
            this.resolveOutcome = 'none';
            this.resetChopperToPad();
            this.emitState();
          }
        }
      }
    }

    this.renderDynamicFrame();
  }

  override update(_time: number, delta: number): void {
    this.stepSim(delta / 1000);
  }

  // ---------- Layout & Coordinate Conversion ----------

  private handleResize(width: number, height: number): void {
    const isPortrait = width < height * 1.1;
    let availLeft = 18;
    let availRight = width - 18;
    let availTop = 64;
    let availBottom = height - 18;

    if (isPortrait) {
      availTop = 58;
      availBottom = Math.max(availTop + 200, height - 254);
    } else {
      const compactH = height < 460;
      availTop = compactH ? 48 : 64;
      availBottom = height - (compactH ? 12 : 18);
      const consoleW = compactH ? 260 : Math.min(352, Math.max(276, width * 0.29));
      availRight = Math.max(availLeft + 220, width - consoleW - 22);
    }

    const availW = availRight - availLeft;
    const availH = availBottom - availTop;
    const maxSquare = Math.max(180, Math.min(availW, availH) - 26);
    const totalUnits = GRID_MAX - GRID_MIN; // 12
    const cellSize = Math.floor(maxSquare / totalUnits);
    const gridSize = cellSize * totalUnits;
    const centerX = Math.round(availLeft + availW / 2);
    const centerY = Math.round(availTop + availH / 2);

    this.layout = {
      width,
      height,
      centerX,
      centerY,
      gridSize,
      cellSize,
      left: centerX - gridSize / 2,
      top: centerY - gridSize / 2,
      right: centerX + gridSize / 2,
      bottom: centerY + gridSize / 2,
      isPortrait,
    };

    // Cover background image
    if (this.bgImage) {
      this.bgImage.setPosition(width / 2, height / 2);
      const scaleX = width / this.bgImage.width;
      const scaleY = height / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    if (this.flashRect) {
      this.flashRect.setPosition(0, 0).setSize(width, height);
    }

    // Scale sprites proportionally to cellSize (crisp mipmapped downscale)
    const shipDisplayH = Math.max(28, Math.min(54, cellSize * 1.15));
    const shipScale = shipDisplayH / 256;
    this.shipAmber?.setScale(shipScale);
    this.shipCyan?.setScale(shipScale);

    const chopperDisplay = Math.max(36, Math.min(64, cellSize * 1.35));
    this.chopperSprite?.setScale(chopperDisplay / 256);

    this.redrawStaticGrid();
    this.renderDynamicFrame();
  }

  private gridToScreen(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.layout.centerX + gx * this.layout.cellSize,
      y: this.layout.centerY - gy * this.layout.cellSize,
    };
  }

  private screenToGrid(sx: number, sy: number): GridPoint | null {
    const pad = this.layout.cellSize * 0.65;
    if (
      sx < this.layout.left - pad ||
      sx > this.layout.right + pad ||
      sy < this.layout.top - pad ||
      sy > this.layout.bottom + pad
    ) {
      return null;
    }
    const gx = Math.round((sx - this.layout.centerX) / this.layout.cellSize);
    const gy = Math.round((this.layout.centerY - sy) / this.layout.cellSize);
    if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) {
      return null;
    }
    return { x: gx, y: gy };
  }

  // ---------- Static Radar Grid Rendering ----------

  private redrawStaticGrid(): void {
    if (!this.gridGfx) return;
    this.gridGfx.clear();

    for (const t of this.axisTexts) {
      t.destroy();
    }
    this.axisTexts = [];

    const { centerX, centerY, left, top, right, bottom, gridSize, cellSize } = this.layout;
    const outerPad = Math.max(12, Math.round(cellSize * 0.42));

    // Dark tactical radar backing plate for high contrast
    this.gridGfx.fillStyle(0x03111d, 0.84);
    this.gridGfx.fillRoundedRect(
      left - outerPad,
      top - outerPad,
      gridSize + outerPad * 2,
      gridSize + outerPad * 2,
      12
    );
    this.gridGfx.lineStyle(1.5, COLOR_EMERALD, 0.42);
    this.gridGfx.strokeRoundedRect(
      left - outerPad,
      top - outerPad,
      gridSize + outerPad * 2,
      gridSize + outerPad * 2,
      12
    );

    // Subtle concentric radar range rings
    this.gridGfx.lineStyle(1, COLOR_EMERALD, 0.12);
    for (const rUnits of [2, 4, 6]) {
      this.gridGfx.strokeCircle(centerX, centerY, rUnits * cellSize);
    }

    // Subtle glowing coordinate grid lines
    for (let i = GRID_MIN; i <= GRID_MAX; i++) {
      if (i === 0) continue;
      const gx = centerX + i * cellSize;
      const gy = centerY - i * cellSize;
      const alpha = i % 2 === 0 ? 0.22 : 0.11;
      this.gridGfx.lineStyle(1, COLOR_EMERALD, alpha);
      this.gridGfx.beginPath();
      this.gridGfx.moveTo(gx, top);
      this.gridGfx.lineTo(gx, bottom);
      this.gridGfx.moveTo(left, gy);
      this.gridGfx.lineTo(right, gy);
      this.gridGfx.strokePath();
    }

    // Glowing major X & Y axes
    this.gridGfx.lineStyle(2.2, COLOR_EMERALD, 0.72);
    this.gridGfx.beginPath();
    this.gridGfx.moveTo(left, centerY);
    this.gridGfx.lineTo(right, centerY);
    this.gridGfx.moveTo(centerX, top);
    this.gridGfx.lineTo(centerX, bottom);
    this.gridGfx.strokePath();

    // Axis arrowheads
    const arrow = 6;
    this.gridGfx.fillStyle(COLOR_EMERALD, 0.85);
    // +x
    this.gridGfx.fillTriangle(right + 5, centerY, right - arrow, centerY - 4, right - arrow, centerY + 4);
    // +y
    this.gridGfx.fillTriangle(centerX, top - 5, centerX - 4, top + arrow, centerX + 4, top + arrow);

    // Subtle coordinate lattice pips
    this.gridGfx.fillStyle(COLOR_EMERALD, 0.25);
    for (let x = GRID_MIN; x <= GRID_MAX; x++) {
      for (let y = GRID_MIN; y <= GRID_MAX; y++) {
        if (x === 0 || y === 0) continue;
        this.gridGfx.fillCircle(centerX + x * cellSize, centerY - y * cellSize, 1.4);
      }
    }

    // Axis tick numbers
    const tickFontSize = cellSize < 26 ? 9 : cellSize < 34 ? 10 : 12;
    const step = cellSize < 24 ? 2 : 1;
    const textStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize: `${tickFontSize}px`,
      color: '#7edbb4',
    };

    for (let i = GRID_MIN; i <= GRID_MAX; i += step) {
      if (i === 0) continue;
      // X-axis tick label
      const tx = this.add
        .text(centerX + i * cellSize, centerY + 6, `${i}`, textStyle)
        .setOrigin(0.5, 0)
        .setDepth(3);
      this.axisTexts.push(tx);

      // Y-axis tick label
      const ty = this.add
        .text(centerX - 7, centerY - i * cellSize, `${i}`, textStyle)
        .setOrigin(1, 0.5)
        .setDepth(3);
      this.axisTexts.push(ty);
    }

    // Standby helipad ring in bottom-left corner
    const padPx = this.gridToScreen(-5.35, -5.35);
    this.gridGfx.lineStyle(1.2, COLOR_EMERALD, 0.35);
    this.gridGfx.strokeCircle(padPx.x, padPx.y, Math.max(12, cellSize * 0.42));

    // Origin 0, x, y labels
    const axisLabelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: `${tickFontSize + 3}px`,
      fontStyle: 'bold',
      color: '#19d68e',
    };
    this.axisTexts.push(
      this.add.text(centerX - 6, centerY + 5, '0', textStyle).setOrigin(1, 0).setDepth(3),
      this.add.text(right - 2, centerY - 14, 'x', axisLabelStyle).setOrigin(1, 0.5).setDepth(3),
      this.add.text(centerX + 10, top + 2, 'y', axisLabelStyle).setOrigin(0, 0).setDepth(3)
    );
  }

  // ---------- Dynamic Per-Frame Radar Rendering ----------

  private renderDynamicFrame(): void {
    if (!this.dynamicGfx || !this.rotorGfx) return;
    this.dynamicGfx.clear();
    this.rotorGfx.clear();

    const { centerX, centerY, gridSize, cellSize } = this.layout;
    const radarRadius = gridSize * 0.5;

    // 1. Sweeping emerald radar scanline + phosphor wedge trail
    const wedgeSlices = 18;
    const wedgeSpan = 0.55;
    for (let i = 0; i < wedgeSlices; i++) {
      const t0 = i / wedgeSlices;
      const t1 = (i + 1) / wedgeSlices;
      const a0 = this.sweepAngle - wedgeSpan * (1 - t0);
      const a1 = this.sweepAngle - wedgeSpan * (1 - t1);
      const alpha = 0.015 + 0.14 * Math.pow(t1, 2.2);
      this.dynamicGfx.fillStyle(COLOR_EMERALD, alpha);
      this.dynamicGfx.beginPath();
      this.dynamicGfx.moveTo(centerX, centerY);
      this.dynamicGfx.lineTo(centerX + Math.cos(a0) * radarRadius, centerY + Math.sin(a0) * radarRadius);
      this.dynamicGfx.lineTo(centerX + Math.cos(a1) * radarRadius, centerY + Math.sin(a1) * radarRadius);
      this.dynamicGfx.closePath();
      this.dynamicGfx.fillPath();
    }
    this.dynamicGfx.lineStyle(2, COLOR_EMERALD, 0.85);
    this.dynamicGfx.beginPath();
    this.dynamicGfx.moveTo(centerX, centerY);
    this.dynamicGfx.lineTo(
      centerX + Math.cos(this.sweepAngle) * radarRadius,
      centerY + Math.sin(this.sweepAngle) * radarRadius
    );
    this.dynamicGfx.strokePath();

    // 2. Determine active tracks (demo tracks on title screen, player-plotted during gameplay)
    let amberPts = this.amberPoints;
    let cyanPts = this.cyanPoints;
    if (this.screen === 'title') {
      amberPts = [{ x: -4, y: -3 }, { x: 4, y: 5 }];
      cyanPts = [{ x: -3, y: 5 }, { x: 5, y: -3 }];
    }

    const amberClip = amberPts.length >= 2 ? clipLineToGrid(amberPts[0], amberPts[1]) : null;
    const cyanClip = cyanPts.length >= 2 ? clipLineToGrid(cyanPts[0], cyanPts[1]) : null;

    // Draw plotted Amber track
    if (amberClip) {
      this.drawPlottedTrack(amberClip[0], amberClip[1], COLOR_AMBER, false);
    }
    // Draw plotted Cyan track (offset dash slightly if coincident with Amber so both shine!)
    const coincident =
      amberClip !== null &&
      cyanClip !== null &&
      Math.hypot(amberClip[0].x - cyanClip[0].x, amberClip[0].y - cyanClip[0].y) < 0.05 &&
      Math.hypot(amberClip[1].x - cyanClip[1].x, amberClip[1].y - cyanClip[1].y) < 0.05;
    if (cyanClip) {
      this.drawPlottedTrack(cyanClip[0], cyanClip[1], COLOR_CYAN, coincident);
    }

    // Draw live preview line while plotting point 2
    if (this.screen === 'playing' && !this.resolving && this.hoverGrid) {
      if (this.mode === 'amber' && this.amberPoints.length === 1 && !pointsEqual(this.amberPoints[0], this.hoverGrid)) {
        const prev = clipLineToGrid(this.amberPoints[0], this.hoverGrid);
        if (prev) this.drawPreviewTrack(prev[0], prev[1], COLOR_AMBER);
      } else if (this.mode === 'cyan' && this.cyanPoints.length === 1 && !pointsEqual(this.cyanPoints[0], this.hoverGrid)) {
        const prev = clipLineToGrid(this.cyanPoints[0], this.hoverGrid);
        if (prev) this.drawPreviewTrack(prev[0], prev[1], COLOR_CYAN);
      }
    }

    // 3. Hint y-intercept beacon
    if (this.screen === 'playing' && this.hintActive && !this.resolving) {
      const m = this.getCurrentMission();
      const pulse = 0.55 + 0.45 * Math.sin(this.elapsedSec * 5.5);
      if (this.mode === 'amber') {
        const p = this.gridToScreen(0, m.amber.yIntercept);
        this.dynamicGfx.lineStyle(2.5, COLOR_AMBER, pulse);
        this.dynamicGfx.strokeCircle(p.x, p.y, 11 + pulse * 5);
      } else if (this.mode === 'cyan') {
        const p = this.gridToScreen(0, m.cyan.yIntercept);
        this.dynamicGfx.lineStyle(2.5, COLOR_CYAN, pulse);
        this.dynamicGfx.strokeCircle(p.x, p.y, 11 + pulse * 5);
      }
    }

    // 4. Anchor point pips
    if (this.screen === 'playing') {
      for (const pt of this.amberPoints) {
        this.drawAnchorPip(pt, COLOR_AMBER);
      }
      for (const pt of this.cyanPoints) {
        this.drawAnchorPip(pt, COLOR_CYAN);
      }
    }

    // 5. Fading trail echoes
    for (const e of this.echoes) {
      const frac = 1 - e.life / e.maxLife;
      this.dynamicGfx.fillStyle(e.color, e.alpha * frac);
      this.dynamicGfx.fillCircle(e.x, e.y, e.radius * (0.4 + 0.6 * frac));
    }

    // 6. Expanding sonar / rescue rings
    for (const r of this.rings) {
      this.dynamicGfx.lineStyle(2.5, r.color, r.alpha);
      this.dynamicGfx.strokeCircle(r.x, r.y, r.radius);
    }

    // 7. Position ship sprites along their plotted lines
    if (amberClip) {
      const p0 = this.gridToScreen(amberClip[0].x, amberClip[0].y);
      const p1 = this.gridToScreen(amberClip[1].x, amberClip[1].y);
      const sx = p0.x + (p1.x - p0.x) * this.amberShipT;
      const sy = p0.y + (p1.y - p0.y) * this.amberShipT;
      this.shipAmber.setPosition(sx, sy).setVisible(true);
      this.shipAmber.setRotation(Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2);
    } else {
      this.shipAmber.setVisible(false);
    }

    if (cyanClip) {
      const p0 = this.gridToScreen(cyanClip[0].x, cyanClip[0].y);
      const p1 = this.gridToScreen(cyanClip[1].x, cyanClip[1].y);
      const t = 1 - this.cyanShipT;
      const sx = p0.x + (p1.x - p0.x) * t;
      const sy = p0.y + (p1.y - p0.y) * t;
      this.shipCyan.setPosition(sx, sy).setVisible(true);
      this.shipCyan.setRotation(Math.atan2(p0.y - p1.y, p0.x - p1.x) + Math.PI / 2);
    } else {
      this.shipCyan.setVisible(false);
    }

    // 8. Position rescue helicopter + animated rotor blur
    if (this.screen === 'title') {
      const hoverX = Math.cos(this.elapsedSec * 0.7) * 0.25 + 1;
      const hoverY = Math.sin(this.elapsedSec * 0.9) * 0.25 + 2;
      const cPx = this.gridToScreen(hoverX, hoverY);
      this.chopperSprite.setPosition(cPx.x, cPx.y).setRotation(0.35 + Math.sin(this.elapsedSec) * 0.1).setVisible(true);
      this.drawChopperRotor(cPx.x, cPx.y, cellSize * 0.62);
    } else {
      const bob = Math.sin(this.elapsedSec * 5.2) * 2.2;
      const cPx = this.gridToScreen(this.chopperGrid.x, this.chopperGrid.y);
      this.chopperSprite.setPosition(cPx.x, cPx.y + bob).setRotation(this.chopperHeading).setVisible(true);
      this.drawChopperRotor(cPx.x, cPx.y + bob, cellSize * 0.62);

      // Emerald rescue hover ring when hovering on target
      if (this.resolveOutcome === 'success' && this.chopperFlightT >= 0.95) {
        const beamPulse = 0.55 + 0.45 * Math.sin(this.elapsedSec * 12);
        this.dynamicGfx.fillStyle(COLOR_EMERALD, 0.16 * beamPulse);
        this.dynamicGfx.fillCircle(cPx.x, cPx.y, cellSize * 0.95);
        this.dynamicGfx.lineStyle(2.5, COLOR_EMERALD, 0.9);
        this.dynamicGfx.strokeCircle(cPx.x, cPx.y, cellSize * (0.55 + 0.2 * beamPulse));
      }
    }

    // 9. Hover cursor reticle & coordinate tooltip
    if (this.screen === 'playing' && !this.resolving && this.hoverGrid) {
      const hp = this.gridToScreen(this.hoverGrid.x, this.hoverGrid.y);
      const reticleColor =
        this.mode === 'amber' ? COLOR_AMBER : this.mode === 'cyan' ? COLOR_CYAN : COLOR_EMERALD;
      this.dynamicGfx.lineStyle(2, reticleColor, 0.95);
      this.dynamicGfx.strokeCircle(hp.x, hp.y, 9);
      this.dynamicGfx.beginPath();
      this.dynamicGfx.moveTo(hp.x - 14, hp.y);
      this.dynamicGfx.lineTo(hp.x - 6, hp.y);
      this.dynamicGfx.moveTo(hp.x + 6, hp.y);
      this.dynamicGfx.lineTo(hp.x + 14, hp.y);
      this.dynamicGfx.moveTo(hp.x, hp.y - 14);
      this.dynamicGfx.lineTo(hp.x, hp.y - 6);
      this.dynamicGfx.moveTo(hp.x, hp.y + 6);
      this.dynamicGfx.lineTo(hp.x, hp.y + 14);
      this.dynamicGfx.strokePath();

      this.coordTooltip
        .setText(`(${this.hoverGrid.x}, ${this.hoverGrid.y})`)
        .setColor(this.mode === 'amber' ? '#ffae2b' : this.mode === 'cyan' ? '#00e5ff' : '#19d68e')
        .setPosition(
          Math.max(this.layout.left + 32, Math.min(this.layout.right - 32, hp.x)),
          Math.max(this.layout.top + 28, hp.y - 16)
        )
        .setVisible(true);
    } else {
      this.coordTooltip.setVisible(false);
    }

    // 10. Screen flash overlay
    if (this.flashRect) {
      this.flashRect.setFillStyle(this.flashColor, this.flashAlpha);
    }
  }

  private drawPlottedTrack(p1: GridPoint, p2: GridPoint, color: number, dashed: boolean): void {
    const a = this.gridToScreen(p1.x, p1.y);
    const b = this.gridToScreen(p2.x, p2.y);

    if (!dashed) {
      // Soft outer glow
      this.dynamicGfx.lineStyle(8, color, 0.22);
      this.dynamicGfx.beginPath();
      this.dynamicGfx.moveTo(a.x, a.y);
      this.dynamicGfx.lineTo(b.x, b.y);
      this.dynamicGfx.strokePath();

      // Bright inner core
      this.dynamicGfx.lineStyle(3, color, 0.96);
      this.dynamicGfx.beginPath();
      this.dynamicGfx.moveTo(a.x, a.y);
      this.dynamicGfx.lineTo(b.x, b.y);
      this.dynamicGfx.strokePath();
    } else {
      // Dashed cyan overlay so coincident Amber+Cyan tracks both read clearly
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const segLen = 14;
      const steps = Math.max(1, Math.floor(dist / segLen));
      this.dynamicGfx.lineStyle(3.5, color, 0.96);
      for (let i = 0; i < steps; i += 2) {
        const t0 = i / steps;
        const t1 = Math.min(1, (i + 1) / steps);
        this.dynamicGfx.beginPath();
        this.dynamicGfx.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
        this.dynamicGfx.lineTo(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
        this.dynamicGfx.strokePath();
      }
    }
  }

  private drawPreviewTrack(p1: GridPoint, p2: GridPoint, color: number): void {
    const a = this.gridToScreen(p1.x, p1.y);
    const b = this.gridToScreen(p2.x, p2.y);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    const segLen = 10;
    const steps = Math.max(1, Math.floor(dist / segLen));
    this.dynamicGfx.lineStyle(2, color, 0.65);
    for (let i = 0; i < steps; i += 2) {
      const t0 = i / steps;
      const t1 = Math.min(1, (i + 1) / steps);
      this.dynamicGfx.beginPath();
      this.dynamicGfx.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
      this.dynamicGfx.lineTo(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
      this.dynamicGfx.strokePath();
    }
  }

  private drawAnchorPip(pt: GridPoint, color: number): void {
    const p = this.gridToScreen(pt.x, pt.y);
    this.dynamicGfx.fillStyle(color, 0.3);
    this.dynamicGfx.fillCircle(p.x, p.y, 10);
    this.dynamicGfx.fillStyle(color, 1);
    this.dynamicGfx.fillCircle(p.x, p.y, 5);
    this.dynamicGfx.lineStyle(1.5, 0xffffff, 0.9);
    this.dynamicGfx.strokeCircle(p.x, p.y, 5);
  }

  private drawChopperRotor(x: number, y: number, radius: number): void {
    this.rotorGfx.lineStyle(1.5, 0xdffef2, 0.22);
    this.rotorGfx.strokeCircle(x, y, radius);
    this.rotorGfx.lineStyle(2, 0xe8fff6, 0.45);
    for (let i = 0; i < 4; i++) {
      const a = this.rotorAngle + (i * Math.PI) / 2;
      this.rotorGfx.beginPath();
      this.rotorGfx.moveTo(x, y);
      this.rotorGfx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
      this.rotorGfx.strokePath();
    }
  }
}
