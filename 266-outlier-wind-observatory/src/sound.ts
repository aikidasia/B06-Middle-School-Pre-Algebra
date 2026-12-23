import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class ObservatorySound {
  private audio: AudioManager;
  private bgmStarted = false;
  private bgmLoaded = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.75,
      muteStorageKey: 'outlier_wind_obs_muted',
      defaultSfxMinGapMs: 28,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      try {
        await this.audio.load({ bgm: 'assets/audio/observatory_bgm.mp3' });
      } catch {
        // Ignore load failure in restricted environments
      }
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    return next;
  }

  private getCtxAndGain(): { ctx: AudioContext; gain: GainNode } | null {
    if (this.audio.isMuted()) return null;
    const ctx = this.audio.context;
    const gain = this.audio.sfxGain;
    if (!ctx || !gain || ctx.state !== 'running') return null;
    return { ctx, gain };
  }

  /** Crisp mechanical detent snap click when a dot or handle snaps to a tick */
  playSnap(normalizedPos = 0.5): void {
    const nodes = this.getCtxAndGain();
    if (!nodes) return;
    const { ctx, gain } = nodes;
    const now = ctx.currentTime;

    // Short resonant click body
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    const baseFreq = 640 + Math.max(0, Math.min(1, normalizedPos)) * 420;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.55, now + 0.028);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.24, now + 0.003);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.036);

    osc.connect(env);
    env.connect(gain);
    osc.start(now);
    osc.stop(now + 0.04);

    // Crisp transient tick
    const clickOsc = ctx.createOscillator();
    const clickEnv = ctx.createGain();
    clickOsc.type = 'sine';
    clickOsc.frequency.setValueAtTime(2200, now);
    clickOsc.frequency.exponentialRampToValueAtTime(900, now + 0.012);
    clickEnv.gain.setValueAtTime(0.14, now);
    clickEnv.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
    clickOsc.connect(clickEnv);
    clickEnv.connect(gain);
    clickOsc.start(now);
    clickOsc.stop(now + 0.018);
  }

  /** Soft switch engage when picking up a dot or handle */
  playGrab(): void {
    const nodes = this.getCtxAndGain();
    if (!nodes) return;
    const { ctx, gain } = nodes;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.035);
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.14, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    osc.connect(env);
    env.connect(gain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  /** UI button tap */
  playUiClick(): void {
    const nodes = this.getCtxAndGain();
    if (!nodes) return;
    const { ctx, gain } = nodes;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.03);
    env.gain.setValueAtTime(0.12, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(env);
    env.connect(gain);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  /** Warm ascending data-lock chime when box plot matches 100% */
  playLockSuccess(): void {
    const nodes = this.getCtxAndGain();
    if (!nodes) return;
    const { ctx, gain } = nodes;
    const now = ctx.currentTime;

    const freqs = [523.25, 659.25, 783.99, 1046.5];
    freqs.forEach((f, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      env.gain.setValueAtTime(0.001, start);
      env.gain.linearRampToValueAtTime(0.22, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(env);
      env.connect(gain);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  /** Subtle double-pulse telemetry alert buzz on misplaced quartile */
  playErrorBuzz(): void {
    const nodes = this.getCtxAndGain();
    if (!nodes) return;
    const { ctx, gain } = nodes;
    const now = ctx.currentTime;

    [0, 0.12].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.linearRampToValueAtTime(135, t + 0.09);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, t);

      env.gain.setValueAtTime(0.001, t);
      env.gain.linearRampToValueAtTime(0.2, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      osc.connect(filter);
      filter.connect(env);
      env.connect(gain);
      osc.start(t);
      osc.stop(t + 0.11);
    });
  }

  /** Brief telemetry static chirp when hurricane outlier shifts or sensor overloads */
  playGustShift(): void {
    const nodes = this.getCtxAndGain();
    if (!nodes) return;
    const { ctx, gain } = nodes;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(410, now + 0.22);

    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(0.11, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(env);
    env.connect(gain);
    osc.start(now);
    osc.stop(now + 0.26);
  }
}
