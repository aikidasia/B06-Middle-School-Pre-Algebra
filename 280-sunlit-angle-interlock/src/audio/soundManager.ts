import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundManager {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'sunlit_angle_interlock_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/cathedral_bgm.mp3',
      select: 'assets/audio/sfx_rib_select.wav',
      tick: 'assets/audio/sfx_dial_tick.wav',
      lock: 'assets/audio/sfx_pane_lock.wav',
      crack: 'assets/audio/sfx_glass_crack.wav',
      flare: 'assets/audio/sfx_golden_flare.wav',
      click: 'assets/audio/sfx_ui_click.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 700 });
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public playSelect(): void {
    this.audio.playSfx('select', { volume: 0.65, jitter: 0.04 });
  }

  public playDialTick(): void {
    this.audio.playSfx('tick', { volume: 0.42, jitter: 0.05, minGapMs: 32 });
  }

  public playPaneLock(): void {
    this.audio.playSfx('lock', { volume: 0.85, jitter: 0.02 });
  }

  public playGlassCrack(): void {
    this.audio.playSfx('crack', { volume: 0.82, jitter: 0.04 });
  }

  public playGoldenFlare(): void {
    this.audio.playSfx('flare', { volume: 0.88 });
  }

  public playUiClick(): void {
    this.audio.playSfx('click', { volume: 0.5, jitter: 0.03 });
  }
}
