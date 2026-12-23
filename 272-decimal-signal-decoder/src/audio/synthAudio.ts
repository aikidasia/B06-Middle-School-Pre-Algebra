import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class TelegraphAudio {
  private readonly manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastDialTickTime = 0;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'decimal_signal_decoder_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async init(): Promise<void> {
    if (this.bgmLoaded) return;
    this.bgmLoaded = true;
    await this.manager.load({
      bgm: 'assets/audio/station_bgm.mp3',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.init().then(() => {
        this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 900 });
      });
    }
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  private getCtxAndOut(): { ctx: AudioContext; out: GainNode } | null {
    if (this.manager.isMuted()) return null;
    const ctx = this.manager.context;
    const out = this.manager.sfxGain;
    if (!ctx || !out || ctx.state !== 'running') return null;
    return { ctx, out };
  }

  /** Mechanical relay click + short telegraph carrier pip on STEP. */
  playStepClick(digit: number): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // 1. Crisp mechanical solenoid click (short filtered noise burst)
    const clickBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.025), ctx.sampleRate);
    const data = clickBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.004));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = clickBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 2.2;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.45, now);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.024);
    noise.connect(filter).connect(clickGain).connect(out);
    noise.start(now);

    // 2. Subtle telegraph pip pitched slightly by digit (0-9)
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520 + digit * 34, now + 0.005);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.14, now + 0.012);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(oscGain).connect(out);
    osc.start(now + 0.005);
    osc.stop(now + 0.1);
  }

  /** Dramatic needle-jump metallic ping when a remainder repeats and closes a cycle! */
  playNeedleJump(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Metallic spring ping + descending resonance
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(980, now);
    osc1.frequency.exponentialRampToValueAtTime(640, now + 0.22);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1470, now);
    osc2.frequency.exponentialRampToValueAtTime(960, now + 0.18);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.35);
    osc2.stop(now + 0.35);
  }

  /** Clean harmonic chime when remainder hits 0 (clean termination). */
  playTerminateChime(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const freqs = [587.33, 880]; // D5 -> A5
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(0.2, now + i * 0.07 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.28);
      osc.connect(gain).connect(out);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.3);
    });
  }

  /** Tactile brass detent snap when selecting vinculum digits. */
  playBarSnap(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /** Static burst + scrambled radio warble on wrong vinculum or wrong tag. */
  playStaticScramble(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // White noise static burst
    const len = Math.floor(ctx.sampleRate * 0.38);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      ch[i] = (Math.random() * 2 - 1) * env * 0.8;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, now);
    bp.frequency.linearRampToValueAtTime(650, now + 0.38);
    bp.Q.value = 1.4;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.36, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    noise.connect(bp).connect(nGain).connect(out);
    noise.start(now);

    // Low discordant buzzer
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.linearRampToValueAtTime(135, now + 0.3);
    const oGain = ctx.createGain();
    oGain.gain.setValueAtTime(0.14, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(oGain).connect(out);
    osc.start(now);
    osc.stop(now + 0.34);
  }

  /** Vacuum-tube static overload alarm. */
  playOverloadAlarm(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.16;
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.linearRampToValueAtTime(310, t + 0.12);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    }
  }

  /** Rotary dial detent tick during frequency retuning. */
  playDialTick(proximity01: number): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;
    if (now - this.lastDialTickTime < 0.045) return;
    this.lastDialTickTime = now;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320 + proximity01 * 560, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Crisp vintage brass desk bell + rapid ticker-tape mechanical punch! */
  playTickerPunch(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    // Brass bell partials
    const partials = [
      { freq: 1318.5, amp: 0.24, decay: 0.72 },
      { freq: 2637.0, amp: 0.12, decay: 0.48 },
      { freq: 3951.0, amp: 0.06, decay: 0.3 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, now + p.decay);
      osc.connect(g).connect(out);
      osc.start(now);
      osc.stop(now + p.decay + 0.02);
    }

    // 3 rapid mechanical ticker punches
    for (let i = 0; i < 3; i++) {
      const t = now + 0.08 + i * 0.065;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.028), ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let j = 0; j < d.length; j++) {
        d[j] = (Math.random() * 2 - 1) * Math.exp(-j / (ctx.sampleRate * 0.006));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100 + i * 180;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      src.connect(bp).connect(g).connect(out);
      src.start(t);
    }
  }

  /** Shift complete fanfare. */
  playShiftComplete(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.1;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  dispose(): void {
    this.manager.dispose();
  }
}
