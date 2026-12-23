import Phaser from 'phaser';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.image('console_bg', 'assets/backgrounds/bunker_console_bg.png');
    this.load.spritesheet('cell_states', 'assets/sprites/cell_states_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('booster_icons', 'assets/sprites/booster_icons_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
  }

  create(): void {
    // Generate a tiny soft radial glow texture for sparks and energy pulses
    if (!this.textures.exists('spark_dot')) {
      const canvas = this.textures.createCanvas('spark_dot', 32, 32);
      if (canvas) {
        const ctx = canvas.getContext();
        const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
        grad.addColorStop(0, 'rgba(255,255,255,1)');
        grad.addColorStop(0.4, 'rgba(0,230,118,0.85)');
        grad.addColorStop(1, 'rgba(0,230,118,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        canvas.refresh();
      }
    }

    const startVault = () => {
      this.scene.start('VaultScene');
    };

    if (document.fonts && document.fonts.load) {
      Promise.all([
        document.fonts.load('16px ChakraPetch'),
        document.fonts.load('16px SpaceMono'),
        document.fonts.ready,
      ])
        .then(startVault)
        .catch(startVault);
    } else {
      startVault();
    }
  }
}
