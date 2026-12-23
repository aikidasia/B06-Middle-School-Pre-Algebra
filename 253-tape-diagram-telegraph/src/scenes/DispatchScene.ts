import Phaser from 'phaser';
import { MAX_BOXES_PER_ROW } from '../levels';
import type { LevelDef } from '../types';

export interface SceneCallbacks {
  onCanvasAdjustPass: (delta: number) => void;
  onCanvasAdjustFreight: (delta: number) => void;
  onTrainDeparted: () => void;
}

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: number;
}

interface HitZone {
  x: number;
  y: number;
  w: number;
  h: number;
  action: 'pass_plus' | 'pass_minus' | 'freight_plus' | 'freight_minus';
}

// Body heights from generated sprite metadata for 1:1 rail-gauge scale matching
const LOCO_BODY_H = 90;
const PASS_BODY_H = 60;
const FREIGHT_BODY_H = 92;

export class DispatchScene extends Phaser.Scene {
  private callbacks: SceneCallbacks | null = null;
  private level: LevelDef | null = null;
  private isTitleMode = true;

  // Board state mirrored from controller
  private passBoxes = 1;
  private freightBoxes = 1;
  private perBoxValue = 5;
  private stamped = false;

  // Animation state
  private elapsed = 0;
  private alarmTimer = 0;
  private stampAnim = 0; // 0..1 when stamped
  private trainOffsetX = 0;
  private trainDeparting = false;
  private trainDepartedNotified = false;
  private trainWobble = 0;
  private titleTrainX = 0;
  private steamPuffs: SteamPuff[] = [];
  private steamAccum = 0;
  private snapPulsePass = 0;
  private snapPulseFreight = 0;

  // Display objects
  private bgImage?: Phaser.GameObjects.Image;
  private gridGfx?: Phaser.GameObjects.Graphics;
  private trackGfx?: Phaser.GameObjects.Graphics;
  private alarmGfx?: Phaser.GameObjects.Graphics;
  private diagramGfx?: Phaser.GameObjects.Graphics;
  private fxGfx?: Phaser.GameObjects.Graphics;
  private trainContainer?: Phaser.GameObjects.Container;
  private klaxonLeft?: Phaser.GameObjects.Image;
  private klaxonRight?: Phaser.GameObjects.Image;
  private stampContainer?: Phaser.GameObjects.Container;
  private stampPlateGfx?: Phaser.GameObjects.Graphics;
  private stampLabel?: Phaser.GameObjects.Text;
  private stampSub?: Phaser.GameObjects.Text;

  // Dynamic text pool for diagram labels
  private labelPassTitle?: Phaser.GameObjects.Text;
  private labelFreightTitle?: Phaser.GameObjects.Text;
  private labelPassTotal?: Phaser.GameObjects.Text;
  private labelFreightTotal?: Phaser.GameObjects.Text;
  private labelBracket?: Phaser.GameObjects.Text;
  private labelCap?: Phaser.GameObjects.Text;
  private boxTextsPass: Phaser.GameObjects.Text[] = [];
  private boxTextsFreight: Phaser.GameObjects.Text[] = [];
  private endcapTexts: Phaser.GameObjects.Text[] = [];
  private hitZones: HitZone[] = [];

  // Layout cache
  private viewW = 1280;
  private viewH = 720;
  private trackY = 170;

  constructor() {
    super('DispatchScene');
  }

  setCallbacks(cb: SceneCallbacks): void {
    this.callbacks = cb;
  }

  preload(): void {
    this.load.image('blueprint_board', 'assets/backgrounds/blueprint_board.png');
    this.load.image('locomotive', 'assets/sprites/locomotive.png');
    this.load.image('passenger_car', 'assets/sprites/passenger_car.png');
    this.load.image('freight_car', 'assets/sprites/freight_car.png');
    this.load.image('klaxon_beacon', 'assets/sprites/klaxon_beacon.png');
    this.load.image('medal_badge', 'assets/sprites/medal_badge.png');
  }

  create(): void {
    // Reset per-run flags cleanly
    this.elapsed = 0;
    this.alarmTimer = 0;
    this.stampAnim = 0;
    this.trainOffsetX = 0;
    this.trainDeparting = false;
    this.trainDepartedNotified = false;
    this.trainWobble = 0;
    this.steamPuffs = [];
    this.hitZones = [];

    this.viewW = this.scale.width;
    this.viewH = this.scale.height;

    // 1. Blueprint background
    this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, 'blueprint_board').setDepth(0);

    // 2. Subtle grid & track graphics
    this.gridGfx = this.add.graphics().setDepth(1);
    this.trackGfx = this.add.graphics().setDepth(2);

    // 3. Train container
    this.trainContainer = this.add.container(0, 0).setDepth(4);

    // 4. Klaxon beacons flanking the track
    this.klaxonLeft = this.add.image(0, 0, 'klaxon_beacon').setDepth(6);
    this.klaxonRight = this.add.image(0, 0, 'klaxon_beacon').setDepth(6);

    // 5. Alarm red light sweep layer
    this.alarmGfx = this.add.graphics().setDepth(5);

    // 6. Tape diagram graphics + texts
    this.diagramGfx = this.add.graphics().setDepth(7);

    const monoStyle = (size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: 'SpaceMono, monospace',
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
    });
    const displayStyle = (size: number, color: string): Phaser.Types.GameObjects.Text.TextStyle => ({
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: `${size}px`,
      fontStyle: 'bold',
      color,
    });

    this.labelPassTitle = this.add.text(0, 0, 'PASSENGER', displayStyle(15, '#ffd07a')).setDepth(8);
    this.labelFreightTitle = this.add.text(0, 0, 'FREIGHT', displayStyle(15, '#95d2e8')).setDepth(8);
    this.labelPassTotal = this.add.text(0, 0, '', monoStyle(14, '#ffd07a')).setDepth(8);
    this.labelFreightTotal = this.add.text(0, 0, '', monoStyle(14, '#95d2e8')).setDepth(8);
    this.labelBracket = this.add.text(0, 0, '', monoStyle(13, '#f4ebd4')).setOrigin(0.5, 0.5).setDepth(8);
    this.labelCap = this.add.text(0, 0, '', monoStyle(12, '#ffd07a')).setOrigin(0.5, 0.5).setDepth(8);

    this.boxTextsPass = [];
    this.boxTextsFreight = [];
    for (let i = 0; i < MAX_BOXES_PER_ROW; i++) {
      this.boxTextsPass.push(
        this.add.text(0, 0, '', monoStyle(16, '#101d2c')).setOrigin(0.5, 0.5).setDepth(8)
      );
      this.boxTextsFreight.push(
        this.add.text(0, 0, '', monoStyle(16, '#f4ebd4')).setOrigin(0.5, 0.5).setDepth(8)
      );
    }

    this.endcapTexts = [];
    for (let i = 0; i < 4; i++) {
      const sym = i % 2 === 0 ? '−' : '+';
      this.endcapTexts.push(
        this.add.text(0, 0, sym, displayStyle(18, '#f4ebd4')).setOrigin(0.5, 0.5).setDepth(9)
      );
    }

    // 7. Particles / FX layer
    this.fxGfx = this.add.graphics().setDepth(10);

    // 8. Heavy mechanical "DISPATCHED" stamp graphic
    this.stampContainer = this.add.container(this.viewW / 2, this.viewH / 2).setDepth(12).setVisible(false);
    this.stampPlateGfx = this.add.graphics();
    this.stampLabel = this.add
      .text(0, -8, 'DISPATCHED', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#4cd48b',
      })
      .setOrigin(0.5, 0.5);
    this.stampSub = this.add
      .text(0, 20, 'WEIGHT BALANCED · CLEAR TO ROLL', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#d6ffea',
      })
      .setOrigin(0.5, 0.5);
    this.stampContainer.add([this.stampPlateGfx, this.stampLabel, this.stampSub]);
    this.stampContainer.setAngle(-7);

    // Pointer interaction directly on canvas tape diagram endcaps
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.isTitleMode || this.stamped) return;
      for (const hz of this.hitZones) {
        if (
          pointer.x >= hz.x &&
          pointer.x <= hz.x + hz.w &&
          pointer.y >= hz.y &&
          pointer.y <= hz.y + hz.h
        ) {
          if (hz.action === 'pass_plus') this.callbacks?.onCanvasAdjustPass(1);
          else if (hz.action === 'pass_minus') this.callbacks?.onCanvasAdjustPass(-1);
          else if (hz.action === 'freight_plus') this.callbacks?.onCanvasAdjustFreight(1);
          else if (hz.action === 'freight_minus') this.callbacks?.onCanvasAdjustFreight(-1);
          return;
        }
      }
    });

    this.scale.on('resize', this.onResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResize, this);
    });

    this.rebuildTrainSprites();
    this.layout(this.viewW, this.viewH);
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    this.layout(gameSize.width, gameSize.height);
  }

  setTitleMode(active: boolean): void {
    this.isTitleMode = active;
    this.titleTrainX = -160;
    if (active) {
      this.passBoxes = 2;
      this.freightBoxes = 3;
      this.perBoxValue = 8;
      this.stamped = false;
      this.trainDeparting = false;
      this.alarmTimer = 0;
    }
    this.rebuildTrainSprites();
    this.layout(this.viewW, this.viewH);
  }

  syncBoard(
    level: LevelDef,
    passBoxes: number,
    freightBoxes: number,
    perBoxValue: number,
    stamped: boolean,
    changedRow?: 'pass' | 'freight'
  ): void {
    const carsChanged =
      this.passBoxes !== passBoxes || this.freightBoxes !== freightBoxes || this.level?.id !== level.id;
    this.level = level;
    this.passBoxes = passBoxes;
    this.freightBoxes = freightBoxes;
    this.perBoxValue = perBoxValue;
    this.stamped = stamped;

    if (changedRow === 'pass') this.snapPulsePass = 1;
    if (changedRow === 'freight') this.snapPulseFreight = 1;

    if (!stamped) {
      this.trainDeparting = false;
      this.trainDepartedNotified = false;
      this.trainOffsetX = 0;
      this.stampAnim = 0;
      this.stampContainer?.setVisible(false);
    }

    if (carsChanged) {
      this.rebuildTrainSprites();
    }
    this.drawDiagram();
  }

  triggerAlarm(): void {
    this.alarmTimer = 2.0;
    this.trainWobble = 1.0;
    this.cameras.main?.shake(160, 0.006);
    // Burst crimson warning sparks from train
    for (let i = 0; i < 16; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
      this.steamPuffs.push({
        x: this.viewW * 0.5 + (Math.random() - 0.5) * 180,
        y: this.trackY + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 3 + Math.random() * 4,
        alpha: 0.95,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.25,
        color: 0xff5252,
      });
    }
  }

  triggerDispatchSuccess(): void {
    this.stamped = true;
    this.alarmTimer = 0;
    this.stampAnim = 0.01;
    this.trainDeparting = true;
    this.trainDepartedNotified = false;
    this.cameras.main?.shake(220, 0.009);

    if (this.stampContainer && this.stampPlateGfx) {
      this.stampContainer.setVisible(true);
      this.stampContainer.setScale(2.1);
      this.stampContainer.setAlpha(0.95);
      this.stampPlateGfx.clear();
      this.stampPlateGfx.fillStyle(0x0b2a1d, 0.92);
      this.stampPlateGfx.fillRoundedRect(-146, -42, 292, 84, 8);
      this.stampPlateGfx.lineStyle(4, 0x4cd48b, 1);
      this.stampPlateGfx.strokeRoundedRect(-146, -42, 292, 84, 8);
      this.stampPlateGfx.lineStyle(1.5, 0xd6ffea, 0.55);
      this.stampPlateGfx.strokeRoundedRect(-138, -34, 276, 68, 5);
    }

    // Burst brass celebration sparks
    const cx = this.viewW * 0.5;
    const cy = this.viewH * 0.52;
    for (let i = 0; i < 24; i++) {
      const ang = (i / 24) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 70 + Math.random() * 160;
      this.steamPuffs.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 3 + Math.random() * 4,
        alpha: 1,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
        color: i % 2 === 0 ? 0xffd07a : 0x4cd48b,
      });
    }

    this.drawDiagram();
  }

  private rebuildTrainSprites(): void {
    if (!this.trainContainer) return;
    this.trainContainer.removeAll(true);

    const compact = this.viewH < 480 || this.viewW < 860;
    const targetGaugeH = compact ? 22 : 34;

    const locoScale = targetGaugeH / LOCO_BODY_H;
    const passScale = targetGaugeH / PASS_BODY_H;
    const freightScale = targetGaugeH / FREIGHT_BODY_H;

    // Effective visual lengths (tight body widths * scale + tiny coupler gap)
    const locoLen = 370 * locoScale;
    const passLen = 296 * passScale;
    const freightLen = 292 * freightScale;
    const gap = compact ? 2 : 4;

    // Assemble left-to-right: Freight cars -> Passenger cars -> Locomotive (front, facing right)
    const totalCars = this.freightBoxes + this.passBoxes;
    const maxDisplayCars = Math.min(totalCars, 14);
    const totalW =
      locoLen +
      this.passBoxes * (passLen + gap) +
      this.freightBoxes * (freightLen + gap);

    // Shrink slightly if very long train on narrow screen
    const maxAvailW = this.viewW * 0.78;
    const fitScale = totalW > maxAvailW ? maxAvailW / totalW : 1;

    let cursorX = -(totalW * fitScale) / 2;

    for (let i = 0; i < this.freightBoxes && i < maxDisplayCars; i++) {
      const w = freightLen * fitScale;
      const car = this.add.image(cursorX + w / 2, 0, 'freight_car');
      car.setScale(freightScale * fitScale);
      this.trainContainer.add(car);
      cursorX += w + gap * fitScale;
    }

    for (let i = 0; i < this.passBoxes; i++) {
      const w = passLen * fitScale;
      const car = this.add.image(cursorX + w / 2, 0, 'passenger_car');
      car.setScale(passScale * fitScale);
      this.trainContainer.add(car);
      cursorX += w + gap * fitScale;
    }

    const locoW = locoLen * fitScale;
    const loco = this.add.image(cursorX + locoW / 2, 0, 'locomotive');
    loco.setScale(locoScale * fitScale);
    this.trainContainer.add(loco);
  }

  private layout(w: number, h: number): void {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(240, h);

    if (this.bgImage) {
      this.bgImage.setPosition(this.viewW / 2, this.viewH / 2);
      const scale = Math.max(this.viewW / 2048, this.viewH / 1024);
      this.bgImage.setScale(scale);
    }

    const compact = this.viewH < 480 || this.viewW < 860;
    const topSafe = compact ? 74 : 108;
    const bottomSafe = compact ? 92 : 124;
    const usableH = Math.max(120, this.viewH - topSafe - bottomSafe);

    this.trackY = topSafe + usableH * 0.2;

    if (this.klaxonLeft && this.klaxonRight) {
      const ks = compact ? 0.13 : 0.19;
      const marginX = compact ? 30 : 54;
      this.klaxonLeft.setPosition(marginX, this.trackY).setScale(ks);
      this.klaxonRight.setPosition(this.viewW - marginX, this.trackY).setScale(ks);
    }

    if (this.stampContainer) {
      this.stampContainer.setPosition(this.viewW / 2, topSafe + usableH * 0.62);
    }

    this.rebuildTrainSprites();
    this.drawGridAndTrack();
    this.drawDiagram();
  }

  private drawGridAndTrack(): void {
    if (!this.gridGfx || !this.trackGfx) return;
    const w = this.viewW;
    const h = this.viewH;
    const compact = h < 480 || w < 860;

    this.gridGfx.clear();
    // Subtle secondary drafting grid lines
    const step = compact ? 32 : 44;
    this.gridGfx.lineStyle(1, 0x6ea9cf, 0.08);
    for (let x = step; x < w; x += step) {
      this.gridGfx.beginPath();
      this.gridGfx.moveTo(x, 0);
      this.gridGfx.lineTo(x, h);
      this.gridGfx.strokePath();
    }
    for (let y = step; y < h; y += step) {
      this.gridGfx.beginPath();
      this.gridGfx.moveTo(0, y);
      this.gridGfx.lineTo(w, y);
      this.gridGfx.strokePath();
    }

    // Track bed across upper dispatch yard
    this.trackGfx.clear();
    const ty = this.trackY;
    const railHalf = compact ? 9 : 14;
    const bedHalf = compact ? 18 : 26;

    // Gravel ballast strip
    this.trackGfx.fillStyle(0x091626, 0.72);
    this.trackGfx.fillRect(0, ty - bedHalf, w, bedHalf * 2);
    this.trackGfx.lineStyle(1, 0xc99646, 0.35);
    this.trackGfx.lineBetween(0, ty - bedHalf, w, ty - bedHalf);
    this.trackGfx.lineBetween(0, ty + bedHalf, w, ty + bedHalf);

    // Timber ties
    const tieStep = compact ? 14 : 18;
    this.trackGfx.fillStyle(0x3a4d63, 0.75);
    for (let x = 6; x < w; x += tieStep) {
      this.trackGfx.fillRect(x, ty - railHalf - 4, 4, (railHalf + 4) * 2);
    }

    // Twin steel rails
    this.trackGfx.lineStyle(2.5, 0xa8cbe0, 0.85);
    this.trackGfx.lineBetween(0, ty - railHalf, w, ty - railHalf);
    this.trackGfx.lineBetween(0, ty + railHalf, w, ty + railHalf);
  }

  private drawDiagram(): void {
    if (!this.diagramGfx) return;
    this.diagramGfx.clear();
    this.hitZones = [];

    const w = this.viewW;
    const h = this.viewH;
    const compact = h < 480 || w < 860;

    // Hide diagram texts in title mode so the title card stays clean
    const showDiag = !this.isTitleMode;
    this.labelPassTitle?.setVisible(showDiag);
    this.labelFreightTitle?.setVisible(showDiag);
    this.labelPassTotal?.setVisible(showDiag);
    this.labelFreightTotal?.setVisible(showDiag);
    this.labelBracket?.setVisible(showDiag);
    this.labelCap?.setVisible(showDiag && Boolean(this.level?.carCap));
    for (const t of this.boxTextsPass) t.setVisible(false);
    for (const t of this.boxTextsFreight) t.setVisible(false);
    for (const t of this.endcapTexts) t.setVisible(showDiag && !this.stamped);

    if (!showDiag) return;

    const topSafe = compact ? 66 : 108;
    const bottomSafe = compact ? 76 : 124;
    const usableH = Math.max(110, h - topSafe - bottomSafe);

    // Blueprint drafting frame around the tape diagram work area
    const boardPadX = compact ? 14 : 48;
    const boardX = boardPadX;
    const boardW = w - boardPadX * 2;
    const boardY = topSafe + usableH * 0.34;
    const boardH = usableH * 0.62;

    this.diagramGfx.fillStyle(0x0b1b2d, 0.78);
    this.diagramGfx.fillRoundedRect(boardX, boardY, boardW, boardH, 10);
    this.diagramGfx.lineStyle(1.5, 0xc99646, 0.55);
    this.diagramGfx.strokeRoundedRect(boardX, boardY, boardW, boardH, 10);

    // Compute aligned tape bar geometry
    const labelColW = compact ? 86 : 126;
    const rightReserveW = compact ? 130 : 185;
    const barStartX = boardX + labelColW;
    const availBarW = Math.max(140, boardW - labelColW - rightReserveW);

    const maxCols = Math.max(MAX_BOXES_PER_ROW, this.passBoxes, this.freightBoxes);
    const boxGap = compact ? 4 : 6;
    const boxW = Math.min(compact ? 58 : 88, Math.floor((availBarW - boxGap * (maxCols - 1)) / maxCols));
    const rowH = Math.min(compact ? 30 : 54, Math.floor(boardH * 0.27));
    const rowGap = compact ? 8 : 16;

    const row1Y = boardY + (boardH - (rowH * 2 + rowGap + (compact ? 22 : 30))) / 2 + 2;
    const row2Y = row1Y + rowH + rowGap;

    const overCap = Boolean(this.level?.carCap && this.perBoxValue > this.level.carCap);
    const cellLabel = `${this.perBoxValue}t`;

    // Row 1: PASSENGER (Warm Amber)
    this.labelPassTitle?.setFontSize(compact ? 12 : 15).setPosition(boardX + 12, row1Y + rowH / 2 - (compact ? 13 : 16));
    this.labelPassTotal
      ?.setFontSize(compact ? 11 : 13)
      .setPosition(boardX + 12, row1Y + rowH / 2 + 2)
      .setText(this.stamped ? `${this.passBoxes * this.perBoxValue} tons` : `${this.passBoxes} box${this.passBoxes > 1 ? 'es' : ''}`);

    // Row 2: FREIGHT (Slate-Teal)
    this.labelFreightTitle?.setFontSize(compact ? 12 : 15).setPosition(boardX + 12, row2Y + rowH / 2 - (compact ? 13 : 16));
    this.labelFreightTotal
      ?.setFontSize(compact ? 11 : 13)
      .setPosition(boardX + 12, row2Y + rowH / 2 + 2)
      .setText(this.stamped ? `${this.freightBoxes * this.perBoxValue} tons` : `${this.freightBoxes} box${this.freightBoxes > 1 ? 'es' : ''}`);

    // Draw faint column alignment guidelines across both rows
    const maxActive = Math.max(this.passBoxes, this.freightBoxes);
    this.diagramGfx.lineStyle(1, 0x8cc3e6, 0.16);
    for (let c = 0; c <= maxActive; c++) {
      const gx = barStartX + c * (boxW + boxGap) - boxGap / 2;
      this.diagramGfx.lineBetween(gx, row1Y - 6, gx, row2Y + rowH + 6);
    }

    // Draw Passenger segments
    const passGrow = this.snapPulsePass * 3;
    for (let i = 0; i < this.passBoxes; i++) {
      const x = barStartX + i * (boxW + boxGap);
      const isLast = i === this.passBoxes - 1;
      const expand = isLast ? passGrow : 0;

      // Glow backing
      this.diagramGfx.fillStyle(overCap ? 0xe84848 : 0xf2a83b, this.stamped ? 0.35 : 0.18);
      this.diagramGfx.fillRoundedRect(x - 2 - expand, row1Y - 2 - expand, boxW + 4 + expand * 2, rowH + 4 + expand * 2, 6);

      // Segment fill
      this.diagramGfx.fillStyle(overCap ? 0xc93b3b : 0xf2a83b, this.stamped ? 1 : 0.88);
      this.diagramGfx.fillRoundedRect(x - expand, row1Y - expand, boxW + expand * 2, rowH + expand * 2, 5);

      // Top highlight bevel
      this.diagramGfx.fillStyle(0xffe6a8, 0.32);
      this.diagramGfx.fillRect(x + 3, row1Y + 2, boxW - 6, 4);

      // Crisp border
      this.diagramGfx.lineStyle(2, this.stamped ? 0x4cd48b : 0xffe09e, 0.95);
      this.diagramGfx.strokeRoundedRect(x - expand, row1Y - expand, boxW + expand * 2, rowH + expand * 2, 5);

      const txt = this.boxTextsPass[i];
      if (txt) {
        txt
          .setVisible(true)
          .setFontSize(compact ? 13 : 17)
          .setColor(overCap ? '#fff0f0' : '#111e2d')
          .setText(cellLabel)
          .setPosition(x + boxW / 2, row1Y + rowH / 2);
      }
    }

    // Draw Freight segments
    const freightGrow = this.snapPulseFreight * 3;
    for (let i = 0; i < this.freightBoxes; i++) {
      const x = barStartX + i * (boxW + boxGap);
      const isLast = i === this.freightBoxes - 1;
      const expand = isLast ? freightGrow : 0;

      this.diagramGfx.fillStyle(overCap ? 0xe84848 : 0x5fa0b8, this.stamped ? 0.35 : 0.18);
      this.diagramGfx.fillRoundedRect(x - 2 - expand, row2Y - 2 - expand, boxW + 4 + expand * 2, rowH + 4 + expand * 2, 6);

      this.diagramGfx.fillStyle(overCap ? 0x9c2f34 : 0x3b768f, this.stamped ? 1 : 0.92);
      this.diagramGfx.fillRoundedRect(x - expand, row2Y - expand, boxW + expand * 2, rowH + expand * 2, 5);

      this.diagramGfx.fillStyle(0xb5e7fa, 0.25);
      this.diagramGfx.fillRect(x + 3, row2Y + 2, boxW - 6, 4);

      this.diagramGfx.lineStyle(2, this.stamped ? 0x4cd48b : 0x95d2e8, 0.95);
      this.diagramGfx.strokeRoundedRect(x - expand, row2Y - expand, boxW + expand * 2, rowH + expand * 2, 5);

      const txt = this.boxTextsFreight[i];
      if (txt) {
        txt
          .setVisible(true)
          .setFontSize(compact ? 13 : 17)
          .setColor('#f4ebd4')
          .setText(cellLabel)
          .setPosition(x + boxW / 2, row2Y + rowH / 2);
      }
    }

    // Interactive on-canvas endcap +/- buttons next to each bar
    if (!this.stamped) {
      const btnSize = compact ? 26 : 32;
      const passEndX = barStartX + this.passBoxes * (boxW + boxGap) + 6;
      const freightEndX = barStartX + this.freightBoxes * (boxW + boxGap) + 6;

      const drawCapBtn = (
        x: number,
        y: number,
        color: number,
        action: HitZone['action'],
        textIdx: number
      ) => {
        this.diagramGfx!.fillStyle(0x132b45, 0.95);
        this.diagramGfx!.fillRoundedRect(x, y, btnSize, btnSize, 5);
        this.diagramGfx!.lineStyle(1.5, color, 0.9);
        this.diagramGfx!.strokeRoundedRect(x, y, btnSize, btnSize, 5);
        this.endcapTexts[textIdx]?.setFontSize(compact ? 15 : 18).setPosition(x + btnSize / 2, y + btnSize / 2);
        this.hitZones.push({ x: x - 4, y: y - 4, w: btnSize + 8, h: btnSize + 8, action });
      };

      drawCapBtn(passEndX, row1Y + (rowH - btnSize) / 2, 0xf2a83b, 'pass_minus', 0);
      drawCapBtn(passEndX + btnSize + 5, row1Y + (rowH - btnSize) / 2, 0xf2a83b, 'pass_plus', 1);
      drawCapBtn(freightEndX, row2Y + (rowH - btnSize) / 2, 0x95d2e8, 'freight_minus', 2);
      drawCapBtn(freightEndX + btnSize + 5, row2Y + (rowH - btnSize) / 2, 0x95d2e8, 'freight_plus', 3);
    }

    // Blueprint Drafting Brackets (Total vs Difference)
    const bracketY = row2Y + rowH + (compact ? 12 : 16);
    if (this.level) {
      if (this.level.problemType === 'total') {
        const totalBoxes = this.passBoxes + this.freightBoxes;
        const spanEndX = barStartX + maxActive * (boxW + boxGap) - boxGap;
        this.diagramGfx.lineStyle(1.5, 0xf4ebd4, 0.65);
        this.diagramGfx.lineBetween(barStartX, bracketY - 4, barStartX, bracketY + 3);
        this.diagramGfx.lineBetween(barStartX, bracketY + 3, spanEndX, bracketY + 3);
        this.diagramGfx.lineBetween(spanEndX, bracketY - 4, spanEndX, bracketY + 3);

        const totalCenterX = Math.max(boardX + (compact ? 145 : 210), (barStartX + spanEndX) / 2);
        this.labelBracket
          ?.setFontSize(compact ? 11 : 13)
          .setColor('#f4ebd4')
          .setPosition(totalCenterX, bracketY + (compact ? 12 : 15))
          .setText(
            `TOTAL ACTIVE: ${this.passBoxes} + ${this.freightBoxes} = ${totalBoxes} BOXES  ·  TARGET: ${this.level.givenValue} t`
          );
      } else {
        // Difference bracket spanning ONLY the excess boxes!
        const minB = Math.min(this.passBoxes, this.freightBoxes);
        const maxB = Math.max(this.passBoxes, this.freightBoxes);
        const diffBoxes = maxB - minB;
        const cutX = barStartX + minB * (boxW + boxGap) - boxGap / 2;
        const endX = barStartX + maxB * (boxW + boxGap) - boxGap;

        // Dashed vertical alignment divider at min(P, F)
        this.diagramGfx.lineStyle(2, 0xffd07a, 0.85);
        for (let dy = row1Y - 6; dy < row2Y + rowH + 6; dy += 8) {
          this.diagramGfx.lineBetween(cutX, dy, cutX, Math.min(dy + 4, row2Y + rowH + 6));
        }

        if (diffBoxes > 0) {
          this.diagramGfx.lineStyle(2, 0xffd07a, 0.9);
          this.diagramGfx.lineBetween(cutX + 2, bracketY - 4, cutX + 2, bracketY + 3);
          this.diagramGfx.lineBetween(cutX + 2, bracketY + 3, endX, bracketY + 3);
          this.diagramGfx.lineBetween(endX, bracketY - 4, endX, bracketY + 3);
          const diffCenterX = Math.min(
            boardX + boardW - (compact ? 145 : 210),
            Math.max(boardX + (compact ? 145 : 210), (cutX + endX) / 2)
          );
          this.labelBracket
            ?.setFontSize(compact ? 11 : 13)
            .setColor('#ffd07a')
            .setPosition(diffCenterX, bracketY + (compact ? 12 : 15))
            .setText(`DIFFERENCE: ${diffBoxes} EXTRA BOX${diffBoxes > 1 ? 'ES' : ''}  ·  TARGET: ${this.level.givenValue} t`);
        } else {
          this.labelBracket
            ?.setFontSize(compact ? 11 : 13)
            .setColor('#ffd07a')
            .setPosition(boardX + boardW * 0.5, bracketY + (compact ? 12 : 15))
            .setText(`DIFFERENCE: 0 EXTRA BOXES  ·  TARGET: ${this.level.givenValue} t`);
        }
      }

      if (this.level.carCap !== undefined && this.labelCap) {
        const capX = boardX + boardW - (compact ? 70 : 96);
        const capY = boardY + (compact ? 16 : 20);
        this.diagramGfx.fillStyle(overCap ? 0x70161d : 0x16314c, 0.92);
        this.diagramGfx.fillRoundedRect(capX - (compact ? 58 : 76), capY - 12, compact ? 116 : 152, 24, 5);
        this.diagramGfx.lineStyle(1.5, overCap ? 0xff5252 : 0xf2a83b, 0.9);
        this.diagramGfx.strokeRoundedRect(capX - (compact ? 58 : 76), capY - 12, compact ? 116 : 152, 24, 5);
        this.labelCap
          .setFontSize(compact ? 10 : 12)
          .setColor(overCap ? '#ffd2d2' : '#ffd07a')
          .setPosition(capX, capY)
          .setText(`CAP ≤ ${this.level.carCap} t/BOX`);
      }
    }
  }

  stepSim(dt: number): void {
    this.elapsed += dt;

    // Decay snap pulses
    let needRedraw = false;
    if (this.snapPulsePass > 0) {
      this.snapPulsePass = Math.max(0, this.snapPulsePass - dt * 5);
      needRedraw = true;
    }
    if (this.snapPulseFreight > 0) {
      this.snapPulseFreight = Math.max(0, this.snapPulseFreight - dt * 5);
      needRedraw = true;
    }
    if (needRedraw) this.drawDiagram();

    // Update train motion
    if (this.trainContainer) {
      if (this.isTitleMode) {
        this.titleTrainX += dt * 78;
        if (this.titleTrainX > this.viewW + 260) {
          this.titleTrainX = -260;
        }
        this.trainContainer.setPosition(this.titleTrainX, this.trackY);
        this.trainContainer.setAngle(0);
      } else if (this.trainDeparting) {
        this.trainOffsetX += dt * (220 + this.trainOffsetX * 1.4);
        this.trainContainer.setPosition(this.viewW * 0.5 + this.trainOffsetX, this.trackY);
        this.trainContainer.setAngle(0);
        if (!this.trainDepartedNotified && this.trainOffsetX > this.viewW * 0.65) {
          this.trainDepartedNotified = true;
          this.callbacks?.onTrainDeparted();
        }
      } else {
        const idleBob = Math.sin(this.elapsed * 3.2) * 0.8;
        const wobbleAngle = this.trainWobble > 0 ? Math.sin(this.elapsed * 42) * 3.2 * this.trainWobble : 0;
        const wobbleX = this.trainWobble > 0 ? Math.sin(this.elapsed * 55) * 6 * this.trainWobble : 0;
        this.trainContainer.setPosition(this.viewW * 0.5 + wobbleX, this.trackY + idleBob);
        this.trainContainer.setAngle(wobbleAngle);
      }
    }

    if (this.trainWobble > 0) {
      this.trainWobble = Math.max(0, this.trainWobble - dt * 1.4);
    }

    // Stamp impact settle
    if (this.stampAnim > 0 && this.stampAnim < 1 && this.stampContainer) {
      this.stampAnim = Math.min(1, this.stampAnim + dt * 5.2);
      const ease = 1 - Math.pow(1 - this.stampAnim, 3);
      const scale = 2.1 - 1.1 * ease;
      this.stampContainer.setScale(scale);
    }

    // Emit gentle locomotive steam puffs when moving or idling
    this.steamAccum += dt;
    const steamRate = this.trainDeparting ? 0.045 : this.isTitleMode ? 0.14 : 0.32;
    if (this.steamAccum >= steamRate && this.trainContainer) {
      this.steamAccum = 0;
      const bounds = this.trainContainer.getBounds();
      const stackX = bounds.right - 26;
      const stackY = this.trackY - 4;
      if (stackX > -40 && stackX < this.viewW + 40) {
        this.steamPuffs.push({
          x: stackX,
          y: stackY,
          vx: this.trainDeparting ? -48 : -18,
          vy: -16 - Math.random() * 14,
          radius: 4 + Math.random() * 4,
          alpha: 0.45,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.35,
          color: 0xf4ebd4,
        });
      }
    }

    // Update red alarm klaxon lights
    if (this.alarmGfx) {
      this.alarmGfx.clear();
      if (this.alarmTimer > 0) {
        this.alarmTimer = Math.max(0, this.alarmTimer - dt);
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 18);
        const fade = Math.min(1, this.alarmTimer * 1.5);

        // Full-board crimson klaxon flash wash
        this.alarmGfx.fillStyle(0xe82828, 0.16 * pulse * fade);
        this.alarmGfx.fillRect(0, 0, this.viewW, this.viewH);

        // Rotating spotlight cones from both klaxon beacons
        const drawBeam = (bx: number, by: number, phase: number) => {
          const ang = this.elapsed * 7.5 + phase;
          const len = Math.max(this.viewW, this.viewH) * 0.55;
          const spread = 0.24;
          this.alarmGfx!.fillStyle(0xff3838, 0.26 * fade);
          this.alarmGfx!.beginPath();
          this.alarmGfx!.moveTo(bx, by);
          this.alarmGfx!.lineTo(bx + Math.cos(ang - spread) * len, by + Math.sin(ang - spread) * len);
          this.alarmGfx!.lineTo(bx + Math.cos(ang + spread) * len, by + Math.sin(ang + spread) * len);
          this.alarmGfx!.closePath();
          this.alarmGfx!.fillPath();

          // Opposite beam
          const ang2 = ang + Math.PI;
          this.alarmGfx!.beginPath();
          this.alarmGfx!.moveTo(bx, by);
          this.alarmGfx!.lineTo(bx + Math.cos(ang2 - spread) * len, by + Math.sin(ang2 - spread) * len);
          this.alarmGfx!.lineTo(bx + Math.cos(ang2 + spread) * len, by + Math.sin(ang2 + spread) * len);
          this.alarmGfx!.closePath();
          this.alarmGfx!.fillPath();
        };

        if (this.klaxonLeft) drawBeam(this.klaxonLeft.x, this.klaxonLeft.y, 0);
        if (this.klaxonRight) drawBeam(this.klaxonRight.x, this.klaxonRight.y, Math.PI * 0.5);

        this.klaxonLeft?.setRotation(this.elapsed * 6);
        this.klaxonRight?.setRotation(-this.elapsed * 6);
      } else {
        this.klaxonLeft?.setRotation(0);
        this.klaxonRight?.setRotation(0);
      }
    }

    // Update & render particles
    if (this.fxGfx) {
      this.fxGfx.clear();
      for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
        const p = this.steamPuffs[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.steamPuffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const frac = 1 - p.life / p.maxLife;
        const r = p.radius * (1 + (1 - frac) * 0.9);
        this.fxGfx.fillStyle(p.color, p.alpha * frac);
        this.fxGfx.fillCircle(p.x, p.y, r);
      }
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSim(dt);
  }
}
