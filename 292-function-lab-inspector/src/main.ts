import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import { SaveRecords, ShiftSummary } from './types';

const DEFAULT_RECORDS: SaveRecords = {
  highScore: 0,
  bestStreak: 0,
};

async function boot(): Promise<void> {
  // Wait for offline ChakraPetch & SpaceMono fonts before drawing canvas text
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 1200)),
    ]);
  }

  const audio = new LabAudio();
  void audio.preload();

  const saved = await loadState<SaveRecords>('function_lab_records', DEFAULT_RECORDS);
  let highScore = Number.isFinite(saved?.highScore) ? saved.highScore : 0;
  let bestStreak = Number.isFinite(saved?.bestStreak) ? saved.bestStreak : 0;

  const titleOverlay = document.getElementById('title-overlay')!;
  const gameoverOverlay = document.getElementById('gameover-overlay')!;
  const startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  const restartBtn = document.getElementById('restart-btn') as HTMLButtonElement;
  const controlsHint = document.getElementById('controls-hint');

  const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  if (isCoarse && controlsHint) {
    controlsHint.textContent = 'Drag across graph to sweep scanner · Tap FUNCTION or NON-FUNCTION to stamp';
  }

  const labScene = new LabScene();

  const startShift = () => {
    titleOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    labScene.startNewShift();
  };

  labScene.configure({
    audio,
    getHighScore: () => highScore,
    onScoreUpdate: (score, streak) => {
      let dirty = false;
      if (score > highScore) {
        highScore = score;
        dirty = true;
      }
      if (streak > bestStreak) {
        bestStreak = streak;
        dirty = true;
      }
      if (dirty) {
        void saveState('function_lab_records', { highScore, bestStreak });
      }
    },
    onGameOver: (summary: ShiftSummary) => {
      if (summary.score > highScore) highScore = summary.score;
      if (summary.bestStreak > bestStreak) bestStreak = summary.bestStreak;
      void saveState('function_lab_records', { highScore, bestStreak });

      const elScore = document.getElementById('stat-score');
      const elBest = document.getElementById('stat-best');
      const elUnits = document.getElementById('stat-units');
      const elStreak = document.getElementById('stat-streak');
      const elTier = document.getElementById('gameover-tier');
      if (elScore) elScore.textContent = String(summary.score);
      if (elBest) elBest.textContent = String(highScore);
      if (elUnits) elUnits.textContent = `${summary.certifiedCount} / ${summary.totalInspected}`;
      if (elStreak) elStreak.textContent = String(summary.bestStreak);
      if (elTier) elTier.textContent = `Workbench Tier Reached: ${summary.tierName}`;

      gameoverOverlay.classList.remove('hidden');
    },
    onReady: () => {
      startBtn.disabled = false;
    },
  });

  startBtn.addEventListener('click', () => startShift());
  restartBtn.addEventListener('click', () => startShift());

  // Allow Enter or Space on title/gameover screens to start immediately
  window.addEventListener('keydown', (evt) => {
    if (evt.code !== 'Enter' && evt.code !== 'Space') return;
    const titleVisible = !titleOverlay.classList.contains('hidden');
    const overVisible = !gameoverOverlay.classList.contains('hidden');
    if (titleVisible && !startBtn.disabled) {
      evt.preventDefault();
      startShift();
    } else if (overVisible) {
      evt.preventDefault();
      startShift();
    }
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    backgroundColor: '#070d16',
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
  game.events.once(Phaser.Core.Events.READY, () => {
    game.canvas?.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });
  });

  // Expose typed window.game handle for deterministic testing & debugging
  window.game = {
    get state() {
      return labScene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        labScene.stepSimulation(dt);
      }
    },
    pause() {
      labScene.setPaused(true);
    },
    resume() {
      labScene.setPaused(false);
    },
    startGame() {
      startShift();
    },
    stamp(choiceIsFunction: boolean) {
      labScene.stampUnit(choiceIsFunction);
    },
    setScannerX(gridX: number) {
      labScene.setScannerX(gridX);
    },
  };
}

void boot();
