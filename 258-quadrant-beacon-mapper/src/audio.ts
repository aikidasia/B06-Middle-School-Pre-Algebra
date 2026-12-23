import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'plot'
  | 'reflect'
  | 'constellation'
  | 'comet_appear'
  | 'comet_catch'
  | 'error'
  | 'phase_clear'
  | 'click';

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'quadrant_beacon_mapper_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/celestial_bgm.mp3',
      plot: 'assets/audio/sfx_plot.wav',
      reflect: 'assets/audio/sfx_reflect.wav',
      constellation: 'assets/audio/sfx_constellation.wav',
      comet_appear: 'assets/audio/sfx_comet_appear.wav',
      comet_catch: 'assets/audio/sfx_comet_catch.wav',
      error: 'assets/audio/sfx_error.wav',
      phase_clear: 'assets/audio/sfx_phase_clear.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  play(key: SfxKey, rate = 1.0): void {
    this.audio.unlock();
    this.audio.playSfx(key, { rate, jitter: 0.03 });
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const sound = new SoundController();
