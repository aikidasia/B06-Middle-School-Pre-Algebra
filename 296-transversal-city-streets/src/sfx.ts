import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class CityAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'transversal_city_muted',
    });
  }

  async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        bgm: 'assets/audio/bgm_city_pulse.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const next = this.audio.toggleMute();
    if (!next && this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
    return next;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  private synthTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0,
    endFreq?: number
  ): void {
    if (this.audio.isMuted()) return;
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.audio.unlock();
    this.synthTone(680, 0.055, 'triangle', 0.14, 0, 520);
  }

  playSelect(): void {
    this.audio.unlock();
    this.synthTone(523.25, 0.12, 'sine', 0.2, 0);
    this.synthTone(783.99, 0.16, 'triangle', 0.18, 0.055);
  }

  playGreenWave(): void {
    this.audio.unlock();
    // Crisp harmonic chime + streetcar bell overtone
    this.synthTone(523.25, 0.22, 'sine', 0.22, 0);
    this.synthTone(659.25, 0.25, 'sine', 0.22, 0.06);
    this.synthTone(783.99, 0.3, 'triangle', 0.2, 0.12);
    this.synthTone(1046.5, 0.36, 'sine', 0.18, 0.18);
    // Streetcar bell ding-ding
    this.synthTone(1567.98, 0.22, 'sine', 0.15, 0.24);
    this.synthTone(1567.98, 0.28, 'sine', 0.12, 0.37);
  }

  playGridlock(): void {
    this.audio.unlock();
    // Dissonant double city-horn alert
    this.synthTone(233.08, 0.2, 'sawtooth', 0.16, 0, 215);
    this.synthTone(277.18, 0.2, 'sawtooth', 0.14, 0, 260);
    this.synthTone(220.0, 0.28, 'sawtooth', 0.17, 0.22, 196);
    this.synthTone(261.63, 0.28, 'sawtooth', 0.15, 0.22, 238);
  }

  playClearJam(): void {
    this.audio.unlock();
    this.synthTone(340, 0.1, 'triangle', 0.18, 0, 580);
    this.synthTone(580, 0.12, 'sine', 0.16, 0.06, 740);
  }

  playDistrictUnlock(): void {
    this.audio.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.synthTone(n, 0.34, idx === notes.length - 1 ? 'sine' : 'triangle', 0.2, idx * 0.085);
    });
  }
}
