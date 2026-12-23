import Phaser from 'phaser';
import {
  GRID_MAX,
  GRID_MIN,
  analyzePlotMistake,
  buildCampaignMissions,
  buildCometMission,
  fmtCoord,
} from '../missions';
import { sound } from '../audio';
import type { HudController } from '../hud';
import type {
  GameScreen,
  GameStateSnapshot,
  GridPoint,
  Mission,
  SavedRecords,
  SurveyStats,
} from '../types';

interface GridLayout {
  left: number;
  top: number;
  size: number;
  step: number;
  cx: number;
  cy: number;
}

interface PlacedNode {
  grid: GridPoint;
  kind: 'beacon' | 'shield' | 'anchor';
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  radius: number;
}

interface ErrorSpark {
  grid: GridPoint;
  life: number;
  maxLife: number;
  label: string;
}

interface LineSegment {
  a: GridPoint;
  b: GridPoint;
  style: 'constellation' | 'mirror' | 'ruler';
  unitLabel?: string;
}

export class StarChartScene extends Phaser.Scene {
  private hud!: HudController;
  private records: SavedRecords = { highScore: 0, bestAccuracy: 0 };
  private onSaveRecords?: (rec: SavedRecords) => void;

  private screen: GameScreen = 'title';
  private paused = false;
  private layout: GridLayout = { left: 100, top: 100, size: 480, step: 30, cx: 340, cy: 340 };

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private surveyCraft!: Phaser.GameObjects.Image;
  private cometSprite!: Phaser.GameObjects.Image;

  private tickTexts: Phaser.GameObjects.Text[] = [];
  private quadrantTexts: Phaser.GameObjects.Text[] = [];
  private axisLabels: Phaser.GameObjects.Text[] = [];
  private reticleTag!: Phaser.GameObjects.Text;
  private rulerLabels: Phaser.GameObjects.Text[] = [];

  // Campaign state
  private missions: Mission[] = [];
  private activeMission: Mission | null = null;
  private pendingCometAfterIndices = new Set<number>([2, 6, 10]); // After mission 3, 7, 11
  private triggeredComets = new Set<number>();
  private cometTimeLeft = 0;
  private cometTotalTime = 12;
  private cometProgress = 0;
  private cometStart = { x: 0, y: 0 };
  private cometEnd = { x: 0, y: 0 };

  private stats: SurveyStats = this.freshStats();
  private placedNodes: PlacedNode[] = [];
  private lines: LineSegment[] = [];
  private particles: BurstParticle[] = [];
  private errorSparks: ErrorSpark[] = [];

  // Craft & cursor
  private hoverGrid: GridPoint | null = { x: 0, y: 0 };
  private craftGrid: GridPoint = { x: 0, y: 0 };
  private craftPos = { x: 0, y: 0 };
  private craftTargetPos = { x: 0, y: 0 };
  private craftAngle = 0;
  private titleOrbitAngle = 0;
  private elapsed = 0;
  private transitionTimer = 0;
  private pendingAdvance: (() => void) | null = null;

  // Touch & Gamepad
  private touchActive = false;
  private gamepadCooldown = 0;
  private prevGamepadA = false;

  constructor() {
    super({ key: 'StarChartScene' });
  }

  configure(hud: HudController, records: SavedRecords, onSaveRecords: (rec: SavedRecords) => void): void {
    this.hud = hud;
    this.records = { ...records };
    this.onSaveRecords = onSaveRecords;
  }

  private freshStats(): SurveyStats {
    return {
      score: 0,
      streak: 0,
      bestStreak: 0,
      shield: 100,
      attempts: 0,
      correct: 0,
      cometsCaught: 0,
      cometsTotal: 3,
      missionIndex: 0,
      totalMissions: 12,
      victory: false,
    };
  }

  preload(): void {
    this.load.image('star_chart_bg', 'assets/backgrounds/star_chart_bg.png');
    this.load.image('survey_craft', 'assets/sprites/survey_craft.png');
    this.load.image('beacon_node', 'assets/sprites/beacon_node.png');
    this.load.image('shield_node', 'assets/sprites/shield_node.png');
    this.load.image('comet_head', 'assets/sprites/comet_head.png');
  }

  create(): void {
    // Reset per-run collections cleanly
    this.screen = 'title';
    this.paused = false;
    this.placedNodes = [];
    this.lines = [];
    this.particles = [];
    this.errorSparks = [];
    this.tickTexts = [];
    this.quadrantTexts = [];
    this.axisLabels = [];
    this.rulerLabels = [];
    this.activeMission = null;
    this.pendingAdvance = null;
    this.transitionTimer = 0;

    // Background image
    this.bgImage = this.add.image(0, 0, 'star_chart_bg').setOrigin(0.5).setDepth(0);

    // Static grid graphics & dynamic overlay graphics
    this.gridGfx = this.add.graphics().setDepth(2);
    this.fxGfx = this.add.graphics().setDepth(6);

    // Create quadrant watermarks
    const qLabels = [
      'Q I\n(+, +)',
      'Q II\n(-, +)',
      'Q III\n(-, -)',
      'Q IV\n(+, -)',
    ];
    this.quadrantTexts = qLabels.map((txt) =>
      this.add
        .text(0, 0, txt, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '20px',
          color: '#F4C95D',
          align: 'center',
        })
        .setOrigin(0.5)
        .setAlpha(0.16)
        .setDepth(3)
    );

    // Axis tick labels (-8..+8)
    for (let v = GRID_MIN; v <= GRID_MAX; v++) {
      if (v === 0) continue;
      // X-axis tick
      const tx = this.add
        .text(0, 0, String(v), {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#E7D49A',
        })
        .setOrigin(0.5, 0)
        .setDepth(4);
      tx.setData('axis', 'x');
      tx.setData('val', v);
      this.tickTexts.push(tx);

      // Y-axis tick
      const ty = this.add
        .text(0, 0, String(v), {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '12px',
          color: '#E7D49A',
        })
        .setOrigin(1, 0.5)
        .setDepth(4);
      ty.setData('axis', 'y');
      ty.setData('val', v);
      this.tickTexts.push(ty);
    }

    // Axis end labels ('x' and 'y')
    const xLabel = this.add
      .text(0, 0, 'x', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '16px',
        color: '#F4C95D',
      })
      .setOrigin(0.5)
      .setDepth(5);
    const yLabel = this.add
      .text(0, 0, 'y', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '16px',
        color: '#F4C95D',
      })
      .setOrigin(0.5)
      .setDepth(5);
    this.axisLabels = [xLabel, yLabel];

    // Reticle floating coordinate label
    this.reticleTag = this.add
      .text(0, 0, '(0, 0)', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#0B132B',
        backgroundColor: '#5CE1E6',
        padding: { left: 6, right: 6, top: 2, bottom: 2 },
      })
      .setOrigin(0.5)
      .setDepth(15)
      .setVisible(false);

    // Survey Craft sprite
    this.surveyCraft = this.add
      .image(0, 0, 'survey_craft')
      .setOrigin(0.5)
      .setDepth(12);

    // Comet sprite (hidden until Comet Flyby)
    this.cometSprite = this.add
      .image(0, 0, 'comet_head')
      .setOrigin(0.5)
      .setDepth(11)
      .setVisible(false);

    // Pointer listeners
    this.input.on('pointermove', this.handlePointerMove, this);
    this.input.on('pointerdown', this.handlePointerDown, this);
    this.input.on('pointerup', this.handlePointerUp, this);

    // Keyboard listeners
    this.input.keyboard?.on('keydown', this.handleKeyDown, this);

    // Resize handling
    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.off('pointermove', this.handlePointerMove, this);
      this.input.off('pointerdown', this.handlePointerDown, this);
      this.input.off('pointerup', this.handlePointerUp, this);
      this.input.keyboard?.off('keydown', this.handleKeyDown, this);
    });

    // Initial layout & decorative title constellation
    this.computeAndApplyLayout(this.scale.width, this.scale.height);
    this.craftPos = this.gridToWorld({ x: 3, y: 2 });
    this.craftTargetPos = { ...this.craftPos };
    this.surveyCraft.setPosition(this.craftPos.x, this.craftPos.y);

    if (this.hud) {
      this.hud.setRecords(this.records);
      this.hud.setMutedUI(sound.isMuted());
      this.hud.setScreen('title');
      this.hud.setReady();
    }
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.computeAndApplyLayout(gameSize.width, gameSize.height);
  }

  private computeAndApplyLayout(w: number, h: number): void {
    // Background cover fit
    if (this.bgImage) {
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const bgScale = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
    }

    const insets = this.hud ? this.hud.getSafeInsets() : { top: 104, bottom: 64 };
    const padX = Math.max(20, Math.round(w * 0.04));
    const availW = Math.max(220, w - padX * 2);
    const availH = Math.max(220, h - insets.top - insets.bottom);
    const rawSize = Math.min(availW, availH, 680);
    const cells = GRID_MAX - GRID_MIN; // 16
    const step = Math.max(12, Math.floor(rawSize / cells));
    const size = step * cells;
    const left = Math.round((w - size) / 2);
    const top = Math.round(insets.top + (availH - size) / 2);

    this.layout = {
      left,
      top,
      size,
      step,
      cx: left + size / 2,
      cy: top + size / 2,
    };

    this.redrawStaticGrid();
    this.repositionEntities();
  }

  private gridToWorld(p: GridPoint): { x: number; y: number } {
    return {
      x: this.layout.cx + p.x * this.layout.step,
      y: this.layout.cy - p.y * this.layout.step,
    };
  }

  private worldToGrid(wx: number, wy: number): GridPoint | null {
    const pad = this.layout.step * 0.65;
    if (
      wx < this.layout.left - pad ||
      wx > this.layout.left + this.layout.size + pad ||
      wy < this.layout.top - pad ||
      wy > this.layout.top + this.layout.size + pad
    ) {
      return null;
    }
    const gx = Math.round((wx - this.layout.cx) / this.layout.step);
    const gy = Math.round((this.layout.cy - wy) / this.layout.step);
    if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) {
      return null;
    }
    return { x: gx, y: gy };
  }

  private redrawStaticGrid(): void {
    const g = this.gridGfx;
    g.clear();

    const { left, top, size, step, cx, cy } = this.layout;
    const margin = Math.max(14, Math.round(step * 0.55));

    // Deep-navy translucent chart plate
    g.fillStyle(0x0b132b, 0.84);
    g.fillRoundedRect(left - margin, top - margin, size + margin * 2, size + margin * 2, 12);

    // Subtle double antique-gold frame
    g.lineStyle(2, 0xf4c95d, 0.55);
    g.strokeRoundedRect(left - margin, top - margin, size + margin * 2, size + margin * 2, 12);
    g.lineStyle(1, 0x5ce1e6, 0.2);
    g.strokeRoundedRect(left - 2, top - 2, size + 4, size + 4, 4);

    // Minor & major grid lines
    for (let v = GRID_MIN; v <= GRID_MAX; v++) {
      if (v === 0) continue;
      const isMajor = v % 4 === 0;
      g.lineStyle(isMajor ? 1.5 : 1, isMajor ? 0x2c4b85 : 0x1a2d54, isMajor ? 0.85 : 0.72);
      const vx = cx + v * step;
      const vy = cy - v * step;
      g.lineBetween(vx, top, vx, top + size);
      g.lineBetween(left, vy, left + size, vy);
    }

    // Gold x-axis and y-axis with subtle glow
    g.lineStyle(5, 0xf4c95d, 0.16);
    g.lineBetween(left - 6, cy, left + size + 6, cy);
    g.lineBetween(cx, top - 6, cx, top + size + 6);

    g.lineStyle(2.4, 0xf4c95d, 0.96);
    g.lineBetween(left - 6, cy, left + size + 6, cy);
    g.lineBetween(cx, top - 6, cx, top + size + 6);

    // Axis arrowheads
    const ah = Math.max(5, Math.min(8, step * 0.24));
    g.fillStyle(0xf4c95d, 0.96);
    // Right (+x)
    g.fillTriangle(left + size + 9, cy, left + size + 2, cy - ah * 0.65, left + size + 2, cy + ah * 0.65);
    // Left (-x)
    g.fillTriangle(left - 9, cy, left - 2, cy - ah * 0.65, left - 2, cy + ah * 0.65);
    // Top (+y)
    g.fillTriangle(cx, top - 9, cx - ah * 0.65, top - 2, cx + ah * 0.65, top - 2);
    // Bottom (-y)
    g.fillTriangle(cx, top + size + 9, cx - ah * 0.65, top + size + 2, cx + ah * 0.65, top + size + 2);

    // Tick marks & label positions
    const showAllTicks = step >= 26;
    const tickFontSize = step >= 30 ? '12px' : step >= 22 ? '11px' : '10px';
    for (const t of this.tickTexts) {
      const axis = t.getData('axis') as 'x' | 'y';
      const val = t.getData('val') as number;
      const visible = showAllTicks || val % 2 === 0;
      t.setVisible(visible);
      t.setFontSize(tickFontSize);
      if (axis === 'x') {
        const px = cx + val * step;
        g.lineStyle(1.5, 0xf4c95d, 0.85);
        g.lineBetween(px, cy - 3, px, cy + 3);
        t.setPosition(px, cy + 5);
      } else {
        const py = cy - val * step;
        g.lineStyle(1.5, 0xf4c95d, 0.85);
        g.lineBetween(cx - 3, py, cx + 3, py);
        t.setPosition(cx - 6, py);
      }
    }

    // Quadrant watermarks
    const qOff = size * 0.25;
    const qFontSize = step >= 28 ? '22px' : '15px';
    const qCoords = [
      { x: cx + qOff, y: cy - qOff },
      { x: cx - qOff, y: cy - qOff },
      { x: cx - qOff, y: cy + qOff },
      { x: cx + qOff, y: cy + qOff },
    ];
    this.quadrantTexts.forEach((qt, idx) => {
      qt.setFontSize(qFontSize);
      qt.setPosition(qCoords[idx].x, qCoords[idx].y);
    });

    // Axis x / y labels positioned cleanly inside the chart frame
    this.axisLabels[0].setPosition(left + size - 4, cy - 16);
    this.axisLabels[1].setPosition(cx + 15, top + 4);
  }

  private repositionEntities(): void {
    const nodeScale = Math.max(0.11, Math.min(0.2, (this.layout.step * 1.15) / 256));
    const craftScale = Math.max(0.14, Math.min(0.24, (this.layout.step * 1.45) / 256));
    this.surveyCraft.setScale(craftScale);
    this.cometSprite.setScale(craftScale * 0.95);

    for (const node of this.placedNodes) {
      const p = this.gridToWorld(node.grid);
      node.sprite.setPosition(p.x, p.y).setScale(nodeScale);
      node.label.setPosition(p.x, p.y - this.layout.step * 0.65);
    }

    if (this.screen === 'playing') {
      const p = this.gridToWorld(this.craftGrid);
      this.craftTargetPos = p;
      this.craftPos = { ...p };
      this.surveyCraft.setPosition(p.x, p.y);
    }

    // Reposition ruler unit labels
    this.rebuildRulerLabels();
  }

  // =========================================================
  // GAME FLOW
  // =========================================================

  startSurvey(): void {
    sound.unlockAndStartBgm();
    sound.play('click');

    this.clearBoard();
    this.stats = this.freshStats();
    this.missions = buildCampaignMissions();
    this.triggeredComets.clear();
    this.pendingAdvance = null;
    this.transitionTimer = 0;
    this.screen = 'playing';
    this.cometSprite.setVisible(false);
    this.craftGrid = { x: 0, y: 0 };
    this.craftPos = this.gridToWorld(this.craftGrid);
    this.craftTargetPos = { ...this.craftPos };
    this.surveyCraft.setPosition(this.craftPos.x, this.craftPos.y);

    this.hud.setScreen('playing');
    this.hud.clearFeedback();
    // Recompute layout now that HUD is visible
    this.computeAndApplyLayout(this.scale.width, this.scale.height);

    this.loadCoreMission(0);
  }

  private clearBoard(): void {
    for (const n of this.placedNodes) {
      n.sprite.destroy();
      n.label.destroy();
    }
    this.placedNodes = [];
    this.lines = [];
    this.errorSparks = [];
    this.clearRulerLabels();
  }

  private clearRulerLabels(): void {
    for (const t of this.rulerLabels) t.destroy();
    this.rulerLabels = [];
  }

  private rebuildRulerLabels(): void {
    this.clearRulerLabels();
    for (const seg of this.lines) {
      if (seg.style === 'ruler' && seg.unitLabel) {
        const pa = this.gridToWorld(seg.a);
        const pb = this.gridToWorld(seg.b);
        const mx = (pa.x + pb.x) / 2;
        const my = (pa.y + pb.y) / 2 - 14;
        const lbl = this.add
          .text(mx, my, seg.unitLabel, {
            fontFamily: 'SpaceMono, monospace',
            fontSize: '13px',
            color: '#0B132B',
            backgroundColor: '#F4C95D',
            padding: { left: 6, right: 6, top: 2, bottom: 2 },
          })
          .setOrigin(0.5)
          .setDepth(13);
        this.rulerLabels.push(lbl);
      }
    }
  }

  private loadCoreMission(index: number): void {
    if (index >= this.missions.length) {
      this.finishSurvey(true);
      return;
    }

    const prevPhase = this.activeMission ? this.activeMission.phase : 0;
    const mission = this.missions[index];
    this.stats.missionIndex = index;
    this.activeMission = mission;
    this.cometSprite.setVisible(false);

    // Clear board cleanly between phases so each phase's constellations/shields/rulers shine
    if (prevPhase !== 0 && prevPhase !== mission.phase) {
      this.clearBoard();
      sound.play('phase_clear');
      const phaseIntro =
        mission.phase === 2
          ? 'Phase 2 Unlocked: Reflect beacons across axes to deploy Mirror Shields!'
          : 'Phase 3 Unlocked: Measure & plot horizontal/vertical grid distances!';
      this.hud.showFeedback(phaseIntro, 'comet', 3000);
    } else if (mission.phase === 3) {
      // Phase 3 shows a clean pair of aligned beacons per mission
      this.clearBoard();
    }

    // Place pre-existing anchor beacons for reflection & distance missions
    if (mission.anchor) {
      this.addBoardNode(mission.anchor, 'anchor', true);
    }
    if (mission.secondBeacon) {
      this.addBoardNode(mission.secondBeacon, 'beacon', true);
    }

    this.hud.updateStats(this.stats, mission.phase);
    this.hud.updateMission(mission);
  }

  private startCometFlyby(afterMissionIdx: number): void {
    this.triggeredComets.add(afterMissionIdx);
    const cometNum = this.triggeredComets.size - 1;
    const avoid = this.placedNodes.map((n) => n.grid);
    const cometMission = buildCometMission(cometNum, avoid);
    this.activeMission = cometMission;
    this.cometTotalTime = cometMission.timeLimit ?? 12;
    this.cometTimeLeft = this.cometTotalTime;
    this.cometProgress = 0;

    // Dramatic diagonal streak across the chart
    const { left, top, size } = this.layout;
    const flip = cometNum % 2 === 0;
    this.cometStart = { x: flip ? left - 40 : left + size + 40, y: top + size * (0.2 + 0.15 * cometNum) };
    this.cometEnd = { x: flip ? left + size + 40 : left - 40, y: top + size * (0.75 - 0.12 * cometNum) };
    const angle = Math.atan2(this.cometEnd.y - this.cometStart.y, this.cometEnd.x - this.cometStart.x);
    this.cometSprite
      .setPosition(this.cometStart.x, this.cometStart.y)
      .setRotation(angle)
      .setVisible(true);

    sound.play('comet_appear');
    this.hud.updateMission(cometMission);
    this.hud.showFeedback('Comet Flyby detected! Plot its coordinates before it vanishes!', 'comet', 2600);
  }

  private addBoardNode(grid: GridPoint, kind: 'beacon' | 'shield' | 'anchor', pop = true): PlacedNode {
    const existing = this.placedNodes.find((n) => n.grid.x === grid.x && n.grid.y === grid.y);
    if (existing) return existing;

    const pos = this.gridToWorld(grid);
    const tex = kind === 'shield' ? 'shield_node' : 'beacon_node';
    const targetScale = Math.max(0.11, Math.min(0.2, (this.layout.step * 1.15) / 256));
    const sprite = this.add.image(pos.x, pos.y, tex).setOrigin(0.5).setDepth(9);
    if (pop) {
      sprite.setScale(0.01);
      this.tweens.add({
        targets: sprite,
        scale: targetScale,
        duration: 280,
        ease: 'Back.easeOut',
      });
    } else {
      sprite.setScale(targetScale);
    }

    const labelColor = kind === 'shield' ? '#5CE1E6' : '#F4C95D';
    const label = this.add
      .text(pos.x, pos.y - this.layout.step * 0.65, fmtCoord(grid), {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: labelColor,
        backgroundColor: 'rgba(11, 19, 43, 0.82)',
        padding: { left: 4, right: 4, top: 1, bottom: 1 },
      })
      .setOrigin(0.5)
      .setDepth(10);

    const node: PlacedNode = { grid: { ...grid }, kind, sprite, label };
    this.placedNodes.push(node);
    return node;
  }

  private spawnBurst(worldX: number, worldY: number, color: number, count = 18): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 45 + Math.random() * 115;
      this.particles.push({
        x: worldX,
        y: worldY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.3,
        maxLife: 0.85,
        color,
        radius: 2 + Math.random() * 2.8,
      });
    }
  }

  private scheduleAdvance(delaySec: number, fn: () => void): void {
    this.transitionTimer = delaySec;
    this.pendingAdvance = fn;
  }

  // =========================================================
  // PLAYER ACTIONS (PLOT & DISTANCE ANSWER)
  // =========================================================

  plotCoord(x: number, y: number): boolean {
    if (this.screen !== 'playing' || !this.activeMission || this.pendingAdvance) return false;
    if (this.activeMission.kind === 'distance_measure') {
      this.hud.showFeedback('Select the distance in units from the buttons below!', 'comet', 1800);
      return false;
    }

    sound.unlockAndStartBgm();
    const clicked: GridPoint = { x, y };
    const mission = this.activeMission;
    const target = mission.target;
    if (!target) return false;

    this.stats.attempts++;

    if (clicked.x === target.x && clicked.y === target.y) {
      // CORRECT!
      this.stats.correct++;
      this.stats.streak++;
      if (this.stats.streak > this.stats.bestStreak) {
        this.stats.bestStreak = this.stats.streak;
      }
      const mult = Math.min(4, 1 + Math.floor((this.stats.streak - 1) / 2));

      // Move survey craft toward plotted point
      this.craftGrid = { ...target };
      this.craftTargetPos = this.gridToWorld(target);

      const worldPt = this.gridToWorld(target);

      if (mission.kind === 'comet') {
        const bonus = 250 * mult;
        this.stats.score += bonus;
        this.stats.cometsCaught++;
        this.stats.shield = Math.min(100, this.stats.shield + 15);
        this.cometSprite.setVisible(false);
        this.spawnBurst(worldPt.x, worldPt.y, 0x5ce1e6, 28);
        this.spawnBurst(worldPt.x, worldPt.y, 0xf4c95d, 18);
        sound.play('comet_catch');
        navigator.vibrate?.(20);
        this.hud.showFeedback(`Comet intercepted at ${fmtCoord(target)}! +${bonus} pts & +15% Shield!`, 'comet', 2200);
        this.hud.updateStats(this.stats, this.missions[this.stats.missionIndex]?.phase ?? 1);
        const nextIdx = this.stats.missionIndex + 1;
        this.scheduleAdvance(1.0, () => this.loadCoreMission(nextIdx));
        return true;
      }

      const pts = 100 * mult;
      this.stats.score += pts;

      if (mission.kind === 'plot') {
        const prevBeacons = this.placedNodes.filter((n) => n.kind === 'beacon');
        this.addBoardNode(target, 'beacon', true);
        if (prevBeacons.length > 0) {
          this.lines.push({
            a: prevBeacons[prevBeacons.length - 1].grid,
            b: target,
            style: 'constellation',
          });
          sound.play('constellation');
        } else {
          sound.play('plot');
        }
        // Close constellation loop on the 4th beacon!
        if (prevBeacons.length === 3) {
          this.lines.push({
            a: target,
            b: prevBeacons[0].grid,
            style: 'constellation',
          });
        }
        this.spawnBurst(worldPt.x, worldPt.y, 0xf4c95d, 20);
        this.hud.showFeedback(`Star beacon mapped at ${fmtCoord(target)}! +${pts} pts`, 'success', 1900);
      } else if (mission.kind === 'reflect' && mission.anchor) {
        this.addBoardNode(target, 'shield', true);
        this.lines.push({
          a: mission.anchor,
          b: target,
          style: 'mirror',
        });
        this.stats.shield = Math.min(100, this.stats.shield + 10);
        sound.play('reflect');
        this.spawnBurst(worldPt.x, worldPt.y, 0x5ce1e6, 24);
        this.hud.showFeedback(
          `Mirror Shield deployed at ${fmtCoord(target)} across the ${mission.axis}-axis! +${pts} pts`,
          'success',
          2100
        );
      } else if (mission.kind === 'distance_plot' && mission.anchor && mission.distance) {
        this.addBoardNode(target, 'beacon', true);
        this.lines.push({
          a: mission.anchor,
          b: target,
          style: 'ruler',
          unitLabel: `${mission.distance} units`,
        });
        this.rebuildRulerLabels();
        sound.play('constellation');
        this.spawnBurst(worldPt.x, worldPt.y, 0xf4c95d, 22);
        this.hud.showFeedback(
          `Beacon plotted ${mission.distance} units ${mission.direction} at ${fmtCoord(target)}! +${pts} pts`,
          'success',
          2100
        );
      }

      navigator.vibrate?.(12);
      this.hud.updateStats(this.stats, mission.phase);

      const currentIdx = this.stats.missionIndex;
      if (this.pendingCometAfterIndices.has(currentIdx) && !this.triggeredComets.has(currentIdx)) {
        this.scheduleAdvance(1.05, () => this.startCometFlyby(currentIdx));
      } else {
        this.scheduleAdvance(0.95, () => this.loadCoreMission(currentIdx + 1));
      }
      return true;
    } else {
      // INCORRECT!
      this.stats.streak = 0;
      this.stats.shield = Math.max(0, this.stats.shield - 10);
      const worldPt = this.gridToWorld(clicked);
      this.spawnBurst(worldPt.x, worldPt.y, 0xff6b6b, 12);
      this.errorSparks.push({
        grid: clicked,
        life: 1.4,
        maxLife: 1.4,
        label: fmtCoord(clicked),
      });
      sound.play('error');
      const hint = analyzePlotMistake(mission, clicked);
      this.hud.showFeedback(hint, 'error', 3400);
      this.hud.updateStats(this.stats, mission.phase);

      if (this.stats.shield <= 0) {
        this.finishSurvey(false);
      }
      return false;
    }
  }

  answerDistance(val: number): boolean {
    if (this.screen !== 'playing' || !this.activeMission || this.pendingAdvance) return false;
    const mission = this.activeMission;
    if (mission.kind !== 'distance_measure' || mission.distance === undefined) return false;

    sound.unlockAndStartBgm();
    this.stats.attempts++;

    if (val === mission.distance) {
      this.stats.correct++;
      this.stats.streak++;
      if (this.stats.streak > this.stats.bestStreak) {
        this.stats.bestStreak = this.stats.streak;
      }
      const mult = Math.min(4, 1 + Math.floor((this.stats.streak - 1) / 2));
      const pts = 120 * mult;
      this.stats.score += pts;

      if (mission.anchor && mission.secondBeacon) {
        this.lines.push({
          a: mission.anchor,
          b: mission.secondBeacon,
          style: 'ruler',
          unitLabel: `${mission.distance} units`,
        });
        this.rebuildRulerLabels();
        const pa = this.gridToWorld(mission.anchor);
        const pb = this.gridToWorld(mission.secondBeacon);
        this.spawnBurst((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 0xf4c95d, 22);
      }

      sound.play('constellation');
      navigator.vibrate?.(12);
      this.hud.showFeedback(`Exact measurement: ${mission.distance} units! +${pts} pts`, 'success', 2000);
      this.hud.updateStats(this.stats, mission.phase);

      const currentIdx = this.stats.missionIndex;
      if (this.pendingCometAfterIndices.has(currentIdx) && !this.triggeredComets.has(currentIdx)) {
        this.scheduleAdvance(1.05, () => this.startCometFlyby(currentIdx));
      } else {
        this.scheduleAdvance(1.0, () => this.loadCoreMission(currentIdx + 1));
      }
      return true;
    } else {
      this.stats.streak = 0;
      this.stats.shield = Math.max(0, this.stats.shield - 10);
      sound.play('error');
      const hint =
        mission.anchor && mission.secondBeacon
          ? `Not ${val}! Count the grid steps across the axis between ${fmtCoord(mission.anchor)} and ${fmtCoord(mission.secondBeacon)}.`
          : `Not ${val} — check the difference between the aligned coordinates!`;
      this.hud.showFeedback(hint, 'error', 3200);
      this.hud.updateStats(this.stats, mission.phase);

      if (this.stats.shield <= 0) {
        this.finishSurvey(false);
      }
      return false;
    }
  }

  private finishSurvey(victory: boolean): void {
    this.screen = 'gameover';
    this.stats.victory = victory;
    this.pendingAdvance = null;
    this.cometSprite.setVisible(false);
    this.reticleTag.setVisible(false);

    const acc = this.stats.attempts > 0 ? Math.round((this.stats.correct / this.stats.attempts) * 100) : 100;
    const updated: SavedRecords = {
      highScore: Math.max(this.records.highScore, this.stats.score),
      bestAccuracy: Math.max(this.records.bestAccuracy, acc),
    };
    this.records = updated;
    this.onSaveRecords?.(updated);

    if (victory) {
      sound.play('phase_clear');
    } else {
      sound.play('error');
    }
    this.hud.showSummary(this.stats, this.records);
  }

  // =========================================================
  // INPUT HANDLERS (MOUSE, TOUCH, KEYBOARD, GAMEPAD)
  // =========================================================

  private handlePointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing') return;
    const pt = this.worldToGrid(pointer.x, pointer.y);
    if (pt) {
      this.hoverGrid = pt;
      this.hud.updateCursor(pt);
    }
  }

  private handlePointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing') return;
    sound.unlockAndStartBgm();
    const pt = this.worldToGrid(pointer.x, pointer.y);
    if (!pt) return;
    this.hoverGrid = pt;
    this.hud.updateCursor(pt);

    if (pointer.wasTouch) {
      this.touchActive = true;
    } else {
      this.plotCoord(pt.x, pt.y);
    }
  }

  private handlePointerUp(pointer: Phaser.Input.Pointer): void {
    if (this.screen !== 'playing' || !this.touchActive) return;
    this.touchActive = false;
    const pt = this.worldToGrid(pointer.x, pointer.y) ?? this.hoverGrid;
    if (pt) {
      this.plotCoord(pt.x, pt.y);
    }
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (event.key === 'm' || event.key === 'M') {
      const muted = sound.toggleMute();
      this.hud.setMutedUI(muted);
      return;
    }

    if (this.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.startSurvey();
      return;
    }
    if (this.screen === 'gameover' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      this.startSurvey();
      return;
    }

    if (this.screen !== 'playing') return;

    // 1-4 hotkeys for distance choices
    if (this.activeMission?.kind === 'distance_measure' && this.activeMission.choices) {
      const idx = parseInt(event.key, 10) - 1;
      if (idx >= 0 && idx < this.activeMission.choices.length) {
        this.answerDistance(this.activeMission.choices[idx]);
        return;
      }
    }

    const cur = this.hoverGrid ?? { x: 0, y: 0 };
    let moved = false;
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      cur.x = Math.max(GRID_MIN, cur.x - 1);
      moved = true;
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      cur.x = Math.min(GRID_MAX, cur.x + 1);
      moved = true;
    } else if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
      cur.y = Math.min(GRID_MAX, cur.y + 1);
      moved = true;
    } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
      cur.y = Math.max(GRID_MIN, cur.y - 1);
      moved = true;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.plotCoord(cur.x, cur.y);
      return;
    }

    if (moved) {
      event.preventDefault();
      this.hoverGrid = { ...cur };
      this.hud.updateCursor(this.hoverGrid);
    }
  }

  private pollGamepad(dt: number): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    const aPressed = Boolean(pad.buttons[0]?.pressed);
    const aJustPressed = aPressed && !this.prevGamepadA;
    this.prevGamepadA = aPressed;

    if (this.screen !== 'playing') {
      if (aJustPressed) this.startSurvey();
      return;
    }

    if (this.gamepadCooldown <= 0) {
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      const dx = (pad.buttons[15]?.pressed || ax > 0.5) ? 1 : (pad.buttons[14]?.pressed || ax < -0.5) ? -1 : 0;
      const dy = (pad.buttons[12]?.pressed || ay < -0.5) ? 1 : (pad.buttons[13]?.pressed || ay > 0.5) ? -1 : 0;
      if (dx !== 0 || dy !== 0) {
        const cur = this.hoverGrid ?? { x: 0, y: 0 };
        this.hoverGrid = {
          x: Math.max(GRID_MIN, Math.min(GRID_MAX, cur.x + dx)),
          y: Math.max(GRID_MIN, Math.min(GRID_MAX, cur.y + dy)),
        };
        this.hud.updateCursor(this.hoverGrid);
        this.gamepadCooldown = 0.14;
      }
    }

    if (aJustPressed && this.hoverGrid) {
      this.plotCoord(this.hoverGrid.x, this.hoverGrid.y);
    }
  }

  // =========================================================
  // UPDATE & DETERMINISTIC SIMULATION
  // =========================================================

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  stepSimulation(dt: number): void {
    this.elapsed += dt;
    this.pollGamepad(dt);

    // Delayed mission transition
    if (this.pendingAdvance) {
      this.transitionTimer -= dt;
      if (this.transitionTimer <= 0) {
        const fn = this.pendingAdvance;
        this.pendingAdvance = null;
        fn();
      }
    }

    // Survey Craft motion
    if (this.screen === 'title') {
      this.titleOrbitAngle += dt * 0.48;
      const r = this.layout.size * 0.3;
      const nx = this.layout.cx + Math.cos(this.titleOrbitAngle) * r;
      const ny = this.layout.cy + Math.sin(this.titleOrbitAngle) * r;
      this.craftAngle = this.titleOrbitAngle + Math.PI;
      this.craftPos = { x: nx, y: ny };
      this.surveyCraft.setPosition(nx, ny).setRotation(this.craftAngle);
    } else {
      const dx = this.craftTargetPos.x - this.craftPos.x;
      const dy = this.craftTargetPos.y - this.craftPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1.5) {
        const speed = Math.max(240, dist * 5.2);
        const step = Math.min(dist, speed * dt);
        this.craftPos.x += (dx / dist) * step;
        this.craftPos.y += (dy / dist) * step;
        const targetAng = Math.atan2(dy, dx) + Math.PI / 2;
        this.craftAngle = Phaser.Math.Angle.RotateTo(this.craftAngle, targetAng, dt * 8);
      }
      this.surveyCraft.setPosition(this.craftPos.x, this.craftPos.y).setRotation(this.craftAngle);
    }

    // Comet Flyby countdown & motion
    if (this.screen === 'playing' && this.activeMission?.kind === 'comet' && !this.pendingAdvance) {
      this.cometTimeLeft = Math.max(0, this.cometTimeLeft - dt);
      this.cometProgress = 1 - this.cometTimeLeft / Math.max(0.001, this.cometTotalTime);
      const cx = Phaser.Math.Linear(this.cometStart.x, this.cometEnd.x, this.cometProgress);
      const cy = Phaser.Math.Linear(this.cometStart.y, this.cometEnd.y, this.cometProgress);
      this.cometSprite.setPosition(cx, cy);
      this.hud.updateCometTimer(this.cometTimeLeft / this.cometTotalTime);

      if (this.cometTimeLeft <= 0) {
        this.cometSprite.setVisible(false);
        this.hud.showFeedback('The comet streaked past the sector! Returning to survey.', 'error', 2200);
        const nextIdx = this.stats.missionIndex + 1;
        this.scheduleAdvance(1.0, () => this.loadCoreMission(nextIdx));
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
    }

    // Update error sparks
    for (let i = this.errorSparks.length - 1; i >= 0; i--) {
      const s = this.errorSparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.errorSparks.splice(i, 1);
      }
    }

    this.renderDynamicOverlay();
  }

  private renderDynamicOverlay(): void {
    const g = this.fxGfx;
    g.clear();

    const { left, top, size, cx, cy, step } = this.layout;
    const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 4.2);

    // 1. Highlight mirror reflection axis in Phase 2
    if (this.screen === 'playing' && this.activeMission?.kind === 'reflect' && this.activeMission.axis) {
      g.lineStyle(8, 0x5ce1e6, 0.16 + 0.14 * pulse);
      if (this.activeMission.axis === 'x') {
        g.lineBetween(left - 6, cy, left + size + 6, cy);
      } else {
        g.lineBetween(cx, top - 6, cx, top + size + 6);
      }
      g.lineStyle(2.5, 0x5ce1e6, 0.72 + 0.25 * pulse);
      if (this.activeMission.axis === 'x') {
        g.lineBetween(left - 6, cy, left + size + 6, cy);
      } else {
        g.lineBetween(cx, top - 6, cx, top + size + 6);
      }
    }

    // 2. Highlight active anchor beacon ring (for reflect & distance missions)
    if (this.screen === 'playing' && this.activeMission?.anchor) {
      const pa = this.gridToWorld(this.activeMission.anchor);
      g.lineStyle(2.2, 0xf4c95d, 0.45 + 0.45 * pulse);
      g.strokeCircle(pa.x, pa.y, step * (0.58 + 0.12 * pulse));
    }
    if (this.screen === 'playing' && this.activeMission?.secondBeacon) {
      const pb = this.gridToWorld(this.activeMission.secondBeacon);
      g.lineStyle(2.2, 0x5ce1e6, 0.45 + 0.45 * pulse);
      g.strokeCircle(pb.x, pb.y, step * (0.58 + 0.12 * pulse));
    }

    // 3. Draw constellation lines, mirror beams, and distance rulers
    for (const seg of this.lines) {
      const pa = this.gridToWorld(seg.a);
      const pb = this.gridToWorld(seg.b);
      if (seg.style === 'constellation') {
        g.lineStyle(6, 0xf4c95d, 0.18);
        g.lineBetween(pa.x, pa.y, pb.x, pb.y);
        g.lineStyle(2.2, 0xffe48f, 0.92);
        g.lineBetween(pa.x, pa.y, pb.x, pb.y);
      } else if (seg.style === 'mirror') {
        g.lineStyle(5, 0x5ce1e6, 0.18);
        g.lineBetween(pa.x, pa.y, pb.x, pb.y);
        this.drawDashedLine(g, pa.x, pa.y, pb.x, pb.y, 0x5ce1e6, 0.9, 8, 6);
      } else if (seg.style === 'ruler') {
        g.lineStyle(5, 0xf4c95d, 0.2);
        g.lineBetween(pa.x, pa.y, pb.x, pb.y);
        g.lineStyle(2.4, 0xf4c95d, 0.95);
        g.lineBetween(pa.x, pa.y, pb.x, pb.y);
      }
    }

    // 4. Comet stardust trail
    if (this.cometSprite.visible) {
      const tx = this.cometSprite.x;
      const ty = this.cometSprite.y;
      const tailX = Phaser.Math.Linear(this.cometStart.x, tx, 0.72);
      const tailY = Phaser.Math.Linear(this.cometStart.y, ty, 0.72);
      g.lineStyle(6, 0x5ce1e6, 0.22);
      g.lineBetween(tailX, tailY, tx, ty);
      g.lineStyle(2, 0xffe8a3, 0.7);
      g.lineBetween(tailX, tailY, tx, ty);
    }

    // 5. Misplaced node error sparks
    for (const s of this.errorSparks) {
      const p = this.gridToWorld(s.grid);
      const alpha = Math.max(0, s.life / s.maxLife);
      const rad = step * (0.35 + (1 - alpha) * 0.45);
      g.lineStyle(2.5, 0xff6b6b, alpha);
      g.strokeCircle(p.x, p.y, rad);
      g.lineBetween(p.x - 6, p.y - 6, p.x + 6, p.y + 6);
      g.lineBetween(p.x + 6, p.y - 6, p.x - 6, p.y + 6);
    }

    // 6. Burst particles
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      g.fillStyle(p.color, alpha);
      g.fillCircle(p.x, p.y, p.radius * alpha);
    }

    // 7. Interactive hover / keyboard reticle
    if (
      this.screen === 'playing' &&
      this.hoverGrid &&
      this.activeMission?.kind !== 'distance_measure'
    ) {
      const rp = this.gridToWorld(this.hoverGrid);
      const r = Math.max(9, step * 0.36);

      // Guide hairlines back to x and y axes so Grade 6 learners read coordinates effortlessly!
      this.drawDashedLine(g, rp.x, rp.y, rp.x, cy, 0x5ce1e6, 0.32, 4, 4);
      this.drawDashedLine(g, rp.x, rp.y, cx, rp.y, 0x5ce1e6, 0.32, 4, 4);

      g.lineStyle(2, 0x5ce1e6, 0.95);
      g.strokeCircle(rp.x, rp.y, r);
      g.lineBetween(rp.x - r - 5, rp.y, rp.x - r + 3, rp.y);
      g.lineBetween(rp.x + r - 3, rp.y, rp.x + r + 5, rp.y);
      g.lineBetween(rp.x, rp.y - r - 5, rp.x, rp.y - r + 3);
      g.lineBetween(rp.x, rp.y + r - 3, rp.x, rp.y + r + 5);
      g.fillStyle(0xf4c95d, 0.95);
      g.fillCircle(rp.x, rp.y, 3);

      // Position coordinate pill tag cleanly inside grid bounds
      const tagX = this.hoverGrid.x > 5 ? rp.x - 38 : rp.x + 38;
      const tagY = this.hoverGrid.y > 6 ? rp.y + 24 : rp.y - 24;
      this.reticleTag.setText(fmtCoord(this.hoverGrid)).setPosition(tagX, tagY).setVisible(true);
    } else {
      this.reticleTag.setVisible(false);
    }
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    color: number,
    alpha: number,
    dashLen: number,
    gapLen: number
  ): void {
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 1) return;
    const ux = (x2 - x1) / dist;
    const uy = (y2 - y1) / dist;
    g.lineStyle(1.6, color, alpha);
    let d = 0;
    while (d < dist) {
      const segEnd = Math.min(dist, d + dashLen);
      g.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * segEnd, y1 + uy * segEnd);
      d += dashLen + gapLen;
    }
  }

  // =========================================================
  // PUBLIC DEBUG / PLAYTEST API
  // =========================================================

  setPaused(val: boolean): void {
    this.paused = val;
  }

  getStateSnapshot(): GameStateSnapshot {
    const acc = this.stats.attempts > 0 ? Math.round((this.stats.correct / this.stats.attempts) * 100) : 100;
    return {
      screen: this.screen,
      score: this.stats.score,
      lives: Math.ceil(this.stats.shield / 20),
      shield: this.stats.shield,
      streak: this.stats.streak,
      phase: this.activeMission?.phase ?? 1,
      missionIndex: this.stats.missionIndex,
      totalMissions: this.stats.totalMissions,
      activeMissionKind: this.activeMission?.kind ?? null,
      activePrompt: this.activeMission?.promptText ?? '',
      target: this.activeMission?.target ? { ...this.activeMission.target } : null,
      distanceAnswer:
        this.activeMission?.kind === 'distance_measure' ? (this.activeMission.distance ?? null) : null,
      player: { x: Math.round(this.craftPos.x), y: Math.round(this.craftPos.y) },
      cometActive: this.activeMission?.kind === 'comet',
      cometTimeLeft: Number(this.cometTimeLeft.toFixed(2)),
      accuracy: acc,
    };
  }
}
