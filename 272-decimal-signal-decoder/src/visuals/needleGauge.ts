export type GaugeState = 'standby' | 'scanning' | 'cycle_jump' | 'terminated' | 'overload';

export class BrassNeedleGauge {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private size = 128;

  // Angle in radians: -2.2 (left/CYCLE!) to +0.6 (right/ZERO)
  private angle = -0.75;
  private velocity = 0;
  private targetAngle = -0.75;
  private state: GaugeState = 'standby';
  private time = 0;
  private flashTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D context for brass needle gauge');
    }
    this.ctx = ctx;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const s = Math.max(88, Math.round(Math.min(rect.width || 124, rect.height || 124)));
    this.size = s;
    if (this.canvas.width !== Math.round(s * dpr) || this.canvas.height !== Math.round(s * dpr)) {
      this.canvas.width = Math.round(s * dpr);
      this.canvas.height = Math.round(s * dpr);
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setState(next: GaugeState): void {
    this.state = next;
    switch (next) {
      case 'standby':
        this.targetAngle = -0.78;
        break;
      case 'scanning':
        this.targetAngle = -0.78;
        this.velocity += (Math.random() - 0.5) * 3.2;
        break;
      case 'cycle_jump':
        // Sharp dramatic dip left into the CYCLE zone with spring kick!
        this.targetAngle = -2.18;
        this.velocity = -13.5;
        this.flashTimer = 1.4;
        break;
      case 'terminated':
        // Clean sweep right into ZERO / TERM
        this.targetAngle = 0.58;
        this.velocity = 6.0;
        this.flashTimer = 1.2;
        break;
      case 'overload':
        this.targetAngle = -2.35;
        this.velocity = -16;
        this.flashTimer = 1.0;
        break;
    }
  }

  nudgeStep(): void {
    if (this.state === 'standby' || this.state === 'scanning') {
      this.state = 'scanning';
      this.velocity += (Math.random() > 0.5 ? 1 : -1) * 4.5;
    }
  }

  update(dt: number): void {
    this.time += dt;
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
    }

    // Spring-damper needle physics
    const stiffness = this.state === 'cycle_jump' ? 95 : 58;
    const damping = this.state === 'cycle_jump' ? 7.5 : 8.5;

    let dynamicTarget = this.targetAngle;
    if (this.state === 'scanning') {
      dynamicTarget += Math.sin(this.time * 5.2) * 0.08;
    } else if (this.state === 'overload') {
      dynamicTarget += Math.sin(this.time * 28) * 0.25;
    }

    const force = (dynamicTarget - this.angle) * stiffness;
    this.velocity += (force - this.velocity * damping) * dt;
    this.angle += this.velocity * dt;
    this.angle = Math.max(-2.55, Math.min(0.85, this.angle));

    this.render();
  }

  private render(): void {
    const ctx = this.ctx;
    const s = this.size;
    const cx = s * 0.5;
    const cy = s * 0.54;
    const r = s * 0.44;

    ctx.clearRect(0, 0, s, s);

    // Outer brass bezel
    const bezel = ctx.createLinearGradient(0, 0, s, s);
    bezel.addColorStop(0, '#d8b06a');
    bezel.addColorStop(0.45, '#8a6530');
    bezel.addColorStop(0.75, '#4b3618');
    bezel.addColorStop(1, '#c89e58');
    ctx.beginPath();
    ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = bezel;
    ctx.fill();

    // Aged ivory/parchment dial face
    const face = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
    face.addColorStop(0, '#f3e7c8');
    face.addColorStop(0.75, '#d8c394');
    face.addColorStop(1, '#9d8354');
    ctx.beginPath();
    ctx.arc(cx, cy, r - 1.5, 0, Math.PI * 2);
    ctx.fillStyle = face;
    ctx.fill();

    // Colored arc zones (left: CYCLE amber/crimson, middle: SCAN dark brass, right: ZERO green)
    const arcR = r * 0.78;
    ctx.lineWidth = Math.max(4, s * 0.055);
    ctx.lineCap = 'butt';

    // CYCLE zone (-2.38 to -1.55)
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, -2.38, -1.55);
    ctx.strokeStyle = this.state === 'cycle_jump' ? '#d94126' : 'rgba(196, 62, 34, 0.78)';
    ctx.stroke();

    // SCAN zone (-1.50 to -0.05)
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, -1.5, -0.05);
    ctx.strokeStyle = 'rgba(74, 58, 34, 0.42)';
    ctx.stroke();

    // ZERO / TERM zone (0.0 to 0.76)
    ctx.beginPath();
    ctx.arc(cx, cy, arcR, 0.0, 0.76);
    ctx.strokeStyle = this.state === 'terminated' ? '#1e9e56' : 'rgba(30, 140, 78, 0.75)';
    ctx.stroke();

    // Tick marks
    ctx.strokeStyle = '#2d2214';
    for (let i = 0; i <= 12; i++) {
      const a = -2.38 + (i / 12) * (0.76 - -2.38);
      const isMajor = i % 3 === 0;
      const r1 = r * (isMajor ? 0.64 : 0.71);
      const r2 = r * 0.86;
      ctx.lineWidth = isMajor ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      ctx.stroke();
    }

    // Dial labels
    ctx.fillStyle = '#2c2011';
    ctx.font = `700 ${Math.max(8, Math.round(s * 0.08))}px "Space Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CYCLE', cx - r * 0.44, cy + r * 0.24);
    ctx.fillText('ZERO', cx + r * 0.44, cy + r * 0.24);

    // Status jewel lamp at bottom of dial
    const lampY = cy + r * 0.46;
    const lampR = Math.max(4.5, s * 0.05);
    const pulse = 0.75 + Math.sin(this.time * 10) * 0.25;
    let lampColor = '#4c402c';
    let lampGlow = 'transparent';
    if (this.state === 'cycle_jump') {
      lampColor = '#ff5933';
      lampGlow = `rgba(255, 89, 51, ${0.85 * pulse})`;
    } else if (this.state === 'terminated') {
      lampColor = '#46f08c';
      lampGlow = `rgba(70, 240, 140, ${0.85 * pulse})`;
    } else if (this.state === 'overload') {
      lampColor = '#ff2a2a';
      lampGlow = `rgba(255, 42, 42, ${0.95 * pulse})`;
    } else if (this.state === 'scanning') {
      lampColor = '#f0b84a';
      lampGlow = 'rgba(240, 184, 74, 0.45)';
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, lampY, lampR, 0, Math.PI * 2);
    ctx.fillStyle = lampColor;
    ctx.shadowColor = lampGlow;
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.strokeStyle = '#3c2a12';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Brass needle with subtle shadow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.angle);

    // Needle drop shadow
    ctx.fillStyle = 'rgba(20, 12, 4, 0.28)';
    ctx.beginPath();
    ctx.moveTo(-r * 0.16, 2.5);
    ctx.lineTo(r * 0.76, 1.5);
    ctx.lineTo(-r * 0.16, -0.5);
    ctx.closePath();
    ctx.fill();

    // Needle body
    ctx.fillStyle = this.state === 'cycle_jump' ? '#b82514' : '#261a0e';
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, 2.6);
    ctx.lineTo(r * 0.78, 0);
    ctx.lineTo(-r * 0.18, -2.6);
    ctx.closePath();
    ctx.fill();

    // Center brass pivot cap
    ctx.beginPath();
    ctx.arc(0, 0, Math.max(5, s * 0.06), 0, Math.PI * 2);
    ctx.fillStyle = '#c89e52';
    ctx.fill();
    ctx.strokeStyle = '#3b2810';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Subtle glass reflection highlight
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r - 2, -Math.PI * 0.9, -Math.PI * 0.18);
    ctx.strokeStyle = 'rgba(255, 255, 240, 0.22)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
}
