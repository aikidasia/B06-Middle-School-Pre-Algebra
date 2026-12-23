import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'place_pos'
  | 'place_neg'
  | 'zero_pair'
  | 'annihilate'
  | 'extract'
  | 'stabilize'
  | 'warning'
  | 'click';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_reactor.mp3',
  place_pos: 'assets/audio/sfx_place_pos.wav',
  place_neg: 'assets/audio/sfx_place_neg.wav',
  zero_pair: 'assets/audio/sfx_zero_pair.wav',
  annihilate: 'assets/audio/sfx_annihilate.wav',
  extract: 'assets/audio/sfx_extract.wav',
  stabilize: 'assets/audio/sfx_stabilize.wav',
  warning: 'assets/audio/sfx_warning.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class ReactorAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'integer_chip_reactor_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
    }
  }

  play(key: SfxKey, rate = 1): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, { volume: 0.72, rate, jitter: 0.04 });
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

  dispose(): void {
    this.mgr.dispose();
  }
}
