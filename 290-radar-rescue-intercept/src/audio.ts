import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_radar.mp3',
  ping: 'assets/audio/sfx_ping.wav',
  click: 'assets/audio/sfx_click.wav',
  lock: 'assets/audio/sfx_lock.wav',
  dispatch: 'assets/audio/sfx_dispatch.wav',
  rescue: 'assets/audio/sfx_rescue.wav',
  error: 'assets/audio/sfx_error.wav',
  complete: 'assets/audio/sfx_mission_complete.wav',
};

export class RadarAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'radar_rescue_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playClick(): void {
    this.audio.unlock();
    this.audio.playSfx('click', { volume: 0.65, jitter: 0.05 });
  }

  playLock(): void {
    this.audio.unlock();
    this.audio.playSfx('lock', { volume: 0.75 });
  }

  playPing(): void {
    this.audio.unlock();
    this.audio.playSfx('ping', { volume: 0.45 });
  }

  playDispatch(): void {
    this.audio.unlock();
    this.audio.playSfx('dispatch', { volume: 0.72 });
  }

  playRescue(): void {
    this.audio.unlock();
    this.audio.playSfx('rescue', { volume: 0.8 });
  }

  playError(): void {
    this.audio.unlock();
    this.audio.playSfx('error', { volume: 0.72 });
  }

  playComplete(): void {
    this.audio.unlock();
    this.audio.playSfx('complete', { volume: 0.82 });
  }

  toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
