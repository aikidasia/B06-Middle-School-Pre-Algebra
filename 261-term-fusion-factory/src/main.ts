import Phaser from 'phaser';
import { FactoryScene } from './scenes/FactoryScene';

async function boot(): Promise<void> {
  // Ensure offline ChakraPetch @font-face fonts are ready before Phaser renders text
  try {
    await document.fonts.ready;
  } catch {
    // Proceed if Font Loading API is unavailable
  }

  const parent = document.getElementById('game-container') ?? document.body;

  const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#141a22',
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
    },
    render: {
      antialias: true,
      mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      roundPixels: false,
    },
    scene: [FactoryScene],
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
}

void boot();
