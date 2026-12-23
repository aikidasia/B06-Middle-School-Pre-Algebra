import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey = 'pop' | 'tick' | 'flag' | 'error' | 'pulse_success' | 'node_powerup';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'solar_trendline_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/ambient_hub.mp3',
      pop: 'assets/audio/pop.wav',
      tick: 'assets/audio/tick.wav',
      flag: 'assets/audio/flag.wav',
      error: 'assets/audio/error.wav',
      pulse_success: 'assets/audio/pulse_success.wav',
      node_powerup: 'assets/audio/node_powerup.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted && !this.audio.isMuted()) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { rate?: number; volume?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      rate: opts?.rate ?? 1.0,
      volume: opts?.volume ?? 0.85,
      jitter: opts?.jitter ?? 0.03,
      minGapMs: key === 'tick' ? 55 : 35,
    });
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 400 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    this.audio.dispose();
  }
}
