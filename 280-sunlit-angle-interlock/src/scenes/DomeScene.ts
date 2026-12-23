import Phaser from 'phaser';
import type { BlueprintDef, JunctionNode, ScreenMode } from '../types';
import { BLUEPRINTS, JEWEL_PALETTE } from '../data/blueprints';
import { createSeededRng, generateAngleProblem } from '../math/angleGenerator';

interface DomeEvents {
  onSceneReady: () => void;
  onJunctionSelected: (node: JunctionNode) => void;
  onShadowedTap: () => void;
  onSunlitChanged: (ids: number[]) => void;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  phase: number;
}

export class DomeScene extends Phaser.Scene {
  private callbacks!: DomeEvents;
  private bgSprite!: Phaser.GameObjects.Image;
  private glassGraphics!: Phaser.GameObjects.Graphics;
  private ribGraphics!: Phaser.GameObjects.Graphics;
  private sunbeamGraphics!: Phaser.GameObjects.Graphics;
  private haloGraphics!: Phaser.GameObjects.Graphics;
  private moteGraphics!: Phaser.GameObjects.Graphics;
  private keystoneSprite!: Phaser.GameObjects.Image;
  private flareSprite!: Phaser.GameObjects.Image;

  private junctionSprites: Phaser.GameObjects.Sprite[] = [];
  private junctionLabels: Phaser.GameObjects.Text[] = [];
  private nodes: JunctionNode[] = [];
  private currentBlueprint: BlueprintDef = BLUEPRINTS[0];
  private screenMode: ScreenMode = 'title';
  private inspectOpen = false;
  private selectedNodeId: number | null = null;

  private domeCx = 640;
  private domeCy = 360;
  private domeRadius = 250;
  private sunbeamAngle = -Math.PI / 3;
  private elapsed = 0;
  private dustMotes: DustMote[] = [];
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private lastSunlitKey = '';

  constructor() {
    super({ key: 'DomeScene' });
  }

  public init(data?: { callbacks?: DomeEvents }): void {
    if (data?.callbacks) {
      this.callbacks = data.callbacks;
    }
    this.junctionSprites = [];
    this.junctionLabels = [];
    this.nodes = [];
    this.selectedNodeId = null;
    this.inspectOpen = false;
    this.elapsed = 0;
    this.lastSunlitKey = '';
  }

  public preload(): void {
    this.load.image('cathedral_bg', 'assets/backgrounds/cathedral_stone_bg.png');
    this.load.image('dome_keystone', 'assets/sprites/dome_keystone.png');
    this.load.spritesheet('junction_states', 'assets/sprites/junction_node_states_4x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
  }

  public create(): void {
    this.ensureGlowTexture();

    this.bgSprite = this.add.image(0, 0, 'cathedral_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.glassGraphics = this.add.graphics().setDepth(2);
    this.ribGraphics = this.add.graphics().setDepth(4);
    this.sunbeamGraphics = this.add.graphics().setDepth(5).setBlendMode(Phaser.BlendModes.ADD);
    this.haloGraphics = this.add.graphics().setDepth(6).setBlendMode(Phaser.BlendModes.ADD);
    this.moteGraphics = this.add.graphics().setDepth(12).setBlendMode(Phaser.BlendModes.ADD);

    this.keystoneSprite = this.add.image(0, 0, 'dome_keystone').setDepth(9);
    this.flareSprite = this.add
      .image(0, 0, 'golden_flare_tex')
      .setDepth(15)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0)
      .setScale(0.2);

    this.initDustMotes();
    this.loadBlueprint(0, 101);
    this.layoutDome(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutDome(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      this.clearJunctionObjects();
    });

    this.callbacks?.onSceneReady();
  }

  private ensureGlowTexture(): void {
    if (this.textures.exists('golden_flare_tex')) return;
    const size = 256;
    const canvasTex = this.textures.createCanvas('golden_flare_tex', size, size);
    if (!canvasTex) return;
    const ctx = canvasTex.getContext();
    const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 250, 220, 1)');
    grad.addColorStop(0.25, 'rgba(255, 212, 102, 0.85)');
    grad.addColorStop(0.6, 'rgba(245, 160, 38, 0.28)');
    grad.addColorStop(1, 'rgba(245, 160, 38, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    canvasTex.refresh();
  }

  private initDustMotes(): void {
    this.dustMotes = [];
    for (let i = 0; i < 28; i++) {
      this.dustMotes.push({
        x: Math.random() * Math.max(800, this.scale.width),
        y: Math.random() * Math.max(600, this.scale.height),
        vx: (Math.random() - 0.5) * 14,
        vy: -4 - Math.random() * 10,
        r: 1.4 + Math.random() * 2.2,
        alpha: 0.25 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public setScreenMode(mode: ScreenMode): void {
    this.screenMode = mode;
    this.updateSunlitNodes();
    this.redrawDome();
  }

  public setInspectOpen(open: boolean, nodeId: number | null): void {
    this.inspectOpen = open;
    this.selectedNodeId = nodeId;
    this.layoutDome(this.scale.width, this.scale.height);
    this.redrawDome();
  }

  public getNodes(): JunctionNode[] {
    return this.nodes;
  }

  public getNodeById(id: number): JunctionNode | undefined {
    return this.nodes.find((n) => n.id === id);
  }

  public loadBlueprint(blueprintIndex: number, seedBase?: number): JunctionNode[] {
    const bp = BLUEPRINTS[blueprintIndex] || BLUEPRINTS[0];
    this.currentBlueprint = bp;
    this.selectedNodeId = null;
    this.clearJunctionObjects();

    const rng = createSeededRng(seedBase ?? Date.now() + blueprintIndex * 7919);
    const nodes: JunctionNode[] = [];
    let id = 0;

    bp.rings.forEach((ring, ringIdx) => {
      for (let i = 0; i < ring.count; i++) {
        const angleRad = ring.angleOffsetRad + (i * Math.PI * 2) / ring.count;
        const swatch = JEWEL_PALETTE[(id + blueprintIndex * 2) % JEWEL_PALETTE.length];
        const rule = bp.allowedRules[id % bp.allowedRules.length];
        const problem = generateAngleProblem(rule, bp.difficulty, rng);

        nodes.push({
          id,
          ring: ringIdx,
          indexInRing: i,
          angleRad,
          radiusNorm: ring.radiusNorm,
          paneColor: swatch.hex,
          paneColorHex: swatch.css,
          paneAccentHex: swatch.accentCss,
          problem,
          status: 'unsolved',
          crackedOnce: false,
          sunlit: false,
          x: 0,
          y: 0,
        });
        id++;
      }
    });

    this.nodes = nodes;
    this.sunbeamAngle = -Math.PI / 2;
    this.createJunctionObjects();
    this.layoutDome(this.scale.width, this.scale.height);
    this.updateSunlitNodes();
    this.redrawDome();
    return this.nodes;
  }

  private clearJunctionObjects(): void {
    this.junctionSprites.forEach((s) => s.destroy());
    this.junctionLabels.forEach((t) => t.destroy());
    this.junctionSprites = [];
    this.junctionLabels = [];
  }

  private createJunctionObjects(): void {
    this.nodes.forEach((node) => {
      const sprite = this.add
        .sprite(0, 0, 'junction_states', 0)
        .setDepth(10)
        .setInteractive({ useHandCursor: true });

      sprite.on('pointerdown', () => {
        if (this.screenMode !== 'playing') return;
        if (node.status === 'locked') return;
        if (!node.sunlit) {
          this.callbacks?.onShadowedTap();
          // Nudge the sunbeam smoothly closer so player sees immediate responsiveness
          this.nudgeSunbeamToward(node.angleRad);
          return;
        }
        this.callbacks?.onJunctionSelected(node);
      });

      const label = this.add
        .text(0, 0, `${node.id + 1}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '13px',
          color: '#fff2cc',
          stroke: '#120d07',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(11);

      this.junctionSprites.push(sprite);
      this.junctionLabels.push(label);
    });
  }

  private nudgeSunbeamToward(targetAngle: number): void {
    const diff = Phaser.Math.Angle.Wrap(targetAngle - this.sunbeamAngle);
    this.sunbeamAngle += diff * 0.42;
    this.updateSunlitNodes();
    this.redrawDome();
  }

  public layoutDome(width: number, height: number): void {
    if (!this.bgSprite) return;

    // Cover full viewport with cathedral stone background
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgSprite.setPosition(width / 2, height / 2).setScale(bgScale);

    const topSafe = height < 460 ? 54 : 74;
    const bottomSafe = height < 460 ? 22 : 44;
    const availH = Math.max(220, height - topSafe - bottomSafe);

    // Shift dome left on desktop/tablet landscape when inspection drawer is open
    const drawerWidth = this.inspectOpen && width >= 720 ? Math.min(410, width * 0.42) : 0;
    const availW = Math.max(240, width - drawerWidth - 32);

    this.domeCx = (width - drawerWidth) / 2;
    this.domeCy = topSafe + availH / 2;
    this.domeRadius = Math.max(105, Math.min(availW, availH) * 0.46);

    // Keystone center medallion
    const keystoneScale = (this.domeRadius * 0.34) / 256;
    this.keystoneSprite.setPosition(this.domeCx, this.domeCy).setScale(keystoneScale);

    // Position junction sprites
    const nodeScale = Math.max(0.15, Math.min(0.28, (this.domeRadius * 0.24) / 256));
    this.nodes.forEach((node, idx) => {
      node.x = this.domeCx + Math.cos(node.angleRad) * this.domeRadius * node.radiusNorm;
      node.y = this.domeCy + Math.sin(node.angleRad) * this.domeRadius * node.radiusNorm;
      const sprite = this.junctionSprites[idx];
      const label = this.junctionLabels[idx];
      if (sprite) {
        sprite.setPosition(node.x, node.y).setScale(nodeScale);
      }
      if (label) {
        label.setPosition(node.x, node.y + this.domeRadius * 0.145);
      }
    });

    this.redrawDome();
  }

  public triggerLockFlare(node: JunctionNode): void {
    this.syncNodeVisuals();
    this.updateSunlitNodes();
    this.redrawDome();

    // Golden flare impact flash at the locked junction
    this.flareSprite.setPosition(node.x, node.y).setAlpha(0.98).setScale(0.25);
    this.tweens.killTweensOf(this.flareSprite);
    this.tweens.add({
      targets: this.flareSprite,
      scale: (this.domeRadius * 1.15) / 256,
      alpha: 0,
      duration: 620,
      ease: 'Cubic.easeOut',
    });

    // Subtle celebratory camera pulse
    this.cameras.main.flash(180, 255, 224, 140, false);
  }

  public triggerCrackEffect(node: JunctionNode): void {
    node.status = 'cracked';
    node.crackedOnce = true;
    this.syncNodeVisuals();
    this.redrawDome();
    this.cameras.main.shake(240, 0.006);
  }

  public triggerRestorationFlare(repairedNode: JunctionNode | null): void {
    if (repairedNode) {
      repairedNode.crackedOnce = false;
      if (repairedNode.status === 'cracked') {
        repairedNode.status = 'unsolved';
      }
    }
    this.syncNodeVisuals();
    this.redrawDome();

    const fx = repairedNode ? repairedNode.x : this.domeCx;
    const fy = repairedNode ? repairedNode.y : this.domeCy;
    this.flareSprite.setPosition(fx, fy).setAlpha(1).setScale(0.35);
    this.tweens.killTweensOf(this.flareSprite);
    this.tweens.add({
      targets: this.flareSprite,
      scale: (this.domeRadius * 2.0) / 256,
      alpha: 0,
      duration: 900,
      ease: 'Quad.easeOut',
    });
    this.cameras.main.flash(260, 255, 232, 150, false);
  }

  public stepSimulation(dtSeconds: number): void {
    this.elapsed += dtSeconds;

    // Pause sunbeam drift while inspecting a junction so it doesn't move away mid-solve
    if (!this.inspectOpen) {
      this.sunbeamAngle = Phaser.Math.Angle.Wrap(
        this.sunbeamAngle + this.currentBlueprint.sunbeamSpeed * dtSeconds
      );
    }

    // Gently rotate center keystone sun rosette
    if (this.keystoneSprite) {
      this.keystoneSprite.rotation = this.elapsed * 0.06;
    }

    // Drift golden dust motes
    const w = Math.max(400, this.scale.width);
    const h = Math.max(300, this.scale.height);
    for (const m of this.dustMotes) {
      m.x += m.vx * dtSeconds;
      m.y += m.vy * dtSeconds;
      if (m.y < -10) {
        m.y = h + 10;
        m.x = Math.random() * w;
      }
      if (m.x < -10) m.x = w + 10;
      if (m.x > w + 10) m.x = -10;
    }

    this.updateSunlitNodes();
    this.redrawSunbeamsAndHalos();
    this.redrawMotes();
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
  }

  private updateSunlitNodes(): void {
    const unsolved = this.nodes.filter((n) => n.status !== 'locked');
    const arc = this.currentBlueprint.sunbeamArcRad;
    const beam1 = this.sunbeamAngle;
    const beam2 = Phaser.Math.Angle.Wrap(this.sunbeamAngle + Math.PI);

    const scored: { node: JunctionNode; dist: number; inCone: boolean }[] = unsolved.map((node) => {
      const d1 = Math.abs(Phaser.Math.Angle.Wrap(node.angleRad - beam1));
      const d2 = Math.abs(Phaser.Math.Angle.Wrap(node.angleRad - beam2));
      const dist = Math.min(d1, d2);
      return { node, dist, inCone: dist <= arc * 0.52 };
    });

    for (const n of this.nodes) {
      n.sunlit = false;
    }

    let litCount = 0;
    for (const item of scored) {
      if (item.inCone) {
        item.node.sunlit = true;
        litCount++;
      }
    }

    // Always guarantee at least 2 unsolved junctions (or all remaining if <= 2) are sunlit
    const minLit = Math.min(2, unsolved.length);
    if (litCount < minLit) {
      scored.sort((a, b) => a.dist - b.dist);
      for (const item of scored) {
        if (litCount >= minLit) break;
        if (!item.node.sunlit) {
          item.node.sunlit = true;
          litCount++;
        }
      }
    }

    // Keep currently inspected node sunlit
    if (this.selectedNodeId !== null) {
      const sel = this.getNodeById(this.selectedNodeId);
      if (sel && sel.status !== 'locked') {
        sel.sunlit = true;
      }
    }

    this.syncNodeVisuals();

    const sunlitIds = this.nodes.filter((n) => n.sunlit).map((n) => n.id);
    const key = sunlitIds.join(',');
    if (key !== this.lastSunlitKey) {
      this.lastSunlitKey = key;
      this.callbacks?.onSunlitChanged(sunlitIds);
    }
  }

  private syncNodeVisuals(): void {
    const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.055;
    const baseScale = Math.max(0.15, Math.min(0.28, (this.domeRadius * 0.24) / 256));

    this.nodes.forEach((node, idx) => {
      const sprite = this.junctionSprites[idx];
      const label = this.junctionLabels[idx];
      if (!sprite || !label) return;

      if (node.status === 'locked') {
        sprite.setFrame(2); // Emerald & gold locked keystone
        sprite.setScale(baseScale * 0.96);
        sprite.setAlpha(1);
        label.setText(`${node.problem.targetDegrees}°`);
        label.setColor('#8ef5c4');
      } else if (node.status === 'cracked') {
        sprite.setFrame(3); // Cracked stressed hub
        sprite.setScale(baseScale * (node.sunlit ? pulse : 0.94));
        sprite.setAlpha(node.sunlit ? 1 : 0.8);
        label.setText(node.sunlit ? 'CRACKED' : `#${node.id + 1}`);
        label.setColor('#ff9696');
      } else if (node.sunlit) {
        sprite.setFrame(1); // Sunlit warm brass hub
        sprite.setScale(baseScale * pulse);
        sprite.setAlpha(1);
        label.setText(`#${node.id + 1}`);
        label.setColor('#ffe599');
      } else {
        sprite.setFrame(0); // Dormant wrought-iron hub
        sprite.setScale(baseScale * 0.88);
        sprite.setAlpha(0.75);
        label.setText(`#${node.id + 1}`);
        label.setColor('#9c8e78');
      }
    });
  }

  private redrawDome(): void {
    const g = this.glassGraphics;
    const r = this.ribGraphics;
    if (!g || !r) return;

    g.clear();
    r.clear();

    const cx = this.domeCx;
    const cy = this.domeCy;
    const R = this.domeRadius;

    // Outer dark circular stone & lead rim shadow
    g.fillStyle(0x0b0907, 0.92);
    g.fillCircle(cx, cy, R + 12);

    // Draw stained-glass panes per ring sector
    this.currentBlueprint.rings.forEach((ring, ringIdx) => {
      const innerR = ringIdx === 0 ? R * 0.17 : R * 0.56;
      const outerR = ringIdx === 0 && this.currentBlueprint.rings.length > 1 ? R * 0.56 : R;
      const sectorSpan = (Math.PI * 2) / ring.count;

      const ringNodes = this.nodes.filter((n) => n.ring === ringIdx);
      ringNodes.forEach((node) => {
        const a0 = node.angleRad - sectorSpan / 2;
        const a1 = node.angleRad + sectorSpan / 2;

        // Pane fill
        if (node.status === 'locked') {
          // Radiant sunlit jewel-toned stained glass!
          g.fillStyle(node.paneColor, 0.72);
          this.fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1);

          // Inner warm luminous highlight band
          g.fillStyle(0xfff1c4, 0.24);
          this.fillAnnularSector(g, cx, cy, innerR + (outerR - innerR) * 0.2, outerR - (outerR - innerR) * 0.25, a0 + 0.06, a1 - 0.06);
        } else if (node.status === 'cracked') {
          // Dim stressed amber/crimson glass with cracks
          g.fillStyle(0x451a1a, 0.65);
          this.fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1);
        } else {
          // Frosted dark cathedral blueprint glass
          g.fillStyle(node.paneColor, node.sunlit ? 0.22 : 0.09);
          this.fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1);
        }

        // Decorative lead lattice sub-ribs inside each pane
        r.lineStyle(2.2, 0x090807, 0.82);
        const midR = (innerR + outerR) * 0.5;
        r.beginPath();
        r.arc(cx, cy, midR, a0, a1, false);
        r.strokePath();

        // Radial lead separator ribs
        r.lineStyle(6.5, 0x090807, 1);
        r.beginPath();
        r.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
        r.lineTo(cx + Math.cos(a0) * outerR, cy + Math.sin(a0) * outerR);
        r.strokePath();

        r.lineStyle(1.6, 0x6f6149, 0.55);
        r.beginPath();
        r.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
        r.lineTo(cx + Math.cos(a0) * outerR, cy + Math.sin(a0) * outerR);
        r.strokePath();

        // Draw jagged glass cracks if fractured
        if (node.crackedOnce && node.status !== 'locked') {
          r.lineStyle(2.2, 0xffd2a6, 0.78);
          this.drawCrackLines(r, node.x, node.y, (outerR - innerR) * 0.42, node.id);
        }
      });
    });

    // Concentric heavy black wrought-iron rings with antique brass trim
    const ringRadii =
      this.currentBlueprint.rings.length > 1
        ? [R * 0.17, R * 0.56, R]
        : [R * 0.17, R];

    for (const rad of ringRadii) {
      r.lineStyle(8, 0x090807, 1);
      r.strokeCircle(cx, cy, rad);
      r.lineStyle(2, 0xd4a64c, 0.65);
      r.strokeCircle(cx, cy, rad);
    }

    this.redrawSunbeamsAndHalos();
  }

  private fillAnnularSector(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    innerR: number,
    outerR: number,
    a0: number,
    a1: number
  ): void {
    const steps = 16;
    g.beginPath();
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      const x = cx + Math.cos(a) * outerR;
      const y = cy + Math.sin(a) * outerR;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const a = a0 + ((a1 - a0) * i) / steps;
      const x = cx + Math.cos(a) * innerR;
      const y = cy + Math.sin(a) * innerR;
      g.lineTo(x, y);
    }
    g.closePath();
    g.fillPath();
  }

  private drawCrackLines(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    len: number,
    seed: number
  ): void {
    for (let i = 0; i < 4; i++) {
      const baseA = seed * 1.7 + i * 1.55;
      const x1 = x + Math.cos(baseA) * len * 0.45;
      const y1 = y + Math.sin(baseA) * len * 0.45;
      const x2 = x + Math.cos(baseA + 0.28) * len * 0.9;
      const y2 = y + Math.sin(baseA + 0.28) * len * 0.9;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x1, y1);
      g.lineTo(x2, y2);
      g.strokePath();
    }
  }

  private redrawSunbeamsAndHalos(): void {
    const sg = this.sunbeamGraphics;
    const hg = this.haloGraphics;
    if (!sg || !hg) return;

    sg.clear();
    hg.clear();

    const cx = this.domeCx;
    const cy = this.domeCy;
    const R = this.domeRadius * 1.06;
    const halfArc = this.currentBlueprint.sunbeamArcRad * 0.5;

    // Two opposing sweeping warm golden cathedral sunbeams
    for (const offset of [0, Math.PI]) {
      const a = this.sunbeamAngle + offset;
      sg.fillStyle(0xffd275, 0.13);
      this.fillAnnularSector(sg, cx, cy, this.domeRadius * 0.14, R, a - halfArc, a + halfArc);
      sg.fillStyle(0xffe9ad, 0.08);
      this.fillAnnularSector(sg, cx, cy, this.domeRadius * 0.14, R, a - halfArc * 0.55, a + halfArc * 0.55);
    }

    // Pulsing golden selection/sunlit halos on active junctions
    const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 4.5);
    for (const node of this.nodes) {
      if (node.status === 'locked') continue;
      if (node.id === this.selectedNodeId) {
        hg.lineStyle(3.5, 0xffe9a3, 0.95);
        hg.strokeCircle(node.x, node.y, this.domeRadius * 0.145);
        hg.fillStyle(0xffc95c, 0.22);
        hg.fillCircle(node.x, node.y, this.domeRadius * 0.13);
      } else if (node.sunlit) {
        hg.fillStyle(0xffc95c, 0.16 * pulse);
        hg.fillCircle(node.x, node.y, this.domeRadius * 0.135);
        hg.lineStyle(2, 0xffe08a, 0.65 * pulse);
        hg.strokeCircle(node.x, node.y, this.domeRadius * (0.115 + 0.015 * pulse));
      }
    }
  }

  private redrawMotes(): void {
    const mg = this.moteGraphics;
    if (!mg) return;
    mg.clear();
    for (const m of this.dustMotes) {
      const twinkle = 0.5 + 0.5 * Math.sin(this.elapsed * 2.2 + m.phase);
      mg.fillStyle(0xffe7a8, m.alpha * twinkle);
      mg.fillCircle(m.x, m.y, m.r);
    }
  }
}
