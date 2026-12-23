import { ReactorState } from './types';
import { ALLOWED_PRIMES, evalPower, formatExpanded, toSuperscript } from './challenges';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onAdjustBase: (delta: number) => void;
  onAdjustExp: (delta: number) => void;
  onCyclePrimeBase: (slotIndex: number) => void;
  onAdjustPrimeExp: (slotIndex: number, delta: number) => void;
  onSubmit: () => void;
  onToggleMute: () => void;
}

export class ReactorHud {
  private cb: HudCallbacks;

  private elScore = document.getElementById('hud-score')!;
  private elStage = document.getElementById('hud-stage')!;
  private elOverdrive = document.getElementById('hud-overdrive')!;
  private elHeatText = document.getElementById('hud-heat-text')!;
  private elHeatFill = document.getElementById('hud-heat-fill')!;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private elDirectiveCard = document.getElementById('directive-card')!;
  private elModePill = document.getElementById('mode-pill')!;
  private elDirectiveText = document.getElementById('directive-text')!;
  private elDirectiveSub = document.getElementById('directive-sub')!;
  private elFeedback = document.getElementById('feedback-banner')!;

  private elControlDeck = document.getElementById('control-deck')!;
  private elExpControls = document.getElementById('exponent-controls')!;
  private elPrimeControls = document.getElementById('prime-controls')!;
  private elValBase = document.getElementById('val-base')!;
  private elValExp = document.getElementById('val-exp')!;
  private elReadoutEq = document.getElementById('readout-eq')!;
  private elReadoutContrast = document.getElementById('readout-contrast')!;
  private elBtnEngage = document.getElementById('btn-engage') as HTMLButtonElement;

  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elTitleBest = document.getElementById('title-best')!;
  private elBtnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private elGameOverOverlay = document.getElementById('gameover-overlay')!;
  private elGoScore = document.getElementById('go-score')!;
  private elGoCleared = document.getElementById('go-cleared')!;
  private elGoBest = document.getElementById('go-best')!;
  private elBtnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private lastPrimeSlotCount = -1;
  private ready = false;

  constructor(cb: HudCallbacks) {
    this.cb = cb;
    this.elBtnStart.disabled = true;
    this.bindEvents();
  }

  public setReady(): void {
    this.ready = true;
    this.elBtnStart.disabled = false;
  }

  private bindEvents(): void {
    this.elBtnStart.addEventListener('click', () => {
      if (!this.ready) return;
      this.cb.onStart();
    });

    this.elBtnRestart.addEventListener('click', () => {
      this.cb.onRestart();
    });

    this.elBtnMute.addEventListener('click', () => {
      this.cb.onToggleMute();
    });

    document.getElementById('btn-base-dec')!.addEventListener('click', () => this.cb.onAdjustBase(-1));
    document.getElementById('btn-base-inc')!.addEventListener('click', () => this.cb.onAdjustBase(1));
    document.getElementById('btn-exp-dec')!.addEventListener('click', () => this.cb.onAdjustExp(-1));
    document.getElementById('btn-exp-inc')!.addEventListener('click', () => this.cb.onAdjustExp(1));
    this.elBtnEngage.addEventListener('click', () => this.cb.onSubmit());
  }

  private ensurePrimeSlotDom(slotCount: number): void {
    if (this.lastPrimeSlotCount === slotCount) return;
    this.lastPrimeSlotCount = slotCount;
    this.elPrimeControls.innerHTML = '';

    for (let i = 0; i < slotCount; i++) {
      const slot = document.createElement('div');
      slot.className = 'prime-slot';

      const baseBtn = document.createElement('button');
      baseBtn.type = 'button';
      baseBtn.className = 'prime-base-btn';
      baseBtn.dataset.role = 'base';
      baseBtn.setAttribute('aria-label', `Cycle Prime Base ${i + 1}`);
      baseBtn.addEventListener('click', () => this.cb.onCyclePrimeBase(i));

      const caret = document.createElement('span');
      caret.className = 'caret-symbol';
      caret.style.fontSize = '16px';
      caret.textContent = '^';

      const decBtn = document.createElement('button');
      decBtn.type = 'button';
      decBtn.className = 'dial-btn';
      decBtn.textContent = '−';
      decBtn.setAttribute('aria-label', `Decrease Exponent ${i + 1}`);
      decBtn.addEventListener('click', () => this.cb.onAdjustPrimeExp(i, -1));

      const expVal = document.createElement('span');
      expVal.className = 'prime-exp-val';
      expVal.dataset.role = 'exp';
      expVal.textContent = '1';

      const incBtn = document.createElement('button');
      incBtn.type = 'button';
      incBtn.className = 'dial-btn';
      incBtn.textContent = '+';
      incBtn.setAttribute('aria-label', `Increase Exponent ${i + 1}`);
      incBtn.addEventListener('click', () => this.cb.onAdjustPrimeExp(i, 1));

      slot.append(baseBtn, caret, decBtn, expVal, incBtn);
      this.elPrimeControls.appendChild(slot);
    }
  }

  public render(state: ReactorState): void {
    // Top stats
    this.elScore.textContent = String(state.score);
    this.elStage.textContent = String(state.stage);
    this.elOverdrive.textContent = `×${state.overdrive}`;

    const heatPct = Math.round(state.heat);
    this.elHeatText.textContent = `${heatPct}%`;
    this.elHeatFill.style.width = `${Math.max(0, Math.min(100, state.heat))}%`;
    this.elHeatText.className =
      'heat-temp' + (heatPct >= 75 ? ' critical' : heatPct >= 50 ? ' warm' : '');

    this.elBtnMute.textContent = state.muted ? 'SFX OFF' : 'SFX ON';

    // Overlays
    const uiRoot = document.getElementById('ui-root');
    if (uiRoot) {
      uiRoot.classList.toggle('hidden', state.screen !== 'playing');
    }
    this.elTitleOverlay.classList.toggle('hidden', state.screen !== 'title');
    this.elGameOverOverlay.classList.toggle('hidden', state.screen !== 'gameover');
    this.elTitleBest.textContent = `BEST SCORE: ${state.bestScore}`;

    if (state.screen === 'gameover') {
      this.elGoScore.textContent = String(state.score);
      this.elGoCleared.textContent = String(state.checksCleared);
      this.elGoBest.textContent = String(state.bestScore);
    }

    // Show or dim control deck during overlays
    this.elControlDeck.style.visibility = state.screen === 'playing' ? 'visible' : 'hidden';

    // Directive bar
    if (state.challenge.mode === 'exponent') {
      this.elDirectiveCard.classList.remove('prime-mode');
      this.elModePill.textContent = 'EXPONENT CHAMBER';
      this.elDirectiveText.textContent = `TARGET: ${state.challenge.target} MW`;
      this.elDirectiveSub.textContent = state.challenge.hintText;

      this.elExpControls.classList.remove('hidden');
      this.elPrimeControls.classList.add('hidden');
      this.elBtnEngage.textContent = 'ENGAGE PULSE';

      this.elValBase.textContent = String(state.base);
      this.elValExp.textContent = String(state.exp);

      const powerVal = evalPower(state.base, state.exp);
      const multVal = state.base * state.exp;
      const expanded =
        state.exp <= 4
          ? `${formatExpanded(state.base, state.exp)} = ${powerVal}`
          : `${powerVal}`;
      this.elReadoutEq.innerHTML = `${state.base}<sup>${state.exp}</sup> = ${expanded}`;
      if (state.exp >= 2 && powerVal !== multVal) {
        this.elReadoutContrast.textContent = `vs. ${state.base} × ${state.exp} = ${multVal}`;
      } else if (state.exp === 0) {
        this.elReadoutContrast.textContent = 'Zero exponent = 1';
      } else {
        this.elReadoutContrast.textContent = `Repeated ×${state.exp}`;
      }
    } else {
      this.elDirectiveCard.classList.add('prime-mode');
      this.elModePill.textContent = 'PRIME COMPRESSION';
      this.elDirectiveText.textContent = state.challenge.factors.join(' × ');
      this.elDirectiveSub.textContent = `Compress to powers (= ${state.challenge.product})`;

      this.elExpControls.classList.add('hidden');
      this.elPrimeControls.classList.remove('hidden');
      this.elBtnEngage.textContent = 'COMPRESS STREAM';

      this.ensurePrimeSlotDom(state.primeSlots.length);
      const slotEls = this.elPrimeControls.querySelectorAll('.prime-slot');
      state.primeSlots.forEach((sl, idx) => {
        const el = slotEls[idx];
        if (!el) return;
        const baseBtn = el.querySelector('[data-role="base"]') as HTMLButtonElement | null;
        const expEl = el.querySelector('[data-role="exp"]');
        if (baseBtn) {
          baseBtn.innerHTML = `<small>PRIME</small>${sl.base}`;
        }
        if (expEl) {
          expEl.textContent = String(sl.exp);
        }
      });
    }

    // Feedback banner
    if (state.feedback.timer > 0 && state.feedback.kind !== 'none') {
      this.elFeedback.textContent = state.feedback.message;
      this.elFeedback.className = `feedback-banner visible ${state.feedback.kind}`;
    } else {
      this.elFeedback.className = 'feedback-banner';
    }
  }
}

export function nextPrimeValue(current: number): number {
  const idx = ALLOWED_PRIMES.indexOf(current as (typeof ALLOWED_PRIMES)[number]);
  return ALLOWED_PRIMES[(idx + 1) % ALLOWED_PRIMES.length];
}

export function formatPrimeSolution(slots: Array<{ base: number; exp: number }>): string {
  return slots.map((s) => `${s.base}${toSuperscript(s.exp)}`).join(' × ');
}
