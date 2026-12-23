import Phaser from 'phaser';
import { PI_APPROX, STAGES } from './levels';
import {
  playMetalThud,
  playRatchet,
  playRollTick,
  playSlice,
  playStamp,
  playSteamHiss,
  playWaterFountainChimes,
} from './sfx';
import type {
  InventorMood,
  MeasureMode,
  StageConfig,
  StagePhase,
  WorkshopPublicState,
} from './types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: number;
  gravity: number;
  kind: 'steam' | 'water' | 'sparkle';
}

export interface SceneCallbacks {
  onReady: () => void;
  onStateChange: (state: WorkshopPublicState) => void;
  onToast: (msg: string, tone: 'info' | 'error' | 'success') => void;
  onSteamBlur: (active: boolean) => void;
  onStageComplete: (stage: StageConfig, isFinal: boolean) => void;
}

const WHEEL_OPAQUE_DIAMETER = 320;

export class WorkshopScene extends Phaser.Scene {
  private callbacks!: SceneCallbacks;

  // Background & Sprites
  private bgImage!: Phaser.GameObjects.Image;
  private inventorSprite!: Phaser.GameObjects.Sprite;
  private wheelSprite1!: Phaser.GameObjects.Image;
  private wheelSprite2!: Phaser.GameObjects.Image;

  // Dynamic Graphics & Canvas Labels
  private geoGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private stampContainer!: Phaser.GameObjects.Container;
  private labelPool: Phaser.GameObjects.Text[] = [];
  private activeLabelCount = 0;

  // Layout Metrics
  private viewW = 1280;
  private viewH = 720;
  private boardX = 220;
  private boardY = 100;
  private boardW = 860;
  private boardH = 460;

  // Game & Stage State
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private score = 0;
  private lives = 5;
  private stageIndex = 0;
  private completedStages = 0;
  private mistakes = 0;

  private phase: StagePhase = 'calibrate';
  private measureMode: MeasureMode = 'd';
  private inputValue = 7;

  // Dual-wheel state (Stage 6)
  private activeWheel: 1 | 2 = 1;
  private wheel1R = 6;
  private wheel2R = 5;

  // Animation / Interactive Progress
  private rollProgress = 0; // 0..1
  private autoRolling = false;
  private lastRollTickStep = 0;
  private wedgeCount = 4;
  private unfoldTarget = 0;
  private unfoldT = 0;
  private semiCutT = 0;
  private semiCutTarget = 0;
  private archSnapT = 0;
  private archSnapTarget = 0;
  private crankProgress = 0; // 0..1 (2 turns of A, 1 turn of B)
  private autoCranking = false;

  // Error visual state
  private errorFlashTimer = 0;
  private steamBlurTimer = 0;
  private mood: InventorMood = 'idle';
  private moodTimer = 0;
  private animTime = 0;

  // Dragging
  private isDraggingCanvas = false;
  private dragStartX = 0;
  private dragStartProgress = 0;

  // Particles
  private particles: Particle[] = [];

  // Resize listener cleanup
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'WorkshopScene' });
  }

  public setCallbacks(cb: SceneCallbacks): void {
    this.callbacks = cb;
  }

  public preload(): void {
    this.load.image('workshop_bg', 'assets/backgrounds/workshop_bg.png');
    this.load.image('brass_wheel', 'assets/sprites/brass_wheel.png');
    this.load.image('copper_gear', 'assets/sprites/copper_gear.png');
    this.load.spritesheet('inventor', 'assets/sprites/inventor_sheet.png', {
      frameWidth: 256,
      frameHeight: 512,
    });
  }

  public create(): void {
    // Reset per-run state safely
    this.particles = [];
    this.labelPool = [];
    this.activeLabelCount = 0;
    this.errorFlashTimer = 0;
    this.steamBlurTimer = 0;
    this.isDraggingCanvas = false;

    this.viewW = this.scale.width;
    this.viewH = this.scale.height;

    // Background image
    this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, 'workshop_bg').setDepth(0);

    // Chalkboard geometry graphics layer
    this.geoGfx = this.add.graphics().setDepth(10);

    // Wheel sprites (hidden until needed by stage)
    this.wheelSprite1 = this.add
      .image(this.viewW * 0.5, this.viewH * 0.5, 'brass_wheel')
      .setDepth(14)
      .setVisible(false);
    this.wheelSprite2 = this.add
      .image(this.viewW * 0.65, this.viewH * 0.5, 'copper_gear')
      .setDepth(14)
      .setVisible(false);

    // Inventor character standing on the left workbench
    this.inventorSprite = this.add
      .sprite(110, this.viewH - 40, 'inventor', 0)
      .setOrigin(0.5, 1)
      .setDepth(18);

    // Particle FX layer above sprites
    this.fxGfx = this.add.graphics().setDepth(24);

    // Blueprint Verified Stamp
    this.stampContainer = this.createStampContainer();
    this.stampContainer.setDepth(28).setVisible(false);

    // Pointer interactions for direct dragging/slicing on canvas
    this.bindCanvasPointer();

    // Responsive layout
    this.layoutAll(this.viewW, this.viewH);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutAll(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    // Title idle showcase: spin brass wheel gently in the workshop
    this.loadStage(0, false);
    this.screen = 'title';
    this.callbacks?.onReady();
    this.emitState();
  }

  private createStampContainer(): Phaser.GameObjects.Container {
    const c = this.add.container(0, 0);
    const ring = this.add.graphics();
    ring.lineStyle(5, 0x7be89e, 0.95);
    ring.fillStyle(0x102d24, 0.88);
    ring.fillRoundedRect(-130, -34, 260, 68, 12);
    ring.strokeRoundedRect(-130, -34, 260, 68, 12);
    ring.lineStyle(2, 0xffd97d, 0.85);
    ring.strokeRoundedRect(-122, -26, 244, 52, 8);

    const txt = this.add
      .text(0, 0, 'BLUEPRINT VERIFIED', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#7be89e',
      })
      .setOrigin(0.5);

    c.add([ring, txt]);
    c.setAngle(-8);
    return c;
  }

  private layoutAll(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);

    // Cover background
    if (this.bgImage) {
      const scale = Math.max(this.viewW / 2048, this.viewH / 1024);
      this.bgImage.setPosition(this.viewW / 2, this.viewH / 2).setScale(scale);
    }

    const compactH = this.viewH < 460;
    const compactW = this.viewW < 860;
    const topSafe = compactH ? 66 : Math.max(130, Math.round(this.viewH * 0.29));
    const bottomSafe = compactH ? 66 : Math.max(104, Math.round(this.viewH * 0.17));
    const leftSafe = compactW ? 128 : Math.max(175, Math.round(this.viewW * 0.15));
    const rightSafe = compactW ? 44 : Math.max(96, Math.round(this.viewW * 0.11));

    this.boardX = leftSafe;
    this.boardY = topSafe;
    this.boardW = Math.max(260, this.viewW - leftSafe - rightSafe);
    this.boardH = Math.max(160, this.viewH - topSafe - bottomSafe);

    // Position inventor on the left edge of the workbench
    if (this.inventorSprite) {
      const invTargetH = Math.min(this.viewH * (compactH ? 0.56 : 0.48), 290);
      const invScale = invTargetH / 410;
      this.inventorSprite.setScale(invScale);
      this.inventorSprite.setPosition(
        Math.max(58, leftSafe * 0.52),
        this.viewH - (compactH ? 18 : 34)
      );
    }

    if (this.stampContainer) {
      this.stampContainer.setPosition(
        this.boardX + this.boardW * 0.72,
        this.boardY + this.boardH * 0.24
      );
    }
  }

  private bindCanvasPointer(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing') return;
      const stage = this.getStage();

      // Stage 1 & 2: Drag wheel along track in roll phase
      if ((stage.kind === 'roll_diameter' || stage.kind === 'roll_radius') && this.phase === 'roll') {
        this.isDraggingCanvas = true;
        this.autoRolling = false;
        this.dragStartX = pointer.x;
        this.dragStartProgress = this.rollProgress;
        return;
      }

      // Stage 3: Click/tap fountain basin to slice wedges or unfold
      if (stage.kind === 'wedge_area') {
        const cx = this.boardX + this.boardW * 0.5;
        const cy = this.boardY + this.boardH * 0.5;
        const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, cx, cy);
        if (dist < Math.min(this.boardW, this.boardH) * 0.46) {
          if (this.phase === 'slice') {
            this.advanceWedgeSlice();
          } else if (this.phase === 'unfold') {
            this.triggerUnfold();
          }
        }
        return;
      }

      // Stage 4: Click/tap circle to cut semicircle
      if (stage.kind === 'semicircle' && this.phase === 'slice') {
        this.triggerSemicircleCut();
        return;
      }

      // Stage 5: Click/tap arch to snap onto rectangle
      if (stage.kind === 'composite' && this.phase === 'snap') {
        this.triggerArchSnap();
        return;
      }

      // Stage 6: Click wheel A or B to select, or drag to crank
      if (stage.kind === 'dual_gear') {
        if (this.phase === 'calibrate') {
          const midX = this.boardX + this.boardW * 0.5;
          this.selectActiveWheel(pointer.x < midX ? 1 : 2);
        } else if (this.phase === 'crank') {
          this.isDraggingCanvas = true;
          this.autoCranking = false;
          this.dragStartX = pointer.x;
          this.dragStartProgress = this.crankProgress;
        }
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingCanvas || this.screen !== 'playing') return;
      const stage = this.getStage();
      if ((stage.kind === 'roll_diameter' || stage.kind === 'roll_radius') && this.phase === 'roll') {
        const trackW = this.boardW * 0.68;
        const delta = (pointer.x - this.dragStartX) / Math.max(120, trackW);
        this.setRollProgress(Phaser.Math.Clamp(this.dragStartProgress + delta, 0, 1));
      } else if (stage.kind === 'dual_gear' && this.phase === 'crank') {
        const delta = (pointer.x - this.dragStartX) / Math.max(140, this.boardW * 0.45);
        this.setCrankProgress(Phaser.Math.Clamp(this.dragStartProgress + delta, 0, 1));
      }
    });

    this.input.on('pointerup', () => {
      this.isDraggingCanvas = false;
    });
  }

  // ==================== PUBLIC CONTROLS ====================

  public startGame(): void {
    this.screen = 'playing';
    this.score = 0;
    this.lives = 5;
    this.mistakes = 0;
    this.completedStages = 0;
    this.loadStage(0, true);
  }

  public getStage(): StageConfig {
    return STAGES[this.stageIndex] ?? STAGES[0];
  }

  public loadStage(index: number, announce = true): void {
    this.stageIndex = Phaser.Math.Clamp(index, 0, STAGES.length - 1);
    const stage = this.getStage();

    this.measureMode = stage.defaultMode;
    this.inputValue = stage.initialInput;
    this.rollProgress = 0;
    this.autoRolling = false;
    this.lastRollTickStep = 0;
    this.wedgeCount = 4;
    this.unfoldT = 0;
    this.unfoldTarget = 0;
    this.semiCutT = 0;
    this.semiCutTarget = 0;
    this.archSnapT = 0;
    this.archSnapTarget = 0;
    this.crankProgress = 0;
    this.autoCranking = false;
    this.errorFlashTimer = 0;
    this.stampContainer?.setVisible(false);

    if (stage.kind === 'dual_gear') {
      this.activeWheel = 1;
      this.wheel1R = 6;
      this.wheel2R = 5;
      this.measureMode = 'r';
      this.inputValue = this.wheel1R;
    }

    if (stage.kind === 'wedge_area') {
      this.phase = 'slice';
    } else {
      this.phase = 'calibrate';
    }

    this.setMood('idle', 0);

    if (announce && this.screen === 'playing') {
      this.callbacks?.onToast(`Stage ${stage.id}: ${stage.title}`, 'info');
    }
    this.emitState();
  }

  public nextStage(): void {
    if (this.stageIndex + 1 < STAGES.length) {
      this.loadStage(this.stageIndex + 1, true);
    } else {
      // Replay from stage 1
      this.screen = 'playing';
      this.loadStage(0, true);
    }
  }

  public setMeasureMode(mode: MeasureMode): void {
    if (this.measureMode === mode) return;
    this.measureMode = mode;
    playRatchet(mode === 'r' ? 2 : -1);
    this.setMood('measure', 1.4);
    this.emitState();
  }

  public setInputValue(val: number): void {
    const stage = this.getStage();
    const clamped = Phaser.Math.Clamp(Math.round(val), stage.sliderMin, stage.sliderMax);
    if (clamped === this.inputValue) return;
    this.inputValue = clamped;

    if (stage.kind === 'dual_gear') {
      const rVal = this.measureMode === 'r' ? clamped : clamped / 2;
      if (this.activeWheel === 1) {
        this.wheel1R = rVal;
      } else {
        this.wheel2R = rVal;
      }
    }

    playRatchet((clamped % 6) - 2);
    this.setMood('measure', 1.1);
    this.emitState();
  }

  public selectActiveWheel(which: 1 | 2): void {
    if (this.getStage().kind !== 'dual_gear') return;
    this.activeWheel = which;
    const currentR = which === 1 ? this.wheel1R : this.wheel2R;
    this.inputValue = Math.round(this.measureMode === 'r' ? currentR : currentR * 2);
    playRatchet(which === 1 ? 1 : 3);
    this.emitState();
  }

  public getCurrentRadius(): number {
    const stage = this.getStage();
    if (stage.kind === 'wedge_area') return stage.targetR;
    if (stage.kind === 'dual_gear') {
      return this.activeWheel === 1 ? this.wheel1R : this.wheel2R;
    }
    return this.measureMode === 'r' ? this.inputValue : this.inputValue / 2;
  }

  public getCurrentDiameter(): number {
    return this.getCurrentRadius() * 2;
  }

  /** Player clicks "Calibrate Hub" to lock in r/d before rolling/cutting/snapping */
  public verifyCalibration(): void {
    const stage = this.getStage();

    if (stage.kind === 'dual_gear') {
      const r1Ok = Math.abs(this.wheel1R - stage.targetR) < 0.01;
      const r2Ok = Math.abs(this.wheel2R - (stage.targetR2 ?? 8)) < 0.01;

      if (!r1Ok || !r2Ok) {
        // Check classic r/d confusion on either wheel
        if (Math.abs(this.wheel1R - stage.targetD) < 0.01) {
          this.triggerSteamMistake(
            `Wheel A hub jammed! You set r₁ = ${stage.targetD} cm (that's the diameter!). Radius r₁ should be ${stage.targetR} cm.`
          );
        } else if (Math.abs(this.wheel2R - (stage.targetD2 ?? 16)) < 0.01) {
          this.triggerSteamMistake(
            `Wheel B hub jammed! You set r₂ = ${stage.targetD2} cm (diameter!). Set r₂ = ${stage.targetR2} cm (d₂ = ${stage.targetD2} cm).`
          );
        } else if (!r1Ok) {
          this.triggerSteamMistake(
            `Wheel A needs r₁ = ${stage.targetR} cm (d₁ = ${stage.targetD} cm). Currently r₁ = ${this.wheel1R} cm.`
          );
        } else {
          this.triggerSteamMistake(
            `Wheel B needs C₂ = 50.24 cm → d₂ = ${stage.targetD2} cm (r₂ = ${stage.targetR2} cm). Currently r₂ = ${this.wheel2R} cm.`
          );
        }
        return;
      }

      playRatchet(5);
      this.phase = 'crank';
      this.callbacks?.onToast(
        'Both hubs locked! Drag either wheel or tap Run Gear Belt to spin the 2:1 assembly!',
        'success'
      );
      this.emitState();
      return;
    }

    const r = this.getCurrentRadius();
    const d = this.getCurrentDiameter();

    if (Math.abs(r - stage.targetR) < 0.01) {
      playRatchet(5);
      if (stage.kind === 'roll_diameter' || stage.kind === 'roll_radius') {
        this.phase = 'roll';
        this.callbacks?.onToast(
          `Hub calibrated (d = ${stage.targetD} ${stage.unit})! Drag the wheel or tap Roll Wheel along the track!`,
          'success'
        );
      } else if (stage.kind === 'semicircle') {
        this.phase = 'slice';
        this.callbacks?.onToast(
          `Circle calibrated (d = ${stage.targetD} m, r = ${stage.targetR} m)! Tap Cut Semicircle along the diameter!`,
          'success'
        );
      } else if (stage.kind === 'composite') {
        this.phase = 'snap';
        this.callbacks?.onToast(
          `Arch calibrated (d = ${stage.targetD} m, r = ${stage.targetR} m)! Tap Snap Arch Tile onto the patio!`,
          'success'
        );
      }
      this.emitState();
      return;
    }

    // Specific r/d confusion check!
    if (this.measureMode === 'r' && Math.abs(this.inputValue - stage.targetD) < 0.01) {
      this.triggerSteamMistake(
        `Steam leak! You entered ${this.inputValue} ${stage.unit} in Radius (r) mode — making Diameter d = ${d} ${stage.unit} (2× too wide)!`
      );
    } else if (this.measureMode === 'd' && Math.abs(this.inputValue - stage.targetR) < 0.01) {
      this.triggerSteamMistake(
        `Steam leak! You entered ${this.inputValue} ${stage.unit} in Diameter (d) mode — making Radius r = ${r} ${stage.unit} (half too small)!`
      );
    } else {
      this.triggerSteamMistake(
        `Mis-sized hub (r = ${r} ${stage.unit}, d = ${d} ${stage.unit}). Check whether you need Radius (r) or Diameter (d)!`
      );
    }
  }

  public triggerAutoRoll(): void {
    const stage = this.getStage();
    if ((stage.kind === 'roll_diameter' || stage.kind === 'roll_radius') && this.phase === 'roll') {
      this.autoRolling = true;
    }
  }

  public triggerAutoCrank(): void {
    if (this.getStage().kind === 'dual_gear' && this.phase === 'crank') {
      this.autoCranking = true;
    }
  }

  public advanceWedgeSlice(): void {
    if (this.getStage().kind !== 'wedge_area' || this.phase !== 'slice') return;
    playSlice();
    if (this.wedgeCount < 8) {
      this.wedgeCount = 8;
      this.callbacks?.onToast('8 wedges sliced! Slice once more to 16 fine wedges!', 'info');
    } else {
      this.wedgeCount = 16;
      this.phase = 'unfold';
      this.callbacks?.onToast(
        '16 wedges ready! Tap Unfold into Rectangle to see base ≈ πr and height = r!',
        'success'
      );
    }
    this.emitState();
  }

  public triggerUnfold(): void {
    if (this.getStage().kind !== 'wedge_area' || this.phase !== 'unfold') return;
    playRatchet(4);
    this.unfoldTarget = 1;
    this.phase = 'answer';
    this.callbacks?.onToast(
      'Look at the unfolded rectangle: base = πr = 12.56 m, height = r = 4 m. Choose the Area!',
      'info'
    );
    this.emitState();
  }

  public triggerSemicircleCut(): void {
    if (this.getStage().kind !== 'semicircle' || this.phase !== 'slice') return;
    playSlice();
    this.semiCutTarget = 1;
    this.phase = 'answer';
    this.callbacks?.onToast(
      'Semicircle cut! Now verify its Perimeter (curved arc + straight diameter edge)!',
      'info'
    );
    this.emitState();
  }

  public triggerArchSnap(): void {
    if (this.getStage().kind !== 'composite' || this.phase !== 'snap') return;
    playStamp();
    this.archSnapTarget = 1;
    this.phase = 'answer';
    this.callbacks?.onToast(
      'Arch snapped cleanly onto the 8 m × 6 m patio! Calculate the total Composite Area!',
      'info'
    );
    this.emitState();
  }

  public submitChoice(choiceIndex: number): void {
    const stage = this.getStage();
    const list = this.phase === 'answer2' ? stage.choices2 : stage.choices1;
    if (!list || !list[choiceIndex]) return;
    const choice = list[choiceIndex];

    if (!choice.correct) {
      this.triggerSteamMistake(
        choice.errorMsg ?? 'Not quite! Double-check radius vs. diameter and try again.'
      );
      return;
    }

    if (this.phase === 'answer' && stage.choices2 && stage.choices2.length > 0) {
      playRatchet(6);
      this.score += 100;
      this.phase = 'answer2';
      this.callbacks?.onToast(
        'Perimeter verified (25.7 m)! Now find the Area of the semicircle flowerbed!',
        'success'
      );
      this.emitState();
      return;
    }

    this.completeCurrentStage();
  }

  private setRollProgress(p: number): void {
    this.rollProgress = p;
    const step = Math.floor(p * 16);
    if (step !== this.lastRollTickStep) {
      this.lastRollTickStep = step;
      playRollTick();
    }
    if (this.rollProgress >= 0.995 && this.phase === 'roll') {
      this.rollProgress = 1;
      this.autoRolling = false;
      this.completeCurrentStage();
    }
  }

  private setCrankProgress(p: number): void {
    this.crankProgress = p;
    const step = Math.floor(p * 20);
    if (step !== this.lastRollTickStep) {
      this.lastRollTickStep = step;
      playRollTick();
    }
    if (this.crankProgress >= 0.995 && this.phase === 'crank') {
      this.crankProgress = 1;
      this.autoCranking = false;
      this.completeCurrentStage();
    }
  }

  private triggerSteamMistake(message: string): void {
    this.mistakes += 1;
    this.lives = Math.max(1, this.lives - 1);
    this.errorFlashTimer = 1.4;
    this.steamBlurTimer = 1.55;
    this.setMood('duck', 1.8);

    playMetalThud();
    playSteamHiss();
    this.cameras.main.shake(300, 0.011);
    this.callbacks?.onSteamBlur(true);
    this.callbacks?.onToast(message, 'error');

    // Burst steam clouds from the top copper pipes & hub
    const burstPoints = [
      { x: this.boardX + this.boardW * 0.2, y: this.boardY - 10 },
      { x: this.boardX + this.boardW * 0.8, y: this.boardY - 10 },
      { x: this.boardX + this.boardW * 0.5, y: this.boardY + this.boardH * 0.5 },
    ];
    for (const pt of burstPoints) {
      for (let i = 0; i < 16; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 140;
        this.particles.push({
          x: pt.x + (Math.random() - 0.5) * 30,
          y: pt.y + (Math.random() - 0.5) * 20,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 35,
          size: 16 + Math.random() * 26,
          alpha: 0.72,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.7,
          color: 0xe6eff4,
          gravity: -25,
          kind: 'steam',
        });
      }
    }

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }

    this.emitState();
  }

  private completeCurrentStage(): void {
    const stage = this.getStage();
    this.phase = 'complete';
    this.score += 250;
    this.completedStages = Math.max(this.completedStages, this.stageIndex + 1);
    this.setMood('cheer', 3.5);

    playStamp();
    playWaterFountainChimes();

    // Animate Blueprint Verified stamp
    this.stampContainer.setVisible(true).setScale(2.1).setAlpha(0);
    this.tweens.add({
      targets: this.stampContainer,
      scale: 1,
      alpha: 1,
      duration: 280,
      ease: 'Back.easeOut',
    });

    // Celebratory water fountain bursts + golden sparkles!
    const nozzles = [
      this.boardX + this.boardW * 0.25,
      this.boardX + this.boardW * 0.5,
      this.boardX + this.boardW * 0.75,
    ];
    const baseY = this.boardY + this.boardH * 0.88;
    for (const nx of nozzles) {
      for (let i = 0; i < 24; i++) {
        const spread = (Math.random() - 0.5) * 180;
        const up = -(260 + Math.random() * 210);
        this.particles.push({
          x: nx + (Math.random() - 0.5) * 12,
          y: baseY,
          vx: spread,
          vy: up,
          size: 4 + Math.random() * 5,
          alpha: 0.95,
          life: 0,
          maxLife: 1.1 + Math.random() * 0.65,
          color: i % 3 === 0 ? 0xffffff : 0x6fe3ff,
          gravity: 480,
          kind: 'water',
        });
      }
    }
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x: this.boardX + this.boardW * 0.5,
        y: this.boardY + this.boardH * 0.45,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        size: 3 + Math.random() * 4,
        alpha: 1,
        life: 0,
        maxLife: 0.8 + Math.random() * 0.5,
        color: 0xffd97d,
        gravity: 160,
        kind: 'sparkle',
      });
    }

    const isFinal = this.stageIndex === STAGES.length - 1;
    this.callbacks?.onToast('Blueprint Verified! Fountain burst activated!', 'success');
    this.emitState();

    this.time.delayedCall(950, () => {
      if (this.phase === 'complete') {
        this.callbacks?.onStageComplete(stage, isFinal);
      }
    });
  }

  private setMood(mood: InventorMood, duration: number): void {
    this.mood = mood;
    this.moodTimer = duration;
    const frameMap: Record<InventorMood, number> = {
      idle: 0,
      measure: 1,
      cheer: 2,
      duck: 3,
    };
    this.inventorSprite?.setFrame(frameMap[mood]);
  }

  public getPublicState(): WorkshopPublicState {
    const stage = this.getStage();
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      stageIndex: this.stageIndex,
      stageId: stage.id,
      stageTitle: stage.title,
      phase: this.phase,
      measureMode: this.measureMode,
      inputValue: this.inputValue,
      currentR: this.getCurrentRadius(),
      currentD: this.getCurrentDiameter(),
      activeWheel: this.activeWheel,
      rollProgress: Number(this.rollProgress.toFixed(3)),
      wedgeCount: this.wedgeCount,
      unfolded: this.unfoldTarget > 0.5,
      mistakes: this.mistakes,
      completedStages: this.completedStages,
      player: {
        mood: this.mood,
      },
    };
  }

  private emitState(): void {
    this.callbacks?.onStateChange(this.getPublicState());
  }

  /** Deterministic simulation step for window.game.sim(seconds) */
  public stepSimulation(dt: number): void {
    this.animTime += dt;

    if (this.moodTimer > 0) {
      this.moodTimer -= dt;
      if (this.moodTimer <= 0 && this.phase !== 'complete') {
        this.setMood('idle', 0);
      }
    }

    if (this.errorFlashTimer > 0) {
      this.errorFlashTimer = Math.max(0, this.errorFlashTimer - dt);
    }

    if (this.steamBlurTimer > 0) {
      this.steamBlurTimer -= dt;
      if (this.steamBlurTimer <= 0) {
        this.steamBlurTimer = 0;
        this.callbacks?.onSteamBlur(false);
      }
    }

    if (this.autoRolling && this.phase === 'roll') {
      this.setRollProgress(Math.min(1, this.rollProgress + dt * 0.58));
    }

    if (this.autoCranking && this.phase === 'crank') {
      this.setCrankProgress(Math.min(1, this.crankProgress + dt * 0.42));
    }

    // Smooth geometric transitions
    this.unfoldT += (this.unfoldTarget - this.unfoldT) * Math.min(1, dt * 6);
    this.semiCutT += (this.semiCutTarget - this.semiCutT) * Math.min(1, dt * 6);
    this.archSnapT += (this.archSnapTarget - this.archSnapT) * Math.min(1, dt * 7);

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'steam') {
        p.size += dt * 24;
      }
    }

    // Gentle breathing on inventor
    if (this.inventorSprite) {
      const baseScale = this.inventorSprite.scaleX;
      const breath = 1 + Math.sin(this.animTime * 2.8) * 0.012;
      this.inventorSprite.setScale(baseScale, baseScale * breath);
    }

    this.renderWorkspace();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  // ==================== CHALKBOARD & GEOMETRY RENDERING ====================

  private resetLabels(): void {
    this.activeLabelCount = 0;
  }

  private drawLabel(
    x: number,
    y: number,
    text: string,
    color = '#f8eed8',
    size = 15,
    originX = 0.5,
    originY = 0.5
  ): void {
    let lbl = this.labelPool[this.activeLabelCount];
    if (!lbl) {
      lbl = this.add
        .text(x, y, text, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: `${size}px`,
          fontStyle: 'bold',
          color,
          stroke: '#0d1820',
          strokeThickness: 4,
        })
        .setDepth(20);
      this.labelPool.push(lbl);
    } else {
      lbl.setText(text);
      lbl.setColor(color);
      lbl.setFontSize(size);
      lbl.setVisible(true);
    }
    lbl.setPosition(x, y).setOrigin(originX, originY);
    this.activeLabelCount++;
  }

  private hideUnusedLabels(): void {
    for (let i = this.activeLabelCount; i < this.labelPool.length; i++) {
      this.labelPool[i].setVisible(false);
    }
  }

  private renderWorkspace(): void {
    const g = this.geoGfx;
    g.clear();
    this.resetLabels();

    // Hide wheels by default; stages enable them
    this.wheelSprite1.setVisible(false);
    this.wheelSprite2.setVisible(false);

    // Subtle blueprint grid on chalkboard
    this.drawBlueprintGrid(g);

    const stage = this.getStage();
    if (this.screen === 'title') {
      this.renderTitleShowcase(g);
    } else {
      switch (stage.kind) {
        case 'roll_diameter':
        case 'roll_radius':
          this.renderRollingWheelStage(g, stage);
          break;
        case 'wedge_area':
          this.renderWedgeSlicerStage(g, stage);
          break;
        case 'semicircle':
          this.renderSemicircleStage(g, stage);
          break;
        case 'composite':
          this.renderCompositeStage(g, stage);
          break;
        case 'dual_gear':
          this.renderDualGearStage(g, stage);
          break;
      }
    }

    this.hideUnusedLabels();
    this.renderParticles();
  }

  private drawBlueprintGrid(g: Phaser.GameObjects.Graphics): void {
    g.lineStyle(1, 0x89d6cc, 0.08);
    const step = 36;
    for (let x = this.boardX; x <= this.boardX + this.boardW; x += step) {
      g.lineBetween(x, this.boardY, x, this.boardY + this.boardH);
    }
    for (let y = this.boardY; y <= this.boardY + this.boardH; y += step) {
      g.lineBetween(this.boardX, y, this.boardX + this.boardW, y);
    }
  }

  private renderTitleShowcase(g: Phaser.GameObjects.Graphics): void {
    const cx = this.boardX + this.boardW * 0.36;
    const cy = this.boardY + this.boardH * 0.54;
    const rPx = Math.min(this.boardH * 0.28, 105);

    this.wheelSprite1
      .setVisible(true)
      .setPosition(cx, cy)
      .setScale((rPx * 2) / WHEEL_OPAQUE_DIAMETER)
      .setRotation(this.animTime * 0.65);

    const cx2 = this.boardX + this.boardW * 0.72;
    const rPx2 = rPx * 0.78;
    this.wheelSprite2
      .setVisible(true)
      .setPosition(cx2, cy)
      .setScale((rPx2 * 2) / WHEEL_OPAQUE_DIAMETER)
      .setRotation(-this.animTime * 0.85);

    // Chalk circle overlays
    g.lineStyle(2, 0xffd97d, 0.45);
    g.strokeCircle(cx, cy, rPx + 10);
    g.lineStyle(2, 0x6fe3d4, 0.45);
    g.strokeCircle(cx2, cy, rPx2 + 10);
  }

  private renderRollingWheelStage(g: Phaser.GameObjects.Graphics, stage: StageConfig): void {
    const trackLeft = this.boardX + this.boardW * 0.14;
    const trackRight = this.boardX + this.boardW * 0.88;
    const trackLenPx = trackRight - trackLeft;
    const trackY = this.boardY + this.boardH * 0.78;

    const targetC = stage.targetC ?? stage.targetD * PI_APPROX;
    const maxTrackUnits = targetC * 1.15;
    const pxPerUnit = trackLenPx / maxTrackUnits;

    // Draw brass linear measuring track
    g.fillStyle(0x2a1c0e, 0.85);
    g.fillRoundedRect(trackLeft - 14, trackY, trackLenPx + 28, 22, 6);
    g.lineStyle(2, 0xe4b653, 0.9);
    g.strokeRoundedRect(trackLeft - 14, trackY, trackLenPx + 28, 22, 6);

    // Ruler ticks
    const tickStep = 5;
    for (let u = 0; u <= Math.floor(maxTrackUnits); u += tickStep) {
      const tx = trackLeft + u * pxPerUnit;
      g.lineStyle(2, 0xf8eed8, 0.55);
      g.lineBetween(tx, trackY, tx, trackY + 10);
      this.drawLabel(tx, trackY + 32, `${u}`, '#d5cbb5', 12);
    }

    // Target Belt Bracket on track
    const targetX = trackLeft + targetC * pxPerUnit;
    g.lineStyle(3, 0x7be89e, 0.95);
    g.lineBetween(targetX, trackY - 18, targetX, trackY + 24);
    g.fillStyle(0x7be89e, 0.95);
    g.fillTriangle(targetX, trackY - 16, targetX - 7, trackY - 28, targetX + 7, trackY - 28);
    this.drawLabel(
      targetX,
      trackY - 40,
      `Target: ${targetC} ${stage.unit}`,
      '#7be89e',
      13
    );

    // Current wheel physical dimensions
    const curR = this.getCurrentRadius();
    const curD = curR * 2;
    const curC = Number((curD * PI_APPROX).toFixed(2));
    const visualScaleBoost = Math.min(this.boardH * 0.28, 92) / Math.max(stage.targetR, 4);
    const wheelRPx = Phaser.Math.Clamp(curR * visualScaleBoost, 28, this.boardH * 0.41);

    // Position along track
    const travelUnits = this.rollProgress * curC;
    const wheelX = trackLeft + travelUnits * pxPerUnit;
    const wheelY = trackY - wheelRPx;

    // Unrolled glowing circumference ribbon!
    if (this.rollProgress > 0.005) {
      g.lineStyle(7, 0xffd97d, 0.95);
      g.lineBetween(trackLeft, trackY - 2, wheelX, trackY - 2);
      this.drawLabel(
        (trackLeft + wheelX) * 0.5,
        trackY - 18,
        `Unrolled: ${travelUnits.toFixed(2)} ${stage.unit}`,
        '#ffd97d',
        14
      );
    }

    // Show Brass Wheel sprite centered at (wheelX, wheelY)
    const wheelAngle = (travelUnits / Math.max(curR, 0.1));
    this.wheelSprite1
      .setVisible(true)
      .setPosition(wheelX, wheelY)
      .setScale((wheelRPx * 2) / WHEEL_OPAQUE_DIAMETER)
      .setRotation(wheelAngle);

    // Error halo if mis-sized
    if (this.errorFlashTimer > 0) {
      g.lineStyle(5, 0xff6b5a, Math.min(1, this.errorFlashTimer));
      g.strokeCircle(wheelX, wheelY, wheelRPx + 6);
    }

    // Chalk geometric overlays (Radius & Diameter)
    // Diameter line (horizontal, teal)
    g.lineStyle(this.measureMode === 'd' ? 4 : 2, 0x6fe3d4, this.measureMode === 'd' ? 0.95 : 0.45);
    g.lineBetween(wheelX - wheelRPx, wheelY, wheelX + wheelRPx, wheelY);

    // Radius line (vertical upward, amber)
    g.lineStyle(this.measureMode === 'r' ? 4 : 2, 0xffb84d, this.measureMode === 'r' ? 0.95 : 0.45);
    g.lineBetween(wheelX, wheelY, wheelX, wheelY - wheelRPx);

    // Center hub dot
    g.fillStyle(0xfff0c2, 1);
    g.fillCircle(wheelX, wheelY, 5);

    // Brass Caliper Jaws indicating active mode (r or d)
    const jawY = wheelY - wheelRPx - 16;
    if (this.measureMode === 'd') {
      g.lineStyle(3, 0x6fe3d4, 0.95);
      g.lineBetween(wheelX - wheelRPx, jawY, wheelX + wheelRPx, jawY);
      g.lineBetween(wheelX - wheelRPx, jawY - 6, wheelX - wheelRPx, jawY + 14);
      g.lineBetween(wheelX + wheelRPx, jawY - 6, wheelX + wheelRPx, jawY + 14);
      this.drawLabel(wheelX, jawY - 14, `d = ${curD} ${stage.unit}`, '#6fe3d4', 15);
    } else {
      g.lineStyle(3, 0xffb84d, 0.95);
      g.lineBetween(wheelX, jawY, wheelX + wheelRPx, jawY);
      g.lineBetween(wheelX, jawY - 6, wheelX, jawY + 14);
      g.lineBetween(wheelX + wheelRPx, jawY - 6, wheelX + wheelRPx, jawY + 14);
      this.drawLabel(wheelX + wheelRPx * 0.5, jawY - 14, `r = ${curR} ${stage.unit}`, '#ffb84d', 15);
    }

    // Live formula readout on upper-right of chalkboard
    const formulaX = this.boardX + this.boardW * 0.68;
    const formulaY = this.boardY + this.boardH * 0.2;
    this.drawLabel(formulaX, formulaY, `C = π × d = 3.14 × ${curD}`, '#ffd97d', 15);
    this.drawLabel(
      formulaX,
      formulaY + 24,
      `1 full turn = ${curC} ${stage.unit}`,
      Math.abs(curR - stage.targetR) < 0.01 ? '#7be89e' : '#f8eed8',
      14
    );

    if (this.phase === 'roll' && this.rollProgress < 0.15) {
      this.drawLabel(
        wheelX + wheelRPx + 85,
        wheelY,
        'Drag right →',
        '#ffd97d',
        14
      );
    }
  }

  private renderWedgeSlicerStage(g: Phaser.GameObjects.Graphics, stage: StageConfig): void {
    const cx = this.boardX + this.boardW * 0.5;
    const cy = this.boardY + this.boardH * 0.52;
    const rPx = Math.min(this.boardH * 0.34, this.boardW * 0.2, 125);
    const n = this.wedgeCount;
    const dTheta = (Math.PI * 2) / n;
    const t = this.unfoldT;

    // Target rectangle dimensions when unfolded
    const chordW = 2 * rPx * Math.sin(dTheta / 2);
    const halfN = n / 2;
    const totalRectW = halfN * chordW;
    const startX = cx - totalRectW / 2;
    const rectCenterY = cy;

    for (let i = 0; i < n; i++) {
      const isTop = i % 2 === 0;
      const circleStartAngle = -Math.PI / 2 + i * dTheta;
      const circleMidAngle = circleStartAngle + dTheta / 2;

      // Target position & orientation in unfolded parallelogram/rectangle
      const pairIdx = Math.floor(i / 2);
      const targetTipX = isTop
        ? startX + (pairIdx + 0.5) * chordW
        : startX + (pairIdx + 1.0) * chordW;
      const targetTipY = isTop ? rectCenterY - rPx * 0.5 : rectCenterY + rPx * 0.5;
      const targetMidAngle = isTop ? Math.PI / 2 : -Math.PI / 2;

      // Interpolate tip and angle
      const tipX = Phaser.Math.Linear(cx, targetTipX, t);
      const tipY = Phaser.Math.Linear(cy, targetTipY, t);
      const angDiff = Phaser.Math.Angle.Wrap(targetMidAngle - circleMidAngle);
      const curMidAngle = circleMidAngle + angDiff * t;
      const a0 = curMidAngle - dTheta / 2;
      const a1 = curMidAngle + dTheta / 2;

      // Draw wedge polygon
      const fillCol = isTop ? 0x389ea8 : 0xd9a13b;
      g.fillStyle(fillCol, 0.88);
      g.beginPath();
      g.moveTo(tipX, tipY);
      const arcSteps = 6;
      for (let s = 0; s <= arcSteps; s++) {
        const a = a0 + (a1 - a0) * (s / arcSteps);
        g.lineTo(tipX + Math.cos(a) * rPx, tipY + Math.sin(a) * rPx);
      }
      g.closePath();
      g.fillPath();

      g.lineStyle(2, 0xf8eed8, 0.8);
      g.strokePath();
    }

    // Chalk labels
    if (t < 0.4) {
      // Circle radius annotation
      g.lineStyle(3, 0xffb84d, 0.95);
      g.lineBetween(cx, cy, cx + rPx, cy);
      g.fillStyle(0xfff0c2, 1);
      g.fillCircle(cx, cy, 4);
      this.drawLabel(cx + rPx * 0.5, cy - 16, `r = ${stage.targetR} m`, '#ffb84d', 15);
      this.drawLabel(
        cx,
        cy + rPx + 24,
        `Sectors: ${n} wedges`,
        '#6fe3d4',
        14
      );
    } else {
      // Unfolded rectangle dimensions (base ≈ πr, height = r)
      const topY = rectCenterY - rPx * 0.5;
      const botY = rectCenterY + rPx * 0.5;
      const rightX = startX + totalRectW + chordW * 0.5;

      // Base bracket (bottom)
      g.lineStyle(3, 0x6fe3d4, 0.95);
      g.lineBetween(startX, botY + 18, rightX, botY + 18);
      g.lineBetween(startX, botY + 10, startX, botY + 24);
      g.lineBetween(rightX, botY + 10, rightX, botY + 24);
      this.drawLabel(
        (startX + rightX) * 0.5,
        botY + 38,
        `base ≈ πr = 3.14 × ${stage.targetR} = ${(PI_APPROX * stage.targetR).toFixed(2)} m`,
        '#6fe3d4',
        14
      );

      // Height bracket (left)
      g.lineStyle(3, 0xffb84d, 0.95);
      g.lineBetween(startX - 18, topY, startX - 18, botY);
      g.lineBetween(startX - 24, topY, startX - 10, topY);
      g.lineBetween(startX - 24, botY, startX - 10, botY);
      this.drawLabel(startX - 60, rectCenterY, `h = r\n= ${stage.targetR} m`, '#ffb84d', 14);

      this.drawLabel(
        cx,
        topY - 26,
        `Area = base × height = (πr) × r = πr²`,
        '#ffd97d',
        15
      );
    }
  }

  private renderSemicircleStage(g: Phaser.GameObjects.Graphics, stage: StageConfig): void {
    const cx = this.boardX + this.boardW * 0.5;
    const cy = this.boardY + this.boardH * 0.56;
    const curR = this.getCurrentRadius();
    const curD = curR * 2;
    const pxPerUnit = Math.min(this.boardH * 0.32, 110) / stage.targetR;
    const rPx = Phaser.Math.Clamp(curR * pxPerUnit, 35, this.boardH * 0.42);

    const cut = this.semiCutT;

    // Top semicircle (courtyard flowerbed)
    g.fillStyle(0x2e8f7e, 0.82);
    g.beginPath();
    g.arc(cx, cy, rPx, Math.PI, 0, false);
    g.closePath();
    g.fillPath();

    // Highlight curved arc in gold
    g.lineStyle(5, 0xffd97d, 0.95);
    g.beginPath();
    g.arc(cx, cy, rPx, Math.PI, 0, false);
    g.strokePath();

    // Bottom half slides away & fades when cut
    if (cut < 0.98) {
      const dropY = cy + cut * 95;
      const alpha = 1 - cut;
      g.fillStyle(0x2e8f7e, 0.42 * alpha);
      g.beginPath();
      g.arc(cx, dropY, rPx, 0, Math.PI, false);
      g.closePath();
      g.fillPath();
      g.lineStyle(2, 0xf8eed8, 0.45 * alpha);
      g.strokePath();
    }

    // Straight diameter edge (highlighted in bright teal!)
    g.lineStyle(5, 0x6fe3d4, 0.95);
    g.lineBetween(cx - rPx, cy, cx + rPx, cy);

    // Radius chalk line upward
    g.lineStyle(3, 0xffb84d, 0.9);
    g.lineBetween(cx, cy, cx, cy - rPx);
    g.fillStyle(0xfff0c2, 1);
    g.fillCircle(cx, cy, 4);

    if (this.errorFlashTimer > 0) {
      g.lineStyle(5, 0xff6b5a, Math.min(1, this.errorFlashTimer));
      g.strokeCircle(cx, cy, rPx + 6);
    }

    // Labels
    this.drawLabel(cx + 34, cy - rPx * 0.5, `r = ${curR} m`, '#ffb84d', 14);
    this.drawLabel(cx, cy + 22, `Straight Edge: d = ${curD} m`, '#6fe3d4', 15);

    if (cut > 0.5) {
      const halfArc = (0.5 * PI_APPROX * curD).toFixed(1);
      this.drawLabel(cx, cy - rPx - 20, `Curved Arc = ½πd = ${halfArc} m`, '#ffd97d', 15);
    } else if (this.phase === 'slice') {
      this.drawLabel(cx, cy - rPx - 22, 'Tap here or Cut Semicircle!', '#7be89e', 15);
    } else {
      this.drawLabel(
        cx,
        cy - rPx - 22,
        `Target: d = ${stage.targetD} m (r = ${stage.targetR} m)`,
        '#f8eed8',
        14
      );
    }
  }

  private renderCompositeStage(g: Phaser.GameObjects.Graphics, stage: StageConfig): void {
    const rectWUnits = stage.rectW ?? 8;
    const rectHUnits = stage.rectH ?? 6;
    const cx = this.boardX + this.boardW * 0.46;
    const cy = this.boardY + this.boardH * 0.58;

    const unitPx = Math.min(this.boardW * 0.34 / rectWUnits, this.boardH * 0.36 / rectHUnits, 28);
    const rw = rectWUnits * unitPx;
    const rh = rectHUnits * unitPx;
    const rx = cx - rw / 2;
    const ry = cy - rh / 2;

    // Stone courtyard rectangle (8m x 6m)
    g.fillStyle(0x3a4d5c, 0.88);
    g.fillRect(rx, ry, rw, rh);
    g.lineStyle(3, 0xf8eed8, 0.9);
    g.strokeRect(rx, ry, rw, rh);

    // Subtle stone joints
    g.lineStyle(1, 0xf8eed8, 0.22);
    g.lineBetween(rx + rw * 0.5, ry, rx + rw * 0.5, ry + rh);
    g.lineBetween(rx, ry + rh * 0.5, rx + rw, ry + rh * 0.5);

    // Semicircle arch attaches to the RIGHT vertical edge (length = 6 m, so d = 6 m, r = 3 m)
    const curR = this.getCurrentRadius();
    const archRPx = curR * unitPx;
    const snapGap = (1 - this.archSnapT) * 78;
    const archCenterX = rx + rw + snapGap;
    const archCenterY = ry + rh / 2;

    // Semicircle arch facing right
    g.fillStyle(0x2e8f7e, 0.84);
    g.beginPath();
    g.arc(archCenterX, archCenterY, archRPx, -Math.PI / 2, Math.PI / 2, false);
    g.closePath();
    g.fillPath();

    g.lineStyle(4, 0xffd97d, 0.95);
    g.strokePath();

    // Radius line on arch
    g.lineStyle(3, 0xffb84d, 0.95);
    g.lineBetween(archCenterX, archCenterY, archCenterX + archRPx, archCenterY);
    g.fillStyle(0xfff0c2, 1);
    g.fillCircle(archCenterX, archCenterY, 4);

    // Dashed diameter join line
    g.lineStyle(3, 0x6fe3d4, 0.9);
    g.lineBetween(archCenterX, archCenterY - archRPx, archCenterX, archCenterY + archRPx);

    if (this.errorFlashTimer > 0) {
      g.lineStyle(5, 0xff6b5a, Math.min(1, this.errorFlashTimer));
      g.strokeCircle(archCenterX, archCenterY, archRPx + 6);
    }

    // Labels
    this.drawLabel(rx + rw * 0.5, ry + rh + 20, `${rectWUnits} m`, '#f8eed8', 15);
    this.drawLabel(rx - 28, ry + rh * 0.5, `${rectHUnits} m`, '#6fe3d4', 15);
    this.drawLabel(rx + rw * 0.5, ry + rh * 0.5, `Rect\n${rectWUnits}×${rectHUnits} = 48 m²`, '#f8eed8', 13);
    this.drawLabel(
      archCenterX + archRPx * 0.55,
      archCenterY - 18,
      `r = ${curR} m`,
      '#ffb84d',
      14
    );
    this.drawLabel(
      archCenterX + archRPx * 0.5,
      archCenterY + archRPx + 20,
      `d = ${curR * 2} m`,
      '#6fe3d4',
      14
    );
  }

  private renderDualGearStage(g: Phaser.GameObjects.Graphics, stage: StageConfig): void {
    const cy = this.boardY + this.boardH * 0.54;
    const x1 = this.boardX + this.boardW * 0.28;
    const x2 = this.boardX + this.boardW * 0.72;

    const unitPx = Math.min(this.boardH * 0.34, 115) / (stage.targetR2 ?? 8);
    const r1Px = Phaser.Math.Clamp(this.wheel1R * unitPx, 28, this.boardH * 0.36);
    const r2Px = Phaser.Math.Clamp(this.wheel2R * unitPx, 28, this.boardH * 0.42);

    // Draw taut steampunk drive belt tangent lines between Wheel A and Wheel B
    g.lineStyle(6, 0x8b5a2b, 0.95);
    g.lineBetween(x1, cy - r1Px, x2, cy - r2Px);
    g.lineBetween(x1, cy + r1Px, x2, cy + r2Px);
    g.lineStyle(2, 0xffd97d, 0.75);
    g.lineBetween(x1, cy - r1Px, x2, cy - r2Px);
    g.lineBetween(x1, cy + r1Px, x2, cy + r2Px);

    // Rotation angles during crank (Wheel A = 2 turns, Wheel B = 1 turn)
    const turnsA = this.crankProgress * 2;
    const turnsB = this.crankProgress * 1;

    this.wheelSprite1
      .setVisible(true)
      .setPosition(x1, cy)
      .setScale((r1Px * 2) / WHEEL_OPAQUE_DIAMETER)
      .setRotation(turnsA * Math.PI * 2);

    this.wheelSprite2
      .setVisible(true)
      .setPosition(x2, cy)
      .setScale((r2Px * 2) / WHEEL_OPAQUE_DIAMETER)
      .setRotation(turnsB * Math.PI * 2);

    // Selection highlight ring
    if (this.phase === 'calibrate') {
      const selX = this.activeWheel === 1 ? x1 : x2;
      const selR = this.activeWheel === 1 ? r1Px : r2Px;
      g.lineStyle(4, 0xffd97d, 0.9);
      g.strokeCircle(selX, cy, selR + 8);
    }

    if (this.errorFlashTimer > 0) {
      g.lineStyle(5, 0xff6b5a, Math.min(1, this.errorFlashTimer));
      g.strokeCircle(x1, cy, r1Px + 6);
      g.strokeCircle(x2, cy, r2Px + 6);
    }

    // Radius chalk overlays on both wheels
    g.lineStyle(3, 0xffb84d, 0.95);
    g.lineBetween(x1, cy, x1 + r1Px, cy);
    g.lineBetween(x2, cy, x2 + r2Px, cy);

    const c1 = (2 * PI_APPROX * this.wheel1R).toFixed(2);
    const c2 = (2 * PI_APPROX * this.wheel2R).toFixed(2);

    this.drawLabel(x1, cy - r1Px - 24, `Wheel A (Brass)`, '#ffd97d', 14);
    this.drawLabel(x1, cy + r1Px + 22, `r₁=${this.wheel1R}  d₁=${this.wheel1R * 2}  C₁=${c1}`, '#f8eed8', 13);

    this.drawLabel(x2, cy - r2Px - 24, `Wheel B (Copper)`, '#ffb88c', 14);
    this.drawLabel(x2, cy + r2Px + 22, `r₂=${this.wheel2R}  d₂=${this.wheel2R * 2}  C₂=${c2}`, '#f8eed8', 13);

    // Gear ratio badge in middle
    const ratio = (this.wheel2R / Math.max(0.5, this.wheel1R)).toFixed(2);
    const midX = (x1 + x2) * 0.5;
    this.drawLabel(
      midX,
      this.boardY + 26,
      this.phase === 'crank' || this.phase === 'complete'
        ? `Turns — A: ${turnsA.toFixed(1)}×  |  B: ${turnsB.toFixed(1)}×`
        : `Gear Ratio C₂:C₁ = ${ratio} : 1  (Target 2.00 : 1)`,
      Math.abs(Number(ratio) - 2) < 0.01 ? '#7be89e' : '#6fe3d4',
      14
    );
  }

  private renderParticles(): void {
    const fx = this.fxGfx;
    fx.clear();
    for (const p of this.particles) {
      const ratio = 1 - p.life / p.maxLife;
      const a = Math.max(0, p.alpha * ratio);
      fx.fillStyle(p.color, a);
      fx.fillCircle(p.x, p.y, p.size * (p.kind === 'water' ? 0.5 + ratio * 0.6 : 1));
    }
  }
}
