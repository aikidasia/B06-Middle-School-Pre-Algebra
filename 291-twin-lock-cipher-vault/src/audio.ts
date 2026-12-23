import { createAudio } from '@pillowfort/web-kit/audio';

const audio = createAudio({
  bgmVolume: 0.32,
  sfxVolume: 0.72,
  muteStorageKey: 'twin_lock_cipher_vault_mute',
  defaultSfxMinGapMs: 45,
});

let loaded = false;
let unlocked = false;

export const VaultAudio = {
  async init(): Promise<void> {
    if (loaded) return;
    loaded = true;
    await audio.load({
      bgm: 'assets/audio/vault_bgm.mp3',
      click: 'assets/audio/brass_click.wav',
      clunk: 'assets/audio/gear_clunk.wav',
      zap: 'assets/audio/spark_zap.wav',
      annihilate: 'assets/audio/annihilate.wav',
      tumbler: 'assets/audio/tumbler_lock.wav',
      unlock: 'assets/audio/vault_unlock.wav',
      surge: 'assets/audio/voltage_surge.wav',
    });
  },

  unlockAndStartBgm(): void {
    if (!unlocked) {
      unlocked = true;
      audio.unlock();
      audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  },

  playClick(): void {
    audio.playSfx('click', { volume: 0.55, jitter: 0.06 });
  },

  playClunk(): void {
    audio.playSfx('clunk', { volume: 0.7, jitter: 0.05 });
  },

  playZap(): void {
    audio.playSfx('zap', { volume: 0.78, jitter: 0.08 });
  },

  playAnnihilate(): void {
    audio.playSfx('annihilate', { volume: 0.85 });
  },

  playTumbler(): void {
    audio.playSfx('tumbler', { volume: 0.8 });
  },

  playUnlock(): void {
    audio.playSfx('unlock', { volume: 0.9 });
  },

  playSurge(): void {
    audio.playSfx('surge', { volume: 0.75 });
  },

  toggleMute(): boolean {
    audio.toggleMute();
    return audio.isMuted();
  },

  isMuted(): boolean {
    return audio.isMuted();
  },
};
