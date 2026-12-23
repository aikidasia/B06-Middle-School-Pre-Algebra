import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/coastal_twilight_bgm.mp3',
  dial: 'assets/audio/sfx_dial_click.wav',
  factor: 'assets/audio/sfx_factor_toggle.wav',
  harmony: 'assets/audio/sfx_harmony.wav',
  pack: 'assets/audio/sfx_crate_pack.wav',
  mismatch: 'assets/audio/sfx_mismatch.wav',
  pause: 'assets/audio/sfx_pause_tick.wav',
  ping: 'assets/audio/sfx_beacon_ping.wav',
};

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'twin_beacon_sync_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
        })
        .catch(() => {
          this.loaded = true;
        });
    }
    return this.loadingPromise;
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    void this.ensureLoaded().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      }
    });
  }

  public playDialClick(pitchStep = 0): void {
    this.audio.unlock();
    if (!this.loaded) return;
    const rate = 0.94 + ((pitchStep % 12) / 12) * 0.14;
    this.audio.playSfx('dial', { volume: 0.55, rate, minGapMs: 28 });
  }

  public playFactorToggle(active: boolean): void {
    this.audio.unlock();
    if (!this.loaded) return;
    this.audio.playSfx('factor', { volume: 0.6, rate: active ? 1.08 : 0.86, minGapMs: 30 });
  }

  public playHarmony(): void {
    this.audio.unlock();
    if (!this.loaded) return;
    this.audio.playSfx('harmony', { volume: 0.85, minGapMs: 120 });
  }

  public playCratePack(): void {
    this.audio.unlock();
    if (!this.loaded) return;
    this.audio.playSfx('pack', { volume: 0.8, minGapMs: 120 });
  }

  public playMismatch(): void {
    this.audio.unlock();
    if (!this.loaded) return;
    this.audio.playSfx('mismatch', { volume: 0.65, minGapMs: 120 });
  }

  public playPauseTick(paused: boolean): void {
    this.audio.unlock();
    if (!this.loaded) return;
    this.audio.playSfx('pause', { volume: 0.6, rate: paused ? 0.92 : 1.12, minGapMs: 40 });
  }

  public playBeaconPing(isEast: boolean): void {
    if (!this.loaded || this.audio.isMuted()) return;
    this.audio.playSfx('ping', { volume: 0.18, rate: isEast ? 1.25 : 0.95, minGapMs: 180 });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
