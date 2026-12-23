import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'card_snap'
  | 'flipper_click'
  | 'register_kaching'
  | 'receipt_print'
  | 'customer_happy'
  | 'customer_upset'
  | 'warning_bell'
  | 'day_complete';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/boutique_bgm.mp3',
  card_snap: 'assets/audio/card_snap.wav',
  flipper_click: 'assets/audio/flipper_click.wav',
  register_kaching: 'assets/audio/register_kaching.wav',
  receipt_print: 'assets/audio/receipt_print.wav',
  customer_happy: 'assets/audio/customer_happy.wav',
  customer_upset: 'assets/audio/customer_upset.wav',
  warning_bell: 'assets/audio/warning_bell.wav',
  day_complete: 'assets/audio/day_complete.wav',
};

class BoutiqueAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'mdb_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async initOnGesture(): Promise<void> {
    try {
      await this.mgr.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.mgr.load(TRACKS);
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 450 });
      }
    } catch {
      // Safe fallback in headless/restricted environments
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    if (!this.loaded) return;
    try {
      this.mgr.playSfx(key, {
        volume: opts?.volume ?? 0.78,
        jitter: opts?.jitter ?? 0.04,
      });
    } catch {
      // Ignore audio errors
    }
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    this.mgr.dispose();
  }
}

export const boutiqueAudio = new BoutiqueAudio();
