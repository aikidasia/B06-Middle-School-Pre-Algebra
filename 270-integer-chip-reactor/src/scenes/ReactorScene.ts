import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { LEVELS, formatChipText, formatUnits } from '../levels';
import type { ReactorAudio } from '../audio';
import type { GameScreen, InteractionMode, LevelConfig, ReactorTelemetry } from '../types';

interface IonNode {
  id: number;
  sign: 1 | -1;
  slotIndex: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Arc;
  baseX: number;
  baseY: number;
  bobPhase: number;
  dragging: boolean;
  busy: boolean;
}

interface AmbientOrb {
  sprite: Phaser.GameObjects.Image;
  angle: number;
  radiusFrac: number;
  speed: number;
}

const GRID_COLS = 5;
const GRID_ROWS = 4;
const MAX_SLOTS = GRID_COLS * GRID_ROWS;

export class ReactorScene extends Phaser.Scene {
  public readonly bus = new EventEmitter();
  private audio!: ReactorAudio;

  // Game progression & telemetry
  private screen: GameScreen = 'title';
  private levelIndex = 0;
  private score = 0;
  private streak = 0;
  private attempts = 0;
  private correctCount = 0;
  private predictedUnits = 0;
  private mode: InteractionMode = 'pair';
  private extractedPos = 0;
  private extractedNeg = 0;
  private zeroPairsSpawned = 0;
  private pairsAnnihilated = 0;

  // Display objects
  private bg!: Phaser.GameObjects.Image;
  private chamberGlow!: Phaser.GameObjects.Arc;
  private ringGfx!: Phaser.GameObjects.Graphics;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private beamGfx!: Phaser.GameObjects.Graphics;
  private warningFlash!: Phaser.GameObjects.Rectangle;
  private extractPort!: Phaser.GameObjects.Image;
  private extractPortLabel!: Phaser.GameObjects.Text;
  private tweezers!: Phaser.GameObjects.Image;

  // Geometry computed by layoutScene
  private cx = 640;
  private cy = 360;
  private ringRadius = 200;
  private cellSize = 64;
  private slotPositions: { x: number; y: number }[] = [];
  private portX = 900;
  private portY = 360;
  private portRadius = 46;

  // Entities
  private ions: IonNode[] = [];
  private nextIonId = 1;
  private selectedIonId: number | null = null;
  private draggedIon: IonNode | null = null;
  private ambientOrbs: AmbientOrb[] = [];

  // Animation timers
  private simTime = 0;
  private ringPulse = 0;
  private ringStateColor = 0x22e5ff;
  private warningAlpha = 0;
  private stabilizeLockTimer = 0;
  private pointerX = 640;
  private pointerY = 360;
  private pointerInside = false;
  private isCoarsePointer = false;

  private boundResize?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'ReactorScene' });
  }

  public setAudio(audio: ReactorAudio): void {
    this.audio = audio;
  }

  preload(): void {
    this.load.image('lab_chamber', 'assets/backgrounds/lab_chamber.png');
    this.load.image('ion_positive', 'assets/sprites/ion_positive.png');
    this.load.image('ion_negative', 'assets/sprites/ion_negative.png');
    this.load.image('tweezers', 'assets/sprites/tweezers.png');
    this.load.image('extraction_port', 'assets/sprites/extraction_port.png');
  }

  init(): void {
    this.screen = 'title';
    this.levelIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.attempts = 0;
    this.correctCount = 0;
    this.predictedUnits = 0;
    this.mode = 'pair';
    this.extractedPos = 0;
    this.extractedNeg = 0;
    this.zeroPairsSpawned = 0;
    this.pairsAnnihilated = 0;
    this.ions = [];
    this.ambientOrbs = [];
    this.selectedIonId = null;
    this.draggedIon = null;
    this.simTime = 0;
    this.ringPulse = 0;
    this.warningAlpha = 0;
    this.stabilizeLockTimer = 0;
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
  }

  create(): void {
    // Create reusable soft glow particle texture once
    if (!this.textures.exists('spark_dot')) {
      const c = this.textures.createCanvas('spark_dot', 32, 32);
      if (c) {
        const ctx = c.getContext();
        const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.4, 'rgba(255,255,255,0.65)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        c.refresh();
      }
    }

    // Background lab deck
    this.bg = this.add.image(0, 0, 'lab_chamber').setOrigin(0.5).setDepth(0);

    // Subtle interior glow behind grid
    this.chamberGlow = this.add.circle(0, 0, 180, 0x0b1c30, 0.55).setDepth(1);

    // Grid sockets & animated containment ring
    this.gridGfx = this.add.graphics().setDepth(2);
    this.ringGfx = this.add.graphics().setDepth(3);
    this.beamGfx = this.add.graphics().setDepth(14);

    // Extraction Port
    this.extractPort = this.add
      .image(0, 0, 'extraction_port')
      .setOrigin(0.5)
      .setDepth(5)
      .setAlpha(0.95);
    this.extractPortLabel = this.add
      .text(0, 0, 'EXTRACT', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#b8e8ff',
        stroke: '#060c16',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(6);

    // Magnetic ion tweezers indicator (subtle cursor follower on fine pointers)
    this.tweezers = this.add
      .image(0, 0, 'tweezers')
      .setOrigin(0.14, 0.14)
      .setDepth(25)
      .setAlpha(this.isCoarsePointer ? 0 : 0.85);

    // Containment warning red glass flash overlay
    this.warningFlash = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0xff2b4a, 0)
      .setOrigin(0)
      .setDepth(30);

    // Ambient floating ions for the live Title screen
    this.spawnAmbientOrbs();

    // Input handlers
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      this.pointerX = p.x;
      this.pointerY = p.y;
      this.pointerInside = true;
      if (this.draggedIon && !this.draggedIon.busy) {
        this.draggedIon.container.setPosition(p.x, p.y);
      }
    });

    this.input.on('pointerup', () => {
      if (this.draggedIon) {
        this.finishDrag(this.draggedIon);
      }
    });

    this.input.on('gameout', () => {
      this.pointerInside = false;
    });

    // Responsive layout
    this.layoutScene(this.scale.width, this.scale.height);
    this.boundResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResize);

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
      this.clearIons();
    });

    this.emitTelemetry();
    this.bus.emit('ready');
  }

  private spawnAmbientOrbs(): void {
    const configs = [
      { key: 'ion_positive', angle: 0.2, radiusFrac: 0.56, speed: 0.45 },
      { key: 'ion_negative', angle: 1.7, radiusFrac: 0.62, speed: -0.38 },
      { key: 'ion_positive', angle: 3.1, radiusFrac: 0.42, speed: 0.52 },
      { key: 'ion_negative', angle: 4.5, radiusFrac: 0.58, speed: -0.44 },
      { key: 'ion_positive', angle: 5.4, radiusFrac: 0.34, speed: 0.32 },
    ];
    for (const cfg of configs) {
      const sprite = this.add.image(this.cx, this.cy, cfg.key).setDepth(8).setAlpha(0.85);
      this.ambientOrbs.push({ sprite, angle: cfg.angle, radiusFrac: cfg.radiusFrac, speed: cfg.speed });
    }
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bg) return;

    // Cover-scale background
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
    this.warningFlash.setSize(w, h);

    const compact = w < 960 || h < 540;
    const dockW = compact ? 158 : 192;
    const topSpace = compact ? 86 : 114;
    const bottomSpace = h < 410 ? 12 : compact ? 38 : 54;

    const availW = Math.max(220, w - dockW * 2 - 24);
    const availH = Math.max(180, h - topSpace - bottomSpace);

    // Leave room on the right side of the chamber for the Extraction Port
    this.ringRadius = Math.max(88, Math.min(availW * 0.39, availH * 0.45, 225));
    this.portRadius = Math.max(28, Math.min(this.ringRadius * 0.25, 48));

    // Slight left shift so chamber + right extraction port are optically centered between docks
    this.cx = w * 0.5 - this.portRadius * 0.55;
    this.cy = topSpace + availH * 0.5;

    this.chamberGlow.setPosition(this.cx, this.cy).setRadius(this.ringRadius * 0.96);

    // Position Extraction Port on the right rim of the containment chamber
    this.portX = this.cx + this.ringRadius + this.portRadius * 0.85;
    this.portY = this.cy;
    // Clamp so it never overlaps the right HUD dock
    const maxPortX = w - dockW - this.portRadius - 10;
    if (this.portX > maxPortX) {
      const shift = this.portX - maxPortX;
      this.portX -= shift;
      this.cx -= shift * 0.45;
      this.chamberGlow.setPosition(this.cx, this.cy);
    }

    const portScale = (this.portRadius * 2.15) / 256;
    this.extractPort.setPosition(this.portX, this.portY).setScale(portScale);
    this.extractPortLabel
      .setPosition(this.portX, this.portY + this.portRadius + 13)
      .setFontSize(compact ? '11px' : '12px');

    const showPort = this.screen !== 'title';
    this.extractPort.setVisible(showPort);
    this.extractPortLabel.setVisible(showPort);

    // Compute 5x4 grid cell positions inscribed comfortably inside the circular chamber
    const gridW = this.ringRadius * 1.44;
    const gridH = this.ringRadius * 1.15;
    this.cellSize = Math.min(gridW / GRID_COLS, gridH / GRID_ROWS);

    const startX = this.cx - ((GRID_COLS - 1) * this.cellSize) / 2;
    const startY = this.cy - ((GRID_ROWS - 1) * this.cellSize) / 2;

    this.slotPositions = [];
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        this.slotPositions.push({
          x: startX + c * this.cellSize,
          y: startY + r * this.cellSize,
        });
      }
    }

    // Rescale tweezers
    const twScale = Math.max(0.24, Math.min(0.42, (this.cellSize * 1.2) / 256));
    this.tweezers.setScale(twScale);

    // Reposition existing ions to their updated slot coordinates
    const ionScale = (this.cellSize * 0.86) / 256;
    const labelSize = Math.max(12, Math.round(this.cellSize * 0.3));
    for (const ion of this.ions) {
      const pos = this.slotPositions[ion.slotIndex];
      if (pos) {
        ion.baseX = pos.x;
        ion.baseY = pos.y;
        if (!ion.dragging && !ion.busy) {
          ion.container.setPosition(pos.x, pos.y);
        }
      }
      ion.sprite.setScale(ionScale);
      ion.ring.setRadius(this.cellSize * 0.45);
      ion.label.setFontSize(`${labelSize}px`);
    }

    // Rescale ambient orbs
    const ambScale = (this.ringRadius * 0.24) / 256;
    for (const orb of this.ambientOrbs) {
      orb.sprite.setScale(ambScale);
    }

    this.drawGridSockets();
  }

  private drawGridSockets(): void {
    this.gridGfx.clear();
    if (this.screen === 'title') return;

    const r = this.cellSize * 0.38;
    for (const pos of this.slotPositions) {
      this.gridGfx.fillStyle(0x091628, 0.52);
      this.gridGfx.fillCircle(pos.x, pos.y, r);
      this.gridGfx.lineStyle(1.5, 0x3b78a8, 0.28);
      this.gridGfx.strokeCircle(pos.x, pos.y, r);
    }
  }

  // ===== Public Gameplay API =====

  public getCurrentLevel(): LevelConfig {
    return LEVELS[Math.max(0, Math.min(this.levelIndex, LEVELS.length - 1))];
  }

  public getScreen(): GameScreen {
    return this.screen;
  }

  public startShift(startIdx = 0): void {
    this.audio?.unlockAndStartBgm();
    this.levelIndex = Math.max(0, Math.min(startIdx, LEVELS.length - 1));
    if (startIdx === 0) {
      this.score = 0;
      this.streak = 0;
      this.attempts = 0;
      this.correctCount = 0;
    }
    this.setAmbientVisible(false);
    this.loadLevel(this.levelIndex);
  }

  public loadLevel(idx: number): void {
    this.levelIndex = Math.max(0, Math.min(idx, LEVELS.length - 1));
    this.screen = 'playing';
    this.mode = 'pair';
    this.predictedUnits = 0;
    this.extractedPos = 0;
    this.extractedNeg = 0;
    this.zeroPairsSpawned = 0;
    this.pairsAnnihilated = 0;
    this.selectedIonId = null;
    this.draggedIon = null;
    this.stabilizeLockTimer = 0;

    this.clearIons();
    this.extractPort.setVisible(true);
    this.extractPortLabel.setVisible(true);
    this.drawGridSockets();

    const lvl = this.getCurrentLevel();
    const count = Math.abs(lvl.startUnits);
    const sign: 1 | -1 = lvl.startUnits >= 0 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      this.createIon(sign, true);
    }

    this.bus.emit('level-loaded', lvl, this.levelIndex);
    this.bus.emit('status', lvl.prompt, 'info');
    this.emitTelemetry();
  }

  public resetLevel(): void {
    if (this.screen !== 'playing') return;
    this.audio?.play('click');
    this.loadLevel(this.levelIndex);
  }

  public nextLevel(): void {
    this.audio?.play('click');
    if (this.levelIndex + 1 < LEVELS.length) {
      this.loadLevel(this.levelIndex + 1);
    } else {
      this.screen = 'victory';
      this.setAmbientVisible(true);
      this.clearIons();
      this.drawGridSockets();
      this.extractPort.setVisible(false);
      this.extractPortLabel.setVisible(false);
      this.emitTelemetry();
      this.bus.emit('victory', this.getTelemetry());
    }
  }

  public setMode(mode: InteractionMode): void {
    if (this.screen !== 'playing') return;
    this.mode = mode;
    this.selectedIonId = null;
    this.updateSelectionRings();
    this.audio?.play('click');
    if (mode === 'extract') {
      this.bus.emit('status', 'Extract Mode ON: Tap any ion to pull it out with magnetic tweezers.', 'info');
    } else {
      this.bus.emit('status', 'Pair Mode ON: Drag or tap opposite (+)/(−) ions to annihilate zero-pairs.', 'info');
    }
    this.emitTelemetry();
  }

  public toggleExtractMode(): void {
    this.setMode(this.mode === 'extract' ? 'pair' : 'extract');
  }

  public adjustPrediction(delta: number): void {
    if (this.screen !== 'playing') return;
    this.predictedUnits = Math.max(-16, Math.min(16, this.predictedUnits + delta));
    this.audio?.play('click', delta > 0 ? 1.08 : 0.92);
    this.emitTelemetry();
  }

  public setPrediction(units: number): void {
    this.predictedUnits = Math.max(-16, Math.min(16, Math.round(units)));
    this.emitTelemetry();
  }

  public addIon(sign: 1 | -1): boolean {
    if (this.screen !== 'playing') return false;
    if (this.findFreeSlot() === -1) {
      this.triggerWarning('Chamber full! Annihilate zero-pairs or extract ions first.');
      return false;
    }
    this.createIon(sign, false);
    this.audio?.play(sign > 0 ? 'place_pos' : 'place_neg');
    this.ringPulse = 0.5;
    this.emitTelemetry();
    return true;
  }

  public spawnZeroPair(): boolean {
    if (this.screen !== 'playing') return false;
    const freeSlots = this.getFreeSlots();
    if (freeSlots.length < 2) {
      this.triggerWarning('Need 2 open chamber slots to spawn a Zero-Pair!');
      return false;
    }
    // Prefer two adjacent horizontal slots if available
    let sA = freeSlots[0];
    let sB = freeSlots[1];
    for (let i = 0; i < freeSlots.length - 1; i++) {
      const a = freeSlots[i];
      const b = freeSlots[i + 1];
      if (b === a + 1 && Math.floor(a / GRID_COLS) === Math.floor(b / GRID_COLS)) {
        sA = a;
        sB = b;
        break;
      }
    }

    const posIon = this.createIon(1, false, sA);
    const negIon = this.createIon(-1, false, sB);
    this.zeroPairsSpawned++;
    this.audio?.play('zero_pair');
    this.ringPulse = 0.65;

    // Brief neutral tether flash between the spawned pair
    if (posIon && negIon) {
      const line = this.add
        .line(0, 0, posIon.baseX, posIon.baseY, negIon.baseX, negIon.baseY, 0xd0b3ff, 0.85)
        .setOrigin(0)
        .setLineWidth(3)
        .setDepth(12);
      this.tweens.add({
        targets: line,
        alpha: 0,
        duration: 520,
        onComplete: () => line.destroy(),
      });
    }

    const lvl = this.getCurrentLevel();
    this.bus.emit(
      'status',
      `Zero-Pair (±${formatUnits(1, lvl.unit, false)}) added! Net charge unchanged — ready to extract or cancel.`,
      'info'
    );
    this.emitTelemetry();
    return true;
  }

  public annihilateAllPairs(): number {
    if (this.screen !== 'playing') return 0;
    const posIons = this.ions.filter((i) => i.sign === 1 && !i.busy);
    const negIons = this.ions.filter((i) => i.sign === -1 && !i.busy);
    const pairCount = Math.min(posIons.length, negIons.length);
    if (pairCount === 0) {
      this.bus.emit('status', 'No opposite (+)/(−) zero-pairs available to annihilate.', 'info');
      return 0;
    }

    for (let k = 0; k < pairCount; k++) {
      const a = posIons[k];
      const b = negIons[k];
      a.busy = true;
      b.busy = true;
      this.time.delayedCall(k * 110, () => {
        this.performAnnihilation(a, b);
      });
    }
    return pairCount;
  }

  public attemptStabilize(): boolean {
    if (this.screen !== 'playing') return false;
    this.attempts++;
    const lvl = this.getCurrentLevel();
    const activeIons = this.ions.filter((i) => !i.busy);
    const posCount = activeIons.filter((i) => i.sign === 1).length;
    const negCount = activeIons.filter((i) => i.sign === -1).length;
    const netUnits = posCount - negCount;

    // 1. Check physical chamber charge first
    if (netUnits !== lvl.targetUnits) {
      this.streak = 0;
      const curStr = formatUnits(netUnits, lvl.unit, true);
      if (lvl.op === 'sub' && lvl.operandUnits < 0 && this.extractedNeg < Math.abs(lvl.operandUnits)) {
        this.triggerWarning(
          `Containment unstable (chamber is ${curStr}). To subtract ${formatUnits(lvl.operandUnits, lvl.unit, false)}, spawn Zero-Pairs (±) and extract ${Math.abs(lvl.operandUnits)} negative ions!`
        );
      } else if (lvl.op === 'sub' && lvl.operandUnits > 0 && this.extractedPos < lvl.operandUnits) {
        this.triggerWarning(
          `Containment unstable (chamber is ${curStr}). Spawn Zero-Pairs (±) and extract ${lvl.operandUnits} positive ions!`
        );
      } else {
        this.triggerWarning(
          `Containment unstable! Chamber charge is ${curStr}, which doesn't match ${lvl.expression}.`
        );
      }
      this.emitTelemetry();
      return false;
    }

    // 2. Check net-charge prediction
    if (this.predictedUnits !== lvl.targetUnits) {
      this.streak = 0;
      this.triggerWarning(
        `Chamber ions are balanced, but your predicted Net Charge (${formatUnits(this.predictedUnits, lvl.unit, true)}) is off! Count the remaining ions.`
      );
      this.emitTelemetry();
      return false;
    }

    // 3. Success! Auto-annihilate any leftover zero-pairs cleanly, then lock in ring
    const leftoverPairs = Math.min(posCount, negCount);
    if (leftoverPairs > 0) {
      this.annihilateAllPairs();
    }

    this.correctCount++;
    this.streak++;
    const bonus = 100 + Math.min(this.streak * 20, 100);
    this.score += bonus;
    this.screen = 'level_complete';
    this.stabilizeLockTimer = 1.4;
    this.ringStateColor = 0x2ef2a4;
    this.ringPulse = 1.0;

    this.audio?.play('stabilize');
    this.spawnBurst(this.cx, this.cy, 0x2ef2a4, 24);
    this.bus.emit(
      'status',
      `Containment locked! ${lvl.expression} = ${formatUnits(lvl.targetUnits, lvl.unit, true)}`,
      'ok'
    );
    this.emitTelemetry();

    const delayMs = leftoverPairs > 0 ? Math.min(550, leftoverPairs * 120 + 200) : 450;
    this.time.delayedCall(delayMs, () => {
      if (this.screen === 'level_complete') {
        this.bus.emit('level-complete', lvl, this.getTelemetry());
      }
    });

    return true;
  }

  public getTelemetry(): ReactorTelemetry {
    const active = this.ions.filter((i) => !i.busy);
    const posCount = active.filter((i) => i.sign === 1).length;
    const negCount = active.filter((i) => i.sign === -1).length;
    return {
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelCount: LEVELS.length,
      score: this.score,
      streak: this.streak,
      attempts: this.attempts,
      correctCount: this.correctCount,
      posCount,
      negCount,
      netUnits: posCount - negCount,
      predictedUnits: this.predictedUnits,
      mode: this.mode,
      extractedPos: this.extractedPos,
      extractedNeg: this.extractedNeg,
      zeroPairsSpawned: this.zeroPairsSpawned,
      pairsAnnihilated: this.pairsAnnihilated,
    };
  }

  public getPlayerSnapshot(): { x: number; y: number; mode: InteractionMode } {
    return { x: Math.round(this.pointerX), y: Math.round(this.pointerY), mode: this.mode };
  }

  public simStep(seconds: number): void {
    const steps = Math.max(1, Math.round(seconds * 60));
    const dt = (seconds * 1000) / steps;
    for (let i = 0; i < steps; i++) {
      this.update(this.simTime * 1000, dt);
    }
  }

  // ===== Internal Ion Logic =====

  private getFreeSlots(): number[] {
    const used = new Set(this.ions.map((i) => i.slotIndex));
    // Prefer center-outward slot order so ions look balanced in the circular chamber
    const preferredOrder = [7, 12, 6, 8, 11, 13, 2, 17, 5, 9, 10, 14, 1, 3, 16, 18, 0, 4, 15, 19];
    const result: number[] = [];
    for (const s of preferredOrder) {
      if (!used.has(s) && s < MAX_SLOTS) result.push(s);
    }
    return result;
  }

  private findFreeSlot(): number {
    const free = this.getFreeSlots();
    return free.length > 0 ? free[0] : -1;
  }

  private createIon(sign: 1 | -1, instant: boolean, forcedSlot?: number): IonNode | null {
    const slotIndex = forcedSlot !== undefined ? forcedSlot : this.findFreeSlot();
    if (slotIndex < 0 || !this.slotPositions[slotIndex]) return null;

    const pos = this.slotPositions[slotIndex];
    const lvl = this.getCurrentLevel();
    const ionScale = (this.cellSize * 0.86) / 256;
    const labelSize = Math.max(12, Math.round(this.cellSize * 0.3));

    const container = this.add.container(pos.x, pos.y).setDepth(10);
    const ring = this.add
      .circle(0, 0, this.cellSize * 0.45, 0xffffff, 0)
      .setStrokeStyle(3, sign > 0 ? 0xffd27a : 0x7ef3ff, 0);
    const sprite = this.add
      .image(0, 0, sign > 0 ? 'ion_positive' : 'ion_negative')
      .setScale(ionScale);
    const label = this.add
      .text(0, 0, formatChipText(sign, lvl.unit), {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: `${labelSize}px`,
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#060d18',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    container.add([ring, sprite, label]);
    const hitR = Math.max(24, this.cellSize * 0.48);
    container.setInteractive(new Phaser.Geom.Circle(0, 0, hitR), Phaser.Geom.Circle.Contains);

    const ion: IonNode = {
      id: this.nextIonId++,
      sign,
      slotIndex,
      container,
      sprite,
      label,
      ring,
      baseX: pos.x,
      baseY: pos.y,
      bobPhase: Math.random() * Math.PI * 2,
      dragging: false,
      busy: false,
    };

    container.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || ion.busy) return;
      this.audio?.unlockAndStartBgm();

      // In Extract Mode, immediate tap extracts the ion cleanly
      if (this.mode === 'extract') {
        this.extractIon(ion);
        return;
      }

      // Check if an opposite ion was already selected for click-to-annihilate
      if (this.selectedIonId !== null && this.selectedIonId !== ion.id) {
        const other = this.ions.find((x) => x.id === this.selectedIonId && !x.busy);
        if (other && other.sign !== ion.sign) {
          this.selectedIonId = null;
          this.updateSelectionRings();
          this.performAnnihilation(other, ion);
          return;
        }
      }

      // Begin drag / select
      this.draggedIon = ion;
      ion.dragging = true;
      ion.container.setDepth(20);
      this.tweens.add({ targets: ion.container, scale: 1.12, duration: 90 });
      this.pointerX = p.x;
      this.pointerY = p.y;
    });

    container.on('pointerover', () => {
      if (!ion.dragging && !ion.busy && this.screen === 'playing') {
        ion.ring.setStrokeStyle(2.5, this.mode === 'extract' ? 0xff5a72 : 0xffffff, 0.75);
      }
    });

    container.on('pointerout', () => {
      if (!ion.dragging && !ion.busy) {
        this.updateSelectionRings();
      }
    });

    this.ions.push(ion);

    if (!instant) {
      container.setScale(0.25);
      container.setAlpha(0.4);
      this.tweens.add({
        targets: container,
        scale: 1,
        alpha: 1,
        duration: 210,
        ease: 'Back.easeOut',
      });
    }

    return ion;
  }

  private finishDrag(ion: IonNode): void {
    this.draggedIon = null;
    ion.dragging = false;
    ion.container.setDepth(10);
    this.tweens.add({ targets: ion.container, scale: 1, duration: 110 });

    if (ion.busy) return;

    const dxPort = ion.container.x - this.portX;
    const dyPort = ion.container.y - this.portY;
    const distPort = Math.hypot(dxPort, dyPort);
    if (distPort < this.portRadius * 1.65) {
      this.extractIon(ion);
      return;
    }

    // Check proximity to an opposite ion for drag-to-annihilate
    let closestOpp: IonNode | null = null;
    let closestDist = this.cellSize * 0.92;
    for (const other of this.ions) {
      if (other.id === ion.id || other.busy || other.sign === ion.sign) continue;
      const d = Math.hypot(ion.container.x - other.container.x, ion.container.y - other.container.y);
      if (d < closestDist) {
        closestDist = d;
        closestOpp = other;
      }
    }

    if (closestOpp) {
      this.selectedIonId = null;
      this.updateSelectionRings();
      this.performAnnihilation(ion, closestOpp);
      return;
    }

    // Check if it was a short tap (toggle selection for tap-to-pair)
    const movedDist = Math.hypot(ion.container.x - ion.baseX, ion.container.y - ion.baseY);
    if (movedDist < 12) {
      this.selectedIonId = this.selectedIonId === ion.id ? null : ion.id;
      this.updateSelectionRings();
      this.audio?.play('click', 1.15);
    }

    // Snap back cleanly to its magnetic grid slot
    this.tweens.add({
      targets: ion.container,
      x: ion.baseX,
      y: ion.baseY,
      duration: 160,
      ease: 'Cubic.easeOut',
    });
  }

  private updateSelectionRings(): void {
    for (const ion of this.ions) {
      if (ion.id === this.selectedIonId) {
        ion.ring.setStrokeStyle(3.5, 0xffffff, 0.95);
      } else {
        ion.ring.setStrokeStyle(2, ion.sign > 0 ? 0xffd27a : 0x7ef3ff, 0);
      }
    }
  }

  private performAnnihilation(a: IonNode, b: IonNode): void {
    a.busy = true;
    b.busy = true;
    const mx = (a.container.x + b.container.x) * 0.5;
    const my = (a.container.y + b.container.y) * 0.5;

    this.tweens.add({
      targets: [a.container, b.container],
      x: mx,
      y: my,
      scale: 0.35,
      alpha: 0.2,
      duration: 170,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.removeIonNode(a);
        this.removeIonNode(b);
        this.pairsAnnihilated++;
        this.audio?.play('annihilate');
        this.ringPulse = 0.8;

        // Soft glowing annihilation plasma flash & expanding shockwave
        const flash = this.add
          .image(mx, my, 'spark_dot')
          .setTint(0xe8fbff)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setScale((this.cellSize * 1.4) / 32)
          .setAlpha(0.92)
          .setDepth(18);
        this.tweens.add({
          targets: flash,
          scale: (this.cellSize * 3.1) / 32,
          alpha: 0,
          duration: 340,
          ease: 'Cubic.easeOut',
          onComplete: () => flash.destroy(),
        });

        const shock = this.add
          .circle(mx, my, this.cellSize * 0.35, 0xffffff, 0)
          .setStrokeStyle(3, 0x9ef6ff, 0.85)
          .setDepth(18);
        this.tweens.add({
          targets: shock,
          scale: 2.3,
          alpha: 0,
          duration: 320,
          ease: 'Cubic.easeOut',
          onComplete: () => shock.destroy(),
        });

        const zeroPop = this.add
          .text(mx, my, '0', {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: '22px',
            fontStyle: 'bold',
            color: '#e8fbff',
            stroke: '#0a1829',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(19);
        this.tweens.add({
          targets: zeroPop,
          y: my - 34,
          alpha: 0,
          duration: 540,
          ease: 'Cubic.easeOut',
          onComplete: () => zeroPop.destroy(),
        });

        this.spawnBurst(mx, my, 0xffd166, 8);
        this.spawnBurst(mx, my, 0x22e5ff, 8);
        this.emitTelemetry();
      },
    });
  }

  private extractIon(ion: IonNode): void {
    if (ion.busy) return;
    ion.busy = true;
    if (this.selectedIonId === ion.id) this.selectedIonId = null;

    this.audio?.play('extract');
    const sign = ion.sign;
    this.tweens.add({
      targets: ion.container,
      x: this.portX,
      y: this.portY,
      scale: 0.18,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.removeIonNode(ion);
        if (sign > 0) this.extractedPos++;
        else this.extractedNeg++;
        this.spawnBurst(this.portX, this.portY, sign > 0 ? 0xffb830 : 0x22e5ff, 10);
        this.emitTelemetry();
      },
    });
  }

  private removeIonNode(ion: IonNode): void {
    const idx = this.ions.indexOf(ion);
    if (idx !== -1) this.ions.splice(idx, 1);
    if (ion.container && ion.container.active) {
      ion.container.destroy();
    }
  }

  private clearIons(): void {
    for (const ion of this.ions) {
      if (ion.container && ion.container.active) {
        ion.container.destroy();
      }
    }
    this.ions = [];
    this.selectedIonId = null;
    this.draggedIon = null;
  }

  private setAmbientVisible(visible: boolean): void {
    for (const orb of this.ambientOrbs) {
      orb.sprite.setVisible(visible);
    }
  }

  private triggerWarning(message: string): void {
    this.audio?.play('warning');
    this.warningAlpha = 0.42;
    this.ringStateColor = 0xff3b58;
    this.ringPulse = 1.0;
    this.cameras.main.shake(220, 0.007);
    this.bus.emit('status', message, 'warn');
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 28 + Math.random() * 44;
      const dot = this.add.image(x, y, 'spark_dot').setTint(color).setScale(0.35 + Math.random() * 0.35).setDepth(18);
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(ang) * dist,
        y: y + Math.sin(ang) * dist,
        alpha: 0,
        scale: 0.05,
        duration: 340 + Math.random() * 180,
        ease: 'Cubic.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private emitTelemetry(): void {
    this.bus.emit('telemetry', this.getTelemetry());
  }

  // ===== Frame Update =====

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.simTime += dt;

    if (this.ringPulse > 0) {
      this.ringPulse = Math.max(0, this.ringPulse - dt * 1.8);
    }
    if (this.warningAlpha > 0) {
      this.warningAlpha = Math.max(0, this.warningAlpha - dt * 1.1);
      this.warningFlash.setFillStyle(0xff2b4a, this.warningAlpha);
    } else if (this.warningFlash.fillAlpha !== 0) {
      this.warningFlash.setFillStyle(0xff2b4a, 0);
    }

    if (this.stabilizeLockTimer > 0) {
      this.stabilizeLockTimer = Math.max(0, this.stabilizeLockTimer - dt);
    }

    // Ambient floating orbs on Title / Victory screens
    if (this.screen === 'title' || this.screen === 'victory') {
      for (const orb of this.ambientOrbs) {
        orb.angle += orb.speed * dt;
        const r = this.ringRadius * orb.radiusFrac;
        orb.sprite.setPosition(
          this.cx + Math.cos(orb.angle) * r,
          this.cy + Math.sin(orb.angle) * r
        );
      }
    }

    // Gentle magnetic float on active ions
    for (const ion of this.ions) {
      if (!ion.dragging && !ion.busy) {
        const bobY = Math.sin(this.simTime * 2.4 + ion.bobPhase) * 2.2;
        ion.container.y = ion.baseY + bobY;
      }
    }

    // Rotate Extraction Port iris slowly
    if (this.extractPort.visible) {
      this.extractPort.rotation += dt * (this.mode === 'extract' ? 1.4 : 0.35);
    }

    // Update magnetic tweezers visual
    if (!this.isCoarsePointer && this.screen === 'playing' && this.pointerInside) {
      const distFromChamber = Math.hypot(this.pointerX - this.cx, this.pointerY - this.cy);
      const nearChamber = distFromChamber < this.ringRadius + this.portRadius * 2.4;
      this.tweezers.setAlpha(nearChamber ? 0.88 : 0);
      if (nearChamber) {
        this.tweezers.setPosition(this.pointerX + 4, this.pointerY + 4);
        const targetRot = this.draggedIon ? -0.18 : this.mode === 'extract' ? 0.14 : 0;
        this.tweezers.rotation = Phaser.Math.Linear(this.tweezers.rotation, targetRot, 0.2);
      }
    } else {
      this.tweezers.setAlpha(0);
    }

    // Draw dynamic containment ring & magnetic drag tether
    this.drawContainmentRing();
    this.drawDragBeam();
  }

  private drawContainmentRing(): void {
    this.ringGfx.clear();

    // Determine ring tint from net charge (unless warning or stabilized)
    let color = 0x52c8ff;
    if (this.warningAlpha > 0.02) {
      color = 0xff3b58;
    } else if (this.stabilizeLockTimer > 0 || this.screen === 'level_complete') {
      color = 0x2ef2a4;
    } else if (this.screen === 'playing') {
      const net = this.ions.reduce((acc, i) => (i.busy ? acc : acc + i.sign), 0);
      if (net > 0) color = 0xffb830;
      else if (net < 0) color = 0x22e5ff;
      else color = 0xd6e8ff;
    }
    this.ringStateColor = color;

    const pulseWidth = 3 + this.ringPulse * 4 + Math.sin(this.simTime * 3) * 0.6;
    const outerAlpha = 0.25 + this.ringPulse * 0.4;

    // Outer soft halo
    this.ringGfx.lineStyle(pulseWidth + 8, color, outerAlpha * 0.45);
    this.ringGfx.strokeCircle(this.cx, this.cy, this.ringRadius);

    // Crisp main containment ring
    this.ringGfx.lineStyle(pulseWidth, color, 0.88);
    this.ringGfx.strokeCircle(this.cx, this.cy, this.ringRadius);

    // Rotating segmented energy arcs
    const segCount = 6;
    const segSpan = (Math.PI * 2) / segCount;
    const rot = this.simTime * 0.35;
    this.ringGfx.lineStyle(2.5, color, 0.55);
    for (let i = 0; i < segCount; i++) {
      const a0 = rot + i * segSpan;
      this.ringGfx.beginPath();
      this.ringGfx.arc(this.cx, this.cy, this.ringRadius + 9, a0, a0 + segSpan * 0.52, false);
      this.ringGfx.strokePath();
    }

    // Highlight Extraction Port rim when dragging an ion near it or in Extract Mode
    if (this.extractPort.visible) {
      const highlightPort =
        this.mode === 'extract' ||
        (this.draggedIon !== null &&
          Math.hypot(this.draggedIon.container.x - this.portX, this.draggedIon.container.y - this.portY) <
            this.portRadius * 1.9);
      if (highlightPort) {
        this.ringGfx.lineStyle(3.5, this.mode === 'extract' ? 0xff4f64 : 0x7ef3ff, 0.85);
        this.ringGfx.strokeCircle(this.portX, this.portY, this.portRadius + 5);
      }
    }
  }

  private drawDragBeam(): void {
    this.beamGfx.clear();
    if (!this.draggedIon || this.draggedIon.busy) return;

    // Show magnetic attraction arc to nearest opposite ion
    let closestOpp: IonNode | null = null;
    let closestDist = this.cellSize * 1.05;
    for (const other of this.ions) {
      if (other.id === this.draggedIon.id || other.busy || other.sign === this.draggedIon.sign) continue;
      const d = Math.hypot(
        this.draggedIon.container.x - other.container.x,
        this.draggedIon.container.y - other.container.y
      );
      if (d < closestDist) {
        closestDist = d;
        closestOpp = other;
      }
    }

    if (closestOpp) {
      this.beamGfx.lineStyle(3, 0xffffff, 0.85);
      this.beamGfx.lineBetween(
        this.draggedIon.container.x,
        this.draggedIon.container.y,
        closestOpp.container.x,
        closestOpp.container.y
      );
    }
  }
}
