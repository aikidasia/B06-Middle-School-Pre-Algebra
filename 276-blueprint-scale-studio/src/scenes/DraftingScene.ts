import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { COMMISSIONS } from '../commissions';
import type { StudioAudio } from '../audioManager';
import type {
  Commission,
  CommissionPhase,
  CommissionResult,
  FeedbackMessage,
  GameStateSnapshot,
  ScreenState,
} from '../types';

export interface SceneEvents {
  ready: () => void;
  stateChanged: (snapshot: GameStateSnapshot) => void;
  feedback: (msg: FeedbackMessage | null) => void;
  commissionComplete: (result: CommissionResult) => void;
  portfolioComplete: (snapshot: GameStateSnapshot) => void;
}

interface BoardRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface ParadeWorker {
  sprite: Phaser.GameObjects.Image;
  progress: number; // 0..1 around perimeter
  speed: number;
  bobPhase: number;
}

interface DustParticle {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

export class DraftingScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<SceneEvents>();
  private audio!: StudioAudio;

  // Game state
  private screen: ScreenState = 'title';
  private commissionIndex = 0;
  private phase: CommissionPhase = 'length';
  private score = 0;
  private totalRibbons = 0;
  private elapsedSeconds = 0;
  private commissionStartTime = 0;
  private mistakes = 0;

  // Current commission interactive values
  private currentWidth = 4;
  private currentLength = 3;
  private pavingOrder = 12;
  private lastDeliveredOrder: number | null = null;
  private showUnitSquareHint = false;

  // Layout geometry (computed in layoutScene)
  private bpBoard: BoardRect = { x: 40, y: 80, w: 320, h: 400 };
  private realBoard: BoardRect = { x: 420, y: 80, w: 720, h: 400 };
  private bpCellPx = 40;
  private bpOriginX = 0;
  private bpOriginY = 0;
  private realCellPx = 28;
  private realOriginX = 0;
  private realOriginY = 0;

  // Persistent display objects
  private bgImage!: Phaser.GameObjects.Image;
  private boardGfx!: Phaser.GameObjects.Graphics;
  private plazaGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private dividerSprite!: Phaser.GameObjects.Image;

  // Dynamic layers
  private propSprites: Phaser.GameObjects.Image[] = [];
  private tileSprites: Phaser.GameObjects.Image[] = [];
  private labelTexts: Phaser.GameObjects.Text[] = [];
  private workers: ParadeWorker[] = [];
  private particles: DustParticle[] = [];

  // Interactive drag state
  private dragMode: 'none' | 'corner' | 'right' | 'bottom' = 'none';
  private dividerTargetX = 320;
  private dividerTargetY = 260;
  private dividerIdleTime = 0;

  // Parade animation state
  private paradeTimer = 0;
  private paradeDuration = 2.35;
  private paradeTilesRevealed = 0;
  private paradeTotalTiles = 0;

  private boundResize!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DraftingScene' });
  }

  public attachAudio(audio: StudioAudio): void {
    this.audio = audio;
  }

  preload(): void {
    this.load.image('drafting_table', 'assets/backgrounds/drafting_table.png');
    this.load.image('balsa_pavilion', 'assets/sprites/balsa_pavilion.png');
    this.load.image('balsa_tower', 'assets/sprites/balsa_tower.png');
    this.load.image('balsa_tree', 'assets/sprites/balsa_tree.png');
    this.load.image('brass_divider', 'assets/sprites/brass_divider.png');
    this.load.image('paving_tile', 'assets/sprites/paving_tile.png');
    this.load.image('golden_ribbon', 'assets/sprites/golden_ribbon.png');
    this.load.image('architect_worker', 'assets/sprites/architect_worker.png');
  }

  create(): void {
    // Reset per-run collections safely on scene create/restart
    this.propSprites = [];
    this.tileSprites = [];
    this.labelTexts = [];
    this.workers = [];
    this.particles = [];
    this.dragMode = 'none';

    // Background drafting table
    this.bgImage = this.add.image(0, 0, 'drafting_table').setOrigin(0.5, 0.5).setDepth(0);

    // Layer graphics
    this.boardGfx = this.add.graphics().setDepth(10);
    this.plazaGfx = this.add.graphics().setDepth(20);
    this.overlayGfx = this.add.graphics().setDepth(45);

    // Brass divider tool (architect's player cursor/avatar)
    this.dividerSprite = this.add
      .image(320, 260, 'brass_divider')
      .setOrigin(0.5, 0.92)
      .setScale(0.42)
      .setAngle(-18)
      .setDepth(60);

    // Pointer interaction for dragging the full-scale plaza handles
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerup', this.handlePointerUp, this);
    this.input.on('pointerupoutside', this.handlePointerUp, this);

    this.boundResize = () => {
      this.layoutScene();
      this.redrawAll();
    };
    this.scale.on('resize', this.boundResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.boundResize);
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.off('pointermove', this.handlePointerMove, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.off('pointerupoutside', this.handlePointerUp, this);
      this.clearDynamicObjects();
    });

    this.loadCommission(0, false);
    this.layoutScene();
    this.redrawAll();

    this.bus.emit('ready');
    this.emitState();
  }

  public get currentCommission(): Commission {
    return COMMISSIONS[Math.min(this.commissionIndex, COMMISSIONS.length - 1)];
  }

  public getSnapshot(): GameStateSnapshot {
    const c = this.currentCommission;
    const bpArea = c.bpWidth * c.bpLength;
    const targetW = c.bpWidth * c.scaleFactor;
    const targetL = c.bpLength * c.scaleFactor;
    const targetArea = targetW * targetL;
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      ribbons: this.totalRibbons,
      maxRibbons: COMMISSIONS.length * 3,
      commissionIndex: this.commissionIndex,
      totalCommissions: COMMISSIONS.length,
      commissionName: c.name,
      scaleFactor: c.scaleFactor,
      phase: this.phase,
      bpWidth: c.bpWidth,
      bpLength: c.bpLength,
      bpArea,
      currentWidth: this.currentWidth,
      currentLength: this.currentLength,
      targetWidth: targetW,
      targetLength: targetL,
      pavingOrder: this.pavingOrder,
      targetArea,
      elapsedSeconds: Math.floor(this.elapsedSeconds),
      mistakes: this.mistakes,
      player: {
        x: Math.round(this.dividerSprite ? this.dividerSprite.x : 0),
        y: Math.round(this.dividerSprite ? this.dividerSprite.y : 0),
      },
    };
  }

  private emitState(): void {
    this.bus.emit('stateChanged', this.getSnapshot());
  }

  // --- Public Controls ---

  public startGame(): void {
    if (this.screen === 'playing') return;
    this.audio?.unlockAndStartBgm();
    this.audio?.playRustle();
    this.screen = 'playing';
    this.score = 0;
    this.totalRibbons = 0;
    this.elapsedSeconds = 0;
    this.loadCommission(0, true);
    this.emitState();
  }

  public restartPortfolio(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.playRustle();
    this.screen = 'playing';
    this.score = 0;
    this.totalRibbons = 0;
    this.elapsedSeconds = 0;
    this.loadCommission(0, true);
    this.emitState();
  }

  public adjustWidth(delta: number): void {
    if (this.screen !== 'playing' || this.phase !== 'length') return;
    const c = this.currentCommission;
    const next = Phaser.Math.Clamp(this.currentWidth + delta, 1, c.maxRealW);
    if (next !== this.currentWidth) {
      this.currentWidth = next;
      this.audio?.playClick(0.95 + (next / c.maxRealW) * 0.25);
      this.moveDividerToPlazaCorner();
      this.redrawPlazaAndOverlay();
      this.emitState();
    }
  }

  public adjustLength(delta: number): void {
    if (this.screen !== 'playing' || this.phase !== 'length') return;
    const c = this.currentCommission;
    const next = Phaser.Math.Clamp(this.currentLength + delta, 1, c.maxRealL);
    if (next !== this.currentLength) {
      this.currentLength = next;
      this.audio?.playClick(0.95 + (next / c.maxRealL) * 0.25);
      this.moveDividerToPlazaCorner();
      this.redrawPlazaAndOverlay();
      this.emitState();
    }
  }

  public setDimensions(w: number, l: number): void {
    if (this.screen !== 'playing' || this.phase !== 'length') return;
    const c = this.currentCommission;
    this.currentWidth = Phaser.Math.Clamp(Math.round(w), 1, c.maxRealW);
    this.currentLength = Phaser.Math.Clamp(Math.round(l), 1, c.maxRealL);
    this.moveDividerToPlazaCorner();
    this.redrawPlazaAndOverlay();
    this.emitState();
  }

  public lockDimensions(): void {
    if (this.screen !== 'playing' || this.phase !== 'length') return;
    const c = this.currentCommission;
    const targetW = c.bpWidth * c.scaleFactor;
    const targetL = c.bpLength * c.scaleFactor;

    if (this.currentWidth === targetW && this.currentLength === targetL) {
      this.phase = 'area';
      // Start paving order at blueprintArea * k (subtle pedagogical starting point, or slightly offset)
      // Better: start at blueprintArea * k / 2 or a clean small multiple so player actively calculates!
      const bpArea = c.bpWidth * c.bpLength;
      this.pavingOrder = bpArea * c.scaleFactor; // Deliberately starts at the classic k-trap value so player must think!
      this.lastDeliveredOrder = null;
      this.showUnitSquareHint = false;
      this.audio?.playWood();
      this.spawnDustBurst(
        this.realOriginX + (targetW * this.realCellPx) / 2,
        this.realOriginY + (targetL * this.realCellPx) / 2,
        14,
        0xe7c26d
      );
      this.bus.emit('feedback', {
        tone: 'success',
        title: `Dimensions Locked: ${targetW} m × ${targetL} m!`,
        detail: `Blueprint area is ${bpArea} cm². Order the exact full-scale paving area in m²!`,
      });
      this.redrawAll();
      this.emitState();
    } else {
      this.mistakes += 1;
      this.audio?.playError();
      const parts: string[] = [];
      if (this.currentWidth !== targetW) {
        parts.push(`Width: ${c.bpWidth} cm × ${c.scaleFactor} = ? m`);
      }
      if (this.currentLength !== targetL) {
        parts.push(`Length: ${c.bpLength} cm × ${c.scaleFactor} = ? m`);
      }
      this.bus.emit('feedback', {
        tone: 'error',
        title: 'Check Your Scale Factor!',
        detail: `With 1 cm = ${c.scaleFactor} m, multiply each blueprint side by ${c.scaleFactor}. (${parts.join(' • ')})`,
      });
      this.emitState();
    }
  }

  public setPavingOrder(area: number): void {
    if (this.screen !== 'playing' || this.phase !== 'area') return;
    const c = this.currentCommission;
    const maxOrder = Math.max(500, c.bpWidth * c.bpLength * c.scaleFactor * c.scaleFactor + 80);
    const next = Phaser.Math.Clamp(Math.round(area), 1, maxOrder);
    if (next !== this.pavingOrder) {
      this.pavingOrder = next;
      this.audio?.playClick(1.05);
      this.emitState();
    }
  }

  public deliverPaving(): void {
    if (this.screen !== 'playing' || this.phase !== 'area') return;
    const c = this.currentCommission;
    const bpArea = c.bpWidth * c.bpLength;
    const targetArea = bpArea * c.scaleFactor * c.scaleFactor;
    const kTrapArea = bpArea * c.scaleFactor;

    this.lastDeliveredOrder = this.pavingOrder;

    if (this.pavingOrder === targetArea) {
      // Exact match! Launch Paving Parade!
      this.phase = 'parade';
      this.showUnitSquareHint = false;
      this.paradeTimer = 0;
      this.paradeTilesRevealed = 0;
      this.paradeTotalTiles = targetArea;
      this.bus.emit('feedback', {
        tone: 'success',
        title: `Exact Match! ${targetArea} m² = ${bpArea} cm² × ${c.scaleFactor}²`,
        detail: 'All paving stones fit flush to the curb! Launching the Paving Parade!',
      });
      this.audio?.playFanfare();
      this.startPavingParade();
      this.emitState();
      return;
    }

    // Wrong order — show vivid visual consequence!
    this.mistakes += 1;
    this.showUnitSquareHint = true;
    this.audio?.playError();
    this.renderPartialOrSurplusPaving(this.pavingOrder, targetArea);

    if (this.pavingOrder < targetArea) {
      const unpavedCount = targetArea - this.pavingOrder;
      const isKTrap = this.pavingOrder === kTrapArea;
      const fracText = isKTrap
        ? `Only 1/${c.scaleFactor} paved — ${c.scaleFactor - 1}/${c.scaleFactor} left bare!`
        : `${unpavedCount} m² still unpaved!`;
      this.bus.emit('feedback', {
        tone: 'error',
        title: isKTrap
          ? `Scaled by k instead of k²! (${fracText})`
          : `Not Enough Paving Stones! (${fracText})`,
        detail: `Each 1 cm² square expands to ${c.scaleFactor} × ${c.scaleFactor} = ${c.scaleFactor * c.scaleFactor} m². Multiply ${bpArea} cm² by ${c.scaleFactor * c.scaleFactor} (or ${this.currentWidth} × ${this.currentLength}).`,
      });
    } else {
      const surplus = this.pavingOrder - targetArea;
      this.bus.emit('feedback', {
        tone: 'error',
        title: `Too Many Stones! Surplus of +${surplus} m²`,
        detail: `Check the locked plaza: ${this.currentWidth} m × ${this.currentLength} m (or ${bpArea} cm² × ${c.scaleFactor}²).`,
      });
    }
    this.emitState();
  }

  public nextCommission(): void {
    if (this.screen !== 'playing') return;
    this.audio?.playRustle();
    if (this.commissionIndex + 1 < COMMISSIONS.length) {
      this.loadCommission(this.commissionIndex + 1, true);
      this.emitState();
    } else {
      this.screen = 'gameover';
      this.bus.emit('feedback', null);
      this.bus.emit('portfolioComplete', this.getSnapshot());
      this.emitState();
    }
  }

  // --- Commission Setup ---

  private loadCommission(index: number, clearFeedback: boolean): void {
    this.commissionIndex = index;
    const c = this.currentCommission;
    this.phase = 'length';
    this.currentWidth = c.startWidth;
    this.currentLength = c.startLength;
    this.pavingOrder = c.bpWidth * c.bpLength * c.scaleFactor;
    this.lastDeliveredOrder = null;
    this.showUnitSquareHint = false;
    this.mistakes = 0;
    this.commissionStartTime = this.elapsedSeconds;
    this.paradeTimer = 0;
    this.clearWorkersAndTiles();

    if (clearFeedback) {
      this.bus.emit('feedback', {
        tone: 'info',
        title: `Commission #${c.id}: ${c.name}`,
        detail: `Scale 1 cm = ${c.scaleFactor} m — Resize the plaza from ${c.bpWidth}×${c.bpLength} cm to full-scale meters.`,
      });
    }

    this.layoutScene();
    this.redrawAll();
    this.moveDividerToPlazaCorner();
  }

  // --- Layout & Responsive Framing ---

  private layoutScene(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;

    // Cover-scale drafting table background
    if (this.bgImage) {
      const tex = this.textures.get('drafting_table').getSourceImage();
      const bgScale = Math.max(w / tex.width, h / tex.height);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
    }

    // Reserve safe top & bottom bands for HUD plates
    const isShort = h < 480;
    const topSafe = isShort ? 62 : 84;
    const bottomSafe = isShort ? 88 : 112;
    const sideMargin = Math.max(18, Math.round(w * 0.032));
    const gap = Math.max(26, Math.round(w * 0.038));

    const availW = Math.max(320, w - sideMargin * 2 - gap);
    const availH = Math.max(180, h - topSafe - bottomSafe);

    const bpW = Math.round(availW * 0.36);
    const realW = availW - bpW;

    this.bpBoard = { x: sideMargin, y: topSafe, w: bpW, h: availH };
    this.realBoard = { x: sideMargin + bpW + gap, y: topSafe, w: realW, h: availH };

    // Compute cell sizes for current commission so grids + surrounding balsa models fit cleanly
    const c = this.currentCommission;
    const headerPad = isShort ? 30 : 40;
    const footerPad = isShort ? 26 : 36;
    const innerPad = isShort ? 26 : 38;

    const bpGridAvailW = Math.max(80, this.bpBoard.w - innerPad * 2);
    const bpGridAvailH = Math.max(80, this.bpBoard.h - headerPad - footerPad - innerPad);
    this.bpCellPx = Math.floor(Math.min(bpGridAvailW / (c.bpWidth + 1.6), bpGridAvailH / (c.bpLength + 1.6), 54));
    this.bpCellPx = Math.max(16, this.bpCellPx);

    const bpRectW = c.bpWidth * this.bpCellPx;
    const bpRectH = c.bpLength * this.bpCellPx;
    this.bpOriginX = Math.round(this.bpBoard.x + (this.bpBoard.w - bpRectW) / 2);
    this.bpOriginY = Math.round(this.bpBoard.y + headerPad + (this.bpBoard.h - headerPad - footerPad - bpRectH) / 2);

    const realGridAvailW = Math.max(120, this.realBoard.w - innerPad * 2);
    const realGridAvailH = Math.max(100, this.realBoard.h - headerPad - footerPad - innerPad);
    this.realCellPx = Math.floor(
      Math.min(realGridAvailW / (c.maxRealW + 1.5), realGridAvailH / (c.maxRealL + 1.5), 34)
    );
    this.realCellPx = Math.max(9, this.realCellPx);

    const realMaxWpx = c.maxRealW * this.realCellPx;
    const realMaxHpx = c.maxRealL * this.realCellPx;
    this.realOriginX = Math.round(this.realBoard.x + (this.realBoard.w - realMaxWpx) / 2);
    this.realOriginY = Math.round(
      this.realBoard.y + headerPad + (this.realBoard.h - headerPad - footerPad - realMaxHpx) / 2
    );

    if (this.dividerSprite) {
      const divScale = isShort ? 0.28 : 0.38;
      this.dividerSprite.setScale(divScale);
    }
  }

  // --- Rendering ---

  private clearDynamicObjects(): void {
    this.propSprites.forEach((s) => s.destroy());
    this.propSprites = [];
    this.labelTexts.forEach((t) => t.destroy());
    this.labelTexts = [];
    this.clearWorkersAndTiles();
  }

  private clearWorkersAndTiles(): void {
    this.tileSprites.forEach((t) => t.destroy());
    this.tileSprites = [];
    this.workers.forEach((w) => w.sprite.destroy());
    this.workers = [];
    this.particles.forEach((p) => p.gfx.destroy());
    this.particles = [];
    this.labelTexts = this.labelTexts.filter((t) => {
      if (t.getData('pavingBadge')) {
        t.destroy();
        return false;
      }
      return true;
    });
  }

  private redrawAll(): void {
    this.propSprites.forEach((s) => s.destroy());
    this.propSprites = [];
    this.labelTexts.forEach((t) => t.destroy());
    this.labelTexts = [];

    this.drawBoardsAndBlueprint();
    this.placeBalsaProps();
    this.redrawPlazaAndOverlay();

    if (this.phase === 'area' && this.lastDeliveredOrder !== null) {
      const c = this.currentCommission;
      const targetArea = c.bpWidth * c.bpLength * c.scaleFactor * c.scaleFactor;
      this.renderPartialOrSurplusPaving(this.lastDeliveredOrder, targetArea);
    } else if (this.phase === 'parade' || this.phase === 'complete') {
      const c = this.currentCommission;
      const targetArea = c.bpWidth * c.bpLength * c.scaleFactor * c.scaleFactor;
      this.renderPartialOrSurplusPaving(targetArea, targetArea);
    }
  }

  private addDraftText(
    x: number,
    y: number,
    text: string,
    opts: { size?: number; color?: string; font?: string; bold?: boolean; bg?: string } = {}
  ): Phaser.GameObjects.Text {
    const t = this.add
      .text(x, y, text, {
        fontFamily: opts.font ?? 'SpaceMono, monospace',
        fontSize: `${opts.size ?? 13}px`,
        fontStyle: opts.bold ? 'bold' : 'normal',
        color: opts.color ?? '#2b1e14',
        backgroundColor: opts.bg,
        padding: opts.bg ? { left: 5, right: 5, top: 2, bottom: 2 } : undefined,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(50);
    this.labelTexts.push(t);
    return t;
  }

  private drawBoardsAndBlueprint(): void {
    const g = this.boardGfx;
    g.clear();
    const c = this.currentCommission;
    const isShort = this.scale.height < 480;

    // Draw both cream vellum drafting sheets with subtle drop shadow & brass corner pins
    const drawVellumSheet = (r: BoardRect, title: string, subtitle: string) => {
      // Drop shadow
      g.fillStyle(0x23140b, 0.28);
      g.fillRoundedRect(r.x + 5, r.y + 6, r.w, r.h, 8);
      // Paper sheet
      g.fillStyle(0xf8f1e1, 0.96);
      g.fillRoundedRect(r.x, r.y, r.w, r.h, 8);
      // Double drafting border
      g.lineStyle(2, 0x8c621c, 0.85);
      g.strokeRoundedRect(r.x, r.y, r.w, r.h, 8);
      g.lineStyle(1, 0xc9973b, 0.55);
      g.strokeRoundedRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 5);

      // Brass corner thumbtacks
      const pinOffsets = [
        [r.x + 14, r.y + 14],
        [r.x + r.w - 14, r.y + 14],
        [r.x + 14, r.y + r.h - 14],
        [r.x + r.w - 14, r.y + r.h - 14],
      ];
      for (const [px, py] of pinOffsets) {
        g.fillStyle(0x8c621c, 1);
        g.fillCircle(px, py, 4.5);
        g.fillStyle(0xe7c26d, 1);
        g.fillCircle(px - 1, py - 1, 2.5);
      }

      // Header band
      this.addDraftText(r.x + r.w / 2, r.y + (isShort ? 16 : 20), title, {
        size: isShort ? 12 : 14,
        bold: true,
        color: '#3b2618',
        font: 'Spectral, Georgia, serif',
      });
      this.addDraftText(r.x + r.w / 2, r.y + r.h - (isShort ? 14 : 18), subtitle, {
        size: isShort ? 10 : 11,
        color: '#6b523d',
      });
    };

    const bpArea = c.bpWidth * c.bpLength;
    drawVellumSheet(
      this.bpBoard,
      'TABLETOP BLUEPRINT (cm)',
      `Blueprint Area: ${c.bpWidth} × ${c.bpLength} = ${bpArea} cm²`
    );
    drawVellumSheet(
      this.realBoard,
      'FULL-SCALE PLAZA SITE (m)',
      this.phase === 'length'
        ? `Drag brass handles or step W & L  •  1 cm = ${c.scaleFactor} m`
        : `Locked Plaza: ${this.currentWidth} m × ${this.currentLength} m  •  Order exact m²`
    );

    // Center scale bridge badge between boards
    const midX = (this.bpBoard.x + this.bpBoard.w + this.realBoard.x) / 2;
    const midY = this.bpBoard.y + this.bpBoard.h / 2;
    g.fillStyle(0x3b2618, 0.94);
    g.fillCircle(midX, midY, isShort ? 20 : 25);
    g.lineStyle(2, 0xe7c26d, 1);
    g.strokeCircle(midX, midY, isShort ? 20 : 25);
    this.addDraftText(midX, midY - 6, this.phase === 'area' ? 'AREA' : 'LENGTH', {
      size: 9,
      bold: true,
      color: '#e7c26d',
    });
    this.addDraftText(midX, midY + 7, this.phase === 'area' ? `×${c.scaleFactor}²` : `×${c.scaleFactor}`, {
      size: isShort ? 13 : 15,
      bold: true,
      color: '#fff6dc',
    });

    // Draw Blueprint 1-cm courtyard rectangle & grid
    const bpWpx = c.bpWidth * this.bpCellPx;
    const bpHpx = c.bpLength * this.bpCellPx;

    // Shaded blueprint courtyard fill (warm sandstone tint)
    g.fillStyle(0xe8d5b0, 0.85);
    g.fillRect(this.bpOriginX, this.bpOriginY, bpWpx, bpHpx);

    // 1 cm² grid lines
    g.lineStyle(1, 0x8c621c, 0.45);
    for (let i = 0; i <= c.bpWidth; i++) {
      const lx = this.bpOriginX + i * this.bpCellPx;
      g.lineBetween(lx, this.bpOriginY, lx, this.bpOriginY + bpHpx);
    }
    for (let j = 0; j <= c.bpLength; j++) {
      const ly = this.bpOriginY + j * this.bpCellPx;
      g.lineBetween(this.bpOriginX, ly, this.bpOriginX + bpWpx, ly);
    }

    // Crisp blueprint border
    g.lineStyle(2.5, 0x3b2618, 0.92);
    g.strokeRect(this.bpOriginX, this.bpOriginY, bpWpx, bpHpx);

    // Blueprint dimension callouts
    const dimOffset = 14;
    g.lineStyle(1.5, 0x533622, 0.85);
    // Top width line
    g.lineBetween(this.bpOriginX, this.bpOriginY - dimOffset, this.bpOriginX + bpWpx, this.bpOriginY - dimOffset);
    g.lineBetween(this.bpOriginX, this.bpOriginY - dimOffset - 4, this.bpOriginX, this.bpOriginY - dimOffset + 4);
    g.lineBetween(
      this.bpOriginX + bpWpx,
      this.bpOriginY - dimOffset - 4,
      this.bpOriginX + bpWpx,
      this.bpOriginY - dimOffset + 4
    );
    this.addDraftText(this.bpOriginX + bpWpx / 2, this.bpOriginY - dimOffset - 10, `${c.bpWidth} cm`, {
      size: 13,
      bold: true,
      color: '#3b2618',
      bg: '#f8f1e1',
    });

    // Left length line
    g.lineBetween(this.bpOriginX - dimOffset, this.bpOriginY, this.bpOriginX - dimOffset, this.bpOriginY + bpHpx);
    g.lineBetween(this.bpOriginX - dimOffset - 4, this.bpOriginY, this.bpOriginX - dimOffset + 4, this.bpOriginY);
    g.lineBetween(
      this.bpOriginX - dimOffset - 4,
      this.bpOriginY + bpHpx,
      this.bpOriginX - dimOffset + 4,
      this.bpOriginY + bpHpx
    );
    this.addDraftText(this.bpOriginX - dimOffset - 22, this.bpOriginY + bpHpx / 2, `${c.bpLength} cm`, {
      size: 13,
      bold: true,
      color: '#3b2618',
      bg: '#f8f1e1',
    });

    // Draw Real-Scale site 1-m reference grid
    const realMaxWpx = c.maxRealW * this.realCellPx;
    const realMaxHpx = c.maxRealL * this.realCellPx;

    g.fillStyle(0xf2e7cf, 0.65);
    g.fillRect(this.realOriginX, this.realOriginY, realMaxWpx, realMaxHpx);

    // Subtle 1-m grid lines (bolder every k meters so scale factor steps are visually legible!)
    for (let i = 0; i <= c.maxRealW; i++) {
      const isMajor = i % c.scaleFactor === 0;
      g.lineStyle(isMajor ? 1.2 : 0.6, isMajor ? 0x8c621c : 0xb59b73, isMajor ? 0.52 : 0.35);
      const lx = this.realOriginX + i * this.realCellPx;
      g.lineBetween(lx, this.realOriginY, lx, this.realOriginY + realMaxHpx);
    }
    for (let j = 0; j <= c.maxRealL; j++) {
      const isMajor = j % c.scaleFactor === 0;
      g.lineStyle(isMajor ? 1.2 : 0.6, isMajor ? 0x8c621c : 0xb59b73, isMajor ? 0.52 : 0.35);
      const ly = this.realOriginY + j * this.realCellPx;
      g.lineBetween(this.realOriginX, ly, this.realOriginX + realMaxWpx, ly);
    }
    g.lineStyle(1.5, 0x8c621c, 0.65);
    g.strokeRect(this.realOriginX, this.realOriginY, realMaxWpx, realMaxHpx);
  }

  private placeBalsaProps(): void {
    const c = this.currentCommission;
    const bpWpx = c.bpWidth * this.bpCellPx;
    const bpHpx = c.bpLength * this.bpCellPx;

    // Place miniature balsa props neatly around the blueprint perimeter with clearance for dimension callouts
    for (const p of c.props) {
      const scale = p.scale * (this.bpCellPx / 42);
      const margin = Math.max(22, 34 * scale);
      let px = this.bpOriginX + bpWpx / 2;
      let py = this.bpOriginY + bpHpx / 2;

      switch (p.side) {
        case 'top':
          px = this.bpOriginX + bpWpx / 2;
          py = this.bpOriginY - margin - 46;
          break;
        case 'bottom':
          px = this.bpOriginX + bpWpx / 2;
          py = this.bpOriginY + bpHpx + margin + 16;
          break;
        case 'left':
          px = this.bpOriginX - margin - 48;
          py = this.bpOriginY + bpHpx / 2;
          break;
        case 'right':
          px = this.bpOriginX + bpWpx + margin + 18;
          py = this.bpOriginY + bpHpx / 2;
          break;
        case 'tl':
          px = this.bpOriginX - margin - 18;
          py = this.bpOriginY - margin - 26;
          break;
        case 'tr':
          px = this.bpOriginX + bpWpx + margin + 14;
          py = this.bpOriginY - margin - 26;
          break;
        case 'bl':
          px = this.bpOriginX - margin - 18;
          py = this.bpOriginY + bpHpx + margin + 12;
          break;
        case 'br':
          px = this.bpOriginX + bpWpx + margin + 14;
          py = this.bpOriginY + bpHpx + margin + 12;
          break;
      }

      // Clamp inside blueprint vellum sheet safely
      px = Phaser.Math.Clamp(px, this.bpBoard.x + 34, this.bpBoard.x + this.bpBoard.w - 34);
      py = Phaser.Math.Clamp(py, this.bpBoard.y + 44, this.bpBoard.y + this.bpBoard.h - 36);

      const img = this.add.image(px, py, p.kind).setScale(Math.max(0.12, scale)).setDepth(35);
      if (p.rotation) img.setAngle(p.rotation);
      this.propSprites.push(img);
    }
  }

  private redrawPlazaAndOverlay(): void {
    const g = this.plazaGfx;
    const og = this.overlayGfx;
    g.clear();
    og.clear();

    // Remove previous dynamic plaza dimension labels (keep board/bp labels)
    // Simpler: tag dynamic labels with data 'plazaDim'
    this.labelTexts = this.labelTexts.filter((t) => {
      if (t.getData('plazaDim')) {
        t.destroy();
        return false;
      }
      return true;
    });

    const c = this.currentCommission;
    const rw = this.currentWidth * this.realCellPx;
    const rh = this.currentLength * this.realCellPx;

    // Bare vellum/earth fill inside the player's current plaza rectangle
    if (this.phase === 'length') {
      g.fillStyle(0xd9b980, 0.42);
    } else {
      // Bare sepia earth waiting to be paved
      g.fillStyle(0xc9b18a, 0.55);
    }
    g.fillRect(this.realOriginX, this.realOriginY, rw, rh);

    // Subtle 1 m² tiles outline inside current plaza
    g.lineStyle(0.8, 0x6b4b2a, 0.35);
    for (let i = 1; i < this.currentWidth; i++) {
      g.lineBetween(
        this.realOriginX + i * this.realCellPx,
        this.realOriginY,
        this.realOriginX + i * this.realCellPx,
        this.realOriginY + rh
      );
    }
    for (let j = 1; j < this.currentLength; j++) {
      g.lineBetween(
        this.realOriginX,
        this.realOriginY + j * this.realCellPx,
        this.realOriginX + rw,
        this.realOriginY + j * this.realCellPx
      );
    }

    // Plaza perimeter border (golden-brass when locked, walnut-ink when resizing)
    const borderColor = this.phase === 'length' ? 0x3b2618 : 0xb47f25;
    g.lineStyle(3, borderColor, 1);
    g.strokeRect(this.realOriginX, this.realOriginY, rw, rh);

    // Live dimension labels for Full-Scale Plaza
    const wLabel = this.addDraftText(this.realOriginX + rw / 2, this.realOriginY - 14, `${this.currentWidth} m`, {
      size: 14,
      bold: true,
      color: this.phase === 'length' ? '#3b2618' : '#2f5d3e',
      bg: '#f8f1e1',
    });
    wLabel.setData('plazaDim', true);

    const lLabel = this.addDraftText(this.realOriginX - 24, this.realOriginY + rh / 2, `${this.currentLength} m`, {
      size: 14,
      bold: true,
      color: this.phase === 'length' ? '#3b2618' : '#2f5d3e',
      bg: '#f8f1e1',
    });
    lLabel.setData('plazaDim', true);

    // Phase 1: Draggable Brass Handles
    if (this.phase === 'length' && this.screen === 'playing') {
      const cx = this.realOriginX + rw;
      const cy = this.realOriginY + rh;
      const rx = this.realOriginX + rw;
      const ry = this.realOriginY + rh / 2;
      const bx = this.realOriginX + rw / 2;
      const by = this.realOriginY + rh;

      const drawHandle = (hx: number, hy: number, radius: number) => {
        og.fillStyle(0x3b2618, 0.35);
        og.fillCircle(hx + 2, hy + 2, radius);
        og.fillStyle(0xdfb052, 1);
        og.fillCircle(hx, hy, radius);
        og.lineStyle(2.5, 0x3b2618, 1);
        og.strokeCircle(hx, hy, radius);
        og.fillStyle(0xfff4d2, 1);
        og.fillCircle(hx - 2, hy - 2, radius * 0.32);
      };

      drawHandle(rx, ry, 8);
      drawHandle(bx, by, 8);
      drawHandle(cx, cy, 11);
    }

    // Visual k vs k² pedagogical highlight: 1 cm² blueprint square -> k × k m² plaza block!
    if (this.showUnitSquareHint && this.phase === 'area') {
      // Blueprint top-left 1 cm² square
      og.lineStyle(3, 0xc9973b, 1);
      og.fillStyle(0xf4d88c, 0.35);
      og.fillRect(this.bpOriginX, this.bpOriginY, this.bpCellPx, this.bpCellPx);
      og.strokeRect(this.bpOriginX, this.bpOriginY, this.bpCellPx, this.bpCellPx);

      const bpSqLabel = this.addDraftText(
        this.bpOriginX + this.bpCellPx / 2,
        this.bpOriginY + this.bpCellPx / 2,
        '1 cm²',
        { size: 10, bold: true, color: '#3b2618', bg: '#fff4d2' }
      );
      bpSqLabel.setData('plazaDim', true);

      // Real plaza top-left k × k block
      const blockW = c.scaleFactor * this.realCellPx;
      const blockH = c.scaleFactor * this.realCellPx;
      og.lineStyle(3, 0xb84a32, 1);
      og.strokeRect(this.realOriginX, this.realOriginY, blockW, blockH);

      const realSqLabel = this.addDraftText(
        this.realOriginX + blockW / 2,
        this.realOriginY + blockH / 2,
        `${c.scaleFactor}×${c.scaleFactor} = ${c.scaleFactor * c.scaleFactor} m²`,
        { size: 11, bold: true, color: '#fff6dc', bg: '#8c311d' }
      );
      realSqLabel.setData('plazaDim', true);
    }
  }

  private renderPartialOrSurplusPaving(ordered: number, targetArea: number): void {
    this.tileSprites.forEach((t) => t.destroy());
    this.tileSprites = [];

    // Clear previous unpaved/surplus callout text
    this.labelTexts = this.labelTexts.filter((t) => {
      if (t.getData('pavingBadge')) {
        t.destroy();
        return false;
      }
      return true;
    });

    const cols = this.currentWidth;
    const rows = this.currentLength;
    const toPlace = Math.min(ordered, targetArea);

    let placed = 0;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        if (placed >= toPlace) break;
        const tx = this.realOriginX + (col + 0.5) * this.realCellPx;
        const ty = this.realOriginY + (r + 0.5) * this.realCellPx;
        const tile = this.add
          .image(tx, ty, 'paving_tile')
          .setDisplaySize(this.realCellPx - 0.5, this.realCellPx - 0.5)
          .setDepth(25);
        this.tileSprites.push(tile);
        placed++;
      }
    }

    this.redrawPlazaAndOverlay();

    // If under-ordered, draw crisp red-ink diagonal hatching over the unpaved portion + callout!
    if (ordered < targetArea) {
      const og = this.overlayGfx;
      const unpavedCount = targetArea - ordered;
      og.lineStyle(1.4, 0xb84a32, 0.55);
      for (let idx = ordered; idx < targetArea; idx++) {
        const r = Math.floor(idx / cols);
        const col = idx % cols;
        const x0 = this.realOriginX + col * this.realCellPx;
        const y0 = this.realOriginY + r * this.realCellPx;
        og.lineBetween(x0 + 2, y0 + this.realCellPx - 2, x0 + this.realCellPx - 2, y0 + 2);
      }

      const pctUnpaved = Math.round((unpavedCount / targetArea) * 100);
      const badgeY = this.realOriginY + (rows * this.realCellPx) * 0.68;
      const badgeX = this.realOriginX + (cols * this.realCellPx) / 2;
      const badge = this.addDraftText(
        badgeX,
        badgeY,
        `UNPAVED: ${unpavedCount} m² (${pctUnpaved}% BARE)`,
        { size: 13, bold: true, color: '#fff6dc', bg: '#b84a32' }
      );
      badge.setData('pavingBadge', true);
    } else if (ordered > targetArea) {
      // Show surplus tiles stacked neatly to the right of the plaza
      const surplus = ordered - targetArea;
      const visualExcess = Math.min(surplus, 24);
      const stackStartX = this.realOriginX + cols * this.realCellPx + 14;
      for (let i = 0; i < visualExcess; i++) {
        const sx = stackStartX + (i % 3) * (this.realCellPx * 0.65);
        const sy = this.realOriginY + Math.floor(i / 3) * (this.realCellPx * 0.65) + 10;
        const clampedX = Math.min(sx, this.realBoard.x + this.realBoard.w - 14);
        const tile = this.add
          .image(clampedX, sy, 'paving_tile')
          .setDisplaySize(this.realCellPx * 0.6, this.realCellPx * 0.6)
          .setTint(0xe8a598)
          .setDepth(26);
        this.tileSprites.push(tile);
      }
      const badge = this.addDraftText(
        this.realOriginX + (cols * this.realCellPx) / 2,
        this.realOriginY + (rows * this.realCellPx) / 2,
        `SURPLUS: +${surplus} m² OVER-ORDERED`,
        { size: 13, bold: true, color: '#fff6dc', bg: '#b84a32' }
      );
      badge.setData('pavingBadge', true);
    }
  }

  // --- Paving Parade Celebration ---

  private startPavingParade(): void {
    this.clearWorkersAndTiles();
    this.redrawPlazaAndOverlay();

    const cols = this.currentWidth;
    const rows = this.currentLength;

    // Pre-create all paving tiles hidden (alpha 0, scale 0.3) and reveal them wave-by-wave in update
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const tx = this.realOriginX + (col + 0.5) * this.realCellPx;
        const ty = this.realOriginY + (r + 0.5) * this.realCellPx;
        const tile = this.add
          .image(tx, ty, 'paving_tile')
          .setDisplaySize(this.realCellPx - 0.5, this.realCellPx - 0.5)
          .setAlpha(0)
          .setDepth(25);
        this.tileSprites.push(tile);
      }
    }

    // Spawn 3 cheerful balsa architect-mason figurines marching around the plaza perimeter
    const workerScale = Math.max(0.14, Math.min(0.24, this.realCellPx / 120));
    for (let i = 0; i < 3; i++) {
      const sprite = this.add
        .image(this.realOriginX, this.realOriginY, 'architect_worker')
        .setScale(workerScale)
        .setDepth(55);
      this.workers.push({
        sprite,
        progress: i / 3,
        speed: 0.28,
        bobPhase: i * 2.1,
      });
    }
  }

  private finishParade(): void {
    // Reveal any remaining tiles cleanly
    for (const tile of this.tileSprites) {
      tile.setAlpha(1);
    }

    const c = this.currentCommission;
    const commissionDuration = Math.max(1, this.elapsedSeconds - this.commissionStartTime);
    const ribbonsEarned = this.mistakes === 0 ? 3 : this.mistakes === 1 ? 2 : 1;
    const speedBonus = Math.max(50, Math.round(250 - commissionDuration * 2.5));
    const accuracyBonus = ribbonsEarned * 150;
    const scoreBonus = speedBonus + accuracyBonus;

    this.score += scoreBonus;
    this.totalRibbons += ribbonsEarned;
    this.phase = 'complete';

    this.audio?.playRibbon();
    this.spawnDustBurst(
      this.realOriginX + (this.currentWidth * this.realCellPx) / 2,
      this.realOriginY + (this.currentLength * this.realCellPx) / 2,
      28,
      0xf4d88c
    );

    const result: CommissionResult = {
      commission: c,
      ribbonsEarned,
      scoreBonus,
      mistakes: this.mistakes,
      elapsedSeconds: Math.round(commissionDuration),
    };

    this.bus.emit('commissionComplete', result);
    this.emitState();
  }

  // --- Pointer / Touch Interaction ---

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    this.audio?.unlockAndStartBgm();
    if (this.screen !== 'playing' || this.phase !== 'length') return;

    const rw = this.currentWidth * this.realCellPx;
    const rh = this.currentLength * this.realCellPx;
    const cx = this.realOriginX + rw;
    const cy = this.realOriginY + rh;
    const rx = this.realOriginX + rw;
    const ry = this.realOriginY + rh / 2;
    const bx = this.realOriginX + rw / 2;
    const by = this.realOriginY + rh;

    const hitRadius = 30;
    if (Phaser.Math.Distance.Between(pointer.x, pointer.y, cx, cy) <= hitRadius) {
      this.dragMode = 'corner';
    } else if (Phaser.Math.Distance.Between(pointer.x, pointer.y, rx, ry) <= hitRadius) {
      this.dragMode = 'right';
    } else if (Phaser.Math.Distance.Between(pointer.x, pointer.y, bx, by) <= hitRadius) {
      this.dragMode = 'bottom';
    } else if (
      pointer.x >= this.realBoard.x &&
      pointer.x <= this.realBoard.x + this.realBoard.w &&
      pointer.y >= this.realBoard.y &&
      pointer.y <= this.realBoard.y + this.realBoard.h
    ) {
      // Allow direct tap/drag anywhere on the right drafting grid for effortless phone & mouse play
      this.dragMode = 'corner';
      this.applyDragPosition(pointer.x, pointer.y);
    }
  }

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing') return;

    if (this.dragMode !== 'none' && this.phase === 'length') {
      this.applyDragPosition(pointer.x, pointer.y);
    } else if (pointer.x > 0 && pointer.y > 0) {
      // Gently follow cursor with brass divider within the drafting table
      this.dividerTargetX = Phaser.Math.Clamp(pointer.x, 40, this.scale.width - 40);
      this.dividerTargetY = Phaser.Math.Clamp(pointer.y, 70, this.scale.height - 70);
    }
  }

  private handlePointerUp(): void {
    this.dragMode = 'none';
  }

  private applyDragPosition(px: number, py: number): void {
    const c = this.currentCommission;
    let nextW = this.currentWidth;
    let nextL = this.currentLength;

    if (this.dragMode === 'corner' || this.dragMode === 'right') {
      nextW = Phaser.Math.Clamp(Math.round((px - this.realOriginX) / this.realCellPx), 1, c.maxRealW);
    }
    if (this.dragMode === 'corner' || this.dragMode === 'bottom') {
      nextL = Phaser.Math.Clamp(Math.round((py - this.realOriginY) / this.realCellPx), 1, c.maxRealL);
    }

    if (nextW !== this.currentWidth || nextL !== this.currentLength) {
      this.currentWidth = nextW;
      this.currentLength = nextL;
      this.audio?.playClick(0.95 + (nextW / c.maxRealW) * 0.25);
      this.moveDividerToPlazaCorner();
      this.redrawPlazaAndOverlay();
      this.emitState();
    }
  }

  private moveDividerToPlazaCorner(): void {
    this.dividerTargetX = this.realOriginX + this.currentWidth * this.realCellPx;
    this.dividerTargetY = this.realOriginY + this.currentLength * this.realCellPx;
  }

  // --- Particles ---

  private spawnDustBurst(x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 35 + Math.random() * 85;
      const r = 2 + Math.random() * 3.5;
      const gfx = this.add.circle(x, y, r, color, 0.9).setDepth(58);
      this.particles.push({
        gfx,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
      });
    }
  }

  // --- Simulation Loop & Deterministic sim() ---

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
  }

  private stepSimulation(dt: number): void {
    this.dividerIdleTime += dt;

    // Gentle animated brass divider motion on title screen or smooth follow during gameplay
    if (this.dividerSprite) {
      if (this.screen === 'title') {
        const cx = this.bpOriginX + (this.currentCommission.bpWidth * this.bpCellPx) / 2;
        const cy = this.bpOriginY + (this.currentCommission.bpLength * this.bpCellPx) / 2;
        this.dividerTargetX = cx + Math.cos(this.dividerIdleTime * 1.1) * 70;
        this.dividerTargetY = cy + Math.sin(this.dividerIdleTime * 0.85) * 40;
      }
      const lerp = 1 - Math.exp(-12 * dt);
      this.dividerSprite.x += (this.dividerTargetX - this.dividerSprite.x) * lerp;
      this.dividerSprite.y += (this.dividerTargetY - this.dividerSprite.y) * lerp;
      this.dividerSprite.setAngle(-18 + Math.sin(this.dividerIdleTime * 2.2) * 3.5);
    }

    // Active timer during gameplay
    if (this.screen === 'playing' && (this.phase === 'length' || this.phase === 'area')) {
      const prevSec = Math.floor(this.elapsedSeconds);
      this.elapsedSeconds += dt;
      if (Math.floor(this.elapsedSeconds) !== prevSec) {
        this.emitState();
      }
    }

    // Paving Parade wave reveal & marching miniature workers
    if (this.screen === 'playing' && this.phase === 'parade') {
      this.paradeTimer += dt;
      const frac = Math.min(1, this.paradeTimer / (this.paradeDuration * 0.78));
      const targetRevealed = Math.floor(frac * this.paradeTotalTiles);
      while (this.paradeTilesRevealed < targetRevealed && this.paradeTilesRevealed < this.tileSprites.length) {
        const tile = this.tileSprites[this.paradeTilesRevealed];
        tile.setAlpha(1);
        if (this.paradeTilesRevealed % Math.max(1, Math.floor(this.paradeTotalTiles / 18)) === 0) {
          this.audio?.playStone(0.9 + frac * 0.3);
          this.spawnDustBurst(tile.x, tile.y, 3, 0xe7c26d);
        }
        this.paradeTilesRevealed++;
      }

      // March workers around plaza perimeter
      const rw = this.currentWidth * this.realCellPx;
      const rh = this.currentLength * this.realCellPx;
      const pad = 16;
      const perimW = rw + pad * 2;
      const perimH = rh + pad * 2;
      const totalPerim = 2 * (perimW + perimH);

      for (const w of this.workers) {
        w.progress = (w.progress + w.speed * dt) % 1;
        w.bobPhase += dt * 11;
        const dist = w.progress * totalPerim;
        let x = this.realOriginX - pad;
        let y = this.realOriginY - pad;
        let angle = 90;

        if (dist < perimW) {
          x = this.realOriginX - pad + dist;
          y = this.realOriginY - pad;
          angle = 90;
        } else if (dist < perimW + perimH) {
          x = this.realOriginX + rw + pad;
          y = this.realOriginY - pad + (dist - perimW);
          angle = 180;
        } else if (dist < perimW * 2 + perimH) {
          x = this.realOriginX + rw + pad - (dist - perimW - perimH);
          y = this.realOriginY + rh + pad;
          angle = 270;
        } else {
          x = this.realOriginX - pad;
          y = this.realOriginY + rh + pad - (dist - perimW * 2 - perimH);
          angle = 0;
        }

        w.sprite.setPosition(x, y + Math.sin(w.bobPhase) * 2.5);
        w.sprite.setAngle(angle + Math.sin(w.bobPhase * 0.5) * 8);
      }

      if (this.paradeTimer >= this.paradeDuration) {
        this.finishParade();
      }
    }

    // Update dust particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.gfx.destroy();
        this.particles.splice(i, 1);
      } else {
        p.gfx.x += p.vx * dt;
        p.gfx.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        p.gfx.setAlpha(1 - p.life / p.maxLife);
      }
    }
  }
}
