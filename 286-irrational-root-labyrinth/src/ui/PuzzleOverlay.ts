import { evalPower, formatPowerEq } from '../puzzles';
import type { GameAudio } from '../audio';
import type { RootPuzzleSpec, VaultPuzzleSpec } from '../types';

export interface PuzzleCallbacks {
  onStartGame: () => void;
  onRootSolved: (puzzleId: string, bonus: number) => void;
  onVaultSolved: (puzzleId: string, bonus: number) => void;
  onMistakeAlertGolem: (reason: string, forceClose: boolean) => void;
  onClosePuzzle: () => void;
  onInteractClick: () => void;
  onNextChamber: () => void;
  onRetryChamber: () => void;
  onPlayAgain: () => void;
}

export class PuzzleOverlay {
  private audio: GameAudio;
  private cb: PuzzleCallbacks;

  // DOM Elements
  private hudBar = document.getElementById('hud-bar')!;
  private lanternSegs = Array.from(document.querySelectorAll<HTMLElement>('#lantern-segments .lantern-seg'));
  private lanternFrac = document.getElementById('lantern-fraction')!;
  private hudChamber = document.getElementById('hud-chamber')!;
  private hudScore = document.getElementById('hud-score')!;
  private muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
  private statusBanner = document.getElementById('status-banner')!;
  private interactPill = document.getElementById('interact-pill') as HTMLButtonElement;

  private titleOverlay = document.getElementById('title-overlay')!;
  private titleControls = document.getElementById('title-controls')!;
  private startBtn = document.getElementById('start-btn') as HTMLButtonElement;

  private resultOverlay = document.getElementById('result-overlay')!;
  private resultBadge = document.getElementById('result-badge')!;
  private resultTitle = document.getElementById('result-title')!;
  private resultDesc = document.getElementById('result-desc')!;
  private resultStats = document.getElementById('result-stats')!;
  private resultBtn = document.getElementById('result-btn') as HTMLButtonElement;
  private resultAction: (() => void) | null = null;

  // Squeezer DOM
  private sqOverlay = document.getElementById('squeezer-overlay')!;
  private sqTablet = document.getElementById('squeezer-tablet')!;
  private sqStepBadge = document.getElementById('sq-step-badge')!;
  private sqTitle = document.getElementById('sq-title')!;
  private sqCloseBtn = document.getElementById('sq-close-btn') as HTMLButtonElement;
  private sqLeftEq = document.getElementById('sq-left-eq')!;
  private sqLeftCmp = document.getElementById('sq-left-cmp')!;
  private sqLeftGeom = document.getElementById('sq-left-geom')!;
  private sqRightEq = document.getElementById('sq-right-eq')!;
  private sqRightCmp = document.getElementById('sq-right-cmp')!;
  private sqRightGeom = document.getElementById('sq-right-geom')!;
  private sqRuneCore = document.getElementById('sq-rune-core')!;
  private sqTargetVal = document.getElementById('sq-target-val')!;
  private sqResonanceLabel = document.getElementById('sq-resonance-label')!;
  private nlShell = document.getElementById('nl-shell')!;
  private nlTrack = document.getElementById('nl-track')!;
  private nlFill = document.getElementById('nl-fill')!;
  private nlTicks = document.getElementById('nl-ticks')!;
  private nlLeftHandle = document.getElementById('nl-left-handle')!;
  private nlRightHandle = document.getElementById('nl-right-handle')!;
  private sqLeftVal = document.getElementById('sq-left-val')!;
  private sqRightVal = document.getElementById('sq-right-val')!;
  private sqLockBtn = document.getElementById('sq-lock-btn') as HTMLButtonElement;
  private sqFeedback = document.getElementById('sq-feedback')!;

  // Vault DOM
  private vaultOverlay = document.getElementById('vault-overlay')!;
  private vaultCloseBtn = document.getElementById('vault-close-btn') as HTMLButtonElement;
  private vaultProgress = document.getElementById('vault-progress')!;
  private vaultRuneNum = document.getElementById('vault-rune-num')!;
  private vaultRationalBtn = document.getElementById('vault-rational-btn') as HTMLButtonElement;
  private vaultIrrationalBtn = document.getElementById('vault-irrational-btn') as HTMLButtonElement;
  private vaultFeedback = document.getElementById('vault-feedback')!;

  // Active Squeezer State
  private activeRoot: RootPuzzleSpec | null = null;
  private sqStep: 1 | 2 = 1;
  private rangeMin = 0;
  private rangeMax = 10;
  private stepSize = 1;
  private leftVal = 0;
  private rightVal = 10;
  private rootMistakes = 0;
  private draggingHandle: 'left' | 'right' | null = null;

  // Active Vault State
  private activeVault: VaultPuzzleSpec | null = null;
  private vaultIndex = 0;
  private vaultMistakes = 0;
  private vaultLocked = false;

  private isCoarsePointer = false;

  constructor(audio: GameAudio, cb: PuzzleCallbacks) {
    this.audio = audio;
    this.cb = cb;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.updateDeviceCopy();
    this.bindEvents();
  }

  private updateDeviceCopy(): void {
    if (this.isCoarsePointer) {
      this.titleControls.innerHTML = `
        <span class="ctrl-chip">D-Pad Move &amp; Jump</span>
        <span class="ctrl-chip">Tap Button to Inspect Lock</span>
        <span class="ctrl-chip">Drag Brackets on Number Line</span>
      `;
    }
  }

  private bindEvents(): void {
    this.startBtn.addEventListener('click', () => {
      if (this.startBtn.disabled) return;
      this.audio.initAndUnlock();
      this.hideTitle();
      this.cb.onStartGame();
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.initAndUnlock();
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'SFX OFF' : 'SFX ON';
    });

    this.interactPill.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.cb.onInteractClick();
    });

    this.resultBtn.addEventListener('click', () => {
      this.audio.initAndUnlock();
      this.resultOverlay.classList.remove('visible');
      this.resultAction?.();
    });

    // Squeezer controls
    this.sqCloseBtn.addEventListener('click', () => this.closeAllPuzzles(true));
    document.getElementById('sq-left-dec')!.addEventListener('click', () => this.nudgeBracket('left', -1));
    document.getElementById('sq-left-inc')!.addEventListener('click', () => this.nudgeBracket('left', 1));
    document.getElementById('sq-right-dec')!.addEventListener('click', () => this.nudgeBracket('right', -1));
    document.getElementById('sq-right-inc')!.addEventListener('click', () => this.nudgeBracket('right', 1));
    this.sqLockBtn.addEventListener('click', () => this.submitSqueezer());

    // Pointer dragging on caliper handles
    const startDrag = (which: 'left' | 'right', ev: PointerEvent) => {
      ev.preventDefault();
      this.draggingHandle = which;
      (ev.target as HTMLElement).setPointerCapture?.(ev.pointerId);
    };
    this.nlLeftHandle.addEventListener('pointerdown', (e) => startDrag('left', e));
    this.nlRightHandle.addEventListener('pointerdown', (e) => startDrag('right', e));

    window.addEventListener('pointermove', (e) => {
      if (!this.draggingHandle || !this.activeRoot) return;
      this.updateHandleFromPointer(e.clientX);
    });
    window.addEventListener('pointerup', () => {
      this.draggingHandle = null;
    });

    // Vault controls
    this.vaultCloseBtn.addEventListener('click', () => this.closeAllPuzzles(true));
    this.vaultRationalBtn.addEventListener('click', () => this.submitVaultChoice(true));
    this.vaultIrrationalBtn.addEventListener('click', () => this.submitVaultChoice(false));

    // Keyboard shortcuts while puzzles are open
    window.addEventListener('keydown', (e) => {
      if (this.activeRoot) {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.closeAllPuzzles(true);
        } else if (e.code === 'KeyA') {
          e.preventDefault();
          this.nudgeBracket('left', -1);
        } else if (e.code === 'KeyD') {
          e.preventDefault();
          this.nudgeBracket('left', 1);
        } else if (e.code === 'ArrowLeft') {
          e.preventDefault();
          this.nudgeBracket('right', -1);
        } else if (e.code === 'ArrowRight') {
          e.preventDefault();
          this.nudgeBracket('right', 1);
        } else if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.submitSqueezer();
        }
      } else if (this.activeVault) {
        if (e.code === 'Escape') {
          e.preventDefault();
          this.closeAllPuzzles(true);
        } else if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
          e.preventDefault();
          this.submitVaultChoice(true);
        } else if (e.code === 'KeyD' || e.code === 'ArrowRight') {
          e.preventDefault();
          this.submitVaultChoice(false);
        }
      } else if (this.titleOverlay.classList.contains('visible') && !this.startBtn.disabled) {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          this.startBtn.click();
        }
      }
    });
  }

  setReady(): void {
    this.startBtn.disabled = false;
    this.startBtn.textContent = 'Enter the Labyrinth';
    this.muteBtn.textContent = this.audio.isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  showTitle(): void {
    this.titleOverlay.classList.add('visible');
    this.hudBar.classList.remove('visible');
    this.resultOverlay.classList.remove('visible');
    this.closeAllPuzzles(false);
  }

  hideTitle(): void {
    this.titleOverlay.classList.remove('visible');
    this.hudBar.classList.add('visible');
  }

  updateHud(lives: number, maxLives: number, chamberName: string, score: number): void {
    this.lanternSegs.forEach((seg, i) => {
      seg.classList.toggle('lit', i < lives);
    });
    this.lanternFrac.textContent = `${lives}/${maxLives}`;
    this.hudChamber.textContent = chamberName;
    this.hudScore.textContent = `Score ${score}`;
  }

  setGolemAlert(alerted: boolean): void {
    this.statusBanner.classList.toggle('visible', alerted);
  }

  setInteractPrompt(text: string | null): void {
    if (!text || this.activeRoot || this.activeVault) {
      this.interactPill.classList.remove('visible');
      return;
    }
    this.interactPill.textContent = text;
    this.interactPill.classList.add('visible');
  }

  isPuzzleOpen(): boolean {
    return this.activeRoot !== null || this.activeVault !== null;
  }

  getActivePuzzleType(): 'none' | 'root' | 'vault' {
    if (this.activeRoot) return 'root';
    if (this.activeVault) return 'vault';
    return 'none';
  }

  closeAllPuzzles(notify: boolean): void {
    this.activeRoot = null;
    this.activeVault = null;
    this.draggingHandle = null;
    this.sqOverlay.classList.remove('visible');
    this.vaultOverlay.classList.remove('visible');
    if (notify) this.cb.onClosePuzzle();
  }

  // =========================================================================
  // NESTED-INTERVAL SQUEEZER
  // =========================================================================
  openRootPuzzle(spec: RootPuzzleSpec): void {
    this.activeRoot = spec;
    this.sqStep = 1;
    this.rootMistakes = 0;
    this.rangeMin = spec.minInt;
    this.rangeMax = spec.maxInt;
    this.stepSize = 1;
    this.leftVal = spec.minInt;
    this.rightVal = spec.maxInt;

    this.sqTargetVal.textContent = spec.label;
    this.sqStepBadge.textContent = 'STEP 1 OF 2 • CONSECUTIVE INTEGERS';
    this.sqTitle.textContent =
      spec.kind === 'square'
        ? `Pinch ${spec.label} with Square-Area Brackets`
        : `Pinch ${spec.label} with Cube-Volume Brackets`;
    this.sqLockBtn.textContent = 'Lock Integers';
    this.setSqueezerFeedback(
      this.isCoarsePointer
        ? `Drag L & R handles (or tap ticks) to trap ${spec.label} between consecutive integers.`
        : `Use A/D (Left) & ←/→ (Right) or drag handles to trap ${spec.label} between consecutive integers.`,
      '',
    );

    this.interactPill.classList.remove('visible');
    this.sqOverlay.classList.add('visible');
    this.buildTicks();
    this.renderSqueezer();
  }

  private zoomToTenths(): void {
    if (!this.activeRoot) return;
    this.sqStep = 2;
    this.rangeMin = this.activeRoot.intLow;
    this.rangeMax = this.activeRoot.intHigh;
    this.stepSize = 0.1;
    this.leftVal = this.rangeMin;
    this.rightVal = this.rangeMax;

    this.sqStepBadge.textContent = 'STEP 2 OF 2 • ZOOMED TENTHS INTERVAL';
    this.sqTitle.textContent = `Zoom In: Trap ${this.activeRoot.label} Between Consecutive Tenths`;
    this.sqLockBtn.textContent = 'Unlock Root Door';
    this.setSqueezerFeedback(
      `Integers locked! Now squeeze between consecutive tenths (e.g. ${this.rangeMin.toFixed(1)} and ${(this.rangeMin + 0.1).toFixed(1)}).`,
      'success',
    );

    this.nlShell.classList.remove('zoom-flash');
    void this.nlShell.offsetWidth;
    this.nlShell.classList.add('zoom-flash');

    this.buildTicks();
    this.renderSqueezer();
  }

  private buildTicks(): void {
    this.nlTicks.innerHTML = '';
    const count = Math.round((this.rangeMax - this.rangeMin) / this.stepSize);
    for (let i = 0; i <= count; i++) {
      const val = Math.round((this.rangeMin + i * this.stepSize) * 10) / 10;
      const pct = (i / count) * 100;
      const tick = document.createElement('div');
      tick.className = 'nl-tick';
      tick.style.left = `${pct}%`;
      tick.innerHTML = `
        <div class="nl-tick-mark"></div>
        <span class="nl-tick-label">${this.sqStep === 2 ? val.toFixed(1) : String(Math.round(val))}</span>
      `;
      tick.addEventListener('click', () => {
        const distL = Math.abs(val - this.leftVal);
        const distR = Math.abs(val - this.rightVal);
        if (distL <= distR) {
          this.setBracket('left', val);
        } else {
          this.setBracket('right', val);
        }
      });
      this.nlTicks.appendChild(tick);
    }
  }

  private updateHandleFromPointer(clientX: number): void {
    const rect = this.nlTrack.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const raw = this.rangeMin + t * (this.rangeMax - this.rangeMin);
    const snapped =
      Math.round((Math.round((raw - this.rangeMin) / this.stepSize) * this.stepSize + this.rangeMin) * 10) / 10;
    if (this.draggingHandle) {
      this.setBracket(this.draggingHandle, snapped);
    }
  }

  private nudgeBracket(which: 'left' | 'right', dir: -1 | 1): void {
    if (!this.activeRoot) return;
    const current = which === 'left' ? this.leftVal : this.rightVal;
    const next = Math.round((current + dir * this.stepSize) * 10) / 10;
    this.setBracket(which, next);
  }

  private setBracket(which: 'left' | 'right', val: number): void {
    if (!this.activeRoot) return;
    const clamped = Math.max(this.rangeMin, Math.min(this.rangeMax, val));
    if (which === 'left') {
      const maxL = Math.round((this.rightVal - this.stepSize) * 10) / 10;
      const nextL = Math.min(clamped, maxL);
      if (nextL === this.leftVal) return;
      this.leftVal = nextL;
    } else {
      const minR = Math.round((this.leftVal + this.stepSize) * 10) / 10;
      const nextR = Math.max(clamped, minR);
      if (nextR === this.rightVal) return;
      this.rightVal = nextR;
    }
    this.audio.play('slide', 0.95 + Math.random() * 0.12, 0.55);
    this.renderSqueezer();
  }

  private renderSqueezer(): void {
    if (!this.activeRoot) return;
    const spec = this.activeRoot;
    const isTenths = this.sqStep === 2;
    const span = this.rangeMax - this.rangeMin;
    const leftPct = ((this.leftVal - this.rangeMin) / span) * 100;
    const rightPct = ((this.rightVal - this.rangeMin) / span) * 100;

    this.nlLeftHandle.style.left = `${leftPct}%`;
    this.nlRightHandle.style.left = `${rightPct}%`;
    this.nlFill.style.left = `${leftPct}%`;
    this.nlFill.style.width = `${Math.max(1, rightPct - leftPct)}%`;

    this.sqLeftVal.textContent = `L: ${isTenths ? this.leftVal.toFixed(1) : Math.round(this.leftVal)}`;
    this.sqRightVal.textContent = `R: ${isTenths ? this.rightVal.toFixed(1) : Math.round(this.rightVal)}`;

    // Power equations & comparison hints
    const leftPow = evalPower(this.leftVal, spec.kind);
    const rightPow = evalPower(this.rightVal, spec.kind);
    this.sqLeftEq.textContent = formatPowerEq(this.leftVal, spec.kind, isTenths);
    this.sqRightEq.textContent = formatPowerEq(this.rightVal, spec.kind, isTenths);

    const leftOk = leftPow < spec.radicand;
    const rightOk = rightPow > spec.radicand;
    this.sqLeftCmp.textContent = leftOk
      ? `${isTenths ? leftPow.toFixed(2) : Math.round(leftPow)} < ${spec.radicand}`
      : `${isTenths ? leftPow.toFixed(2) : Math.round(leftPow)} > ${spec.radicand} (too high!)`;
    this.sqLeftCmp.classList.toggle('bad', !leftOk);

    this.sqRightCmp.textContent = rightOk
      ? `${spec.radicand} < ${isTenths ? rightPow.toFixed(2) : Math.round(rightPow)}`
      : `${isTenths ? rightPow.toFixed(2) : Math.round(rightPow)} < ${spec.radicand} (too low!)`;
    this.sqRightCmp.classList.toggle('bad', !rightOk);

    // Visual square/cube geometry scaling
    const lSize = Math.round(14 + ((this.leftVal - this.rangeMin) / span) * 24);
    const rSize = Math.round(14 + ((this.rightVal - this.rangeMin) / span) * 24);
    this.sqLeftGeom.style.width = `${lSize}px`;
    this.sqLeftGeom.style.height = `${lSize}px`;
    this.sqRightGeom.style.width = `${rSize}px`;
    this.sqRightGeom.style.height = `${rSize}px`;

    // Luminous Emerald Root Rune Resonance: pulses faster & brighter as bracket narrows around true value!
    const trapped = this.leftVal < spec.trueValue && spec.trueValue < this.rightVal;
    const widthSteps = Math.round((this.rightVal - this.leftVal) / this.stepSize);
    const maxSteps = Math.round(span / this.stepSize);
    const tightness = trapped ? 1 - (widthSteps - 1) / Math.max(1, maxSteps - 1) : 0;

    if (!trapped) {
      this.sqRuneCore.style.setProperty('--rune-period', '2.6s');
      this.sqRuneCore.style.setProperty('--rune-glow', '8px');
      this.sqRuneCore.style.setProperty('--rune-alpha', '0.25');
      this.sqResonanceLabel.textContent = 'RUNE DIM: OUTSIDE';
      this.sqResonanceLabel.style.color = '#f7c552';
    } else if (widthSteps === 1) {
      this.sqRuneCore.style.setProperty('--rune-period', '0.45s');
      this.sqRuneCore.style.setProperty('--rune-glow', '34px');
      this.sqRuneCore.style.setProperty('--rune-alpha', '0.95');
      this.sqResonanceLabel.textContent = 'RESONANCE: LOCKED!';
      this.sqResonanceLabel.style.color = '#34f5a8';
      this.audio.play('pulse', 1.25, 0.35);
    } else {
      const period = (1.9 - tightness * 1.2).toFixed(2);
      const glow = Math.round(14 + tightness * 18);
      this.sqRuneCore.style.setProperty('--rune-period', `${period}s`);
      this.sqRuneCore.style.setProperty('--rune-glow', `${glow}px`);
      this.sqRuneCore.style.setProperty('--rune-alpha', (0.45 + tightness * 0.4).toFixed(2));
      this.sqResonanceLabel.textContent = tightness > 0.6 ? 'RESONANCE: STRONG' : 'RESONANCE: WARM';
      this.sqResonanceLabel.style.color = '#7affc9';
    }
  }

  private submitSqueezer(): void {
    if (!this.activeRoot) return;
    const spec = this.activeRoot;
    const widthSteps = Math.round((this.rightVal - this.leftVal) / this.stepSize);

    if (this.sqStep === 1) {
      const isCorrect =
        Math.round(this.leftVal) === spec.intLow && Math.round(this.rightVal) === spec.intHigh;
      if (isCorrect) {
        this.audio.play('lockInt', 1.0, 0.85);
        this.zoomToTenths();
        return;
      }
      this.rootMistakes++;
      this.audio.play('wrong', 1.0, 0.8);
      this.shakeTablet(this.sqTablet);
      if (widthSteps !== 1) {
        this.setSqueezerFeedback(
          `Brackets must be consecutive integers (1 apart), such as ${spec.intLow} and ${spec.intHigh}!`,
          'error',
        );
      } else {
        this.setSqueezerFeedback(
          `${spec.label} is not between ${Math.round(this.leftVal)} and ${Math.round(this.rightVal)}. Check the ${spec.kind} values!`,
          'error',
        );
      }
      if (this.rootMistakes >= 2) {
        this.cb.onMistakeAlertGolem('Wrong bracket awakened a stone golem!', true);
        this.closeAllPuzzles(false);
      }
      return;
    }

    // Step 2: Consecutive Tenths
    const lOk = Math.abs(this.leftVal - spec.tenthLow) < 0.01;
    const rOk = Math.abs(this.rightVal - spec.tenthHigh) < 0.01;
    if (lOk && rOk) {
      this.audio.play('unlock', 1.0, 0.9);
      const id = spec.id;
      const bonus = Math.max(50, 200 - this.rootMistakes * 50);
      this.closeAllPuzzles(false);
      this.cb.onRootSolved(id, bonus);
      return;
    }

    // Wrong tenths value alerts the roving stone golem!
    this.rootMistakes++;
    this.audio.play('wrong', 0.95, 0.85);
    this.shakeTablet(this.sqTablet);
    if (widthSteps !== 1) {
      this.setSqueezerFeedback(
        'Narrow the brackets to consecutive tenths (0.1 apart) before locking! Stone golem awakened!',
        'error',
      );
    } else {
      this.setSqueezerFeedback(
        `Wrong tenths interval! Stone golem awakened — evade it before retrying!`,
        'error',
      );
    }
    this.cb.onMistakeAlertGolem('Wrong tenths bracket alerted a stone golem!', true);
    setTimeout(() => {
      if (this.activeRoot) {
        this.closeAllPuzzles(false);
      }
    }, 650);
  }

  private setSqueezerFeedback(msg: string, cls: '' | 'error' | 'success'): void {
    this.sqFeedback.textContent = msg;
    this.sqFeedback.className = `squeezer-feedback ${cls}`.trim();
  }

  private shakeTablet(el: HTMLElement): void {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  // =========================================================================
  // RATIONAL vs IRRATIONAL VAULT GATE
  // =========================================================================
  openVaultPuzzle(spec: VaultPuzzleSpec): void {
    this.activeVault = spec;
    this.vaultIndex = 0;
    this.vaultMistakes = 0;
    this.vaultLocked = false;
    this.interactPill.classList.remove('visible');
    this.vaultOverlay.classList.add('visible');
    this.renderVaultItem();
  }

  private renderVaultItem(): void {
    if (!this.activeVault) return;
    const item = this.activeVault.items[this.vaultIndex];
    this.vaultProgress.textContent = `Rune ${this.vaultIndex + 1} of ${this.activeVault.items.length}`;
    this.vaultRuneNum.textContent = item.label;
    this.vaultFeedback.textContent = 'Sort into the Rational or Irrational Vault Gate.';
    this.vaultFeedback.className = 'squeezer-feedback';
  }

  private submitVaultChoice(choseRational: boolean): void {
    if (!this.activeVault || this.vaultLocked) return;
    const item = this.activeVault.items[this.vaultIndex];

    if (choseRational === item.isRational) {
      this.audio.play('sortOk', 1.0 + this.vaultIndex * 0.08, 0.8);
      this.vaultFeedback.textContent = item.explanation;
      this.vaultFeedback.className = 'squeezer-feedback success';
      this.vaultLocked = true;
      setTimeout(() => {
        if (!this.activeVault) return;
        this.vaultLocked = false;
        this.vaultIndex++;
        if (this.vaultIndex >= this.activeVault.items.length) {
          this.audio.play('unlock', 1.0, 0.9);
          const id = this.activeVault.id;
          const bonus = Math.max(50, 180 - this.vaultMistakes * 45);
          this.closeAllPuzzles(false);
          this.cb.onVaultSolved(id, bonus);
        } else {
          this.renderVaultItem();
        }
      }, 650);
    } else {
      this.vaultMistakes++;
      this.audio.play('wrong', 0.95, 0.85);
      this.shakeTablet(document.getElementById('vault-tablet')!);
      this.vaultFeedback.textContent = `Incorrect! ${item.explanation} Stone golem alerted!`;
      this.vaultFeedback.className = 'squeezer-feedback error';
      this.cb.onMistakeAlertGolem('Wrong vault gate alerted a stone golem!', true);
      setTimeout(() => {
        if (this.activeVault) {
          this.closeAllPuzzles(false);
        }
      }, 850);
    }
  }

  // =========================================================================
  // RESULT MODALS (Chamber Clear / Game Over / Victory)
  // =========================================================================
  showChamberClear(chamberIndex: number, score: number, lives: number): void {
    this.closeAllPuzzles(false);
    this.interactPill.classList.remove('visible');
    this.resultBadge.textContent = `CHAMBER ${chamberIndex + 1} UNSEALED`;
    this.resultTitle.textContent = 'Sanctuary Portal Reached!';
    this.resultDesc.textContent =
      'Every root lock and vault gate in this chamber has been unsealed. Your caliper lantern recharges as you descend deeper.';
    this.resultStats.innerHTML = `
      <span class="ctrl-chip">Score: ${score}</span>
      <span class="ctrl-chip">Lantern Restored: 4/4</span>
    `;
    this.resultBtn.textContent = `Enter Chamber ${chamberIndex + 2}`;
    this.resultAction = () => this.cb.onNextChamber();
    this.resultOverlay.classList.add('visible');
  }

  showGameOver(chamberName: string, score: number): void {
    this.closeAllPuzzles(false);
    this.interactPill.classList.remove('visible');
    this.resultBadge.textContent = 'LANTERN EXTINGUISHED';
    this.resultTitle.textContent = 'Caught in the Dark';
    this.resultDesc.textContent = `The ancient stone golems dimmed the final fraction segment of your caliper lantern in ${chamberName}.`;
    this.resultStats.innerHTML = `<span class="ctrl-chip">Score: ${score}</span>`;
    this.resultBtn.textContent = 'Retry Chamber';
    this.resultAction = () => this.cb.onRetryChamber();
    this.resultOverlay.classList.add('visible');
  }

  showVictory(score: number, highScore: number): void {
    this.closeAllPuzzles(false);
    this.interactPill.classList.remove('visible');
    this.resultBadge.textContent = 'LABYRINTH MASTERED';
    this.resultTitle.textContent = 'Escape From the Root Ruins!';
    this.resultDesc.textContent =
      'You trapped every irrational square and cube root to the nearest tenth and mastered rational vs. irrational vaults across all three subterranean chambers.';
    this.resultStats.innerHTML = `
      <span class="ctrl-chip">Final Score: ${score}</span>
      <span class="ctrl-chip">Best Score: ${highScore}</span>
    `;
    this.resultBtn.textContent = 'Explore Again';
    this.resultAction = () => this.cb.onPlayAgain();
    this.resultOverlay.classList.add('visible');
  }
}
