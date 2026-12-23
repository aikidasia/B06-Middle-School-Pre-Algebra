import Phaser from 'phaser';
import { RELAY_CITIES, TOTAL_LEGS } from '../data/legs';

interface TelemetryParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
}

export class DispatchScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private coordinator!: Phaser.GameObjects.Image;
  private drone!: Phaser.GameObjects.Image;
  private trackGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private nodeLabels: Phaser.GameObjects.Text[] = [];

  private ambientParticles: TelemetryParticle[] = [];
  private burstParticles: BurstParticle[] = [];

  private elapsed = 0;
  private currentLegProgress = 0; // 0..TOTAL_LEGS
  private targetLegProgress = 0;
  private flashColor = 0x22e3d0;
  private flashAlpha = 0;
  private droneSputter = 0;

  private trackY = 98;
  private trackLeft = 90;
  private trackRight = 1190;
  private readyCallback?: () => void;

  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'DispatchScene' });
  }

  setReadyCallback(cb: () => void): void {
    this.readyCallback = cb;
  }

  preload(): void {
    if (!this.textures.exists('bg_command')) {
      this.load.image('bg_command', 'assets/backgrounds/command_center.png');
    }
    if (!this.textures.exists('coordinator')) {
      this.load.image('coordinator', 'assets/sprites/coordinator.png');
    }
    if (!this.textures.exists('drone_map')) {
      this.load.image('drone_map', 'assets/sprites/delivery_drone.png');
    }
  }

  create(): void {
    this.elapsed = 0;
    this.flashAlpha = 0;
    this.droneSputter = 0;
    this.burstParticles = [];
    this.nodeLabels = [];

    const w = this.scale.width;
    const h = this.scale.height;

    this.bg = this.add.image(w / 2, h / 2, 'bg_command').setDepth(0);

    this.fxGfx = this.add.graphics().setDepth(2);

    this.coordinator = this.add
      .image(w / 2, h, 'coordinator')
      .setOrigin(0.5, 1)
      .setDepth(3)
      .setAlpha(0.92);

    this.trackGfx = this.add.graphics().setDepth(5);

    for (let i = 0; i <= TOTAL_LEGS; i++) {
      const shortName =
        i === 0
          ? 'START'
          : i === TOTAL_LEGS
            ? 'FINISH'
            : `LEG ${i}`;
      const lbl = this.add
        .text(0, 0, shortName, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '10px',
          color: '#8fb4c4',
        })
        .setOrigin(0.5, 0)
        .setDepth(6);
      this.nodeLabels.push(lbl);
    }

    this.drone = this.add
      .image(0, 0, 'drone_map')
      .setOrigin(0.5, 0.5)
      .setDepth(7);

    // Seed ambient telemetry particles
    this.ambientParticles = [];
    for (let i = 0; i < 34; i++) {
      this.ambientParticles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 18,
        vy: -8 - Math.random() * 18,
        size: 1.5 + Math.random() * 2.5,
        alpha: 0.15 + Math.random() * 0.35,
        color: Math.random() < 0.8 ? 0x22e3d0 : 0xffb838,
      });
    }

    this.layout(w, h);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
        this.onResizeBound = undefined;
      }
    });

    if (this.readyCallback) {
      this.readyCallback();
    }
  }

  private layout(w: number, h: number): void {
    if (!this.bg || !this.coordinator || !this.drone) return;

    // Cover-scale background
    const bgTex = this.textures.get('bg_command').getSourceImage() as HTMLImageElement;
    if (bgTex && bgTex.width && bgTex.height) {
      const scale = Math.max(w / bgTex.width, h / bgTex.height);
      this.bg.setPosition(w / 2, h / 2).setScale(scale);
    }

    // Compact height detection (e.g. 844x390 landscape phone)
    const compact = h <= 480;

    // Position top cross-country telemetry map strip directly inside #map-spacer
    this.trackY = compact ? 74 : 106;
    const marginX = Math.max(48, Math.min(130, w * 0.08));
    this.trackLeft = marginX;
    this.trackRight = w - marginX;

    // Position coordinator behind the bottom gap between the dual boards
    const coordHeight = compact ? h * 0.32 : Math.min(240, h * 0.34);
    const coordScale = coordHeight / 512;
    this.coordinator
      .setPosition(w / 2, h + 14)
      .setScale(coordScale)
      .setAlpha(compact ? 0.5 : 0.88);

    // Scale map drone cleanly
    const droneScale = compact ? 0.24 : 0.32;
    this.drone.setScale(droneScale);

    // Position node labels
    for (let i = 0; i <= TOTAL_LEGS; i++) {
      const t = i / TOTAL_LEGS;
      const nx = Phaser.Math.Linear(this.trackLeft, this.trackRight, t);
      const lbl = this.nodeLabels[i];
      if (lbl) {
        lbl.setPosition(nx, this.trackY + (compact ? 11 : 14));
        lbl.setVisible(!compact || i === 0 || i === TOTAL_LEGS || i === Math.round(this.targetLegProgress));
      }
    }
  }

  resetTrack(): void {
    this.currentLegProgress = 0;
    this.targetLegProgress = 0;
    this.flashAlpha = 0;
    this.droneSputter = 0;
    this.burstParticles = [];
  }

  advanceDrone(legIndexAfter: number, perfect: boolean): void {
    this.targetLegProgress = Phaser.Math.Clamp(legIndexAfter, 0, TOTAL_LEGS);
    this.flashColor = perfect ? 0xffb838 : 0x22e3d0;
    this.flashAlpha = perfect ? 0.32 : 0.2;

    const droneX = this.getTrackX(this.currentLegProgress);
    this.spawnBurst(droneX, this.trackY, perfect ? 0xffb838 : 0x22e3d0, perfect ? 28 : 18);
  }

  triggerDrain(legIndexAfter: number): void {
    this.targetLegProgress = Phaser.Math.Clamp(legIndexAfter, 0, TOTAL_LEGS);
    this.flashColor = 0xff5b6e;
    this.flashAlpha = 0.28;
    this.droneSputter = 0.55;

    const droneX = this.getTrackX(this.currentLegProgress);
    this.spawnBurst(droneX, this.trackY, 0xff5b6e, 20);
  }

  getDronePosition(): { x: number; y: number } {
    return {
      x: Math.round(this.drone?.x ?? 0),
      y: Math.round(this.drone?.y ?? 0),
    };
  }

  private getTrackX(progress: number): number {
    const t = Phaser.Math.Clamp(progress / TOTAL_LEGS, 0, 1);
    return Phaser.Math.Linear(this.trackLeft, this.trackRight, t);
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 140;
      this.burstParticles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.4,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  stepSimulation(dt: number): void {
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsed += clampedDt;

    const w = this.scale.width;
    const h = this.scale.height;

    // Smoothly interpolate drone along cross-country relay route
    const diff = this.targetLegProgress - this.currentLegProgress;
    if (Math.abs(diff) > 0.002) {
      this.currentLegProgress += diff * Math.min(1, clampedDt * 4.2);
      // Emit thruster trail while flying
      if (Math.random() < 0.75) {
        this.burstParticles.push({
          x: this.getTrackX(this.currentLegProgress) - 22,
          y: this.trackY + (Math.random() - 0.5) * 6,
          vx: -50 - Math.random() * 45,
          vy: (Math.random() - 0.5) * 18,
          life: 0,
          maxLife: 0.25 + Math.random() * 0.2,
          size: 2 + Math.random() * 2.5,
          color: 0x22e3d0,
        });
      }
    } else {
      this.currentLegProgress = this.targetLegProgress;
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.7);
    }
    if (this.droneSputter > 0) {
      this.droneSputter = Math.max(0, this.droneSputter - clampedDt);
    }

    // Subtle idle breathing on coordinator
    if (this.coordinator) {
      const bob = Math.sin(this.elapsed * 2.2) * 3;
      this.coordinator.y = h + 14 + bob;
    }

    // Update drone sprite position + hover bob
    if (this.drone) {
      const dx = this.getTrackX(this.currentLegProgress);
      const sputterY = this.droneSputter > 0 ? Math.sin(this.elapsed * 42) * 5 : 0;
      const hoverY = Math.sin(this.elapsed * 4.0) * 3.5;
      this.drone.setPosition(dx, this.trackY - 4 + hoverY + sputterY);
      this.drone.setRotation(
        this.droneSputter > 0
          ? Math.sin(this.elapsed * 30) * 0.14
          : Math.abs(diff) > 0.05
            ? 0.06
            : Math.sin(this.elapsed * 2.5) * 0.025
      );
    }

    // Update ambient telemetry particles
    for (const p of this.ambientParticles) {
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      if (p.y < -10) {
        p.y = h + 10;
        p.x = Math.random() * w;
      }
      if (p.x < -10) p.x = w + 10;
      if (p.x > w + 10) p.x = -10;
    }

    // Update burst particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const b = this.burstParticles[i];
      b.life += clampedDt;
      if (b.life >= b.maxLife) {
        this.burstParticles.splice(i, 1);
        continue;
      }
      b.x += b.vx * clampedDt;
      b.y += b.vy * clampedDt;
      b.vx *= 0.96;
      b.vy *= 0.96;
    }

    this.renderEffects(w, h);
    this.renderTrack();
  }

  private renderEffects(w: number, h: number): void {
    this.fxGfx.clear();

    // Subtle dark vignette for crisp board contrast
    this.fxGfx.fillStyle(0x040d17, 0.34);
    this.fxGfx.fillRect(0, 0, w, h);

    // Subtle moving horizontal telemetry scanline
    const scanY = ((this.elapsed * 55) % (h + 80)) - 40;
    this.fxGfx.fillStyle(0x22e3d0, 0.045);
    this.fxGfx.fillRect(0, scanY, w, 2);

    // Ambient floating data specks
    for (const p of this.ambientParticles) {
      this.fxGfx.fillStyle(p.color, p.alpha);
      this.fxGfx.fillCircle(p.x, p.y, p.size);
    }

    // Burst & thruster particles
    for (const b of this.burstParticles) {
      const t = 1 - b.life / b.maxLife;
      this.fxGfx.fillStyle(b.color, t * 0.85);
      this.fxGfx.fillCircle(b.x, b.y, b.size * t);
    }

    // Feedback flash tint
    if (this.flashAlpha > 0.005) {
      this.fxGfx.fillStyle(this.flashColor, this.flashAlpha);
      this.fxGfx.fillRect(0, 0, w, h);
    }
  }

  private renderTrack(): void {
    this.trackGfx.clear();

    const left = this.trackLeft;
    const right = this.trackRight;
    const y = this.trackY;
    const span = right - left;

    // Translucent track backing plate
    this.trackGfx.fillStyle(0x061321, 0.78);
    this.trackGfx.fillRoundedRect(left - 24, y - 20, span + 48, 46, 12);
    this.trackGfx.lineStyle(1, 0x22e3d0, 0.32);
    this.trackGfx.strokeRoundedRect(left - 24, y - 20, span + 48, 46, 12);

    // Base route line
    this.trackGfx.lineStyle(3, 0x1d4057, 0.9);
    this.trackGfx.beginPath();
    this.trackGfx.moveTo(left, y);
    this.trackGfx.lineTo(right, y);
    this.trackGfx.strokePath();

    // Glowing completed route line
    const droneX = this.getTrackX(this.currentLegProgress);
    this.trackGfx.lineStyle(4, 0x22e3d0, 0.95);
    this.trackGfx.beginPath();
    this.trackGfx.moveTo(left, y);
    this.trackGfx.lineTo(droneX, y);
    this.trackGfx.strokePath();

    // Checkpoint nodes
    const completedIdx = Math.floor(this.currentLegProgress + 0.05);
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5);

    for (let i = 0; i <= TOTAL_LEGS; i++) {
      const nx = this.getTrackX(i);
      const isDone = i <= completedIdx;
      const isNext = i === Math.min(TOTAL_LEGS, completedIdx + 1);

      if (isNext) {
        this.trackGfx.fillStyle(0xffb838, 0.25 + pulse * 0.25);
        this.trackGfx.fillCircle(nx, y, 10 + pulse * 3);
      }

      this.trackGfx.fillStyle(isDone ? 0x22e3d0 : isNext ? 0xffb838 : 0x10283c, 1);
      this.trackGfx.fillCircle(nx, y, isDone || isNext ? 5.5 : 4.5);
      this.trackGfx.lineStyle(1.5, isDone ? 0xeaf7fb : isNext ? 0xffd57a : 0x3b677e, 1);
      this.trackGfx.strokeCircle(nx, y, isDone || isNext ? 5.5 : 4.5);

      const lbl = this.nodeLabels[i];
      if (lbl) {
        lbl.setColor(isDone ? '#22e3d0' : isNext ? '#ffb838' : '#7ea2b3');
        if (i === Math.min(TOTAL_LEGS, completedIdx + 1) && i < RELAY_CITIES.length) {
          lbl.setText(RELAY_CITIES[i].split(' ')[0]);
        }
      }
    }
  }

  update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }
}
