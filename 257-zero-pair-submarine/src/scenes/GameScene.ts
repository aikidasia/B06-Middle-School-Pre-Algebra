import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  GateChoice,
  MathMission,
  SaveData,
  ScreenState,
  GameStateSnapshot,
} from '../types';
import { buildExpeditionMissions, formatElevation, TOTAL_MISSIONS } from '../math/missions';
import { soundManager } from '../audio/soundManager';
import { UiOverlay } from '../ui/overlay';

const MIN_ELEV = -30;
const MAX_ELEV = 30;
const SONAR_COOLDOWN_SEC = 5.0;
const MAX_LIVES = 3;

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  missionsCompletedTotal: 0,
};

interface ActiveBeacon {
  sprite: Phaser.GameObjects.Image;
  badgeBg: Phaser.GameObjects.Graphics;
  badgeText: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Graphics;
  x: number;
  elevation: number;
  isPrimary: boolean;
  isCorrect: boolean;
  label: string;
  resolved: boolean;
}

interface ActiveGateColumn {
  x: number;
  mission: MathMission;
  resolved: boolean;
  choices: Array<GateChoice & {
    badgeText: Phaser.GameObjects.Text;
    markerSprite: Phaser.GameObjects.Image;
  }>;
  graphics: Phaser.GameObjects.Graphics;
}

interface ActiveObstacle {
  sprite: Phaser.GameObjects.Image;
  x: number;
  elevation: number;
  radius: number;
  rotSpeed: number;
  destroyed: boolean;
}

interface ActiveTreasure {
  sprite: Phaser.GameObjects.Image;
  cloakRing: Phaser.GameObjects.Graphics;
  labelText: Phaser.GameObjects.Text;
  x: number;
  elevation: number;
  revealed: boolean;
  collected: boolean;
}

interface ActivePlume {
  x: number;
  width: number;
  topElevation: number; // rises from -30 up to topElevation
  phase: number;
  graphics: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
}

interface SonarWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export class GameScene extends Phaser.Scene {
  private overlay!: UiOverlay;
  private saveData: SaveData = { ...DEFAULT_SAVE };
  private unsubscribeAutoSave: (() => void) | null = null;

  // Layout dimensions (updated on create + resize)
  private viewW = 1280;
  private viewH = 720;
  private playTopY = 96;
  private playBottomY = 696;
  private playLeftX = 94;
  private gaugeX = 48;
  private subX = 280;

  // Background layers
  private bgOcean!: Phaser.GameObjects.TileSprite;
  private bgCanyon!: Phaser.GameObjects.TileSprite;
  private worldOverlayGfx!: Phaser.GameObjects.Graphics;
  private surfaceLabel!: Phaser.GameObjects.Text;

  // Submarine
  private subSprite!: Phaser.GameObjects.Image;
  private subShieldGfx!: Phaser.GameObjects.Graphics;
  private subElevation = 0; // in meters (-30 to +30)
  private subVelElev = 0;   // meters per second
  private subInvulnTimer = 0;
  private subSpeedMult = 1.0;
  private prevAboveWater = false;

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyS!: Phaser.Input.Keyboard.Key;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;
  private pointerActive = false;
  private pointerTargetElev = 0;
  private touchGuideGfx!: Phaser.GameObjects.Graphics;

  // Game state
  private screenState: ScreenState = 'title';
  private isPaused = false;
  private score = 0;
  private lives = MAX_LIVES;
  private shieldActive = true;
  private streak = 0;
  private bestStreak = 0;
  private streakTowardShield = 0;
  private sonarCooldown = 0;
  private elapsedTime = 0;
  private scrollSpeed = 165; // px/sec

  // Missions
  private missions: MathMission[] = [];
  private missionIndex = 0;
  private currentMission: MathMission | null = null;
  private zeroPairLocked = false;
  private missionSpawnTimer = 0;

  // Active world entities
  private beacons: ActiveBeacon[] = [];
  private gateColumn: ActiveGateColumn | null = null;
  private obstacles: ActiveObstacle[] = [];
  private treasures: ActiveTreasure[] = [];
  private plumes: ActivePlume[] = [];
  private sonarWaves: SonarWave[] = [];
  private fxGfx!: Phaser.GameObjects.Graphics;
  private ambientTimer = 0;
  private bubbleTimer = 0;
  private plumeSoundTimer = 0;

  // Canvas HUD (Depth Gauge + Top Bar + Mission Banner)
  private hudGfx!: Phaser.GameObjects.Graphics;
  private hudPointerGfx!: Phaser.GameObjects.Graphics;
  private gaugeTicks: Phaser.GameObjects.Text[] = [];
  private subDepthLabel!: Phaser.GameObjects.Text;
  private hudScoreText!: Phaser.GameObjects.Text;
  private hudHullText!: Phaser.GameObjects.Text;
  private hudShieldText!: Phaser.GameObjects.Text;
  private hudMissionCountText!: Phaser.GameObjects.Text;
  private missionBannerText!: Phaser.GameObjects.Text;
  private missionSubText!: Phaser.GameObjects.Text;
  private feedbackText!: Phaser.GameObjects.Text;
  private feedbackTimer = 0;
  private mirrorHighlightTimer = 0;
  private mirrorElevA = 0;
  private mirrorElevB = 0;

  private boundResizeHandler!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    // Reset per-run state cleanly
    this.screenState = 'title';
    this.isPaused = false;
    this.beacons = [];
    this.gateColumn = null;
    this.obstacles = [];
    this.treasures = [];
    this.plumes = [];
    this.sonarWaves = [];
    this.gaugeTicks = [];
    this.subElevation = 0;
    this.subVelElev = 0;
    this.pointerActive = false;
    this.pointerTargetElev = 0;
    this.elapsedTime = 0;

    this.viewW = this.scale.width || window.innerWidth;
    this.viewH = this.scale.height || window.innerHeight;

    // 1. Background parallax layers
    this.bgOcean = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'bg_ocean').setOrigin(0, 0).setDepth(0);
    this.bgCanyon = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'bg_canyon').setOrigin(0, 0).setDepth(1).setAlpha(0.88);

    // 2. World gridlines, 0m sea level wave, and atmospheric overlays
    this.worldOverlayGfx = this.add.graphics().setDepth(2);
    this.surfaceLabel = this.add.text(0, 0, '0m SEA LEVEL', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#a5f3fc',
      stroke: '#021324',
      strokeThickness: 3,
    }).setOrigin(1, 1).setDepth(3).setAlpha(0.85);

    // 3. FX layer (sonar waves, particles, splash)
    this.fxGfx = this.add.graphics().setDepth(12);
    this.touchGuideGfx = this.add.graphics().setDepth(11);

    // 4. Submarine & Reinforced Hull Shield aura (origin centered on core hull body in 512x256 texture)
    this.subSprite = this.add.image(this.subX, this.elevToY(0), 'submarine')
      .setOrigin(268 / 512, 168 / 256)
      .setDepth(10);
    this.subShieldGfx = this.add.graphics().setDepth(11);

    // 5. Canvas HUD (Vertical Number-Line Depth Gauge + Top Telemetry + Mission Banner)
    this.hudGfx = this.add.graphics().setDepth(20);
    this.hudPointerGfx = this.add.graphics().setDepth(23);
    this.createHudTexts();

    // 6. Keyboard & Pointer Input
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
      this.keySpace.on('down', () => {
        if (this.screenState === 'playing' && !this.isPaused) {
          soundManager.unlockAndStartBgm();
          this.triggerSonar();
        }
      });
    }

    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing' || this.isPaused) return;
      soundManager.unlockAndStartBgm();
      this.pointerActive = true;
      this.pointerTargetElev = this.yToElev(ptr.y);
    });
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (!this.pointerActive || this.screenState !== 'playing' || this.isPaused) return;
      this.pointerTargetElev = this.yToElev(ptr.y);
    });
    this.input.on('pointerup', () => {
      this.pointerActive = false;
    });

    // 7. Layout initially & listen for resize
    this.layoutScene(this.viewW, this.viewH);
    this.boundResizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundResizeHandler);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.boundResizeHandler);
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
    });

    // 8. Wire HTML Overlay
    this.overlay = new UiOverlay({
      onStart: () => this.startNewRun(),
      onRestart: () => this.startNewRun(),
      onMainMenu: () => this.returnToTitle(),
      onSonar: () => this.triggerSonar(),
      onPauseChange: (paused) => {
        this.isPaused = paused;
      },
    });

    // 9. Hydrate saved high score
    void this.hydrateSave();

    // 10. Expose deterministic window.game handle
    this.registerWindowGame();
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SaveData>>('zero_pair_sub_save', DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        this.saveData = {
          schemaVersion: 1,
          highScore: Number.isFinite(loaded.highScore) ? loaded.highScore! : 0,
          bestStreak: Number.isFinite(loaded.bestStreak) ? loaded.bestStreak! : 0,
          missionsCompletedTotal: Number.isFinite(loaded.missionsCompletedTotal)
            ? loaded.missionsCompletedTotal!
            : 0,
        };
      }
    } catch {
      this.saveData = { ...DEFAULT_SAVE };
    }
    this.overlay.setReady(this.saveData.highScore);

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        zero_pair_sub_save: {
          ...this.saveData,
          highScore: Math.max(this.saveData.highScore, this.score),
          bestStreak: Math.max(this.saveData.bestStreak, this.bestStreak),
        },
      }),
      { intervalMs: 12000 },
    );
  }

  private persistProgress(): void {
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.bestStreak);
    void saveState('zero_pair_sub_save', this.saveData);
  }

  private createHudTexts(): void {
    // Vertical number-line tick labels (+30 down to -30 every 5m)
    for (let e = MAX_ELEV; e >= MIN_ELEV; e -= 5) {
      const txt = this.add.text(0, 0, e === 0 ? '0m' : e > 0 ? `+${e}` : `−${Math.abs(e)}`, {
        fontFamily: '"Space Mono", monospace',
        fontSize: e === 0 ? '13px' : '11px',
        fontStyle: 'bold',
        color: e === 0 ? '#67e8f9' : e > 0 ? '#6ee7b7' : '#93c5fd',
        stroke: '#021222',
        strokeThickness: 3,
      }).setOrigin(1, 0.5).setDepth(22);
      txt.setData('elev', e);
      this.gaugeTicks.push(txt);
    }

    // Live submarine elevation readout badge on the depth gauge
    this.subDepthLabel = this.add.text(0, 0, '0m', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#031522',
    }).setOrigin(0.5, 0.5).setDepth(24);

    // Top telemetry strip
    this.hudScoreText = this.add.text(0, 0, 'SCORE 0  |  STREAK 0x', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#e6fbff',
      stroke: '#031222',
      strokeThickness: 3,
    }).setOrigin(0, 0.5).setDepth(22);

    this.hudHullText = this.add.text(0, 0, 'HULL ●●●', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#34d399',
      stroke: '#031222',
      strokeThickness: 3,
    }).setOrigin(0, 0.5).setDepth(22);

    this.hudShieldText = this.add.text(0, 0, 'SHIELD READY', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#fde68a',
      stroke: '#031222',
      strokeThickness: 3,
    }).setOrigin(0, 0.5).setDepth(22);

    this.hudMissionCountText = this.add.text(0, 0, 'MISSION 1/10', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#7dd3fc',
      stroke: '#031222',
      strokeThickness: 3,
    }).setOrigin(1, 0.5).setDepth(22);

    // Center Mission Prompt Banner
    this.missionBannerText = this.add.text(0, 0, '', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#021120',
      strokeThickness: 4,
      align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(23);

    this.missionSubText = this.add.text(0, 0, '', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '13px',
      color: '#a5f3fc',
      stroke: '#021120',
      strokeThickness: 3,
      align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(23);

    // Floating Math Feedback Banner (center-bottom)
    this.feedbackText = this.add.text(0, 0, '', {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#6ee7b7',
      stroke: '#021120',
      strokeThickness: 4,
      align: 'center',
    }).setOrigin(0.5, 0.5).setDepth(25).setAlpha(0);
  }

  private layoutScene(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);

    const compact = this.viewH < 460 || this.viewW < 760;
    this.playTopY = compact ? 86 : 114;
    this.playBottomY = this.viewH - (compact ? 18 : 26);
    this.gaugeX = compact ? 46 : 58;
    this.playLeftX = this.gaugeX + (compact ? 26 : 34);
    this.subX = Math.max(this.playLeftX + 76, this.viewW * 0.24);

    // Scale backgrounds smoothly to fill viewport with 0m horizon aligned to playfield center
    const centerY = this.elevToY(0);
    this.bgOcean.setPosition(0, 0).setSize(this.viewW, this.viewH);
    const oceanScale = Math.max(this.viewH / 1024, this.viewW / 2048);
    this.bgOcean.setTileScale(oceanScale, oceanScale);
    // Align ocean horizon (center of 1024px image) with centerY
    this.bgOcean.tilePositionY = 512 - centerY / oceanScale;

    this.bgCanyon.setPosition(0, 0).setSize(this.viewW, this.viewH);
    const canyonScale = Math.max(this.viewH / 1024, 0.55);
    this.bgCanyon.setTileScale(canyonScale, canyonScale);
    this.bgCanyon.tilePositionY = 1024 - this.viewH / canyonScale;

    // Scale submarine proportionally to playfield height
    const playH = this.playBottomY - this.playTopY;
    // Base submarine body is 110px tall inside 512x256 texture
    const targetSubBodyH = Phaser.Math.Clamp(playH * 0.088, 34, 54);
    const subScale = targetSubBodyH / 110;
    this.subSprite.setScale(subScale);
    this.subSprite.setPosition(this.subX, this.elevToY(this.subElevation));

    this.surfaceLabel.setPosition(this.viewW - 18, centerY - 5);

    // Position HUD texts cleanly clear of top-left host Play menu (x >= 66) and top-right buttons (x <= viewW - 128)
    const topRowY = compact ? 18 : 24;
    const leftSafeX = compact ? 64 : 74;
    const rightSafeX = this.viewW - 134;

    this.hudScoreText.setFontSize(compact ? 12 : 14).setPosition(leftSafeX, topRowY);
    this.hudHullText.setFontSize(compact ? 12 : 14).setPosition(leftSafeX + (compact ? 185 : 230), topRowY);
    this.hudShieldText.setFontSize(compact ? 11 : 13).setPosition(leftSafeX + (compact ? 290 : 355), topRowY);
    this.hudMissionCountText.setFontSize(compact ? 12 : 13).setPosition(rightSafeX, topRowY);

    // Mission banner centered cleanly between depth gauge and top-right SFX/? buttons
    const bannerCenterX = (this.playLeftX + (this.viewW - 126)) * 0.5;
    this.missionBannerText
      .setFontSize(compact ? 14 : 18)
      .setPosition(bannerCenterX, compact ? 47 : 62);
    this.missionSubText
      .setFontSize(compact ? 11 : 13)
      .setPosition(bannerCenterX, compact ? 66 : 86);

    this.feedbackText
      .setFontSize(compact ? 14 : 18)
      .setPosition(bannerCenterX, this.viewH - (compact ? 28 : 42));

    // Position vertical depth gauge tick labels
    for (const tick of this.gaugeTicks) {
      const elev = tick.getData('elev') as number;
      tick.setPosition(this.gaugeX - 8, this.elevToY(elev));
    }
  }

  private elevToY(elev: number): number {
    const t = (MAX_ELEV - elev) / (MAX_ELEV - MIN_ELEV);
    return this.playTopY + t * (this.playBottomY - this.playTopY);
  }

  private yToElev(y: number): number {
    const t = Phaser.Math.Clamp((y - this.playTopY) / Math.max(1, this.playBottomY - this.playTopY), 0, 1);
    return MAX_ELEV - t * (MAX_ELEV - MIN_ELEV);
  }

  public startNewRun(): void {
    this.clearWorldEntities();
    this.screenState = 'playing';
    this.isPaused = false;
    this.score = 0;
    this.lives = MAX_LIVES;
    this.shieldActive = true;
    this.streak = 0;
    this.bestStreak = 0;
    this.streakTowardShield = 0;
    this.sonarCooldown = 0;
    this.subElevation = 0;
    this.subVelElev = 0;
    this.subInvulnTimer = 0;
    this.subSpeedMult = 1.0;
    this.feedbackTimer = 0;
    this.mirrorHighlightTimer = 0;

    this.missions = buildExpeditionMissions();
    this.missionIndex = 0;
    this.currentMission = null;
    this.zeroPairLocked = false;
    this.missionSpawnTimer = 0.6;

    this.overlay.showPlaying();
    this.overlay.updateSonarButton(0);
    this.advanceToNextMission();
  }

  private returnToTitle(): void {
    this.clearWorldEntities();
    this.screenState = 'title';
    this.isPaused = false;
    this.currentMission = null;
    this.missionBannerText.setText('');
    this.missionSubText.setText('');
    this.overlay.showTitle(this.saveData.highScore);
  }

  private clearWorldEntities(): void {
    for (const b of this.beacons) {
      b.sprite.destroy();
      b.badgeBg.destroy();
      b.badgeText.destroy();
      b.ring.destroy();
    }
    this.beacons = [];

    if (this.gateColumn) {
      this.gateColumn.graphics.destroy();
      for (const c of this.gateColumn.choices) {
        c.badgeText.destroy();
        c.markerSprite.destroy();
      }
      this.gateColumn = null;
    }

    for (const o of this.obstacles) o.sprite.destroy();
    this.obstacles = [];

    for (const t of this.treasures) {
      t.sprite.destroy();
      t.cloakRing.destroy();
      t.labelText.destroy();
    }
    this.treasures = [];

    for (const p of this.plumes) {
      p.graphics.destroy();
      p.label.destroy();
    }
    this.plumes = [];

    this.sonarWaves = [];
  }

  private advanceToNextMission(): void {
    if (this.missionIndex >= this.missions.length) {
      this.endRun(true);
      return;
    }
    this.currentMission = this.missions[this.missionIndex];
    this.zeroPairLocked = false;
    this.missionBannerText.setText(this.currentMission.prompt);
    this.missionSubText.setText(this.currentMission.subPrompt);
    this.missionSpawnTimer = 1.1;

    // Spawn an ambient thermal plume + obstacle or hidden treasure ahead so the ocean feels alive
    this.spawnThermalPlume(this.viewW + 220);
    if (this.missionIndex % 2 === 0) {
      this.spawnCloakedTreasure(this.viewW + 170);
    } else {
      this.spawnObstacle(this.viewW + 160);
    }
  }

  private spawnMissionEncounter(): void {
    if (!this.currentMission) return;
    const m = this.currentMission;

    if (m.kind === 'zero-pair' && !this.zeroPairLocked && m.firstElevation !== undefined) {
      // Phase 1: Spawn the primary beacon to survey
      this.spawnBeacon(this.viewW + 120, m.firstElevation, formatElevation(m.firstElevation), true, true);
      return;
    }

    // Spawn the 3-choice Canyon Sonar Gate (or 3 opposite-pair candidate beacons)
    this.spawnGateColumn(this.viewW + 160, m);
  }

  private spawnBeacon(
    x: number,
    elevation: number,
    label: string,
    isPrimary: boolean,
    isCorrect: boolean,
  ): void {
    const texKey = elevation >= 0 ? 'beacon_peak' : 'beacon_vent';
    const y = this.elevToY(elevation);
    const sprite = this.add.image(x, y, texKey).setDepth(8).setScale(0.24);
    const ring = this.add.graphics().setDepth(7);
    const badgeBg = this.add.graphics().setDepth(13);
    const badgeText = this.add.text(x, y - 34, label, {
      fontFamily: '"Space Mono", monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#021222',
      strokeThickness: 3,
    }).setOrigin(0.5, 0.5).setDepth(14);

    this.beacons.push({
      sprite,
      badgeBg,
      badgeText,
      ring,
      x,
      elevation,
      isPrimary,
      isCorrect,
      label,
      resolved: false,
    });
  }

  private spawnGateColumn(x: number, mission: MathMission): void {
    const graphics = this.add.graphics().setDepth(7);
    const choices = mission.choices.map((c) => {
      const y = this.elevToY(c.elevation);
      const texKey = c.elevation >= 0 ? 'beacon_peak' : 'beacon_vent';
      const markerSprite = this.add.image(x, y, texKey).setDepth(8).setScale(0.2);
      const badgeText = this.add.text(x, y - 30, c.label, {
        fontFamily: '"Space Mono", monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#021324',
        strokeThickness: 4,
      }).setOrigin(0.5, 0.5).setDepth(14);
      return {
        ...c,
        badgeText,
        markerSprite,
      };
    });

    this.gateColumn = {
      x,
      mission,
      resolved: false,
      choices,
      graphics,
    };
  }

  private spawnObstacle(x: number): void {
    const elev = Phaser.Math.Between(-24, 18);
    // Avoid spawning right on 0m
    const safeElev = Math.abs(elev) < 3 ? -8 : elev;
    const sprite = this.add.image(x, this.elevToY(safeElev), 'debris').setDepth(9).setScale(0.2);
    this.obstacles.push({
      sprite,
      x,
      elevation: safeElev,
      radius: 23,
      rotSpeed: Phaser.Math.FloatBetween(-0.7, 0.7),
      destroyed: false,
    });
  }

  private spawnCloakedTreasure(x: number): void {
    const elev = Phaser.Math.Between(-24, -6);
    const y = this.elevToY(elev);
    const sprite = this.add.image(x, y, 'treasure').setDepth(9).setScale(0.2).setAlpha(0.18);
    const cloakRing = this.add.graphics().setDepth(8);
    const labelText = this.add.text(x, y - 28, 'SONAR?', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#67e8f9',
      stroke: '#021222',
      strokeThickness: 3,
    }).setOrigin(0.5, 0.5).setDepth(13);

    this.treasures.push({
      sprite,
      cloakRing,
      labelText,
      x,
      elevation: elev,
      revealed: false,
      collected: false,
    });
  }

  private spawnThermalPlume(x: number): void {
    const topElevation = Phaser.Math.Between(-6, -2);
    const graphics = this.add.graphics().setDepth(6);
    const label = this.add.text(x, this.playBottomY - 12, '▲ PLUME', {
      fontFamily: '"Space Mono", monospace',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#fdba74',
      stroke: '#021222',
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(7);

    this.plumes.push({
      x,
      width: 68,
      topElevation,
      phase: Math.random() * Math.PI * 2,
      graphics,
      label,
    });
  }

  public triggerSonar(): void {
    if (this.screenState !== 'playing' || this.isPaused) return;
    if (this.sonarCooldown > 0.05) return;

    this.sonarCooldown = SONAR_COOLDOWN_SEC;
    this.overlay.updateSonarButton(this.sonarCooldown);
    soundManager.play('sonar', { volume: 0.85 });

    this.sonarWaves.push({
      x: this.subSprite.x,
      y: this.subSprite.y,
      radius: 24,
      maxRadius: Math.max(360, this.viewW * 0.42),
      alpha: 0.95,
    });

    if (navigator.vibrate) {
      try {
        navigator.vibrate(18);
      } catch {
        // ignore
      }
    }
  }

  private showFeedback(text: string, color: string): void {
    this.feedbackText.setText(text).setColor(color).setAlpha(1);
    this.feedbackTimer = 2.6;
  }

  private absorbOrDamageHull(reason: string): void {
    if (this.subInvulnTimer > 0) return;
    this.subInvulnTimer = 1.4;
    this.streak = 0;
    this.streakTowardShield = 0;

    if (this.shieldActive) {
      this.shieldActive = false;
      soundManager.play('shield_hit', { volume: 0.85 });
      this.cameras.main.shake(180, 0.006);
      this.showFeedback(`REINFORCED HULL ABSORBED HIT! ${reason}`, '#fde68a');
    } else {
      this.lives = Math.max(0, this.lives - 1);
      soundManager.play('hull_hit', { volume: 0.9 });
      this.cameras.main.shake(260, 0.011);
      this.subSprite.setTint(0xff5566).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(180, () => {
        if (this.subSprite && this.subSprite.active) {
          this.subSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      });
      this.showFeedback(`HULL IMPACT! ${reason}`, '#fca5a5');

      if (this.lives <= 0) {
        this.endRun(false);
      }
    }

    if (navigator.vibrate) {
      try {
        navigator.vibrate(30);
      } catch {
        // ignore
      }
    }
  }

  private endRun(victory: boolean): void {
    this.screenState = victory ? 'victory' : 'gameover';
    this.saveData.missionsCompletedTotal += this.missionIndex;
    this.persistProgress();
    this.overlay.showEnd({
      victory,
      score: this.score,
      highScore: this.saveData.highScore,
      bestStreak: this.bestStreak,
      missionsDone: this.missionIndex,
      totalMissions: TOTAL_MISSIONS,
    });
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (!this.isPaused) {
      this.stepSimulation(dt);
    }
  }

  public stepSimulation(dt: number): void {
    this.elapsedTime += dt;

    // Scroll parallax ocean & canyons
    const activeSpeed = this.screenState === 'playing' ? this.scrollSpeed * this.subSpeedMult : 65;
    this.bgOcean.tilePositionX += activeSpeed * 0.24 * dt;
    this.bgCanyon.tilePositionX += activeSpeed * 0.62 * dt;

    if (this.screenState !== 'playing') {
      // Gentle living attract-mode bobbing around 0m sea level
      this.subElevation = Math.sin(this.elapsedTime * 1.1) * 5.5;
      this.subSprite.setPosition(this.subX, this.elevToY(this.subElevation));
      this.subSprite.setRotation(Math.cos(this.elapsedTime * 1.1) * 0.06);
      this.drawWorldOverlay();
      this.drawSubShield();
      this.drawHud();
      return;
    }

    // 1. Read Depth-Buoyancy Controls (Keyboard + Touch/Pointer + Hardware Gamepad)
    let elevInput = 0;
    let speedInput = 0;

    if (this.cursors?.up?.isDown || this.keyW?.isDown) elevInput += 1;
    if (this.cursors?.down?.isDown || this.keyS?.isDown) elevInput -= 1;
    if (this.cursors?.right?.isDown || this.keyD?.isDown) speedInput += 1;
    if (this.cursors?.left?.isDown || this.keyA?.isDown) speedInput -= 1;

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const pad of pads) {
      if (!pad) continue;
      const axisY = pad.axes[1] ?? 0;
      const axisX = pad.axes[0] ?? 0;
      if (Math.abs(axisY) > 0.18) elevInput -= axisY;
      if (pad.buttons[12]?.pressed) elevInput += 1;
      if (pad.buttons[13]?.pressed) elevInput -= 1;
      if (Math.abs(axisX) > 0.18) speedInput += axisX;
      if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed || pad.buttons[5]?.pressed) {
        this.triggerSonar();
      }
      break;
    }

    // Direct touch/pointer vertical steering
    if (this.pointerActive) {
      const diff = this.pointerTargetElev - this.subElevation;
      elevInput = Phaser.Math.Clamp(diff * 0.28, -1.25, 1.25);
    }

    // Smooth buoyancy physics (meters/sec)
    const buoyancyAccel = 46;
    const drag = 3.2;
    this.subVelElev += elevInput * buoyancyAccel * dt;
    this.subVelElev -= this.subVelElev * drag * dt;

    // Thermal Plume upward push!
    let inPlume = false;
    for (const p of this.plumes) {
      const withinX = Math.abs(this.subSprite.x - p.x) < p.width * 0.55;
      const withinElev = this.subElevation <= p.topElevation + 2;
      if (withinX && withinElev) {
        inPlume = true;
        this.subVelElev += 36 * dt; // strong upward superheated push!
      }
    }
    if (inPlume) {
      this.plumeSoundTimer -= dt;
      if (this.plumeSoundTimer <= 0) {
        soundManager.play('plume', { volume: 0.48, minGapMs: 320 });
        this.plumeSoundTimer = 0.45;
      }
    }

    this.subElevation += this.subVelElev * dt;
    if (this.subElevation > MAX_ELEV) {
      this.subElevation = MAX_ELEV;
      this.subVelElev = Math.min(0, this.subVelElev);
    } else if (this.subElevation < MIN_ELEV) {
      this.subElevation = MIN_ELEV;
      this.subVelElev = Math.max(0, this.subVelElev);
    }

    // Speed adjustment (A/D or Left/Right)
    const targetSpeedMult = Phaser.Math.Clamp(1.0 + speedInput * 0.38, 0.68, 1.42);
    this.subSpeedMult = Phaser.Math.Linear(this.subSpeedMult, targetSpeedMult, Math.min(1, dt * 6));

    // Update submarine sprite transform
    const subY = this.elevToY(this.subElevation);
    this.subSprite.setPosition(this.subX, subY);
    const targetRot = Phaser.Math.Clamp(-this.subVelElev * 0.018, -0.28, 0.28);
    this.subSprite.setRotation(Phaser.Math.Linear(this.subSprite.rotation, targetRot, Math.min(1, dt * 10)));

    // Waterline breach bubble SFX
    const aboveWater = this.subElevation > 0;
    if (aboveWater !== this.prevAboveWater) {
      soundManager.play('bubble', { volume: 0.55, jitter: 0.12 });
      this.prevAboveWater = aboveWater;
    }

    // Subtle buoyancy bubble SFX when actively climbing/diving underwater
    if (Math.abs(elevInput) > 0.25 && this.subElevation < 0) {
      this.bubbleTimer -= dt;
      if (this.bubbleTimer <= 0) {
        soundManager.play('bubble', { volume: 0.22, rate: 0.9 + Math.random() * 0.25, minGapMs: 260 });
        this.bubbleTimer = 0.34;
      }
    }

    // Cooldowns & timers
    if (this.subInvulnTimer > 0) {
      this.subInvulnTimer = Math.max(0, this.subInvulnTimer - dt);
      this.subSprite.setAlpha(Math.sin(this.elapsedTime * 28) > 0 ? 1 : 0.45);
    } else {
      this.subSprite.setAlpha(1);
    }

    if (this.sonarCooldown > 0) {
      this.sonarCooldown = Math.max(0, this.sonarCooldown - dt);
      this.overlay.updateSonarButton(this.sonarCooldown);
    }

    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer < 0.5) {
        this.feedbackText.setAlpha(this.feedbackTimer * 2);
      }
    }

    if (this.mirrorHighlightTimer > 0) {
      this.mirrorHighlightTimer = Math.max(0, this.mirrorHighlightTimer - dt);
    }

    // 2. Mission Encounter Spawner
    if (this.currentMission && !this.gateColumn && this.beacons.length === 0) {
      this.missionSpawnTimer -= dt;
      if (this.missionSpawnTimer <= 0) {
        this.spawnMissionEncounter();
      }
    }

    // Ambient hazards spawner
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 3.8;
      if (this.obstacles.length < 2) {
        this.spawnObstacle(this.viewW + 100);
      }
    }

    // 3. Update Entities
    this.updateBeacons(activeSpeed, dt);
    this.updateGateColumn(activeSpeed, dt);
    this.updateObstacles(activeSpeed, dt);
    this.updateTreasures(activeSpeed, dt);
    this.updatePlumes(activeSpeed, dt);
    this.updateSonarWaves(dt);

    // 4. Render crisp canvas layers
    this.drawWorldOverlay();
    this.drawSubShield();
    this.drawTouchGuide();
    this.drawHud();
  }

  private updateBeacons(speed: number, dt: number): void {
    for (let i = this.beacons.length - 1; i >= 0; i--) {
      const b = this.beacons[i];
      b.x -= speed * dt;
      const y = this.elevToY(b.elevation);
      const bob = Math.sin(this.elapsedTime * 3 + i) * 4;
      b.sprite.setPosition(b.x, y + bob);
      b.badgeText.setPosition(b.x, y + bob - 38);

      // Draw luminous beacon halo & badge backing
      b.ring.clear();
      const pulse = 26 + Math.sin(this.elapsedTime * 5) * 4;
      b.ring.lineStyle(2.5, b.elevation >= 0 ? 0x34d399 : 0x38bdf8, 0.8);
      b.ring.strokeCircle(b.x, y + bob, pulse);

      b.badgeBg.clear();
      b.badgeBg.fillStyle(0x03182b, 0.88);
      b.badgeBg.lineStyle(1.5, b.elevation >= 0 ? 0x34d399 : 0x38bdf8, 0.9);
      b.badgeBg.fillRoundedRect(b.x - 32, y + bob - 50, 64, 24, 6);
      b.badgeBg.strokeRoundedRect(b.x - 32, y + bob - 50, 64, 24, 6);

      // Check survey contact
      if (!b.resolved) {
        const dist = Phaser.Math.Distance.Between(this.subSprite.x, this.subSprite.y, b.x, y);
        if (dist < 54) {
          b.resolved = true;
          this.onPrimaryBeaconSurveyed(b.elevation, true);
        } else if (b.x < this.subSprite.x - 65) {
          // Passed by -> remote sonar scan so Zero-Pair phase 2 still launches smoothly
          b.resolved = true;
          this.onPrimaryBeaconSurveyed(b.elevation, false);
        }
      }

      if (b.x < -90 || (b.resolved && b.x < this.subSprite.x - 10)) {
        b.sprite.destroy();
        b.badgeBg.destroy();
        b.badgeText.destroy();
        b.ring.destroy();
        this.beacons.splice(i, 1);
      }
    }
  }

  private onPrimaryBeaconSurveyed(elev: number, directHit: boolean): void {
    this.zeroPairLocked = true;
    soundManager.play('waypoint', { volume: 0.8 });
    if (directHit) {
      this.score += 100;
      this.showFeedback(`WAYPOINT ${formatElevation(elev)} SURVEYED (+100)! Now match its opposite!`, '#67e8f9');
    } else {
      this.score += 25;
      this.showFeedback(`REMOTE SCAN ${formatElevation(elev)} (+25)! Now fly to its opposite!`, '#7dd3fc');
    }
    if (this.currentMission) {
      this.missionBannerText.setText(`ZERO-PAIR LOCKED: Match the opposite of ${formatElevation(elev)}!`);
      this.missionSubText.setText(`Same distance (${Math.abs(elev)}m) on the opposite side of 0m`);
    }
    this.missionSpawnTimer = 0.7;
  }

  private updateGateColumn(speed: number, dt: number): void {
    const g = this.gateColumn;
    if (!g) return;

    g.x -= speed * dt;
    g.graphics.clear();

    const playH = this.playBottomY - this.playTopY;
    const gateHalfH = Math.max(28, playH * 0.088);

    // Draw vertical translucent sonar curtain line
    g.graphics.lineStyle(2, 0x22d3ee, 0.35);
    g.graphics.lineBetween(g.x, this.playTopY, g.x, this.playBottomY);

    // Draw each of the 3 passage portals
    for (const c of g.choices) {
      const cy = this.elevToY(c.elevation);
      c.markerSprite.setPosition(g.x, cy);
      c.badgeText.setPosition(g.x, cy - gateHalfH - 12);

      const portalColor = g.resolved
        ? c.isCorrect
          ? 0x34d399
          : 0xf87171
        : 0x38bdf8;

      // Glowing portal arch
      g.graphics.fillStyle(portalColor, 0.15);
      g.graphics.fillRoundedRect(g.x - 24, cy - gateHalfH, 48, gateHalfH * 2, 12);
      g.graphics.lineStyle(2.5, portalColor, 0.9);
      g.graphics.strokeRoundedRect(g.x - 24, cy - gateHalfH, 48, gateHalfH * 2, 12);

      // Badge pill backing
      g.graphics.fillStyle(0x03182b, 0.92);
      g.graphics.lineStyle(1.5, portalColor, 0.95);
      g.graphics.fillRoundedRect(g.x - 36, cy - gateHalfH - 25, 72, 26, 7);
      g.graphics.strokeRoundedRect(g.x - 36, cy - gateHalfH - 25, 72, 26, 7);
    }

    // Evaluate gate crossing
    if (!g.resolved && g.x <= this.subSprite.x + 12) {
      g.resolved = true;
      let bestChoice = g.choices[0];
      let bestDist = Infinity;
      for (const c of g.choices) {
        const dy = Math.abs(this.subSprite.y - this.elevToY(c.elevation));
        if (dy < bestDist) {
          bestDist = dy;
          bestChoice = c;
        }
      }

      const aligned = bestDist <= gateHalfH + 22;
      if (aligned && bestChoice.isCorrect) {
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        this.streakTowardShield += 1;
        const pts = 250 + (this.streak - 1) * 50;
        this.score += pts;

        if (g.mission.kind === 'zero-pair' && g.mission.firstElevation !== undefined) {
          // Zero-Pair bonus: instantly recharge Sonar Ping + mirror arc highlight!
          this.sonarCooldown = 0;
          this.overlay.updateSonarButton(0);
          this.mirrorElevA = g.mission.firstElevation;
          this.mirrorElevB = -g.mission.firstElevation;
          this.mirrorHighlightTimer = 2.6;
          soundManager.play('zeropair', { volume: 0.9 });
          this.showFeedback(`ZERO-PAIR +${pts}! ${g.mission.explanation} • SONAR CHARGED!`, '#6ee7b7');
        } else {
          soundManager.play('waypoint', { volume: 0.9 });
          this.showFeedback(`SAFE PASSAGE +${pts}! ${g.mission.explanation}`, '#6ee7b7');
        }

        // Recharge Reinforced Hull Shield every 2 consecutive accurate surveys
        if (!this.shieldActive && this.streakTowardShield >= 2) {
          this.shieldActive = true;
          this.streakTowardShield = 0;
        }

        this.persistProgress();
      } else {
        this.absorbOrDamageHull(g.mission.explanation);
      }

      this.missionIndex += 1;
    }

    if (g.x < -120) {
      g.graphics.destroy();
      for (const c of g.choices) {
        c.badgeText.destroy();
        c.markerSprite.destroy();
      }
      this.gateColumn = null;
      if (this.screenState === 'playing') {
        this.advanceToNextMission();
      }
    }
  }

  private updateObstacles(speed: number, dt: number): void {
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
      const o = this.obstacles[i];
      o.x -= speed * 1.08 * dt;
      const y = this.elevToY(o.elevation);
      o.sprite.setPosition(o.x, y);
      o.sprite.rotation += o.rotSpeed * dt;

      if (!o.destroyed) {
        const dist = Phaser.Math.Distance.Between(this.subSprite.x, this.subSprite.y, o.x, y);
        if (dist < o.radius + 26) {
          o.destroyed = true;
          this.absorbOrDamageHull('Use Sonar Ping to clear boulders!');
        }
      }

      if (o.destroyed || o.x < -80) {
        o.sprite.destroy();
        this.obstacles.splice(i, 1);
      }
    }
  }

  private updateTreasures(speed: number, dt: number): void {
    for (let i = this.treasures.length - 1; i >= 0; i--) {
      const t = this.treasures[i];
      t.x -= speed * 0.92 * dt;
      const y = this.elevToY(t.elevation) + Math.sin(this.elapsedTime * 3.5 + i) * 5;
      t.sprite.setPosition(t.x, y);
      t.labelText.setPosition(t.x, y - 30);

      t.cloakRing.clear();
      if (!t.revealed) {
        const r = 18 + Math.sin(this.elapsedTime * 6) * 5;
        t.cloakRing.lineStyle(2, 0x38bdf8, 0.55);
        t.cloakRing.strokeCircle(t.x, y, r);
      } else {
        t.cloakRing.lineStyle(2.5, 0xfbbf24, 0.85);
        t.cloakRing.strokeCircle(t.x, y, 26 + Math.sin(this.elapsedTime * 7) * 3);
      }

      if (t.revealed && !t.collected) {
        const dist = Phaser.Math.Distance.Between(this.subSprite.x, this.subSprite.y, t.x, y);
        if (dist < 48) {
          t.collected = true;
          this.score += 200;
          if (!this.shieldActive) {
            this.shieldActive = true;
            this.showFeedback('DEEP-SEA RELIC +200 • REINFORCED HULL RECHARGED!', '#fde68a');
          } else {
            this.showFeedback('DEEP-SEA RELIC DISCOVERED +200!', '#fde68a');
          }
          soundManager.play('treasure', { volume: 0.85 });
          this.persistProgress();
        }
      }

      if (t.collected || t.x < -90) {
        t.sprite.destroy();
        t.cloakRing.destroy();
        t.labelText.destroy();
        this.treasures.splice(i, 1);
      }
    }
  }

  private updatePlumes(speed: number, dt: number): void {
    for (let i = this.plumes.length - 1; i >= 0; i--) {
      const p = this.plumes[i];
      p.x -= speed * 0.85 * dt;
      p.phase += dt * 4.5;

      const topY = this.elevToY(p.topElevation);
      const botY = this.playBottomY;
      p.label.setPosition(p.x, botY - 8);

      p.graphics.clear();
      // Rising thermal shimmer column
      p.graphics.fillStyle(0xf97316, 0.14);
      p.graphics.fillRect(p.x - p.width * 0.45, topY, p.width * 0.9, botY - topY);
      p.graphics.lineStyle(2, 0xfdba74, 0.45);
      p.graphics.lineBetween(p.x - p.width * 0.42, topY, p.x - p.width * 0.42, botY);
      p.graphics.lineBetween(p.x + p.width * 0.42, topY, p.x + p.width * 0.42, botY);

      // Animated rising bubbles inside plume
      for (let b = 0; b < 6; b++) {
        const prog = ((p.phase * 0.32 + b / 6) % 1);
        const by = botY - prog * (botY - topY);
        const bx = p.x + Math.sin(p.phase + b * 2.1) * (p.width * 0.28);
        p.graphics.fillStyle(0xfde68a, 0.65 * (1 - prog * 0.5));
        p.graphics.fillCircle(bx, by, 3 + (1 - prog) * 3.5);
      }

      if (p.x < -100) {
        p.graphics.destroy();
        p.label.destroy();
        this.plumes.splice(i, 1);
      }
    }
  }

  private updateSonarWaves(dt: number): void {
    this.fxGfx.clear();

    for (let i = this.sonarWaves.length - 1; i >= 0; i--) {
      const w = this.sonarWaves[i];
      w.radius += 520 * dt;
      w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);

      // Draw luminous expanding dual sonar rings
      this.fxGfx.lineStyle(4, 0x22d3ee, w.alpha * 0.95);
      this.fxGfx.strokeCircle(w.x, w.y, w.radius);
      this.fxGfx.lineStyle(2, 0x6ee7b7, w.alpha * 0.6);
      this.fxGfx.strokeCircle(w.x, w.y, Math.max(4, w.radius - 14));

      // Clear nearby boulders!
      for (const o of this.obstacles) {
        if (o.destroyed) continue;
        const dist = Phaser.Math.Distance.Between(w.x, w.y, o.x, o.sprite.y);
        if (dist <= w.radius + o.radius) {
          o.destroyed = true;
          this.score += 50;
          this.showFeedback('SONAR CLEARED BOULDER +50!', '#67e8f9');
        }
      }

      // Decloak hidden deep-sea treasures!
      for (const t of this.treasures) {
        if (t.revealed || t.collected) continue;
        const dist = Phaser.Math.Distance.Between(w.x, w.y, t.x, t.sprite.y);
        if (dist <= w.radius + 32) {
          t.revealed = true;
          t.sprite.setAlpha(1);
          t.labelText.setText('+200 RELIC').setColor('#fde68a');
          soundManager.play('treasure', { volume: 0.65, rate: 1.15 });
        }
      }

      if (w.radius >= w.maxRadius) {
        this.sonarWaves.splice(i, 1);
      }
    }
  }

  private drawWorldOverlay(): void {
    const g = this.worldOverlayGfx;
    g.clear();

    // Subtle horizontal integer gridlines every 10m
    for (const e of [20, 10, -10, -20]) {
      const y = this.elevToY(e);
      g.lineStyle(1, e > 0 ? 0x34d399 : 0x38bdf8, 0.14);
      g.lineBetween(this.playLeftX, y, this.viewW, y);
    }

    // Animated luminous 0m Sea Level Horizon Wave
    const zeroY = this.elevToY(0);
    g.lineStyle(3, 0x67e8f9, 0.85);
    g.beginPath();
    const step = 28;
    for (let x = this.playLeftX; x <= this.viewW + step; x += step) {
      const waveY = zeroY + Math.sin(x * 0.02 + this.elapsedTime * 3.2) * 3;
      if (x === this.playLeftX) g.moveTo(x, waveY);
      else g.lineTo(x, waveY);
    }
    g.strokePath();

    // Subtle deep-water tint below 0m
    g.fillStyle(0x021b33, 0.18);
    g.fillRect(this.playLeftX, zeroY, this.viewW - this.playLeftX, this.playBottomY - zeroY + 30);
  }

  private drawSubShield(): void {
    const g = this.subShieldGfx;
    g.clear();
    if (!this.shieldActive) return;

    const pulse = 0.42 + Math.sin(this.elapsedTime * 4) * 0.15;
    g.lineStyle(2.5, 0xfde68a, pulse);
    g.strokeEllipse(this.subSprite.x, this.subSprite.y, 114, 62);
    g.lineStyle(1.5, 0x67e8f9, pulse * 0.75);
    g.strokeEllipse(this.subSprite.x, this.subSprite.y, 122, 68);
  }

  private drawTouchGuide(): void {
    const g = this.touchGuideGfx;
    g.clear();
    if (!this.pointerActive || this.screenState !== 'playing') return;

    const ty = this.elevToY(this.pointerTargetElev);
    g.lineStyle(1.5, 0x67e8f9, 0.55);
    g.lineBetween(this.playLeftX, ty, this.subSprite.x - 40, ty);
    g.fillStyle(0x67e8f9, 0.75);
    g.fillCircle(this.subSprite.x - 40, ty, 4);
  }

  private drawHud(): void {
    const g = this.hudGfx;
    g.clear();

    const compact = this.viewH < 460 || this.viewW < 760;

    // 1. Vertical Number-Line Depth Gauge Backing Plate
    const panelLeft = 8;
    const panelW = this.playLeftX - 12;
    g.fillStyle(0x031629, 0.84);
    g.lineStyle(1.5, 0x22d3ee, 0.5);
    g.fillRoundedRect(panelLeft, this.playTopY - 12, panelW, this.playBottomY - this.playTopY + 24, 12);
    g.strokeRoundedRect(panelLeft, this.playTopY - 12, panelW, this.playBottomY - this.playTopY + 24, 12);

    // Vertical spine
    g.lineStyle(2, 0x38bdf8, 0.7);
    g.lineBetween(this.gaugeX, this.playTopY, this.gaugeX, this.playBottomY);

    // Minor ticks every 2m, major ticks every 5m
    for (let e = MIN_ELEV; e <= MAX_ELEV; e += 2) {
      const y = this.elevToY(e);
      const isMajor = e % 5 === 0;
      const isZero = e === 0;
      g.lineStyle(isZero ? 3 : isMajor ? 2 : 1, isZero ? 0x67e8f9 : e > 0 ? 0x34d399 : 0x60a5fa, isZero ? 1 : 0.7);
      g.lineBetween(this.gaugeX - (isZero ? 6 : isMajor ? 5 : 3), y, this.gaugeX + (isZero ? 14 : isMajor ? 8 : 4), y);
    }

    // Highlight mission reference elevations (e.g. Zero-Pair locked point or Distance span)
    if (this.currentMission && this.screenState === 'playing') {
      const refs = this.currentMission.referenceElevations;
      if (refs.length === 2) {
        const yA = this.elevToY(refs[0]);
        const yB = this.elevToY(refs[1]);
        g.lineStyle(4, 0xfbbf24, 0.85);
        g.lineBetween(this.gaugeX + 10, yA, this.gaugeX + 10, yB);
        g.fillStyle(0xfbbf24, 1);
        g.fillCircle(this.gaugeX + 10, yA, 5);
        g.fillCircle(this.gaugeX + 10, yB, 5);
      } else if (refs.length === 1 && refs[0] !== 0) {
        const yRef = this.elevToY(refs[0]);
        g.fillStyle(0x34d399, 1);
        g.fillCircle(this.gaugeX + 8, yRef, 5);
        // Mirror dashed hint to 0m
        g.lineStyle(2, 0x34d399, 0.65);
        g.lineBetween(this.gaugeX + 8, yRef, this.gaugeX + 8, this.elevToY(0));
      }
    }

    // Zero-Pair Celebration Mirror Arc on Depth Gauge
    if (this.mirrorHighlightTimer > 0) {
      const yA = this.elevToY(this.mirrorElevA);
      const yB = this.elevToY(this.mirrorElevB);
      g.lineStyle(4, 0x6ee7b7, Math.min(1, this.mirrorHighlightTimer));
      g.lineBetween(this.gaugeX + 12, yA, this.gaugeX + 12, yB);
      g.fillStyle(0x6ee7b7, 1);
      g.fillCircle(this.gaugeX + 12, yA, 6);
      g.fillCircle(this.gaugeX + 12, yB, 6);
    }

    // Live Submarine Elevation Pointer on Depth Gauge (drawn above tick labels)
    this.hudPointerGfx.clear();
    const subElevRounded = Math.round(this.subElevation);
    const subY = this.elevToY(this.subElevation);
    this.hudPointerGfx.fillStyle(0x22d3ee, 0.98);
    this.hudPointerGfx.lineStyle(1.5, 0xecfeff, 0.9);
    this.hudPointerGfx.fillRoundedRect(panelLeft + 4, subY - 12, panelW - 8, 24, 6);
    this.hudPointerGfx.strokeRoundedRect(panelLeft + 4, subY - 12, panelW - 8, 24, 6);
    this.subDepthLabel.setPosition(panelLeft + panelW * 0.5, subY).setText(formatElevation(subElevRounded));

    // 2. Top Telemetry Plate (only during playing)
    const showHud = this.screenState === 'playing';
    this.hudScoreText.setVisible(showHud);
    this.hudHullText.setVisible(showHud);
    this.hudShieldText.setVisible(showHud);
    this.hudMissionCountText.setVisible(showHud);
    this.missionBannerText.setVisible(showHud);
    this.missionSubText.setVisible(showHud);

    if (showHud) {
      const topPlateLeft = compact ? 58 : 66;
      const topPlateW = this.viewW - topPlateLeft - 122;
      g.fillStyle(0x031629, 0.82);
      g.lineStyle(1.5, 0x22d3ee, 0.45);
      g.fillRoundedRect(topPlateLeft, 6, Math.max(180, topPlateW), compact ? 26 : 34, 10);
      g.strokeRoundedRect(topPlateLeft, 6, Math.max(180, topPlateW), compact ? 26 : 34, 10);

      // Mission Prompt Plate
      if (this.missionBannerText.text) {
        const availW = this.viewW - this.playLeftX - 138;
        const bannerW = Math.min(availW, 600);
        const bannerX = (this.playLeftX + (this.viewW - 126)) * 0.5 - bannerW * 0.5;
        const bannerY = compact ? 36 : 46;
        const bannerH = compact ? 42 : 54;
        g.fillStyle(0x041d36, 0.88);
        g.lineStyle(1.5, 0x38bdf8, 0.72);
        g.fillRoundedRect(bannerX, bannerY, bannerW, bannerH, 10);
        g.strokeRoundedRect(bannerX, bannerY, bannerW, bannerH, 10);
      }

      // Sync telemetry copy
      this.hudScoreText.setText(`SCORE ${this.score}  |  STREAK ${this.streak}x`);
      const hearts = '●'.repeat(this.lives) + '○'.repeat(Math.max(0, MAX_LIVES - this.lives));
      this.hudHullText.setText(`HULL ${hearts}`).setColor(this.lives <= 1 ? '#f87171' : '#34d399');
      this.hudShieldText
        .setText(this.shieldActive ? 'SHIELD READY' : 'SHIELD DOWN')
        .setColor(this.shieldActive ? '#fde68a' : '#94a3b8');
      this.hudMissionCountText.setText(`MISSION ${Math.min(this.missionIndex + 1, TOTAL_MISSIONS)}/${TOTAL_MISSIONS}`);
    }
  }

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screenState,
      score: this.score,
      highScore: Math.max(this.saveData.highScore, this.score),
      lives: this.lives,
      shieldActive: this.shieldActive,
      streak: this.streak,
      bestStreak: this.bestStreak,
      missionIndex: this.missionIndex,
      totalMissions: TOTAL_MISSIONS,
      missionKind: this.currentMission?.kind ?? null,
      missionPrompt: this.currentMission?.prompt ?? '',
      sonarCooldown: Number(this.sonarCooldown.toFixed(2)),
      player: {
        x: Math.round(this.subSprite?.x ?? this.subX),
        y: Math.round(this.subSprite?.y ?? this.elevToY(0)),
        elevation: Math.round(this.subElevation),
        vy: Number(this.subVelElev.toFixed(2)),
      },
    };
  }

  private registerWindowGame(): void {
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
        scene.isPaused = true;
      },
      resume(): void {
        scene.isPaused = false;
      },
      startGame(): void {
        scene.startNewRun();
      },
      triggerSonar(): void {
        scene.triggerSonar();
      },
    };
  }
}
