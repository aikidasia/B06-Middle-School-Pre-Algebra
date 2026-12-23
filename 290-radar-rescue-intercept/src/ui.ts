import { GameStateSnapshot } from './types';
import { RadarScene } from './scenes/RadarScene';
import { RadarAudio } from './audio';

export class UIController {
  private scene: RadarScene;
  private audio: RadarAudio;

  // DOM refs
  private hudTop = document.getElementById('hud-top')!;
  private consoleEl = document.getElementById('tactical-console')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private gameoverOverlay = document.getElementById('gameover-overlay')!;

  private hudMission = document.getElementById('hud-mission')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private hudIntegrity = document.getElementById('hud-integrity')!;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private phaseBanner = document.getElementById('phase-banner')!;
  private phaseTitle = document.getElementById('phase-title')!;
  private phaseSub = document.getElementById('phase-sub')!;

  private btnAmber = document.getElementById('btn-vessel-amber') as HTMLButtonElement;
  private statusAmber = document.getElementById('status-amber')!;
  private eqAmber = document.getElementById('eq-amber')!;
  private ptsAmber = document.getElementById('pts-amber')!;

  private btnCyan = document.getElementById('btn-vessel-cyan') as HTMLButtonElement;
  private statusCyan = document.getElementById('status-cyan')!;
  private eqCyan = document.getElementById('eq-cyan')!;
  private ptsCyan = document.getElementById('pts-cyan')!;

  private btnNoSolution = document.getElementById('btn-no-solution') as HTMLButtonElement;
  private btnInfinite = document.getElementById('btn-infinite') as HTMLButtonElement;
  private btnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private btnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  private btnClear = document.getElementById('btn-clear') as HTMLButtonElement;
  private feedbackBox = document.getElementById('feedback-box')!;

  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleBest = document.getElementById('title-best')!;

  private goKicker = document.getElementById('go-kicker')!;
  private goTitle = document.getElementById('go-title')!;
  private goSub = document.getElementById('go-sub')!;
  private goScore = document.getElementById('go-score')!;
  private goBest = document.getElementById('go-best')!;
  private goRescues = document.getElementById('go-rescues')!;
  private goStreak = document.getElementById('go-streak')!;
  private btnReplay = document.getElementById('btn-replay') as HTMLButtonElement;

  private isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  constructor(scene: RadarScene, audio: RadarAudio) {
    this.scene = scene;
    this.audio = audio;
    this.bindEvents();
    this.scene.bus.on('state', (snap: GameStateSnapshot) => this.render(snap));
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.scene.startNewGame();
    });

    this.btnReplay.addEventListener('click', () => {
      this.scene.startNewGame();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    this.btnAmber.addEventListener('click', () => this.scene.selectMode('amber'));
    this.btnCyan.addEventListener('click', () => this.scene.selectMode('cyan'));
    this.btnNoSolution.addEventListener('click', () => this.scene.flagSpecialCase('no_solution'));
    this.btnInfinite.addEventListener('click', () => this.scene.flagSpecialCase('infinite'));
    this.btnHint.addEventListener('click', () => this.scene.toggleHint());
    this.btnUndo.addEventListener('click', () => this.scene.undoPoint());
    this.btnClear.addEventListener('click', () => this.scene.clearCurrent());

    window.addEventListener('keydown', (e) => {
      const snap = this.scene.getStateSnapshot();
      if (snap.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.scene.startNewGame();
        return;
      }
      if (snap.screen === 'gameover' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.scene.startNewGame();
        return;
      }
      if (snap.screen !== 'playing') return;

      const k = e.key.toLowerCase();
      if (k === '1') this.scene.selectMode('amber');
      else if (k === '2') this.scene.selectMode('cyan');
      else if (k === '3') this.scene.selectMode('dispatch');
      else if (k === 'n') this.scene.flagSpecialCase('no_solution');
      else if (k === 'i') this.scene.flagSpecialCase('infinite');
      else if (k === 'h') this.scene.toggleHint();
      else if (k === 'backspace' || k === 'z') this.scene.undoPoint();
      else if (k === 'r' || k === 'c') this.scene.clearCurrent();
      else if (k === 'm') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
      }
    });
  }

  public render(s: GameStateSnapshot): void {
    // Screen visibility
    this.titleOverlay.classList.toggle('hidden', s.screen !== 'title');
    this.gameoverOverlay.classList.toggle('hidden', s.screen !== 'gameover');
    this.hudTop.classList.toggle('hidden', s.screen !== 'playing');
    this.consoleEl.classList.toggle('hidden', s.screen !== 'playing');

    this.titleBest.textContent = `BEST SCORE: ${s.highScore}`;
    this.btnMute.textContent = this.audio.isMuted() ? 'MUTED' : 'SFX ON';

    // Top bar
    const mNum = String(s.missionIndex + 1).padStart(2, '0');
    const mTot = String(s.missionCount).padStart(2, '0');
    this.hudMission.textContent = `${mNum} / ${mTot}`;
    this.hudScore.textContent = `${s.score}`;
    this.hudStreak.textContent = `${s.streak}`;

    const bars = this.hudIntegrity.querySelectorAll('.integrity-bar');
    bars.forEach((bar, i) => {
      bar.classList.toggle('lost', i >= s.lives);
    });

    // Phase banner
    const verb = this.isTouch ? 'Tap' : 'Click';
    this.phaseBanner.className = `console-card mode-${s.mode}`;
    if (s.mode === 'amber') {
      this.phaseTitle.textContent = 'STEP 1 • PLOT AMBER TRACK';
      this.phaseSub.textContent =
        s.amberPoints.length === 0
          ? `${verb} 2 grid points on Alpha's line.`
          : `${verb} a 2nd point to lock Alpha's line.`;
    } else if (s.mode === 'cyan') {
      this.phaseTitle.textContent = 'STEP 2 • PLOT CYAN TRACK';
      this.phaseSub.textContent =
        s.cyanPoints.length === 0
          ? `${verb} 2 grid points on Bravo's line.`
          : `${verb} a 2nd point to lock Bravo's line.`;
    } else {
      this.phaseTitle.textContent = 'STEP 3 • DISPATCH CHOPPER';
      this.phaseSub.textContent = `${verb} the (x, y) intersection — or flag a special route below.`;
    }

    // Vessel Amber card
    this.eqAmber.textContent = s.amberEquation;
    const amberDone = s.amberPoints.length === 2;
    this.btnAmber.classList.toggle('active', s.mode === 'amber');
    this.btnAmber.classList.toggle('plotted', amberDone);
    this.statusAmber.textContent = amberDone ? 'LOCKED' : s.mode === 'amber' ? 'PLOTTING' : 'PENDING';
    this.statusAmber.className = `vessel-status ${amberDone ? 'done' : s.mode === 'amber' ? 'plotting' : ''}`;
    this.ptsAmber.textContent = `Points: ${s.amberPoints[0] ? `(${s.amberPoints[0].x},${s.amberPoints[0].y})` : '--'} , ${s.amberPoints[1] ? `(${s.amberPoints[1].x},${s.amberPoints[1].y})` : '--'}`;

    // Vessel Cyan card
    this.eqCyan.textContent = s.cyanEquation;
    const cyanDone = s.cyanPoints.length === 2;
    this.btnCyan.classList.toggle('active', s.mode === 'cyan');
    this.btnCyan.classList.toggle('plotted', cyanDone);
    this.statusCyan.textContent = cyanDone ? 'LOCKED' : s.mode === 'cyan' ? 'PLOTTING' : 'PENDING';
    this.statusCyan.className = `vessel-status ${cyanDone ? 'done' : s.mode === 'cyan' ? 'plotting' : ''}`;
    this.ptsCyan.textContent = `Points: ${s.cyanPoints[0] ? `(${s.cyanPoints[0].x},${s.cyanPoints[0].y})` : '--'} , ${s.cyanPoints[1] ? `(${s.cyanPoints[1].x},${s.cyanPoints[1].y})` : '--'}`;

    // Special buttons highlight when ready
    const readyToDispatch = amberDone && cyanDone;
    this.btnNoSolution.classList.toggle('dispatch-ready', readyToDispatch);
    this.btnInfinite.classList.toggle('dispatch-ready', readyToDispatch);
    this.btnHint.classList.toggle('hint-active', s.hintActive);

    // Feedback box
    if (s.feedback) {
      this.feedbackBox.classList.remove('hidden');
      this.feedbackBox.className = s.feedback.kind === 'error' ? 'error' : s.feedback.kind === 'info' ? 'info' : '';
      this.feedbackBox.textContent = s.feedback.text;
    } else {
      this.feedbackBox.classList.add('hidden');
    }

    // Game Over / Victory Summary
    if (s.screen === 'gameover') {
      this.goKicker.textContent = s.victory ? 'CAMPAIGN COMPLETE' : 'SIGNAL LOST';
      this.goTitle.textContent = s.victory ? 'ALL RESCUES COMPLETE' : 'RADAR INTEGRITY DEPLETED';
      this.goSub.textContent = s.victory
        ? 'Every maritime intercept plotted with precision, Commander!'
        : 'Recalibrate your linear vectors and launch a new rescue sweep.';
      this.goScore.textContent = `${s.score}`;
      this.goBest.textContent = `${s.highScore}`;
      this.goRescues.textContent = `${s.rescuesCompleted} / ${s.missionCount}`;
      this.goStreak.textContent = `${s.bestStreak}`;
    }
  }
}
