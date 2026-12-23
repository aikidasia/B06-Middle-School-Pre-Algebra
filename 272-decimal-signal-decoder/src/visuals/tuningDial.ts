export class FrequencyTuningDial {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private size = 164;

  public currentFreq = 50;
  public targetFreq = 72;
  public readonly minFreq = 40;
  public readonly maxFreq = 100;
  public readonly lockTolerance = 3.2;

  public lockProgress = 0; // 0..1
  private dragging = false;
  private lastPointerX = 0;
  private readonly onChange: (freq: number, proximity01: number) => void;
  private readonly onLocked: () => void;
  private active = false;

  constructor(
    canvas: HTMLCanvasElement,
    onChange: (freq: number, proximity01: number) => void,
    onLocked: () => void,
  ) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for tuning dial');
    }
    this.ctx = ctx;
    this.onChange = onChange;
    this.onLocked = onLocked;
    this.bindEvents();
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const s = Math.max(132, Math.round(Math.min(rect.width || 164, rect.height || 164)));
    this.size = s;
    if (this.canvas.width !== Math.round(s * dpr) || this.canvas.height !== Math.round(s * dpr)) {
      this.canvas.width = Math.round(s * dpr);
      this.canvas.height = Math.round(s * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  activate(targetFreq: number): void {
    this.active = true;
    this.targetFreq = Math.max(this.minFreq + 6, Math.min(this.maxFreq - 6, targetFreq));
    // Start far away from target so player must actively retune
    this.currentFreq = this.targetFreq > 70 ? 46 : 92;
    this.lockProgress = 0;
    this.onChange(this.currentFreq, this.getProximity01());
    this.render();
  }

  deactivate(): void {
    this.active = false;
    this.dragging = false;
    this.lockProgress = 0;
  }

  setFreq(freq: number): void {
    const clamped = Math.max(this.minFreq, Math.min(this.maxFreq, freq));
    if (Math.abs(clamped - this.currentFreq) > 0.01) {
      this.currentFreq = clamped;
      this.onChange(this.currentFreq, this.getProximity01());
    }
  }

  nudge(deltaFreq: number): void {
    if (!this.active) return;
    this.setFreq(this.currentFreq + deltaFreq);
  }

  getProximity01(): number {
    const dist = Math.abs(this.currentFreq - this.targetFreq);
    return Math.max(0, Math.min(1, 1 - dist / 28));
  }

  isInTargetBand(): boolean {
    return Math.abs(this.currentFreq - this.targetFreq) <= this.lockTolerance;
  }

  update(dt: number): void {
    if (!this.active) return;

    if (this.isInTargetBand()) {
      this.lockProgress = Math.min(1, this.lockProgress + dt * 2.1);
      if (this.lockProgress >= 1) {
        this.active = false;
        this.dragging = false;
        this.onLocked();
      }
    } else {
      this.lockProgress = Math.max(0, this.lockProgress - dt * 1.4);
    }
    this.render();
  }

  private bindEvents(): void {
    const updateFromPointer = (clientX: number, clientY: number, isStart: boolean) => {
      if (!this.active) return;
      const rect = this.canvas.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > rect.width * 0.14) {
        // Angle-based direct rotary control (-2.35 rad to +0.78 rad -> minFreq..maxFreq)
        let a = Math.atan2(dy, dx);
        // Normalize angle around top arc (-PI*1.25 to +PI*0.25)
        if (a > Math.PI * 0.5) a -= Math.PI * 2;
        const startA = -Math.PI * 1.25;
        const endA = Math.PI * 0.25;
        const t = Math.max(0, Math.min(1, (a - startA) / (endA - startA)));
        this.setFreq(this.minFreq + t * (this.maxFreq - this.minFreq));
      } else if (!isStart) {
        const delta = (clientX - this.lastPointerX) * 0.35;
        this.setFreq(this.currentFreq + delta);
      }
      this.lastPointerX = clientX;
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      if (!this.active) return;
      this.dragging = true;
      this.canvas.setPointerCapture(e.pointerId);
      updateFromPointer(e.clientX, e.clientY, true);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging || !this.active) return;
      updateFromPointer(e.clientX, e.clientY, false);
    });

    const endDrag = () => {
      this.dragging = false;
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private freqToAngle(freq: number): number {
    const t = (freq - this.minFreq) / (this.maxFreq - this.minFreq);
    const startA = -Math.PI * 1.25;
    const endA = Math.PI * 0.25;
    return startA + t * (endA - startA);
  }

  private render(): void {
    const ctx = this.ctx;
    const s = this.size;
    const cx = s * 0.5;
    const cy = s * 0.52;
    const outerR = s * 0.44;
    const knobR = s * 0.27;

    ctx.clearRect(0, 0, s, s);

    // Outer recessed track
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, -Math.PI * 1.25, Math.PI * 0.25);
    ctx.strokeStyle = 'rgba(20, 16, 12, 0.85)';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Glowing green target band arc
    const bandStart = this.freqToAngle(this.targetFreq - this.lockTolerance);
    const bandEnd = this.freqToAngle(this.targetFreq + this.lockTolerance);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, outerR, bandStart, bandEnd);
    ctx.strokeStyle = this.isInTargetBand() ? '#6bffa8' : '#32c872';
    ctx.shadowColor = 'rgba(73, 242, 142, 0.8)';
    ctx.shadowBlur = this.isInTargetBand() ? 14 : 6;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();

    // Lock progress arc around knob
    if (this.lockProgress > 0.01) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, knobR + 7, -Math.PI * 0.5, -Math.PI * 0.5 + this.lockProgress * Math.PI * 2);
      ctx.strokeStyle = '#7dffb2';
      ctx.lineWidth = 4;
      ctx.shadowColor = 'rgba(125, 255, 178, 0.8)';
      ctx.shadowBlur = 8;
      ctx.stroke();
      ctx.restore();
    }

    // Knurled bakelite & brass rotary knob
    const knobGrad = ctx.createRadialGradient(cx - knobR * 0.3, cy - knobR * 0.3, 4, cx, cy, knobR);
    knobGrad.addColorStop(0, '#5a4a36');
    knobGrad.addColorStop(0.6, '#261e16');
    knobGrad.addColorStop(1, '#120d09');
    ctx.beginPath();
    ctx.arc(cx, cy, knobR, 0, Math.PI * 2);
    ctx.fillStyle = knobGrad;
    ctx.fill();
    ctx.strokeStyle = '#c89d54';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Pointer indicator on knob + outer needle
    const curA = this.freqToAngle(this.currentFreq);
    ctx.save();
    ctx.strokeStyle = this.isInTargetBand() ? '#7dffb2' : '#f2b857';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(curA) * (knobR * 0.35), cy + Math.sin(curA) * (knobR * 0.35));
    ctx.lineTo(cx + Math.cos(curA) * (outerR + 4), cy + Math.sin(curA) * (outerR + 4));
    ctx.stroke();
    ctx.restore();

    // Frequency readout at bottom
    ctx.fillStyle = this.isInTargetBand() ? '#7dffb2' : '#f2d398';
    ctx.font = `700 ${Math.max(12, Math.round(s * 0.095))}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${this.currentFreq.toFixed(1)} MHz`, cx, cy + outerR * 0.82);
  }
}
