import Phaser from 'phaser';
import { HarborScene } from './scenes/HarborScene';
import { OperationKind } from './types';

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const harborScene = new HarborScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b1929',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [harborScene],
  });

  // WebGL context loss safety
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  window.game = {
    get state() {
      return harborScene.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        harborScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('HarborScene');
    },
    resume() {
      game.scene.resume('HarborScene');
    },
    startGame() {
      harborScene.startGame();
    },
    applyOp(kind: OperationKind, value: number, bothSides?: boolean) {
      return harborScene.applyOpFromApi(kind, value, bothSides);
    },
    quickReset() {
      harborScene.quickReset();
    },
  };
}

void boot();
