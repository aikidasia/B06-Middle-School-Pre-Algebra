import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'clink'
  | 'remove'
  | 'partition'
  | 'wobble'
  | 'wisp'
  | 'win'
  | 'click';

class ApothecaryAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'alchemist_brass_balance_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/apothecary_bgm.mp3',
      clink: 'assets/audio/sfx_clink.wav',
      remove: 'assets/audio/sfx_remove.wav',
      partition: 'assets/audio/sfx_partition.wav',
      wobble: 'assets/audio/sfx_wobble.wav',
      wisp: 'assets/audio/sfx_wisp.wav',
      win: 'assets/audio/sfx_win.wav',
      click: 'assets/audio/sfx_click.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { rate?: number; jitter?: number; volume?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.82,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const gameAudio = new ApothecaryAudio();
