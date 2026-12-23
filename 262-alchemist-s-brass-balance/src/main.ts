import Phaser from 'phaser';
import { ApothecaryScene } from './scenes/ApothecaryScene';
import { GameHandle } from './types';

function boot(): void {
  const parent = document.getElementById('game-root')!;
  const scene = new ApothecaryScene();

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#1a0f09',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Expose deterministic window.game handle for playtesting & inspection
  const handle: GameHandle = {
    get state() {
      return scene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        scene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('ApothecaryScene');
    },
    resume() {
      game.scene.resume('ApothecaryScene');
    },
    startGame() {
      scene.startGame();
    },
    applySubtract(amount: number) {
      scene.applySubtract(amount);
    },
    applyDivide(divisor: number) {
      scene.applyDivide(divisor);
    },
    triggerOneSideMistake(side: 'left' | 'right') {
      scene.handleSingleItemTap(side, 'weight', 1);
    },
  };

  window.game = handle;
}

// Wait for local offline fonts before initializing Phaser text objects
if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(boot).catch(boot);
} else {
  boot();
}
