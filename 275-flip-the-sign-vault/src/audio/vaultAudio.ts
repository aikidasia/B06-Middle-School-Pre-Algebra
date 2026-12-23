import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/vault_bgm.mp3',
  dial_click: 'assets/audio/dial_click.wav',
  step_apply: 'assets/audio/step_apply.wav',
  mirror_flip: 'assets/audio/mirror_flip.wav',
  sign_toggle: 'assets/audio/sign_toggle.wav',
  laser_emerald: 'assets/audio/laser_emerald.wav',
  laser_crimson: 'assets/audio/laser_crimson.wav',
  cipher_unlock: 'assets/audio/cipher_unlock.wav',
};

export type SfxKey =
  | 'dial_click'
  | 'step_apply'
  | 'mirror_flip'
  | 'sign_toggle'
  | 'laser_emerald'
  | 'laser_crimson'
  | 'cipher_unlock';

export class VaultAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'flip_sign_vault_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async unlockAndStartBgm(): Promise<void> {
    this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    if (!this.loaded) {
      void this.unlockAndStartBgm();
      return;
    }
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    const next = this.mgr.toggleMute();
    return next;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
