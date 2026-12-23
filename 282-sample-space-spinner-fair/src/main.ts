import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { BoothProgress, DiagramMode, GameSnapshot, ScreenState } from './types';
import {
  BOOTHS,
  buildCompoundOutcomes,
  evaluateConvergence,
  pickWeightedOutcome,
} from './booths';
import { initAudioAssets, isMuted, playSfx, toggleMute, unlockAndStartBgm } from './audio';
import { CarnivalScene } from './stage/CarnivalScene';
import { WorkbenchUI } from './ui/WorkbenchUI';

interface SavedFairData {
  highScore: number;
}

class SpinnerFairApp {
  private game!: Phaser.Game;
  private scene!: CarnivalScene;
  private ui!: WorkbenchUI;

  private screen: ScreenState = 'title';
  private boothIndex = 0;
  private diagramMode: DiagramMode = 'tree';
  private score = 0;
  private highScore = 0;
  private lastResultText: string | null = null;
  private progressList: BoothProgress[] = [];

  constructor() {
    this.resetRunState();
    this.ui = new WorkbenchUI({
      onStart: () => this.startGame(),
      onSelectBooth: (idx) => this.selectBooth(idx),
      onSetDiagramMode: (mode) => this.setDiagramMode(mode),
      onToggleOutcomeSelect: (key) => this.toggleOutcomeSelection(key),
      onPickTheoChoice: (isCorrect) => this.lockTheoreticalAnswer(isCorrect),
      onRunTrials: (count) => this.runTrials(count),
      onResetTrials: () => this.resetCurrentBoothTrials(),
      onStampVerdict: (verdict) => this.stampVerdict(verdict),
      onToggleMute: () => {
        toggleMute();
        this.renderUI();
      },
      onSetCustomWeights: (weights) => this.setCustomWeights(weights),
      onNextBooth: () => this.advanceBooth(),
      onRetryBooth: () => this.resetCurrentBoothTrials(),
      onPlayAgain: () => this.restartFullFair(),
    });

    this.bootPhaser();
    this.bindKeyboardShortcuts();
    this.registerWindowGame();
    void this.hydrateSaveAndAudio();
  }

  private async hydrateSaveAndAudio(): Promise<void> {
    await initAudioAssets();
    const saved = await loadState<SavedFairData>('spinner_fair_v1', { highScore: 0 });
    this.highScore = saved.highScore || 0;
    this.renderUI();
  }

  private resetRunState(): void {
    this.boothIndex = 0;
    this.score = 0;
    this.lastResultText = null;
    this.progressList = BOOTHS.map(() => ({
      audited: false,
      verdictCorrect: false,
      playerVerdict: null,
      theoLocked: false,
      theoBonusAwarded: false,
      trials: 0,
      counts: {},
      selectedKeys: [],
      twistTriggered: false,
      convergedOnce: false,
      customStage1Weights: null,
    }));
  }

  private bootPhaser(): void {
    this.scene = new CarnivalScene();
    this.scene.setOnReady(() => {
      this.scene.setBooth(BOOTHS[this.boothIndex], this.currentProgress().customStage1Weights);
      this.scene.setTitleMode(this.screen === 'title');
    });

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#231108',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true,
      },
      scene: [this.scene],
    };

    this.game = new Phaser.Game(config);
    this.game.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
  }

  private bindKeyboardShortcuts(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key === ' ' || e.key === '1') {
        e.preventDefault();
        this.runTrials(1);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        this.runTrials(100);
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        this.setDiagramMode(this.diagramMode === 'tree' ? 'grid' : 'tree');
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
        this.renderUI();
      }
    });
  }

  private currentBooth() {
    return BOOTHS[this.boothIndex];
  }

  private currentProgress() {
    return this.progressList[this.boothIndex];
  }

  public startGame(): void {
    unlockAndStartBgm();
    playSfx('lock', { volume: 0.65 });
    this.screen = 'playing';
    this.scene.setTitleMode(false);
    this.scene.setBooth(this.currentBooth(), this.currentProgress().customStage1Weights);
    this.renderUI();
  }

  public selectBooth(index: number): void {
    if (index < 0 || index >= BOOTHS.length) return;
    unlockAndStartBgm();
    playSfx('click', { volume: 0.6 });
    this.boothIndex = index;
    this.lastResultText = null;
    this.scene.setBooth(this.currentBooth(), this.currentProgress().customStage1Weights);
    const outcomes = buildCompoundOutcomes(this.currentBooth(), this.currentProgress().customStage1Weights);
    const conv = evaluateConvergence(outcomes, this.currentProgress().counts, this.currentProgress().trials);
    this.scene.setGoldGlow(conv.converged);
    this.renderUI();
  }

  public setDiagramMode(mode: DiagramMode): void {
    unlockAndStartBgm();
    playSfx('click', { volume: 0.55 });
    this.diagramMode = mode;
    this.renderUI();
  }

  public toggleOutcomeSelection(key: string): void {
    unlockAndStartBgm();
    playSfx('click', { volume: 0.55, jitter: 0.08 });
    const prog = this.currentProgress();
    const idx = prog.selectedKeys.indexOf(key);
    if (idx >= 0) prog.selectedKeys.splice(idx, 1);
    else prog.selectedKeys.push(key);
    this.renderUI();
  }

  public lockTheoreticalAnswer(isCorrect: boolean): void {
    unlockAndStartBgm();
    const prog = this.currentProgress();
    if (prog.theoLocked) return;
    if (isCorrect) {
      prog.theoLocked = true;
      if (!prog.theoBonusAwarded) {
        prog.theoBonusAwarded = true;
        this.score += 150;
      }
      // Auto-highlight favorable outcomes in the diagram so students see the exact match
      const outcomes = buildCompoundOutcomes(this.currentBooth(), prog.customStage1Weights);
      prog.selectedKeys = outcomes.filter((o) => o.isFavorable).map((o) => o.key);
      playSfx('lock', { volume: 0.75 });
    } else {
      playSfx('wrong', { volume: 0.6 });
    }
    this.renderUI();
  }

  public setCustomWeights(weights: number[] | null): void {
    unlockAndStartBgm();
    playSfx('click', { volume: 0.5 });
    const prog = this.currentProgress();
    prog.customStage1Weights = weights;
    prog.trials = 0;
    prog.counts = {};
    prog.theoLocked = false;
    prog.twistTriggered = false;
    prog.convergedOnce = false;
    this.lastResultText = null;
    this.scene.setBooth(this.currentBooth(), weights);
    this.scene.setGoldGlow(false);
    this.renderUI();
  }

  public resetCurrentBoothTrials(): void {
    unlockAndStartBgm();
    playSfx('click', { volume: 0.55 });
    const prog = this.currentProgress();
    prog.trials = 0;
    prog.counts = {};
    prog.twistTriggered = false;
    prog.convergedOnce = false;
    this.lastResultText = null;
    this.scene.setGoldGlow(false);
    this.renderUI();
  }

  public runTrials(count: number): void {
    unlockAndStartBgm();
    const booth = this.currentBooth();
    const prog = this.currentProgress();

    let lastS1 = booth.stage1.outcomes[0];
    let lastS2 = booth.stage2.outcomes[0];
    let justTriggeredTwist = false;

    for (let i = 0; i < count; i++) {
      const nextTrialNum = prog.trials + 1;
      if (
        booth.twist &&
        !prog.customStage1Weights &&
        !prog.twistTriggered &&
        nextTrialNum >= booth.twist.triggerTrial
      ) {
        prog.twistTriggered = true;
        justTriggeredTwist = true;
      }

      const useSwapped = Boolean(
        booth.twist &&
          booth.twist.changesProbabilities &&
          prog.twistTriggered &&
          !prog.customStage1Weights
      );

      const s1 = pickWeightedOutcome(booth.stage1.outcomes, useSwapped, prog.customStage1Weights);
      const s2 = pickWeightedOutcome(booth.stage2.outcomes, useSwapped, null);
      const key = `${s1.id}|${s2.id}`;
      prog.counts[key] = (prog.counts[key] || 0) + 1;
      prog.trials = nextTrialNum;
      lastS1 = s1;
      lastS2 = s2;
    }

    const isFav = booth.isFavorable(lastS1.id, lastS2.id);
    this.lastResultText = `LAST: ${lastS1.label} + ${lastS2.label}${isFav ? ' ★ HIT!' : ''}`;
    this.scene.animateTrial(lastS1.id, lastS2.id, count > 1);

    if (justTriggeredTwist) {
      playSfx('swap', { volume: 0.8 });
      this.scene.triggerMysterySwapEffect();
    }

    const outcomes = buildCompoundOutcomes(booth, prog.customStage1Weights);
    const conv = evaluateConvergence(outcomes, prog.counts, prog.trials);
    this.scene.setGoldGlow(conv.converged);
    if (conv.converged && !prog.convergedOnce) {
      prog.convergedOnce = true;
      playSfx('gold', { volume: 0.78 });
    }

    this.renderUI();
  }

  public stampVerdict(verdict: 'fair' | 'rigged'): void {
    unlockAndStartBgm();
    const booth = this.currentBooth();
    const prog = this.currentProgress();
    if (prog.trials < 20 || prog.customStage1Weights) return;

    const trueVerdict = booth.isRigged ? 'rigged' : 'fair';
    const correct = verdict === trueVerdict;

    playSfx('stamp', { volume: 0.85 });
    this.scene.playStampSlam(verdict);

    let pts = 0;
    if (!prog.audited) {
      prog.audited = true;
      prog.verdictCorrect = correct;
      prog.playerVerdict = verdict;
      if (correct) {
        pts = 300 + (prog.theoLocked ? 100 : 0);
        this.score += pts;
        setTimeout(() => playSfx('win', { volume: 0.75 }), 180);
      } else {
        setTimeout(() => playSfx('wrong', { volume: 0.65 }), 180);
      }
    } else if (correct && !prog.verdictCorrect) {
      prog.verdictCorrect = true;
      prog.playerVerdict = verdict;
      pts = 150;
      this.score += pts;
      setTimeout(() => playSfx('win', { volume: 0.75 }), 180);
    }

    if (this.score > this.highScore) {
      this.highScore = this.score;
      void saveState('spinner_fair_v1', { highScore: this.highScore });
    }

    const outcomes = buildCompoundOutcomes(booth, null);
    const conv = evaluateConvergence(outcomes, prog.counts, prog.trials);
    const hasNext = this.progressList.some((p) => !p.audited) || this.boothIndex < BOOTHS.length - 1;

    this.renderUI();
    this.ui.showVerdictModal(
      booth,
      verdict,
      correct,
      conv.targetExpProb,
      conv.targetTheoProb,
      prog.trials,
      pts,
      hasNext
    );
  }

  private advanceBooth(): void {
    const nextUnaudited = this.progressList.findIndex((p, idx) => idx > this.boothIndex && !p.audited);
    if (nextUnaudited >= 0) {
      this.selectBooth(nextUnaudited);
      return;
    }
    const anyUnaudited = this.progressList.findIndex((p) => !p.audited);
    if (anyUnaudited >= 0) {
      this.selectBooth(anyUnaudited);
      return;
    }
    // All 4 booths audited -> show Grand Finale!
    this.screen = 'gameover';
    const badges = this.progressList.filter((p) => p.audited && p.verdictCorrect).length;
    playSfx('win', { volume: 0.85 });
    this.ui.showFinaleModal(this.score, badges, BOOTHS.length);
    this.renderUI();
  }

  private restartFullFair(): void {
    this.resetRunState();
    this.screen = 'playing';
    this.scene.setTitleMode(false);
    this.scene.setBooth(this.currentBooth(), null);
    this.scene.setGoldGlow(false);
    this.renderUI();
  }

  private buildSnapshot(): GameSnapshot {
    const booth = this.currentBooth();
    const prog = this.currentProgress();
    const outcomes = buildCompoundOutcomes(booth, prog.customStage1Weights);
    const conv = evaluateConvergence(outcomes, prog.counts, prog.trials);
    const badges = this.progressList.filter((p) => p.audited && p.verdictCorrect).length;
    return {
      screen: this.screen,
      score: this.score,
      highScore: this.highScore,
      lives: 3,
      boothIndex: this.boothIndex,
      boothName: booth.name,
      diagramMode: this.diagramMode,
      trials: prog.trials,
      targetHits: conv.targetHits,
      theoProb: conv.targetTheoProb,
      expProb: conv.targetExpProb,
      converged: conv.converged,
      diverged: conv.diverged,
      theoLocked: prog.theoLocked,
      twistTriggered: prog.twistTriggered,
      badgesEarned: badges,
      totalBooths: BOOTHS.length,
      muted: isMuted(),
      player: {
        x: 0,
        y: 0,
        auditorRank: badges >= 4 ? 'Master Auditor' : badges >= 2 ? 'Senior Auditor' : 'Junior Auditor',
      },
    };
  }

  private renderUI(): void {
    this.ui.render(
      this.screen,
      this.currentBooth(),
      this.currentProgress(),
      this.progressList,
      this.diagramMode,
      this.score,
      this.highScore,
      isMuted(),
      this.lastResultText
    );
    if (this.scene && this.scene.scene?.isActive()) {
      requestAnimationFrame(() => this.scene.refreshLayout());
    }
  }

  private registerWindowGame(): void {
    const app = this;
    window.game = {
      get state() {
        return app.buildSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          app.scene.stepSimulation(dt);
        }
      },
      pause() {
        app.game.loop.sleep();
      },
      resume() {
        app.game.loop.wake();
      },
      startGame: () => app.startGame(),
      selectBooth: (i: number) => app.selectBooth(i),
      setDiagramMode: (m: DiagramMode) => app.setDiagramMode(m),
      runTrials: (n: number) => app.runTrials(n),
      lockTheoreticalAnswer: (c: boolean) => app.lockTheoreticalAnswer(c),
      stampVerdict: (v: 'fair' | 'rigged') => app.stampVerdict(v),
    };
  }
}

document.fonts.ready.then(() => {
  new SpinnerFairApp();
});
