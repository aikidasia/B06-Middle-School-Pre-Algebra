import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  GameHandle,
  GraphMode,
  MissionDef,
  SaveData,
  SegmentType,
} from './types';
import { MISSIONS, getMissionById } from './data/missions';
import {
  SEGMENT_CATALOG,
  SEGMENT_ORDER,
  TimelineSimulation,
  evalPlannedAt,
  evaluateMission,
  sampleAtTime,
  simulateTimeline,
} from './math/motionModel';
import { StudioAudio } from './audio/studioAudio';
import { StageScene } from './scenes/StageScene';
import { GraphTimeline } from './ui/GraphTimeline';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  completedIds: [],
  bestStars: {},
  lastMissionId: MISSIONS[0].id,
};

function segmentMiniSvg(type: SegmentType, color: string): string {
  let path = 'M 3 16 L 31 4';
  switch (type) {
    case 'steady':
      path = 'M 3 15 L 31 6';
      break;
    case 'sprint':
      path = 'M 6 17 L 28 3';
      break;
    case 'pause':
      path = 'M 3 10 L 31 10';
      break;
    case 'reverse':
      path = 'M 3 4 L 31 16';
      break;
    case 'accel':
      path = 'M 3 17 Q 20 17 31 3';
      break;
    case 'decel':
      path = 'M 3 17 Q 14 3 31 3';
      break;
  }
  return `<svg class="seg-svg" viewBox="0 0 34 20" aria-hidden="true">
    <line x1="2" y1="18" x2="32" y2="18" stroke="#cfc2ab" stroke-width="1"/>
    <path d="${path}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`;
}

class KineticStoryboardApp {
  private audio = new StudioAudio();
  private stageScene = new StageScene();
  private phaserGame!: Phaser.Game;
  private graph!: GraphTimeline;

  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private mission: MissionDef = MISSIONS[0];
  private segments: (SegmentType | null)[] = [];
  private sim!: TimelineSimulation;
  private graphMode: GraphMode = 'distance';

  private selectedSlot = 0;
  private currentTime = 0;
  private isPlaying = false;
  private isPaused = false;
  private lastRafMs = 0;
  private rafId = 0;
  private gamepadPrevButtons: boolean[] = [];

  // DOM references
  private titleOverlay = document.getElementById('title-overlay') as HTMLElement;
  private startCta = document.getElementById('start-cta') as HTMLButtonElement;
  private missionSelect = document.getElementById('mission-select') as HTMLSelectElement;
  private objectivePill = document.getElementById('objective-pill') as HTMLElement;
  private hudTime = document.getElementById('hud-time') as HTMLElement;
  private hudDist = document.getElementById('hud-dist') as HTMLElement;
  private hudSpeed = document.getElementById('hud-speed') as HTMLElement;
  private muteBtn = document.getElementById('mute-btn') as HTMLButtonElement;
  private modeDistBtn = document.getElementById('mode-distance') as HTMLButtonElement;
  private modeSpeedBtn = document.getElementById('mode-speed') as HTMLButtonElement;
  private playBtn = document.getElementById('btn-play') as HTMLButtonElement;
  private rewindBtn = document.getElementById('btn-rewind') as HTMLButtonElement;
  private undoBtn = document.getElementById('btn-undo') as HTMLButtonElement;
  private clearBtn = document.getElementById('btn-clear') as HTMLButtonElement;
  private slotIndicator = document.getElementById('slot-indicator') as HTMLElement;
  private segmentGrid = document.getElementById('segment-grid') as HTMLElement;
  private resultBanner = document.getElementById('result-banner') as HTMLElement;
  private resultTitle = document.getElementById('result-title') as HTMLElement;
  private resultDesc = document.getElementById('result-desc') as HTMLElement;
  private resultRetry = document.getElementById('result-retry') as HTMLButtonElement;
  private resultNext = document.getElementById('result-next') as HTMLButtonElement;

  async init(): Promise<void> {
    // Wait for offline studio fonts so canvas/Phaser text renders crisply
    try {
      await document.fonts.ready;
    } catch {
      // ignore
    }

    // Load saved progress via @pillowfort/web-kit/platform
    const rawSave = await loadState<Partial<SaveData>>('kinetic_storyboard_save', DEFAULT_SAVE);
    this.save = {
      ...structuredClone(DEFAULT_SAVE),
      ...rawSave,
      completedIds: Array.isArray(rawSave?.completedIds) ? rawSave.completedIds : [],
      bestStars:
        rawSave?.bestStars && typeof rawSave.bestStars === 'object' ? rawSave.bestStars : {},
    };

    registerAutoSave(() => this.save, {
      intervalMs: 12000,
      key: 'kinetic_storyboard_save',
    });

    // Start preloading audio in background
    void this.audio.preload();

    // Build UI controls
    this.buildMissionDropdown();
    this.buildSegmentPalette();
    this.bindUiEvents();

    // Initialize GraphTimeline
    const graphCanvas = document.getElementById('graph-canvas') as HTMLCanvasElement;
    this.graph = new GraphTimeline(graphCanvas, {
      onSelectSlot: (slot) => {
        this.audio.unlockAndStartBgm();
        this.selectedSlot = slot;
        this.audio.playTick();
        this.syncAllViews();
      },
      onScrubTime: (t) => {
        this.audio.unlockAndStartBgm();
        this.isPlaying = false;
        this.currentTime = Math.max(0, Math.min(this.totalDuration, t));
        this.hideResult();
        this.syncAllViews();
      },
      onSketchSegment: (slot, type) => {
        this.audio.unlockAndStartBgm();
        this.placeSegmentAt(slot, type);
      },
    });

    // Load initial mission & compute simulation before Phaser boots
    this.loadMission(MISSIONS[0].id);

    // Boot Phaser 4 Live Motion Stage inside #stage-container
    const stageContainer = document.getElementById('stage-container') as HTMLElement;
    this.stageScene.setReadyCallback(() => {
      this.stageScene.setMission(this.mission);
      this.stageScene.setDemoMode(this.screen === 'title');
      this.syncAllViews();
    });

    this.phaserGame = new Phaser.Game({
      type: Phaser.AUTO,
      parent: stageContainer,
      width: stageContainer.clientWidth || 960,
      height: stageContainer.clientHeight || 300,
      backgroundColor: '#222933',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.stageScene],
    });

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    // Expose deterministic window.game handle
    this.registerWindowHandle();

    // Start main playback / gamepad loop
    this.lastRafMs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - this.lastRafMs) / 1000));
      this.lastRafMs = now;
      if (!this.isPaused) {
        this.step(dt);
        this.pollGamepad();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private get totalDuration(): number {
    return this.mission.slotCount * this.mission.slotDuration;
  }

  private buildMissionDropdown(): void {
    this.missionSelect.innerHTML = '';
    for (const m of MISSIONS) {
      const opt = document.createElement('option');
      opt.value = m.id;
      const stars = this.save.bestStars[m.id] ?? 0;
      const starMark = stars > 0 ? ` ${'★'.repeat(stars)}` : '';
      opt.textContent = `${m.takeLabel}: ${m.title}${starMark}`;
      this.missionSelect.appendChild(opt);
    }
    this.missionSelect.value = this.mission.id;
  }

  private buildSegmentPalette(): void {
    this.segmentGrid.innerHTML = '';
    for (const type of SEGMENT_ORDER) {
      const meta = SEGMENT_CATALOG[type];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `seg-card ${meta.cardClass}`;
      btn.title = meta.description;
      btn.innerHTML = `
        <div class="seg-top">
          <span class="seg-name">${meta.label}</span>
          <span class="seg-tag">${meta.kind}</span>
        </div>
        <div class="seg-meta">
          <span class="seg-slope">${meta.slopeHint}</span>
          ${segmentMiniSvg(type, meta.color)}
        </div>
      `;
      btn.addEventListener('click', () => {
        this.audio.unlockAndStartBgm();
        this.placeSegmentAt(this.selectedSlot, type);
      });
      this.segmentGrid.appendChild(btn);
    }
  }

  private bindUiEvents(): void {
    const startNow = () => {
      if (this.screen !== 'title') return;
      this.audio.unlockAndStartBgm();
      this.audio.playClapper();
      this.startGame();
    };

    this.startCta.addEventListener('click', startNow);
    this.titleOverlay.addEventListener('click', (e) => {
      if (e.target === this.titleOverlay) startNow();
    });

    this.missionSelect.addEventListener('change', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playTick();
      this.loadMission(this.missionSelect.value);
    });

    this.muteBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      const muted = this.audio.toggleMute();
      this.muteBtn.textContent = muted ? 'MUTED' : 'SFX ON';
    });

    this.modeDistBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playTick();
      this.setGraphMode('distance');
    });

    this.modeSpeedBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playTick();
      this.setGraphMode('speed');
    });

    this.playBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      if (this.isPlaying) {
        this.isPlaying = false;
        this.audio.updateMotor(0, false);
        this.syncAllViews();
      } else {
        this.playTimeline();
      }
    });

    this.rewindBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playTick();
      this.rewindTimeline();
    });

    this.undoBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playErase();
      for (let i = this.segments.length - 1; i >= 0; i--) {
        if (this.segments[i] !== null) {
          this.segments[i] = null;
          this.selectedSlot = i;
          break;
        }
      }
      this.recomputeSim();
    });

    this.clearBtn.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playErase();
      this.segments = Array(this.mission.slotCount).fill(null);
      this.selectedSlot = 0;
      this.currentTime = 0;
      this.isPlaying = false;
      this.hideResult();
      this.recomputeSim();
    });

    this.resultRetry.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playTick();
      this.rewindTimeline();
    });

    this.resultNext.addEventListener('click', () => {
      this.audio.unlockAndStartBgm();
      this.audio.playTick();
      const idx = MISSIONS.findIndex((m) => m.id === this.mission.id);
      const next = MISSIONS[(idx + 1) % MISSIONS.length];
      this.loadMission(next.id);
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (this.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        startNow();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.target instanceof HTMLSelectElement) return;

      if (e.code === 'Space') {
        e.preventDefault();
        this.audio.unlockAndStartBgm();
        if (this.isPlaying) {
          this.isPlaying = false;
          this.audio.updateMotor(0, false);
          this.syncAllViews();
        } else {
          this.playTimeline();
        }
      } else if (e.code === 'KeyR') {
        this.rewindTimeline();
      } else if (e.code === 'Tab') {
        e.preventDefault();
        this.setGraphMode(this.graphMode === 'distance' ? 'speed' : 'distance');
      } else if (e.code === 'ArrowLeft') {
        this.selectedSlot = Math.max(0, this.selectedSlot - 1);
        this.syncAllViews();
      } else if (e.code === 'ArrowRight') {
        this.selectedSlot = Math.min(this.mission.slotCount - 1, this.selectedSlot + 1);
        this.syncAllViews();
      } else if (e.key >= '1' && e.key <= '6') {
        const seg = SEGMENT_ORDER[Number(e.key) - 1];
        if (seg) this.placeSegmentAt(this.selectedSlot, seg);
      }
    });
  }

  private pollGamepad(): void {
    if (!navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number) => pressed(idx) && !this.gamepadPrevButtons[idx];

    if (this.screen === 'title') {
      if (justPressed(0) || justPressed(9)) {
        this.audio.unlockAndStartBgm();
        this.startGame();
      }
    } else if (this.screen === 'playing') {
      if (justPressed(14)) {
        this.selectedSlot = Math.max(0, this.selectedSlot - 1);
        this.syncAllViews();
      }
      if (justPressed(15)) {
        this.selectedSlot = Math.min(this.mission.slotCount - 1, this.selectedSlot + 1);
        this.syncAllViews();
      }
      if (justPressed(0) || justPressed(9)) {
        if (this.isPlaying) {
          this.isPlaying = false;
        } else {
          this.playTimeline();
        }
        this.syncAllViews();
      }
      if (justPressed(1)) {
        this.rewindTimeline();
      }
      if (justPressed(3)) {
        this.setGraphMode(this.graphMode === 'distance' ? 'speed' : 'distance');
      }
    }

    this.gamepadPrevButtons = pad.buttons.map((b) => b.pressed);
  }

  startGame(): void {
    this.screen = 'playing';
    document.body.classList.remove('on-title');
    this.titleOverlay.classList.add('hidden');
    this.stageScene.setDemoMode(false);
    this.syncAllViews();
  }

  loadMission(id: string): void {
    this.mission = getMissionById(id);
    this.missionSelect.value = this.mission.id;
    this.objectivePill.textContent = this.mission.objective;
    this.objectivePill.title = this.mission.directorTip;

    this.segments = Array(this.mission.slotCount).fill(null);
    if (this.mission.starterSegments) {
      this.mission.starterSegments.forEach((s, idx) => {
        if (idx < this.segments.length) this.segments[idx] = s;
      });
    }

    // Select first empty slot
    const firstEmpty = this.segments.findIndex((s) => s === null);
    this.selectedSlot = firstEmpty >= 0 ? firstEmpty : 0;
    this.currentTime = 0;
    this.isPlaying = false;
    this.hideResult();
    this.stageScene.setMission(this.mission);
    this.recomputeSim();
  }

  setGraphMode(mode: GraphMode): void {
    this.graphMode = mode;
    this.modeDistBtn.classList.toggle('active', mode === 'distance');
    this.modeSpeedBtn.classList.toggle('active', mode === 'speed');
    this.modeDistBtn.setAttribute('aria-selected', String(mode === 'distance'));
    this.modeSpeedBtn.setAttribute('aria-selected', String(mode === 'speed'));
    this.syncAllViews();
  }

  placeSegmentAt(slot: number, type: SegmentType): void {
    if (slot < 0 || slot >= this.mission.slotCount) return;
    this.segments[slot] = type;
    this.audio.playSnap(0.92 + slot * 0.05);
    this.hideResult();
    this.isPlaying = false;

    // Advance selection to next empty slot (or next slot)
    const nextEmpty = this.segments.findIndex((s, i) => i > slot && s === null);
    if (nextEmpty >= 0) {
      this.selectedSlot = nextEmpty;
    } else if (slot < this.mission.slotCount - 1) {
      this.selectedSlot = slot + 1;
    }

    this.recomputeSim();
  }

  playTimeline(): void {
    this.hideResult();
    if (this.currentTime >= this.totalDuration - 0.05) {
      this.currentTime = 0;
    }
    this.isPlaying = true;
    this.audio.playClapper();
    this.syncAllViews();
  }

  rewindTimeline(): void {
    this.isPlaying = false;
    this.currentTime = 0;
    this.audio.updateMotor(0, false);
    this.hideResult();
    this.syncAllViews();
  }

  private recomputeSim(): void {
    this.sim = simulateTimeline(this.mission, this.segments);
    this.syncAllViews();
  }

  private step(dt: number): void {
    if (!this.isPlaying) {
      this.audio.updateMotor(0, false);
      return;
    }

    this.currentTime += dt;
    if (this.currentTime >= this.totalDuration) {
      this.currentTime = this.totalDuration;
      this.isPlaying = false;
      this.audio.updateMotor(0, false);
      this.syncAllViews();
      this.onPlaybackFinished();
      return;
    }

    const active = sampleAtTime(this.sim, this.currentTime);
    this.audio.updateMotor(active.actualSpeed, true);
    this.syncAllViews();
  }

  private onPlaybackFinished(): void {
    const res = evaluateMission(this.mission, this.sim, this.segments);
    this.resultBanner.classList.remove('pass', 'fail');
    this.resultBanner.classList.add('visible', res.passed ? 'pass' : 'fail');
    this.resultTitle.textContent = res.headline;
    this.resultDesc.textContent = res.feedback;

    const isLast = MISSIONS[MISSIONS.length - 1].id === this.mission.id;
    this.resultNext.style.display = res.passed && !isLast ? 'inline-flex' : 'none';

    if (res.passed) {
      this.audio.playSuccess();
      if (this.mission.category !== 'sandbox') {
        if (!this.save.completedIds.includes(this.mission.id)) {
          this.save.completedIds.push(this.mission.id);
        }
        const prev = this.save.bestStars[this.mission.id] ?? 0;
        this.save.bestStars[this.mission.id] = Math.max(prev, res.stars);
        this.save.lastMissionId = this.mission.id;
        void saveState('kinetic_storyboard_save', this.save);
        this.buildMissionDropdown();
      }
    } else {
      this.audio.playRetake();
    }
  }

  private hideResult(): void {
    this.resultBanner.classList.remove('visible', 'pass', 'fail');
  }

  private syncAllViews(): void {
    const active = sampleAtTime(this.sim, this.currentTime);

    // Update top telemetry HUD
    this.hudTime.textContent = `${this.currentTime.toFixed(1)}s`;
    this.hudDist.textContent = `${Math.round(active.actualDist)}m`;
    const vSign = active.actualSpeed > 0.1 ? '+' : '';
    this.hudSpeed.textContent = `${vSign}${active.actualSpeed.toFixed(0)} m/s`;

    // Update Play button state
    this.playBtn.textContent = this.isPlaying ? '⏸ PAUSE' : '▶ ACTION';
    this.playBtn.classList.toggle('playing', this.isPlaying);

    // Update Slot indicator
    this.slotIndicator.textContent = `Slot ${this.selectedSlot + 1} / ${this.mission.slotCount}`;

    // Target drone distance if Drone Sync mission
    let targetDroneDist: number | null = null;
    if (this.mission.droneFollowsTarget && this.mission.targetSegments) {
      targetDroneDist = evalPlannedAt(
        this.mission.targetSegments,
        this.mission.initialDistance,
        this.mission.slotDuration,
        this.currentTime
      ).dist;
    }

    // Update StageScene & GraphTimeline
    this.stageScene.updateSample(active, targetDroneDist);
    this.graph.setData(
      this.mission,
      this.segments,
      this.sim,
      this.graphMode,
      this.currentTime,
      this.selectedSlot
    );
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state() {
        const active = sampleAtTime(self.sim, self.currentTime);
        const totalStars = Object.values(self.save.bestStars).reduce((a, b) => a + b, 0);
        return {
          screen: self.screen,
          score: totalStars * 100 + self.save.completedIds.length * 50,
          lives: 3,
          missionId: self.mission.id,
          graphMode: self.graphMode,
          isPlaying: self.isPlaying,
          currentTime: Number(self.currentTime.toFixed(2)),
          totalDuration: self.totalDuration,
          segments: [...self.segments],
          selectedSlot: self.selectedSlot,
          completedCount: self.save.completedIds.length,
          player: {
            distance: Number(active.actualDist.toFixed(2)),
            speed: Number(active.actualSpeed.toFixed(2)),
            inLoop: active.inLoop,
            loopStalled: active.loopStalled,
            inWind: active.inWind,
          },
        };
      },
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds / 0.02));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.step(dt);
        }
      },
      pause() {
        self.isPaused = true;
      },
      resume() {
        self.isPaused = false;
      },
      startGame() {
        self.startGame();
      },
      loadMission(id: string) {
        self.loadMission(id);
      },
      setSegments(segs: (SegmentType | null)[]) {
        self.segments = Array(self.mission.slotCount)
          .fill(null)
          .map((_, i) => segs[i] ?? null);
        self.recomputeSim();
      },
      setGraphMode(mode: GraphMode) {
        self.setGraphMode(mode);
      },
      playTimeline() {
        self.playTimeline();
      },
      rewindTimeline() {
        self.rewindTimeline();
      },
    };
    window.game = handle;
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    this.graph.destroy();
    this.audio.dispose();
    this.phaserGame.destroy(true);
  }
}

const app = new KineticStoryboardApp();
void app.init();
