import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'rooftop_vector_drone_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/bgm_radar.mp3',
        click: 'assets/audio/sfx_click.wav',
        leg_snap: 'assets/audio/sfx_leg_snap.wav',
        launch: 'assets/audio/sfx_launch.wav',
        dock_chime: 'assets/audio/sfx_dock_chime.wav',
        hover_warn: 'assets/audio/sfx_hover_warn.wav',
        upgrade: 'assets/audio/sfx_upgrade.wav',
      });
    } catch {
      // Audio is optional in headless or restricted contexts
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playClick(): void {
    this.manager.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  playLegSnap(): void {
    this.manager.playSfx('leg_snap', { volume: 0.75, jitter: 0.03 });
  }

  playLaunch(): void {
    this.manager.playSfx('launch', { volume: 0.7 });
  }

  playDockChime(): void {
    this.manager.playSfx('dock_chime', { volume: 0.85 });
  }

  playHoverWarn(): void {
    this.manager.playSfx('hover_warn', { volume: 0.75 });
  }

  playUpgrade(): void {
    this.manager.playSfx('upgrade', { volume: 0.8 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
