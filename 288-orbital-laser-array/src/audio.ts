import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class OrbitalAudio {
  private manager: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private humOsc1: OscillatorNode | null = null;
  private humOsc2: OscillatorNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private humGain: GainNode | null = null;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'orbital_laser_array_muted',
    });
    void this.manager
      .load({ bgm: 'assets/audio/bgm_orbital.mp3' })
      .then((res) => {
        if (res.loaded.includes('bgm')) {
          this.bgmLoaded = true;
          if (this.bgmStarted) {
            this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
          }
        }
      })
      .catch(() => {
        // Ignore load failure in offline/headless environments
      });
  }

  public unlock(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      if (this.bgmLoaded) {
        this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    this.ensureHumNodes();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public toggleMute(): boolean {
    this.unlock();
    const muted = this.manager.toggleMute();
    if (muted) {
      this.updateAlignmentHum(0, false);
    }
    return muted;
  }

  private ensureHumNodes(): void {
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.humGain) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;
    filter.Q.value = 4.0;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 110;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 165;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc1.start();
    osc2.start();

    this.humOsc1 = osc1;
    this.humOsc2 = osc2;
    this.humFilter = filter;
    this.humGain = gain;
  }

  /**
   * Modulates the resonant futuristic hum as the beam approaches alignment (0..1).
   */
  public updateAlignmentHum(proximity01: number, active: boolean): void {
    const ctx = this.manager.context;
    if (!ctx || !this.humGain || !this.humOsc1 || !this.humOsc2 || !this.humFilter) return;

    const now = ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, proximity01));

    if (!active || this.manager.isMuted()) {
      this.humGain.gain.setTargetAtTime(0.0001, now, 0.08);
      return;
    }

    // Subtle hum that swells in pitch and harmonic warmth as alignment locks in
    const targetGain = 0.012 + clamped * clamped * 0.055;
    const baseFreq = 98 + clamped * 88; // ~98 Hz -> ~186 Hz
    const fifthFreq = baseFreq * (clamped > 0.96 ? 1.5 : 1.498);
    const cutoff = 280 + clamped * 1450;

    this.humGain.gain.setTargetAtTime(targetGain, now, 0.07);
    this.humOsc1.frequency.setTargetAtTime(baseFreq, now, 0.07);
    this.humOsc2.frequency.setTargetAtTime(fifthFreq, now, 0.07);
    this.humFilter.frequency.setTargetAtTime(cutoff, now, 0.07);
  }

  /** Crisp telemetry tick when adjusting b, rise, or run */
  public playTick(stepIndex = 0): void {
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const freq = 560 + Math.max(-8, Math.min(8, stepIndex)) * 28;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.32, now + 0.032);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /** Subtle chirp when switching Dial <-> Equation mode */
  public playModeSwitch(): void {
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.075);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  /** Satisfying laser discharge + harmonic relay lock-in chime */
  public playLaserLock(beaconCount = 3): void {
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.manager.isMuted()) return;

    const now = ctx.currentTime;

    // 1. Crisp laser beam surge
    const beamOsc = ctx.createOscillator();
    const beamGain = ctx.createGain();
    beamOsc.type = 'sawtooth';
    beamOsc.frequency.setValueAtTime(220, now);
    beamOsc.frequency.exponentialRampToValueAtTime(880, now + 0.12);
    beamOsc.frequency.exponentialRampToValueAtTime(440, now + 0.38);

    const beamFilter = ctx.createBiquadFilter();
    beamFilter.type = 'bandpass';
    beamFilter.frequency.setValueAtTime(1200, now);
    beamFilter.Q.value = 2.2;

    beamGain.gain.setValueAtTime(0.001, now);
    beamGain.gain.linearRampToValueAtTime(0.22, now + 0.02);
    beamGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);

    beamOsc.connect(beamFilter);
    beamFilter.connect(beamGain);
    beamGain.connect(bus);
    beamOsc.start(now);
    beamOsc.stop(now + 0.44);

    // 2. Ascending crystalline relay chimes (C5 - E5 - G5 - C6)
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const count = Math.max(2, Math.min(4, beaconCount + 1));
    for (let i = 0; i < count; i++) {
      const start = now + 0.05 + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i], start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(start);
      osc.stop(start + 0.44);
    }
  }

  /** Low telemetry buzz on a miss */
  public playLaserMiss(): void {
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || this.manager.isMuted()) return;

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';
    osc1.frequency.setValueAtTime(148, now);
    osc1.frequency.linearRampToValueAtTime(98, now + 0.28);
    osc2.frequency.setValueAtTime(140, now);
    osc2.frequency.linearRampToValueAtTime(92, now + 0.28);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.36);
    osc2.stop(now + 0.36);
  }
}
