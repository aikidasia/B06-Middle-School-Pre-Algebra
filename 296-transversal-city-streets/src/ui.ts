import { ANGLE_RULES, DISTRICTS } from './districts';
import type { CityAudio } from './sfx';
import type { CitySimulation } from './simulation';
import type { AngleRuleId } from './types';

export class CityUI {
  private sim: CitySimulation;
  private audio: CityAudio;
  private onSaveProgress: () => void;

  private hudTop = document.getElementById('hud-top')!;
  private bottomArea = document.getElementById('bottom-area')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private guideOverlay = document.getElementById('guide-overlay')!;
  private completeOverlay = document.getElementById('district-complete-overlay')!;
  private toastBanner = document.getElementById('toast-banner')!;

  private hudDistrictCode = document.getElementById('hud-district-code')!;
  private hudDistrictName = document.getElementById('hud-district-name')!;
  private districtTabs = document.getElementById('district-tabs')!;
  private hudSignals = document.getElementById('hud-signals')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudCombo = document.getElementById('hud-combo')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private idleHintBar = document.getElementById('idle-hint-bar')!;
  private calibrationDock = document.getElementById('calibration-dock')!;
  private dockSignalTitle = document.getElementById('dock-signal-title')!;
  private dockPromptText = document.getElementById('dock-prompt-text')!;
  private dockCalibrateControls = document.getElementById('dock-calibrate-controls')!;
  private dockJamControls = document.getElementById('dock-jam-controls')!;
  private jamReasonText = document.getElementById('jam-reason-text')!;
  private ruleChoicesEl = document.getElementById('rule-choices')!;
  private valueChoicesEl = document.getElementById('value-choices')!;
  private valStepLabel = document.getElementById('val-step-label')!;
  private manualValInput = document.getElementById('manual-val-input') as HTMLInputElement;

  private completeEyebrow = document.getElementById('complete-eyebrow')!;
  private completeTitle = document.getElementById('complete-title')!;
  private completeDesc = document.getElementById('complete-desc')!;
  private completeScore = document.getElementById('complete-score')!;
  private completeCombo = document.getElementById('complete-combo')!;
  private completeAccuracy = document.getElementById('complete-accuracy')!;
  private btnNextDistrict = document.getElementById('btn-next-district') as HTMLButtonElement;

  private selectedRule: AngleRuleId | null = null;
  private selectedValue: number | null = null;
  private lastRenderedChallengeId: string | null = null;
  private toastTimer: number | null = null;

  constructor(sim: CitySimulation, audio: CityAudio, onSaveProgress: () => void) {
    this.sim = sim;
    this.audio = audio;
    this.onSaveProgress = onSaveProgress;
    this.bindEvents();
    this.sync();
  }

  get isDockVisible(): boolean {
    return this.sim.screen === 'playing' && this.sim.activeChallenge !== null;
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start-game')!;
    startBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.sim.startPlay(0);
    });

    document.getElementById('btn-title-guide')!.addEventListener('click', () => {
      this.audio.playClick();
      this.guideOverlay.classList.remove('hidden');
    });

    document.getElementById('btn-guide')!.addEventListener('click', () => {
      this.audio.playClick();
      this.guideOverlay.classList.toggle('hidden');
    });

    document.getElementById('btn-close-guide')!.addEventListener('click', () => {
      this.audio.playClick();
      this.guideOverlay.classList.add('hidden');
    });

    this.guideOverlay.addEventListener('click', (e) => {
      if (e.target === this.guideOverlay) {
        this.audio.playClick();
        this.guideOverlay.classList.add('hidden');
      }
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteButton();
    });

    document.getElementById('btn-next-signal')!.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playSelect();
      this.sim.focusNextPending();
    });

    document.getElementById('btn-close-dock')!.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.selectChallenge(null);
    });

    document.getElementById('btn-submit-signal')!.addEventListener('click', () => {
      this.handleSubmit();
    });

    this.manualValInput.addEventListener('input', () => {
      const parsed = Number(this.manualValInput.value);
      if (this.manualValInput.value.trim() !== '' && Number.isFinite(parsed)) {
        this.selectedValue = parsed;
        this.highlightSelectedValueButtons();
      }
    });

    this.manualValInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.handleSubmit();
      }
    });

    document.getElementById('btn-clear-jam')!.addEventListener('click', () => {
      this.audio.playClearJam();
      this.sim.clearJam();
      this.showToast('Intersection cleared! Re-calibrate the angle law and value.', 'info');
    });

    this.btnNextDistrict.addEventListener('click', () => {
      this.audio.playSelect();
      const nextIdx =
        this.sim.districtIndex + 1 < DISTRICTS.length ? this.sim.districtIndex + 1 : 0;
      this.sim.startPlay(nextIdx);
    });

    document.getElementById('btn-replay-district')!.addEventListener('click', () => {
      this.audio.playClick();
      this.sim.startPlay(this.sim.districtIndex);
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!this.guideOverlay.classList.contains('hidden')) {
          this.guideOverlay.classList.add('hidden');
          return;
        }
        if (this.sim.screen === 'playing' && this.sim.activeChallengeId) {
          this.sim.selectChallenge(null);
        }
      } else if (e.key === 'Tab' && this.sim.screen === 'playing') {
        e.preventDefault();
        this.audio.playSelect();
        this.sim.focusNextPending();
      }
    });
  }

  private handleSubmit(): void {
    this.audio.unlockAndStartBgm();
    if (!this.selectedRule) {
      this.showToast('Step 1: Select the matching angle rule first.', 'info');
      this.audio.playClick();
      return;
    }
    const rawTyped = this.manualValInput.value.trim();
    const finalVal = rawTyped !== '' ? Number(rawTyped) : this.selectedValue;
    if (finalVal === null || !Number.isFinite(finalVal)) {
      this.showToast('Step 2: Choose or type the angle / x value.', 'info');
      this.audio.playClick();
      return;
    }

    const res = this.sim.submitCalibration(this.selectedRule, finalVal);
    if (res.ok) {
      this.audio.playGreenWave();
      this.showToast(res.reason, 'success');
      this.onSaveProgress();
      if (res.districtCleared) {
        setTimeout(() => this.audio.playDistrictUnlock(), 350);
      }
    } else {
      this.audio.playGridlock();
      this.showToast(res.reason, 'error');
    }
  }

  showToast(message: string, kind: 'success' | 'error' | 'info'): void {
    this.toastBanner.textContent = message;
    this.toastBanner.className = `visible ${kind}`;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
    }, kind === 'error' ? 4800 : 3200);
  }

  private updateMuteButton(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'Sound: OFF' : 'Sound: ON';
  }

  sync(): void {
    const screen = this.sim.screen;
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.hudTop.classList.toggle('hidden', screen === 'title');
    this.bottomArea.classList.toggle('hidden', screen !== 'playing');
    this.completeOverlay.classList.toggle('hidden', screen !== 'district_complete');

    this.updateMuteButton();

    const d = this.sim.district;
    this.hudDistrictCode.textContent = d.code;
    this.hudDistrictName.textContent = d.name;
    this.hudSignals.textContent = `${this.sim.syncedCount} / ${d.challenges.length}`;
    this.hudScore.textContent = `${this.sim.score}`;
    this.hudCombo.textContent = `×${this.sim.combo}`;

    // Render District Tabs
    this.districtTabs.innerHTML = '';
    DISTRICTS.forEach((dist, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'district-tab';
      btn.textContent = `D${idx + 1}`;
      btn.title = dist.name;
      const unlocked = idx <= this.sim.progress.unlockedDistrict || this.sim.progress.clearedDistricts.includes(idx);
      if (idx === this.sim.districtIndex) btn.classList.add('active');
      if (this.sim.progress.clearedDistricts.includes(idx)) btn.classList.add('cleared');
      btn.disabled = !unlocked;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.sim.startPlay(idx);
      });
      this.districtTabs.appendChild(btn);
    });

    // District Complete modal stats
    if (screen === 'district_complete') {
      const isFinal = this.sim.districtIndex >= DISTRICTS.length - 1;
      this.completeEyebrow.textContent = isFinal ? 'ALL DISTRICTS SYNCHRONIZED' : 'GREEN-WAVE CORRIDOR OPEN';
      this.completeTitle.textContent = isFinal ? 'City Master Engineer!' : `${d.name} Cleared!`;
      this.completeDesc.textContent = isFinal
        ? 'You synchronized every parallel boulevard, diagonal transversal, and triangle crossing across the entire city grid.'
        : 'All intersection signals are locked in harmony and streetcars are flowing smoothly at boost speed.';
      this.completeScore.textContent = `${this.sim.score}`;
      this.completeCombo.textContent = `×${this.sim.maxCombo}`;
      this.completeAccuracy.textContent = `${this.sim.accuracyPercent}%`;
      this.btnNextDistrict.textContent = isFinal ? 'Play From District 1' : `Enter ${DISTRICTS[this.sim.districtIndex + 1].name}`;
    }

    // Calibration Dock
    const active = this.sim.activeChallenge;
    if (screen !== 'playing' || !active) {
      this.calibrationDock.classList.add('hidden');
      this.idleHintBar.classList.toggle('hidden', screen !== 'playing');
      this.lastRenderedChallengeId = null;
      return;
    }

    this.idleHintBar.classList.add('hidden');
    this.calibrationDock.classList.remove('hidden');

    const status = this.sim.statuses.get(active.id) ?? 'pending';
    const isJammed = status === 'jammed';
    this.calibrationDock.classList.toggle('jammed', isJammed);
    this.dockCalibrateControls.classList.toggle('hidden', isJammed);
    this.dockJamControls.classList.toggle('hidden', !isJammed);

    this.dockSignalTitle.textContent = isJammed
      ? `${active.code} — GRIDLOCK JAM DETECTED`
      : `${active.code} — INTERSECTION CALIBRATION`;
    this.dockPromptText.innerHTML = active.prompt;
    this.jamReasonText.textContent = this.sim.lastJamReason || active.jamHint;
    this.valStepLabel.textContent = active.answerKind === 'x' ? '2. Solve x' : '2. Angle °';

    if (this.lastRenderedChallengeId !== active.id) {
      this.lastRenderedChallengeId = active.id;
      this.selectedRule = null;
      this.selectedValue = null;
      this.manualValInput.value = '';
      this.manualValInput.placeholder = active.answerKind === 'x' ? 'x =' : 'deg';

      // Build Rule buttons
      this.ruleChoicesEl.innerHTML = '';
      for (const ruleId of active.ruleChoices) {
        const meta = ANGLE_RULES[ruleId];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'rule-btn';
        btn.dataset.rule = ruleId;
        btn.textContent = meta.label;
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.selectedRule = ruleId;
          this.highlightSelectedRuleButtons();
        });
        this.ruleChoicesEl.appendChild(btn);
      }

      // Build Value quick-tap buttons
      this.valueChoicesEl.innerHTML = '';
      for (const val of active.valueChoices) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'val-btn';
        btn.dataset.val = String(val);
        btn.textContent = active.answerKind === 'x' ? `x = ${val}` : `${val}°`;
        btn.addEventListener('click', () => {
          this.audio.playClick();
          this.selectedValue = val;
          this.manualValInput.value = '';
          this.highlightSelectedValueButtons();
        });
        this.valueChoicesEl.appendChild(btn);
      }
    }
  }

  private highlightSelectedRuleButtons(): void {
    this.ruleChoicesEl.querySelectorAll<HTMLButtonElement>('.rule-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.rule === this.selectedRule);
    });
  }

  private highlightSelectedValueButtons(): void {
    this.valueChoicesEl.querySelectorAll<HTMLButtonElement>('.val-btn').forEach((btn) => {
      btn.classList.toggle('selected', Number(btn.dataset.val) === this.selectedValue);
    });
  }
}
