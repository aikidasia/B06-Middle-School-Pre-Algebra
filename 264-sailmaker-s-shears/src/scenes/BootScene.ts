import Phaser from 'phaser';
import { loftAudio } from '../audio';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.image('loft_floor', 'assets/backgrounds/loft_floor.png');
    this.load.image('sailcloth_tile', 'assets/backgrounds/sailcloth_tile.png');
    this.load.image('brass_shears', 'assets/sprites/brass_shears.png');
    this.load.image('harbor_stamp', 'assets/sprites/harbor_stamp.png');
    this.load.image('brass_coin', 'assets/sprites/brass_coin.png');
    this.load.image('loft_compass', 'assets/sprites/loft_compass.png');
  }

  create(): void {
    // Generate crisp chalk dust particle texture once
    if (!this.textures.exists('chalk_dot')) {
      const g = this.make.graphics({ x: 0, y: 0 }, false);
      g.fillStyle(0xdcf1ff, 1);
      g.fillCircle(8, 8, 7);
      g.generateTexture('chalk_dot', 16, 16);
      g.destroy();
    }

    // Start preloading Web Audio assets asynchronously
    void loftAudio.preload();

    this.scene.start('LoftScene');
  }
}
