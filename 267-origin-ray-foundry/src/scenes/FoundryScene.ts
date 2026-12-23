import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import type { GameScreen, GameStateSnapshot, MachineProblem, Point2D } from '../types';
import {
  GRID_MAX,
  formatNumber,
  generateMachineProblem,
  isRayAlignedWithProblem,
  pointDistanceToOriginRay,
} from '../math/problems';
import { FoundryAudio } from '../audio/foundryAudio';
import { HudOverlay } from '../ui/hudOverlay';

interface GridLayout {
  originX: number;
  originY: number;
  cellPx: number;
  gridSizePx: number;
  panelLeft: number;
  panelTop: number;
  panelWidth: number;
  panelHeight: number;
  chuteX: number;
  chuteY: number;
  chuteW: number;
  chuteH: number;
}

interface NodeVisual {
  point: Point2D;
  sprite: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
}

interface ActiveLaser {
  angleRad: number;
  color: number;
  alpha: number;
  life: number;
  maxLife: number;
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

interface FlyingGear {
  sprite: Phaser.GameObjects.Image;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  t: number;
  duration: number;
}

const UNITS_PER_WAVE = 5;
const MAX_LIVES = 3;
const MAX_SPEED_BONUS = 60;
const SPEED_DECAY_SECONDS = 14;
const HIGH_SCORE_KEY = 'origin_ray_foundry_high_score';

export class FoundryScene extends Phaser.Scene {
  private readonly audio: FoundryAudio;
  private hud!: HudOverlay;

  // Persistent visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private chuteGraphics!: Phaser.GameObjects.Graphics;
  private aimGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private gridLabels: Phaser.GameObjects.Text[] = [];
  private originLabel!: Phaser.GameObjects.Text;
  private chuteLabel!: Phaser.GameObjects.Text;

  // Entities
  private turretSprite!: Phaser.GameObjects.Image;
  private conveyorSprite!: Phaser.GameObjects.Image;
  private nodeVisuals: NodeVisual[] = [];
  private activeLaser: ActiveLaser | null = null;
  private sparks: SparkParticle[] = [];
  private flyingGears: FlyingGear[] = [];
  private pulseRings: Array<{ x: number; y: number; radius: number; maxRadius: number; alpha: number; color: number }> = [];

  // Layout
  private layout: GridLayout = {
    originX: 140,
    originY: 560,
    cellPx: 40,
    gridSizePx: 480,
    panelLeft: 80,
    panelTop: 60,
    panelWidth: 580,
    panelHeight: 540,
    chuteX: 520,
    chuteY: 550,
    chuteW: 120,
    chuteH: 48,
  };

  // Game state
  private screen: GameScreen = 'title';
  private score = 0;
  private highScore = 0;
  private lives = MAX_LIVES;
  private streak = 0;
  private maxStreak = 0;
  private wave = 1;
  private unitInWave = 0;
  private serialCounter = 1;
  private machinesCleared = 0;
  private attempts = 0;
  private correctCount = 0;
  private paused = false;

  // Current machine & timing
  private currentProblem: MachineProblem | null = null;
  private machineElapsedSec = 0;
  private inputLocked = false;
  private pendingNextTimer: Phaser.Time.TimerEvent | null = null;

  // Aim state (first quadrant math angle: 0 = +X right, PI/2 = +Y up)
  private aimAngleRad = Math.PI / 4;
  private demoPhase = 0;
  private isPointerDownOnGrid = false;
  private keys: {
    up?: Phaser.Input.Keyboard.Key;
    down?: Phaser.Input.Keyboard.Key;
    w?: Phaser.Input.Keyboard.Key;
    s?: Phaser.Input.Keyboard.Key;
    space?: Phaser.Input.Keyboard.Key;
    r?: Phaser.Input.Keyboard.Key;
    enter?: Phaser.Input.Keyboard.Key;
    m?: Phaser.Input.Keyboard.Key;
  } = {};
  private gamepadPrevFire = false;
  private gamepadPrevReject = false;

  private unsubscribeAutoSave: (() => void) | null = null;
  private resizeHandler: ((gameSize: Phaser.Structs.Size) => void) | null = null;

  constructor(audio: FoundryAudio) {
    super({ key: 'FoundryScene' });
    this.audio = audio;
  }

  public preload(): void {
    this.load.image('foundry_bg', 'assets/backgrounds/foundry_bg.png');
    this.load.image('engineer_turret', 'assets/sprites/engineer_turret.png');
    this.load.image('data_node', 'assets/sprites/data_node.png');
    this.load.image('gear_part', 'assets/sprites/gear_part.png');
    this.load.image('conveyor_unit', 'assets/sprites/conveyor_unit.png');
  }

  public create(): void {
    // Reset per-run scene state safely
    this.screen = 'title';
    this.inputLocked = false;
    this.paused = false;
    this.nodeVisuals = [];
    this.gridLabels = [];
    this.sparks = [];
    this.flyingGears = [];
    this.pulseRings = [];
    this.activeLaser = null;
    this.pendingNextTimer = null;

    // 1. Background cover
    this.bgImage = this.add.image(0, 0, 'foundry_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Graphics layers
    this.gridGraphics = this.add.graphics().setDepth(2);
    this.chuteGraphics = this.add.graphics().setDepth(3);
    this.aimGraphics = this.add.graphics().setDepth(6);
    this.fxGraphics = this.add.graphics().setDepth(12);

    // 3. Conveyor machine chassis (slides in at top-left/bottom of blueprint frame)
    this.conveyorSprite = this.add.image(0, 0, 'conveyor_unit').setOrigin(0.5, 0.5).setDepth(4).setAlpha(0.92);

    // 4. Engineer laser origin-sight turret anchored at (0, 0)
    // engineer_turret.png is 256x128, turret pivot near (0.46, 0.5), lens facing right (angle 0)
    this.turretSprite = this.add.image(0, 0, 'engineer_turret').setOrigin(0.46, 0.5).setDepth(9);

    // 5. Origin & Chute labels
    this.originLabel = this.add
      .text(0, 0, 'ORIGIN (0,0)', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '12px',
        color: '#ffd15c',
        backgroundColor: '#091524cc',
        padding: { x: 5, y: 2 },
      })
      .setOrigin(0, 0)
      .setDepth(10);

    this.chuteLabel = this.add
      .text(0, 0, 'REJECTION CHUTE', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ff9678',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(5);

    // 6. Initialize HUD overlay
    this.hud = new HudOverlay({
      onStart: () => this.startShift(),
      onRestart: () => this.startShift(),
      onReject: () => this.rejectCurrent(),
      onToggleMute: () => this.toggleMute(),
    });
    this.hud.setScreen('title');

    // 7. Compute responsive layout & draw static blueprint grid
    this.recomputeLayout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.recomputeLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // 8. Setup input (pointer, keyboard, prevent context menu for right-click reject)
    this.setupInput();

    // 9. Hydrate high score & register auto-save
    void this.hydratePersistence();

    // 10. Register window.game debug/playtest handle
    this.registerWindowHandle();

    // 11. Preload audio assets in background
    void this.audio.preload();

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = null;
      }
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
    });
  }

  private async hydratePersistence(): Promise<void> {
    try {
      const saved = await loadState<number>(HIGH_SCORE_KEY, 0);
      if (Number.isFinite(saved) && saved > 0) {
        this.highScore = Math.max(this.highScore, Math.floor(saved));
        this.hud.syncStats(this.getSnapshot());
      }
    } catch {
      // ignore storage failure
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({ [HIGH_SCORE_KEY]: this.highScore }),
      { intervalMs: 15000 },
    );
  }

  private setupInput(): void {
    // Disable right-click context menu on canvas so right-click can reject cleanly
    this.input.mouse?.disableContextMenu();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      if (this.isInsideGridArea(pointer.x, pointer.y)) {
        this.updateAimFromScreenPoint(pointer.x, pointer.y);
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      if (this.screen !== 'playing' || this.paused || this.inputLocked) return;

      if (pointer.rightButtonDown()) {
        this.rejectCurrent();
        return;
      }

      if (this.isInsideGridArea(pointer.x, pointer.y)) {
        this.updateAimFromScreenPoint(pointer.x, pointer.y);
        if (pointer.wasTouch) {
          this.isPointerDownOnGrid = true;
        } else {
          this.fireCurrentRay();
        }
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused || this.inputLocked) {
        this.isPointerDownOnGrid = false;
        return;
      }
      if (this.isPointerDownOnGrid && pointer.wasTouch) {
        this.isPointerDownOnGrid = false;
        if (this.isInsideGridArea(pointer.x, pointer.y)) {
          this.updateAimFromScreenPoint(pointer.x, pointer.y);
          this.fireCurrentRay();
        }
      }
    });

    if (this.input.keyboard) {
      this.keys = {
        up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
        down: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN),
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
        r: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.R),
        enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
        m: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.M),
      };

      this.input.keyboard.on('keydown-SPACE', () => {
        if (this.screen === 'playing' && !this.paused) this.rejectCurrent();
      });
      this.input.keyboard.on('keydown-R', () => {
        if (this.screen === 'playing' && !this.paused) this.rejectCurrent();
      });
      this.input.keyboard.on('keydown-ENTER', () => {
        if (this.screen === 'title' || this.screen === 'gameover') {
          this.startShift();
        } else if (this.screen === 'playing' && !this.paused) {
          this.fireCurrentRay();
        }
      });
      this.input.keyboard.on('keydown-M', () => {
        this.toggleMute();
      });
    }
  }

  private recomputeLayout(viewW: number, viewH: number): void {
    const w = Math.max(320, viewW);
    const h = Math.max(240, viewH);

    // Cover background image smoothly
    const bgTex = this.textures.get('foundry_bg').getSourceImage();
    if (bgTex && bgTex.width > 0 && bgTex.height > 0) {
      const scale = Math.max(w / bgTex.width, h / bgTex.height);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
    }

    const margins = this.hud.getReservedMargins(w, h);
    const availW = Math.max(220, w - margins.left - margins.right);
    const availH = Math.max(180, h - margins.top - margins.bottom);

    // Leave inner padding for axis tick numbers & origin turret clearance
    const padLeft = 48;
    const padBottom = 40;
    const padTop = 22;
    const padRight = 24;

    const maxGridW = Math.max(140, availW - padLeft - padRight);
    const maxGridH = Math.max(140, availH - padTop - padBottom);
    const gridSizePx = Math.floor(Math.min(maxGridW, maxGridH));
    const cellPx = gridSizePx / GRID_MAX;

    const totalBoxW = gridSizePx + padLeft + padRight;
    const totalBoxH = gridSizePx + padTop + padBottom;
    const panelLeft = Math.round(margins.left + (availW - totalBoxW) / 2);
    const panelTop = Math.round(margins.top + (availH - totalBoxH) / 2);

    const originX = Math.round(panelLeft + padLeft);
    const originY = Math.round(panelTop + padTop + gridSizePx);

    const chuteW = Math.min(136, Math.max(92, gridSizePx * 0.28));
    const chuteH = Math.min(40, Math.max(28, cellPx * 0.95));
    const chuteX = originX + gridSizePx - chuteW - 4;
    const chuteY = originY - chuteH - 4;

    this.layout = {
      originX,
      originY,
      cellPx,
      gridSizePx,
      panelLeft,
      panelTop,
      panelWidth: totalBoxW,
      panelHeight: totalBoxH,
      chuteX,
      chuteY,
      chuteW,
      chuteH,
    };

    this.drawBlueprintGrid();
    this.positionStaticSprites();
    this.repositionCurrentNodes();
  }

  private drawBlueprintGrid(): void {
    const g = this.gridGraphics;
    g.clear();

    // Clear old axis labels
    for (const lbl of this.gridLabels) lbl.destroy();
    this.gridLabels = [];

    const { originX, originY, cellPx, gridSizePx, panelLeft, panelTop, panelWidth, panelHeight } = this.layout;

    // Blueprint slate backdrop plate
    g.fillStyle(0x071422, 0.88);
    g.fillRoundedRect(panelLeft, panelTop, panelWidth, panelHeight, 12);
    g.lineStyle(2, 0x269bb3, 0.65);
    g.strokeRoundedRect(panelLeft, panelTop, panelWidth, panelHeight, 12);

    // Inner coordinate area subtle fill
    g.fillStyle(0x091b2e, 0.72);
    g.fillRect(originX, originY - gridSizePx, gridSizePx, gridSizePx);

    // Grid lines
    for (let i = 0; i <= GRID_MAX; i++) {
      const xPos = originX + i * cellPx;
      const yPos = originY - i * cellPx;
      const isMajor = i % 2 === 0;

      g.lineStyle(isMajor ? 1.2 : 0.7, isMajor ? 0x2ec4db : 0x16536b, isMajor ? 0.34 : 0.22);
      // Vertical
      g.beginPath();
      g.moveTo(xPos, originY);
      g.lineTo(xPos, originY - gridSizePx);
      g.strokePath();
      // Horizontal
      g.beginPath();
      g.moveTo(originX, yPos);
      g.lineTo(originX + gridSizePx, yPos);
      g.strokePath();

      // Axis ticks & numeric labels every 2 units (and 0)
      if (i > 0 && (i % 2 === 0 || cellPx >= 36)) {
        const fontSize = cellPx < 24 ? '10px' : '12px';
        const lx = this.add
          .text(xPos, originY + 8, String(i), {
            fontFamily: '"Space Mono", monospace',
            fontSize,
            color: '#7cd7e8',
          })
          .setOrigin(0.5, 0)
          .setDepth(5);
        this.gridLabels.push(lx);

        const ly = this.add
          .text(originX - 10, yPos, String(i), {
            fontFamily: '"Space Mono", monospace',
            fontSize,
            color: '#7cd7e8',
          })
          .setOrigin(1, 0.5)
          .setDepth(5);
        this.gridLabels.push(ly);
      }
    }

    // Crisp glowing X and Y axes
    g.lineStyle(2.5, 0x38e8ff, 0.95);
    g.beginPath();
    g.moveTo(originX, originY);
    g.lineTo(originX + gridSizePx + 6, originY);
    g.strokePath();

    g.beginPath();
    g.moveTo(originX, originY);
    g.lineTo(originX, originY - gridSizePx - 6);
    g.strokePath();

    // Axis letter badges
    const xTag = this.add
      .text(originX + gridSizePx + 8, originY - 2, 'x', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '14px',
        color: '#38e8ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(5);
    const yTag = this.add
      .text(originX, originY - gridSizePx - 16, 'y', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '14px',
        color: '#38e8ff',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(5);
    this.gridLabels.push(xTag, yTag);

    // Highlighted Origin (0,0) emitter pedestal
    g.lineStyle(2, 0xffd15c, 0.9);
    g.strokeCircle(originX, originY, Math.max(12, cellPx * 0.42));
    g.fillStyle(0xffd15c, 0.16);
    g.fillCircle(originX, originY, Math.max(12, cellPx * 0.42));

    // Rejection bay chute indicator in lower-right corner of grid
    const cg = this.chuteGraphics;
    cg.clear();
    const { chuteX, chuteY, chuteW, chuteH } = this.layout;
    cg.fillStyle(0x281014, 0.78);
    cg.fillRoundedRect(chuteX, chuteY, chuteW, chuteH, 6);
    cg.lineStyle(1.5, 0xff6b52, 0.65);
    cg.strokeRoundedRect(chuteX, chuteY, chuteW, chuteH, 6);
    // Hazard diagonal stripes
    cg.lineStyle(2, 0xffae42, 0.25);
    for (let sx = chuteX + 8; sx < chuteX + chuteW - 8; sx += 14) {
      cg.beginPath();
      cg.moveTo(sx, chuteY + chuteH - 3);
      cg.lineTo(sx + 8, chuteY + 3);
      cg.strokePath();
    }
    this.chuteLabel.setPosition(chuteX + chuteW / 2, chuteY + chuteH / 2);
  }

  private positionStaticSprites(): void {
    const { originX, originY, cellPx, panelLeft, panelTop, gridSizePx } = this.layout;

    // Position turret right at (0, 0)
    const turretTargetW = Phaser.Math.Clamp(cellPx * 1.9, 54, 96);
    const turretScale = turretTargetW / 256;
    this.turretSprite.setPosition(originX, originY).setScale(turretScale);

    // Origin label tucked neatly below-left of (0,0)
    this.originLabel.setPosition(originX - 38, originY + 14);

    // Conveyor unit docked along top-right of the blueprint header
    const convScale = Phaser.Math.Clamp((cellPx * 2.1) / 256, 0.22, 0.42);
    this.conveyorSprite
      .setPosition(panelLeft + gridSizePx + 8, panelTop + 34)
      .setScale(convScale);
  }

  private getNodeLabelPlacement(pt: Point2D, pos: { x: number; y: number }): { x: number; y: number; ox: number; oy: number } {
    const nearTop = pt.y >= GRID_MAX - 1;
    const nearRight = pt.x >= GRID_MAX - 1;
    return {
      x: nearRight ? pos.x - 14 : pos.x + 14,
      y: nearTop ? pos.y + 14 : pos.y - 14,
      ox: nearRight ? 1 : 0,
      oy: nearTop ? 0 : 1,
    };
  }

  private gridToScreen(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.layout.originX + gx * this.layout.cellPx,
      y: this.layout.originY - gy * this.layout.cellPx,
    };
  }

  private screenToGrid(sx: number, sy: number): Point2D {
    return {
      x: (sx - this.layout.originX) / this.layout.cellPx,
      y: (this.layout.originY - sy) / this.layout.cellPx,
    };
  }

  private isInsideGridArea(sx: number, sy: number): boolean {
    const { panelLeft, panelTop, panelWidth, panelHeight } = this.layout;
    return (
      sx >= panelLeft - 10 &&
      sx <= panelLeft + panelWidth + 10 &&
      sy >= panelTop - 10 &&
      sy <= panelTop + panelHeight + 10
    );
  }

  private updateAimFromScreenPoint(sx: number, sy: number): void {
    const g = this.screenToGrid(sx, sy);
    const clampedX = Math.max(0.06, g.x);
    const clampedY = Math.max(0.02, g.y);
    let angle = Math.atan2(clampedY, clampedX);

    // Gentle magnetic snap when aiming directly near a plotted data node
    if (this.currentProblem) {
      let bestDist = Infinity;
      let snapAngle = angle;
      for (const pt of this.currentProblem.points) {
        const ptScreen = this.gridToScreen(pt.x, pt.y);
        const distPx = Phaser.Math.Distance.Between(sx, sy, ptScreen.x, ptScreen.y);
        if (distPx < Math.max(22, this.layout.cellPx * 0.65) && distPx < bestDist) {
          bestDist = distPx;
          snapAngle = Math.atan2(pt.y, pt.x);
        }
      }
      angle = snapAngle;
    }

    this.aimAngleRad = Phaser.Math.Clamp(angle, 0.04, Math.PI / 2 - 0.04);
    this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
  }

  public startShift(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');

    if (this.pendingNextTimer) {
      this.pendingNextTimer.remove(false);
      this.pendingNextTimer = null;
    }

    this.screen = 'playing';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.streak = 0;
    this.maxStreak = 0;
    this.wave = 1;
    this.unitInWave = 0;
    this.serialCounter = 1;
    this.machinesCleared = 0;
    this.attempts = 0;
    this.correctCount = 0;
    this.inputLocked = false;
    this.paused = false;
    this.activeLaser = null;
    this.sparks = [];
    this.pulseRings = [];
    this.clearFlyingGears();

    this.hud.setScreen('playing');
    this.hud.syncStats(this.getSnapshot());
    this.spawnNextMachine();
  }

  private spawnNextMachine(): void {
    this.clearCurrentNodes();
    this.inputLocked = false;
    this.machineElapsedSec = 0;

    const problem = generateMachineProblem(this.wave, this.unitInWave, this.serialCounter++);
    this.currentProblem = problem;
    this.hud.setMachine(problem);
    this.hud.syncStats(this.getSnapshot());
    this.hud.updateSpeedBonus(MAX_SPEED_BONUS, MAX_SPEED_BONUS);

    // Animate conveyor arrival pulse
    const targetConvX = this.layout.panelLeft + this.layout.gridSizePx + 8;
    this.conveyorSprite.setX(targetConvX + 46).setAlpha(0.5);
    this.tweens.add({
      targets: this.conveyorSprite,
      x: targetConvX,
      alpha: 0.94,
      duration: 320,
      ease: 'Cubic.Out',
    });

    // Spawn plotted data nodes on the blueprint grid
    const nodeScale = Phaser.Math.Clamp((this.layout.cellPx * 0.72) / 256, 0.08, 0.16);
    const ringRadius = Math.max(12, this.layout.cellPx * 0.42);

    problem.points.forEach((pt, idx) => {
      const pos = this.gridToScreen(pt.x, pt.y);
      const ring = this.add
        .circle(pos.x, pos.y, ringRadius, 0x38e8ff, 0.12)
        .setStrokeStyle(1.8, 0x38e8ff, 0.85)
        .setDepth(7)
        .setScale(0.2);

      const sprite = this.add
        .image(pos.x, pos.y, 'data_node')
        .setScale(nodeScale * 0.2)
        .setDepth(8);

      const lp = this.getNodeLabelPlacement(pt, pos);
      const label = this.add
        .text(lp.x, lp.y, `(${formatNumber(pt.x)}, ${formatNumber(pt.y)})`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: this.layout.cellPx < 28 ? '11px' : '12px',
          color: '#e6f8ff',
          backgroundColor: '#071422cc',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(lp.ox, lp.oy)
        .setDepth(10)
        .setAlpha(0);

      this.tweens.add({
        targets: sprite,
        scale: nodeScale,
        duration: 240,
        delay: idx * 70,
        ease: 'Back.Out',
      });
      this.tweens.add({
        targets: ring,
        scale: 1,
        duration: 240,
        delay: idx * 70,
        ease: 'Quad.Out',
      });
      this.tweens.add({
        targets: label,
        alpha: 1,
        duration: 220,
        delay: idx * 70 + 60,
      });

      this.nodeVisuals.push({ point: pt, sprite, ring, label });
    });
  }

  private repositionCurrentNodes(): void {
    const nodeScale = Phaser.Math.Clamp((this.layout.cellPx * 0.72) / 256, 0.08, 0.16);
    const ringRadius = Math.max(12, this.layout.cellPx * 0.42);
    for (const nv of this.nodeVisuals) {
      const pos = this.gridToScreen(nv.point.x, nv.point.y);
      const lp = this.getNodeLabelPlacement(nv.point, pos);
      nv.sprite.setPosition(pos.x, pos.y).setScale(nodeScale);
      nv.ring.setPosition(pos.x, pos.y).setRadius(ringRadius);
      nv.label.setPosition(lp.x, lp.y).setOrigin(lp.ox, lp.oy);
    }
  }

  private clearCurrentNodes(): void {
    for (const nv of this.nodeVisuals) {
      nv.sprite.destroy();
      nv.ring.destroy();
      nv.label.destroy();
    }
    this.nodeVisuals = [];
  }

  private clearFlyingGears(): void {
    for (const fg of this.flyingGears) {
      fg.sprite.destroy();
    }
    this.flyingGears = [];
  }

  private getCurrentSpeedBonus(): number {
    const ratio = Math.max(0, 1 - this.machineElapsedSec / SPEED_DECAY_SECONDS);
    return Math.round(MAX_SPEED_BONUS * ratio);
  }

  public fireCurrentRay(): void {
    if (this.screen !== 'playing' || this.inputLocked || !this.currentProblem) return;

    this.audio.playSfx('laser');
    this.attempts++;

    const problem = this.currentProblem;

    if (problem.isProportional && problem.k !== null) {
      const aligned = isRayAlignedWithProblem(problem, this.aimAngleRad);
      if (aligned) {
        // Snap beam to exact proportionality ray y = kx
        const trueAngle = Math.atan(problem.k);
        this.aimAngleRad = trueAngle;
        this.activeLaser = {
          angleRad: trueAngle,
          color: 0xffd15c,
          alpha: 1,
          life: 0,
          maxLife: 0.75,
        };
        this.handleCalibrationSuccess(problem);
      } else {
        // Missed slope on a proportional machine
        this.activeLaser = {
          angleRad: this.aimAngleRad,
          color: 0xffae42,
          alpha: 1,
          life: 0,
          maxLife: 0.45,
        };
        this.handleFault(
          'MISALIGNED! Aim the origin ray straight through all plotted points.',
          false,
        );
      }
      return;
    }

    // Fired origin ray at a NON-PROPORTIONAL machine!
    this.activeLaser = {
      angleRad: this.aimAngleRad,
      color: 0xff5b5b,
      alpha: 1,
      life: 0,
      maxLife: 0.65,
    };

    // Spawn fault sparks on points missed by the origin ray
    for (const nv of this.nodeVisuals) {
      const dist = pointDistanceToOriginRay(nv.point, this.aimAngleRad);
      if (dist > 0.35) {
        const pos = this.gridToScreen(nv.point.x, nv.point.y);
        this.spawnSparks(pos.x, pos.y, 0xff5b5b, 12);
        nv.ring.setStrokeStyle(2.5, 0xff5b5b, 1);
      }
    }

    this.handleFault(`FAULTY BELT! ${problem.explanation}`, true);
  }

  public rejectCurrent(): void {
    if (this.screen !== 'playing' || this.inputLocked || !this.currentProblem) return;

    this.audio.playSfx('divert');
    this.attempts++;

    const problem = this.currentProblem;

    if (!problem.isProportional) {
      // Correctly identified & diverted non-proportional machine!
      this.handleDiversionSuccess(problem);
    } else {
      // False rejection of a valid proportional machine!
      if (problem.k !== null) {
        const trueAngle = Math.atan(problem.k);
        this.activeLaser = {
          angleRad: trueAngle,
          color: 0xffd15c,
          alpha: 0.9,
          life: 0,
          maxLife: 0.7,
        };
      }
      this.handleFault(
        `FALSE REJECT! Machine was proportional (k = ${problem.kLabel}).`,
        true,
      );
    }
  }

  private handleCalibrationSuccess(problem: MachineProblem): void {
    this.inputLocked = true;
    this.correctCount++;
    this.streak++;
    this.maxStreak = Math.max(this.maxStreak, this.streak);
    this.machinesCleared++;

    const speedBonus = this.getCurrentSpeedBonus();
    const mult = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
    const gained = (100 + speedBonus) * mult;
    this.addScore(gained);

    this.audio.playSfx('calibrate', 1 + Math.min(0.2, this.streak * 0.02));
    this.hud.showFeedback(
      `CALIBRATED! k = ${problem.kLabel}  +${gained} GEAR PARTS`,
      'ok',
      1700,
    );

    // Bright green calibration pulses sequentially through each plotted point
    this.nodeVisuals.forEach((nv, idx) => {
      const pos = this.gridToScreen(nv.point.x, nv.point.y);
      this.time.delayedCall(idx * 90, () => {
        if (!nv.sprite.active) return;
        nv.ring.setStrokeStyle(3, 0x3dff9e, 1).setFillStyle(0x3dff9e, 0.28);
        this.pulseRings.push({
          x: pos.x,
          y: pos.y,
          radius: 10,
          maxRadius: Math.max(40, this.layout.cellPx * 1.2),
          alpha: 0.95,
          color: 0x3dff9e,
        });
        this.spawnSparks(pos.x, pos.y, 0x3dff9e, 8);
        this.spawnFlyingGear(pos.x, pos.y);
      });
    });

    this.scheduleAdvance(950);
  }

  private handleDiversionSuccess(problem: MachineProblem): void {
    this.inputLocked = true;
    this.correctCount++;
    this.streak++;
    this.maxStreak = Math.max(this.maxStreak, this.streak);
    this.machinesCleared++;

    const speedBonus = this.getCurrentSpeedBonus();
    const mult = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
    const gained = (90 + speedBonus) * mult;
    this.addScore(gained);

    this.audio.playSfx('calibrate', 0.95);
    this.hud.showFeedback(
      `DIVERTED TO CHUTE! ${problem.explanation}  +${gained}`,
      'ok',
      1900,
    );

    // Animate all nodes sweeping into the rejection bay chute
    const chuteCenterX = this.layout.chuteX + this.layout.chuteW / 2;
    const chuteCenterY = this.layout.chuteY + this.layout.chuteH / 2;
    this.pulseRings.push({
      x: chuteCenterX,
      y: chuteCenterY,
      radius: 14,
      maxRadius: 68,
      alpha: 0.9,
      color: 0xffae42,
    });
    this.spawnSparks(chuteCenterX, chuteCenterY, 0xffae42, 16);
    this.spawnFlyingGear(chuteCenterX, chuteCenterY);

    for (const nv of this.nodeVisuals) {
      this.tweens.add({
        targets: [nv.sprite, nv.ring, nv.label],
        x: chuteCenterX,
        y: chuteCenterY,
        scale: 0.05,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.In',
      });
    }

    this.scheduleAdvance(900);
  }

  private handleFault(message: string, advanceAfter: boolean): void {
    this.audio.playSfx('fault');
    this.streak = 0;
    this.lives = Math.max(0, this.lives - 1);
    this.cameras.main.shake(180, 0.006);

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(25);
      } catch {
        // ignore
      }
    }

    this.hud.syncStats(this.getSnapshot());
    this.hud.showFeedback(message, 'fault', 2100);

    if (this.lives <= 0) {
      this.inputLocked = true;
      this.pendingNextTimer = this.time.delayedCall(900, () => {
        this.triggerGameOver();
      });
      return;
    }

    if (advanceAfter) {
      this.inputLocked = true;
      this.scheduleAdvance(1100);
    }
  }

  private scheduleAdvance(delayMs: number): void {
    this.hud.syncStats(this.getSnapshot());
    this.pendingNextTimer = this.time.delayedCall(delayMs, () => {
      if (this.screen !== 'playing') return;
      this.unitInWave++;
      if (this.unitInWave >= UNITS_PER_WAVE) {
        this.wave++;
        this.unitInWave = 0;
        this.addScore(150);
        if (this.lives < MAX_LIVES) {
          this.lives++;
        }
        this.audio.playSfx('wave');
        this.hud.showFeedback(
          `SHIFT ${this.wave - 1} CLEARED! +150 BONUS · SHIFT ${this.wave} STARTING`,
          'info',
          2200,
        );
      }
      this.spawnNextMachine();
    });
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState(HIGH_SCORE_KEY, this.highScore).catch(() => {});
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.inputLocked = true;
    this.clearCurrentNodes();
    this.hud.showGameOver(this.getSnapshot());
    void saveState(HIGH_SCORE_KEY, this.highScore).catch(() => {});
  }

  private toggleMute(): void {
    this.audio.toggleMute();
    this.hud.syncStats(this.getSnapshot());
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.3,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  private spawnFlyingGear(startX: number, startY: number): void {
    const sprite = this.add.image(startX, startY, 'gear_part').setScale(0.11).setDepth(14);
    this.flyingGears.push({
      sprite,
      startX,
      startY,
      targetX: 90,
      targetY: 28,
      t: 0,
      duration: 0.65,
    });
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;

    // Title screen idle turret sweep animation
    if (this.screen === 'title') {
      this.demoPhase += dt;
      this.aimAngleRad = Math.PI / 4 + Math.sin(this.demoPhase * 0.9) * 0.42;
    }

    if (this.screen === 'playing') {
      // Keyboard sweep controls
      const sweepSpeed = 1.15;
      if (this.keys.up?.isDown || this.keys.w?.isDown) {
        this.aimAngleRad = Phaser.Math.Clamp(this.aimAngleRad + sweepSpeed * dt, 0.04, Math.PI / 2 - 0.04);
        this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
      } else if (this.keys.down?.isDown || this.keys.s?.isDown) {
        this.aimAngleRad = Phaser.Math.Clamp(this.aimAngleRad - sweepSpeed * dt, 0.04, Math.PI / 2 - 0.04);
        this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
      }

      // Hardware gamepad support
      this.pollGamepad(dt);

      // Update speed bonus timer
      if (!this.inputLocked && this.currentProblem) {
        this.machineElapsedSec += dt;
        this.hud.updateSpeedBonus(this.getCurrentSpeedBonus(), MAX_SPEED_BONUS);
      }

      // Gently rotate data nodes
      for (const nv of this.nodeVisuals) {
        nv.sprite.rotation += dt * 0.65;
      }
    }

    // Rotate turret sprite (Phaser angles increase clockwise, math angles increase counter-clockwise)
    this.turretSprite.rotation = -this.aimAngleRad;

    // Draw aim sightline & active laser
    this.renderRays(dt);

    // Update & render particles, pulse rings, flying gears
    this.renderEffects(dt);
  }

  private pollGamepad(dt: number): void {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const ay = pad.axes[1] ?? 0;
    if (Math.abs(ay) > 0.2) {
      this.aimAngleRad = Phaser.Math.Clamp(this.aimAngleRad - ay * 1.2 * dt, 0.04, Math.PI / 2 - 0.04);
      this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
    }

    const fireNow = Boolean(pad.buttons[0]?.pressed);
    const rejectNow = Boolean(pad.buttons[1]?.pressed);
    if (fireNow && !this.gamepadPrevFire) {
      this.fireCurrentRay();
    }
    if (rejectNow && !this.gamepadPrevReject) {
      this.rejectCurrent();
    }
    this.gamepadPrevFire = fireNow;
    this.gamepadPrevReject = rejectNow;
  }

  private computeRayEndpoint(angleRad: number): { x: number; y: number } {
    const dx = Math.cos(angleRad);
    const dy = Math.sin(angleRad);
    const tx = dx > 1e-5 ? GRID_MAX / dx : Infinity;
    const ty = dy > 1e-5 ? GRID_MAX / dy : Infinity;
    const t = Math.min(tx, ty);
    return this.gridToScreen(dx * t, dy * t);
  }

  private renderRays(dt: number): void {
    const ag = this.aimGraphics;
    ag.clear();

    const { originX, originY } = this.layout;
    const end = this.computeRayEndpoint(this.aimAngleRad);

    // Dashed precision targeting sightline from (0, 0)
    const segLen = 10;
    const gapLen = 7;
    const totalDist = Phaser.Math.Distance.Between(originX, originY, end.x, end.y);
    const ux = (end.x - originX) / Math.max(1, totalDist);
    const uy = (end.y - originY) / Math.max(1, totalDist);

    ag.lineStyle(2, 0xffd15c, this.screen === 'title' ? 0.38 : 0.55);
    for (let d = 18; d < totalDist; d += segLen + gapLen) {
      const d2 = Math.min(d + segLen, totalDist);
      ag.beginPath();
      ag.moveTo(originX + ux * d, originY + uy * d);
      ag.lineTo(originX + ux * d2, originY + uy * d2);
      ag.strokePath();
    }

    // Active fired laser beam
    if (this.activeLaser) {
      this.activeLaser.life += dt;
      const progress = this.activeLaser.life / this.activeLaser.maxLife;
      if (progress >= 1) {
        this.activeLaser = null;
      } else {
        const alpha = 1 - progress * progress;
        const beamEnd = this.computeRayEndpoint(this.activeLaser.angleRad);
        // Outer glow halo
        ag.lineStyle(12, this.activeLaser.color, alpha * 0.28);
        ag.beginPath();
        ag.moveTo(originX, originY);
        ag.lineTo(beamEnd.x, beamEnd.y);
        ag.strokePath();
        // Mid beam
        ag.lineStyle(5, this.activeLaser.color, alpha * 0.85);
        ag.beginPath();
        ag.moveTo(originX, originY);
        ag.lineTo(beamEnd.x, beamEnd.y);
        ag.strokePath();
        // Bright white-gold core
        ag.lineStyle(2, 0xffffff, alpha);
        ag.beginPath();
        ag.moveTo(originX, originY);
        ag.lineTo(beamEnd.x, beamEnd.y);
        ag.strokePath();
      }
    }
  }

  private renderEffects(dt: number): void {
    const fg = this.fxGraphics;
    fg.clear();

    // Expanding calibration / fault rings
    for (let i = this.pulseRings.length - 1; i >= 0; i--) {
      const r = this.pulseRings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8.5);
      r.alpha -= dt * 1.65;
      if (r.alpha <= 0.02) {
        this.pulseRings.splice(i, 1);
        continue;
      }
      fg.lineStyle(3, r.color, r.alpha);
      fg.strokeCircle(r.x, r.y, r.radius);
    }

    // Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      const alpha = 1 - s.life / s.maxLife;
      fg.fillStyle(s.color, alpha);
      fg.fillCircle(s.x, s.y, s.size * alpha);
    }

    // Flying gear parts rewards
    for (let i = this.flyingGears.length - 1; i >= 0; i--) {
      const g = this.flyingGears[i];
      g.t += dt / g.duration;
      if (g.t >= 1) {
        g.sprite.destroy();
        this.flyingGears.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - g.t, 3);
      const x = Phaser.Math.Linear(g.startX, g.targetX, ease);
      const y = Phaser.Math.Linear(g.startY, g.targetY, ease) - Math.sin(g.t * Math.PI) * 40;
      g.sprite.setPosition(x, y).setRotation(g.t * 8).setAlpha(1 - g.t * 0.4);
    }
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: MAX_LIVES,
      streak: this.streak,
      maxStreak: this.maxStreak,
      wave: this.wave,
      unitInWave: this.unitInWave,
      unitsPerWave: UNITS_PER_WAVE,
      machinesCleared: this.machinesCleared,
      attempts: this.attempts,
      correctCount: this.correctCount,
      muted: this.audio.isMuted(),
      player: {
        x: 0,
        y: 0,
        aimAngleRad: this.aimAngleRad,
        aimSlope: Math.tan(this.aimAngleRad),
      },
      currentMachine: this.currentProblem
        ? {
            id: this.currentProblem.id,
            isProportional: this.currentProblem.isProportional,
            k: this.currentProblem.k,
            representation: this.currentProblem.representation,
          }
        : null,
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      startShift(): void {
        self.startShift();
      },
      fireAt(gridX: number, gridY: number): void {
        if (gridX > 0.01) {
          self.aimAngleRad = Phaser.Math.Clamp(Math.atan2(gridY, gridX), 0.04, Math.PI / 2 - 0.04);
          self.hud.updateAimReadout(Math.tan(self.aimAngleRad));
        }
        self.fireCurrentRay();
      },
      rejectCurrent(): void {
        self.rejectCurrent();
      },
    };
  }
}
