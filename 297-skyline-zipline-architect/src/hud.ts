import type { LevelConfig } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onValueChange: (val: number) => void;
  onRouteSelect: (idx: number) => void;
  onCutAndTest: () => void;
  onConverseAnswer: (isRightAngle: boolean) => void;
  onResetCamera: () => void;
  onToggleMute: () => void;
}

export class HudController {
  private titleOverlay = document.getElementById('title-overlay') as HTMLDivElement;
  private hudRoot = document.getElementById('hud-root') as HTMLDivElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private hudDistrict = document.getElementById('hud-district') as HTMLSpanElement;
  private hudSpan = document.getElementById('hud-span') as HTMLSpanElement;
  private hudScore = document.getElementById('hud-score') as HTMLSpanElement;
  private hudLives = document.getElementById('hud-lives') as HTMLSpanElement;

  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private btnCam = document.getElementById('btn-cam') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private proofModeLabel = document.getElementById('proof-mode-label') as HTMLSpanElement;
  private proofFormulaTag = document.getElementById('proof-formula-tag') as HTMLSpanElement;
  private proofPrompt = document.getElementById('proof-prompt') as HTMLDivElement;
  private proofEq = document.getElementById('proof-eq') as HTMLDivElement;
  private barLeftLbl = document.getElementById('bar-left-lbl') as HTMLSpanElement;
  private barRightLbl = document.getElementById('bar-right-lbl') as HTMLSpanElement;
  private barA = document.getElementById('bar-a') as HTMLDivElement;
  private barB = document.getElementById('bar-b') as HTMLDivElement;
  private barC = document.getElementById('bar-c') as HTMLDivElement;

  private feedbackBanner = document.getElementById('feedback-banner') as HTMLDivElement;
  private routeRow = document.getElementById('route-row') as HTMLDivElement;
  private routeButtons = document.getElementById('route-buttons') as HTMLDivElement;
  private tuneRow = document.getElementById('tune-row') as HTMLDivElement;
  private converseRow = document.getElementById('converse-row') as HTMLDivElement;

  private sliderTargetLabel = document.getElementById('slider-target-label') as HTMLSpanElement;
  private valReadout = document.getElementById('val-readout') as HTMLSpanElement;
  private lengthSlider = document.getElementById('length-slider') as HTMLInputElement;
  private lengthInput = document.getElementById('length-input') as HTMLInputElement;
  private btnCut = document.getElementById('btn-cut') as HTMLButtonElement;

  private modalOverlay = document.getElementById('modal-overlay') as HTMLDivElement;
  private modalTitle = document.getElementById('modal-title') as HTMLHeadingElement;
  private modalBody = document.getElementById('modal-body') as HTMLParagraphElement;
  private modalActions = document.getElementById('modal-actions') as HTMLDivElement;

  private activeLevel: LevelConfig | null = null;
  private callbacks: HudCallbacks;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.bindEvents();
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnCam.addEventListener('click', () => this.callbacks.onResetCamera());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());
    this.btnHint.addEventListener('click', () => {
      if (!this.activeLevel) return;
      this.showModal('Blueprint Math Hint', this.activeLevel.hint, [
        { label: 'Got It', primary: true, onClick: () => this.hideModal() },
      ]);
    });

    this.lengthSlider.addEventListener('input', () => {
      const val = Number(this.lengthSlider.value);
      this.lengthInput.value = val.toFixed(1);
      this.callbacks.onValueChange(val);
    });

    this.lengthInput.addEventListener('change', () => {
      if (!this.activeLevel) return;
      let val = Number(this.lengthInput.value);
      if (Number.isNaN(val)) val = this.activeLevel.initialGuess;
      val = Math.max(this.activeLevel.minVal, Math.min(this.activeLevel.maxVal, val));
      val = Math.round(val * 10) / 10;
      this.lengthSlider.value = String(val);
      this.lengthInput.value = val.toFixed(1);
      this.callbacks.onValueChange(val);
    });

    const stepAdjust = (delta: number) => {
      if (!this.activeLevel) return;
      const cur = Number(this.lengthSlider.value);
      const next = Math.max(
        this.activeLevel.minVal,
        Math.min(this.activeLevel.maxVal, Math.round((cur + delta) * 10) / 10)
      );
      this.lengthSlider.value = String(next);
      this.lengthInput.value = next.toFixed(1);
      this.callbacks.onValueChange(next);
    };

    document.getElementById('btn-dec-1')?.addEventListener('click', () => stepAdjust(-1));
    document.getElementById('btn-dec-01')?.addEventListener('click', () => stepAdjust(-0.1));
    document.getElementById('btn-inc-01')?.addEventListener('click', () => stepAdjust(0.1));
    document.getElementById('btn-inc-1')?.addEventListener('click', () => stepAdjust(1));

    this.btnCut.addEventListener('click', () => this.callbacks.onCutAndTest());
    document.getElementById('btn-converse-yes')?.addEventListener('click', () =>
      this.callbacks.onConverseAnswer(true)
    );
    document.getElementById('btn-converse-no')?.addEventListener('click', () =>
      this.callbacks.onConverseAnswer(false)
    );
  }

  public setReady(): void {
    this.btnStart.disabled = false;
    this.btnStart.dataset.gate = 'ready';
    this.btnStart.textContent = 'START RIGGING';
  }

  public setScreen(mode: 'title' | 'playing'): void {
    if (mode === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.hudRoot.classList.add('hidden');
    } else {
      this.titleOverlay.classList.add('hidden');
      this.hudRoot.classList.remove('hidden');
    }
  }

  public setMuted(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  public setStats(score: number, lives: number, maxLives: number): void {
    this.hudScore.textContent = String(score);
    this.hudLives.innerHTML = '';
    for (let i = 0; i < maxLives; i++) {
      const pip = document.createElement('span');
      pip.className = `life-pip${i >= lives ? ' lost' : ''}`;
      this.hudLives.appendChild(pip);
    }
  }

  public loadLevel(level: LevelConfig, levelIdx: number, totalLevels: number, selectedRoute: number): void {
    this.activeLevel = level;
    this.hudDistrict.textContent = level.districtName;
    this.hudSpan.textContent = `Span ${levelIdx + 1} / ${totalLevels}`;
    this.proofPrompt.textContent = level.prompt;
    this.clearFeedback();

    // Configure mode badges
    if (level.type === '2d-hypotenuse') {
      this.proofModeLabel.textContent = '2D HYPOTENUSE';
      this.proofFormulaTag.textContent = 'a² + b² = c²';
      this.sliderTargetLabel.textContent = 'Cut Cable Length (c)';
      this.btnCut.textContent = 'CUT & TEST CABLE';
    } else if (level.type === '2d-missing-leg-b') {
      this.proofModeLabel.textContent = '2D MISSING DROP (b)';
      this.proofFormulaTag.textContent = 'b² = c² − a²';
      this.sliderTargetLabel.textContent = 'Vertical Drop (b)';
      this.btnCut.textContent = 'SET & TEST DROP';
    } else if (level.type === '2d-missing-leg-a') {
      this.proofModeLabel.textContent = '2D MISSING RUN (a)';
      this.proofFormulaTag.textContent = 'a² = c² − b²';
      this.sliderTargetLabel.textContent = 'Horizontal Run (a)';
      this.btnCut.textContent = 'SET & TEST RUN';
    } else if (level.type === '3d-box-diagonal') {
      this.proofModeLabel.textContent = '3D CARGO DIAGONAL';
      this.proofFormulaTag.textContent = 'D² = l² + w² + h²';
      this.sliderTargetLabel.textContent = '3D Brace Length (D)';
      this.btnCut.textContent = 'CUT & TEST BRACE';
    } else {
      this.proofModeLabel.textContent = 'PYTHAGOREAN CONVERSE';
      this.proofFormulaTag.textContent = 'a² + b² ?= c²';
    }

    // Route selector for power-line hazards
    if (level.routes && level.routes.length > 0) {
      this.routeRow.classList.remove('hidden');
      this.renderRouteButtons(level, selectedRoute);
    } else {
      this.routeRow.classList.add('hidden');
      this.routeButtons.innerHTML = '';
    }

    // Converse vs numeric slider controls
    if (level.type === 'converse-90') {
      this.tuneRow.classList.add('hidden');
      this.converseRow.classList.remove('hidden');
    } else {
      this.tuneRow.classList.remove('hidden');
      this.converseRow.classList.add('hidden');
      this.lengthSlider.min = String(level.minVal);
      this.lengthSlider.max = String(level.maxVal);
      this.lengthSlider.step = String(level.step);
      this.lengthSlider.value = String(level.initialGuess);
      this.lengthInput.min = String(level.minVal);
      this.lengthInput.max = String(level.maxVal);
      this.lengthInput.value = level.initialGuess.toFixed(1);
    }

    this.updateProofDisplay(level, level.initialGuess);
  }

  public renderRouteButtons(level: LevelConfig, selectedIdx: number): void {
    if (!level.routes) return;
    this.routeButtons.innerHTML = '';
    level.routes.forEach((route, idx) => {
      const btn = document.createElement('button');
      btn.className = `btn-route${idx === selectedIdx ? ' active' : ''}${route.hitsHazard ? ' danger-hint' : ''}`;
      btn.textContent = route.label;
      btn.addEventListener('click', () => this.callbacks.onRouteSelect(idx));
      this.routeButtons.appendChild(btn);
    });
  }

  public setControlValue(val: number): void {
    this.lengthSlider.value = String(val);
    this.lengthInput.value = val.toFixed(1);
    if (this.activeLevel) {
      this.updateProofDisplay(this.activeLevel, val);
    }
  }

  public updateProofDisplay(level: LevelConfig, currentValue: number): void {
    this.valReadout.textContent = `${currentValue.toFixed(1)} m`;

    const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

    let leftA2 = level.a * level.a;
    let leftB2 = level.b * level.b;
    let rightC2 = currentValue * currentValue;

    if (level.type === '2d-hypotenuse') {
      this.barLeftLbl.textContent = 'a²+b²';
      this.barRightLbl.textContent = 'c²';
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">a = ${fmt(level.a)} m (a² = ${fmt(leftA2)})</span><span style="color:var(--amber)">b = ${fmt(level.b)} m (b² = ${fmt(leftB2)})</span></div>
        <div class="eq-line"><span>a² + b² = <b>${fmt(leftA2 + leftB2)}</b></span><span style="color:var(--emerald)">Your c² = <b>${fmt(rightC2)}</b></span></div>
      `;
    } else if (level.type === '2d-missing-leg-b') {
      leftA2 = level.a * level.a;
      leftB2 = currentValue * currentValue;
      rightC2 = level.c * level.c;
      this.barLeftLbl.textContent = 'a²+b²';
      this.barRightLbl.textContent = 'c²';
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">a = ${fmt(level.a)} m (a² = ${fmt(leftA2)})</span><span style="color:var(--emerald)">c = ${fmt(level.c)} m (c² = ${fmt(rightC2)})</span></div>
        <div class="eq-line"><span>a² + your b² = <b>${fmt(leftA2 + leftB2)}</b></span><span style="color:var(--amber)">Need b² = ${fmt(rightC2 - leftA2)}</span></div>
      `;
    } else if (level.type === '2d-missing-leg-a') {
      leftA2 = currentValue * currentValue;
      leftB2 = level.b * level.b;
      rightC2 = level.c * level.c;
      this.barLeftLbl.textContent = 'a²+b²';
      this.barRightLbl.textContent = 'c²';
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--amber)">b = ${fmt(level.b)} m (b² = ${fmt(leftB2)})</span><span style="color:var(--emerald)">c = ${fmt(level.c)} m (c² = ${fmt(rightC2)})</span></div>
        <div class="eq-line"><span>your a² + b² = <b>${fmt(leftA2 + leftB2)}</b></span><span style="color:var(--cyan)">Need a² = ${fmt(rightC2 - leftB2)}</span></div>
      `;
    } else if (level.type === '3d-box-diagonal') {
      const l = level.boxL ?? 3;
      const w = level.boxW ?? 4;
      const h = level.boxH ?? 12;
      leftA2 = l * l + w * w;
      leftB2 = h * h;
      rightC2 = currentValue * currentValue;
      this.barLeftLbl.textContent = 'd²+h²';
      this.barRightLbl.textContent = 'D²';
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">l=${l}, w=${w} (d²=${l * l + w * w})</span><span style="color:var(--amber)">h=${h} (h²=${h * h})</span></div>
        <div class="eq-line"><span>l²+w²+h² = <b>${leftA2 + leftB2}</b></span><span style="color:var(--emerald)">Your D² = <b>${fmt(rightC2)}</b></span></div>
      `;
    } else {
      leftA2 = level.a * level.a;
      leftB2 = level.b * level.b;
      rightC2 = level.c * level.c;
      this.barLeftLbl.textContent = 'a²+b²';
      this.barRightLbl.textContent = 'c²';
      this.proofEq.innerHTML = `
        <div class="eq-line"><span style="color:var(--cyan)">a=${level.a} (a²=${leftA2})</span><span style="color:var(--amber)">b=${level.b} (b²=${leftB2})</span></div>
        <div class="eq-line"><span>a² + b² = <b>${leftA2 + leftB2}</b></span><span style="color:var(--emerald)">Brace c=${level.c} (c²=<b>${rightC2}</b>)</span></div>
      `;
    }

    // Update visual square-area proof comparison bars
    const maxArea = Math.max(leftA2 + leftB2, rightC2, 1) * 1.08;
    this.barA.style.width = `${Math.min(100, (leftA2 / maxArea) * 100)}%`;
    this.barB.style.width = `${Math.min(100, (leftB2 / maxArea) * 100)}%`;
    this.barC.style.width = `${Math.min(100, (rightC2 / maxArea) * 100)}%`;

    this.barC.classList.remove('short', 'long');
    const diff = currentValue - level.targetValue;
    if (level.type !== 'converse-90') {
      if (diff < -level.tolerance) this.barC.classList.add('short');
      else if (diff > level.tolerance) this.barC.classList.add('long');
    }
  }

  public showFeedback(text: string, tone: 'ok' | 'err' | 'warn'): void {
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.className = tone;
  }

  public clearFeedback(): void {
    this.feedbackBanner.className = 'hidden';
    this.feedbackBanner.textContent = '';
  }

  public showModal(
    title: string,
    body: string,
    actions: Array<{ label: string; primary?: boolean; onClick: () => void }>
  ): void {
    this.modalTitle.textContent = title;
    this.modalBody.textContent = body;
    this.modalActions.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.className = act.primary ? 'btn-primary' : 'btn-icon';
      btn.textContent = act.label;
      btn.addEventListener('click', act.onClick);
      this.modalActions.appendChild(btn);
    }
    this.modalOverlay.classList.remove('hidden');
  }

  public hideModal(): void {
    this.modalOverlay.classList.add('hidden');
  }
}
