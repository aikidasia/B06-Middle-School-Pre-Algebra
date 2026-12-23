import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { AudioController } from './audio';
import {
  buildConservationQuestion,
  generateReserve,
  ROUND_CONFIGS,
} from './data/rounds';
import { WetlandScene } from './scenes/WetlandScene';
import type {
  ConservationQuestion,
  GamePhase,
  GameStateSnapshot,
  GridCell,
  ReserveData,
  RoundScoreBreakdown,
  ScreenState,
  UpgradeState,
} from './types';
import { OverlayUI } from './ui/OverlayUI';

function enableTileSpriteHardwareRepeat(game: Phaser.Game): void {
  const nodes = (game.renderer as any)?.renderNodes;
  const submitter = nodes?.getNode?.('SubmitterTileSprite');
  const texturer = nodes?.getNode?.('TexturerTileSprite');
  if (!submitter || !texturer || texturer._hwRepeatPatched) return;
  texturer._hwRepeatPatched = true;
  const origRun = texturer.run;
  texturer.run = function (this: any, ctx: any, go: any, el: any) {
    origRun.call(this, ctx, go, el);
    const f = this.frame;
    const glTex = f?.source?.glTexture;
    const hwRepeat =
      !go.isCropped &&
      glTex?.wrapS === Phaser.Textures.WrapMode.REPEAT &&
      glTex?.wrapT === Phaser.Textures.WrapMode.REPEAT &&
      f.u0 === 0 &&
      f.v0 === 1 &&
      f.u1 === 1 &&
      f.v1 === 0;
    submitter._renderOptions.wrapFrame = !hwRepeat;
    if (hwRepeat) {
      const q = this.uvMatrix.quad;
      q[1] = 1 - q[1];
      q[3] = 1 - q[3];
      q[5] = 1 - q[5];
      q[7] = 1 - q[7];
    }
  };
}

class WetlandSurveyController {
  private audio: AudioController;
  private scene: WetlandScene;
  private ui: OverlayUI;
  private phaserGame: Phaser.Game;

  private screen: ScreenState = 'title';
  private phase: GamePhase = 'title';
  private score = 0;
  private bestScore = 0;
  private grants = 0;
  private roundIdx = 0;
  private totalBiasAllRounds = 0;
  private runSeedBase = 202607;

  private upgrades: UpgradeState = {
    droneRangeLevel: 1,
    biasDetector: false,
    wideScan: false,
  };

  private reserveA!: ReserveData;
  private reserveB!: ReserveData;
  private currentQuestion: ConservationQuestion | null = null;
  private conservationCorrect = false;
  private lastBreakdown: RoundScoreBreakdown | null = null;

  constructor() {
    this.audio = new AudioController();
    this.scene = new WetlandScene();

    this.scene.configure(this.audio, {
      onReady: () => {
        const previewCfg = ROUND_CONFIGS[0];
        this.reserveA = generateReserve('A', previewCfg.reserveA, this.runSeedBase + 11);
        this.reserveB = generateReserve('B', previewCfg.reserveB, this.runSeedBase + 29);
        this.scene.loadReserve(this.reserveA, this.upgrades);
        this.scene.setMode(true, false);
        this.ui.showTitle();
      },
      onCellSampled: (cell) => this.handleCellSampled(cell),
      onSelectionChanged: (cell, reachable) => this.handleSelectionChanged(cell, reachable),
      onOutOfRangeAttempt: (cell) => {
        this.ui.showToast(
          `Row ${cell.row + 1} is beyond Lv 1 Drone Range! Earn Field Grants to upgrade Extended Range.`,
          'warn',
          2800,
        );
      },
    });

    this.ui = new OverlayUI(this.audio, {
      onStartGame: () => this.startNewGame(),
      onRandomizeCoord: () => this.handleRandomizeCoord(),
      onDropQuadrat: () => {
        this.scene.dropQuadratAtSelection();
      },
      onSubmitScaling: (reserveId, estimate) => this.handleSubmitScaling(reserveId, estimate),
      onContinueAfterScaling: (reserveId) => this.handleContinueAfterScaling(reserveId),
      onAnswerConservation: (choiceId) => this.handleAnswerConservation(choiceId),
      onContinueAfterDotPlot: () => this.handleContinueAfterDotPlot(),
      onBuyUpgrade: (upgrade) => this.handleBuyUpgrade(upgrade),
      onNextRound: () => this.handleNextRound(),
      onRestartGame: () => this.startNewGame(),
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'phaser-host',
      backgroundColor: '#0b2226',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight,
      },
      render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
        antialias: true,
      },
      callbacks: {
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          game.canvas?.addEventListener('webglcontextlost', (e) => e.preventDefault());
        },
      },
      scene: [this.scene],
    });

    this.audio.preload();
    this.hydrateBestScore();
    this.registerGameHandle();
  }

  private async hydrateBestScore(): Promise<void> {
    const saved = await loadState<{ bestScore: number }>('wetland_quadrat_save', { bestScore: 0 });
    this.bestScore = saved.bestScore ?? 0;
  }

  private getSampleTarget(): number {
    const cfg = ROUND_CONFIGS[this.roundIdx] ?? ROUND_CONFIGS[0];
    return cfg.baseSampleTarget + (this.upgrades.wideScan ? 1 : 0);
  }

  private getActiveReserve(): ReserveData {
    return this.phase === 'sampling_b' || this.phase === 'scaling_b' ? this.reserveB : this.reserveA;
  }

  public startNewGame(): void {
    this.screen = 'playing';
    this.score = 0;
    this.grants = 0;
    this.roundIdx = 0;
    this.totalBiasAllRounds = 0;
    this.runSeedBase = 202607 + Math.floor(Math.random() * 900);
    this.upgrades = {
      droneRangeLevel: 1,
      biasDetector: false,
      wideScan: false,
    };

    this.ui.hideModal();
    this.startRound(0);
  }

  private startRound(idx: number): void {
    this.roundIdx = idx;
    const cfg = ROUND_CONFIGS[idx];
    this.reserveA = generateReserve('A', cfg.reserveA, this.runSeedBase + idx * 101 + 17);
    this.reserveB = generateReserve('B', cfg.reserveB, this.runSeedBase + idx * 101 + 53);
    this.conservationCorrect = false;
    this.currentQuestion = null;

    this.phase = 'sampling_a';
    this.scene.loadReserve(this.reserveA, this.upgrades);
    this.scene.setMode(false, true);
    this.ui.showGameplayHud(true);
    this.syncHud();
    this.ui.showToast(`${cfg.missionTitle} — Sample ${this.getSampleTarget()} quadrats in ${this.reserveA.name}!`, 'info', 3000);
  }

  private handleRandomizeCoord(): void {
    if (this.phase !== 'sampling_a' && this.phase !== 'sampling_b') return;
    const cell = this.scene.pickRandomUnbiasedCell(false);
    if (cell) {
      this.ui.showToast(`Random unbiased coordinate rolled: ${cell.coordLabel} — press Drop Quadrat!`, 'info', 2000);
    }
  }

  private handleCellSampled(cell: GridCell): void {
    const reserve = this.getActiveReserve();
    reserve.samples.push({
      col: cell.col,
      row: cell.row,
      coordLabel: cell.coordLabel,
      frogCount: cell.frogCount,
      isBiasTrap: cell.isBiasTrap,
    });

    if (cell.isBiasTrap) {
      this.totalBiasAllRounds += 1;
      this.ui.showToast(
        `Convenience-Bias Trap at ${cell.coordLabel}! Shoreline docks crowd frogs (${cell.frogCount}) and skew your sample.`,
        'warn',
        3200,
      );
    }

    this.syncHud();

    if (reserve.samples.length >= this.getSampleTarget()) {
      this.scene.setMode(false, false);
      this.ui.showGameplayHud(false);

      if (this.phase === 'sampling_a') {
        this.phase = 'scaling_a';
      } else {
        this.phase = 'scaling_b';
      }

      window.setTimeout(() => {
        this.ui.showScalingModal(reserve);
      }, 420);
    }
  }

  private handleSelectionChanged(cell: GridCell, reachable: boolean): void {
    this.syncHud(cell, reachable);
  }

  private handleSubmitScaling(reserveId: 'A' | 'B', estimate: number): void {
    const reserve = reserveId === 'A' ? this.reserveA : this.reserveB;
    reserve.estimatedPopulation = estimate;
    const errPct = Math.round(
      (Math.abs(estimate - reserve.truePopulation) / Math.max(1, reserve.truePopulation)) * 100,
    );
    reserve.scalingAccuracyPct = Math.max(0, 100 - errPct);
    if (reserve.scalingAccuracyPct >= 82) {
      this.audio.playGrantChime();
    } else {
      this.audio.playDotPop();
    }
  }

  private handleContinueAfterScaling(reserveId: 'A' | 'B'): void {
    this.ui.hideModal();
    if (reserveId === 'A') {
      this.phase = 'sampling_b';
      this.scene.loadReserve(this.reserveB, this.upgrades);
      this.scene.setMode(false, true);
      this.ui.showGameplayHud(true);
      this.syncHud();
      this.ui.showToast(
        `Now surveying ${this.reserveB.name}! Collect ${this.getSampleTarget()} unbiased quadrats.`,
        'info',
        2800,
      );
    } else {
      this.phase = 'dotplot_compare';
      this.audio.playDotPop();
      const cfg = ROUND_CONFIGS[this.roundIdx];
      this.currentQuestion = buildConservationQuestion(cfg, this.reserveA, this.reserveB);
      this.ui.showDotPlotModal(this.reserveA, this.reserveB, this.currentQuestion);
    }
  }

  private handleAnswerConservation(choiceId: string): void {
    if (!this.currentQuestion) return;
    this.conservationCorrect = choiceId === this.currentQuestion.correctChoiceId;
    if (this.conservationCorrect) {
      this.audio.playGrantChime();
    } else {
      this.audio.playBiasAlert();
    }
  }

  private handleContinueAfterDotPlot(): void {
    const scalingScoreA = Math.round(this.reserveA.scalingAccuracyPct * 3);
    const scalingScoreB = Math.round(this.reserveB.scalingAccuracyPct * 3);
    const roundBiasHits =
      this.reserveA.samples.filter((s) => s.isBiasTrap).length +
      this.reserveB.samples.filter((s) => s.isBiasTrap).length;
    const biasPenalty = roundBiasHits * 55;
    const conservationBonus = this.conservationCorrect ? 250 : 0;
    const totalRoundScore = Math.max(60, scalingScoreA + scalingScoreB + conservationBonus - biasPenalty);

    const grantsEarned =
      Math.round((scalingScoreA + scalingScoreB) * 0.28) +
      (this.conservationCorrect ? 120 : 25) -
      roundBiasHits * 20;
    const clampedGrants = Math.max(40, grantsEarned);

    this.score += totalRoundScore;
    this.grants += clampedGrants;

    this.lastBreakdown = {
      roundNumber: this.roundIdx + 1,
      scalingScoreA,
      scalingScoreB,
      biasPenalty,
      conservationBonus,
      totalRoundScore,
      grantsEarned: clampedGrants,
      conservationCorrect: this.conservationCorrect,
    };

    this.phase = 'round_summary';
    this.syncHud();
    this.audio.playGrantChime();

    const isFinal = this.roundIdx >= ROUND_CONFIGS.length - 1;
    this.ui.showRoundSummaryModal(this.lastBreakdown, this.grants, this.upgrades, isFinal);
  }

  private handleBuyUpgrade(upgrade: 'range' | 'bias' | 'wide'): void {
    if (!this.lastBreakdown) return;
    if (upgrade === 'range') {
      const cost = this.upgrades.droneRangeLevel === 1 ? 140 : 200;
      if (this.upgrades.droneRangeLevel < 3 && this.grants >= cost) {
        this.grants -= cost;
        this.upgrades.droneRangeLevel += 1;
        this.audio.playGrantChime();
      }
    } else if (upgrade === 'bias') {
      if (!this.upgrades.biasDetector && this.grants >= 130) {
        this.grants -= 130;
        this.upgrades.biasDetector = true;
        this.audio.playGrantChime();
      }
    } else if (upgrade === 'wide') {
      if (!this.upgrades.wideScan && this.grants >= 180) {
        this.grants -= 180;
        this.upgrades.wideScan = true;
        this.audio.playGrantChime();
      }
    }

    this.scene.setUpgrades(this.upgrades);
    this.syncHud();
    const isFinal = this.roundIdx >= ROUND_CONFIGS.length - 1;
    this.ui.showRoundSummaryModal(this.lastBreakdown, this.grants, this.upgrades, isFinal);
  }

  private handleNextRound(): void {
    this.ui.hideModal();
    if (this.roundIdx < ROUND_CONFIGS.length - 1) {
      this.startRound(this.roundIdx + 1);
    } else {
      this.screen = 'gameover';
      this.phase = 'gameover';
      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        saveState('wetland_quadrat_save', { bestScore: this.bestScore });
      }
      this.audio.playGrantChime();
      this.ui.showGameOverModal(this.score, this.bestScore, this.grants, this.totalBiasAllRounds);
    }
  }

  private syncHud(selectedCell?: GridCell | null, reachable?: boolean): void {
    const reserve = this.getActiveReserve();
    const cell = selectedCell ?? this.scene.getSelectedCell();
    const isReach = reachable ?? (cell ? this.scene.isCellReachable(cell.row) : true);

    let cellDesc = 'Interior Marsh';
    if (cell) {
      if (!isReach) cellDesc = 'Out of Drone Range (Upgrade Needed)';
      else if (cell.sampled) cellDesc = `Already Sampled (${cell.frogCount} frogs)`;
      else if (cell.isBiasTrap && this.upgrades.biasDetector) cellDesc = 'WARNING: Shoreline Bias Trap!';
      else if (cell.isBiasTrap) cellDesc = 'Shoreline Boardwalk Edge';
      else cellDesc = cell.terrain === 'lilypad' ? 'Lily Pad Basin' : cell.terrain === 'cattail' ? 'Cattail Marsh' : 'Open Marsh Water';
    }

    const canDrop = Boolean(
      cell &&
        !cell.sampled &&
        isReach &&
        (this.phase === 'sampling_a' || this.phase === 'sampling_b'),
    );

    this.ui.updateHud(this.getStateSnapshot(), reserve?.name ?? 'North Marsh', cellDesc, canDrop);
  }

  private getStateSnapshot(): GameStateSnapshot {
    const reserve = this.getActiveReserve();
    const cell = this.scene.getSelectedCell();
    const biasCount = reserve ? reserve.samples.filter((s) => s.isBiasTrap).length : 0;

    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      lives: 3,
      grants: this.grants,
      roundNumber: this.roundIdx + 1,
      totalRounds: ROUND_CONFIGS.length,
      activeReserve: reserve?.id ?? 'A',
      samplesCollected: reserve?.samples.length ?? 0,
      sampleTarget: this.getSampleTarget(),
      biasTrapsHit: biasCount,
      player: {
        col: cell?.col ?? 3,
        row: cell?.row ?? 4,
        coord: cell?.coordLabel ?? 'D5',
      },
      upgrades: { ...this.upgrades },
    };
  }

  private registerGameHandle(): void {
    const self = this;
    window.game = {
      get state(): GameStateSnapshot {
        return self.getStateSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          self.scene.stepSim(1 / 60);
        }
      },
      pause(): void {
        self.phaserGame.scene.pause('WetlandScene');
      },
      resume(): void {
        self.phaserGame.scene.resume('WetlandScene');
      },
      startNewGame(): void {
        self.startNewGame();
      },
      randomizeAndDrop(): void {
        self.scene.pickRandomUnbiasedCell(true);
      },
    };
  }
}

async function boot(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Fallback if fonts API unavailable
  }
  new WetlandSurveyController();
}

boot();
