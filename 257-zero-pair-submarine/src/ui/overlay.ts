import { soundManager } from '../audio/soundManager';

export interface OverlayCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onSonar: () => void;
  onPauseChange: (paused: boolean) => void;
}

export class UiOverlay {
  private modalTitle: HTMLElement;
  private modalHowto: HTMLElement;
  private modalEnd: HTMLElement;
  private hudControls: HTMLElement;

  private btnStart: HTMLButtonElement;
  private btnHowto: HTMLButtonElement;
  private btnHowtoClose: HTMLButtonElement;
  private btnRestart: HTMLButtonElement;
  private btnMenu: HTMLButtonElement;
  private btnMute: HTMLButtonElement;
  private btnHelpHud: HTMLButtonElement;
  private btnSonar: HTMLButtonElement;
  private sonarSub: HTMLElement;

  private titleBest: HTMLElement;
  private titleControlsHint: HTMLElement;
  private endBadge: HTMLElement;
  private endHeading: HTMLElement;
  private endSubtitle: HTMLElement;
  private statScore: HTMLElement;
  private statStreak: HTMLElement;
  private statMissions: HTMLElement;
  private endBest: HTMLElement;

  private howtoOpenedDuringPlay = false;
  private callbacks: OverlayCallbacks;

  constructor(callbacks: OverlayCallbacks) {
    this.callbacks = callbacks;

    this.modalTitle = document.getElementById('modal-title')!;
    this.modalHowto = document.getElementById('modal-howto')!;
    this.modalEnd = document.getElementById('modal-end')!;
    this.hudControls = document.getElementById('hud-controls')!;

    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnHowto = document.getElementById('btn-howto') as HTMLButtonElement;
    this.btnHowtoClose = document.getElementById('btn-howto-close') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
    this.btnMenu = document.getElementById('btn-menu') as HTMLButtonElement;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
    this.btnHelpHud = document.getElementById('btn-help-hud') as HTMLButtonElement;
    this.btnSonar = document.getElementById('btn-sonar') as HTMLButtonElement;
    this.sonarSub = document.getElementById('sonar-sub')!;

    this.titleBest = document.getElementById('title-best')!;
    this.titleControlsHint = document.getElementById('title-controls-hint')!;
    this.endBadge = document.getElementById('end-badge')!;
    this.endHeading = document.getElementById('end-heading')!;
    this.endSubtitle = document.getElementById('end-subtitle')!;
    this.statScore = document.getElementById('stat-score')!;
    this.statStreak = document.getElementById('stat-streak')!;
    this.statMissions = document.getElementById('stat-missions')!;
    this.endBest = document.getElementById('end-best')!;

    this.updateControlHint();
    this.syncMuteLabel();
    this.bindEvents();
  }

  private updateControlHint(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.titleControlsHint.textContent = 'Drag up/down to steer depth • Tap SONAR to pulse';
    } else {
      this.titleControlsHint.textContent = 'W/S or ↑/↓ Buoyancy • A/D Speed • SPACE Sonar Ping';
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      soundManager.unlockAndStartBgm();
      soundManager.play('ui_click');
      this.hideAllModals();
      this.hudControls.classList.remove('hidden');
      this.callbacks.onStart();
    });

    this.btnHowto.addEventListener('click', () => {
      soundManager.unlockAndStartBgm();
      soundManager.play('ui_click');
      this.howtoOpenedDuringPlay = false;
      this.modalTitle.classList.add('hidden');
      this.modalHowto.classList.remove('hidden');
    });

    this.btnHelpHud.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlockAndStartBgm();
      soundManager.play('ui_click');
      this.howtoOpenedDuringPlay = true;
      this.modalHowto.classList.remove('hidden');
      this.callbacks.onPauseChange(true);
    });

    this.btnHowtoClose.addEventListener('click', () => {
      soundManager.play('ui_click');
      this.modalHowto.classList.add('hidden');
      if (this.howtoOpenedDuringPlay) {
        this.callbacks.onPauseChange(false);
      } else {
        this.modalTitle.classList.remove('hidden');
      }
    });

    this.btnRestart.addEventListener('click', () => {
      soundManager.unlockAndStartBgm();
      soundManager.play('ui_click');
      this.hideAllModals();
      this.hudControls.classList.remove('hidden');
      this.callbacks.onRestart();
    });

    this.btnMenu.addEventListener('click', () => {
      soundManager.play('ui_click');
      this.hideAllModals();
      this.hudControls.classList.add('hidden');
      this.modalTitle.classList.remove('hidden');
      this.callbacks.onMainMenu();
    });

    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      soundManager.unlockAndStartBgm();
      soundManager.toggleMute();
      this.syncMuteLabel();
    });

    const fireSonar = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      soundManager.unlockAndStartBgm();
      this.callbacks.onSonar();
    };
    this.btnSonar.addEventListener('pointerdown', fireSonar);
  }

  private syncMuteLabel(): void {
    const muted = soundManager.isMuted();
    this.btnMute.textContent = muted ? 'OFF' : 'SFX';
    this.btnMute.style.opacity = muted ? '0.6' : '1';
  }

  setReady(highScore: number): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'LAUNCH SUB';
    this.titleBest.textContent = `BEST EXPEDITION: ${highScore.toLocaleString()} PTS`;
  }

  showTitle(highScore: number): void {
    this.hideAllModals();
    this.hudControls.classList.add('hidden');
    this.titleBest.textContent = `BEST EXPEDITION: ${highScore.toLocaleString()} PTS`;
    this.modalTitle.classList.remove('hidden');
  }

  showPlaying(): void {
    this.hideAllModals();
    this.hudControls.classList.remove('hidden');
  }

  showEnd(opts: {
    victory: boolean;
    score: number;
    highScore: number;
    bestStreak: number;
    missionsDone: number;
    totalMissions: number;
  }): void {
    this.hideAllModals();
    this.hudControls.classList.add('hidden');

    if (opts.victory) {
      this.endBadge.textContent = 'Expedition Complete';
      this.endHeading.textContent = 'SECTOR SURVEYED!';
      this.endSubtitle.textContent = 'Outstanding navigation across positive peaks and abyssal vents.';
    } else {
      this.endBadge.textContent = 'Hull Breached';
      this.endHeading.textContent = 'SURFACING FOR REPAIRS';
      this.endSubtitle.textContent = 'Watch negative magnitudes on the depth gauge and use Sonar Ping to clear boulders!';
    }

    this.statScore.textContent = opts.score.toLocaleString();
    this.statStreak.textContent = `${opts.bestStreak}x`;
    this.statMissions.textContent = `${opts.missionsDone}/${opts.totalMissions}`;
    this.endBest.textContent = `HIGH SCORE: ${opts.highScore.toLocaleString()} PTS`;
    this.modalEnd.classList.remove('hidden');
  }

  updateSonarButton(cooldown: number): void {
    if (cooldown <= 0.05) {
      this.btnSonar.classList.remove('cooling');
      this.sonarSub.textContent = 'READY';
    } else {
      this.btnSonar.classList.add('cooling');
      this.sonarSub.textContent = `${cooldown.toFixed(1)}s`;
    }
  }

  private hideAllModals(): void {
    this.modalTitle.classList.add('hidden');
    this.modalHowto.classList.add('hidden');
    this.modalEnd.classList.add('hidden');
  }
}
