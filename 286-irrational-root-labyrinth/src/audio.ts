import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_labyrinth.mp3',
  slide: 'assets/audio/sfx_slide.wav',
  pulse: 'assets/audio/sfx_pulse.wav',
  lockInt: 'assets/audio/sfx_lock_int.wav',
  unlock: 'assets/audio/sfx_unlock.wav',
  sortOk: 'assets/audio/sfx_sort_ok.wav',
  wrong: 'assets/audio/sfx_wrong.wav',
  golemAlert: 'assets/audio/sfx_golem_alert.wav',
  lanternDim: 'assets/audio/sfx_lantern_dim.wav',
  jump: 'assets/audio/sfx_jump.wav',
  victory: 'assets/audio/sfx_victory.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'irrational_root_labyrinth_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async initAndUnlock(): Promise<void> {
    try {
      await this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
      }
    } catch {
      // Headless or restricted autoplay environments
    }
  }

  play(key: keyof typeof TRACKS, rate = 1.0, volume = 0.75): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, { rate, volume, jitter: 0.03 });
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
