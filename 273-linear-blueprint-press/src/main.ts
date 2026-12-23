import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { WorkbenchScene } from './scenes/WorkbenchScene';
import type { GameStateSnapshot, ShiftMode } from './types';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  backgroundColor: '#06101c',
  scale: {
    mode: Phaser.Scale.RESIZE,
    width: window.innerWidth,
    height: window.innerHeight,
  },
  render: {
    antialias: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
  },
  scene: [BootScene, WorkbenchScene],
};

const game = new Phaser.Game(config);

// Handle WebGL context loss gracefully
game.events.once('ready', () => {
  const canvas = game.canvas;
  if (canvas) {
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }
});

function getWorkbench(): WorkbenchScene | null {
  const scene = game.scene?.getScene('WorkbenchScene');
  return scene instanceof WorkbenchScene ? scene : null;
}

const DEFAULT_SNAPSHOT: GameStateSnapshot = {
  screen: 'title',
  score: 0,
  lives: 3,
  pressure: 0,
  orderNumber: 1,
  shipped: 0,
  streak: 0,
  highScore: 0,
  mode: 'mixed',
  puzzleType: null,
  puzzleLabel: '',
  player: {
    puckProgress: 0,
    term1Reached: false,
    term2Reached: false,
    locked: false,
  },
};

window.game = {
  get state(): GameStateSnapshot {
    const wb = getWorkbench();
    return wb ? wb.getSnapshot() : DEFAULT_SNAPSHOT;
  },
  sim(seconds: number): void {
    const wb = getWorkbench();
    if (wb) wb.stepSimulation(seconds);
  },
  pause(): void {
    game.loop?.sleep();
  },
  resume(): void {
    game.loop?.wake();
  },
  startShift(mode?: ShiftMode): void {
    const wb = getWorkbench();
    if (wb) wb.startShift(mode);
  },
  solveCurrent(): void {
    const wb = getWorkbench();
    if (wb) wb.solveCurrentForTest();
  },
};
