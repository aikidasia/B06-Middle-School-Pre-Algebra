import Phaser from 'phaser';
import { gameEvents } from '../events';

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface LightningBolt {
  points: { x: number; y: number }[];
  life: number;
  maxLife: number;
  color: number;
}

export class VaultScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private gearLeft!: Phaser.GameObjects.Image;
  private gearRight!: Phaser.GameObjects.Image;
  private gearTopLeft!: Phaser.GameObjects.Image;
  private gearTopRight!: Phaser.GameObjects.Image;
  private vaultLock!: Phaser.GameObjects.Image;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private vignetteGraphics!: Phaser.GameObjects.Graphics;

  private dustMotes: DustMote[] = [];
  private sparks: SparkParticle[] = [];
  private bolts: LightningBolt[] = [];

  private gearBoost = 0;
  private gearBoostDir = 1;
  private lockTargetAngle = 0;
  private lockFlashAlpha = 0;
  private surgeFlashAlpha = 0;
  private elapsed = 0;

  private onGearSpinBound!: (dir: number) => void;
  private onErrorBound!: () => void;
  private onAnnihilateBound!: (v: 'x' | 'y') => void;
  private onTumblerLockBound!: () => void;
  private onVaultUnlockBound!: () => void;
  private onSurgeWarningBound!: (row: 'A' | 'B') => void;
  private onSurgeStrikeBound!: (row: 'A' | 'B') => void;
  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'VaultScene' });
  }

  preload(): void {
    this.load.image('vault_bg', 'assets/backgrounds/vault_bg.png');
    this.load.image('brass_gear', 'assets/sprites/brass_gear.png');
    this.load.image('vault_lock', 'assets/sprites/vault_lock.png');
  }

  create(): void {
    this.dustMotes = [];
    this.sparks = [];
    this.bolts = [];
    this.gearBoost = 0;
    this.lockTargetAngle = 0;
    this.lockFlashAlpha = 0;
    this.surgeFlashAlpha = 0;
    this.elapsed = 0;

    // 1. Background image
    this.bg = this.add.image(0, 0, 'vault_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Flanking Art-Deco brass gears (behind the console)
    this.gearLeft = this.add.image(0, 0, 'brass_gear').setAlpha(0.52).setDepth(2);
    this.gearRight = this.add.image(0, 0, 'brass_gear').setAlpha(0.52).setDepth(2);
    this.gearTopLeft = this.add.image(0, 0, 'brass_gear').setAlpha(0.32).setDepth(1);
    this.gearTopRight = this.add.image(0, 0, 'brass_gear').setAlpha(0.32).setDepth(1);

    // 3. Central vault lock medallion
    this.vaultLock = this.add.image(0, 0, 'vault_lock').setAlpha(0.36).setDepth(3);

    // 4. Subtle dark vignette so the brass cipher panel pops
    this.vignetteGraphics = this.add.graphics().setDepth(4);

    // 5. Floating warm amber dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (let i = 0; i < 28; i++) {
      const r = Phaser.Math.FloatBetween(1.2, 3.0);
      const color = i % 4 === 0 ? 0x5be7ff : 0xf4c76b;
      const mote = this.add
        .circle(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), r, color, 0.35)
        .setDepth(5);
      this.dustMotes.push({
        sprite: mote,
        vx: Phaser.Math.FloatBetween(-9, 9),
        vy: Phaser.Math.FloatBetween(-14, -4),
        baseAlpha: Phaser.Math.FloatBetween(0.15, 0.48),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // 6. Top VFX graphics layer (sparks, lightning arcs, shockwaves)
    this.fxGraphics = this.add.graphics().setDepth(20);

    // Initial responsive layout
    this.layoutScene(this.scale.width, this.scale.height);

    // Bind events
    this.onGearSpinBound = (dir: number) => {
      this.gearBoost = Math.min(this.gearBoost + 2.4, 5.0);
      this.gearBoostDir = dir || 1;
    };
    this.onErrorBound = () => this.spawnErrorSparks();
    this.onAnnihilateBound = () => this.spawnAnnihilationBurst();
    this.onTumblerLockBound = () => {
      this.lockTargetAngle += 90;
      this.gearBoost = 3.2;
      this.spawnRingSparks(this.scale.width * 0.5, this.scale.height * 0.5, 0xf6c967, 28);
    };
    this.onVaultUnlockBound = () => {
      this.lockTargetAngle += 270;
      this.lockFlashAlpha = 0.7;
      this.gearBoost = 6.0;
      this.spawnVaultUnlockFireworks();
    };
    this.onSurgeWarningBound = (row: 'A' | 'B') => {
      this.surgeFlashAlpha = 0.28;
      this.spawnLightningRow(row, 0x38e8ff, 2);
    };
    this.onSurgeStrikeBound = (row: 'A' | 'B') => {
      this.surgeFlashAlpha = 0.65;
      this.cameras.main.shake(260, 0.008);
      this.spawnLightningRow(row, 0x7df9ff, 5);
      this.spawnRingSparks(
        this.scale.width * 0.5,
        this.scale.height * (row === 'A' ? 0.36 : 0.56),
        0x5be7ff,
        36
      );
    };
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };

    gameEvents.on('vfx:gearSpin', this.onGearSpinBound);
    gameEvents.on('vfx:error', this.onErrorBound);
    gameEvents.on('vfx:annihilate', this.onAnnihilateBound);
    gameEvents.on('vfx:tumblerLock', this.onTumblerLockBound);
    gameEvents.on('vfx:vaultUnlock', this.onVaultUnlockBound);
    gameEvents.on('vfx:surgeWarning', this.onSurgeWarningBound);
    gameEvents.on('vfx:surgeStrike', this.onSurgeStrikeBound);
    this.scale.on('resize', this.onResizeBound);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      gameEvents.off('vfx:gearSpin', this.onGearSpinBound);
      gameEvents.off('vfx:error', this.onErrorBound);
      gameEvents.off('vfx:annihilate', this.onAnnihilateBound);
      gameEvents.off('vfx:tumblerLock', this.onTumblerLockBound);
      gameEvents.off('vfx:vaultUnlock', this.onVaultUnlockBound);
      gameEvents.off('vfx:surgeWarning', this.onSurgeWarningBound);
      gameEvents.off('vfx:surgeStrike', this.onSurgeStrikeBound);
      this.scale.off('resize', this.onResizeBound);
    });
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bg) return;

    // Cover-scale background
    const scaleX = w / this.bg.width;
    const scaleY = h / this.bg.height;
    const coverScale = Math.max(scaleX, scaleY);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(coverScale);

    const minDim = Math.min(w, h);
    const gearScale = Phaser.Math.Clamp((minDim * 0.36) / 256, 0.45, 1.35);
    this.gearLeft.setPosition(w * 0.08, h * 0.62).setScale(gearScale);
    this.gearRight.setPosition(w * 0.92, h * 0.62).setScale(gearScale);
    this.gearTopLeft.setPosition(w * 0.14, h * 0.22).setScale(gearScale * 0.65);
    this.gearTopRight.setPosition(w * 0.86, h * 0.22).setScale(gearScale * 0.65);

    const lockScale = Phaser.Math.Clamp((minDim * 0.82) / 512, 0.5, 1.55);
    this.vaultLock.setPosition(w * 0.5, h * 0.52).setScale(lockScale);

    this.vignetteGraphics.clear();
    this.vignetteGraphics.fillStyle(0x051014, 0.42);
    this.vignetteGraphics.fillRect(0, 0, w, h);
  }

  private spawnErrorSparks(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.cameras.main.shake(220, 0.007);
    const cx = w * 0.5;
    const cy = h * 0.48;
    for (let i = 0; i < 42; i++) {
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const speed = Phaser.Math.FloatBetween(110, 420);
      this.sparks.push({
        x: cx + Phaser.Math.FloatBetween(-w * 0.22, w * 0.22),
        y: cy + Phaser.Math.FloatBetween(-h * 0.12, h * 0.12),
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0,
        maxLife: Phaser.Math.FloatBetween(0.28, 0.62),
        color: i % 3 === 0 ? 0xff4b3e : 0xffb347,
        size: Phaser.Math.FloatBetween(2.0, 4.5),
      });
    }
    this.spawnLightningRow('A', 0xff6b3d, 2);
  }

  private spawnAnnihilationBurst(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const cx = w * 0.5;
    const cy = h * 0.46;
    this.cameras.main.shake(150, 0.004);
    this.gearBoost = 4.5;
    this.lockTargetAngle += 45;
    this.spawnRingSparks(cx, cy, 0x4ef4ff, 44);
    this.spawnRingSparks(cx, cy, 0xf8d477, 28);
  }

  private spawnVaultUnlockFireworks(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.spawnRingSparks(w * 0.5, h * 0.5, 0xf9d878, 70);
    this.spawnRingSparks(w * 0.35, h * 0.42, 0x5be7ff, 30);
    this.spawnRingSparks(w * 0.65, h * 0.42, 0x5be7ff, 30);
  }

  private spawnRingSparks(cx: number, cy: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.15, 0.15);
      const speed = Phaser.Math.FloatBetween(120, 460);
      this.sparks.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: Phaser.Math.FloatBetween(0.35, 0.85),
        color,
        size: Phaser.Math.FloatBetween(2.2, 5.2),
      });
    }
  }

  private spawnLightningRow(row: 'A' | 'B', color: number, count: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const yBase = h * (row === 'A' ? 0.37 : 0.55);
    const xStart = w * 0.16;
    const xEnd = w * 0.84;

    for (let b = 0; b < count; b++) {
      const pts: { x: number; y: number }[] = [];
      const segments = 12;
      for (let s = 0; s <= segments; s++) {
        const t = s / segments;
        const x = Phaser.Math.Linear(xStart, xEnd, t);
        const jitter = s === 0 || s === segments ? 0 : Phaser.Math.FloatBetween(-26, 26);
        pts.push({ x, y: yBase + jitter });
      }
      this.bolts.push({
        points: pts,
        life: 0,
        maxLife: Phaser.Math.FloatBetween(0.24, 0.46),
        color,
      });
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.elapsed += dt;

    // Spin gears
    const baseSpeed = 0.22;
    const spin = (baseSpeed + this.gearBoost) * dt;
    this.gearLeft.rotation += spin * this.gearBoostDir;
    this.gearRight.rotation -= spin * this.gearBoostDir;
    this.gearTopLeft.rotation -= spin * 0.75 * this.gearBoostDir;
    this.gearTopRight.rotation += spin * 0.75 * this.gearBoostDir;
    this.gearBoost = Math.max(0, this.gearBoost - dt * 3.8);

    // Smoothly rotate vault lock toward target angle + subtle idle breathing
    const targetRad = Phaser.Math.DegToRad(this.lockTargetAngle);
    this.vaultLock.rotation = Phaser.Math.Linear(this.vaultLock.rotation, targetRad, Math.min(1, dt * 4.5));

    // Update dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.dustMotes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      if (m.sprite.y < -10) {
        m.sprite.y = h + 10;
        m.sprite.x = Phaser.Math.Between(0, w);
      }
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
      m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 2.1 + m.phase));
    }

    // Draw VFX
    this.fxGraphics.clear();

    // Flash overlays
    if (this.surgeFlashAlpha > 0.005) {
      this.fxGraphics.fillStyle(0x38e8ff, this.surgeFlashAlpha * 0.22);
      this.fxGraphics.fillRect(0, 0, w, h);
      this.surgeFlashAlpha = Math.max(0, this.surgeFlashAlpha - dt * 1.8);
    }
    if (this.lockFlashAlpha > 0.005) {
      this.fxGraphics.fillStyle(0xf8d477, this.lockFlashAlpha * 0.25);
      this.fxGraphics.fillRect(0, 0, w, h);
      this.lockFlashAlpha = Math.max(0, this.lockFlashAlpha - dt * 1.2);
    }

    // Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 320 * dt; // subtle gravity
      s.vx *= 0.97;
      const alpha = 1 - s.life / s.maxLife;
      this.fxGraphics.fillStyle(s.color, alpha);
      this.fxGraphics.fillCircle(s.x, s.y, s.size * alpha + 0.8);
      // Spark trail line
      this.fxGraphics.lineStyle(Math.max(1, s.size * 0.55), s.color, alpha * 0.65);
      this.fxGraphics.beginPath();
      this.fxGraphics.moveTo(s.x, s.y);
      this.fxGraphics.lineTo(s.x - s.vx * 0.032, s.y - s.vy * 0.032);
      this.fxGraphics.strokePath();
    }

    // Lightning bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.bolts.splice(i, 1);
        continue;
      }
      const alpha = 1 - b.life / b.maxLife;
      this.fxGraphics.lineStyle(5, b.color, alpha * 0.35);
      this.fxGraphics.beginPath();
      this.fxGraphics.moveTo(b.points[0].x, b.points[0].y);
      for (let p = 1; p < b.points.length; p++) {
        this.fxGraphics.lineTo(b.points[p].x, b.points[p].y);
      }
      this.fxGraphics.strokePath();

      this.fxGraphics.lineStyle(2, 0xffffff, alpha * 0.9);
      this.fxGraphics.beginPath();
      this.fxGraphics.moveTo(b.points[0].x, b.points[0].y);
      for (let p = 1; p < b.points.length; p++) {
        this.fxGraphics.lineTo(b.points[p].x, b.points[p].y);
      }
      this.fxGraphics.strokePath();
    }
  }
}
