import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { VaultScene } from './scenes/VaultScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#0D1116',
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.NO_CENTER,
  },
  render: {
    antialias: true,
    mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
    roundPixels: false,
  },
  scene: [BootScene, VaultScene],
};

const game = new Phaser.Game(config);

// Handle WebGL context loss gracefully
game.canvas?.addEventListener('webglcontextlost', (event) => {
  event.preventDefault();
});
