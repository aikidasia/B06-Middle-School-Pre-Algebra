import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'click'
  | 'add'
  | 'remove'
  | 'slide'
  | 'flip'
  | 'rotate'
  | 'rewind'
  | 'miss'
  | 'win';

class StageAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'neon_grid_choreography_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_synthwave.mp3',
      click: 'assets/audio/sfx_click.wav',
      add: 'assets/audio/sfx_add.wav',
      remove: 'assets/audio/sfx_remove.wav',
      slide: 'assets/audio/sfx_slide.wav',
      flip: 'assets/audio/sfx_flip.wav',
      rotate: 'assets/audio/sfx_rotate.wav',
      rewind: 'assets/audio/sfx_rewind.wav',
      miss: 'assets/audio/sfx_miss.wav',
      win: 'assets/audio/sfx_win.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(sfx: SfxName, opts?: { volume?: number; rate?: number }): void {
    this.manager.playSfx(sfx, {
      volume: opts?.volume ?? 0.85,
      rate: opts?.rate ?? 1,
      jitter: sfx === 'click' ? 0.03 : 0,
    });
  }

  toggleMute(): boolean {
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const stageAudio = new StageAudio();
