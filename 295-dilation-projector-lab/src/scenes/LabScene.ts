import Phaser from 'phaser';
import {
  LENS_STOPS,
  type GameScreen,
  type GameStateSnapshot,
  type Point,
  type PolygonSlide,
  type ProjectionPhase,
} from '../types';
import {
  GRID_HALF_X,
  GRID_HALF_Y,
  formatScaleFactor,
  formatScaleFraction,
  pickNextSlide,
  tierForAlignmentCount,
} from '../puzzles';
import type { LabAudio } from '../audio';

const ROUND_DURATION_SECONDS = 90;
const MISS_TIME_PENALTY = 5;

export interface LabCallbacks {
  onReady: () => void;
  onStateChange: (snapshot: GameStateSnapshot) => void;
  onGameOver: (snapshot: GameStateSnapshot) => void;
}

interface LayoutMetrics {
  width: number;
  height: number;
  isCompact: boolean;
  topReserve: number;
  bottomReserve: number;
  originX: number;
  originY: number;
  cellSize: number;
  planeLeft: number;
  planeRight: number;
  planeTop: number;
  planeBottom: number;
  railY: number;
  railLeft: number;
  railRight: number;
  stopPositions: number[];
  fireBtnRect: { x: number; y: number; w: number; h: number };
}

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;
  private callbacks!: LabCallbacks;

  // Game state
  private screen: GameScreen = 'title';
  private score = 0;
  private highScore = 0;
  private timeLeft = ROUND_DURATION_SECONDS;
  private streak = 0;
  private bestStreak = 0;
  private alignments = 0;
  private attempts = 0;
  private cracks = 0;
  private slideIndex = 1;
  private tier = 1;
  private selectedStopIdx = 4; // default k = 2
  private phase: ProjectionPhase = 'idle';
  private projProgress = 0;
  private phaseTimer = 0;
  private demoTime = 0;
  private paused = false;
  private recentSlideIds: string[] = [];
  private currentSlide: PolygonSlide = pickNextSlide(1, []);
  private lastFeedbackTitle = '';
  private lastFeedbackSub = '';
  private lastFeedbackColor = '#ffd37a';
  private upgradedThisSlide = false;

  // Display objects
  private backdrop!: Phaser.GameObjects.Image;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private targetGraphics!: Phaser.GameObjects.Graphics;
  private sourceGraphics!: Phaser.GameObjects.Graphics;
  private rayGraphics!: Phaser.GameObjects.Graphics;
  private railGraphics!: Phaser.GameObjects.Graphics;
  private feedbackGraphics!: Phaser.GameObjects.Graphics;

  private apertureSprite!: Phaser.GameObjects.Image;
  private lensSprite!: Phaser.GameObjects.Image;
  private lensDisplayX = 0;

  private axisLabels: Phaser.GameObjects.Text[] = [];
  private slideLabels: Phaser.GameObjects.Text[] = [];
  private projLabels: Phaser.GameObjects.Text[] = [];
  private railStopTexts: Phaser.GameObjects.Text[] = [];
  private railHeaderLeft!: Phaser.GameObjects.Text;
  private railHeaderRight!: Phaser.GameObjects.Text;
  private formulaText!: Phaser.GameObjects.Text;
  private slideTitleText!: Phaser.GameObjects.Text;
  private fireBtnText!: Phaser.GameObjects.Text;
  private feedbackTitleText!: Phaser.GameObjects.Text;
  private feedbackSubText!: Phaser.GameObjects.Text;

  private layout!: LayoutMetrics;
  private isDraggingRail = false;
  private gamepadCooldown = 0;
  private gamepadFireWasDown = false;

  constructor() {
    super('LabScene');
  }

  public configure(audio: LabAudio, callbacks: LabCallbacks, initialHighScore: number): void {
    this.audio = audio;
    this.callbacks = callbacks;
    this.highScore = initialHighScore;
  }

  public setHighScore(score: number): void {
    this.highScore = Math.max(this.highScore, score);
  }

  public preload(): void {
    this.load.image('lab_backdrop', 'assets/backgrounds/lab_backdrop.png');
    this.load.image('projector_aperture', 'assets/sprites/projector_aperture.png');
    this.load.image('lens_carriage', 'assets/sprites/lens_carriage.png');
    this.load.image('lens_carriage_cracked', 'assets/sprites/lens_carriage_cracked.png');
  }

  public create(): void {
    // Reset per-run flags cleanly
    this.isDraggingRail = false;
    this.paused = false;
    this.demoTime = 0;

    // Layer 0: Backdrop
    this.backdrop = this.add.image(0, 0, 'lab_backdrop').setOrigin(0.5, 0.5).setDepth(0);

    // Graphics layers
    this.gridGraphics = this.add.graphics().setDepth(2);
    this.targetGraphics = this.add.graphics().setDepth(4);
    this.sourceGraphics = this.add.graphics().setDepth(5);
    this.rayGraphics = this.add.graphics().setDepth(7);
    this.railGraphics = this.add.graphics().setDepth(10);
    this.feedbackGraphics = this.add.graphics().setDepth(14);

    // Sprites
    this.apertureSprite = this.add.image(0, 0, 'projector_aperture').setOrigin(0.5, 0.5).setDepth(8);
    this.lensSprite = this.add.image(0, 0, 'lens_carriage').setOrigin(0.5, 0.5).setDepth(12);

    // Persistent UI texts on canvas
    this.railHeaderLeft = this.add
      .text(0, 0, 'SHRINK (0 < k < 1)', {
        fontFamily: 'SpaceMono',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#8ecae6',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(11);

    this.railHeaderRight = this.add
      .text(0, 0, 'ENLARGE (k > 1)', {
        fontFamily: 'SpaceMono',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ffd37a',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(11);

    this.formulaText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f5ebd6',
        backgroundColor: '#161b23',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(13);

    this.slideTitleText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#d9a441',
        backgroundColor: 'rgba(18, 22, 29, 0.85)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0, 0.5)
      .setDepth(9);

    this.fireBtnText = this.add
      .text(0, 0, 'FIRE\nRAYS', {
        fontFamily: 'SpaceMono',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#161007',
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(13);

    this.feedbackTitleText = this.add
      .text(0, 0, '', {
        fontFamily: 'Spectral',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#ffd37a',
        stroke: '#110d08',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15)
      .setVisible(false);

    this.feedbackSubText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#f5ebd6',
        stroke: '#110d08',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15)
      .setVisible(false);

    // Rail stop labels
    this.railStopTexts = LENS_STOPS.map((k) =>
      this.add
        .text(0, 0, formatScaleFactor(k), {
          fontFamily: 'SpaceMono',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#f5ebd6',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(11)
    );

    // Pointer input for brass lens rail & fire button
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);

    // Keyboard input
    this.input.keyboard?.on('keydown', this.handleKeyDown, this);

    // Resize listener with clean shutdown teardown
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.off('pointermove', this.handlePointerMove, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.keyboard?.off('keydown', this.handleKeyDown, this);
    });

    // Initial layout & render
    this.rebuildLayout(this.scale.width, this.scale.height);
    this.lensDisplayX = this.layout.stopPositions[this.selectedStopIdx];
    this.lensSprite.setPosition(this.lensDisplayX, this.layout.railY);
    this.redrawAll();

    this.callbacks?.onStateChange(this.getSnapshot());
    this.callbacks?.onReady();
  }

  public startGame(): void {
    this.audio?.unlockAndStartBgm();
    this.screen = 'playing';
    this.score = 0;
    this.timeLeft = ROUND_DURATION_SECONDS;
    this.streak = 0;
    this.bestStreak = 0;
    this.alignments = 0;
    this.attempts = 0;
    this.cracks = 0;
    this.slideIndex = 1;
    this.tier = 1;
    this.phase = 'idle';
    this.projProgress = 0;
    this.phaseTimer = 0;
    this.recentSlideIds = [];
    this.upgradedThisSlide = false;
    this.lensSprite.setTexture('lens_carriage');

    this.loadNextSlide(true);
    this.callbacks?.onStateChange(this.getSnapshot());
  }

  public selectScaleFactor(k: number): void {
    const idx = LENS_STOPS.findIndex((stop) => Math.abs(stop - k) < 1e-6);
    if (idx >= 0) {
      this.selectStopIndex(idx, true);
    }
  }

  public fireProjector(): void {
    if (this.screen !== 'playing') return;
    if (this.phase === 'aligned') {
      // Allow quick-skip to next slide
      this.phaseTimer = 0;
      this.advanceAfterAlignment();
      return;
    }
    if (this.phase !== 'idle') return;

    this.audio?.unlockAndStartBgm();
    this.audio?.playFire();
    this.attempts += 1;
    this.phase = 'projecting';
    this.projProgress = 0;
    this.lensSprite.setTexture('lens_carriage');
    this.callbacks?.onStateChange(this.getSnapshot());
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 1e-5) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const k = LENS_STOPS[this.selectedStopIdx];
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, Math.ceil(this.timeLeft)),
      timeLeft: Number(this.timeLeft.toFixed(2)),
      streak: this.streak,
      bestStreak: this.bestStreak,
      alignments: this.alignments,
      attempts: this.attempts,
      cracks: this.cracks,
      slideIndex: this.slideIndex,
      tier: this.tier,
      selectedK: k,
      targetK: this.currentSlide.targetK,
      phase: this.phase,
      highScore: this.highScore,
      player: {
        x: Math.round(this.lensDisplayX),
        y: Math.round(this.layout?.railY ?? 0),
        k,
      },
    };
  }

  public update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad(dt);
    this.stepSimulation(dt);
  }

  private stepSimulation(dt: number): void {
    this.demoTime += dt;

    // Smoothly glide lens carriage toward target stop X
    const targetX = this.layout.stopPositions[this.selectedStopIdx];
    this.lensDisplayX = Phaser.Math.Linear(this.lensDisplayX, targetX, Math.min(1, dt * 16));
    this.lensSprite.setPosition(this.lensDisplayX, this.layout.railY);

    // Subtle aperture glow breathing
    const pulse = this.phase === 'projecting' ? 1.12 + Math.sin(this.demoTime * 22) * 0.06 : 1 + Math.sin(this.demoTime * 2.4) * 0.03;
    const baseApScale = Math.min(50, Math.max(28, this.layout.cellSize * 1.25)) / 256;
    this.apertureSprite.setScale(baseApScale * pulse);

    if (this.screen === 'title') {
      this.drawAmbientTitleRays();
      return;
    }

    if (this.screen !== 'playing') return;

    // Countdown timer during active gameplay
    if (this.phase === 'idle' || this.phase === 'projecting') {
      const prevSec = Math.ceil(this.timeLeft);
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (Math.ceil(this.timeLeft) !== prevSec) {
        this.callbacks?.onStateChange(this.getSnapshot());
      }
      if (this.timeLeft <= 0) {
        this.triggerGameOver();
        return;
      }
    }

    if (this.phase === 'projecting') {
      this.projProgress = Math.min(1, this.projProgress + dt / 0.52);
      this.drawProjectionRays(this.projProgress);
      if (this.projProgress >= 1) {
        this.resolveProjection();
      }
    } else if (this.phase === 'aligned') {
      this.phaseTimer -= dt;
      this.drawProjectionRays(1);
      this.drawFeedbackOverlay();
      if (this.phaseTimer <= 0) {
        this.advanceAfterAlignment();
      }
    } else if (this.phase === 'missed') {
      this.phaseTimer -= dt;
      this.drawProjectionRays(1);
      this.drawFeedbackOverlay();
      if (this.phaseTimer <= 0) {
        this.phase = 'idle';
        this.lensSprite.setTexture('lens_carriage');
        this.rayGraphics.clear();
        this.clearProjLabels();
        this.hideFeedbackOverlay();
        this.callbacks?.onStateChange(this.getSnapshot());
      }
    }
  }

  private resolveProjection(): void {
    const selectedK = LENS_STOPS[this.selectedStopIdx];
    const targetK = this.currentSlide.targetK;
    const isMatch = Math.abs(selectedK - targetK) < 1e-6;

    if (isMatch) {
      this.phase = 'aligned';
      this.phaseTimer = 1.45;
      this.alignments += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const points = 100 + (this.streak - 1) * 50 + this.tier * 25;
      this.score += points;
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }

      const nextTier = tierForAlignmentCount(this.alignments);
      this.upgradedThisSlide = nextTier > this.tier;
      this.tier = nextTier;

      if (this.upgradedThisSlide) {
        this.audio?.playUpgrade();
      } else {
        this.audio?.playAlign();
      }

      try {
        navigator.vibrate?.(18);
      } catch {
        // Ignore unsupported haptics
      }

      this.lastFeedbackTitle = this.upgradedThisSlide
        ? `SIMILAR FIGURE ALIGNED! · SLIDE TIER ${this.tier}`
        : 'SIMILAR FIGURE ALIGNED!';
      this.lastFeedbackSub = `Angles Preserved  •  Side Ratio ${formatScaleFactor(selectedK)} : 1  •  +${points} PTS`;
      this.lastFeedbackColor = '#ffd37a';
      this.drawFeedbackOverlay();
      this.callbacks?.onStateChange(this.getSnapshot());
    } else {
      this.phase = 'missed';
      this.phaseTimer = 1.18;
      this.streak = 0;
      this.cracks += 1;
      this.timeLeft = Math.max(0, this.timeLeft - MISS_TIME_PENALTY);

      this.lensSprite.setTexture('lens_carriage_cracked');
      this.audio?.playCrack();
      this.cameras.main.shake(180, 0.006);

      try {
        navigator.vibrate?.([25, 40, 25]);
      } catch {
        // Ignore unsupported haptics
      }

      const overshoot = selectedK > targetK;
      this.lastFeedbackTitle = overshoot ? 'LENS CRACK · OVERSHOT!' : 'LENS CRACK · UNDERSHOT!';
      this.lastFeedbackSub = overshoot
        ? `k = ${formatScaleFactor(selectedK)} is too large — try a smaller scale factor (-${MISS_TIME_PENALTY}s)`
        : `k = ${formatScaleFactor(selectedK)} is too small — try a larger scale factor (-${MISS_TIME_PENALTY}s)`;
      this.lastFeedbackColor = '#ff7b66';
      this.drawFeedbackOverlay();

      if (this.timeLeft <= 0) {
        this.triggerGameOver();
        return;
      }
      this.callbacks?.onStateChange(this.getSnapshot());
    }
  }

  private advanceAfterAlignment(): void {
    this.slideIndex += 1;
    this.phase = 'idle';
    this.projProgress = 0;
    this.lensSprite.setTexture('lens_carriage');
    this.hideFeedbackOverlay();
    this.loadNextSlide(false);
    this.callbacks?.onStateChange(this.getSnapshot());
  }

  private loadNextSlide(isFirst: boolean): void {
    const slide = pickNextSlide(this.tier, this.recentSlideIds);
    this.currentSlide = slide;
    this.recentSlideIds.push(slide.id);
    if (this.recentSlideIds.length > 6) {
      this.recentSlideIds.shift();
    }

    // Start the lens on a non-answer stop if possible so the player actively chooses
    if (isFirst || Math.abs(LENS_STOPS[this.selectedStopIdx] - slide.targetK) < 1e-6) {
      const altIdx = LENS_STOPS.findIndex((k) => Math.abs(k - slide.targetK) > 1e-6 && k === 1.5);
      this.selectedStopIdx = altIdx >= 0 ? altIdx : (this.selectedStopIdx + 1) % LENS_STOPS.length;
    }

    this.rayGraphics.clear();
    this.clearProjLabels();
    this.redrawPolygons();
    this.redrawRail();
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.phase = 'idle';
    this.hideFeedbackOverlay();
    const snap = this.getSnapshot();
    this.callbacks?.onStateChange(snap);
    this.callbacks?.onGameOver(snap);
  }

  private selectStopIndex(idx: number, playSfx: boolean): void {
    const clamped = Phaser.Math.Clamp(idx, 0, LENS_STOPS.length - 1);
    if (clamped === this.selectedStopIdx) return;
    this.selectedStopIdx = clamped;
    if (this.phase === 'missed') {
      this.phase = 'idle';
      this.lensSprite.setTexture('lens_carriage');
      this.rayGraphics.clear();
      this.clearProjLabels();
      this.hideFeedbackOverlay();
    }
    if (playSfx) {
      this.audio?.unlockAndStartBgm();
      this.audio?.playLensClick(0.88 + clamped * 0.045);
    }
    this.redrawRail();
    this.callbacks?.onStateChange(this.getSnapshot());
  }

  // ===== INPUT HANDLERS =====

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing') return;
    this.audio?.unlockAndStartBgm();

    const { x, y } = pointer;
    const fb = this.layout.fireBtnRect;
    if (x >= fb.x && x <= fb.x + fb.w && y >= fb.y && y <= fb.y + fb.h) {
      this.fireProjector();
      return;
    }

    // Check if pointer is in the brass rail region
    if (y >= this.layout.height - this.layout.bottomReserve - 10) {
      this.isDraggingRail = true;
      this.selectNearestStopToX(x);
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.isDraggingRail || this.screen !== 'playing' || !pointer.isDown) return;
    this.selectNearestStopToX(pointer.x);
  }

  private handlePointerUp(): void {
    this.isDraggingRail = false;
  }

  private selectNearestStopToX(px: number): void {
    let bestIdx = this.selectedStopIdx;
    let bestDist = Infinity;
    for (let i = 0; i < this.layout.stopPositions.length; i++) {
      const d = Math.abs(px - this.layout.stopPositions[i]);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    this.selectStopIndex(bestIdx, true);
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (this.screen !== 'playing') return;

    if (event.code === 'ArrowLeft' || event.code === 'KeyA') {
      event.preventDefault();
      this.selectStopIndex(this.selectedStopIdx - 1, true);
    } else if (event.code === 'ArrowRight' || event.code === 'KeyD') {
      event.preventDefault();
      this.selectStopIndex(this.selectedStopIdx + 1, true);
    } else if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      this.fireProjector();
    } else if (event.key >= '1' && event.key <= '8') {
      const idx = Number(event.key) - 1;
      this.selectStopIndex(idx, true);
    }
  }

  private pollGamepad(dt: number): void {
    if (this.screen !== 'playing') return;
    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (!pad) return;

    const axisX = pad.axes[0] ?? 0;
    const dpadLeft = pad.buttons[14]?.pressed ?? false;
    const dpadRight = pad.buttons[15]?.pressed ?? false;
    if (this.gamepadCooldown <= 0) {
      if (axisX < -0.55 || dpadLeft) {
        this.selectStopIndex(this.selectedStopIdx - 1, true);
        this.gamepadCooldown = 0.18;
      } else if (axisX > 0.55 || dpadRight) {
        this.selectStopIndex(this.selectedStopIdx + 1, true);
        this.gamepadCooldown = 0.18;
      }
    }

    const fireDown = (pad.buttons[0]?.pressed ?? false) || (pad.buttons[1]?.pressed ?? false);
    if (fireDown && !this.gamepadFireWasDown) {
      this.fireProjector();
    }
    this.gamepadFireWasDown = fireDown;
  }

  // ===== LAYOUT & RENDERING =====

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.scene || !this.scene.isActive()) return;
    this.rebuildLayout(gameSize.width, gameSize.height);
    this.lensDisplayX = this.layout.stopPositions[this.selectedStopIdx];
    this.lensSprite.setPosition(this.lensDisplayX, this.layout.railY);
    this.redrawAll();
  }

  private rebuildLayout(width: number, height: number): void {
    const isCompact = height < 460 || width < 760;
    const topReserve = isCompact ? 46 : 60;
    const bottomReserve = isCompact ? 82 : 112;
    const sideMargin = isCompact ? 18 : 38;

    const availW = Math.max(200, width - sideMargin * 2);
    const availH = Math.max(150, height - topReserve - bottomReserve);

    const cellSize = Math.max(
      11,
      Math.floor(Math.min(availW / (GRID_HALF_X * 2 + 1.4), availH / (GRID_HALF_Y * 2 + 1.4)))
    );

    const originX = Math.round(width / 2);
    const originY = Math.round(topReserve + availH / 2);

    const planeW = cellSize * GRID_HALF_X * 2;
    const planeH = cellSize * GRID_HALF_Y * 2;
    const planeLeft = originX - planeW / 2;
    const planeRight = originX + planeW / 2;
    const planeTop = originY - planeH / 2;
    const planeBottom = originY + planeH / 2;

    // Brass Lens Rail & Fire Button along bottom console
    const consolePad = isCompact ? 14 : 28;
    const fireW = isCompact ? 96 : 126;
    const fireH = isCompact ? 48 : 58;
    const consoleWidth = Math.min(width - consolePad * 2, 960);
    const consoleLeft = Math.round((width - consoleWidth) / 2);
    const consoleRight = consoleLeft + consoleWidth;

    const railY = Math.round(height - bottomReserve * 0.45);
    const railLeft = consoleLeft + (isCompact ? 26 : 36);
    const railRight = consoleRight - fireW - (isCompact ? 26 : 40);

    const stopPositions: number[] = [];
    const count = LENS_STOPS.length;
    for (let i = 0; i < count; i++) {
      // Slight extra gap between index 2 (0.75) and index 3 (1.5) to separate shrink vs enlarge
      const t = i / (count - 1);
      const extraShift = i >= 3 ? 0.025 : -0.015;
      const clampedT = Phaser.Math.Clamp(t + extraShift, 0, 1);
      stopPositions.push(Math.round(Phaser.Math.Linear(railLeft, railRight, clampedT)));
    }

    const fireBtnRect = {
      x: consoleRight - fireW,
      y: Math.round(railY - fireH / 2),
      w: fireW,
      h: fireH,
    };

    this.layout = {
      width,
      height,
      isCompact,
      topReserve,
      bottomReserve,
      originX,
      originY,
      cellSize,
      planeLeft,
      planeRight,
      planeTop,
      planeBottom,
      railY,
      railLeft,
      railRight,
      stopPositions,
      fireBtnRect,
    };

    // Scale backdrop to cover viewport cleanly
    const scaleX = width / this.backdrop.width;
    const scaleY = height / this.backdrop.height;
    const coverScale = Math.max(scaleX, scaleY);
    this.backdrop.setPosition(width / 2, height / 2).setScale(coverScale);

    // Position Origin Projector Aperture
    const apSize = Math.min(50, Math.max(28, cellSize * 1.25));
    this.apertureSprite.setPosition(originX, originY).setScale(apSize / 256);

    // Scale Lens Carriage Sprite
    const lensSize = isCompact ? 42 : 54;
    this.lensSprite.setScale(lensSize / 256);
  }

  private gridToScreen(gx: number, gy: number): Point {
    return {
      x: this.layout.originX + gx * this.layout.cellSize,
      y: this.layout.originY - gy * this.layout.cellSize,
    };
  }

  private redrawAll(): void {
    this.redrawCoordinatePlane();
    this.redrawPolygons();
    this.redrawRail();
    if (this.phase === 'projecting' || this.phase === 'aligned' || this.phase === 'missed') {
      this.drawProjectionRays(this.projProgress);
    }
    if (this.phase === 'aligned' || this.phase === 'missed') {
      this.drawFeedbackOverlay();
    }
  }

  private redrawCoordinatePlane(): void {
    const g = this.gridGraphics;
    g.clear();
    for (const t of this.axisLabels) t.destroy();
    this.axisLabels = [];

    const { planeLeft, planeRight, planeTop, planeBottom, originX, originY, cellSize, isCompact } = this.layout;
    const pad = Math.max(10, Math.round(cellSize * 0.45));

    // Dark recessed optical coordinate screen
    g.fillStyle(0x10151d, 0.92);
    g.fillRoundedRect(planeLeft - pad, planeTop - pad, planeRight - planeLeft + pad * 2, planeBottom - planeTop + pad * 2, 10);

    // Brass screen bezel
    g.lineStyle(2, 0x8a6424, 0.9);
    g.strokeRoundedRect(planeLeft - pad, planeTop - pad, planeRight - planeLeft + pad * 2, planeBottom - planeTop + pad * 2, 10);

    // Grid lines
    for (let x = -GRID_HALF_X; x <= GRID_HALF_X; x++) {
      if (x === 0) continue;
      const sx = originX + x * cellSize;
      const isMajor = x % 4 === 0;
      g.lineStyle(isMajor ? 1.25 : 0.8, isMajor ? 0x384960 : 0x222d3c, isMajor ? 0.8 : 0.65);
      g.lineBetween(sx, planeTop, sx, planeBottom);
    }

    for (let y = -GRID_HALF_Y; y <= GRID_HALF_Y; y++) {
      if (y === 0) continue;
      const sy = originY - y * cellSize;
      const isMajor = y % 4 === 0;
      g.lineStyle(isMajor ? 1.25 : 0.8, isMajor ? 0x384960 : 0x222d3c, isMajor ? 0.8 : 0.65);
      g.lineBetween(planeLeft, sy, planeRight, sy);
    }

    // Glowing brass X and Y axes
    g.lineStyle(2.2, 0xd9a441, 0.95);
    g.lineBetween(planeLeft - 4, originY, planeRight + 4, originY);
    g.lineBetween(originX, planeTop - 4, originX, planeBottom + 4);

    // Axis ticks & numbers
    const tickStep = cellSize < 17 ? 4 : 2;
    const fontSize = isCompact ? '9px' : '10px';
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'SpaceMono',
      fontSize,
      color: '#9aa8bc',
    };

    for (let x = -GRID_HALF_X; x <= GRID_HALF_X; x += tickStep) {
      if (x === 0) continue;
      const sx = originX + x * cellSize;
      g.lineStyle(1.5, 0xd9a441, 0.85);
      g.lineBetween(sx, originY - 3, sx, originY + 3);
      this.axisLabels.push(
        this.add.text(sx, originY + 6, String(x), labelStyle).setOrigin(0.5, 0).setDepth(3)
      );
    }

    for (let y = -GRID_HALF_Y; y <= GRID_HALF_Y; y += tickStep) {
      if (y === 0) continue;
      const sy = originY - y * cellSize;
      g.lineStyle(1.5, 0xd9a441, 0.85);
      g.lineBetween(originX - 3, sy, originX + 3, sy);
      this.axisLabels.push(
        this.add.text(originX - 7, sy, String(y), labelStyle).setOrigin(1, 0.5).setDepth(3)
      );
    }

    // Axis letters x, y and origin tag
    const axisTagStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'SpaceMono',
      fontSize: isCompact ? '10px' : '12px',
      fontStyle: 'bold',
      color: '#ffd37a',
    };
    this.axisLabels.push(
      this.add.text(planeRight + 4, originY - 12, 'x', axisTagStyle).setOrigin(0.5, 0.5).setDepth(3),
      this.add.text(originX + 10, planeTop - 2, 'y', axisTagStyle).setOrigin(0, 0.5).setDepth(3)
    );

    // Slide title badge in top-left corner inside the screen
    this.slideTitleText.setPosition(planeLeft + 2, planeTop - pad + (isCompact ? 12 : 14));
  }

  private redrawPolygons(): void {
    this.targetGraphics.clear();
    this.sourceGraphics.clear();
    for (const t of this.slideLabels) t.destroy();
    this.slideLabels = [];

    const slide = this.currentSlide;
    const k = slide.targetK;
    const sourcePts = slide.vertices.map((v) => this.gridToScreen(v.x, v.y));
    const targetPts = slide.vertices.map((v) => this.gridToScreen(v.x * k, v.y * k));

    // Update slide title badge
    this.slideTitleText.setText(`SLIDE: ${slide.name.toUpperCase()}  •  ORIGIN (0,0)`);

    // 1. Target Screen Frame (Warm Amber dashed outline + cinema brackets)
    const tg = this.targetGraphics;
    tg.fillStyle(0xffbf47, 0.08);
    tg.beginPath();
    targetPts.forEach((p, i) => (i === 0 ? tg.moveTo(p.x, p.y) : tg.lineTo(p.x, p.y)));
    tg.closePath();
    tg.fillPath();

    // Dashed amber perimeter
    tg.lineStyle(2.4, 0xffbf47, 0.92);
    for (let i = 0; i < targetPts.length; i++) {
      const a = targetPts[i];
      const b = targetPts[(i + 1) % targetPts.length];
      this.drawDashedLine(tg, a.x, a.y, b.x, b.y, 8, 5);
    }

    // Target vertex markers & primary A'(x', y') label
    const targetCentroid = this.computeCentroid(targetPts);
    const labelFont = this.layout.isCompact ? '10px' : '11px';

    targetPts.forEach((p, i) => {
      // Small cinema crosshair / square bracket around target vertex
      tg.lineStyle(1.8, 0xffd37a, 0.95);
      tg.strokeRect(p.x - 4, p.y - 4, 8, 8);

      const tx = slide.vertices[i].x * k;
      const ty = slide.vertices[i].y * k;
      const dir = this.outwardOffset(p, targetCentroid, this.layout.isCompact ? 15 : 19);
      const lx = Phaser.Math.Clamp(p.x + dir.x, this.layout.planeLeft + 28, this.layout.planeRight - 28);
      const ly = Phaser.Math.Clamp(p.y + dir.y, this.layout.planeTop + 10, this.layout.planeBottom - 10);
      const labelStr = i === 0 ? `${slide.labels[i]}'(${tx},${ty})` : `${slide.labels[i]}'`;
      const txt = this.add
        .text(lx, ly, labelStr, {
          fontFamily: 'SpaceMono',
          fontSize: labelFont,
          fontStyle: 'bold',
          color: '#ffd37a',
          backgroundColor: 'rgba(20, 16, 10, 0.78)',
          padding: { x: 3, y: 1 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(6);
      this.slideLabels.push(txt);
    });

    // 2. Source Polygon Slide (Crisp Luminous Cyan)
    const sg = this.sourceGraphics;
    sg.fillStyle(0x4ce8ff, 0.16);
    sg.beginPath();
    sourcePts.forEach((p, i) => (i === 0 ? sg.moveTo(p.x, p.y) : sg.lineTo(p.x, p.y)));
    sg.closePath();
    sg.fillPath();

    sg.lineStyle(2.4, 0x4ce8ff, 0.98);
    sg.beginPath();
    sourcePts.forEach((p, i) => (i === 0 ? sg.moveTo(p.x, p.y) : sg.lineTo(p.x, p.y)));
    sg.closePath();
    sg.strokePath();

    const sourceCentroid = this.computeCentroid(sourcePts);
    sourcePts.forEach((p, i) => {
      sg.fillStyle(0x4ce8ff, 1);
      sg.fillCircle(p.x, p.y, 4);
      sg.lineStyle(1.5, 0x0b1520, 1);
      sg.strokeCircle(p.x, p.y, 4);

      const vx = slide.vertices[i].x;
      const vy = slide.vertices[i].y;
      const dir = this.outwardOffset(p, sourceCentroid, this.layout.isCompact ? 15 : 19);
      const lx = Phaser.Math.Clamp(p.x + dir.x, this.layout.planeLeft + 28, this.layout.planeRight - 28);
      const ly = Phaser.Math.Clamp(p.y + dir.y, this.layout.planeTop + 10, this.layout.planeBottom - 10);
      const txt = this.add
        .text(lx, ly, `${slide.labels[i]}(${vx},${vy})`, {
          fontFamily: 'SpaceMono',
          fontSize: labelFont,
          fontStyle: 'bold',
          color: '#7ef0ff',
          backgroundColor: 'rgba(10, 20, 30, 0.82)',
          padding: { x: 3, y: 1 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(6);
      this.slideLabels.push(txt);
    });
  }

  private drawAmbientTitleRays(): void {
    const g = this.rayGraphics;
    g.clear();
    const { originX, originY } = this.layout;
    const slide = this.currentSlide;
    const sweep = 0.5 + 0.5 * Math.sin(this.demoTime * 1.4);
    const liveK = Phaser.Math.Linear(1.0, slide.targetK, sweep);

    const pts = slide.vertices.map((v) => this.gridToScreen(v.x * liveK, v.y * liveK));
    for (const p of pts) {
      g.lineStyle(6, 0xffbf47, 0.08);
      g.lineBetween(originX, originY, p.x, p.y);
      g.lineStyle(1.5, 0xffd37a, 0.42);
      g.lineBetween(originX, originY, p.x, p.y);
    }

    g.lineStyle(2, 0xffe184, 0.55);
    g.beginPath();
    pts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.closePath();
    g.strokePath();
  }

  private drawProjectionRays(progress: number): void {
    const g = this.rayGraphics;
    g.clear();
    this.clearProjLabels();

    const eased = 1 - Math.pow(1 - progress, 3);
    const selectedK = LENS_STOPS[this.selectedStopIdx];
    const currK = Phaser.Math.Linear(1, selectedK, eased);
    const { originX, originY } = this.layout;
    const slide = this.currentSlide;

    const isMissed = this.phase === 'missed';
    const rayColor = isMissed ? 0xff7b66 : 0xffd37a;
    const polyColor = isMissed ? 0xff8a75 : 0xfff0b3;

    const sourcePts = slide.vertices.map((v) => this.gridToScreen(v.x, v.y));
    const projPts = slide.vertices.map((v) => this.gridToScreen(v.x * currK, v.y * currK));
    const finalPts = slide.vertices.map((v) => this.gridToScreen(v.x * selectedK, v.y * selectedK));

    // Soft golden projection cone fill between consecutive rays
    for (let i = 0; i < projPts.length; i++) {
      const a = projPts[i];
      const b = projPts[(i + 1) % projPts.length];
      g.fillStyle(rayColor, isMissed ? 0.05 : 0.065);
      g.fillTriangle(originX, originY, a.x, a.y, b.x, b.y);
    }

    // Origin rays straight from (0, 0) through both source and projected vertices
    for (let i = 0; i < projPts.length; i++) {
      const sp = sourcePts[i];
      const p = projPts[i];
      const fp = finalPts[i];
      const farPt = Math.hypot(p.x - originX, p.y - originY) >= Math.hypot(sp.x - originX, sp.y - originY) ? p : sp;
      // Outer soft beam
      g.lineStyle(6, rayColor, 0.16);
      g.lineBetween(originX, originY, farPt.x, farPt.y);
      // Crisp core ray
      g.lineStyle(1.8, rayColor, 0.9);
      g.lineBetween(originX, originY, farPt.x, farPt.y);

      // Subtle guide hairline to final point
      if (progress < 1) {
        g.lineStyle(1, rayColor, 0.25);
        g.lineBetween(p.x, p.y, fp.x, fp.y);
      }
    }

    // Animated projected polygon
    g.fillStyle(polyColor, this.phase === 'aligned' ? 0.22 : 0.12);
    g.beginPath();
    projPts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.closePath();
    g.fillPath();

    g.lineStyle(this.phase === 'aligned' ? 3.2 : 2.5, polyColor, 0.98);
    g.beginPath();
    projPts.forEach((p, i) => (i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y)));
    g.closePath();
    g.strokePath();

    // Vertices & live multiplication readout on vertex A
    projPts.forEach((p, i) => {
      g.fillStyle(polyColor, 1);
      g.fillCircle(p.x, p.y, 4.5);

      if (i === 0) {
        const vx = slide.vertices[0].x;
        const vy = slide.vertices[0].y;
        const px = Number((vx * currK).toFixed(1));
        const py = Number((vy * currK).toFixed(1));
        const tag = `${slide.labels[0]}(${vx},${vy}) × ${formatScaleFactor(selectedK)} → (${px},${py})`;
        const lbl = this.add
          .text(p.x, p.y - 20, tag, {
            fontFamily: 'SpaceMono',
            fontSize: this.layout.isCompact ? '10px' : '11px',
            fontStyle: 'bold',
            color: isMissed ? '#ffd2c8' : '#fff4cc',
            backgroundColor: isMissed ? 'rgba(62, 18, 14, 0.9)' : 'rgba(28, 22, 10, 0.9)',
            padding: { x: 5, y: 2 },
          })
          .setOrigin(0.5, 0.5)
          .setDepth(9);
        this.projLabels.push(lbl);
      }
    });

    // Cracked glass radial fracture overlay near lens on miss
    if (isMissed) {
      const lx = this.lensSprite.x;
      const ly = this.lensSprite.y;
      g.lineStyle(2, 0xff9b85, 0.85);
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2 + 0.35;
        g.lineBetween(lx + Math.cos(ang) * 8, ly + Math.sin(ang) * 8, lx + Math.cos(ang) * 28, ly + Math.sin(ang) * 28);
      }
    }
  }

  private redrawRail(): void {
    const g = this.railGraphics;
    g.clear();

    const { width, height, bottomReserve, railY, railLeft, railRight, stopPositions, fireBtnRect, isCompact } = this.layout;
    const panelTop = height - bottomReserve + 4;
    const panelH = bottomReserve - 10;
    const panelW = Math.min(width - (isCompact ? 16 : 36), 990);
    const panelLeft = Math.round((width - panelW) / 2);

    // Mahogany & dark slate console tray
    g.fillStyle(0x241610, 0.94);
    g.fillRoundedRect(panelLeft, panelTop, panelW, panelH, 10);
    g.lineStyle(2, 0x9c722a, 0.92);
    g.strokeRoundedRect(panelLeft, panelTop, panelW, panelH, 10);

    // Twin horizontal brushed brass guide rails
    g.fillStyle(0x7c581c, 0.95);
    g.fillRoundedRect(railLeft - 14, railY - 7, railRight - railLeft + 28, 4, 2);
    g.fillStyle(0xd9a441, 0.95);
    g.fillRoundedRect(railLeft - 14, railY + 3, railRight - railLeft + 28, 4, 2);

    // Divider tick between Shrink (<1) and Enlarge (>1)
    const divX = Math.round((stopPositions[2] + stopPositions[3]) / 2);
    g.lineStyle(1.5, 0x8a6424, 0.75);
    g.lineBetween(divX, panelTop + 8, divX, panelTop + panelH - 8);

    // Shrink & Enlarge headers
    const headerY = panelTop + (isCompact ? 12 : 16);
    this.railHeaderLeft
      .setPosition(Math.round((stopPositions[0] + stopPositions[2]) / 2), headerY)
      .setFontSize(isCompact ? '9px' : '11px');
    this.railHeaderRight
      .setPosition(Math.round((stopPositions[3] + stopPositions[7]) / 2), headerY)
      .setFontSize(isCompact ? '9px' : '11px');

    // Lens stops along the rail
    const stopLabelY = railY + (isCompact ? 22 : 29);
    for (let i = 0; i < LENS_STOPS.length; i++) {
      const sx = stopPositions[i];
      const isSelected = i === this.selectedStopIdx;

      g.fillStyle(isSelected ? 0xffd37a : 0x3b2c1d, 1);
      g.fillCircle(sx, railY, isSelected ? 7 : 5);
      g.lineStyle(1.5, isSelected ? 0xfff5d6 : 0xb58938, 1);
      g.strokeCircle(sx, railY, isSelected ? 7 : 5);

      const txt = this.railStopTexts[i];
      txt
        .setPosition(sx, stopLabelY)
        .setFontSize(isCompact ? '11px' : '13px')
        .setColor(isSelected ? '#ffd37a' : '#c9bca3');
    }

    // Live formula pill above the rail console
    const k = LENS_STOPS[this.selectedStopIdx];
    const modeLabel = k < 1 ? 'SHRINK' : 'ENLARGE';
    const frac = formatScaleFraction(k);
    const kDisplay = frac !== String(k) ? `${formatScaleFactor(k)} (${frac})` : formatScaleFactor(k);
    this.formulaText
      .setText(`LENS k = ${kDisplay}  •  ${modeLabel}  •  (x, y) → (${formatScaleFactor(k)}x, ${formatScaleFactor(k)}y)`)
      .setPosition(Math.round((railLeft + railRight) / 2), panelTop - (isCompact ? 11 : 13))
      .setFontSize(isCompact ? '10px' : '12px')
      .setColor(k < 1 ? '#7ef0ff' : '#ffd37a');

    // Glowing brass FIRE PROJECTOR button
    const fb = fireBtnRect;
    g.fillStyle(0xd99c36, 1);
    g.fillRoundedRect(fb.x, fb.y, fb.w, fb.h, 9);
    g.fillStyle(0xf5c563, 0.35);
    g.fillRoundedRect(fb.x + 2, fb.y + 2, fb.w - 4, fb.h * 0.45, 7);
    g.lineStyle(2, 0xffe6a8, 1);
    g.strokeRoundedRect(fb.x, fb.y, fb.w, fb.h, 9);

    this.fireBtnText
      .setPosition(fb.x + fb.w / 2, fb.y + fb.h / 2)
      .setFontSize(isCompact ? '12px' : '14px');
  }

  private drawFeedbackOverlay(): void {
    const g = this.feedbackGraphics;
    g.clear();

    const cx = this.layout.width / 2;
    const cy = this.layout.planeTop + (this.layout.isCompact ? 34 : 42);
    const bannerW = Math.min(this.layout.width - 36, 540);
    const bannerH = this.layout.isCompact ? 50 : 62;

    const borderCol = this.phase === 'aligned' ? 0xffd37a : 0xff7b66;
    g.fillStyle(0x13161d, 0.92);
    g.fillRoundedRect(cx - bannerW / 2, cy - bannerH / 2, bannerW, bannerH, 10);
    g.lineStyle(2, borderCol, 0.95);
    g.strokeRoundedRect(cx - bannerW / 2, cy - bannerH / 2, bannerW, bannerH, 10);

    this.feedbackTitleText
      .setText(this.lastFeedbackTitle)
      .setColor(this.lastFeedbackColor)
      .setFontSize(this.layout.isCompact ? '17px' : '22px')
      .setPosition(cx, cy - (this.layout.isCompact ? 9 : 11))
      .setVisible(true);

    this.feedbackSubText
      .setText(this.lastFeedbackSub)
      .setFontSize(this.layout.isCompact ? '10px' : '12px')
      .setPosition(cx, cy + (this.layout.isCompact ? 11 : 14))
      .setVisible(true);
  }

  private hideFeedbackOverlay(): void {
    this.feedbackGraphics.clear();
    this.feedbackTitleText.setVisible(false);
    this.feedbackSubText.setVisible(false);
  }

  private clearProjLabels(): void {
    for (const lbl of this.projLabels) lbl.destroy();
    this.projLabels = [];
  }

  private computeCentroid(pts: Point[]): Point {
    const n = pts.length || 1;
    let sx = 0;
    let sy = 0;
    for (const p of pts) {
      sx += p.x;
      sy += p.y;
    }
    return { x: sx / n, y: sy / n };
  }

  private outwardOffset(pt: Point, centroid: Point, dist: number): Point {
    const dx = pt.x - centroid.x;
    const dy = pt.y - centroid.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: (dx / len) * dist, y: (dy / len) * dist };
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dashLen: number,
    gapLen: number
  ): void {
    const total = Math.hypot(x2 - x1, y2 - y1);
    if (total < 1) return;
    const ux = (x2 - x1) / total;
    const uy = (y2 - y1) / total;
    let pos = 0;
    while (pos < total) {
      const end = Math.min(total, pos + dashLen);
      g.lineBetween(x1 + ux * pos, y1 + uy * pos, x1 + ux * end, y1 + uy * end);
      pos += dashLen + gapLen;
    }
  }
}
