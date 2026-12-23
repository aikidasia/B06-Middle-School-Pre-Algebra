import Phaser from 'phaser';
import {
  BatchEvaluation,
  GameStateSnapshot,
  PigmentId,
  RatioOrder,
  SaveProgress,
  VatPhase,
} from '../types';
import { getShiftDef } from '../data/orders';
import { evaluateBatch, mixPigmentColors, PIGMENTS } from '../math/ratioLogic';
import { SoundController } from '../audio/SoundController';

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface FxParticle {
  kind: 'smoke' | 'sparkle' | 'bubble' | 'droplet';
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: number;
}

export interface WorkbenchSceneCallbacks {
  onReady: () => void;
  onStateChange: (
    snapshot: GameStateSnapshot,
    order: RatioOrder,
    evaluation: BatchEvaluation | null,
  ) => void;
  onRoyalPrompt: (shiftNumber: number, order: RatioOrder) => void;
  onShiftComplete: (
    shiftNumber: number,
    starsEarned: number,
    unlockedPigment?: PigmentId,
    completedRoyal?: boolean,
  ) => void;
  onSaveProgress: (progress: Partial<SaveProgress>) => void;
}

export class WorkbenchScene extends Phaser.Scene {
  private soundCtrl!: SoundController;
  private callbacks!: WorkbenchSceneCallbacks;

  // Game state
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private shiftNumber = 1;
  private orderIndex = 0;
  private isRoyalOrder = false;
  private currentOrder!: RatioOrder;
  private stars = 0;
  private streak = 0;
  private rinsesThisOrder = 0;
  private rinsesThisShift = 0;
  private shiftStarsEarned = 0;
  private amountA = 2;
  private amountB = 3;
  private vatPhase: VatPhase = 'idle';
  private lastEvaluation: BatchEvaluation | null = null;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private vatSprite!: Phaser.GameObjects.Image;
  private beakerASprite!: Phaser.GameObjects.Image;
  private beakerBSprite!: Phaser.GameObjects.Image;
  private textileSprite!: Phaser.GameObjects.Image;
  private royalScrollSprite!: Phaser.GameObjects.Image;
  private liquidGraphics!: Phaser.GameObjects.Graphics;
  private beakerLiquidGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private vatLabelText!: Phaser.GameObjects.Text;
  private beakerALabelText!: Phaser.GameObjects.Text;
  private beakerBLabelText!: Phaser.GameObjects.Text;
  private swatchLabelText!: Phaser.GameObjects.Text;

  // Layout anchors
  private vatPos = { x: 340, y: 420, scale: 0.72 };
  private beakerAPos = { x: 180, y: 230, scale: 0.52 };
  private beakerBPos = { x: 500, y: 230, scale: 0.52 };
  private textilePos = { x: 140, y: 470, scale: 0.44 };
  private scrollPos = { x: 530, y: 475, scale: 0.42 };

  // Animation state
  private elapsedTime = 0;
  private pourProgress = 0;
  private rinseProgress = 0;
  private vatFillRatio = 0.65; // Shimmering demo liquid on title screen
  private vatColorNum = 0x1a8666;
  private beakerATilt = 0;
  private beakerBTilt = 0;
  private pendingEval: BatchEvaluation | null = null;
  private dustMotes: DustMote[] = [];
  private fxParticles: FxParticle[] = [];
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private unlockedPigments: Set<PigmentId> = new Set(['indigo', 'saffron']);

  constructor() {
    super({ key: 'WorkbenchScene' });
  }

  public configure(soundCtrl: SoundController, callbacks: WorkbenchSceneCallbacks): void {
    this.soundCtrl = soundCtrl;
    this.callbacks = callbacks;
  }

  public init(): void {
    // Reset per-run flags cleanly on scene restart
    this.vatPhase = 'idle';
    this.pourProgress = 0;
    this.rinseProgress = 0;
    this.beakerATilt = 0;
    this.beakerBTilt = 0;
    this.fxParticles = [];
    this.lastEvaluation = null;
    this.pendingEval = null;
  }

  public preload(): void {
    this.load.image('workbench_bg', 'assets/backgrounds/workbench.png');
    this.load.image('copper_vat', 'assets/sprites/copper_vat.png');
    this.load.image('ceramic_vessel', 'assets/sprites/ceramic_vessel.png');
    this.load.image('textile_swatch', 'assets/sprites/textile_swatch.png');
    this.load.image('royal_scroll', 'assets/sprites/royal_scroll.png');
  }

  public create(): void {
    this.bgImage = this.add.image(0, 0, 'workbench_bg').setOrigin(0.5, 0.5);

    // Textile swatch (left of vat)
    this.textileSprite = this.add.image(0, 0, 'textile_swatch').setOrigin(0.5, 0.5);

    // Royal scroll (right of vat, visible on Royal Commissions)
    this.royalScrollSprite = this.add.image(0, 0, 'royal_scroll').setOrigin(0.5, 0.5).setVisible(false);

    // Copper ceremonial vat + liquid layer inside mouth
    this.vatSprite = this.add.image(0, 0, 'copper_vat').setOrigin(0.5, 0.5);
    this.liquidGraphics = this.add.graphics();

    // Beaker liquid layer drawn behind/over glass beakers
    this.beakerASprite = this.add
      .image(0, 0, 'ceramic_vessel')
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.beakerBSprite = this.add
      .image(0, 0, 'ceramic_vessel')
      .setOrigin(0.5, 0.5)
      .setFlipX(true)
      .setInteractive({ useHandCursor: true });

    this.beakerLiquidGraphics = this.add.graphics();
    this.fxGraphics = this.add.graphics();

    // Crisp in-world canvas labels backed with warm dark contrast plates
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'VarelaRound, sans-serif',
      fontSize: '15px',
      color: '#fff8ea',
      backgroundColor: '#3a2011dd',
      padding: { left: 10, right: 10, top: 4, bottom: 4 },
    };

    this.vatLabelText = this.add.text(0, 0, 'Vat: 0 / 15 L', labelStyle).setOrigin(0.5, 0.5);
    this.beakerALabelText = this.add.text(0, 0, 'Indigo: 2 L', labelStyle).setOrigin(0.5, 0.5);
    this.beakerBLabelText = this.add.text(0, 0, 'Saffron: 3 L', labelStyle).setOrigin(0.5, 0.5);
    this.swatchLabelText = this.add.text(0, 0, 'Silk Bolt', {
      ...labelStyle,
      fontSize: '13px',
    }).setOrigin(0.5, 0.5);

    // Clicking a beaker directly adds +1 L (tactile direct interaction!)
    this.beakerASprite.on('pointerdown', () => {
      if (this.screen === 'playing' && this.vatPhase === 'idle') {
        this.adjustAmount('A', 1);
      }
    });
    this.beakerBSprite.on('pointerdown', () => {
      if (this.screen === 'playing' && this.vatPhase === 'idle') {
        this.adjustAmount('B', 1);
      }
    });

    // Ambient golden sunlit dust motes
    this.dustMotes = [];
    for (let i = 0; i < 24; i++) {
      this.dustMotes.push({
        x: Math.random() * this.scale.width,
        y: Math.random() * this.scale.height,
        r: 1.5 + Math.random() * 2.4,
        vx: 4 + Math.random() * 8,
        vy: -3 - Math.random() * 5,
        alpha: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // Load first order for initial setup
    this.loadOrder(1, 0, false);
    this.vatFillRatio = 0.72; // Show inviting jewel-toned dye on title screen
    this.vatColorNum = mixPigmentColors('indigo', 'saffron', 2, 3).num;

    // Layout once now and on resize (cleanly unsubscribed on shutdown)
    this.applyLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.callbacks?.onReady();
  }

  private applyLayout(w: number, h: number): void {
    // Cover background cleanly
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Reserve right side for the diegetic Ratio Ledger panel (~44% on narrow, max 430px)
    const ledgerWidth = w <= 900 ? Math.min(380, w * 0.48) : Math.min(430, w * 0.42);
    const stageW = Math.max(260, w - ledgerWidth - 16);
    const stageCenterX = stageW * 0.5;
    const topSafe = h < 480 ? 52 : 70;
    const stageH = h - topSafe;

    // Responsive scale factor based on available workbench stage
    const unit = Math.min(stageW / 620, stageH / 540);
    const vatScale = Phaser.Math.Clamp(unit * 0.74, 0.36, 0.88);
    const beakerScale = Phaser.Math.Clamp(unit * 0.48, 0.24, 0.58);
    const swatchScale = Phaser.Math.Clamp(unit * 0.38, 0.2, 0.46);

    const vatY = topSafe + stageH * 0.56;
    const beakerY = topSafe + stageH * 0.25;
    const beakerSpread = Math.min(stageW * 0.29, 200 * unit);

    this.vatPos = { x: stageCenterX, y: vatY, scale: vatScale };
    this.beakerAPos = { x: stageCenterX - beakerSpread, y: beakerY, scale: beakerScale };
    this.beakerBPos = { x: stageCenterX + beakerSpread, y: beakerY, scale: beakerScale };
    this.textilePos = {
      x: Math.max(58, stageCenterX - beakerSpread * 1.15),
      y: Math.min(h - 70, vatY + 62 * unit),
      scale: swatchScale,
    };
    this.scrollPos = {
      x: Math.min(stageW - 60, stageCenterX + beakerSpread * 1.12),
      y: Math.min(h - 70, vatY + 58 * unit),
      scale: swatchScale * 0.95,
    };

    this.vatSprite.setPosition(this.vatPos.x, this.vatPos.y).setScale(this.vatPos.scale);
    this.beakerASprite.setPosition(this.beakerAPos.x, this.beakerAPos.y).setScale(this.beakerAPos.scale);
    this.beakerBSprite.setPosition(this.beakerBPos.x, this.beakerBPos.y).setScale(this.beakerBPos.scale);
    this.textileSprite.setPosition(this.textilePos.x, this.textilePos.y).setScale(this.textilePos.scale);
    this.royalScrollSprite.setPosition(this.scrollPos.x, this.scrollPos.y).setScale(this.scrollPos.scale);

    // Position crisp canvas labels
    const fontSize = h < 480 ? '12px' : '14px';
    this.vatLabelText.setFontSize(fontSize).setPosition(this.vatPos.x, this.vatPos.y + 185 * vatScale);
    this.beakerALabelText
      .setFontSize(fontSize)
      .setPosition(this.beakerAPos.x, this.beakerAPos.y + 215 * beakerScale);
    this.beakerBLabelText
      .setFontSize(fontSize)
      .setPosition(this.beakerBPos.x, this.beakerBPos.y + 215 * beakerScale);
    this.swatchLabelText
      .setFontSize(h < 480 ? '11px' : '12px')
      .setPosition(this.textilePos.x, this.textilePos.y + 195 * swatchScale);
  }

  public startGame(savedHighestShift?: number): void {
    this.soundCtrl.unlockAndStartBgm();
    this.screen = 'playing';
    this.shiftNumber = 1;
    this.stars = 0;
    this.streak = 0;
    this.rinsesThisShift = 0;
    this.shiftStarsEarned = 0;
    if (savedHighestShift && savedHighestShift > 1) {
      // Keep starting cleanly at Shift 1 for fresh run, while lifetime progress is preserved
    }
    this.loadOrder(1, 0, false);
    this.vatFillRatio = 0;
    this.emitState();
  }

  public loadOrder(shiftNum: number, orderIdx: number, royal: boolean): void {
    const shiftDef = getShiftDef(shiftNum);
    this.shiftNumber = shiftNum;
    this.orderIndex = orderIdx;
    this.isRoyalOrder = royal;
    this.currentOrder = royal ? shiftDef.royalCommission : shiftDef.orders[orderIdx];
    this.rinsesThisOrder = 0;
    this.amountA = this.currentOrder.baseA;
    this.amountB = this.currentOrder.baseB;
    this.vatPhase = 'idle';
    this.vatFillRatio = 0;
    this.pourProgress = 0;
    this.rinseProgress = 0;
    this.beakerATilt = 0;
    this.beakerBTilt = 0;
    this.lastEvaluation = null;
    this.pendingEval = null;
    this.fxParticles = [];

    if (this.textileSprite) {
      this.textileSprite.clearTint();
    }
    if (this.royalScrollSprite) {
      this.royalScrollSprite.setVisible(royal);
    }

    this.updateCanvasLabels();
  }

  public adjustAmount(which: 'A' | 'B', delta: number): void {
    if (this.screen !== 'playing' || this.vatPhase !== 'idle') return;
    if (which === 'A') {
      this.amountA = Phaser.Math.Clamp(this.amountA + delta, 0, 48);
    } else {
      this.amountB = Phaser.Math.Clamp(this.amountB + delta, 0, 48);
    }
    this.soundCtrl.playClink(which === 'A' ? 1.0 : 1.14);
    this.updateCanvasLabels();
    this.emitState();
  }

  public setAmounts(a: number, b: number): void {
    if (this.vatPhase !== 'idle') return;
    this.amountA = Phaser.Math.Clamp(Math.round(a), 0, 48);
    this.amountB = Phaser.Math.Clamp(Math.round(b), 0, 48);
    this.soundCtrl.playClink(1.06);
    this.updateCanvasLabels();
    this.emitState();
  }

  public applyScaleFactor(factor: number): void {
    if (this.screen !== 'playing' || this.vatPhase !== 'idle') return;
    const nextA = this.currentOrder.baseA * factor;
    const nextB = this.currentOrder.baseB * factor;
    if (Number.isInteger(nextA) && Number.isInteger(nextB) && nextA >= 1 && nextB >= 1 && nextA <= 48 && nextB <= 48) {
      this.amountA = nextA;
      this.amountB = nextB;
      this.soundCtrl.playClink(factor >= 1 ? 1.18 : 0.92);
      this.updateCanvasLabels();
      this.emitState();
    } else {
      // Gently round or play low clink if non-integer
      const roundedA = Math.max(1, Math.round(nextA));
      const roundedB = Math.max(1, Math.round(nextB));
      this.amountA = Phaser.Math.Clamp(roundedA, 1, 48);
      this.amountB = Phaser.Math.Clamp(roundedB, 1, 48);
      this.soundCtrl.playClink(0.84);
      this.updateCanvasLabels();
      this.emitState();
    }
  }

  public triggerPour(): void {
    if (this.screen !== 'playing' || this.vatPhase !== 'idle') return;
    if (this.amountA + this.amountB <= 0) return;

    this.vatPhase = 'pouring';
    this.pourProgress = 0;
    this.pendingEval = evaluateBatch(
      this.currentOrder,
      this.amountA,
      this.amountB,
      this.rinsesThisOrder,
    );
    this.vatColorNum = this.pendingEval.pouredColorNum;
    this.soundCtrl.playPour();
    this.emitState();
  }

  public triggerRinse(): void {
    if (this.screen !== 'playing' || (this.vatPhase !== 'botched' && this.vatPhase !== 'idle')) {
      return;
    }
    this.vatPhase = 'rinsing';
    this.rinseProgress = 0;
    this.lastEvaluation = null;
    this.soundCtrl.playRinse();
    this.emitState();
  }

  public advanceOrder(): void {
    if (this.screen !== 'playing' || this.vatPhase !== 'matched') return;

    const shiftDef = getShiftDef(this.shiftNumber);

    if (this.isRoyalOrder) {
      // Royal commission finished! Unlock pigment and show shift complete
      if (shiftDef.unlockPigment) {
        this.unlockedPigments.add(shiftDef.unlockPigment);
      }
      this.callbacks?.onSaveProgress({
        bestStars: this.stars,
        highestShift: this.shiftNumber + 1,
        unlockedPigments: Array.from(this.unlockedPigments),
      });
      this.callbacks?.onShiftComplete(
        this.shiftNumber,
        this.shiftStarsEarned,
        shiftDef.unlockPigment,
        true,
      );
      return;
    }

    if (this.orderIndex + 1 < shiftDef.orders.length) {
      this.loadOrder(this.shiftNumber, this.orderIndex + 1, false);
      this.emitState();
    } else {
      // End of the 3 regular shift orders!
      if (this.rinsesThisShift === 0) {
        // Zero botched batches -> Royal Commission!
        this.soundCtrl.playFanfare();
        this.callbacks?.onRoyalPrompt(this.shiftNumber, shiftDef.royalCommission);
      } else {
        if (shiftDef.unlockPigment) {
          this.unlockedPigments.add(shiftDef.unlockPigment);
        }
        this.callbacks?.onSaveProgress({
          bestStars: this.stars,
          highestShift: this.shiftNumber + 1,
          unlockedPigments: Array.from(this.unlockedPigments),
        });
        this.callbacks?.onShiftComplete(
          this.shiftNumber,
          this.shiftStarsEarned,
          shiftDef.unlockPigment,
          false,
        );
      }
    }
  }

  public beginRoyalCommission(): void {
    this.loadOrder(this.shiftNumber, 3, true);
    this.emitState();
  }

  public beginNextShift(): void {
    this.rinsesThisShift = 0;
    this.shiftStarsEarned = 0;
    this.loadOrder(this.shiftNumber + 1, 0, false);
    this.emitState();
  }

  public stepSimulation(dtSeconds: number): void {
    this.elapsedTime += dtSeconds;

    // Update ambient dust motes
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    for (const m of this.dustMotes) {
      m.x += m.vx * dtSeconds;
      m.y += m.vy * dtSeconds;
      if (m.x > w + 10) m.x = -10;
      if (m.y < -10) m.y = h + 10;
    }

    // Pouring animation
    if (this.vatPhase === 'pouring' && this.pendingEval) {
      this.pourProgress = Math.min(1, this.pourProgress + dtSeconds / 0.85);
      const ease = Math.sin(this.pourProgress * Math.PI);
      this.beakerATilt = ease * 0.56;
      this.beakerBTilt = -ease * 0.56;

      const targetFill = Phaser.Math.Clamp(
        (this.amountA + this.amountB) / Math.max(1, this.currentOrder.expectedTotal),
        0.18,
        1.15,
      );
      this.vatFillRatio = Phaser.Math.Linear(0, Math.min(1, targetFill), this.pourProgress);
      const liveLiters = Math.round((this.amountA + this.amountB) * this.pourProgress);
      this.vatLabelText.setText(`Vat: ${liveLiters} / ${this.currentOrder.expectedTotal} L`);

      // Spawn splash bubbles while pouring
      if (Math.random() < 0.45) {
        this.fxParticles.push({
          kind: 'bubble',
          x: this.vatPos.x + (Math.random() - 0.5) * 90 * this.vatPos.scale,
          y: this.vatPos.y - 14 * this.vatPos.scale + (Math.random() - 0.5) * 26 * this.vatPos.scale,
          vx: (Math.random() - 0.5) * 26,
          vy: -20 - Math.random() * 28,
          r: 3 + Math.random() * 4,
          alpha: 0.85,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          color: this.vatColorNum,
        });
      }

      if (this.pourProgress >= 1) {
        this.beakerATilt = 0;
        this.beakerBTilt = 0;
        this.completePourEvaluation(this.pendingEval);
        this.pendingEval = null;
      }
    }

    // Rinsing animation
    if (this.vatPhase === 'rinsing') {
      this.rinseProgress = Math.min(1, this.rinseProgress + dtSeconds / 0.48);
      this.vatFillRatio = Math.max(0, 1 - this.rinseProgress);
      this.vatColorNum = 0x5ab7cc;
      if (this.rinseProgress >= 1) {
        this.vatPhase = 'idle';
        this.vatFillRatio = 0;
        this.updateCanvasLabels();
        this.emitState();
      }
    }

    // Continuous fizzing smoke when botched
    if (this.vatPhase === 'botched' && Math.random() < 0.28) {
      this.fxParticles.push({
        kind: 'smoke',
        x: this.vatPos.x + (Math.random() - 0.5) * 110 * this.vatPos.scale,
        y: this.vatPos.y - 20 * this.vatPos.scale,
        vx: (Math.random() - 0.5) * 24,
        vy: -42 - Math.random() * 35,
        r: 10 + Math.random() * 14,
        alpha: 0.62,
        life: 0,
        maxLife: 1.0 + Math.random() * 0.45,
        color: 0xd8cfc2,
      });
    }

    // Gentle celebratory shimmer when matched
    if (this.vatPhase === 'matched' && Math.random() < 0.16) {
      this.fxParticles.push({
        kind: 'sparkle',
        x: this.vatPos.x + (Math.random() - 0.5) * 140 * this.vatPos.scale,
        y: this.vatPos.y - 22 * this.vatPos.scale + (Math.random() - 0.5) * 40 * this.vatPos.scale,
        vx: (Math.random() - 0.5) * 18,
        vy: -24 - Math.random() * 24,
        r: 3 + Math.random() * 3.5,
        alpha: 1,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        color: 0xffe484,
      });
    }

    // Update FX particles
    for (let i = this.fxParticles.length - 1; i >= 0; i--) {
      const p = this.fxParticles[i];
      p.life += dtSeconds;
      if (p.life >= p.maxLife) {
        this.fxParticles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dtSeconds;
      p.y += p.vy * dtSeconds;
      if (p.kind === 'smoke') {
        p.r += 14 * dtSeconds;
      }
      p.alpha = 1 - p.life / p.maxLife;
    }

    // Update beaker rotations
    this.beakerASprite.setRotation(this.beakerATilt);
    this.beakerBSprite.setRotation(this.beakerBTilt);

    this.renderDynamicLiquidsAndFx();
  }

  private completePourEvaluation(evalResult: BatchEvaluation): void {
    this.lastEvaluation = evalResult;
    if (evalResult.status === 'perfect') {
      this.vatPhase = 'matched';
      this.stars += evalResult.starsEarned;
      this.shiftStarsEarned += evalResult.starsEarned;
      this.streak += 1;
      this.soundCtrl.playChime();
      this.textileSprite.setTint(evalResult.targetColorNum);

      // Burst of golden celebration sparkles
      for (let i = 0; i < 22; i++) {
        const angle = (Math.PI * 2 * i) / 22;
        const speed = 45 + Math.random() * 70;
        this.fxParticles.push({
          kind: 'sparkle',
          x: this.vatPos.x,
          y: this.vatPos.y - 20 * this.vatPos.scale,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 30,
          r: 4 + Math.random() * 4,
          alpha: 1,
          life: 0,
          maxLife: 0.8 + Math.random() * 0.4,
          color: i % 2 === 0 ? 0xffe57f : 0xffffff,
        });
      }
      this.callbacks?.onSaveProgress({ bestStars: this.stars });
    } else {
      this.vatPhase = 'botched';
      this.rinsesThisOrder += 1;
      this.rinsesThisShift += 1;
      this.streak = 0;
      this.soundCtrl.playFizz();

      // Immediate burst of sizzling smoke puffs
      for (let i = 0; i < 14; i++) {
        this.fxParticles.push({
          kind: 'smoke',
          x: this.vatPos.x + (Math.random() - 0.5) * 100 * this.vatPos.scale,
          y: this.vatPos.y - 20 * this.vatPos.scale,
          vx: (Math.random() - 0.5) * 45,
          vy: -55 - Math.random() * 55,
          r: 12 + Math.random() * 14,
          alpha: 0.85,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.5,
          color: evalResult.status === 'wrong_volume' ? 0xe8dec8 : 0xc7bfb2,
        });
      }
    }

    this.updateCanvasLabels();
    this.emitState();
  }

  private updateCanvasLabels(): void {
    if (!this.vatLabelText || !this.currentOrder) return;
    const pA = PIGMENTS[this.currentOrder.pigmentA];
    const pB = PIGMENTS[this.currentOrder.pigmentB];
    const pouredTotal = this.vatPhase === 'idle' ? 0 : this.amountA + this.amountB;
    this.vatLabelText.setText(
      `Vat: ${pouredTotal} / ${this.currentOrder.expectedTotal} L`,
    );
    this.beakerALabelText.setText(`${pA.name}: ${this.amountA} L`);
    this.beakerBLabelText.setText(`${pB.name}: ${this.amountB} L`);
    this.swatchLabelText.setText(this.currentOrder.textileName);
  }

  private renderDynamicLiquidsAndFx(): void {
    this.liquidGraphics.clear();
    this.beakerLiquidGraphics.clear();
    this.fxGraphics.clear();

    const pA = PIGMENTS[this.currentOrder.pigmentA];
    const pB = PIGMENTS[this.currentOrder.pigmentB];

    // 1. Render glowing liquid inside Beaker A & Beaker B
    const maxRef = Math.max(
      12,
      Math.ceil(Math.max(this.currentOrder.expectedA, this.currentOrder.expectedB) * 1.25),
      this.amountA,
      this.amountB,
    );
    this.drawBeakerLiquid(
      this.beakerAPos.x,
      this.beakerAPos.y,
      this.beakerAPos.scale,
      this.beakerATilt,
      this.amountA / maxRef,
      pA.num,
      false,
    );
    this.drawBeakerLiquid(
      this.beakerBPos.x,
      this.beakerBPos.y,
      this.beakerBPos.scale,
      this.beakerBTilt,
      this.amountB / maxRef,
      pB.num,
      true,
    );

    // 2. Render blended jewel-toned liquid surface snugly inside the copper vat basin
    if (this.vatFillRatio > 0.01) {
      const vs = this.vatPos.scale;
      const cx = this.vatPos.x;
      // Sit naturally inside the hammered copper basin and rise toward the rim as fill increases
      const cy = this.vatPos.y - (2 + this.vatFillRatio * 20) * vs;
      const rx = (146 + this.vatFillRatio * 24) * vs;
      const ry = (66 + this.vatFillRatio * 14) * vs;

      // Subtle deeper liquid edge shadow
      this.liquidGraphics.fillStyle(0x1a0d06, 0.35);
      this.liquidGraphics.fillEllipse(cx, cy + 4 * vs, rx * 2.02, ry * 2.02);

      // Base luminous jewel-toned dye pool
      this.liquidGraphics.fillStyle(this.vatColorNum, 0.94);
      this.liquidGraphics.fillEllipse(cx, cy, rx * 2, ry * 2);

      // Inner sunlit specular shimmer & animated concentric ripples
      const ripplePulse = (Math.sin(this.elapsedTime * 3.4) + 1) * 0.5;
      this.liquidGraphics.lineStyle(2.5 * vs, 0xffffff, 0.24 + ripplePulse * 0.14);
      this.liquidGraphics.strokeEllipse(
        cx,
        cy,
        rx * (1.15 + ripplePulse * 0.25),
        ry * (1.15 + ripplePulse * 0.25),
      );
      this.liquidGraphics.lineStyle(2 * vs, 0xfff5d6, 0.22);
      this.liquidGraphics.strokeEllipse(
        cx,
        cy,
        rx * (0.62 + (1 - ripplePulse) * 0.24),
        ry * (0.62 + (1 - ripplePulse) * 0.24),
      );

      // Soft top-left sunlight crescent highlight
      this.liquidGraphics.fillStyle(0xffffff, 0.24);
      this.liquidGraphics.fillEllipse(cx - rx * 0.32, cy - ry * 0.24, rx * 0.72, ry * 0.34);
    }

    // 3. Render twin curving liquid pour streams while pouring
    if (this.vatPhase === 'pouring' && this.pourProgress > 0.12 && this.pourProgress < 0.9) {
      const vs = this.vatPos.scale;
      const targetX = this.vatPos.x;
      const targetY = this.vatPos.y - 16 * vs;

      const startAX = this.beakerAPos.x + 86 * this.beakerAPos.scale;
      const startAY = this.beakerAPos.y - 36 * this.beakerAPos.scale;
      const startBX = this.beakerBPos.x - 86 * this.beakerBPos.scale;
      const startBY = this.beakerBPos.y - 36 * this.beakerBPos.scale;

      const streamWidth = Math.max(5, 11 * vs);
      if (this.amountA > 0) {
        this.drawPourArc(startAX, startAY, targetX - 16 * vs, targetY, pA.num, streamWidth);
      }
      if (this.amountB > 0) {
        this.drawPourArc(startBX, startBY, targetX + 16 * vs, targetY, pB.num, streamWidth);
      }
    }

    // 4. Render ambient sunlit dust motes
    for (const m of this.dustMotes) {
      const tw = 0.65 + 0.35 * Math.sin(this.elapsedTime * 2.2 + m.phase);
      this.fxGraphics.fillStyle(0xffe9b5, m.alpha * tw);
      this.fxGraphics.fillCircle(m.x, m.y, m.r);
    }

    // 5. Render smoke, bubbles, and golden sparkles
    for (const p of this.fxParticles) {
      if (p.kind === 'smoke') {
        this.fxGraphics.fillStyle(p.color, p.alpha * 0.58);
        this.fxGraphics.fillCircle(p.x, p.y, p.r);
      } else if (p.kind === 'sparkle') {
        this.fxGraphics.fillStyle(p.color, p.alpha);
        this.fxGraphics.fillCircle(p.x, p.y, p.r);
        this.fxGraphics.fillStyle(0xffffff, p.alpha * 0.9);
        this.fxGraphics.fillCircle(p.x, p.y, p.r * 0.45);
      } else {
        this.fxGraphics.fillStyle(p.color, p.alpha * 0.85);
        this.fxGraphics.fillCircle(p.x, p.y, p.r);
        this.fxGraphics.lineStyle(1, 0xffffff, p.alpha * 0.65);
        this.fxGraphics.strokeCircle(p.x, p.y, p.r);
      }
    }
  }

  private drawBeakerLiquid(
    cx: number,
    cy: number,
    scale: number,
    tiltRad: number,
    fillFraction: number,
    colorNum: number,
    flipped: boolean,
  ): void {
    const clamped = Phaser.Math.Clamp(fillFraction, 0, 1);
    if (clamped <= 0.01) return;

    // Subtle visual reduction while pouring
    const pourShrink = this.vatPhase === 'pouring' ? 1 - this.pourProgress * 0.72 : 1;
    const f = clamped * pourShrink;
    if (f <= 0.02) return;

    const liquidW = 148 * scale;
    const maxLiquidH = 210 * scale;
    const liquidH = Math.max(20 * scale, maxLiquidH * f);
    const offsetX = (flipped ? 8 : -8) * scale + Math.sin(tiltRad) * 18 * scale;
    const bottomY = cy + 148 * scale;
    const topY = bottomY - liquidH;

    // Translucent jewel-toned column inside the clear glass beaker
    this.beakerLiquidGraphics.fillStyle(colorNum, 0.74);
    this.beakerLiquidGraphics.fillRoundedRect(
      cx + offsetX - liquidW * 0.5,
      topY,
      liquidW,
      liquidH,
      14 * scale,
    );

    // Top elliptical liquid meniscus
    this.beakerLiquidGraphics.fillStyle(colorNum, 0.92);
    this.beakerLiquidGraphics.fillEllipse(cx + offsetX, topY + 2 * scale, liquidW, 24 * scale);

    // Glass specular highlight glint
    this.beakerLiquidGraphics.fillStyle(0xffffff, 0.34);
    this.beakerLiquidGraphics.fillEllipse(
      cx + offsetX - liquidW * 0.2,
      topY + 2 * scale,
      liquidW * 0.36,
      9 * scale,
    );
  }

  private drawPourArc(
    x0: number,
    y0: number,
    x2: number,
    y2: number,
    colorNum: number,
    width: number,
  ): void {
    const ctrlX = (x0 + x2) * 0.5;
    const ctrlY = Math.min(y0, y2) - 24;
    this.fxGraphics.lineStyle(width, colorNum, 0.92);
    this.fxGraphics.beginPath();
    this.fxGraphics.moveTo(x0, y0);
    const steps = 12;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const px = inv * inv * x0 + 2 * inv * t * ctrlX + t * t * x2;
      const py = inv * inv * y0 + 2 * inv * t * ctrlY + t * t * y2;
      this.fxGraphics.lineTo(px, py);
    }
    this.fxGraphics.strokePath();

    // Inner bright sheen thread
    this.fxGraphics.lineStyle(width * 0.35, 0xffffff, 0.45);
    this.fxGraphics.beginPath();
    this.fxGraphics.moveTo(x0, y0);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const px = inv * inv * x0 + 2 * inv * t * ctrlX + t * t * x2;
      const py = inv * inv * y0 + 2 * inv * t * ctrlY + t * t * y2;
      this.fxGraphics.lineTo(px, py);
    }
    this.fxGraphics.strokePath();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public getStateSnapshot(): GameStateSnapshot {
    const shiftDef = getShiftDef(this.shiftNumber);
    return {
      screen: this.screen,
      shift: this.shiftNumber,
      orderIndex: this.orderIndex,
      totalOrdersInShift: shiftDef.orders.length,
      isRoyal: this.isRoyalOrder,
      score: this.stars * 100,
      stars: this.stars,
      streak: this.streak,
      rinsesThisOrder: this.rinsesThisOrder,
      rinsesThisShift: this.rinsesThisShift,
      amountA: this.amountA,
      amountB: this.amountB,
      vatPhase: this.vatPhase,
      lives: 3,
      player: {
        x: Math.round(this.vatPos.x),
        y: Math.round(this.vatPos.y),
      },
    };
  }

  private emitState(): void {
    this.callbacks?.onStateChange(
      this.getStateSnapshot(),
      this.currentOrder,
      this.lastEvaluation,
    );
  }
}
