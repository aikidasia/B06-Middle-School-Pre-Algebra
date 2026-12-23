import Phaser from 'phaser';
import { RadarScene } from './scenes/RadarScene';
import { GameAudio } from './audio';
import { bindAutoSave, loadProgress, saveProgress } from './storage';
import { HudController } from './ui/HudController';

async function boot(): Promise<void> {
  // Ensure offline @font-face typography is loaded before rendering Canvas/WebGL text
  try {
    await document.fonts.ready;
  } catch {
    // Proceed cleanly if Font Loading API is unavailable
  }

  const audio = new GameAudio();
  const [saveData] = await Promise.all([loadProgress(), audio.init()]);

  const radarScene = new RadarScene();
  radarScene.configure(audio, saveData, (updated) => {
    void saveProgress(updated);
  });

  bindAutoSave(() => saveData);

  const hud = new HudController(radarScene, audio);
  void hud;

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#050c18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      pixelArt: false,
    },
    scene: [radarScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
      });
    }
  });

  // Expose typed window.game handle for deterministic playtesting & debugging
  window.game = {
    get state() {
      return radarScene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        radarScene.stepSimulation(dt);
      }
    },
    pause() {
      radarScene.setPaused(true);
    },
    resume() {
      radarScene.setPaused(false);
    },
    startGame() {
      radarScene.startGame();
    },
    snapLegs() {
      radarScene.snapLegs();
    },
    launch(charge: number) {
      radarScene.launchDrone(charge);
    },
    nextMission() {
      radarScene.advanceMission();
    },
  };
}

void boot();
