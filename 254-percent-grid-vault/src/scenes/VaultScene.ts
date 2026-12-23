import Phaser from 'phaser';
import { CONDUIT_CHALLENGES } from '../levels';
import { vaultAudio } from '../audio';
import { bindAutoSave, DEFAULT_SAVE, loadRecords, saveRecords } from '../storage';
import { ConduitChallenge, GameScreen, GameStateSnapshot, SaveData } from '../types';

const GRID_DIM = 10;
const TOTAL_CELLS = 100;
const FUSE_COOLDOWN_SEC = 2.5;
const PRECISION_DURATION_SEC = 8.0;
const CELL_BODY_PX = 256; // Opaque body width/height inside 512x512 cell_states frame
const ICON_BODY_PX = 256; // Opaque body width/height inside 512x512 booster_icons frame

interface ButtonSpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  bg: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  subLabel?: Phaser.GameObjects.Text;
  icon?: Phaser.GameObjects.Image;
  hitZone: Phaser.GameObjects.Zone;
  enabled: boolean;
  accentColor: number;
}

export class VaultScene extends Phaser.Scene {
  // Core gameplay state
  private screen: GameScreen = 'title';
  private conduitIndex = 0;
  private score = 0;
  private streak = 0;
  private bestRunStreak = 0;
  private lives = 3;
  private victory = false;
  private paused = false;

  private cells: boolean[] = new Array(TOTAL_CELLS).fill(false);
  private chargedCount = 0;

  // Breaker & boosters
  private breakerTripped = false;
  private fuseCooldown = 0;
  private precisionCharges = 3;
  private magnetCharges = 3;
  private precisionTimer = 0;
  private lockTransitionTimer = 0;
  private feedbackText = 'TAP OR DRAG CELLS · USE ROW STRIP FOR FAST FILL';
  private feedbackColor = '#8FA4B8';
  private feedbackTimer = 0;

  // Persistent records
  private records: SaveData = { ...DEFAULT_SAVE };
  private unsubAutoSave: (() => void) | null = null;

  // Input & drag-painting state
  private isPaintingGrid = false;
  private paintMode: 'on' | 'off' = 'on';
  private lastPaintX = 0;
  private lastPaintY = 0;
  private isPaintingRows = false;
  private rowPaintMode: 'on' | 'off' = 'on';
  private lastRowY = 0;
  private cursorRow = 0;
  private cursorCol = 0;
  private showKeyboardCursor = false;
  private gamepadCooldown = 0;
  private prevGamepadButtons: boolean[] = [];

  // Visuals
  private bgImage!: Phaser.GameObjects.Image;
  private consoleGraphics!: Phaser.GameObjects.Graphics;
  private chargeBarGraphics!: Phaser.GameObjects.Graphics;
  private overlayGraphics!: Phaser.GameObjects.Graphics;
  private cellSprites: Phaser.GameObjects.Image[] = [];
  private rowLabels: Phaser.GameObjects.Text[] = [];
  private rowIndicators: Phaser.GameObjects.Graphics[] = [];
  private particles!: Phaser.GameObjects.Particles.ParticleEmitter;

  // Top HUD
  private hudTitleText!: Phaser.GameObjects.Text;
  private hudConduitText!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudStreakText!: Phaser.GameObjects.Text;
  private muteBtn!: ButtonSpec;

  // Right Command Panel texts
  private sectorText!: Phaser.GameObjects.Text;
  private targetHeaderText!: Phaser.GameObjects.Text;
  private targetPromptText!: Phaser.GameObjects.Text;
  private targetSubText!: Phaser.GameObjects.Text;
  private telemetryCellsText!: Phaser.GameObjects.Text;
  private telemetryUnitText!: Phaser.GameObjects.Text;
  private statusBannerText!: Phaser.GameObjects.Text;
  private meterLabelTop!: Phaser.GameObjects.Text;
  private meterLabelBot!: Phaser.GameObjects.Text;

  // Interactive Buttons
  private bulkButtons: ButtonSpec[] = [];
  private precisionBtn!: ButtonSpec;
  private magnetBtn!: ButtonSpec;
  private fuseBtn!: ButtonSpec;
  private fuseBarGraphics!: Phaser.GameObjects.Graphics;
  private engageBtn!: ButtonSpec;

  // Title & GameOver overlays
  private titleContainer!: Phaser.GameObjects.Container;
  private titleBg!: Phaser.GameObjects.Graphics;
  private titleMainText!: Phaser.GameObjects.Text;
  private titleSubText!: Phaser.GameObjects.Text;
  private titleRecordText!: Phaser.GameObjects.Text;
  private titleHintText!: Phaser.GameObjects.Text;
  private startBtn!: ButtonSpec;
  private titleBackdropZone!: Phaser.GameObjects.Zone;

  private endContainer!: Phaser.GameObjects.Container;
  private endBg!: Phaser.GameObjects.Graphics;
  private endTitleText!: Phaser.GameObjects.Text;
  private endStatsText!: Phaser.GameObjects.Text;
  private restartBtn!: ButtonSpec;

  // Cached layout geometry
  private gridLeft = 0;
  private gridTop = 0;
  private gridSize = 0;
  private cellPitch = 0;
  private cellVisualSize = 0;
  private rowStripLeft = 0;
  private rowStripW = 0;
  private meterX = 0;
  private meterW = 0;
  private rightPanelX = 0;
  private rightPanelW = 0;
  private fuseBarRect = { x: 0, y: 0, w: 0, h: 0 };

  // Ambient title wave timer
  private ambientTime = 0;
  private isCoarsePointer = false;

  // Resize listener reference for clean shutdown
  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'VaultScene' });
  }

  init(): void {
    this.screen = 'title';
    this.conduitIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestRunStreak = 0;
    this.lives = 3;
    this.victory = false;
    this.paused = false;
    this.cells = new Array(TOTAL_CELLS).fill(false);
    this.chargedCount = 0;
    this.breakerTripped = false;
    this.fuseCooldown = 0;
    this.precisionCharges = 3;
    this.magnetCharges = 3;
    this.precisionTimer = 0;
    this.lockTransitionTimer = 0;
    this.isPaintingGrid = false;
    this.isPaintingRows = false;
    this.cursorRow = 0;
    this.cursorCol = 0;
    this.showKeyboardCursor = false;
    this.ambientTime = 0;
    this.cellSprites = [];
    this.rowLabels = [];
    this.rowIndicators = [];
    this.bulkButtons = [];
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#0D1116');

    // Background image
    this.bgImage = this.add.image(0, 0, 'console_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Structural console panels & grid frame
    this.consoleGraphics = this.add.graphics().setDepth(1);
    this.chargeBarGraphics = this.add.graphics().setDepth(3);
    this.overlayGraphics = this.add.graphics().setDepth(5);
    this.fuseBarGraphics = this.add.graphics().setDepth(6);

    // Build 100 cell sprites
    for (let i = 0; i < TOTAL_CELLS; i++) {
      const spr = this.add.image(0, 0, 'cell_states', 0).setDepth(3);
      this.cellSprites.push(spr);
    }

    // Build 10 row-fill labels & indicator graphics
    for (let r = 0; r < GRID_DIM; r++) {
      const g = this.add.graphics().setDepth(3);
      this.rowIndicators.push(g);
      const txt = this.add
        .text(0, 0, `${(r + 1) * 10}`, {
          fontFamily: 'SpaceMono',
          fontSize: '12px',
          color: '#7D95AA',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(4);
      this.rowLabels.push(txt);
    }

    // Spark particles
    this.particles = this.add.particles(0, 0, 'spark_dot', {
      emitting: false,
      lifespan: { min: 220, max: 520 },
      speed: { min: 60, max: 220 },
      scale: { start: 0.55, end: 0 },
      alpha: { start: 0.95, end: 0 },
      blendMode: 'ADD',
    });
    this.particles.setDepth(20);

    // Top HUD
    this.hudTitleText = this.add
      .text(0, 0, 'PERCENT GRID VAULT', {
        fontFamily: 'ChakraPetch',
        fontSize: '20px',
        color: '#E6F4F1',
      })
      .setOrigin(0, 0.5)
      .setDepth(6);

    this.hudConduitText = this.add
      .text(0, 0, 'CONDUIT 01 / 12', {
        fontFamily: 'SpaceMono',
        fontSize: '15px',
        color: '#00E676',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.hudScoreText = this.add
      .text(0, 0, 'SCORE 0', {
        fontFamily: 'SpaceMono',
        fontSize: '15px',
        color: '#E6F4F1',
      })
      .setOrigin(1, 0.5)
      .setDepth(6);

    this.hudStreakText = this.add
      .text(0, 0, 'STREAK 0', {
        fontFamily: 'SpaceMono',
        fontSize: '14px',
        color: '#38BDF8',
      })
      .setOrigin(1, 0.5)
      .setDepth(6);

    this.muteBtn = this.createButton('mute', 'SFX ON', 0x10b981, () => {
      const muted = vaultAudio.toggleMute();
      this.muteBtn.label.setText(muted ? 'MUTED' : 'SFX ON');
      this.drawButton(this.muteBtn, false);
    });

    // Charge meter end labels
    this.meterLabelTop = this.add
      .text(0, 0, '100', {
        fontFamily: 'SpaceMono',
        fontSize: '11px',
        color: '#7D95AA',
      })
      .setOrigin(0.5, 1)
      .setDepth(6);

    this.meterLabelBot = this.add
      .text(0, 0, '0', {
        fontFamily: 'SpaceMono',
        fontSize: '11px',
        color: '#7D95AA',
      })
      .setOrigin(0.5, 0)
      .setDepth(6);

    // Command Panel Texts
    this.sectorText = this.add
      .text(0, 0, 'SECTOR 01 · DIRECT BANK', {
        fontFamily: 'SpaceMono',
        fontSize: '13px',
        color: '#00E676',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.targetHeaderText = this.add
      .text(0, 0, 'TARGET CHARGE', {
        fontFamily: 'ChakraPetch',
        fontSize: '13px',
        color: '#8FA4B8',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.targetPromptText = this.add
      .text(0, 0, '40%', {
        fontFamily: 'SpaceMono',
        fontSize: '42px',
        color: '#F4FFFA',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.targetSubText = this.add
      .text(0, 0, 'PERCENT → 100-CELL BANK', {
        fontFamily: 'ChakraPetch',
        fontSize: '13px',
        color: '#6CE5B1',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.telemetryCellsText = this.add
      .text(0, 0, 'ACTIVE: 0 / 100 CELLS', {
        fontFamily: 'SpaceMono',
        fontSize: '18px',
        color: '#E6F4F1',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.telemetryUnitText = this.add
      .text(0, 0, 'BANK OUTPUT: 0% · 0.00', {
        fontFamily: 'SpaceMono',
        fontSize: '13px',
        color: '#8FA4B8',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    this.statusBannerText = this.add
      .text(0, 0, this.feedbackText, {
        fontFamily: 'ChakraPetch',
        fontSize: '13px',
        color: '#8FA4B8',
        align: 'center',
        wordWrap: { width: 320 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    // Quick Bulk Controls below grid
    const bulkDefs: Array<{ id: string; text: string; color: number; action: () => void }> = [
      { id: 'm10', text: '-10', color: 0x475569, action: () => this.applyBulkDelta(-10) },
      { id: 'm5', text: '-5', color: 0x475569, action: () => this.applyBulkDelta(-5) },
      { id: 'p5', text: '+5', color: 0x059669, action: () => this.applyBulkDelta(5) },
      { id: 'p10', text: '+10', color: 0x10b981, action: () => this.applyBulkDelta(10) },
      { id: 'clr', text: 'CLEAR', color: 0xd97706, action: () => this.clearAllCells(true) },
    ];
    for (const def of bulkDefs) {
      this.bulkButtons.push(this.createButton(def.id, def.text, def.color, def.action));
    }

    // Booster buttons (with booster_icons frames 0, 1, 2)
    this.precisionBtn = this.createButton(
      'precision',
      'OVERRIDE',
      0x06b6d4,
      () => this.activatePrecisionOverride(),
      0,
      'x3'
    );
    this.magnetBtn = this.createButton(
      'magnet',
      'MAGNET',
      0x10b981,
      () => this.activateEnergyMagnet(),
      1,
      'x3'
    );
    this.fuseBtn = this.createButton(
      'fuse',
      'BREAKER',
      0xf59e0b,
      () => {
        if (this.breakerTripped) {
          this.setFeedback('FUSE COOLING DOWN — STAND BY', '#FF7043', 1.2);
        } else {
          this.setFeedback('BREAKER NOMINAL — DO NOT OVERCHARGE', '#6CE5B1', 1.6);
        }
      },
      2,
      'OK'
    );

    // Primary Engage Conduit CTA
    this.engageBtn = this.createButton('engage', 'ENGAGE CONDUIT', 0x00e676, () =>
      this.engageConduit()
    );

    // Build Title Overlay & End Overlay
    this.createTitleOverlay();
    this.createEndOverlay();

    // Pointer listeners for continuous zero-gap drag-painting and row-fill sweeping
    this.bindPointerInput();
    this.bindKeyboardInput();

    // Responsive resize handling
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
    });

    // Hydrate saved records asynchronously
    loadRecords()
      .then((data) => {
        this.records = data;
        this.refreshTitleRecord();
      })
      .catch(() => {
        // fallback already set
      });

    this.unsubAutoSave = bindAutoSave(() => ({
      schemaVersion: 1,
      highScore: Math.max(this.records.highScore, this.score),
      bestStreak: Math.max(this.records.bestStreak, this.bestRunStreak),
      conduitsCleared: Math.max(this.records.conduitsCleared, this.conduitIndex),
    }));

    // Initial layout & visual refresh
    this.layout(this.scale.width, this.scale.height);
    this.updateChallengeUI();
    this.refreshGridVisuals();
    this.registerWindowHandle();
  }

  private createButton(
    id: string,
    text: string,
    accentColor: number,
    onClick: () => void,
    iconFrame?: number,
    subText?: string
  ): ButtonSpec {
    const bg = this.add.graphics().setDepth(5);
    const label = this.add
      .text(0, 0, text, {
        fontFamily: 'ChakraPetch',
        fontSize: '15px',
        color: '#F4FFFA',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(6);

    let subLabel: Phaser.GameObjects.Text | undefined;
    if (subText !== undefined) {
      subLabel = this.add
        .text(0, 0, subText, {
          fontFamily: 'SpaceMono',
          fontSize: '12px',
          color: '#94A3B8',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(6);
    }

    let icon: Phaser.GameObjects.Image | undefined;
    if (iconFrame !== undefined) {
      icon = this.add.image(0, 0, 'booster_icons', iconFrame).setDepth(6);
    }

    const hitZone = this.add
      .zone(0, 0, 10, 10)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(7);

    const spec: ButtonSpec = {
      id,
      x: 0,
      y: 0,
      w: 10,
      h: 10,
      bg,
      label,
      subLabel,
      icon,
      hitZone,
      enabled: true,
      accentColor,
    };

    hitZone.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      pointer.event?.stopPropagation?.();
      vaultAudio.unlockAndStartBgm();
      if (!spec.enabled) return;
      this.drawButton(spec, true);
      onClick();
    });

    hitZone.on('pointerup', () => this.drawButton(spec, false));
    hitZone.on('pointerout', () => this.drawButton(spec, false));

    return spec;
  }

  private positionButton(
    btn: ButtonSpec,
    x: number,
    y: number,
    w: number,
    h: number,
    fontSize: number,
    iconSize = 0
  ): void {
    btn.x = x;
    btn.y = y;
    btn.w = w;
    btn.h = h;
    btn.hitZone.setPosition(x + w / 2, y + h / 2).setSize(w, h);
    btn.label.setFontSize(fontSize);

    if (btn.icon && btn.subLabel) {
      const ic = Math.max(20, iconSize);
      btn.icon.setScale(ic / ICON_BODY_PX);
      if (h >= 66) {
        btn.icon.setPosition(x + w / 2, y + h * 0.3);
        btn.label.setPosition(x + w / 2, y + h * 0.64);
        btn.subLabel.setFontSize(Math.max(11, Math.floor(fontSize * 0.85)));
        btn.subLabel.setPosition(x + w / 2, y + h * 0.84);
      } else {
        // Compact horizontal layout on phone landscape
        btn.icon.setPosition(x + Math.min(22, w * 0.2), y + h / 2);
        btn.label.setPosition(x + w * 0.56, y + h * 0.36);
        btn.subLabel.setFontSize(Math.max(10, Math.floor(fontSize * 0.85)));
        btn.subLabel.setPosition(x + w * 0.56, y + h * 0.72);
      }
    } else {
      btn.label.setPosition(x + w / 2, y + h / 2);
    }

    this.drawButton(btn, false);
  }

  private drawButton(btn: ButtonSpec, pressed: boolean): void {
    const g = btn.bg;
    g.clear();
    const { x, y, w, h, accentColor, enabled } = btn;
    const isEngage = btn.id === 'engage' || btn.id === 'start' || btn.id === 'restart';

    const fill = !enabled
      ? 0x1a2028
      : isEngage
        ? pressed
          ? 0x059669
          : 0x0f3b2c
        : pressed
          ? 0x263241
          : 0x161d26;

    const border = !enabled ? 0x334155 : accentColor;
    const borderAlpha = !enabled ? 0.5 : isEngage ? 1 : 0.75;

    g.fillStyle(fill, isEngage ? 0.96 : 0.92);
    g.fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(isEngage ? 2.5 : 1.5, border, borderAlpha);
    g.strokeRoundedRect(x, y, w, h, 8);

    if (isEngage && enabled) {
      g.fillStyle(accentColor, pressed ? 0.28 : 0.16);
      g.fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 6);
    }

    btn.label.setColor(!enabled ? '#64748B' : isEngage ? '#E8FFF5' : '#E2E8F0');
  }

  private createTitleOverlay(): void {
    this.titleContainer = this.add.container(0, 0).setDepth(30);
    this.titleBg = this.add.graphics();
    this.titleBackdropZone = this.add.zone(0, 0, 10, 10).setOrigin(0, 0).setInteractive();

    this.titleMainText = this.add
      .text(0, 0, 'PERCENT GRID VAULT', {
        fontFamily: 'ChakraPetch',
        fontSize: '42px',
        color: '#E8FFF5',
        stroke: '#062116',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5);

    this.titleSubText = this.add
      .text(
        0,
        0,
        'CHARGE THE 100-CELL SOLAR BANK TO EXACT FRACTIONS, DECIMALS, PERCENTS & kWh OUTPUTS',
        {
          fontFamily: 'ChakraPetch',
          fontSize: '15px',
          color: '#7CE8B5',
          align: 'center',
          wordWrap: { width: 560 },
        }
      )
      .setOrigin(0.5, 0.5);

    this.titleHintText = this.add
      .text(
        0,
        0,
        this.isCoarsePointer
          ? 'DRAG ACROSS CELLS OR SWIPE THE ROW STRIP · DON’T OVERCHARGE'
          : 'DRAG-PAINT CELLS · SWIPE LEFT ROW STRIP · PRESS SPACE TO ENGAGE',
        {
          fontFamily: 'SpaceMono',
          fontSize: '13px',
          color: '#94A3B8',
          align: 'center',
          wordWrap: { width: 560 },
        }
      )
      .setOrigin(0.5, 0.5);

    this.titleRecordText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono',
        fontSize: '13px',
        color: '#38BDF8',
      })
      .setOrigin(0.5, 0.5);

    this.startBtn = this.createButton('start', 'INITIALIZE VAULT', 0x00e676, () => {
      this.startRun();
    });
    this.startBtn.bg.setDepth(32);
    this.startBtn.label.setDepth(33);
    this.startBtn.hitZone.setDepth(34);

    this.titleBackdropZone.on('pointerdown', () => {
      vaultAudio.unlockAndStartBgm();
      this.startRun();
    });

    this.titleContainer.add([
      this.titleBackdropZone,
      this.titleBg,
      this.titleMainText,
      this.titleSubText,
      this.titleHintText,
      this.titleRecordText,
    ]);
  }

  private createEndOverlay(): void {
    this.endContainer = this.add.container(0, 0).setDepth(30).setVisible(false);
    this.endBg = this.add.graphics();
    this.endTitleText = this.add
      .text(0, 0, 'VAULT FULLY ENERGIZED', {
        fontFamily: 'ChakraPetch',
        fontSize: '36px',
        color: '#00E676',
        stroke: '#062116',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5);

    this.endStatsText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono',
        fontSize: '16px',
        color: '#E6F4F1',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0.5);

    this.restartBtn = this.createButton('restart', 'RECALIBRATE VAULT', 0x00e676, () => {
      this.startRun();
    });
    this.restartBtn.bg.setDepth(32).setVisible(false);
    this.restartBtn.label.setDepth(33).setVisible(false);
    this.restartBtn.hitZone.setDepth(34).setVisible(false);

    this.endContainer.add([this.endBg, this.endTitleText, this.endStatsText]);
  }

  private refreshTitleRecord(): void {
    if (!this.titleRecordText) return;
    if (this.records.highScore > 0) {
      this.titleRecordText.setText(
        `BEST SCORE: ${this.records.highScore}  ·  BEST STREAK: ${this.records.bestStreak}`
      );
    } else {
      this.titleRecordText.setText('12 EMERGENCY CONDUITS AWAITING CALIBRATION');
    }
  }

  public startRun(): void {
    vaultAudio.unlockAndStartBgm();
    this.screen = 'playing';
    this.conduitIndex = 0;
    this.score = 0;
    this.streak = 0;
    this.bestRunStreak = 0;
    this.lives = 3;
    this.victory = false;
    this.breakerTripped = false;
    this.fuseCooldown = 0;
    this.precisionCharges = 3;
    this.magnetCharges = 3;
    this.precisionTimer = 0;
    this.lockTransitionTimer = 0;
    this.cells.fill(false);
    this.chargedCount = 0;

    this.titleContainer.setVisible(false);
    this.setButtonVisible(this.startBtn, false);
    this.endContainer.setVisible(false);
    this.setButtonVisible(this.restartBtn, false);

    this.setFeedback(
      this.isCoarsePointer
        ? 'DRAG CELLS OR SWIPE ROW STRIP TO CHARGE'
        : 'DRAG-PAINT CELLS OR SWIPE ROW STRIP · SPACE TO ENGAGE',
      '#8FA4B8',
      3.5
    );
    this.updateChallengeUI();
    this.refreshGridVisuals();
    vaultAudio.playFuseReset();
  }

  private setButtonVisible(btn: ButtonSpec, visible: boolean): void {
    btn.bg.setVisible(visible);
    btn.label.setVisible(visible);
    btn.hitZone.setVisible(visible);
    if (visible) {
      btn.hitZone.setInteractive({ useHandCursor: true });
    } else {
      btn.hitZone.disableInteractive();
    }
    btn.subLabel?.setVisible(visible);
    btn.icon?.setVisible(visible);
  }

  private currentChallenge(): ConduitChallenge {
    return CONDUIT_CHALLENGES[Math.min(this.conduitIndex, CONDUIT_CHALLENGES.length - 1)];
  }

  private bindPointerInput(): void {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
        return;
      }
      vaultAudio.unlockAndStartBgm();

      // 1. Check continuous 10x10 cell grid hit
      if (this.isInsideGrid(pointer.x, pointer.y)) {
        const cell = this.pointToCell(pointer.x, pointer.y);
        if (cell) {
          this.showKeyboardCursor = false;
          this.isPaintingGrid = true;
          this.lastPaintX = pointer.x;
          this.lastPaintY = pointer.y;
          const idx = cell.row * GRID_DIM + cell.col;
          this.paintMode = this.cells[idx] ? 'off' : 'on';
          this.applyCellState(idx, this.paintMode === 'on', true);
        }
        return;
      }

      // 2. Check left Quick Row-Fill strip hit
      if (this.isInsideRowStrip(pointer.x, pointer.y)) {
        const row = Phaser.Math.Clamp(
          Math.floor((pointer.y - this.gridTop) / this.cellPitch),
          0,
          GRID_DIM - 1
        );
        this.showKeyboardCursor = false;
        this.isPaintingRows = true;
        this.lastRowY = pointer.y;
        const rowLit = this.countRowLit(row);
        this.rowPaintMode = rowLit === GRID_DIM ? 'off' : 'on';
        this.applyRowState(row, this.rowPaintMode === 'on');
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || this.screen !== 'playing' || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
        return;
      }

      if (this.isPaintingGrid) {
        // Interpolate along pointer path so fast swipes never skip cells
        const dx = pointer.x - this.lastPaintX;
        const dy = pointer.y - this.lastPaintY;
        const dist = Math.hypot(dx, dy);
        const step = Math.max(4, this.cellPitch * 0.3);
        const steps = Math.max(1, Math.ceil(dist / step));
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const sx = this.lastPaintX + dx * t;
          const sy = this.lastPaintY + dy * t;
          if (this.isInsideGrid(sx, sy)) {
            const cell = this.pointToCell(sx, sy);
            if (cell) {
              const idx = cell.row * GRID_DIM + cell.col;
              this.applyCellState(idx, this.paintMode === 'on', true);
            }
          }
        }
        this.lastPaintX = pointer.x;
        this.lastPaintY = pointer.y;
        return;
      }

      if (this.isPaintingRows) {
        const dy = pointer.y - this.lastRowY;
        const steps = Math.max(1, Math.ceil(Math.abs(dy) / Math.max(6, this.cellPitch * 0.35)));
        for (let s = 1; s <= steps; s++) {
          const sy = this.lastRowY + (dy * s) / steps;
          if (sy >= this.gridTop && sy <= this.gridTop + this.gridSize) {
            const row = Phaser.Math.Clamp(
              Math.floor((sy - this.gridTop) / this.cellPitch),
              0,
              GRID_DIM - 1
            );
            this.applyRowState(row, this.rowPaintMode === 'on');
          }
        }
        this.lastRowY = pointer.y;
      }
    });

    const endPainting = () => {
      const wasPainting = this.isPaintingGrid || this.isPaintingRows;
      this.isPaintingGrid = false;
      this.isPaintingRows = false;
      if (wasPainting && this.screen === 'playing' && !this.breakerTripped && this.lockTransitionTimer <= 0) {
        const target = this.currentChallenge().targetCells;
        if (this.chargedCount > target && this.precisionTimer <= 0) {
          this.tripBreaker();
        }
      }
    };

    this.input.on('pointerup', endPainting);
    this.input.on('pointerupoutside', endPainting);
  }

  private bindKeyboardInput(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    kb.on('keydown', (ev: KeyboardEvent) => {
      if (this.screen === 'title') {
        if (ev.code === 'Space' || ev.code === 'Enter') {
          this.startRun();
        }
        return;
      }
      if (this.screen === 'gameover') {
        if (ev.code === 'Space' || ev.code === 'Enter') {
          this.startRun();
        }
        return;
      }
      if (this.paused || this.breakerTripped || this.lockTransitionTimer > 0) return;

      switch (ev.code) {
        case 'ArrowUp':
        case 'KeyW':
          this.showKeyboardCursor = true;
          this.cursorRow = (this.cursorRow + GRID_DIM - 1) % GRID_DIM;
          this.refreshGridVisuals();
          break;
        case 'ArrowDown':
        case 'KeyS':
          this.showKeyboardCursor = true;
          this.cursorRow = (this.cursorRow + 1) % GRID_DIM;
          this.refreshGridVisuals();
          break;
        case 'ArrowLeft':
        case 'KeyA':
          this.showKeyboardCursor = true;
          this.cursorCol = (this.cursorCol + GRID_DIM - 1) % GRID_DIM;
          this.refreshGridVisuals();
          break;
        case 'ArrowRight':
        case 'KeyD':
          this.showKeyboardCursor = true;
          this.cursorCol = (this.cursorCol + 1) % GRID_DIM;
          this.refreshGridVisuals();
          break;
        case 'KeyF':
        case 'KeyZ': {
          this.showKeyboardCursor = true;
          const idx = this.cursorRow * GRID_DIM + this.cursorCol;
          this.applyCellState(idx, !this.cells[idx], true);
          this.checkImmediateOvercharge();
          break;
        }
        case 'KeyR': {
          this.showKeyboardCursor = true;
          const full = this.countRowLit(this.cursorRow) === GRID_DIM;
          this.applyRowState(this.cursorRow, !full);
          this.checkImmediateOvercharge();
          break;
        }
        case 'Digit1':
          this.activatePrecisionOverride();
          break;
        case 'Digit2':
          this.activateEnergyMagnet();
          break;
        case 'Backspace':
        case 'KeyC':
          this.clearAllCells(true);
          break;
        case 'Space':
        case 'Enter':
          this.engageConduit();
          break;
      }
    });
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    let pad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      if (pads[i] && pads[i]!.connected) {
        pad = pads[i];
        break;
      }
    }
    if (!pad) return;

    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => pressed[idx] && !this.prevGamepadButtons[idx];

    if (this.screen !== 'playing') {
      if (justPressed(0) || justPressed(9)) {
        this.startRun();
      }
      this.prevGamepadButtons = pressed;
      return;
    }

    if (this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
      this.prevGamepadButtons = pressed;
      return;
    }

    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    if (this.gamepadCooldown <= 0) {
      let moved = false;
      if (ay < -0.5 || pressed[12]) {
        this.cursorRow = (this.cursorRow + GRID_DIM - 1) % GRID_DIM;
        moved = true;
      } else if (ay > 0.5 || pressed[13]) {
        this.cursorRow = (this.cursorRow + 1) % GRID_DIM;
        moved = true;
      } else if (ax < -0.5 || pressed[14]) {
        this.cursorCol = (this.cursorCol + GRID_DIM - 1) % GRID_DIM;
        moved = true;
      } else if (ax > 0.5 || pressed[15]) {
        this.cursorCol = (this.cursorCol + 1) % GRID_DIM;
        moved = true;
      }
      if (moved) {
        this.showKeyboardCursor = true;
        this.gamepadCooldown = 0.14;
        this.refreshGridVisuals();
      }
    }

    if (justPressed(0)) {
      this.showKeyboardCursor = true;
      const idx = this.cursorRow * GRID_DIM + this.cursorCol;
      this.applyCellState(idx, !this.cells[idx], true);
      this.checkImmediateOvercharge();
    } else if (justPressed(2)) {
      this.engageConduit();
    } else if (justPressed(1)) {
      const full = this.countRowLit(this.cursorRow) === GRID_DIM;
      this.applyRowState(this.cursorRow, !full);
      this.checkImmediateOvercharge();
    } else if (justPressed(4)) {
      this.activatePrecisionOverride();
    } else if (justPressed(5)) {
      this.activateEnergyMagnet();
    }

    this.prevGamepadButtons = pressed;
  }

  private isInsideGrid(x: number, y: number): boolean {
    return (
      x >= this.gridLeft &&
      x < this.gridLeft + this.gridSize &&
      y >= this.gridTop &&
      y < this.gridTop + this.gridSize
    );
  }

  private isInsideRowStrip(x: number, y: number): boolean {
    return (
      x >= this.rowStripLeft &&
      x <= this.rowStripLeft + this.rowStripW &&
      y >= this.gridTop &&
      y < this.gridTop + this.gridSize
    );
  }

  private pointToCell(x: number, y: number): { row: number; col: number } | null {
    const col = Math.floor((x - this.gridLeft) / this.cellPitch);
    const row = Math.floor((y - this.gridTop) / this.cellPitch);
    if (row < 0 || row >= GRID_DIM || col < 0 || col >= GRID_DIM) return null;
    return { row, col };
  }

  private countRowLit(row: number): number {
    let count = 0;
    const base = row * GRID_DIM;
    for (let c = 0; c < GRID_DIM; c++) {
      if (this.cells[base + c]) count++;
    }
    return count;
  }

  private applyCellState(idx: number, on: boolean, withSfx: boolean): boolean {
    if (idx < 0 || idx >= TOTAL_CELLS) return false;
    if (this.cells[idx] === on) return false;

    const target = this.currentChallenge().targetCells;
    // Precision Override clamps charging so the player can never accidentally overcharge
    if (on && this.precisionTimer > 0 && this.chargedCount >= target) {
      return false;
    }

    this.cells[idx] = on;
    this.chargedCount += on ? 1 : -1;

    // Crisp pop animation on the toggled cell
    const spr = this.cellSprites[idx];
    const baseScale = this.cellVisualSize / CELL_BODY_PX;
    this.tweens.killTweensOf(spr);
    spr.setScale(baseScale * (on ? 1.12 : 0.92));
    this.tweens.add({
      targets: spr,
      scale: baseScale,
      duration: 110,
      ease: 'Quad.easeOut',
    });

    if (withSfx) {
      vaultAudio.playCellToggle(on, this.chargedCount);
      if (on && this.isCoarsePointer) {
        navigator.vibrate?.(8);
      }
    }

    this.updateTelemetryUI();
    this.refreshGridVisuals();
    return true;
  }

  private applyRowState(row: number, on: boolean): void {
    const base = row * GRID_DIM;
    let changed = false;
    const target = this.currentChallenge().targetCells;

    for (let c = 0; c < GRID_DIM; c++) {
      const idx = base + c;
      if (this.cells[idx] === on) continue;
      if (on && this.precisionTimer > 0 && this.chargedCount >= target) break;
      this.cells[idx] = on;
      this.chargedCount += on ? 1 : -1;
      changed = true;

      const spr = this.cellSprites[idx];
      const baseScale = this.cellVisualSize / CELL_BODY_PX;
      this.tweens.killTweensOf(spr);
      spr.setScale(baseScale * (on ? 1.12 : 0.92));
      this.tweens.add({
        targets: spr,
        scale: baseScale,
        duration: 130,
        delay: c * 12,
        ease: 'Quad.easeOut',
      });
    }

    if (changed) {
      vaultAudio.playRowFill(on);
      if (this.isCoarsePointer) navigator.vibrate?.(12);
      this.updateTelemetryUI();
      this.refreshGridVisuals();
    }
  }

  private applyBulkDelta(delta: number): void {
    if (this.screen !== 'playing' || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
      return;
    }

    const target = this.currentChallenge().targetCells;
    let remaining = Math.abs(delta);
    let changed = 0;

    if (delta > 0) {
      for (let i = 0; i < TOTAL_CELLS && remaining > 0; i++) {
        if (!this.cells[i]) {
          if (this.precisionTimer > 0 && this.chargedCount >= target) break;
          this.cells[i] = true;
          this.chargedCount++;
          remaining--;
          changed++;
        }
      }
    } else {
      for (let i = TOTAL_CELLS - 1; i >= 0 && remaining > 0; i--) {
        if (this.cells[i]) {
          this.cells[i] = false;
          this.chargedCount--;
          remaining--;
          changed++;
        }
      }
    }

    if (changed > 0) {
      vaultAudio.playRowFill(delta > 0);
      this.updateTelemetryUI();
      this.refreshGridVisuals();
      this.checkImmediateOvercharge();
    }
  }

  private clearAllCells(withSfx: boolean): void {
    if (this.screen !== 'playing' || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
      return;
    }
    if (this.chargedCount === 0) return;
    this.cells.fill(false);
    this.chargedCount = 0;
    if (withSfx) vaultAudio.playRowFill(false);
    this.updateTelemetryUI();
    this.refreshGridVisuals();
  }

  private checkImmediateOvercharge(): void {
    const target = this.currentChallenge().targetCells;
    if (this.chargedCount > target && this.precisionTimer <= 0 && !this.breakerTripped) {
      this.tripBreaker();
    }
  }

  private activatePrecisionOverride(): void {
    if (
      this.screen !== 'playing' ||
      this.paused ||
      this.breakerTripped ||
      this.lockTransitionTimer > 0 ||
      this.precisionCharges <= 0
    ) {
      return;
    }
    this.precisionCharges--;
    this.precisionTimer = PRECISION_DURATION_SEC;
    vaultAudio.playBooster();
    this.setFeedback(
      `OVERRIDE ACTIVE: ${this.currentChallenge().hint.toUpperCase()}`,
      '#38BDF8',
      PRECISION_DURATION_SEC
    );
    this.emitGridSparks(0x00e5ff, 14);
    this.updateChallengeUI();
    this.refreshGridVisuals();
  }

  private activateEnergyMagnet(): void {
    if (
      this.screen !== 'playing' ||
      this.paused ||
      this.breakerTripped ||
      this.lockTransitionTimer > 0 ||
      this.magnetCharges <= 0
    ) {
      return;
    }

    const target = this.currentChallenge().targetCells;
    const diff = target - this.chargedCount;
    if (diff === 0) {
      this.setFeedback('BANK ALREADY AT EXACT TARGET — ENGAGE CONDUIT!', '#00E676', 2.0);
      return;
    }

    this.magnetCharges--;
    vaultAudio.playBooster();

    if (diff > 0) {
      const pull = diff >= 10 ? 10 : diff >= 5 ? 5 : diff;
      let added = 0;
      for (let i = 0; i < TOTAL_CELLS && added < pull; i++) {
        if (!this.cells[i]) {
          this.cells[i] = true;
          this.chargedCount++;
          added++;
          const spr = this.cellSprites[i];
          this.emitSparkAt(spr.x, spr.y, 0x00e676, 3);
        }
      }
      this.setFeedback(`ENERGY MAGNET PULLED +${added} CELLS TOWARD TARGET`, '#00E676', 2.2);
    } else {
      let drained = 0;
      const toDrain = Math.abs(diff);
      for (let i = TOTAL_CELLS - 1; i >= 0 && drained < toDrain; i--) {
        if (this.cells[i]) {
          this.cells[i] = false;
          this.chargedCount--;
          drained++;
        }
      }
      this.setFeedback(`ENERGY MAGNET BLED OFF ${drained} EXCESS CELLS`, '#00E676', 2.2);
    }

    this.updateChallengeUI();
    this.refreshGridVisuals();
  }

  public engageConduit(): void {
    if (this.screen !== 'playing' || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
      return;
    }
    vaultAudio.unlockAndStartBgm();

    const ch = this.currentChallenge();
    if (this.chargedCount === ch.targetCells) {
      // Exact lock-in!
      this.streak++;
      this.bestRunStreak = Math.max(this.bestRunStreak, this.streak);
      const pts = 100 + Math.min(5, this.streak - 1) * 25 + (ch.sector - 1) * 25;
      this.score += pts;

      // Replenish 1 booster every 3 conduits cleared
      if ((this.conduitIndex + 1) % 3 === 0) {
        this.precisionCharges = Math.min(5, this.precisionCharges + 1);
        this.magnetCharges = Math.min(5, this.magnetCharges + 1);
      }

      vaultAudio.playConduitLock();
      this.emitGridSparks(0x00e676, 28);
      this.setFeedback(`CONDUIT ${String(ch.id).padStart(2, '0')} LOCKED! +${pts} PTS`, '#00E676', 1.4);
      this.lockTransitionTimer = 0.85;
      this.persistRecords();
      this.updateChallengeUI();
      this.refreshGridVisuals();
      return;
    }

    if (this.chargedCount < ch.targetCells) {
      vaultAudio.playUndercharge();
      this.setFeedback('UNDERCHARGED — CONDUIT REMAINS DARK', '#FBBF24', 2.4);
      this.cameras.main.shake(90, 0.0025);
      return;
    }

    // Overcharged!
    this.tripBreaker();
  }

  private tripBreaker(): void {
    this.breakerTripped = true;
    this.fuseCooldown = FUSE_COOLDOWN_SEC;
    this.streak = 0;
    this.isPaintingGrid = false;
    this.isPaintingRows = false;

    vaultAudio.playBreakerTrip();
    if (this.isCoarsePointer) navigator.vibrate?.([35, 25, 35]);
    this.cameras.main.shake(220, 0.007);
    this.emitGridSparks(0xff3d57, 26);
    this.setFeedback('OVERCHARGE! BREAKER TRIPPED — FUSE RESETTING', '#FF5252', FUSE_COOLDOWN_SEC);
    this.updateChallengeUI();
    this.refreshGridVisuals();
  }

  private completeFuseReset(): void {
    this.breakerTripped = false;
    this.fuseCooldown = 0;

    // Bleed off the last 10 lit cells so player recovers safely without revealing exact answer
    let bled = 0;
    for (let i = TOTAL_CELLS - 1; i >= 0 && bled < 10; i--) {
      if (this.cells[i]) {
        this.cells[i] = false;
        this.chargedCount--;
        bled++;
      }
    }

    vaultAudio.playFuseReset();
    this.setFeedback('FUSE RESET COMPLETE — EXCESS BLED OFF', '#6CE5B1', 2.2);
    this.updateChallengeUI();
    this.refreshGridVisuals();
  }

  private advanceConduit(): void {
    this.conduitIndex++;
    this.precisionTimer = 0;
    this.cells.fill(false);
    this.chargedCount = 0;

    if (this.conduitIndex >= CONDUIT_CHALLENGES.length) {
      this.finishVaultRun();
      return;
    }

    this.setFeedback(
      `CONDUIT ${String(this.conduitIndex + 1).padStart(2, '0')} ONLINE — CALIBRATE CHARGE`,
      '#8FA4B8',
      2.5
    );
    this.updateChallengeUI();
    this.refreshGridVisuals();
  }

  private finishVaultRun(): void {
    this.screen = 'gameover';
    this.victory = true;
    this.persistRecords();
    vaultAudio.playVictory();
    this.emitGridSparks(0x00e676, 40);

    this.endTitleText.setText('VAULT FULLY ENERGIZED');
    this.endStatsText.setText(
      `CONDUITS UNLOCKED: ${CONDUIT_CHALLENGES.length} / ${CONDUIT_CHALLENGES.length}\n` +
        `FINAL SCORE: ${this.score}\n` +
        `HIGH SCORE: ${this.records.highScore}\n` +
        `BEST STREAK: ${this.bestRunStreak}`
    );

    this.endContainer.setVisible(true);
    this.setButtonVisible(this.restartBtn, true);
    this.layout(this.scale.width, this.scale.height);
  }

  private persistRecords(): void {
    const updated: SaveData = {
      schemaVersion: 1,
      highScore: Math.max(this.records.highScore, this.score),
      bestStreak: Math.max(this.records.bestStreak, this.bestRunStreak),
      conduitsCleared: Math.max(this.records.conduitsCleared, this.conduitIndex),
    };
    this.records = updated;
    saveRecords(updated).catch(() => {});
  }

  private setFeedback(msg: string, color: string, duration = 2.5): void {
    this.feedbackText = msg;
    this.feedbackColor = color;
    this.feedbackTimer = duration;
    if (this.statusBannerText) {
      this.statusBannerText.setText(msg).setColor(color);
    }
  }

  private emitSparkAt(x: number, y: number, tint: number, count: number): void {
    this.particles.setParticleTint(tint);
    this.particles.emitParticleAt(x, y, count);
  }

  private emitGridSparks(tint: number, count: number): void {
    this.particles.setParticleTint(tint);
    for (let i = 0; i < count; i++) {
      const rx = this.gridLeft + Math.random() * this.gridSize;
      const ry = this.gridTop + Math.random() * this.gridSize;
      this.particles.emitParticleAt(rx, ry, 1);
    }
  }

  public sim(seconds: number): void {
    const dt = Math.max(0, seconds);
    this.stepSimulation(dt);
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(0.05, delta / 1000);
    this.pollGamepad(dt);
    this.stepSimulation(dt);
  }

  private stepSimulation(dt: number): void {
    if (this.screen === 'title') {
      this.ambientTime += dt;
      this.renderAmbientTitleWave();
      return;
    }
    if (this.screen !== 'playing') return;

    if (this.lockTransitionTimer > 0) {
      this.lockTransitionTimer = Math.max(0, this.lockTransitionTimer - dt);
      if (this.lockTransitionTimer === 0) {
        this.advanceConduit();
      }
      return;
    }

    if (this.breakerTripped) {
      this.fuseCooldown = Math.max(0, this.fuseCooldown - dt);
      this.drawFuseCooldownBar();
      this.fuseBtn.subLabel?.setText(`${this.fuseCooldown.toFixed(1)}s`);
      if (this.fuseCooldown <= 0) {
        this.completeFuseReset();
      }
    }

    if (this.precisionTimer > 0) {
      this.precisionTimer = Math.max(0, this.precisionTimer - dt);
      this.precisionBtn.subLabel?.setText(`${Math.ceil(this.precisionTimer)}s`);
      if (this.precisionTimer === 0) {
        this.updateChallengeUI();
        this.refreshGridVisuals();
      }
    }

    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0 && !this.breakerTripped) {
        this.setFeedback('DIAL EXACT TARGET CHARGE & ENGAGE CONDUIT', '#8FA4B8', 0);
      }
    }
  }

  private renderAmbientTitleWave(): void {
    const wave = this.ambientTime * 2.2;
    for (let r = 0; r < GRID_DIM; r++) {
      for (let c = 0; c < GRID_DIM; c++) {
        const idx = r * GRID_DIM + c;
        const v = Math.sin(wave - (r + c) * 0.45);
        this.cellSprites[idx].setFrame(v > 0.35 ? 1 : 0);
      }
    }
  }

  private updateChallengeUI(): void {
    const ch = this.currentChallenge();
    this.hudConduitText.setText(
      `CONDUIT ${String(ch.id).padStart(2, '0')} / ${CONDUIT_CHALLENGES.length}`
    );
    this.hudScoreText.setText(`SCORE ${this.score}`);
    this.hudStreakText.setText(`STREAK ${this.streak}`);

    this.sectorText.setText(ch.sectorName);
    this.targetPromptText.setText(ch.prompt);
    this.targetSubText.setText(ch.subLabel);

    // Booster labels & enabled states
    const controlsActive = !this.breakerTripped && this.lockTransitionTimer <= 0;
    this.precisionBtn.enabled = controlsActive && this.precisionCharges > 0;
    this.precisionBtn.subLabel?.setText(
      this.precisionTimer > 0 ? `${Math.ceil(this.precisionTimer)}s` : `x${this.precisionCharges}`
    );
    this.drawButton(this.precisionBtn, false);

    this.magnetBtn.enabled = controlsActive && this.magnetCharges > 0;
    this.magnetBtn.subLabel?.setText(`x${this.magnetCharges}`);
    this.drawButton(this.magnetBtn, false);

    this.fuseBtn.accentColor = this.breakerTripped ? 0xff3d57 : 0x10b981;
    this.fuseBtn.subLabel?.setText(
      this.breakerTripped ? `${this.fuseCooldown.toFixed(1)}s` : 'READY'
    );
    this.fuseBtn.subLabel?.setColor(this.breakerTripped ? '#FF7043' : '#6CE5B1');
    this.drawButton(this.fuseBtn, false);

    this.engageBtn.enabled = controlsActive;
    this.engageBtn.accentColor = this.breakerTripped ? 0xff3d57 : 0x00e676;
    this.engageBtn.label.setText(this.breakerTripped ? 'BREAKER TRIPPED' : 'ENGAGE CONDUIT');
    this.drawButton(this.engageBtn, false);

    for (const b of this.bulkButtons) {
      b.enabled = controlsActive;
      this.drawButton(b, false);
    }

    this.updateTelemetryUI();
    this.drawFuseCooldownBar();
  }

  private updateTelemetryUI(): void {
    const ch = this.currentChallenge();
    this.telemetryCellsText.setText(`ACTIVE: ${this.chargedCount} / 100 CELLS`);
    if (ch.mode === 'percent_of_number') {
      this.telemetryUnitText.setText(`CONDUIT OUTPUT: ${this.chargedCount} kWh`);
    } else {
      const dec = (this.chargedCount / 100).toFixed(2);
      this.telemetryUnitText.setText(`BANK CHARGE: ${this.chargedCount}%  ·  ${dec}`);
    }
    this.drawChargeMeter();
  }

  private refreshGridVisuals(): void {
    const ch = this.currentChallenge();
    const target = ch.targetCells;
    const isOver = this.chargedCount > target;

    // Update each cell frame
    let seenLit = 0;
    for (let i = 0; i < TOTAL_CELLS; i++) {
      const spr = this.cellSprites[i];
      if (!this.cells[i]) {
        spr.setFrame(0);
      } else {
        seenLit++;
        if (this.breakerTripped || (isOver && seenLit > target)) {
          spr.setFrame(2); // Overcharge warning amber-red
        } else {
          spr.setFrame(1); // Luminous emerald
        }
      }
    }

    // Update row-fill indicator badges
    for (let r = 0; r < GRID_DIM; r++) {
      const lit = this.countRowLit(r);
      const g = this.rowIndicators[r];
      g.clear();
      const ry = this.gridTop + r * this.cellPitch + 2;
      const rh = this.cellPitch - 4;
      const full = lit === GRID_DIM;
      g.fillStyle(full ? 0x0f3b2c : 0x161d26, 0.92);
      g.fillRoundedRect(this.rowStripLeft, ry, this.rowStripW - 4, rh, 5);
      g.lineStyle(1.5, full ? 0x00e676 : lit > 0 ? 0x38bdf8 : 0x2d3a4b, 0.9);
      g.strokeRoundedRect(this.rowStripLeft, ry, this.rowStripW - 4, rh, 5);
      this.rowLabels[r].setColor(full ? '#00E676' : lit > 0 ? '#E2E8F0' : '#7D95AA');
    }

    // Draw Precision Override target highlights and keyboard cursor
    this.overlayGraphics.clear();
    if (this.precisionTimer > 0 && this.screen === 'playing') {
      this.overlayGraphics.lineStyle(2, 0x00e5ff, 0.85);
      for (let i = 0; i < target; i++) {
        const r = Math.floor(i / GRID_DIM);
        const c = i % GRID_DIM;
        const cx = this.gridLeft + c * this.cellPitch + 2;
        const cy = this.gridTop + r * this.cellPitch + 2;
        this.overlayGraphics.strokeRoundedRect(cx, cy, this.cellPitch - 4, this.cellPitch - 4, 4);
      }
    }

    if (this.showKeyboardCursor && this.screen === 'playing') {
      this.overlayGraphics.lineStyle(2.5, 0xf8fafc, 0.95);
      const cx = this.gridLeft + this.cursorCol * this.cellPitch + 1;
      const cy = this.gridTop + this.cursorRow * this.cellPitch + 1;
      this.overlayGraphics.strokeRoundedRect(cx, cy, this.cellPitch - 2, this.cellPitch - 2, 5);
    }

    this.drawChargeMeter();
  }

  private drawChargeMeter(): void {
    const g = this.chargeBarGraphics;
    g.clear();
    const x = this.meterX;
    const y = this.gridTop;
    const w = this.meterW;
    const h = this.gridSize;

    // Dark recessed meter well
    g.fillStyle(0x0d1218, 0.95);
    g.fillRoundedRect(x, y, w, h, 6);
    g.lineStyle(1.5, 0x2a3748, 0.9);
    g.strokeRoundedRect(x, y, w, h, 6);

    // Fill height
    const ratio = Phaser.Math.Clamp(this.chargedCount / TOTAL_CELLS, 0, 1);
    const fillH = Math.max(0, (h - 6) * ratio);
    if (fillH > 0) {
      const target = this.currentChallenge().targetCells;
      const color =
        this.breakerTripped || this.chargedCount > target ? 0xff3d57 : 0x00e676;
      g.fillStyle(color, 0.92);
      g.fillRoundedRect(x + 3, y + h - 3 - fillH, w - 6, fillH, 4);
    }

    // Quarter tick marks (25, 50, 75)
    g.lineStyle(1, 0x64748b, 0.65);
    for (const frac of [0.25, 0.5, 0.75]) {
      const ty = y + h * (1 - frac);
      g.lineBetween(x + 2, ty, x + w - 2, ty);
    }

    // Precision Override target marker line
    if (this.precisionTimer > 0) {
      const targetFrac = this.currentChallenge().targetCells / TOTAL_CELLS;
      const ty = y + h * (1 - targetFrac);
      g.lineStyle(2.5, 0x00e5ff, 1);
      g.lineBetween(x - 3, ty, x + w + 3, ty);
    }
  }

  private drawFuseCooldownBar(): void {
    const g = this.fuseBarGraphics;
    g.clear();
    if (!this.breakerTripped) return;

    const { x, y, w, h } = this.fuseBarRect;
    const progress = 1 - Phaser.Math.Clamp(this.fuseCooldown / FUSE_COOLDOWN_SEC, 0, 1);
    g.fillStyle(0x1f1116, 0.95);
    g.fillRoundedRect(x, y, w, h, 3);
    g.fillStyle(0xff5252, 0.95);
    g.fillRoundedRect(x, y, Math.max(4, w * progress), h, 3);
  }

  private layout(W: number, H: number): void {
    const isPortrait = H > W;
    const isCompact = H < 460 || W < 700;
    const pad = Math.max(10, Math.min(22, Math.floor(Math.min(W, H) * 0.025)));

    // Cover viewport with background image
    const bgScale = Math.max(W / 2048, H / 1024);
    this.bgImage.setPosition(W / 2, H / 2).setScale(bgScale);

    // Top HUD bar (leave 54px left margin on compact phones for host Play menu)
    const topH = isCompact ? 34 : 44;
    const topCenterY = pad + topH / 2;
    const leftSafeX = isCompact ? Math.max(pad, 52) : pad;

    const muteW = isCompact ? 68 : 84;
    const muteH = isCompact ? 30 : 34;
    this.positionButton(this.muteBtn, W - pad - muteW, topCenterY - muteH / 2, muteW, muteH, isCompact ? 11 : 13);

    this.hudTitleText
      .setFontSize(isCompact ? 14 : 20)
      .setPosition(leftSafeX, topCenterY)
      .setVisible(!isPortrait || W >= 380);

    this.hudConduitText
      .setFontSize(isCompact ? 13 : 16)
      .setPosition(isPortrait ? W * 0.5 : W * 0.44, topCenterY);

    const scoreRightX = W - pad - muteW - (isCompact ? 10 : 18);
    this.hudScoreText.setFontSize(isCompact ? 13 : 16).setPosition(scoreRightX, topCenterY);

    this.hudStreakText
      .setFontSize(isCompact ? 12 : 14)
      .setPosition(scoreRightX - (isCompact ? 86 : 122), topCenterY)
      .setVisible(!isPortrait);

    const workTop = pad + topH + (isCompact ? 6 : 12);
    const workH = H - workTop - pad;

    this.consoleGraphics.clear();
    // Top HUD backing bar
    this.consoleGraphics.fillStyle(0x0d1218, 0.85);
    this.consoleGraphics.fillRoundedRect(pad, pad, W - pad * 2, topH, 8);
    this.consoleGraphics.lineStyle(1, 0x233142, 0.9);
    this.consoleGraphics.strokeRoundedRect(pad, pad, W - pad * 2, topH, 8);

    if (!isPortrait) {
      // LANDSCAPE LAYOUT (Desktop 1280x720, Editor ~820x560, Mobile Landscape 844x390)
      const bulkH = isCompact ? 32 : 42;
      const bulkGap = isCompact ? 6 : 10;
      const maxGridH = workH - bulkH - bulkGap - 16;
      const maxGridW = (W - pad * 2) * 0.54 - (isCompact ? 56 : 74);
      const rawSize = Math.max(180, Math.min(maxGridH, maxGridW));

      this.cellPitch = Math.floor(rawSize / GRID_DIM);
      this.gridSize = this.cellPitch * GRID_DIM;
      this.cellVisualSize = Math.max(14, this.cellPitch - 3);
      this.rowStripW = Math.max(28, Math.min(44, Math.floor(this.cellPitch * 0.95)));
      this.meterW = isCompact ? 14 : 20;

      const leftBlockW = this.rowStripW + this.gridSize + 10 + this.meterW;
      const colGap = isCompact ? 12 : 22;
      const totalLeftX = pad + 8;

      this.rowStripLeft = totalLeftX;
      this.gridLeft = this.rowStripLeft + this.rowStripW;
      this.gridTop = workTop + Math.floor((workH - (this.gridSize + bulkGap + bulkH)) / 2);
      this.meterX = this.gridLeft + this.gridSize + 10;

      // Grid panel frame
      this.consoleGraphics.fillStyle(0x11171f, 0.92);
      this.consoleGraphics.fillRoundedRect(
        this.rowStripLeft - 8,
        this.gridTop - 8,
        leftBlockW + 16,
        this.gridSize + bulkGap + bulkH + 16,
        12
      );
      this.consoleGraphics.lineStyle(1.5, 0x263547, 0.95);
      this.consoleGraphics.strokeRoundedRect(
        this.rowStripLeft - 8,
        this.gridTop - 8,
        leftBlockW + 16,
        this.gridSize + bulkGap + bulkH + 16,
        12
      );

      // Position bulk controls directly beneath grid
      const bulkY = this.gridTop + this.gridSize + bulkGap;
      const btnGap = 6;
      const btnW = (this.gridSize - btnGap * (this.bulkButtons.length - 1)) / this.bulkButtons.length;
      for (let i = 0; i < this.bulkButtons.length; i++) {
        this.positionButton(
          this.bulkButtons[i],
          this.gridLeft + i * (btnW + btnGap),
          bulkY,
          btnW,
          bulkH,
          isCompact ? 12 : 14
        );
      }

      // Right Command & Telemetry Panel
      this.rightPanelX = this.rowStripLeft - 8 + leftBlockW + 16 + colGap;
      this.rightPanelW = Math.max(220, W - pad - this.rightPanelX);
      const rpX = this.rightPanelX;
      const rpW = this.rightPanelW;
      const rpY = this.gridTop - 8;
      const rpH = this.gridSize + bulkGap + bulkH + 16;

      this.consoleGraphics.fillStyle(0x11171f, 0.92);
      this.consoleGraphics.fillRoundedRect(rpX, rpY, rpW, rpH, 12);
      this.consoleGraphics.lineStyle(1.5, 0x263547, 0.95);
      this.consoleGraphics.strokeRoundedRect(rpX, rpY, rpW, rpH, 12);

      const innerPad = isCompact ? 10 : 16;
      const innerX = rpX + innerPad;
      const innerW = rpW - innerPad * 2;
      const innerH = rpH - innerPad * 2;

      // 1. Target Directive Card (32% height)
      const card1Y = rpY + innerPad;
      const card1H = Math.floor(innerH * 0.33);
      this.consoleGraphics.fillStyle(0x17202b, 0.95);
      this.consoleGraphics.fillRoundedRect(innerX, card1Y, innerW, card1H, 10);
      this.consoleGraphics.lineStyle(1.5, 0x00e676, 0.55);
      this.consoleGraphics.strokeRoundedRect(innerX, card1Y, innerW, card1H, 10);

      this.sectorText
        .setFontSize(isCompact ? 11 : 13)
        .setPosition(innerX + innerW / 2, card1Y + card1H * 0.16);
      this.targetHeaderText
        .setFontSize(isCompact ? 10 : 12)
        .setPosition(innerX + innerW / 2, card1Y + card1H * 0.32)
        .setVisible(!isCompact);
      const promptSize = Math.min(isCompact ? 26 : 40, Math.floor(innerW / 8.5));
      this.targetPromptText
        .setFontSize(promptSize)
        .setPosition(innerX + innerW / 2, card1Y + card1H * (isCompact ? 0.54 : 0.58));
      this.targetSubText
        .setFontSize(isCompact ? 11 : 13)
        .setPosition(innerX + innerW / 2, card1Y + card1H * 0.85);

      // 2. Live Telemetry & Status Card (22% height)
      const gapY = isCompact ? 6 : 10;
      const card2Y = card1Y + card1H + gapY;
      const card2H = Math.floor(innerH * 0.22);
      this.consoleGraphics.fillStyle(0x141b24, 0.95);
      this.consoleGraphics.fillRoundedRect(innerX, card2Y, innerW, card2H, 10);
      this.consoleGraphics.lineStyle(1, 0x2b3b4e, 0.9);
      this.consoleGraphics.strokeRoundedRect(innerX, card2Y, innerW, card2H, 10);

      this.telemetryCellsText
        .setFontSize(isCompact ? 14 : 18)
        .setPosition(innerX + innerW / 2, card2Y + card2H * 0.26);
      this.telemetryUnitText
        .setFontSize(isCompact ? 11 : 13)
        .setPosition(innerX + innerW / 2, card2Y + card2H * 0.54);
      this.statusBannerText
        .setFontSize(isCompact ? 11 : 12)
        .setWordWrapWidth(innerW - 14)
        .setPosition(innerX + innerW / 2, card2Y + card2H * 0.82);

      // 3. Boosters Row (24% height)
      const card3Y = card2Y + card2H + gapY;
      const card3H = Math.floor(innerH * 0.24);
      const bGap = isCompact ? 6 : 10;
      const bW = (innerW - bGap * 2) / 3;
      const iconSz = Math.min(isCompact ? 24 : 38, Math.floor(card3H * 0.46));

      this.positionButton(this.precisionBtn, innerX, card3Y, bW, card3H, isCompact ? 11 : 13, iconSz);
      this.positionButton(this.magnetBtn, innerX + bW + bGap, card3Y, bW, card3H, isCompact ? 11 : 13, iconSz);
      this.positionButton(this.fuseBtn, innerX + (bW + bGap) * 2, card3Y, bW, card3H, isCompact ? 11 : 13, iconSz);

      this.fuseBarRect = {
        x: innerX + (bW + bGap) * 2 + 8,
        y: card3Y + card3H - 10,
        w: bW - 16,
        h: 6,
      };

      // 4. Primary Engage Conduit Button (remaining height)
      const ctaY = card3Y + card3H + gapY;
      const ctaH = Math.max(40, rpY + rpH - innerPad - ctaY);
      this.positionButton(this.engageBtn, innerX, ctaY, innerW, ctaH, isCompact ? 16 : 20);
    } else {
      // PORTRAIT FALLBACK (if phone rotated vertically)
      const topCardH = Math.floor(workH * 0.17);
      const bottomH = Math.floor(workH * 0.22);
      const bulkH = 38;
      const availGridH = workH - topCardH - bottomH - bulkH - 28;
      const availGridW = W - pad * 2 - 58;
      const rawSize = Math.max(180, Math.min(availGridH, availGridW));

      this.cellPitch = Math.floor(rawSize / GRID_DIM);
      this.gridSize = this.cellPitch * GRID_DIM;
      this.cellVisualSize = Math.max(14, this.cellPitch - 3);
      this.rowStripW = Math.max(30, Math.floor(this.cellPitch * 0.95));
      this.meterW = 14;

      const totalBlockW = this.rowStripW + this.gridSize + 8 + this.meterW;
      this.rowStripLeft = Math.floor((W - totalBlockW) / 2);
      this.gridLeft = this.rowStripLeft + this.rowStripW;
      this.gridTop = workTop + topCardH + 10;
      this.meterX = this.gridLeft + this.gridSize + 8;

      // Top directive + telemetry card
      const cx = pad;
      const cw = W - pad * 2;
      this.consoleGraphics.fillStyle(0x141b24, 0.95);
      this.consoleGraphics.fillRoundedRect(cx, workTop, cw, topCardH, 10);
      this.consoleGraphics.lineStyle(1.5, 0x00e676, 0.55);
      this.consoleGraphics.strokeRoundedRect(cx, workTop, cw, topCardH, 10);

      this.sectorText.setFontSize(11).setPosition(W / 2, workTop + topCardH * 0.16);
      this.targetHeaderText.setVisible(false);
      this.targetPromptText.setFontSize(26).setPosition(W / 2, workTop + topCardH * 0.44);
      this.targetSubText.setFontSize(11).setPosition(W / 2, workTop + topCardH * 0.68);
      this.telemetryCellsText.setFontSize(13).setPosition(W * 0.3, workTop + topCardH * 0.88);
      this.telemetryUnitText.setFontSize(12).setPosition(W * 0.72, workTop + topCardH * 0.88);

      // Bulk buttons
      const bulkY = this.gridTop + this.gridSize + 8;
      const btnGap = 6;
      const btnW = (this.gridSize - btnGap * (this.bulkButtons.length - 1)) / this.bulkButtons.length;
      for (let i = 0; i < this.bulkButtons.length; i++) {
        this.positionButton(this.bulkButtons[i], this.gridLeft + i * (btnW + btnGap), bulkY, btnW, bulkH, 13);
      }

      // Bottom boosters + Engage CTA
      const botY = bulkY + bulkH + 10;
      const bGap = 8;
      const bW = (cw - bGap * 2) / 3;
      const bH = Math.min(64, Math.floor(bottomH * 0.48));
      this.positionButton(this.precisionBtn, cx, botY, bW, bH, 12, 24);
      this.positionButton(this.magnetBtn, cx + bW + bGap, botY, bW, bH, 12, 24);
      this.positionButton(this.fuseBtn, cx + (bW + bGap) * 2, botY, bW, bH, 12, 24);
      this.fuseBarRect = { x: cx + (bW + bGap) * 2 + 6, y: botY + bH - 8, w: bW - 12, h: 5 };

      this.statusBannerText
        .setFontSize(12)
        .setWordWrapWidth(cw - 16)
        .setPosition(W / 2, botY + bH + 14);

      const ctaY = botY + bH + 28;
      const ctaH = Math.max(44, H - pad - ctaY);
      this.positionButton(this.engageBtn, cx, ctaY, cw, ctaH, 17);
    }

    // Position 100 cell sprites & 10 row labels
    const cellScale = this.cellVisualSize / CELL_BODY_PX;
    for (let r = 0; r < GRID_DIM; r++) {
      this.rowLabels[r]
        .setFontSize(Math.max(10, Math.min(13, Math.floor(this.cellPitch * 0.34))))
        .setPosition(this.rowStripLeft + (this.rowStripW - 4) / 2, this.gridTop + (r + 0.5) * this.cellPitch);
      for (let c = 0; c < GRID_DIM; c++) {
        const idx = r * GRID_DIM + c;
        this.cellSprites[idx]
          .setPosition(
            this.gridLeft + (c + 0.5) * this.cellPitch,
            this.gridTop + (r + 0.5) * this.cellPitch
          )
          .setScale(cellScale);
      }
    }

    this.meterLabelTop.setPosition(this.meterX + this.meterW / 2, this.gridTop - 2);
    this.meterLabelBot.setPosition(this.meterX + this.meterW / 2, this.gridTop + this.gridSize + 2);

    // Position Title Overlay
    this.layoutTitleOverlay(W, H, isCompact);
    this.layoutEndOverlay(W, H, isCompact);

    this.refreshGridVisuals();
    this.drawFuseCooldownBar();
  }

  private layoutTitleOverlay(W: number, H: number, isCompact: boolean): void {
    this.titleBackdropZone.setSize(W, H);
    const cardW = Math.min(620, W - 32);
    const cardH = Math.min(isCompact ? 260 : 320, H - 32);
    const cx = W / 2;
    const cy = H / 2;

    this.titleBg.clear();
    this.titleBg.fillStyle(0x070a0e, 0.72);
    this.titleBg.fillRect(0, 0, W, H);
    this.titleBg.fillStyle(0x111821, 0.95);
    this.titleBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
    this.titleBg.lineStyle(2, 0x00e676, 0.85);
    this.titleBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);

    this.titleMainText
      .setFontSize(isCompact ? 28 : 42)
      .setPosition(cx, cy - cardH * 0.31);

    this.titleSubText
      .setFontSize(isCompact ? 13 : 15)
      .setWordWrapWidth(cardW - 44)
      .setPosition(cx, cy - cardH * 0.11);

    this.titleHintText
      .setFontSize(isCompact ? 11 : 13)
      .setWordWrapWidth(cardW - 44)
      .setPosition(cx, cy + cardH * 0.04);

    this.titleRecordText
      .setFontSize(isCompact ? 11 : 13)
      .setPosition(cx, cy + cardH * 0.42);

    const btnW = Math.min(280, cardW - 48);
    const btnH = isCompact ? 46 : 54;
    this.positionButton(
      this.startBtn,
      cx - btnW / 2,
      cy + cardH * 0.24 - btnH / 2,
      btnW,
      btnH,
      isCompact ? 17 : 20
    );
    this.refreshTitleRecord();
  }

  private layoutEndOverlay(W: number, H: number, isCompact: boolean): void {
    const cardW = Math.min(520, W - 32);
    const cardH = Math.min(isCompact ? 260 : 310, H - 32);
    const cx = W / 2;
    const cy = H / 2;

    this.endBg.clear();
    this.endBg.fillStyle(0x070a0e, 0.78);
    this.endBg.fillRect(0, 0, W, H);
    this.endBg.fillStyle(0x111821, 0.96);
    this.endBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
    this.endBg.lineStyle(2, 0x00e676, 0.9);
    this.endBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);

    this.endTitleText.setFontSize(isCompact ? 24 : 34).setPosition(cx, cy - cardH * 0.3);
    this.endStatsText.setFontSize(isCompact ? 14 : 17).setPosition(cx, cy - cardH * 0.02);

    const btnW = Math.min(260, cardW - 48);
    const btnH = isCompact ? 46 : 52;
    this.positionButton(
      this.restartBtn,
      cx - btnW / 2,
      cy + cardH * 0.3 - btnH / 2,
      btnW,
      btnH,
      isCompact ? 16 : 19
    );
  }

  private registerWindowHandle(): void {
    const scene = this;
    window.game = {
      get state(): GameStateSnapshot {
        const ch = scene.currentChallenge();
        return {
          screen: scene.screen,
          score: scene.score,
          highScore: scene.records.highScore,
          lives: scene.lives,
          streak: scene.streak,
          conduitIndex: scene.conduitIndex,
          totalConduits: CONDUIT_CHALLENGES.length,
          targetCells: ch.targetCells,
          chargedCells: scene.chargedCount,
          breakerTripped: scene.breakerTripped,
          fuseCooldown: Number(scene.fuseCooldown.toFixed(2)),
          precisionActive: scene.precisionTimer > 0,
          precisionCharges: scene.precisionCharges,
          magnetCharges: scene.magnetCharges,
          victory: scene.victory,
          player: {
            x: scene.cursorCol,
            y: scene.cursorRow,
            cursorRow: scene.cursorRow,
            cursorCol: scene.cursorCol,
          },
        };
      },
      sim(seconds: number) {
        scene.sim(seconds);
      },
      pause() {
        scene.paused = true;
      },
      resume() {
        scene.paused = false;
      },
      startGame() {
        scene.startRun();
      },
      engageConduit() {
        scene.engageConduit();
      },
      setChargeCount(count: number) {
        const clamped = Phaser.Math.Clamp(Math.floor(count), 0, TOTAL_CELLS);
        scene.cells.fill(false);
        for (let i = 0; i < clamped; i++) {
          scene.cells[i] = true;
        }
        scene.chargedCount = clamped;
        scene.updateTelemetryUI();
        scene.refreshGridVisuals();
      },
    };
  }
}
