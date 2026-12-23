export type ScopeMode = 'idle' | 'stepping' | 'cycle' | 'terminated' | 'scrambled' | 'overload';

export class OscilloscopeRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private width = 600;
  private height = 96;
  private phase = 0;
  private mode: ScopeMode = 'idle';
  private pulseEnergy = 0;
  private scrambleTimer = 0;
  private tuneClarity = 0; // 0 = heavy static, 1 = pure carrier (used in overload)
  private harmonicPeriod = 1;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for oscilloscope');
    }
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(200, Math.round(rect.width || 600));
    const h = Math.max(56, Math.round(rect.height || 88));
    this.width = w;
    this.height = h;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setMode(mode: ScopeMode, harmonicPeriod = 1): void {
    this.mode = mode;
    this.harmonicPeriod = Math.max(1, harmonicPeriod);
  }

  triggerStepPulse(): void {
    this.pulseEnergy = 1.0;
  }

  triggerScramble(): void {
    this.scrambleTimer = 0.75;
    this.pulseEnergy = 1.0;
  }

  setTuneClarity(clarity01: number): void {
    this.tuneClarity = Math.max(0, Math.min(1, clarity01));
  }

  update(dt: number): void {
    this.phase += dt * (this.mode === 'cycle' ? 4.4 : 2.8);
    if (this.pulseEnergy > 0) {
      this.pulseEnergy = Math.max(0, this.pulseEnergy - dt * 2.6);
    }
    if (this.scrambleTimer > 0) {
      this.scrambleTimer = Math.max(0, this.scrambleTimer - dt);
    }
    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const midY = h * 0.5;

    // Deep CRT phosphor backing
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, '#07130d');
    bgGrad.addColorStop(0.5, '#0b1e14');
    bgGrad.addColorStop(1, '#06110b');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Graticule grid
    ctx.save();
    ctx.strokeStyle = 'rgba(78, 224, 138, 0.12)';
    ctx.lineWidth = 1;
    const cols = 12;
    const rows = 4;
    for (let i = 1; i < cols; i++) {
      const x = Math.round((w / cols) * i) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j++) {
      const y = Math.round((h / rows) * j) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // Center axis hairline
    ctx.strokeStyle = 'rgba(110, 255, 168, 0.22)';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();
    ctx.restore();

    const isStatic = this.scrambleTimer > 0 || this.mode === 'scrambled';
    const isOverload = this.mode === 'overload';
    const noiseFactor = isOverload
      ? 1 - this.tuneClarity * 0.92
      : isStatic
        ? 0.95
        : this.mode === 'terminated'
          ? 0.02
          : 0.08;

    const strokeColor = isStatic
      ? '#ff6b4a'
      : isOverload
        ? this.tuneClarity > 0.85
          ? '#6bffa8'
          : '#ffb347'
        : this.mode === 'cycle'
          ? '#7dffb2'
          : '#49f28e';

    const glowColor = isStatic
      ? 'rgba(255, 92, 64, 0.7)'
      : isOverload && this.tuneClarity <= 0.85
        ? 'rgba(255, 179, 71, 0.65)'
        : 'rgba(73, 242, 142, 0.65)';

    const baseAmp =
      this.mode === 'terminated'
        ? h * 0.06
        : this.mode === 'cycle'
          ? h * 0.3
          : h * (0.18 + this.pulseEnergy * 0.16);

    const freq =
      this.mode === 'cycle'
        ? 0.032 + Math.min(this.harmonicPeriod, 6) * 0.006
        : 0.026;

    // Draw outer phosphor glow + crisp inner beam
    const drawTrace = (lineWidth: number, alpha: number) => {
      ctx.save();
      ctx.beginPath();
      const stepPx = 3;
      for (let x = 0; x <= w; x += stepPx) {
        const t = x * freq + this.phase;
        let yOffset = Math.sin(t) * baseAmp;

        if (this.mode === 'cycle') {
          yOffset += Math.sin(t * 2.0 + 0.6) * (baseAmp * 0.35);
        } else if (this.mode === 'terminated') {
          const decay = Math.exp(-x / (w * 0.45));
          yOffset = Math.sin(t * 1.4) * (h * 0.24 * decay);
        } else if (this.pulseEnergy > 0.05) {
          const envelope = Math.exp(-Math.pow((x - w * 0.5) / (w * 0.22), 2));
          yOffset += Math.sin(t * 3.5) * (h * 0.22 * this.pulseEnergy * envelope);
        }

        if (noiseFactor > 0.05) {
          // Deterministic-ish hash jitter using phase so it looks like live RF static
          const jitter =
            Math.sin(x * 12.9898 + this.phase * 37.3) *
            Math.cos(x * 4.1414 - this.phase * 19.7);
          yOffset =
            yOffset * (1 - noiseFactor * 0.6) + jitter * (h * 0.38 * noiseFactor);
        }

        const y = Math.max(5, Math.min(h - 5, midY + yOffset));
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeColor;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (lineWidth > 2.5) {
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 12;
      }
      ctx.stroke();
      ctx.restore();
    };

    drawTrace(4.5, 0.32);
    drawTrace(2.0, 0.96);

    // Subtle CRT scanlines
    ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
    for (let y = 0; y < h; y += 3) {
      ctx.fillRect(0, y, w, 1);
    }

    // Vignette edge shadow
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.28, w * 0.5, h * 0.5, w * 0.62);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }
}
