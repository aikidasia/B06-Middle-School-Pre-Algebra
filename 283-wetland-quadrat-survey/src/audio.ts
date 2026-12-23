import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/wetland_bgm.mp3',
  drone_move: 'assets/audio/drone_move.wav',
  quadrat_scan: 'assets/audio/quadrat_scan.wav',
  frog_count: 'assets/audio/frog_count.wav',
  bias_alert: 'assets/audio/bias_alert.wav',
  dot_pop: 'assets/audio/dot_pop.wav',
  grant_chime: 'assets/audio/grant_chime.wav',
  ui_click: 'assets/audio/ui_click.wav',
};

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.68,
      muteStorageKey: 'wetland_quadrat_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load(TRACKS);
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public playDroneMove(): void {
    this.audio.unlock();
    this.audio.playSfx('drone_move', { volume: 0.55, jitter: 0.08, minGapMs: 90 });
  }

  public playQuadratScan(): void {
    this.audio.unlock();
    this.audio.playSfx('quadrat_scan', { volume: 0.72, jitter: 0.04 });
  }

  public playFrogCount(): void {
    this.audio.unlock();
    this.audio.playSfx('frog_count', { volume: 0.75, jitter: 0.1 });
  }

  public playBiasAlert(): void {
    this.audio.unlock();
    this.audio.playSfx('bias_alert', { volume: 0.8 });
  }

  public playDotPop(): void {
    this.audio.unlock();
    this.audio.playSfx('dot_pop', { volume: 0.6, jitter: 0.12, minGapMs: 40 });
  }

  public playGrantChime(): void {
    this.audio.unlock();
    this.audio.playSfx('grant_chime', { volume: 0.8 });
  }

  public playClick(): void {
    this.audio.unlock();
    this.audio.playSfx('ui_click', { volume: 0.55, jitter: 0.05 });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public dispose(): void {
    this.audio.dispose();
  }
}
