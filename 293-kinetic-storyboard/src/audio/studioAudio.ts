import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class StudioAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  // Procedural speed-mapped rover electric motor whirr (on audio.context -> audio.sfxGain)
  private motorOsc: OscillatorNode | null = null;
  private motorSubOsc: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;
  private motorFilter: BiquadFilterNode | null = null;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.24,
      sfxVolume: 0.72,
      muteStorageKey: 'kinetic_storyboard_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/studio_bgm.mp3',
      snap: 'assets/audio/snap.wav',
      clapper: 'assets/audio/clapper.wav',
      success: 'assets/audio/success.wav',
      retake: 'assets/audio/retake.wav',
      tick: 'assets/audio/tick.wav',
      erase: 'assets/audio/erase.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.24, fadeMs: 600 });
    }
    this.ensureMotorNodes();
  }

  private ensureMotorNodes(): void {
    if (this.motorOsc || !this.audio.context || !this.audio.sfxGain) return;
    try {
      const ctx = this.audio.context;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = 95;

      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = 48;

      osc.connect(filter);
      sub.connect(filter);
      filter.connect(gain);
      gain.connect(this.audio.sfxGain);

      osc.start();
      sub.start();

      this.motorOsc = osc;
      this.motorSubOsc = sub;
      this.motorFilter = filter;
      this.motorGain = gain;
    } catch {
      // Ignore if context is suspended/unavailable
    }
  }

  /**
   * Maps live rover speed (m/s) to a subtle electric motor pitch & volume.
   * Goes completely silent when speed == 0 (Stationary Pause) or not playing!
   */
  updateMotor(speedMps: number, isPlaying: boolean): void {
    if (!this.motorOsc || !this.motorSubOsc || !this.motorGain || !this.motorFilter || !this.audio.context) {
      return;
    }
    const ctx = this.audio.context;
    const now = ctx.currentTime;
    const absV = Math.abs(speedMps);

    if (!isPlaying || absV < 0.35 || this.audio.isMuted()) {
      this.motorGain.gain.setTargetAtTime(0.0001, now, 0.04);
      return;
    }

    const norm = Math.min(1, absV / 30);
    const freq = 95 + norm * 210 + (speedMps < 0 ? 35 : 0);
    this.motorOsc.frequency.setTargetAtTime(freq, now, 0.05);
    this.motorSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.05);
    this.motorFilter.frequency.setTargetAtTime(280 + norm * 650, now, 0.05);
    this.motorGain.gain.setTargetAtTime(0.04 + norm * 0.075, now, 0.05);
  }

  playSnap(pitchRate = 1.0): void {
    this.audio.playSfx('snap', { volume: 0.75, rate: pitchRate, jitter: 0.04 });
  }

  playClapper(): void {
    this.audio.playSfx('clapper', { volume: 0.9, rate: 1.0 });
  }

  playSuccess(): void {
    this.audio.playSfx('success', { volume: 0.85 });
  }

  playRetake(): void {
    this.audio.playSfx('retake', { volume: 0.75 });
  }

  playTick(): void {
    this.audio.playSfx('tick', { volume: 0.45, jitter: 0.03 });
  }

  playErase(): void {
    this.audio.playSfx('erase', { volume: 0.65 });
  }

  toggleMute(): boolean {
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    if (next) {
      this.updateMotor(0, false);
    }
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  dispose(): void {
    try {
      this.motorOsc?.stop();
      this.motorSubOsc?.stop();
    } catch {
      // ignore
    }
    this.audio.dispose();
  }
}
