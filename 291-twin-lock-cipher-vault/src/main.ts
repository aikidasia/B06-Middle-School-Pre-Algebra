import Phaser from 'phaser';
import { VaultAudio } from './audio';
import { CipherController } from './gameController';
import { VaultScene } from './scenes/VaultScene';
import { CipherUI } from './ui/CipherUI';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  // Kick off audio asset preloading in background
  void VaultAudio.init();

  const gameRoot = document.getElementById('game-root');
  const uiRoot = document.getElementById('ui-root');
  if (!gameRoot || !uiRoot) return;

  const controller = new CipherController();
  const ui = new CipherUI(uiRoot, controller);

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#071419',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [VaultScene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Main simulation ticker aligned to rAF
  let lastTs = performance.now();
  const tick = (now: number) => {
    const dt = Math.min((now - lastTs) / 1000, 0.1);
    lastTs = now;
    controller.step(dt);
    ui.updateTimerDisplay();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  // Expose deterministic window.game handle for playtesting & debugging
  window.game = {
    get state() {
      return controller.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / 0.05));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        controller.step(dt);
      }
      ui.updateTimerDisplay();
    },
    pause() {
      controller.paused = true;
    },
    resume() {
      controller.paused = false;
    },
    startGame() {
      controller.startNewRun();
    },
    triggerSurge() {
      controller.triggerVoltageSurgeNow();
    },
  };
}

void bootstrap();
