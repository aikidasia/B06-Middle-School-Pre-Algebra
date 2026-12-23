import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/studio_bgm.mp3',
  click: 'assets/audio/divider_click.wav',
  rustle: 'assets/audio/paper_rustle.wav',
  wood: 'assets/audio/wood_place.wav',
  stone: 'assets/audio/stone_snap.wav',
  error: 'assets/audio/error_scratch.wav',
  ribbon: 'assets/audio/ribbon_chime.wav',
  fanfare: 'assets/audio/parade_fanfare.wav',
};

export class StudioAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'blueprint_scale_studio_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  playClick(rate = 1.0): void {
    this.audio.playSfx('click', { volume: 0.55, rate, jitter: 0.05, minGapMs: 40 });
  }

  playRustle(): void {
    this.audio.playSfx('rustle', { volume: 0.65, jitter: 0.06, minGapMs: 80 });
  }

  playWood(): void {
    this.audio.playSfx('wood', { volume: 0.72, jitter: 0.05, minGapMs: 60 });
  }

  playStone(rate = 1.0): void {
    this.audio.playSfx('stone', { volume: 0.42, rate, jitter: 0.08, minGapMs: 32 });
  }

  playError(): void {
    this.audio.playSfx('error', { volume: 0.65, minGapMs: 120 });
  }

  playRibbon(): void {
    this.audio.playSfx('ribbon', { volume: 0.8, minGapMs: 120 });
  }

  playFanfare(): void {
    this.audio.playSfx('fanfare', { volume: 0.78, minGapMs: 250 });
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
