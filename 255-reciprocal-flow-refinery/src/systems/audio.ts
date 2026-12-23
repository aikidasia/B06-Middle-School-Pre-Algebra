import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'clink'
  | 'valve'
  | 'pour'
  | 'syrup'
  | 'tick'
  | 'success'
  | 'overflow'
  | 'upgrade';

class RefineryAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'reciprocal_refinery_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.audio.load({
        bgm: 'assets/audio/bgm_refinery.mp3',
        clink: 'assets/audio/sfx_glass_clink.wav',
        valve: 'assets/audio/sfx_valve_turn.wav',
        pour: 'assets/audio/sfx_pour_bubble.wav',
        syrup: 'assets/audio/sfx_syrup_glug.wav',
        tick: 'assets/audio/sfx_gauge_tick.wav',
        success: 'assets/audio/sfx_success.wav',
        overflow: 'assets/audio/sfx_overflow.wav',
        upgrade: 'assets/audio/sfx_upgrade.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const refineryAudio = new RefineryAudio();
