import Phaser from 'phaser';
import {
  EquationState,
  GamePublicState,
  OperationAction,
  OperationKind,
  ScreenMode,
  ShipWaveConfig,
} from '../types';
import {
  SHIP_WAVES,
  applyOperation,
  buildWaveEquations,
  formatEquation,
  resetEquationState,
} from '../equations';
import { HarborAudio } from '../audio';
import { HarborUI } from '../ui';

interface LayoutMetrics {
  w: number;
  h: number;
  scale: number;
  waterY: number;
  quayY: number;
  gantryY: number;
  fulcrumX: number;
  fulcrumY: number;
  beamHalfLen: number;
  hangerLen: number;
  platformW: number;
  bayX: number;
  bayY: number;
}

export class HarborScene extends Phaser.Scene {
  private audio!: HarborAudio;
  private ui!: HarborUI;

  // Game state
  private screen: ScreenMode = 'title';
  private score = 0;
  private streak = 0;
  private bestStreak = 0;
  private solvedCount = 0;
  private totalEquations = SHIP_WAVES.reduce((acc, w) => acc + w.equationsCount, 0);
  private shipIndex = 0;
  private eqIndex = 0;
  private waveEquations: EquationState[] = [];
  private currentEq!: EquationState;
  private bothSides = true;
  private timerSec: number | null = null;
  private inputLocked = false;
  private elapsedSec = 0;

  // Layout
  private m!: LayoutMetrics;

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private waterGfx!: Phaser.GameObjects.Graphics;
  private shipSprite!: Phaser.GameObjects.Image;
  private quayGfx!: Phaser.GameObjects.Graphics;
  private dockBayContainer!: Phaser.GameObjects.Container;
  private gantryRailGfx!: Phaser.GameObjects.Graphics;
  private craneSprite!: Phaser.GameObjects.Image;
  private cableGfx!: Phaser.GameObjects.Graphics;
  private fulcrumGfx!: Phaser.GameObjects.Graphics;
  private beamGfx!: Phaser.GameObjects.Graphics;
  private leftPlatformContainer!: Phaser.GameObjects.Container;
  private rightPlatformContainer!: Phaser.GameObjects.Container;
  private leftCargoContainer!: Phaser.GameObjects.Container;
  private rightCargoContainer!: Phaser.GameObjects.Container;
  private fxContainer!: Phaser.GameObjects.Container;

  // Animated physics/crane params
  private beamAngle = 0;
  private targetBeamAngle = 0;
  private craneTrolleyX = 0;
  private craneTargetX = 0;
  private craneCableDrop = 0;
  private shipOffsetX = 0;
  private lockedCratesCount = 0;

  constructor() {
    super({ key: 'HarborScene' });
  }

  public init(): void {
    this.screen = 'title';
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.solvedCount = 0;
    this.shipIndex = 0;
    this.eqIndex = 0;
    this.bothSides = true;
    this.timerSec = null;
    this.inputLocked = false;
    this.beamAngle = 0;
    this.targetBeamAngle = 0;
    this.lockedCratesCount = 0;
    this.elapsedSec = 0;
  }

  public preload(): void {
    this.load.image('harbor_bg', 'assets/backgrounds/harbor_bg.png');
    this.load.image('gantry_crane', 'assets/sprites/gantry_crane.png');
    this.load.image('mystery_crate', 'assets/sprites/mystery_crate.png');
    this.load.image('ballast_pos', 'assets/sprites/ballast_pos.png');
    this.load.image('ballast_neg', 'assets/sprites/ballast_neg.png');
    this.load.image('ship_bulk', 'assets/sprites/ship_bulk.png');
    this.load.image('ship_speed', 'assets/sprites/ship_speed.png');
    this.load.image('ship_mystery', 'assets/sprites/ship_mystery.png');
  }

  public create(): void {
    this.audio = new HarborAudio();
    void this.audio.preload();

    // Build visual scene layers bottom to top
    this.bgImage = this.add.image(0, 0, 'harbor_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.waterGfx = this.add.graphics().setDepth(1);

    this.shipSprite = this.add
      .image(0, 0, 'ship_bulk')
      .setOrigin(0.5, 0.85)
      .setDepth(2);

    this.quayGfx = this.add.graphics().setDepth(3);
    this.dockBayContainer = this.add.container(0, 0).setDepth(4);

    this.gantryRailGfx = this.add.graphics().setDepth(5);
    this.cableGfx = this.add.graphics().setDepth(6);
    this.craneSprite = this.add
      .image(0, 0, 'gantry_crane')
      .setOrigin(0.5, 0.15)
      .setDepth(7);

    this.fulcrumGfx = this.add.graphics().setDepth(8);
    this.beamGfx = this.add.graphics().setDepth(9);

    this.leftPlatformContainer = this.add.container(0, 0).setDepth(10);
    this.rightPlatformContainer = this.add.container(0, 0).setDepth(10);
    this.leftCargoContainer = this.add.container(0, 0).setDepth(11);
    this.rightCargoContainer = this.add.container(0, 0).setDepth(11);
    this.fxContainer = this.add.container(0, 0).setDepth(15);

    // Prepare initial preview equation for live title background
    this.waveEquations = buildWaveEquations(SHIP_WAVES[0]);
    this.currentEq = this.waveEquations[0];

    this.ui = new HarborUI({
      onStart: () => this.startGame(),
      onPlayAgain: () => this.startGame(),
      onSelectOp: (op) => this.handleOperation(op),
      onQuickReset: () => this.quickReset(),
      onToggleMode: () => this.toggleMode(),
      onToggleMute: () => this.audio.toggleMute(),
    });
    this.ui.setMutedIcon(this.audio.isMuted());

    // Compute initial layout
    this.applyLayout(this.scale.width, this.scale.height);
    this.craneTrolleyX = this.m.fulcrumX;
    this.craneTargetX = this.m.fulcrumX;
    this.rebuildPlatformsAndCargo();

    // Subscribe to responsive resize with cleanup
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
      this.rebuildPlatformsAndCargo();
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.ui.destroy();
      this.audio.dispose();
    });

    this.ui.showTitle();
    this.ui.setReady();
  }

  private applyLayout(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(320, h);
    const isShort = safeH < 480;

    // Uniform scale factor tuned for 1280x720 desktop & 844x390 mobile landscape
    const scale = Phaser.Math.Clamp(Math.min(safeW / 1180, safeH / 660), 0.48, 1.15);

    const waterY = safeH * (isShort ? 0.65 : 0.64);
    const quayY = safeH * (isShort ? 0.77 : 0.78);
    const gantryY = safeH * (isShort ? 0.31 : 0.30);
    const fulcrumX = safeW * 0.43;
    const fulcrumY = quayY - (isShort ? 84 : 104) * scale;
    const beamHalfLen = Math.min(safeW * 0.195, 215 * scale);
    const hangerLen = (isShort ? 48 : 62) * scale;
    const platformW = Math.min(safeW * 0.30, 265 * scale);
    const bayX = Math.max(
      fulcrumX + beamHalfLen + platformW * 0.5 + 68 * scale,
      safeW - 88 * scale
    );
    const bayY = quayY - 12 * scale;

    this.m = {
      w: safeW,
      h: safeH,
      scale,
      waterY,
      quayY,
      gantryY,
      fulcrumX,
      fulcrumY,
      beamHalfLen,
      hangerLen,
      platformW,
      bayX,
      bayY,
    };

    // Scale background to cover viewport
    const bgScaleX = safeW / 2048;
    const bgScaleY = safeH / 1024;
    const bgScale = Math.max(bgScaleX, bgScaleY);
    this.bgImage.setPosition(safeW / 2, safeH / 2).setScale(bgScale);

    // Position ship on harbor water
    const shipScale = 0.58 * scale;
    this.shipSprite.setScale(shipScale);
    this.shipSprite.setPosition(safeW * 0.22 + this.shipOffsetX, waterY + 22 * scale);

    // Position gantry crane
    this.craneSprite.setScale(0.34 * scale);
    this.craneTrolleyX = Phaser.Math.Clamp(
      this.craneTrolleyX || fulcrumX,
      fulcrumX - beamHalfLen - 40,
      Math.max(bayX, fulcrumX + beamHalfLen + 40)
    );
    this.craneSprite.setPosition(this.craneTrolleyX, gantryY - 6 * scale);

    this.drawStaticHarborStructures();
    this.rebuildDockBay();
  }

  private drawStaticHarborStructures(): void {
    const { w, h, scale, quayY, gantryY, fulcrumX, fulcrumY } = this.m;

    // Concrete Quay & Safety Trim
    this.quayGfx.clear();
    this.quayGfx.fillStyle(0x1b2b3d, 1);
    this.quayGfx.fillRect(0, quayY, w, h - quayY);

    // Quay top concrete slab
    this.quayGfx.fillStyle(0x364d66, 1);
    this.quayGfx.fillRect(0, quayY, w, 16 * scale);

    // Hazard stripe band along quay edge
    this.quayGfx.fillStyle(0xf59e0b, 1);
    this.quayGfx.fillRect(0, quayY + 14 * scale, w, 6 * scale);
    this.quayGfx.fillStyle(0x111827, 1);
    const stripeStep = 28 * scale;
    for (let x = 0; x < w + stripeStep; x += stripeStep) {
      this.quayGfx.fillRect(x, quayY + 14 * scale, stripeStep * 0.45, 6 * scale);
    }

    // Overhead Gantry Steel I-Beam Rail
    this.gantryRailGfx.clear();
    const beamH = 18 * scale;
    this.gantryRailGfx.fillStyle(0x1e3348, 1);
    this.gantryRailGfx.fillRect(0, gantryY - beamH * 0.5, w, beamH);
    this.gantryRailGfx.fillStyle(0xf59e0b, 1);
    this.gantryRailGfx.fillRect(0, gantryY - beamH * 0.5, w, 4 * scale);
    this.gantryRailGfx.fillStyle(0x0f1f30, 1);
    this.gantryRailGfx.fillRect(0, gantryY + beamH * 0.3, w, 4 * scale);

    // Truss diagonal struts along gantry rail
    this.gantryRailGfx.lineStyle(2 * scale, 0x3b5b7a, 0.75);
    const trussW = 36 * scale;
    for (let x = 0; x < w; x += trussW) {
      this.gantryRailGfx.lineBetween(x, gantryY - beamH * 0.3, x + trussW * 0.5, gantryY + beamH * 0.3);
      this.gantryRailGfx.lineBetween(x + trussW * 0.5, gantryY + beamH * 0.3, x + trussW, gantryY - beamH * 0.3);
    }

    // Central Fulcrum Pedestal
    this.fulcrumGfx.clear();
    const baseW = 76 * scale;
    const topW = 34 * scale;
    this.fulcrumGfx.fillStyle(0x1e354d, 1);
    this.fulcrumGfx.lineStyle(3 * scale, 0x0b1929, 1);
    this.fulcrumGfx.beginPath();
    this.fulcrumGfx.moveTo(fulcrumX - baseW / 2, quayY + 2);
    this.fulcrumGfx.lineTo(fulcrumX - topW / 2, fulcrumY);
    this.fulcrumGfx.lineTo(fulcrumX + topW / 2, fulcrumY);
    this.fulcrumGfx.lineTo(fulcrumX + baseW / 2, quayY + 2);
    this.fulcrumGfx.closePath();
    this.fulcrumGfx.fillPath();
    this.fulcrumGfx.strokePath();

    // Fulcrum cross-bracing
    this.fulcrumGfx.lineStyle(2.5 * scale, 0x6488ab, 0.7);
    this.fulcrumGfx.lineBetween(fulcrumX - baseW * 0.36, quayY - 8 * scale, fulcrumX + topW * 0.35, fulcrumY + 12 * scale);
    this.fulcrumGfx.lineBetween(fulcrumX + baseW * 0.36, quayY - 8 * scale, fulcrumX - topW * 0.35, fulcrumY + 12 * scale);
  }

  private rebuildDockBay(): void {
    this.dockBayContainer.removeAll(true);
    const { bayX, bayY, scale } = this.m;

    // Dockyard Cargo Bay pad
    const padGfx = this.add.graphics();
    const padW = 112 * scale;
    const padH = 14 * scale;
    padGfx.fillStyle(0x0f253a, 0.95);
    padGfx.lineStyle(2 * scale, 0x22d3ee, 0.85);
    padGfx.fillRoundedRect(bayX - padW / 2, bayY - padH / 2, padW, padH, 4 * scale);
    padGfx.strokeRoundedRect(bayX - padW / 2, bayY - padH / 2, padW, padH, 4 * scale);
    this.dockBayContainer.add(padGfx);

    const lbl = this.add
      .text(bayX, bayY + 14 * scale, `CARGO BAY (${this.lockedCratesCount})`, {
        fontFamily: 'Chakra Petch',
        fontSize: `${Math.max(10, Math.round(12 * scale))}px`,
        fontStyle: 'bold',
        color: '#9ec5e0',
      })
      .setOrigin(0.5, 0);
    this.dockBayContainer.add(lbl);

    // Draw stacked solved crates in dock bay (up to 6 visible)
    const crateSize = 30 * scale;
    const visibleCount = Math.min(this.lockedCratesCount, 9);
    for (let i = 0; i < visibleCount; i++) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const cx = bayX + (col - 1) * (crateSize + 3 * scale);
      const cy = bayY - padH / 2 - crateSize * 0.5 - row * (crateSize + 2 * scale);
      const crate = this.add
        .image(cx, cy, 'mystery_crate')
        .setDisplaySize(crateSize, crateSize);
      this.dockBayContainer.add(crate);
    }
  }

  private getPlatformCenters(): { leftX: number; leftY: number; rightX: number; rightY: number } {
    const { fulcrumX, fulcrumY, beamHalfLen, hangerLen } = this.m;
    const rad = Phaser.Math.DegToRad(this.beamAngle);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const leftEndX = fulcrumX - beamHalfLen * cos;
    const leftEndY = fulcrumY - beamHalfLen * sin;
    const rightEndX = fulcrumX + beamHalfLen * cos;
    const rightEndY = fulcrumY + beamHalfLen * sin;

    return {
      leftX: leftEndX,
      leftY: leftEndY + hangerLen,
      rightX: rightEndX,
      rightY: rightEndY + hangerLen,
    };
  }

  private rebuildPlatformsAndCargo(): void {
    const { platformW, scale } = this.m;
    const plateH = 18 * scale;

    // Rebuild Left & Right Platform Decks
    this.leftPlatformContainer.removeAll(true);
    this.rightPlatformContainer.removeAll(true);

    const makeDeck = (container: Phaser.GameObjects.Container, label: string, accent: number) => {
      const g = this.add.graphics();
      g.fillStyle(0x162b40, 1);
      g.lineStyle(2.5 * scale, 0x09131f, 1);
      g.fillRoundedRect(-platformW / 2, 0, platformW, plateH, 5 * scale);
      g.strokeRoundedRect(-platformW / 2, 0, platformW, plateH, 5 * scale);
      g.fillStyle(accent, 1);
      g.fillRect(-platformW / 2 + 6 * scale, 2 * scale, platformW - 12 * scale, 4 * scale);
      container.add(g);

      const txt = this.add
        .text(0, plateH + 4 * scale, label, {
          fontFamily: 'Chakra Petch',
          fontSize: `${Math.max(10, Math.round(12 * scale))}px`,
          fontStyle: 'bold',
          color: '#cbd5e1',
          stroke: '#09131f',
          strokeThickness: 3,
        })
        .setOrigin(0.5, 0);
      container.add(txt);
    };

    makeDeck(this.leftPlatformContainer, 'LEFT SIDE', 0x22d3ee);
    makeDeck(this.rightPlatformContainer, 'RIGHT SIDE', 0xf59e0b);

    this.rebuildCargoSprites();
    this.syncBeamAndPlatforms();
  }

  private rebuildCargoSprites(): void {
    this.leftCargoContainer.removeAll(true);
    this.rightCargoContainer.removeAll(true);

    const eq = this.currentEq;
    if (!eq) return;

    const { scale, platformW } = this.m;
    const unitSize = Math.min(62 * scale, platformW * 0.25);

    // --- LEFT PLATFORM CARGO ---
    if (eq.step === 2) {
      // Solved: single glowing mystery crate x
      this.addMysteryCrate(this.leftCargoContainer, 0, -unitSize * 0.52, unitSize * 1.15, true);
    } else if (eq.form === 'p_group_x_plus_q' && eq.p > 1) {
      // Grouped container p(x + q): steel outer harness wrapping x + ballast
      const innerGap = 8 * scale;
      const boxW = unitSize * 2 + innerGap + 26 * scale;
      const boxH = unitSize + 28 * scale;

      // Subtle depth echo behind harness to show p bundles
      const g = this.add.graphics();
      const layers = Math.min(eq.p - 1, 3);
      for (let i = layers; i >= 1; i--) {
        g.fillStyle(0x0e2a42, 0.55);
        g.lineStyle(2 * scale, 0x22d3ee, 0.45);
        g.fillRoundedRect(
          -boxW / 2 + i * 6 * scale,
          -boxH - i * 5 * scale,
          boxW,
          boxH,
          8 * scale
        );
        g.strokeRoundedRect(
          -boxW / 2 + i * 6 * scale,
          -boxH - i * 5 * scale,
          boxW,
          boxH,
          8 * scale
        );
      }

      // Main outer steel grouping harness
      g.fillStyle(0x0b2238, 0.84);
      g.lineStyle(3.5 * scale, 0x22d3ee, 1);
      g.fillRoundedRect(-boxW / 2, -boxH, boxW, boxH, 8 * scale);
      g.strokeRoundedRect(-boxW / 2, -boxH, boxW, boxH, 8 * scale);

      // Diagonal corner straps
      g.lineStyle(3 * scale, 0xfbbf24, 0.9);
      g.lineBetween(-boxW / 2 + 4 * scale, -boxH + 4 * scale, -boxW / 2 + 16 * scale, -boxH + 4 * scale);
      g.lineBetween(boxW / 2 - 16 * scale, -boxH + 4 * scale, boxW / 2 - 4 * scale, -boxH + 4 * scale);
      this.leftCargoContainer.add(g);

      // Outer multiplier badge (e.g. "3× GROUP")
      const badgeBg = this.add.graphics();
      const bw = 92 * scale;
      const bh = 22 * scale;
      badgeBg.fillStyle(0x0891b2, 1);
      badgeBg.lineStyle(2 * scale, 0xe0f9ff, 1);
      badgeBg.fillRoundedRect(-bw / 2, -boxH - bh * 0.65, bw, bh, 6 * scale);
      badgeBg.strokeRoundedRect(-bw / 2, -boxH - bh * 0.65, bw, bh, 6 * scale);
      this.leftCargoContainer.add(badgeBg);

      const badgeTxt = this.add
        .text(0, -boxH - bh * 0.15, `${eq.p}× GROUP`, {
          fontFamily: 'Space Mono',
          fontSize: `${Math.max(11, Math.round(13 * scale))}px`,
          fontStyle: 'bold',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5);
      this.leftCargoContainer.add(badgeTxt);

      // Inside harness: mystery crate x + ballast crate q
      const leftItemX = -(unitSize * 0.5 + innerGap * 0.5);
      const rightItemX = unitSize * 0.5 + innerGap * 0.5;
      const itemY = -unitSize * 0.5 - 10 * scale;

      this.addMysteryCrate(this.leftCargoContainer, leftItemX, itemY, unitSize, false);
      this.addBallastCrate(
        this.leftCargoContainer,
        rightItemX,
        itemY,
        unitSize,
        eq.q,
        eq.encryptedSign && !eq.signRevealed
      );
    } else {
      // Unbundled: p mystery crates (x) + optional loose ballast q
      const hasBallast = eq.q !== 0;
      const xCount = eq.p;
      const crateSize = xCount >= 4 ? unitSize * 0.84 : unitSize;
      const xGroupW = xCount <= 3 ? xCount * (crateSize * 0.92) : 2 * crateSize;
      const gap = hasBallast ? 16 * scale : 0;
      const ballastW = hasBallast ? unitSize : 0;
      const totalW = xGroupW + gap + ballastW;
      const startX = -totalW / 2;

      if (xCount <= 3) {
        for (let i = 0; i < xCount; i++) {
          const cx = startX + crateSize * 0.46 + i * (crateSize * 0.92);
          this.addMysteryCrate(this.leftCargoContainer, cx, -crateSize * 0.5, crateSize, false);
        }
      } else {
        // Neat 2-column stack for 4 or 5 mystery crates
        for (let i = 0; i < xCount; i++) {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const cx = startX + crateSize * 0.5 + col * (crateSize * 0.95);
          const cy = -crateSize * 0.5 - row * (crateSize * 0.92);
          this.addMysteryCrate(this.leftCargoContainer, cx, cy, crateSize, false);
        }
      }

      if (hasBallast) {
        const bx = startX + xGroupW + gap + ballastW * 0.5;
        this.addBallastCrate(
          this.leftCargoContainer,
          bx,
          -unitSize * 0.5,
          unitSize,
          eq.q,
          eq.encryptedSign && !eq.signRevealed
        );
      }
    }

    // --- RIGHT PLATFORM CARGO (Numeric Value r) ---
    const isNeg = eq.r < 0;
    const key = isNeg ? 'ballast_neg' : 'ballast_pos';
    const stackCount = Math.min(3, Math.max(1, Math.ceil(Math.abs(eq.r) / 15)));
    const rSize = unitSize * 1.06;

    for (let i = 0; i < stackCount; i++) {
      const offset = (i - (stackCount - 1) / 2) * (rSize * 0.55);
      const sprite = this.add
        .image(offset, -rSize * 0.5, key)
        .setDisplaySize(rSize, rSize);
      this.rightCargoContainer.add(sprite);
    }

    // Crisp industrial numeric readout plate centered over right cargo
    const plateW = Math.max(76 * scale, rSize * 1.15);
    const plateH = 34 * scale;
    const plateGfx = this.add.graphics();
    plateGfx.fillStyle(0x0b1929, 0.92);
    plateGfx.lineStyle(2.5 * scale, isNeg ? 0x2dd4bf : 0xfbbf24, 1);
    plateGfx.fillRoundedRect(-plateW / 2, -rSize * 0.5 - plateH / 2, plateW, plateH, 7 * scale);
    plateGfx.strokeRoundedRect(-plateW / 2, -rSize * 0.5 - plateH / 2, plateW, plateH, 7 * scale);
    this.rightCargoContainer.add(plateGfx);

    const rTxt = this.add
      .text(0, -rSize * 0.5, String(eq.r), {
        fontFamily: 'Space Mono',
        fontSize: `${Math.max(15, Math.round(21 * scale))}px`,
        fontStyle: 'bold',
        color: isNeg ? '#99f6e4' : '#fef3c7',
      })
      .setOrigin(0.5, 0.5);
    this.rightCargoContainer.add(rTxt);
  }

  private addMysteryCrate(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    size: number,
    glow: boolean
  ): void {
    const sprite = this.add.image(x, y, 'mystery_crate').setDisplaySize(size, size);
    container.add(sprite);

    const badge = this.add
      .text(x, y, 'x', {
        fontFamily: 'Space Mono',
        fontSize: `${Math.max(16, Math.round(size * 0.44))}px`,
        fontStyle: 'bold',
        color: glow ? '#fde047' : '#e0f9ff',
        stroke: '#081b2e',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5);
    container.add(badge);
  }

  private addBallastCrate(
    container: Phaser.GameObjects.Container,
    x: number,
    y: number,
    size: number,
    q: number,
    encrypted: boolean
  ): void {
    const isNeg = q < 0;
    const key = isNeg ? 'ballast_neg' : 'ballast_pos';
    const sprite = this.add.image(x, y, key).setDisplaySize(size, size);
    container.add(sprite);

    const sign = encrypted ? (isNeg ? '−' : '+') : isNeg ? '−' : '+';
    const label = `${sign}${Math.abs(q)}`;

    const pillW = size * 0.82;
    const pillH = size * 0.42;
    const bg = this.add.graphics();
    bg.fillStyle(0x0b1929, 0.88);
    bg.lineStyle(2, isNeg ? 0x2dd4bf : 0xfbbf24, 1);
    bg.fillRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, 5);
    bg.strokeRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, 5);
    container.add(bg);

    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'Space Mono',
        fontSize: `${Math.max(13, Math.round(size * 0.3))}px`,
        fontStyle: 'bold',
        color: isNeg ? '#99f6e4' : '#fef3c7',
      })
      .setOrigin(0.5, 0.5);
    container.add(txt);
  }

  private syncBeamAndPlatforms(): void {
    const { fulcrumX, fulcrumY, beamHalfLen, gantryY, scale } = this.m;
    const rad = Phaser.Math.DegToRad(this.beamAngle);
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);

    const leftEndX = fulcrumX - beamHalfLen * cos;
    const leftEndY = fulcrumY - beamHalfLen * sin;
    const rightEndX = fulcrumX + beamHalfLen * cos;
    const rightEndY = fulcrumY + beamHalfLen * sin;

    const centers = this.getPlatformCenters();

    // Draw Balance Beam & Steel Hangers
    this.beamGfx.clear();

    // Hanger steel cables from beam ends to platforms
    this.beamGfx.lineStyle(3 * scale, 0x94a3b8, 0.95);
    this.beamGfx.lineBetween(leftEndX, leftEndY, centers.leftX - 42 * scale, centers.leftY + 2);
    this.beamGfx.lineBetween(leftEndX, leftEndY, centers.leftX + 42 * scale, centers.leftY + 2);
    this.beamGfx.lineBetween(rightEndX, rightEndY, centers.rightX - 42 * scale, centers.rightY + 2);
    this.beamGfx.lineBetween(rightEndX, rightEndY, centers.rightX + 42 * scale, centers.rightY + 2);

    // Main steel balance beam
    this.beamGfx.lineStyle(12 * scale, 0x0b1929, 1);
    this.beamGfx.lineBetween(leftEndX, leftEndY, rightEndX, rightEndY);
    this.beamGfx.lineStyle(7 * scale, this.currentEq?.tilted ? 0xef4444 : 0xf59e0b, 1);
    this.beamGfx.lineBetween(leftEndX, leftEndY, rightEndX, rightEndY);

    // Pivot hub & status LED
    this.beamGfx.fillStyle(0x1e354d, 1);
    this.beamGfx.lineStyle(3 * scale, 0x0b1929, 1);
    this.beamGfx.fillCircle(fulcrumX, fulcrumY, 16 * scale);
    this.beamGfx.strokeCircle(fulcrumX, fulcrumY, 16 * scale);

    const ledColor = this.currentEq?.tilted
      ? 0xef4444
      : this.currentEq?.step === 2
        ? 0x10b981
        : 0x22d3ee;
    this.beamGfx.fillStyle(ledColor, 1);
    this.beamGfx.fillCircle(fulcrumX, fulcrumY, 7 * scale);

    // Position platforms & cargo
    this.leftPlatformContainer.setPosition(centers.leftX, centers.leftY);
    this.rightPlatformContainer.setPosition(centers.rightX, centers.rightY);
    this.leftCargoContainer.setPosition(centers.leftX, centers.leftY);
    this.rightCargoContainer.setPosition(centers.rightX, centers.rightY);

    // Draw gantry crane cables
    this.cableGfx.clear();
    const hookY = gantryY + 52 * scale + this.craneCableDrop;
    this.cableGfx.lineStyle(2.5 * scale, 0xdbeafe, 0.7);
    this.cableGfx.lineBetween(this.craneTrolleyX - 18 * scale, gantryY + 18 * scale, this.craneTrolleyX - 18 * scale, hookY);
    this.cableGfx.lineBetween(this.craneTrolleyX + 18 * scale, gantryY + 18 * scale, this.craneTrolleyX + 18 * scale, hookY);
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.playSfx('click');

    this.screen = 'playing';
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.solvedCount = 0;
    this.shipIndex = 0;
    this.eqIndex = 0;
    this.bothSides = true;
    this.inputLocked = false;
    this.lockedCratesCount = 0;
    this.beamAngle = 0;
    this.targetBeamAngle = 0;

    this.ui.showPlaying();
    this.ui.updateMode(this.bothSides);
    this.rebuildDockBay();
    this.startShipWave(0);
  }

  private startShipWave(index: number): void {
    this.shipIndex = index;
    this.eqIndex = 0;
    const wave = SHIP_WAVES[index];
    this.waveEquations = buildWaveEquations(wave);
    this.timerSec = wave.timeLimitSec ?? null;

    // Switch ship sprite & animate arrival from left
    this.shipSprite.setTexture(wave.spriteKey);
    this.shipOffsetX = -this.m.w * 0.45;
    this.tweens.add({
      targets: this,
      shipOffsetX: 0,
      duration: 1200,
      ease: 'Cubic.easeOut',
    });

    this.audio.playSfx('ship_horn', 0.75);
    this.ui.showShipArrival(wave);
    this.time.delayedCall(1500, () => {
      this.ui.hideShipArrival();
    });
    this.loadEquation(0);
  }

  private loadEquation(index: number): void {
    this.eqIndex = index;
    this.currentEq = this.waveEquations[index];
    this.targetBeamAngle = 0;
    this.inputLocked = false;
    this.craneTargetX = this.m.fulcrumX;

    this.rebuildCargoSprites();
    this.syncUi();
  }

  private syncUi(): void {
    const wave = SHIP_WAVES[this.shipIndex];
    this.ui.updateHud({
      shipIndex: this.shipIndex,
      shipTotal: SHIP_WAVES.length,
      wave,
      eqIndex: this.eqIndex,
      score: this.score,
      streak: this.streak,
      timerSec: this.timerSec,
    });
    this.ui.updateEquation(this.currentEq, this.inputLocked);
  }

  public toggleMode(): void {
    this.audio.playSfx('click');
    this.bothSides = !this.bothSides;
    this.ui.updateMode(this.bothSides);
    if (!this.bothSides) {
      this.ui.showFeedback('Warning: LEFT ONLY mode active — applying ops will tilt the dock!', 'warn');
    } else {
      this.ui.showFeedback('BOTH SIDES mode active — balanced operations.', 'ok');
    }
  }

  public quickReset(): void {
    if (this.screen !== 'playing' || this.inputLocked) return;
    this.audio.playSfx('reset');
    this.ui.hideShipArrival();
    this.currentEq = resetEquationState(this.currentEq);
    this.bothSides = true;
    this.targetBeamAngle = 0;
    this.craneTargetX = this.m.fulcrumX;

    this.ui.updateMode(true);
    this.rebuildCargoSprites();
    this.syncUi();
    this.ui.showFeedback('Quick Balance Reset! Platforms snapped level — zero penalty.', 'ok');
  }

  public handleOperation(action: OperationAction): boolean {
    if (this.screen !== 'playing' || this.inputLocked) return false;
    this.audio.unlockAndStartBgm();
    this.ui.hideShipArrival();

    const result = applyOperation(this.currentEq, action, this.bothSides);
    this.currentEq = result.nextState;

    if (!result.ok) {
      // Unbalanced / invalid move -> tilt dock!
      this.streak = 0;
      this.targetBeamAngle = result.tiltDir * 14;
      this.audio.playSfx('tilt_buzz', 0.8);
      this.cameras.main.shake(140, 0.0045);
      this.spawnSparks(this.m.fulcrumX, this.m.fulcrumY, 0xef4444, 10);
      this.ui.showFeedback(result.message, 'warn');
      this.syncUi();
      return false;
    }

    // Valid balanced peel!
    this.targetBeamAngle = 0;
    this.audio.playSfx('crane_hum', 0.65);
    this.audio.playSfx('balance_chime', 0.8);

    const centers = this.getPlatformCenters();
    this.spawnFloatingLabel(centers.leftX, centers.leftY - 88 * this.m.scale, action.label, '#22d3ee');
    this.spawnFloatingLabel(centers.rightX, centers.rightY - 88 * this.m.scale, action.label, '#fbbf24');
    this.spawnSparks(centers.leftX, centers.leftY - 40 * this.m.scale, 0x22d3ee, 8);
    this.spawnSparks(centers.rightX, centers.rightY - 40 * this.m.scale, 0xfbbf24, 8);

    // Sweep crane smoothly across the scale
    this.craneTargetX = centers.leftX;
    this.time.delayedCall(220, () => {
      if (this.screen === 'playing') {
        this.craneTargetX = centers.rightX;
      }
    });

    this.rebuildCargoSprites();
    this.ui.showFeedback(result.message, 'ok');

    if (result.solved) {
      this.onEquationSolved();
    } else {
      this.syncUi();
    }
    return true;
  }

  private onEquationSolved(): void {
    this.inputLocked = true;
    this.solvedCount++;
    this.streak++;
    if (this.streak > this.bestStreak) this.bestStreak = this.streak;

    const basePts = 100;
    const cleanBonus = this.currentEq.cleanSolve ? 50 : 0;
    const streakBonus = Math.min(this.streak - 1, 5) * 25;
    const speedBonus = this.timerSec !== null ? Math.round(this.timerSec * 2) : 0;
    const earned = basePts + cleanBonus + streakBonus + speedBonus;
    this.score += earned;

    this.syncUi();
    this.animateCargoDrop(earned);
  }

  private animateCargoDrop(earned: number): void {
    const centers = this.getPlatformCenters();
    const { bayX, bayY, scale } = this.m;

    // Create a flying solved crate carried by the crane to the Dockyard Cargo Bay
    const flyingCrate = this.add
      .image(centers.leftX, centers.leftY - 36 * scale, 'mystery_crate')
      .setDisplaySize(54 * scale, 54 * scale)
      .setDepth(14);

    this.craneTargetX = centers.leftX;
    this.audio.playSfx('clank', 0.75);

    this.tweens.add({
      targets: flyingCrate,
      y: this.m.gantryY + 72 * scale,
      duration: 280,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.craneTargetX = bayX;
        this.tweens.add({
          targets: flyingCrate,
          x: bayX,
          duration: 420,
          ease: 'Cubic.easeInOut',
          onComplete: () => {
            this.tweens.add({
              targets: flyingCrate,
              y: bayY - 24 * scale,
              scaleX: flyingCrate.scaleX * 0.65,
              scaleY: flyingCrate.scaleY * 0.65,
              duration: 240,
              ease: 'Bounce.easeOut',
              onComplete: () => {
                flyingCrate.destroy();
                this.lockedCratesCount++;
                this.rebuildDockBay();
                this.audio.playSfx('cargo_lock', 0.85);
                this.spawnSparks(bayX, bayY - 20 * scale, 0xfbbf24, 16);
                this.spawnFloatingLabel(bayX, bayY - 62 * scale, `+${earned}`, '#fde047');

                this.time.delayedCall(520, () => {
                  if (this.screen === 'playing') {
                    this.advanceAfterSolve();
                  }
                });
              },
            });
          },
        });
      },
    });
  }

  private advanceAfterSolve(): void {
    const wave = SHIP_WAVES[this.shipIndex];
    if (this.eqIndex + 1 < wave.equationsCount) {
      this.loadEquation(this.eqIndex + 1);
      return;
    }

    // Current ship cleared! Sail off and bring next ship or finish shift
    if (this.shipIndex + 1 < SHIP_WAVES.length) {
      this.tweens.add({
        targets: this,
        shipOffsetX: this.m.w * 0.9,
        duration: 750,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          if (this.screen === 'playing') {
            this.startShipWave(this.shipIndex + 1);
          }
        },
      });
    } else {
      this.finishGame(true);
    }
  }

  private finishGame(won: boolean): void {
    this.screen = 'gameover';
    this.inputLocked = true;
    this.ui.showSummary({
      won,
      score: this.score,
      solved: this.solvedCount,
      total: this.totalEquations,
      bestStreak: this.bestStreak,
    });
  }

  private spawnFloatingLabel(x: number, y: number, text: string, color: string): void {
    const lbl = this.add
      .text(x, y, text, {
        fontFamily: 'Space Mono',
        fontSize: `${Math.max(16, Math.round(22 * this.m.scale))}px`,
        fontStyle: 'bold',
        color,
        stroke: '#081524',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5);
    this.fxContainer.add(lbl);

    this.tweens.add({
      targets: lbl,
      y: y - 44 * this.m.scale,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => lbl.destroy(),
    });
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const dot = this.add.circle(x, y, 3.5 * this.m.scale, color);
      this.fxContainer.add(dot);
      const angle = Math.random() * Math.PI * 2;
      const dist = (24 + Math.random() * 44) * this.m.scale;
      this.tweens.add({
        targets: dot,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 420 + Math.random() * 240,
        ease: 'Cubic.easeOut',
        onComplete: () => dot.destroy(),
      });
    }
  }

  public stepSimulation(dtSec: number): void {
    this.elapsedSec += dtSec;

    // Gentle ship bobbing on harbor water
    const bobY = Math.sin(this.elapsedSec * 1.9) * 4 * this.m.scale;
    const bobRot = Math.sin(this.elapsedSec * 1.3) * 0.012;
    this.shipSprite.setPosition(
      this.m.w * 0.22 + this.shipOffsetX,
      this.m.waterY + 22 * this.m.scale + bobY
    );
    this.shipSprite.setRotation(bobRot);

    // Subtle animated water shimmer bands
    this.waterGfx.clear();
    this.waterGfx.fillStyle(0xe0f9ff, 0.14);
    for (let i = 0; i < 6; i++) {
      const wy = this.m.waterY + (14 + i * 16) * this.m.scale;
      const wx = ((this.elapsedSec * (18 + i * 4) + i * 220) % (this.m.w + 180)) - 90;
      this.waterGfx.fillRoundedRect(wx, wy, (70 + i * 14) * this.m.scale, 3 * this.m.scale, 2);
    }

    // Smoothly ease balance beam angle & gantry trolley
    const lerpRate = Math.min(1, dtSec * 8.5);
    this.beamAngle = Phaser.Math.Linear(this.beamAngle, this.targetBeamAngle, lerpRate);
    this.craneTrolleyX = Phaser.Math.Linear(this.craneTrolleyX, this.craneTargetX, Math.min(1, dtSec * 6.5));
    this.craneSprite.setPosition(this.craneTrolleyX, this.m.gantryY - 6 * this.m.scale);
    this.syncBeamAndPlatforms();

    // Speed Barge timer countdown
    if (this.screen === 'playing' && !this.inputLocked && this.timerSec !== null) {
      this.timerSec = Math.max(0, this.timerSec - dtSec);
      this.ui.updateHud({
        shipIndex: this.shipIndex,
        shipTotal: SHIP_WAVES.length,
        wave: SHIP_WAVES[this.shipIndex],
        eqIndex: this.eqIndex,
        score: this.score,
        streak: this.streak,
        timerSec: this.timerSec,
      });
      if (this.timerSec <= 0) {
        this.audio.playSfx('tilt_buzz', 0.9);
        this.finishGame(false);
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dtSec = Math.min(0.05, delta / 1000);
    this.stepSimulation(dtSec);
  }

  public applyOpFromApi(kind: OperationKind, value: number, bothSides?: boolean): boolean {
    if (typeof bothSides === 'boolean') {
      this.bothSides = bothSides;
      this.ui.updateMode(this.bothSides);
    }
    const labelMap: Record<OperationKind, string> = {
      add: `+ ${value}`,
      sub: `− ${value}`,
      div: `÷ ${value}`,
      mul: `× ${value}`,
    };
    return this.handleOperation({
      kind,
      value,
      label: labelMap[kind],
      category: kind === 'add' || kind === 'sub' ? 'ballast' : 'factor',
    });
  }

  public getPublicState(): GamePublicState {
    const wave = SHIP_WAVES[this.shipIndex] ?? SHIP_WAVES[0];
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      streak: this.streak,
      bestStreak: this.bestStreak,
      solvedCount: this.solvedCount,
      totalEquations: this.totalEquations,
      shipIndex: this.shipIndex,
      shipType: wave.id,
      equationIndex: this.eqIndex,
      equationText: this.currentEq ? formatEquation(this.currentEq) : '',
      equationStep: this.currentEq ? this.currentEq.step : 0,
      tilted: this.currentEq ? this.currentEq.tilted : false,
      bothSides: this.bothSides,
      timerSec: this.timerSec,
      player: {
        x: Math.round(this.craneTrolleyX),
        y: Math.round(this.m?.gantryY ?? 0),
        state: this.inputLocked ? 'dropping' : this.currentEq?.tilted ? 'tilted' : 'ready',
      },
    };
  }
}
