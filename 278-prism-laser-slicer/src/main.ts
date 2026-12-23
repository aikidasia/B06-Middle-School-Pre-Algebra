import * as THREE from 'three';
import { StudioScene } from './scene/studioScene';
import { StudioAudio } from './game/audio';
import { GameController } from './game/controller';
import { StudioHud } from './ui/hud';

async function boot(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const hudRoot = document.getElementById('hud-root');
  if (!canvas || !hudRoot) {
    throw new Error('Missing #game-canvas or #hud-root');
  }

  const studioScene = new StudioScene(canvas);
  const audio = new StudioAudio();
  const controller = new GameController(studioScene, audio);
  const hud = new StudioHud(hudRoot, controller);

  // Handle WebGL context loss gracefully
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    controller.pause();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    controller.resume();
  });

  const handleResize = () => {
    studioScene.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', handleResize);
  handleResize();

  // Expose deterministic window.game handle for playtesting & inspection
  window.game = {
    get state() {
      return controller.getDebugState();
    },
    sim(seconds: number) {
      const step = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / step));
      for (let i = 0; i < steps; i++) {
        controller.step(step);
      }
      studioScene.render();
    },
    pause() {
      controller.pause();
    },
    resume() {
      controller.resume();
    },
    startMode(mode) {
      controller.startMode(mode);
    },
    setPlane(partial) {
      controller.setPlane(partial, false);
    },
    selectPrediction(shape) {
      controller.selectPrediction(shape);
    },
    fireLaser() {
      controller.fireLaser();
    },
    nextStep() {
      controller.nextStep();
    },
    alignToTarget() {
      controller.alignToTarget();
    },
  };

  // Load GLB models, wait for fonts, and warm up WebGL2 + bloom shaders before unlocking Start CTA
  await Promise.all([
    document.fonts.ready.catch(() => undefined),
    studioScene.loadModelsAndWarmup(),
  ]);
  hud.markReady();
  controller.emitHud();

  const timer = new THREE.Timer();
  const loop = (now: number) => {
    requestAnimationFrame(loop);
    timer.update(now);
    const dt = Math.min(timer.getDelta(), 0.05);
    controller.step(dt);
    studioScene.render();
  };
  requestAnimationFrame(loop);
}

void boot();
