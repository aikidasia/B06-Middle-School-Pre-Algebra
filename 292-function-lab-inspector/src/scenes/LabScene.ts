import Phaser from 'phaser';
import { LabAudio } from '../audio';
import { getGraphIntersections, PuzzleGenerator } from '../puzzleGenerator';
import {
  ControllerUnit,
  GameScreen,
  GameStateSnapshot,
  Point2D,
  ShiftSummary,
} from '../types';

export interface LabSceneCallbacks {
  audio: LabAudio;
  getHighScore: () => number;
  onScoreUpdate: (score: number, streak: number) => void;
  onGameOver: (summary: ShiftSummary) => void;
  onReady: () => void;
}

interface LayoutMetrics {
  w: number;
  h: number;
  compact: boolean;
  topHudH: number;
  bottomBarH: number;
  conveyorY: number;
  chassisX: number;
  chassisY: number;
  chassisScale: number;
  screenRect: { x: number; y: number; w: number; h: number };
  railY: number;
  inspectorX: number;
  inspectorY: number;
  inspectorScale: number;
  btnPassRect: { x: number; y: number; w: number; h: number };
  btnRejectRect: { x: number; y: number; w: number; h: number };
  muteBtnRect: { x: number; y: number; w: number; h: number };
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

const TIER_NAMES = [
  'Standard Bench',
  'Calibrated Optics',
  'Hyper-Precision Grid',
  'Master QA Lab',
] as const;

export class LabScene extends Phaser.Scene {
  private callbacks!: LabSceneCallbacks;
  private generator = new PuzzleGenerator();

  private screen: GameScreen = 'title';
  private score = 0;
  private lives = 3;
  private streak = 0;
  private bestStreak = 0;
  private certifiedCount = 0;
  private totalInspected = 0;
  private tier = 0;
  private isPaused = false;

  // Current unit & conveyor animation state
  private currentUnit: ControllerUnit | null = null;
  private unitPhase: 'entering' | 'active' | 'resolved' = 'entering';
  private unitSlideOffset = 0; // pixels offset from bay center
  private unitTimer = 0;
  private resolveTimer = 0;
  private lastResultCorrect = true;
  private lastStampedAsFunction = true;
  private showConflictHighlight = false;

  // Scanner state
  private scannerX = -3.2; // grid x in [-5, 5]
  private scannerHits: Point2D[] = [];
  private pointerActiveOnScreen = false;
  private hoveredNodeIdx = -1;
  private hoveredRowIdx = -1;

  // Glitch & visual juice state
  private elapsedSec = 0;
  private conveyorScroll = 0;
  private glitchPhaseTimer = 0;
  private isGlitchingNow = false;
  private glitchSoundPlayedForCycle = false;
  private alarmFlashAlpha = 0;
  private stampAnimProgress = 0;
  private calloutText = '';
  private calloutIsError = false;
  private calloutTimer = 0;
  private tierBannerText = '';
  private tierBannerTimer = 0;
  private sparks: SparkParticle[] = [];
  private scorePopups: { x: number; y: number; vy: number; text: string; color: string; life: number }[] = [];

  // Input keys
  private cursors?: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private key1?: Phaser.Input.Keyboard.Key;
  private key2?: Phaser.Input.Keyboard.Key;
  private keyF?: Phaser.Input.Keyboard.Key;
  private keyN?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;
  private keyM?: Phaser.Input.Keyboard.Key;
  private prevGamepadButtons = { pass: false, reject: false };
  private isCoarsePointer = false;

  // Phaser Display Objects
  private layout!: LayoutMetrics;
  private bgImage!: Phaser.GameObjects.Image;
  private bgVignette!: Phaser.GameObjects.Graphics;
  private workbenchGfx!: Phaser.GameObjects.Graphics;
  private inspectorSprite!: Phaser.GameObjects.Image;
  private chassisSprite!: Phaser.GameObjects.Image;
  private unitGfx!: Phaser.GameObjects.Graphics;
  private laserGfx!: Phaser.GameObjects.Graphics;
  private emitterSprite!: Phaser.GameObjects.Image;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;

  // Dynamic text pools
  private unitTexts: Phaser.GameObjects.Text[] = [];
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudBestText!: Phaser.GameObjects.Text;
  private hudStreakText!: Phaser.GameObjects.Text;
  private hudTierText!: Phaser.GameObjects.Text;
  private hudMuteText!: Phaser.GameObjects.Text;
  private unitHeaderText!: Phaser.GameObjects.Text;
  private unitSubText!: Phaser.GameObjects.Text;
  private scannerReadoutText!: Phaser.GameObjects.Text;
  private stampText!: Phaser.GameObjects.Text;
  private calloutBannerText!: Phaser.GameObjects.Text;
  private tierUpText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private passBtnLabel!: Phaser.GameObjects.Text;
  private passBtnKey!: Phaser.GameObjects.Text;
  private rejectBtnLabel!: Phaser.GameObjects.Text;
  private rejectBtnKey!: Phaser.GameObjects.Text;
  private popupTexts: Phaser.GameObjects.Text[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private btnPassHovered = false;
  private btnRejectHovered = false;

  constructor() {
    super({ key: 'LabScene' });
  }

  public configure(callbacks: LabSceneCallbacks): void {
    this.callbacks = callbacks;
  }

  public preload(): void {
    this.load.image('lab_bg', 'assets/backgrounds/lab_bg.png');
    this.load.image('inspector_bot', 'assets/sprites/inspector_bot.png');
    this.load.image('controller_chassis', 'assets/sprites/controller_chassis.png');
    this.load.image('scanner_emitter', 'assets/sprites/scanner_emitter.png');
  }

  public create(): void {
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    this.resetRunState();
    this.screen = 'title';

    // Background
    this.bgImage = this.add.image(0, 0, 'lab_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.bgVignette = this.add.graphics().setDepth(1);
    this.workbenchGfx = this.add.graphics().setDepth(2);

    // Inspector character
    this.inspectorSprite = this.add
      .image(0, 0, 'inspector_bot')
      .setOrigin(0.5, 1)
      .setDepth(4);

    // Controller chassis & dynamic display
    this.chassisSprite = this.add
      .image(0, 0, 'controller_chassis')
      .setOrigin(0.5, 0.5)
      .setDepth(5);
    this.unitGfx = this.add.graphics().setDepth(6);

    // Unit screen header texts
    this.unitHeaderText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#67e8f9',
        fontStyle: 'bold',
      })
      .setDepth(7);
    this.unitSubText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#94a3b8',
      })
      .setOrigin(1, 0)
      .setDepth(7);

    // Scanner beam & emitter carriage
    this.laserGfx = this.add.graphics().setDepth(10);
    this.emitterSprite = this.add
      .image(0, 0, 'scanner_emitter')
      .setOrigin(0.5, 0.15)
      .setDepth(11);
    this.scannerReadoutText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#e0f2fe',
        backgroundColor: '#071526',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(12)
      .setVisible(false);

    // Stamp & feedback overlays
    this.overlayGfx = this.add.graphics().setDepth(15);
    this.stampText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#34d399',
        align: 'center',
        stroke: '#04111d',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(16)
      .setVisible(false);

    this.calloutBannerText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fef2f2',
        align: 'center',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(17)
      .setVisible(false);

    this.tierUpText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#fbbf24',
        stroke: '#050d1a',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(17)
      .setVisible(false);

    // HUD & Bottom Action Console
    this.hudGfx = this.add.graphics().setDepth(20);
    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f0fdff',
      })
      .setOrigin(0, 0.5)
      .setDepth(21);

    this.hudBestText = this.add
      .text(0, 0, 'BEST 0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#7dd3fc',
      })
      .setOrigin(0, 0.5)
      .setDepth(21);

    this.hudStreakText = this.add
      .text(0, 0, 'STREAK 0 · x1', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#34d399',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.hudTierText = this.add
      .text(0, 0, 'LVL 1 · STANDARD BENCH', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fbbf24',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.hudMuteText = this.add
      .text(0, 0, 'SFX ON', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#67e8f9',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.hintText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#93c5fd',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.passBtnLabel = this.add
      .text(0, 0, '✓ FUNCTION', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#ecfdf5',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);
    this.passBtnKey = this.add
      .text(0, 0, '[1 / F]', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#6ee7b7',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    this.rejectBtnLabel = this.add
      .text(0, 0, '✕ NON-FUNCTION', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '19px',
        fontStyle: 'bold',
        color: '#fff1f2',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);
    this.rejectBtnKey = this.add
      .text(0, 0, '[2 / N / SPACE]', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#fda4af',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    // Pre-allocate small popup text pool
    this.popupTexts = [];
    for (let i = 0; i < 4; i++) {
      this.popupTexts.push(
        this.add
          .text(0, 0, '', {
            fontFamily: 'SpaceMono, monospace',
            fontSize: '20px',
            fontStyle: 'bold',
            color: '#34d399',
            stroke: '#04111d',
            strokeThickness: 5,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(22)
          .setVisible(false)
      );
    }

    this.setupInputs();
    this.layoutScene(this.scale.width, this.scale.height);

    // Load an idle demo unit behind the title screen
    this.currentUnit = this.generator.nextUnit(0);
    this.unitPhase = 'active';
    this.unitSlideOffset = 0;
    this.rebuildUnitTextLabels();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.clearUnitTextLabels();
    });

    this.callbacks?.onReady();
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.key1 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE);
      this.key2 = kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO);
      this.keyF = kb.addKey(Phaser.Input.Keyboard.KeyCodes.F);
      this.keyN = kb.addKey(Phaser.Input.Keyboard.KeyCodes.N);
      this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keyM = kb.addKey(Phaser.Input.Keyboard.KeyCodes.M);

      kb.on('keydown', (evt: KeyboardEvent) => {
        if (evt.repeat) return;
        if (evt.code === 'KeyM') {
          this.callbacks?.audio.toggleMute();
          return;
        }
        if (this.screen !== 'playing' || this.isPaused) return;
        if (evt.code === 'Digit1' || evt.code === 'KeyF') {
          this.stampUnit(true);
        } else if (evt.code === 'Digit2' || evt.code === 'KeyN' || evt.code === 'Space') {
          this.stampUnit(false);
        }
      });
    }

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.wasTouch) {
        this.isCoarsePointer = true;
      }
      this.callbacks?.audio.unlockAndStartBgm();

      if (this.hitRect(pointer.x, pointer.y, this.layout.muteBtnRect)) {
        this.callbacks?.audio.toggleMute();
        return;
      }

      if (this.screen !== 'playing' || this.isPaused) return;

      if (this.hitRect(pointer.x, pointer.y, this.layout.btnPassRect)) {
        this.stampUnit(true);
        return;
      }
      if (this.hitRect(pointer.x, pointer.y, this.layout.btnRejectRect)) {
        this.stampUnit(false);
        return;
      }

      // Check screen interaction (scanner sweep or node/row highlight)
      const sr = this.getActiveScreenRect();
      if (this.hitRect(pointer.x, pointer.y, sr)) {
        this.pointerActiveOnScreen = true;
        this.handleScreenPointer(pointer.x, pointer.y);
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.btnPassHovered = this.hitRect(pointer.x, pointer.y, this.layout.btnPassRect);
      this.btnRejectHovered = this.hitRect(pointer.x, pointer.y, this.layout.btnRejectRect);

      if (this.screen !== 'playing' || this.isPaused) return;
      const sr = this.getActiveScreenRect();
      const inside = this.hitRect(pointer.x, pointer.y, sr);
      if (inside || (this.pointerActiveOnScreen && pointer.isDown)) {
        this.handleScreenPointer(pointer.x, pointer.y);
      } else {
        this.hoveredNodeIdx = -1;
        this.hoveredRowIdx = -1;
      }
    });

    this.input.on('pointerup', () => {
      this.pointerActiveOnScreen = false;
    });
  }

  private handleScreenPointer(px: number, py: number): void {
    if (!this.currentUnit) return;
    const sr = this.getActiveScreenRect();
    const plotPadX = Math.max(24, sr.w * 0.085);
    const plotLeft = sr.x + plotPadX;
    const plotW = sr.w - plotPadX * 2;

    if (this.currentUnit.mode === 'graph') {
      const norm = Phaser.Math.Clamp((px - plotLeft) / Math.max(1, plotW), 0, 1);
      const nextX = -5 + norm * 10;
      if (Math.abs(nextX - this.scannerX) > 0.04) {
        this.scannerX = nextX;
        this.updateScannerIntersections(true);
      }
    } else if (this.currentUnit.mode === 'mapping' && this.currentUnit.mapping) {
      const count = this.currentUnit.mapping.inputs.length;
      const contentTop = sr.y + sr.h * 0.24;
      const contentH = sr.h * 0.68;
      let best = -1;
      let bestDist = 42;
      for (let i = 0; i < count; i++) {
        const ny = contentTop + ((i + 0.5) / count) * contentH;
        const d = Math.abs(py - ny);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      }
      this.hoveredNodeIdx = best;
    } else if (this.currentUnit.mode === 'table' && this.currentUnit.table) {
      const count = this.currentUnit.table.rows.length;
      const contentTop = sr.y + sr.h * 0.29;
      const contentH = sr.h * 0.64;
      const idx = Math.floor(((py - contentTop) / Math.max(1, contentH)) * count);
      this.hoveredRowIdx = idx >= 0 && idx < count ? idx : -1;
    }
  }

  private hitRect(px: number, py: number, r: { x: number; y: number; w: number; h: number }): boolean {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  private resetRunState(): void {
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.bestStreak = 0;
    this.certifiedCount = 0;
    this.totalInspected = 0;
    this.tier = 0;
    this.isPaused = false;
    this.scannerX = -3.4;
    this.scannerHits = [];
    this.hoveredNodeIdx = -1;
    this.hoveredRowIdx = -1;
    this.calloutTimer = 0;
    this.tierBannerTimer = 0;
    this.alarmFlashAlpha = 0;
    this.sparks = [];
    this.scorePopups = [];
    this.generator.reset();
  }

  public startNewShift(): void {
    this.callbacks?.audio.unlockAndStartBgm();
    this.resetRunState();
    this.screen = 'playing';
    this.stampText.setVisible(false);
    this.calloutBannerText.setVisible(false);
    this.tierUpText.setVisible(false);
    this.spawnNextUnit();
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public setScannerX(gridX: number): void {
    this.scannerX = Phaser.Math.Clamp(gridX, -5, 5);
    this.updateScannerIntersections(false);
  }

  public getMultiplier(): number {
    if (this.streak >= 10) return 4;
    if (this.streak >= 6) return 3;
    if (this.streak >= 3) return 2;
    return 1;
  }

  private computeTier(streak: number): number {
    if (streak >= 10) return 3;
    if (streak >= 6) return 2;
    if (streak >= 3) return 1;
    return 0;
  }

  private spawnNextUnit(): void {
    this.currentUnit = this.generator.nextUnit(this.streak);
    this.unitPhase = 'entering';
    this.unitSlideOffset = Math.max(this.layout.w * 0.62, 420);
    this.unitTimer = this.currentUnit.timeLimit;
    this.resolveTimer = 0;
    this.showConflictHighlight = false;
    this.stampAnimProgress = 0;
    this.stampText.setVisible(false);
    this.scannerX = -3.6;
    this.hoveredNodeIdx = -1;
    this.hoveredRowIdx = -1;
    this.glitchPhaseTimer = 0;
    this.isGlitchingNow = this.currentUnit.glitchy;
    this.glitchSoundPlayedForCycle = false;

    this.rebuildUnitTextLabels();
    this.updateScannerIntersections(false);
    this.callbacks?.audio.playConveyor();
  }

  public stampUnit(choiceIsFunction: boolean): void {
    if (this.screen !== 'playing' || this.isPaused || !this.currentUnit) return;
    if (this.unitPhase === 'resolved') return;

    // Allow stamping even during the last bit of entering so controls feel ultra-snappy
    this.unitSlideOffset = 0;
    this.unitPhase = 'resolved';
    this.lastStampedAsFunction = choiceIsFunction;
    this.stampAnimProgress = 0.01;
    this.totalInspected++;

    const correct = choiceIsFunction === this.currentUnit.isFunction;
    this.lastResultCorrect = correct;

    this.callbacks?.audio.playStamp(choiceIsFunction);

    const sr = this.getActiveScreenRect();
    const cx = sr.x + sr.w * 0.5;
    const cy = sr.y + sr.h * 0.52;

    if (correct) {
      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      this.certifiedCount++;
      const mult = this.getMultiplier();
      const speedBonus = Math.round(Math.max(0, this.unitTimer) * 5);
      const pts = (100 + speedBonus) * mult;
      this.score += pts;

      const prevTier = this.tier;
      this.tier = this.computeTier(this.streak);
      if (this.tier > prevTier) {
        this.tierBannerText = `WORKBENCH UPGRADED: ${TIER_NAMES[this.tier].toUpperCase()}!`;
        this.tierBannerTimer = 2.6;
        this.callbacks?.audio.playUpgrade();
      } else {
        this.callbacks?.audio.playPass(this.streak);
      }

      this.callbacks?.onScoreUpdate(this.score, this.streak);
      this.resolveTimer = 0.85;
      this.spawnSparks(cx, cy, choiceIsFunction ? 0x34d399 : 0x38bdf8, 16);
      this.spawnScorePopup(cx, cy - 26, `+${pts}${mult > 1 ? ` (x${mult})` : ''}`, '#34d399');
      if (navigator.vibrate) navigator.vibrate(14);
    } else {
      this.handleMistake(this.currentUnit.reason);
    }
  }

  private handleMistake(reasonText: string): void {
    this.lives = Math.max(0, this.lives - 1);
    this.streak = 0;
    this.tier = 0;
    this.showConflictHighlight = true;
    this.alarmFlashAlpha = 0.55;
    this.calloutText = reasonText;
    this.calloutIsError = true;
    this.calloutTimer = 3.2;
    this.resolveTimer = 1.95;

    // If graph non-function, snap laser directly to conflictX so player sees the exact 2 hits!
    if (this.currentUnit?.mode === 'graph' && this.currentUnit.graph?.conflictX !== undefined) {
      this.scannerX = this.currentUnit.graph.conflictX;
      this.updateScannerIntersections(false);
    }

    this.callbacks?.audio.playAlarm();
    this.cameras.main.shake(220, 0.008);
    if (navigator.vibrate) navigator.vibrate([30, 40, 30]);

    const sr = this.getActiveScreenRect();
    this.spawnSparks(sr.x + sr.w * 0.5, sr.y + sr.h * 0.5, 0xf43f5e, 24);
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 220;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        color,
        size: 2.5 + Math.random() * 3,
      });
    }
  }

  private spawnScorePopup(x: number, y: number, text: string, color: string): void {
    this.scorePopups.push({ x, y, vy: -52, text, color, life: 1.0 });
  }

  private updateScannerIntersections(playAudio: boolean): void {
    if (!this.currentUnit || this.currentUnit.mode !== 'graph' || !this.currentUnit.graph) {
      this.scannerHits = [];
      return;
    }
    const prevCount = this.scannerHits.length;
    this.scannerHits = getGraphIntersections(this.currentUnit.graph, this.scannerX);
    if (playAudio) {
      const isAlert = this.scannerHits.length >= 2;
      if (isAlert && prevCount < 2) {
        this.callbacks?.audio.playScannerMove(true);
      } else {
        this.callbacks?.audio.playScannerMove(false);
      }
    }
  }

  private clearUnitTextLabels(): void {
    for (const t of this.unitTexts) {
      t.destroy();
    }
    this.unitTexts = [];
  }

  private rebuildUnitTextLabels(): void {
    this.clearUnitTextLabels();
    if (!this.currentUnit) return;

    const compact = this.layout?.compact ?? false;
    const labelFont = compact ? '12px' : '15px';
    const smallFont = compact ? '10px' : '12px';

    if (this.currentUnit.mode === 'mapping' && this.currentUnit.mapping) {
      // Header labels + node value labels
      this.unitTexts.push(
        this.add.text(0, 0, 'DOMAIN (x)', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: smallFont,
          fontStyle: 'bold',
          color: '#67e8f9',
        }).setOrigin(0.5, 0.5).setDepth(8),
        this.add.text(0, 0, 'RANGE (y)', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: smallFont,
          fontStyle: 'bold',
          color: '#34d399',
        }).setOrigin(0.5, 0.5).setDepth(8)
      );
      for (const val of this.currentUnit.mapping.inputs) {
        this.unitTexts.push(
          this.add.text(0, 0, String(val), {
            fontFamily: 'SpaceMono, monospace',
            fontSize: labelFont,
            fontStyle: 'bold',
            color: '#f0fdff',
          }).setOrigin(0.5, 0.5).setDepth(9)
        );
      }
      for (const val of this.currentUnit.mapping.outputs) {
        this.unitTexts.push(
          this.add.text(0, 0, String(val), {
            fontFamily: 'SpaceMono, monospace',
            fontSize: labelFont,
            fontStyle: 'bold',
            color: '#f0fdff',
          }).setOrigin(0.5, 0.5).setDepth(9)
        );
      }
    } else if (this.currentUnit.mode === 'table' && this.currentUnit.table) {
      this.unitTexts.push(
        this.add.text(0, 0, 'INPUT (x)', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: smallFont,
          fontStyle: 'bold',
          color: '#67e8f9',
        }).setOrigin(0.5, 0.5).setDepth(8),
        this.add.text(0, 0, 'OUTPUT (y)', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: smallFont,
          fontStyle: 'bold',
          color: '#34d399',
        }).setOrigin(0.5, 0.5).setDepth(8)
      );
      for (const row of this.currentUnit.table.rows) {
        this.unitTexts.push(
          this.add.text(0, 0, String(row.x), {
            fontFamily: 'SpaceMono, monospace',
            fontSize: labelFont,
            fontStyle: 'bold',
            color: '#e0f2fe',
          }).setOrigin(0.5, 0.5).setDepth(9),
          this.add.text(0, 0, String(row.y), {
            fontFamily: 'SpaceMono, monospace',
            fontSize: labelFont,
            fontStyle: 'bold',
            color: '#e0f2fe',
          }).setOrigin(0.5, 0.5).setDepth(9)
        );
      }
    } else if (this.currentUnit.mode === 'graph') {
      // Axis labels x and y
      this.unitTexts.push(
        this.add.text(0, 0, 'x', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: smallFont,
          fontStyle: 'bold',
          color: '#7dd3fc',
        }).setOrigin(1, 0.5).setDepth(8),
        this.add.text(0, 0, 'y', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: smallFont,
          fontStyle: 'bold',
          color: '#7dd3fc',
        }).setOrigin(0.5, 0).setDepth(8)
      );
    }
  }

  private layoutScene(w: number, h: number): void {
    const compact = h < 480 || w < 640;
    const topHudH = compact ? 44 : 56;
    const bottomBarH = compact ? 62 : 82;
    const midTop = topHudH + (compact ? 10 : 18);
    const midBottom = h - bottomBarH - (compact ? 6 : 12);
    const midH = Math.max(160, midBottom - midTop);

    const conveyorY = midBottom - (compact ? 16 : 24);
    const railSpace = compact ? 28 : 46;
    const availChassisH = Math.max(120, conveyorY - (midTop + railSpace));

    // controller_chassis.png is 512x512; opaque body height is 345px (y0=162..507), width 463px
    const maxScaleByH = availChassisH / 352;
    const maxScaleByW = (w * (w > 860 ? 0.62 : 0.78)) / 480;
    const chassisScale = Phaser.Math.Clamp(Math.min(maxScaleByH, maxScaleByW), 0.52, 1.48);

    const hasInspectorRoom = w >= 660;
    const chassisX = hasInspectorRoom ? w * 0.56 : w * 0.5;
    // Bottom of chassis sits at chassisY + (507 - 256) * chassisScale = conveyorY
    const chassisY = conveyorY - 251 * chassisScale;

    // Exact screen bezel inside 512x512 texture: x0=92, y0=225, w=327, h=210
    const screenRect = {
      x: chassisX + (92 - 256) * chassisScale,
      y: chassisY + (225 - 256) * chassisScale,
      w: 327 * chassisScale,
      h: 210 * chassisScale,
    };

    const railY = Math.max(midTop + 6, chassisY + (162 - 256) * chassisScale - (compact ? 18 : 30));

    // QA Inspector on the left
    const inspectorScale = Phaser.Math.Clamp((midH * 0.68) / 380, 0.34, 0.84);
    const inspectorX = Math.max(54, chassisX - 245 * chassisScale - 64 * inspectorScale);
    const inspectorY = conveyorY + (compact ? 16 : 24);

    // Bottom stamp buttons
    const btnGap = compact ? 12 : 22;
    const btnW = Math.min(compact ? 210 : 280, (w - 32 - btnGap) / 2);
    const btnH = compact ? 48 : 58;
    const btnY = h - bottomBarH + (bottomBarH - btnH) * 0.5;
    const totalBtnW = btnW * 2 + btnGap;
    const btnStartX = (w - totalBtnW) * 0.5;

    const muteW = compact ? 74 : 84;
    const muteH = compact ? 32 : 36;

    this.layout = {
      w,
      h,
      compact,
      topHudH,
      bottomBarH,
      conveyorY,
      chassisX,
      chassisY,
      chassisScale,
      screenRect,
      railY,
      inspectorX,
      inspectorY,
      inspectorScale,
      btnPassRect: { x: btnStartX, y: btnY, w: btnW, h: btnH },
      btnRejectRect: { x: btnStartX + btnW + btnGap, y: btnY, w: btnW, h: btnH },
      muteBtnRect: { x: w - muteW - 14, y: (topHudH - muteH) * 0.5 + 4, w: muteW, h: muteH },
    };

    // Cover-scale background
    const bgTex = this.textures.get('lab_bg').getSourceImage();
    const bgScale = Math.max(w / bgTex.width, h / bgTex.height);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Subtle dark vignette for crisp foreground contrast
    this.bgVignette.clear();
    this.bgVignette.fillStyle(0x040a14, 0.42);
    this.bgVignette.fillRect(0, 0, w, h);

    // Inspector placement
    this.inspectorSprite
      .setPosition(inspectorX, inspectorY)
      .setScale(inspectorScale)
      .setVisible(hasInspectorRoom);

    // Chassis base scale
    this.chassisSprite.setScale(chassisScale);

    // Emitter scale
    this.emitterSprite.setScale(Phaser.Math.Clamp(chassisScale * 0.24, 0.14, 0.34));

    // HUD text positions
    const hudCenterY = topHudH * 0.5 + 3;
    this.hudScoreText
      .setPosition(18, compact ? hudCenterY - 7 : hudCenterY - 8)
      .setFontSize(compact ? '14px' : '18px');
    this.hudBestText
      .setPosition(18, compact ? hudCenterY + 9 : hudCenterY + 11)
      .setFontSize(compact ? '10px' : '12px');

    this.hudStreakText
      .setPosition(w * 0.5, compact ? hudCenterY - 7 : hudCenterY - 8)
      .setFontSize(compact ? '13px' : '16px');
    this.hudTierText
      .setPosition(w * 0.5, compact ? hudCenterY + 9 : hudCenterY + 11)
      .setFontSize(compact ? '10px' : '12px');

    this.hudMuteText.setPosition(
      this.layout.muteBtnRect.x + this.layout.muteBtnRect.w * 0.5,
      this.layout.muteBtnRect.y + this.layout.muteBtnRect.h * 0.5
    );

    // Action button labels
    const showKeys = !this.isCoarsePointer && !compact;
    this.passBtnLabel
      .setPosition(
        this.layout.btnPassRect.x + btnW * 0.5,
        this.layout.btnPassRect.y + btnH * (showKeys ? 0.38 : 0.5)
      )
      .setFontSize(compact ? '15px' : '19px');
    this.passBtnKey
      .setPosition(
        this.layout.btnPassRect.x + btnW * 0.5,
        this.layout.btnPassRect.y + btnH * 0.76
      )
      .setVisible(showKeys);

    this.rejectBtnLabel
      .setPosition(
        this.layout.btnRejectRect.x + btnW * 0.5,
        this.layout.btnRejectRect.y + btnH * (showKeys ? 0.38 : 0.5)
      )
      .setFontSize(compact ? '15px' : '19px');
    this.rejectBtnKey
      .setPosition(
        this.layout.btnRejectRect.x + btnW * 0.5,
        this.layout.btnRejectRect.y + btnH * 0.76
      )
      .setVisible(showKeys);

    this.hintText
      .setPosition(w * 0.5, btnY - (compact ? 7 : 10))
      .setFontSize(compact ? '10px' : '12px');

    this.calloutBannerText.setWordWrapWidth(Math.min(540, w - 48));

    if (this.currentUnit) {
      this.rebuildUnitTextLabels();
    }
  }

  private getActiveScreenRect(): { x: number; y: number; w: number; h: number } {
    return {
      x: this.layout.screenRect.x + this.unitSlideOffset,
      y: this.layout.screenRect.y,
      w: this.layout.screenRect.w,
      h: this.layout.screenRect.h,
    };
  }

  public stepSimulation(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsedSec += clampedDt;

    // Gentle idle animation on title screen
    if (this.screen === 'title') {
      this.conveyorScroll += clampedDt * 24;
      this.scannerX = Math.sin(this.elapsedSec * 1.1) * 3.8;
      this.updateScannerIntersections(false);
      this.renderFrame();
      return;
    }

    if (this.isPaused || this.screen === 'gameover') {
      this.renderFrame();
      return;
    }

    // Conveyor speed scales with workbench tier
    const tierSpeed = 1 + this.tier * 0.22;
    const beltSpeed = this.unitPhase === 'active' ? 18 * tierSpeed : 190 * tierSpeed;
    this.conveyorScroll += clampedDt * beltSpeed;

    // Keyboard & Gamepad scanner movement
    this.pollContinuousControls(clampedDt);

    // Update unit phase
    if (this.currentUnit) {
      if (this.unitPhase === 'entering') {
        this.unitSlideOffset = Math.max(0, this.unitSlideOffset - clampedDt * 1250 * tierSpeed);
        if (this.unitSlideOffset <= 0.5) {
          this.unitSlideOffset = 0;
          this.unitPhase = 'active';
        }
      } else if (this.unitPhase === 'active') {
        this.unitTimer -= clampedDt;
        if (this.unitTimer <= 0) {
          this.unitTimer = 0;
          this.unitPhase = 'resolved';
          this.lastResultCorrect = false;
          this.lastStampedAsFunction = false;
          this.totalInspected++;
          this.handleMistake(`Inspection timed out! ${this.currentUnit.reason}`);
        }
      } else if (this.unitPhase === 'resolved') {
        this.stampAnimProgress = Math.min(1, this.stampAnimProgress + clampedDt * 6.5);
        this.resolveTimer -= clampedDt;
        if (this.resolveTimer <= 0.35 && this.lastResultCorrect) {
          this.unitSlideOffset -= clampedDt * 1350 * tierSpeed;
        } else if (this.resolveTimer <= 0.45 && !this.lastResultCorrect) {
          this.unitSlideOffset -= clampedDt * 1100;
        }
        if (this.resolveTimer <= 0) {
          if (this.lives <= 0) {
            this.triggerGameOver();
            return;
          }
          this.spawnNextUnit();
        }
      }

      // Glitch pulse scheduling
      if (this.currentUnit.glitchy && this.unitPhase === 'active') {
        this.glitchPhaseTimer += clampedDt;
        const cycle = this.glitchPhaseTimer % 3.8;
        const activeGlitch = cycle < 0.85;
        if (activeGlitch && !this.glitchSoundPlayedForCycle) {
          this.glitchSoundPlayedForCycle = true;
          this.callbacks?.audio.playGlitch();
        } else if (!activeGlitch) {
          this.glitchSoundPlayedForCycle = false;
        }
        this.isGlitchingNow = activeGlitch;
      } else {
        this.isGlitchingNow = false;
      }
    }

    // Decay feedback timers
    if (this.alarmFlashAlpha > 0) {
      this.alarmFlashAlpha = Math.max(0, this.alarmFlashAlpha - clampedDt * 1.6);
    }
    if (this.calloutTimer > 0) {
      this.calloutTimer = Math.max(0, this.calloutTimer - clampedDt);
    }
    if (this.tierBannerTimer > 0) {
      this.tierBannerTimer = Math.max(0, this.tierBannerTimer - clampedDt);
    }

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vy += 380 * clampedDt;
      p.life -= clampedDt;
      if (p.life <= 0) this.sparks.splice(i, 1);
    }

    // Update score popups
    for (let i = this.scorePopups.length - 1; i >= 0; i--) {
      const pop = this.scorePopups[i];
      pop.y += pop.vy * clampedDt;
      pop.life -= clampedDt;
      if (pop.life <= 0) this.scorePopups.splice(i, 1);
    }

    this.renderFrame();
  }

  private pollContinuousControls(dt: number): void {
    let moveDir = 0;
    if (this.cursors?.left.isDown || this.keyA?.isDown) moveDir -= 1;
    if (this.cursors?.right.isDown || this.keyD?.isDown) moveDir += 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (const pad of pads) {
        if (!pad) continue;
        const axisX = pad.axes[0] ?? 0;
        if (Math.abs(axisX) > 0.25) moveDir += Math.sign(axisX);
        if (pad.buttons[14]?.pressed) moveDir -= 1;
        if (pad.buttons[15]?.pressed) moveDir += 1;
        const passDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
        const rejectDown = Boolean(pad.buttons[1]?.pressed || pad.buttons[3]?.pressed);
        if (passDown && !this.prevGamepadButtons.pass) this.stampUnit(true);
        if (rejectDown && !this.prevGamepadButtons.reject) this.stampUnit(false);
        this.prevGamepadButtons.pass = passDown;
        this.prevGamepadButtons.reject = rejectDown;
        break;
      }
    }

    if (moveDir !== 0) {
      const clampedDir = Phaser.Math.Clamp(moveDir, -1, 1);
      this.scannerX = Phaser.Math.Clamp(this.scannerX + clampedDir * 6.8 * dt, -5, 5);
      this.updateScannerIntersections(true);
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    const high = Math.max(this.callbacks?.getHighScore() ?? 0, this.score);
    this.callbacks?.onGameOver({
      score: this.score,
      highScore: high,
      certifiedCount: this.certifiedCount,
      totalInspected: this.totalInspected,
      bestStreak: this.bestStreak,
      tierName: TIER_NAMES[this.tier],
    });
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private renderFrame(): void {
    const L = this.layout;
    if (!L) return;

    // 1. Workbench, conveyor belt, overhead rail, and tier upgrade lights
    this.drawWorkbench(L);

    // 2. Inspector subtle breathing & posture
    const breathe = Math.sin(this.elapsedSec * 2.8) * 2.2;
    this.inspectorSprite.setY(L.inspectorY + breathe);

    // 3. Controller chassis & inner screen contents
    this.chassisSprite.setPosition(L.chassisX + this.unitSlideOffset, L.chassisY);
    this.drawUnitScreen();

    // 4. Overhead scanner emitter & glowing vertical laser beam
    this.drawLaserScanner();

    // 5. Stamps, sparks, alarm flash, callouts
    this.drawFeedbackOverlays();

    // 6. Top HUD & Bottom Action Console
    this.drawHudAndConsole();
  }

  private drawWorkbench(L: LayoutMetrics): void {
    const g = this.workbenchGfx;
    g.clear();

    const accentColor =
      this.tier >= 3 ? 0xfbbf24 : this.tier >= 2 ? 0x34d399 : this.tier >= 1 ? 0x38bdf8 : 0x0ea5e9;

    // Overhead scanner rail track
    const railLeft = L.screenRect.x - 24;
    const railW = L.screenRect.w + 48;
    g.fillStyle(0x1e293b, 0.95);
    g.fillRoundedRect(railLeft, L.railY - 5, railW, 12, 4);
    g.lineStyle(2, accentColor, 0.75);
    g.strokeRoundedRect(railLeft, L.railY - 5, railW, 12, 4);
    // Rail mounting struts
    g.fillStyle(0x334155, 1);
    g.fillRect(railLeft + 10, L.topHudH, 8, Math.max(4, L.railY - L.topHudH - 4));
    g.fillRect(railLeft + railW - 18, L.topHudH, 8, Math.max(4, L.railY - L.topHudH - 4));

    // Tier upgrade ceiling light strip
    if (this.tier >= 1) {
      g.fillStyle(accentColor, 0.16 + this.tier * 0.06);
      g.fillRect(railLeft + 18, L.railY + 7, railW - 36, 4);
    }

    // Conveyor belt body
    const beltH = L.compact ? 22 : 30;
    const beltTop = L.conveyorY - 2;
    g.fillStyle(0x0f172a, 0.96);
    g.fillRect(0, beltTop, L.w, beltH);
    g.lineStyle(2, 0x334155, 1);
    g.lineBetween(0, beltTop, L.w, beltTop);
    g.lineBetween(0, beltTop + beltH, L.w, beltTop + beltH);

    // Animated conveyor chevrons/treads moving right-to-left
    const step = 36;
    const offset = ((this.conveyorScroll % step) + step) % step;
    g.lineStyle(2, accentColor, 0.45);
    for (let x = -step; x < L.w + step; x += step) {
      const tx = x - offset;
      g.lineBetween(tx + 8, beltTop + 5, tx, beltTop + beltH * 0.5);
      g.lineBetween(tx, beltTop + beltH * 0.5, tx + 8, beltTop + beltH - 5);
    }

    // Conveyor rollers underneath
    const rollerY = beltTop + beltH + 6;
    g.fillStyle(0x1e293b, 0.9);
    g.fillRect(0, beltTop + beltH, L.w, 14);
    for (let x = 28; x < L.w; x += 64) {
      g.fillStyle(0x475569, 1);
      g.fillCircle(x, rollerY, 5);
      g.fillStyle(accentColor, 0.65);
      g.fillCircle(x, rollerY, 2);
    }
  }

  private drawUnitScreen(): void {
    const g = this.unitGfx;
    g.clear();

    const unit = this.currentUnit;
    if (!unit) {
      this.unitHeaderText.setVisible(false);
      this.unitSubText.setVisible(false);
      return;
    }

    const sr = this.getActiveScreenRect();
    const compact = this.layout.compact;

    // Deep dark oscilloscope screen backing
    g.fillStyle(0x06101f, 0.97);
    g.fillRoundedRect(sr.x + 2, sr.y + 2, sr.w - 4, sr.h - 4, 8);

    // Subtle upgraded scanline grid tint for higher workbench tiers
    const borderCol = this.showConflictHighlight
      ? 0xf43f5e
      : this.isGlitchingNow
        ? 0xe879f9
        : this.tier >= 2
          ? 0x34d399
          : 0x22d3ee;
    g.lineStyle(2, borderCol, 0.72);
    g.strokeRoundedRect(sr.x + 2, sr.y + 2, sr.w - 4, sr.h - 4, 8);

    // Header strip inside screen
    const headerH = compact ? 20 : 26;
    g.fillStyle(0x0c1e36, 0.95);
    g.fillRect(sr.x + 4, sr.y + 4, sr.w - 8, headerH);

    const modeTitle = compact
      ? unit.mode === 'graph'
        ? 'GRAPH'
        : unit.mode === 'mapping'
          ? 'MAPPING'
          : 'TABLE'
      : unit.mode === 'graph'
        ? 'OSCILLOSCOPE · GRAPH'
        : unit.mode === 'mapping'
          ? 'CIRCUIT · MAPPING'
          : 'DATA · ORDERED TABLE';

    this.unitHeaderText
      .setText(`${modeTitle}${unit.glitchy ? ' [GLITCH]' : ''}`)
      .setFontSize(compact ? '10px' : '12px')
      .setColor(unit.glitchy && this.isGlitchingNow ? '#f0abfc' : '#67e8f9')
      .setPosition(sr.x + 10, sr.y + (compact ? 6 : 9))
      .setVisible(true);

    this.unitSubText
      .setText(unit.serial)
      .setFontSize(compact ? '10px' : '11px')
      .setPosition(sr.x + sr.w - 10, sr.y + (compact ? 6 : 9))
      .setVisible(true);

    // Conveyor time bar along bottom of screen
    if (this.screen === 'playing' && this.unitPhase === 'active') {
      const ratio = Phaser.Math.Clamp(this.unitTimer / Math.max(0.1, unit.timeLimit), 0, 1);
      const barW = sr.w - 16;
      const barY = sr.y + sr.h - 8;
      g.fillStyle(0x1e293b, 0.9);
      g.fillRect(sr.x + 8, barY, barW, 4);
      const barCol = ratio < 0.25 ? 0xf43f5e : ratio < 0.5 ? 0xfbbf24 : 0x22d3ee;
      g.fillStyle(barCol, 0.95);
      g.fillRect(sr.x + 8, barY, barW * ratio, 4);
    }

    // Glitch jitter offset
    const gx = this.isGlitchingNow ? (Math.random() - 0.5) * 6 : 0;
    const gy = this.isGlitchingNow ? (Math.random() - 0.5) * 4 : 0;

    if (unit.mode === 'graph' && unit.graph) {
      this.drawGraphMode(g, sr, headerH, gx, gy);
    } else if (unit.mode === 'mapping' && unit.mapping) {
      this.drawMappingMode(g, sr, headerH, gx, gy);
    } else if (unit.mode === 'table' && unit.table) {
      this.drawTableMode(g, sr, headerH, gx, gy);
    }

    // Glitch static scanlines overlay
    if (this.isGlitchingNow) {
      g.fillStyle(0xe879f9, 0.16);
      for (let i = 0; i < 4; i++) {
        const sy = sr.y + headerH + Math.random() * (sr.h - headerH - 12);
        g.fillRect(sr.x + 6, sy, sr.w - 12, 2 + Math.random() * 3);
      }
    }
  }

  private drawGraphMode(
    g: Phaser.GameObjects.Graphics,
    sr: { x: number; y: number; w: number; h: number },
    headerH: number,
    gx: number,
    gy: number
  ): void {
    const graph = this.currentUnit!.graph!;
    const padX = Math.max(24, sr.w * 0.085);
    const padTop = headerH + 12;
    const padBottom = 18;
    const plotX = sr.x + padX;
    const plotY = sr.y + padTop;
    const plotW = sr.w - padX * 2;
    const plotH = sr.h - padTop - padBottom;

    const toPx = (xVal: number) => plotX + ((xVal + 5) / 10) * plotW + gx;
    const toPy = (yVal: number) => plotY + ((4 - yVal) / 8) * plotH + gy;

    // Grid lines
    const gridAlpha = this.tier >= 2 ? 0.3 : 0.2;
    g.lineStyle(1, 0x38bdf8, gridAlpha);
    for (let x = -5; x <= 5; x++) {
      const px = plotX + ((x + 5) / 10) * plotW;
      g.lineBetween(px, plotY, px, plotY + plotH);
    }
    for (let y = -4; y <= 4; y++) {
      const py = plotY + ((4 - y) / 8) * plotH;
      g.lineBetween(plotX, py, plotX + plotW, py);
    }

    // Major X and Y axes
    const zeroX = plotX + plotW * 0.5;
    const zeroY = plotY + plotH * 0.5;
    g.lineStyle(2, 0x7dd3fc, 0.72);
    g.lineBetween(plotX, zeroY, plotX + plotW, zeroY);
    g.lineBetween(zeroX, plotY, zeroX, plotY + plotH);

    // Position x / y axis text labels
    if (this.unitTexts.length >= 2) {
      this.unitTexts[0].setPosition(plotX + plotW - 2, zeroY - 10).setVisible(true);
      this.unitTexts[1].setPosition(zeroX + 10, plotY + 2).setVisible(true);
    }

    // Draw curve or discrete points
    if (graph.kind === 'curve') {
      for (const poly of graph.polylines) {
        if (poly.length < 2) continue;
        // Outer glow
        g.lineStyle(6, 0x06b6d4, 0.28);
        g.beginPath();
        g.moveTo(toPx(poly[0].x), toPy(poly[0].y));
        for (let i = 1; i < poly.length; i++) {
          g.lineTo(toPx(poly[i].x), toPy(poly[i].y));
        }
        g.strokePath();

        // Crisp core waveform
        g.lineStyle(2.8, 0x38bdf8, 0.98);
        g.beginPath();
        g.moveTo(toPx(poly[0].x), toPy(poly[0].y));
        for (let i = 1; i < poly.length; i++) {
          g.lineTo(toPx(poly[i].x), toPy(poly[i].y));
        }
        g.strokePath();
      }
    } else {
      for (const pt of graph.points) {
        const px = toPx(pt.x);
        const py = toPy(pt.y);
        const isConflict =
          this.showConflictHighlight &&
          graph.conflictX !== undefined &&
          Math.abs(pt.x - graph.conflictX) < 0.01;
        g.fillStyle(isConflict ? 0xf43f5e : 0x22d3ee, 0.3);
        g.fillCircle(px, py, 10);
        g.fillStyle(isConflict ? 0xfb7185 : 0x67e8f9, 1);
        g.fillCircle(px, py, 5.5);
        g.lineStyle(1.5, 0xffffff, 0.9);
        g.strokeCircle(px, py, 5.5);
      }
    }
  }

  private drawMappingMode(
    g: Phaser.GameObjects.Graphics,
    sr: { x: number; y: number; w: number; h: number },
    headerH: number,
    gx: number,
    gy: number
  ): void {
    const map = this.currentUnit!.mapping!;
    const leftX = sr.x + sr.w * 0.24;
    const rightX = sr.x + sr.w * 0.76;
    const topY = sr.y + headerH + sr.h * 0.14;
    const usableH = sr.h - headerH - sr.h * 0.22;

    const inPos = map.inputs.map((_, i) => ({
      x: leftX,
      y: topY + ((i + 0.5) / map.inputs.length) * usableH,
    }));
    const outPos = map.outputs.map((_, i) => ({
      x: rightX,
      y: topY + ((i + 0.5) / map.outputs.length) * usableH,
    }));

    // Domain & Range header texts
    if (this.unitTexts.length >= 2) {
      this.unitTexts[0].setPosition(leftX, sr.y + headerH + 13).setVisible(true);
      this.unitTexts[1].setPosition(rightX, sr.y + headerH + 13).setVisible(true);
    }

    // Domain & Range capsule enclosures
    const capW = Math.max(46, sr.w * 0.19);
    g.fillStyle(0x0c1c33, 0.72);
    g.fillRoundedRect(leftX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
    g.fillRoundedRect(rightX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
    g.lineStyle(1.5, 0x38bdf8, 0.45);
    g.strokeRoundedRect(leftX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
    g.lineStyle(1.5, 0x34d399, 0.45);
    g.strokeRoundedRect(rightX - capW * 0.5, topY - 4, capW, usableH + 8, 12);

    // Count outgoing wires per input node
    const outCounts = new Array<number>(map.inputs.length).fill(0);
    for (const w of map.wires) outCounts[w.fromIdx]++;

    // Draw glowing circuit wires
    for (const w of map.wires) {
      const a = inPos[w.fromIdx];
      const b = outPos[w.toIdx];
      const startX = a.x + capW * 0.48 + gx;
      const startY = a.y + gy;
      const endX = b.x - capW * 0.48 + gx;
      const endY = b.y + gy;

      const isHovered = this.hoveredNodeIdx === w.fromIdx;
      const isForked = outCounts[w.fromIdx] >= 2;
      const revealError = this.showConflictHighlight && isForked;
      const wireCol = revealError
        ? 0xf43f5e
        : isHovered && isForked
          ? 0xf59e0b
          : isHovered
            ? 0x67e8f9
            : this.isGlitchingNow
              ? 0xe879f9
              : 0x22d3ee;

      const midX = (startX + endX) * 0.5;
      const curve = new Phaser.Curves.CubicBezier(
        new Phaser.Math.Vector2(startX, startY),
        new Phaser.Math.Vector2(midX, startY),
        new Phaser.Math.Vector2(midX, endY),
        new Phaser.Math.Vector2(endX, endY)
      );

      // Glow pass
      g.lineStyle(revealError || isHovered ? 6 : 4, wireCol, 0.28);
      curve.draw(g, 20);
      // Core pass
      g.lineStyle(revealError || isHovered ? 3 : 2.1, wireCol, 0.96);
      curve.draw(g, 20);

      // Arrowhead at destination
      g.fillStyle(wireCol, 1);
      g.fillTriangle(endX, endY, endX - 7, endY - 4, endX - 7, endY + 4);
    }

    // Draw node circles & position labels
    const nodeR = this.layout.compact ? 12 : 16;
    let textIdx = 2;
    map.inputs.forEach((val, i) => {
      const p = inPos[i];
      const isConflict = this.showConflictHighlight && map.conflictInputIdx === i;
      const isHovered = this.hoveredNodeIdx === i;
      g.fillStyle(isConflict ? 0x881337 : isHovered ? 0x0e7490 : 0x162b47, 1);
      g.fillCircle(p.x, p.y, nodeR);
      g.lineStyle(2, isConflict ? 0xfb7185 : 0x38bdf8, 0.95);
      g.strokeCircle(p.x, p.y, nodeR);

      if (this.unitTexts[textIdx]) {
        const displayVal = this.isGlitchingNow && i === 1 ? '?' : String(val);
        this.unitTexts[textIdx].setText(displayVal).setPosition(p.x + gx * 0.5, p.y).setVisible(true);
      }
      textIdx++;
    });

    map.outputs.forEach((val, i) => {
      const p = outPos[i];
      g.fillStyle(0x12303c, 1);
      g.fillCircle(p.x, p.y, nodeR);
      g.lineStyle(2, 0x34d399, 0.95);
      g.strokeCircle(p.x, p.y, nodeR);

      if (this.unitTexts[textIdx]) {
        const displayVal = this.isGlitchingNow && i === 0 ? '#' : String(val);
        this.unitTexts[textIdx].setText(displayVal).setPosition(p.x + gx * 0.5, p.y).setVisible(true);
      }
      textIdx++;
    });
  }

  private drawTableMode(
    g: Phaser.GameObjects.Graphics,
    sr: { x: number; y: number; w: number; h: number },
    headerH: number,
    gx: number,
    _gy: number
  ): void {
    const table = this.currentUnit!.table!;
    const tblW = sr.w * 0.74;
    const tblX = sr.x + (sr.w - tblW) * 0.5;
    const tblTop = sr.y + headerH + 10;
    const tblH = sr.h - headerH - 22;
    const headRowH = tblH * 0.21;
    const bodyTop = tblTop + headRowH;
    const rowH = (tblH - headRowH) / table.rows.length;

    // Table frame
    g.fillStyle(0x0b1a30, 0.92);
    g.fillRoundedRect(tblX, tblTop, tblW, tblH, 8);
    g.lineStyle(1.8, 0x38bdf8, 0.65);
    g.strokeRoundedRect(tblX, tblTop, tblW, tblH, 8);

    // Header row background
    g.fillStyle(0x132b4d, 0.95);
    g.fillRect(tblX + 2, tblTop + 2, tblW - 4, headRowH - 2);
    g.lineStyle(1.5, 0x38bdf8, 0.5);
    g.lineBetween(tblX + tblW * 0.5, tblTop, tblX + tblW * 0.5, tblTop + tblH);
    g.lineBetween(tblX, bodyTop, tblX + tblW, bodyTop);

    // Column headers
    if (this.unitTexts.length >= 2) {
      this.unitTexts[0].setPosition(tblX + tblW * 0.25, tblTop + headRowH * 0.5).setVisible(true);
      this.unitTexts[1].setPosition(tblX + tblW * 0.75, tblTop + headRowH * 0.5).setVisible(true);
    }

    let textIdx = 2;
    table.rows.forEach((row, i) => {
      const ry = bodyTop + i * rowH;
      const isConflict =
        this.showConflictHighlight &&
        table.conflictRowIndices &&
        (table.conflictRowIndices[0] === i || table.conflictRowIndices[1] === i);
      const isHovered = this.hoveredRowIdx === i;

      if (isConflict) {
        g.fillStyle(0xf43f5e, 0.34);
        g.fillRect(tblX + 2, ry + 1, tblW - 4, rowH - 2);
      } else if (isHovered) {
        g.fillStyle(0x22d3ee, 0.16);
        g.fillRect(tblX + 2, ry + 1, tblW - 4, rowH - 2);
      } else if (i % 2 === 1) {
        g.fillStyle(0x0f2440, 0.55);
        g.fillRect(tblX + 2, ry + 1, tblW - 4, rowH - 2);
      }

      if (i > 0) {
        g.lineStyle(1, 0x1e3a5f, 0.7);
        g.lineBetween(tblX + 2, ry, tblX + tblW - 2, ry);
      }

      const xText = this.isGlitchingNow && i === 2 ? 'ERR' : String(row.x);
      const yText = this.isGlitchingNow && i === 1 ? '??' : String(row.y);
      if (this.unitTexts[textIdx]) {
        this.unitTexts[textIdx]
          .setText(xText)
          .setColor(isConflict ? '#fda4af' : '#e0f2fe')
          .setPosition(tblX + tblW * 0.25 + gx * 0.5, ry + rowH * 0.5)
          .setVisible(true);
      }
      textIdx++;
      if (this.unitTexts[textIdx]) {
        this.unitTexts[textIdx]
          .setText(yText)
          .setColor(isConflict ? '#fda4af' : '#a7f3d0')
          .setPosition(tblX + tblW * 0.75 + gx * 0.5, ry + rowH * 0.5)
          .setVisible(true);
      }
      textIdx++;
    });
  }

  private drawLaserScanner(): void {
    const g = this.laserGfx;
    g.clear();
    const L = this.layout;
    const unit = this.currentUnit;
    const isGraph = unit?.mode === 'graph';

    const sr = this.getActiveScreenRect();
    const padX = Math.max(24, sr.w * 0.085);
    const plotX = sr.x + padX;
    const plotW = sr.w - padX * 2;
    const beamX = isGraph
      ? Phaser.Math.Clamp(plotX + ((this.scannerX + 5) / 10) * plotW, L.screenRect.x, L.screenRect.x + L.screenRect.w)
      : L.screenRect.x + L.screenRect.w * 0.5;

    // Position emitter on overhead rail
    this.emitterSprite.setPosition(beamX, L.railY - 4);

    if (!isGraph || Math.abs(this.unitSlideOffset) > 60) {
      this.scannerReadoutText.setVisible(false);
      return;
    }

    const headerH = L.compact ? 20 : 26;
    const plotTop = sr.y + headerH + 12;
    const plotBottom = sr.y + sr.h - 14;
    const plotH = plotBottom - plotTop;

    const multiHit = this.scannerHits.length >= 2;
    const pulse = 0.75 + 0.25 * Math.sin(this.elapsedSec * 14);
    const beamCol = multiHit ? 0xf43f5e : 0x22d3ee;

    // Vertical laser beam from emitter lens down through the oscilloscope
    const emitterLensY = L.railY + this.emitterSprite.displayHeight * 0.72;
    g.lineStyle(multiHit ? 10 : 7, beamCol, 0.22 * pulse);
    g.lineBetween(beamX, emitterLensY, beamX, plotBottom);
    g.lineStyle(multiHit ? 3.5 : 2.2, multiHit ? 0xfda4af : 0xa5f3fc, 0.95);
    g.lineBetween(beamX, emitterLensY, beamX, plotBottom);

    // Draw intersection reticles on every hit point
    for (const hit of this.scannerHits) {
      const py = plotTop + ((4 - hit.y) / 8) * plotH;
      if (multiHit) {
        const r = 11 + Math.sin(this.elapsedSec * 16) * 3;
        g.lineStyle(2.5, 0xfb7185, 0.95);
        g.strokeCircle(beamX, py, r);
        g.fillStyle(0xf43f5e, 0.45);
        g.fillCircle(beamX, py, 6);
        g.fillStyle(0xfef08a, 1);
        g.fillCircle(beamX, py, 3);
      } else {
        g.lineStyle(2, 0x34d399, 0.9);
        g.strokeCircle(beamX, py, 9);
        g.fillStyle(0x6ee7b7, 1);
        g.fillCircle(beamX, py, 3.5);
      }
    }

    // Readout pill centered cleanly in the header bar (never overlaps mode title or serial)
    const xFormatted = (Math.round(this.scannerX * 10) / 10).toFixed(1);
    const hitLabel = multiHit
      ? `x=${xFormatted} · ${this.scannerHits.length} HITS!`
      : `x=${xFormatted} · ${this.scannerHits.length} HIT`;
    this.scannerReadoutText
      .setOrigin(0.5, 0.5)
      .setText(hitLabel)
      .setColor(multiHit ? '#fda4af' : '#a5f3fc')
      .setPosition(sr.x + sr.w * 0.53, sr.y + 4 + headerH * 0.5)
      .setVisible(this.screen === 'playing');
  }

  private drawFeedbackOverlays(): void {
    const g = this.overlayGfx;
    g.clear();
    const L = this.layout;

    // Red alarm edge flash
    if (this.alarmFlashAlpha > 0) {
      g.fillStyle(0xe11d48, this.alarmFlashAlpha * 0.32);
      g.fillRect(0, 0, L.w, L.h);
      g.lineStyle(8, 0xf43f5e, this.alarmFlashAlpha);
      g.strokeRect(4, 4, L.w - 8, L.h - 8);
    }

    // Sparks
    for (const p of this.sparks) {
      const a = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
      g.fillStyle(p.color, a);
      g.fillCircle(p.x, p.y, p.size * a);
    }

    // Ink stamp on resolved unit
    if (this.screen === 'playing' && this.unitPhase === 'resolved' && this.stampAnimProgress > 0) {
      const sr = this.getActiveScreenRect();
      const cx = sr.x + sr.w * 0.5;
      const cy = sr.y + sr.h * 0.54;
      const easeScale = Phaser.Math.Clamp(1.8 - this.stampAnimProgress * 0.8, 1, 1.8);
      const isPassStamp = this.lastStampedAsFunction;
      const label = this.lastResultCorrect
        ? isPassStamp
          ? 'CERTIFIED:\nFUNCTION'
          : 'REJECTED:\nNON-FUNCTION'
        : 'ALARM:\nWRONG STAMP!';
      const color = this.lastResultCorrect
        ? isPassStamp
          ? '#34d399'
          : '#38bdf8'
        : '#fb7185';

      this.stampText
        .setText(label)
        .setColor(color)
        .setFontSize(L.compact ? '20px' : '28px')
        .setPosition(cx, cy)
        .setAngle(isPassStamp ? -7 : 7)
        .setScale(easeScale)
        .setVisible(true);
    } else {
      this.stampText.setVisible(false);
    }

    // Educational micro-callout banner below top HUD
    if (this.calloutTimer > 0 && this.screen === 'playing') {
      const bw = Math.min(560, L.w - 32);
      const bh = L.compact ? 34 : 40;
      const bx = (L.w - bw) * 0.5;
      const by = L.topHudH + 8;
      g.fillStyle(this.calloutIsError ? 0x4c0519 : 0x064e3b, 0.94);
      g.fillRoundedRect(bx, by, bw, bh, 8);
      g.lineStyle(2, this.calloutIsError ? 0xfb7185 : 0x34d399, 0.9);
      g.strokeRoundedRect(bx, by, bw, bh, 8);
      this.calloutBannerText
        .setText(this.calloutText)
        .setFontSize(L.compact ? '12px' : '14px')
        .setPosition(L.w * 0.5, by + bh * 0.5)
        .setVisible(true);
    } else {
      this.calloutBannerText.setVisible(false);
    }

    // Workbench tier-up celebration banner
    if (this.tierBannerTimer > 0 && this.screen === 'playing') {
      this.tierUpText
        .setText(this.tierBannerText)
        .setPosition(L.w * 0.5, L.topHudH + (this.calloutTimer > 0 ? 58 : 24))
        .setAlpha(Math.min(1, this.tierBannerTimer * 1.5))
        .setVisible(true);
    } else {
      this.tierUpText.setVisible(false);
    }

    // Score popups
    for (let i = 0; i < this.popupTexts.length; i++) {
      const txt = this.popupTexts[i];
      const pop = this.scorePopups[i];
      if (pop) {
        txt
          .setText(pop.text)
          .setColor(pop.color)
          .setPosition(pop.x, pop.y)
          .setAlpha(Phaser.Math.Clamp(pop.life * 1.4, 0, 1))
          .setVisible(true);
      } else {
        txt.setVisible(false);
      }
    }
  }

  private drawHudAndConsole(): void {
    const g = this.hudGfx;
    g.clear();
    const L = this.layout;
    const visible = this.screen === 'playing';

    this.hudScoreText.setVisible(visible);
    this.hudBestText.setVisible(visible);
    this.hudStreakText.setVisible(visible);
    this.hudTierText.setVisible(visible);
    this.hudMuteText.setVisible(visible);
    this.passBtnLabel.setVisible(visible);
    this.rejectBtnLabel.setVisible(visible);
    this.hintText.setVisible(visible);
    const showKeys = visible && !this.isCoarsePointer && !L.compact;
    this.passBtnKey.setVisible(showKeys);
    this.rejectBtnKey.setVisible(showKeys);

    if (!visible) return;

    // Top HUD bar backing
    g.fillStyle(0x07101f, 0.9);
    g.fillRect(0, 0, L.w, L.topHudH);
    g.lineStyle(1.5, 0x22d3ee, 0.35);
    g.lineBetween(0, L.topHudH, L.w, L.topHudH);

    // Update HUD labels
    const high = Math.max(this.callbacks?.getHighScore() ?? 0, this.score);
    this.hudScoreText.setText(`SCORE ${this.score}`);
    this.hudBestText.setText(`BEST ${high}`);
    const mult = this.getMultiplier();
    this.hudStreakText
      .setText(`STREAK ${this.streak} · x${mult}`)
      .setColor(mult >= 3 ? '#fbbf24' : mult >= 2 ? '#34d399' : '#67e8f9');
    this.hudTierText.setText(`LVL ${this.tier + 1} · ${TIER_NAMES[this.tier].toUpperCase()}`);

    // 3 Quality Inspection Lives (glowing hexagonal shields) left of Mute button
    const lifeSpacing = L.compact ? 24 : 30;
    const lifeStartX = L.muteBtnRect.x - 16 - lifeSpacing * 2.5;
    const lifeY = L.topHudH * 0.5 + 2;
    for (let i = 0; i < 3; i++) {
      const lx = lifeStartX + i * lifeSpacing;
      const alive = i < this.lives;
      g.fillStyle(alive ? 0x10b981 : 0x1e293b, alive ? 0.95 : 0.7);
      g.fillRoundedRect(lx - 9, lifeY - 10, 18, 20, 5);
      g.lineStyle(2, alive ? 0x6ee7b7 : 0x475569, 1);
      g.strokeRoundedRect(lx - 9, lifeY - 10, 18, 20, 5);
      if (alive) {
        g.fillStyle(0xecfdf5, 1);
        g.fillCircle(lx, lifeY, 3.5);
      }
    }

    // Mute toggle button
    const muted = this.callbacks?.audio.isMuted() ?? false;
    g.fillStyle(muted ? 0x331826 : 0x0e243d, 0.95);
    g.fillRoundedRect(L.muteBtnRect.x, L.muteBtnRect.y, L.muteBtnRect.w, L.muteBtnRect.h, 7);
    g.lineStyle(1.5, muted ? 0xfb7185 : 0x38bdf8, 0.75);
    g.strokeRoundedRect(L.muteBtnRect.x, L.muteBtnRect.y, L.muteBtnRect.w, L.muteBtnRect.h, 7);
    this.hudMuteText.setText(muted ? 'MUTED' : 'SFX ON').setColor(muted ? '#fda4af' : '#67e8f9');

    // Bottom action console backing
    g.fillStyle(0x07101f, 0.92);
    g.fillRect(0, L.h - L.bottomBarH, L.w, L.bottomBarH);
    g.lineStyle(1.5, 0x22d3ee, 0.35);
    g.lineBetween(0, L.h - L.bottomBarH, L.w, L.h - L.bottomBarH);

    // Contextual hint above buttons
    if (this.currentUnit?.mode === 'graph') {
      this.hintText.setText(
        this.isCoarsePointer
          ? 'Drag across oscilloscope to sweep Vertical Line Scanner'
          : 'Sweep Mouse or A/D / ←/→ across graph · Vertical Line Test'
      );
    } else if (this.currentUnit?.mode === 'mapping') {
      this.hintText.setText('Check if any Domain (x) node fires 2+ wires to different outputs');
    } else {
      this.hintText.setText('Check if any Input (x) repeats with a different Output (y)');
    }

    // PASS ("FUNCTION") button
    const bp = L.btnPassRect;
    g.fillStyle(this.btnPassHovered ? 0x059669 : 0x047857, 0.96);
    g.fillRoundedRect(bp.x, bp.y, bp.w, bp.h, 10);
    g.lineStyle(2.5, 0x34d399, 0.95);
    g.strokeRoundedRect(bp.x, bp.y, bp.w, bp.h, 10);

    // REJECT ("NON-FUNCTION") button
    const br = L.btnRejectRect;
    g.fillStyle(this.btnRejectHovered ? 0xe11d48 : 0xbe123c, 0.96);
    g.fillRoundedRect(br.x, br.y, br.w, br.h, 10);
    g.lineStyle(2.5, 0xfb7185, 0.95);
    g.strokeRoundedRect(br.x, br.y, br.w, br.h, 10);
  }

  public getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      highScore: Math.max(this.callbacks?.getHighScore() ?? 0, this.score),
      lives: this.lives,
      streak: this.streak,
      multiplier: this.getMultiplier(),
      tier: this.tier,
      certifiedCount: this.certifiedCount,
      unitMode: this.currentUnit?.mode ?? null,
      unitIsFunction: this.currentUnit?.isFunction ?? null,
      unitGlitchy: this.currentUnit?.glitchy ?? false,
      scannerX: Math.round(this.scannerX * 100) / 100,
      scannerHits: this.scannerHits.length,
      player: {
        x: Math.round(this.inspectorSprite?.x ?? 0),
        y: Math.round(this.inspectorSprite?.y ?? 0),
      },
    };
  }
}
