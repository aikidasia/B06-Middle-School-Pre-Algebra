import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'dial_click'
  | 'resonance_chime'
  | 'turbine_stall'
  | 'error_buzz'
  | 'amber_pulse'
  | 'steam_hiss'
  | 'cooling_whoosh'
  | 'overdrive_boost'
  | 'magnetic_drift'
  | 'gameover_shutdown';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_reactor.mp3',
  dial_click: 'assets/audio/dial_click.wav',
  resonance_chime: 'assets/audio/resonance_chime.wav',
  turbine_stall: 'assets/audio/turbine_stall.wav',
  error_buzz: 'assets/audio/error_buzz.wav',
  amber_pulse: 'assets/audio/amber_pulse.wav',
  steam_hiss: 'assets/audio/steam_hiss.wav',
  cooling_whoosh: 'assets/audio/cooling_whoosh.wav',
  overdrive_boost: 'assets/audio/overdrive_boost.wav',
  magnetic_drift: 'assets/audio/magnetic_drift.wav',
  gameover_shutdown: 'assets/audio/gameover_shutdown.wav',
};

export class ReactorAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'exponent_reactor_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 450 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
