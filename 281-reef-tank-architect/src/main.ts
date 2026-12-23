import * as THREE from 'three';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import { EXHIBIT_LEVELS } from './levels';
import { computeCompositeMetrics, isPlacementValid } from './math/geometry';
import { AquariumScene } from './scene/AquariumScene';
import { HudController } from './ui/HudController';
import type {
  CompositeMetrics,
  ExhibitLevel,
  GameScreen,
  PlacedPrism,
  PrismModuleSpec,
  RotationDeg,
  SaveData,
} from './types';

const DEFAULT_SAVE: SaveData = {
  schemaVersion: 1,
  unlockedLevel: 1,
  totalScore: 0,
  levels: {},
};

const SAVE_KEY = 'reef_tank_architect_save_v1';

class ReefTankGame {
  private scene3d: AquariumScene;
  private hud: HudController;
  private audio = createAudio({ bgmVolume: 0.36, sfxVolume: 0.72, muteStorageKey: 'rta_muted' });
  private audioUnlocked = false;
  private audioLoaded = false;

  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private screen: GameScreen = 'title';
  private paused = false;

  private currentLevel: ExhibitLevel = EXHIBIT_LEVELS[0];
  private placedPrisms: PlacedPrism[] = [];
  private metrics: CompositeMetrics = computeCompositeMetrics([]);
  private activeModule: PrismModuleSpec | null = null;
  private activeRot: RotationDeg = 0;
  private selectedPlacedId: string | null = null;
  private xrayMode = false;
  private hoverMsg = '';

  private patienceRemaining = 240;
  private mistakesCount = 0;
  private wastedGlassMistake = false;
  private starsEarned = 0;
  private score = 0;
  private solved = false;
  private reviewDelayTimer = 0;

  private timer = new THREE.Timer();
  private rafId = 0;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.scene3d = new AquariumScene(canvas, {
      onGridHover: (_gx, _gz, _valid, reason) => {
        if (this.hoverMsg !== reason) {
          this.hoverMsg = reason;
          this.refreshHudWorkspace();
        }
      },
      onGridClick: (gx, gz) => this.tryPlaceAt(gx, gz),
      onPrismClick: (id) => {
        if (this.screen !== 'playing' || this.solved) return;
        this.selectedPlacedId = id;
        this.scene3d.setSelectedPlaced(id);
        this.playSfx('click');
        this.refreshHudWorkspace();
      },
      onPrismHover: (_id) => {
        // Highlight handled in AquariumScene
      },
    });

    this.hud = new HudController(uiRoot, {
      onStartLevel: (id) => {
        this.unlockAudio();
        this.playSfx('click');
        this.startLevel(id);
      },
      onSelectModule: (modId) => {
        this.unlockAudio();
        this.handleSelectModule(modId);
      },
      onRotate: () => {
        this.unlockAudio();
        this.rotateActiveModule();
      },
      onClearAll: () => {
        this.unlockAudio();
        this.clearAllPrisms();
      },
      onRemovePlaced: (modId) => {
        this.unlockAudio();
        this.removePlaced(modId);
      },
      onAutoSnap: () => {
        this.unlockAudio();
        this.autoPlaceBlueprint();
      },
      onToggleXray: () => {
        this.unlockAudio();
        this.toggleXray();
      },
      onRotateCamera: (dir) => {
        this.unlockAudio();
        this.playSfx('click');
        this.scene3d.rotateCameraBy(dir * (Math.PI / 6));
      },
      onResetCamera: () => {
        this.unlockAudio();
        this.playSfx('click');
        this.scene3d.resetCamera();
      },
      onToggleMute: () => {
        this.unlockAudio();
        this.audio.toggleMute();
        this.hud.setMuted(this.audio.isMuted());
      },
      onOpenTitle: () => {
        this.unlockAudio();
        this.playSfx('click');
        this.showTitleScreen();
      },
      onSubmitSpec: (vol, glass) => {
        this.unlockAudio();
        this.submitValues(vol, glass);
      },
      onNextLevel: () => {
        this.unlockAudio();
        this.playSfx('click');
        const nextIdx = EXHIBIT_LEVELS.findIndex((l) => l.id === this.currentLevel.id) + 1;
        if (nextIdx < EXHIBIT_LEVELS.length) {
          this.startLevel(EXHIBIT_LEVELS[nextIdx].id);
        } else {
          this.showTitleScreen();
        }
      },
      onReplayLevel: () => {
        this.unlockAudio();
        this.playSfx('click');
        this.startLevel(this.currentLevel.id);
      },
    });

    this.bindKeyboard();
    this.registerWindowHandle();
  }

  async init(): Promise<void> {
    const [loadedSave] = await Promise.all([
      loadState<SaveData>(SAVE_KEY, structuredClone(DEFAULT_SAVE)),
      this.scene3d.loadAssets(),
    ]);

    if (loadedSave && typeof loadedSave === 'object') {
      this.save = {
        ...structuredClone(DEFAULT_SAVE),
        ...loadedSave,
        unlockedLevel: Number.isFinite(loadedSave.unlockedLevel)
          ? Math.max(1, Math.min(EXHIBIT_LEVELS.length, loadedSave.unlockedLevel))
          : 1,
        totalScore: Number.isFinite(loadedSave.totalScore) ? loadedSave.totalScore : 0,
        levels: loadedSave.levels && typeof loadedSave.levels === 'object' ? loadedSave.levels : {},
      };
    }
    this.score = this.save.totalScore;

    registerAutoSave(() => ({ [SAVE_KEY]: this.save }), { intervalMs: 15000 });

    // Preload audio buffers
    this.audio
      .load({
        bgm: 'assets/audio/bgm_aquarium.mp3',
        snap: 'assets/audio/sfx_snap.wav',
        rotate: 'assets/audio/sfx_rotate.wav',
        remove: 'assets/audio/sfx_remove.wav',
        xray: 'assets/audio/sfx_xray.wav',
        water: 'assets/audio/sfx_water_fill.wav',
        error: 'assets/audio/sfx_error.wav',
        click: 'assets/audio/sfx_click.wav',
        star: 'assets/audio/sfx_star.wav',
      })
      .then(() => {
        this.audioLoaded = true;
        if (this.audioUnlocked && !this.audio.isMuted()) {
          this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });

    this.hud.setMuted(this.audio.isMuted());
    this.showTitleScreen();
    this.startLoop();
  }

  private unlockAudio(): void {
    if (this.audioUnlocked) return;
    this.audioUnlocked = true;
    this.audio.unlock();
    if (this.audioLoaded && !this.audio.isMuted()) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  private playSfx(key: string): void {
    if (!this.audioUnlocked || !this.audioLoaded) return;
    this.audio.playSfx(key, { volume: 0.72, jitter: 0.04 });
  }

  private showTitleScreen(): void {
    this.screen = 'title';
    this.solved = false;
    this.xrayMode = false;
    this.hud.setXrayActive(false);
    this.hud.renderTitleLevels(EXHIBIT_LEVELS, this.save);
    this.hud.setScreen('title');

    // Showcase a lively filled composite reef exhibit in the background!
    const demoLevel = EXHIBIT_LEVELS[1];
    this.currentLevel = demoLevel;
    this.scene3d.loadLevel(demoLevel);
    this.placedPrisms = demoLevel.suggestedPlacements
      .map((sp) => {
        const spec = demoLevel.modules.find((m) => m.id === sp.moduleId);
        return spec ? { spec, gx: sp.gx, gz: sp.gz, rot: sp.rot } : null;
      })
      .filter((x): x is PlacedPrism => x !== null);
    this.metrics = computeCompositeMetrics(this.placedPrisms);
    this.scene3d.syncPlacedPrisms(this.placedPrisms, this.metrics);
    this.scene3d.setXrayMode(false);
    this.scene3d.triggerExhibitFill(true);
    this.syncWindowState();
  }

  startLevel(levelId = 1): void {
    const level = EXHIBIT_LEVELS.find((l) => l.id === levelId) ?? EXHIBIT_LEVELS[0];
    this.currentLevel = level;
    this.screen = 'playing';
    this.solved = false;
    this.reviewDelayTimer = 0;
    this.placedPrisms = [];
    this.metrics = computeCompositeMetrics([]);
    this.activeModule = level.modules[0] ?? null;
    this.activeRot = 0;
    this.selectedPlacedId = null;
    this.xrayMode = false;
    this.patienceRemaining = level.patienceSeconds;
    this.mistakesCount = 0;
    this.wastedGlassMistake = false;
    this.starsEarned = 0;
    this.hoverMsg = 'Tap blueprint floor to snap';

    this.scene3d.loadLevel(level);
    this.scene3d.setXrayMode(false);
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);

    this.hud.setScreen('playing');
    this.hud.setXrayActive(false);
    this.hud.resetInputsForLevel(level);
    this.hud.updatePatience(100);
    this.refreshHudWorkspace();
    this.syncWindowState();
  }

  private handleSelectModule(modId: string): void {
    if (this.screen !== 'playing' || this.solved) return;
    const spec = this.currentLevel.modules.find((m) => m.id === modId);
    if (!spec) return;

    const existing = this.placedPrisms.find((p) => p.spec.id === modId);
    if (existing) {
      // Lift it back up for repositioning or select it
      if (this.selectedPlacedId === modId) {
        this.removePlaced(modId);
        this.activeModule = spec;
        this.activeRot = existing.rot;
        this.scene3d.setActiveModule(this.activeModule, this.activeRot);
      } else {
        this.activeModule = null;
        this.scene3d.setActiveModule(null, 0);
        this.selectedPlacedId = modId;
        this.scene3d.setSelectedPlaced(modId);
        this.playSfx('click');
      }
    } else {
      this.activeModule = this.activeModule?.id === modId ? null : spec;
      this.activeRot = 0;
      this.selectedPlacedId = null;
      this.scene3d.setSelectedPlaced(null);
      this.scene3d.setActiveModule(this.activeModule, this.activeRot);
      this.playSfx('click');
    }
    this.refreshHudWorkspace();
  }

  private rotateActiveModule(): void {
    if (this.screen !== 'playing' || this.solved) return;
    if (!this.activeModule) {
      // If a placed prism is selected, try rotating it in place
      if (this.selectedPlacedId) {
        const idx = this.placedPrisms.findIndex((p) => p.spec.id === this.selectedPlacedId);
        if (idx >= 0) {
          const cur = this.placedPrisms[idx];
          const nextRot = (((cur.rot + 90) % 360) as RotationDeg);
          const candidate: PlacedPrism = { ...cur, rot: nextRot };
          const check = isPlacementValid(candidate, this.currentLevel, this.placedPrisms, cur.spec.id);
          if (check.valid) {
            this.placedPrisms[idx] = candidate;
            this.recomputeAndSync();
            this.playSfx('rotate');
          } else {
            this.playSfx('error');
            this.hud.setFeedback(`Cannot rotate in place: ${check.reason}`, 'warn');
          }
        }
      }
      return;
    }
    this.activeRot = (((this.activeRot + 90) % 360) as RotationDeg);
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx('rotate');
    this.refreshHudWorkspace();
  }

  private tryPlaceAt(gx: number, gz: number): void {
    if (this.screen !== 'playing' || this.solved || !this.activeModule) return;
    const candidate: PlacedPrism = {
      spec: this.activeModule,
      gx,
      gz,
      rot: this.activeRot,
    };
    const check = isPlacementValid(candidate, this.currentLevel, this.placedPrisms, this.activeModule.id);
    if (!check.valid) {
      this.playSfx('error');
      this.hud.setFeedback(check.reason, 'warn');
      return;
    }

    this.placedPrisms = this.placedPrisms.filter((p) => p.spec.id !== candidate.spec.id);
    this.placedPrisms.push(candidate);
    this.selectedPlacedId = candidate.spec.id;
    this.scene3d.setSelectedPlaced(candidate.spec.id);

    // Auto-select next unplaced module for smooth flow
    const placedIds = new Set(this.placedPrisms.map((p) => p.spec.id));
    const nextUnplaced = this.currentLevel.modules.find((m) => !placedIds.has(m.id)) ?? null;
    this.activeModule = nextUnplaced;
    this.activeRot = 0;
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);

    this.playSfx('snap');
    this.hud.setFeedback('', 'none');
    this.recomputeAndSync();
  }

  private removePlaced(modId: string): void {
    if (this.screen !== 'playing' || this.solved) return;
    this.placedPrisms = this.placedPrisms.filter((p) => p.spec.id !== modId);
    if (this.selectedPlacedId === modId) {
      this.selectedPlacedId = null;
      this.scene3d.setSelectedPlaced(null);
    }
    const spec = this.currentLevel.modules.find((m) => m.id === modId) ?? null;
    this.activeModule = spec;
    this.activeRot = 0;
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx('remove');
    this.recomputeAndSync();
  }

  private clearAllPrisms(): void {
    if (this.screen !== 'playing' || this.solved) return;
    this.placedPrisms = [];
    this.selectedPlacedId = null;
    this.activeModule = this.currentLevel.modules[0] ?? null;
    this.activeRot = 0;
    this.scene3d.setSelectedPlaced(null);
    this.scene3d.setActiveModule(this.activeModule, this.activeRot);
    this.playSfx('remove');
    this.hud.setFeedback('', 'none');
    this.recomputeAndSync();
  }

  autoPlaceBlueprint(): void {
    if (this.screen !== 'playing' || this.solved) return;
    this.placedPrisms = this.currentLevel.suggestedPlacements
      .map((sp) => {
        const spec = this.currentLevel.modules.find((m) => m.id === sp.moduleId);
        return spec ? { spec, gx: sp.gx, gz: sp.gz, rot: sp.rot } : null;
      })
      .filter((x): x is PlacedPrism => x !== null);
    this.activeModule = null;
    this.selectedPlacedId = this.placedPrisms[0]?.spec.id ?? null;
    this.scene3d.setActiveModule(null, 0);
    this.scene3d.setSelectedPlaced(this.selectedPlacedId);
    this.playSfx('snap');
    this.hud.setFeedback('Blueprint modules welded! Now compute Volume & Exterior Glass Area.', 'success');
    this.recomputeAndSync();
  }

  toggleXray(): void {
    if (this.screen !== 'playing') return;
    this.xrayMode = !this.xrayMode;
    this.scene3d.setXrayMode(this.xrayMode);
    this.hud.setXrayActive(this.xrayMode);
    this.playSfx('xray');
    this.syncWindowState();
  }

  submitValues(volume: number, glassArea: number): { ok: boolean; reason: string } {
    if (this.screen !== 'playing' || this.solved) {
      return { ok: false, reason: 'Not in active exhibit' };
    }
    if (this.placedPrisms.length < this.currentLevel.modules.length) {
      const msg = 'Place all required tank prism sections first!';
      this.hud.setFeedback(msg, 'warn');
      this.playSfx('error');
      return { ok: false, reason: msg };
    }
    if (!this.metrics.isConnected) {
      const msg = 'All tank sections must touch flush to weld into one connected aquarium!';
      this.hud.setFeedback(msg, 'warn');
      this.playSfx('error');
      return { ok: false, reason: msg };
    }
    if (!Number.isFinite(volume) || !Number.isFinite(glassArea) || volume <= 0 || glassArea <= 0) {
      const msg = 'Enter positive numbers for both Volume and Exterior Glass Area.';
      this.hud.setFeedback(msg, 'warn');
      this.playSfx('error');
      return { ok: false, reason: msg };
    }

    const volOk = Math.abs(volume - this.metrics.totalVolume) < 0.05;
    const glassOk = Math.abs(glassArea - this.metrics.exteriorSurfaceArea) < 0.05;

    if (volOk && glassOk) {
      this.solved = true;
      this.activeModule = null;
      this.scene3d.setActiveModule(null, 0);
      if (this.xrayMode) {
        this.xrayMode = false;
        this.scene3d.setXrayMode(false);
        this.hud.setXrayActive(false);
      }

      // Award 1-3 stars based on accuracy, avoiding wasted internal seam glass, and client patience
      const patiencePct = (this.patienceRemaining / this.currentLevel.patienceSeconds) * 100;
      let stars = 3;
      if (this.wastedGlassMistake || this.mistakesCount >= 1 || patiencePct < 55) stars = 2;
      if (this.mistakesCount >= 3 || patiencePct < 25) stars = 1;
      this.starsEarned = stars;

      const earnedScore = Math.round(stars * 300 + patiencePct * 3);
      this.score += earnedScore;

      const prev = this.save.levels[this.currentLevel.id];
      this.save.levels[this.currentLevel.id] = {
        stars: Math.max(prev?.stars ?? 0, stars),
        bestScore: Math.max(prev?.bestScore ?? 0, earnedScore),
      };
      this.save.unlockedLevel = Math.max(
        this.save.unlockedLevel,
        Math.min(EXHIBIT_LEVELS.length, this.currentLevel.id + 1),
      );
      this.save.totalScore = this.score;
      saveState(SAVE_KEY, this.save);

      this.hud.setFeedback('Spec Approved! Filling exhibit with reef water & fish…', 'success');
      this.scene3d.triggerExhibitFill(false);
      this.playSfx('water');
      this.reviewDelayTimer = 1.65;
      this.syncWindowState();
      return { ok: true, reason: 'Spec approved!' };
    }

    // Wrong calculation — give smart educational feedback!
    this.mistakesCount += 1;
    this.patienceRemaining = Math.max(5, this.patienceRemaining - this.currentLevel.patienceSeconds * 0.14);
    this.hud.updatePatience((this.patienceRemaining / this.currentLevel.patienceSeconds) * 100);
    this.playSfx('error');

    let reason = '';
    const countedInternalBothSides =
      this.metrics.totalSeamArea > 0 && Math.abs(glassArea - this.metrics.rawSurfaceArea) < 0.05;
    const countedInternalOneSide =
      this.metrics.totalSeamArea > 0 &&
      Math.abs(glassArea - (this.metrics.rawSurfaceArea - this.metrics.totalSeamArea)) < 0.05;

    if (!volOk && !glassOk) {
      reason = `Check both values: sum Base×Height for Volume, and subtract 2× welded seams for Exterior Glass.`;
    } else if (!volOk) {
      reason =
        volume > this.metrics.totalVolume
          ? `Water Volume (${volume} m³) is too high — remember right triangles use ½ × base × height!`
          : `Water Volume (${volume} m³) is too low — sum (Base Area × Height) for every section.`;
    } else if (countedInternalBothSides) {
      this.wastedGlassMistake = true;
      reason = `Over glass budget! You counted the hidden internal welded walls (+${this.metrics.totalSeamArea * 2} m² wasted). Toggle X-RAY SEAMS and subtract BOTH sides of each red wall!`;
    } else if (countedInternalOneSide) {
      this.wastedGlassMistake = true;
      reason = `Almost! Each welded seam removes TWO touching walls (one from each prism). Subtract 2 × ${this.metrics.totalSeamArea} = ${this.metrics.totalSeamArea * 2} m²!`;
    } else {
      reason =
        glassArea > this.metrics.exteriorSurfaceArea
          ? `Exterior Glass (${glassArea} m²) is too high — check X-RAY SEAMS so you don't pay for hidden interior walls!`
          : `Exterior Glass (${glassArea} m²) is too low — include top, bottom, and all outer side panels!`;
    }

    this.hud.setFeedback(reason, countedInternalBothSides || countedInternalOneSide ? 'error' : 'warn');
    this.syncWindowState();
    return { ok: false, reason };
  }

  private recomputeAndSync(): void {
    this.metrics = computeCompositeMetrics(this.placedPrisms);
    this.scene3d.syncPlacedPrisms(this.placedPrisms, this.metrics);
    this.refreshHudWorkspace();
    this.syncWindowState();
  }

  private refreshHudWorkspace(): void {
    this.hud.updateWorkspace(
      this.currentLevel,
      this.placedPrisms,
      this.activeModule,
      this.activeRot,
      this.selectedPlacedId,
      this.metrics,
      this.hoverMsg,
    );
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (e) => {
      if (this.screen !== 'playing') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter') {
          const vol = Number((document.getElementById('input-volume') as HTMLInputElement)?.value);
          const glass = Number((document.getElementById('input-glass') as HTMLInputElement)?.value);
          this.unlockAudio();
          this.submitValues(vol, glass);
        }
        return;
      }

      if (e.key === 'r' || e.key === 'R' || e.key === ' ') {
        e.preventDefault();
        this.unlockAudio();
        this.rotateActiveModule();
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.scene3d.rotateCameraBy(-Math.PI / 16);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.scene3d.rotateCameraBy(Math.PI / 16);
      } else if (e.key === 'x' || e.key === 'X') {
        this.unlockAudio();
        this.toggleXray();
      } else if (e.key === 'Escape') {
        this.activeModule = null;
        this.scene3d.setActiveModule(null, 0);
        this.refreshHudWorkspace();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && this.selectedPlacedId) {
        this.unlockAudio();
        this.removePlaced(this.selectedPlacedId);
      }
    });
  }

  private stepSimulation(dt: number): void {
    if (this.paused) return;

    if (this.screen === 'playing' && !this.solved) {
      this.patienceRemaining = Math.max(0, this.patienceRemaining - dt);
      const pct = (this.patienceRemaining / this.currentLevel.patienceSeconds) * 100;
      this.hud.updatePatience(pct);
    }

    if (this.solved && this.reviewDelayTimer > 0) {
      this.reviewDelayTimer -= dt;
      if (this.reviewDelayTimer <= 0) {
        this.screen = 'review';
        const patiencePct = (this.patienceRemaining / this.currentLevel.patienceSeconds) * 100;
        const hasNext =
          EXHIBIT_LEVELS.findIndex((l) => l.id === this.currentLevel.id) < EXHIBIT_LEVELS.length - 1;
        const earnedScore = Math.round(this.starsEarned * 300 + patiencePct * 3);
        this.hud.showReview(
          this.currentLevel,
          this.starsEarned,
          earnedScore,
          this.metrics,
          patiencePct,
          hasNext,
        );
        this.hud.setScreen('review');
        this.playSfx('star');
        this.syncWindowState();
      }
    }
  }

  private startLoop(): void {
    const tick = (time: number) => {
      this.rafId = requestAnimationFrame(tick);
      this.timer.update(time);
      const dt = Math.min(this.timer.getDelta(), 0.05);

      this.stepSimulation(dt);
      this.scene3d.update(dt);

      if (this.screen === 'playing') {
        this.hud.updateProjectedLabels(this.scene3d.getProjectedLabels());
      }
      this.syncWindowState();
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private syncWindowState(): void {
    if (!window.game) return;
    const patiencePct = Math.round((this.patienceRemaining / this.currentLevel.patienceSeconds) * 100);
    window.game.state = {
      screen: this.screen,
      score: this.score,
      lives: Math.max(1, 3 - this.mistakesCount),
      levelId: this.currentLevel.id,
      levelName: this.currentLevel.name,
      placedCount: this.placedPrisms.length,
      requiredCount: this.currentLevel.modules.length,
      isConnected: this.metrics.isConnected,
      xrayMode: this.xrayMode,
      patiencePct,
      totalVolume: this.metrics.totalVolume,
      exteriorSurfaceArea: this.metrics.exteriorSurfaceArea,
      rawSurfaceArea: this.metrics.rawSurfaceArea,
      totalSeamArea: this.metrics.totalSeamArea,
      seamCount: this.metrics.seams.length,
      starsEarned: this.starsEarned,
      player: {
        x: Math.round(this.scene3d.camera.position.x * 100) / 100,
        y: Math.round(this.scene3d.camera.position.y * 100) / 100,
        z: Math.round(this.scene3d.camera.position.z * 100) / 100,
      },
    };
  }

  private registerWindowHandle(): void {
    window.game = {
      state: {
        screen: 'title',
        score: 0,
        lives: 3,
        levelId: 1,
        levelName: EXHIBIT_LEVELS[0].name,
        placedCount: 0,
        requiredCount: EXHIBIT_LEVELS[0].modules.length,
        isConnected: false,
        xrayMode: false,
        patiencePct: 100,
        totalVolume: 0,
        exteriorSurfaceArea: 0,
        rawSurfaceArea: 0,
        totalSeamArea: 0,
        seamCount: 0,
        starsEarned: 0,
        player: { x: 0, y: 0, z: 0 },
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
          this.scene3d.update(dt);
        }
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startLevel: (id?: number) => this.startLevel(id ?? 1),
      toggleXray: () => this.toggleXray(),
      autoPlaceBlueprint: () => this.autoPlaceBlueprint(),
      submitValues: (vol: number, glass: number) => this.submitValues(vol, glass),
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.scene3d.dispose();
    this.audio.dispose();
  }
}

async function boot(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) return;

  const game = new ReefTankGame(canvas, uiRoot);
  await game.init();
}

boot();
