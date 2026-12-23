import type { StudioAudio } from './audioManager';
import type { DraftingScene } from './scenes/DraftingScene';
import type { CommissionResult, FeedbackMessage, GameStateSnapshot } from './types';

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export class UIController {
  private scene: DraftingScene;
  private audio: StudioAudio;

  // DOM elements
  private titleOverlay = document.getElementById('title-overlay')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleHint = document.getElementById('title-control-hint')!;

  private hudTop = document.getElementById('hud-top')!;
  private hudCommissionName = document.getElementById('hud-commission-name')!;
  private hudScaleText = document.getElementById('hud-scale-text')!;
  private hudRibbons = document.getElementById('hud-ribbons')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudTimer = document.getElementById('hud-timer')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private muteIcon = document.getElementById('mute-icon')!;

  private feedbackBanner = document.getElementById('feedback-banner')!;
  private feedbackTitle = document.getElementById('feedback-title')!;
  private feedbackDetail = document.getElementById('feedback-detail')!;

  private hudBottom = document.getElementById('hud-bottom')!;
  private phaseLengthPanel = document.getElementById('phase-length-panel')!;
  private phaseAreaPanel = document.getElementById('phase-area-panel')!;
  private phaseParadePanel = document.getElementById('phase-parade-panel')!;

  private lengthInstruction = document.getElementById('length-instruction')!;
  private valWidth = document.getElementById('val-width')!;
  private valLength = document.getElementById('val-length')!;
  private btnWDec = document.getElementById('btn-w-dec') as HTMLButtonElement;
  private btnWInc = document.getElementById('btn-w-inc') as HTMLButtonElement;
  private btnLDec = document.getElementById('btn-l-dec') as HTMLButtonElement;
  private btnLInc = document.getElementById('btn-l-inc') as HTMLButtonElement;
  private btnLockDims = document.getElementById('btn-lock-dims') as HTMLButtonElement;

  private areaInstruction = document.getElementById('area-instruction')!;
  private valArea = document.getElementById('val-area')!;
  private sliderArea = document.getElementById('slider-area') as HTMLInputElement;
  private btnAreaM10 = document.getElementById('btn-area-m10') as HTMLButtonElement;
  private btnAreaM1 = document.getElementById('btn-area-m1') as HTMLButtonElement;
  private btnAreaP1 = document.getElementById('btn-area-p1') as HTMLButtonElement;
  private btnAreaP10 = document.getElementById('btn-area-p10') as HTMLButtonElement;
  private btnDeliverPaving = document.getElementById('btn-deliver-paving') as HTMLButtonElement;

  private completeModal = document.getElementById('complete-modal')!;
  private completeTitle = document.getElementById('complete-title')!;
  private completeRibbons = document.getElementById('complete-ribbons')!;
  private recapScale = document.getElementById('recap-scale')!;
  private recapLengths = document.getElementById('recap-lengths')!;
  private recapArea = document.getElementById('recap-area')!;
  private recapBonus = document.getElementById('recap-bonus')!;
  private btnNextCommission = document.getElementById('btn-next-commission') as HTMLButtonElement;

  private victoryModal = document.getElementById('victory-modal')!;
  private victoryScore = document.getElementById('victory-score')!;
  private victoryRibbons = document.getElementById('victory-ribbons')!;
  private victoryTime = document.getElementById('victory-time')!;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  private lastState: GameStateSnapshot | null = null;
  private sceneReady = false;

  constructor(scene: DraftingScene, audio: StudioAudio) {
    this.scene = scene;
    this.audio = audio;

    // Device-aware control hint
    const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
    if (isTouch) {
      this.titleHint.textContent = 'Drag brass handles on the grid or tap steppers • 1 cm → k m';
    } else {
      this.titleHint.textContent = 'Drag brass handles, click steppers, or use Arrow keys + Enter';
    }

    this.bindControls();
    this.bindSceneEvents();
    this.syncMuteIcon();
  }

  private bindSceneEvents(): void {
    this.scene.bus.on('ready', () => {
      this.sceneReady = true;
      this.btnStart.disabled = false;
      this.btnStart.textContent = 'Open Drafting Studio';
    });

    this.scene.bus.on('stateChanged', (snap) => {
      this.lastState = snap;
      this.renderState(snap);
    });

    this.scene.bus.on('feedback', (msg) => {
      this.renderFeedback(msg);
    });

    this.scene.bus.on('commissionComplete', (result) => {
      this.showCompleteModal(result);
    });

    this.scene.bus.on('portfolioComplete', (snap) => {
      this.showVictoryModal(snap);
    });
  }

  private bindControls(): void {
    this.btnStart.addEventListener('click', () => {
      if (!this.sceneReady) return;
      this.scene.startGame();
    });

    // Allow tapping anywhere on the title backdrop card once ready? Keep CTA explicit + Enter/Space
    this.btnMute.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.toggleMute();
      this.syncMuteIcon();
    });

    // Phase 1 steppers
    this.btnWDec.addEventListener('click', () => this.scene.adjustWidth(-1));
    this.btnWInc.addEventListener('click', () => this.scene.adjustWidth(1));
    this.btnLDec.addEventListener('click', () => this.scene.adjustLength(-1));
    this.btnLInc.addEventListener('click', () => this.scene.adjustLength(1));
    this.btnLockDims.addEventListener('click', () => this.scene.lockDimensions());

    // Phase 2 area steppers & slider
    this.btnAreaM10.addEventListener('click', () => {
      if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder - 10);
    });
    this.btnAreaM1.addEventListener('click', () => {
      if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder - 1);
    });
    this.btnAreaP1.addEventListener('click', () => {
      if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder + 1);
    });
    this.btnAreaP10.addEventListener('click', () => {
      if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder + 10);
    });
    this.sliderArea.addEventListener('input', () => {
      this.scene.setPavingOrder(Number(this.sliderArea.value));
    });
    this.btnDeliverPaving.addEventListener('click', () => this.scene.deliverPaving());

    // Modals
    this.btnNextCommission.addEventListener('click', () => {
      this.completeModal.classList.add('hidden');
      this.scene.nextCommission();
    });
    this.btnRestart.addEventListener('click', () => {
      this.victoryModal.classList.add('hidden');
      this.scene.restartPortfolio();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.syncMuteIcon();
        return;
      }

      if (!this.lastState) return;
      if (this.lastState.screen === 'title' && this.sceneReady && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.scene.startGame();
        return;
      }

      if (this.lastState.screen === 'playing') {
        if (this.lastState.phase === 'length') {
          if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            e.preventDefault();
            this.scene.adjustWidth(1);
          } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            e.preventDefault();
            this.scene.adjustWidth(-1);
          } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
            e.preventDefault();
            this.scene.adjustLength(1);
          } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            e.preventDefault();
            this.scene.adjustLength(-1);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            this.scene.lockDimensions();
          }
        } else if (this.lastState.phase === 'area') {
          const step = e.shiftKey ? 10 : 1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'd' || e.key === 'w') {
            e.preventDefault();
            this.scene.setPavingOrder(this.lastState.pavingOrder + step);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'a' || e.key === 's') {
            e.preventDefault();
            this.scene.setPavingOrder(this.lastState.pavingOrder - step);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            this.scene.deliverPaving();
          }
        } else if (this.lastState.phase === 'complete' && e.key === 'Enter') {
          e.preventDefault();
          this.completeModal.classList.add('hidden');
          this.scene.nextCommission();
        }
      }
    });
  }

  private syncMuteIcon(): void {
    const muted = this.audio.isMuted();
    this.btnMute.classList.toggle('muted', muted);
    this.muteIcon.textContent = muted ? '✕' : '♪';
  }

  private renderState(s: GameStateSnapshot): void {
    const isPlaying = s.screen === 'playing';
    this.titleOverlay.classList.toggle('hidden', s.screen !== 'title');
    this.hudTop.classList.toggle('hidden', !isPlaying);
    this.hudBottom.classList.toggle('hidden', !isPlaying || s.phase === 'complete');

    if (!isPlaying) return;

    this.hudCommissionName.textContent = `${s.commissionIndex + 1}/${s.totalCommissions} • ${s.commissionName}`;
    this.hudScaleText.textContent = `1 cm = ${s.scaleFactor} m`;
    this.hudRibbons.textContent = `${s.ribbons} / ${s.maxRibbons}`;
    this.hudScore.textContent = String(s.score);
    this.hudTimer.textContent = formatTime(s.elapsedSeconds);

    // Phase panels
    this.phaseLengthPanel.classList.toggle('hidden', s.phase !== 'length');
    this.phaseAreaPanel.classList.toggle('hidden', s.phase !== 'area');
    this.phaseParadePanel.classList.toggle('hidden', s.phase !== 'parade');

    if (s.phase === 'length') {
      this.lengthInstruction.textContent = `Scale ${s.bpWidth}×${s.bpLength} cm by k = ${s.scaleFactor}`;
      this.valWidth.textContent = `${s.currentWidth} m`;
      this.valLength.textContent = `${s.currentLength} m`;
    } else if (s.phase === 'area') {
      this.areaInstruction.textContent = `Blueprint: ${s.bpArea} cm² • Scale 1 cm = ${s.scaleFactor} m`;
      this.valArea.textContent = `${s.pavingOrder} m²`;
      const sliderMax = Math.max(60, Math.ceil((s.targetArea * 1.4) / 10) * 10);
      this.sliderArea.max = String(sliderMax);
      this.sliderArea.value = String(Math.min(s.pavingOrder, sliderMax));
    }
  }

  private renderFeedback(msg: FeedbackMessage | null): void {
    if (!msg) {
      this.feedbackBanner.classList.add('hidden');
      return;
    }
    this.feedbackBanner.classList.remove('hidden', 'success', 'info');
    if (msg.tone === 'success') this.feedbackBanner.classList.add('success');
    if (msg.tone === 'info') this.feedbackBanner.classList.add('info');
    this.feedbackTitle.textContent = msg.title;
    this.feedbackDetail.textContent = msg.detail;
  }

  private showCompleteModal(res: CommissionResult): void {
    const c = res.commission;
    const bpArea = c.bpWidth * c.bpLength;
    const k = c.scaleFactor;
    const realW = c.bpWidth * k;
    const realL = c.bpLength * k;
    const realArea = realW * realL;

    this.completeTitle.textContent = c.name;
    this.recapScale.textContent = `1 cm = ${k} m (k = ${k})`;
    this.recapLengths.textContent = `${c.bpWidth}×${c.bpLength} cm → ${realW}×${realL} m`;
    this.recapArea.textContent = `${bpArea} cm² × ${k * k} = ${realArea} m²`;
    this.recapBonus.textContent = `+${res.scoreBonus} pts`;

    this.completeRibbons.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const img = document.createElement('img');
      img.src = 'assets/sprites/golden_ribbon.png';
      img.alt = i < res.ribbonsEarned ? 'Earned Golden Ribbon' : 'Unearned Ribbon';
      img.className = i < res.ribbonsEarned ? 'ribbon-img' : 'ribbon-img unearned';
      this.completeRibbons.appendChild(img);
    }

    this.btnNextCommission.textContent =
      c.id < 6 ? `Next: Commission #${c.id + 1}` : 'View Studio Portfolio';

    this.feedbackBanner.classList.add('hidden');
    this.completeModal.classList.remove('hidden');
  }

  private showVictoryModal(snap: GameStateSnapshot): void {
    this.victoryScore.textContent = String(snap.score);
    this.victoryRibbons.textContent = `${snap.ribbons} / ${snap.maxRibbons}`;
    this.victoryTime.textContent = formatTime(snap.elapsedSeconds);
    this.victoryModal.classList.remove('hidden');
  }
}
