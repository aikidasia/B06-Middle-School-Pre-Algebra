import Phaser from 'phaser';
import { GRID_COLS, GRID_ROWS, LEVELS } from '../levels';
import { evaluateStructure, formatRatio, isPointOnCableSegment } from '../slopeMath';
import { SoundController } from '../sound';
import { loadProgress, saveProgress } from '../storage';
import type {
  BeamSegment,
  EvaluationResult,
  GridPoint,
  LevelConfig,
  SaveData,
} from '../types';

interface GridLayout {
  originX: number;
  originY: number; // screen Y of y = 0 (bottom of grid)
  cellSize: number;
  gridW: number;
  gridH: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

export class TramwayScene extends Phaser.Scene {
  private soundCtrl!: SoundController;
  private saveData: SaveData = {
    schemaVersion: 1,
    completedLevels: [],
    highScore: 0,
    currentLevelIndex: 0,
  };

  private screenState: 'title' | 'playing' | 'gameover' = 'title';
  private levelIndex = 0;
  private score = 0;
  private lives = 3;
  private nextBeamId = 1;
  private beams: BeamSegment[] = [];
  private evaluation: EvaluationResult | null = null;

  // Gondola animation state
  private gondolaState: 'idle' | 'running' | 'derailed' | 'arrived' = 'idle';
  private gondolaT = 0;
  private gondolaSwayTime = 0;
  private derailTargetT = 0.5;
  private derailMessage = '';
  private derailResetTimer = 0;
  private verifiedIds = new Set<string>();
  private titleDemoT = 0;
  private titleDemoDir = 1;

  // Input / building state
  private selectedNode: GridPoint | null = null;
  private dragStartNode: GridPoint | null = null;
  private dragCurrentNode: GridPoint | null = null;
  private hoverNode: GridPoint | null = null;
  private isDragging = false;
  private pointerDownPos: { x: number; y: number } | null = null;

  // Visual layers
  private layout: GridLayout = { originX: 120, originY: 560, cellSize: 56, gridW: 672, gridH: 448 };
  private bgImage!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private beamGfx!: Phaser.GameObjects.Graphics;
  private previewGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private stationASprite!: Phaser.GameObjects.Image;
  private stationBSprite!: Phaser.GameObjects.Image;
  private engineerSprite!: Phaser.GameObjects.Image;
  private gondolaSprite!: Phaser.GameObjects.Image;

  private axisLabels: Phaser.GameObjects.Text[] = [];
  private stationLabels: Phaser.GameObjects.Text[] = [];
  private triLabels: Phaser.GameObjects.Text[] = [];
  private previewLabel!: Phaser.GameObjects.Text;

  private particles: FloatingParticle[] = [];
  private pulseTime = 0;
  private bannerTimeout: number | null = null;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private domBound = false;

  constructor() {
    super({ key: 'TramwayScene' });
  }

  public preload(): void {
    this.load.image('alps_sky', 'assets/backgrounds/alps_sky.png');
    this.load.image('gondola', 'assets/sprites/gondola.png');
    this.load.image('station', 'assets/sprites/station.png');
    this.load.image('engineer', 'assets/sprites/engineer.png');
  }

  public create(): void {
    // Reset per-run flags safely
    this.screenState = 'title';
    this.gondolaState = 'idle';
    this.beams = [];
    this.selectedNode = null;
    this.dragStartNode = null;
    this.dragCurrentNode = null;
    this.particles = [];
    this.axisLabels = [];
    this.stationLabels = [];
    this.triLabels = [];

    if (!this.soundCtrl) {
      this.soundCtrl = new SoundController();
      void this.soundCtrl.preload();
    }

    // Background
    this.bgImage = this.add.image(0, 0, 'alps_sky').setOrigin(0.5, 0.5).setDepth(0);

    // Layered graphics
    this.gridGfx = this.add.graphics().setDepth(2);
    this.overlayGfx = this.add.graphics().setDepth(4);
    this.beamGfx = this.add.graphics().setDepth(6);
    this.previewGfx = this.add.graphics().setDepth(12);
    this.fxGfx = this.add.graphics().setDepth(20);

    // Stations & Engineer & Gondola
    this.stationASprite = this.add.image(0, 0, 'station').setOrigin(0.75, 0.58).setDepth(7);
    this.stationBSprite = this.add.image(0, 0, 'station').setOrigin(0.25, 0.58).setFlipX(true).setDepth(7);
    this.engineerSprite = this.add.image(0, 0, 'engineer').setOrigin(0.5, 0.92).setDepth(8);
    // Gondola pulley carriage is at top-center (y ~ 20/256 = 0.08)
    this.gondolaSprite = this.add.image(0, 0, 'gondola').setOrigin(0.5, 0.09).setDepth(10);

    this.previewLabel = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#0f1d30',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(15)
      .setVisible(false);

    // Create axis labels once
    for (let x = 0; x <= GRID_COLS; x++) {
      const t = this.add
        .text(0, 0, `${x}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#cbd5e1',
          stroke: '#0b1626',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0)
        .setDepth(3);
      this.axisLabels.push(t);
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      const t = this.add
        .text(0, 0, `${y}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#cbd5e1',
          stroke: '#0b1626',
          strokeThickness: 3,
        })
        .setOrigin(1, 0.5)
        .setDepth(3);
      this.axisLabels.push(t);
    }

    // Station labels
    for (let i = 0; i < 2; i++) {
      const st = this.add
        .text(0, 0, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#fef08a',
          backgroundColor: 'rgba(15, 29, 48, 0.85)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(9);
      this.stationLabels.push(st);
    }

    this.bindInput();
    this.bindDomControls();
    this.registerWindowHandle();

    // Load saved progress asynchronously
    void loadProgress().then((saved) => {
      this.saveData = saved;
      this.score = saved.highScore;
      this.renderLevelSelectList();
    });

    // Initial layout & title demo setup
    this.updateLayout(this.scale.width, this.scale.height);
    this.setupTitleDemo();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });
  }

  private get currentLevel(): LevelConfig {
    return LEVELS[this.levelIndex] ?? LEVELS[0];
  }

  private setupTitleDemo(): void {
    this.levelIndex = 0;
    this.beams = [
      { id: 1, x1: 1, y1: 1, x2: 3, y2: 1, kind: 'run' },
      { id: 2, x1: 3, y1: 1, x2: 3, y2: 2, kind: 'rise' },
      { id: 3, x1: 5, y1: 3, x2: 9, y2: 3, kind: 'run' },
      { id: 4, x1: 9, y1: 3, x2: 9, y2: 5, kind: 'rise' },
    ];
    this.evaluation = evaluateStructure(this.beams, this.currentLevel);
    this.redrawAll();
  }

  private startGame(): void {
    if (this.screenState === 'playing') return;
    this.soundCtrl.unlockAndStartBgm();
    this.soundCtrl.playClick();
    this.screenState = 'playing';

    const titleEl = document.getElementById('title-overlay');
    const uiEl = document.getElementById('ui-layer');
    titleEl?.classList.add('hidden');
    uiEl?.classList.remove('hidden');

    // Update hint text for touch vs desktop
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    const hintEl = document.getElementById('hud-hint');
    if (hintEl && isCoarse) {
      hintEl.innerHTML =
        '<strong>Build:</strong> Drag or tap two aligned grid dots to place <strong>rise</strong> pillars and <strong>run</strong> beams. Tap a beam to remove it.';
    }

    this.loadLevel(this.saveData.currentLevelIndex || 0);
  }

  public loadLevel(index: number): void {
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.beams = [];
    this.nextBeamId = 1;
    this.selectedNode = null;
    this.dragStartNode = null;
    this.dragCurrentNode = null;
    this.isDragging = false;
    this.gondolaState = 'idle';
    this.gondolaT = 0;
    this.verifiedIds.clear();
    this.derailResetTimer = 0;
    this.evaluation = evaluateStructure(this.beams, this.currentLevel);

    this.hideModal('modal-complete');
    this.hideModal('modal-levels');
    this.hideBanner();
    this.updateHud();
    this.updateLayout(this.scale.width, this.scale.height);
    this.redrawAll();
    this.syncWindowState();
  }

  private updateHud(): void {
    const lvl = this.currentLevel;
    const badge = document.getElementById('hud-level-badge');
    const title = document.getElementById('hud-level-title');
    const goal = document.getElementById('hud-level-goal');
    const slope = document.getElementById('hud-slope-val');
    const launchBtn = document.getElementById('btn-launch') as HTMLButtonElement | null;

    if (badge) badge.textContent = `LVL ${lvl.id}/${LEVELS.length}`;
    if (title) title.textContent = lvl.name;
    if (goal) goal.textContent = lvl.goalText;
    if (slope) slope.textContent = lvl.slopeDisplay;
    if (launchBtn) {
      launchBtn.disabled = this.gondolaState === 'running';
      launchBtn.textContent =
        this.gondolaState === 'running' ? 'Inspecting...' : 'Launch Gondola';
    }
  }

  private updateLayout(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);

    // Cover background image
    if (this.bgImage && this.bgImage.texture) {
      const texW = this.bgImage.width || 2048;
      const texH = this.bgImage.height || 1024;
      const scale = Math.max(w / texW, h / texH);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
    }

    const isShort = h < 460;
    const padTop = isShort ? 62 : 96;
    const padBottom = isShort ? 62 : 94;
    const padSide = Math.max(36, Math.min(84, w * 0.065));

    const availW = Math.max(200, w - padSide * 2);
    const availH = Math.max(140, h - padTop - padBottom);
    const cellSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
    const gridW = cellSize * GRID_COLS;
    const gridH = cellSize * GRID_ROWS;
    const originX = Math.floor((w - gridW) / 2);
    const originY = Math.floor(padTop + (availH + gridH) / 2);

    this.layout = { originX, originY, cellSize, gridW, gridH };

    // Position axis labels
    for (let x = 0; x <= GRID_COLS; x++) {
      const pt = this.gridToScreen({ x, y: 0 });
      const lbl = this.axisLabels[x];
      if (lbl) {
        lbl.setPosition(pt.x, pt.y + 8);
        lbl.setVisible(cellSize >= 28 || x % 2 === 0);
      }
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      const pt = this.gridToScreen({ x: 0, y });
      const lbl = this.axisLabels[GRID_COLS + 1 + y];
      if (lbl) {
        lbl.setPosition(pt.x - 10, pt.y);
        lbl.setVisible(cellSize >= 24 || y % 2 === 0);
      }
    }

    // Position Stations & Engineer
    const lvl = this.currentLevel;
    const posA = this.gridToScreen(lvl.stationA);
    const posB = this.gridToScreen(lvl.stationB);
    const stationScale = Phaser.Math.Clamp((cellSize * 1.65) / 256, 0.22, 0.55);

    this.stationASprite.setPosition(posA.x, posA.y).setScale(stationScale);
    this.stationBSprite.setPosition(posB.x, posB.y).setScale(stationScale);

    // For vertical lift, keep both stations oriented neatly beside the shaft
    if (lvl.slopeCategory === 'undefined') {
      this.stationASprite.setOrigin(0.85, 0.65).setFlipX(false);
      this.stationBSprite.setOrigin(0.85, 0.65).setFlipX(false);
    } else {
      this.stationASprite.setOrigin(0.78, 0.6).setFlipX(false);
      this.stationBSprite.setOrigin(0.22, 0.6).setFlipX(true);
    }

    const engScale = Phaser.Math.Clamp((cellSize * 1.15) / 256, 0.16, 0.36);
    this.engineerSprite
      .setPosition(posA.x - cellSize * 0.72, posA.y + cellSize * 0.22)
      .setScale(engScale);

    const gondolaScale = Phaser.Math.Clamp((cellSize * 1.35) / 256, 0.18, 0.42);
    this.gondolaSprite.setScale(gondolaScale);

    // Station coordinate badges
    if (this.stationLabels[0] && this.stationLabels[1]) {
      this.stationLabels[0]
        .setText(`A (${lvl.stationA.x}, ${lvl.stationA.y})`)
        .setPosition(posA.x, posA.y - cellSize * 0.82);
      this.stationLabels[1]
        .setText(`B (${lvl.stationB.x}, ${lvl.stationB.y})`)
        .setPosition(posB.x, posB.y - cellSize * 0.82);
    }

    this.updateGondolaTransform();
    this.redrawAll();
  }

  private gridToScreen(p: GridPoint): { x: number; y: number } {
    return {
      x: this.layout.originX + p.x * this.layout.cellSize,
      y: this.layout.originY - p.y * this.layout.cellSize,
    };
  }

  private screenToNearestGrid(sx: number, sy: number, maxDistFactor = 0.48): GridPoint | null {
    const gx = Math.round((sx - this.layout.originX) / this.layout.cellSize);
    const gy = Math.round((this.layout.originY - sy) / this.layout.cellSize);
    if (gx < 0 || gx > GRID_COLS || gy < 0 || gy > GRID_ROWS) return null;
    const snapped = this.gridToScreen({ x: gx, y: gy });
    const dist = Math.hypot(sx - snapped.x, sy - snapped.y);
    if (dist > this.layout.cellSize * maxDistFactor) return null;
    return { x: gx, y: gy };
  }

  private snapAxisTarget(start: GridPoint, sx: number, sy: number): GridPoint {
    const rawGx = (sx - this.layout.originX) / this.layout.cellSize;
    const rawGy = (this.layout.originY - sy) / this.layout.cellSize;
    const dx = rawGx - start.x;
    const dy = rawGy - start.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      const tx = Phaser.Math.Clamp(Math.round(rawGx), 0, GRID_COLS);
      return { x: tx, y: start.y };
    } else {
      const ty = Phaser.Math.Clamp(Math.round(rawGy), 0, GRID_ROWS);
      return { x: start.x, y: ty };
    }
  }

  private bindInput(): void {
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing') return;
      if (this.gondolaState === 'running') return;
      if (this.gondolaState === 'derailed') {
        this.resetGondolaToIdle();
      }

      this.soundCtrl.unlockAndStartBgm();
      this.pointerDownPos = { x: ptr.x, y: ptr.y };

      const node = this.screenToNearestGrid(ptr.x, ptr.y, 0.46);
      if (node) {
        this.dragStartNode = node;
        this.dragCurrentNode = node;
        this.isDragging = true;
        this.redrawPreview();
      } else {
        // Check if player tapped the middle of an existing beam to remove it
        const hitIdx = this.findBeamAtScreen(ptr.x, ptr.y);
        if (hitIdx >= 0) {
          this.removeBeamAtIndex(hitIdx);
          this.selectedNode = null;
          this.redrawAll();
        } else {
          this.selectedNode = null;
          this.redrawPreview();
        }
      }
    });

    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing') return;
      this.hoverNode = this.screenToNearestGrid(ptr.x, ptr.y, 0.45);
      if (this.isDragging && this.dragStartNode) {
        this.dragCurrentNode = this.snapAxisTarget(this.dragStartNode, ptr.x, ptr.y);
      }
      this.redrawPreview();
    });

    this.input.on('pointerup', (ptr: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing') return;
      if (!this.isDragging || !this.dragStartNode) {
        this.isDragging = false;
        return;
      }

      const start = this.dragStartNode;
      const end = this.snapAxisTarget(start, ptr.x, ptr.y);
      const movedDist = this.pointerDownPos
        ? Math.hypot(ptr.x - this.pointerDownPos.x, ptr.y - this.pointerDownPos.y)
        : 0;

      this.isDragging = false;
      this.dragStartNode = null;
      this.dragCurrentNode = null;

      if (movedDist > this.layout.cellSize * 0.35 && (start.x !== end.x || start.y !== end.y)) {
        // Completed a drag beam placement
        this.placeBeam(start.x, start.y, end.x, end.y);
        this.selectedNode = null;
      } else {
        // Treat as a tap on `start`
        if (this.selectedNode) {
          const prev = this.selectedNode;
          if (prev.x === start.x && prev.y === start.y) {
            this.selectedNode = null;
          } else if (prev.x === start.x || prev.y === start.y) {
            this.placeBeam(prev.x, prev.y, start.x, start.y);
            this.selectedNode = null;
          } else {
            this.selectedNode = start;
            this.soundCtrl.playClick();
          }
        } else {
          // If tapping directly on a beam endpoint, select node for two-tap placement
          this.selectedNode = start;
          this.soundCtrl.playClick();
        }
      }

      this.redrawPreview();
    });

    // Keyboard shortcuts
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (this.screenState === 'title') {
        if (ev.code === 'Space' || ev.code === 'Enter') {
          this.startGame();
        }
        return;
      }
      if (this.screenState !== 'playing') return;
      if (ev.code === 'Space' || ev.code === 'Enter') {
        ev.preventDefault();
        this.launchGondola();
      } else if (ev.code === 'KeyZ') {
        this.undoBeam();
      } else if (ev.code === 'KeyC') {
        this.clearBeams();
      } else if (ev.code === 'Escape') {
        this.selectedNode = null;
        this.hideModal('modal-levels');
        this.redrawPreview();
      }
    });
  }

  private bindDomControls(): void {
    if (this.domBound) return;
    this.domBound = true;

    document.getElementById('btn-start')?.addEventListener('click', () => this.startGame());
    document.getElementById('btn-undo')?.addEventListener('click', () => this.undoBeam());
    document.getElementById('btn-clear')?.addEventListener('click', () => this.clearBeams());
    document.getElementById('btn-launch')?.addEventListener('click', () => this.launchGondola());

    document.getElementById('btn-mute')?.addEventListener('click', () => {
      this.soundCtrl.unlockAndStartBgm();
      const muted = this.soundCtrl.toggleMute();
      const btn = document.getElementById('btn-mute');
      if (btn) btn.textContent = muted ? 'Muted' : 'SFX On';
    });

    document.getElementById('btn-levels')?.addEventListener('click', () => {
      this.soundCtrl.playClick();
      this.renderLevelSelectList();
      this.showModal('modal-levels');
    });

    document.getElementById('btn-close-levels')?.addEventListener('click', () => {
      this.soundCtrl.playClick();
      this.hideModal('modal-levels');
    });

    document.getElementById('btn-replay')?.addEventListener('click', () => {
      this.soundCtrl.playClick();
      this.loadLevel(this.levelIndex);
    });

    document.getElementById('btn-next')?.addEventListener('click', () => {
      this.soundCtrl.playClick();
      const nextIdx = (this.levelIndex + 1) % LEVELS.length;
      this.loadLevel(nextIdx);
    });
  }

  private renderLevelSelectList(): void {
    const grid = document.getElementById('level-grid');
    if (!grid) return;
    grid.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const done = this.saveData.completedLevels.includes(lvl.id);
      const btn = document.createElement('button');
      btn.className = `level-item${idx === this.levelIndex ? ' current' : ''}`;
      btn.innerHTML = `
        <div class="level-item-top">
          <span>${lvl.id}. ${lvl.name}</span>
          <span class="level-item-slope">${lvl.slopeDisplay}</span>
        </div>
        <div class="level-item-meta">${lvl.subtitle} ${done ? '• ✓ Cleared' : ''}</div>
      `;
      btn.addEventListener('click', () => {
        this.soundCtrl.playClick();
        this.loadLevel(idx);
      });
      grid.appendChild(btn);
    });
  }

  public placeBeam(x1: number, y1: number, x2: number, y2: number): boolean {
    if (x1 === x2 && y1 === y2) return false;
    if (x1 !== x2 && y1 !== y2) return false;
    if (
      x1 < 0 || x1 > GRID_COLS || x2 < 0 || x2 > GRID_COLS ||
      y1 < 0 || y1 > GRID_ROWS || y2 < 0 || y2 > GRID_ROWS
    ) {
      return false;
    }

    const kind: 'run' | 'rise' = y1 === y2 ? 'run' : 'rise';
    const nx1 = Math.min(x1, x2);
    const ny1 = Math.min(y1, y2);
    const nx2 = Math.max(x1, x2);
    const ny2 = Math.max(y1, y2);

    // Avoid exact duplicates
    const duplicate = this.beams.some(
      (b) => b.x1 === nx1 && b.y1 === ny1 && b.x2 === nx2 && b.y2 === ny2
    );
    if (duplicate) return false;

    this.beams.push({
      id: this.nextBeamId++,
      x1: nx1,
      y1: ny1,
      x2: nx2,
      y2: ny2,
      kind,
    });

    this.soundCtrl.playClank();
    const mid = this.gridToScreen({ x: (nx1 + nx2) / 2, y: (ny1 + ny2) / 2 });
    this.spawnSparks(mid.x, mid.y, kind === 'run' ? 0x38bdf8 : 0xfbbf24, 8);

    this.evaluation = evaluateStructure(this.beams, this.currentLevel);
    this.redrawAll();
    this.syncWindowState();
    return true;
  }

  private findBeamAtScreen(sx: number, sy: number): number {
    const threshold = Math.max(12, this.layout.cellSize * 0.24);
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      const p1 = this.gridToScreen({ x: b.x1, y: b.y1 });
      const p2 = this.gridToScreen({ x: b.x2, y: b.y2 });
      const d = this.pointToSegmentDist(sx, sy, p1.x, p1.y, p2.x, p2.y);
      if (d <= threshold) return i;
    }
    return -1;
  }

  private pointToSegmentDist(
    px: number,
    py: number,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    const t = Phaser.Math.Clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  private removeBeamAtIndex(idx: number): void {
    if (idx < 0 || idx >= this.beams.length) return;
    this.beams.splice(idx, 1);
    this.soundCtrl.playRemove();
    this.evaluation = evaluateStructure(this.beams, this.currentLevel);
    this.syncWindowState();
  }

  private undoBeam(): void {
    if (this.gondolaState === 'running' || this.beams.length === 0) return;
    if (this.gondolaState === 'derailed') this.resetGondolaToIdle();
    this.beams.pop();
    this.selectedNode = null;
    this.soundCtrl.playRemove();
    this.evaluation = evaluateStructure(this.beams, this.currentLevel);
    this.redrawAll();
    this.syncWindowState();
  }

  private clearBeams(): void {
    if (this.gondolaState === 'running') return;
    this.resetGondolaToIdle();
    this.beams = [];
    this.selectedNode = null;
    this.soundCtrl.playRemove();
    this.evaluation = evaluateStructure(this.beams, this.currentLevel);
    this.hideBanner();
    this.redrawAll();
    this.syncWindowState();
  }

  public launchGondola(): void {
    if (this.screenState !== 'playing') return;
    if (this.gondolaState === 'running') return;

    this.soundCtrl.unlockAndStartBgm();
    this.selectedNode = null;
    this.evaluation = evaluateStructure(this.beams, this.currentLevel);
    this.verifiedIds.clear();
    this.gondolaState = 'running';
    this.gondolaT = 0;
    this.derailResetTimer = 0;
    this.gondolaSprite.setRotation(0);

    if (!this.evaluation.passed && this.evaluation.faults.length > 0) {
      this.derailTargetT = Phaser.Math.Clamp(this.evaluation.faults[0].cableT, 0.16, 0.88);
      this.derailMessage = this.evaluation.faults[0].message;
    } else {
      this.derailTargetT = 1.1;
      this.derailMessage = '';
    }

    this.soundCtrl.playHum();
    this.showBanner('Gondola departing Station A — checking support triangles...', 'info', 2000);
    this.updateHud();
    this.redrawPreview();
    this.syncWindowState();
  }

  private resetGondolaToIdle(): void {
    this.gondolaState = 'idle';
    this.gondolaT = 0;
    this.derailResetTimer = 0;
    this.gondolaSprite.setRotation(0);
    this.updateGondolaTransform();
    this.updateHud();
    this.syncWindowState();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.pulseTime += dt;

    // Title screen live gondola cruise
    if (this.screenState === 'title') {
      this.titleDemoT += dt * 0.22 * this.titleDemoDir;
      if (this.titleDemoT >= 1) {
        this.titleDemoT = 1;
        this.titleDemoDir = -1;
      } else if (this.titleDemoT <= 0) {
        this.titleDemoT = 0;
        this.titleDemoDir = 1;
      }
      this.gondolaT = this.titleDemoT;
      this.gondolaSwayTime += dt;
      this.updateGondolaTransform();
      return;
    }

    // Active gondola travel
    if (this.gondolaState === 'running') {
      this.gondolaSwayTime += dt;
      const speed = 0.38; // ~2.6s full cable crossing
      this.gondolaT = Math.min(1, this.gondolaT + dt * speed);
      this.updateGondolaTransform();
      this.syncWindowState();

      // Trigger verified chimes as gondola passes valid triangles/spans
      if (this.evaluation) {
        for (const tri of this.evaluation.triangles) {
          if (tri.isValid && !this.verifiedIds.has(tri.id) && this.gondolaT >= tri.cableT) {
            this.verifiedIds.add(tri.id);
            this.soundCtrl.playChime(1 + this.verifiedIds.size * 0.12);
            const mid = this.gridToScreen({
              x: (tri.leftVertex.x + tri.rightVertex.x) / 2,
              y: (tri.leftVertex.y + tri.rightVertex.y) / 2,
            });
            this.spawnSparks(mid.x, mid.y, 0x34d399, 18);
            this.redrawOverlays();
          }
        }
        for (const sp of this.evaluation.spans) {
          if (sp.isValid && !this.verifiedIds.has(sp.id) && this.gondolaT >= sp.cableT) {
            this.verifiedIds.add(sp.id);
            this.soundCtrl.playChime(1.1);
            const mid = this.gridToScreen({
              x: (sp.start.x + sp.end.x) / 2,
              y: (sp.start.y + sp.end.y) / 2,
            });
            this.spawnSparks(mid.x, mid.y, 0x34d399, 16);
          }
        }
      }

      // Check derailment
      if (this.evaluation && !this.evaluation.passed && this.gondolaT >= this.derailTargetT) {
        this.triggerDerailment();
      } else if (this.gondolaT >= 1) {
        this.triggerVictory();
      }
    } else if (this.gondolaState === 'derailed') {
      this.derailResetTimer -= dt;
      if (this.derailResetTimer <= 0) {
        this.resetGondolaToIdle();
      }
    }

    // Update particles
    if (this.particles.length > 0) {
      this.fxGfx.clear();
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 260 * dt;
        const alpha = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
        this.fxGfx.fillStyle(p.color, alpha);
        this.fxGfx.fillCircle(p.x, p.y, p.size * alpha);
      }
    } else {
      this.fxGfx.clear();
    }
  }

  private triggerDerailment(): void {
    this.gondolaState = 'derailed';
    this.derailResetTimer = 2.6;
    this.gondolaSprite.setRotation(0.45);
    this.soundCtrl.playDerail();
    this.cameras.main.shake(260, 0.008);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(25);
      } catch {
        // ignore
      }
    }
    this.spawnSparks(this.gondolaSprite.x, this.gondolaSprite.y + 12, 0xf87171, 24);
    this.showBanner(`Derailment! ${this.derailMessage}`, 'error', 4200);
    this.updateHud();
    this.syncWindowState();
  }

  private triggerVictory(): void {
    this.gondolaState = 'arrived';
    this.gondolaT = 1;
    this.gondolaSprite.setRotation(0);
    this.updateGondolaTransform();
    this.soundCtrl.playVictory();

    const posB = this.gridToScreen(this.currentLevel.stationB);
    this.spawnSparks(posB.x, posB.y - 20, 0xfbbf24, 24);
    this.spawnSparks(posB.x, posB.y - 20, 0x34d399, 24);
    this.spawnSparks(posB.x, posB.y - 20, 0x38bdf8, 18);

    // Update score & save progress
    const lvl = this.currentLevel;
    this.score += 250;
    if (!this.saveData.completedLevels.includes(lvl.id)) {
      this.saveData.completedLevels.push(lvl.id);
    }
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    this.saveData.currentLevelIndex = (this.levelIndex + 1) % LEVELS.length;
    void saveProgress(this.saveData);

    this.showBanner(this.evaluation?.summaryReason || 'Station Reached!', 'success', 3200);

    // Populate Level Complete Modal
    const titleEl = document.getElementById('complete-title');
    const descEl = document.getElementById('complete-desc');
    const proofEl = document.getElementById('complete-proof');
    const nextBtn = document.getElementById('btn-next');

    const isLast = this.levelIndex === LEVELS.length - 1;
    if (titleEl) {
      titleEl.textContent = isLast ? 'All Alpine Lines Certified!' : `Station B Reached!`;
    }
    if (descEl) {
      descEl.textContent = `${lvl.name} — ${this.evaluation?.summaryReason ?? ''}`;
    }
    if (proofEl) {
      proofEl.textContent = lvl.proofTakeaway;
    }
    if (nextBtn) {
      nextBtn.textContent = isLast ? 'Play From Level 1' : 'Next Mountain Line';
    }

    this.showModal('modal-complete');
    this.updateHud();
    this.syncWindowState();
  }

  private updateGondolaTransform(): void {
    const lvl = this.currentLevel;
    const pA = this.gridToScreen(lvl.stationA);
    const pB = this.gridToScreen(lvl.stationB);
    const gx = Phaser.Math.Linear(pA.x, pB.x, this.gondolaT);
    const gy = Phaser.Math.Linear(pA.y, pB.y, this.gondolaT);
    this.gondolaSprite.setPosition(gx, gy);

    if (this.gondolaState === 'running' || this.screenState === 'title') {
      const sway = Math.sin(this.gondolaSwayTime * 5.2) * 0.055;
      this.gondolaSprite.setRotation(sway);
    }
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 50 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color,
        size: 3 + Math.random() * 3.5,
      });
    }
  }

  private redrawAll(): void {
    this.redrawGridAndCable();
    this.redrawOverlays();
    this.redrawBeams();
    this.redrawPreview();
  }

  private redrawGridAndCable(): void {
    const g = this.gridGfx;
    g.clear();

    const { originX, originY, cellSize, gridW, gridH } = this.layout;
    const topY = originY - gridH;

    // Translucent alpine blueprint backing panel for high contrast over sky/mountains
    g.fillStyle(0x0b192c, 0.42);
    g.fillRoundedRect(originX - 16, topY - 16, gridW + 32, gridH + 32, 14);
    g.lineStyle(1.5, 0x7dd3fc, 0.32);
    g.strokeRoundedRect(originX - 16, topY - 16, gridW + 32, gridH + 32, 14);

    // Grid lines
    for (let x = 0; x <= GRID_COLS; x++) {
      const sx = originX + x * cellSize;
      const isAxis = x === 0;
      g.lineStyle(isAxis ? 2 : 1, isAxis ? 0x93c5fd : 0xbae6fd, isAxis ? 0.65 : 0.2);
      g.lineBetween(sx, topY, sx, originY);
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      const sy = originY - y * cellSize;
      const isAxis = y === 0;
      g.lineStyle(isAxis ? 2 : 1, isAxis ? 0x93c5fd : 0xbae6fd, isAxis ? 0.65 : 0.2);
      g.lineBetween(originX, sy, originX + gridW, sy);
    }

    // Target Cable between Station A and Station B
    const lvl = this.currentLevel;
    const pA = this.gridToScreen(lvl.stationA);
    const pB = this.gridToScreen(lvl.stationB);

    // Outer subtle glow
    g.lineStyle(10, 0x38bdf8, 0.16);
    g.lineBetween(pA.x, pA.y, pB.x, pB.y);
    // Main steel cable
    g.lineStyle(4, 0x1e293b, 0.95);
    g.lineBetween(pA.x, pA.y, pB.x, pB.y);
    // Sunlit top sheen
    g.lineStyle(1.5, 0xe2e8f0, 0.85);
    g.lineBetween(pA.x, pA.y - 1.5, pB.x, pB.y - 1.5);

    // Grid intersection dots, with golden anchor rings on integer cable points
    for (let x = 0; x <= GRID_COLS; x++) {
      for (let y = 0; y <= GRID_ROWS; y++) {
        const pt = this.gridToScreen({ x, y });
        const onCable = isPointOnCableSegment({ x, y }, lvl);
        if (onCable) {
          g.fillStyle(0xfbbf24, 0.28);
          g.fillCircle(pt.x, pt.y, Math.max(7, cellSize * 0.16));
          g.lineStyle(2, 0xfbbf24, 0.95);
          g.strokeCircle(pt.x, pt.y, Math.max(5, cellSize * 0.12));
          g.fillStyle(0xffffff, 1);
          g.fillCircle(pt.x, pt.y, 2.5);
        } else {
          g.fillStyle(0xe0f2fe, 0.42);
          g.fillCircle(pt.x, pt.y, 2.4);
        }
      }
    }
  }

  private redrawOverlays(): void {
    const g = this.overlayGfx;
    g.clear();

    // Clear old triangle text labels
    for (const t of this.triLabels) {
      t.destroy();
    }
    this.triLabels = [];

    if (!this.evaluation) return;

    const cs = this.layout.cellSize;

    for (const tri of this.evaluation.triangles) {
      const pC = this.gridToScreen(tri.corner);
      const pH = this.gridToScreen(tri.horizEnd);
      const pV = this.gridToScreen(tri.vertEnd);

      const isVerified = this.verifiedIds.has(tri.id);
      const fillColor = tri.isValid ? (isVerified ? 0x34d399 : 0x22d3ee) : 0xf87171;
      const fillAlpha = isVerified ? 0.34 : 0.22;
      const strokeColor = tri.isValid ? (isVerified ? 0x6ee7b7 : 0x38bdf8) : 0xfca5a5;

      // Glowing triangle fill
      g.fillStyle(fillColor, fillAlpha);
      g.fillTriangle(pC.x, pC.y, pH.x, pH.y, pV.x, pV.y);

      // Glowing hypotenuse highlight
      g.lineStyle(3, strokeColor, 0.9);
      g.lineBetween(pH.x, pH.y, pV.x, pV.y);

      // Right-angle square symbol at corner C
      const sq = Math.max(8, Math.min(14, cs * 0.22));
      const sx = pH.x > pC.x ? 1 : -1;
      const sy = pV.y > pC.y ? 1 : -1;
      g.lineStyle(2, strokeColor, 0.95);
      g.lineBetween(pC.x + sx * sq, pC.y, pC.x + sx * sq, pC.y + sy * sq);
      g.lineBetween(pC.x, pC.y + sy * sq, pC.x + sx * sq, pC.y + sy * sq);

      // Ratio pill at triangle centroid
      const cx = (pC.x + pH.x + pV.x) / 3;
      const cy = (pC.y + pH.y + pV.y) / 3;
      const simpText = formatRatio(tri.simplifiedRise, tri.simplifiedRun);
      const rawText = `${tri.rise}/${tri.run}`;
      const badgeStr =
        rawText === simpText
          ? `${rawText} ${tri.isValid ? '✓' : '✗'}`
          : `${rawText} = ${simpText} ${tri.isValid ? '✓' : '✗'}`;

      const badge = this.add
        .text(cx, cy, badgeStr, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: cs < 42 ? '11px' : '13px',
          fontStyle: 'bold',
          color: tri.isValid ? '#ecfdf5' : '#fef2f2',
          backgroundColor: tri.isValid ? 'rgba(6, 78, 59, 0.9)' : 'rgba(127, 29, 29, 0.92)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(11);
      this.triLabels.push(badge);

      // Run leg label
      const runMidX = (pC.x + pH.x) / 2;
      const runOffY = pV.y < pC.y ? 14 : -14;
      const runLbl = this.add
        .text(runMidX, pC.y + runOffY, `run ${tri.run}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#7dd3fc',
          stroke: '#081322',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(11);
      this.triLabels.push(runLbl);

      // Rise leg label
      const riseMidY = (pC.y + pV.y) / 2;
      const riseOffX = pH.x < pC.x ? 26 : -26;
      const riseLbl = this.add
        .text(pC.x + riseOffX, riseMidY, `rise ${tri.rise > 0 ? '+' : ''}${tri.rise}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#fde68a',
          stroke: '#081322',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(11);
      this.triLabels.push(riseLbl);
    }

    // Zero / Undefined span badges
    for (const sp of this.evaluation.spans) {
      const p1 = this.gridToScreen(sp.start);
      const p2 = this.gridToScreen(sp.end);
      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 + (sp.kind === 'run' ? 24 : 0);
      const ox = sp.kind === 'rise' ? 76 : 0;

      const labelText =
        sp.kind === 'run'
          ? `0/${sp.length} = 0 ${sp.isValid ? '✓' : '✗'}`
          : `${sp.length}/0 = undef. ${sp.isValid ? '✓' : '✗'}`;

      const badge = this.add
        .text(mx + ox, my, labelText, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: sp.isValid ? '#ecfdf5' : '#fef2f2',
          backgroundColor: sp.isValid ? 'rgba(6, 78, 59, 0.9)' : 'rgba(127, 29, 29, 0.92)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(11);
      this.triLabels.push(badge);
    }
  }

  private redrawBeams(): void {
    const g = this.beamGfx;
    g.clear();

    for (const b of this.beams) {
      const p1 = this.gridToScreen({ x: b.x1, y: b.y1 });
      const p2 = this.gridToScreen({ x: b.x2, y: b.y2 });
      const isRun = b.kind === 'run';
      const mainColor = isRun ? 0x38bdf8 : 0xfbbf24;
      const darkColor = isRun ? 0x0c4a6e : 0x78350f;
      const thickness = Math.max(7, Math.min(11, this.layout.cellSize * 0.18));

      // Outer dark steel shadow
      g.lineStyle(thickness + 3, 0x091322, 0.85);
      g.lineBetween(p1.x, p1.y, p2.x, p2.y);

      // Core steel truss beam
      g.lineStyle(thickness, darkColor, 1);
      g.lineBetween(p1.x, p1.y, p2.x, p2.y);

      // Highlighted steel rails & cross-truss ticks
      g.lineStyle(2.2, mainColor, 0.95);
      if (isRun) {
        g.lineBetween(p1.x, p1.y - thickness * 0.36, p2.x, p2.y - thickness * 0.36);
        g.lineBetween(p1.x, p1.y + thickness * 0.36, p2.x, p2.y + thickness * 0.36);
        const steps = Math.max(2, Math.round(Math.abs(p2.x - p1.x) / 14));
        for (let i = 0; i < steps; i++) {
          const xa = Phaser.Math.Linear(p1.x, p2.x, i / steps);
          const xb = Phaser.Math.Linear(p1.x, p2.x, (i + 1) / steps);
          const ya = i % 2 === 0 ? p1.y - thickness * 0.35 : p1.y + thickness * 0.35;
          const yb = i % 2 === 0 ? p1.y + thickness * 0.35 : p1.y - thickness * 0.35;
          g.lineBetween(xa, ya, xb, yb);
        }
      } else {
        g.lineBetween(p1.x - thickness * 0.36, p1.y, p2.x - thickness * 0.36, p2.y);
        g.lineBetween(p1.x + thickness * 0.36, p1.y, p2.x + thickness * 0.36, p2.y);
        const steps = Math.max(2, Math.round(Math.abs(p2.y - p1.y) / 14));
        for (let i = 0; i < steps; i++) {
          const ya = Phaser.Math.Linear(p1.y, p2.y, i / steps);
          const yb = Phaser.Math.Linear(p1.y, p2.y, (i + 1) / steps);
          const xa = i % 2 === 0 ? p1.x - thickness * 0.35 : p1.x + thickness * 0.35;
          const xb = i % 2 === 0 ? p1.x + thickness * 0.35 : p1.x - thickness * 0.35;
          g.lineBetween(xa, ya, xb, yb);
        }
      }

      // Riveted gusset joints at endpoints
      g.fillStyle(0xf8fafc, 1);
      g.fillCircle(p1.x, p1.y, 4.2);
      g.fillCircle(p2.x, p2.y, 4.2);
      g.lineStyle(1.8, mainColor, 1);
      g.strokeCircle(p1.x, p1.y, 5.2);
      g.strokeCircle(p2.x, p2.y, 5.2);
    }
  }

  private redrawPreview(): void {
    const g = this.previewGfx;
    g.clear();
    this.previewLabel.setVisible(false);

    if (this.screenState !== 'playing' || this.gondolaState === 'running') return;

    // Hover node ring
    if (this.hoverNode) {
      const hp = this.gridToScreen(this.hoverNode);
      g.lineStyle(2, 0xe0f2fe, 0.75);
      g.strokeCircle(hp.x, hp.y, 8);
    }

    // Selected node for two-tap building
    if (this.selectedNode) {
      const sp = this.gridToScreen(this.selectedNode);
      g.lineStyle(3, 0x38bdf8, 0.95);
      g.strokeCircle(sp.x, sp.y, 11);
      g.fillStyle(0x38bdf8, 0.35);
      g.fillCircle(sp.x, sp.y, 11);
    }

    // Active drag preview
    if (this.isDragging && this.dragStartNode && this.dragCurrentNode) {
      const s = this.dragStartNode;
      const e = this.dragCurrentNode;
      const p1 = this.gridToScreen(s);
      const p2 = this.gridToScreen(e);

      if (s.x !== e.x || s.y !== e.y) {
        const isRun = s.y === e.y;
        const len = isRun ? Math.abs(e.x - s.x) : Math.abs(e.y - s.y);
        const col = isRun ? 0x38bdf8 : 0xfbbf24;

        g.lineStyle(8, col, 0.45);
        g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        g.lineStyle(3, 0xffffff, 0.9);
        g.lineBetween(p1.x, p1.y, p2.x, p2.y);

        g.fillStyle(col, 0.95);
        g.fillCircle(p1.x, p1.y, 6);
        g.fillCircle(p2.x, p2.y, 6);

        this.previewLabel
          .setText(isRun ? `run = ${len}` : `rise = ${len}`)
          .setPosition((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 20)
          .setVisible(true);
      } else {
        g.lineStyle(3, 0xfbbf24, 0.95);
        g.strokeCircle(p1.x, p1.y, 10);
      }
    }
  }

  private showBanner(msg: string, kind: 'error' | 'success' | 'info', durationMs = 3000): void {
    const el = document.getElementById('feedback-banner');
    if (!el) return;
    el.textContent = msg;
    el.className = `visible ${kind}`;
    if (this.bannerTimeout !== null) {
      window.clearTimeout(this.bannerTimeout);
    }
    this.bannerTimeout = window.setTimeout(() => {
      this.hideBanner();
    }, durationMs);
  }

  private hideBanner(): void {
    const el = document.getElementById('feedback-banner');
    if (!el) return;
    el.className = '';
  }

  private showModal(id: string): void {
    document.getElementById(id)?.classList.add('open');
  }

  private hideModal(id: string): void {
    document.getElementById(id)?.classList.remove('open');
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      state: {
        screen: this.screenState,
        score: this.score,
        lives: this.lives,
        levelIndex: this.levelIndex,
        levelName: this.currentLevel.name,
        beamCount: this.beams.length,
        validTriangles: this.evaluation?.validCount ?? 0,
        gondolaState: this.gondolaState,
        player: { x: this.gondolaSprite.x, y: this.gondolaSprite.y },
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(stepDt);
        }
        self.syncWindowState();
      },
      pause() {
        self.scene.pause();
      },
      resume() {
        self.scene.resume();
      },
      loadLevel(idx: number) {
        if (self.screenState === 'title') {
          self.startGame();
        }
        self.loadLevel(idx);
      },
      placeBeam(x1: number, y1: number, x2: number, y2: number) {
        return self.placeBeam(x1, y1, x2, y2);
      },
      launch() {
        self.launchGondola();
      },
    };
    this.syncWindowState();
  }

  private syncWindowState(): void {
    if (!window.game) return;
    window.game.state.screen = this.screenState;
    window.game.state.score = this.score;
    window.game.state.lives = this.lives;
    window.game.state.levelIndex = this.levelIndex;
    window.game.state.levelName = this.currentLevel.name;
    window.game.state.beamCount = this.beams.length;
    window.game.state.validTriangles = this.evaluation?.validCount ?? 0;
    window.game.state.gondolaState = this.gondolaState;
    window.game.state.player = {
      x: Math.round(this.gondolaSprite?.x ?? 0),
      y: Math.round(this.gondolaSprite?.y ?? 0),
    };
  }
}
