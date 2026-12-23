import type {
  AttemptResult,
  GameModeOption,
  GameStateSnapshot,
  ShiftPuzzle,
} from '../types';

export interface ConsoleCallbacks {
  onStartGame: (mode: GameModeOption) => void;
  onDialChange: (value: number) => void;
  onToggleFactor: (factorId: string) => void;
  onClearFactors: () => void;
  onSubmit: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onReturnTitle: () => void;
  onContinueEndless: () => void;
}

export class ConsoleUI {
  private callbacks: ConsoleCallbacks;

  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private titleHighScore: HTMLElement;
  private modeButtons: HTMLButtonElement[];

  private hudBar: HTMLElement;
  private hudShift: HTMLElement;
  private hudModeBadge: HTMLElement;
  private hudTimer: HTMLElement;
  private pauseBtn: HTMLButtonElement;
  private hudScore: HTMLElement;
  private hudLanterns: HTMLElement;
  private hudStreak: HTMLElement;
  private muteBtn: HTMLButtonElement;

  private feedbackToast: HTMLElement;
  private pauseBanner: HTMLElement;

  private consolePanel: HTMLElement;
  private promptTitle: HTMLElement;
  private promptHint: HTMLElement;
  private vennWestLabel: HTMLElement;
  private vennEastLabel: HTMLElement;
  private vennLeftChips: HTMLElement;
  private vennSharedChips: HTMLElement;
  private vennRightChips: HTMLElement;
  private vennFormula: HTMLElement;
  private clearFactorsBtn: HTMLButtonElement;

  private dialWheel: HTMLElement;
  private dialNeedle: HTMLElement;
  private dialValueEl: HTMLElement;
  private dialUnitEl: HTMLElement;
  private dialMetaEl: HTMLElement;
  private confirmBtn: HTMLButtonElement;
  private stepButtons: HTMLButtonElement[];

  private endOverlay: HTMLElement;
  private endTitle: HTMLElement;
  private endSubtitle: HTMLElement;
  private endStats: HTMLElement;
  private endReplayBtn: HTMLButtonElement;
  private endEndlessBtn: HTMLButtonElement;
  private endTitleBtn: HTMLButtonElement;

  private selectedMode: GameModeOption = 'mixed';
  private currentMaxDial = 36;
  private currentDialValue = 1;
  private isDraggingDial = false;
  private lastDragAngle = 0;
  private dragAccum = 0;

  constructor(callbacks: ConsoleCallbacks) {
    this.callbacks = callbacks;

    this.titleOverlay = this.mustGet('title-overlay');
    this.startBtn = this.mustGet('start-btn') as HTMLButtonElement;
    this.titleHighScore = this.mustGet('title-highscore');
    this.modeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.mode-pill'));

    this.hudBar = this.mustGet('hud-bar');
    this.hudShift = this.mustGet('hud-shift');
    this.hudModeBadge = this.mustGet('hud-mode-badge');
    this.hudTimer = this.mustGet('hud-timer');
    this.pauseBtn = this.mustGet('pause-btn') as HTMLButtonElement;
    this.hudScore = this.mustGet('hud-score');
    this.hudLanterns = this.mustGet('hud-lanterns');
    this.hudStreak = this.mustGet('hud-streak');
    this.muteBtn = this.mustGet('mute-btn') as HTMLButtonElement;

    this.feedbackToast = this.mustGet('feedback-toast');
    this.pauseBanner = this.mustGet('pause-banner');

    this.consolePanel = this.mustGet('console-panel');
    this.promptTitle = this.mustGet('prompt-title');
    this.promptHint = this.mustGet('prompt-hint');
    this.vennWestLabel = this.mustGet('venn-west-label');
    this.vennEastLabel = this.mustGet('venn-east-label');
    this.vennLeftChips = this.mustGet('venn-left-chips');
    this.vennSharedChips = this.mustGet('venn-shared-chips');
    this.vennRightChips = this.mustGet('venn-right-chips');
    this.vennFormula = this.mustGet('venn-formula');
    this.clearFactorsBtn = this.mustGet('clear-factors-btn') as HTMLButtonElement;

    this.dialWheel = this.mustGet('dial-wheel');
    this.dialNeedle = this.mustGet('dial-needle');
    this.dialValueEl = this.mustGet('dial-value');
    this.dialUnitEl = this.mustGet('dial-unit');
    this.dialMetaEl = this.mustGet('dial-meta');
    this.confirmBtn = this.mustGet('confirm-btn') as HTMLButtonElement;
    this.stepButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('.dial-step-btn'));

    this.endOverlay = this.mustGet('end-overlay');
    this.endTitle = this.mustGet('end-title');
    this.endSubtitle = this.mustGet('end-subtitle');
    this.endStats = this.mustGet('end-stats');
    this.endReplayBtn = this.mustGet('end-replay-btn') as HTMLButtonElement;
    this.endEndlessBtn = this.mustGet('end-endless-btn') as HTMLButtonElement;
    this.endTitleBtn = this.mustGet('end-title-btn') as HTMLButtonElement;

    this.bindEvents();
  }

  private mustGet(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private bindEvents(): void {
    this.modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = (btn.dataset.mode as GameModeOption) || 'mixed';
        this.setSelectedMode(mode);
      });
    });

    this.startBtn.addEventListener('click', () => {
      this.callbacks.onStartGame(this.selectedMode);
    });

    this.pauseBtn.addEventListener('click', () => {
      this.callbacks.onTogglePause();
    });

    this.muteBtn.addEventListener('click', () => {
      this.callbacks.onToggleMute();
    });

    this.clearFactorsBtn.addEventListener('click', () => {
      this.callbacks.onClearFactors();
    });

    this.confirmBtn.addEventListener('click', () => {
      this.callbacks.onSubmit();
    });

    this.stepButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.delta || '0');
        this.callbacks.onDialChange(this.currentDialValue + delta);
      });
    });

    // Pointer-drag rotary brass dial
    const getAngle = (clientX: number, clientY: number): number => {
      const rect = this.dialWheel.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      return Math.atan2(clientY - cy, clientX - cx);
    };

    this.dialWheel.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.isDraggingDial = true;
      this.lastDragAngle = getAngle(e.clientX, e.clientY);
      this.dragAccum = 0;
      this.dialWheel.setPointerCapture(e.pointerId);
      this.dialWheel.classList.add('dragging');
    });

    this.dialWheel.addEventListener('pointermove', (e) => {
      if (!this.isDraggingDial) return;
      const angle = getAngle(e.clientX, e.clientY);
      let diff = angle - this.lastDragAngle;
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      this.lastDragAngle = angle;

      // ~14 degrees per dial step for tactile precision
      this.dragAccum += diff / 0.24;
      const steps = this.dragAccum > 0 ? Math.floor(this.dragAccum) : Math.ceil(this.dragAccum);
      if (steps !== 0) {
        this.dragAccum -= steps;
        this.callbacks.onDialChange(this.currentDialValue + steps);
      }
    });

    const endDrag = () => {
      this.isDraggingDial = false;
      this.dialWheel.classList.remove('dragging');
    };
    this.dialWheel.addEventListener('pointerup', endDrag);
    this.dialWheel.addEventListener('pointercancel', endDrag);

    // Mouse wheel over dial
    this.dialWheel.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const step = e.deltaY < 0 ? 1 : -1;
        this.callbacks.onDialChange(this.currentDialValue + step);
      },
      { passive: false },
    );

    this.endReplayBtn.addEventListener('click', () => {
      this.callbacks.onStartGame(this.selectedMode);
    });
    this.endEndlessBtn.addEventListener('click', () => {
      this.callbacks.onContinueEndless();
    });
    this.endTitleBtn.addEventListener('click', () => {
      this.callbacks.onReturnTitle();
    });
  }

  public setReady(ready: boolean): void {
    this.startBtn.disabled = !ready;
    this.startBtn.textContent = ready ? 'BEGIN WATCH' : 'LOADING...';
  }

  public setSelectedMode(mode: GameModeOption): void {
    this.selectedMode = mode;
    this.modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });
  }

  public setMuted(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'AUDIO OFF' : 'AUDIO ON';
    this.muteBtn.classList.toggle('muted', muted);
  }

  public renderPuzzle(puzzle: ShiftPuzzle, selectedFactorIds: string[], dialValue: number): void {
    this.currentMaxDial = puzzle.maxDial;
    this.currentDialValue = dialValue;

    const isLcm = puzzle.mode === 'lcm';
    this.hudModeBadge.textContent = isLcm ? 'BEACON SYNC · LCM' : 'CARGO PACKING · GCF';
    this.hudModeBadge.className = `hud-badge ${isLcm ? 'mode-lcm' : 'mode-gcf'}`;

    this.promptTitle.textContent = isLcm
      ? `Sync Beacons: ${puzzle.a}s & ${puzzle.b}s`
      : `Pack Equal Kits: ${puzzle.a} & ${puzzle.b} Crates`;

    this.promptHint.textContent = isLcm
      ? 'LCM: Multiply ALL prime factors in the Venn diagram once.'
      : 'GCF: Multiply ONLY the SHARED prime factors in the center overlap.';

    this.vennWestLabel.textContent = `West ${puzzle.a}`;
    this.vennEastLabel.textContent = `East ${puzzle.b}`;

    this.confirmBtn.textContent = isLcm ? 'SYNC BEACONS' : 'PACK KITS';
    this.confirmBtn.className = `confirm-btn ${isLcm ? 'btn-lcm' : 'btn-gcf'}`;

    this.renderVennChips(puzzle, selectedFactorIds);
    this.renderDial(puzzle, dialValue);
  }

  public renderVennChips(puzzle: ShiftPuzzle, selectedFactorIds: string[]): void {
    const selectedSet = new Set(selectedFactorIds);

    const populate = (container: HTMLElement, tokens: typeof puzzle.venn.leftOnly) => {
      container.innerHTML = '';
      if (tokens.length === 0) {
        const dash = document.createElement('span');
        dash.className = 'venn-empty';
        dash.textContent = '—';
        container.appendChild(dash);
        return;
      }
      for (const tok of tokens) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `factor-chip region-${tok.region}${selectedSet.has(tok.id) ? ' selected' : ''}`;
        btn.textContent = String(tok.prime);
        btn.setAttribute('aria-pressed', String(selectedSet.has(tok.id)));
        btn.addEventListener('click', () => {
          this.callbacks.onToggleFactor(tok.id);
        });
        container.appendChild(btn);
      }
    };

    populate(this.vennLeftChips, puzzle.venn.leftOnly);
    populate(this.vennSharedChips, puzzle.venn.shared);
    populate(this.vennRightChips, puzzle.venn.rightOnly);

    const chosenTokens = puzzle.venn.allTokens.filter((t) => selectedSet.has(t.id));
    if (chosenTokens.length === 0) {
      this.vennFormula.textContent = 'Tap prime chips to multiply, or turn the brass dial';
    } else {
      const product = chosenTokens.reduce((acc, t) => acc * t.prime, 1);
      const expr = chosenTokens.map((t) => t.prime).join(' × ');
      this.vennFormula.textContent = `Selected: ${expr} = ${product}`;
    }
  }

  public renderDial(puzzle: ShiftPuzzle, dialValue: number): void {
    this.currentDialValue = dialValue;
    this.currentMaxDial = puzzle.maxDial;

    const isLcm = puzzle.mode === 'lcm';
    this.dialValueEl.textContent = String(dialValue);
    this.dialUnitEl.textContent = isLcm ? 'SEC' : '/ KIT';

    // Map dial value 1..maxDial across -135deg to +135deg
    const frac = Math.min(1, Math.max(0, (dialValue - 1) / Math.max(1, this.currentMaxDial - 1)));
    const deg = -135 + frac * 270;
    this.dialNeedle.style.transform = `translate(-50%, -100%) rotate(${deg.toFixed(1)}deg)`;

    if (isLcm) {
      const westOn = dialValue % puzzle.a === 0;
      const eastOn = dialValue % puzzle.b === 0;
      this.dialMetaEl.innerHTML = `<span class="${westOn ? 'meta-ok' : 'meta-dim'}">West: ${westOn ? 'FLASH' : 'dark'}</span> · <span class="${eastOn ? 'meta-ok' : 'meta-dim'}">East: ${eastOn ? 'FLASH' : 'dark'}</span>`;
    } else {
      const remA = puzzle.a % Math.max(1, dialValue);
      const remB = puzzle.b % Math.max(1, dialValue);
      const kitsA = Math.floor(puzzle.a / Math.max(1, dialValue));
      const kitsB = Math.floor(puzzle.b / Math.max(1, dialValue));
      this.dialMetaEl.innerHTML = `<span class="${remA === 0 ? 'meta-ok' : 'meta-warn'}">W: ${kitsA}k${remA > 0 ? `+${remA}` : ''}</span> · <span class="${remB === 0 ? 'meta-ok' : 'meta-warn'}">E: ${kitsB}k${remB > 0 ? `+${remB}` : ''}</span>`;
    }
  }

  public updateHud(state: GameStateSnapshot): void {
    this.titleHighScore.textContent = `BEST HARBOR FUND: $${state.highScore}`;

    const isTitle = state.screen === 'title';
    const isPlaying = state.screen === 'playing';
    const isEnd = state.screen === 'gameover' || state.screen === 'victory';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudBar.classList.toggle('hidden', !isPlaying);
    this.consolePanel.classList.toggle('hidden', !isPlaying);
    this.endOverlay.classList.toggle('hidden', !isEnd);

    if (!isPlaying) {
      this.pauseBanner.classList.add('hidden');
      this.feedbackToast.classList.add('hidden');
    }

    if (isPlaying) {
      const shiftLabel =
        state.shiftNumber <= state.totalShifts
          ? `SHIFT ${state.shiftNumber}/${state.totalShifts}`
          : `ENDLESS #${state.shiftNumber}`;
      this.hudShift.textContent = shiftLabel;

      const secs = Math.max(0, Math.ceil(state.timeRemaining));
      this.hudTimer.textContent = `${secs}s`;
      this.hudTimer.classList.toggle('timer-low', secs <= 10 && !state.paused);
      this.hudTimer.classList.toggle('timer-paused', state.paused);

      this.pauseBtn.textContent = state.paused ? 'RESUME' : 'INSPECT';
      this.pauseBtn.classList.toggle('paused', state.paused);
      this.pauseBanner.classList.toggle('hidden', !state.paused);

      this.hudScore.textContent = `$${state.score}`;
      this.hudStreak.textContent = state.streak > 1 ? `${state.streak}x STREAK` : 'WATCH ACTIVE';

      let lanternsHtml = '';
      for (let i = 0; i < state.maxLives; i++) {
        lanternsHtml += `<span class="lantern-dot ${i < state.lives ? 'lit' : 'out'}" title="Signal Integrity"></span>`;
      }
      this.hudLanterns.innerHTML = lanternsHtml;
    }
  }

  public showFeedback(result: AttemptResult | null): void {
    if (!result) {
      this.feedbackToast.classList.add('hidden');
      return;
    }
    this.feedbackToast.classList.remove('hidden', 'toast-success', 'toast-warn');
    this.feedbackToast.classList.add(result.correct ? 'toast-success' : 'toast-warn');
    this.feedbackToast.innerHTML = `<strong>${result.headline}</strong> <span>${result.detail}</span>`;
  }

  public showEndScreen(
    victory: boolean,
    score: number,
    highScore: number,
    shiftsCleared: number,
    bestStreak: number,
  ): void {
    this.endTitle.textContent = victory ? 'NIGHT WATCH COMPLETE!' : 'FOG CLOSED THE HARBOR';
    this.endSubtitle.textContent = victory
      ? 'Both coastal beacons shone in perfect harmony all night.'
      : 'Signal integrity faded before dawn. Ready to relight the towers?';

    this.endStats.innerHTML = `
      <div class="stat-box"><span class="stat-k">HARBOR FUNDS</span><span class="stat-v">$${score}</span></div>
      <div class="stat-box"><span class="stat-k">SHIFTS CLEARED</span><span class="stat-v">${shiftsCleared}</span></div>
      <div class="stat-box"><span class="stat-k">BEST STREAK</span><span class="stat-v">${bestStreak}x</span></div>
      <div class="stat-box"><span class="stat-k">HIGH RECORD</span><span class="stat-v">$${highScore}</span></div>
    `;

    this.endEndlessBtn.classList.toggle('hidden', !victory);
  }
}
