import Phaser from 'phaser';
import { BoothConfig, StageConfig } from '../types';
import { getStage1Weights } from '../booths';
import { playSfx } from '../audio';

interface SpinnerRig {
  container: Phaser.GameObjects.Container;
  wheel: Phaser.GameObjects.Container;
  pointer: Phaser.GameObjects.Graphics;
  radius: number;
  angles: Array<{ id: string; start: number; end: number; mid: number; color: string; label: string }>;
  currentAngle: number;
  targetAngle: number;
  spinning: boolean;
  spinElapsed: number;
  spinDuration: number;
  startAngle: number;
  lastTickSlice: number;
}

export class CarnivalScene extends Phaser.Scene {
  private bgImage?: Phaser.GameObjects.Image;
  private marqueeBulbs: Phaser.GameObjects.Arc[] = [];
  private sparkleParticles: Array<{
    dot: Phaser.GameObjects.Arc;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
  }> = [];

  private stage1Container?: Phaser.GameObjects.Container;
  private stage2Container?: Phaser.GameObjects.Container;
  private spinner1?: SpinnerRig;
  private spinner2?: SpinnerRig;

  private coinSprite?: Phaser.GameObjects.Image;
  private coinBadge?: Phaser.GameObjects.Text;
  private dieSprite?: Phaser.GameObjects.Image;
  private dieBadge?: Phaser.GameObjects.Text;
  private bagSprite?: Phaser.GameObjects.Image;
  private poppedMarble?: Phaser.GameObjects.Arc;
  private marbleHighlight?: Phaser.GameObjects.Arc;
  private marbleLabel?: Phaser.GameObjects.Text;

  private glowRing?: Phaser.GameObjects.Arc;
  private stampContainer?: Phaser.GameObjects.Container;

  private activeBooth: BoothConfig | null = null;
  private customWeights: number[] | null = null;
  private isTitleMode = true;
  private goldGlowActive = false;
  private elapsedTime = 0;

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private onReadyCallback?: () => void;

  constructor() {
    super({ key: 'CarnivalScene' });
  }

  public setOnReady(cb: () => void): void {
    this.onReadyCallback = cb;
  }

  public preload(): void {
    this.load.image('bg_booth', 'assets/backgrounds/carnival_booth_bg.png');
    this.load.image('spr_coin', 'assets/sprites/carnival_coin.png');
    this.load.image('spr_die', 'assets/sprites/carnival_die.png');
    this.load.image('spr_bag', 'assets/sprites/marble_bag.png');
    this.load.image('spr_badge', 'assets/sprites/auditor_badge.png');
  }

  public create(): void {
    this.marqueeBulbs = [];
    this.sparkleParticles = [];
    this.elapsedTime = 0;

    // Cover-scaled vintage carnival booth backdrop
    this.bgImage = this.add.image(0, 0, 'bg_booth').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle warm marquee light bulbs along the awning line
    for (let i = 0; i < 16; i++) {
      const bulb = this.add.circle(0, 0, 5, 0xffe484, 0.85).setDepth(2);
      this.marqueeBulbs.push(bulb);
    }

    // Gold convergence aura ring (behind apparatus)
    this.glowRing = this.add.circle(0, 0, 120, 0xffd15c, 0).setDepth(3);

    this.stage1Container = this.add.container(0, 0).setDepth(5);
    this.stage2Container = this.add.container(0, 0).setDepth(6);
    this.stampContainer = this.add.container(0, 0).setDepth(20).setVisible(false);

    this.resizeHandler = () => this.layoutScene();
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
    });

    this.layoutScene();
    if (this.activeBooth) {
      this.buildBoothApparatus(this.activeBooth, this.customWeights);
    }
    this.onReadyCallback?.();
  }

  public setTitleMode(titleMode: boolean): void {
    this.isTitleMode = titleMode;
    this.layoutScene();
  }

  public setBooth(booth: BoothConfig, customStage1Weights: number[] | null = null): void {
    this.activeBooth = booth;
    this.customWeights = customStage1Weights;
    this.goldGlowActive = false;
    if (this.stampContainer) this.stampContainer.setVisible(false);
    if (this.scene.isActive()) {
      this.buildBoothApparatus(booth, customStage1Weights);
    }
  }

  public setGoldGlow(active: boolean): void {
    const newlyActive = active && !this.goldGlowActive;
    this.goldGlowActive = active;
    if (newlyActive) {
      this.spawnGoldBurst(22);
    }
  }

  public triggerMysterySwapEffect(): void {
    if (!this.stage1Container) return;
    const x = this.stage1Container.x;
    const y = this.stage1Container.y;
    const ring = this.add.circle(x, y, 24, 0xff5a5f, 0).setStrokeStyle(6, 0xffd166, 1).setDepth(18);
    this.tweens.add({
      targets: ring,
      scale: 6,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy(),
    });
    this.cameras.main.shake(220, 0.006);
  }

  public playStampSlam(verdict: 'fair' | 'rigged'): void {
    if (!this.stampContainer) return;
    this.stampContainer.removeAll(true);

    const colorHex = verdict === 'fair' ? 0x1b8a5a : 0xc62828;
    const textColor = verdict === 'fair' ? '#1b8a5a' : '#c62828';
    const label = verdict === 'fair' ? 'FAIR' : 'RIGGED';

    const bg = this.add.rectangle(0, 0, 176, 68, 0xfff8e7, 0.94).setStrokeStyle(6, colorHex, 1);
    const inner = this.add.rectangle(0, 0, 160, 52, 0x000000, 0).setStrokeStyle(2, colorHex, 0.85);
    const txt = this.add
      .text(0, 0, label, {
        fontFamily: '"Lilita One", Georgia, serif',
        fontSize: '38px',
        color: textColor,
      })
      .setOrigin(0.5, 0.5);

    this.stampContainer.add([bg, inner, txt]);
    const pos = this.getApparatusCenter();
    this.stampContainer.setPosition(pos.x, pos.y);
    this.stampContainer.setAngle(-11);
    this.stampContainer.setScale(2.1);
    this.stampContainer.setAlpha(0);
    this.stampContainer.setVisible(true);

    this.tweens.add({
      targets: this.stampContainer,
      scale: 1,
      alpha: 1,
      duration: 210,
      ease: 'Back.easeOut',
    });
    this.cameras.main.shake(170, 0.005);
    this.spawnGoldBurst(16);
  }

  public animateTrial(s1Id: string, s2Id: string, fast: boolean): void {
    if (!this.activeBooth) return;
    const duration = fast ? 0.24 : 0.88;

    // Stage 1 animation
    if (this.activeBooth.stage1.type === 'spinner' && this.spinner1) {
      this.spinRigToOutcome(this.spinner1, s1Id, duration, fast ? 2 : 4);
    } else if (this.activeBooth.stage1.type === 'die' && this.dieSprite) {
      this.animateDie(s1Id, duration);
    }

    // Stage 2 animation
    if (this.activeBooth.stage2.type === 'coin' && this.coinSprite) {
      this.animateCoin(s2Id, duration);
    } else if (this.activeBooth.stage2.type === 'die' && this.dieSprite) {
      this.animateDie(s2Id, duration);
    } else if (this.activeBooth.stage2.type === 'marble_bag' && this.bagSprite) {
      this.animateMarbleBag(s2Id, duration);
    } else if (this.activeBooth.stage2.type === 'spinner' && this.spinner2) {
      this.spinRigToOutcome(this.spinner2, s2Id, duration, fast ? 2 : 5);
    }
  }

  private getApparatusCenter(): { x: number; y: number; w: number; h: number } {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;
    if (this.isTitleMode) {
      return { x: w * 0.5, y: h * 0.52, w: w * 0.4, h: h * 0.6 };
    }
    const spacer = document.getElementById('stage-spacer');
    if (spacer) {
      const rect = spacer.getBoundingClientRect();
      if (rect.width > 60 && rect.height > 60) {
        return {
          x: rect.left + rect.width * 0.5,
          y: rect.top + rect.height * 0.5,
          w: rect.width,
          h: rect.height,
        };
      }
    }
    const leftW = Math.max(240, Math.min(450, w * 0.36));
    const topPad = h < 480 ? 74 : 112;
    const bottomPad = h < 480 ? 104 : 148;
    const availH = Math.max(150, h - topPad - bottomPad);
    return {
      x: leftW * 0.5 + 10,
      y: topPad + availH * 0.5,
      w: leftW - 24,
      h: availH,
    };
  }

  public refreshLayout(): void {
    this.layoutScene();
  }

  private layoutScene(): void {
    const w = this.scale.width || 1280;
    const h = this.scale.height || 720;

    if (this.bgImage) {
      const texW = this.bgImage.width || 2048;
      const texH = this.bgImage.height || 1024;
      const scale = Math.max(w / texW, h / texH);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(scale);
    }

    const bulbY = Math.max(18, h * 0.085);
    this.marqueeBulbs.forEach((b, i) => {
      const bx = ((i + 0.5) / this.marqueeBulbs.length) * w;
      b.setPosition(bx, bulbY);
    });

    const box = this.getApparatusCenter();
    const isShort = box.h < 250;

    if (this.stage1Container && this.stage2Container) {
      if (this.isTitleMode) {
        // Frame the title card with the live spinning wheel on the left and coin on the right
        const offset = Math.min(w * 0.34, 410);
        const s = Math.min(0.95, w / 1280);
        this.stage1Container.setPosition(w * 0.5 - offset, h * 0.54).setScale(s);
        this.stage2Container.setPosition(w * 0.5 + offset, h * 0.54).setScale(s);
      } else if (isShort) {
        // Side-by-side on compact landscape phone viewports (844x390)
        this.stage1Container.setPosition(box.x - box.w * 0.24, box.y - 4);
        this.stage2Container.setPosition(box.x + box.w * 0.25, box.y - 4);
        const s = Math.min(0.66, Math.min(box.w / 380, box.h / 235));
        this.stage1Container.setScale(s);
        this.stage2Container.setScale(s);
      } else {
        // Vertical stack centered cleanly inside the open stage spacer
        this.stage1Container.setPosition(box.x, box.y - box.h * 0.24);
        this.stage2Container.setPosition(box.x, box.y + box.h * 0.26);
        const s = Math.min(0.95, Math.min(box.w / 245, box.h / 420));
        this.stage1Container.setScale(s);
        this.stage2Container.setScale(s);
      }
    }

    if (this.glowRing) {
      this.glowRing.setPosition(box.x, box.y);
    }
    if (this.stampContainer && this.stampContainer.visible) {
      this.stampContainer.setPosition(box.x, box.y);
    }
  }

  private buildBoothApparatus(booth: BoothConfig, customStage1Weights: number[] | null): void {
    if (!this.stage1Container || !this.stage2Container) return;
    this.stage1Container.removeAll(true);
    this.stage2Container.removeAll(true);
    this.spinner1 = undefined;
    this.spinner2 = undefined;
    this.coinSprite = undefined;
    this.coinBadge = undefined;
    this.dieSprite = undefined;
    this.dieBadge = undefined;
    this.bagSprite = undefined;
    this.poppedMarble = undefined;
    this.marbleHighlight = undefined;
    this.marbleLabel = undefined;

    const s1Weights = getStage1Weights(booth, customStage1Weights);
    this.buildStageVisual(this.stage1Container, booth.stage1, s1Weights, 1);
    this.buildStageVisual(
      this.stage2Container,
      booth.stage2,
      booth.stage2.outcomes.map((o) => o.advertisedWeight),
      2
    );

    this.layoutScene();
  }

  private buildStageVisual(
    parent: Phaser.GameObjects.Container,
    stage: StageConfig,
    weights: number[],
    stageNum: 1 | 2
  ): void {
    // Stage nameplate below apparatus
    const plateBg = this.add.rectangle(0, stageNum === 1 ? 104 : 84, 178, 24, 0x2b160c, 0.88).setStrokeStyle(2, 0xd4a24c, 0.9);
    const plateTxt = this.add
      .text(0, stageNum === 1 ? 104 : 84, `STAGE ${stageNum}: ${stage.name.toUpperCase()}`, {
        fontFamily: '"Varela Round", sans-serif',
        fontSize: '11px',
        color: '#ffe9b8',
      })
      .setOrigin(0.5, 0.5);
    parent.add([plateBg, plateTxt]);

    if (stage.type === 'spinner') {
      const radius = stageNum === 1 ? 82 : 66;
      const rig = this.createSpinnerRig(stage, weights, radius);
      parent.add(rig.container);
      if (stageNum === 1) this.spinner1 = rig;
      else this.spinner2 = rig;
    } else if (stage.type === 'coin') {
      const shadow = this.add.ellipse(0, 48, 96, 26, 0x000000, 0.36);
      this.coinSprite = this.add.image(0, -4, 'spr_coin').setDisplaySize(108, 108);
      const badgeBg = this.add.rectangle(0, 50, 92, 24, 0x451a03, 0.92).setStrokeStyle(2, 0xf2c14e, 1);
      this.coinBadge = this.add
        .text(0, 50, 'HEADS', {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: '15px',
          color: '#ffe082',
        })
        .setOrigin(0.5, 0.5);
      parent.add([shadow, this.coinSprite, badgeBg, this.coinBadge]);
    } else if (stage.type === 'die') {
      const shadow = this.add.ellipse(0, 50, 96, 26, 0x000000, 0.36);
      this.dieSprite = this.add.image(0, -4, 'spr_die').setDisplaySize(106, 106);
      const badgeBg = this.add.rectangle(0, 50, 88, 24, 0x451a03, 0.92).setStrokeStyle(2, 0xf2c14e, 1);
      this.dieBadge = this.add
        .text(0, 50, 'ROLL: 1', {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: '15px',
          color: '#ffe082',
        })
        .setOrigin(0.5, 0.5);
      parent.add([shadow, this.dieSprite, badgeBg, this.dieBadge]);
    } else if (stage.type === 'marble_bag') {
      const shadow = this.add.ellipse(0, 52, 106, 26, 0x000000, 0.38);
      this.bagSprite = this.add.image(-16, 0, 'spr_bag').setDisplaySize(108, 108);
      this.poppedMarble = this.add.circle(46, 8, 22, 0xd62839, 1).setStrokeStyle(3, 0xfff3d1, 0.95);
      this.marbleHighlight = this.add.circle(39, 1, 6, 0xffffff, 0.72);
      this.marbleLabel = this.add
        .text(46, 42, 'RUBY', {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: '14px',
          color: '#ffe082',
          stroke: '#2b1206',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5);
      parent.add([shadow, this.bagSprite, this.poppedMarble, this.marbleHighlight, this.marbleLabel]);
    }
  }

  private createSpinnerRig(stage: StageConfig, weights: number[], radius: number): SpinnerRig {
    const container = this.add.container(0, -4);
    const wheel = this.add.container(0, 0);

    // Outer mahogany & brass shadow/bezel
    const dropShadow = this.add.circle(0, 6, radius + 12, 0x000000, 0.36);
    const brassOuter = this.add.circle(0, 0, radius + 10, 0xb8822e, 1).setStrokeStyle(4, 0x5c3711, 1);
    const brassInner = this.add.circle(0, 0, radius + 4, 0xf2c96b, 1);

    const g = this.add.graphics();
    const totalW = weights.reduce((a, b) => a + b, 0);
    const angles: SpinnerRig['angles'] = [];
    let cursor = -Math.PI / 2;

    stage.outcomes.forEach((o, i) => {
      const frac = weights[i] / totalW;
      const sweep = frac * Math.PI * 2;
      const start = cursor;
      const end = cursor + sweep;
      const mid = (start + end) * 0.5;
      cursor = end;

      const colorNum = Phaser.Display.Color.HexStringToColor(o.color).color;
      g.fillStyle(colorNum, 1);
      g.beginPath();
      g.moveTo(0, 0);
      g.arc(0, 0, radius, start, end, false);
      g.closePath();
      g.fillPath();

      g.lineStyle(2.5, 0xfff1cc, 0.92);
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(start) * radius, Math.sin(start) * radius);
      g.strokePath();

      // Golden brass peg on outer rim
      g.fillStyle(0xffdf7e, 1);
      g.fillCircle(Math.cos(start) * (radius - 4), Math.sin(start) * (radius - 4), 3.5);

      // Wedge label
      const labelDist = radius * 0.62;
      const lx = Math.cos(mid) * labelDist;
      const ly = Math.sin(mid) * labelDist;
      const lbl = this.add
        .text(lx, ly, o.shortLabel, {
          fontFamily: '"Lilita One", Georgia, serif',
          fontSize: radius >= 75 ? '20px' : '16px',
          color: '#fffdf7',
          stroke: '#241007',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5);
      wheel.add(lbl);

      angles.push({ id: o.id, start, end, mid, color: o.color, label: o.label });
    });

    wheel.addAt(g, 0);

    // Center antique brass hub
    const hub = this.add.circle(0, 0, 14, 0xd8a243, 1).setStrokeStyle(3, 0x4f2c0b, 1);
    const hubDot = this.add.circle(0, 0, 5, 0xfff2c2, 1);

    // Top brass pointer triangle
    const pointer = this.add.graphics();
    pointer.fillStyle(0xffd66b, 1);
    pointer.lineStyle(3, 0x4f2c0b, 1);
    pointer.beginPath();
    pointer.moveTo(-11, -(radius + 16));
    pointer.lineTo(11, -(radius + 16));
    pointer.lineTo(0, -(radius - 8));
    pointer.closePath();
    pointer.fillPath();
    pointer.strokePath();

    container.add([dropShadow, brassOuter, brassInner, wheel, hub, hubDot, pointer]);

    return {
      container,
      wheel,
      pointer,
      radius,
      angles,
      currentAngle: 0,
      targetAngle: 0,
      spinning: false,
      spinElapsed: 0,
      spinDuration: 0.85,
      startAngle: 0,
      lastTickSlice: -1,
    };
  }

  private spinRigToOutcome(rig: SpinnerRig, outcomeId: string, duration: number, fullSpins: number): void {
    const slice = rig.angles.find((a) => a.id === outcomeId) || rig.angles[0];
    // Pointer is at -PI/2; we want slice.mid + wheelAngle === -PI/2 (mod 2PI)
    const jitter = (Math.random() - 0.5) * (slice.end - slice.start) * 0.55;
    const desiredFinal = -Math.PI / 2 - (slice.mid + jitter);
    const currentNorm = ((rig.currentAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const desiredNorm = ((desiredFinal % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    let delta = desiredNorm - currentNorm;
    if (delta < 0) delta += Math.PI * 2;

    rig.startAngle = rig.currentAngle;
    rig.targetAngle = rig.currentAngle + fullSpins * Math.PI * 2 + delta;
    rig.spinElapsed = 0;
    rig.spinDuration = duration;
    rig.spinning = true;
    rig.lastTickSlice = -1;
  }

  private animateCoin(s2Id: string, duration: number): void {
    if (!this.coinSprite || !this.coinBadge) return;
    playSfx('coin', { volume: 0.55, jitter: 0.08 });
    this.tweens.killTweensOf(this.coinSprite);
    this.coinSprite.setScale(108 / 256, 108 / 256);
    this.tweens.add({
      targets: this.coinSprite,
      scaleY: 0.06,
      duration: Math.max(70, (duration * 1000) / 6),
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (this.coinBadge) {
          this.coinBadge.setText(s2Id.toUpperCase());
        }
      },
    });
  }

  private animateDie(outcomeId: string, duration: number): void {
    if (!this.dieSprite || !this.dieBadge) return;
    playSfx('dice', { volume: 0.55, jitter: 0.1 });
    this.tweens.killTweensOf(this.dieSprite);
    this.dieSprite.setAngle(0);
    this.tweens.add({
      targets: this.dieSprite,
      angle: 360,
      y: -18,
      duration: Math.max(120, duration * 500),
      yoyo: true,
      ease: 'Back.easeOut',
      onComplete: () => {
        if (this.dieSprite) {
          this.dieSprite.setAngle(0);
          this.dieSprite.setY(-4);
        }
        if (this.dieBadge) {
          this.dieBadge.setText(`ROLL: ${outcomeId}`);
        }
      },
    });
  }

  private animateMarbleBag(s2Id: string, duration: number): void {
    if (!this.bagSprite || !this.poppedMarble || !this.marbleLabel || !this.activeBooth) return;
    playSfx('marble', { volume: 0.6, jitter: 0.1 });
    const outcome = this.activeBooth.stage2.outcomes.find((o) => o.id === s2Id);
    const colorHex = outcome ? Phaser.Display.Color.HexStringToColor(outcome.color).color : 0xd62839;

    this.tweens.killTweensOf(this.bagSprite);
    this.tweens.add({
      targets: this.bagSprite,
      angle: { from: -10, to: 10 },
      duration: 75,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.bagSprite?.setAngle(0),
    });

    this.poppedMarble.setFillStyle(colorHex, 1);
    this.poppedMarble.setScale(0.2);
    this.tweens.add({
      targets: this.poppedMarble,
      scale: 1,
      duration: Math.max(140, duration * 450),
      ease: 'Back.easeOut',
    });
    this.marbleLabel.setText(outcome ? outcome.label.toUpperCase() : s2Id.toUpperCase());
  }

  private spawnGoldBurst(count: number): void {
    const pos = this.getApparatusCenter();
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 130;
      const dot = this.add.circle(pos.x, pos.y, 3 + Math.random() * 4, 0xffe066, 0.95).setDepth(16);
      this.sparkleParticles.push({
        dot,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 35,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.55,
      });
    }
  }

  public stepSimulation(dtSeconds: number): void {
    this.elapsedTime += dtSeconds;

    // Twinkle marquee bulbs
    this.marqueeBulbs.forEach((b, i) => {
      const pulse = 0.55 + 0.45 * Math.sin(this.elapsedTime * 4.2 + i * 0.7);
      b.setAlpha(pulse);
    });

    // Gentle idle demo spin on title screen
    if (this.isTitleMode && this.spinner1 && !this.spinner1.spinning) {
      this.spinner1.currentAngle += dtSeconds * 0.85;
      this.spinner1.wheel.setRotation(this.spinner1.currentAngle);
    }

    // Update active spinner rigs
    this.updateSpinnerRig(this.spinner1, dtSeconds);
    this.updateSpinnerRig(this.spinner2, dtSeconds);

    // Gold convergence aura pulse
    if (this.glowRing) {
      if (this.goldGlowActive) {
        const p = 0.16 + 0.12 * Math.sin(this.elapsedTime * 5.0);
        this.glowRing.setFillStyle(0xffd24d, p);
        this.glowRing.setScale(1.0 + 0.06 * Math.sin(this.elapsedTime * 3.5));
        if (Math.random() < dtSeconds * 7) {
          this.spawnGoldBurst(1);
        }
      } else {
        this.glowRing.setFillStyle(0xffd24d, 0);
      }
    }

    // Update gold sparkle particles
    for (let i = this.sparkleParticles.length - 1; i >= 0; i--) {
      const p = this.sparkleParticles[i];
      p.life += dtSeconds;
      if (p.life >= p.maxLife) {
        p.dot.destroy();
        this.sparkleParticles.splice(i, 1);
        continue;
      }
      p.dot.x += p.vx * dtSeconds;
      p.dot.y += p.vy * dtSeconds;
      p.vy += 120 * dtSeconds;
      p.dot.setAlpha(1 - p.life / p.maxLife);
    }
  }

  private updateSpinnerRig(rig: SpinnerRig | undefined, dt: number): void {
    if (!rig || !rig.spinning) return;
    rig.spinElapsed += dt;
    const t = Math.min(1, rig.spinElapsed / rig.spinDuration);
    // Cubic ease-out
    const eased = 1 - Math.pow(1 - t, 3);
    rig.currentAngle = rig.startAngle + (rig.targetAngle - rig.startAngle) * eased;
    rig.wheel.setRotation(rig.currentAngle);

    // Tick sound on wedge crossing
    const sliceCount = rig.angles.length;
    const sliceIdx = Math.floor((((rig.currentAngle % (Math.PI * 2)) + Math.PI * 2) / (Math.PI * 2)) * sliceCount);
    if (sliceIdx !== rig.lastTickSlice) {
      rig.lastTickSlice = sliceIdx;
      playSfx('tick', { volume: 0.35, jitter: 0.1, minGapMs: 42 });
    }

    if (t >= 1) {
      rig.spinning = false;
      rig.currentAngle = rig.targetAngle;
      rig.wheel.setRotation(rig.currentAngle);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }
}
