import type { Beacon, ControlMode, Particle, Shockwave } from './types';
import { GRID_MAX, GRID_MIN, evaluateLine } from './math';

export interface GridRect {
  x: number;
  y: number;
  size: number;
  cell: number;
}

export interface RenderState {
  time: number;
  b: number;
  rise: number;
  run: number;
  mode: ControlMode;
  beacons: Beacon[];
  showCoords: boolean;
  isDraggingEmitter: boolean;
  isDraggingSlope: boolean;
  hoverEmitter: boolean;
  hoverSlope: boolean;
  fireFlash: number; // >0 = hit flash, <0 = miss flash
  shakeTime: number;
  allAligned: boolean;
  particles: Particle[];
  shockwaves: Shockwave[];
}

interface Star {
  nx: number;
  ny: number;
  r: number;
  phase: number;
  speed: number;
}

export class OrbitalRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private width = 1280;
  private height = 720;
  public gridRect: GridRect = { x: 80, y: 80, size: 520, cell: 32.5 };

  private bgImg: HTMLImageElement;
  private emitterImg: HTMLImageElement;
  private beaconImg: HTMLImageElement;
  private beaconLockedImg: HTMLImageElement;
  private beaconDriftImg: HTMLImageElement;
  private stars: Star[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not initialize 2D canvas context');
    this.ctx = ctx;

    this.bgImg = this.loadImage('assets/backgrounds/space_backdrop.png');
    this.emitterImg = this.loadImage('assets/sprites/satellite_emitter.png');
    this.beaconImg = this.loadImage('assets/sprites/relay_beacon.png');
    this.beaconLockedImg = this.loadImage('assets/sprites/relay_beacon_locked.png');
    this.beaconDriftImg = this.loadImage('assets/sprites/relay_beacon_drift.png');

    for (let i = 0; i < 65; i++) {
      this.stars.push({
        nx: ((i * 1973 + 311) % 1000) / 1000,
        ny: ((i * 3571 + 617) % 1000) / 1000,
        r: 0.7 + ((i * 29) % 10) * 0.14,
        phase: (i * 1.37) % (Math.PI * 2),
        speed: 0.8 + (i % 5) * 0.35,
      });
    }
  }

  private loadImage(src: string): HTMLImageElement {
    const img = new Image();
    img.src = src;
    return img;
  }

  public resize(gridSpacerEl: HTMLElement | null, hintBannerEl: HTMLElement | null): void {
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Compute exact square grid bounds inside #grid-spacer below #hint-banner
    let areaX = 18;
    let areaY = 24;
    let areaW = this.width - 36;
    let areaH = this.height - 48;

    if (gridSpacerEl) {
      const rect = gridSpacerEl.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        const hintH = hintBannerEl ? hintBannerEl.getBoundingClientRect().height + 10 : 34;
        areaX = rect.left + 12;
        areaY = rect.top + hintH;
        areaW = Math.max(200, rect.width - 24);
        areaH = Math.max(200, rect.height - hintH - 12);
      }
    }

    const pad = 18;
    const rawSize = Math.max(180, Math.min(areaW - pad * 2, areaH - pad * 2, 680));
    const span = GRID_MAX - GRID_MIN; // 16
    const cell = rawSize / span;
    const size = cell * span;

    this.gridRect = {
      x: Math.round(areaX + (areaW - size) * 0.5),
      y: Math.round(areaY + (areaH - size) * 0.5),
      size,
      cell,
    };
  }

  public gridToScreen(gx: number, gy: number): { x: number; y: number } {
    const { x, y, cell } = this.gridRect;
    return {
      x: x + (gx - GRID_MIN) * cell,
      y: y + (GRID_MAX - gy) * cell,
    };
  }

  public screenToGrid(sx: number, sy: number): { gx: number; gy: number } {
    const { x, y, cell } = this.gridRect;
    return {
      gx: GRID_MIN + (sx - x) / cell,
      gy: GRID_MAX - (sy - y) / cell,
    };
  }

  public render(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();

    // Screen micro-shake on miss/fire impact
    if (state.shakeTime > 0) {
      const mag = Math.min(6, state.shakeTime * 22);
      const ox = Math.sin(state.time * 75) * mag;
      const oy = Math.cos(state.time * 91) * mag;
      ctx.translate(ox, oy);
    }

    this.drawBackdrop(state.time);
    this.drawCoordinatePlane(state);
    this.drawDriftTracks(state);
    if (state.mode === 'dial') {
      this.drawSlopeTriangle(state);
    }
    this.drawLaserBeam(state);
    this.drawBeacons(state);
    this.drawEmitter(state);
    if (state.mode === 'dial') {
      this.drawSlopeHandle(state);
    }
    this.drawEffects(state);

    ctx.restore();
  }

  private drawBackdrop(time: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#060A14';
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.bgImg.complete && this.bgImg.naturalWidth > 0) {
      const iw = this.bgImg.naturalWidth;
      const ih = this.bgImg.naturalHeight;
      const scale = Math.max(this.width / iw, this.height / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (this.width - dw) * 0.5;
      const dy = (this.height - dh) * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.88;
      ctx.drawImage(this.bgImg, dx, dy, dw, dh);
      ctx.restore();
    }

    // Subtle twinkling stars
    ctx.save();
    for (const s of this.stars) {
      const alpha = 0.18 + 0.38 * (0.5 + 0.5 * Math.sin(time * s.speed + s.phase));
      ctx.fillStyle = `rgba(185, 238, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.nx * this.width, s.ny * this.height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawCoordinatePlane(state: RenderState): void {
    const ctx = this.ctx;
    const { x, y, size, cell } = this.gridRect;
    const pad = Math.min(18, cell * 0.55);

    // Translucent holographic plate behind grid
    ctx.save();
    ctx.fillStyle = 'rgba(7, 14, 28, 0.78)';
    ctx.strokeStyle = state.allAligned
      ? 'rgba(0, 255, 163, 0.45)'
      : 'rgba(0, 240, 255, 0.25)';
    ctx.lineWidth = 1.5;
    this.roundRect(ctx, x - pad, y - pad, size + pad * 2, size + pad * 2, 12);
    ctx.fill();
    ctx.stroke();

    // Subtle corner telemetry brackets
    const bLen = 14;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.65)';
    ctx.lineWidth = 2;
    const bx0 = x - pad;
    const by0 = y - pad;
    const bx1 = x + size + pad;
    const by1 = y + size + pad;
    const corners: Array<[number, number, number, number]> = [
      [bx0, by0, 1, 1],
      [bx1, by0, -1, 1],
      [bx0, by1, 1, -1],
      [bx1, by1, -1, -1],
    ];
    for (const [cx, cy, sx, sy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + sy * bLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + sx * bLen, cy);
      ctx.stroke();
    }

    // Lattice grid lines
    for (let i = GRID_MIN; i <= GRID_MAX; i++) {
      const px = Math.round(x + (i - GRID_MIN) * cell) + 0.5;
      const py = Math.round(y + (GRID_MAX - i) * cell) + 0.5;
      const isMajor = i % 2 === 0;

      ctx.strokeStyle = isMajor
        ? 'rgba(56, 152, 210, 0.24)'
        : 'rgba(34, 96, 148, 0.14)';
      ctx.lineWidth = 1;

      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + size);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + size, py);
      ctx.stroke();
    }

    // Subtle lattice intersection dots
    ctx.fillStyle = 'rgba(120, 220, 255, 0.2)';
    for (let gx = GRID_MIN; gx <= GRID_MAX; gx += 2) {
      for (let gy = GRID_MIN; gy <= GRID_MAX; gy += 2) {
        const pt = this.gridToScreen(gx, gy);
        ctx.fillRect(pt.x - 1, pt.y - 1, 2, 2);
      }
    }

    // Highlighted X and Y axes
    const origin = this.gridToScreen(0, 0);
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.62)';
    ctx.lineWidth = 2;
    ctx.shadowColor = 'rgba(0, 240, 255, 0.45)';
    ctx.shadowBlur = 8;

    // X-axis
    ctx.beginPath();
    ctx.moveTo(x, origin.y);
    ctx.lineTo(x + size, origin.y);
    ctx.stroke();

    // Y-axis (brighter rail since emitter slides along y-axis)
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.82)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(origin.x, y);
    ctx.lineTo(origin.x, y + size);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Axis arrowheads
    ctx.fillStyle = '#00F0FF';
    // +x arrow
    ctx.beginPath();
    ctx.moveTo(x + size + 5, origin.y);
    ctx.lineTo(x + size - 4, origin.y - 4);
    ctx.lineTo(x + size - 4, origin.y + 4);
    ctx.closePath();
    ctx.fill();
    // +y arrow
    ctx.beginPath();
    ctx.moveTo(origin.x, y - 5);
    ctx.lineTo(origin.x - 4, y + 4);
    ctx.lineTo(origin.x + 4, y + 4);
    ctx.closePath();
    ctx.fill();

    // Axis letter labels ('x' and 'y')
    const labelFontSize = Math.max(11, Math.min(14, Math.round(cell * 0.42)));
    ctx.font = `700 ${labelFontSize}px "Space Mono", monospace`;
    ctx.fillStyle = '#7DF9FF';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('x', x + size - 2, origin.y - 7);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('y', origin.x + 8, y + 2);

    // Tick marks & integer labels
    const step = cell < 21 ? 2 : 1;
    const tickFont = Math.max(9, Math.min(11, Math.round(cell * 0.34)));
    ctx.font = `700 ${tickFont}px "Space Mono", monospace`;
    ctx.fillStyle = 'rgba(170, 215, 242, 0.8)';

    for (let i = GRID_MIN; i <= GRID_MAX; i++) {
      if (i === 0) continue;
      if (i % step !== 0) continue;

      const px = x + (i - GRID_MIN) * cell;
      const py = y + (GRID_MAX - i) * cell;

      // X-axis tick
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.5)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, origin.y - 3);
      ctx.lineTo(px, origin.y + 3);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(String(i), px, origin.y + 5);

      // Y-axis tick
      ctx.beginPath();
      ctx.moveTo(origin.x - 3, py);
      ctx.lineTo(origin.x + 3, py);
      ctx.stroke();

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(i), origin.x - 6, py);
    }

    // Origin 0 label
    ctx.fillStyle = 'rgba(170, 215, 242, 0.65)';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText('0', origin.x - 5, origin.y + 4);

    ctx.restore();
  }

  private drawDriftTracks(state: RenderState): void {
    const ctx = this.ctx;
    for (const bc of state.beacons) {
      if (!bc.drift) continue;
      const p1 = this.gridToScreen(bc.anchorX - bc.drift.dx, bc.anchorY - bc.drift.dy);
      const p2 = this.gridToScreen(bc.anchorX + bc.drift.dx, bc.anchorY + bc.drift.dy);
      const anchor = this.gridToScreen(bc.anchorX, bc.anchorY);

      ctx.save();
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.42)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crossing target diamond on the lattice point
      const d = 6;
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y - d);
      ctx.lineTo(anchor.x + d, anchor.y);
      ctx.lineTo(anchor.x, anchor.y + d);
      ctx.lineTo(anchor.x - d, anchor.y);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawSlopeTriangle(state: RenderState): void {
    const { rise, run, b } = state;
    if (rise === 0) return;

    // Pick a triangle point that stays comfortably inside the grid
    const dir = b + rise <= GRID_MAX && b + rise >= GRID_MIN && run <= GRID_MAX ? 1 : -1;
    const x1 = 0;
    const y1 = b;
    const x2 = dir * run;
    const y2 = b + dir * rise;

    if (x2 < GRID_MIN || x2 > GRID_MAX || y2 < GRID_MIN || y2 > GRID_MAX) return;

    const pStart = this.gridToScreen(x1, y1);
    const pCorner = this.gridToScreen(x2, y1);
    const pEnd = this.gridToScreen(x2, y2);

    const ctx = this.ctx;
    ctx.save();
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);

    // Horizontal run leg
    ctx.beginPath();
    ctx.moveTo(pStart.x, pStart.y);
    ctx.lineTo(pCorner.x, pCorner.y);
    ctx.lineTo(pEnd.x, pEnd.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Compact dark-backed run / rise badges positioned cleanly away from emitter
    const drawBadge = (txt: string, cx: number, cy: number) => {
      ctx.font = '700 10px "Space Mono", monospace';
      const tw = ctx.measureText(txt).width;
      const bw = tw + 8;
      const bh = 15;
      ctx.fillStyle = 'rgba(6, 13, 26, 0.85)';
      this.roundRect(ctx, cx - bw * 0.5, cy - bh * 0.5, bw, bh, 3);
      ctx.fill();
      ctx.fillStyle = 'rgba(125, 249, 255, 0.95)';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, cx, cy + 0.5);
    };

    const runMidX = (pStart.x + pCorner.x) * 0.5 + (run === 1 ? dir * 10 : 0);
    const runY = pCorner.y + (dir * rise > 0 ? 15 : -15);
    drawBadge(`+${Math.abs(run)}`, runMidX, runY);

    const riseVal = dir * rise;
    const riseX = pCorner.x + (dir > 0 ? 22 : -22);
    const riseMidY = (pCorner.y + pEnd.y) * 0.5;
    drawBadge(`${riseVal > 0 ? '+' : ''}${riseVal}`, riseX, riseMidY);
    ctx.restore();
  }

  /** Computes the two endpoints of the infinite line clipped to [GRID_MIN, GRID_MAX]^2 */
  private clipLineToGrid(rise: number, run: number, b: number): [{ x: number; y: number }, { x: number; y: number }] | null {
    const pts: Array<{ gx: number; gy: number }> = [];
    const eps = 1e-6;

    // Intersections with x = GRID_MIN and x = GRID_MAX
    for (const gx of [GRID_MIN, GRID_MAX]) {
      const gy = evaluateLine(gx, rise, run, b);
      if (gy >= GRID_MIN - eps && gy <= GRID_MAX + eps) {
        pts.push({ gx, gy: Math.max(GRID_MIN, Math.min(GRID_MAX, gy)) });
      }
    }

    // Intersections with y = GRID_MIN and y = GRID_MAX (when rise !== 0)
    if (Math.abs(rise) > eps) {
      for (const gy of [GRID_MIN, GRID_MAX]) {
        const gx = ((gy - b) * run) / rise;
        if (gx >= GRID_MIN - eps && gx <= GRID_MAX + eps) {
          pts.push({ gx: Math.max(GRID_MIN, Math.min(GRID_MAX, gx)), gy });
        }
      }
    }

    // Deduplicate
    const unique: Array<{ gx: number; gy: number }> = [];
    for (const p of pts) {
      if (!unique.some((u) => Math.hypot(u.gx - p.gx, u.gy - p.gy) < 1e-3)) {
        unique.push(p);
      }
    }
    if (unique.length < 2) return null;

    // Sort left-to-right
    unique.sort((a, bPt) => a.gx - bPt.gx);
    return [
      this.gridToScreen(unique[0].gx, unique[0].gy),
      this.gridToScreen(unique[unique.length - 1].gx, unique[unique.length - 1].gy),
    ];
  }

  private drawLaserBeam(state: RenderState): void {
    const seg = this.clipLineToGrid(state.rise, state.run, state.b);
    if (!seg) return;
    const [p1, p2] = seg;

    const ctx = this.ctx;
    const isMiss = state.fireFlash < 0;
    const isHit = state.fireFlash > 0;
    const flashAmt = Math.abs(state.fireFlash);

    const outerColor = isMiss
      ? 'rgba(255, 77, 106, 0.72)'
      : isHit || state.allAligned
        ? 'rgba(0, 255, 195, 0.85)'
        : 'rgba(0, 240, 255, 0.65)';
    const coreColor = isMiss
      ? '#FFD1D9'
      : isHit
        ? '#FFFFFF'
        : '#D8FFFF';

    const pulse = 0.5 + 0.5 * Math.sin(state.time * 7);
    const outerWidth = (isHit ? 14 : isMiss ? 10 : state.allAligned ? 10 : 7) + flashAmt * 8 + pulse * 1.5;
    const coreWidth = (isHit ? 4.5 : state.allAligned ? 3.2 : 2.3) + flashAmt * 2.5;

    ctx.save();
    // Clip strictly to grid box
    ctx.beginPath();
    ctx.rect(this.gridRect.x - 2, this.gridRect.y - 2, this.gridRect.size + 4, this.gridRect.size + 4);
    ctx.clip();

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    // Outer bloom halo
    ctx.strokeStyle = outerColor;
    ctx.lineWidth = outerWidth;
    ctx.shadowColor = isMiss ? '#FF4D6A' : '#00F0FF';
    ctx.shadowBlur = 18 + flashAmt * 16;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Inner bright plasma core
    ctx.shadowBlur = 6;
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = coreWidth;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();

    // Animated telemetry energy dashes traveling along the beam
    ctx.shadowBlur = 0;
    ctx.strokeStyle = isMiss ? 'rgba(255, 160, 175, 0.75)' : 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([10, 28]);
    ctx.lineDashOffset = -(state.time * 95);
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  private drawBeacons(state: RenderState): void {
    const ctx = this.ctx;
    const spriteSize = Math.max(28, Math.min(44, this.gridRect.cell * 1.15));

    for (const bc of state.beacons) {
      const pos = this.gridToScreen(bc.x, bc.y);
      const isEnergized = bc.aligned || bc.locked;
      const isDrift = Boolean(bc.drift);

      ctx.save();
      // Outer pulsing aura ring
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 5 + bc.id);
      const ringRadius = spriteSize * 0.52 + pulse * 4;
      ctx.strokeStyle = isEnergized
        ? `rgba(0, 255, 163, ${(0.55 + pulse * 0.35).toFixed(2)})`
        : isDrift
          ? `rgba(244, 114, 182, ${(0.45 + pulse * 0.35).toFixed(2)})`
          : `rgba(255, 176, 32, ${(0.4 + pulse * 0.3).toFixed(2)})`;
      ctx.lineWidth = isEnergized ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Draw raster sprite (slowly rotating for sci-fi orbital feel)
      const img = isEnergized
        ? this.beaconLockedImg
        : isDrift
          ? this.beaconDriftImg
          : this.beaconImg;

      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(state.time * (isEnergized ? 0.9 : 0.35) * (bc.id % 2 === 0 ? 1 : -1));
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
      } else {
        ctx.fillStyle = isEnergized ? '#00FFA3' : isDrift ? '#F472B6' : '#FFB020';
        ctx.beginPath();
        ctx.arc(0, 0, spriteSize * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Coordinate callout pill next to beacon (show anchor coords for drifting beacons)
      if (state.showCoords) {
        const labelX = isDrift ? bc.anchorX : bc.x;
        const labelY = isDrift ? bc.anchorY : bc.y;
        const text = `(${labelX}, ${labelY})`;
        ctx.font = '700 11px "Space Mono", monospace';
        const tw = ctx.measureText(text).width;
        const pillW = tw + 10;
        const pillH = 18;
        // Keep label inside grid bounds
        const placeLeft = pos.x + spriteSize * 0.55 + pillW > this.gridRect.x + this.gridRect.size;
        const px = placeLeft ? pos.x - spriteSize * 0.55 - pillW : pos.x + spriteSize * 0.55;
        const py = pos.y - pillH * 0.5;

        ctx.fillStyle = 'rgba(6, 13, 26, 0.88)';
        ctx.strokeStyle = isEnergized
          ? 'rgba(0, 255, 163, 0.7)'
          : isDrift
            ? 'rgba(244, 114, 182, 0.6)'
            : 'rgba(255, 176, 32, 0.55)';
        ctx.lineWidth = 1;
        this.roundRect(ctx, px, py, pillW, pillH, 4);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isEnergized ? '#00FFA3' : isDrift ? '#FBCFE8' : '#FFE099';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, px + pillW * 0.5, py + pillH * 0.5 + 0.5);
      }

      ctx.restore();
    }
  }

  private drawEmitter(state: RenderState): void {
    const ctx = this.ctx;
    const pos = this.gridToScreen(0, state.b);
    const spriteSize = Math.max(32, Math.min(48, this.gridRect.cell * 1.25));
    const active = state.isDraggingEmitter || state.hoverEmitter;

    ctx.save();
    // Interactive halo & vertical drag chevrons
    const haloR = spriteSize * (active ? 0.68 : 0.56) + Math.sin(state.time * 4) * 2;
    ctx.strokeStyle = active ? '#00F0FF' : 'rgba(0, 240, 255, 0.5)';
    ctx.lineWidth = active ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, haloR, 0, Math.PI * 2);
    ctx.stroke();

    // Small up/down chevrons hinting vertical drag on y-axis
    const chevOff = haloR + 6;
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pos.x - 4, pos.y - chevOff + 3);
    ctx.lineTo(pos.x, pos.y - chevOff - 1);
    ctx.lineTo(pos.x + 4, pos.y - chevOff + 3);
    ctx.moveTo(pos.x - 4, pos.y + chevOff - 3);
    ctx.lineTo(pos.x, pos.y + chevOff + 1);
    ctx.lineTo(pos.x + 4, pos.y + chevOff - 3);
    ctx.stroke();

    // Draw emitter satellite sprite
    ctx.save();
    ctx.translate(pos.x, pos.y);
    const angle = Math.atan2(-state.rise, state.run);
    ctx.rotate(angle);
    if (this.emitterImg.complete && this.emitterImg.naturalWidth > 0) {
      ctx.drawImage(this.emitterImg, -spriteSize * 0.5, -spriteSize * 0.5, spriteSize, spriteSize);
    } else {
      ctx.fillStyle = '#00F0FF';
      ctx.beginPath();
      ctx.arc(0, 0, spriteSize * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  /** Secondary draggable slope handle at (run, b + rise) for intuitive direct-manipulation aiming */
  public getSlopeHandleGridPos(state: Pick<RenderState, 'rise' | 'run' | 'b'>): { gx: number; gy: number } | null {
    const dir =
      state.b + state.rise <= GRID_MAX &&
      state.b + state.rise >= GRID_MIN &&
      state.run <= GRID_MAX
        ? 1
        : -1;
    const gx = dir * state.run;
    const gy = state.b + dir * state.rise;
    if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) return null;
    return { gx, gy };
  }

  private drawSlopeHandle(state: RenderState): void {
    const h = this.getSlopeHandleGridPos(state);
    if (!h) return;
    const pos = this.gridToScreen(h.gx, h.gy);
    const active = state.isDraggingSlope || state.hoverSlope;

    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = active ? '#00F0FF' : 'rgba(6, 16, 30, 0.9)';
    ctx.strokeStyle = '#00F0FF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, active ? 8 : 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawEffects(state: RenderState): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const sw of state.shockwaves) {
      const t = 1 - sw.life / sw.maxLife;
      const r = sw.radius + (sw.maxRadius - sw.radius) * t;
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.lineWidth = 3 * (sw.life / sw.maxLife);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const p of state.particles) {
      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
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
    r: number,
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
