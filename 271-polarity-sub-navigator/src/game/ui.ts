import type { OceanScene } from './OceanScene';
import type { AudioController } from './audio';
import { formatCoord } from './math';
import type { EvaluationResult, GameStateSnapshot, LevelConfig } from '../types';

export class UIController {
  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private uiLayer: HTMLElement;
  private hudLevel: HTMLElement;
  private hudSectorName: HTMLElement;
  private hudScore: HTMLElement;
  private hudTargetPlate: HTMLElement;
  private hudTarget: HTMLElement;
  private hudCurrent: HTMLElement;
  private muteBtn: HTMLButtonElement;

  private eqDisplay: HTMLElement;
  private polarityStrip: HTMLElement;
  private chipBank: HTMLElement;
  private resetBtn: HTMLButtonElement;
  private launchBtn: HTMLButtonElement;

  private feedbackBanner: HTMLElement;
  private feedbackTitle: HTMLElement;
  private feedbackDetail: HTMLElement;
  private feedbackPrimaryBtn: HTMLButtonElement;
  private feedbackSecondaryBtn: HTMLButtonElement;

  private latestPhase = 'title';
  private eqFactorElements: HTMLElement[] = [];

  constructor(
    private scene: OceanScene,
    private audio: AudioController,
  ) {
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
    this.uiLayer = document.getElementById('ui-layer')!;
    this.hudLevel = document.getElementById('hud-level')!;
    this.hudSectorName = document.getElementById('hud-sector-name')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudTargetPlate = document.getElementById('hud-target-plate')!;
    this.hudTarget = document.getElementById('hud-target')!;
    this.hudCurrent = document.getElementById('hud-current')!;
    this.muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;

    this.eqDisplay = document.getElementById('equation-display')!;
    this.polarityStrip = document.getElementById('polarity-strip')!;
    this.chipBank = document.getElementById('chip-bank')!;
    this.resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
    this.launchBtn = document.getElementById('launch-btn') as HTMLButtonElement;

    this.feedbackBanner = document.getElementById('feedback-banner')!;
    this.feedbackTitle = document.getElementById('feedback-title')!;
    this.feedbackDetail = document.getElementById('feedback-detail')!;
    this.feedbackPrimaryBtn = document.getElementById('feedback-primary-btn') as HTMLButtonElement;
    this.feedbackSecondaryBtn = document.getElementById('feedback-secondary-btn') as HTMLButtonElement;

    this.bindControls();
    this.bindSceneEvents();
    this.updateMuteLabel();
  }

  private bindControls(): void {
    const handleStart = (): void => {
      this.audio.unlockAndStartBgm();
      this.titleOverlay.classList.add('hidden');
      this.uiLayer.classList.remove('hidden');
      this.feedbackBanner.classList.add('hidden');
      this.scene.startGame();
    };

    this.startBtn.addEventListener('click', handleStart);
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) {
        handleStart();
      }
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    this.resetBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.feedbackBanner.classList.add('hidden');
      this.scene.resetExpression();
    });

    this.launchBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.feedbackBanner.classList.add('hidden');
      this.scene.launch();
    });

    this.feedbackPrimaryBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.feedbackBanner.classList.add('hidden');
      if (this.latestPhase === 'captured' || this.latestPhase === 'victory') {
        this.scene.nextLevel();
      } else {
        this.scene.retryAfterRun();
      }
    });

    this.feedbackSecondaryBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.feedbackBanner.classList.add('hidden');
      this.scene.resetExpression();
    });

    // Keyboard shortcuts for desktop accessibility
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;

      if (e.key === 'm' || e.key === 'M') {
        this.audio.toggleMute();
        this.updateMuteLabel();
        return;
      }

      if (this.latestPhase === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStart();
        }
        return;
      }

      if (this.latestPhase === 'captured' || this.latestPhase === 'victory') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.feedbackBanner.classList.add('hidden');
          this.scene.nextLevel();
        }
        return;
      }

      if (this.latestPhase === 'tangled' || this.latestPhase === 'missed') {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          this.feedbackBanner.classList.add('hidden');
          this.scene.retryAfterRun();
        }
        return;
      }

      if (this.latestPhase === 'programming') {
        this.audio.unlockAndStartBgm();
        const num = parseInt(e.key, 10);
        if (!Number.isNaN(num) && num >= 1 && num <= 8) {
          this.scene.selectChipByIndex(num - 1);
          return;
        }
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.scene.launch();
          return;
        }
        if (e.key === 'Backspace' || e.key === 'r' || e.key === 'R') {
          e.preventDefault();
          this.scene.resetExpression();
          return;
        }
        if (e.key === 'ArrowLeft') {
          this.scene.setActiveSlot(Math.max(0, this.scene.getActiveSlotIndex() - 1));
        } else if (e.key === 'ArrowRight' || e.key === 'Tab') {
          e.preventDefault();
          const lvl = this.scene.getCurrentLevel();
          this.scene.setActiveSlot((this.scene.getActiveSlotIndex() + 1) % lvl.slotCount);
        }
      }
    });
  }

  private bindSceneEvents(): void {
    this.scene.bus.on('stateChanged', (snap, evalRes, level) => {
      this.renderState(snap, evalRes, level);
    });

    this.scene.bus.on('ignitionStep', (stepIndex) => {
      this.eqFactorElements.forEach((el, idx) => {
        el.classList.toggle('pulse-step', idx === stepIndex);
      });
    });

    this.scene.bus.on('outcome', (payload) => {
      this.feedbackBanner.classList.remove('hidden', 'success', 'danger', 'warn');
      if (payload.kind === 'captured' || payload.kind === 'victory') {
        this.feedbackBanner.classList.add('success');
      } else if (payload.kind === 'tangled') {
        this.feedbackBanner.classList.add('danger');
      } else {
        this.feedbackBanner.classList.add('warn');
      }
      this.feedbackTitle.textContent = payload.title;
      this.feedbackDetail.textContent = payload.detail;
      this.feedbackPrimaryBtn.textContent = payload.primaryLabel;
      this.feedbackSecondaryBtn.classList.toggle('hidden', !payload.showSecondary);
    });
  }

  private updateMuteLabel(): void {
    this.muteBtn.textContent = this.audio.isMuted() ? 'MUTED' : 'AUDIO ON';
  }

  private renderState(snap: GameStateSnapshot, evalRes: EvaluationResult, level: LevelConfig): void {
    this.latestPhase = snap.phase;

    if (snap.phase === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.uiLayer.classList.add('hidden');
      return;
    }

    this.titleOverlay.classList.add('hidden');
    this.uiLayer.classList.remove('hidden');

    if (snap.phase === 'programming' || snap.phase === 'igniting' || snap.phase === 'moving') {
      this.feedbackBanner.classList.add('hidden');
    }

    // Top Telemetry Bar
    this.hudLevel.textContent = `${snap.levelIndex + 1} / ${snap.levelCount}`;
    this.hudSectorName.textContent = level.name;
    this.hudScore.textContent = `SCORE ${snap.score}`;
    this.hudTarget.textContent = formatCoord(level.targetCoord);
    this.hudTargetPlate.classList.toggle('neg', level.targetCoord < 0);

    const kt = Math.abs(level.currentKnots).toFixed(1);
    const arrow = level.currentKnots >= 0 ? '→' : '←';
    this.hudCurrent.textContent = `${kt} kt ${arrow}`;

    // Equation Builder
    this.eqDisplay.innerHTML = '';
    this.eqFactorElements = [];
    const activeSlot = this.scene.getActiveSlotIndex();

    for (const part of level.parts) {
      if (part.kind === 'paren') {
        const sp = document.createElement('span');
        sp.className = 'eq-paren';
        sp.textContent = part.paren ?? '';
        this.eqDisplay.appendChild(sp);
      } else if (part.kind === 'op') {
        const sp = document.createElement('span');
        sp.className = 'eq-op';
        sp.textContent = part.op === 'mul' ? '×' : '÷';
        this.eqDisplay.appendChild(sp);
      } else if (part.kind === 'fixed' && part.factor) {
        const sp = document.createElement('span');
        sp.className = `eq-token ${part.factor.isNegative ? 'neg' : 'pos'}`;
        sp.textContent = part.factor.label;
        this.eqDisplay.appendChild(sp);
        this.eqFactorElements.push(sp);
      } else if (part.kind === 'slot' && part.slotIndex !== undefined) {
        const sIdx = part.slotIndex;
        const chosenLabel = snap.selectedSlots[sIdx];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'eq-slot';
        if (sIdx === activeSlot && snap.phase === 'programming') {
          btn.classList.add('active');
        }
        if (chosenLabel !== null) {
          const isNeg = chosenLabel.startsWith('-');
          btn.classList.add('filled', isNeg ? 'neg' : 'pos');
          btn.textContent = chosenLabel;
        } else {
          btn.textContent = '?';
        }
        btn.disabled = snap.phase !== 'programming';
        btn.addEventListener('click', () => {
          this.audio.unlockAndStartBgm();
          this.scene.setActiveSlot(sIdx);
        });
        this.eqDisplay.appendChild(btn);
        this.eqFactorElements.push(btn);
      }
    }

    // Polarity Cascade Strip
    this.polarityStrip.innerHTML = '';
    for (const step of evalRes.steps) {
      const badge = document.createElement('span');
      badge.className = `pol-badge ${step.isNegative ? 'neg' : 'pos'}`;
      badge.textContent = step.isNegative ? `${step.label} ↻180°` : `${step.label} →`;
      this.polarityStrip.appendChild(badge);
    }
    const summary = document.createElement('span');
    summary.className = 'pol-summary';
    summary.style.color = evalRes.finalHeading > 0 ? '#38e8ff' : '#ff9f2e';
    summary.textContent = evalRes.summaryText;
    this.polarityStrip.appendChild(summary);

    // Factor Chip Bank
    this.chipBank.innerHTML = '';
    level.choices.forEach((chip, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `factor-chip ${chip.isNegative ? 'neg' : 'pos'}`;
      btn.disabled = snap.phase !== 'programming';

      const keyHint = document.createElement('span');
      keyHint.className = 'chip-key';
      keyHint.textContent = String(idx + 1);
      btn.appendChild(keyHint);
      btn.appendChild(document.createTextNode(chip.label));

      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.scene.selectChipByIndex(idx);
      });
      this.chipBank.appendChild(btn);
    });

    // Launch & Reset Buttons
    this.launchBtn.disabled = !(snap.phase === 'programming' && evalRes.complete && evalRes.valid);
    this.resetBtn.disabled = snap.phase === 'igniting' || snap.phase === 'moving';
  }
}
