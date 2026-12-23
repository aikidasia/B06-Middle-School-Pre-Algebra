import Phaser from 'phaser';
import { VaultScene } from './scenes/VaultScene';
import { VaultUi } from './ui/vaultUi';
import { VaultAudio } from './audio/vaultAudio';
import {
  buildCipherEchoPuzzle,
  buildHeistDeck,
  diagnoseLaserMiss,
  flipOp,
  opDirection,
} from './math/inequalities';
import {
  bindVaultAutoSave,
  loadVaultRecords,
  saveVaultRecords,
} from './storage/vaultStorage';
import {
  GameHandle,
  GameStateSnapshot,
  InequalityOp,
  InequalityPuzzle,
  ScreenState,
  SolveStage,
  VaultSaveData,
} from './types';

class FlipTheSignVaultController {
  private phaserGame: Phaser.Game;
  private scene?: VaultScene;
  private ui: VaultUi;
  private audio: VaultAudio;

  private screen: ScreenState = 'title';
  private runNumber = 0;
  private deck: InequalityPuzzle[] = [];
  private vaultIndex = 0;
  private activePuzzle: InequalityPuzzle | null = null;
  private stage: SolveStage = 'step1';

  private score = 0;
  private lives = 3;
  private streak = 0;
  private maxStreak = 0;
  private echoesCracked = 0;
  private echoesOffered = 0;
  private locksCracked = 0;
  private cleanCurrentLock = true;
  private victory = false;

  private currentOp: InequalityOp = '<=';
  private chosenClosed = true;
  private railFlipped = false;
  private signWasFlippedByPlayer = false;

  private records: VaultSaveData = {
    schemaVersion: 1,
    highScore: 0,
    totalVaultsCracked: 0,
    totalEchoesCracked: 0,
  };

  private advanceTimer: number | null = null;
  private prevGamepadButtons: boolean[] = [];

  constructor() {
    this.audio = new VaultAudio();
    this.ui = new VaultUi({
      onStart: () => this.startNewRun(),
      onRestart: () => this.startNewRun(),
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.ui.setMutedLabel(muted);
      },
      onChooseOp: (idx) => this.handleChooseOperation(idx),
      onToggleSign: () => this.handleToggleSign(),
      onToggleEndpoint: () => this.handleToggleEndpoint(),
      onFireLaser: () => this.handleFireLaser(),
      onAcceptEcho: () => this.handleAcceptEcho(),
      onSkipEcho: () => this.handleSkipEcho(),
    });
    this.ui.setMutedLabel(this.audio.isMuted());

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'game-root',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#070b10',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [VaultScene],
    };

    this.phaserGame = new Phaser.Game(config);
    this.phaserGame.events.on('vault-scene-ready', (scene: VaultScene) => {
      this.scene = scene;
      this.syncScene();
    });

    this.bindKeyboardAndGamepad();
    this.registerWindowHandle();
    void this.hydrateStorage();

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private async hydrateStorage(): Promise<void> {
    this.records = await loadVaultRecords();
    bindVaultAutoSave(() => ({
      ...this.records,
      highScore: Math.max(this.records.highScore, this.score),
    }));
  }

  private clearAdvanceTimer(): void {
    if (this.advanceTimer !== null) {
      window.clearTimeout(this.advanceTimer);
      this.advanceTimer = null;
    }
  }

  public startNewRun(): void {
    this.clearAdvanceTimer();
    void this.audio.unlockAndStartBgm();
    this.audio.play('dial_click');

    this.runNumber += 1;
    this.deck = buildHeistDeck(this.runNumber);
    this.vaultIndex = 0;
    this.score = 0;
    this.lives = 3;
    this.streak = 0;
    this.maxStreak = 0;
    this.echoesCracked = 0;
    this.echoesOffered = 0;
    this.locksCracked = 0;
    this.victory = false;
    this.screen = 'playing';

    this.ui.showPlaying();
    this.loadPuzzle(this.deck[0]);
  }

  private loadPuzzle(puzzle: InequalityPuzzle): void {
    this.clearAdvanceTimer();
    this.activePuzzle = puzzle;
    this.stage = 'step1';
    this.cleanCurrentLock = true;
    this.currentOp = puzzle.initialOp;
    // Start endpoint opposite 50% of the time so the player actively checks open vs closed
    this.chosenClosed = puzzle.vaultIndex % 2 === 0 ? !puzzle.isClosedEndpoint : puzzle.isClosedEndpoint;
    this.railFlipped = false;
    this.signWasFlippedByPlayer = false;

    this.ui.setFeedback('', 'none');
    this.refreshAll();
  }

  public handleChooseOperation(index: number): void {
    if (this.screen !== 'playing' || !this.activePuzzle) return;
    if (this.stage !== 'step1' && this.stage !== 'step2') return;

    const choices =
      this.stage === 'step1'
        ? this.activePuzzle.step1Choices
        : this.activePuzzle.step2Choices;
    const choice = choices[index];
    if (!choice) return;

    if (!choice.isCorrect) {
      this.cleanCurrentLock = false;
      this.streak = 0;
      this.audio.play('laser_crimson', { volume: 0.55 });
      this.ui.shakeButton(index);
      this.ui.setFeedback(choice.hint, 'crimson');
      this.scene?.triggerStepPulse(false);
      this.refreshHudOnly();
      return;
    }

    if (this.stage === 'step1') {
      this.audio.play('step_apply');
      this.stage = 'step2';
      this.ui.setFeedback(`Applied ${choice.label} to both sides!`, 'emerald');
      this.scene?.triggerStepPulse(true);
      this.refreshAll();
    } else if (this.stage === 'step2') {
      this.stage = 'align';
      if (choice.isNegativeFactor) {
        this.railFlipped = true;
        this.audio.play('mirror_flip');
        this.scene?.triggerPolarityFlip();
        this.ui.setFeedback(
          `${this.activePuzzle.form === 'mul' ? 'Divided' : 'Multiplied'} by ${this.activePuzzle.coeff} — rail flipped 180°! Flip the inequality sign!`,
          'gold',
        );
      } else {
        this.audio.play('step_apply');
        this.scene?.triggerStepPulse(true);
        this.ui.setFeedback(
          `Solved x boundary (${this.activePuzzle.solution}) — verify sign & endpoint, then fire!`,
          'emerald',
        );
      }
      this.refreshAll();
    }
  }

  public handleToggleSign(): void {
    if (this.screen !== 'playing' || this.stage !== 'align' || !this.activePuzzle) return;
    this.currentOp = flipOp(this.currentOp);
    this.signWasFlippedByPlayer = this.currentOp !== this.activePuzzle.initialOp;
    this.audio.play('sign_toggle');
    this.refreshAll();
  }

  public handleToggleEndpoint(): void {
    if (this.screen !== 'playing' || this.stage !== 'align' || !this.activePuzzle) return;
    this.chosenClosed = !this.chosenClosed;
    this.audio.play('dial_click');
    this.refreshAll();
  }

  public handleFireLaser(): void {
    if (this.screen !== 'playing' || this.stage !== 'align' || !this.activePuzzle) return;
    const p = this.activePuzzle;
    const signOk = this.currentOp === p.finalOp;
    const endpointOk = this.chosenClosed === p.isClosedEndpoint;

    if (signOk && endpointOk) {
      // EMERALD LOCK HIT!
      this.stage = 'resolved';
      this.audio.play('laser_emerald');
      this.scene?.triggerLaserShot({
        hit: true,
        dir: opDirection(this.currentOp),
        value: p.solution,
        closed: this.chosenClosed,
      });

      if (this.cleanCurrentLock) {
        this.streak += 1;
        this.maxStreak = Math.max(this.maxStreak, this.streak);
      } else {
        this.streak = 1;
        this.maxStreak = Math.max(this.maxStreak, this.streak);
      }

      const basePoints = p.isEcho ? 300 : 150;
      const streakBonus = this.streak * 25;
      const flipBonus = p.needsFlip ? 50 : 0;
      const earned = basePoints + streakBonus + flipBonus;
      this.score += earned;

      if (p.isEcho) {
        this.echoesCracked += 1;
        this.records.totalEchoesCracked += 1;
        this.ui.setFeedback(`⚡ CIPHER ECHO CRACKED! +${earned} BONUS PTS`, 'gold');
      } else {
        this.locksCracked += 1;
        this.records.totalVaultsCracked += 1;
        this.ui.setFeedback(
          `EMERALD LOCK SEALED! +${earned} PTS${p.needsFlip ? ' (POLARITY BONUS)' : ''}`,
          'emerald',
        );
      }

      if (this.score > this.records.highScore) {
        this.records.highScore = this.score;
      }
      void saveVaultRecords(this.records);
      this.refreshAll();

      this.advanceTimer = window.setTimeout(() => {
        this.advanceAfterSolve(p.isEcho);
      }, 1250);
    } else {
      // CRIMSON DEFLECTION MISS!
      this.cleanCurrentLock = false;
      this.streak = 0;
      this.audio.play('laser_crimson');

      const reason = diagnoseLaserMiss(p, this.currentOp, this.chosenClosed);
      this.ui.setFeedback(reason, 'crimson');

      this.scene?.triggerLaserShot({
        hit: false,
        dir: opDirection(this.currentOp),
        value: p.solution,
        closed: this.chosenClosed,
        ghostDir: opDirection(p.finalOp),
        ghostClosed: p.isClosedEndpoint,
      });

      if (!p.isEcho) {
        this.lives = Math.max(0, this.lives - 1);
      }
      this.refreshHudOnly();

      if (this.lives <= 0) {
        this.advanceTimer = window.setTimeout(() => {
          this.finishRun(false);
        }, 950);
      }
    }
  }

  private advanceAfterSolve(wasEcho: boolean): void {
    if (this.screen !== 'playing') return;

    if (!wasEcho) {
      // Offer a Cipher Echo bonus lock on every 2-streak (2, 4, 6) if more vaults remain
      const shouldOfferEcho =
        this.streak > 0 &&
        this.streak % 2 === 0 &&
        this.vaultIndex < this.deck.length - 1 &&
        this.echoesOffered < 3;

      if (shouldOfferEcho) {
        this.echoesOffered += 1;
        this.stage = 'echo_offer';
        this.audio.play('cipher_unlock');
        this.ui.setFeedback(
          'Hidden Cipher Echo resonance detected — crack it for +300 bonus points (zero shield risk)!',
          'gold',
        );
        this.refreshAll();
        return;
      }

      this.vaultIndex += 1;
    } else {
      this.vaultIndex += 1;
    }

    if (this.vaultIndex >= this.deck.length) {
      this.finishRun(true);
      return;
    }

    this.loadPuzzle(this.deck[this.vaultIndex]);
  }

  public handleAcceptEcho(): void {
    if (this.screen !== 'playing' || this.stage !== 'echo_offer') return;
    this.audio.play('cipher_unlock');
    const echoPuzzle = buildCipherEchoPuzzle(this.echoesOffered - 1, this.vaultIndex);
    this.loadPuzzle(echoPuzzle);
  }

  public handleSkipEcho(): void {
    if (this.screen !== 'playing' || this.stage !== 'echo_offer') return;
    this.audio.play('dial_click');
    this.vaultIndex += 1;
    if (this.vaultIndex >= this.deck.length) {
      this.finishRun(true);
      return;
    }
    this.loadPuzzle(this.deck[this.vaultIndex]);
  }

  private finishRun(victory: boolean): void {
    this.clearAdvanceTimer();
    this.screen = 'gameover';
    this.victory = victory;
    if (this.score > this.records.highScore) {
      this.records.highScore = this.score;
    }
    void saveVaultRecords(this.records);

    this.ui.showEnd({
      victory,
      score: this.score,
      highScore: this.records.highScore,
      locksCracked: this.locksCracked,
      totalVaults: this.deck.length,
      echoesCracked: this.echoesCracked,
    });
    this.syncScene();
  }

  private refreshHudOnly(): void {
    if (!this.activePuzzle) return;
    this.ui.updateHud({
      vaultIndex: this.vaultIndex,
      totalVaults: this.deck.length,
      artifactName: this.activePuzzle.artifactName,
      isEcho: this.activePuzzle.isEcho,
      lives: this.lives,
      score: this.score,
      streak: this.streak,
      echoesCracked: this.echoesCracked,
    });
  }

  private refreshAll(): void {
    if (!this.activePuzzle) return;
    this.refreshHudOnly();
    this.ui.renderStage({
      puzzle: this.activePuzzle,
      stage: this.stage,
      currentOp: this.currentOp,
      chosenClosed: this.chosenClosed,
      railFlipped: this.railFlipped,
      signWasFlippedByPlayer: this.signWasFlippedByPlayer,
    });
    this.syncScene();
  }

  private syncScene(): void {
    this.scene?.syncState({
      isTitle: this.screen === 'title',
      puzzle: this.activePuzzle,
      stage: this.stage,
      currentOp: this.currentOp,
      chosenClosed: this.chosenClosed,
    });
  }

  private bindKeyboardAndGamepad(): void {
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (key === 'm') {
        const muted = this.audio.toggleMute();
        this.ui.setMutedLabel(muted);
        return;
      }

      if (this.screen === 'title' || this.screen === 'gameover') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.startNewRun();
        }
        return;
      }

      if (this.stage === 'step1' || this.stage === 'step2') {
        if (key === '1' || key === '2' || key === '3' || key === '4') {
          this.handleChooseOperation(Number(key) - 1);
        }
      } else if (this.stage === 'align') {
        if (key === 'f') {
          this.handleToggleSign();
        } else if (key === 'e') {
          this.handleToggleEndpoint();
        } else if (key === ' ' || key === 'enter') {
          e.preventDefault();
          this.handleFireLaser();
        }
      } else if (this.stage === 'echo_offer') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.handleAcceptEcho();
        } else if (key === 'escape') {
          this.handleSkipEcho();
        }
      }
    });

    // Hardware gamepad polling via rAF
    const pollGamepad = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads?.[0];
      if (pad) {
        const pressed = pad.buttons.map((b) => b.pressed);
        const justPressed = (idx: number) =>
          Boolean(pressed[idx] && !this.prevGamepadButtons[idx]);

        if (this.screen === 'title' || this.screen === 'gameover') {
          if (justPressed(0) || justPressed(9)) this.startNewRun();
        } else if (this.stage === 'step1' || this.stage === 'step2') {
          if (justPressed(0)) this.handleChooseOperation(0);
          else if (justPressed(1)) this.handleChooseOperation(1);
          else if (justPressed(2)) this.handleChooseOperation(2);
          else if (justPressed(3)) this.handleChooseOperation(3);
        } else if (this.stage === 'align') {
          if (justPressed(2)) this.handleToggleSign();
          else if (justPressed(3)) this.handleToggleEndpoint();
          else if (justPressed(0)) this.handleFireLaser();
        } else if (this.stage === 'echo_offer') {
          if (justPressed(0)) this.handleAcceptEcho();
          else if (justPressed(1)) this.handleSkipEcho();
        }
        this.prevGamepadButtons = pressed;
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
  }

  private getStateSnapshot(): GameStateSnapshot {
    const dialPos = this.scene?.getDialWorldPos() ?? {
      x: Math.round(window.innerWidth * 0.5),
      y: Math.round(window.innerHeight * 0.55),
      aimDir: 'right' as const,
    };
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.records.highScore,
      lives: this.lives,
      streak: this.streak,
      maxStreak: this.maxStreak,
      vaultIndex: this.vaultIndex,
      totalVaults: this.deck.length || 8,
      echoesCracked: this.echoesCracked,
      stage: this.stage,
      isEchoActive: Boolean(this.activePuzzle?.isEcho),
      railFlipped: this.railFlipped,
      currentOp: this.currentOp,
      chosenClosed: this.chosenClosed,
      solution: this.activePuzzle?.solution ?? 0,
      needsFlip: Boolean(this.activePuzzle?.needsFlip),
      victory: this.victory,
      player: dialPos,
    };
  }

  private registerWindowHandle(): void {
    const controller = this;
    const handle: GameHandle = {
      get state() {
        return controller.getStateSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = 1000 / 60;
        for (let i = 0; i < steps; i++) {
          controller.scene?.update(i * dt, dt);
        }
      },
      pause() {
        controller.phaserGame.scene.pause('VaultScene');
      },
      resume() {
        controller.phaserGame.scene.resume('VaultScene');
      },
      startGame() {
        controller.startNewRun();
      },
      chooseOperation(index: number) {
        controller.handleChooseOperation(index);
      },
      toggleSign() {
        controller.handleToggleSign();
      },
      toggleEndpoint() {
        controller.handleToggleEndpoint();
      },
      fireLaser() {
        controller.handleFireLaser();
      },
      acceptEcho() {
        controller.handleAcceptEcho();
      },
      skipEcho() {
        controller.handleSkipEcho();
      },
    };
    window.game = handle;
  }
}

async function boot(): Promise<void> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Continue even if font readiness rejects
    }
  }
  new FlipTheSignVaultController();
}

void boot();
