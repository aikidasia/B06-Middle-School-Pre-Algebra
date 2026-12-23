import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class TelegraphAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.78,
      muteStorageKey: 'tape_diagram_telegraph_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_telegraph.mp3',
      snap: 'assets/audio/sfx_snap.wav',
      remove: 'assets/audio/sfx_remove.wav',
      tick: 'assets/audio/sfx_tick.wav',
      stamp: 'assets/audio/sfx_stamp.wav',
      dispatch: 'assets/audio/sfx_dispatch.wav',
      klaxon: 'assets/audio/sfx_klaxon.wav',
      medal: 'assets/audio/sfx_medal.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  playSnap(): void {
    this.mgr.playSfx('snap', { volume: 0.72, jitter: 0.05 });
  }

  playRemove(): void {
    this.mgr.playSfx('remove', { volume: 0.65, jitter: 0.04 });
  }

  playTick(): void {
    this.mgr.playSfx('tick', { volume: 0.55, jitter: 0.03 });
  }

  playStamp(): void {
    this.mgr.playSfx('stamp', { volume: 0.95 });
  }

  playDispatch(): void {
    this.mgr.playSfx('dispatch', { volume: 0.8 });
  }

  playKlaxon(): void {
    this.mgr.playSfx('klaxon', { volume: 0.82 });
  }

  playMedal(): void {
    this.mgr.playSfx('medal', { volume: 0.75 });
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
