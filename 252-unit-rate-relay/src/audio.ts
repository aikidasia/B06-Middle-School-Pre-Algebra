import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'tick'
  | 'click'
  | 'lock'
  | 'dispatch'
  | 'bonus'
  | 'drain'
  | 'complete'
  | 'fail';

const AUDIO_MANIFEST: Record<string, string> = {
  bgm: 'assets/audio/bgm_dispatch.mp3',
  tick: 'assets/audio/sfx_tick.wav',
  click: 'assets/audio/sfx_click.wav',
  lock: 'assets/audio/sfx_lock.wav',
  dispatch: 'assets/audio/sfx_dispatch.wav',
  bonus: 'assets/audio/sfx_bonus.wav',
  drain: 'assets/audio/sfx_drain.wav',
  complete: 'assets/audio/sfx_complete.wav',
  fail: 'assets/audio/sfx_fail.wav',
};

export class DispatchAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'unit_rate_relay_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load(AUDIO_MANIFEST);
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { rate?: number; volume?: number }): void {
    this.manager.unlock();
    this.manager.playSfx(key, {
      volume: opts?.volume ?? 0.75,
      rate: opts?.rate ?? 1,
      jitter: key === 'tick' ? 0.04 : 0,
    });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 400 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
