import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.28,
  sfxVolume: 0.65,
  muteStorageKey: 'spinner_fair_muted',
  defaultSfxMinGapMs: 35,
});

let loaded = false;
let bgmStarted = false;

export async function initAudioAssets(): Promise<void> {
  if (loaded) return;
  loaded = true;
  await audio.load({
    bgm: 'assets/audio/carnival_bgm.mp3',
    tick: 'assets/audio/sfx_tick.wav',
    coin: 'assets/audio/sfx_coin.wav',
    dice: 'assets/audio/sfx_dice.wav',
    marble: 'assets/audio/sfx_marble.wav',
    click: 'assets/audio/sfx_click.wav',
    lock: 'assets/audio/sfx_lock.wav',
    gold: 'assets/audio/sfx_gold.wav',
    swap: 'assets/audio/sfx_swap.wav',
    stamp: 'assets/audio/sfx_stamp.wav',
    win: 'assets/audio/sfx_win.wav',
    wrong: 'assets/audio/sfx_wrong.wav',
  });
}

export function unlockAndStartBgm(): void {
  audio.unlock();
  if (!bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
  }
}

export function playSfx(
  key: 'tick' | 'coin' | 'dice' | 'marble' | 'click' | 'lock' | 'gold' | 'swap' | 'stamp' | 'win' | 'wrong',
  opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }
): void {
  audio.unlock();
  audio.playSfx(key, opts);
}

export function toggleMute(): boolean {
  audio.unlock();
  const next = audio.toggleMute();
  if (!next && !bgmStarted) {
    bgmStarted = true;
    audio.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 300 });
  }
  return next;
}

export function isMuted(): boolean {
  return audio.isMuted();
}
