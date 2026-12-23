import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'laser' | 'calibrate' | 'divert' | 'fault' | 'wave' | 'click';

export class FoundryAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'origin_ray_foundry_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_foundry.mp3',
      laser: 'assets/audio/sfx_laser.wav',
      calibrate: 'assets/audio/sfx_calibrate.wav',
      divert: 'assets/audio/sfx_divert.wav',
      fault: 'assets/audio/sfx_fault.wav',
      wave: 'assets/audio/sfx_wave.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playSfx(key: SfxKey, rate = 1.0): void {
    this.manager.playSfx(key, { rate, jitter: 0.03 });
  }

  public toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
