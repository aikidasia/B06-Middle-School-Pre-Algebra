import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { MODULES } from './data/modules';
import { SoundController } from './systems/audio';
import { evaluateResiduals, formatEquation } from './systems/math';
import { DashboardRenderer, type HubRenderState, type ScatterRenderState } from './systems/renderer';
import type {
  AssociationType,
  DatasetModule,
  GameStateSnapshot,
  ResidualStats,
  SaveData,
  ScatterModule,
  ScatterPhase,
  ScreenMode,
  TwoWayTableModule,
} from './types';

const SAVE_KEY = 'solar_trendline_save_v1';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedModules: [],
  highScore: 0,
  totalScore: 0,
  moduleBestScores: {},
};

class SolarTrendlineGame {
  private canvas: HTMLCanvasElement;
  private renderer: DashboardRenderer;
  private sound: SoundController;

  // Game & progression state
  private screen: ScreenMode = 'title';
  private view: 'title' | 'hub' | 'scatter' | 'table' | 'complete' = 'title';
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private completedIds = new Set<string>();
  private score = 0;
  private lives = 3;
  private paused = false;

  // Hub interaction state
  private hoveredHubId: string | null = null;

  // Active module state
  private activeModule: DatasetModule | null = null;
  private scatterPhase: ScatterPhase = 'classify';
  private tablePhase: 'table_fill' | 'table_insight' = 'table_fill';
  private flaggedOutliers = new Set<number>();
  private handles = { x1: 10, y1: 40, x2: 90, y2: 60 };
  private activeHandle: 1 | 2 | null = null;
  private hoveredHandle: 1 | 2 | null = null;
  private hoveredPointId: number | null = null;
  private residuals: ResidualStats | null = null;
  private moduleMistakes = 0;
  private forecastSubmittedY: number | null = null;
  private forecastCorrect = false;
  private lastCompletedSummary = '';
  private lastCompletedPoints = 0;

  // Loop timing
  private lastTs = 0;
  private rafId = 0;
  private tickAccumulator = 0;

  // DOM Elements
  private elTopHud!: HTMLElement;
  private elBtnHub!: HTMLButtonElement;
  private elHudSector!: HTMLElement;
  private elPowerFill!: HTMLElement;
  private elPowerCount!: HTMLElement;
  private elHudScore!: HTMLElement;
  private elBtnMute!: HTMLButtonElement;
  private elTitleOverlay!: HTMLElement;
  private elBtnStart!: HTMLButtonElement;
  private elHubDock!: HTMLElement;
  private elHubStatus!: HTMLElement;
  private elBtnNextMod!: HTMLButtonElement;
  private elHubStrip!: HTMLElement;
  private elScatterPanel!: HTMLElement;
  private elScatterTag!: HTMLElement;
  private elScatterTitle!: HTMLElement;
  private elScatterSteps!: HTMLElement;
  private elScatterBody!: HTMLElement;
  private elScatterFeedback!: HTMLElement;
  private elTableStudio!: HTMLElement;
  private elTableTag!: HTMLElement;
  private elTableTitle!: HTMLElement;
  private elTableBrief!: HTMLElement;
  private elTableModeBadge!: HTMLElement;
  private elRawTableWrap!: HTMLElement;
  private elFreqTableHeading!: HTMLElement;
  private elFreqTableWrap!: HTMLElement;
  private elBtnCheckTable!: HTMLButtonElement;
  private elBtnHintTable!: HTMLButtonElement;
  private elTableInsightBox!: HTMLElement;
  private elTableFeedback!: HTMLElement;
  private elCompleteModal!: HTMLElement;
  private elCompleteTitle!: HTMLElement;
  private elCompleteSummary!: HTMLElement;
  private elCompletePoints!: HTMLElement;
  private elCompleteGrid!: HTMLElement;
  private elBtnCompleteNext!: HTMLButtonElement;
  private elBtnCompleteHub!: HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('dashboard-canvas') as HTMLCanvasElement;
    this.renderer = new DashboardRenderer(this.canvas);
    this.sound = new SoundController();
    this.bindDom();
    this.bindEvents();
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    await Promise.all([
      document.fonts?.ready.catch(() => undefined),
      this.sound.preload().catch(() => undefined),
      this.hydrateSave(),
    ]);

    this.updateMuteButton();
    this.updateTopHud();
    this.renderHubStrip();
    this.handleResize();

    registerAutoSave(() => ({ [SAVE_KEY]: this.buildSaveSnapshot() }), {
      intervalMs: 12000,
    });

    this.lastTs = performance.now();
    this.loop(this.lastTs);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const loaded = await loadState<SaveData>(SAVE_KEY, DEFAULT_SAVE);
      if (loaded && typeof loaded === 'object') {
        const validIds = new Set(MODULES.map((m) => m.id));
        const completed = Array.isArray(loaded.completedModules)
          ? loaded.completedModules.filter((id) => typeof id === 'string' && validIds.has(id))
          : [];
        this.save = {
          ...structuredClone(DEFAULT_SAVE),
          ...loaded,
          completedModules: completed,
          highScore: Number.isFinite(loaded.highScore) ? loaded.highScore : 0,
          totalScore: Number.isFinite(loaded.totalScore) ? loaded.totalScore : 0,
          moduleBestScores:
            loaded.moduleBestScores && typeof loaded.moduleBestScores === 'object'
              ? loaded.moduleBestScores
              : {},
        };
        this.completedIds = new Set(completed);
        this.score = this.save.totalScore;
      }
    } catch {
      this.save = structuredClone(DEFAULT_SAVE);
    }
  }

  private buildSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      completedModules: Array.from(this.completedIds),
      highScore: Math.max(this.save.highScore, this.score),
      totalScore: this.score,
      moduleBestScores: { ...this.save.moduleBestScores },
    };
  }

  private persistSave(): void {
    this.save = this.buildSaveSnapshot();
    void saveState(SAVE_KEY, this.save).catch(() => undefined);
  }

  private bindDom(): void {
    const q = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
    this.elTopHud = q('top-hud');
    this.elBtnHub = q('btn-hub');
    this.elHudSector = q('hud-sector-label');
    this.elPowerFill = q('power-fill');
    this.elPowerCount = q('power-count');
    this.elHudScore = q('hud-score');
    this.elBtnMute = q('btn-mute');
    this.elTitleOverlay = q('title-overlay');
    this.elBtnStart = q('btn-start');
    this.elHubDock = q('hub-dock');
    this.elHubStatus = q('hub-status-text');
    this.elBtnNextMod = q('btn-next-module');
    this.elHubStrip = q('hub-module-strip');
    this.elScatterPanel = q('scatter-panel');
    this.elScatterTag = q('scatter-sector-tag');
    this.elScatterTitle = q('scatter-title');
    this.elScatterSteps = q('scatter-steps');
    this.elScatterBody = q('scatter-body');
    this.elScatterFeedback = q('scatter-feedback');
    this.elTableStudio = q('table-studio');
    this.elTableTag = q('table-sector-tag');
    this.elTableTitle = q('table-title');
    this.elTableBrief = q('table-brief');
    this.elTableModeBadge = q('table-mode-badge');
    this.elRawTableWrap = q('raw-table-wrap');
    this.elFreqTableHeading = q('freq-table-heading');
    this.elFreqTableWrap = q('freq-table-wrap');
    this.elBtnCheckTable = q('btn-check-table');
    this.elBtnHintTable = q('btn-hint-table');
    this.elTableInsightBox = q('table-insight-box');
    this.elTableFeedback = q('table-feedback');
    this.elCompleteModal = q('complete-modal');
    this.elCompleteTitle = q('complete-title');
    this.elCompleteSummary = q('complete-summary');
    this.elCompletePoints = q('complete-points');
    this.elCompleteGrid = q('complete-grid');
    this.elBtnCompleteNext = q('btn-complete-next');
    this.elBtnCompleteHub = q('btn-complete-hub');
  }

  private bindEvents(): void {
    window.addEventListener('resize', () => this.handleResize());

    this.elBtnStart.addEventListener('click', () => this.startGame());
    this.elBtnHub.addEventListener('click', () => {
      this.sound.play('pop');
      this.openHub();
    });
    this.elBtnMute.addEventListener('click', () => {
      this.sound.toggleMute();
      this.updateMuteButton();
    });
    this.elBtnNextMod.addEventListener('click', () => {
      const next = this.getRecommendedModule();
      this.openModule(next.id);
    });
    this.elBtnCompleteNext.addEventListener('click', () => {
      const next = this.getRecommendedModule();
      this.openModule(next.id);
    });
    this.elBtnCompleteHub.addEventListener('click', () => {
      this.sound.play('pop');
      this.openHub();
    });
    this.elBtnCheckTable.addEventListener('click', () => this.verifyTwoWayTable());
    this.elBtnHintTable.addEventListener('click', () => this.showTableHint());

    // Pointer events on canvas for Hub node clicks, Outlier flagging, and Trendline handle dragging
    this.canvas.addEventListener('pointerdown', (e) => this.onCanvasPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onCanvasPointerMove(e));
    window.addEventListener('pointerup', () => this.onCanvasPointerUp());
    window.addEventListener('pointercancel', () => this.onCanvasPointerUp());

    window.addEventListener('keydown', (e) => {
      if (this.view === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame();
      } else if (e.key === 'Escape' && (this.view === 'scatter' || this.view === 'table')) {
        this.openHub();
      }
    });
  }

  private handleResize(): void {
    this.renderer.resize();
    const sideW = window.innerWidth < 760 ? 0 : window.innerWidth < 920 ? 316 : 368;
    const topH = window.innerHeight < 450 ? 54 : 72;
    this.renderer.setReservedInsets(sideW, topH, 24);
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return {
          screen: self.screen,
          score: self.score,
          lives: self.lives,
          completedCount: self.completedIds.size,
          totalModules: MODULES.length,
          activeModuleId: self.activeModule?.id ?? null,
          phase:
            self.view === 'scatter'
              ? self.scatterPhase
              : self.view === 'table'
                ? self.tablePhase
                : null,
          player: {
            activeSector: self.activeModule?.sectorNumber ?? 0,
            gridPowerPct: Math.round((self.completedIds.size / MODULES.length) * 100),
          },
        };
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.renderer.update(dt);
        }
        this.renderFrame();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(),
      openModule: (id: string) => this.openModule(id),
      triggerPulse: () => this.renderer.triggerEnergyWave(0.5, 0.5),
    };
  }

  private getRecommendedModule(): DatasetModule {
    const firstIncomplete = MODULES.find((m) => !this.completedIds.has(m.id));
    return firstIncomplete ?? MODULES[0];
  }

  startGame(): void {
    this.sound.unlockAndStartBgm();
    this.sound.play('pop');
    this.screen = 'playing';
    this.renderer.triggerEnergyWave(0.5, 0.5);
    this.openHub();
  }

  private openHub(): void {
    this.view = 'hub';
    this.activeModule = null;
    this.screen = 'playing';
    this.elTitleOverlay.classList.add('hidden');
    this.elScatterPanel.classList.add('hidden');
    this.elTableStudio.classList.add('hidden');
    this.elCompleteModal.classList.add('hidden');
    this.elTopHud.classList.remove('hidden');
    this.elBtnHub.classList.add('hidden');
    this.elHubDock.classList.remove('hidden');
    this.elHudSector.textContent = 'MICROGRID HUB';
    this.updateTopHud();
    this.renderHubStrip();
  }

  openModule(moduleId: string): void {
    const mod = MODULES.find((m) => m.id === moduleId);
    if (!mod) return;
    this.sound.unlockAndStartBgm();
    this.sound.play('pop');
    this.activeModule = mod;
    this.screen = 'playing';
    this.moduleMistakes = 0;

    this.elTitleOverlay.classList.add('hidden');
    this.elHubDock.classList.add('hidden');
    this.elCompleteModal.classList.add('hidden');
    this.elTopHud.classList.remove('hidden');
    this.elBtnHub.classList.remove('hidden');
    this.elHudSector.textContent = mod.sectorTag;

    if (mod.kind === 'scatter') {
      this.view = 'scatter';
      this.elTableStudio.classList.add('hidden');
      this.elScatterPanel.classList.remove('hidden');
      this.initScatterModule(mod);
    } else {
      this.view = 'table';
      this.elScatterPanel.classList.add('hidden');
      this.elTableStudio.classList.remove('hidden');
      this.initTableModule(mod);
    }
    this.handleResize();
    this.updateTopHud();
  }

  private updateMuteButton(): void {
    this.elBtnMute.textContent = this.sound.isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  private updateTopHud(): void {
    const pct = Math.round((this.completedIds.size / MODULES.length) * 100);
    this.elPowerFill.style.width = `${pct}%`;
    this.elPowerCount.textContent = `${this.completedIds.size}/${MODULES.length}`;
    this.elHudScore.textContent = `${this.score}`;
  }

  private renderHubStrip(): void {
    const rec = this.getRecommendedModule();
    const allDone = this.completedIds.size >= MODULES.length;
    this.elBtnNextMod.textContent = allDone
      ? 'REPLAY SECTOR 01'
      : `LAUNCH SECTOR 0${rec.sectorNumber}`;
    this.elHubStatus.textContent = allDone
      ? 'All 5 clean-energy microgrid sectors are online! Replay any module to improve your forecast score.'
      : `Select any glowing microgrid node or launch ${rec.shortName}.`;

    this.elHubStrip.innerHTML = '';
    for (const mod of MODULES) {
      const done = this.completedIds.has(mod.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `module-pill${done ? ' done' : ''}${mod.id === rec.id && !allDone ? ' recommended' : ''}`;
      btn.innerHTML = `
        <span class="pill-num">${done ? '● ONLINE' : `SECTOR 0${mod.sectorNumber}`}</span>
        <span class="pill-name">${mod.shortName}</span>
        <span class="pill-type">${mod.kind === 'scatter' ? 'Scatter & Trendline' : 'Two-Way Table'}</span>
      `;
      btn.addEventListener('click', () => this.openModule(mod.id));
      this.elHubStrip.appendChild(btn);
    }
  }

  // =========================================================================
  // SCATTER PLOT & TRENDLINE-FITTING STUDIO
  // =========================================================================

  private initScatterModule(mod: ScatterModule): void {
    this.scatterPhase = 'classify';
    this.flaggedOutliers.clear();
    this.handles = { ...mod.initialHandles };
    this.activeHandle = null;
    this.hoveredHandle = null;
    this.hoveredPointId = null;
    this.forecastSubmittedY = null;
    this.forecastCorrect = false;
    this.recalcResiduals(mod);

    this.elScatterTag.textContent = mod.sectorTag;
    this.elScatterTitle.textContent = mod.title;
    this.hideFeedback(this.elScatterFeedback);
    this.renderScatterSidePanel(mod);
  }

  private recalcResiduals(mod: ScatterModule): void {
    this.residuals = evaluateResiduals(
      mod.points,
      this.handles.x1,
      this.handles.y1,
      this.handles.x2,
      this.handles.y2,
      mod.yMax - mod.yMin
    );
  }

  private renderScatterStepPills(mod: ScatterModule): void {
    const steps: { id: ScatterPhase; label: string }[] = mod.curveFn
      ? [
          { id: 'classify', label: '1. Pattern' },
          { id: 'outliers', label: '2. Outliers' },
          { id: 'forecast', label: '3. Forecast' },
        ]
      : [
          { id: 'classify', label: '1. Pattern' },
          { id: 'outliers', label: '2. Outliers' },
          { id: 'trendline', label: '3. Trendline' },
          { id: 'forecast', label: '4. Forecast' },
        ];
    const currentIdx = steps.findIndex((s) => s.id === this.scatterPhase);
    this.elScatterSteps.innerHTML = steps
      .map((s, idx) => {
        const cls = idx < currentIdx ? 'done' : idx === currentIdx ? 'active' : '';
        return `<span class="step-pill ${cls}">${s.label}</span>`;
      })
      .join('');
  }

  private renderScatterSidePanel(mod: ScatterModule): void {
    this.renderScatterStepPills(mod);
    this.elScatterBody.innerHTML = '';

    if (this.scatterPhase === 'classify') {
      const guide = document.createElement('p');
      guide.className = 'phase-guide';
      guide.textContent = `Inspect the scatter plot (${mod.yLabel} vs. ${mod.xLabel}). What type of association do the points show?`;
      this.elScatterBody.appendChild(guide);

      const grid = document.createElement('div');
      grid.className = 'choice-grid';
      const opts: { id: AssociationType; label: string }[] = [
        { id: 'positive', label: 'Positive Linear' },
        { id: 'negative', label: 'Negative Linear' },
        { id: 'nonlinear', label: 'Nonlinear Curve' },
        { id: 'none', label: 'No Association' },
      ];
      for (const opt of opts) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => this.handleAssociationChoice(mod, opt.id, btn));
        grid.appendChild(btn);
      }
      this.elScatterBody.appendChild(grid);
      return;
    }

    if (this.scatterPhase === 'outliers') {
      const totalOutliers = mod.points.filter((p) => p.isOutlier).length;
      const guide = document.createElement('p');
      guide.className = 'phase-guide';
      guide.textContent = `Tap or click ${totalOutliers === 1 ? 'the 1 outlier point' : `the ${totalOutliers} outlier points`} lying far from the main cluster to flag ${totalOutliers === 1 ? 'it' : 'them'}.`;
      this.elScatterBody.appendChild(guide);

      const box = document.createElement('div');
      box.className = 'telemetry-box';
      box.innerHTML = `
        <div class="fit-row">
          <span>OUTLIERS FLAGGED</span>
          <span id="outlier-count-val" class="mono-val" style="color: var(--amber)">${this.flaggedOutliers.size} / ${totalOutliers}</span>
        </div>
        <p class="phase-sub">Flagged outliers are excluded when fitting the trendline so sensor spikes don't skew your forecast.</p>
      `;
      this.elScatterBody.appendChild(box);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-primary';
      btn.textContent = 'CONFIRM OUTLIERS';
      btn.addEventListener('click', () => this.confirmOutliers(mod));
      this.elScatterBody.appendChild(btn);
      return;
    }

    if (this.scatterPhase === 'trendline') {
      const guide = document.createElement('p');
      guide.className = 'phase-guide';
      guide.textContent = 'Drag the glowing cyan handles (A & B) to pivot the line of best fit until residuals balance evenly above and below the cluster.';
      this.elScatterBody.appendChild(guide);

      const box = document.createElement('div');
      box.className = 'telemetry-box';
      box.innerHTML = `
        <div class="fit-row"><span>LIVE TRENDLINE EQUATION</span></div>
        <div id="live-equation" class="equation-readout">y = 0.00x + 0.0</div>
        <div class="balance-row">
          <span id="res-above" class="tag-above">▲ Above: 0</span>
          <span id="res-below" class="tag-below">▼ Below: 0</span>
        </div>
        <div class="balance-bar">
          <div id="bar-above" class="balance-above" style="width: 50%"></div>
          <div id="bar-below" class="balance-below" style="width: 50%"></div>
        </div>
        <div class="fit-row">
          <span>FIT ACCURACY</span>
          <span id="fit-score-badge" class="fit-badge">0% · ADJUST LINE</span>
        </div>
      `;
      this.elScatterBody.appendChild(box);

      const btnLock = document.createElement('button');
      btnLock.id = 'btn-lock-trendline';
      btnLock.type = 'button';
      btnLock.className = 'btn-primary';
      btnLock.textContent = 'LOCK TRENDLINE';
      btnLock.addEventListener('click', () => this.lockTrendline(mod));
      this.elScatterBody.appendChild(btnLock);

      const btnReset = document.createElement('button');
      btnReset.type = 'button';
      btnReset.className = 'btn-ghost';
      btnReset.textContent = 'RESET HANDLES';
      btnReset.addEventListener('click', () => {
        this.sound.play('pop');
        this.handles = { ...mod.initialHandles };
        this.recalcResiduals(mod);
        this.updateTrendlineTelemetry();
      });
      this.elScatterBody.appendChild(btnReset);

      this.updateTrendlineTelemetry();
      return;
    }

    if (this.scatterPhase === 'forecast') {
      const modeTag =
        mod.forecast.mode === 'interpolation'
          ? 'INTERPOLATION FORECAST'
          : mod.forecast.mode === 'extrapolation'
            ? 'EXTRAPOLATION FORECAST'
            : 'NONLINEAR CURVE FORECAST';

      const guide = document.createElement('p');
      guide.className = 'phase-guide';
      guide.textContent = mod.forecast.prompt;
      this.elScatterBody.appendChild(guide);

      const eqText =
        !mod.curveFn && this.residuals
          ? formatEquation(this.residuals.slope, this.residuals.intercept)
          : `Peak Efficiency Band at x = ${mod.forecast.targetX}${mod.xUnit}`;

      const box = document.createElement('div');
      box.className = 'telemetry-box';
      box.innerHTML = `
        <div class="fit-row"><span>${modeTag}</span></div>
        <div class="equation-readout">${eqText}</div>
        <p class="phase-sub">${mod.forecast.hint}</p>
      `;
      this.elScatterBody.appendChild(box);

      // Quick-select forecast chips + direct numeric entry
      const choiceGrid = document.createElement('div');
      choiceGrid.className = 'choice-grid';
      for (const val of mod.forecast.choices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn mono-val';
        btn.textContent = `${val} ${mod.yUnit}`;
        btn.addEventListener('click', () => this.submitForecast(mod, val, btn));
        choiceGrid.appendChild(btn);
      }
      this.elScatterBody.appendChild(choiceGrid);

      const inputRow = document.createElement('div');
      inputRow.className = 'forecast-input-row';
      const inp = document.createElement('input');
      inp.type = 'number';
      inp.step = 'any';
      inp.className = 'num-input';
      inp.placeholder = `Or enter ${mod.yUnit}...`;
      inp.setAttribute('aria-label', `Forecast value in ${mod.yUnit}`);

      const unit = document.createElement('span');
      unit.className = 'unit-tag';
      unit.textContent = mod.yUnit;

      const submitBtn = document.createElement('button');
      submitBtn.type = 'button';
      submitBtn.className = 'btn-primary';
      submitBtn.textContent = 'SUBMIT';
      submitBtn.addEventListener('click', () => {
        const parsed = parseFloat(inp.value);
        if (Number.isFinite(parsed)) {
          this.submitForecast(mod, parsed);
        } else {
          this.showFeedback(this.elScatterFeedback, 'warn', 'Pick a forecast chip or enter a number.');
        }
      });

      inputRow.append(inp, unit, submitBtn);
      this.elScatterBody.appendChild(inputRow);
    }
  }

  private handleAssociationChoice(mod: ScatterModule, choice: AssociationType, btn: HTMLButtonElement): void {
    if (choice === mod.association) {
      btn.classList.add('correct');
      this.sound.play('pulse_success');
      this.score += 60;
      this.updateTopHud();
      this.renderer.triggerEnergyWave(0.38, 0.5);
      this.showFeedback(this.elScatterFeedback, 'ok', 'Association classified! Moving to Outlier Scan.');
      this.scatterPhase = 'outliers';
      this.renderScatterSidePanel(mod);
    } else {
      btn.classList.add('wrong');
      this.moduleMistakes++;
      this.sound.play('error');
      const hint =
        mod.association === 'negative'
          ? 'Look closely: as X increases, Y slopes downward.'
          : mod.association === 'positive'
            ? 'Look closely: as X increases, Y climbs upward.'
            : 'Look closely: the points rise to a peak and then curve back down.';
      this.showFeedback(this.elScatterFeedback, 'err', `Not quite. ${hint}`);
    }
  }

  private confirmOutliers(mod: ScatterModule): void {
    const trueIds = new Set(mod.points.filter((p) => p.isOutlier).map((p) => p.id));
    let allCorrect = true;
    for (const id of trueIds) {
      if (!this.flaggedOutliers.has(id)) allCorrect = false;
    }
    for (const id of this.flaggedOutliers) {
      if (!trueIds.has(id)) allCorrect = false;
    }

    if (allCorrect) {
      this.sound.play('pulse_success');
      this.score += 70;
      this.updateTopHud();
      this.renderer.triggerEnergyWave(0.38, 0.5);
      if (mod.curveFn) {
        this.scatterPhase = 'forecast';
        this.showFeedback(this.elScatterFeedback, 'ok', 'Outlier isolated! Inspect the curved efficiency band to forecast.');
      } else {
        this.scatterPhase = 'trendline';
        this.showFeedback(this.elScatterFeedback, 'ok', 'Outliers isolated! Now drag handles A & B to fit the trendline.');
      }
      this.renderScatterSidePanel(mod);
    } else {
      this.moduleMistakes++;
      this.sound.play('error');
      this.showFeedback(
        this.elScatterFeedback,
        'warn',
        `Check your flags: there ${trueIds.size === 1 ? 'is 1 clear outlier' : `are ${trueIds.size} clear outliers`} far off the main trend. Tap a point again to unflag it.`
      );
    }
  }

  private updateTrendlineTelemetry(): void {
    if (!this.residuals) return;
    const eqEl = document.getElementById('live-equation');
    const aboveEl = document.getElementById('res-above');
    const belowEl = document.getElementById('res-below');
    const barAbove = document.getElementById('bar-above');
    const barBelow = document.getElementById('bar-below');
    const badgeEl = document.getElementById('fit-score-badge');

    if (eqEl) eqEl.textContent = formatEquation(this.residuals.slope, this.residuals.intercept);
    if (aboveEl) aboveEl.textContent = `▲ Above: ${this.residuals.aboveCount}`;
    if (belowEl) belowEl.textContent = `▼ Below: ${this.residuals.belowCount}`;

    const total = Math.max(1, this.residuals.aboveCount + this.residuals.belowCount);
    const abovePct = Math.round((this.residuals.aboveCount / total) * 100);
    if (barAbove) barAbove.style.width = `${abovePct}%`;
    if (barBelow) barBelow.style.width = `${100 - abovePct}%`;

    if (badgeEl) {
      if (this.residuals.isBalanced) {
        badgeEl.className = 'fit-badge ready';
        badgeEl.textContent = `${this.residuals.fitScore}% · BALANCED!`;
      } else {
        badgeEl.className = 'fit-badge';
        badgeEl.textContent = `${this.residuals.fitScore}% · KEEP BALANCING`;
      }
    }
  }

  private lockTrendline(mod: ScatterModule): void {
    this.recalcResiduals(mod);
    if (!this.residuals) return;
    if (this.residuals.isBalanced) {
      this.sound.play('pulse_success');
      this.score += 100 + Math.round(this.residuals.fitScore * 0.5);
      this.updateTopHud();
      this.renderer.triggerEnergyWave(0.38, 0.5);
      this.scatterPhase = 'forecast';
      this.showFeedback(this.elScatterFeedback, 'ok', 'Trendline locked! Now forecast output along the cyan band.');
      this.renderScatterSidePanel(mod);
    } else {
      this.moduleMistakes++;
      this.sound.play('error');
      const dir =
        this.residuals.aboveCount > this.residuals.belowCount + 2
          ? 'Too many points sit above your line — shift it upward.'
          : this.residuals.belowCount > this.residuals.aboveCount + 2
            ? 'Too many points sit below your line — shift it downward.'
            : 'Pivot handles A & B to hug the main cluster more closely.';
      this.showFeedback(this.elScatterFeedback, 'warn', `Residuals aren't balanced yet (${this.residuals.fitScore}%). ${dir}`);
    }
  }

  private submitForecast(mod: ScatterModule, value: number, btn?: HTMLButtonElement): void {
    const fittedExpected =
      !mod.curveFn && this.residuals
        ? this.residuals.slope * mod.forecast.targetX + this.residuals.intercept
        : mod.forecast.expectedY;
    const okByModel = Math.abs(value - mod.forecast.expectedY) <= mod.forecast.tolerance;
    const okByPlayerLine = Math.abs(value - fittedExpected) <= mod.forecast.tolerance;

    if (okByModel || okByPlayerLine) {
      if (btn) btn.classList.add('correct');
      this.forecastSubmittedY = value;
      this.forecastCorrect = true;
      this.sound.play('node_powerup');
      this.renderer.triggerEnergyWave(0.38, 0.5, '#22f3ff');
      const earned = Math.max(120, 220 - this.moduleMistakes * 20);
      this.completeActiveModule(
        mod,
        earned,
        `Forecast confirmed (${value}${mod.yUnit} at ${mod.forecast.targetX}${mod.xUnit}). ${mod.title} is now feeding clean power into the microgrid!`
      );
    } else {
      if (btn) btn.classList.add('wrong');
      this.moduleMistakes++;
      this.sound.play('error');
      this.showFeedback(
        this.elScatterFeedback,
        'err',
        `Not quite! Check where the glowing cyan line crosses x = ${mod.forecast.targetX}${mod.xUnit} on the vertical forecast band.`
      );
    }
  }

  // =========================================================================
  // TWO-WAY RELATIVE-FREQUENCY TABLE STUDIO
  // =========================================================================

  private initTableModule(mod: TwoWayTableModule): void {
    this.tablePhase = 'table_fill';
    this.elTableTag.textContent = mod.sectorTag;
    this.elTableTitle.textContent = mod.title;
    this.elTableBrief.textContent = mod.brief;
    this.elTableModeBadge.textContent =
      mod.frequencyMode === 'row' ? 'ROW RELATIVE FREQUENCIES' : 'COLUMN RELATIVE FREQUENCIES';
    this.elFreqTableHeading.textContent =
      mod.frequencyMode === 'row'
        ? '2. ROW RELATIVE FREQUENCY (EACH ROW = 100%)'
        : '2. COLUMN RELATIVE FREQUENCY (EACH COLUMN = 100%)';

    this.elTableInsightBox.classList.add('hidden');
    this.elTableInsightBox.innerHTML = '';
    this.hideFeedback(this.elTableFeedback);
    this.elBtnCheckTable.disabled = false;

    const r0Tot = mod.counts[0][0] + mod.counts[0][1];
    const r1Tot = mod.counts[1][0] + mod.counts[1][1];
    const c0Tot = mod.counts[0][0] + mod.counts[1][0];
    const c1Tot = mod.counts[0][1] + mod.counts[1][1];
    const grand = r0Tot + r1Tot;

    this.elRawTableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${mod.rowHeaderTitle}</th>
            <th>${mod.colHeaders[0]}</th>
            <th>${mod.colHeaders[1]}</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="row-head">${mod.rowLabels[0]}</td>
            <td class="mono-val">${mod.counts[0][0]}</td>
            <td class="mono-val">${mod.counts[0][1]}</td>
            <td class="total-cell">${r0Tot}</td>
          </tr>
          <tr>
            <td class="row-head">${mod.rowLabels[1]}</td>
            <td class="mono-val">${mod.counts[1][0]}</td>
            <td class="mono-val">${mod.counts[1][1]}</td>
            <td class="total-cell">${r1Tot}</td>
          </tr>
          <tr>
            <td class="row-head">Total</td>
            <td class="total-cell">${c0Tot}</td>
            <td class="total-cell">${c1Tot}</td>
            <td class="total-cell">${grand}</td>
          </tr>
        </tbody>
      </table>
    `;

    const isRow = mod.frequencyMode === 'row';
    const inputCell = (r: number, c: number) => `
      <td>
        <span class="freq-cell-wrap">
          <input class="freq-input" type="number" min="0" max="100" data-row="${r}" data-col="${c}" placeholder="?" aria-label="${mod.rowLabels[r]} ${mod.colHeaders[c]} percentage" />
          <span class="mono-val">%</span>
        </span>
      </td>
    `;

    this.elFreqTableWrap.innerHTML = `
      <table class="data-table">
        <thead>
          <tr>
            <th>${mod.rowHeaderTitle}</th>
            <th>${mod.colHeaders[0]}</th>
            <th>${mod.colHeaders[1]}</th>
            ${isRow ? '<th>Row Total</th>' : ''}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td class="row-head">${mod.rowLabels[0]}</td>
            ${inputCell(0, 0)}
            ${inputCell(0, 1)}
            ${isRow ? '<td class="total-cell">100%</td>' : ''}
          </tr>
          <tr>
            <td class="row-head">${mod.rowLabels[1]}</td>
            ${inputCell(1, 0)}
            ${inputCell(1, 1)}
            ${isRow ? '<td class="total-cell">100%</td>' : ''}
          </tr>
          ${
            !isRow
              ? `<tr>
                   <td class="row-head">Col Total</td>
                   <td class="total-cell">100%</td>
                   <td class="total-cell">100%</td>
                 </tr>`
              : ''
          }
        </tbody>
      </table>
    `;

    const inputs = this.elFreqTableWrap.querySelectorAll<HTMLInputElement>('.freq-input');
    inputs.forEach((inp) => {
      inp.addEventListener('input', () => {
        inp.classList.remove('err', 'ok');
        this.sound.play('tick', { volume: 0.45 });
      });
    });
  }

  private showTableHint(): void {
    if (!this.activeModule || this.activeModule.kind !== 'table') return;
    this.sound.play('pop');
    const first = this.activeModule.targets[0];
    const modeDesc =
      this.activeModule.frequencyMode === 'row'
        ? 'Divide each cell count by its ROW total, then multiply by 100.'
        : 'Divide each cell count by its COLUMN total, then multiply by 100.';
    this.showFeedback(this.elTableFeedback, 'warn', `Formula: ${modeDesc} Example: ${first.formulaHint}`);
  }

  private verifyTwoWayTable(): void {
    if (!this.activeModule || this.activeModule.kind !== 'table') return;
    const mod = this.activeModule;
    let allCorrect = true;
    let firstHint = '';

    for (const target of mod.targets) {
      const inp = this.elFreqTableWrap.querySelector<HTMLInputElement>(
        `input[data-row="${target.row}"][data-col="${target.col}"]`
      );
      if (!inp) continue;
      const val = parseFloat(inp.value);
      if (Number.isFinite(val) && Math.abs(val - target.expectedPct) <= 1) {
        inp.classList.remove('err');
        inp.classList.add('ok');
      } else {
        inp.classList.remove('ok');
        inp.classList.add('err');
        allCorrect = false;
        if (!firstHint) firstHint = target.formulaHint;
      }
    }

    if (allCorrect) {
      this.sound.play('pulse_success');
      this.score += 140;
      this.updateTopHud();
      this.renderer.triggerEnergyWave(0.5, 0.5);
      this.elBtnCheckTable.disabled = true;
      this.tablePhase = 'table_insight';
      this.showFeedback(this.elTableFeedback, 'ok', 'All relative frequencies locked! Answer the Grid Load Insight below.');
      this.renderTableInsight(mod);
    } else {
      this.moduleMistakes++;
      this.sound.play('error');
      this.showFeedback(this.elTableFeedback, 'err', `Check highlighted cells. Hint: ${firstHint}`);
    }
  }

  private renderTableInsight(mod: TwoWayTableModule): void {
    this.elTableInsightBox.classList.remove('hidden');
    this.elTableInsightBox.innerHTML = `
      <p class="insight-prompt">3. GRID LOAD FORECAST INSIGHT: ${mod.insightQuestion.prompt}</p>
      <div class="insight-options" id="insight-opts"></div>
    `;
    const wrap = document.getElementById('insight-opts')!;
    for (const opt of mod.insightQuestion.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'insight-opt';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => {
        if (opt.id === mod.insightQuestion.correctId) {
          btn.style.borderColor = 'var(--mint)';
          btn.style.background = 'rgba(52, 211, 153, 0.22)';
          this.sound.play('node_powerup');
          this.renderer.triggerEnergyWave(0.5, 0.5, '#22f3ff');
          const earned = Math.max(120, 200 - this.moduleMistakes * 20);
          this.completeActiveModule(mod, earned, mod.insightQuestion.explanation);
        } else {
          btn.style.borderColor = 'var(--coral)';
          this.moduleMistakes++;
          this.sound.play('error');
          this.showFeedback(this.elTableFeedback, 'err', 'Compare the percentage rows/columns carefully and try again.');
        }
      });
      wrap.appendChild(btn);
    }
  }

  // =========================================================================
  // MODULE COMPLETION
  // =========================================================================

  private completeActiveModule(mod: DatasetModule, earnedPoints: number, summary: string): void {
    this.completedIds.add(mod.id);
    this.score += earnedPoints;
    this.save.moduleBestScores[mod.id] = Math.max(this.save.moduleBestScores[mod.id] ?? 0, earnedPoints);
    this.persistSave();
    this.updateTopHud();

    this.lastCompletedPoints = earnedPoints;
    this.lastCompletedSummary = summary;
    this.view = 'complete';

    this.elCompleteTitle.textContent = `${mod.title} Online!`;
    this.elCompleteSummary.textContent = this.lastCompletedSummary;
    this.elCompletePoints.textContent = `+${this.lastCompletedPoints}`;
    this.elCompleteGrid.textContent = `${this.completedIds.size}/${MODULES.length}`;

    const allDone = this.completedIds.size >= MODULES.length;
    this.elBtnCompleteNext.textContent = allDone ? 'REPLAY SECTOR 01' : 'NEXT SECTOR';
    this.elCompleteModal.classList.remove('hidden');
  }

  // =========================================================================
  // CANVAS POINTER INTERACTION
  // =========================================================================

  private onCanvasPointerDown(e: PointerEvent): void {
    this.sound.unlockAndStartBgm();

    if (this.view === 'hub') {
      const hitId = this.renderer.hitTestHubNode(e.clientX, e.clientY);
      if (hitId) {
        this.openModule(hitId);
      }
      return;
    }

    if (this.view !== 'scatter' || !this.activeModule || this.activeModule.kind !== 'scatter') return;
    const mod = this.activeModule;

    if (this.scatterPhase === 'outliers') {
      const pt = this.renderer.hitTestScatterPoint(mod, e.clientX, e.clientY);
      if (pt) {
        if (this.flaggedOutliers.has(pt.id)) {
          this.flaggedOutliers.delete(pt.id);
          this.sound.play('pop', { rate: 0.85 });
        } else {
          this.flaggedOutliers.add(pt.id);
          this.sound.play('flag');
        }
        const totalOutliers = mod.points.filter((p) => p.isOutlier).length;
        const countEl = document.getElementById('outlier-count-val');
        if (countEl) countEl.textContent = `${this.flaggedOutliers.size} / ${totalOutliers}`;
      }
      return;
    }

    if (this.scatterPhase === 'trendline' && !mod.curveFn) {
      const state = this.buildScatterRenderState(mod);
      const hitH = this.renderer.hitTestHandle(state, e.clientX, e.clientY);
      if (hitH) {
        this.activeHandle = hitH;
        this.sound.play('pop', { rate: 1.15 });
        this.canvas.setPointerCapture?.(e.pointerId);
      }
    }
  }

  private onCanvasPointerMove(e: PointerEvent): void {
    if (this.view === 'hub') {
      this.hoveredHubId = this.renderer.hitTestHubNode(e.clientX, e.clientY);
      this.canvas.style.cursor = this.hoveredHubId ? 'pointer' : 'default';
      return;
    }

    if (this.view !== 'scatter' || !this.activeModule || this.activeModule.kind !== 'scatter') {
      this.canvas.style.cursor = 'default';
      return;
    }
    const mod = this.activeModule;

    if (this.activeHandle !== null && this.scatterPhase === 'trendline') {
      const rect = this.canvas.getBoundingClientRect();
      const dataPt = this.renderer.screenToData(mod, e.clientX - rect.left, e.clientY - rect.top);
      // Keep handles separated horizontally by at least 15% of x-range so slope stays crisp
      const minSep = (mod.xMax - mod.xMin) * 0.15;
      if (this.activeHandle === 1) {
        this.handles.x1 = Math.min(dataPt.x, this.handles.x2 - minSep);
        this.handles.y1 = dataPt.y;
      } else {
        this.handles.x2 = Math.max(dataPt.x, this.handles.x1 + minSep);
        this.handles.y2 = dataPt.y;
      }
      this.recalcResiduals(mod);
      this.updateTrendlineTelemetry();

      this.tickAccumulator += 1;
      if (this.tickAccumulator % 5 === 0) {
        this.sound.play('tick', { volume: 0.35 });
      }
      this.canvas.style.cursor = 'grabbing';
      return;
    }

    // Hover states
    const state = this.buildScatterRenderState(mod);
    if (this.scatterPhase === 'trendline' && !mod.curveFn) {
      this.hoveredHandle = this.renderer.hitTestHandle(state, e.clientX, e.clientY);
      if (this.hoveredHandle) {
        this.canvas.style.cursor = 'grab';
        this.hoveredPointId = null;
        return;
      }
    } else {
      this.hoveredHandle = null;
    }

    const pt = this.renderer.hitTestScatterPoint(mod, e.clientX, e.clientY);
    this.hoveredPointId = pt ? pt.id : null;
    this.canvas.style.cursor = pt && this.scatterPhase === 'outliers' ? 'pointer' : 'default';
  }

  private onCanvasPointerUp(): void {
    if (this.activeHandle !== null) {
      this.activeHandle = null;
      this.sound.play('pop', { rate: 0.95, volume: 0.65 });
      this.canvas.style.cursor = 'default';
    }
  }

  // =========================================================================
  // FEEDBACK HELPERS & MAIN LOOP
  // =========================================================================

  private showFeedback(el: HTMLElement, kind: 'ok' | 'warn' | 'err', msg: string): void {
    el.className = `feedback-bar ${kind}`;
    el.textContent = msg;
    el.classList.remove('hidden');
  }

  private hideFeedback(el: HTMLElement): void {
    el.classList.add('hidden');
  }

  private buildScatterRenderState(mod: ScatterModule): ScatterRenderState {
    return {
      module: mod,
      phase: this.scatterPhase,
      flaggedIds: this.flaggedOutliers,
      handles: this.handles,
      activeHandle: this.activeHandle,
      hoveredHandle: this.hoveredHandle,
      hoveredPointId: this.hoveredPointId,
      residuals: this.residuals,
      forecastSubmittedY: this.forecastSubmittedY,
      forecastCorrect: this.forecastCorrect,
    };
  }

  private renderFrame(): void {
    const rec = this.getRecommendedModule();
    const hubState: HubRenderState = {
      completedIds: this.completedIds,
      hoveredModuleId: this.hoveredHubId,
      recommendedModuleId: this.completedIds.size < MODULES.length ? rec.id : null,
      showNodes: this.view === 'hub' || this.view === 'title',
    };

    const scatterState =
      this.activeModule && this.activeModule.kind === 'scatter'
        ? this.buildScatterRenderState(this.activeModule)
        : null;

    const mode: 'title' | 'hub' | 'scatter' | 'table' =
      this.view === 'title'
        ? 'title'
        : this.view === 'hub'
          ? 'hub'
          : this.activeModule?.kind === 'scatter'
            ? 'scatter'
            : 'table';

    this.renderer.render(mode, hubState, scatterState);
  }

  private loop = (ts: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    if (!this.paused) {
      this.renderer.update(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.sound.dispose();
  }
}

const game = new SolarTrendlineGame();
void game.init();
