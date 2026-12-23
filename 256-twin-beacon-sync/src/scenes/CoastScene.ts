import Phaser from 'phaser';
import type { AttemptResult, ShiftPuzzle } from '../types';

interface WaterSparkle {
  xFrac: number;
  yFrac: number;
  phase: number;
  speed: number;
  size: number;
}

interface FloatingBanner {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export class CoastScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private westTower!: Phaser.GameObjects.Image;
  private eastTower!: Phaser.GameObjects.Image;
  private cargoShip!: Phaser.GameObjects.Image;

  private waterFxGfx!: Phaser.GameObjects.Graphics;
  private beamGfx!: Phaser.GameObjects.Graphics;
  private worldHudGfx!: Phaser.GameObjects.Graphics;
  private harmonyGfx!: Phaser.GameObjects.Graphics;

  private westLabel!: Phaser.GameObjects.Text;
  private eastLabel!: Phaser.GameObjects.Text;
  private crateSprites: Phaser.GameObjects.Image[] = [];
  private floatingBanners: FloatingBanner[] = [];

  private sparkles: WaterSparkle[] = [];

  // Background cover transform state
  private bgX = 0;
  private bgY = 0;
  private bgW = 1280;
  private bgH = 720;

  // World anchor positions in screen pixels
  private westPos = { x: 220, y: 140 };
  private eastPos = { x: 1060, y: 140 };
  private channelCenter = { x: 640, y: 230 };

  // Simulation state (single source of truth lives in TwinBeaconGame)
  private elapsed = 0;
  private puzzle: ShiftPuzzle | null = null;
  private dialValue = 1;
  private isTitle = true;
  private getPausedFn: () => boolean = () => false;

  // Beam & feedback animation state
  private westAngle = 0.65;
  private eastAngle = Math.PI - 0.65;
  private fx = {
    harmonyTimer: 0,
    mismatchTimer: 0,
    mismatchWestActive: false,
    mismatchEastActive: false,
    crateSuccessTimer: 0,
  };
  private shipProgress = 0;
  private lastPulseSecond = -1;

  private onReadyCallback: (() => void) | null = null;
  private onBeaconPulseCallback: ((isEast: boolean) => void) | null = null;

  constructor() {
    super({ key: 'CoastScene' });
  }

  public setCallbacks(
    onReady: () => void,
    onBeaconPulse?: (isEast: boolean) => void,
    getPaused?: () => boolean,
  ): void {
    this.onReadyCallback = onReady;
    this.onBeaconPulseCallback = onBeaconPulse ?? null;
    if (getPaused) this.getPausedFn = getPaused;
  }

  public preload(): void {
    this.load.image('twilight_coast', 'assets/backgrounds/twilight_coast.png');
    this.load.image('lighthouse_west', 'assets/sprites/lighthouse_west.png');
    this.load.image('lighthouse_east', 'assets/sprites/lighthouse_east.png');
    this.load.image('supply_crate', 'assets/sprites/supply_crate.png');
    this.load.image('cargo_ship', 'assets/sprites/cargo_ship.png');
  }

  public create(): void {
    this.elapsed = 0;
    this.fx = {
      harmonyTimer: 0,
      mismatchTimer: 0,
      mismatchWestActive: false,
      mismatchEastActive: false,
      crateSuccessTimer: 0,
    };
    this.shipProgress = 0;
    this.lastPulseSecond = -1;
    this.floatingBanners = [];
    this.crateSprites = [];

    // Seed twilight water shimmer motes
    this.sparkles = [];
    for (let i = 0; i < 36; i++) {
      this.sparkles.push({
        xFrac: 0.14 + ((i * 37) % 72) / 100,
        yFrac: 0.08 + ((i * 53) % 52) / 100,
        phase: i * 0.71,
        speed: 0.9 + (i % 5) * 0.25,
        size: 1.5 + (i % 3) * 1.1,
      });
    }

    this.bgImage = this.add.image(0, 0, 'twilight_coast').setOrigin(0.5, 0.5).setDepth(0);
    this.waterFxGfx = this.add.graphics().setDepth(2);

    this.cargoShip = this.add
      .image(640, 260, 'cargo_ship')
      .setOrigin(0.5, 0.5)
      .setDepth(5)
      .setAlpha(0.95);

    this.beamGfx = this.add.graphics().setDepth(8);
    this.beamGfx.setBlendMode(Phaser.BlendModes.ADD);

    this.westTower = this.add
      .image(220, 140, 'lighthouse_west')
      .setOrigin(0.5, 0.5)
      .setDepth(12);
    this.eastTower = this.add
      .image(1060, 140, 'lighthouse_east')
      .setOrigin(0.5, 0.5)
      .setDepth(12);

    this.worldHudGfx = this.add.graphics().setDepth(14);
    this.harmonyGfx = this.add.graphics().setDepth(18);
    this.harmonyGfx.setBlendMode(Phaser.BlendModes.ADD);

    const badgeStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"SpaceMono", monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#fff4d6',
      backgroundColor: '#0e192bcc',
      padding: { left: 9, right: 9, top: 4, bottom: 4 },
      stroke: '#09111f',
      strokeThickness: 2,
    };

    this.westLabel = this.add
      .text(220, 210, 'WEST · 4s', badgeStyle)
      .setOrigin(0.5, 0)
      .setDepth(16);
    this.eastLabel = this.add
      .text(1060, 210, 'EAST · 6s', badgeStyle)
      .setOrigin(0.5, 0)
      .setDepth(16);

    this.layout(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.clearCrateSprites();
    });

    if (this.onReadyCallback) {
      this.onReadyCallback();
    }
  }

  public setTitleMode(isTitle: boolean): void {
    this.isTitle = isTitle;
    if (this.westLabel && this.eastLabel) {
      this.westLabel.setVisible(!isTitle);
      this.eastLabel.setVisible(!isTitle);
    }
    if (isTitle) {
      this.clearCrateSprites();
    }
  }

  public setPuzzle(puzzle: ShiftPuzzle, dialValue: number): void {
    this.puzzle = puzzle;
    this.dialValue = dialValue;
    this.fx.harmonyTimer = 0;
    this.fx.mismatchTimer = 0;
    this.fx.crateSuccessTimer = 0;
    this.lastPulseSecond = -1;

    if (this.westLabel && this.eastLabel) {
      this.westLabel.setVisible(!this.isTitle);
      this.eastLabel.setVisible(!this.isTitle);
      if (puzzle.mode === 'lcm') {
        this.westLabel.setText(`WEST · every ${puzzle.a}s`);
        this.eastLabel.setText(`EAST · every ${puzzle.b}s`);
      } else {
        this.westLabel.setText(`WEST · ${puzzle.a} crates`);
        this.eastLabel.setText(`EAST · ${puzzle.b} crates`);
      }
    }

    this.rebuildCrateVisuals();
  }

  public setDialValue(value: number): void {
    this.dialValue = Math.max(1, Math.floor(value));
    if (this.puzzle?.mode === 'gcf') {
      this.rebuildCrateVisuals();
    }
  }

  public triggerFeedback(result: AttemptResult, bonusAmount = 0): void {
    if (result.correct) {
      if (this.puzzle?.mode === 'lcm') {
        this.fx.harmonyTimer = 1.65;
        this.spawnFloatingBanner(
          this.channelCenter.x,
          this.channelCenter.y - 16,
          `HARMONY! +$${bonusAmount}`,
          '#ffe082',
        );
      } else {
        this.fx.crateSuccessTimer = 1.5;
        this.fx.harmonyTimer = 1.1;
        this.spawnFloatingBanner(
          this.channelCenter.x,
          this.channelCenter.y - 16,
          `PACKED! +$${bonusAmount}`,
          '#7ef2d4',
        );
      }
    } else {
      this.fx.mismatchTimer = 1.1;
      this.fx.mismatchWestActive = Boolean(result.westActive);
      this.fx.mismatchEastActive = Boolean(result.eastActive);
      this.cameras.main.shake(180, 0.004);
      this.spawnFloatingBanner(
        this.channelCenter.x,
        this.channelCenter.y - 10,
        result.headline,
        '#ff9e7d',
      );
    }
  }

  private spawnFloatingBanner(x: number, y: number, label: string, color: string): void {
    for (const existing of this.floatingBanners) {
      existing.text.destroy();
    }
    this.floatingBanners = [];

    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"Spectral", serif',
        fontSize: '28px',
        fontStyle: 'bold',
        color,
        stroke: '#07101f',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(24);

    this.floatingBanners.push({
      text: txt,
      vy: -32,
      life: 1.35,
      maxLife: 1.35,
    });
  }

  private clearCrateSprites(): void {
    for (const sp of this.crateSprites) {
      sp.destroy();
    }
    this.crateSprites = [];
  }

  private rebuildCrateVisuals(): void {
    this.clearCrateSprites();
    if (!this.puzzle || this.puzzle.mode !== 'gcf' || this.isTitle) return;

    const w = this.scale.width;
    const h = this.scale.height;
    const compact = h < 480 || w < 760;

    // Place decorative crate stacks cleanly beside the two wooden piers, clear of tower labels
    const crateScale = compact ? 0.085 : 0.115;
    const leftBaseX = this.westPos.x + (compact ? 116 : 185);
    const leftBaseY = this.westPos.y + (compact ? 64 : 112);
    const rightBaseX = this.eastPos.x - (compact ? 116 : 185);
    const rightBaseY = this.eastPos.y + (compact ? 64 : 112);

    const drawCluster = (count: number, baseX: number, baseY: number, dir: number) => {
      const shown = Math.min(count, 18);
      const cols = 6;
      const step = compact ? 23 : 32;
      const rem = count % Math.max(1, this.dialValue);
      const fullCount = count - rem;
      const shownFull = Math.round((fullCount / count) * shown);

      for (let i = 0; i < shown; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cx = baseX + dir * (col - 2.5) * step;
        const cy = baseY + row * step;
        const sp = this.add
          .image(cx, cy, 'supply_crate')
          .setScale(crateScale)
          .setDepth(10);

        if (rem > 0 && i >= shownFull) {
          sp.setTint(0xff7b66);
        } else if (rem === 0 && this.dialValue === this.puzzle?.answer) {
          sp.setTint(0xffe9a3);
        }
        this.crateSprites.push(sp);
      }
    };

    drawCluster(this.puzzle.a, leftBaseX, leftBaseY, 1);
    drawCluster(this.puzzle.b, rightBaseX, rightBaseY, -1);
  }

  private bgToScreen(u: number, v: number): { x: number; y: number } {
    return {
      x: this.bgX - this.bgW / 2 + u * this.bgW,
      y: this.bgY - this.bgH / 2 + v * this.bgH,
    };
  }

  public layout(width: number, height: number): void {
    if (!this.bgImage) return;

    const texW = 2048;
    const texH = 1024;
    const scale = Math.max(width / texW, height / texH);
    this.bgW = texW * scale;
    this.bgH = texH * scale;
    this.bgX = width * 0.5;
    // Shift background slightly upward so the two coastal terraces sit nicely in the upper stage
    const extraH = Math.max(0, this.bgH - height);
    this.bgY = height * 0.5 + Math.min(extraH * 0.35, height * 0.08);

    this.bgImage.setPosition(this.bgX, this.bgY).setDisplaySize(this.bgW, this.bgH);

    // Anchor lighthouses to the left and right circular stone terraces
    const leftAnchor = this.bgToScreen(0.165, 0.185);
    const rightAnchor = this.bgToScreen(0.845, 0.185);

    const safeTop = Math.max(76, height * 0.16);
    const safeSide = Math.max(72, width * 0.11);

    this.westPos = {
      x: Phaser.Math.Clamp(leftAnchor.x, safeSide, width * 0.3),
      y: Phaser.Math.Clamp(leftAnchor.y, safeTop, height * 0.34),
    };
    this.eastPos = {
      x: Phaser.Math.Clamp(rightAnchor.x, width * 0.7, width - safeSide),
      y: Phaser.Math.Clamp(rightAnchor.y, safeTop, height * 0.34),
    };
    this.channelCenter = {
      x: width * 0.5,
      y: Math.min(height * 0.34, Math.max(this.westPos.y + 52, height * 0.28)),
    };

    const compact = height < 480 || width < 760;
    const towerDisplay = compact ? Math.min(82, width * 0.11) : Math.min(118, width * 0.105);
    this.westTower.setPosition(this.westPos.x, this.westPos.y).setDisplaySize(towerDisplay, towerDisplay);
    this.eastTower.setPosition(this.eastPos.x, this.eastPos.y).setDisplaySize(towerDisplay, towerDisplay);

    const shipDisplay = compact ? 72 : 108;
    this.cargoShip
      .setPosition(this.channelCenter.x, this.channelCenter.y + (compact ? 18 : 34))
      .setDisplaySize(shipDisplay, shipDisplay * 0.54);

    const labelOffset = towerDisplay * 0.56 + 6;
    const fontSize = compact ? '12px' : '15px';
    this.westLabel
      .setFontSize(fontSize)
      .setPosition(this.westPos.x, this.westPos.y + labelOffset);
    this.eastLabel
      .setFontSize(fontSize)
      .setPosition(this.eastPos.x, this.eastPos.y + labelOffset);

    this.rebuildCrateVisuals();
  }

  public stepSimulation(dt: number): void {
    const safeDt = Math.min(0.1, Math.max(0, dt));
    const paused = this.getPausedFn();
    if (!paused) {
      this.elapsed += safeDt;
    }

    if (this.fx.harmonyTimer > 0) {
      this.fx.harmonyTimer = Math.max(0, this.fx.harmonyTimer - safeDt);
    }
    if (this.fx.mismatchTimer > 0) {
      this.fx.mismatchTimer = Math.max(0, this.fx.mismatchTimer - safeDt);
    }
    if (this.fx.crateSuccessTimer > 0) {
      this.fx.crateSuccessTimer = Math.max(0, this.fx.crateSuccessTimer - safeDt);
    }

    // Update floating banners
    for (let i = this.floatingBanners.length - 1; i >= 0; i--) {
      const b = this.floatingBanners[i];
      b.life -= safeDt;
      b.text.y += b.vy * safeDt;
      b.text.setAlpha(Phaser.Math.Clamp(b.life / (b.maxLife * 0.45), 0, 1));
      if (b.life <= 0) {
        b.text.destroy();
        this.floatingBanners.splice(i, 1);
      }
    }

    // Gentle boat drift
    this.shipProgress += safeDt * (this.fx.harmonyTimer > 0 ? 1.8 : 0.35);
    const bobY = Math.sin(this.elapsed * 1.9) * 3.5;
    const swayX = Math.sin(this.shipProgress * 0.6) * 28;
    const isGcf = this.puzzle?.mode === 'gcf';
    if (this.cargoShip) {
      this.cargoShip.setVisible(isGcf || this.isTitle || this.fx.harmonyTimer > 0);
      this.cargoShip.setPosition(
        this.channelCenter.x + swayX,
        this.channelCenter.y + (this.scale.height < 480 ? 18 : 34) + bobY,
      );
      this.cargoShip.setRotation(Math.sin(this.elapsed * 1.3) * 0.05);
    }

    this.drawWaterFx();
    this.drawBeams();
    this.drawWorldTimelineOrKits();
    this.drawHarmonyEffects();
  }

  public update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private drawWaterFx(): void {
    const g = this.waterFxGfx;
    g.clear();

    const w = this.scale.width;
    const h = this.scale.height;

    // Subtle twilight water shimmer lines
    for (const s of this.sparkles) {
      const alpha = 0.08 + 0.16 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
      const x = s.xFrac * w + Math.sin(this.elapsed * 0.7 + s.phase) * 8;
      const y = s.yFrac * h;
      g.fillStyle(0xd9e8ff, alpha);
      g.fillEllipse(x, y, s.size * 7, s.size * 1.4);
    }

    // Gentle boat wake ring
    if (this.cargoShip?.visible) {
      const wakePulse = (this.elapsed * 0.6) % 1;
      g.lineStyle(1.5, 0x99c9ff, (1 - wakePulse) * 0.25);
      g.strokeEllipse(
        this.cargoShip.x,
        this.cargoShip.y + 4,
        56 + wakePulse * 48,
        24 + wakePulse * 22,
      );
    }
  }

  private drawBeamCone(
    g: Phaser.GameObjects.Graphics,
    ox: number,
    oy: number,
    angle: number,
    length: number,
    halfSpread: number,
    color: number,
    intensity: number,
  ): void {
    if (intensity <= 0.01) return;

    // Outer soft volumetric glow
    g.fillStyle(color, 0.08 * intensity);
    g.beginPath();
    g.moveTo(ox, oy);
    g.lineTo(ox + Math.cos(angle - halfSpread * 1.45) * length, oy + Math.sin(angle - halfSpread * 1.45) * length);
    g.lineTo(ox + Math.cos(angle + halfSpread * 1.45) * length, oy + Math.sin(angle + halfSpread * 1.45) * length);
    g.closePath();
    g.fillPath();

    // Mid core beam
    g.fillStyle(color, 0.15 * intensity);
    g.beginPath();
    g.moveTo(ox, oy);
    g.lineTo(ox + Math.cos(angle - halfSpread * 0.85) * length * 0.96, oy + Math.sin(angle - halfSpread * 0.85) * length * 0.96);
    g.lineTo(ox + Math.cos(angle + halfSpread * 0.85) * length * 0.96, oy + Math.sin(angle + halfSpread * 0.85) * length * 0.96);
    g.closePath();
    g.fillPath();

    // Bright inner filament
    g.fillStyle(0xfff6d1, 0.2 * intensity);
    g.beginPath();
    g.moveTo(ox, oy);
    g.lineTo(ox + Math.cos(angle - halfSpread * 0.32) * length * 0.88, oy + Math.sin(angle - halfSpread * 0.32) * length * 0.88);
    g.lineTo(ox + Math.cos(angle + halfSpread * 0.32) * length * 0.88, oy + Math.sin(angle + halfSpread * 0.32) * length * 0.88);
    g.closePath();
    g.fillPath();

    // Lantern core halo
    g.fillStyle(color, 0.32 * intensity);
    g.fillCircle(ox, oy, 22 + intensity * 10);
    g.fillStyle(0xfffbe8, 0.42 * intensity);
    g.fillCircle(ox, oy, 10 + intensity * 4);
  }

  private drawBeams(): void {
    const g = this.beamGfx;
    g.clear();

    const w = this.scale.width;
    const h = this.scale.height;
    const beamLen = Math.max(w, h) * 0.58;

    const angleToCenterWest = Phaser.Math.Angle.Between(
      this.westPos.x,
      this.westPos.y,
      this.channelCenter.x,
      this.channelCenter.y + 10,
    );
    const angleToCenterEast = Phaser.Math.Angle.Between(
      this.eastPos.x,
      this.eastPos.y,
      this.channelCenter.x,
      this.channelCenter.y + 10,
    );

    let westIntensity = 0.62;
    let eastIntensity = 0.62;

    if (this.fx.harmonyTimer > 0) {
      // Lock beams together onto the harbor channel in brilliant Lighthouse Harmony
      const t = Phaser.Math.Clamp(this.fx.harmonyTimer / 1.4, 0, 1);
      this.westAngle = Phaser.Math.Angle.RotateTo(this.westAngle, angleToCenterWest, 0.16);
      this.eastAngle = Phaser.Math.Angle.RotateTo(this.eastAngle, angleToCenterEast, 0.16);
      westIntensity = 1.15 + 0.25 * Math.sin(this.elapsed * 18) * t;
      eastIntensity = 1.15 + 0.25 * Math.sin(this.elapsed * 18) * t;
    } else if (this.fx.mismatchTimer > 0 && this.puzzle?.mode === 'lcm') {
      // Show out-of-phase mismatch clearly
      this.westAngle = angleToCenterWest + (this.fx.mismatchWestActive ? 0 : -0.55);
      this.eastAngle = angleToCenterEast + (this.fx.mismatchEastActive ? 0 : 0.55);
      westIntensity = this.fx.mismatchWestActive ? 1.05 : 0.14;
      eastIntensity = this.fx.mismatchEastActive ? 1.05 : 0.14;
    } else if (this.puzzle && this.puzzle.mode === 'lcm' && !this.isTitle) {
      // Live pulsing sweep synced to puzzle intervals A and B (accelerated for snappy visual feel)
      const simSec = this.elapsed * 1.45;
      const wholeSec = Math.floor(simSec);
      const fracA = (simSec % this.puzzle.a) / this.puzzle.a;
      const fracB = (simSec % this.puzzle.b) / this.puzzle.b;

      const flashA = Math.exp(-Math.pow(Math.min(fracA, 1 - fracA) * 7.5, 2));
      const flashB = Math.exp(-Math.pow(Math.min(fracB, 1 - fracB) * 7.5, 2));

      this.westAngle = angleToCenterWest + Math.sin(fracA * Math.PI * 2) * 0.42;
      this.eastAngle = angleToCenterEast - Math.sin(fracB * Math.PI * 2) * 0.42;
      westIntensity = 0.32 + flashA * 0.78;
      eastIntensity = 0.32 + flashB * 0.78;

      if (wholeSec !== this.lastPulseSecond && wholeSec > 0 && !this.getPausedFn()) {
        this.lastPulseSecond = wholeSec;
        if (wholeSec % this.puzzle.a === 0) {
          this.onBeaconPulseCallback?.(false);
        } else if (wholeSec % this.puzzle.b === 0) {
          this.onBeaconPulseCallback?.(true);
        }
      }
    } else {
      // Calm atmospheric sweeping beams on title screen and during Cargo Packing
      this.westAngle = angleToCenterWest + Math.sin(this.elapsed * 0.55) * 0.45;
      this.eastAngle = angleToCenterEast + Math.cos(this.elapsed * 0.47) * 0.45;
      westIntensity = 0.55;
      eastIntensity = 0.55;
    }

    const spread = this.fx.harmonyTimer > 0 ? 0.24 : 0.18;
    this.drawBeamCone(g, this.westPos.x, this.westPos.y, this.westAngle, beamLen, spread, 0xffbe4f, westIntensity);
    this.drawBeamCone(g, this.eastPos.x, this.eastPos.y, this.eastAngle, beamLen, spread, 0x76e5d5, eastIntensity);
  }

  private drawWorldTimelineOrKits(): void {
    const g = this.worldHudGfx;
    g.clear();

    if (this.isTitle || !this.puzzle) return;

    const w = this.scale.width;
    const h = this.scale.height;
    const compact = h < 480 || w < 760;

    if (this.puzzle.mode === 'lcm') {
      // Draw a sleek diegetic phase-pulse gauge across the center harbor water
      const barW = Math.min(compact ? 300 : 420, w * 0.48);
      const barX = w * 0.5 - barW * 0.5;
      const barY = Math.min(this.channelCenter.y + (compact ? 42 : 68), h * 0.44);
      const maxT = this.puzzle.maxDial;

      // Translucent brass-framed plate
      g.fillStyle(0x091324, 0.72);
      g.fillRoundedRect(barX - 14, barY - 16, barW + 28, 36, 10);
      g.lineStyle(1.5, 0xc89b4b, 0.55);
      g.strokeRoundedRect(barX - 14, barY - 16, barW + 28, 36, 10);

      // Baseline rails
      g.lineStyle(1, 0x4b6584, 0.6);
      g.lineBetween(barX, barY - 4, barX + barW, barY - 4);
      g.lineBetween(barX, barY + 8, barX + barW, barY + 8);

      // West interval ticks (top rail - warm gold)
      for (let t = this.puzzle.a; t <= maxT; t += this.puzzle.a) {
        const tx = barX + (t / maxT) * barW;
        g.fillStyle(0xffbe4f, 0.9);
        g.fillCircle(tx, barY - 4, 3.2);
      }

      // East interval ticks (bottom rail - golden-cyan)
      for (let t = this.puzzle.b; t <= maxT; t += this.puzzle.b) {
        const tx = barX + (t / maxT) * barW;
        g.fillStyle(0x76e5d5, 0.9);
        g.fillCircle(tx, barY + 8, 3.2);
      }

      // Current player dial needle on timeline
      const dialClamped = Phaser.Math.Clamp(this.dialValue, 1, maxT);
      const needleX = barX + (dialClamped / maxT) * barW;
      const onWest = this.dialValue % this.puzzle.a === 0;
      const onEast = this.dialValue % this.puzzle.b === 0;
      const needleColor = onWest && onEast ? 0xffe066 : 0xffffff;

      g.lineStyle(2.5, needleColor, 0.95);
      g.lineBetween(needleX, barY - 13, needleX, barY + 16);
      g.fillStyle(needleColor, 1);
      g.fillTriangle(needleX, barY - 16, needleX - 5, barY - 10, needleX + 5, barY - 10);
    } else {
      // GCF Cargo Packing: highlight kit grouping rings around the piers
      const remA = this.puzzle.a % Math.max(1, this.dialValue);
      const remB = this.puzzle.b % Math.max(1, this.dialValue);
      const leftColor = remA === 0 ? 0x76e5d5 : 0xff7b66;
      const rightColor = remB === 0 ? 0x76e5d5 : 0xff7b66;

      g.lineStyle(2, leftColor, 0.45);
      g.strokeCircle(this.westPos.x, this.westPos.y, compact ? 48 : 66);
      g.lineStyle(2, rightColor, 0.45);
      g.strokeCircle(this.eastPos.x, this.eastPos.y, compact ? 48 : 66);
    }
  }

  private drawHarmonyEffects(): void {
    const g = this.harmonyGfx;
    g.clear();

    if (this.fx.harmonyTimer > 0) {
      const progress = 1 - this.fx.harmonyTimer / 1.65;
      const cx = this.channelCenter.x;
      const cy = this.channelCenter.y + 8;

      // Screen-spanning golden harmony pulse
      const radius = 28 + progress * Math.max(this.scale.width, this.scale.height) * 0.55;
      const alpha = (1 - progress) * 0.65;

      g.fillStyle(0xffe28a, alpha * 0.35);
      g.fillCircle(cx, cy, radius * 0.55);

      g.lineStyle(5 * (1 - progress) + 1.5, 0xfff3c4, alpha);
      g.strokeCircle(cx, cy, radius);

      g.lineStyle(2.5, 0x76e5d5, alpha * 0.75);
      g.strokeCircle(cx, cy, radius * 0.72);

      // Radiant star burst at convergence point
      const rays = 12;
      const rayLen = 40 + (1 - progress) * 110;
      g.lineStyle(2.5, 0xfff6d1, alpha * 0.9);
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + this.elapsed * 0.8;
        g.lineBetween(cx, cy, cx + Math.cos(a) * rayLen, cy + Math.sin(a) * rayLen);
      }
    }

    if (this.fx.mismatchTimer > 0) {
      const alpha = Math.min(1, this.fx.mismatchTimer) * 0.55;
      if (!this.fx.mismatchWestActive) {
        g.lineStyle(3, 0xff7b66, alpha);
        g.strokeCircle(this.westPos.x, this.westPos.y, 68 + (1 - this.fx.mismatchTimer) * 18);
      }
      if (!this.fx.mismatchEastActive) {
        g.lineStyle(3, 0xff7b66, alpha);
        g.strokeCircle(this.eastPos.x, this.eastPos.y, 68 + (1 - this.fx.mismatchTimer) * 18);
      }
    }
  }
}
