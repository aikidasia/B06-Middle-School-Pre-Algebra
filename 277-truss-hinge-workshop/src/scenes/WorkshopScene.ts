import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { SHIFT_CHALLENGES } from '../data/challenges';
import { solveChallengeGeometry } from '../systems/geometry';
import { workshopAudio } from '../systems/audio';
import {
  GameScreen,
  GameStateSnapshot,
  RoundPhase,
  TriangleGeometry,
  TrussChallenge,
  TrussPart,
  TrussVerdict,
  Vec2,
} from '../types';

export interface WorkshopEvents {
  ready: [];
  stateChanged: [GameStateSnapshot];
  feedback: [
    {
      correct: boolean;
      heading: string;
      math: string;
      isLastContract: boolean;
      gameOver: boolean;
    },
  ];
  tremor: [boolean];
  shiftEnded: [{ victory: boolean; score: number; bestCombo: number; highScore: number }];
}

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

interface TrayCardUI {
  part: TrussPart;
  index: number;
  container: Phaser.GameObjects.Container;
  bg: Phaser.GameObjects.Graphics;
  icon: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  subLabel: Phaser.GameObjects.Text;
  homeX: number;
  homeY: number;
  width: number;
  height: number;
  pinned: boolean;
}

interface LayoutMetrics {
  w: number;
  h: number;
  topHudH: number;
  bottomZoneH: number;
  jigCenterX: number;
  deckY: number;
  pxPerMeter: number;
  compact: boolean;
}

export class WorkshopScene extends Phaser.Scene {
  public readonly bus = new EventEmitter<WorkshopEvents>();

  private screen: GameScreen = 'title';
  private phase: RoundPhase = 'pinning';
  private score = 0;
  private highScore = 0;
  private combo = 0;
  private bestCombo = 1;
  private lives = 3;
  private readonly maxLives = 3;
  private contractIndex = 0;
  private pinnedMask: [boolean, boolean, boolean] = [false, false, false];
  private currentChallenge: TrussChallenge = SHIFT_CHALLENGES[0];
  private currentGeom: TriangleGeometry = solveChallengeGeometry(SHIFT_CHALLENGES[0]);

  // Animation timers (deterministic via update dt)
  private elapsed = 0;
  private hingeAnimT = 0;
  private hingeLockedPlayed = false;
  private truckT = 0;
  private tremorTimer = 0;
  private tremorActive = false;
  private tremorTriggeredThisRound = false;
  private tremorBonusAwarded = false;
  private verdictCorrectPending = false;
  private titleDemoT = 0;

  // Layout
  private layout!: LayoutMetrics;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private jigGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private sparkGfx!: Phaser.GameObjects.Graphics;

  private girderBase!: Phaser.GameObjects.Image;
  private girderLeft!: Phaser.GameObjects.Image;
  private girderRight!: Phaser.GameObjects.Image;
  private bracketA!: Phaser.GameObjects.Image;
  private bracketB!: Phaser.GameObjects.Image;
  private bracketC!: Phaser.GameObjects.Image;
  private pinA!: Phaser.GameObjects.Image;
  private pinB!: Phaser.GameObjects.Image;
  private pinC!: Phaser.GameObjects.Image;
  private truckSprite!: Phaser.GameObjects.Image;

  private dimTexts: Phaser.GameObjects.Text[] = [];
  private calloutText!: Phaser.GameObjects.Text;
  private loadBadgeText!: Phaser.GameObjects.Text;

  // Interactive Tray
  private trayCards: TrayCardUI[] = [];
  private draggingIndex: number | null = null;
  private dragStartPos: Vec2 = { x: 0, y: 0 };
  private dragMoved = false;

  // Particles
  private sparks: SparkParticle[] = [];

  // Bound handlers for clean shutdown
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'WorkshopScene' });
  }

  public setInitialRecords(highScore: number, bestCombo: number): void {
    this.highScore = Math.max(this.highScore, highScore);
    this.bestCombo = Math.max(this.bestCombo, bestCombo);
  }

  preload(): void {
    this.load.image('drafting_board', 'assets/backgrounds/drafting_board.png');
    this.load.image('brass_pin', 'assets/sprites/brass_pin.png');
    this.load.image('steel_girder', 'assets/sprites/steel_girder.png');
    this.load.image('angle_bracket', 'assets/sprites/angle_bracket.png');
    this.load.image('test_truck', 'assets/sprites/test_truck.png');
  }

  create(): void {
    this.sparks = [];
    this.trayCards = [];
    this.draggingIndex = null;
    this.dimTexts = [];

    this.layout = this.computeLayout(this.scale.width, this.scale.height);

    // Background drafting board
    this.bgImage = this.add.image(this.layout.w * 0.5, this.layout.h * 0.5, 'drafting_board');
    this.bgImage.setDepth(0);

    // Graphics layers
    this.jigGfx = this.add.graphics().setDepth(2);

    // Girder & bracket sprites (reused per round)
    this.girderBase = this.add.image(0, 0, 'steel_girder').setOrigin(0, 0.5).setDepth(5).setVisible(false);
    this.girderLeft = this.add.image(0, 0, 'steel_girder').setOrigin(0, 0.5).setDepth(6).setVisible(false);
    this.girderRight = this.add.image(0, 0, 'steel_girder').setOrigin(0, 0.5).setDepth(6).setVisible(false);

    this.bracketA = this.add.image(0, 0, 'angle_bracket').setOrigin(0.5, 0.5).setDepth(4).setVisible(false);
    this.bracketB = this.add.image(0, 0, 'angle_bracket').setOrigin(0.5, 0.5).setDepth(4).setVisible(false);
    this.bracketC = this.add.image(0, 0, 'angle_bracket').setOrigin(0.5, 0.5).setDepth(4).setVisible(false);

    // Brass pivot pins
    this.pinA = this.add.image(0, 0, 'brass_pin').setOrigin(0.5, 0.5).setDepth(10);
    this.pinB = this.add.image(0, 0, 'brass_pin').setOrigin(0.5, 0.5).setDepth(10);
    this.pinC = this.add.image(0, 0, 'brass_pin').setOrigin(0.5, 0.5).setDepth(10);

    // Live vector angle arcs, rulers, gap arrows
    this.overlayGfx = this.add.graphics().setDepth(11);

    // Load-test flatbed truck
    this.truckSprite = this.add.image(-300, 0, 'test_truck').setOrigin(0.5, 0.5).setDepth(14).setVisible(false);

    // Golden spark & dust particle graphics
    this.sparkGfx = this.add.graphics().setDepth(18);

    // Dimension & angle labels (pool of 6)
    for (let i = 0; i < 6; i++) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#f4eedc',
          backgroundColor: 'rgba(13, 27, 42, 0.86)',
          padding: { x: 6, y: 3 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(12)
        .setVisible(false);
      this.dimTexts.push(txt);
    }

    // Center blueprint status callout
    this.calloutText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#ffd36e',
        backgroundColor: 'rgba(12, 25, 40, 0.90)',
        padding: { x: 12, y: 5 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15)
      .setVisible(false);

    // Floating truck load test badge
    this.loadBadgeText = this.add
      .text(0, 0, '', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '17px',
        fontStyle: 'bold',
        color: '#43d18d',
        backgroundColor: 'rgba(12, 25, 40, 0.92)',
        padding: { x: 10, y: 4 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(16)
      .setVisible(false);

    // Global pointer move/up for dragging tray parts
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.draggingIndex === null || this.screen !== 'playing' || this.phase !== 'pinning') return;
      const card = this.trayCards[this.draggingIndex];
      if (!card || card.pinned) return;
      const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, this.dragStartPos.x, this.dragStartPos.y);
      if (dist > 8) this.dragMoved = true;
      card.container.setPosition(pointer.x, pointer.y);
      card.container.setScale(1.06);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.draggingIndex === null) return;
      const idx = this.draggingIndex;
      this.draggingIndex = null;
      const card = this.trayCards[idx];
      if (!card || card.pinned) return;

      // Tap anywhere on card OR drag up toward jig pins the part
      const draggedUp = pointer.y < this.layout.h - this.layout.bottomZoneH + 35;
      if (!this.dragMoved || draggedUp) {
        this.pinPart(idx);
      } else {
        // Snap back to tray home
        this.tweens.add({
          targets: card.container,
          x: card.homeX,
          y: card.homeY,
          scale: 1,
          duration: 180,
          ease: 'Back.easeOut',
        });
      }
    });

    // Resize listener with clean teardown
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layout = this.computeLayout(gameSize.width, gameSize.height);
      this.applyLayout();
    };
    this.scale.on('resize', this.onResizeBound);
    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      this.clearTrayCards();
    });

    this.applyLayout();
    this.emitState();
    this.bus.emit('ready');
  }

  private computeLayout(w: number, h: number): LayoutMetrics {
    const compact = h < 480 || w < 720;
    const topHudH = compact ? 56 : 82;
    const bottomZoneH = compact ? 92 : 138;
    const jigH = Math.max(180, h - topHudH - bottomZoneH);
    const jigCenterX = w * 0.5;
    const deckY = topHudH + jigH * 0.74;
    const pxPerMeter = Math.min((w * 0.56) / 10, (jigH * 0.62) / 6.2);
    return {
      w,
      h,
      topHudH,
      bottomZoneH,
      jigCenterX,
      deckY,
      pxPerMeter: Math.max(22, Math.min(68, pxPerMeter)),
      compact,
    };
  }

  private applyLayout(): void {
    const { w, h } = this.layout;
    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scale = Math.max(w / 2048, h / 1024);
      this.bgImage.setScale(scale);
    }
    this.rebuildTrayCardsLayout();
  }

  // ---- Public Game Controls ----

  public startNewShift(): void {
    workshopAudio.unlockAndStartBgm();
    workshopAudio.playSfx('ui_click');
    this.screen = 'playing';
    this.score = 0;
    this.combo = 0;
    this.lives = this.maxLives;
    this.contractIndex = 0;
    this.loadContract(0);
  }

  public loadContract(index: number): void {
    this.contractIndex = index;
    this.currentChallenge = SHIFT_CHALLENGES[index % SHIFT_CHALLENGES.length];
    this.currentGeom = solveChallengeGeometry(this.currentChallenge);
    this.phase = 'pinning';
    this.pinnedMask = [false, false, false];
    this.hingeAnimT = 0;
    this.hingeLockedPlayed = false;
    this.truckT = 0;
    this.tremorActive = false;
    this.tremorTimer = 0;
    this.tremorTriggeredThisRound = false;
    this.tremorBonusAwarded = false;
    this.truckSprite.setVisible(false);
    this.calloutText.setVisible(false);
    this.loadBadgeText.setVisible(false);
    this.bus.emit('tremor', false);

    this.buildTrayCards();
    this.emitState();
  }

  public pinNextPart(): boolean {
    if (this.screen !== 'playing' || this.phase !== 'pinning') return false;
    const nextIdx = this.pinnedMask.findIndex((p) => !p);
    if (nextIdx === -1) return false;
    this.pinPart(nextIdx);
    return true;
  }

  public pinPart(index: number): void {
    if (this.screen !== 'playing' || this.phase !== 'pinning') return;
    if (index < 0 || index > 2 || this.pinnedMask[index]) return;

    this.pinnedMask[index] = true;
    const card = this.trayCards[index];
    if (card) {
      card.pinned = true;
      card.container.setPosition(card.homeX, card.homeY);
      card.container.setScale(0.95);
      card.container.setAlpha(0.38);
      card.subLabel.setText('PINNED ✓');
      card.subLabel.setColor('#43d18d');
    }

    workshopAudio.playSfx('pin_click', { rate: 0.94 + index * 0.08 });
    if (navigator.vibrate) navigator.vibrate(12);

    // Spawn a tiny brass click spark at the corresponding pin
    const pins = this.getScreenPins(1.0);
    const sparkTarget = index === 0 ? pins.a : index === 1 ? pins.b : pins.c;
    this.spawnSparks(sparkTarget.x, sparkTarget.y, 10, 0xffd36e);

    // Check if all 3 parts are now pinned
    if (this.pinnedMask[0] && this.pinnedMask[1] && this.pinnedMask[2]) {
      this.phase = 'animating_hinge';
      this.hingeAnimT = 0;
      this.hingeLockedPlayed = false;
      this.setTrayVisible(false);
    }

    this.emitState();
  }

  public submitVerdict(verdict: TrussVerdict): void {
    if (this.screen !== 'playing' || this.phase !== 'verdict') return;

    const correct = verdict === this.currentChallenge.verdict;
    this.verdictCorrectPending = correct;

    if (correct) {
      this.combo += 1;
      this.bestCombo = Math.max(this.bestCombo, this.combo);
      const mult = 1 + Math.min(this.combo - 1, 5) * 0.25;
      const basePts = 200;
      let earned = Math.round(basePts * mult);

      if (this.currentChallenge.hasTremor && this.currentChallenge.verdict === 'unique' && !this.tremorBonusAwarded) {
        this.tremorBonusAwarded = true;
        earned += 150;
      }

      this.score += earned;
      if (this.score > this.highScore) {
        this.highScore = this.score;
      }

      if (this.combo >= 2) {
        workshopAudio.playSfx('combo_chime');
      } else {
        workshopAudio.playSfx('magnetic_lock');
      }

      if (this.currentChallenge.verdict !== 'impossible') {
        // Launch miniature load-test truck across the bridge truss!
        this.phase = 'truck_test';
        this.truckT = 0;
        this.truckSprite.setVisible(true);
        workshopAudio.playSfx('truck_rumble');
        if (this.currentChallenge.hasTremor && !this.tremorTriggeredThisRound) {
          this.triggerTremor();
        }
        this.emitState();
      } else {
        // Rejected unsafe span immediately
        this.phase = 'feedback';
        this.calloutText
          .setText('REJECTED — BRIDGE SAVED!')
          .setColor('#43d18d')
          .setVisible(true);
        this.emitState();
        this.emitFeedback(true);
      }
    } else {
      // Wrong verdict
      workshopAudio.playSfx('wrong_buzz');
      this.cameras.main.shake(220, 0.008);
      this.combo = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.phase = 'feedback';
      this.emitState();
      this.emitFeedback(false);
    }
  }

  public nextContract(): void {
    if (this.screen !== 'playing') return;
    workshopAudio.playSfx('ui_click');

    if (this.lives <= 0) {
      this.screen = 'gameover';
      this.emitState();
      this.bus.emit('shiftEnded', {
        victory: false,
        score: this.score,
        bestCombo: this.bestCombo,
        highScore: this.highScore,
      });
      return;
    }

    if (this.contractIndex + 1 >= SHIFT_CHALLENGES.length) {
      this.screen = 'victory';
      this.emitState();
      this.bus.emit('shiftEnded', {
        victory: true,
        score: this.score,
        bestCombo: this.bestCombo,
        highScore: this.highScore,
      });
      return;
    }

    this.loadContract(this.contractIndex + 1);
  }

  public stepSimulation(seconds: number): void {
    const dt = 1 / 60;
    const steps = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < steps; i++) {
      this.advanceTick(dt);
    }
  }

  public getStateSnapshot(): GameStateSnapshot {
    const pinnedCount = this.pinnedMask.filter(Boolean).length;
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      highScore: this.highScore,
      combo: this.combo,
      bestCombo: this.bestCombo,
      lives: this.lives,
      maxLives: this.maxLives,
      contractIndex: this.contractIndex,
      totalContracts: SHIFT_CHALLENGES.length,
      pinnedCount,
      currentVerdict: this.screen === 'playing' ? this.currentChallenge.verdict : null,
      currentMode: this.screen === 'playing' ? this.currentChallenge.mode : null,
      tremorActive: this.tremorActive,
      player: {
        pinnedParts: pinnedCount,
        combo: this.combo,
        score: this.score,
      },
    };
  }

  private emitState(): void {
    this.bus.emit('stateChanged', this.getStateSnapshot());
  }

  private emitFeedback(correct: boolean): void {
    const ch = this.currentChallenge;
    const verdictWord =
      ch.verdict === 'unique'
        ? 'UNIQUE TRUSS'
        : ch.verdict === 'multiple'
          ? 'MANY TRIANGLES'
          : 'NO TRIANGLE';
    const heading = correct
      ? ch.verdict === 'impossible'
        ? 'UNSAFE SPAN REJECTED!'
        : `TRUSS CERTIFIED · ${ch.truckTons}t PASS!`
      : `MISMATCH — ANSWER: ${verdictWord}`;

    this.bus.emit('feedback', {
      correct,
      heading,
      math: `${ch.formulaSummary} — ${ch.explanation}`,
      isLastContract: this.contractIndex + 1 >= SHIFT_CHALLENGES.length,
      gameOver: this.lives <= 0,
    });
  }

  // ---- Interactive Component Tray ----

  private clearTrayCards(): void {
    for (const card of this.trayCards) {
      card.container.destroy(true);
    }
    this.trayCards = [];
  }

  private setTrayVisible(visible: boolean): void {
    for (const card of this.trayCards) {
      card.container.setVisible(visible);
    }
  }

  private buildTrayCards(): void {
    this.clearTrayCards();
    const parts = this.currentChallenge.parts;
    for (let i = 0; i < 3; i++) {
      const part = parts[i];
      const container = this.add.container(0, 0).setDepth(13);
      const bg = this.add.graphics();
      const iconKey = part.kind === 'side' ? 'steel_girder' : 'angle_bracket';
      const icon = this.add.image(0, -10, iconKey).setOrigin(0.5, 0.5);

      const label = this.add
        .text(0, 18, `${part.label} ${part.kind === 'side' ? 'GIRDER' : 'ANGLE'}`, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '15px',
          fontStyle: 'bold',
          color: '#f4eedc',
        })
        .setOrigin(0.5, 0.5);

      const subLabel = this.add
        .text(0, 35, 'TAP OR DRAG', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '10px',
          color: '#e6b14a',
        })
        .setOrigin(0.5, 0.5);

      container.add([bg, icon, label, subLabel]);
      container.setInteractive(new Phaser.Geom.Rectangle(-95, -45, 190, 90), Phaser.Geom.Rectangle.Contains);

      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        if (this.screen !== 'playing' || this.phase !== 'pinning') return;
        if (this.pinnedMask[i]) return;
        workshopAudio.unlockAndStartBgm();
        this.draggingIndex = i;
        this.dragStartPos = { x: pointer.x, y: pointer.y };
        this.dragMoved = false;
        container.setDepth(20);
      });

      this.trayCards.push({
        part,
        index: i,
        container,
        bg,
        icon,
        label,
        subLabel,
        homeX: 0,
        homeY: 0,
        width: 190,
        height: 86,
        pinned: false,
      });
    }
    this.rebuildTrayCardsLayout();
  }

  private rebuildTrayCardsLayout(): void {
    if (this.trayCards.length === 0) return;
    const { w, h, compact } = this.layout;
    const cardW = Math.min(206, Math.max(116, (w - 64) / 3 - 14));
    const cardH = compact ? 68 : 88;
    const gap = compact ? 10 : 18;
    const totalW = cardW * 3 + gap * 2;
    const startX = (w - totalW) * 0.5 + cardW * 0.5;
    const centerY = h - (compact ? 44 : 62);

    for (let i = 0; i < this.trayCards.length; i++) {
      const card = this.trayCards[i];
      card.width = cardW;
      card.height = cardH;
      card.homeX = startX + i * (cardW + gap);
      card.homeY = centerY;

      card.bg.clear();
      card.bg.fillStyle(0x0e1d2f, 0.92);
      card.bg.fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 10);
      card.bg.lineStyle(2, 0xe6b14a, 0.72);
      card.bg.strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 10);

      if (card.part.kind === 'side') {
        const lenRatio = Phaser.Math.Clamp(card.part.value / 10, 0.48, 1.0);
        const targetW = (cardW - 28) * lenRatio;
        card.icon.setDisplaySize(targetW, compact ? 18 : 24);
        card.icon.setPosition(0, compact ? -14 : -17);
      } else {
        const s = compact ? 30 : 40;
        card.icon.setDisplaySize(s, s);
        card.icon.setPosition(0, compact ? -13 : -16);
      }

      card.label.setFontSize(compact ? '13px' : '15px');
      card.label.setPosition(0, compact ? 12 : 16);
      card.subLabel.setVisible(!compact);
      card.subLabel.setPosition(0, 32);

      card.container.setInteractive(
        new Phaser.Geom.Rectangle(-cardW * 0.5, -cardH * 0.5, cardW, cardH),
        Phaser.Geom.Rectangle.Contains,
      );

      if (this.draggingIndex !== i) {
        card.container.setPosition(card.homeX, card.homeY);
      }
      card.container.setVisible(this.screen === 'playing' && this.phase === 'pinning');
    }
  }

  // ---- Main Update Loop ----

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.advanceTick(dt);
  }

  private advanceTick(dt: number): void {
    this.elapsed += dt;

    // Update tremor timer
    if (this.tremorActive) {
      this.tremorTimer -= dt;
      if (this.tremorTimer <= 0) {
        this.tremorActive = false;
        this.bus.emit('tremor', false);
      }
    }

    // Update particles
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.sparks.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }

    // Title screen live ambient truss demo
    if (this.screen === 'title') {
      this.titleDemoT += dt;
      this.renderTitleDemo();
      this.renderSparks();
      return;
    }

    // Speed bonus from combo multiplier!
    const comboSpeed = 1 + Math.min(this.combo, 5) * 0.14;

    if (this.phase === 'animating_hinge') {
      this.hingeAnimT = Math.min(1, this.hingeAnimT + dt * 1.15 * comboSpeed);

      // Trigger lock/snap feedback at key moment
      if (!this.hingeLockedPlayed) {
        if (this.currentGeom.closes && this.hingeAnimT >= 0.96) {
          this.hingeLockedPlayed = true;
          workshopAudio.playSfx('magnetic_lock');
          const pins = this.getScreenPins(1.0);
          this.spawnSparks(pins.c.x, pins.c.y, 28, this.currentChallenge.verdict === 'multiple' ? 0x58c9f5 : 0xffd36e);
          this.cameras.main.shake(110, 0.004);
          if (this.currentChallenge.hasTremor && this.currentChallenge.verdict !== 'unique') {
            this.triggerTremor();
          }
        } else if (!this.currentGeom.closes && this.hingeAnimT >= 0.78) {
          this.hingeLockedPlayed = true;
          workshopAudio.playSfx('metallic_snap');
          const pins = this.getScreenPins(1.0);
          this.spawnSparks((pins.a.x + pins.b.x) * 0.5, pins.a.y, 18, 0xef5b52);
          this.cameras.main.shake(130, 0.005);
        }
      }

      if (this.hingeAnimT >= 1) {
        this.phase = 'verdict';
        this.emitState();
      }
    } else if (this.phase === 'truck_test') {
      this.truckT += dt * 0.68 * comboSpeed;
      if (this.truckT >= 1) {
        this.truckT = 1;
        this.truckSprite.setVisible(false);
        this.loadBadgeText.setVisible(false);
        this.phase = 'feedback';
        this.emitState();
        this.emitFeedback(this.verdictCorrectPending);
      }
    }

    this.renderWorkshopJig();
    this.renderSparks();
  }

  private triggerTremor(): void {
    if (this.tremorTriggeredThisRound) return;
    this.tremorTriggeredThisRound = true;
    this.tremorActive = true;
    this.tremorTimer = 1.25;
    workshopAudio.playSfx('tremor_rumble');
    this.cameras.main.shake(950, 0.0075);
    this.bus.emit('tremor', true);
    // Dust motes
    for (let i = 0; i < 14; i++) {
      this.sparks.push({
        x: Phaser.Math.Between(80, Math.max(100, this.layout.w - 80)),
        y: Phaser.Math.Between(80, Math.max(100, this.layout.h - 140)),
        vx: Phaser.Math.FloatBetween(-25, 25),
        vy: Phaser.Math.FloatBetween(-20, 20),
        life: 0.85,
        maxLife: 0.85,
        size: Phaser.Math.FloatBetween(2, 4),
        color: 0xe6b14a,
      });
    }
  }

  private spawnSparks(x: number, y: number, count: number, color: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.22, 0.22);
      const spd = Phaser.Math.FloatBetween(85, 260);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: Phaser.Math.FloatBetween(0.28, 0.58),
        maxLife: 0.58,
        size: Phaser.Math.FloatBetween(2.5, 5.5),
        color,
      });
    }
  }

  // ---- Screen Coordinate Helpers ----

  private getScreenPins(scaleMult = 1.0): { a: Vec2; b: Vec2; c: Vec2; cAlt?: Vec2 } {
    const g = this.currentGeom;
    const ppm = this.layout.pxPerMeter * scaleMult;
    const midX = (g.a.x + g.b.x) * 0.5;
    const jitterX = this.tremorActive ? Math.sin(this.elapsed * 58) * 3.5 : 0;
    const jitterY = this.tremorActive ? Math.cos(this.elapsed * 64) * 2.5 : 0;

    const toScreen = (pt: Vec2): Vec2 => ({
      x: this.layout.jigCenterX + (pt.x - midX) * ppm + jitterX,
      y: this.layout.deckY + pt.y * ppm + jitterY,
    });

    return {
      a: toScreen(g.a),
      b: toScreen(g.b),
      c: toScreen(g.c),
      cAlt: g.cAlt ? toScreen(g.cAlt) : undefined,
    };
  }

  // ---- Renderers ----

  private renderTitleDemo(): void {
    this.jigGfx.clear();
    this.overlayGfx.clear();
    this.hideDimTexts();
    this.calloutText.setVisible(false);
    this.loadBadgeText.setVisible(false);
    this.truckSprite.setVisible(false);
    this.bracketA.setVisible(false);
    this.bracketB.setVisible(false);
    this.bracketC.setVisible(false);

    const { jigCenterX, deckY, pxPerMeter } = this.layout;
    const basePx = 8 * pxPerMeter;
    const a = { x: jigCenterX - basePx * 0.5, y: deckY };
    const b = { x: jigCenterX + basePx * 0.5, y: deckY };
    const c = { x: jigCenterX - basePx * 0.12, y: deckY - 4.8 * pxPerMeter };

    this.drawBridgeAbutments(a, b);
    this.placeGirder(this.girderBase, a, b);
    this.placeGirder(this.girderLeft, a, c);
    this.placeGirder(this.girderRight, b, c);
    this.placePin(this.pinA, a, 1);
    this.placePin(this.pinB, b, 1);
    this.placePin(this.pinC, c, 1);

    // Subtle pulsing gold arcs
    const pulse = 0.55 + 0.35 * Math.sin(this.titleDemoT * 2.2);
    this.drawAngleArc(a, b, c, 34, 0xe6b14a, pulse);
    this.drawAngleArc(b, c, a, 34, 0xe6b14a, pulse);
    this.drawAngleArc(c, a, b, 34, 0xe6b14a, pulse);
  }

  private renderWorkshopJig(): void {
    this.jigGfx.clear();
    this.overlayGfx.clear();
    this.hideDimTexts();

    const ch = this.currentChallenge;
    const g = this.currentGeom;

    // Live AAA scale breathing when locked
    let activeScale = 1.0;
    if (ch.mode === 'AAA' && g.closes && (this.phase === 'verdict' || this.phase === 'truck_test' || this.phase === 'feedback')) {
      activeScale = 0.94 + 0.18 * Math.sin(this.elapsed * 2.3);
    }

    const pins = this.getScreenPins(activeScale);
    const refPins = this.getScreenPins(1.0);

    // Draw bridge abutments and drafting deck line
    this.drawBridgeAbutments(refPins.a, refPins.b);

    // Subtle drag guide tether if dragging a part from tray
    if (this.draggingIndex !== null && this.phase === 'pinning') {
      const card = this.trayCards[this.draggingIndex];
      const target = this.draggingIndex === 0 ? refPins.a : this.draggingIndex === 1 ? refPins.b : refPins.c;
      this.overlayGfx.lineStyle(2, 0xffd36e, 0.65);
      this.drawDashedLine(this.overlayGfx, card.container.x, card.container.y, target.x, target.y, 8, 6);
    }

    // Reset sprite visibilities before placing active ones
    this.girderBase.setVisible(false);
    this.girderLeft.setVisible(false);
    this.girderRight.setVisible(false);
    this.bracketA.setVisible(false);
    this.bracketB.setVisible(false);
    this.bracketC.setVisible(false);

    const p0 = this.pinnedMask[0];
    const p1 = this.pinnedMask[1];
    const p2 = this.pinnedMask[2];
    const allPinned = p0 && p1 && p2;

    // Pin markers (show empty pulsing socket rings while pinning)
    this.placePin(this.pinA, pins.a, p0 ? 1 : 0.45);
    this.placePin(this.pinB, pins.b, p1 ? 1 : 0.45);
    this.placePin(this.pinC, pins.c, p2 && g.closes ? 1 : 0.3);

    if (this.phase === 'pinning') {
      const pulse = 18 + Math.sin(this.elapsed * 6) * 4;
      this.overlayGfx.lineStyle(2, 0xffd36e, 0.7);
      if (!p0) this.overlayGfx.strokeCircle(refPins.a.x, refPins.a.y, pulse);
      if (!p1) this.overlayGfx.strokeCircle(refPins.b.x, refPins.b.y, pulse);
      if (!p2) this.overlayGfx.strokeCircle(refPins.c.x, refPins.c.y, pulse);
    }

    // ---- Mode-Specific Rendering ----
    const easeT = Phaser.Math.Easing.Cubic.Out(this.hingeAnimT);

    if (ch.mode === 'SSS') {
      if (p0) {
        this.placeGirder(this.girderBase, pins.a, pins.b);
        this.showDimText(0, (pins.a.x + pins.b.x) * 0.5, pins.a.y + 26, `${g.sideAB}m`, '#f4eedc');
      }

      if (g.closes) {
        // Left & Right arms swing from open position to Apex C
        const targetAngA = Math.atan2(pins.c.y - pins.a.y, pins.c.x - pins.a.x);
        const startAngA = -Math.PI * 0.72;
        const curAngA = allPinned ? Phaser.Math.Linear(startAngA, targetAngA, easeT) : startAngA;

        const targetAngB = Math.atan2(pins.c.y - pins.b.y, pins.c.x - pins.b.x);
        const startAngB = -Math.PI * 0.28;
        const curAngB = allPinned ? Phaser.Math.Linear(startAngB, targetAngB, easeT) : startAngB;

        const lenLeft = g.sideAC * this.layout.pxPerMeter;
        const lenRight = g.sideBC * this.layout.pxPerMeter;

        if (p1) {
          const tipL = { x: pins.a.x + Math.cos(curAngA) * lenLeft, y: pins.a.y + Math.sin(curAngA) * lenLeft };
          this.placeGirder(this.girderLeft, pins.a, tipL);
          this.showDimText(1, (pins.a.x + tipL.x) * 0.5 - 24, (pins.a.y + tipL.y) * 0.5 - 10, `${g.sideAC}m`, '#f4eedc');
        }
        if (p2) {
          const tipR = { x: pins.b.x + Math.cos(curAngB) * lenRight, y: pins.b.y + Math.sin(curAngB) * lenRight };
          this.placeGirder(this.girderRight, pins.b, tipR);
          this.showDimText(2, (pins.b.x + tipR.x) * 0.5 + 24, (pins.b.y + tipR.y) * 0.5 - 10, `${g.sideBC}m`, '#f4eedc');
        }

        if (allPinned && this.hingeAnimT >= 0.96) {
          this.drawAngleArc(pins.a, pins.b, pins.c, 32, 0x43d18d, 0.9);
          this.drawAngleArc(pins.b, pins.c, pins.a, 32, 0x43d18d, 0.9);
          this.drawAngleArc(pins.c, pins.a, pins.b, 32, 0x43d18d, 0.9);
          this.placePin(this.pinC, pins.c, 1.15);
          if (this.tremorActive) {
            this.drawTremorHoldLines(pins.a, pins.b, pins.c);
          }
        }
      } else {
        // SSS IMPOSSIBLE (a + b <= c): Arms swing down and fall flat!
        const fallT = allPinned ? Math.min(1, this.hingeAnimT / 0.78) : 0;
        const bounce = allPinned && this.hingeAnimT > 0.78 ? Math.sin((this.hingeAnimT - 0.78) * Math.PI * 4.5) * 0.08 * (1 - this.hingeAnimT) : 0;
        const angA = Phaser.Math.Linear(-Math.PI * 0.36, 0, Phaser.Math.Easing.Bounce.Out(fallT)) - Math.abs(bounce);
        const angB = Phaser.Math.Linear(-Math.PI * 0.64, -Math.PI, Phaser.Math.Easing.Bounce.Out(fallT)) + Math.abs(bounce);

        const lenLeft = (g.leftArmLen ?? g.sideAC) * this.layout.pxPerMeter;
        const lenRight = (g.rightArmLen ?? g.sideBC) * this.layout.pxPerMeter;

        let tipL = pins.a;
        let tipR = pins.b;

        if (p1) {
          tipL = { x: pins.a.x + Math.cos(angA) * lenLeft, y: pins.a.y + Math.sin(angA) * lenLeft };
          this.placeGirder(this.girderLeft, pins.a, tipL, 0xf2a59d);
          this.showDimText(1, (pins.a.x + tipL.x) * 0.5, tipL.y - 24, `${g.sideAC}m`, '#ffb3ab');
        }
        if (p2) {
          tipR = { x: pins.b.x + Math.cos(angB) * lenRight, y: pins.b.y + Math.sin(angB) * lenRight };
          this.placeGirder(this.girderRight, pins.b, tipR, 0xf2a59d);
          this.showDimText(2, (pins.b.x + tipR.x) * 0.5, tipR.y - 24, `${g.sideBC}m`, '#ffb3ab');
        }

        this.pinC.setVisible(false);

        if (allPinned && this.hingeAnimT >= 0.78) {
          const gapM = Math.round((g.sideAB - (g.sideAC + g.sideBC)) * 10) / 10;
          const gapY = pins.a.y - 46;
          this.overlayGfx.lineStyle(3, 0xef5b52, 0.95);
          if (gapM > 0.05) {
            this.overlayGfx.lineBetween(tipL.x, gapY, tipR.x, gapY);
            this.overlayGfx.lineBetween(tipL.x, gapY - 8, tipL.x, gapY + 8);
            this.overlayGfx.lineBetween(tipR.x, gapY - 8, tipR.x, gapY + 8);
          }
          const msg =
            gapM > 0.05
              ? `${g.sideAC} + ${g.sideBC} = ${g.sideAC + g.sideBC} < ${g.sideAB} (GAP: ${gapM}m!)`
              : `${g.sideAC} + ${g.sideBC} = ${g.sideAB} — COLLAPSES FLAT!`;
          this.calloutText
            .setPosition(this.layout.jigCenterX, pins.a.y - 84)
            .setText(msg)
            .setColor('#ff7b72')
            .setVisible(true);
        }
      }
    } else if (ch.mode === 'SAS') {
      if (p0) {
        this.placeGirder(this.girderBase, pins.a, pins.b);
        this.showDimText(0, (pins.a.x + pins.b.x) * 0.5, pins.a.y + 26, `${g.sideAB}m`, '#f4eedc');
      }
      if (p1) {
        this.placeBracket(this.bracketA, pins.a);
        this.drawAngleArc(pins.a, pins.b, pins.c, 36, 0xffd36e, 0.95);
        this.showDimText(3, pins.a.x + 48, pins.a.y - 26, `${g.angleA}°`, '#ffd36e');
      }
      if (p2) {
        const curC = allPinned
          ? { x: Phaser.Math.Linear(pins.a.x, pins.c.x, easeT), y: Phaser.Math.Linear(pins.a.y, pins.c.y, easeT) }
          : pins.c;
        this.placeGirder(this.girderLeft, pins.a, curC);
        this.showDimText(1, (pins.a.x + curC.x) * 0.5 - 24, (pins.a.y + curC.y) * 0.5 - 8, `${g.sideAC}m`, '#f4eedc');
      }
      if (allPinned) {
        const curBToC = {
          x: Phaser.Math.Linear(pins.b.x, pins.c.x, easeT),
          y: Phaser.Math.Linear(pins.b.y, pins.c.y, easeT),
        };
        this.placeGirder(this.girderRight, pins.b, curBToC);
        if (this.hingeAnimT >= 0.96) {
          this.placePin(this.pinC, pins.c, 1.15);
          this.showDimText(2, (pins.b.x + pins.c.x) * 0.5 + 28, (pins.b.y + pins.c.y) * 0.5 - 8, `${g.sideBC}m`, '#43d18d');
        }
      }
    } else if (ch.mode === 'ASA') {
      if (p0) {
        this.placeGirder(this.girderBase, pins.a, pins.b);
        this.showDimText(0, (pins.a.x + pins.b.x) * 0.5, pins.a.y + 26, `${g.sideAB}m`, '#f4eedc');
      }
      if (p1) {
        this.placeBracket(this.bracketA, pins.a);
        this.showDimText(3, pins.a.x + 44, pins.a.y - 26, `${g.angleA}°`, '#ffd36e');
      }
      if (p2) {
        this.placeBracket(this.bracketB, pins.b);
        this.showDimText(4, pins.b.x - 44, pins.b.y - 26, `${g.angleB}°`, '#ffd36e');
      }

      if (g.closes && allPinned) {
        const curL = { x: Phaser.Math.Linear(pins.a.x, pins.c.x, easeT), y: Phaser.Math.Linear(pins.a.y, pins.c.y, easeT) };
        const curR = { x: Phaser.Math.Linear(pins.b.x, pins.c.x, easeT), y: Phaser.Math.Linear(pins.b.y, pins.c.y, easeT) };
        this.placeGirder(this.girderLeft, pins.a, curL);
        this.placeGirder(this.girderRight, pins.b, curR);
        this.drawAngleArc(pins.a, pins.b, pins.c, 34, 0xffd36e, 0.9);
        this.drawAngleArc(pins.b, pins.c, pins.a, 34, 0xffd36e, 0.9);
        if (this.hingeAnimT >= 0.96) {
          this.placePin(this.pinC, pins.c, 1.15);
          this.showDimText(5, pins.c.x, pins.c.y - 30, `${g.angleC}°`, '#43d18d');
          if (this.tremorActive) {
            this.drawTremorHoldLines(pins.a, pins.b, pins.c);
          }
        }
      } else if (!g.closes && allPinned) {
        // Diverging rays!
        this.pinC.setVisible(false);
        const rayLen = 4.2 * this.layout.pxPerMeter * easeT;
        const radA = -((g.rayAngleA ?? 100) * Math.PI) / 180;
        const radB = -Math.PI + ((g.rayAngleB ?? 95) * Math.PI) / 180;
        const endA = { x: pins.a.x + Math.cos(radA) * rayLen, y: pins.a.y + Math.sin(radA) * rayLen };
        const endB = { x: pins.b.x + Math.cos(radB) * rayLen, y: pins.b.y + Math.sin(radB) * rayLen };
        this.placeGirder(this.girderLeft, pins.a, endA, 0xf2a59d);
        this.placeGirder(this.girderRight, pins.b, endB, 0xf2a59d);

        this.overlayGfx.lineStyle(2.5, 0xef5b52, 0.85);
        this.drawDashedLine(this.overlayGfx, endA.x, endA.y, endA.x + Math.cos(radA) * 55, endA.y + Math.sin(radA) * 55, 7, 5);
        this.drawDashedLine(this.overlayGfx, endB.x, endB.y, endB.x + Math.cos(radB) * 55, endB.y + Math.sin(radB) * 55, 7, 5);

        if (this.hingeAnimT >= 0.78) {
          this.calloutText
            .setPosition(this.layout.jigCenterX, pins.a.y - 115)
            .setText(`${g.angleA}° + ${g.angleB}° = ${g.angleA + g.angleB}° >= 180° — RAYS DIVERGE!`)
            .setColor('#ff7b72')
            .setVisible(true);
        }
      }
    } else if (ch.mode === 'AAA') {
      // Draw ghost reference triangles to clearly visualize "Many Similar Triangles"
      if (allPinned && this.hingeAnimT >= 0.85) {
        for (const ghostScale of [0.74, 1.12]) {
          const gp = this.getScreenPins(ghostScale);
          this.overlayGfx.lineStyle(1.8, 0x58c9f5, 0.42);
          this.drawDashedLine(this.overlayGfx, gp.a.x, gp.a.y, gp.b.x, gp.b.y, 7, 5);
          this.drawDashedLine(this.overlayGfx, gp.a.x, gp.a.y, gp.c.x, gp.c.y, 7, 5);
          this.drawDashedLine(this.overlayGfx, gp.b.x, gp.b.y, gp.c.x, gp.c.y, 7, 5);
        }
      }

      if (p0) {
        this.placeBracket(this.bracketA, pins.a);
        this.showDimText(3, pins.a.x + 42, pins.a.y - 24, `${g.angleA}°`, '#58c9f5');
      }
      if (p1) {
        this.placeBracket(this.bracketB, pins.b);
        this.showDimText(4, pins.b.x - 42, pins.b.y - 24, `${g.angleB}°`, '#58c9f5');
      }
      if (p2) {
        this.placeBracket(this.bracketC, pins.c);
        this.showDimText(5, pins.c.x, pins.c.y - 30, `${g.angleC}°`, '#58c9f5');
      }

      if (allPinned) {
        this.placeGirder(this.girderBase, pins.a, pins.b, 0x9ce2ff);
        this.placeGirder(this.girderLeft, pins.a, pins.c, 0x9ce2ff);
        this.placeGirder(this.girderRight, pins.b, pins.c, 0x9ce2ff);
        this.drawAngleArc(pins.a, pins.b, pins.c, 32, 0x58c9f5, 0.9);
        this.drawAngleArc(pins.b, pins.c, pins.a, 32, 0x58c9f5, 0.9);
        this.drawAngleArc(pins.c, pins.a, pins.b, 32, 0x58c9f5, 0.9);

        if (this.hingeAnimT >= 0.95) {
          const pct = Math.round(activeScale * 100);
          this.calloutText
            .setPosition(this.layout.jigCenterX, pins.a.y + 34)
            .setText(`SIMILAR TRIANGLES · SCALE ${pct}% (SAME ANGLES!)`)
            .setColor('#58c9f5')
            .setVisible(true);
        }
      }
    } else if (ch.mode === 'SSA') {
      // SSA Ambiguous case: fixed side AC at angleA, swinging side BC alternating between b1 and b2!
      const b1 = pins.b;
      const b2 = pins.cAlt ?? pins.b;
      const toggleWave = 0.5 + 0.5 * Math.sin(this.elapsed * 1.9);
      const activeB =
        allPinned && this.hingeAnimT >= 0.95
          ? { x: Phaser.Math.Linear(b1.x, b2.x, Phaser.Math.Easing.Sine.InOut(toggleWave)), y: b1.y }
          : b1;

      if (p0) {
        this.placeGirder(this.girderLeft, pins.a, pins.c);
        this.showDimText(1, (pins.a.x + pins.c.x) * 0.5 - 22, (pins.a.y + pins.c.y) * 0.5 - 12, `${g.sideAC}m`, '#f4eedc');
      }
      if (p1) {
        this.placeBracket(this.bracketA, pins.a);
        this.drawAngleArc(pins.a, b1, pins.c, 36, 0xffd36e, 0.9);
        this.showDimText(3, pins.a.x + 48, pins.a.y - 22, `${g.angleA}°`, '#ffd36e');
      }
      if (p2) {
        // Draw dashed compass arc from C with radius sideBC
        const rPx = g.sideBC * this.layout.pxPerMeter;
        this.overlayGfx.lineStyle(2, 0x58c9f5, 0.55);
        this.overlayGfx.beginPath();
        this.overlayGfx.arc(pins.c.x, pins.c.y, rPx, Math.PI * 0.18, Math.PI * 0.82, false);
        this.overlayGfx.strokePath();

        // Draw both valid snap pins on the base ray
        this.overlayGfx.fillStyle(0x58c9f5, 0.8);
        this.overlayGfx.fillCircle(b1.x, b1.y, 7);
        this.overlayGfx.fillCircle(b2.x, b2.y, 7);

        // Active swinging girder
        const tip = allPinned
          ? { x: Phaser.Math.Linear(pins.c.x, activeB.x, easeT), y: Phaser.Math.Linear(pins.c.y, activeB.y, easeT) }
          : b1;
        this.placeGirder(this.girderRight, pins.c, tip, 0x9ce2ff);
        this.placeGirder(this.girderBase, pins.a, activeB, 0x8fb0c7);
        this.placePin(this.pinB, activeB, 1.0);
        this.showDimText(2, (pins.c.x + tip.x) * 0.5 + 24, (pins.c.y + tip.y) * 0.5, `${g.sideBC}m`, '#58c9f5');

        if (allPinned && this.hingeAnimT >= 0.95) {
          this.calloutText
            .setPosition(this.layout.jigCenterX, pins.a.y + 34)
            .setText('2 VALID SNAP PINS — ACUTE OR OBTUSE!')
            .setColor('#58c9f5')
            .setVisible(true);
        }
      }
    }

    // ---- Load-Test Truck ----
    if (this.phase === 'truck_test') {
      const startX = refPins.a.x - 140;
      const endX = refPins.b.x + 140;
      const tx = Phaser.Math.Linear(startX, endX, this.truckT);
      const bounce = Math.sin(this.elapsed * 26) * 1.5;
      const flex =
        ch.verdict === 'multiple' ? Math.sin(this.truckT * Math.PI) * 7 : 0;
      const truckScale = Math.max(0.24, Math.min(0.42, this.layout.pxPerMeter / 118));
      this.truckSprite
        .setVisible(true)
        .setScale(truckScale)
        .setPosition(tx, refPins.a.y - 26 * (truckScale / 0.34) + bounce + flex);

      this.loadBadgeText
        .setVisible(true)
        .setPosition(tx, this.truckSprite.y - 34)
        .setText(`${ch.truckTons}t LOAD TEST`)
        .setColor(ch.verdict === 'unique' ? '#43d18d' : '#58c9f5');
    }
  }

  private drawBridgeAbutments(a: Vec2, b: Vec2): void {
    const g = this.jigGfx;
    const deckY = a.y;
    const leftEdge = Math.max(24, a.x - 120);
    const rightEdge = Math.min(this.layout.w - 24, b.x + 120);

    // Subtle blueprint horizontal datum line
    g.lineStyle(1.5, 0x7cb3d8, 0.35);
    g.lineBetween(leftEdge, deckY, rightEdge, deckY);

    // Left & right steel abutment blocks
    g.fillStyle(0x21384f, 0.88);
    g.lineStyle(2, 0x8da9bf, 0.7);
    g.fillRoundedRect(leftEdge, deckY - 12, Math.max(28, a.x - leftEdge - 6), 24, 4);
    g.strokeRoundedRect(leftEdge, deckY - 12, Math.max(28, a.x - leftEdge - 6), 24, 4);

    g.fillRoundedRect(b.x + 6, deckY - 12, Math.max(28, rightEdge - b.x - 6), 24, 4);
    g.strokeRoundedRect(b.x + 6, deckY - 12, Math.max(28, rightEdge - b.x - 6), 24, 4);

    // Millimeter ruler ticks beneath span
    const tickY = deckY + 12;
    const spanPx = Math.max(10, b.x - a.x);
    const ticks = Math.max(4, Math.round(spanPx / this.layout.pxPerMeter));
    g.lineStyle(1, 0x9ec5e0, 0.4);
    for (let i = 0; i <= ticks; i++) {
      const tx = a.x + (spanPx * i) / ticks;
      g.lineBetween(tx, tickY, tx, tickY + (i % 2 === 0 ? 7 : 4));
    }
  }

  private drawTremorHoldLines(a: Vec2, b: Vec2, c: Vec2): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 24);
    this.overlayGfx.lineStyle(4, 0x43d18d, 0.65 * pulse);
    this.overlayGfx.lineBetween(a.x, a.y, b.x, b.y);
    this.overlayGfx.lineBetween(a.x, a.y, c.x, c.y);
    this.overlayGfx.lineBetween(b.x, b.y, c.x, c.y);
  }

  private placeGirder(img: Phaser.GameObjects.Image, p1: Vec2, p2: Vec2, tint?: number): void {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.max(12, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    const thickness = Math.max(18, Math.min(30, this.layout.pxPerMeter * 0.48));
    // steel_girder.png eyelets sit at ~8% and ~92% of width (84% center-to-center)
    const totalLen = dist / 0.84;
    img.setVisible(true);
    img.setPosition(p1.x, p1.y);
    img.setRotation(ang);
    img.setDisplaySize(totalLen, thickness);
    img.setOrigin(0.08, 0.5);
    if (tint !== undefined) {
      img.setTint(tint);
    } else {
      img.clearTint();
    }
  }

  private placePin(img: Phaser.GameObjects.Image, p: Vec2, scaleBoost: number): void {
    const sz = Math.max(22, Math.min(34, this.layout.pxPerMeter * 0.58)) * scaleBoost;
    img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(sz, sz);
  }

  private placeBracket(img: Phaser.GameObjects.Image, p: Vec2): void {
    const sz = Math.max(42, Math.min(64, this.layout.pxPerMeter * 1.15));
    img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(sz, sz).setAlpha(0.92);
  }

  private drawAngleArc(vertex: Vec2, p1: Vec2, p2: Vec2, radius: number, color: number, alpha: number): void {
    const a1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x);
    const a2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x);
    let diff = a2 - a1;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    this.overlayGfx.lineStyle(2.5, color, alpha);
    this.overlayGfx.beginPath();
    this.overlayGfx.arc(vertex.x, vertex.y, radius, a1, a1 + diff, diff < 0);
    this.overlayGfx.strokePath();
  }

  private drawDashedLine(
    gfx: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dash: number,
    gap: number,
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 1) return;
    const ux = (x2 - x1) / dist;
    const uy = (y2 - y1) / dist;
    let d = 0;
    while (d < dist) {
      const next = Math.min(dist, d + dash);
      gfx.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * next, y1 + uy * next);
      d += dash + gap;
    }
  }

  private hideDimTexts(): void {
    for (const t of this.dimTexts) {
      t.setVisible(false);
    }
  }

  private showDimText(slot: number, x: number, y: number, text: string, color: string): void {
    const t = this.dimTexts[slot];
    if (!t) return;
    t.setPosition(x, y).setText(text).setColor(color).setVisible(true);
  }

  private renderSparks(): void {
    this.sparkGfx.clear();
    for (const p of this.sparks) {
      const a = Phaser.Math.Clamp(p.life / p.maxLife, 0, 1);
      this.sparkGfx.fillStyle(p.color, a);
      this.sparkGfx.fillCircle(p.x, p.y, p.size * a);
      this.sparkGfx.fillStyle(0xffffff, a * 0.7);
      this.sparkGfx.fillCircle(p.x, p.y, p.size * a * 0.45);
    }
  }
}
