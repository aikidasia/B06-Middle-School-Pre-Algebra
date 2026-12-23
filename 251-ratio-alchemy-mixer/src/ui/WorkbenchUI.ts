import { BatchEvaluation, GameStateSnapshot, PigmentId, RatioOrder } from '../types';
import { mixPigmentColors, PIGMENTS } from '../math/ratioLogic';
import { SoundController } from '../audio/SoundController';

export interface UIActions {
  onStart: () => void;
  onAdjust: (which: 'A' | 'B', delta: number) => void;
  onScale: (factor: number) => void;
  onPour: () => void;
  onRinse: () => void;
  onNextOrder: () => void;
  onAcceptRoyal: () => void;
  onNextShift: () => void;
}

export class WorkbenchUI {
  private soundCtrl: SoundController;
  private actions: UIActions;
  private modalMode: 'none' | 'royal' | 'shift' = 'none';

  // Cached DOM references
  private titleOverlay = document.getElementById('title-overlay')!;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;
  private hudBar = document.getElementById('hud-bar')!;
  private workspaceGrid = document.getElementById('workspace-grid')!;
  private hudShift = document.getElementById('hud-shift')!;
  private hudOrder = document.getElementById('hud-order')!;
  private hudStars = document.getElementById('hud-stars')!;
  private hudStreak = document.getElementById('hud-streak')!;
  private muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;

  private ledgerPanel = document.getElementById('ledger-panel')!;
  private orderKicker = document.getElementById('order-kicker')!;
  private orderTitle = document.getElementById('order-title')!;
  private targetChipDot = document.getElementById('target-chip-dot')!;
  private orderGoalBanner = document.getElementById('order-goal-banner')!;
  private thDotA = document.getElementById('th-dot-a')!;
  private thNameA = document.getElementById('th-name-a')!;
  private thDotB = document.getElementById('th-dot-b')!;
  private thNameB = document.getElementById('th-name-b')!;
  private tableBody = document.getElementById('ratio-table-body')!;

  private ctrlDotA = document.getElementById('ctrl-dot-a')!;
  private ctrlNameA = document.getElementById('ctrl-name-a')!;
  private ctrlValA = document.getElementById('ctrl-val-a')!;
  private ctrlDotB = document.getElementById('ctrl-dot-b')!;
  private ctrlNameB = document.getElementById('ctrl-name-b')!;
  private ctrlValB = document.getElementById('ctrl-val-b')!;
  private primaryBtn = document.getElementById('primary-action-btn') as HTMLButtonElement;

  private shadeReadout = document.getElementById('shade-readout')!;
  private readoutTitle = document.getElementById('readout-title')!;
  private readoutStars = document.getElementById('readout-stars')!;
  private swatchTarget = document.getElementById('swatch-target')!;
  private swatchTargetRatio = document.getElementById('swatch-target-ratio')!;
  private swatchYours = document.getElementById('swatch-yours')!;
  private swatchYoursRatio = document.getElementById('swatch-yours-ratio')!;
  private readoutMsg = document.getElementById('readout-msg')!;

  private modalOverlay = document.getElementById('modal-overlay')!;
  private modalCard = document.getElementById('modal-card')!;
  private modalBadge = document.getElementById('modal-badge')!;
  private modalTitle = document.getElementById('modal-title')!;
  private modalUnlock = document.getElementById('modal-unlock')!;
  private modalBody = document.getElementById('modal-body')!;
  private modalCtaBtn = document.getElementById('modal-cta-btn') as HTMLButtonElement;

  private currentVatPhase: GameStateSnapshot['vatPhase'] = 'idle';

  constructor(soundCtrl: SoundController, actions: UIActions) {
    this.soundCtrl = soundCtrl;
    this.actions = actions;
    this.bindEvents();
    this.updateMuteLabel();
  }

  public markReady(): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'Begin Shift';
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.disabled) return;
      this.titleOverlay.classList.add('hidden');
      this.hudBar.classList.remove('hidden');
      this.workspaceGrid.classList.remove('hidden');
      this.actions.onStart();
      this.updateMuteLabel();
    });

    this.muteBtn.addEventListener('click', () => {
      this.soundCtrl.toggleMute();
      this.updateMuteLabel();
    });

    document.getElementById('btn-a-minus')?.addEventListener('click', () => this.actions.onAdjust('A', -1));
    document.getElementById('btn-a-plus')?.addEventListener('click', () => this.actions.onAdjust('A', 1));
    document.getElementById('btn-a-minus5')?.addEventListener('click', () => this.actions.onAdjust('A', -5));
    document.getElementById('btn-a-plus5')?.addEventListener('click', () => this.actions.onAdjust('A', 5));

    document.getElementById('btn-b-minus')?.addEventListener('click', () => this.actions.onAdjust('B', -1));
    document.getElementById('btn-b-plus')?.addEventListener('click', () => this.actions.onAdjust('B', 1));
    document.getElementById('btn-b-minus5')?.addEventListener('click', () => this.actions.onAdjust('B', -5));
    document.getElementById('btn-b-plus5')?.addEventListener('click', () => this.actions.onAdjust('B', 5));

    document.querySelectorAll<HTMLButtonElement>('#scale-btns .scale-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const factor = parseFloat(btn.dataset.scale || '1');
        if (Number.isFinite(factor)) {
          this.actions.onScale(factor);
        }
      });
    });

    this.primaryBtn.addEventListener('click', () => {
      if (this.currentVatPhase === 'idle') {
        this.actions.onPour();
      } else if (this.currentVatPhase === 'botched') {
        this.actions.onRinse();
      } else if (this.currentVatPhase === 'matched') {
        this.actions.onNextOrder();
      }
    });

    this.modalCtaBtn.addEventListener('click', () => {
      const mode = this.modalMode;
      this.modalMode = 'none';
      this.modalOverlay.classList.add('hidden');
      if (mode === 'royal') {
        this.actions.onAcceptRoyal();
      } else if (mode === 'shift') {
        this.actions.onNextShift();
      }
    });

    // Keyboard shortcuts for desktop players
    window.addEventListener('keydown', (e) => {
      if (!this.titleOverlay.classList.contains('hidden')) {
        if ((e.key === 'Enter' || e.key === ' ') && !this.startBtn.disabled) {
          e.preventDefault();
          this.startBtn.click();
        }
        return;
      }
      if (!this.modalOverlay.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.modalCtaBtn.click();
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.primaryBtn.click();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        this.actions.onAdjust('A', 1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        this.actions.onAdjust('A', -1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.actions.onAdjust('B', 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.actions.onAdjust('B', -1);
      } else if (e.key === 'm' || e.key === 'M') {
        this.soundCtrl.toggleMute();
        this.updateMuteLabel();
      }
    });
  }

  private updateMuteLabel(): void {
    const muted = this.soundCtrl.isMuted();
    this.muteBtn.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  }

  public sync(
    snapshot: GameStateSnapshot,
    order: RatioOrder,
    evaluation: BatchEvaluation | null,
  ): void {
    this.currentVatPhase = snapshot.vatPhase;

    if (snapshot.screen === 'playing') {
      this.titleOverlay.classList.add('hidden');
      this.hudBar.classList.remove('hidden');
      this.workspaceGrid.classList.remove('hidden');
    }

    // Top HUD
    this.hudShift.textContent = `${snapshot.shift}`;
    this.hudOrder.textContent = snapshot.isRoyal
      ? 'Royal'
      : `${snapshot.orderIndex + 1} / ${snapshot.totalOrdersInShift}`;
    this.hudStars.textContent = `${snapshot.stars} ★`;
    this.hudStreak.textContent = `${snapshot.streak}`;

    // Order header & pigments
    const pA = PIGMENTS[order.pigmentA];
    const pB = PIGMENTS[order.pigmentB];
    const targetColor = mixPigmentColors(order.pigmentA, order.pigmentB, order.baseA, order.baseB);

    this.ledgerPanel.classList.toggle('royal-mode', Boolean(order.isRoyal));
    this.orderKicker.classList.toggle('royal', Boolean(order.isRoyal));
    this.orderKicker.textContent = order.isRoyal
      ? '👑 Royal Courier Commission'
      : `Shift ${snapshot.shift} • Order ${snapshot.orderIndex + 1}`;
    this.orderTitle.textContent = order.textileName;
    this.targetChipDot.style.backgroundColor = targetColor.hex;

    // Goal description
    if (order.targetType === 'total') {
      this.orderGoalBanner.innerHTML = `Keep ratio <strong>${order.baseA} : ${order.baseB}</strong> to fill a <strong>${order.targetValue} L</strong> vat.`;
    } else if (order.targetType === 'pigmentA') {
      this.orderGoalBanner.innerHTML = `Keep ratio <strong>${order.baseA} : ${order.baseB}</strong> using <strong>${order.targetValue} L</strong> of ${pA.name}.`;
    } else {
      this.orderGoalBanner.innerHTML = `Keep ratio <strong>${order.baseA} : ${order.baseB}</strong> using <strong>${order.targetValue} L</strong> of ${pB.name}.`;
    }

    // Pigment table headers & controls
    this.thDotA.style.backgroundColor = pA.hex;
    this.thNameA.textContent = pA.name;
    this.thDotB.style.backgroundColor = pB.hex;
    this.thNameB.textContent = pB.name;

    this.ctrlDotA.style.backgroundColor = pA.hex;
    this.ctrlNameA.textContent = pA.name;
    this.ctrlValA.textContent = `${snapshot.amountA} L`;

    this.ctrlDotB.style.backgroundColor = pB.hex;
    this.ctrlNameB.textContent = pB.name;
    this.ctrlValB.textContent = `${snapshot.amountB} L`;

    // Render Multi-Row Ratio Table
    this.renderRatioTable(order, snapshot.amountA, snapshot.amountB);

    // Primary button state
    this.primaryBtn.classList.remove('btn-rinse', 'btn-next');
    if (snapshot.vatPhase === 'idle') {
      this.primaryBtn.disabled = snapshot.amountA + snapshot.amountB <= 0;
      this.primaryBtn.textContent = 'Pour Batch';
    } else if (snapshot.vatPhase === 'pouring') {
      this.primaryBtn.disabled = true;
      this.primaryBtn.textContent = 'Pouring...';
    } else if (snapshot.vatPhase === 'rinsing') {
      this.primaryBtn.disabled = true;
      this.primaryBtn.textContent = 'Rinsing Vat...';
    } else if (snapshot.vatPhase === 'botched') {
      this.primaryBtn.disabled = false;
      this.primaryBtn.classList.add('btn-rinse');
      this.primaryBtn.textContent = 'Rinse Vat';
    } else if (snapshot.vatPhase === 'matched') {
      this.primaryBtn.disabled = false;
      this.primaryBtn.classList.add('btn-next');
      this.primaryBtn.textContent = order.isRoyal ? 'Claim Royal Seal' : 'Next Order';
    }

    // Shade-Comparison Readout
    if (evaluation && (snapshot.vatPhase === 'matched' || snapshot.vatPhase === 'botched')) {
      this.shadeReadout.classList.remove('hidden', 'state-perfect', 'state-off', 'state-volume');
      if (evaluation.status === 'perfect') {
        this.shadeReadout.classList.add('state-perfect');
        this.readoutStars.textContent = '★'.repeat(Math.min(5, evaluation.starsEarned));
      } else if (evaluation.status === 'wrong_volume') {
        this.shadeReadout.classList.add('state-volume');
        this.readoutStars.textContent = '';
      } else {
        this.shadeReadout.classList.add('state-off');
        this.readoutStars.textContent = '';
      }

      this.readoutTitle.textContent = evaluation.title;
      this.swatchTarget.style.backgroundColor = evaluation.targetColorHex;
      this.swatchTargetRatio.textContent = `${evaluation.simplifiedBase} (${evaluation.expectedTotal} L)`;
      this.swatchYours.style.backgroundColor = evaluation.pouredColorHex;
      this.swatchYoursRatio.textContent = `${evaluation.pouredA} : ${evaluation.pouredB} (${evaluation.pouredTotal} L)`;
      this.readoutMsg.textContent = evaluation.message;
    } else {
      this.shadeReadout.classList.add('hidden');
    }
  }

  private renderRatioTable(order: RatioOrder, amountA: number, amountB: number): void {
    const baseTotal = order.baseA + order.baseB;
    const curTotal = amountA + amountB;

    const rowsHtml: string[] = [];

    // Row 1: Base Ratio
    rowsHtml.push(`
      <tr class="row-base">
        <td class="row-tag">Base Recipe</td>
        <td>${order.baseA}</td>
        <td>${order.baseB}</td>
        <td>${baseTotal} L</td>
      </tr>
    `);

    // Guide rows (e.g., ×2 or ÷2)
    for (const g of order.guideRows) {
      rowsHtml.push(`
        <tr class="row-guide">
          <td class="row-tag">Guide (${g.label})</td>
          <td>${g.a}</td>
          <td>${g.b}</td>
          <td>${g.a + g.b} L</td>
        </tr>
      `);
    }

    // Target Requirement Row
    const targetA = order.targetType === 'pigmentA' ? `<span class="target-cell-highlight">${order.targetValue}</span>` : '?';
    const targetB = order.targetType === 'pigmentB' ? `<span class="target-cell-highlight">${order.targetValue}</span>` : '?';
    const targetT = order.targetType === 'total' ? `<span class="target-cell-highlight">${order.targetValue} L</span>` : '?';
    rowsHtml.push(`
      <tr class="row-guide">
        <td class="row-tag">Target Vat</td>
        <td>${targetA}</td>
        <td>${targetB}</td>
        <td>${targetT}</td>
      </tr>
    `);

    // Active Player Batch Row
    rowsHtml.push(`
      <tr class="row-active">
        <td class="row-tag">Your Batch</td>
        <td>${amountA}</td>
        <td>${amountB}</td>
        <td>${curTotal} L</td>
      </tr>
    `);

    this.tableBody.innerHTML = rowsHtml.join('');
  }

  public showRoyalCommissionModal(shiftNumber: number, order: RatioOrder): void {
    this.modalMode = 'royal';
    this.modalCard.classList.add('royal-card');
    this.modalBadge.textContent = '👑 Zero-Botch Shift Bonus!';
    this.modalTitle.textContent = 'Royal Courier Arrived!';
    this.modalUnlock.classList.add('hidden');
    this.modalBody.textContent = `Flawless precision across all 3 orders of Shift ${shiftNumber}! A royal courier has delivered a prestigious commission: "${order.textileName}". Complete it for bonus stars!`;
    this.modalCtaBtn.textContent = 'Accept Royal Commission';
    this.modalOverlay.classList.remove('hidden');
  }

  public showShiftCompleteModal(
    shiftNumber: number,
    starsEarned: number,
    unlockedPigment?: PigmentId,
    completedRoyal?: boolean,
  ): void {
    this.modalMode = 'shift';
    this.modalCard.classList.toggle('royal-card', Boolean(completedRoyal));
    this.modalBadge.textContent = completedRoyal
      ? '👑 Royal Seal Earned'
      : `Shift ${shiftNumber} Complete`;
    this.modalTitle.textContent = completedRoyal
      ? 'Masterpiece Delivered!'
      : 'Shift Complete!';

    if (unlockedPigment) {
      const p = PIGMENTS[unlockedPigment];
      this.modalUnlock.innerHTML = `<span class="pigment-dot" style="background:${p.hex}"></span> Unlocked Pigment: <strong>${p.name}</strong>`;
      this.modalUnlock.classList.remove('hidden');
    } else {
      this.modalUnlock.classList.add('hidden');
    }

    this.modalBody.textContent = `You earned ${starsEarned} ★ in Shift ${shiftNumber}. Ready for deeper pigments and new ratio challenges in Shift ${shiftNumber + 1}?`;
    this.modalCtaBtn.textContent = `Start Shift ${shiftNumber + 1}`;
    this.modalOverlay.classList.remove('hidden');
  }
}
