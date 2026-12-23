import Phaser from 'phaser';
import type { AudioController } from '../audio';
import { COL_LABELS, GRID_SIZE } from '../data/rounds';
import type { GridCell, ReserveData, UpgradeState } from '../types';

export interface SceneCallbacks {
  onReady?: () => void;
  onCellSampled: (cell: GridCell) => void;
  onSelectionChanged: (cell: GridCell, reachable: boolean) => void;
  onOutOfRangeAttempt: (cell: GridCell) => void;
}

interface CellVisual {
  bgRect: Phaser.GameObjects.Rectangle;
  propSprite?: Phaser.GameObjects.Image;
  quadratFrame: Phaser.GameObjects.Graphics;
  biasGlow: Phaser.GameObjects.Rectangle;
  frogIcon?: Phaser.GameObjects.Image;
  countBadge?: Phaser.GameObjects.Text;
  lockTint: Phaser.GameObjects.Rectangle;
}

export class WetlandScene extends Phaser.Scene {
  private audio!: AudioController;
  private cb!: SceneCallbacks;

  private waterBg!: Phaser.GameObjects.TileSprite;
  private mapContainer!: Phaser.GameObjects.Container;
  private gridFrameGfx!: Phaser.GameObjects.Graphics;
  private rangeRingGfx!: Phaser.GameObjects.Graphics;
  private cursorGfx!: Phaser.GameObjects.Graphics;
  private scanBeamGfx!: Phaser.GameObjects.Graphics;
  private droneShadow!: Phaser.GameObjects.Ellipse;
  private droneSprite!: Phaser.GameObjects.Image;
  private floatingGroup!: Phaser.GameObjects.Container;
  private fireflies: { dot: Phaser.GameObjects.Arc; speedX: number; speedY: number; phase: number }[] = [];

  private cellVisuals: CellVisual[][] = [];
  private axisLabels: Phaser.GameObjects.Text[] = [];

  private reserve: ReserveData | null = null;
  private upgrades: UpgradeState = { droneRangeLevel: 1, biasDetector: false, wideScan: false };
  private isTitleMode = true;
  private isSamplingActive = false;
  private isScanning = false;

  private selectedCol = 3;
  private selectedRow = 4;
  private tileSize = 56;
  private gridOriginX = 0;
  private gridOriginY = 0;
  private droneX = 0;
  private droneY = 0;
  private droneTargetX = 0;
  private droneTargetY = 0;
  private elapsed = 0;
  private patrolTimer = 0;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'WetlandScene' });
  }

  public configure(audio: AudioController, callbacks: SceneCallbacks): void {
    this.audio = audio;
    this.cb = callbacks;
  }

  public preload(): void {
    this.load.image('wetland_backdrop', 'assets/backgrounds/wetland_backdrop.png');
    this.load.image('drone', 'assets/sprites/drone.png');
    this.load.image('frog', 'assets/sprites/frog.png');
    this.load.image('lilypad_tile', 'assets/sprites/lilypad_tile.png');
    this.load.image('cattail_tile', 'assets/sprites/cattail_tile.png');
    this.load.image('boardwalk_dock', 'assets/sprites/boardwalk_dock.png');
  }

  public create(): void {
    const { width, height } = this.scale;

    // Reset per-run display object references for clean scene.restart()
    this.cellVisuals = [];
    this.axisLabels = [];
    this.isScanning = false;

    this.waterBg = this.add.tileSprite(0, 0, width, height, 'wetland_backdrop').setOrigin(0, 0);
    this.waterBg.setDepth(0);

    this.mapContainer = this.add.container(0, 0).setDepth(5);
    this.gridFrameGfx = this.add.graphics().setDepth(4);
    this.rangeRingGfx = this.add.graphics().setDepth(6);
    this.cursorGfx = this.add.graphics().setDepth(14);
    this.scanBeamGfx = this.add.graphics().setDepth(16);
    this.floatingGroup = this.add.container(0, 0).setDepth(22);

    this.droneShadow = this.add.ellipse(width / 2, height / 2 + 12, 42, 24, 0x041416, 0.42).setDepth(17);
    this.droneSprite = this.add.image(width / 2, height / 2, 'drone').setDepth(18);
    this.droneX = width / 2;
    this.droneY = height / 2;
    this.droneTargetX = this.droneX;
    this.droneTargetY = this.droneY;

    // Ambient sunlit wetland dragonflies/fireflies
    this.fireflies = [];
    for (let i = 0; i < 16; i++) {
      const dot = this.add
        .circle(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height),
          Phaser.Math.FloatBetween(1.8, 3.4),
          i % 2 === 0 ? 0xa7f3d0 : 0xfde68a,
          0.45,
        )
        .setDepth(20);
      this.fireflies.push({
        dot,
        speedX: Phaser.Math.FloatBetween(-14, 14),
        speedY: Phaser.Math.FloatBetween(-10, 10),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    this.setupInput();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.handleResize(width, height);
    this.cb?.onReady?.();
  }

  private setupInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.isSamplingActive || !this.reserve || this.isScanning) return;
      const cell = this.pixelToCell(pointer.x, pointer.y);
      if (!cell) return;

      this.audio?.unlockAndStartBgm();

      if (!this.isCellReachable(cell.row)) {
        this.audio?.playBiasAlert();
        this.cb?.onOutOfRangeAttempt(cell);
        return;
      }

      this.moveSelectionTo(cell.col, cell.row, true);
      if (!cell.sampled) {
        this.dropQuadratAtSelection();
      }
    });

    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (!this.isSamplingActive || !this.reserve || this.isScanning) return;
      const key = event.key.toLowerCase();
      if (key === 'arrowup' || key === 'w') {
        this.moveSelectionBy(0, -1);
      } else if (key === 'arrowdown' || key === 's') {
        this.moveSelectionBy(0, 1);
      } else if (key === 'arrowleft' || key === 'a') {
        this.moveSelectionBy(-1, 0);
      } else if (key === 'arrowright' || key === 'd') {
        this.moveSelectionBy(1, 0);
      } else if (key === ' ' || key === 'enter') {
        event.preventDefault();
        this.dropQuadratAtSelection();
      } else if (key === 'r') {
        this.pickRandomUnbiasedCell(true);
      }
    });
  }

  public setMode(titleMode: boolean, samplingActive: boolean): void {
    this.isTitleMode = titleMode;
    this.isSamplingActive = samplingActive;
    if (!samplingActive) {
      this.cursorGfx.clear();
    } else {
      this.drawCursor();
    }
  }

  public setUpgrades(upgrades: UpgradeState): void {
    this.upgrades = { ...upgrades };
    this.refreshReachabilityAndBiasVisuals();
  }

  public loadReserve(reserve: ReserveData, upgrades: UpgradeState): void {
    this.reserve = reserve;
    this.upgrades = { ...upgrades };
    this.isScanning = false;
    this.selectedCol = 3;
    this.selectedRow = 4;

    this.rebuildGridDisplay();
    this.layoutGrid();

    const center = this.cellToPixel(this.selectedCol, this.selectedRow);
    this.droneX = center.x;
    this.droneY = this.gridOriginY + GRID_SIZE * this.tileSize + 18;
    this.droneTargetX = center.x;
    this.droneTargetY = center.y;

    const currentCell = this.reserve.cells[this.selectedRow][this.selectedCol];
    this.cb?.onSelectionChanged(currentCell, this.isCellReachable(currentCell.row));
  }

  public isCellReachable(row: number): boolean {
    // Lv 1 drone reaches rows 2..7 (48 tiles including 38 unbiased interior tiles)
    // Lv 2+ drone reaches all rows 0..7 (64 tiles)
    if (this.upgrades.droneRangeLevel >= 2) return true;
    return row >= 2;
  }

  public getSelectedCell(): GridCell | null {
    if (!this.reserve) return null;
    return this.reserve.cells[this.selectedRow]?.[this.selectedCol] ?? null;
  }

  public moveSelectionBy(dc: number, dr: number): void {
    const nc = Phaser.Math.Clamp(this.selectedCol + dc, 0, GRID_SIZE - 1);
    const nr = Phaser.Math.Clamp(this.selectedRow + dr, 0, GRID_SIZE - 1);
    if (nc === this.selectedCol && nr === this.selectedRow) return;
    this.moveSelectionTo(nc, nr, true);
  }

  public moveSelectionTo(col: number, row: number, playSfx: boolean): void {
    if (!this.reserve) return;
    this.selectedCol = col;
    this.selectedRow = row;
    const pos = this.cellToPixel(col, row);
    this.droneTargetX = pos.x;
    this.droneTargetY = pos.y;
    if (playSfx) {
      this.audio?.playDroneMove();
    }
    this.drawCursor();
    const cell = this.reserve.cells[row][col];
    this.cb?.onSelectionChanged(cell, this.isCellReachable(row));
  }

  public pickRandomUnbiasedCell(autoDrop: boolean): GridCell | null {
    if (!this.reserve || this.isScanning) return null;
    const candidates: GridCell[] = [];
    for (let r = 0; r < GRID_SIZE; r++) {
      if (!this.isCellReachable(r)) continue;
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = this.reserve.cells[r][c];
        if (!cell.sampled && !cell.isBiasTrap) {
          candidates.push(cell);
        }
      }
    }
    if (candidates.length === 0) return null;
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    this.moveSelectionTo(chosen.col, chosen.row, true);
    if (autoDrop) {
      this.dropQuadratAtSelection();
    }
    return chosen;
  }

  public dropQuadratAtSelection(): boolean {
    if (!this.reserve || !this.isSamplingActive || this.isScanning) return false;
    const cell = this.reserve.cells[this.selectedRow][this.selectedCol];
    if (cell.sampled) return false;
    if (!this.isCellReachable(cell.row)) {
      this.audio?.playBiasAlert();
      this.cb?.onOutOfRangeAttempt(cell);
      return false;
    }

    this.isScanning = true;
    const pos = this.cellToPixel(cell.col, cell.row);
    this.droneTargetX = pos.x;
    this.droneTargetY = pos.y;

    this.audio?.playQuadratScan();

    const scanDuration = this.upgrades.wideScan ? 240 : 380;
    const half = this.tileSize * 0.44;
    const color = cell.isBiasTrap ? 0xfbbf24 : 0x34d399;

    // Animated scan ring / laser sweep
    const scanObj = { progress: 0 };
    this.tweens.add({
      targets: scanObj,
      progress: 1,
      duration: scanDuration,
      ease: 'Sine.easeOut',
      onUpdate: () => {
        this.scanBeamGfx.clear();
        const p = scanObj.progress;
        this.scanBeamGfx.lineStyle(3, color, 1 - p * 0.4);
        this.scanBeamGfx.strokeRoundedRect(
          pos.x - half * (0.4 + 0.6 * p),
          pos.y - half * (0.4 + 0.6 * p),
          half * 2 * (0.4 + 0.6 * p),
          half * 2 * (0.4 + 0.6 * p),
          6,
        );
        const sweepY = pos.y - half + p * half * 2;
        this.scanBeamGfx.lineStyle(2, 0xffffff, 0.75);
        this.scanBeamGfx.lineBetween(pos.x - half, sweepY, pos.x + half, sweepY);
      },
      onComplete: () => {
        this.scanBeamGfx.clear();
        this.completeCellSample(cell);
      },
    });

    return true;
  }

  private completeCellSample(cell: GridCell): void {
    cell.sampled = true;
    this.isScanning = false;

    const vis = this.cellVisuals[cell.row]?.[cell.col];
    const pos = this.cellToPixel(cell.col, cell.row);

    if (vis) {
      vis.quadratFrame.clear();
      const color = cell.isBiasTrap ? 0xfbbf24 : 0x34d399;
      const half = this.tileSize * 0.45;
      vis.quadratFrame.fillStyle(color, cell.isBiasTrap ? 0.24 : 0.16);
      vis.quadratFrame.fillRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
      vis.quadratFrame.lineStyle(2.5, color, 0.95);
      vis.quadratFrame.strokeRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);

      // Reveal frog icon + count badge
      const frogScale = (this.tileSize * 0.48) / 256;
      vis.frogIcon = this.add
        .image(pos.x - this.tileSize * 0.14, pos.y + this.tileSize * 0.04, 'frog')
        .setScale(frogScale * 0.2)
        .setDepth(11);
      this.mapContainer.add(vis.frogIcon);

      this.tweens.add({
        targets: vis.frogIcon,
        scale: frogScale,
        duration: 240,
        ease: 'Back.easeOut',
      });

      vis.countBadge = this.add
        .text(pos.x + this.tileSize * 0.16, pos.y - this.tileSize * 0.04, `${cell.frogCount}`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: `${Math.max(15, Math.round(this.tileSize * 0.34))}px`,
          color: cell.isBiasTrap ? '#fef08a' : '#ecfdf5',
          stroke: '#041f1c',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(12);
      this.mapContainer.add(vis.countBadge);
    }

    if (cell.isBiasTrap) {
      this.audio?.playBiasAlert();
      this.spawnFloatingText(pos.x, pos.y - 10, `BIAS TRAP! ${cell.frogCount} frogs`, '#fde68a');
    } else {
      this.audio?.playFrogCount();
      this.spawnFloatingText(pos.x, pos.y - 10, `+${cell.frogCount} frogs`, '#6ee7b7');
    }

    this.cb?.onCellSampled(cell);
  }

  private spawnFloatingText(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color,
        stroke: '#04191b',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.floatingGroup.add(txt);

    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 1050,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private rebuildGridDisplay(): void {
    this.mapContainer.removeAll(true);
    this.cellVisuals = [];
    this.axisLabels = [];

    if (!this.reserve) return;

    for (let r = 0; r < GRID_SIZE; r++) {
      const rowVis: CellVisual[] = [];
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = this.reserve.cells[r][c];
        const baseColor = cell.isBiasTrap
          ? 0x3b2f1d
          : (r + c) % 2 === 0
            ? 0x0f3b40
            : 0x13454a;

        const bgRect = this.add.rectangle(0, 0, 50, 50, baseColor, cell.isBiasTrap ? 0.56 : 0.42);
        bgRect.setStrokeStyle(1, 0x5eead4, 0.22);
        this.mapContainer.add(bgRect);

        let propSprite: Phaser.GameObjects.Image | undefined;
        if (cell.terrain === 'lilypad') {
          propSprite = this.add.image(0, 0, 'lilypad_tile').setAlpha(0.92);
          propSprite.setAngle(((r * 37 + c * 73) % 4) * 90);
          this.mapContainer.add(propSprite);
        } else if (cell.terrain === 'cattail') {
          propSprite = this.add.image(0, 0, 'cattail_tile').setAlpha(0.92);
          this.mapContainer.add(propSprite);
        } else if (cell.terrain === 'shoreline_bias') {
          propSprite = this.add.image(0, 0, 'boardwalk_dock').setAlpha(0.96);
          if (r < GRID_SIZE - 1) {
            propSprite.setAngle(90);
          }
          this.mapContainer.add(propSprite);
        }

        const biasGlow = this.add.rectangle(0, 0, 50, 50, 0xfbbf24, 0);
        biasGlow.setStrokeStyle(2, 0xfbbf24, 0);
        this.mapContainer.add(biasGlow);

        const lockTint = this.add.rectangle(0, 0, 50, 50, 0x041317, 0);
        this.mapContainer.add(lockTint);

        const quadratFrame = this.add.graphics();
        this.mapContainer.add(quadratFrame);

        rowVis.push({ bgRect, propSprite, quadratFrame, biasGlow, lockTint });
      }
      this.cellVisuals.push(rowVis);
    }

    // Column & row axis labels
    for (let c = 0; c < GRID_SIZE; c++) {
      const lbl = this.add
        .text(0, 0, COL_LABELS[c], {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          color: '#a7f3d0',
          stroke: '#041a1d',
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      this.mapContainer.add(lbl);
      this.axisLabels.push(lbl);
    }
    for (let r = 0; r < GRID_SIZE; r++) {
      const lbl = this.add
        .text(0, 0, `${r + 1}`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          color: '#a7f3d0',
          stroke: '#041a1d',
          strokeThickness: 3,
        })
        .setOrigin(0.5);
      this.mapContainer.add(lbl);
      this.axisLabels.push(lbl);
    }

    this.refreshReachabilityAndBiasVisuals();
  }

  private refreshReachabilityAndBiasVisuals(): void {
    if (!this.reserve) return;
    for (let r = 0; r < GRID_SIZE; r++) {
      const reachable = this.isCellReachable(r);
      for (let c = 0; c < GRID_SIZE; c++) {
        const cell = this.reserve.cells[r][c];
        const vis = this.cellVisuals[r]?.[c];
        if (!vis) continue;

        vis.lockTint.setFillStyle(0x041317, reachable ? 0 : 0.44);

        if (cell.isBiasTrap && this.upgrades.biasDetector) {
          vis.biasGlow.setFillStyle(0xfbbf24, 0.14);
          vis.biasGlow.setStrokeStyle(2, 0xfbbf24, 0.72);
        } else if (cell.isBiasTrap) {
          vis.biasGlow.setFillStyle(0xfbbf24, 0.04);
          vis.biasGlow.setStrokeStyle(1, 0xfbbf24, 0.25);
        } else {
          vis.biasGlow.setFillStyle(0xfbbf24, 0);
          vis.biasGlow.setStrokeStyle(0, 0xfbbf24, 0);
        }
      }
    }
  }

  private handleResize(width: number, height: number): void {
    if (this.waterBg) {
      this.waterBg.setSize(width, height);
    }
    this.layoutGrid();
  }

  private layoutGrid(): void {
    const { width, height } = this.scale;
    const topSafe = height < 520 ? 58 : 78;
    const bottomSafe = height < 520 ? 64 : 84;
    const sideSafe = 34;

    const availW = Math.max(220, width - sideSafe * 2);
    const availH = Math.max(220, height - topSafe - bottomSafe);
    this.tileSize = Math.floor(Math.min(availW, availH) / GRID_SIZE);

    const gridPx = this.tileSize * GRID_SIZE;
    this.gridOriginX = Math.floor((width - gridPx) / 2);
    this.gridOriginY = Math.floor(topSafe + (availH - gridPx) / 2);

    // Outer cartographic frame
    this.gridFrameGfx.clear();
    this.gridFrameGfx.fillStyle(0x061b1f, 0.62);
    this.gridFrameGfx.fillRoundedRect(
      this.gridOriginX - 24,
      this.gridOriginY - 22,
      gridPx + 48,
      gridPx + 40,
      14,
    );
    this.gridFrameGfx.lineStyle(2, this.reserve?.id === 'B' ? 0x38bdf8 : 0x34d399, 0.55);
    this.gridFrameGfx.strokeRoundedRect(
      this.gridOriginX - 24,
      this.gridOriginY - 22,
      gridPx + 48,
      gridPx + 40,
      14,
    );

    // Range boundary indicator when Lv 1 (rows 0-1 locked)
    this.rangeRingGfx.clear();
    if (this.reserve && this.upgrades.droneRangeLevel < 2) {
      const dividerY = this.gridOriginY + this.tileSize * 2;
      this.rangeRingGfx.lineStyle(2, 0xfbbf24, 0.72);
      this.rangeRingGfx.lineBetween(this.gridOriginX, dividerY, this.gridOriginX + gridPx, dividerY);
    }

    if (this.reserve && this.cellVisuals.length === GRID_SIZE) {
      for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
          const vis = this.cellVisuals[r][c];
          const cell = this.reserve.cells[r][c];
          const pos = this.cellToPixel(c, r);

          vis.bgRect.setPosition(pos.x, pos.y).setSize(this.tileSize - 2, this.tileSize - 2);
          vis.biasGlow.setPosition(pos.x, pos.y).setSize(this.tileSize - 4, this.tileSize - 4);
          vis.lockTint.setPosition(pos.x, pos.y).setSize(this.tileSize - 2, this.tileSize - 2);

          if (vis.propSprite) {
            const propRatio = cell.terrain === 'shoreline_bias' ? 0.88 : 0.72;
            vis.propSprite.setPosition(pos.x, pos.y).setScale((this.tileSize * propRatio) / 256);
          }

          if (cell.sampled) {
            vis.quadratFrame.clear();
            const color = cell.isBiasTrap ? 0xfbbf24 : 0x34d399;
            const half = this.tileSize * 0.45;
            vis.quadratFrame.fillStyle(color, cell.isBiasTrap ? 0.24 : 0.16);
            vis.quadratFrame.fillRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
            vis.quadratFrame.lineStyle(2.5, color, 0.95);
            vis.quadratFrame.strokeRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
          }

          if (vis.frogIcon) {
            vis.frogIcon
              .setPosition(pos.x - this.tileSize * 0.14, pos.y + this.tileSize * 0.04)
              .setScale((this.tileSize * 0.48) / 256);
          }
          if (vis.countBadge) {
            vis.countBadge
              .setPosition(pos.x + this.tileSize * 0.16, pos.y - this.tileSize * 0.04)
              .setFontSize(Math.max(15, Math.round(this.tileSize * 0.34)));
          }
        }
      }

      // Position axis labels
      for (let c = 0; c < GRID_SIZE; c++) {
        const lbl = this.axisLabels[c];
        if (lbl) {
          lbl.setPosition(this.gridOriginX + (c + 0.5) * this.tileSize, this.gridOriginY - 11);
        }
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        const lbl = this.axisLabels[GRID_SIZE + r];
        if (lbl) {
          lbl.setPosition(this.gridOriginX - 13, this.gridOriginY + (r + 0.5) * this.tileSize);
        }
      }
    }

    const droneScale = Math.max(0.16, (this.tileSize * 0.86) / 256);
    this.droneSprite.setScale(droneScale);
    this.droneShadow.setDisplaySize(this.tileSize * 0.72, this.tileSize * 0.38);

    const target = this.cellToPixel(this.selectedCol, this.selectedRow);
    this.droneTargetX = target.x;
    this.droneTargetY = target.y;
    if (!this.isTitleMode) {
      this.droneX = target.x;
      this.droneY = target.y;
    }

    this.drawCursor();
  }

  private drawCursor(): void {
    this.cursorGfx.clear();
    if (!this.isSamplingActive || !this.reserve) return;
    const pos = this.cellToPixel(this.selectedCol, this.selectedRow);
    const cell = this.reserve.cells[this.selectedRow][this.selectedCol];
    const half = this.tileSize * 0.48;
    const color = !this.isCellReachable(cell.row)
      ? 0xfb7185
      : cell.isBiasTrap && this.upgrades.biasDetector
        ? 0xfbbf24
        : 0x6ee7b7;

    this.cursorGfx.lineStyle(3, color, 0.95);
    this.cursorGfx.strokeRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 7);
  }

  private cellToPixel(col: number, row: number): { x: number; y: number } {
    return {
      x: this.gridOriginX + (col + 0.5) * this.tileSize,
      y: this.gridOriginY + (row + 0.5) * this.tileSize,
    };
  }

  private pixelToCell(x: number, y: number): GridCell | null {
    if (!this.reserve) return null;
    const col = Math.floor((x - this.gridOriginX) / this.tileSize);
    const row = Math.floor((y - this.gridOriginY) / this.tileSize);
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;
    return this.reserve.cells[row][col];
  }

  public stepSim(dtSec: number): void {
    this.elapsed += dtSec;

    // Gentle marsh water drift
    if (this.waterBg) {
      this.waterBg.tilePositionX += dtSec * 5;
      this.waterBg.tilePositionY += dtSec * 3;
    }

    // Autonomous patrol on title screen so the live world feels vibrant
    if (this.isTitleMode && this.reserve) {
      this.patrolTimer += dtSec;
      if (this.patrolTimer > 2.1) {
        this.patrolTimer = 0;
        const c = Phaser.Math.Between(1, GRID_SIZE - 2);
        const r = Phaser.Math.Between(2, GRID_SIZE - 2);
        const pos = this.cellToPixel(c, r);
        this.droneTargetX = pos.x;
        this.droneTargetY = pos.y;
      }
    }

    // Smooth drone interpolation
    const speed = this.upgrades.droneRangeLevel >= 3 ? 13 : 8.5;
    const lerp = Math.min(1, dtSec * speed);
    this.droneX += (this.droneTargetX - this.droneX) * lerp;
    this.droneY += (this.droneTargetY - this.droneY) * lerp;

    const bob = Math.sin(this.elapsed * 4.5) * 3.5;
    this.droneSprite.setPosition(this.droneX, this.droneY + bob);
    this.droneSprite.setRotation(Math.sin(this.elapsed * 2.2) * 0.04);
    this.droneShadow.setPosition(this.droneX + 4, this.droneY + this.tileSize * 0.24);

    // Ambient wetland fireflies
    const { width, height } = this.scale;
    for (const f of this.fireflies) {
      f.dot.x += f.speedX * dtSec;
      f.dot.y += f.speedY * dtSec;
      f.dot.alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.4 + f.phase));
      if (f.dot.x < 0) f.dot.x = width;
      if (f.dot.x > width) f.dot.x = 0;
      if (f.dot.y < 0) f.dot.y = height;
      if (f.dot.y > height) f.dot.y = 0;
    }
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.stepSim(dtSec);
  }
}
