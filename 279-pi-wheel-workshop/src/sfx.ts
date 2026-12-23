import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.34,
  sfxVolume: 0.72,
  muteStorageKey: 'pi-wheel-workshop:muted',
});

let bgmLoaded = false;
let bgmStarted = false;

export async function initAudioAssets(): Promise<void> {
  if (bgmLoaded) return;
  bgmLoaded = true;
  await audio.load({ bgm: 'assets/audio/workshop_bgm.mp3' });
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  if (!bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, fadeMs: 600 });
  }
}

export function toggleMute(): boolean {
  const muted = audio.toggleMute();
  return muted;
}

export function isMuted(): boolean {
  return audio.isMuted();
}

function getSynthBus(): { ctx: AudioContext; out: GainNode } | null {
  if (audio.isMuted()) return null;
  const ctx = audio.context;
  const out = audio.sfxGain;
  if (!ctx || !out) return null;
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }
  return { ctx, out };
}

/** Crisp brass caliper ratchet click */
export function playRatchet(pitchShift = 0): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(680 + pitchShift * 45, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);

  gain.gain.setValueAtTime(0.22, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.055);
}

/** Subtle rolling brass wheel tick synced to distance */
export function playRollTick(): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(310 + Math.random() * 40, now);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.03);

  gain.gain.setValueAtTime(0.11, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);

  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.04);
}

/** Crisp chalk/metal slice sound for cutting wedges or semicircles */
export function playSlice(): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.12);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1400, now);

  gain.gain.setValueAtTime(0.18, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.14);
}

/** Heavy metal thud + resonant clang when confusing radius & diameter */
export function playMetalThud(): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  // Low heavy thump
  const sub = ctx.createOscillator();
  const subGain = ctx.createGain();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(135, now);
  sub.frequency.exponentialRampToValueAtTime(38, now + 0.28);
  subGain.gain.setValueAtTime(0.55, now);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
  sub.connect(subGain);
  subGain.connect(out);
  sub.start(now);
  sub.stop(now + 0.34);

  // Metallic clank overtone
  const clang = ctx.createOscillator();
  const clangGain = ctx.createGain();
  clang.type = 'square';
  clang.frequency.setValueAtTime(220, now);
  clang.frequency.exponentialRampToValueAtTime(118, now + 0.18);
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(420, now);
  filt.Q.setValueAtTime(3, now);
  clangGain.gain.setValueAtTime(0.24, now);
  clangGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  clang.connect(filt);
  filt.connect(clangGain);
  clangGain.connect(out);
  clang.start(now);
  clang.stop(now + 0.24);
}

/** Steam pipe leak hiss using filtered noise */
export function playSteamHiss(): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;
  const duration = 0.85;
  const length = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2600, now);
  filter.frequency.exponentialRampToValueAtTime(950, now + duration);
  filter.Q.setValueAtTime(1.4, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.01, now);
  gain.gain.linearRampToValueAtTime(0.32, now + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(out);
  src.start(now);
}

/** Crisp wax/brass stamp thump */
export function playStamp(): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(65, now + 0.11);
  gain.gain.setValueAtTime(0.35, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
  osc.connect(gain);
  gain.connect(out);
  osc.start(now);
  osc.stop(now + 0.14);
}

/** Celebratory water fountain splash + cheerful steampunk chime arpeggio */
export function playWaterFountainChimes(): void {
  const bus = getSynthBus();
  if (!bus) return;
  const { ctx, out } = bus;
  const now = ctx.currentTime;

  // Cheerful major 9th celesta/chime arpeggio
  const notes = [523.25, 659.25, 783.99, 1046.5, 1174.66];
  notes.forEach((freq, idx) => {
    const t = now + idx * 0.075;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.48);
  });

  // Sparkling water fountain spray noise burst
  const dur = 0.65;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const env = Math.sin((i / len) * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * 0.6;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;

  const filt = ctx.createBiquadFilter();
  filt.type = 'highpass';
  filt.frequency.setValueAtTime(1800, now);

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.18, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + dur);

  src.connect(filt);
  filt.connect(g);
  g.connect(out);
  src.start(now);
}
