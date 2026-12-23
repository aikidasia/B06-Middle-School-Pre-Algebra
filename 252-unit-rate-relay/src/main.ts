import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { DispatchAudio } from './audio';
import { generateRelayLegs, TOTAL_LEGS } from './data/legs';
import { DispatchScene } from './scenes/DispatchScene';
import { GameStateSnapshot, LegOutcome, RelayLeg, SavedStats, ScreenMode } from './types';
import { DispatchUI } from './ui/DispatchUI';

const STARTING_BUDGET = 100;
const MAX_BUDGET = 120;
const PERFECT_BONUS = 10;
const WRONG_PENALTY = 30;
const STATS_KEY = 'unit_rate_relay_stats';

const DEFAULT_STATS: SavedStats = {
  schemaVersion: 1,
  bestScore: 0,
  bestBudget: 0,
  relaysCompleted: 0,
};

class UnitRateRelayApp {
  private phaserGame!: Phaser.Game;
  private scene!: DispatchScene;
  private ui!: DispatchUI;
  private audio: DispatchAudio;

  private screen: ScreenMode = 'title';
  private legs: RelayLeg[] = [];
  private legIndex = 0;
  private budget = STARTING_BUDGET;
  private score = 0;
  private correctCount = 0;
  private attemptedCount = 0;
  private perfectBonuses = 0;
  private dialA = 1;
  private dialB = 1;
  private paused = false;
  private stats: SavedStats = { ...DEFAULT_STATS };
  private autoAdvanceTimer: number | null = null;
  private lastGamepadButtons: boolean[] = [];

  constructor() {
    this.audio = new DispatchAudio();
  }

  async init(): Promise<void> {
    // Wait for local OFL fonts to load before rendering canvas text
    try {
      await document.fonts.ready;
    } catch {
      // Proceed if fonts API is unavailable
    }

    await this.hydrateStats();
    void this.audio.preload();

    this.scene = new DispatchScene();
    this.ui = new DispatchUI({
      onStart: () => this.startGame(),
      onDialChange: (side, value) => this.setDial(side, value),
      onDispatch: (side) => this.pickOption(side),
      onNextLeg: () => this.nextLeg(),
      onRestart: () => this.startGame(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMutedIcon(muted);
      },
    });
    this.ui.setMutedIcon(this.audio.isMuted());

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-root',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#07111c',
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
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.bindKeyboard();
    this.startGamepadPolling();
    this.registerWindowHandle();

    registerAutoSave(() => ({ [STATS_KEY]: this.stats }), { intervalMs: 15000 });

    this.ui.showTitle(this.stats);
  }

  private async hydrateStats(): Promise<void> {
    const raw = await loadState<Partial<SavedStats>>(STATS_KEY, DEFAULT_STATS);
    this.stats = {
      schemaVersion: 1,
      bestScore: Number.isFinite(raw?.bestScore) ? Number(raw.bestScore) : 0,
      bestBudget: Number.isFinite(raw?.bestBudget) ? Number(raw.bestBudget) : 0,
      relaysCompleted: Number.isFinite(raw?.relaysCompleted) ? Number(raw.relaysCompleted) : 0,
    };
  }

  private persistStats(): void {
    void saveState(STATS_KEY, this.stats);
  }

  private clearAutoAdvance(): void {
    if (this.autoAdvanceTimer !== null) {
      window.clearTimeout(this.autoAdvanceTimer);
      this.autoAdvanceTimer = null;
    }
  }

  startGame(): void {
    this.clearAutoAdvance();
    this.audio.unlockAndStartBgm();
    this.audio.play('click');

    this.legs = generateRelayLegs();
    this.legIndex = 0;
    this.budget = STARTING_BUDGET;
    this.score = 0;
    this.correctCount = 0;
    this.attemptedCount = 0;
    this.perfectBonuses = 0;
    this.screen = 'playing';

    this.scene?.resetTrack();
    this.ui.showPlaying();
    this.loadCurrentLeg();
  }

  private loadCurrentLeg(): void {
    const leg = this.legs[this.legIndex];
    if (!leg) return;

    this.dialA = leg.optionA.quantity;
    this.dialB = leg.optionB.quantity;
    this.ui.updateHud(this.legIndex, leg, this.budget, MAX_BUDGET, this.score);
    this.ui.renderLeg(leg, this.dialA, this.dialB);
  }

  setDial(side: 'A' | 'B', rawValue: number): void {
    if (this.screen !== 'playing') return;
    const leg = this.legs[this.legIndex];
    if (!leg) return;

    const opt = side === 'A' ? leg.optionA : leg.optionB;
    const clamped = Math.max(1, Math.min(opt.quantity, Math.round(rawValue)));
    const prev = side === 'A' ? this.dialA : this.dialB;
    if (clamped === prev) return;

    if (side === 'A') {
      this.dialA = clamped;
    } else {
      this.dialB = clamped;
    }

    this.audio.unlockAndStartBgm();
    if (clamped === 1) {
      this.audio.play('lock');
    } else {
      const pitch = 0.9 + (1 - clamped / opt.quantity) * 0.25;
      this.audio.play('tick', { rate: pitch });
    }

    this.ui.updateDialVisual(side, leg, opt, clamped);
    this.ui.updateBonusHint(this.dialA === 1 && this.dialB === 1);
  }

  pickOption(side: 'A' | 'B'): void {
    if (this.screen !== 'playing') return;
    const leg = this.legs[this.legIndex];
    if (!leg) return;

    this.audio.unlockAndStartBgm();
    this.attemptedCount += 1;

    const correct = side === leg.winner;
    const bothNormalized = this.dialA === 1 && this.dialB === 1;
    const perfectRateBonus = correct && bothNormalized;

    let budgetDelta = 0;
    let scoreDelta = 0;

    if (correct) {
      this.correctCount += 1;
      scoreDelta = 100;
      if (perfectRateBonus) {
        this.perfectBonuses += 1;
        budgetDelta = PERFECT_BONUS;
        scoreDelta += 50;
        this.budget = Math.min(MAX_BUDGET, this.budget + PERFECT_BONUS);
        this.audio.play('bonus');
      } else {
        this.audio.play('dispatch');
      }
      this.score += scoreDelta;
      this.scene?.advanceDrone(this.legIndex + 1, perfectRateBonus);
    } else {
      budgetDelta = -WRONG_PENALTY;
      this.budget = Math.max(0, this.budget - WRONG_PENALTY);
      this.audio.play('drain');
      this.scene?.triggerDrain(this.budget > 0 ? this.legIndex + 1 : this.legIndex);
    }

    this.ui.updateHud(this.legIndex, leg, this.budget, MAX_BUDGET, this.score);

    const outcome: LegOutcome = {
      leg,
      picked: side,
      correct,
      perfectRateBonus,
      budgetDelta,
      scoreDelta,
    };

    this.screen = 'feedback';
    const isLastOrFailed = this.budget <= 0 || this.legIndex + 1 >= TOTAL_LEGS;
    this.ui.showFeedback(outcome, isLastOrFailed);

    if (navigator.vibrate) {
      navigator.vibrate(correct ? 15 : [25, 30, 25]);
    }
  }

  nextLeg(): void {
    if (this.screen !== 'feedback') return;
    this.clearAutoAdvance();
    this.audio.play('click');

    if (this.budget <= 0) {
      this.finishRelay(false);
      return;
    }

    if (this.legIndex + 1 >= TOTAL_LEGS) {
      this.finishRelay(true);
      return;
    }

    this.legIndex += 1;
    this.screen = 'playing';
    this.ui.showPlaying();
    this.loadCurrentLeg();
  }

  private finishRelay(victory: boolean): void {
    this.screen = 'gameover';

    if (victory) {
      this.score += this.budget * 2;
      this.stats.relaysCompleted += 1;
      this.stats.bestBudget = Math.max(this.stats.bestBudget, this.budget);
      this.audio.play('complete');
    } else {
      this.audio.play('fail');
    }

    this.stats.bestScore = Math.max(this.stats.bestScore, this.score);
    this.persistStats();

    this.ui.showSummary(
      victory,
      this.budget,
      this.correctCount,
      this.attemptedCount,
      this.perfectBonuses,
      this.score,
      this.stats
    );
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (this.screen === 'title') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }

      if (this.screen === 'feedback') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.nextLeg();
        }
        return;
      }

      if (this.screen === 'gameover') {
        if (key === 'enter' || key === ' ' || key === 'r') {
          e.preventDefault();
          this.startGame();
        }
        return;
      }

      if (this.screen === 'playing') {
        if (key === 'q') this.setDial('A', this.dialA - 1);
        else if (key === 'w') this.setDial('A', this.dialA + 1);
        else if (key === 'o' || key === '[') this.setDial('B', this.dialB - 1);
        else if (key === 'p' || key === ']') this.setDial('B', this.dialB + 1);
        else if (key === 'a' || key === '1') this.pickOption('A');
        else if (key === 'b' || key === '2') this.pickOption('B');
        else if (key === 'm') {
          const muted = this.audio.toggleMute();
          this.ui.setMutedIcon(muted);
        }
      }
    });
  }

  private startGamepadPolling(): void {
    const poll = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads[0];
      if (pad) {
        const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
        const justPressed = (idx: number) => pressed(idx) && !this.lastGamepadButtons[idx];

        if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
          this.startGame();
        } else if (this.screen === 'feedback' && justPressed(0)) {
          this.nextLeg();
        } else if (this.screen === 'gameover' && (justPressed(0) || justPressed(9))) {
          this.startGame();
        } else if (this.screen === 'playing') {
          if (justPressed(4)) this.setDial('A', this.dialA - 1); // LB
          if (justPressed(5)) this.setDial('B', this.dialB - 1); // RB
          if (justPressed(2) || justPressed(14)) this.pickOption('A'); // X or D-pad Left
          if (justPressed(1) || justPressed(15)) this.pickOption('B'); // B or D-pad Right
        }

        this.lastGamepadButtons = pad.buttons.map((b) => b.pressed);
      }
      requestAnimationFrame(poll);
    };
    requestAnimationFrame(poll);
  }

  private getSnapshot(): GameStateSnapshot {
    const dronePos = this.scene?.getDronePosition() ?? { x: 0, y: 0 };
    const currentLeg = this.legs[this.legIndex] ?? null;
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.ceil(this.budget / WRONG_PENALTY),
      budget: this.budget,
      maxBudget: MAX_BUDGET,
      legIndex: this.legIndex,
      totalLegs: TOTAL_LEGS,
      correctCount: this.correctCount,
      perfectBonuses: this.perfectBonuses,
      dialA: this.dialA,
      dialB: this.dialB,
      currentLegType: currentLeg?.type ?? null,
      player: {
        x: dronePos.x,
        y: dronePos.y,
        budget: this.budget,
        legIndex: this.legIndex,
      },
    };
  }

  private registerWindowHandle(): void {
    const app = this;
    window.game = {
      get state(): GameStateSnapshot {
        return app.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.scene?.stepSimulation(dt);
        }
      },
      pause(): void {
        app.paused = true;
        app.phaserGame?.scene.pause('DispatchScene');
      },
      resume(): void {
        app.paused = false;
        app.phaserGame?.scene.resume('DispatchScene');
      },
      setDial(side: 'A' | 'B', value: number): void {
        app.setDial(side, value);
      },
      pickOption(side: 'A' | 'B'): void {
        app.pickOption(side);
      },
      nextLeg(): void {
        app.nextLeg();
      },
      startGame(): void {
        app.startGame();
      },
    };
  }
}

const app = new UnitRateRelayApp();
void app.init();
