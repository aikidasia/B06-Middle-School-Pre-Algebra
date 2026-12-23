import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import { LabAudio } from './audio';
import { LabScene } from './scenes/LabScene';
import { LabUI } from './ui/LabUI';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const bus = new EventEmitter();
  const audio = new LabAudio();
  const scene = new LabScene();
  scene.setBus(bus);

  const uiRoot = document.getElementById('ui-overlay') as HTMLElement;
  const vignette = document.getElementById('alarm-vignette') as HTMLElement;
  const ui = new LabUI(uiRoot, vignette, bus, audio);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'phaser-container',
    backgroundColor: '#070d16',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    game.canvas?.addEventListener('webglcontextlost', (ev) => {
      ev.preventDefault();
    });
  });

  let paused = false;
  let lastTs = performance.now();

  const tickUiLoop = (ts: number) => {
    const dt = Math.min((ts - lastTs) / 1000, 0.05);
    lastTs = ts;
    if (!paused) {
      ui.tick(dt);
    }
    requestAnimationFrame(tickUiLoop);
  };
  requestAnimationFrame(tickUiLoop);

  window.game = {
    get state() {
      return ui.state;
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        ui.tick(dt);
        if (scene.scene?.isActive()) {
          scene.stepSimulation(dt);
        }
      }
    },
    pause() {
      paused = true;
      game.scene.pause('LabScene');
    },
    resume() {
      paused = false;
      game.scene.resume('LabScene');
    },
    startShift() {
      ui.startShift(false);
    },
    triggerPuzzleForTest() {
      ui.startPipePuzzle();
    },
  };
}

void bootstrap();
