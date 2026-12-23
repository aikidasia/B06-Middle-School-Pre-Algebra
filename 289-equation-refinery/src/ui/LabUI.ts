import type EventEmitter from 'eventemitter3';
import type { LabAudio } from '../audio';
import {
  LEVELS,
  applyBalanceOp,
  buildEquationFromSpec,
  cloneEquation,
  combineAllLikeTerms,
  combineTwoNodes,
  distributeGroup,
  distributeNextGroup,
  evaluateEquation,
  formatEquation,
  formatNode,
  generateEndlessLevel,
  getSmartValves,
} from '../math/equations';
import type {
  BalanceOp,
  EquationState,
  GameRuntimeState,
  LevelSpec,
  Side,
  SolutionType,
} from '../types';

const PIPE_SYMBOLS = [
  { glyph: '⬡', name: 'HEX', color: '#22d3ee' },
  { glyph: '◆', name: 'DIAMOND', color: '#fbbf24' },
  { glyph: '⚙', name: 'GEAR', color: '#34d399' },
  { glyph: '▲', name: 'DELTA', color: '#c084fc' },
];

export class LabUI {
  private root: HTMLElement;
  private vignette: HTMLElement;
  private bus: EventEmitter;
  private audio: LabAudio;

  public state: GameRuntimeState;
  private currentSpec: LevelSpec;
  private eq: EquationState;
  private history: EquationState[] = [];
  private selectedTerm: { side: Side; id: string } | null = null;
  private feedbackText = '';
  private feedbackTone: 'neutral' | 'good' | 'warn' | 'error' = 'neutral';
  private showHelp = false;
  private isCoarsePointer = false;
  private flashTimer: number | null = null;
  private flashMode: '' | 'flash-good' | 'flash-bad' = '';

  constructor(root: HTMLElement, vignette: HTMLElement, bus: EventEmitter, audio: LabAudio) {
    this.root = root;
    this.vignette = vignette;
    this.bus = bus;
    this.audio = audio;
    this.isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    this.currentSpec = LEVELS[0];
    this.eq = buildEquationFromSpec(this.currentSpec);

    const ev = evaluateEquation(this.eq);
    this.state = {
      screen: 'title',
      score: 0,
      lives: 3,
      maxLives: 3,
      levelIndex: 0,
      totalLevels: LEVELS.length,
      streak: 0,
      bestStreak: 0,
      pressure: 0,
      stepsTaken: 0,
      endless: false,
      muted: this.audio.isMuted(),
      player: {
        x: 0,
        y: 0,
        equation: formatEquation(this.eq),
        solutionType: ev.solutionType,
      },
      puzzle: {
        active: false,
        targets: [0, 1, 2],
        reels: [1, 2, 3],
        locked: [false, false, false],
        timeLeft: 12,
        maxTime: 12,
        spinTimer: 0,
        spinInterval: 0.42,
      },
    };

    window.addEventListener('keydown', this.handleKeyDown);
    this.render();
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.state.screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      this.startShift(false);
      return;
    }

    if (this.state.screen === 'puzzle') {
      if (e.key === '1') this.tapPipeReel(0);
      else if (e.key === '2') this.tapPipeReel(1);
      else if (e.key === '3') this.tapPipeReel(2);
      return;
    }

    if (this.state.screen !== 'playing') return;

    const k = e.key.toLowerCase();
    if (k === 'd') this.handleDistributeNext();
    else if (k === 'c') this.handleCombineAll();
    else if (k === 'z') this.handleUndo();
    else if (k === 'r') this.handleResetEquation();
  };

  public startShift(endless = false): void {
    this.audio.unlockAndStartBgm();
    this.audio.play('valve', 0.75);

    this.state.screen = 'playing';
    this.state.score = 0;
    this.state.lives = this.state.maxLives;
    this.state.levelIndex = 0;
    this.state.streak = 0;
    this.state.pressure = 0;
    this.state.endless = endless;
    this.showHelp = false;

    this.loadLevel(0);
    this.bus.emit('state:pressure', 0);
    this.bus.emit('state:puzzle', false);
    this.render();
  }

  private loadLevel(index: number): void {
    this.state.levelIndex = index;
    this.currentSpec = this.state.endless
      ? generateEndlessLevel(index + 1)
      : LEVELS[index] ?? generateEndlessLevel(index + 1);
    this.eq = buildEquationFromSpec(this.currentSpec);
    this.history = [];
    this.selectedTerm = null;
    this.state.stepsTaken = 0;
    this.setFeedback(this.currentSpec.hint, 'neutral');
    this.syncPlayerState();
  }

  private syncPlayerState(): void {
    const ev = evaluateEquation(this.eq);
    this.state.player.equation = formatEquation(this.eq);
    this.state.player.solutionType = ev.solutionType;
  }

  private setFeedback(text: string, tone: 'neutral' | 'good' | 'warn' | 'error'): void {
    this.feedbackText = text;
    this.feedbackTone = tone;
  }

  private triggerChamberFlash(mode: 'flash-good' | 'flash-bad'): void {
    this.flashMode = mode;
    if (this.flashTimer !== null) window.clearTimeout(this.flashTimer);
    this.flashTimer = window.setTimeout(() => {
      this.flashMode = '';
      this.render();
    }, 340);
  }

  private pushHistory(): void {
    this.history.push(cloneEquation(this.eq));
    if (this.history.length > 25) this.history.shift();
  }

  private handleTermClick(side: Side, id: string): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();

    const node = this.eq[side].find((n) => n.id === id);
    if (!node) return;

    // Clicking a parenthesized group immediately distributes it!
    if (node.kind === 'group') {
      const res = distributeGroup(this.eq, side, id);
      if (res) {
        this.pushHistory();
        this.eq = res.next;
        this.selectedTerm = null;
        this.state.stepsTaken++;
        this.syncPlayerState();
        this.audio.play('distribute');
        this.bus.emit('fx:distribute');
        this.setFeedback(`Distributed: ${res.expandedText}`, 'good');
        this.render();
      }
      return;
    }

    // Otherwise select for combining two like terms on the same side
    if (!this.selectedTerm) {
      this.selectedTerm = { side, id };
      this.audio.play('pipe_click', 0.55);
      const actionVerb = this.isCoarsePointer ? 'Tap' : 'Click';
      this.setFeedback(`${actionVerb} another matching term in the ${side} chamber to combine.`, 'neutral');
      this.render();
      return;
    }

    if (this.selectedTerm.side === side && this.selectedTerm.id === id) {
      this.selectedTerm = null;
      this.render();
      return;
    }

    if (this.selectedTerm.side === side) {
      const res = combineTwoNodes(this.eq, side, this.selectedTerm.id, id);
      if (res) {
        this.pushHistory();
        this.eq = res.next;
        this.selectedTerm = null;
        this.state.stepsTaken++;
        this.syncPlayerState();
        this.audio.play('combine');
        this.bus.emit('fx:combine');
        this.setFeedback(`Combined: ${res.summary}`, 'good');
        this.render();
        return;
      } else {
        this.selectedTerm = { side, id };
        this.setFeedback('Only like terms (variable + variable, or constant + constant) can combine!', 'warn');
        this.render();
        return;
      }
    }

    // Clicked a term on the other side: switch selection
    this.selectedTerm = { side, id };
    this.audio.play('pipe_click', 0.5);
    this.render();
  }

  private handleDistributeNext(): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    const res = distributeNextGroup(this.eq);
    if (!res) return;

    this.pushHistory();
    this.eq = res.next;
    this.selectedTerm = null;
    this.state.stepsTaken++;
    this.syncPlayerState();
    this.audio.play('distribute');
    this.bus.emit('fx:distribute');
    this.setFeedback(`Distributed: ${res.expandedText}`, 'good');
    this.render();
  }

  private handleCombineAll(): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    const res = combineAllLikeTerms(this.eq);
    if (!res) return;

    this.pushHistory();
    this.eq = res.next;
    this.selectedTerm = null;
    this.state.stepsTaken++;
    this.syncPlayerState();
    this.audio.play('combine');
    this.bus.emit('fx:combine');
    this.setFeedback(res.summary, 'good');
    this.render();
  }

  private handleBalanceValve(op: BalanceOp): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();

    const res = applyBalanceOp(this.eq, op);
    if (!res) {
      this.setFeedback('Cannot divide evenly — clear constants or combine terms first!', 'warn');
      this.audio.play('error', 0.5);
      this.render();
      return;
    }

    this.pushHistory();
    this.eq = res.next;
    this.selectedTerm = null;
    this.state.stepsTaken++;
    this.syncPlayerState();
    this.audio.play('valve');
    this.bus.emit('fx:valve');
    this.setFeedback(res.summary, 'good');
    this.render();
  }

  private handleUndo(): void {
    if (this.state.screen !== 'playing' || this.history.length === 0) return;
    this.audio.unlockAndStartBgm();
    const prev = this.history.pop();
    if (prev) {
      this.eq = prev;
      this.selectedTerm = null;
      this.syncPlayerState();
      this.audio.play('pipe_click', 0.65);
      this.setFeedback('Reverted previous step.', 'neutral');
      this.render();
    }
  }

  private handleResetEquation(): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();
    this.eq = buildEquationFromSpec(this.currentSpec);
    this.history = [];
    this.selectedTerm = null;
    this.syncPlayerState();
    this.audio.play('valve', 0.6);
    this.setFeedback('Chambers reset to initial equation.', 'neutral');
    this.render();
  }

  private handleRoute(choice: SolutionType): void {
    if (this.state.screen !== 'playing') return;
    this.audio.unlockAndStartBgm();

    const ev = evaluateEquation(this.eq);

    // Check if the player picked the right classification category
    if (choice === ev.solutionType) {
      // Ensure they actually simplified to verify it!
      if (choice === 'unique' && !ev.isSolvedUnique) {
        this.setFeedback('Almost! Isolate x on one side (x = value) before routing to Unique Solution.', 'warn');
        this.audio.play('pipe_click', 0.65);
        this.render();
        return;
      }
      if (choice === 'none' && !ev.isCancelledContradiction) {
        this.setFeedback('Cancel the variables from both sides first to verify the false statement (e.g. 4 = 9).', 'warn');
        this.audio.play('pipe_click', 0.65);
        this.render();
        return;
      }
      if (choice === 'infinite' && !ev.isCancelledIdentity) {
        this.setFeedback('Cancel the variables from both sides first to verify the true identity (e.g. 5 = 5).', 'warn');
        this.audio.play('pipe_click', 0.65);
        this.render();
        return;
      }

      // Valid stabilized route!
      this.state.streak++;
      this.state.bestStreak = Math.max(this.state.bestStreak, this.state.streak);
      const bonus = 150 + this.state.streak * 25;
      this.state.score += bonus;
      this.state.pressure = Math.max(0, this.state.pressure - 20);
      this.bus.emit('state:pressure', this.state.pressure);
      this.bus.emit('fx:route-success');
      this.audio.play('success');
      this.triggerChamberFlash('flash-good');

      const label =
        choice === 'unique'
          ? `Unique Solution (x = ${ev.uniqueLabel})`
          : choice === 'none'
            ? 'No Solution (Contradiction Vented)'
            : 'Infinite Solutions (Identity Looped)';
      this.setFeedback(`STABILIZED! ${label}  +${bonus} pts`, 'good');

      const nextIdx = this.state.levelIndex + 1;
      if (!this.state.endless && nextIdx >= LEVELS.length) {
        this.state.screen = 'victory';
        this.render();
        return;
      }

      this.loadLevel(nextIdx);
      this.setFeedback(`STABILIZED! ${label} (+${bonus}) — Shift ${nextIdx + 1} loaded.`, 'good');
      this.render();
      return;
    }

    // MISROUTE! Pressure spikes and triggers the Pipe-Matching Pressure-Vent Mini-Puzzle!
    this.state.streak = 0;
    this.state.pressure = Math.min(100, this.state.pressure + 45);
    this.bus.emit('state:pressure', this.state.pressure);
    this.bus.emit('fx:route-error');
    this.audio.play('error');
    this.triggerChamberFlash('flash-bad');
    this.startPipePuzzle();
  }

  public startPipePuzzle(): void {
    const targets = [
      Math.floor(Math.random() * PIPE_SYMBOLS.length),
      Math.floor(Math.random() * PIPE_SYMBOLS.length),
      Math.floor(Math.random() * PIPE_SYMBOLS.length),
    ];
    const reels = targets.map((t) => (t + 2) % PIPE_SYMBOLS.length);

    this.state.screen = 'puzzle';
    this.state.puzzle = {
      active: true,
      targets,
      reels,
      locked: [false, false, false],
      timeLeft: 12.0,
      maxTime: 12.0,
      spinTimer: 0,
      spinInterval: 0.44,
    };
    this.bus.emit('state:puzzle', true);
    this.setFeedback('MISROUTE DETECTED! Match the 3 spinning pipe symbols to vent pressure!', 'error');
    this.render();
  }

  private tapPipeReel(col: number): void {
    if (this.state.screen !== 'puzzle' || !this.state.puzzle.active) return;
    if (this.state.puzzle.locked[col]) return;

    this.audio.unlockAndStartBgm();
    const matched = this.state.puzzle.reels[col] === this.state.puzzle.targets[col];
    if (matched) {
      this.state.puzzle.locked[col] = true;
      this.audio.play('pipe_click', 0.9);
      if (this.state.puzzle.locked.every(Boolean)) {
        // Vent succeeded!
        this.state.puzzle.active = false;
        this.state.screen = 'playing';
        this.state.pressure = Math.max(10, this.state.pressure - 35);
        this.bus.emit('state:pressure', this.state.pressure);
        this.bus.emit('state:puzzle', false);
        this.audio.play('vent_clear');
        this.setFeedback('PRESSURE VENTED! Re-examine the chambers before routing.', 'good');
      }
      this.render();
    } else {
      this.audio.play('error', 0.55);
      const el = this.root.querySelector(`[data-reel="${col}"]`);
      if (el) {
        el.classList.add('miss');
        window.setTimeout(() => el.classList.remove('miss'), 220);
      }
    }
  }

  public tick(dtSec: number): void {
    // Update emergency vignette
    const alarming = this.state.pressure >= 40 || this.state.screen === 'puzzle';
    this.vignette.classList.toggle('pulsing', alarming);

    if (this.state.screen !== 'puzzle' || !this.state.puzzle.active) return;

    const p = this.state.puzzle;
    p.timeLeft = Math.max(0, p.timeLeft - dtSec);
    p.spinTimer += dtSec;

    let spun = false;
    while (p.spinTimer >= p.spinInterval) {
      p.spinTimer -= p.spinInterval;
      for (let i = 0; i < 3; i++) {
        if (!p.locked[i]) {
          p.reels[i] = (p.reels[i] + 1) % PIPE_SYMBOLS.length;
          spun = true;
        }
      }
    }

    if (p.timeLeft <= 0) {
      // Failed to vent in time!
      p.active = false;
      this.state.lives = Math.max(0, this.state.lives - 1);
      this.state.pressure = Math.min(100, this.state.pressure + 15);
      this.bus.emit('state:pressure', this.state.pressure);
      this.bus.emit('state:puzzle', false);
      this.audio.play('error');

      if (this.state.lives <= 0) {
        this.state.screen = 'gameover';
      } else {
        this.state.screen = 'playing';
        this.setFeedback('VENT FAILED! Chamber integrity damaged (−1). Check both sides carefully.', 'error');
      }
      this.render();
      return;
    }

    // Lightweight DOM update for timer bar and spinning reels
    const fill = this.root.querySelector<HTMLElement>('.vent-timer-fill');
    if (fill) {
      fill.style.width = `${(p.timeLeft / p.maxTime) * 100}%`;
    }
    const timerTxt = this.root.querySelector<HTMLElement>('.vent-timer-text');
    if (timerTxt) {
      timerTxt.textContent = `${p.timeLeft.toFixed(1)}s`;
    }
    if (spun) {
      for (let i = 0; i < 3; i++) {
        const glyphEl = this.root.querySelector<HTMLElement>(`[data-reel-glyph="${i}"]`);
        if (glyphEl && !p.locked[i]) {
          const sym = PIPE_SYMBOLS[p.reels[i]];
          glyphEl.textContent = sym.glyph;
          glyphEl.style.color = sym.color;
        }
      }
    }
  }

  public render(): void {
    const ev = evaluateEquation(this.eq);
    const valves = getSmartValves(this.eq);
    const shiftLabel = this.state.endless
      ? `ENDLESS #${this.state.levelIndex + 1}`
      : `SHIFT ${this.state.levelIndex + 1} / ${this.state.totalLevels}`;

    const renderTerms = (side: Side) => {
      const nodes = this.eq[side];
      return nodes
        .map((n, idx) => {
          const isSelected = this.selectedTerm?.side === side && this.selectedTerm.id === n.id;
          const label = formatNode(n, idx === 0);
          return `<button type="button" class="term-chip ${n.kind} ${isSelected ? 'selected' : ''}" data-side="${side}" data-id="${n.id}">${label}</button>`;
        })
        .join('');
    };

    const uniqueSub = ev.isSolvedUnique ? `x = ${ev.uniqueLabel}` : 'Isolate x = ?';
    const noneSub = ev.isCancelledContradiction ? `${ev.leftC} ≠ ${ev.rightC} (False)` : 'False (e.g. 4 = 9)';
    const infSub = ev.isCancelledIdentity ? `${ev.leftC} = ${ev.rightC} (True)` : 'Identity (e.g. 5 = 5)';

    const livesHtml = Array.from({ length: this.state.maxLives }, (_, i) =>
      `<span class="life-cell ${i >= this.state.lives ? 'lost' : ''}" title="Chamber Integrity"></span>`
    ).join('');

    const valveButtonsHtml =
      valves.length > 0
        ? valves
            .map((v, i) => {
              const cls = v.kind === 'divide' ? 'div-valve' : v.kind === 'addConst' ? 'const-valve' : '';
              return `<button type="button" class="lab-btn valve ${cls}" data-valve-idx="${i}">${v.label} BOTH</button>`;
            })
            .join('')
        : `<span style="font-size:13px;color:var(--text-dim);">Distribute parentheses first to unlock Dual-Chamber Valves.</span>`;

    const p = this.state.puzzle;
    const puzzleModalHtml =
      this.state.screen === 'puzzle'
        ? `
      <div class="full-modal" id="puzzle-modal">
        <div class="modal-card danger-card">
          <div class="title-kicker" style="color:#fecaca;border-color:#ef4444;background:rgba(239,68,68,0.2);">CRITICAL PRESSURE OVERLOAD</div>
          <h2 style="margin:0;font-size:24px;letter-spacing:0.04em;color:#fff;">MATCH PIPE SYMBOLS TO VENT</h2>
          <div style="width:100%;display:flex;align-items:center;gap:10px;">
            <div class="vent-timer-track"><div class="vent-timer-fill" style="width:${(p.timeLeft / p.maxTime) * 100}%"></div></div>
            <span class="vent-timer-text" style="font-family:'SpaceMono',monospace;font-size:15px;color:#fecaca;min-width:46px;">${p.timeLeft.toFixed(1)}s</span>
          </div>
          <div class="pipe-grid">
            ${[0, 1, 2]
              .map(
                (i) => `
              <div class="pipe-col">
                <div class="pipe-target-label">TARGET ${i + 1}</div>
                <div class="pipe-target" style="color:${PIPE_SYMBOLS[p.targets[i]].color};">${PIPE_SYMBOLS[p.targets[i]].glyph}</div>
                <button type="button" class="pipe-reel ${p.locked[i] ? 'locked' : ''}" data-reel="${i}">
                  <span data-reel-glyph="${i}" style="color:${PIPE_SYMBOLS[p.reels[i]].color};">${PIPE_SYMBOLS[p.reels[i]].glyph}</span>
                  <span class="pipe-reel-key">${p.locked[i] ? 'LOCKED' : this.isCoarsePointer ? 'TAP' : `KEY ${i + 1}`}</span>
                </button>
              </div>`
              )
              .join('')}
          </div>
          <p class="modal-desc" style="font-size:13px;">${this.isCoarsePointer ? 'Tap each spinning pipe' : 'Click each spinning pipe (or press 1, 2, 3)'} when it matches the target symbol above it!</p>
        </div>
      </div>`
        : '';

    const titleModalHtml =
      this.state.screen === 'title'
        ? `
      <div class="full-modal" id="title-modal">
        <div class="modal-card">
          <div class="title-kicker">GRADE 8 ALGEBRA CONTROL ROOM</div>
          <h1 class="game-title">EQUATION REFINERY</h1>
          <p class="modal-desc">
            Stabilize twin glowing glass chambers by distributing parentheses, combining like terms, and clearing variables with synchronized dual-chamber valves.
          </p>
          <div class="pill-legend">
            <div class="legend-item" style="border-color:rgba(52,211,153,0.5);">
              <strong style="color:var(--emerald);">x = 5</strong>
              Unique Solution
            </div>
            <div class="legend-item" style="border-color:rgba(248,113,113,0.5);">
              <strong style="color:var(--danger);">4 = 9</strong>
              No Solution Vent
            </div>
            <div class="legend-item" style="border-color:rgba(192,132,252,0.5);">
              <strong style="color:var(--violet);">5 = 5</strong>
              Infinite Loop
            </div>
          </div>
          <button type="button" class="primary-cta" id="btn-start-shift">START SHIFT</button>
        </div>
      </div>`
        : '';

    const endModalHtml =
      this.state.screen === 'gameover' || this.state.screen === 'victory'
        ? `
      <div class="full-modal" id="end-modal">
        <div class="modal-card ${this.state.screen === 'gameover' ? 'danger-card' : ''}">
          <div class="title-kicker">${this.state.screen === 'victory' ? 'REFINERY CERTIFIED' : 'CONTAINMENT BREACH'}</div>
          <h2 class="game-title" style="font-size:34px;">${this.state.screen === 'victory' ? 'ALL 12 SHIFTS STABILIZED!' : 'PRESSURE OVERLOAD'}</h2>
          <p class="modal-desc">
            Final Score: <strong style="color:var(--cyan);font-family:'SpaceMono',monospace;">${this.state.score}</strong>
            &nbsp;•&nbsp;
            Best Streak: <strong style="color:var(--amber);font-family:'SpaceMono',monospace;">${this.state.bestStreak}</strong>
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="primary-cta" id="btn-restart-shift">PLAY AGAIN</button>
            ${
              this.state.screen === 'victory'
                ? `<button type="button" class="lab-btn cyan" id="btn-endless-shift" style="min-height:52px;padding:12px 20px;font-size:16px;">ENDLESS MODE</button>`
                : ''
            }
          </div>
        </div>
      </div>`
        : '';

    const helpModalHtml = this.showHelp
      ? `
      <div class="full-modal" id="help-modal">
        <div class="modal-card">
          <div class="title-kicker">TECHNICIAN MANUAL</div>
          <h2 style="margin:0;font-size:24px;">HOW TO STABILIZE EQUATIONS</h2>
          <p class="modal-desc" style="text-align:left;">
            <strong>1. Distribute:</strong> Tap any purple group like <code>2(x + 3)</code> (or click Distribute) to expand it.<br/>
            <strong>2. Combine Like Terms:</strong> Tap two cyan <code>x</code> terms or two amber constants in the same chamber (or click Combine).<br/>
            <strong>3. Dual-Chamber Valves:</strong> Add, subtract, or divide both chambers simultaneously to isolate <code>x</code> or cancel variables.<br/>
            <strong>4. Classify &amp; Route:</strong> Send <code>x = k</code> to Unique Solution, false statements (<code>4 = 9</code>) to No-Solution Vent, and true identities (<code>5 = 5</code>) to Infinite Loop!
          </p>
          <button type="button" class="primary-cta" id="btn-close-help">RESUME SHIFT</button>
        </div>
      </div>`
      : '';

    const showGameplayUi = this.state.screen === 'playing' && !this.showHelp;

    this.root.innerHTML = showGameplayUi
      ? `
      <div class="hud-bar interactive">
        <div class="hud-group">
          <div class="hud-stat">
            <span class="hud-label">${this.currentSpec.tier}</span>
            <span class="hud-value cyan">${shiftLabel}</span>
          </div>
          <div class="hud-stat">
            <span class="hud-label">SCORE</span>
            <span class="hud-value">${this.state.score}</span>
          </div>
          <div class="hud-stat">
            <span class="hud-label">STREAK</span>
            <span class="hud-value amber">${this.state.streak}×</span>
          </div>
        </div>

        <div class="hud-group">
          <div class="pressure-box">
            <div class="pressure-header">
              <span>PRESSURE</span>
              <span style="color:${this.state.pressure >= 50 ? 'var(--danger)' : 'var(--emerald)'};">${Math.round(this.state.pressure)}%</span>
            </div>
            <div class="pressure-track">
              <div class="pressure-fill" style="width:${this.state.pressure}%"></div>
            </div>
          </div>
          <div class="hud-stat">
            <span class="hud-label">INTEGRITY</span>
            <div class="lives-row">${livesHtml}</div>
          </div>
          <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio">${this.state.muted ? '🔇' : '🔊'}</button>
          <button type="button" class="icon-btn" id="btn-help" title="How to Play">?</button>
        </div>
      </div>

      <div class="stage-wrap">
        <div class="chambers-row">
          <div class="chamber-panel left interactive ${this.flashMode}">
            <div class="chamber-header">
              <span><span class="dot"></span>LEFT CHAMBER</span>
              <span>CYAN = x &nbsp;|&nbsp; AMBER = CONST</span>
            </div>
            <div class="terms-container">${renderTerms('left')}</div>
          </div>

          <div class="equals-core">=</div>

          <div class="chamber-panel right interactive ${this.flashMode}">
            <div class="chamber-header">
              <span><span class="dot"></span>RIGHT CHAMBER</span>
              <span>BALANCE CORE</span>
            </div>
            <div class="terms-container">${renderTerms('right')}</div>
          </div>
        </div>

        <div class="feedback-banner ${this.feedbackTone}">${this.feedbackText}</div>
      </div>

      <div class="control-deck interactive">
        <div class="deck-row">
          <span class="row-tag">SIMPLIFY</span>
          <div class="btn-strip">
            <button type="button" class="lab-btn violet" id="btn-distribute" ${!ev.hasGroups ? 'disabled' : ''}>Distribute ( )</button>
            <button type="button" class="lab-btn cyan" id="btn-combine" ${!ev.canCombineLeft && !ev.canCombineRight ? 'disabled' : ''}>Combine Like Terms</button>
            <button type="button" class="lab-btn" id="btn-undo" ${this.history.length === 0 ? 'disabled' : ''}>Undo</button>
            <button type="button" class="lab-btn" id="btn-reset">Reset</button>
          </div>
        </div>

        <div class="deck-row">
          <span class="row-tag">DUAL VALVES</span>
          <div class="btn-strip">${valveButtonsHtml}</div>
        </div>

        <div class="route-row">
          <button type="button" class="route-btn unique ${ev.isSolvedUnique ? 'ready' : ''}" data-route="unique">
            <span>UNIQUE SOLUTION</span>
            <small>${uniqueSub}</small>
          </button>
          <button type="button" class="route-btn none ${ev.isCancelledContradiction ? 'ready' : ''}" data-route="none">
            <span>NO SOLUTION VENT</span>
            <small>${noneSub}</small>
          </button>
          <button type="button" class="route-btn infinite ${ev.isCancelledIdentity ? 'ready' : ''}" data-route="infinite">
            <span>INFINITE LOOP</span>
            <small>${infSub}</small>
          </button>
        </div>
      </div>
    `
      : `
      ${titleModalHtml}
      ${puzzleModalHtml}
      ${endModalHtml}
      ${helpModalHtml}
    `;

    // Bind event listeners cleanly
    this.root.querySelector('#btn-start-shift')?.addEventListener('click', () => this.startShift(false));
    this.root.querySelector('#btn-restart-shift')?.addEventListener('click', () => this.startShift(false));
    this.root.querySelector('#btn-endless-shift')?.addEventListener('click', () => this.startShift(true));

    this.root.querySelector('#btn-mute')?.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.state.muted = this.audio.toggleMute();
      this.render();
    });
    this.root.querySelector('#btn-help')?.addEventListener('click', () => {
      this.showHelp = true;
      this.render();
    });
    this.root.querySelector('#btn-close-help')?.addEventListener('click', () => {
      this.showHelp = false;
      this.render();
    });

    this.root.querySelector('#btn-distribute')?.addEventListener('click', () => this.handleDistributeNext());
    this.root.querySelector('#btn-combine')?.addEventListener('click', () => this.handleCombineAll());
    this.root.querySelector('#btn-undo')?.addEventListener('click', () => this.handleUndo());
    this.root.querySelector('#btn-reset')?.addEventListener('click', () => this.handleResetEquation());

    this.root.querySelectorAll<HTMLButtonElement>('.term-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        const side = btn.dataset.side as Side;
        const id = btn.dataset.id ?? '';
        this.handleTermClick(side, id);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-valve-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.valveIdx);
        const op = valves[idx];
        if (op) this.handleBalanceValve(op);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const route = btn.dataset.route as SolutionType;
        this.handleRoute(route);
      });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-reel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = Number(btn.dataset.reel);
        this.tapPipeReel(col);
      });
    });
  }
}
