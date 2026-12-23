import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private mgr: AudioManager;
  private unlocked = false;
  private loaded = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'eq_refinery_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/lab_bgm.mp3',
      distribute: 'assets/audio/sfx_distribute.wav',
      combine: 'assets/audio/sfx_combine.wav',
      valve: 'assets/audio/sfx_valve.wav',
      success: 'assets/audio/sfx_success.wav',
      error: 'assets/audio/sfx_error.wav',
      pipe_click: 'assets/audio/sfx_pipe_click.wav',
      vent_clear: 'assets/audio/sfx_vent_clear.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.unlocked) {
      this.unlocked = true;
      void this.preload().then(() => {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      });
    } else {
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
  }

  public play(key: 'distribute' | 'combine' | 'valve' | 'success' | 'error' | 'pipe_click' | 'vent_clear', volume = 0.85): void {
    if (!this.unlocked) return;
    this.mgr.playSfx(key, { volume, jitter: 0.04 });
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
