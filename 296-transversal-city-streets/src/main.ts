import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { CityRenderer } from './renderer';
import { CityAudio } from './sfx';
import { CitySimulation } from './simulation';
import type { AngleRuleId, GameHandle, PersistedProgress } from './types';
import { CityUI } from './ui';

const SAVE_KEY = 'transversal_city_progress_v1';

async function bootstrap(): Promise<void> {
  // Wait for local OFL fonts so Canvas 2D labels render crisply
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
  const renderer = new CityRenderer(canvas);
  const sim = new CitySimulation();
  const audio = new CityAudio();

  const persistProgress = (): void => {
    void saveState<PersistedProgress>(SAVE_KEY, sim.progress);
  };

  const ui = new CityUI(sim, audio, persistProgress);

  sim.onStateChange = () => ui.sync();
  sim.onDistrictCleared = () => {
    persistProgress();
    ui.sync();
  };

  // Load audio & saved progress asynchronously without blocking first frame
  void audio.preload();
  void loadState<PersistedProgress>(SAVE_KEY, {
    unlockedDistrict: 0,
    clearedDistricts: [],
    bestScore: 0,
  }).then((saved) => {
    sim.hydrateProgress(saved);
  });

  // Responsive canvas sizing
  const onResize = () => renderer.resize();
  window.addEventListener('resize', onResize);
  onResize();

  // Direct Canvas pointer interactions (click / tap angle arcs)
  canvas.addEventListener('pointermove', (e) => {
    if (sim.screen !== 'playing') {
      sim.hoveredChallengeId = null;
      canvas.style.cursor = 'default';
      return;
    }
    const hit = renderer.hitTestChallenge(sim, e.clientX, e.clientY);
    sim.hoveredChallengeId = hit?.id ?? null;
    canvas.style.cursor = hit ? 'pointer' : 'crosshair';
  });

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlockAndStartBgm();
    if (sim.screen !== 'playing') return;
    const hit = renderer.hitTestChallenge(sim, e.clientX, e.clientY);
    if (hit) {
      audio.playSelect();
      sim.selectChallenge(hit.id);
    }
  });

  // Expose typed window.game handle for deterministic inspection & automated playtesting
  const gameHandle: GameHandle = {
    get state() {
      return sim.getPublicState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        sim.step(dt);
      }
      renderer.render(sim, ui.isDockVisible);
    },
    pause() {
      sim.paused = true;
    },
    resume() {
      sim.paused = false;
    },
    selectDistrict(index: number) {
      sim.startPlay(index);
      renderer.render(sim, ui.isDockVisible);
    },
    selectChallenge(id: string) {
      sim.selectChallenge(id);
      renderer.render(sim, ui.isDockVisible);
    },
    submitCalibration(rule: AngleRuleId, value: number) {
      const res = sim.submitCalibration(rule, value);
      renderer.render(sim, ui.isDockVisible);
      return res.ok;
    },
    clearJam(id: string) {
      sim.clearJam(id);
      renderer.render(sim, ui.isDockVisible);
    },
  };
  window.game = gameHandle;

  // Main animation loop
  let lastTime = performance.now();
  const loop = (now: number) => {
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    sim.step(dt);
    renderer.render(sim, ui.isDockVisible);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

void bootstrap();
