import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_observatory.mp3',
  dial: 'assets/audio/sfx_dial.wav',
  shift: 'assets/audio/sfx_shift.wav',
  focusLock: 'assets/audio/sfx_focus_lock.wav',
  blurWarn: 'assets/audio/sfx_blur_warn.wav',
  error: 'assets/audio/sfx_error.wav',
  switchMode: 'assets/audio/sfx_switch.wav',
  levelUp: 'assets/audio/sfx_level_up.wav',
};

export class ObservatoryAudio {
  private mgr: AudioManager;
  private loadingStarted = false;
  private tracksReady = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'mdo_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async unlockAndStart(): Promise<void> {
    try {
      await this.mgr.unlock();
      if (!this.loadingStarted) {
        this.loadingStarted = true;
        await this.mgr.load(TRACKS);
        this.tracksReady = true;
      }
      if (this.tracksReady && !this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay errors in headless contexts
    }
  }

  public playDial(): void {
    if (!this.tracksReady) return;
    this.mgr.playSfx('dial', { volume: 0.55, jitter: 0.05 });
  }

  public playShift(dir: 1 | -1): void {
    if (!this.tracksReady) return;
    this.mgr.playSfx('shift', { volume: 0.65, rate: dir === 1 ? 1.08 : 0.92 });
  }

  public playFocusLock(multiplier: number): void {
    if (!this.tracksReady) return;
    const rate = Math.min(1.28, 0.96 + multiplier * 0.06);
    this.mgr.playSfx('focusLock', { volume: 0.8, rate });
  }

  public playBlurWarn(): void {
    if (!this.tracksReady) return;
    this.mgr.playSfx('blurWarn', { volume: 0.6, minGapMs: 260 });
  }

  public playError(): void {
    if (!this.tracksReady) return;
    this.mgr.playSfx('error', { volume: 0.65 });
  }

  public playSwitch(): void {
    if (!this.tracksReady) return;
    this.mgr.playSfx('switchMode', { volume: 0.6 });
  }

  public playLevelUp(): void {
    if (!this.tracksReady) return;
    this.mgr.playSfx('levelUp', { volume: 0.85 });
  }

  public toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
