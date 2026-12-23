import Phaser from 'phaser';
import { RadarScene } from './scenes/RadarScene';
import { UIController } from './ui';
import { RadarAudio } from './audio';
import { loadRecords } from './storage';
import { GameHandle } from './types';

async function boot(): Promise<void> {
  // Wait for local offline fonts to load before creating Phaser canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font load errors
    }
  }

  const audio = new RadarAudio();
  const records = await loadRecords();
  // Fire audio preload in background so boot is instant
  void audio.init();

  const radarScene = new RadarScene();
  radarScene.configure(audio, records.highScore, records.bestStreak);

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'phaser-container',
    backgroundColor: '#040d18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [radarScene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (event) => {
        event.preventDefault();
      });
    }
  });

  const ui = new UIController(radarScene, audio);
  ui.render(radarScene.getStateSnapshot());

  // Expose deterministic window.game handle for playtesting & debugging
  const handle: GameHandle = {
    get state() {
      return radarScene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        radarScene.stepSim(dt);
      }
    },
    pause() {
      radarScene.setPaused(true);
    },
    resume() {
      radarScene.setPaused(false);
    },
    startMission() {
      radarScene.startNewGame();
    },
    plotGridPoint(x: number, y: number) {
      radarScene.handleGridTap({ x, y });
    },
    flagSpecial(type: 'no_solution' | 'infinite') {
      radarScene.flagSpecialCase(type);
    },
  };

  window.game = handle;
}

void boot();
