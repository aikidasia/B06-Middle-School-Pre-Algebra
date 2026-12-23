import Phaser from 'phaser';
import { ReactorState } from './types';
import { evalPower, toSuperscript } from './challenges';

interface SteamPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  life: number;
  maxLife: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: number;
  life: number;
  maxLife: number;
}

interface FloatingCallout {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface GridArc {
  points: Array<{ x: number; y: number }>;
  color: number;
  life: number;
  maxLife: number;
}

const PRIME_COLORS: Record<number, number> = {
  2: 0x22e6ff,
  3: 0x38f2b4,
  5: 0xffc83d,
  7: 0xc084fc,
};

export class ReactorScene extends Phaser.Scene {
  private bg!: Phaser.GameObjects.Image;
  private coreSprite!: Phaser.GameObjects.Image;
  private leftLens!: Phaser.GameObjects.Image;
  private rightLens!: Phaser.GameObjects.Image;

  private warnGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private treeGfx!: Phaser.GameObjects.Graphics;
  private treeLabels: Phaser.GameObjects.Text[] = [];
  private callouts: FloatingCallout[] = [];

  private steamPuffs: SteamPuff[] = [];
  private sparks: Spark[] = [];
  private arcs: GridArc[] = [];

  private stateGetter: (() => ReactorState) | null = null;
  private onReadyCallback: (() => void) | null = null;

  private elapsed = 0;
  private turbineAngle = 0;
  private turbineSpeed = 0.85;
  private pulseRingRadius = 0;
  private pulseRingAlpha = 0;
  private lensFlash = 0;
  private lastTreeSignature = '';
  private steamEmitAcc = 0;
  private arcEmitAcc = 0;

  constructor() {
    super({ key: 'ReactorScene' });
  }

  public bindExternal(
    getState: () => ReactorState,
    onReady: () => void
  ): void {
    this.stateGetter = getState;
    this.onReadyCallback = onReady;
  }

  preload(): void {
    this.load.image('reactor_chamber', 'assets/backgrounds/reactor_chamber.png');
    this.load.image('reactor_core', 'assets/sprites/reactor_core.png');
    this.load.image('crystal_lens', 'assets/sprites/crystal_lens.png');
  }

  create(): void {
    this.elapsed = 0;
    this.turbineAngle = 0;
    this.turbineSpeed = 0.85;
    this.pulseRingRadius = 0;
    this.pulseRingAlpha = 0;
    this.lensFlash = 0;
    this.lastTreeSignature = '';
    this.steamPuffs = [];
    this.sparks = [];
    this.arcs = [];
    this.treeLabels = [];
    this.callouts = [];

    this.bg = this.add.image(0, 0, 'reactor_chamber').setOrigin(0.5, 0.5).setDepth(0);

    // Core sprite (originY tuned to geometric center of octagonal core body)
    this.coreSprite = this.add
      .image(0, 0, 'reactor_core')
      .setOrigin(0.5, 0.679)
      .setDepth(2)
      .setAlpha(0.52);

    this.leftLens = this.add
      .image(0, 0, 'crystal_lens')
      .setOrigin(0.5, 0.5)
      .setDepth(3);
    this.rightLens = this.add
      .image(0, 0, 'crystal_lens')
      .setOrigin(0.5, 0.5)
      .setDepth(3);

    this.warnGfx = this.add.graphics().setDepth(4);
    this.treeGfx = this.add.graphics().setDepth(5);
    this.fxGfx = this.add.graphics().setDepth(8);

    this.layout(this.scale.width, this.scale.height);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
      this.lastTreeSignature = '';
    };
    this.scale.on('resize', onResize);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.clearTreeLabels();
      for (const c of this.callouts) c.text.destroy();
      this.callouts = [];
    });

    this.onReadyCallback?.();
  }

  private getBayBounds(): {
    cx: number;
    cy: number;
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
  } {
    const w = this.scale.width;
    const h = this.scale.height;
    const compact = h < 500;
    const top = compact ? 124 : Math.max(156, h * 0.23);
    const bottom = h - (compact ? 90 : Math.max(118, h * 0.18));
    const left = Math.max(70, w * 0.14);
    const right = w - Math.max(70, w * 0.14);
    return {
      cx: w * 0.5,
      cy: (top + bottom) * 0.5,
      left,
      right,
      top,
      bottom,
      width: Math.max(200, right - left),
      height: Math.max(110, bottom - top),
    };
  }

  private layout(w: number, h: number): void {
    if (!this.bg) return;

    // Cover background cleanly
    const tex = this.textures.get('reactor_chamber').getSourceImage() as HTMLImageElement;
    const bw = tex?.width || 2048;
    const bh = tex?.height || 1024;
    const scale = Math.max(w / bw, h / bh);
    this.bg.setPosition(w * 0.5, h * 0.5).setScale(scale);

    const bay = this.getBayBounds();
    const coreScale = Phaser.Math.Clamp(Math.min(bay.width, bay.height) / 420, 0.24, 0.68);
    this.coreSprite.setPosition(bay.cx, bay.cy).setScale(coreScale);

    const lensScale = Phaser.Math.Clamp(Math.min(w, h) / 1450, 0.22, 0.44);
    const lensInset = Math.max(44, w * 0.085);
    this.leftLens.setPosition(lensInset, bay.cy).setScale(lensScale);
    this.rightLens.setPosition(w - lensInset, bay.cy).setScale(lensScale);
  }

  public triggerDialPulse(): void {
    this.lensFlash = 1.0;
    this.lastTreeSignature = '';
  }

  public triggerResonance(scoreGain: number, coolAmount: number, overdrive: number): void {
    const bay = this.getBayBounds();
    this.pulseRingRadius = 28;
    this.pulseRingAlpha = 1.0;
    this.turbineSpeed = Math.min(4.2, 1.4 + overdrive * 0.65);
    this.lensFlash = 1.2;

    for (let i = 0; i < 26; i++) {
      const a = (Math.PI * 2 * i) / 26 + (Math.random() - 0.5) * 0.2;
      const spd = 90 + Math.random() * 190;
      this.sparks.push({
        x: bay.cx,
        y: bay.cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color: i % 3 === 0 ? 0x2ef2a4 : 0x22e6ff,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.35,
      });
    }

    this.spawnCallout(
      bay.cx,
      bay.cy - 24,
      `+${scoreGain}${overdrive > 1 ? ` (×${overdrive} OVERDRIVE!)` : ''}`,
      '#7fffe0',
      22
    );
    this.spawnCallout(
      bay.cx,
      bay.cy + 8,
      `COOLING -${coolAmount}%`,
      '#7ef2ff',
      15
    );
  }

  public triggerTurbineStall(): void {
    const bay = this.getBayBounds();
    this.turbineSpeed = 0.02;
    this.cameras.main.shake(260, 0.008);
    this.spawnGridArc(0xff4757);
    this.spawnGridArc(0xffaa1d);

    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 160;
      this.sparks.push({
        x: bay.cx,
        y: bay.cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 30,
        color: i % 2 === 0 ? 0xffaa1d : 0xff4757,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
      });
    }

    this.spawnCallout(bay.cx, bay.cy - 18, 'TURBINE STALL!', '#ff6b7a', 22);
  }

  public triggerMismatch(): void {
    const bay = this.getBayBounds();
    this.cameras.main.shake(150, 0.004);
    this.spawnGridArc(0xffaa1d);
    this.spawnCallout(bay.cx, bay.cy - 18, 'HEAT SPIKE!', '#ffbe4d', 18);
  }

  public triggerMagneticDrift(label: string): void {
    const bay = this.getBayBounds();
    this.spawnGridArc(0xffaa1d);
    this.spawnGridArc(0x22e6ff);
    this.spawnCallout(bay.cx, bay.top + 26, `MAGNETIC DRIFT: ${label}`, '#ffcb57', 16);
  }

  private spawnCallout(
    x: number,
    y: number,
    msg: string,
    color: string,
    fontSize: number
  ): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: 'bold',
        color,
        stroke: '#050c18',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(12);

    this.callouts.push({
      text: txt,
      vy: -36,
      life: 0,
      maxLife: 1.25,
    });
  }

  private spawnGridArc(color: number): void {
    const bay = this.getBayBounds();
    const horizontal = Math.random() > 0.35;
    const pts: Array<{ x: number; y: number }> = [];
    const steps = 8;
    if (horizontal) {
      const yBase = bay.top + Math.random() * bay.height;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        pts.push({
          x: Phaser.Math.Linear(bay.left - 24, bay.right + 24, t),
          y: yBase + (i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 44),
        });
      }
    } else {
      const xBase = bay.left + Math.random() * bay.width;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        pts.push({
          x: xBase + (i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 44),
          y: Phaser.Math.Linear(bay.top, bay.bottom, t),
        });
      }
    }
    this.arcs.push({ points: pts, color, life: 0, maxLife: 0.24 });
  }

  private clearTreeLabels(): void {
    for (const lbl of this.treeLabels) lbl.destroy();
    this.treeLabels = [];
  }

  private addTreeLabel(
    x: number,
    y: number,
    str: string,
    size: number,
    color: string,
    bgColor?: string
  ): void {
    const txt = this.add
      .text(x, y, str, {
        fontFamily: '"Space Mono", monospace',
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        backgroundColor: bgColor,
        padding: bgColor ? { x: 6, y: 2 } : undefined,
        stroke: '#040a14',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(7);
    this.treeLabels.push(txt);
  }

  public stepVisuals(dt: number): void {
    const state = this.stateGetter?.();
    if (!state) return;

    this.elapsed += dt;
    const w = this.scale.width;
    const h = this.scale.height;
    const bay = this.getBayBounds();

    // Turbine rotation & stall recovery
    const targetSpeed =
      state.screen === 'gameover'
        ? 0.04
        : state.stallTimer > 0
        ? 0.03
        : 0.75 + state.overdrive * 0.35;
    this.turbineSpeed = Phaser.Math.Linear(this.turbineSpeed, targetSpeed, Math.min(1, dt * 3.5));
    this.turbineAngle += this.turbineSpeed * dt;
    this.coreSprite.setRotation(this.turbineAngle * 0.45);

    // Core tint when stalled or overheating
    if (state.stallTimer > 0 || state.heat > 85) {
      const flash = Math.sin(this.elapsed * 24) > 0;
      this.coreSprite.setTint(flash ? 0xff5a5a : 0xffaa1d);
    } else if (state.resonanceTimer > 0) {
      this.coreSprite.setTint(0x80ffe8);
    } else {
      this.coreSprite.clearTint();
    }

    // Lens rotation & pulse
    this.lensFlash = Math.max(0, this.lensFlash - dt * 2.4);
    const lensBaseScale = Phaser.Math.Clamp(Math.min(w, h) / 1450, 0.22, 0.44);
    const lPulse = 1 + this.lensFlash * 0.14 + Math.sin(this.elapsed * 3.0) * 0.02;
    this.leftLens.setScale(lensBaseScale * lPulse).setRotation(this.elapsed * 0.25);
    this.rightLens.setScale(lensBaseScale * lPulse).setRotation(-this.elapsed * 0.25);

    // 1. Flashing Amber Warning Side Panels & Lens Beams
    this.drawWarningPanelsAndBeams(state, w, h, bay);

    // 2. Branching Multiplication Tree or Prime Stream (rebuild labels only when state changes)
    const sig = this.computeTreeSignature(state, w, h);
    if (sig !== this.lastTreeSignature) {
      this.lastTreeSignature = sig;
      this.drawMathVisualization(state, bay);
    }

    // 3. Steam Leaks & Grid Spikes at elevated heat
    if (state.screen === 'playing' && state.heat > 50) {
      const rate = Phaser.Math.Linear(1.8, 7.5, (state.heat - 50) / 50);
      this.steamEmitAcc += dt * rate;
      while (this.steamEmitAcc >= 1) {
        this.steamEmitAcc -= 1;
        const ventX =
          Math.random() < 0.33
            ? w * 0.2
            : Math.random() < 0.5
            ? w * 0.5
            : w * 0.8;
        this.steamPuffs.push({
          x: ventX + (Math.random() - 0.5) * 60,
          y: h - 18,
          vx: (Math.random() - 0.5) * 26,
          vy: -(65 + Math.random() * 65),
          r: 10 + Math.random() * 14,
          alpha: 0.42,
          life: 0,
          maxLife: 1.0 + Math.random() * 0.6,
        });
      }
    }

    if (state.screen === 'playing' && state.heat > 70) {
      const arcRate = Phaser.Math.Linear(0.7, 3.2, (state.heat - 70) / 30);
      this.arcEmitAcc += dt * arcRate;
      if (this.arcEmitAcc >= 1) {
        this.arcEmitAcc = 0;
        this.spawnGridArc(state.heat > 84 ? 0xff4757 : 0xffaa1d);
      }
    }

    // 4. Update & draw FX particles, resonance ring, arcs, callouts
    this.updateAndDrawFx(dt, bay);
  }

  private computeTreeSignature(state: ReactorState, w: number, h: number): string {
    if (state.challenge.mode === 'exponent') {
      return `exp|${w}x${h}|${state.base}^${state.exp}|t=${state.challenge.target}|s=${state.screen}`;
    }
    const slots = state.primeSlots.map((s) => `${s.base}^${s.exp}`).join(',');
    return `prm|${w}x${h}|${state.challenge.factors.join('*')}|${slots}|s=${state.screen}`;
  }

  private drawWarningPanelsAndBeams(
    state: ReactorState,
    w: number,
    h: number,
    bay: ReturnType<ReactorScene['getBayBounds']>
  ): void {
    this.warnGfx.clear();

    // Subtle dark containment backdrop plate for crystal clarity of the math tree
    this.warnGfx.fillStyle(0x050c18, 0.52);
    this.warnGfx.fillRoundedRect(
      bay.left - 10,
      bay.top - 8,
      bay.width + 20,
      bay.height + 16,
      14
    );
    this.warnGfx.lineStyle(1.5, 0x22e6ff, 0.25 + this.lensFlash * 0.35);
    this.warnGfx.strokeRoundedRect(
      bay.left - 10,
      bay.top - 8,
      bay.width + 20,
      bay.height + 16,
      14
    );

    // Focusing lens beams into containment bay
    const beamAlpha = 0.16 + this.lensFlash * 0.38;
    const beamColor = state.stallTimer > 0 ? 0xff5a5a : 0x22e6ff;
    this.warnGfx.lineStyle(3 + this.lensFlash * 4, beamColor, beamAlpha);
    this.warnGfx.beginPath();
    this.warnGfx.moveTo(this.leftLens.x + 18, this.leftLens.y);
    this.warnGfx.lineTo(bay.left, bay.cy);
    this.warnGfx.moveTo(this.rightLens.x - 18, this.rightLens.y);
    this.warnGfx.lineTo(bay.right, bay.cy);
    this.warnGfx.strokePath();

    // Flashing Amber Warning Side Panels (pulse faster as heat climbs)
    const heatNorm = Phaser.Math.Clamp(state.heat / 100, 0, 1);
    const pulseFreq = 1.4 + heatNorm * 6.8;
    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * Math.PI * 2 * pulseFreq);
    const panelAlpha =
      state.heat < 35
        ? 0.08 + pulse * 0.05
        : Phaser.Math.Linear(0.18, 0.85, (state.heat - 35) / 65) * (0.45 + 0.55 * pulse);
    const panelColor = state.heat > 82 ? 0xff4757 : 0xffaa1d;

    const stripW = Math.max(12, Math.min(24, w * 0.02));
    const stripTop = bay.top;
    const stripH = bay.height;
    const segCount = 6;
    const segGap = 8;
    const segH = (stripH - segGap * (segCount - 1)) / segCount;

    for (let side = 0; side < 2; side++) {
      const sx = side === 0 ? 10 : w - 10 - stripW;
      // Outer glow bar
      this.warnGfx.fillStyle(panelColor, panelAlpha * 0.25);
      this.warnGfx.fillRoundedRect(sx - 4, stripTop - 4, stripW + 8, stripH + 8, 6);

      for (let i = 0; i < segCount; i++) {
        const sy = stripTop + i * (segH + segGap);
        const lit = (segCount - i) / segCount <= heatNorm + 0.16;
        this.warnGfx.fillStyle(panelColor, lit ? panelAlpha : 0.08);
        this.warnGfx.fillRoundedRect(sx, sy, stripW, segH, 3);
      }
    }
  }

  private drawMathVisualization(
    state: ReactorState,
    bay: ReturnType<ReactorScene['getBayBounds']>
  ): void {
    this.treeGfx.clear();
    this.clearTreeLabels();

    if (state.challenge.mode === 'exponent') {
      this.drawBranchingTree(state.base, state.exp, bay);
    } else {
      this.drawPrimeStream(state, bay);
    }
  }

  private drawBranchingTree(
    base: number,
    exp: number,
    bay: ReturnType<ReactorScene['getBayBounds']>
  ): void {
    const compact = bay.height < 185;
    const total = evalPower(base, exp);

    // Special case: exp === 0 -> Unity pulse
    if (exp === 0) {
      this.treeGfx.fillStyle(0x22e6ff, 0.22);
      this.treeGfx.fillCircle(bay.cx, bay.cy, compact ? 28 : 38);
      this.treeGfx.lineStyle(3, 0x7ef7ff, 0.95);
      this.treeGfx.strokeCircle(bay.cx, bay.cy, compact ? 28 : 38);
      this.addTreeLabel(
        bay.cx,
        bay.cy,
        `${base}⁰ = 1`,
        compact ? 16 : 22,
        '#ffffff'
      );
      this.addTreeLabel(
        bay.cx,
        bay.cy + (compact ? 42 : 56),
        'ZERO POWER = UNITY (1)',
        compact ? 11 : 13,
        '#9df7ff'
      );
      return;
    }

    // Build stage columns left-to-right: Stage 1 (base^1) ... Stage exp (base^exp)
    const stages = exp;
    const padX = Math.min(72, bay.width * 0.11);
    const usableW = bay.width - padX * 2;
    const usableH = bay.height - (compact ? 48 : 66);
    const topY = bay.top + (compact ? 18 : 24);
    const fullExactTree = total <= 16 && base >= 2 && exp >= 2;

    const stageXs: number[] = [];
    for (let s = 0; s < stages; s++) {
      const t = stages === 1 ? 0.5 : s / (stages - 1);
      stageXs.push(bay.left + padX + t * usableW);
    }

    // Compute node positions per stage
    const stageNodes: Array<Array<{ x: number; y: number }>> = [];
    for (let s = 0; s < stages; s++) {
      const stageVal = evalPower(base, s + 1);
      const count = fullExactTree
        ? stageVal
        : Math.min(stageVal, s === 0 ? Math.min(base, 4) : Math.min(10, 2 + s * 2));
      const nodes: Array<{ x: number; y: number }> = [];
      for (let i = 0; i < count; i++) {
        const y =
          count === 1
            ? topY + usableH * 0.5
            : topY + ((i + 0.5) / count) * usableH;
        nodes.push({ x: stageXs[s], y });
      }
      stageNodes.push(nodes);
    }

    // Draw glowing cyan branches connecting consecutive stages
    for (let s = 0; s < stages - 1; s++) {
      const parents = stageNodes[s];
      const children = stageNodes[s + 1];

      for (let ci = 0; ci < children.length; ci++) {
        const pi = fullExactTree
          ? Math.floor(ci / base)
          : Math.floor((ci / children.length) * parents.length);
        const p = parents[Math.min(pi, parents.length - 1)];
        const c = children[ci];

        // Outer glow line
        this.treeGfx.lineStyle(5, 0x22e6ff, 0.18);
        this.treeGfx.beginPath();
        this.treeGfx.moveTo(p.x, p.y);
        this.treeGfx.lineTo(c.x, c.y);
        this.treeGfx.strokePath();

        // Crisp cyan core line
        this.treeGfx.lineStyle(1.8, 0x8ef8ff, 0.78);
        this.treeGfx.beginPath();
        this.treeGfx.moveTo(p.x, p.y);
        this.treeGfx.lineTo(c.x, c.y);
        this.treeGfx.strokePath();
      }

      // Stage multiplier badge between columns
      const midX = (stageXs[s] + stageXs[s + 1]) * 0.5;
      this.addTreeLabel(
        midX,
        bay.top + (compact ? 10 : 14),
        `×${base}`,
        compact ? 11 : 13,
        '#9df7ff',
        'rgba(8, 28, 52, 0.85)'
      );
    }

    // Draw glowing crystal nodes
    for (let s = 0; s < stages; s++) {
      const nodes = stageNodes[s];
      const isLast = s === stages - 1;
      const r = fullExactTree
        ? Phaser.Math.Clamp(usableH / (nodes.length * 2.5), compact ? 4.5 : 6, compact ? 11 : 15)
        : compact
        ? 7
        : 9;

      for (const n of nodes) {
        this.treeGfx.fillStyle(0x22e6ff, isLast ? 0.34 : 0.22);
        this.treeGfx.fillCircle(n.x, n.y, r * 1.65);

        // Diamond crystal shape
        this.treeGfx.fillStyle(isLast ? 0xaafbff : 0x22e6ff, 0.95);
        this.treeGfx.beginPath();
        this.treeGfx.moveTo(n.x, n.y - r);
        this.treeGfx.lineTo(n.x + r * 0.82, n.y);
        this.treeGfx.lineTo(n.x, n.y + r);
        this.treeGfx.lineTo(n.x - r * 0.82, n.y);
        this.treeGfx.closePath();
        this.treeGfx.fillPath();
      }

      // Stage cumulative readout at bottom of column
      const stageVal = evalPower(base, s + 1);
      const labelY = bay.bottom - (compact ? 12 : 16);
      this.addTreeLabel(
        stageXs[s],
        labelY,
        `${base}${toSuperscript(s + 1)}=${stageVal}`,
        compact ? 11 : 14,
        isLast ? '#ffffff' : '#9df7ff',
        isLast ? 'rgba(14, 72, 98, 0.92)' : 'rgba(8, 20, 38, 0.85)'
      );
    }
  }

  private drawPrimeStream(
    state: ReactorState,
    bay: ReturnType<ReactorScene['getBayBounds']>
  ): void {
    if (state.challenge.mode !== 'prime') return;
    const factors = state.challenge.factors;
    const compact = bay.height < 185;

    // Count dialed exponents per prime for live visual highlight
    const dialedMap = new Map<number, number>();
    for (const sl of state.primeSlots) {
      dialedMap.set(sl.base, (dialedMap.get(sl.base) ?? 0) + sl.exp);
    }
    const targetMap = new Map<number, number>();
    for (const t of state.challenge.terms) {
      targetMap.set(t.base, t.exp);
    }

    const n = factors.length;
    const padX = Math.min(64, bay.width * 0.09);
    const spanW = bay.width - padX * 2;
    const nodeR = Phaser.Math.Clamp(spanW / (n * 2.8), compact ? 15 : 20, compact ? 22 : 30);
    const cy = bay.cy - (compact ? 6 : 10);

    // Energy conduit line connecting all prime nodes
    const firstX = n === 1 ? bay.cx : bay.left + padX;
    const lastX = n === 1 ? bay.cx : bay.right - padX;
    this.treeGfx.lineStyle(6, 0x22e6ff, 0.18);
    this.treeGfx.beginPath();
    this.treeGfx.moveTo(firstX, cy);
    this.treeGfx.lineTo(lastX, cy);
    this.treeGfx.strokePath();
    this.treeGfx.lineStyle(2, 0x8ef8ff, 0.72);
    this.treeGfx.beginPath();
    this.treeGfx.moveTo(firstX, cy);
    this.treeGfx.lineTo(lastX, cy);
    this.treeGfx.strokePath();

    for (let i = 0; i < n; i++) {
      const f = factors[i];
      const t = n === 1 ? 0.5 : i / (n - 1);
      const x = firstX + t * (lastX - firstX);
      const col = PRIME_COLORS[f] ?? 0x22e6ff;
      const matched = dialedMap.get(f) === targetMap.get(f);

      // Glow aura
      this.treeGfx.fillStyle(col, matched ? 0.36 : 0.18);
      this.treeGfx.fillCircle(x, cy, nodeR * 1.38);

      // Crystal orb
      this.treeGfx.fillStyle(0x0b1a30, 0.92);
      this.treeGfx.fillCircle(x, cy, nodeR);
      this.treeGfx.lineStyle(matched ? 3.5 : 2.2, col, 0.95);
      this.treeGfx.strokeCircle(x, cy, nodeR);

      this.addTreeLabel(x, cy, String(f), compact ? 16 : 22, '#ffffff');

      if (i < n - 1) {
        const nextX = firstX + ((i + 1) / (n - 1)) * (lastX - firstX);
        this.addTreeLabel((x + nextX) * 0.5, cy, '×', compact ? 12 : 16, '#8cb2cf');
      }
    }

    // Bottom compressed preview bar inside bay
    const previewExpr = state.primeSlots
      .map((s) => `${s.base}${toSuperscript(s.exp)}`)
      .join(' × ');
    let dialedProd = 1;
    for (const s of state.primeSlots) dialedProd *= evalPower(s.base, s.exp);
    this.addTreeLabel(
      bay.cx,
      bay.bottom - (compact ? 14 : 20),
      `COMPRESSED: ${previewExpr} = ${dialedProd}  (STREAM = ${state.challenge.product})`,
      compact ? 11 : 14,
      dialedProd === state.challenge.product ? '#7fffe0' : '#9df7ff',
      'rgba(8, 22, 42, 0.9)'
    );
  }

  private updateAndDrawFx(
    dt: number,
    bay: ReturnType<ReactorScene['getBayBounds']>
  ): void {
    this.fxGfx.clear();

    // Crystal Resonance Shockwave Ring
    if (this.pulseRingAlpha > 0) {
      this.pulseRingRadius += dt * 420;
      this.pulseRingAlpha = Math.max(0, this.pulseRingAlpha - dt * 1.4);
      this.fxGfx.lineStyle(4, 0x5effe2, this.pulseRingAlpha);
      this.fxGfx.strokeCircle(bay.cx, bay.cy, this.pulseRingRadius);
      this.fxGfx.lineStyle(2, 0x22e6ff, this.pulseRingAlpha * 0.6);
      this.fxGfx.strokeCircle(bay.cx, bay.cy, this.pulseRingRadius * 0.78);
    }

    // Steam Puffs
    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const p = this.steamPuffs[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.steamPuffs.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 18;
      const a = p.alpha * (1 - p.life / p.maxLife);
      this.fxGfx.fillStyle(0xd8f0ff, a);
      this.fxGfx.fillCircle(p.x, p.y, p.r);
    }

    // Sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life += dt;
      if (sp.life >= sp.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
      const a = 1 - sp.life / sp.maxLife;
      this.fxGfx.fillStyle(sp.color, a);
      this.fxGfx.fillCircle(sp.x, sp.y, 3.2);
    }

    // Electric Grid Spikes
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      const arc = this.arcs[i];
      arc.life += dt;
      if (arc.life >= arc.maxLife) {
        this.arcs.splice(i, 1);
        continue;
      }
      const a = 1 - arc.life / arc.maxLife;
      this.fxGfx.lineStyle(2.5, arc.color, a);
      this.fxGfx.beginPath();
      arc.points.forEach((pt, idx) => {
        if (idx === 0) this.fxGfx.moveTo(pt.x, pt.y);
        else this.fxGfx.lineTo(pt.x, pt.y);
      });
      this.fxGfx.strokePath();
    }

    // Floating Callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      if (c.life >= c.maxLife) {
        c.text.destroy();
        this.callouts.splice(i, 1);
        continue;
      }
      c.text.y += c.vy * dt;
      c.text.setAlpha(1 - Math.pow(c.life / c.maxLife, 1.8));
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepVisuals(dt);
  }
}
