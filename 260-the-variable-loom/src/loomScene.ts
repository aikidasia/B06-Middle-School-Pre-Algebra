import Phaser from 'phaser';
import { LoomStateMode, TapestryMotif, TapestryPalette, WeaveRequest } from './types';

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  radius: number;
}

function hexToInt(hex: string): number {
  return parseInt(hex.replace('#', ''), 16);
}

export class LoomScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private loomFrame!: Phaser.GameObjects.Image;
  private shuttle!: Phaser.GameObjects.Image;
  private spoolLeft!: Phaser.GameObjects.Image;
  private spoolRight!: Phaser.GameObjects.Image;
  private warpGraphics!: Phaser.GameObjects.Graphics;
  private tapestryGraphics!: Phaser.GameObjects.Graphics;
  private fxGraphics!: Phaser.GameObjects.Graphics;
  private labelText!: Phaser.GameObjects.Text;

  // Loom bed geometry in screen coordinates
  private loomX = 900;
  private loomY = 380;
  private loomScale = 0.85;
  private bedX = 780;
  private bedY = 260;
  private bedW = 240;
  private bedH = 220;

  // Weaving state
  public mode: LoomStateMode = 'demo';
  private weaveProgress = 0; // 0..1
  private weaveElapsed = 0;
  private weaveDuration = 1.45;
  private activePalette: TapestryPalette = {
    primary: '#a83c2b',
    secondary: '#e4b34c',
    accent: '#28456c',
    trim: '#f4d98c',
  };
  private activeMotif: TapestryMotif = 'diamond';
  private failStyle: 'inverted' | 'tangled' | 'short' = 'inverted';
  private onWeaveComplete?: () => void;
  private onShuttlePass?: () => void;
  private lastShuttlePassIndex = -1;
  private shakeTimer = 0;

  // Particles
  private sparks: SparkParticle[] = [];
  private dust: DustMote[] = [];
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private isSceneReady = false;

  constructor() {
    super({ key: 'LoomScene' });
  }

  public setShuttleCallback(cb: () => void): void {
    this.onShuttlePass = cb;
  }

  preload(): void {
    this.load.image('workbench_bg', 'assets/backgrounds/workbench_bg.png');
    this.load.image('loom_frame', 'assets/sprites/loom_frame.png');
    this.load.image('shuttle', 'assets/sprites/shuttle.png');
    this.load.image('thread_spool', 'assets/sprites/thread_spool.png');
  }

  create(): void {
    this.isSceneReady = true;
    this.sparks = [];
    this.dust = [];
    this.weaveProgress = 0;
    this.weaveElapsed = 0;
    this.lastShuttlePassIndex = -1;
    this.shakeTimer = 0;

    // 1. Wood workbench backdrop
    this.bgImage = this.add.image(0, 0, 'workbench_bg').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Decorative thread spools resting near the loom
    this.spoolLeft = this.add.image(0, 0, 'thread_spool').setDepth(2).setAlpha(0.95);
    this.spoolRight = this.add
      .image(0, 0, 'thread_spool')
      .setDepth(2)
      .setAlpha(0.95)
      .setTint(0xc2d4f0);

    // 3. Warp threads & procedural woven tapestry (behind the hollow loom frame!)
    this.warpGraphics = this.add.graphics().setDepth(3);
    this.tapestryGraphics = this.add.graphics().setDepth(4);

    // 4. Ornate brass jacquard loom frame
    this.loomFrame = this.add.image(0, 0, 'loom_frame').setOrigin(0.5, 0.5).setDepth(6);

    // 5. Animated wooden & brass shuttle gliding across active weft row
    this.shuttle = this.add.image(0, 0, 'shuttle').setOrigin(0.5, 0.5).setDepth(7);

    // 6. Spark / unravel / dust FX layer
    this.fxGraphics = this.add.graphics().setDepth(9);

    // 7. Subtle diegetic brass nameplate above loom
    this.labelText = this.add
      .text(0, 0, 'JACQUARD LOOM BED', {
        fontFamily: 'Spectral, Georgia, serif',
        fontSize: '14px',
        color: '#f2d07b',
        stroke: '#2a1910',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(8);

    // Seed warm ambient dust motes
    for (let i = 0; i < 24; i++) {
      this.dust.push({
        x: Math.random() * this.scale.width,
        y: Math.random() * this.scale.height,
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 10,
        alpha: 0.12 + Math.random() * 0.22,
        radius: 1.2 + Math.random() * 1.8,
      });
    }

    this.layout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.events.once('shutdown', () => {
      this.isSceneReady = false;
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
    });

    this.drawWarpThreads();
    this.events.emit('loom-ready');
  }

  private layout(width: number, height: number): void {
    if (!this.isSceneReady) return;
    // Cover workbench background cleanly
    const bgTex = this.textures.get('workbench_bg').getSourceImage();
    const bgW = bgTex ? bgTex.width : 2048;
    const bgH = bgTex ? bgTex.height : 1024;
    const coverScale = Math.max(width / bgW, height / bgH);
    this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(coverScale);

    // Position loom in the right half, clear of top HUD bar and bottom feedback banner
    const leftDeskW = Math.min(width <= 920 ? 440 : 510, width * (width <= 920 ? 0.53 : 0.49));
    const rightAreaX = leftDeskW + 14;
    const rightAreaW = Math.max(220, width - rightAreaX - 14);
    const topSafe = width <= 920 || height <= 540 ? 52 : 66;
    const bottomSafe = 26;
    const availH = Math.max(200, height - topSafe - bottomSafe);

    this.loomX = rightAreaX + rightAreaW * 0.5;
    this.loomY = topSafe + availH * 0.48;

    const maxLoomDim = Math.min(rightAreaW * 0.88, availH * 0.86, 480);
    this.loomScale = Math.max(0.36, maxLoomDim / 512);
    this.loomFrame.setPosition(this.loomX, this.loomY).setScale(this.loomScale);

    // Inner hollow rectangle of loom_frame.png (512x512): ~x: 108..404, y: 122..390
    this.bedW = 292 * this.loomScale;
    this.bedH = 264 * this.loomScale;
    this.bedX = this.loomX - this.bedW * 0.5;
    this.bedY = this.loomY - this.bedH * 0.5;

    // Shuttle scale matched to loom width
    this.shuttle.setScale(this.loomScale * 0.42);
    this.updateShuttleRestingPosition();

    // Decorative spools flanking lower corners of the loom
    const spoolScale = this.loomScale * 0.28;
    this.spoolLeft
      .setPosition(this.loomX - 245 * this.loomScale, this.loomY + 210 * this.loomScale)
      .setScale(spoolScale)
      .setVisible(rightAreaW > 300);
    this.spoolRight
      .setPosition(this.loomX + 245 * this.loomScale, this.loomY + 210 * this.loomScale)
      .setScale(spoolScale)
      .setVisible(rightAreaW > 300);

    this.labelText
      .setPosition(this.loomX, this.loomY - 268 * this.loomScale)
      .setFontSize(Math.max(11, Math.round(14 * this.loomScale + 2)))
      .setVisible(height > 430);

    this.drawWarpThreads();
    this.redrawTapestry();
  }

  private updateShuttleRestingPosition(): void {
    if (!this.isSceneReady || !this.shuttle) return;
    if (this.mode === 'idle' || this.mode === 'complete_success' || this.mode === 'complete_fail') {
      this.shuttle.setPosition(
        this.bedX + this.bedW * 0.5,
        this.bedY + this.bedH + 22 * this.loomScale
      );
      this.shuttle.setRotation(0);
    }
  }

  public setOrderPreview(palette: TapestryPalette, motif: TapestryMotif): void {
    this.activePalette = palette;
    this.activeMotif = motif;
    this.mode = 'idle';
    this.weaveProgress = 0;
    this.weaveElapsed = 0;
    if (!this.isSceneReady) return;
    this.drawWarpThreads();
    this.redrawTapestry();
    this.updateShuttleRestingPosition();
  }

  public startWeave(req: WeaveRequest): void {
    this.activePalette = req.palette;
    this.activeMotif = req.motif;
    this.failStyle = req.failStyle || 'inverted';
    this.onWeaveComplete = req.onComplete;
    this.mode = req.success ? 'weaving_success' : 'weaving_fail';
    this.weaveProgress = 0;
    this.weaveElapsed = 0;
    this.weaveDuration = req.success ? 1.55 : 1.25;
    this.lastShuttlePassIndex = -1;
    this.shakeTimer = 0;
    if (!this.isSceneReady) return;
    this.drawWarpThreads();
    this.redrawTapestry();
  }

  public startRecycle(onDone?: () => void): void {
    if (this.mode !== 'complete_fail' && this.mode !== 'weaving_fail') {
      onDone?.();
      return;
    }
    this.mode = 'recycling';
    this.weaveElapsed = 0;
    this.weaveDuration = 0.65;
    this.onWeaveComplete = onDone;
    // Burst colored yarn sparks
    const cols = [
      hexToInt(this.activePalette.primary),
      hexToInt(this.activePalette.secondary),
      hexToInt(this.activePalette.accent),
    ];
    for (let i = 0; i < 28; i++) {
      this.sparks.push({
        x: this.bedX + Math.random() * this.bedW,
        y: this.bedY + Math.random() * this.bedH * Math.max(0.3, this.weaveProgress),
        vx: (Math.random() - 0.5) * 140,
        vy: -50 - Math.random() * 110,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        color: cols[i % cols.length],
        size: 3 + Math.random() * 3,
      });
    }
  }

  public stepSimulation(dtSec: number): void {
    if (!this.isSceneReady) return;
    const dt = Math.min(0.05, Math.max(0, dtSec));

    // Ambient workshop dust
    const w = this.scale.width;
    const h = this.scale.height;
    for (const d of this.dust) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y < -10) {
        d.y = h + 10;
        d.x = Math.random() * w;
      }
      if (d.x < -10) d.x = w + 10;
      if (d.x > w + 10) d.x = -10;
    }

    // Loom frame subtle vibration during weaving / jam
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const amp = 5 * this.loomScale * (this.shakeTimer / 0.35);
      this.loomFrame.setPosition(
        this.loomX + (Math.random() - 0.5) * amp * 2,
        this.loomY + (Math.random() - 0.5) * amp * 2
      );
    } else {
      this.loomFrame.setPosition(this.loomX, this.loomY);
    }

    // Mode updates
    if (this.mode === 'demo') {
      this.weaveElapsed += dt;
      const cycle = (this.weaveElapsed % 4.5) / 4.5;
      this.weaveProgress = Math.min(1, cycle * 1.25);
      const pass = this.weaveProgress * 8;
      const dir = Math.floor(pass) % 2 === 0 ? 1 : -1;
      const frac = pass - Math.floor(pass);
      const sx = dir === 1 ? this.bedX + frac * this.bedW : this.bedX + (1 - frac) * this.bedW;
      const sy = this.bedY + this.weaveProgress * this.bedH;
      this.shuttle.setPosition(sx, sy).setRotation(0);
      this.redrawTapestry();
    } else if (this.mode === 'weaving_success' || this.mode === 'weaving_fail') {
      this.weaveElapsed += dt;
      const t = Math.min(1, this.weaveElapsed / this.weaveDuration);
      this.weaveProgress = t;

      const totalPasses = this.mode === 'weaving_success' ? 8 : 6;
      const passFloat = t * totalPasses;
      const passIdx = Math.floor(passFloat);
      if (passIdx !== this.lastShuttlePassIndex && passIdx < totalPasses) {
        this.lastShuttlePassIndex = passIdx;
        this.onShuttlePass?.();
      }
      const frac = passFloat - passIdx;
      const dir = passIdx % 2 === 0 ? 1 : -1;
      const sx = dir === 1 ? this.bedX + frac * this.bedW : this.bedX + (1 - frac) * this.bedW;
      const jitter = this.mode === 'weaving_fail' && t > 0.45 ? (Math.random() - 0.5) * 14 : 0;
      const sy = this.bedY + t * this.bedH + jitter;
      this.shuttle
        .setPosition(sx, sy)
        .setRotation(this.mode === 'weaving_fail' && t > 0.5 ? (Math.random() - 0.5) * 0.45 : 0);

      // Gentle thread sparkle during weaving
      if (Math.random() < 0.35) {
        this.sparks.push({
          x: sx,
          y: sy,
          vx: (Math.random() - 0.5) * 50,
          vy: -20 - Math.random() * 45,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          color:
            this.mode === 'weaving_fail' && t > 0.5
              ? 0xff6b4a
              : hexToInt(this.activePalette.trim),
          size: 2 + Math.random() * 2.5,
        });
      }

      this.redrawTapestry();

      if (t >= 1) {
        if (this.mode === 'weaving_success') {
          this.mode = 'complete_success';
          this.spawnSuccessCelebration();
        } else {
          this.mode = 'complete_fail';
          this.shakeTimer = 0.35;
          this.spawnFailSparks();
        }
        this.updateShuttleRestingPosition();
        const cb = this.onWeaveComplete;
        this.onWeaveComplete = undefined;
        cb?.();
      }
    } else if (this.mode === 'recycling') {
      this.weaveElapsed += dt;
      const t = Math.min(1, this.weaveElapsed / this.weaveDuration);
      this.weaveProgress = Math.max(0, 1 - t);
      this.redrawTapestry();
      if (t >= 1) {
        this.mode = 'idle';
        this.weaveProgress = 0;
        this.redrawTapestry();
        const cb = this.onWeaveComplete;
        this.onWeaveComplete = undefined;
        cb?.();
      }
    }

    // Update sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const p = this.sparks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }

    this.drawFx();
  }

  update(_time: number, delta: number): void {
    this.stepSimulation(delta / 1000);
  }

  private spawnSuccessCelebration(): void {
    const colors = [
      0xf2d07b,
      0xfff1c1,
      hexToInt(this.activePalette.primary),
      hexToInt(this.activePalette.secondary),
    ];
    for (let i = 0; i < 42; i++) {
      const angle = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.25;
      const speed = 70 + Math.random() * 140;
      this.sparks.push({
        x: this.loomX + (Math.random() - 0.5) * this.bedW * 0.6,
        y: this.loomY + (Math.random() - 0.5) * this.bedH * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.45,
        color: colors[i % colors.length],
        size: 3 + Math.random() * 3.5,
      });
    }
  }

  private spawnFailSparks(): void {
    for (let i = 0; i < 26; i++) {
      this.sparks.push({
        x: this.bedX + Math.random() * this.bedW,
        y: this.bedY + this.bedH * (0.35 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 180,
        vy: -40 - Math.random() * 110,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        color: i % 2 === 0 ? 0xff6b4a : 0xffc15e,
        size: 2.5 + Math.random() * 3,
      });
    }
  }

  private drawWarpThreads(): void {
    const g = this.warpGraphics;
    g.clear();
    // Subtle dark backing inside the loom bed so threads pop
    g.fillStyle(0x1f130c, 0.72);
    g.fillRect(this.bedX - 4, this.bedY - 4, this.bedW + 8, this.bedH + 8);

    const strands = 18;
    g.lineStyle(Math.max(1, 1.5 * this.loomScale), 0xe8d9bc, 0.55);
    for (let i = 0; i <= strands; i++) {
      const x = this.bedX + (this.bedW * i) / strands;
      g.beginPath();
      g.moveTo(x, this.bedY - 6);
      g.lineTo(x, this.bedY + this.bedH + 6);
      g.strokePath();
    }
  }

  private redrawTapestry(): void {
    const g = this.tapestryGraphics;
    g.clear();
    if (this.weaveProgress <= 0.01) return;

    const isFail =
      this.mode === 'weaving_fail' ||
      this.mode === 'complete_fail' ||
      (this.mode === 'recycling' && this.failStyle !== undefined);
    const actuallyFlawed =
      this.mode === 'weaving_fail' || this.mode === 'complete_fail' || this.mode === 'recycling';

    const rows = 26;
    const cols = 18;
    const activeRows = Math.max(1, Math.floor(rows * this.weaveProgress));
    const cellH = this.bedH / rows;
    const baseCellW = this.bedW / cols;

    const cPrimary = hexToInt(this.activePalette.primary);
    const cSecondary = hexToInt(this.activePalette.secondary);
    const cAccent = hexToInt(this.activePalette.accent);
    const cTrim = hexToInt(this.activePalette.trim);

    for (let r = 0; r < activeRows; r++) {
      const y = this.bedY + r * cellH;
      let rowOffsetX = 0;
      let rowWidthScale = 1;

      if (actuallyFlawed && isFail) {
        if (this.failStyle === 'inverted') {
          // Visibly lopsided / skewed trapezoid weave
          const skew = (r / rows) * 0.42;
          rowWidthScale = 1 - skew * 0.65;
          rowOffsetX = Math.sin(r * 0.65) * 14 * this.loomScale + skew * 32 * this.loomScale;
        } else if (this.failStyle === 'tangled') {
          rowWidthScale = 0.72 + Math.sin(r * 1.4) * 0.25;
          rowOffsetX = Math.cos(r * 1.9) * 20 * this.loomScale;
        } else {
          // Short / uneven width
          rowWidthScale = r > rows * 0.55 ? 0.55 : 0.85;
          rowOffsetX = (r % 2 === 0 ? -1 : 1) * 7 * this.loomScale;
        }
      }

      const rowW = this.bedW * rowWidthScale;
      const startX = this.bedX + (this.bedW - rowW) * 0.5 + rowOffsetX;
      const cellW = rowW / cols;

      for (let c = 0; c < cols; c++) {
        const x = startX + c * cellW;
        let color = this.sampleMotifColor(
          r,
          c,
          rows,
          cols,
          cPrimary,
          cSecondary,
          cAccent,
          cTrim
        );
        if (actuallyFlawed && (r + c * 3) % 7 === 0) {
          color = 0x3b2419; // snagged gap
        }
        g.fillStyle(color, 0.96);
        g.fillRect(x, y, cellW + 0.6, cellH + 0.6);

        // Subtle woven over-under stitch highlight
        if ((r + c) % 2 === 0) {
          g.fillStyle(0xffffff, 0.08);
          g.fillRect(x + 1, y + 1, Math.max(1, cellW - 2), Math.max(1, cellH * 0.45));
        } else {
          g.fillStyle(0x000000, 0.1);
          g.fillRect(x, y + cellH * 0.55, cellW, Math.max(1, cellH * 0.45));
        }
      }

      // Draw tangled loose loops on failure
      if (actuallyFlawed && r % 3 === 0) {
        g.lineStyle(Math.max(1.2, 2 * this.loomScale), cSecondary, 0.85);
        g.beginPath();
        g.moveTo(startX, y + cellH * 0.5);
        g.lineTo(startX - 10 * this.loomScale, y + cellH * 1.4);
        g.moveTo(startX + rowW, y + cellH * 0.5);
        g.lineTo(startX + rowW + 12 * this.loomScale, y - cellH * 0.6);
        g.strokePath();
      }
    }

    // Crisp gold border on completed success tapestry
    if (this.mode === 'complete_success') {
      g.lineStyle(Math.max(2, 3 * this.loomScale), cTrim, 0.95);
      g.strokeRect(this.bedX + 1, this.bedY + 1, this.bedW - 2, this.bedH - 2);
    }

    // Suppress unused variable warning for baseCellW
    void baseCellW;
  }

  private sampleMotifColor(
    r: number,
    c: number,
    rows: number,
    cols: number,
    primary: number,
    secondary: number,
    accent: number,
    trim: number
  ): number {
    // Border trim
    if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return trim;
    if (r === 1 || r === rows - 2 || c === 1 || c === cols - 2) return accent;

    const cr = (rows - 1) * 0.5;
    const cc = (cols - 1) * 0.5;
    const dr = Math.abs(r - cr);
    const dc = Math.abs(c - cc);

    switch (this.activeMotif) {
      case 'diamond': {
        const d = dr / (rows * 0.36) + dc / (cols * 0.36);
        if (d < 0.42) return trim;
        if (d < 0.78) return secondary;
        if (d < 1.05) return accent;
        return primary;
      }
      case 'chevron': {
        const band = Math.floor((r + dc) / 2.2) % 3;
        return band === 0 ? secondary : band === 1 ? primary : accent;
      }
      case 'medallion': {
        const dist = Math.hypot(dr / 1.15, dc);
        if (dist < 2.2) return trim;
        if (dist < 4.4) return secondary;
        if (dist < 6.2) return accent;
        return primary;
      }
      case 'lattice': {
        if ((r + c) % 4 === 0 || (r - c + 24) % 4 === 0) return secondary;
        if ((r + c) % 2 === 0) return primary;
        return accent;
      }
      case 'stripes': {
        const b = r % 5;
        if (b === 0) return trim;
        if (b === 2) return secondary;
        if (b === 3) return accent;
        return primary;
      }
      case 'star': {
        const cross = dr < 1.5 || dc < 1.5 || Math.abs(dr - dc) < 1.3;
        const dist = Math.hypot(dr, dc);
        if (dist < 2.1) return trim;
        if (cross && dist < 7.2) return secondary;
        if (dist < 8.4) return accent;
        return primary;
      }
    }
  }

  private drawFx(): void {
    const g = this.fxGraphics;
    g.clear();

    // Ambient dust motes
    for (const d of this.dust) {
      g.fillStyle(0xf7e4ba, d.alpha);
      g.fillCircle(d.x, d.y, d.radius);
    }

    // Active weave/celebration/recycle sparks
    for (const p of this.sparks) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      g.fillStyle(p.color, alpha);
      g.fillCircle(p.x, p.y, p.size * (0.4 + 0.6 * alpha));
    }
  }
}
