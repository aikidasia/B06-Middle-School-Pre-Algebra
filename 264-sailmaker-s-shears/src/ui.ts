import { SAIL_ORDERS } from './orders';
import { OrderPhase, SailOrder, SaveData } from './types';

export interface UIActions {
  onStartGame: () => void;
  onSelectOrder: (orderId: number) => void;
  onResetOrder: () => void;
  onContextAction: () => void;
  onNextOrder: () => void;
  onReplayOrder: () => void;
  onToggleMute: () => boolean;
}

export class LoftUI {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private titleModal = document.getElementById('title-modal')!;
  private completeModal = document.getElementById('complete-modal')!;
  private ordersModal = document.getElementById('orders-modal')!;
  private toastEl = document.getElementById('toast-banner')!;

  private orderNumEl = document.getElementById('hud-order-num')!;
  private orderNameEl = document.getElementById('hud-order-name')!;
  private orderDimsEl = document.getElementById('hud-order-dims')!;
  private boltEl = document.getElementById('hud-bolt')!;
  private wasteEl = document.getElementById('hud-waste')!;
  private profitEl = document.getElementById('hud-profit')!;

  private chalkAngleEl = document.getElementById('chalk-angle')!;
  private chalkBarFill = document.getElementById('chalk-bar-fill')!;
  private chalkStatusEl = document.getElementById('chalk-status')!;
  private promptEl = document.getElementById('hud-prompt')!;
  private btnContext = document.getElementById('btn-context') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private completeKickerEl = document.getElementById('complete-kicker')!;
  private completeTitleEl = document.getElementById('complete-title')!;
  private completeFormulaEl = document.getElementById('complete-formula')!;
  private sumAccuracyEl = document.getElementById('sum-accuracy')!;
  private sumWasteEl = document.getElementById('sum-waste')!;
  private sumProfitEl = document.getElementById('sum-profit')!;
  private completeNoteEl = document.getElementById('complete-note')!;
  private btnNextOrder = document.getElementById('btn-next-order') as HTMLButtonElement;

  private ordersGridEl = document.getElementById('orders-grid')!;
  private toastTimer: number | null = null;
  private actions: UIActions;
  private isTouch = window.matchMedia('(pointer: coarse)').matches;

  constructor(actions: UIActions) {
    this.actions = actions;

    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.actions.onStartGame();
    });
    document.getElementById('btn-title-orders')?.addEventListener('click', () => {
      this.openOrdersModal();
    });
    document.getElementById('btn-orders')?.addEventListener('click', () => {
      this.openOrdersModal();
    });
    document.getElementById('btn-close-orders')?.addEventListener('click', () => {
      this.ordersModal.classList.add('hidden');
    });
    document.getElementById('btn-reset')?.addEventListener('click', () => {
      this.actions.onResetOrder();
    });
    this.btnContext.addEventListener('click', () => {
      this.actions.onContextAction();
    });
    this.btnNextOrder.addEventListener('click', () => {
      this.completeModal.classList.add('hidden');
      this.actions.onNextOrder();
    });
    document.getElementById('btn-replay-order')?.addEventListener('click', () => {
      this.completeModal.classList.add('hidden');
      this.actions.onReplayOrder();
    });
    this.btnMute.addEventListener('click', () => {
      const muted = this.actions.onToggleMute();
      this.setMutedLabel(muted);
    });
  }

  setMutedLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'Sound';
  }

  showTitle(): void {
    this.titleModal.classList.remove('hidden');
    this.completeModal.classList.add('hidden');
    this.ordersModal.classList.add('hidden');
    this.hudTop.classList.add('hidden');
    this.hudBottom.classList.add('hidden');
  }

  showGameplay(): void {
    this.titleModal.classList.add('hidden');
    this.completeModal.classList.add('hidden');
    this.ordersModal.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');
  }

  updateOrderHeader(order: SailOrder): void {
    this.orderNumEl.textContent = `Order ${order.id} of ${SAIL_ORDERS.length} · ${order.subtitle}`;
    this.orderNameEl.textContent = order.name;
    if (order.kind === 'trapezoid') {
      this.orderDimsEl.textContent = `Bases ${order.base} ft & ${order.topBase} ft · Height ${order.height} ft · Target ${order.targetArea} sq ft`;
    } else if (order.kind === 'multipanel') {
      this.orderDimsEl.textContent = `Bolt ${order.boltWidth}×${order.height} ft · 1 Trapezoid + 2 Triangles · ${order.targetArea} sq ft`;
    } else {
      this.orderDimsEl.textContent = `Base ${order.base} ft · True Height ${order.height} ft · Target ${order.targetArea} sq ft`;
    }
  }

  updateStats(boltRemaining: number, fabricWaste: number, profit: number): void {
    this.boltEl.textContent = `${boltRemaining} sq ft`;
    this.boltEl.className = `stat-val ${boltRemaining < 60 ? 'waste-warn' : 'bolt-ok'}`;
    this.wasteEl.textContent = `${fabricWaste} sq ft`;
    this.wasteEl.className = `stat-val ${fabricWaste > 0 ? 'waste-warn' : ''}`;
    this.profitEl.textContent = `${profit} sh`;
  }

  updateChalkMeter(angleDeg: number | null, accuracyPct: number, isBad: boolean, statusText: string): void {
    if (angleDeg === null) {
      this.chalkAngleEl.textContent = '90.0°';
      this.chalkBarFill.style.width = `${Math.max(0, Math.min(100, accuracyPct))}%`;
      this.chalkBarFill.classList.toggle('bad', false);
      this.chalkStatusEl.textContent = statusText;
      return;
    }
    this.chalkAngleEl.textContent = `${angleDeg.toFixed(1)}°`;
    this.chalkBarFill.style.width = `${Math.max(5, Math.min(100, accuracyPct))}%`;
    this.chalkBarFill.classList.toggle('bad', isBad);
    this.chalkStatusEl.textContent = statusText;
  }

  updatePhaseUI(order: SailOrder, phase: OrderPhase, slicesRemaining = 1): void {
    const dragWord = this.isTouch ? 'Swipe' : 'Drag';
    this.btnContext.classList.add('hidden');
    this.btnContext.classList.remove('pulse');

    if (phase === 'trim_bolt') {
      this.promptEl.innerHTML =
        '<strong>Step 1:</strong> Trim the two 3×4 corner triangles off the narrow bolt to free the massive trapezoid.';
      this.btnContext.textContent = 'Trim Corner Triangles';
      this.btnContext.classList.remove('hidden');
      this.btnContext.classList.add('pulse');
    } else if (phase === 'duplicate') {
      this.promptEl.innerHTML =
        '<strong>Step 1:</strong> Duplicate &amp; flip this triangle to pair it into a parallelogram!';
      this.btnContext.textContent = 'Duplicate & Pair';
      this.btnContext.classList.remove('hidden');
      this.btnContext.classList.add('pulse');
    } else if (phase === 'slice') {
      if (order.kind === 'trapezoid' || order.kind === 'multipanel') {
        const label =
          slicesRemaining === 2
            ? '<strong>Slice Both Altitudes:</strong> '
            : '<strong>One Altitude Left:</strong> ';
        this.promptEl.innerHTML = `${label}${dragWord} the brass shears straight down at <strong>90°</strong> from the top corners (never the slant sides!).`;
      } else {
        this.promptEl.innerHTML = `${dragWord} the brass shears straight down along the <strong>90° perpendicular altitude</strong> (never the slant side!).`;
      }
    } else if (phase === 'snap') {
      if (order.kind === 'trapezoid' || order.kind === 'multipanel') {
        this.promptEl.innerHTML =
          '<strong>Snap Overhangs:</strong> Drag or tap the wing triangles into the blue chalk rectangle guide!';
        this.btnContext.textContent = 'Snap Wings';
        this.btnContext.classList.remove('hidden');
      } else {
        this.promptEl.innerHTML =
          '<strong>Snap Overhang:</strong> Drag or tap the sliced triangle onto the opposite side to form a clean rectangle!';
        this.btnContext.textContent = 'Snap to Rectangle';
        this.btnContext.classList.remove('hidden');
      }
    } else if (phase === 'halve') {
      const rectArea = order.base * order.height;
      this.promptEl.innerHTML = `<strong>Final Step:</strong> Rectangle is <strong>${rectArea} sq ft</strong> (2 triangles). Halve it to get one sail!`;
      this.btnContext.textContent = 'Halve Sail (÷ 2)';
      this.btnContext.classList.remove('hidden');
      this.btnContext.classList.add('pulse');
    } else if (phase === 'complete') {
      this.promptEl.innerHTML = `<strong>Order Stamped!</strong> ${order.formulaText}`;
    }
  }

  showToast(message: string, kind: 'error' | 'success' | 'info' = 'info', durationMs = 2600): void {
    this.toastEl.textContent = message;
    this.toastEl.className = `visible ${kind}`;
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  clearToast(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl.classList.remove('visible');
  }

  showOrderComplete(
    order: SailOrder,
    accuracyPct: number,
    orderWaste: number,
    profitEarned: number,
    isLastOrder: boolean
  ): void {
    this.completeKickerEl.textContent = isLastOrder ? 'Master Sailmaker Shift Complete' : `Order ${order.id} Approved`;
    this.completeTitleEl.textContent = `${order.name} Ready!`;
    this.completeFormulaEl.textContent = order.formulaText;
    this.sumAccuracyEl.textContent = `${accuracyPct}%`;
    this.sumWasteEl.textContent = `${orderWaste} sq ft`;
    this.sumProfitEl.textContent = `+${profitEarned} sh`;
    this.completeNoteEl.textContent = order.lessonNote;
    this.btnNextOrder.textContent = isLastOrder ? 'Replay From Order 1' : 'Next Sail Order';
    this.completeModal.classList.remove('hidden');
  }

  renderOrdersList(save: SaveData, currentOrderId: number): void {
    this.ordersGridEl.innerHTML = '';
    for (const order of SAIL_ORDERS) {
      const rec = save.records[order.id];
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `order-tile${order.id === currentOrderId ? ' active' : ''}`;
      const badge = rec?.completed ? `✓ ${rec.bestProfit} sh` : 'Open';
      tile.innerHTML = `
        <div class="order-tile-head">
          <span>Order ${order.id}</span>
          <span>${badge}</span>
        </div>
        <div class="order-tile-name">${order.name}</div>
        <div class="order-tile-meta">${order.subtitle} · ${order.targetArea} sq ft</div>
      `;
      tile.addEventListener('click', () => {
        this.ordersModal.classList.add('hidden');
        this.actions.onSelectOrder(order.id);
      });
      this.ordersGridEl.appendChild(tile);
    }
  }

  openOrdersModal(): void {
    this.ordersModal.classList.remove('hidden');
  }
}
