import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { ObservatoryRenderer } from './renderer';
import { LAB_PRESETS, SCENARIOS } from './scenarios';
import { ObservatorySound } from './sound';
import {
  compareHandles,
  computeStats,
  formatStat,
  HANDLE_ORDER,
  roundHalf,
} from './stats';
import type {
  BoxHandles,
  DotPoint,
  GameMode,
  GameStateSnapshot,
  HandleErrorMap,
  HandleKey,
  SaveData,
  ScenarioDef,
  ScreenState,
  StatsSummary,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedCount: 1,
  completedIds: [],
  highScore: 0,
  bestAccuracy: 0,
};

const GUST_INTERVAL = 5.5;

class OutlierWindObservatory {
  private renderer: ObservatoryRenderer;
  private sound: ObservatorySound;
  private canvas: HTMLCanvasElement;
  private stageEl: HTMLElement;

  // Game State
  private screen: ScreenState = 'title';
  private mode: GameMode = 'campaign';
  private scenarioIndex = 0;
  private score = 0;
  private lives = 3;
  private paused = false;
  private saveData: SaveData = { ...DEFAULT_SAVE };

  // Data & Box Plot
  private dots: DotPoint[] = [];
  private nextDotId = 1;
  private stats: StatsSummary = computeStats([]);
  private handles: BoxHandles = { min: 5, q1: 10, med: 15, q3: 20, max: 25 };
  private handleErrors: HandleErrorMap = {};
  private sandboxAutoSync = true;

  // Smooth Animated Visual Values
  private displayMean = 15;
  private displayMedian = 15;
  private time = 0;
  private errorFlash = 0;
  private lockSweep = 0;
  private gustTimer = 0;
  private gustPhase = 0;
  private overloadActive = false;
  private showingHint = false;

  // Interaction State
  private hoveredDotId: number | null = null;
  private draggedDotId: number | null = null;
  private hoveredHandle: HandleKey | null = null;
  private draggedHandle: HandleKey | null = null;
  private focusedHandle: HandleKey | null = null;
  private lastSnapVal: number | null = null;
  private toastTimeout: number | null = null;
  private rafId: number | null = null;
  private lastFrameTs = 0;

  // DOM References
  private elScenarioStrip = document.getElementById('scenario-strip')!;
  private elValMean = document.getElementById('val-mean')!;
  private elValMedian = document.getElementById('val-median')!;
  private elValRange = document.getElementById('val-range')!;
  private elValIqr = document.getElementById('val-iqr')!;
  private elValMad = document.getElementById('val-mad')!;
  private elScenarioTag = document.getElementById('scenario-tag')!;
  private elScenarioMeta = document.getElementById('scenario-meta')!;
  private elLabTools = document.getElementById('lab-tools')!;
  private elIntegrityBox = document.getElementById('integrity-box')!;
  private elScorePill = document.getElementById('score-pill')!;
  private elBriefText = document.getElementById('brief-text')!;
  private elToast = document.getElementById('toast')!;
  private elBtnLab = document.getElementById('btn-lab') as HTMLButtonElement;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private elBtnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private elBtnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private elBtnSubmit = document.getElementById('btn-submit') as HTMLButtonElement;
  private elBtnAutoSync = document.getElementById('btn-auto-sync') as HTMLButtonElement;
  private elOverlayTitle = document.getElementById('overlay-title')!;
  private elOverlayResult = document.getElementById('overlay-result')!;
  private elResultKicker = document.getElementById('result-kicker')!;
  private elResultTitle = document.getElementById('result-title')!;
  private elResultDesc = document.getElementById('result-desc')!;
  private elResultInsight = document.getElementById('result-insight')!;
  private elBtnResultPrimary = document.getElementById('btn-result-primary') as HTMLButtonElement;
  private elBtnResultSecondary = document.getElementById('btn-result-secondary') as HTMLButtonElement;

  constructor() {
    this.canvas = document.getElementById('observatory-canvas') as HTMLCanvasElement;
    this.stageEl = document.getElementById('stage')!;
    this.renderer = new ObservatoryRenderer(this.canvas);
    this.sound = new ObservatorySound();

    this.loadScenario(0, false);
    this.bindUI();
    this.bindCanvasInput();
    this.bindKeyboard();
    this.registerWindowGame();
    this.handleResize();
    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());

    void this.hydrateSave();
    void document.fonts?.ready?.then(() => this.renderFrame());
    this.startLoop();
  }

  private getCurrentScenario(): ScenarioDef {
    return SCENARIOS[Math.max(0, Math.min(SCENARIOS.length - 1, this.scenarioIndex))];
  }

  private getAxisBounds(): { axisMin: number; axisMax: number; tickStep: number } {
    if (this.mode === 'sandbox') {
      return { axisMin: 0, axisMax: 60, tickStep: 10 };
    }
    const s = this.getCurrentScenario();
    return { axisMin: s.axisMin, axisMax: s.axisMax, tickStep: s.tickStep };
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>('observatory_save_v1', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          ...DEFAULT_SAVE,
          ...raw,
          unlockedCount: Number.isFinite(raw.unlockedCount)
            ? Math.max(1, Math.min(SCENARIOS.length, raw.unlockedCount!))
            : 1,
          completedIds: Array.isArray(raw.completedIds) ? raw.completedIds : [],
          highScore: Number.isFinite(raw.highScore) ? raw.highScore! : 0,
          bestAccuracy: Number.isFinite(raw.bestAccuracy) ? raw.bestAccuracy! : 0,
        };
      }
      this.renderScenarioStrip();
      registerAutoSave(
        () => ({
          observatory_save_v1: {
            ...this.saveData,
            highScore: Math.max(this.saveData.highScore, this.score),
          },
        }),
        { intervalMs: 12000 }
      );
    } catch {
      // Fallback to in-memory defaults
    }
  }

  private persistSave(): void {
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    void saveState('observatory_save_v1', this.saveData);
  }

  private loadScenario(index: number, resetLives = true): void {
    this.scenarioIndex = Math.max(0, Math.min(SCENARIOS.length - 1, index));
    const scen = this.getCurrentScenario();

    if (resetLives) {
      this.lives = 3;
    }
    this.showingHint = false;
    this.handleErrors = {};
    this.errorFlash = 0;
    this.lockSweep = 0;
    this.gustTimer = 0;
    this.gustPhase = 0;
    this.overloadActive = Boolean(scen.overload);

    this.dots = scen.initialDots.map((val, i) => ({
      id: this.nextDotId++,
      value: val,
      displayValue: val,
      shifting: Boolean(scen.shiftingIndices?.includes(i)),
      baseValue: val,
    }));

    this.handles = { ...scen.initialHandles };
    this.recomputeStats(true);
    this.updateHUD();
  }

  private loadSandboxPreset(values: number[]): void {
    this.dots = values.map((v) => ({
      id: this.nextDotId++,
      value: v,
      displayValue: v,
    }));
    this.handleErrors = {};
    this.recomputeStats(true);
    if (this.sandboxAutoSync) {
      this.syncHandlesToStats();
    }
    this.updateHUD();
  }

  private recomputeStats(snapVisuals = false): void {
    this.stats = computeStats(this.dots.map((d) => d.value));
    if (snapVisuals) {
      this.displayMean = this.stats.mean;
      this.displayMedian = this.stats.median;
    }
    if (this.mode === 'sandbox' && this.sandboxAutoSync) {
      this.syncHandlesToStats();
    }
    this.updateStatBadges();
  }

  private syncHandlesToStats(): void {
    this.handles = {
      min: this.stats.min,
      q1: this.stats.q1,
      med: this.stats.median,
      q3: this.stats.q3,
      max: this.stats.max,
    };
  }

  private bindUI(): void {
    const startWithMode = (mode: GameMode) => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.mode = mode;
      this.screen = 'playing';
      this.elOverlayTitle.classList.add('hidden');
      this.elOverlayResult.classList.add('hidden');
      if (mode === 'sandbox') {
        this.overloadActive = false;
        this.loadSandboxPreset(LAB_PRESETS[1].dots);
      } else {
        this.loadScenario(this.scenarioIndex, true);
      }
      this.updateHUD();
    };

    document.getElementById('btn-start')!.addEventListener('click', () => startWithMode('campaign'));
    document.getElementById('btn-start-lab')!.addEventListener('click', () => startWithMode('sandbox'));

    this.elBtnLab.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.setMode(this.mode === 'campaign' ? 'sandbox' : 'campaign');
    });

    this.elBtnMute.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      const muted = this.sound.toggleMute();
      this.elBtnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    this.elBtnHint.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.showingHint = !this.showingHint;
      this.updateBriefText();
    });

    this.elBtnReset.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      if (this.mode === 'sandbox') {
        this.loadSandboxPreset(LAB_PRESETS[0].dots);
      } else {
        this.loadScenario(this.scenarioIndex, false);
      }
      this.showToast('Station readings reset', false);
    });

    this.elBtnSubmit.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.submitReport();
    });

    // Sandbox Lab buttons
    document.getElementById('btn-add-dot')!.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      if (this.dots.length >= 17) {
        this.showToast('Max 17 station readings reached', true);
        return;
      }
      const val = Math.round(this.stats.median || 25);
      this.dots.push({ id: this.nextDotId++, value: val, displayValue: val });
      this.sound.playSnap(val / 60);
      this.recomputeStats(false);
    });

    document.getElementById('btn-rem-dot')!.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      if (this.dots.length <= 5) {
        this.showToast('Keep at least 5 readings for a box plot', true);
        return;
      }
      this.dots.pop();
      this.sound.playSnap(0.3);
      this.recomputeStats(false);
    });

    document.getElementById('btn-add-outlier')!.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      if (this.dots.length >= 17) {
        this.showToast('Max 17 station readings reached', true);
        return;
      }
      const val = 56;
      this.dots.push({ id: this.nextDotId++, value: val, displayValue: val });
      this.sound.playGustShift();
      this.recomputeStats(false);
      this.showToast('56 mph outlier injected — watch Mean pull!', false);
    });

    this.elBtnAutoSync.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.sandboxAutoSync = !this.sandboxAutoSync;
      this.elBtnAutoSync.textContent = `Auto Box: ${this.sandboxAutoSync ? 'ON' : 'OFF'}`;
      this.elBtnAutoSync.classList.toggle('active', this.sandboxAutoSync);
      if (this.sandboxAutoSync) {
        this.syncHandlesToStats();
        this.handleErrors = {};
      }
      this.updateHUD();
    });

    document.getElementById('btn-preset-sym')!.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.loadSandboxPreset(LAB_PRESETS[0].dots);
    });

    document.getElementById('btn-preset-out')!.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.loadSandboxPreset(LAB_PRESETS[1].dots);
    });

    this.elBtnResultPrimary.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.elOverlayResult.classList.add('hidden');
      if (this.screen === 'gameover') {
        this.screen = 'playing';
        this.loadScenario(this.scenarioIndex, true);
      } else if (this.scenarioIndex + 1 < SCENARIOS.length) {
        this.screen = 'playing';
        this.loadScenario(this.scenarioIndex + 1, true);
      } else {
        this.screen = 'playing';
        this.score = 0;
        this.loadScenario(0, true);
      }
    });

    this.elBtnResultSecondary.addEventListener('click', () => {
      void this.sound.initAndUnlock();
      this.sound.playUiClick();
      this.elOverlayResult.classList.add('hidden');
      this.screen = 'playing';
      this.setMode('sandbox');
    });
  }

  private setMode(nextMode: GameMode): void {
    this.mode = nextMode;
    this.handleErrors = {};
    this.showingHint = false;
    if (this.mode === 'sandbox') {
      this.overloadActive = false;
      this.loadSandboxPreset(LAB_PRESETS[1].dots);
    } else {
      this.loadScenario(this.scenarioIndex, true);
    }
    this.updateHUD();
  }

  private bindCanvasInput(): void {
    const getCanvasPoint = (e: PointerEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    };

    const hitTestHandle = (x: number, y: number, isTouch: boolean): HandleKey | null => {
      const { axisMin, axisMax } = this.getAxisBounds();
      const positions = this.renderer.getHandleScreenPositions(this.handles, axisMin, axisMax);
      const hitR = isTouch ? 26 : 19;
      let best: { key: HandleKey; dist: number } | null = null;
      for (const hp of positions) {
        const dx = x - hp.x;
        const dy = y - hp.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= hitR && (!best || dist < best.dist)) {
          best = { key: hp.key, dist };
        }
      }
      return best ? best.key : null;
    };

    const hitTestDot = (x: number, y: number, isTouch: boolean): number | null => {
      const { axisMin, axisMax } = this.getAxisBounds();
      const positions = this.renderer.getDotScreenPositions(
        this.dots,
        this.stats,
        axisMin,
        axisMax
      );
      const hitR = isTouch ? 24 : 16;
      let best: { id: number; dist: number } | null = null;
      for (const dp of positions) {
        const dist = Math.hypot(x - dp.x, y - dp.y);
        if (dist <= hitR && (!best || dist < best.dist)) {
          best = { id: dp.id, dist };
        }
      }
      return best ? best.id : null;
    };

    this.canvas.addEventListener('pointerdown', (e: PointerEvent) => {
      if (this.screen !== 'playing') return;
      void this.sound.initAndUnlock();
      const pt = getCanvasPoint(e);
      const isTouch = e.pointerType === 'touch';

      // Check box-plot handles first (unless sandbox auto-sync is ON)
      const allowHandleDrag = !(this.mode === 'sandbox' && this.sandboxAutoSync);
      if (allowHandleDrag) {
        const hKey = hitTestHandle(pt.x, pt.y, isTouch);
        if (hKey) {
          this.draggedHandle = hKey;
          this.focusedHandle = hKey;
          this.lastSnapVal = this.handles[hKey];
          this.canvas.setPointerCapture(e.pointerId);
          this.canvas.style.cursor = 'grabbing';
          this.sound.playGrab();
          return;
        }
      }

      // Check data dots
      const dotId = hitTestDot(pt.x, pt.y, isTouch);
      if (dotId !== null) {
        this.draggedDotId = dotId;
        const dot = this.dots.find((d) => d.id === dotId);
        this.lastSnapVal = dot ? dot.value : null;
        this.canvas.setPointerCapture(e.pointerId);
        this.canvas.style.cursor = 'grabbing';
        this.sound.playGrab();
      }
    });

    this.canvas.addEventListener('pointermove', (e: PointerEvent) => {
      if (this.screen !== 'playing') return;
      const pt = getCanvasPoint(e);
      const { axisMin, axisMax } = this.getAxisBounds();

      if (this.draggedHandle) {
        const rawVal = this.renderer.xToValue(pt.x, axisMin, axisMax);
        const clamped = Math.max(axisMin, Math.min(axisMax, roundHalf(rawVal)));
        this.setHandleConstrained(this.draggedHandle, clamped);
        if (this.lastSnapVal !== this.handles[this.draggedHandle]) {
          this.lastSnapVal = this.handles[this.draggedHandle];
          const norm = (this.lastSnapVal - axisMin) / Math.max(1, axisMax - axisMin);
          this.sound.playSnap(norm);
          delete this.handleErrors[this.draggedHandle];
        }
        return;
      }

      if (this.draggedDotId !== null) {
        const rawVal = this.renderer.xToValue(pt.x, axisMin, axisMax);
        const snapped = Math.max(axisMin, Math.min(axisMax, Math.round(rawVal)));
        const dot = this.dots.find((d) => d.id === this.draggedDotId);
        if (dot && dot.value !== snapped) {
          dot.value = snapped;
          dot.displayValue = snapped;
          if (dot.shifting) {
            dot.baseValue = snapped;
          }
          const norm = (snapped - axisMin) / Math.max(1, axisMax - axisMin);
          this.sound.playSnap(norm);
          this.recomputeStats(false);
        }
        return;
      }

      // Hover state
      const allowHandleDrag = !(this.mode === 'sandbox' && this.sandboxAutoSync);
      const hKey = allowHandleDrag ? hitTestHandle(pt.x, pt.y, false) : null;
      this.hoveredHandle = hKey;
      this.hoveredDotId = hKey ? null : hitTestDot(pt.x, pt.y, false);
      this.canvas.style.cursor =
        this.hoveredHandle || this.hoveredDotId !== null ? 'grab' : 'default';
    });

    const endDrag = (e: PointerEvent) => {
      if (this.draggedHandle || this.draggedDotId !== null) {
        try {
          this.canvas.releasePointerCapture(e.pointerId);
        } catch {
          // Ignore if already released
        }
      }
      this.draggedHandle = null;
      this.draggedDotId = null;
      this.lastSnapVal = null;
      this.canvas.style.cursor =
        this.hoveredHandle || this.hoveredDotId !== null ? 'grab' : 'default';
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (this.screen !== 'playing') return;
      if (e.key === 'Enter' && !e.repeat) {
        void this.sound.initAndUnlock();
        this.submitReport();
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const curIdx = this.focusedHandle ? HANDLE_ORDER.indexOf(this.focusedHandle) : -1;
        const nextIdx = (curIdx + (e.shiftKey ? -1 : 1) + HANDLE_ORDER.length) % HANDLE_ORDER.length;
        this.focusedHandle = HANDLE_ORDER[nextIdx];
        this.sound.playUiClick();
        return;
      }
      if (
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight') &&
        !(this.mode === 'sandbox' && this.sandboxAutoSync)
      ) {
        e.preventDefault();
        if (!this.focusedHandle) this.focusedHandle = 'med';
        const step = e.shiftKey ? 1 : 0.5;
        const delta = e.key === 'ArrowRight' ? step : -step;
        const { axisMin, axisMax } = this.getAxisBounds();
        const nextVal = Math.max(
          axisMin,
          Math.min(axisMax, roundHalf(this.handles[this.focusedHandle] + delta))
        );
        this.setHandleConstrained(this.focusedHandle, nextVal);
        this.sound.playSnap((nextVal - axisMin) / Math.max(1, axisMax - axisMin));
        delete this.handleErrors[this.focusedHandle];
      }
    });
  }

  private setHandleConstrained(key: HandleKey, value: number): void {
    const idx = HANDLE_ORDER.indexOf(key);
    const { axisMin, axisMax } = this.getAxisBounds();
    const minBound = idx > 0 ? this.handles[HANDLE_ORDER[idx - 1]] : axisMin;
    const maxBound = idx < HANDLE_ORDER.length - 1 ? this.handles[HANDLE_ORDER[idx + 1]] : axisMax;
    this.handles[key] = Math.max(minBound, Math.min(maxBound, value));
  }

  public submitReport(): boolean {
    if (this.screen !== 'playing') return false;

    const check = compareHandles(this.handles, this.stats);
    if (check.valid) {
      this.handleErrors = {};
      this.lockSweep = 0.01;
      const { axisMin, axisMax } = this.getAxisBounds();
      this.renderer.spawnLockParticles(axisMin, axisMax, this.handles);
      this.sound.playLockSuccess();

      if (this.mode === 'sandbox') {
        this.showToast('Exact 5-number summary matched!', false);
        return true;
      }

      const scen = this.getCurrentScenario();
      const earned = 100 + this.lives * 50 + scen.index * 25;
      this.score += earned;
      if (!this.saveData.completedIds.includes(scen.id)) {
        this.saveData.completedIds.push(scen.id);
      }
      if (this.scenarioIndex + 2 > this.saveData.unlockedCount) {
        this.saveData.unlockedCount = Math.min(SCENARIOS.length, this.scenarioIndex + 2);
      }
      this.persistSave();
      this.updateHUD();
      this.showToast(`Report Certified! +${earned} PTS`, false);

      // Show completion modal after a crisp beat
      window.setTimeout(() => {
        if (this.screen === 'playing' && this.mode === 'campaign') {
          this.openClearModal(scen, earned);
        }
      }, 650);
      return true;
    }

    // Misplaced quartile(s)
    this.handleErrors = check.errors;
    this.errorFlash = 1.0;
    this.sound.playErrorBuzz();
    if (navigator.vibrate) {
      try {
        navigator.vibrate(25);
      } catch {
        // Ignore on unsupported browsers
      }
    }

    const badKeys = Object.keys(check.errors)
      .map((k) => k.toUpperCase())
      .join(', ');

    if (this.mode === 'sandbox') {
      this.showToast(`Adjust handles: ${badKeys}`, true);
      return false;
    }

    this.lives = Math.max(0, this.lives - 1);
    this.updateHUD();

    if (this.lives <= 0) {
      this.screen = 'gameover';
      this.openGameOverModal(badKeys);
    } else {
      this.showToast(`Report rejected — check ${badKeys} (${this.lives} integrity left)`, true);
    }
    return false;
  }

  private openClearModal(scen: ScenarioDef, earned: number): void {
    const isFinal = this.scenarioIndex === SCENARIOS.length - 1;
    this.elResultKicker.textContent = isFinal ? 'ALL STATIONS CERTIFIED' : 'METEOROLOGICAL REPORT LOCKED';
    this.elResultTitle.textContent = isFinal
      ? 'Observatory Mastery Complete!'
      : `${scen.name} Certified`;
    this.elResultDesc.textContent = isFinal
      ? `You calibrated all 5 weather stations with a total score of ${this.score} PTS. Open Sandbox Lab anytime to explore custom distributions.`
      : `Box plot locked with exact five-number summary (${this.stats.min}, ${this.stats.q1}, ${this.stats.median}, ${this.stats.q3}, ${this.stats.max}). Earned +${earned} PTS.`;

    const pull = this.stats.mean - this.stats.median;
    const pullSign = pull >= 0 ? '+' : '';
    this.elResultInsight.textContent =
      Math.abs(pull) >= 0.4
        ? `Data Insight: Outliers pulled the Mean (${this.stats.mean.toFixed(1)} mph) ${pullSign}${pull.toFixed(1)} mph away from the resistant Median (${formatStat(this.stats.median, 1)} mph). IQR = ${formatStat(this.stats.iqr, 1)} mph.`
        : `Data Insight: In a symmetric distribution, Mean (${this.stats.mean.toFixed(1)} mph) and Median (${formatStat(this.stats.median, 1)} mph) align closely. IQR = ${formatStat(this.stats.iqr, 1)} mph.`;

    this.elBtnResultPrimary.textContent = isFinal ? 'Play Campaign Again' : 'Next Scenario';
    this.elBtnResultSecondary.textContent = 'Open Sandbox Lab';
    this.elOverlayResult.classList.remove('hidden');
  }

  private openGameOverModal(badKeys: string): void {
    this.elResultKicker.textContent = 'REPORT INTEGRITY DEPLETED';
    this.elResultTitle.textContent = 'Meteorological Report Failed';
    this.elResultDesc.textContent = `Misplaced quartile locks (${badKeys}) compromised the station log. Recalibrate the five-number summary and try again.`;
    this.elResultInsight.textContent = `Tip: Sort the dots from left to right. Median splits the dataset in half; Q1 and Q3 are the medians of the lower and upper halves.`;
    this.elBtnResultPrimary.textContent = 'Retry Station';
    this.elBtnResultSecondary.textContent = 'Practice in Lab';
    this.elOverlayResult.classList.remove('hidden');
  }

  private showToast(msg: string, isError: boolean): void {
    this.elToast.textContent = msg;
    this.elToast.classList.toggle('error', isError);
    this.elToast.classList.add('show');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.elToast.classList.remove('show');
    }, 2600);
  }

  private updateHUD(): void {
    this.renderScenarioStrip();
    this.updateStatBadges();
    this.updateBriefText();

    const isLab = this.mode === 'sandbox';
    this.elBtnLab.classList.toggle('active', isLab);
    this.elBtnLab.textContent = isLab ? 'Campaign' : 'Lab Mode';
    this.elLabTools.classList.toggle('visible', isLab);
    this.elScenarioMeta.style.display = isLab ? 'none' : 'flex';
    this.elIntegrityBox.style.display = isLab ? 'none' : 'inline-flex';
    this.elBtnHint.style.display = isLab ? 'none' : 'inline-flex';
    this.elBtnSubmit.textContent = isLab ? 'Check Box Plot' : 'Lock Report';
    this.elBtnSubmit.disabled = isLab && this.sandboxAutoSync;
    this.elBtnSubmit.style.opacity = isLab && this.sandboxAutoSync ? '0.45' : '1';
    this.elScorePill.textContent = `${this.score} PTS`;

    const scen = this.getCurrentScenario();
    this.elScenarioTag.textContent = scen.tag;
    this.elScenarioTag.classList.toggle('alert', Boolean(scen.overload || scen.hurricane));

    // Integrity pips
    const pips = this.elIntegrityBox.querySelectorAll('.pip');
    pips.forEach((el, idx) => {
      el.classList.toggle('lost', idx >= this.lives);
    });
  }

  private updateStatBadges(): void {
    const hideMean = this.mode === 'campaign' && this.overloadActive;
    this.elValMean.textContent = hideMean ? 'OFFLINE' : `${this.stats.mean.toFixed(1)}`;
    this.elValMedian.textContent = `${formatStat(this.stats.median, 1)}`;
    this.elValRange.textContent = `${formatStat(this.stats.range, 0)}`;
    this.elValIqr.textContent = `${formatStat(this.stats.iqr, 1)}`;
    this.elValMad.textContent = hideMean ? '---' : `${this.stats.mad.toFixed(1)}`;
  }

  private updateBriefText(): void {
    if (this.mode === 'sandbox') {
      this.elBriefText.innerHTML =
        '<strong>Sandbox Lab:</strong> Drag dots freely, inject outliers, and watch the amber Mean fulcrum shift far more than the emerald Median.';
      return;
    }
    const scen = this.getCurrentScenario();
    if (this.showingHint) {
      this.elBriefText.innerHTML = `<strong>Analyst Hint:</strong> ${scen.hint}`;
    } else {
      this.elBriefText.innerHTML = `<strong>${scen.name}:</strong> ${scen.brief}`;
    }
  }

  private renderScenarioStrip(): void {
    this.elScenarioStrip.innerHTML = '';
    SCENARIOS.forEach((scen, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scen-pill';
      const unlocked = idx < this.saveData.unlockedCount;
      const done = this.saveData.completedIds.includes(scen.id);
      if (this.mode === 'campaign' && idx === this.scenarioIndex) {
        btn.classList.add('active');
      }
      if (done) btn.classList.add('done');
      btn.disabled = !unlocked;
      const shortName = scen.name.split(' ')[0];
      btn.textContent = `${done ? '✓ ' : `${idx + 1}. `}${shortName}`;
      btn.title = unlocked ? scen.name : `Locked: Clear ${SCENARIOS[idx - 1].name} first`;
      btn.addEventListener('click', () => {
        void this.sound.initAndUnlock();
        this.sound.playUiClick();
        this.mode = 'campaign';
        this.screen = 'playing';
        this.elOverlayTitle.classList.add('hidden');
        this.elOverlayResult.classList.add('hidden');
        this.loadScenario(idx, true);
      });
      this.elScenarioStrip.appendChild(btn);
    });
  }

  private handleResize = (): void => {
    const rect = this.stageEl.getBoundingClientRect();
    this.renderer.resize(rect.width, rect.height);
    this.renderFrame();
  };

  private startLoop(): void {
    this.lastFrameTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTs) / 1000));
      this.lastFrameTs = now;
      if (!this.paused) {
        this.stepSimulation(dt);
      }
      this.renderFrame();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public stepSimulation(dt: number): void {
    this.time += dt;

    // Smoothly glide fulcrum & median divider
    const lerpRate = Math.min(1, dt * 11);
    this.displayMean += (this.stats.mean - this.displayMean) * lerpRate;
    this.displayMedian += (this.stats.median - this.displayMedian) * lerpRate;

    for (const d of this.dots) {
      d.displayValue += (d.value - d.displayValue) * Math.min(1, dt * 14);
    }

    if (this.errorFlash > 0) {
      this.errorFlash = Math.max(0, this.errorFlash - dt * 1.8);
    }
    if (this.lockSweep > 0) {
      this.lockSweep = Math.min(1, this.lockSweep + dt * 1.6);
      if (this.lockSweep >= 1) this.lockSweep = 0;
    }

    // Hurricane Gusts shifting outliers
    const scen = this.getCurrentScenario();
    const hurricaneOn = this.screen === 'playing' && this.mode === 'campaign' && Boolean(scen.hurricane);
    if (hurricaneOn && this.draggedHandle !== 'max' && this.draggedDotId === null) {
      this.gustTimer += dt;
      if (this.gustTimer >= GUST_INTERVAL) {
        this.gustTimer = 0;
        this.gustPhase = (this.gustPhase + 1) % 4;
        const deltas = [
          [0, 0],
          [2, 4],
          [-2, -4],
          [4, 2],
        ];
        const [d0, d1] = deltas[this.gustPhase];
        let shiftIdx = 0;
        for (const dot of this.dots) {
          if (dot.shifting && dot.baseValue !== undefined) {
            const delta = shiftIdx === 0 ? d0 : d1;
            dot.value = Math.max(40, Math.min(scen.axisMax, dot.baseValue + delta));
            shiftIdx++;
          }
        }
        this.recomputeStats(false);
        this.sound.playGustShift();
      }
    }

    const windFactor =
      (this.mode === 'sandbox' ? 0.8 : scen.windBaseSpeed) *
      (0.75 + Math.min(1.5, this.stats.mean / 32));
    this.renderer.updateEffects(dt, windFactor);
  }

  private renderFrame(): void {
    const { axisMin, axisMax, tickStep } = this.getAxisBounds();
    const scen = this.getCurrentScenario();
    const hurricaneActive = this.mode === 'campaign' && Boolean(scen.hurricane);

    this.renderer.render({
      dots: this.dots,
      stats: this.stats,
      handles: this.handles,
      axisMin,
      axisMax,
      tickStep,
      displayMean: this.displayMean,
      displayMedian: this.displayMedian,
      overloadActive: this.mode === 'campaign' && this.overloadActive,
      hurricaneActive,
      gustCountdown: hurricaneActive ? Math.min(1, this.gustTimer / GUST_INTERVAL) : 0,
      mode: this.mode,
      sandboxAutoSync: this.sandboxAutoSync,
      hoveredDotId: this.hoveredDotId,
      draggedDotId: this.draggedDotId,
      hoveredHandle: this.hoveredHandle,
      draggedHandle: this.draggedHandle,
      focusedHandle: this.focusedHandle,
      handleErrors: this.handleErrors,
      errorFlash: this.errorFlash,
      lockSweep: this.lockSweep,
      time: this.time,
      windBaseSpeed: scen.windBaseSpeed,
    });
  }

  private registerWindowGame(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return {
          screen: self.screen,
          mode: self.mode,
          score: self.score,
          lives: self.lives,
          scenarioIndex: self.scenarioIndex,
          scenarioId: self.getCurrentScenario().id,
          unlockedCount: self.saveData.unlockedCount,
          completedCount: self.saveData.completedIds.length,
          overloadActive: self.overloadActive,
          sandboxAutoSync: self.sandboxAutoSync,
          dots: self.dots.map((d) => d.value),
          handles: { ...self.handles },
          stats: { ...self.stats },
          player: {
            selectedDotId: self.draggedDotId,
            activeHandle: self.draggedHandle ?? self.focusedHandle,
          },
        };
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderFrame();
      },
      pause(): void {
        self.paused = true;
      },
      resume(): void {
        self.paused = false;
      },
      selectScenario(index: number): void {
        self.mode = 'campaign';
        self.screen = 'playing';
        self.elOverlayTitle.classList.add('hidden');
        self.elOverlayResult.classList.add('hidden');
        self.loadScenario(index, true);
        self.renderFrame();
      },
      setMode(mode: GameMode): void {
        self.screen = 'playing';
        self.elOverlayTitle.classList.add('hidden');
        self.elOverlayResult.classList.add('hidden');
        self.setMode(mode);
        self.renderFrame();
      },
      submitReport(): boolean {
        const ok = self.submitReport();
        self.renderFrame();
        return ok;
      },
      setHandles(partial: Partial<BoxHandles>): void {
        self.handles = { ...self.handles, ...partial };
        self.renderFrame();
      },
      snapHandlesToAnswer(): void {
        self.syncHandlesToStats();
        self.renderFrame();
      },
    };
  }
}

new OutlierWindObservatory();
