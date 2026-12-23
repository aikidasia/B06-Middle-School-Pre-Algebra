import type { ObservatoryState } from '../types';
import { formatCoeff, formatExpanded } from '../math/missions';

export interface UIActions {
  onStartExpedition: () => void;
  onStartEndless: () => void;
  onToggleScale: () => void;
  onToggleMute: () => void;
  onShiftDecimal: (dir: 1 | -1) => void;
  onAdjustCoeff: (delta: number) => void;
  onSetCoeffDirect: (val: number) => void;
  onAdjustExp: (delta: number) => void;
  onAlignTermB: (dir: 1 | -1) => void;
  onSubmit: () => void;
  onResetDial: () => void;
}

export class ObservatoryUI {
  private root: HTMLElement;
  private actions: UIActions;
  private feedbackText = '';
  private feedbackKind: 'neutral' | 'good' | 'warn' | 'err' = 'neutral';
  private muted = false;
  private ready = false;

  // Persistent DOM refs
  private hudTop!: HTMLElement;
  private playStage!: HTMLElement;
  private lensCaption!: HTMLElement;
  private titleOverlay!: HTMLElement;
  private summaryOverlay!: HTMLElement;

  // Dynamic HUD nodes
  private scaleBadgeBtn!: HTMLButtonElement;
  private scaleLabelEl!: HTMLElement;
  private missionCountEl!: HTMLElement;
  private scoreEl!: HTMLElement;
  private multEl!: HTMLElement;
  private integrityEl!: HTMLElement;
  private muteBtn!: HTMLButtonElement;

  // Dynamic Console nodes
  private missionTagEl!: HTMLElement;
  private missionTierEl!: HTMLElement;
  private missionTitleEl!: HTMLElement;
  private missionDescEl!: HTMLElement;
  private exprCardEl!: HTMLElement;
  private alignBarEl!: HTMLElement;
  private readoutBoxEl!: HTMLElement;
  private focusPillEl!: HTMLElement;
  private sciReadoutEl!: HTMLElement;
  private computeGridEl!: HTMLElement;
  private coeffInputEl!: HTMLInputElement;
  private expValEl!: HTMLElement;
  private submitBtn!: HTMLButtonElement;
  private feedbackEl!: HTMLElement;
  private lensCapTitleEl!: HTMLElement;
  private lensCapSubEl!: HTMLElement;

  // Title/Summary nodes
  private startBtn!: HTMLButtonElement;
  private titleBestEl!: HTMLElement;
  private summaryTitleEl!: HTMLElement;
  private summarySubEl!: HTMLElement;
  private summaryStatsEl!: HTMLElement;

  constructor(root: HTMLElement, actions: UIActions) {
    this.root = root;
    this.actions = actions;
    this.buildDOM();
  }

  public setSceneReady(isReady: boolean): void {
    this.ready = isReady;
    if (this.startBtn) {
      this.startBtn.disabled = !isReady;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.muteBtn) {
      this.muteBtn.textContent = muted ? 'SFX OFF' : 'SFX ON';
    }
  }

  public setFeedback(text: string, kind: 'neutral' | 'good' | 'warn' | 'err' = 'neutral'): void {
    this.feedbackText = text;
    this.feedbackKind = kind;
    if (this.feedbackEl) {
      this.feedbackEl.textContent = text;
      this.feedbackEl.className = `feedback-bar ${kind === 'neutral' ? '' : kind}`;
    }
  }

  private buildDOM(): void {
    this.root.innerHTML = `
      <header class="hud-top hidden">
        <div class="hud-group">
          <button class="hud-pill scale-badge" id="btn-scale-toggle" title="Switch optical filter (Tab)">
            <span class="scale-dot"></span>
            <span id="hud-scale-label">RADIO TELESCOPE</span>
          </button>
          <div class="hud-pill">
            <div class="hud-stat">
              <span class="hud-label">Mission</span>
              <span class="hud-value" id="hud-mission">1 / 10</span>
            </div>
          </div>
        </div>
        <div class="hud-group">
          <div class="hud-pill">
            <div class="hud-stat">
              <span class="hud-label">Score</span>
              <span class="hud-value accent" id="hud-score">0</span>
            </div>
          </div>
          <div class="hud-pill">
            <div class="hud-stat">
              <span class="hud-label">Focus Chain</span>
              <span class="hud-value gold" id="hud-mult">x1</span>
            </div>
          </div>
          <div class="hud-pill" title="Lens Integrity">
            <div class="hud-stat">
              <span class="hud-label">Lens</span>
              <div class="integrity-cells" id="hud-integrity"></div>
            </div>
          </div>
          <button class="icon-btn" id="btn-mute" aria-label="Toggle Audio">SFX ON</button>
        </div>
      </header>

      <div class="lens-caption hidden" id="lens-caption">
        <div class="lens-caption-title" id="lens-cap-title">OPTICAL APERTURE · SHARP FOCUS</div>
        <div class="lens-caption-sub" id="lens-cap-sub">Drag ring or use buttons to shift decimal</div>
      </div>

      <main class="play-stage hidden" id="play-stage">
        <section class="console-panel" aria-label="Magnitude Dial Console">
          <div class="mission-meta">
            <span class="mission-tag" id="mission-tag">NORMALIZATION</span>
            <span class="mission-tier" id="mission-tier">TIER 1 · COSMIC</span>
          </div>
          <h2 class="mission-title" id="mission-title">Orbital Relay Calibration</h2>
          <p class="mission-desc" id="mission-desc"></p>

          <div class="expr-card" id="expr-card"></div>
          <div class="align-bar" id="align-bar" style="display:none;"></div>

          <div class="readout-box" id="readout-box">
            <span class="focus-pill sharp" id="focus-pill">SHARP FOCUS · 1 ≤ a &lt; 10</span>
            <div class="sci-readout" id="sci-readout"></div>
          </div>

          <div class="dial-section">
            <div class="shift-row">
              <button class="ctrl-btn" id="btn-shift-left" title="Divide coefficient by 10, Exponent +1 (Left Arrow)">
                <span>← Shift Decimal Left</span>
                <span class="sub">÷10 · Exp +1</span>
              </button>
              <button class="ctrl-btn" id="btn-shift-right" title="Multiply coefficient by 10, Exponent -1 (Right Arrow)">
                <span>Shift Decimal Right →</span>
                <span class="sub">×10 · Exp −1</span>
              </button>
            </div>

            <div class="compute-grid" id="compute-grid">
              <div class="dial-card">
                <div class="dial-card-hdr">
                  <span>Coefficient (a)</span>
                  <span style="color:var(--accent)">[1, 10)</span>
                </div>
                <input type="number" step="any" class="coeff-input" id="coeff-input" aria-label="Coefficient" />
                <div class="step-row">
                  <button class="ctrl-btn small" data-dc="-1">-1</button>
                  <button class="ctrl-btn small" data-dc="-0.1">-.1</button>
                  <button class="ctrl-btn small" data-dc="0.1">+.1</button>
                  <button class="ctrl-btn small" data-dc="1">+1</button>
                </div>
              </div>
              <div class="dial-card">
                <div class="dial-card-hdr">
                  <span>Power of 10 (b)</span>
                  <span id="exp-val-badge" style="color:var(--accent-2)">10^0</span>
                </div>
                <div class="step-row" style="margin-top:auto;">
                  <button class="ctrl-btn small" data-de="-5">-5</button>
                  <button class="ctrl-btn small" data-de="-1">-1</button>
                  <button class="ctrl-btn small" data-de="1">+1</button>
                  <button class="ctrl-btn small" data-de="5">+5</button>
                </div>
              </div>
            </div>
          </div>

          <div class="action-row">
            <button class="icon-btn" id="btn-reset" title="Reset dial to mission start">Reset</button>
            <button class="primary-btn" id="btn-submit">Lock In Focus</button>
          </div>
          <div class="feedback-bar" id="feedback-bar"></div>
        </section>
      </main>

      <!-- Title Overlay -->
      <div class="overlay-backdrop" id="title-overlay">
        <div class="modal-card">
          <div class="title-eyebrow">GRADE 8 MATH · EXTREME SCALES LAB</div>
          <h1 class="title-main">MAGNITUDE DIAL OBSERVATORY</h1>
          <p class="title-sub">
            Switch between the <strong>Radio Telescope (10¹² m)</strong> and <strong>Electron Microscope (10⁻⁸ m)</strong>.
            Normalize coefficients into <strong>[1, 10)</strong> and compute across cosmic &amp; nanoscale measurements.
          </p>
          <div class="guide-grid">
            <div class="guide-item">
              <div class="guide-num">01 · FOCUS LENS</div>
              <div class="guide-text">Values outside [1, 10) blur the lens. Shift the decimal &amp; exponent together to sharpen.</div>
            </div>
            <div class="guide-item">
              <div class="guide-num">02 · SCALE OPS</div>
              <div class="guide-text">Multiply, divide, or align powers of 10 before adding &amp; subtracting extreme scales.</div>
            </div>
            <div class="guide-item">
              <div class="guide-num">03 · FOCUS CHAIN</div>
              <div class="guide-text">Link consecutive first-try locks to charge the logarithmic zoom rings up to <strong>×5</strong>.</div>
            </div>
          </div>
          <div id="title-best" class="title-eyebrow" style="color:var(--accent-2); min-height:16px;"></div>
          <div class="modal-actions">
            <button class="primary-btn" id="btn-start" style="max-width:280px;">Launch Observatory</button>
            <button class="secondary-btn" id="btn-start-endless">Endless Lab</button>
          </div>
        </div>
      </div>

      <!-- Summary / Game Over Overlay -->
      <div class="overlay-backdrop hidden" id="summary-overlay">
        <div class="modal-card">
          <div class="title-eyebrow">OBSERVATORY LOG COMPLETE</div>
          <h2 class="title-main" id="summary-title">EXPEDITION CALIBRATED</h2>
          <p class="title-sub" id="summary-sub"></p>
          <div class="summary-stats" id="summary-stats"></div>
          <div class="modal-actions">
            <button class="primary-btn" id="btn-replay" style="max-width:230px;">Play Again</button>
            <button class="secondary-btn" id="btn-endless">Endless Lab</button>
          </div>
        </div>
      </div>
    `;

    // Bind refs
    this.hudTop = this.root.querySelector('.hud-top') as HTMLElement;
    this.playStage = this.root.querySelector('#play-stage') as HTMLElement;
    this.lensCaption = this.root.querySelector('#lens-caption') as HTMLElement;
    this.titleOverlay = this.root.querySelector('#title-overlay') as HTMLElement;
    this.summaryOverlay = this.root.querySelector('#summary-overlay') as HTMLElement;

    this.scaleBadgeBtn = this.root.querySelector('#btn-scale-toggle') as HTMLButtonElement;
    this.scaleLabelEl = this.root.querySelector('#hud-scale-label') as HTMLElement;
    this.missionCountEl = this.root.querySelector('#hud-mission') as HTMLElement;
    this.scoreEl = this.root.querySelector('#hud-score') as HTMLElement;
    this.multEl = this.root.querySelector('#hud-mult') as HTMLElement;
    this.integrityEl = this.root.querySelector('#hud-integrity') as HTMLElement;
    this.muteBtn = this.root.querySelector('#btn-mute') as HTMLButtonElement;

    this.missionTagEl = this.root.querySelector('#mission-tag') as HTMLElement;
    this.missionTierEl = this.root.querySelector('#mission-tier') as HTMLElement;
    this.missionTitleEl = this.root.querySelector('#mission-title') as HTMLElement;
    this.missionDescEl = this.root.querySelector('#mission-desc') as HTMLElement;
    this.exprCardEl = this.root.querySelector('#expr-card') as HTMLElement;
    this.alignBarEl = this.root.querySelector('#align-bar') as HTMLElement;
    this.readoutBoxEl = this.root.querySelector('#readout-box') as HTMLElement;
    this.focusPillEl = this.root.querySelector('#focus-pill') as HTMLElement;
    this.sciReadoutEl = this.root.querySelector('#sci-readout') as HTMLElement;
    this.computeGridEl = this.root.querySelector('#compute-grid') as HTMLElement;
    this.coeffInputEl = this.root.querySelector('#coeff-input') as HTMLInputElement;
    this.expValEl = this.root.querySelector('#exp-val-badge') as HTMLElement;
    this.submitBtn = this.root.querySelector('#btn-submit') as HTMLButtonElement;
    this.feedbackEl = this.root.querySelector('#feedback-bar') as HTMLElement;
    this.lensCapTitleEl = this.root.querySelector('#lens-cap-title') as HTMLElement;
    this.lensCapSubEl = this.root.querySelector('#lens-cap-sub') as HTMLElement;

    this.startBtn = this.root.querySelector('#btn-start') as HTMLButtonElement;
    this.titleBestEl = this.root.querySelector('#title-best') as HTMLElement;
    this.summaryTitleEl = this.root.querySelector('#summary-title') as HTMLElement;
    this.summarySubEl = this.root.querySelector('#summary-sub') as HTMLElement;
    this.summaryStatsEl = this.root.querySelector('#summary-stats') as HTMLElement;

    // Event listeners
    this.startBtn.addEventListener('click', () => {
      if (!this.ready) return;
      this.actions.onStartExpedition();
    });
    this.root.querySelector('#btn-start-endless')?.addEventListener('click', () => {
      if (!this.ready) return;
      this.actions.onStartEndless();
    });
    this.root.querySelector('#btn-replay')?.addEventListener('click', () => this.actions.onStartExpedition());
    this.root.querySelector('#btn-endless')?.addEventListener('click', () => this.actions.onStartEndless());

    this.scaleBadgeBtn.addEventListener('click', () => this.actions.onToggleScale());
    this.muteBtn.addEventListener('click', () => this.actions.onToggleMute());

    this.root.querySelector('#btn-shift-left')?.addEventListener('click', () => this.actions.onShiftDecimal(1));
    this.root.querySelector('#btn-shift-right')?.addEventListener('click', () => this.actions.onShiftDecimal(-1));
    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.actions.onResetDial());
    this.submitBtn.addEventListener('click', () => this.actions.onSubmit());

    this.root.querySelectorAll<HTMLButtonElement>('[data-dc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = parseFloat(btn.dataset.dc || '0');
        if (Number.isFinite(delta)) this.actions.onAdjustCoeff(delta);
      });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-de]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = parseInt(btn.dataset.de || '0', 10);
        if (Number.isFinite(delta)) this.actions.onAdjustExp(delta);
      });
    });

    this.coeffInputEl.addEventListener('change', () => {
      const val = parseFloat(this.coeffInputEl.value);
      if (Number.isFinite(val)) this.actions.onSetCoeffDirect(val);
    });
    this.coeffInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const val = parseFloat(this.coeffInputEl.value);
        if (Number.isFinite(val)) this.actions.onSetCoeffDirect(val);
        this.actions.onSubmit();
      }
    });
  }

  public render(state: ObservatoryState): void {
    document.body.dataset.scale = state.scale;

    // Overlays
    const isTitle = state.screen === 'title';
    const isPlaying = state.screen === 'playing';
    const isSummary = state.screen === 'gameover';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.summaryOverlay.classList.toggle('hidden', !isSummary);
    this.hudTop.classList.toggle('hidden', !isPlaying);
    this.playStage.classList.toggle('hidden', !isPlaying);
    this.lensCaption.classList.toggle('hidden', !isPlaying);

    if (isTitle) {
      this.titleBestEl.textContent = state.highScore > 0 ? `BEST OBSERVATORY SCORE: ${state.highScore}` : '';
      return;
    }

    if (isSummary) {
      const clearedAll = state.mode === 'expedition' && state.lives > 0 && state.completedCount >= state.totalExpeditionMissions;
      this.summaryTitleEl.textContent = clearedAll ? 'EXPEDITION CALIBRATED' : state.lives <= 0 ? 'LENS OVERLOADED' : 'LAB SESSION LOGGED';
      this.summarySubEl.textContent = clearedAll
        ? 'Every cosmic and nanoscale instrument is locked into sharp scientific notation!'
        : 'Review your telemetry below and launch another calibration sweep.';
      const acc = state.attemptsCount > 0 ? Math.round((state.completedCount / state.attemptsCount) * 100) : 100;
      this.summaryStatsEl.innerHTML = `
        <div class="stat-box"><div class="stat-box-val">${state.score}</div><div class="stat-box-lbl">Score</div></div>
        <div class="stat-box"><div class="stat-box-val">${state.highScore}</div><div class="stat-box-lbl">Best</div></div>
        <div class="stat-box"><div class="stat-box-val">${acc}%</div><div class="stat-box-lbl">Accuracy</div></div>
        <div class="stat-box"><div class="stat-box-val">×${Math.min(5, 1 + state.maxStreak)}</div><div class="stat-box-lbl">Max Chain</div></div>
      `;
      return;
    }

    // Playing HUD
    this.scaleLabelEl.textContent = state.scale === 'telescope' ? 'RADIO TELESCOPE' : 'ELECTRON MICROSCOPE';
    this.missionCountEl.textContent =
      state.mode === 'expedition'
        ? `${state.missionIndex + 1} / ${state.totalExpeditionMissions}`
        : `#${state.missionIndex + 1}`;
    this.scoreEl.textContent = `${state.score}`;
    this.multEl.textContent = `×${state.multiplier}`;

    // Lens integrity cells
    let cellsHtml = '';
    for (let i = 0; i < state.maxLives; i++) {
      cellsHtml += `<span class="integrity-cell ${i < state.lives ? '' : 'lost'}"></span>`;
    }
    this.integrityEl.innerHTML = cellsHtml;

    const m = state.currentMission;
    if (!m) return;

    const typeLabels: Record<string, string> = {
      normalize: 'NORMALIZATION',
      multiply: 'MULTIPLY SCALES',
      divide: 'DIVIDE SCALES',
      add: 'ALIGN & ADD',
      subtract: 'ALIGN & SUBTRACT',
    };
    this.missionTagEl.textContent = typeLabels[m.type] || m.type.toUpperCase();
    this.missionTierEl.textContent = `TIER ${m.tier} · ${m.scale === 'telescope' ? 'COSMIC' : 'NANO'}`;
    this.missionTitleEl.textContent = m.title;
    this.missionDescEl.textContent = m.description;

    // Expression Box
    if (m.type === 'normalize') {
      const rawHtml = m.showExpandedA
        ? `<span class="expr-term">${formatExpanded(m.termA.coeff)} ${m.unit}</span>`
        : `<span class="expr-term">${formatCoeff(m.termA.coeff)} × 10<sup>${m.termA.exp}</sup> ${m.unit}</span>`;
      this.exprCardEl.innerHTML = `
        <div class="expr-row">${rawHtml}</div>
        <div class="expr-hint">Raw sensor reading — re-index so 1 ≤ a &lt; 10</div>
      `;
      this.alignBarEl.style.display = 'none';
    } else if (m.type === 'multiply' || m.type === 'divide') {
      const sym = m.type === 'multiply' ? '×' : '÷';
      const rule =
        m.type === 'multiply'
          ? 'Rule: Multiply coefficients, ADD exponents'
          : 'Rule: Divide coefficients, SUBTRACT exponents';
      const b = m.termB!;
      this.exprCardEl.innerHTML = `
        <div class="expr-row">
          <span class="expr-term">${formatCoeff(m.termA.coeff)} × 10<sup>${m.termA.exp}</sup></span>
          <span class="expr-op">${sym}</span>
          <span class="expr-term">${formatCoeff(b.coeff)} × 10<sup>${b.exp}</sup></span>
        </div>
        <div class="expr-hint">${rule}</div>
      `;
      this.alignBarEl.style.display = 'none';
    } else {
      // Add / Subtract with exponent alignment
      const sym = m.type === 'add' ? '+' : '−';
      const termBCls = state.isAligned ? 'aligned' : 'needs-align';
      this.exprCardEl.innerHTML = `
        <div class="expr-row">
          <span class="expr-term aligned">${formatCoeff(m.termA.coeff)} × 10<sup>${m.termA.exp}</sup></span>
          <span class="expr-op">${sym}</span>
          <span class="expr-term ${termBCls}">${formatCoeff(state.alignCoeffB)} × 10<sup>${state.alignExpB}</sup></span>
        </div>
        <div class="expr-hint">${
          state.isAligned
            ? `Exponents aligned at 10^${m.termA.exp}! Now ${m.type} coefficients & normalize.`
            : `Step 1: Shift Term B’s exponent to match 10^${m.termA.exp}`
        }</div>
      `;
      this.alignBarEl.style.display = 'flex';
      this.alignBarEl.className = `align-bar ${state.isAligned ? 'aligned' : ''}`;
      this.alignBarEl.innerHTML = `
        <span class="align-label">${state.isAligned ? '✓ Term B Aligned' : 'Align Term B Exponent:'}</span>
        <div class="align-btns">
          <button class="ctrl-btn small" id="btn-align-up">÷10 · Exp+1</button>
          <button class="ctrl-btn small" id="btn-align-down">×10 · Exp−1</button>
        </div>
      `;
      this.alignBarEl.querySelector('#btn-align-up')?.addEventListener('click', () => this.actions.onAlignTermB(1));
      this.alignBarEl.querySelector('#btn-align-down')?.addEventListener('click', () => this.actions.onAlignTermB(-1));
    }

    // Live Readout Box & Blur status
    const blurred = state.isBlurred;
    this.readoutBoxEl.className = `readout-box ${blurred ? 'blurred' : 'focused'}`;
    if (blurred) {
      const reason = !state.isAligned
        ? 'MISALIGNED EXPONENTS'
        : Math.abs(state.playerCoeff) >= 10
          ? 'LENS BLURRED · a ≥ 10 (SHIFT LEFT)'
          : 'LENS BLURRED · a < 1 (SHIFT RIGHT)';
      this.focusPillEl.className = 'focus-pill blur';
      this.focusPillEl.textContent = reason;
    } else {
      this.focusPillEl.className = 'focus-pill sharp';
      this.focusPillEl.textContent = 'SHARP FOCUS · 1 ≤ a < 10';
    }

    const unitLabel = m.unit === '×' ? '×' : m.unit;
    this.sciReadoutEl.innerHTML = `
      <span class="sci-coeff">${formatCoeff(state.playerCoeff)}</span>
      <span>× 10<sup class="sci-exp">${state.playerExp}</sup></span>
      <span class="sci-unit">${unitLabel}</span>
    `;

    // Show compute controls for binary operations (hidden in pure normalize mode or during post-compute re-index)
    const showCompute = m.type !== 'normalize' && !state.needsReindex;
    this.computeGridEl.style.display = showCompute ? 'grid' : 'none';
    if (showCompute) {
      if (document.activeElement !== this.coeffInputEl) {
        this.coeffInputEl.value = formatCoeff(state.playerCoeff);
      }
      this.expValEl.textContent = `10^${state.playerExp}`;
    }

    // Submit CTA copy & color
    if (state.needsReindex) {
      this.submitBtn.textContent = state.isNormalized ? 'Lock In Normalized Answer' : 'Re-Index to [1, 10) First';
      this.submitBtn.className = `primary-btn ${state.isNormalized ? '' : 'warn'}`;
    } else {
      this.submitBtn.textContent = blurred ? 'Lock In (Lens Blurred)' : 'Lock In Focus';
      this.submitBtn.className = `primary-btn ${blurred ? 'warn' : ''}`;
    }

    // Optical aperture bottom-left caption
    this.lensCaption.className = `lens-caption ${blurred ? 'blurred' : ''}`;
    this.lensCapTitleEl.textContent = blurred
      ? 'LENS DEFOCUSED · RE-INDEX REQUIRED'
      : `OPTICAL LOCK · ${state.scale === 'telescope' ? 'COSMIC' : 'NANOSCALE'} SHARP`;
    this.lensCapSubEl.textContent =
      state.scale === 'telescope'
        ? 'Cosmic Range (10⁶–10²² m) · Drag ring or ← / →'
        : 'Nanoscale (10⁻¹⁵–10⁻⁴ m) · Drag ring or ← / →';

    this.setFeedback(this.feedbackText, this.feedbackKind);
    this.setMuted(this.muted);
  }
}
