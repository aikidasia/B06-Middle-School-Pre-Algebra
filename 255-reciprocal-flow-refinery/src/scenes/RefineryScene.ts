import Phaser from 'phaser';
import type {
  BatchPhase,
  BatchProblem,
  GameScreen,
  PersistentRecords,
  RefineryStateSnapshot,
} from '../types';
import {
  createBatchProblem,
  formatMixedText,
  fractionsEqual,
  fractionValue,
  getValveUpgradeInfo,
  isCommonMultiple,
} from '../math/fractions';
import { refineryAudio } from '../systems/audio';
import { loadRecords, saveRecords } from '../systems/storage';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: number;
  kind: 'bubble' | 'droplet' | 'steam' | 'sparkle';
}

interface BenchGeometry {
  w: number;
  h: number;
  compact: boolean;
  topSafe: number;
  bottomSafe: number;
  midY: number;
  tankX: number;
  tankY: number;
  tankW: number;
  tankH: number;
  valveX: number;
  valveY: number;
  valveSize: number;
  gaugeX: number;
  gaugeY: number;
  gaugeSize: number;
  rackX: number;
  rackY: number;
  rackW: number;
  rackH: number;
  vialAreaY: number;
  vialH: number;
}

export interface SceneListener {
  onStateChange(snapshot: RefineryStateSnapshot, message?: string, messageTone?: 'neutral' | 'ok' | 'err'): void;
  onRecordsLoaded(records: PersistentRecords): void;
}

export class RefineryScene extends Phaser.Scene {
  private listener: SceneListener | null = null;
  private records: PersistentRecords = { highScore: 0, bestStreak: 0, totalBatches: 0 };

  // Core game state
  private screen: GameScreen = 'title';
  private phase: BatchPhase = 'align_gauge';
  private score = 0;
  private credits = 0;
  private streak = 0;
  private pressure = 0;
  private readonly maxPressure = 5;
  private batchNumber = 1;
  private batchesCleared = 0;
  private valveLevel = 1;
  private problem: BatchProblem = createBatchProblem(1);

  // Player bench controls
  private commonDen = 4;
  private gaugeAligned = false;
  private valveInverted = false;
  private quotientNum = 1;
  private quotientDen = 1;

  // Animation timers & visual state
  private elapsed = 0;
  private valveAngleDeg = 0;
  private targetValveAngleDeg = 0;
  private displayPressure = 0;
  private pourProgress = 0;
  private pourDuration = 2.2;
  private pourOutcome: 'exact' | 'overflow' | 'underfill' = 'exact';
  private pourTargetVials = 0;
  private resultTimer = 0;
  private pourAudioCooldown = 0;
  private gaugeTickCooldown = 0;
  private screenShakeTimer = 0;
  private paused = false;
  private particles: Particle[] = [];
  private statusMessage = '';
  private statusTone: 'neutral' | 'ok' | 'err' = 'neutral';

  // Display objects
  private backdrop!: Phaser.GameObjects.Image;
  private graphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private valveSprite!: Phaser.GameObjects.Image;
  private gaugeSprite!: Phaser.GameObjects.Image;
  private rackSprite!: Phaser.GameObjects.Image;
  private labelTankTitle!: Phaser.GameObjects.Text;
  private labelTankFrac!: Phaser.GameObjects.Text;
  private labelValveCaption!: Phaser.GameObjects.Text;
  private labelGaugeCaption!: Phaser.GameObjects.Text;
  private labelRackTitle!: Phaser.GameObjects.Text;
  private labelSyrupBadge!: Phaser.GameObjects.Text;
  private vialLabels: Phaser.GameObjects.Text[] = [];
  private tankTickLabels: Phaser.GameObjects.Text[] = [];

  private geom!: BenchGeometry;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'RefineryScene' });
  }

  public setListener(listener: SceneListener): void {
    this.listener = listener;
  }

  public preload(): void {
    this.load.image('lab_backdrop', 'assets/backgrounds/lab_backdrop.png');
    this.load.image('brass_valve', 'assets/sprites/brass_valve.png');
    this.load.image('pressure_gauge', 'assets/sprites/pressure_gauge.png');
    this.load.image('vial_rack', 'assets/sprites/vial_rack.png');
  }

  public create(): void {
    // Reset per-run flags safely on scene create/restart
    this.paused = false;
    this.particles = [];
    this.vialLabels = [];
    this.tankTickLabels = [];

    this.backdrop = this.add.image(0, 0, 'lab_backdrop').setOrigin(0.5, 0.5).setDepth(0);
    this.graphics = this.add.graphics().setDepth(2);

    this.rackSprite = this.add.image(0, 0, 'vial_rack').setOrigin(0.5, 0.86).setDepth(3);
    // brass_valve & pressure_gauge have opaque body hub centered at (0.5, 0.68) in 512x512 canvas
    this.valveSprite = this.add
      .image(0, 0, 'brass_valve')
      .setOrigin(0.5, 0.68)
      .setDepth(5)
      .setInteractive({ useHandCursor: true });

    this.gaugeSprite = this.add
      .image(0, 0, 'pressure_gauge')
      .setOrigin(0.5, 0.68)
      .setDepth(5);

    this.overlayGraphics = this.add.graphics().setDepth(6);

    const fontTitle = {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '15px',
      color: '#e7c073',
      stroke: '#0a0f14',
      strokeThickness: 4,
    };
    const fontMono = {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '14px',
      color: '#ffd36e',
      stroke: '#0a0f14',
      strokeThickness: 4,
    };

    this.labelTankTitle = this.add.text(0, 0, 'STORAGE TANK (1 L)', fontTitle).setOrigin(0.5, 1).setDepth(7);
    this.labelTankFrac = this.add.text(0, 0, '3/4 L', { ...fontMono, fontSize: '17px' }).setOrigin(0.5, 0).setDepth(7);
    this.labelValveCaption = this.add.text(0, 0, 'RECIPROCAL VALVE', { ...fontTitle, fontSize: '12px' }).setOrigin(0.5, 0).setDepth(7);
    this.labelGaugeCaption = this.add.text(0, 0, 'PRESSURE 0/5', { ...fontMono, fontSize: '12px', color: '#eef3f8' }).setOrigin(0.5, 0).setDepth(7);
    this.labelRackTitle = this.add.text(0, 0, 'SAMPLE VIALS (1/2 L EACH)', fontTitle).setOrigin(0.5, 1).setDepth(7);
    this.labelSyrupBadge = this.add
      .text(0, 0, 'COLD SYRUP • HIGH VISCOSITY', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#c9f0ff',
        backgroundColor: '#12364a',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(8)
      .setVisible(false);

    for (let i = 0; i < 5; i++) {
      const t = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#eef3f8',
          stroke: '#0a0f14',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(8);
      this.vialLabels.push(t);
    }

    for (let i = 0; i < 5; i++) {
      const t = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#9eb0c4',
          stroke: '#0a0f14',
          strokeThickness: 3,
        })
        .setOrigin(1, 0.5)
        .setDepth(7);
      this.tankTickLabels.push(t);
    }

    // Direct canvas interaction on the brass valve wheel
    this.valveSprite.on('pointerdown', () => {
      if (this.screen === 'playing' && (this.phase === 'align_gauge' || this.phase === 'invert_valve')) {
        this.invertValve();
      }
    });

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutBench(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.loadBatch(1, false);
    this.layoutBench(this.scale.width, this.scale.height);
    this.emitState();

    // Hydrate saved lifetime records asynchronously
    loadRecords().then((rec) => {
      this.records = rec;
      this.listener?.onRecordsLoaded(rec);
    });
  }

  private layoutBench(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);
    const compact = w < 900 || h < 500;

    // Cover backdrop cleanly
    const bgScale = Math.max(w / 2048, h / 1024);
    this.backdrop.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const topSafe = compact ? 44 : 62;
    const bottomSafe = compact ? 114 : 150;
    const playH = Math.max(150, h - topSafe - bottomSafe);
    const midY = topSafe + playH * 0.52;

    const tankW = Math.min(w * 0.17, compact ? 115 : 155);
    const tankH = Math.min(playH * 0.72, compact ? 185 : 290);
    const tankX = w * 0.19;
    const tankY = midY - tankH * 0.5;

    const valveX = w * 0.45;
    const valveY = midY + playH * 0.15;
    const valveSize = Math.min(playH * 0.34, w * 0.13, compact ? 84 : 124);

    const gaugeX = w * 0.45;
    const gaugeY = midY - playH * 0.22;
    const gaugeSize = Math.min(playH * 0.36, w * 0.14, compact ? 86 : 132);

    const rackW = Math.min(w * 0.36, compact ? 250 : 390);
    const rackH = rackW * 0.42;
    const rackX = w * 0.76;
    const rackY = tankY + tankH + (compact ? 10 : 14);
    const vialH = Math.min(tankH * 0.66, compact ? 120 : 185);
    const vialAreaY = rackY - rackH * 0.38 - vialH;

    this.geom = {
      w,
      h,
      compact,
      topSafe,
      bottomSafe,
      midY,
      tankX,
      tankY,
      tankW,
      tankH,
      valveX,
      valveY,
      valveSize,
      gaugeX,
      gaugeY,
      gaugeSize,
      rackX,
      rackY,
      rackW,
      rackH,
      vialAreaY,
      vialH,
    };

    // Scale brass_valve & pressure_gauge by opaque body diameter (320px inside 512px)
    this.valveSprite.setPosition(valveX, valveY).setScale(valveSize / 320);
    this.gaugeSprite.setPosition(gaugeX, gaugeY).setScale(gaugeSize / 320);
    this.rackSprite.setPosition(rackX, rackY).setScale(rackW / 504);

    const titleFontSize = compact ? '11px' : '14px';
    const subFontSize = compact ? '12px' : '16px';
    this.labelTankTitle
      .setFontSize(titleFontSize)
      .setPosition(tankX, tankY - (compact ? 14 : 18));
    this.labelTankFrac
      .setFontSize(subFontSize)
      .setPosition(tankX, tankY + tankH + (compact ? 10 : 14));
    this.labelValveCaption
      .setFontSize(compact ? '10px' : '12px')
      .setPosition(valveX, valveY + valveSize * 0.56);
    this.labelGaugeCaption
      .setFontSize(compact ? '10px' : '12px')
      .setPosition(gaugeX, gaugeY + gaugeSize * 0.56);
    this.labelRackTitle
      .setFontSize(titleFontSize)
      .setPosition(rackX + rackW * 0.04, vialAreaY - (compact ? 26 : 34));
    this.labelSyrupBadge
      .setFontSize(compact ? '10px' : '11px')
      .setPosition(tankX, tankY + tankH * 0.5);
  }

  public startGame(): void {
    refineryAudio.unlockAndStart();
    this.screen = 'playing';
    this.score = 0;
    this.credits = 0;
    this.streak = 0;
    this.pressure = 0;
    this.displayPressure = 0;
    this.batchesCleared = 0;
    this.valveLevel = 1;
    this.particles = [];
    this.loadBatch(1, true);
    refineryAudio.play('valve', { volume: 0.65 });
  }

  public restartGame(): void {
    this.startGame();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  private loadBatch(num: number, notify: boolean): void {
    this.batchNumber = num;
    this.problem = createBatchProblem(num);
    this.phase = 'align_gauge';
    // Start commonDen at the larger of the two denominators (or shifted by 1 if already a multiple)
    const maxD = Math.max(this.problem.dividend.den, this.problem.divisor.den);
    this.commonDen = isCommonMultiple(maxD, this.problem.dividend.den, this.problem.divisor.den)
      ? Math.max(2, maxD - 1)
      : maxD;
    this.gaugeAligned = isCommonMultiple(
      this.commonDen,
      this.problem.dividend.den,
      this.problem.divisor.den,
    );
    this.valveInverted = false;
    this.targetValveAngleDeg = 0;
    this.quotientNum = 1;
    this.quotientDen = 1;
    this.pourProgress = 0;
    this.resultTimer = 0;

    this.labelTankFrac.setText(`${this.problem.dividend.num}/${this.problem.dividend.den} L`);
    this.labelRackTitle.setText(
      `SAMPLE VIALS (${this.problem.divisor.num}/${this.problem.divisor.den} L EACH)`,
    );
    this.labelSyrupBadge.setVisible(this.problem.isColdSyrup);

    this.statusMessage = this.problem.isColdSyrup
      ? `COLD SYRUP BATCH! Step 1: Align a Common Denominator for ${this.problem.dividend.num}/${this.problem.dividend.den} and ${this.problem.divisor.num}/${this.problem.divisor.den}.`
      : `Step 1: Align a Common Denominator gauge for ${this.problem.dividend.num}/${this.problem.dividend.den} L and ${this.problem.divisor.num}/${this.problem.divisor.den} L.`;
    this.statusTone = 'neutral';

    if (notify) {
      this.emitState();
    }
  }

  public adjustCommonDen(delta: number): void {
    if (this.screen !== 'playing' || (this.phase !== 'align_gauge' && this.phase !== 'invert_valve')) {
      return;
    }
    this.setCommonDen(this.commonDen + delta);
  }

  public setCommonDen(den: number): void {
    if (this.screen !== 'playing' || (this.phase !== 'align_gauge' && this.phase !== 'invert_valve')) {
      return;
    }
    const clamped = Math.max(2, Math.min(48, Math.round(den)));
    if (clamped === this.commonDen) return;
    this.commonDen = clamped;
    const wasAligned = this.gaugeAligned;
    this.gaugeAligned = isCommonMultiple(
      this.commonDen,
      this.problem.dividend.den,
      this.problem.divisor.den,
    );

    refineryAudio.play('clink', { rate: this.gaugeAligned ? 1.25 : 0.95, jitter: 0.04 });

    if (this.gaugeAligned && !wasAligned) {
      this.phase = 'invert_valve';
      const tankTicks = (this.problem.dividend.num * this.commonDen) / this.problem.dividend.den;
      const vialTicks = (this.problem.divisor.num * this.commonDen) / this.problem.divisor.den;
      this.statusMessage = `Gauge locked at /${this.commonDen} (${tankTicks}/${this.commonDen} ÷ ${vialTicks}/${this.commonDen})! Step 2: Turn the Reciprocal Valve.`;
      this.statusTone = 'ok';
      this.spawnSparkles(this.geom.tankX + this.geom.tankW * 0.5, this.geom.tankY + this.geom.tankH * 0.4, 8, 0x56e3ff);
    } else if (!this.gaugeAligned) {
      this.phase = 'align_gauge';
      this.statusMessage = `Find a denominator divisible by both ${this.problem.dividend.den} and ${this.problem.divisor.den}.`;
      this.statusTone = 'neutral';
    }
    this.emitState();
  }

  public invertValve(): void {
    if (this.screen !== 'playing') return;
    if (this.phase === 'pouring' || this.phase === 'result_ok' || this.phase === 'result_err') return;

    this.valveInverted = !this.valveInverted;
    this.targetValveAngleDeg = this.valveInverted ? 180 : 0;
    refineryAudio.play('valve', { rate: this.valveInverted ? 1.05 : 0.88 });
    this.spawnSteam(this.geom.valveX, this.geom.valveY, 10);

    if (this.valveInverted) {
      this.phase = 'invert_valve';
      const { dividend, divisor } = this.problem;
      this.statusMessage = `Valve inverted! Multiply ${dividend.num}/${dividend.den} × ${divisor.den}/${divisor.num}, dial the quotient, then press POUR.`;
      this.statusTone = 'ok';
    } else {
      this.statusMessage = 'Reciprocal valve reset. Flip the valve to multiply by the reciprocal.';
      this.statusTone = 'neutral';
    }
    this.emitState();
  }

  public adjustQuotient(numDelta: number, denDelta: number): void {
    if (this.screen !== 'playing' || !this.valveInverted) return;
    if (this.phase === 'pouring' || this.phase === 'result_ok' || this.phase === 'result_err') return;
    this.setQuotient(this.quotientNum + numDelta, this.quotientDen + denDelta);
  }

  public setQuotient(num: number, den: number): void {
    if (this.screen !== 'playing') return;
    if (this.phase === 'pouring' || this.phase === 'result_ok' || this.phase === 'result_err') return;
    this.quotientNum = Math.max(1, Math.min(60, Math.round(num)));
    this.quotientDen = Math.max(1, Math.min(36, Math.round(den)));
    refineryAudio.play('clink', { rate: 1.08, jitter: 0.05, volume: 0.45 });
    this.emitState();
  }

  public buyUpgrade(): boolean {
    if (this.screen !== 'playing') return false;
    const info = getValveUpgradeInfo(this.valveLevel);
    if (info.nextCost === null || this.credits < info.nextCost) return false;
    this.credits -= info.nextCost;
    this.valveLevel += 1;
    refineryAudio.play('upgrade');
    this.spawnSparkles(this.geom.valveX, this.geom.valveY, 14, 0x56e3ff);
    this.statusMessage = `Quick-Fill Valve upgraded to Lv.${this.valveLevel} (${getValveUpgradeInfo(this.valveLevel).flowMultiplier.toFixed(2)}× flow speed)!`;
    this.statusTone = 'ok';
    this.emitState();
    return true;
  }

  public triggerPour(): void {
    if (this.screen !== 'playing' || !this.valveInverted) return;
    if (this.phase === 'pouring' || this.phase === 'result_ok' || this.phase === 'result_err') return;

    const entered = { num: this.quotientNum, den: this.quotientDen };
    const exact = this.problem.exactQuotient;
    const enteredVal = fractionValue(entered);
    const exactVal = fractionValue(exact);

    if (fractionsEqual(entered, exact)) {
      this.pourOutcome = 'exact';
      this.pourTargetVials = exactVal;
    } else if (enteredVal > exactVal) {
      this.pourOutcome = 'overflow';
      this.pourTargetVials = Math.min(exactVal + 0.65, this.getVisibleVialCount() + 0.15);
    } else {
      this.pourOutcome = 'underfill';
      this.pourTargetVials = Math.max(0.2, enteredVal);
    }

    const upgrade = getValveUpgradeInfo(this.valveLevel);
    const viscosityFactor = this.problem.isColdSyrup ? 2.65 : 1.0;
    this.pourDuration = Math.max(0.75, (1.85 * viscosityFactor) / upgrade.flowMultiplier);
    this.pourProgress = 0;
    this.phase = 'pouring';
    this.pourAudioCooldown = 0;

    this.statusMessage = this.problem.isColdSyrup
      ? 'Pouring cold viscous syrup through manifold...'
      : 'Opening manifold — pouring amber oil into sample vials...';
    this.statusTone = 'neutral';
    refineryAudio.play(this.problem.isColdSyrup ? 'syrup' : 'pour');
    this.emitState();
  }

  private finishPour(): void {
    const exact = this.problem.exactQuotient;
    const mixedStr = formatMixedText(exact);

    if (this.pourOutcome === 'exact') {
      this.phase = 'result_ok';
      this.streak += 1;
      this.batchesCleared += 1;
      const alignBonus = this.gaugeAligned ? 25 : 0;
      const syrupBonus = this.problem.isColdSyrup ? 40 : 0;
      const streakBonus = Math.min(100, (this.streak - 1) * 15);
      const earnedScore = 100 + alignBonus + syrupBonus + streakBonus;
      const earnedCredits = 25 + (this.problem.isColdSyrup ? 15 : 0) + (this.gaugeAligned ? 10 : 0);

      this.score += earnedScore;
      this.credits += earnedCredits;
      // Clean pour gently relieves 0.5 -> 1 pressure on a 3+ streak
      if (this.streak % 3 === 0 && this.pressure > 0) {
        this.pressure = Math.max(0, this.pressure - 1);
      }

      this.updateRecords();
      refineryAudio.play('success');
      this.spawnSparkles(this.geom.rackX, this.geom.vialAreaY + this.geom.vialH * 0.4, 18, 0xffd36e);

      this.statusMessage = `Clean calibration! ${exact.num}/${exact.den} (${mixedStr} vials) • +${earnedScore} pts, +${earnedCredits} Cr`;
      this.statusTone = 'ok';
      this.resultTimer = 1.65;
    } else {
      this.phase = 'result_err';
      this.streak = 0;
      this.pressure = Math.min(this.maxPressure, this.pressure + 1);
      this.screenShakeTimer = 0.35;
      refineryAudio.play('overflow');
      refineryAudio.play('tick', { rate: 1 + this.pressure * 0.12 });

      if (this.pourOutcome === 'overflow') {
        this.spawnOverflowDroplets();
        this.statusMessage = `OVERFLOW! ${this.quotientNum}/${this.quotientDen} is too high (exact: ${this.problem.rawProduct.num}/${this.problem.rawProduct.den} = ${exact.num}/${exact.den}). Pressure ${this.pressure}/${this.maxPressure}!`;
      } else {
        this.spawnSteam(this.geom.gaugeX, this.geom.gaugeY, 12);
        this.statusMessage = `UNDERFILL! ${this.quotientNum}/${this.quotientDen} is too low (exact: ${this.problem.rawProduct.num}/${this.problem.rawProduct.den} = ${exact.num}/${exact.den}). Pressure ${this.pressure}/${this.maxPressure}!`;
      }
      this.statusTone = 'err';
      this.resultTimer = 2.1;
    }
    this.emitState();
  }

  private updateRecords(): void {
    let changed = false;
    if (this.score > this.records.highScore) {
      this.records.highScore = this.score;
      changed = true;
    }
    if (this.streak > this.records.bestStreak) {
      this.records.bestStreak = this.streak;
      changed = true;
    }
    this.records.totalBatches += 1;
    changed = true;
    if (changed) {
      this.listener?.onRecordsLoaded({ ...this.records });
      void saveRecords(this.records);
    }
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.elapsed += clampedDt;

    // Smooth brass valve rotation
    const angleDiff = this.targetValveAngleDeg - this.valveAngleDeg;
    this.valveAngleDeg += angleDiff * Math.min(1, clampedDt * 10);
    this.valveSprite.setAngle(this.valveAngleDeg);

    // Smooth pressure dial climb
    this.displayPressure += (this.pressure - this.displayPressure) * Math.min(1, clampedDt * 6);

    // Periodic warning tick audio when pressure is high
    if (this.screen === 'playing' && this.pressure >= 3 && this.phase !== 'result_err') {
      this.gaugeTickCooldown -= clampedDt;
      if (this.gaugeTickCooldown <= 0) {
        this.gaugeTickCooldown = Math.max(0.45, 1.8 - this.pressure * 0.3);
        refineryAudio.play('tick', { volume: 0.25 + this.pressure * 0.08, rate: 0.95 + this.pressure * 0.08 });
      }
    }

    if (this.screenShakeTimer > 0) {
      this.screenShakeTimer = Math.max(0, this.screenShakeTimer - clampedDt);
    }

    // Pouring progression
    if (this.phase === 'pouring') {
      const prevPct = Math.floor(this.pourProgress * 20);
      this.pourProgress = Math.min(1, this.pourProgress + clampedDt / this.pourDuration);
      if (Math.floor(this.pourProgress * 20) !== prevPct) {
        this.emitState();
      }
      this.pourAudioCooldown -= clampedDt;
      if (this.pourAudioCooldown <= 0) {
        this.pourAudioCooldown = this.problem.isColdSyrup ? 0.58 : 0.42;
        refineryAudio.play(this.problem.isColdSyrup ? 'syrup' : 'pour', {
          volume: 0.5,
          rate: this.problem.isColdSyrup ? 0.9 : 1.05,
        });
      }
      // Rising bubbles in tank while pouring
      if (Math.random() < clampedDt * (this.problem.isColdSyrup ? 6 : 16)) {
        this.spawnTankBubble();
      }
      if (this.pourProgress >= 1) {
        this.finishPour();
      }
    } else if (this.phase === 'result_ok') {
      this.resultTimer -= clampedDt;
      if (this.resultTimer <= 0) {
        this.loadBatch(this.batchNumber + 1, true);
      }
    } else if (this.phase === 'result_err') {
      this.resultTimer -= clampedDt;
      if (this.resultTimer <= 0) {
        if (this.pressure >= this.maxPressure) {
          this.screen = 'gameover';
          this.statusMessage = 'Emergency Tank Reset triggered at max pressure.';
          this.emitState();
        } else {
          // Let player retry the same batch with gauge still aligned
          this.phase = 'invert_valve';
          this.pourProgress = 0;
          this.statusMessage = `Recalibrate quotient for ${this.problem.dividend.num}/${this.problem.dividend.den} × ${this.problem.divisor.den}/${this.problem.divisor.num} and try pouring again.`;
          this.statusTone = 'neutral';
          this.emitState();
        }
      }
    } else {
      // Gentle ambient bubbles in tank
      if (Math.random() < clampedDt * (this.problem.isColdSyrup ? 1.5 : 4.5)) {
        this.spawnTankBubble();
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += clampedDt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      if (p.kind === 'droplet') {
        p.vy += 420 * clampedDt;
      } else if (p.kind === 'steam') {
        p.radius += 16 * clampedDt;
      }
      p.alpha = 1 - p.life / p.maxLife;
    }

    this.drawBench();
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private getVisibleVialCount(): number {
    const exactVal = fractionValue(this.problem.exactQuotient);
    return Math.max(3, Math.min(5, Math.ceil(exactVal) + 1));
  }

  private spawnTankBubble(): void {
    if (!this.geom) return;
    const { tankX, tankY, tankW, tankH } = this.geom;
    const level = this.getCurrentTankFillRatio();
    if (level <= 0.05) return;
    const fluidTop = tankY + tankH * (1 - level);
    this.particles.push({
      x: tankX - tankW * 0.36 + Math.random() * tankW * 0.72,
      y: tankY + tankH - 8,
      vx: (Math.random() - 0.5) * 8,
      vy: -(this.problem.isColdSyrup ? 18 : 42) - Math.random() * 20,
      radius: 2 + Math.random() * 3,
      alpha: 0.75,
      life: 0,
      maxLife: Math.max(0.5, (tankY + tankH - fluidTop) / (this.problem.isColdSyrup ? 22 : 52)),
      color: this.problem.isColdSyrup ? 0xbef0ff : 0xffe49c,
      kind: 'bubble',
    });
  }

  private spawnSteam(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 55;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 25,
        radius: 6 + Math.random() * 6,
        alpha: 0.6,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.35,
        color: 0xd9e8f5,
        kind: 'steam',
      });
    }
  }

  private spawnSparkles(x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 90;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        radius: 2.5 + Math.random() * 2.5,
        alpha: 1,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color,
        kind: 'sparkle',
      });
    }
  }

  private spawnOverflowDroplets(): void {
    if (!this.geom) return;
    const { rackX, vialAreaY } = this.geom;
    const color = this.problem.isColdSyrup ? 0x8ad9ff : 0xf5a623;
    for (let i = 0; i < 24; i++) {
      this.particles.push({
        x: rackX + (Math.random() - 0.5) * 90,
        y: vialAreaY + 6,
        vx: (Math.random() - 0.5) * 160,
        vy: -70 - Math.random() * 110,
        radius: 3 + Math.random() * 3.5,
        alpha: 1,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.4,
        color,
        kind: 'droplet',
      });
    }
  }

  private getCurrentTankFillRatio(): number {
    const startFill = fractionValue(this.problem.dividend);
    if (this.phase === 'pouring' || this.phase === 'result_ok' || this.phase === 'result_err') {
      const drainedFraction =
        this.pourOutcome === 'underfill'
          ? Math.min(1, this.pourTargetVials / Math.max(0.01, fractionValue(this.problem.exactQuotient)))
          : 1;
      const p = this.phase === 'pouring' ? this.pourProgress : 1;
      return Math.max(0, startFill * (1 - p * drainedFraction));
    }
    return startFill;
  }

  private drawBench(): void {
    if (!this.geom) return;
    const g = this.graphics;
    const og = this.overlayGraphics;
    g.clear();
    og.clear();

    const shakeX = this.screenShakeTimer > 0 ? Math.sin(this.elapsed * 70) * 5 * (this.screenShakeTimer / 0.35) : 0;
    const shakeY = this.screenShakeTimer > 0 ? Math.cos(this.elapsed * 55) * 3 * (this.screenShakeTimer / 0.35) : 0;

    const {
      tankX,
      tankY,
      tankW,
      tankH,
      valveX,
      valveY,
      gaugeX,
      gaugeY,
      gaugeSize,
      rackX,
      rackW,
      vialAreaY,
      vialH,
      compact,
    } = this.geom;

    const tx = tankX + shakeX;
    const ty = tankY + shakeY;

    // 1. Connecting Brass Pipes (Tank -> Valve -> Sample Rack Overhead Manifold)
    const pipeY = valveY;
    const pipeR = compact ? 9 : 13;
    const tankOutX = tx + tankW * 0.5;
    const rackInX = rackX - rackW * 0.36;

    // Pipe shadow
    g.lineStyle(pipeR * 2 + 4, 0x090d12, 0.85);
    g.beginPath();
    g.moveTo(tankOutX, pipeY);
    g.lineTo(valveX, pipeY);
    g.lineTo(rackInX, pipeY);
    g.lineTo(rackInX, vialAreaY - 14);
    g.lineTo(rackX + rackW * 0.36, vialAreaY - 14);
    g.strokePath();

    // Brass pipe body
    g.lineStyle(pipeR * 2 - 2, 0x9b7030, 1);
    g.beginPath();
    g.moveTo(tankOutX, pipeY);
    g.lineTo(rackInX, pipeY);
    g.lineTo(rackInX, vialAreaY - 14);
    g.lineTo(rackX + rackW * 0.36, vialAreaY - 14);
    g.strokePath();

    // Specular brass highlight along pipe
    g.lineStyle(3, 0xf2cf85, 0.65);
    g.beginPath();
    g.moveTo(tankOutX, pipeY - pipeR * 0.45);
    g.lineTo(rackInX - 2, pipeY - pipeR * 0.45);
    g.strokePath();

    // Vertical riser pipe from valve up to pressure gauge
    g.lineStyle(compact ? 10 : 14, 0x7d5822, 1);
    g.beginPath();
    g.moveTo(valveX, valveY);
    g.lineTo(gaugeX, gaugeY + gaugeSize * 0.42);
    g.strokePath();
    g.lineStyle(3, 0xe7c073, 0.55);
    g.beginPath();
    g.moveTo(valveX - 2, valveY);
    g.lineTo(gaugeX - 2, gaugeY + gaugeSize * 0.42);
    g.strokePath();

    // Flowing amber sight-glass window inside horizontal pipe
    const sightX1 = tankOutX + 14;
    const sightX2 = valveX - this.geom.valveSize * 0.55;
    if (sightX2 > sightX1 + 16) {
      g.fillStyle(0x0c141d, 0.92);
      g.fillRoundedRect(sightX1, pipeY - pipeR * 0.62, sightX2 - sightX1, pipeR * 1.24, 5);
      if (this.phase === 'pouring' || this.valveInverted) {
        const flowColor = this.problem.isColdSyrup ? 0x7fd4ff : 0xf5a623;
        g.fillStyle(flowColor, this.phase === 'pouring' ? 0.95 : 0.45);
        g.fillRoundedRect(sightX1 + 2, pipeY - pipeR * 0.42, sightX2 - sightX1 - 4, pipeR * 0.84, 3);
        if (this.phase === 'pouring') {
          const speed = this.problem.isColdSyrup ? 45 : 130;
          const pulseX = sightX1 + ((this.elapsed * speed) % Math.max(10, sightX2 - sightX1 - 12));
          g.fillStyle(0xfff1c1, 0.75);
          g.fillCircle(pulseX + 6, pipeY, pipeR * 0.28);
        }
      }
      g.lineStyle(1.5, 0x99d9f2, 0.55);
      g.strokeRoundedRect(sightX1, pipeY - pipeR * 0.62, sightX2 - sightX1, pipeR * 1.24, 5);
    }

    // 2. Calibrated 1-Liter Glass Storage Tank (Left)
    const tankLeft = tx - tankW * 0.5;
    const fluidRatio = this.getCurrentTankFillRatio();
    const fluidH = tankH * fluidRatio;
    const fluidTop = ty + tankH - fluidH;

    // Glass backing
    g.fillStyle(0x0b121a, 0.78);
    g.fillRoundedRect(tankLeft, ty, tankW, tankH, 10);

    // Amber / Cold Syrup Fluid Body
    if (fluidH > 2) {
      const fluidMain = this.problem.isColdSyrup ? 0xc79238 : 0xe59018;
      const fluidGlow = this.problem.isColdSyrup ? 0x7cd8ff : 0xffcf5c;
      g.fillStyle(fluidMain, 0.88);
      g.fillRect(tankLeft + 5, fluidTop, tankW - 10, fluidH - 4);

      // Subtle inner glow gradient strip
      g.fillStyle(fluidGlow, 0.34);
      g.fillRect(tankLeft + 10, fluidTop, tankW * 0.24, fluidH - 4);

      // Animated wavy meniscus
      const waveAmp = this.problem.isColdSyrup ? 1.5 : 3.2;
      const waveFreq = this.problem.isColdSyrup ? 2.2 : 5.2;
      g.lineStyle(3, fluidGlow, 0.95);
      g.beginPath();
      for (let i = 0; i <= 14; i++) {
        const px = tankLeft + 6 + ((tankW - 12) * i) / 14;
        const py = fluidTop + Math.sin(this.elapsed * waveFreq + i * 0.65) * waveAmp;
        if (i === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.strokePath();
    }

    // Visual vial-group brackets inside tank when Common Denominator is aligned!
    if (this.gaugeAligned) {
      const tankTicks = (this.problem.dividend.num * this.commonDen) / this.problem.dividend.den;
      const vialTicks = (this.problem.divisor.num * this.commonDen) / this.problem.divisor.den;
      const fullVials = Math.floor(tankTicks / vialTicks);
      const remTicks = tankTicks % vialTicks;
      const sliceH = tankH / this.commonDen;

      for (let v = 0; v < fullVials; v++) {
        const segBottom = ty + tankH - v * vialTicks * sliceH;
        const segH = vialTicks * sliceH;
        const segTop = segBottom - segH;
        og.lineStyle(2, 0x44e39a, 0.9);
        og.strokeRect(tankLeft + 7, segTop + 1, tankW - 14, segH - 2);
      }
      if (remTicks > 0) {
        const segBottom = ty + tankH - fullVials * vialTicks * sliceH;
        const segH = remTicks * sliceH;
        const segTop = segBottom - segH;
        og.lineStyle(2, 0x56e3ff, 0.95);
        og.strokeRect(tankLeft + 7, segTop + 1, tankW - 14, segH - 2);
      }
    }

    // Left-side Dividend Fraction Ticks (original tank calibration)
    const divDen = this.problem.dividend.den;
    for (let i = 0; i <= divDen; i++) {
      const py = ty + tankH - (tankH * i) / divDen;
      const isLevel = i === this.problem.dividend.num;
      og.lineStyle(isLevel ? 2.5 : 1.2, isLevel ? 0xffd36e : 0x8ca2ba, isLevel ? 1 : 0.65);
      og.beginPath();
      og.moveTo(tankLeft - 6, py);
      og.lineTo(tankLeft + (isLevel ? 18 : 10), py);
      og.strokePath();
    }

    // Populate clean tank labels (0, 1/2, dividend, 1 L)
    const keyIndices = [0, this.problem.dividend.num, divDen];
    this.tankTickLabels.forEach((lbl, idx) => {
      if (idx < keyIndices.length) {
        const k = keyIndices[idx];
        const py = ty + tankH - (tankH * k) / divDen;
        lbl
          .setVisible(true)
          .setPosition(tankLeft - 10, py)
          .setText(k === 0 ? '0' : k === divDen ? '1 L' : `${k}/${divDen}`)
          .setColor(k === this.problem.dividend.num ? '#ffd36e' : '#9eb0c4');
      } else {
        lbl.setVisible(false);
      }
    });

    // Right-side Laser-Etched Common Denominator Ticks
    const laserColor = this.gaugeAligned ? 0x44e39a : 0x56e3ff;
    for (let i = 0; i <= this.commonDen; i++) {
      const py = ty + tankH - (tankH * i) / this.commonDen;
      const major = i % 5 === 0 || i === 0 || i === this.commonDen;
      og.lineStyle(major ? 2 : 1, laserColor, this.gaugeAligned ? 0.92 : 0.62);
      og.beginPath();
      og.moveTo(tankLeft + tankW - (major ? 16 : 9), py);
      og.lineTo(tankLeft + tankW + 5, py);
      og.strokePath();
    }

    // Glass wall outline + specular sheen
    og.lineStyle(3, this.problem.isColdSyrup ? 0x8ee0ff : 0xaad2e6, 0.72);
    og.strokeRoundedRect(tankLeft, ty, tankW, tankH, 10);
    og.fillStyle(0xffffff, 0.12);
    og.fillRoundedRect(tankLeft + 8, ty + 8, 10, tankH - 16, 4);

    // Brass top & bottom collars on storage tank
    const capH = compact ? 14 : 18;
    og.fillStyle(0xb9893d, 1);
    og.fillRoundedRect(tankLeft - 8, ty - capH * 0.65, tankW + 16, capH, 5);
    og.fillRoundedRect(tankLeft - 8, ty + tankH - capH * 0.35, tankW + 16, capH, 5);
    og.lineStyle(2, 0xf2cf85, 0.85);
    og.strokeRoundedRect(tankLeft - 8, ty - capH * 0.65, tankW + 16, capH, 5);
    og.strokeRoundedRect(tankLeft - 8, ty + tankH - capH * 0.35, tankW + 16, capH, 5);

    // 3. Brass Warning Pressure Gauge Needle (Twitching & Throbbing!)
    const pressureRatio = this.displayPressure / this.maxPressure;
    // Danger throb & twitch intensifies sharply with pressure
    const twitchAmp = this.pressure === 0 ? 0.4 : 1.5 + this.pressure * this.pressure * 1.45;
    const twitchFreq = 6 + this.pressure * 7.5;
    const twitchDeg =
      Math.sin(this.elapsed * twitchFreq) * twitchAmp +
      Math.sin(this.elapsed * twitchFreq * 2.3) * (twitchAmp * 0.45);
    const needleAngleDeg = -132 + pressureRatio * 264 + twitchDeg;
    const needleRad = Phaser.Math.DegToRad(needleAngleDeg - 90);
    const needleLen = gaugeSize * 0.34;

    // Pulsing danger halo behind gauge when pressure >= 2
    if (this.pressure >= 2) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (4 + this.pressure * 3));
      const haloAlpha = (0.14 + (this.pressure / this.maxPressure) * 0.35) * (0.6 + 0.4 * pulse);
      g.fillStyle(0xff3b30, haloAlpha);
      g.fillCircle(gaugeX, gaugeY, gaugeSize * (0.56 + pulse * 0.06));
    }

    // Draw needle on overlayGraphics so it sits on top of pressure_gauge.png
    const gx = gaugeX + shakeX * 0.5;
    const gy = gaugeY + shakeY * 0.5;
    og.lineStyle(compact ? 3 : 4, this.pressure >= 3 ? 0xff4d4f : 0xf5b942, 1);
    og.beginPath();
    og.moveTo(gx - Math.cos(needleRad) * 8, gy - Math.sin(needleRad) * 8);
    og.lineTo(gx + Math.cos(needleRad) * needleLen, gy + Math.sin(needleRad) * needleLen);
    og.strokePath();
    og.fillStyle(0xe7c073, 1);
    og.fillCircle(gx, gy, compact ? 5 : 7);

    this.labelGaugeCaption
      .setText(`PRESSURE ${this.pressure}/${this.maxPressure}`)
      .setColor(this.pressure >= 3 ? '#ff6b6b' : '#eef3f8');

    // 4. Sample Vial Rack & Volumetric Vials (Right)
    const vialCount = this.getVisibleVialCount();
    const usableW = rackW * 0.74;
    const spacing = usableW / vialCount;
    const vialW = Math.min(spacing * 0.66, compact ? 34 : 50);
    const startX = rackX + rackW * 0.055 - usableW * 0.5 + spacing * 0.5;

    // Total poured vials so far
    let pouredVialsNow = 0;
    if (this.phase === 'pouring') {
      pouredVialsNow = this.pourTargetVials * this.pourProgress;
    } else if (this.phase === 'result_ok' || this.phase === 'result_err') {
      pouredVialsNow = this.pourTargetVials;
    }

    for (let i = 0; i < 5; i++) {
      const lbl = this.vialLabels[i];
      if (i >= vialCount) {
        lbl.setVisible(false);
        continue;
      }
      const vx = startX + i * spacing + shakeX * 0.4;
      const vy = vialAreaY + shakeY * 0.4;
      const vLeft = vx - vialW * 0.5;

      // Overhead brass nozzle spout for each vial
      g.fillStyle(0xb9893d, 1);
      g.fillRect(vx - 4, vy - 15, 8, 12);

      // Vial glass body
      g.fillStyle(0x0b121a, 0.72);
      g.fillRoundedRect(vLeft, vy, vialW, vialH, 7);

      // Fill amount for this vial (0..1, or >1 on overflow)
      const vialFillRaw = Math.max(0, pouredVialsNow - i);
      const vialFill = Math.min(1, vialFillRaw);
      const isOverflowingThisVial =
        this.pourOutcome === 'overflow' &&
        (this.phase === 'pouring' || this.phase === 'result_err') &&
        vialFillRaw > 1.01;

      // Active pouring stream from nozzle into current vial
      if (this.phase === 'pouring' && vialFillRaw > 0.01 && vialFillRaw < 1.05) {
        const streamColor = this.problem.isColdSyrup ? 0x8ad9ff : 0xffbe3b;
        const streamW = this.problem.isColdSyrup ? 6 : 4;
        g.fillStyle(streamColor, 0.9);
        g.fillRect(vx - streamW * 0.5, vy - 3, streamW, vialH * (1 - vialFill) + 6);
      }

      if (vialFill > 0.005) {
        const fh = vialH * vialFill;
        const fTop = vy + vialH - fh;
        const fillColor = isOverflowingThisVial
          ? 0xff5a45
          : this.problem.isColdSyrup
            ? 0xc79238
            : 0xe59018;
        const topColor = isOverflowingThisVial
          ? 0xff9b85
          : this.problem.isColdSyrup
            ? 0x7cd8ff
            : 0xffd36e;
        g.fillStyle(fillColor, 0.9);
        g.fillRect(vLeft + 3, fTop, vialW - 6, fh - 3);
        g.fillStyle(topColor, 0.88);
        g.fillRect(vLeft + 3, fTop, vialW - 6, 3);
      }

      // Laser-etched ticks on sample vials when common denominator is aligned
      if (this.gaugeAligned) {
        const vialTicks = Math.max(
          1,
          Math.round((this.problem.divisor.num * this.commonDen) / this.problem.divisor.den),
        );
        for (let t = 1; t < vialTicks; t++) {
          const tyTick = vy + vialH - (vialH * t) / vialTicks;
          og.lineStyle(1, 0x44e39a, 0.72);
          og.beginPath();
          og.moveTo(vLeft + vialW - 8, tyTick);
          og.lineTo(vLeft + vialW, tyTick);
          og.strokePath();
        }
      }

      // Vial glass outline & rim
      const rimColor =
        this.phase === 'result_ok' && vialFill > 0.01
          ? 0x44e39a
          : isOverflowingThisVial
            ? 0xff4d4f
            : 0xaad2e6;
      og.lineStyle(2, rimColor, 0.85);
      og.strokeRoundedRect(vLeft, vy, vialW, vialH, 7);
      og.fillStyle(0xffffff, 0.14);
      og.fillRect(vLeft + 4, vy + 6, 4, vialH - 12);

      // Vial label underneath or inside
      let vialTxt = `#${i + 1}`;
      if (vialFill >= 0.995) {
        vialTxt = 'FULL';
      } else if (vialFill > 0.01 && (this.phase === 'result_ok' || this.phase === 'pouring')) {
        vialTxt = `${Math.round(vialFill * 100)}%`;
      }
      lbl
        .setVisible(true)
        .setPosition(vx, vy + vialH * 0.5)
        .setText(vialTxt)
        .setColor(vialFill >= 0.995 ? '#44e39a' : '#eef3f8');
    }

    // 5. Render Particles (bubbles, steam, droplets, sparkles)
    for (const p of this.particles) {
      og.fillStyle(p.color, Math.max(0, Math.min(1, p.alpha)));
      og.fillCircle(p.x, p.y, p.radius);
    }
  }

  public getSnapshot(): RefineryStateSnapshot {
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      lives: Math.max(0, this.maxPressure - this.pressure),
      pressure: this.pressure,
      maxPressure: this.maxPressure,
      credits: this.credits,
      streak: this.streak,
      batchNumber: this.batchNumber,
      batchesCleared: this.batchesCleared,
      valveLevel: this.valveLevel,
      commonDen: this.commonDen,
      gaugeAligned: this.gaugeAligned,
      valveInverted: this.valveInverted,
      quotientNum: this.quotientNum,
      quotientDen: this.quotientDen,
      isColdSyrup: this.problem.isColdSyrup,
      pourProgress: this.pourProgress,
      dividend: { ...this.problem.dividend },
      divisor: { ...this.problem.divisor },
      exactQuotient: { ...this.problem.exactQuotient },
      player: {
        valveLevel: this.valveLevel,
        pressure: this.pressure,
        credits: this.credits,
      },
    };
  }

  private emitState(): void {
    this.listener?.onStateChange(this.getSnapshot(), this.statusMessage, this.statusTone);
  }
}
