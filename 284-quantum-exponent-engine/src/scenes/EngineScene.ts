import EventEmitter from 'eventemitter3';
import Phaser from 'phaser';
import type { SoundBank } from '../audio/soundBank';
import { CUSTOM_GEAR_PARTS, RULE_BY_ID, RULE_GEARS } from '../data/parts';
import {
  applyRuleToExpr,
  buildExpandedClue,
  exprEquals,
  formatExpr,
  generateEquation,
  getValidRules,
} from '../math/exponentEngine';
import type { EquationSpec, ExprNode, GameStateSnapshot, RuleType } from '../types';
import type { BannerSpec } from '../ui/hudController';

interface GearNode {
  rule: RuleType;
  slotIndex: number;
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc;
  labelPlate: Phaser.GameObjects.Graphics;
  nameText: Phaser.GameObjects.Text;
  formulaText: Phaser.GameObjects.Text;
  baseScale: number;
  spinSpeed: number;
  boostSpin: number;
  isHovered: boolean;
  sparkHighlighted: boolean;
}

interface CustomSocketNode {
  index: number;
  x: number;
  y: number;
  ring: Phaser.GameObjects.Arc;
  gearSprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

interface EnergyPulse {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  t: number;
  speed: number;
  color: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
  isSteam: boolean;
}

export class EngineScene extends Phaser.Scene {
  private bus!: EventEmitter;
  private soundBank!: SoundBank;

  // Layout coordinates
  private boardW = 1280;
  private boardH = 720;
  private emitterPos = { x: 200, y: 360 };
  private corePos = { x: 1080, y: 360 };
  private hubPos = { x: 640, y: 375 };
  private gearSlots: Array<{ x: number; y: number }> = [];

  // Visual objects
  private bgImage!: Phaser.GameObjects.Image;
  private conduitGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private surgeBorderGfx!: Phaser.GameObjects.Graphics;
  private gearNodes = new Map<RuleType, GearNode>();
  private customSockets: CustomSocketNode[] = [];

  // Input Emitter & Draggable Exponent Ring
  private emitterContainer!: Phaser.GameObjects.Container;
  private emitterRingGfx!: Phaser.GameObjects.Graphics;
  private emitterExprText!: Phaser.GameObjects.Text;
  private dragRing!: Phaser.GameObjects.Container;
  private dragRingText!: Phaser.GameObjects.Text;
  private isDraggingRing = false;

  // Output Core
  private coreContainer!: Phaser.GameObjects.Container;
  private coreSprite!: Phaser.GameObjects.Image;
  private coreTargetText!: Phaser.GameObjects.Text;
  private corePulse = 0;

  // Particles & Pulses
  private pulses: EnergyPulse[] = [];
  private particles: SparkParticle[] = [];
  private ambientTime = 0;
  private sparkBeamRule: RuleType | null = null;
  private sparkBeamTimer = 0;

  // Game State
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private score = 0;
  private solved = 0;
  private streak = 0;
  private surgeCharge = 0;
  private surgeActive = false;
  private surgeRemainingEqs = 0;
  private sparks = 3;
  private overloads = 0;
  private unlockedParts: string[] = [];
  private installedParts: string[] = [];
  private currentEq!: EquationSpec;
  private currentExpr!: ExprNode;
  private rhythmDuration = 22;
  private rhythmRemaining = 22;
  private isTransitioningEq = false;
  private isPaused = false;

  private boundResize?: () => void;

  constructor() {
    super({ key: 'EngineScene' });
  }

  public configure(bus: EventEmitter, soundBank: SoundBank, saved?: { unlockedParts?: string[]; installedParts?: string[] }): void {
    this.bus = bus;
    this.soundBank = soundBank;
    if (saved?.unlockedParts) this.unlockedParts = [...saved.unlockedParts];
    if (saved?.installedParts) this.installedParts = [...saved.installedParts];
  }

  public init(): void {
    this.isDraggingRing = false;
    this.isTransitioningEq = false;
    this.pulses = [];
    this.particles = [];
    this.gearNodes.clear();
    this.customSockets = [];
    this.sparkBeamRule = null;
    this.sparkBeamTimer = 0;
  }

  public preload(): void {
    this.load.image('engine_board', 'assets/backgrounds/engine_board.png');
    this.load.image('output_core', 'assets/sprites/output_core.png');
    this.load.image('custom_gear', 'assets/sprites/custom_gear.png');
    for (const gear of RULE_GEARS) {
      this.load.image(gear.spriteKey, gear.spritePath);
    }
  }

  public create(): void {
    this.boardW = this.scale.width;
    this.boardH = this.scale.height;

    // Background
    this.bgImage = this.add.image(this.boardW / 2, this.boardH / 2, 'engine_board');
    this.bgImage.setDepth(0);

    // Surge border glow & conduit graphics
    this.surgeBorderGfx = this.add.graphics().setDepth(1);
    this.conduitGfx = this.add.graphics().setDepth(2);

    // Create 3 Custom Engine Bay sockets
    this.createCustomSockets();

    // Create Output Core
    this.createOutputCore();

    // Create 5 Interactive Rule Gears
    this.createRuleGears();

    // Create Input Emitter & Draggable Exponent Ring
    this.createInputEmitter();

    // Particle / Beam FX layer on top of gears
    this.fxGfx = this.add.graphics().setDepth(20);

    // Compute initial layout
    this.computeLayout();
    this.loadNextEquation(0);

    // Resize handling with clean teardown
    this.boundResize = () => {
      this.boardW = this.scale.width;
      this.boardH = this.scale.height;
      this.computeLayout();
    };
    this.scale.on('resize', this.boundResize);

    // Pointer drag handling for the Exponent Ring
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingRing) return;
      this.dragRing.setPosition(pointer.x, pointer.y);
      this.updateHoverFromPoint(pointer.x, pointer.y);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDraggingRing) return;
      this.isDraggingRing = false;
      this.dragRing.setVisible(false);
      const hitRule = this.findGearAtPoint(pointer.x, pointer.y);
      if (hitRule && this.screen === 'playing') {
        this.applyRule(hitRule);
      }
    });

    this.events.once('shutdown', () => {
      if (this.boundResize) {
        this.scale.off('resize', this.boundResize);
      }
    });

    // Notify main & HUD that scene is live
    this.emitState();
    this.bus.emit('scene:ready');
  }

  private createCustomSockets(): void {
    for (let i = 0; i < 3; i++) {
      const ring = this.add.circle(0, 0, 26, 0x0b121e, 0.82).setDepth(4);
      ring.setStrokeStyle(2, 0xc6933d, 0.65);

      const gearSprite = this.add.image(0, 0, 'custom_gear').setDepth(5).setVisible(false);
      gearSprite.setDisplaySize(54, 54);

      const label = this.add
        .text(0, 0, `BAY ${i + 1}`, {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#9eb3cc',
          stroke: '#08101a',
          strokeThickness: 3,
        })
        .setOrigin(0.5)
        .setDepth(6);

      ring.setInteractive({ useHandCursor: true });
      ring.on('pointerdown', () => {
        if (this.screen === 'playing') {
          this.bus.emit('scene:openBay');
        }
      });

      this.customSockets.push({ index: i, x: 0, y: 0, ring, gearSprite, label });
    }
  }

  private createOutputCore(): void {
    this.coreContainer = this.add.container(0, 0).setDepth(8);
    this.coreSprite = this.add.image(0, 0, 'output_core');
    const tag = this.add
      .text(0, -68, 'OUTPUT CORE', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#f0c975',
        stroke: '#070d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    const backing = this.add.rectangle(0, 68, 120, 32, 0x0a1320, 0.92);
    backing.setStrokeStyle(1.5, 0x34f59a, 0.85);

    this.coreTargetText = this.add
      .text(0, 68, 'x⁷', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#34f59a',
      })
      .setOrigin(0.5);

    this.coreContainer.add([this.coreSprite, tag, backing, this.coreTargetText]);
  }

  private createRuleGears(): void {
    RULE_GEARS.forEach((spec, idx) => {
      const container = this.add.container(0, 0).setDepth(10);
      const halo = this.add.circle(0, 0, 56, spec.colorInt, 0.12);
      halo.setStrokeStyle(2.5, spec.colorInt, 0.65);

      const sprite = this.add.image(0, 0, spec.spriteKey);
      const labelPlate = this.add.graphics();

      const nameText = this.add
        .text(0, 62, `[${spec.keyNum}] ${spec.name}`, {
          fontFamily: 'Chakra Petch, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: spec.colorHex,
          stroke: '#070d16',
          strokeThickness: 3,
        })
        .setOrigin(0.5);

      const formulaText = this.add
        .text(0, 79, spec.formula, {
          fontFamily: 'Space Mono, monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: '#e5f0ff',
        })
        .setOrigin(0.5);

      container.add([halo, sprite, labelPlate, nameText, formulaText]);

      const hitCircle = new Phaser.Geom.Circle(0, 0, 60);
      container.setInteractive(hitCircle, Phaser.Geom.Circle.Contains);
      if (container.input) container.input.cursor = 'pointer';

      const node: GearNode = {
        rule: spec.id,
        slotIndex: idx,
        container,
        sprite,
        halo,
        labelPlate,
        nameText,
        formulaText,
        baseScale: 0.42,
        spinSpeed: (idx % 2 === 0 ? 1 : -1) * 0.42,
        boostSpin: 0,
        isHovered: false,
        sparkHighlighted: false,
      };

      container.on('pointerover', () => {
        node.isHovered = true;
      });
      container.on('pointerout', () => {
        node.isHovered = false;
      });
      container.on('pointerdown', () => {
        if (this.screen !== 'playing' || this.isTransitioningEq) return;
        this.applyRule(spec.id);
      });

      this.gearNodes.set(spec.id, node);
    });
  }

  private createInputEmitter(): void {
    this.emitterContainer = this.add.container(0, 0).setDepth(12);
    this.emitterRingGfx = this.add.graphics();

    const tag = this.add
      .text(0, -64, 'EXPONENT STREAM', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#38f2ff',
        stroke: '#070d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.emitterExprText = this.add
      .text(0, 0, 'x³ · x⁴', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#08111c',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    const dragHint = this.add
      .text(0, 62, 'DRAG OR CLICK GEAR', {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f0c975',
        stroke: '#070d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5);

    this.emitterContainer.add([this.emitterRingGfx, tag, this.emitterExprText, dragHint]);

    const hit = new Phaser.Geom.Circle(0, 0, 56);
    this.emitterContainer.setInteractive(hit, Phaser.Geom.Circle.Contains);
    if (this.emitterContainer.input) this.emitterContainer.input.cursor = 'grab';
    this.emitterContainer.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.isTransitioningEq) return;
      this.isDraggingRing = true;
      this.dragRingText.setText(formatExpr(this.currentExpr));
      this.dragRing.setPosition(pointer.x, pointer.y).setVisible(true);
      this.soundBank.play('gear_clink', { volume: 0.5, rate: 1.2 });
    });

    // Floating dragged Exponent Ring
    this.dragRing = this.add.container(0, 0).setDepth(25).setVisible(false);
    const dragHalo = this.add.circle(0, 0, 44, 0x38f2ff, 0.2);
    dragHalo.setStrokeStyle(3, 0x38f2ff, 0.95);
    this.dragRingText = this.add
      .text(0, 0, '', {
        fontFamily: 'Space Mono, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#070d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.dragRing.add([dragHalo, this.dragRingText]);
  }

  private computeLayout(): void {
    const w = this.boardW;
    const h = this.boardH;

    // Cover background cleanly
    const bgTex = this.textures.get('engine_board').getSourceImage();
    const scaleBg = Math.max(w / bgTex.width, h / bgTex.height);
    this.bgImage.setPosition(w / 2, h / 2).setScale(scaleBg);

    const compact = w < 900 || h < 500;
    const topSafe = compact ? 72 : 112;
    const bottomSafe = compact ? 68 : 82;
    const usableH = Math.max(180, h - topSafe - bottomSafe);
    const centerY = topSafe + usableH * 0.46;

    this.hubPos = { x: w * 0.5, y: centerY };
    this.emitterPos = { x: Math.max(76, w * 0.125), y: centerY };
    this.corePos = { x: Math.min(w - 76, w * 0.875), y: centerY };

    // 5 gear slots arranged in a balanced sleek pentagon-arc in the center bay
    const rx = Math.min(w * 0.23, compact ? 185 : 265);
    const ry = Math.min(usableH * 0.34, compact ? 76 : 148);

    // 3 gears across upper arc, 2 across lower arc for maximum legibility & zero label overlap
    this.gearSlots = compact
      ? [
          { x: this.hubPos.x - rx * 0.92, y: this.hubPos.y - ry * 0.52 },
          { x: this.hubPos.x, y: this.hubPos.y - ry * 0.72 },
          { x: this.hubPos.x + rx * 0.92, y: this.hubPos.y - ry * 0.52 },
          { x: this.hubPos.x - rx * 0.54, y: this.hubPos.y + ry * 0.58 },
          { x: this.hubPos.x + rx * 0.54, y: this.hubPos.y + ry * 0.58 },
        ]
      : [
          { x: this.hubPos.x - rx * 0.88, y: this.hubPos.y - ry * 0.72 },
          { x: this.hubPos.x, y: this.hubPos.y - ry * 1.04 },
          { x: this.hubPos.x + rx * 0.88, y: this.hubPos.y - ry * 0.72 },
          { x: this.hubPos.x - rx * 0.54, y: this.hubPos.y + ry * 0.78 },
          { x: this.hubPos.x + rx * 0.54, y: this.hubPos.y + ry * 0.78 },
        ];

    const gearSize = compact ? Math.min(58, usableH * 0.24) : Math.min(112, usableH * 0.27);
    const gearScale = gearSize / 256;

    for (const node of this.gearNodes.values()) {
      const slot = this.gearSlots[node.slotIndex];
      node.baseScale = gearScale;
      node.container.setPosition(slot.x, slot.y);
      node.sprite.setScale(gearScale);
      node.halo.setRadius(gearSize * 0.52);

      const plateY = gearSize * 0.52 + (compact ? 4 : 8);
      const plateW = compact ? 104 : 138;
      const plateH = compact ? 27 : 36;
      node.labelPlate.clear();
      node.labelPlate.fillStyle(0x0b1320, 0.92);
      node.labelPlate.lineStyle(1.5, RULE_BY_ID[node.rule].colorInt, 0.75);
      node.labelPlate.fillRoundedRect(-plateW / 2, plateY, plateW, plateH, 7);
      node.labelPlate.strokeRoundedRect(-plateW / 2, plateY, plateW, plateH, 7);

      node.nameText.setPosition(0, plateY + (compact ? 8 : 11)).setFontSize(compact ? '10px' : '13px');
      node.formulaText.setPosition(0, plateY + (compact ? 19 : 26)).setFontSize(compact ? '9px' : '11px');
    }

    // Emitter & Core positioning
    this.emitterContainer.setPosition(this.emitterPos.x, this.emitterPos.y);
    this.emitterContainer.setScale(compact ? 0.74 : 1);

    this.coreContainer.setPosition(this.corePos.x, this.corePos.y);
    const coreScale = (compact ? 74 : 118) / 256;
    this.coreSprite.setScale(coreScale);
    this.coreContainer.setScale(compact ? 0.78 : 1);

    // Position 3 Custom Engine Bay sockets neatly below the Output Core / Emitter sides
    const sockRadius = compact ? 18 : 26;
    const sockY = compact ? Math.min(h - bottomSafe - 24, centerY + ry * 0.96) : Math.min(h - bottomSafe - 24, centerY + ry * 0.95);
    const sockXs = [this.emitterPos.x - (compact ? 20 : 16), this.emitterPos.x + (compact ? 32 : 52), this.corePos.x];
    this.customSockets.forEach((sock, i) => {
      sock.x = i < 2 ? Math.max(36, sockXs[i]) : Math.min(w - 50, sockXs[i]);
      sock.y = sockY;
      sock.ring.setRadius(sockRadius).setPosition(sock.x, sock.y);
      sock.gearSprite.setDisplaySize(sockRadius * 2.05, sockRadius * 2.05).setPosition(sock.x, sock.y);
      sock.label.setPosition(sock.x, sock.y + sockRadius + 9).setFontSize(compact ? '9px' : '11px');
    });
    this.refreshCustomSockets();
  }

  private refreshCustomSockets(): void {
    this.customSockets.forEach((sock, i) => {
      const partId = this.installedParts[i];
      if (partId) {
        const part = CUSTOM_GEAR_PARTS.find((p) => p.id === partId);
        sock.gearSprite.setVisible(true);
        sock.ring.setStrokeStyle(2, part?.colorInt ?? 0x38f2ff, 0.95);
        sock.label.setText(part?.bonusTag ?? 'CUSTOM').setColor(part?.colorHex ?? '#38f2ff');
      } else {
        sock.gearSprite.setVisible(false);
        const ready = this.unlockedParts.length > this.installedParts.length;
        sock.ring.setStrokeStyle(2, ready ? 0x34f59a : 0xc6933d, ready ? 0.95 : 0.45);
        sock.label.setText(ready ? '+ INSTALL' : `BAY ${i + 1}`).setColor(ready ? '#34f59a' : '#7c92ad');
      }
    });
  }

  public startGame(): void {
    this.soundBank.unlockAndStartBgm();
    this.soundBank.play('surge_chime', { volume: 0.6 });
    this.screen = 'playing';
    this.score = 0;
    this.solved = 0;
    this.streak = 0;
    this.surgeCharge = 0;
    this.surgeActive = false;
    this.surgeRemainingEqs = 0;
    this.sparks = 3;
    this.overloads = 0;
    this.loadNextEquation(0);
    this.emitState();
  }

  private hasPart(partId: string): boolean {
    return this.installedParts.includes(partId);
  }

  private loadNextEquation(index: number): void {
    this.currentEq = generateEquation(index);
    this.currentExpr = this.currentEq.initial;
    const baseTimer = this.surgeActive ? 16 : 24;
    this.rhythmDuration = baseTimer + (this.hasPart('chrono_flywheel') ? 6 : 0);
    this.rhythmRemaining = this.rhythmDuration;
    this.isTransitioningEq = false;
    this.sparkBeamRule = null;
    this.sparkBeamTimer = 0;
    this.clearSparkHighlights();

    this.emitterExprText.setText(formatExpr(this.currentExpr));
    this.coreTargetText.setText(this.currentEq.targetText);
    this.emitState();
  }

  public applyRule(rule: RuleType): void {
    if (this.screen !== 'playing' || this.isTransitioningEq) return;
    this.soundBank.unlockAndStartBgm();

    const gear = this.gearNodes.get(rule);
    if (!gear) return;

    const result = applyRuleToExpr(this.currentExpr, rule);
    const gx = gear.container.x;
    const gy = gear.container.y;

    if (result.valid && result.nextExpr) {
      // Correct rule!
      gear.boostSpin = 7.5;
      this.sparkBeamRule = null;
      this.clearSparkHighlights();

      // Fire glowing energy pulse from emitter to gear
      this.pulses.push({
        fromX: this.emitterPos.x,
        fromY: this.emitterPos.y,
        toX: gx,
        toY: gy,
        t: 0,
        speed: 3.8,
        color: RULE_BY_ID[rule].colorInt,
      });

      this.spawnSparks(gx, gy, RULE_BY_ID[rule].colorInt, 18, false);
      this.spawnFloatingText(gx, gy - 44, result.stepMath ?? formatExpr(result.nextExpr), RULE_BY_ID[rule].colorHex);

      this.currentExpr = result.nextExpr;
      this.emitterExprText.setText(formatExpr(this.currentExpr));

      const isSolved = exprEquals(this.currentExpr, this.currentEq.target);
      if (isSolved) {
        this.handleEquationSolved(gx, gy, rule);
      } else {
        this.soundBank.play('rule_success', { rate: this.surgeActive ? 1.12 : 1.0 });
        this.score += this.surgeActive ? 40 : 20;
        this.emitState();
      }
    } else {
      // Mismatched rule -> Overload!
      this.handleOverload(gear, result);
    }
  }

  private handleEquationSolved(fromX: number, fromY: number, rule: RuleType): void {
    this.isTransitioningEq = true;
    this.soundBank.play('equation_solve', { rate: this.surgeActive ? 1.1 : 1.0 });

    // Fire pulse into Output Core
    this.pulses.push({
      fromX,
      fromY,
      toX: this.corePos.x,
      toY: this.corePos.y,
      t: 0,
      speed: 2.8,
      color: 0x34f59a,
    });
    this.corePulse = 1.0;
    this.spawnSparks(this.corePos.x, this.corePos.y, 0x34f59a, 28, false);

    // Score calculation
    const rhythmBonus = Math.round((this.rhythmRemaining / Math.max(1, this.rhythmDuration)) * 60);
    const tierBonus = this.currentEq.tier * 35;
    let gained = (100 + tierBonus + rhythmBonus) * (this.surgeActive ? 2 : 1);
    if (this.hasPart('overclock_cap')) {
      gained = Math.round(gained * 1.25);
    }
    this.score += gained;
    this.solved += 1;
    this.streak += 1;

    this.spawnFloatingText(this.corePos.x, this.corePos.y - 54, `+${gained} STABILIZED!`, '#34f59a');

    // Surge progression
    if (this.surgeActive) {
      this.surgeRemainingEqs -= 1;
      if (this.surgeRemainingEqs <= 0) {
        this.surgeActive = false;
        this.surgeCharge = 0;
      }
    } else {
      this.surgeCharge += 1;
      if (this.surgeCharge >= 3) {
        this.triggerEnergySurge();
      }
    }

    this.emitState();

    this.time.delayedCall(680, () => {
      if (this.screen === 'playing') {
        this.loadNextEquation(this.solved);
      }
    });
  }

  private triggerEnergySurge(): void {
    this.surgeActive = true;
    this.surgeRemainingEqs = 3 + (this.hasPart('harmonic_resonator') ? 1 : 0);
    this.sparks += 1 + (this.hasPart('quantum_coil') ? 1 : 0);
    this.soundBank.play('surge_chime', { volume: 0.85 });

    // Unlock next custom gear part if any remain
    const nextLocked = CUSTOM_GEAR_PARTS.find((p) => !this.unlockedParts.includes(p.id));
    let unlockMsg = 'Clockwork rhythm accelerated · 2× Score Multiplier active!';
    if (nextLocked) {
      this.unlockedParts.push(nextLocked.id);
      unlockMsg = `Unlocked "${nextLocked.name}" (${nextLocked.bonusTag})! Open Engine Bay to install.`;
      this.bus.emit('scene:saveParts', {
        unlockedParts: [...this.unlockedParts],
        installedParts: [...this.installedParts],
      });
    }

    this.refreshCustomSockets();
    this.bus.emit('scene:banner', {
      kind: 'surge',
      title: '⚡ ENERGY SURGE ENGAGED!',
      body: unlockMsg,
      ttlMs: 5200,
    } satisfies BannerSpec);
  }

  private handleOverload(gear: GearNode, result: ReturnType<typeof applyRuleToExpr>): void {
    this.overloads += 1;
    this.streak = 0;
    if (!this.surgeActive) {
      this.surgeCharge = Math.max(0, this.surgeCharge - 1);
    }

    this.soundBank.play('overload_steam', { volume: 0.85 });
    this.cameras.main.shake(220, 0.008);

    // Phaser 4 safe crimson overload flash
    gear.sprite.setTint(0xff3b30).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(340, () => {
      if (gear.sprite.scene) {
        gear.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    // Steam pressure burst
    this.spawnSparks(gear.container.x, gear.container.y, 0xdce7f5, 22, true);
    this.spawnSparks(gear.container.x, gear.container.y, 0xff5a36, 12, false);

    // Show educational expanded-form correction banner
    this.bus.emit('scene:banner', {
      kind: 'overload',
      title: result.overloadTitle ?? 'GEAR OVERLOAD!',
      body: result.overloadReason ?? 'Rule mismatch!',
      math: `Expanded Form: ${result.expandedCorrection ?? ''}`,
      ttlMs: 6500,
    } satisfies BannerSpec);

    // Shuffle nearby gears unless Pressure Damper custom part is installed
    if (!this.hasPart('pressure_damper')) {
      this.shuffleNearbyGears(gear.rule);
    } else {
      this.spawnFloatingText(gear.container.x, gear.container.y - 44, 'DAMPER ABSORBED SHUFFLE', '#34f59a');
    }

    this.emitState();
  }

  private shuffleNearbyGears(overloadedRule: RuleType): void {
    const allNodes = Array.from(this.gearNodes.values());
    const others = allNodes.filter((n) => n.rule !== overloadedRule);
    const a = others[Math.floor(Math.random() * others.length)];
    const target = this.gearNodes.get(overloadedRule)!;
    if (!a || !target) return;

    const tmpSlot = target.slotIndex;
    target.slotIndex = a.slotIndex;
    a.slotIndex = tmpSlot;

    for (const n of [target, a]) {
      const dest = this.gearSlots[n.slotIndex];
      this.tweens.add({
        targets: n.container,
        x: dest.x,
        y: dest.y,
        duration: 420,
        ease: 'Back.easeOut',
      });
    }
  }

  public useExpandedClue(): void {
    if (this.screen !== 'playing') return;
    this.soundBank.play('ui_click');
    const clue = buildExpandedClue(this.currentExpr);
    this.bus.emit('scene:banner', {
      kind: 'clue',
      title: 'EXPANDED MULTIPLICATION CLUE:',
      body: 'Break powers into repeated factors to see the rule:',
      math: clue,
      ttlMs: 7000,
    } satisfies BannerSpec);
  }

  public useBlueprintHint(): void {
    if (this.screen !== 'playing') return;
    this.soundBank.play('ui_click', { rate: 0.9 });
    const valid = getValidRules(this.currentExpr);
    const rec = valid[0];
    if (!rec) return;
    this.score = Math.max(0, this.score - 25);
    const spec = RULE_BY_ID[rec];
    this.bus.emit('scene:banner', {
      kind: 'hint',
      title: `BLUEPRINT HINT (-25 pts): Use ${spec.name} GEAR`,
      body: `${spec.lawName} applies to the active stream.`,
      math: `${spec.formula}`,
      ttlMs: 5500,
    } satisfies BannerSpec);
    this.emitState();
  }

  public useQuantumSpark(): void {
    if (this.screen !== 'playing' || this.sparks <= 0) return;
    const valid = getValidRules(this.currentExpr);
    const rec = valid[0];
    if (!rec) return;

    this.sparks -= 1;
    this.soundBank.play('spark_zap', { volume: 0.85 });
    this.clearSparkHighlights();
    const gear = this.gearNodes.get(rec);
    if (gear) {
      gear.sparkHighlighted = true;
      this.sparkBeamRule = rec;
      this.sparkBeamTimer = 4.5;
      this.spawnSparks(gear.container.x, gear.container.y, 0x38f2ff, 16, false);
    }
    this.emitState();
  }

  public toggleCustomPart(partId: string): void {
    if (!this.unlockedParts.includes(partId)) return;
    const idx = this.installedParts.indexOf(partId);
    if (idx >= 0) {
      this.installedParts.splice(idx, 1);
      this.soundBank.play('ui_click', { rate: 0.85 });
    } else if (this.installedParts.length < 3) {
      this.installedParts.push(partId);
      this.soundBank.play('gear_install', { volume: 0.85 });
    }
    this.refreshCustomSockets();
    this.bus.emit('scene:saveParts', {
      unlockedParts: [...this.unlockedParts],
      installedParts: [...this.installedParts],
    });
    this.emitState();
  }

  private clearSparkHighlights(): void {
    for (const node of this.gearNodes.values()) {
      node.sparkHighlighted = false;
    }
  }

  private findGearAtPoint(x: number, y: number): RuleType | null {
    for (const node of this.gearNodes.values()) {
      const dx = x - node.container.x;
      const dy = y - node.container.y;
      if (dx * dx + dy * dy <= 66 * 66) {
        return node.rule;
      }
    }
    return null;
  }

  private updateHoverFromPoint(x: number, y: number): void {
    for (const node of this.gearNodes.values()) {
      const dx = x - node.container.x;
      const dy = y - node.container.y;
      node.isHovered = dx * dx + dy * dy <= 66 * 66;
    }
  }

  private spawnSparks(x: number, y: number, color: number, count: number, isSteam: boolean): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = isSteam ? 45 + Math.random() * 90 : 75 + Math.random() * 170;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: isSteam ? 0.55 + Math.random() * 0.35 : 0.35 + Math.random() * 0.3,
        radius: isSteam ? 6 + Math.random() * 10 : 2 + Math.random() * 3,
        color,
        isSteam,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, colorHex: string): void {
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'Space Mono, monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: colorHex,
        stroke: '#070d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(24);

    this.tweens.add({
      targets: label,
      y: y - 42,
      alpha: 0,
      duration: 1350,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  public stepSimulation(dtSec: number): void {
    if (this.isPaused) return;
    this.ambientTime += dtSec;

    // Rhythm bonus timer
    if (this.screen === 'playing' && !this.isTransitioningEq) {
      this.rhythmRemaining = Math.max(0, this.rhythmRemaining - dtSec);
    }

    // Rotate gears
    const surgeSpeed = this.surgeActive ? 2.15 : 1.0;
    for (const node of this.gearNodes.values()) {
      node.boostSpin = Math.max(0, node.boostSpin - dtSec * 8);
      const hoverBoost = node.isHovered ? 1.8 : 1.0;
      node.sprite.rotation += (node.spinSpeed * surgeSpeed * hoverBoost + Math.sign(node.spinSpeed) * node.boostSpin) * dtSec;

      const targetScale = node.baseScale * (node.isHovered || node.sparkHighlighted ? 1.09 : 1.0);
      node.sprite.setScale(Phaser.Math.Linear(node.sprite.scaleX, targetScale, Math.min(1, dtSec * 12)));

      const haloAlpha = node.sparkHighlighted
        ? 0.45 + 0.3 * Math.sin(this.ambientTime * 12)
        : node.isHovered
          ? 0.28
          : 0.1;
      node.halo.setFillStyle(RULE_BY_ID[node.rule].colorInt, haloAlpha);
    }

    // Rotate Output Core & Custom Gears
    this.coreSprite.rotation += (this.surgeActive ? 1.15 : 0.45) * dtSec;
    this.corePulse = Math.max(0, this.corePulse - dtSec * 2.2);
    this.customSockets.forEach((sock, i) => {
      if (sock.gearSprite.visible) {
        sock.gearSprite.rotation += (i % 2 === 0 ? 1 : -1) * (this.surgeActive ? 1.8 : 0.8) * dtSec;
      }
    });

    // Spark beam timer
    if (this.sparkBeamTimer > 0) {
      this.sparkBeamTimer = Math.max(0, this.sparkBeamTimer - dtSec);
      if (this.sparkBeamTimer === 0) {
        this.sparkBeamRule = null;
        this.clearSparkHighlights();
      }
    }

    // Update energy pulses
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.t += p.speed * dtSec;
      if (p.t >= 1) {
        this.pulses.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dtSec;
      pt.x += pt.vx * dtSec;
      pt.y += pt.vy * dtSec;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    this.drawDynamicConduits();
    this.drawEmitterRing();
    this.drawFxLayer();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
    // Keep HUD rhythm bar smooth
    if (this.screen === 'playing') {
      this.emitState();
    }
  }

  private drawDynamicConduits(): void {
    const g = this.conduitGfx;
    g.clear();

    const pipeColor = this.surgeActive ? 0xffae34 : 0x26526d;
    const glowColor = this.surgeActive ? 0x38f2ff : 0x38f2ff;
    const glowAlpha = this.surgeActive ? 0.55 + 0.25 * Math.sin(this.ambientTime * 6) : 0.22;

    // Main horizontal conduit spine: Emitter -> Hub -> Output Core
    g.lineStyle(8, 0x101c2c, 0.95);
    g.lineBetween(this.emitterPos.x, this.emitterPos.y, this.corePos.x, this.corePos.y);
    g.lineStyle(3, pipeColor, 0.85);
    g.lineBetween(this.emitterPos.x, this.emitterPos.y, this.corePos.x, this.corePos.y);

    // Branch conduits from Hub to each of the 5 Rule Gears
    for (const node of this.gearNodes.values()) {
      const gx = node.container.x;
      const gy = node.container.y;
      const spec = RULE_BY_ID[node.rule];
      g.lineStyle(6, 0x0e1826, 0.9);
      g.lineBetween(this.hubPos.x, this.hubPos.y, gx, gy);
      g.lineStyle(2, spec.colorInt, node.isHovered || node.sparkHighlighted ? 0.9 : 0.35);
      g.lineBetween(this.hubPos.x, this.hubPos.y, gx, gy);
    }

    // Central brass conduit hub node
    g.fillStyle(0x132032, 1);
    g.fillCircle(this.hubPos.x, this.hubPos.y, 20);
    g.lineStyle(3, this.surgeActive ? 0xffae34 : 0xc6933d, 0.95);
    g.strokeCircle(this.hubPos.x, this.hubPos.y, 20);
    g.fillStyle(glowColor, 0.45 + 0.3 * Math.sin(this.ambientTime * 4));
    g.fillCircle(this.hubPos.x, this.hubPos.y, 8);

    // Flowing ambient energy beads along the main spine
    const flowSpeed = this.surgeActive ? 0.55 : 0.25;
    for (let i = 0; i < 4; i++) {
      const phase = (this.ambientTime * flowSpeed + i * 0.25) % 1;
      const px = Phaser.Math.Linear(this.emitterPos.x, this.corePos.x, phase);
      const py = this.emitterPos.y;
      g.fillStyle(glowColor, glowAlpha);
      g.fillCircle(px, py, this.surgeActive ? 5 : 3.5);
    }

    // Surge border illumination
    this.surgeBorderGfx.clear();
    if (this.surgeActive) {
      const a = 0.35 + 0.25 * Math.sin(this.ambientTime * 7);
      this.surgeBorderGfx.lineStyle(6, 0x38f2ff, a);
      this.surgeBorderGfx.strokeRect(8, 8, this.boardW - 16, this.boardH - 16);
      this.surgeBorderGfx.lineStyle(2, 0xffae34, a + 0.2);
      this.surgeBorderGfx.strokeRect(14, 14, this.boardW - 28, this.boardH - 28);
    }
  }

  private drawEmitterRing(): void {
    const g = this.emitterRingGfx;
    g.clear();
    const pulse = 1 + 0.06 * Math.sin(this.ambientTime * 5);
    g.fillStyle(0x0b1626, 0.92);
    g.fillCircle(0, 0, 48);
    g.lineStyle(3, 0xc6933d, 0.9);
    g.strokeCircle(0, 0, 50);
    g.lineStyle(2.5, this.surgeActive ? 0xffae34 : 0x38f2ff, 0.85);
    g.strokeCircle(0, 0, 42 * pulse);
  }

  private drawFxLayer(): void {
    const g = this.fxGfx;
    g.clear();

    // Quantum Spark lightning arc
    if (this.sparkBeamRule) {
      const target = this.gearNodes.get(this.sparkBeamRule);
      if (target) {
        const x1 = this.emitterPos.x;
        const y1 = this.emitterPos.y;
        const x2 = target.container.x;
        const y2 = target.container.y;
        g.lineStyle(3, 0x38f2ff, 0.9);
        g.beginPath();
        g.moveTo(x1, y1);
        const segs = 7;
        for (let i = 1; i < segs; i++) {
          const t = i / segs;
          const jitter = (Math.sin(this.ambientTime * 35 + i * 3.1) * 14);
          g.lineTo(Phaser.Math.Linear(x1, x2, t), Phaser.Math.Linear(y1, y2, t) + jitter);
        }
        g.lineTo(x2, y2);
        g.strokePath();
      }
    }

    // Active energy pulses
    for (const p of this.pulses) {
      const px = Phaser.Math.Linear(p.fromX, p.toX, p.t);
      const py = Phaser.Math.Linear(p.fromY, p.toY, p.t);
      g.fillStyle(p.color, 0.35);
      g.fillCircle(px, py, 18);
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(px, py, 7);
    }

    // Particles (sparks & steam)
    for (const pt of this.particles) {
      const ratio = 1 - pt.life / pt.maxLife;
      if (pt.isSteam) {
        g.fillStyle(pt.color, ratio * 0.45);
        g.fillCircle(pt.x, pt.y, pt.radius * (1.8 - ratio * 0.8));
      } else {
        g.fillStyle(pt.color, ratio);
        g.fillCircle(pt.x, pt.y, pt.radius * ratio);
      }
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      solved: this.solved,
      streak: this.streak,
      tier: this.currentEq?.tier ?? 1,
      surgeCharge: this.surgeCharge,
      surgeActive: this.surgeActive,
      surgeMultiplier: this.surgeActive ? 2 : 1,
      sparks: this.sparks,
      rhythmRemaining: Number(this.rhythmRemaining.toFixed(2)),
      rhythmDuration: this.rhythmDuration,
      currentExpr: this.currentExpr ? formatExpr(this.currentExpr) : '',
      targetExpr: this.currentEq?.targetText ?? '',
      validRules: this.currentExpr ? getValidRules(this.currentExpr) : [],
      unlockedParts: [...this.unlockedParts],
      installedParts: [...this.installedParts],
      muted: this.soundBank?.isMuted() ?? false,
      player: {
        x: Math.round(this.emitterPos.x),
        y: Math.round(this.emitterPos.y),
        overloads: this.overloads,
      },
    };
  }

  private emitState(): void {
    this.bus.emit('state:update', this.getSnapshot());
  }
}
