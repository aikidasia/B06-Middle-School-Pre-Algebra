import Phaser from 'phaser';
import { ParkScene } from './scenes/ParkScene';
import type { CircleType, RayDir } from './types';

async function boot(): Promise<void> {
  // Wait for bundled OFL fonts before rendering canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => window.setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Proceed with fallback fonts
    }
  }

  const parkScene = new ParkScene();

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#10325c',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [parkScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Expose deterministic handle for automated testing & inspection
  window.game = {
    get state() {
      return parkScene.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        parkScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('ParkScene');
    },
    resume() {
      game.scene.resume('ParkScene');
    },
    setGate(boundary: number, circle: CircleType, ray: RayDir) {
      parkScene.setGateDirect(boundary, circle, ray);
    },
    lockGate() {
      parkScene.lockGate();
    },
    startGame() {
      parkScene.startGame();
    },
  };
}

boot();
