import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'dilation_lab_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/lab_bgm.mp3',
        lens_click: 'assets/audio/sfx_lens_click.wav',
        fire: 'assets/audio/sfx_fire.wav',
        align: 'assets/audio/sfx_align.wav',
        crack: 'assets/audio/sfx_crack.wav',
        upgrade: 'assets/audio/sfx_upgrade.wav',
      });
    } catch {
      // Non-fatal in headless or audio-restricted contexts
    }
  }

  public unlockAndStartBgm(): void {
    try {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay errors
    }
  }

  public playLensClick(rate = 1.0): void {
    this.manager.playSfx('lens_click', { volume: 0.65, rate, jitter: 0.04, minGapMs: 35 });
  }

  public playFire(): void {
    this.manager.playSfx('fire', { volume: 0.78, rate: 1.0 });
  }

  public playAlign(): void {
    this.manager.playSfx('align', { volume: 0.85, rate: 1.0 });
  }

  public playCrack(): void {
    this.manager.playSfx('crack', { volume: 0.85, rate: 1.0 });
  }

  public playUpgrade(): void {
    this.manager.playSfx('upgrade', { volume: 0.82, rate: 1.0 });
  }

  public toggleMute(): boolean {
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
