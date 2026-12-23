import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_URLS = {
  laser_slice: 'assets/audio/laser_slice.wav',
  crystal_open: 'assets/audio/crystal_open.wav',
  predict_select: 'assets/audio/predict_select.wav',
  preset_snap: 'assets/audio/preset_snap.wav',
  align_lock: 'assets/audio/align_lock.wav',
  success_chime: 'assets/audio/success_chime.wav',
  miss_buzz: 'assets/audio/miss_buzz.wav',
  timer_tick: 'assets/audio/timer_tick.wav',
} as const;

export type SfxName = keyof typeof SFX_URLS;

export class StudioAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private lastResonanceTime = 0;
  private wasLocked = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'prism_laser_slicer_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStart(): Promise<void> {
    await this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: 'assets/audio/studio_bgm.mp3',
        ...SFX_URLS,
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, fadeMs: 600 });
    }
  }

  public play(name: SfxName, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded || this.manager.isMuted()) return;
    this.manager.playSfx(name, opts);
  }

  /**
   * Play a subtle rising-pitch crystalline resonance ping as the player rotates
   * the laser plane closer to the target angle. Uses the shared AudioContext & sfxGain.
   */
  public playAlignmentPulse(alignmentRatio: number, inPrecisionZone: boolean): void {
    if (this.manager.isMuted()) return;
    const ctx = this.manager.context;
    const sfxGain = this.manager.sfxGain;
    if (!ctx || !sfxGain || ctx.state !== 'running') return;

    if (inPrecisionZone && !this.wasLocked) {
      this.wasLocked = true;
      this.play('align_lock', { volume: 0.65 });
      return;
    }
    if (!inPrecisionZone) {
      this.wasLocked = false;
    }

    const now = performance.now();
    if (now - this.lastResonanceTime < 95) return;
    this.lastResonanceTime = now;

    // Map alignment 0..1 to crystalline pentatonic-ish frequency 320Hz -> 980Hz
    const freq = 320 + Math.pow(Math.max(0, Math.min(1, alignmentRatio)), 1.4) * 660;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08 + alignmentRatio * 0.08, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.11);

    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.12);
  }

  public resetLockState(): void {
    this.wasLocked = false;
  }

  public toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
