import { VaultAudio } from '../audio';
import { gameEvents } from '../events';
import type { CipherController } from '../gameController';
import {
  equationGcd,
  evaluateElimination,
  formatDisplayEq,
  formatSingleVarEq,
  formatTerm,
  scaleEquation,
} from '../levels';
import type { LinearEquation, VariableName } from '../types';

const MULTIPLIERS = [-3, -2, -1, 1, 2, 3];

export class CipherUI {
  private root: HTMLElement;
  private ctrl: CipherController;
  private showHelp = false;
  private selectedBadgeActive = false;

  // Drag state for Substitution expression badge
  private draggingExpr = false;
  private dragGhost: HTMLElement | null = null;

  // Cached timer DOM refs for smooth 60fps updates without full re-render
  private timerTextEl: HTMLElement | null = null;
  private timerFillEl: HTMLElement | null = null;
  private panelEl: HTMLElement | null = null;

  constructor(root: HTMLElement, ctrl: CipherController) {
    this.root = root;
    this.ctrl = ctrl;

    gameEvents.on('state:changed', () => this.render());
    gameEvents.on('vfx:error', () => this.flashPanel('panel-error-flash'));
    gameEvents.on('vfx:annihilate', () => this.flashPanel('panel-success-flash'));
    gameEvents.on('vfx:surgeStrike', () => this.flashPanel('panel-surge-flash'));

    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    window.addEventListener('pointermove', (e) => this.handlePointerMove(e));
    window.addEventListener('pointerup', (e) => this.handlePointerUp(e));

    this.render();
  }

  private flashPanel(className: string): void {
    if (!this.panelEl) return;
    this.panelEl.classList.remove('panel-error-flash', 'panel-success-flash', 'panel-surge-flash');
    void this.panelEl.offsetWidth;
    this.panelEl.classList.add(className);
  }

  public updateTimerDisplay(): void {
    if (this.ctrl.screen !== 'playing') return;
    if (this.timerTextEl) {
      const secs = Math.ceil(this.ctrl.timeLeft);
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      this.timerTextEl.textContent = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      this.timerTextEl.classList.toggle('timer-low', secs <= 20);
    }
    if (this.timerFillEl) {
      const pct = Math.max(0, Math.min(100, (this.ctrl.timeLeft / this.ctrl.timeLimit) * 100));
      this.timerFillEl.style.width = `${pct.toFixed(1)}%`;
      this.timerFillEl.classList.toggle('timer-bar-low', pct <= 22);
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.showHelp) {
      if (e.key === 'Escape') {
        this.showHelp = false;
        this.render();
      }
      return;
    }

    if (this.ctrl.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.ctrl.startNewRun();
      return;
    }
    if (this.ctrl.screen === 'level_clear' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.ctrl.nextLevel();
      return;
    }
    if (this.ctrl.screen !== 'playing') return;

    if (this.ctrl.phase === 'solve_first' || this.ctrl.phase === 'back_sub') {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        this.ctrl.pushKeypadChar(e.key);
      } else if (e.key === '-') {
        e.preventDefault();
        this.ctrl.pushKeypadChar('-');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        this.ctrl.pushKeypadChar('BACK');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        this.ctrl.submitAnswer();
      }
    } else if (this.ctrl.phase === 'reduce' && this.ctrl.strategy === 'elimination') {
      if (e.key === 'Enter') {
        e.preventDefault();
        this.ctrl.engageAddRows();
      }
    }
  }

  private handlePointerMove(e: PointerEvent): void {
    if (!this.draggingExpr || !this.dragGhost) return;
    this.dragGhost.style.left = `${e.clientX}px`;
    this.dragGhost.style.top = `${e.clientY}px`;
  }

  private handlePointerUp(e: PointerEvent): void {
    if (!this.draggingExpr) return;
    this.draggingExpr = false;
    if (this.dragGhost) {
      this.dragGhost.remove();
      this.dragGhost = null;
    }

    const el = document.elementFromPoint(e.clientX, e.clientY);
    const slot = el?.closest?.('[data-sub-slot]') as HTMLElement | null;
    if (slot) {
      const targetRow = slot.dataset.row as 'A' | 'B';
      const targetVar = slot.dataset.var as VariableName;
      this.selectedBadgeActive = false;
      this.ctrl.performSubstitution(targetRow, targetVar);
    }
  }

  private startDraggingBadge(e: PointerEvent, exprText: string): void {
    e.preventDefault();
    VaultAudio.playClick();
    this.selectedBadgeActive = true;
    this.draggingExpr = true;

    const ghost = document.createElement('div');
    ghost.className = 'expr-drag-ghost';
    ghost.textContent = `(${exprText})`;
    ghost.style.left = `${e.clientX}px`;
    ghost.style.top = `${e.clientY}px`;
    document.body.appendChild(ghost);
    this.dragGhost = ghost;
  }

  private renderEquationWithSlot(
    eq: LinearEquation,
    row: 'A' | 'B',
    targetVar: VariableName | null
  ): string {
    // Render a*x + b*y = c where targetVar becomes an interactive glowing drop slot
    const renderPart = (coeff: number, variable: VariableName, isFirst: boolean): string => {
      if (coeff === 0) return '';
      const abs = Math.abs(coeff);
      const signPrefix = isFirst ? (coeff < 0 ? '-' : '') : coeff < 0 ? ' - ' : ' + ';
      const coeffStr = abs === 1 ? '' : String(abs);
      if (targetVar === variable) {
        return `${signPrefix}${coeffStr}<button class="sub-var-slot" data-sub-slot="1" data-row="${row}" data-var="${variable}" title="Drop or click to substitute ${variable}">${variable}</button>`;
      }
      return `${signPrefix}${coeffStr}<span class="eq-var">${variable}</span>`;
    };

    const xPart = renderPart(eq.a, 'x', true);
    const yPart = renderPart(eq.b, 'y', eq.a === 0);
    return `${xPart}${yPart} <span class="eq-op">=</span> <span class="eq-const">${eq.c}</span>`;
  }

  private renderScaledEquationHtml(
    eq: LinearEquation,
    mult: number,
    cancelsVar: VariableName | null
  ): string {
    const s = scaleEquation(eq, mult);
    const xTerm = formatTerm(s.a, 'x', true);
    const yTerm = formatTerm(s.b, 'y', s.a === 0);
    const xCls = cancelsVar === 'x' ? 'term-cancel-glow' : 'term-x';
    const yCls = cancelsVar === 'y' ? 'term-cancel-glow' : 'term-y';
    return `<span class="${xCls}">${xTerm}</span><span class="${yCls}">${yTerm}</span> <span class="eq-op">=</span> <span class="eq-const">${s.c}</span>`;
  }

  public render(): void {
    const c = this.ctrl;
    const lvl = c.currentLevel;

    if (c.screen === 'title') {
      this.root.innerHTML = `
        <div class="overlay-screen title-screen">
          <div class="deco-card title-card">
            <div class="deco-corner tl"></div>
            <div class="deco-corner tr"></div>
            <div class="deco-corner bl"></div>
            <div class="deco-corner br"></div>
            <div class="title-eyebrow">GRADE 8 ALGEBRA · MECHANICAL CIPHER</div>
            <h1 class="game-title">TWIN-LOCK<br/>CIPHER VAULT</h1>
            <p class="title-desc">
              Operate the dual-row brass cipher machine. Scale &amp; annihilate opposite variables via
              <strong>Elimination</strong>, or isolate &amp; slot expressions via <strong>Substitution</strong>
              to unlock each <code>(x, y)</code> vault pair.
            </p>
            <div class="title-actions">
              <button class="brass-btn primary-btn" id="btn-start">START CRACKING</button>
              <button class="brass-btn secondary-btn" id="btn-title-help">HOW TO PLAY</button>
            </div>
          </div>
          ${this.showHelp ? this.renderHelpModalHtml() : ''}
        </div>
      `;
      this.bindTitleEvents();
      return;
    }

    const secs = Math.ceil(c.timeLeft);
    const mins = Math.floor(secs / 60);
    const rem = secs % 60;
    const timerStr = `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    const timerPct = Math.max(0, Math.min(100, (c.timeLeft / c.timeLimit) * 100));
    const isMuted = VaultAudio.isMuted();

    let consoleBodyHtml = '';

    if (c.phase === 'reduce') {
      if (c.strategy === 'elimination') {
        const elim = evaluateElimination(c.eqA, c.multA, c.eqB, c.multB);
        const canDivA = equationGcd(c.eqA) % 2 === 0;
        const canDivB = equationGcd(c.eqB) % 2 === 0;
        const surgeRowA = c.surgeWarning && c.surgeTargetRow === 'A';
        const surgeRowB = c.surgeWarning && c.surgeTargetRow === 'B';

        consoleBodyHtml = `
          <div class="cipher-rows">
            <div class="eq-bay ${surgeRowA ? 'row-surge-alert' : ''}">
              <div class="eq-bay-header">
                <span class="row-tag">LOCK A</span>
                <span class="eq-orig">Base: ${formatDisplayEq(c.eqA, false)}</span>
                ${canDivA ? `<button class="mini-valve-btn" data-div2="A" title="Relieve voltage surge (÷2)">÷2</button>` : ''}
              </div>
              <div class="eq-nixie-readout">
                ${this.renderScaledEquationHtml(c.eqA, c.multA, elim.cancels)}
              </div>
              <div class="mult-rail" role="group" aria-label="Row A multiplier">
                <span class="rail-label">SCALE A:</span>
                ${MULTIPLIERS.map(
                  (m) =>
                    `<button class="mult-btn ${c.multA === m ? 'active' : ''}" data-mult-row="A" data-mult="${m}">${
                      m === 1 ? '×1' : m > 0 ? `×${m}` : `×(${m})`
                    }</button>`
                ).join('')}
              </div>
            </div>

            <div class="eq-bay ${surgeRowB ? 'row-surge-alert' : ''}">
              <div class="eq-bay-header">
                <span class="row-tag">LOCK B</span>
                <span class="eq-orig">Base: ${formatDisplayEq(c.eqB, false)}</span>
                ${canDivB ? `<button class="mini-valve-btn" data-div2="B" title="Relieve voltage surge (÷2)">÷2</button>` : ''}
              </div>
              <div class="eq-nixie-readout">
                ${this.renderScaledEquationHtml(c.eqB, c.multB, elim.cancels)}
              </div>
              <div class="mult-rail" role="group" aria-label="Row B multiplier">
                <span class="rail-label">SCALE B:</span>
                ${MULTIPLIERS.map(
                  (m) =>
                    `<button class="mult-btn ${c.multB === m ? 'active' : ''}" data-mult-row="B" data-mult="${m}">${
                      m === 1 ? '×1' : m > 0 ? `×${m}` : `×(${m})`
                    }</button>`
                ).join('')}
              </div>
            </div>
          </div>

          <div class="action-bar">
            <button class="brass-btn lever-btn ${elim.cancels ? 'lever-ready' : ''}" id="btn-add-rows">
              ${
                elim.cancels
                  ? `⚡ ADD ROWS — ANNIHILATE ${elim.cancels.toUpperCase()}`
                  : 'ADD ROWS (MATCH OPPOSITES FIRST)'
              }
            </button>
          </div>
        `;
      } else {
        // SUBSTITUTION MODE
        const iso = c.isolated;
        const canDivA = equationGcd(c.eqA) % 2 === 0;
        const canDivB = equationGcd(c.eqB) % 2 === 0;
        const surgeRowA = c.surgeWarning && c.surgeTargetRow === 'A';
        const surgeRowB = c.surgeWarning && c.surgeTargetRow === 'B';

        const renderSubRow = (row: 'A' | 'B', eq: LinearEquation, canDiv: boolean, surge: boolean) => {
          const isSource = iso && iso.sourceRow === row;
          const isTarget = iso && iso.sourceRow !== row;

          let eqContent = '';
          if (isSource && iso) {
            eqContent = `
              <span class="eq-var">${iso.variable}</span>
              <span class="eq-op">=</span>
              <button class="expr-badge ${this.selectedBadgeActive ? 'badge-armed' : ''}" id="expr-badge-drag" title="Drag into the other row's ${iso.variable} slot, or click then tap the slot">
                ${iso.exprText}
              </button>
            `;
          } else if (isTarget && iso) {
            eqContent = this.renderEquationWithSlot(eq, row, iso.variable);
          } else {
            eqContent = this.renderEquationWithSlot(eq, row, null);
          }

          return `
            <div class="eq-bay ${surge ? 'row-surge-alert' : ''} ${isTarget ? 'row-drop-target' : ''}">
              <div class="eq-bay-header">
                <span class="row-tag">LOCK ${row}</span>
                <span class="eq-orig">${isSource ? 'ISOLATED EXPRESSION — DRAG OR TAP' : isTarget && iso ? `DROP INTO [${iso.variable}] SLOT` : 'Choose variable to isolate'}</span>
                ${canDiv ? `<button class="mini-valve-btn" data-div2="${row}" title="Relieve voltage surge (÷2)">÷2</button>` : ''}
              </div>
              <div class="eq-nixie-readout sub-readout">
                ${eqContent}
              </div>
              <div class="mult-rail">
                <span class="rail-label">ISOLATE:</span>
                <button class="mult-btn ${isSource && iso?.variable === 'x' ? 'active' : ''}" data-iso-row="${row}" data-iso-var="x">ISOLATE x</button>
                <button class="mult-btn ${isSource && iso?.variable === 'y' ? 'active' : ''}" data-iso-row="${row}" data-iso-var="y">ISOLATE y</button>
              </div>
            </div>
          `;
        };

        consoleBodyHtml = `
          <div class="cipher-rows">
            ${renderSubRow('A', c.eqA, canDivA, surgeRowA)}
            ${renderSubRow('B', c.eqB, canDivB, surgeRowB)}
          </div>
          <div class="sub-hint-strip">
            ${
              iso
                ? `Drag <strong>${iso.exprText}</strong> into Lock ${iso.sourceRow === 'A' ? 'B' : 'A'}'s glowing <strong>${iso.variable}</strong> slot — or simply tap the glowing <strong>${iso.variable}</strong> slot.`
                : 'Select ISOLATE x or ISOLATE y on a row with a clean unit coefficient (or switch to Elimination).'
            }
          </div>
        `;
      }
    } else if (c.phase === 'solve_first' && c.reduced) {
      const targetVar = c.reduced.variable;
      const eqStr = formatSingleVarEq(c.reduced.coeff, targetVar, c.reduced.rhs);
      const stepsHtml = c.reduced.expansionSteps
        ? `<div class="step-trail">${c.reduced.expansionSteps.map((s) => `<span>${s}</span>`).join(' → ')}</div>`
        : `<div class="step-trail">Opposite terms cancelled to 0</div>`;

      consoleBodyHtml = `
        <div class="solve-bay">
          <div class="solve-equation-card">
            <div class="solve-tag">STEP 2 · SOLVE FOR ${targetVar.toUpperCase()}</div>
            ${stepsHtml}
            <div class="solve-nixie">${eqStr}</div>
          </div>
          ${this.renderKeypadHtml(targetVar, 'LOCK TUMBLER')}
        </div>
      `;
    } else if (c.phase === 'back_sub' && c.backSub) {
      const bs = c.backSub;
      consoleBodyHtml = `
        <div class="solve-bay">
          <div class="solve-equation-card">
            <div class="solve-tag">STEP 3 · BACK-SUBSTITUTE ${bs.knownVar} = ${bs.knownVal} INTO LOCK ${bs.sourceRow}</div>
            <div class="step-trail"><span>${bs.substitutedText}</span></div>
            <div class="solve-nixie">${bs.simplifiedText}</div>
          </div>
          ${this.renderKeypadHtml(bs.targetVar, 'UNLOCK VAULT')}
        </div>
      `;
    }

    const modalOverlayHtml =
      c.screen === 'level_clear'
        ? this.renderLevelClearHtml()
        : c.screen === 'victory'
        ? this.renderVictoryHtml()
        : c.screen === 'gameover'
        ? this.renderGameOverHtml()
        : '';

    this.root.innerHTML = `
      <div class="hud-bar">
        <div class="hud-left">
          <div class="hud-pill level-pill">
            <span class="pill-label">VAULT ${lvl.roman}/${c.getSnapshot().levelCount}</span>
            <span class="pill-val">${lvl.name}</span>
          </div>
          <div class="pair-lock-pill">
            <span class="pair-slot ${c.solvedX !== null ? 'locked' : ''}">x=${c.solvedX !== null ? c.solvedX : '?'}</span>
            <span class="pair-slot ${c.solvedY !== null ? 'locked' : ''}">y=${c.solvedY !== null ? c.solvedY : '?'}</span>
          </div>
        </div>

        <div class="hud-center">
          <div class="timer-gauge">
            <div class="timer-bar-track">
              <div class="timer-bar-fill ${timerPct <= 22 ? 'timer-bar-low' : ''}" id="hud-timer-fill" style="width:${timerPct.toFixed(1)}%"></div>
            </div>
            <span class="timer-readout ${secs <= 20 ? 'timer-low' : ''}" id="hud-timer-text">${timerStr}</span>
          </div>
        </div>

        <div class="hud-right">
          <div class="hud-pill score-pill">
            <span class="pill-label">SCORE</span>
            <span class="pill-val">${c.score}</span>
          </div>
          ${c.streak > 0 ? `<div class="streak-badge">★ ×${c.streak}</div>` : ''}
          <button class="icon-btn" id="btn-mute" title="Toggle Audio">${isMuted ? '🔇' : '🔊'}</button>
          <button class="icon-btn" id="btn-help" title="How to Play">?</button>
        </div>
      </div>

      <div class="console-wrapper">
        <div class="cipher-console" id="cipher-console-panel">
          <div class="deco-corner tl"></div>
          <div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div>
          <div class="deco-corner br"></div>

          <div class="console-top-strip">
            <div class="strategy-tabs" role="tablist">
              <button class="tab-btn ${c.strategy === 'elimination' ? 'active' : ''}" id="tab-elim" ${
      c.phase !== 'reduce' ? 'disabled' : ''
    }>ELIMINATION</button>
              <button class="tab-btn ${c.strategy === 'substitution' ? 'active' : ''}" id="tab-sub" ${
      c.phase !== 'reduce' ? 'disabled' : ''
    }>SUBSTITUTION</button>
            </div>
            <div class="phase-steps">
              <span class="phase-dot ${c.phase === 'reduce' ? 'current' : 'done'}">1. REDUCE</span>
              <span class="phase-dot ${c.phase === 'solve_first' ? 'current' : c.phase === 'back_sub' || c.phase === 'unlocked' ? 'done' : ''}">2. SOLVE</span>
              <span class="phase-dot ${c.phase === 'back_sub' ? 'current' : c.phase === 'unlocked' ? 'done' : ''}">3. UNLOCK</span>
            </div>
          </div>

          <div class="status-banner status-${c.statusKind}">
            ${c.surgeWarning ? '⚡ ' : ''}${c.statusMessage}
          </div>

          ${consoleBodyHtml}
        </div>
      </div>

      ${modalOverlayHtml}
      ${this.showHelp ? this.renderHelpModalHtml() : ''}
    `;

    this.timerTextEl = this.root.querySelector('#hud-timer-text');
    this.timerFillEl = this.root.querySelector('#hud-timer-fill');
    this.panelEl = this.root.querySelector('#cipher-console-panel');
    this.bindPlayingEvents();
  }

  private renderKeypadHtml(variable: VariableName, submitLabel: string): string {
    const valText = this.ctrl.inputBuffer === '' ? '?' : this.ctrl.inputBuffer;
    return `
      <div class="keypad-box">
        <div class="answer-display">
          <span class="ans-var">${variable} =</span>
          <span class="ans-val ${this.ctrl.inputBuffer === '' ? 'placeholder' : ''}">${valText}</span>
        </div>
        <div class="keypad-grid">
          <button class="key-btn" data-key="1">1</button>
          <button class="key-btn" data-key="2">2</button>
          <button class="key-btn" data-key="3">3</button>
          <button class="key-btn" data-key="4">4</button>
          <button class="key-btn" data-key="5">5</button>
          <button class="key-btn" data-key="6">6</button>
          <button class="key-btn" data-key="7">7</button>
          <button class="key-btn" data-key="8">8</button>
          <button class="key-btn" data-key="9">9</button>
          <button class="key-btn key-sign" data-key="-">±</button>
          <button class="key-btn" data-key="0">0</button>
          <button class="key-btn key-back" data-key="BACK">⌫</button>
        </div>
        <button class="brass-btn primary-btn submit-btn" id="btn-submit-answer">${submitLabel}</button>
      </div>
    `;
  }

  private renderLevelClearHtml(): string {
    const lvl = this.ctrl.currentLevel;
    return `
      <div class="overlay-screen modal-backdrop">
        <div class="deco-card modal-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <div class="title-eyebrow">VAULT ${lvl.roman} UNLOCKED</div>
          <h2 class="modal-title">${lvl.name} CRACKED</h2>
          <div class="solution-plaque">(x, y) = (${lvl.solX}, ${lvl.solY})</div>
          <div class="modal-stats">
            <span>Vault Bonus: <strong>+${this.ctrl.lastLevelBonus}</strong></span>
            <span>Total Score: <strong>${this.ctrl.score}</strong></span>
            <span>Streak: <strong>×${this.ctrl.streak}</strong></span>
          </div>
          <button class="brass-btn primary-btn" id="btn-next-level">NEXT VAULT →</button>
        </div>
      </div>
    `;
  }

  private renderVictoryHtml(): string {
    const lvl = this.ctrl.currentLevel;
    return `
      <div class="overlay-screen modal-backdrop">
        <div class="deco-card modal-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <div class="title-eyebrow">ALL 6 CIPHER VAULTS BREACHED</div>
          <h2 class="modal-title">MASTER CRYPTANALYST</h2>
          <div class="solution-plaque">Final Lock: (${lvl.solX}, ${lvl.solY})</div>
          <div class="modal-stats">
            <span>Final Score: <strong>${this.ctrl.score}</strong></span>
            <span>Final Streak: <strong>×${this.ctrl.streak}</strong></span>
          </div>
          <button class="brass-btn primary-btn" id="btn-play-again">PLAY AGAIN</button>
        </div>
      </div>
    `;
  }

  private renderGameOverHtml(): string {
    const lvl = this.ctrl.currentLevel;
    return `
      <div class="overlay-screen modal-backdrop">
        <div class="deco-card modal-card error-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <div class="title-eyebrow">PRESSURE GAUGE DEPLETED</div>
          <h2 class="modal-title">VAULT LOCKDOWN</h2>
          <p class="modal-copy">Vault ${lvl.roman} (${lvl.name}) sealed before the pair was unlocked.</p>
          <div class="modal-actions">
            <button class="brass-btn primary-btn" id="btn-retry-level">RETRY VAULT</button>
            <button class="brass-btn secondary-btn" id="btn-restart-run">NEW RUN</button>
          </div>
        </div>
      </div>
    `;
  }

  private renderHelpModalHtml(): string {
    return `
      <div class="overlay-screen modal-backdrop" id="help-backdrop">
        <div class="deco-card help-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <h2 class="modal-title">CRYPTANALYST MANUAL</h2>
          <ul class="help-list">
            <li><strong>ELIMINATION:</strong> Choose multipliers for Lock A &amp; Lock B until either the <em>x</em>-terms or <em>y</em>-terms are exact opposites (like <code>+2y</code> and <code>-2y</code>), then pull <strong>ADD ROWS</strong> to annihilate them to zero.</li>
            <li><strong>SUBSTITUTION:</strong> Isolate <em>x</em> or <em>y</em> on one row, then drag (or tap) the glowing expression badge into the matching variable slot in the other row.</li>
            <li><strong>BACK-SUBSTITUTION:</strong> Solve the single-variable equation using the keypad or keyboard, then plug that value back in to unlock the second variable!</li>
            <li><strong>VOLTAGE SURGES:</strong> Mid-puzzle surges randomly double one row's coefficients (×2). Adapt your multiplier or pull the <code>÷2</code> relief valve! Wrong moves spark and drain time.</li>
          </ul>
          <button class="brass-btn primary-btn" id="btn-close-help">CLOSE MANUAL</button>
        </div>
      </div>
    `;
  }

  private bindTitleEvents(): void {
    this.root.querySelector('#btn-start')?.addEventListener('click', () => {
      this.ctrl.startNewRun();
    });
    this.root.querySelector('#btn-title-help')?.addEventListener('click', () => {
      VaultAudio.unlockAndStartBgm();
      VaultAudio.playClick();
      this.showHelp = true;
      this.render();
    });
    this.bindHelpClose();
  }

  private bindHelpClose(): void {
    this.root.querySelector('#btn-close-help')?.addEventListener('click', () => {
      VaultAudio.playClick();
      this.showHelp = false;
      this.render();
    });
  }

  private bindPlayingEvents(): void {
    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      VaultAudio.unlockAndStartBgm();
      VaultAudio.toggleMute();
      this.render();
    });
    this.root.querySelector('#btn-help')?.addEventListener('click', () => {
      VaultAudio.playClick();
      this.showHelp = true;
      this.render();
    });
    this.bindHelpClose();

    this.root.querySelector('#tab-elim')?.addEventListener('click', () => {
      this.ctrl.setStrategy('elimination');
    });
    this.root.querySelector('#tab-sub')?.addEventListener('click', () => {
      this.ctrl.setStrategy('substitution');
    });

    // Multipliers
    this.root.querySelectorAll<HTMLButtonElement>('[data-mult-row]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.dataset.multRow as 'A' | 'B';
        const mult = Number(btn.dataset.mult);
        this.ctrl.setMultiplier(row, mult);
      });
    });

    // Divide-by-2 relief valve
    this.root.querySelectorAll<HTMLButtonElement>('[data-div2]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.dataset.div2 as 'A' | 'B';
        this.ctrl.simplifyRowByTwo(row);
      });
    });

    // Add Rows lever
    this.root.querySelector('#btn-add-rows')?.addEventListener('click', () => {
      this.ctrl.engageAddRows();
    });

    // Isolate buttons
    this.root.querySelectorAll<HTMLButtonElement>('[data-iso-row]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const row = btn.dataset.isoRow as 'A' | 'B';
        const v = btn.dataset.isoVar as VariableName;
        this.selectedBadgeActive = false;
        this.ctrl.isolateVariable(row, v);
      });
    });

    // Draggable / tappable expression badge
    const badge = this.root.querySelector('#expr-badge-drag') as HTMLElement | null;
    if (badge && this.ctrl.isolated) {
      const exprText = this.ctrl.isolated.exprText;
      badge.addEventListener('pointerdown', (e) => {
        this.startDraggingBadge(e as PointerEvent, exprText);
      });
    }

    // Target variable slots (accept direct click/tap as well as drop!)
    this.root.querySelectorAll<HTMLButtonElement>('[data-sub-slot]').forEach((slot) => {
      slot.addEventListener('click', () => {
        const row = slot.dataset.row as 'A' | 'B';
        const v = slot.dataset.var as VariableName;
        this.selectedBadgeActive = false;
        this.ctrl.performSubstitution(row, v);
      });
    });

    // Keypad buttons
    this.root.querySelectorAll<HTMLButtonElement>('[data-key]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key || '';
        this.ctrl.pushKeypadChar(key);
      });
    });
    this.root.querySelector('#btn-submit-answer')?.addEventListener('click', () => {
      this.ctrl.submitAnswer();
    });

    // Modal CTAs
    this.root.querySelector('#btn-next-level')?.addEventListener('click', () => {
      this.ctrl.nextLevel();
    });
    this.root.querySelector('#btn-play-again')?.addEventListener('click', () => {
      this.ctrl.startNewRun();
    });
    this.root.querySelector('#btn-retry-level')?.addEventListener('click', () => {
      this.ctrl.retryLevel();
    });
    this.root.querySelector('#btn-restart-run')?.addEventListener('click', () => {
      this.ctrl.startNewRun();
    });
  }
}
