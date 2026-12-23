import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { GameStateSnapshot, PanState, SaveData, ScreenMode } from '../types';
import { PUZZLES, formatEquationPlain, getHintMessage } from '../puzzles';
import { ScaleRig } from '../scaleRig';
import { HudController } from '../ui';
import { gameAudio } from '../audio';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  bestCoins: 0,
  puzzlesCompleted: 0,
};

interface DustMote {
  sprite: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class ApothecaryScene extends Phaser.Scene {
  private bgImage!: Phaser.GameObjects.Image;
  private lanternGlows: Phaser.GameObjects.Arc[] = [];
  private dustMotes: DustMote[] = [];
  private scaleRig!: ScaleRig;
  private wispContainer!: Phaser.GameObjects.Container;
  private wispSprite!: Phaser.GameObjects.Image;
  private wispGlow!: Phaser.GameObjects.Arc;

  private hud!: HudController;

  // Game state
  private screenMode: ScreenMode = 'title';
  private puzzleIndex = 0;
  private coins = 0;
  private bestCoins = 0;
  private mistakesOnPuzzle = 0;
  private perfectSolves = 0;
  private hintVisible = false;
  private isAnimating = false;
  private pans: PanState = {
    leftPouches: 1,
    leftGrams: 3,
    rightPouches: 0,
    rightGrams: 8,
  };

  private wispTime = 0;
  private gamepadCooldown = 0;
  private unsubAutoSave: (() => void) | null = null;
  private resizeHandler: ((gameSize: Phaser.Structs.Size) => void) | null = null;

  constructor() {
    super({ key: 'ApothecaryScene' });
  }

  public preload(): void {
    this.load.image('apothecary_shop', 'assets/backgrounds/apothecary_shop.png');
    this.load.image('scale_base', 'assets/sprites/scale_base.png');
    this.load.image('scale_pan', 'assets/sprites/scale_pan.png');
    this.load.image('mystery_pouch', 'assets/sprites/mystery_pouch.png');
    this.load.image('brass_weight', 'assets/sprites/brass_weight.png');
    this.load.image('alchemist_tongs', 'assets/sprites/alchemist_tongs.png');
    this.load.image('hint_wisp', 'assets/sprites/hint_wisp.png');
    this.load.image('gold_coin', 'assets/sprites/gold_coin.png');
  }

  public create(): void {
    // Reset per-run flags cleanly
    this.screenMode = 'title';
    this.puzzleIndex = 0;
    this.coins = 0;
    this.mistakesOnPuzzle = 0;
    this.perfectSolves = 0;
    this.hintVisible = false;
    this.isAnimating = false;

    // 1. Background apothecary shop
    this.bgImage = this.add.image(0, 0, 'apothecary_shop').setOrigin(0.5);
    this.bgImage.setDepth(0);

    // 2. Warm candlelit lantern glow blooms
    this.lanternGlows = [];
    const glowSpecs = [
      { color: 0xffb347, r: 95, alpha: 0.14 },
      { color: 0xffcc66, r: 110, alpha: 0.14 },
      { color: 0xffa73b, r: 85, alpha: 0.12 },
    ];
    for (const spec of glowSpecs) {
      const arc = this.add.circle(0, 0, spec.r, spec.color, spec.alpha);
      arc.setDepth(2);
      arc.setBlendMode(Phaser.BlendModes.ADD);
      this.lanternGlows.push(arc);
    }

    // 3. Ambient golden alchemical dust motes
    this.dustMotes = [];
    for (let i = 0; i < 24; i++) {
      const sprite = this.add.circle(
        Phaser.Math.Between(0, this.scale.width),
        Phaser.Math.Between(0, this.scale.height),
        Phaser.Math.FloatBetween(1.4, 3.2),
        0xfde68a,
        0.35
      );
      sprite.setDepth(5);
      this.dustMotes.push({
        sprite,
        vx: Phaser.Math.FloatBetween(-8, 8),
        vy: Phaser.Math.FloatBetween(-12, -3),
        baseAlpha: Phaser.Math.FloatBetween(0.18, 0.45),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // 4. Interactive Brass Balance Scale
    this.scaleRig = new ScaleRig(this, (side, kind, value, worldPos) => {
      this.handleSingleItemTap(side, kind, value, worldPos);
    });

    // 5. Hint Wisp companion (initially hidden off-screen)
    this.wispContainer = this.add.container(0, 0).setDepth(28).setAlpha(0);
    this.wispGlow = this.add.circle(0, 0, 42, 0x7ee8fa, 0.25);
    this.wispGlow.setBlendMode(Phaser.BlendModes.ADD);
    this.wispSprite = this.add.image(0, 0, 'hint_wisp').setScale(0.32);
    this.wispContainer.add([this.wispGlow, this.wispSprite]);

    // 6. HUD Controller
    this.hud = new HudController({
      onStart: () => this.startGame(),
      onReplay: () => this.startGame(),
      onSubtract: (amount) => this.applySubtract(amount),
      onDivide: (divisor) => this.applyDivide(divisor),
      onToggleHint: () => this.toggleHint(),
      onToggleMute: () => {
        const muted = gameAudio.toggleMute();
        return muted;
      },
    });
    this.hud.setMuted(gameAudio.isMuted());

    // Initial live preview on scale behind Title screen
    this.loadPuzzleState(0, false);

    // Responsive layout
    this.applyLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Preload audio & hydrate saved best score
    gameAudio.preload().catch(() => {});
    this.hydrateSave();

    // Cleanup on shutdown
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = null;
      }
      if (this.unsubAutoSave) {
        this.unsubAutoSave();
        this.unsubAutoSave = null;
      }
      this.scaleRig.destroy();
    });
  }

  private async hydrateSave(): Promise<void> {
    try {
      const saved = await loadState<SaveData>('alchemist_balance_save', DEFAULT_SAVE);
      if (saved && Number.isFinite(saved.bestCoins)) {
        this.bestCoins = Math.max(0, Math.floor(saved.bestCoins));
      }
    } catch {
      this.bestCoins = 0;
    }

    this.hud.setReady(this.bestCoins);

    this.unsubAutoSave = registerAutoSave(
      () => ({
        schemaVersion: 1,
        bestCoins: Math.max(this.bestCoins, this.coins),
        puzzlesCompleted: this.puzzleIndex,
      }),
      { intervalMs: 12000, key: 'alchemist_balance_save' }
    );
  }

  private applyLayout(width: number, height: number): void {
    if (!this.bgImage || !this.scaleRig) return;

    // Cover-scale background image cleanly
    const texW = 2048;
    const texH = 1024;
    const bgScale = Math.max(width / texW, height / texH);
    this.bgImage.setPosition(width * 0.5, height * 0.5);
    this.bgImage.setScale(bgScale);

    // Anchor warm lantern blooms to lantern positions in background
    if (this.lanternGlows.length >= 3) {
      this.lanternGlows[0].setPosition(width * 0.36, height * 0.25);
      this.lanternGlows[1].setPosition(width * 0.65, height * 0.24);
      this.lanternGlows[2].setPosition(width * 0.22, height * 0.42);
    }

    // Scale rig layout
    this.scaleRig.layout(width, height);

    // Position Hint Wisp near top-right beside the scale
    const wispX = Math.min(width - 74, width * 0.5 + Math.min(280, width * 0.34));
    const wispY = height < 470 ? 115 : 175;
    this.wispContainer.setPosition(wispX, wispY);
  }

  public startGame(): void {
    gameAudio.unlockAndStartBgm();
    gameAudio.play('click');

    this.screenMode = 'playing';
    this.puzzleIndex = 0;
    this.coins = 0;
    this.perfectSolves = 0;
    this.isAnimating = false;

    this.hud.setCoins(0, false);
    this.hud.setScreen('playing');
    this.loadPuzzleState(0, true);
  }

  private loadPuzzleState(index: number, animateDrop: boolean): void {
    const puzzle = PUZZLES[index];
    this.puzzleIndex = index;
    this.mistakesOnPuzzle = 0;
    this.hintVisible = false;
    this.isAnimating = false;
    this.hideWispVisual();

    this.pans = {
      leftPouches: puzzle.pouches,
      leftGrams: puzzle.leftGrams,
      rightPouches: 0,
      rightGrams: puzzle.rightGrams,
    };

    this.scaleRig.setPans(this.pans, animateDrop);
    this.hud.setPuzzle(puzzle, index, PUZZLES.length, this.pans);
    this.hud.setButtonsEnabled(true);
    if (animateDrop) {
      gameAudio.play('clink', { rate: 1.05 });
    }
  }

  /**
   * Clicking/tapping a single weight or pouch on ONE pan tests balance and triggers a violent tip!
   */
  public handleSingleItemTap(
    side: 'left' | 'right',
    kind: 'pouch' | 'weight',
    value: number,
    worldPos?: { x: number; y: number }
  ): void {
    if (this.screenMode !== 'playing' || this.isAnimating) return;

    this.isAnimating = true;
    this.hud.setButtonsEnabled(false);
    this.mistakesOnPuzzle += 1;

    // Removing from left makes right heavier; removing from right makes left heavier
    const heavySide: 'left' | 'right' = side === 'left' ? 'right' : 'left';
    const itemLabel = kind === 'pouch' ? 'a mystery pouch' : `the ${value}g weight`;

    gameAudio.play('wobble');
    navigator.vibrate?.(35);
    this.hud.updateEquation(this.pans, 'error');
    this.hud.showToast(
      `Unbalanced! Removing ${itemLabel} from only one pan tips the scale!`,
      'warn',
      2600
    );

    this.scaleRig.playWobble(heavySide, worldPos, () => {
      this.isAnimating = false;
      this.hud.updateEquation(this.pans, 'normal');
      this.hud.setButtonsEnabled(true);
      this.checkAutoHint();
    });
  }

  /**
   * Paired subtraction: removes `amount` grams from BOTH pans simultaneously.
   */
  public applySubtract(amount: number): void {
    if (this.screenMode !== 'playing' || this.isAnimating) return;
    gameAudio.unlockAndStartBgm();

    if (amount <= 0) return;

    // Check if BOTH pans have at least `amount` known grams to remove
    if (this.pans.leftGrams < amount || this.pans.rightGrams < amount) {
      this.triggerInvalidOperation(
        this.pans.leftGrams === 0
          ? `No loose gram weights beside x! Try splitting both pans (÷) instead.`
          : `Can't subtract ${amount}g from both pans — only ${this.pans.leftGrams}g is beside x!`,
        'right'
      );
      return;
    }

    this.isAnimating = true;
    this.hud.setButtonsEnabled(false);
    gameAudio.play('remove');
    navigator.vibrate?.(15);

    this.scaleRig.playPairedSubtract(
      amount,
      () => {
        this.pans = {
          ...this.pans,
          leftGrams: this.pans.leftGrams - amount,
          rightGrams: this.pans.rightGrams - amount,
        };
        this.scaleRig.setPans(this.pans, false);
        this.hud.updateEquation(this.pans, 'normal');
      },
      () => {
        this.hud.showToast(`Balanced! Subtracted ${amount}g from both pans.`, 'good', 2000);
        this.checkWinOrContinue();
      }
    );
  }

  /**
   * Paired division / partitioning: splits BOTH pans into `divisor` equal groups simultaneously.
   */
  public applyDivide(divisor: number): void {
    if (this.screenMode !== 'playing' || this.isAnimating) return;
    gameAudio.unlockAndStartBgm();

    if (divisor <= 1) return;

    // For one-step Grade 6 equations: must evenly divide pouches AND grams on both pans
    const canDivide =
      this.pans.leftPouches % divisor === 0 &&
      this.pans.leftGrams % divisor === 0 &&
      this.pans.rightGrams % divisor === 0 &&
      this.pans.leftPouches >= divisor;

    if (!canDivide) {
      const msg =
        this.pans.leftGrams > 0
          ? `Subtract the +${this.pans.leftGrams}g from both pans first!`
          : `Cannot split ${this.pans.leftPouches} pouches evenly into ${divisor} equal groups!`;
      this.triggerInvalidOperation(msg, 'left');
      return;
    }

    this.isAnimating = true;
    this.hud.setButtonsEnabled(false);
    gameAudio.play('partition');
    navigator.vibrate?.(15);

    this.scaleRig.playPairedDivide(
      divisor,
      () => {
        this.pans = {
          leftPouches: this.pans.leftPouches / divisor,
          leftGrams: this.pans.leftGrams / divisor,
          rightPouches: 0,
          rightGrams: this.pans.rightGrams / divisor,
        };
        this.scaleRig.setPans(this.pans, false);
        this.hud.updateEquation(this.pans, 'normal');
      },
      () => {
        this.hud.showToast(`Balanced! Split both pans into ${divisor} equal groups.`, 'good', 2000);
        this.checkWinOrContinue();
      }
    );
  }

  private triggerInvalidOperation(reason: string, heavySide: 'left' | 'right'): void {
    this.isAnimating = true;
    this.hud.setButtonsEnabled(false);
    this.mistakesOnPuzzle += 1;

    gameAudio.play('wobble');
    navigator.vibrate?.(35);
    this.hud.updateEquation(this.pans, 'error');
    this.hud.showToast(reason, 'warn', 2600);

    this.scaleRig.playWobble(heavySide, undefined, () => {
      this.isAnimating = false;
      this.hud.updateEquation(this.pans, 'normal');
      this.hud.setButtonsEnabled(true);
      this.checkAutoHint();
    });
  }

  private checkAutoHint(): void {
    if (this.mistakesOnPuzzle >= 2 && !this.hintVisible) {
      this.showHint();
    }
  }

  private toggleHint(): void {
    if (this.screenMode !== 'playing') return;
    if (this.hintVisible) {
      this.hintVisible = false;
      this.hideWispVisual();
      this.hud.hideWispBubble();
    } else {
      this.showHint();
    }
  }

  private showHint(): void {
    this.hintVisible = true;
    gameAudio.play('wisp');
    this.hud.showWispBubble(getHintMessage(this.pans));
    this.tweens.killTweensOf(this.wispContainer);
    this.tweens.add({
      targets: this.wispContainer,
      alpha: 1,
      scale: { from: 0.65, to: 1 },
      duration: 360,
      ease: 'Back.easeOut',
    });
  }

  private hideWispVisual(): void {
    this.tweens.killTweensOf(this.wispContainer);
    this.wispContainer.setAlpha(0);
  }

  private checkWinOrContinue(): void {
    const solved =
      this.pans.leftPouches === 1 &&
      this.pans.leftGrams === 0 &&
      this.pans.rightPouches === 0;

    if (!solved) {
      this.isAnimating = false;
      this.hud.setButtonsEnabled(true);
      if (this.hintVisible) {
        this.hud.showWispBubble(getHintMessage(this.pans));
      }
      return;
    }

    // Puzzle solved!
    const reward = Math.max(40, 100 - this.mistakesOnPuzzle * 15);
    if (this.mistakesOnPuzzle === 0) {
      this.perfectSolves += 1;
    }
    this.coins += reward;
    this.bestCoins = Math.max(this.bestCoins, this.coins);

    this.hud.updateEquation(this.pans, 'solved');
    this.hud.hideWispBubble();
    this.hideWispVisual();
    this.hud.setCoins(this.coins, true);
    this.hud.showToast(`Isolated x = ${this.pans.rightGrams}! +${reward} gold coins!`, 'gold', 2400);
    gameAudio.play('win');
    navigator.vibrate?.([20, 40, 25]);

    // Persist checkpoint
    saveState<SaveData>('alchemist_balance_save', {
      schemaVersion: 1,
      bestCoins: this.bestCoins,
      puzzlesCompleted: this.puzzleIndex + 1,
    }).catch(() => {});

    this.scaleRig.playIsolationCelebration(this.pans.rightGrams, () => {
      if (this.puzzleIndex + 1 < PUZZLES.length) {
        this.loadPuzzleState(this.puzzleIndex + 1, true);
      } else {
        this.screenMode = 'gameover';
        this.isAnimating = false;
        this.hud.showVictory(this.coins, this.perfectSolves, PUZZLES.length, this.bestCoins);
      }
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.wispTime += dt;

    // Candlelight warm flicker
    for (let i = 0; i < this.lanternGlows.length; i++) {
      const g = this.lanternGlows[i];
      g.setAlpha(0.11 + 0.045 * Math.sin(this.wispTime * (3.2 + i * 0.7) + i * 1.9));
    }

    // Floating dust motes
    const w = this.scale.width;
    const h = this.scale.height;
    for (const m of this.dustMotes) {
      m.sprite.x += m.vx * dt;
      m.sprite.y += m.vy * dt;
      m.sprite.setAlpha(m.baseAlpha * (0.65 + 0.35 * Math.sin(this.wispTime * 2.1 + m.phase)));
      if (m.sprite.y < -10) {
        m.sprite.y = h + 10;
        m.sprite.x = Phaser.Math.Between(0, w);
      }
      if (m.sprite.x < -10) m.sprite.x = w + 10;
      if (m.sprite.x > w + 10) m.sprite.x = -10;
    }

    // Hint Wisp hovering bob
    if (this.wispContainer.alpha > 0.01) {
      this.wispSprite.y = Math.sin(this.wispTime * 3.4) * 7;
      this.wispGlow.y = this.wispSprite.y;
      this.wispGlow.setScale(0.95 + 0.1 * Math.sin(this.wispTime * 5.2));
    }

    // Scale rig physics
    this.scaleRig.update(dt);

    // Optional hardware gamepad polling
    this.pollGamepad(dt);
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    if (this.screenMode !== 'playing' && pad.buttons[0]?.pressed) {
      this.gamepadCooldown = 0.35;
      this.startGame();
      return;
    }
    if (this.screenMode === 'playing' && !this.isAnimating) {
      const puzzle = PUZZLES[this.puzzleIndex];
      if (pad.buttons[0]?.pressed && puzzle.subOptions[0] !== undefined) {
        this.gamepadCooldown = 0.35;
        this.applySubtract(puzzle.subOptions[0]);
      } else if (pad.buttons[1]?.pressed && puzzle.divOptions[0] !== undefined) {
        this.gamepadCooldown = 0.35;
        this.applyDivide(puzzle.divOptions[0]);
      } else if (pad.buttons[3]?.pressed) {
        this.gamepadCooldown = 0.35;
        this.toggleHint();
      }
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const pivot = this.scaleRig ? this.scaleRig.getPivotPosition() : { x: 640, y: 260 };
    return {
      screen: this.screenMode,
      score: this.coins,
      coins: this.coins,
      bestScore: this.bestCoins,
      lives: 3,
      level: this.puzzleIndex + 1,
      totalLevels: PUZZLES.length,
      equation: formatEquationPlain(this.pans),
      mistakesOnPuzzle: this.mistakesOnPuzzle,
      perfectSolves: this.perfectSolves,
      hintVisible: this.hintVisible,
      isAnimating: this.isAnimating,
      pans: { ...this.pans },
      player: { x: Math.round(pivot.x), y: Math.round(pivot.y) },
    };
  }
}
