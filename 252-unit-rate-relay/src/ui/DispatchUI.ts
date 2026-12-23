import { formatMoney, formatOffer, formatRate, TOTAL_LEGS } from '../data/legs';
import { LegOutcome, OfferOption, RelayLeg, SavedStats } from '../types';

export interface UICallbacks {
  onStart: () => void;
  onDialChange: (side: 'A' | 'B', value: number) => void;
  onDispatch: (side: 'A' | 'B') => void;
  onNextLeg: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
}

const ARC_CIRCUMFERENCE = 2 * Math.PI * 24; // ~150.8

export class DispatchUI {
  private hudTop: HTMLElement;
  private hudLeg: HTMLElement;
  private hudRoute: HTMLElement;
  private hudBudget: HTMLElement;
  private hudBudgetBar: HTMLElement;
  private hudScore: HTMLElement;
  private btnMute: HTMLButtonElement;

  private promptBar: HTMLElement;
  private promptTag: HTMLElement;
  private promptText: HTMLElement;
  private boardsContainer: HTMLElement;
  private bonusStrip: HTMLElement;

  private overlayTitle: HTMLElement;
  private titleBest: HTMLElement;
  private btnStart: HTMLButtonElement;

  private overlayFeedback: HTMLElement;
  private feedbackCard: HTMLElement;
  private fbEyebrow: HTMLElement;
  private fbTitle: HTMLElement;
  private fbDesc: HTMLElement;
  private fbBoxA: HTMLElement;
  private fbBoxB: HTMLElement;
  private fbMathA: HTMLElement;
  private fbMathB: HTMLElement;
  private btnNextLeg: HTMLButtonElement;

  private overlaySummary: HTMLElement;
  private summaryCard: HTMLElement;
  private sumEyebrow: HTMLElement;
  private sumTitle: HTMLElement;
  private sumDesc: HTMLElement;
  private sumBudget: HTMLElement;
  private sumAccuracy: HTMLElement;
  private sumScore: HTMLElement;
  private sumBonuses: HTMLElement;
  private btnRestart: HTMLButtonElement;

  private boards: Record<
    'A' | 'B',
    {
      el: HTMLElement;
      icon: HTMLImageElement;
      name: HTMLElement;
      lock: HTMLElement;
      offer: HTMLElement;
      arc: SVGCircleElement;
      arcTxt: SVGTextElement;
      rateLbl: HTMLElement;
      rateVal: HTMLElement;
      formula: HTMLElement;
      slider: HTMLInputElement;
      minus: HTMLButtonElement;
      plus: HTMLButtonElement;
      tickMin: HTMLElement;
      tickMax: HTMLElement;
      dispatchBtn: HTMLButtonElement;
    }
  >;

  constructor(private callbacks: UICallbacks) {
    this.hudTop = this.mustGet('hud-top');
    this.hudLeg = this.mustGet('hud-leg');
    this.hudRoute = this.mustGet('hud-route');
    this.hudBudget = this.mustGet('hud-budget');
    this.hudBudgetBar = this.mustGet('hud-budget-bar');
    this.hudScore = this.mustGet('hud-score');
    this.btnMute = this.mustGet('btn-mute') as HTMLButtonElement;

    this.promptBar = this.mustGet('prompt-bar');
    this.promptTag = this.mustGet('prompt-tag');
    this.promptText = this.mustGet('prompt-text');
    this.boardsContainer = this.mustGet('boards-container');
    this.bonusStrip = this.mustGet('bonus-strip');

    this.overlayTitle = this.mustGet('overlay-title');
    this.titleBest = this.mustGet('title-best');
    this.btnStart = this.mustGet('btn-start') as HTMLButtonElement;

    this.overlayFeedback = this.mustGet('overlay-feedback');
    this.feedbackCard = this.mustGet('feedback-card');
    this.fbEyebrow = this.mustGet('fb-eyebrow');
    this.fbTitle = this.mustGet('fb-title');
    this.fbDesc = this.mustGet('fb-desc');
    this.fbBoxA = this.mustGet('fb-box-a');
    this.fbBoxB = this.mustGet('fb-box-b');
    this.fbMathA = this.mustGet('fb-math-a');
    this.fbMathB = this.mustGet('fb-math-b');
    this.btnNextLeg = this.mustGet('btn-next-leg') as HTMLButtonElement;

    this.overlaySummary = this.mustGet('overlay-summary');
    this.summaryCard = this.mustGet('summary-card');
    this.sumEyebrow = this.mustGet('sum-eyebrow');
    this.sumTitle = this.mustGet('sum-title');
    this.sumDesc = this.mustGet('sum-desc');
    this.sumBudget = this.mustGet('sum-budget');
    this.sumAccuracy = this.mustGet('sum-accuracy');
    this.sumScore = this.mustGet('sum-score');
    this.sumBonuses = this.mustGet('sum-bonuses');
    this.btnRestart = this.mustGet('btn-restart') as HTMLButtonElement;

    this.boards = {
      A: this.bindBoard('a', 'A'),
      B: this.bindBoard('b', 'B'),
    };

    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnNextLeg.addEventListener('click', () => this.callbacks.onNextLeg());
    this.btnRestart.addEventListener('click', () => this.callbacks.onRestart());
    this.btnMute.addEventListener('click', () => this.callbacks.onToggleMute());

    // Preload all 4 board sprite icons so leg transitions swap instantaneously
    for (const src of [
      'assets/sprites/cargo_pack.png',
      'assets/sprites/cargo_pack_b.png',
      'assets/sprites/delivery_drone.png',
      'assets/sprites/delivery_drone_b.png',
    ]) {
      const img = new Image();
      img.src = src;
    }
  }

  private mustGet(id: string): HTMLElement {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required UI element #${id}`);
    return el;
  }

  private bindBoard(suffix: 'a' | 'b', side: 'A' | 'B') {
    const el = this.mustGet(`board-${suffix}`);
    const icon = this.mustGet(`icon-${suffix}`) as HTMLImageElement;
    const name = this.mustGet(`name-${suffix}`);
    const lock = this.mustGet(`lock-${suffix}`);
    const offer = this.mustGet(`offer-${suffix}`);
    const arc = document.getElementById(`arc-${suffix}`) as unknown as SVGCircleElement;
    const arcTxt = document.getElementById(`arc-txt-${suffix}`) as unknown as SVGTextElement;
    const rateLbl = this.mustGet(`rate-lbl-${suffix}`);
    const rateVal = this.mustGet(`rate-val-${suffix}`);
    const formula = this.mustGet(`formula-${suffix}`);
    const slider = this.mustGet(`slider-${suffix}`) as HTMLInputElement;
    const minus = this.mustGet(`minus-${suffix}`) as HTMLButtonElement;
    const plus = this.mustGet(`plus-${suffix}`) as HTMLButtonElement;
    const tickMin = this.mustGet(`tick-min-${suffix}`);
    const tickMax = this.mustGet(`tick-max-${suffix}`);
    const dispatchBtn = this.mustGet(`dispatch-${suffix}`) as HTMLButtonElement;

    slider.addEventListener('input', () => {
      this.callbacks.onDialChange(side, Number(slider.value));
    });
    minus.addEventListener('click', () => {
      const next = Math.max(1, Number(slider.value) - 1);
      this.callbacks.onDialChange(side, next);
    });
    plus.addEventListener('click', () => {
      const max = Number(slider.max);
      const next = Math.min(max, Number(slider.value) + 1);
      this.callbacks.onDialChange(side, next);
    });
    dispatchBtn.addEventListener('click', () => {
      this.callbacks.onDispatch(side);
    });

    return {
      el,
      icon,
      name,
      lock,
      offer,
      arc,
      arcTxt,
      rateLbl,
      rateVal,
      formula,
      slider,
      minus,
      plus,
      tickMin,
      tickMax,
      dispatchBtn,
    };
  }

  setMutedIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  showTitle(stats: SavedStats): void {
    this.overlayTitle.classList.remove('hidden');
    this.overlayFeedback.classList.add('hidden');
    this.overlaySummary.classList.add('hidden');
    this.hudTop.classList.add('hidden');
    this.promptBar.classList.add('hidden');
    this.boardsContainer.classList.add('hidden');
    this.bonusStrip.classList.add('hidden');

    if (stats.bestScore > 0) {
      this.titleBest.textContent = `BEST SCORE: ${stats.bestScore}  •  BEST BUDGET: $${stats.bestBudget}  •  RELAYS: ${stats.relaysCompleted}`;
      this.titleBest.classList.remove('hidden');
    } else {
      this.titleBest.classList.add('hidden');
    }
  }

  showPlaying(): void {
    this.overlayTitle.classList.add('hidden');
    this.overlayFeedback.classList.add('hidden');
    this.overlaySummary.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.promptBar.classList.remove('hidden');
    this.boardsContainer.classList.remove('hidden');
    this.bonusStrip.classList.remove('hidden');
  }

  updateHud(legIndex: number, leg: RelayLeg, budget: number, maxBudget: number, score: number): void {
    this.hudLeg.textContent = `${Math.min(legIndex + 1, TOTAL_LEGS)} / ${TOTAL_LEGS}`;
    this.hudRoute.textContent = `${leg.fromCity.split(' ')[0]} → ${leg.toCity.split(' ')[0]}`;
    this.hudBudget.textContent = `$${budget}`;
    this.hudScore.textContent = `${score}`;

    const pct = Math.max(0, Math.min(100, (budget / maxBudget) * 100));
    this.hudBudgetBar.style.width = `${pct}%`;
    this.hudBudgetBar.classList.remove('warn', 'danger');
    this.hudBudget.classList.remove('teal', 'amber', 'coral');

    if (budget <= 30) {
      this.hudBudgetBar.classList.add('danger');
      this.hudBudget.classList.add('coral');
    } else if (budget <= 60) {
      this.hudBudgetBar.classList.add('warn');
      this.hudBudget.classList.add('amber');
    } else {
      this.hudBudget.classList.add('teal');
    }
  }

  renderLeg(leg: RelayLeg, dialA: number, dialB: number): void {
    const isPrice = leg.type === 'price';
    this.promptTag.textContent = isPrice ? 'SUPPLY PACKS' : 'DELIVERY DRONES';
    this.promptTag.classList.toggle('speed', !isPrice);
    this.promptText.textContent = isPrice
      ? 'PICK THE BETTER BUY — Lowest Cost per Kilogram ($/kg)'
      : 'PICK THE FASTEST DRONE — Highest Speed per Hour (km/hr)';

    this.setupBoard('A', leg, leg.optionA, dialA);
    this.setupBoard('B', leg, leg.optionB, dialB);
    this.updateBonusHint(dialA === 1 && dialB === 1);
  }

  private setupBoard(side: 'A' | 'B', leg: RelayLeg, opt: OfferOption, dialVal: number): void {
    const b = this.boards[side];
    const isPrice = leg.type === 'price';
    const unit = isPrice ? 'kg' : 'hr';

    b.el.classList.remove('winner-flash', 'wrong-flash');
    b.icon.src = isPrice
      ? side === 'A'
        ? 'assets/sprites/cargo_pack.png'
        : 'assets/sprites/cargo_pack_b.png'
      : side === 'A'
        ? 'assets/sprites/delivery_drone.png'
        : 'assets/sprites/delivery_drone_b.png';
    b.name.textContent = opt.name;
    b.offer.textContent = formatOffer(leg.type, opt.totalValue, opt.quantity);

    b.slider.min = '1';
    b.slider.max = String(opt.quantity);
    b.slider.value = String(dialVal);
    b.tickMin.textContent = `1 ${unit} (UNIT)`;
    b.tickMax.textContent = `${opt.quantity} ${unit}`;
    b.dispatchBtn.textContent = `DISPATCH ${side}`;
    b.dispatchBtn.disabled = false;

    this.updateDialVisual(side, leg, opt, dialVal);
  }

  updateDialVisual(side: 'A' | 'B', leg: RelayLeg, opt: OfferOption, dialVal: number): void {
    const b = this.boards[side];
    const isPrice = leg.type === 'price';
    const unit = isPrice ? 'kg' : 'hr';
    const isNormalized = dialVal === 1;

    b.slider.value = String(dialVal);
    b.minus.disabled = dialVal <= 1;
    b.plus.disabled = dialVal >= opt.quantity;

    // Arc progress: full circle at bundle size, tight unit indicator at 1
    const ratio = dialVal / opt.quantity;
    const offset = ARC_CIRCUMFERENCE * (1 - ratio);
    b.arc.style.strokeDashoffset = `${offset.toFixed(1)}`;
    b.arc.style.stroke = isNormalized ? '#ffb838' : side === 'A' ? '#22e3d0' : '#62d4ff';
    b.arcTxt.textContent = `${dialVal}`;

    const scaledVal = Math.round(opt.unitRate * dialVal * 100) / 100;

    if (isNormalized) {
      b.el.classList.add('normalized');
      b.lock.classList.add('locked');
      b.lock.textContent = 'PER-1 LOCKED ✓';
      b.rateLbl.textContent = isPrice ? 'UNIT PRICE (PER 1 KG)' : 'UNIT SPEED (PER 1 HR)';
      b.rateVal.textContent = formatRate(leg.type, opt.unitRate);
      b.formula.textContent = isPrice
        ? `${formatMoney(opt.totalValue)} ÷ ${opt.quantity} = ${formatRate(leg.type, opt.unitRate)}`
        : `${opt.totalValue} ÷ ${opt.quantity} = ${formatRate(leg.type, opt.unitRate)}`;
    } else {
      b.el.classList.remove('normalized');
      b.lock.classList.remove('locked');
      b.lock.textContent = `DIAL TO 1 ${unit.toUpperCase()}`;
      b.rateLbl.textContent = `SCALED FOR ${dialVal} ${unit.toUpperCase()}`;
      b.rateVal.textContent = isPrice
        ? formatMoney(scaledVal)
        : `${Number.isInteger(scaledVal) ? scaledVal : scaledVal.toFixed(1)} km`;
      b.formula.textContent = `Slide to 1 ${unit} to normalize`;
    }
  }

  updateBonusHint(bothNormalized: boolean): void {
    this.bonusStrip.classList.toggle('ready', bothNormalized);
    this.bonusStrip.textContent = bothNormalized
      ? '★ PERFECT RATE READY — Both boards normalized! Pick the winner for +$10 Budget Bonus!'
      : 'Dial both boards to 1 for a +$10 Perfect Rate Bonus — or dispatch directly!';
  }

  showFeedback(outcome: LegOutcome, isLastOrFailed: boolean): void {
    const { leg, picked, correct, perfectRateBonus, budgetDelta } = outcome;
    this.boards.A.dispatchBtn.disabled = true;
    this.boards.B.dispatchBtn.disabled = true;

    this.boards[picked].el.classList.add(correct ? 'winner-flash' : 'wrong-flash');

    this.feedbackCard.classList.remove('alert', 'gold');
    if (correct) {
      this.feedbackCard.classList.toggle('gold', perfectRateBonus);
      this.fbEyebrow.textContent = perfectRateBonus ? 'PERFECT UNIT RATE' : 'DISPATCH CONFIRMED';
      this.fbTitle.textContent = perfectRateBonus
        ? `PERFECT RATE! +$${budgetDelta} BONUS`
        : 'FAST DISPATCH!';
      this.fbDesc.textContent =
        leg.type === 'price'
          ? `Option ${leg.winner} has the lower cost per kilogram.`
          : `Option ${leg.winner} has the higher speed per hour.`;
    } else {
      this.feedbackCard.classList.add('alert');
      this.fbEyebrow.textContent = 'INEFFICIENT DISPATCH';
      this.fbTitle.textContent = `BUDGET DRAIN ${budgetDelta < 0 ? `-$${Math.abs(budgetDelta)}` : '$0'}`;
      this.fbDesc.textContent =
        leg.type === 'price'
          ? `Option ${leg.winner} was the better buy (lower $/kg). Compare both per-1 unit rates below:`
          : `Option ${leg.winner} was faster (higher km/hr). Compare both per-1 unit rates below:`;
    }

    const optA = leg.optionA;
    const optB = leg.optionB;
    const unit = leg.type === 'price' ? 'kg' : 'hr';

    this.fbMathA.textContent =
      leg.type === 'price'
        ? `${formatMoney(optA.totalValue)} ÷ ${optA.quantity} ${unit} = ${formatRate(leg.type, optA.unitRate)}`
        : `${optA.totalValue} km ÷ ${optA.quantity} ${unit} = ${formatRate(leg.type, optA.unitRate)}`;
    this.fbMathB.textContent =
      leg.type === 'price'
        ? `${formatMoney(optB.totalValue)} ÷ ${optB.quantity} ${unit} = ${formatRate(leg.type, optB.unitRate)}`
        : `${optB.totalValue} km ÷ ${optB.quantity} ${unit} = ${formatRate(leg.type, optB.unitRate)}`;

    this.fbBoxA.classList.remove('win', 'lose');
    this.fbBoxB.classList.remove('win', 'lose');
    this.fbBoxA.classList.add(leg.winner === 'A' ? 'win' : 'lose');
    this.fbBoxB.classList.add(leg.winner === 'B' ? 'win' : 'lose');

    this.btnNextLeg.textContent = isLastOrFailed ? 'VIEW REPORT →' : 'NEXT LEG →';
    this.overlayFeedback.classList.remove('hidden');
  }

  showSummary(
    victory: boolean,
    budget: number,
    correctCount: number,
    totalAttempted: number,
    perfectBonuses: number,
    score: number,
    stats: SavedStats
  ): void {
    this.overlayFeedback.classList.add('hidden');
    this.overlayTitle.classList.add('hidden');
    this.summaryCard.classList.remove('alert', 'gold');

    if (victory) {
      this.summaryCard.classList.add('gold');
      this.sumEyebrow.textContent = 'CROSS-COUNTRY RELAY COMPLETE';
      this.sumTitle.textContent = 'MISSION COMPLETE';
      this.sumDesc.textContent =
        'All 8 courier sectors cleared! Your unit-rate precision kept the relay on budget and on schedule.';
      this.btnRestart.textContent = 'PLAY AGAIN';
    } else {
      this.summaryCard.classList.add('alert');
      this.sumEyebrow.textContent = 'DISPATCH BUDGET DEPLETED';
      this.sumTitle.textContent = 'OUT OF BUDGET';
      this.sumDesc.textContent =
        'Your courier funds ran out before reaching the Coastal Terminal. Dial both offers to 1 to compare unit rates!';
      this.btnRestart.textContent = 'RETRY RELAY';
    }

    this.sumBudget.textContent = `$${budget}`;
    this.sumAccuracy.textContent = `${correctCount} / ${Math.max(1, totalAttempted)}`;
    this.sumScore.textContent = `${score}`;
    this.sumBonuses.textContent = `Perfect Rate Bonuses: ${perfectBonuses}  •  Best Score: ${stats.bestScore}`;

    this.overlaySummary.classList.remove('hidden');
  }
}
