import { GRID_MAX, GRID_MIN, getCentroid, getCommandAccentColor } from './math';
import type {
  PlaybackStatus,
  Point,
  SparkParticle,
  StepGhost,
  TrailGhost,
  TransformCommand,
} from './types';

export interface RenderState {
  time: number;
  activeVertices: Point[];
  targetVertices: Point[];
  stepGhosts: StepGhost[];
  trailGhosts: TrailGhost[];
  sparks: SparkParticle[];
  status: PlaybackStatus;
  activeCommand: TransformCommand | null;
  stepStartVertices: Point[] | null;
  stepEndVertices: Point[] | null;
  stepProgress: number;
  winTimer: number;
  missTimer: number;
  hoveredGridPoint: Point | null;
  hoveredActiveVertex: number | null;
  hoveredTargetVertex: number | null;
  showAllTargetCoords: boolean;
  isTitleDemo: boolean;
}

export class StageRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private width = 600;
  private height = 600;
  private dpr = 1;

  // Grid pixel geometry
  private originX = 300;
  private originY = 300;
  private cellSize = 30;
  private gridLeft = 60;
  private gridTop = 60;
  private gridSize = 480;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = ctx;
  }

  resize(cssWidth: number, cssHeight: number): void {
    const w = Math.max(240, Math.floor(cssWidth));
    const h = Math.max(240, Math.floor(cssHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    // Fit a square 16x16 coordinate grid with comfortable axis label padding
    const pad = Math.max(26, Math.min(44, Math.min(w, h) * 0.065));
    const avail = Math.max(160, Math.min(w, h) - pad * 2);
    this.cellSize = avail / (GRID_MAX - GRID_MIN);
    this.gridSize = this.cellSize * (GRID_MAX - GRID_MIN);
    this.gridLeft = (w - this.gridSize) * 0.5;
    this.gridTop = (h - this.gridSize) * 0.5;
    this.originX = this.gridLeft + (0 - GRID_MIN) * this.cellSize;
    this.originY = this.gridTop + (GRID_MAX - 0) * this.cellSize;
  }

  gridToScreen(p: Point): Point {
    return {
      x: this.originX + p.x * this.cellSize,
      y: this.originY - p.y * this.cellSize,
    };
  }

  screenToGrid(clientX: number, clientY: number): Point | null {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const gx = Math.round((x - this.originX) / this.cellSize);
    const gy = Math.round((this.originY - y) / this.cellSize);
    if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) {
      return null;
    }
    return { x: gx, y: gy };
  }

  findNearestVertex(
    clientX: number,
    clientY: number,
    vertices: Point[],
    maxDistPx = 22
  ): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    let bestIdx: number | null = null;
    let bestD = maxDistPx * maxDistPx;
    for (let i = 0; i < vertices.length; i++) {
      const sp = this.gridToScreen(vertices[i]);
      const dx = sp.x - px;
      const dy = sp.y - py;
      const d2 = dx * dx + dy * dy;
      if (d2 <= bestD) {
        bestD = d2;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Subtle camera shake on miss
    if (state.missTimer > 0) {
      const mag = Math.min(1, state.missTimer / 0.35) * 5;
      const sx = Math.sin(state.time * 65) * mag;
      const sy = Math.cos(state.time * 55) * mag * 0.6;
      ctx.translate(sx, sy);
    }

    this.drawBackdrop(ctx, state.time);
    this.drawFloorTiles(ctx, state.time);
    this.drawGridAndAxes(ctx, state.time);

    // Active transformation guide (mirror axis, rotation arcs, translation arrow)
    if (state.status === 'playing' && state.activeCommand && state.stepStartVertices && state.stepEndVertices) {
      this.drawTransformGuide(
        ctx,
        state.activeCommand,
        state.stepStartVertices,
        state.stepEndVertices,
        state.time
      );
    }

    // Target silhouette
    this.drawTargetPolygon(ctx, state);

    // Persistent intermediate step ghosts
    for (const ghost of state.stepGhosts) {
      this.drawStepGhost(ctx, ghost);
    }

    // Fading motion trail ghosts
    for (const trail of state.trailGhosts) {
      this.drawTrailGhost(ctx, trail);
    }

    // Active light-polygon
    this.drawActivePolygon(ctx, state);

    // Hovered grid crosshair readout (when not hovering a vertex)
    if (
      !state.isTitleDemo &&
      state.hoveredGridPoint &&
      state.hoveredActiveVertex === null &&
      state.hoveredTargetVertex === null
    ) {
      this.drawHoverGridCursor(ctx, state.hoveredGridPoint);
    }

    // Stage spotlight celebration beams + sparks on win
    if (state.status === 'won' || state.winTimer > 0) {
      this.drawWinSpotlights(ctx, state.activeVertices, state.time, state.winTimer);
    }
    if (state.sparks.length > 0) {
      this.drawSparks(ctx, state.sparks);
    }

    ctx.restore();
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, time: number): void {
    const grad = ctx.createRadialGradient(
      this.originX,
      this.originY,
      this.gridSize * 0.08,
      this.originX,
      this.originY,
      Math.max(this.width, this.height) * 0.78
    );
    grad.addColorStop(0, '#101531');
    grad.addColorStop(0.55, '#090c1d');
    grad.addColorStop(1, '#04050d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle ambient stage glow pulse behind the floor
    const pulse = 0.06 + 0.03 * Math.sin(time * 2.2);
    const glow = ctx.createRadialGradient(
      this.originX,
      this.originY,
      10,
      this.originX,
      this.originY,
      this.gridSize * 0.65
    );
    glow.addColorStop(0, `rgba(0, 245, 255, ${pulse})`);
    glow.addColorStop(0.6, `rgba(255, 43, 214, ${pulse * 0.45})`);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  private drawFloorTiles(ctx: CanvasRenderingContext2D, time: number): void {
    // Stage floor base plate
    ctx.save();
    ctx.fillStyle = 'rgba(8, 12, 28, 0.85)';
    ctx.fillRect(this.gridLeft, this.gridTop, this.gridSize, this.gridSize);

    // Subtle neon dance-floor checkerboard tiles with gentle harmonic shimmer
    const beat = 0.5 + 0.5 * Math.sin(time * 3.8);
    for (let gx = GRID_MIN; gx < GRID_MAX; gx++) {
      for (let gy = GRID_MIN; gy < GRID_MAX; gy++) {
        const isEven = (gx + gy) % 2 === 0;
        const sx = this.originX + gx * this.cellSize;
        const sy = this.originY - (gy + 1) * this.cellSize;
        const dist = Math.hypot(gx + 0.5, gy + 0.5) / 11.5;
        if (isEven) {
          const alpha = 0.055 + (1 - dist) * 0.03 * beat;
          ctx.fillStyle = `rgba(60, 125, 255, ${alpha.toFixed(3)})`;
          ctx.fillRect(sx + 1, sy + 1, this.cellSize - 2, this.cellSize - 2);
        } else {
          ctx.fillStyle = 'rgba(18, 22, 48, 0.25)';
          ctx.fillRect(sx + 1, sy + 1, this.cellSize - 2, this.cellSize - 2);
        }
      }
    }

    // Subtle quadrant watermarks
    const qFont = Math.max(13, Math.floor(this.cellSize * 0.62));
    ctx.font = `700 ${qFont}px "Audiowide", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(120, 180, 255, 0.09)';
    const qOffset = 6.2;
    const quads: [string, number, number][] = [
      ['Q I', qOffset, qOffset],
      ['Q II', -qOffset, qOffset],
      ['Q III', -qOffset, -qOffset],
      ['Q IV', qOffset, -qOffset],
    ];
    for (const [label, qx, qy] of quads) {
      const pt = this.gridToScreen({ x: qx, y: qy });
      ctx.fillText(label, pt.x, pt.y);
    }

    // Outer neon stage frame border
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(this.gridLeft, this.gridTop, this.gridSize, this.gridSize);
    ctx.restore();
  }

  private drawGridAndAxes(ctx: CanvasRenderingContext2D, time: number): void {
    ctx.save();

    // Grid lines
    for (let i = GRID_MIN; i <= GRID_MAX; i++) {
      if (i === 0) continue;
      const isMajor = i % 2 === 0;
      const vx = this.originX + i * this.cellSize;
      const hy = this.originY - i * this.cellSize;

      ctx.strokeStyle = isMajor
        ? 'rgba(0, 245, 255, 0.16)'
        : 'rgba(110, 140, 210, 0.09)';
      ctx.lineWidth = isMajor ? 1 : 0.75;

      ctx.beginPath();
      ctx.moveTo(vx, this.gridTop);
      ctx.lineTo(vx, this.gridTop + this.gridSize);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(this.gridLeft, hy);
      ctx.lineTo(this.gridLeft + this.gridSize, hy);
      ctx.stroke();
    }

    // Glowing X and Y axes
    ctx.shadowColor = 'rgba(0, 245, 255, 0.65)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(140, 245, 255, 0.85)';
    ctx.lineWidth = 2;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(this.gridLeft - 6, this.originY);
    ctx.lineTo(this.gridLeft + this.gridSize + 6, this.originY);
    ctx.stroke();

    // Y-axis
    ctx.beginPath();
    ctx.moveTo(this.originX, this.gridTop - 6);
    ctx.lineTo(this.originX, this.gridTop + this.gridSize + 6);
    ctx.stroke();

    ctx.shadowBlur = 0;

    // Axis arrowheads
    const arrow = 6;
    ctx.fillStyle = '#8cf5ff';
    // +X
    ctx.beginPath();
    ctx.moveTo(this.gridLeft + this.gridSize + 10, this.originY);
    ctx.lineTo(this.gridLeft + this.gridSize + 2, this.originY - arrow * 0.65);
    ctx.lineTo(this.gridLeft + this.gridSize + 2, this.originY + arrow * 0.65);
    ctx.closePath();
    ctx.fill();
    // +Y
    ctx.beginPath();
    ctx.moveTo(this.originX, this.gridTop - 10);
    ctx.lineTo(this.originX - arrow * 0.65, this.gridTop - 2);
    ctx.lineTo(this.originX + arrow * 0.65, this.gridTop - 2);
    ctx.closePath();
    ctx.fill();

    // Axis letter labels
    const axisLabelSize = Math.max(11, Math.min(14, Math.floor(this.cellSize * 0.44)));
    ctx.font = `700 ${axisLabelSize}px "Audiowide", sans-serif`;
    ctx.fillStyle = '#00f5ff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('X', this.gridLeft + this.gridSize + 13, this.originY);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Y', this.originX, this.gridTop - 12);

    // Tick numbers along outer edges & axes
    const tickFont = Math.max(9, Math.min(11, Math.floor(this.cellSize * 0.34)));
    ctx.font = `700 ${tickFont}px "SpaceMono", monospace`;
    ctx.fillStyle = 'rgba(185, 215, 255, 0.72)';
    const step = this.cellSize < 18 ? 4 : 2;
    for (let i = GRID_MIN; i <= GRID_MAX; i += step) {
      if (i === 0) continue;
      const vx = this.originX + i * this.cellSize;
      const hy = this.originY - i * this.cellSize;

      // X ticks just below X-axis
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i), vx, this.originY + 5);

      // Y ticks just left of Y-axis
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), this.originX - 6, hy);
    }

    // Highlighted Origin (0, 0) beacon
    const pulseR = 5 + Math.sin(time * 4.5) * 1.6;
    ctx.beginPath();
    ctx.arc(this.originX, this.originY, pulseR + 3, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(this.originX, this.originY, 3.8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd166';
    ctx.fill();

    ctx.font = `700 ${tickFont}px "SpaceMono", monospace`;
    ctx.fillStyle = 'rgba(255, 209, 102, 0.9)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('(0,0)', this.originX - 6, this.originY + 5);

    ctx.restore();
  }

  private drawTransformGuide(
    ctx: CanvasRenderingContext2D,
    cmd: TransformCommand,
    startVerts: Point[],
    endVerts: Point[],
    time: number
  ): void {
    ctx.save();
    if (cmd.type === 'translate') {
      const c1 = this.gridToScreen(getCentroid(startVerts));
      const c2 = this.gridToScreen(getCentroid(endVerts));
      ctx.strokeStyle = 'rgba(0, 245, 255, 0.7)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Arrowhead at destination centroid
      const angle = Math.atan2(c2.y - c1.y, c2.x - c1.x);
      const len = 10;
      ctx.fillStyle = '#00f5ff';
      ctx.beginPath();
      ctx.moveTo(c2.x, c2.y);
      ctx.lineTo(c2.x - len * Math.cos(angle - 0.45), c2.y - len * Math.sin(angle - 0.45));
      ctx.lineTo(c2.x - len * Math.cos(angle + 0.45), c2.y - len * Math.sin(angle + 0.45));
      ctx.closePath();
      ctx.fill();
    } else if (cmd.type === 'reflect') {
      const glow = 0.75 + 0.25 * Math.sin(time * 12);
      ctx.shadowColor = '#ff2bd6';
      ctx.shadowBlur = 18;
      ctx.strokeStyle = `rgba(255, 43, 214, ${glow})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      if (cmd.axis === 'x') {
        ctx.moveTo(this.gridLeft, this.originY);
        ctx.lineTo(this.gridLeft + this.gridSize, this.originY);
      } else {
        ctx.moveTo(this.originX, this.gridTop);
        ctx.lineTo(this.originX, this.gridTop + this.gridSize);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else if (cmd.type === 'rotate') {
      // Glowing origin pivot + orbit arcs for each vertex
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.32)';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 4]);
      for (const p of startVerts) {
        const sp = this.gridToScreen(p);
        const r = Math.hypot(sp.x - this.originX, sp.y - this.originY);
        if (r < 2) continue;
        const startAng = Math.atan2(sp.y - this.originY, sp.x - this.originX);
        // Canvas Y is inverted, so CCW math angle = negative canvas angle
        const endAng = startAng - (cmd.angle * Math.PI) / 180;
        const anticlockwise = cmd.angle > 0;
        ctx.beginPath();
        ctx.arc(this.originX, this.originY, r, startAng, endAng, anticlockwise);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Pivot pulse ring
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 14;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(this.originX, this.originY, 11 + Math.sin(time * 10) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  private drawTargetPolygon(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const verts = state.targetVertices;
    if (verts.length < 3) return;
    const pts = verts.map((v) => this.gridToScreen(v));
    const pulse = 0.65 + 0.35 * Math.sin(state.time * 3.6);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();

    ctx.fillStyle = `rgba(180, 255, 57, ${(0.09 + 0.05 * pulse).toFixed(3)})`;
    ctx.fill();

    ctx.shadowColor = 'rgba(180, 255, 57, 0.75)';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = `rgba(180, 255, 57, ${(0.72 + 0.25 * pulse).toFixed(3)})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.lineDashOffset = -state.time * 18;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.shadowBlur = 0;

    // Docking corner beacons
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const isHovered = state.hoveredTargetVertex === i;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isHovered ? 6.5 : 4.2, 0, Math.PI * 2);
      ctx.strokeStyle = '#b4ff39';
      ctx.lineWidth = isHovered ? 2.4 : 1.6;
      ctx.stroke();

      if (i === 0) {
        // Subtle leader corner ring so orientation is readable
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8.5, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(180, 255, 57, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }

    // Target label pill on hovered vertex or when target coords toggled
    if (!state.isTitleDemo) {
      const centroid = getCentroid(verts);
      if (state.hoveredTargetVertex !== null) {
        const idx = state.hoveredTargetVertex;
        this.drawCoordBadge(
          ctx,
          verts[idx],
          centroid,
          `(${Math.round(verts[idx].x)}, ${Math.round(verts[idx].y)})`,
          '#b4ff39',
          '#0d1a06'
        );
      } else if (state.showAllTargetCoords) {
        for (let i = 0; i < verts.length; i++) {
          this.drawCoordBadge(
            ctx,
            verts[i],
            centroid,
            `(${Math.round(verts[i].x)}, ${Math.round(verts[i].y)})`,
            '#b4ff39',
            '#0d1a06'
          );
        }
      }
    }

    ctx.restore();
  }

  private drawStepGhost(ctx: CanvasRenderingContext2D, ghost: StepGhost): void {
    const pts = ghost.vertices.map((v) => this.gridToScreen(v));
    if (pts.length < 3) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();

    ctx.fillStyle = 'rgba(255, 43, 214, 0.08)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 43, 214, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    const c = this.gridToScreen(getCentroid(ghost.vertices));
    ctx.font = '700 10px "ChakraPetch", sans-serif';
    ctx.fillStyle = 'rgba(255, 160, 238, 0.8)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ghost.label, c.x, c.y);
    ctx.restore();
  }

  private drawTrailGhost(ctx: CanvasRenderingContext2D, trail: TrailGhost): void {
    const pts = trail.vertices.map((v) => this.gridToScreen(v));
    if (pts.length < 3) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(0.65, trail.alpha));
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();

    ctx.strokeStyle = trail.color;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = trail.color;
    ctx.globalAlpha = Math.max(0, Math.min(0.12, trail.alpha * 0.25));
    ctx.fill();
    ctx.restore();
  }

  private drawActivePolygon(ctx: CanvasRenderingContext2D, state: RenderState): void {
    const verts = state.activeVertices;
    if (verts.length < 3) return;
    const pts = verts.map((v) => this.gridToScreen(v));

    let mainColor = '#00f5ff';
    let fillRgba = 'rgba(0, 245, 255, 0.20)';
    if (state.status === 'won') {
      mainColor = '#b4ff39';
      fillRgba = 'rgba(180, 255, 57, 0.30)';
    } else if (state.status === 'missed') {
      mainColor = '#ff2bd6';
      fillRgba = 'rgba(255, 43, 214, 0.24)';
    } else if (state.status === 'playing' && state.activeCommand) {
      mainColor = getCommandAccentColor(state.activeCommand);
    }

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();

    // Inner robotic glow fill
    ctx.fillStyle = fillRgba;
    ctx.fill();

    // Outer neon frame bloom
    ctx.shadowColor = mainColor;
    ctx.shadowBlur = state.status === 'won' ? 22 : 14;
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Crisp white inner core wire
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Robotic vertex nodes
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const isLeader = i === 0;
      const isHovered = state.hoveredActiveVertex === i;

      if (isLeader) {
        // Diamond beacon on Vertex A so orientation & flips are unmistakable
        const r = isHovered ? 7.5 : 6;
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - r);
        ctx.lineTo(p.x + r, p.y);
        ctx.lineTo(p.x, p.y + r);
        ctx.lineTo(p.x - r, p.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, isHovered ? 6 : 4.2, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Vertex coordinate badges on active polygon (cleanly offset outward from centroid)
    if (!state.isTitleDemo && state.status !== 'playing') {
      const centroid = getCentroid(verts);
      for (let i = 0; i < verts.length; i++) {
        const isHovered = state.hoveredActiveVertex === i;
        // Show all vertex coords on editing/missed/won, emphasizing hovered vertex
        const rx = Math.round(verts[i].x);
        const ry = Math.round(verts[i].y);
        const prefix = i === 0 ? 'A ' : '';
        this.drawCoordBadge(
          ctx,
          verts[i],
          centroid,
          `${prefix}(${rx},${ry})`,
          isHovered ? '#ffd166' : mainColor,
          'rgba(5, 10, 24, 0.88)',
          isHovered
        );
      }
    }

    ctx.restore();
  }

  private drawCoordBadge(
    ctx: CanvasRenderingContext2D,
    vertex: Point,
    centroid: Point,
    text: string,
    borderColor: string,
    bgColor: string,
    emphasize = false
  ): void {
    const sp = this.gridToScreen(vertex);
    const sc = this.gridToScreen(centroid);
    let dx = sp.x - sc.x;
    let dy = sp.y - sc.y;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;

    const offset = Math.max(16, Math.min(24, this.cellSize * 0.72));
    let bx = sp.x + dx * offset;
    let by = sp.y + dy * offset;

    const fontSize = emphasize ? 11 : 10;
    ctx.font = `700 ${fontSize}px "SpaceMono", monospace`;
    const tw = ctx.measureText(text).width;
    const padX = 5;
    const bw = tw + padX * 2;
    const bh = fontSize + 6;

    // Keep badge inside canvas bounds
    bx = Math.max(bw * 0.5 + 4, Math.min(this.width - bw * 0.5 - 4, bx));
    by = Math.max(bh * 0.5 + 4, Math.min(this.height - bh * 0.5 - 4, by));

    ctx.save();
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = emphasize ? 1.8 : 1.1;

    const rx = bx - bw * 0.5;
    const ry = by - bh * 0.5;
    const rad = 4;
    ctx.beginPath();
    ctx.roundRect(rx, ry, bw, bh, rad);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = emphasize ? '#ffd166' : '#f0f7ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx, by + 0.5);
    ctx.restore();
  }

  private drawHoverGridCursor(ctx: CanvasRenderingContext2D, gp: Point): void {
    const sp = this.gridToScreen(gp);
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.65)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 5.5, 0, Math.PI * 2);
    ctx.stroke();

    const text = `(${gp.x}, ${gp.y})`;
    ctx.font = '700 10px "SpaceMono", monospace';
    const tw = ctx.measureText(text).width;
    const bw = tw + 10;
    const bh = 18;
    const bx = Math.min(this.width - bw - 6, Math.max(6, sp.x + 10));
    const by = Math.max(6, sp.y - bh - 8);

    ctx.fillStyle = 'rgba(7, 11, 26, 0.9)';
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#9ff8ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + bw * 0.5, by + bh * 0.5 + 0.5);
    ctx.restore();
  }

  private drawWinSpotlights(
    ctx: CanvasRenderingContext2D,
    targetVerts: Point[],
    time: number,
    winTimer: number
  ): void {
    const c = this.gridToScreen(getCentroid(targetVerts));
    const intensity = Math.min(1, winTimer * 2.5);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const sources = [
      { x: this.gridLeft, y: 0, color: `rgba(0, 245, 255, ${(0.22 * intensity).toFixed(3)})`, sway: 18 },
      { x: this.gridLeft + this.gridSize, y: 0, color: `rgba(255, 43, 214, ${(0.22 * intensity).toFixed(3)})`, sway: -18 },
      { x: this.originX, y: 0, color: `rgba(180, 255, 57, ${(0.18 * intensity).toFixed(3)})`, sway: 10 },
    ];

    for (let i = 0; i < sources.length; i++) {
      const s = sources[i];
      const tx = c.x + Math.sin(time * 3.1 + i * 2.1) * s.sway;
      const ty = c.y + Math.cos(time * 2.4 + i) * 10;
      const spread = 68;
      const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
      grad.addColorStop(0, s.color);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx - spread, ty + 20);
      ctx.lineTo(tx + spread, ty + 20);
      ctx.closePath();
      ctx.fill();
    }

    // Glowing floor spotlight halo under docked polygon
    const halo = ctx.createRadialGradient(c.x, c.y, 4, c.x, c.y, 90);
    halo.addColorStop(0, `rgba(180, 255, 57, ${(0.35 * intensity).toFixed(3)})`);
    halo.addColorStop(0.6, `rgba(0, 245, 255, ${(0.14 * intensity).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(c.x, c.y, 90, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawSparks(ctx: CanvasRenderingContext2D, sparks: SparkParticle[]): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const sp of sparks) {
      const pt = this.gridToScreen({ x: sp.x, y: sp.y });
      const alpha = Math.max(0, sp.life / sp.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, sp.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
