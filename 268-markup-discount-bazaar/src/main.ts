import Phaser from 'phaser';
import { boutiqueAudio } from './audio';
import { gameStore } from './engine/gameStore';
import { BoutiqueScene } from './scenes/BoutiqueScene';
import { BoutiqueHUD } from './ui/BoutiqueHUD';

async function boot(): Promise<void> {
  // Wait for curated offline OFL fonts before rendering
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Ignore font load rejections
    }
  }

  await gameStore.hydrateRecords();

  const container = document.getElementById('game-container');
  const uiRoot = document.getElementById('ui-root');
  if (!container || !uiRoot) return;

  const scene = new BoutiqueScene();

  const phaserGame = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#2b150d',
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  phaserGame.events.once('ready', () => {
    const canvas = phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Unlock audio cleanly on first user gesture anywhere
  const unlockOnce = () => {
    void boutiqueAudio.initOnGesture();
    window.removeEventListener('pointerdown', unlockOnce);
    window.removeEventListener('keydown', unlockOnce);
  };
  window.addEventListener('pointerdown', unlockOnce, { passive: true });
  window.addEventListener('keydown', unlockOnce, { passive: true });

  // Mount diegetic Boutique HUD
  new BoutiqueHUD(uiRoot);

  // Basic hardware gamepad polling for Start / Ring Up / Next
  let prevButtons: boolean[] = [];
  const pollGamepad = () => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads && pads[0];
    if (pad) {
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const bPressed = Boolean(pad.buttons[1]?.pressed);
      const xPressed = Boolean(pad.buttons[2]?.pressed);
      if (aPressed && !prevButtons[0]) {
        if (gameStore.screen === 'title' || gameStore.screen === 'victory' || gameStore.screen === 'gameover') {
          gameStore.startNewGame();
        } else if (gameStore.screen === 'day_summary') {
          gameStore.startNextDay();
        } else if (gameStore.feedback) {
          gameStore.advanceAfterFeedback();
        } else {
          gameStore.ringUp();
        }
      }
      if (xPressed && !prevButtons[2] && gameStore.screen === 'playing' && !gameStore.feedback) {
        gameStore.syncFlipperToTape();
      }
      if (bPressed && !prevButtons[1] && gameStore.screen === 'playing' && !gameStore.feedback) {
        gameStore.clearChain();
      }
      prevButtons = [aPressed, bPressed, xPressed];
    }
    requestAnimationFrame(pollGamepad);
  };
  requestAnimationFrame(pollGamepad);

  // Expose deterministic window.game handle for inspection & playtesting
  window.game = {
    get state() {
      return gameStore.getSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      const activeScene = phaserGame.scene.getScene('BoutiqueScene') as BoutiqueScene | null;
      for (let i = 0; i < steps; i++) {
        activeScene?.stepSimulation(dt);
      }
    },
    pause() {
      phaserGame.loop.sleep();
    },
    resume() {
      phaserGame.loop.wake();
    },
    startGame() {
      gameStore.startNewGame();
    },
    selectCard(multiplier: number) {
      return gameStore.selectCardByMultiplier(multiplier);
    },
    syncFlipper() {
      gameStore.syncFlipperToTape();
    },
    ringUp() {
      gameStore.ringUp();
    },
    nextCustomer() {
      gameStore.advanceAfterFeedback();
    },
  };
}

void boot();
