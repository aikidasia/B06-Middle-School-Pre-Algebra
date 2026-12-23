import { formatHalf, formatStat, isOutlierValue } from './stats';
import type {
  BoxHandles,
  DotPoint,
  GameMode,
  HandleErrorMap,
  HandleKey,
  StatsSummary,
} from './types';

export interface ConsoleLayout {
  w: number;
  h: number;
  padX: number;
  plotLeft: number;
  plotRight: number;
  plotWidth: number;
  dotTopY: number;
  dotAxisY: number;
  fulcrumY: number;
  boxPanelTop: number;
  boxPanelBottom: number;
  boxCenterY: number;
  boxHeight: number;
  dotRadius: number;
  handleRadius: number;
  compact: boolean;
}

export interface DotScreenPos {
  id: number;
  x: number;
  y: number;
  value: number;
  outlier: boolean;
  shifting: boolean;
}

export interface HandleScreenPos {
  key: HandleKey;
  x: number;
  y: number;
  value: number;
  label: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface WindStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

export interface RenderState {
  dots: DotPoint[];
  stats: StatsSummary;
  handles: BoxHandles;
  axisMin: number;
  axisMax: number;
  tickStep: number;
  displayMean: number;
  displayMedian: number;
  overloadActive: boolean;
  hurricaneActive: boolean;
  gustCountdown: number; // 0..1 progress to next gust
  mode: GameMode;
  sandboxAutoSync: boolean;
  hoveredDotId: number | null;
  draggedDotId: number | null;
  hoveredHandle: HandleKey | null;
  draggedHandle: HandleKey | null;
  focusedHandle: HandleKey | null;
  handleErrors: HandleErrorMap;
  errorFlash: number;
  lockSweep: number; // 0..1 when locked successfully
  time: number;
  windBaseSpeed: number;
}

const HANDLE_LABELS: Record<HandleKey, string> = {
  min: 'MIN',
  q1: 'Q1',
  med: 'MED',
  q3: 'Q3',
  max: 'MAX',
};

export class ObservatoryRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private layout: ConsoleLayout;
  private windStreaks: WindStreak[] = [];
  private particles: Particle[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
    this.layout = this.computeLayout(960, 480);
    this.initWindStreaks(960, 480);
  }

  private initWindStreaks(w: number, h: number): void {
    this.windStreaks = [];
    for (let i = 0; i < 24; i++) {
      this.windStreaks.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 40 + Math.random() * 90,
        speed: 35 + Math.random() * 75,
        alpha: 0.03 + Math.random() * 0.06,
      });
    }
  }

  resize(cssWidth: number, cssHeight: number): ConsoleLayout {
    const w = Math.max(320, Math.floor(cssWidth));
    const h = Math.max(200, Math.floor(cssHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.layout = this.computeLayout(w, h);
    if (this.windStreaks.length === 0) {
      this.initWindStreaks(w, h);
    }
    return this.layout;
  }

  getLayout(): ConsoleLayout {
    return this.layout;
  }

  private computeLayout(w: number, h: number): ConsoleLayout {
    const compact = h < 340 || w < 700;
    const padX = Math.max(34, Math.min(68, Math.round(w * 0.065)));
    const plotLeft = padX;
    const plotRight = w - padX;
    const plotWidth = Math.max(120, plotRight - plotLeft);

    const dotTopY = compact ? 22 : 34;
    const dotAxisY = Math.round(h * (compact ? 0.44 : 0.45));
    const fulcrumY = dotAxisY + (compact ? 22 : 28);

    const boxPanelTop = Math.round(h * (compact ? 0.59 : 0.60));
    const boxPanelBottom = Math.round(h - (compact ? 10 : 18));
    const boxCenterY = Math.round((boxPanelTop + boxPanelBottom) * 0.52);
    const boxHeight = Math.max(26, Math.min(46, Math.round((boxPanelBottom - boxPanelTop) * 0.36)));

    const dotRadius = compact ? 7.5 : 9.5;
    const handleRadius = compact ? 9.5 : 11;

    return {
      w,
      h,
      padX,
      plotLeft,
      plotRight,
      plotWidth,
      dotTopY,
      dotAxisY,
      fulcrumY,
      boxPanelTop,
      boxPanelBottom,
      boxCenterY,
      boxHeight,
      dotRadius,
      handleRadius,
      compact,
    };
  }

  valueToX(value: number, axisMin: number, axisMax: number): number {
    const { plotLeft, plotWidth } = this.layout;
    const t = (value - axisMin) / Math.max(1, axisMax - axisMin);
    return plotLeft + t * plotWidth;
  }

  xToValue(x: number, axisMin: number, axisMax: number): number {
    const { plotLeft, plotWidth } = this.layout;
    const t = (x - plotLeft) / Math.max(1, plotWidth);
    return axisMin + t * (axisMax - axisMin);
  }

  getDotScreenPositions(
    dots: DotPoint[],
    stats: StatsSummary,
    axisMin: number,
    axisMax: number
  ): DotScreenPos[] {
    const { dotAxisY, dotTopY, dotRadius } = this.layout;
    const bins = new Map<number, DotPoint[]>();

    for (const d of dots) {
      const binKey = Math.round(d.value);
      const list = bins.get(binKey);
      if (list) list.push(d);
      else bins.set(binKey, [d]);
    }

    const maxAvailH = Math.max(40, dotAxisY - dotTopY - 22);
    const result: DotScreenPos[] = [];

    for (const [, group] of bins) {
      group.sort((a, b) => a.id - b.id);
      const step = Math.min(dotRadius * 2.28, maxAvailH / Math.max(1, group.length));
      group.forEach((d, idx) => {
        const x = this.valueToX(d.displayValue, axisMin, axisMax);
        const y = dotAxisY - dotRadius - 8 - idx * step;
        result.push({
          id: d.id,
          x,
          y,
          value: d.value,
          outlier: isOutlierValue(d.value, stats),
          shifting: Boolean(d.shifting),
        });
      });
    }

    return result;
  }

  getHandleScreenPositions(
    handles: BoxHandles,
    axisMin: number,
    axisMax: number
  ): HandleScreenPos[] {
    const y = this.layout.boxCenterY;
    const keys: HandleKey[] = ['min', 'q1', 'med', 'q3', 'max'];
    return keys.map((key) => ({
      key,
      x: this.valueToX(handles[key], axisMin, axisMax),
      y,
      value: handles[key],
      label: HANDLE_LABELS[key],
    }));
  }

  spawnLockParticles(axisMin: number, axisMax: number, handles: BoxHandles): void {
    const keys: HandleKey[] = ['min', 'q1', 'med', 'q3', 'max'];
    const colors = ['#34d399', '#38bdf8', '#fbbf24', '#f8fafc'];
    for (const key of keys) {
      const cx = this.valueToX(handles[key], axisMin, axisMax);
      const cy = this.layout.boxCenterY;
      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.4;
        const speed = 55 + Math.random() * 115;
        this.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color: colors[i % colors.length],
          size: 2.2 + Math.random() * 2.5,
        });
      }
    }
  }

  updateEffects(dt: number, windFactor: number): void {
    const { w, h } = this.layout;
    for (const s of this.windStreaks) {
      s.x += s.speed * windFactor * dt;
      if (s.x - s.len > w) {
        s.x = -s.len - Math.random() * 60;
        s.y = Math.random() * h;
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
    }
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    const L = this.layout;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // 1. Slate background & subtle meteorological radar atmosphere
    const bgGrad = ctx.createLinearGradient(0, 0, 0, L.h);
    bgGrad.addColorStop(0, '#0f172a');
    bgGrad.addColorStop(1, '#111c33');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, L.w, L.h);

    this.drawWindBackground(ctx, L, state);

    // 2. Vertical reference gridlines & IQR band
    this.drawGridAndIqrBand(ctx, L, state);

    // 3. Live Median vertical divider (behind dots, crisp)
    this.drawMedianDivider(ctx, L, state);

    // 4. Dot-plot horizontal axis & ticks
    this.drawDotAxis(ctx, L, state);

    // 5. Mean Fulcrum balance point & Mean Pull delta bracket
    this.drawMeanFulcrum(ctx, L, state);

    // 6. Data dots (standard cyan + bright coral outliers)
    this.drawDots(ctx, L, state);

    // 7. Box-Plot Construction Track & 5 draggable handles
    this.drawBoxPlotTrack(ctx, L, state);

    // 8. Celebration particles
    this.drawParticles(ctx);

    ctx.restore();
  }

  private drawWindBackground(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    // Subtle concentric radar arcs in top-right corner
    ctx.save();
    const rx = L.w - 36;
    const ry = 28;
    ctx.strokeStyle = state.hurricaneActive
      ? 'rgba(244, 63, 94, 0.08)'
      : 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    for (let r = 60; r <= 240; r += 60) {
      ctx.beginPath();
      ctx.arc(rx, ry, r, Math.PI * 0.5, Math.PI);
      ctx.stroke();
    }

    // Wind streamlines
    ctx.lineCap = 'round';
    for (const s of this.windStreaks) {
      const grad = ctx.createLinearGradient(s.x - s.len, s.y, s.x, s.y);
      const tint = state.hurricaneActive ? '251, 113, 133' : '56, 189, 248';
      grad.addColorStop(0, `rgba(${tint}, 0)`);
      grad.addColorStop(0.6, `rgba(${tint}, ${s.alpha})`);
      grad.addColorStop(1, `rgba(${tint}, 0)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = state.hurricaneActive ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(s.x - s.len, s.y);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGridAndIqrBand(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    const { axisMin, axisMax, tickStep, stats } = state;

    // Subtle vertical gridlines across both dot plot and box plot
    ctx.save();
    for (let v = axisMin; v <= axisMax; v += tickStep) {
      const x = this.valueToX(v, axisMin, axisMax);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, L.dotTopY);
      ctx.lineTo(x, L.boxPanelBottom - 6);
      ctx.stroke();
    }

    // Subtle translucent IQR reference band behind dot plot
    if (stats.count >= 4) {
      const xQ1 = this.valueToX(stats.q1, axisMin, axisMax);
      const xQ3 = this.valueToX(stats.q3, axisMin, axisMax);
      ctx.fillStyle = 'rgba(52, 211, 153, 0.05)';
      ctx.fillRect(xQ1, L.dotTopY + 12, Math.max(1, xQ3 - xQ1), L.dotAxisY - L.dotTopY - 12);

      // Subtle Tukey upper outlier fence line if within axis
      if (stats.upperFence < axisMax && stats.upperFence > stats.q3) {
        const fx = this.valueToX(stats.upperFence, axisMin, axisMax);
        ctx.strokeStyle = 'rgba(251, 113, 133, 0.28)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(fx, L.dotTopY + 14);
        ctx.lineTo(fx, L.dotAxisY);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = 'rgba(251, 113, 133, 0.65)';
        ctx.font = `600 ${L.compact ? 9 : 10}px "SpaceMono", monospace`;
        ctx.textAlign = 'center';
        ctx.fillText('OUTLIER FENCE', fx, L.dotTopY + 10);
      }
    }
    ctx.restore();
  }

  private drawMedianDivider(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    const { axisMin, axisMax, displayMedian } = state;
    const mx = this.valueToX(displayMedian, axisMin, axisMax);

    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(mx, L.dotTopY + 14);
    ctx.lineTo(mx, L.dotAxisY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Top Median badge pill
    const label = `MED ${formatStat(state.stats.median, 1)}`;
    ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
    const tw = ctx.measureText(label).width;
    const pw = tw + 14;
    const ph = L.compact ? 17 : 19;
    const px = Math.max(L.plotLeft, Math.min(L.plotRight - pw, mx - pw / 2));
    const py = L.dotTopY - 6;

    this.roundRect(ctx, px, py, pw, ph, 5);
    ctx.fillStyle = '#064e3b';
    ctx.fill();
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = '#ecfdf5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, px + pw / 2, py + ph / 2 + 0.5);
    ctx.restore();
  }

  private drawDotAxis(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    const { axisMin, axisMax, tickStep } = state;
    ctx.save();

    // Section caption left
    ctx.fillStyle = 'rgba(148, 163, 184, 0.72)';
    ctx.font = `700 ${L.compact ? 10 : 11}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('DAILY WIND SPEED DOT PLOT (MPH) · DRAG ANY DOT', L.plotLeft, L.dotTopY - 8);

    // Main horizontal number line
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.plotLeft, L.dotAxisY);
    ctx.lineTo(L.plotRight, L.dotAxisY);
    ctx.stroke();

    // Minor ticks (every 1 unit if span <= 50, else every 2)
    const span = axisMax - axisMin;
    const minorStep = span <= 50 ? 1 : 2;
    for (let v = axisMin; v <= axisMax; v += minorStep) {
      const x = this.valueToX(v, axisMin, axisMax);
      const isMajor = (v - axisMin) % tickStep === 0;
      ctx.strokeStyle = isMajor ? '#94a3b8' : 'rgba(148, 163, 184, 0.32)';
      ctx.lineWidth = isMajor ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(x, L.dotAxisY - (isMajor ? 5 : 3));
      ctx.lineTo(x, L.dotAxisY + (isMajor ? 6 : 3));
      ctx.stroke();

      if (isMajor) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(String(v), x, L.dotAxisY + 8);
      }
    }

    ctx.restore();
  }

  private drawMeanFulcrum(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    const { axisMin, axisMax, displayMean, displayMedian, overloadActive, stats, time } = state;
    const meanX = this.valueToX(displayMean, axisMin, axisMax);
    const medX = this.valueToX(displayMedian, axisMin, axisMax);

    ctx.save();

    if (overloadActive) {
      // Sensor Overload state: flickering offline indicator
      const flicker = 0.55 + 0.45 * Math.sin(time * 14);
      const fx = this.valueToX((axisMin + axisMax) * 0.5, axisMin, axisMax);
      ctx.globalAlpha = flicker;
      const text = '⚡ SENSOR OVERLOAD · MEAN FULCRUM OFFLINE';
      ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
      const tw = ctx.measureText(text).width;
      const pw = tw + 18;
      const ph = L.compact ? 19 : 21;
      this.roundRect(ctx, fx - pw / 2, L.fulcrumY - 2, pw, ph, 5);
      ctx.fillStyle = 'rgba(120, 53, 15, 0.72)';
      ctx.fill();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.25;
      ctx.stroke();
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, fx, L.fulcrumY - 2 + ph / 2);
      ctx.restore();
      return;
    }

    // Highlight balance beam segment between min & max on the dot axis
    const minX = this.valueToX(stats.min, axisMin, axisMax);
    const maxX = this.valueToX(stats.max, axisMin, axisMax);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(minX, L.dotAxisY);
    ctx.lineTo(maxX, L.dotAxisY);
    ctx.stroke();

    // Mean-pull delta arrow if mean is pulled away from median by >= 0.4
    if (Math.abs(stats.meanPull) >= 0.4 && Math.abs(meanX - medX) > 12) {
      const barY = L.dotAxisY - 2;
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(medX, barY);
      ctx.lineTo(meanX, barY);
      ctx.stroke();

      // Small pull delta label above the fulcrum
      const sign = stats.meanPull > 0 ? '+' : '';
      const pullText = `PULL ${sign}${stats.meanPull.toFixed(1)}`;
      ctx.font = `700 ${L.compact ? 9 : 10}px "SpaceMono", monospace`;
      ctx.fillStyle = '#fda4af';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(pullText, (medX + meanX) / 2, L.fulcrumY + (L.compact ? 12 : 16));
    }

    // Warm Amber Fulcrum Triangle pointing directly up to the axis at Mean
    const triH = L.compact ? 11 : 14;
    const triW = L.compact ? 10 : 12;
    const tipY = L.dotAxisY + 2;

    ctx.shadowColor = 'rgba(251, 191, 36, 0.45)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(meanX, tipY);
    ctx.lineTo(meanX - triW, tipY + triH);
    ctx.lineTo(meanX + triW, tipY + triH);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = '#fef3c7';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Mean pill below the triangle
    const meanLabel = `MEAN ${stats.mean.toFixed(1)}`;
    ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
    const tw = ctx.measureText(meanLabel).width;
    const pw = tw + 14;
    const ph = L.compact ? 17 : 19;
    const px = Math.max(L.plotLeft, Math.min(L.plotRight - pw, meanX - pw / 2));
    const py = tipY + triH + 3;

    this.roundRect(ctx, px, py, pw, ph, 5);
    ctx.fillStyle = '#451a03';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meanLabel, px + pw / 2, py + ph / 2 + 0.5);

    ctx.restore();
  }

  private drawDots(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    const positions = this.getDotScreenPositions(
      state.dots,
      state.stats,
      state.axisMin,
      state.axisMax
    );

    ctx.save();
    let highestOutlier: DotScreenPos | null = null;

    for (const pos of positions) {
      const isDragged = state.draggedDotId === pos.id;
      const isHovered = state.hoveredDotId === pos.id;
      const r = L.dotRadius + (isDragged ? 2.5 : isHovered ? 1.5 : 0);

      if (pos.outlier && (!highestOutlier || pos.value > highestOutlier.value)) {
        highestOutlier = pos;
      }

      // Drop guide line when dragging a dot
      if (isDragged || isHovered) {
        ctx.strokeStyle = pos.outlier ? 'rgba(251, 113, 133, 0.55)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y + r);
        ctx.lineTo(pos.x, L.dotAxisY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Pulsing coral halo for outlier dots
      if (pos.outlier) {
        const pulse = 0.5 + 0.5 * Math.sin(state.time * (pos.shifting ? 7 : 3.5) + pos.id);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r + 4 + pulse * 4.5, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.22 + pulse * 0.35})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // Hurricane gust countdown arc on shifting dots
        if (pos.shifting && state.hurricaneActive) {
          ctx.beginPath();
          ctx.arc(
            pos.x,
            pos.y,
            r + 7.5,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * state.gustCountdown
          );
          ctx.strokeStyle = state.gustCountdown > 0.72 ? '#fbbf24' : 'rgba(251, 113, 133, 0.75)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }

      // Dot fill
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      if (pos.outlier) {
        ctx.fillStyle = isDragged ? '#fda4af' : '#f43f5e';
      } else {
        ctx.fillStyle = isDragged ? '#7dd3fc' : '#38bdf8';
      }
      ctx.fill();

      // Subtle inner specular highlight
      ctx.beginPath();
      ctx.arc(pos.x - r * 0.28, pos.y - r * 0.28, r * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();

      // Crisp outline
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = isDragged || isHovered ? '#f8fafc' : '#0f172a';
      ctx.lineWidth = isDragged || isHovered ? 2.2 : 1.5;
      ctx.stroke();

      // Value tooltip when hovered or dragged
      if (isDragged || isHovered) {
        const badge = `${Math.round(pos.value)} mph`;
        ctx.font = `700 ${L.compact ? 10 : 11}px "SpaceMono", monospace`;
        const bw = ctx.measureText(badge).width + 12;
        const bh = 18;
        const bx = Math.max(L.plotLeft, Math.min(L.plotRight - bw, pos.x - bw / 2));
        const by = Math.max(4, pos.y - r - bh - 6);
        this.roundRect(ctx, bx, by, bw, bh, 4);
        ctx.fillStyle = '#0f172a';
        ctx.fill();
        ctx.strokeStyle = pos.outlier ? '#fb7185' : '#38bdf8';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badge, bx + bw / 2, by + bh / 2 + 0.5);
      }
    }

    // Callout pill above the primary coral outlier when not being dragged
    if (highestOutlier && state.draggedDotId !== highestOutlier.id) {
      const tag = highestOutlier.shifting ? 'HURRICANE OUTLIER' : 'OUTLIER';
      ctx.font = `700 ${L.compact ? 9 : 10}px "SpaceMono", monospace`;
      const tw = ctx.measureText(tag).width + 12;
      const th = 16;
      const tx = Math.max(L.plotLeft, Math.min(L.plotRight - tw, highestOutlier.x - tw / 2));
      const ty = Math.max(L.dotTopY + 12, highestOutlier.y - L.dotRadius - 24);
      this.roundRect(ctx, tx, ty, tw, th, 4);
      ctx.fillStyle = 'rgba(136, 19, 55, 0.9)';
      ctx.fill();
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#ffe4e6';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, tx + tw / 2, ty + th / 2 + 0.5);
    }

    ctx.restore();
  }

  private drawBoxPlotTrack(
    ctx: CanvasRenderingContext2D,
    L: ConsoleLayout,
    state: RenderState
  ): void {
    const { handles, axisMin, axisMax, handleErrors, lockSweep, mode, sandboxAutoSync } = state;
    ctx.save();

    // Recessed slate console panel
    const panelX = L.plotLeft - 14;
    const panelW = L.plotWidth + 28;
    const panelH = L.boxPanelBottom - L.boxPanelTop;
    this.roundRect(ctx, panelX, L.boxPanelTop, panelW, panelH, 10);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
    ctx.fill();
    ctx.strokeStyle =
      lockSweep > 0
        ? `rgba(52, 211, 153, ${0.45 + 0.55 * (1 - lockSweep)})`
        : state.errorFlash > 0
          ? `rgba(244, 63, 94, ${0.4 + 0.55 * state.errorFlash})`
          : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = lockSweep > 0 || state.errorFlash > 0 ? 2 : 1.25;
    ctx.stroke();

    // Panel header
    ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
    ctx.font = `700 ${L.compact ? 10 : 11}px "ChakraPetch", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const trackTitle =
      mode === 'sandbox' && sandboxAutoSync
        ? 'FIVE-NUMBER SUMMARY BOX PLOT · AUTO-SYNCED TO DOTS'
        : 'FIVE-NUMBER SUMMARY BOX PLOT · DRAG HANDLES TO MATCH';
    ctx.fillText(trackTitle, L.plotLeft, L.boxPanelTop + (L.compact ? 5 : 7));

    // Subtle track center rail
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.plotLeft, L.boxCenterY);
    ctx.lineTo(L.plotRight, L.boxCenterY);
    ctx.stroke();

    // Vertical tick marks along box rail matching axis
    for (let v = axisMin; v <= axisMax; v += state.tickStep) {
      const x = this.valueToX(v, axisMin, axisMax);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.26)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, L.boxCenterY - 8);
      ctx.lineTo(x, L.boxCenterY + 8);
      ctx.stroke();
    }

    // Coordinates of the 5 handles
    const xMin = this.valueToX(handles.min, axisMin, axisMax);
    const xQ1 = this.valueToX(handles.q1, axisMin, axisMax);
    const xMed = this.valueToX(handles.med, axisMin, axisMax);
    const xQ3 = this.valueToX(handles.q3, axisMin, axisMax);
    const xMax = this.valueToX(handles.max, axisMin, axisMax);
    const halfH = L.boxHeight / 2;

    // Left whisker (Min -> Q1)
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(xMin, L.boxCenterY);
    ctx.lineTo(xQ1, L.boxCenterY);
    ctx.stroke();

    // Right whisker (Q3 -> Max)
    ctx.beginPath();
    ctx.moveTo(xQ3, L.boxCenterY);
    ctx.lineTo(xMax, L.boxCenterY);
    ctx.stroke();

    // Whisker endcaps
    const capH = halfH * 0.65;
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(xMin, L.boxCenterY - capH);
    ctx.lineTo(xMin, L.boxCenterY + capH);
    ctx.moveTo(xMax, L.boxCenterY - capH);
    ctx.lineTo(xMax, L.boxCenterY + capH);
    ctx.stroke();

    // IQR Box (Q1 -> Q3)
    const boxW = Math.max(2, xQ3 - xQ1);
    ctx.fillStyle =
      lockSweep > 0 ? 'rgba(52, 211, 153, 0.36)' : 'rgba(52, 211, 153, 0.20)';
    ctx.fillRect(xQ1, L.boxCenterY - halfH, boxW, L.boxHeight);

    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(xQ1, L.boxCenterY - halfH, boxW, L.boxHeight);

    // Median line inside box
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(xMed, L.boxCenterY - halfH);
    ctx.lineTo(xMed, L.boxCenterY + halfH);
    ctx.stroke();

    // Lock-in emerald sweep effect
    if (lockSweep > 0 && lockSweep < 1) {
      const sweepX = L.plotLeft + L.plotWidth * lockSweep;
      const grad = ctx.createLinearGradient(sweepX - 50, 0, sweepX + 10, 0);
      grad.addColorStop(0, 'rgba(52, 211, 153, 0)');
      grad.addColorStop(0.8, 'rgba(52, 211, 153, 0.45)');
      grad.addColorStop(1, 'rgba(248, 250, 252, 0.7)');
      ctx.fillStyle = grad;
      ctx.fillRect(L.plotLeft, L.boxPanelTop + 2, L.plotWidth, panelH - 4);
    }

    // Draw the 5 draggable handles + staggered value pills
    const handlePositions = this.getHandleScreenPositions(handles, axisMin, axisMax);
    for (const hp of handlePositions) {
      const isDragged = state.draggedHandle === hp.key;
      const isHovered = state.hoveredHandle === hp.key;
      const isFocused = state.focusedHandle === hp.key;
      const errDir = handleErrors[hp.key];
      const hasErr = Boolean(errDir);

      // Vertical alignment guide up to the dot plot when dragging a handle
      if (isDragged) {
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(hp.x, L.dotAxisY);
        ctx.lineTo(hp.x, L.boxCenterY - halfH);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Handle knob
      const r = L.handleRadius + (isDragged ? 2 : isHovered || isFocused ? 1 : 0);
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, r, 0, Math.PI * 2);
      if (hasErr) {
        ctx.fillStyle = '#f43f5e';
      } else if (hp.key === 'med') {
        ctx.fillStyle = '#f8fafc';
      } else if (hp.key === 'q1' || hp.key === 'q3') {
        ctx.fillStyle = '#34d399';
      } else {
        ctx.fillStyle = '#38bdf8';
      }
      ctx.fill();

      ctx.strokeStyle = isDragged || isHovered || isFocused ? '#ffffff' : '#0f172a';
      ctx.lineWidth = isDragged || isFocused ? 2.5 : 1.8;
      ctx.stroke();

      // Inner grip dot
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      // Staggered pill labels: MIN, MED, MAX above; Q1, Q3 below
      const isTop = hp.key === 'min' || hp.key === 'med' || hp.key === 'max';
      const arrow = errDir === 'high' ? ' ◄' : errDir === 'low' ? ' ►' : '';
      const text = `${hp.label} ${formatHalf(hp.value)}${arrow}`;
      ctx.font = `700 ${L.compact ? 9.5 : 10.5}px "SpaceMono", monospace`;
      const tw = ctx.measureText(text).width;
      const pw = tw + 10;
      const ph = L.compact ? 16 : 18;
      const px = Math.max(L.plotLeft - 6, Math.min(L.plotRight + 6 - pw, hp.x - pw / 2));
      const py = isTop
        ? L.boxCenterY - halfH - ph - (L.compact ? 4 : 6)
        : L.boxCenterY + halfH + (L.compact ? 4 : 6);

      this.roundRect(ctx, px, py, pw, ph, 4);
      ctx.fillStyle = hasErr
        ? 'rgba(136, 19, 55, 0.94)'
        : isDragged || isFocused
          ? '#065f46'
          : '#0f172a';
      ctx.fill();
      ctx.strokeStyle = hasErr
        ? '#fb7185'
        : isDragged || isHovered || isFocused
          ? '#34d399'
          : 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = hasErr || isDragged ? 1.5 : 1;
      ctx.stroke();

      ctx.fillStyle = hasErr ? '#ffe4e6' : '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px + pw / 2, py + ph / 2 + 0.5);
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    if (this.particles.length === 0) return;
    ctx.save();
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }
}
