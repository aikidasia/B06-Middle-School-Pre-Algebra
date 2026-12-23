import { HUB_LINKS, MODULES } from '../data/modules';
import type { ResidualStats, ScatterModule, ScatterPhase, ScatterPoint } from '../types';

export interface EnergyWave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
}

export interface DataPacket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
}

export interface PlotRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ScatterRenderState {
  module: ScatterModule;
  phase: ScatterPhase;
  flaggedIds: Set<number>;
  handles: { x1: number; y1: number; x2: number; y2: number };
  activeHandle: 1 | 2 | null;
  hoveredHandle: 1 | 2 | null;
  hoveredPointId: number | null;
  residuals: ResidualStats | null;
  forecastSubmittedY: number | null;
  forecastCorrect: boolean;
}

export interface HubRenderState {
  completedIds: Set<string>;
  hoveredModuleId: string | null;
  recommendedModuleId: string | null;
  showNodes: boolean;
}

export class DashboardRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private time = 0;
  private waves: EnergyWave[] = [];
  private packets: DataPacket[] = [];
  private plotRect: PlotRect = { x: 80, y: 90, w: 680, h: 480 };
  private sidePanelReservedW = 360;
  private topReservedH = 74;
  private bottomReservedH = 28;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    this.initPackets();
    this.resize();
  }

  private initPackets(): void {
    this.packets = [];
    for (let i = 0; i < 24; i++) {
      const horiz = i % 2 === 0;
      this.packets.push({
        x: Math.random() * 1400,
        y: Math.random() * 800,
        vx: horiz ? (18 + Math.random() * 28) * (Math.random() < 0.5 ? 1 : -1) : 0,
        vy: horiz ? 0 : (18 + Math.random() * 28) * (Math.random() < 0.5 ? 1 : -1),
        size: 1.5 + Math.random() * 1.8,
        alpha: 0.16 + Math.random() * 0.25,
      });
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(rect.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(rect.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.computePlotRect();
  }

  setReservedInsets(sidePanelW: number, topH: number, bottomH: number): void {
    this.sidePanelReservedW = sidePanelW;
    this.topReservedH = topH;
    this.bottomReservedH = bottomH;
    this.computePlotRect();
  }

  private computePlotRect(): void {
    const isCompact = this.width < 760;
    const availW = isCompact ? this.width - 24 : Math.max(280, this.width - this.sidePanelReservedW - 28);
    const padLeft = isCompact ? 56 : 74;
    const padRight = 28;
    const padTop = this.topReservedH + (isCompact ? 18 : 30);
    const padBottom = (isCompact ? Math.max(210, this.height * 0.44) : this.bottomReservedH + 58);

    const w = Math.max(200, availW - padLeft - padRight);
    const h = Math.max(150, this.height - padTop - padBottom);
    this.plotRect = {
      x: padLeft,
      y: padTop,
      w,
      h,
    };
  }

  getPlotRect(): PlotRect {
    return this.plotRect;
  }

  triggerEnergyWave(nx = 0.5, ny = 0.5, color = '#22f3ff'): void {
    const x = nx <= 1 ? nx * this.width : nx;
    const y = ny <= 1 ? ny * this.height : ny;
    const maxRadius = Math.hypot(this.width, this.height) * 1.05;
    this.waves.push({ x, y, radius: 12, maxRadius, alpha: 0.95, color });
    // Secondary crisp trailing ripple
    this.waves.push({ x, y, radius: -55, maxRadius, alpha: 0.6, color: '#5eead4' });
  }

  update(dt: number): void {
    this.time += dt;
    const grid = 44;
    for (const p of this.packets) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -20) {
        p.x = this.width + 20;
        p.y = Math.round(Math.random() * (this.height / grid)) * grid;
      } else if (p.x > this.width + 20) {
        p.x = -20;
        p.y = Math.round(Math.random() * (this.height / grid)) * grid;
      }
      if (p.y < -20) {
        p.y = this.height + 20;
        p.x = Math.round(Math.random() * (this.width / grid)) * grid;
      } else if (p.y > this.height + 20) {
        p.y = -20;
        p.x = Math.round(Math.random() * (this.width / grid)) * grid;
      }
    }

    for (let i = this.waves.length - 1; i >= 0; i--) {
      const w = this.waves[i];
      w.radius += 620 * dt;
      if (w.radius > 0) {
        w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
      }
      if (w.radius >= w.maxRadius) {
        this.waves.splice(i, 1);
      }
    }
  }

  render(mode: 'title' | 'hub' | 'scatter' | 'table', hubState: HubRenderState, scatterState: ScatterRenderState | null): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    this.drawDeepTealGrid(ctx);

    if (mode === 'title' || mode === 'hub') {
      this.drawHubNetwork(ctx, hubState, mode === 'title');
    } else if (mode === 'scatter' && scatterState) {
      this.drawScatterStudio(ctx, scatterState);
    }

    this.drawEnergyWaves(ctx);
    ctx.restore();
  }

  private drawDeepTealGrid(ctx: CanvasRenderingContext2D): void {
    const w = this.width;
    const h = this.height;

    // Deep-teal radial analytics backdrop
    const grad = ctx.createRadialGradient(w * 0.42, h * 0.38, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    grad.addColorStop(0, '#0b3d47');
    grad.addColorStop(0.52, '#062830');
    grad.addColorStop(1, '#03161c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle deep-teal coordinate grid
    const grid = 44;
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.075)';
    ctx.beginPath();
    for (let x = 0; x <= w; x += grid) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += grid) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Major grid accents every 4 cells
    ctx.strokeStyle = 'rgba(34, 243, 255, 0.11)';
    ctx.beginPath();
    for (let x = 0; x <= w; x += grid * 4) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y <= h; y += grid * 4) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Grid intersection illumination when an energy wave passes over them
    if (this.waves.length > 0) {
      for (const wave of this.waves) {
        if (wave.radius <= 0) continue;
        const band = 54;
        const startX = Math.max(0, Math.floor((wave.x - wave.radius - band) / grid) * grid);
        const endX = Math.min(w, Math.ceil((wave.x + wave.radius + band) / grid) * grid);
        const startY = Math.max(0, Math.floor((wave.y - wave.radius - band) / grid) * grid);
        const endY = Math.min(h, Math.ceil((wave.y + wave.radius + band) / grid) * grid);
        for (let gx = startX; gx <= endX; gx += grid) {
          for (let gy = startY; gy <= endY; gy += grid) {
            const dist = Math.hypot(gx - wave.x, gy - wave.y);
            const delta = Math.abs(dist - wave.radius);
            if (delta < band) {
              const intensity = (1 - delta / band) * wave.alpha;
              ctx.fillStyle = `rgba(34, 243, 255, ${(intensity * 0.72).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(gx, gy, 2.2 + intensity * 2.5, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }
    }

    // Drifting ambient data packets
    for (const p of this.packets) {
      ctx.fillStyle = `rgba(94, 234, 212, ${p.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawEnergyWaves(ctx: CanvasRenderingContext2D): void {
    for (const wave of this.waves) {
      if (wave.radius <= 0) continue;
      ctx.save();
      ctx.strokeStyle = wave.color;
      ctx.globalAlpha = wave.alpha * 0.82;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#22f3ff';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
      ctx.stroke();

      // Soft inner glow ring
      ctx.globalAlpha = wave.alpha * 0.25;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, Math.max(2, wave.radius - 8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private getHubNodeScreenPos(idx: number): { x: number; y: number } {
    const mod = MODULES[idx];
    const isNarrow = this.width < 700;
    const topPad = isNarrow ? 76 : 92;
    const bottomPad = isNarrow ? 66 : 96;
    const usableW = this.width - 72;
    const usableH = Math.max(200, this.height - topPad - bottomPad);
    return {
      x: 36 + mod.hubPos.x * usableW,
      y: topPad + mod.hubPos.y * usableH,
    };
  }

  private drawHubNetwork(ctx: CanvasRenderingContext2D, state: HubRenderState, isTitleBg: boolean): void {
    const positions = MODULES.map((_, i) => this.getHubNodeScreenPos(i));

    // Draw connecting power conduits
    for (const [a, b] of HUB_LINKS) {
      const pa = positions[a];
      const pb = positions[b];
      const poweredA = state.completedIds.has(MODULES[a].id);
      const poweredB = state.completedIds.has(MODULES[b].id);
      const bothPowered = poweredA && poweredB;
      const eitherPowered = poweredA || poweredB;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.lineWidth = bothPowered ? 3.5 : eitherPowered ? 2.4 : 1.6;
      ctx.strokeStyle = bothPowered
        ? 'rgba(34, 243, 255, 0.85)'
        : eitherPowered
          ? 'rgba(45, 212, 191, 0.45)'
          : 'rgba(94, 234, 212, 0.16)';
      if (bothPowered) {
        ctx.shadowColor = '#22f3ff';
        ctx.shadowBlur = 12;
      }
      ctx.stroke();

      // Traveling energy packet pulse along active conduits (and softly on title bg)
      if (eitherPowered || isTitleBg) {
        const speed = bothPowered ? 0.48 : 0.24;
        const t = (this.time * speed + (a * 0.27 + b * 0.19)) % 1;
        const px = pa.x + (pb.x - pa.x) * t;
        const py = pa.y + (pb.y - pa.y) * t;
        ctx.fillStyle = bothPowered ? '#67f9ff' : 'rgba(94, 234, 212, 0.55)';
        ctx.shadowColor = '#22f3ff';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(px, py, bothPowered ? 4.2 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (!state.showNodes) return;

    // Draw each microgrid sector node
    const nodeRadius = this.width < 760 ? 28 : 36;
    MODULES.forEach((mod, idx) => {
      const pos = positions[idx];
      const isDone = state.completedIds.has(mod.id);
      const isHovered = state.hoveredModuleId === mod.id;
      const isRecommended = state.recommendedModuleId === mod.id;

      ctx.save();

      // Outer pulsing ring for recommended or hovered node
      if (isRecommended || isHovered) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.2);
        ctx.strokeStyle = isDone ? 'rgba(52, 211, 153, 0.65)' : 'rgba(34, 243, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, nodeRadius + 8 + pulse * 6, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Rotating dashed telemetry halo for powered nodes
      if (isDone) {
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(this.time * 0.55);
        ctx.setLineDash([7, 6]);
        ctx.strokeStyle = 'rgba(34, 243, 255, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, nodeRadius + 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Node core circle
      const fillGrad = ctx.createRadialGradient(pos.x - 6, pos.y - 6, 4, pos.x, pos.y, nodeRadius);
      if (isDone) {
        fillGrad.addColorStop(0, '#166f7d');
        fillGrad.addColorStop(1, '#083a44');
      } else {
        fillGrad.addColorStop(0, '#0f4552');
        fillGrad.addColorStop(1, '#05222a');
      }
      ctx.fillStyle = fillGrad;
      ctx.shadowColor = isDone ? '#22f3ff' : isHovered ? '#38bdf8' : 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = isDone ? 22 : isHovered ? 16 : 8;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, nodeRadius, 0, Math.PI * 2);
      ctx.fill();

      ctx.lineWidth = isHovered ? 3 : 2.2;
      ctx.strokeStyle = isDone ? '#22f3ff' : isRecommended ? '#38bdf8' : 'rgba(94, 234, 212, 0.45)';
      ctx.stroke();

      // Icon glyph inside node
      ctx.shadowBlur = 0;
      this.drawSectorIcon(ctx, mod.icon, pos.x, pos.y, nodeRadius * 0.48, isDone ? '#a5f3fc' : '#5eead4');

      // Label plate beneath node (skip in title background to avoid cluttering title card)
      if (!isTitleBg) {
        const labelY = pos.y + nodeRadius + 18;
        ctx.font = `700 ${this.width < 760 ? 12 : 13}px "Chakra Petch", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const titleW = ctx.measureText(mod.shortName).width;
        const plateW = Math.max(108, titleW + 22);
        const plateH = 38;

        ctx.fillStyle = 'rgba(4, 24, 30, 0.88)';
        ctx.strokeStyle = isDone ? 'rgba(34, 243, 255, 0.6)' : 'rgba(94, 234, 212, 0.3)';
        ctx.lineWidth = 1.2;
        this.roundRect(ctx, pos.x - plateW / 2, labelY - 12, plateW, plateH, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#e6fffa';
        ctx.fillText(mod.shortName, pos.x, labelY);

        ctx.font = `700 10px "Space Mono", monospace`;
        ctx.fillStyle = isDone ? '#34d399' : '#38bdf8';
        ctx.fillText(isDone ? 'ONLINE · 100%' : `SECTOR 0${mod.sectorNumber}`, pos.x, labelY + 15);
      }

      ctx.restore();
    });
  }

  private drawSectorIcon(
    ctx: CanvasRenderingContext2D,
    icon: string,
    cx: number,
    cy: number,
    r: number,
    color: string
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (icon === 'solar') {
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.46, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68);
        ctx.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98);
        ctx.stroke();
      }
    } else if (icon === 'wind') {
      // Wind turbine hub + 3 blades
      ctx.beginPath();
      ctx.moveTo(cx, cy + r * 0.15);
      ctx.lineTo(cx, cy + r * 0.95);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3 - Math.PI / 2 + this.time * 0.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy - r * 0.05);
        ctx.lineTo(cx + Math.cos(a) * r * 0.85, cy - r * 0.05 + Math.sin(a) * r * 0.85);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(cx, cy - r * 0.05, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (icon === 'battery') {
      ctx.strokeRect(cx - r * 0.55, cy - r * 0.65, r * 1.1, r * 1.35);
      ctx.fillRect(cx - r * 0.25, cy - r * 0.88, r * 0.5, r * 0.22);
      ctx.fillRect(cx - r * 0.36, cy + r * 0.05, r * 0.72, r * 0.45);
    } else if (icon === 'survey') {
      // 2x2 table icon
      ctx.strokeRect(cx - r * 0.75, cy - r * 0.65, r * 1.5, r * 1.3);
      ctx.beginPath();
      ctx.moveTo(cx, cy - r * 0.65);
      ctx.lineTo(cx, cy + r * 0.65);
      ctx.moveTo(cx - r * 0.75, cy);
      ctx.lineTo(cx + r * 0.75, cy);
      ctx.stroke();
    } else {
      // Lightning grid bolt
      ctx.beginPath();
      ctx.moveTo(cx + r * 0.15, cy - r * 0.9);
      ctx.lineTo(cx - r * 0.45, cy + r * 0.08);
      ctx.lineTo(cx + r * 0.05, cy + r * 0.08);
      ctx.lineTo(cx - r * 0.2, cy + r * 0.9);
      ctx.lineTo(cx + r * 0.5, cy - r * 0.12);
      ctx.lineTo(cx, cy - r * 0.12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  hitTestHubNode(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const hitR = this.width < 760 ? 42 : 48;
    for (let i = 0; i < MODULES.length; i++) {
      const pos = this.getHubNodeScreenPos(i);
      if (Math.hypot(x - pos.x, y - pos.y) <= hitR) {
        return MODULES[i].id;
      }
    }
    return null;
  }

  // --- Scatter Plot Coordinate Transforms ---

  dataToScreen(mod: ScatterModule, dx: number, dy: number): { x: number; y: number } {
    const r = this.plotRect;
    const tx = (dx - mod.xMin) / (mod.xMax - mod.xMin);
    const ty = (dy - mod.yMin) / (mod.yMax - mod.yMin);
    return {
      x: r.x + tx * r.w,
      y: r.y + (1 - ty) * r.h,
    };
  }

  screenToData(mod: ScatterModule, sx: number, sy: number): { x: number; y: number } {
    const r = this.plotRect;
    const tx = (sx - r.x) / r.w;
    const ty = 1 - (sy - r.y) / r.h;
    const x = mod.xMin + tx * (mod.xMax - mod.xMin);
    const y = mod.yMin + ty * (mod.yMax - mod.yMin);
    return {
      x: Math.max(mod.xMin, Math.min(mod.xMax, x)),
      y: Math.max(mod.yMin, Math.min(mod.yMax, y)),
    };
  }

  hitTestHandle(state: ScatterRenderState, clientX: number, clientY: number): 1 | 2 | null {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const p1 = this.dataToScreen(state.module, state.handles.x1, state.handles.y1);
    const p2 = this.dataToScreen(state.module, state.handles.x2, state.handles.y2);
    const d1 = Math.hypot(sx - p1.x, sy - p1.y);
    const d2 = Math.hypot(sx - p2.x, sy - p2.y);
    const hitR = 34;
    if (d1 <= hitR && d1 <= d2) return 1;
    if (d2 <= hitR) return 2;
    return null;
  }

  hitTestScatterPoint(mod: ScatterModule, clientX: number, clientY: number): ScatterPoint | null {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    let best: ScatterPoint | null = null;
    let bestD = 26;
    for (const pt of mod.points) {
      const sp = this.dataToScreen(mod, pt.x, pt.y);
      const d = Math.hypot(sx - sp.x, sy - sp.y);
      if (d < bestD) {
        bestD = d;
        best = pt;
      }
    }
    return best;
  }

  private drawScatterStudio(ctx: CanvasRenderingContext2D, state: ScatterRenderState): void {
    const { module: mod, phase, flaggedIds, handles, residuals } = state;
    const r = this.plotRect;

    // Plot container backing card
    ctx.save();
    ctx.fillStyle = 'rgba(4, 24, 30, 0.78)';
    ctx.strokeStyle = 'rgba(34, 243, 255, 0.25)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, r.x - 56, r.y - 24, r.w + 76, r.h + 74, 14);
    ctx.fill();
    ctx.stroke();

    // Inner chart field
    ctx.fillStyle = 'rgba(5, 32, 39, 0.85)';
    ctx.fillRect(r.x, r.y, r.w, r.h);

    // Chart gridlines & axis ticks
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = 'rgba(165, 243, 252, 0.75)';

    for (let xv = mod.xMin; xv <= mod.xMax + 0.001; xv += mod.xStep) {
      const sp = this.dataToScreen(mod, xv, mod.yMin);
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(sp.x, r.y);
      ctx.lineTo(sp.x, r.y + r.h);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${Math.round(xv)}`, sp.x, r.y + r.h + 8);
    }

    for (let yv = mod.yMin; yv <= mod.yMax + 0.001; yv += mod.yStep) {
      const sp = this.dataToScreen(mod, mod.xMin, yv);
      ctx.strokeStyle = 'rgba(94, 234, 212, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(r.x, sp.y);
      ctx.lineTo(r.x + r.w, sp.y);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(yv)}`, r.x - 10, sp.y);
    }

    // Crisp axes
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x, r.y + r.h);
    ctx.lineTo(r.x + r.w, r.y + r.h);
    ctx.stroke();

    // Axis Labels
    ctx.font = '700 13px "Chakra Petch", sans-serif';
    ctx.fillStyle = '#a5f3fc';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${mod.xLabel} (${mod.xUnit})`, r.x + r.w / 2, r.y + r.h + 28);

    ctx.save();
    ctx.translate(r.x - 42, r.y + r.h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${mod.yLabel} (${mod.yUnit})`, 0, 0);
    ctx.restore();

    // Clip interior plot elements so trendlines/bands stay cleanly inside axes
    ctx.save();
    ctx.beginPath();
    ctx.rect(r.x, r.y, r.w, r.h);
    ctx.clip();

    // Phase 4: Crisp Forecast Band highlight
    if (phase === 'forecast') {
      const targetScreenX = this.dataToScreen(mod, mod.forecast.targetX, mod.yMin).x;
      const bandHalfW = Math.max(16, r.w * 0.032);
      const bandGrad = ctx.createLinearGradient(targetScreenX - bandHalfW, 0, targetScreenX + bandHalfW, 0);
      bandGrad.addColorStop(0, 'rgba(34, 243, 255, 0.02)');
      bandGrad.addColorStop(0.5, 'rgba(34, 243, 255, 0.24)');
      bandGrad.addColorStop(1, 'rgba(34, 243, 255, 0.02)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(targetScreenX - bandHalfW, r.y, bandHalfW * 2, r.h);

      ctx.strokeStyle = 'rgba(34, 243, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(targetScreenX, r.y);
      ctx.lineTo(targetScreenX, r.y + r.h);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Nonlinear curved efficiency band (Module 4 in forecast phase)
    if (mod.curveFn && phase === 'forecast') {
      this.drawNonlinearBand(ctx, mod);
    }

    // Linear Trendline, Residuals, and Forecast Band Intersection (Phases 3 & 4)
    if (!mod.curveFn && (phase === 'trendline' || phase === 'forecast') && residuals) {
      this.drawLinearTrendlineAndResiduals(ctx, state, residuals);
    }

    // Forecast intersection marker on Phase 4
    if (phase === 'forecast') {
      const predY = mod.curveFn
        ? mod.curveFn(mod.forecast.targetX)
        : residuals
          ? residuals.slope * mod.forecast.targetX + residuals.intercept
          : mod.forecast.expectedY;
      const clampedY = Math.max(mod.yMin, Math.min(mod.yMax, predY));
      const ip = this.dataToScreen(mod, mod.forecast.targetX, clampedY);

      // Horizontal dashed guide to Y-axis
      ctx.strokeStyle = 'rgba(103, 249, 255, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(r.x, ip.y);
      ctx.lineTo(ip.x, ip.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing intersection diamond
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
      ctx.fillStyle = '#22f3ff';
      ctx.shadowColor = '#22f3ff';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(ip.x, ip.y, 6.5 + pulse * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Scatter points
    for (const pt of mod.points) {
      const sp = this.dataToScreen(mod, pt.x, pt.y);
      const isFlagged = flaggedIds.has(pt.id);
      const isHovered = state.hoveredPointId === pt.id;

      ctx.save();
      if (isFlagged) {
        // Pulsing amber/coral outlier reticle
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 5);
        ctx.strokeStyle = '#ff9f43';
        ctx.lineWidth = 2.2;
        ctx.shadowColor = '#ff9f43';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 12 + pulse * 2.5, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#ff6b6b';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.font = '700 10px "Space Mono", monospace';
        ctx.fillStyle = '#ffd166';
        ctx.textAlign = 'center';
        ctx.fillText('OUTLIER', sp.x, sp.y - 18);
      } else {
        // Glowing cyan-teal scatter dot
        if (isHovered && phase === 'outliers') {
          ctx.strokeStyle = 'rgba(255, 209, 102, 0.85)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.shadowColor = '#22f3ff';
        ctx.shadowBlur = isHovered ? 16 : 10;
        ctx.fillStyle = isHovered ? '#ffffff' : '#38f5ff';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, isHovered ? 6.8 : 5.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#e0fffe';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore(); // end plot clip

    // Draw Phase 4 targetX badge cleanly at top of forecast band
    if (phase === 'forecast') {
      const targetScreenX = this.dataToScreen(mod, mod.forecast.targetX, mod.yMin).x;
      const badgeText = `FORECAST x = ${mod.forecast.targetX}${mod.xUnit}`;
      ctx.font = '700 11px "Space Mono", monospace';
      const bw = ctx.measureText(badgeText).width + 16;
      const bx = Math.max(r.x, Math.min(r.x + r.w - bw, targetScreenX - bw / 2));
      const by = r.y - 20;
      ctx.fillStyle = '#083a47';
      ctx.strokeStyle = '#22f3ff';
      ctx.lineWidth = 1.2;
      this.roundRect(ctx, bx, by, bw, 20, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#67f9ff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeText, bx + bw / 2, by + 10);
    }

    // Draw draggable handles outside clip so their glow rings never clip at chart edge
    if (!mod.curveFn && phase === 'trendline') {
      this.drawTrendlineHandle(ctx, mod, handles.x1, handles.y1, 'A', state.activeHandle === 1, state.hoveredHandle === 1);
      this.drawTrendlineHandle(ctx, mod, handles.x2, handles.y2, 'B', state.activeHandle === 2, state.hoveredHandle === 2);
    }

    // Hover coordinate tooltip
    if (state.hoveredPointId !== null) {
      const pt = mod.points.find((p) => p.id === state.hoveredPointId);
      if (pt) {
        const sp = this.dataToScreen(mod, pt.x, pt.y);
        const label = `(${pt.x}${mod.xUnit}, ${pt.y}${mod.yUnit})`;
        ctx.font = '700 11px "Space Mono", monospace';
        const tw = ctx.measureText(label).width + 14;
        const tx = Math.max(r.x + 4, Math.min(r.x + r.w - tw - 4, sp.x - tw / 2));
        const ty = sp.y > r.y + 36 ? sp.y - 34 : sp.y + 16;
        ctx.fillStyle = 'rgba(4, 22, 28, 0.94)';
        ctx.strokeStyle = 'rgba(34, 243, 255, 0.6)';
        ctx.lineWidth = 1;
        this.roundRect(ctx, tx, ty, tw, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e0fffe';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, tx + tw / 2, ty + 11);
      }
    }

    ctx.restore();
  }

  private drawNonlinearBand(ctx: CanvasRenderingContext2D, mod: ScatterModule): void {
    if (!mod.curveFn) return;
    const steps = 48;
    const bandOffset = (mod.yMax - mod.yMin) * 0.065;

    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const x = mod.xMin + ((mod.xMax - mod.xMin) * i) / steps;
      const y = mod.curveFn(x) + bandOffset;
      const sp = this.dataToScreen(mod, x, y);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    for (let i = steps; i >= 0; i--) {
      const x = mod.xMin + ((mod.xMax - mod.xMin) * i) / steps;
      const y = mod.curveFn(x) - bandOffset;
      const sp = this.dataToScreen(mod, x, y);
      ctx.lineTo(sp.x, sp.y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(34, 243, 255, 0.16)';
    ctx.fill();

    // Center curve line
    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const x = mod.xMin + ((mod.xMax - mod.xMin) * i) / steps;
      const y = mod.curveFn(x);
      const sp = this.dataToScreen(mod, x, y);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.strokeStyle = '#22f3ff';
    ctx.lineWidth = 2.8;
    ctx.shadowColor = '#22f3ff';
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();
  }

  private drawLinearTrendlineAndResiduals(
    ctx: CanvasRenderingContext2D,
    state: ScatterRenderState,
    residuals: ResidualStats
  ): void {
    const mod = state.module;
    const { slope, intercept, isBalanced } = residuals;

    // 1. Subtle vertical residual stems for non-outlier points
    for (const pt of mod.points) {
      if (pt.isOutlier || state.flaggedIds.has(pt.id)) continue;
      const predY = slope * pt.x + intercept;
      const spPt = this.dataToScreen(mod, pt.x, pt.y);
      const spLine = this.dataToScreen(mod, pt.x, predY);
      const isAbove = pt.y > predY;

      ctx.save();
      ctx.strokeStyle = isAbove ? 'rgba(251, 191, 36, 0.65)' : 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(spPt.x, spPt.y);
      ctx.lineTo(spLine.x, spLine.y);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Crisp forecast confidence band around the fitted line
    const yStart = slope * mod.xMin + intercept;
    const yEnd = slope * mod.xMax + intercept;
    const pStart = this.dataToScreen(mod, mod.xMin, yStart);
    const pEnd = this.dataToScreen(mod, mod.xMax, yEnd);
    const bandPx = 16;

    ctx.save();
    ctx.fillStyle = isBalanced ? 'rgba(34, 243, 255, 0.14)' : 'rgba(56, 189, 248, 0.09)';
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y - bandPx);
    ctx.lineTo(pEnd.x, pEnd.y - bandPx);
    ctx.lineTo(pEnd.x, pEnd.y + bandPx);
    ctx.lineTo(pStart.x, pStart.y + bandPx);
    ctx.closePath();
    ctx.fill();

    // 3. Glowing main trendline
    ctx.strokeStyle = isBalanced ? '#22f3ff' : '#38bdf8';
    ctx.lineWidth = isBalanced ? 3.2 : 2.6;
    ctx.shadowColor = isBalanced ? '#22f3ff' : '#38bdf8';
    ctx.shadowBlur = isBalanced ? 16 : 8;
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawTrendlineHandle(
    ctx: CanvasRenderingContext2D,
    mod: ScatterModule,
    dx: number,
    dy: number,
    label: string,
    isActive: boolean,
    isHovered: boolean
  ): void {
    const sp = this.dataToScreen(mod, dx, dy);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4.5);
    const r = isActive ? 16 : isHovered ? 15 : 13;

    ctx.save();
    // Outer beckoning ring
    ctx.strokeStyle = isActive ? '#67f9ff' : 'rgba(34, 243, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r + 6 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();

    // Core glowing handle
    ctx.fillStyle = isActive ? '#22f3ff' : '#083a47';
    ctx.strokeStyle = '#67f9ff';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = '#22f3ff';
    ctx.shadowBlur = isActive ? 22 : 14;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    ctx.font = '700 11px "Space Mono", monospace';
    ctx.fillStyle = isActive ? '#03161c' : '#e0fffe';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, sp.x, sp.y + 0.5);
    ctx.restore();
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number
  ): void {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }
}
