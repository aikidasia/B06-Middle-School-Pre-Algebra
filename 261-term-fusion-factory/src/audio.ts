import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'merge' | 'cancel' | 'divert' | 'jam' | 'pickup' | 'ui' | 'clear';

class FactoryAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.78,
      muteStorageKey: 'term_fusion_factory_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_factory.mp3',
      merge: 'assets/audio/sfx_merge.wav',
      cancel: 'assets/audio/sfx_cancel.wav',
      divert: 'assets/audio/sfx_divert.wav',
      jam: 'assets/audio/sfx_jam.wav',
      pickup: 'assets/audio/sfx_pickup.wav',
      ui: 'assets/audio/sfx_ui.wav',
      clear: 'assets/audio/sfx_clear.wav',
    });
  }

  unlockAndStartBgm(): void {
    void this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  play(key: SfxKey, rate = 1.0): void {
    void this.mgr.unlock();
    this.mgr.playSfx(key, {
      volume: key === 'jam' ? 0.85 : key === 'merge' || key === 'clear' ? 0.82 : 0.68,
      rate,
      jitter: key === 'merge' ? 0.04 : 0.02,
    });
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const factoryAudio = new FactoryAudio();
