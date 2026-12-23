import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'crane_hum'
  | 'clank'
  | 'balance_chime'
  | 'tilt_buzz'
  | 'cargo_lock'
  | 'ship_horn'
  | 'reset';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/harbor_bgm.mp3',
  click: 'assets/audio/sfx_click.wav',
  crane_hum: 'assets/audio/sfx_crane_hum.wav',
  clank: 'assets/audio/sfx_clank.wav',
  balance_chime: 'assets/audio/sfx_balance_chime.wav',
  tilt_buzz: 'assets/audio/sfx_tilt_buzz.wav',
  cargo_lock: 'assets/audio/sfx_cargo_lock.wav',
  ship_horn: 'assets/audio/sfx_ship_horn.wav',
  reset: 'assets/audio/sfx_reset.wav',
};

export class HarborAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'harbor_balance_crane_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    try {
      await this.mgr.load(AUDIO_TRACKS);
      this.loaded = true;
    } catch {
      // Audio decode can fail in headless/no-audio environments; fail silently
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      void this.preload().then(() => {
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      });
    }
  }

  public playSfx(key: SfxKey, volume = 1.0): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, { volume, jitter: 0.04 });
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
