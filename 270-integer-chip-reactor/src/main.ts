import Phaser from 'phaser';
import { ReactorAudio } from './audio';
import { HudController } from './hud';
import { ReactorScene } from './scenes/ReactorScene';
import type { GameHandle } from './types';

async function bootstrap(): Promise<void> {
  // Wait for offline @font-face ChakraPetch fonts before rendering canvas text
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }

  const audio = new ReactorAudio();
  void audio.init();

  const scene = new ReactorScene();
  scene.setAudio(audio);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game-container',
    backgroundColor: '#070d17',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      powerPreference: 'high-performance',
    },
    scene: [scene],
  });

  // Handle WebGL context loss gracefully
  game.events.once(Phaser.Core.Events.READY, () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  });

  const hud = new HudController(scene, audio);

  // Register deterministic window.game handle for playtesting & inspection
  const handle: GameHandle = {
    get state() {
      const t = scene.getTelemetry();
      const lvl = scene.getCurrentLevel();
      const mappedScreen = t.screen === 'victory' ? 'gameover' : t.screen === 'level_complete' ? 'playing' : t.screen;
      return {
        screen: mappedScreen as GameHandle['state']['screen'],
        score: t.score,
        lives: 3,
        levelIndex: t.levelIndex,
        levelCount: t.levelCount,
        netUnits: t.netUnits,
        targetUnits: lvl.targetUnits,
        predictedUnits: t.predictedUnits,
        ionCount: t.posCount + t.negCount,
        player: scene.getPlayerSnapshot(),
      };
    },
    sim(seconds: number) {
      scene.simStep(seconds);
    },
    pause() {
      game.scene.pause('ReactorScene');
    },
    resume() {
      game.scene.resume('ReactorScene');
    },
    startShift(levelIdx = 0) {
      hud.startAt(levelIdx);
    },
    addIon(sign: 1 | -1) {
      scene.addIon(sign);
    },
    spawnZeroPair() {
      scene.spawnZeroPair();
    },
    annihilateAllPairs() {
      scene.annihilateAllPairs();
    },
    setMode(mode) {
      scene.setMode(mode);
    },
    setPrediction(units: number) {
      scene.setPrediction(units);
    },
    attemptStabilize() {
      return scene.attemptStabilize();
    },
    nextLevel() {
      scene.nextLevel();
    },
  };

  window.game = handle;
}

void bootstrap();
