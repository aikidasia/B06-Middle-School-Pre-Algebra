import {
  formatLeftStep0,
  formatLeftStep1,
  formatOpSymbol,
} from '../math/inequalities';
import { InequalityOp, InequalityPuzzle, SolveStage } from '../types';

export interface VaultUiCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onChooseOp: (index: number) => void;
  onToggleSign: () => void;
  onToggleEndpoint: () => void;
  onFireLaser: () => void;
  onAcceptEcho: () => void;
  onSkipEcho: () => void;
}

export class VaultUi {
  private hudBar = document.getElementById('hud-bar')!;
  private eqZone = document.getElementById('equation-zone')!;
  private consoleZone = document.getElementById('console-zone')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private endOverlay = document.getElementById('end-overlay')!;

  private hudVault = document.getElementById('hud-vault')!;
  private hudArtifact = document.getElementById('hud-artifact')!;
  private hudShields = document.getElementById('hud-shields')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudEchoes = document.getElementById('hud-echoes')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private stepBadge = document.getElementById('step-badge')!;
  private eqCard = document.getElementById('equation-card')!;
  private eqLeft = document.getElementById('eq-left')!;
  private eqSign = document.getElementById('eq-sign')!;
  private eqRight = document.getElementById('eq-right')!;
  private feedbackBanner = document.getElementById('feedback-banner')!;
  private consoleRow = document.getElementById('console-row')!;

  private endKicker = document.getElementById('end-kicker')!;
  private endTitle = document.getElementById('end-title')!;
  private endSub = document.getElementById('end-sub')!;
  private endScore = document.getElementById('end-score')!;
  private endHigh = document.getElementById('end-high')!;
  private endLocks = document.getElementById('end-locks')!;
  private endEchoes = document.getElementById('end-echoes')!;

  private cb: VaultUiCallbacks;
  private canClickSign = false;

  constructor(callbacks: VaultUiCallbacks) {
    this.cb = callbacks;

    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

    btnStart.addEventListener('click', () => this.cb.onStart());
    btnRestart.addEventListener('click', () => this.cb.onRestart());
    this.btnMute.addEventListener('click', () => this.cb.onToggleMute());
    this.eqSign.addEventListener('click', () => {
      if (this.canClickSign) this.cb.onToggleSign();
    });
  }

  public setMutedLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  public showTitle(): void {
    this.titleOverlay.classList.remove('hidden');
    this.endOverlay.classList.add('hidden');
    this.hudBar.classList.add('hidden');
    this.eqZone.classList.add('hidden');
    this.consoleZone.classList.add('hidden');
  }

  public showPlaying(): void {
    this.titleOverlay.classList.add('hidden');
    this.endOverlay.classList.add('hidden');
    this.hudBar.classList.remove('hidden');
    this.eqZone.classList.remove('hidden');
    this.consoleZone.classList.remove('hidden');
  }

  public showEnd(params: {
    victory: boolean;
    score: number;
    highScore: number;
    locksCracked: number;
    totalVaults: number;
    echoesCracked: number;
  }): void {
    this.titleOverlay.classList.add('hidden');
    this.endOverlay.classList.remove('hidden');
    this.hudBar.classList.remove('hidden');
    this.eqZone.classList.add('hidden');
    this.consoleZone.classList.add('hidden');

    if (params.victory) {
      this.endKicker.textContent = 'OPTICAL HEIST COMPLETE';
      this.endTitle.innerHTML = 'VAULT <span>CLEARED</span>';
      this.endSub.textContent =
        'All four artifacts extracted. Your mirror polarity precision is unmatched.';
    } else {
      this.endKicker.textContent = 'SECURITY LOCKDOWN';
      this.endTitle.innerHTML = 'SHIELDS <span>DEPLETED</span>';
      this.endSub.textContent =
        'Watch for negative multipliers and divisors — flip the inequality sign whenever the rail mirrors 180°!';
    }

    this.endScore.textContent = `${params.score}`;
    this.endHigh.textContent = `${params.highScore}`;
    this.endLocks.textContent = `${params.locksCracked}/${params.totalVaults}`;
    this.endEchoes.textContent = `${params.echoesCracked}`;
  }

  public updateHud(params: {
    vaultIndex: number;
    totalVaults: number;
    artifactName: string;
    isEcho: boolean;
    lives: number;
    score: number;
    streak: number;
    echoesCracked: number;
  }): void {
    this.hudVault.textContent = params.isEcho
      ? 'ECHO'
      : `${Math.min(params.vaultIndex + 1, params.totalVaults)}/${params.totalVaults}`;
    this.hudArtifact.textContent = params.artifactName;
    this.hudScore.textContent = `${params.score}`;
    this.hudStreak.textContent = `${params.streak}`;
    this.hudEchoes.textContent = `${params.echoesCracked}`;

    const pips = this.hudShields.querySelectorAll('.shield-pip');
    pips.forEach((pip, i) => {
      pip.classList.toggle('lost', i >= params.lives);
    });
  }

  public setFeedback(text: string, tone: 'emerald' | 'crimson' | 'gold' | 'none'): void {
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.className = '';
    if (tone !== 'none' && text) {
      this.feedbackBanner.classList.add('visible', tone);
    }
  }

  public shakeButton(index: number): void {
    const btns = this.consoleRow.querySelectorAll('.dial-btn');
    const target = btns[index];
    if (!target) return;
    target.classList.remove('wrong-shake');
    // Trigger reflow for repeat shakes
    void (target as HTMLElement).offsetWidth;
    target.classList.add('wrong-shake');
  }

  public renderStage(params: {
    puzzle: InequalityPuzzle;
    stage: SolveStage;
    currentOp: InequalityOp;
    chosenClosed: boolean;
    railFlipped: boolean;
    signWasFlippedByPlayer: boolean;
  }): void {
    const { puzzle, stage, currentOp, chosenClosed, railFlipped, signWasFlippedByPlayer } = params;

    this.eqCard.classList.toggle('echo-mode', puzzle.isEcho);
    this.canClickSign = stage === 'align';
    this.eqSign.classList.toggle('clickable', this.canClickSign);
    this.eqSign.classList.toggle('flipped', signWasFlippedByPlayer);

    // Step badge & equation display
    if (stage === 'step1') {
      this.stepBadge.className = puzzle.isEcho ? 'step-badge echo' : 'step-badge';
      this.stepBadge.textContent = puzzle.isEcho
        ? '⚡ CIPHER ECHO · STEP 1: ISOLATE VARIABLE TERM'
        : 'STEP 1 · ISOLATE VARIABLE TERM';
      this.eqLeft.textContent = formatLeftStep0(puzzle.form, puzzle.coeff, puzzle.constant);
      this.eqSign.textContent = formatOpSymbol(currentOp);
      this.eqRight.textContent = `${puzzle.rhs}`;
    } else if (stage === 'step2') {
      this.stepBadge.className = puzzle.isEcho ? 'step-badge echo' : 'step-badge';
      this.stepBadge.textContent = puzzle.isEcho
        ? '⚡ CIPHER ECHO · STEP 2: SOLVE FOR x'
        : 'STEP 2 · SOLVE FOR x';
      this.eqLeft.textContent = formatLeftStep1(puzzle.form, puzzle.coeff);
      this.eqSign.textContent = formatOpSymbol(currentOp);
      this.eqRight.textContent = `${puzzle.rhsAfterStep1}`;
    } else if (stage === 'align') {
      if (railFlipped && !signWasFlippedByPlayer) {
        this.stepBadge.className = 'step-badge flip-warn';
        this.stepBadge.textContent = '⇄ RAIL FLIPPED 180° · CHECK SIGN & ENDPOINT, THEN FIRE!';
      } else {
        this.stepBadge.className = puzzle.isEcho ? 'step-badge echo' : 'step-badge';
        this.stepBadge.textContent = 'STEP 3 · ALIGN SIGN & ENDPOINT, THEN FIRE LASER';
      }
      this.eqLeft.textContent = 'x';
      this.eqSign.textContent = formatOpSymbol(currentOp);
      this.eqRight.textContent = `${puzzle.solution}`;
    } else if (stage === 'echo_offer') {
      this.stepBadge.className = 'step-badge echo';
      this.stepBadge.textContent = '⚡ CIPHER ECHO DETECTED · HIDDEN BONUS LOCK';
      this.eqLeft.textContent = 'BONUS';
      this.eqSign.textContent = '⚡';
      this.eqRight.textContent = '+300 PTS';
    } else {
      this.stepBadge.className = 'step-badge';
      this.stepBadge.textContent = 'LOCK CRACKED · EXTRACTING ARTIFACT';
      this.eqLeft.textContent = 'x';
      this.eqSign.textContent = formatOpSymbol(currentOp);
      this.eqRight.textContent = `${puzzle.solution}`;
    }

    // Bottom console buttons
    this.consoleRow.innerHTML = '';

    if (stage === 'step1' || stage === 'step2') {
      const choices = stage === 'step1' ? puzzle.step1Choices : puzzle.step2Choices;
      choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dial-btn';
        btn.innerHTML = `<span class="key-hint">${idx + 1}</span><span>${choice.label}</span>`;
        btn.addEventListener('click', () => this.cb.onChooseOp(idx));
        this.consoleRow.appendChild(btn);
      });
    } else if (stage === 'align') {
      // 1. Flip Sign button
      const flipBtn = document.createElement('button');
      flipBtn.type = 'button';
      flipBtn.className = `dial-btn action-flip${railFlipped && !signWasFlippedByPlayer ? ' active-glow' : ''}`;
      flipBtn.innerHTML = `<span class="key-hint">F</span><span>FLIP SIGN (${formatOpSymbol(currentOp)})</span>`;
      flipBtn.addEventListener('click', () => this.cb.onToggleSign());
      this.consoleRow.appendChild(flipBtn);

      // 2. Endpoint Open/Closed Toggle
      const epBtn = document.createElement('button');
      epBtn.type = 'button';
      epBtn.className = 'dial-btn action-endpoint';
      epBtn.innerHTML = `<span class="key-hint">E</span><span>${chosenClosed ? '● CLOSED' : '○ OPEN'}</span>`;
      epBtn.addEventListener('click', () => this.cb.onToggleEndpoint());
      this.consoleRow.appendChild(epBtn);

      // 3. Fire Laser button
      const fireBtn = document.createElement('button');
      fireBtn.type = 'button';
      fireBtn.className = 'dial-btn action-fire';
      fireBtn.innerHTML = `<span class="key-hint">SPACE</span><span>FIRE LASER</span>`;
      fireBtn.addEventListener('click', () => this.cb.onFireLaser());
      this.consoleRow.appendChild(fireBtn);
    } else if (stage === 'echo_offer') {
      const acceptBtn = document.createElement('button');
      acceptBtn.type = 'button';
      acceptBtn.className = 'dial-btn action-echo';
      acceptBtn.innerHTML = `<span>⚡ CRACK CIPHER ECHO (+300)</span>`;
      acceptBtn.addEventListener('click', () => this.cb.onAcceptEcho());
      this.consoleRow.appendChild(acceptBtn);

      const skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.className = 'dial-btn';
      skipBtn.textContent = 'SKIP ECHO';
      skipBtn.addEventListener('click', () => this.cb.onSkipEcho());
      this.consoleRow.appendChild(skipBtn);
    }
  }
}
