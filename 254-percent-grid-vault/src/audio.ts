import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bunker_bgm.mp3',
  cell_on: 'assets/audio/cell_on.wav',
  cell_off: 'assets/audio/cell_off.wav',
  row_fill: 'assets/audio/row_fill.wav',
  conduit_lock: 'assets/audio/conduit_lock.wav',
  breaker_trip: 'assets/audio/breaker_trip.wav',
  fuse_reset: 'assets/audio/fuse_reset.wav',
  booster: 'assets/audio/booster.wav',
  undercharge: 'assets/audio/undercharge.wav',
  victory: 'assets/audio/victory.wav',
};

class VaultAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.28,
      sfxVolume: 0.65,
      muteStorageKey: 'percent_grid_vault_muted',
      defaultSfxMinGapMs: 28,
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 600 });
          }
        })
        .catch(() => {
          // Audio load failure should never block gameplay
        });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.28, fadeMs: 400 });
    }
  }

  public playCellToggle(on: boolean, chargedCount: number): void {
    if (!this.loaded) return;
    // Subtle ascending pitch as bank charges up for tactile drag-paint feedback
    const pitch = 0.85 + Math.min(100, Math.max(0, chargedCount)) * 0.0065;
    this.manager.playSfx(on ? 'cell_on' : 'cell_off', {
      volume: on ? 0.55 : 0.42,
      rate: on ? pitch : 0.96,
      minGapMs: 22,
    });
  }

  public playRowFill(on: boolean): void {
    if (!this.loaded) return;
    this.manager.playSfx(on ? 'row_fill' : 'cell_off', {
      volume: 0.62,
      rate: on ? 1.05 : 0.82,
      minGapMs: 40,
    });
  }

  public playConduitLock(): void {
    if (!this.loaded) return;
    this.manager.playSfx('conduit_lock', { volume: 0.78, minGapMs: 80 });
  }

  public playBreakerTrip(): void {
    if (!this.loaded) return;
    this.manager.playSfx('breaker_trip', { volume: 0.8, minGapMs: 120 });
  }

  public playFuseReset(): void {
    if (!this.loaded) return;
    this.manager.playSfx('fuse_reset', { volume: 0.65, minGapMs: 80 });
  }

  public playBooster(): void {
    if (!this.loaded) return;
    this.manager.playSfx('booster', { volume: 0.7, minGapMs: 80 });
  }

  public playUndercharge(): void {
    if (!this.loaded) return;
    this.manager.playSfx('undercharge', { volume: 0.68, minGapMs: 100 });
  }

  public playVictory(): void {
    if (!this.loaded) return;
    this.manager.playSfx('victory', { volume: 0.82, minGapMs: 200 });
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const vaultAudio = new VaultAudio();
