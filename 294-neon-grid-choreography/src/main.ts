import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { stageAudio } from './audio';
import { LEVELS } from './levels';
import {
  applyPolygonTransform,
  formatCommandLabel,
  formatCommandShortTag,
  getCentroid,
  getCommandAccentColor,
  interpolateTransform,
  polygonsMatch,
} from './math';
import { StageRenderer } from './stageRenderer';
import type {
  GameHandle,
  GameStateSnapshot,
  LevelDef,
  PlaybackStatus,
  Point,
  SaveData,
  ScreenMode,
  SparkParticle,
  StepGhost,
  TrailGhost,
  TransformCommand,
} from './types';

const SAVE_KEY = 'neon_grid_choreography_save_v1';
const STEP_DURATION = 0.85; // seconds per transformation step
const STEP_PAUSE = 0.16; // brief crisp beat between steps

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  currentLevelIndex: 0,
  completedLevels: [],
  bestScore: 0,
};

function clonePoints(pts: Point[]): Point[] {
  return pts.map((p) => ({ x: p.x, y: p.y }));
}

class NeonGridGame {
  private renderer: StageRenderer;
  private canvas: HTMLCanvasElement;
  private stageWrap: HTMLElement;

  // Game state
  private screen: ScreenMode = 'title';
  private levelIndex = 0;
  private completedLevels = new Set<number>();
  private score = 0;
  private bestScore = 0;
  private commands: TransformCommand[] = [];
  private status: PlaybackStatus = 'editing';

  // Animation state
  private time = 0;
  private paused = false;
  private activeVertices: Point[] = [];
  private stepGhosts: StepGhost[] = [];
  private trailGhosts: TrailGhost[] = [];
  private sparks: SparkParticle[] = [];
  private playStepIdx = 0;
  private playStepTimer = 0;
  private stepStartVertices: Point[] = [];
  private stepEndVertices: Point[] = [];
  private trailEmitTimer = 0;
  private winTimer = 0;
  private missTimer = 0;

  // Hover & inspection
  private hoveredGridPoint: Point | null = null;
  private hoveredActiveVertex: number | null = null;
  private hoveredTargetVertex: number | null = null;
  private showTargetCoords = false;

  // Translate builder values
  private dxValue = 2;
  private dyValue = 0;

  // Title demo animation state
  private demoTimer = 0;
  private demoStart: Point[] = [
    { x: -5, y: -2 },
    { x: -1, y: -2 },
    { x: -2, y: 1 },
    { x: -4, y: 2 },
  ];
  private demoCmds: TransformCommand[] = [
    { type: 'rotate', angle: 90 },
    { type: 'reflect', axis: 'y' },
    { type: 'translate', dx: 2, dy: -4 },
    { type: 'rotate', angle: 180 },
  ];

  // Gamepad edge detection
  private prevGamepadButtons: boolean[] = [];

  // DOM elements
  private titleOverlay: HTMLElement;
  private startBtn: HTMLButtonElement;
  private hudLevelLabel: HTMLElement;
  private hudSubtitle: HTMLElement;
  private hudBudgetPill: HTMLElement;
  private hudScoreVal: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private targetCoordsBtn: HTMLButtonElement;
  private hintBtn: HTMLButtonElement;
  private hintBox: HTMLElement;
  private levelDotsEl: HTMLElement;
  private dxReadout: HTMLElement;
  private dyReadout: HTMLElement;
  private slideFormulaPreview: HTMLElement;
  private queueListEl: HTMLElement;
  private queueCountEl: HTMLElement;
  private playBtn: HTMLButtonElement;
  private rewindBtn: HTMLButtonElement;
  private clearBtn: HTMLButtonElement;
  private bannerEl: HTMLElement;
  private bannerTitle: HTMLElement;
  private bannerDesc: HTMLElement;
  private bannerNextBtn: HTMLButtonElement;
  private bannerReplayBtn: HTMLButtonElement;
  private allClearOverlay: HTMLElement;
  private allClearScore: HTMLElement;
  private allClearRestartBtn: HTMLButtonElement;
  private controlTipEl: HTMLElement;

  private lastRafTime = 0;
  private rafId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private unsubscribeAutoSave: (() => void) | null = null;

  constructor() {
    this.canvas = document.getElementById('stage-canvas') as HTMLCanvasElement;
    this.stageWrap = document.getElementById('stage-wrap') as HTMLElement;
    this.renderer = new StageRenderer(this.canvas);

    this.titleOverlay = document.getElementById('title-overlay') as HTMLElement;
    this.startBtn = document.getElementById('start-btn') as HTMLButtonElement;
    this.hudLevelLabel = document.getElementById('hud-level-label') as HTMLElement;
    this.hudSubtitle = document.getElementById('hud-subtitle') as HTMLElement;
    this.hudBudgetPill = document.getElementById('hud-budget-pill') as HTMLElement;
    this.hudScoreVal = document.getElementById('hud-score-val') as HTMLElement;
    this.muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
    this.targetCoordsBtn = document.getElementById('target-coords-btn') as HTMLButtonElement;
    this.hintBtn = document.getElementById('hint-btn') as HTMLButtonElement;
    this.hintBox = document.getElementById('hint-box') as HTMLElement;
    this.levelDotsEl = document.getElementById('level-dots') as HTMLElement;
    this.dxReadout = document.getElementById('dx-val') as HTMLElement;
    this.dyReadout = document.getElementById('dy-val') as HTMLElement;
    this.slideFormulaPreview = document.getElementById('slide-formula-preview') as HTMLElement;
    this.queueListEl = document.getElementById('queue-list') as HTMLElement;
    this.queueCountEl = document.getElementById('queue-count') as HTMLElement;
    this.playBtn = document.getElementById('play-btn') as HTMLButtonElement;
    this.rewindBtn = document.getElementById('rewind-btn') as HTMLButtonElement;
    this.clearBtn = document.getElementById('clear-btn') as HTMLButtonElement;
    this.bannerEl = document.getElementById('status-banner') as HTMLElement;
    this.bannerTitle = document.getElementById('banner-title') as HTMLElement;
    this.bannerDesc = document.getElementById('banner-desc') as HTMLElement;
    this.bannerNextBtn = document.getElementById('banner-next-btn') as HTMLButtonElement;
    this.bannerReplayBtn = document.getElementById('banner-replay-btn') as HTMLButtonElement;
    this.allClearOverlay = document.getElementById('all-clear-overlay') as HTMLElement;
    this.allClearScore = document.getElementById('all-clear-score') as HTMLElement;
    this.allClearRestartBtn = document.getElementById('all-clear-restart-btn') as HTMLButtonElement;
    this.controlTipEl = document.getElementById('control-tip') as HTMLElement;

    this.bindUI();
    this.bindCanvasPointer();
    this.bindKeyboard();
    this.setupResize();
    this.loadLevel(0, false);
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    void stageAudio.init();
    this.updateMuteUI();

    // Hydrate saved progress
    const raw = await loadState<Partial<SaveData>>(SAVE_KEY, DEFAULT_SAVE);
    if (raw && typeof raw === 'object') {
      if (Array.isArray(raw.completedLevels)) {
        for (const id of raw.completedLevels) {
          if (Number.isFinite(id) && id >= 1 && id <= LEVELS.length) {
            this.completedLevels.add(id);
          }
        }
      }
      if (Number.isFinite(raw.bestScore)) {
        this.bestScore = Math.max(0, Number(raw.bestScore));
      }
      this.score = this.completedLevels.size * 100;
      const savedIdx = Number.isFinite(raw.currentLevelIndex)
        ? Math.max(0, Math.min(LEVELS.length - 1, Math.floor(Number(raw.currentLevelIndex))))
        : 0;
      this.loadLevel(savedIdx, false);
    }

    this.unsubscribeAutoSave = registerAutoSave(
      () => this.buildSaveData(),
      { intervalMs: 12000, key: SAVE_KEY }
    );

    this.updateControlTip();
    this.resizeCanvas();
    this.lastRafTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private buildSaveData(): SaveData {
    return {
      schemaVersion: 1,
      currentLevelIndex: this.levelIndex,
      completedLevels: Array.from(this.completedLevels).sort((a, b) => a - b),
      bestScore: Math.max(this.bestScore, this.score),
    };
  }

  private persistSave(): void {
    void saveState(SAVE_KEY, this.buildSaveData());
  }

  private currentLevel(): LevelDef {
    return LEVELS[this.levelIndex] ?? LEVELS[0];
  }

  private updateControlTip(): void {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    this.controlTipEl.textContent = isTouch
      ? 'Tap commands to build sequence · Tap grid vertices to inspect (x, y)'
      : 'Hover vertices for (x, y) · Space: Play/Rewind · R: Rewind · C: Clear';
  }

  private setupResize(): void {
    const onResize = () => this.resizeCanvas();
    window.addEventListener('resize', onResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
      this.resizeObserver.observe(this.stageWrap);
    }
  }

  private resizeCanvas(): void {
    const rect = this.stageWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      this.renderer.resize(rect.width, rect.height);
    }
  }

  private bindUI(): void {
    const unlock = () => stageAudio.unlockAndStartBgm();

    this.startBtn.addEventListener('click', () => {
      unlock();
      stageAudio.play('add');
      this.startGame();
    });

    // Also allow tapping anywhere on the title overlay card to start
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) {
        unlock();
        stageAudio.play('add');
        this.startGame();
      }
    });

    this.muteBtn.addEventListener('click', () => {
      stageAudio.toggleMute();
      this.updateMuteUI();
    });

    this.targetCoordsBtn.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      this.showTargetCoords = !this.showTargetCoords;
      this.targetCoordsBtn.classList.toggle('active', this.showTargetCoords);
      this.targetCoordsBtn.setAttribute('aria-pressed', String(this.showTargetCoords));
    });

    this.hintBtn.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      const showing = !this.hintBox.classList.contains('visible');
      this.hintBox.classList.toggle('visible', showing);
      this.hintBtn.classList.toggle('active', showing);
    });

    // Translate steppers
    document.getElementById('dx-dec')?.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      this.dxValue = Math.max(-8, this.dxValue - 1);
      this.updateTranslateBuilderUI();
    });
    document.getElementById('dx-inc')?.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      this.dxValue = Math.min(8, this.dxValue + 1);
      this.updateTranslateBuilderUI();
    });
    document.getElementById('dy-dec')?.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      this.dyValue = Math.max(-8, this.dyValue - 1);
      this.updateTranslateBuilderUI();
    });
    document.getElementById('dy-inc')?.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      this.dyValue = Math.min(8, this.dyValue + 1);
      this.updateTranslateBuilderUI();
    });

    document.getElementById('add-translate-btn')?.addEventListener('click', () => {
      unlock();
      if (this.dxValue === 0 && this.dyValue === 0) {
        stageAudio.play('miss', { volume: 0.4 });
        return;
      }
      this.addCommand({ type: 'translate', dx: this.dxValue, dy: this.dyValue });
    });

    // Reflect buttons
    document.getElementById('add-reflect-x')?.addEventListener('click', () => {
      unlock();
      this.addCommand({ type: 'reflect', axis: 'x' });
    });
    document.getElementById('add-reflect-y')?.addEventListener('click', () => {
      unlock();
      this.addCommand({ type: 'reflect', axis: 'y' });
    });

    // Rotate buttons
    document.getElementById('add-rot-ccw')?.addEventListener('click', () => {
      unlock();
      this.addCommand({ type: 'rotate', angle: 90 });
    });
    document.getElementById('add-rot-cw')?.addEventListener('click', () => {
      unlock();
      this.addCommand({ type: 'rotate', angle: -90 });
    });
    document.getElementById('add-rot-180')?.addEventListener('click', () => {
      unlock();
      this.addCommand({ type: 'rotate', angle: 180 });
    });

    // Transport controls
    this.playBtn.addEventListener('click', () => {
      unlock();
      this.playSequence();
    });
    this.rewindBtn.addEventListener('click', () => {
      unlock();
      this.rewind();
    });
    this.clearBtn.addEventListener('click', () => {
      unlock();
      this.clearCommands();
    });

    this.bannerNextBtn.addEventListener('click', () => {
      unlock();
      stageAudio.play('click');
      if (this.levelIndex + 1 < LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, true);
      } else {
        this.showAllClear();
      }
    });

    this.bannerReplayBtn.addEventListener('click', () => {
      unlock();
      stageAudio.play('rewind');
      this.rewind();
    });

    this.allClearRestartBtn.addEventListener('click', () => {
      unlock();
      stageAudio.play('add');
      this.allClearOverlay.classList.remove('visible');
      this.screen = 'playing';
      this.loadLevel(0, true);
    });

    this.updateTranslateBuilderUI();
  }

  private bindCanvasPointer(): void {
    const inspectAt = (clientX: number, clientY: number) => {
      if (this.screen !== 'playing') return;
      const lvl = this.currentLevel();
      this.hoveredActiveVertex = this.renderer.findNearestVertex(
        clientX,
        clientY,
        this.activeVertices,
        24
      );
      this.hoveredTargetVertex =
        this.hoveredActiveVertex === null
          ? this.renderer.findNearestVertex(clientX, clientY, lvl.target, 24)
          : null;
      this.hoveredGridPoint = this.renderer.screenToGrid(clientX, clientY);
    };

    this.canvas.addEventListener('pointermove', (e) => {
      inspectAt(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointerdown', (e) => {
      stageAudio.unlockAndStartBgm();
      inspectAt(e.clientX, e.clientY);
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hoveredActiveVertex = null;
      this.hoveredTargetVertex = null;
      this.hoveredGridPoint = null;
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title') {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          stageAudio.unlockAndStartBgm();
          stageAudio.play('add');
          this.startGame();
        }
        return;
      }
      if (this.screen !== 'playing') return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        stageAudio.unlockAndStartBgm();
        if (this.status === 'won') {
          if (this.levelIndex + 1 < LEVELS.length) {
            this.loadLevel(this.levelIndex + 1, true);
          } else {
            this.showAllClear();
          }
        } else if (this.status === 'missed') {
          this.rewind();
        } else if (this.status === 'editing') {
          this.playSequence();
        }
      } else if (e.key === 'r' || e.key === 'R') {
        this.rewind();
      } else if (e.key === 'c' || e.key === 'C') {
        this.clearCommands();
      } else if (e.key === 'm' || e.key === 'M') {
        stageAudio.toggleMute();
        this.updateMuteUI();
      }
    });
  }

  private pollGamepad(): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads && pads[0];
    if (!pad) return;
    const pressed = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => pressed[idx] && !this.prevGamepadButtons[idx];

    if (this.screen === 'title' && (justPressed(0) || justPressed(9))) {
      stageAudio.unlockAndStartBgm();
      this.startGame();
    } else if (this.screen === 'playing') {
      if (justPressed(0)) {
        if (this.status === 'won' && this.levelIndex + 1 < LEVELS.length) {
          this.loadLevel(this.levelIndex + 1, true);
        } else if (this.status === 'missed') {
          this.rewind();
        } else if (this.status === 'editing') {
          this.playSequence();
        }
      } else if (justPressed(1)) {
        this.rewind();
      } else if (justPressed(3)) {
        this.clearCommands();
      }
    }
    this.prevGamepadButtons = pressed;
  }

  startGame(): void {
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    this.titleOverlay.classList.add('hidden');
    this.allClearOverlay.classList.remove('visible');
    this.resizeCanvas();
  }

  loadLevel(index: number, playSfx = true): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.levelIndex = clamped;
    const lvl = this.currentLevel();

    this.commands = [];
    this.status = 'editing';
    this.activeVertices = clonePoints(lvl.start);
    this.stepGhosts = [];
    this.trailGhosts = [];
    this.sparks = [];
    this.winTimer = 0;
    this.missTimer = 0;
    this.playStepIdx = 0;
    this.playStepTimer = 0;
    this.hintBox.classList.remove('visible');
    this.hintBtn.classList.remove('active');
    this.hintBox.textContent = lvl.hint;

    if (playSfx) {
      stageAudio.play('click');
    }

    this.updateHUD();
    this.renderLevelDots();
    this.renderQueueUI();
    this.updateBannerUI();
    this.persistSave();
  }

  addCommand(cmd: TransformCommand): boolean {
    const lvl = this.currentLevel();
    if (this.status !== 'editing') {
      this.rewind(false);
    }
    if (this.commands.length >= lvl.budget) {
      stageAudio.play('miss', { volume: 0.45 });
      this.hudBudgetPill.classList.remove('shake');
      void this.hudBudgetPill.offsetWidth;
      this.hudBudgetPill.classList.add('shake');
      return false;
    }
    this.commands.push(cmd);
    stageAudio.play('add');
    this.renderQueueUI();
    this.updateHUD();
    return true;
  }

  removeCommand(index: number): void {
    if (index < 0 || index >= this.commands.length) return;
    if (this.status !== 'editing') {
      this.rewind(false);
    }
    this.commands.splice(index, 1);
    stageAudio.play('remove');
    this.renderQueueUI();
    this.updateHUD();
  }

  clearCommands(): void {
    if (this.commands.length === 0 && this.status === 'editing') return;
    this.commands = [];
    this.rewind(false);
    stageAudio.play('remove');
    this.renderQueueUI();
    this.updateHUD();
  }

  rewind(playSfx = true): void {
    const lvl = this.currentLevel();
    this.status = 'editing';
    this.activeVertices = clonePoints(lvl.start);
    this.stepGhosts = [];
    this.trailGhosts = [];
    this.sparks = [];
    this.winTimer = 0;
    this.missTimer = 0;
    this.playStepIdx = 0;
    this.playStepTimer = 0;
    if (playSfx) {
      stageAudio.play('rewind');
    }
    this.renderQueueUI();
    this.updateBannerUI();
  }

  playSequence(): void {
    if (this.commands.length === 0) {
      stageAudio.play('miss', { volume: 0.45 });
      return;
    }
    const lvl = this.currentLevel();
    this.status = 'playing';
    this.activeVertices = clonePoints(lvl.start);
    this.stepGhosts = [
      {
        vertices: clonePoints(lvl.start),
        stepIndex: 0,
        label: 'START',
      },
    ];
    this.trailGhosts = [];
    this.sparks = [];
    this.winTimer = 0;
    this.missTimer = 0;
    this.playStepIdx = 0;
    this.playStepTimer = 0;
    this.trailEmitTimer = 0;
    this.beginStep(0);
    this.renderQueueUI();
    this.updateBannerUI();
  }

  private beginStep(idx: number): void {
    const cmd = this.commands[idx];
    this.stepStartVertices = clonePoints(this.activeVertices);
    this.stepEndVertices = applyPolygonTransform(this.stepStartVertices, cmd);
    this.playStepTimer = 0;
    this.trailEmitTimer = 0;

    if (cmd.type === 'translate') stageAudio.play('slide');
    else if (cmd.type === 'reflect') stageAudio.play('flip');
    else stageAudio.play('rotate');

    this.renderQueueUI();
  }

  private finishSequence(): void {
    const lvl = this.currentLevel();
    const matched = polygonsMatch(this.activeVertices, lvl.target);
    if (matched) {
      this.status = 'won';
      this.winTimer = 0.01;
      const wasCompleted = this.completedLevels.has(lvl.id);
      this.completedLevels.add(lvl.id);
      if (!wasCompleted) {
        this.score += 100;
        this.bestScore = Math.max(this.bestScore, this.score);
      }
      stageAudio.play('win');
      navigator.vibrate?.([20, 40, 30]);
      this.spawnWinSparks(this.activeVertices);
      this.renderLevelDots();
      this.updateHUD();
      this.persistSave();
    } else {
      this.status = 'missed';
      this.missTimer = 0.45;
      stageAudio.play('miss');
      navigator.vibrate?.(35);
    }
    this.renderQueueUI();
    this.updateBannerUI();
  }

  private spawnWinSparks(verts: Point[]): void {
    const colors = ['#00f5ff', '#b4ff39', '#ff2bd6', '#ffd166', '#ffffff'];
    for (const v of verts) {
      for (let i = 0; i < 14; i++) {
        const ang = (Math.PI * 2 * i) / 14 + Math.random() * 0.4;
        const speed = 1.4 + Math.random() * 3.8;
        this.sparks.push({
          x: v.x,
          y: v.y,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          life: 0.7 + Math.random() * 0.65,
          maxLife: 1.35,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 2.2 + Math.random() * 2.8,
        });
      }
    }
  }

  private showAllClear(): void {
    this.screen = 'gameover';
    this.allClearScore.textContent = `${this.completedLevels.size} / ${LEVELS.length} Stages Lit · Score ${this.score}`;
    this.allClearOverlay.classList.add('visible');
  }

  private updateTranslateBuilderUI(): void {
    this.dxReadout.textContent = this.dxValue > 0 ? `+${this.dxValue}` : String(this.dxValue);
    this.dyReadout.textContent = this.dyValue > 0 ? `+${this.dyValue}` : String(this.dyValue);
    this.slideFormulaPreview.textContent = formatCommandLabel({
      type: 'translate',
      dx: this.dxValue,
      dy: this.dyValue,
    });
  }

  private updateMuteUI(): void {
    const muted = stageAudio.isMuted();
    this.muteBtn.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
    this.muteBtn.classList.toggle('muted', muted);
  }

  private updateHUD(): void {
    const lvl = this.currentLevel();
    this.hudLevelLabel.textContent = `STAGE ${lvl.id} · ${lvl.name}`;
    this.hudSubtitle.textContent = lvl.subtitle;
    const used = this.commands.length;
    this.hudBudgetPill.textContent = `SLOTS ${used} / ${lvl.budget}`;
    this.hudBudgetPill.classList.toggle('full', used >= lvl.budget);
    this.hudScoreVal.textContent = String(this.score);
  }

  private renderLevelDots(): void {
    this.levelDotsEl.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lvl-chip';
      if (idx === this.levelIndex) btn.classList.add('current');
      if (this.completedLevels.has(lvl.id)) btn.classList.add('done');
      btn.textContent = String(lvl.id);
      btn.title = `Stage ${lvl.id}: ${lvl.name}`;
      btn.addEventListener('click', () => {
        stageAudio.unlockAndStartBgm();
        this.loadLevel(idx, true);
      });
      this.levelDotsEl.appendChild(btn);
    });
  }

  private renderQueueUI(): void {
    const lvl = this.currentLevel();
    this.queueCountEl.textContent = `${this.commands.length} / ${lvl.budget}`;
    this.queueListEl.innerHTML = '';

    if (this.commands.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'queue-empty';
      empty.textContent = 'Add Slide, Flip, or Turn commands above to choreograph your polygon.';
      this.queueListEl.appendChild(empty);
    } else {
      this.commands.forEach((cmd, idx) => {
        const item = document.createElement('div');
        item.className = `queue-item type-${cmd.type}`;
        if (this.status === 'playing' && idx === this.playStepIdx) {
          item.classList.add('running');
        }

        const num = document.createElement('span');
        num.className = 'queue-step-num';
        num.textContent = `${idx + 1}`;

        const tag = document.createElement('span');
        tag.className = 'queue-tag';
        tag.textContent = formatCommandShortTag(cmd);

        const label = document.createElement('span');
        label.className = 'queue-label';
        label.textContent = formatCommandLabel(cmd);

        const rm = document.createElement('button');
        rm.type = 'button';
        rm.className = 'queue-rm';
        rm.textContent = '×';
        rm.title = 'Remove step';
        rm.setAttribute('aria-label', `Remove step ${idx + 1}`);
        rm.addEventListener('click', () => this.removeCommand(idx));

        item.append(num, tag, label, rm);
        this.queueListEl.appendChild(item);
      });
    }

    this.playBtn.disabled = this.commands.length === 0 || this.status === 'playing';
    this.rewindBtn.disabled = this.status === 'editing' && this.stepGhosts.length === 0;
  }

  private updateBannerUI(): void {
    if (this.status === 'won') {
      const isLast = this.levelIndex + 1 >= LEVELS.length;
      this.bannerEl.className = 'status-banner visible win';
      this.bannerTitle.textContent = isLast ? 'FINALE DOCKED!' : 'STAGE LIT!';
      this.bannerDesc.textContent = 'Exact vertex-for-vertex congruence achieved.';
      this.bannerNextBtn.textContent = isLast ? 'FINISH SHOW' : 'NEXT STAGE';
      this.bannerNextBtn.style.display = 'inline-flex';
    } else if (this.status === 'missed') {
      this.bannerEl.className = 'status-banner visible miss';
      this.bannerTitle.textContent = 'OFF TARGET';
      this.bannerDesc.textContent = 'Check vertex coordinates, then Rewind to adjust.';
      this.bannerNextBtn.style.display = 'none';
    } else {
      this.bannerEl.className = 'status-banner';
    }
  }

  private stepSimulation(dt: number): void {
    this.time += dt;

    // Fade motion trails
    for (let i = this.trailGhosts.length - 1; i >= 0; i--) {
      this.trailGhosts[i].alpha -= dt * 1.1;
      if (this.trailGhosts[i].alpha <= 0) {
        this.trailGhosts.splice(i, 1);
      }
    }

    // Update celebration sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vx *= Math.pow(0.25, dt);
      sp.vy *= Math.pow(0.25, dt);
      sp.life -= dt;
      if (sp.life <= 0) {
        this.sparks.splice(i, 1);
      }
    }

    if (this.winTimer > 0) {
      this.winTimer += dt;
    }
    if (this.missTimer > 0) {
      this.missTimer = Math.max(0, this.missTimer - dt);
    }

    // Title screen background choreography demo
    if (this.screen === 'title') {
      this.demoTimer += dt;
      return;
    }

    // Playing sequence animation
    if (this.status === 'playing') {
      this.playStepTimer += dt;
      const cmd = this.commands[this.playStepIdx];
      if (!cmd) {
        this.finishSequence();
        return;
      }

      const t = Math.min(1, this.playStepTimer / STEP_DURATION);
      this.activeVertices = interpolateTransform(this.stepStartVertices, cmd, t);

      // Emit crisp ghost afterimages along the motion
      this.trailEmitTimer += dt;
      if (this.trailEmitTimer >= 0.085 && t < 0.98) {
        this.trailEmitTimer = 0;
        this.trailGhosts.push({
          vertices: clonePoints(this.activeVertices),
          alpha: 0.52,
          color: getCommandAccentColor(cmd),
          stepIndex: this.playStepIdx,
        });
      }

      if (this.playStepTimer >= STEP_DURATION + STEP_PAUSE) {
        // Snap exactly to integer endpoint
        this.activeVertices = clonePoints(this.stepEndVertices);
        this.stepGhosts.push({
          vertices: clonePoints(this.activeVertices),
          stepIndex: this.playStepIdx + 1,
          label: `S${this.playStepIdx + 1}`,
        });

        this.playStepIdx += 1;
        if (this.playStepIdx < this.commands.length) {
          this.beginStep(this.playStepIdx);
        } else {
          this.finishSequence();
        }
      }
    }
  }

  private renderFrame(): void {
    const lvl = this.currentLevel();

    if (this.screen === 'title') {
      // Smooth looping choreographed polygon behind the title screen
      const segDur = 1.4;
      const total = this.demoCmds.length;
      const cycle = (this.demoTimer / segDur) % total;
      const segIdx = Math.floor(cycle);
      const localT = cycle - segIdx;

      let startV = clonePoints(this.demoStart);
      for (let i = 0; i < segIdx; i++) {
        startV = applyPolygonTransform(startV, this.demoCmds[i]);
      }
      const cmd = this.demoCmds[segIdx];
      const endV = applyPolygonTransform(startV, cmd);
      const currV = interpolateTransform(startV, cmd, Math.min(1, localT * 1.15));

      this.renderer.render({
        time: this.time,
        activeVertices: currV,
        targetVertices: endV,
        stepGhosts: [{ vertices: startV, stepIndex: 0, label: '' }],
        trailGhosts: [],
        sparks: [],
        status: 'playing',
        activeCommand: cmd,
        stepStartVertices: startV,
        stepEndVertices: endV,
        stepProgress: localT,
        winTimer: 0,
        missTimer: 0,
        hoveredGridPoint: null,
        hoveredActiveVertex: null,
        hoveredTargetVertex: null,
        showAllTargetCoords: false,
        isTitleDemo: true,
      });
      return;
    }

    this.renderer.render({
      time: this.time,
      activeVertices: this.activeVertices,
      targetVertices: lvl.target,
      stepGhosts: this.stepGhosts,
      trailGhosts: this.trailGhosts,
      sparks: this.sparks,
      status: this.status,
      activeCommand: this.status === 'playing' ? this.commands[this.playStepIdx] ?? null : null,
      stepStartVertices: this.stepStartVertices,
      stepEndVertices: this.stepEndVertices,
      stepProgress: Math.min(1, this.playStepTimer / STEP_DURATION),
      winTimer: this.winTimer,
      missTimer: this.missTimer,
      hoveredGridPoint: this.hoveredGridPoint,
      hoveredActiveVertex: this.hoveredActiveVertex,
      hoveredTargetVertex: this.hoveredTargetVertex,
      showAllTargetCoords: this.showTargetCoords,
      isTitleDemo: false,
    });
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1000));
    this.lastRafTime = now;

    this.pollGamepad();
    if (!this.paused) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.stepSimulation(dt);
    }
    this.renderFrame();
  }

  getSnapshot(): GameStateSnapshot {
    const lvl = this.currentLevel();
    const c = getCentroid(this.activeVertices);
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      levelIndex: this.levelIndex,
      levelId: lvl.id,
      levelName: lvl.name,
      totalLevels: LEVELS.length,
      budget: lvl.budget,
      status: this.status,
      commandsCount: this.commands.length,
      completedCount: this.completedLevels.size,
      muted: stageAudio.isMuted(),
      player: {
        x: Math.round(c.x * 100) / 100,
        y: Math.round(c.y * 100) / 100,
        vertices: clonePoints(this.activeVertices),
      },
      targetVertices: clonePoints(lvl.target),
    };
  }

  private registerWindowHandle(): void {
    const handle: GameHandle = {
      get state() {
        return game.getSnapshot();
      },
      sim: (seconds: number) => this.sim(seconds),
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(),
      loadLevel: (idx: number) => this.loadLevel(idx, false),
      addCommand: (cmd: TransformCommand) => this.addCommand(cmd),
      removeCommand: (idx: number) => this.removeCommand(idx),
      clearCommands: () => this.clearCommands(),
      playSequence: () => this.playSequence(),
      rewind: () => this.rewind(false),
    };
    const game = this;
    window.game = handle;
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.resizeObserver?.disconnect();
    this.unsubscribeAutoSave?.();
  }
}

const app = new NeonGridGame();
void app.init();
