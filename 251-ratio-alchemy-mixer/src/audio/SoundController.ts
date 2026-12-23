import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'ratio_alchemy_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/workshop_bgm.mp3',
      clink: 'assets/audio/clink.wav',
      pour: 'assets/audio/pour.wav',
      chime: 'assets/audio/chime.wav',
      fizz: 'assets/audio/fizz.wav',
      rinse: 'assets/audio/rinse.wav',
      fanfare: 'assets/audio/fanfare.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 650 });
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public playClink(pitchShift = 1.0): void {
    this.audio.playSfx('clink', { volume: 0.52, rate: pitchShift, jitter: 0.05 });
  }

  public playPour(): void {
    this.audio.playSfx('pour', { volume: 0.75, minGapMs: 250 });
  }

  public playChime(): void {
    this.audio.playSfx('chime', { volume: 0.8, minGapMs: 200 });
  }

  public playFizz(): void {
    this.audio.playSfx('fizz', { volume: 0.78, minGapMs: 200 });
  }

  public playRinse(): void {
    this.audio.playSfx('rinse', { volume: 0.72, minGapMs: 200 });
  }

  public playFanfare(): void {
    this.audio.playSfx('fanfare', { volume: 0.82, minGapMs: 300 });
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
