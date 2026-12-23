import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'dial_click'
  | 'coin_clink'
  | 'stamp_success'
  | 'ledger_error'
  | 'promotion_fanfare'
  | 'paper_slide'
  | 'clock_tick';

const TRACKS: Record<string, string> = {
  bgm_lounge: 'assets/audio/bgm_lounge.mp3',
  dial_click: 'assets/audio/dial_click.wav',
  coin_clink: 'assets/audio/coin_clink.wav',
  stamp_success: 'assets/audio/stamp_success.wav',
  ledger_error: 'assets/audio/ledger_error.wav',
  promotion_fanfare: 'assets/audio/promotion_fanfare.wav',
  paper_slide: 'assets/audio/paper_slide.wav',
  clock_tick: 'assets/audio/clock_tick.wav',
};

class BankAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'brass_ledger_audit_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Non-fatal in headless environments without audio codec support
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm_lounge', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, opts);
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const bankAudio = new BankAudio();
