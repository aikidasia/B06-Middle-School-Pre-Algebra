import EventEmitter from 'eventemitter3';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  DAYS,
  buildMultiplierDeck,
  computeExpectedCents,
  formatCents,
  formatMultiplier,
} from '../data/orders';
import {
  CheckoutFeedback,
  DayConfig,
  GameScreen,
  GameStateSnapshot,
  MultiplierCard,
  OrderSpec,
  PersistedRecords,
  TapeLine,
} from '../types';
import { boutiqueAudio } from '../audio';

const STARTING_FUNDS_CENTS = 12000; // $120.00
const WARNING_FUNDS_CENTS = 6500; // $65.00 triggers brass register warning notice
const MAX_LIVES = 3;

const DEFAULT_RECORDS: PersistedRecords = {
  highScore: 0,
  bestStreak: 0,
  daysCleared: 0,
};

export interface StoreEvents {
  change: () => void;
  orderChanged: (order: OrderSpec) => void;
  checkoutResult: (feedback: CheckoutFeedback) => void;
  warningChanged: (active: boolean) => void;
  screenChanged: (screen: GameScreen) => void;
}

export class GameStore extends EventEmitter<StoreEvents> {
  screen: GameScreen = 'title';
  dayIndex = 0; // 0..DAYS.length-1
  orderIndex = 0;
  fundsCents = STARTING_FUNDS_CENTS;
  lives = MAX_LIVES;
  score = 0;
  streak = 0;
  bestStreak = 0;
  correctCount = 0;
  totalAttempted = 0;
  dayCorrect = 0;
  dayProfitCents = 0;

  records: PersistedRecords = { ...DEFAULT_RECORDS };
  deck: MultiplierCard[] = [];
  selectedCardIds: string[] = [];
  flipperCents = 0;
  feedback: CheckoutFeedback | null = null;
  nudgeMessage: string | null = null;

  private prevWarning = false;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    super();
    this.loadOrder(0, 0);
  }

  async hydrateRecords(): Promise<void> {
    try {
      const saved = await loadState<Partial<PersistedRecords>>('mdb_records', DEFAULT_RECORDS);
      this.records = {
        highScore: Number.isFinite(saved?.highScore) ? Number(saved.highScore) : 0,
        bestStreak: Number.isFinite(saved?.bestStreak) ? Number(saved.bestStreak) : 0,
        daysCleared: Number.isFinite(saved?.daysCleared) ? Number(saved.daysCleared) : 0,
      };
      this.emit('change');
    } catch {
      // Safe fallback
    }

    if (!this.unsubscribeAutoSave) {
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({ mdb_records: this.records }),
        { intervalMs: 15000 }
      );
    }
  }

  private persistRecords(): void {
    this.records = {
      highScore: Math.max(this.records.highScore, this.score),
      bestStreak: Math.max(this.records.bestStreak, this.bestStreak),
      daysCleared: Math.max(this.records.daysCleared, this.dayIndex),
    };
    void saveState('mdb_records', this.records).catch(() => {});
  }

  get currentDay(): DayConfig {
    return DAYS[Math.min(this.dayIndex, DAYS.length - 1)];
  }

  get currentOrder(): OrderSpec {
    const orders = this.currentDay.orders;
    return orders[Math.min(this.orderIndex, orders.length - 1)];
  }

  get selectedCards(): MultiplierCard[] {
    return this.selectedCardIds
      .map((id) => this.deck.find((c) => c.id === id))
      .filter((c): c is MultiplierCard => Boolean(c));
  }

  get expectedCents(): number {
    return computeExpectedCents(this.currentOrder);
  }

  get warningActive(): boolean {
    const order = this.currentOrder;
    const lowFunds = this.fundsCents <= WARNING_FUNDS_CENTS;
    const tapeMarginLow =
      this.selectedCards.length === order.steps.length &&
      this.computeTapeCents() < order.wholesaleCents;
    return this.screen === 'playing' && (lowFunds || tapeMarginLow);
  }

  computeTapeLines(): TapeLine[] {
    const order = this.currentOrder;
    const lines: TapeLine[] = [{ label: 'BASE PRICE', cents: order.baseCents }];
    let running = order.baseCents;
    for (const card of this.selectedCards) {
      running = running * card.multiplier;
      lines.push({
        label: `CHAIN ${formatMultiplier(card.multiplier)}`,
        multiplierLabel: card.label,
        cents: Math.round(running),
      });
    }
    return lines;
  }

  computeTapeCents(): number {
    const lines = this.computeTapeLines();
    return lines[lines.length - 1].cents;
  }

  private checkWarningTransition(): void {
    const now = this.warningActive;
    if (now && !this.prevWarning) {
      boutiqueAudio.playSfx('warning_bell', { volume: 0.7 });
    }
    if (now !== this.prevWarning) {
      this.prevWarning = now;
      this.emit('warningChanged', now);
    }
  }

  startNewGame(): void {
    void boutiqueAudio.initOnGesture();
    this.dayIndex = 0;
    this.orderIndex = 0;
    this.fundsCents = STARTING_FUNDS_CENTS;
    this.lives = MAX_LIVES;
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.correctCount = 0;
    this.totalAttempted = 0;
    this.dayCorrect = 0;
    this.dayProfitCents = 0;
    this.feedback = null;
    this.nudgeMessage = null;
    this.prevWarning = false;
    this.screen = 'playing';
    this.loadOrder(0, 0);
    boutiqueAudio.playSfx('register_kaching', { volume: 0.65 });
    this.emit('screenChanged', this.screen);
    this.emit('change');
  }

  private loadOrder(dayIdx: number, ordIdx: number): void {
    this.dayIndex = dayIdx;
    this.orderIndex = ordIdx;
    const order = this.currentOrder;
    this.deck = buildMultiplierDeck(order);
    this.selectedCardIds = [];
    this.flipperCents = order.baseCents;
    this.feedback = null;
    this.nudgeMessage = null;
    this.checkWarningTransition();
    this.emit('orderChanged', order);
    this.emit('change');
  }

  selectCardById(cardId: string): boolean {
    if (this.screen !== 'playing' || this.feedback) return false;
    const order = this.currentOrder;
    if (this.selectedCardIds.length >= order.steps.length) return false;
    const card = this.deck.find((c) => c.id === cardId && !c.used);
    if (!card) return false;

    card.used = true;
    this.selectedCardIds.push(card.id);
    this.nudgeMessage = null;
    boutiqueAudio.playSfx('card_snap');
    if (this.selectedCardIds.length === order.steps.length) {
      boutiqueAudio.playSfx('receipt_print', { volume: 0.55 });
    }
    this.checkWarningTransition();
    this.emit('change');
    return true;
  }

  selectCardByMultiplier(multiplier: number): boolean {
    const card = this.deck.find(
      (c) => !c.used && Math.abs(c.multiplier - multiplier) < 0.0005
    );
    if (!card) return false;
    return this.selectCardById(card.id);
  }

  removeSlot(slotIndex: number): void {
    if (this.screen !== 'playing' || this.feedback) return;
    if (slotIndex < 0 || slotIndex >= this.selectedCardIds.length) return;
    const [removedId] = this.selectedCardIds.splice(slotIndex, 1);
    const card = this.deck.find((c) => c.id === removedId);
    if (card) card.used = false;
    this.nudgeMessage = null;
    boutiqueAudio.playSfx('flipper_click', { volume: 0.65 });
    this.checkWarningTransition();
    this.emit('change');
  }

  clearChain(): void {
    if (this.screen !== 'playing' || this.feedback) return;
    for (const c of this.deck) c.used = false;
    this.selectedCardIds = [];
    this.nudgeMessage = null;
    boutiqueAudio.playSfx('flipper_click', { volume: 0.6 });
    this.checkWarningTransition();
    this.emit('change');
  }

  adjustFlipperDigit(placeCents: number, delta: number): void {
    if (this.screen !== 'playing' || this.feedback) return;
    const next = Math.max(0, Math.min(99999, this.flipperCents + placeCents * delta));
    if (next !== this.flipperCents) {
      this.flipperCents = next;
      this.nudgeMessage = null;
      boutiqueAudio.playSfx('flipper_click', { volume: 0.55 });
      this.emit('change');
    }
  }

  setFlipperCents(cents: number): void {
    if (this.screen !== 'playing' || this.feedback) return;
    const clamped = Math.max(0, Math.min(99999, Math.round(cents)));
    this.flipperCents = clamped;
    this.nudgeMessage = null;
    boutiqueAudio.playSfx('flipper_click', { volume: 0.55 });
    this.emit('change');
  }

  syncFlipperToTape(): void {
    if (this.screen !== 'playing' || this.feedback) return;
    const tape = this.computeTapeCents();
    this.flipperCents = tape;
    this.nudgeMessage = null;
    boutiqueAudio.playSfx('flipper_click', { volume: 0.72 });
    this.emit('change');
  }

  private multipliersMatchOrder(): boolean {
    const order = this.currentOrder;
    if (this.selectedCards.length !== order.steps.length) return false;
    const required = order.steps.map((s) => Math.round(s.multiplier * 100)).sort((a, b) => a - b);
    const chosen = this.selectedCards.map((c) => Math.round(c.multiplier * 100)).sort((a, b) => a - b);
    return required.every((val, i) => val === chosen[i]);
  }

  ringUp(): void {
    if (this.screen !== 'playing' || this.feedback) return;
    const order = this.currentOrder;

    // Require all chain slots to be filled before ringing up
    if (this.selectedCards.length < order.steps.length) {
      const remaining = order.steps.length - this.selectedCards.length;
      this.nudgeMessage = `Place ${remaining} more multiplier card${remaining > 1 ? 's' : ''} onto the price-tag chain!`;
      boutiqueAudio.playSfx('flipper_click', { volume: 0.65 });
      this.emit('change');
      return;
    }

    const expected = this.expectedCents;
    const multOk = this.multipliersMatchOrder();
    const priceOk = this.flipperCents === expected;

    // Helpful nudge if multipliers are exact but player hasn't flipped the brass price tag from base yet
    if (multOk && !priceOk && this.flipperCents === order.baseCents && expected !== order.baseCents) {
      this.nudgeMessage = `Now flip the brass price tag to ${formatCents(expected)} (or tap Match Tape) and Ring Up!`;
      boutiqueAudio.playSfx('flipper_click', { volume: 0.7 });
      this.emit('change');
      return;
    }

    this.totalAttempted += 1;
    const expectedChainText = `${formatCents(order.baseCents)} ${order.steps
      .map((s) => formatMultiplier(s.multiplier))
      .join(' ')} = ${formatCents(expected)}`;

    if (multOk && priceOk) {
      this.correctCount += 1;
      this.dayCorrect += 1;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const baseMargin = Math.max(1200, expected - order.wholesaleCents);
      const streakBonus = this.streak > 1 ? (this.streak - 1) * 500 : 0;
      const profitGain = baseMargin + streakBonus;
      this.fundsCents += profitGain;
      this.dayProfitCents += profitGain;
      this.score += Math.round(profitGain / 10) + 50 * order.steps.length;

      this.feedback = {
        ok: true,
        title: this.streak >= 3 ? `Exact Checkout! (${this.streak}× Streak!)` : 'Exact Checkout!',
        detail: `${order.customerName} is delighted! Store profit +${formatCents(profitGain)}`,
        mathBreakdown: expectedChainText,
        insight: order.mathInsight,
        profitDeltaCents: profitGain,
        expectedCents: expected,
        enteredCents: this.flipperCents,
      };

      boutiqueAudio.playSfx('register_kaching');
      boutiqueAudio.playSfx('customer_happy', { volume: 0.72 });
      this.persistRecords();
    } else {
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      const penalty = order.clearanceEvent ? 4000 : 3000;
      this.fundsCents = Math.max(0, this.fundsCents - penalty);
      this.dayProfitCents -= penalty;

      const reason = !multOk
        ? `Wrong multiplier card chain (${this.selectedCards.map((c) => c.label).join(' ')}).`
        : `Register price ${formatCents(this.flipperCents)} did not match ${formatCents(expected)}.`;

      this.feedback = {
        ok: false,
        title: order.clearanceEvent ? 'Margin Bleed & Upset Customer!' : 'Miscalculated Price!',
        detail: `${reason} Store lost ${formatCents(penalty)} & 1 reputation star.`,
        mathBreakdown: `Exact math: ${expectedChainText}`,
        insight: order.mathInsight,
        profitDeltaCents: -penalty,
        expectedCents: expected,
        enteredCents: this.flipperCents,
      };

      boutiqueAudio.playSfx('customer_upset');
      if (this.fundsCents <= WARNING_FUNDS_CENTS) {
        boutiqueAudio.playSfx('warning_bell', { volume: 0.85 });
      }
    }

    this.checkWarningTransition();
    this.emit('checkoutResult', this.feedback);
    this.emit('change');
  }

  advanceAfterFeedback(): void {
    if (this.screen !== 'playing' || !this.feedback) return;

    if (this.lives <= 0 || this.fundsCents <= 0) {
      this.feedback = null;
      this.screen = 'gameover';
      this.persistRecords();
      this.emit('screenChanged', this.screen);
      this.emit('change');
      return;
    }

    const nextOrd = this.orderIndex + 1;
    if (nextOrd < this.currentDay.orders.length) {
      this.loadOrder(this.dayIndex, nextOrd);
      return;
    }

    // Completed all orders in this day!
    this.feedback = null;
    boutiqueAudio.playSfx('day_complete');
    if (this.dayIndex + 1 >= DAYS.length) {
      this.records.daysCleared = Math.max(this.records.daysCleared, DAYS.length);
      this.screen = 'victory';
      this.persistRecords();
    } else {
      this.records.daysCleared = Math.max(this.records.daysCleared, this.dayIndex + 1);
      this.screen = 'day_summary';
      this.persistRecords();
    }
    this.emit('screenChanged', this.screen);
    this.emit('change');
  }

  startNextDay(): void {
    if (this.screen !== 'day_summary') return;
    const nextDay = Math.min(DAYS.length - 1, this.dayIndex + 1);
    this.dayCorrect = 0;
    this.dayProfitCents = 0;
    this.screen = 'playing';
    this.loadOrder(nextDay, 0);
    boutiqueAudio.playSfx('register_kaching', { volume: 0.6 });
    this.emit('screenChanged', this.screen);
    this.emit('change');
  }

  getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      day: this.dayIndex + 1,
      totalDays: DAYS.length,
      dayTitle: this.currentDay.title,
      orderIndex: this.orderIndex,
      ordersInDay: this.currentDay.orders.length,
      score: this.score,
      lives: this.lives,
      maxLives: MAX_LIVES,
      fundsCents: this.fundsCents,
      warningActive: this.warningActive,
      streak: this.streak,
      bestStreak: this.bestStreak,
      correctCount: this.correctCount,
      totalAttempted: this.totalAttempted,
      highScore: Math.max(this.records.highScore, this.score),
      flipperCents: this.flipperCents,
      tapeCents: this.computeTapeCents(),
      expectedCents: this.expectedCents,
      selectedMultipliers: this.selectedCards.map((c) => c.multiplier),
      awaitingNext: Boolean(this.feedback),
      player: {
        x: 0,
        y: 0,
        funds: this.fundsCents / 100,
        reputation: this.lives,
      },
    };
  }
}

export const gameStore = new GameStore();
