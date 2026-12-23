import Phaser from 'phaser';
import { RefineryScene } from './scenes/RefineryScene';
import { BenchHUD } from './ui/BenchHUD';

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Proceed even if font readiness rejects
  }

  const scene = new RefineryScene();
  const hud = new BenchHUD();
  hud.bind(scene);

  scene.setListener({
    onStateChange: (snapshot, message, tone) => {
      hud.render(snapshot, message, tone);
    },
    onRecordsLoaded: (records) => {
      hud.setRecords(records);
    },
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#10151c',
    width: window.innerWidth,
    height: window.innerHeight,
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
      canvas.addEventListener('webglcontextlost', (ev) => {
        ev.preventDefault();
        scene.setPaused(true);
      });
      canvas.addEventListener('webglcontextrestored', () => {
        scene.setPaused(false);
      });
    }
  });

  // Expose deterministic window.game handle for playtesting and inspection
  window.game = {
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
      scene.setPaused(true);
    },
    resume() {
      scene.setPaused(false);
    },
    startGame() {
      scene.startGame();
    },
    restartGame() {
      scene.restartGame();
    },
    setCommonDen(den: number) {
      scene.setCommonDen(den);
    },
    invertValve() {
      scene.invertValve();
    },
    setQuotient(num: number, den: number) {
      scene.setQuotient(num, den);
    },
    triggerPour() {
      scene.triggerPour();
    },
    buyUpgrade() {
      return scene.buyUpgrade();
    },
  };
}

void boot();
