import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'snip'
  | 'slice'
  | 'chalk'
  | 'snap'
  | 'error'
  | 'coin'
  | 'stamp'
  | 'click';

class LoftAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'sailmakers_shears_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/loft_bgm.mp3',
        snip: 'assets/audio/snip.wav',
        slice: 'assets/audio/slice.wav',
        chalk: 'assets/audio/chalk.wav',
        snap: 'assets/audio/snap.wav',
        error: 'assets/audio/error.wav',
        coin: 'assets/audio/coin.wav',
        stamp: 'assets/audio/stamp.wav',
        click: 'assets/audio/click.wav',
      });
    } catch {
      // Audio decode can defer until user gesture on some browsers
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const loftAudio = new LoftAudio();
