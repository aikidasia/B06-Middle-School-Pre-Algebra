import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { LEVELS, formatUnitLabel, formatUnits } from './levels';
import type { ReactorAudio } from './audio';
import type { ReactorScene } from './scenes/ReactorScene';
import type { LevelConfig, ReactorTelemetry, SaveData } from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 0,
  currentLevel: 0,
  score: 0,
  highScore: 0,
};

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing HUD element #${id}`);
  return node as T;
}

export class HudController {
  private scene: ReactorScene;
  private audio: ReactorAudio;
  private save: SaveData = { ...DEFAULT_SAVE };
  private unsubscribeAutoSave?: () => void;

  // DOM references
  private hudRoot = el<HTMLDivElement>('hud-root');
  private overlayTitle = el<HTMLDivElement>('overlay-title');
  private overlayComplete = el<HTMLDivElement>('overlay-complete');
  private overlayHelp = el<HTMLDivElement>('overlay-help');
  private overlayVictory = el<HTMLDivElement>('overlay-victory');

  private sectorNum = el<HTMLSpanElement>('hud-sector-num');
  private sectorCat = el<HTMLSpanElement>('hud-sector-cat');
  private exprText = el<HTMLSpanElement>('hud-expression');
  private unitPill = el<HTMLSpanElement>('hud-unit-pill');
  private scoreVal = el<HTMLSpanElement>('hud-score');
  private streakVal = el<HTMLSpanElement>('hud-streak');
  private statusStrip = el<HTMLDivElement>('hud-status');

  private lblAddPos = el<HTMLSpanElement>('lbl-add-pos');
  private lblAddNeg = el<HTMLSpanElement>('lbl-add-neg');
  private btnZeroPair = el<HTMLButtonElement>('btn-zero-pair');
  private btnExtractMode = el<HTMLButtonElement>('btn-extract-mode');
  private predictVal = el<HTMLDivElement>('hud-predict-val');
  private telPos = el<HTMLElement>('tel-pos');
  private telNeg = el<HTMLElement>('tel-neg');
  private telTip = el<HTMLSpanElement>('tel-tip');

  private btnStart = el<HTMLButtonElement>('btn-start');
  private btnContinue = el<HTMLButtonElement>('btn-continue');
  private btnMute = el<HTMLButtonElement>('btn-mute');
  private completeEq = el<HTMLDivElement>('complete-equation');
  private completeTakeaway = el<HTMLParagraphElement>('complete-takeaway');
  private helpLevelHint = el<HTMLParagraphElement>('help-level-hint');
  private victoryStats = el<HTMLParagraphElement>('victory-stats');

  constructor(scene: ReactorScene, audio: ReactorAudio) {
    this.scene = scene;
    this.audio = audio;

    this.bindButtons();
    this.bindSceneEvents();
    this.bindKeyboard();
    this.updatePointerCopy();
    void this.hydrateSave();
  }

  private async hydrateSave(): Promise<void> {
    const raw = await loadState<Partial<SaveData>>('save_slot_1', DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      const unlocked = Number.isFinite(raw.unlockedLevel) ? Math.max(0, Math.min(LEVELS.length - 1, raw.unlockedLevel!)) : 0;
      const cur = Number.isFinite(raw.currentLevel) ? Math.max(0, Math.min(LEVELS.length - 1, raw.currentLevel!)) : 0;
      this.save = {
        schemaVersion: 1,
        unlockedLevel: unlocked,
        currentLevel: cur,
        score: Number.isFinite(raw.score) ? raw.score! : 0,
        highScore: Number.isFinite(raw.highScore) ? raw.highScore! : 0,
      };
    }

    if (this.save.currentLevel > 0) {
      this.btnContinue.textContent = `Continue Sector ${this.save.currentLevel + 1}`;
      this.btnContinue.classList.remove('hidden');
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        save_slot_1: this.save,
        high_score: this.save.highScore,
      }),
      { intervalMs: 12000 }
    );
  }

  private updatePointerCopy(): void {
    const isTouch =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    this.telTip.textContent = isTouch
      ? 'Tip: Drag opposite ions together to cancel, or tap Extract Mode to pull ions out.'
      : 'Tip: Drag opposite ions together to cancel, or drag to the right port to extract.';
  }

  private bindButtons(): void {
    this.btnStart.addEventListener('click', () => {
      this.startAt(0);
    });

    this.btnContinue.addEventListener('click', () => {
      this.startAt(this.save.currentLevel);
    });

    el<HTMLButtonElement>('btn-add-pos').addEventListener('click', () => {
      this.scene.addIon(1);
    });

    el<HTMLButtonElement>('btn-add-neg').addEventListener('click', () => {
      this.scene.addIon(-1);
    });

    this.btnZeroPair.addEventListener('click', () => {
      this.scene.spawnZeroPair();
    });

    el<HTMLButtonElement>('btn-annihilate').addEventListener('click', () => {
      this.scene.annihilateAllPairs();
    });

    this.btnExtractMode.addEventListener('click', () => {
      this.scene.toggleExtractMode();
    });

    el<HTMLButtonElement>('btn-pred-down').addEventListener('click', () => {
      this.scene.adjustPrediction(-1);
    });

    el<HTMLButtonElement>('btn-pred-up').addEventListener('click', () => {
      this.scene.adjustPrediction(1);
    });

    el<HTMLButtonElement>('btn-stabilize').addEventListener('click', () => {
      this.scene.attemptStabilize();
    });

    el<HTMLButtonElement>('btn-reset').addEventListener('click', () => {
      this.scene.resetLevel();
    });

    el<HTMLButtonElement>('btn-hint').addEventListener('click', () => {
      this.audio.play('click');
      const lvl = this.scene.getCurrentLevel();
      this.helpLevelHint.textContent = `Sector ${lvl.id} Hint: ${lvl.hint}`;
      this.overlayHelp.classList.remove('hidden');
    });

    el<HTMLButtonElement>('btn-close-help').addEventListener('click', () => {
      this.audio.play('click');
      this.overlayHelp.classList.add('hidden');
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    el<HTMLButtonElement>('btn-next-level').addEventListener('click', () => {
      this.overlayComplete.classList.add('hidden');
      this.scene.nextLevel();
    });

    el<HTMLButtonElement>('btn-play-again').addEventListener('click', () => {
      this.overlayVictory.classList.add('hidden');
      this.startAt(0);
    });
  }

  public startAt(levelIdx: number): void {
    this.overlayTitle.classList.add('hidden');
    this.overlayComplete.classList.add('hidden');
    this.overlayVictory.classList.add('hidden');
    this.overlayHelp.classList.add('hidden');
    this.hudRoot.classList.remove('hidden');
    this.scene.startShift(levelIdx);
  }

  private bindSceneEvents(): void {
    this.scene.bus.on('level-loaded', (lvl: LevelConfig, idx: number) => {
      this.sectorNum.textContent = `SECTOR ${idx + 1}/${LEVELS.length}`;
      this.sectorCat.textContent = lvl.category;
      this.exprText.textContent = lvl.expression;
      const uLbl = formatUnitLabel(lvl.unit);
      this.unitPill.textContent = `1 chip = ${uLbl}`;
      this.lblAddPos.textContent = `Add +${uLbl}`;
      this.lblAddNeg.textContent = `Add −${uLbl}`;
      this.btnZeroPair.classList.toggle('pulse-hint', Boolean(lvl.highlightZeroPair));
    });

    this.scene.bus.on('status', (msg: string, tone: 'info' | 'warn' | 'ok') => {
      this.statusStrip.textContent = msg;
      this.statusStrip.classList.remove('warn', 'ok');
      if (tone === 'warn') this.statusStrip.classList.add('warn');
      else if (tone === 'ok') this.statusStrip.classList.add('ok');
    });

    this.scene.bus.on('telemetry', (t: ReactorTelemetry) => {
      const lvl = this.scene.getCurrentLevel();
      this.scoreVal.textContent = String(t.score);
      this.streakVal.textContent = String(t.streak);
      this.telPos.textContent = `${t.posCount} (+)`;
      this.telNeg.textContent = `${t.negCount} (−)`;

      // Prediction readout
      this.predictVal.textContent = formatUnits(t.predictedUnits, lvl.unit, true);
      this.predictVal.classList.remove('pos', 'neg');
      if (t.predictedUnits > 0) this.predictVal.classList.add('pos');
      else if (t.predictedUnits < 0) this.predictVal.classList.add('neg');

      // Extract mode toggle visual
      const isExtract = t.mode === 'extract';
      this.btnExtractMode.classList.toggle('active', isExtract);
      this.btnExtractMode.textContent = isExtract ? '⚡ Extract: ON' : '⚡ Extract: OFF';

      // Sync mute icon
      this.btnMute.textContent = this.audio.isMuted() ? '🔇' : '🔊';
    });

    this.scene.bus.on('level-complete', (lvl: LevelConfig, t: ReactorTelemetry) => {
      this.completeEq.textContent = `${lvl.expression} = ${formatUnits(lvl.targetUnits, lvl.unit, true)}`;
      this.completeTakeaway.textContent = lvl.takeaway;
      const nextBtn = el<HTMLButtonElement>('btn-next-level');
      nextBtn.textContent = t.levelIndex + 1 < LEVELS.length ? 'Next Sector →' : 'View Summary →';
      this.overlayComplete.classList.remove('hidden');

      const nextIdx = Math.min(LEVELS.length - 1, t.levelIndex + 1);
      this.save = {
        schemaVersion: 1,
        unlockedLevel: Math.max(this.save.unlockedLevel, nextIdx),
        currentLevel: nextIdx,
        score: t.score,
        highScore: Math.max(this.save.highScore, t.score),
      };
      void saveState('save_slot_1', this.save);
    });

    this.scene.bus.on('victory', (t: ReactorTelemetry) => {
      const acc = t.attempts > 0 ? Math.round((t.correctCount / t.attempts) * 100) : 100;
      this.victoryStats.textContent = `Final Score: ${t.score}  ·  Accuracy: ${acc}%`;
      this.hudRoot.classList.add('hidden');
      this.overlayVictory.classList.remove('hidden');
      this.save = {
        ...this.save,
        currentLevel: 0,
        highScore: Math.max(this.save.highScore, t.score),
      };
      void saveState('save_slot_1', this.save);
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e: KeyboardEvent) => {
      if (this.scene.getScreen() === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.startAt(0);
        }
        return;
      }

      if (!this.overlayHelp.classList.contains('hidden')) {
        if (e.key === 'Escape') this.overlayHelp.classList.add('hidden');
        return;
      }

      if (this.scene.getScreen() === 'level_complete') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.overlayComplete.classList.add('hidden');
          this.scene.nextLevel();
        }
        return;
      }

      if (this.scene.getScreen() !== 'playing') return;

      switch (e.key) {
        case '+':
        case '=':
          this.scene.addIon(1);
          break;
        case '-':
        case '_':
          this.scene.addIon(-1);
          break;
        case 'z':
        case 'Z':
          this.scene.spawnZeroPair();
          break;
        case 'a':
        case 'A':
          this.scene.annihilateAllPairs();
          break;
        case 'e':
        case 'E':
          this.scene.toggleExtractMode();
          break;
        case 'ArrowUp':
        case 'ArrowRight':
          e.preventDefault();
          this.scene.adjustPrediction(1);
          break;
        case 'ArrowDown':
        case 'ArrowLeft':
          e.preventDefault();
          this.scene.adjustPrediction(-1);
          break;
        case 'Enter':
          e.preventDefault();
          this.scene.attemptStabilize();
          break;
        case 'r':
        case 'R':
          this.scene.resetLevel();
          break;
        case 'm':
        case 'M': {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? '🔇' : '🔊';
          break;
        }
      }
    });
  }

  public dispose(): void {
    this.unsubscribeAutoSave?.();
  }
}
