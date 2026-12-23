import Phaser from 'phaser';
import { sound } from '../audio';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.image('blueprint_workbench', 'assets/backgrounds/blueprint_workbench.png');
    this.load.image('hydraulic_clamp', 'assets/sprites/hydraulic_clamp.png');
    this.load.image('beam_segment', 'assets/sprites/beam_segment.png');
    this.load.image('multiplier_puck', 'assets/sprites/multiplier_puck.png');
    this.load.image('steam_nozzle', 'assets/sprites/steam_nozzle.png');
  }

  create(): void {
    // Generate soft radial particle texture for holographic steam bursts & sparks
    if (!this.textures.exists('steam_puff')) {
      const tex = this.textures.createCanvas('steam_puff', 64, 64);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
        grad.addColorStop(0, 'rgba(220, 250, 255, 0.95)');
        grad.addColorStop(0.4, 'rgba(56, 217, 245, 0.55)');
        grad.addColorStop(0.75, 'rgba(20, 140, 200, 0.18)');
        grad.addColorStop(1, 'rgba(10, 40, 80, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 64, 64);
        tex.refresh();
      }
    }

    // Start loading audio buffers in background (unlocked on first user gesture)
    void sound.preload();

    // Wait briefly for offline @font-face fonts so canvas text renders with ChakraPetch & SpaceMono
    const launch = () => {
      this.scene.start('WorkbenchScene');
    };

    if (document.fonts && document.fonts.load) {
      Promise.race([
        Promise.all([
          document.fonts.load('400 16px ChakraPetch'),
          document.fonts.load('700 24px ChakraPetch'),
          document.fonts.load('700 24px SpaceMono'),
        ]).then(() => document.fonts.ready),
        new Promise<void>((resolve) => setTimeout(resolve, 600)),
      ]).then(launch);
    } else {
      launch();
    }
  }
}
