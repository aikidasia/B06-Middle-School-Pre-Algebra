import Phaser from 'phaser';
import type { ScaleMode, SpecimenKey } from '../types';

interface StarParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  color: number;
}

export class ObservatoryScene extends Phaser.Scene {
  private bgTelescope!: Phaser.GameObjects.Image;
  private bgMicroscope!: Phaser.GameObjects.Image;
  private vignetteGfx!: Phaser.GameObjects.Graphics;
  private particleGfx!: Phaser.GameObjects.Graphics;
  private ringGfx!: Phaser.GameObjects.Graphics;
  private burstGfx!: Phaser.GameObjects.Graphics;

  private specimenMain!: Phaser.GameObjects.Image;
  private specimenGhosts: Phaser.GameObjects.Image[] = [];

  private stars: StarParticle[] = [];
  private bursts: BurstParticle[] = [];

  // Visual state driven by controller
  private scaleMode: ScaleMode = 'telescope';
  private targetScopeAlpha = 0; // 0 = telescope, 1 = microscope
  private currentScopeAlpha = 0;

  private currentSpecimen: SpecimenKey = 'spec_exoplanet';
  private targetBlur = 0; // 0 = crisp, 1 = heavily blurred
  private currentBlur = 0;
  private focusMultiplier = 1;
  private isPlayingLayout = false;

  // Aperture geometry
  private apertureX = 360;
  private apertureY = 360;
  private targetApertureX = 360;
  private targetApertureY = 360;
  private apertureRadius = 175;

  // Animation timers
  private simTime = 0;
  private ringAngleA = 0;
  private ringAngleB = 0;
  private pulseRingRadius = 0;
  private pulseRingAlpha = 0;
  private pulseRingColor = 0x38e8ff;
  private specimenScalePop = 1;

  // Drag-to-rotate optical dial state
  private isDraggingDial = false;
  private dragStartAngle = 0;
  private dragAccum = 0;
  private onDialStepCallback: ((dir: 1 | -1) => void) | null = null;
  private onReadyCallback: (() => void) | null = null;
  private resizeHandler: (() => void) | null = null;

  constructor() {
    super({ key: 'ObservatoryScene' });
  }

  public setCallbacks(opts: {
    onDialStep: (dir: 1 | -1) => void;
    onReady: () => void;
  }): void {
    this.onDialStepCallback = opts.onDialStep;
    this.onReadyCallback = opts.onReady;
  }

  public preload(): void {
    this.load.image('bg_telescope', 'assets/backgrounds/bg_telescope.png');
    this.load.image('bg_microscope', 'assets/backgrounds/bg_microscope.png');
    this.load.image('spec_exoplanet', 'assets/sprites/spec_exoplanet.png');
    this.load.image('spec_pulsar', 'assets/sprites/spec_pulsar.png');
    this.load.image('spec_virus', 'assets/sprites/spec_virus.png');
    this.load.image('spec_dna', 'assets/sprites/spec_dna.png');
  }

  public create(): void {
    this.stars = [];
    this.bursts = [];
    this.specimenGhosts = [];
    this.simTime = 0;
    this.isDraggingDial = false;
    this.dragStartAngle = 0;
    this.dragAccum = 0;
    this.targetBlur = 0;
    this.currentBlur = 0;
    this.pulseRingAlpha = 0;
    this.specimenScalePop = 1;

    this.bgTelescope = this.add.image(0, 0, 'bg_telescope').setOrigin(0.5);
    this.bgMicroscope = this.add.image(0, 0, 'bg_microscope').setOrigin(0.5).setAlpha(0);

    this.vignetteGfx = this.add.graphics();
    this.particleGfx = this.add.graphics();

    // Ghost sprites for optical defocus / lens blur chromatic spread
    for (let i = 0; i < 4; i++) {
      const g = this.add.image(0, 0, this.currentSpecimen).setOrigin(0.5).setAlpha(0);
      this.specimenGhosts.push(g);
    }
    this.specimenMain = this.add.image(0, 0, this.currentSpecimen).setOrigin(0.5);

    this.ringGfx = this.add.graphics();
    this.burstGfx = this.add.graphics();

    this.initAmbientParticles();
    this.layout(true);

    // Drag-to-twist the logarithmic lens ring directly on canvas
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.apertureX, this.apertureY);
      if (this.isPlayingLayout && dist <= this.apertureRadius * 1.28) {
        this.isDraggingDial = true;
        this.dragStartAngle = Math.atan2(pointer.y - this.apertureY, pointer.x - this.apertureX);
        this.dragAccum = 0;
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingDial || !pointer.isDown) return;
      const angle = Math.atan2(pointer.y - this.apertureY, pointer.x - this.apertureX);
      let delta = angle - this.dragStartAngle;
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;
      this.dragStartAngle = angle;
      this.dragAccum += delta;
      this.ringAngleA += delta * 0.8;
      const stepRad = 0.42;
      if (this.dragAccum >= stepRad) {
        this.dragAccum -= stepRad;
        this.onDialStepCallback?.(1);
      } else if (this.dragAccum <= -stepRad) {
        this.dragAccum += stepRad;
        this.onDialStepCallback?.(-1);
      }
    });

    this.input.on('pointerup', () => {
      this.isDraggingDial = false;
    });

    this.resizeHandler = () => this.layout(false);
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = null;
      }
    });

    this.onReadyCallback?.();
  }

  private initAmbientParticles(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    this.stars = [];
    for (let i = 0; i < 42; i++) {
      this.stars.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 12,
        r: 1.2 + Math.random() * 2.4,
        alpha: 0.25 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public setVisualState(opts: {
    scaleMode: ScaleMode;
    specimen: SpecimenKey;
    blurAmount: number;
    multiplier: number;
    isPlaying: boolean;
  }): void {
    this.scaleMode = opts.scaleMode;
    this.targetScopeAlpha = opts.scaleMode === 'microscope' ? 1 : 0;
    this.targetBlur = Phaser.Math.Clamp(opts.blurAmount, 0, 1);
    this.focusMultiplier = Math.max(1, opts.multiplier);

    const layoutChanged = this.isPlayingLayout !== opts.isPlaying;
    this.isPlayingLayout = opts.isPlaying;
    if (layoutChanged) {
      this.layout(false);
    }

    if (this.currentSpecimen !== opts.specimen && this.specimenMain) {
      this.currentSpecimen = opts.specimen;
      this.specimenMain.setTexture(opts.specimen);
      for (const g of this.specimenGhosts) {
        g.setTexture(opts.specimen);
      }
      this.specimenScalePop = 0.72;
    }
  }

  public triggerFocusLockEffect(): void {
    this.pulseRingRadius = this.apertureRadius * 0.45;
    this.pulseRingAlpha = 1;
    this.pulseRingColor = this.scaleMode === 'telescope' ? 0x38e8ff : 0x22f3c4;
    this.specimenScalePop = 1.14;

    const count = 24 + this.focusMultiplier * 6;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
      const spd = 95 + Math.random() * 185;
      this.bursts.push({
        x: this.apertureX + Math.cos(ang) * this.apertureRadius * 0.5,
        y: this.apertureY + Math.sin(ang) * this.apertureRadius * 0.5,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4,
        r: 2 + Math.random() * 3.5,
        color: i % 3 === 0 ? 0xffc857 : this.pulseRingColor,
      });
    }
  }

  public triggerDialPulse(dir: 1 | -1): void {
    this.ringAngleA += dir * 0.24;
    this.ringAngleB -= dir * 0.16;
    this.pulseRingRadius = this.apertureRadius * 0.82;
    this.pulseRingAlpha = 0.45;
    this.pulseRingColor = this.targetBlur > 0.05 ? 0xffaa3b : 0x34f5b5;
  }

  public layout(immediate: boolean): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (!w || !h || !this.bgTelescope) return;

    // Cover background proportionally
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgTelescope.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
    this.bgMicroscope.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const isPortrait = h > w && w < 640;
    if (!this.isPlayingLayout) {
      this.targetApertureX = w * 0.5;
      this.targetApertureY = h * 0.5;
      this.apertureRadius = Math.min(w, h) * 0.32;
    } else if (isPortrait) {
      this.targetApertureX = w * 0.5;
      this.targetApertureY = h * 0.24;
      this.apertureRadius = Math.min(w * 0.28, h * 0.15);
    } else {
      // Reserve right half for console panel; center optical lens in left viewport
      const consoleW = Math.min(460, w * 0.48) + 28;
      const openW = Math.max(200, w - consoleW);
      this.targetApertureX = openW * 0.5;
      this.targetApertureY = h * 0.52;
      this.apertureRadius = Math.min(openW * 0.37, (h - 90) * 0.38, 205);
    }

    if (immediate) {
      this.apertureX = this.targetApertureX;
      this.apertureY = this.targetApertureY;
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSim(dt);
  }

  public stepSim(dt: number): void {
    if (!this.bgTelescope || !this.specimenMain) return;
    this.simTime += dt;

    // Smoothly interpolate aperture position, scope mode, blur, pop
    const lerp = Math.min(1, dt * 8);
    this.apertureX += (this.targetApertureX - this.apertureX) * lerp;
    this.apertureY += (this.targetApertureY - this.apertureY) * lerp;
    this.currentScopeAlpha += (this.targetScopeAlpha - this.currentScopeAlpha) * Math.min(1, dt * 6);
    this.currentBlur += (this.targetBlur - this.currentBlur) * Math.min(1, dt * 9);
    this.specimenScalePop += (1 - this.specimenScalePop) * Math.min(1, dt * 7);

    this.bgMicroscope.setAlpha(this.currentScopeAlpha);
    this.bgTelescope.setAlpha(1 - this.currentScopeAlpha * 0.85);

    // Rotate zoom rings (faster with higher Focus Multiplier)
    const speedBoost = 1 + (this.focusMultiplier - 1) * 0.45;
    this.ringAngleA += dt * 0.14 * speedBoost;
    this.ringAngleB -= dt * 0.22 * speedBoost;

    this.updateParticles(dt);
    this.renderSpecimen();
    this.renderOpticalRings();
    this.renderBursts(dt);
  }

  private updateParticles(dt: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.particleGfx.clear();

    const pColor = this.scaleMode === 'telescope' ? 0x8beeff : 0x62ffd4;
    for (const s of this.stars) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.y < -10) s.y = h + 10;
      if (s.x < -10) s.x = w + 10;
      if (s.x > w + 10) s.x = -10;
      const tw = 0.55 + 0.45 * Math.sin(this.simTime * 2.2 + s.phase);
      this.particleGfx.fillStyle(pColor, s.alpha * tw);
      this.particleGfx.fillCircle(s.x, s.y, s.r);
    }
  }

  private renderSpecimen(): void {
    const maxDim = Math.max(this.specimenMain.width, this.specimenMain.height, 1);
    const targetSize = this.apertureRadius * 1.18 * this.specimenScalePop;
    const baseScale = targetSize / maxDim;
    const bobY = Math.sin(this.simTime * 1.6) * 5;
    const swayRot = Math.sin(this.simTime * 0.9) * 0.05;

    const cx = this.apertureX;
    const cy = this.apertureY + bobY;

    const blur = this.currentBlur;
    // Main specimen softens when blurred
    this.specimenMain
      .setPosition(cx, cy)
      .setScale(baseScale * (1 + blur * 0.08))
      .setRotation(swayRot)
      .setAlpha(1 - blur * 0.48);

    // 4-directional chromatic defocus ghosts when unnormalized
    const spread = blur * 22;
    const ghostColors = [0x38e8ff, 0xffaa3b, 0x7b5cff, 0x38e8ff];
    const jitter = blur > 0.05 ? Math.sin(this.simTime * 11) * blur * 2.2 : 0;

    for (let i = 0; i < this.specimenGhosts.length; i++) {
      const g = this.specimenGhosts[i];
      if (blur < 0.02) {
        g.setAlpha(0);
        continue;
      }
      const ang = (Math.PI * 0.5) * i + this.simTime * 0.65;
      g.setPosition(cx + Math.cos(ang) * (spread + jitter), cy + Math.sin(ang) * (spread + jitter))
        .setScale(baseScale * (1 + blur * 0.14))
        .setRotation(swayRot)
        .setTint(ghostColors[i])
        .setAlpha(blur * 0.34);
    }
  }

  private renderOpticalRings(): void {
    const g = this.ringGfx;
    g.clear();
    this.vignetteGfx.clear();

    const cx = this.apertureX;
    const cy = this.apertureY;
    const R = this.apertureRadius;
    const blur = this.currentBlur;

    const primaryColor = this.scaleMode === 'telescope' ? 0x38e8ff : 0x22f3c4;
    const activeColor = blur > 0.08 ? 0xffaa3b : primaryColor;
    const energyGlow = 0.25 + (this.focusMultiplier - 1) * 0.16;

    // Soft dark aperture backing disc so specimen pops cleanly
    this.vignetteGfx.fillStyle(0x020814, 0.46);
    this.vignetteGfx.fillCircle(cx, cy, R * 1.05);

    // Outer halo ring (brightens with Focus Chain multiplier)
    g.lineStyle(2 + this.focusMultiplier * 0.7, activeColor, 0.18 + energyGlow * 0.45);
    g.strokeCircle(cx, cy, R * 1.12);

    // Main logarithmic decade ring
    g.lineStyle(2, activeColor, 0.72);
    g.strokeCircle(cx, cy, R);

    // 36 logarithmic tick marks rotating with ringAngleA
    const ticks = 36;
    for (let i = 0; i < ticks; i++) {
      const a = this.ringAngleA + (Math.PI * 2 * i) / ticks;
      const major = i % 3 === 0;
      const inner = major ? R * 0.91 : R * 0.955;
      const outer = major ? R * 1.04 : R * 1.01;
      g.lineStyle(major ? 2.2 : 1.1, major ? activeColor : 0x93b3cc, major ? 0.85 : 0.42);
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
      g.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
      g.strokePath();
    }

    // Counter-rotating vernier arcs (ringAngleB)
    const arcCount = Math.min(4, 2 + Math.floor(this.focusMultiplier / 2));
    for (let i = 0; i < arcCount; i++) {
      const start = this.ringAngleB + (Math.PI * 2 * i) / arcCount;
      const end = start + Math.PI * 0.32;
      g.lineStyle(3, i % 2 === 0 ? activeColor : 0xffc857, 0.65);
      g.beginPath();
      g.arc(cx, cy, R * 0.84, start, end, false);
      g.strokePath();
    }

    // Inner focus reticle crosshairs
    const crossIn = R * 0.68;
    const crossOut = R * 0.78;
    g.lineStyle(1.8, activeColor, 0.6);
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI * 0.5) * k;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * crossIn, cy + Math.sin(a) * crossIn);
      g.lineTo(cx + Math.cos(a) * crossOut, cy + Math.sin(a) * crossOut);
      g.strokePath();
    }

    // Frosted amber haze ring when blurred / unnormalized
    if (blur > 0.05) {
      const pulse = 0.5 + 0.5 * Math.sin(this.simTime * 5.5);
      g.fillStyle(0xffaa3b, blur * 0.08 * (0.7 + pulse * 0.3));
      g.fillCircle(cx, cy, R * 0.96);
      g.lineStyle(2.5, 0xffaa3b, blur * (0.45 + pulse * 0.35));
      g.strokeCircle(cx, cy, R * (0.94 + pulse * 0.03));
    }
  }

  private renderBursts(dt: number): void {
    const g = this.burstGfx;
    g.clear();

    if (this.pulseRingAlpha > 0.01) {
      this.pulseRingRadius += dt * 260;
      this.pulseRingAlpha = Math.max(0, this.pulseRingAlpha - dt * 1.8);
      g.lineStyle(3, this.pulseRingColor, this.pulseRingAlpha);
      g.strokeCircle(this.apertureX, this.apertureY, this.pulseRingRadius);
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const p = this.bursts[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.bursts.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      const a = 1 - p.life / p.maxLife;
      g.fillStyle(p.color, a);
      g.fillCircle(p.x, p.y, p.r * a);
    }
  }
}
