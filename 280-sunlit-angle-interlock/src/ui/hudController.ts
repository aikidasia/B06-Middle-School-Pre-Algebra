import type { AngleRule, BlueprintDef, JunctionNode, ScreenMode } from '../types';
import { renderJunctionDiagram } from './junctionDiagram';
import { RotaryDial } from './rotaryDial';

export interface HudCallbacks {
  onStartGame: () => void;
  onSelectBlueprint: (index: number) => void;
  onCloseInspect: () => void;
  onRuleAttempt: (rule: AngleRule) => boolean;
  onXSubmit: (val: number) => boolean;
  onLockRibAttempt: (degrees: number) => void;
  onDialChange: (degrees: number) => void;
  onToggleMute: () => boolean;
  onRetryBlueprint: () => void;
  onNextBlueprint: () => void;
  onUiClick: () => void;
}

export class HudController {
  private cb: HudCallbacks;
  private rotaryDial: RotaryDial;

  private hudBar: HTMLElement;
  private domePrompt: HTMLElement;
  private toastBanner: HTMLElement;
  private titleOverlay: HTMLElement;
  private btnStart: HTMLButtonElement;
  private inspectPanel: HTMLElement;
  private rulesModal: HTMLElement;
  private blueprintsModal: HTMLElement;
  private outcomeModal: HTMLElement;

  private hudBlueprint: HTMLElement;
  private hudProgress: HTMLElement;
  private hudStreak: HTMLElement;
  private hudIntegrity: HTMLElement;
  private hudScore: HTMLElement;
  private btnMute: HTMLButtonElement;

  private inspectNodeLabel: HTMLElement;
  private inspectSunlitBadge: HTMLElement;
  private junctionSvg: SVGSVGElement;
  private step1Box: HTMLElement;
  private step1Status: HTMLElement;
  private ruleChoices: HTMLElement;
  private btnRuleAdjacent: HTMLButtonElement;
  private equationDisplay: HTMLElement;
  private step1Hint: HTMLElement;
  private solveXArea: HTMLElement;
  private xInputVal: HTMLElement;

  private step2Box: HTMLElement;
  private step2Status: HTMLElement;
  private targetAnglePrompt: HTMLElement;
  private step2Hint: HTMLElement;
  private btnLockRib: HTMLButtonElement;

  private activeNode: JunctionNode | null = null;
  private ruleSolved = false;
  private xSolved = false;
  private xBuffer = '';
  private toastTimer: number | null = null;

  constructor(callbacks: HudCallbacks) {
    this.cb = callbacks;

    this.hudBar = document.getElementById('hud-bar')!;
    this.domePrompt = document.getElementById('dome-prompt')!;
    this.toastBanner = document.getElementById('toast-banner')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    this.inspectPanel = document.getElementById('inspect-panel')!;
    this.rulesModal = document.getElementById('rules-modal')!;
    this.blueprintsModal = document.getElementById('blueprints-modal')!;
    this.outcomeModal = document.getElementById('outcome-modal')!;

    this.hudBlueprint = document.getElementById('hud-blueprint')!;
    this.hudProgress = document.getElementById('hud-progress')!;
    this.hudStreak = document.getElementById('hud-streak')!;
    this.hudIntegrity = document.getElementById('hud-integrity')!;
    this.hudScore = document.getElementById('hud-score')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.inspectNodeLabel = document.getElementById('inspect-node-label')!;
    this.inspectSunlitBadge = document.getElementById('inspect-sunlit-badge')!;
    this.junctionSvg = document.getElementById('junction-svg') as unknown as SVGSVGElement;
    this.step1Box = document.getElementById('step-1-box')!;
    this.step1Status = document.getElementById('step-1-status')!;
    this.ruleChoices = document.getElementById('rule-choices')!;
    this.btnRuleAdjacent = document.getElementById('btn-rule-adjacent') as HTMLButtonElement;
    this.equationDisplay = document.getElementById('equation-display')!;
    this.step1Hint = document.getElementById('step-1-hint')!;
    this.solveXArea = document.getElementById('solve-x-area')!;
    this.xInputVal = document.getElementById('x-input-val')!;

    this.step2Box = document.getElementById('step-2-box')!;
    this.step2Status = document.getElementById('step-2-status')!;
    this.targetAnglePrompt = document.getElementById('target-angle-prompt')!;
    this.step2Hint = document.getElementById('step-2-hint')!;
    this.btnLockRib = document.getElementById('btn-lock-rib') as HTMLButtonElement;

    const rotarySvg = document.getElementById('rotary-svg') as unknown as SVGSVGElement;
    const dialReadout = document.getElementById('dial-readout')!;
    this.rotaryDial = new RotaryDial(rotarySvg, dialReadout, (deg) => {
      this.cb.onDialChange(deg);
    });

    // Gate start button until Phaser scene signals ready
    this.btnStart.disabled = true;
    this.bindEvents();
  }

  public setSceneReady(): void {
    this.btnStart.disabled = false;
  }

  public setMutedLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Sound Off' : 'Sound On';
  }

  public getDialDegrees(): number {
    return this.rotaryDial.getValue();
  }

  public getInspectionStep(): 1 | 2 {
    return this.xSolved ? 2 : 1;
  }

  public setScreen(screen: ScreenMode): void {
    const isTitle = screen === 'title';
    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudBar.classList.toggle('hidden', isTitle);
    this.domePrompt.classList.toggle('hidden', screen !== 'playing' || this.activeNode !== null);
    if (screen !== 'playing') {
      this.closeInspection(false);
    }
    if (screen === 'playing') {
      this.outcomeModal.classList.add('hidden');
    }
  }

  public updateHud(data: {
    blueprintLabel: string;
    solved: number;
    total: number;
    streak: number;
    lives: number;
    maxLives: number;
    score: number;
  }): void {
    this.hudBlueprint.textContent = data.blueprintLabel;
    this.hudProgress.textContent = `${data.solved}/${data.total}`;
    this.hudStreak.textContent = data.streak > 0 ? `${data.streak}x` : '0';
    this.hudScore.textContent = `${data.score}`;

    this.hudIntegrity.innerHTML = '';
    for (let i = 0; i < data.maxLives; i++) {
      const pip = document.createElement('span');
      pip.className = `integrity-pip${i >= data.lives ? ' cracked' : ''}`;
      this.hudIntegrity.appendChild(pip);
    }
  }

  public openInspection(node: JunctionNode, hasAdjacentInBlueprint: boolean): void {
    this.activeNode = node;
    this.ruleSolved = false;
    this.xSolved = false;
    this.xBuffer = '';

    this.inspectNodeLabel.textContent = `Junction #${node.id + 1}`;
    this.inspectSunlitBadge.style.display = node.sunlit ? 'inline-block' : 'none';

    renderJunctionDiagram(
      this.junctionSvg,
      node.problem,
      node.paneColorHex,
      node.paneAccentHex
    );

    // Configure Step 1
    this.step1Box.className = 'step-section active';
    this.step1Status.textContent = 'Choose Rule';
    this.ruleChoices.style.display = 'grid';
    this.equationDisplay.style.display = 'none';
    this.solveXArea.style.display = 'none';
    this.step1Hint.className = 'hint-text';
    this.step1Hint.textContent = 'Inspect the intersecting ribs and select the matching angle rule.';
    this.xInputVal.textContent = '_';

    // Show/hide adjacent rule button cleanly
    this.btnRuleAdjacent.style.display =
      hasAdjacentInBlueprint || node.problem.rule === 'adjacent' ? 'flex' : 'none';
    if (node.problem.rule === 'adjacent' && node.problem.totalDegrees) {
      this.btnRuleAdjacent.innerHTML = `Adjacent Span<span>A + B = ${node.problem.totalDegrees}&deg;</span>`;
    } else {
      this.btnRuleAdjacent.innerHTML = `Adjacent Span<span>A + B = Total</span>`;
    }

    const buttons = this.ruleChoices.querySelectorAll<HTMLButtonElement>('.rule-btn');
    buttons.forEach((btn) => {
      btn.disabled = false;
      btn.classList.remove('correct', 'wrong');
    });

    // Hide Step 2 until x is solved
    this.step2Box.style.display = 'none';
    this.step2Box.className = 'step-section';
    this.step2Hint.className = 'hint-text';
    this.step2Hint.textContent = '';

    // Initialize rotary dial offset away from target so player actively dials it
    const startDial = Math.abs(90 - node.problem.targetDegrees) >= 12 ? 90 : 60;
    this.rotaryDial.setValue(startDial, false);

    this.inspectPanel.classList.remove('hidden');
    this.domePrompt.classList.add('hidden');
  }

  public closeInspection(notify = true): void {
    const wasOpen = this.activeNode !== null;
    this.activeNode = null;
    this.inspectPanel.classList.add('hidden');
    if (wasOpen && notify) {
      this.cb.onCloseInspect();
    }
    if (!this.titleOverlay.classList.contains('hidden')) return;
    if (this.outcomeModal.classList.contains('hidden')) {
      this.domePrompt.classList.remove('hidden');
    }
  }

  public showToast(message: string, variant: 'gold' | 'crack' = 'gold'): void {
    this.toastBanner.textContent = message;
    this.toastBanner.className = variant === 'crack' ? 'crack visible' : 'visible';
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastBanner.classList.remove('visible');
    }, 2400);
  }

  public showCrackFeedback(dialed: number, targetExpr: string, xSol: number): void {
    this.step2Hint.className = 'hint-text error';
    this.step2Hint.textContent = `Pane cracked at ${dialed}°! Substitute x = ${xSol} into ${targetExpr} and redial.`;
  }

  public showOutcomeModal(opts: {
    victory: boolean;
    blueprintName: string;
    score: number;
    bestStreak: number;
    restorations: number;
    hasNext: boolean;
  }): void {
    this.closeInspection(false);
    document.getElementById('outcome-eyebrow')!.textContent = opts.victory
      ? 'Blueprint Complete'
      : 'Glass Integrity Lost';
    document.getElementById('outcome-title')!.textContent = opts.victory
      ? `${opts.blueprintName} Illuminated!`
      : `${opts.blueprintName} Fractured`;
    document.getElementById('outcome-desc')!.textContent = opts.victory
      ? 'Every steel rib is locked flush and cathedral sunlight pours through the stained-glass dome.'
      : 'Too many panes fractured under misaligned steel ribs. Re-draft the dome and lock each angle precisely.';
    document.getElementById('outcome-score')!.textContent = `${opts.score}`;
    document.getElementById('outcome-streak')!.textContent = `${opts.bestStreak}x`;
    document.getElementById('outcome-restores')!.textContent = `${opts.restorations}`;

    const nextBtn = document.getElementById('btn-outcome-next') as HTMLButtonElement;
    if (opts.victory && opts.hasNext) {
      nextBtn.style.display = 'inline-block';
      nextBtn.textContent = 'Next Blueprint';
    } else if (opts.victory) {
      nextBtn.style.display = 'inline-block';
      nextBtn.textContent = 'Replay From Blueprint I';
    } else {
      nextBtn.style.display = 'none';
    }

    this.outcomeModal.classList.remove('hidden');
  }

  public renderBlueprintSelector(
    blueprints: BlueprintDef[],
    currentIndex: number,
    completedIds: string[]
  ): void {
    const grid = document.getElementById('blueprint-grid')!;
    grid.innerHTML = '';

    blueprints.forEach((bp, idx) => {
      const total = bp.rings.reduce((s, r) => s + r.count, 0);
      const done = completedIds.includes(bp.id);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `bp-card${idx === currentIndex ? ' current' : ''}`;
      btn.innerHTML = `
        <div class="bp-card-title">${bp.roman}. ${bp.name} ${done ? '&#10003;' : ''}</div>
        <div class="bp-card-meta">${total} Junctions &middot; Tier ${bp.difficulty}</div>
        <div class="bp-card-desc">${bp.subtitle}</div>
      `;
      btn.addEventListener('click', () => {
        this.cb.onUiClick();
        this.blueprintsModal.classList.add('hidden');
        this.cb.onSelectBlueprint(idx);
      });
      grid.appendChild(btn);
    });
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.cb.onStartGame();
    });

    // Also allow tapping anywhere on the title overlay card's button or pressing Enter/Space on title
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay && !this.btnStart.disabled) {
        this.cb.onStartGame();
      }
    });

    document.getElementById('btn-close-inspect')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.closeInspection(true);
    });

    document.getElementById('btn-rules')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.rulesModal.classList.remove('hidden');
    });
    const closeRules = () => {
      this.cb.onUiClick();
      this.rulesModal.classList.add('hidden');
    };
    document.getElementById('btn-close-rules')!.addEventListener('click', closeRules);
    document.getElementById('btn-ok-rules')!.addEventListener('click', closeRules);

    document.getElementById('btn-blueprints')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.blueprintsModal.classList.remove('hidden');
    });
    const closeBp = () => {
      this.cb.onUiClick();
      this.blueprintsModal.classList.add('hidden');
    };
    document.getElementById('btn-close-blueprints')!.addEventListener('click', closeBp);
    document.getElementById('btn-cancel-blueprints')!.addEventListener('click', closeBp);

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMutedLabel(muted);
    });

    document.getElementById('btn-outcome-retry')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.outcomeModal.classList.add('hidden');
      this.cb.onRetryBlueprint();
    });

    document.getElementById('btn-outcome-next')!.addEventListener('click', () => {
      this.cb.onUiClick();
      this.outcomeModal.classList.add('hidden');
      this.cb.onNextBlueprint();
    });

    // Step 1: Rule selection
    this.ruleChoices.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.rule-btn');
      if (!btn || !this.activeNode || this.ruleSolved) return;
      const rule = btn.dataset.rule as AngleRule;
      const ok = this.cb.onRuleAttempt(rule);
      if (ok) {
        this.ruleSolved = true;
        btn.classList.add('correct');
        this.ruleChoices.querySelectorAll<HTMLButtonElement>('.rule-btn').forEach((b) => {
          b.disabled = true;
        });
        this.step1Status.textContent = 'Solve for x';
        this.equationDisplay.textContent = this.activeNode.problem.equationText;
        this.equationDisplay.style.display = 'block';
        this.step1Hint.className = 'hint-text success';
        this.step1Hint.textContent = 'Equation set! Solve for x using the keypad below.';
        this.solveXArea.style.display = 'flex';
      } else {
        btn.classList.remove('wrong');
        void btn.offsetWidth;
        btn.classList.add('wrong');
        this.step1Hint.className = 'hint-text error';
        this.step1Hint.textContent = this.activeNode.problem.hintText;
      }
    });

    // Step 1: Numpad for x
    document.getElementById('x-numpad')!.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.num-key');
      if (!btn || !this.activeNode || !this.ruleSolved || this.xSolved) return;
      this.handleNumpadKey(btn.dataset.key || '');
    });

    // Step 2: Rotary step buttons
    document.querySelectorAll<HTMLButtonElement>('.dial-step-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.xSolved) return;
        const delta = parseInt(btn.dataset.delta || '0', 10);
        this.rotaryDial.step(delta);
      });
    });

    this.btnLockRib.addEventListener('click', () => {
      if (!this.activeNode || !this.xSolved) return;
      this.cb.onLockRibAttempt(this.rotaryDial.getValue());
    });

    // Keyboard ergonomics (digits for x, Enter to submit/lock, Left/Right arrows for rotary dial, Escape to close)
    window.addEventListener('keydown', (e) => {
      if (!this.titleOverlay.classList.contains('hidden')) {
        if ((e.key === 'Enter' || e.key === ' ') && !this.btnStart.disabled) {
          e.preventDefault();
          this.cb.onStartGame();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (!this.rulesModal.classList.contains('hidden')) {
          this.rulesModal.classList.add('hidden');
        } else if (!this.blueprintsModal.classList.contains('hidden')) {
          this.blueprintsModal.classList.add('hidden');
        } else if (this.activeNode) {
          this.closeInspection(true);
        }
        return;
      }

      if (!this.activeNode) return;

      if (this.ruleSolved && !this.xSolved) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          this.handleNumpadKey(e.key);
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          this.handleNumpadKey('back');
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.handleNumpadKey('enter');
        }
      } else if (this.xSolved) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          this.rotaryDial.step(e.shiftKey ? -10 : -1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          this.rotaryDial.step(e.shiftKey ? 10 : 1);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.cb.onLockRibAttempt(this.rotaryDial.getValue());
        }
      }
    });
  }

  private handleNumpadKey(key: string): void {
    if (!this.activeNode) return;
    if (key === 'clear') {
      this.cb.onUiClick();
      this.xBuffer = '';
      this.xInputVal.textContent = '_';
      return;
    }
    if (key === 'back') {
      this.cb.onUiClick();
      this.xBuffer = this.xBuffer.slice(0, -1);
      this.xInputVal.textContent = this.xBuffer || '_';
      return;
    }
    if (key === 'enter') {
      if (!this.xBuffer) return;
      const val = parseInt(this.xBuffer, 10);
      const ok = this.cb.onXSubmit(val);
      if (ok) {
        this.xSolved = true;
        this.step1Box.className = 'step-section done';
        this.step1Status.textContent = `x = ${val} ✓`;
        this.ruleChoices.style.display = 'none';
        this.solveXArea.style.display = 'none';
        this.step1Hint.className = 'hint-text success';
        this.step1Hint.textContent = `Verified! x = ${val}. Dial the target angle below.`;

        // Reveal Step 2
        const prob = this.activeNode.problem;
        const targetExpr = prob.targetSlot === 'A' ? prob.exprA.text : prob.exprB.text;
        this.targetAnglePrompt.innerHTML = `Substitute <strong>x = ${val}</strong> into <code>${targetExpr}</code> and dial the lock:`;
        this.step2Box.style.display = 'flex';
        this.step2Box.className = 'step-section active';
        this.step2Hint.className = 'hint-text';
        this.step2Hint.textContent = 'Drag the brass knob or use -10°/-1°/+1°/+10° to set exact degrees.';
      } else {
        this.step1Hint.className = 'hint-text error';
        this.step1Hint.textContent = `x = ${val} does not satisfy ${this.activeNode.problem.equationText}. Try again!`;
        this.xBuffer = '';
        this.xInputVal.textContent = '_';
      }
      return;
    }

    if (/^[0-9]$/.test(key) && this.xBuffer.length < 3) {
      this.cb.onUiClick();
      this.xBuffer += key;
      this.xInputVal.textContent = this.xBuffer;
    }
  }
}
