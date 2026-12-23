import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { LoftScene } from './scenes/LoftScene';
import { GameHandle, GameStateSnapshot } from './types';

function bootGame(): void {
  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#5c3f24',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [BootScene, LoftScene],
  };

  const game = new Phaser.Game(config);

  const getLoft = (): LoftScene | null => {
    const s = game.scene.getScene('LoftScene');
    return s && s.scene.isActive() ? (s as LoftScene) : null;
  };

  const handle: GameHandle = {
    get state(): GameStateSnapshot {
      const loft = getLoft();
      if (!loft) {
        return {
          screen: 'title',
          orderId: 1,
          orderName: 'Harbor Jib',
          phase: 'slice',
          score: 0,
          profit: 0,
          boltRemaining: 180,
          fabricWaste: 0,
          orderWaste: 0,
          accuracyPct: 100,
          lives: 6,
          player: { x: 0, y: 0 },
          completedOrders: 0,
        };
      }
      return loft.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = 1000 / 60;
      for (let i = 0; i < steps; i++) {
        game.step(performance.now() + i * dt, dt);
      }
    },
    pause() {
      game.scene.pause('LoftScene');
    },
    resume() {
      game.scene.resume('LoftScene');
    },
    startOrder(orderId: number) {
      const loft = getLoft();
      if (loft) {
        loft.startPlayFromTitle();
        loft.loadOrder(orderId);
      }
    },
    performContextAction() {
      getLoft()?.performContextAction();
    },
    performAutoCleanSlice() {
      getLoft()?.performAutoCleanSlice();
    },
    performAutoSnap() {
      getLoft()?.performAutoSnap();
    },
  };

  window.game = handle;

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  });
}

if (document.fonts && document.fonts.ready) {
  document.fonts.ready.then(bootGame).catch(bootGame);
} else {
  bootGame();
}
