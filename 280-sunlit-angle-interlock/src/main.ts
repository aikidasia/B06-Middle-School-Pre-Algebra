import Phaser from 'phaser';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type { AngleRule, GameHandle, GameStateSnapshot, JunctionNode, SaveData, ScreenMode } from './types';
import { BLUEPRINTS } from './data/blueprints';
import { DomeScene } from './scenes/DomeScene';
import { SoundManager } from './audio/soundManager';
import { HudController } from './ui/hudController';

const SAVE_KEY = 'sunlit_angle_interlock_save_v1';
const MAX_LIVES = 5;

class SunlitAngleGame {
  private phaserGame!: Phaser.Game;
  private scene!: DomeScene;
  private sound: SoundManager;
  private hud: HudController;

  private screen: ScreenMode = 'title';
  private blueprintIndex = 0;
  private score = 0;
  private lives = MAX_LIVES;
  private streak = 0;
  private bestStreak = 0;
  private restorations = 0;
  private selectedNode: JunctionNode | null = null;
  private sunlitIds: number[] = [];

  private saveData: SaveData = {
    highScore: 0,
    unlockedBlueprintIndex: 0,
    completedBlueprints: [],
  };

  constructor() {
    this.sound = new SoundManager();

    this.hud = new HudController({
      onStartGame: () => this.startGame(),
      onSelectBlueprint: (idx) => this.loadBlueprint(idx),
      onCloseInspect: () => this.closeInspect(),
      onRuleAttempt: (rule) => this.handleRuleAttempt(rule),
      onXSubmit: (val) => this.handleXSubmit(val),
      onLockRibAttempt: (deg) => this.handleLockRibAttempt(deg),
      onDialChange: () => {
        this.sound.playDialTick();
        this.syncGlobalHandle();
      },
      onToggleMute: () => this.sound.toggleMute(),
      onRetryBlueprint: () => this.loadBlueprint(this.blueprintIndex),
      onNextBlueprint: () => {
        const nextIdx = (this.blueprintIndex + 1) % BLUEPRINTS.length;
        this.loadBlueprint(nextIdx);
      },
      onUiClick: () => this.sound.playUiClick(),
    });

    this.hud.setMutedLabel(this.sound.isMuted());
    void this.initPersistence();
    void this.sound.preload();
    this.bootPhaser();
    this.registerGlobalHandle();
  }

  private async initPersistence(): Promise<void> {
    this.saveData = await loadState<SaveData>(SAVE_KEY, {
      highScore: 0,
      unlockedBlueprintIndex: 0,
      completedBlueprints: [],
    });
    this.hud.renderBlueprintSelector(
      BLUEPRINTS,
      this.blueprintIndex,
      this.saveData.completedBlueprints
    );
  }

  private persist(): void {
    this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
    void saveState(SAVE_KEY, this.saveData);
  }

  private bootPhaser(): void {
    this.scene = new DomeScene();

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#0f0d0b',
      scale: {
        mode: Phaser.Scale.RESIZE,
        width: '100%',
        height: '100%',
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.scene],
    });

    this.phaserGame.scene.start('DomeScene', {
      callbacks: {
        onSceneReady: () => {
          this.hud.setSceneReady();
          this.refreshHud();
          this.syncGlobalHandle();
        },
        onJunctionSelected: (node: JunctionNode) => this.selectJunction(node),
        onShadowedTap: () => {
          this.sound.playUiClick();
          this.hud.showToast('Wait for the golden sunbeam — or tap a lit gold junction!');
        },
        onSunlitChanged: (ids: number[]) => {
          this.sunlitIds = ids;
          this.syncGlobalHandle();
        },
      },
    });

    // Safe WebGL context-loss handler
    const canvas = this.phaserGame.canvas;
    if (canvas) {
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
      });
    }
  }

  private startGame(): void {
    this.sound.unlockAndStartBgm();
    this.sound.playSelect();
    this.screen = 'playing';
    this.hud.setScreen('playing');
    this.scene.setScreenMode('playing');
    this.refreshHud();
    this.syncGlobalHandle();
  }

  public loadBlueprint(index: number): void {
    this.blueprintIndex = Math.max(0, Math.min(BLUEPRINTS.length - 1, index));
    this.lives = MAX_LIVES;
    this.streak = 0;
    this.selectedNode = null;
    this.screen = 'playing';

    this.hud.closeInspection(false);
    this.hud.setScreen('playing');
    this.scene.loadBlueprint(this.blueprintIndex);
    this.scene.setScreenMode('playing');
    this.hud.renderBlueprintSelector(
      BLUEPRINTS,
      this.blueprintIndex,
      this.saveData.completedBlueprints
    );
    this.refreshHud();
    this.syncGlobalHandle();
  }

  private selectJunction(node: JunctionNode): void {
    if (this.screen !== 'playing' || node.status === 'locked') return;
    this.sound.unlockAndStartBgm();
    this.sound.playSelect();
    this.selectedNode = node;
    const bp = BLUEPRINTS[this.blueprintIndex];
    this.scene.setInspectOpen(true, node.id);
    this.hud.openInspection(node, bp.allowedRules.includes('adjacent'));
    this.syncGlobalHandle();
  }

  private closeInspect(): void {
    this.selectedNode = null;
    this.scene.setInspectOpen(false, null);
    this.syncGlobalHandle();
  }

  private handleRuleAttempt(rule: AngleRule): boolean {
    if (!this.selectedNode) return false;
    const ok = this.selectedNode.problem.rule === rule;
    if (ok) {
      this.sound.playSelect();
    } else {
      this.sound.playUiClick();
    }
    this.syncGlobalHandle();
    return ok;
  }

  private handleXSubmit(val: number): boolean {
    if (!this.selectedNode) return false;
    const ok = val === this.selectedNode.problem.xSolution;
    if (ok) {
      this.sound.playSelect();
    } else {
      this.sound.playUiClick();
    }
    this.syncGlobalHandle();
    return ok;
  }

  private handleLockRibAttempt(dialedDegrees: number): void {
    const node = this.selectedNode;
    if (!node || this.screen !== 'playing') return;

    const target = node.problem.targetDegrees;
    if (dialedDegrees === target) {
      // Flush stained-glass lock!
      node.status = 'locked';
      this.streak++;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const sunlitBonus = node.sunlit ? 50 : 0;
      const streakBonus = Math.min(4, this.streak) * 25;
      const earned = 100 + sunlitBonus + streakBonus;
      this.score += earned;

      this.sound.playPaneLock();
      this.scene.triggerLockFlare(node);
      this.hud.closeInspection(false);
      this.selectedNode = null;
      this.scene.setInspectOpen(false, null);

      // Check 3-in-a-row Restoration Reward!
      if (this.streak > 0 && this.streak % 3 === 0) {
        this.triggerRestorationReward();
      } else {
        const bonusNote = sunlitBonus > 0 ? ' (Sunlit Bonus!)' : '';
        this.hud.showToast(`Pane Seated Flush! +${earned}${bonusNote}`, 'gold');
      }

      this.refreshHud();
      this.checkBlueprintComplete();
      this.persist();
      this.syncGlobalHandle();
    } else {
      // Wrong degree value cracks the glass pane on insertion!
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.sound.playGlassCrack();
      this.scene.triggerCrackEffect(node);

      const targetExpr =
        node.problem.targetSlot === 'A' ? node.problem.exprA.text : node.problem.exprB.text;
      this.hud.showCrackFeedback(dialedDegrees, targetExpr, node.problem.xSolution);
      this.hud.showToast(`Glass Pane Cracked! (${dialedDegrees}° misaligned)`, 'crack');
      this.refreshHud();

      if (this.lives <= 0) {
        this.screen = 'gameover';
        this.scene.setScreenMode('gameover');
        const bp = BLUEPRINTS[this.blueprintIndex];
        this.hud.showOutcomeModal({
          victory: false,
          blueprintName: `${bp.roman}. ${bp.name}`,
          score: this.score,
          bestStreak: this.bestStreak,
          restorations: this.restorations,
          hasNext: false,
        });
      }
      this.syncGlobalHandle();
    }
  }

  private triggerRestorationReward(): void {
    this.restorations++;
    this.sound.playGoldenFlare();

    // Repair a cracked pane and restore +1 glass integrity if damaged
    const crackedNode = this.scene.getNodes().find((n) => n.crackedOnce && n.status !== 'locked') ?? null;
    if (this.lives < MAX_LIVES) {
      this.lives = Math.min(MAX_LIVES, this.lives + 1);
      this.scene.triggerRestorationFlare(crackedNode);
      this.hud.showToast(`3x Precision Streak! Golden Flare Restored Cracked Glass!`, 'gold');
    } else {
      this.score += 200;
      this.scene.triggerRestorationFlare(null);
      this.hud.showToast(`3x Precision Streak! Golden Perfection +200!`, 'gold');
    }
  }

  private checkBlueprintComplete(): void {
    const nodes = this.scene.getNodes();
    if (nodes.length > 0 && nodes.every((n) => n.status === 'locked')) {
      const bp = BLUEPRINTS[this.blueprintIndex];
      if (!this.saveData.completedBlueprints.includes(bp.id)) {
        this.saveData.completedBlueprints.push(bp.id);
      }
      this.saveData.unlockedBlueprintIndex = Math.max(
        this.saveData.unlockedBlueprintIndex,
        Math.min(BLUEPRINTS.length - 1, this.blueprintIndex + 1)
      );
      this.persist();

      this.screen = 'victory';
      this.scene.setScreenMode('victory');
      this.sound.playGoldenFlare();
      this.hud.renderBlueprintSelector(
        BLUEPRINTS,
        this.blueprintIndex,
        this.saveData.completedBlueprints
      );

      this.hud.showOutcomeModal({
        victory: true,
        blueprintName: `${bp.roman}. ${bp.name}`,
        score: this.score,
        bestStreak: this.bestStreak,
        restorations: this.restorations,
        hasNext: this.blueprintIndex < BLUEPRINTS.length - 1,
      });
    }
  }

  private refreshHud(): void {
    const bp = BLUEPRINTS[this.blueprintIndex];
    const nodes = this.scene?.getNodes?.() ?? [];
    const solved = nodes.filter((n) => n.status === 'locked').length;

    this.hud.updateHud({
      blueprintLabel: `${bp.roman}. ${bp.name}`,
      solved,
      total: nodes.length || bp.rings.reduce((s, r) => s + r.count, 0),
      streak: this.streak,
      lives: this.lives,
      maxLives: MAX_LIVES,
      score: this.score,
    });
  }

  private getSnapshot(): GameStateSnapshot {
    const bp = BLUEPRINTS[this.blueprintIndex];
    const nodes = this.scene?.getNodes?.() ?? [];
    const solvedCount = nodes.filter((n) => n.status === 'locked').length;
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      maxLives: MAX_LIVES,
      streak: this.streak,
      bestStreak: this.bestStreak,
      restorations: this.restorations,
      blueprintIndex: this.blueprintIndex,
      blueprintName: bp.name,
      solvedCount,
      totalCount: nodes.length,
      selectedJunctionId: this.selectedNode ? this.selectedNode.id : null,
      inspectionStep: this.hud.getInspectionStep(),
      sunlitJunctionIds: [...this.sunlitIds],
      player: {
        activeJunctionId: this.selectedNode ? this.selectedNode.id : null,
        dialDegrees: this.hud.getDialDegrees(),
      },
    };
  }

  private registerGlobalHandle(): void {
    const handle: GameHandle = {
      state: this.getSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.scene?.stepSimulation(dt);
        }
        this.syncGlobalHandle();
      },
      pause: () => {
        this.phaserGame?.scene.pause('DomeScene');
      },
      resume: () => {
        this.phaserGame?.scene.resume('DomeScene');
      },
      selectJunction: (id: number) => {
        const node = this.scene?.getNodeById(id);
        if (node) {
          node.sunlit = true;
          this.selectJunction(node);
        }
      },
      startBlueprint: (index: number) => {
        this.loadBlueprint(index);
      },
    };
    window.game = handle;
  }

  private syncGlobalHandle(): void {
    if (window.game) {
      window.game.state = this.getSnapshot();
    }
  }
}

async function boot(): Promise<void> {
  if (document.fonts && document.fonts.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly if fonts API rejects
    }
  }
  new SunlitAngleGame();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot());
} else {
  void boot();
}
