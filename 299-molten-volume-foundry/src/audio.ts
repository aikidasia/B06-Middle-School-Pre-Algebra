import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class FoundryAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private pourInterval: number | null = null;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.72,
      muteStorageKey: 'molten_volume_foundry_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: 'assets/audio/foundry_bgm.mp3',
        bell: 'assets/audio/bell_match.wav',
        pour: 'assets/audio/pour_loop.wav',
        overflow: 'assets/audio/overflow_sizzle.wav',
        underfill: 'assets/audio/underfill_thud.wav',
        select: 'assets/audio/select_clink.wav',
        click: 'assets/audio/ui_click.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio codecs
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 900 });
    }
  }

  playSelect(): void {
    this.mgr.unlock();
    this.mgr.playSfx('select', { volume: 0.55, jitter: 0.06 });
  }

  playClick(): void {
    this.mgr.unlock();
    this.mgr.playSfx('click', { volume: 0.48, jitter: 0.04 });
  }

  playBell(): void {
    this.mgr.unlock();
    this.mgr.playSfx('bell', { volume: 0.85 });
  }

  playOverflow(): void {
    this.mgr.unlock();
    this.mgr.playSfx('overflow', { volume: 0.82 });
  }

  playUnderfill(): void {
    this.mgr.unlock();
    this.mgr.playSfx('underfill', { volume: 0.7 });
  }

  startPourSound(): void {
    this.mgr.unlock();
    if (this.pourInterval !== null) return;
    this.mgr.playSfx('pour', { volume: 0.52, rate: 0.95 });
    this.pourInterval = window.setInterval(() => {
      this.mgr.playSfx('pour', { volume: 0.45, rate: 0.92 + Math.random() * 0.14 });
    }, 1150);
  }

  stopPourSound(): void {
    if (this.pourInterval !== null) {
      window.clearInterval(this.pourInterval);
      this.pourInterval = null;
    }
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    this.stopPourSound();
    this.mgr.dispose();
  }
}
