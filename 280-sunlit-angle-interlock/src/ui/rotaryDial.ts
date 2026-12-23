export class RotaryDial {
  private svg: SVGSVGElement;
  private readoutEl: HTMLElement;
  private value = 90;
  private dragging = false;
  private onChange: (deg: number) => void;

  private readonly cx = 120;
  private readonly cy = 124;
  private readonly radius = 94;

  constructor(
    svg: SVGSVGElement,
    readoutEl: HTMLElement,
    onChange: (deg: number) => void
  ) {
    this.svg = svg;
    this.readoutEl = readoutEl;
    this.onChange = onChange;

    this.bindEvents();
    this.render();
  }

  public getValue(): number {
    return this.value;
  }

  public setValue(deg: number, emit = false): void {
    const clamped = Math.max(5, Math.min(175, Math.round(deg)));
    if (clamped === this.value && !emit) {
      this.render();
      return;
    }
    const changed = clamped !== this.value;
    this.value = clamped;
    this.render();
    if (emit && changed) {
      this.onChange(this.value);
    }
  }

  public step(delta: number): void {
    this.setValue(this.value + delta, true);
  }

  private bindEvents(): void {
    const updateFromPointer = (clientX: number, clientY: number) => {
      const rect = this.svg.getBoundingClientRect();
      const sx = ((clientX - rect.left) / rect.width) * 240;
      const sy = ((clientY - rect.top) / rect.height) * 142;
      const dx = sx - this.cx;
      const dy = this.cy - sy; // y upward
      let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (deg < 0) {
        deg = dx >= 0 ? 5 : 175;
      }
      this.setValue(deg, true);
    };

    this.svg.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.dragging = true;
      this.svg.setPointerCapture(e.pointerId);
      updateFromPointer(e.clientX, e.clientY);
    });

    this.svg.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      e.preventDefault();
      updateFromPointer(e.clientX, e.clientY);
    });

    const endDrag = () => {
      this.dragging = false;
    };
    this.svg.addEventListener('pointerup', endDrag);
    this.svg.addEventListener('pointercancel', endDrag);

    this.svg.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 1 : -1;
        this.step(delta * (e.shiftKey ? 5 : 1));
      },
      { passive: false }
    );
  }

  private render(): void {
    const { cx, cy, radius, value } = this;
    this.readoutEl.textContent = `${value}°`;

    const rad = (-value * Math.PI) / 180;
    const tipX = cx + (radius - 6) * Math.cos(rad);
    const tipY = cy + (radius - 6) * Math.sin(rad);
    const knobX = cx + (radius + 2) * Math.cos(rad);
    const knobY = cy + (radius + 2) * Math.sin(rad);

    // Wedge from 0° to value°
    const startX = cx + (radius - 14);
    const startY = cy;
    const endX = cx + (radius - 14) * Math.cos(rad);
    const endY = cy + (radius - 14) * Math.sin(rad);

    // Build brass degree ticks
    let ticks = '';
    for (let d = 0; d <= 180; d += 5) {
      const rRad = (-d * Math.PI) / 180;
      const major = d % 30 === 0;
      const mid = d % 10 === 0;
      const inner = radius - (major ? 14 : mid ? 9 : 5);
      const x1 = cx + inner * Math.cos(rRad);
      const y1 = cy + inner * Math.sin(rRad);
      const x2 = cx + radius * Math.cos(rRad);
      const y2 = cy + radius * Math.sin(rRad);
      ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
        stroke="${major ? '#ffd984' : '#9c7d42'}" stroke-width="${major ? 2 : 1}" />`;
      if (major && d > 0 && d < 180) {
        const lx = cx + (radius - 25) * Math.cos(rRad);
        const ly = cy + (radius - 25) * Math.sin(rRad);
        ticks += `<text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle"
          font-family="SpaceMono, monospace" font-size="9.5" fill="#d8bc82">${d}°</text>`;
      }
    }

    this.svg.innerHTML = `
      <defs>
        <linearGradient id="brass-arc" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#a87c32" />
          <stop offset="50%" stop-color="#ffe194" />
          <stop offset="100%" stop-color="#a87c32" />
        </linearGradient>
      </defs>
      <!-- Protractor Backplate -->
      <path d="M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy} Z"
            fill="rgba(22, 17, 12, 0.94)" stroke="url(#brass-arc)" stroke-width="2.5" />
      <!-- Filled Target Angle Sector -->
      <path d="M ${cx} ${cy} L ${startX} ${startY} A ${radius - 14} ${radius - 14} 0 0 0 ${endX.toFixed(1)} ${endY.toFixed(1)} Z"
            fill="rgba(245, 178, 52, 0.28)" />
      ${ticks}
      <!-- Baseline Steel Rib -->
      <line x1="${cx - radius - 4}" y1="${cy}" x2="${cx + radius + 4}" y2="${cy}" stroke="#090807" stroke-width="5.5" stroke-linecap="round" />
      <line x1="${cx - radius - 4}" y1="${cy}" x2="${cx + radius + 4}" y2="${cy}" stroke="#9e824c" stroke-width="1.4" stroke-linecap="round" />
      <!-- Rotating Steel Rib Needle -->
      <line x1="${cx}" y1="${cy}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="#090807" stroke-width="6.5" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="#ffd984" stroke-width="2.2" stroke-linecap="round" />
      <!-- Center Pivot -->
      <circle cx="${cx}" cy="${cy}" r="8" fill="#1d150c" stroke="#ffd984" stroke-width="2.2" />
      <circle cx="${cx}" cy="${cy}" r="3" fill="#ffd984" />
      <!-- Draggable Brass Knob -->
      <circle cx="${knobX.toFixed(1)}" cy="${knobY.toFixed(1)}" r="10" fill="#e6b85c" stroke="#fff0c2" stroke-width="2" />
      <circle cx="${knobX.toFixed(1)}" cy="${knobY.toFixed(1)}" r="3.5" fill="#211608" />
    `;
  }
}
