import { loadState, saveState } from '@pillowfort/web-kit/platform';
import { OrbitalAudio } from './audio';
import { getWaveConfig } from './levels';
import {
  GRID_MAX,
  GRID_MIN,
  diagnoseMiss,
  formatEquation,
  formatSlope,
  parseEquation,
  pointLineDistance,
  reduceFraction,
} from './math';
import { OrbitalRenderer } from './renderer';
import type {
  Beacon,
  ControlMode,
  GameHandle,
  GameScreen,
  GameStateSnapshot,
  Particle,
  Shockwave,
  WaveConfig,
} from './types';

interface PersistedStats {
  bestScore: number;
  bestWave: number;
}

const MAX_LIVES = 3;
const ALIGN_TOLERANCE = 0.24; // Grid units for clean beacon alignment (generous enough for drifting shots)
const STORAGE_KEY = 'orbital_laser_array_stats_v1';

class OrbitalLaserGame {
  private canvas: HTMLCanvasElement;
  private renderer: OrbitalRenderer;
  private audio: OrbitalAudio;

  // DOM elements
  private hudRootEl: HTMLElement;
  private gridSpacerEl: HTMLElement;
  private hintBannerEl: HTMLElement;
  private hudWaveEl: HTMLElement;
  private hudScoreEl: HTMLElement;
  private hudStreakEl: HTMLElement;
  private shieldsContainerEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private statusBadgeEl: HTMLElement;
  private eqReadoutEl: HTMLElement;
  private tabDialBtn: HTMLButtonElement;
  private tabEqBtn: HTMLButtonElement;
  private dialControlsEl: HTMLElement;
  private eqControlsEl: HTMLElement;
  private valBEl: HTMLElement;
  private bCoordLabelEl: HTMLElement;
  private valRiseEl: HTMLElement;
  private valRunEl: HTMLElement;
  private mFracLabelEl: HTMLElement;
  private eqInputEl: HTMLInputElement;
  private eqParseMsgEl: HTMLElement;
  private fireBtn: HTMLButtonElement;
  private titleOverlayEl: HTMLElement;
  private gameoverOverlayEl: HTMLElement;
  private startBtn: HTMLButtonElement;
  private retryBtn: HTMLButtonElement;
  private goScoreEl: HTMLElement;
  private goWavesEl: HTMLElement;
  private goBestEl: HTMLElement;

  // Game State
  private screen: GameScreen = 'title';
  private paused = false;
  private time = 0;
  private waveNumber = 1;
  private currentWave: WaveConfig = getWaveConfig(1);
  private beacons: Beacon[] = [];

  private score = 0;
  private bestScore = 0;
  private streak = 0;
  private bestStreak = 0;
  private lives = MAX_LIVES;
  private waveAttempts = 0;
  private waveClearTimer = 0;

  // Player Beam Parameters
  private b = 0;
  private rise = 1;
  private run = 1;
  private mode: ControlMode = 'dial';

  // Pointer drag state
  private isDraggingEmitter = false;
  private isDraggingSlope = false;
  private hoverEmitter = false;
  private hoverSlope = false;
  private activePointerId: number | null = null;

  // VFX state
  private fireFlash = 0;
  private shakeTime = 0;
  private feedbackTimer = 0;
  private feedbackText = '';
  private feedbackKind: 'neutral' | 'locked' | 'miss' = 'neutral';
  private particles: Particle[] = [];
  private shockwaves: Shockwave[] = [];

  private lastTimestamp = 0;
  private rafId = 0;

  constructor() {
    this.canvas = this.mustEl<HTMLCanvasElement>('game-canvas');
    this.hudRootEl = this.mustEl('hud-root');
    this.gridSpacerEl = this.mustEl('grid-spacer');
    this.hintBannerEl = this.mustEl('hint-banner');
    this.hudWaveEl = this.mustEl('hud-wave');
    this.hudScoreEl = this.mustEl('hud-score');
    this.hudStreakEl = this.mustEl('hud-streak');
    this.shieldsContainerEl = this.mustEl('shields-container');
    this.muteBtn = this.mustEl<HTMLButtonElement>('mute-btn');
    this.statusBadgeEl = this.mustEl('status-badge');
    this.eqReadoutEl = this.mustEl('equation-readout');
    this.tabDialBtn = this.mustEl<HTMLButtonElement>('tab-dial');
    this.tabEqBtn = this.mustEl<HTMLButtonElement>('tab-equation');
    this.dialControlsEl = this.mustEl('dial-controls');
    this.eqControlsEl = this.mustEl('eq-controls');
    this.valBEl = this.mustEl('val-b');
    this.bCoordLabelEl = this.mustEl('b-coord-label');
    this.valRiseEl = this.mustEl('val-rise');
    this.valRunEl = this.mustEl('val-run');
    this.mFracLabelEl = this.mustEl('m-frac-label');
    this.eqInputEl = this.mustEl<HTMLInputElement>('eq-input');
    this.eqParseMsgEl = this.mustEl('eq-parse-msg');
    this.fireBtn = this.mustEl<HTMLButtonElement>('fire-btn');
    this.titleOverlayEl = this.mustEl('title-overlay');
    this.gameoverOverlayEl = this.mustEl('gameover-overlay');
    this.startBtn = this.mustEl<HTMLButtonElement>('start-btn');
    this.retryBtn = this.mustEl<HTMLButtonElement>('retry-btn');
    this.goScoreEl = this.mustEl('go-score');
    this.goWavesEl = this.mustEl('go-waves');
    this.goBestEl = this.mustEl('go-best');

    this.renderer = new OrbitalRenderer(this.canvas);
    this.audio = new OrbitalAudio();

    this.loadWave(1);
    this.bindEvents();
    this.handleResize();
    this.updateMuteLabel();
    this.syncHud();
    this.registerWindowHandle();

    // Hydrate persisted best score
    void loadState<PersistedStats>(STORAGE_KEY, { bestScore: 0, bestWave: 1 }).then((saved) => {
      if (saved && typeof saved.bestScore === 'number') {
        this.bestScore = Math.max(this.bestScore, saved.bestScore);
      }
    });

    // Wait for OFL fonts then kick off render loop
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        this.handleResize();
      });
    }

    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  private mustEl<T extends HTMLElement = HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required element #${id}`);
    return el as T;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);

    // First-gesture audio unlock
    const unlockOnce = () => {
      this.audio.unlock();
      this.updateMuteLabel();
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    // Start & Retry buttons
    this.startBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.startNewRun();
    });
    this.retryBtn.addEventListener('click', () => {
      this.audio.unlock();
      this.startNewRun();
    });

    // Mute toggle
    this.muteBtn.addEventListener('click', () => {
      this.audio.toggleMute();
      this.updateMuteLabel();
    });

    // Mode tabs
    this.tabDialBtn.addEventListener('click', () => this.setMode('dial'));
    this.tabEqBtn.addEventListener('click', () => this.setMode('equation'));

    // Dial steppers
    this.mustEl('btn-b-down').addEventListener('click', () => this.adjustB(-1));
    this.mustEl('btn-b-up').addEventListener('click', () => this.adjustB(1));
    this.mustEl('btn-rise-down').addEventListener('click', () => this.adjustRise(-1));
    this.mustEl('btn-rise-up').addEventListener('click', () => this.adjustRise(1));
    this.mustEl('btn-run-down').addEventListener('click', () => this.adjustRun(-1));
    this.mustEl('btn-run-up').addEventListener('click', () => this.adjustRun(1));
    this.mustEl('btn-sign-flip').addEventListener('click', () => this.flipSlopeSign());
    this.mustEl('btn-zero-slope').addEventListener('click', () => this.setZeroSlope());

    // Equation input
    this.eqInputEl.addEventListener('input', () => this.onEquationInputChange());
    this.eqInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (this.screen === 'playing') {
          this.fireLaser();
        }
      }
    });

    // Quick math chips
    document.querySelectorAll<HTMLButtonElement>('.chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const snippet = btn.dataset.insert || '';
        this.eqInputEl.value += snippet;
        this.eqInputEl.focus();
        this.onEquationInputChange();
      });
    });

    // Fire button
    this.fireBtn.addEventListener('click', () => {
      if (this.screen === 'playing') {
        this.fireLaser();
      }
    });

    // Canvas direct manipulation (drag emitter along y-axis or drag slope handle)
    this.canvas.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('pointermove', this.onCanvasPointerMove);
    window.addEventListener('pointerup', this.onCanvasPointerUp);
    window.addEventListener('pointercancel', this.onCanvasPointerUp);

    // Keyboard shortcuts
    window.addEventListener('keydown', this.onKeyDown);
  }

  private handleResize = (): void => {
    this.renderer.resize(this.gridSpacerEl, this.hintBannerEl);
  };

  private updateMuteLabel(): void {
    this.muteBtn.textContent = this.audio.isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  private startNewRun(): void {
    this.screen = 'playing';
    this.score = 0;
    this.streak = 0;
    this.bestStreak = 0;
    this.lives = MAX_LIVES;
    this.waveClearTimer = 0;
    this.fireFlash = 0;
    this.particles = [];
    this.shockwaves = [];

    this.hudRootEl.classList.remove('hud-hidden');
    this.titleOverlayEl.classList.add('hidden');
    this.gameoverOverlayEl.classList.add('hidden');

    this.loadWave(1);
    this.audio.playModeSwitch();
    this.handleResize();
    this.syncHud();
  }

  private loadWave(waveNum: number): void {
    this.waveNumber = waveNum;
    this.currentWave = getWaveConfig(waveNum);
    this.waveAttempts = 0;
    this.waveClearTimer = 0;
    this.feedbackTimer = 0;
    this.feedbackText = '';
    this.feedbackKind = 'neutral';

    this.b = this.currentWave.startB;
    this.rise = this.currentWave.startRise;
    this.run = this.currentWave.startRun;

    this.beacons = this.currentWave.beacons.map((cfg, idx) => ({
      id: idx + 1,
      anchorX: cfg.x,
      anchorY: cfg.y,
      x: cfg.x,
      y: cfg.y,
      drift: cfg.drift,
      aligned: false,
      locked: false,
      lockFlash: 0,
    }));

    this.setMode(this.currentWave.recommendedMode, true);
    this.eqInputEl.value = '';
    this.eqParseMsgEl.textContent = 'Read two relay nodes and type y = mx + b.';
    this.eqParseMsgEl.className = '';

    this.updateBeaconPositionsAndAlignment();
    this.syncHud();
  }

  private setMode(mode: ControlMode, silent = false): void {
    this.mode = mode;
    const isDial = mode === 'dial';
    this.tabDialBtn.classList.toggle('active', isDial);
    this.tabEqBtn.classList.toggle('active', !isDial);
    this.tabDialBtn.setAttribute('aria-selected', String(isDial));
    this.tabEqBtn.setAttribute('aria-selected', String(!isDial));

    this.dialControlsEl.style.display = isDial ? '' : 'none';
    this.eqControlsEl.style.display = isDial ? 'none' : 'flex';

    if (!silent) {
      this.audio.playModeSwitch();
    }
    this.handleResize();
    this.syncHud();
  }

  private adjustB(delta: number): void {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return;
    const next = Math.max(GRID_MIN, Math.min(GRID_MAX, this.b + delta));
    if (next !== this.b) {
      this.b = next;
      this.audio.playTick(this.b);
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
  }

  private adjustRise(delta: number): void {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return;
    const next = Math.max(-8, Math.min(8, this.rise + delta));
    if (next !== this.rise) {
      this.rise = next;
      this.audio.playTick(this.rise);
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
  }

  private adjustRun(delta: number): void {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return;
    const next = Math.max(1, Math.min(8, this.run + delta));
    if (next !== this.run) {
      this.run = next;
      this.audio.playTick(this.run);
      this.updateBeaconPositionsAndAlignment();
      this.syncHud();
    }
  }

  private flipSlopeSign(): void {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return;
    if (this.rise === 0) return;
    this.rise = -this.rise;
    this.audio.playTick(this.rise);
    this.updateBeaconPositionsAndAlignment();
    this.syncHud();
  }

  private setZeroSlope(): void {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return;
    if (this.rise === 0 && this.run === 1) return;
    this.rise = 0;
    this.run = 1;
    this.audio.playTick(0);
    this.updateBeaconPositionsAndAlignment();
    this.syncHud();
  }

  private onEquationInputChange(): void {
    const raw = this.eqInputEl.value;
    if (!raw.trim()) {
      this.eqParseMsgEl.textContent = 'Read two relay nodes and type y = mx + b.';
      this.eqParseMsgEl.className = '';
      return;
    }

    const parsed = parseEquation(raw);
    if (!parsed.valid) {
      this.eqParseMsgEl.textContent = parsed.error || 'Invalid equation';
      this.eqParseMsgEl.className = 'error';
      return;
    }

    this.rise = parsed.rise;
    this.run = parsed.run;
    this.b = parsed.b;
    this.eqParseMsgEl.textContent = `Beam tuned to ${formatEquation(this.rise, this.run, this.b)}`;
    this.eqParseMsgEl.className = 'ok';
    this.audio.playTick(this.b);
    this.updateBeaconPositionsAndAlignment();
    this.syncHud();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

    if (this.screen === 'title') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.startNewRun();
      }
      return;
    }

    if (this.screen === 'gameover') {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.startNewRun();
      }
      return;
    }

    if (isTyping) {
      if (e.key === 'Escape') {
        this.eqInputEl.blur();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        e.preventDefault();
        this.adjustB(1);
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        e.preventDefault();
        this.adjustB(-1);
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        e.preventDefault();
        this.adjustRise(1);
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        e.preventDefault();
        this.adjustRise(-1);
        break;
      case ']':
        e.preventDefault();
        this.adjustRun(1);
        break;
      case '[':
        e.preventDefault();
        this.adjustRun(-1);
        break;
      case ' ':
      case 'Enter':
        e.preventDefault();
        this.fireLaser();
        break;
      case 'Tab':
        e.preventDefault();
        this.setMode(this.mode === 'dial' ? 'equation' : 'dial');
        break;
      case 'm':
      case 'M':
        this.audio.toggleMute();
        this.updateMuteLabel();
        break;
    }
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return;

    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Check emitter hit (generous 36px touch radius)
    const emitterPos = this.renderer.gridToScreen(0, this.b);
    if (Math.hypot(sx - emitterPos.x, sy - emitterPos.y) <= 36) {
      this.isDraggingEmitter = true;
      this.activePointerId = e.pointerId;
      this.canvas.setPointerCapture(e.pointerId);
      return;
    }

    // Check slope handle hit in dial mode
    if (this.mode === 'dial') {
      const sh = this.renderer.getSlopeHandleGridPos({ rise: this.rise, run: this.run, b: this.b });
      if (sh) {
        const shPos = this.renderer.gridToScreen(sh.gx, sh.gy);
        if (Math.hypot(sx - shPos.x, sy - shPos.y) <= 30) {
          this.isDraggingSlope = true;
          this.activePointerId = e.pointerId;
          this.canvas.setPointerCapture(e.pointerId);
          return;
        }
      }
    }

    // Also allow tapping anywhere along the y-axis rail to snap b immediately
    const { gx, gy } = this.renderer.screenToGrid(sx, sy);
    if (Math.abs(gx) <= 0.65 && gy >= GRID_MIN - 0.5 && gy <= GRID_MAX + 0.5) {
      const snappedB = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gy)));
      if (snappedB !== this.b) {
        this.b = snappedB;
        this.audio.playTick(this.b);
        this.updateBeaconPositionsAndAlignment();
        this.syncHud();
      }
      this.isDraggingEmitter = true;
      this.activePointerId = e.pointerId;
      this.canvas.setPointerCapture(e.pointerId);
    }
  };

  private onCanvasPointerMove = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (this.isDraggingEmitter && e.pointerId === this.activePointerId) {
      const { gy } = this.renderer.screenToGrid(sx, sy);
      const snappedB = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gy)));
      if (snappedB !== this.b) {
        this.b = snappedB;
        this.audio.playTick(this.b);
        this.updateBeaconPositionsAndAlignment();
        this.syncHud();
      }
      return;
    }

    if (this.isDraggingSlope && e.pointerId === this.activePointerId) {
      const { gx, gy } = this.renderer.screenToGrid(sx, sy);
      const snappedX = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gx)));
      const snappedY = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(gy)));
      if (snappedX !== 0) {
        const rawRise = snappedY - this.b;
        const rawRun = snappedX;
        const red = reduceFraction(rawRise, rawRun);
        if (Math.abs(red.rise) <= 8 && red.run >= 1 && red.run <= 8) {
          if (red.rise !== this.rise || red.run !== this.run) {
            this.rise = red.rise;
            this.run = red.run;
            this.audio.playTick(this.rise);
            this.updateBeaconPositionsAndAlignment();
            this.syncHud();
          }
        }
      }
      return;
    }

    // Hover affordance on desktop
    if (this.screen === 'playing') {
      const emitterPos = this.renderer.gridToScreen(0, this.b);
      this.hoverEmitter = Math.hypot(sx - emitterPos.x, sy - emitterPos.y) <= 30;
      const sh = this.renderer.getSlopeHandleGridPos({ rise: this.rise, run: this.run, b: this.b });
      if (sh && this.mode === 'dial') {
        const shPos = this.renderer.gridToScreen(sh.gx, sh.gy);
        this.hoverSlope = Math.hypot(sx - shPos.x, sy - shPos.y) <= 24;
      } else {
        this.hoverSlope = false;
      }
      this.canvas.style.cursor = this.hoverEmitter || this.hoverSlope ? 'grab' : 'default';
    }
  };

  private onCanvasPointerUp = (e: PointerEvent): void => {
    if (e.pointerId === this.activePointerId) {
      this.isDraggingEmitter = false;
      this.isDraggingSlope = false;
      this.activePointerId = null;
    }
  };

  private updateBeaconPositionsAndAlignment(): void {
    for (const bc of this.beacons) {
      if (bc.drift && !bc.locked) {
        const osc = Math.sin(this.time * bc.drift.speed + bc.drift.phase);
        bc.x = bc.anchorX + bc.drift.dx * osc;
        bc.y = bc.anchorY + bc.drift.dy * osc;
      } else {
        bc.x = bc.anchorX;
        bc.y = bc.anchorY;
      }

      const dist = pointLineDistance(bc.x, bc.y, this.rise, this.run, this.b);
      bc.aligned = dist <= ALIGN_TOLERANCE;
    }
  }

  private computeAlignmentProximity(): number {
    if (this.beacons.length === 0) return 0;
    let total = 0;
    for (const bc of this.beacons) {
      const dist = pointLineDistance(bc.x, bc.y, this.rise, this.run, this.b);
      const score = Math.max(0, 1 - dist / 2.5);
      total += score;
    }
    return total / this.beacons.length;
  }

  private fireLaser(): boolean {
    if (this.screen !== 'playing' || this.waveClearTimer > 0) return false;

    this.updateBeaconPositionsAndAlignment();
    const allAligned = this.beacons.every((bc) => bc.aligned);

    if (allAligned) {
      // HIT! Lock all beacons
      this.fireFlash = 1.0;
      this.shakeTime = 0.14;
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);

      const basePts = 150 + this.waveNumber * 25;
      const firstTryBonus = this.waveAttempts === 0 ? 50 : 0;
      const eqBonus = this.mode === 'equation' ? 75 : 0;
      const streakBonus = Math.min(250, (this.streak - 1) * 30);
      const gained = basePts + firstTryBonus + eqBonus + streakBonus;
      this.score += gained;

      if (this.score > this.bestScore) {
        this.bestScore = this.score;
        void saveState(STORAGE_KEY, { bestScore: this.bestScore, bestWave: this.waveNumber });
      }

      for (const bc of this.beacons) {
        bc.locked = true;
        bc.lockFlash = 1.0;
        const pos = this.renderer.gridToScreen(bc.x, bc.y);
        this.spawnBurst(pos.x, pos.y, '#00FFA3', 18);
        this.shockwaves.push({
          x: pos.x,
          y: pos.y,
          radius: 10,
          maxRadius: 68,
          life: 0.45,
          maxLife: 0.45,
          color: '#00FFA3',
        });
      }

      this.audio.playLaserLock(this.beacons.length);
      if (navigator.vibrate) navigator.vibrate(18);

      this.feedbackKind = 'locked';
      this.feedbackText = `RELAY CHAIN LOCKED! +${gained} PTS (${formatEquation(this.rise, this.run, this.b)})`;
      this.feedbackTimer = 1.45;
      this.waveClearTimer = 1.35;
      this.syncHud();
      return true;
    } else {
      // MISS!
      this.waveAttempts += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.fireFlash = -1.0;
      this.shakeTime = 0.28;

      const emitterPos = this.renderer.gridToScreen(0, this.b);
      this.spawnBurst(emitterPos.x, emitterPos.y, '#FF4D6A', 14);
      this.audio.playLaserMiss();
      if (navigator.vibrate) navigator.vibrate([25, 30, 25]);

      this.feedbackKind = 'miss';
      this.feedbackText = diagnoseMiss(
        this.rise,
        this.run,
        this.b,
        this.beacons,
        this.currentWave.targetRise,
        this.currentWave.targetRun,
        this.currentWave.targetB,
      );
      this.feedbackTimer = 3.2;

      if (this.lives <= 0) {
        this.triggerGameOver();
      }
      this.syncHud();
      return false;
    }
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.audio.updateAlignmentHum(0, false);
    this.hudRootEl.classList.add('hud-hidden');
    this.goScoreEl.textContent = String(this.score);
    this.goWavesEl.textContent = String(Math.max(0, this.waveNumber - 1));
    this.goBestEl.textContent = String(this.bestScore);
    this.gameoverOverlayEl.classList.remove('hidden');
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const speed = 55 + Math.random() * 145;
      const life = 0.32 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life,
        maxLife: life,
        size: 1.8 + Math.random() * 2.4,
        color,
      });
    }
  }

  private syncHud(): void {
    const eqStr = formatEquation(this.rise, this.run, this.b);
    const allAligned = this.beacons.length > 0 && this.beacons.every((bc) => bc.aligned);

    this.hudWaveEl.textContent = String(this.waveNumber);
    this.hudScoreEl.textContent = String(this.score);
    this.hudStreakEl.textContent = String(this.streak);

    // Shield cells
    const cells = this.shieldsContainerEl.children;
    for (let i = 0; i < cells.length; i++) {
      cells[i].classList.toggle('lost', i >= this.lives);
    }

    // Equation readout & dial values
    this.eqReadoutEl.textContent = eqStr;
    this.eqReadoutEl.classList.toggle('locked', allAligned);

    this.valBEl.textContent = String(this.b);
    this.bCoordLabelEl.textContent = `(0, ${this.b})`;
    this.valRiseEl.textContent = String(this.rise);
    this.valRunEl.textContent = String(this.run);
    this.mFracLabelEl.textContent = formatSlope(this.rise, this.run);

    // Status badge & fire CTA
    if (this.feedbackTimer > 0 && this.feedbackKind === 'miss') {
      this.statusBadgeEl.textContent = 'MISALIGNED';
      this.statusBadgeEl.className = 'status-badge miss';
    } else if (allAligned) {
      this.statusBadgeEl.textContent = 'SIGNAL LOCKED';
      this.statusBadgeEl.className = 'status-badge locked';
    } else {
      const alignedCount = this.beacons.filter((bc) => bc.aligned).length;
      this.statusBadgeEl.textContent = `${alignedCount}/${this.beacons.length} LOCKED`;
      this.statusBadgeEl.className = 'status-badge';
    }

    this.fireBtn.classList.toggle('ready', allAligned && this.waveClearTimer <= 0);
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    this.fireBtn.textContent = allAligned
      ? isCoarse
        ? 'FIRE — LOCK BEAM'
        : 'FIRE LASER [SPACE]'
      : 'FIRE LASER';

    // Top hint / feedback banner
    if (this.feedbackTimer > 0 && this.feedbackText) {
      this.hintBannerEl.textContent = this.feedbackText;
      this.hintBannerEl.className = this.feedbackKind === 'neutral' ? '' : this.feedbackKind;
    } else if (allAligned && this.screen === 'playing') {
      this.hintBannerEl.textContent = 'All relay beacons aligned — press FIRE to lock the chain!';
      this.hintBannerEl.className = 'locked';
    } else {
      this.hintBannerEl.textContent = `Wave ${this.waveNumber}: ${this.currentWave.hint}`;
      this.hintBannerEl.className = '';
    }
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    this.time += clampedDt;

    // Gentle idle animation on title screen
    if (this.screen === 'title') {
      this.b = Math.round(Math.sin(this.time * 0.7) * 2);
      this.rise = 1;
      this.run = 2;
      this.updateBeaconPositionsAndAlignment();
      this.audio.updateAlignmentHum(0, false);
      return;
    }

    if (this.screen === 'playing') {
      this.updateBeaconPositionsAndAlignment();

      // Update resonant alignment hum
      const prox = this.computeAlignmentProximity();
      this.audio.updateAlignmentHum(prox, this.waveClearTimer <= 0);

      // Wave clear countdown -> advance wave
      if (this.waveClearTimer > 0) {
        this.waveClearTimer -= clampedDt;
        if (this.waveClearTimer <= 0) {
          this.loadWave(this.waveNumber + 1);
        }
      }

      if (this.feedbackTimer > 0) {
        this.feedbackTimer -= clampedDt;
        if (this.feedbackTimer <= 0) {
          this.feedbackText = '';
          this.feedbackKind = 'neutral';
          this.syncHud();
        }
      } else if (this.beacons.some((bc) => Boolean(bc.drift))) {
        // Keep HUD lock badge live while beacons drift
        this.syncHud();
      }
    }

    // Decay VFX
    if (this.fireFlash > 0) {
      this.fireFlash = Math.max(0, this.fireFlash - clampedDt * 2.2);
    } else if (this.fireFlash < 0) {
      this.fireFlash = Math.min(0, this.fireFlash + clampedDt * 2.4);
    }

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - clampedDt);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * clampedDt;
      p.y += p.vy * clampedDt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= clampedDt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= clampedDt;
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }
  }

  private renderFrame(): void {
    const allAligned = this.beacons.length > 0 && this.beacons.every((bc) => bc.aligned);
    this.renderer.render({
      time: this.time,
      b: this.b,
      rise: this.rise,
      run: this.run,
      mode: this.mode,
      beacons: this.beacons,
      showCoords: this.currentWave.showCoords,
      isDraggingEmitter: this.isDraggingEmitter,
      isDraggingSlope: this.isDraggingSlope,
      hoverEmitter: this.hoverEmitter,
      hoverSlope: this.hoverSlope,
      fireFlash: this.fireFlash,
      shakeTime: this.shakeTime,
      allAligned,
      particles: this.particles,
      shockwaves: this.shockwaves,
    });
  }

  private loop = (timestamp: number): void => {
    const dt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    if (!this.paused) {
      this.step(dt);
    }
    this.renderFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private getSnapshot(): GameStateSnapshot {
    const alignedCount = this.beacons.filter((bc) => bc.aligned).length;
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      lives: this.lives,
      wave: this.waveNumber,
      streak: this.streak,
      bestStreak: this.bestStreak,
      player: {
        b: this.b,
        rise: this.rise,
        run: this.run,
        mode: this.mode,
        alignedCount,
        totalBeacons: this.beacons.length,
        allAligned: this.beacons.length > 0 && alignedCount === this.beacons.length,
        equation: formatEquation(this.rise, this.run, this.b),
      },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        return self.getSnapshot();
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
        self.renderFrame();
      },
      pause() {
        self.paused = true;
      },
      resume() {
        self.paused = false;
        self.lastTimestamp = performance.now();
      },
      setBeam(rise: number, run: number, b: number) {
        const red = reduceFraction(rise, run);
        self.rise = red.rise;
        self.run = red.run;
        self.b = Math.max(GRID_MIN, Math.min(GRID_MAX, Math.round(b)));
        self.updateBeaconPositionsAndAlignment();
        self.syncHud();
        self.renderFrame();
      },
      fire() {
        return self.fireLaser();
      },
    };
    window.game = handle;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new OrbitalLaserGame();
});
