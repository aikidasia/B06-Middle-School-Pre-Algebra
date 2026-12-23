import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { TelegraphAudio } from './audio/synthAudio';
import {
  computeNextDivisionStep,
  validateVinculumSelection,
} from './math/longDivision';
import { buildShiftSignals, getShiftTitle } from './math/shifts';
import type {
  DivisionStep,
  GameScreen,
  GameStateSnapshot,
  LedgerEntry,
  SaveData,
  SignalDef,
} from './types';
import { BrassNeedleGauge } from './visuals/needleGauge';
import { OscilloscopeRenderer } from './visuals/oscilloscope';
import { FrequencyTuningDial } from './visuals/tuningDial';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestShift: 1,
  totalDecoded: 0,
};

const MAX_STABILITY = 3;
const MAX_EXTRA_STEPS_AFTER_CYCLE = 3;

class DecimalSignalDecoderApp {
  private readonly audio = new TelegraphAudio();
  private readonly scope: OscilloscopeRenderer;
  private readonly gauge: BrassNeedleGauge;
  private readonly dial: FrequencyTuningDial;

  // DOM references
  private readonly shellEl = document.getElementById('station-shell')!;
  private readonly shiftBadgeEl = document.getElementById('shift-badge')!;
  private readonly stabilityBarsEl = document.getElementById('stability-bars')!;
  private readonly streakEl = document.getElementById('streak-counter')!;
  private readonly scoreEl = document.getElementById('score-counter')!;
  private readonly muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
  private readonly muteLabelEl = document.getElementById('mute-label')!;

  private readonly callsignEl = document.getElementById('callsign-tag')!;
  private readonly freqEl = document.getElementById('freq-tag')!;
  private readonly fractionEl = document.getElementById('fraction-display')!;
  private readonly statusBannerEl = document.getElementById('status-banner')!;
  private readonly ribbonEl = document.getElementById('decimal-ribbon')!;
  private readonly clearBarBtn = document.getElementById('clear-bar-btn') as HTMLButtonElement;
  private readonly ribbonHintEl = document.getElementById('ribbon-hint')!;

  private readonly initialRemChipEl = document.getElementById('initial-rem-chip')!;
  private readonly initialRemValEl = document.getElementById('initial-rem-val')!;
  private readonly divisionStepsEl = document.getElementById('division-steps')!;

  private readonly stepBtn = document.getElementById('step-btn') as HTMLButtonElement;
  private readonly termBtn = document.getElementById('term-btn') as HTMLButtonElement;
  private readonly lockBtn = document.getElementById('lock-btn') as HTMLButtonElement;

  private readonly gaugeStatusTagEl = document.getElementById('gauge-status-tag')!;
  private readonly ledgerCountEl = document.getElementById('ledger-count')!;
  private readonly ledgerTapeEl = document.getElementById('ledger-tape')!;

  private readonly titleOverlayEl = document.getElementById('title-overlay')!;
  private readonly titleHighscoreEl = document.getElementById('title-highscore')!;
  private readonly startBtn = document.getElementById('start-btn') as HTMLButtonElement;

  private readonly overloadOverlayEl = document.getElementById('overload-overlay')!;
  private readonly dialTargetValEl = document.getElementById('dial-target-val')!;
  private readonly dialLockFillEl = document.getElementById('dial-lock-fill')!;

  private readonly shiftOverlayEl = document.getElementById('shift-overlay')!;
  private readonly shiftCompleteTitleEl = document.getElementById('shift-complete-title')!;
  private readonly shiftCompleteCopyEl = document.getElementById('shift-complete-copy')!;
  private readonly shiftStatScoreEl = document.getElementById('shift-stat-score')!;
  private readonly shiftStatStreakEl = document.getElementById('shift-stat-streak')!;
  private readonly shiftStatBestEl = document.getElementById('shift-stat-best')!;
  private readonly nextShiftBtn = document.getElementById('next-shift-btn') as HTMLButtonElement;

  // Game state
  private screen: GameScreen = 'title';
  private paused = false;
  private score = 0;
  private highScore = 0;
  private bestShift = 1;
  private totalDecoded = 0;
  private stability = MAX_STABILITY;
  private streak = 0;
  private shift = 1;
  private signalIndex = 0;
  private shiftSignals: SignalDef[] = [];
  private steps: DivisionStep[] = [];
  private ledger: LedgerEntry[] = [];

  private cycleDetected = false;
  private cycleMatchSourceIndex = -1; // -1 none, 0 = initialRem, or step index whose incomingRemainder matched
  private cycleMatchStepIndex = -1;
  private terminated = false;

  private vinculumStart: number | null = null;
  private vinculumEnd: number | null = null;
  private dragAnchorDigit: number | null = null;
  private isDraggingRibbon = false;

  private lastFrameTs = 0;
  private rafId = 0;
  private keysHeld = new Set<string>();
  private signalTransitionTimer = 0;
  private pendingNextSignal = false;

  constructor() {
    const scopeCanvas = document.getElementById('scope-canvas') as HTMLCanvasElement;
    const gaugeCanvas = document.getElementById('gauge-canvas') as HTMLCanvasElement;
    const dialCanvas = document.getElementById('dial-canvas') as HTMLCanvasElement;

    this.scope = new OscilloscopeRenderer(scopeCanvas);
    this.gauge = new BrassNeedleGauge(gaugeCanvas);
    this.dial = new FrequencyTuningDial(
      dialCanvas,
      (_freq, proximity) => {
        this.scope.setTuneClarity(proximity);
        this.audio.playDialTick(proximity);
      },
      () => this.onOverloadCleared(),
    );

    this.shiftSignals = buildShiftSignals(this.shift);
    this.loadCurrentSignal();
    this.bindUI();
    this.updateTouchCopy();
    this.hydrateSave();
    this.registerWindowHandle();
    this.startLoop();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<SaveData>('decimal_signal_decoder_save', DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      this.highScore = Number.isFinite(raw.highScore) ? raw.highScore : 0;
      this.bestShift = Number.isFinite(raw.bestShift) ? Math.max(1, raw.bestShift) : 1;
      this.totalDecoded = Number.isFinite(raw.totalDecoded) ? raw.totalDecoded : 0;
    }
    this.refreshTitleHighscore();

    registerAutoSave(
      () => ({
        decimal_signal_decoder_save: {
          schemaVersion: 1,
          highScore: Math.max(this.highScore, this.score),
          bestShift: Math.max(this.bestShift, this.shift),
          totalDecoded: this.totalDecoded,
        },
      }),
      { intervalMs: 12000 },
    );
  }

  private persistProgress(): void {
    this.highScore = Math.max(this.highScore, this.score);
    this.bestShift = Math.max(this.bestShift, this.shift);
    void saveState<SaveData>('decimal_signal_decoder_save', {
      schemaVersion: 1,
      highScore: this.highScore,
      bestShift: this.bestShift,
      totalDecoded: this.totalDecoded,
    });
  }

  private refreshTitleHighscore(): void {
    if (this.highScore > 0) {
      this.titleHighscoreEl.textContent = `BEST SCORE: ${String(this.highScore).padStart(4, '0')} · SHIFT ${this.bestShift}`;
      this.titleHighscoreEl.classList.remove('hidden');
    }
  }

  private updateTouchCopy(): void {
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
      const dialHint = document.querySelector('.dial-hint') as HTMLElement | null;
      if (dialHint && dialHint.dataset.touchCopy) {
        dialHint.textContent = dialHint.dataset.touchCopy;
      }
    }
  }

  private bindUI(): void {
    this.startBtn.addEventListener('click', () => this.beginWatch());
    this.nextShiftBtn.addEventListener('click', () => this.advanceToNextShift());

    this.stepBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.stepDivision();
    });

    this.termBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.submitTerminating();
    });

    this.lockBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.submitRepeating();
    });

    this.clearBarBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.clearVinculum();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.muteLabelEl.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    // Pointer-up globally ends ribbon drag cleanly
    window.addEventListener('pointerup', () => {
      this.isDraggingRibbon = false;
      this.dragAnchorDigit = null;
    });

    // Pointer-move on ribbon supports touch dragging across digit cells
    this.ribbonEl.addEventListener('pointermove', (e) => {
      if (!this.isDraggingRibbon || this.dragAnchorDigit === null) return;
      const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
      const cell = el?.closest('.digit-cell') as HTMLElement | null;
      if (cell && cell.dataset.digitIndex !== undefined) {
        const idx = Number(cell.dataset.digitIndex);
        if (Number.isFinite(idx)) {
          this.setVinculumRange(this.dragAnchorDigit, idx, false);
        }
      }
    });

    // Keyboard controls
    window.addEventListener('keydown', (e) => {
      this.keysHeld.add(e.code);

      if (this.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.beginWatch();
        }
        return;
      }

      if (this.screen === 'shift_complete') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.advanceToNextShift();
        }
        return;
      }

      if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.muteLabelEl.textContent = muted ? 'MUTED' : 'SFX ON';
        return;
      }

      if (this.screen === 'playing') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.stepDivision();
        } else if (e.code === 'KeyT') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.submitTerminating();
        } else if (e.code === 'KeyL') {
          e.preventDefault();
          this.audio.unlockAndStartBgm();
          this.submitRepeating();
        } else if (e.code === 'Escape' || e.code === 'Backspace') {
          this.clearVinculum();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keysHeld.delete(e.code);
    });

    // Responsive resize
    window.addEventListener('resize', () => {
      this.scope.resize();
      this.gauge.resize();
      this.dial.resize();
    });
  }

  private getCurrentSignal(): SignalDef {
    return this.shiftSignals[this.signalIndex] ?? this.shiftSignals[0];
  }

  private beginWatch(): void {
    this.audio.unlockAndStartBgm();
    this.screen = 'playing';
    this.titleOverlayEl.classList.remove('active');
    this.muteLabelEl.textContent = this.audio.isMuted() ? 'MUTED' : 'SFX ON';
    this.scope.resize();
    this.gauge.resize();
    this.syncHud();
  }

  private loadCurrentSignal(): void {
    const sig = this.getCurrentSignal();
    this.steps = [];
    this.cycleDetected = false;
    this.cycleMatchSourceIndex = -1;
    this.cycleMatchStepIndex = -1;
    this.terminated = false;
    this.vinculumStart = null;
    this.vinculumEnd = null;
    this.pendingNextSignal = false;
    this.signalTransitionTimer = 0;

    this.scope.setMode('idle', 1);
    this.gauge.setState('standby');

    this.callsignEl.textContent = sig.callsign;
    this.freqEl.textContent = `${sig.bandMhz.toFixed(1)} MHz`;
    this.fractionEl.textContent = `${sig.numerator} / ${sig.denominator}`;
    this.initialRemValEl.textContent = String(sig.analysis.initialRemainder);
    this.initialRemChipEl.classList.remove('rem-match');

    this.setStatusBanner('STEP TO DECODE', 'status-idle');
    this.setGaugeTag('STANDBY', '');
    this.setRibbonHint('Press STEP to compute decimal digits. Tap or drag digits to place the repeat bar.', '');

    this.renderRibbon();
    this.renderDivisionSteps();
    this.syncHud();
  }

  public stepDivision(): void {
    if (this.screen !== 'playing' || this.pendingNextSignal) return;
    const sig = this.getCurrentSignal();

    if (this.terminated) {
      this.setRibbonHint('Remainder reached 0! Press TERMINATING to punch this signal.', '');
      return;
    }

    const maxAllowedSteps = sig.analysis.isTerminating
      ? sig.analysis.minStepsToResolve
      : Math.min(10, sig.analysis.minStepsToResolve + MAX_EXTRA_STEPS_AFTER_CYCLE);

    if (this.steps.length >= maxAllowedSteps) {
      this.setRibbonHint('Cycle already visible on ribbon! Drag the repeat bar over the shortest repeating block.', 'warn');
      return;
    }

    const next = computeNextDivisionStep(sig.numerator, sig.denominator, this.steps);
    if (!next) return;

    this.steps.push(next);
    this.scope.triggerStepPulse();
    this.audio.playStepClick(next.digit);
    this.gauge.nudgeStep();

    if (next.isZero) {
      this.terminated = true;
      this.scope.setMode('terminated');
      this.gauge.setState('terminated');
      this.audio.playTerminateChime();
      this.setStatusBanner('TERMINATED (R = 0)', 'status-term');
      this.setGaugeTag('ZERO END', 'ok');
      this.setRibbonHint('Remainder hit 0! Press TERMINATING to punch to the brass ledger.', '');
    } else if (!this.cycleDetected && next.matchedStartIndex !== -1) {
      this.cycleDetected = true;
      this.cycleMatchSourceIndex = next.matchedStartIndex;
      this.cycleMatchStepIndex = next.index;
      this.scope.setMode('cycle', sig.analysis.repeating.length);
      this.gauge.setState('cycle_jump');
      this.audio.playNeedleJump();
      this.setStatusBanner('NEEDLE JUMP — CYCLE!', 'status-cycle');
      this.setGaugeTag('CYCLE!', 'alert');
      this.setRibbonHint(
        `Remainder ${next.remainder} repeated! Place the repeat bar over the recurring digit(s), then LOCK.`,
        'warn',
      );
    } else if (!this.cycleDetected) {
      this.scope.setMode('stepping');
      this.setStatusBanner(`STEP ${this.steps.length} · R = ${next.remainder}`, 'status-idle');
      this.setGaugeTag('SCANNING', '');
    }

    this.renderRibbon();
    this.renderDivisionSteps();
    this.syncHud();
  }

  public setVinculumRange(a: number, b: number, playSound = true): void {
    if (this.steps.length === 0) return;
    const start = Math.max(0, Math.min(a, b, this.steps.length - 1));
    const end = Math.max(0, Math.min(Math.max(a, b), this.steps.length - 1));

    const changed = this.vinculumStart !== start || this.vinculumEnd !== end;
    this.vinculumStart = start;
    this.vinculumEnd = end;

    if (changed && playSound) {
      this.audio.playBarSnap();
    }

    this.renderRibbon();
    this.updateVinculumPreviewHint();
    this.syncHud();
  }

  private clearVinculum(): void {
    this.vinculumStart = null;
    this.vinculumEnd = null;
    this.renderRibbon();
    this.setRibbonHint('Repeat bar cleared. Tap or drag across the repeating digits.', '');
    this.syncHud();
  }

  private updateVinculumPreviewHint(): void {
    if (this.vinculumStart === null || this.vinculumEnd === null) return;
    const sig = this.getCurrentSignal();
    const digits = this.steps.map((s) => String(s.digit)).join('');
    const prefix = digits.slice(0, this.vinculumStart);
    const block = digits.slice(this.vinculumStart, this.vinculumEnd + 1);
    const preview = `${sig.analysis.integerPart}.${prefix}${block}${block}${block.slice(0, 2)}...`;
    this.setRibbonHint(`BAR READS: ${preview} — Press LOCK REPEAT BAR to transmit.`, 'warn');
  }

  public submitTerminating(): void {
    if (this.screen !== 'playing' || this.pendingNextSignal) return;
    const sig = this.getCurrentSignal();

    if (sig.analysis.isTerminating && this.terminated) {
      this.onSignalDecoded(sig);
      return;
    }

    if (sig.analysis.isTerminating && !this.terminated) {
      this.setRibbonHint('Keep stepping until the remainder reaches 0 to verify termination!', 'warn');
      return;
    }

    // Wrong tag: signal is actually repeating!
    this.triggerScramble('SCRAMBLED — THIS SIGNAL REPEATS! PLACE THE REPEAT BAR.');
  }

  public submitRepeating(): void {
    if (this.screen !== 'playing' || this.pendingNextSignal) return;
    if (this.vinculumStart === null || this.vinculumEnd === null) {
      this.setRibbonHint('Select the repeating digits on the decimal ribbon first!', 'warn');
      return;
    }

    const sig = this.getCurrentSignal();
    const result = validateVinculumSelection(
      sig.analysis,
      this.steps,
      this.vinculumStart,
      this.vinculumEnd,
    );

    if (result.valid) {
      this.onSignalDecoded(sig);
    } else {
      this.triggerScramble(result.reason);
    }
  }

  private onSignalDecoded(sig: SignalDef): void {
    this.streak += 1;
    this.totalDecoded += 1;
    const basePts = 100 + sig.shift * 25 + (sig.analysis.isTerminating ? 0 : 40);
    const streakBonus = Math.min(150, (this.streak - 1) * 25);
    const earned = basePts + streakBonus;
    this.score += earned;
    this.persistProgress();

    this.audio.playTickerPunch();
    this.setStatusBanner(`PUNCHED +${earned}`, 'status-term');
    this.setRibbonHint('Verified! Punched onto brass ledger.', '');

    // Add to brass ledger
    const entry: LedgerEntry = {
      fraction: `${sig.numerator}/${sig.denominator}`,
      integerPart: sig.analysis.integerPart,
      nonRepeating: sig.analysis.nonRepeating,
      repeating: sig.analysis.repeating,
      isTerminating: sig.analysis.isTerminating,
      points: earned,
      shift: sig.shift,
      callsign: sig.callsign,
    };
    this.ledger.unshift(entry);
    this.renderLedger();

    // Brief beat so player sees the verified punch before advancing
    this.pendingNextSignal = true;
    this.signalTransitionTimer = 0.72;
    this.syncHud();
  }

  private triggerScramble(message: string): void {
    this.streak = 0;
    this.stability = Math.max(0, this.stability - 1);
    this.audio.playStaticScramble();
    this.scope.triggerScramble();
    this.setStatusBanner('SIGNAL SCRAMBLED!', 'status-error');
    this.setRibbonHint(message, 'err');

    this.shellEl.classList.remove('shake-error');
    void this.shellEl.offsetWidth;
    this.shellEl.classList.add('shake-error');

    if (this.stability <= 0) {
      this.enterStaticOverload();
    } else {
      this.syncHud();
    }
  }

  private enterStaticOverload(): void {
    this.screen = 'overload';
    const sig = this.getCurrentSignal();
    this.scope.setMode('overload');
    this.gauge.setState('overload');
    this.audio.playOverloadAlarm();

    this.dialTargetValEl.textContent = `${sig.bandMhz.toFixed(1)} MHz`;
    this.dialLockFillEl.style.width = '0%';
    this.overloadOverlayEl.classList.add('active');
    this.dial.resize();
    this.dial.activate(sig.bandMhz);
    this.syncHud();
  }

  private onOverloadCleared(): void {
    this.stability = MAX_STABILITY;
    this.screen = 'playing';
    this.overloadOverlayEl.classList.remove('active');
    this.dial.deactivate();
    this.audio.playTerminateChime();

    const sig = this.getCurrentSignal();
    if (this.terminated) {
      this.scope.setMode('terminated');
      this.gauge.setState('terminated');
    } else if (this.cycleDetected) {
      this.scope.setMode('cycle', sig.analysis.repeating.length);
      this.gauge.setState('cycle_jump');
    } else {
      this.scope.setMode('idle');
      this.gauge.setState('standby');
    }

    this.setStatusBanner('CARRIER RESTORED', 'status-term');
    this.setRibbonHint('Frequency retuned! Resume decoding the active signal.', '');
    this.syncHud();
  }

  private finishSignalTransition(): void {
    this.pendingNextSignal = false;
    if (this.signalIndex + 1 < this.shiftSignals.length) {
      this.signalIndex += 1;
      this.loadCurrentSignal();
    } else {
      // Shift complete!
      this.screen = 'shift_complete';
      this.audio.playShiftComplete();
      const info = getShiftTitle(this.shift);
      this.shiftCompleteTitleEl.textContent = `${info.title} CLEARED`;
      this.shiftCompleteCopyEl.textContent = `All ${this.shiftSignals.length} frequencies verified and punched onto the brass ledger.`;
      this.shiftStatScoreEl.textContent = String(this.score).padStart(4, '0');
      this.shiftStatStreakEl.textContent = `×${this.streak}`;
      this.shiftStatBestEl.textContent = String(Math.max(this.highScore, this.score)).padStart(4, '0');
      this.shiftOverlayEl.classList.add('active');
      this.syncHud();
    }
  }

  private advanceToNextShift(): void {
    this.audio.unlockAndStartBgm();
    this.shift += 1;
    this.signalIndex = 0;
    this.stability = MAX_STABILITY;
    this.shiftSignals = buildShiftSignals(this.shift);
    this.shiftOverlayEl.classList.remove('active');
    this.screen = 'playing';
    this.loadCurrentSignal();
  }

  private renderRibbon(): void {
    const sig = this.getCurrentSignal();
    this.ribbonEl.innerHTML = '';

    const prefix = document.createElement('span');
    prefix.className = 'ribbon-prefix';
    prefix.textContent = `${sig.analysis.integerPart}.`;
    this.ribbonEl.appendChild(prefix);

    if (this.steps.length === 0) {
      const ph = document.createElement('span');
      ph.className = 'ribbon-placeholder';
      ph.textContent = 'Press STEP DIVISION to reveal digits...';
      this.ribbonEl.appendChild(ph);
      return;
    }

    this.steps.forEach((step, idx) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.className = 'digit-cell';
      cell.dataset.digitIndex = String(idx);
      cell.textContent = String(step.digit);

      if (
        this.vinculumStart !== null &&
        this.vinculumEnd !== null &&
        idx >= this.vinculumStart &&
        idx <= this.vinculumEnd
      ) {
        cell.classList.add('selected');
      } else if (
        this.cycleDetected &&
        idx >= this.cycleMatchSourceIndex &&
        idx <= this.cycleMatchStepIndex
      ) {
        cell.classList.add('cycle-hint-glow');
      }

      cell.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        this.isDraggingRibbon = true;
        this.dragAnchorDigit = idx;
        this.setVinculumRange(idx, idx, true);
      });

      cell.addEventListener('pointerenter', () => {
        if (this.isDraggingRibbon && this.dragAnchorDigit !== null) {
          this.setVinculumRange(this.dragAnchorDigit, idx, false);
        }
      });

      this.ribbonEl.appendChild(cell);
    });

    if (this.cycleDetected) {
      const ellipsis = document.createElement('span');
      ellipsis.className = 'ribbon-prefix';
      ellipsis.style.opacity = '0.55';
      ellipsis.textContent = '…';
      this.ribbonEl.appendChild(ellipsis);
    }
  }

  private renderDivisionSteps(): void {
    const sig = this.getCurrentSignal();
    this.divisionStepsEl.innerHTML = '';

    // Highlight START R0 chip if cycle looped all the way back to digit 0!
    if (this.cycleDetected && this.cycleMatchSourceIndex === 0) {
      this.initialRemChipEl.classList.add('rem-match');
    } else {
      this.initialRemChipEl.classList.remove('rem-match');
    }

    if (this.steps.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'div-empty';
      empty.textContent = `Ready to divide ${sig.numerator} by ${sig.denominator}. Start remainder R₀ = ${sig.analysis.initialRemainder}.`;
      this.divisionStepsEl.appendChild(empty);
      return;
    }

    this.steps.forEach((step) => {
      const card = document.createElement('div');
      card.className = 'step-card';

      const isMatchClose = this.cycleDetected && step.index === this.cycleMatchStepIndex;
      // If matchedStartIndex === k > 0, the matching remainder was produced at step (k - 1)!
      const isMatchSource =
        this.cycleDetected &&
        this.cycleMatchSourceIndex > 0 &&
        step.index === this.cycleMatchSourceIndex - 1;

      if (step.isZero) {
        card.classList.add('term-zero');
      } else if (isMatchClose) {
        card.classList.add('match-close');
      } else if (isMatchSource) {
        card.classList.add('match-source');
      }

      const pillHtml = step.isZero
        ? `<span class="rem-pill zero">R = 0 END</span>`
        : isMatchClose
          ? `<span class="rem-pill match">R = ${step.remainder} ↺ REPEAT</span>`
          : isMatchSource
            ? `<span class="rem-pill match">R = ${step.remainder} ★ MATCH</span>`
            : `<span class="rem-pill">R = ${step.remainder}</span>`;

      card.innerHTML = `
        <div class="step-top">
          <span>STEP #${step.index + 1}</span>
          <span class="step-digit-badge">→ ${step.digit}</span>
        </div>
        <div class="step-calc">${step.dividend} ÷ ${sig.denominator} = ${step.digit} <small>(−${step.product})</small></div>
        <div class="step-rem">
          <span>REM</span>
          ${pillHtml}
        </div>
      `;

      this.divisionStepsEl.appendChild(card);
    });

    this.divisionStepsEl.scrollTop = this.divisionStepsEl.scrollHeight;
  }

  private renderLedger(): void {
    this.ledgerCountEl.textContent = `${this.ledger.length} PUNCHED`;
    this.ledgerTapeEl.innerHTML = '';

    if (this.ledger.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'ledger-empty';
      empty.textContent = 'Decoded signals punch onto tape here.';
      this.ledgerTapeEl.appendChild(empty);
      return;
    }

    for (const item of this.ledger) {
      const row = document.createElement('div');
      row.className = 'ledger-row';
      const decHtml = item.isTerminating
        ? `${item.integerPart}.${item.nonRepeating}`
        : `${item.integerPart}.${item.nonRepeating}<span class="vinculum-span">${item.repeating}</span>`;

      row.innerHTML = `
        <span class="ledger-math">${item.fraction} = <strong>${decHtml}</strong></span>
        <span class="ledger-pts">+${item.points}</span>
      `;
      this.ledgerTapeEl.appendChild(row);
    }
  }

  private setStatusBanner(text: string, cls: string): void {
    this.statusBannerEl.textContent = text;
    this.statusBannerEl.className = `status-banner ${cls}`;
  }

  private setGaugeTag(text: string, cls: string): void {
    this.gaugeStatusTagEl.textContent = text;
    this.gaugeStatusTagEl.className = `gauge-tag ${cls}`.trim();
  }

  private setRibbonHint(text: string, cls: string): void {
    this.ribbonHintEl.textContent = text;
    this.ribbonHintEl.className = `ribbon-hint ${cls}`.trim();
  }

  private syncHud(): void {
    const isModal = this.screen !== 'playing';
    this.shellEl.classList.toggle('modal-open', isModal);

    const roman = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
    const shiftLabel = roman[this.shift - 1] ?? String(this.shift);
    this.shiftBadgeEl.textContent = `SHIFT ${shiftLabel} · ${this.signalIndex + 1}/${this.shiftSignals.length}`;
    this.scoreEl.textContent = String(this.score).padStart(4, '0');
    this.streakEl.textContent = `×${this.streak}`;

    // Stability bars
    const bars = this.stabilityBarsEl.querySelectorAll('.stab-bar');
    bars.forEach((bar, i) => {
      bar.classList.remove('active', 'warn');
      if (i < this.stability) {
        bar.classList.add(this.stability === 1 ? 'warn' : 'active');
      }
    });

    // Button states
    const canInteract = this.screen === 'playing' && !this.pendingNextSignal;
    this.stepBtn.disabled = !canInteract || this.terminated;
    this.termBtn.disabled = !canInteract || this.steps.length === 0;
    this.lockBtn.disabled =
      !canInteract || this.vinculumStart === null || this.vinculumEnd === null;
  }

  private tick(dt: number): void {
    if (this.paused) return;
    const clampedDt = Math.min(0.1, Math.max(0, dt));

    if (this.pendingNextSignal) {
      this.signalTransitionTimer -= clampedDt;
      if (this.signalTransitionTimer <= 0) {
        this.finishSignalTransition();
      }
    }

    if (this.screen === 'overload') {
      const tuneSpeed = 28;
      if (this.keysHeld.has('ArrowLeft') || this.keysHeld.has('KeyA')) {
        this.dial.nudge(-tuneSpeed * clampedDt);
      }
      if (this.keysHeld.has('ArrowRight') || this.keysHeld.has('KeyD')) {
        this.dial.nudge(tuneSpeed * clampedDt);
      }
      this.dial.update(clampedDt);
      this.dialLockFillEl.style.width = `${Math.round(this.dial.lockProgress * 100)}%`;
    }

    this.scope.update(clampedDt);
    this.gauge.update(clampedDt);
  }

  private startLoop(): void {
    const frame = (ts: number) => {
      if (this.lastFrameTs === 0) this.lastFrameTs = ts;
      const dt = (ts - this.lastFrameTs) / 1000;
      this.lastFrameTs = ts;
      this.tick(dt);
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  private buildStateSnapshot(): GameStateSnapshot {
    const sig = this.getCurrentSignal();
    return {
      screen: this.screen,
      score: this.score,
      highScore: Math.max(this.highScore, this.score),
      lives: this.stability,
      stability: this.stability,
      maxStability: MAX_STABILITY,
      shift: this.shift,
      signalIndex: this.signalIndex,
      signalsPerShift: this.shiftSignals.length,
      streak: this.streak,
      decodedCount: this.ledger.length,
      currentFraction: `${sig.numerator}/${sig.denominator}`,
      currentSteps: this.steps.length,
      cycleDetected: this.cycleDetected,
      terminated: this.terminated,
      vinculumStart: this.vinculumStart,
      vinculumEnd: this.vinculumEnd,
      overloadProgress: this.dial.lockProgress,
      player: { x: this.signalIndex, y: this.shift },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.buildStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.tick(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      stepDivision() {
        self.stepDivision();
      },
      selectVinculum(start: number, end: number) {
        self.setVinculumRange(start, end, false);
      },
      submitTerminating() {
        self.submitTerminating();
      },
      submitRepeating() {
        self.submitRepeating();
      },
      setDialFreq(freq: number) {
        self.dial.setFreq(freq);
      },
    };
  }
}

void document.fonts.ready.then(() => {
  new DecimalSignalDecoderApp();
});
