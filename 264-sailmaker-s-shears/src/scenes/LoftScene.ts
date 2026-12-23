import Phaser from 'phaser';
import { loftAudio } from '../audio';
import {
  accuracyFromErrorDeg,
  computeAngleToBaseDeg,
  perpendicularErrorDeg,
  polygonBounds,
  segmentCrossesBand,
  segmentIntersectHorizontal,
  slantLength,
} from '../geometry';
import { DAILY_BOLT_SUPPLY, getOrderById, SAIL_ORDERS } from '../orders';
import { bindLoftAutoSave, DEFAULT_SAVE, loadLoftSave, persistLoftSave } from '../storage';
import { GameStateSnapshot, OrderPhase, SailOrder, SaveData, Vec2 } from '../types';
import { LoftUI } from '../ui';

interface ClothPiece {
  id: string;
  sprite: Phaser.GameObjects.Image;
  texKey: string;
  /** Local polygon vertices in feet relative to shape origin */
  ptsFt: Vec2[];
  /** Bounding box offset in feet */
  minXFt: number;
  minYFt: number;
  /** Whether player can drag/tap to snap this piece */
  draggable: boolean;
  /** Target world position when snapped */
  snapTargetX?: number;
  snapTargetY?: number;
  snapped?: boolean;
  /** Initial resting world position */
  homeX: number;
  homeY: number;
  /** Optional target rotation in radians when snapped */
  snapTargetRot?: number;
}

export class LoftScene extends Phaser.Scene {
  private ui!: LoftUI;
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private unsubAutoSave: (() => void) | null = null;

  private screenMode: 'title' | 'playing' | 'gameover' = 'title';
  private currentOrder: SailOrder = SAIL_ORDERS[0];
  private phase: OrderPhase = 'slice';

  // Run / economy stats
  private boltRemaining = DAILY_BOLT_SUPPLY;
  private fabricWaste = 0;
  private orderWaste = 0;
  private totalProfit = 0;
  private orderAccuracySamples: number[] = [];
  private lastAccuracyPct = 100;

  // Multi-slice tracking for trapezoids / multipanel
  private leftAltSliced = false;
  private rightAltSliced = false;
  private activeSliceSide: 'left' | 'right' = 'left';

  // Layout geometry (world pixels)
  private unitPx = 56;
  private originX = 320;
  private originY = 200;

  // Scene display objects
  private bgFloor!: Phaser.GameObjects.Image;
  private propCompass!: Phaser.GameObjects.Image;
  private gridGraphics!: Phaser.GameObjects.Graphics;
  private guideGraphics!: Phaser.GameObjects.Graphics;
  private cutGraphics!: Phaser.GameObjects.Graphics;
  private labelGroup!: Phaser.GameObjects.Container;
  private shearsSprite!: Phaser.GameObjects.Image;
  private stampSprite!: Phaser.GameObjects.Image;

  private pieces: ClothPiece[] = [];
  private pieceCounter = 0;

  // Shears drag state
  private isDraggingCut = false;
  private dragStart: Vec2 = { x: 0, y: 0 };
  private dragCurrent: Vec2 = { x: 0, y: 0 };
  private lastChalkSoundAt = 0;

  // Piece drag state
  private draggedPiece: ClothPiece | null = null;
  private dragPieceOffset: Vec2 = { x: 0, y: 0 };
  private dragPieceStartPtr: Vec2 = { x: 0, y: 0 };

  // Title animation clock
  private idleTime = 0;
  private badCutResetTimer: Phaser.Time.TimerEvent | null = null;
  private resizeHandler: (() => void) | null = null;

  constructor() {
    super({ key: 'LoftScene' });
  }

  create(): void {
    // Reset per-run flags safely on scene restart
    this.isDraggingCut = false;
    this.draggedPiece = null;
    this.pieces = [];
    this.idleTime = 0;
    this.boltRemaining = DAILY_BOLT_SUPPLY;
    this.fabricWaste = 0;
    this.orderWaste = 0;

    // Background wooden loft floor
    this.bgFloor = this.add.image(0, 0, 'loft_floor').setOrigin(0.5, 0.5).setDepth(0);

    // Decorative brass drafting compass + hemp twine prop tucked near corner
    this.propCompass = this.add
      .image(0, 0, 'loft_compass')
      .setOrigin(0.5, 0.5)
      .setDepth(2)
      .setAlpha(0.92);

    // Subtle loft grid & chalk markings layer
    this.gridGraphics = this.add.graphics().setDepth(3);

    // Blue chalk guide & target ghost layer (above cloth pieces)
    this.guideGraphics = this.add.graphics().setDepth(25);

    // Live shears cut line & 90-degree square layer
    this.cutGraphics = this.add.graphics().setDepth(35);

    // Dimension labels container
    this.labelGroup = this.add.container(0, 0).setDepth(30);

    // Brass shears cursor/tool sprite
    this.shearsSprite = this.add
      .image(0, 0, 'brass_shears')
      .setOrigin(0.5, 0.32)
      .setDepth(45)
      .setScale(0.46);

    // Harbor wax seal stamp (hidden until order completion)
    this.stampSprite = this.add
      .image(0, 0, 'harbor_stamp')
      .setOrigin(0.5, 0.5)
      .setDepth(50)
      .setVisible(false);

    // Initialize DOM UI
    this.ui = new LoftUI({
      onStartGame: () => this.startPlayFromTitle(),
      onSelectOrder: (orderId) => {
        loftAudio.unlockAndStartBgm();
        loftAudio.play('click');
        this.screenMode = 'playing';
        this.ui.showGameplay();
        this.loadOrder(orderId);
      },
      onResetOrder: () => {
        loftAudio.unlockAndStartBgm();
        loftAudio.play('click');
        this.loadOrder(this.currentOrder.id);
      },
      onContextAction: () => {
        loftAudio.unlockAndStartBgm();
        this.performContextAction();
      },
      onNextOrder: () => {
        loftAudio.unlockAndStartBgm();
        loftAudio.play('click');
        const nextId =
          this.currentOrder.id >= SAIL_ORDERS.length ? 1 : this.currentOrder.id + 1;
        this.loadOrder(nextId);
      },
      onReplayOrder: () => {
        loftAudio.unlockAndStartBgm();
        loftAudio.play('click');
        this.loadOrder(this.currentOrder.id);
      },
      onToggleMute: () => {
        loftAudio.unlockAndStartBgm();
        const muted = loftAudio.toggleMute();
        if (!muted) loftAudio.play('click');
        return muted;
      },
    });
    this.ui.setMutedLabel(loftAudio.isMuted());

    // Hydrate saved progress
    void loadLoftSave().then((saved) => {
      this.saveData = saved;
      this.totalProfit = saved.totalProfit;
      this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
      this.ui.renderOrdersList(this.saveData, this.currentOrder.id);
    });

    this.unsubAutoSave = bindLoftAutoSave(() => this.saveData);

    // Bind pointer & keyboard controls
    this.bindInput();

    // Responsive resize
    this.resizeHandler = () => this.handleResize();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
      this.clearPieces();
    });

    // Initial layout and title showcase
    this.handleResize();
    this.loadOrder(1);
    this.screenMode = 'title';
    this.ui.showTitle();
  }

  private bindInput(): void {
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      if (this.screenMode !== 'playing') return;
      loftAudio.unlockAndStartBgm();

      if (this.phase === 'slice') {
        this.isDraggingCut = true;
        this.dragStart = { x: ptr.x, y: ptr.y };
        this.dragCurrent = { x: ptr.x, y: ptr.y };
        this.shearsSprite.setVisible(true).setPosition(ptr.x, ptr.y);
        return;
      }

      if (this.phase === 'snap') {
        const hit = this.findDraggablePieceAt(ptr.x, ptr.y);
        if (hit) {
          this.draggedPiece = hit;
          this.dragPieceOffset = { x: ptr.x - hit.sprite.x, y: ptr.y - hit.sprite.y };
          this.dragPieceStartPtr = { x: ptr.x, y: ptr.y };
          hit.sprite.setDepth(28);
          this.tweens.add({
            targets: hit.sprite,
            scaleX: 1.04,
            scaleY: 1.04,
            duration: 90,
          });
          loftAudio.play('click', { volume: 0.45 });
        } else {
          // Clicking near a ghost target snaps the next unsnapped piece
          this.trySnapNextPiece();
        }
        return;
      }

      if (this.phase === 'duplicate' || this.phase === 'halve' || this.phase === 'trim_bolt') {
        // Allow tapping directly on the cloth to trigger the contextual step
        if (this.isPointerOverAnyPiece(ptr.x, ptr.y)) {
          this.performContextAction();
        }
      }
    });

    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (this.screenMode !== 'playing') return;

      if (this.isDraggingCut && this.phase === 'slice') {
        this.dragCurrent = { x: ptr.x, y: ptr.y };
        this.updateLiveCutFeedback();
        return;
      }

      if (this.draggedPiece && this.phase === 'snap') {
        this.draggedPiece.sprite.setPosition(
          ptr.x - this.dragPieceOffset.x,
          ptr.y - this.dragPieceOffset.y
        );
        return;
      }

      // Gentle hover shears tracking on desktop when in slice mode
      if (this.phase === 'slice' && !ptr.isDown) {
        this.shearsSprite.setVisible(true).setPosition(ptr.x, ptr.y).setRotation(0);
      }
    });

    this.input.on('pointerup', (ptr: Phaser.Input.Pointer) => {
      if (this.screenMode !== 'playing') return;

      if (this.isDraggingCut) {
        this.isDraggingCut = false;
        this.dragCurrent = { x: ptr.x, y: ptr.y };
        this.evaluateSliceCut();
        return;
      }

      if (this.draggedPiece) {
        const piece = this.draggedPiece;
        this.draggedPiece = null;
        piece.sprite.setScale(1);

        const moveDist = Math.hypot(
          ptr.x - this.dragPieceStartPtr.x,
          ptr.y - this.dragPieceStartPtr.y
        );
        const distToTarget =
          piece.snapTargetX !== undefined && piece.snapTargetY !== undefined
            ? Math.hypot(piece.sprite.x - piece.snapTargetX, piece.sprite.y - piece.snapTargetY)
            : Infinity;

        // Tap-to-snap (mobile-friendly!) or drop within generous magnetic radius
        if (moveDist < 16 || distToTarget < Math.max(95, this.unitPx * 2.1)) {
          this.snapPiece(piece);
        } else {
          // Return smoothly to waiting spot
          piece.sprite.setDepth(18);
          this.tweens.add({
            targets: piece.sprite,
            x: piece.homeX,
            y: piece.homeY,
            duration: 180,
            ease: 'Back.easeOut',
          });
        }
      }
    });

    this.input.keyboard?.on('keydown-R', () => {
      if (this.screenMode === 'playing') {
        loftAudio.play('click');
        this.loadOrder(this.currentOrder.id);
      }
    });

    this.input.keyboard?.on('keydown-M', () => {
      const muted = loftAudio.toggleMute();
      this.ui.setMutedLabel(muted);
    });

    this.input.keyboard?.on('keydown-SPACE', () => {
      if (this.screenMode === 'title') {
        this.startPlayFromTitle();
      } else if (this.screenMode === 'playing') {
        if (
          this.phase === 'duplicate' ||
          this.phase === 'halve' ||
          this.phase === 'trim_bolt' ||
          this.phase === 'snap'
        ) {
          this.performContextAction();
        }
      }
    });
  }

  public startPlayFromTitle(): void {
    loftAudio.unlockAndStartBgm();
    loftAudio.play('click');
    this.screenMode = 'playing';
    this.ui.showGameplay();
    this.loadOrder(this.currentOrder.id);
  }

  private handleResize(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover full viewport with warm wooden loft floor
    const tex = this.textures.get('loft_floor').getSourceImage() as HTMLImageElement;
    if (tex && tex.width > 0) {
      const scale = Math.max(w / tex.width, h / tex.height);
      this.bgFloor.setPosition(w / 2, h / 2).setScale(scale);
    }

    // Tuck drafting compass prop nicely into lower-left / right corner
    const compact = w < 860 || h < 480;
    this.propCompass
      .setPosition(w - (compact ? 68 : 110), h - (compact ? 92 : 126))
      .setScale(compact ? 0.34 : 0.48)
      .setRotation(-0.18);

    this.computeBoardMetrics();
    this.drawLoftGrid();

    // Re-render active pieces cleanly at new scale if already loaded
    if (this.pieces.length > 0) {
      this.rebuildCurrentPhaseVisuals();
    }
  }

  private computeBoardMetrics(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const compact = w < 860 || h < 480;

    const topReserve = compact ? 74 : 106;
    const bottomReserve = compact ? 86 : 114;
    const sideReserve = compact ? 42 : 84;

    const availW = Math.max(240, w - sideReserve * 2);
    const availH = Math.max(160, h - topReserve - bottomReserve);

    // Maximum horizontal span in feet for current order (including overhang + snap room)
    const order = this.currentOrder;
    let spanFtW = order.base + order.shearOffset + 1.5;
    if (order.kind === 'trapezoid' || order.kind === 'multipanel') {
      spanFtW = Math.max(order.base, order.boltWidth ?? order.base) + 2.2;
    }
    const spanFtH = order.height + (order.kind === 'multipanel' ? 2.4 : 1.8);

    this.unitPx = Math.floor(Math.min(availW / spanFtW, availH / spanFtH, 68));
    this.unitPx = Math.max(24, this.unitPx);

    const shapeW =
      order.kind === 'trapezoid' || order.kind === 'multipanel'
        ? order.base * this.unitPx
        : (order.base + order.shearOffset) * this.unitPx;
    const shapeH = order.height * this.unitPx;

    this.originX = Math.round((w - shapeW) / 2);
    const verticalCenter = topReserve + availH / 2 + (order.kind === 'multipanel' ? this.unitPx * 0.45 : 0);
    this.originY = Math.round(verticalCenter - shapeH / 2);
  }

  private ftToWorld(xFt: number, yFt: number): Vec2 {
    return {
      x: this.originX + xFt * this.unitPx,
      y: this.originY + yFt * this.unitPx,
    };
  }

  private drawLoftGrid(): void {
    const g = this.gridGraphics;
    g.clear();
    const w = this.scale.width;
    const h = this.scale.height;

    // Subtle carpenter's 1-ft loft floor chalk ticks
    g.lineStyle(1, 0x3b2614, 0.14);
    const startX = ((this.originX % this.unitPx) + this.unitPx) % this.unitPx;
    const startY = ((this.originY % this.unitPx) + this.unitPx) % this.unitPx;

    for (let x = startX; x < w; x += this.unitPx) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.strokePath();
    }
    for (let y = startY; y < h; y += this.unitPx) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.strokePath();
    }
  }

  public loadOrder(orderId: number): void {
    if (this.badCutResetTimer) {
      this.badCutResetTimer.remove(false);
      this.badCutResetTimer = null;
    }

    this.currentOrder = getOrderById(orderId);
    this.orderWaste = 0;
    this.orderAccuracySamples = [];
    this.lastAccuracyPct = 100;
    this.leftAltSliced = false;
    this.rightAltSliced = false;
    this.activeSliceSide = 'left';
    this.isDraggingCut = false;
    this.draggedPiece = null;
    this.stampSprite.setVisible(false);

    if (this.currentOrder.kind === 'multipanel') {
      this.phase = 'trim_bolt';
    } else if (this.currentOrder.kind === 'triangle') {
      this.phase = 'duplicate';
    } else {
      this.phase = 'slice';
    }

    this.computeBoardMetrics();
    this.drawLoftGrid();
    this.rebuildCurrentPhaseVisuals();

    this.ui.clearToast();
    this.ui.updateOrderHeader(this.currentOrder);
    this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
    this.ui.updatePhaseUI(this.currentOrder, this.phase, 2);
    this.ui.updateChalkMeter(null, 0, false, 'Drag shears straight down (90°)');
    this.ui.renderOrdersList(this.saveData, this.currentOrder.id);
  }

  private clearPieces(): void {
    for (const p of this.pieces) {
      p.sprite.destroy();
      if (this.textures.exists(p.texKey)) {
        this.textures.remove(p.texKey);
      }
    }
    this.pieces = [];
    this.guideGraphics.clear();
    this.cutGraphics.clear();
    this.labelGroup.removeAll(true);
  }

  private createClothPiece(
    id: string,
    ptsFt: Vec2[],
    opts?: {
      tintWash?: string;
      draggable?: boolean;
      depth?: number;
      showGrid?: boolean;
    }
  ): ClothPiece {
    const pad = 16;
    const b = polygonBounds(ptsFt);
    const wPx = Math.max(8, Math.ceil(b.width * this.unitPx + pad * 2));
    const hPx = Math.max(8, Math.ceil(b.height * this.unitPx + pad * 2));

    const texKey = `cloth_piece_${++this.pieceCounter}`;
    const canvasTex = this.textures.createCanvas(texKey, wPx, hPx);
    if (!canvasTex) {
      throw new Error('Failed to create canvas texture');
    }
    const ctx = canvasTex.getContext();
    ctx.clearRect(0, 0, wPx, hPx);

    const toLocal = (pt: Vec2): Vec2 => ({
      x: (pt.x - b.minX) * this.unitPx + pad,
      y: (pt.y - b.minY) * this.unitPx + pad,
    });
    const localPts = ptsFt.map(toLocal);

    // 1. Soft wood-floor drop shadow
    ctx.save();
    ctx.beginPath();
    localPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x + 4, p.y + 6) : ctx.lineTo(p.x + 4, p.y + 6)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(34, 20, 8, 0.34)';
    ctx.fill();
    ctx.restore();

    // 2. Clipped woven sailcloth texture
    ctx.save();
    ctx.beginPath();
    localPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.clip();

    const tileImg = this.textures.get('sailcloth_tile').getSourceImage() as HTMLImageElement;
    if (tileImg && tileImg.width > 0) {
      const pattern = ctx.createPattern(tileImg, 'repeat');
      if (pattern) {
        ctx.save();
        ctx.scale(0.35, 0.35);
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, wPx / 0.35, hPx / 0.35);
        ctx.restore();
      } else {
        ctx.fillStyle = '#f4ebd4';
        ctx.fillRect(0, 0, wPx, hPx);
      }
    } else {
      ctx.fillStyle = '#f4ebd4';
      ctx.fillRect(0, 0, wPx, hPx);
    }

    // Optional subtle wash (e.g. duplicated triangle twin)
    if (opts?.tintWash) {
      ctx.fillStyle = opts.tintWash;
      ctx.fillRect(0, 0, wPx, hPx);
    }

    // 3. Faint blue-chalk 1-ft square grid inside canvas
    if (opts?.showGrid !== false) {
      ctx.strokeStyle = 'rgba(43, 125, 196, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = Math.floor(b.minX); gx <= Math.ceil(b.maxX); gx++) {
        const lx = (gx - b.minX) * this.unitPx + pad;
        ctx.beginPath();
        ctx.moveTo(lx, 0);
        ctx.lineTo(lx, hPx);
        ctx.stroke();
      }
      for (let gy = Math.floor(b.minY); gy <= Math.ceil(b.maxY); gy++) {
        const ly = (gy - b.minY) * this.unitPx + pad;
        ctx.beginPath();
        ctx.moveTo(0, ly);
        ctx.lineTo(wPx, ly);
        ctx.stroke();
      }
    }

    // 4. Stitched sailcloth hem border
    ctx.strokeStyle = 'rgba(138, 102, 58, 0.55)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    localPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    // 5. Crisp dark-ink outer canvas outline
    ctx.save();
    ctx.beginPath();
    localPts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.strokeStyle = '#4e3922';
    ctx.lineWidth = 2.6;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 6. Tiny brass corner grommets
    for (const p of localPts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#d49d35';
      ctx.fill();
      ctx.strokeStyle = '#5c3f14';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = '#4b341d';
      ctx.fill();
    }
    ctx.restore();

    canvasTex.refresh();

    const worldPos = this.ftToWorld(b.minX, b.minY);
    const spriteX = worldPos.x - pad + wPx / 2;
    const spriteY = worldPos.y - pad + hPx / 2;

    const sprite = this.add
      .image(spriteX, spriteY, texKey)
      .setOrigin(0.5, 0.5)
      .setDepth(opts?.depth ?? 12);

    const piece: ClothPiece = {
      id,
      sprite,
      texKey,
      ptsFt,
      minXFt: b.minX,
      minYFt: b.minY,
      draggable: Boolean(opts?.draggable),
      homeX: spriteX,
      homeY: spriteY,
    };
    this.pieces.push(piece);
    return piece;
  }

  private rebuildCurrentPhaseVisuals(): void {
    this.clearPieces();
    const o = this.currentOrder;
    const b = o.base;
    const h = o.height;
    const s = o.shearOffset;

    if (o.kind === 'parallelogram') {
      if (this.phase === 'slice') {
        this.createClothPiece('para_whole', [
          { x: 0, y: h },
          { x: b, y: h },
          { x: b + s, y: 0 },
          { x: s, y: 0 },
        ]);
        this.drawDimensionLabels();
        this.drawGuideHints();
      } else if (this.phase === 'snap') {
        this.setupParallelogramSnapPieces(b, h, s, false);
      } else if (this.phase === 'complete') {
        this.createClothPiece('rect_done', [
          { x: s, y: h },
          { x: s + b, y: h },
          { x: s + b, y: 0 },
          { x: s, y: 0 },
        ]);
        this.drawCompletedRectLabels(s, b, h, `${b} × ${h} = ${o.targetArea} sq ft`);
      }
    } else if (o.kind === 'triangle') {
      if (this.phase === 'duplicate') {
        this.createClothPiece('tri_orig', [
          { x: 0, y: h },
          { x: b, y: h },
          { x: s, y: 0 },
        ]);
        this.drawDimensionLabels();
        this.drawGuideHints();
      } else if (this.phase === 'slice') {
        // Original triangle + paired twin forming parallelogram
        this.createClothPiece('tri_orig', [
          { x: 0, y: h },
          { x: b, y: h },
          { x: s, y: 0 },
        ]);
        this.createClothPiece(
          'tri_twin',
          [
            { x: b, y: h },
            { x: b + s, y: 0 },
            { x: s, y: 0 },
          ],
          { tintWash: 'rgba(65, 145, 215, 0.14)' }
        );
        this.drawDimensionLabels();
        this.drawGuideHints();
      } else if (this.phase === 'snap') {
        this.setupParallelogramSnapPieces(b, h, s, true);
      } else if (this.phase === 'halve' || this.phase === 'complete') {
        this.createClothPiece('rect_full', [
          { x: s, y: h },
          { x: s + b, y: h },
          { x: s + b, y: 0 },
          { x: s, y: 0 },
        ]);
        if (this.phase === 'halve') {
          // Highlight diagonal split representing the two triangles
          const p1 = this.ftToWorld(s, 0);
          const p2 = this.ftToWorld(s + b, h);
          this.guideGraphics.lineStyle(3, 0x2b7dc4, 0.85);
          this.drawDashedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 10, 7);
          this.drawCompletedRectLabels(s, b, h, `2 Triangles = ${b * h} sq ft`);
        } else {
          // Show shaded half representing the single triangle area
          const p1 = this.ftToWorld(s, 0);
          const p2 = this.ftToWorld(s + b, h);
          const p3 = this.ftToWorld(s + b, 0);
          this.guideGraphics.fillStyle(0x1e3c5a, 0.35);
          this.guideGraphics.beginPath();
          this.guideGraphics.moveTo(p1.x, p1.y);
          this.guideGraphics.lineTo(p3.x, p3.y);
          this.guideGraphics.lineTo(p2.x, p2.y);
          this.guideGraphics.closePath();
          this.guideGraphics.fillPath();
          this.drawCompletedRectLabels(s, b, h, `½ × ${b} × ${h} = ${o.targetArea} sq ft`);
        }
      }
    } else if (o.kind === 'trapezoid' || o.kind === 'multipanel') {
      const topB = o.topBase ?? b - 2 * s;
      if (o.kind === 'multipanel' && this.phase === 'trim_bolt') {
        // Full narrow bolt 14 x 4 showing the 3 nested panels
        this.createClothPiece('bolt_tri_l', [
          { x: 0, y: 0 },
          { x: s, y: 0 },
          { x: 0, y: h },
        ], { tintWash: 'rgba(210, 150, 50, 0.14)' });
        this.createClothPiece('bolt_tri_r', [
          { x: b - s, y: 0 },
          { x: b, y: 0 },
          { x: b, y: h },
        ], { tintWash: 'rgba(210, 150, 50, 0.14)' });
        this.createClothPiece('bolt_trap', [
          { x: 0, y: h },
          { x: b, y: h },
          { x: b - s, y: 0 },
          { x: s, y: 0 },
        ]);

        // Blue chalk trim lines along the two corner triangles
        const g = this.guideGraphics;
        g.lineStyle(3, 0x2b7dc4, 0.9);
        const lTop = this.ftToWorld(s, 0);
        const lBot = this.ftToWorld(0, h);
        const rTop = this.ftToWorld(b - s, 0);
        const rBot = this.ftToWorld(b, h);
        this.drawDashedLine(g, lTop.x, lTop.y, lBot.x, lBot.y, 8, 6);
        this.drawDashedLine(g, rTop.x, rTop.y, rBot.x, rBot.y, 8, 6);

        this.addCanvasLabel(
          this.ftToWorld(b / 2, -0.55).x,
          this.ftToWorld(b / 2, -0.55).y,
          `Single Narrow Bolt: ${b} ft × ${h} ft = ${b * h} sq ft`,
          '#ffffff',
          '#1b3650'
        );
        this.addCanvasLabel(
          this.ftToWorld(s * 0.35, h * 0.32).x,
          this.ftToWorld(s * 0.35, h * 0.32).y,
          '6 sq ft',
          '#1b3650',
          '#f6eedc'
        );
        this.addCanvasLabel(
          this.ftToWorld(b - s * 0.35, h * 0.32).x,
          this.ftToWorld(b - s * 0.35, h * 0.32).y,
          '6 sq ft',
          '#1b3650',
          '#f6eedc'
        );
        this.addCanvasLabel(
          this.ftToWorld(b / 2, h * 0.55).x,
          this.ftToWorld(b / 2, h * 0.55).y,
          'Massive Trapezoid (44 sq ft)',
          '#1b3650',
          '#f6eedc'
        );
      } else if (this.phase === 'slice') {
        if (o.kind === 'multipanel') {
          this.drawTrimmedCornerBadge();
        }
        // Core + any unsliced wings
        const leftPts: Vec2[] = [
          { x: 0, y: h },
          { x: s, y: h },
          { x: s, y: 0 },
        ];
        const rightPts: Vec2[] = [
          { x: b - s, y: h },
          { x: b, y: h },
          { x: b - s, y: 0 },
        ];

        if (!this.leftAltSliced && !this.rightAltSliced) {
          this.createClothPiece('trap_whole', [
            { x: 0, y: h },
            { x: b, y: h },
            { x: b - s, y: 0 },
            { x: s, y: 0 },
          ]);
        } else if (this.leftAltSliced && !this.rightAltSliced) {
          const wingL = this.createClothPiece('wing_l', leftPts, { depth: 16 });
          wingL.sprite.x -= 14;
          this.createClothPiece('trap_rem', [
            { x: s, y: h },
            { x: b, y: h },
            { x: b - s, y: 0 },
            { x: s, y: 0 },
          ]);
        } else if (!this.leftAltSliced && this.rightAltSliced) {
          this.createClothPiece('trap_rem', [
            { x: 0, y: h },
            { x: b - s, y: h },
            { x: b - s, y: 0 },
            { x: s, y: 0 },
          ]);
          const wingR = this.createClothPiece('wing_r', rightPts, { depth: 16 });
          wingR.sprite.x += 14;
        }
        this.drawDimensionLabels();
        this.drawGuideHints();
      } else if (this.phase === 'snap') {
        if (o.kind === 'multipanel') {
          this.drawTrimmedCornerBadge();
        }
        this.setupTrapezoidSnapPieces(b, topB, h, s);
      } else if (this.phase === 'complete') {
        if (o.kind === 'multipanel') {
          this.drawTrimmedCornerBadge();
        }
        const rectW = (b + topB) / 2;
        this.createClothPiece('trap_rect_done', [
          { x: s, y: h },
          { x: s + rectW, y: h },
          { x: s + rectW, y: 0 },
          { x: s, y: 0 },
        ]);
        const areaTrap = rectW * h;
        const summary =
          o.kind === 'multipanel'
            ? `Trapezoid ${areaTrap} + 2 Triangles 12 = 56 sq ft`
            : `${rectW} ft × ${h} ft = ${areaTrap} sq ft`;
        this.drawCompletedRectLabels(s, rectW, h, summary);
      }
    }

    // Position shears neatly ready to slice
    if (this.phase === 'slice') {
      const topLeft = this.ftToWorld(s, -0.45);
      this.shearsSprite.setVisible(true).setPosition(topLeft.x, topLeft.y).setRotation(0);
    } else {
      this.shearsSprite.setVisible(false);
    }
  }

  private drawTrimmedCornerBadge(): void {
    const o = this.currentOrder;
    const mid = this.ftToWorld(o.base / 2, -1.05);
    this.addCanvasLabel(
      mid.x,
      mid.y,
      'Trimmed Corner Panels: 2 × (½ × 3 × 4) = 12 sq ft  ✓',
      '#eafff4',
      '#1e6b48'
    );
  }

  private setupParallelogramSnapPieces(b: number, h: number, s: number, isTriPair: boolean): void {
    // Stationary main body
    if (this.activeSliceSide === 'left') {
      this.createClothPiece('para_body', [
        { x: s, y: h },
        { x: b, y: h },
        { x: b + s, y: 0 },
        { x: s, y: 0 },
      ]);
      // Detached left overhang triangle
      const over = this.createClothPiece(
        'overhang',
        [
          { x: 0, y: h },
          { x: s, y: h },
          { x: s, y: 0 },
        ],
        { draggable: true, depth: 20, tintWash: isTriPair ? 'rgba(65, 145, 215, 0.1)' : undefined }
      );
      over.sprite.x -= 16;
      over.homeX = over.sprite.x;
      // Target position is shifted right by +b ft
      over.snapTargetX = over.homeX + 16 + b * this.unitPx;
      over.snapTargetY = over.homeY;

      // Dashed blue chalk target ghost on the right side
      const g = this.guideGraphics;
      const p1 = this.ftToWorld(b, h);
      const p2 = this.ftToWorld(b + s, h);
      const p3 = this.ftToWorld(b + s, 0);
      g.fillStyle(0x49a6f0, 0.16);
      g.beginPath();
      g.moveTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillPath();
      g.lineStyle(3, 0x2b7dc4, 0.9);
      this.drawDashedLine(g, p1.x, p1.y, p2.x, p2.y, 8, 6);
      this.drawDashedLine(g, p2.x, p2.y, p3.x, p3.y, 8, 6);
      this.drawDashedLine(g, p3.x, p3.y, p1.x, p1.y, 8, 6);

      const ghostCenter = this.ftToWorld(b + s * 0.62, h * 0.66);
      this.addCanvasLabel(ghostCenter.x, ghostCenter.y, 'Snap Here', '#ffffff', '#2b7dc4');
    } else {
      // Sliced on right side (x = b)
      this.createClothPiece('para_body', [
        { x: 0, y: h },
        { x: b, y: h },
        { x: b, y: 0 },
        { x: s, y: 0 },
      ]);
      const over = this.createClothPiece(
        'overhang',
        [
          { x: b, y: h },
          { x: b + s, y: 0 },
          { x: b, y: 0 },
        ],
        { draggable: true, depth: 20 }
      );
      over.sprite.x += 16;
      over.homeX = over.sprite.x;
      over.snapTargetX = over.homeX - 16 - b * this.unitPx;
      over.snapTargetY = over.homeY;

      const g = this.guideGraphics;
      const p1 = this.ftToWorld(0, h);
      const p2 = this.ftToWorld(s, 0);
      const p3 = this.ftToWorld(0, 0);
      g.fillStyle(0x49a6f0, 0.16);
      g.beginPath();
      g.moveTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillPath();
      g.lineStyle(3, 0x2b7dc4, 0.9);
      this.drawDashedLine(g, p1.x, p1.y, p2.x, p2.y, 8, 6);
      this.drawDashedLine(g, p2.x, p2.y, p3.x, p3.y, 8, 6);
      this.drawDashedLine(g, p3.x, p3.y, p1.x, p1.y, 8, 6);

      const ghostCenter = this.ftToWorld(s * 0.35, h * 0.35);
      this.addCanvasLabel(ghostCenter.x, ghostCenter.y, 'Snap Here', '#ffffff', '#2b7dc4');
    }
  }

  private setupTrapezoidSnapPieces(b: number, topB: number, h: number, s: number): void {
    // Center rectangle [s .. b-s]
    this.createClothPiece('trap_core', [
      { x: s, y: h },
      { x: b - s, y: h },
      { x: b - s, y: 0 },
      { x: s, y: 0 },
    ]);

    // Right wing stays on the right edge (forms lower-left half of the 3x4 side rectangle)
    this.createClothPiece('wing_r_fixed', [
      { x: b - s, y: h },
      { x: b, y: h },
      { x: b - s, y: 0 },
    ]);

    // Left wing detaches and flips 180° onto the right wing to complete a (topB + s) x h rectangle!
    const wingL = this.createClothPiece(
      'wing_l_move',
      [
        { x: 0, y: h },
        { x: s, y: h },
        { x: s, y: 0 },
      ],
      { draggable: true, depth: 20 }
    );
    wingL.sprite.x -= 18;
    wingL.homeX = wingL.sprite.x;

    // Target center for the 180-deg rotated left wing sits on [b-s .. b, 0 .. h]
    const targetWorld = this.ftToWorld(b - s + s / 2, h / 2);
    wingL.snapTargetX = targetWorld.x;
    wingL.snapTargetY = targetWorld.y;
    wingL.snapTargetRot = Math.PI;

    // Blue chalk ghost target completing the right-side rectangle
    const g = this.guideGraphics;
    const p1 = this.ftToWorld(b - s, 0);
    const p2 = this.ftToWorld(b, 0);
    const p3 = this.ftToWorld(b, h);
    g.fillStyle(0x49a6f0, 0.16);
    g.beginPath();
    g.moveTo(p1.x, p1.y);
    g.lineTo(p2.x, p2.y);
    g.lineTo(p3.x, p3.y);
    g.closePath();
    g.fillPath();
    g.lineStyle(3, 0x2b7dc4, 0.9);
    this.drawDashedLine(g, p1.x, p1.y, p2.x, p2.y, 8, 6);
    this.drawDashedLine(g, p2.x, p2.y, p3.x, p3.y, 8, 6);
    this.drawDashedLine(g, p3.x, p3.y, p1.x, p1.y, 8, 6);

    const ghostCenter = this.ftToWorld(b - s * 0.35, h * 0.35);
    this.addCanvasLabel(ghostCenter.x, ghostCenter.y, 'Pair & Snap', '#ffffff', '#2b7dc4');

    // Show core width label
    const coreMid = this.ftToWorld(s + topB / 2, h * 0.5);
    this.addCanvasLabel(coreMid.x, coreMid.y, `${topB} × ${h} Core`, '#1b3650', '#f6eedc');
  }

  private drawDimensionLabels(): void {
    const o = this.currentOrder;
    const b = o.base;
    const h = o.height;
    const s = o.shearOffset;
    const slant = slantLength(s, h);

    // Bottom base label
    const botMid = this.ftToWorld(b / 2, h + 0.45);
    this.addCanvasLabel(
      botMid.x,
      botMid.y,
      o.kind === 'trapezoid' || o.kind === 'multipanel' ? `b₁ = ${b} ft` : `base = ${b} ft`,
      '#ffffff',
      '#1b3650'
    );

    // Top base label for trapezoid/multipanel
    if (o.topBase !== undefined) {
      const topMid = this.ftToWorld(b / 2, -0.45);
      this.addCanvasLabel(topMid.x, topMid.y, `b₂ = ${o.topBase} ft`, '#ffffff', '#1b3650');
    }

    // Slant side muted warning label (shows students slant != height)
    const slantMid = this.ftToWorld(s * 0.42 - 0.65, h * 0.5);
    this.addCanvasLabel(slantMid.x, slantMid.y, `slant ${slant} ft`, '#fff0f0', '#7a3535');

    // True perpendicular height label
    const hPos = this.ftToWorld(s + 0.68, h * 0.5);
    this.addCanvasLabel(hPos.x, hPos.y, `h = ${h} ft (90°)`, '#eef8ff', '#2b7dc4');
  }

  private drawGuideHints(): void {
    const o = this.currentOrder;
    const h = o.height;
    const s = o.shearOffset;
    const g = this.guideGraphics;
    g.clear();

    const drawAltitudeHint = (xFt: number, strong: boolean) => {
      const top = this.ftToWorld(xFt, 0);
      const bot = this.ftToWorld(xFt, h);
      g.lineStyle(strong ? 3 : 2, 0x2b7dc4, strong ? 0.8 : 0.42);
      this.drawDashedLine(g, top.x, top.y, bot.x, bot.y, 9, 7);

      // Small 90° right-angle square at base
      const sq = Math.max(10, Math.round(this.unitPx * 0.24));
      g.lineStyle(2, 0x2b7dc4, strong ? 0.9 : 0.55);
      g.strokeRect(bot.x, bot.y - sq, sq, sq);
    };

    if (o.kind === 'trapezoid' || o.kind === 'multipanel') {
      if (!this.leftAltSliced) drawAltitudeHint(s, Boolean(o.showGuideHint));
      if (!this.rightAltSliced) drawAltitudeHint(o.base - s, Boolean(o.showGuideHint));
    } else {
      drawAltitudeHint(s, Boolean(o.showGuideHint));
    }
  }

  private drawCompletedRectLabels(startXFt: number, rectWFt: number, hFt: number, text: string): void {
    const top = this.ftToWorld(startXFt + rectWFt / 2, -0.45);
    const left = this.ftToWorld(startXFt - 0.75, hFt / 2);
    const center = this.ftToWorld(startXFt + rectWFt / 2, hFt / 2);

    this.addCanvasLabel(top.x, top.y, `width = ${rectWFt} ft`, '#ffffff', '#1b3650');
    this.addCanvasLabel(left.x, left.y, `h = ${hFt} ft`, '#eef8ff', '#2b7dc4');
    this.addCanvasLabel(center.x, center.y, text, '#ffffff', '#1e6b48', 17);

    // 90-degree corner square on completed rectangle
    const sq = Math.max(12, Math.round(this.unitPx * 0.26));
    const bl = this.ftToWorld(startXFt, hFt);
    this.guideGraphics.lineStyle(2.5, 0x2b7dc4, 0.95);
    this.guideGraphics.strokeRect(bl.x, bl.y - sq, sq, sq);
  }

  private addCanvasLabel(
    x: number,
    y: number,
    text: string,
    fg: string,
    bg: string,
    fontSize = 13
  ): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: `${fontSize}px`,
        color: fg,
        backgroundColor: bg,
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 0.5);
    this.labelGroup.add(label);
  }

  private updateLiveCutFeedback(): void {
    const g = this.cutGraphics;
    g.clear();

    const dx = this.dragCurrent.x - this.dragStart.x;
    const dy = this.dragCurrent.y - this.dragStart.y;
    const dist = Math.hypot(dx, dy);

    // Rotate shears along drag vector
    const angleRad = Math.atan2(dy, dx) + Math.PI / 2;
    this.shearsSprite
      .setVisible(true)
      .setPosition(this.dragCurrent.x, this.dragCurrent.y)
      .setRotation(dist > 8 ? angleRad : 0);

    if (dist < 14) return;

    const angleToBase = computeAngleToBaseDeg(this.dragStart, this.dragCurrent);
    const errDeg = perpendicularErrorDeg(this.dragStart, this.dragCurrent);
    const acc = accuracyFromErrorDeg(errDeg);
    const isBad = errDeg > 12;

    // Draw chalk guideline
    const color = isBad ? 0xd94848 : 0x3b9ae8;
    g.lineStyle(4, color, 0.95);
    this.drawDashedLine(g, this.dragStart.x, this.dragStart.y, this.dragCurrent.x, this.dragCurrent.y, 10, 6);

    // Draw live 90° right-angle carpenter's square when aligned with perpendicular altitude
    const baseY = this.ftToWorld(0, this.currentOrder.height).y;
    const crossX = segmentIntersectHorizontal(this.dragStart, this.dragCurrent, baseY);
    if (!isBad && crossX !== null) {
      const sq = Math.max(12, Math.round(this.unitPx * 0.28));
      g.lineStyle(3, 0x5cc0ff, 1);
      g.strokeRect(crossX, baseY - sq, sq, sq);
    }

    const status = isBad
      ? 'Slant angle! Aim straight down (90°)'
      : errDeg <= 3
        ? 'Perfect 90° true altitude!'
        : 'True perpendicular altitude!';
    this.ui.updateChalkMeter(angleToBase, acc, isBad, status);

    // Soft periodic chalk scratch sound
    const now = this.time.now;
    if (now - this.lastChalkSoundAt > 240) {
      this.lastChalkSoundAt = now;
      loftAudio.play('chalk', { volume: 0.25, jitter: 0.1 });
    }
  }

  private evaluateSliceCut(): void {
    this.cutGraphics.clear();
    const dist = Math.hypot(
      this.dragCurrent.x - this.dragStart.x,
      this.dragCurrent.y - this.dragStart.y
    );
    if (dist < 36) {
      this.ui.updateChalkMeter(null, 0, false, 'Drag all the way across the canvas');
      return;
    }

    const o = this.currentOrder;
    const topY = this.ftToWorld(0, 0).y;
    const botY = this.ftToWorld(0, o.height).y;

    if (!segmentCrossesBand(this.dragStart, this.dragCurrent, topY, botY)) {
      this.ui.showToast('Drag the shears from the top edge all the way to the base!', 'info', 2000);
      return;
    }

    const angleToBase = computeAngleToBaseDeg(this.dragStart, this.dragCurrent);
    const errDeg = perpendicularErrorDeg(this.dragStart, this.dragCurrent);
    const acc = accuracyFromErrorDeg(errDeg);

    // Check if cut is slanted (not perpendicular!)
    if (errDeg > 12) {
      this.triggerBadCut(
        `Slant Cut (${angleToBase.toFixed(0)}°)! Never cut along the slant — slice straight down at 90° for true height.`
      );
      return;
    }

    // Check horizontal placement of vertical cut
    const midY = (topY + botY) / 2;
    const cutWorldX =
      segmentIntersectHorizontal(this.dragStart, this.dragCurrent, midY) ??
      (this.dragStart.x + this.dragCurrent.x) / 2;
    const cutXFt = (cutWorldX - this.originX) / this.unitPx;

    if (o.kind === 'parallelogram' || o.kind === 'triangle') {
      const leftZone = cutXFt >= 0.2 && cutXFt <= o.shearOffset + 1.8;
      const rightZone = cutXFt >= o.base - 1.5 && cutXFt <= o.base + o.shearOffset - 0.2;

      if (!leftZone && !rightZone) {
        this.triggerBadCut(
          'Missed the overhang altitude! Slice straight down from a corner vertex to separate the overhang triangle.'
        );
        return;
      }

      this.activeSliceSide = leftZone ? 'left' : 'right';
      const cutX = this.activeSliceSide === 'left' ? o.shearOffset : o.base;
      this.executeCleanSlice(cutX, acc, angleToBase);
    } else if (o.kind === 'trapezoid' || o.kind === 'multipanel') {
      const leftAlt = o.shearOffset;
      const rightAlt = o.base - o.shearOffset;
      const nearLeft = Math.abs(cutXFt - leftAlt) <= 1.75;
      const nearRight = Math.abs(cutXFt - rightAlt) <= 1.75;

      if (nearLeft && !this.leftAltSliced) {
        this.leftAltSliced = true;
        this.executeCleanSlice(leftAlt, acc, angleToBase);
      } else if (nearRight && !this.rightAltSliced) {
        this.rightAltSliced = true;
        this.executeCleanSlice(rightAlt, acc, angleToBase);
      } else {
        this.triggerBadCut(
          'Slice straight down from the top-left or top-right corner of the trapezoid!'
        );
      }
    }
  }

  private executeCleanSlice(cutXFt: number, acc: number, angleDeg: number): void {
    this.orderAccuracySamples.push(acc);
    this.lastAccuracyPct = acc;

    loftAudio.play('snip');
    loftAudio.play('slice', { volume: 0.7 });
    navigator.vibrate?.(15);

    // Chalk dust burst along the exact perpendicular cut line
    const top = this.ftToWorld(cutXFt, 0);
    const bot = this.ftToWorld(cutXFt, this.currentOrder.height);
    this.spawnChalkBurst(top.x, top.y, bot.x, bot.y, 24);

    // Snip animation on shears
    this.tweens.add({
      targets: this.shearsSprite,
      scaleX: 0.36,
      scaleY: 0.52,
      duration: 85,
      yoyo: true,
    });

    this.ui.updateChalkMeter(angleDeg, acc, false, `Clean 90° slice! (${acc}% accuracy)`);

    const o = this.currentOrder;
    if (o.kind === 'trapezoid' || o.kind === 'multipanel') {
      const remaining = (this.leftAltSliced ? 0 : 1) + (this.rightAltSliced ? 0 : 1);
      if (remaining > 0) {
        this.ui.showToast('Clean 90° altitude slice! Now slice the other perpendicular altitude.', 'success', 2000);
        this.rebuildCurrentPhaseVisuals();
        this.ui.updatePhaseUI(o, 'slice', remaining);
        return;
      }
    }

    this.phase = 'snap';
    this.rebuildCurrentPhaseVisuals();
    this.ui.updatePhaseUI(o, 'snap');
    this.ui.showToast('Crisp perpendicular cut! Drag or tap the overhang to snap it into a rectangle.', 'success', 2200);
  }

  private triggerBadCut(reason: string): void {
    const wastePenalty = 8;
    this.orderWaste += wastePenalty;
    this.fabricWaste += wastePenalty;
    this.boltRemaining = Math.max(0, this.boltRemaining - wastePenalty);

    loftAudio.play('error');
    navigator.vibrate?.([20, 30, 20]);
    this.cameras.main.shake(140, 0.0045);

    // Draw jagged crimson ill-fitting cut mark
    this.cutGraphics.clear();
    this.cutGraphics.lineStyle(5, 0xd13838, 0.95);
    this.cutGraphics.beginPath();
    this.cutGraphics.moveTo(this.dragStart.x, this.dragStart.y);
    this.cutGraphics.lineTo(this.dragCurrent.x, this.dragCurrent.y);
    this.cutGraphics.strokePath();

    this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
    this.ui.updateChalkMeter(
      computeAngleToBaseDeg(this.dragStart, this.dragCurrent),
      20,
      true,
      `Ill-fitting cut! -${wastePenalty} sq ft wasted`
    );
    this.ui.showToast(`${reason} (-${wastePenalty} sq ft cloth wasted)`, 'error', 3000);

    if (this.badCutResetTimer) {
      this.badCutResetTimer.remove(false);
    }
    this.badCutResetTimer = this.time.delayedCall(950, () => {
      this.cutGraphics.clear();
      this.badCutResetTimer = null;
    });
  }

  public performContextAction(): void {
    const o = this.currentOrder;

    if (this.phase === 'trim_bolt' && o.kind === 'multipanel') {
      loftAudio.play('snip');
      loftAudio.play('slice');
      const lTop = this.ftToWorld(o.shearOffset, 0);
      const lBot = this.ftToWorld(0, o.height);
      const rTop = this.ftToWorld(o.base - o.shearOffset, 0);
      const rBot = this.ftToWorld(o.base, o.height);
      this.spawnChalkBurst(lTop.x, lTop.y, lBot.x, lBot.y, 16);
      this.spawnChalkBurst(rTop.x, rTop.y, rBot.x, rBot.y, 16);

      this.phase = 'slice';
      this.rebuildCurrentPhaseVisuals();
      this.ui.updatePhaseUI(o, 'slice', 2);
      this.ui.showToast(
        'Two 3×4 corner triangles trimmed (12 sq ft)! Now slice both 90° altitudes of the massive trapezoid.',
        'success',
        2600
      );
      return;
    }

    if (this.phase === 'duplicate' && o.kind === 'triangle') {
      loftAudio.play('snap');
      this.phase = 'slice';
      this.rebuildCurrentPhaseVisuals();

      // Swoop animation on the newly spawned twin triangle
      const twin = this.pieces.find((p) => p.id === 'tri_twin');
      if (twin) {
        const destX = twin.sprite.x;
        const destY = twin.sprite.y;
        twin.sprite.setPosition(destX + 70, destY - 40).setRotation(Math.PI * 0.65).setAlpha(0.3);
        this.tweens.add({
          targets: twin.sprite,
          x: destX,
          y: destY,
          rotation: 0,
          alpha: 1,
          duration: 360,
          ease: 'Back.easeOut',
        });
      }

      this.ui.updatePhaseUI(o, 'slice');
      this.ui.showToast(
        'Duplicated & flipped into a parallelogram! Now slice straight down along the 90° altitude.',
        'info',
        2500
      );
      return;
    }

    if (this.phase === 'snap') {
      this.trySnapNextPiece();
      return;
    }

    if (this.phase === 'halve' && o.kind === 'triangle') {
      loftAudio.play('snip');
      loftAudio.play('snap');
      this.completeOrder();
    }
  }

  private findDraggablePieceAt(x: number, y: number): ClothPiece | null {
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i];
      if (!p.draggable || p.snapped) continue;
      const bounds = p.sprite.getBounds();
      if (Phaser.Geom.Rectangle.Contains(bounds, x, y)) {
        return p;
      }
    }
    return null;
  }

  private isPointerOverAnyPiece(x: number, y: number): boolean {
    for (const p of this.pieces) {
      if (Phaser.Geom.Rectangle.Contains(p.sprite.getBounds(), x, y)) {
        return true;
      }
    }
    return false;
  }

  private trySnapNextPiece(): void {
    const next = this.pieces.find((p) => p.draggable && !p.snapped);
    if (next) {
      this.snapPiece(next);
    }
  }

  private snapPiece(piece: ClothPiece): void {
    if (piece.snapped) return;
    piece.snapped = true;
    piece.draggable = false;

    const tx = piece.snapTargetX ?? piece.homeX;
    const ty = piece.snapTargetY ?? piece.homeY;
    const trot = piece.snapTargetRot ?? 0;

    loftAudio.play('snap');
    navigator.vibrate?.(18);

    this.tweens.add({
      targets: piece.sprite,
      x: tx,
      y: ty,
      rotation: trot,
      duration: 240,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.spawnChalkBurst(tx - 24, ty - 24, tx + 24, ty + 24, 18);
        const allSnapped = this.pieces.every((p) => !p.draggable || p.snapped);
        if (!allSnapped) return;

        if (this.currentOrder.kind === 'triangle') {
          this.phase = 'halve';
          this.rebuildCurrentPhaseVisuals();
          this.ui.updatePhaseUI(this.currentOrder, 'halve');
          this.ui.showToast(
            `Clean ${this.currentOrder.base}×${this.currentOrder.height} rectangle formed! Tap Halve Sail (÷ 2) for one triangle.`,
            'success',
            2600
          );
        } else {
          this.completeOrder();
        }
      },
    });
  }

  private completeOrder(): void {
    this.phase = 'complete';
    const o = this.currentOrder;
    this.rebuildCurrentPhaseVisuals();
    this.ui.updatePhaseUI(o, 'complete');

    // Compute average accuracy & profit
    const avgAcc =
      this.orderAccuracySamples.length > 0
        ? Math.round(
            this.orderAccuracySamples.reduce((a, b) => a + b, 0) /
              this.orderAccuracySamples.length
          )
        : 100;
    const wastePenaltyCoins = this.orderWaste * 3;
    const accuracyBonus = Math.round((avgAcc / 100) * 30);
    const profitEarned = Math.max(30, o.baseReward + accuracyBonus - wastePenaltyCoins);

    this.totalProfit += profitEarned;
    const prev = this.saveData.records[o.id];
    this.saveData.records[o.id] = {
      completed: true,
      bestProfit: Math.max(prev?.bestProfit ?? 0, profitEarned),
      bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, avgAcc),
    };
    this.saveData.totalProfit = Math.max(this.saveData.totalProfit, this.totalProfit);
    void persistLoftSave(this.saveData);

    this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
    this.ui.renderOrdersList(this.saveData, o.id);

    // Stamp the red harbor wax seal onto the finished sail!
    const stampPos = this.ftToWorld(o.shearOffset + Math.min(o.base, 8) - 0.9, o.height - 0.9);
    this.stampSprite
      .setPosition(stampPos.x, stampPos.y)
      .setScale(1.1)
      .setAlpha(0)
      .setRotation(-0.18)
      .setVisible(true);

    loftAudio.play('stamp');
    this.tweens.add({
      targets: this.stampSprite,
      scale: 0.34,
      alpha: 0.96,
      duration: 240,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        loftAudio.play('coin');
        this.spawnCoinBurst(stampPos.x, stampPos.y);
      },
    });

    const isLast = o.id >= SAIL_ORDERS.length;
    this.time.delayedCall(620, () => {
      if (this.phase === 'complete') {
        this.ui.showOrderComplete(o, avgAcc, this.orderWaste, profitEarned, isLast);
      }
    });
  }

  private spawnChalkBurst(x0: number, y0: number, x1: number, y1: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const t = i / Math.max(1, count - 1);
      const px = Phaser.Math.Linear(x0, x1, t) + Phaser.Math.Between(-6, 6);
      const py = Phaser.Math.Linear(y0, y1, t) + Phaser.Math.Between(-6, 6);
      const dot = this.add
        .image(px, py, 'chalk_dot')
        .setDepth(42)
        .setScale(Phaser.Math.FloatBetween(0.25, 0.7))
        .setAlpha(0.85);
      this.tweens.add({
        targets: dot,
        x: px + Phaser.Math.Between(-24, 24),
        y: py + Phaser.Math.Between(-20, 20),
        alpha: 0,
        scale: 0.1,
        duration: Phaser.Math.Between(360, 620),
        ease: 'Quad.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  private spawnCoinBurst(cx: number, cy: number): void {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2;
      const startX = cx + Math.cos(angle) * 28;
      const startY = cy + Math.sin(angle) * 28;
      const coin = this.add
        .image(startX, startY, 'brass_coin')
        .setDepth(52)
        .setScale(0.14);
      this.tweens.add({
        targets: coin,
        x: cx + Math.cos(angle) * Phaser.Math.Between(65, 115),
        y: cy + Math.sin(angle) * Phaser.Math.Between(55, 95) - 18,
        rotation: Phaser.Math.FloatBetween(-2, 2),
        alpha: 0,
        duration: 680,
        ease: 'Cubic.easeOut',
        onComplete: () => coin.destroy(),
      });
    }
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    dashLen: number,
    gapLen: number
  ): void {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const total = Math.hypot(dx, dy);
    if (total < 1) return;
    const ux = dx / total;
    const uy = dy / total;
    let dist = 0;
    while (dist < total) {
      const segEnd = Math.min(total, dist + dashLen);
      g.beginPath();
      g.moveTo(x0 + ux * dist, y0 + uy * dist);
      g.lineTo(x0 + ux * segEnd, y0 + uy * segEnd);
      g.strokePath();
      dist = segEnd + gapLen;
    }
  }

  update(_time: number, delta: number): void {
    this.idleTime += delta * 0.001;
    // Gentle live animation on title screen so backdrop feels alive
    if (this.screenMode === 'title' && this.shearsSprite.visible) {
      const s = this.currentOrder.shearOffset;
      const top = this.ftToWorld(s, 0);
      const bot = this.ftToWorld(s, this.currentOrder.height);
      const t = (Math.sin(this.idleTime * 1.4) + 1) * 0.5;
      this.shearsSprite.setPosition(top.x, Phaser.Math.Linear(top.y - 12, bot.y - 16, t));
    }
  }

  // Deterministic helpers exposed to window.game for automated testing
  public performAutoCleanSlice(): void {
    if (this.phase !== 'slice') return;
    const o = this.currentOrder;
    if (o.kind === 'trapezoid' || o.kind === 'multipanel') {
      if (!this.leftAltSliced) {
        this.leftAltSliced = true;
        this.executeCleanSlice(o.shearOffset, 100, 90);
      } else if (!this.rightAltSliced) {
        this.rightAltSliced = true;
        this.executeCleanSlice(o.base - o.shearOffset, 100, 90);
      }
    } else {
      this.activeSliceSide = 'left';
      this.executeCleanSlice(o.shearOffset, 100, 90);
    }
  }

  public performAutoSnap(): void {
    if (this.phase !== 'snap') return;
    this.trySnapNextPiece();
  }

  public getStateSnapshot(): GameStateSnapshot {
    const completedCount = Object.values(this.saveData.records).filter((r) => r.completed).length;
    return {
      screen: this.screenMode,
      orderId: this.currentOrder.id,
      orderName: this.currentOrder.name,
      phase: this.phase,
      score: this.totalProfit,
      profit: this.totalProfit,
      boltRemaining: this.boltRemaining,
      fabricWaste: this.fabricWaste,
      orderWaste: this.orderWaste,
      accuracyPct: this.lastAccuracyPct,
      lives: Math.max(0, Math.ceil(this.boltRemaining / 30)),
      player: {
        x: Math.round(this.shearsSprite.x),
        y: Math.round(this.shearsSprite.y),
      },
      completedOrders: completedCount,
    };
  }
}
