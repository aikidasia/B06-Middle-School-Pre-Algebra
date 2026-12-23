import Phaser from 'phaser';
import { soundManager } from '../audio/soundManager';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.image('bg_ocean', 'assets/backgrounds/ocean_sky_backdrop.png');
    this.load.image('bg_canyon', 'assets/backgrounds/canyon_parallax.png');
    this.load.image('submarine', 'assets/sprites/submarine.png');
    this.load.image('beacon_peak', 'assets/sprites/beacon_peak.png');
    this.load.image('beacon_vent', 'assets/sprites/beacon_vent.png');
    this.load.image('treasure', 'assets/sprites/treasure.png');
    this.load.image('debris', 'assets/sprites/debris.png');

    // Start preloading audio in parallel
    void soundManager.preload();
  }

  create(): void {
    // Generate crisp soft radial glow particle texture once (persists across restarts)
    if (!this.textures.exists('fx_particle')) {
      const tex = this.textures.createCanvas('fx_particle', 32, 32);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.45, 'rgba(140, 245, 255, 0.8)');
        grad.addColorStop(1, 'rgba(0, 180, 220, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 32, 32);
        tex.refresh();
      }
    }

    this.scene.start('GameScene');
  }
}
