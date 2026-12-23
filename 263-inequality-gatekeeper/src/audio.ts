import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/park_theme.mp3',
  click: 'assets/audio/click.wav',
  toggle: 'assets/audio/toggle.wav',
  laser_lock: 'assets/audio/laser_lock.wav',
  ding: 'assets/audio/ding.wav',
  confetti: 'assets/audio/confetti.wav',
  buzzer: 'assets/audio/buzzer.wav',
  vip_siren: 'assets/audio/vip_siren.wav',
  unlock: 'assets/audio/unlock.wav',
  turnaway: 'assets/audio/turnaway.wav',
};

export class ParkAudio {
  private manager: AudioManager;
  private initStarted = false;
  private loadedKeys = new Set<string>();
  private bgmRequested = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'inequality_gatekeeper_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.initStarted) return;
    this.initStarted = true;
    try {
      const res = await this.manager.load(SFX_TRACKS);
      for (const k of res.loaded) {
        this.loadedKeys.add(k);
      }
      if (this.bgmRequested && !this.bgmStarted && this.loadedKeys.has('bgm')) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Non-fatal if audio fails in headless/restricted contexts
    }
  }

  unlockAndStartBgm(): void {
    this.bgmRequested = true;
    try {
      this.manager.unlock();
      if (!this.bgmStarted && this.loadedKeys.has('bgm')) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay errors prior to gesture
    }
  }

  play(key: keyof typeof SFX_TRACKS, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loadedKeys.has(key)) return;
    try {
      this.manager.playSfx(key, opts);
    } catch {
      // Ignore if context locked
    }
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
