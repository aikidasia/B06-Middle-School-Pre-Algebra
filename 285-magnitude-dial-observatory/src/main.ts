import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { GameHandle, Mission, ObservatoryState } from './types';
import {
  EXPEDITION_MISSIONS,
  cleanFloat,
  formatCoeff,
  generateEndlessMission,
  isEquivalentSci,
  isNormalizedCoeff,
  shiftSci,
} from './math/missions';
import { ObservatoryAudio } from './audio';
import { ObservatoryScene } from './scenes/ObservatoryScene';
import { ObservatoryUI } from './ui/ObservatoryUI';

const HIGH_SCORE_KEY = 'mdo_high_score';

class MagnitudeDialController {
  private game!: Phaser.Game;
  private scene!: ObservatoryScene;
  private ui!: ObservatoryUI;
  private audio = new ObservatoryAudio();
  private paused = false;
  private currentMissionMissed = false;

  public state: ObservatoryState = {
    screen: 'title',
    mode: 'expedition',
    score: 0,
    highScore: 0,
    lives: 3,
    maxLives: 3,
    multiplier: 1,
    streak: 0,
    maxStreak: 0,
    missionIndex: 0,
    totalExpeditionMissions: EXPEDITION_MISSIONS.length,
    completedCount: 0,
    attemptsCount: 0,
    scale: 'telescope',
    currentMission: null,
    playerCoeff: 45,
    playerExp: 6,
    alignCoeffB: 0,
    alignExpB: 0,
    isAligned: true,
    isNormalized: false,
    isBlurred: true,
    needsReindex: false,
    player: {
      scale: 'telescope',
      coeff: 45,
      exp: 6,
      focused: false,
    },
  };

  public async boot(): Promise<void> {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    // Hydrate saved high score safely
    try {
      const saved = await loadState<number>(HIGH_SCORE_KEY, 0);
      if (Number.isFinite(saved) && saved > 0) {
        this.state.highScore = Math.floor(saved);
      }
    } catch {
      // Ignore storage error
    }

    const uiLayer = document.getElementById('ui-layer')!;
    this.ui = new ObservatoryUI(uiLayer, {
      onStartExpedition: () => this.startGame('expedition'),
      onStartEndless: () => this.startGame('endless'),
      onToggleScale: () => this.toggleScale(),
      onToggleMute: () => {
        this.audio.unlockAndStart();
        const m = this.audio.toggleMute();
        this.ui.setMuted(m);
      },
      onShiftDecimal: (dir) => this.shiftDecimal(dir),
      onAdjustCoeff: (delta) => this.adjustCoeff(delta),
      onSetCoeffDirect: (val) => this.setCoeffDirect(val),
      onAdjustExp: (delta) => this.adjustExp(delta),
      onAlignTermB: (dir) => this.alignTermB(dir),
      onSubmit: () => this.submitAnswer(),
      onResetDial: () => this.resetCurrentDial(),
    });
    this.ui.setSceneReady(false);
    this.ui.setMuted(this.audio.isMuted());

    this.scene = new ObservatoryScene();
    this.scene.setCallbacks({
      onDialStep: (dir) => this.shiftDecimal(dir),
      onReady: () => {
        this.ui.setSceneReady(true);
        this.syncVisuals();
        this.ui.render(this.state);
      },
    });

    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'phaser-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#050b16',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    // Handle WebGL context loss gracefully
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.bindKeyboard();
    this.registerWindowHandle();
    this.ui.render(this.state);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.state.screen !== 'playing') {
        if ((e.key === 'Enter' || e.key === ' ') && this.state.screen === 'title') {
          e.preventDefault();
          this.startGame('expedition');
        }
        return;
      }
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      if (activeTag === 'input') return;

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        this.shiftDecimal(1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        this.shiftDecimal(-1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (this.state.currentMission?.type !== 'normalize' && !this.state.needsReindex) {
          this.adjustExp(1);
        }
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        if (this.state.currentMission?.type !== 'normalize' && !this.state.needsReindex) {
          this.adjustExp(-1);
        }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        this.toggleScale();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.submitAnswer();
      }
    });
  }

  public startGame(mode: 'expedition' | 'endless' = 'expedition'): void {
    this.audio.unlockAndStart();
    this.audio.playSwitch();

    this.state.screen = 'playing';
    this.state.mode = mode;
    this.state.score = 0;
    this.state.lives = this.state.maxLives;
    this.state.multiplier = 1;
    this.state.streak = 0;
    this.state.maxStreak = 0;
    this.state.missionIndex = 0;
    this.state.completedCount = 0;
    this.state.attemptsCount = 0;

    this.loadMission(0);
  }

  private loadMission(index: number): void {
    const mission: Mission =
      this.state.mode === 'expedition'
        ? EXPEDITION_MISSIONS[index]
        : generateEndlessMission(index + 1);

    this.state.missionIndex = index;
    this.state.currentMission = mission;
    this.state.scale = mission.scale;
    this.state.needsReindex = false;
    this.currentMissionMissed = false;

    if (mission.type === 'normalize') {
      this.state.playerCoeff = mission.termA.coeff;
      this.state.playerExp = mission.termA.exp;
      this.state.alignCoeffB = 0;
      this.state.alignExpB = 0;
      this.state.isAligned = true;
    } else if (mission.type === 'multiply' || mission.type === 'divide') {
      this.state.playerCoeff = 1;
      this.state.playerExp =
        mission.type === 'multiply'
          ? mission.termA.exp + (mission.termB?.exp ?? 0)
          : mission.termA.exp - (mission.termB?.exp ?? 0);
      this.state.alignCoeffB = mission.termB?.coeff ?? 1;
      this.state.alignExpB = mission.termB?.exp ?? 0;
      this.state.isAligned = true;
    } else {
      // add / subtract
      this.state.playerCoeff = mission.termA.coeff;
      this.state.playerExp = mission.termA.exp;
      this.state.alignCoeffB = mission.termB?.coeff ?? 0;
      this.state.alignExpB = mission.termB?.exp ?? mission.termA.exp;
      this.state.isAligned = this.state.alignExpB === mission.termA.exp;
    }

    this.recomputeFocusState();
    this.ui.setFeedback(
      mission.type === 'normalize'
        ? 'Shift the decimal until 1 ≤ a < 10 to sharpen the lens.'
        : mission.type === 'add' || mission.type === 'subtract'
          ? 'Align Term B’s power of 10 first, then combine & normalize.'
          : 'Dial the result coefficient & power of 10, then Lock In.',
      'neutral'
    );
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public resetCurrentDial(): void {
    if (!this.state.currentMission) return;
    this.audio.playDial();
    this.loadMission(this.state.missionIndex);
  }

  public toggleScale(): void {
    this.audio.unlockAndStart();
    this.audio.playSwitch();
    this.state.scale = this.state.scale === 'telescope' ? 'microscope' : 'telescope';
    this.state.player.scale = this.state.scale;
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public shiftDecimal(dir: 1 | -1): void {
    if (this.state.screen !== 'playing' || !this.state.currentMission) return;
    this.audio.unlockAndStart();
    const next = shiftSci(this.state.playerCoeff, this.state.playerExp, dir);
    if (next.exp > 30 || next.exp < -30) return;

    this.state.playerCoeff = next.coeff;
    this.state.playerExp = next.exp;
    this.recomputeFocusState();

    this.audio.playShift(dir);
    this.scene.triggerDialPulse(dir);
    if (this.state.isBlurred) {
      this.audio.playBlurWarn();
    }
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public adjustCoeff(delta: number): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStart();
    this.audio.playDial();
    this.state.playerCoeff = Math.max(0.01, cleanFloat(this.state.playerCoeff + delta));
    this.recomputeFocusState();
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public setCoeffDirect(val: number): void {
    if (this.state.screen !== 'playing' || !Number.isFinite(val) || val <= 0) return;
    this.audio.unlockAndStart();
    this.audio.playDial();
    this.state.playerCoeff = cleanFloat(val);
    this.recomputeFocusState();
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public adjustExp(delta: number): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStart();
    this.audio.playDial();
    this.state.playerExp = Phaser.Math.Clamp(this.state.playerExp + delta, -30, 30);
    this.recomputeFocusState();
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public alignTermB(dir: 1 | -1): void {
    const m = this.state.currentMission;
    if (this.state.screen !== 'playing' || !m || !m.termB) return;
    this.audio.unlockAndStart();
    const shifted = shiftSci(this.state.alignCoeffB, this.state.alignExpB, dir);
    if (Math.abs(shifted.exp - m.termA.exp) > 6) return;

    this.state.alignCoeffB = shifted.coeff;
    this.state.alignExpB = shifted.exp;
    this.state.isAligned = shifted.exp === m.termA.exp;
    this.audio.playShift(dir);

    if (this.state.isAligned) {
      this.state.playerExp = m.termA.exp;
      this.ui.setFeedback(
        `Aligned! Now ${m.type} ${formatCoeff(m.termA.coeff)} and ${formatCoeff(this.state.alignCoeffB)}.`,
        'good'
      );
    }
    this.recomputeFocusState();
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public setAnswer(coeff: number, exp: number): void {
    this.state.playerCoeff = cleanFloat(coeff);
    this.state.playerExp = Math.round(exp);
    if (this.state.currentMission && (this.state.currentMission.type === 'add' || this.state.currentMission.type === 'subtract')) {
      this.state.isAligned = true;
      this.state.alignExpB = this.state.currentMission.termA.exp;
    }
    this.recomputeFocusState();
    this.syncVisuals();
    this.ui.render(this.state);
  }

  public submitAnswer(): void {
    const m = this.state.currentMission;
    if (this.state.screen !== 'playing' || !m) return;
    this.audio.unlockAndStart();
    this.state.attemptsCount += 1;

    // 1. Check exponent alignment for add/subtract
    if ((m.type === 'add' || m.type === 'subtract') && !this.state.isAligned) {
      this.audio.playBlurWarn();
      this.ui.setFeedback(`Align Term B to 10^${m.termA.exp} first before combining!`, 'warn');
      this.ui.render(this.state);
      return;
    }

    const playerVal = { coeff: this.state.playerCoeff, exp: this.state.playerExp };
    const equiv = isEquivalentSci(playerVal, m.target);
    const norm = isNormalizedCoeff(this.state.playerCoeff);

    // 2. Numerically right, but UNNORMALIZED -> trigger educational Lens Blur Re-Index step!
    if (equiv && !norm) {
      this.state.needsReindex = true;
      this.audio.playBlurWarn();
      const dirHint =
        Math.abs(this.state.playerCoeff) >= 10
          ? 'Shift Left (÷10, Exp +1)'
          : 'Shift Right (×10, Exp −1)';
      this.ui.setFeedback(
        `Value is right, but lens is blurred! ${dirHint} so 1 ≤ a < 10.`,
        'warn'
      );
      this.syncVisuals();
      this.ui.render(this.state);
      return;
    }

    // 3. Exact normalized match -> LOCK IN!
    if (equiv && norm) {
      this.state.completedCount += 1;
      if (!this.currentMissionMissed) {
        this.state.streak += 1;
        this.state.maxStreak = Math.max(this.state.maxStreak, this.state.streak);
        this.state.multiplier = Math.min(5, 1 + this.state.streak);
      }
      const gained = (100 + m.tier * 50) * this.state.multiplier;
      this.state.score += gained;
      if (this.state.score > this.state.highScore) {
        this.state.highScore = this.state.score;
        saveState(HIGH_SCORE_KEY, this.state.highScore).catch(() => {});
      }

      this.audio.playFocusLock(this.state.multiplier);
      this.scene.triggerFocusLockEffect();
      this.ui.setFeedback(
        `FOCUS LOCKED! +${gained} pts (${formatCoeff(m.target.coeff)} × 10^${m.target.exp})`,
        'good'
      );

      // Advance to next mission or summary
      const nextIdx = this.state.missionIndex + 1;
      if (this.state.mode === 'expedition' && nextIdx >= EXPEDITION_MISSIONS.length) {
        this.audio.playLevelUp();
        this.state.screen = 'gameover';
        this.syncVisuals();
        this.ui.render(this.state);
      } else {
        this.loadMission(nextIdx);
      }
      return;
    }

    // 4. Incorrect value -> constructive math hint + lose 1 lens integrity + reset chain
    this.currentMissionMissed = true;
    this.state.streak = 0;
    this.state.multiplier = 1;
    this.state.lives = Math.max(0, this.state.lives - 1);
    this.audio.playError();

    if (this.state.lives <= 0) {
      this.state.screen = 'gameover';
      this.syncVisuals();
      this.ui.render(this.state);
      return;
    }

    let hint = 'Check both coefficient and power of 10.';
    if (m.type === 'multiply' && m.termB) {
      hint = `Multiply ${formatCoeff(m.termA.coeff)} × ${formatCoeff(m.termB.coeff)} and add exponents (${m.termA.exp} + ${m.termB.exp}).`;
    } else if (m.type === 'divide' && m.termB) {
      hint = `Divide ${formatCoeff(m.termA.coeff)} ÷ ${formatCoeff(m.termB.coeff)} and subtract exponents (${m.termA.exp} − ${m.termB.exp}).`;
    } else if (m.type === 'add' || m.type === 'subtract') {
      hint = `Combine ${formatCoeff(m.termA.coeff)} ${m.type === 'add' ? '+' : '−'} ${formatCoeff(this.state.alignCoeffB)} at 10^${m.termA.exp}.`;
    }
    this.ui.setFeedback(hint, 'err');
    this.syncVisuals();
    this.ui.render(this.state);
  }

  private recomputeFocusState(): void {
    const norm = isNormalizedCoeff(this.state.playerCoeff);
    this.state.isNormalized = norm;
    this.state.isBlurred = !norm || !this.state.isAligned;
    this.state.player = {
      scale: this.state.scale,
      coeff: this.state.playerCoeff,
      exp: this.state.playerExp,
      focused: !this.state.isBlurred,
    };
  }

  private computeBlurAmount(): number {
    if (this.state.screen !== 'playing') return 0;
    if (!this.state.isAligned) return 0.72;
    const c = Math.abs(this.state.playerCoeff);
    if (c <= 0) return 1;
    if (isNormalizedCoeff(c)) return 0;
    const logDist = Math.abs(Math.floor(Math.log10(c)));
    return Math.min(1, 0.42 + logDist * 0.22);
  }

  private syncVisuals(): void {
    if (!this.scene) return;
    const spec = this.state.currentMission?.specimen ?? 'spec_exoplanet';
    this.scene.setVisualState({
      scaleMode: this.state.scale,
      specimen: spec,
      blurAmount: this.computeBlurAmount(),
      multiplier: this.state.multiplier,
      isPlaying: this.state.screen === 'playing',
    });
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      state: this.state,
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.scene.stepSim(dt);
        }
      },
      pause: () => {
        this.paused = true;
        this.game?.loop?.sleep();
      },
      resume: () => {
        this.paused = false;
        this.game?.loop?.wake();
      },
      startGame: (mode) => this.startGame(mode),
      toggleScale: () => this.toggleScale(),
      shiftDecimal: (dir) => this.shiftDecimal(dir),
      setAnswer: (coeff, exp) => this.setAnswer(coeff, exp),
      submitAnswer: () => this.submitAnswer(),
    };
    window.game = handle;
  }
}

const controller = new MagnitudeDialController();
controller.boot();
