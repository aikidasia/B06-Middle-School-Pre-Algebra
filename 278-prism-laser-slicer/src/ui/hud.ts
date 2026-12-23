import type { GameHudSnapshot, ShapeType } from '../types';
import type { GameController } from '../game/controller';

const SHAPE_CARDS: Array<{ id: ShapeType; label: string; svg: string }> = [
  {
    id: 'triangle',
    label: 'Triangle',
    svg: '<polygon points="18,4 32,30 4,30"/>',
  },
  {
    id: 'rectangle',
    label: 'Rectangle',
    svg: '<rect x="5" y="8" width="26" height="20" rx="1"/>',
  },
  {
    id: 'trapezoid',
    label: 'Trapezoid',
    svg: '<polygon points="10,8 26,8 33,28 3,28"/>',
  },
  {
    id: 'pentagon',
    label: 'Pentagon',
    svg: '<polygon points="18,3 33,14 27,31 9,31 3,14"/>',
  },
  {
    id: 'hexagon',
    label: 'Hexagon',
    svg: '<polygon points="10,5 26,5 34,18 26,31 10,31 2,18"/>',
  },
];

export class StudioHud {
  private readonly root: HTMLElement;
  private readonly controller: GameController;

  // Screens
  private readonly titleOverlay: HTMLElement;
  private readonly gameplayHud: HTMLElement;
  private readonly gameoverOverlay: HTMLElement;
  private readonly startStudioBtn: HTMLButtonElement;
  private readonly startRushBtn: HTMLButtonElement;

  // Top bar
  private readonly stageBadge: HTMLElement;
  private readonly solidTitle: HTMLElement;
  private readonly layerPill: HTMLElement;
  private readonly hintBanner: HTMLElement;
  private readonly scoreVal: HTMLElement;
  private readonly streakVal: HTMLElement;
  private readonly timerBox: HTMLElement;
  private readonly timerVal: HTMLElement;
  private readonly muteBtn: HTMLButtonElement;

  // Plane controls
  private readonly pitchSlider: HTMLInputElement;
  private readonly yawSlider: HTMLInputElement;
  private readonly offsetSlider: HTMLInputElement;
  private readonly pitchVal: HTMLElement;
  private readonly yawVal: HTMLElement;
  private readonly offsetVal: HTMLElement;
  private readonly deltaReadout: HTMLElement;
  private readonly alignBarFill: HTMLElement;

  // Prediction & fire
  private readonly shapeButtons = new Map<ShapeType, HTMLButtonElement>();
  private readonly fireBtn: HTMLButtonElement;

  // Result toast
  private readonly resultPanel: HTMLElement;
  private readonly resultBadge: HTMLElement;
  private readonly resultTitle: HTMLElement;
  private readonly resultBonus: HTMLElement;
  private readonly resultFact: HTMLElement;
  private readonly nextBtn: HTMLButtonElement;

  // Game Over summary
  private readonly goTitle: HTMLElement;
  private readonly goScore: HTMLElement;
  private readonly goBest: HTMLElement;
  private readonly goAccuracy: HTMLElement;
  private readonly goCuts: HTMLElement;

  constructor(root: HTMLElement, controller: GameController) {
    this.root = root;
    this.controller = controller;
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;

    this.root.innerHTML = `
      <!-- TITLE OVERLAY -->
      <section class="overlay title-overlay" id="title-overlay">
        <div class="title-card">
          <div class="eyebrow">GRADE 7 GEOMETRY · 3D OPTICAL LAB</div>
          <h1 class="game-title">PRISM LASER SLICER</h1>
          <p class="title-sub">
            Steer a 3D laser plane through translucent prisms &amp; pyramids, predict the 2D cross-section polygon, and slice open the crystal to reveal the true facet.
          </p>
          <div class="title-actions">
            <button id="btn-start-studio" class="cta-btn primary" data-gate="loading" disabled>
              <span class="cta-label">STUDIO MODE</span>
              <span class="cta-meta">10 Guided &amp; Layered Stages</span>
            </button>
            <button id="btn-start-rush" class="cta-btn accent" data-gate="loading" disabled>
              <span class="cta-label">TIME-TRIAL RUSH</span>
              <span class="cta-meta">90s Speed &amp; Streak Run</span>
            </button>
          </div>
          <div class="controls-hint">
            ${
              isCoarse
                ? 'Drag crystal to orbit · Tap presets &amp; sliders to aim · Pick 2D shape &amp; SLICE'
                : 'Drag to Orbit · Scroll to Zoom · W/A/S/D or Sliders to Aim · 1/2/3 Snap · Space to Slice'
            }
          </div>
        </div>
      </section>

      <!-- GAMEPLAY HUD -->
      <section class="gameplay-hud hidden" id="gameplay-hud">
        <header class="hud-top">
          <div class="hud-plate solid-info">
            <div class="solid-meta-row">
              <span class="stage-badge" id="hud-stage">STAGE 01</span>
              <span class="layer-pill hidden" id="hud-layer">LAYER 1/2</span>
            </div>
            <div class="solid-name" id="hud-solid">Right Rectangular Prism</div>
          </div>

          <div class="hud-plate hint-plate" id="hud-hint">
            Align a HORIZONTAL cut (0°) across the prism.
          </div>

          <div class="hud-stats">
            <div class="hud-plate stat-chip hidden" id="hud-timer-box">
              <span class="stat-label">TIME</span>
              <span class="stat-value mono" id="hud-timer">90s</span>
            </div>
            <div class="hud-plate stat-chip">
              <span class="stat-label">SCORE</span>
              <span class="stat-value mono" id="hud-score">0</span>
            </div>
            <div class="hud-plate stat-chip">
              <span class="stat-label">STREAK</span>
              <span class="stat-value mono" id="hud-streak">x1</span>
            </div>
            <button class="icon-btn" id="btn-mute" title="Toggle Audio" aria-label="Toggle Audio">🔊</button>
            <button class="icon-btn" id="btn-menu" title="Menu" aria-label="Menu">☰</button>
          </div>
        </header>

        <!-- REVEAL RESULT BANNER -->
        <aside class="result-panel hidden" id="result-panel">
          <div class="result-header">
            <span class="result-badge" id="result-badge">MATCH</span>
            <span class="result-bonus mono" id="result-bonus">+200 PTS</span>
          </div>
          <div class="result-title" id="result-title">HEXAGON</div>
          <p class="result-fact" id="result-fact"></p>
          <button class="cta-btn primary compact" id="btn-next">NEXT CRYSTAL →</button>
        </aside>

        <!-- BOTTOM DOCK -->
        <footer class="hud-bottom">
          <!-- LEFT: PLANE CALIBRATION -->
          <div class="hud-plate dock-panel plane-panel">
            <div class="panel-head">
              <span class="panel-title">LASER PLANE</span>
              <span class="delta-pill mono" id="hud-delta">Δ 12.0°</span>
            </div>
            <div class="align-bar">
              <div class="align-bar-fill" id="align-bar-fill"></div>
            </div>
            <div class="preset-row">
              <button class="preset-btn" data-preset="horizontal">HORIZ 0°</button>
              <button class="preset-btn" data-preset="vertical">VERT 90°</button>
              <button class="preset-btn" data-preset="diagonal">DIAG 48°</button>
            </div>
            <div class="sliders-grid">
              <label class="slider-row">
                <span class="slider-lbl">PITCH</span>
                <input type="range" id="sl-pitch" min="-90" max="90" step="1" value="30" />
                <span class="slider-num mono" id="val-pitch">30°</span>
              </label>
              <label class="slider-row">
                <span class="slider-lbl">YAW</span>
                <input type="range" id="sl-yaw" min="-180" max="180" step="1" value="15" />
                <span class="slider-num mono" id="val-yaw">15°</span>
              </label>
              <label class="slider-row">
                <span class="slider-lbl">OFFSET</span>
                <input type="range" id="sl-offset" min="-0.85" max="0.85" step="0.02" value="0" />
                <span class="slider-num mono" id="val-offset">0.00</span>
              </label>
            </div>
          </div>

          <!-- RIGHT: 2D CROSS-SECTION PREDICTION + FIRE -->
          <div class="hud-plate dock-panel predict-panel">
            <div class="panel-head">
              <span class="panel-title">PREDICT 2D CROSS-SECTION</span>
            </div>
            <div class="shape-grid" id="shape-grid">
              ${SHAPE_CARDS.map(
                (c) => `
                <button class="shape-card" data-shape="${c.id}">
                  <svg viewBox="0 0 36 36" class="shape-svg" aria-hidden="true">${c.svg}</svg>
                  <span class="shape-name">${c.label}</span>
                </button>
              `,
              ).join('')}
            </div>
            <button class="fire-btn" id="btn-fire" disabled>
              SELECT 2D SHAPE TO SLICE
            </button>
          </div>
        </footer>
      </section>

      <!-- GAME OVER / STUDIO COMPLETE OVERLAY -->
      <section class="overlay gameover-overlay hidden" id="gameover-overlay">
        <div class="title-card">
          <div class="eyebrow">OPTICAL SESSION COMPLETE</div>
          <h2 class="game-title" id="go-title">STUDIO COMPLETE</h2>
          <div class="summary-grid">
            <div class="summary-item">
              <span class="stat-label">FINAL SCORE</span>
              <span class="summary-val mono" id="go-score">0</span>
            </div>
            <div class="summary-item">
              <span class="stat-label">BEST SCORE</span>
              <span class="summary-val mono" id="go-best">0</span>
            </div>
            <div class="summary-item">
              <span class="stat-label">ACCURACY</span>
              <span class="summary-val mono" id="go-acc">100%</span>
            </div>
            <div class="summary-item">
              <span class="stat-label">CRYSTALS SLICED</span>
              <span class="summary-val mono" id="go-cuts">0</span>
            </div>
          </div>
          <div class="title-actions">
            <button id="btn-retry" class="cta-btn primary">PLAY AGAIN</button>
            <button id="btn-back-title" class="cta-btn accent">MAIN MENU</button>
          </div>
        </div>
      </section>
    `;

    // Bind refs
    this.titleOverlay = this.q('#title-overlay');
    this.gameplayHud = this.q('#gameplay-hud');
    this.gameoverOverlay = this.q('#gameover-overlay');
    this.startStudioBtn = this.q('#btn-start-studio');
    this.startRushBtn = this.q('#btn-start-rush');

    this.stageBadge = this.q('#hud-stage');
    this.solidTitle = this.q('#hud-solid');
    this.layerPill = this.q('#hud-layer');
    this.hintBanner = this.q('#hud-hint');
    this.scoreVal = this.q('#hud-score');
    this.streakVal = this.q('#hud-streak');
    this.timerBox = this.q('#hud-timer-box');
    this.timerVal = this.q('#hud-timer');
    this.muteBtn = this.q('#btn-mute');

    this.pitchSlider = this.q('#sl-pitch');
    this.yawSlider = this.q('#sl-yaw');
    this.offsetSlider = this.q('#sl-offset');
    this.pitchVal = this.q('#val-pitch');
    this.yawVal = this.q('#val-yaw');
    this.offsetVal = this.q('#val-offset');
    this.deltaReadout = this.q('#hud-delta');
    this.alignBarFill = this.q('#align-bar-fill');

    this.fireBtn = this.q('#btn-fire');
    this.resultPanel = this.q('#result-panel');
    this.resultBadge = this.q('#result-badge');
    this.resultTitle = this.q('#result-title');
    this.resultBonus = this.q('#result-bonus');
    this.resultFact = this.q('#result-fact');
    this.nextBtn = this.q('#btn-next');

    this.goTitle = this.q('#go-title');
    this.goScore = this.q('#go-score');
    this.goBest = this.q('#go-best');
    this.goAccuracy = this.q('#go-acc');
    this.goCuts = this.q('#go-cuts');

    // Event bindings
    this.startStudioBtn.addEventListener('click', () => this.controller.startMode('studio'));
    this.startRushBtn.addEventListener('click', () => this.controller.startMode('rush'));
    this.q('#btn-retry').addEventListener('click', () => {
      const snap = this.controller.getHudSnapshot();
      this.controller.startMode(snap.mode);
    });
    this.q('#btn-back-title').addEventListener('click', () => this.controller.returnToTitle());
    this.q('#btn-menu').addEventListener('click', () => this.controller.returnToTitle());
    this.muteBtn.addEventListener('click', () => this.controller.toggleMute());

    this.root.querySelectorAll<HTMLButtonElement>('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset as 'horizontal' | 'vertical' | 'diagonal';
        this.controller.snapPreset(preset);
      });
    });

    this.pitchSlider.addEventListener('input', () => {
      this.controller.setPlane({ pitch: Number(this.pitchSlider.value) });
    });
    this.yawSlider.addEventListener('input', () => {
      this.controller.setPlane({ yaw: Number(this.yawSlider.value) });
    });
    this.offsetSlider.addEventListener('input', () => {
      this.controller.setPlane({ offset: Number(this.offsetSlider.value) });
    });

    this.root.querySelectorAll<HTMLButtonElement>('.shape-card').forEach((btn) => {
      const shape = btn.dataset.shape as ShapeType;
      this.shapeButtons.set(shape, btn);
      btn.addEventListener('click', () => this.controller.selectPrediction(shape));
    });

    this.fireBtn.addEventListener('click', () => this.controller.fireLaser());
    this.nextBtn.addEventListener('click', () => this.controller.nextStep());

    this.controller.on('hud', (snap) => this.render(snap));
  }

  private q<T extends HTMLElement>(selector: string): T {
    const el = this.root.querySelector<T>(selector);
    if (!el) throw new Error(`Missing HUD element: ${selector}`);
    return el;
  }

  public markReady(): void {
    this.startStudioBtn.disabled = false;
    this.startRushBtn.disabled = false;
    this.startStudioBtn.dataset.gate = 'ready';
    this.startRushBtn.dataset.gate = 'ready';
  }

  public render(snap: GameHudSnapshot): void {
    this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
    this.gameplayHud.classList.toggle('hidden', snap.screen !== 'playing');
    this.gameoverOverlay.classList.toggle('hidden', snap.screen !== 'gameover');

    if (snap.screen === 'gameover') {
      this.goTitle.textContent =
        snap.mode === 'studio' ? 'STUDIO CAMPAIGN COMPLETE' : 'TIME-TRIAL COMPLETE';
      this.goScore.textContent = String(snap.score);
      this.goBest.textContent = String(snap.bestScore);
      this.goAccuracy.textContent = `${snap.accuracyPct}%`;
      this.goCuts.textContent = String(snap.cutsCompleted);
      return;
    }

    if (snap.screen !== 'playing') return;

    this.stageBadge.textContent =
      snap.mode === 'studio'
        ? `${snap.challengeTitle}`
        : `RUSH · CUT #${snap.cutsCompleted + 1}`;
    this.solidTitle.textContent = snap.solidName;

    if (snap.totalLayers > 1) {
      this.layerPill.classList.remove('hidden');
      this.layerPill.textContent = snap.isWarping
        ? `WARPING CORE ${snap.layerIndex + 1}/${snap.totalLayers}`
        : `GEODE LAYER ${snap.layerIndex + 1}/${snap.totalLayers}`;
      this.layerPill.classList.toggle('warping', snap.isWarping);
    } else {
      this.layerPill.classList.add('hidden');
    }

    this.hintBanner.textContent = snap.promptHint;
    this.scoreVal.textContent = String(snap.score);
    const mult = Math.min(5, 1 + Math.floor(snap.streak / 2));
    this.streakVal.textContent = snap.streak > 0 ? `${snap.streak} (x${mult})` : 'x1';

    this.timerBox.classList.toggle('hidden', snap.mode !== 'rush');
    if (snap.mode === 'rush') {
      const secs = Math.ceil(snap.timeRemaining);
      this.timerVal.textContent = `${secs}s`;
      this.timerBox.classList.toggle('urgent', secs <= 10);
    }

    this.muteBtn.textContent = snap.muted ? '🔇' : '🔊';

    // Sliders & angle readout
    this.pitchSlider.value = String(snap.plane.pitch);
    this.yawSlider.value = String(snap.plane.yaw);
    this.offsetSlider.value = String(snap.plane.offset);
    this.pitchVal.textContent = `${snap.plane.pitch.toFixed(0)}°`;
    this.yawVal.textContent = `${snap.plane.yaw.toFixed(0)}°`;
    this.offsetVal.textContent = snap.plane.offset.toFixed(2);

    this.deltaReadout.textContent = snap.inPrecisionZone
      ? `LOCKED Δ ${snap.angleDeltaDeg.toFixed(1)}°`
      : `Δ ${snap.angleDeltaDeg.toFixed(1)}°`;
    this.deltaReadout.classList.toggle('locked', snap.inPrecisionZone);

    this.alignBarFill.style.width = `${Math.round(snap.alignmentRatio * 100)}%`;
    this.alignBarFill.classList.toggle('locked', snap.inPrecisionZone);

    // Shape prediction cards
    for (const [shape, btn] of this.shapeButtons.entries()) {
      btn.classList.toggle('selected', snap.selectedPrediction === shape);
      btn.disabled = snap.phase !== 'aiming';
    }

    // Fire button state
    const canFire =
      snap.phase === 'aiming' && snap.selectedPrediction !== null && snap.hasIntersection;
    this.fireBtn.disabled = !canFire;
    if (snap.phase !== 'aiming') {
      this.fireBtn.textContent = 'LASER FIRED';
    } else if (!snap.hasIntersection) {
      this.fireBtn.textContent = 'MOVE PLANE INTO CRYSTAL';
    } else if (!snap.selectedPrediction) {
      this.fireBtn.textContent = 'PICK 2D SHAPE TO SLICE';
    } else {
      this.fireBtn.textContent = `FIRE LASER · ${snap.selectedPrediction.toUpperCase()}`;
    }

    // Result reveal panel
    const showResult = snap.phase === 'revealed' && snap.lastOutcome !== null;
    this.resultPanel.classList.toggle('hidden', !showResult);
    if (showResult && snap.lastOutcome) {
      const out = snap.lastOutcome;
      this.resultBadge.textContent = out.isMatch ? 'MATCH!' : 'REVEALED';
      this.resultBadge.className = `result-badge ${out.isMatch ? 'match' : 'miss'}`;
      const tierStr =
        out.isMatch && out.precisionTier === 'perfect'
          ? ' · PERFECT'
          : out.isMatch && out.precisionTier === 'great'
            ? ' · GREAT'
            : '';
      this.resultBonus.textContent =
        out.pointsEarned > 0 ? `+${out.pointsEarned} PTS${tierStr}` : `Δ ${out.angleDeltaDeg.toFixed(1)}°`;
      this.resultTitle.textContent = `ACTUAL: ${out.actualLabel.toUpperCase()}`;
      this.resultFact.textContent = out.mathFact;
      this.nextBtn.textContent = out.hasNextLayer
        ? 'PEEL INNER CORE →'
        : snap.mode === 'studio' && snap.roundIndex + 1 >= snap.totalRounds
          ? 'FINISH STUDIO →'
          : 'NEXT CRYSTAL →';
    }
  }
}
