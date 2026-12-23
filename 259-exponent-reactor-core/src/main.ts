import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { ReactorAudio } from './audio';
import { ReactorScene } from './ReactorScene';
import { ReactorHud, nextPrimeValue } from './hud';
import {
  ALLOWED_PRIMES,
  MIN_BASE,
  MAX_BASE,
  MIN_EXP,
  MAX_EXP,
  generateChallenge,
  evaluateExponentSubmission,
  evaluatePrimeSubmission,
} from './challenges';
import { Challenge, PrimeSlot, ReactorState } from './types';

function makeDefaultPrimeSlots(challenge: Challenge): PrimeSlot[] {
  if (challenge.mode !== 'prime') return [];
  // Pre-fill distinct prime bases in order for first prime check so players learn instantly;
  // on later prime checks start with 2, 3, (5) so players may also adjust base lenses.
  return challenge.terms.map((_, idx) => ({
    base: ALLOWED_PRIMES[idx % ALLOWED_PRIMES.length],
    exp: 1,
  }));
}

class ExponentReactorApp {
  private audio = new ReactorAudio();
  private scene!: ReactorScene;
  private hud!: ReactorHud;
  private phaserGame!: Phaser.Game;
  private state: ReactorState;

  private paused = false;
  private amberSoundTimer = 0;
  private steamSoundTimer = 0;
  private driftTimer = 6.5;
  private lastGamepadButtons: boolean[] = [];
  private rafId = 0;
  private lastRafTime = 0;

  constructor() {
    const firstChallenge = generateChallenge(0, -1);
    this.state = {
      screen: 'title',
      score: 0,
      bestScore: 0,
      stage: 1,
      checksCleared: 0,
      streak: 0,
      overdrive: 1,
      heat: 20,
      lives: 1,
      base: 2,
      exp: 3,
      primeSlots: [],
      challenge: firstChallenge,
      stallTimer: 0,
      resonanceTimer: 0,
      driftFlashTimer: 0,
      muted: this.audio.isMuted(),
      feedback: { kind: 'none', message: '', timer: 0 },
      player: { base: 2, exp: 3, heat: 20, overdrive: 1 },
    };
  }

  public async boot(): Promise<void> {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font loading timeout
    }

    // Load persisted best score
    const savedBest = await loadState<number>('best_score', 0);
    if (Number.isFinite(savedBest) && savedBest > 0) {
      this.state.bestScore = savedBest;
    }

    registerAutoSave(
      () => ({
        best_score: Math.max(this.state.bestScore, this.state.score),
      }),
      { intervalMs: 12000 }
    );

    // Preload audio buffers
    void this.audio.preload();

    this.hud = new ReactorHud({
      onStart: () => this.startGame(),
      onRestart: () => this.restartGame(),
      onAdjustBase: (d) => this.adjustBase(d),
      onAdjustExp: (d) => this.adjustExp(d),
      onCyclePrimeBase: (i) => this.cyclePrimeBase(i),
      onAdjustPrimeExp: (i, d) => this.adjustPrimeExp(i, d),
      onSubmit: () => this.submitCurrent(),
      onToggleMute: () => this.toggleMute(),
    });

    this.scene = new ReactorScene();
    this.scene.bindExternal(
      () => this.state,
      () => {
        this.hud.setReady();
        this.hud.render(this.state);
      }
    );

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#070d18',
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      scene: [this.scene],
    });

    this.bindKeyboard();
    this.bindWebGLContextLost();
    this.exposeWindowHandle();

    this.lastRafTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1000));
      this.lastRafTime = now;
      if (!this.paused) {
        this.stepSimulation(dt);
        this.pollGamepad();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private bindWebGLContextLost(): void {
    window.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
      },
      false
    );
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) return;

      if (this.state.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }

      if (this.state.screen === 'gameover') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyR') {
          e.preventDefault();
          this.restartGame();
        }
        return;
      }

      // Playing controls
      if (e.code === 'KeyM') {
        this.toggleMute();
        return;
      }

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.submitCurrent();
        return;
      }

      if (this.state.challenge.mode === 'exponent') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          this.adjustBase(-1);
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          this.adjustBase(1);
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          this.adjustExp(1);
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          this.adjustExp(-1);
        }
      } else {
        // Quick keyboard control for prime slots 0 & 1
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          this.adjustPrimeExp(0, -1);
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          this.adjustPrimeExp(0, 1);
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          if (this.state.primeSlots.length > 1) this.adjustPrimeExp(1, 1);
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          if (this.state.primeSlots.length > 1) this.adjustPrimeExp(1, -1);
        }
      }
    });
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressed = (idx: number): boolean => {
      const now = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(this.lastGamepadButtons[idx]);
      this.lastGamepadButtons[idx] = now;
      return now && !prev;
    };

    if (this.state.screen === 'title' && (pressed(0) || pressed(9))) {
      this.startGame();
      return;
    }
    if (this.state.screen === 'gameover' && (pressed(0) || pressed(9))) {
      this.restartGame();
      return;
    }
    if (this.state.screen !== 'playing') return;

    if (pressed(0)) this.submitCurrent();
    if (this.state.challenge.mode === 'exponent') {
      if (pressed(14)) this.adjustBase(-1);
      if (pressed(15)) this.adjustBase(1);
      if (pressed(12)) this.adjustExp(1);
      if (pressed(13)) this.adjustExp(-1);
    } else {
      if (pressed(14)) this.adjustPrimeExp(0, -1);
      if (pressed(15)) this.adjustPrimeExp(0, 1);
      if (pressed(12) && this.state.primeSlots.length > 1) this.adjustPrimeExp(1, 1);
      if (pressed(13) && this.state.primeSlots.length > 1) this.adjustPrimeExp(1, -1);
    }
  }

  private syncPlayerMirror(): void {
    this.state.player.base = this.state.base;
    this.state.player.exp = this.state.exp;
    this.state.player.heat = Math.round(this.state.heat * 10) / 10;
    this.state.player.overdrive = this.state.overdrive;
  }

  public startGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('resonance_chime', { volume: 0.65 });
    this.resetRun();
  }

  public restartGame(): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('cooling_whoosh', { volume: 0.75 });
    this.resetRun();
  }

  private resetRun(): void {
    const ch = generateChallenge(0, -1);
    this.state.screen = 'playing';
    this.state.score = 0;
    this.state.stage = 1;
    this.state.checksCleared = 0;
    this.state.streak = 0;
    this.state.overdrive = 1;
    this.state.heat = 20;
    this.state.lives = 1;
    this.state.base = 2;
    this.state.exp = 2;
    this.state.challenge = ch;
    this.state.primeSlots = makeDefaultPrimeSlots(ch);
    this.state.stallTimer = 0;
    this.state.resonanceTimer = 0;
    this.state.driftFlashTimer = 0;
    this.state.feedback = {
      kind: 'ok',
      message: 'CHAMBER ONLINE — Match 16 MW using Base ^ Exponent!',
      timer: 3.0,
    };
    this.amberSoundTimer = 0;
    this.steamSoundTimer = 0;
    this.driftTimer = 6.5;
    this.syncPlayerMirror();
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  public adjustBase(delta: number): void {
    if (this.state.screen !== 'playing' || this.state.challenge.mode !== 'exponent') return;
    this.setBase(this.state.base + delta);
  }

  public setBase(v: number): void {
    const next = Math.max(MIN_BASE, Math.min(MAX_BASE, Math.round(v)));
    if (next === this.state.base) return;
    this.state.base = next;
    this.syncPlayerMirror();
    this.audio.play('dial_click', { rate: 0.92 + next * 0.025 });
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  public adjustExp(delta: number): void {
    if (this.state.screen !== 'playing' || this.state.challenge.mode !== 'exponent') return;
    this.setExp(this.state.exp + delta);
  }

  public setExp(v: number): void {
    const next = Math.max(MIN_EXP, Math.min(MAX_EXP, Math.round(v)));
    if (next === this.state.exp) return;
    this.state.exp = next;
    this.syncPlayerMirror();
    this.audio.play('dial_click', { rate: 1.0 + next * 0.05 });
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  public cyclePrimeBase(slotIndex: number): void {
    if (this.state.screen !== 'playing' || this.state.challenge.mode !== 'prime') return;
    const slot = this.state.primeSlots[slotIndex];
    if (!slot) return;
    slot.base = nextPrimeValue(slot.base);
    this.audio.play('dial_click', { rate: 1.05 });
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  public adjustPrimeExp(slotIndex: number, delta: number): void {
    if (this.state.screen !== 'playing' || this.state.challenge.mode !== 'prime') return;
    const slot = this.state.primeSlots[slotIndex];
    if (!slot) return;
    const next = Math.max(1, Math.min(6, slot.exp + delta));
    if (next === slot.exp) return;
    slot.exp = next;
    this.audio.play('dial_click', { rate: 1.0 + next * 0.04 });
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  public setPrimeSlot(slotIndex: number, base: number, exp: number): void {
    const slot = this.state.primeSlots[slotIndex];
    if (!slot) return;
    slot.base = base;
    slot.exp = Math.max(1, Math.min(6, Math.round(exp)));
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  public toggleMute(): void {
    this.state.muted = this.audio.toggleMute();
    this.hud.render(this.state);
  }

  public submitCurrent(): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();

    if (this.state.challenge.mode === 'exponent') {
      const res = evaluateExponentSubmission(
        this.state.challenge,
        this.state.base,
        this.state.exp
      );
      if (res.status === 'correct') {
        this.handleCheckCleared(res.message);
      } else if (res.status === 'mult_trap') {
        this.handleTurbineStall(res.message);
      } else {
        this.handleMismatch(res.message);
      }
    } else {
      const res = evaluatePrimeSubmission(this.state.challenge, this.state.primeSlots);
      if (res.status === 'correct') {
        this.handleCheckCleared(res.message);
      } else if (res.status === 'mult_trap') {
        this.handleTurbineStall(res.message);
      } else {
        this.handleMismatch(res.message);
      }
    }
  }

  private handleCheckCleared(msg: string): void {
    this.state.checksCleared += 1;
    this.state.streak += 1;
    const prevOverdrive = this.state.overdrive;
    this.state.overdrive = Math.min(4, 1 + Math.floor(this.state.streak / 2));
    this.state.stage = Math.floor(this.state.checksCleared / 3) + 1;

    const basePts = this.state.challenge.mode === 'prime' ? 150 : 100;
    const gain = basePts * this.state.overdrive;
    this.state.score += gain;

    if (this.state.score > this.state.bestScore) {
      this.state.bestScore = this.state.score;
      void saveState('best_score', this.state.bestScore);
    }

    const coolAmount = this.state.overdrive >= 3 ? 28 : 22;
    this.state.heat = Math.max(8, this.state.heat - coolAmount);
    this.state.resonanceTimer = 0.85;
    this.state.stallTimer = 0;

    this.state.feedback = { kind: 'ok', message: msg, timer: 2.6 };

    this.audio.play('resonance_chime', { volume: 0.78 });
    this.audio.play('cooling_whoosh', { volume: 0.55 });
    if (this.state.overdrive > prevOverdrive) {
      this.audio.play('overdrive_boost', { volume: 0.72 });
    }
    this.scene?.triggerResonance(gain, coolAmount, this.state.overdrive);

    // Advance to next challenge
    const prevTarget =
      this.state.challenge.mode === 'exponent'
        ? this.state.challenge.target
        : this.state.challenge.product;
    const nextCh = generateChallenge(this.state.checksCleared, prevTarget);
    this.state.challenge = nextCh;

    if (nextCh.mode === 'exponent') {
      // Reset dials gently near a safe starting point that doesn't already equal target
      this.state.base = nextCh.canonicalBase === 2 ? 2 : Math.max(2, Math.min(5, nextCh.canonicalBase - 1));
      this.state.exp = nextCh.allowExpOneOrZero ? 2 : 2;
      if (Math.pow(this.state.base, this.state.exp) === nextCh.target) {
        this.state.exp = 3;
      }
      this.state.primeSlots = [];
    } else {
      this.state.primeSlots = makeDefaultPrimeSlots(nextCh);
    }

    this.driftTimer = Math.max(4.5, 7.2 - this.state.stage * 0.35);
    this.syncPlayerMirror();
    this.scene?.triggerDialPulse();
    this.hud.render(this.state);
  }

  private handleTurbineStall(msg: string): void {
    this.state.streak = 0;
    this.state.overdrive = 1;
    this.state.stallTimer = 1.1;
    this.state.heat = Math.min(100, this.state.heat + 22);
    this.state.feedback = { kind: 'stall', message: msg, timer: 4.0 };

    this.audio.play('turbine_stall', { volume: 0.85 });
    this.scene?.triggerTurbineStall();

    this.checkOverheat();
    this.syncPlayerMirror();
    this.hud.render(this.state);
  }

  private handleMismatch(msg: string): void {
    this.state.streak = 0;
    this.state.overdrive = 1;
    this.state.heat = Math.min(100, this.state.heat + 14);
    this.state.feedback = { kind: 'warn', message: msg, timer: 3.0 };

    this.audio.play('error_buzz', { volume: 0.72 });
    this.scene?.triggerMismatch();

    this.checkOverheat();
    this.syncPlayerMirror();
    this.hud.render(this.state);
  }

  private checkOverheat(): void {
    if (this.state.heat >= 100 && this.state.screen === 'playing') {
      this.state.heat = 100;
      this.state.lives = 0;
      this.state.screen = 'gameover';
      if (this.state.score > this.state.bestScore) {
        this.state.bestScore = this.state.score;
        void saveState('best_score', this.state.bestScore);
      }
      this.audio.play('gameover_shutdown', { volume: 0.85 });
    }
  }

  public stepSimulation(dt: number): void {
    if (this.state.feedback.timer > 0) {
      this.state.feedback.timer = Math.max(0, this.state.feedback.timer - dt);
    }
    if (this.state.stallTimer > 0) {
      this.state.stallTimer = Math.max(0, this.state.stallTimer - dt);
    }
    if (this.state.resonanceTimer > 0) {
      this.state.resonanceTimer = Math.max(0, this.state.resonanceTimer - dt);
    }
    if (this.state.driftFlashTimer > 0) {
      this.state.driftFlashTimer = Math.max(0, this.state.driftFlashTimer - dt);
    }

    if (this.state.screen !== 'playing') {
      return;
    }

    // Passive heat climb (scales gently with stage; slower when in Overdrive)
    const heatRate =
      (2.1 + Math.min(3.5, (this.state.stage - 1) * 0.45)) *
      (this.state.overdrive >= 3 ? 0.82 : 1.0);
    this.state.heat = Math.min(100, this.state.heat + heatRate * dt);

    // Amber warning pulse audio when hot
    if (this.state.heat >= 62) {
      this.amberSoundTimer -= dt;
      if (this.amberSoundTimer <= 0) {
        this.audio.play('amber_pulse', { volume: 0.32 });
        this.amberSoundTimer = Phaser.Math.Linear(1.7, 0.55, (this.state.heat - 62) / 38);
      }
    }

    // Steam hiss audio when heat > 55
    if (this.state.heat >= 55) {
      this.steamSoundTimer -= dt;
      if (this.steamSoundTimer <= 0) {
        this.audio.play('steam_hiss', { volume: 0.28 });
        this.steamSoundTimer = 3.2 + Math.random() * 2.5;
      }
    }

    // Magnetic dial drift when heat >= 72%
    if (this.state.heat >= 72) {
      this.driftTimer -= dt;
      if (this.driftTimer <= 0) {
        this.driftTimer = 6.5;
        this.applyMagneticDrift();
      }
    }

    this.checkOverheat();
    this.syncPlayerMirror();
    this.hud.render(this.state);
  }

  private applyMagneticDrift(): void {
    this.state.driftFlashTimer = 0.65;
    this.audio.play('magnetic_drift', { volume: 0.65 });

    if (this.state.challenge.mode === 'exponent') {
      const nudgeExp = Math.random() > 0.45;
      if (nudgeExp) {
        const dir = this.state.exp >= MAX_EXP ? -1 : this.state.exp <= 1 ? 1 : Math.random() > 0.5 ? 1 : -1;
        this.state.exp = Math.max(MIN_EXP, Math.min(MAX_EXP, this.state.exp + dir));
        this.scene?.triggerMagneticDrift(`EXP ${dir > 0 ? '+1' : '-1'}`);
      } else {
        const dir = this.state.base >= MAX_BASE ? -1 : this.state.base <= 2 ? 1 : Math.random() > 0.5 ? 1 : -1;
        this.state.base = Math.max(MIN_BASE, Math.min(MAX_BASE, this.state.base + dir));
        this.scene?.triggerMagneticDrift(`BASE ${dir > 0 ? '+1' : '-1'}`);
      }
    } else if (this.state.primeSlots.length > 0) {
      const idx = Math.floor(Math.random() * this.state.primeSlots.length);
      const sl = this.state.primeSlots[idx];
      const dir = sl.exp >= 6 ? -1 : sl.exp <= 1 ? 1 : Math.random() > 0.5 ? 1 : -1;
      sl.exp = Math.max(1, Math.min(6, sl.exp + dir));
      this.scene?.triggerMagneticDrift(`SLOT ${idx + 1} EXP ${dir > 0 ? '+1' : '-1'}`);
    }
    this.scene?.triggerDialPulse();
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: this.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
          this.scene?.stepVisuals(dt);
        }
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
        this.lastRafTime = performance.now();
      },
      startGame: () => this.startGame(),
      restartGame: () => this.restartGame(),
      setBase: (v: number) => this.setBase(v),
      setExp: (v: number) => this.setExp(v),
      setPrimeSlot: (i: number, b: number, e: number) => this.setPrimeSlot(i, b, e),
      submitCurrent: () => this.submitCurrent(),
    };
  }
}

const app = new ExponentReactorApp();
void app.boot();
