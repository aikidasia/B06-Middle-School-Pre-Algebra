import Phaser from 'phaser';
import { gameStore } from '../engine/gameStore';
import { CheckoutFeedback, GameScreen, OrderSpec } from '../types';

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class BoutiqueScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private customerSprite!: Phaser.GameObjects.Sprite;
  private itemSprite!: Phaser.GameObjects.Sprite;
  private itemPedestal!: Phaser.GameObjects.Ellipse;
  private registerSprite!: Phaser.GameObjects.Image;
  private shopkeeperSprite!: Phaser.GameObjects.Image;
  private warningGlow!: Phaser.GameObjects.Ellipse;
  private dustMotes: DustMote[] = [];
  private simTime = 0;
  private customerBaseY = 0;
  private itemBaseY = 0;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;
  private onOrderBound?: (order: OrderSpec) => void;
  private onCheckoutBound?: (fb: CheckoutFeedback) => void;
  private onScreenBound?: (screen: GameScreen) => void;
  private onWarningBound?: (active: boolean) => void;

  constructor() {
    super({ key: 'BoutiqueScene' });
  }

  preload(): void {
    if (!this.textures.exists('boutique_bg')) {
      this.load.image('boutique_bg', 'assets/backgrounds/boutique_bg.png');
    }
    if (!this.textures.exists('shopkeeper')) {
      this.load.image('shopkeeper', 'assets/sprites/shopkeeper.png');
    }
    if (!this.textures.exists('brass_register')) {
      this.load.image('brass_register', 'assets/sprites/brass_register.png');
    }
    if (!this.textures.exists('customers')) {
      this.load.spritesheet('customers', 'assets/sprites/customers_sheet_4x1.png', {
        frameWidth: 512,
        frameHeight: 512,
      });
    }
    if (!this.textures.exists('items')) {
      this.load.spritesheet('items', 'assets/sprites/items_sheet_4x2.png', {
        frameWidth: 512,
        frameHeight: 512,
      });
    }
  }

  create(): void {
    this.simTime = 0;
    this.dustMotes = [];

    // Background
    this.bg = this.add.image(0, 0, 'boutique_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle warm sunlit dust motes
    for (let i = 0; i < 18; i++) {
      const mote = this.add
        .circle(
          Phaser.Math.Between(40, Math.max(100, this.scale.width - 40)),
          Phaser.Math.Between(30, Math.max(80, Math.floor(this.scale.height * 0.65))),
          Phaser.Math.FloatBetween(1.5, 3.6),
          0xffe6a3,
          0.35
        )
        .setDepth(2);
      this.dustMotes.push({
        sprite: mote,
        vx: Phaser.Math.FloatBetween(-6, 8),
        vy: Phaser.Math.FloatBetween(-4, 4),
        baseAlpha: Phaser.Math.FloatBetween(0.18, 0.45),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Customer standing at center-left of counter
    this.customerSprite = this.add
      .sprite(0, 0, 'customers', gameStore.currentOrder.customerIndex)
      .setOrigin(0.5, 1)
      .setDepth(4);

    // Shopkeeper shown warmly on title screen
    this.shopkeeperSprite = this.add
      .image(0, 0, 'shopkeeper')
      .setOrigin(0.5, 1)
      .setDepth(5);

    // Velvet/shadow pedestal for boutique item
    this.itemPedestal = this.add
      .ellipse(0, 0, 120, 26, 0x2a140a, 0.42)
      .setDepth(5);

    // Featured boutique item on counter
    this.itemSprite = this.add
      .sprite(0, 0, 'items', gameStore.currentOrder.itemIndex)
      .setOrigin(0.5, 0.85)
      .setDepth(6);

    // Red warning aura behind cash register
    this.warningGlow = this.add
      .ellipse(0, 0, 220, 200, 0xef4444, 0)
      .setDepth(4);

    // Ornate brass cash register on right side of counter
    this.registerSprite = this.add
      .image(0, 0, 'brass_register')
      .setOrigin(0.5, 1)
      .setDepth(6);

    this.layoutScene(this.scale.width, this.scale.height);
    this.syncVisibilityForScreen(gameStore.screen);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.onOrderBound = (order: OrderSpec) => {
      this.presentOrder(order);
    };
    gameStore.on('orderChanged', this.onOrderBound);

    this.onCheckoutBound = (fb: CheckoutFeedback) => {
      this.playCheckoutReaction(fb.ok);
    };
    gameStore.on('checkoutResult', this.onCheckoutBound);

    this.onScreenBound = (screen: GameScreen) => {
      this.syncVisibilityForScreen(screen);
    };
    gameStore.on('screenChanged', this.onScreenBound);

    this.onWarningBound = () => {
      // Handled smoothly in update()
    };
    gameStore.on('warningChanged', this.onWarningBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) this.scale.off('resize', this.onResizeBound);
      if (this.onOrderBound) gameStore.off('orderChanged', this.onOrderBound);
      if (this.onCheckoutBound) gameStore.off('checkoutResult', this.onCheckoutBound);
      if (this.onScreenBound) gameStore.off('screenChanged', this.onScreenBound);
      if (this.onWarningBound) gameStore.off('warningChanged', this.onWarningBound);
    });
  }

  private layoutScene(w: number, h: number): void {
    const coverScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(coverScale);

    const compact = h < 500 || w < 900;
    const isTitle = gameStore.screen === 'title';
    // Seat characters & props directly on the mahogany counter (title) or counter dock rim (playing)
    const counterY = isTitle
      ? h * 0.80
      : compact
        ? h * 0.535
        : h * 0.725;

    const charScale = Phaser.Math.Clamp((h * (compact ? 0.36 : 0.42)) / 512, 0.24, 0.74);
    const itemScale = Phaser.Math.Clamp((h * (compact ? 0.25 : 0.29)) / 512, 0.18, 0.52);
    const regScale = Phaser.Math.Clamp((h * (compact ? 0.34 : 0.39)) / 512, 0.22, 0.66);

    // Position Customer center-ish (leaving left side open for Order Ticket)
    this.customerBaseY = counterY + 14 * charScale;
    this.customerSprite
      .setPosition(w * (compact ? 0.48 : 0.45), this.customerBaseY)
      .setScale(charScale);

    // Shopkeeper stands welcomingly behind the mahogany counter on title screen
    this.shopkeeperSprite
      .setPosition(w * 0.23, counterY + 16 * charScale)
      .setScale(charScale * 1.04);

    // Featured item sits on the counter between customer and register
    this.itemBaseY = counterY - 2;
    const itemX = w * (compact ? 0.63 : 0.60);
    this.itemPedestal
      .setPosition(itemX, this.itemBaseY - 4)
      .setDisplaySize(230 * itemScale, 42 * itemScale);
    this.itemSprite
      .setPosition(itemX, this.itemBaseY)
      .setScale(itemScale);

    // Brass cash register sits firmly on the right side of the counter
    const regX = w * (compact ? 0.83 : 0.81);
    const regY = counterY + 12 * regScale;
    this.registerSprite.setPosition(regX, regY).setScale(regScale);
    this.warningGlow
      .setPosition(regX, regY - 190 * regScale)
      .setDisplaySize(360 * regScale, 320 * regScale);
  }

  private syncVisibilityForScreen(screen: GameScreen): void {
    const isTitle = screen === 'title';
    this.shopkeeperSprite.setVisible(isTitle);
    this.customerSprite.setVisible(!isTitle);
    this.itemSprite.setVisible(!isTitle);
    this.itemPedestal.setVisible(!isTitle);
    this.layoutScene(this.scale.width, this.scale.height);
  }

  private presentOrder(order: OrderSpec): void {
    if (!this.customerSprite || !this.itemSprite) return;
    this.customerSprite.setFrame(order.customerIndex % 4);
    this.itemSprite.setFrame(order.itemIndex % 8);

    // Gentle bounce-in entrance
    this.tweens.killTweensOf(this.customerSprite);
    this.tweens.killTweensOf(this.itemSprite);

    this.customerSprite.setAlpha(0.2);
    this.customerSprite.setY(this.customerBaseY + 18);
    this.tweens.add({
      targets: this.customerSprite,
      alpha: 1,
      y: this.customerBaseY,
      duration: 280,
      ease: 'Back.easeOut',
    });

    const targetScale = this.itemSprite.scaleX;
    this.itemSprite.setScale(targetScale * 0.72);
    this.tweens.add({
      targets: this.itemSprite,
      scaleX: targetScale,
      scaleY: targetScale,
      duration: 300,
      ease: 'Back.easeOut',
    });
  }

  private playCheckoutReaction(ok: boolean): void {
    if (!this.customerSprite || !this.registerSprite) return;

    if (ok) {
      // Customer happy hop
      this.tweens.add({
        targets: this.customerSprite,
        y: this.customerBaseY - 16,
        duration: 140,
        yoyo: true,
        repeat: 1,
        ease: 'Quad.easeOut',
      });

      // Register celebratory pop
      const regScale = this.registerSprite.scaleX;
      this.tweens.add({
        targets: this.registerSprite,
        scaleX: regScale * 1.07,
        scaleY: regScale * 1.07,
        duration: 110,
        yoyo: true,
        ease: 'Quad.easeOut',
      });

      // Gold coin burst around register & item
      this.spawnGoldBurst(this.registerSprite.x, this.registerSprite.y - 90, 14);
    } else {
      // Upset horizontal shake
      const baseX = this.customerSprite.x;
      this.tweens.add({
        targets: this.customerSprite,
        x: baseX - 10,
        duration: 55,
        yoyo: true,
        repeat: 3,
        onComplete: () => this.customerSprite.setX(baseX),
      });
      this.customerSprite.setTint(0xff9999);
      this.time.delayedCall(340, () => {
        if (this.customerSprite?.active) this.customerSprite.clearTint();
      });
    }
  }

  private spawnGoldBurst(x: number, y: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const coin = this.add
        .circle(x, y, Phaser.Math.Between(4, 7), i % 2 === 0 ? 0xf0ca6d : 0xd5a342, 1)
        .setStrokeStyle(1.5, 0x7c5311)
        .setDepth(12);
      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.92, -Math.PI * 0.08);
      const dist = Phaser.Math.FloatBetween(55, 130);
      this.tweens.add({
        targets: coin,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 10,
        alpha: 0,
        scale: 0.4,
        duration: Phaser.Math.Between(480, 760),
        ease: 'Cubic.easeOut',
        onComplete: () => coin.destroy(),
      });
    }
  }

  stepSimulation(dtSeconds: number): void {
    this.simTime += dtSeconds;

    // Gentle item float
    if (this.itemSprite?.visible) {
      this.itemSprite.y = this.itemBaseY + Math.sin(this.simTime * 2.4) * 3.5;
    }

    // Sunlit dust motes drift
    const w = this.scale.width;
    const h = this.scale.height * 0.68;
    for (const m of this.dustMotes) {
      m.sprite.x += m.vx * dtSeconds;
      m.sprite.y += m.vy * dtSeconds;
      m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.simTime * 2.0 + m.phase));
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
      if (m.sprite.y < -10) m.sprite.y = h;
      if (m.sprite.y > h + 10) m.sprite.y = 10;
    }

    // Pulsing financial warning aura on cash register
    if (this.warningGlow) {
      if (gameStore.warningActive) {
        this.warningGlow.setAlpha(0.24 + 0.18 * Math.sin(this.simTime * 7.5));
      } else {
        this.warningGlow.setAlpha(0);
      }
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 100) / 1000;
    this.stepSimulation(dt);
  }
}
