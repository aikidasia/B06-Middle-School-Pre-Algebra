import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createAudio } from '@pillowfort/web-kit/audio';
import { loadState, saveState } from '@pillowfort/web-kit/platform';

import { LEVELS } from './levels';
import type { GameStateSnapshot, ScreenMode } from './types';
import { SkylineWorld, loadWorldAssets, type CameraFraming } from './worldBuilder';
import { HudController } from './hud';
import { warmupShaders } from './shaderWarmup';

const MAX_LIVES = 3;

interface SavedProgress {
  bestScore: number;
  unlockedLevel: number;
}

class SkylineZiplineGame {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  private world!: SkylineWorld;
  private hud: HudController;
  private audio = createAudio({ bgmVolume: 0.38, sfxVolume: 0.72 });

  private timer = new THREE.Timer();
  private paused = false;
  private ready = false;

  // Game state
  private screen: ScreenMode = 'title';
  private score = 0;
  private lives = MAX_LIVES;
  private levelIndex = 0;
  private completedLevels = new Set<number>();
  private currentValue = 10;
  private selectedRouteIndex = 0;
  private cableStatus: GameStateSnapshot['cableStatus'] = 'idle';

  // Camera framing & shake
  private defaultFraming: CameraFraming = {
    position: new THREE.Vector3(-4, 7, 17),
    target: new THREE.Vector3(0, 1.5, 0),
  };
  private camLerpActive = false;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private titleOrbitAngle = 0;
  private advanceTimer: number | null = null;
  private bestScore = 0;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.2, 320);
    this.camera.position.copy(this.defaultFraming.position);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 36;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.minPolarAngle = 0.2;
    this.controls.target.copy(this.defaultFraming.target);

    // Post-processing with disciplined selective bloom
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(window.innerWidth * 0.5), Math.floor(window.innerHeight * 0.5)),
      0.28,
      0.42,
      0.88
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.hud = new HudController({
      onStart: () => this.startGame(),
      onValueChange: (val) => this.setAnswer(val),
      onRouteSelect: (idx) => this.selectRoute(idx),
      onCutAndTest: () => this.submitTest(),
      onConverseAnswer: (isRight) => this.submitConverse(isRight),
      onResetCamera: () => this.resetCamera(),
      onToggleMute: () => this.toggleMute(),
    });

    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.paused = true;
    });
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));

    this.exposeWindowHandle();
    this.boot();
  }

  private async boot(): Promise<void> {
    try {
      const [assets, saved] = await Promise.all([
        loadWorldAssets(),
        loadState<SavedProgress>('skyline_zipline_progress', { bestScore: 0, unlockedLevel: 0 }),
        this.audio.load({
          bgm: 'assets/audio/skyline_bgm.mp3',
          cable_cut: 'assets/audio/cable_cut.wav',
          anchor_snap: 'assets/audio/anchor_snap.wav',
          slack_fail: 'assets/audio/slack_fail.wav',
          taut_lock: 'assets/audio/taut_lock.wav',
          spark_zip: 'assets/audio/spark_zip.wav',
          arc_zap: 'assets/audio/arc_zap.wav',
          ui_click: 'assets/audio/ui_click.wav',
          district_clear: 'assets/audio/district_clear.wav',
        }),
      ]);

      this.bestScore = saved.bestScore || 0;
      this.world = new SkylineWorld(this.scene, this.renderer, assets);
      this.loadLevelInternal(0);

      await warmupShaders({
        renderer: this.renderer,
        scene: this.scene,
        camera: this.camera,
        composer: this.composer,
        textures: [assets.rooftopTex, assets.facadeTex],
      });

      this.ready = true;
      this.hud.setReady();
      this.hud.setMuted(this.audio.isMuted());
      this.loop(0);
    } catch (err) {
      console.error('Boot error:', err);
    }
  }

  private handleResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer.setSize(w, h);
    this.bloomPass.resolution.set(Math.floor(w * 0.5), Math.floor(h * 0.5));
  }

  private handleKeyDown(e: KeyboardEvent): void {
    if (this.screen !== 'playing' || this.paused) return;
    if (document.activeElement?.tagName === 'INPUT') {
      if (e.key === 'Enter') this.submitTest();
      return;
    }
    const level = LEVELS[this.levelIndex];
    if (!level) return;

    if (level.type !== 'converse-90') {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        this.setAnswer(this.currentValue - (e.shiftKey ? 1 : 0.1));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        this.setAnswer(this.currentValue + (e.shiftKey ? 1 : 0.1));
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.submitTest();
      }
    }
    if (level.routes && level.routes.length > 0) {
      if (e.key === '1') this.selectRoute(0);
      if (e.key === '2' && level.routes.length > 1) this.selectRoute(1);
    }
  }

  public startGame(): void {
    if (!this.ready) return;
    this.audio.unlock();
    this.audio.playSfx('ui_click');
    this.audio.playBgm('bgm', { loop: true, fadeMs: 600 });

    this.screen = 'playing';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.completedLevels.clear();
    this.hud.hideModal();
    this.hud.setScreen('playing');
    this.hud.setStats(this.score, this.lives, MAX_LIVES);
    this.loadLevelInternal(0);
    this.updateWindowState();
  }

  public selectLevel(index: number): void {
    const clamped = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.loadLevelInternal(clamped);
    this.updateWindowState();
  }

  private loadLevelInternal(index: number): void {
    if (this.advanceTimer !== null) {
      window.clearTimeout(this.advanceTimer);
      this.advanceTimer = null;
    }
    this.levelIndex = index;
    const level = LEVELS[index];
    this.currentValue = level.initialGuess;
    this.selectedRouteIndex = 0;
    this.cableStatus = 'idle';

    this.defaultFraming = this.world.loadLevel(level, this.selectedRouteIndex);
    this.resetCamera();
    this.hud.loadLevel(level, index, LEVELS.length, this.selectedRouteIndex);
  }

  private resetCamera(): void {
    this.camLerpActive = true;
    this.controls.target.copy(this.defaultFraming.target);
    this.camera.position.copy(this.defaultFraming.position);
    this.controls.update();
  }

  private toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.hud.setMuted(this.audio.isMuted());
  }

  public setAnswer(val: number): void {
    const level = LEVELS[this.levelIndex];
    if (!level || level.type === 'converse-90') return;
    const clamped = Math.max(level.minVal, Math.min(level.maxVal, Math.round(val * 10) / 10));
    this.currentValue = clamped;
    this.cableStatus = 'idle';
    this.hud.setControlValue(clamped);
    this.world.updateDynamicVisuals(level, clamped, this.selectedRouteIndex, 'idle');
    this.updateWindowState();
  }

  public selectRoute(idx: number): void {
    const level = LEVELS[this.levelIndex];
    if (!level || !level.routes) return;
    this.selectedRouteIndex = Math.max(0, Math.min(level.routes.length - 1, idx));
    this.audio.playSfx('ui_click');
    this.hud.renderRouteButtons(level, this.selectedRouteIndex);
    this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, 'idle');
    this.updateWindowState();
  }

  public submitTest(): void {
    if (this.screen !== 'playing' || this.cableStatus === 'taut') return;
    const level = LEVELS[this.levelIndex];
    if (!level || level.type === 'converse-90') return;

    this.audio.unlock();
    this.audio.playSfx('cable_cut');

    // 1. Check live electrical arc hazard first
    if (level.hasHazard && level.routes) {
      const activeRoute = level.routes[this.selectedRouteIndex];
      if (activeRoute && activeRoute.hitsHazard) {
        this.cableStatus = 'zapped';
        this.audio.playSfx('arc_zap');
        this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, 'zapped');
        this.world.triggerSnapSparks(true);
        this.triggerShake(0.35, 0.35);
        this.loseLife('⚡ LIVE ELECTRICAL ARC! Switch to a clear anchor route around the power lines.');
        return;
      }
    }

    // 2. Check Pythagorean length precision
    const diff = this.currentValue - level.targetValue;
    if (Math.abs(diff) <= level.tolerance) {
      this.handleSpanSuccess(level);
    } else if (diff < 0) {
      // Too short -> anchor snaps with recoil!
      this.cableStatus = 'snapped';
      this.audio.playSfx('anchor_snap');
      this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, 'snapped');
      this.world.triggerSnapSparks(false);
      this.triggerShake(0.4, 0.42);
      this.loseLife(
        `TOO SHORT (${this.currentValue.toFixed(1)} m)! Over-tension snapped the anchor. Compare the glowing squares.`
      );
    } else {
      // Too long -> dangerous slack!
      this.cableStatus = 'slack';
      this.audio.playSfx('slack_fail');
      this.world.updateDynamicVisuals(level, this.currentValue, this.selectedRouteIndex, 'slack');
      this.loseLife(
        `TOO LONG (${this.currentValue.toFixed(1)} m)! Dangerous slack detected on the steel cable.`
      );
    }
  }

  public submitConverse(answeredRightAngle: boolean): void {
    if (this.screen !== 'playing' || this.cableStatus === 'taut') return;
    const level = LEVELS[this.levelIndex];
    if (!level || level.type !== 'converse-90') return;

    this.audio.unlock();
    if (answeredRightAngle === Boolean(level.isRightAngle)) {
      this.handleSpanSuccess(level);
    } else {
      this.cableStatus = 'snapped';
      this.audio.playSfx('anchor_snap');
      this.triggerShake(0.3, 0.25);
      const sum = level.a * level.a + level.b * level.b;
      const c2 = level.c * level.c;
      this.loseLife(
        `Check a² + b² (${sum}) vs c² (${c2}). ${sum === c2 ? 'Equal means TRUE 90°!' : 'Not equal means OFF-SQUARE!'}`
      );
    }
  }

  private handleSpanSuccess(level: typeof LEVELS[number]): void {
    this.cableStatus = 'taut';
    this.audio.playSfx('taut_lock');
    this.audio.playSfx('spark_zip');
    this.world.updateDynamicVisuals(level, level.targetValue, this.selectedRouteIndex, 'taut');
    this.world.triggerEnergySparkZip();
    this.world.addCompletedSkylineSquare(level.id);

    this.completedLevels.add(level.id);
    this.score += 100 + this.lives * 25;
    this.hud.setStats(this.score, this.lives, MAX_LIVES);
    this.hud.showFeedback(
      `✓ TAUT LOCK-IN! Exact match (${level.targetValue.toFixed(1)} m) — Energy spark verified!`,
      'ok'
    );

    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      void saveState('skyline_zipline_progress', {
        bestScore: this.bestScore,
        unlockedLevel: Math.min(LEVELS.length - 1, this.levelIndex + 1),
      });
    }

    this.updateWindowState();

    const nextIdx = this.levelIndex + 1;
    const districtCompleted =
      nextIdx >= LEVELS.length || LEVELS[nextIdx].districtIndex !== level.districtIndex;

    this.advanceTimer = window.setTimeout(() => {
      if (nextIdx >= LEVELS.length) {
        this.screen = 'victory';
        this.audio.playSfx('district_clear');
        this.updateWindowState();
        this.hud.showModal(
          'SKYLINE COMPLETE!',
          `All 4 districts illuminated with glowing Pythagorean proofs! Final Score: ${this.score} (Best: ${this.bestScore}).`,
          [{ label: 'PLAY AGAIN', primary: true, onClick: () => this.startGame() }]
        );
      } else if (districtCompleted) {
        this.audio.playSfx('district_clear');
        this.hud.showModal(
          `${level.districtName} Cleared!`,
          `Glowing geometric squares now illuminate the skyline. Ready to unlock ${LEVELS[nextIdx].districtName}?`,
          [
            {
              label: 'NEXT DISTRICT',
              primary: true,
              onClick: () => {
                this.hud.hideModal();
                this.lives = MAX_LIVES;
                this.hud.setStats(this.score, this.lives, MAX_LIVES);
                this.loadLevelInternal(nextIdx);
                this.updateWindowState();
              },
            },
          ]
        );
      } else {
        this.loadLevelInternal(nextIdx);
        this.updateWindowState();
      }
    }, 1250);
  }

  private loseLife(message: string): void {
    this.lives = Math.max(0, this.lives - 1);
    this.hud.setStats(this.score, this.lives, MAX_LIVES);
    this.hud.showFeedback(message, 'err');
    this.updateWindowState();

    if (this.lives <= 0) {
      this.screen = 'gameover';
      this.updateWindowState();
      this.hud.showModal(
        'ANCHORS EXHAUSTED',
        `All safety anchors snapped on ${LEVELS[this.levelIndex].title}. Review a² + b² = c² and retry this district!`,
        [
          {
            label: 'RETRY SPAN',
            primary: true,
            onClick: () => {
              this.hud.hideModal();
              this.screen = 'playing';
              this.lives = MAX_LIVES;
              this.hud.setStats(this.score, this.lives, MAX_LIVES);
              this.loadLevelInternal(this.levelIndex);
              this.updateWindowState();
            },
          },
          {
            label: 'RESTART ALL',
            onClick: () => this.startGame(),
          },
        ]
      );
    }
  }

  private triggerShake(duration: number, intensity: number): void {
    this.shakeTime = duration;
    this.shakeIntensity = intensity;
  }

  private stepSimulation(dt: number): void {
    if (!this.world) return;
    this.world.update(dt);

    if (this.screen === 'title') {
      this.titleOrbitAngle += dt * 0.22;
      this.camera.position.set(
        Math.sin(this.titleOrbitAngle) * 18.5,
        8.2 + Math.sin(this.titleOrbitAngle * 1.5) * 1.0,
        Math.cos(this.titleOrbitAngle) * 18.5
      );
      this.camera.lookAt(0, 2.0, 0);
    } else {
      if (this.camLerpActive) {
        this.camLerpActive = false;
      }
      this.controls.update();

      if (this.shakeTime > 0) {
        this.shakeTime = Math.max(0, this.shakeTime - dt);
        const k = this.shakeIntensity * (this.shakeTime / 0.4);
        this.camera.position.x += (Math.random() - 0.5) * k;
        this.camera.position.y += (Math.random() - 0.5) * k;
      }
    }
  }

  private loop = (time: number): void => {
    requestAnimationFrame(this.loop);
    if (this.paused) return;

    this.timer.update(time);
    const dt = Math.min(this.timer.getDelta(), 0.05);
    this.stepSimulation(dt);
    this.composer.render();
  };

  private buildStateSnapshot(): GameStateSnapshot {
    const level = LEVELS[this.levelIndex] ?? LEVELS[0];
    return {
      screen: this.screen,
      score: this.score,
      lives: this.lives,
      levelIndex: this.levelIndex,
      totalLevels: LEVELS.length,
      districtIndex: level.districtIndex,
      completedLevels: Array.from(this.completedLevels),
      currentValue: this.currentValue,
      selectedRouteIndex: this.selectedRouteIndex,
      cableStatus: this.cableStatus,
      player: this.world ? this.world.getPlayerPosition() : { x: 0, y: 0, z: 0 },
    };
  }

  private updateWindowState(): void {
    if (window.game) {
      window.game.state = this.buildStateSnapshot();
    }
  }

  private exposeWindowHandle(): void {
    window.game = {
      state: this.buildStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(1 / 60);
        }
        this.updateWindowState();
      },
      pause: () => {
        this.paused = true;
      },
      resume: () => {
        this.paused = false;
      },
      startGame: () => this.startGame(),
      selectLevel: (idx: number) => this.selectLevel(idx),
      setAnswer: (val: number) => this.setAnswer(val),
      selectRoute: (idx: number) => this.selectRoute(idx),
      submitTest: () => this.submitTest(),
      submitConverse: (isRight: boolean) => this.submitConverse(isRight),
    };
  }
}

new SkylineZiplineGame();
