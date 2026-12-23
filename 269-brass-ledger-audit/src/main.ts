import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { DeskScene } from './scenes/DeskScene';
import { bankAudio } from './audio';
import { gameEvents } from './events';
import {
  buildShiftQueue,
  formatMoney,
  formatUnitVal,
  getNextRankTitle,
  getRankForDay,
  LECTURE_LINES,
  PRINCIPAL_STEPS,
  PROMOTION_LINES,
  RATE_STEPS,
  roundMoney,
  TIME_YEAR_STEPS,
} from './puzzles';
import type {
  AuditTicket,
  GameScreen,
  GameStateSnapshot,
  InterestTargetType,
  SaveData,
  ShiftMode,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highestDay: 1,
  bestRank: 'Junior Auditor',
  lifetimeBalanced: 0,
  lifetimeTickets: 0,
  highScore: 0,
};

function qs<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing required element #${id}`);
  return el as T;
}

class BrassLedgerGame {
  private phaserGame!: Phaser.Game;
  private saveData: SaveData = structuredClone(DEFAULT_SAVE);
  private screen: GameScreen = 'title';
  private mode: ShiftMode = 'mixed';
  private paused = false;

  private day = 1;
  private rank = 'Junior Auditor';
  private quotaDone = 0;
  private quotaTarget = 4;
  private shiftDuration = 135;
  private timeRemaining = 135;
  private score = 0; // Balanced dollar/vault total for this shift
  private attempts = 0;
  private correctCount = 0;
  private lastTickSecond = -1;

  private ticketQueue: AuditTicket[] = [];
  private currentTicket: AuditTicket | null = null;
  private stampLocked = false;

  // Dial states
  private pIndex = 1;
  private rIndex = 2;
  private tIndex = 3;
  private targetToggle: InterestTargetType = 'interest';
  private errValue = 10;

  // DOM refs
  private hudBar = qs<HTMLElement>('hud-bar');
  private deskWorkspace = qs<HTMLElement>('desk-workspace');
  private titleOverlay = qs<HTMLElement>('title-overlay');
  private resultOverlay = qs<HTMLElement>('result-overlay');

  private hudDay = qs<HTMLElement>('hud-day');
  private hudRank = qs<HTMLElement>('hud-rank');
  private hudQuotaText = qs<HTMLElement>('hud-quota-text');
  private hudQuotaFill = qs<HTMLElement>('hud-quota-fill');
  private hudScore = qs<HTMLElement>('hud-score');
  private hudClockPlate = qs<HTMLElement>('hud-clock-plate');
  private hudClock = qs<HTMLElement>('hud-clock');
  private hudTimerSec = qs<HTMLElement>('hud-timer-sec');
  private btnMute = qs<HTMLButtonElement>('btn-mute');

  private ledgerCard = document.querySelector('.ledger-card') as HTMLElement;
  private ticketBadge = qs<HTMLElement>('ticket-badge');
  private ticketNumber = qs<HTMLElement>('ticket-number');
  private ticketTitle = qs<HTMLElement>('ticket-title');
  private ticketPrompt = qs<HTMLElement>('ticket-prompt');
  private ticketTerms = qs<HTMLElement>('ticket-terms');
  private ticketAskValue = qs<HTMLElement>('ticket-ask-value');
  private feedbackBanner = qs<HTMLElement>('feedback-banner');
  private feedbackTitle = qs<HTMLElement>('feedback-title');
  private feedbackDetail = qs<HTMLElement>('feedback-detail');
  private stampSeal = qs<HTMLElement>('stamp-seal');
  private stampSealAmount = qs<HTMLElement>('stamp-seal-amount');

  private panelInterest = qs<HTMLElement>('panel-interest');
  private panelError = qs<HTMLElement>('panel-error');

  private sliderP = qs<HTMLInputElement>('slider-p');
  private sliderR = qs<HTMLInputElement>('slider-r');
  private sliderT = qs<HTMLInputElement>('slider-t');
  private valP = qs<HTMLElement>('val-p');
  private valR = qs<HTMLElement>('val-r');
  private valT = qs<HTMLElement>('val-t');
  private timelineRateNote = qs<HTMLElement>('timeline-rate-note');
  private timelineTicks = qs<HTMLElement>('timeline-ticks');
  private timelineFill = qs<HTMLElement>('timeline-fill');
  private toggleInterest = qs<HTMLButtonElement>('toggle-interest');
  private toggleTotal = qs<HTMLButtonElement>('toggle-total');
  private outputReadoutLabel = qs<HTMLElement>('output-readout-label');
  private outputReadoutVal = qs<HTMLElement>('output-readout-val');

  private btnFormulaHint = qs<HTMLButtonElement>('btn-formula-hint');
  private errorFormulaBox = qs<HTMLElement>('error-formula-box');
  private barEstimate = qs<HTMLElement>('bar-estimate');
  private barActual = qs<HTMLElement>('bar-actual');
  private compareEstVal = qs<HTMLElement>('compare-est-val');
  private compareActVal = qs<HTMLElement>('compare-act-val');
  private compareDiffVal = qs<HTMLElement>('compare-diff-val');
  private sliderErr = qs<HTMLInputElement>('slider-err');
  private valErr = qs<HTMLElement>('val-err');

  private btnStamp = qs<HTMLButtonElement>('btn-stamp');
  private btnStart = qs<HTMLButtonElement>('btn-start');
  private titleStats = qs<HTMLElement>('title-stats');
  private statBestRank = qs<HTMLElement>('stat-best-rank');
  private statLifetime = qs<HTMLElement>('stat-lifetime');
  private controlsHint = qs<HTMLElement>('controls-hint');

  private resultPortraitProud = qs<HTMLImageElement>('result-portrait-proud');
  private resultPortraitStern = qs<HTMLImageElement>('result-portrait-stern');
  private resultKicker = qs<HTMLElement>('result-kicker');
  private resultHeading = qs<HTMLElement>('result-heading');
  private resultDialogue = qs<HTMLElement>('result-dialogue');
  private resultTickets = qs<HTMLElement>('result-tickets');
  private resultTotal = qs<HTMLElement>('result-total');
  private resultAccuracy = qs<HTMLElement>('result-accuracy');
  private btnResultPrimary = qs<HTMLButtonElement>('btn-result-primary');
  private btnResultTitle = qs<HTMLButtonElement>('btn-result-title');

  private lastRafTime = 0;

  async boot(): Promise<void> {
    await document.fonts.ready.catch(() => {});

    // Boot Phaser 4 full-viewport desk scene
    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-root',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#2f1b10',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [DeskScene],
    });

    // Handle WebGL context loss gracefully
    const canvas = this.phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }

    // Coarse-pointer copy for touch screens
    if (window.matchMedia('(pointer: coarse)').matches) {
      this.controlsHint.textContent = 'Tap or drag the brass dials, then tap Stamp Ledger';
    }

    this.bindUI();
    this.registerWindowHandle();
    await Promise.all([this.hydrateSave(), bankAudio.init()]);
    this.updateMuteButton();

    registerAutoSave(() => ({
      brass_ledger_save: this.saveData,
      high_score: this.saveData.highScore,
    }));

    // Main rAF loop for shift clock
    this.lastRafTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1000));
      this.lastRafTime = now;
      if (!this.paused && this.screen === 'playing') {
        this.stepSimulation(dt);
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private async hydrateSave(): Promise<void> {
    try {
      const raw = await loadState<Partial<SaveData>>('brass_ledger_save', DEFAULT_SAVE);
      if (raw && typeof raw === 'object') {
        this.saveData = {
          ...structuredClone(DEFAULT_SAVE),
          ...raw,
          highestDay: Number.isFinite(raw.highestDay) ? Math.max(1, raw.highestDay!) : 1,
          lifetimeBalanced: Number.isFinite(raw.lifetimeBalanced) ? Math.max(0, raw.lifetimeBalanced!) : 0,
          lifetimeTickets: Number.isFinite(raw.lifetimeTickets) ? Math.max(0, raw.lifetimeTickets!) : 0,
          highScore: Number.isFinite(raw.highScore) ? Math.max(0, raw.highScore!) : 0,
          bestRank: typeof raw.bestRank === 'string' && raw.bestRank ? raw.bestRank : 'Junior Auditor',
        };
      }
    } catch {
      this.saveData = structuredClone(DEFAULT_SAVE);
    }
    this.refreshTitleStats();
  }

  private refreshTitleStats(): void {
    if (this.saveData.lifetimeTickets > 0) {
      this.titleStats.classList.remove('hidden');
      this.statBestRank.textContent = this.saveData.bestRank;
      this.statLifetime.textContent = formatMoney(this.saveData.lifetimeBalanced);
    } else {
      this.titleStats.classList.add('hidden');
    }
  }

  private bindUI(): void {
    // Mode selector pills on title screen
    document.querySelectorAll<HTMLButtonElement>('.mode-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        bankAudio.unlockAndStartBgm();
        bankAudio.play('dial_click');
        const m = btn.dataset.mode as ShiftMode | undefined;
        if (!m) return;
        this.mode = m;
        document.querySelectorAll('.mode-pill').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    this.btnStart.addEventListener('click', () => {
      bankAudio.unlockAndStartBgm();
      bankAudio.play('paper_slide');
      this.startShift(this.day);
    });

    this.btnMute.addEventListener('click', () => {
      bankAudio.toggleMute();
      this.updateMuteButton();
    });

    // Brass dial sliders
    this.sliderP.addEventListener('input', () => {
      this.pIndex = Number(this.sliderP.value);
      bankAudio.play('dial_click', { jitter: 0.08 });
      this.updateInterestConsole();
    });
    this.sliderR.addEventListener('input', () => {
      this.rIndex = Number(this.sliderR.value);
      bankAudio.play('dial_click', { jitter: 0.08 });
      this.updateInterestConsole();
    });
    this.sliderT.addEventListener('input', () => {
      this.tIndex = Number(this.sliderT.value);
      bankAudio.play('dial_click', { jitter: 0.08 });
      this.updateInterestConsole();
    });
    this.sliderErr.addEventListener('input', () => {
      this.errValue = Number(this.sliderErr.value);
      bankAudio.play('dial_click', { jitter: 0.08 });
      this.updateErrorConsole();
    });

    // Brass stepper buttons
    document.querySelectorAll<HTMLButtonElement>('.step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dial = btn.dataset.dial;
        const dir = Number(btn.dataset.dir || '0');
        bankAudio.play('dial_click', { jitter: 0.06 });
        if (dial === 'p') {
          this.pIndex = Phaser.Math.Clamp(this.pIndex + dir, 0, PRINCIPAL_STEPS.length - 1);
          this.sliderP.value = String(this.pIndex);
          this.updateInterestConsole();
        } else if (dial === 'r') {
          this.rIndex = Phaser.Math.Clamp(this.rIndex + dir, 0, RATE_STEPS.length - 1);
          this.sliderR.value = String(this.rIndex);
          this.updateInterestConsole();
        } else if (dial === 't') {
          this.tIndex = Phaser.Math.Clamp(this.tIndex + dir, 0, TIME_YEAR_STEPS.length - 1);
          this.sliderT.value = String(this.tIndex);
          this.updateInterestConsole();
        } else if (dial === 'err') {
          this.errValue = Math.round(Phaser.Math.Clamp(this.errValue + dir, 0, 50) * 2) / 2;
          this.sliderErr.value = String(this.errValue);
          this.updateErrorConsole();
        }
      });
    });

    // Interest vs Total Balance toggle
    this.toggleInterest.addEventListener('click', () => {
      this.targetToggle = 'interest';
      bankAudio.play('dial_click');
      this.updateInterestConsole();
    });
    this.toggleTotal.addEventListener('click', () => {
      this.targetToggle = 'total';
      bankAudio.play('dial_click');
      this.updateInterestConsole();
    });

    // Percent Error formula hint toggle
    this.btnFormulaHint.addEventListener('click', () => {
      bankAudio.play('dial_click');
      const hidden = this.errorFormulaBox.classList.toggle('hidden');
      this.btnFormulaHint.textContent = hidden ? 'Show Formula' : 'Hide Formula';
    });

    // Stamp action
    this.btnStamp.addEventListener('click', () => {
      this.handleStampSubmit();
    });

    // Result modal buttons
    this.btnResultPrimary.addEventListener('click', () => {
      bankAudio.play('paper_slide');
      if (this.screen === 'promotion') {
        this.startShift(this.day + 1);
      } else {
        // Missed quota -> retry same day with no penalty
        this.startShift(this.day);
      }
    });

    this.btnResultTitle.addEventListener('click', () => {
      bankAudio.play('dial_click');
      this.showTitle();
    });

    // Keyboard shortcuts (Enter to stamp/start, M to mute)
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (this.screen === 'title') {
          bankAudio.unlockAndStartBgm();
          this.startShift(this.day);
        } else if (this.screen === 'playing' && !this.stampLocked) {
          this.handleStampSubmit();
        } else if (this.screen === 'promotion' || this.screen === 'lecture') {
          this.btnResultPrimary.click();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        bankAudio.toggleMute();
        this.updateMuteButton();
      }
    });
  }

  private updateMuteButton(): void {
    const muted = bankAudio.isMuted();
    this.btnMute.classList.toggle('muted', muted);
    this.btnMute.setAttribute('aria-pressed', String(muted));
  }

  private showTitle(): void {
    this.screen = 'title';
    this.hudBar.classList.add('hidden');
    this.deskWorkspace.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.titleOverlay.classList.remove('hidden');
    this.refreshTitleStats();
  }

  public startShift(day = 1): void {
    const info = getRankForDay(day);
    this.day = day;
    this.rank = info.title;
    this.quotaTarget = info.quota;
    this.quotaDone = 0;
    this.shiftDuration = info.shiftSeconds;
    this.timeRemaining = info.shiftSeconds;
    this.score = 0;
    this.attempts = 0;
    this.correctCount = 0;
    this.lastTickSecond = -1;
    this.stampLocked = false;
    this.screen = 'playing';

    this.ticketQueue = buildShiftQueue(this.day, this.mode, this.quotaTarget);

    this.titleOverlay.classList.add('hidden');
    this.resultOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.deskWorkspace.classList.remove('hidden');

    gameEvents.emit('desk:new-shift', { quotaDone: 0 });
    this.updateHud();
    this.loadNextTicket();
  }

  private loadNextTicket(): void {
    if (this.ticketQueue.length === 0) {
      this.ticketQueue = buildShiftQueue(this.day, this.mode, 3);
    }
    this.currentTicket = this.ticketQueue.shift() || null;
    this.stampLocked = false;
    this.btnStamp.disabled = false;
    this.feedbackBanner.classList.add('hidden');
    this.stampSeal.classList.add('hidden');

    // Slide-in animation
    this.ledgerCard.classList.remove('slide-in', 'shake');
    void this.ledgerCard.offsetWidth;
    this.ledgerCard.classList.add('slide-in');

    if (!this.currentTicket) return;

    this.ticketNumber.textContent = this.currentTicket.id;
    this.ticketTitle.textContent = this.currentTicket.title;
    this.ticketPrompt.textContent = this.currentTicket.prompt;
    this.ticketBadge.textContent = this.currentTicket.badge;

    if (this.currentTicket.kind === 'interest') {
      this.ticketBadge.classList.remove('audit');
      const t = this.currentTicket;
      this.ticketTerms.innerHTML = `
        <div class="term-row">
          <span class="term-key">Principal (P)</span>
          <span class="term-val">${formatMoney(t.principal)}</span>
        </div>
        <div class="term-row">
          <span class="term-key">Annual Simple Rate (r)</span>
          <span class="term-val">${t.ratePct}%</span>
        </div>
        <div class="term-row">
          <span class="term-key">Term Length</span>
          <span class="term-val ${t.isMonths ? 'highlight-months' : ''}">${t.timeDisplay}</span>
        </div>
      `;
      this.ticketAskValue.textContent =
        t.targetType === 'total' ? 'Total Balance (P + I)' : 'Interest Earned (I)';

      // Reset dials to neutral non-answer starting positions so player actively dials them
      this.pIndex = 1; // $200
      this.rIndex = 2; // 4%
      this.tIndex = 3; // 1 yr
      this.targetToggle = 'interest';
      this.sliderP.value = String(this.pIndex);
      this.sliderR.value = String(this.rIndex);
      this.sliderT.value = String(this.tIndex);

      this.panelError.classList.add('hidden');
      this.panelInterest.classList.remove('hidden');
      this.updateInterestConsole();
    } else {
      this.ticketBadge.classList.add('audit');
      const e = this.currentTicket;
      this.ticketTerms.innerHTML = `
        <div class="term-row">
          <span class="term-key">Estimated Vault Figure</span>
          <span class="term-val">${formatUnitVal(e.estimate, e.itemUnit)}</span>
        </div>
        <div class="term-row">
          <span class="term-key">Actual Verified Figure</span>
          <span class="term-val">${formatUnitVal(e.actual, e.itemUnit)}</span>
        </div>
      `;
      this.ticketAskValue.textContent = 'Percent Error (%)';

      this.errValue = 10;
      this.sliderErr.value = '10';
      this.errorFormulaBox.classList.add('hidden');
      this.btnFormulaHint.textContent = 'Show Formula';

      this.panelInterest.classList.add('hidden');
      this.panelError.classList.remove('hidden');
      this.updateErrorConsole();
    }
  }

  private updateInterestConsole(): void {
    const p = PRINCIPAL_STEPS[this.pIndex];
    const rPct = RATE_STEPS[this.rIndex];
    const tYr = TIME_YEAR_STEPS[this.tIndex];
    const rDec = rPct / 100;
    const annualInterest = roundMoney(p * rDec);
    const interest = roundMoney(p * rDec * tYr);
    const total = roundMoney(p + interest);

    this.valP.textContent = formatMoney(p);
    this.valR.textContent = `${rPct}% (${rDec.toFixed(2)})`;
    const monthsEquiv = Math.round(tYr * 12);
    this.valT.textContent =
      tYr < 1 ? `${tYr} yr (${monthsEquiv} mo)` : `${tYr} ${tYr === 1 ? 'yr' : 'yrs'}`;

    // Linear timeline visualization
    this.timelineRateNote.textContent = `${formatMoney(annualInterest)} / yr`;
    const pctFill = Phaser.Math.Clamp((tYr / 5) * 100, 5, 100);
    this.timelineFill.style.width = `${pctFill}%`;

    const midT = Math.round((tYr / 2) * 100) / 100;
    const midInt = roundMoney(interest / 2);
    this.timelineTicks.innerHTML = `
      <span>0 yr ($0)</span>
      <span>${midT} yr (${formatMoney(midInt)})</span>
      <span>${tYr} yr (${formatMoney(interest)})</span>
    `;

    this.toggleInterest.classList.toggle('active', this.targetToggle === 'interest');
    this.toggleTotal.classList.toggle('active', this.targetToggle === 'total');

    if (this.targetToggle === 'total') {
      this.outputReadoutLabel.textContent = 'TOTAL BALANCE (P + I)';
      this.outputReadoutVal.textContent = formatMoney(total);
    } else {
      this.outputReadoutLabel.textContent = 'COMPUTED INTEREST (I)';
      this.outputReadoutVal.textContent = formatMoney(interest);
    }
  }

  private updateErrorConsole(): void {
    if (!this.currentTicket || this.currentTicket.kind !== 'error') return;
    const e = this.currentTicket;
    const maxVal = Math.max(e.estimate, e.actual, 1);
    this.barEstimate.style.width = `${Math.round((e.estimate / maxVal) * 100)}%`;
    this.barActual.style.width = `${Math.round((e.actual / maxVal) * 100)}%`;
    this.compareEstVal.textContent = formatUnitVal(e.estimate, e.itemUnit);
    this.compareActVal.textContent = formatUnitVal(e.actual, e.itemUnit);
    this.compareDiffVal.textContent = formatUnitVal(Math.abs(e.actual - e.estimate), e.itemUnit);

    const pctStr = Number.isInteger(this.errValue) ? `${this.errValue}%` : `${this.errValue.toFixed(1)}%`;
    this.valErr.textContent = pctStr;
  }

  private handleStampSubmit(): void {
    if (this.screen !== 'playing' || !this.currentTicket || this.stampLocked) return;
    this.attempts++;

    if (this.currentTicket.kind === 'interest') {
      const t = this.currentTicket;
      const p = PRINCIPAL_STEPS[this.pIndex];
      const rPct = RATE_STEPS[this.rIndex];
      const tYr = TIME_YEAR_STEPS[this.tIndex];
      const interest = roundMoney(p * (rPct / 100) * tYr);
      const computed = this.targetToggle === 'total' ? roundMoney(p + interest) : interest;

      const exactMatch =
        p === t.principal &&
        rPct === t.ratePct &&
        Math.abs(tYr - t.timeYears) < 0.001 &&
        this.targetToggle === t.targetType;

      if (exactMatch) {
        this.onTicketSuccess(formatMoney(computed), Math.max(25, Math.round(t.expectedInterest + 20)));
      } else {
        // Smart Grade 7 educational diagnostics!
        let title = 'Ledger Misbalanced';
        let detail = 'Check each dial against the certificate terms.';

        if (t.isMonths && t.rawMonths && Math.abs(tYr - t.rawMonths) < 0.01) {
          title = 'Time Conversion Error!';
          detail = `Convert months to years: ${t.rawMonths} months ÷ 12 = ${t.timeYears} years (not ${t.rawMonths} years).`;
        } else if (Math.abs(tYr - t.timeYears) >= 0.001) {
          title = 'Check Time (t in years)';
          detail = t.isMonths && t.rawMonths
            ? `${t.timeDisplay} equals ${t.rawMonths} ÷ 12 = ${t.timeYears} years.`
            : `Dial Time (t) to ${t.timeYears} ${t.timeYears === 1 ? 'year' : 'years'}.`;
        } else if (p !== t.principal) {
          title = 'Check Principal (P)';
          detail = `The certificate Principal is ${formatMoney(t.principal)}, not ${formatMoney(p)}.`;
        } else if (rPct !== t.ratePct) {
          title = 'Check Annual Rate (r)';
          detail = `The certificate Rate is ${t.ratePct}%, not ${rPct}%.`;
        } else if (this.targetToggle !== t.targetType) {
          title = 'Check Required Stamp Value';
          detail =
            t.targetType === 'total'
              ? 'This ticket asks for Total Balance (P + I). Switch the toggle to Total (P + I)!'
              : 'This ticket asks for Interest Earned (I) only. Switch the toggle to Interest (I)!';
        }
        this.onTicketError(title, detail);
      }
    } else {
      const e = this.currentTicket;
      if (Math.abs(this.errValue - e.expectedErrorPct) < 0.05) {
        const label = Number.isInteger(e.expectedErrorPct)
          ? `${e.expectedErrorPct}% ERR`
          : `${e.expectedErrorPct.toFixed(1)}% ERR`;
        this.onTicketSuccess(label, 60);
      } else {
        const diff = Math.abs(e.actual - e.estimate);
        const wrongDivByEst = Math.round(((diff / e.estimate) * 100) * 2) / 2;
        let title = 'Audit Discrepancy';
        let detail = `Use |Actual − Estimate| ÷ Actual × 100% = ${diff} ÷ ${e.actual} × 100%.`;
        if (Math.abs(this.errValue - wrongDivByEst) < 0.6 && Math.abs(wrongDivByEst - e.expectedErrorPct) > 0.2) {
          title = 'Divide by Actual, Not Estimate!';
          detail = `Percent error divides by the Actual figure (${e.actual}), not the Estimate (${e.estimate}).`;
        }
        this.errorFormulaBox.classList.remove('hidden');
        this.btnFormulaHint.textContent = 'Hide Formula';
        this.onTicketError(title, detail);
      }
    }
  }

  private onTicketSuccess(sealText: string, valueEarned: number): void {
    this.stampLocked = true;
    this.btnStamp.disabled = true;
    this.correctCount++;
    this.quotaDone++;
    this.score += valueEarned;

    this.feedbackBanner.classList.add('hidden');
    this.stampSealAmount.textContent = sealText;
    this.stampSeal.classList.remove('hidden');

    bankAudio.play('stamp_success');
    setTimeout(() => bankAudio.play('coin_clink', { volume: 0.55 }), 160);
    navigator.vibrate?.(18);

    gameEvents.emit('desk:stamp-success', {
      amountText: sealText,
      totalBalancedCount: this.quotaDone,
    });

    // Update persistent stats
    this.saveData.lifetimeBalanced += valueEarned;
    this.saveData.lifetimeTickets += 1;
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    void saveState('brass_ledger_save', this.saveData);

    this.updateHud();

    if (this.quotaDone >= this.quotaTarget) {
      setTimeout(() => this.triggerPromotion(), 780);
    } else {
      setTimeout(() => {
        if (this.screen === 'playing') {
          bankAudio.play('paper_slide');
          this.loadNextTicket();
        }
      }, 780);
    }
  }

  private onTicketError(title: string, detail: string): void {
    bankAudio.play('ledger_error');
    navigator.vibrate?.([20, 40, 20]);
    gameEvents.emit('desk:stamp-error');

    this.feedbackTitle.textContent = title;
    this.feedbackDetail.textContent = detail;
    this.feedbackBanner.classList.remove('hidden');

    this.ledgerCard.classList.remove('shake');
    void this.ledgerCard.offsetWidth;
    this.ledgerCard.classList.add('shake');
  }

  private triggerPromotion(): void {
    this.screen = 'promotion';
    const nextRank = getNextRankTitle(this.day);
    if (this.day + 1 > this.saveData.highestDay) {
      this.saveData.highestDay = this.day + 1;
      this.saveData.bestRank = nextRank;
    }
    void saveState('brass_ledger_save', this.saveData);

    bankAudio.play('promotion_fanfare');
    gameEvents.emit('desk:promotion');

    const acc = this.attempts > 0 ? Math.round((this.correctCount / this.attempts) * 100) : 100;
    this.resultPortraitProud.classList.remove('hidden');
    this.resultPortraitStern.classList.add('hidden');
    this.resultKicker.textContent = 'DAILY QUOTA BALANCED';
    this.resultKicker.classList.remove('lecture');
    this.resultHeading.textContent =
      nextRank === this.rank ? `Day ${this.day} Honors!` : `Promoted to ${nextRank}!`;
    this.resultDialogue.textContent = PROMOTION_LINES[(this.day - 1) % PROMOTION_LINES.length];
    this.resultTickets.textContent = `${this.quotaDone} / ${this.quotaTarget}`;
    this.resultTotal.textContent = formatMoney(this.score);
    this.resultAccuracy.textContent = `${acc}%`;
    this.btnResultPrimary.textContent = `Start Day ${this.day + 1}`;
    this.resultOverlay.classList.remove('hidden');
  }

  private triggerHeadBankerLecture(): void {
    this.screen = 'lecture';
    bankAudio.play('ledger_error');

    const acc = this.attempts > 0 ? Math.round((this.correctCount / this.attempts) * 100) : 0;
    this.resultPortraitProud.classList.add('hidden');
    this.resultPortraitStern.classList.remove('hidden');
    this.resultKicker.textContent = '5:00 PM — CLOSING BELL';
    this.resultKicker.classList.add('lecture');
    this.resultHeading.textContent = 'A Word from the Head Banker';
    this.resultDialogue.textContent = LECTURE_LINES[(this.day - 1) % LECTURE_LINES.length];
    this.resultTickets.textContent = `${this.quotaDone} / ${this.quotaTarget}`;
    this.resultTotal.textContent = formatMoney(this.score);
    this.resultAccuracy.textContent = `${acc}%`;
    this.btnResultPrimary.textContent = `Retry Day ${this.day}`;
    this.resultOverlay.classList.remove('hidden');
  }

  private stepSimulation(dt: number): void {
    if (this.screen !== 'playing') return;
    this.timeRemaining = Math.max(0, this.timeRemaining - dt);
    this.updateClockDisplay();

    // Gentle brass clock tick in the final 15 seconds
    const wholeSec = Math.ceil(this.timeRemaining);
    if (wholeSec <= 15 && wholeSec > 0 && wholeSec !== this.lastTickSecond) {
      this.lastTickSecond = wholeSec;
      bankAudio.play('clock_tick', { volume: 0.45 });
    }

    if (this.timeRemaining <= 0) {
      this.triggerHeadBankerLecture();
    }
  }

  private updateHud(): void {
    this.hudDay.textContent = String(this.day);
    this.hudRank.textContent = this.rank;
    this.hudQuotaText.textContent = `${this.quotaDone} / ${this.quotaTarget}`;
    const pct = Math.min(100, Math.round((this.quotaDone / Math.max(1, this.quotaTarget)) * 100));
    this.hudQuotaFill.style.width = `${pct}%`;
    this.hudScore.textContent = formatMoney(this.score);
    this.updateClockDisplay();
  }

  private updateClockDisplay(): void {
    const elapsedRatio = 1 - this.timeRemaining / Math.max(1, this.shiftDuration);
    // Map 0..1 to 9:00 AM .. 5:00 PM (8 hours = 480 minutes)
    const totalMinutes = Math.round(9 * 60 + elapsedRatio * 8 * 60);
    const hr24 = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const ampm = hr24 >= 12 ? 'PM' : 'AM';
    const hr12 = hr24 > 12 ? hr24 - 12 : hr24;
    this.hudClock.textContent = `${hr12}:${String(mins).padStart(2, '0')} ${ampm}`;

    const remSec = Math.ceil(this.timeRemaining);
    const m = Math.floor(remSec / 60);
    const s = remSec % 60;
    this.hudTimerSec.textContent = `${m}:${String(s).padStart(2, '0')}`;
    this.hudClockPlate.classList.toggle('urgent', remSec <= 15);
  }

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      mode: this.mode,
      day: this.day,
      rank: this.rank,
      score: this.score,
      lives: Math.max(1, this.quotaTarget - this.quotaDone),
      quotaDone: this.quotaDone,
      quotaTarget: this.quotaTarget,
      timeRemaining: Math.round(this.timeRemaining * 10) / 10,
      shiftDuration: this.shiftDuration,
      attempts: this.attempts,
      correctCount: this.correctCount,
      player: { x: 0, y: 0, rank: this.rank },
      currentTicket: this.currentTicket,
    };
  }

  public solveCurrentForTest(): void {
    if (this.screen !== 'playing' || !this.currentTicket) return;
    if (this.currentTicket.kind === 'interest') {
      const t = this.currentTicket;
      const pi = PRINCIPAL_STEPS.indexOf(t.principal);
      const ri = RATE_STEPS.indexOf(t.ratePct);
      const ti = TIME_YEAR_STEPS.findIndex((v) => Math.abs(v - t.timeYears) < 0.001);
      if (pi >= 0) this.pIndex = pi;
      if (ri >= 0) this.rIndex = ri;
      if (ti >= 0) this.tIndex = ti;
      this.targetToggle = t.targetType;
      this.sliderP.value = String(this.pIndex);
      this.sliderR.value = String(this.rIndex);
      this.sliderT.value = String(this.tIndex);
      this.updateInterestConsole();
    } else {
      this.errValue = this.currentTicket.expectedErrorPct;
      this.sliderErr.value = String(this.errValue);
      this.updateErrorConsole();
    }
    this.handleStampSubmit();
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      get state() {
        return self.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / 0.1));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
      },
      startShift(day?: number) {
        self.startShift(day ?? self.day);
      },
      solveCurrentForTest() {
        self.solveCurrentForTest();
      },
    };
  }
}

const app = new BrassLedgerGame();
void app.boot();
