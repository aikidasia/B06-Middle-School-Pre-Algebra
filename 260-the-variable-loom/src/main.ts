import Phaser from 'phaser';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { LoomScene } from './loomScene';
import { SaveData } from './types';
import { WorkshopAudio, WorkshopUI } from './workshopUI';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  orderIndex: 0,
  coins: 0,
  thread: 100,
  streak: 0,
  bestStreak: 0,
  completedCount: 0,
};

function sanitizeSave(raw: Partial<SaveData> | null): SaveData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SAVE };
  return {
    schemaVersion: 1,
    orderIndex:
      Number.isFinite(raw.orderIndex) && (raw.orderIndex as number) >= 0
        ? Math.floor(raw.orderIndex as number)
        : 0,
    coins: Number.isFinite(raw.coins) && (raw.coins as number) >= 0 ? Math.floor(raw.coins as number) : 0,
    thread:
      Number.isFinite(raw.thread) && (raw.thread as number) > 0
        ? Math.min(120, Math.floor(raw.thread as number))
        : 100,
    streak:
      Number.isFinite(raw.streak) && (raw.streak as number) >= 0 ? Math.floor(raw.streak as number) : 0,
    bestStreak:
      Number.isFinite(raw.bestStreak) && (raw.bestStreak as number) >= 0
        ? Math.floor(raw.bestStreak as number)
        : 0,
    completedCount:
      Number.isFinite(raw.completedCount) && (raw.completedCount as number) >= 0
        ? Math.floor(raw.completedCount as number)
        : 0,
  };
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200)),
      ]);
    } catch {
      // Ignore font readiness timeout
    }
  }

  const audioMgr = createAudio({
    bgmVolume: 0.32,
    sfxVolume: 0.72,
    muteStorageKey: 'variable_loom_muted',
  });

  // Load audio assets in background
  audioMgr
    .load({
      bgm: 'assets/audio/workshop_bgm.mp3',
      tile_pickup: 'assets/audio/tile_pickup.wav',
      tile_snap: 'assets/audio/tile_snap.wav',
      tile_remove: 'assets/audio/tile_remove.wav',
      shuttle_whoosh: 'assets/audio/shuttle_whoosh.wav',
      weave_success: 'assets/audio/weave_success.wav',
      weave_fail: 'assets/audio/weave_fail.wav',
      recycle_rustle: 'assets/audio/recycle_rustle.wav',
      ui_click: 'assets/audio/ui_click.wav',
    })
    .catch(() => {
      // Non-fatal if audio fails in headless environments
    });

  let bgmStarted = false;
  const workshopAudio: WorkshopAudio = {
    unlock() {
      audioMgr.unlock();
    },
    playBgm() {
      if (bgmStarted) return;
      bgmStarted = true;
      audioMgr.playBgm('bgm', { loop: true, volume: 0.3, fadeMs: 600 });
    },
    playSfx(key: string) {
      audioMgr.playSfx(key, { jitter: 0.04, minGapMs: 45 });
    },
    toggleMute() {
      return audioMgr.toggleMute();
    },
    isMuted() {
      return audioMgr.isMuted();
    },
  };

  const savedRaw = await loadState<SaveData>('variable_loom_save', DEFAULT_SAVE);
  const initialSave = sanitizeSave(savedRaw);

  const loomScene = new LoomScene();
  loomScene.setShuttleCallback(() => {
    workshopAudio.playSfx('shuttle_whoosh');
  });

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#2a1910',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [loomScene],
  };

  const game = new Phaser.Game(config);

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  const ui = new WorkshopUI(loomScene, workshopAudio, initialSave, (data) => {
    saveState('variable_loom_save', data).catch(() => {});
  });

  registerAutoSave(() => ui.getSaveSnapshot(), {
    intervalMs: 12000,
    key: 'variable_loom_save',
  });

  // Expose deterministic window.game handle for playtesting
  window.game = {
    get state() {
      return ui.getRuntimeState();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        loomScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('LoomScene');
    },
    resume() {
      game.scene.resume('LoomScene');
    },
    startGame() {
      ui.startGame();
    },
  };
}

boot();
