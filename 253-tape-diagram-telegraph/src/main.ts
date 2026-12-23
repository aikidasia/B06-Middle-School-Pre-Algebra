import Phaser from 'phaser';
import { TelegraphAudio } from './audio';
import { DispatchScene } from './scenes/DispatchScene';
import { bindAutoSave, loadProgress } from './storage';
import { TelegraphController } from './ui';

async function bootstrap(): Promise<void> {
  // Wait for bundled offline OFL fonts before rendering canvas text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading errors
    }
  }

  const audio = new TelegraphAudio();
  const [save] = await Promise.all([loadProgress(), audio.preload()]);

  const dispatchScene = new DispatchScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0e2034',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [dispatchScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const controller = new TelegraphController(dispatchScene, audio, save);

  bindAutoSave(() => controller.getSaveSnapshot());

  // Poll hardware gamepad on animation frames
  const pollLoop = () => {
    controller.pollGamepad();
    requestAnimationFrame(pollLoop);
  };
  requestAnimationFrame(pollLoop);

  // Register deterministic window.game handle for playtesting and inspection
  window.game = {
    get state() {
      return controller.state;
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        dispatchScene.stepSim(dt);
      }
    },
    pause() {
      game.scene.pause('DispatchScene');
    },
    resume() {
      game.scene.resume('DispatchScene');
    },
    setBoard(passBoxes: number, freightBoxes: number, perBoxValue: number) {
      controller.setBoard(passBoxes, freightBoxes, perBoxValue);
    },
    stamp() {
      return controller.stamp();
    },
    loadLevel(index: number) {
      controller.loadLevel(index);
    },
    startGame() {
      controller.startGame();
    },
  };
}

void bootstrap();
