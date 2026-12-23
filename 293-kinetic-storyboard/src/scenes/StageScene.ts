import Phaser from 'phaser';
import { MissionDef, SimSample } from '../types';
import { STAGE_MAX_DIST } from '../math/motionModel';

interface CheckpointVisual {
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  ring: Phaser.GameObjects.Arc;
  dist: number;
  time: number;
}

interface DustPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: number;
}

interface WindStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export class StageScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private trackGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private rulerLabels: Phaser.GameObjects.Text[] = [];

  private rover!: Phaser.GameObjects.Image;
  private drone!: Phaser.GameObjects.Image;
  private stuntLoopSprite?: Phaser.GameObjects.Image;
  private windFanSprite?: Phaser.GameObjects.Image;
  private loopBadge?: Phaser.GameObjects.Text;
  private windBadge?: Phaser.GameObjects.Text;

  private statusBg!: Phaser.GameObjects.Graphics;
  private statusText!: Phaser.GameObjects.Text;

  private checkpoints: CheckpointVisual[] = [];
  private dustPuffs: DustPuff[] = [];
  private windStreaks: WindStreak[] = [];

  // Layout geometry computed on create() and scale 'resize'
  private trackLeft = 64;
  private trackRight = 900;
  private trackY = 240;
  private roverScale = 0.24;
  private loopCenterX = 500;
  private loopCenterY = 170;
  private loopRadius = 64;

  // Live state synced from main controller
  private mission: MissionDef | null = null;
  private sample: SimSample | null = null;
  private targetDroneDist: number | null = null;
  private isDemoMode = true;
  private isCreated = false;
  private demoPhase = 0;
  private bobTimer = 0;

  private onReadyCb?: () => void;

  constructor() {
    super('StageScene');
  }

  setReadyCallback(cb: () => void): void {
    this.onReadyCb = cb;
  }

  preload(): void {
    this.load.image('studio_stage', 'assets/backgrounds/studio_stage.png');
    this.load.image('rover', 'assets/sprites/rover.png');
    this.load.image('drone', 'assets/sprites/drone.png');
    this.load.image('clapper_checkpoint', 'assets/sprites/clapper_checkpoint.png');
    this.load.image('wind_fan', 'assets/sprites/wind_fan.png');
    this.load.image('stunt_loop', 'assets/sprites/stunt_loop.png');
  }

  create(): void {
    this.isCreated = true;
    this.rulerLabels = [];
    this.checkpoints = [];
    this.dustPuffs = [];
    this.windStreaks = [];

    this.bg = this.add.image(0, 0, 'studio_stage').setOrigin(0.5, 0.5).setDepth(0);
    this.trackGfx = this.add.graphics().setDepth(2);
    this.fxGfx = this.add.graphics().setDepth(11);

    this.drone = this.add.image(160, 80, 'drone').setOrigin(0.5, 0.5).setDepth(12);
    this.rover = this.add.image(100, 200, 'rover').setOrigin(0.5, 0.88).setDepth(14);

    this.statusBg = this.add.graphics().setDepth(20);
    this.statusText = this.add
      .text(100, 140, 'READY', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#f6f0e4',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(21);

    // Create 11 distance ruler labels (0m..100m step 10)
    for (let m = 0; m <= STAGE_MAX_DIST; m += 10) {
      const lbl = this.add
        .text(0, 0, `${m}m`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#dce4ee',
        })
        .setOrigin(0.5, 0)
        .setDepth(5);
      this.rulerLabels.push(lbl);
    }

    // Initialize wind streaks pool
    for (let i = 0; i < 18; i++) {
      this.windStreaks.push({
        x: Math.random(),
        y: Math.random(),
        len: 26 + Math.random() * 38,
        speed: 220 + Math.random() * 190,
        alpha: 0.25 + Math.random() * 0.45,
      });
    }

    const onResize = () => this.relayout();
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.isCreated = false;
      this.scale.off('resize', onResize);
    });

    this.relayout();
    if (this.mission) {
      this.rebuildMissionProps();
    }
    this.onReadyCb?.();
  }

  setDemoMode(demo: boolean): void {
    this.isDemoMode = demo;
  }

  setMission(mission: MissionDef): void {
    this.mission = mission;
    if (this.isCreated) {
      this.rebuildMissionProps();
      this.relayout();
    }
  }

  updateSample(sample: SimSample, targetDroneDist: number | null): void {
    this.sample = sample;
    this.targetDroneDist = targetDroneDist;
  }

  private distToX(dist: number): number {
    const frac = Math.max(0, Math.min(1, dist / STAGE_MAX_DIST));
    return this.trackLeft + frac * (this.trackRight - this.trackLeft);
  }

  private rebuildMissionProps(): void {
    // Clean up old mission props
    for (const cp of this.checkpoints) {
      cp.sprite.destroy();
      cp.label.destroy();
      cp.ring.destroy();
    }
    this.checkpoints = [];

    this.stuntLoopSprite?.destroy();
    this.stuntLoopSprite = undefined;
    this.loopBadge?.destroy();
    this.loopBadge = undefined;

    this.windFanSprite?.destroy();
    this.windFanSprite = undefined;
    this.windBadge?.destroy();
    this.windBadge = undefined;

    if (!this.mission) return;

    // Clapperboard checkpoints (combine co-located distances so labels never overlap)
    const grouped = new Map<number, { times: number[]; stopped: boolean }>();
    for (const cp of this.mission.checkpoints) {
      const existing = grouped.get(cp.distance);
      if (existing) {
        existing.times.push(cp.time);
        if (cp.requireStopped) existing.stopped = true;
      } else {
        grouped.set(cp.distance, { times: [cp.time], stopped: Boolean(cp.requireStopped) });
      }
    }

    for (const [dist, info] of grouped.entries()) {
      const sprite = this.add
        .image(0, 0, 'clapper_checkpoint')
        .setOrigin(0.5, 1)
        .setDepth(6);
      const ring = this.add
        .circle(0, 0, 7, 0xe29d22, 0.25)
        .setStrokeStyle(2, 0xe29d22, 0.9)
        .setDepth(5);
      const timeStr =
        info.times.length > 1
          ? `${Math.min(...info.times)}–${Math.max(...info.times)}s`
          : `${info.times[0]}s`;
      const text = `${dist}m @ ${timeStr}${info.stopped ? ' ⏸' : ''}`;
      const label = this.add
        .text(0, 0, text, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '10px',
          color: '#1e2631',
          backgroundColor: '#f6f0e4',
          padding: { x: 4, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(8);
      this.checkpoints.push({ sprite, label, ring, dist, time: info.times[0] });
    }

    // Stunt Loop-de-Loop prop
    if (this.mission.stuntLoop) {
      this.stuntLoopSprite = this.add
        .image(0, 0, 'stunt_loop')
        .setOrigin(0.5, 0.96)
        .setDepth(7);
      this.loopBadge = this.add
        .text(0, 0, `LOOP ≥ ${this.mission.stuntLoop.minEntrySpeed} m/s`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '11px',
          color: '#1e2631',
          backgroundColor: '#f6d27a',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5, 1)
        .setDepth(9);
    }

    // Studio Wind Fan prop
    if (this.mission.headwind) {
      this.windFanSprite = this.add
        .image(0, 0, 'wind_fan')
        .setOrigin(0.5, 0.96)
        .setDepth(9);
      this.windBadge = this.add
        .text(
          0,
          0,
          `WIND -${this.mission.headwind.dragSpeed} m/s (${this.mission.headwind.startTime}–${this.mission.headwind.endTime}s)`,
          {
            fontFamily: 'SpaceMono, monospace',
            fontSize: '10px',
            color: '#f6f0e4',
            backgroundColor: '#249689',
            padding: { x: 5, y: 2 },
          }
        )
        .setOrigin(0.5, 1)
        .setDepth(10);
    }
  }

  private relayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    if (w <= 0 || h <= 0 || !this.bg) return;

    // Cover stage cleanly with studio_stage.png (2048x1024)
    const scaleBg = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(scaleBg);

    const padX = Math.max(44, Math.min(76, w * 0.06));
    this.trackLeft = padX;
    this.trackRight = w - padX;
    this.trackY = Math.round(h * 0.83);

    // Scale sprites proportionally to stage height
    const unitScale = Math.max(0.14, Math.min(0.28, h / 940));
    this.roverScale = unitScale * 0.95;
    this.rover.setScale(this.roverScale);
    this.drone.setScale(unitScale * 0.72);

    // Draw studio floor track & distance ruler
    this.trackGfx.clear();
    // Dark slate track strip
    this.trackGfx.fillStyle(0x1f2630, 0.92);
    this.trackGfx.fillRect(0, this.trackY, w, h - this.trackY);

    // Crisp cream top track rail
    this.trackGfx.lineStyle(3, 0xf6f0e4, 0.95);
    this.trackGfx.lineBetween(this.trackLeft, this.trackY, this.trackRight, this.trackY);

    // Distance ticks
    for (let m = 0; m <= STAGE_MAX_DIST; m += 5) {
      const x = this.distToX(m);
      const isMajor = m % 10 === 0;
      this.trackGfx.lineStyle(isMajor ? 2 : 1, 0x9aa7b8, isMajor ? 0.95 : 0.45);
      this.trackGfx.lineBetween(x, this.trackY, x, this.trackY + (isMajor ? 10 : 5));
    }

    // Position ruler labels
    const compact = w < 640;
    this.rulerLabels.forEach((lbl, idx) => {
      const m = idx * 10;
      lbl.setPosition(this.distToX(m), this.trackY + 12);
      lbl.setVisible(!compact || m % 20 === 0);
    });

    // Position mission checkpoints (opaque clapperboard height is 276px inside 512px canvas)
    const propScale = Math.max(0.14, Math.min(0.25, h / 1080));
    for (const cp of this.checkpoints) {
      const cx = this.distToX(cp.dist);
      cp.sprite.setPosition(cx, this.trackY + 2).setScale(propScale);
      cp.ring.setPosition(cx, this.trackY);
      cp.label.setPosition(cx, this.trackY - 276 * propScale - 8);
    }

    // Position Stunt Loop
    if (this.mission?.stuntLoop && this.stuntLoopSprite) {
      const midDist = (this.mission.stuntLoop.startDist + this.mission.stuntLoop.endDist) * 0.5;
      const lx = this.distToX(midDist);
      const loopDisplayH = Math.max(105, Math.min(h * 0.62, 185));
      const loopScale = loopDisplayH / 334; // opaque body height from parts metadata
      this.stuntLoopSprite.setPosition(lx, this.trackY + 4).setScale(loopScale);
      this.loopCenterX = lx;
      this.loopRadius = loopDisplayH * 0.37;
      this.loopCenterY = this.trackY - this.loopRadius - 10;
      this.loopBadge?.setPosition(lx, this.loopCenterY - this.loopRadius - 14);
    }

    // Position Wind Fan (opaque height ~280px inside 512px canvas)
    if (this.mission?.headwind && this.windFanSprite) {
      const fx = this.distToX(Math.min(96, this.mission.headwind.endDist + 6));
      const fanScale = Math.max(0.16, Math.min(0.28, h / 1000));
      this.windFanSprite.setPosition(fx, this.trackY + 2).setScale(fanScale);
      this.windBadge?.setPosition(
        this.distToX((this.mission.headwind.startDist + this.mission.headwind.endDist) * 0.5),
        Math.max(26, this.trackY - 280 * fanScale - 16)
      );
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.bobTimer += dt;
    this.fxGfx.clear();

    let dist = 12;
    let speed = 10;
    let inLoop = false;
    let loopProgress = 0;
    let inWind = false;
    let statusTag = 'READY';

    if (this.isDemoMode) {
      // Gentle studio demo loop behind the title overlay
      this.demoPhase += dt * 0.7;
      dist = 50 + Math.sin(this.demoPhase) * 34;
      speed = Math.cos(this.demoPhase) * 24;
      statusTag = 'STUDIO PREVIEW';
    } else if (this.sample) {
      dist = this.sample.actualDist;
      speed = this.sample.actualSpeed;
      inLoop = this.sample.inLoop;
      loopProgress = this.sample.loopProgress;
      inWind = this.sample.inWind;
      statusTag = this.sample.statusTag;
    }

    // Compute rover position & angle
    let rx = this.distToX(dist);
    let ry = this.trackY;
    let rAngle = 0;

    if (inLoop && this.mission?.stuntLoop) {
      // Traverse 360 degrees counter-clockwise starting from bottom (Math.PI / 2)
      const theta = Math.PI * 0.5 - loopProgress * Math.PI * 2;
      rx = this.loopCenterX + Math.cos(theta) * this.loopRadius;
      ry = this.loopCenterY + Math.sin(theta) * this.loopRadius;
      rAngle = -loopProgress * 360;
    } else {
      // Subtle suspension bounce when moving
      const speedAbs = Math.abs(speed);
      const bounce = speedAbs > 0.5 ? Math.sin(this.bobTimer * (10 + speedAbs * 0.4)) * 1.4 : 0;
      ry = this.trackY + bounce;
      // Dynamic pitch tilt based on acceleration / direction
      const accel = this.sample?.accel ?? 0;
      if (accel > 2) rAngle = -5; // nose up on acceleration
      else if (accel < -2) rAngle = 4; // nose dip on braking
      else rAngle = 0;
    }

    this.rover.setPosition(rx, ry);
    this.rover.setAngle(rAngle);
    this.rover.setFlipX(speed < -0.5);

    // Emit tire dust puffs when moving fast on ground
    if (!inLoop && Math.abs(speed) > 4 && Math.random() < Math.min(0.65, Math.abs(speed) / 35)) {
      const dir = speed >= 0 ? -1 : 1;
      this.dustPuffs.push({
        x: rx + dir * 24,
        y: this.trackY - 4,
        vx: dir * (18 + Math.random() * 25),
        vy: -12 - Math.random() * 18,
        r: 3 + Math.random() * 4,
        alpha: 0.55,
        color: this.sample?.activeSegment === 'accel' ? 0xf59e0b : 0xd6cbb8,
      });
    }

    // Update & render dust puffs
    for (let i = this.dustPuffs.length - 1; i >= 0; i--) {
      const p = this.dustPuffs[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += 5 * dt;
      p.alpha -= 1.25 * dt;
      if (p.alpha <= 0) {
        this.dustPuffs.splice(i, 1);
        continue;
      }
      this.fxGfx.fillStyle(p.color, p.alpha);
      this.fxGfx.fillCircle(p.x, p.y, p.r);
    }

    // Position Camera Drone smoothly overhead (upright + crisp)
    const droneDist = this.targetDroneDist !== null ? this.targetDroneDist : dist;
    const droneX = this.distToX(droneDist);
    const droneY = Math.max(36, this.trackY * 0.34) + Math.sin(this.bobTimer * 3.2) * 4;
    this.drone.setPosition(droneX, droneY);
    this.drone.setAngle(0);
    this.drone.setFlipX(speed < -0.5);

    // Translucent camera spotlight cone from drone to track
    const coneHalfW = this.mission?.droneFollowsTarget ? 38 : 26;
    const inSpotlight = Math.abs(rx - droneX) <= coneHalfW + 14;
    this.fxGfx.fillStyle(inSpotlight ? 0xfef08a : 0xef4444, this.mission?.droneFollowsTarget ? 0.16 : 0.08);
    this.fxGfx.beginPath();
    this.fxGfx.moveTo(droneX, droneY + 12);
    this.fxGfx.lineTo(droneX - coneHalfW, this.trackY);
    this.fxGfx.lineTo(droneX + coneHalfW, this.trackY);
    this.fxGfx.closePath();
    this.fxGfx.fillPath();

    // Draw Headwind zone & animated wind streaks
    if (this.mission?.headwind) {
      const hw = this.mission.headwind;
      const x1 = this.distToX(hw.startDist);
      const x2 = this.distToX(hw.endDist);
      const activeTime =
        !this.isDemoMode &&
        this.sample !== null &&
        this.sample.t >= hw.startTime &&
        this.sample.t <= hw.endTime;

      this.fxGfx.fillStyle(0x249689, activeTime ? 0.14 : 0.05);
      this.fxGfx.fillRect(x1, this.trackY - 120, x2 - x1, 120);

      if (activeTime || inWind) {
        this.fxGfx.lineStyle(2, 0x5eead4, 0.72);
        for (const ws of this.windStreaks) {
          ws.x -= (ws.speed * dt) / Math.max(80, x2 - x1);
          if (ws.x < 0) {
            ws.x = 1;
            ws.y = Math.random();
          }
          const sx = x1 + ws.x * (x2 - x1);
          const sy = this.trackY - 14 - ws.y * 96;
          this.fxGfx.lineBetween(sx, sy, Math.max(x1, sx - ws.len), sy);
        }
      }
    }

    // Draw crisp speed vector arrow next to rover when moving
    if (!this.isDemoMode && !inLoop && Math.abs(speed) >= 0.8) {
      const arrowLen = Phaser.Math.Clamp(speed * 2.1, -68, 68);
      const ax0 = rx;
      const ay0 = ry - this.rover.displayHeight * 0.55;
      const ax1 = ax0 + arrowLen;
      const arrowColor = speed > 0 ? 0x2dd4bf : 0xe55944;
      this.fxGfx.lineStyle(3, arrowColor, 0.95);
      this.fxGfx.lineBetween(ax0, ay0, ax1, ay0);
      const dir = Math.sign(arrowLen);
      this.fxGfx.fillStyle(arrowColor, 0.95);
      this.fxGfx.fillTriangle(
        ax1 + dir * 7,
        ay0,
        ax1 - dir * 3,
        ay0 - 5,
        ax1 - dir * 3,
        ay0 + 5
      );
    }

    // Floating status badge above rover
    this.statusBg.clear();
    if (!this.isDemoMode) {
      const badgeX = Phaser.Math.Clamp(rx, 88, this.scale.width - 88);
      const badgeY = Math.max(24, ry - this.rover.displayHeight - 18);
      this.statusText.setText(statusTag).setPosition(badgeX, badgeY).setVisible(true);
      const bw = this.statusText.width + 14;
      const bh = 20;
      const pillColor =
        statusTag.includes('STOPPED')
          ? 0x475569
          : statusTag.includes('STALLED') || statusTag.includes('REVERSING')
            ? 0xb91c1c
            : statusTag.includes('WIND')
              ? 0x0f766e
              : statusTag.includes('ACCEL') || statusTag.includes('LOOP')
                ? 0xb45309
                : 0x1e2631;
      this.statusBg.fillStyle(pillColor, 0.9);
      this.statusBg.fillRoundedRect(badgeX - bw * 0.5, badgeY - bh * 0.5, bw, bh, 5);
    } else {
      this.statusText.setVisible(false);
    }
  }
}
