import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'clunk' | 'chime' | 'steam' | 'tick' | 'snap' | 'flip';

class SoundController {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'linear_blueprint_press_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_blueprint.mp3',
      clunk: 'assets/audio/sfx_clunk.wav',
      chime: 'assets/audio/sfx_chime.wav',
      steam: 'assets/audio/sfx_steam.wav',
      tick: 'assets/audio/sfx_tick.wav',
      snap: 'assets/audio/sfx_snap.wav',
      flip: 'assets/audio/sfx_flip.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const sound = new SoundController();
