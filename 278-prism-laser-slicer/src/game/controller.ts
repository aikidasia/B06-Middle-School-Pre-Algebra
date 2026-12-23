import EventEmitter from 'eventemitter3';
import { loadState, saveState } from '@pillowfort/web-kit/platform';
import type {
  ChallengeSpec,
  CrystalLayerSpec,
  GameHudSnapshot,
  GameMode,
  PlaneConfig,
  RoundPhase,
  ScreenState,
  ShapeType,
  SliceOutcome,
} from '../types';
import { RUSH_POOL, STUDIO_CHALLENGES } from './levels';
import { StudioAudio } from './audio';
import { StudioScene } from '../scene/studioScene';
import {
  planeAngleDeltaDeg,
  SOLID_LABELS,
  type SliceResult,
} from '../math/polyhedron';

interface PersistedStats {
  bestStudioScore: number;
  bestRushScore: number;
}

const DEFAULT_STATS: PersistedStats = {
  bestStudioScore: 0,
  bestRushScore: 0,
};

const RUSH_DURATION_SEC = 90;

export class GameController extends EventEmitter<{ hud: [GameHudSnapshot] }> {
  public readonly studioScene: StudioScene;
  public readonly audio: StudioAudio;

  private screen: ScreenState = 'title';
  private mode: GameMode = 'studio';
  private phase: RoundPhase = 'aiming';
  private paused = false;

  private score = 0;
  private streak = 0;
  private roundIndex = 0;
  private layerIndex = 0;
  private timeRemaining = RUSH_DURATION_SEC;
  private lastWholeSecond = RUSH_DURATION_SEC;

  private cutsCompleted = 0;
  private correctPredictions = 0;
  private stats: PersistedStats = { ...DEFAULT_STATS };

  private plane: PlaneConfig = { pitch: 30, yaw: 15, offset: 0 };
  private selectedPrediction: ShapeType | null = null;
  private lastSliceResult: SliceResult | null = null;
  private lastOutcome: SliceOutcome | null = null;
  private slicingTimer = 0;
  private autoAdvanceTimer = -1;

  private keysHeld = new Set<string>();
  private prevGamepadButtons: boolean[] = [];

  constructor(studioScene: StudioScene, audio: StudioAudio) {
    super();
    this.studioScene = studioScene;
    this.audio = audio;

    void loadState<PersistedStats>('prism_laser_stats_v1', DEFAULT_STATS).then((loaded) => {
      this.stats = { ...DEFAULT_STATS, ...loaded };
      this.emitHud();
    });

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private getCurrentChallenge(): ChallengeSpec {
    if (this.mode === 'studio') {
      return STUDIO_CHALLENGES[Math.min(this.roundIndex, STUDIO_CHALLENGES.length - 1)];
    }
    return RUSH_POOL[this.roundIndex % RUSH_POOL.length];
  }

  private getCurrentLayer(): CrystalLayerSpec {
    const ch = this.getCurrentChallenge();
    return ch.layers[Math.min(this.layerIndex, ch.layers.length - 1)];
  }

  public startMode(mode: GameMode): void {
    void this.audio.unlockAndStart();
    this.mode = mode;
    this.screen = 'playing';
    this.score = 0;
    this.streak = 0;
    this.roundIndex = 0;
    this.layerIndex = 0;
    this.cutsCompleted = 0;
    this.correctPredictions = 0;
    this.timeRemaining = RUSH_DURATION_SEC;
    this.lastWholeSecond = RUSH_DURATION_SEC;
    this.studioScene.setTitleMode(false);
    this.loadCurrentLayer();
  }

  public returnToTitle(): void {
    this.screen = 'title';
    this.phase = 'aiming';
    this.autoAdvanceTimer = -1;
    this.studioScene.setTitleMode(true);
    this.emitHud();
  }

  private loadCurrentLayer(): void {
    const ch = this.getCurrentChallenge();
    const layer = this.getCurrentLayer();
    const nextInner =
      this.layerIndex + 1 < ch.layers.length ? ch.layers[this.layerIndex + 1] : null;

    this.phase = 'aiming';
    this.selectedPrediction = null;
    this.lastOutcome = null;
    this.autoAdvanceTimer = -1;
    this.audio.resetLockState();

    // Start plane slightly offset from the target so the player actively steers & aligns it
    const startPitch = layer.targetPlane.pitch === 0 ? 32 : layer.targetPlane.pitch === 90 ? 52 : 12;
    const startYaw = layer.targetPlane.yaw === 0 ? 22 : 0;
    this.plane = { pitch: startPitch, yaw: startYaw, offset: 0 };

    this.studioScene.loadCrystalLayer(layer, nextInner);
    this.refreshPlaneVisual(false);
    this.emitHud();
  }

  public setPlane(partial: Partial<PlaneConfig>, playAudio = true): void {
    if (this.screen !== 'playing' || this.phase !== 'aiming') return;
    if (partial.pitch !== undefined) {
      this.plane.pitch = Math.max(-90, Math.min(90, Math.round(partial.pitch * 2) / 2));
    }
    if (partial.yaw !== undefined) {
      this.plane.yaw = Math.max(-180, Math.min(180, Math.round(partial.yaw * 2) / 2));
    }
    if (partial.offset !== undefined) {
      this.plane.offset = Math.max(-0.85, Math.min(0.85, Math.round(partial.offset * 100) / 100));
    }
    this.refreshPlaneVisual(playAudio);
    this.emitHud();
  }

  public snapPreset(preset: 'horizontal' | 'vertical' | 'diagonal'): void {
    if (this.screen !== 'playing' || this.phase !== 'aiming') return;
    void this.audio.unlockAndStart();
    this.audio.play('preset_snap', { volume: 0.7 });
    if (preset === 'horizontal') {
      this.setPlane({ pitch: 0, yaw: 0 }, false);
    } else if (preset === 'vertical') {
      this.setPlane({ pitch: 90, yaw: 0 }, false);
    } else {
      const layer = this.getCurrentLayer();
      const targetYaw = layer.targetPlane.yaw !== 0 ? layer.targetPlane.yaw : 45;
      this.setPlane({ pitch: 48, yaw: targetYaw }, false);
    }
  }

  public alignToTarget(): void {
    if (this.screen !== 'playing' || this.phase !== 'aiming') return;
    const target = this.getCurrentLayer().targetPlane;
    this.setPlane({ ...target }, false);
  }

  public selectPrediction(shape: ShapeType): void {
    if (this.screen !== 'playing' || this.phase !== 'aiming') return;
    void this.audio.unlockAndStart();
    this.selectedPrediction = shape;
    this.audio.play('predict_select', { volume: 0.65 });
    this.emitHud();
  }

  public fireLaser(): void {
    if (this.screen !== 'playing' || this.phase !== 'aiming') return;
    if (!this.selectedPrediction) return;
    void this.audio.unlockAndStart();

    const layer = this.getCurrentLayer();
    const res = this.refreshPlaneVisual(false);
    if (!res.hasIntersection || !res.crossSection) {
      this.audio.play('miss_buzz', { volume: 0.6 });
      return;
    }

    const actual = res.crossSection.shape;
    const isMatch = this.selectedPrediction === actual;
    const angleDelta = planeAngleDeltaDeg(this.plane, layer.targetPlane);
    const offsetDelta = Math.abs(this.plane.offset - layer.targetPlane.offset);

    let precisionTier: SliceOutcome['precisionTier'] = 'none';
    let angleBonus = 0;
    if (angleDelta <= 3.5 && offsetDelta <= 0.14) {
      precisionTier = 'perfect';
      angleBonus = 150;
    } else if (angleDelta <= layer.toleranceDeg && offsetDelta <= 0.24) {
      precisionTier = 'great';
      angleBonus = 75;
    } else if (angleDelta <= layer.toleranceDeg * 1.8) {
      precisionTier = 'good';
      angleBonus = 25;
    }

    this.cutsCompleted++;
    if (isMatch) {
      this.correctPredictions++;
      this.streak++;
    } else {
      this.streak = 0;
    }

    const streakMult = Math.min(5, 1 + Math.floor(this.streak / 2));
    const basePoints = isMatch ? 200 : 0;
    const pointsEarned = (basePoints + (isMatch ? angleBonus : 0)) * streakMult;
    this.score += pointsEarned;

    // Bonus time in Rush mode on match
    if (this.mode === 'rush' && isMatch) {
      const bonusSec = layer.warping ? 8 : precisionTier === 'perfect' ? 5 : 3;
      this.timeRemaining = Math.min(RUSH_DURATION_SEC, this.timeRemaining + bonusSec);
    }

    const ch = this.getCurrentChallenge();
    const hasNextLayer = this.layerIndex + 1 < ch.layers.length;

    this.lastOutcome = {
      predicted: this.selectedPrediction,
      actual,
      actualLabel: res.crossSection.label,
      isMatch,
      angleDeltaDeg: angleDelta,
      precisionTier,
      pointsEarned,
      angleBonus: isMatch ? angleBonus : 0,
      streakMultiplier: streakMult,
      mathFact: layer.mathFact,
      hasNextLayer,
    };

    this.phase = 'slicing';
    this.slicingTimer = 0.45;
    this.studioScene.triggerSliceVisual(res, isMatch);
    this.audio.play('laser_slice', { volume: 0.8 });
    navigator.vibrate?.(18);
    this.emitHud();
  }

  public nextStep(): void {
    if (this.screen !== 'playing' || this.phase !== 'revealed') return;
    const ch = this.getCurrentChallenge();
    if (this.layerIndex + 1 < ch.layers.length) {
      this.layerIndex++;
      this.loadCurrentLayer();
      return;
    }

    this.roundIndex++;
    this.layerIndex = 0;

    if (this.mode === 'studio' && this.roundIndex >= STUDIO_CHALLENGES.length) {
      this.finishRun();
      return;
    }
    this.loadCurrentLayer();
  }

  private finishRun(): void {
    this.screen = 'gameover';
    this.phase = 'revealed';
    if (this.mode === 'studio' && this.score > this.stats.bestStudioScore) {
      this.stats.bestStudioScore = this.score;
      void saveState('prism_laser_stats_v1', this.stats);
    } else if (this.mode === 'rush' && this.score > this.stats.bestRushScore) {
      this.stats.bestRushScore = this.score;
      void saveState('prism_laser_stats_v1', this.stats);
    }
    this.audio.play('success_chime', { volume: 0.8 });
    this.emitHud();
  }

  private refreshPlaneVisual(playAudio: boolean): SliceResult {
    const layer = this.getCurrentLayer();
    const angleDelta = planeAngleDeltaDeg(this.plane, layer.targetPlane);
    const alignmentRatio = Math.max(0, Math.min(1, 1 - angleDelta / 45));
    const inPrecisionZone = angleDelta <= layer.toleranceDeg;

    if (playAudio && this.screen === 'playing' && this.phase === 'aiming') {
      this.audio.playAlignmentPulse(alignmentRatio, inPrecisionZone);
    }

    const showLiveTrace = this.mode === 'studio' || alignmentRatio > 0.35;
    const res = this.studioScene.updatePlaneVisual(
      this.plane,
      alignmentRatio,
      inPrecisionZone,
      showLiveTrace,
    );
    this.lastSliceResult = res;
    return res;
  }

  public toggleMute(): void {
    this.audio.toggleMute();
    this.emitHud();
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
  }

  public step(dt: number): void {
    if (this.paused) return;

    if (this.screen === 'playing') {
      this.handleContinuousInput(dt);
      this.pollGamepad(dt);

      if (this.mode === 'rush' && this.phase !== 'slicing') {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        const whole = Math.ceil(this.timeRemaining);
        if (whole !== this.lastWholeSecond) {
          this.lastWholeSecond = whole;
          if (whole <= 10 && whole > 0) {
            this.audio.play('timer_tick', { volume: 0.55 });
          }
          this.emitHud();
        }
        if (this.timeRemaining <= 0) {
          this.finishRun();
          return;
        }
      }

      if (this.phase === 'aiming' && this.getCurrentLayer().warping) {
        this.refreshPlaneVisual(false);
      }

      if (this.phase === 'slicing') {
        this.slicingTimer -= dt;
        if (this.slicingTimer <= 0) {
          this.phase = 'revealed';
          this.audio.play('crystal_open', { volume: 0.72 });
          if (this.lastOutcome?.isMatch) {
            this.audio.play('success_chime', { volume: 0.78 });
          } else {
            this.audio.play('miss_buzz', { volume: 0.65 });
          }
          if (this.mode === 'rush') {
            this.autoAdvanceTimer = 2.4;
          }
          this.emitHud();
        }
      } else if (this.phase === 'revealed' && this.autoAdvanceTimer > 0) {
        this.autoAdvanceTimer -= dt;
        if (this.autoAdvanceTimer <= 0) {
          this.nextStep();
        }
      }
    }

    this.studioScene.update(dt);
  }

  private handleContinuousInput(dt: number): void {
    if (this.phase !== 'aiming') return;
    const pitchSpeed = 52;
    const yawSpeed = 72;
    const offsetSpeed = 0.75;
    let changed = false;

    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) {
      this.plane.pitch = Math.min(90, this.plane.pitch + pitchSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) {
      this.plane.pitch = Math.max(-90, this.plane.pitch - pitchSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) {
      this.plane.yaw = Math.max(-180, this.plane.yaw - yawSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) {
      this.plane.yaw = Math.min(180, this.plane.yaw + yawSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has('KeyE')) {
      this.plane.offset = Math.min(0.85, this.plane.offset + offsetSpeed * dt);
      changed = true;
    }
    if (this.keysHeld.has('KeyQ')) {
      this.plane.offset = Math.max(-0.85, this.plane.offset - offsetSpeed * dt);
      changed = true;
    }

    if (changed) {
      this.refreshPlaneVisual(true);
      this.emitHud();
    }
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const deadzone = 0.2;
    const lx = Math.abs(pad.axes[0] ?? 0) > deadzone ? pad.axes[0] : 0;
    const ly = Math.abs(pad.axes[1] ?? 0) > deadzone ? pad.axes[1] : 0;
    const rx = Math.abs(pad.axes[2] ?? 0) > deadzone ? pad.axes[2] : 0;
    const ry = Math.abs(pad.axes[3] ?? 0) > deadzone ? pad.axes[3] : 0;

    if (rx !== 0 || ry !== 0) {
      this.studioScene.orbitBy(rx * dt * 2.2, ry * dt * 1.6);
    }

    if (this.phase === 'aiming') {
      let changed = false;
      if (ly !== 0) {
        this.plane.pitch = Math.max(-90, Math.min(90, this.plane.pitch - ly * 65 * dt));
        changed = true;
      }
      if (lx !== 0) {
        this.plane.yaw = Math.max(-180, Math.min(180, this.plane.yaw + lx * 85 * dt));
        changed = true;
      }
      if (pad.buttons[4]?.pressed) {
        this.plane.offset = Math.max(-0.85, this.plane.offset - 0.7 * dt);
        changed = true;
      }
      if (pad.buttons[5]?.pressed) {
        this.plane.offset = Math.min(0.85, this.plane.offset + 0.7 * dt);
        changed = true;
      }
      if (changed) {
        this.refreshPlaneVisual(true);
        this.emitHud();
      }
    }

    const justPressed = (idx: number): boolean =>
      Boolean(pad.buttons[idx]?.pressed) && !this.prevGamepadButtons[idx];

    if (justPressed(0)) {
      if (this.phase === 'aiming') this.fireLaser();
      else if (this.phase === 'revealed') this.nextStep();
    } else if (justPressed(2)) {
      this.snapPreset('horizontal');
    } else if (justPressed(3)) {
      this.snapPreset('vertical');
    } else if (justPressed(1)) {
      this.snapPreset('diagonal');
    }

    this.prevGamepadButtons = pad.buttons.map((b) => Boolean(b.pressed));
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement) return;
    this.keysHeld.add(e.code);

    if (this.screen !== 'playing') return;
    if (e.code === 'Digit1') this.snapPreset('horizontal');
    else if (e.code === 'Digit2') this.snapPreset('vertical');
    else if (e.code === 'Digit3') this.snapPreset('diagonal');
    else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      if (this.phase === 'aiming') this.fireLaser();
      else if (this.phase === 'revealed') this.nextStep();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  public getHudSnapshot(): GameHudSnapshot {
    const ch = this.getCurrentChallenge();
    const layer = this.getCurrentLayer();
    const angleDelta = planeAngleDeltaDeg(this.plane, layer.targetPlane);
    const alignmentRatio = Math.max(0, Math.min(1, 1 - angleDelta / 45));
    const bestScore =
      this.mode === 'studio'
        ? Math.max(this.stats.bestStudioScore, this.score)
        : Math.max(this.stats.bestRushScore, this.score);
    const accuracyPct =
      this.cutsCompleted > 0 ? Math.round((this.correctPredictions / this.cutsCompleted) * 100) : 100;

    return {
      screen: this.screen,
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      bestScore,
      streak: this.streak,
      roundIndex: this.roundIndex,
      totalRounds: this.mode === 'studio' ? STUDIO_CHALLENGES.length : 99,
      layerIndex: this.layerIndex,
      totalLayers: ch.layers.length,
      timeRemaining: this.timeRemaining,
      solidName: SOLID_LABELS[layer.solid],
      solidType: layer.solid,
      challengeTitle: ch.title,
      promptHint: layer.promptHint,
      targetShape: layer.targetShape,
      isWarping: Boolean(layer.warping),
      plane: { ...this.plane },
      angleDeltaDeg: angleDelta,
      alignmentRatio,
      inPrecisionZone: angleDelta <= layer.toleranceDeg,
      hasIntersection: Boolean(this.lastSliceResult?.hasIntersection),
      selectedPrediction: this.selectedPrediction,
      lastOutcome: this.lastOutcome,
      muted: this.audio.isMuted(),
      accuracyPct,
      cutsCompleted: this.cutsCompleted,
      correctPredictions: this.correctPredictions,
    };
  }

  public getDebugState() {
    const snap = this.getHudSnapshot();
    return {
      screen: snap.screen,
      mode: snap.mode,
      phase: snap.phase,
      score: snap.score,
      lives: 3,
      streak: snap.streak,
      roundIndex: snap.roundIndex,
      timeRemaining: snap.timeRemaining,
      solidType: snap.solidType,
      selectedPrediction: snap.selectedPrediction,
      plane: snap.plane,
      player: { ...snap.plane },
    };
  }

  public emitHud(): void {
    this.emit('hud', this.getHudSnapshot());
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
