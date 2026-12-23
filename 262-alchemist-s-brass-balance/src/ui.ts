import { PanState, PuzzleDef, ScreenMode } from './types';
import { formatEquationHtml } from './puzzles';

export interface UiCallbacks {
  onStart: () => void;
  onReplay: () => void;
  onSubtract: (amount: number) => void;
  onDivide: (divisor: number) => void;
  onToggleHint: () => void;
  onToggleMute: () => boolean;
}

export class HudController {
  private uiLayer: HTMLElement;
  private titleOverlay: HTMLElement;
  private victoryOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private replayBtn: HTMLButtonElement;
  private levelText: HTMLElement;
  private typeText: HTMLElement;
  private equationPlaque: HTMLElement;
  private equationText: HTMLElement;
  private feedbackToast: HTMLElement;
  private coinPill: HTMLElement;
  private coinText: HTMLElement;
  private hintBtn: HTMLButtonElement;
  private muteBtn: HTMLButtonElement;
  private muteIcon: HTMLElement;
  private wispBubble: HTMLElement;
  private wispBubbleText: HTMLElement;
  private subGroup: HTMLElement;
  private divGroup: HTMLElement;
  private trayInstruction: HTMLElement;
  private titleBestBadge: HTMLElement;
  private titleBestVal: HTMLElement;
  private sumCoins: HTMLElement;
  private sumPerfect: HTMLElement;
  private sumBest: HTMLElement;

  private toastTimer: number | null = null;
  private callbacks: UiCallbacks;

  constructor(callbacks: UiCallbacks) {
    this.callbacks = callbacks;

    this.uiLayer = document.getElementById('ui-layer')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.victoryOverlay = document.getElementById('victory-overlay')!;
    this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
    this.replayBtn = document.getElementById('replay-btn') as HTMLButtonElement;
    this.levelText = document.getElementById('level-text')!;
    this.typeText = document.getElementById('type-text')!;
    this.equationPlaque = document.getElementById('equation-plaque')!;
    this.equationText = document.getElementById('equation-text')!;
    this.feedbackToast = document.getElementById('feedback-toast')!;
    this.coinPill = document.getElementById('coin-pill')!;
    this.coinText = document.getElementById('coin-text')!;
    this.hintBtn = document.getElementById('hint-btn') as HTMLButtonElement;
    this.muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
    this.muteIcon = document.getElementById('mute-icon')!;
    this.wispBubble = document.getElementById('wisp-bubble')!;
    this.wispBubbleText = document.getElementById('wisp-bubble-text')!;
    this.subGroup = document.getElementById('sub-group')!;
    this.divGroup = document.getElementById('div-group')!;
    this.trayInstruction = document.getElementById('tray-instruction')!;
    this.titleBestBadge = document.getElementById('title-best-badge')!;
    this.titleBestVal = document.getElementById('title-best-val')!;
    this.sumCoins = document.getElementById('sum-coins')!;
    this.sumPerfect = document.getElementById('sum-perfect')!;
    this.sumBest = document.getElementById('sum-best')!;

    // Device-aware prompt copy
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    this.trayInstruction.textContent = isCoarse
      ? 'Tap an operation for BOTH pans — or tap one weight to test balance'
      : 'Apply an inverse operation to BOTH pans — or click any single weight to test balance';

    this.startBtn.addEventListener('click', () => this.callbacks.onStart());
    this.replayBtn.addEventListener('click', () => this.callbacks.onReplay());
    this.hintBtn.addEventListener('click', () => this.callbacks.onToggleHint());
    this.muteBtn.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuted(muted);
    });
  }

  public setReady(bestCoins: number): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'Begin Balancing';
    if (bestCoins > 0) {
      this.titleBestBadge.classList.remove('hidden-el');
      this.titleBestVal.textContent = String(bestCoins);
    }
  }

  public setScreen(mode: ScreenMode): void {
    if (mode === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.victoryOverlay.classList.add('hidden');
      this.uiLayer.classList.add('hidden-el');
    } else if (mode === 'playing') {
      this.titleOverlay.classList.add('hidden');
      this.victoryOverlay.classList.add('hidden');
      this.uiLayer.classList.remove('hidden-el');
    } else {
      this.titleOverlay.classList.add('hidden');
      this.victoryOverlay.classList.remove('hidden');
      this.uiLayer.classList.add('hidden-el');
    }
  }

  public setPuzzle(puzzle: PuzzleDef, index: number, total: number, pans: PanState): void {
    this.levelText.textContent = `Puzzle ${index + 1} / ${total}`;
    this.typeText.textContent = puzzle.kind === 'add' ? 'Addition' : 'Multiplication';
    this.updateEquation(pans, 'normal');
    this.renderToolButtons(puzzle);
    this.hideWispBubble();
  }

  public updateEquation(pans: PanState, state: 'normal' | 'solved' | 'error'): void {
    this.equationText.innerHTML = formatEquationHtml(pans);
    this.equationPlaque.classList.toggle('solved', state === 'solved');
    this.equationPlaque.classList.toggle('error', state === 'error');
  }

  private renderToolButtons(puzzle: PuzzleDef): void {
    // Clear existing buttons while preserving group labels
    this.subGroup.querySelectorAll('button').forEach((b) => b.remove());
    this.divGroup.querySelectorAll('button').forEach((b) => b.remove());

    for (const n of puzzle.subOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'op-btn sub-btn';
      btn.textContent = `− ${n}g`;
      btn.setAttribute('aria-label', `Subtract ${n} grams from both pans`);
      btn.addEventListener('click', () => this.callbacks.onSubtract(n));
      this.subGroup.appendChild(btn);
    }

    for (const d of puzzle.divOptions) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'op-btn div-btn';
      btn.textContent = `÷ ${d}`;
      btn.setAttribute('aria-label', `Split both pans into ${d} equal groups`);
      btn.addEventListener('click', () => this.callbacks.onDivide(d));
      this.divGroup.appendChild(btn);
    }
  }

  public setButtonsEnabled(enabled: boolean): void {
    this.subGroup.querySelectorAll('button').forEach((b) => {
      (b as HTMLButtonElement).disabled = !enabled;
    });
    this.divGroup.querySelectorAll('button').forEach((b) => {
      (b as HTMLButtonElement).disabled = !enabled;
    });
  }

  public setCoins(coins: number, animate = false): void {
    this.coinText.textContent = String(coins);
    if (animate) {
      this.coinPill.classList.add('bump');
      window.setTimeout(() => this.coinPill.classList.remove('bump'), 260);
    }
  }

  public showToast(message: string, tone: 'good' | 'warn' | 'gold' = 'good', durationMs = 2400): void {
    this.feedbackToast.textContent = message;
    this.feedbackToast.className = `feedback-toast visible ${tone}`;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.feedbackToast.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  public showWispBubble(text: string): void {
    this.wispBubbleText.textContent = text;
    this.wispBubble.classList.add('visible');
    this.hintBtn.classList.add('glow-hint');
  }

  public hideWispBubble(): void {
    this.wispBubble.classList.remove('visible');
    this.hintBtn.classList.remove('glow-hint');
  }

  public setMuted(muted: boolean): void {
    this.muteIcon.textContent = muted ? '🔇' : '🔊';
  }

  public showVictory(coins: number, perfectSolves: number, total: number, bestCoins: number): void {
    this.sumCoins.textContent = String(coins);
    this.sumPerfect.textContent = `${perfectSolves}/${total}`;
    this.sumBest.textContent = String(bestCoins);
    this.setScreen('gameover');
  }
}
