import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { sound } from '../audio';
import { evaluateFactorAttempt, getPuzzleForOrder } from '../math/puzzles';
import {
  formatConstTerm,
  formatFactoredExpr,
  formatLinearExpr,
  formatXTerm,
  rat,
  ratEq,
  ratFormat,
  ratMagFormat,
  ratMul,
  ratSign,
} from '../math/rational';
import type {
  ExpandPuzzle,
  FactorPuzzle,
  GameStateSnapshot,
  Puzzle,
  Rat,
  SaveData,
  ScreenState,
  ShiftMode,
} from '../types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestShipped: 0,
  bestStreak: 0,
};

interface SteamParticle {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface HitRegion {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  onClick: () => void;
}

export class WorkbenchScene extends Phaser.Scene {
  // Lifecycle & state
  private screenState: ScreenState = 'title';
  private shiftMode: ShiftMode = 'mixed';
  private saveData: SaveData = { ...DEFAULT_SAVE };

  private orderNumber = 1;
  private score = 0;
  private shipped = 0;
  private streak = 0;
  private maxStreak = 0;
  private pressure = 0; // 0..100
  private currentPuzzle: Puzzle | null = null;
  private lockedTransition = false;
  private hintDismissedExpand = false;
  private hintDismissedFactor = false;

  // Expand mode interactive state
  private puckProgress = 0; // 0..1 along multiplier rail
  private term1Reached = false;
  private term2Reached = false;
  private sign1: 1 | -1 = 1;
  private magIdx1 = 0;
  private sign2: 1 | -1 = 1;
  private magIdx2 = 0;
  private activeCell: 1 | 2 = 1;
  private signFlipFlash1 = 0;
  private signFlipFlash2 = 0;

  // Factor mode interactive state
  private factorIdx = 0;
  private factorSign: 1 | -1 = 1;

  // Visual animation timers
  private animTime = 0;
  private clampOffset = 0; // >0 clamps open, <0 clamps slam inward
  private beamSlideX = 0;
  private crackAlpha = 0;
  private shakeTimer = 0;
  private successFlash = 0;
  private feedbackText = '';
  private feedbackColor = '#38e8ff';
  private feedbackTimer = 0;
  private draggingRail = false;

  // Layout geometry (updated in layout())
  private vw = 1280;
  private vh = 720;
  private compact = false;
  private railLeft = 240;
  private railRight = 920;
  private railY = 230;
  private workbenchCenterX = 640;
  private workbenchCenterY = 390;
  private boxW = 540;
  private boxH = 190;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private bgOverlayGfx!: Phaser.GameObjects.Graphics;
  private nozzles: Phaser.GameObjects.Image[] = [];
  private beamSprite!: Phaser.GameObjects.Image;
  private clampLeft!: Phaser.GameObjects.Image;
  private clampRight!: Phaser.GameObjects.Image;
  private puckSprite!: Phaser.GameObjects.Image;
  private workbenchGfx!: Phaser.GameObjects.Graphics;
  private crackGfx!: Phaser.GameObjects.Graphics;
  private steamParticles: SteamParticle[] = [];

  // Dynamic text layers
  private uiTexts: Map<string, Phaser.GameObjects.Text> = new Map();
  private hudGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private hitRegions: HitRegion[] = [];

  // Event cleanup
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private onKeyDownBound?: (ev: KeyboardEvent) => void;

  constructor() {
    super({ key: 'WorkbenchScene' });
  }

  init(): void {
    this.screenState = 'title';
    this.orderNumber = 1;
    this.score = 0;
    this.shipped = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.pressure = 0;
    this.currentPuzzle = null;
    this.puckProgress = 0;
    this.term1Reached = false;
    this.term2Reached = false;
    this.crackAlpha = 0;
    this.shakeTimer = 0;
    this.successFlash = 0;
    this.feedbackText = '';
    this.feedbackTimer = 0;
    this.lockedTransition = false;
    this.draggingRail = false;
    this.steamParticles = [];
    this.hitRegions = [];
    this.uiTexts.clear();
  }

  create(): void {
    this.vw = this.scale.width;
    this.vh = this.scale.height;

    // 1. Background blueprint workbench
    this.bgImage = this.add.image(this.vw / 2, this.vh / 2, 'blueprint_workbench').setDepth(0);
    this.bgOverlayGfx = this.add.graphics().setDepth(1);

    // 2. Four corner steam pressure nozzles
    this.nozzles = [
      this.add.image(0, 0, 'steam_nozzle').setDepth(18),
      this.add.image(0, 0, 'steam_nozzle').setFlipX(true).setDepth(18),
      this.add.image(0, 0, 'steam_nozzle').setFlipY(true).setDepth(18),
      this.add.image(0, 0, 'steam_nozzle').setFlipX(true).setFlipY(true).setDepth(18),
    ];

    // 3. Central CAD Press Hardware (beam truss, hydraulic clamps, draggable puck)
    this.beamSprite = this.add.image(this.vw / 2, this.vh / 2, 'beam_segment').setDepth(4);
    this.workbenchGfx = this.add.graphics().setDepth(6);
    this.crackGfx = this.add.graphics().setDepth(9);
    this.clampLeft = this.add.image(0, 0, 'hydraulic_clamp').setDepth(8);
    this.clampRight = this.add.image(0, 0, 'hydraulic_clamp').setFlipX(true).setDepth(8);
    this.puckSprite = this.add.image(0, 0, 'multiplier_puck').setDepth(12);

    // 4. HUD & Overlays graphics
    this.hudGfx = this.add.graphics().setDepth(14);
    this.overlayGfx = this.add.graphics().setDepth(24);

    // Load saved high score asynchronously
    loadState<SaveData>('linear_blueprint_press_save', DEFAULT_SAVE).then((loaded) => {
      this.saveData = {
        schemaVersion: 1,
        highScore: Number.isFinite(loaded?.highScore) ? loaded.highScore : 0,
        bestShipped: Number.isFinite(loaded?.bestShipped) ? loaded.bestShipped : 0,
        bestStreak: Number.isFinite(loaded?.bestStreak) ? loaded.bestStreak : 0,
      };
      this.redrawAll();
    });

    // Pointer interaction
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      sound.unlockAndStartBgm();
      this.handlePointerDown(pointer.x, pointer.y);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.draggingRail && pointer.isDown) {
        this.updateRailFromPointer(pointer.x);
      }
    });

    this.input.on('pointerup', () => {
      this.draggingRail = false;
    });

    // Keyboard interaction
    this.onKeyDownBound = (ev: KeyboardEvent) => this.handleKeyDown(ev);
    window.addEventListener('keydown', this.onKeyDownBound);

    // Responsive resize
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onKeyDownBound) window.removeEventListener('keydown', this.onKeyDownBound);
    });

    // Initial layout & draw
    this.layout(this.vw, this.vh);
    this.redrawAll();
  }

  // ---------------------------------------------------------------------------
  // Public API for window.game handle & deterministic simulation
  // ---------------------------------------------------------------------------
  public getSnapshot(): GameStateSnapshot {
    const lives = Math.max(0, 3 - Math.floor((this.pressure + 1) / 34));
    return {
      screen: this.screenState,
      score: this.score,
      lives,
      pressure: Math.round(this.pressure),
      orderNumber: this.orderNumber,
      shipped: this.shipped,
      streak: this.streak,
      highScore: this.saveData.highScore,
      mode: this.shiftMode,
      puzzleType: this.currentPuzzle?.type ?? null,
      puzzleLabel: this.currentPuzzle?.label ?? '',
      player: {
        puckProgress: Math.round(this.puckProgress * 100) / 100,
        term1Reached: this.term1Reached,
        term2Reached: this.term2Reached,
        locked: this.lockedTransition,
      },
    };
  }

  public stepSimulation(dtSeconds: number): void {
    const steps = Math.max(1, Math.round(dtSeconds * 60));
    const dt = dtSeconds / steps;
    for (let i = 0; i < steps; i++) {
      this.updateSimulation(dt);
    }
  }

  public startShift(mode?: ShiftMode): void {
    sound.unlockAndStartBgm();
    if (mode) this.shiftMode = mode;
    this.screenState = 'playing';
    this.orderNumber = 1;
    this.score = 0;
    this.shipped = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.pressure = 0;
    this.lockedTransition = false;
    this.crackAlpha = 0;
    this.feedbackTimer = 0;
    this.feedbackText = '';
    this.loadOrder(1);
    sound.play('clunk', { volume: 0.55, rate: 1.1 });
    this.redrawAll();
  }

  public solveCurrentForTest(): void {
    if (this.screenState !== 'playing' || !this.currentPuzzle || this.lockedTransition) return;
    if (this.currentPuzzle.type === 'expand') {
      const p = this.currentPuzzle;
      this.puckProgress = 1;
      this.term1Reached = true;
      this.term2Reached = true;
      this.sign1 = ratSign(p.targetX);
      this.magIdx1 = Math.max(0, p.magOptions1.findIndex((m) => ratEq(m, { n: Math.abs(p.targetX.n), d: p.targetX.d })));
      this.sign2 = ratSign(p.targetC);
      this.magIdx2 = Math.max(0, p.magOptions2.findIndex((m) => ratEq(m, { n: Math.abs(p.targetC.n), d: p.targetC.d })));
      this.submitPress();
    } else {
      const p = this.currentPuzzle;
      this.factorIdx = Math.max(0, p.candidateMagnitudes.findIndex((m) => ratEq(m, p.targetGcf)));
      this.factorSign = p.preferNegative ? -1 : 1;
      this.puckProgress = this.factorIdx / Math.max(1, p.candidateMagnitudes.length - 1);
      this.submitPress();
    }
  }

  // ---------------------------------------------------------------------------
  // Order loading & Puzzle Logic
  // ---------------------------------------------------------------------------
  private loadOrder(num: number): void {
    this.orderNumber = num;
    const puzzle = getPuzzleForOrder(num, this.shiftMode);
    this.currentPuzzle = puzzle;
    this.lockedTransition = false;
    this.clampOffset = 0;
    this.beamSlideX = 0;
    this.crackAlpha = 0;

    if (puzzle.type === 'expand') {
      this.puckProgress = 0;
      this.term1Reached = false;
      this.term2Reached = false;
      this.sign1 = puzzle.initSign1;
      this.magIdx1 = puzzle.initMagIdx1;
      this.sign2 = puzzle.initSign2;
      this.magIdx2 = puzzle.initMagIdx2;
      this.activeCell = 1;
      this.signFlipFlash1 = 0;
      this.signFlipFlash2 = 0;
    } else {
      this.factorIdx = puzzle.initMagIdx;
      this.factorSign = 1;
      this.puckProgress = 0;
      this.term1Reached = true;
      this.term2Reached = true;
    }
  }

  private getExpandSelectedTerms(p: ExpandPuzzle): { xVal: Rat; cVal: Rat } {
    const m1 = p.magOptions1[this.magIdx1] ?? rat(1);
    const m2 = p.magOptions2[this.magIdx2] ?? rat(1);
    return {
      xVal: { n: this.sign1 * m1.n, d: m1.d },
      cVal: { n: this.sign2 * m2.n, d: m2.d },
    };
  }

  private getFactorExtracted(p: FactorPuzzle): Rat {
    const mag = p.candidateMagnitudes[this.factorIdx] ?? rat(1);
    return { n: this.factorSign * mag.n, d: mag.d };
  }

  private submitPress(): void {
    if (this.screenState !== 'playing' || !this.currentPuzzle || this.lockedTransition) return;

    if (this.currentPuzzle.type === 'expand') {
      const p = this.currentPuzzle;
      // Check if player forgot to distribute to Term 1 or Term 2!
      if (!this.term1Reached || !this.term2Reached) {
        const msg = !this.term1Reached
          ? 'SLIDE MULTIPLIER PUCK ACROSS BOTH TERMS FIRST!'
          : 'BEAM SNAPPED! FORGOT TO DISTRIBUTE TO TERM 2!';
        this.triggerError(msg);
        return;
      }

      const { xVal, cVal } = this.getExpandSelectedTerms(p);
      const okX = ratEq(xVal, p.targetX);
      const okC = ratEq(cVal, p.targetC);

      if (okX && okC) {
        this.triggerSuccess();
        return;
      }

      // Specific pedagogical error diagnostics!
      const magOkX = xVal.d === p.targetX.d && Math.abs(xVal.n) === Math.abs(p.targetX.n);
      const magOkC = cVal.d === p.targetC.d && Math.abs(cVal.n) === Math.abs(p.targetC.n);

      if (!okC && magOkC) {
        const sM = p.multiplier.n < 0 ? '(−)' : '(+)';
        const sC = p.innerC.n < 0 ? '(−)' : '(+)';
        const sRes = p.targetC.n < 0 ? '(−)' : '(+)';
        this.triggerError(`SIGN FLIP ERROR ON TERM 2: ${sM} × ${sC} = ${sRes}`);
      } else if (!okX && magOkX) {
        const sM = p.multiplier.n < 0 ? '(−)' : '(+)';
        const sX = p.innerX.n < 0 ? '(−)' : '(+)';
        const sRes = p.targetX.n < 0 ? '(−)' : '(+)';
        this.triggerError(`SIGN FLIP ERROR ON TERM 1: ${sM} × ${sX} = ${sRes}`);
      } else if (!okC && ratEq(cVal, p.innerC)) {
        this.triggerError('BEAM SNAPPED! MULTIPLY TERM 2 BY THE OUTER FACTOR!');
      } else if (!okX) {
        this.triggerError('TERM 1 CALIBRATION MISMATCH — CHECK RATIONAL PRODUCT');
      } else {
        this.triggerError('TERM 2 CALIBRATION MISMATCH — CHECK RATIONAL PRODUCT');
      }
    } else {
      const p = this.currentPuzzle;
      const ext = this.getFactorExtracted(p);
      const evalRes = evaluateFactorAttempt(p, ext);

      if (evalRes.valid) {
        this.triggerSuccess();
      } else if (evalRes.reason === 'unit') {
        this.triggerError('SLIDE GCF EXTRACTOR TO PULL OUT A COMMON FACTOR!');
      } else if (evalRes.reason === 'not_gcf') {
        this.triggerError('NOT FULLY FACTORED — PULL A LARGER GREATEST COMMON FACTOR!');
      } else {
        this.triggerError(`${ratFormat(ext)} DOES NOT DIVIDE BOTH TERMS CLEANLY!`);
      }
    }
  }

  private triggerSuccess(): void {
    this.lockedTransition = true;
    this.shipped += 1;
    this.streak += 1;
    if (this.streak > this.maxStreak) this.maxStreak = this.streak;
    const streakBonus = Math.min(4, this.streak);
    const points = 100 * streakBonus;
    this.score += points;

    // Streak pressure relief every 3 clean lock-ins
    let extraNote = '';
    if (this.streak % 3 === 0 && this.pressure > 0) {
      this.pressure = Math.max(0, this.pressure - 20);
      extraNote = ' • VENTED -20% PRESSURE';
      this.spawnSteamBurst(0.45);
    }

    // Persist lifetime high score
    if (
      this.score > this.saveData.highScore ||
      this.shipped > this.saveData.bestShipped ||
      this.maxStreak > this.saveData.bestStreak
    ) {
      this.saveData = {
        schemaVersion: 1,
        highScore: Math.max(this.saveData.highScore, this.score),
        bestShipped: Math.max(this.saveData.bestShipped, this.shipped),
        bestStreak: Math.max(this.saveData.bestStreak, this.maxStreak),
      };
      void saveState('linear_blueprint_press_save', this.saveData);
    }

    this.successFlash = 1.0;
    this.clampOffset = -28; // Clamps slam inward!
    this.feedbackText = `BEAM LOCKED & SHIPPED!  +${points}${extraNote}`;
    this.feedbackColor = '#4ade80';
    this.feedbackTimer = 1.5;

    sound.play('clunk', { volume: 0.78 });
    this.time.delayedCall(120, () => {
      sound.play('chime', { volume: 0.65 });
    });

    if (this.currentPuzzle?.type === 'expand') this.hintDismissedExpand = true;
    if (this.currentPuzzle?.type === 'factor') this.hintDismissedFactor = true;

    // Slide beam off and load next order
    this.time.delayedCall(950, () => {
      if (this.screenState === 'playing') {
        this.loadOrder(this.orderNumber + 1);
        this.redrawAll();
      }
    });
  }

  private triggerError(message: string): void {
    this.streak = 0;
    this.pressure = Math.min(100, this.pressure + 34);
    this.crackAlpha = 1.0;
    this.shakeTimer = 0.36;
    this.feedbackText = message;
    this.feedbackColor = '#fb7185';
    this.feedbackTimer = 2.6;

    sound.play('snap', { volume: 0.72 });
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(25);
    }

    if (this.pressure >= 100) {
      // Max pressure reached -> holographic steam bursts hissing from all 4 corners!
      this.lockedTransition = true;
      this.feedbackText = 'PRESSURE OVERLOAD! EMERGENCY STEAM RELEASE!';
      this.feedbackColor = '#f43f5e';
      this.feedbackTimer = 2.2;
      sound.play('steam', { volume: 0.85 });
      this.spawnSteamBurst(1.0);

      this.time.delayedCall(1250, () => {
        if (this.screenState === 'playing') {
          this.screenState = 'gameover';
          this.lockedTransition = false;
          this.redrawAll();
        }
      });
    } else {
      // Minor warning hiss
      this.spawnSteamBurst(0.32);
    }
  }

  private spawnSteamBurst(intensity: number): void {
    const countPerCorner = Math.round(18 * intensity);
    const corners = [
      { x: 38, y: 38, dx: 1, dy: 0.85 },
      { x: this.vw - 38, y: 38, dx: -1, dy: 0.85 },
      { x: 38, y: this.vh - 38, dx: 1, dy: -0.85 },
      { x: this.vw - 38, y: this.vh - 38, dx: -1, dy: -0.85 },
    ];

    for (const c of corners) {
      for (let i = 0; i < countPerCorner; i++) {
        const spread = (Math.random() - 0.5) * 0.75;
        const angle = Math.atan2(c.dy, c.dx) + spread;
        const speed = (170 + Math.random() * 290) * (0.6 + 0.5 * intensity);
        const sprite = this.add
          .image(c.x, c.y, 'steam_puff')
          .setDepth(21)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.85);
        const startScale = 0.4 + Math.random() * 0.5;
        sprite.setScale(startScale);
        this.steamParticles.push({
          sprite,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.65,
          startScale,
          endScale: startScale + 1.8 + Math.random() * 1.4,
        });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Input Handling (Pointer + Keyboard)
  // ---------------------------------------------------------------------------
  private handlePointerDown(x: number, y: number): void {
    // Check hit regions in reverse order (topmost first)
    for (let i = this.hitRegions.length - 1; i >= 0; i--) {
      const r = this.hitRegions[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        r.onClick();
        this.redrawAll();
        return;
      }
    }

    // Check rail drag initiation during gameplay
    if (this.screenState === 'playing' && !this.lockedTransition) {
      const railHitPadY = this.compact ? 34 : 44;
      if (
        x >= this.railLeft - 44 &&
        x <= this.railRight + 44 &&
        Math.abs(y - this.railY) <= railHitPadY
      ) {
        this.draggingRail = true;
        this.updateRailFromPointer(x);
        this.redrawAll();
      }
    }
  }

  private updateRailFromPointer(pointerX: number): void {
    if (!this.currentPuzzle || this.lockedTransition) return;
    const t = Phaser.Math.Clamp(
      (pointerX - this.railLeft) / Math.max(1, this.railRight - this.railLeft),
      0,
      1
    );

    if (this.currentPuzzle.type === 'expand') {
      const prev1 = this.term1Reached;
      const prev2 = this.term2Reached;
      this.puckProgress = t;
      if (t >= 0.42 && !this.term1Reached) {
        this.term1Reached = true;
        this.hintDismissedExpand = true;
        sound.play('tick', { volume: 0.5, rate: 1.0 });
        if (this.currentPuzzle.multiplier.n < 0) {
          this.signFlipFlash1 = 1.0;
          sound.play('flip', { volume: 0.45 });
        }
      }
      if (t >= 0.8 && !this.term2Reached) {
        this.term2Reached = true;
        this.activeCell = 2;
        sound.play('tick', { volume: 0.55, rate: 1.25 });
        if (this.currentPuzzle.multiplier.n < 0) {
          this.signFlipFlash2 = 1.0;
          sound.play('flip', { volume: 0.5 });
        }
      }
      if (prev1 !== this.term1Reached || prev2 !== this.term2Reached) {
        this.redrawAll();
      }
    } else {
      const count = this.currentPuzzle.candidateMagnitudes.length;
      const idx = Math.round(t * (count - 1));
      if (idx !== this.factorIdx) {
        this.factorIdx = idx;
        this.puckProgress = idx / Math.max(1, count - 1);
        this.hintDismissedFactor = true;
        sound.play('tick', { volume: 0.55, rate: 0.9 + idx * 0.12 });
        this.redrawAll();
      }
    }
  }

  private handleKeyDown(ev: KeyboardEvent): void {
    if (ev.key === 'm' || ev.key === 'M') {
      sound.unlockAndStartBgm();
      sound.toggleMute();
      this.redrawAll();
      return;
    }

    if (this.screenState === 'title') {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        this.startShift();
      }
      return;
    }

    if (this.screenState === 'gameover') {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        this.startShift();
      }
      return;
    }

    if (this.screenState !== 'playing' || !this.currentPuzzle || this.lockedTransition) return;
    sound.unlockAndStartBgm();

    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      this.submitPress();
      this.redrawAll();
      return;
    }

    if (this.currentPuzzle.type === 'expand') {
      const p = this.currentPuzzle;
      if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        const nextT = this.puckProgress < 0.45 ? 0.5 : 1.0;
        this.updateRailFromPointer(this.railLeft + nextT * (this.railRight - this.railLeft));
        this.redrawAll();
      } else if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        const nextT = this.puckProgress > 0.7 ? 0.5 : 0;
        this.puckProgress = nextT;
        this.redrawAll();
      } else if (ev.key === '1') {
        this.activeCell = 1;
        this.redrawAll();
      } else if (ev.key === '2' || ev.key === 'Tab') {
        ev.preventDefault();
        this.activeCell = this.activeCell === 1 ? 2 : 1;
        this.redrawAll();
      } else if (ev.key === 'ArrowUp' || ev.key === 'w' || ev.key === 'W') {
        ev.preventDefault();
        this.stepExpandCell(this.activeCell, 1, p);
      } else if (ev.key === 'ArrowDown' || ev.key === 's' || ev.key === 'S') {
        ev.preventDefault();
        this.stepExpandCell(this.activeCell, -1, p);
      } else if (ev.key === 'f' || ev.key === 'F' || ev.key === '-') {
        this.flipExpandSign(this.activeCell);
      }
    } else {
      const p = this.currentPuzzle;
      const maxIdx = p.candidateMagnitudes.length - 1;
      if (ev.key === 'ArrowRight' || ev.key === 'd' || ev.key === 'D') {
        ev.preventDefault();
        if (this.factorIdx < maxIdx) {
          this.factorIdx += 1;
          this.puckProgress = this.factorIdx / Math.max(1, maxIdx);
          this.hintDismissedFactor = true;
          sound.play('tick', { volume: 0.55, rate: 0.9 + this.factorIdx * 0.12 });
          this.redrawAll();
        }
      } else if (ev.key === 'ArrowLeft' || ev.key === 'a' || ev.key === 'A') {
        ev.preventDefault();
        if (this.factorIdx > 0) {
          this.factorIdx -= 1;
          this.puckProgress = this.factorIdx / Math.max(1, maxIdx);
          sound.play('tick', { volume: 0.55, rate: 0.9 + this.factorIdx * 0.12 });
          this.redrawAll();
        }
      } else if (ev.key === 'f' || ev.key === 'F' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown' || ev.key === '-') {
        ev.preventDefault();
        this.factorSign = this.factorSign === 1 ? -1 : 1;
        sound.play('flip', { volume: 0.55 });
        this.redrawAll();
      }
    }
  }

  private stepExpandCell(cell: 1 | 2, delta: number, p: ExpandPuzzle): void {
    if (cell === 1 && !this.term1Reached) return;
    if (cell === 2 && !this.term2Reached) return;
    this.activeCell = cell;
    if (cell === 1) {
      const len = p.magOptions1.length;
      this.magIdx1 = Phaser.Math.Clamp(this.magIdx1 + delta, 0, len - 1);
    } else {
      const len = p.magOptions2.length;
      this.magIdx2 = Phaser.Math.Clamp(this.magIdx2 + delta, 0, len - 1);
    }
    sound.play('tick', { volume: 0.5, rate: delta > 0 ? 1.15 : 0.9 });
    this.redrawAll();
  }

  private flipExpandSign(cell: 1 | 2): void {
    if (cell === 1 && !this.term1Reached) return;
    if (cell === 2 && !this.term2Reached) return;
    this.activeCell = cell;
    if (cell === 1) {
      this.sign1 = this.sign1 === 1 ? -1 : 1;
      this.signFlipFlash1 = 0.85;
    } else {
      this.sign2 = this.sign2 === 1 ? -1 : 1;
      this.signFlipFlash2 = 0.85;
    }
    sound.play('flip', { volume: 0.55 });
    this.redrawAll();
  }

  // ---------------------------------------------------------------------------
  // Responsive Layout
  // ---------------------------------------------------------------------------
  private layout(w: number, h: number): void {
    this.vw = Math.max(320, w);
    this.vh = Math.max(320, h);
    this.compact = this.vh < 500 || this.vw < 720;

    // Cover-scale background
    const bgScale = Math.max(this.vw / 2048, this.vh / 1024);
    this.bgImage.setPosition(this.vw / 2, this.vh / 2).setScale(bgScale);

    // Corner steam nozzles
    const nozzleScale = this.compact ? 0.24 : 0.34;
    const nOff = this.compact ? 26 : 38;
    this.nozzles[0].setPosition(nOff, nOff).setScale(nozzleScale);
    this.nozzles[1].setPosition(this.vw - nOff, nOff).setScale(nozzleScale);
    this.nozzles[2].setPosition(nOff, this.vh - nOff).setScale(nozzleScale);
    this.nozzles[3].setPosition(this.vw - nOff, this.vh - nOff).setScale(nozzleScale);

    // Workbench central geometry
    this.workbenchCenterX = this.vw / 2;
    const topHudH = this.compact ? 44 : 58;
    const specH = this.compact ? 40 : 54;
    const bottomH = this.compact ? 54 : 68;
    const usableTop = topHudH + specH + (this.compact ? 12 : 22);
    const usableBot = this.vh - bottomH - (this.compact ? 10 : 18);
    const usableH = Math.max(150, usableBot - usableTop);

    this.boxW = Math.min(this.vw - (this.compact ? 170 : 280), this.compact ? 460 : 620);
    this.boxW = Math.max(260, this.boxW);
    this.boxH = Math.min(usableH * 0.62, this.compact ? 128 : 200);

    if (this.currentPuzzle?.type === 'factor') {
      this.workbenchCenterY = usableTop + usableH * 0.38;
      this.railY = usableTop + usableH * 0.84;
      this.railLeft = this.workbenchCenterX - this.boxW * 0.42;
      this.railRight = this.workbenchCenterX + this.boxW * 0.28;
    } else {
      // Expand mode: rail sits cleanly above the area-model box
      this.railY = usableTop + usableH * 0.16;
      this.workbenchCenterY = usableTop + usableH * 0.62;
      this.railLeft = this.workbenchCenterX - this.boxW * 0.56;
      this.railRight = this.workbenchCenterX + this.boxW * 0.25;
    }

    this.redrawAll();
  }

  // ---------------------------------------------------------------------------
  // Per-Frame Update
  // ---------------------------------------------------------------------------
  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.updateSimulation(dt);
  }

  private updateSimulation(dt: number): void {
    this.animTime += dt;

    // Decay transient visual effects
    if (this.signFlipFlash1 > 0) this.signFlipFlash1 = Math.max(0, this.signFlipFlash1 - dt * 2.2);
    if (this.signFlipFlash2 > 0) this.signFlipFlash2 = Math.max(0, this.signFlipFlash2 - dt * 2.2);
    if (this.successFlash > 0) this.successFlash = Math.max(0, this.successFlash - dt * 1.8);
    if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    if (this.crackAlpha > 0 && !this.lockedTransition) {
      this.crackAlpha = Math.max(0, this.crackAlpha - dt * 0.45);
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) this.feedbackText = '';
    }

    // Clamp & beam smooth motion
    if (this.lockedTransition && this.pressure < 100) {
      this.clampOffset = Phaser.Math.Linear(this.clampOffset, -24, Math.min(1, dt * 14));
      if (this.successFlash < 0.55) {
        this.beamSlideX += dt * 900;
      }
    } else {
      const targetClamp =
        this.currentPuzzle?.type === 'factor' ? -this.puckProgress * 22 : 0;
      this.clampOffset = Phaser.Math.Linear(this.clampOffset, targetClamp, Math.min(1, dt * 10));
      this.beamSlideX = Phaser.Math.Linear(this.beamSlideX, 0, Math.min(1, dt * 12));
    }

    // Update holographic steam particles
    for (let i = this.steamParticles.length - 1; i >= 0; i--) {
      const p = this.steamParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.sprite.destroy();
        this.steamParticles.splice(i, 1);
        continue;
      }
      const prog = p.life / p.maxLife;
      p.sprite.x += p.vx * dt * (1 - prog * 0.5);
      p.sprite.y += p.vy * dt * (1 - prog * 0.5);
      p.sprite.setScale(Phaser.Math.Linear(p.startScale, p.endScale, prog));
      p.sprite.setAlpha((1 - prog) * 0.78);
    }

    this.drawAnimatedEffects();
  }

  // ---------------------------------------------------------------------------
  // Text Pool Helper
  // ---------------------------------------------------------------------------
  private getText(
    key: string,
    x: number,
    y: number,
    content: string,
    style: Phaser.Types.GameObjects.Text.TextStyle,
    depth = 15,
    originX = 0.5,
    originY = 0.5
  ): Phaser.GameObjects.Text {
    let txt = this.uiTexts.get(key);
    if (!txt) {
      txt = this.add.text(x, y, content, style).setDepth(depth).setOrigin(originX, originY);
      this.uiTexts.set(key, txt);
    } else {
      txt.setPosition(x, y);
      txt.setText(content);
      txt.setStyle(style);
      txt.setDepth(depth);
      txt.setOrigin(originX, originY);
      txt.setVisible(true);
    }
    return txt;
  }

  private hideAllTexts(): void {
    for (const txt of this.uiTexts.values()) {
      txt.setVisible(false);
    }
  }

  private addHit(id: string, x: number, y: number, w: number, h: number, onClick: () => void): void {
    this.hitRegions.push({ id, x, y, w, h, onClick });
  }

  // ---------------------------------------------------------------------------
  // Full UI & Workbench Render
  // ---------------------------------------------------------------------------
  private redrawAll(): void {
    // Re-sync railY/workbenchCenterY if puzzle type switched
    const topHudH = this.compact ? 44 : 58;
    const specH = this.compact ? 40 : 54;
    const bottomH = this.compact ? 54 : 68;
    const usableTop = topHudH + specH + (this.compact ? 12 : 22);
    const usableBot = this.vh - bottomH - (this.compact ? 10 : 18);
    const usableH = Math.max(150, usableBot - usableTop);

    if (this.currentPuzzle?.type === 'factor') {
      this.workbenchCenterY = usableTop + usableH * 0.37;
      this.railY = usableTop + usableH * 0.84;
      this.railLeft = this.workbenchCenterX - this.boxW * 0.44;
      this.railRight = this.workbenchCenterX + this.boxW * 0.24;
    } else {
      this.railY = usableTop + usableH * 0.15;
      this.workbenchCenterY = usableTop + usableH * 0.62;
      this.railLeft = this.workbenchCenterX - this.boxW * 0.58;
      this.railRight = this.workbenchCenterX + this.boxW * 0.25;
    }

    this.hitRegions = [];
    this.hideAllTexts();
    this.workbenchGfx.clear();
    this.hudGfx.clear();
    this.overlayGfx.clear();

    // Position live press hardware (visible in title background & gameplay!)
    this.positionHardware();

    if (this.screenState === 'playing' && this.currentPuzzle) {
      this.puckSprite.setVisible(true);
      this.drawTopHud(topHudH);
      this.drawSpecBanner(topHudH, specH);
      if (this.currentPuzzle.type === 'expand') {
        this.drawExpandWorkbench(this.currentPuzzle);
      } else {
        this.drawFactorWorkbench(this.currentPuzzle);
      }
      this.drawBottomActionBar(bottomH);
    } else if (this.screenState === 'title') {
      this.puckSprite.setVisible(false);
      this.drawTitleOverlay();
    } else if (this.screenState === 'gameover') {
      this.puckSprite.setVisible(false);
      this.drawTopHud(topHudH);
      this.drawGameOverOverlay();
    }

    this.drawAnimatedEffects();
  }

  private positionHardware(): void {
    const shakeX = this.shakeTimer > 0 ? Math.sin(this.animTime * 70) * 6 * (this.shakeTimer / 0.36) : 0;
    const shakeY = this.shakeTimer > 0 ? Math.cos(this.animTime * 62) * 4 * (this.shakeTimer / 0.36) : 0;
    const cx = this.workbenchCenterX + shakeX;
    const cy = this.workbenchCenterY + shakeY;

    // Beam truss behind the area-model cells
    const beamScaleX = (this.boxW * 1.04) / 512;
    const beamScaleY = Math.min(beamScaleX * 1.25, (this.boxH * 0.95) / 140);
    this.beamSprite
      .setPosition(cx + this.beamSlideX, cy)
      .setScale(beamScaleX, beamScaleY)
      .setAlpha(this.screenState === 'title' ? 0.55 : 0.88);

    // Metallic hydraulic clamp brackets flanking the box
    const clampScale = (this.boxH * 1.08) / 248;
    const halfW = this.boxW / 2 + (this.compact ? 22 : 34) + this.clampOffset;
    this.clampLeft.setPosition(cx - halfW, cy).setScale(clampScale);
    this.clampRight.setPosition(cx + halfW, cy).setScale(clampScale);

    // Multiplier / GCF puck on the rail
    const puckX = Phaser.Math.Linear(this.railLeft, this.railRight, this.puckProgress);
    const puckScale = this.compact ? 0.22 : 0.28;
    this.puckSprite.setPosition(puckX, this.railY).setScale(puckScale);
  }

  private drawTopHud(topH: number): void {
    const g = this.hudGfx;
    const padX = this.compact ? 64 : 88;

    // Sleek dark-navy translucent HUD strip
    g.fillStyle(0x061322, 0.88);
    g.fillRect(0, 0, this.vw, topH);
    g.lineStyle(1.5, 0x22d3ee, 0.45);
    g.lineBetween(0, topH, this.vw, topH);

    // Left: Order number + Mode pill
    const orderStr = `ORDER #${String(this.orderNumber).padStart(2, '0')}`;
    const modeStr =
      this.currentPuzzle?.type === 'factor' ? 'COMPRESS GCF' : 'UNFOLD SPEC';
    const modeCol = this.currentPuzzle?.type === 'factor' ? 0x38bdf8 : 0x22d3ee;

    this.getText(
      'hud_order',
      padX,
      topH / 2,
      orderStr,
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '14px' : '17px',
        color: '#e0f2fe',
      },
      16,
      0,
      0.5
    );

    const pillX = padX + (this.compact ? 94 : 118);
    const pillW = this.compact ? 104 : 126;
    const pillH = this.compact ? 22 : 26;
    g.fillStyle(modeCol, 0.16);
    g.fillRoundedRect(pillX, topH / 2 - pillH / 2, pillW, pillH, 5);
    g.lineStyle(1.2, modeCol, 0.8);
    g.strokeRoundedRect(pillX, topH / 2 - pillH / 2, pillW, pillH, 5);

    this.getText(
      'hud_mode',
      pillX + pillW / 2,
      topH / 2,
      modeStr,
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '11px' : '13px',
        color: '#67e8f9',
      },
      16
    );

    // Center-Right Stats: Shipped & Score
    const statsX = this.vw * 0.5;
    const statText = this.compact
      ? `SHIPPED ${this.shipped}  •  SCORE ${this.score}`
      : `SHIPPED: ${this.shipped}   •   SCORE: ${this.score}   •   STREAK ×${Math.max(1, this.streak)}`;
    this.getText(
      'hud_stats',
      statsX,
      topH / 2,
      statText,
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '12px' : '15px',
        color: '#bae6fd',
      },
      16
    );

    // Right: Pressure Gauge + Mute Button
    const muteSize = this.compact ? 32 : 36;
    const muteX = this.vw - padX - muteSize;
    const muteY = topH / 2 - muteSize / 2;

    g.fillStyle(0x0f253d, 0.92);
    g.fillRoundedRect(muteX, muteY, muteSize, muteSize, 6);
    g.lineStyle(1.2, 0x38bdf8, 0.65);
    g.strokeRoundedRect(muteX, muteY, muteSize, muteSize, 6);

    this.getText(
      'hud_mute',
      muteX + muteSize / 2,
      topH / 2,
      sound.isMuted() ? 'MUTE' : 'SFX',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '10px' : '11px',
        color: sound.isMuted() ? '#fb7185' : '#67e8f9',
      },
      16
    );

    this.addHit('btn_mute', muteX - 6, muteY - 6, muteSize + 12, muteSize + 12, () => {
      sound.toggleMute();
    });

    // Pressure Gauge to left of mute button
    const gaugeW = this.compact ? 96 : 138;
    const gaugeH = this.compact ? 14 : 18;
    const gaugeX = muteX - gaugeW - (this.compact ? 10 : 16);
    const gaugeY = topH / 2 - gaugeH / 2 + (this.compact ? 4 : 5);

    this.getText(
      'hud_press_lbl',
      gaugeX,
      gaugeY - (this.compact ? 9 : 11),
      `PRESSURE ${Math.round(this.pressure)}%`,
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '10px' : '11px',
        color: this.pressure >= 67 ? '#fb7185' : this.pressure >= 34 ? '#fbbf24' : '#7dd3fc',
      },
      16,
      0,
      0.5
    );

    g.fillStyle(0x09192b, 1);
    g.fillRoundedRect(gaugeX, gaugeY, gaugeW, gaugeH, 4);
    const fillRatio = Phaser.Math.Clamp(this.pressure / 100, 0, 1);
    if (fillRatio > 0) {
      const pColor = this.pressure >= 67 ? 0xf43f5e : this.pressure >= 34 ? 0xf59e0b : 0x22d3ee;
      g.fillStyle(pColor, 0.92);
      g.fillRoundedRect(gaugeX + 2, gaugeY + 2, (gaugeW - 4) * fillRatio, gaugeH - 4, 3);
    }
    g.lineStyle(1.2, 0x38bdf8, 0.65);
    g.strokeRoundedRect(gaugeX, gaugeY, gaugeW, gaugeH, 4);
    // 3 segment dividers
    g.lineStyle(1, 0x061322, 0.85);
    g.lineBetween(gaugeX + gaugeW / 3, gaugeY, gaugeX + gaugeW / 3, gaugeY + gaugeH);
    g.lineBetween(gaugeX + (gaugeW * 2) / 3, gaugeY, gaugeX + (gaugeW * 2) / 3, gaugeY + gaugeH);
  }

  private drawSpecBanner(topH: number, specH: number): void {
    if (!this.currentPuzzle) return;
    const g = this.workbenchGfx;
    const cy = topH + specH / 2 + (this.compact ? 6 : 10);
    const plateW = Math.min(this.vw - 120, this.compact ? 420 : 560);

    g.fillStyle(0x08192c, 0.9);
    g.fillRoundedRect(this.vw / 2 - plateW / 2, cy - specH / 2, plateW, specH, 8);
    g.lineStyle(1.5, 0x22d3ee, 0.7);
    g.strokeRoundedRect(this.vw / 2 - plateW / 2, cy - specH / 2, plateW, specH, 8);

    const directive =
      this.currentPuzzle.type === 'expand'
        ? 'UNFOLD SPEC:'
        : 'FACTOR GCF:';
    this.getText(
      'spec_dir',
      this.vw / 2 - plateW / 2 + 16,
      cy,
      directive,
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '12px' : '15px',
        color: '#7dd3fc',
      },
      16,
      0,
      0.5
    );

    this.getText(
      'spec_expr',
      this.vw / 2 + (this.compact ? 36 : 48),
      cy,
      this.currentPuzzle.label,
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '20px' : '28px',
        color: '#f0f9ff',
      },
      16
    );
  }

  private drawExpandWorkbench(p: ExpandPuzzle): void {
    const g = this.workbenchGfx;
    const cx = this.workbenchCenterX;
    const cy = this.workbenchCenterY;
    const halfW = this.boxW / 2;
    const halfH = this.boxH / 2;
    const cellW = this.boxW / 2;
    const cell1X = cx - cellW / 2;
    const cell2X = cx + cellW / 2;

    // 1. Multiplier Rail Track
    g.fillStyle(0x071525, 0.92);
    g.fillRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);
    g.lineStyle(1.5, 0x22d3ee, 0.55);
    g.strokeRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);

    // Active progress glow along rail
    const puckX = Phaser.Math.Linear(this.railLeft, this.railRight, this.puckProgress);
    g.fillStyle(0x22d3ee, 0.35);
    g.fillRoundedRect(this.railLeft - 14, this.railY - 5, Math.max(12, puckX - this.railLeft + 14), 10, 5);

    // Rail target notches above Cell 1 and Cell 2
    const notch1X = Phaser.Math.Linear(this.railLeft, this.railRight, 0.48);
    const notch2X = Phaser.Math.Linear(this.railLeft, this.railRight, 0.95);
    g.fillStyle(this.term1Reached ? 0x22d3ee : 0x334155, 1);
    g.fillCircle(notch1X, this.railY, 6);
    g.fillStyle(this.term2Reached ? 0x22d3ee : 0x334155, 1);
    g.fillCircle(notch2X, this.railY, 6);

    // Multiplier value printed cleanly over the puck
    this.getText(
      'puck_val',
      puckX,
      this.railY,
      ratFormat(p.multiplier),
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '15px' : '19px',
        color: '#ffffff',
        stroke: '#041221',
        strokeThickness: 4,
      },
      15
    );

    // Quick-tap target on rail right side for easy click-to-distribute
    if (!this.term2Reached) {
      this.getText(
        'rail_cue',
        this.railRight + (this.compact ? 34 : 46),
        this.railY,
        'SLIDE ➔',
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '11px' : '13px',
          color: '#38e8ff',
        },
        15,
        0,
        0.5
      );
    }

    // 2. Crisp Neon-Blue Distributive Arcs from Multiplier Dock to Cell 1 & Cell 2
    const dockX = this.railLeft;
    const dockY = this.railY + 18;
    const boxTopY = cy - halfH;

    if (this.term1Reached) {
      this.drawNeonArc(g, dockX, dockY, cell1X, boxTopY + 4, 0x22d3ee, this.signFlipFlash1 > 0);
    }
    if (this.term2Reached) {
      this.drawNeonArc(g, dockX, dockY, cell2X, boxTopY + 4, 0x38bdf8, this.signFlipFlash2 > 0);
    }

    // 3. Area-Model 2-Cell Box Frame
    g.fillStyle(0x071525, 0.84);
    g.fillRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
    g.lineStyle(2, 0x22d3ee, 0.78);
    g.strokeRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
    // Center divider
    g.lineStyle(1.5, 0x22d3ee, 0.45);
    g.lineBetween(cx, cy - halfH + 8, cx, cy + halfH - 8);

    // Highlight active cell border
    const actLeft = this.activeCell === 1 ? cx - halfW + 4 : cx + 4;
    g.lineStyle(2, 0x67e8f9, 0.55);
    g.strokeRoundedRect(actLeft, cy - halfH + 4, cellW - 8, this.boxH - 8, 7);

    // 4. Render Term 1 & Term 2 Cells
    const { xVal, cVal } = this.getExpandSelectedTerms(p);
    this.drawExpandCell(1, cell1X, cy, cellW, this.boxH, p.multiplier, p.innerX, xVal, this.term1Reached, this.signFlipFlash1, p);
    this.drawExpandCell(2, cell2X, cy, cellW, this.boxH, p.multiplier, p.innerC, cVal, this.term2Reached, this.signFlipFlash2, p);

    // 5. First-puzzle unobtrusive visual cue
    if (!this.hintDismissedExpand && this.orderNumber === 1) {
      this.getText(
        'hint_banner',
        cx,
        cy + halfH + (this.compact ? 14 : 20),
        'DRAG PUCK ACROSS BOTH TERMS  •  CALIBRATE SIGN & VALUE  •  PRESS LOCK BEAM',
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '11px' : '13px',
          color: '#7dd3fc',
        },
        16
      );
    }
  }

  private drawExpandCell(
    cellIdx: 1 | 2,
    cellX: number,
    cy: number,
    cellW: number,
    boxH: number,
    mult: Rat,
    innerTerm: Rat,
    selectedVal: Rat,
    reached: boolean,
    flipFlash: number,
    p: ExpandPuzzle
  ): void {
    const g = this.workbenchGfx;
    const isX = cellIdx === 1;
    const innerLabel = isX ? formatXTerm(innerTerm) : formatConstTerm(innerTerm, true);
    const topY = cy - boxH / 2 + (this.compact ? 18 : 26);

    // Top inner term header
    const multPrompt = reached
      ? `${ratFormat(mult)} · (${innerLabel})`
      : `TERM ${cellIdx}:  ${innerLabel}`;
    this.getText(
      `cell_top_${cellIdx}`,
      cellX,
      topY,
      multPrompt,
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '12px' : '15px',
        color: reached ? '#7dd3fc' : '#64748b',
      },
      16
    );

    // Sign flip callout badge if outer multiplier is negative and cell reached
    if (reached && mult.n < 0) {
      const badgeColor = flipFlash > 0 ? '#fde047' : '#38bdf8';
      this.getText(
        `cell_flip_${cellIdx}`,
        cellX,
        topY + (this.compact ? 15 : 21),
        innerTerm.n < 0 ? 'SIGN FLIP: (−)×(−) = (+)' : 'SIGN FLIP: (−)×(+) = (−)',
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '10px' : '12px',
          color: badgeColor,
        },
        16
      );
    }

    // Center live output value
    const outStr = reached
      ? isX
        ? formatXTerm(selectedVal, false)
        : formatConstTerm(selectedVal, true)
      : '— LOCKED —';

    this.getText(
      `cell_val_${cellIdx}`,
      cellX,
      cy + (this.compact ? 2 : 4),
      outStr,
      {
        fontFamily: 'SpaceMono',
        fontSize: reached ? (this.compact ? '24px' : '34px') : this.compact ? '13px' : '16px',
        color: reached ? (flipFlash > 0 ? '#fde047' : '#e0f2fe') : '#475569',
      },
      16
    );

    // Bottom tactile calibration buttons: [ ± ]  [ ◀ ]  [ ▶ ]
    const btnY = cy + boxH / 2 - (this.compact ? 24 : 32);
    const btnH = this.compact ? 30 : 38;
    const btnW = this.compact ? 46 : 56;
    const gap = this.compact ? 8 : 12;
    const totalW = btnW * 3 + gap * 2;
    const startX = cellX - totalW / 2;

    const alpha = reached ? 1 : 0.3;
    const btns: Array<{ label: string; key: string; col: number; fn: () => void }> = [
      {
        label: '±',
        key: `btn_sign_${cellIdx}`,
        col: 0x0ea5e9,
        fn: () => this.flipExpandSign(cellIdx),
      },
      {
        label: '◀',
        key: `btn_dec_${cellIdx}`,
        col: 0x1e3a5f,
        fn: () => this.stepExpandCell(cellIdx, -1, p),
      },
      {
        label: '▶',
        key: `btn_inc_${cellIdx}`,
        col: 0x1e3a5f,
        fn: () => this.stepExpandCell(cellIdx, 1, p),
      },
    ];

    btns.forEach((b, idx) => {
      const bx = startX + idx * (btnW + gap);
      const by = btnY - btnH / 2;
      g.fillStyle(b.col, reached ? 0.35 : 0.14);
      g.fillRoundedRect(bx, by, btnW, btnH, 6);
      g.lineStyle(1.4, 0x38bdf8, 0.8 * alpha);
      g.strokeRoundedRect(bx, by, btnW, btnH, 6);

      this.getText(
        b.key,
        bx + btnW / 2,
        btnY,
        b.label,
        {
          fontFamily: 'SpaceMono',
          fontSize: this.compact ? '15px' : '18px',
          color: reached ? '#f0f9ff' : '#475569',
        },
        16
      );

      if (reached) {
        // Generous 44px minimum tap hit zone
        const pad = Math.max(0, (44 - btnH) / 2);
        this.addHit(b.key, bx, by - pad, btnW, btnH + pad * 2, b.fn);
      }
    });
  }

  private drawFactorWorkbench(p: FactorPuzzle): void {
    const g = this.workbenchGfx;
    const cx = this.workbenchCenterX;
    const cy = this.workbenchCenterY;
    const halfW = this.boxW / 2;
    const halfH = this.boxH / 2;
    const extracted = this.getFactorExtracted(p);
    const evalRes = evaluateFactorAttempt(p, extracted);

    // 1. Area-Model Box (Compressed inside metallic clamps)
    g.fillStyle(0x071525, 0.84);
    g.fillRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
    const borderColor = evalRes.valid
      ? 0x4ade80
      : evalRes.reason === 'not_divisible'
        ? 0xf59e0b
        : 0x22d3ee;
    g.lineStyle(2, borderColor, 0.85);
    g.strokeRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
    g.lineStyle(1.5, borderColor, 0.4);
    g.lineBetween(cx, cy - halfH + 8, cx, cy + halfH - 8);

    // 2. Extracted GCF holographic badge cleanly to the left of the left clamp
    const gcfX = cx - halfW - (this.compact ? 98 : 146);
    const gcfW = this.compact ? 64 : 84;
    const gcfH = this.compact ? 54 : 70;
    g.fillStyle(0x082038, 0.94);
    g.fillRoundedRect(gcfX - gcfW / 2, cy - gcfH / 2, gcfW, gcfH, 8);
    g.lineStyle(2, borderColor, 0.9);
    g.strokeRoundedRect(gcfX - gcfW / 2, cy - gcfH / 2, gcfW, gcfH, 8);

    this.getText(
      'fac_gcf_lbl',
      gcfX,
      cy - gcfH / 2 + (this.compact ? 12 : 15),
      'GCF',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '10px' : '12px',
        color: '#7dd3fc',
      },
      16
    );
    this.getText(
      'fac_gcf_val',
      gcfX,
      cy + (this.compact ? 7 : 9),
      ratFormat(extracted),
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '20px' : '26px',
        color: evalRes.valid ? '#4ade80' : '#f0f9ff',
      },
      16
    );

    // Extraction arcs pulling from Cell 1 & Cell 2 into GCF badge
    const cellW = this.boxW / 2;
    const cell1X = cx - cellW / 2;
    const cell2X = cx + cellW / 2;
    if (this.factorIdx > 0) {
      this.drawNeonArc(g, cell1X, cy - halfH + 4, gcfX, cy - gcfH / 2 - 2, borderColor, false);
      this.drawNeonArc(g, cell2X, cy - halfH + 4, gcfX, cy - gcfH / 2 - 2, borderColor, false);
    }

    // 3. Cell 1 & Cell 2 live divided terms
    const drawFactorCell = (idx: 1 | 2, cellX: number, orig: Rat, inner: Rat, isX: boolean) => {
      const origStr = isX ? formatXTerm(orig) : formatConstTerm(orig, true);
      const innerStr = isX ? formatXTerm(inner) : formatConstTerm(inner, true);
      const cleanInt = inner.d === 1;

      this.getText(
        `fac_orig_${idx}`,
        cellX,
        cy - halfH + (this.compact ? 22 : 30),
        `${origStr}  ÷  (${ratFormat(extracted)})`,
        {
          fontFamily: 'SpaceMono',
          fontSize: this.compact ? '12px' : '15px',
          color: '#7dd3fc',
        },
        16
      );

      this.getText(
        `fac_res_${idx}`,
        cellX,
        cy + (this.compact ? 6 : 8),
        innerStr,
        {
          fontFamily: 'SpaceMono',
          fontSize: this.compact ? '26px' : '36px',
          color: evalRes.valid ? '#86efac' : cleanInt ? '#e0f2fe' : '#fbbf24',
        },
        16
      );

      this.getText(
        `fac_stat_${idx}`,
        cellX,
        cy + halfH - (this.compact ? 16 : 22),
        cleanInt ? 'CLEAN INTEGER STRUT' : 'FRACTIONAL REMAINDER',
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '10px' : '12px',
          color: cleanInt ? '#38bdf8' : '#f59e0b',
        },
        16
      );
    };

    drawFactorCell(1, cell1X, p.origX, evalRes.innerX, true);
    drawFactorCell(2, cell2X, p.origC, evalRes.innerC, false);

    // 4. Interactive GCF Extractor Slider Rail + Sign Flip Button
    g.fillStyle(0x071525, 0.92);
    g.fillRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);
    g.lineStyle(1.5, 0x22d3ee, 0.55);
    g.strokeRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);

    const count = p.candidateMagnitudes.length;
    p.candidateMagnitudes.forEach((cand, idx) => {
      const t = idx / Math.max(1, count - 1);
      const nx = Phaser.Math.Linear(this.railLeft, this.railRight, t);
      const selected = idx === this.factorIdx;
      g.fillStyle(selected ? 0x22d3ee : 0x334155, 1);
      g.fillCircle(nx, this.railY, selected ? 7 : 5);

      const candLabel = `${this.factorSign < 0 ? '−' : ''}${ratMagFormat(cand)}`;
      this.getText(
        `fac_notch_${idx}`,
        nx,
        this.railY + (this.compact ? 22 : 28),
        candLabel,
        {
          fontFamily: 'SpaceMono',
          fontSize: this.compact ? '12px' : '14px',
          color: selected ? '#67e8f9' : '#94a3b8',
        },
        16
      );

      // Direct tap on notch
      this.addHit(`fac_notch_${idx}`, nx - 24, this.railY - 22, 48, 56, () => {
        if (this.factorIdx !== idx) {
          this.factorIdx = idx;
          this.puckProgress = t;
          this.hintDismissedFactor = true;
          sound.play('tick', { volume: 0.55, rate: 0.9 + idx * 0.12 });
        }
      });
    });

    // Puck label
    const puckX = Phaser.Math.Linear(this.railLeft, this.railRight, this.puckProgress);
    this.getText(
      'puck_val',
      puckX,
      this.railY,
      ratFormat(extracted),
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '14px' : '18px',
        color: '#ffffff',
        stroke: '#041221',
        strokeThickness: 4,
      },
      15
    );

    // Sign Toggle button to the right of the GCF rail
    const sBtnW = this.compact ? 84 : 104;
    const sBtnH = this.compact ? 36 : 42;
    const sBtnX = this.railRight + (this.compact ? 34 : 46);
    const sBtnY = this.railY - sBtnH / 2;

    g.fillStyle(0x0ea5e9, 0.28);
    g.fillRoundedRect(sBtnX, sBtnY, sBtnW, sBtnH, 7);
    g.lineStyle(1.5, 0x38bdf8, 0.85);
    g.strokeRoundedRect(sBtnX, sBtnY, sBtnW, sBtnH, 7);

    this.getText(
      'fac_sign_btn',
      sBtnX + sBtnW / 2,
      this.railY,
      `± SIGN (${this.factorSign < 0 ? '−' : '+'})`,
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '11px' : '13px',
        color: '#e0f2fe',
      },
      16
    );
    this.addHit('fac_sign_btn', sBtnX, sBtnY - 4, sBtnW, sBtnH + 8, () => {
      this.factorSign = this.factorSign === 1 ? -1 : 1;
      sound.play('flip', { volume: 0.55 });
    });

    // First factor puzzle cue
    if (!this.hintDismissedFactor) {
      this.getText(
        'hint_banner',
        cx,
        this.railY - (this.compact ? 26 : 34),
        'SLIDE PUCK TO PULL OUT THE GREATEST COMMON FACTOR  •  THEN COMPRESS & SHIP',
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '11px' : '13px',
          color: '#7dd3fc',
        },
        16
      );
    }
  }

  private drawNeonArc(
    g: Phaser.GameObjects.Graphics,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: number,
    highlight: boolean
  ): void {
    const midX = (x0 + x1) / 2;
    const archY = Math.min(y0, y1) - (this.compact ? 22 : 34);
    const curve = new Phaser.Curves.QuadraticBezier(
      new Phaser.Math.Vector2(x0, y0),
      new Phaser.Math.Vector2(midX, archY),
      new Phaser.Math.Vector2(x1, y1)
    );
    const pts = curve.getPoints(20);
    // Outer soft glow
    g.lineStyle(highlight ? 8 : 6, highlight ? 0xfde047 : color, 0.24);
    g.strokePoints(pts, false);
    // Crisp inner neon core
    g.lineStyle(2.4, highlight ? 0xfef08a : 0x7dd3fc, 0.95);
    g.strokePoints(pts, false);
    // Target terminal dot
    g.fillStyle(highlight ? 0xfde047 : 0x67e8f9, 1);
    g.fillCircle(x1, y1, 4.5);
  }

  private drawBottomActionBar(bottomH: number): void {
    if (!this.currentPuzzle) return;
    const g = this.hudGfx;
    const barY = this.vh - bottomH;
    const padX = this.compact ? 64 : 88;

    g.fillStyle(0x061322, 0.9);
    g.fillRect(0, barY, this.vw, bottomH);
    g.lineStyle(1.5, 0x22d3ee, 0.45);
    g.lineBetween(0, barY, this.vw, barY);

    // Live expression readout plate
    let previewStr = '';
    if (this.currentPuzzle.type === 'expand') {
      const { xVal, cVal } = this.getExpandSelectedTerms(this.currentPuzzle);
      const t1 = this.term1Reached ? formatXTerm(xVal, false) : '?x';
      const t2 = this.term2Reached
        ? cVal.n < 0
          ? ` − ${ratMagFormat(cVal)}`
          : ` + ${ratMagFormat(cVal)}`
        : ' + ?';
      previewStr = `RESULT:  ${t1}${t2}`;
    } else {
      const ext = this.getFactorExtracted(this.currentPuzzle);
      const evalRes = evaluateFactorAttempt(this.currentPuzzle, ext);
      previewStr = `PACKED:  ${formatFactoredExpr(ext, evalRes.innerX, evalRes.innerC)}`;
    }

    this.getText(
      'bottom_preview',
      padX,
      barY + bottomH / 2,
      previewStr,
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '16px' : '22px',
        color: '#e0f2fe',
      },
      16,
      0,
      0.5
    );

    // Primary Hydraulic Lock / Compress CTA button
    const btnW = this.compact ? 156 : 210;
    const btnH = this.compact ? 38 : 46;
    const btnX = this.vw - padX - btnW;
    const btnY = barY + (bottomH - btnH) / 2;

    g.fillStyle(0x0891b2, 0.92);
    g.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
    g.lineStyle(2, 0x67e8f9, 1);
    g.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);

    const ctaLabel = this.currentPuzzle.type === 'expand' ? 'LOCK BEAM' : 'COMPRESS & SHIP';
    this.getText(
      'btn_lock_lbl',
      btnX + btnW / 2,
      btnY + btnH / 2,
      ctaLabel,
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '14px' : '17px',
        color: '#ffffff',
      },
      16
    );

    this.addHit('btn_lock', btnX, btnY - 4, btnW, btnH + 8, () => {
      this.submitPress();
    });
  }

  // ---------------------------------------------------------------------------
  // Title & Game Over Overlays (Diegetic Dark-Blueprint CAD Framing)
  // ---------------------------------------------------------------------------
  private drawTitleOverlay(): void {
    const g = this.overlayGfx;
    // Subtle dark vignette so live animated CAD workbench shines through
    g.fillStyle(0x040d18, 0.62);
    g.fillRect(0, 0, this.vw, this.vh);

    const cardW = Math.min(this.vw - 40, this.compact ? 480 : 600);
    const cardH = Math.min(this.vh - 36, this.compact ? 310 : 390);
    const cx = this.vw / 2;
    const cy = this.vh / 2;
    const left = cx - cardW / 2;
    const top = cy - cardH / 2;

    g.fillStyle(0x071525, 0.94);
    g.fillRoundedRect(left, top, cardW, cardH, 12);
    g.lineStyle(2, 0x22d3ee, 0.85);
    g.strokeRoundedRect(left, top, cardW, cardH, 12);
    // Technical corner accent brackets
    g.lineStyle(3, 0x67e8f9, 1);
    const cl = 18;
    g.lineBetween(left, top + cl, left, top);
    g.lineBetween(left, top, left + cl, top);
    g.lineBetween(left + cardW - cl, top, left + cardW, top);
    g.lineBetween(left + cardW, top, left + cardW, top + cl);
    g.lineBetween(left, top + cardH - cl, left, top + cardH);
    g.lineBetween(left, top + cardH, left + cl, top + cardH);
    g.lineBetween(left + cardW - cl, top + cardH, left + cardW, top + cardH);
    g.lineBetween(left + cardW, top + cardH, left + cardW, top + cardH - cl);

    this.getText(
      'title_kicker',
      cx,
      top + (this.compact ? 32 : 44),
      'STRUCTURAL CAD FACTORY  •  GRADE 7 MATH',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '11px' : '13px',
        color: '#38bdf8',
      },
      26
    );

    this.getText(
      'title_main',
      cx,
      top + (this.compact ? 68 : 92),
      'LINEAR BLUEPRINT PRESS',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '28px' : '40px',
        color: '#f0f9ff',
      },
      26
    );

    this.getText(
      'title_desc',
      cx,
      top + (this.compact ? 108 : 144),
      'Unfold factored beam specs with distributive arcs or pull the\nGreatest Common Factor to compress girders for shipping.',
      {
        fontFamily: 'ChakraPetch',
        fontSize: this.compact ? '13px' : '16px',
        color: '#bae6fd',
        align: 'center',
      },
      26
    );

    // Mode Selector Pills
    const modes: Array<{ id: ShiftMode; label: string }> = [
      { id: 'mixed', label: 'MIXED SHIFT' },
      { id: 'expand', label: 'EXPAND ONLY' },
      { id: 'factor', label: 'FACTOR ONLY' },
    ];
    const pillW = this.compact ? 124 : 152;
    const pillH = this.compact ? 34 : 38;
    const pillGap = 12;
    const rowW = pillW * 3 + pillGap * 2;
    const rowX = cx - rowW / 2;
    const pillY = top + (this.compact ? 148 : 196);

    modes.forEach((m, idx) => {
      const px = rowX + idx * (pillW + pillGap);
      const active = this.shiftMode === m.id;
      g.fillStyle(active ? 0x0891b2 : 0x0f253d, active ? 0.85 : 0.75);
      g.fillRoundedRect(px, pillY, pillW, pillH, 6);
      g.lineStyle(1.5, active ? 0x67e8f9 : 0x334155, 1);
      g.strokeRoundedRect(px, pillY, pillW, pillH, 6);

      this.getText(
        `mode_${m.id}`,
        px + pillW / 2,
        pillY + pillH / 2,
        m.label,
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '12px' : '14px',
          color: active ? '#ffffff' : '#94a3b8',
        },
        26
      );

      this.addHit(`mode_${m.id}`, px, pillY - 4, pillW, pillH + 8, () => {
        this.shiftMode = m.id;
        sound.play('tick', { volume: 0.45 });
      });
    });

    // Best record telemetry if player has played before
    if (this.saveData.highScore > 0) {
      this.getText(
        'title_record',
        cx,
        pillY + pillH + (this.compact ? 18 : 24),
        `BEST SHIFT: ${this.saveData.highScore} PTS  •  ${this.saveData.bestShipped} BEAMS SHIPPED`,
        {
          fontFamily: 'SpaceMono',
          fontSize: this.compact ? '11px' : '13px',
          color: '#67e8f9',
        },
        26
      );
    }

    // Primary START SHIFT CTA
    const btnW = this.compact ? 220 : 260;
    const btnH = this.compact ? 46 : 54;
    const btnX = cx - btnW / 2;
    const btnY = top + cardH - btnH - (this.compact ? 22 : 30);

    g.fillStyle(0x06b6d4, 0.95);
    g.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
    g.lineStyle(2, 0xa5f3fc, 1);
    g.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);

    this.getText(
      'btn_start_lbl',
      cx,
      btnY + btnH / 2,
      'START SHIFT',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '18px' : '22px',
        color: '#041221',
      },
      26
    );

    this.addHit('btn_start', btnX, btnY, btnW, btnH, () => {
      this.startShift();
    });
  }

  private drawGameOverOverlay(): void {
    const g = this.overlayGfx;
    g.fillStyle(0x040d18, 0.78);
    g.fillRect(0, 0, this.vw, this.vh);

    const cardW = Math.min(this.vw - 40, this.compact ? 440 : 520);
    const cardH = Math.min(this.vh - 40, this.compact ? 270 : 340);
    const cx = this.vw / 2;
    const cy = this.vh / 2;
    const left = cx - cardW / 2;
    const top = cy - cardH / 2;

    g.fillStyle(0x091728, 0.96);
    g.fillRoundedRect(left, top, cardW, cardH, 12);
    g.lineStyle(2, 0xf43f5e, 0.9);
    g.strokeRoundedRect(left, top, cardW, cardH, 12);

    this.getText(
      'go_kicker',
      cx,
      top + (this.compact ? 30 : 40),
      'PRESSURE OVERLOAD  •  STEAM VENTED',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '12px' : '14px',
        color: '#fb7185',
      },
      26
    );

    this.getText(
      'go_title',
      cx,
      top + (this.compact ? 64 : 84),
      'SHIFT COMPLETE',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '28px' : '38px',
        color: '#f0f9ff',
      },
      26
    );

    this.getText(
      'go_stats',
      cx,
      top + (this.compact ? 128 : 162),
      `BEAMS SHIPPED:  ${this.shipped}\nFINAL SCORE:  ${this.score}\nBEST SCORE:  ${this.saveData.highScore}   •   MAX STREAK: ×${this.maxStreak}`,
      {
        fontFamily: 'SpaceMono',
        fontSize: this.compact ? '14px' : '17px',
        color: '#bae6fd',
        align: 'center',
        lineSpacing: 8,
      },
      26
    );

    const btnW = this.compact ? 200 : 240;
    const btnH = this.compact ? 44 : 52;
    const btnX = cx - btnW / 2;
    const btnY = top + cardH - btnH - (this.compact ? 22 : 28);

    g.fillStyle(0x06b6d4, 0.95);
    g.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
    g.lineStyle(2, 0xa5f3fc, 1);
    g.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);

    this.getText(
      'go_restart_lbl',
      cx,
      btnY + btnH / 2,
      'NEW SHIFT',
      {
        fontFamily: 'ChakraPetch',
        fontStyle: 'bold',
        fontSize: this.compact ? '17px' : '20px',
        color: '#041221',
      },
      26
    );

    this.addHit('btn_restart', btnX, btnY, btnW, btnH, () => {
      this.startShift();
    });
  }

  // ---------------------------------------------------------------------------
  // Per-Frame Animated Overlay (Scanlines, Cracks, Feedback Banner, Hardware Motion)
  // ---------------------------------------------------------------------------
  private drawAnimatedEffects(): void {
    this.positionHardware();

    // Subtle animated blueprint scanline
    this.bgOverlayGfx.clear();
    const scanY = ((this.animTime * 48) % (this.vh + 80)) - 40;
    this.bgOverlayGfx.fillStyle(0x22d3ee, 0.045);
    this.bgOverlayGfx.fillRect(0, scanY, this.vw, 24);
    this.bgOverlayGfx.lineStyle(1, 0x22d3ee, 0.14);
    this.bgOverlayGfx.lineBetween(0, scanY + 12, this.vw, scanY + 12);

    // Success flash pulse
    if (this.successFlash > 0) {
      this.bgOverlayGfx.fillStyle(0x22d3ee, this.successFlash * 0.18);
      this.bgOverlayGfx.fillRect(0, 0, this.vw, this.vh);
    }

    // Beam crack / snap fracture lines on error
    this.crackGfx.clear();
    if (this.crackAlpha > 0) {
      const cx = this.workbenchCenterX;
      const cy = this.workbenchCenterY;
      this.crackGfx.lineStyle(3.5, 0xf43f5e, this.crackAlpha);
      const segs = [
        [cx - 8, cy - this.boxH * 0.42],
        [cx + 14, cy - this.boxH * 0.18],
        [cx - 12, cy + 4],
        [cx + 18, cy + this.boxH * 0.22],
        [cx - 4, cy + this.boxH * 0.44],
      ];
      for (let i = 0; i < segs.length - 1; i++) {
        this.crackGfx.lineBetween(segs[i][0], segs[i][1], segs[i + 1][0], segs[i + 1][1]);
      }
      this.crackGfx.lineStyle(1.5, 0xfde047, this.crackAlpha);
      this.crackGfx.lineBetween(cx + 14, cy - this.boxH * 0.18, cx + 48, cy - this.boxH * 0.26);
      this.crackGfx.lineBetween(cx - 12, cy + 4, cx - 44, cy + 16);
    }

    // Floating diagnostic feedback banner
    if (this.feedbackText && this.feedbackTimer > 0 && this.screenState === 'playing') {
      const fbY = this.vh - (this.compact ? 70 : 88);
      const fbW = Math.min(this.vw - 48, Math.max(320, this.feedbackText.length * 10 + 36));
      const fbH = this.compact ? 26 : 32;
      this.crackGfx.fillStyle(0x061322, 0.94);
      this.crackGfx.fillRoundedRect(this.vw / 2 - fbW / 2, fbY - fbH / 2, fbW, fbH, 6);
      this.crackGfx.lineStyle(
        1.5,
        this.feedbackColor === '#4ade80' ? 0x4ade80 : 0xf43f5e,
        0.95
      );
      this.crackGfx.strokeRoundedRect(this.vw / 2 - fbW / 2, fbY - fbH / 2, fbW, fbH, 6);

      this.getText(
        'feedback_banner',
        this.vw / 2,
        fbY,
        this.feedbackText,
        {
          fontFamily: 'ChakraPetch',
          fontStyle: 'bold',
          fontSize: this.compact ? '12px' : '14px',
          color: this.feedbackColor,
        },
        17
      );
    } else {
      const fb = this.uiTexts.get('feedback_banner');
      if (fb) fb.setVisible(false);
    }
  }
}
