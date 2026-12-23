import { checkLoomSubmission, formatBlueprint, parseBlueprint } from './expression';
import { LoomScene } from './loomScene';
import { CURATED_ORDERS, getOrderAt } from './orders';
import { GameRuntimeState, LoomOrder, SaveData, TileSpec } from './types';

export interface WorkshopAudio {
  unlock(): void;
  playBgm(): void;
  playSfx(key: string): void;
  toggleMute(): boolean;
  isMuted(): boolean;
}

export class WorkshopUI {
  private scene: LoomScene;
  private audio: WorkshopAudio;
  private onSave: (data: SaveData) => void;

  // Game progression state
  public screen: 'title' | 'playing' | 'gameover' = 'title';
  public orderIndex = 0;
  public coins = 0;
  public thread = 100;
  public streak = 0;
  public bestStreak = 0;
  public completedCount = 0;

  // Active order interaction state
  private currentOrder: LoomOrder;
  private placedTiles: TileSpec[] = [];
  private plugged = false;
  private isBusy = false;
  private awaitingRecycle = false;
  private awaitingNext = false;

  // DOM references
  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elHelpOverlay = document.getElementById('help-overlay')!;
  private elHudOrder = document.getElementById('hud-order')!;
  private elHudScore = document.getElementById('hud-score')!;
  private elHudThread = document.getElementById('hud-thread')!;
  private elHudStreak = document.getElementById('hud-streak')!;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private elBtnHelp = document.getElementById('btn-help') as HTMLButtonElement;
  private elBtnHelpClose = document.getElementById('btn-help-close') as HTMLButtonElement;
  private elBtnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private elCustomer = document.getElementById('order-customer')!;
  private elTitle = document.getElementById('order-title')!;
  private elSwatch1 = document.getElementById('swatch-1')!;
  private elSwatch2 = document.getElementById('swatch-2')!;
  private elPhrase = document.getElementById('order-phrase')!;
  private elGivenBadge = document.getElementById('given-badge')!;
  private elBtnHint = document.getElementById('btn-hint') as HTMLButtonElement;
  private elHintBox = document.getElementById('hint-box')!;

  private elRail = document.getElementById('blueprint-rail')!;
  private elTray = document.getElementById('tile-tray')!;
  private elBtnUndo = document.getElementById('btn-undo') as HTMLButtonElement;
  private elBtnClear = document.getElementById('btn-clear') as HTMLButtonElement;

  private elBtnPlug = document.getElementById('btn-plug') as HTMLButtonElement;
  private elEvalExprText = document.getElementById('eval-expr-text')!;
  private elEvalStatus = document.getElementById('eval-status')!;
  private elAnswerInput = document.getElementById('answer-input') as HTMLInputElement;
  private elChoicesRow = document.getElementById('choices-row')!;
  private elBtnWeave = document.getElementById('btn-weave') as HTMLButtonElement;

  private elFeedback = document.getElementById('loom-feedback')!;
  private elFeedbackTitle = document.getElementById('feedback-title')!;
  private elFeedbackBody = document.getElementById('feedback-body')!;
  private elFeedbackActions = document.getElementById('feedback-actions')!;
  private elDragGhost = document.getElementById('drag-ghost')!;

  // Dragging state
  private dragTile: TileSpec | null = null;
  private dragPlug = false;
  private dragMoved = false;
  private dragStartX = 0;
  private dragStartY = 0;

  constructor(
    scene: LoomScene,
    audio: WorkshopAudio,
    initialSave: SaveData,
    onSave: (data: SaveData) => void
  ) {
    this.scene = scene;
    this.audio = audio;
    this.onSave = onSave;

    this.orderIndex = initialSave.orderIndex;
    this.coins = initialSave.coins;
    this.thread = initialSave.thread;
    this.streak = initialSave.streak;
    this.bestStreak = initialSave.bestStreak;
    this.completedCount = initialSave.completedCount;

    this.currentOrder = getOrderAt(this.orderIndex);

    this.bindEvents();
    this.updateMuteLabel();
    this.loadOrder(this.orderIndex, false);
  }

  public getRuntimeState(): GameRuntimeState {
    return {
      screen: this.screen,
      score: this.coins,
      lives: Math.max(1, Math.floor(this.thread / 10)),
      orderIndex: this.orderIndex,
      orderTitle: this.currentOrder.title,
      streak: this.streak,
      thread: this.thread,
      plugged: this.plugged,
      blueprint: formatBlueprint(this.placedTiles),
      loomMode: this.scene.mode,
      player: {
        coins: this.coins,
        thread: this.thread,
        streak: this.streak,
        completedCount: this.completedCount,
      },
    };
  }

  public getSaveSnapshot(): SaveData {
    return {
      schemaVersion: 1,
      orderIndex: this.orderIndex,
      coins: this.coins,
      thread: this.thread,
      streak: this.streak,
      bestStreak: this.bestStreak,
      completedCount: this.completedCount,
    };
  }

  public startGame(): void {
    this.audio.unlock();
    this.audio.playBgm();
    this.audio.playSfx('ui_click');
    this.screen = 'playing';
    this.elTitleOverlay.classList.add('hidden');
    document.getElementById('ui-root')?.classList.remove('ui-hidden');
    this.scene.setOrderPreview(this.currentOrder.palette, this.currentOrder.motif);
  }

  private bindEvents(): void {
    this.elBtnStart.addEventListener('click', () => this.startGame());

    this.elBtnHelp.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('ui_click');
      this.elHelpOverlay.classList.remove('hidden');
    });

    this.elBtnHelpClose.addEventListener('click', () => {
      this.audio.playSfx('ui_click');
      this.elHelpOverlay.classList.add('hidden');
    });

    this.elBtnMute.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    this.elBtnHint.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('ui_click');
      const showing = this.elHintBox.style.display !== 'none';
      this.elHintBox.style.display = showing ? 'none' : 'block';
      this.elBtnHint.textContent = showing ? 'Show Hint' : 'Hide Hint';
    });

    this.elBtnUndo.addEventListener('click', () => {
      if (this.isBusy || this.placedTiles.length === 0) return;
      this.audio.unlock();
      this.audio.playSfx('tile_remove');
      this.placedTiles.pop();
      this.onBlueprintChanged();
    });

    this.elBtnClear.addEventListener('click', () => {
      if (this.isBusy || this.placedTiles.length === 0) return;
      this.audio.unlock();
      this.audio.playSfx('tile_remove');
      this.placedTiles = [];
      this.plugged = false;
      this.onBlueprintChanged();
    });

    // Plug value button supports both click and drag onto rail
    this.elBtnPlug.addEventListener('pointerdown', (e) => {
      if (this.isBusy) return;
      this.audio.unlock();
      this.dragPlug = true;
      this.dragTile = null;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
    });

    this.elAnswerInput.addEventListener('input', () => {
      this.syncChoiceSelection();
      this.updateWeaveButton();
    });

    this.elAnswerInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !this.elBtnWeave.disabled) {
        this.triggerWeave();
      }
    });

    this.elBtnWeave.addEventListener('click', () => this.triggerWeave());

    // Global pointer move/up for smooth drag-and-drop
    window.addEventListener('pointermove', (e) => this.handlePointerMove(e));
    window.addEventListener('pointerup', (e) => this.handlePointerUp(e));
  }

  private updateMuteLabel(): void {
    this.elBtnMute.textContent = this.audio.isMuted() ? 'Sound: Off' : 'Sound: On';
  }

  private loadOrder(index: number, resetScene = true): void {
    this.orderIndex = index;
    this.currentOrder = getOrderAt(index);
    this.placedTiles = [];
    this.plugged = false;
    this.isBusy = false;
    this.awaitingRecycle = false;
    this.awaitingNext = false;

    this.elAnswerInput.value = '';
    this.elHintBox.style.display = 'none';
    this.elHintBox.textContent = this.currentOrder.hint;
    this.elBtnHint.textContent = 'Show Hint';
    this.hideFeedback();

    // Order card
    this.elCustomer.textContent = this.currentOrder.customer;
    this.elTitle.textContent = this.currentOrder.title;
    this.elSwatch1.style.background = this.currentOrder.palette.primary;
    this.elSwatch2.style.background = this.currentOrder.palette.secondary;
    this.elPhrase.innerHTML = `"${this.highlightVariable(
      this.currentOrder.phrase,
      this.currentOrder.variable
    )}"`;
    this.elGivenBadge.innerHTML = `Given: <strong>${this.currentOrder.variable} = ${this.currentOrder.varValue}</strong>`;

    this.renderTileTray();
    this.renderBlueprintRail();
    this.renderChoices();
    this.updateEvalPanel();
    this.updateHud();

    if (resetScene && this.screen === 'playing') {
      this.scene.setOrderPreview(this.currentOrder.palette, this.currentOrder.motif);
    }
  }

  private highlightVariable(phrase: string, variable: string): string {
    const escaped = variable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'g');
    return phrase.replace(regex, `<span class="var-highlight">${variable}</span>`);
  }

  private updateHud(): void {
    const orderLabel =
      this.orderIndex < CURATED_ORDERS.length
        ? `${this.orderIndex + 1} / ${CURATED_ORDERS.length}`
        : `Endless #${this.orderIndex + 1}`;
    this.elHudOrder.innerHTML = `Order <strong>${orderLabel}</strong>`;
    this.elHudScore.innerHTML = `Coins <strong>${this.coins}</strong>`;
    this.elHudThread.innerHTML = `Thread <strong>${this.thread}</strong>`;
    this.elHudStreak.innerHTML = `Streak <strong>${this.streak}</strong>`;
    this.elHudStreak.classList.toggle('streak-hot', this.streak >= 2);
  }

  private renderTileTray(): void {
    this.elTray.innerHTML = '';
    for (const tile of this.currentOrder.tiles) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `brass-tile kind-${tile.kind}`;
      btn.textContent = tile.label;
      btn.setAttribute('aria-label', `Tile ${tile.label}`);

      btn.addEventListener('pointerdown', (e) => {
        if (this.isBusy) return;
        this.audio.unlock();
        this.audio.playSfx('tile_pickup');
        this.dragTile = tile;
        this.dragPlug = false;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
      });

      this.elTray.appendChild(btn);
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.dragTile && !this.dragPlug) return;
    const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
    if (!this.dragMoved && dist > 8) {
      this.dragMoved = true;
      this.elDragGhost.style.display = 'block';
      if (this.dragTile) {
        this.elDragGhost.className = `brass-tile kind-${this.dragTile.kind}`;
        this.elDragGhost.textContent = this.dragTile.label;
      } else if (this.dragPlug) {
        this.elDragGhost.className = 'plug-tile-btn';
        this.elDragGhost.textContent = `${this.currentOrder.variable} = ${this.currentOrder.varValue}`;
      }
    }

    if (this.dragMoved) {
      this.elDragGhost.style.left = `${e.clientX}px`;
      this.elDragGhost.style.top = `${e.clientY}px`;
      const overRail = this.isPointOverElement(e.clientX, e.clientY, this.elRail);
      this.elRail.classList.toggle('drag-over', overRail);
    }
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.dragTile && !this.dragPlug) return;

    const tile = this.dragTile;
    const wasPlug = this.dragPlug;
    const moved = this.dragMoved;

    this.dragTile = null;
    this.dragPlug = false;
    this.dragMoved = false;
    this.elDragGhost.style.display = 'none';
    this.elRail.classList.remove('drag-over');

    if (tile) {
      // Click-to-place OR dropped onto rail
      if (!moved || this.isPointOverElement(e.clientX, e.clientY, this.elRail)) {
        this.addTileToRail(tile);
      }
    } else if (wasPlug) {
      if (!moved || this.isPointOverElement(e.clientX, e.clientY, this.elRail)) {
        this.togglePlugValue();
      }
    }
  }

  private isPointOverElement(x: number, y: number, el: HTMLElement): boolean {
    const r = el.getBoundingClientRect();
    return x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16;
  }

  private addTileToRail(tile: TileSpec): void {
    if (this.placedTiles.length >= 13) return;
    this.audio.playSfx('tile_snap');
    this.placedTiles.push({ ...tile, id: `${tile.id}_${Date.now()}_${Math.random()}` });
    this.onBlueprintChanged();
  }

  private removeTileFromRail(index: number): void {
    if (this.isBusy) return;
    this.audio.playSfx('tile_remove');
    this.placedTiles.splice(index, 1);
    this.onBlueprintChanged();
  }

  private togglePlugValue(): void {
    const hasVar = this.placedTiles.some((t) => t.kind === 'var');
    if (!hasVar) {
      this.audio.playSfx('tile_remove');
      this.elEvalStatus.textContent = `Place "${this.currentOrder.variable}" on the strip first!`;
      return;
    }
    this.plugged = !this.plugged;
    this.audio.playSfx('tile_snap');
    this.renderBlueprintRail();
    this.updateEvalPanel();
  }

  private onBlueprintChanged(): void {
    if (this.awaitingRecycle) {
      // Player can only edit after recycling or if they haven't woven yet
    }
    const hasVar = this.placedTiles.some((t) => t.kind === 'var');
    if (!hasVar) this.plugged = false;
    this.renderBlueprintRail();
    this.renderChoices();
    this.updateEvalPanel();
  }

  private renderBlueprintRail(): void {
    this.elRail.innerHTML = '';
    if (this.placedTiles.length === 0) {
      const ph = document.createElement('span');
      ph.className = 'rail-placeholder';
      ph.textContent = 'Click or drag brass tiles here to build the expression...';
      this.elRail.appendChild(ph);
      return;
    }

    this.placedTiles.forEach((tile, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `brass-tile kind-${tile.kind}`;
      btn.textContent = tile.label;
      btn.title = 'Click to remove tile';
      if (tile.kind === 'var' && this.plugged) {
        btn.classList.add('plugged');
        const badge = document.createElement('span');
        badge.className = 'sub-badge';
        badge.textContent = String(this.currentOrder.varValue);
        btn.appendChild(badge);
      }
      btn.addEventListener('click', () => this.removeTileFromRail(idx));
      this.elRail.appendChild(btn);
    });
  }

  private renderChoices(): void {
    // Build 4 clean quick-pick answer choices around the target & player's evaluated value
    const candidates = new Set<number>();
    candidates.add(this.currentOrder.targetValue);

    const parsed = parseBlueprint(this.placedTiles);
    if (parsed.ok && parsed.evaluate) {
      const v = parsed.evaluate(this.currentOrder.varValue);
      if (Number.isFinite(v) && Number.isInteger(v)) {
        candidates.add(v);
      }
    }
    if (this.currentOrder.invertedTrapFn) {
      const trapVal = this.currentOrder.invertedTrapFn(this.currentOrder.varValue);
      if (Number.isFinite(trapVal) && Number.isInteger(trapVal)) {
        candidates.add(trapVal);
      }
    }

    const offsets = [2, -2, 3, -3, 4, 1, -1, 5];
    for (const off of offsets) {
      if (candidates.size >= 4) break;
      const cand = this.currentOrder.targetValue + off;
      if (cand >= 0 || this.currentOrder.targetValue < 0) {
        candidates.add(cand);
      }
    }

    const sorted = Array.from(candidates).slice(0, 4).sort((a, b) => a - b);

    this.elChoicesRow.innerHTML = '<span class="choices-label">Quick pick:</span>';
    for (const val of sorted) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'choice-chip';
      chip.textContent = String(val);
      chip.dataset.val = String(val);
      chip.addEventListener('click', () => {
        if (this.isBusy) return;
        this.audio.unlock();
        this.audio.playSfx('ui_click');
        this.elAnswerInput.value = String(val);
        this.syncChoiceSelection();
        this.updateWeaveButton();
      });
      this.elChoicesRow.appendChild(chip);
    }
    this.syncChoiceSelection();
  }

  private syncChoiceSelection(): void {
    const val = this.elAnswerInput.value.trim();
    const chips = this.elChoicesRow.querySelectorAll<HTMLButtonElement>('.choice-chip');
    chips.forEach((c) => {
      c.classList.toggle('selected', val !== '' && c.dataset.val === val);
    });
  }

  private updateEvalPanel(): void {
    const v = this.currentOrder.variable;
    const num = this.currentOrder.varValue;
    this.elBtnPlug.textContent = this.plugged ? `Plugged ${v} = ${num} ✓` : `Plug ${v} = ${num}`;
    this.elBtnPlug.classList.toggle('done', this.plugged);

    if (this.placedTiles.length === 0) {
      this.elEvalExprText.textContent = 'Build strip first';
      this.elEvalStatus.textContent = 'Step 1: Place expression tiles';
    } else if (!this.plugged) {
      this.elEvalExprText.textContent = `${formatBlueprint(this.placedTiles)} =`;
      this.elEvalStatus.textContent = `Click or drag "Plug ${v} = ${num}"`;
    } else {
      this.elEvalExprText.textContent = `${formatBlueprint(this.placedTiles, num)} =`;
      this.elEvalStatus.textContent = 'Enter result & press Weave!';
    }

    this.updateWeaveButton();
  }

  private updateWeaveButton(): void {
    const hasAnswer = this.elAnswerInput.value.trim() !== '' && Number.isFinite(Number(this.elAnswerInput.value));
    const canWeave =
      !this.isBusy &&
      !this.awaitingRecycle &&
      !this.awaitingNext &&
      this.placedTiles.length > 0 &&
      this.plugged &&
      hasAnswer;
    this.elBtnWeave.disabled = !canWeave;
  }

  private triggerWeave(): void {
    if (this.elBtnWeave.disabled || this.isBusy) return;
    this.audio.unlock();
    this.audio.playSfx('ui_click');

    const submitted = Number(this.elAnswerInput.value.trim());
    const result = checkLoomSubmission(
      this.currentOrder,
      this.placedTiles,
      this.plugged,
      submitted
    );

    // Spend thread for this weave attempt
    this.thread = Math.max(0, this.thread - this.currentOrder.threadCost);
    this.updateHud();

    this.isBusy = true;
    this.elBtnWeave.disabled = true;
    this.hideFeedback();

    this.scene.startWeave({
      success: result.success,
      palette: this.currentOrder.palette,
      motif: this.currentOrder.motif,
      failStyle: result.failStyle,
      onComplete: () => {
        this.isBusy = false;
        if (result.success) {
          this.handleWeaveSuccess(result.title, result.message);
        } else {
          this.handleWeaveFailure(result.title, result.message);
        }
      },
    });
  }

  private handleWeaveSuccess(title: string, message: string): void {
    this.audio.playSfx('weave_success');
    this.streak += 1;
    this.bestStreak = Math.max(this.bestStreak, this.streak);
    this.completedCount += 1;
    const streakBonus = this.streak > 1 ? (this.streak - 1) * 15 : 0;
    const earnedCoins = this.currentOrder.rewardCoins + streakBonus;
    this.coins += earnedCoins;
    // Replenish thread supply on successful order delivery
    this.thread = Math.min(120, this.thread + this.currentOrder.threadCost + 10);
    this.awaitingNext = true;
    this.updateHud();
    this.onSave(this.getSaveSnapshot());

    const bonusText = streakBonus > 0 ? ` (+${streakBonus} streak bonus!)` : '';
    this.showFeedback(
      'success',
      title,
      `${message} Earned +${earnedCoins} coins${bonusText}`,
      [
        {
          label: 'Next Order →',
          variant: 'primary',
          onClick: () => {
            this.audio.playSfx('ui_click');
            this.loadOrder(this.orderIndex + 1, true);
            this.onSave(this.getSaveSnapshot());
          },
        },
      ]
    );
  }

  private handleWeaveFailure(title: string, message: string): void {
    this.audio.playSfx('weave_fail');
    this.streak = 0;
    this.awaitingRecycle = true;
    this.updateHud();
    this.onSave(this.getSaveSnapshot());

    const refund = Math.max(6, Math.round(this.currentOrder.threadCost * 0.6));
    this.showFeedback('error', title, message, [
      {
        label: `Recycle Tapestry (+${refund} Thread)`,
        variant: 'recycle',
        onClick: () => {
          this.audio.playSfx('recycle_rustle');
          this.isBusy = true;
          this.hideFeedback();
          this.scene.startRecycle(() => {
            this.isBusy = false;
            this.awaitingRecycle = false;
            this.thread = Math.min(120, this.thread + refund);
            if (this.thread < this.currentOrder.threadCost) {
              this.thread = this.currentOrder.threadCost + 10; // Workshop reserve safety net
            }
            this.updateHud();
            this.updateWeaveButton();
            this.onSave(this.getSaveSnapshot());
          });
        },
      },
      {
        label: 'Skip Order',
        variant: 'secondary',
        onClick: () => {
          this.audio.playSfx('ui_click');
          this.thread = Math.max(this.thread, 40);
          this.loadOrder(this.orderIndex + 1, true);
          this.onSave(this.getSaveSnapshot());
        },
      },
    ]);
  }

  private showFeedback(
    kind: 'success' | 'error',
    title: string,
    body: string,
    actions: Array<{ label: string; variant: 'primary' | 'recycle' | 'secondary'; onClick: () => void }>
  ): void {
    this.elFeedback.className = `loom-feedback visible ${kind}`;
    this.elFeedbackTitle.textContent = title;
    this.elFeedbackBody.textContent = body;
    this.elFeedbackActions.innerHTML = '';
    for (const act of actions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `action-btn ${act.variant}`;
      btn.textContent = act.label;
      btn.addEventListener('click', act.onClick);
      this.elFeedbackActions.appendChild(btn);
    }
  }

  private hideFeedback(): void {
    this.elFeedback.className = 'loom-feedback';
  }
}
