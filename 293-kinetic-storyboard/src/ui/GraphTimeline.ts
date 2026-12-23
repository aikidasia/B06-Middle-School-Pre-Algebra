import { GraphMode, MissionDef, SegmentType } from '../types';
import {
  SEGMENT_CATALOG,
  STAGE_MAX_DIST,
  TimelineSimulation,
  classifySketchDrag,
  evalPlannedAt,
  sampleAtTime,
} from '../math/motionModel';

export interface GraphTimelineCallbacks {
  onSelectSlot: (slotIndex: number) => void;
  onScrubTime: (t: number) => void;
  onSketchSegment: (slotIndex: number, type: SegmentType) => void;
}

export class GraphTimeline {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: GraphTimelineCallbacks;

  private mission!: MissionDef;
  private segments: (SegmentType | null)[] = [];
  private sim!: TimelineSimulation;
  private mode: GraphMode = 'distance';
  private currentTime = 0;
  private selectedSlot = 0;

  // Plot geometry in CSS pixels
  private width = 600;
  private height = 220;
  private padLeft = 56;
  private padRight = 22;
  private padTop = 22;
  private padBottom = 32;

  // Pointer interaction state
  private dragMode: 'none' | 'scrub' | 'sketch' = 'none';
  private sketchSlot = 0;
  private sketchStartT = 0;
  private sketchStartY = 0;
  private sketchPoints: { x: number; y: number }[] = [];

  private resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement, callbacks: GraphTimelineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D context unavailable for GraphTimeline');
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) {
      this.resizeObserver.observe(canvas.parentElement);
    }

    this.bindPointerEvents();
    this.resize();
  }

  resize(): void {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(240, rect.width);
    this.height = Math.max(120, rect.height);
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.mission && this.sim) {
      this.render();
    }
  }

  setData(
    mission: MissionDef,
    segments: (SegmentType | null)[],
    sim: TimelineSimulation,
    mode: GraphMode,
    currentTime: number,
    selectedSlot: number
  ): void {
    this.mission = mission;
    this.segments = segments;
    this.sim = sim;
    this.mode = mode;
    this.currentTime = currentTime;
    this.selectedSlot = selectedSlot;
    this.render();
  }

  private get plotW(): number {
    return Math.max(80, this.width - this.padLeft - this.padRight);
  }
  private get plotH(): number {
    return Math.max(60, this.height - this.padTop - this.padBottom);
  }

  private timeToX(t: number): number {
    const total = this.mission.slotCount * this.mission.slotDuration;
    return this.padLeft + (t / total) * this.plotW;
  }

  private xToTime(x: number): number {
    const total = this.mission.slotCount * this.mission.slotDuration;
    const frac = Math.max(0, Math.min(1, (x - this.padLeft) / this.plotW));
    return frac * total;
  }

  private valToY(val: number): number {
    if (this.mode === 'distance') {
      const frac = Math.max(0, Math.min(1, val / STAGE_MAX_DIST));
      return this.padTop + (1 - frac) * this.plotH;
    } else {
      // Speed range: -20 m/s to +35 m/s
      const minV = -20;
      const maxV = 35;
      const frac = Math.max(0, Math.min(1, (val - minV) / (maxV - minV)));
      return this.padTop + (1 - frac) * this.plotH;
    }
  }

  private yToDist(y: number): number {
    const frac = 1 - (y - this.padTop) / this.plotH;
    return Math.max(0, Math.min(STAGE_MAX_DIST, frac * STAGE_MAX_DIST));
  }

  private bindPointerEvents(): void {
    const getPos = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.mission) return;
      this.canvas.setPointerCapture(e.pointerId);
      const { x, y } = getPos(e);
      const playheadX = this.timeToX(this.currentTime);

      // Grab playhead if near red scrubber bar or top handle
      if (Math.abs(x - playheadX) < 16 || y < this.padTop + 14) {
        this.dragMode = 'scrub';
        this.callbacks.onScrubTime(this.xToTime(x));
        return;
      }

      // Otherwise select slot & allow sketch drag
      const t = this.xToTime(x);
      const slot = Math.min(
        this.mission.slotCount - 1,
        Math.max(0, Math.floor(t / this.mission.slotDuration))
      );
      this.callbacks.onSelectSlot(slot);
      this.dragMode = 'sketch';
      this.sketchSlot = slot;
      this.sketchStartT = t;
      this.sketchStartY = y;
      this.sketchPoints = [{ x, y }];
      this.render();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.dragMode === 'none') return;
      const { x, y } = getPos(e);
      if (this.dragMode === 'scrub') {
        this.callbacks.onScrubTime(this.xToTime(x));
      } else if (this.dragMode === 'sketch') {
        this.sketchPoints.push({ x, y });
        this.render();
      }
    });

    const finishDrag = (e: PointerEvent) => {
      if (this.dragMode === 'none') return;
      if (this.dragMode === 'sketch' && this.sketchPoints.length >= 2) {
        const first = this.sketchPoints[0];
        const last = this.sketchPoints[this.sketchPoints.length - 1];
        const dragDistPx = Math.hypot(last.x - first.x, last.y - first.y);
        if (dragDistPx > 22 && this.mode === 'distance') {
          const d0 = this.yToDist(first.y);
          const d1 = this.yToDist(last.y);
          const midPt = this.sketchPoints[Math.floor(this.sketchPoints.length / 2)];
          const dMid = this.yToDist(midPt.y);
          const linearMid = (d0 + d1) * 0.5;
          const segType = classifySketchDrag(d1 - d0, dMid - linearMid);
          this.callbacks.onSketchSegment(this.sketchSlot, segType);
        } else if (dragDistPx <= 10) {
          // Simple tap inside graph also moves playhead to that slot start if double-tapped, or selects slot
          void this.sketchStartT;
          void this.sketchStartY;
        }
      }
      this.dragMode = 'none';
      this.sketchPoints = [];
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      this.render();
    };

    this.canvas.addEventListener('pointerup', finishDrag);
    this.canvas.addEventListener('pointercancel', finishDrag);
  }

  render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const totalT = this.mission.slotCount * this.mission.slotDuration;

    // 1. Warm studio paper background
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#f6f0e4';
    ctx.fillRect(0, 0, w, h);

    // 2. Slot column bands & selected slot highlight
    for (let i = 0; i < this.mission.slotCount; i++) {
      const x0 = this.timeToX(i * this.mission.slotDuration);
      const x1 = this.timeToX((i + 1) * this.mission.slotDuration);
      if (i === this.selectedSlot) {
        ctx.fillStyle = 'rgba(226, 157, 34, 0.14)';
        ctx.fillRect(x0, this.padTop, x1 - x0, this.plotH);
      } else if (i % 2 === 1) {
        ctx.fillStyle = 'rgba(30, 38, 49, 0.03)';
        ctx.fillRect(x0, this.padTop, x1 - x0, this.plotH);
      }
    }

    // 3. Headwind hazard band (Stunt 2)
    if (this.mission.headwind) {
      const hw = this.mission.headwind;
      const hx0 = this.timeToX(hw.startTime);
      const hx1 = this.timeToX(hw.endTime);
      ctx.fillStyle = 'rgba(36, 150, 137, 0.14)';
      ctx.fillRect(hx0, this.padTop, hx1 - hx0, this.plotH);
      ctx.fillStyle = '#0f766e';
      ctx.font = 'bold 10px SpaceMono, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`HEADWIND -${hw.dragSpeed} m/s`, (hx0 + hx1) * 0.5, this.padTop + 12);
    }

    // 4. Stunt Loop zone band or min entry speed line
    if (this.mission.stuntLoop) {
      const lp = this.mission.stuntLoop;
      if (this.mode === 'distance') {
        const yTop = this.valToY(lp.endDist);
        const yBot = this.valToY(lp.startDist);
        ctx.fillStyle = 'rgba(226, 157, 34, 0.14)';
        ctx.fillRect(this.padLeft, yTop, this.plotW, yBot - yTop);
        ctx.fillStyle = '#b45309';
        ctx.font = 'bold 10px SpaceMono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`LOOP ZONE (${lp.startDist}–${lp.endDist}m)`, this.padLeft + this.plotW - 6, yTop + 12);
      } else {
        const yMin = this.valToY(lp.minEntrySpeed);
        ctx.save();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(this.padLeft, yMin);
        ctx.lineTo(this.padLeft + this.plotW, yMin);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#b45309';
        ctx.font = 'bold 10px SpaceMono, monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`MIN LOOP SPEED ${lp.minEntrySpeed} m/s`, this.padLeft + this.plotW - 6, yMin - 4);
      }
    }

    // 5. Grid lines & axis ticks
    ctx.strokeStyle = 'rgba(30, 38, 49, 0.12)';
    ctx.lineWidth = 1;
    const yTicks =
      this.mode === 'distance' ? [0, 20, 40, 60, 80, 100] : [-20, -10, 0, 10, 20, 30];

    ctx.font = '10px SpaceMono, monospace';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (const val of yTicks) {
      const y = this.valToY(val);
      ctx.beginPath();
      ctx.moveTo(this.padLeft, y);
      ctx.lineTo(this.padLeft + this.plotW, y);
      ctx.stroke();
      ctx.fillText(`${val}`, this.padLeft - 7, y);
    }

    // Bold zero line in Speed-Time mode
    if (this.mode === 'speed') {
      const y0 = this.valToY(0);
      ctx.strokeStyle = 'rgba(30, 38, 49, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(this.padLeft, y0);
      ctx.lineTo(this.padLeft + this.plotW, y0);
      ctx.stroke();
    }

    // Vertical time ticks (every 1s, slot dividers bold every 2s)
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let t = 0; t <= totalT; t += 1) {
      const x = this.timeToX(t);
      const isSlot = t % this.mission.slotDuration === 0;
      ctx.strokeStyle = isSlot ? 'rgba(30, 38, 49, 0.22)' : 'rgba(30, 38, 49, 0.08)';
      ctx.lineWidth = isSlot ? 1.2 : 1;
      ctx.beginPath();
      ctx.moveTo(x, this.padTop);
      ctx.lineTo(x, this.padTop + this.plotH);
      ctx.stroke();
      if (isSlot) {
        ctx.fillStyle = '#334155';
        ctx.fillText(`${t}s`, x, this.padTop + this.plotH + 6);
      }
    }

    // Axis outer frame
    ctx.strokeStyle = '#1e2631';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(this.padLeft, this.padTop);
    ctx.lineTo(this.padLeft, this.padTop + this.plotH);
    ctx.lineTo(this.padLeft + this.plotW, this.padTop + this.plotH);
    ctx.stroke();

    // Axis titles
    ctx.save();
    ctx.fillStyle = '#1e2631';
    ctx.font = 'bold 11px ChakraPetch, sans-serif';
    ctx.textAlign = 'center';
    ctx.translate(14, this.padTop + this.plotH * 0.5);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText(this.mode === 'distance' ? 'DISTANCE (m)' : 'SPEED (m/s)', 0, 0);
    ctx.restore();

    ctx.fillStyle = '#1e2631';
    ctx.font = 'bold 11px ChakraPetch, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('TIME (s)', this.padLeft + this.plotW, h - 3);

    // 6. Ghost Target Curve (for Storyboard missions)
    if (this.mission.targetSegments) {
      ctx.save();
      ctx.strokeStyle = 'rgba(82, 98, 184, 0.45)';
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * totalT;
        const p = evalPlannedAt(
          this.mission.targetSegments,
          this.mission.initialDistance,
          this.mission.slotDuration,
          t
        );
        const px = this.timeToX(t);
        const py = this.valToY(this.mode === 'distance' ? p.dist : p.speed);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 7. Checkpoint target dots (Distance-Time mode)
    if (this.mode === 'distance') {
      for (const cp of this.mission.checkpoints) {
        const cx = this.timeToX(cp.time);
        const cy = this.valToY(cp.distance);
        ctx.fillStyle = '#f6f0e4';
        ctx.strokeStyle = '#5262b8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 8. Player's Planned Piecewise Curve (colored per segment!)
    for (let i = 0; i < this.mission.slotCount; i++) {
      const seg = this.segments[i];
      const t0 = i * this.mission.slotDuration;
      const t1 = (i + 1) * this.mission.slotDuration;

      if (!seg) {
        // Draw subtle slot prompt
        const midX = this.timeToX(t0 + this.mission.slotDuration * 0.5);
        ctx.fillStyle = i === this.selectedSlot ? '#b45309' : 'rgba(71, 85, 105, 0.5)';
        ctx.font = 'bold 11px ChakraPetch, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`Slot ${i + 1}`, midX, this.padTop + this.plotH * 0.5);
        continue;
      }

      const meta = SEGMENT_CATALOG[seg];
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      const subSteps = 24;
      for (let s = 0; s <= subSteps; s++) {
        // Slight epsilon inward from boundaries so Speed-Time discontinuities stay crisp
        const frac = s / subSteps;
        const t = t0 + Math.min(this.mission.slotDuration - 0.001, Math.max(0.001, frac * this.mission.slotDuration));
        const p = evalPlannedAt(
          this.segments,
          this.mission.initialDistance,
          this.mission.slotDuration,
          t
        );
        const px = this.timeToX(t0 + frac * this.mission.slotDuration);
        const py = this.valToY(this.mode === 'distance' ? p.dist : p.speed);
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Segment mini-badge at top of slot
      const midX = this.timeToX((t0 + t1) * 0.5);
      ctx.fillStyle = meta.color;
      ctx.font = 'bold 10px SpaceMono, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(meta.shortLabel, midX, this.padTop + 4);
    }

    // 9. Actual Motion Curve (dashed coral) when Headwind or Loop Stall diverges from Planned
    if (this.mission.headwind || this.sim.loopStalled) {
      ctx.save();
      ctx.strokeStyle = '#e55944';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      this.sim.samples.forEach((smp, idx) => {
        if (idx % 2 !== 0 && idx !== this.sim.samples.length - 1) return;
        const px = this.timeToX(smp.t);
        const py = this.valToY(this.mode === 'distance' ? smp.actualDist : smp.actualSpeed);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 10. Freehand sketch preview stroke while dragging
    if (this.dragMode === 'sketch' && this.sketchPoints.length > 1) {
      ctx.save();
      ctx.strokeStyle = '#e55944';
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      this.sketchPoints.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // 11. Live Playhead Scrubber + Tangent Slope Triangle (Distance-Time mode)
    const active = sampleAtTime(this.sim, this.currentTime);
    const px = this.timeToX(this.currentTime);
    const py = this.valToY(this.mode === 'distance' ? active.actualDist : active.actualSpeed);

    // Vertical red playhead line
    ctx.strokeStyle = '#e55944';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, this.padTop - 4);
    ctx.lineTo(px, this.padTop + this.plotH);
    ctx.stroke();

    // Scrubber grab tab at top
    ctx.fillStyle = '#e55944';
    ctx.beginPath();
    ctx.moveTo(px - 8, this.padTop - 10);
    ctx.lineTo(px + 8, this.padTop - 10);
    ctx.lineTo(px + 8, this.padTop - 2);
    ctx.lineTo(px, this.padTop + 5);
    ctx.lineTo(px - 8, this.padTop - 2);
    ctx.closePath();
    ctx.fill();

    // Tangent slope indicator in Distance-Time mode
    if (this.mode === 'distance') {
      const dtSpan = 0.55;
      const tA = Math.max(0, this.currentTime - dtSpan);
      const tB = Math.min(totalT, this.currentTime + dtSpan);
      const dA = active.actualDist + active.actualSpeed * (tA - this.currentTime);
      const dB = active.actualDist + active.actualSpeed * (tB - this.currentTime);

      ctx.save();
      ctx.strokeStyle = '#5262b8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(this.timeToX(tA), this.valToY(dA));
      ctx.lineTo(this.timeToX(tB), this.valToY(dB));
      ctx.stroke();
      ctx.restore();

      // Slope readout chip near playhead
      const slopeLabel = `slope = ${active.actualSpeed >= 0 ? '+' : ''}${active.actualSpeed.toFixed(1)} m/s`;
      const chipX = px + 95 > this.width - 10 ? px - 120 : px + 10;
      const chipY = Math.max(this.padTop + 18, Math.min(this.padTop + this.plotH - 22, py - 18));
      ctx.fillStyle = 'rgba(30, 38, 49, 0.9)';
      ctx.fillRect(chipX, chipY, 114, 18);
      ctx.fillStyle = '#f6f0e4';
      ctx.font = 'bold 10px SpaceMono, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(slopeLabel, chipX + 5, chipY + 9);
    }

    // Active playhead dot
    ctx.fillStyle = '#e55944';
    ctx.strokeStyle = '#f6f0e4';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  destroy(): void {
    this.resizeObserver.disconnect();
  }
}
