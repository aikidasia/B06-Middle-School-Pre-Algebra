import { EquationState, OperationAction, ShipWaveConfig } from './types';
import { formatEquation, getOperationChoices } from './equations';

export interface UIHandlers {
  onStart: () => void;
  onPlayAgain: () => void;
  onSelectOp: (action: OperationAction) => void;
  onQuickReset: () => void;
  onToggleMode: () => void;
  onToggleMute: () => boolean;
}

export class HarborUI {
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private summaryOverlay = document.getElementById('summary-overlay') as HTMLElement;
  private btnPlayAgain = document.getElementById('btn-play-again') as HTMLButtonElement;

  private hudTop = document.getElementById('hud-top') as HTMLElement;
  private hudShip = document.getElementById('hud-ship') as HTMLElement;
  private hudProgress = document.getElementById('hud-progress') as HTMLElement;
  private hudTimerPill = document.getElementById('hud-timer-pill') as HTMLElement;
  private hudTimer = document.getElementById('hud-timer') as HTMLElement;
  private hudScore = document.getElementById('hud-score') as HTMLElement;
  private hudStreak = document.getElementById('hud-streak') as HTMLElement;
  private btnReset = document.getElementById('btn-reset') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private bannerWrap = document.getElementById('banner-wrap') as HTMLElement;
  private eqBanner = document.getElementById('equation-banner') as HTMLElement;
  private eqText = document.getElementById('equation-text') as HTMLElement;
  private eqSub = document.getElementById('equation-sub') as HTMLElement;
  private feedbackBanner = document.getElementById('feedback-banner') as HTMLElement;

  private controlConsole = document.getElementById('control-console') as HTMLElement;
  private modeToggle = document.getElementById('mode-toggle') as HTMLButtonElement;
  private modeLabel = document.getElementById('mode-label') as HTMLElement;
  private modeSub = document.getElementById('mode-sub') as HTMLElement;
  private opsRow = document.getElementById('ops-row') as HTMLElement;

  private shipBanner = document.getElementById('ship-banner') as HTMLElement;
  private shipBannerTitle = document.getElementById('ship-banner-title') as HTMLElement;
  private shipBannerSub = document.getElementById('ship-banner-sub') as HTMLElement;

  private sumBadge = document.getElementById('summary-badge') as HTMLElement;
  private sumTitle = document.getElementById('summary-title') as HTMLElement;
  private sumDesc = document.getElementById('summary-desc') as HTMLElement;
  private sumScore = document.getElementById('sum-score') as HTMLElement;
  private sumSolved = document.getElementById('sum-solved') as HTMLElement;
  private sumStreak = document.getElementById('sum-streak') as HTMLElement;

  private currentOps: OperationAction[] = [];
  private handlers: UIHandlers;
  private shipBannerTimer: number | null = null;
  private feedbackTimer: number | null = null;
  private opsDisabled = false;
  private ready = false;

  constructor(handlers: UIHandlers) {
    this.handlers = handlers;

    this.btnStart.addEventListener('click', () => {
      if (!this.ready) return;
      this.handlers.onStart();
    });

    this.btnPlayAgain.addEventListener('click', () => {
      this.handlers.onPlayAgain();
    });

    this.btnReset.addEventListener('click', () => {
      this.handlers.onQuickReset();
    });

    this.modeToggle.addEventListener('click', () => {
      this.handlers.onToggleMode();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.handlers.onToggleMute();
      this.setMutedIcon(muted);
    });

    window.addEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (!this.titleOverlay.classList.contains('hidden')) {
      if (this.ready && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.handlers.onStart();
      }
      return;
    }

    if (!this.summaryOverlay.classList.contains('hidden')) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.handlers.onPlayAgain();
      }
      return;
    }

    if (e.key === 'r' || e.key === 'R') {
      this.handlers.onQuickReset();
      return;
    }

    if (e.key === 'm' || e.key === 'M') {
      const muted = this.handlers.onToggleMute();
      this.setMutedIcon(muted);
      return;
    }

    if (this.opsDisabled) return;

    const idx = parseInt(e.key, 10) - 1;
    if (idx >= 0 && idx < this.currentOps.length) {
      this.handlers.onSelectOp(this.currentOps[idx]);
    }
  };

  public setReady(): void {
    this.ready = true;
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'LAUNCH CRANE';
  }

  public setMutedIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.hudTop.classList.add('hidden');
    this.bannerWrap.classList.add('hidden');
    this.controlConsole.classList.add('hidden');
    this.shipBanner.classList.add('hidden');
  }

  public showPlaying(): void {
    this.titleOverlay.classList.add('hidden');
    this.summaryOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.bannerWrap.classList.remove('hidden');
    this.controlConsole.classList.remove('hidden');
  }

  public showSummary(opts: {
    won: boolean;
    score: number;
    solved: number;
    total: number;
    bestStreak: number;
  }): void {
    this.hudTop.classList.add('hidden');
    this.bannerWrap.classList.add('hidden');
    this.controlConsole.classList.add('hidden');
    this.shipBanner.classList.add('hidden');

    this.sumBadge.textContent = opts.won ? 'PORT SHIFT COMPLETE' : 'SHIFT TIMEOUT';
    this.sumTitle.innerHTML = opts.won
      ? 'Harbor <span>Manifest Cleared!</span>'
      : 'Speed Barge <span>Departed!</span>';
    this.sumDesc.textContent = opts.won
      ? 'Every cargo ship was unpacked and counterbalanced with precision.'
      : `You unpacked ${opts.solved} of ${opts.total} cargo containers before the barge timer expired.`;

    this.sumScore.textContent = String(opts.score);
    this.sumSolved.textContent = `${opts.solved}/${opts.total}`;
    this.sumStreak.textContent = String(opts.bestStreak);

    this.summaryOverlay.classList.remove('hidden');
  }

  public updateHud(opts: {
    shipIndex: number;
    shipTotal: number;
    wave: ShipWaveConfig;
    eqIndex: number;
    score: number;
    streak: number;
    timerSec: number | null;
  }): void {
    this.hudShip.textContent = `SHIP ${opts.shipIndex + 1}/${opts.shipTotal} · ${opts.wave.name}`;
    this.hudProgress.textContent = `${opts.eqIndex + 1}/${opts.wave.equationsCount}`;
    this.hudScore.textContent = String(opts.score);
    this.hudStreak.textContent = `${opts.streak}×`;

    if (opts.timerSec !== null) {
      this.hudTimerPill.classList.remove('hidden');
      const secs = Math.max(0, Math.ceil(opts.timerSec));
      this.hudTimer.textContent = `${secs}s`;
      this.hudTimer.classList.toggle('danger', secs <= 12);
      this.hudTimer.classList.toggle('amber', secs > 12);
    } else {
      this.hudTimerPill.classList.add('hidden');
    }
  }

  public updateMode(bothSides: boolean): void {
    this.modeToggle.classList.toggle('one-side', !bothSides);
    this.modeLabel.textContent = bothSides ? 'BOTH SIDES' : 'LEFT ONLY';
    this.modeSub.textContent = bothSides ? 'BALANCED' : 'UNBALANCED!';
  }

  public updateEquation(eq: EquationState, opsDisabled: boolean): void {
    this.opsDisabled = opsDisabled;
    this.eqText.textContent = formatEquation(eq);

    this.eqBanner.classList.toggle('tilted', eq.tilted);
    this.eqBanner.classList.toggle('solved', eq.step === 2);
    this.btnReset.classList.toggle('pulse', eq.tilted);

    if (eq.step === 2) {
      this.eqSub.textContent = 'SOLVED! LOCKING CARGO INTO DOCKYARD';
    } else if (eq.encryptedSign && !eq.signRevealed) {
      this.eqSub.textContent = `STEP ${eq.step + 1} OF 2 · ENCRYPTED SIGN — CHECK CRATE COLOR (ORANGE + / TEAL −)`;
    } else if (eq.step === 0) {
      this.eqSub.textContent = 'STEP 1 OF 2 · PEEL OUTER LAYER FROM BOTH SIDES';
    } else {
      this.eqSub.textContent = 'STEP 2 OF 2 · ISOLATE MYSTERY CRATE (x)';
    }

    this.currentOps = getOperationChoices(eq);
    this.opsRow.innerHTML = '';

    this.currentOps.forEach((op, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `op-btn ${op.category === 'ballast' ? 'ballast-op' : 'factor-op'}`;
      btn.disabled = opsDisabled;
      btn.innerHTML = `<span>${op.label}</span><span class="op-key">[${idx + 1}]</span>`;
      btn.addEventListener('click', () => {
        if (!this.opsDisabled) {
          this.handlers.onSelectOp(op);
        }
      });
      this.opsRow.appendChild(btn);
    });
  }

  public showFeedback(text: string, tone: 'ok' | 'warn' | 'neutral' = 'neutral'): void {
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.classList.remove('ok', 'warn');
    if (tone === 'ok') this.feedbackBanner.classList.add('ok');
    if (tone === 'warn') this.feedbackBanner.classList.add('warn');
    this.feedbackBanner.classList.add('visible');

    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
    }
    this.feedbackTimer = window.setTimeout(() => {
      this.feedbackBanner.classList.remove('visible');
    }, 3600);
  }

  public showShipArrival(wave: ShipWaveConfig): void {
    this.shipBannerTitle.textContent = `${wave.name.toUpperCase()} ARRIVING`;
    this.shipBannerSub.textContent = wave.subtitle;
    this.shipBanner.classList.remove('hidden');

    if (this.shipBannerTimer !== null) {
      window.clearTimeout(this.shipBannerTimer);
    }
    this.shipBannerTimer = window.setTimeout(() => {
      this.shipBanner.classList.add('hidden');
    }, 1500);
  }

  public hideShipArrival(): void {
    this.shipBanner.classList.add('hidden');
    if (this.shipBannerTimer !== null) {
      window.clearTimeout(this.shipBannerTimer);
      this.shipBannerTimer = null;
    }
  }

  public destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
  }
}
