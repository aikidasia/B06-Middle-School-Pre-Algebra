import type { GameScreen, GameStateSnapshot, MachineProblem } from '../types';
import { formatNumber, formatSlopeReadout } from '../math/problems';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onReject: () => void;
  onToggleMute: () => void;
}

export class HudOverlay {
  private readonly hudTop: HTMLElement;
  private readonly hudBody: HTMLElement;
  private readonly inspectPanel: HTMLElement;
  private readonly titleOverlay: HTMLElement;
  private readonly gameoverOverlay: HTMLElement;
  private readonly feedbackBanner: HTMLElement;

  private readonly elScore: HTMLElement;
  private readonly elStreak: HTMLElement;
  private readonly elWave: HTMLElement;
  private readonly elUnit: HTMLElement;
  private readonly elShields: HTMLElement;
  private readonly btnMute: HTMLButtonElement;

  private readonly elMachineId: HTMLElement;
  private readonly elRepBadge: HTMLElement;
  private readonly elSpeedVal: HTMLElement;
  private readonly elSpeedFill: HTMLElement;
  private readonly elEqBox: HTMLElement;
  private readonly elEqText: HTMLElement;
  private readonly elTableBox: HTMLElement;
  private readonly elTableBody: HTMLElement;
  private readonly elAimK: HTMLElement;
  private readonly elPromptHint: HTMLElement;
  private readonly elRejectHotkey: HTMLElement;
  private readonly btnReject: HTMLButtonElement;

  private readonly elTitleBest: HTMLElement;
  private readonly btnStart: HTMLButtonElement;
  private readonly btnRestart: HTMLButtonElement;
  private readonly elGoScore: HTMLElement;
  private readonly elGoBest: HTMLElement;
  private readonly elGoWave: HTMLElement;
  private readonly elGoAcc: HTMLElement;

  private feedbackTimer: number | null = null;
  private readonly isCoarsePointer: boolean;

  constructor(callbacks: HudCallbacks) {
    this.hudTop = document.getElementById('hud-top')!;
    this.hudBody = document.getElementById('hud-body')!;
    this.inspectPanel = document.getElementById('inspect-panel')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.gameoverOverlay = document.getElementById('gameover-overlay')!;
    this.feedbackBanner = document.getElementById('feedback-banner')!;

    this.elScore = document.getElementById('hud-score')!;
    this.elStreak = document.getElementById('hud-streak')!;
    this.elWave = document.getElementById('hud-wave')!;
    this.elUnit = document.getElementById('hud-unit')!;
    this.elShields = document.getElementById('hud-shields')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.elMachineId = document.getElementById('machine-id')!;
    this.elRepBadge = document.getElementById('rep-badge')!;
    this.elSpeedVal = document.getElementById('speed-bonus-val')!;
    this.elSpeedFill = document.getElementById('speed-bar-fill')!;
    this.elEqBox = document.getElementById('eq-box')!;
    this.elEqText = document.getElementById('eq-text')!;
    this.elTableBox = document.getElementById('table-box')!;
    this.elTableBody = document.getElementById('table-body')!;
    this.elAimK = document.getElementById('aim-k-val')!;
    this.elPromptHint = document.getElementById('prompt-hint')!;
    this.elRejectHotkey = document.getElementById('reject-hotkey')!;
    this.btnReject = document.getElementById('btn-reject') as HTMLButtonElement;

    this.elTitleBest = document.getElementById('title-best')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
    this.elGoScore = document.getElementById('go-score')!;
    this.elGoBest = document.getElementById('go-best')!;
    this.elGoWave = document.getElementById('go-wave')!;
    this.elGoAcc = document.getElementById('go-acc')!;

    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    if (this.isCoarsePointer) {
      this.elPromptHint.textContent =
        'Drag or tap the grid to aim & fire the gold origin ray from (0, 0), or tap Reject / Divert.';
      this.elRejectHotkey.textContent = 'Tap to Divert Faulty Belt';
    }

    this.btnStart.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onStart();
    });
    this.btnRestart.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onRestart();
    });
    this.btnReject.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onReject();
    });
    this.btnMute.addEventListener('click', (e) => {
      e.stopPropagation();
      callbacks.onToggleMute();
    });
  }

  public setScreen(screen: GameScreen): void {
    this.titleOverlay.classList.toggle('hidden', screen !== 'title');
    this.gameoverOverlay.classList.toggle('hidden', screen !== 'gameover');
    this.hudTop.classList.toggle('hidden', screen !== 'playing');
    this.hudBody.classList.toggle('hidden', screen !== 'playing');
    if (screen !== 'playing') {
      this.hideFeedback();
    }
  }

  public setStartEnabled(enabled: boolean): void {
    this.btnStart.disabled = !enabled;
  }

  public syncStats(state: GameStateSnapshot): void {
    this.elScore.textContent = String(state.score);
    const mult = Math.min(4, 1 + Math.floor(state.streak / 3));
    this.elStreak.textContent = state.streak > 0 ? `${state.streak} (${mult}x)` : '0';
    this.elWave.textContent = String(state.wave);
    this.elUnit.textContent = `${Math.min(state.unitInWave + 1, state.unitsPerWave)}/${state.unitsPerWave}`;
    this.elTitleBest.textContent = `BEST SHIFT: ${state.highScore} GEAR PARTS`;

    const pips = this.elShields.querySelectorAll('.shield-pip');
    pips.forEach((pip, idx) => {
      pip.classList.toggle('lost', idx >= state.lives);
    });

    this.btnMute.textContent = state.muted ? 'MUTED' : 'SFX ON';
  }

  public setMachine(problem: MachineProblem | null): void {
    if (!problem) return;
    this.elMachineId.textContent = problem.id;

    const badgeMap: Record<MachineProblem['representation'], string> = {
      table: 'TABLE + GRAPH',
      equation: 'EQUATION + GRAPH',
      mixed: 'MIXED SPEC',
    };
    this.elRepBadge.textContent = badgeMap[problem.representation];

    const showEq = problem.equationText !== null && (problem.representation === 'equation' || problem.representation === 'mixed');
    const showTable = problem.representation === 'table' || problem.representation === 'mixed';

    this.elEqBox.classList.toggle('hidden', !showEq);
    if (showEq && problem.equationText) {
      this.elEqText.textContent = problem.equationText;
    }

    this.elTableBox.classList.toggle('hidden', !showTable);
    if (showTable) {
      this.elTableBody.innerHTML = '';
      for (const pt of problem.points) {
        const tr = document.createElement('tr');
        const tdX = document.createElement('td');
        const tdY = document.createElement('td');
        tdX.textContent = formatNumber(pt.x);
        tdY.textContent = formatNumber(pt.y);
        tr.appendChild(tdX);
        tr.appendChild(tdY);
        this.elTableBody.appendChild(tr);
      }
    }
  }

  public updateSpeedBonus(bonus: number, maxBonus: number): void {
    const pct = Math.max(0, Math.min(100, (bonus / maxBonus) * 100));
    this.elSpeedVal.textContent = `+${Math.round(bonus)}`;
    this.elSpeedFill.style.width = `${pct.toFixed(1)}%`;
  }

  public updateAimReadout(slope: number): void {
    this.elAimK.textContent = formatSlopeReadout(slope);
  }

  public showFeedback(text: string, kind: 'ok' | 'fault' | 'info', durationMs = 2000): void {
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
    this.feedbackBanner.textContent = text;
    this.feedbackBanner.className = `show ${kind}`;
    this.feedbackTimer = window.setTimeout(() => {
      this.feedbackBanner.classList.remove('show');
      this.feedbackTimer = null;
    }, durationMs);
  }

  public hideFeedback(): void {
    if (this.feedbackTimer !== null) {
      window.clearTimeout(this.feedbackTimer);
      this.feedbackTimer = null;
    }
    this.feedbackBanner.classList.remove('show');
  }

  public showGameOver(state: GameStateSnapshot): void {
    this.elGoScore.textContent = String(state.score);
    this.elGoBest.textContent = String(state.highScore);
    this.elGoWave.textContent = String(state.wave);
    const acc = state.attempts > 0 ? Math.round((state.correctCount / state.attempts) * 100) : 0;
    this.elGoAcc.textContent = `${acc}%`;
    this.setScreen('gameover');
  }

  /**
   * Returns reserved screen margins in pixels so Phaser lays out the coordinate grid
   * without colliding with the top HUD bar or the right inspection panel.
   */
  public getReservedMargins(viewW: number, viewH: number): { top: number; right: number; bottom: number; left: number } {
    const isPortraitPhone = viewW <= 600 && viewH > viewW;
    if (isPortraitPhone) {
      return {
        top: 66,
        right: 14,
        bottom: Math.round(viewH * 0.42),
        left: 14,
      };
    }
    const panelW = this.inspectPanel.offsetWidth || (viewW <= 900 ? 245 : 296);
    const topH = this.hudTop.offsetHeight || (viewH <= 460 ? 44 : 58);
    return {
      top: topH + 18,
      right: panelW + 26,
      bottom: 18,
      left: 18,
    };
  }
}
