import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { SaveProgress } from './types';
import { SoundController } from './audio/SoundController';
import { WorkbenchScene } from './scenes/WorkbenchScene';
import { WorkbenchUI } from './ui/WorkbenchUI';

const DEFAULT_SAVE: SaveProgress = {
  schemaVersion: 1,
  bestStars: 0,
  highestShift: 1,
  royalCommissionsCompleted: 0,
  unlockedPigments: ['indigo', 'saffron'],
};

async function bootstrap(): Promise<void> {
  // Ensure offline OFL fonts are ready before drawing Canvas text
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed gracefully if font readiness rejects
    }
  }

  const progress: SaveProgress = {
    ...DEFAULT_SAVE,
    unlockedPigments: [...DEFAULT_SAVE.unlockedPigments],
  };

  void loadState<Partial<SaveProgress>>('ratio_alchemy_save', DEFAULT_SAVE).then((savedRaw) => {
    if (!savedRaw || typeof savedRaw !== 'object') return;
    if (Number.isFinite(savedRaw.bestStars)) {
      progress.bestStars = Math.max(progress.bestStars, Number(savedRaw.bestStars));
    }
    if (Number.isFinite(savedRaw.highestShift)) {
      progress.highestShift = Math.max(progress.highestShift, Number(savedRaw.highestShift));
    }
    if (Number.isFinite(savedRaw.royalCommissionsCompleted)) {
      progress.royalCommissionsCompleted = Math.max(
        progress.royalCommissionsCompleted,
        Number(savedRaw.royalCommissionsCompleted),
      );
    }
    if (Array.isArray(savedRaw.unlockedPigments)) {
      progress.unlockedPigments = Array.from(
        new Set([...progress.unlockedPigments, ...savedRaw.unlockedPigments]),
      );
    }
  });

  const soundCtrl = new SoundController();
  void soundCtrl.preload();

  const workbenchScene = new WorkbenchScene();

  const ui = new WorkbenchUI(soundCtrl, {
    onStart: () => workbenchScene.startGame(progress.highestShift),
    onAdjust: (which, delta) => workbenchScene.adjustAmount(which, delta),
    onScale: (factor) => workbenchScene.applyScaleFactor(factor),
    onPour: () => workbenchScene.triggerPour(),
    onRinse: () => workbenchScene.triggerRinse(),
    onNextOrder: () => workbenchScene.advanceOrder(),
    onAcceptRoyal: () => workbenchScene.beginRoyalCommission(),
    onNextShift: () => workbenchScene.beginNextShift(),
  });

  workbenchScene.configure(soundCtrl, {
    onReady: () => {
      ui.markReady();
    },
    onStateChange: (snapshot, order, evaluation) => {
      ui.sync(snapshot, order, evaluation);
    },
    onRoyalPrompt: (shiftNumber, royalOrder) => {
      ui.showRoyalCommissionModal(shiftNumber, royalOrder);
    },
    onShiftComplete: (shiftNumber, starsEarned, unlockedPigment, completedRoyal) => {
      if (completedRoyal) {
        progress.royalCommissionsCompleted += 1;
      }
      ui.showShiftCompleteModal(shiftNumber, starsEarned, unlockedPigment, completedRoyal);
    },
    onSaveProgress: (patch) => {
      if (patch.bestStars !== undefined) {
        progress.bestStars = Math.max(progress.bestStars, patch.bestStars);
      }
      if (patch.highestShift !== undefined) {
        progress.highestShift = Math.max(progress.highestShift, patch.highestShift);
      }
      if (patch.unlockedPigments) {
        progress.unlockedPigments = Array.from(
          new Set([...progress.unlockedPigments, ...patch.unlockedPigments]),
        );
      }
      void saveState('ratio_alchemy_save', progress);
    },
  });

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#2c190e',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scene: [workbenchScene],
  });

  // Handle WebGL context loss gracefully
  game.canvas?.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
  });

  // Register periodic & tab-close autosave
  registerAutoSave(() => ({ ratio_alchemy_save: progress }), {
    intervalMs: 15000,
  });

  // Expose deterministic window.game handle for playtesting & debugging
  window.game = {
    get state() {
      return workbenchScene.getStateSnapshot();
    },
    sim(seconds: number) {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        workbenchScene.stepSimulation(dt);
      }
    },
    pause() {
      game.scene.pause('WorkbenchScene');
    },
    resume() {
      game.scene.resume('WorkbenchScene');
    },
    setAmounts(a: number, b: number) {
      workbenchScene.setAmounts(a, b);
    },
    pour() {
      workbenchScene.triggerPour();
    },
    rinse() {
      workbenchScene.triggerRinse();
    },
    nextOrder() {
      workbenchScene.advanceOrder();
    },
    startGame() {
      workbenchScene.startGame(progress.highestShift);
    },
  };
}

void bootstrap();
