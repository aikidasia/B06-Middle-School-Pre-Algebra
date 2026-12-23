import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { WorkshopScene } from './scenes/WorkshopScene';
import { workshopAudio } from './systems/audio';
import { SHIFT_CHALLENGES } from './data/challenges';
import { GameStateSnapshot, SaveData, TrussVerdict } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestCombo: 1,
};

async function bootstrap(): Promise<void> {
  // Wait for local OFL @font-face fonts so canvas text renders crisply
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Hydrate persistent records defensively
  const rawSave = await loadState<Partial<SaveData>>('truss_workshop_records', DEFAULT_SAVE);
  const saved: SaveData = {
    schemaVersion: 1,
    highScore: Number.isFinite(rawSave?.highScore) ? Number(rawSave.highScore) : 0,
    bestCombo: Number.isFinite(rawSave?.bestCombo) ? Math.max(1, Number(rawSave.bestCombo)) : 1,
  };

  // Start loading audio assets in parallel
  void workshopAudio.init();

  const scene = new WorkshopScene();
  scene.setInitialRecords(saved.highScore, saved.bestCombo);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#132438',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (ev) => {
    ev.preventDefault();
  });

  // DOM References
  const elContract = document.getElementById('hud-contract')!;
  const elScore = document.getElementById('hud-score')!;
  const elCombo = document.getElementById('hud-combo')!;
  const elHearts = document.getElementById('hud-hearts')!;
  const elContractTitle = document.getElementById('hud-contract-title')!;
  const elCue = document.getElementById('hud-cue')!;
  const elTremor = document.getElementById('tremor-alert')!;
  const elVerdictDock = document.getElementById('verdict-dock')!;
  const elFeedback = document.getElementById('feedback-banner')!;
  const elFeedbackHeading = document.getElementById('feedback-heading')!;
  const elFeedbackMath = document.getElementById('feedback-math')!;
  const btnNext = document.getElementById('btn-next') as HTMLButtonElement;

  const titleOverlay = document.getElementById('title-overlay')!;
  const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  const elTitleBest = document.getElementById('title-best')!;

  const endOverlay = document.getElementById('end-overlay')!;
  const elEndKicker = document.getElementById('end-kicker')!;
  const elEndTitle = document.getElementById('end-title')!;
  const elEndSubtitle = document.getElementById('end-subtitle')!;
  const elEndScore = document.getElementById('end-score')!;
  const elEndCombo = document.getElementById('end-combo')!;
  const elEndBest = document.getElementById('end-best')!;
  const btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;

  const helpOverlay = document.getElementById('help-overlay')!;
  const btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  const btnCloseHelp = document.getElementById('btn-close-help') as HTMLButtonElement;
  const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;

  elTitleBest.textContent = `BEST SCORE: ${saved.highScore}`;

  let latestState: GameStateSnapshot = scene.getStateSnapshot();

  const persistRecords = () => {
    const nextSave: SaveData = {
      schemaVersion: 1,
      highScore: Math.max(saved.highScore, latestState.highScore),
      bestCombo: Math.max(saved.bestCombo, latestState.bestCombo),
    };
    saved.highScore = nextSave.highScore;
    saved.bestCombo = nextSave.bestCombo;
    void saveState('truss_workshop_records', nextSave);
  };

  registerAutoSave(
    () => ({
      truss_workshop_records: {
        schemaVersion: 1,
        highScore: Math.max(saved.highScore, latestState.highScore),
        bestCombo: Math.max(saved.bestCombo, latestState.bestCombo),
      },
    }),
    { intervalMs: 12000 },
  );

  const syncHud = (st: GameStateSnapshot) => {
    latestState = st;
    elContract.textContent = `${Math.min(st.contractIndex + 1, st.totalContracts)} / ${st.totalContracts}`;
    elScore.textContent = String(st.score);

    const mult = st.combo >= 1 ? `x${st.combo}` : 'x1';
    elCombo.textContent = mult;
    elCombo.classList.toggle('hot', st.combo >= 3);

    const pips = elHearts.querySelectorAll('.heart-pip');
    pips.forEach((pip, idx) => {
      pip.classList.toggle('lost', idx >= st.lives);
    });

    const ch = SHIFT_CHALLENGES[st.contractIndex % SHIFT_CHALLENGES.length];
    elContractTitle.textContent = `${ch.spanCode} · ${ch.modeLabel}`;

    if (st.phase === 'pinning') {
      const rem = 3 - st.pinnedCount;
      elCue.textContent = isCoarsePointer
        ? `Tap or drag ${rem} more part${rem === 1 ? '' : 's'} onto the brass pins`
        : `Click or drag ${rem} more part${rem === 1 ? '' : 's'} onto the brass pins (keys 1-3)`;
    } else if (st.phase === 'animating_hinge') {
      elCue.textContent = 'Testing live geometric hinge mechanism...';
    } else if (st.phase === 'verdict') {
      elCue.textContent = 'Stamp your verdict: Unique, Many Triangles, or No Triangle?';
    } else if (st.phase === 'truck_test') {
      elCue.textContent = `Load-testing truss with ${ch.truckTons}-ton flatbed rig...`;
    } else {
      elCue.textContent = 'Review blueprint math and advance to next span';
    }

    elVerdictDock.classList.toggle('hidden', st.screen !== 'playing' || st.phase !== 'verdict');
    if (st.phase !== 'feedback') {
      elFeedback.classList.add('hidden');
    }

    titleOverlay.classList.toggle('hidden', st.screen !== 'title');
    endOverlay.classList.toggle('hidden', st.screen !== 'gameover' && st.screen !== 'victory');
    const hudLayer = document.getElementById('hud-layer');
    if (hudLayer) {
      hudLayer.style.visibility = st.screen === 'title' ? 'hidden' : 'visible';
    }

    if (window.game) {
      window.game.state = st;
    }
  };

  scene.bus.on('ready', () => {
    btnStart.disabled = false;
    btnStart.textContent = 'START WORKSHOP';
    syncHud(scene.getStateSnapshot());
  });

  scene.bus.on('stateChanged', (st) => {
    syncHud(st);
  });

  scene.bus.on('tremor', (active) => {
    elTremor.classList.toggle('visible', active);
  });

  scene.bus.on('feedback', (fb) => {
    elFeedback.classList.remove('hidden', 'ok', 'bad');
    elFeedback.classList.add(fb.correct ? 'ok' : 'bad');
    elFeedbackHeading.textContent = fb.heading;
    elFeedbackMath.textContent = fb.math;
    btnNext.textContent = fb.gameOver
      ? 'VIEW REPORT →'
      : fb.isLastContract
        ? 'FINISH SHIFT →'
        : 'NEXT SPAN →';
    persistRecords();
  });

  scene.bus.on('shiftEnded', (res) => {
    elEndKicker.textContent = res.victory ? 'MASTER BRIDGE APPRENTICE' : 'WORKSHOP INTEGRITY DEPLETED';
    elEndTitle.textContent = res.victory ? 'SHIFT COMPLETE!' : 'SHIFT ENDED';
    elEndSubtitle.textContent = res.victory
      ? 'All 10 bridge trusses tested under Triangle Inequality & Congruence rules!'
      : 'Review a + b > c and Unique vs. Multiple triangle rules, then try another shift.';
    elEndScore.textContent = String(res.score);
    elEndCombo.textContent = `x${res.bestCombo}`;
    elEndBest.textContent = String(res.highScore);
    elTitleBest.textContent = `BEST SCORE: ${res.highScore}`;
    persistRecords();
  });

  // Button listeners
  btnStart.addEventListener('click', () => {
    if (btnStart.disabled) return;
    scene.startNewShift();
  });

  btnRestart.addEventListener('click', () => {
    scene.startNewShift();
  });

  btnNext.addEventListener('click', () => {
    scene.nextContract();
  });

  document.querySelectorAll<HTMLButtonElement>('.verdict-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const verdict = btn.dataset.verdict as TrussVerdict | undefined;
      if (verdict) {
        scene.submitVerdict(verdict);
      }
    });
  });

  btnHelp.addEventListener('click', () => {
    workshopAudio.playSfx('ui_click');
    helpOverlay.classList.remove('hidden');
  });

  btnCloseHelp.addEventListener('click', () => {
    workshopAudio.playSfx('ui_click');
    helpOverlay.classList.add('hidden');
  });

  const syncMuteLabel = () => {
    btnMute.textContent = workshopAudio.isMuted() ? 'SFX OFF' : 'SFX ON';
  };
  syncMuteLabel();
  btnMute.addEventListener('click', () => {
    workshopAudio.toggleMute();
    syncMuteLabel();
  });

  // Keyboard shortcuts for crisp desktop play
  window.addEventListener('keydown', (e) => {
    if (!helpOverlay.classList.contains('hidden')) {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        helpOverlay.classList.add('hidden');
      }
      return;
    }

    if (latestState.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      if (!btnStart.disabled) scene.startNewShift();
      return;
    }

    if ((latestState.screen === 'gameover' || latestState.screen === 'victory') && (e.key === 'Enter' || e.key === ' ')) {
      scene.startNewShift();
      return;
    }

    if (latestState.screen !== 'playing') return;

    if (latestState.phase === 'pinning') {
      if (e.key === '1') scene.pinPart(0);
      else if (e.key === '2') scene.pinPart(1);
      else if (e.key === '3') scene.pinPart(2);
      else if (e.key === ' ') scene.pinNextPart();
    } else if (latestState.phase === 'verdict') {
      if (e.key === '1' || e.key.toLowerCase() === 'q') scene.submitVerdict('unique');
      else if (e.key === '2' || e.key.toLowerCase() === 'w') scene.submitVerdict('multiple');
      else if (e.key === '3' || e.key.toLowerCase() === 'e') scene.submitVerdict('impossible');
    } else if (latestState.phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) {
      scene.nextContract();
    }
  });

  // Expose deterministic window.game handle for pf-inspect / pf-playtest
  window.game = {
    state: scene.getStateSnapshot(),
    sim(seconds: number) {
      scene.stepSimulation(seconds);
    },
    pause() {
      game.scene.pause('WorkshopScene');
    },
    resume() {
      game.scene.resume('WorkshopScene');
    },
    startGame() {
      scene.startNewShift();
    },
    pinNextPart() {
      return scene.pinNextPart();
    },
    submitVerdict(verdict: TrussVerdict) {
      scene.submitVerdict(verdict);
    },
    nextContract() {
      scene.nextContract();
    },
  };
}

void bootstrap();
