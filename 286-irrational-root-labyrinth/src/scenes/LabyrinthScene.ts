import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave, setTouchControls } from '@pillowfort/web-kit/platform';
import { CHAMBERS } from '../puzzles';
import type { GameAudio } from '../audio';
import type { PuzzleOverlay } from '../ui/PuzzleOverlay';
import type {
  ChamberDoorPlacement,
  ChamberSpec,
  GameDebugState,
  SavedProgress,
  ScreenState,
} from '../types';

interface AnimMeta {
  origin: [number, number];
  frameW: number;
  frameH: number;
  cycleSeconds: number;
  strideHeights: number;
  durationSeconds: number;
}

interface DoorEntity {
  placement: ChamberDoorPlacement;
  sprite: Phaser.GameObjects.Sprite;
  plaqueBg: Phaser.GameObjects.Rectangle;
  plaqueText: Phaser.GameObjects.Text;
  runeGlow: Phaser.GameObjects.Image;
  unlocked: boolean;
}

interface GolemEntity {
  sprite: Phaser.Physics.Arcade.Sprite;
  alertText: Phaser.GameObjects.Text;
  eyeGlow: Phaser.GameObjects.Image;
  minX: number;
  maxX: number;
  patrolSpeed: number;
  chaseSpeed: number;
  dir: number;
  alertTimer: number;
  currentAnim: string;
}

const DEFAULT_SAVE: SavedProgress = {
  schemaVersion: 1,
  highScore: 0,
  highestChamber: 0,
};

const FLOOR_H = 112;
const PLAYER_BODY_W = 48;
const PLAYER_BODY_H = 118;
const GOLEM_BODY_W = 86;
const GOLEM_BODY_H = 152;
const MAX_LIVES = 4;

export class LabyrinthScene extends Phaser.Scene {
  private audio!: GameAudio;
  private ui!: PuzzleOverlay;

  private screenState: ScreenState = 'title';
  private chamberIndex = 0;
  private score = 0;
  private highScore = 0;
  private lives = MAX_LIVES;

  private worldWidth = 2600;
  private groundY = 580;

  // Background layers
  private bgFar!: Phaser.GameObjects.TileSprite;
  private bgMid!: Phaser.GameObjects.TileSprite;
  private floorTile!: Phaser.GameObjects.TileSprite;
  private groundPlatform!: Phaser.GameObjects.Rectangle;
  private groundBody!: Phaser.Physics.Arcade.StaticGroup;

  // Entities
  private player!: Phaser.Physics.Arcade.Sprite;
  private playerAnim = '';
  private playerHurtTimer = 0;
  private playerInvulnTimer = 0;
  private lanternGlow!: Phaser.GameObjects.Image;
  private darknessOverlay!: Phaser.GameObjects.Rectangle;

  private doors: DoorEntity[] = [];
  private golems: GolemEntity[] = [];
  private exitPortal!: Phaser.GameObjects.Image;
  private exitPlaque!: Phaser.GameObjects.Text;
  private dustMotes: { obj: Phaser.GameObjects.Arc; baseY: number; phase: number; speed: number }[] = [];

  // Input
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keyA!: Phaser.Input.Keyboard.Key;
  private keyD!: Phaser.Input.Keyboard.Key;
  private keyW!: Phaser.Input.Keyboard.Key;
  private keyE!: Phaser.Input.Keyboard.Key;
  private keySpace!: Phaser.Input.Keyboard.Key;

  private animMeta = new Map<string, AnimMeta>();
  private nearestLock: DoorEntity | null = null;
  private nearExit = false;
  private unsubAutoSave: (() => void) | null = null;
  private resizeHandler: ((gameSize: Phaser.Structs.Size) => void) | null = null;

  constructor() {
    super({ key: 'LabyrinthScene' });
  }

  init(): void {
    this.audio = this.registry.get('audio') as GameAudio;
    this.ui = this.registry.get('ui') as PuzzleOverlay;
    this.bgFar = undefined as unknown as Phaser.GameObjects.TileSprite;
    this.bgMid = undefined as unknown as Phaser.GameObjects.TileSprite;
    this.floorTile = undefined as unknown as Phaser.GameObjects.TileSprite;
    this.groundPlatform = undefined as unknown as Phaser.GameObjects.Rectangle;
    this.groundBody = undefined as unknown as Phaser.Physics.Arcade.StaticGroup;
    this.player = undefined as unknown as Phaser.Physics.Arcade.Sprite;
    this.lanternGlow = undefined as unknown as Phaser.GameObjects.Image;
    this.darknessOverlay = undefined as unknown as Phaser.GameObjects.Rectangle;
    this.exitPortal = undefined as unknown as Phaser.GameObjects.Image;
    this.exitPlaque = undefined as unknown as Phaser.GameObjects.Text;
    this.doors = [];
    this.golems = [];
    this.dustMotes = [];
    this.nearestLock = null;
    this.nearExit = false;
    this.playerHurtTimer = 0;
    this.playerInvulnTimer = 0;
    this.playerAnim = '';
  }

  create(): void {
    this.parseAnimationMetadata();
    this.ensureGlowTextures();
    this.setupInput();

    // Load saved high score asynchronously
    loadState<SavedProgress>('irrational_root_save', DEFAULT_SAVE).then((saved) => {
      if (saved && Number.isFinite(saved.highScore)) {
        this.highScore = Math.max(this.highScore, saved.highScore);
      }
    });

    this.unsubAutoSave = registerAutoSave(
      () => ({
        irrational_root_save: {
          schemaVersion: 1,
          highScore: Math.max(this.highScore, this.score),
          highestChamber: this.chamberIndex,
        },
      }),
      { intervalMs: 12000 },
    );

    this.buildChamber(0);

    // Responsive layout
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutViewport(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);
    this.layoutViewport(this.scale.width, this.scale.height);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = null;
      }
      this.unsubAutoSave?.();
      this.unsubAutoSave = null;
      setTouchControls(null);
    });

    this.registerDebugHandle();
    this.ui.setReady();
    this.ui.showTitle();
    this.syncHud();
  }

  private parseAnimationMetadata(): void {
    const keys = [
      'explorer_idle',
      'explorer_walk',
      'explorer_hurt',
      'golem_idle',
      'golem_walk',
      'golem_chase',
    ];
    for (const key of keys) {
      const json = this.cache.json.get(`${key}__anims`) as any;
      const origin: [number, number] =
        Array.isArray(json?.origin) && json.origin.length === 2
          ? [Number(json.origin[0]), Number(json.origin[1])]
          : [0.5, 1.0];
      const texSize: [number, number] =
        Array.isArray(json?.textureSize) && json.textureSize.length === 2
          ? [Number(json.textureSize[0]), Number(json.textureSize[1])]
          : [256, 256];
      const animDef = Array.isArray(json?.anims) ? json.anims[0] : null;
      const frameCount = animDef?.frames?.length ?? 8;
      const frameRate = Number(animDef?.frameRate) || 12;
      const cycleSeconds = Number(json?.cycleSeconds) || frameCount / frameRate;
      const strideHeights = Number(json?.strideHeights) || (key.includes('chase') ? 1.6 : 0.9);
      this.animMeta.set(key, {
        origin,
        frameW: texSize[0],
        frameH: texSize[1],
        cycleSeconds,
        strideHeights,
        durationSeconds: frameCount / frameRate,
      });
    }
  }

  private ensureGlowTextures(): void {
    if (!this.textures.exists('lantern_glow')) {
      const tex = this.textures.createCanvas('lantern_glow', 256, 256);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
        grad.addColorStop(0, 'rgba(255, 232, 150, 0.95)');
        grad.addColorStop(0.32, 'rgba(92, 245, 176, 0.42)');
        grad.addColorStop(0.7, 'rgba(42, 160, 120, 0.14)');
        grad.addColorStop(1, 'rgba(10, 30, 26, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);
        tex.refresh();
      }
    }
    if (!this.textures.exists('emerald_glow')) {
      const tex = this.textures.createCanvas('emerald_glow', 160, 160);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(80, 80, 6, 80, 80, 78);
        grad.addColorStop(0, 'rgba(84, 255, 186, 0.85)');
        grad.addColorStop(0.5, 'rgba(30, 195, 130, 0.25)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 160, 160);
        tex.refresh();
      }
    }
    if (!this.textures.exists('alert_glow')) {
      const tex = this.textures.createCanvas('alert_glow', 128, 128);
      if (tex) {
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        grad.addColorStop(0, 'rgba(255, 90, 70, 0.95)');
        grad.addColorStop(0.5, 'rgba(255, 60, 40, 0.28)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);
        tex.refresh();
      }
    }
  }

  private setupInput(): void {
    const kb = this.input.keyboard!;
    this.cursors = kb.createCursorKeys();
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  private clearChamberObjects(): void {
    this.playerAnim = '';
    this.bgFar?.destroy();
    this.bgMid?.destroy();
    this.floorTile?.destroy();
    this.groundPlatform?.destroy();
    if (this.groundBody && (this.groundBody as any).children) {
      this.groundBody.clear(true, true);
    }
    this.player?.destroy();
    this.lanternGlow?.destroy();
    this.darknessOverlay?.destroy();
    this.exitPortal?.destroy();
    this.exitPlaque?.destroy();

    for (const d of this.doors) {
      d.sprite.destroy();
      d.plaqueBg.destroy();
      d.plaqueText.destroy();
      d.runeGlow.destroy();
    }
    this.doors = [];

    for (const g of this.golems) {
      g.sprite.destroy();
      g.alertText.destroy();
      g.eyeGlow.destroy();
    }
    this.golems = [];

    for (const m of this.dustMotes) {
      m.obj.destroy();
    }
    this.dustMotes = [];
  }

  private getFloorHeight(viewH: number): number {
    return viewH < 480 ? 62 : FLOOR_H;
  }

  private buildChamber(index: number): void {
    this.clearChamberObjects();
    this.chamberIndex = index;
    const spec: ChamberSpec = CHAMBERS[index];
    this.worldWidth = spec.worldWidth;
    const viewH = Math.max(360, this.scale.height);
    const floorH = this.getFloorHeight(viewH);
    this.groundY = viewH - floorH;

    this.physics.world.setBounds(0, 0, this.worldWidth, viewH + 200);

    // 1. Far & Mid Parallax Backgrounds (screen-locked TileSprites scrolled manually by camera.scrollX)
    this.bgFar = this.add
      .tileSprite(0, 0, this.scale.width, viewH, 'ruin_far')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(0);
    const farScale = Math.max(viewH / 1024, 0.55);
    this.bgFar.setTileScale(farScale, farScale);

    this.bgMid = this.add
      .tileSprite(0, 0, this.scale.width, viewH, 'ruin_mid')
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(2)
      .setAlpha(0.92);
    const midScale = Math.max(viewH / 1024, 0.55);
    this.bgMid.setTileScale(midScale, midScale);

    // 2. Carved Stone Floor TileSprite + Static Physics Collider
    this.floorTile = this.add
      .tileSprite(0, this.groundY, this.worldWidth, FLOOR_H + 120, 'stone_floor')
      .setOrigin(0, 0)
      .setDepth(6);
    this.floorTile.setTileScale(0.28, 0.28);

    this.groundBody = this.physics.add.staticGroup();
    this.groundPlatform = this.add.rectangle(
      this.worldWidth / 2,
      this.groundY + 56,
      this.worldWidth,
      112,
      0x000000,
      0,
    );
    this.groundBody.add(this.groundPlatform);

    // Ambient floating emerald dust motes
    for (let i = 0; i < 36; i++) {
      const mx = Phaser.Math.Between(80, this.worldWidth - 80);
      const my = Phaser.Math.Between(90, this.groundY - 40);
      const r = Phaser.Math.FloatBetween(1.8, 3.8);
      const mote = this.add.circle(mx, my, r, 0x34f5a8, Phaser.Math.FloatBetween(0.25, 0.65)).setDepth(5);
      this.dustMotes.push({
        obj: mote,
        baseY: my,
        phase: Math.random() * Math.PI * 2,
        speed: Phaser.Math.FloatBetween(0.8, 1.8),
      });
    }

    // 3. Root Doors & Vault Gates
    const plaqueOffsetY = viewH < 480 ? 202 : 232;
    const doorScale = viewH < 480 ? 0.82 : 0.94;
    for (const d of spec.doors) {
      const isRoot = d.type === 'root';
      const texKey = isRoot ? 'root_door' : 'vault_gate';
      const sprite = this.add
        .sprite(d.x, this.groundY + 4, texKey, 0)
        .setOrigin(0.5, 1)
        .setScale(doorScale)
        .setDepth(8);

      const runeGlow = this.add
        .image(d.x, this.groundY - 120, 'emerald_glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0.55)
        .setScale(1.25)
        .setDepth(7);

      const labelText = isRoot ? d.rootPuzzle!.label : 'R / I VAULT';
      const plaqueBg = this.add
        .rectangle(d.x, this.groundY - plaqueOffsetY, isRoot ? 112 : 152, 34, 0x101c20, 0.92)
        .setStrokeStyle(2, 0x34f5a8, 0.9)
        .setDepth(12);
      const plaqueText = this.add
        .text(d.x, this.groundY - plaqueOffsetY, labelText, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '17px',
          color: '#7affc9',
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(13);

      this.doors.push({
        placement: d,
        sprite,
        plaqueBg,
        plaqueText,
        runeGlow,
        unlocked: false,
      });
    }

    // 4. Exit Sanctuary Portal
    this.exitPortal = this.add
      .image(spec.exitX, this.groundY + 6, 'exit_portal')
      .setOrigin(0.5, 1)
      .setScale(viewH < 480 ? 0.5 : 0.58)
      .setAlpha(0.45)
      .setTint(0x6b8285)
      .setDepth(8);

    this.exitPlaque = this.add
      .text(spec.exitX, this.groundY - plaqueOffsetY, 'SEALED EXIT', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        color: '#f7c552',
        backgroundColor: '#101a1e',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5, 0.5)
      .setDepth(12);

    // 5. Player Explorer
    this.player = this.physics.add.sprite(spec.spawnX, this.groundY - 2, 'explorer_idle__f000');
    this.player.setDepth(15);
    this.player.setCollideWorldBounds(true);
    this.player.setGravityY(1150);
    this.player.setMaxVelocity(290, 720);
    this.playPlayerAnim('explorer_idle');
    this.physics.add.collider(this.player, this.groundBody);

    // Lantern radial glow attached to player
    this.lanternGlow = this.add
      .image(this.player.x + 28, this.player.y - 72, 'lantern_glow')
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(16)
      .setAlpha(0.75)
      .setScale(1.8);

    // Subtle atmospheric darkness veil that deepens as lantern segments dim
    this.darknessOverlay = this.add
      .rectangle(0, 0, this.scale.width, viewH, 0x050c0f, 0.14)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(14);

    // 6. Roving Ancient Stone Golems
    for (const gp of spec.golems) {
      const gs = this.physics.add.sprite(gp.x, this.groundY - 2, 'golem_walk__f000');
      gs.setDepth(14);
      gs.setCollideWorldBounds(true);
      gs.setGravityY(1100);
      this.physics.add.collider(gs, this.groundBody);

      const alertText = this.add
        .text(gp.x, this.groundY - 195, '!', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '28px',
          color: '#ff5b5b',
          stroke: '#1a0a0a',
          strokeThickness: 5,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(18)
        .setVisible(false);

      const eyeGlow = this.add
        .image(gp.x, this.groundY - 135, 'alert_glow')
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(15)
        .setAlpha(0)
        .setScale(1.1);

      const entity: GolemEntity = {
        sprite: gs,
        alertText,
        eyeGlow,
        minX: gp.minX,
        maxX: gp.maxX,
        patrolSpeed: gp.patrolSpeed,
        chaseSpeed: gp.chaseSpeed,
        dir: 1,
        alertTimer: 0,
        currentAnim: '',
      };
      this.playGolemAnim(entity, 'golem_walk');
      this.golems.push(entity);

      this.physics.add.overlap(this.player, gs, () => this.onGolemHitPlayer(entity));
    }

    // Camera setup
    this.cameras.main.setBounds(0, 0, this.worldWidth, viewH);
    this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
    this.updateLanternVisuals();
    this.updateExitVisuals();
    this.syncHud();
  }

  private layoutViewport(w: number, h: number): void {
    const viewH = Math.max(360, h);
    const oldGroundY = this.groundY;
    const floorH = this.getFloorHeight(viewH);
    this.groundY = viewH - floorH;
    const dy = this.groundY - oldGroundY;
    const plaqueOffsetY = viewH < 480 ? 202 : 232;
    const doorScale = viewH < 480 ? 0.82 : 0.94;

    if (this.bgFar) {
      this.bgFar.setSize(w, viewH);
      const farScale = Math.max(viewH / 1024, 0.45);
      this.bgFar.setTileScale(farScale, farScale);
    }
    if (this.bgMid) {
      this.bgMid.setSize(w, viewH);
      const midScale = Math.max(viewH / 1024, 0.45);
      this.bgMid.setTileScale(midScale, midScale);
    }
    if (this.floorTile) {
      this.floorTile.setPosition(0, this.groundY);
      this.floorTile.setSize(this.worldWidth, floorH + 120);
    }
    if (this.groundPlatform && this.groundPlatform.body) {
      this.groundPlatform.setPosition(this.worldWidth / 2, this.groundY + 56);
      (this.groundPlatform.body as Phaser.Physics.Arcade.StaticBody).updateFromGameObject();
    }
    if (this.darknessOverlay) {
      this.darknessOverlay.setSize(w, viewH);
    }

    if (dy !== 0) {
      if (this.player) this.player.y += dy;
      for (const g of this.golems) g.sprite.y += dy;
    }
    for (const d of this.doors) {
      d.sprite.y = this.groundY + 4;
      d.sprite.setScale(doorScale);
      d.runeGlow.y = this.groundY - 120;
      d.plaqueBg.y = this.groundY - plaqueOffsetY;
      d.plaqueText.y = this.groundY - plaqueOffsetY;
    }
    if (this.exitPortal) {
      this.exitPortal.y = this.groundY + 6;
      this.exitPortal.setScale(viewH < 480 ? 0.5 : 0.58);
    }
    if (this.exitPlaque) this.exitPlaque.y = this.groundY - plaqueOffsetY;

    this.physics.world.setBounds(0, 0, this.worldWidth, viewH + 200);
    this.cameras.main.setBounds(0, 0, this.worldWidth, viewH);
  }

  private playPlayerAnim(key: string): void {
    if (this.playerAnim === key) return;
    this.playerAnim = key;
    const meta = this.animMeta.get(key);
    this.player.play(key, true);
    if (meta) {
      this.player.setOrigin(meta.origin[0], meta.origin[1]);
      const body = this.player.body as Phaser.Physics.Arcade.Body;
      if (body) {
        body.setSize(PLAYER_BODY_W, PLAYER_BODY_H, false);
        body.setOffset(
          (meta.frameW - PLAYER_BODY_W) / 2,
          meta.origin[1] * meta.frameH - PLAYER_BODY_H,
        );
      }
    }
    if (key !== 'explorer_walk') {
      this.player.anims.timeScale = 1;
    }
  }

  private playGolemAnim(entity: GolemEntity, key: string): void {
    if (entity.currentAnim === key) return;
    entity.currentAnim = key;
    const meta = this.animMeta.get(key);
    entity.sprite.play(key, true);
    if (meta) {
      entity.sprite.setOrigin(meta.origin[0], meta.origin[1]);
      const body = entity.sprite.body as Phaser.Physics.Arcade.Body;
      if (body) {
        body.setSize(GOLEM_BODY_W, GOLEM_BODY_H, false);
        body.setOffset(
          (meta.frameW - GOLEM_BODY_W) / 2,
          meta.origin[1] * meta.frameH - GOLEM_BODY_H,
        );
      }
    }
    if (key === 'golem_idle') {
      entity.sprite.anims.timeScale = 1;
    }
  }

  // =========================================================================
  // GAME FLOW CALLBACKS
  // =========================================================================
  startGame(): void {
    this.screenState = 'playing';
    this.score = 0;
    this.lives = MAX_LIVES;
    this.buildChamber(0);
    this.updateTouchGamepad(true);
  }

  retryChamber(): void {
    this.screenState = 'playing';
    this.lives = MAX_LIVES;
    this.buildChamber(this.chamberIndex);
    this.updateTouchGamepad(true);
  }

  nextChamber(): void {
    this.screenState = 'playing';
    this.lives = MAX_LIVES;
    const nextIdx = this.chamberIndex + 1;
    if (nextIdx < CHAMBERS.length) {
      this.buildChamber(nextIdx);
      this.updateTouchGamepad(true);
    } else {
      this.triggerVictory();
    }
  }

  onPuzzleSolved(puzzleId: string, bonus: number): void {
    this.score += bonus;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveState('irrational_root_save', {
        schemaVersion: 1,
        highScore: this.highScore,
        highestChamber: this.chamberIndex,
      });
    }

    const door = this.doors.find(
      (d) =>
        (d.placement.rootPuzzle && d.placement.rootPuzzle.id === puzzleId) ||
        (d.placement.vaultPuzzle && d.placement.vaultPuzzle.id === puzzleId),
    );
    if (door && !door.unlocked) {
      door.unlocked = true;
      door.sprite.setFrame(1);
      door.plaqueBg.setStrokeStyle(2, 0xf7c552, 1);
      door.plaqueText.setText('OPEN');
      door.plaqueText.setColor('#ffe49c');
      door.runeGlow.setScale(1.8).setAlpha(0.85);
      this.cameras.main.flash(260, 42, 210, 140, false);
    }

    // Calm down golems when a lock is solved
    for (const g of this.golems) {
      g.alertTimer = 0;
    }
    this.ui.setGolemAlert(false);
    this.updateExitVisuals();
    this.syncHud();
    this.updateTouchGamepad(true);
  }

  alertNearestGolem(): void {
    let nearest: GolemEntity | null = null;
    let bestDist = Infinity;
    for (const g of this.golems) {
      const dist = Math.abs(g.sprite.x - this.player.x);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = g;
      }
    }
    if (nearest) {
      nearest.alertTimer = 6.5;
      this.audio.play('golemAlert', 1.0, 0.85);
      this.cameras.main.shake(220, 0.008);
      this.ui.setGolemAlert(true);
    }
    this.updateTouchGamepad(true);
  }

  onClosePuzzle(): void {
    this.updateTouchGamepad(this.screenState === 'playing');
  }

  inspectNearest(): boolean {
    if (this.screenState !== 'playing' || this.ui.isPuzzleOpen()) return false;

    if (this.nearExit && this.allLocksUnlocked()) {
      this.onEnterExitPortal();
      return true;
    }

    if (this.nearestLock && !this.nearestLock.unlocked) {
      this.player.setVelocityX(0);
      this.playPlayerAnim('explorer_idle');
      this.updateTouchGamepad(false);
      if (this.nearestLock.placement.type === 'root' && this.nearestLock.placement.rootPuzzle) {
        this.ui.openRootPuzzle(this.nearestLock.placement.rootPuzzle);
        return true;
      }
      if (this.nearestLock.placement.type === 'vault' && this.nearestLock.placement.vaultPuzzle) {
        this.ui.openVaultPuzzle(this.nearestLock.placement.vaultPuzzle);
        return true;
      }
    }
    return false;
  }

  private allLocksUnlocked(): boolean {
    return this.doors.every((d) => d.unlocked);
  }

  private updateExitVisuals(): void {
    const ready = this.allLocksUnlocked();
    if (ready) {
      this.exitPortal.clearTint().setAlpha(1);
      this.exitPlaque.setText('EXIT OPEN — ENTER');
      this.exitPlaque.setColor('#34f5a8');
    } else {
      const left = this.doors.filter((d) => !d.unlocked).length;
      this.exitPortal.setTint(0x6b8285).setAlpha(0.45);
      this.exitPlaque.setText(`EXIT SEALED (${left} LOCKS)`);
      this.exitPlaque.setColor('#f7c552');
    }
  }

  private onEnterExitPortal(): void {
    this.player.setVelocity(0, 0);
    this.updateTouchGamepad(false);
    this.score += 250;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      saveState('irrational_root_save', {
        schemaVersion: 1,
        highScore: this.highScore,
        highestChamber: this.chamberIndex + 1,
      });
    }
    this.syncHud();

    if (this.chamberIndex + 1 >= CHAMBERS.length) {
      this.triggerVictory();
    } else {
      this.audio.play('victory', 1.0, 0.85);
      this.ui.showChamberClear(this.chamberIndex, this.score, this.lives);
    }
  }

  private triggerVictory(): void {
    this.screenState = 'victory';
    this.audio.play('victory', 1.05, 0.9);
    this.updateTouchGamepad(false);
    this.ui.showVictory(this.score, this.highScore);
  }

  private onGolemHitPlayer(golem: GolemEntity): void {
    if (this.screenState !== 'playing' || this.playerInvulnTimer > 0) return;
    if (this.ui.isPuzzleOpen()) {
      this.ui.closeAllPuzzles(false);
    }

    this.lives = Math.max(0, this.lives - 1);
    this.playerInvulnTimer = 2.1;
    this.playerHurtTimer = 0.5;
    this.audio.play('lanternDim', 1.0, 0.9);
    this.cameras.main.shake(260, 0.012);
    navigator.vibrate?.(30);

    // Knockback away from golem
    const pushDir = this.player.x < golem.sprite.x ? -1 : 1;
    this.player.setVelocity(pushDir * 240, -280);
    this.playPlayerAnim('explorer_hurt');

    // Phaser 4 damage fill tint
    this.player.setTint(0xff6b6b).setTintMode(Phaser.TintModes.FILL);
    this.time.delayedCall(180, () => {
      if (this.player && this.player.active) {
        this.player.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    });

    // Calm golem briefly after a hit so player isn't trapped
    golem.alertTimer = 1.5;

    this.updateLanternVisuals();
    this.syncHud();

    if (this.lives <= 0) {
      this.screenState = 'gameover';
      this.player.setVelocity(0, 0);
      this.ui.setGolemAlert(false);
      this.updateTouchGamepad(false);
      this.ui.showGameOver(CHAMBERS[this.chamberIndex].name, this.score);
    }
  }

  private updateLanternVisuals(): void {
    const ratio = this.lives / MAX_LIVES;
    const scale = 0.65 + ratio * 1.25;
    const alpha = 0.18 + ratio * 0.62;
    this.lanternGlow.setScale(scale).setAlpha(alpha);
    // Deepen darkness as lantern dims
    this.darknessOverlay.setFillStyle(0x050c0f, 0.1 + (1 - ratio) * 0.44);
  }

  private updateTouchGamepad(active: boolean): void {
    if (!active) {
      setTouchControls(null);
      return;
    }
    setTouchControls({
      dpad: 'arrows',
      a: { label: 'JUMP', key: 'KeyW' },
      b: { label: 'INSPECT', key: 'KeyE' },
    });
  }

  private syncHud(): void {
    this.ui.updateHud(this.lives, MAX_LIVES, CHAMBERS[this.chamberIndex].name, this.score);
  }

  // =========================================================================
  // MAIN UPDATE LOOP
  // =========================================================================
  update(time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);

    // Parallax scroll synced to camera
    const camX = this.cameras.main.scrollX;
    this.bgFar.tilePositionX = camX * 0.2;
    this.bgMid.tilePositionX = camX * 0.5;

    // Ambient dust motes
    for (const m of this.dustMotes) {
      m.obj.y = m.baseY + Math.sin(time * 0.0014 * m.speed + m.phase) * 10;
    }

    // Pulse unlocked/locked door glows
    for (const d of this.doors) {
      const pulse = d.unlocked
        ? 0.72 + Math.sin(time * 0.003) * 0.12
        : 0.42 + Math.sin(time * 0.005) * 0.18;
      d.runeGlow.setAlpha(pulse);
    }

    if (this.screenState !== 'playing') {
      // Gentle idle animation on title screen
      this.updateLanternPosition(time);
      return;
    }

    if (this.playerInvulnTimer > 0) {
      this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - dt);
      this.player.setAlpha(Math.sin(time * 0.03) > 0 ? 1 : 0.45);
      if (this.playerInvulnTimer === 0) {
        this.player.setAlpha(1);
      }
    }

    if (this.playerHurtTimer > 0) {
      this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt);
    }

    if (!this.ui.isPuzzleOpen()) {
      this.updatePlayerMovement();
      this.updateGolems(dt, time);
      this.checkNearbyInteractables();
    } else {
      this.player.setVelocityX(0);
      for (const g of this.golems) {
        g.sprite.setVelocityX(0);
        this.playGolemAnim(g, 'golem_idle');
      }
    }

    this.updateLanternPosition(time);
  }

  private updateLanternPosition(time: number): void {
    const facingDir = this.player.flipX ? -1 : 1;
    const flicker = 1 + Math.sin(time * 0.007) * 0.04;
    const ratio = this.lives / MAX_LIVES;
    this.lanternGlow.setPosition(this.player.x + facingDir * 30, this.player.y - 74);
    this.lanternGlow.setScale((0.65 + ratio * 1.25) * flicker);
  }

  private updatePlayerMovement(): void {
    if (this.playerHurtTimer > 0) return;

    let moveX = 0;
    let wantJump = false;
    let wantInteract = false;

    if (this.cursors.left.isDown || this.keyA.isDown) moveX -= 1;
    if (this.cursors.right.isDown || this.keyD.isDown) moveX += 1;

    if (Phaser.Input.Keyboard.JustDown(this.cursors.up) || Phaser.Input.Keyboard.JustDown(this.keyW)) {
      wantJump = true;
    }
    if (Phaser.Input.Keyboard.JustDown(this.keyE) || Phaser.Input.Keyboard.JustDown(this.keySpace)) {
      if (this.nearestLock || (this.nearExit && this.allLocksUnlocked())) {
        wantInteract = true;
      } else {
        wantJump = true;
      }
    }

    // Hardware Gamepad support
    const pads = navigator.getGamepads?.();
    if (pads) {
      for (const pad of pads) {
        if (!pad) continue;
        const ax = pad.axes[0] ?? 0;
        if (ax < -0.25 || pad.buttons[14]?.pressed) moveX = -1;
        else if (ax > 0.25 || pad.buttons[15]?.pressed) moveX = 1;
        if (pad.buttons[0]?.pressed) wantJump = true;
        if (pad.buttons[2]?.pressed || pad.buttons[1]?.pressed) wantInteract = true;
      }
    }

    if (wantInteract) {
      this.inspectNearest();
      return;
    }

    const speed = 260;
    this.player.setVelocityX(moveX * speed);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    const onGround = body.blocked.down || body.touching.down;

    if (wantJump && onGround) {
      this.player.setVelocityY(-540);
      this.audio.play('jump', 1.0, 0.55);
    }

    if (moveX !== 0) {
      this.player.setFlipX(moveX < 0);
      this.playPlayerAnim('explorer_walk');
      const meta = this.animMeta.get('explorer_walk');
      if (meta) {
        const rate = Phaser.Math.Clamp(
          (speed * meta.cycleSeconds) / (meta.strideHeights * 136),
          0.6,
          2.0,
        );
        this.player.anims.timeScale = rate;
      }
    } else {
      this.playPlayerAnim('explorer_idle');
    }
  }

  private updateGolems(dt: number, time: number): void {
    let anyAlerted = false;
    for (const g of this.golems) {
      if (g.alertTimer > 0) {
        anyAlerted = true;
        g.alertTimer = Math.max(0, g.alertTimer - dt);
        const dx = this.player.x - g.sprite.x;
        const dir = dx >= 0 ? 1 : -1;
        g.dir = dir;
        g.sprite.setFlipX(dir < 0);
        g.sprite.setVelocityX(dir * g.chaseSpeed);
        this.playGolemAnim(g, 'golem_chase');
        const meta = this.animMeta.get('golem_chase');
        if (meta) {
          g.sprite.anims.timeScale = Phaser.Math.Clamp(
            (g.chaseSpeed * meta.cycleSeconds) / (meta.strideHeights * 176),
            0.7,
            1.9,
          );
        }
        g.alertText.setVisible(true).setPosition(g.sprite.x, g.sprite.y - 195 + Math.sin(time * 0.015) * 4);
        g.eyeGlow.setAlpha(0.75).setPosition(g.sprite.x + dir * 24, g.sprite.y - 135);
      } else {
        // Patrol calmly between minX and maxX
        if (g.sprite.x <= g.minX) g.dir = 1;
        else if (g.sprite.x >= g.maxX) g.dir = -1;
        g.sprite.setFlipX(g.dir < 0);
        g.sprite.setVelocityX(g.dir * g.patrolSpeed);
        this.playGolemAnim(g, 'golem_walk');
        const meta = this.animMeta.get('golem_walk');
        if (meta) {
          g.sprite.anims.timeScale = Phaser.Math.Clamp(
            (g.patrolSpeed * meta.cycleSeconds) / (meta.strideHeights * 176),
            0.6,
            1.6,
          );
        }
        g.alertText.setVisible(false);
        g.eyeGlow.setAlpha(0);
      }
    }
    this.ui.setGolemAlert(anyAlerted);
  }

  private checkNearbyInteractables(): void {
    this.nearestLock = null;
    for (const d of this.doors) {
      if (!d.unlocked && Math.abs(this.player.x - d.sprite.x) < 115) {
        this.nearestLock = d;
        break;
      }
    }

    this.nearExit = Math.abs(this.player.x - this.exitPortal.x) < 120;

    if (this.nearestLock) {
      const label =
        this.nearestLock.placement.type === 'root'
          ? `Inspect Root Lock (${this.nearestLock.placement.rootPuzzle!.label}) [E / Space]`
          : `Inspect Vault Gate [E / Space]`;
      this.ui.setInteractPrompt(label);
    } else if (this.nearExit) {
      if (this.allLocksUnlocked()) {
        this.ui.setInteractPrompt('Enter Exit Sanctuary [E / Space]');
      } else {
        this.ui.setInteractPrompt('Unlock All Chamber Locks to Unseal Exit');
      }
    } else {
      this.ui.setInteractPrompt(null);
    }
  }

  private registerDebugHandle(): void {
    const getDebugState = (): GameDebugState => ({
      screen: this.screenState,
      score: this.score,
      highScore: this.highScore,
      lives: this.lives,
      maxLives: MAX_LIVES,
      chamber: this.chamberIndex + 1,
      totalChambers: CHAMBERS.length,
      unlockedCount: this.doors.filter((d) => d.unlocked).length,
      totalLocks: this.doors.length,
      activePuzzle: this.ui.getActivePuzzleType(),
      golemAlerted: this.golems.some((g) => g.alertTimer > 0),
      player: {
        x: Math.round(this.player?.x ?? 0),
        y: Math.round(this.player?.y ?? 0),
        vx: Math.round((this.player?.body as Phaser.Physics.Arcade.Body)?.velocity.x ?? 0),
        vy: Math.round((this.player?.body as Phaser.Physics.Arcade.Body)?.velocity.y ?? 0),
      },
    });

    window.game = {
      get state() {
        return getDebugState();
      },
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        for (let i = 0; i < steps; i++) {
          this.physics.world.step(1 / 60);
          this.update(this.time.now + i * 16.67, 16.67);
        }
      },
      pause: () => this.scene.pause(),
      resume: () => this.scene.resume(),
      openNearestLock: () => this.inspectNearest(),
      triggerGolemAlert: () => this.alertNearestGolem(),
    };
  }
}
