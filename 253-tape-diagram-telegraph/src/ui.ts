import {
  LEVELS,
  MAX_BOXES_PER_ROW,
  MAX_PER_BOX_TONS,
  MIN_BOXES_PER_ROW,
  MIN_PER_BOX_TONS,
  YARD_UPGRADES,
  computeMedal,
  evaluateDispatch,
  medalPoints,
} from './levels';
import type { TelegraphAudio } from './audio';
import type { DispatchScene } from './scenes/DispatchScene';
import { persistProgress, recordLevelClear } from './storage';
import type { BoardState, DispatchEvaluation, MedalTier, SaveData } from './types';

export class TelegraphController {
  private scene: DispatchScene;
  private audio: TelegraphAudio;
  private save: SaveData;

  public state: BoardState;
  private typedBuffer = '';
  private typedTimer: number | null = null;
  private pendingClearModal: {
    medal: MedalTier;
    points: number;
    passTons: number;
    freightTons: number;
    perBox: number;
    newUpgradeName: string | null;
  } | null = null;

  // Gamepad edge-trigger state
  private prevGpButtons: boolean[] = [];

  // DOM references
  private titleOverlay: HTMLElement;
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private clearModal: HTMLElement;
  private routesModal: HTMLElement;

  private hudStnCode: HTMLElement;
  private hudStnName: HTMLElement;
  private orderBadges: HTMLElement;
  private orderText: HTMLElement;
  private hudScore: HTMLElement;
  private hudMedals: HTMLElement;
  private btnMute: HTMLButtonElement;

  private feedbackStrip: HTMLElement;
  private valPass: HTMLElement;
  private valFreight: HTMLElement;
  private valTon: HTMLElement;
  private btnStamp: HTMLButtonElement;

  private clearTitle: HTMLElement;
  private clearMedalPill: HTMLElement;
  private clearPassTons: HTMLElement;
  private clearFreightTons: HTMLElement;
  private clearPerBox: HTMLElement;
  private clearPoints: HTMLElement;
  private clearUpgradeBanner: HTMLElement;
  private clearEquation: HTMLElement;
  private btnClearNext: HTMLButtonElement;

  private routeGrid: HTMLElement;
  private upgradesList: HTMLElement;

  constructor(scene: DispatchScene, audio: TelegraphAudio, initialSave: SaveData) {
    this.scene = scene;
    this.audio = audio;
    this.save = initialSave;

    const startIdx = Math.min(LEVELS.length - 1, Math.max(0, initialSave.unlockedLevelId - 1));
    this.state = {
      screen: 'title',
      levelIndex: startIdx,
      levelId: LEVELS[startIdx].id,
      passBoxes: 1,
      freightBoxes: 1,
      perBoxValue: 5,
      attempts: 0,
      stamped: false,
      alarmTimer: 0,
      score: initialSave.totalScore,
      lives: 3,
      clearedCount: Object.keys(initialSave.medals).length,
      player: {
        passBoxes: 1,
        freightBoxes: 1,
        perBoxValue: 5,
      },
    };

    this.titleOverlay = document.getElementById('title-overlay')!;
    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.clearModal = document.getElementById('clear-modal')!;
    this.routesModal = document.getElementById('routes-modal')!;

    this.hudStnCode = document.getElementById('hud-stn-code')!;
    this.hudStnName = document.getElementById('hud-stn-name')!;
    this.orderBadges = document.getElementById('order-badges')!;
    this.orderText = document.getElementById('order-text')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.hudMedals = document.getElementById('hud-medals')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.feedbackStrip = document.getElementById('feedback-strip')!;
    this.valPass = document.getElementById('val-pass')!;
    this.valFreight = document.getElementById('val-freight')!;
    this.valTon = document.getElementById('val-ton')!;
    this.btnStamp = document.getElementById('btn-stamp') as HTMLButtonElement;

    this.clearTitle = document.getElementById('clear-title')!;
    this.clearMedalPill = document.getElementById('clear-medal-pill')!;
    this.clearPassTons = document.getElementById('clear-pass-tons')!;
    this.clearFreightTons = document.getElementById('clear-freight-tons')!;
    this.clearPerBox = document.getElementById('clear-per-box')!;
    this.clearPoints = document.getElementById('clear-points')!;
    this.clearUpgradeBanner = document.getElementById('clear-upgrade-banner')!;
    this.clearEquation = document.getElementById('clear-equation')!;
    this.btnClearNext = document.getElementById('btn-clear-next') as HTMLButtonElement;

    this.routeGrid = document.getElementById('route-grid')!;
    this.upgradesList = document.getElementById('upgrades-list')!;

    this.scene.setCallbacks({
      onCanvasAdjustPass: (d) => this.adjustPass(d),
      onCanvasAdjustFreight: (d) => this.adjustFreight(d),
      onTrainDeparted: () => this.showClearModal(),
    });

    this.bindEvents();
    this.updateMuteIcon();
    this.scene.setTitleMode(true);
  }

  getSaveSnapshot(): SaveData {
    return this.save;
  }

  private bindEvents(): void {
    const unlock = () => this.audio.unlockAndStartBgm();

    document.getElementById('btn-start')?.addEventListener('click', () => {
      unlock();
      this.startGame();
    });

    document.getElementById('btn-title-routes')?.addEventListener('click', () => {
      unlock();
      this.openRoutesModal();
    });

    document.getElementById('btn-routes')?.addEventListener('click', () => {
      unlock();
      this.openRoutesModal();
    });

    document.getElementById('btn-routes-close')?.addEventListener('click', () => {
      this.audio.playTick();
      this.routesModal.classList.add('hidden');
    });

    this.btnMute.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteIcon();
    });

    document.getElementById('btn-pass-minus')?.addEventListener('click', () => {
      unlock();
      this.adjustPass(-1);
    });
    document.getElementById('btn-pass-plus')?.addEventListener('click', () => {
      unlock();
      this.adjustPass(1);
    });
    document.getElementById('btn-freight-minus')?.addEventListener('click', () => {
      unlock();
      this.adjustFreight(-1);
    });
    document.getElementById('btn-freight-plus')?.addEventListener('click', () => {
      unlock();
      this.adjustFreight(1);
    });

    document.getElementById('btn-ton-m5')?.addEventListener('click', () => {
      unlock();
      this.adjustTons(-5);
    });
    document.getElementById('btn-ton-m1')?.addEventListener('click', () => {
      unlock();
      this.adjustTons(-1);
    });
    document.getElementById('btn-ton-p1')?.addEventListener('click', () => {
      unlock();
      this.adjustTons(1);
    });
    document.getElementById('btn-ton-p5')?.addEventListener('click', () => {
      unlock();
      this.adjustTons(5);
    });

    this.btnStamp.addEventListener('click', () => {
      unlock();
      this.stamp();
    });

    document.getElementById('btn-hint')?.addEventListener('click', () => {
      unlock();
      this.audio.playTick();
      const lvl = LEVELS[this.state.levelIndex];
      this.setFeedback(`BLUEPRINT HINT: ${lvl.hintText}`, 'neutral');
    });

    document.getElementById('btn-clear-next')?.addEventListener('click', () => {
      this.audio.playTick();
      this.clearModal.classList.add('hidden');
      const nextIdx = (this.state.levelIndex + 1) % LEVELS.length;
      this.loadLevel(nextIdx);
    });

    document.getElementById('btn-clear-replay')?.addEventListener('click', () => {
      this.audio.playTick();
      this.clearModal.classList.add('hidden');
      this.loadLevel(this.state.levelIndex);
    });

    document.getElementById('btn-clear-routes')?.addEventListener('click', () => {
      this.audio.playTick();
      this.clearModal.classList.add('hidden');
      this.openRoutesModal();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.state.screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          unlock();
          this.startGame();
        }
        return;
      }

      if (!this.routesModal.classList.contains('hidden')) {
        if (e.key === 'Escape') this.routesModal.classList.add('hidden');
        return;
      }

      if (!this.clearModal.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.clearModal.classList.add('hidden');
          const nextIdx = (this.state.levelIndex + 1) % LEVELS.length;
          this.loadLevel(nextIdx);
        }
        return;
      }

      if (this.state.stamped) return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        this.adjustTons(1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        this.adjustTons(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        this.adjustTons(5);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this.adjustTons(-5);
      } else if (e.key === 'w' || e.key === 'W') {
        this.adjustPass(1);
      } else if (e.key === 'q' || e.key === 'Q') {
        this.adjustPass(-1);
      } else if (e.key === 's' || e.key === 'S') {
        this.adjustFreight(1);
      } else if (e.key === 'a' || e.key === 'A') {
        this.adjustFreight(-1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.stamp();
      } else if (e.key >= '0' && e.key <= '9') {
        this.handleDigitInput(e.key);
      } else if (e.key === 'Backspace') {
        this.typedBuffer = '';
        this.setPerBoxValue(1);
      }
    });
  }

  private handleDigitInput(digit: string): void {
    this.typedBuffer = (this.typedBuffer + digit).slice(-2);
    const num = parseInt(this.typedBuffer, 10);
    if (Number.isFinite(num) && num >= MIN_PER_BOX_TONS) {
      this.setPerBoxValue(Math.min(MAX_PER_BOX_TONS, num));
    }
    if (this.typedTimer !== null) window.clearTimeout(this.typedTimer);
    this.typedTimer = window.setTimeout(() => {
      this.typedBuffer = '';
    }, 1100);
  }

  pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp) return;

    const pressed = (idx: number): boolean => {
      const cur = Boolean(gp.buttons[idx]?.pressed);
      const prev = Boolean(this.prevGpButtons[idx]);
      return cur && !prev;
    };

    if (this.state.screen === 'title') {
      if (pressed(0) || pressed(9)) {
        this.audio.unlockAndStartBgm();
        this.startGame();
      }
    } else if (!this.clearModal.classList.contains('hidden')) {
      if (pressed(0)) {
        this.clearModal.classList.add('hidden');
        this.loadLevel((this.state.levelIndex + 1) % LEVELS.length);
      }
    } else if (!this.state.stamped) {
      if (pressed(12)) this.adjustTons(1); // D-pad Up
      if (pressed(13)) this.adjustTons(-1); // D-pad Down
      if (pressed(14)) this.adjustPass(-1); // D-pad Left
      if (pressed(15)) this.adjustPass(1); // D-pad Right
      if (pressed(4)) this.adjustFreight(-1); // LB
      if (pressed(5)) this.adjustFreight(1); // RB
      if (pressed(0)) this.stamp(); // A
    }

    this.prevGpButtons = gp.buttons.map((b) => b.pressed);
  }

  startGame(): void {
    this.state.screen = 'playing';
    this.titleOverlay.classList.add('hidden');
    this.hudTop.classList.remove('hidden');
    this.hudBottom.classList.remove('hidden');
    this.scene.setTitleMode(false);
    this.loadLevel(this.state.levelIndex);
  }

  loadLevel(index: number): void {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    const lvl = LEVELS[safeIdx];
    this.state.screen = 'playing';
    this.state.levelIndex = safeIdx;
    this.state.levelId = lvl.id;
    this.state.passBoxes = 1;
    this.state.freightBoxes = 1;
    this.state.perBoxValue = 5;
    this.state.attempts = 0;
    this.state.stamped = false;
    this.state.alarmTimer = 0;
    this.syncPlayerMirror();

    this.pendingClearModal = null;
    this.clearModal.classList.add('hidden');
    this.routesModal.classList.add('hidden');
    this.btnStamp.disabled = false;

    this.hudStnCode.textContent = `${lvl.code} / 0${LEVELS.length}`;
    this.hudStnName.textContent = lvl.name;
    this.orderText.innerHTML = lvl.orderHtml;

    this.orderBadges.innerHTML = '';
    const typeSpan = document.createElement('span');
    typeSpan.className = 'type-badge';
    typeSpan.textContent = lvl.problemType === 'total' ? 'Known Total' : 'Known Difference';
    this.orderBadges.appendChild(typeSpan);

    if (lvl.carCap !== undefined) {
      const capSpan = document.createElement('span');
      capSpan.className = 'type-badge cap';
      capSpan.textContent = `Cap ≤ ${lvl.carCap}t/box`;
      this.orderBadges.appendChild(capSpan);
    }

    this.updateCountersAndScore();
    this.setFeedback(
      lvl.problemType === 'total'
        ? `Match ratio ${lvl.ratioP}:${lvl.ratioF}, then divide ${lvl.givenValue} tons evenly across all active boxes.`
        : `Match ratio ${lvl.ratioP}:${lvl.ratioF}, then divide ${lvl.givenValue} tons evenly across the extra boxes.`,
      'neutral'
    );

    this.scene.syncBoard(lvl, this.state.passBoxes, this.state.freightBoxes, this.state.perBoxValue, false);
  }

  setBoard(passBoxes: number, freightBoxes: number, perBoxValue: number): void {
    this.state.passBoxes = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, Math.round(passBoxes)));
    this.state.freightBoxes = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, Math.round(freightBoxes)));
    this.state.perBoxValue = Math.max(MIN_PER_BOX_TONS, Math.min(MAX_PER_BOX_TONS, Math.round(perBoxValue)));
    this.syncPlayerMirror();
    this.updateCountersAndScore();
    this.scene.syncBoard(
      LEVELS[this.state.levelIndex],
      this.state.passBoxes,
      this.state.freightBoxes,
      this.state.perBoxValue,
      this.state.stamped
    );
  }

  private adjustPass(delta: number): void {
    if (this.state.stamped) return;
    const next = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, this.state.passBoxes + delta));
    if (next === this.state.passBoxes) return;
    this.state.passBoxes = next;
    this.syncPlayerMirror();
    if (delta > 0) this.audio.playSnap();
    else this.audio.playRemove();
    this.updateCountersAndScore();
    this.scene.syncBoard(
      LEVELS[this.state.levelIndex],
      this.state.passBoxes,
      this.state.freightBoxes,
      this.state.perBoxValue,
      false,
      'pass'
    );
  }

  private adjustFreight(delta: number): void {
    if (this.state.stamped) return;
    const next = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, this.state.freightBoxes + delta));
    if (next === this.state.freightBoxes) return;
    this.state.freightBoxes = next;
    this.syncPlayerMirror();
    if (delta > 0) this.audio.playSnap();
    else this.audio.playRemove();
    this.updateCountersAndScore();
    this.scene.syncBoard(
      LEVELS[this.state.levelIndex],
      this.state.passBoxes,
      this.state.freightBoxes,
      this.state.perBoxValue,
      false,
      'freight'
    );
  }

  private adjustTons(delta: number): void {
    if (this.state.stamped) return;
    const next = Math.max(MIN_PER_BOX_TONS, Math.min(MAX_PER_BOX_TONS, this.state.perBoxValue + delta));
    this.setPerBoxValue(next);
  }

  private setPerBoxValue(val: number): void {
    if (val === this.state.perBoxValue) return;
    this.state.perBoxValue = val;
    this.syncPlayerMirror();
    this.audio.playTick();
    this.updateCountersAndScore();
    this.scene.syncBoard(
      LEVELS[this.state.levelIndex],
      this.state.passBoxes,
      this.state.freightBoxes,
      this.state.perBoxValue,
      false
    );
  }

  stamp(): DispatchEvaluation {
    const lvl = LEVELS[this.state.levelIndex];
    this.state.attempts += 1;
    const evalResult = evaluateDispatch(
      lvl,
      this.state.passBoxes,
      this.state.freightBoxes,
      this.state.perBoxValue
    );

    if (!evalResult.ok) {
      this.state.alarmTimer = 2.0;
      this.audio.playKlaxon();
      this.scene.triggerAlarm();
      this.setFeedback(`⚠ ${evalResult.message}`, 'error');
      if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
      return evalResult;
    }

    // Success!
    this.state.stamped = true;
    this.btnStamp.disabled = true;
    this.audio.playStamp();
    window.setTimeout(() => this.audio.playDispatch(), 140);
    if (navigator.vibrate) navigator.vibrate(25);

    const medal = computeMedal(this.state.attempts);
    const points = medalPoints(medal);
    const prevClears = Object.keys(this.save.medals).length;
    this.save = recordLevelClear(this.save, lvl.id, medal, points);
    const nextClears = Object.keys(this.save.medals).length;

    let newUpgradeName: string | null = null;
    for (const upg of YARD_UPGRADES) {
      if (prevClears < upg.requiredClears && nextClears >= upg.requiredClears) {
        newUpgradeName = upg.name;
      }
    }

    this.state.score = this.save.totalScore;
    this.state.clearedCount = nextClears;
    void persistProgress(this.save);

    this.updateCountersAndScore();
    this.setFeedback(`✓ ${evalResult.message}`, 'success');

    this.pendingClearModal = {
      medal,
      points,
      passTons: evalResult.passTons,
      freightTons: evalResult.freightTons,
      perBox: this.state.perBoxValue,
      newUpgradeName,
    };

    this.scene.triggerDispatchSuccess();
    return evalResult;
  }

  private showClearModal(): void {
    if (!this.pendingClearModal) return;
    const info = this.pendingClearModal;
    const lvl = LEVELS[this.state.levelIndex];

    this.audio.playMedal();

    this.clearTitle.textContent = `${lvl.code} · ${lvl.name.toUpperCase()} CLEARED!`;
    this.clearMedalPill.textContent = `${info.medal.toUpperCase()} MEDAL`;
    this.clearMedalPill.className = `medal-pill medal-${info.medal}`;
    this.clearPassTons.textContent = `${info.passTons} t`;
    this.clearFreightTons.textContent = `${info.freightTons} t`;
    this.clearPerBox.textContent = `${info.perBox} t / box`;
    this.clearPoints.textContent = `+${info.points}`;

    if (info.newUpgradeName) {
      this.clearUpgradeBanner.textContent = `★ VINTAGE YARD UPGRADE UNLOCKED: ${info.newUpgradeName}!`;
      this.clearUpgradeBanner.classList.remove('hidden');
    } else {
      this.clearUpgradeBanner.classList.add('hidden');
    }

    if (lvl.problemType === 'total') {
      this.clearEquation.textContent = `Check: ${info.passTons} t + ${info.freightTons} t = ${info.passTons + info.freightTons} t (ratio ${this.state.passBoxes}:${this.state.freightBoxes}).`;
    } else {
      const diff = Math.abs(info.freightTons - info.passTons);
      this.clearEquation.textContent = `Check: |${info.freightTons} t − ${info.passTons} t| = ${diff} t difference (ratio ${this.state.passBoxes}:${this.state.freightBoxes}).`;
    }

    const isLast = this.state.levelIndex === LEVELS.length - 1;
    this.btnClearNext.textContent = isLast ? 'REPLAY FROM STN 01' : 'NEXT ROUTE';
    this.clearModal.classList.remove('hidden');
  }

  private openRoutesModal(): void {
    this.routeGrid.innerHTML = '';
    const clearedCount = Object.keys(this.save.medals).length;

    LEVELS.forEach((lvl, idx) => {
      const unlocked = lvl.id <= this.save.unlockedLevelId;
      const medal: MedalTier = this.save.medals[lvl.id] ?? 'none';

      const btn = document.createElement('button');
      btn.className = `route-item${idx === this.state.levelIndex && this.state.screen === 'playing' ? ' active' : ''}`;
      btn.disabled = !unlocked;

      const medalLabel = medal === 'none' ? (unlocked ? 'OPEN' : 'LOCKED') : medal.toUpperCase();
      btn.innerHTML = `
        <div class="r-top">
          <span>${lvl.code}</span>
          <span class="medal-pill medal-${medal}">${medalLabel}</span>
        </div>
        <div class="r-title">${lvl.name}</div>
        <div class="r-meta">${lvl.ratioP}:${lvl.ratioF} · ${lvl.problemType === 'total' ? 'Total' : 'Diff'}${lvl.carCap ? ` · Cap ${lvl.carCap}t` : ''}</div>
      `;

      btn.addEventListener('click', () => {
        this.audio.playTick();
        if (this.state.screen === 'title') {
          this.state.levelIndex = idx;
          this.startGame();
        } else {
          this.loadLevel(idx);
        }
      });

      this.routeGrid.appendChild(btn);
    });

    this.upgradesList.innerHTML = '';
    for (const upg of YARD_UPGRADES) {
      const unlocked = clearedCount >= upg.requiredClears;
      const div = document.createElement('div');
      div.className = `upgrade-chip${unlocked ? ' unlocked' : ''}`;
      div.innerHTML = `<b>${unlocked ? '★ ' : '🔒 '}${upg.name}</b>${upg.desc}`;
      this.upgradesList.appendChild(div);
    }

    this.routesModal.classList.remove('hidden');
  }

  private updateCountersAndScore(): void {
    this.valPass.textContent = String(this.state.passBoxes);
    this.valFreight.textContent = String(this.state.freightBoxes);
    this.valTon.textContent = `${this.state.perBoxValue} t`;
    this.hudScore.textContent = String(this.state.score);
    this.hudMedals.textContent = `${Object.keys(this.save.medals).length}/${LEVELS.length}`;
  }

  private setFeedback(msg: string, tone: 'neutral' | 'error' | 'success'): void {
    this.feedbackStrip.textContent = msg;
    this.feedbackStrip.classList.remove('error', 'success');
    if (tone !== 'neutral') {
      this.feedbackStrip.classList.add(tone);
    }
  }

  private updateMuteIcon(): void {
    this.btnMute.textContent = this.audio.isMuted() ? 'MUTE' : 'SFX';
  }

  private syncPlayerMirror(): void {
    this.state.player = {
      passBoxes: this.state.passBoxes,
      freightBoxes: this.state.freightBoxes,
      perBoxValue: this.state.perBoxValue,
    };
  }
}
