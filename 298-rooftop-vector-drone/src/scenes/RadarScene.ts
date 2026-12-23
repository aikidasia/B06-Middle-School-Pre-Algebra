import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  BATTERY_TIER_RANGES,
  MISSIONS,
  computeDistance,
  generateEndlessMission,
  round1,
} from '../missions';
import type {
  DroneUpgrades,
  FlightPhase,
  FlightResult,
  GameStateSnapshot,
  MissionDef,
  Point2D,
  SaveData,
  ScreenState,
} from '../types';
import type { GameAudio } from '../audio';

export interface SceneEvents {
  stateChanged: [snapshot: GameStateSnapshot, mission: MissionDef, upgrades: DroneUpgrades];
  legsSnapped: [dx: number, dy: number];
  flightCompleted: [result: FlightResult, mission: MissionDef];
  campaignComplete: [score: number, exactVectors: number];
}

interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: number;
}

interface TrailDot {
  x: number;
  y: number;
  alpha: number;
  color: number;
}

export class RadarScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<SceneEvents>();

  private audio!: GameAudio;
  private saveData!: SaveData;
  private onSaveRequest?: (data: SaveData) => void;

  // Game state
  private screenState: ScreenState = 'title';
  private missionIndex = 0;
  private currentMission: MissionDef = MISSIONS[0];
  private phase: FlightPhase = 'planning';
  private score = 0;
  private streak = 0;
  private exactVectorsRun = 0;
  private attemptsOnMission = 0;
  private hintUsedOnMission = false;
  private legsPlaced = false;
  private cornerChoice: 0 | 1 = 0; // 0 = (x2, y1), 1 = (x1, y2)
  private hoveredCorner: 0 | 1 | -1 = -1;

  // Flight animation state
  private allocatedCharge = 0;
  private scanElapsed = 0;
  private scanDuration = 0.55;
  private flightProgress = 0; // 0..1 of actual travel
  private targetProgress = 1; // 1 if reaches pad, <1 if short
  private flightDuration = 1.4;
  private flightElapsed = 0;
  private droneGridPos: Point2D = { x: 1, y: 1 };
  private lastShortCharge: number | null = null;
  private sweepAngle = 0;
  private pulseClock = 0;
  private ripples: RippleRing[] = [];
  private trailDots: TrailDot[] = [];
  private trailAccum = 0;
  private pendingResult: FlightResult | null = null;
  private isPaused = false;

  // Layout geometry for coordinate plane
  private gridCenterX = 400;
  private gridCenterY = 360;
  private gridHalfSize = 260;
  private cellSize = 26;
  private readonly gridExtent = 10; // -10 to +10

  // Phaser Display Objects (recreated in create())
  private bgImage!: Phaser.GameObjects.Image;
  private bgOverlay!: Phaser.GameObjects.Rectangle;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private dynamicGfx!: Phaser.GameObjects.Graphics;
  private startPad!: Phaser.GameObjects.Image;
  private targetPad!: Phaser.GameObjects.Image;
  private droneSprite!: Phaser.GameObjects.Image;
  private axisLabels: Phaser.GameObjects.Text[] = [];
  private padALabel!: Phaser.GameObjects.Text;
  private padBLabel!: Phaser.GameObjects.Text;
  private legDxLabel!: Phaser.GameObjects.Text;
  private legDyLabel!: Phaser.GameObjects.Text;
  private vectorBanner!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'RadarScene' });
  }

  public configure(
    audio: GameAudio,
    saveData: SaveData,
    onSaveRequest: (data: SaveData) => void,
  ): void {
    this.audio = audio;
    this.saveData = saveData;
    this.onSaveRequest = onSaveRequest;
  }

  public init(): void {
    this.ripples = [];
    this.trailDots = [];
    this.axisLabels = [];
    this.pendingResult = null;
    this.isPaused = false;
  }

  public preload(): void {
    this.load.image('night_city_bg', 'assets/backgrounds/night_city_bg.png');
    this.load.image('med_drone', 'assets/sprites/med_drone.png');
    this.load.image('helipad_start', 'assets/sprites/helipad_start.png');
    this.load.image('helipad_target', 'assets/sprites/helipad_target.png');
  }

  public create(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    this.bgImage = this.add.image(w * 0.5, h * 0.5, 'night_city_bg');
    this.bgImage.setDepth(0).setAlpha(0.55).setTint(0x7ca6d8);

    this.bgOverlay = this.add.rectangle(w * 0.5, h * 0.5, w, h, 0x050c18, 0.58);
    this.bgOverlay.setDepth(1);

    this.gridGfx = this.add.graphics().setDepth(2);
    this.dynamicGfx = this.add.graphics().setDepth(5);

    this.startPad = this.add.image(0, 0, 'helipad_start').setDepth(6);
    this.targetPad = this.add.image(0, 0, 'helipad_target').setDepth(6);
    this.droneSprite = this.add.image(0, 0, 'med_drone').setDepth(10);

    const badgeStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#e8faff',
      backgroundColor: '#071426d9',
      padding: { x: 6, y: 3 },
    };

    this.padALabel = this.add.text(0, 0, '', { ...badgeStyle, color: '#5cf0ff' }).setOrigin(0.5, 1).setDepth(12);
    this.padBLabel = this.add.text(0, 0, '', { ...badgeStyle, color: '#ffc86b' }).setOrigin(0.5, 1).setDepth(12);
    this.legDxLabel = this.add.text(0, 0, '', { ...badgeStyle, color: '#38e8ff' }).setOrigin(0.5, 0.5).setDepth(11).setVisible(false);
    this.legDyLabel = this.add.text(0, 0, '', { ...badgeStyle, color: '#ffb84d' }).setOrigin(0.5, 0.5).setDepth(11).setVisible(false);
    this.vectorBanner = this.add
      .text(0, 0, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#22f59a',
        backgroundColor: '#061926e6',
        padding: { x: 12, y: 6 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15)
      .setVisible(false);

    this.createAxisLabels();
    this.loadMission(0, false);
    this.handleResize(this.scale.gameSize);

    // Interactive grid pointer events for dropping/snapping right-triangle legs
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.screenState !== 'playing' || this.phase !== 'planning') {
        this.hoveredCorner = -1;
        return;
      }
      this.hoveredCorner = this.detectCornerHit(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio?.unlockAndStartBgm();
      if (this.screenState !== 'playing') return;
      if (this.phase === 'planning' || this.phase === 'hovering') {
        const hit = this.detectCornerHit(pointer.x, pointer.y);
        if (hit !== -1) {
          this.cornerChoice = hit;
          this.snapLegsInternal(true);
        }
      }
    });

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.emitState();
  }

  private createAxisLabels(): void {
    this.axisLabels.forEach((t) => t.destroy());
    this.axisLabels = [];

    const style: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Space Mono", monospace',
      fontSize: '11px',
      color: '#8ab4d8',
    };

    // X ticks (-10..10, skip 0) + Y ticks (-10..10, skip 0) + origin + axis titles + quadrant tags
    for (let v = -this.gridExtent; v <= this.gridExtent; v += 2) {
      if (v === 0) continue;
      const xt = this.add.text(0, 0, String(v), style).setOrigin(0.5, 0).setDepth(4);
      xt.setData('kind', 'x');
      xt.setData('val', v);
      this.axisLabels.push(xt);

      const yt = this.add.text(0, 0, String(v), style).setOrigin(1, 0.5).setDepth(4);
      yt.setData('kind', 'y');
      yt.setData('val', v);
      this.axisLabels.push(yt);
    }

    const originLbl = this.add.text(0, 0, '(0,0)', { ...style, color: '#a8d6ff' }).setOrigin(1, 0).setDepth(4);
    originLbl.setData('kind', 'origin');
    this.axisLabels.push(originLbl);

    const xAxisTitle = this.add.text(0, 0, 'X', { ...style, fontSize: '13px', fontStyle: 'bold', color: '#5cf0ff' }).setOrigin(0, 0.5).setDepth(4);
    xAxisTitle.setData('kind', 'xTitle');
    this.axisLabels.push(xAxisTitle);

    const yAxisTitle = this.add.text(0, 0, 'Y', { ...style, fontSize: '13px', fontStyle: 'bold', color: '#5cf0ff' }).setOrigin(0.5, 1).setDepth(4);
    yAxisTitle.setData('kind', 'yTitle');
    this.axisLabels.push(yAxisTitle);

    const quads: Array<{ label: string; gx: number; gy: number }> = [
      { label: 'Q-I (+,+)', gx: 7.4, gy: 8.6 },
      { label: 'Q-II (−,+)', gx: -7.4, gy: 8.6 },
      { label: 'Q-III (−,−)', gx: -7.4, gy: -8.6 },
      { label: 'Q-IV (+,−)', gx: 7.4, gy: -8.6 },
    ];
    for (const q of quads) {
      const qt = this.add
        .text(0, 0, q.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#3c6287',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(3);
      qt.setData('kind', 'quad');
      qt.setData('gx', q.gx);
      qt.setData('gy', q.gy);
      this.axisLabels.push(qt);
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    const w = Math.max(320, gameSize.width);
    const h = Math.max(320, gameSize.height);

    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
      this.bgImage.setScale(scale);
    }
    if (this.bgOverlay) {
      this.bgOverlay.setPosition(w * 0.5, h * 0.5).setSize(w, h);
    }

    const isWide = w >= 680 && w >= h * 1.05;
    const topBarReserve = 66;
    const margin = isWide ? 24 : 14;

    if (isWide) {
      const hudWidth = Math.min(395, Math.max(305, Math.round(w * 0.34)));
      const availW = Math.max(240, w - hudWidth - margin * 2);
      const availH = Math.max(240, h - topBarReserve - margin * 1.5);
      const boardSize = Math.min(availW, availH);
      this.gridHalfSize = Math.floor(boardSize * 0.48);
      this.cellSize = this.gridHalfSize / this.gridExtent;
      this.gridCenterX = Math.round(margin + availW * 0.5);
      this.gridCenterY = Math.round(topBarReserve + availH * 0.5);
    } else {
      const availW = Math.max(240, w - margin * 2);
      const availH = Math.max(200, h * 0.48 - topBarReserve);
      const boardSize = Math.min(availW, availH);
      this.gridHalfSize = Math.floor(boardSize * 0.47);
      this.cellSize = this.gridHalfSize / this.gridExtent;
      this.gridCenterX = Math.round(w * 0.5);
      this.gridCenterY = Math.round(topBarReserve + availH * 0.52);
    }

    this.drawStaticGrid();
    this.repositionEntities();
  }

  public gridToScreen(gx: number, gy: number): Point2D {
    return {
      x: this.gridCenterX + gx * this.cellSize,
      y: this.gridCenterY - gy * this.cellSize,
    };
  }

  private getCornerPoints(): [Point2D, Point2D] {
    const { start, target } = this.currentMission;
    return [
      { x: target.x, y: start.y },
      { x: start.x, y: target.y },
    ];
  }

  private detectCornerHit(px: number, py: number): 0 | 1 | -1 {
    const corners = this.getCornerPoints();
    const hitRadius = Math.max(28, this.cellSize * 1.45);
    for (let i = 0; i < 2; i++) {
      const s = this.gridToScreen(corners[i].x, corners[i].y);
      if (Phaser.Math.Distance.Between(px, py, s.x, s.y) <= hitRadius) {
        return i as 0 | 1;
      }
    }
    return -1;
  }

  private drawStaticGrid(): void {
    if (!this.gridGfx) return;
    const g = this.gridGfx;
    g.clear();

    const left = this.gridCenterX - this.gridHalfSize;
    const right = this.gridCenterX + this.gridHalfSize;
    const top = this.gridCenterY - this.gridHalfSize;
    const bottom = this.gridCenterY + this.gridHalfSize;

    // Subtle radar backing plate behind grid
    g.fillStyle(0x06101f, 0.72);
    g.fillRoundedRect(left - 14, top - 14, this.gridHalfSize * 2 + 28, this.gridHalfSize * 2 + 28, 12);
    g.lineStyle(1.5, 0x1c456e, 0.9);
    g.strokeRoundedRect(left - 14, top - 14, this.gridHalfSize * 2 + 28, this.gridHalfSize * 2 + 28, 12);

    // Minor and major grid lines
    for (let i = -this.gridExtent; i <= this.gridExtent; i++) {
      if (i === 0) continue;
      const isMajor = i % 5 === 0;
      g.lineStyle(isMajor ? 1.15 : 0.75, isMajor ? 0x1f4d78 : 0x122c4a, isMajor ? 0.78 : 0.55);

      const vx = this.gridCenterX + i * this.cellSize;
      g.lineBetween(vx, top, vx, bottom);

      const hy = this.gridCenterY - i * this.cellSize;
      g.lineBetween(left, hy, right, hy);
    }

    // Glowing X and Y axes
    g.lineStyle(2.2, 0x38bdf8, 0.92);
    g.lineBetween(left - 4, this.gridCenterY, right + 6, this.gridCenterY);
    g.lineBetween(this.gridCenterX, bottom + 4, this.gridCenterX, top - 6);

    // Axis arrowheads
    g.fillStyle(0x5cf0ff, 0.95);
    g.fillTriangle(right + 10, this.gridCenterY, right + 2, this.gridCenterY - 4, right + 2, this.gridCenterY + 4);
    g.fillTriangle(this.gridCenterX, top - 10, this.gridCenterX - 4, top - 2, this.gridCenterX + 4, top - 2);

    // Position axis labels
    const compact = this.cellSize < 20;
    for (const lbl of this.axisLabels) {
      const kind = lbl.getData('kind');
      if (kind === 'x') {
        const v = lbl.getData('val') as number;
        const show = !compact || v % 4 === 0;
        lbl.setVisible(show);
        if (show) {
          lbl.setPosition(this.gridCenterX + v * this.cellSize, this.gridCenterY + 6);
        }
      } else if (kind === 'y') {
        const v = lbl.getData('val') as number;
        const show = !compact || v % 4 === 0;
        lbl.setVisible(show);
        if (show) {
          lbl.setPosition(this.gridCenterX - 6, this.gridCenterY - v * this.cellSize);
        }
      } else if (kind === 'origin') {
        lbl.setPosition(this.gridCenterX - 5, this.gridCenterY + 5);
      } else if (kind === 'xTitle') {
        lbl.setPosition(right + 12, this.gridCenterY);
      } else if (kind === 'yTitle') {
        lbl.setOrigin(0, 0.5).setPosition(this.gridCenterX + 10, top - 2);
      } else if (kind === 'quad') {
        const gx = lbl.getData('gx') as number;
        const gy = lbl.getData('gy') as number;
        const p = this.gridToScreen(gx, gy);
        lbl.setPosition(p.x, p.y);
      }
    }
  }

  private repositionEntities(): void {
    if (!this.startPad || !this.targetPad || !this.droneSprite) return;

    const padDisplayPx = Phaser.Math.Clamp(this.cellSize * 1.65, 28, 52);
    const droneDisplayPx = Phaser.Math.Clamp(this.cellSize * 1.55, 28, 48);

    const pA = this.gridToScreen(this.currentMission.start.x, this.currentMission.start.y);
    const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
    const pD = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);

    this.startPad.setPosition(pA.x, pA.y).setDisplaySize(padDisplayPx, padDisplayPx);
    this.targetPad.setPosition(pB.x, pB.y).setDisplaySize(padDisplayPx, padDisplayPx);
    this.droneSprite.setPosition(pD.x, pD.y).setDisplaySize(droneDisplayPx, droneDisplayPx);

    const aOffset = this.currentMission.start.y >= 8 ? 26 : -padDisplayPx * 0.58;
    const bOffset = this.currentMission.target.y >= 8 ? 26 : -padDisplayPx * 0.58;

    this.padALabel
      .setText(`A (${this.currentMission.start.x}, ${this.currentMission.start.y})`)
      .setOrigin(0.5, aOffset > 0 ? 0 : 1)
      .setPosition(pA.x, pA.y + aOffset);

    this.padBLabel
      .setText(`B (${this.currentMission.target.x}, ${this.currentMission.target.y})`)
      .setOrigin(0.5, bOffset > 0 ? 0 : 1)
      .setPosition(pB.x, pB.y + bOffset);

    this.vectorBanner.setPosition(this.gridCenterX, this.gridCenterY - this.gridHalfSize + 24);
  }

  public getMaxBattery(): number {
    const tier = Math.min(BATTERY_TIER_RANGES.length - 1, this.saveData?.upgrades?.batteryTier ?? 0);
    // Guarantee the player always has enough max battery for the current mission once unlocked
    const trueDist = computeDistance(this.currentMission.start, this.currentMission.target);
    return Math.max(BATTERY_TIER_RANGES[tier], Math.ceil(trueDist + 1));
  }

  public startGame(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playClick();
    this.screenState = 'playing';
    this.score = 0;
    this.streak = 0;
    this.exactVectorsRun = 0;
    this.loadMission(0, true);
    this.emitState();
  }

  public loadMission(index: number, emit = true): void {
    this.missionIndex = index;
    if (index < MISSIONS.length) {
      this.currentMission = MISSIONS[index];
    } else {
      this.currentMission = generateEndlessMission(index, this.getMaxBattery());
    }

    this.phase = 'planning';
    this.attemptsOnMission = 0;
    this.hintUsedOnMission = false;
    this.legsPlaced = false;
    this.cornerChoice = 0;
    this.lastShortCharge = null;
    this.allocatedCharge = 0;
    this.flightProgress = 0;
    this.targetProgress = 1;
    this.trailDots = [];
    this.ripples = [];
    this.pendingResult = null;
    this.droneGridPos = { ...this.currentMission.start };

    if (this.droneSprite) {
      this.droneSprite.setRotation(0);
    }
    if (this.targetPad) {
      this.targetPad.clearTint();
    }
    if (this.vectorBanner) {
      this.vectorBanner.setVisible(false);
    }
    if (this.legDxLabel) this.legDxLabel.setVisible(false);
    if (this.legDyLabel) this.legDyLabel.setVisible(false);

    this.repositionEntities();
    if (emit) this.emitState();
  }

  public markHintUsed(): void {
    this.hintUsedOnMission = true;
  }

  public snapLegs(corner?: 0 | 1): void {
    if (corner !== undefined) {
      this.cornerChoice = corner;
    } else if (this.legsPlaced) {
      this.cornerChoice = this.cornerChoice === 0 ? 1 : 0;
    }
    this.snapLegsInternal(true);
  }

  private snapLegsInternal(playSound: boolean): void {
    const dx = Math.abs(this.currentMission.target.x - this.currentMission.start.x);
    const dy = Math.abs(this.currentMission.target.y - this.currentMission.start.y);
    const wasPlaced = this.legsPlaced;
    this.legsPlaced = true;
    if (playSound) {
      this.audio?.playLegSnap();
    }
    if (!wasPlaced) {
      const corner = this.getCornerPoints()[this.cornerChoice];
      const sc = this.gridToScreen(corner.x, corner.y);
      this.ripples.push({
        x: sc.x,
        y: sc.y,
        radius: 6,
        maxRadius: this.cellSize * 2.4,
        alpha: 0.9,
        color: 0x38e8ff,
      });
    }
    this.bus.emit('legsSnapped', dx, dy);
    this.emitState();
  }

  public launchDrone(chargeKm: number): void {
    if (this.screenState !== 'playing') return;
    if (this.phase !== 'planning' && this.phase !== 'hovering') return;

    this.audio?.unlockAndStartBgm();

    const maxBat = this.getMaxBattery();
    const clampedCharge = Math.max(0.5, Math.min(maxBat, round1(chargeKm)));
    this.allocatedCharge = clampedCharge;
    this.attemptsOnMission += 1;

    // Ensure legs are shown during flight for clear visual verification
    if (!this.legsPlaced) {
      this.legsPlaced = true;
    }

    const trueDist = computeDistance(this.currentMission.start, this.currentMission.target);
    const roundedTrue = round1(trueDist);

    // Forgiving tolerance for 1-decimal rounding: within 0.08 of trueDist or exact match to rounded 1-decimal
    const reached = clampedCharge >= trueDist - 0.08 || clampedCharge >= roundedTrue;
    const exact = Math.abs(clampedCharge - trueDist) <= 0.14 || Math.abs(clampedCharge - roundedTrue) <= 0.1;
    const overcharged = reached && !exact;
    const shortfall = reached ? 0 : Math.max(0.1, round1(trueDist - clampedCharge));

    const firstTry = this.attemptsOnMission === 1 && !this.hintUsedOnMission;
    let pointsEarned = 0;
    let upgradeUnlocked: string | null = null;

    if (reached) {
      pointsEarned = exact ? 250 : 160;
      if (firstTry) pointsEarned += 100;
      pointsEarned += this.streak * 35;
    }

    this.pendingResult = {
      success: reached,
      exact,
      firstTry,
      overcharged,
      allocatedCharge: clampedCharge,
      trueDistance: trueDist,
      shortfall,
      pointsEarned,
      upgradeUnlocked,
    };

    this.targetProgress = reached ? 1 : Phaser.Math.Clamp(clampedCharge / trueDist, 0.08, 0.96);
    this.flightProgress = 0;
    this.flightElapsed = 0;
    const speedMult = 1 + (this.saveData?.upgrades?.rotorTier ?? 0) * 0.22;
    this.flightDuration = Phaser.Math.Clamp((0.85 + trueDist * 0.055) / speedMult, 0.75, 1.85);
    this.scanElapsed = 0;
    this.droneGridPos = { ...this.currentMission.start };
    this.trailDots = [];
    this.phase = 'scanning';

    if (this.vectorBanner) this.vectorBanner.setVisible(false);

    // Orient drone along the diagonal vector A -> B
    const pA = this.gridToScreen(this.currentMission.start.x, this.currentMission.start.y);
    const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
    const angleRad = Math.atan2(pB.y - pA.y, pB.x - pA.x) + Math.PI / 2;
    this.droneSprite.setRotation(angleRad);

    this.audio?.playLaunch();
    this.emitState();
  }

  public resetToPlanning(): void {
    if (this.phase === 'hovering') {
      this.phase = 'planning';
      this.droneGridPos = { ...this.currentMission.start };
      this.droneSprite.setRotation(0);
      this.trailDots = [];
      this.vectorBanner.setVisible(false);
      this.repositionEntities();
      this.emitState();
    }
  }

  public advanceMission(): void {
    this.audio?.playClick();
    if (this.missionIndex === MISSIONS.length - 1) {
      this.screenState = 'gameover';
      this.bus.emit('campaignComplete', this.score, this.exactVectorsRun);
      this.emitState();
      return;
    }
    this.loadMission(this.missionIndex + 1, true);
  }

  public startEndlessMode(): void {
    this.audio?.playClick();
    this.screenState = 'playing';
    this.loadMission(MISSIONS.length, true);
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public update(_time: number, delta: number): void {
    if (this.isPaused) return;
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.pulseClock += dt;
    this.sweepAngle = (this.sweepAngle + dt * 0.65) % (Math.PI * 2);

    // Update ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += dt * Math.max(95, this.cellSize * 5.2);
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
      if (r.radius >= r.maxRadius) {
        this.ripples.splice(i, 1);
      }
    }

    // Update trail dots
    for (let i = this.trailDots.length - 1; i >= 0; i--) {
      this.trailDots[i].alpha -= dt * 0.55;
      if (this.trailDots[i].alpha <= 0) {
        this.trailDots.splice(i, 1);
      }
    }

    if (this.phase === 'scanning') {
      this.scanElapsed += dt;
      if (this.scanElapsed >= this.scanDuration) {
        this.phase = 'flying';
        this.emitState();
      }
    } else if (this.phase === 'flying') {
      this.flightElapsed += dt;
      const rawT = Math.min(1, this.flightElapsed / this.flightDuration);
      // Smooth ease-in-out
      const eased = rawT < 0.5 ? 2 * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 2) / 2;
      this.flightProgress = eased * this.targetProgress;

      const { start, target } = this.currentMission;
      this.droneGridPos = {
        x: start.x + (target.x - start.x) * this.flightProgress,
        y: start.y + (target.y - start.y) * this.flightProgress,
      };

      this.trailAccum += dt;
      if (this.trailAccum >= 0.03) {
        this.trailAccum = 0;
        const p = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
        this.trailDots.push({
          x: p.x,
          y: p.y,
          alpha: 0.9,
          color: this.pendingResult?.success ? 0x22f59a : 0xffb84d,
        });
      }

      if (rawT >= 1) {
        this.resolveFlight();
      }
    }

    this.repositionEntities();
    this.drawDynamicOverlay();
  }

  private resolveFlight(): void {
    const res = this.pendingResult;
    if (!res) return;

    if (res.success) {
      this.phase = 'docked';
      this.lastShortCharge = null;
      this.score += res.pointsEarned;
      this.streak += 1;

      if (res.exact && res.firstTry) {
        this.exactVectorsRun += 1;
        this.saveData.exactVectorsTotal += 1;
        res.upgradeUnlocked = this.checkUpgradeUnlock();
      }

      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.streak);
      this.saveData.highestMissionIndex = Math.max(this.saveData.highestMissionIndex, this.missionIndex + 1);
      this.onSaveRequest?.(this.saveData);

      // Green pulse ripple radar pings from destination pad!
      const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
      const ringCount = 3 + (this.saveData?.upgrades?.radarTier ?? 0);
      for (let i = 0; i < ringCount; i++) {
        this.ripples.push({
          x: pB.x,
          y: pB.y,
          radius: 8 + i * 18,
          maxRadius: this.gridHalfSize * (0.9 + i * 0.2),
          alpha: 0.95,
          color: 0x22f59a,
        });
      }

      this.targetPad.setTint(0x55ffb8);
      this.vectorBanner
        .setText(res.exact ? 'DOCKED • EXACT VECTOR!' : 'DOCKED • PAD REACHED')
        .setColor('#22f59a')
        .setVisible(true);

      this.audio?.playDockChime();
      if (res.upgradeUnlocked) {
        this.time.delayedCall(450, () => this.audio?.playUpgrade());
      }
    } else {
      this.phase = 'hovering';
      this.lastShortCharge = res.allocatedCharge;
      this.streak = 0;

      const pHover = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
      this.ripples.push({
        x: pHover.x,
        y: pHover.y,
        radius: 6,
        maxRadius: this.cellSize * 3.5,
        alpha: 0.9,
        color: 0xffb84d,
      });

      this.vectorBanner
        .setText(`SAFE HOVER • SHORT BY ${res.shortfall.toFixed(1)} km`)
        .setColor('#ffb84d')
        .setVisible(true);

      this.audio?.playHoverWarn();
    }

    this.bus.emit('flightCompleted', res, this.currentMission);
    this.emitState();
  }

  private checkUpgradeUnlock(): string | null {
    const total = this.saveData.exactVectorsTotal;
    const u = this.saveData.upgrades;
    if (total >= 1 && u.batteryTier < 1) {
      u.batteryTier = 1;
      return 'Battery Pack Mk II (18 km)';
    }
    if (total >= 2 && u.rotorTier < 1) {
      u.rotorTier = 1;
      return 'Turbo Rotors Mk II (+22% Speed)';
    }
    if (total >= 4 && u.batteryTier < 2) {
      u.batteryTier = 2;
      return 'Battery Pack Mk III (23 km)';
    }
    if (total >= 6 && u.radarTier < 1) {
      u.radarTier = 1;
      return 'Precision Radar Pulse Mk II';
    }
    if (total >= 8 && u.batteryTier < 3) {
      u.batteryTier = 3;
      return 'Quantum Cell Pack Mk IV (28 km)';
    }
    if (total >= 10 && u.rotorTier < 2) {
      u.rotorTier = 2;
      return 'Hyper-Carbon Rotors Mk III';
    }
    return null;
  }

  private drawDynamicOverlay(): void {
    if (!this.dynamicGfx) return;
    const g = this.dynamicGfx;
    g.clear();

    const pA = this.gridToScreen(this.currentMission.start.x, this.currentMission.start.y);
    const pB = this.gridToScreen(this.currentMission.target.x, this.currentMission.target.y);
    const corners = this.getCornerPoints();
    const corner = corners[this.cornerChoice];
    const pC = this.gridToScreen(corner.x, corner.y);

    // 1. Subtle rotating radar sweep wedge around origin
    const sweepR = this.gridHalfSize * 0.98;
    g.fillStyle(0x22d3ee, 0.045);
    g.slice(this.gridCenterX, this.gridCenterY, sweepR, this.sweepAngle - 0.32, this.sweepAngle, false);
    g.fillPath();
    g.lineStyle(1.2, 0x38e8ff, 0.16);
    g.lineBetween(
      this.gridCenterX,
      this.gridCenterY,
      this.gridCenterX + Math.cos(this.sweepAngle) * sweepR,
      this.gridCenterY + Math.sin(this.sweepAngle) * sweepR,
    );

    // 2. Faint outer Max Battery Capacity Ring around Start Pad A
    const maxBatPx = this.getMaxBattery() * this.cellSize;
    this.drawDashedCircle(g, pA.x, pA.y, maxBatPx, 0x38bdf8, 0.22, 1.2, 48);

    // 3. Allocated Battery Range Ring (during scan, flight, dock, or lingering from short hover)
    let activeRingKm = 0;
    let ringColor = 0x38e8ff;
    if (this.phase === 'scanning') {
      const t = Phaser.Math.Clamp(this.scanElapsed / this.scanDuration, 0, 1);
      activeRingKm = this.allocatedCharge * (1 - Math.pow(1 - t, 3));
    } else if (this.phase === 'flying') {
      activeRingKm = this.allocatedCharge;
      ringColor = 0x38e8ff;
    } else if (this.phase === 'docked') {
      activeRingKm = this.allocatedCharge;
      ringColor = 0x22f59a;
    } else if (this.phase === 'hovering' || this.lastShortCharge !== null) {
      activeRingKm = this.lastShortCharge ?? this.allocatedCharge;
      ringColor = 0xffb84d;
    }

    if (activeRingKm > 0) {
      const rPx = activeRingKm * this.cellSize;
      g.fillStyle(ringColor, 0.06);
      g.fillCircle(pA.x, pA.y, rPx);
      g.lineStyle(2, ringColor, 0.78);
      g.strokeCircle(pA.x, pA.y, rPx);
    }

    // 4. Interactive corner vertex hints (when planning and legs not placed)
    if (this.screenState === 'playing' && !this.legsPlaced && this.phase === 'planning') {
      const pulse = 0.55 + 0.45 * Math.sin(this.pulseClock * 4.5);
      for (let i = 0; i < 2; i++) {
        const sc = this.gridToScreen(corners[i].x, corners[i].y);
        const isHover = this.hoveredCorner === i;
        g.lineStyle(2, isHover ? 0x22f59a : 0x38e8ff, isHover ? 0.95 : 0.45 + pulse * 0.35);
        g.strokeCircle(sc.x, sc.y, isHover ? 14 : 9 + pulse * 3);
        g.fillStyle(isHover ? 0x22f59a : 0x38e8ff, isHover ? 0.45 : 0.22);
        g.fillCircle(sc.x, sc.y, isHover ? 7 : 4.5);
      }
    }

    // 5. Dashed right-triangle helper legs (dx in cyan, dy in amber) + right angle square
    if (this.legsPlaced) {
      const dx = Math.abs(this.currentMission.target.x - this.currentMission.start.x);
      const dy = Math.abs(this.currentMission.target.y - this.currentMission.start.y);

      const hStart = this.cornerChoice === 0 ? pA : pB;
      const vStart = this.cornerChoice === 0 ? pB : pA;

      // Horizontal leg (dx)
      this.drawDashedLine(g, hStart.x, hStart.y, pC.x, pC.y, 0x38e8ff, 0.92, 2.5, 9, 6);
      // Vertical leg (dy)
      this.drawDashedLine(g, vStart.x, vStart.y, pC.x, pC.y, 0xffb84d, 0.92, 2.5, 9, 6);

      // Right-angle square marker at pC
      const sq = Math.min(14, this.cellSize * 0.55);
      const dirX = Math.sign(hStart.x - pC.x) || 1;
      const dirY = Math.sign(vStart.y - pC.y) || 1;
      g.lineStyle(2, 0xe8faff, 0.85);
      g.beginPath();
      g.moveTo(pC.x + dirX * sq, pC.y);
      g.lineTo(pC.x + dirX * sq, pC.y + dirY * sq);
      g.lineTo(pC.x, pC.y + dirY * sq);
      g.strokePath();

      // Corner dot
      g.fillStyle(0xe8faff, 0.95);
      g.fillCircle(pC.x, pC.y, 4);

      // Leg measurement badges
      const midHX = (hStart.x + pC.x) * 0.5;
      const midHY = pC.y + (dirY > 0 ? -16 : 16);
      this.legDxLabel.setText(`dx = ${dx}`).setPosition(midHX, midHY).setVisible(true);

      const midVX = pC.x + (dirX > 0 ? -36 : 36);
      const midVY = (vStart.y + pC.y) * 0.5;
      this.legDyLabel.setText(`dy = ${dy}`).setPosition(midVX, midVY).setVisible(true);

      // Faint preview of direct diagonal hypotenuse
      this.drawDashedLine(g, pA.x, pA.y, pB.x, pB.y, 0x22f59a, 0.38, 1.8, 6, 8);
    } else {
      this.legDxLabel.setVisible(false);
      this.legDyLabel.setVisible(false);
    }

    // 6. Active flight vector trail & shortfall indicator
    const pD = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
    if (this.phase === 'flying' || this.phase === 'docked' || this.phase === 'hovering') {
      g.lineStyle(3, this.phase === 'hovering' ? 0xffb84d : 0x22f59a, 0.88);
      g.lineBetween(pA.x, pA.y, pD.x, pD.y);
    }
    if (this.phase === 'hovering') {
      // Show remaining gap to pad B
      this.drawDashedLine(g, pD.x, pD.y, pB.x, pB.y, 0xff5f6d, 0.85, 2.2, 6, 5);
      // Safe hover pulsing amber ring
      const hPulse = 14 + 6 * Math.sin(this.pulseClock * 5.5);
      g.lineStyle(2.2, 0xffb84d, 0.9);
      g.strokeCircle(pD.x, pD.y, hPulse);
    }

    // 7. Trail particles
    for (const dot of this.trailDots) {
      g.fillStyle(dot.color, dot.alpha * 0.7);
      g.fillCircle(dot.x, dot.y, 3.2);
    }

    // 8. Expanding radar ripple rings (green docking ping / hover alert / leg snap)
    for (const r of this.ripples) {
      g.lineStyle(3, r.color, r.alpha);
      g.strokeCircle(r.x, r.y, r.radius);
      g.lineStyle(1, 0xffffff, r.alpha * 0.45);
      g.strokeCircle(r.x, r.y, Math.max(2, r.radius - 3));
    }

    // 9. Pulsing beacon halos on A and B
    const bPulse = 0.5 + 0.5 * Math.sin(this.pulseClock * 3.4);
    g.lineStyle(1.6, 0x38e8ff, 0.35 + bPulse * 0.35);
    g.strokeCircle(pA.x, pA.y, this.cellSize * (0.95 + bPulse * 0.25));

    const bColor = this.phase === 'docked' ? 0x22f59a : 0xffb84d;
    g.lineStyle(1.8, bColor, 0.4 + bPulse * 0.4);
    g.strokeCircle(pB.x, pB.y, this.cellSize * (0.95 + bPulse * 0.28));
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    alpha: number,
    width: number,
    dashLen: number,
    gapLen: number,
  ): void {
    const dist = Phaser.Math.Distance.Between(x1, y1, x2, y2);
    if (dist < 1) return;
    const ux = (x2 - x1) / dist;
    const uy = (y2 - y1) / dist;
    g.lineStyle(width, color, alpha);
    let d = 0;
    while (d < dist) {
      const end = Math.min(dist, d + dashLen);
      g.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * end, y1 + uy * end);
      d += dashLen + gapLen;
    }
  }

  private drawDashedCircle(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    color: number,
    alpha: number,
    width: number,
    segments: number,
  ): void {
    g.lineStyle(width, color, alpha);
    const step = (Math.PI * 2) / segments;
    for (let i = 0; i < segments; i += 2) {
      const a0 = i * step;
      const a1 = (i + 1) * step;
      g.beginPath();
      g.arc(cx, cy, radius, a0, a1, false);
      g.strokePath();
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const dx = Math.abs(this.currentMission.target.x - this.currentMission.start.x);
    const dy = Math.abs(this.currentMission.target.y - this.currentMission.start.y);
    const screenPos = this.gridToScreen(this.droneGridPos.x, this.droneGridPos.y);
    return {
      screen: this.screenState,
      score: this.score,
      lives: 3,
      streak: this.streak,
      missionIndex: this.missionIndex,
      missionCode: this.currentMission.code,
      phase: this.phase,
      start: { ...this.currentMission.start },
      target: { ...this.currentMission.target },
      dx,
      dy,
      legsPlaced: this.legsPlaced,
      trueDistance: round1(computeDistance(this.currentMission.start, this.currentMission.target)),
      maxBattery: this.getMaxBattery(),
      exactVectors: this.exactVectorsRun,
      player: {
        x: Math.round(screenPos.x),
        y: Math.round(screenPos.y),
        gridX: round1(this.droneGridPos.x),
        gridY: round1(this.droneGridPos.y),
      },
    };
  }

  private emitState(): void {
    this.bus.emit(
      'stateChanged',
      this.getSnapshot(),
      this.currentMission,
      this.saveData?.upgrades ?? { batteryTier: 0, rotorTier: 0, radarTier: 0 },
    );
  }
}
