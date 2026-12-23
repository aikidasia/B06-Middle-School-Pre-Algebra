import EventEmitter from 'eventemitter3';
import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { SoundBank } from './audio/soundBank';
import { EngineScene } from './scenes/EngineScene';
import type { GameStateSnapshot, RuleType } from './types';
import { type BannerSpec, HudController } from './ui/hudController';

interface SavedEngineParts {
  unlockedParts: string[];
  installedParts: string[];
}

const STORAGE_KEY = 'quantum_exponent_engine_parts_v1';

async function bootstrap(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font load errors
    }
  }

  const bus = new EventEmitter();
  const soundBank = new SoundBank();
  const hud = new HudController(bus);
  const saved = await loadState<SavedEngineParts>(STORAGE_KEY, {
    unlockedParts: [],
    installedParts: [],
  });

  // Preload audio in background
  void soundBank.preload();

  const engineScene = new EngineScene();
  engineScene.configure(bus, soundBank, saved);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-root',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#0b111b',
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: '100%',
      height: '100%',
    },
    scene: [engineScene],
  });

  // Handle WebGL context loss gracefully
  game.events.once('ready', () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  // Wire HUD <-> Scene events
  bus.on('scene:ready', () => {
    hud.setReady();
    hud.syncState(engineScene.getSnapshot());
  });

  bus.on('state:update', (snap: GameStateSnapshot) => {
    hud.syncState(snap);
    if (window.game) {
      window.game.state = snap;
    }
  });

  bus.on('scene:banner', (spec: BannerSpec) => {
    hud.showBanner(spec);
  });

  bus.on('scene:openBay', () => {
    document.getElementById('btn-bay')?.click();
  });

  bus.on('scene:saveParts', (parts: SavedEngineParts) => {
    void saveState(STORAGE_KEY, parts);
  });

  bus.on('ui:start', () => {
    engineScene.startGame();
  });

  bus.on('ui:rule', (rule: RuleType) => {
    engineScene.applyRule(rule);
  });

  bus.on('ui:clue', () => {
    engineScene.useExpandedClue();
  });

  bus.on('ui:hint', () => {
    engineScene.useBlueprintHint();
  });

  bus.on('ui:spark', () => {
    engineScene.useQuantumSpark();
  });

  bus.on('ui:togglePart', (partId: string) => {
    engineScene.toggleCustomPart(partId);
  });

  bus.on('ui:mute', () => {
    soundBank.toggleMute();
    hud.syncState(engineScene.getSnapshot());
  });

  bus.on('ui:click', () => {
    soundBank.play('ui_click');
  });

  // Expose deterministic window.game handle for playtesting
  window.game = {
    state: engineScene.getSnapshot(),
    sim(seconds: number): void {
      const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
      const dt = seconds / steps;
      for (let i = 0; i < steps; i++) {
        engineScene.stepSimulation(dt);
      }
      const snap = engineScene.getSnapshot();
      this.state = snap;
      hud.syncState(snap);
    },
    pause(): void {
      engineScene.setPaused(true);
    },
    resume(): void {
      engineScene.setPaused(false);
    },
    applyRule(rule: RuleType): void {
      engineScene.applyRule(rule);
    },
    startGame(): void {
      engineScene.startGame();
    },
  };
}

void bootstrap();
