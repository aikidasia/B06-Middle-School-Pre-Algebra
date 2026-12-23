import type {
  CompositeMetrics,
  ExhibitLevel,
  GameScreen,
  PlacedPrism,
  PrismModuleSpec,
  RotationDeg,
  SaveData,
} from '../types';
import type { ProjectedLabel } from '../scene/AquariumScene';
import { getPrismBreakdown } from '../math/geometry';

export interface HudCallbacks {
  onStartLevel: (levelId: number) => void;
  onSelectModule: (moduleId: string) => void;
  onRotate: () => void;
  onClearAll: () => void;
  onRemovePlaced: (moduleId: string) => void;
  onAutoSnap: () => void;
  onToggleXray: () => void;
  onRotateCamera: (dir: -1 | 1) => void;
  onResetCamera: () => void;
  onToggleMute: () => void;
  onOpenTitle: () => void;
  onSubmitSpec: (volume: number, glassArea: number) => void;
  onNextLevel: () => void;
  onReplayLevel: () => void;
}

export class HudController {
  private root: HTMLElement;
  private cb: HudCallbacks;

  // Persistent DOM sections
  private titleOverlay: HTMLElement;
  private hudLayer: HTMLElement;
  private labelsLayer: HTMLElement;
  private reviewModal: HTMLElement;

  // Top bar elements
  private levelBadgeEl: HTMLElement;
  private briefEl: HTMLElement;
  private patienceBarEl: HTMLElement;
  private patiencePctEl: HTMLElement;
  private xrayBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;

  // Bottom tray elements
  private trayModulesEl: HTMLElement;
  private rotateBtn: HTMLButtonElement;
  private statusPillEl: HTMLElement;

  // Right spec calculator elements
  private inspectorCardEl: HTMLElement;
  private volInput: HTMLInputElement;
  private glassInput: HTMLInputElement;
  private submitBtn: HTMLButtonElement;
  private feedbackEl: HTMLElement;
  private hintToggleBtn: HTMLButtonElement;
  private hintBodyEl: HTMLElement;
  private hintOpen = false;

  // Title level buttons container
  private titleLevelsEl: HTMLElement;
  private titleStartBtn: HTMLButtonElement;

  // Review modal elements
  private reviewStarsEl: HTMLElement;
  private reviewTitleEl: HTMLElement;
  private reviewStatsEl: HTMLElement;
  private reviewNextBtn: HTMLButtonElement;

  // Pooled label elements to avoid DOM churn
  private labelPool = new Map<string, HTMLElement>();

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;

    this.root.innerHTML = `
      <div id="labels-layer" class="labels-layer"></div>

      <div id="title-overlay" class="title-overlay">
        <div class="title-panel">
          <div class="title-eyebrow">GRADE 7 MARINE ARCHITECTURE STUDIO</div>
          <h1 class="title-heading">REEF TANK ARCHITECT</h1>
          <p class="title-sub">
            Weld modular 3D glass prisms around structural pillars. Compute exact
            <strong>Water Volume</strong> and <strong>Exterior Glass Area</strong> — without counting hidden internal welded walls!
          </p>
          <div class="title-actions">
            <button id="btn-start-primary" class="btn-primary btn-lg" type="button">Start Exhibit 1</button>
          </div>
          <div id="title-levels" class="title-levels"></div>
          <div class="title-hint">Drag to Orbit · Scroll to Zoom · R to Rotate · X for X-Ray Seams</div>
        </div>
      </div>

      <div id="hud-layer" class="hud-layer hidden">
        <header class="hud-top">
          <div class="hud-brand-group">
            <button id="btn-menu" class="btn-icon-text" type="button" title="Exhibits Menu">Exhibits</button>
            <div class="level-meta">
              <div id="hud-level-badge" class="level-badge">EXHIBIT 1 · CORAL COVE</div>
              <div id="hud-brief" class="level-brief">Weld prisms around the pillar.</div>
            </div>
          </div>

          <div class="hud-top-right">
            <div class="patience-box" title="Client Patience">
              <div class="patience-label">
                <span>CLIENT PATIENCE</span>
                <span id="patience-pct" class="mono">100%</span>
              </div>
              <div class="patience-track">
                <div id="patience-bar" class="patience-fill" style="width: 100%"></div>
              </div>
            </div>

            <button id="btn-xray" class="btn-xray" type="button" title="Toggle X-Ray Wireframe (X)">
              <span class="dot"></span> X-RAY SEAMS
            </button>

            <div class="cam-group">
              <button id="btn-cam-left" class="btn-mini" type="button" title="Orbit Left">↺</button>
              <button id="btn-cam-reset" class="btn-mini" type="button" title="Reset View">⌂</button>
              <button id="btn-cam-right" class="btn-mini" type="button" title="Orbit Right">↻</button>
              <button id="btn-mute" class="btn-mini" type="button" title="Mute / Unmute">🔊</button>
            </div>
          </div>
        </header>

        <aside class="spec-panel">
          <div class="spec-header">
            <span class="spec-title">ENGINEERING SPEC</span>
            <button id="btn-hint-toggle" class="btn-link" type="button">Breakdown Hint</button>
          </div>

          <div id="inspector-card" class="inspector-card">
            Select a module below and tap the blueprint floor to snap &amp; weld.
          </div>

          <div id="hint-body" class="hint-body hidden"></div>

          <div class="calc-group">
            <label class="calc-label" for="input-volume">
              <span>INTERIOR WATER VOLUME</span>
              <span class="unit-tag">m³</span>
            </label>
            <div class="stepper-row">
              <button class="btn-step" data-target="vol" data-delta="-1" type="button">−</button>
              <input id="input-volume" class="calc-input mono" type="number" inputmode="numeric" min="0" max="999" placeholder="0" />
              <button class="btn-step" data-target="vol" data-delta="1" type="button">+</button>
            </div>
          </div>

          <div class="calc-group">
            <label class="calc-label" for="input-glass">
              <span>EXTERIOR GLASS AREA</span>
              <span class="unit-tag">m²</span>
            </label>
            <div class="calc-subnote">All outer faces · Exclude welded interior seams!</div>
            <div class="stepper-row">
              <button class="btn-step" data-target="glass" data-delta="-1" type="button">−</button>
              <input id="input-glass" class="calc-input mono" type="number" inputmode="numeric" min="0" max="999" placeholder="0" />
              <button class="btn-step" data-target="glass" data-delta="1" type="button">+</button>
            </div>
          </div>

          <div id="spec-feedback" class="spec-feedback hidden"></div>

          <button id="btn-submit-spec" class="btn-primary btn-submit" type="button" disabled>
            Order Glass &amp; Fill Tank
          </button>
        </aside>

        <footer class="hud-bottom">
          <div id="status-pill" class="status-pill">Place all prism modules to weld exhibit</div>
          <div class="tray-bar">
            <div id="tray-modules" class="tray-modules"></div>
            <div class="tray-tools">
              <button id="btn-rotate" class="btn-tool" type="button" title="Rotate 90° (R)">Rotate 90°</button>
              <button id="btn-autosnap" class="btn-tool btn-tool-accent" type="button" title="Snap Suggested Blueprint">Blueprint Snap</button>
              <button id="btn-clear" class="btn-tool btn-tool-danger" type="button" title="Clear All Prisms">Clear</button>
            </div>
          </div>
        </footer>
      </div>

      <div id="review-modal" class="review-modal hidden">
        <div class="review-card">
          <div class="review-eyebrow">EXHIBIT INSPECTION COMPLETE</div>
          <h2 id="review-title" class="review-title">Coral Cove Corner</h2>
          <div id="review-stars" class="review-stars">★★★</div>
          <div id="review-stats" class="review-stats"></div>
          <div class="review-actions">
            <button id="btn-review-replay" class="btn-tool" type="button">Replay</button>
            <button id="btn-review-next" class="btn-primary" type="button">Next Exhibit →</button>
          </div>
        </div>
      </div>
    `;

    this.titleOverlay = this.q('#title-overlay');
    this.hudLayer = this.q('#hud-layer');
    this.labelsLayer = this.q('#labels-layer');
    this.reviewModal = this.q('#review-modal');

    this.levelBadgeEl = this.q('#hud-level-badge');
    this.briefEl = this.q('#hud-brief');
    this.patienceBarEl = this.q('#patience-bar');
    this.patiencePctEl = this.q('#patience-pct');
    this.xrayBtn = this.q('#btn-xray') as HTMLButtonElement;
    this.muteBtn = this.q('#btn-mute') as HTMLButtonElement;

    this.trayModulesEl = this.q('#tray-modules');
    this.rotateBtn = this.q('#btn-rotate') as HTMLButtonElement;
    this.statusPillEl = this.q('#status-pill');

    this.inspectorCardEl = this.q('#inspector-card');
    this.volInput = this.q('#input-volume') as HTMLInputElement;
    this.glassInput = this.q('#input-glass') as HTMLInputElement;
    this.submitBtn = this.q('#btn-submit-spec') as HTMLButtonElement;
    this.feedbackEl = this.q('#spec-feedback');
    this.hintToggleBtn = this.q('#btn-hint-toggle') as HTMLButtonElement;
    this.hintBodyEl = this.q('#hint-body');

    this.titleLevelsEl = this.q('#title-levels');
    this.titleStartBtn = this.q('#btn-start-primary') as HTMLButtonElement;

    this.reviewStarsEl = this.q('#review-stars');
    this.reviewTitleEl = this.q('#review-title');
    this.reviewStatsEl = this.q('#review-stats');
    this.reviewNextBtn = this.q('#btn-review-next') as HTMLButtonElement;

    this.bindEvents();
  }

  private q(sel: string): HTMLElement {
    const el = this.root.querySelector(sel);
    if (!el) throw new Error(`Missing HUD element: ${sel}`);
    return el as HTMLElement;
  }

  private bindEvents(): void {
    this.q('#btn-menu').addEventListener('click', () => this.cb.onOpenTitle());
    this.xrayBtn.addEventListener('click', () => this.cb.onToggleXray());
    this.q('#btn-cam-left').addEventListener('click', () => this.cb.onRotateCamera(-1));
    this.q('#btn-cam-right').addEventListener('click', () => this.cb.onRotateCamera(1));
    this.q('#btn-cam-reset').addEventListener('click', () => this.cb.onResetCamera());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());

    this.rotateBtn.addEventListener('click', () => this.cb.onRotate());
    this.q('#btn-autosnap').addEventListener('click', () => this.cb.onAutoSnap());
    this.q('#btn-clear').addEventListener('click', () => this.cb.onClearAll());

    this.hintToggleBtn.addEventListener('click', () => {
      this.hintOpen = !this.hintOpen;
      this.hintBodyEl.classList.toggle('hidden', !this.hintOpen);
      this.hintToggleBtn.textContent = this.hintOpen ? 'Hide Hint' : 'Breakdown Hint';
    });

    this.root.querySelectorAll<HTMLButtonElement>('.btn-step').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.target === 'vol' ? this.volInput : this.glassInput;
        const delta = Number(btn.dataset.delta || 0);
        const cur = Number(target.value || 0);
        target.value = String(Math.max(0, Math.round(cur + delta)));
      });
    });

    this.submitBtn.addEventListener('click', () => {
      const vol = Number(this.volInput.value);
      const glass = Number(this.glassInput.value);
      this.cb.onSubmitSpec(vol, glass);
    });

    this.q('#btn-review-replay').addEventListener('click', () => this.cb.onReplayLevel());
    this.reviewNextBtn.addEventListener('click', () => this.cb.onNextLevel());
  }

  setScreen(screen: GameScreen): void {
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.hudLayer.classList.toggle('hidden', screen === 'title');
    this.reviewModal.classList.toggle('hidden', screen !== 'review');
    if (screen === 'title') {
      this.labelsLayer.innerHTML = '';
      this.labelPool.clear();
    }
  }

  renderTitleLevels(levels: ExhibitLevel[], save: SaveData): void {
    const startId = Math.min(save.unlockedLevel, levels.length);
    this.titleStartBtn.textContent =
      save.unlockedLevel > 1 ? `Continue Exhibit ${startId}` : 'Start Exhibit 1';
    this.titleStartBtn.onclick = () => this.cb.onStartLevel(startId);

    this.titleLevelsEl.innerHTML = '';
    for (const lvl of levels) {
      const prog = save.levels[lvl.id];
      const stars = prog?.stars ?? 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'level-pill';
      const starStr = stars > 0 ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : 'NEW';
      btn.innerHTML = `<span class="lp-num">#${lvl.id}</span><span class="lp-name">${lvl.name}</span><span class="lp-stars">${starStr}</span>`;
      btn.addEventListener('click', () => this.cb.onStartLevel(lvl.id));
      this.titleLevelsEl.appendChild(btn);
    }
  }

  resetInputsForLevel(level: ExhibitLevel): void {
    this.levelBadgeEl.textContent = `EXHIBIT ${level.id} · ${level.name.toUpperCase()}`;
    this.briefEl.textContent = level.brief;
    this.volInput.value = '';
    this.glassInput.value = '';
    this.hintOpen = false;
    this.hintBodyEl.classList.add('hidden');
    this.hintToggleBtn.textContent = 'Breakdown Hint';
    this.setFeedback('', 'none');
  }

  setFeedback(message: string, tone: 'none' | 'error' | 'warn' | 'success'): void {
    if (!message || tone === 'none') {
      this.feedbackEl.classList.add('hidden');
      this.feedbackEl.textContent = '';
      return;
    }
    this.feedbackEl.classList.remove('hidden', 'fb-error', 'fb-warn', 'fb-success');
    this.feedbackEl.classList.add(`fb-${tone}`);
    this.feedbackEl.textContent = message;
  }

  setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? '🔇' : '🔊';
  }

  setXrayActive(active: boolean): void {
    this.xrayBtn.classList.toggle('active', active);
  }

  updatePatience(pct: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.patiencePctEl.textContent = `${clamped}%`;
    this.patienceBarEl.style.width = `${clamped}%`;
    this.patienceBarEl.classList.toggle('low', clamped < 35);
    this.patienceBarEl.classList.toggle('mid', clamped >= 35 && clamped < 65);
  }

  updateWorkspace(
    level: ExhibitLevel,
    placed: PlacedPrism[],
    activeModule: PrismModuleSpec | null,
    activeRot: RotationDeg,
    selectedPlacedId: string | null,
    metrics: CompositeMetrics,
    hoverMsg: string,
  ): void {
    const placedIds = new Set(placed.map((p) => p.spec.id));

    // Render bottom tray module cards
    this.trayModulesEl.innerHTML = '';
    for (const mod of level.modules) {
      const isPlaced = placedIds.has(mod.id);
      const isActive = activeModule?.id === mod.id;
      const isSelected = selectedPlacedId === mod.id;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mod-card${isPlaced ? ' placed' : ''}${isActive ? ' active' : ''}${isSelected ? ' selected' : ''}`;
      const shapeTag = mod.kind === 'rect' ? '▭ RECT' : '⊿ TRI 3-4-5';
      const dims =
        mod.kind === 'rect'
          ? `${mod.width}×${mod.depth}×${mod.height}m`
          : `legs ${mod.width},${mod.depth} · h=${mod.height}m`;
      btn.innerHTML = `
        <div class="mod-top">
          <span class="mod-shape" style="color:${mod.accentColor}">${shapeTag}</span>
          <span class="mod-state">${isPlaced ? '✓ WELDED' : isActive ? 'PLACING' : 'SELECT'}</span>
        </div>
        <div class="mod-name">${mod.label}</div>
        <div class="mod-dims mono">${dims}</div>
      `;
      btn.addEventListener('click', () => this.cb.onSelectModule(mod.id));
      this.trayModulesEl.appendChild(btn);
    }

    // Status pill
    const allPlaced = placed.length === level.modules.length;
    if (activeModule) {
      this.statusPillEl.textContent = `${activeModule.label} (${activeRot}°) · ${hoverMsg || 'Tap blueprint grid to snap'}`;
    } else if (!allPlaced) {
      this.statusPillEl.textContent = `Placed ${placed.length}/${level.modules.length} sections · Tap a card below to place`;
    } else if (!metrics.isConnected) {
      this.statusPillEl.textContent = 'Sections must touch flush to weld into one composite tank!';
    } else {
      this.statusPillEl.textContent = `All ${placed.length} sections welded (${metrics.seams.length} internal seam${metrics.seams.length === 1 ? '' : 's'}) · Enter Volume & Exterior Glass →`;
    }

    // Submit button enabled only when all sections placed & welded
    this.submitBtn.disabled = !(allPlaced && metrics.isConnected);

    // Inspector card for focused prism
    const focusId = activeModule?.id ?? selectedPlacedId ?? placed[placed.length - 1]?.spec.id ?? null;
    const focusSpec = level.modules.find((m) => m.id === focusId) ?? null;
    if (focusSpec) {
      const b = getPrismBreakdown(focusSpec);
      const isPlaced = placedIds.has(focusSpec.id);
      const baseFormula =
        focusSpec.kind === 'rect'
          ? `Base = ${b.width} × ${b.depth} = ${b.baseArea} m²`
          : `Base = ½ × ${b.width} × ${b.depth} = ${b.baseArea} m² (hyp = ${b.hypotenuse} m)`;
      const perimFormula =
        focusSpec.kind === 'rect'
          ? `Perimeter = 2(${b.width} + ${b.depth}) = ${b.perimeter} m`
          : `Perimeter = ${b.width} + ${b.depth} + ${b.hypotenuse} = ${b.perimeter} m`;

      this.inspectorCardEl.innerHTML = `
        <div class="insp-row">
          <strong>${focusSpec.label}</strong>
          ${isPlaced ? `<button id="btn-remove-insp" class="btn-mini-danger" type="button">Lift</button>` : ''}
        </div>
        <div class="insp-detail mono">${baseFormula}</div>
        <div class="insp-detail mono">${perimFormula} · Height = ${b.height} m</div>
      `;
      const removeBtn = this.inspectorCardEl.querySelector('#btn-remove-insp');
      if (removeBtn) {
        removeBtn.addEventListener('click', () => this.cb.onRemovePlaced(focusSpec.id));
      }
    } else {
      this.inspectorCardEl.textContent = 'Select a module below and tap the blueprint floor to snap & weld.';
    }

    // Breakdown Hint drawer content
    if (placed.length === 0) {
      this.hintBodyEl.innerHTML = '<div class="hint-line">Place prism modules first to inspect their formula breakdown.</div>';
    } else {
      const rows = metrics.breakdowns
        .map(
          (b) =>
            `<div class="hint-line mono"><strong>${b.label}</strong>: V = ${b.baseArea}×${b.height} = <b>${b.volume}</b> · Raw SA = 2(${b.baseArea})+${b.perimeter}×${b.height} = <b>${b.rawSurfaceArea}</b></div>`,
        )
        .join('');
      const seamRows =
        metrics.seams.length > 0
          ? `<div class="hint-seam mono">Welded Internal Seams: ${metrics.seams.map((s) => `${s.length}×${s.height}=${s.area}m²`).join(' + ')} → Total Seam = ${metrics.totalSeamArea} m² (subtract <b>2 × ${metrics.totalSeamArea} = ${metrics.totalSeamArea * 2} m²</b> from Raw SA!)</div>`
          : `<div class="hint-line">No welded seams yet — snap prisms flush against each other!</div>`;
      this.hintBodyEl.innerHTML = `
        ${rows}
        <div class="hint-sep"></div>
        ${seamRows}
      `;
    }
  }

  updateProjectedLabels(labels: ProjectedLabel[]): void {
    const seen = new Set<string>();
    for (const lbl of labels) {
      if (!lbl.visible) continue;
      seen.add(lbl.id);
      let el = this.labelPool.get(lbl.id);
      if (!el) {
        el = document.createElement('div');
        this.labelsLayer.appendChild(el);
        this.labelPool.set(lbl.id, el);
      }
      el.className = `world-badge wb-${lbl.kind}${lbl.highlight ? ' wb-hi' : ''}`;
      el.style.transform = `translate3d(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px, 0) translate(-50%, -100%)`;
      el.innerHTML = lbl.subtext
        ? `<span class="wb-main">${lbl.text}</span><span class="wb-sub">${lbl.subtext}</span>`
        : `<span class="wb-main">${lbl.text}</span>`;
    }

    for (const [id, el] of this.labelPool.entries()) {
      if (!seen.has(id)) {
        el.remove();
        this.labelPool.delete(id);
      }
    }
  }

  showReview(
    level: ExhibitLevel,
    stars: number,
    scoreEarned: number,
    metrics: CompositeMetrics,
    patiencePct: number,
    hasNext: boolean,
  ): void {
    this.reviewTitleEl.textContent = `Exhibit ${level.id}: ${level.name}`;
    this.reviewStarsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    const savedGlass = Math.round(metrics.totalSeamArea * 2 * 100) / 100;
    this.reviewStatsEl.innerHTML = `
      <div class="stat-row"><span>Interior Water Volume</span><strong class="mono">${metrics.totalVolume} m³</strong></div>
      <div class="stat-row"><span>Exterior Glass Ordered</span><strong class="mono">${metrics.exteriorSurfaceArea} m²</strong></div>
      <div class="stat-row"><span>Internal Seam Glass Saved</span><strong class="mono accent-green">${savedGlass} m²</strong></div>
      <div class="stat-row"><span>Client Patience Left</span><strong class="mono">${Math.round(patiencePct)}%</strong></div>
      <div class="stat-row stat-total"><span>Exhibit Score</span><strong class="mono">+${scoreEarned}</strong></div>
    `;
    this.reviewNextBtn.textContent = hasNext ? 'Next Exhibit →' : 'All Exhibits Menu';
  }
}
