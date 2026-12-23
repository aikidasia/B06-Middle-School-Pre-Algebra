import { boutiqueAudio } from '../audio';
import { formatCents } from '../data/orders';
import { gameStore } from '../engine/gameStore';

const DIGIT_PLACES = [
  { label: '$100', cents: 10000 },
  { label: '$10', cents: 1000 },
  { label: '$1', cents: 100 },
  { label: '10¢', cents: 10 },
  { label: '1¢', cents: 1 },
] as const;

export class BoutiqueHUD {
  private root: HTMLElement;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private keyBuffer = '';
  private keyBufferTimer: number | null = null;

  constructor(root: HTMLElement) {
    this.root = root;
    this.onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
    window.addEventListener('keydown', this.onKeyDownBound);

    gameStore.on('change', () => this.render());
    this.render();
  }

  private getFlipperDigits(cents: number): number[] {
    const clamped = Math.max(0, Math.min(99999, Math.round(cents)));
    return [
      Math.floor(clamped / 10000) % 10,
      Math.floor(clamped / 1000) % 10,
      Math.floor(clamped / 100) % 10,
      Math.floor(clamped / 10) % 10,
      clamped % 10,
    ];
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (gameStore.screen === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        gameStore.startNewGame();
      }
      return;
    }

    if (gameStore.screen === 'day_summary') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        gameStore.startNextDay();
      }
      return;
    }

    if (gameStore.screen === 'victory' || gameStore.screen === 'gameover') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        gameStore.startNewGame();
      }
      return;
    }

    if (gameStore.screen !== 'playing') return;

    if (gameStore.feedback) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        gameStore.advanceAfterFeedback();
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      gameStore.ringUp();
      return;
    }

    if (e.key === 'Backspace') {
      e.preventDefault();
      if (gameStore.selectedCardIds.length > 0) {
        gameStore.removeSlot(gameStore.selectedCardIds.length - 1);
      }
      return;
    }

    if (e.key.toLowerCase() === 'm') {
      boutiqueAudio.toggleMute();
      this.render();
      return;
    }

    // Direct numeric typing onto brass price-tag flippers (e.g., typing "48.00" or "4800")
    if (/^[0-9.]$/.test(e.key)) {
      this.keyBuffer += e.key;
      if (this.keyBufferTimer !== null) window.clearTimeout(this.keyBufferTimer);
      this.keyBufferTimer = window.setTimeout(() => {
        this.keyBuffer = '';
      }, 1500);

      const parsed = Number.parseFloat(this.keyBuffer);
      if (Number.isFinite(parsed) && parsed >= 0 && parsed < 1000) {
        gameStore.setFlipperCents(Math.round(parsed * 100));
      }
    }
  }

  render(): void {
    const snap = gameStore.getSnapshot();
    const muted = boutiqueAudio.isMuted();

    if (snap.screen === 'title') {
      this.root.innerHTML = `
        <div class="hud-top">
          <div class="hud-pill day-pill">
            <span class="day-name">Grade 7 Retail Math</span>
          </div>
          <div class="hud-group">
            ${snap.highScore > 0 ? `<div class="hud-pill"><span class="label">Best</span><span class="val">${snap.highScore}</span></div>` : ''}
            <button class="icon-btn interactive" data-action="mute" aria-label="Toggle Sound">${muted ? 'SFX: OFF' : 'SFX: ON'}</button>
          </div>
        </div>
        <div class="overlay-backdrop">
          <div class="boutique-card title-card">
            <div class="card-kicker">Boutique Street · Percent Simulator</div>
            <h1 class="card-title">Markup &amp; Discount Bazaar</h1>
            <p class="card-subtitle">
              Chain exact percent-change multiplier cards onto brass price tags, watch the live receipt tape, and dial the register before Clearance Madness drains your margins!
            </p>
            <div class="how-pills">
              <div class="how-pill"><strong>1. Chain Cards</strong>+20% → × 1.20<br>-20% → × 0.80</div>
              <div class="how-pill"><strong>2. Read Tape</strong>See why +20% then -20% is × 0.96!</div>
              <div class="how-pill"><strong>3. Ring Up!</strong>Set brass flippers &amp; protect profit.</div>
            </div>
            <button class="btn-primary interactive" data-action="start">OPEN SHOP</button>
          </div>
        </div>
      `;
      this.bindEvents();
      return;
    }

    const order = gameStore.currentOrder;
    const tapeLines = gameStore.computeTapeLines();
    const tapeCents = gameStore.computeTapeCents();
    const estProfit = tapeCents - order.wholesaleCents;
    const digits = this.getFlipperDigits(snap.flipperCents);

    const starsHtml = Array.from({ length: snap.maxLives }, (_, i) =>
      `<span class="${i < snap.lives ? '' : 'lost'}">★</span>`
    ).join('');

    const rulesHtml = order.steps
      .map((step, i) => {
        const cls =
          step.kind === 'discount'
            ? 'decrease'
            : step.kind === 'markup'
              ? 'increase'
              : 'tax';
        const filled = i < gameStore.selectedCardIds.length;
        return `
          <div class="rule-pill ${cls}">
            <span><span class="rule-step-num">${i + 1}.</span> ${step.label}</span>
            <span class="rule-badge">${filled ? '✓' : 'Step ' + (i + 1)}</span>
          </div>
        `;
      })
      .join('');

    const chainSlotsHtml = order.steps
      .map((_, i) => {
        const card = gameStore.selectedCards[i];
        return `
          <span class="chain-arrow">→</span>
          <button class="chain-slot interactive ${card ? 'filled' : ''}" data-action="remove-slot" data-slot="${i}" title="${card ? 'Tap to remove' : 'Pick a multiplier card below'}">
            ${card ? card.label : `Slot ${i + 1}`}
          </button>
        `;
      })
      .join('');

    const cardsHtml = gameStore.deck
      .map(
        (card) => `
          <button class="mult-card interactive" data-action="pick-card" data-card-id="${card.id}" ${card.used ? 'disabled' : ''}>
            <span>${card.label}</span>
          </button>
        `
      )
      .join('');

    const tapeHtml = tapeLines
      .map(
        (line, idx) => `
          <div class="receipt-line ${idx > 0 ? 'step' : ''}">
            <span>${line.label}</span>
            <span>${formatCents(line.cents)}</span>
          </div>
        `
      )
      .join('');

    const flippersHtml = DIGIT_PLACES.map((place, idx) => {
      const dot = idx === 3 ? `<span class="flipper-dot">.</span>` : '';
      return `
        ${dot}
        <div class="digit-col">
          <button class="flip-step-btn interactive" data-action="flip" data-place="${place.cents}" data-delta="1" aria-label="Increase ${place.label}">▲</button>
          <div class="digit-drum">${digits[idx]}</div>
          <button class="flip-step-btn interactive" data-action="flip" data-place="${place.cents}" data-delta="-1" aria-label="Decrease ${place.label}">▼</button>
        </div>
      `;
    }).join('');

    const warningHtml = snap.warningActive
      ? `
        <div class="warning-notice">
          <div class="wn-title">⚠ FINANCIAL WARNING NOTICE</div>
          <div class="wn-body">
            ${
              snap.fundsCents <= 6500
                ? `Store funds critically low (${formatCents(snap.fundsCents)})! Exact checkouts required to avoid bankruptcy.`
                : `Current receipt (${formatCents(tapeCents)}) is below wholesale cost (${formatCents(order.wholesaleCents)})! Check your multipliers.`
            }
          </div>
        </div>
      `
      : '';

    const clearanceHtml = order.clearanceEvent
      ? `<div class="clearance-banner">⚡ CLEARANCE MADNESS · STACKED COUPONS</div>`
      : '';

    const feedbackModalHtml = gameStore.feedback
      ? `
        <div class="overlay-backdrop">
          <div class="feedback-card ${gameStore.feedback.ok ? 'ok' : 'err'}">
            <h2 class="fb-title ${gameStore.feedback.ok ? 'ok' : 'err'}">${gameStore.feedback.title}</h2>
            <p class="card-subtitle" style="margin-bottom:6px">${gameStore.feedback.detail}</p>
            <div class="fb-math">${gameStore.feedback.mathBreakdown}</div>
            <div class="fb-insight"><strong>Math Tip:</strong> ${gameStore.feedback.insight}</div>
            <button class="btn-primary emerald interactive" data-action="next-customer">
              ${snap.lives <= 0 || snap.fundsCents <= 0 ? 'View Ledger →' : 'Next Customer →'}
            </button>
          </div>
        </div>
      `
      : '';

    const summaryModalHtml =
      snap.screen === 'day_summary'
        ? `
          <div class="overlay-backdrop">
            <div class="boutique-card">
              <div class="card-kicker">Shift Complete · Day ${snap.day} of ${snap.totalDays}</div>
              <h2 class="card-title">${snap.dayTitle} Cleared!</h2>
              <p class="card-subtitle">Your brass register balanced cleanly. Ready for tomorrow's pricing rush?</p>
              <div class="summary-stats">
                <div class="stat-box"><div class="s-lbl">Store Funds</div><div class="s-val">${formatCents(snap.fundsCents)}</div></div>
                <div class="stat-box"><div class="s-lbl">Day Accuracy</div><div class="s-val">${gameStore.dayCorrect}/${snap.ordersInDay}</div></div>
                <div class="stat-box"><div class="s-lbl">Score</div><div class="s-val">${snap.score}</div></div>
                <div class="stat-box"><div class="s-lbl">Best Streak</div><div class="s-val">${snap.bestStreak}×</div></div>
              </div>
              <button class="btn-primary interactive" data-action="next-day">Start Day ${snap.day + 1} →</button>
            </div>
          </div>
        `
        : '';

    const endModalHtml =
      snap.screen === 'victory' || snap.screen === 'gameover'
        ? `
          <div class="overlay-backdrop">
            <div class="boutique-card">
              <div class="card-kicker">${snap.screen === 'victory' ? 'Bazaar Master · All 3 Days Complete' : snap.fundsCents <= 0 ? 'Bankruptcy Notice' : 'Shop Closed'}</div>
              <h2 class="card-title">${snap.screen === 'victory' ? 'Boutique Grand Success!' : 'Register Out of Balance'}</h2>
              <p class="card-subtitle">
                ${
                  snap.screen === 'victory'
                    ? 'You mastered markups, stacked clearance discounts, sales tax, and tips with exact multiplicative factors!'
                    : snap.fundsCents <= 0
                      ? 'Store funds dropped to $0.00 during the pricing rush. Review the multiplier rules and reopen!'
                      : 'Shop reputation reached zero after too many miscalculated tags. Reopen and ace every checkout!'
                }
              </p>
              <div class="summary-stats">
                <div class="stat-box"><div class="s-lbl">Final Score</div><div class="s-val">${snap.score}</div></div>
                <div class="stat-box"><div class="s-lbl">High Score</div><div class="s-val">${snap.highScore}</div></div>
                <div class="stat-box"><div class="s-lbl">Exact Orders</div><div class="s-val">${snap.correctCount}/${snap.totalAttempted}</div></div>
                <div class="stat-box"><div class="s-lbl">Store Funds</div><div class="s-val">${formatCents(snap.fundsCents)}</div></div>
              </div>
              <button class="btn-primary interactive" data-action="restart">Play Again</button>
            </div>
          </div>
        `
        : '';

    this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-group">
          <div class="hud-pill day-pill">
            <span class="day-name">Day ${snap.day}/${snap.totalDays} · ${snap.dayTitle}</span>
          </div>
          <div class="hud-pill">
            <span class="label">Order</span>
            <span class="val">${snap.orderIndex + 1}/${snap.ordersInDay}</span>
          </div>
        </div>
        <div class="hud-group">
          <div class="hud-pill ${snap.fundsCents <= 6500 ? 'danger-pulse' : ''}">
            <span class="label">Funds</span>
            <span class="val">${formatCents(snap.fundsCents)}</span>
          </div>
          <div class="hud-pill">
            <span class="label">Rep</span>
            <span class="stars-wrap">${starsHtml}</span>
          </div>
          <div class="hud-pill">
            <span class="label">Score</span>
            <span class="val">${snap.score}</span>
          </div>
          ${snap.streak >= 2 ? `<div class="hud-pill"><span class="label">Streak</span><span class="val">${snap.streak}×</span></div>` : ''}
          <button class="icon-btn interactive" data-action="mute" aria-label="Toggle Sound">${muted ? 'MUTED' : 'SFX'}</button>
        </div>
      </div>

      <div class="stage-band">
        <div class="order-ticket interactive">
          ${clearanceHtml}
          <div class="ticket-header">
            <div>
              <div class="ticket-item-name">${order.itemName}</div>
              <div class="ticket-customer">Customer: ${order.customerName}</div>
            </div>
            <div class="ticket-prices">
              <div class="ticket-base">${formatCents(order.baseCents)}</div>
              <div class="ticket-cost">Cost ${formatCents(order.wholesaleCents)}</div>
            </div>
          </div>
          <div class="rule-list">${rulesHtml}</div>
          ${gameStore.nudgeMessage ? `<div style="margin-top:6px;font-size:12px;color:#b82929;font-weight:700;">${gameStore.nudgeMessage}</div>` : ''}
        </div>
        <div>${warningHtml}</div>
      </div>

      <div class="counter-dock interactive">
        <div class="dock-panel">
          <div class="panel-title">
            <span>1. Price-Tag Multiplier Chain</span>
            <button class="mini-link-btn interactive" data-action="clear-chain">Clear</button>
          </div>
          <div class="chain-row">
            <span class="base-chip">${formatCents(order.baseCents)}</span>
            ${chainSlotsHtml}
          </div>
          <div class="cards-grid">${cardsHtml}</div>
        </div>

        <div class="dock-panel">
          <div class="panel-title">
            <span>2. Clean Receipt Tape</span>
            <span style="font-family:SpaceMono,monospace;font-size:11px;">Live Math</span>
          </div>
          <div class="receipt-tape">
            <div class="receipt-lines">
              ${tapeHtml}
              ${
                gameStore.selectedCardIds.length < order.steps.length
                  ? `<div class="receipt-line muted"><span>Select ${order.steps.length - gameStore.selectedCardIds.length} more card${order.steps.length - gameStore.selectedCardIds.length > 1 ? 's' : ''}...</span><span></span></div>`
                  : ''
              }
            </div>
            <div>
              <div class="receipt-divider"></div>
              <div class="receipt-total">
                <span>TAPE TOTAL</span>
                <span>${formatCents(tapeCents)}</span>
              </div>
              <div class="receipt-margin ${estProfit >= 0 ? 'good' : 'bad'}">
                <span>Est. Margin</span>
                <span>${estProfit >= 0 ? '+' : ''}${formatCents(estProfit)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="dock-panel">
          <div class="panel-title">
            <span>3. Brass Price-Tag Flippers</span>
            <span style="font-family:SpaceMono,monospace;font-size:11px;">${formatCents(snap.flipperCents)}</span>
          </div>
          <div class="flipper-box">
            <span class="flipper-dollar">$</span>
            ${flippersHtml}
          </div>
          <div class="register-actions">
            <button class="btn-sync interactive" data-action="sync-tape">Match Tape</button>
            <button class="btn-ringup interactive" data-action="ring-up">Ring Up!</button>
          </div>
        </div>
      </div>

      ${feedbackModalHtml}
      ${summaryModalHtml}
      ${endModalHtml}
    `;

    this.bindEvents();
  }

  private bindEvents(): void {
    const startBtn = this.root.querySelector('[data-action="start"]');
    if (startBtn) {
      startBtn.addEventListener('click', () => gameStore.startNewGame());
    }

    const restartBtn = this.root.querySelector('[data-action="restart"]');
    if (restartBtn) {
      restartBtn.addEventListener('click', () => gameStore.startNewGame());
    }

    const nextDayBtn = this.root.querySelector('[data-action="next-day"]');
    if (nextDayBtn) {
      nextDayBtn.addEventListener('click', () => gameStore.startNextDay());
    }

    const nextCustomerBtn = this.root.querySelector('[data-action="next-customer"]');
    if (nextCustomerBtn) {
      nextCustomerBtn.addEventListener('click', () => gameStore.advanceAfterFeedback());
    }

    const muteBtn = this.root.querySelector('[data-action="mute"]');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        void boutiqueAudio.initOnGesture();
        boutiqueAudio.toggleMute();
        this.render();
      });
    }

    const clearBtn = this.root.querySelector('[data-action="clear-chain"]');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => gameStore.clearChain());
    }

    const syncBtn = this.root.querySelector('[data-action="sync-tape"]');
    if (syncBtn) {
      syncBtn.addEventListener('click', () => gameStore.syncFlipperToTape());
    }

    const ringBtn = this.root.querySelector('[data-action="ring-up"]');
    if (ringBtn) {
      ringBtn.addEventListener('click', () => gameStore.ringUp());
    }

    this.root.querySelectorAll<HTMLButtonElement>('[data-action="pick-card"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.cardId;
        if (id) gameStore.selectCardById(id);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-action="remove-slot"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slot = Number(btn.dataset.slot);
        if (Number.isFinite(slot)) gameStore.removeSlot(slot);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-action="flip"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const place = Number(btn.dataset.place);
        const delta = Number(btn.dataset.delta);
        if (Number.isFinite(place) && Number.isFinite(delta)) {
          gameStore.adjustFlipperDigit(place, delta);
        }
      });
    });
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
  }
}
