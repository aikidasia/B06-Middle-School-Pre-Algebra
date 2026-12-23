import { WORLD_HEIGHT, WORLD_WIDTH } from './districts';
import type { CitySimulation } from './simulation';
import type { AngleArcDef, Point2D, RoadDef, SignalChallenge, SignalStatus } from './types';

export interface ViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  cssWidth: number;
  cssHeight: number;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export class CityRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  transform: ViewportTransform = {
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    cssWidth: 1280,
    cssHeight: 720,
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;
  }

  resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(320, window.innerWidth);
    const h = Math.max(240, window.innerHeight);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.transform.cssWidth = w;
    this.transform.cssHeight = h;
  }

  private updateTransform(dockVisible: boolean): void {
    const w = this.transform.cssWidth;
    const h = this.transform.cssHeight;
    const topSafe = h < 500 ? 60 : 78;
    const bottomSafe = dockVisible ? (h < 500 ? 150 : 186) : 72;
    const sideSafe = 16;

    const availW = Math.max(240, w - sideSafe * 2);
    const availH = Math.max(180, h - topSafe - bottomSafe);

    const scale = Math.min(availW / WORLD_WIDTH, availH / WORLD_HEIGHT);
    this.transform.scale = scale;
    this.transform.offsetX = (w - WORLD_WIDTH * scale) * 0.5;
    this.transform.offsetY = topSafe + (availH - WORLD_HEIGHT * scale) * 0.5;
  }

  screenToWorld(clientX: number, clientY: number): Point2D {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.transform.offsetX) / this.transform.scale,
      y: (sy - this.transform.offsetY) / this.transform.scale,
    };
  }

  hitTestChallenge(sim: CitySimulation, clientX: number, clientY: number): SignalChallenge | null {
    const pt = this.screenToWorld(clientX, clientY);
    let best: SignalChallenge | null = null;
    let bestDist = 74; // Generous tap radius in world units

    for (const ch of sim.district.challenges) {
      if (sim.statuses.get(ch.id) === 'synced') continue;
      // Test both intersection hub and target arc bisector badge center
      const dHub = Math.hypot(pt.x - ch.intersection.x, pt.y - ch.intersection.y);
      const midRad = degToRad((ch.targetArc.startDeg + ch.targetArc.endDeg) * 0.5);
      const bx = ch.targetArc.cx + Math.cos(midRad) * (ch.targetArc.radius + 26);
      const by = ch.targetArc.cy + Math.sin(midRad) * (ch.targetArc.radius + 26);
      const dBadge = Math.hypot(pt.x - bx, pt.y - by);
      const d = Math.min(dHub, dBadge);
      if (d < bestDist) {
        bestDist = d;
        best = ch;
      }
    }
    return best;
  }

  render(sim: CitySimulation, dockVisible: boolean): void {
    this.updateTransform(dockVisible);
    const ctx = this.ctx;
    const { cssWidth: w, cssHeight: h, scale, offsetX, offsetY } = this.transform;

    // 1. Deep slate background
    ctx.fillStyle = '#090e18';
    ctx.fillRect(0, 0, w, h);

    // Subtle full-screen architectural blueprint grid
    this.drawBlueprintGrid(ctx, w, h);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // 2. Decorative city blocks & park plazas
    this.drawCityBlocks(ctx, sim);

    // 3. Highlighted triangle interior (if active challenge has one)
    const active = sim.activeChallenge;
    if (active?.highlightTriangle) {
      this.drawTriangleHighlight(ctx, active.highlightTriangle, sim.elapsed);
    }

    // 4. Roads (parallel boulevards, base avenues, diagonal transversals)
    for (const road of sim.district.roads) {
      this.drawRoad(ctx, road, sim.elapsed);
    }

    // 5. Dashed visual-proof connector for active challenge
    if (active?.pairConnector) {
      this.drawPairConnector(ctx, active.pairConnector[0], active.pairConnector[1], sim.elapsed);
    }

    // 6. Expanding Green-Wave / Gridlock pulse waves
    for (const p of sim.pulses) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = p.alpha * 0.85;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.restore();
    }

    // 7. Tiny animated streetcars
    this.drawStreetcars(ctx, sim);

    // 8. Intersection signal hubs
    for (const ch of sim.district.challenges) {
      const status = sim.statuses.get(ch.id) ?? 'pending';
      const isSelected = sim.activeChallengeId === ch.id;
      const isHovered = sim.hoveredChallengeId === ch.id;
      this.drawIntersectionSignal(ctx, ch, status, isSelected, isHovered, sim.elapsed);
    }

    // 9. Glowing angle arcs (inactive dimmed slightly, active crisp & vivid on top)
    const activeArcs: AngleArcDef[] = active ? [...active.givenArcs, active.targetArc] : [];
    const overlapsActive = (arc: AngleArcDef): boolean =>
      activeArcs.some(
        (a) =>
          Math.hypot(a.cx - arc.cx, a.cy - arc.cy) < 12 &&
          a.startDeg < arc.endDeg &&
          arc.startDeg < a.endDeg
      );

    for (const ch of sim.district.challenges) {
      if (sim.activeChallengeId === ch.id) continue;
      const status = sim.statuses.get(ch.id) ?? 'pending';
      if (overlapsActive(ch.targetArc)) continue;
      if (status === 'synced') {
        this.drawAngleArc(
          ctx,
          { ...ch.targetArc, label: ch.solvedLabel },
          'synced',
          false,
          sim.elapsed
        );
      } else {
        this.drawAngleArc(
          ctx,
          ch.targetArc,
          status === 'jammed' ? 'jammed' : 'target',
          false,
          sim.elapsed
        );
      }
    }

    if (active) {
      const status = sim.statuses.get(active.id) ?? 'pending';
      for (const arc of active.givenArcs) {
        this.drawAngleArc(ctx, arc, 'given', true, sim.elapsed);
      }
      this.drawAngleArc(
        ctx,
        active.targetArc,
        status === 'jammed' ? 'jammed' : 'target',
        true,
        sim.elapsed
      );
    }

    // 10. Floating callouts (+points / GRIDLOCK JAM!)
    for (const c of sim.callouts) {
      ctx.save();
      ctx.globalAlpha = c.alpha;
      ctx.font = '700 18px "Space Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.9)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }

    ctx.restore();
  }

  private drawBlueprintGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    const step = 44;
    ctx.beginPath();
    for (let x = 0; x < w; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
    }
    for (let y = 0; y < h; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
    }
    ctx.stroke();

    // Soft edge vignette
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.28, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    grad.addColorStop(0, 'rgba(9, 14, 24, 0)');
    grad.addColorStop(1, 'rgba(4, 7, 13, 0.62)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private drawCityBlocks(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    ctx.save();
    // Subtle outer city-map border frame
    ctx.fillStyle = 'rgba(14, 22, 38, 0.72)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, 44, 24, WORLD_WIDTH - 88, WORLD_HEIGHT - 48, 18);
    ctx.fill();
    ctx.stroke();

    // Minimalist architectural block parcels
    ctx.fillStyle = 'rgba(20, 31, 52, 0.55)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    const blocks = [
      { x: 96, y: 58, w: 180, h: 74 },
      { x: 924, y: 58, w: 175, h: 74 },
      { x: 96, y: 564, w: 195, h: 76 },
      { x: 908, y: 564, w: 190, h: 76 },
    ];
    for (const b of blocks) {
      this.roundRect(ctx, b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.stroke();
    }

    // Minimalist emerald park plazas
    for (const park of sim.district.parks) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.09)';
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.lineWidth = 1.25;
      this.roundRect(ctx, park.x, park.y, park.w, park.h, 12);
      ctx.fill();
      ctx.stroke();

      // Tiny minimalist tree circles inside the park
      ctx.fillStyle = 'rgba(52, 211, 153, 0.28)';
      const cols = 3;
      const rows = 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const tx = park.x + ((c + 1) / (cols + 1)) * park.w;
          const ty = park.y + ((r + 1) / (rows + 1)) * park.h;
          ctx.beginPath();
          ctx.arc(tx, ty, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawTriangleHighlight(ctx: CanvasRenderingContext2D, pts: Point2D[], elapsed: number): void {
    if (pts.length < 3) return;
    ctx.save();
    const pulse = 0.09 + 0.04 * Math.sin(elapsed * 3.2);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fillStyle = `rgba(167, 139, 250, ${pulse})`;
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.stroke();
    ctx.restore();
  }

  private drawRoad(ctx: CanvasRenderingContext2D, road: RoadDef, elapsed: number): void {
    const isParallel = road.kind === 'parallel';
    const isTransversal = road.kind === 'transversal';
    const roadWidth = isParallel ? 32 : 28;
    const edgeColor = isTransversal ? '#f59e0b' : '#38bdf8';
    const glowColor = isTransversal ? 'rgba(245, 158, 11, 0.25)' : 'rgba(56, 189, 248, 0.28)';

    const dx = road.p2.x - road.p1.x;
    const dy = road.p2.y - road.p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const angle = Math.atan2(dy, dx);

    ctx.save();
    // Soft outer road glow
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = roadWidth + 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(road.p1.x, road.p1.y);
    ctx.lineTo(road.p2.x, road.p2.y);
    ctx.stroke();

    // Asphalt bed
    ctx.strokeStyle = '#151f32';
    ctx.lineWidth = roadWidth;
    ctx.beginPath();
    ctx.moveTo(road.p1.x, road.p1.y);
    ctx.lineTo(road.p2.x, road.p2.y);
    ctx.stroke();

    // Glowing lane rails on both edges
    const half = roadWidth * 0.5 - 1;
    ctx.strokeStyle = edgeColor;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(road.p1.x + nx * half, road.p1.y + ny * half);
    ctx.lineTo(road.p2.x + nx * half, road.p2.y + ny * half);
    ctx.moveTo(road.p1.x - nx * half, road.p1.y - ny * half);
    ctx.lineTo(road.p2.x - nx * half, road.p2.y - ny * half);
    ctx.stroke();

    // Dashed center lane marking
    ctx.globalAlpha = 0.45;
    ctx.strokeStyle = isTransversal ? '#fde68a' : '#bae6fd';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([12, 12]);
    ctx.lineDashOffset = -elapsed * 18 * (road.flowDir ?? 1);
    ctx.beginPath();
    ctx.moveTo(road.p1.x, road.p1.y);
    ctx.lineTo(road.p2.x, road.p2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Parallel-line chevron markers (>>) so Grade 8 students see l1 || l2 immediately
    if (isParallel && road.parallelMarkers) {
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const t of road.parallelMarkers) {
        const mx = road.p1.x + dx * t;
        const my = road.p1.y + dy * t;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(angle);
        for (const shift of [-5, 4]) {
          ctx.beginPath();
          ctx.moveTo(shift - 5, -7);
          ctx.lineTo(shift + 3, 0);
          ctx.lineTo(shift - 5, 7);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Crisp street name label near road start (always oriented right-side up)
    ctx.globalAlpha = 0.92;
    const labelT = isTransversal ? 0.09 : 0.07;
    const lx = road.p1.x + dx * labelT;
    const ly = road.p1.y + dy * labelT;
    let textAngle = isTransversal ? angle : 0;
    if (textAngle > Math.PI * 0.5) textAngle -= Math.PI;
    if (textAngle < -Math.PI * 0.5) textAngle += Math.PI;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(textAngle);
    ctx.font = '700 12px "Chakra Petch", sans-serif';
    const textW = ctx.measureText(road.name).width;
    ctx.fillStyle = 'rgba(9, 14, 24, 0.88)';
    ctx.strokeStyle = isTransversal ? 'rgba(245, 158, 11, 0.55)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1;
    this.roundRect(ctx, -textW * 0.5 - 8, -28, textW + 16, 19, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isTransversal ? '#fde68a' : '#bae6fd';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(road.name, 0, -18.5);
    ctx.restore();

    ctx.restore();
  }

  private drawPairConnector(ctx: CanvasRenderingContext2D, a: Point2D, b: Point2D, elapsed: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -elapsed * 24;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawStreetcars(ctx: CanvasRenderingContext2D, sim: CitySimulation): void {
    for (const car of sim.streetcars) {
      const road = sim.district.roads.find((r) => r.id === car.roadId);
      if (!road) continue;
      const dx = road.p2.x - road.p1.x;
      const dy = road.p2.y - road.p1.y;
      const len = Math.hypot(dx, dy) || 1;
      const ux = (dx / len) * car.dir;
      const uy = (dy / len) * car.dir;
      // Offset car slightly to right-hand lane
      const rx = -uy * 6.5;
      const ry = ux * 6.5;

      const x = road.p1.x + dx * car.t + rx;
      const y = road.p1.y + dy * car.t + ry;
      const angle = Math.atan2(uy, ux);

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);

      // Emerald speed-boost trail during Green-Wave Corridor
      if (car.boostTimer > 0 && !car.stopped) {
        const trailGrad = ctx.createLinearGradient(-car.length * 0.5, 0, -car.length * 1.9, 0);
        trailGrad.addColorStop(0, 'rgba(16, 185, 129, 0.65)');
        trailGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
        ctx.fillStyle = trailGrad;
        ctx.fillRect(-car.length * 1.9, -4, car.length * 1.4, 8);
      }

      // Warm headlight cone ahead
      const headGrad = ctx.createLinearGradient(car.length * 0.5, 0, car.length * 0.5 + 32, 0);
      headGrad.addColorStop(0, 'rgba(254, 249, 195, 0.45)');
      headGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = headGrad;
      ctx.beginPath();
      ctx.moveTo(car.length * 0.45, -4);
      ctx.lineTo(car.length * 0.5 + 32, -11);
      ctx.lineTo(car.length * 0.5 + 32, 11);
      ctx.lineTo(car.length * 0.45, 4);
      ctx.closePath();
      ctx.fill();

      // Streetcar body
      ctx.fillStyle = car.color;
      ctx.strokeStyle = '#090e18';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, -car.length * 0.5, -5.5, car.length, 11, 4);
      ctx.fill();
      ctx.stroke();

      // Roof window / pantograph detail
      ctx.fillStyle = 'rgba(9, 14, 24, 0.55)';
      ctx.fillRect(-car.length * 0.28, -3, car.length * 0.56, 6);

      // Headlights
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(car.length * 0.44, -4, 2.5, 2.5);
      ctx.fillRect(car.length * 0.44, 1.5, 2.5, 2.5);

      // Taillights / bright brake glow when queuing or jammed
      ctx.fillStyle = car.braking ? '#ff2d55' : '#ef4444';
      if (car.braking) {
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 10;
      }
      ctx.fillRect(-car.length * 0.52, -4, 2.5, 2.5);
      ctx.fillRect(-car.length * 0.52, 1.5, 2.5, 2.5);

      ctx.restore();
    }
  }

  private drawIntersectionSignal(
    ctx: CanvasRenderingContext2D,
    ch: SignalChallenge,
    status: SignalStatus,
    isSelected: boolean,
    isHovered: boolean,
    elapsed: number
  ): void {
    const { x, y } = ch.intersection;
    ctx.save();

    const color =
      status === 'synced' ? '#10b981' : status === 'jammed' ? '#f43f5e' : '#f59e0b';

    // Pulsing beacon ring for pending/jammed/selected signals
    if (status !== 'synced' || isSelected) {
      const pulseSpeed = status === 'jammed' ? 7 : 3.2;
      const r = 18 + Math.sin(elapsed * pulseSpeed) * 4.5 + (isHovered ? 3 : 0);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = isSelected ? '#38bdf8' : color;
      ctx.globalAlpha = status === 'jammed' ? 0.9 : 0.65;
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.stroke();
    }

    // Center traffic signal disc
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1322';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = isSelected ? '#38bdf8' : color;
    ctx.stroke();

    // Inner glowing signal lamp
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    ctx.fill();

    ctx.restore();
  }

  private drawAngleArc(
    ctx: CanvasRenderingContext2D,
    arc: AngleArcDef,
    mode: 'given' | 'target' | 'synced' | 'jammed',
    emphasized: boolean,
    elapsed: number
  ): void {
    const startRad = degToRad(arc.startDeg);
    const endRad = degToRad(arc.endDeg);
    const midRad = degToRad((arc.startDeg + arc.endDeg) * 0.5);

    const strokeColor =
      mode === 'given'
        ? '#38bdf8'
        : mode === 'synced'
          ? '#10b981'
          : mode === 'jammed'
            ? '#f43f5e'
            : '#a78bfa';

    const fillAlpha =
      mode === 'target'
        ? emphasized
          ? 0.28 + 0.08 * Math.sin(elapsed * 4.5)
          : 0.16
        : mode === 'jammed'
          ? 0.3 + 0.12 * Math.sin(elapsed * 8)
          : mode === 'synced'
            ? 0.18
            : 0.2;

    ctx.save();
    // Wedge fill
    ctx.beginPath();
    ctx.moveTo(arc.cx, arc.cy);
    ctx.arc(arc.cx, arc.cy, arc.radius, startRad, endRad, false);
    ctx.closePath();
    ctx.fillStyle = strokeColor;
    ctx.globalAlpha = fillAlpha;
    ctx.fill();

    // Glowing outer arc stroke
    ctx.beginPath();
    ctx.arc(arc.cx, arc.cy, arc.radius, startRad, endRad, false);
    ctx.strokeStyle = strokeColor;
    ctx.globalAlpha = emphasized ? 1 : 0.72;
    ctx.lineWidth = emphasized ? 3.5 : 2.5;
    ctx.shadowColor = strokeColor;
    ctx.shadowBlur = emphasized ? 12 : 6;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Crisp degree/expression pill badge along bisector
    const badgeDist = arc.radius + (arc.label.length > 4 ? 32 : 24);
    const bx = arc.cx + Math.cos(midRad) * badgeDist;
    const by = arc.cy + Math.sin(midRad) * badgeDist;

    ctx.globalAlpha = emphasized ? 1 : 0.88;
    ctx.font = '700 14px "Space Mono", monospace';
    const textW = ctx.measureText(arc.label).width;
    const pillW = Math.max(36, textW + 16);
    const pillH = 26;

    ctx.fillStyle = mode === 'jammed' ? 'rgba(136, 19, 55, 0.95)' : 'rgba(9, 14, 24, 0.94)';
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = emphasized ? 2 : 1.5;
    this.roundRect(ctx, bx - pillW * 0.5, by - pillH * 0.5, pillW, pillH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = mode === 'given' ? '#e0f2fe' : mode === 'synced' ? '#a7f3d0' : '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(arc.label, bx, by + 0.5);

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
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
