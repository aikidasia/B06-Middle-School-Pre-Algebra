import Phaser from 'phaser';
import type EventEmitter from 'eventemitter3';

interface Bubble {
  gfx: Phaser.GameObjects.Arc;
  side: 'left' | 'right';
  relX: number;
  relY: number;
  speed: number;
  baseAlpha: number;
}

export class LabScene extends Phaser.Scene {
  private bus!: EventEmitter;
  private bg!: Phaser.GameObjects.Image;
  private leftChamber!: Phaser.GameObjects.Image;
  private rightChamber!: Phaser.GameObjects.Image;
  private leftValve!: Phaser.GameObjects.Image;
  private rightValve!: Phaser.GameObjects.Image;
  private leftLamp!: Phaser.GameObjects.Image;
  private rightLamp!: Phaser.GameObjects.Image;
  private leftGlow!: Phaser.GameObjects.Arc;
  private rightGlow!: Phaser.GameObjects.Arc;
  private conduitGfx!: Phaser.GameObjects.Graphics;
  private bubbles: Bubble[] = [];
  private pressure = 0;
  private alarmPhase = 0;
  private valveSpinVel = 0;
  private puzzleActive = false;

  private onDistribute = () => this.burstChambers(0xc084fc, 16);
  private onCombine = () => this.burstChambers(0x22d3ee, 14);
  private onValve = () => {
    this.valveSpinVel = 10.5;
    this.burstChambers(0x38bdf8, 18);
  };
  private onRouteSuccess = () => {
    this.valveSpinVel = 14;
    this.burstChambers(0x34d399, 28);
  };
  private onRouteError = () => {
    this.cameras.main.shake(260, 0.008);
    this.burstChambers(0xef4444, 24);
  };
  private onPressureChange = (p: number) => {
    this.pressure = Phaser.Math.Clamp(p, 0, 100);
  };
  private onPuzzleState = (active: boolean) => {
    this.puzzleActive = active;
  };
  private onResizeBound = (gameSize: Phaser.Structs.Size) => {
    this.layoutScene(gameSize.width, gameSize.height);
  };

  constructor() {
    super({ key: 'LabScene' });
  }

  public setBus(bus: EventEmitter): void {
    this.bus = bus;
  }

  preload(): void {
    this.load.image('lab_bg', 'assets/backgrounds/lab_bg.png');
    this.load.image('glass_chamber', 'assets/sprites/glass_chamber.png');
    this.load.image('valve_wheel', 'assets/sprites/valve_wheel.png');
    this.load.image('warning_lamp', 'assets/sprites/warning_lamp.png');
  }

  create(): void {
    this.pressure = 0;
    this.alarmPhase = 0;
    this.valveSpinVel = 0;
    this.puzzleActive = false;
    this.bubbles = [];

    this.bg = this.add.image(0, 0, 'lab_bg').setOrigin(0.5);
    this.conduitGfx = this.add.graphics();

    this.leftChamber = this.add.image(0, 0, 'glass_chamber').setOrigin(0.5).setAlpha(0.72);
    this.rightChamber = this.add.image(0, 0, 'glass_chamber').setOrigin(0.5).setAlpha(0.72);

    this.leftValve = this.add.image(0, 0, 'valve_wheel').setOrigin(0.5);
    this.rightValve = this.add.image(0, 0, 'valve_wheel').setOrigin(0.5);

    this.leftGlow = this.add
      .circle(0, 0, 95, 0xef4444, 0.0)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.rightGlow = this.add
      .circle(0, 0, 95, 0xef4444, 0.0)
      .setBlendMode(Phaser.BlendModes.ADD);

    this.leftLamp = this.add.image(0, 0, 'warning_lamp').setOrigin(0.5, 0.15);
    this.rightLamp = this.add.image(0, 0, 'warning_lamp').setOrigin(0.5, 0.15);

    // Ambient bubbles inside both glass chambers
    for (let i = 0; i < 18; i++) {
      const side: 'left' | 'right' = i < 9 ? 'left' : 'right';
      const color = side === 'left' ? 0x22d3ee : 0xfbbf24;
      const r = Phaser.Math.Between(3, 7);
      const baseAlpha = Phaser.Math.FloatBetween(0.25, 0.65);
      const gfx = this.add.circle(0, 0, r, color, baseAlpha).setBlendMode(Phaser.BlendModes.ADD);
      this.bubbles.push({
        gfx,
        side,
        relX: Phaser.Math.FloatBetween(-0.28, 0.28),
        relY: Phaser.Math.FloatBetween(-0.34, 0.34),
        speed: Phaser.Math.FloatBetween(0.14, 0.32),
        baseAlpha,
      });
    }

    this.layoutScene(this.scale.width, this.scale.height);
    this.scale.on('resize', this.onResizeBound);

    if (this.bus) {
      this.bus.on('fx:distribute', this.onDistribute);
      this.bus.on('fx:combine', this.onCombine);
      this.bus.on('fx:valve', this.onValve);
      this.bus.on('fx:route-success', this.onRouteSuccess);
      this.bus.on('fx:route-error', this.onRouteError);
      this.bus.on('state:pressure', this.onPressureChange);
      this.bus.on('state:puzzle', this.onPuzzleState);
      this.bus.emit('scene:ready');
    }

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
      if (this.bus) {
        this.bus.off('fx:distribute', this.onDistribute);
        this.bus.off('fx:combine', this.onCombine);
        this.bus.off('fx:valve', this.onValve);
        this.bus.off('fx:route-success', this.onRouteSuccess);
        this.bus.off('fx:route-error', this.onRouteError);
        this.bus.off('state:pressure', this.onPressureChange);
        this.bus.off('state:puzzle', this.onPuzzleState);
      }
    });
  }

  private layoutScene(w: number, h: number): void {
    if (!this.bg) return;

    // Cover viewport with lab_bg
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    const chamberY = h * 0.44;
    const chamberOffsetX = Math.min(w * 0.26, 295);
    const chamberScale = Phaser.Math.Clamp((h * 0.56) / 512, 0.42, 0.92);

    this.leftChamber.setPosition(w * 0.5 - chamberOffsetX, chamberY).setScale(chamberScale);
    this.rightChamber.setPosition(w * 0.5 + chamberOffsetX, chamberY).setScale(chamberScale);

    const valveScale = Phaser.Math.Clamp((h * 0.16) / 256, 0.24, 0.46);
    const valveY = chamberY + chamberScale * 175;
    this.leftValve.setPosition(w * 0.5 - chamberOffsetX * 0.48, valveY).setScale(valveScale);
    this.rightValve.setPosition(w * 0.5 + chamberOffsetX * 0.48, valveY).setScale(valveScale);

    const lampScale = Phaser.Math.Clamp((h * 0.15) / 256, 0.24, 0.44);
    const lampXInset = Math.max(48, w * 0.08);
    const lampY = Math.max(8, h * 0.02);
    this.leftLamp.setPosition(lampXInset, lampY).setScale(lampScale);
    this.rightLamp.setPosition(w - lampXInset, lampY).setScale(lampScale);

    this.leftGlow.setPosition(lampXInset, lampY + 52 * lampScale * 2.2).setScale(lampScale * 2.4);
    this.rightGlow.setPosition(w - lampXInset, lampY + 52 * lampScale * 2.2).setScale(lampScale * 2.4);

    // Draw synchronized connecting conduits between chambers & valves
    this.conduitGfx.clear();
    const pipeY = chamberY;
    this.conduitGfx.lineStyle(10, 0x16314c, 0.85);
    this.conduitGfx.lineBetween(this.leftChamber.x, pipeY, this.rightChamber.x, pipeY);
    this.conduitGfx.lineStyle(3, 0x38bdf8, 0.55);
    this.conduitGfx.lineBetween(this.leftChamber.x, pipeY, this.rightChamber.x, pipeY);

    // Lower valve bridge pipe
    this.conduitGfx.lineStyle(8, 0x1e293b, 0.9);
    this.conduitGfx.lineBetween(this.leftChamber.x, valveY, this.rightChamber.x, valveY);
    this.conduitGfx.lineStyle(2, 0xf59e0b, 0.5);
    this.conduitGfx.lineBetween(this.leftChamber.x, valveY, this.rightChamber.x, valveY);
  }

  private burstChambers(color: number, count: number): void {
    const origins = [
      { x: this.leftChamber.x, y: this.leftChamber.y },
      { x: this.rightChamber.x, y: this.rightChamber.y },
    ];
    for (const o of origins) {
      for (let i = 0; i < count / 2; i++) {
        const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
        const dist = Phaser.Math.FloatBetween(36, 115);
        const p = this.add
          .circle(o.x, o.y, Phaser.Math.Between(3, 6), color, 0.9)
          .setBlendMode(Phaser.BlendModes.ADD);
        this.tweens.add({
          targets: p,
          x: o.x + Math.cos(angle) * dist,
          y: o.y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: Phaser.Math.Between(320, 560),
          ease: 'Cubic.easeOut',
          onComplete: () => p.destroy(),
        });
      }
    }
  }

  public stepSimulation(dtSec: number): void {
    // Spin synchronized valve wheels
    if (this.valveSpinVel > 0.05) {
      this.leftValve.rotation += this.valveSpinVel * dtSec;
      this.rightValve.rotation -= this.valveSpinVel * dtSec;
      this.valveSpinVel *= Math.pow(0.08, dtSec);
    } else {
      this.leftValve.rotation += 0.12 * dtSec;
      this.rightValve.rotation -= 0.12 * dtSec;
    }

    // Update rising chemical bubbles inside twin chambers
    for (const b of this.bubbles) {
      const ch = b.side === 'left' ? this.leftChamber : this.rightChamber;
      b.relY -= b.speed * dtSec;
      if (b.relY < -0.34) {
        b.relY = 0.34;
        b.relX = Phaser.Math.FloatBetween(-0.24, 0.24);
      }
      const dw = ch.displayWidth;
      const dh = ch.displayHeight;
      b.gfx.setPosition(
        ch.x + b.relX * dw + Math.sin(this.alarmPhase * 2 + b.relY * 12) * 3,
        ch.y + b.relY * dh
      );
      b.gfx.setAlpha(b.baseAlpha * (0.7 + 0.3 * Math.sin(this.alarmPhase * 3 + b.relX * 10)));
    }

    // Warning lamps pulse bright red as pressure increases
    const speed = this.puzzleActive ? 11.0 : 2.5 + (this.pressure / 100) * 7.0;
    this.alarmPhase += dtSec * speed;
    const pulse = 0.5 + 0.5 * Math.sin(this.alarmPhase);

    if (this.pressure >= 25 || this.puzzleActive) {
      const intensity = this.puzzleActive ? 0.92 : Phaser.Math.Clamp((this.pressure - 15) / 85, 0.2, 0.85);
      const glowAlpha = intensity * (0.22 + 0.62 * pulse);
      this.leftGlow.setAlpha(glowAlpha);
      this.rightGlow.setAlpha(glowAlpha);
      const redTint = pulse > 0.45 ? 0xff3b3b : 0xff9999;
      this.leftLamp.setTint(redTint);
      this.rightLamp.setTint(redTint);
    } else {
      this.leftGlow.setAlpha(0);
      this.rightGlow.setAlpha(0);
      this.leftLamp.clearTint();
      this.rightLamp.clearTint();
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.stepSimulation(dt);
  }
}
