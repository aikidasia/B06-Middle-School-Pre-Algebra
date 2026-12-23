import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  TERM_META,
  computeTargetTerms,
  countRemainingMerges,
  formatExpression,
  formatTerm,
  getUnlikeReason,
  isFullySimplified,
} from '../algebra';
import { factoryAudio } from '../audio';
import {
  COMPACTOR_ZONE,
  TRACKS,
  VIRTUAL_H,
  VIRTUAL_W,
  createInitialGates,
  findNearestTrackPoint,
  isInCompactorZone,
  sampleTrack,
} from '../conveyor';
import { SHIFTS, generateEndlessShift } from '../levels';
import type {
  DiverterGateState,
  GameStateSnapshot,
  SaveData,
  ScreenState,
  ShiftConfig,
  TermSpec,
  TermType,
  TrackId,
} from '../types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  highestShift: 1,
};

const SPRITE_SCALES: Record<TermType, number> = {
  x2: 0.36,
  x: 0.37,
  y: 0.31,
  const: 0.27,
};

interface TileEntity {
  id: number;
  type: TermType;
  coeff: number;
  track: TrackId;
  dist: number;
  x: number;
  y: number;
  dragging: boolean;
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Graphics;
  glow: Phaser.GameObjects.Graphics;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

interface GateVisual {
  state: DiverterGateState;
  container: Phaser.GameObjects.Container;
  hub: Phaser.GameObjects.Image;
  arrowGfx: Phaser.GameObjects.Graphics;
  badge: Phaser.GameObjects.Text;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export class FactoryScene extends Phaser.Scene {
  // Layout
  private bg!: Phaser.GameObjects.Image;
  private stage!: Phaser.GameObjects.Container;
  private stageScale = 1;
  private stageX = 0;
  private stageY = 0;

  // World layers inside stage
  private trackGfx!: Phaser.GameObjects.Graphics;
  private beltTreadGfx!: Phaser.GameObjects.Graphics;
  private compactorGfx!: Phaser.GameObjects.Graphics;
  private compactorLabel!: Phaser.GameObjects.Text;
  private gateLayer!: Phaser.GameObjects.Container;
  private tileLayer!: Phaser.GameObjects.Container;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private floatingLayer!: Phaser.GameObjects.Container;
  private hudLayer!: Phaser.GameObjects.Container;
  private overlayLayer!: Phaser.GameObjects.Container;

  // HUD elements
  private shiftBadgeText!: Phaser.GameObjects.Text;
  private shiftSubText!: Phaser.GameObjects.Text;
  private sourceExprText!: Phaser.GameObjects.Text;
  private floorExprText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private muteBtnText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;

  // Jam banner elements
  private jamBanner!: Phaser.GameObjects.Container;
  private jamReasonText!: Phaser.GameObjects.Text;
  private jamBarFill!: Phaser.GameObjects.Graphics;

  // Magnetic preview pill
  private previewPill!: Phaser.GameObjects.Container;
  private previewBg!: Phaser.GameObjects.Graphics;
  private previewText!: Phaser.GameObjects.Text;

  // Runtime state
  private screen: ScreenState = 'title';
  private paused = false;
  private currentShiftIndex = 0;
  private activeShift: ShiftConfig = SHIFTS[0];
  private score = 0;
  private shiftScore = 0;
  private highScore = 0;
  private highestShift = 1;
  private streak = 0;
  private jams = 0;
  private jamTimer = 0;
  private jamDuration = 1.8;
  private beltOffset = 0;
  private compactorPulse = 0;
  private nextTileId = 1;
  private shiftClearPending = false;

  private tiles: TileEntity[] = [];
  private gates: GateVisual[] = [];
  private particles: Particle[] = [];
  private draggedTile: TileEntity | null = null;
  private dragOffsetX = 0;
  private dragOffsetY = 0;
  private hoverTargetTile: TileEntity | null = null;
  private hoverIsMatch = false;
  private pointerStageX = VIRTUAL_W * 0.5;
  private pointerStageY = VIRTUAL_H * 0.5;

  private unsubscribeAutoSave: (() => void) | null = null;
  private resizeHandler: ((gameSize: Phaser.Structs.Size) => void) | null = null;

  constructor() {
    super('FactoryScene');
  }

  preload(): void {
    this.load.image('factory_floor', 'assets/backgrounds/factory_floor.png');
    this.load.image('tile_x2', 'assets/sprites/tile_x2.png');
    this.load.image('tile_x', 'assets/sprites/tile_x.png');
    this.load.image('tile_y', 'assets/sprites/tile_y.png');
    this.load.image('tile_const', 'assets/sprites/tile_const.png');
    this.load.image('diverter_gate', 'assets/sprites/diverter_gate.png');
  }

  create(): void {
    // Reset singleton scene state cleanly
    this.screen = 'title';
    this.paused = false;
    this.currentShiftIndex = 0;
    this.activeShift = SHIFTS[0];
    this.score = 0;
    this.shiftScore = 0;
    this.streak = 0;
    this.jams = 0;
    this.jamTimer = 0;
    this.beltOffset = 0;
    this.nextTileId = 1;
    this.shiftClearPending = false;
    this.tiles = [];
    this.gates = [];
    this.particles = [];
    this.draggedTile = null;
    this.hoverTargetTile = null;

    // Preload audio buffers
    void factoryAudio.preload();

    // Hydrate saved records
    void this.hydrateSave();

    // Full-bleed factory floor background
    this.bg = this.add.image(0, 0, 'factory_floor').setOrigin(0.5);

    // Virtual 1280x720 stage container
    this.stage = this.add.container(0, 0);

    this.trackGfx = this.add.graphics();
    this.beltTreadGfx = this.add.graphics();
    this.compactorGfx = this.add.graphics();
    this.compactorLabel = this.add
      .text(COMPACTOR_ZONE.x, COMPACTOR_ZONE.y - COMPACTOR_ZONE.h * 0.5 - 12, 'MAGNETIC COMPACTOR  (+50 BONUS)', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#6bf7c8',
        backgroundColor: '#0e1821e6',
        padding: { x: 8, y: 2 },
        letterSpacing: 1,
      })
      .setOrigin(0.5);

    this.gateLayer = this.add.container(0, 0);
    this.tileLayer = this.add.container(0, 0);
    this.fxGfx = this.add.graphics();
    this.floatingLayer = this.add.container(0, 0);
    this.hudLayer = this.add.container(0, 0);
    this.overlayLayer = this.add.container(0, 0);

    this.stage.add([
      this.trackGfx,
      this.beltTreadGfx,
      this.compactorGfx,
      this.compactorLabel,
      this.gateLayer,
      this.tileLayer,
      this.fxGfx,
      this.floatingLayer,
      this.hudLayer,
      this.overlayLayer,
    ]);

    this.drawStaticTracks();
    this.drawCompactorPad(false, false);
    this.buildHud();
    this.buildJamBanner();
    this.buildPreviewPill();
    this.bindInputEvents();

    // Demo tiles gliding on the live factory floor behind the title screen
    this.setupDemoFloor();
    this.showTitleOverlay();

    // Initial layout & resize listener
    this.applyLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Register window.game deterministic test handle
    this.registerWindowHandle();

    // Clean up listeners on shutdown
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

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<SaveData>('term_fusion_save', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.highScore = Number.isFinite(raw.highScore) ? raw.highScore : 0;
        this.highestShift = Number.isFinite(raw.highestShift) ? Math.max(1, raw.highestShift) : 1;
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          term_fusion_save: {
            schemaVersion: 1,
            highScore: Math.max(this.highScore, this.score),
            highestShift: Math.max(this.highestShift, this.currentShiftIndex + 1),
          },
        }),
        { intervalMs: 12000 }
      );
    } catch {
      // Fallback to in-memory defaults
    }
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    this.highestShift = Math.max(this.highestShift, this.currentShiftIndex + 1);
    void saveState<SaveData>('term_fusion_save', {
      schemaVersion: 1,
      highScore: this.highScore,
      highestShift: this.highestShift,
    });
  }

  private applyLayout(width: number, height: number): void {
    if (!this.bg || !this.stage) return;
    const safeW = Math.max(320, width);
    const safeH = Math.max(240, height);

    // Cover full viewport with factory_floor (2048x1024)
    const bgScale = Math.max(safeW / 2048, safeH / 1024);
    this.bg.setPosition(safeW * 0.5, safeH * 0.5).setScale(bgScale);

    // Fit 1280x720 virtual stage cleanly inside viewport
    this.stageScale = Math.min(safeW / VIRTUAL_W, safeH / VIRTUAL_H);
    this.stageX = (safeW - VIRTUAL_W * this.stageScale) * 0.5;
    this.stageY = (safeH - VIRTUAL_H * this.stageScale) * 0.5;
    this.stage.setPosition(this.stageX, this.stageY).setScale(this.stageScale);
  }

  private toStagePoint(screenX: number, screenY: number): { x: number; y: number } {
    return {
      x: (screenX - this.stageX) / this.stageScale,
      y: (screenY - this.stageY) / this.stageScale,
    };
  }

  private drawStaticTracks(): void {
    const g = this.trackGfx;
    g.clear();

    const drawPath = (pts: Array<{ x: number; y: number }>, width: number, color: number, alpha = 1) => {
      g.lineStyle(width, color, alpha);
      g.beginPath();
      g.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) {
        g.lineTo(pts[i].x, pts[i].y);
      }
      g.strokePath();
    };

    const allSegments = Object.values(TRACKS);

    // Outer metallic rail housing
    for (const seg of allSegments) {
      drawPath(seg.points, 66, 0x10161e, 0.95);
    }
    for (const seg of allSegments) {
      drawPath(seg.points, 60, 0x4b5c6e, 0.95);
    }
    // Inner dark conveyor belt surface
    for (const seg of allSegments) {
      drawPath(seg.points, 48, 0x1b242f, 1);
    }
    // Subtle center guide rail line
    for (const seg of allSegments) {
      drawPath(seg.points, 2, 0x2d3f52, 0.9);
    }

    // Intake chute marker on far left
    g.fillStyle(0x283645, 1);
    g.lineStyle(3, 0x6b8299, 1);
    g.fillRoundedRect(64, 344, 52, 76, 8);
    g.strokeRoundedRect(64, 344, 52, 76, 8);
    g.fillStyle(0x00e5d4, 0.85);
    g.fillTriangle(82, 366, 102, 382, 82, 398);
  }

  private drawBeltTreads(): void {
    const g = this.beltTreadGfx;
    g.clear();

    const jammed = this.jamTimer > 0;
    const chevronColor = jammed ? 0xff4b66 : 0x3b5369;
    const spacing = 34;

    for (const seg of Object.values(TRACKS)) {
      const offset = ((this.beltOffset % spacing) + spacing) % spacing;
      for (let d = offset; d < seg.totalLength - 8; d += spacing) {
        const pt = sampleTrack(seg.id, d);
        const cos = Math.cos(pt.angle);
        const sin = Math.sin(pt.angle);
        const nx = -sin;
        const ny = cos;

        // Chevron pointing along conveyor direction
        const tipX = pt.x + cos * 6;
        const tipY = pt.y + sin * 6;
        const leftX = pt.x - cos * 4 + nx * 13;
        const leftY = pt.y - sin * 4 + ny * 13;
        const rightX = pt.x - cos * 4 - nx * 13;
        const rightY = pt.y - sin * 4 - ny * 13;

        g.lineStyle(2.5, chevronColor, jammed ? 0.55 : 0.72);
        g.beginPath();
        g.moveTo(leftX, leftY);
        g.lineTo(tipX, tipY);
        g.lineTo(rightX, rightY);
        g.strokePath();
      }
    }
  }

  private drawCompactorPad(highlightGreen: boolean, highlightRed: boolean): void {
    const g = this.compactorGfx;
    g.clear();

    const { x, y, w, h } = COMPACTOR_ZONE;
    const left = x - w * 0.5;
    const top = y - h * 0.5;

    const borderColor = highlightRed ? 0xff3b5c : highlightGreen ? 0x38ef7d : 0x22c8a8;
    const fillColor = highlightRed ? 0x3d121d : highlightGreen ? 0x103b2c : 0x11272e;
    const pulseAlpha = highlightRed || highlightGreen ? 0.45 : 0.16 + Math.sin(this.compactorPulse * 3) * 0.06;

    g.fillStyle(fillColor, 0.78);
    g.fillRoundedRect(left, top, w, h, 14);

    // Inner magnetic induction rings
    g.lineStyle(2, borderColor, pulseAlpha);
    g.strokeRoundedRect(left + 8, top + 8, w - 16, h - 16, 10);

    // Outer frame
    g.lineStyle(3, borderColor, highlightRed || highlightGreen ? 0.95 : 0.65);
    g.strokeRoundedRect(left, top, w, h, 14);

    // Corner magnetic coil brackets
    const cornerLen = 18;
    g.lineStyle(4, borderColor, 0.95);
    // Top-left
    g.beginPath();
    g.moveTo(left, top + cornerLen);
    g.lineTo(left, top);
    g.lineTo(left + cornerLen, top);
    // Top-right
    g.moveTo(left + w - cornerLen, top);
    g.lineTo(left + w, top);
    g.lineTo(left + w, top + cornerLen);
    // Bottom-left
    g.moveTo(left, top + h - cornerLen);
    g.lineTo(left, top + h);
    g.lineTo(left + cornerLen, top + h);
    // Bottom-right
    g.moveTo(left + w - cornerLen, top + h);
    g.lineTo(left + w, top + h);
    g.lineTo(left + w, top + h - cornerLen);
    g.strokePath();
  }

  private buildHud(): void {
    this.hudLayer.removeAll(true);

    // Top industrial header plate (y: 0..108)
    const topBar = this.add.graphics();
    topBar.fillStyle(0x0f161f, 0.94);
    topBar.fillRect(0, 0, VIRTUAL_W, 108);
    topBar.lineStyle(2, 0x354a60, 1);
    topBar.lineBetween(0, 108, VIRTUAL_W, 108);

    // Center expression display recessed plate
    topBar.fillStyle(0x162230, 1);
    topBar.lineStyle(2, 0x2d4863, 1);
    topBar.fillRoundedRect(306, 12, 626, 84, 10);
    topBar.strokeRoundedRect(306, 12, 626, 84, 10);

    this.hudLayer.add(topBar);

    // Left: Shift title & subtitle
    this.shiftBadgeText = this.add.text(26, 18, 'SHIFT 1 / 6', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '24px',
      fontStyle: 'bold',
      color: '#00e5d4',
    });
    this.shiftSubText = this.add.text(26, 52, 'Basic Sorting', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '15px',
      color: '#b8cbe0',
      wordWrap: { width: 266 },
    });

    // Center: Source expression & live floor progress
    this.sourceExprText = this.add
      .text(619, 34, 'SIMPLIFY:  2x + 3 + 4x + 1', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);

    this.floorExprText = this.add
      .text(619, 72, 'FLOOR: 2x + 3 + 4x + 1   •   MERGES LEFT: 2', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#7de8b8',
      })
      .setOrigin(0.5);

    // Right: Score & Streak
    this.scoreText = this.add
      .text(1118, 28, 'SCORE: 0', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffb32c',
      })
      .setOrigin(1, 0.5);

    this.streakText = this.add
      .text(1118, 66, 'STREAK: ×0', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#9ec4e6',
      })
      .setOrigin(1, 0.5);

    // Reset Shift button (48x48)
    const resetBtn = this.createIconButton(1162, 54, '↺', 'Reset Shift', () => {
      if (this.screen === 'playing') {
        factoryAudio.play('ui');
        this.startShift(this.currentShiftIndex);
      }
    });

    // Mute Toggle button (48x48)
    const muteBtn = this.createIconButton(1222, 54, factoryAudio.isMuted() ? 'OFF' : 'SFX', 'Toggle Audio', () => {
      const muted = factoryAudio.toggleMute();
      this.muteBtnText.setText(muted ? 'OFF' : 'SFX');
      this.muteBtnText.setColor(muted ? '#ff6b81' : '#5affad');
      if (!muted) factoryAudio.play('ui');
    });
    this.muteBtnText = muteBtn.getAt(1) as Phaser.GameObjects.Text;
    this.muteBtnText.setFontSize('14px');
    this.muteBtnText.setColor(factoryAudio.isMuted() ? '#ff6b81' : '#5affad');

    // Bottom Legend & Controls bar (y: 644..720)
    const botBar = this.add.graphics();
    botBar.fillStyle(0x0f161f, 0.94);
    botBar.fillRect(0, 646, VIRTUAL_W, 74);
    botBar.lineStyle(2, 0x354a60, 1);
    botBar.lineBetween(0, 646, VIRTUAL_W, 646);
    this.hudLayer.add(botBar);

    // 4-tile visual legend on bottom left
    const legendItems: Array<{ type: TermType; x: number; textOffset: number; label: string }> = [
      { type: 'x2', x: 46, textOffset: 26, label: 'x² Plate' },
      { type: 'x', x: 186, textOffset: 40, label: 'x Rod' },
      { type: 'y', x: 320, textOffset: 26, label: 'y Hex' },
      { type: 'const', x: 444, textOffset: 24, label: 'Unit Cube' },
    ];
    for (const item of legendItems) {
      const meta = TERM_META[item.type];
      const icon = this.add
        .image(item.x, 683, meta.textureKey)
        .setScale(SPRITE_SCALES[item.type] * 0.42);
      const txt = this.add
        .text(item.x + item.textOffset, 683, item.label, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: meta.accentCss,
        })
        .setOrigin(0, 0.5);
      this.hudLayer.add([icon, txt]);
    }

    // Dynamic hint / control prompt on bottom right
    const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const defaultHint = isCoarse
      ? 'Drag matching tiles to fuse • Tap gates G1–G3 to switch tracks'
      : 'Drag matching tiles to fuse • Click gates G1–G3 to switch tracks';
    this.hintText = this.add
      .text(1254, 683, defaultHint, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        color: '#c7d9ec',
      })
      .setOrigin(1, 0.5);

    this.hudLayer.add([
      this.shiftBadgeText,
      this.shiftSubText,
      this.sourceExprText,
      this.floorExprText,
      this.scoreText,
      this.streakText,
      resetBtn,
      muteBtn,
      this.hintText,
    ]);
  }

  private createIconButton(
    x: number,
    y: number,
    iconText: string,
    _ariaLabel: string,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const bg = this.add.graphics();
    const drawBg = (hover: boolean) => {
      bg.clear();
      bg.fillStyle(hover ? 0x2a3f56 : 0x1b2938, 1);
      bg.lineStyle(2, hover ? 0x00e5d4 : 0x4b6580, 1);
      bg.fillRoundedRect(-24, -24, 48, 48, 8);
      bg.strokeRoundedRect(-24, -24, 48, 48, 8);
    };
    drawBg(false);
    const txt = this.add
      .text(0, 0, iconText, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#e8f4ff',
      })
      .setOrigin(0.5);

    c.add([bg, txt]);
    c.setSize(48, 48);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => drawBg(true));
    c.on('pointerout', () => drawBg(false));
    c.on('pointerdown', () => {
      factoryAudio.unlockAndStartBgm();
      onClick();
    });
    return c;
  }

  private buildJamBanner(): void {
    this.jamBanner = this.add.container(VIRTUAL_W * 0.5, 142);
    this.jamBanner.setVisible(false);

    const bg = this.add.graphics();
    bg.fillStyle(0x4a0d18, 0.96);
    bg.lineStyle(3, 0xff3b5c, 1);
    bg.fillRoundedRect(-310, -28, 620, 62, 10);
    bg.strokeRoundedRect(-310, -28, 620, 62, 10);

    const title = this.add
      .text(0, -11, '⚠ COMPACTOR JAM — STRUCTURAL MISMATCH!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ff6b81',
      })
      .setOrigin(0.5);

    this.jamReasonText = this.add
      .text(0, 10, 'Unlike shapes cannot fuse!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        color: '#ffd6dd',
      })
      .setOrigin(0.5);

    const barBg = this.add.graphics();
    barBg.fillStyle(0x24070d, 1);
    barBg.fillRoundedRect(-280, 22, 560, 7, 3);

    this.jamBarFill = this.add.graphics();

    this.jamBanner.add([bg, title, this.jamReasonText, barBg, this.jamBarFill]);
    this.hudLayer.add(this.jamBanner);
  }

  private buildPreviewPill(): void {
    this.previewPill = this.add.container(0, 0);
    this.previewPill.setVisible(false);
    this.previewBg = this.add.graphics();
    this.previewText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.previewPill.add([this.previewBg, this.previewText]);
    this.floatingLayer.add(this.previewPill);
  }

  private bindInputEvents(): void {
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const pt = this.toStagePoint(pointer.x, pointer.y);
      this.pointerStageX = pt.x;
      this.pointerStageY = pt.y;

      if (this.draggedTile && this.screen === 'playing' && this.jamTimer <= 0) {
        this.draggedTile.x = Phaser.Math.Clamp(pt.x + this.dragOffsetX, 74, VIRTUAL_W - 74);
        this.draggedTile.y = Phaser.Math.Clamp(pt.y + this.dragOffsetY, 136, 616);
        this.draggedTile.container.setPosition(this.draggedTile.x, this.draggedTile.y);
        this.updateDragHoverTarget();
      }
    });

    this.input.on('pointerup', () => {
      if (this.draggedTile) {
        this.releaseDraggedTile();
      }
    });

    this.input.keyboard?.on('keydown-SPACE', () => {
      if (this.screen === 'title') {
        factoryAudio.unlockAndStartBgm();
        factoryAudio.play('ui');
        this.startShift(0);
      } else if (this.screen === 'shift_clear') {
        factoryAudio.play('ui');
        this.advanceToNextShift();
      }
    });

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.screen === 'title') {
        factoryAudio.unlockAndStartBgm();
        factoryAudio.play('ui');
        this.startShift(0);
      } else if (this.screen === 'shift_clear') {
        factoryAudio.play('ui');
        this.advanceToNextShift();
      }
    });
  }

  private setupDemoFloor(): void {
    this.clearFloorEntities();
    this.buildGates(2);
    const demoTerms: TermSpec[] = [
      { type: 'x2', coeff: 2 },
      { type: 'x', coeff: 3 },
      { type: 'y', coeff: -2 },
      { type: 'const', coeff: 5 },
      { type: 'x', coeff: 4 },
    ];
    this.spawnShiftTiles(demoTerms);
  }

  private clearFloorEntities(): void {
    for (const t of this.tiles) {
      t.container.destroy();
    }
    this.tiles = [];
    this.gateLayer.removeAll(true);
    this.gates = [];
    this.draggedTile = null;
    this.hoverTargetTile = null;
    this.previewPill.setVisible(false);
    this.fxGfx.clear();
  }

  private buildGates(activeCount: number): void {
    this.gateLayer.removeAll(true);
    this.gates = [];
    const gateStates = createInitialGates(activeCount);

    for (const gs of gateStates) {
      const container = this.add.container(gs.x, gs.y);
      const hub = this.add.image(0, 0, 'diverter_gate').setScale(0.26);
      const arrowGfx = this.add.graphics();
      const badge = this.add
        .text(0, 40, gs.enabled ? gs.label : `${gs.label} OFF`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: gs.enabled ? '#ffd84d' : '#6f8194',
          backgroundColor: '#0e151ee0',
          padding: { x: 5, y: 2 },
        })
        .setOrigin(0.5);

      container.add([arrowGfx, hub, badge]);
      this.gateLayer.add(container);

      const gv: GateVisual = { state: gs, container, hub, arrowGfx, badge };
      this.gates.push(gv);

      if (gs.enabled) {
        container.setSize(76, 76);
        container.setInteractive({ useHandCursor: true });
        container.on('pointerdown', () => {
          if (this.screen !== 'playing' || this.jamTimer > 0) return;
          factoryAudio.unlockAndStartBgm();
          this.toggleGate(gs.id);
        });
      } else {
        hub.setAlpha(0.35);
      }
      this.renderGateArrow(gv);
    }
  }

  private renderGateArrow(gv: GateVisual): void {
    const g = gv.arrowGfx;
    g.clear();
    if (!gv.state.enabled) return;

    const { id, flipped } = gv.state;
    let angle = 0;
    if (id === 'gate1') {
      angle = flipped ? 0.65 : -0.65;
    } else if (id === 'gate2') {
      angle = flipped ? 1.05 : 0;
    } else {
      angle = flipped ? -1.05 : 0;
    }

    const color = flipped ? 0x00e5d4 : 0xffd84d;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const startX = cos * 24;
    const startY = sin * 24;
    const tipX = cos * 50;
    const tipY = sin * 50;
    const nx = -sin;
    const ny = cos;

    g.lineStyle(5, color, 0.95);
    g.lineBetween(startX, startY, tipX - cos * 8, tipY - sin * 8);
    g.fillStyle(color, 1);
    g.fillTriangle(
      tipX,
      tipY,
      tipX - cos * 14 + nx * 9,
      tipY - sin * 14 + ny * 9,
      tipX - cos * 14 - nx * 9,
      tipY - sin * 14 - ny * 9
    );
  }

  public toggleGate(gateId: string): boolean {
    const gv = this.gates.find((g) => g.state.id === gateId);
    if (!gv || !gv.state.enabled) return false;
    gv.state.flipped = !gv.state.flipped;
    factoryAudio.play('divert');

    this.tweens.add({
      targets: gv.hub,
      angle: gv.state.flipped ? 45 : 0,
      duration: 160,
      ease: 'Back.easeOut',
    });
    this.renderGateArrow(gv);
    return true;
  }

  private spawnShiftTiles(terms: TermSpec[]): void {
    const placements: Array<{ track: TrackId; dist: number }> = [
      { track: 'upper', dist: 140 },
      { track: 'lower', dist: 140 },
      { track: 'returnUpper', dist: 110 },
      { track: 'returnLower', dist: 110 },
      { track: 'intake', dist: 90 },
      { track: 'returnUpper', dist: 310 },
      { track: 'returnLower', dist: 310 },
      { track: 'center', dist: 140 },
      { track: 'returnUpper', dist: 480 },
      { track: 'returnLower', dist: 480 },
    ];

    terms.forEach((spec, idx) => {
      const slot = placements[idx % placements.length];
      const dist = Math.min(slot.dist + Math.floor(idx / placements.length) * 85, TRACKS[slot.track].totalLength - 20);
      this.createTile(spec.type, spec.coeff, slot.track, dist);
    });
  }

  private createTile(type: TermType, coeff: number, track: TrackId, dist: number): TileEntity {
    const meta = TERM_META[type];
    const pos = sampleTrack(track, dist);

    const container = this.add.container(pos.x, pos.y);
    const shadow = this.add.graphics();
    shadow.fillStyle(0x000000, 0.42);
    shadow.fillRoundedRect(-meta.displayW * 0.46 + 4, -meta.displayH * 0.46 + 6, meta.displayW * 0.92, meta.displayH * 0.92, 12);

    const glow = this.add.graphics();

    const sprite = this.add.image(0, 0, meta.textureKey).setScale(SPRITE_SCALES[type]);
    const labelText = formatTerm(type, coeff);
    const label = this.add
      .text(0, 0, labelText, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: type === 'const' ? '26px' : '28px',
        fontStyle: 'bold',
        color: coeff < 0 ? '#ffe08a' : '#ffffff',
        stroke: '#0a0f14',
        strokeThickness: 5,
      })
      .setOrigin(0.5);

    container.add([shadow, glow, sprite, label]);
    this.tileLayer.add(container);

    const hitW = Math.max(meta.displayW + 14, 72);
    const hitH = Math.max(meta.displayH + 14, 72);
    container.setSize(hitW, hitH);
    container.setInteractive({ useHandCursor: true });

    const entity: TileEntity = {
      id: this.nextTileId++,
      type,
      coeff,
      track,
      dist,
      x: pos.x,
      y: pos.y,
      dragging: false,
      container,
      shadow,
      glow,
      sprite,
      label,
    };

    container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.jamTimer > 0 || this.shiftClearPending) return;
      factoryAudio.unlockAndStartBgm();
      this.startDraggingTile(entity, pointer);
    });

    this.tiles.push(entity);
    return entity;
  }

  private startDraggingTile(tile: TileEntity, pointer: Phaser.Input.Pointer): void {
    if (this.draggedTile) return;
    const pt = this.toStagePoint(pointer.x, pointer.y);
    this.draggedTile = tile;
    tile.dragging = true;
    this.dragOffsetX = tile.x - pt.x;
    this.dragOffsetY = tile.y - pt.y;
    this.tileLayer.bringToTop(tile.container);

    factoryAudio.play('pickup');
    this.tweens.add({
      targets: tile.container,
      scaleX: 1.09,
      scaleY: 1.09,
      duration: 110,
      ease: 'Quad.easeOut',
    });
    this.updateDragHoverTarget();
  }

  private updateDragHoverTarget(): void {
    if (!this.draggedTile) return;

    let closest: TileEntity | null = null;
    let closestDist = 116;

    for (const other of this.tiles) {
      if (other === this.draggedTile) continue;
      const d = Math.hypot(other.x - this.draggedTile.x, other.y - this.draggedTile.y);
      if (d < closestDist) {
        closestDist = d;
        closest = other;
      }
    }

    this.hoverTargetTile = closest;
    this.hoverIsMatch = closest !== null && closest.type === this.draggedTile.type;

    // Update glows on all tiles
    for (const t of this.tiles) {
      t.glow.clear();
      if (t === this.draggedTile || t === this.hoverTargetTile) {
        if (this.hoverTargetTile) {
          this.drawTileGlow(t, this.hoverIsMatch ? 0x38ef7d : 0xff3b5c);
        } else if (t === this.draggedTile) {
          this.drawTileGlow(t, TERM_META[t.type].accentHex, 0.45);
        }
      }
    }

    // Update magnetic preview pill
    if (this.hoverTargetTile) {
      const a = this.draggedTile;
      const b = this.hoverTargetTile;
      let text = '';
      if (this.hoverIsMatch) {
        const sum = a.coeff + b.coeff;
        const resultLabel = sum === 0 ? '0 (CANCEL!)' : formatTerm(a.type, sum);
        text = `${formatTerm(a.type, a.coeff)} + ${formatTerm(b.type, b.coeff)}  →  ${resultLabel}`;
      } else {
        text = `⚠ UNLIKE TERMS — WILL JAM!`;
      }

      this.previewText.setText(text);
      this.previewText.setColor(this.hoverIsMatch ? '#8affbe' : '#ff8a9e');
      const padW = Math.max(150, this.previewText.width + 26);
      this.previewBg.clear();
      this.previewBg.fillStyle(this.hoverIsMatch ? 0x0b2b1d : 0x3b0c16, 0.94);
      this.previewBg.lineStyle(2, this.hoverIsMatch ? 0x38ef7d : 0xff3b5c, 1);
      this.previewBg.fillRoundedRect(-padW * 0.5, -18, padW, 36, 8);
      this.previewBg.strokeRoundedRect(-padW * 0.5, -18, padW, 36, 8);

      const midX = Phaser.Math.Clamp((a.x + b.x) * 0.5, 130, VIRTUAL_W - 130);
      const midY = Phaser.Math.Clamp(Math.min(a.y, b.y) - 66, 136, 580);
      this.previewPill.setPosition(midX, midY).setVisible(true);
    } else {
      this.previewPill.setVisible(false);
    }
  }

  private drawTileGlow(tile: TileEntity, color: number, alpha = 0.85): void {
    const meta = TERM_META[tile.type];
    const g = tile.glow;
    g.clear();
    // Soft outer halo
    g.lineStyle(12, color, alpha * 0.28);
    g.strokeRoundedRect(-meta.displayW * 0.52, -meta.displayH * 0.52, meta.displayW * 1.04, meta.displayH * 1.04, 16);
    // Crisp inner ring
    g.lineStyle(4, color, alpha);
    g.strokeRoundedRect(-meta.displayW * 0.5, -meta.displayH * 0.5, meta.displayW, meta.displayH, 14);
  }

  private releaseDraggedTile(): void {
    const dragged = this.draggedTile;
    if (!dragged) return;
    dragged.dragging = false;
    this.draggedTile = null;
    this.previewPill.setVisible(false);

    // Clear all glows
    for (const t of this.tiles) {
      t.glow.clear();
    }

    const target = this.hoverTargetTile;
    this.hoverTargetTile = null;

    if (target && this.tiles.includes(target)) {
      const dist = Math.hypot(dragged.x - target.x, dragged.y - target.y);
      const threshold = dragged.type === target.type ? 112 : 92;
      if (dist <= threshold) {
        this.executeMergeAttempt(dragged, target);
        return;
      }
    }

    // Snap gently back to nearest conveyor track
    this.snapTileToTrack(dragged);
  }

  private snapTileToTrack(tile: TileEntity): void {
    const nearest = findNearestTrackPoint(tile.x, tile.y);
    tile.track = nearest.track;
    tile.dist = nearest.dist;
    const pt = sampleTrack(tile.track, tile.dist);
    tile.x = pt.x;
    tile.y = pt.y;

    this.tweens.add({
      targets: tile.container,
      x: pt.x,
      y: pt.y,
      scaleX: 1,
      scaleY: 1,
      duration: 160,
      ease: 'Back.easeOut',
    });
  }

  public attemptMergeById(tileIdA: number, tileIdB: number): 'merged' | 'canceled' | 'jammed' | 'invalid' {
    if (this.screen !== 'playing' || this.jamTimer > 0) return 'invalid';
    const a = this.tiles.find((t) => t.id === tileIdA);
    const b = this.tiles.find((t) => t.id === tileIdB);
    if (!a || !b || a === b) return 'invalid';
    return this.executeMergeAttempt(a, b);
  }

  private executeMergeAttempt(a: TileEntity, b: TileEntity): 'merged' | 'canceled' | 'jammed' {
    if (a.type !== b.type) {
      this.triggerCompactorJam(a, b);
      return 'jammed';
    }

    // Valid Like-Term Fusion!
    const sum = a.coeff + b.coeff;
    const inCompactor = isInCompactorZone(b.x, b.y) || isInCompactorZone(a.x, a.y);
    this.streak += 1;
    const basePts = sum === 0 ? 150 : 100;
    const compactorBonus = inCompactor ? 50 : 0;
    const streakBonus = Math.min(100, (this.streak - 1) * 20);
    const earned = basePts + compactorBonus + streakBonus;

    this.score += earned;
    this.shiftScore += earned;

    const fxX = b.x;
    const fxY = b.y;
    const meta = TERM_META[a.type];

    // Destroy tile A
    const idxA = this.tiles.indexOf(a);
    if (idxA !== -1) this.tiles.splice(idxA, 1);
    a.container.destroy();

    if (sum === 0) {
      // Zero cancellation! Destroy tile B as well
      const idxB = this.tiles.indexOf(b);
      if (idxB !== -1) this.tiles.splice(idxB, 1);
      b.container.destroy();

      factoryAudio.play('cancel');
      this.spawnParticles(fxX, fxY, 0x00f5d4, 24);
      this.spawnParticles(fxX, fxY, 0xffffff, 12);
      this.spawnFloatingCallout(fxX, fxY - 12, `0 — CANCELED!  +${earned}`, '#72ffdf');
      this.vibrate(20);
      this.updateHud();
      this.checkShiftComplete();
      return 'canceled';
    }

    // Update tile B with combined coefficient
    b.coeff = sum;
    b.label.setText(formatTerm(b.type, sum));
    b.label.setColor(sum < 0 ? '#ffe08a' : '#ffffff');

    // Satisfying pop tween
    this.tweens.add({
      targets: b.container,
      scaleX: 1.24,
      scaleY: 1.24,
      duration: 120,
      yoyo: true,
      ease: 'Back.easeOut',
    });

    factoryAudio.play('merge', 1 + Math.min(0.25, (this.streak - 1) * 0.04));
    this.spawnParticles(fxX, fxY, 0x38ef7d, 18);
    this.spawnParticles(fxX, fxY, meta.accentHex, 12);

    const callout = inCompactor
      ? `${formatTerm(b.type, sum)}!  +${earned} (COMPACTOR!)`
      : `${formatTerm(b.type, sum)}!  +${earned}`;
    this.spawnFloatingCallout(fxX, fxY - 26, callout, '#7dffb2');
    this.vibrate(15);

    this.updateHud();
    this.checkShiftComplete();
    return 'merged';
  }

  private triggerCompactorJam(a: TileEntity, b: TileEntity): void {
    this.jams += 1;
    this.streak = 0;
    this.jamTimer = this.jamDuration;

    factoryAudio.play('jam');
    this.cameras.main.shake(260, 0.009);
    this.vibrate([35, 30, 35]);

    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    this.spawnParticles(midX, midY, 0xff3b5c, 22);
    this.spawnParticles(midX, midY, 0xffb32c, 10);
    this.spawnFloatingCallout(midX, midY - 24, 'JAMMED! UNLIKE TERMS', '#ff6b81');

    // Flash red tint on both tiles briefly (Phaser 4 FILL tint mode)
    for (const t of [a, b]) {
      t.sprite.setTint(0xff3b5c).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(260, () => {
        if (t.sprite && t.sprite.active) {
          t.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      });
    }

    // Bounce dragged tile safely away
    a.x = Phaser.Math.Clamp(a.x + (a.x < b.x ? -68 : 68), 96, VIRTUAL_W - 96);
    a.y = Phaser.Math.Clamp(a.y + (a.y < b.y ? -44 : 44), 160, 590);
    this.snapTileToTrack(a);

    // Show structural warning banner
    this.jamReasonText.setText(getUnlikeReason(a.type, b.type));
    this.jamBanner.setVisible(true);
    this.updateHud();
  }

  private checkShiftComplete(): void {
    const remaining: TermSpec[] = this.tiles.map((t) => ({ type: t.type, coeff: t.coeff }));
    if (isFullySimplified(remaining) && !this.shiftClearPending) {
      this.shiftClearPending = true;
      factoryAudio.play('clear');
      this.persistProgress();

      this.time.delayedCall(550, () => {
        if (this.screen !== 'playing') return;
        this.shiftClearPending = false;
        if (this.currentShiftIndex >= SHIFTS.length - 1) {
          this.screen = 'victory';
          this.showVictoryOverlay();
        } else {
          this.screen = 'shift_clear';
          this.showShiftClearOverlay();
        }
      });
    }
  }

  private spawnParticles(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const speed = 70 + Math.random() * 190;
      const life = 0.35 + Math.random() * 0.32;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: 3 + Math.random() * 4.5,
        color,
      });
    }
  }

  private spawnFloatingCallout(x: number, y: number, text: string, color: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color,
        stroke: '#090e14',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    this.floatingLayer.add(label);

    this.tweens.add({
      targets: label,
      y: y - 54,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private vibrate(pattern: number | number[]): void {
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Ignore on unsupported browsers
    }
  }

  public startShift(shiftIndex = 0): void {
    this.overlayLayer.removeAll(true);
    this.jamBanner.setVisible(false);
    this.currentShiftIndex = Math.max(0, shiftIndex);
    this.activeShift =
      this.currentShiftIndex < SHIFTS.length
        ? SHIFTS[this.currentShiftIndex]
        : generateEndlessShift(this.currentShiftIndex + 1);

    this.screen = 'playing';
    this.shiftScore = 0;
    this.jams = 0;
    this.jamTimer = 0;
    this.shiftClearPending = false;

    this.clearFloorEntities();
    this.buildGates(this.activeShift.activeGates);
    this.spawnShiftTiles(this.activeShift.terms);
    this.updateHud();
  }

  private advanceToNextShift(): void {
    this.startShift(this.currentShiftIndex + 1);
  }

  private updateHud(): void {
    const shiftLabel =
      this.currentShiftIndex < SHIFTS.length
        ? `SHIFT ${this.activeShift.id} / ${SHIFTS.length}`
        : `OVERTIME SHIFT ${this.activeShift.id}`;
    this.shiftBadgeText.setText(shiftLabel);
    this.shiftSubText.setText(this.activeShift.subtitle);

    const srcExpr = formatExpression(this.activeShift.terms, true);
    this.sourceExprText.setText(`SIMPLIFY:  ${srcExpr}`);

    const currentTerms: TermSpec[] = this.tiles.map((t) => ({ type: t.type, coeff: t.coeff }));
    const curExpr = formatExpression(currentTerms, false);
    const mergesLeft = countRemainingMerges(currentTerms);
    this.floorExprText.setText(
      mergesLeft === 0
        ? `SIMPLIFIED:  ${curExpr}   ✓`
        : `FLOOR: ${curExpr}   •   MERGES LEFT: ${mergesLeft}`
    );
    this.floorExprText.setColor(mergesLeft === 0 ? '#5affad' : '#7de8b8');

    this.scoreText.setText(`SCORE: ${this.score}`);
    this.streakText.setText(`STREAK: ×${this.streak}`);
    this.hintText.setText(this.activeShift.hint);
  }

  private showTitleOverlay(): void {
    this.overlayLayer.removeAll(true);

    // Subtle dark scrim so the live factory conveyors remain visible behind it
    const scrim = this.add.rectangle(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W, VIRTUAL_H, 0x070c12, 0.56);
    scrim.setInteractive(); // Prevent clicks falling through to demo tiles

    const card = this.add.container(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5 + 10);
    const panel = this.add.graphics();
    panel.fillStyle(0x111a24, 0.95);
    panel.lineStyle(3, 0x00e5d4, 0.9);
    panel.fillRoundedRect(-370, -215, 740, 430, 16);
    panel.strokeRoundedRect(-370, -215, 740, 430, 16);

    // Subtle top industrial stripe
    panel.fillStyle(0x00e5d4, 0.14);
    panel.fillRoundedRect(-366, -211, 732, 86, { tl: 13, tr: 13, bl: 0, br: 0 });

    const title = this.add
      .text(0, -166, 'TERM FUSION FACTORY', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '46px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#06151c',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -118, 'GRADE 6 MATH  •  COMBINING LIKE TERMS & EQUIVALENT EXPRESSIONS', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#00e5d4',
        letterSpacing: 1,
      })
      .setOrigin(0.5);

    // 4-tile quick visual legend inside card
    const types: Array<{ type: TermType; x: number; sample: string; desc: string }> = [
      { type: 'x2', x: -246, sample: '2x²', desc: 'x² Plate' },
      { type: 'x', x: -82, sample: '3x', desc: 'x Rod' },
      { type: 'y', x: 82, sample: '4y', desc: 'y Hex' },
      { type: 'const', x: 246, sample: '5', desc: 'Unit Cube' },
    ];
    const legendNodes: Phaser.GameObjects.GameObject[] = [];
    for (const item of types) {
      const meta = TERM_META[item.type];
      const box = this.add.graphics();
      box.fillStyle(0x182534, 0.95);
      box.lineStyle(2, meta.accentHex, 0.65);
      box.fillRoundedRect(item.x - 72, -84, 144, 114, 10);
      box.strokeRoundedRect(item.x - 72, -84, 144, 114, 10);

      const spr = this.add
        .image(item.x, -42, meta.textureKey)
        .setScale(SPRITE_SCALES[item.type] * 0.62);
      const val = this.add
        .text(item.x, -42, item.sample, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#ffffff',
          stroke: '#0a0f14',
          strokeThickness: 4,
        })
        .setOrigin(0.5);
      const lbl = this.add
        .text(item.x, 12, item.desc, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: meta.accentCss,
        })
        .setOrigin(0.5);
      legendNodes.push(box, spr, val, lbl);
    }

    const rules = this.add
      .text(
        0,
        66,
        'Drag matching tile shapes together to add their coefficients.\nFlip diverter gates to route tracks — fusing unlike shapes jams the compactor!',
        {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '17px',
          color: '#d4e4f5',
          align: 'center',
          lineSpacing: 6,
        }
      )
      .setOrigin(0.5);

    const startBtn = this.createPrimaryButton(0, 152, 260, 58, 'START SHIFT', 0x00c9a7, () => {
      factoryAudio.unlockAndStartBgm();
      factoryAudio.play('ui');
      this.startShift(0);
    });

    card.add([panel, title, sub, ...legendNodes, rules, startBtn]);
    this.overlayLayer.add([scrim, card]);
  }

  private showShiftClearOverlay(): void {
    this.overlayLayer.removeAll(true);

    const scrim = this.add.rectangle(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W, VIRTUAL_H, 0x070c12, 0.62);
    scrim.setInteractive();

    const card = this.add.container(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5 + 10);
    const panel = this.add.graphics();
    panel.fillStyle(0x111c26, 0.97);
    panel.lineStyle(3, 0x38ef7d, 1);
    panel.fillRoundedRect(-340, -195, 680, 390, 16);
    panel.strokeRoundedRect(-340, -195, 680, 390, 16);

    const stars = this.jams === 0 ? '★★★' : this.jams === 1 ? '★★☆' : '★☆☆';
    const effLabel = this.jams === 0 ? 'PERFECT EFFICIENCY!' : `${this.jams} COMPACTOR JAM${this.jams > 1 ? 'S' : ''}`;

    const heading = this.add
      .text(0, -148, `SHIFT ${this.activeShift.id} COMPLETE!`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '36px',
        fontStyle: 'bold',
        color: '#5affad',
      })
      .setOrigin(0.5);

    const starText = this.add
      .text(0, -98, `${stars}   ${effLabel}`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd84d',
      })
      .setOrigin(0.5);

    // Equation proof box
    const eqBox = this.add.graphics();
    eqBox.fillStyle(0x172736, 1);
    eqBox.lineStyle(2, 0x38ef7d, 0.55);
    eqBox.fillRoundedRect(-296, -64, 592, 114, 10);
    eqBox.strokeRoundedRect(-296, -64, 592, 114, 10);

    const srcExpr = formatExpression(this.activeShift.terms, true);
    const tgtExpr = formatExpression(computeTargetTerms(this.activeShift.terms), false);

    const eqLabel = this.add
      .text(0, -40, 'EQUIVALENT SIMPLIFIED EXPRESSION', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#88b2d4',
        letterSpacing: 1,
      })
      .setOrigin(0.5);

    const eqText = this.add
      .text(0, 6, `${srcExpr}   =   ${tgtExpr}`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '25px',
        fontStyle: 'bold',
        color: '#ffffff',
        wordWrap: { width: 560 },
        align: 'center',
      })
      .setOrigin(0.5);

    const scoreLine = this.add
      .text(0, 76, `SHIFT SCORE: +${this.shiftScore}    •    TOTAL SCORE: ${this.score}`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffb32c',
      })
      .setOrigin(0.5);

    const nextBtn = this.createPrimaryButton(0, 140, 250, 56, 'NEXT SHIFT →', 0x00c9a7, () => {
      factoryAudio.play('ui');
      this.advanceToNextShift();
    });

    card.add([panel, heading, starText, eqBox, eqLabel, eqText, scoreLine, nextBtn]);
    this.overlayLayer.add([scrim, card]);
  }

  private showVictoryOverlay(): void {
    this.overlayLayer.removeAll(true);

    const scrim = this.add.rectangle(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W, VIRTUAL_H, 0x070c12, 0.68);
    scrim.setInteractive();

    const card = this.add.container(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5 + 10);
    const panel = this.add.graphics();
    panel.fillStyle(0x111c26, 0.97);
    panel.lineStyle(3, 0xffb32c, 1);
    panel.fillRoundedRect(-350, -195, 700, 390, 16);
    panel.strokeRoundedRect(-350, -195, 700, 390, 16);

    const heading = this.add
      .text(0, -138, 'FACTORY SHIFT MASTERED!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '38px',
        fontStyle: 'bold',
        color: '#ffd84d',
      })
      .setOrigin(0.5);

    const sub = this.add
      .text(0, -84, 'You simplified every algebra line cleanly across all shifts!', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '18px',
        color: '#d4e6f7',
      })
      .setOrigin(0.5);

    const srcExpr = formatExpression(this.activeShift.terms, true);
    const tgtExpr = formatExpression(computeTargetTerms(this.activeShift.terms), false);

    const eqText = this.add
      .text(0, -24, `Final Line:  ${srcExpr}  =  ${tgtExpr}`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#5affad',
        wordWrap: { width: 620 },
        align: 'center',
      })
      .setOrigin(0.5);

    const scoreSummary = this.add
      .text(0, 44, `TOTAL SCORE: ${this.score}   •   HIGH SCORE: ${Math.max(this.highScore, this.score)}`, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '22px',
        fontStyle: 'bold',
        color: '#ffb32c',
      })
      .setOrigin(0.5);

    const overtimeBtn = this.createPrimaryButton(-136, 132, 236, 56, 'OVERTIME SHIFT', 0x00c9a7, () => {
      factoryAudio.play('ui');
      this.advanceToNextShift();
    });

    const replayBtn = this.createPrimaryButton(136, 132, 236, 56, 'REPLAY SHIFT 1', 0x3b6ea5, () => {
      factoryAudio.play('ui');
      this.score = 0;
      this.streak = 0;
      this.startShift(0);
    });

    card.add([panel, heading, sub, eqText, scoreSummary, overtimeBtn, replayBtn]);
    this.overlayLayer.add([scrim, card]);
  }

  private createPrimaryButton(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    color: number,
    onClick: () => void
  ): Phaser.GameObjects.Container {
    const c = this.add.container(x, y);
    const bg = this.add.graphics();
    const draw = (hover: boolean) => {
      bg.clear();
      bg.fillStyle(color, hover ? 1 : 0.88);
      bg.lineStyle(2, 0xffffff, hover ? 0.95 : 0.5);
      bg.fillRoundedRect(-w * 0.5, -h * 0.5, w, h, 10);
      bg.strokeRoundedRect(-w * 0.5, -h * 0.5, w, h, 10);
    };
    draw(false);

    const txt = this.add
      .text(0, 0, label, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '21px',
        fontStyle: 'bold',
        color: '#07141a',
      })
      .setOrigin(0.5);

    c.add([bg, txt]);
    c.setSize(w, h);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerover', () => draw(true));
    c.on('pointerout', () => draw(false));
    c.on('pointerdown', () => onClick());
    return c;
  }

  public stepSimulation(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.05, Math.max(0, dt));

    this.compactorPulse += clampedDt;

    // Update jam timer
    if (this.jamTimer > 0) {
      this.jamTimer = Math.max(0, this.jamTimer - clampedDt);
      const frac = this.jamTimer / this.jamDuration;
      this.jamBarFill.clear();
      this.jamBarFill.fillStyle(0xff4b66, 1);
      this.jamBarFill.fillRoundedRect(-280, 22, 560 * frac, 7, 3);
      if (this.jamTimer <= 0) {
        this.jamBanner.setVisible(false);
      }
    }

    // Advance conveyor belts when not jammed
    const speed = this.screen === 'title' ? 38 : this.activeShift.speed;
    if (this.jamTimer <= 0) {
      this.beltOffset += speed * clampedDt;
    }

    // Advance tiles along tracks
    if (this.jamTimer <= 0) {
      for (const tile of this.tiles) {
        if (tile.dragging) continue;
        // Gently slow down inside magnetic compactor zone so sorting is comfortable
        const localSpeed = isInCompactorZone(tile.x, tile.y) ? speed * 0.62 : speed;
        tile.dist += localSpeed * clampedDt;

        const seg = TRACKS[tile.track];
        if (tile.dist >= seg.totalLength) {
          const overflow = tile.dist - seg.totalLength;
          let nextTrack: TrackId = seg.nextTrack;
          if (seg.endGateId) {
            const gv = this.gates.find((g) => g.state.id === seg.endGateId);
            if (gv && gv.state.enabled) {
              nextTrack = gv.state.flipped ? gv.state.altTarget : gv.state.defaultTarget;
            }
          }
          tile.track = nextTrack;
          tile.dist = overflow;
        }

        const pos = sampleTrack(tile.track, tile.dist);
        tile.x = pos.x;
        tile.y = pos.y;
        tile.container.setPosition(tile.x, tile.y);
      }

      // Soft anti-overlap spacing on the same track so tiles remain crisp and readable
      for (let i = 0; i < this.tiles.length; i++) {
        const a = this.tiles[i];
        if (a.dragging) continue;
        for (let j = i + 1; j < this.tiles.length; j++) {
          const b = this.tiles[j];
          if (b.dragging || a.track !== b.track) continue;
          const diff = b.dist - a.dist;
          const minSep = 112;
          if (Math.abs(diff) < minSep) {
            const push = (minSep - Math.abs(diff)) * 0.14;
            if (diff >= 0) {
              b.dist += push;
            } else {
              a.dist += push;
            }
          }
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= clampedDt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
    }

    // Redraw dynamic graphics
    this.drawBeltTreads();
    const hoveringInCompactor =
      this.draggedTile !== null &&
      this.hoverTargetTile !== null &&
      (isInCompactorZone(this.draggedTile.x, this.draggedTile.y) ||
        isInCompactorZone(this.hoverTargetTile.x, this.hoverTargetTile.y));
    this.drawCompactorPad(
      hoveringInCompactor && this.hoverIsMatch,
      this.jamTimer > 0 || (hoveringInCompactor && !this.hoverIsMatch)
    );
    this.renderFxLayer();
  }

  private renderFxLayer(): void {
    const g = this.fxGfx;
    g.clear();

    // Magnetic tether arc between dragged tile and hover target
    if (this.draggedTile && this.hoverTargetTile) {
      const a = this.draggedTile;
      const b = this.hoverTargetTile;
      const color = this.hoverIsMatch ? 0x38ef7d : 0xff3b5c;
      g.lineStyle(5, color, 0.85);
      g.lineBetween(a.x, a.y, b.x, b.y);
      g.lineStyle(12, color, 0.22);
      g.lineBetween(a.x, a.y, b.x, b.y);
    }

    // Particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      g.fillStyle(p.color, alpha);
      g.fillCircle(p.x, p.y, p.size * alpha);
    }
  }

  update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  public getStateSnapshot(): GameStateSnapshot {
    const currentTerms: TermSpec[] = this.tiles.map((t) => ({ type: t.type, coeff: t.coeff }));
    return {
      screen: this.screen,
      score: this.score,
      highScore: Math.max(this.highScore, this.score),
      lives: Math.max(0, 3 - this.jams),
      shift: this.activeShift.id,
      totalShifts: SHIFTS.length,
      streak: this.streak,
      jams: this.jams,
      jammed: this.jamTimer > 0,
      mergesLeft: countRemainingMerges(currentTerms),
      sourceExpression: formatExpression(this.activeShift.terms, true),
      currentExpression: formatExpression(currentTerms, false),
      targetExpression: formatExpression(computeTargetTerms(this.activeShift.terms), false),
      tiles: this.tiles.map((t) => ({
        id: t.id,
        type: t.type,
        coeff: t.coeff,
        label: formatTerm(t.type, t.coeff),
        x: Math.round(t.x),
        y: Math.round(t.y),
        track: t.track,
      })),
      gates: this.gates.map((gv) => ({
        id: gv.state.id,
        flipped: gv.state.flipped,
        enabled: gv.state.enabled,
      })),
      player: {
        x: Math.round(this.pointerStageX),
        y: Math.round(this.pointerStageY),
        draggingTileId: this.draggedTile ? this.draggedTile.id : null,
      },
    };
  }

  private registerWindowHandle(): void {
    const scene = this;
    window.game = {
      get state(): GameStateSnapshot {
        return scene.getStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause(): void {
        scene.paused = true;
      },
      resume(): void {
        scene.paused = false;
      },
      startShift(shiftIndex = 0): void {
        scene.startShift(shiftIndex);
      },
      toggleGate(gateId: string): boolean {
        return scene.toggleGate(gateId);
      },
      attemptMerge(tileIdA: number, tileIdB: number) {
        return scene.attemptMergeById(tileIdA, tileIdB);
      },
    };
  }
}
