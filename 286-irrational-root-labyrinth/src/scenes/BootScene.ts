import Phaser from 'phaser';

const ANIM_PACKS = [
  'explorer_idle',
  'explorer_walk',
  'explorer_hurt',
  'golem_idle',
  'golem_walk',
  'golem_chase',
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    this.load.image('ruin_far', 'assets/backgrounds/ruin_far.png');
    this.load.image('ruin_mid', 'assets/backgrounds/ruin_mid.png');
    this.load.image('stone_floor', 'assets/sprites/stone_floor.png');
    this.load.image('exit_portal', 'assets/sprites/exit_portal.png');

    this.load.spritesheet('root_door', 'assets/sprites/root_door_2x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('vault_gate', 'assets/sprites/vault_gate_2x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });

    for (const anim of ANIM_PACKS) {
      this.load.pack(`${anim}_pack`, `assets/${anim}/pack.json`);
    }
  }

  create(): void {
    let started = false;
    const startMain = () => {
      if (started) return;
      started = true;
      this.scene.start('LabyrinthScene');
    };

    if (!document.fonts || document.fonts.status === 'loaded') {
      startMain();
      return;
    }

    Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 250)),
    ]).then(startMain);
  }
}
