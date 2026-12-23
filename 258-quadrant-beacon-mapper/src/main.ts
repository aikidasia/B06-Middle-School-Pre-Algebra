import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { sound } from './audio';
import { HudController } from './hud';
import { StarChartScene } from './scenes/StarChartScene';
import type { SavedRecords } from './types';

const STORAGE_KEY = 'quadrant_beacon_mapper_records';
const DEFAULT_RECORDS: SavedRecords = { highScore: 0, bestAccuracy: 0 };

async function boot(): Promise<void> {
  // Wait for local @font-face fonts so Canvas/WebGL labels render cleanly
  try {
    await document.fonts.ready;
  } catch {
    // Fallback gracefully if fonts API is unavailable
  }

  // Kick off audio asset preloading (unlocks on first user gesture)
  void sound.preload();

  let records: SavedRecords = { ...DEFAULT_RECORDS };

  const scene = new StarChartScene();

  const hud = new HudController({
    onStart: () => scene.startSurvey(),
    onReplay: () => scene.startSurvey(),
    onToggleMute: () => sound.toggleMute(),
    onSelectDistance: (val) => {
      scene.answerDistance(val);
    },
  });

  scene.configure(hud, records, (updated) => {
    records = updated;
    hud.setRecords(records);
    void saveState(STORAGE_KEY, records);
  });

  // Hydrate saved records asynchronously so boot never stalls on host IPC
  void loadState<Partial<SavedRecords>>(STORAGE_KEY, DEFAULT_RECORDS).then((rawSaved) => {
    records = {
      highScore: Math.max(records.highScore, Number.isFinite(rawSaved?.highScore) ? Number(rawSaved.highScore) : 0),
      bestAccuracy: Math.max(records.bestAccuracy, Number.isFinite(rawSaved?.bestAccuracy) ? Number(rawSaved.bestAccuracy) : 0),
    };
    scene.configure(hud, records, (updated) => {
      records = updated;
      hud.setRecords(records);
      void saveState(STORAGE_KEY, records);
    });
    hud.setRecords(records);
  });

  registerAutoSave(() => ({ [STORAGE_KEY]: records }), { intervalMs: 15000 });

  const container = document.getElementById('game-container')!;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: container,
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0B132B',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.NO_CENTER,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  });

  // Expose deterministic window.game handle for automated playtests
  window.game = {
    get state() {
      return scene.getStateSnapshot();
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
    startSurvey() {
      scene.startSurvey();
    },
    plotCoord(x: number, y: number) {
      return scene.plotCoord(x, y);
    },
    answerDistance(val: number) {
      return scene.answerDistance(val);
    },
  };
}

void boot();
