import { VaultAudio } from './audio';
import { gameEvents } from './events';
import {
  VAULT_LEVELS,
  applySubstitution,
  buildBackSubState,
  equationGcd,
  evaluateElimination,
  tryIsolateVariable,
} from './levels';
import type {
  BackSubState,
  GameScreen,
  GameStateSnapshot,
  IsolatedExpression,
  LinearEquation,
  PuzzlePhase,
  ReducedEquation,
  StrategyMode,
  VariableName,
  VaultLevel,
} from './types';

export class CipherController {
  public screen: GameScreen = 'title';
  public levelIndex = 0;
  public score = 0;
  public streak = 0;
  public paused = false;

  public timeLeft = 120;
  public timeLimit = 120;
  public strategy: StrategyMode = 'elimination';
  public phase: PuzzlePhase = 'reduce';

  public eqA: LinearEquation = { a: -2, b: 1, c: 1, preIsolated: 'y' };
  public eqB: LinearEquation = { a: 3, b: 1, c: 11 };
  public multA = 1;
  public multB = 1;

  public isolated: IsolatedExpression | null = null;
  public reduced: ReducedEquation | null = null;
  public backSub: BackSubState | null = null;

  public solvedX: number | null = null;
  public solvedY: number | null = null;

  public statusMessage = '';
  public statusKind: 'info' | 'success' | 'error' | 'surge' = 'info';
  public inputBuffer = '';

  // Voltage surge state
  public surgeTimer = 0;
  public surgeWarning = false;
  public surgeWarningTime = 0;
  public surgeTargetRow: 'A' | 'B' = 'A';
  public surgeCount = 0;
  public lastLevelBonus = 0;

  private rngSeed = 1337;

  constructor() {
    this.loadLevel(0, false);
  }

  public get currentLevel(): VaultLevel {
    return VAULT_LEVELS[this.levelIndex] || VAULT_LEVELS[0];
  }

  private nextRand(): number {
    this.rngSeed = (this.rngSeed * 1664525 + 1013904223) >>> 0;
    return this.rngSeed / 4294967296;
  }

  public startNewRun(): void {
    VaultAudio.unlockAndStartBgm();
    VaultAudio.playClunk();
    this.score = 0;
    this.streak = 0;
    this.paused = false;
    this.screen = 'playing';
    this.loadLevel(0, true);
    gameEvents.emit('state:changed');
  }

  public nextLevel(): void {
    VaultAudio.playClunk();
    if (this.levelIndex + 1 >= VAULT_LEVELS.length) {
      this.screen = 'victory';
      gameEvents.emit('state:changed');
      return;
    }
    this.screen = 'playing';
    this.loadLevel(this.levelIndex + 1, true);
    gameEvents.emit('state:changed');
  }

  public retryLevel(): void {
    VaultAudio.unlockAndStartBgm();
    VaultAudio.playClunk();
    this.streak = 0;
    this.screen = 'playing';
    this.loadLevel(this.levelIndex, true);
    gameEvents.emit('state:changed');
  }

  public loadLevel(index: number, resetMessage: boolean): void {
    this.levelIndex = Math.max(0, Math.min(index, VAULT_LEVELS.length - 1));
    const lvl = this.currentLevel;

    this.eqA = { ...lvl.eqA };
    this.eqB = { ...lvl.eqB };
    this.multA = 1;
    this.multB = 1;
    this.timeLimit = lvl.timeLimit;
    this.timeLeft = lvl.timeLimit;
    this.strategy = lvl.recommended;
    this.phase = 'reduce';
    this.reduced = null;
    this.backSub = null;
    this.solvedX = null;
    this.solvedY = null;
    this.inputBuffer = '';
    this.surgeTimer = 0;
    this.surgeWarning = false;
    this.surgeWarningTime = 0;
    this.surgeCount = 0;
    this.lastLevelBonus = 0;

    // Auto-prepare pre-isolated expression if present
    if (this.eqA.preIsolated) {
      this.isolated = tryIsolateVariable(this.eqA, 'A', this.eqA.preIsolated);
    } else if (this.eqB.preIsolated) {
      this.isolated = tryIsolateVariable(this.eqB, 'B', this.eqB.preIsolated);
    } else {
      this.isolated = null;
    }

    if (resetMessage) {
      this.statusKind = 'info';
      this.statusMessage =
        this.strategy === 'substitution'
          ? 'Drag or tap the isolated expression into the matching variable slot.'
          : 'Scale rows until x or y coefficients are exact opposites, then Add Rows.';
    }
  }

  public setStrategy(mode: StrategyMode): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce') return;
    if (this.strategy === mode) return;
    VaultAudio.playClick();
    this.strategy = mode;
    gameEvents.emit('vfx:gearSpin', mode === 'elimination' ? 1 : -1);

    if (mode === 'substitution' && !this.isolated) {
      if (this.eqA.preIsolated) {
        this.isolated = tryIsolateVariable(this.eqA, 'A', this.eqA.preIsolated);
      } else if (this.eqB.preIsolated) {
        this.isolated = tryIsolateVariable(this.eqB, 'B', this.eqB.preIsolated);
      }
    }

    this.statusKind = 'info';
    this.statusMessage =
      mode === 'substitution'
        ? 'Isolate a variable (or use the badge) and place it into the other row.'
        : 'Choose multipliers so x or y coefficients cancel to 0, then Add Rows.';
    gameEvents.emit('state:changed');
  }

  public setMultiplier(row: 'A' | 'B', mult: number): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce' || this.strategy !== 'elimination') {
      return;
    }
    if (mult === 0) return;
    VaultAudio.playClunk();
    if (row === 'A') this.multA = mult;
    else this.multB = mult;
    gameEvents.emit('vfx:gearSpin', mult > 0 ? 1 : -1);

    const check = evaluateElimination(this.eqA, this.multA, this.eqB, this.multB);
    if (check.cancels) {
      this.statusKind = 'success';
      this.statusMessage = `Opposite ${check.cancels}-terms aligned! Pull ADD ROWS to annihilate ${check.cancels}.`;
    } else {
      this.statusKind = 'info';
      this.statusMessage = 'Match opposite x- or y-coefficients across Row A and Row B.';
    }
    gameEvents.emit('state:changed');
  }

  public simplifyRowByTwo(row: 'A' | 'B'): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce') return;
    const eq = row === 'A' ? this.eqA : this.eqB;
    if (equationGcd(eq) % 2 !== 0) return;
    VaultAudio.playClunk();
    eq.a /= 2;
    eq.b /= 2;
    eq.c /= 2;
    if (this.isolated && this.isolated.sourceRow === row) {
      this.isolated = tryIsolateVariable(eq, row, this.isolated.variable);
    }
    gameEvents.emit('vfx:gearSpin', -1);
    this.statusKind = 'info';
    this.statusMessage = `Row ${row} relieved (÷2). Coefficients stabilized.`;
    gameEvents.emit('state:changed');
  }

  public engageAddRows(): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce' || this.strategy !== 'elimination') {
      return;
    }
    const { cancels, reduced } = evaluateElimination(this.eqA, this.multA, this.eqB, this.multB);
    if (!cancels || !reduced) {
      this.applyPenalty(8, 'Misaligned multipliers! Neither x nor y cancels to 0 (-8s).');
      return;
    }

    VaultAudio.playAnnihilate();
    this.reduced = reduced;
    this.phase = 'solve_first';
    this.surgeWarning = false;
    this.inputBuffer = '';
    this.statusKind = 'success';
    this.statusMessage = `${cancels.toUpperCase()}-TERMS ANNIHILATED! Solve for ${reduced.variable}.`;
    gameEvents.emit('vfx:annihilate', cancels);
    gameEvents.emit('state:changed');
  }

  public isolateVariable(row: 'A' | 'B', variable: VariableName): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce' || this.strategy !== 'substitution') {
      return;
    }
    const eq = row === 'A' ? this.eqA : this.eqB;
    const iso = tryIsolateVariable(eq, row, variable);
    if (!iso) {
      this.applyPenalty(
        5,
        `Cannot cleanly isolate ${variable} in Row ${row} without fractions! Try another variable or Elimination (-5s).`
      );
      return;
    }
    VaultAudio.playClunk();
    this.isolated = iso;
    gameEvents.emit('vfx:gearSpin', 1);
    this.statusKind = 'success';
    this.statusMessage = `Isolated ${iso.variable} = ${iso.exprText}. Drag or tap the badge into Row ${
      row === 'A' ? 'B' : 'A'
    }'s ${iso.variable} slot!`;
    gameEvents.emit('state:changed');
  }

  public performSubstitution(targetRow: 'A' | 'B', targetVar: VariableName): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce' || this.strategy !== 'substitution') {
      return;
    }
    if (!this.isolated) {
      this.applyPenalty(4, 'Isolate a variable first before substituting (-4s).');
      return;
    }
    if (targetRow === this.isolated.sourceRow) {
      this.applyPenalty(5, 'Substitute into the OTHER equation row, not the same one (-5s).');
      return;
    }
    if (targetVar !== this.isolated.variable) {
      this.applyPenalty(
        6,
        `Slot mismatch! Place ${this.isolated.variable}'s expression into the ${this.isolated.variable} slot (-6s).`
      );
      return;
    }

    const targetEq = targetRow === 'A' ? this.eqA : this.eqB;
    const reduced = applySubstitution(this.isolated, targetEq);
    VaultAudio.playAnnihilate();
    this.reduced = reduced;
    this.phase = 'solve_first';
    this.surgeWarning = false;
    this.inputBuffer = '';
    this.statusKind = 'success';
    this.statusMessage = `Substituted ${this.isolated.variable} = (${this.isolated.exprText})! Solve for ${reduced.variable}.`;
    gameEvents.emit('vfx:annihilate', this.isolated.variable);
    gameEvents.emit('state:changed');
  }

  public pushKeypadChar(ch: string): void {
    if (this.screen !== 'playing' || (this.phase !== 'solve_first' && this.phase !== 'back_sub')) {
      return;
    }
    VaultAudio.playClick();
    if (ch === 'BACK') {
      this.inputBuffer = this.inputBuffer.slice(0, -1);
    } else if (ch === 'CLEAR') {
      this.inputBuffer = '';
    } else if (ch === '-') {
      if (this.inputBuffer.startsWith('-')) {
        this.inputBuffer = this.inputBuffer.slice(1);
      } else if (this.inputBuffer.length < 4) {
        this.inputBuffer = '-' + this.inputBuffer;
      }
    } else if (/^[0-9]$/.test(ch)) {
      if (this.inputBuffer.length < 4) {
        this.inputBuffer += ch;
      }
    }
    gameEvents.emit('state:changed');
  }

  public submitAnswer(): void {
    if (this.screen !== 'playing') return;
    if (this.phase !== 'solve_first' && this.phase !== 'back_sub') return;

    const trimmed = this.inputBuffer.trim();
    if (trimmed === '' || trimmed === '-') {
      this.applyPenalty(3, 'Enter a number on the brass keypad first (-3s).');
      return;
    }
    const val = Number.parseInt(trimmed, 10);
    if (Number.isNaN(val)) return;

    const lvl = this.currentLevel;

    if (this.phase === 'solve_first' && this.reduced) {
      const expected = this.reduced.variable === 'x' ? lvl.solX : lvl.solY;
      if (val !== expected) {
        this.applyPenalty(6, `Incorrect value for ${this.reduced.variable}! Check the division (-6s).`);
        this.inputBuffer = '';
        return;
      }

      // First variable solved!
      if (this.reduced.variable === 'x') this.solvedX = val;
      else this.solvedY = val;

      VaultAudio.playTumbler();
      gameEvents.emit('vfx:tumblerLock');

      // Use original level equations (cleanest numbers) for back-substitution
      this.backSub = buildBackSubState(lvl.eqA, lvl.eqB, this.reduced.variable, val);
      this.phase = 'back_sub';
      this.inputBuffer = '';
      this.statusKind = 'success';
      this.statusMessage = `Tumbler locked: ${this.reduced.variable} = ${val}! Back-substitute to find ${this.backSub.targetVar}.`;
      gameEvents.emit('state:changed');
      return;
    }

    if (this.phase === 'back_sub' && this.backSub) {
      const expected = this.backSub.targetVar === 'x' ? lvl.solX : lvl.solY;
      if (val !== expected) {
        this.applyPenalty(6, `Incorrect value for ${this.backSub.targetVar}! Recheck back-substitution (-6s).`);
        this.inputBuffer = '';
        return;
      }

      if (this.backSub.targetVar === 'x') this.solvedX = val;
      else this.solvedY = val;

      // VAULT UNLOCKED!
      this.phase = 'unlocked';
      this.streak += 1;
      const timeBonus = Math.round(this.timeLeft * 10);
      const streakBonus = this.streak * 150;
      const basePts = 500 + this.levelIndex * 150;
      this.lastLevelBonus = basePts + timeBonus + streakBonus;
      this.score += this.lastLevelBonus;

      VaultAudio.playUnlock();
      gameEvents.emit('vfx:vaultUnlock');

      if (this.levelIndex + 1 >= VAULT_LEVELS.length) {
        this.screen = 'victory';
      } else {
        this.screen = 'level_clear';
      }
      this.statusKind = 'success';
      this.statusMessage = `VAULT CRACKED! Solution (${lvl.solX}, ${lvl.solY}) verified.`;
      gameEvents.emit('state:changed');
    }
  }

  public triggerVoltageSurgeNow(): void {
    if (this.screen !== 'playing' || this.phase !== 'reduce') return;
    if (this.surgeWarning) return;
    this.surgeTargetRow = this.nextRand() < 0.5 ? 'A' : 'B';
    // Avoid exceeding huge coefficients (> 24)
    const targetEq = this.surgeTargetRow === 'A' ? this.eqA : this.eqB;
    if (Math.max(Math.abs(targetEq.a), Math.abs(targetEq.b), Math.abs(targetEq.c)) > 24) {
      this.surgeTargetRow = this.surgeTargetRow === 'A' ? 'B' : 'A';
    }
    this.surgeWarning = true;
    this.surgeWarningTime = 2.0;
    VaultAudio.playSurge();
    this.statusKind = 'surge';
    this.statusMessage = `⚡ VOLTAGE SURGE DETECTED! Row ${this.surgeTargetRow} coefficients about to double!`;
    gameEvents.emit('vfx:surgeWarning', this.surgeTargetRow);
    gameEvents.emit('state:changed');
  }

  private executeVoltageSurge(): void {
    const row = this.surgeTargetRow;
    const eq = row === 'A' ? this.eqA : this.eqB;
    // Double only if within safe integer range
    if (Math.max(Math.abs(eq.a), Math.abs(eq.b), Math.abs(eq.c)) <= 32) {
      eq.a *= 2;
      eq.b *= 2;
      eq.c *= 2;
      eq.preIsolated = undefined;
    }
    if (this.isolated && this.isolated.sourceRow === row) {
      // Re-evaluate isolation (still valid because dividing by 2*denom cancels the 2!)
      this.isolated = tryIsolateVariable(eq, row, this.isolated.variable);
    }
    this.surgeWarning = false;
    this.surgeCount += 1;
    this.statusKind = 'surge';
    this.statusMessage = `⚡ SURGE HIT! Row ${row} doubled (×2) — adapt multipliers or pull ÷2 valve!`;
    gameEvents.emit('vfx:surgeStrike', row);
    gameEvents.emit('state:changed');
  }

  private applyPenalty(seconds: number, message: string): void {
    VaultAudio.playZap();
    this.timeLeft = Math.max(0, this.timeLeft - seconds);
    this.streak = 0;
    this.statusKind = 'error';
    this.statusMessage = message;
    gameEvents.emit('vfx:error', message);

    if (this.timeLeft <= 0) {
      this.screen = 'gameover';
      this.statusMessage = 'VAULT LOCKDOWN! Pressure gauge depleted.';
    }
    gameEvents.emit('state:changed');
  }

  public step(dt: number): void {
    if (this.paused || this.screen !== 'playing') return;

    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (this.timeLeft <= 0) {
      VaultAudio.playZap();
      this.screen = 'gameover';
      this.statusKind = 'error';
      this.statusMessage = 'VAULT LOCKDOWN! Pressure gauge depleted.';
      gameEvents.emit('vfx:error');
      gameEvents.emit('state:changed');
      return;
    }

    // Voltage surge scheduling in Phase 1
    const interval = this.currentLevel.surgeInterval;
    if (interval > 0 && this.phase === 'reduce') {
      if (this.surgeWarning) {
        this.surgeWarningTime -= dt;
        if (this.surgeWarningTime <= 0) {
          this.executeVoltageSurge();
        }
      } else {
        this.surgeTimer += dt;
        if (this.surgeTimer >= interval) {
          this.surgeTimer = 0;
          this.triggerVoltageSurgeNow();
        }
      }
    }
  }

  public getSnapshot(): GameStateSnapshot {
    const lvl = this.currentLevel;
    return {
      screen: this.screen,
      levelIndex: this.levelIndex,
      levelCount: VAULT_LEVELS.length,
      levelName: `${lvl.roman} · ${lvl.name}`,
      score: this.score,
      streak: this.streak,
      lives: this.timeLeft > 0 ? 1 : 0,
      timeLeft: Number(this.timeLeft.toFixed(2)),
      timeLimit: this.timeLimit,
      strategy: this.strategy,
      phase: this.phase,
      eqA: { ...this.eqA },
      eqB: { ...this.eqB },
      multA: this.multA,
      multB: this.multB,
      solvedX: this.solvedX,
      solvedY: this.solvedY,
      surgeWarning: this.surgeWarning,
      surgeCount: this.surgeCount,
      player: {
        x: this.solvedX ?? 0,
        y: this.solvedY ?? 0,
        phase: this.phase,
        strategy: this.strategy,
      },
    };
  }
}
