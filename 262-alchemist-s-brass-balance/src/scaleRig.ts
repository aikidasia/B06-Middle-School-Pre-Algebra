import Phaser from 'phaser';
import { PanState } from './types';
import { decomposeWeights, formatSideText } from './puzzles';

export interface PanItemVisual {
  container: Phaser.GameObjects.Container;
  kind: 'pouch' | 'weight';
  value: number;
  side: 'left' | 'right';
  baseX: number;
  baseY: number;
  glow?: Phaser.GameObjects.Arc;
}

export class ScaleRig {
  private scene: Phaser.Scene;
  private root: Phaser.GameObjects.Container;
  private baseSprite: Phaser.GameObjects.Image;
  private beamContainer: Phaser.GameObjects.Container;
  private beamGraphics: Phaser.GameObjects.Graphics;
  private dialGraphics: Phaser.GameObjects.Graphics;
  private needleGraphics: Phaser.GameObjects.Graphics;

  private leftPanContainer: Phaser.GameObjects.Container;
  private rightPanContainer: Phaser.GameObjects.Container;
  private leftPanSprite: Phaser.GameObjects.Image;
  private rightPanSprite: Phaser.GameObjects.Image;
  private leftItemsContainer: Phaser.GameObjects.Container;
  private rightItemsContainer: Phaser.GameObjects.Container;
  private leftDividerGraphics: Phaser.GameObjects.Graphics;
  private rightDividerGraphics: Phaser.GameObjects.Graphics;

  private leftLabelBg: Phaser.GameObjects.Graphics;
  private leftLabelText: Phaser.GameObjects.Text;
  private rightLabelBg: Phaser.GameObjects.Graphics;
  private rightLabelText: Phaser.GameObjects.Text;

  private tongsSprite: Phaser.GameObjects.Image;
  private fxLayer: Phaser.GameObjects.Container;

  private items: PanItemVisual[] = [];
  private currentPans: PanState = {
    leftPouches: 1,
    leftGrams: 3,
    rightPouches: 0,
    rightGrams: 8,
  };

  // Layout geometry (in root-local coordinates where (0, 0) is fulcrum pivot)
  private halfBeam = 195;
  private panScale = 0.48;
  private scaleFactor = 1;
  private pivotX = 640;
  private pivotY = 260;

  // Physics / animation state
  private beamAngle = 0; // radians
  private targetAngle = 0;
  private idleTime = 0;
  private wobbleActive = false;
  private wobbleElapsed = 0;
  private wobbleDuration = 1.15;
  private wobbleDir = 1; // +1 tips right down, -1 tips left down
  private panSwing = 0;

  private tongsFollowingPointer = false;
  private tongsOverride = false;

  private onSingleItemClicked: (side: 'left' | 'right', kind: 'pouch' | 'weight', value: number, worldPos: { x: number; y: number }) => void;

  constructor(
    scene: Phaser.Scene,
    onSingleItemClicked: (side: 'left' | 'right', kind: 'pouch' | 'weight', value: number, worldPos: { x: number; y: number }) => void
  ) {
    this.scene = scene;
    this.onSingleItemClicked = onSingleItemClicked;

    this.root = scene.add.container(640, 260);
    this.root.setDepth(10);

    // Central ornate brass pillar base
    // In scale_base.png (256x512), pivot ring center is around y = 115 / 512 = 0.225
    this.baseSprite = scene.add.image(0, 0, 'scale_base');
    this.baseSprite.setOrigin(0.5, 0.225);
    this.root.add(this.baseSprite);

    // Subtle brass degree dial behind fulcrum
    this.dialGraphics = scene.add.graphics();
    this.root.add(this.dialGraphics);

    // Pivoting brass beam container
    this.beamContainer = scene.add.container(0, 0);
    this.beamGraphics = scene.add.graphics();
    this.needleGraphics = scene.add.graphics();
    this.beamContainer.add([this.beamGraphics, this.needleGraphics]);
    this.root.add(this.beamContainer);

    // Left & Right suspended pans
    // In scale_pan.png (512x512), hanging ring center is around y = 146 / 512 = 0.285
    this.leftPanContainer = scene.add.container(-this.halfBeam, 0);
    this.leftPanSprite = scene.add.image(0, 0, 'scale_pan');
    this.leftPanSprite.setOrigin(0.5, 0.285);
    this.leftItemsContainer = scene.add.container(0, 0);
    this.leftDividerGraphics = scene.add.graphics();
    this.leftLabelBg = scene.add.graphics();
    this.leftLabelText = scene.add.text(0, 0, 'x + 3', {
      fontFamily: 'MedievalSharp, Spectral, serif',
      fontSize: '20px',
      color: '#fff6df',
      stroke: '#24130a',
      strokeThickness: 4,
    }).setOrigin(0.5);
    this.leftPanContainer.add([
      this.leftPanSprite,
      this.leftItemsContainer,
      this.leftDividerGraphics,
      this.leftLabelBg,
      this.leftLabelText,
    ]);

    this.rightPanContainer = scene.add.container(this.halfBeam, 0);
    this.rightPanSprite = scene.add.image(0, 0, 'scale_pan');
    this.rightPanSprite.setOrigin(0.5, 0.285);
    this.rightItemsContainer = scene.add.container(0, 0);
    this.rightDividerGraphics = scene.add.graphics();
    this.rightLabelBg = scene.add.graphics();
    this.rightLabelText = scene.add.text(0, 0, '8', {
      fontFamily: 'MedievalSharp, Spectral, serif',
      fontSize: '20px',
      color: '#fff6df',
      stroke: '#24130a',
      strokeThickness: 4,
    }).setOrigin(0.5);
    this.rightPanContainer.add([
      this.rightPanSprite,
      this.rightItemsContainer,
      this.rightDividerGraphics,
      this.rightLabelBg,
      this.rightLabelText,
    ]);

    this.root.add([this.leftPanContainer, this.rightPanContainer]);

    // FX layer above pans
    this.fxLayer = scene.add.container(0, 0);
    this.fxLayer.setDepth(25);

    // Precision brass tongs visual cue
    this.tongsSprite = scene.add.image(640, 260, 'alchemist_tongs');
    // Tips are at top-right of alchemist_tongs.png; flipX so tips point top-left like a natural pointer!
    this.tongsSprite.setFlipX(true);
    this.tongsSprite.setOrigin(0.12, 0.14);
    this.tongsSprite.setDepth(35);
    this.tongsSprite.setAlpha(0);

    // Desktop subtle tongs cursor cue when hovering over the scale zone
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    if (!isCoarse) {
      scene.input.on('pointermove', (p: Phaser.Input.Pointer) => {
        if (this.tongsOverride) return;
        const dx = Math.abs(p.x - this.pivotX);
        const dy = p.y - this.pivotY;
        const inScaleZone = dx < this.halfBeam * this.scaleFactor * 1.55 && dy > -60 && dy < 240 * this.scaleFactor;
        this.tongsFollowingPointer = inScaleZone;
        if (inScaleZone) {
          this.tongsSprite.setPosition(p.x + 8, p.y + 8);
          this.tongsSprite.setAlpha(0.88);
        } else {
          this.tongsSprite.setAlpha(0);
        }
      });
    }

    this.drawBeam();
  }

  public getPivotPosition(): { x: number; y: number } {
    return { x: this.pivotX, y: this.pivotY };
  }

  public layout(width: number, height: number): void {
    // Fit cleanly between the top equation plaque and bottom brass tool tray
    const isCompactH = height < 470;
    const usableTop = isCompactH ? 62 : 108;
    const usableBottom = isCompactH ? height - 74 : height - 118;
    const usableH = Math.max(180, usableBottom - usableTop);
    const usableW = Math.max(300, width - 36);

    // Base design size of the full scale is ~660w x 380h
    const sW = usableW / 680;
    const sH = usableH / 385;
    this.scaleFactor = Phaser.Math.Clamp(Math.min(sW, sH), 0.46, 1.18);

    this.pivotX = width * 0.5;
    this.pivotY = usableTop + usableH * 0.34;

    this.root.setPosition(this.pivotX, this.pivotY);
    this.root.setScale(this.scaleFactor);

    // Base pillar scaling so its pedestal sits neatly on the workbench
    this.baseSprite.setScale(0.68);
    this.panScale = 0.56;
    this.leftPanSprite.setScale(this.panScale);
    this.rightPanSprite.setScale(this.panScale);
    this.tongsSprite.setScale(0.32 * this.scaleFactor);

    this.drawBeam();
    this.positionPans();
    this.refreshPanLabels();
  }

  private drawBeam(): void {
    const hb = this.halfBeam;
    this.dialGraphics.clear();
    // Engraved golden arc behind pivot
    this.dialGraphics.lineStyle(2.5, 0xe8bc64, 0.55);
    this.dialGraphics.beginPath();
    this.dialGraphics.arc(0, 0, 44, Phaser.Math.DegToRad(-145), Phaser.Math.DegToRad(-35), false);
    this.dialGraphics.strokePath();
    // Center tick mark (perfect balance)
    this.dialGraphics.lineStyle(3, 0xfde68a, 0.9);
    this.dialGraphics.lineBetween(0, -52, 0, -38);

    this.beamGraphics.clear();
    // Shadow under beam
    this.beamGraphics.fillStyle(0x1f1006, 0.45);
    this.beamGraphics.fillRoundedRect(-hb - 6, -5, (hb + 6) * 2, 16, 7);

    // Main burnished brass bar
    this.beamGraphics.fillStyle(0xb67e28, 1);
    this.beamGraphics.fillRoundedRect(-hb - 4, -9, (hb + 4) * 2, 16, 7);

    // Bright golden upper specular highlight
    this.beamGraphics.fillStyle(0xf7d98b, 0.85);
    this.beamGraphics.fillRoundedRect(-hb + 4, -7, (hb - 4) * 2, 5, 3);

    // Decorative flared center medallion
    this.beamGraphics.fillStyle(0xd39d42, 1);
    this.beamGraphics.fillCircle(0, 0, 18);
    this.beamGraphics.lineStyle(2.5, 0xffe9a6, 0.9);
    this.beamGraphics.strokeCircle(0, 0, 18);
    this.beamGraphics.fillStyle(0x523115, 1);
    this.beamGraphics.fillCircle(0, 0, 7);
    this.beamGraphics.fillStyle(0xfde68a, 1);
    this.beamGraphics.fillCircle(0, 0, 3.5);

    // End hooks / rings
    for (const sx of [-hb, hb]) {
      this.beamGraphics.fillStyle(0xf3c96b, 1);
      this.beamGraphics.fillCircle(sx, 0, 9);
      this.beamGraphics.lineStyle(2, 0x5c3614, 0.9);
      this.beamGraphics.strokeCircle(sx, 0, 9);
      this.beamGraphics.fillStyle(0x2a160a, 1);
      this.beamGraphics.fillCircle(sx, 0, 3.5);
    }

    // Balance pointer needle pointing upward from pivot
    this.needleGraphics.clear();
    this.needleGraphics.fillStyle(0xfde68a, 1);
    this.needleGraphics.fillTriangle(-4, -14, 4, -14, 0, -48);
    this.needleGraphics.lineStyle(1.5, 0x6e4315, 0.9);
    this.needleGraphics.strokeTriangle(-4, -14, 4, -14, 0, -48);
  }

  public setPans(pans: PanState, animateDrop = false): void {
    this.currentPans = { ...pans };
    this.rebuildPanItems(animateDrop);
    this.refreshPanLabels();
  }

  private rebuildPanItems(animateDrop: boolean): void {
    this.leftItemsContainer.removeAll(true);
    this.rightItemsContainer.removeAll(true);
    this.items = [];

    // Dish floor in pan-local coords:
    // scale_pan.png is 512x512, origin Y = 0.285 -> hanging ring at y=0, dish floor at y = (430 - 146) * panScale
    const dishFloorY = (434 - 146) * this.panScale;

    this.populateSide('left', this.leftItemsContainer, this.currentPans.leftPouches, this.currentPans.leftGrams, dishFloorY, animateDrop);
    this.populateSide('right', this.rightItemsContainer, this.currentPans.rightPouches, this.currentPans.rightGrams, dishFloorY, animateDrop);
  }

  private populateSide(
    side: 'left' | 'right',
    container: Phaser.GameObjects.Container,
    pouches: number,
    grams: number,
    dishFloorY: number,
    animateDrop: boolean
  ): void {
    const preferredGroup = side === 'right' && this.currentPans.leftPouches > 1 && this.currentPans.leftGrams === 0
      ? this.currentPans.leftPouches
      : 0;
    const weights = decomposeWeights(grams, preferredGroup);

    type Entry = { kind: 'pouch' | 'weight'; value: number };
    const entries: Entry[] = [];
    for (let i = 0; i < pouches; i++) entries.push({ kind: 'pouch', value: 1 });
    for (const w of weights) entries.push({ kind: 'weight', value: w });

    if (entries.length === 0) return;

    // Arrange neatly in 1 or 2 rows inside the wide brass dish
    const maxPerRow = entries.length <= 5 ? entries.length : Math.ceil(entries.length / 2);
    const dishWidth = 148;

    entries.forEach((entry, idx) => {
      const row = Math.floor(idx / maxPerRow);
      const col = idx % maxPerRow;
      const itemsInRow = row === 0 ? Math.min(maxPerRow, entries.length) : entries.length - maxPerRow;
      const spacing = itemsInRow <= 1 ? 0 : Math.min(36, dishWidth / Math.max(1, itemsInRow - 0.35));
      const x = (col - (itemsInRow - 1) / 2) * spacing;
      const y = dishFloorY - row * 32;

      const itemNode = this.scene.add.container(x, animateDrop ? y - 34 : y);
      let glow: Phaser.GameObjects.Arc | undefined;

      if (entry.kind === 'pouch') {
        const s = entries.length > 5 ? 0.17 : 0.21;
        glow = this.scene.add.circle(0, -20 * (s / 0.21), 24 * (s / 0.21), 0xc084fc, 0.26);
        const img = this.scene.add.image(0, 0, 'mystery_pouch');
        img.setOrigin(0.5, 0.94);
        img.setScale(s);

        const lbl = this.scene.add.text(0, -19 * (s / 0.21), 'x', {
          fontFamily: 'MedievalSharp, serif',
          fontSize: entries.length > 5 ? '18px' : '22px',
          color: '#fef08a',
          stroke: '#2e1065',
          strokeThickness: 4,
        }).setOrigin(0.5);

        itemNode.add([glow, img, lbl]);
        img.setInteractive({ useHandCursor: true });
        img.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          pointer.event?.stopPropagation?.();
          const m = itemNode.getWorldTransformMatrix();
          this.onSingleItemClicked(side, 'pouch', 1, { x: m.tx, y: m.ty - 20 });
        });
      } else {
        const baseScale = entry.value >= 10 ? 0.195 : entry.value >= 5 ? 0.175 : entry.value >= 2 ? 0.155 : 0.138;
        const s = entries.length > 6 ? baseScale * 0.84 : baseScale;
        const img = this.scene.add.image(0, 0, 'brass_weight');
        img.setOrigin(0.5, 0.94);
        img.setScale(s);

        const lbl = this.scene.add.text(0, -17 * (s / 0.175), `${entry.value}g`, {
          fontFamily: 'Spectral, serif',
          fontSize: entries.length > 6 ? '12px' : '14px',
          fontStyle: 'bold',
          color: '#fff8e1',
          stroke: '#241106',
          strokeThickness: 3.5,
        }).setOrigin(0.5);

        itemNode.add([img, lbl]);
        img.setInteractive({ useHandCursor: true });
        img.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
          pointer.event?.stopPropagation?.();
          const m = itemNode.getWorldTransformMatrix();
          this.onSingleItemClicked(side, 'weight', entry.value, { x: m.tx, y: m.ty - 16 });
        });
      }

      container.add(itemNode);
      this.items.push({
        container: itemNode,
        kind: entry.kind,
        value: entry.value,
        side,
        baseX: x,
        baseY: y,
        glow,
      });

      if (animateDrop) {
        itemNode.setAlpha(0);
        this.scene.tweens.add({
          targets: itemNode,
          y,
          alpha: 1,
          duration: 280,
          delay: idx * 24,
          ease: 'Back.easeOut',
        });
      }
    });
  }

  private refreshPanLabels(): void {
    const labelY = (496 - 146) * this.panScale + 18;
    const drawPill = (bg: Phaser.GameObjects.Graphics, txt: Phaser.GameObjects.Text, label: string) => {
      txt.setText(label);
      txt.setPosition(0, labelY);
      const w = Math.max(76, txt.width + 26);
      const h = 30;
      bg.clear();
      bg.fillStyle(0x24130a, 0.92);
      bg.fillRoundedRect(-w / 2, labelY - h / 2, w, h, 14);
      bg.lineStyle(2, 0xd39d42, 0.95);
      bg.strokeRoundedRect(-w / 2, labelY - h / 2, w, h, 14);
    };

    const leftStr = formatSideText(this.currentPans.leftPouches, this.currentPans.leftGrams, true);
    const rightStr = `${this.currentPans.rightGrams}g`;
    drawPill(this.leftLabelBg, this.leftLabelText, leftStr);
    drawPill(this.rightLabelBg, this.rightLabelText, rightStr);
  }

  private positionPans(): void {
    const cos = Math.cos(this.beamAngle);
    const sin = Math.sin(this.beamAngle);
    const lx = -this.halfBeam * cos;
    const ly = -this.halfBeam * sin;
    const rx = this.halfBeam * cos;
    const ry = this.halfBeam * sin;

    this.beamContainer.setRotation(this.beamAngle);
    this.leftPanContainer.setPosition(lx, ly);
    this.rightPanContainer.setPosition(rx, ry);
    this.leftPanContainer.setRotation(this.panSwing);
    this.rightPanContainer.setRotation(this.panSwing);
  }

  public update(dt: number): void {
    this.idleTime += dt;

    // Gentle magical pulse on mystery pouch glows
    for (const item of this.items) {
      if (item.glow) {
        const pulse = 0.22 + 0.14 * Math.sin(this.idleTime * 3.8 + item.baseX * 0.05);
        item.glow.setAlpha(pulse);
      }
    }

    if (this.wobbleActive) {
      this.wobbleElapsed += dt;
      const t = this.wobbleElapsed;
      const p = Math.min(1, t / this.wobbleDuration);
      // Violent tip toward heavy side followed by heavy bouncing wobble
      const env = Math.pow(1 - p, 1.35);
      const initialTip = Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5) * 0.34 * Math.exp(-t * 1.9);
      const bounce = Math.sin(t * 19.5) * 0.24 * env;
      this.beamAngle = this.wobbleDir * (initialTip + bounce);
      this.panSwing = -Math.cos(t * 19.5) * 0.16 * env * this.wobbleDir;

      if (this.wobbleElapsed >= this.wobbleDuration) {
        this.wobbleActive = false;
        this.beamAngle = 0;
        this.panSwing = 0;
      }
    } else {
      // Subtle living equilibrium breathing
      const breathe = Math.sin(this.idleTime * 1.65) * 0.008;
      this.beamAngle = Phaser.Math.Linear(this.beamAngle, this.targetAngle + breathe, Math.min(1, dt * 8));
      this.panSwing = Phaser.Math.Linear(this.panSwing, -breathe * 0.5, Math.min(1, dt * 8));
    }

    this.positionPans();
  }

  /**
   * Violent scale wobble when player attempts a one-sided or invalid operation.
   */
  public playWobble(
    heavySide: 'left' | 'right',
    focusWorldPos?: { x: number; y: number },
    onComplete?: () => void
  ): void {
    this.wobbleActive = true;
    this.wobbleElapsed = 0;
    this.wobbleDir = heavySide === 'right' ? 1 : -1;

    // Swoop tongs to the attempted single item if provided
    if (focusWorldPos) {
      this.tongsOverride = true;
      this.tongsSprite.setAlpha(1);
      this.tongsSprite.setPosition(focusWorldPos.x + 48, focusWorldPos.y - 68);
      this.scene.tweens.add({
        targets: this.tongsSprite,
        x: focusWorldPos.x + 6,
        y: focusWorldPos.y - 10,
        duration: 180,
        ease: 'Quad.easeOut',
        yoyo: true,
        hold: 260,
        onComplete: () => {
          this.tongsOverride = false;
          if (!this.tongsFollowingPointer) {
            this.tongsSprite.setAlpha(0);
          }
        },
      });
    }

    // Puff of alchemical dust sparks from the fulcrum
    this.spawnSparkBurst(this.pivotX, this.pivotY, 0xf87171, 10);

    this.scene.time.delayedCall(this.wobbleDuration * 1000, () => {
      onComplete?.();
    });
  }

  /**
   * Paired subtraction animation: removes matching weights from BOTH pans simultaneously!
   */
  public playPairedSubtract(amount: number, onMidpoint: () => void, onComplete: () => void): void {
    const leftM = this.leftPanContainer.getWorldTransformMatrix();
    const rightM = this.rightPanContainer.getWorldTransformMatrix();
    const dishOffY = 140 * this.scaleFactor;

    const makeGhost = (wx: number, wy: number) => {
      const c = this.scene.add.container(wx, wy);
      const img = this.scene.add.image(0, 0, 'brass_weight').setScale(0.18 * this.scaleFactor);
      const txt = this.scene.add.text(0, 2, `-${amount}g`, {
        fontFamily: 'MedievalSharp, serif',
        fontSize: `${Math.round(18 * this.scaleFactor)}px`,
        color: '#fef08a',
        stroke: '#251307',
        strokeThickness: 4,
      }).setOrigin(0.5);
      c.add([img, txt]);
      this.fxLayer.add(c);
      this.scene.tweens.add({
        targets: c,
        y: wy - 95 * this.scaleFactor,
        alpha: 0,
        scale: 1.25,
        duration: 540,
        ease: 'Cubic.easeOut',
        onComplete: () => c.destroy(),
      });
    };

    onMidpoint();
    makeGhost(leftM.tx, leftM.ty + dishOffY);
    makeGhost(rightM.tx, rightM.ty + dishOffY);
    this.spawnSparkBurst(leftM.tx, leftM.ty + dishOffY, 0x6ee7b7, 10);
    this.spawnSparkBurst(rightM.tx, rightM.ty + dishOffY, 0x6ee7b7, 10);

    this.scene.time.delayedCall(460, onComplete);
  }

  /**
   * Paired partitioning / division animation: slices BOTH pans into `divisor` equal groups simultaneously!
   */
  public playPairedDivide(divisor: number, onMidpoint: () => void, onComplete: () => void): void {
    const drawDividers = (g: Phaser.GameObjects.Graphics) => {
      g.clear();
      const dishFloorY = (434 - 146) * this.panScale;
      const span = 156;
      g.lineStyle(3, 0xfde68a, 0.95);
      for (let i = 1; i < divisor; i++) {
        const dx = -span / 2 + (span * i) / divisor;
        g.lineBetween(dx, dishFloorY - 68, dx, dishFloorY + 6);
      }
      // Highlight the kept first group
      const groupW = span / divisor;
      g.fillStyle(0xfde68a, 0.22);
      g.fillRoundedRect(-span / 2, dishFloorY - 66, groupW, 70, 8);
    };

    drawDividers(this.leftDividerGraphics);
    drawDividers(this.rightDividerGraphics);

    const leftM = this.leftPanContainer.getWorldTransformMatrix();
    const rightM = this.rightPanContainer.getWorldTransformMatrix();
    const dishOffY = 140 * this.scaleFactor;

    this.spawnSparkBurst(leftM.tx, leftM.ty + dishOffY, 0xd8b4fe, 12);
    this.spawnSparkBurst(rightM.tx, rightM.ty + dishOffY, 0xfde68a, 12);

    this.scene.time.delayedCall(340, () => {
      onMidpoint();
      this.leftDividerGraphics.clear();
      this.rightDividerGraphics.clear();
      this.scene.time.delayedCall(260, onComplete);
    });
  }

  /**
   * Win celebration: isolated mystery pouch bursts into sparkling stars & reward coins!
   */
  public playIsolationCelebration(solution: number, onComplete: () => void): void {
    const leftM = this.leftPanContainer.getWorldTransformMatrix();
    const cx = leftM.tx;
    const cy = leftM.ty + 130 * this.scaleFactor;

    // Radiant golden-violet starburst
    this.spawnSparkBurst(cx, cy, 0xfde68a, 24);
    this.spawnSparkBurst(cx, cy, 0xd8b4fe, 16);

    // Floating golden "x = N" reveal banner over the pouch
    const reveal = this.scene.add.text(cx, cy - 12, `x = ${solution}!`, {
      fontFamily: 'MedievalSharp, serif',
      fontSize: `${Math.round(34 * this.scaleFactor)}px`,
      color: '#fef08a',
      stroke: '#3b0764',
      strokeThickness: 6,
    }).setOrigin(0.5);
    this.fxLayer.add(reveal);
    this.scene.tweens.add({
      targets: reveal,
      y: cy - 86 * this.scaleFactor,
      scale: 1.18,
      alpha: { from: 1, to: 0 },
      duration: 1250,
      ease: 'Cubic.easeOut',
      onComplete: () => reveal.destroy(),
    });

    // Fountain of spinning gold coins arcing toward top-right coin counter
    const targetX = this.scene.scale.width - 140;
    const targetY = 36;
    for (let i = 0; i < 8; i++) {
      const coin = this.scene.add.image(cx, cy, 'gold_coin').setScale(0.14 * this.scaleFactor);
      this.fxLayer.add(coin);
      const midX = cx + Phaser.Math.Between(-90, 90);
      const midY = cy - Phaser.Math.Between(60, 140);
      this.scene.tweens.add({
        targets: coin,
        x: midX,
        y: midY,
        duration: 280 + i * 35,
        ease: 'Quad.easeOut',
        onComplete: () => {
          this.scene.tweens.add({
            targets: coin,
            x: targetX,
            y: targetY,
            scale: 0.08,
            alpha: 0.2,
            duration: 520,
            ease: 'Cubic.easeIn',
            onComplete: () => coin.destroy(),
          });
        },
      });
    }

    this.scene.time.delayedCall(1250, onComplete);
  }

  private spawnSparkBurst(wx: number, wy: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const dist = Phaser.Math.FloatBetween(32, 96) * this.scaleFactor;
      const star = this.scene.add.star(wx, wy, 4, 3, 7, color, 1);
      star.setScale(Phaser.Math.FloatBetween(0.7, 1.35) * this.scaleFactor);
      this.fxLayer.add(star);
      this.scene.tweens.add({
        targets: star,
        x: wx + Math.cos(angle) * dist,
        y: wy + Math.sin(angle) * dist - 14,
        angle: Phaser.Math.Between(-180, 180),
        alpha: 0,
        scale: 0.2,
        duration: Phaser.Math.Between(420, 740),
        ease: 'Cubic.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  public destroy(): void {
    this.root.destroy(true);
    this.fxLayer.destroy(true);
    this.tongsSprite.destroy();
  }
}
