import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private mgr: AudioManager;
  private bgmLoaded = false;
  private lastScanSoundMs = 0;
  private lastAlertSoundMs = 0;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'function_lab_muted',
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.mgr.load({ bgm: 'assets/audio/lab_bgm.mp3' });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (this.bgmLoaded) {
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 450 });
    }
  }

  public toggleMute(): boolean {
    this.mgr.unlock();
    const next = this.mgr.toggleMute();
    if (!next && this.bgmLoaded) {
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 250 });
    }
    return next;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  private getCtxAndOut(): { ctx: AudioContext; out: GainNode } | null {
    if (this.mgr.isMuted()) return null;
    const ctx = this.mgr.context;
    const out = this.mgr.sfxGain;
    if (!ctx || !out || ctx.state !== 'running') return null;
    return { ctx, out };
  }

  public playScannerMove(isAlert: boolean): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const nowMs = performance.now();
    const { ctx, out } = audio;
    const t = ctx.currentTime;

    if (isAlert) {
      if (nowMs - this.lastAlertSoundMs < 220) return;
      this.lastAlertSoundMs = nowMs;
      // Crisp dual-tone laser collision ping
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(1180, t + 0.08);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.14);
      return;
    }

    if (nowMs - this.lastScanSoundMs < 95) return;
    this.lastScanSoundMs = nowMs;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240 + Math.random() * 55, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.06);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public playStamp(isFunction: boolean): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime;

    // Pneumatic thud
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isFunction ? 190 : 150, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    g.gain.setValueAtTime(0.35, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.15);

    // Mechanical latch click
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(isFunction ? 620 : 420, t);
    click.frequency.exponentialRampToValueAtTime(220, t + 0.035);
    cg.gain.setValueAtTime(0.12, t);
    cg.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    click.connect(cg).connect(out);
    click.start(t);
    click.stop(t + 0.045);
  }

  public playPass(streak: number): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime;
    const semitoneBoost = Math.min(streak, 8) * 0.5;
    const mult = Math.pow(2, semitoneBoost / 12);
    const notes = [523.25 * mult, 659.25 * mult, 783.99 * mult];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const start = t + idx * 0.055;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.2, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  public playAlarm(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime;

    for (let i = 0; i < 2; i++) {
      const start = t + i * 0.16;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220 - i * 35, start);
      osc.frequency.linearRampToValueAtTime(145 - i * 25, start + 0.13);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.22, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  public playGlitch(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(940, t);
    osc.frequency.setValueAtTime(280, t + 0.03);
    osc.frequency.setValueAtTime(1260, t + 0.06);
    osc.frequency.setValueAtTime(410, t + 0.09);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  public playConveyor(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.linearRampToValueAtTime(165, t + 0.18);
    osc.frequency.linearRampToValueAtTime(125, t + 0.3);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.33);
  }

  public playUpgrade(): void {
    const audio = this.getCtxAndOut();
    if (!audio) return;
    const { ctx, out } = audio;
    const t = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const start = t + idx * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.22, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(g).connect(out);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
