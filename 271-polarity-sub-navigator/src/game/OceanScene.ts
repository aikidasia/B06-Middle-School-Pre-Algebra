import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { LEVELS } from './levels';
import { evaluateExpression, formatCoord } from './math';
import type { AudioController } from './audio';
import type {
  EvaluationResult,
  GameStateSnapshot,
  LevelConfig,
  RationalFactor,
  RunPhase,
} from '../types';

export interface SceneEvents {
  stateChanged: (snapshot: GameStateSnapshot, evalResult: EvaluationResult, level: LevelConfig) => void;
  ignitionStep: (stepIndex: number) => void;
  outcome: (payload: {
    kind: 'captured' | 'tangled' | 'missed' | 'victory';
    title: string;
    detail: string;
    primaryLabel: string;
    showSecondary?: boolean;
  }) => void;
}

interface KelpRuntime {
  sprite: Phaser.GameObjects.Image;
  coord: number;
  drifting: boolean;
  driftSpeed: number;
  driftPhase: number;
  driftAmp: number;
  baseScale: number;
  tangledHit: boolean;
}

interface BubbleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface PolarityRing {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: number;
  alpha: number;
}

interface CurrentStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export class OceanScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<SceneEvents>();

  private audio!: AudioController;
  private levelIndex = 0;
  private phase: RunPhase = 'title';
  private score = 0;
  private lives = 3;
  private attemptsOnLevel = 0;

  private slotValues: (RationalFactor | null)[] = [];
  private activeSlotIndex = 0;
  private lastEval!: EvaluationResult;

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private trackLeft = 90;
  private trackRight = 1190;
  private trackY = 320;
  private droneBaseScale = 0.34;

  // World objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private axisLabels: Phaser.GameObjects.Text[] = [];
  private drone!: Phaser.GameObjects.Image;
  private buoy!: Phaser.GameObjects.Image;
  private buoyLabel!: Phaser.GameObjects.Text;
  private droneCoordLabel!: Phaser.GameObjects.Text;
  private flipCallout!: Phaser.GameObjects.Text;
  private kelpItems: KelpRuntime[] = [];

  // Simulation state
  private simTime = 0;
  private droneCoord = 0;
  private droneHeading: 1 | -1 = 1;
  private droneVisualScaleX = 0.34;
  private targetVisualScaleX = 0.34;
  private flipFlashTimer = 0;

  // Ignition & flight state
  private ignitionTimer = 0;
  private ignitionStepIdx = -1;
  private flightStartCoord = 0;
  private flightEndCoord = 0;
  private flightElapsed = 0;
  private flightDuration = 1.4;
  private tangleShakeTimer = 0;
  private tangleCoord = 0;

  // Ambient particles
  private bubbles: BubbleParticle[] = [];
  private rings: PolarityRing[] = [];
  private streaks: CurrentStreak[] = [];
  private sonarPingTimer = 0;
  private bubbleEmitTimer = 0;

  // Gamepad edge tracking
  private prevPadButtons: boolean[] = [];

  constructor() {
    super({ key: 'OceanScene' });
  }

  public setAudio(audio: AudioController): void {
    this.audio = audio;
  }

  preload(): void {
    this.load.image('ocean_bg', 'assets/backgrounds/ocean_bg.png');
    this.load.image('drone', 'assets/sprites/drone.png');
    this.load.image('buoy', 'assets/sprites/buoy.png');
    this.load.image('kelp', 'assets/sprites/kelp.png');
  }

  create(): void {
    this.simTime = 0;
    this.bubbles = [];
    this.rings = [];
    this.streaks = [];
    this.axisLabels = [];
    this.kelpItems = [];

    this.viewW = this.scale.width || 1280;
    this.viewH = this.scale.height || 720;

    // 1. Seamless scrolling ocean background
    this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'ocean_bg').setOrigin(0, 0).setDepth(0);

    // 2. Oceanographic grid, sonar rings, and track graphics
    this.gridGfx = this.add.graphics().setDepth(2);

    // 3. Target buoy
    this.buoy = this.add.image(0, 0, 'buoy').setOrigin(0.5, 0.68).setDepth(6);
    this.buoyLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        color: '#38e8ff',
        backgroundColor: 'rgba(4, 20, 36, 0.85)',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(12);

    // 4. Submarine drone
    this.drone = this.add.image(0, 0, 'drone').setOrigin(0.5, 0.53).setDepth(8);
    this.droneCoordLabel = this.add
      .text(0, 0, '0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#ffd43b',
        backgroundColor: 'rgba(4, 20, 36, 0.85)',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0.5, 1)
      .setDepth(12);

    this.flipCallout = this.add
      .text(0, 0, '180° FLIP!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ff9f2e',
        stroke: '#041524',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 1)
      .setDepth(15)
      .setAlpha(0);

    // 5. Dynamic vector arrows, bubbles, polarity rings
    this.fxGfx = this.add.graphics().setDepth(10);

    // Initialize ambient current streaks
    for (let i = 0; i < 24; i++) {
      this.streaks.push({
        x: Math.random() * this.viewW,
        y: Math.random() * this.viewH,
        len: 35 + Math.random() * 80,
        speed: 18 + Math.random() * 34,
        alpha: 0.08 + Math.random() * 0.14,
      });
    }

    this.computeLayout();
    this.loadLevel(0, true);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.viewW = Math.max(320, gameSize.width);
    this.viewH = Math.max(240, gameSize.height);
    if (this.bgTile) {
      this.bgTile.setSize(this.viewW, this.viewH);
      const scaleY = this.viewH / 1024;
      this.bgTile.setTileScale(scaleY, scaleY);
    }
    this.computeLayout();
    this.rebuildAxisLabels();
    this.syncWorldPositions();
  }

  private computeLayout(): void {
    const compact = this.viewH < 480;
    const topMargin = compact ? 52 : 76;
    const bottomMargin = compact ? 132 : 178;
    const sidePad = Math.max(44, Math.min(96, this.viewW * 0.075));

    this.trackLeft = sidePad;
    this.trackRight = this.viewW - sidePad;
    this.trackY = topMargin + (this.viewH - topMargin - bottomMargin) * 0.52;

    const trackSpan = Math.max(260, this.trackRight - this.trackLeft);
    this.droneBaseScale = Phaser.Math.Clamp(trackSpan / 3200, 0.22, 0.38);

    if (this.bgTile) {
      this.bgTile.setSize(this.viewW, this.viewH);
      const bgScale = Math.max(this.viewH / 1024, 0.5);
      this.bgTile.setTileScale(bgScale, bgScale);
    }

    if (this.buoy) {
      const buoyScale = Phaser.Math.Clamp(this.droneBaseScale * 0.92, 0.2, 0.34);
      this.buoy.setScale(buoyScale);
    }

    for (const k of this.kelpItems) {
      k.baseScale = Phaser.Math.Clamp(this.droneBaseScale * 1.12, 0.24, 0.42);
      k.sprite.setScale(k.baseScale);
    }

    this.targetVisualScaleX = this.droneHeading * this.droneBaseScale;
    this.droneVisualScaleX = this.targetVisualScaleX;
    if (this.drone) {
      this.drone.setScale(this.droneVisualScaleX, this.droneBaseScale);
    }
  }

  public getCurrentLevel(): LevelConfig {
    return LEVELS[this.levelIndex];
  }

  public startGame(): void {
    this.score = 0;
    this.lives = 3;
    this.phase = 'programming';
    this.loadLevel(0, false);
    this.audio?.play('ping', { volume: 0.6 });
  }

  public loadLevel(index: number, keepTitlePhase = false): void {
    this.levelIndex = Phaser.Math.Clamp(index, 0, LEVELS.length - 1);
    const lvl = this.getCurrentLevel();

    this.slotValues = Array.from({ length: lvl.slotCount }, () => null);
    this.activeSlotIndex = 0;
    this.attemptsOnLevel = 0;
    this.droneCoord = lvl.startCoord;
    this.droneHeading = 1;
    this.targetVisualScaleX = this.droneBaseScale;
    this.droneVisualScaleX = this.droneBaseScale;
    this.tangleShakeTimer = 0;
    this.flipFlashTimer = 0;
    this.ignitionStepIdx = -1;
    if (!keepTitlePhase) {
      this.phase = 'programming';
    }

    // Clear old kelp sprites
    for (const k of this.kelpItems) {
      k.sprite.destroy();
    }
    this.kelpItems = [];

    // Spawn kelp hazards for this level
    const kelpScale = Phaser.Math.Clamp(this.droneBaseScale * 1.12, 0.24, 0.42);
    for (const cfg of lvl.kelp) {
      const sp = this.add.image(this.coordToX(cfg.coord), this.trackY, 'kelp').setOrigin(0.5, 0.67).setScale(kelpScale).setDepth(7);
      this.kelpItems.push({
        sprite: sp,
        coord: cfg.coord,
        drifting: Boolean(cfg.drifting),
        driftSpeed: cfg.driftSpeed ?? 1.4,
        driftPhase: cfg.driftPhase ?? 0,
        driftAmp: cfg.driftAmp ?? 90,
        baseScale: kelpScale,
        tangledHit: false,
      });
    }

    this.buoy.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.drone.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.drone.setRotation(0);

    this.rebuildAxisLabels();
    this.recomputeEvaluation(false);
    this.syncWorldPositions();
    this.emitState();
  }

  public setActiveSlot(slotIndex: number): void {
    if (this.phase !== 'programming') return;
    const lvl = this.getCurrentLevel();
    if (slotIndex < 0 || slotIndex >= lvl.slotCount) return;

    // If clicking an already-filled active slot, clear it for quick editing
    if (this.activeSlotIndex === slotIndex && this.slotValues[slotIndex] !== null) {
      this.slotValues[slotIndex] = null;
      this.audio?.play('click', { rate: 0.85 });
      this.recomputeEvaluation(true);
      this.emitState();
      return;
    }

    this.activeSlotIndex = slotIndex;
    this.audio?.play('click');
    this.emitState();
  }

  public selectChipByIndex(chipIndex: number): void {
    if (this.phase !== 'programming') return;
    const lvl = this.getCurrentLevel();
    const chip = lvl.choices[chipIndex];
    if (!chip) return;

    const prevHeading = this.lastEval?.finalHeading ?? 1;
    this.slotValues[this.activeSlotIndex] = chip;

    // Advance active slot to next empty slot if available
    const nextEmpty = this.slotValues.findIndex((s) => s === null);
    if (nextEmpty !== -1) {
      this.activeSlotIndex = nextEmpty;
    }

    this.recomputeEvaluation(true);
    const newHeading = this.lastEval.finalHeading;

    if (newHeading !== prevHeading) {
      this.triggerPolarityFlipVisual(newHeading, chip.isNegative ? '180° FLIP!' : 'FLIPPED!');
    } else {
      this.audio?.play('click', { rate: chip.isNegative ? 0.92 : 1.08 });
      this.spawnPolarityRing(this.drone.x, this.drone.y, newHeading > 0 ? 0x38e8ff : 0xff9f2e, 54);
    }

    this.emitState();
  }

  public resetExpression(): void {
    if (this.phase === 'igniting' || this.phase === 'moving') return;
    const lvl = this.getCurrentLevel();
    this.slotValues = Array.from({ length: lvl.slotCount }, () => null);
    this.activeSlotIndex = 0;
    this.droneCoord = lvl.startCoord;
    this.tangleShakeTimer = 0;
    this.drone.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.drone.setRotation(0);
    for (const k of this.kelpItems) {
      k.tangledHit = false;
    }
    this.phase = 'programming';
    this.recomputeEvaluation(true);
    this.syncWorldPositions();
    this.audio?.play('click', { rate: 0.8 });
    this.emitState();
  }

  public retryAfterRun(): void {
    if (this.phase !== 'tangled' && this.phase !== 'missed') return;
    const lvl = this.getCurrentLevel();
    this.droneCoord = lvl.startCoord;
    this.tangleShakeTimer = 0;
    this.drone.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
    this.drone.setRotation(0);
    for (const k of this.kelpItems) {
      k.tangledHit = false;
    }
    this.phase = 'programming';
    this.recomputeEvaluation(false);
    this.syncWorldPositions();
    this.audio?.play('ping', { volume: 0.45, rate: 0.95 });
    this.emitState();
  }

  public nextLevel(): void {
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1, false);
      this.audio?.play('ping', { volume: 0.6, rate: 1.1 });
    } else {
      // Restart full mission
      this.startGame();
    }
  }

  public launch(): void {
    if (this.phase !== 'programming') return;
    if (!this.lastEval.complete || !this.lastEval.valid || this.lastEval.value === null) return;

    this.attemptsOnLevel += 1;
    this.phase = 'igniting';
    this.ignitionTimer = 0;
    this.ignitionStepIdx = -1;

    // Reset heading to +1 at start of ignition so player watches every negative sign flip 180° in sequence!
    this.droneHeading = 1;
    this.targetVisualScaleX = this.droneBaseScale;
    this.emitState();
  }

  private recomputeEvaluation(animateHeading: boolean): void {
    const lvl = this.getCurrentLevel();
    this.lastEval = evaluateExpression(lvl.parts, this.slotValues);
    this.droneHeading = this.lastEval.finalHeading;
    this.targetVisualScaleX = this.droneHeading * this.droneBaseScale;
    if (!animateHeading) {
      this.droneVisualScaleX = this.targetVisualScaleX;
    }
  }

  private triggerPolarityFlipVisual(newHeading: 1 | -1, text: string): void {
    this.droneHeading = newHeading;
    this.targetVisualScaleX = newHeading * this.droneBaseScale;
    this.flipFlashTimer = 0.72;
    this.flipCallout.setText(text);
    this.flipCallout.setColor(newHeading > 0 ? '#38e8ff' : '#ff9f2e');
    this.flipCallout.setPosition(this.drone.x, this.drone.y - 44);
    this.flipCallout.setAlpha(1);
    this.spawnPolarityRing(this.drone.x, this.drone.y, newHeading > 0 ? 0x38e8ff : 0xff9f2e, 78);
    this.audio?.play('flip', { rate: newHeading > 0 ? 1.12 : 0.92 });
  }

  private spawnPolarityRing(x: number, y: number, color: number, maxR: number): void {
    this.rings.push({ x, y, r: 10, maxR, color, alpha: 0.95 });
  }

  private spawnBubble(x: number, y: number, vx: number, vy: number, r = 3): void {
    if (this.bubbles.length > 90) return;
    this.bubbles.push({
      x,
      y,
      vx,
      vy,
      r,
      alpha: 0.8,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.55,
    });
  }

  private coordToX(coord: number): number {
    const lvl = this.getCurrentLevel();
    const t = (coord - lvl.minCoord) / (lvl.maxCoord - lvl.minCoord);
    return this.trackLeft + t * (this.trackRight - this.trackLeft);
  }

  private rebuildAxisLabels(): void {
    for (const lbl of this.axisLabels) {
      lbl.destroy();
    }
    this.axisLabels = [];

    const lvl = this.getCurrentLevel();
    const span = lvl.maxCoord - lvl.minCoord;
    const step = span <= 24 ? 2 : 4;

    for (let c = Math.ceil(lvl.minCoord / step) * step; c <= lvl.maxCoord; c += step) {
      const x = this.coordToX(c);
      const isOrigin = c === 0;
      const txt = this.add
        .text(x, this.trackY + 46, formatCoord(c), {
          fontFamily: 'SpaceMono, monospace',
          fontSize: isOrigin ? '14px' : '11px',
          color: isOrigin ? '#ffd43b' : c > 0 ? '#66c9e0' : '#d99a5b',
        })
        .setOrigin(0.5, 0)
        .setDepth(4);
      this.axisLabels.push(txt);
    }
  }

  private syncWorldPositions(): void {
    const lvl = this.getCurrentLevel();
    const bob = Math.sin(this.simTime * 2.4) * 5;

    // Target buoy position
    const bx = this.coordToX(lvl.targetCoord);
    const by = this.trackY + Math.sin(this.simTime * 2.0 + 1.1) * 6;
    this.buoy.setPosition(bx, by);
    this.buoyLabel.setText(`TARGET ${formatCoord(lvl.targetCoord)}`);
    this.buoyLabel.setColor(lvl.targetCoord >= 0 ? '#38e8ff' : '#ff9f2e');
    this.buoyLabel.setPosition(bx, by - 58);

    // Kelp positions
    for (const k of this.kelpItems) {
      const kx = this.coordToX(k.coord);
      let ky = this.trackY + Math.sin(this.simTime * 1.8 + k.driftPhase) * 6;
      if (k.drifting) {
        const clampedAmp = Math.min(k.driftAmp, (this.viewH < 480 ? 58 : 96));
        ky = this.trackY + Math.sin(this.simTime * k.driftSpeed + k.driftPhase) * clampedAmp;
      }
      k.sprite.setPosition(kx, ky);
      k.sprite.setRotation(Math.sin(this.simTime * 2.2 + k.driftPhase) * 0.07);
    }

    // Drone position
    const dx = this.coordToX(this.droneCoord);
    const shakeX = this.tangleShakeTimer > 0 ? Math.sin(this.simTime * 55) * 6 : 0;
    const shakeY = this.tangleShakeTimer > 0 ? Math.cos(this.simTime * 48) * 4 : 0;
    const dy = this.trackY + bob + shakeY;
    this.drone.setPosition(dx + shakeX, dy);
    this.drone.setScale(this.droneVisualScaleX, this.droneBaseScale);

    this.droneCoordLabel.setText(formatCoord(this.droneCoord));
    this.droneCoordLabel.setPosition(dx, dy - 26);

    if (this.flipFlashTimer > 0) {
      this.flipCallout.setPosition(dx, dy - 52 - (0.72 - this.flipFlashTimer) * 26);
      this.flipCallout.setAlpha(Math.min(1, this.flipFlashTimer * 2.2));
    } else {
      this.flipCallout.setAlpha(0);
    }
  }

  public stepSimulation(dt: number): void {
    const lvl = this.getCurrentLevel();
    this.simTime += dt;

    // Scroll ocean background gently with current
    if (this.bgTile) {
      this.bgTile.tilePositionX -= lvl.currentKnots * 26 * dt;
    }

    // Update ambient current streaks
    const dir = lvl.currentKnots >= 0 ? 1 : -1;
    for (const s of this.streaks) {
      s.x += dir * s.speed * dt;
      if (s.x > this.viewW + 100) s.x = -100;
      if (s.x < -100) s.x = this.viewW + 100;
    }

    // Periodic sonar ping ring around target buoy
    this.sonarPingTimer += dt;
    if (this.sonarPingTimer >= 2.2) {
      this.sonarPingTimer = 0;
      this.spawnPolarityRing(
        this.buoy.x,
        this.buoy.y - 16,
        lvl.targetCoord >= 0 ? 0x38e8ff : 0xff9f2e,
        74,
      );
    }

    // Smoothly interpolate drone's 180-degree visual flip
    const flipRate = 14;
    this.droneVisualScaleX += (this.targetVisualScaleX - this.droneVisualScaleX) * Math.min(1, dt * flipRate);

    if (this.flipFlashTimer > 0) {
      this.flipFlashTimer = Math.max(0, this.flipFlashTimer - dt);
    }

    if (this.tangleShakeTimer > 0) {
      this.tangleShakeTimer = Math.max(0, this.tangleShakeTimer - dt);
    }

    // Ambient title demo sway
    if (this.phase === 'title') {
      this.droneCoord = Math.sin(this.simTime * 0.65) * 4.5;
      const newH: 1 | -1 = Math.cos(this.simTime * 0.65) >= 0 ? 1 : -1;
      this.droneHeading = newH;
      this.targetVisualScaleX = newH * this.droneBaseScale;
    }

    // Sequenced Polarity Ignition Phase
    if (this.phase === 'igniting') {
      this.ignitionTimer += dt;
      const stepDuration = 0.34;
      const expectedStep = Math.floor(this.ignitionTimer / stepDuration);

      if (expectedStep > this.ignitionStepIdx && expectedStep < this.lastEval.steps.length) {
        this.ignitionStepIdx = expectedStep;
        const step = this.lastEval.steps[expectedStep];
        this.bus.emit('ignitionStep', expectedStep);
        if (step.flipped) {
          this.triggerPolarityFlipVisual(step.headingAfter, `${step.label} → 180° FLIP!`);
        } else {
          this.spawnPolarityRing(this.drone.x, this.drone.y, 0x38e8ff, 50);
          this.audio?.play('ping', { volume: 0.45, rate: 1.15 });
        }
      }

      if (this.ignitionTimer >= this.lastEval.steps.length * stepDuration + 0.16) {
        this.phase = 'moving';
        this.flightStartCoord = lvl.startCoord;
        this.flightEndCoord = Phaser.Math.Clamp(
          this.lastEval.value ?? 0,
          lvl.minCoord,
          lvl.maxCoord,
        );
        this.flightElapsed = 0;
        const dist = Math.abs(this.flightEndCoord - this.flightStartCoord);
        this.flightDuration = Phaser.Math.Clamp(0.65 + dist * 0.065, 0.75, 1.85);
        this.audio?.play('thrust', { volume: 0.65 });
        this.emitState();
      }
    }

    // Propulsion Flight Phase
    if (this.phase === 'moving') {
      this.flightElapsed += dt;
      const rawT = Math.min(1, this.flightElapsed / this.flightDuration);
      // Smooth ease-out cubic
      const easedT = 1 - Math.pow(1 - rawT, 3);
      this.droneCoord = Phaser.Math.Linear(this.flightStartCoord, this.flightEndCoord, easedT);

      // Emit thruster jet bubbles behind drone
      this.bubbleEmitTimer += dt;
      if (this.bubbleEmitTimer >= 0.03) {
        this.bubbleEmitTimer = 0;
        const tailX = this.drone.x - this.droneHeading * (this.droneBaseScale * 155);
        this.spawnBubble(
          tailX,
          this.drone.y + (Math.random() - 0.5) * 14,
          -this.droneHeading * (45 + Math.random() * 50),
          -18 - Math.random() * 24,
          2.2 + Math.random() * 2.8,
        );
      }

      // Check kelp hazard collision along trajectory
      const droneY = this.trackY + Math.sin(this.simTime * 2.4) * 5;
      for (const k of this.kelpItems) {
        const horizDist = Math.abs(this.droneCoord - k.coord);
        const vertDist = Math.abs(k.sprite.y - droneY);
        if (horizDist < 0.72 && vertDist < 42) {
          k.tangledHit = true;
          this.tangleCoord = k.coord;
          this.handleKelpTangle();
          break;
        }
      }

      if (this.phase === 'moving' && rawT >= 1) {
        this.droneCoord = this.lastEval.value ?? this.flightEndCoord;
        this.resolveArrival();
      }
    } else {
      // Gentle idle bubbles from propeller
      this.bubbleEmitTimer += dt;
      if (this.bubbleEmitTimer >= 0.24) {
        this.bubbleEmitTimer = 0;
        const tailX = this.drone.x - this.droneHeading * (this.droneBaseScale * 140);
        this.spawnBubble(tailX, this.drone.y, -this.droneHeading * 10, -22, 2.2);
      }
    }

    // Update bubbles
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.alpha = Math.max(0, 0.8 * (1 - b.life / b.maxLife));
      if (b.life >= b.maxLife) {
        this.bubbles.splice(i, 1);
      }
    }

    // Update polarity / sonar rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.r += (r.maxR - r.r) * Math.min(1, dt * 4.5) + 28 * dt;
      r.alpha = Math.max(0, 1 - r.r / r.maxR);
      if (r.r >= r.maxR) {
        this.rings.splice(i, 1);
      }
    }

    this.syncWorldPositions();
    this.drawGraphics();
  }

  private handleKelpTangle(): void {
    this.phase = 'tangled';
    this.tangleShakeTimer = 0.55;
    this.lives = Math.max(1, this.lives - 1);
    this.drone.setTint(0x66e88a).setTintMode(Phaser.TintModes.MULTIPLY);
    this.drone.setRotation(this.droneHeading * -0.18);
    this.spawnPolarityRing(this.drone.x, this.drone.y, 0xff5964, 88);
    this.audio?.play('tangle', { volume: 0.75 });
    this.emitState();

    const lvl = this.getCurrentLevel();
    const wrongSide =
      (lvl.targetCoord > 0 && this.tangleCoord < 0) ||
      (lvl.targetCoord < 0 && this.tangleCoord > 0);
    const hint = wrongSide
      ? `Propellers tangled in kelp at ${formatCoord(this.tangleCoord)}! Your expression sent the drone in the opposite sign direction.`
      : `Propellers tangled in drifting kelp at ${formatCoord(this.tangleCoord)}! Watch the kelp drift cycle and launch when the lane clears.`;

    this.bus.emit('outcome', {
      kind: 'tangled',
      title: 'Propellers Tangled!',
      detail: hint,
      primaryLabel: 'Retry Sector',
    });
  }

  private resolveArrival(): void {
    const lvl = this.getCurrentLevel();
    const actual = this.lastEval.value ?? 0;
    const hit = Math.abs(actual - lvl.targetCoord) < 0.08;

    if (hit) {
      const bonus = this.attemptsOnLevel === 1 ? 150 : 100;
      this.score += bonus;
      this.buoy.setTint(0x34f5a8).setTintMode(Phaser.TintModes.MULTIPLY);
      this.spawnPolarityRing(this.buoy.x, this.buoy.y, 0x34f5a8, 110);
      this.spawnPolarityRing(this.buoy.x, this.buoy.y, 0x38e8ff, 78);

      const isFinal = this.levelIndex + 1 >= LEVELS.length;
      if (isFinal) {
        this.phase = 'victory';
        this.audio?.play('victory', { volume: 0.78 });
        this.emitState();
        this.bus.emit('outcome', {
          kind: 'victory',
          title: 'All Sectors Navigated!',
          detail: `Exact hit at ${formatCoord(actual)} (+${bonus} pts). Final Score: ${this.score}. You mastered signed rational multiplication & division!`,
          primaryLabel: 'Play Again',
        });
      } else {
        this.phase = 'captured';
        this.audio?.play('buoy', { volume: 0.75 });
        this.emitState();
        this.bus.emit('outcome', {
          kind: 'captured',
          title: 'Target Buoy Captured!',
          detail: `Exact hit at ${formatCoord(actual)}! (${this.lastEval.summaryText}) +${bonus} pts`,
          primaryLabel: 'Next Sector',
        });
      }
    } else {
      this.phase = 'missed';
      this.audio?.play('miss', { volume: 0.7 });
      this.emitState();

      const sameSign = (actual >= 0 && lvl.targetCoord >= 0) || (actual < 0 && lvl.targetCoord < 0);
      const hint = !sameSign
        ? `Drone reached ${formatCoord(actual)}, but the buoy is at ${formatCoord(lvl.targetCoord)}. Check your count of negative factors (even = +, odd = -)!`
        : `Drone reached ${formatCoord(actual)} (right direction!), but target buoy is at ${formatCoord(lvl.targetCoord)}. Adjust your magnitude.`;

      this.bus.emit('outcome', {
        kind: 'missed',
        title: `Off Target (${formatCoord(actual)})`,
        detail: hint,
        primaryLabel: 'Adjust & Retry',
      });
    }
  }

  private drawGraphics(): void {
    const lvl = this.getCurrentLevel();
    this.gridGfx.clear();
    this.fxGfx.clear();

    // 1. Subtle oceanographic depth grid
    this.gridGfx.lineStyle(1, 0x38e8ff, 0.08);
    const gridStep = 64;
    for (let x = this.trackLeft; x <= this.trackRight; x += gridStep) {
      this.gridGfx.lineBetween(x, 60, x, this.viewH - 120);
    }
    for (let y = 90; y < this.viewH - 130; y += gridStep) {
      this.gridGfx.lineBetween(this.trackLeft, y, this.trackRight, y);
    }

    // 2. Ambient ocean current flow lines
    for (const s of this.streaks) {
      this.gridGfx.lineStyle(1.5, 0x7ef2ff, s.alpha);
      this.gridGfx.lineBetween(s.x, s.y, s.x + s.len, s.y);
    }

    // 3. Horizontal signed number-line track
    const originX = this.coordToX(0);
    // Negative half (amber glow)
    this.gridGfx.lineStyle(3, 0xff9f2e, 0.45);
    this.gridGfx.lineBetween(this.trackLeft, this.trackY + 34, originX, this.trackY + 34);
    // Positive half (cyan glow)
    this.gridGfx.lineStyle(3, 0x38e8ff, 0.5);
    this.gridGfx.lineBetween(originX, this.trackY + 34, this.trackRight, this.trackY + 34);

    // Origin 0 vertical beacon
    this.gridGfx.lineStyle(2, 0xffd43b, 0.65);
    this.gridGfx.lineBetween(originX, this.trackY - 66, originX, this.trackY + 42);
    this.gridGfx.fillStyle(0xffd43b, 0.9);
    this.gridGfx.fillCircle(originX, this.trackY + 34, 5);

    // Coordinate ticks
    const span = lvl.maxCoord - lvl.minCoord;
    const majorStep = span <= 24 ? 2 : 4;
    for (let c = Math.ceil(lvl.minCoord); c <= Math.floor(lvl.maxCoord); c += 1) {
      const x = this.coordToX(c);
      const isMajor = c % majorStep === 0;
      const tickColor = c === 0 ? 0xffd43b : c > 0 ? 0x38e8ff : 0xff9f2e;
      this.gridGfx.lineStyle(isMajor ? 2 : 1, tickColor, isMajor ? 0.8 : 0.35);
      this.gridGfx.lineBetween(x, this.trackY + 34 - (isMajor ? 9 : 4), x, this.trackY + 34 + (isMajor ? 9 : 4));
    }

    // Target buoy vertical tether & coordinate marker
    const targetX = this.coordToX(lvl.targetCoord);
    const targetColor = lvl.targetCoord >= 0 ? 0x38e8ff : 0xff9f2e;
    this.gridGfx.lineStyle(2, targetColor, 0.55);
    this.gridGfx.lineBetween(targetX, this.buoy.y + 30, targetX, this.trackY + 34);
    this.gridGfx.fillStyle(targetColor, 0.95);
    this.gridGfx.fillCircle(targetX, this.trackY + 34, 5);

    // 4. Drifting kelp lane warning indicator
    for (const k of this.kelpItems) {
      if (k.drifting) {
        const distToLane = Math.abs(k.sprite.y - this.trackY);
        const inDanger = distToLane < 46;
        this.fxGfx.lineStyle(2, inDanger ? 0xff5964 : 0x34f5a8, inDanger ? 0.65 : 0.22);
        this.fxGfx.strokeCircle(k.sprite.x, k.sprite.y, inDanger ? 34 : 26);
      }
    }

    // 5. Glowing Directional Vector Arrow from the drone's nose
    if (this.phase === 'programming' || this.phase === 'igniting' || this.phase === 'moving') {
      const vecColor = this.droneHeading > 0 ? 0x38e8ff : 0xff9f2e;
      const pulse = 0.8 + 0.2 * Math.sin(this.simTime * 7);
      const noseOffset = this.droneBaseScale * 170;
      const arrowLen = this.phase === 'moving' ? 88 : 68 + 10 * Math.sin(this.simTime * 5);
      const startX = this.drone.x + this.droneHeading * noseOffset;
      const endX = startX + this.droneHeading * arrowLen;
      const y = this.drone.y;

      // Outer glow shaft
      this.fxGfx.lineStyle(8, vecColor, 0.22 * pulse);
      this.fxGfx.lineBetween(startX, y, endX, y);
      // Core glowing vector shaft
      this.fxGfx.lineStyle(3, vecColor, 0.95 * pulse);
      this.fxGfx.lineBetween(startX, y, endX, y);

      // Arrowhead chevron
      const headSize = 11;
      this.fxGfx.fillStyle(vecColor, 0.95 * pulse);
      this.fxGfx.fillTriangle(
        endX + this.droneHeading * 6,
        y,
        endX - this.droneHeading * headSize,
        y - headSize * 0.72,
        endX - this.droneHeading * headSize,
        y + headSize * 0.72,
      );
    }

    // 6. Animated propeller spin highlight behind drone
    const propX = this.drone.x - this.droneHeading * (this.droneBaseScale * 138);
    const propSpin = Math.sin(this.simTime * (this.phase === 'moving' ? 38 : 16));
    this.fxGfx.lineStyle(2.5, 0x8ef5ff, 0.7);
    this.fxGfx.lineBetween(propX, this.drone.y - 12 * Math.abs(propSpin), propX, this.drone.y + 12 * Math.abs(propSpin));

    // 7. Bubbles
    for (const b of this.bubbles) {
      this.fxGfx.lineStyle(1.2, 0xb8f7ff, b.alpha);
      this.fxGfx.strokeCircle(b.x, b.y, b.r);
    }

    // 8. Expanding polarity / sonar rings
    for (const r of this.rings) {
      this.fxGfx.lineStyle(2.5, r.color, r.alpha);
      this.fxGfx.strokeCircle(r.x, r.y, r.r);
    }
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads.find((p) => p && p.connected);
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const cur = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.prevPadButtons[idx]);
      return cur && !prev;
    };

    if (this.phase === 'title' && pressed(0)) {
      this.audio?.unlockAndStartBgm();
      this.startGame();
    } else if (this.phase === 'programming') {
      if (pressed(0)) this.launch();
      if (pressed(1)) this.resetExpression();
      if (pressed(14)) this.setActiveSlot(Math.max(0, this.activeSlotIndex - 1));
      if (pressed(15)) this.setActiveSlot(Math.min(this.getCurrentLevel().slotCount - 1, this.activeSlotIndex + 1));
    } else if (this.phase === 'captured' && pressed(0)) {
      this.nextLevel();
    } else if ((this.phase === 'tangled' || this.phase === 'missed') && pressed(0)) {
      this.retryAfterRun();
    }

    this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad();
    this.stepSimulation(dt);
  }

  public getStateSnapshot(): GameStateSnapshot {
    const lvl = this.getCurrentLevel();
    const screen: 'title' | 'playing' | 'gameover' =
      this.phase === 'title' ? 'title' : this.phase === 'victory' ? 'gameover' : 'playing';

    return {
      screen,
      phase: this.phase,
      levelIndex: this.levelIndex,
      levelCount: LEVELS.length,
      score: this.score,
      lives: this.lives,
      attemptsOnLevel: this.attemptsOnLevel,
      targetCoord: lvl.targetCoord,
      droneCoord: Math.round(this.droneCoord * 100) / 100,
      droneHeading: this.droneHeading,
      selectedSlots: this.slotValues.map((s) => s?.label ?? null),
      player: {
        x: Math.round(this.drone?.x ?? 0),
        y: Math.round(this.drone?.y ?? 0),
        coord: Math.round(this.droneCoord * 100) / 100,
        heading: this.droneHeading,
      },
    };
  }

  public getActiveSlotIndex(): number {
    return this.activeSlotIndex;
  }

  public getLastEvaluation(): EvaluationResult {
    return this.lastEval;
  }

  private emitState(): void {
    this.bus.emit('stateChanged', this.getStateSnapshot(), this.lastEval, this.getCurrentLevel());
  }
}
