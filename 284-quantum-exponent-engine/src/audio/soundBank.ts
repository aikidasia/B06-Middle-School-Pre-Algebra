import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'gear_clink'
  | 'rule_success'
  | 'equation_solve'
  | 'overload_steam'
  | 'surge_chime'
  | 'spark_zap'
  | 'ui_click'
  | 'gear_install';

export class SoundBank {
  private readonly audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'quantum_exponent_engine_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_clockwork.mp3',
      gear_clink: 'assets/audio/sfx_gear_clink.wav',
      rule_success: 'assets/audio/sfx_rule_success.wav',
      equation_solve: 'assets/audio/sfx_equation_solve.wav',
      overload_steam: 'assets/audio/sfx_overload_steam.wav',
      surge_chime: 'assets/audio/sfx_surge_chime.wav',
      spark_zap: 'assets/audio/sfx_spark_zap.wav',
      ui_click: 'assets/audio/sfx_ui_click.wav',
      gear_install: 'assets/audio/sfx_gear_install.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 450 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const next = this.audio.toggleMute();
    return next;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
