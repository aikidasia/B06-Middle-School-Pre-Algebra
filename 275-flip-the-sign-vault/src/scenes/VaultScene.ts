import Phaser from 'phaser';
import { InequalityOp, InequalityPuzzle, SolveStage } from '../types';
import { opDirection } from '../math/inequalities';

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export class VaultScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private ambientGfx?: Phaser.GameObjects.Graphics;
  private railContainer?: Phaser.GameObjects.Container;
  private railGfx?: Phaser.GameObjects.Graphics;
  private railLabels: Phaser.GameObjects.Text[] = [];
  private laserGfx?: Phaser.GameObjects.Graphics;
  private vfxGfx?: Phaser.GameObjects.Graphics;
  private flipBannerText?: Phaser.GameObjects.Text;

  private dialSprite?: Phaser.GameObjects.Image;
  private sealSprite?: Phaser.GameObjects.Sprite;
  private artifactSprite?: Phaser.GameObjects.Sprite;
  private echoSprite?: Phaser.GameObjects.Image;

  private sparks: SparkParticle[] = [];
  private elapsed = 0;

  // Rail geometry (updated in layout())
  private railCenterX = 640;
  private railCenterY = 390;
  private railHalfWidth = 340;
  private readonly minTick = -10;
  private readonly maxTick = 10;

  // Visual state synced from controller
  private currentStage: SolveStage = 'step1';
  private isTitle = true;
  private isEchoMode = false;
  private dialValue = 0;
  private dialTargetValue = 0;
  private aimDir: 'left' | 'right' = 'right';
  private chosenClosed = true;
  private artifactFrame = 0;
  private sealUnlocked = false;
  private flipAnimProgress = 0; // >0 while flipping 180°
  private flipAnimActive = false;

  // Active laser shot visual
  private activeLaser: {
    active: boolean;
    hit: boolean;
    dir: 'left' | 'right';
    value: number;
    closed: boolean;
    timer: number;
    duration: number;
    ghostDir?: 'left' | 'right';
    ghostClosed?: boolean;
  } = {
    active: false,
    hit: false,
    dir: 'right',
    value: 0,
    closed: true,
    timer: 0,
    duration: 1.0,
  };

  private endpointFlashTimer = 0;
  private mirrorSweepProgress = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'VaultScene' });
  }

  preload(): void {
    this.load.image('vault_chamber', 'assets/backgrounds/vault_chamber.png');
    this.load.image('locksmith_dial', 'assets/sprites/locksmith_dial.png');
    this.load.image('cipher_echo_orb', 'assets/sprites/cipher_echo_orb.png');
    this.load.spritesheet('vault_artifacts', 'assets/sprites/vault_artifacts_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('vault_door_seal', 'assets/sprites/vault_door_seal_2x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  create(): void {
    this.sparks = [];
    this.railLabels = [];
    this.elapsed = 0;
    this.flipAnimActive = false;
    this.flipAnimProgress = 0;
    this.activeLaser.active = false;
    this.endpointFlashTimer = 0;

    this.bgImage = this.add.image(0, 0, 'vault_chamber').setOrigin(0.5, 0.5).setDepth(0);
    this.ambientGfx = this.add.graphics().setDepth(1);

    // Flank props: Vault Door Seal (left) and Artifact/Echo Pedestal (right)
    this.sealSprite = this.add.sprite(0, 0, 'vault_door_seal', 0).setDepth(3);
    this.artifactSprite = this.add
      .sprite(0, 0, 'vault_artifacts', 0)
      .setOrigin(0.5, 0.72)
      .setDepth(3);
    this.echoSprite = this.add.image(0, 0, 'cipher_echo_orb').setDepth(4).setVisible(false);

    // Chrome Number Line Container (flips 180° horizontally on negative multiply/divide!)
    this.railContainer = this.add.container(0, 0).setDepth(5);
    this.railGfx = this.add.graphics();
    this.railContainer.add(this.railGfx);

    for (let v = this.minTick; v <= this.maxTick; v += 2) {
      const lbl = this.add
        .text(0, 26, `${v}`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: '14px',
          color: v === 0 ? '#38e8ff' : '#c9ddeb',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0)
        .setShadow(0, 2, '#000000', 4);
      this.railContainer.add(lbl);
      this.railLabels.push(lbl);
    }

    // Laser & Endpoint Layer
    this.laserGfx = this.add.graphics().setDepth(7);

    // Locksmith Mirrored Laser Dial Sprite
    this.dialSprite = this.add.image(0, 0, 'locksmith_dial').setDepth(8);

    // Particles & Flash Layer
    this.vfxGfx = this.add.graphics().setDepth(10);

    // 180-degree mirror flip callout text
    this.flipBannerText = this.add
      .text(0, 0, '⇄ 180° POLARITY FLIP', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '20px',
        color: '#ffd166',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(12)
      .setAlpha(0)
      .setShadow(0, 2, '#000000', 6);

    this.layout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.game.events.emit('vault-scene-ready', this);
  }

  private layout(w: number, h: number): void {
    if (!this.bgImage || !this.railContainer || !this.dialSprite || !this.sealSprite || !this.artifactSprite || !this.echoSprite) {
      return;
    }

    const cx = w * 0.5;
    const isCompact = h < 460;
    this.railCenterX = cx;
    this.railCenterY = isCompact ? h * 0.62 : h * 0.61;
    this.railHalfWidth = Math.min(w * 0.31, isCompact ? 250 : 365);

    // Cover background
    const tex = this.textures.get('vault_chamber').getSourceImage() as HTMLImageElement;
    if (tex && tex.width > 0) {
      const scale = Math.max(w / tex.width, h / tex.height);
      this.bgImage.setPosition(cx, h * 0.5).setScale(scale);
    }

    this.railContainer.setPosition(this.railCenterX, this.railCenterY);
    this.redrawRailGraphics();

    // Flank sprites sized cleanly so they never overlap the rail
    const flankMargin = Math.max(58, (w - this.railHalfWidth * 2) * 0.25);
    const leftX = Math.max(56, this.railCenterX - this.railHalfWidth - flankMargin);
    const rightX = Math.min(w - 56, this.railCenterX + this.railHalfWidth + flankMargin);

    const sealTarget = isCompact ? 68 : Math.min(116, w * 0.1);
    this.sealSprite.setPosition(leftX, this.railCenterY).setScale(sealTarget / 256);

    const artTarget = isCompact ? 116 : Math.min(184, w * 0.145);
    this.artifactSprite.setPosition(rightX, this.railCenterY).setScale(artTarget / 512);
    this.echoSprite.setPosition(rightX, this.railCenterY).setScale((sealTarget * 0.92) / 256);

    const dialTarget = isCompact ? 54 : 74;
    this.dialSprite.setScale(dialTarget / 256);

    if (this.flipBannerText) {
      this.flipBannerText.setPosition(this.railCenterX, this.railCenterY - (isCompact ? 58 : 88));
    }
  }

  private valueToLocalX(val: number): number {
    const t = (val - this.minTick) / (this.maxTick - this.minTick);
    return -this.railHalfWidth + t * this.railHalfWidth * 2;
  }

  private valueToWorldX(val: number): number {
    return this.railCenterX + this.valueToLocalX(val);
  }

  private redrawRailGraphics(): void {
    if (!this.railGfx) return;
    const g = this.railGfx;
    g.clear();

    const hw = this.railHalfWidth;
    const barH = 14;

    // Outer optical housing plate behind rail
    g.fillStyle(0x070d14, 0.85);
    g.fillRoundedRect(-hw - 26, -24, (hw + 26) * 2, 74, 12);
    g.lineStyle(1.5, this.isEchoMode ? 0xffd166 : 0x5c89a3, 0.55);
    g.strokeRoundedRect(-hw - 26, -24, (hw + 26) * 2, 74, 12);

    // Metallic chrome rail body (layered bevel)
    g.fillStyle(0x475a6b, 1);
    g.fillRoundedRect(-hw - 12, -barH * 0.5, (hw + 12) * 2, barH, 6);
    g.fillStyle(0xc6dce9, 0.92);
    g.fillRoundedRect(-hw - 10, -barH * 0.5 + 1.5, (hw + 10) * 2, 4, 3);
    g.fillStyle(0x18232e, 0.9);
    g.fillRect(-hw - 6, -1.5, (hw + 6) * 2, 3);

    // End arrows on chrome rail
    const arrowColor = this.isEchoMode ? 0xffd166 : 0x9fd0e8;
    g.fillStyle(arrowColor, 0.95);
    // Left arrow
    g.fillTriangle(-hw - 20, 0, -hw - 10, -7, -hw - 10, 7);
    // Right arrow
    g.fillTriangle(hw + 20, 0, hw + 10, -7, hw + 10, 7);

    // Ticks from -10 to +10
    let labelIdx = 0;
    for (let v = this.minTick; v <= this.maxTick; v++) {
      const lx = this.valueToLocalX(v);
      const isMajor = v % 2 === 0;
      const isZero = v === 0;
      const tickH = isZero ? 16 : isMajor ? 12 : 7;
      g.lineStyle(isZero ? 2.5 : isMajor ? 2 : 1.2, isZero ? 0x38e8ff : 0xd8ebf7, isMajor ? 0.95 : 0.55);
      g.beginPath();
      g.moveTo(lx, -tickH);
      g.lineTo(lx, tickH);
      g.strokePath();

      if (isMajor && this.railLabels[labelIdx]) {
        this.railLabels[labelIdx].setPosition(lx, 18);
        labelIdx++;
      }
    }
  }

  public syncState(params: {
    isTitle: boolean;
    puzzle: InequalityPuzzle | null;
    stage: SolveStage;
    currentOp: InequalityOp;
    chosenClosed: boolean;
  }): void {
    this.isTitle = params.isTitle;
    this.currentStage = params.stage;
    this.chosenClosed = params.chosenClosed;
    this.aimDir = opDirection(params.currentOp);

    const prevEcho = this.isEchoMode;
    this.isEchoMode = Boolean(params.puzzle?.isEcho);
    if (prevEcho !== this.isEchoMode) {
      this.redrawRailGraphics();
    }

    if (params.puzzle) {
      this.artifactFrame = params.puzzle.artifactFrame;
      if (this.artifactSprite) {
        this.artifactSprite.setFrame(this.artifactFrame).setVisible(!this.isEchoMode);
      }
      if (this.echoSprite) {
        this.echoSprite.setVisible(this.isEchoMode);
      }
      if (params.stage === 'align' || params.stage === 'resolved') {
        this.dialTargetValue = params.puzzle.solution;
      } else {
        this.dialTargetValue = 0;
      }
    }

    if (params.stage === 'step1') {
      this.sealUnlocked = false;
      this.activeLaser.active = false;
      if (this.sealSprite) this.sealSprite.setFrame(0);
    }
  }

  public triggerPolarityFlip(): void {
    this.flipAnimActive = true;
    this.flipAnimProgress = 0;
    this.mirrorSweepProgress = 0.001;

    // Burst cyan & gold mirror shards along the chrome rail
    for (let i = 0; i < 28; i++) {
      const rx = this.railCenterX + (Math.random() - 0.5) * this.railHalfWidth * 1.9;
      const ry = this.railCenterY + (Math.random() - 0.5) * 26;
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 190;
      this.sparks.push({
        x: rx,
        y: ry,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 2.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? 0xffd166 : 0x38e8ff,
      });
    }

    if (this.flipBannerText) {
      this.flipBannerText.setAlpha(1).setScale(0.85);
      this.tweens.killTweensOf(this.flipBannerText);
      this.tweens.add({
        targets: this.flipBannerText,
        scale: 1.08,
        duration: 240,
        ease: 'Back.easeOut',
        onComplete: () => {
          this.tweens.add({
            targets: this.flipBannerText,
            alpha: 0,
            duration: 950,
            delay: 450,
          });
        },
      });
    }
  }

  public triggerStepPulse(positive = true): void {
    const color = positive ? 0x38e8ff : 0xff365e;
    const x = this.valueToWorldX(this.dialValue);
    const y = this.railCenterY;
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      const sp = 55 + Math.random() * 90;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.2,
        size: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  public triggerLaserShot(params: {
    hit: boolean;
    dir: 'left' | 'right';
    value: number;
    closed: boolean;
    ghostDir?: 'left' | 'right';
    ghostClosed?: boolean;
  }): void {
    this.activeLaser = {
      active: true,
      hit: params.hit,
      dir: params.dir,
      value: params.value,
      closed: params.closed,
      timer: 0,
      duration: params.hit ? 1.25 : 0.95,
      ghostDir: params.ghostDir,
      ghostClosed: params.ghostClosed,
    };

    const originX = this.valueToWorldX(params.value);
    const originY = this.railCenterY;

    if (params.hit) {
      this.endpointFlashTimer = 0.75;
      this.sealUnlocked = true;
      if (this.sealSprite) this.sealSprite.setFrame(1);

      // Emerald burst along endpoint & target zone
      for (let i = 0; i < 36; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 75 + Math.random() * 220;
        this.sparks.push({
          x: originX + (params.dir === 'right' ? 1 : -1) * Math.random() * 140,
          y: originY + (Math.random() - 0.5) * 18,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.45,
          size: 2.5 + Math.random() * 4,
          color: i % 3 === 0 ? 0xffffff : 0x10ff9c,
        });
      }
    } else {
      // Crimson deflection sparks + subtle camera shake
      this.cameras.main.shake(180, 0.005);
      const deflectX = originX + (params.dir === 'right' ? 62 : -62);
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 80 + Math.random() * 180;
        this.sparks.push({
          x: deflectX,
          y: originY,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          size: 2.5 + Math.random() * 3,
          color: i % 3 === 0 ? 0xffa6b8 : 0xff365e,
        });
      }
    }
  }

  public getDialWorldPos(): { x: number; y: number; aimDir: 'left' | 'right' } {
    return {
      x: Math.round(this.dialSprite?.x ?? this.railCenterX),
      y: Math.round(this.dialSprite?.y ?? this.railCenterY),
      aimDir: this.aimDir,
    };
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    // Smoothly glide dial to target value on chrome rail
    const targetVal = this.isTitle ? Math.sin(this.elapsed * 0.85) * 4.5 : this.dialTargetValue;
    this.dialValue += (targetVal - this.dialValue) * Math.min(1, dt * 10);

    // 180-degree horizontal mirror flip animation on railContainer
    if (this.flipAnimActive && this.railContainer) {
      this.flipAnimProgress += dt / 0.56;
      if (this.flipAnimProgress >= 1) {
        this.flipAnimActive = false;
        this.flipAnimProgress = 0;
        this.railContainer.setScale(1, 1);
      } else {
        // cos(pi * p) goes 1 -> 0 -> -1, giving a true 180-degree optical mirror flip!
        const c = Math.cos(this.flipAnimProgress * Math.PI);
        const sx = Math.abs(c) < 0.04 ? 0.04 : Math.abs(c);
        this.railContainer.setScale(sx, 1 + (1 - sx) * 0.08);
      }
    }

    if (this.mirrorSweepProgress > 0) {
      this.mirrorSweepProgress += dt * 1.9;
      if (this.mirrorSweepProgress >= 1) this.mirrorSweepProgress = 0;
    }

    // Animate Locksmith Dial Sprite position & emitter nozzle rotation
    if (this.dialSprite) {
      const dialX = this.valueToWorldX(this.dialValue);
      const isCompact = this.scale.height < 460;
      const dialY = this.railCenterY - (isCompact ? 34 : 46);
      this.dialSprite.setPosition(dialX, dialY);

      const targetAngle = this.isTitle
        ? Math.cos(this.elapsed * 0.85) >= 0
          ? 0
          : 180
        : this.aimDir === 'right'
        ? 0
        : 180;

      // Shortest angular interpolation
      let diff = targetAngle - this.dialSprite.angle;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      this.dialSprite.angle += diff * Math.min(1, dt * 14);
    }

    // Gentle hover on Artifact & Echo prism
    if (this.artifactSprite && this.artifactSprite.visible) {
      const baseY = this.railCenterY;
      this.artifactSprite.y = baseY + Math.sin(this.elapsed * 2.2) * 5;
    }
    if (this.echoSprite && this.echoSprite.visible) {
      this.echoSprite.y = this.railCenterY + Math.sin(this.elapsed * 3.1) * 6;
      this.echoSprite.angle = Math.sin(this.elapsed * 1.6) * 8;
    }

    this.drawAmbientEffects();
    this.drawLasersAndEndpoint(dt);
    this.drawSparksAndFlash(dt);
  }

  private drawAmbientEffects(): void {
    if (!this.ambientGfx) return;
    const g = this.ambientGfx;
    g.clear();

    // Subtle containment halo behind right artifact/echo pedestal
    if (this.artifactSprite) {
      const ax = this.artifactSprite.x;
      const ay = this.railCenterY;
      const pulse = 0.25 + 0.12 * Math.sin(this.elapsed * 2.4);
      const haloColor = this.isEchoMode ? 0xffd166 : this.sealUnlocked ? 0x10ff9c : 0x38e8ff;
      g.lineStyle(2, haloColor, pulse + 0.25);
      g.strokeCircle(ax, ay, 54 + Math.sin(this.elapsed * 2) * 3);
      g.fillStyle(haloColor, pulse * 0.25);
      g.fillCircle(ax, ay, 46);
    }

    // Subtle status halo behind left vault door seal
    if (this.sealSprite) {
      const sx = this.sealSprite.x;
      const sy = this.railCenterY;
      const sealColor = this.sealUnlocked ? 0x10ff9c : 0xff365e;
      g.lineStyle(2, sealColor, 0.35 + 0.15 * Math.sin(this.elapsed * 3));
      g.strokeCircle(sx, sy, 50);
    }
  }

  private drawLasersAndEndpoint(dt: number): void {
    if (!this.laserGfx) return;
    const g = this.laserGfx;
    g.clear();

    const ry = this.railCenterY;
    const leftEnd = this.railCenterX - this.railHalfWidth - 18;
    const rightEnd = this.railCenterX + this.railHalfWidth + 18;

    // Mirror sheen sweep across the rail during polarity flip
    if (this.mirrorSweepProgress > 0) {
      const sx = leftEnd + (rightEnd - leftEnd) * this.mirrorSweepProgress;
      const alpha = Math.sin(this.mirrorSweepProgress * Math.PI) * 0.75;
      g.fillStyle(0x38e8ff, alpha * 0.45);
      g.fillRect(sx - 28, ry - 26, 56, 52);
      g.fillStyle(0xffffff, alpha * 0.8);
      g.fillRect(sx - 4, ry - 26, 8, 52);
    }

    if (this.isTitle) {
      // Decorative calibration laser sweep on title screen
      const originX = this.valueToWorldX(this.dialValue);
      const dirRight = Math.cos(this.elapsed * 0.85) >= 0;
      const targetX = dirRight ? rightEnd : leftEnd;
      g.lineStyle(8, 0x10ff9c, 0.18);
      g.lineBetween(originX, ry, targetX, ry);
      g.lineStyle(2.5, 0x10ff9c, 0.7);
      g.lineBetween(originX, ry, targetX, ry);
      g.fillStyle(0x10ff9c, 0.95);
      g.fillCircle(originX, ry, 7);
      return;
    }

    const originX = this.valueToWorldX(this.dialValue);

    // Live aiming guide in Step 3 (align stage) when not actively firing
    if (this.currentStage === 'align' && !this.activeLaser.active) {
      const targetX = this.aimDir === 'right' ? rightEnd : leftEnd;
      const guideColor = this.isEchoMode ? 0xffd166 : 0x38e8ff;

      // Dashed aiming ray
      g.lineStyle(3, guideColor, 0.32);
      const step = 18;
      const dirSign = this.aimDir === 'right' ? 1 : -1;
      for (let x = originX + dirSign * 14; dirSign > 0 ? x < targetX : x > targetX; x += dirSign * step) {
        const nextX = dirSign > 0 ? Math.min(targetX, x + 9) : Math.max(targetX, x - 9);
        g.lineBetween(x, ry, nextX, ry);
      }

      // Direction arrowhead at end of rail
      g.fillStyle(guideColor, 0.85);
      if (this.aimDir === 'right') {
        g.fillTriangle(rightEnd + 4, ry, rightEnd - 10, ry - 8, rightEnd - 10, ry + 8);
      } else {
        g.fillTriangle(leftEnd - 4, ry, leftEnd + 10, ry - 8, leftEnd + 10, ry + 8);
      }

      // Crisp Open or Closed Endpoint marker at x = k
      this.drawEndpointMarker(g, originX, ry, this.chosenClosed, guideColor);
    }

    // Active Laser Shot (Emerald Lock or Crimson Deflection)
    if (this.activeLaser.active) {
      this.activeLaser.timer += dt;
      const p = Math.min(1, this.activeLaser.timer / this.activeLaser.duration);
      const fade = p < 0.75 ? 1 : 1 - (p - 0.75) / 0.25;

      const ox = this.valueToWorldX(this.activeLaser.value);
      const tx = this.activeLaser.dir === 'right' ? rightEnd : leftEnd;

      if (this.activeLaser.hit) {
        // Brilliant Emerald Laser Lock Beam!
        g.lineStyle(18, 0x10ff9c, 0.22 * fade);
        g.lineBetween(ox, ry, tx, ry);
        g.lineStyle(9, 0x10ff9c, 0.55 * fade);
        g.lineBetween(ox, ry, tx, ry);
        g.lineStyle(3.5, 0xffffff, 0.95 * fade);
        g.lineBetween(ox, ry, tx, ry);

        // Emerald arrow lock tip
        g.fillStyle(0x10ff9c, fade);
        if (this.activeLaser.dir === 'right') {
          g.fillTriangle(rightEnd + 6, ry, rightEnd - 12, ry - 10, rightEnd - 12, ry + 10);
        } else {
          g.fillTriangle(leftEnd - 6, ry, leftEnd + 12, ry - 10, leftEnd + 12, ry + 10);
        }

        this.drawEndpointMarker(g, ox, ry, this.activeLaser.closed, 0x10ff9c);
      } else {
        // Crimson Laser Miss + Mirror Deflection!
        const deflectX = ox + (this.activeLaser.dir === 'right' ? 68 : -68);
        g.lineStyle(14, 0xff365e, 0.26 * fade);
        g.lineBetween(ox, ry, deflectX, ry);
        g.lineStyle(5, 0xff365e, 0.85 * fade);
        g.lineBetween(ox, ry, deflectX, ry);
        g.lineStyle(2, 0xffffff, 0.9 * fade);
        g.lineBetween(ox, ry, deflectX, ry);

        // Deflected ricochet rays
        g.lineStyle(3, 0xff365e, 0.7 * fade);
        g.lineBetween(deflectX, ry, deflectX - (this.activeLaser.dir === 'right' ? 28 : -28), ry - 42);
        g.lineBetween(deflectX, ry, deflectX - (this.activeLaser.dir === 'right' ? 24 : -24), ry + 38);

        // Ghost hint of true target zone so player immediately understands the polarity!
        if (this.activeLaser.ghostDir) {
          const gx = this.activeLaser.ghostDir === 'right' ? rightEnd : leftEnd;
          g.lineStyle(6, 0x10ff9c, 0.22 * fade);
          g.lineBetween(ox, ry, gx, ry);
        }

        this.drawEndpointMarker(g, ox, ry, this.activeLaser.closed, 0xff365e);
      }

      if (this.activeLaser.timer >= this.activeLaser.duration) {
        this.activeLaser.active = false;
      }
    }
  }

  private drawEndpointMarker(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    closed: boolean,
    color: number,
  ): void {
    // Outer optical glow ring
    g.lineStyle(4, color, 0.35);
    g.strokeCircle(x, y, 14);

    if (closed) {
      g.fillStyle(color, 1);
      g.fillCircle(x, y, 9.5);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(x, y, 4);
    } else {
      g.fillStyle(0x070c12, 1);
      g.fillCircle(x, y, 9.5);
      g.lineStyle(3.2, color, 1);
      g.strokeCircle(x, y, 9.5);
    }
  }

  private drawSparksAndFlash(dt: number): void {
    if (!this.vfxGfx) return;
    const g = this.vfxGfx;
    g.clear();

    // Emerald endpoint seal flash
    if (this.endpointFlashTimer > 0) {
      this.endpointFlashTimer = Math.max(0, this.endpointFlashTimer - dt);
      const t = this.endpointFlashTimer / 0.75;
      const ex = this.valueToWorldX(this.dialValue);
      const ey = this.railCenterY;
      const r = 14 + (1 - t) * 58;
      g.lineStyle(4 * t, 0x10ff9c, t * 0.9);
      g.strokeCircle(ex, ey, r);
      g.fillStyle(0x10ff9c, t * 0.35);
      g.fillCircle(ex, ey, 22 * t);
    }

    // Update & render sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.95;
      s.vy *= 0.95;
      const alpha = 1 - s.life / s.maxLife;
      g.fillStyle(s.color, alpha);
      g.fillCircle(s.x, s.y, s.size * alpha);
    }
  }
}
