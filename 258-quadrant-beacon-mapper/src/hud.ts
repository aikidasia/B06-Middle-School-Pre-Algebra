import type { GameScreen, GridPoint, Mission, SavedRecords, SurveyStats } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onReplay: () => void;
  onToggleMute: () => boolean;
  onSelectDistance: (val: number) => void;
}

const PHASE_NAMES: Record<1 | 2 | 3, string> = {
  1: 'PHASE 1/3 · ORDERED PAIRS',
  2: 'PHASE 2/3 · AXIS REFLECTIONS',
  3: 'PHASE 3/3 · GRID DISTANCES',
};

export class HudController {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private titleOverlay = document.getElementById('title-overlay')!;
  private summaryOverlay = document.getElementById('summary-overlay')!;

  private phaseEl = document.getElementById('hud-phase')!;
  private missionEl = document.getElementById('hud-mission')!;
  private scoreEl = document.getElementById('hud-score')!;
  private streakEl = document.getElementById('hud-streak')!;
  private shieldFillEl = document.getElementById('hud-shield-fill')!;
  private shieldValEl = document.getElementById('hud-shield-val')!;
  private muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

  private ribbonEl = document.getElementById('mission-ribbon')!;
  private tagEl = document.getElementById('mission-tag')!;
  private promptEl = document.getElementById('mission-prompt')!;
  private cursorEl = document.getElementById('cursor-readout')!;
  private cometWrapEl = document.getElementById('comet-timer-wrap')!;
  private cometFillEl = document.getElementById('comet-timer-fill')!;

  private toastEl = document.getElementById('feedback-toast')!;
  private choicesEl = document.getElementById('distance-choices')!;

  private titleRecordEl = document.getElementById('title-record')!;
  private titleBestScoreEl = document.getElementById('title-best-score')!;
  private titleBestAccEl = document.getElementById('title-best-acc')!;
  private startBtn = document.getElementById('btn-start') as HTMLButtonElement;
  private replayBtn = document.getElementById('btn-replay') as HTMLButtonElement;

  private summaryTitleEl = document.getElementById('summary-title')!;
  private summaryStarsEl = document.getElementById('summary-stars')!;
  private summaryDescEl = document.getElementById('summary-desc')!;
  private statFinalScoreEl = document.getElementById('stat-final-score')!;
  private statAccuracyEl = document.getElementById('stat-accuracy')!;
  private statBestStreakEl = document.getElementById('stat-best-streak')!;
  private statCometsEl = document.getElementById('stat-comets')!;
  private summaryBestScoreEl = document.getElementById('summary-best-score')!;

  private callbacks: HudCallbacks;
  private toastTimer: number | null = null;
  private ready = false;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.startBtn.disabled = true;

    this.startBtn.addEventListener('click', () => {
      if (!this.ready) return;
      this.callbacks.onStart();
    });

    this.replayBtn.addEventListener('click', () => {
      if (!this.ready) return;
      this.callbacks.onReplay();
    });

    this.muteBtn.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMutedUI(muted);
    });
  }

  setReady(): void {
    this.ready = true;
    this.startBtn.disabled = false;
  }

  setMutedUI(muted: boolean): void {
    this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  setRecords(records: SavedRecords): void {
    if (records.highScore > 0) {
      this.titleRecordEl.classList.remove('hidden');
      this.titleBestScoreEl.textContent = String(records.highScore);
      this.titleBestAccEl.textContent = `${records.bestAccuracy}%`;
    } else {
      this.titleRecordEl.classList.add('hidden');
    }
    this.summaryBestScoreEl.textContent = String(records.highScore);
  }

  setScreen(screen: GameScreen): void {
    if (screen === 'title') {
      this.titleOverlay.classList.remove('hidden');
      this.summaryOverlay.classList.add('hidden');
      this.hudTop.classList.add('hidden');
      this.hudBottom.classList.add('hidden');
    } else if (screen === 'playing') {
      this.titleOverlay.classList.add('hidden');
      this.summaryOverlay.classList.add('hidden');
      this.hudTop.classList.remove('hidden');
      this.hudBottom.classList.remove('hidden');
    } else {
      this.titleOverlay.classList.add('hidden');
      this.summaryOverlay.classList.remove('hidden');
      this.hudTop.classList.add('hidden');
      this.hudBottom.classList.add('hidden');
    }
  }

  updateStats(stats: SurveyStats, phase: 1 | 2 | 3): void {
    this.phaseEl.textContent = PHASE_NAMES[phase];
    const shownMission = Math.min(stats.missionIndex + 1, stats.totalMissions);
    this.missionEl.textContent = `MISSION ${shownMission}/${stats.totalMissions}`;
    this.scoreEl.textContent = String(stats.score);
    const mult = Math.min(4, 1 + Math.floor(stats.streak / 2));
    this.streakEl.textContent = stats.streak > 0 ? `${stats.streak} (x${mult})` : '0';
    this.shieldFillEl.style.width = `${stats.shield}%`;
    this.shieldFillEl.classList.toggle('low', stats.shield <= 30);
    this.shieldValEl.textContent = `${stats.shield}%`;
  }

  updateMission(mission: Mission): void {
    const isComet = mission.kind === 'comet';
    this.ribbonEl.classList.toggle('comet-mode', isComet);
    this.tagEl.classList.toggle('comet', isComet);
    this.tagEl.textContent = mission.tag;
    this.promptEl.innerHTML = mission.promptHtml;

    if (isComet) {
      this.cometWrapEl.classList.remove('hidden');
      this.cometFillEl.style.width = '100%';
    } else {
      this.cometWrapEl.classList.add('hidden');
    }

    if (mission.kind === 'distance_measure' && mission.choices) {
      this.choicesEl.innerHTML = '';
      mission.choices.forEach((val, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'choice-btn';
        btn.textContent = `${val} ${val === 1 ? 'unit' : 'units'}`;
        btn.dataset.choice = String(val);
        btn.setAttribute('aria-label', `${val} units (key ${idx + 1})`);
        btn.addEventListener('click', () => this.callbacks.onSelectDistance(val));
        this.choicesEl.appendChild(btn);
      });
      this.choicesEl.classList.remove('hidden');
    } else {
      this.choicesEl.classList.add('hidden');
      this.choicesEl.innerHTML = '';
    }
  }

  updateCometTimer(fraction: number): void {
    const pct = Math.max(0, Math.min(100, fraction * 100));
    this.cometFillEl.style.width = `${pct.toFixed(1)}%`;
  }

  updateCursor(pt: GridPoint | null): void {
    if (!pt) {
      this.cursorEl.textContent = '(—, —)';
      return;
    }
    this.cursorEl.textContent = `(${pt.x}, ${pt.y})`;
  }

  showFeedback(message: string, tone: 'success' | 'error' | 'comet', durationMs = 2600): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl.textContent = message;
    this.toastEl.className = `visible ${tone}`;
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimer = null;
    }, durationMs);
  }

  clearFeedback(): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    this.toastEl.classList.remove('visible');
  }

  showSummary(stats: SurveyStats, records: SavedRecords): void {
    const acc = stats.attempts > 0 ? Math.round((stats.correct / stats.attempts) * 100) : 100;
    this.summaryTitleEl.textContent = stats.victory ? 'SURVEY COMPLETE' : 'SHIELDS DEPLETED';
    const stars = !stats.victory ? 1 : acc >= 90 ? 3 : acc >= 70 ? 2 : 1;
    this.summaryStarsEl.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
    this.summaryDescEl.textContent = stats.victory
      ? 'All four quadrants mapped, mirror shields aligned, and distances verified!'
      : 'Observatory shields dropped to zero — recalibrate signs and launch a new survey.';
    this.statFinalScoreEl.textContent = String(stats.score);
    this.statAccuracyEl.textContent = `${acc}%`;
    this.statBestStreakEl.textContent = String(stats.bestStreak);
    this.statCometsEl.textContent = `${stats.cometsCaught}/${stats.cometsTotal}`;
    this.summaryBestScoreEl.textContent = String(records.highScore);
    this.setScreen('gameover');
  }

  getSafeInsets(): { top: number; bottom: number } {
    const topRect = this.hudTop.classList.contains('hidden')
      ? { bottom: 0 }
      : this.hudTop.getBoundingClientRect();
    const bottomRect = this.hudBottom.classList.contains('hidden')
      ? { height: 0 }
      : this.hudBottom.getBoundingClientRect();
    const top = Math.max(topRect.bottom + 12, window.innerHeight < 500 ? 84 : 122);
    const bottom = Math.max(bottomRect.height + 16, window.innerHeight < 500 ? 66 : 96);
    return { top, bottom };
  }
}
