import Phaser from 'phaser';
import { StudioAudio } from './audioManager';
import { DraftingScene } from './scenes/DraftingScene';
import { UIController } from './uiController';
import type { GameHandle } from './types';

async function bootstrap(): Promise<void> {
  // Ensure curated offline fonts are loaded before Phaser renders Canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load errors and proceed with fallback
    }
  }

  const audio = new StudioAudio();
  void audio.preload();

  const scene = new DraftingScene();
  scene.attachAudio(audio);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#3b2618',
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
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
      });
    }
  });

  new UIController(scene, audio);

  // Expose typed window.game handle for deterministic testing & debugging
  const handle: GameHandle = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      scene.sim(seconds);
    },
    pause() {
      game.scene.pause('DraftingScene');
    },
    resume() {
      game.scene.resume('DraftingScene');
    },
    startGame() {
      scene.startGame();
    },
    setDimensions(w: number, l: number) {
      scene.setDimensions(w, l);
    },
    lockDimensions() {
      scene.lockDimensions();
    },
    setPavingOrder(area: number) {
      scene.setPavingOrder(area);
    },
    deliverPaving() {
      scene.deliverPaving();
    },
    nextCommission() {
      scene.nextCommission();
    },
  };

  window.game = handle;
}

void bootstrap();
