import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import type { GameStateSnapshot } from './types';

interface SavedStats {
  highScore: number;
}

const SAVE_KEY = 'dilation_projector_lab_v1';

async function bootstrap(): Promise<void> {
  // Ensure offline @font-face fonts are ready before Canvas/Phaser draws text
  try {
    await document.fonts.ready;
  } catch {
    // Continue if font loading API unavailable
  }

  const audio = new LabAudio();
  void audio.preload();

  const saved = await loadState<SavedStats>(SAVE_KEY, { highScore: 0 });
  let highScore = saved?.highScore ?? 0;

  // DOM elements
  const hudBar = document.getElementById('hud-bar')!;
  const hudScore = document.getElementById('hud-score')!;
  const hudStreak = document.getElementById('hud-streak')!;
  const hudSlide = document.getElementById('hud-slide')!;
  const hudTimer = document.getElementById('hud-timer')!;
  const muteBtn = document.getElementById('mute-btn')!;

  const titleModal = document.getElementById('title-modal')!;
  const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  const titleHint = document.getElementById('title-controls-hint')!;

  const gameoverModal = document.getElementById('gameover-modal')!;
  const restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;
  const sumScore = document.getElementById('sum-score')!;
  const sumAlignments = document.getElementById('sum-alignments')!;
  const sumAccuracy = document.getElementById('sum-accuracy')!;
  const sumBest = document.getElementById('sum-best')!;
  const gameoverNote = document.getElementById('gameover-note')!;

  // Device-aware control prompt
  if (window.matchMedia?.('(pointer: coarse)').matches) {
    titleHint.textContent = 'Tap or drag the brass lens rail to pick k • Tap FIRE RAYS to project';
  }

  const syncMuteLabel = (): void => {
    muteBtn.textContent = audio.isMuted() ? 'SFX OFF' : 'SFX ON';
  };
  syncMuteLabel();

  const updateHud = (snap: GameStateSnapshot): void => {
    hudScore.textContent = String(snap.score);
    hudStreak.textContent = `${snap.streak}×`;
    hudSlide.textContent = `${snap.slideIndex} · T${snap.tier}`;
    const sec = Math.max(0, Math.ceil(snap.timeLeft));
    hudTimer.textContent = `${sec}s`;
    hudTimer.classList.toggle('danger', sec <= 15);

    if (window.game) {
      window.game.state = snap;
    }
  };

  const showGameOver = (snap: GameStateSnapshot): void => {
    hudBar.classList.add('hidden');
    gameoverModal.classList.remove('hidden');

    if (snap.score > highScore) {
      highScore = snap.score;
      void saveState<SavedStats>(SAVE_KEY, { highScore });
    }
    labScene.setHighScore(highScore);

    const acc = snap.attempts > 0 ? Math.round((snap.alignments / snap.attempts) * 100) : 0;
    sumScore.textContent = String(snap.score);
    sumAlignments.textContent = String(snap.alignments);
    sumAccuracy.textContent = `${acc}%`;
    sumBest.textContent = String(highScore);

    if (snap.alignments >= 8) {
      gameoverNote.textContent = 'Master Projectionist! Precision dilations across all slide tiers.';
    } else if (snap.alignments >= 4) {
      gameoverNote.textContent = 'Great optical calibration! Your origin rays locked cleanly onto target frames.';
    } else {
      gameoverNote.textContent = 'Keep practicing (x, y) → (k·x, k·y) to lock onto every similar figure.';
    }
  };

  const labScene = new LabScene();
  labScene.configure(
    audio,
    {
      onReady: () => {
        startBtn.disabled = false;
      },
      onStateChange: updateHud,
      onGameOver: showGameOver,
    },
    highScore
  );

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#14171c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [labScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    labScene.setPaused(true);
  });
  game.canvas?.addEventListener('webglcontextrestored', () => {
    labScene.setPaused(false);
  });

  const beginSession = (): void => {
    titleModal.classList.add('hidden');
    gameoverModal.classList.add('hidden');
    hudBar.classList.remove('hidden');
    labScene.startGame();
  };

  startBtn.addEventListener('click', beginSession);
  restartBtn.addEventListener('click', beginSession);

  muteBtn.addEventListener('click', () => {
    audio.unlockAndStartBgm();
    audio.toggleMute();
    syncMuteLabel();
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyM') {
      audio.toggleMute();
      syncMuteLabel();
    }
  });

  // Expose typed window.game handle for deterministic testing & inspection
  window.game = {
    state: labScene.getSnapshot(),
    sim: (seconds: number) => {
      labScene.sim(seconds);
      if (window.game) {
        window.game.state = labScene.getSnapshot();
      }
    },
    pause: () => labScene.setPaused(true),
    resume: () => labScene.setPaused(false),
    start: beginSession,
    selectK: (k: number) => labScene.selectScaleFactor(k),
    fire: () => labScene.fireProjector(),
  };
}

void bootstrap();
