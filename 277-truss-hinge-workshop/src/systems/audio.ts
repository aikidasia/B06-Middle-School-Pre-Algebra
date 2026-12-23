import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pin_click'
  | 'magnetic_lock'
  | 'metallic_snap'
  | 'truck_rumble'
  | 'tremor_rumble'
  | 'ui_click'
  | 'combo_chime'
  | 'wrong_buzz';

class WorkshopAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'truss_hinge_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/workshop_bgm.mp3',
      pin_click: 'assets/audio/pin_click.wav',
      magnetic_lock: 'assets/audio/magnetic_lock.wav',
      metallic_snap: 'assets/audio/metallic_snap.wav',
      truck_rumble: 'assets/audio/truck_rumble.wav',
      tremor_rumble: 'assets/audio/tremor_rumble.wav',
      ui_click: 'assets/audio/ui_click.wav',
      combo_chime: 'assets/audio/combo_chime.wav',
      wrong_buzz: 'assets/audio/wrong_buzz.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const workshopAudio = new WorkshopAudio();
