import Phaser from 'phaser';
import { ParkAudio } from '../audio';
import { ParkHud } from '../hud';
import { ATTRACTIONS, diagnoseGateError, evaluateInequality, getWaveRule } from '../levels';
import { DEFAULT_PROGRESS, loadProgress, saveProgress } from '../storage';
import type {
  CircleType,
  GameScreen,
  GameStateSnapshot,
  GateConfig,
  RayDir,
  RiderSpec,
  SaveProgress,
  WavePhase,
  WaveRule,
} from '../types';

interface AnimMeta {
  origin: [number, number];
  cycleSeconds: number;
  strideHeights: number;
}

interface ActiveRider {
  spec: RiderSpec;
  sprite: Phaser.GameObjects.Sprite;
  badgeContainer: Phaser.GameObjects.Container;
  speed: number;
  state: 'approaching' | 'passed' | 'turned_away' | 'error_stop';
  evaluated: boolean;
  isVipRush: boolean;
  animKey: string;
}

interface ConfettiPiece {
  rect: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  rotSpeed: number;
  life: number;
}

const DEFAULT_ANIM_META: AnimMeta = {
  origin: [0.5, 0.94],
  cycleSeconds: 0.7,
  strideHeights: 0.9,
};

export class ParkScene extends Phaser.Scene {
  public audio = new ParkAudio();
  public hud!: ParkHud;

  private screen: GameScreen = 'title';
  private phase: WavePhase = 'configuring';
  private score = 0;
  private lives = 3;
  private wave = 1;
  private blueprints = 0;
  private streak = 0;
  private progress: SaveProgress = { ...DEFAULT_PROGRESS };

  private currentRule: WaveRule = getWaveRule(1);
  private gate: GateConfig = {
    boundary: 110,
    circle: 'open',
    ray: 'left',
    locked: false,
  };

  // World display objects
  private bg!: Phaser.GameObjects.Image;
  private gateSprite!: Phaser.GameObjects.Image;
  private engineerSprite!: Phaser.GameObjects.Sprite;
  private laserGfx!: Phaser.GameObjects.Graphics;
  private unlockedBadges: Phaser.GameObjects.Container[] = [];

  private activeRiders: ActiveRider[] = [];
  private riderQueue: RiderSpec[] = [];
  private spawnTimer = 0;
  private phaseTimer = 0;
  private laserPulse = 0;
  private laserColorMode: 'idle' | 'locked' | 'error' = 'idle';

  private confetti: ConfettiPiece[] = [];
  private animMetas = new Map<string, AnimMeta>();
  private hasPackedAnims = new Set<string>();

  // Layout coordinates
  private groundY = 500;
  private gateX = 820;
  private engineerX = 980;
  private worldScale = 1;

  private boundKeyHandler?: (e: KeyboardEvent) => void;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'ParkScene' });
  }

  preload(): void {
    this.load.image('park_backdrop', 'assets/backgrounds/park_backdrop.png');
    this.load.image('turnstile_gate', 'assets/sprites/turnstile_gate.png');
    this.load.spritesheet('ride_icons', 'assets/sprites/ride_icons_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });

    // Fallback static sprites in case any animation pack isn't ready
    this.load.image('engineer_static', 'assets/engineer_idle.png');
    this.load.image('rider_kid_static', 'assets/rider_kid_idle.png');
    this.load.image('rider_adult_static', 'assets/rider_adult_idle.png');
    this.load.image('rider_vip_static', 'assets/rider_vip_idle.png');

    // Load animated frame packs
    const animKeys = [
      'engineer_idle',
      'engineer_calibrate',
      'rider_kid_walk',
      'rider_adult_walk',
      'rider_vip_run',
    ];
    for (const key of animKeys) {
      this.load.pack(`${key}_pack`, `assets/${key}/pack.json`);
    }
  }

  init(): void {
    this.activeRiders = [];
    this.riderQueue = [];
    this.confetti = [];
    this.unlockedBadges = [];
    this.spawnTimer = 0;
    this.phaseTimer = 0;
    this.laserPulse = 0;
    this.laserColorMode = 'idle';
  }

  create(): void {
    this.audio.init();
    this.parseAnimMetas();

    // Create background
    this.bg = this.add.image(0, 0, 'park_backdrop').setOrigin(0.5, 0.5).setDepth(0);

    // Laser graphics layer
    this.laserGfx = this.add.graphics().setDepth(15);

    // Turnstile gate
    this.gateSprite = this.add.image(0, 0, 'turnstile_gate').setOrigin(0.5, 0.96).setDepth(12);

    // Safety Engineer
    const engAnim = this.hasPackedAnims.has('engineer_idle') ? 'engineer_idle' : null;
    this.engineerSprite = this.add
      .sprite(0, 0, engAnim ? 'engineer_idle__f000' : 'engineer_static')
      .setDepth(14);
    if (engAnim) {
      const meta = this.getAnimMeta('engineer_idle');
      this.engineerSprite.setOrigin(meta.origin[0], meta.origin[1]);
      this.engineerSprite.play('engineer_idle');
    } else {
      this.engineerSprite.setOrigin(0.5, 1.0);
    }

    // Bind HUD once across scene restarts to avoid duplicate DOM listeners
    if (!this.hud) {
      this.hud = new ParkHud({
        onStart: () => this.startGame(),
        onRestart: () => this.startGame(),
        onSetBoundary: (val) => this.setBoundary(val),
        onToggleCircle: () => this.toggleCircle(),
        onToggleRay: () => this.toggleRay(),
        onLockGate: () => this.lockGate(),
        onToggleMute: () => this.audio.toggleMute(),
      });
    }
    this.hud.setMuteIcon(this.audio.isMuted());

    // Load persistent progress
    loadProgress().then((p) => {
      this.progress = p;
    });

    // Layout once now + on resize
    this.layoutWorld(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutWorld(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Keyboard controls
    this.boundKeyHandler = (e: KeyboardEvent) => this.onKeyDown(e);
    window.addEventListener('keydown', this.boundKeyHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) this.scale.off('resize', this.resizeHandler);
      if (this.boundKeyHandler) window.removeEventListener('keydown', this.boundKeyHandler);
      this.activeRiders = [];
      this.confetti = [];
      this.unlockedBadges = [];
    });

    // Show title screen ready
    this.screen = 'title';
    this.hud.showTitle();
    this.hud.setReady();
    this.rebuildUnlockedSkyline();
  }

  private parseAnimMetas(): void {
    const animKeys = [
      'engineer_idle',
      'engineer_calibrate',
      'rider_kid_walk',
      'rider_adult_walk',
      'rider_vip_run',
    ];
    for (const key of animKeys) {
      if (this.anims.exists(key)) {
        this.hasPackedAnims.add(key);
      }
      const data = this.cache.json.get(`${key}__anims`) as
        | { origin?: [number, number]; cycleSeconds?: number; strideHeights?: number }
        | undefined;
      if (data) {
        this.animMetas.set(key, {
          origin: Array.isArray(data.origin) ? data.origin : DEFAULT_ANIM_META.origin,
          cycleSeconds: typeof data.cycleSeconds === 'number' ? data.cycleSeconds : DEFAULT_ANIM_META.cycleSeconds,
          strideHeights: typeof data.strideHeights === 'number' ? data.strideHeights : DEFAULT_ANIM_META.strideHeights,
        });
      }
    }
  }

  private getAnimMeta(key: string): AnimMeta {
    return this.animMetas.get(key) ?? DEFAULT_ANIM_META;
  }

  private layoutWorld(w: number, h: number): void {
    if (!this.bg || !this.gateSprite || !this.engineerSprite) return;

    // Cover-scale park backdrop
    const bgTexW = this.bg.width || 2048;
    const bgTexH = this.bg.height || 1024;
    const coverScale = Math.max(w / bgTexW, h / bgTexH);
    this.bg.setPosition(w * 0.5, h * 0.46).setScale(coverScale);

    // Compute ground line safely on the stone walkway above bottom console deck
    const isCompact = h <= 460;
    this.groundY = isCompact ? h * 0.70 : h * 0.76;
    this.worldScale = Phaser.Math.Clamp(h / 720, 0.58, 1.15);

    this.gateX = w * 0.66;
    this.engineerX = Math.min(w - 58 * this.worldScale, this.gateX + 145 * this.worldScale);

    this.gateSprite.setPosition(this.gateX, this.groundY + 6 * this.worldScale);
    this.gateSprite.setScale(0.56 * this.worldScale);

    this.engineerSprite.setPosition(this.engineerX, this.groundY);
    this.engineerSprite.setScale(this.worldScale);

    // Reposition active riders onto updated groundY
    for (const r of this.activeRiders) {
      r.sprite.setY(this.groundY);
      r.sprite.setScale(this.worldScale);
    }

    this.layoutUnlockedSkyline(w, h);
  }

  private rebuildUnlockedSkyline(): void {
    for (const c of this.unlockedBadges) c.destroy();
    this.unlockedBadges = [];

    const count = Math.min(this.blueprints, ATTRACTIONS.length);
    for (let i = 0; i < count; i++) {
      const ride = ATTRACTIONS[i];
      const container = this.add.container(0, 0).setDepth(6);
      const plate = this.add.circle(0, 0, 34, 0x10325c, 0.85).setStrokeStyle(3, 0xfbbf24);
      const icon = this.add.image(0, 0, 'ride_icons', ride.iconFrame).setScale(0.115);
      container.add([plate, icon]);
      this.unlockedBadges.push(container);
    }
    this.layoutUnlockedSkyline(this.scale.width, this.scale.height);
  }

  private layoutUnlockedSkyline(w: number, h: number): void {
    const startY = h <= 460 ? 64 : 96;
    const spacing = h <= 460 ? 54 : 74;
    const startX = 48;
    const s = h <= 460 ? 0.72 : 0.95;
    this.unlockedBadges.forEach((c, idx) => {
      c.setPosition(startX + idx * spacing, startY).setScale(s);
    });
  }

  public startGame(): void {
    if (!this.hud) return;
    this.audio.unlockAndStartBgm();
    this.audio.play('laser_lock');

    this.screen = 'playing';
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.blueprints = 0;
    this.streak = 0;
    this.clearActiveRiders();
    this.rebuildUnlockedSkyline();

    this.hud.showPlaying();
    this.hud.clearFeedback();
    this.startWave(1);
  }

  private startWave(waveNum: number): void {
    this.wave = waveNum;
    this.currentRule = getWaveRule(waveNum);
    this.phase = 'configuring';
    this.laserColorMode = 'idle';
    this.clearActiveRiders();
    this.riderQueue = [];
    this.spawnTimer = 0;
    this.phaseTimer = 0;

    // Start player with a neutral non-spoiler boundary/circle/ray
    const midTick = Math.round(((this.currentRule.minTick + this.currentRule.maxTick) * 0.5) / this.currentRule.tickStep) * this.currentRule.tickStep;
    const startBoundary =
      midTick === this.currentRule.boundary
        ? Math.max(this.currentRule.minTick, midTick - this.currentRule.tickStep * 2)
        : midTick;
    this.gate = {
      boundary: startBoundary,
      circle: this.currentRule.expectedCircle === 'closed' ? 'open' : 'closed',
      ray: this.currentRule.expectedRay === 'right' ? 'left' : 'right',
      locked: false,
    };

    // If this wave has a V.I.P. Express Rush, launch the V.I.P. immediately during configuring!
    if (this.currentRule.hasVipRush && this.currentRule.riders.length > 0) {
      const vipSpec = this.currentRule.riders[0];
      this.riderQueue = this.currentRule.riders.slice(1);
      this.spawnRider(vipSpec, true);
      this.hud.setVipBanner(true);
      this.audio.play('vip_siren');
    } else {
      this.hud.setVipBanner(false);
    }

    this.syncHud();
  }

  public setBoundary(val: number): void {
    if (!this.hud || this.screen !== 'playing' || this.phase !== 'configuring' || this.gate.locked) return;
    const clamped = Math.max(this.currentRule.minTick, Math.min(this.currentRule.maxTick, val));
    if (clamped !== this.gate.boundary) {
      this.gate.boundary = clamped;
      this.audio.play('click', { jitter: 0.05 });
      this.syncHud();
    }
  }

  public setGateDirect(boundary: number, circle: CircleType, ray: RayDir): void {
    if (!this.hud || this.screen !== 'playing' || this.phase !== 'configuring' || this.gate.locked) return;
    this.gate.boundary = Math.max(this.currentRule.minTick, Math.min(this.currentRule.maxTick, boundary));
    this.gate.circle = circle;
    this.gate.ray = ray;
    this.syncHud();
  }

  public toggleCircle(): void {
    if (!this.hud || this.screen !== 'playing' || this.phase !== 'configuring' || this.gate.locked) return;
    this.gate.circle = this.gate.circle === 'closed' ? 'open' : 'closed';
    this.audio.play('toggle', { rate: this.gate.circle === 'closed' ? 1.08 : 0.92 });
    this.syncHud();
  }

  public toggleRay(): void {
    if (!this.hud || this.screen !== 'playing' || this.phase !== 'configuring' || this.gate.locked) return;
    this.gate.ray = this.gate.ray === 'right' ? 'left' : 'right';
    this.audio.play('toggle', { rate: this.gate.ray === 'right' ? 1.12 : 0.88 });
    this.syncHud();
  }

  public lockGate(): void {
    if (!this.hud || this.screen !== 'playing' || this.phase !== 'configuring' || this.gate.locked) return;
    this.gate.locked = true;
    this.phase = 'testing';
    this.laserColorMode = 'locked';
    this.hud.setVipBanner(false);
    this.audio.play('laser_lock');
    this.playEngineerCalibrate();

    // Queue remaining riders if not already spawned via VIP rush
    if (!this.currentRule.hasVipRush) {
      this.riderQueue = [...this.currentRule.riders];
      this.spawnTimer = 0.05;
    } else {
      // V.I.P. is already running; remaining riders follow shortly after
      this.spawnTimer = 1.05;
    }

    this.syncHud();
  }

  private playEngineerCalibrate(): void {
    if (this.hasPackedAnims.has('engineer_calibrate')) {
      const meta = this.getAnimMeta('engineer_calibrate');
      this.engineerSprite.setOrigin(meta.origin[0], meta.origin[1]);
      this.engineerSprite.play('engineer_calibrate');
      this.engineerSprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
        if (this.hasPackedAnims.has('engineer_idle') && this.engineerSprite.active) {
          const idleMeta = this.getAnimMeta('engineer_idle');
          this.engineerSprite.setOrigin(idleMeta.origin[0], idleMeta.origin[1]);
          this.engineerSprite.play('engineer_idle');
        }
      });
    }
  }

  private spawnRider(spec: RiderSpec, isVipRush: boolean): void {
    const animKey =
      spec.kind === 'vip'
        ? 'rider_vip_run'
        : spec.kind === 'kid'
          ? 'rider_kid_walk'
          : 'rider_adult_walk';
    const staticKey =
      spec.kind === 'vip'
        ? 'rider_vip_static'
        : spec.kind === 'kid'
          ? 'rider_kid_static'
          : 'rider_adult_static';

    const startX = -55;
    const useAnim = this.hasPackedAnims.has(animKey);
    const sprite = this.add
      .sprite(startX, this.groundY, useAnim ? `${animKey}__f000` : staticKey)
      .setDepth(13)
      .setScale(this.worldScale);

    // Compute movement speed (VIP sprints faster, but during rush gives ~5.5s across screen)
    const distToGate = Math.max(360, this.gateX - startX);
    const speed = isVipRush
      ? distToGate / 5.8
      : spec.kind === 'vip'
        ? 245 * this.worldScale
        : 165 * this.worldScale;

    if (useAnim) {
      const meta = this.getAnimMeta(animKey);
      sprite.setOrigin(meta.origin[0], meta.origin[1]);
      sprite.play(animKey);
      const bodyH = (spec.kind === 'kid' ? 135 : 162) * this.worldScale;
      const rate = Phaser.Math.Clamp((speed * meta.cycleSeconds) / (meta.strideHeights * bodyH), 0.65, 1.9);
      sprite.anims.timeScale = rate;
    } else {
      sprite.setOrigin(0.5, 1.0);
    }

    // Measurement badge floating above rider's head
    const badgeContainer = this.add.container(startX, this.groundY - 175 * this.worldScale).setDepth(18);
    const bgColor = spec.isVip ? 0x7e22ce : 0x10325c;
    const borderColor = spec.isVip ? 0xfde047 : 0x38bdf8;
    const labelText = `${spec.isVip ? '⚡ ' : ''}${spec.value} ${this.currentRule.unit}`;

    const pillW = Math.max(82, labelText.length * 10 + 22);
    const pillBg = this.add
      .rectangle(0, 0, pillW, 30, bgColor, 0.94)
      .setStrokeStyle(2.5, borderColor);
    const txt = this.add
      .text(0, 0, labelText, {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color: spec.isVip ? '#fef08a' : '#ffffff',
      })
      .setOrigin(0.5, 0.5);
    badgeContainer.add([pillBg, txt]);

    this.activeRiders.push({
      spec,
      sprite,
      badgeContainer,
      speed,
      state: 'approaching',
      evaluated: false,
      isVipRush,
      animKey,
    });
  }

  private clearActiveRiders(): void {
    for (const r of this.activeRiders) {
      r.sprite.destroy();
      r.badgeContainer.destroy();
    }
    this.activeRiders = [];
  }

  private onKeyDown(e: KeyboardEvent): void {
    if (e.code === 'KeyM') {
      const muted = this.audio.toggleMute();
      this.hud.setMuteIcon(muted);
      return;
    }

    if (this.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.startGame();
      return;
    }

    if (this.screen === 'gameover' && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      this.startGame();
      return;
    }

    if (this.screen !== 'playing' || this.phase !== 'configuring' || this.gate.locked) return;

    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      e.preventDefault();
      this.setBoundary(this.gate.boundary - this.currentRule.tickStep);
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      e.preventDefault();
      this.setBoundary(this.gate.boundary + this.currentRule.tickStep);
    } else if (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyC' || e.code === 'KeyO') {
      e.preventDefault();
      this.toggleCircle();
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS' || e.code === 'KeyQ' || e.code === 'KeyE') {
      e.preventDefault();
      this.toggleRay();
    } else if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      this.lockGate();
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.laserPulse += dt * 4.5;
    this.drawLaserBeam();
    this.updateConfetti(dt);

    if (this.screen !== 'playing') return;

    // Spawn queued riders during testing
    if (this.phase === 'testing' && this.riderQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.riderQueue.shift()!;
        this.spawnRider(next, false);
        this.spawnTimer = 1.15;
      }
    }

    // Update active riders
    let waveErrorTriggered = false;
    for (let i = this.activeRiders.length - 1; i >= 0; i--) {
      const r = this.activeRiders[i];
      const headOffset = (r.spec.kind === 'kid' ? 148 : 178) * this.worldScale;

      if (r.state === 'approaching') {
        r.sprite.x += r.speed * dt;
        // Check if rider reached turnstile gate
        if (r.sprite.x >= this.gateX - 24 * this.worldScale && !r.evaluated) {
          r.evaluated = true;

          // If V.I.P. arrived while still configuring, auto-lock whatever the player dialed in!
          if (!this.gate.locked) {
            this.gate.locked = true;
            this.phase = 'testing';
            this.laserColorMode = 'locked';
            this.hud.setVipBanner(false);
            this.syncHud();
          }

          const expectedAllowed = evaluateInequality(
            r.spec.value,
            this.currentRule.boundary,
            this.currentRule.expectedCircle,
            this.currentRule.expectedRay
          );
          const playerAllowed = evaluateInequality(
            r.spec.value,
            this.gate.boundary,
            this.gate.circle,
            this.gate.ray
          );

          if (expectedAllowed === playerAllowed) {
            const pts = r.spec.isVip ? 250 : 100;
            this.score += pts;
            this.streak += 1;

            if (expectedAllowed) {
              r.state = 'passed';
              this.audio.play('ding');
              this.audio.play('confetti', { volume: 0.55 });
              this.spawnConfetti(this.gateX, this.groundY - 95 * this.worldScale, r.spec.isVip ? 26 : 16);
              this.spawnFloatingText(
                this.gateX,
                this.groundY - 155 * this.worldScale,
                r.spec.isVip ? `V.I.P. PASS! +${pts}` : `SAFE PASS! +${pts}`,
                '#10b981'
              );
            } else {
              r.state = 'turned_away';
              r.sprite.setFlipX(true);
              this.audio.play('turnaway');
              this.spawnFloatingText(
                this.gateX,
                this.groundY - 155 * this.worldScale,
                `BLOCKED! +${pts}`,
                '#38bdf8'
              );
            }
            this.syncHud();
          } else {
            // Safety violation!
            r.state = 'error_stop';
            waveErrorTriggered = true;
            this.handleGateViolation(r.spec.value, playerAllowed);
            break;
          }
        }
      } else if (r.state === 'passed') {
        r.sprite.x += r.speed * 1.15 * dt;
      } else if (r.state === 'turned_away') {
        r.sprite.x -= r.speed * 1.1 * dt;
      }

      r.badgeContainer.setPosition(r.sprite.x, this.groundY - headOffset);

      // Cull off-screen completed riders
      if (
        (r.state === 'passed' && r.sprite.x > this.scale.width + 80) ||
        (r.state === 'turned_away' && r.sprite.x < -90)
      ) {
        r.sprite.destroy();
        r.badgeContainer.destroy();
        this.activeRiders.splice(i, 1);
      }
    }

    if (waveErrorTriggered) return;

    // Check wave completion
    if (this.phase === 'testing' && this.riderQueue.length === 0 && this.activeRiders.length === 0) {
      this.completeWave();
    }

    // Handle feedback / transition timers
    if (this.phase === 'feedback') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        if (this.lives <= 0) {
          this.triggerGameOver();
        } else {
          // Retry same wave cleanly
          this.startWave(this.wave);
        }
      }
    } else if (this.phase === 'transition') {
      this.phaseTimer -= dt;
      if (this.phaseTimer <= 0) {
        this.startWave(this.wave + 1);
      }
    }
  }

  private handleGateViolation(riderValue: number, playerAllowed: boolean): void {
    this.phase = 'feedback';
    this.phaseTimer = 2.4;
    this.laserColorMode = 'error';
    this.lives = Math.max(0, this.lives - 1);
    this.streak = 0;
    this.riderQueue = [];

    this.audio.play('buzzer');
    this.cameras.main.shake(200, 0.008);

    const headline = playerAllowed ? 'UNSAFE RIDER ADMITTED!' : 'VALID RIDER BLOCKED!';
    this.spawnFloatingText(this.gateX, this.groundY - 165 * this.worldScale, headline, '#f43f5e');

    const reason = diagnoseGateError(this.currentRule, this.gate, riderValue);
    this.hud.showFeedback(`${headline} ${reason}`, 'error', 3600);
    this.syncHud();
  }

  private completeWave(): void {
    this.phase = 'transition';
    this.phaseTimer = 1.45;
    this.score += 150;

    // Check attraction blueprint unlock every 2 waves (waves 2, 4, 6, 8)
    let unlockedRide: (typeof ATTRACTIONS)[number] | null = null;
    for (let i = 0; i < ATTRACTIONS.length; i++) {
      if (this.wave >= ATTRACTIONS[i].unlockAtWave && this.blueprints < i + 1) {
        this.blueprints = i + 1;
        unlockedRide = ATTRACTIONS[i];
      }
    }

    if (unlockedRide) {
      this.audio.play('unlock');
      this.spawnConfetti(this.gateX, this.groundY - 140 * this.worldScale, 36);
      this.hud.showUnlockBanner(unlockedRide.name, unlockedRide.tagline);
      this.rebuildUnlockedSkyline();
    } else {
      this.audio.play('confetti');
      this.hud.showFeedback(`Wave ${this.wave} Cleared! +150 Safety Bonus`, 'success', 1400);
    }

    // Persist best stats
    const updated: SaveProgress = {
      schemaVersion: 1,
      highScore: Math.max(this.progress.highScore, this.score),
      bestWave: Math.max(this.progress.bestWave, this.wave),
      unlockedBlueprints: Math.max(this.progress.unlockedBlueprints, this.blueprints),
    };
    this.progress = updated;
    saveProgress(updated);
    this.syncHud();
  }

  private triggerGameOver(): void {
    this.screen = 'gameover';
    this.clearActiveRiders();
    this.hud.setVipBanner(false);
    const updated: SaveProgress = {
      schemaVersion: 1,
      highScore: Math.max(this.progress.highScore, this.score),
      bestWave: Math.max(this.progress.bestWave, this.wave),
      unlockedBlueprints: Math.max(this.progress.unlockedBlueprints, this.blueprints),
    };
    this.progress = updated;
    saveProgress(updated);
    this.hud.showGameOver(this.score, updated.highScore, this.blueprints, this.wave);
  }

  private drawLaserBeam(): void {
    if (!this.laserGfx) return;
    this.laserGfx.clear();

    const color =
      this.laserColorMode === 'error'
        ? 0xf43f5e
        : this.laserColorMode === 'locked'
          ? 0x10b981
          : 0x22d3ee;
    const pulse = 0.65 + 0.35 * Math.sin(this.laserPulse);

    // Beam from engineer's calibrator tool to turnstile emitter
    const startX = this.engineerX - 24 * this.worldScale;
    const startY = this.groundY - 78 * this.worldScale;
    const endX = this.gateX + 34 * this.worldScale;
    const endY = this.groundY - 86 * this.worldScale;

    this.laserGfx.lineStyle(8 * this.worldScale, color, 0.25 * pulse);
    this.laserGfx.beginPath();
    this.laserGfx.moveTo(startX, startY);
    this.laserGfx.lineTo(endX, endY);
    this.laserGfx.strokePath();

    this.laserGfx.lineStyle(3 * this.worldScale, color, 0.9);
    this.laserGfx.beginPath();
    this.laserGfx.moveTo(startX, startY);
    this.laserGfx.lineTo(endX, endY);
    this.laserGfx.strokePath();

    // Vertical laser scan curtain inside the turnstile arch
    const gateTop = this.groundY - 125 * this.worldScale;
    const gateBot = this.groundY - 8 * this.worldScale;
    this.laserGfx.lineStyle(6 * this.worldScale, color, 0.22 * pulse);
    this.laserGfx.beginPath();
    this.laserGfx.moveTo(this.gateX, gateTop);
    this.laserGfx.lineTo(this.gateX, gateBot);
    this.laserGfx.strokePath();

    this.laserGfx.lineStyle(2.5 * this.worldScale, color, 0.85);
    this.laserGfx.beginPath();
    this.laserGfx.moveTo(this.gateX, gateTop);
    this.laserGfx.lineTo(this.gateX, gateBot);
    this.laserGfx.strokePath();
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = [0xfbbf24, 0x22d3ee, 0xf43f5e, 0x10b981, 0xa855f7, 0xffffff];
    for (let i = 0; i < count; i++) {
      const angle = Phaser.Math.FloatBetween(-Math.PI * 0.9, -Math.PI * 0.1);
      const speed = Phaser.Math.FloatBetween(130, 310);
      const rect = this.add
        .rectangle(x, y, Phaser.Math.Between(6, 11), Phaser.Math.Between(5, 9), colors[i % colors.length])
        .setDepth(22);
      this.confetti.push({
        rect,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 60,
        rotSpeed: Phaser.Math.FloatBetween(-8, 8),
        life: Phaser.Math.FloatBetween(0.75, 1.35),
      });
    }
  }

  private updateConfetti(dt: number): void {
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const p = this.confetti[i];
      p.life -= dt;
      p.vy += 480 * dt;
      p.rect.x += p.vx * dt;
      p.rect.y += p.vy * dt;
      p.rect.rotation += p.rotSpeed * dt;
      p.rect.setAlpha(Math.max(0, Math.min(1, p.life * 2)));
      if (p.life <= 0) {
        p.rect.destroy();
        this.confetti.splice(i, 1);
      }
    }
  }

  private spawnFloatingText(x: number, y: number, msg: string, colorHex: string): void {
    const txt = this.add
      .text(x, y, msg, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: `${Math.round(22 * this.worldScale)}px`,
        color: colorHex,
        stroke: '#0c2444',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(24);

    this.tweens.add({
      targets: txt,
      y: y - 48 * this.worldScale,
      alpha: 0,
      duration: 1050,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  private syncHud(): void {
    if (!this.hud) return;
    this.hud.syncState(this.getSnapshot(), this.currentRule);
  }

  public getSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      highScore: Math.max(this.progress.highScore, this.score),
      lives: this.lives,
      wave: this.wave,
      blueprints: this.blueprints,
      streak: this.streak,
      gate: { ...this.gate },
      target: {
        boundary: this.currentRule.boundary,
        circle: this.currentRule.expectedCircle,
        ray: this.currentRule.expectedRay,
        operator: this.currentRule.operator,
        ruleText: `${this.currentRule.phrasePrefix} ${this.currentRule.boundary} ${this.currentRule.unit}`,
      },
      player: {
        x: Math.round(this.engineerX),
        y: Math.round(this.groundY),
      },
      activeRiders: this.activeRiders.length,
    };
  }
}
