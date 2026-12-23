import Phaser from 'phaser';
import { gameEvents } from '../events';

export class DeskScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private inkwell!: Phaser.GameObjects.Image;
  private stampSprite!: Phaser.GameObjects.Image;
  private coinStack: Phaser.GameObjects.Image[] = [];
  private stampBaseX = 0;
  private stampBaseY = 0;
  private currentCoinCount = 0;

  private boundOnStampSuccess!: (p: { amountText: string; totalBalancedCount: number }) => void;
  private boundOnStampError!: () => void;
  private boundOnPromotion!: () => void;
  private boundOnNewShift!: (p: { quotaDone: number }) => void;
  private boundOnResize!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super('DeskScene');
  }

  preload(): void {
    this.load.image('bank_desk', 'assets/backgrounds/bank_desk.png');
    this.load.image('golden_stamp', 'assets/sprites/golden_stamp.png');
    this.load.image('gold_coin', 'assets/sprites/gold_coin.png');
    this.load.image('brass_inkwell', 'assets/sprites/brass_inkwell.png');
  }

  create(): void {
    // Reset per-run collections on scene restart
    this.coinStack = [];
    this.currentCoinCount = 0;

    // Create a crisp soft sparkle particle texture once
    if (!this.textures.exists('gold_sparkle')) {
      const g = this.make.graphics({ x: 0, y: 0 });
      g.fillStyle(0xfff1b8, 1);
      g.fillCircle(12, 12, 5);
      g.fillStyle(0xe5b94c, 0.9);
      g.fillRect(10, 1, 4, 22);
      g.fillRect(1, 10, 22, 4);
      g.generateTexture('gold_sparkle', 24, 24);
      g.destroy();
    }

    // Background bank desk
    this.bg = this.add.image(0, 0, 'bank_desk').setOrigin(0.5, 0.5).setDepth(0);

    // Decorative top-right brass inkwell & fountain pen
    this.inkwell = this.add.image(0, 0, 'brass_inkwell').setOrigin(0.5, 0.5).setDepth(2).setAlpha(0.92);

    // Interactive brass/walnut stamp resting in bottom-right corner
    this.stampSprite = this.add.image(0, 0, 'golden_stamp').setOrigin(0.5, 0.72).setDepth(12);

    // Subtle idle float on stamp so the world feels alive on title screen
    this.tweens.add({
      targets: this.stampSprite,
      angle: { from: -3, to: 3 },
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.layout(this.scale.width, this.scale.height);

    this.boundOnResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.boundOnResize);

    this.boundOnStampSuccess = ({ totalBalancedCount }) => {
      this.playStampSuccessAnimation(totalBalancedCount);
    };
    this.boundOnStampError = () => {
      this.cameras.main.shake(180, 0.004);
    };
    this.boundOnPromotion = () => {
      this.playPromotionCelebration();
    };
    this.boundOnNewShift = ({ quotaDone }) => {
      this.syncCoinStack(quotaDone);
    };

    gameEvents.on('desk:stamp-success', this.boundOnStampSuccess);
    gameEvents.on('desk:stamp-error', this.boundOnStampError);
    gameEvents.on('desk:promotion', this.boundOnPromotion);
    gameEvents.on('desk:new-shift', this.boundOnNewShift);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.boundOnResize);
      gameEvents.off('desk:stamp-success', this.boundOnStampSuccess);
      gameEvents.off('desk:stamp-error', this.boundOnStampError);
      gameEvents.off('desk:promotion', this.boundOnPromotion);
      gameEvents.off('desk:new-shift', this.boundOnNewShift);
    });
  }

  private layout(w: number, h: number): void {
    if (!this.bg) return;

    // Cover viewport cleanly
    const tex = this.textures.get('bank_desk').getSourceImage() as HTMLImageElement;
    const texW = tex?.width || 2048;
    const texH = tex?.height || 1024;
    const coverScale = Math.max(w / texW, h / texH);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(coverScale);

    const minDim = Math.min(w, h);
    const propScale = Phaser.Math.Clamp(minDim / 760, 0.45, 1.0);

    // Place inkwell gently in upper-right margin
    this.inkwell.setPosition(w - 72 * propScale, 92 * propScale).setScale(0.32 * propScale);

    // Place golden stamp in lower-right desk corner
    this.stampBaseX = w - 68 * propScale;
    this.stampBaseY = h - 70 * propScale;
    this.stampSprite.setPosition(this.stampBaseX, this.stampBaseY).setScale(0.38 * propScale);

    this.repositionCoinStack(w, h, propScale);
  }

  private syncCoinStack(count: number): void {
    this.currentCoinCount = Math.min(count, 10);
    while (this.coinStack.length > this.currentCoinCount) {
      const c = this.coinStack.pop();
      c?.destroy();
    }
    while (this.coinStack.length < this.currentCoinCount) {
      const coin = this.add.image(0, 0, 'gold_coin').setDepth(4 + this.coinStack.length);
      this.coinStack.push(coin);
    }
    const minDim = Math.min(this.scale.width, this.scale.height);
    const propScale = Phaser.Math.Clamp(minDim / 760, 0.45, 1.0);
    this.repositionCoinStack(this.scale.width, this.scale.height, propScale);
  }

  private repositionCoinStack(w: number, h: number, propScale: number): void {
    const baseX = 56 * propScale;
    const baseY = h - 56 * propScale;
    this.coinStack.forEach((coin, i) => {
      const jitterX = (i % 2 === 0 ? -3 : 3) * propScale;
      coin
        .setPosition(baseX + jitterX, baseY - i * 8 * propScale)
        .setScale(0.24 * propScale);
    });
  }

  private playStampSuccessAnimation(totalBalancedCount: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const targetX = w * 0.36;
    const targetY = h * 0.62;
    const minDim = Math.min(w, h);
    const propScale = Phaser.Math.Clamp(minDim / 760, 0.45, 1.0);
    const restScale = 0.38 * propScale;

    this.tweens.killTweensOf(this.stampSprite);
    this.stampSprite.setAngle(-8);

    // Swoop in -> slam down -> golden flash + confetti sparkles -> return to corner
    this.tweens.chain({
      targets: this.stampSprite,
      tweens: [
        {
          x: targetX,
          y: targetY - 40,
          scale: restScale * 1.25,
          duration: 150,
          ease: 'Cubic.easeOut',
        },
        {
          y: targetY,
          scale: restScale * 0.92,
          duration: 75,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            this.spawnGoldenInkBurst(targetX, targetY);
            this.syncCoinStack(totalBalancedCount);
            this.cameras.main.shake(90, 0.0025);
          },
        },
        {
          y: targetY - 26,
          scale: restScale * 1.08,
          duration: 130,
          ease: 'Back.easeOut',
        },
        {
          x: this.stampBaseX,
          y: this.stampBaseY,
          scale: restScale,
          angle: 0,
          duration: 280,
          ease: 'Cubic.easeInOut',
        },
      ],
    });
  }

  private spawnGoldenInkBurst(x: number, y: number): void {
    // Glowing golden ink ring
    const ring = this.add.circle(x, y, 22, 0xf2c94c, 0.42).setDepth(11);
    ring.setStrokeStyle(4, 0xffe999, 0.95);
    this.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 460,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });

    // Sparkles & confetti
    const sparkles = this.add.particles(x, y, 'gold_sparkle', {
      speed: { min: 90, max: 260 },
      angle: { min: 0, max: 360 },
      scale: { start: 1.1, end: 0 },
      alpha: { start: 1, end: 0 },
      lifespan: { min: 450, max: 850 },
      gravityY: 160,
      tint: [0xfff2b2, 0xe7be62, 0xc99a3b, 0x82c49a],
      emitting: false,
    });
    sparkles.setDepth(15);
    sparkles.explode(26);

    // Flying gold coins
    const coins = this.add.particles(x, y, 'gold_coin', {
      speed: { min: 110, max: 240 },
      angle: { min: 210, max: 330 },
      scale: { start: 0.16, end: 0.08 },
      rotate: { min: -180, max: 180 },
      alpha: { start: 1, end: 0 },
      lifespan: 750,
      gravityY: 360,
      emitting: false,
    });
    coins.setDepth(14);
    coins.explode(7);

    this.time.delayedCall(950, () => {
      sparkles.destroy();
      coins.destroy();
    });
  }

  private playPromotionCelebration(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    const confetti = this.add.particles(w * 0.5, h * 0.25, 'gold_sparkle', {
      x: { min: -w * 0.35, max: w * 0.35 },
      speedY: { min: -180, max: 60 },
      speedX: { min: -140, max: 140 },
      scale: { start: 1.25, end: 0.2 },
      alpha: { start: 1, end: 0 },
      lifespan: 1400,
      gravityY: 220,
      tint: [0xfff2b2, 0xe7be62, 0x82c49a, 0xf6efe0],
      emitting: false,
    });
    confetti.setDepth(20);
    confetti.explode(56);

    const coinShower = this.add.particles(w * 0.5, h * 0.2, 'gold_coin', {
      x: { min: -w * 0.3, max: w * 0.3 },
      speedY: { min: -140, max: 40 },
      speedX: { min: -120, max: 120 },
      scale: { start: 0.2, end: 0.12 },
      rotate: { min: -240, max: 240 },
      alpha: { start: 1, end: 0 },
      lifespan: 1300,
      gravityY: 380,
      emitting: false,
    });
    coinShower.setDepth(19);
    coinShower.explode(16);

    this.time.delayedCall(1550, () => {
      confetti.destroy();
      coinShower.destroy();
    });
  }
}
