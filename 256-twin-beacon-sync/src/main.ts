import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { AudioController } from './audio';
import { createShiftPuzzle, evaluateAttempt } from './math/factors';
import { CoastScene } from './scenes/CoastScene';
import type {
  AttemptResult,
  GameModeOption,
  GameStateSnapshot,
  SaveData,
  ScreenState,
  ShiftPuzzle,
} from './types';
import { ConsoleUI } from './ui/ConsoleUI';

const TOTAL_WATCH_SHIFTS = 10;
const MAX_LIVES = 3;

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  highScore: 0,
  bestStreak: 0,
  totalShiftsCleared: 0,
  preferredMode: 'mixed',
};

class TwinBeaconGame {
  private phaserGame: Phaser.Game;
  private scene: CoastScene;
  private ui: ConsoleUI;
  private audio: AudioController;

  private screen: ScreenState = 'title';
  private modeOption: GameModeOption = 'mixed';
  private score = 0;
  private highScore = 0;
  private lives = MAX_LIVES;
  private streak = 0;
  private runBestStreak = 0;
  private shiftsCleared = 0;
  private shiftNumber = 1;
  private endlessMode = false;

  private puzzle: ShiftPuzzle;
  private dialValue = 1;
  private selectedFactorIds: string[] = [];
  private timeRemaining = 45;
  private paused = false;
  private transitionTimer = 0;
  private feedbackClearTimer = 0;
  private saveData: SaveData = { ...DEFAULT_SAVE };

  // Gamepad polling state
  private gpCooldown = 0;
  private lastSubmitPressed = false;
  private lastPausePressed = false;

  constructor() {
    this.audio = new AudioController();
    this.puzzle = createShiftPuzzle(1, 'mixed');
    this.scene = new CoastScene();

    this.ui = new ConsoleUI({
      onStartGame: (mode) => this.startGame(mode),
      onDialChange: (val) => this.setDial(val),
      onToggleFactor: (id) => this.toggleFactor(id),
      onClearFactors: () => this.clearFactors(),
      onSubmit: () => this.submit(),
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
      },
      onReturnTitle: () => this.returnToTitle(),
      onContinueEndless: () => this.continueEndless(),
    });

    this.ui.setReady(false);
    this.ui.setMuted(this.audio.isMuted());

    let sceneBooted = false;
    this.scene.setCallbacks(
      () => {
        if (!sceneBooted) {
          sceneBooted = true;
          this.ui.setReady(true);
          this.scene.setTitleMode(this.screen === 'title');
          this.syncAllViews();
        }
      },
      (isEast) => {
        if (this.screen === 'playing' && !this.paused) {
          this.audio.playBeaconPing(isEast);
        }
      },
      () => this.paused,
    );

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#091224',
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true,
      },
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      scene: [this.scene],
    };

    this.phaserGame = new Phaser.Game(config);

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.bindKeyboard();
    this.hydrateStorage();
    this.registerWindowHandle();
    this.startLogicTicker();
  }

  private async hydrateStorage(): Promise<void> {
    try {
      const loaded = await loadState<Partial<SaveData>>('twin_beacon_save', DEFAULT_SAVE);
      this.saveData = {
        ...DEFAULT_SAVE,
        ...loaded,
        highScore: Number.isFinite(loaded?.highScore) ? Number(loaded.highScore) : 0,
        bestStreak: Number.isFinite(loaded?.bestStreak) ? Number(loaded.bestStreak) : 0,
        totalShiftsCleared: Number.isFinite(loaded?.totalShiftsCleared)
          ? Number(loaded.totalShiftsCleared)
          : 0,
        preferredMode:
          loaded?.preferredMode === 'lcm' || loaded?.preferredMode === 'gcf'
            ? loaded.preferredMode
            : 'mixed',
      };
      this.highScore = this.saveData.highScore;
      this.modeOption = this.saveData.preferredMode;
      this.ui.setSelectedMode(this.modeOption);
      this.ui.updateHud(this.getStateSnapshot());
    } catch {
      // Fallback to default save
    }

    registerAutoSave(
      () => ({
        twin_beacon_save: {
          ...this.saveData,
          highScore: Math.max(this.highScore, this.score),
          bestStreak: Math.max(this.saveData.bestStreak, this.runBestStreak),
          preferredMode: this.modeOption,
        },
      }),
      { intervalMs: 12000 },
    );
  }

  private persistMilestone(): void {
    this.highScore = Math.max(this.highScore, this.score);
    this.saveData = {
      ...this.saveData,
      highScore: this.highScore,
      bestStreak: Math.max(this.saveData.bestStreak, this.runBestStreak),
      totalShiftsCleared: this.saveData.totalShiftsCleared + 1,
      preferredMode: this.modeOption,
    };
    void saveState('twin_beacon_save', this.saveData);
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startGame(this.modeOption);
        }
        return;
      }

      if (this.screen !== 'playing') {
        if (e.code === 'Enter') {
          e.preventDefault();
          this.startGame(this.modeOption);
        }
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePause();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        this.submit();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        this.setDial(this.dialValue + 1);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        this.setDial(this.dialValue - 1);
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        this.setDial(this.dialValue + 5);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        this.setDial(this.dialValue - 5);
      } else if (e.code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.ui.setMuted(muted);
      }
    });
  }

  private startLogicTicker(): void {
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1000));
      lastTs = now;
      this.stepLogic(dt);
      this.pollGamepad(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const gp = pads.find((p) => p && p.connected);
    if (!gp) return;

    if (this.gpCooldown > 0) this.gpCooldown = Math.max(0, this.gpCooldown - dt);

    const submitNow = Boolean(gp.buttons[0]?.pressed);
    const pauseNow = Boolean(gp.buttons[9]?.pressed || gp.buttons[2]?.pressed);

    if (this.screen === 'title' && submitNow && !this.lastSubmitPressed) {
      this.startGame(this.modeOption);
    } else if (this.screen === 'playing') {
      if (submitNow && !this.lastSubmitPressed) this.submit();
      if (pauseNow && !this.lastPausePressed) this.togglePause();

      const axisX = gp.axes[0] ?? 0;
      const dLeft = Boolean(gp.buttons[14]?.pressed) || axisX < -0.5;
      const dRight = Boolean(gp.buttons[15]?.pressed) || axisX > 0.5;
      if (this.gpCooldown <= 0) {
        if (dRight) {
          this.setDial(this.dialValue + 1);
          this.gpCooldown = 0.14;
        } else if (dLeft) {
          this.setDial(this.dialValue - 1);
          this.gpCooldown = 0.14;
        }
      }
    }

    this.lastSubmitPressed = submitNow;
    this.lastPausePressed = pauseNow;
  }

  public startGame(mode: GameModeOption = this.modeOption): void {
    this.audio.unlockAndStartBgm();
    this.modeOption = mode;
    this.screen = 'playing';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.streak = 0;
    this.runBestStreak = 0;
    this.shiftsCleared = 0;
    this.shiftNumber = 1;
    this.endlessMode = false;
    this.paused = false;
    this.transitionTimer = 0;
    this.feedbackClearTimer = 0;

    this.ui.setSelectedMode(mode);
    this.scene.setTitleMode(false);
    this.loadShift(1);
    this.audio.playPauseTick(false);
  }

  public continueEndless(): void {
    this.audio.unlockAndStartBgm();
    this.endlessMode = true;
    this.screen = 'playing';
    this.paused = false;
    this.transitionTimer = 0;
    this.scene.setTitleMode(false);
    this.loadShift(this.shiftNumber + 1);
  }

  public returnToTitle(): void {
    this.screen = 'title';
    this.paused = false;
    this.scene.setTitleMode(true);
    this.ui.showFeedback(null);
    this.ui.updateHud(this.getStateSnapshot());
  }

  private loadShift(num: number): void {
    this.shiftNumber = num;
    this.puzzle = createShiftPuzzle(num, this.modeOption);
    this.timeRemaining = this.puzzle.timeLimit;
    this.selectedFactorIds = [];
    // Start dial at a neutral non-answer value
    this.dialValue = this.puzzle.mode === 'lcm' ? Math.max(this.puzzle.a, this.puzzle.b) : 2;
    if (this.dialValue === this.puzzle.answer) {
      this.dialValue = Math.max(1, this.dialValue - 1);
    }
    this.paused = false;
    this.scene.setPuzzle(this.puzzle, this.dialValue);
    this.ui.showFeedback(null);
    this.syncAllViews();
  }

  public setDial(value: number): void {
    if (this.screen !== 'playing' || this.transitionTimer > 0) return;
    const clamped = Math.max(1, Math.min(this.puzzle.maxDial, Math.floor(value)));
    if (clamped !== this.dialValue) {
      this.dialValue = clamped;
      this.audio.playDialClick(clamped);
      this.scene.setDialValue(clamped);
      this.ui.renderDial(this.puzzle, clamped);
      this.syncHandleState();
    }
  }

  private toggleFactor(factorId: string): void {
    if (this.screen !== 'playing' || this.transitionTimer > 0) return;
    const idx = this.selectedFactorIds.indexOf(factorId);
    const becomingActive = idx === -1;
    if (becomingActive) {
      this.selectedFactorIds.push(factorId);
    } else {
      this.selectedFactorIds.splice(idx, 1);
    }
    this.audio.playFactorToggle(becomingActive);

    // Multiply selected prime factors and sync the rotary dial automatically
    if (this.selectedFactorIds.length > 0) {
      const selectedSet = new Set(this.selectedFactorIds);
      const product = this.puzzle.venn.allTokens
        .filter((t) => selectedSet.has(t.id))
        .reduce((acc, t) => acc * t.prime, 1);
      const clamped = Math.max(1, Math.min(this.puzzle.maxDial, product));
      this.dialValue = clamped;
      this.scene.setDialValue(clamped);
      this.ui.renderDial(this.puzzle, clamped);
    }

    this.ui.renderVennChips(this.puzzle, this.selectedFactorIds);
    this.syncHandleState();
  }

  private clearFactors(): void {
    if (this.screen !== 'playing' || this.transitionTimer > 0) return;
    this.selectedFactorIds = [];
    this.audio.playFactorToggle(false);
    this.ui.renderVennChips(this.puzzle, this.selectedFactorIds);
    this.syncHandleState();
  }

  public togglePause(): void {
    if (this.screen !== 'playing' || this.transitionTimer > 0) return;
    this.paused = !this.paused;
    this.audio.playPauseTick(this.paused);
    this.ui.updateHud(this.getStateSnapshot());
    this.syncHandleState();
  }

  public submit(): AttemptResult | null {
    if (this.screen !== 'playing' || this.transitionTimer > 0) return null;

    if (this.paused) {
      this.paused = false;
    }

    const result = evaluateAttempt(this.puzzle, this.dialValue);
    this.ui.showFeedback(result);

    if (result.correct) {
      this.streak += 1;
      this.runBestStreak = Math.max(this.runBestStreak, this.streak);
      this.shiftsCleared += 1;

      const timeBonus = Math.round(this.timeRemaining * 3);
      const streakBonus = (this.streak - 1) * 50;
      const totalEarned = 150 + timeBonus + streakBonus;
      this.score += totalEarned;
      this.persistMilestone();

      if (this.puzzle.mode === 'lcm') {
        this.audio.playHarmony();
      } else {
        this.audio.playCratePack();
      }
      navigator.vibrate?.([18, 30, 22]);

      this.scene.triggerFeedback(result, totalEarned);
      this.transitionTimer = 1.45;
      this.feedbackClearTimer = 0;
    } else {
      this.streak = 0;
      // Gentle time penalty so students can learn from feedback and retry without instant loss
      this.timeRemaining = Math.max(1, this.timeRemaining - 4);
      this.audio.playMismatch();
      navigator.vibrate?.(25);
      this.scene.triggerFeedback(result, 0);
      this.feedbackClearTimer = 4.2;
    }

    this.ui.updateHud(this.getStateSnapshot());
    this.syncHandleState();
    return result;
  }

  public stepLogic(dt: number): void {
    if (this.screen !== 'playing') return;

    if (this.transitionTimer > 0) {
      this.transitionTimer -= dt;
      if (this.transitionTimer <= 0) {
        this.transitionTimer = 0;
        if (!this.endlessMode && this.shiftNumber >= TOTAL_WATCH_SHIFTS) {
          this.screen = 'victory';
          this.highScore = Math.max(this.highScore, this.score);
          this.ui.showEndScreen(
            true,
            this.score,
            this.highScore,
            this.shiftsCleared,
            this.runBestStreak,
          );
          this.ui.updateHud(this.getStateSnapshot());
        } else {
          this.loadShift(this.shiftNumber + 1);
        }
      }
      this.syncHandleState();
      return;
    }

    if (this.feedbackClearTimer > 0) {
      this.feedbackClearTimer -= dt;
      if (this.feedbackClearTimer <= 0) {
        this.ui.showFeedback(null);
      }
    }

    if (!this.paused) {
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this.timeRemaining <= 0) {
        this.lives -= 1;
        this.streak = 0;
        this.audio.playMismatch();
        if (this.lives <= 0) {
          this.screen = 'gameover';
          this.highScore = Math.max(this.highScore, this.score);
          this.ui.showEndScreen(
            false,
            this.score,
            this.highScore,
            this.shiftsCleared,
            this.runBestStreak,
          );
          this.ui.updateHud(this.getStateSnapshot());
        } else {
          this.ui.showFeedback({
            correct: false,
            status: 'phase_mismatch',
            headline: 'SIGNAL LOST — NEW SHIFT',
            detail: `The answer was ${this.puzzle.answer}. Keep one lantern lit and press on!`,
          });
          this.transitionTimer = 1.6;
        }
      }
    }

    this.ui.updateHud(this.getStateSnapshot());
    this.syncHandleState();
  }

  private syncAllViews(): void {
    this.ui.renderPuzzle(this.puzzle, this.selectedFactorIds, this.dialValue);
    this.ui.updateHud(this.getStateSnapshot());
    this.syncHandleState();
  }

  private getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: MAX_LIVES,
      streak: this.streak,
      shiftNumber: this.shiftNumber,
      totalShifts: TOTAL_WATCH_SHIFTS,
      modeOption: this.modeOption,
      shiftMode: this.puzzle.mode,
      paused: this.paused,
      timeRemaining: Math.round(this.timeRemaining * 100) / 100,
      dialValue: this.dialValue,
      targetAnswer: this.puzzle.answer,
      a: this.puzzle.a,
      b: this.puzzle.b,
      selectedFactorIds: [...this.selectedFactorIds],
      player: {
        dialValue: this.dialValue,
        paused: this.paused,
        streak: this.streak,
      },
    };
  }

  private syncHandleState(): void {
    if (window.game) {
      window.game.state = this.getStateSnapshot();
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.getStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const stepDt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepLogic(stepDt);
          this.scene.stepSimulation(stepDt);
        }
        this.syncHandleState();
      },
      pause: () => {
        if (this.screen === 'playing' && !this.paused) this.togglePause();
      },
      resume: () => {
        if (this.screen === 'playing' && this.paused) this.togglePause();
      },
      startGame: (mode?: GameModeOption) => this.startGame(mode),
      setDial: (val: number) => this.setDial(val),
      submit: () => this.submit(),
    };
  }
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness rejects
    }
  }
  new TwinBeaconGame();
}

void boot();
