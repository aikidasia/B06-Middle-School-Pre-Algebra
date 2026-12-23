import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'click' | 'ping' | 'flip' | 'thrust' | 'buoy' | 'tangle' | 'miss' | 'victory';

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'polarity_sub_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/bgm_ocean.mp3',
        click: 'assets/audio/sfx_click.wav',
        ping: 'assets/audio/sfx_ping.wav',
        flip: 'assets/audio/sfx_flip.wav',
        thrust: 'assets/audio/sfx_thrust.wav',
        buoy: 'assets/audio/sfx_buoy.wav',
        tangle: 'assets/audio/sfx_tangle.wav',
        miss: 'assets/audio/sfx_miss.wav',
        victory: 'assets/audio/sfx_victory.wav',
      });
    } catch {
      // Non-fatal in headless or offline test environments
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
