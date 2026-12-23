import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'alpine_slope_tramway_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/alpine_bgm.mp3',
        clank: 'assets/audio/clank.wav',
        remove: 'assets/audio/remove.wav',
        click: 'assets/audio/click.wav',
        hum: 'assets/audio/hum.wav',
        chime: 'assets/audio/chime.wav',
        derail: 'assets/audio/derail.wav',
        victory: 'assets/audio/victory.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playClank(): void {
    this.audio.playSfx('clank', { volume: 0.65, jitter: 0.08 });
  }

  public playRemove(): void {
    this.audio.playSfx('remove', { volume: 0.55, jitter: 0.06 });
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.5 });
  }

  public playHum(): void {
    this.audio.playSfx('hum', { volume: 0.45, minGapMs: 700 });
  }

  public playChime(pitchRate = 1): void {
    this.audio.playSfx('chime', { volume: 0.75, rate: pitchRate });
  }

  public playDerail(): void {
    this.audio.playSfx('derail', { volume: 0.8 });
  }

  public playVictory(): void {
    this.audio.playSfx('victory', { volume: 0.85 });
  }

  public toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
