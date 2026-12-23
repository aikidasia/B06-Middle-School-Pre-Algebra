import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'sonar'
  | 'bubble'
  | 'waypoint'
  | 'zeropair'
  | 'treasure'
  | 'plume'
  | 'hull_hit'
  | 'shield_hit'
  | 'ui_click';

class SoundManager {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.72,
      muteStorageKey: 'zero_pair_sub_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_deep_sea.mp3',
      sonar: 'assets/audio/sfx_sonar.wav',
      bubble: 'assets/audio/sfx_bubble.wav',
      waypoint: 'assets/audio/sfx_waypoint.wav',
      zeropair: 'assets/audio/sfx_zeropair.wav',
      treasure: 'assets/audio/sfx_treasure.wav',
      plume: 'assets/audio/sfx_plume.wav',
      hull_hit: 'assets/audio/sfx_hull_hit.wav',
      shield_hit: 'assets/audio/sfx_shield_hit.wav',
      ui_click: 'assets/audio/sfx_ui_click.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 900 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const soundManager = new SoundManager();
