(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    try {
      return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
    } catch (e) {
      throw mod = 0, e;
    }
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // ../tmp/pf-build-phaser-shim-zbV3RS/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-zbV3RS/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // ../opt/pillowfort/web-kit/platform.ts
  var HOST_STORAGE_TIMEOUT_MS = 2e3;
  var timedOutStorages = /* @__PURE__ */ new WeakSet();
  function getPillowfort() {
    return globalThis.pillowfort;
  }
  function callHostStorage(storage, fn) {
    if (timedOutStorages.has(storage)) {
      return Promise.reject(new Error("Host storage timed out"));
    }
    return new Promise((resolve, reject) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        timedOutStorages.add(storage);
        console.warn(
          "[web-kit] host storage timed out; falling back to localStorage for this session."
        );
        reject(new Error("Host storage timed out"));
      }, HOST_STORAGE_TIMEOUT_MS);
      Promise.resolve().then(fn).then(
        (value) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve(value);
          }
        },
        (err) => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        }
      );
    });
  }
  function readLocalStorage(key, defaultValue) {
    try {
      const raw = globalThis.localStorage?.getItem(key);
      if (raw === null || raw === void 0) return defaultValue;
      return JSON.parse(raw);
    } catch {
      return defaultValue;
    }
  }
  function writeLocalStorage(key, value) {
    try {
      if (value === void 0) {
        globalThis.localStorage?.removeItem(key);
        return;
      }
      const serialized = JSON.stringify(value);
      if (serialized !== void 0) {
        globalThis.localStorage?.setItem(key, serialized);
      }
    } catch {
    }
  }
  async function loadState(key, defaultValue) {
    const storage = getPillowfort()?.storage;
    if (storage?.get) {
      try {
        const value = await callHostStorage(
          storage,
          () => storage.get(key, defaultValue)
        );
        return value === null || value === void 0 ? defaultValue : value;
      } catch {
      }
    }
    return readLocalStorage(key, defaultValue);
  }
  async function saveState(key, value) {
    const storage = getPillowfort()?.storage;
    if (storage?.set) {
      try {
        return await callHostStorage(storage, () => storage.set(key, value));
      } catch {
      }
    }
    writeLocalStorage(key, value);
    return value;
  }

  // src/data/blueprints.ts
  var JEWEL_PALETTE = [
    { name: "Amber", hex: 15768619, css: "#f09c2b", accentCss: "#ffe29c" },
    { name: "Cobalt", hex: 3110616, css: "#2f76d8", accentCss: "#8ec4ff" },
    { name: "Emerald", hex: 2402414, css: "#24a86e", accentCss: "#8ef5c4" },
    { name: "Ruby", hex: 13186373, css: "#c93545", accentCss: "#ff96a1" },
    { name: "Amethyst", hex: 9260244, css: "#8d4cd4", accentCss: "#d6b0ff" },
    { name: "Topaz", hex: 14254118, css: "#d98026", accentCss: "#ffd499" },
    { name: "Sapphire", hex: 2447288, css: "#2557b8", accentCss: "#89b0ff" },
    { name: "Teal", hex: 2006678, css: "#1e9e96", accentCss: "#8ff2eb" }
  ];
  var BLUEPRINTS = [
    {
      id: "nave-oculus",
      roman: "I",
      name: "Nave Oculus",
      subtitle: "Foundational Vertical, Complementary & Supplementary Locks",
      rings: [
        { count: 6, radiusNorm: 0.68, angleOffsetRad: -Math.PI / 2 }
      ],
      difficulty: 1,
      allowedRules: ["vertical", "complementary", "supplementary"],
      sunbeamSpeed: 0.14,
      sunbeamArcRad: 0.72
    },
    {
      id: "transept-rose",
      roman: "II",
      name: "Transept Rose",
      subtitle: "Two-Sided Algebraic Ribs & Adjacent Known Spans",
      rings: [
        { count: 8, radiusNorm: 0.72, angleOffsetRad: -Math.PI / 2 }
      ],
      difficulty: 2,
      allowedRules: ["vertical", "complementary", "supplementary", "adjacent"],
      sunbeamSpeed: 0.18,
      sunbeamArcRad: 0.62
    },
    {
      id: "grand-lantern",
      roman: "III",
      name: "Grand Lantern",
      subtitle: "Dual-Ring Cathedral Ribs with Shifting Sunbeams",
      rings: [
        { count: 4, radiusNorm: 0.44, angleOffsetRad: -Math.PI / 4 },
        { count: 6, radiusNorm: 0.8, angleOffsetRad: -Math.PI / 2 }
      ],
      difficulty: 3,
      allowedRules: ["vertical", "complementary", "supplementary", "adjacent"],
      sunbeamSpeed: 0.22,
      sunbeamArcRad: 0.56
    },
    {
      id: "celestial-crown",
      roman: "IV",
      name: "Celestial Crown",
      subtitle: "Master Glazier Dome \u2014 Full Twelve-Junction Interlock",
      rings: [
        { count: 4, radiusNorm: 0.43, angleOffsetRad: 0 },
        { count: 8, radiusNorm: 0.81, angleOffsetRad: -Math.PI / 2 }
      ],
      difficulty: 4,
      allowedRules: ["vertical", "complementary", "supplementary", "adjacent"],
      sunbeamSpeed: 0.26,
      sunbeamArcRad: 0.52
    }
  ];

  // src/scenes/DomeScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/math/angleGenerator.ts
  function formatLinearExpr(coeff, constant) {
    if (coeff === 0) {
      return `${constant}\xB0`;
    }
    const xPart = coeff === 1 ? "x" : `${coeff}x`;
    if (constant === 0) {
      return `${xPart}\xB0`;
    }
    if (constant > 0) {
      return `${xPart} + ${constant}\xB0`;
    }
    return `${xPart} - ${Math.abs(constant)}\xB0`;
  }
  function makeExpr(coeff, constant) {
    return {
      coeff,
      constant,
      text: formatLinearExpr(coeff, constant)
    };
  }
  function exprBare(e) {
    return e.text.replace(/°/g, "");
  }
  function pick(arr, rng) {
    return arr[Math.floor(rng() * arr.length)];
  }
  function randInt(min, max, rng) {
    return min + Math.floor(rng() * (max - min + 1));
  }
  function createSeededRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  function generateAngleProblem(rule, difficulty, rng = Math.random) {
    for (let attempt = 0; attempt < 80; attempt++) {
      const candidate = tryGenerate(rule, difficulty, rng);
      if (candidate) return candidate;
    }
    if (rule === "vertical") {
      return buildProblem("vertical", null, makeExpr(3, 15), makeExpr(2, 40), 25, 90, 90, "A");
    }
    if (rule === "complementary") {
      return buildProblem("complementary", 90, makeExpr(3, 5), makeExpr(2, 10), 15, 50, 40, "A");
    }
    if (rule === "adjacent") {
      return buildProblem("adjacent", 120, makeExpr(3, 10), makeExpr(2, 10), 20, 70, 50, "A");
    }
    return buildProblem("supplementary", 180, makeExpr(3, 15), makeExpr(2, -10), 35, 120, 60, "A");
  }
  function tryGenerate(rule, difficulty, rng) {
    const twoSided = difficulty >= 2 || rng() < 0.55;
    if (rule === "vertical") {
      const x2 = randInt(5, difficulty >= 3 ? 28 : 20, rng);
      const angle = randInt(32, 142, rng);
      const aCoeff2 = randInt(2, difficulty >= 3 ? 6 : 4, rng);
      const aConst2 = angle - aCoeff2 * x2;
      if (Math.abs(aConst2) > 45) return null;
      let bCoeff2 = 0;
      let bConst2 = angle;
      if (twoSided) {
        const diffs = difficulty >= 3 ? [1, 2, 3] : [1, 2];
        const delta = pick(diffs, rng) * (rng() < 0.5 ? 1 : -1);
        bCoeff2 = aCoeff2 + delta;
        if (bCoeff2 < 1 || bCoeff2 > 7 || bCoeff2 === aCoeff2) return null;
        bConst2 = angle - bCoeff2 * x2;
        if (Math.abs(bConst2) > 50) return null;
      }
      const targetSlot2 = rng() < 0.55 ? "A" : "B";
      return buildProblem(
        "vertical",
        null,
        makeExpr(aCoeff2, aConst2),
        makeExpr(bCoeff2, bConst2),
        x2,
        angle,
        angle,
        targetSlot2
      );
    }
    const total = rule === "complementary" ? 90 : rule === "supplementary" ? 180 : pick([110, 120, 125, 130, 135, 140, 150, 160], rng);
    const minAngle = rule === "complementary" ? 18 : 25;
    const maxAngle = total - minAngle;
    const angleA = randInt(minAngle, maxAngle, rng);
    const angleB = total - angleA;
    if (Math.abs(angleA - angleB) < 8) return null;
    const x = randInt(4, difficulty >= 3 ? 26 : 18, rng);
    const aCoeff = randInt(1, difficulty >= 3 ? 5 : 3, rng);
    const aConst = angleA - aCoeff * x;
    if (Math.abs(aConst) > 40) return null;
    let bCoeff = 0;
    let bConst = angleB;
    if (twoSided) {
      bCoeff = randInt(1, difficulty >= 3 ? 5 : 3, rng);
      bConst = angleB - bCoeff * x;
      if (Math.abs(bConst) > 40) return null;
    }
    if (aCoeff === 0 && bCoeff === 0) return null;
    if (aCoeff === 1 && aConst === 0 && bCoeff === 0) return null;
    const targetSlot = bCoeff > 0 && rng() < 0.45 ? "B" : "A";
    return buildProblem(
      rule,
      total,
      makeExpr(aCoeff, aConst),
      makeExpr(bCoeff, bConst),
      x,
      angleA,
      angleB,
      targetSlot
    );
  }
  function buildProblem(rule, totalDegrees, exprA, exprB, xSolution, angleA, angleB, targetSlot) {
    const aStr = exprBare(exprA);
    const bStr = exprBare(exprB);
    let equationText = "";
    let hintText = "";
    if (rule === "vertical") {
      equationText = `${aStr} = ${bStr}`;
      hintText = "Opposite angles across intersecting ribs are vertical and equal (A = B).";
    } else if (rule === "complementary") {
      equationText = `(${aStr}) + (${bStr}) = 90`;
      hintText = "The square corner marks a 90\xB0 right angle \u2014 these complementary angles sum to 90\xB0.";
    } else if (rule === "supplementary") {
      equationText = `(${aStr}) + (${bStr}) = 180`;
      hintText = "These angles sit on a straight steel rib \u2014 supplementary angles sum to 180\xB0.";
    } else {
      equationText = `(${aStr}) + (${bStr}) = ${totalDegrees}`;
      hintText = `Both adjacent angles sit inside the marked ${totalDegrees}\xB0 span \u2014 they sum to ${totalDegrees}\xB0.`;
    }
    return {
      rule,
      totalDegrees,
      exprA,
      exprB,
      xSolution,
      angleA,
      angleB,
      targetSlot,
      targetDegrees: targetSlot === "A" ? angleA : angleB,
      equationText,
      hintText
    };
  }

  // src/scenes/DomeScene.ts
  var DomeScene = class extends import_phaser.default.Scene {
    callbacks;
    bgSprite;
    glassGraphics;
    ribGraphics;
    sunbeamGraphics;
    haloGraphics;
    moteGraphics;
    keystoneSprite;
    flareSprite;
    junctionSprites = [];
    junctionLabels = [];
    nodes = [];
    currentBlueprint = BLUEPRINTS[0];
    screenMode = "title";
    inspectOpen = false;
    selectedNodeId = null;
    domeCx = 640;
    domeCy = 360;
    domeRadius = 250;
    sunbeamAngle = -Math.PI / 3;
    elapsed = 0;
    dustMotes = [];
    resizeHandler;
    lastSunlitKey = "";
    constructor() {
      super({ key: "DomeScene" });
    }
    init(data) {
      if (data?.callbacks) {
        this.callbacks = data.callbacks;
      }
      this.junctionSprites = [];
      this.junctionLabels = [];
      this.nodes = [];
      this.selectedNodeId = null;
      this.inspectOpen = false;
      this.elapsed = 0;
      this.lastSunlitKey = "";
    }
    preload() {
      this.load.image("cathedral_bg", "assets/backgrounds/cathedral_stone_bg.png");
      this.load.image("dome_keystone", "assets/sprites/dome_keystone.png");
      this.load.spritesheet("junction_states", "assets/sprites/junction_node_states_4x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
    }
    create() {
      this.ensureGlowTexture();
      this.bgSprite = this.add.image(0, 0, "cathedral_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.glassGraphics = this.add.graphics().setDepth(2);
      this.ribGraphics = this.add.graphics().setDepth(4);
      this.sunbeamGraphics = this.add.graphics().setDepth(5).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.haloGraphics = this.add.graphics().setDepth(6).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.moteGraphics = this.add.graphics().setDepth(12).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.keystoneSprite = this.add.image(0, 0, "dome_keystone").setDepth(9);
      this.flareSprite = this.add.image(0, 0, "golden_flare_tex").setDepth(15).setBlendMode(import_phaser.default.BlendModes.ADD).setAlpha(0).setScale(0.2);
      this.initDustMotes();
      this.loadBlueprint(0, 101);
      this.layoutDome(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutDome(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
        this.clearJunctionObjects();
      });
      this.callbacks?.onSceneReady();
    }
    ensureGlowTexture() {
      if (this.textures.exists("golden_flare_tex")) return;
      const size = 256;
      const canvasTex = this.textures.createCanvas("golden_flare_tex", size, size);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
      grad.addColorStop(0, "rgba(255, 250, 220, 1)");
      grad.addColorStop(0.25, "rgba(255, 212, 102, 0.85)");
      grad.addColorStop(0.6, "rgba(245, 160, 38, 0.28)");
      grad.addColorStop(1, "rgba(245, 160, 38, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      canvasTex.refresh();
    }
    initDustMotes() {
      this.dustMotes = [];
      for (let i = 0; i < 28; i++) {
        this.dustMotes.push({
          x: Math.random() * Math.max(800, this.scale.width),
          y: Math.random() * Math.max(600, this.scale.height),
          vx: (Math.random() - 0.5) * 14,
          vy: -4 - Math.random() * 10,
          r: 1.4 + Math.random() * 2.2,
          alpha: 0.25 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2
        });
      }
    }
    setScreenMode(mode) {
      this.screenMode = mode;
      this.updateSunlitNodes();
      this.redrawDome();
    }
    setInspectOpen(open, nodeId) {
      this.inspectOpen = open;
      this.selectedNodeId = nodeId;
      this.layoutDome(this.scale.width, this.scale.height);
      this.redrawDome();
    }
    getNodes() {
      return this.nodes;
    }
    getNodeById(id) {
      return this.nodes.find((n) => n.id === id);
    }
    loadBlueprint(blueprintIndex, seedBase) {
      const bp = BLUEPRINTS[blueprintIndex] || BLUEPRINTS[0];
      this.currentBlueprint = bp;
      this.selectedNodeId = null;
      this.clearJunctionObjects();
      const rng = createSeededRng(seedBase ?? Date.now() + blueprintIndex * 7919);
      const nodes = [];
      let id = 0;
      bp.rings.forEach((ring, ringIdx) => {
        for (let i = 0; i < ring.count; i++) {
          const angleRad = ring.angleOffsetRad + i * Math.PI * 2 / ring.count;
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
            status: "unsolved",
            crackedOnce: false,
            sunlit: false,
            x: 0,
            y: 0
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
    clearJunctionObjects() {
      this.junctionSprites.forEach((s) => s.destroy());
      this.junctionLabels.forEach((t) => t.destroy());
      this.junctionSprites = [];
      this.junctionLabels = [];
    }
    createJunctionObjects() {
      this.nodes.forEach((node) => {
        const sprite = this.add.sprite(0, 0, "junction_states", 0).setDepth(10).setInteractive({ useHandCursor: true });
        sprite.on("pointerdown", () => {
          if (this.screenMode !== "playing") return;
          if (node.status === "locked") return;
          if (!node.sunlit) {
            this.callbacks?.onShadowedTap();
            this.nudgeSunbeamToward(node.angleRad);
            return;
          }
          this.callbacks?.onJunctionSelected(node);
        });
        const label = this.add.text(0, 0, `${node.id + 1}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "13px",
          color: "#fff2cc",
          stroke: "#120d07",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(11);
        this.junctionSprites.push(sprite);
        this.junctionLabels.push(label);
      });
    }
    nudgeSunbeamToward(targetAngle) {
      const diff = import_phaser.default.Math.Angle.Wrap(targetAngle - this.sunbeamAngle);
      this.sunbeamAngle += diff * 0.42;
      this.updateSunlitNodes();
      this.redrawDome();
    }
    layoutDome(width, height) {
      if (!this.bgSprite) return;
      const bgScale = Math.max(width / 2048, height / 1024);
      this.bgSprite.setPosition(width / 2, height / 2).setScale(bgScale);
      const topSafe = height < 460 ? 54 : 74;
      const bottomSafe = height < 460 ? 22 : 44;
      const availH = Math.max(220, height - topSafe - bottomSafe);
      const drawerWidth = this.inspectOpen && width >= 720 ? Math.min(410, width * 0.42) : 0;
      const availW = Math.max(240, width - drawerWidth - 32);
      this.domeCx = (width - drawerWidth) / 2;
      this.domeCy = topSafe + availH / 2;
      this.domeRadius = Math.max(105, Math.min(availW, availH) * 0.46);
      const keystoneScale = this.domeRadius * 0.34 / 256;
      this.keystoneSprite.setPosition(this.domeCx, this.domeCy).setScale(keystoneScale);
      const nodeScale = Math.max(0.15, Math.min(0.28, this.domeRadius * 0.24 / 256));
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
    triggerLockFlare(node) {
      this.syncNodeVisuals();
      this.updateSunlitNodes();
      this.redrawDome();
      this.flareSprite.setPosition(node.x, node.y).setAlpha(0.98).setScale(0.25);
      this.tweens.killTweensOf(this.flareSprite);
      this.tweens.add({
        targets: this.flareSprite,
        scale: this.domeRadius * 1.15 / 256,
        alpha: 0,
        duration: 620,
        ease: "Cubic.easeOut"
      });
      this.cameras.main.flash(180, 255, 224, 140, false);
    }
    triggerCrackEffect(node) {
      node.status = "cracked";
      node.crackedOnce = true;
      this.syncNodeVisuals();
      this.redrawDome();
      this.cameras.main.shake(240, 6e-3);
    }
    triggerRestorationFlare(repairedNode) {
      if (repairedNode) {
        repairedNode.crackedOnce = false;
        if (repairedNode.status === "cracked") {
          repairedNode.status = "unsolved";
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
        scale: this.domeRadius * 2 / 256,
        alpha: 0,
        duration: 900,
        ease: "Quad.easeOut"
      });
      this.cameras.main.flash(260, 255, 232, 150, false);
    }
    stepSimulation(dtSeconds) {
      this.elapsed += dtSeconds;
      if (!this.inspectOpen) {
        this.sunbeamAngle = import_phaser.default.Math.Angle.Wrap(
          this.sunbeamAngle + this.currentBlueprint.sunbeamSpeed * dtSeconds
        );
      }
      if (this.keystoneSprite) {
        this.keystoneSprite.rotation = this.elapsed * 0.06;
      }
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
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    updateSunlitNodes() {
      const unsolved = this.nodes.filter((n) => n.status !== "locked");
      const arc = this.currentBlueprint.sunbeamArcRad;
      const beam1 = this.sunbeamAngle;
      const beam2 = import_phaser.default.Math.Angle.Wrap(this.sunbeamAngle + Math.PI);
      const scored = unsolved.map((node) => {
        const d1 = Math.abs(import_phaser.default.Math.Angle.Wrap(node.angleRad - beam1));
        const d2 = Math.abs(import_phaser.default.Math.Angle.Wrap(node.angleRad - beam2));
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
      if (this.selectedNodeId !== null) {
        const sel = this.getNodeById(this.selectedNodeId);
        if (sel && sel.status !== "locked") {
          sel.sunlit = true;
        }
      }
      this.syncNodeVisuals();
      const sunlitIds = this.nodes.filter((n) => n.sunlit).map((n) => n.id);
      const key = sunlitIds.join(",");
      if (key !== this.lastSunlitKey) {
        this.lastSunlitKey = key;
        this.callbacks?.onSunlitChanged(sunlitIds);
      }
    }
    syncNodeVisuals() {
      const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.055;
      const baseScale = Math.max(0.15, Math.min(0.28, this.domeRadius * 0.24 / 256));
      this.nodes.forEach((node, idx) => {
        const sprite = this.junctionSprites[idx];
        const label = this.junctionLabels[idx];
        if (!sprite || !label) return;
        if (node.status === "locked") {
          sprite.setFrame(2);
          sprite.setScale(baseScale * 0.96);
          sprite.setAlpha(1);
          label.setText(`${node.problem.targetDegrees}\xB0`);
          label.setColor("#8ef5c4");
        } else if (node.status === "cracked") {
          sprite.setFrame(3);
          sprite.setScale(baseScale * (node.sunlit ? pulse : 0.94));
          sprite.setAlpha(node.sunlit ? 1 : 0.8);
          label.setText(node.sunlit ? "CRACKED" : `#${node.id + 1}`);
          label.setColor("#ff9696");
        } else if (node.sunlit) {
          sprite.setFrame(1);
          sprite.setScale(baseScale * pulse);
          sprite.setAlpha(1);
          label.setText(`#${node.id + 1}`);
          label.setColor("#ffe599");
        } else {
          sprite.setFrame(0);
          sprite.setScale(baseScale * 0.88);
          sprite.setAlpha(0.75);
          label.setText(`#${node.id + 1}`);
          label.setColor("#9c8e78");
        }
      });
    }
    redrawDome() {
      const g = this.glassGraphics;
      const r = this.ribGraphics;
      if (!g || !r) return;
      g.clear();
      r.clear();
      const cx = this.domeCx;
      const cy = this.domeCy;
      const R = this.domeRadius;
      g.fillStyle(723207, 0.92);
      g.fillCircle(cx, cy, R + 12);
      this.currentBlueprint.rings.forEach((ring, ringIdx) => {
        const innerR = ringIdx === 0 ? R * 0.17 : R * 0.56;
        const outerR = ringIdx === 0 && this.currentBlueprint.rings.length > 1 ? R * 0.56 : R;
        const sectorSpan = Math.PI * 2 / ring.count;
        const ringNodes = this.nodes.filter((n) => n.ring === ringIdx);
        ringNodes.forEach((node) => {
          const a0 = node.angleRad - sectorSpan / 2;
          const a1 = node.angleRad + sectorSpan / 2;
          if (node.status === "locked") {
            g.fillStyle(node.paneColor, 0.72);
            this.fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1);
            g.fillStyle(16773572, 0.24);
            this.fillAnnularSector(g, cx, cy, innerR + (outerR - innerR) * 0.2, outerR - (outerR - innerR) * 0.25, a0 + 0.06, a1 - 0.06);
          } else if (node.status === "cracked") {
            g.fillStyle(4528666, 0.65);
            this.fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1);
          } else {
            g.fillStyle(node.paneColor, node.sunlit ? 0.22 : 0.09);
            this.fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1);
          }
          r.lineStyle(2.2, 591879, 0.82);
          const midR = (innerR + outerR) * 0.5;
          r.beginPath();
          r.arc(cx, cy, midR, a0, a1, false);
          r.strokePath();
          r.lineStyle(6.5, 591879, 1);
          r.beginPath();
          r.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
          r.lineTo(cx + Math.cos(a0) * outerR, cy + Math.sin(a0) * outerR);
          r.strokePath();
          r.lineStyle(1.6, 7299401, 0.55);
          r.beginPath();
          r.moveTo(cx + Math.cos(a0) * innerR, cy + Math.sin(a0) * innerR);
          r.lineTo(cx + Math.cos(a0) * outerR, cy + Math.sin(a0) * outerR);
          r.strokePath();
          if (node.crackedOnce && node.status !== "locked") {
            r.lineStyle(2.2, 16765606, 0.78);
            this.drawCrackLines(r, node.x, node.y, (outerR - innerR) * 0.42, node.id);
          }
        });
      });
      const ringRadii = this.currentBlueprint.rings.length > 1 ? [R * 0.17, R * 0.56, R] : [R * 0.17, R];
      for (const rad of ringRadii) {
        r.lineStyle(8, 591879, 1);
        r.strokeCircle(cx, cy, rad);
        r.lineStyle(2, 13936204, 0.65);
        r.strokeCircle(cx, cy, rad);
      }
      this.redrawSunbeamsAndHalos();
    }
    fillAnnularSector(g, cx, cy, innerR, outerR, a0, a1) {
      const steps = 16;
      g.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = a0 + (a1 - a0) * i / steps;
        const x = cx + Math.cos(a) * outerR;
        const y = cy + Math.sin(a) * outerR;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      for (let i = steps; i >= 0; i--) {
        const a = a0 + (a1 - a0) * i / steps;
        const x = cx + Math.cos(a) * innerR;
        const y = cy + Math.sin(a) * innerR;
        g.lineTo(x, y);
      }
      g.closePath();
      g.fillPath();
    }
    drawCrackLines(g, x, y, len, seed) {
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
    redrawSunbeamsAndHalos() {
      const sg = this.sunbeamGraphics;
      const hg = this.haloGraphics;
      if (!sg || !hg) return;
      sg.clear();
      hg.clear();
      const cx = this.domeCx;
      const cy = this.domeCy;
      const R = this.domeRadius * 1.06;
      const halfArc = this.currentBlueprint.sunbeamArcRad * 0.5;
      for (const offset of [0, Math.PI]) {
        const a = this.sunbeamAngle + offset;
        sg.fillStyle(16765557, 0.13);
        this.fillAnnularSector(sg, cx, cy, this.domeRadius * 0.14, R, a - halfArc, a + halfArc);
        sg.fillStyle(16771501, 0.08);
        this.fillAnnularSector(sg, cx, cy, this.domeRadius * 0.14, R, a - halfArc * 0.55, a + halfArc * 0.55);
      }
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 4.5);
      for (const node of this.nodes) {
        if (node.status === "locked") continue;
        if (node.id === this.selectedNodeId) {
          hg.lineStyle(3.5, 16771491, 0.95);
          hg.strokeCircle(node.x, node.y, this.domeRadius * 0.145);
          hg.fillStyle(16763228, 0.22);
          hg.fillCircle(node.x, node.y, this.domeRadius * 0.13);
        } else if (node.sunlit) {
          hg.fillStyle(16763228, 0.16 * pulse);
          hg.fillCircle(node.x, node.y, this.domeRadius * 0.135);
          hg.lineStyle(2, 16769162, 0.65 * pulse);
          hg.strokeCircle(node.x, node.y, this.domeRadius * (0.115 + 0.015 * pulse));
        }
      }
    }
    redrawMotes() {
      const mg = this.moteGraphics;
      if (!mg) return;
      mg.clear();
      for (const m of this.dustMotes) {
        const twinkle = 0.5 + 0.5 * Math.sin(this.elapsed * 2.2 + m.phase);
        mg.fillStyle(16770984, m.alpha * twinkle);
        mg.fillCircle(m.x, m.y, m.r);
      }
    }
  };

  // ../opt/pillowfort/web-kit/audio.ts
  function clamp01(v) {
    return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0;
  }
  async function readSavedMute(key) {
    const val = await loadState(key, null);
    return typeof val === "boolean" ? val : null;
  }
  function writeSavedMute(key, muted) {
    void saveState(key, muted);
  }
  function createAudio(options = {}) {
    let bgmVolume = clamp01(options.bgmVolume ?? 0.5);
    let sfxVolume = clamp01(options.sfxVolume ?? 0.8);
    let muted = Boolean(options.muted ?? false);
    const muteStorageKey = options.muteStorageKey;
    const defaultSfxMinGapMs = Math.max(0, options.defaultSfxMinGapMs ?? 40);
    const now = options.now ?? (() => performance.now());
    let ctx = null;
    let masterGain = null;
    let bgmGain = null;
    let sfxGain = null;
    let disposed = false;
    let muteExplicitlySet = false;
    const rawBytes = /* @__PURE__ */ new Map();
    const decoded = /* @__PURE__ */ new Map();
    const pendingLoads = /* @__PURE__ */ new Map();
    const registeredKeys = /* @__PURE__ */ new Set();
    const pendingDecodes = /* @__PURE__ */ new Map();
    const lastSfxAt = /* @__PURE__ */ new Map();
    let currentBgm = null;
    let pendingBgm = null;
    let loadingBgmKey = null;
    let bgmGeneration = 0;
    if (muteStorageKey) {
      void readSavedMute(muteStorageKey).then((saved) => {
        if (!disposed && !muteExplicitlySet && saved !== null) {
          muted = saved;
          syncGains();
        }
      });
    }
    function syncGains() {
      if (masterGain) masterGain.gain.value = muted ? 0 : 1;
      if (bgmGain) bgmGain.gain.value = bgmVolume;
      if (sfxGain) sfxGain.gain.value = sfxVolume;
    }
    function ensureContext() {
      if (disposed) return null;
      if (ctx) return ctx;
      const ctor = options.createContext ?? (() => {
        const AudioCtx = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!AudioCtx) throw new Error("AudioContext unavailable");
        return new AudioCtx();
      });
      try {
        ctx = ctor();
        masterGain = ctx.createGain();
        bgmGain = ctx.createGain();
        sfxGain = ctx.createGain();
        bgmGain.connect(masterGain);
        sfxGain.connect(masterGain);
        masterGain.connect(ctx.destination);
        syncGains();
        return ctx;
      } catch {
        ctx = null;
        return null;
      }
    }
    async function fetchBytes(url) {
      try {
        const res = await fetch(String(url));
        if (!res.ok) return null;
        return await res.arrayBuffer();
      } catch {
        return null;
      }
    }
    async function resolveBuffer(keyOrUrl) {
      if (disposed) return null;
      const cached = decoded.get(keyOrUrl);
      if (cached) return cached;
      const inflight = pendingDecodes.get(keyOrUrl);
      if (inflight) return inflight;
      const task = (async () => {
        try {
          const pendingLoad = pendingLoads.get(keyOrUrl);
          if (pendingLoad) {
            await pendingLoad;
            if (disposed) return null;
            const afterLoad = decoded.get(keyOrUrl);
            if (afterLoad) return afterLoad;
          }
          const audioCtx = ensureContext();
          if (!audioCtx) return null;
          let bytes = rawBytes.get(keyOrUrl);
          if (!bytes) {
            if (registeredKeys.has(keyOrUrl)) return null;
            const fetched = await fetchBytes(keyOrUrl);
            if (!fetched || disposed) return null;
            bytes = fetched;
          }
          const buf = await audioCtx.decodeAudioData(bytes.slice(0));
          if (disposed) return null;
          rawBytes.delete(keyOrUrl);
          decoded.set(keyOrUrl, buf);
          return buf;
        } catch {
          rawBytes.delete(keyOrUrl);
          return null;
        } finally {
          pendingDecodes.delete(keyOrUrl);
        }
      })();
      pendingDecodes.set(keyOrUrl, task);
      return task;
    }
    function stopBgm(fadeMs = 0) {
      bgmGeneration++;
      pendingBgm = null;
      loadingBgmKey = null;
      if (!currentBgm) return;
      const active = currentBgm;
      currentBgm = null;
      try {
        if (fadeMs > 0 && ctx && active.gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          active.gain.gain.cancelScheduledValues?.(t);
          active.gain.gain.setValueAtTime?.(active.gain.gain.value, t);
          active.gain.gain.linearRampToValueAtTime(0, t + fadeMs / 1e3);
          active.source.stop(t + fadeMs / 1e3);
        } else {
          active.source.stop();
        }
      } catch {
      }
    }
    function startBgmNow(key, opts, gen) {
      loadingBgmKey = key;
      void resolveBuffer(key).then((buffer) => {
        if (gen === bgmGeneration && loadingBgmKey === key) {
          loadingBgmKey = null;
        }
        if (disposed || gen !== bgmGeneration || !buffer || !ctx || !bgmGain) {
          return;
        }
        if (ctx.state === "suspended") {
          pendingBgm = { key, opts };
          return;
        }
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        const targetVol = clamp01(opts.volume ?? 1);
        source.buffer = buffer;
        source.loop = opts.loop ?? true;
        source.connect(gain);
        gain.connect(bgmGain);
        const fadeMs = Math.max(0, opts.fadeMs ?? 0);
        if (fadeMs > 0 && gain.gain.linearRampToValueAtTime) {
          const t = ctx.currentTime;
          gain.gain.setValueAtTime?.(0, t);
          gain.gain.linearRampToValueAtTime(targetVol, t + fadeMs / 1e3);
        } else {
          gain.gain.value = targetVol;
        }
        source.onended = () => {
          if (currentBgm?.source === source) {
            currentBgm = null;
          }
        };
        source.start();
        currentBgm = { key, source, gain };
      });
    }
    function playBgm(keyOrUrl, opts = {}) {
      if (disposed) return;
      if (currentBgm?.key === keyOrUrl || loadingBgmKey === keyOrUrl) return;
      stopBgm(opts.fadeMs ?? 0);
      const gen = ++bgmGeneration;
      const audioCtx = ensureContext();
      if (!audioCtx || audioCtx.state === "suspended") {
        pendingBgm = { key: keyOrUrl, opts };
        return;
      }
      startBgmNow(keyOrUrl, opts, gen);
    }
    async function unlock() {
      if (disposed) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      if (audioCtx.state === "suspended") {
        try {
          await audioCtx.resume();
        } catch {
          return;
        }
      }
      if (audioCtx.state === "running") {
        abort.abort();
        if (pendingBgm && !disposed) {
          const { key, opts } = pendingBgm;
          pendingBgm = null;
          startBgmNow(key, opts, bgmGeneration);
        }
      }
    }
    const abort = new AbortController();
    const win = globalThis.window;
    if (win?.addEventListener) {
      const onGesture = () => {
        void unlock();
      };
      win.addEventListener("pointerdown", onGesture, { signal: abort.signal });
      win.addEventListener("keydown", onGesture, { signal: abort.signal });
    }
    return {
      get context() {
        return ctx;
      },
      get bgmGain() {
        return bgmGain;
      },
      get sfxGain() {
        return sfxGain;
      },
      unlock,
      async load(tracks) {
        if (disposed) return { loaded: [], failed: Object.keys(tracks) };
        const loaded = [];
        const failed = [];
        await Promise.all(
          Object.entries(tracks).map(([key, url]) => {
            registeredKeys.add(key);
            const task = (async () => {
              const bytes = await fetchBytes(url);
              if (!bytes || disposed) {
                failed.push(key);
                return;
              }
              if (ctx) {
                try {
                  const buf = await ctx.decodeAudioData(bytes.slice(0));
                  if (disposed) {
                    failed.push(key);
                    return;
                  }
                  decoded.set(key, buf);
                  loaded.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded.push(key);
            })();
            const tracked = task.finally(() => {
              if (pendingLoads.get(key) === tracked) {
                pendingLoads.delete(key);
              }
            });
            pendingLoads.set(key, tracked);
            return tracked;
          })
        );
        return { loaded, failed };
      },
      playBgm,
      stopBgm,
      playSfx(keyOrUrl, opts = {}) {
        if (disposed || muted) return;
        const audioCtx = ensureContext();
        if (!audioCtx || audioCtx.state === "suspended" || !sfxGain) return;
        const minGap = opts.minGapMs ?? defaultSfxMinGapMs;
        const t = now();
        const prev = lastSfxAt.get(keyOrUrl);
        if (minGap > 0 && prev !== void 0 && t - prev < minGap) return;
        lastSfxAt.set(keyOrUrl, t);
        void resolveBuffer(keyOrUrl).then((buffer) => {
          if (disposed || muted || !buffer || !ctx || !sfxGain) return;
          const source = ctx.createBufferSource();
          const gain = ctx.createGain();
          source.buffer = buffer;
          const baseRate = opts.rate ?? 1;
          const jitter = opts.jitter ?? 0;
          if (source.playbackRate) {
            source.playbackRate.value = jitter > 0 ? Math.max(0.25, baseRate + (Math.random() * 2 - 1) * jitter) : baseRate;
          }
          gain.gain.value = clamp01(opts.volume ?? 1);
          source.connect(gain);
          gain.connect(sfxGain);
          source.start();
        });
      },
      setMuted(next) {
        muteExplicitlySet = true;
        muted = Boolean(next);
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
      },
      toggleMute() {
        muteExplicitlySet = true;
        muted = !muted;
        syncGains();
        if (muteStorageKey) writeSavedMute(muteStorageKey, muted);
        return muted;
      },
      isMuted: () => muted,
      setBgmVolume(volume) {
        bgmVolume = clamp01(volume);
        syncGains();
      },
      setSfxVolume(volume) {
        sfxVolume = clamp01(volume);
        syncGains();
      },
      dispose() {
        disposed = true;
        stopBgm();
        abort.abort();
        const toClose = ctx;
        ctx = null;
        masterGain = null;
        bgmGain = null;
        sfxGain = null;
        void toClose?.close?.().catch(() => {
        });
      }
    };
  }

  // src/audio/soundManager.ts
  var SoundManager = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "sunlit_angle_interlock_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/cathedral_bgm.mp3",
        select: "assets/audio/sfx_rib_select.wav",
        tick: "assets/audio/sfx_dial_tick.wav",
        lock: "assets/audio/sfx_pane_lock.wav",
        crack: "assets/audio/sfx_glass_crack.wav",
        flare: "assets/audio/sfx_golden_flare.wav",
        click: "assets/audio/sfx_ui_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 700 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    playSelect() {
      this.audio.playSfx("select", { volume: 0.65, jitter: 0.04 });
    }
    playDialTick() {
      this.audio.playSfx("tick", { volume: 0.42, jitter: 0.05, minGapMs: 32 });
    }
    playPaneLock() {
      this.audio.playSfx("lock", { volume: 0.85, jitter: 0.02 });
    }
    playGlassCrack() {
      this.audio.playSfx("crack", { volume: 0.82, jitter: 0.04 });
    }
    playGoldenFlare() {
      this.audio.playSfx("flare", { volume: 0.88 });
    }
    playUiClick() {
      this.audio.playSfx("click", { volume: 0.5, jitter: 0.03 });
    }
  };

  // src/ui/junctionDiagram.ts
  var DEG = Math.PI / 180;
  function polar(cx, cy, r, angleDeg) {
    const rad = -angleDeg * DEG;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad)
    };
  }
  function arcPath(cx, cy, r, startDeg, endDeg) {
    const p1 = polar(cx, cy, r, startDeg);
    const p2 = polar(cx, cy, r, endDeg);
    const delta = Math.abs(endDeg - startDeg);
    const largeArc = delta > 180 ? 1 : 0;
    const sweep = endDeg > startDeg ? 0 : 1;
    return `M ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  function wedgePath(cx, cy, r, startDeg, endDeg) {
    const p1 = polar(cx, cy, r, startDeg);
    const p2 = polar(cx, cy, r, endDeg);
    const delta = Math.abs(endDeg - startDeg);
    const largeArc = delta > 180 ? 1 : 0;
    const sweep = endDeg > startDeg ? 0 : 1;
    return `M ${cx} ${cy} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} A ${r} ${r} 0 ${largeArc} ${sweep} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)} Z`;
  }
  function labelBadge(x, y, text, isTarget, accentHex) {
    const w = Math.max(66, text.length * 9.2 + 16);
    const h = 24;
    const rx = x - w / 2;
    const ry = y - h / 2;
    const stroke = isTarget ? "#ffd97d" : accentHex;
    const fill = isTarget ? "rgba(54, 37, 12, 0.96)" : "rgba(18, 15, 12, 0.92)";
    const textColor = isTarget ? "#ffe8a3" : "#f5e8cc";
    return `
    <g>
      <rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${w.toFixed(1)}" height="${h}" rx="6"
            fill="${fill}" stroke="${stroke}" stroke-width="${isTarget ? 2 : 1.3}" />
      <text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle"
            font-family="SpaceMono, monospace" font-size="12.5" font-weight="700" fill="${textColor}">${text}</text>
    </g>
  `;
  }
  function renderJunctionDiagram(svg, problem, paneColorHex, paneAccentHex) {
    const W = 360;
    const H = 175;
    const targetIsA = problem.targetSlot === "A";
    let content = `
    <defs>
      <radialGradient id="diag-glow" cx="50%" cy="55%" r="55%">
        <stop offset="0%" stop-color="${paneColorHex}" stop-opacity="0.28" />
        <stop offset="100%" stop-color="#0f0c09" stop-opacity="0" />
      </radialGradient>
      <filter id="amber-bloom" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="2.5" result="b" />
        <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <rect x="0" y="0" width="${W}" height="${H}" fill="url(#diag-glow)" />
  `;
    if (problem.rule === "vertical") {
      const cx = 180;
      const cy = 92;
      const rayLen = 84;
      const half = Math.max(24, Math.min(64, problem.angleA / 2));
      const aStart = -half;
      const aEnd = half;
      const bStart = 180 - half;
      const bEnd = 180 + half;
      content += `<path d="${wedgePath(cx, cy, 58, aStart, aEnd)}" fill="${targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.22}" />`;
      content += `<path d="${wedgePath(cx, cy, 58, bStart, bEnd)}" fill="${!targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.22}" />`;
      content += `<path d="${arcPath(cx, cy, 34, aStart, aEnd)}" fill="none" stroke="${targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
      content += `<path d="${arcPath(cx, cy, 39, aStart, aEnd)}" fill="none" stroke="${targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="1.3" stroke-opacity="0.7" />`;
      content += `<path d="${arcPath(cx, cy, 34, bStart, bEnd)}" fill="none" stroke="${!targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;
      content += `<path d="${arcPath(cx, cy, 39, bStart, bEnd)}" fill="none" stroke="${!targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="1.3" stroke-opacity="0.7" />`;
      const p1a = polar(cx, cy, rayLen, aStart);
      const p1b = polar(cx, cy, rayLen, aStart + 180);
      const p2a = polar(cx, cy, rayLen, aEnd);
      const p2b = polar(cx, cy, rayLen, aEnd + 180);
      content += `
      <line x1="${p1a.x.toFixed(1)}" y1="${p1a.y.toFixed(1)}" x2="${p1b.x.toFixed(1)}" y2="${p1b.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
      <line x1="${p1a.x.toFixed(1)}" y1="${p1a.y.toFixed(1)}" x2="${p1b.x.toFixed(1)}" y2="${p1b.y.toFixed(1)}" stroke="#6e6559" stroke-width="2" stroke-linecap="round" />
      <line x1="${p2a.x.toFixed(1)}" y1="${p2a.y.toFixed(1)}" x2="${p2b.x.toFixed(1)}" y2="${p2b.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
      <line x1="${p2a.x.toFixed(1)}" y1="${p2a.y.toFixed(1)}" x2="${p2b.x.toFixed(1)}" y2="${p2b.y.toFixed(1)}" stroke="#6e6559" stroke-width="2" stroke-linecap="round" />
      <circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />
    `;
      content += labelBadge(cx + 108, cy, problem.exprA.text, targetIsA, paneAccentHex);
      content += labelBadge(cx - 108, cy, problem.exprB.text, !targetIsA, paneAccentHex);
    } else if (problem.rule === "complementary") {
      const cx = 135;
      const cy = 144;
      const rayLen = 112;
      const splitDeg = problem.angleA;
      content += `<path d="${wedgePath(cx, cy, 78, 0, splitDeg)}" fill="${targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.2}" />`;
      content += `<path d="${wedgePath(cx, cy, 78, splitDeg, 90)}" fill="${!targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.2}" />`;
      content += `<path d="M ${cx + 18} ${cy} L ${cx + 18} ${cy - 18} L ${cx} ${cy - 18}" fill="none" stroke="#ffe194" stroke-width="2" />`;
      content += `<path d="${arcPath(cx, cy, 46, 0, splitDeg)}" fill="none" stroke="${targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
      content += `<path d="${arcPath(cx, cy, 56, splitDeg, 90)}" fill="none" stroke="${!targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;
      for (const deg of [0, splitDeg, 90]) {
        const p = polar(cx, cy, rayLen, deg);
        content += `
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#6e6559" stroke-width="2" stroke-linecap="round" />
      `;
      }
      content += `<circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />`;
      const midA = splitDeg / 2;
      const midB = splitDeg + (90 - splitDeg) / 2;
      const posA = polar(cx, cy, 102, Math.max(12, midA));
      const posB = polar(cx, cy, 102, Math.min(78, midB));
      content += labelBadge(Math.min(308, posA.x + 26), Math.min(156, posA.y), problem.exprA.text, targetIsA, paneAccentHex);
      content += labelBadge(Math.max(70, posB.x - 10), Math.max(24, posB.y - 8), problem.exprB.text, !targetIsA, paneAccentHex);
    } else if (problem.rule === "supplementary") {
      const cx = 180;
      const cy = 140;
      const rayLen = 112;
      const splitDeg = problem.angleA;
      content += `<path d="${wedgePath(cx, cy, 74, 0, splitDeg)}" fill="${targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.2}" />`;
      content += `<path d="${wedgePath(cx, cy, 74, splitDeg, 180)}" fill="${!targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.2}" />`;
      content += `<line x1="${cx - rayLen}" y1="${cy}" x2="${cx + rayLen}" y2="${cy}" stroke="#e6b85c" stroke-opacity="0.35" stroke-width="11" stroke-linecap="round" />`;
      content += `<path d="${arcPath(cx, cy, 42, 0, splitDeg)}" fill="none" stroke="${targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
      content += `<path d="${arcPath(cx, cy, 50, splitDeg, 180)}" fill="none" stroke="${!targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;
      const pSplit = polar(cx, cy, rayLen, splitDeg);
      content += `
      <line x1="${cx - rayLen}" y1="${cy}" x2="${cx + rayLen}" y2="${cy}" stroke="#090807" stroke-width="7.5" stroke-linecap="round" />
      <line x1="${cx - rayLen}" y1="${cy}" x2="${cx + rayLen}" y2="${cy}" stroke="#756b5e" stroke-width="2" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${pSplit.x.toFixed(1)}" y2="${pSplit.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${pSplit.x.toFixed(1)}" y2="${pSplit.y.toFixed(1)}" stroke="#756b5e" stroke-width="2" stroke-linecap="round" />
      <circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />
    `;
      const posA = polar(cx, cy, 94, Math.max(18, splitDeg / 2));
      const posB = polar(cx, cy, 94, Math.min(162, splitDeg + (180 - splitDeg) / 2));
      content += labelBadge(Math.min(308, posA.x + 12), Math.max(26, posA.y - 6), problem.exprA.text, targetIsA, paneAccentHex);
      content += labelBadge(Math.max(54, posB.x - 12), Math.max(26, posB.y - 6), problem.exprB.text, !targetIsA, paneAccentHex);
    } else {
      const cx = 180;
      const cy = 145;
      const rayLen = 104;
      const total = problem.totalDegrees ?? 120;
      const baseStart = (180 - total) / 2;
      const splitDeg = baseStart + problem.angleA;
      const baseEnd = baseStart + total;
      content += `<path d="${wedgePath(cx, cy, 70, baseStart, splitDeg)}" fill="${targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${targetIsA ? 0.34 : 0.2}" />`;
      content += `<path d="${wedgePath(cx, cy, 70, splitDeg, baseEnd)}" fill="${!targetIsA ? "#f5a623" : paneColorHex}" fill-opacity="${!targetIsA ? 0.34 : 0.2}" />`;
      content += `<path d="${arcPath(cx, cy, 88, baseStart, baseEnd)}" fill="none" stroke="#ffd97d" stroke-width="2" stroke-dasharray="5 3" />`;
      content += `
      <rect x="${cx - 46}" y="10" width="92" height="22" rx="6" fill="rgba(42,30,12,0.95)" stroke="#e6b85c" stroke-width="1.3" />
      <text x="${cx}" y="25" text-anchor="middle" font-family="SpaceMono, monospace" font-size="12" font-weight="700" fill="#ffe6a3">Total: ${total}\xB0</text>
    `;
      content += `<path d="${arcPath(cx, cy, 42, baseStart, splitDeg)}" fill="none" stroke="${targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${targetIsA ? 3 : 2}" />`;
      content += `<path d="${arcPath(cx, cy, 50, splitDeg, baseEnd)}" fill="none" stroke="${!targetIsA ? "#ffd97d" : paneAccentHex}" stroke-width="${!targetIsA ? 3 : 2}" />`;
      for (const deg of [baseStart, splitDeg, baseEnd]) {
        const p = polar(cx, cy, rayLen, deg);
        content += `
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#090807" stroke-width="7" stroke-linecap="round" />
        <line x1="${cx}" y1="${cy}" x2="${p.x.toFixed(1)}" y2="${p.y.toFixed(1)}" stroke="#756b5e" stroke-width="2" stroke-linecap="round" />
      `;
      }
      content += `<circle cx="${cx}" cy="${cy}" r="7" fill="#1c1610" stroke="#e6b85c" stroke-width="2" />`;
      const posA = polar(cx, cy, 78, baseStart + problem.angleA / 2);
      const posB = polar(cx, cy, 78, splitDeg + problem.angleB / 2);
      content += labelBadge(Math.min(308, posA.x + 28), Math.min(152, posA.y + 8), problem.exprA.text, targetIsA, paneAccentHex);
      content += labelBadge(Math.max(54, posB.x - 28), Math.min(152, posB.y + 8), problem.exprB.text, !targetIsA, paneAccentHex);
    }
    const targetExpr = targetIsA ? problem.exprA.text : problem.exprB.text;
    content += `
    <text x="10" y="${H - 6}" font-family="Spectral, serif" font-size="11.5" font-weight="700" fill="#ffd984">
      Target Lock: ${targetExpr}
    </text>
  `;
    svg.innerHTML = content;
  }

  // src/ui/rotaryDial.ts
  var RotaryDial = class {
    svg;
    readoutEl;
    value = 90;
    dragging = false;
    onChange;
    cx = 120;
    cy = 124;
    radius = 94;
    constructor(svg, readoutEl, onChange) {
      this.svg = svg;
      this.readoutEl = readoutEl;
      this.onChange = onChange;
      this.bindEvents();
      this.render();
    }
    getValue() {
      return this.value;
    }
    setValue(deg, emit = false) {
      const clamped = Math.max(5, Math.min(175, Math.round(deg)));
      if (clamped === this.value && !emit) {
        this.render();
        return;
      }
      const changed = clamped !== this.value;
      this.value = clamped;
      this.render();
      if (emit && changed) {
        this.onChange(this.value);
      }
    }
    step(delta) {
      this.setValue(this.value + delta, true);
    }
    bindEvents() {
      const updateFromPointer = (clientX, clientY) => {
        const rect = this.svg.getBoundingClientRect();
        const sx = (clientX - rect.left) / rect.width * 240;
        const sy = (clientY - rect.top) / rect.height * 142;
        const dx = sx - this.cx;
        const dy = this.cy - sy;
        let deg = Math.atan2(dy, dx) * 180 / Math.PI;
        if (deg < 0) {
          deg = dx >= 0 ? 5 : 175;
        }
        this.setValue(deg, true);
      };
      this.svg.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.dragging = true;
        this.svg.setPointerCapture(e.pointerId);
        updateFromPointer(e.clientX, e.clientY);
      });
      this.svg.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        e.preventDefault();
        updateFromPointer(e.clientX, e.clientY);
      });
      const endDrag = () => {
        this.dragging = false;
      };
      this.svg.addEventListener("pointerup", endDrag);
      this.svg.addEventListener("pointercancel", endDrag);
      this.svg.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 1 : -1;
          this.step(delta * (e.shiftKey ? 5 : 1));
        },
        { passive: false }
      );
    }
    render() {
      const { cx, cy, radius, value } = this;
      this.readoutEl.textContent = `${value}\xB0`;
      const rad = -value * Math.PI / 180;
      const tipX = cx + (radius - 6) * Math.cos(rad);
      const tipY = cy + (radius - 6) * Math.sin(rad);
      const knobX = cx + (radius + 2) * Math.cos(rad);
      const knobY = cy + (radius + 2) * Math.sin(rad);
      const startX = cx + (radius - 14);
      const startY = cy;
      const endX = cx + (radius - 14) * Math.cos(rad);
      const endY = cy + (radius - 14) * Math.sin(rad);
      let ticks = "";
      for (let d = 0; d <= 180; d += 5) {
        const rRad = -d * Math.PI / 180;
        const major = d % 30 === 0;
        const mid = d % 10 === 0;
        const inner = radius - (major ? 14 : mid ? 9 : 5);
        const x1 = cx + inner * Math.cos(rRad);
        const y1 = cy + inner * Math.sin(rRad);
        const x2 = cx + radius * Math.cos(rRad);
        const y2 = cy + radius * Math.sin(rRad);
        ticks += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
        stroke="${major ? "#ffd984" : "#9c7d42"}" stroke-width="${major ? 2 : 1}" />`;
        if (major && d > 0 && d < 180) {
          const lx = cx + (radius - 25) * Math.cos(rRad);
          const ly = cy + (radius - 25) * Math.sin(rRad);
          ticks += `<text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle"
          font-family="SpaceMono, monospace" font-size="9.5" fill="#d8bc82">${d}\xB0</text>`;
        }
      }
      this.svg.innerHTML = `
      <defs>
        <linearGradient id="brass-arc" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#a87c32" />
          <stop offset="50%" stop-color="#ffe194" />
          <stop offset="100%" stop-color="#a87c32" />
        </linearGradient>
      </defs>
      <!-- Protractor Backplate -->
      <path d="M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy} Z"
            fill="rgba(22, 17, 12, 0.94)" stroke="url(#brass-arc)" stroke-width="2.5" />
      <!-- Filled Target Angle Sector -->
      <path d="M ${cx} ${cy} L ${startX} ${startY} A ${radius - 14} ${radius - 14} 0 0 0 ${endX.toFixed(1)} ${endY.toFixed(1)} Z"
            fill="rgba(245, 178, 52, 0.28)" />
      ${ticks}
      <!-- Baseline Steel Rib -->
      <line x1="${cx - radius - 4}" y1="${cy}" x2="${cx + radius + 4}" y2="${cy}" stroke="#090807" stroke-width="5.5" stroke-linecap="round" />
      <line x1="${cx - radius - 4}" y1="${cy}" x2="${cx + radius + 4}" y2="${cy}" stroke="#9e824c" stroke-width="1.4" stroke-linecap="round" />
      <!-- Rotating Steel Rib Needle -->
      <line x1="${cx}" y1="${cy}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="#090807" stroke-width="6.5" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}" stroke="#ffd984" stroke-width="2.2" stroke-linecap="round" />
      <!-- Center Pivot -->
      <circle cx="${cx}" cy="${cy}" r="8" fill="#1d150c" stroke="#ffd984" stroke-width="2.2" />
      <circle cx="${cx}" cy="${cy}" r="3" fill="#ffd984" />
      <!-- Draggable Brass Knob -->
      <circle cx="${knobX.toFixed(1)}" cy="${knobY.toFixed(1)}" r="10" fill="#e6b85c" stroke="#fff0c2" stroke-width="2" />
      <circle cx="${knobX.toFixed(1)}" cy="${knobY.toFixed(1)}" r="3.5" fill="#211608" />
    `;
    }
  };

  // src/ui/hudController.ts
  var HudController = class {
    cb;
    rotaryDial;
    hudBar;
    domePrompt;
    toastBanner;
    titleOverlay;
    btnStart;
    inspectPanel;
    rulesModal;
    blueprintsModal;
    outcomeModal;
    hudBlueprint;
    hudProgress;
    hudStreak;
    hudIntegrity;
    hudScore;
    btnMute;
    inspectNodeLabel;
    inspectSunlitBadge;
    junctionSvg;
    step1Box;
    step1Status;
    ruleChoices;
    btnRuleAdjacent;
    equationDisplay;
    step1Hint;
    solveXArea;
    xInputVal;
    step2Box;
    step2Status;
    targetAnglePrompt;
    step2Hint;
    btnLockRib;
    activeNode = null;
    ruleSolved = false;
    xSolved = false;
    xBuffer = "";
    toastTimer = null;
    constructor(callbacks) {
      this.cb = callbacks;
      this.hudBar = document.getElementById("hud-bar");
      this.domePrompt = document.getElementById("dome-prompt");
      this.toastBanner = document.getElementById("toast-banner");
      this.titleOverlay = document.getElementById("title-overlay");
      this.btnStart = document.getElementById("btn-start");
      this.inspectPanel = document.getElementById("inspect-panel");
      this.rulesModal = document.getElementById("rules-modal");
      this.blueprintsModal = document.getElementById("blueprints-modal");
      this.outcomeModal = document.getElementById("outcome-modal");
      this.hudBlueprint = document.getElementById("hud-blueprint");
      this.hudProgress = document.getElementById("hud-progress");
      this.hudStreak = document.getElementById("hud-streak");
      this.hudIntegrity = document.getElementById("hud-integrity");
      this.hudScore = document.getElementById("hud-score");
      this.btnMute = document.getElementById("btn-mute");
      this.inspectNodeLabel = document.getElementById("inspect-node-label");
      this.inspectSunlitBadge = document.getElementById("inspect-sunlit-badge");
      this.junctionSvg = document.getElementById("junction-svg");
      this.step1Box = document.getElementById("step-1-box");
      this.step1Status = document.getElementById("step-1-status");
      this.ruleChoices = document.getElementById("rule-choices");
      this.btnRuleAdjacent = document.getElementById("btn-rule-adjacent");
      this.equationDisplay = document.getElementById("equation-display");
      this.step1Hint = document.getElementById("step-1-hint");
      this.solveXArea = document.getElementById("solve-x-area");
      this.xInputVal = document.getElementById("x-input-val");
      this.step2Box = document.getElementById("step-2-box");
      this.step2Status = document.getElementById("step-2-status");
      this.targetAnglePrompt = document.getElementById("target-angle-prompt");
      this.step2Hint = document.getElementById("step-2-hint");
      this.btnLockRib = document.getElementById("btn-lock-rib");
      const rotarySvg = document.getElementById("rotary-svg");
      const dialReadout = document.getElementById("dial-readout");
      this.rotaryDial = new RotaryDial(rotarySvg, dialReadout, (deg) => {
        this.cb.onDialChange(deg);
      });
      this.btnStart.disabled = true;
      this.bindEvents();
    }
    setSceneReady() {
      this.btnStart.disabled = false;
    }
    setMutedLabel(muted) {
      this.btnMute.textContent = muted ? "Sound Off" : "Sound On";
    }
    getDialDegrees() {
      return this.rotaryDial.getValue();
    }
    getInspectionStep() {
      return this.xSolved ? 2 : 1;
    }
    setScreen(screen) {
      const isTitle = screen === "title";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudBar.classList.toggle("hidden", isTitle);
      this.domePrompt.classList.toggle("hidden", screen !== "playing" || this.activeNode !== null);
      if (screen !== "playing") {
        this.closeInspection(false);
      }
      if (screen === "playing") {
        this.outcomeModal.classList.add("hidden");
      }
    }
    updateHud(data) {
      this.hudBlueprint.textContent = data.blueprintLabel;
      this.hudProgress.textContent = `${data.solved}/${data.total}`;
      this.hudStreak.textContent = data.streak > 0 ? `${data.streak}x` : "0";
      this.hudScore.textContent = `${data.score}`;
      this.hudIntegrity.innerHTML = "";
      for (let i = 0; i < data.maxLives; i++) {
        const pip = document.createElement("span");
        pip.className = `integrity-pip${i >= data.lives ? " cracked" : ""}`;
        this.hudIntegrity.appendChild(pip);
      }
    }
    openInspection(node, hasAdjacentInBlueprint) {
      this.activeNode = node;
      this.ruleSolved = false;
      this.xSolved = false;
      this.xBuffer = "";
      this.inspectNodeLabel.textContent = `Junction #${node.id + 1}`;
      this.inspectSunlitBadge.style.display = node.sunlit ? "inline-block" : "none";
      renderJunctionDiagram(
        this.junctionSvg,
        node.problem,
        node.paneColorHex,
        node.paneAccentHex
      );
      this.step1Box.className = "step-section active";
      this.step1Status.textContent = "Choose Rule";
      this.ruleChoices.style.display = "grid";
      this.equationDisplay.style.display = "none";
      this.solveXArea.style.display = "none";
      this.step1Hint.className = "hint-text";
      this.step1Hint.textContent = "Inspect the intersecting ribs and select the matching angle rule.";
      this.xInputVal.textContent = "_";
      this.btnRuleAdjacent.style.display = hasAdjacentInBlueprint || node.problem.rule === "adjacent" ? "flex" : "none";
      if (node.problem.rule === "adjacent" && node.problem.totalDegrees) {
        this.btnRuleAdjacent.innerHTML = `Adjacent Span<span>A + B = ${node.problem.totalDegrees}&deg;</span>`;
      } else {
        this.btnRuleAdjacent.innerHTML = `Adjacent Span<span>A + B = Total</span>`;
      }
      const buttons = this.ruleChoices.querySelectorAll(".rule-btn");
      buttons.forEach((btn) => {
        btn.disabled = false;
        btn.classList.remove("correct", "wrong");
      });
      this.step2Box.style.display = "none";
      this.step2Box.className = "step-section";
      this.step2Hint.className = "hint-text";
      this.step2Hint.textContent = "";
      const startDial = Math.abs(90 - node.problem.targetDegrees) >= 12 ? 90 : 60;
      this.rotaryDial.setValue(startDial, false);
      this.inspectPanel.classList.remove("hidden");
      this.domePrompt.classList.add("hidden");
    }
    closeInspection(notify = true) {
      const wasOpen = this.activeNode !== null;
      this.activeNode = null;
      this.inspectPanel.classList.add("hidden");
      if (wasOpen && notify) {
        this.cb.onCloseInspect();
      }
      if (!this.titleOverlay.classList.contains("hidden")) return;
      if (this.outcomeModal.classList.contains("hidden")) {
        this.domePrompt.classList.remove("hidden");
      }
    }
    showToast(message, variant = "gold") {
      this.toastBanner.textContent = message;
      this.toastBanner.className = variant === "crack" ? "crack visible" : "visible";
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastBanner.classList.remove("visible");
      }, 2400);
    }
    showCrackFeedback(dialed, targetExpr, xSol) {
      this.step2Hint.className = "hint-text error";
      this.step2Hint.textContent = `Pane cracked at ${dialed}\xB0! Substitute x = ${xSol} into ${targetExpr} and redial.`;
    }
    showOutcomeModal(opts) {
      this.closeInspection(false);
      document.getElementById("outcome-eyebrow").textContent = opts.victory ? "Blueprint Complete" : "Glass Integrity Lost";
      document.getElementById("outcome-title").textContent = opts.victory ? `${opts.blueprintName} Illuminated!` : `${opts.blueprintName} Fractured`;
      document.getElementById("outcome-desc").textContent = opts.victory ? "Every steel rib is locked flush and cathedral sunlight pours through the stained-glass dome." : "Too many panes fractured under misaligned steel ribs. Re-draft the dome and lock each angle precisely.";
      document.getElementById("outcome-score").textContent = `${opts.score}`;
      document.getElementById("outcome-streak").textContent = `${opts.bestStreak}x`;
      document.getElementById("outcome-restores").textContent = `${opts.restorations}`;
      const nextBtn = document.getElementById("btn-outcome-next");
      if (opts.victory && opts.hasNext) {
        nextBtn.style.display = "inline-block";
        nextBtn.textContent = "Next Blueprint";
      } else if (opts.victory) {
        nextBtn.style.display = "inline-block";
        nextBtn.textContent = "Replay From Blueprint I";
      } else {
        nextBtn.style.display = "none";
      }
      this.outcomeModal.classList.remove("hidden");
    }
    renderBlueprintSelector(blueprints, currentIndex, completedIds) {
      const grid = document.getElementById("blueprint-grid");
      grid.innerHTML = "";
      blueprints.forEach((bp, idx) => {
        const total = bp.rings.reduce((s, r) => s + r.count, 0);
        const done = completedIds.includes(bp.id);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `bp-card${idx === currentIndex ? " current" : ""}`;
        btn.innerHTML = `
        <div class="bp-card-title">${bp.roman}. ${bp.name} ${done ? "&#10003;" : ""}</div>
        <div class="bp-card-meta">${total} Junctions &middot; Tier ${bp.difficulty}</div>
        <div class="bp-card-desc">${bp.subtitle}</div>
      `;
        btn.addEventListener("click", () => {
          this.cb.onUiClick();
          this.blueprintsModal.classList.add("hidden");
          this.cb.onSelectBlueprint(idx);
        });
        grid.appendChild(btn);
      });
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.cb.onStartGame();
      });
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay && !this.btnStart.disabled) {
          this.cb.onStartGame();
        }
      });
      document.getElementById("btn-close-inspect").addEventListener("click", () => {
        this.cb.onUiClick();
        this.closeInspection(true);
      });
      document.getElementById("btn-rules").addEventListener("click", () => {
        this.cb.onUiClick();
        this.rulesModal.classList.remove("hidden");
      });
      const closeRules = () => {
        this.cb.onUiClick();
        this.rulesModal.classList.add("hidden");
      };
      document.getElementById("btn-close-rules").addEventListener("click", closeRules);
      document.getElementById("btn-ok-rules").addEventListener("click", closeRules);
      document.getElementById("btn-blueprints").addEventListener("click", () => {
        this.cb.onUiClick();
        this.blueprintsModal.classList.remove("hidden");
      });
      const closeBp = () => {
        this.cb.onUiClick();
        this.blueprintsModal.classList.add("hidden");
      };
      document.getElementById("btn-close-blueprints").addEventListener("click", closeBp);
      document.getElementById("btn-cancel-blueprints").addEventListener("click", closeBp);
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMutedLabel(muted);
      });
      document.getElementById("btn-outcome-retry").addEventListener("click", () => {
        this.cb.onUiClick();
        this.outcomeModal.classList.add("hidden");
        this.cb.onRetryBlueprint();
      });
      document.getElementById("btn-outcome-next").addEventListener("click", () => {
        this.cb.onUiClick();
        this.outcomeModal.classList.add("hidden");
        this.cb.onNextBlueprint();
      });
      this.ruleChoices.addEventListener("click", (e) => {
        const btn = e.target.closest(".rule-btn");
        if (!btn || !this.activeNode || this.ruleSolved) return;
        const rule = btn.dataset.rule;
        const ok = this.cb.onRuleAttempt(rule);
        if (ok) {
          this.ruleSolved = true;
          btn.classList.add("correct");
          this.ruleChoices.querySelectorAll(".rule-btn").forEach((b) => {
            b.disabled = true;
          });
          this.step1Status.textContent = "Solve for x";
          this.equationDisplay.textContent = this.activeNode.problem.equationText;
          this.equationDisplay.style.display = "block";
          this.step1Hint.className = "hint-text success";
          this.step1Hint.textContent = "Equation set! Solve for x using the keypad below.";
          this.solveXArea.style.display = "flex";
        } else {
          btn.classList.remove("wrong");
          void btn.offsetWidth;
          btn.classList.add("wrong");
          this.step1Hint.className = "hint-text error";
          this.step1Hint.textContent = this.activeNode.problem.hintText;
        }
      });
      document.getElementById("x-numpad").addEventListener("click", (e) => {
        const btn = e.target.closest(".num-key");
        if (!btn || !this.activeNode || !this.ruleSolved || this.xSolved) return;
        this.handleNumpadKey(btn.dataset.key || "");
      });
      document.querySelectorAll(".dial-step-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          if (!this.xSolved) return;
          const delta = parseInt(btn.dataset.delta || "0", 10);
          this.rotaryDial.step(delta);
        });
      });
      this.btnLockRib.addEventListener("click", () => {
        if (!this.activeNode || !this.xSolved) return;
        this.cb.onLockRibAttempt(this.rotaryDial.getValue());
      });
      window.addEventListener("keydown", (e) => {
        if (!this.titleOverlay.classList.contains("hidden")) {
          if ((e.key === "Enter" || e.key === " ") && !this.btnStart.disabled) {
            e.preventDefault();
            this.cb.onStartGame();
          }
          return;
        }
        if (e.key === "Escape") {
          if (!this.rulesModal.classList.contains("hidden")) {
            this.rulesModal.classList.add("hidden");
          } else if (!this.blueprintsModal.classList.contains("hidden")) {
            this.blueprintsModal.classList.add("hidden");
          } else if (this.activeNode) {
            this.closeInspection(true);
          }
          return;
        }
        if (!this.activeNode) return;
        if (this.ruleSolved && !this.xSolved) {
          if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            this.handleNumpadKey(e.key);
          } else if (e.key === "Backspace") {
            e.preventDefault();
            this.handleNumpadKey("back");
          } else if (e.key === "Enter") {
            e.preventDefault();
            this.handleNumpadKey("enter");
          }
        } else if (this.xSolved) {
          if (e.key === "ArrowLeft") {
            e.preventDefault();
            this.rotaryDial.step(e.shiftKey ? -10 : -1);
          } else if (e.key === "ArrowRight") {
            e.preventDefault();
            this.rotaryDial.step(e.shiftKey ? 10 : 1);
          } else if (e.key === "Enter") {
            e.preventDefault();
            this.cb.onLockRibAttempt(this.rotaryDial.getValue());
          }
        }
      });
    }
    handleNumpadKey(key) {
      if (!this.activeNode) return;
      if (key === "clear") {
        this.cb.onUiClick();
        this.xBuffer = "";
        this.xInputVal.textContent = "_";
        return;
      }
      if (key === "back") {
        this.cb.onUiClick();
        this.xBuffer = this.xBuffer.slice(0, -1);
        this.xInputVal.textContent = this.xBuffer || "_";
        return;
      }
      if (key === "enter") {
        if (!this.xBuffer) return;
        const val = parseInt(this.xBuffer, 10);
        const ok = this.cb.onXSubmit(val);
        if (ok) {
          this.xSolved = true;
          this.step1Box.className = "step-section done";
          this.step1Status.textContent = `x = ${val} \u2713`;
          this.ruleChoices.style.display = "none";
          this.solveXArea.style.display = "none";
          this.step1Hint.className = "hint-text success";
          this.step1Hint.textContent = `Verified! x = ${val}. Dial the target angle below.`;
          const prob = this.activeNode.problem;
          const targetExpr = prob.targetSlot === "A" ? prob.exprA.text : prob.exprB.text;
          this.targetAnglePrompt.innerHTML = `Substitute <strong>x = ${val}</strong> into <code>${targetExpr}</code> and dial the lock:`;
          this.step2Box.style.display = "flex";
          this.step2Box.className = "step-section active";
          this.step2Hint.className = "hint-text";
          this.step2Hint.textContent = "Drag the brass knob or use -10\xB0/-1\xB0/+1\xB0/+10\xB0 to set exact degrees.";
        } else {
          this.step1Hint.className = "hint-text error";
          this.step1Hint.textContent = `x = ${val} does not satisfy ${this.activeNode.problem.equationText}. Try again!`;
          this.xBuffer = "";
          this.xInputVal.textContent = "_";
        }
        return;
      }
      if (/^[0-9]$/.test(key) && this.xBuffer.length < 3) {
        this.cb.onUiClick();
        this.xBuffer += key;
        this.xInputVal.textContent = this.xBuffer;
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "sunlit_angle_interlock_save_v1";
  var MAX_LIVES = 5;
  var SunlitAngleGame = class {
    phaserGame;
    scene;
    sound;
    hud;
    screen = "title";
    blueprintIndex = 0;
    score = 0;
    lives = MAX_LIVES;
    streak = 0;
    bestStreak = 0;
    restorations = 0;
    selectedNode = null;
    sunlitIds = [];
    saveData = {
      highScore: 0,
      unlockedBlueprintIndex: 0,
      completedBlueprints: []
    };
    constructor() {
      this.sound = new SoundManager();
      this.hud = new HudController({
        onStartGame: () => this.startGame(),
        onSelectBlueprint: (idx) => this.loadBlueprint(idx),
        onCloseInspect: () => this.closeInspect(),
        onRuleAttempt: (rule) => this.handleRuleAttempt(rule),
        onXSubmit: (val) => this.handleXSubmit(val),
        onLockRibAttempt: (deg) => this.handleLockRibAttempt(deg),
        onDialChange: () => {
          this.sound.playDialTick();
          this.syncGlobalHandle();
        },
        onToggleMute: () => this.sound.toggleMute(),
        onRetryBlueprint: () => this.loadBlueprint(this.blueprintIndex),
        onNextBlueprint: () => {
          const nextIdx = (this.blueprintIndex + 1) % BLUEPRINTS.length;
          this.loadBlueprint(nextIdx);
        },
        onUiClick: () => this.sound.playUiClick()
      });
      this.hud.setMutedLabel(this.sound.isMuted());
      void this.initPersistence();
      void this.sound.preload();
      this.bootPhaser();
      this.registerGlobalHandle();
    }
    async initPersistence() {
      this.saveData = await loadState(SAVE_KEY, {
        highScore: 0,
        unlockedBlueprintIndex: 0,
        completedBlueprints: []
      });
      this.hud.renderBlueprintSelector(
        BLUEPRINTS,
        this.blueprintIndex,
        this.saveData.completedBlueprints
      );
    }
    persist() {
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      void saveState(SAVE_KEY, this.saveData);
    }
    bootPhaser() {
      this.scene = new DomeScene();
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#0f0d0b",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          width: "100%",
          height: "100%"
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.phaserGame.scene.start("DomeScene", {
        callbacks: {
          onSceneReady: () => {
            this.hud.setSceneReady();
            this.refreshHud();
            this.syncGlobalHandle();
          },
          onJunctionSelected: (node) => this.selectJunction(node),
          onShadowedTap: () => {
            this.sound.playUiClick();
            this.hud.showToast("Wait for the golden sunbeam \u2014 or tap a lit gold junction!");
          },
          onSunlitChanged: (ids) => {
            this.sunlitIds = ids;
            this.syncGlobalHandle();
          }
        }
      });
      const canvas = this.phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    }
    startGame() {
      this.sound.unlockAndStartBgm();
      this.sound.playSelect();
      this.screen = "playing";
      this.hud.setScreen("playing");
      this.scene.setScreenMode("playing");
      this.refreshHud();
      this.syncGlobalHandle();
    }
    loadBlueprint(index) {
      this.blueprintIndex = Math.max(0, Math.min(BLUEPRINTS.length - 1, index));
      this.lives = MAX_LIVES;
      this.streak = 0;
      this.selectedNode = null;
      this.screen = "playing";
      this.hud.closeInspection(false);
      this.hud.setScreen("playing");
      this.scene.loadBlueprint(this.blueprintIndex);
      this.scene.setScreenMode("playing");
      this.hud.renderBlueprintSelector(
        BLUEPRINTS,
        this.blueprintIndex,
        this.saveData.completedBlueprints
      );
      this.refreshHud();
      this.syncGlobalHandle();
    }
    selectJunction(node) {
      if (this.screen !== "playing" || node.status === "locked") return;
      this.sound.unlockAndStartBgm();
      this.sound.playSelect();
      this.selectedNode = node;
      const bp = BLUEPRINTS[this.blueprintIndex];
      this.scene.setInspectOpen(true, node.id);
      this.hud.openInspection(node, bp.allowedRules.includes("adjacent"));
      this.syncGlobalHandle();
    }
    closeInspect() {
      this.selectedNode = null;
      this.scene.setInspectOpen(false, null);
      this.syncGlobalHandle();
    }
    handleRuleAttempt(rule) {
      if (!this.selectedNode) return false;
      const ok = this.selectedNode.problem.rule === rule;
      if (ok) {
        this.sound.playSelect();
      } else {
        this.sound.playUiClick();
      }
      this.syncGlobalHandle();
      return ok;
    }
    handleXSubmit(val) {
      if (!this.selectedNode) return false;
      const ok = val === this.selectedNode.problem.xSolution;
      if (ok) {
        this.sound.playSelect();
      } else {
        this.sound.playUiClick();
      }
      this.syncGlobalHandle();
      return ok;
    }
    handleLockRibAttempt(dialedDegrees) {
      const node = this.selectedNode;
      if (!node || this.screen !== "playing") return;
      const target = node.problem.targetDegrees;
      if (dialedDegrees === target) {
        node.status = "locked";
        this.streak++;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const sunlitBonus = node.sunlit ? 50 : 0;
        const streakBonus = Math.min(4, this.streak) * 25;
        const earned = 100 + sunlitBonus + streakBonus;
        this.score += earned;
        this.sound.playPaneLock();
        this.scene.triggerLockFlare(node);
        this.hud.closeInspection(false);
        this.selectedNode = null;
        this.scene.setInspectOpen(false, null);
        if (this.streak > 0 && this.streak % 3 === 0) {
          this.triggerRestorationReward();
        } else {
          const bonusNote = sunlitBonus > 0 ? " (Sunlit Bonus!)" : "";
          this.hud.showToast(`Pane Seated Flush! +${earned}${bonusNote}`, "gold");
        }
        this.refreshHud();
        this.checkBlueprintComplete();
        this.persist();
        this.syncGlobalHandle();
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.sound.playGlassCrack();
        this.scene.triggerCrackEffect(node);
        const targetExpr = node.problem.targetSlot === "A" ? node.problem.exprA.text : node.problem.exprB.text;
        this.hud.showCrackFeedback(dialedDegrees, targetExpr, node.problem.xSolution);
        this.hud.showToast(`Glass Pane Cracked! (${dialedDegrees}\xB0 misaligned)`, "crack");
        this.refreshHud();
        if (this.lives <= 0) {
          this.screen = "gameover";
          this.scene.setScreenMode("gameover");
          const bp = BLUEPRINTS[this.blueprintIndex];
          this.hud.showOutcomeModal({
            victory: false,
            blueprintName: `${bp.roman}. ${bp.name}`,
            score: this.score,
            bestStreak: this.bestStreak,
            restorations: this.restorations,
            hasNext: false
          });
        }
        this.syncGlobalHandle();
      }
    }
    triggerRestorationReward() {
      this.restorations++;
      this.sound.playGoldenFlare();
      const crackedNode = this.scene.getNodes().find((n) => n.crackedOnce && n.status !== "locked") ?? null;
      if (this.lives < MAX_LIVES) {
        this.lives = Math.min(MAX_LIVES, this.lives + 1);
        this.scene.triggerRestorationFlare(crackedNode);
        this.hud.showToast(`3x Precision Streak! Golden Flare Restored Cracked Glass!`, "gold");
      } else {
        this.score += 200;
        this.scene.triggerRestorationFlare(null);
        this.hud.showToast(`3x Precision Streak! Golden Perfection +200!`, "gold");
      }
    }
    checkBlueprintComplete() {
      const nodes = this.scene.getNodes();
      if (nodes.length > 0 && nodes.every((n) => n.status === "locked")) {
        const bp = BLUEPRINTS[this.blueprintIndex];
        if (!this.saveData.completedBlueprints.includes(bp.id)) {
          this.saveData.completedBlueprints.push(bp.id);
        }
        this.saveData.unlockedBlueprintIndex = Math.max(
          this.saveData.unlockedBlueprintIndex,
          Math.min(BLUEPRINTS.length - 1, this.blueprintIndex + 1)
        );
        this.persist();
        this.screen = "victory";
        this.scene.setScreenMode("victory");
        this.sound.playGoldenFlare();
        this.hud.renderBlueprintSelector(
          BLUEPRINTS,
          this.blueprintIndex,
          this.saveData.completedBlueprints
        );
        this.hud.showOutcomeModal({
          victory: true,
          blueprintName: `${bp.roman}. ${bp.name}`,
          score: this.score,
          bestStreak: this.bestStreak,
          restorations: this.restorations,
          hasNext: this.blueprintIndex < BLUEPRINTS.length - 1
        });
      }
    }
    refreshHud() {
      const bp = BLUEPRINTS[this.blueprintIndex];
      const nodes = this.scene?.getNodes?.() ?? [];
      const solved = nodes.filter((n) => n.status === "locked").length;
      this.hud.updateHud({
        blueprintLabel: `${bp.roman}. ${bp.name}`,
        solved,
        total: nodes.length || bp.rings.reduce((s, r) => s + r.count, 0),
        streak: this.streak,
        lives: this.lives,
        maxLives: MAX_LIVES,
        score: this.score
      });
    }
    getSnapshot() {
      const bp = BLUEPRINTS[this.blueprintIndex];
      const nodes = this.scene?.getNodes?.() ?? [];
      const solvedCount = nodes.filter((n) => n.status === "locked").length;
      return {
        screen: this.screen,
        score: this.score,
        lives: this.lives,
        maxLives: MAX_LIVES,
        streak: this.streak,
        bestStreak: this.bestStreak,
        restorations: this.restorations,
        blueprintIndex: this.blueprintIndex,
        blueprintName: bp.name,
        solvedCount,
        totalCount: nodes.length,
        selectedJunctionId: this.selectedNode ? this.selectedNode.id : null,
        inspectionStep: this.hud.getInspectionStep(),
        sunlitJunctionIds: [...this.sunlitIds],
        player: {
          activeJunctionId: this.selectedNode ? this.selectedNode.id : null,
          dialDegrees: this.hud.getDialDegrees()
        }
      };
    }
    registerGlobalHandle() {
      const handle = {
        state: this.getSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.scene?.stepSimulation(dt);
          }
          this.syncGlobalHandle();
        },
        pause: () => {
          this.phaserGame?.scene.pause("DomeScene");
        },
        resume: () => {
          this.phaserGame?.scene.resume("DomeScene");
        },
        selectJunction: (id) => {
          const node = this.scene?.getNodeById(id);
          if (node) {
            node.sunlit = true;
            this.selectJunction(node);
          }
        },
        startBlueprint: (index) => {
          this.loadBlueprint(index);
        }
      };
      window.game = handle;
    }
    syncGlobalHandle() {
      if (window.game) {
        window.game.state = this.getSnapshot();
      }
    }
  };
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new SunlitAngleGame();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => void boot());
  } else {
    void boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXpiVjNSUy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2RhdGEvYmx1ZXByaW50cy50cyIsICIuLi9zcmMvc2NlbmVzL0RvbWVTY2VuZS50cyIsICIuLi9zcmMvbWF0aC9hbmdsZUdlbmVyYXRvci50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby9zb3VuZE1hbmFnZXIudHMiLCAiLi4vc3JjL3VpL2p1bmN0aW9uRGlhZ3JhbS50cyIsICIuLi9zcmMvdWkvcm90YXJ5RGlhbC50cyIsICIuLi9zcmMvdWkvaHVkQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBBbmdsZVJ1bGUsIEdhbWVIYW5kbGUsIEdhbWVTdGF0ZVNuYXBzaG90LCBKdW5jdGlvbk5vZGUsIFNhdmVEYXRhLCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBCTFVFUFJJTlRTIH0gZnJvbSAnLi9kYXRhL2JsdWVwcmludHMnO1xuaW1wb3J0IHsgRG9tZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRG9tZVNjZW5lJztcbmltcG9ydCB7IFNvdW5kTWFuYWdlciB9IGZyb20gJy4vYXVkaW8vc291bmRNYW5hZ2VyJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL3VpL2h1ZENvbnRyb2xsZXInO1xuXG5jb25zdCBTQVZFX0tFWSA9ICdzdW5saXRfYW5nbGVfaW50ZXJsb2NrX3NhdmVfdjEnO1xuY29uc3QgTUFYX0xJVkVTID0gNTtcblxuY2xhc3MgU3VubGl0QW5nbGVHYW1lIHtcbiAgcHJpdmF0ZSBwaGFzZXJHYW1lITogUGhhc2VyLkdhbWU7XG4gIHByaXZhdGUgc2NlbmUhOiBEb21lU2NlbmU7XG4gIHByaXZhdGUgc291bmQ6IFNvdW5kTWFuYWdlcjtcbiAgcHJpdmF0ZSBodWQ6IEh1ZENvbnRyb2xsZXI7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICBwcml2YXRlIGJsdWVwcmludEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSBNQVhfTElWRVM7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSByZXN0b3JhdGlvbnMgPSAwO1xuICBwcml2YXRlIHNlbGVjdGVkTm9kZTogSnVuY3Rpb25Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3VubGl0SWRzOiBudW1iZXJbXSA9IFtdO1xuXG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0ge1xuICAgIGhpZ2hTY29yZTogMCxcbiAgICB1bmxvY2tlZEJsdWVwcmludEluZGV4OiAwLFxuICAgIGNvbXBsZXRlZEJsdWVwcmludHM6IFtdLFxuICB9O1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuc291bmQgPSBuZXcgU291bmRNYW5hZ2VyKCk7XG5cbiAgICB0aGlzLmh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHtcbiAgICAgIG9uU3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25TZWxlY3RCbHVlcHJpbnQ6IChpZHgpID0+IHRoaXMubG9hZEJsdWVwcmludChpZHgpLFxuICAgICAgb25DbG9zZUluc3BlY3Q6ICgpID0+IHRoaXMuY2xvc2VJbnNwZWN0KCksXG4gICAgICBvblJ1bGVBdHRlbXB0OiAocnVsZSkgPT4gdGhpcy5oYW5kbGVSdWxlQXR0ZW1wdChydWxlKSxcbiAgICAgIG9uWFN1Ym1pdDogKHZhbCkgPT4gdGhpcy5oYW5kbGVYU3VibWl0KHZhbCksXG4gICAgICBvbkxvY2tSaWJBdHRlbXB0OiAoZGVnKSA9PiB0aGlzLmhhbmRsZUxvY2tSaWJBdHRlbXB0KGRlZyksXG4gICAgICBvbkRpYWxDaGFuZ2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zb3VuZC5wbGF5RGlhbFRpY2soKTtcbiAgICAgICAgdGhpcy5zeW5jR2xvYmFsSGFuZGxlKCk7XG4gICAgICB9LFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnNvdW5kLnRvZ2dsZU11dGUoKSxcbiAgICAgIG9uUmV0cnlCbHVlcHJpbnQ6ICgpID0+IHRoaXMubG9hZEJsdWVwcmludCh0aGlzLmJsdWVwcmludEluZGV4KSxcbiAgICAgIG9uTmV4dEJsdWVwcmludDogKCkgPT4ge1xuICAgICAgICBjb25zdCBuZXh0SWR4ID0gKHRoaXMuYmx1ZXByaW50SW5kZXggKyAxKSAlIEJMVUVQUklOVFMubGVuZ3RoO1xuICAgICAgICB0aGlzLmxvYWRCbHVlcHJpbnQobmV4dElkeCk7XG4gICAgICB9LFxuICAgICAgb25VaUNsaWNrOiAoKSA9PiB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLmh1ZC5zZXRNdXRlZExhYmVsKHRoaXMuc291bmQuaXNNdXRlZCgpKTtcbiAgICB2b2lkIHRoaXMuaW5pdFBlcnNpc3RlbmNlKCk7XG4gICAgdm9pZCB0aGlzLnNvdW5kLnByZWxvYWQoKTtcbiAgICB0aGlzLmJvb3RQaGFzZXIoKTtcbiAgICB0aGlzLnJlZ2lzdGVyR2xvYmFsSGFuZGxlKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGluaXRQZXJzaXN0ZW5jZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0aGlzLnNhdmVEYXRhID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPihTQVZFX0tFWSwge1xuICAgICAgaGlnaFNjb3JlOiAwLFxuICAgICAgdW5sb2NrZWRCbHVlcHJpbnRJbmRleDogMCxcbiAgICAgIGNvbXBsZXRlZEJsdWVwcmludHM6IFtdLFxuICAgIH0pO1xuICAgIHRoaXMuaHVkLnJlbmRlckJsdWVwcmludFNlbGVjdG9yKFxuICAgICAgQkxVRVBSSU5UUyxcbiAgICAgIHRoaXMuYmx1ZXByaW50SW5kZXgsXG4gICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZEJsdWVwcmludHNcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0KCk6IHZvaWQge1xuICAgIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNBVkVfS0VZLCB0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgYm9vdFBoYXNlcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5lID0gbmV3IERvbWVTY2VuZSgpO1xuXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGYwZDBiJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIHdpZHRoOiAnMTAwJScsXG4gICAgICAgIGhlaWdodDogJzEwMCUnLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW3RoaXMuc2NlbmVdLFxuICAgIH0pO1xuXG4gICAgdGhpcy5waGFzZXJHYW1lLnNjZW5lLnN0YXJ0KCdEb21lU2NlbmUnLCB7XG4gICAgICBjYWxsYmFja3M6IHtcbiAgICAgICAgb25TY2VuZVJlYWR5OiAoKSA9PiB7XG4gICAgICAgICAgdGhpcy5odWQuc2V0U2NlbmVSZWFkeSgpO1xuICAgICAgICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICAgICAgICAgIHRoaXMuc3luY0dsb2JhbEhhbmRsZSgpO1xuICAgICAgICB9LFxuICAgICAgICBvbkp1bmN0aW9uU2VsZWN0ZWQ6IChub2RlOiBKdW5jdGlvbk5vZGUpID0+IHRoaXMuc2VsZWN0SnVuY3Rpb24obm9kZSksXG4gICAgICAgIG9uU2hhZG93ZWRUYXA6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNvdW5kLnBsYXlVaUNsaWNrKCk7XG4gICAgICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KCdXYWl0IGZvciB0aGUgZ29sZGVuIHN1bmJlYW0gXHUyMDE0IG9yIHRhcCBhIGxpdCBnb2xkIGp1bmN0aW9uIScpO1xuICAgICAgICB9LFxuICAgICAgICBvblN1bmxpdENoYW5nZWQ6IChpZHM6IG51bWJlcltdKSA9PiB7XG4gICAgICAgICAgdGhpcy5zdW5saXRJZHMgPSBpZHM7XG4gICAgICAgICAgdGhpcy5zeW5jR2xvYmFsSGFuZGxlKCk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gU2FmZSBXZWJHTCBjb250ZXh0LWxvc3MgaGFuZGxlclxuICAgIGNvbnN0IGNhbnZhcyA9IHRoaXMucGhhc2VyR2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zb3VuZC5wbGF5U2VsZWN0KCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5odWQuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5zY2VuZS5zZXRTY3JlZW5Nb2RlKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5yZWZyZXNoSHVkKCk7XG4gICAgdGhpcy5zeW5jR2xvYmFsSGFuZGxlKCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZEJsdWVwcmludChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5ibHVlcHJpbnRJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKEJMVUVQUklOVFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICB0aGlzLmxpdmVzID0gTUFYX0xJVkVTO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IG51bGw7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICB0aGlzLmh1ZC5jbG9zZUluc3BlY3Rpb24oZmFsc2UpO1xuICAgIHRoaXMuaHVkLnNldFNjcmVlbigncGxheWluZycpO1xuICAgIHRoaXMuc2NlbmUubG9hZEJsdWVwcmludCh0aGlzLmJsdWVwcmludEluZGV4KTtcbiAgICB0aGlzLnNjZW5lLnNldFNjcmVlbk1vZGUoJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXJCbHVlcHJpbnRTZWxlY3RvcihcbiAgICAgIEJMVUVQUklOVFMsXG4gICAgICB0aGlzLmJsdWVwcmludEluZGV4LFxuICAgICAgdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRCbHVlcHJpbnRzXG4gICAgKTtcbiAgICB0aGlzLnJlZnJlc2hIdWQoKTtcbiAgICB0aGlzLnN5bmNHbG9iYWxIYW5kbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0SnVuY3Rpb24obm9kZTogSnVuY3Rpb25Ob2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgbm9kZS5zdGF0dXMgPT09ICdsb2NrZWQnKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuc291bmQucGxheVNlbGVjdCgpO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbm9kZTtcbiAgICBjb25zdCBicCA9IEJMVUVQUklOVFNbdGhpcy5ibHVlcHJpbnRJbmRleF07XG4gICAgdGhpcy5zY2VuZS5zZXRJbnNwZWN0T3Blbih0cnVlLCBub2RlLmlkKTtcbiAgICB0aGlzLmh1ZC5vcGVuSW5zcGVjdGlvbihub2RlLCBicC5hbGxvd2VkUnVsZXMuaW5jbHVkZXMoJ2FkamFjZW50JykpO1xuICAgIHRoaXMuc3luY0dsb2JhbEhhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbG9zZUluc3BlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5zZWxlY3RlZE5vZGUgPSBudWxsO1xuICAgIHRoaXMuc2NlbmUuc2V0SW5zcGVjdE9wZW4oZmFsc2UsIG51bGwpO1xuICAgIHRoaXMuc3luY0dsb2JhbEhhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSdWxlQXR0ZW1wdChydWxlOiBBbmdsZVJ1bGUpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWROb2RlKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgb2sgPSB0aGlzLnNlbGVjdGVkTm9kZS5wcm9ibGVtLnJ1bGUgPT09IHJ1bGU7XG4gICAgaWYgKG9rKSB7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlTZWxlY3QoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5VWlDbGljaygpO1xuICAgIH1cbiAgICB0aGlzLnN5bmNHbG9iYWxIYW5kbGUoKTtcbiAgICByZXR1cm4gb2s7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVhTdWJtaXQodmFsOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWROb2RlKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3Qgb2sgPSB2YWwgPT09IHRoaXMuc2VsZWN0ZWROb2RlLnByb2JsZW0ueFNvbHV0aW9uO1xuICAgIGlmIChvaykge1xuICAgICAgdGhpcy5zb3VuZC5wbGF5U2VsZWN0KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc291bmQucGxheVVpQ2xpY2soKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jR2xvYmFsSGFuZGxlKCk7XG4gICAgcmV0dXJuIG9rO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVMb2NrUmliQXR0ZW1wdChkaWFsZWREZWdyZWVzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlID0gdGhpcy5zZWxlY3RlZE5vZGU7XG4gICAgaWYgKCFub2RlIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGNvbnN0IHRhcmdldCA9IG5vZGUucHJvYmxlbS50YXJnZXREZWdyZWVzO1xuICAgIGlmIChkaWFsZWREZWdyZWVzID09PSB0YXJnZXQpIHtcbiAgICAgIC8vIEZsdXNoIHN0YWluZWQtZ2xhc3MgbG9jayFcbiAgICAgIG5vZGUuc3RhdHVzID0gJ2xvY2tlZCc7XG4gICAgICB0aGlzLnN0cmVhaysrO1xuICAgICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG5cbiAgICAgIGNvbnN0IHN1bmxpdEJvbnVzID0gbm9kZS5zdW5saXQgPyA1MCA6IDA7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDQsIHRoaXMuc3RyZWFrKSAqIDI1O1xuICAgICAgY29uc3QgZWFybmVkID0gMTAwICsgc3VubGl0Qm9udXMgKyBzdHJlYWtCb251cztcbiAgICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuXG4gICAgICB0aGlzLnNvdW5kLnBsYXlQYW5lTG9jaygpO1xuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyTG9ja0ZsYXJlKG5vZGUpO1xuICAgICAgdGhpcy5odWQuY2xvc2VJbnNwZWN0aW9uKGZhbHNlKTtcbiAgICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbnVsbDtcbiAgICAgIHRoaXMuc2NlbmUuc2V0SW5zcGVjdE9wZW4oZmFsc2UsIG51bGwpO1xuXG4gICAgICAvLyBDaGVjayAzLWluLWEtcm93IFJlc3RvcmF0aW9uIFJld2FyZCFcbiAgICAgIGlmICh0aGlzLnN0cmVhayA+IDAgJiYgdGhpcy5zdHJlYWsgJSAzID09PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlclJlc3RvcmF0aW9uUmV3YXJkKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBib251c05vdGUgPSBzdW5saXRCb251cyA+IDAgPyAnIChTdW5saXQgQm9udXMhKScgOiAnJztcbiAgICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KGBQYW5lIFNlYXRlZCBGbHVzaCEgKyR7ZWFybmVkfSR7Ym9udXNOb3RlfWAsICdnb2xkJyk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuICAgICAgdGhpcy5jaGVja0JsdWVwcmludENvbXBsZXRlKCk7XG4gICAgICB0aGlzLnBlcnNpc3QoKTtcbiAgICAgIHRoaXMuc3luY0dsb2JhbEhhbmRsZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBXcm9uZyBkZWdyZWUgdmFsdWUgY3JhY2tzIHRoZSBnbGFzcyBwYW5lIG9uIGluc2VydGlvbiFcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICB0aGlzLnNvdW5kLnBsYXlHbGFzc0NyYWNrKCk7XG4gICAgICB0aGlzLnNjZW5lLnRyaWdnZXJDcmFja0VmZmVjdChub2RlKTtcblxuICAgICAgY29uc3QgdGFyZ2V0RXhwciA9XG4gICAgICAgIG5vZGUucHJvYmxlbS50YXJnZXRTbG90ID09PSAnQScgPyBub2RlLnByb2JsZW0uZXhwckEudGV4dCA6IG5vZGUucHJvYmxlbS5leHByQi50ZXh0O1xuICAgICAgdGhpcy5odWQuc2hvd0NyYWNrRmVlZGJhY2soZGlhbGVkRGVncmVlcywgdGFyZ2V0RXhwciwgbm9kZS5wcm9ibGVtLnhTb2x1dGlvbik7XG4gICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoYEdsYXNzIFBhbmUgQ3JhY2tlZCEgKCR7ZGlhbGVkRGVncmVlc31cdTAwQjAgbWlzYWxpZ25lZClgLCAnY3JhY2snKTtcbiAgICAgIHRoaXMucmVmcmVzaEh1ZCgpO1xuXG4gICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgdGhpcy5zY2VuZS5zZXRTY3JlZW5Nb2RlKCdnYW1lb3ZlcicpO1xuICAgICAgICBjb25zdCBicCA9IEJMVUVQUklOVFNbdGhpcy5ibHVlcHJpbnRJbmRleF07XG4gICAgICAgIHRoaXMuaHVkLnNob3dPdXRjb21lTW9kYWwoe1xuICAgICAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgICAgIGJsdWVwcmludE5hbWU6IGAke2JwLnJvbWFufS4gJHticC5uYW1lfWAsXG4gICAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgICAgIHJlc3RvcmF0aW9uczogdGhpcy5yZXN0b3JhdGlvbnMsXG4gICAgICAgICAgaGFzTmV4dDogZmFsc2UsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5zeW5jR2xvYmFsSGFuZGxlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUmVzdG9yYXRpb25SZXdhcmQoKTogdm9pZCB7XG4gICAgdGhpcy5yZXN0b3JhdGlvbnMrKztcbiAgICB0aGlzLnNvdW5kLnBsYXlHb2xkZW5GbGFyZSgpO1xuXG4gICAgLy8gUmVwYWlyIGEgY3JhY2tlZCBwYW5lIGFuZCByZXN0b3JlICsxIGdsYXNzIGludGVncml0eSBpZiBkYW1hZ2VkXG4gICAgY29uc3QgY3JhY2tlZE5vZGUgPSB0aGlzLnNjZW5lLmdldE5vZGVzKCkuZmluZCgobikgPT4gbi5jcmFja2VkT25jZSAmJiBuLnN0YXR1cyAhPT0gJ2xvY2tlZCcpID8/IG51bGw7XG4gICAgaWYgKHRoaXMubGl2ZXMgPCBNQVhfTElWRVMpIHtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1pbihNQVhfTElWRVMsIHRoaXMubGl2ZXMgKyAxKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclJlc3RvcmF0aW9uRmxhcmUoY3JhY2tlZE5vZGUpO1xuICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KGAzeCBQcmVjaXNpb24gU3RyZWFrISBHb2xkZW4gRmxhcmUgUmVzdG9yZWQgQ3JhY2tlZCBHbGFzcyFgLCAnZ29sZCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDIwMDtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlclJlc3RvcmF0aW9uRmxhcmUobnVsbCk7XG4gICAgICB0aGlzLmh1ZC5zaG93VG9hc3QoYDN4IFByZWNpc2lvbiBTdHJlYWshIEdvbGRlbiBQZXJmZWN0aW9uICsyMDAhYCwgJ2dvbGQnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNoZWNrQmx1ZXByaW50Q29tcGxldGUoKTogdm9pZCB7XG4gICAgY29uc3Qgbm9kZXMgPSB0aGlzLnNjZW5lLmdldE5vZGVzKCk7XG4gICAgaWYgKG5vZGVzLmxlbmd0aCA+IDAgJiYgbm9kZXMuZXZlcnkoKG4pID0+IG4uc3RhdHVzID09PSAnbG9ja2VkJykpIHtcbiAgICAgIGNvbnN0IGJwID0gQkxVRVBSSU5UU1t0aGlzLmJsdWVwcmludEluZGV4XTtcbiAgICAgIGlmICghdGhpcy5zYXZlRGF0YS5jb21wbGV0ZWRCbHVlcHJpbnRzLmluY2x1ZGVzKGJwLmlkKSkge1xuICAgICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZEJsdWVwcmludHMucHVzaChicC5pZCk7XG4gICAgICB9XG4gICAgICB0aGlzLnNhdmVEYXRhLnVubG9ja2VkQmx1ZXByaW50SW5kZXggPSBNYXRoLm1heChcbiAgICAgICAgdGhpcy5zYXZlRGF0YS51bmxvY2tlZEJsdWVwcmludEluZGV4LFxuICAgICAgICBNYXRoLm1pbihCTFVFUFJJTlRTLmxlbmd0aCAtIDEsIHRoaXMuYmx1ZXByaW50SW5kZXggKyAxKVxuICAgICAgKTtcbiAgICAgIHRoaXMucGVyc2lzdCgpO1xuXG4gICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIHRoaXMuc2NlbmUuc2V0U2NyZWVuTW9kZSgndmljdG9yeScpO1xuICAgICAgdGhpcy5zb3VuZC5wbGF5R29sZGVuRmxhcmUoKTtcbiAgICAgIHRoaXMuaHVkLnJlbmRlckJsdWVwcmludFNlbGVjdG9yKFxuICAgICAgICBCTFVFUFJJTlRTLFxuICAgICAgICB0aGlzLmJsdWVwcmludEluZGV4LFxuICAgICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZEJsdWVwcmludHNcbiAgICAgICk7XG5cbiAgICAgIHRoaXMuaHVkLnNob3dPdXRjb21lTW9kYWwoe1xuICAgICAgICB2aWN0b3J5OiB0cnVlLFxuICAgICAgICBibHVlcHJpbnROYW1lOiBgJHticC5yb21hbn0uICR7YnAubmFtZX1gLFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgICByZXN0b3JhdGlvbnM6IHRoaXMucmVzdG9yYXRpb25zLFxuICAgICAgICBoYXNOZXh0OiB0aGlzLmJsdWVwcmludEluZGV4IDwgQkxVRVBSSU5UUy5sZW5ndGggLSAxLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IGJwID0gQkxVRVBSSU5UU1t0aGlzLmJsdWVwcmludEluZGV4XTtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuc2NlbmU/LmdldE5vZGVzPy4oKSA/PyBbXTtcbiAgICBjb25zdCBzb2x2ZWQgPSBub2Rlcy5maWx0ZXIoKG4pID0+IG4uc3RhdHVzID09PSAnbG9ja2VkJykubGVuZ3RoO1xuXG4gICAgdGhpcy5odWQudXBkYXRlSHVkKHtcbiAgICAgIGJsdWVwcmludExhYmVsOiBgJHticC5yb21hbn0uICR7YnAubmFtZX1gLFxuICAgICAgc29sdmVkLFxuICAgICAgdG90YWw6IG5vZGVzLmxlbmd0aCB8fCBicC5yaW5ncy5yZWR1Y2UoKHMsIHIpID0+IHMgKyByLmNvdW50LCAwKSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIG1heExpdmVzOiBNQVhfTElWRVMsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGJwID0gQkxVRVBSSU5UU1t0aGlzLmJsdWVwcmludEluZGV4XTtcbiAgICBjb25zdCBub2RlcyA9IHRoaXMuc2NlbmU/LmdldE5vZGVzPy4oKSA/PyBbXTtcbiAgICBjb25zdCBzb2x2ZWRDb3VudCA9IG5vZGVzLmZpbHRlcigobikgPT4gbi5zdGF0dXMgPT09ICdsb2NrZWQnKS5sZW5ndGg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbWF4TGl2ZXM6IE1BWF9MSVZFUyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICByZXN0b3JhdGlvbnM6IHRoaXMucmVzdG9yYXRpb25zLFxuICAgICAgYmx1ZXByaW50SW5kZXg6IHRoaXMuYmx1ZXByaW50SW5kZXgsXG4gICAgICBibHVlcHJpbnROYW1lOiBicC5uYW1lLFxuICAgICAgc29sdmVkQ291bnQsXG4gICAgICB0b3RhbENvdW50OiBub2Rlcy5sZW5ndGgsXG4gICAgICBzZWxlY3RlZEp1bmN0aW9uSWQ6IHRoaXMuc2VsZWN0ZWROb2RlID8gdGhpcy5zZWxlY3RlZE5vZGUuaWQgOiBudWxsLFxuICAgICAgaW5zcGVjdGlvblN0ZXA6IHRoaXMuaHVkLmdldEluc3BlY3Rpb25TdGVwKCksXG4gICAgICBzdW5saXRKdW5jdGlvbklkczogWy4uLnRoaXMuc3VubGl0SWRzXSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBhY3RpdmVKdW5jdGlvbklkOiB0aGlzLnNlbGVjdGVkTm9kZSA/IHRoaXMuc2VsZWN0ZWROb2RlLmlkIDogbnVsbCxcbiAgICAgICAgZGlhbERlZ3JlZXM6IHRoaXMuaHVkLmdldERpYWxEZWdyZWVzKCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyR2xvYmFsSGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmdldFNuYXBzaG90KCksXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zY2VuZT8uc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICAgIHRoaXMuc3luY0dsb2JhbEhhbmRsZSgpO1xuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucGhhc2VyR2FtZT8uc2NlbmUucGF1c2UoJ0RvbWVTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBoYXNlckdhbWU/LnNjZW5lLnJlc3VtZSgnRG9tZVNjZW5lJyk7XG4gICAgICB9LFxuICAgICAgc2VsZWN0SnVuY3Rpb246IChpZDogbnVtYmVyKSA9PiB7XG4gICAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLnNjZW5lPy5nZXROb2RlQnlJZChpZCk7XG4gICAgICAgIGlmIChub2RlKSB7XG4gICAgICAgICAgbm9kZS5zdW5saXQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuc2VsZWN0SnVuY3Rpb24obm9kZSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBzdGFydEJsdWVwcmludDogKGluZGV4OiBudW1iZXIpID0+IHtcbiAgICAgICAgdGhpcy5sb2FkQmx1ZXByaW50KGluZGV4KTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY0dsb2JhbEhhbmRsZSgpOiB2b2lkIHtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGNsZWFubHkgaWYgZm9udHMgQVBJIHJlamVjdHNcbiAgICB9XG4gIH1cbiAgbmV3IFN1bmxpdEFuZ2xlR2FtZSgpO1xufVxuXG5pZiAoZG9jdW1lbnQucmVhZHlTdGF0ZSA9PT0gJ2xvYWRpbmcnKSB7XG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoJ0RPTUNvbnRlbnRMb2FkZWQnLCAoKSA9PiB2b2lkIGJvb3QoKSk7XG59IGVsc2Uge1xuICB2b2lkIGJvb3QoKTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IEJsdWVwcmludERlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBKZXdlbEdsYXNzU3dhdGNoIHtcbiAgbmFtZTogc3RyaW5nO1xuICBoZXg6IG51bWJlcjtcbiAgY3NzOiBzdHJpbmc7XG4gIGFjY2VudENzczogc3RyaW5nO1xufVxuXG5leHBvcnQgY29uc3QgSkVXRUxfUEFMRVRURTogSmV3ZWxHbGFzc1N3YXRjaFtdID0gW1xuICB7IG5hbWU6ICdBbWJlcicsIGhleDogMHhmMDljMmIsIGNzczogJyNmMDljMmInLCBhY2NlbnRDc3M6ICcjZmZlMjljJyB9LFxuICB7IG5hbWU6ICdDb2JhbHQnLCBoZXg6IDB4MmY3NmQ4LCBjc3M6ICcjMmY3NmQ4JywgYWNjZW50Q3NzOiAnIzhlYzRmZicgfSxcbiAgeyBuYW1lOiAnRW1lcmFsZCcsIGhleDogMHgyNGE4NmUsIGNzczogJyMyNGE4NmUnLCBhY2NlbnRDc3M6ICcjOGVmNWM0JyB9LFxuICB7IG5hbWU6ICdSdWJ5JywgaGV4OiAweGM5MzU0NSwgY3NzOiAnI2M5MzU0NScsIGFjY2VudENzczogJyNmZjk2YTEnIH0sXG4gIHsgbmFtZTogJ0FtZXRoeXN0JywgaGV4OiAweDhkNGNkNCwgY3NzOiAnIzhkNGNkNCcsIGFjY2VudENzczogJyNkNmIwZmYnIH0sXG4gIHsgbmFtZTogJ1RvcGF6JywgaGV4OiAweGQ5ODAyNiwgY3NzOiAnI2Q5ODAyNicsIGFjY2VudENzczogJyNmZmQ0OTknIH0sXG4gIHsgbmFtZTogJ1NhcHBoaXJlJywgaGV4OiAweDI1NTdiOCwgY3NzOiAnIzI1NTdiOCcsIGFjY2VudENzczogJyM4OWIwZmYnIH0sXG4gIHsgbmFtZTogJ1RlYWwnLCBoZXg6IDB4MWU5ZTk2LCBjc3M6ICcjMWU5ZTk2JywgYWNjZW50Q3NzOiAnIzhmZjJlYicgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBCTFVFUFJJTlRTOiBCbHVlcHJpbnREZWZbXSA9IFtcbiAge1xuICAgIGlkOiAnbmF2ZS1vY3VsdXMnLFxuICAgIHJvbWFuOiAnSScsXG4gICAgbmFtZTogJ05hdmUgT2N1bHVzJyxcbiAgICBzdWJ0aXRsZTogJ0ZvdW5kYXRpb25hbCBWZXJ0aWNhbCwgQ29tcGxlbWVudGFyeSAmIFN1cHBsZW1lbnRhcnkgTG9ja3MnLFxuICAgIHJpbmdzOiBbXG4gICAgICB7IGNvdW50OiA2LCByYWRpdXNOb3JtOiAwLjY4LCBhbmdsZU9mZnNldFJhZDogLU1hdGguUEkgLyAyIH0sXG4gICAgXSxcbiAgICBkaWZmaWN1bHR5OiAxLFxuICAgIGFsbG93ZWRSdWxlczogWyd2ZXJ0aWNhbCcsICdjb21wbGVtZW50YXJ5JywgJ3N1cHBsZW1lbnRhcnknXSxcbiAgICBzdW5iZWFtU3BlZWQ6IDAuMTQsXG4gICAgc3VuYmVhbUFyY1JhZDogMC43MixcbiAgfSxcbiAge1xuICAgIGlkOiAndHJhbnNlcHQtcm9zZScsXG4gICAgcm9tYW46ICdJSScsXG4gICAgbmFtZTogJ1RyYW5zZXB0IFJvc2UnLFxuICAgIHN1YnRpdGxlOiAnVHdvLVNpZGVkIEFsZ2VicmFpYyBSaWJzICYgQWRqYWNlbnQgS25vd24gU3BhbnMnLFxuICAgIHJpbmdzOiBbXG4gICAgICB7IGNvdW50OiA4LCByYWRpdXNOb3JtOiAwLjcyLCBhbmdsZU9mZnNldFJhZDogLU1hdGguUEkgLyAyIH0sXG4gICAgXSxcbiAgICBkaWZmaWN1bHR5OiAyLFxuICAgIGFsbG93ZWRSdWxlczogWyd2ZXJ0aWNhbCcsICdjb21wbGVtZW50YXJ5JywgJ3N1cHBsZW1lbnRhcnknLCAnYWRqYWNlbnQnXSxcbiAgICBzdW5iZWFtU3BlZWQ6IDAuMTgsXG4gICAgc3VuYmVhbUFyY1JhZDogMC42MixcbiAgfSxcbiAge1xuICAgIGlkOiAnZ3JhbmQtbGFudGVybicsXG4gICAgcm9tYW46ICdJSUknLFxuICAgIG5hbWU6ICdHcmFuZCBMYW50ZXJuJyxcbiAgICBzdWJ0aXRsZTogJ0R1YWwtUmluZyBDYXRoZWRyYWwgUmlicyB3aXRoIFNoaWZ0aW5nIFN1bmJlYW1zJyxcbiAgICByaW5nczogW1xuICAgICAgeyBjb3VudDogNCwgcmFkaXVzTm9ybTogMC40NCwgYW5nbGVPZmZzZXRSYWQ6IC1NYXRoLlBJIC8gNCB9LFxuICAgICAgeyBjb3VudDogNiwgcmFkaXVzTm9ybTogMC44MCwgYW5nbGVPZmZzZXRSYWQ6IC1NYXRoLlBJIC8gMiB9LFxuICAgIF0sXG4gICAgZGlmZmljdWx0eTogMyxcbiAgICBhbGxvd2VkUnVsZXM6IFsndmVydGljYWwnLCAnY29tcGxlbWVudGFyeScsICdzdXBwbGVtZW50YXJ5JywgJ2FkamFjZW50J10sXG4gICAgc3VuYmVhbVNwZWVkOiAwLjIyLFxuICAgIHN1bmJlYW1BcmNSYWQ6IDAuNTYsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2NlbGVzdGlhbC1jcm93bicsXG4gICAgcm9tYW46ICdJVicsXG4gICAgbmFtZTogJ0NlbGVzdGlhbCBDcm93bicsXG4gICAgc3VidGl0bGU6ICdNYXN0ZXIgR2xhemllciBEb21lIFx1MjAxNCBGdWxsIFR3ZWx2ZS1KdW5jdGlvbiBJbnRlcmxvY2snLFxuICAgIHJpbmdzOiBbXG4gICAgICB7IGNvdW50OiA0LCByYWRpdXNOb3JtOiAwLjQzLCBhbmdsZU9mZnNldFJhZDogMCB9LFxuICAgICAgeyBjb3VudDogOCwgcmFkaXVzTm9ybTogMC44MSwgYW5nbGVPZmZzZXRSYWQ6IC1NYXRoLlBJIC8gMiB9LFxuICAgIF0sXG4gICAgZGlmZmljdWx0eTogNCxcbiAgICBhbGxvd2VkUnVsZXM6IFsndmVydGljYWwnLCAnY29tcGxlbWVudGFyeScsICdzdXBwbGVtZW50YXJ5JywgJ2FkamFjZW50J10sXG4gICAgc3VuYmVhbVNwZWVkOiAwLjI2LFxuICAgIHN1bmJlYW1BcmNSYWQ6IDAuNTIsXG4gIH0sXG5dO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgQmx1ZXByaW50RGVmLCBKdW5jdGlvbk5vZGUsIFNjcmVlbk1vZGUgfSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBCTFVFUFJJTlRTLCBKRVdFTF9QQUxFVFRFIH0gZnJvbSAnLi4vZGF0YS9ibHVlcHJpbnRzJztcbmltcG9ydCB7IGNyZWF0ZVNlZWRlZFJuZywgZ2VuZXJhdGVBbmdsZVByb2JsZW0gfSBmcm9tICcuLi9tYXRoL2FuZ2xlR2VuZXJhdG9yJztcblxuaW50ZXJmYWNlIERvbWVFdmVudHMge1xuICBvblNjZW5lUmVhZHk6ICgpID0+IHZvaWQ7XG4gIG9uSnVuY3Rpb25TZWxlY3RlZDogKG5vZGU6IEp1bmN0aW9uTm9kZSkgPT4gdm9pZDtcbiAgb25TaGFkb3dlZFRhcDogKCkgPT4gdm9pZDtcbiAgb25TdW5saXRDaGFuZ2VkOiAoaWRzOiBudW1iZXJbXSkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIERvbWVTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgY2FsbGJhY2tzITogRG9tZUV2ZW50cztcbiAgcHJpdmF0ZSBiZ1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBnbGFzc0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJpYkdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN1bmJlYW1HcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBoYWxvR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbW90ZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGtleXN0b25lU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZsYXJlU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUganVuY3Rpb25TcHJpdGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlW10gPSBbXTtcbiAgcHJpdmF0ZSBqdW5jdGlvbkxhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIG5vZGVzOiBKdW5jdGlvbk5vZGVbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRCbHVlcHJpbnQ6IEJsdWVwcmludERlZiA9IEJMVUVQUklOVFNbMF07XG4gIHByaXZhdGUgc2NyZWVuTW9kZTogU2NyZWVuTW9kZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgaW5zcGVjdE9wZW4gPSBmYWxzZTtcbiAgcHJpdmF0ZSBzZWxlY3RlZE5vZGVJZDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHJpdmF0ZSBkb21lQ3ggPSA2NDA7XG4gIHByaXZhdGUgZG9tZUN5ID0gMzYwO1xuICBwcml2YXRlIGRvbWVSYWRpdXMgPSAyNTA7XG4gIHByaXZhdGUgc3VuYmVhbUFuZ2xlID0gLU1hdGguUEkgLyAzO1xuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgbGFzdFN1bmxpdEtleSA9ICcnO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRG9tZVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBpbml0KGRhdGE/OiB7IGNhbGxiYWNrcz86IERvbWVFdmVudHMgfSk6IHZvaWQge1xuICAgIGlmIChkYXRhPy5jYWxsYmFja3MpIHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzID0gZGF0YS5jYWxsYmFja3M7XG4gICAgfVxuICAgIHRoaXMuanVuY3Rpb25TcHJpdGVzID0gW107XG4gICAgdGhpcy5qdW5jdGlvbkxhYmVscyA9IFtdO1xuICAgIHRoaXMubm9kZXMgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZUlkID0gbnVsbDtcbiAgICB0aGlzLmluc3BlY3RPcGVuID0gZmFsc2U7XG4gICAgdGhpcy5lbGFwc2VkID0gMDtcbiAgICB0aGlzLmxhc3RTdW5saXRLZXkgPSAnJztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2F0aGVkcmFsX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jYXRoZWRyYWxfc3RvbmVfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkb21lX2tleXN0b25lJywgJ2Fzc2V0cy9zcHJpdGVzL2RvbWVfa2V5c3RvbmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdqdW5jdGlvbl9zdGF0ZXMnLCAnYXNzZXRzL3Nwcml0ZXMvanVuY3Rpb25fbm9kZV9zdGF0ZXNfNHgxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZW5zdXJlR2xvd1RleHR1cmUoKTtcblxuICAgIHRoaXMuYmdTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY2F0aGVkcmFsX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmdsYXNzR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMucmliR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuc3VuYmVhbUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KS5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcbiAgICB0aGlzLmhhbG9HcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNikuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG4gICAgdGhpcy5tb3RlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEyKS5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcblxuICAgIHRoaXMua2V5c3RvbmVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZG9tZV9rZXlzdG9uZScpLnNldERlcHRoKDkpO1xuICAgIHRoaXMuZmxhcmVTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdnb2xkZW5fZmxhcmVfdGV4JylcbiAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0U2NhbGUoMC4yKTtcblxuICAgIHRoaXMuaW5pdER1c3RNb3RlcygpO1xuICAgIHRoaXMubG9hZEJsdWVwcmludCgwLCAxMDEpO1xuICAgIHRoaXMubGF5b3V0RG9tZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0RG9tZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKFBoYXNlci5TY2VuZXMuRXZlbnRzLlNIVVRET1dOLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFySnVuY3Rpb25PYmplY3RzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25TY2VuZVJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZUdsb3dUZXh0dXJlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRleHR1cmVzLmV4aXN0cygnZ29sZGVuX2ZsYXJlX3RleCcpKSByZXR1cm47XG4gICAgY29uc3Qgc2l6ZSA9IDI1NjtcbiAgICBjb25zdCBjYW52YXNUZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnZ29sZGVuX2ZsYXJlX3RleCcsIHNpemUsIHNpemUpO1xuICAgIGlmICghY2FudmFzVGV4KSByZXR1cm47XG4gICAgY29uc3QgY3R4ID0gY2FudmFzVGV4LmdldENvbnRleHQoKTtcbiAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KHNpemUgLyAyLCBzaXplIC8gMiwgNCwgc2l6ZSAvIDIsIHNpemUgLyAyLCBzaXplIC8gMik7XG4gICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LCAyNTAsIDIyMCwgMSknKTtcbiAgICBncmFkLmFkZENvbG9yU3RvcCgwLjI1LCAncmdiYSgyNTUsIDIxMiwgMTAyLCAwLjg1KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNiwgJ3JnYmEoMjQ1LCAxNjAsIDM4LCAwLjI4KScpO1xuICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDI0NSwgMTYwLCAzOCwgMCknKTtcbiAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICBjdHguZmlsbFJlY3QoMCwgMCwgc2l6ZSwgc2l6ZSk7XG4gICAgY2FudmFzVGV4LnJlZnJlc2goKTtcbiAgfVxuXG4gIHByaXZhdGUgaW5pdER1c3RNb3RlcygpOiB2b2lkIHtcbiAgICB0aGlzLmR1c3RNb3RlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjg7IGkrKykge1xuICAgICAgdGhpcy5kdXN0TW90ZXMucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiBNYXRoLm1heCg4MDAsIHRoaXMuc2NhbGUud2lkdGgpLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogTWF0aC5tYXgoNjAwLCB0aGlzLnNjYWxlLmhlaWdodCksXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdnk6IC00IC0gTWF0aC5yYW5kb20oKSAqIDEwLFxuICAgICAgICByOiAxLjQgKyBNYXRoLnJhbmRvbSgpICogMi4yLFxuICAgICAgICBhbHBoYTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjQ1LFxuICAgICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbk1vZGUobW9kZTogU2NyZWVuTW9kZSk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuTW9kZSA9IG1vZGU7XG4gICAgdGhpcy51cGRhdGVTdW5saXROb2RlcygpO1xuICAgIHRoaXMucmVkcmF3RG9tZSgpO1xuICB9XG5cbiAgcHVibGljIHNldEluc3BlY3RPcGVuKG9wZW46IGJvb2xlYW4sIG5vZGVJZDogbnVtYmVyIHwgbnVsbCk6IHZvaWQge1xuICAgIHRoaXMuaW5zcGVjdE9wZW4gPSBvcGVuO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBub2RlSWQ7XG4gICAgdGhpcy5sYXlvdXREb21lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnJlZHJhd0RvbWUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXROb2RlcygpOiBKdW5jdGlvbk5vZGVbXSB7XG4gICAgcmV0dXJuIHRoaXMubm9kZXM7XG4gIH1cblxuICBwdWJsaWMgZ2V0Tm9kZUJ5SWQoaWQ6IG51bWJlcik6IEp1bmN0aW9uTm9kZSB8IHVuZGVmaW5lZCB7XG4gICAgcmV0dXJuIHRoaXMubm9kZXMuZmluZCgobikgPT4gbi5pZCA9PT0gaWQpO1xuICB9XG5cbiAgcHVibGljIGxvYWRCbHVlcHJpbnQoYmx1ZXByaW50SW5kZXg6IG51bWJlciwgc2VlZEJhc2U/OiBudW1iZXIpOiBKdW5jdGlvbk5vZGVbXSB7XG4gICAgY29uc3QgYnAgPSBCTFVFUFJJTlRTW2JsdWVwcmludEluZGV4XSB8fCBCTFVFUFJJTlRTWzBdO1xuICAgIHRoaXMuY3VycmVudEJsdWVwcmludCA9IGJwO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlSWQgPSBudWxsO1xuICAgIHRoaXMuY2xlYXJKdW5jdGlvbk9iamVjdHMoKTtcblxuICAgIGNvbnN0IHJuZyA9IGNyZWF0ZVNlZWRlZFJuZyhzZWVkQmFzZSA/PyBEYXRlLm5vdygpICsgYmx1ZXByaW50SW5kZXggKiA3OTE5KTtcbiAgICBjb25zdCBub2RlczogSnVuY3Rpb25Ob2RlW10gPSBbXTtcbiAgICBsZXQgaWQgPSAwO1xuXG4gICAgYnAucmluZ3MuZm9yRWFjaCgocmluZywgcmluZ0lkeCkgPT4ge1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCByaW5nLmNvdW50OyBpKyspIHtcbiAgICAgICAgY29uc3QgYW5nbGVSYWQgPSByaW5nLmFuZ2xlT2Zmc2V0UmFkICsgKGkgKiBNYXRoLlBJICogMikgLyByaW5nLmNvdW50O1xuICAgICAgICBjb25zdCBzd2F0Y2ggPSBKRVdFTF9QQUxFVFRFWyhpZCArIGJsdWVwcmludEluZGV4ICogMikgJSBKRVdFTF9QQUxFVFRFLmxlbmd0aF07XG4gICAgICAgIGNvbnN0IHJ1bGUgPSBicC5hbGxvd2VkUnVsZXNbaWQgJSBicC5hbGxvd2VkUnVsZXMubGVuZ3RoXTtcbiAgICAgICAgY29uc3QgcHJvYmxlbSA9IGdlbmVyYXRlQW5nbGVQcm9ibGVtKHJ1bGUsIGJwLmRpZmZpY3VsdHksIHJuZyk7XG5cbiAgICAgICAgbm9kZXMucHVzaCh7XG4gICAgICAgICAgaWQsXG4gICAgICAgICAgcmluZzogcmluZ0lkeCxcbiAgICAgICAgICBpbmRleEluUmluZzogaSxcbiAgICAgICAgICBhbmdsZVJhZCxcbiAgICAgICAgICByYWRpdXNOb3JtOiByaW5nLnJhZGl1c05vcm0sXG4gICAgICAgICAgcGFuZUNvbG9yOiBzd2F0Y2guaGV4LFxuICAgICAgICAgIHBhbmVDb2xvckhleDogc3dhdGNoLmNzcyxcbiAgICAgICAgICBwYW5lQWNjZW50SGV4OiBzd2F0Y2guYWNjZW50Q3NzLFxuICAgICAgICAgIHByb2JsZW0sXG4gICAgICAgICAgc3RhdHVzOiAndW5zb2x2ZWQnLFxuICAgICAgICAgIGNyYWNrZWRPbmNlOiBmYWxzZSxcbiAgICAgICAgICBzdW5saXQ6IGZhbHNlLFxuICAgICAgICAgIHg6IDAsXG4gICAgICAgICAgeTogMCxcbiAgICAgICAgfSk7XG4gICAgICAgIGlkKys7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLm5vZGVzID0gbm9kZXM7XG4gICAgdGhpcy5zdW5iZWFtQW5nbGUgPSAtTWF0aC5QSSAvIDI7XG4gICAgdGhpcy5jcmVhdGVKdW5jdGlvbk9iamVjdHMoKTtcbiAgICB0aGlzLmxheW91dERvbWUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMudXBkYXRlU3VubGl0Tm9kZXMoKTtcbiAgICB0aGlzLnJlZHJhd0RvbWUoKTtcbiAgICByZXR1cm4gdGhpcy5ub2RlcztcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJKdW5jdGlvbk9iamVjdHMoKTogdm9pZCB7XG4gICAgdGhpcy5qdW5jdGlvblNwcml0ZXMuZm9yRWFjaCgocykgPT4gcy5kZXN0cm95KCkpO1xuICAgIHRoaXMuanVuY3Rpb25MYWJlbHMuZm9yRWFjaCgodCkgPT4gdC5kZXN0cm95KCkpO1xuICAgIHRoaXMuanVuY3Rpb25TcHJpdGVzID0gW107XG4gICAgdGhpcy5qdW5jdGlvbkxhYmVscyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVKdW5jdGlvbk9iamVjdHMoKTogdm9pZCB7XG4gICAgdGhpcy5ub2Rlcy5mb3JFYWNoKChub2RlKSA9PiB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuc3ByaXRlKDAsIDAsICdqdW5jdGlvbl9zdGF0ZXMnLCAwKVxuICAgICAgICAuc2V0RGVwdGgoMTApXG4gICAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICAgIHNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgICBpZiAobm9kZS5zdGF0dXMgPT09ICdsb2NrZWQnKSByZXR1cm47XG4gICAgICAgIGlmICghbm9kZS5zdW5saXQpIHtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25TaGFkb3dlZFRhcCgpO1xuICAgICAgICAgIC8vIE51ZGdlIHRoZSBzdW5iZWFtIHNtb290aGx5IGNsb3NlciBzbyBwbGF5ZXIgc2VlcyBpbW1lZGlhdGUgcmVzcG9uc2l2ZW5lc3NcbiAgICAgICAgICB0aGlzLm51ZGdlU3VuYmVhbVRvd2FyZChub2RlLmFuZ2xlUmFkKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uSnVuY3Rpb25TZWxlY3RlZChub2RlKTtcbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIGAke25vZGUuaWQgKyAxfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmMmNjJyxcbiAgICAgICAgICBzdHJva2U6ICcjMTIwZDA3JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMSk7XG5cbiAgICAgIHRoaXMuanVuY3Rpb25TcHJpdGVzLnB1c2goc3ByaXRlKTtcbiAgICAgIHRoaXMuanVuY3Rpb25MYWJlbHMucHVzaChsYWJlbCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIG51ZGdlU3VuYmVhbVRvd2FyZCh0YXJnZXRBbmdsZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZGlmZiA9IFBoYXNlci5NYXRoLkFuZ2xlLldyYXAodGFyZ2V0QW5nbGUgLSB0aGlzLnN1bmJlYW1BbmdsZSk7XG4gICAgdGhpcy5zdW5iZWFtQW5nbGUgKz0gZGlmZiAqIDAuNDI7XG4gICAgdGhpcy51cGRhdGVTdW5saXROb2RlcygpO1xuICAgIHRoaXMucmVkcmF3RG9tZSgpO1xuICB9XG5cbiAgcHVibGljIGxheW91dERvbWUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdTcHJpdGUpIHJldHVybjtcblxuICAgIC8vIENvdmVyIGZ1bGwgdmlld3BvcnQgd2l0aCBjYXRoZWRyYWwgc3RvbmUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIDIwNDgsIGhlaWdodCAvIDEwMjQpO1xuICAgIHRoaXMuYmdTcHJpdGUuc2V0UG9zaXRpb24od2lkdGggLyAyLCBoZWlnaHQgLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IHRvcFNhZmUgPSBoZWlnaHQgPCA0NjAgPyA1NCA6IDc0O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBoZWlnaHQgPCA0NjAgPyAyMiA6IDQ0O1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIyMCwgaGVpZ2h0IC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgLy8gU2hpZnQgZG9tZSBsZWZ0IG9uIGRlc2t0b3AvdGFibGV0IGxhbmRzY2FwZSB3aGVuIGluc3BlY3Rpb24gZHJhd2VyIGlzIG9wZW5cbiAgICBjb25zdCBkcmF3ZXJXaWR0aCA9IHRoaXMuaW5zcGVjdE9wZW4gJiYgd2lkdGggPj0gNzIwID8gTWF0aC5taW4oNDEwLCB3aWR0aCAqIDAuNDIpIDogMDtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyNDAsIHdpZHRoIC0gZHJhd2VyV2lkdGggLSAzMik7XG5cbiAgICB0aGlzLmRvbWVDeCA9ICh3aWR0aCAtIGRyYXdlcldpZHRoKSAvIDI7XG4gICAgdGhpcy5kb21lQ3kgPSB0b3BTYWZlICsgYXZhaWxIIC8gMjtcbiAgICB0aGlzLmRvbWVSYWRpdXMgPSBNYXRoLm1heCgxMDUsIE1hdGgubWluKGF2YWlsVywgYXZhaWxIKSAqIDAuNDYpO1xuXG4gICAgLy8gS2V5c3RvbmUgY2VudGVyIG1lZGFsbGlvblxuICAgIGNvbnN0IGtleXN0b25lU2NhbGUgPSAodGhpcy5kb21lUmFkaXVzICogMC4zNCkgLyAyNTY7XG4gICAgdGhpcy5rZXlzdG9uZVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmRvbWVDeCwgdGhpcy5kb21lQ3kpLnNldFNjYWxlKGtleXN0b25lU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24ganVuY3Rpb24gc3ByaXRlc1xuICAgIGNvbnN0IG5vZGVTY2FsZSA9IE1hdGgubWF4KDAuMTUsIE1hdGgubWluKDAuMjgsICh0aGlzLmRvbWVSYWRpdXMgKiAwLjI0KSAvIDI1NikpO1xuICAgIHRoaXMubm9kZXMuZm9yRWFjaCgobm9kZSwgaWR4KSA9PiB7XG4gICAgICBub2RlLnggPSB0aGlzLmRvbWVDeCArIE1hdGguY29zKG5vZGUuYW5nbGVSYWQpICogdGhpcy5kb21lUmFkaXVzICogbm9kZS5yYWRpdXNOb3JtO1xuICAgICAgbm9kZS55ID0gdGhpcy5kb21lQ3kgKyBNYXRoLnNpbihub2RlLmFuZ2xlUmFkKSAqIHRoaXMuZG9tZVJhZGl1cyAqIG5vZGUucmFkaXVzTm9ybTtcbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuanVuY3Rpb25TcHJpdGVzW2lkeF07XG4gICAgICBjb25zdCBsYWJlbCA9IHRoaXMuanVuY3Rpb25MYWJlbHNbaWR4XTtcbiAgICAgIGlmIChzcHJpdGUpIHtcbiAgICAgICAgc3ByaXRlLnNldFBvc2l0aW9uKG5vZGUueCwgbm9kZS55KS5zZXRTY2FsZShub2RlU2NhbGUpO1xuICAgICAgfVxuICAgICAgaWYgKGxhYmVsKSB7XG4gICAgICAgIGxhYmVsLnNldFBvc2l0aW9uKG5vZGUueCwgbm9kZS55ICsgdGhpcy5kb21lUmFkaXVzICogMC4xNDUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yZWRyYXdEb21lKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckxvY2tGbGFyZShub2RlOiBKdW5jdGlvbk5vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnN5bmNOb2RlVmlzdWFscygpO1xuICAgIHRoaXMudXBkYXRlU3VubGl0Tm9kZXMoKTtcbiAgICB0aGlzLnJlZHJhd0RvbWUoKTtcblxuICAgIC8vIEdvbGRlbiBmbGFyZSBpbXBhY3QgZmxhc2ggYXQgdGhlIGxvY2tlZCBqdW5jdGlvblxuICAgIHRoaXMuZmxhcmVTcHJpdGUuc2V0UG9zaXRpb24obm9kZS54LCBub2RlLnkpLnNldEFscGhhKDAuOTgpLnNldFNjYWxlKDAuMjUpO1xuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZih0aGlzLmZsYXJlU3ByaXRlKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5mbGFyZVNwcml0ZSxcbiAgICAgIHNjYWxlOiAodGhpcy5kb21lUmFkaXVzICogMS4xNSkgLyAyNTYsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiA2MjAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgfSk7XG5cbiAgICAvLyBTdWJ0bGUgY2VsZWJyYXRvcnkgY2FtZXJhIHB1bHNlXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uZmxhc2goMTgwLCAyNTUsIDIyNCwgMTQwLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlckNyYWNrRWZmZWN0KG5vZGU6IEp1bmN0aW9uTm9kZSk6IHZvaWQge1xuICAgIG5vZGUuc3RhdHVzID0gJ2NyYWNrZWQnO1xuICAgIG5vZGUuY3JhY2tlZE9uY2UgPSB0cnVlO1xuICAgIHRoaXMuc3luY05vZGVWaXN1YWxzKCk7XG4gICAgdGhpcy5yZWRyYXdEb21lKCk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjQwLCAwLjAwNik7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclJlc3RvcmF0aW9uRmxhcmUocmVwYWlyZWROb2RlOiBKdW5jdGlvbk5vZGUgfCBudWxsKTogdm9pZCB7XG4gICAgaWYgKHJlcGFpcmVkTm9kZSkge1xuICAgICAgcmVwYWlyZWROb2RlLmNyYWNrZWRPbmNlID0gZmFsc2U7XG4gICAgICBpZiAocmVwYWlyZWROb2RlLnN0YXR1cyA9PT0gJ2NyYWNrZWQnKSB7XG4gICAgICAgIHJlcGFpcmVkTm9kZS5zdGF0dXMgPSAndW5zb2x2ZWQnO1xuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnN5bmNOb2RlVmlzdWFscygpO1xuICAgIHRoaXMucmVkcmF3RG9tZSgpO1xuXG4gICAgY29uc3QgZnggPSByZXBhaXJlZE5vZGUgPyByZXBhaXJlZE5vZGUueCA6IHRoaXMuZG9tZUN4O1xuICAgIGNvbnN0IGZ5ID0gcmVwYWlyZWROb2RlID8gcmVwYWlyZWROb2RlLnkgOiB0aGlzLmRvbWVDeTtcbiAgICB0aGlzLmZsYXJlU3ByaXRlLnNldFBvc2l0aW9uKGZ4LCBmeSkuc2V0QWxwaGEoMSkuc2V0U2NhbGUoMC4zNSk7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuZmxhcmVTcHJpdGUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLmZsYXJlU3ByaXRlLFxuICAgICAgc2NhbGU6ICh0aGlzLmRvbWVSYWRpdXMgKiAyLjApIC8gMjU2LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTAwLFxuICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgfSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uZmxhc2goMjYwLCAyNTUsIDIzMiwgMTUwLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHRTZWNvbmRzO1xuXG4gICAgLy8gUGF1c2Ugc3VuYmVhbSBkcmlmdCB3aGlsZSBpbnNwZWN0aW5nIGEganVuY3Rpb24gc28gaXQgZG9lc24ndCBtb3ZlIGF3YXkgbWlkLXNvbHZlXG4gICAgaWYgKCF0aGlzLmluc3BlY3RPcGVuKSB7XG4gICAgICB0aGlzLnN1bmJlYW1BbmdsZSA9IFBoYXNlci5NYXRoLkFuZ2xlLldyYXAoXG4gICAgICAgIHRoaXMuc3VuYmVhbUFuZ2xlICsgdGhpcy5jdXJyZW50Qmx1ZXByaW50LnN1bmJlYW1TcGVlZCAqIGR0U2Vjb25kc1xuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBHZW50bHkgcm90YXRlIGNlbnRlciBrZXlzdG9uZSBzdW4gcm9zZXR0ZVxuICAgIGlmICh0aGlzLmtleXN0b25lU3ByaXRlKSB7XG4gICAgICB0aGlzLmtleXN0b25lU3ByaXRlLnJvdGF0aW9uID0gdGhpcy5lbGFwc2VkICogMC4wNjtcbiAgICB9XG5cbiAgICAvLyBEcmlmdCBnb2xkZW4gZHVzdCBtb3Rlc1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCg0MDAsIHRoaXMuc2NhbGUud2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgzMDAsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0ueCArPSBtLnZ4ICogZHRTZWNvbmRzO1xuICAgICAgbS55ICs9IG0udnkgKiBkdFNlY29uZHM7XG4gICAgICBpZiAobS55IDwgLTEwKSB7XG4gICAgICAgIG0ueSA9IGggKyAxMDtcbiAgICAgICAgbS54ID0gTWF0aC5yYW5kb20oKSAqIHc7XG4gICAgICB9XG4gICAgICBpZiAobS54IDwgLTEwKSBtLnggPSB3ICsgMTA7XG4gICAgICBpZiAobS54ID4gdyArIDEwKSBtLnggPSAtMTA7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVTdW5saXROb2RlcygpO1xuICAgIHRoaXMucmVkcmF3U3VuYmVhbXNBbmRIYWxvcygpO1xuICAgIHRoaXMucmVkcmF3TW90ZXMoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU3VubGl0Tm9kZXMoKTogdm9pZCB7XG4gICAgY29uc3QgdW5zb2x2ZWQgPSB0aGlzLm5vZGVzLmZpbHRlcigobikgPT4gbi5zdGF0dXMgIT09ICdsb2NrZWQnKTtcbiAgICBjb25zdCBhcmMgPSB0aGlzLmN1cnJlbnRCbHVlcHJpbnQuc3VuYmVhbUFyY1JhZDtcbiAgICBjb25zdCBiZWFtMSA9IHRoaXMuc3VuYmVhbUFuZ2xlO1xuICAgIGNvbnN0IGJlYW0yID0gUGhhc2VyLk1hdGguQW5nbGUuV3JhcCh0aGlzLnN1bmJlYW1BbmdsZSArIE1hdGguUEkpO1xuXG4gICAgY29uc3Qgc2NvcmVkOiB7IG5vZGU6IEp1bmN0aW9uTm9kZTsgZGlzdDogbnVtYmVyOyBpbkNvbmU6IGJvb2xlYW4gfVtdID0gdW5zb2x2ZWQubWFwKChub2RlKSA9PiB7XG4gICAgICBjb25zdCBkMSA9IE1hdGguYWJzKFBoYXNlci5NYXRoLkFuZ2xlLldyYXAobm9kZS5hbmdsZVJhZCAtIGJlYW0xKSk7XG4gICAgICBjb25zdCBkMiA9IE1hdGguYWJzKFBoYXNlci5NYXRoLkFuZ2xlLldyYXAobm9kZS5hbmdsZVJhZCAtIGJlYW0yKSk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5taW4oZDEsIGQyKTtcbiAgICAgIHJldHVybiB7IG5vZGUsIGRpc3QsIGluQ29uZTogZGlzdCA8PSBhcmMgKiAwLjUyIH07XG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IG4gb2YgdGhpcy5ub2Rlcykge1xuICAgICAgbi5zdW5saXQgPSBmYWxzZTtcbiAgICB9XG5cbiAgICBsZXQgbGl0Q291bnQgPSAwO1xuICAgIGZvciAoY29uc3QgaXRlbSBvZiBzY29yZWQpIHtcbiAgICAgIGlmIChpdGVtLmluQ29uZSkge1xuICAgICAgICBpdGVtLm5vZGUuc3VubGl0ID0gdHJ1ZTtcbiAgICAgICAgbGl0Q291bnQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBBbHdheXMgZ3VhcmFudGVlIGF0IGxlYXN0IDIgdW5zb2x2ZWQganVuY3Rpb25zIChvciBhbGwgcmVtYWluaW5nIGlmIDw9IDIpIGFyZSBzdW5saXRcbiAgICBjb25zdCBtaW5MaXQgPSBNYXRoLm1pbigyLCB1bnNvbHZlZC5sZW5ndGgpO1xuICAgIGlmIChsaXRDb3VudCA8IG1pbkxpdCkge1xuICAgICAgc2NvcmVkLnNvcnQoKGEsIGIpID0+IGEuZGlzdCAtIGIuZGlzdCk7XG4gICAgICBmb3IgKGNvbnN0IGl0ZW0gb2Ygc2NvcmVkKSB7XG4gICAgICAgIGlmIChsaXRDb3VudCA+PSBtaW5MaXQpIGJyZWFrO1xuICAgICAgICBpZiAoIWl0ZW0ubm9kZS5zdW5saXQpIHtcbiAgICAgICAgICBpdGVtLm5vZGUuc3VubGl0ID0gdHJ1ZTtcbiAgICAgICAgICBsaXRDb3VudCsrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gS2VlcCBjdXJyZW50bHkgaW5zcGVjdGVkIG5vZGUgc3VubGl0XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWROb2RlSWQgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHNlbCA9IHRoaXMuZ2V0Tm9kZUJ5SWQodGhpcy5zZWxlY3RlZE5vZGVJZCk7XG4gICAgICBpZiAoc2VsICYmIHNlbC5zdGF0dXMgIT09ICdsb2NrZWQnKSB7XG4gICAgICAgIHNlbC5zdW5saXQgPSB0cnVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY05vZGVWaXN1YWxzKCk7XG5cbiAgICBjb25zdCBzdW5saXRJZHMgPSB0aGlzLm5vZGVzLmZpbHRlcigobikgPT4gbi5zdW5saXQpLm1hcCgobikgPT4gbi5pZCk7XG4gICAgY29uc3Qga2V5ID0gc3VubGl0SWRzLmpvaW4oJywnKTtcbiAgICBpZiAoa2V5ICE9PSB0aGlzLmxhc3RTdW5saXRLZXkpIHtcbiAgICAgIHRoaXMubGFzdFN1bmxpdEtleSA9IGtleTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblN1bmxpdENoYW5nZWQoc3VubGl0SWRzKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNOb2RlVmlzdWFscygpOiB2b2lkIHtcbiAgICBjb25zdCBwdWxzZSA9IDEgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjIpICogMC4wNTU7XG4gICAgY29uc3QgYmFzZVNjYWxlID0gTWF0aC5tYXgoMC4xNSwgTWF0aC5taW4oMC4yOCwgKHRoaXMuZG9tZVJhZGl1cyAqIDAuMjQpIC8gMjU2KSk7XG5cbiAgICB0aGlzLm5vZGVzLmZvckVhY2goKG5vZGUsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5qdW5jdGlvblNwcml0ZXNbaWR4XTtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5qdW5jdGlvbkxhYmVsc1tpZHhdO1xuICAgICAgaWYgKCFzcHJpdGUgfHwgIWxhYmVsKSByZXR1cm47XG5cbiAgICAgIGlmIChub2RlLnN0YXR1cyA9PT0gJ2xvY2tlZCcpIHtcbiAgICAgICAgc3ByaXRlLnNldEZyYW1lKDIpOyAvLyBFbWVyYWxkICYgZ29sZCBsb2NrZWQga2V5c3RvbmVcbiAgICAgICAgc3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIDAuOTYpO1xuICAgICAgICBzcHJpdGUuc2V0QWxwaGEoMSk7XG4gICAgICAgIGxhYmVsLnNldFRleHQoYCR7bm9kZS5wcm9ibGVtLnRhcmdldERlZ3JlZXN9XHUwMEIwYCk7XG4gICAgICAgIGxhYmVsLnNldENvbG9yKCcjOGVmNWM0Jyk7XG4gICAgICB9IGVsc2UgaWYgKG5vZGUuc3RhdHVzID09PSAnY3JhY2tlZCcpIHtcbiAgICAgICAgc3ByaXRlLnNldEZyYW1lKDMpOyAvLyBDcmFja2VkIHN0cmVzc2VkIGh1YlxuICAgICAgICBzcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlICogKG5vZGUuc3VubGl0ID8gcHVsc2UgOiAwLjk0KSk7XG4gICAgICAgIHNwcml0ZS5zZXRBbHBoYShub2RlLnN1bmxpdCA/IDEgOiAwLjgpO1xuICAgICAgICBsYWJlbC5zZXRUZXh0KG5vZGUuc3VubGl0ID8gJ0NSQUNLRUQnIDogYCMke25vZGUuaWQgKyAxfWApO1xuICAgICAgICBsYWJlbC5zZXRDb2xvcignI2ZmOTY5NicpO1xuICAgICAgfSBlbHNlIGlmIChub2RlLnN1bmxpdCkge1xuICAgICAgICBzcHJpdGUuc2V0RnJhbWUoMSk7IC8vIFN1bmxpdCB3YXJtIGJyYXNzIGh1YlxuICAgICAgICBzcHJpdGUuc2V0U2NhbGUoYmFzZVNjYWxlICogcHVsc2UpO1xuICAgICAgICBzcHJpdGUuc2V0QWxwaGEoMSk7XG4gICAgICAgIGxhYmVsLnNldFRleHQoYCMke25vZGUuaWQgKyAxfWApO1xuICAgICAgICBsYWJlbC5zZXRDb2xvcignI2ZmZTU5OScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc3ByaXRlLnNldEZyYW1lKDApOyAvLyBEb3JtYW50IHdyb3VnaHQtaXJvbiBodWJcbiAgICAgICAgc3ByaXRlLnNldFNjYWxlKGJhc2VTY2FsZSAqIDAuODgpO1xuICAgICAgICBzcHJpdGUuc2V0QWxwaGEoMC43NSk7XG4gICAgICAgIGxhYmVsLnNldFRleHQoYCMke25vZGUuaWQgKyAxfWApO1xuICAgICAgICBsYWJlbC5zZXRDb2xvcignIzljOGU3OCcpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdEb21lKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdsYXNzR3JhcGhpY3M7XG4gICAgY29uc3QgciA9IHRoaXMucmliR3JhcGhpY3M7XG4gICAgaWYgKCFnIHx8ICFyKSByZXR1cm47XG5cbiAgICBnLmNsZWFyKCk7XG4gICAgci5jbGVhcigpO1xuXG4gICAgY29uc3QgY3ggPSB0aGlzLmRvbWVDeDtcbiAgICBjb25zdCBjeSA9IHRoaXMuZG9tZUN5O1xuICAgIGNvbnN0IFIgPSB0aGlzLmRvbWVSYWRpdXM7XG5cbiAgICAvLyBPdXRlciBkYXJrIGNpcmN1bGFyIHN0b25lICYgbGVhZCByaW0gc2hhZG93XG4gICAgZy5maWxsU3R5bGUoMHgwYjA5MDcsIDAuOTIpO1xuICAgIGcuZmlsbENpcmNsZShjeCwgY3ksIFIgKyAxMik7XG5cbiAgICAvLyBEcmF3IHN0YWluZWQtZ2xhc3MgcGFuZXMgcGVyIHJpbmcgc2VjdG9yXG4gICAgdGhpcy5jdXJyZW50Qmx1ZXByaW50LnJpbmdzLmZvckVhY2goKHJpbmcsIHJpbmdJZHgpID0+IHtcbiAgICAgIGNvbnN0IGlubmVyUiA9IHJpbmdJZHggPT09IDAgPyBSICogMC4xNyA6IFIgKiAwLjU2O1xuICAgICAgY29uc3Qgb3V0ZXJSID0gcmluZ0lkeCA9PT0gMCAmJiB0aGlzLmN1cnJlbnRCbHVlcHJpbnQucmluZ3MubGVuZ3RoID4gMSA/IFIgKiAwLjU2IDogUjtcbiAgICAgIGNvbnN0IHNlY3RvclNwYW4gPSAoTWF0aC5QSSAqIDIpIC8gcmluZy5jb3VudDtcblxuICAgICAgY29uc3QgcmluZ05vZGVzID0gdGhpcy5ub2Rlcy5maWx0ZXIoKG4pID0+IG4ucmluZyA9PT0gcmluZ0lkeCk7XG4gICAgICByaW5nTm9kZXMuZm9yRWFjaCgobm9kZSkgPT4ge1xuICAgICAgICBjb25zdCBhMCA9IG5vZGUuYW5nbGVSYWQgLSBzZWN0b3JTcGFuIC8gMjtcbiAgICAgICAgY29uc3QgYTEgPSBub2RlLmFuZ2xlUmFkICsgc2VjdG9yU3BhbiAvIDI7XG5cbiAgICAgICAgLy8gUGFuZSBmaWxsXG4gICAgICAgIGlmIChub2RlLnN0YXR1cyA9PT0gJ2xvY2tlZCcpIHtcbiAgICAgICAgICAvLyBSYWRpYW50IHN1bmxpdCBqZXdlbC10b25lZCBzdGFpbmVkIGdsYXNzIVxuICAgICAgICAgIGcuZmlsbFN0eWxlKG5vZGUucGFuZUNvbG9yLCAwLjcyKTtcbiAgICAgICAgICB0aGlzLmZpbGxBbm51bGFyU2VjdG9yKGcsIGN4LCBjeSwgaW5uZXJSLCBvdXRlclIsIGEwLCBhMSk7XG5cbiAgICAgICAgICAvLyBJbm5lciB3YXJtIGx1bWlub3VzIGhpZ2hsaWdodCBiYW5kXG4gICAgICAgICAgZy5maWxsU3R5bGUoMHhmZmYxYzQsIDAuMjQpO1xuICAgICAgICAgIHRoaXMuZmlsbEFubnVsYXJTZWN0b3IoZywgY3gsIGN5LCBpbm5lclIgKyAob3V0ZXJSIC0gaW5uZXJSKSAqIDAuMiwgb3V0ZXJSIC0gKG91dGVyUiAtIGlubmVyUikgKiAwLjI1LCBhMCArIDAuMDYsIGExIC0gMC4wNik7XG4gICAgICAgIH0gZWxzZSBpZiAobm9kZS5zdGF0dXMgPT09ICdjcmFja2VkJykge1xuICAgICAgICAgIC8vIERpbSBzdHJlc3NlZCBhbWJlci9jcmltc29uIGdsYXNzIHdpdGggY3JhY2tzXG4gICAgICAgICAgZy5maWxsU3R5bGUoMHg0NTFhMWEsIDAuNjUpO1xuICAgICAgICAgIHRoaXMuZmlsbEFubnVsYXJTZWN0b3IoZywgY3gsIGN5LCBpbm5lclIsIG91dGVyUiwgYTAsIGExKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAvLyBGcm9zdGVkIGRhcmsgY2F0aGVkcmFsIGJsdWVwcmludCBnbGFzc1xuICAgICAgICAgIGcuZmlsbFN0eWxlKG5vZGUucGFuZUNvbG9yLCBub2RlLnN1bmxpdCA/IDAuMjIgOiAwLjA5KTtcbiAgICAgICAgICB0aGlzLmZpbGxBbm51bGFyU2VjdG9yKGcsIGN4LCBjeSwgaW5uZXJSLCBvdXRlclIsIGEwLCBhMSk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBEZWNvcmF0aXZlIGxlYWQgbGF0dGljZSBzdWItcmlicyBpbnNpZGUgZWFjaCBwYW5lXG4gICAgICAgIHIubGluZVN0eWxlKDIuMiwgMHgwOTA4MDcsIDAuODIpO1xuICAgICAgICBjb25zdCBtaWRSID0gKGlubmVyUiArIG91dGVyUikgKiAwLjU7XG4gICAgICAgIHIuYmVnaW5QYXRoKCk7XG4gICAgICAgIHIuYXJjKGN4LCBjeSwgbWlkUiwgYTAsIGExLCBmYWxzZSk7XG4gICAgICAgIHIuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIC8vIFJhZGlhbCBsZWFkIHNlcGFyYXRvciByaWJzXG4gICAgICAgIHIubGluZVN0eWxlKDYuNSwgMHgwOTA4MDcsIDEpO1xuICAgICAgICByLmJlZ2luUGF0aCgpO1xuICAgICAgICByLm1vdmVUbyhjeCArIE1hdGguY29zKGEwKSAqIGlubmVyUiwgY3kgKyBNYXRoLnNpbihhMCkgKiBpbm5lclIpO1xuICAgICAgICByLmxpbmVUbyhjeCArIE1hdGguY29zKGEwKSAqIG91dGVyUiwgY3kgKyBNYXRoLnNpbihhMCkgKiBvdXRlclIpO1xuICAgICAgICByLnN0cm9rZVBhdGgoKTtcblxuICAgICAgICByLmxpbmVTdHlsZSgxLjYsIDB4NmY2MTQ5LCAwLjU1KTtcbiAgICAgICAgci5iZWdpblBhdGgoKTtcbiAgICAgICAgci5tb3ZlVG8oY3ggKyBNYXRoLmNvcyhhMCkgKiBpbm5lclIsIGN5ICsgTWF0aC5zaW4oYTApICogaW5uZXJSKTtcbiAgICAgICAgci5saW5lVG8oY3ggKyBNYXRoLmNvcyhhMCkgKiBvdXRlclIsIGN5ICsgTWF0aC5zaW4oYTApICogb3V0ZXJSKTtcbiAgICAgICAgci5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gRHJhdyBqYWdnZWQgZ2xhc3MgY3JhY2tzIGlmIGZyYWN0dXJlZFxuICAgICAgICBpZiAobm9kZS5jcmFja2VkT25jZSAmJiBub2RlLnN0YXR1cyAhPT0gJ2xvY2tlZCcpIHtcbiAgICAgICAgICByLmxpbmVTdHlsZSgyLjIsIDB4ZmZkMmE2LCAwLjc4KTtcbiAgICAgICAgICB0aGlzLmRyYXdDcmFja0xpbmVzKHIsIG5vZGUueCwgbm9kZS55LCAob3V0ZXJSIC0gaW5uZXJSKSAqIDAuNDIsIG5vZGUuaWQpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIENvbmNlbnRyaWMgaGVhdnkgYmxhY2sgd3JvdWdodC1pcm9uIHJpbmdzIHdpdGggYW50aXF1ZSBicmFzcyB0cmltXG4gICAgY29uc3QgcmluZ1JhZGlpID1cbiAgICAgIHRoaXMuY3VycmVudEJsdWVwcmludC5yaW5ncy5sZW5ndGggPiAxXG4gICAgICAgID8gW1IgKiAwLjE3LCBSICogMC41NiwgUl1cbiAgICAgICAgOiBbUiAqIDAuMTcsIFJdO1xuXG4gICAgZm9yIChjb25zdCByYWQgb2YgcmluZ1JhZGlpKSB7XG4gICAgICByLmxpbmVTdHlsZSg4LCAweDA5MDgwNywgMSk7XG4gICAgICByLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZCk7XG4gICAgICByLmxpbmVTdHlsZSgyLCAweGQ0YTY0YywgMC42NSk7XG4gICAgICByLnN0cm9rZUNpcmNsZShjeCwgY3ksIHJhZCk7XG4gICAgfVxuXG4gICAgdGhpcy5yZWRyYXdTdW5iZWFtc0FuZEhhbG9zKCk7XG4gIH1cblxuICBwcml2YXRlIGZpbGxBbm51bGFyU2VjdG9yKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBjeDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgaW5uZXJSOiBudW1iZXIsXG4gICAgb3V0ZXJSOiBudW1iZXIsXG4gICAgYTA6IG51bWJlcixcbiAgICBhMTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gMTY7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gYTAgKyAoKGExIC0gYTApICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHggPSBjeCArIE1hdGguY29zKGEpICogb3V0ZXJSO1xuICAgICAgY29uc3QgeSA9IGN5ICsgTWF0aC5zaW4oYSkgKiBvdXRlclI7XG4gICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8oeCwgeSk7XG4gICAgICBlbHNlIGcubGluZVRvKHgsIHkpO1xuICAgIH1cbiAgICBmb3IgKGxldCBpID0gc3RlcHM7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBhID0gYTAgKyAoKGExIC0gYTApICogaSkgLyBzdGVwcztcbiAgICAgIGNvbnN0IHggPSBjeCArIE1hdGguY29zKGEpICogaW5uZXJSO1xuICAgICAgY29uc3QgeSA9IGN5ICsgTWF0aC5zaW4oYSkgKiBpbm5lclI7XG4gICAgICBnLmxpbmVUbyh4LCB5KTtcbiAgICB9XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDcmFja0xpbmVzKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIGxlbjogbnVtYmVyLFxuICAgIHNlZWQ6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDQ7IGkrKykge1xuICAgICAgY29uc3QgYmFzZUEgPSBzZWVkICogMS43ICsgaSAqIDEuNTU7XG4gICAgICBjb25zdCB4MSA9IHggKyBNYXRoLmNvcyhiYXNlQSkgKiBsZW4gKiAwLjQ1O1xuICAgICAgY29uc3QgeTEgPSB5ICsgTWF0aC5zaW4oYmFzZUEpICogbGVuICogMC40NTtcbiAgICAgIGNvbnN0IHgyID0geCArIE1hdGguY29zKGJhc2VBICsgMC4yOCkgKiBsZW4gKiAwLjk7XG4gICAgICBjb25zdCB5MiA9IHkgKyBNYXRoLnNpbihiYXNlQSArIDAuMjgpICogbGVuICogMC45O1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHgsIHkpO1xuICAgICAgZy5saW5lVG8oeDEsIHkxKTtcbiAgICAgIGcubGluZVRvKHgyLCB5Mik7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd1N1bmJlYW1zQW5kSGFsb3MoKTogdm9pZCB7XG4gICAgY29uc3Qgc2cgPSB0aGlzLnN1bmJlYW1HcmFwaGljcztcbiAgICBjb25zdCBoZyA9IHRoaXMuaGFsb0dyYXBoaWNzO1xuICAgIGlmICghc2cgfHwgIWhnKSByZXR1cm47XG5cbiAgICBzZy5jbGVhcigpO1xuICAgIGhnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBjeCA9IHRoaXMuZG9tZUN4O1xuICAgIGNvbnN0IGN5ID0gdGhpcy5kb21lQ3k7XG4gICAgY29uc3QgUiA9IHRoaXMuZG9tZVJhZGl1cyAqIDEuMDY7XG4gICAgY29uc3QgaGFsZkFyYyA9IHRoaXMuY3VycmVudEJsdWVwcmludC5zdW5iZWFtQXJjUmFkICogMC41O1xuXG4gICAgLy8gVHdvIG9wcG9zaW5nIHN3ZWVwaW5nIHdhcm0gZ29sZGVuIGNhdGhlZHJhbCBzdW5iZWFtc1xuICAgIGZvciAoY29uc3Qgb2Zmc2V0IG9mIFswLCBNYXRoLlBJXSkge1xuICAgICAgY29uc3QgYSA9IHRoaXMuc3VuYmVhbUFuZ2xlICsgb2Zmc2V0O1xuICAgICAgc2cuZmlsbFN0eWxlKDB4ZmZkMjc1LCAwLjEzKTtcbiAgICAgIHRoaXMuZmlsbEFubnVsYXJTZWN0b3Ioc2csIGN4LCBjeSwgdGhpcy5kb21lUmFkaXVzICogMC4xNCwgUiwgYSAtIGhhbGZBcmMsIGEgKyBoYWxmQXJjKTtcbiAgICAgIHNnLmZpbGxTdHlsZSgweGZmZTlhZCwgMC4wOCk7XG4gICAgICB0aGlzLmZpbGxBbm51bGFyU2VjdG9yKHNnLCBjeCwgY3ksIHRoaXMuZG9tZVJhZGl1cyAqIDAuMTQsIFIsIGEgLSBoYWxmQXJjICogMC41NSwgYSArIGhhbGZBcmMgKiAwLjU1KTtcbiAgICB9XG5cbiAgICAvLyBQdWxzaW5nIGdvbGRlbiBzZWxlY3Rpb24vc3VubGl0IGhhbG9zIG9uIGFjdGl2ZSBqdW5jdGlvbnNcbiAgICBjb25zdCBwdWxzZSA9IDAuNjUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNC41KTtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5ub2Rlcykge1xuICAgICAgaWYgKG5vZGUuc3RhdHVzID09PSAnbG9ja2VkJykgY29udGludWU7XG4gICAgICBpZiAobm9kZS5pZCA9PT0gdGhpcy5zZWxlY3RlZE5vZGVJZCkge1xuICAgICAgICBoZy5saW5lU3R5bGUoMy41LCAweGZmZTlhMywgMC45NSk7XG4gICAgICAgIGhnLnN0cm9rZUNpcmNsZShub2RlLngsIG5vZGUueSwgdGhpcy5kb21lUmFkaXVzICogMC4xNDUpO1xuICAgICAgICBoZy5maWxsU3R5bGUoMHhmZmM5NWMsIDAuMjIpO1xuICAgICAgICBoZy5maWxsQ2lyY2xlKG5vZGUueCwgbm9kZS55LCB0aGlzLmRvbWVSYWRpdXMgKiAwLjEzKTtcbiAgICAgIH0gZWxzZSBpZiAobm9kZS5zdW5saXQpIHtcbiAgICAgICAgaGcuZmlsbFN0eWxlKDB4ZmZjOTVjLCAwLjE2ICogcHVsc2UpO1xuICAgICAgICBoZy5maWxsQ2lyY2xlKG5vZGUueCwgbm9kZS55LCB0aGlzLmRvbWVSYWRpdXMgKiAwLjEzNSk7XG4gICAgICAgIGhnLmxpbmVTdHlsZSgyLCAweGZmZTA4YSwgMC42NSAqIHB1bHNlKTtcbiAgICAgICAgaGcuc3Ryb2tlQ2lyY2xlKG5vZGUueCwgbm9kZS55LCB0aGlzLmRvbWVSYWRpdXMgKiAoMC4xMTUgKyAwLjAxNSAqIHB1bHNlKSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdNb3RlcygpOiB2b2lkIHtcbiAgICBjb25zdCBtZyA9IHRoaXMubW90ZUdyYXBoaWNzO1xuICAgIGlmICghbWcpIHJldHVybjtcbiAgICBtZy5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgY29uc3QgdHdpbmtsZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMiArIG0ucGhhc2UpO1xuICAgICAgbWcuZmlsbFN0eWxlKDB4ZmZlN2E4LCBtLmFscGhhICogdHdpbmtsZSk7XG4gICAgICBtZy5maWxsQ2lyY2xlKG0ueCwgbS55LCBtLnIpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQW5nbGVQcm9ibGVtLCBBbmdsZVJ1bGUsIExpbmVhckV4cHIgfSBmcm9tICcuLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGZvcm1hdExpbmVhckV4cHIoY29lZmY6IG51bWJlciwgY29uc3RhbnQ6IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChjb2VmZiA9PT0gMCkge1xuICAgIHJldHVybiBgJHtjb25zdGFudH1cdTAwQjBgO1xuICB9XG4gIGNvbnN0IHhQYXJ0ID0gY29lZmYgPT09IDEgPyAneCcgOiBgJHtjb2VmZn14YDtcbiAgaWYgKGNvbnN0YW50ID09PSAwKSB7XG4gICAgcmV0dXJuIGAke3hQYXJ0fVx1MDBCMGA7XG4gIH1cbiAgaWYgKGNvbnN0YW50ID4gMCkge1xuICAgIHJldHVybiBgJHt4UGFydH0gKyAke2NvbnN0YW50fVx1MDBCMGA7XG4gIH1cbiAgcmV0dXJuIGAke3hQYXJ0fSAtICR7TWF0aC5hYnMoY29uc3RhbnQpfVx1MDBCMGA7XG59XG5cbmZ1bmN0aW9uIG1ha2VFeHByKGNvZWZmOiBudW1iZXIsIGNvbnN0YW50OiBudW1iZXIpOiBMaW5lYXJFeHByIHtcbiAgcmV0dXJuIHtcbiAgICBjb2VmZixcbiAgICBjb25zdGFudCxcbiAgICB0ZXh0OiBmb3JtYXRMaW5lYXJFeHByKGNvZWZmLCBjb25zdGFudCksXG4gIH07XG59XG5cbmZ1bmN0aW9uIGV4cHJCYXJlKGU6IExpbmVhckV4cHIpOiBzdHJpbmcge1xuICByZXR1cm4gZS50ZXh0LnJlcGxhY2UoL1x1MDBCMC9nLCAnJyk7XG59XG5cbmZ1bmN0aW9uIHBpY2s8VD4oYXJyOiByZWFkb25seSBUW10sIHJuZzogKCkgPT4gbnVtYmVyKTogVCB7XG4gIHJldHVybiBhcnJbTWF0aC5mbG9vcihybmcoKSAqIGFyci5sZW5ndGgpXTtcbn1cblxuZnVuY3Rpb24gcmFuZEludChtaW46IG51bWJlciwgbWF4OiBudW1iZXIsIHJuZzogKCkgPT4gbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIG1pbiArIE1hdGguZmxvb3Iocm5nKCkgKiAobWF4IC0gbWluICsgMSkpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlU2VlZGVkUm5nKHNlZWQ6IG51bWJlcik6ICgpID0+IG51bWJlciB7XG4gIGxldCBzID0gc2VlZCA+Pj4gMDtcbiAgcmV0dXJuICgpID0+IHtcbiAgICBzID0gKHMgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgcmV0dXJuIHMgLyA0Mjk0OTY3Mjk2O1xuICB9O1xufVxuXG4vKipcbiAqIEdlbmVyYXRlcyBhIEdyYWRlIDcgYWxnZWJyYWljIGFuZ2xlLXBhaXIgcHJvYmxlbSB3aXRoIGd1YXJhbnRlZWQ6XG4gKiAtIENsZWFuIHBvc2l0aXZlIGludGVnZXIgc29sdXRpb24geFxuICogLSBSZWFsaXN0aWMgcG9zaXRpdmUgaW50ZWdlciBhbmdsZSBtZWFzdXJlcyAoMTVcdTAwQjAuLjE2NVx1MDBCMCwgb3IgMTVcdTAwQjAuLjc1XHUwMEIwIGZvciBjb21wbGVtZW50YXJ5KVxuICogLSBDbGVhbiBodW1hbi1mcmllbmRseSBjb2VmZmljaWVudHMgYW5kIGNvbnN0YW50c1xuICovXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVBbmdsZVByb2JsZW0oXG4gIHJ1bGU6IEFuZ2xlUnVsZSxcbiAgZGlmZmljdWx0eTogMSB8IDIgfCAzIHwgNCxcbiAgcm5nOiAoKSA9PiBudW1iZXIgPSBNYXRoLnJhbmRvbVxuKTogQW5nbGVQcm9ibGVtIHtcbiAgZm9yIChsZXQgYXR0ZW1wdCA9IDA7IGF0dGVtcHQgPCA4MDsgYXR0ZW1wdCsrKSB7XG4gICAgY29uc3QgY2FuZGlkYXRlID0gdHJ5R2VuZXJhdGUocnVsZSwgZGlmZmljdWx0eSwgcm5nKTtcbiAgICBpZiAoY2FuZGlkYXRlKSByZXR1cm4gY2FuZGlkYXRlO1xuICB9XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBmYWxsYmFjayBndWFyYW50ZWVkIHZhbGlkXG4gIGlmIChydWxlID09PSAndmVydGljYWwnKSB7XG4gICAgcmV0dXJuIGJ1aWxkUHJvYmxlbSgndmVydGljYWwnLCBudWxsLCBtYWtlRXhwcigzLCAxNSksIG1ha2VFeHByKDIsIDQwKSwgMjUsIDkwLCA5MCwgJ0EnKTtcbiAgfVxuICBpZiAocnVsZSA9PT0gJ2NvbXBsZW1lbnRhcnknKSB7XG4gICAgcmV0dXJuIGJ1aWxkUHJvYmxlbSgnY29tcGxlbWVudGFyeScsIDkwLCBtYWtlRXhwcigzLCA1KSwgbWFrZUV4cHIoMiwgMTApLCAxNSwgNTAsIDQwLCAnQScpO1xuICB9XG4gIGlmIChydWxlID09PSAnYWRqYWNlbnQnKSB7XG4gICAgcmV0dXJuIGJ1aWxkUHJvYmxlbSgnYWRqYWNlbnQnLCAxMjAsIG1ha2VFeHByKDMsIDEwKSwgbWFrZUV4cHIoMiwgMTApLCAyMCwgNzAsIDUwLCAnQScpO1xuICB9XG4gIHJldHVybiBidWlsZFByb2JsZW0oJ3N1cHBsZW1lbnRhcnknLCAxODAsIG1ha2VFeHByKDMsIDE1KSwgbWFrZUV4cHIoMiwgLTEwKSwgMzUsIDEyMCwgNjAsICdBJyk7XG59XG5cbmZ1bmN0aW9uIHRyeUdlbmVyYXRlKFxuICBydWxlOiBBbmdsZVJ1bGUsXG4gIGRpZmZpY3VsdHk6IDEgfCAyIHwgMyB8IDQsXG4gIHJuZzogKCkgPT4gbnVtYmVyXG4pOiBBbmdsZVByb2JsZW0gfCBudWxsIHtcbiAgY29uc3QgdHdvU2lkZWQgPSBkaWZmaWN1bHR5ID49IDIgfHwgcm5nKCkgPCAwLjU1O1xuXG4gIGlmIChydWxlID09PSAndmVydGljYWwnKSB7XG4gICAgY29uc3QgeCA9IHJhbmRJbnQoNSwgZGlmZmljdWx0eSA+PSAzID8gMjggOiAyMCwgcm5nKTtcbiAgICBjb25zdCBhbmdsZSA9IHJhbmRJbnQoMzIsIDE0Miwgcm5nKTtcbiAgICBjb25zdCBhQ29lZmYgPSByYW5kSW50KDIsIGRpZmZpY3VsdHkgPj0gMyA/IDYgOiA0LCBybmcpO1xuICAgIGNvbnN0IGFDb25zdCA9IGFuZ2xlIC0gYUNvZWZmICogeDtcbiAgICBpZiAoTWF0aC5hYnMoYUNvbnN0KSA+IDQ1KSByZXR1cm4gbnVsbDtcblxuICAgIGxldCBiQ29lZmYgPSAwO1xuICAgIGxldCBiQ29uc3QgPSBhbmdsZTtcbiAgICBpZiAodHdvU2lkZWQpIHtcbiAgICAgIGNvbnN0IGRpZmZzID0gZGlmZmljdWx0eSA+PSAzID8gWzEsIDIsIDNdIDogWzEsIDJdO1xuICAgICAgY29uc3QgZGVsdGEgPSBwaWNrKGRpZmZzLCBybmcpICogKHJuZygpIDwgMC41ID8gMSA6IC0xKTtcbiAgICAgIGJDb2VmZiA9IGFDb2VmZiArIGRlbHRhO1xuICAgICAgaWYgKGJDb2VmZiA8IDEgfHwgYkNvZWZmID4gNyB8fCBiQ29lZmYgPT09IGFDb2VmZikgcmV0dXJuIG51bGw7XG4gICAgICBiQ29uc3QgPSBhbmdsZSAtIGJDb2VmZiAqIHg7XG4gICAgICBpZiAoTWF0aC5hYnMoYkNvbnN0KSA+IDUwKSByZXR1cm4gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCB0YXJnZXRTbG90OiAnQScgfCAnQicgPSBybmcoKSA8IDAuNTUgPyAnQScgOiAnQic7XG4gICAgcmV0dXJuIGJ1aWxkUHJvYmxlbShcbiAgICAgICd2ZXJ0aWNhbCcsXG4gICAgICBudWxsLFxuICAgICAgbWFrZUV4cHIoYUNvZWZmLCBhQ29uc3QpLFxuICAgICAgbWFrZUV4cHIoYkNvZWZmLCBiQ29uc3QpLFxuICAgICAgeCxcbiAgICAgIGFuZ2xlLFxuICAgICAgYW5nbGUsXG4gICAgICB0YXJnZXRTbG90XG4gICAgKTtcbiAgfVxuXG4gIC8vIFN1bS1iYXNlZCBydWxlczogY29tcGxlbWVudGFyeSAoOTApLCBzdXBwbGVtZW50YXJ5ICgxODApLCBhZGphY2VudCAoVClcbiAgY29uc3QgdG90YWwgPVxuICAgIHJ1bGUgPT09ICdjb21wbGVtZW50YXJ5J1xuICAgICAgPyA5MFxuICAgICAgOiBydWxlID09PSAnc3VwcGxlbWVudGFyeSdcbiAgICAgICAgPyAxODBcbiAgICAgICAgOiBwaWNrKFsxMTAsIDEyMCwgMTI1LCAxMzAsIDEzNSwgMTQwLCAxNTAsIDE2MF0sIHJuZyk7XG5cbiAgY29uc3QgbWluQW5nbGUgPSBydWxlID09PSAnY29tcGxlbWVudGFyeScgPyAxOCA6IDI1O1xuICBjb25zdCBtYXhBbmdsZSA9IHRvdGFsIC0gbWluQW5nbGU7XG4gIGNvbnN0IGFuZ2xlQSA9IHJhbmRJbnQobWluQW5nbGUsIG1heEFuZ2xlLCBybmcpO1xuICBjb25zdCBhbmdsZUIgPSB0b3RhbCAtIGFuZ2xlQTtcblxuICAvLyBBdm9pZCB0cml2aWFsIDQ1LzQ1IG9yIDkwLzkwIHRvbyBvZnRlbiBzbyBkaWFncmFtcyBsb29rIGFzeW1tZXRyaWMgYW5kIGluZm9ybWF0aXZlXG4gIGlmIChNYXRoLmFicyhhbmdsZUEgLSBhbmdsZUIpIDwgOCkgcmV0dXJuIG51bGw7XG5cbiAgY29uc3QgeCA9IHJhbmRJbnQoNCwgZGlmZmljdWx0eSA+PSAzID8gMjYgOiAxOCwgcm5nKTtcbiAgY29uc3QgYUNvZWZmID0gcmFuZEludCgxLCBkaWZmaWN1bHR5ID49IDMgPyA1IDogMywgcm5nKTtcbiAgY29uc3QgYUNvbnN0ID0gYW5nbGVBIC0gYUNvZWZmICogeDtcbiAgaWYgKE1hdGguYWJzKGFDb25zdCkgPiA0MCkgcmV0dXJuIG51bGw7XG5cbiAgbGV0IGJDb2VmZiA9IDA7XG4gIGxldCBiQ29uc3QgPSBhbmdsZUI7XG4gIGlmICh0d29TaWRlZCkge1xuICAgIGJDb2VmZiA9IHJhbmRJbnQoMSwgZGlmZmljdWx0eSA+PSAzID8gNSA6IDMsIHJuZyk7XG4gICAgYkNvbnN0ID0gYW5nbGVCIC0gYkNvZWZmICogeDtcbiAgICBpZiAoTWF0aC5hYnMoYkNvbnN0KSA+IDQwKSByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIC8vIEVuc3VyZSBjb21iaW5lZCBjb2VmZmljaWVudCBpc24ndCBhYnN1cmQgYW5kIGNvbnN0YW50cyBhcmUgY2xlYW5cbiAgaWYgKGFDb2VmZiA9PT0gMCAmJiBiQ29lZmYgPT09IDApIHJldHVybiBudWxsO1xuICBpZiAoYUNvZWZmID09PSAxICYmIGFDb25zdCA9PT0gMCAmJiBiQ29lZmYgPT09IDApIHJldHVybiBudWxsOyAvLyBUb28gdHJpdmlhbCAoeCArIDUwID0gOTApXG5cbiAgY29uc3QgdGFyZ2V0U2xvdDogJ0EnIHwgJ0InID0gYkNvZWZmID4gMCAmJiBybmcoKSA8IDAuNDUgPyAnQicgOiAnQSc7XG4gIHJldHVybiBidWlsZFByb2JsZW0oXG4gICAgcnVsZSxcbiAgICB0b3RhbCxcbiAgICBtYWtlRXhwcihhQ29lZmYsIGFDb25zdCksXG4gICAgbWFrZUV4cHIoYkNvZWZmLCBiQ29uc3QpLFxuICAgIHgsXG4gICAgYW5nbGVBLFxuICAgIGFuZ2xlQixcbiAgICB0YXJnZXRTbG90XG4gICk7XG59XG5cbmZ1bmN0aW9uIGJ1aWxkUHJvYmxlbShcbiAgcnVsZTogQW5nbGVSdWxlLFxuICB0b3RhbERlZ3JlZXM6IG51bWJlciB8IG51bGwsXG4gIGV4cHJBOiBMaW5lYXJFeHByLFxuICBleHByQjogTGluZWFyRXhwcixcbiAgeFNvbHV0aW9uOiBudW1iZXIsXG4gIGFuZ2xlQTogbnVtYmVyLFxuICBhbmdsZUI6IG51bWJlcixcbiAgdGFyZ2V0U2xvdDogJ0EnIHwgJ0InXG4pOiBBbmdsZVByb2JsZW0ge1xuICBjb25zdCBhU3RyID0gZXhwckJhcmUoZXhwckEpO1xuICBjb25zdCBiU3RyID0gZXhwckJhcmUoZXhwckIpO1xuICBsZXQgZXF1YXRpb25UZXh0ID0gJyc7XG4gIGxldCBoaW50VGV4dCA9ICcnO1xuXG4gIGlmIChydWxlID09PSAndmVydGljYWwnKSB7XG4gICAgZXF1YXRpb25UZXh0ID0gYCR7YVN0cn0gPSAke2JTdHJ9YDtcbiAgICBoaW50VGV4dCA9ICdPcHBvc2l0ZSBhbmdsZXMgYWNyb3NzIGludGVyc2VjdGluZyByaWJzIGFyZSB2ZXJ0aWNhbCBhbmQgZXF1YWwgKEEgPSBCKS4nO1xuICB9IGVsc2UgaWYgKHJ1bGUgPT09ICdjb21wbGVtZW50YXJ5Jykge1xuICAgIGVxdWF0aW9uVGV4dCA9IGAoJHthU3RyfSkgKyAoJHtiU3RyfSkgPSA5MGA7XG4gICAgaGludFRleHQgPSAnVGhlIHNxdWFyZSBjb3JuZXIgbWFya3MgYSA5MFx1MDBCMCByaWdodCBhbmdsZSBcdTIwMTQgdGhlc2UgY29tcGxlbWVudGFyeSBhbmdsZXMgc3VtIHRvIDkwXHUwMEIwLic7XG4gIH0gZWxzZSBpZiAocnVsZSA9PT0gJ3N1cHBsZW1lbnRhcnknKSB7XG4gICAgZXF1YXRpb25UZXh0ID0gYCgke2FTdHJ9KSArICgke2JTdHJ9KSA9IDE4MGA7XG4gICAgaGludFRleHQgPSAnVGhlc2UgYW5nbGVzIHNpdCBvbiBhIHN0cmFpZ2h0IHN0ZWVsIHJpYiBcdTIwMTQgc3VwcGxlbWVudGFyeSBhbmdsZXMgc3VtIHRvIDE4MFx1MDBCMC4nO1xuICB9IGVsc2Uge1xuICAgIGVxdWF0aW9uVGV4dCA9IGAoJHthU3RyfSkgKyAoJHtiU3RyfSkgPSAke3RvdGFsRGVncmVlc31gO1xuICAgIGhpbnRUZXh0ID0gYEJvdGggYWRqYWNlbnQgYW5nbGVzIHNpdCBpbnNpZGUgdGhlIG1hcmtlZCAke3RvdGFsRGVncmVlc31cdTAwQjAgc3BhbiBcdTIwMTQgdGhleSBzdW0gdG8gJHt0b3RhbERlZ3JlZXN9XHUwMEIwLmA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHJ1bGUsXG4gICAgdG90YWxEZWdyZWVzLFxuICAgIGV4cHJBLFxuICAgIGV4cHJCLFxuICAgIHhTb2x1dGlvbixcbiAgICBhbmdsZUEsXG4gICAgYW5nbGVCLFxuICAgIHRhcmdldFNsb3QsXG4gICAgdGFyZ2V0RGVncmVlczogdGFyZ2V0U2xvdCA9PT0gJ0EnID8gYW5nbGVBIDogYW5nbGVCLFxuICAgIGVxdWF0aW9uVGV4dCxcbiAgICBoaW50VGV4dCxcbiAgfTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZE1hbmFnZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3N1bmxpdF9hbmdsZV9pbnRlcmxvY2tfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2NhdGhlZHJhbF9iZ20ubXAzJyxcbiAgICAgIHNlbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfcmliX3NlbGVjdC53YXYnLFxuICAgICAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfZGlhbF90aWNrLndhdicsXG4gICAgICBsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYW5lX2xvY2sud2F2JyxcbiAgICAgIGNyYWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9nbGFzc19jcmFjay53YXYnLFxuICAgICAgZmxhcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2dvbGRlbl9mbGFyZS53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VpX2NsaWNrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNzAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIHBsYXlTZWxlY3QoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzZWxlY3QnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlEaWFsVGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpY2snLCB7IHZvbHVtZTogMC40Miwgaml0dGVyOiAwLjA1LCBtaW5HYXBNczogMzIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVBhbmVMb2NrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbG9jaycsIHsgdm9sdW1lOiAwLjg1LCBqaXR0ZXI6IDAuMDIgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUdsYXNzQ3JhY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjcmFjaycsIHsgdm9sdW1lOiAwLjgyLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUdvbGRlbkZsYXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmxhcmUnLCB7IHZvbHVtZTogMC44OCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VWlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBbmdsZVByb2JsZW0gfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IERFRyA9IE1hdGguUEkgLyAxODA7XG5cbmZ1bmN0aW9uIHBvbGFyKGN4OiBudW1iZXIsIGN5OiBudW1iZXIsIHI6IG51bWJlciwgYW5nbGVEZWc6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gIC8vIFNWRyBhbmdsZTogMFx1MDBCMCA9IHJpZ2h0LCBjb3VudGVyLWNsb2Nrd2lzZSB1cHdhcmQgKHN0YW5kYXJkIG1hdGggcHJvdHJhY3RvciBvcmllbnRhdGlvbilcbiAgY29uc3QgcmFkID0gLWFuZ2xlRGVnICogREVHO1xuICByZXR1cm4ge1xuICAgIHg6IGN4ICsgciAqIE1hdGguY29zKHJhZCksXG4gICAgeTogY3kgKyByICogTWF0aC5zaW4ocmFkKSxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYXJjUGF0aChjeDogbnVtYmVyLCBjeTogbnVtYmVyLCByOiBudW1iZXIsIHN0YXJ0RGVnOiBudW1iZXIsIGVuZERlZzogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcDEgPSBwb2xhcihjeCwgY3ksIHIsIHN0YXJ0RGVnKTtcbiAgY29uc3QgcDIgPSBwb2xhcihjeCwgY3ksIHIsIGVuZERlZyk7XG4gIGNvbnN0IGRlbHRhID0gTWF0aC5hYnMoZW5kRGVnIC0gc3RhcnREZWcpO1xuICBjb25zdCBsYXJnZUFyYyA9IGRlbHRhID4gMTgwID8gMSA6IDA7XG4gIC8vIENvdW50ZXItY2xvY2t3aXNlIGluIG1hdGggY29vcmRzIGNvcnJlc3BvbmRzIHRvIHN3ZWVwLWZsYWcgPSAwIGluIFNWRyAoeSBkb3duKVxuICBjb25zdCBzd2VlcCA9IGVuZERlZyA+IHN0YXJ0RGVnID8gMCA6IDE7XG4gIHJldHVybiBgTSAke3AxLngudG9GaXhlZCgxKX0gJHtwMS55LnRvRml4ZWQoMSl9IEEgJHtyfSAke3J9IDAgJHtsYXJnZUFyY30gJHtzd2VlcH0gJHtwMi54LnRvRml4ZWQoMSl9ICR7cDIueS50b0ZpeGVkKDEpfWA7XG59XG5cbmZ1bmN0aW9uIHdlZGdlUGF0aChjeDogbnVtYmVyLCBjeTogbnVtYmVyLCByOiBudW1iZXIsIHN0YXJ0RGVnOiBudW1iZXIsIGVuZERlZzogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgcDEgPSBwb2xhcihjeCwgY3ksIHIsIHN0YXJ0RGVnKTtcbiAgY29uc3QgcDIgPSBwb2xhcihjeCwgY3ksIHIsIGVuZERlZyk7XG4gIGNvbnN0IGRlbHRhID0gTWF0aC5hYnMoZW5kRGVnIC0gc3RhcnREZWcpO1xuICBjb25zdCBsYXJnZUFyYyA9IGRlbHRhID4gMTgwID8gMSA6IDA7XG4gIGNvbnN0IHN3ZWVwID0gZW5kRGVnID4gc3RhcnREZWcgPyAwIDogMTtcbiAgcmV0dXJuIGBNICR7Y3h9ICR7Y3l9IEwgJHtwMS54LnRvRml4ZWQoMSl9ICR7cDEueS50b0ZpeGVkKDEpfSBBICR7cn0gJHtyfSAwICR7bGFyZ2VBcmN9ICR7c3dlZXB9ICR7cDIueC50b0ZpeGVkKDEpfSAke3AyLnkudG9GaXhlZCgxKX0gWmA7XG59XG5cbmZ1bmN0aW9uIGxhYmVsQmFkZ2UoXG4gIHg6IG51bWJlcixcbiAgeTogbnVtYmVyLFxuICB0ZXh0OiBzdHJpbmcsXG4gIGlzVGFyZ2V0OiBib29sZWFuLFxuICBhY2NlbnRIZXg6IHN0cmluZ1xuKTogc3RyaW5nIHtcbiAgY29uc3QgdyA9IE1hdGgubWF4KDY2LCB0ZXh0Lmxlbmd0aCAqIDkuMiArIDE2KTtcbiAgY29uc3QgaCA9IDI0O1xuICBjb25zdCByeCA9IHggLSB3IC8gMjtcbiAgY29uc3QgcnkgPSB5IC0gaCAvIDI7XG4gIGNvbnN0IHN0cm9rZSA9IGlzVGFyZ2V0ID8gJyNmZmQ5N2QnIDogYWNjZW50SGV4O1xuICBjb25zdCBmaWxsID0gaXNUYXJnZXQgPyAncmdiYSg1NCwgMzcsIDEyLCAwLjk2KScgOiAncmdiYSgxOCwgMTUsIDEyLCAwLjkyKSc7XG4gIGNvbnN0IHRleHRDb2xvciA9IGlzVGFyZ2V0ID8gJyNmZmU4YTMnIDogJyNmNWU4Y2MnO1xuICByZXR1cm4gYFxuICAgIDxnPlxuICAgICAgPHJlY3QgeD1cIiR7cngudG9GaXhlZCgxKX1cIiB5PVwiJHtyeS50b0ZpeGVkKDEpfVwiIHdpZHRoPVwiJHt3LnRvRml4ZWQoMSl9XCIgaGVpZ2h0PVwiJHtofVwiIHJ4PVwiNlwiXG4gICAgICAgICAgICBmaWxsPVwiJHtmaWxsfVwiIHN0cm9rZT1cIiR7c3Ryb2tlfVwiIHN0cm9rZS13aWR0aD1cIiR7aXNUYXJnZXQgPyAyIDogMS4zfVwiIC8+XG4gICAgICA8dGV4dCB4PVwiJHt4LnRvRml4ZWQoMSl9XCIgeT1cIiR7KHkgKyA0LjUpLnRvRml4ZWQoMSl9XCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIlxuICAgICAgICAgICAgZm9udC1mYW1pbHk9XCJTcGFjZU1vbm8sIG1vbm9zcGFjZVwiIGZvbnQtc2l6ZT1cIjEyLjVcIiBmb250LXdlaWdodD1cIjcwMFwiIGZpbGw9XCIke3RleHRDb2xvcn1cIj4ke3RleHR9PC90ZXh0PlxuICAgIDwvZz5cbiAgYDtcbn1cblxuLyoqXG4gKiBSZW5kZXJzIGEgY3Jpc3AsIHRydWUtdG8tc2NhbGUgU1ZHIGFyY2hpdGVjdHVyYWwgZGlhZ3JhbSBvZiB0aGUgc3RlZWwgcmliIGp1bmN0aW9uLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVuZGVySnVuY3Rpb25EaWFncmFtKFxuICBzdmc6IFNWR1NWR0VsZW1lbnQsXG4gIHByb2JsZW06IEFuZ2xlUHJvYmxlbSxcbiAgcGFuZUNvbG9ySGV4OiBzdHJpbmcsXG4gIHBhbmVBY2NlbnRIZXg6IHN0cmluZ1xuKTogdm9pZCB7XG4gIGNvbnN0IFcgPSAzNjA7XG4gIGNvbnN0IEggPSAxNzU7XG4gIGNvbnN0IHRhcmdldElzQSA9IHByb2JsZW0udGFyZ2V0U2xvdCA9PT0gJ0EnO1xuXG4gIGxldCBjb250ZW50ID0gYFxuICAgIDxkZWZzPlxuICAgICAgPHJhZGlhbEdyYWRpZW50IGlkPVwiZGlhZy1nbG93XCIgY3g9XCI1MCVcIiBjeT1cIjU1JVwiIHI9XCI1NSVcIj5cbiAgICAgICAgPHN0b3Agb2Zmc2V0PVwiMCVcIiBzdG9wLWNvbG9yPVwiJHtwYW5lQ29sb3JIZXh9XCIgc3RvcC1vcGFjaXR5PVwiMC4yOFwiIC8+XG4gICAgICAgIDxzdG9wIG9mZnNldD1cIjEwMCVcIiBzdG9wLWNvbG9yPVwiIzBmMGMwOVwiIHN0b3Atb3BhY2l0eT1cIjBcIiAvPlxuICAgICAgPC9yYWRpYWxHcmFkaWVudD5cbiAgICAgIDxmaWx0ZXIgaWQ9XCJhbWJlci1ibG9vbVwiIHg9XCItMzAlXCIgeT1cIi0zMCVcIiB3aWR0aD1cIjE2MCVcIiBoZWlnaHQ9XCIxNjAlXCI+XG4gICAgICAgIDxmZUdhdXNzaWFuQmx1ciBzdGREZXZpYXRpb249XCIyLjVcIiByZXN1bHQ9XCJiXCIgLz5cbiAgICAgICAgPGZlTWVyZ2U+PGZlTWVyZ2VOb2RlIGluPVwiYlwiLz48ZmVNZXJnZU5vZGUgaW49XCJTb3VyY2VHcmFwaGljXCIvPjwvZmVNZXJnZT5cbiAgICAgIDwvZmlsdGVyPlxuICAgIDwvZGVmcz5cbiAgICA8cmVjdCB4PVwiMFwiIHk9XCIwXCIgd2lkdGg9XCIke1d9XCIgaGVpZ2h0PVwiJHtIfVwiIGZpbGw9XCJ1cmwoI2RpYWctZ2xvdylcIiAvPlxuICBgO1xuXG4gIGlmIChwcm9ibGVtLnJ1bGUgPT09ICd2ZXJ0aWNhbCcpIHtcbiAgICBjb25zdCBjeCA9IDE4MDtcbiAgICBjb25zdCBjeSA9IDkyO1xuICAgIGNvbnN0IHJheUxlbiA9IDg0O1xuICAgIC8vIFR3byBpbnRlcnNlY3Rpbmcgc3RyYWlnaHQgc3RlZWwgcmlicyBjZW50ZXJlZCBhdCAoY3gsIGN5KVxuICAgIC8vIEFuZ2xlIEEgc2l0cyBvbiB0aGUgcmlnaHQvbGVmdCBvcHBvc2l0ZSBwYWlyLCBjZW50ZXJlZCBhcm91bmQgMFx1MDBCMCBhbmQgMTgwXHUwMEIwXG4gICAgY29uc3QgaGFsZiA9IE1hdGgubWF4KDI0LCBNYXRoLm1pbig2NCwgcHJvYmxlbS5hbmdsZUEgLyAyKSk7XG4gICAgY29uc3QgYVN0YXJ0ID0gLWhhbGY7XG4gICAgY29uc3QgYUVuZCA9IGhhbGY7XG4gICAgY29uc3QgYlN0YXJ0ID0gMTgwIC0gaGFsZjtcbiAgICBjb25zdCBiRW5kID0gMTgwICsgaGFsZjtcblxuICAgIC8vIFRyYW5zbHVjZW50IGdsYXNzIHNlY3RvcnNcbiAgICBjb250ZW50ICs9IGA8cGF0aCBkPVwiJHt3ZWRnZVBhdGgoY3gsIGN5LCA1OCwgYVN0YXJ0LCBhRW5kKX1cIiBmaWxsPVwiJHt0YXJnZXRJc0EgPyAnI2Y1YTYyMycgOiBwYW5lQ29sb3JIZXh9XCIgZmlsbC1vcGFjaXR5PVwiJHt0YXJnZXRJc0EgPyAwLjM0IDogMC4yMn1cIiAvPmA7XG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIiR7d2VkZ2VQYXRoKGN4LCBjeSwgNTgsIGJTdGFydCwgYkVuZCl9XCIgZmlsbD1cIiR7IXRhcmdldElzQSA/ICcjZjVhNjIzJyA6IHBhbmVDb2xvckhleH1cIiBmaWxsLW9wYWNpdHk9XCIkeyF0YXJnZXRJc0EgPyAwLjM0IDogMC4yMn1cIiAvPmA7XG5cbiAgICAvLyBEb3VibGUgb3Bwb3NpdGUgYXJjc1xuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke2FyY1BhdGgoY3gsIGN5LCAzNCwgYVN0YXJ0LCBhRW5kKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiR7dGFyZ2V0SXNBID8gJyNmZmQ5N2QnIDogcGFuZUFjY2VudEhleH1cIiBzdHJva2Utd2lkdGg9XCIke3RhcmdldElzQSA/IDMgOiAyfVwiIC8+YDtcbiAgICBjb250ZW50ICs9IGA8cGF0aCBkPVwiJHthcmNQYXRoKGN4LCBjeSwgMzksIGFTdGFydCwgYUVuZCl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIke3RhcmdldElzQSA/ICcjZmZkOTdkJyA6IHBhbmVBY2NlbnRIZXh9XCIgc3Ryb2tlLXdpZHRoPVwiMS4zXCIgc3Ryb2tlLW9wYWNpdHk9XCIwLjdcIiAvPmA7XG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIiR7YXJjUGF0aChjeCwgY3ksIDM0LCBiU3RhcnQsIGJFbmQpfVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiJHshdGFyZ2V0SXNBID8gJyNmZmQ5N2QnIDogcGFuZUFjY2VudEhleH1cIiBzdHJva2Utd2lkdGg9XCIkeyF0YXJnZXRJc0EgPyAzIDogMn1cIiAvPmA7XG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIiR7YXJjUGF0aChjeCwgY3ksIDM5LCBiU3RhcnQsIGJFbmQpfVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiJHshdGFyZ2V0SXNBID8gJyNmZmQ5N2QnIDogcGFuZUFjY2VudEhleH1cIiBzdHJva2Utd2lkdGg9XCIxLjNcIiBzdHJva2Utb3BhY2l0eT1cIjAuN1wiIC8+YDtcblxuICAgIC8vIFR3byBzdHJhaWdodCBpbnRlcnNlY3RpbmcgYmxhY2sgc3RlZWwgcmlic1xuICAgIGNvbnN0IHAxYSA9IHBvbGFyKGN4LCBjeSwgcmF5TGVuLCBhU3RhcnQpO1xuICAgIGNvbnN0IHAxYiA9IHBvbGFyKGN4LCBjeSwgcmF5TGVuLCBhU3RhcnQgKyAxODApO1xuICAgIGNvbnN0IHAyYSA9IHBvbGFyKGN4LCBjeSwgcmF5TGVuLCBhRW5kKTtcbiAgICBjb25zdCBwMmIgPSBwb2xhcihjeCwgY3ksIHJheUxlbiwgYUVuZCArIDE4MCk7XG5cbiAgICBjb250ZW50ICs9IGBcbiAgICAgIDxsaW5lIHgxPVwiJHtwMWEueC50b0ZpeGVkKDEpfVwiIHkxPVwiJHtwMWEueS50b0ZpeGVkKDEpfVwiIHgyPVwiJHtwMWIueC50b0ZpeGVkKDEpfVwiIHkyPVwiJHtwMWIueS50b0ZpeGVkKDEpfVwiIHN0cm9rZT1cIiMwOTA4MDdcIiBzdHJva2Utd2lkdGg9XCI3XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8bGluZSB4MT1cIiR7cDFhLngudG9GaXhlZCgxKX1cIiB5MT1cIiR7cDFhLnkudG9GaXhlZCgxKX1cIiB4Mj1cIiR7cDFiLngudG9GaXhlZCgxKX1cIiB5Mj1cIiR7cDFiLnkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIjNmU2NTU5XCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiAvPlxuICAgICAgPGxpbmUgeDE9XCIke3AyYS54LnRvRml4ZWQoMSl9XCIgeTE9XCIke3AyYS55LnRvRml4ZWQoMSl9XCIgeDI9XCIke3AyYi54LnRvRml4ZWQoMSl9XCIgeTI9XCIke3AyYi55LnRvRml4ZWQoMSl9XCIgc3Ryb2tlPVwiIzA5MDgwN1wiIHN0cm9rZS13aWR0aD1cIjdcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgIDxsaW5lIHgxPVwiJHtwMmEueC50b0ZpeGVkKDEpfVwiIHkxPVwiJHtwMmEueS50b0ZpeGVkKDEpfVwiIHgyPVwiJHtwMmIueC50b0ZpeGVkKDEpfVwiIHkyPVwiJHtwMmIueS50b0ZpeGVkKDEpfVwiIHN0cm9rZT1cIiM2ZTY1NTlcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8Y2lyY2xlIGN4PVwiJHtjeH1cIiBjeT1cIiR7Y3l9XCIgcj1cIjdcIiBmaWxsPVwiIzFjMTYxMFwiIHN0cm9rZT1cIiNlNmI4NWNcIiBzdHJva2Utd2lkdGg9XCIyXCIgLz5cbiAgICBgO1xuXG4gICAgLy8gTGFiZWxzIGxlZnQgYW5kIHJpZ2h0XG4gICAgY29udGVudCArPSBsYWJlbEJhZGdlKGN4ICsgMTA4LCBjeSwgcHJvYmxlbS5leHByQS50ZXh0LCB0YXJnZXRJc0EsIHBhbmVBY2NlbnRIZXgpO1xuICAgIGNvbnRlbnQgKz0gbGFiZWxCYWRnZShjeCAtIDEwOCwgY3ksIHByb2JsZW0uZXhwckIudGV4dCwgIXRhcmdldElzQSwgcGFuZUFjY2VudEhleCk7XG4gIH0gZWxzZSBpZiAocHJvYmxlbS5ydWxlID09PSAnY29tcGxlbWVudGFyeScpIHtcbiAgICBjb25zdCBjeCA9IDEzNTtcbiAgICBjb25zdCBjeSA9IDE0NDtcbiAgICBjb25zdCByYXlMZW4gPSAxMTI7XG4gICAgY29uc3Qgc3BsaXREZWcgPSBwcm9ibGVtLmFuZ2xlQTsgLy8gMCAtPiBzcGxpdERlZyBpcyBBLCBzcGxpdERlZyAtPiA5MCBpcyBCXG5cbiAgICAvLyBXZWRnZXNcbiAgICBjb250ZW50ICs9IGA8cGF0aCBkPVwiJHt3ZWRnZVBhdGgoY3gsIGN5LCA3OCwgMCwgc3BsaXREZWcpfVwiIGZpbGw9XCIke3RhcmdldElzQSA/ICcjZjVhNjIzJyA6IHBhbmVDb2xvckhleH1cIiBmaWxsLW9wYWNpdHk9XCIke3RhcmdldElzQSA/IDAuMzQgOiAwLjJ9XCIgLz5gO1xuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke3dlZGdlUGF0aChjeCwgY3ksIDc4LCBzcGxpdERlZywgOTApfVwiIGZpbGw9XCIkeyF0YXJnZXRJc0EgPyAnI2Y1YTYyMycgOiBwYW5lQ29sb3JIZXh9XCIgZmlsbC1vcGFjaXR5PVwiJHshdGFyZ2V0SXNBID8gMC4zNCA6IDAuMn1cIiAvPmA7XG5cbiAgICAvLyBSaWdodCBhbmdsZSBzcXVhcmUgbWFya2VyXG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIk0gJHtjeCArIDE4fSAke2N5fSBMICR7Y3ggKyAxOH0gJHtjeSAtIDE4fSBMICR7Y3h9ICR7Y3kgLSAxOH1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiNmZmUxOTRcIiBzdHJva2Utd2lkdGg9XCIyXCIgLz5gO1xuXG4gICAgLy8gQXJjc1xuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke2FyY1BhdGgoY3gsIGN5LCA0NiwgMCwgc3BsaXREZWcpfVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiJHt0YXJnZXRJc0EgPyAnI2ZmZDk3ZCcgOiBwYW5lQWNjZW50SGV4fVwiIHN0cm9rZS13aWR0aD1cIiR7dGFyZ2V0SXNBID8gMyA6IDJ9XCIgLz5gO1xuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke2FyY1BhdGgoY3gsIGN5LCA1Niwgc3BsaXREZWcsIDkwKX1cIiBmaWxsPVwibm9uZVwiIHN0cm9rZT1cIiR7IXRhcmdldElzQSA/ICcjZmZkOTdkJyA6IHBhbmVBY2NlbnRIZXh9XCIgc3Ryb2tlLXdpZHRoPVwiJHshdGFyZ2V0SXNBID8gMyA6IDJ9XCIgLz5gO1xuXG4gICAgLy8gVGhyZWUgcmliczogMFx1MDBCMCwgc3BsaXREZWcsIDkwXHUwMEIwXG4gICAgZm9yIChjb25zdCBkZWcgb2YgWzAsIHNwbGl0RGVnLCA5MF0pIHtcbiAgICAgIGNvbnN0IHAgPSBwb2xhcihjeCwgY3ksIHJheUxlbiwgZGVnKTtcbiAgICAgIGNvbnRlbnQgKz0gYFxuICAgICAgICA8bGluZSB4MT1cIiR7Y3h9XCIgeTE9XCIke2N5fVwiIHgyPVwiJHtwLngudG9GaXhlZCgxKX1cIiB5Mj1cIiR7cC55LnRvRml4ZWQoMSl9XCIgc3Ryb2tlPVwiIzA5MDgwN1wiIHN0cm9rZS13aWR0aD1cIjdcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgICAgPGxpbmUgeDE9XCIke2N4fVwiIHkxPVwiJHtjeX1cIiB4Mj1cIiR7cC54LnRvRml4ZWQoMSl9XCIgeTI9XCIke3AueS50b0ZpeGVkKDEpfVwiIHN0cm9rZT1cIiM2ZTY1NTlcIiBzdHJva2Utd2lkdGg9XCIyXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICBgO1xuICAgIH1cbiAgICBjb250ZW50ICs9IGA8Y2lyY2xlIGN4PVwiJHtjeH1cIiBjeT1cIiR7Y3l9XCIgcj1cIjdcIiBmaWxsPVwiIzFjMTYxMFwiIHN0cm9rZT1cIiNlNmI4NWNcIiBzdHJva2Utd2lkdGg9XCIyXCIgLz5gO1xuXG4gICAgLy8gTGFiZWxzIGNsZWFubHkgcG9zaXRpb25lZCBvdXRzaWRlXG4gICAgY29uc3QgbWlkQSA9IHNwbGl0RGVnIC8gMjtcbiAgICBjb25zdCBtaWRCID0gc3BsaXREZWcgKyAoOTAgLSBzcGxpdERlZykgLyAyO1xuICAgIGNvbnN0IHBvc0EgPSBwb2xhcihjeCwgY3ksIDEwMiwgTWF0aC5tYXgoMTIsIG1pZEEpKTtcbiAgICBjb25zdCBwb3NCID0gcG9sYXIoY3gsIGN5LCAxMDIsIE1hdGgubWluKDc4LCBtaWRCKSk7XG4gICAgY29udGVudCArPSBsYWJlbEJhZGdlKE1hdGgubWluKDMwOCwgcG9zQS54ICsgMjYpLCBNYXRoLm1pbigxNTYsIHBvc0EueSksIHByb2JsZW0uZXhwckEudGV4dCwgdGFyZ2V0SXNBLCBwYW5lQWNjZW50SGV4KTtcbiAgICBjb250ZW50ICs9IGxhYmVsQmFkZ2UoTWF0aC5tYXgoNzAsIHBvc0IueCAtIDEwKSwgTWF0aC5tYXgoMjQsIHBvc0IueSAtIDgpLCBwcm9ibGVtLmV4cHJCLnRleHQsICF0YXJnZXRJc0EsIHBhbmVBY2NlbnRIZXgpO1xuICB9IGVsc2UgaWYgKHByb2JsZW0ucnVsZSA9PT0gJ3N1cHBsZW1lbnRhcnknKSB7XG4gICAgY29uc3QgY3ggPSAxODA7XG4gICAgY29uc3QgY3kgPSAxNDA7XG4gICAgY29uc3QgcmF5TGVuID0gMTEyO1xuICAgIGNvbnN0IHNwbGl0RGVnID0gcHJvYmxlbS5hbmdsZUE7IC8vIDAgLT4gc3BsaXREZWcgaXMgQSAocmlnaHQpLCBzcGxpdERlZyAtPiAxODAgaXMgQiAobGVmdClcblxuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke3dlZGdlUGF0aChjeCwgY3ksIDc0LCAwLCBzcGxpdERlZyl9XCIgZmlsbD1cIiR7dGFyZ2V0SXNBID8gJyNmNWE2MjMnIDogcGFuZUNvbG9ySGV4fVwiIGZpbGwtb3BhY2l0eT1cIiR7dGFyZ2V0SXNBID8gMC4zNCA6IDAuMn1cIiAvPmA7XG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIiR7d2VkZ2VQYXRoKGN4LCBjeSwgNzQsIHNwbGl0RGVnLCAxODApfVwiIGZpbGw9XCIkeyF0YXJnZXRJc0EgPyAnI2Y1YTYyMycgOiBwYW5lQ29sb3JIZXh9XCIgZmlsbC1vcGFjaXR5PVwiJHshdGFyZ2V0SXNBID8gMC4zNCA6IDAuMn1cIiAvPmA7XG5cbiAgICAvLyBTdHJhaWdodCByaWIgZ2xvdyB1bmRlcmxpbmVcbiAgICBjb250ZW50ICs9IGA8bGluZSB4MT1cIiR7Y3ggLSByYXlMZW59XCIgeTE9XCIke2N5fVwiIHgyPVwiJHtjeCArIHJheUxlbn1cIiB5Mj1cIiR7Y3l9XCIgc3Ryb2tlPVwiI2U2Yjg1Y1wiIHN0cm9rZS1vcGFjaXR5PVwiMC4zNVwiIHN0cm9rZS13aWR0aD1cIjExXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+YDtcblxuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke2FyY1BhdGgoY3gsIGN5LCA0MiwgMCwgc3BsaXREZWcpfVwiIGZpbGw9XCJub25lXCIgc3Ryb2tlPVwiJHt0YXJnZXRJc0EgPyAnI2ZmZDk3ZCcgOiBwYW5lQWNjZW50SGV4fVwiIHN0cm9rZS13aWR0aD1cIiR7dGFyZ2V0SXNBID8gMyA6IDJ9XCIgLz5gO1xuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke2FyY1BhdGgoY3gsIGN5LCA1MCwgc3BsaXREZWcsIDE4MCl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIkeyF0YXJnZXRJc0EgPyAnI2ZmZDk3ZCcgOiBwYW5lQWNjZW50SGV4fVwiIHN0cm9rZS13aWR0aD1cIiR7IXRhcmdldElzQSA/IDMgOiAyfVwiIC8+YDtcblxuICAgIC8vIFJpYnM6IDBcdTAwQjAsIDE4MFx1MDBCMCwgc3BsaXREZWdcbiAgICBjb25zdCBwU3BsaXQgPSBwb2xhcihjeCwgY3ksIHJheUxlbiwgc3BsaXREZWcpO1xuICAgIGNvbnRlbnQgKz0gYFxuICAgICAgPGxpbmUgeDE9XCIke2N4IC0gcmF5TGVufVwiIHkxPVwiJHtjeX1cIiB4Mj1cIiR7Y3ggKyByYXlMZW59XCIgeTI9XCIke2N5fVwiIHN0cm9rZT1cIiMwOTA4MDdcIiBzdHJva2Utd2lkdGg9XCI3LjVcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgIDxsaW5lIHgxPVwiJHtjeCAtIHJheUxlbn1cIiB5MT1cIiR7Y3l9XCIgeDI9XCIke2N4ICsgcmF5TGVufVwiIHkyPVwiJHtjeX1cIiBzdHJva2U9XCIjNzU2YjVlXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiAvPlxuICAgICAgPGxpbmUgeDE9XCIke2N4fVwiIHkxPVwiJHtjeX1cIiB4Mj1cIiR7cFNwbGl0LngudG9GaXhlZCgxKX1cIiB5Mj1cIiR7cFNwbGl0LnkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIjMDkwODA3XCIgc3Ryb2tlLXdpZHRoPVwiN1wiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiAvPlxuICAgICAgPGxpbmUgeDE9XCIke2N4fVwiIHkxPVwiJHtjeX1cIiB4Mj1cIiR7cFNwbGl0LngudG9GaXhlZCgxKX1cIiB5Mj1cIiR7cFNwbGl0LnkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIjNzU2YjVlXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiAvPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7Y3h9XCIgY3k9XCIke2N5fVwiIHI9XCI3XCIgZmlsbD1cIiMxYzE2MTBcIiBzdHJva2U9XCIjZTZiODVjXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIC8+XG4gICAgYDtcblxuICAgIGNvbnN0IHBvc0EgPSBwb2xhcihjeCwgY3ksIDk0LCBNYXRoLm1heCgxOCwgc3BsaXREZWcgLyAyKSk7XG4gICAgY29uc3QgcG9zQiA9IHBvbGFyKGN4LCBjeSwgOTQsIE1hdGgubWluKDE2Miwgc3BsaXREZWcgKyAoMTgwIC0gc3BsaXREZWcpIC8gMikpO1xuICAgIGNvbnRlbnQgKz0gbGFiZWxCYWRnZShNYXRoLm1pbigzMDgsIHBvc0EueCArIDEyKSwgTWF0aC5tYXgoMjYsIHBvc0EueSAtIDYpLCBwcm9ibGVtLmV4cHJBLnRleHQsIHRhcmdldElzQSwgcGFuZUFjY2VudEhleCk7XG4gICAgY29udGVudCArPSBsYWJlbEJhZGdlKE1hdGgubWF4KDU0LCBwb3NCLnggLSAxMiksIE1hdGgubWF4KDI2LCBwb3NCLnkgLSA2KSwgcHJvYmxlbS5leHByQi50ZXh0LCAhdGFyZ2V0SXNBLCBwYW5lQWNjZW50SGV4KTtcbiAgfSBlbHNlIHtcbiAgICAvLyBBZGphY2VudCBrbm93biB0b3RhbCBzcGFuIFRcbiAgICBjb25zdCBjeCA9IDE4MDtcbiAgICBjb25zdCBjeSA9IDE0NTtcbiAgICBjb25zdCByYXlMZW4gPSAxMDQ7XG4gICAgY29uc3QgdG90YWwgPSBwcm9ibGVtLnRvdGFsRGVncmVlcyA/PyAxMjA7XG4gICAgY29uc3QgYmFzZVN0YXJ0ID0gKDE4MCAtIHRvdGFsKSAvIDI7XG4gICAgY29uc3Qgc3BsaXREZWcgPSBiYXNlU3RhcnQgKyBwcm9ibGVtLmFuZ2xlQTtcbiAgICBjb25zdCBiYXNlRW5kID0gYmFzZVN0YXJ0ICsgdG90YWw7XG5cbiAgICBjb250ZW50ICs9IGA8cGF0aCBkPVwiJHt3ZWRnZVBhdGgoY3gsIGN5LCA3MCwgYmFzZVN0YXJ0LCBzcGxpdERlZyl9XCIgZmlsbD1cIiR7dGFyZ2V0SXNBID8gJyNmNWE2MjMnIDogcGFuZUNvbG9ySGV4fVwiIGZpbGwtb3BhY2l0eT1cIiR7dGFyZ2V0SXNBID8gMC4zNCA6IDAuMn1cIiAvPmA7XG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIiR7d2VkZ2VQYXRoKGN4LCBjeSwgNzAsIHNwbGl0RGVnLCBiYXNlRW5kKX1cIiBmaWxsPVwiJHshdGFyZ2V0SXNBID8gJyNmNWE2MjMnIDogcGFuZUNvbG9ySGV4fVwiIGZpbGwtb3BhY2l0eT1cIiR7IXRhcmdldElzQSA/IDAuMzQgOiAwLjJ9XCIgLz5gO1xuXG4gICAgLy8gT3V0ZXIgdG90YWwgYnJhY2tldCBhcmNcbiAgICBjb250ZW50ICs9IGA8cGF0aCBkPVwiJHthcmNQYXRoKGN4LCBjeSwgODgsIGJhc2VTdGFydCwgYmFzZUVuZCl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIjZmZkOTdkXCIgc3Ryb2tlLXdpZHRoPVwiMlwiIHN0cm9rZS1kYXNoYXJyYXk9XCI1IDNcIiAvPmA7XG4gICAgY29udGVudCArPSBgXG4gICAgICA8cmVjdCB4PVwiJHtjeCAtIDQ2fVwiIHk9XCIxMFwiIHdpZHRoPVwiOTJcIiBoZWlnaHQ9XCIyMlwiIHJ4PVwiNlwiIGZpbGw9XCJyZ2JhKDQyLDMwLDEyLDAuOTUpXCIgc3Ryb2tlPVwiI2U2Yjg1Y1wiIHN0cm9rZS13aWR0aD1cIjEuM1wiIC8+XG4gICAgICA8dGV4dCB4PVwiJHtjeH1cIiB5PVwiMjVcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZvbnQtZmFtaWx5PVwiU3BhY2VNb25vLCBtb25vc3BhY2VcIiBmb250LXNpemU9XCIxMlwiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgZmlsbD1cIiNmZmU2YTNcIj5Ub3RhbDogJHt0b3RhbH1cdTAwQjA8L3RleHQ+XG4gICAgYDtcblxuICAgIGNvbnRlbnQgKz0gYDxwYXRoIGQ9XCIke2FyY1BhdGgoY3gsIGN5LCA0MiwgYmFzZVN0YXJ0LCBzcGxpdERlZyl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIke3RhcmdldElzQSA/ICcjZmZkOTdkJyA6IHBhbmVBY2NlbnRIZXh9XCIgc3Ryb2tlLXdpZHRoPVwiJHt0YXJnZXRJc0EgPyAzIDogMn1cIiAvPmA7XG4gICAgY29udGVudCArPSBgPHBhdGggZD1cIiR7YXJjUGF0aChjeCwgY3ksIDUwLCBzcGxpdERlZywgYmFzZUVuZCl9XCIgZmlsbD1cIm5vbmVcIiBzdHJva2U9XCIkeyF0YXJnZXRJc0EgPyAnI2ZmZDk3ZCcgOiBwYW5lQWNjZW50SGV4fVwiIHN0cm9rZS13aWR0aD1cIiR7IXRhcmdldElzQSA/IDMgOiAyfVwiIC8+YDtcblxuICAgIGZvciAoY29uc3QgZGVnIG9mIFtiYXNlU3RhcnQsIHNwbGl0RGVnLCBiYXNlRW5kXSkge1xuICAgICAgY29uc3QgcCA9IHBvbGFyKGN4LCBjeSwgcmF5TGVuLCBkZWcpO1xuICAgICAgY29udGVudCArPSBgXG4gICAgICAgIDxsaW5lIHgxPVwiJHtjeH1cIiB5MT1cIiR7Y3l9XCIgeDI9XCIke3AueC50b0ZpeGVkKDEpfVwiIHkyPVwiJHtwLnkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIjMDkwODA3XCIgc3Ryb2tlLXdpZHRoPVwiN1wiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiAvPlxuICAgICAgICA8bGluZSB4MT1cIiR7Y3h9XCIgeTE9XCIke2N5fVwiIHgyPVwiJHtwLngudG9GaXhlZCgxKX1cIiB5Mj1cIiR7cC55LnRvRml4ZWQoMSl9XCIgc3Ryb2tlPVwiIzc1NmI1ZVwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgIGA7XG4gICAgfVxuICAgIGNvbnRlbnQgKz0gYDxjaXJjbGUgY3g9XCIke2N4fVwiIGN5PVwiJHtjeX1cIiByPVwiN1wiIGZpbGw9XCIjMWMxNjEwXCIgc3Ryb2tlPVwiI2U2Yjg1Y1wiIHN0cm9rZS13aWR0aD1cIjJcIiAvPmA7XG5cbiAgICBjb25zdCBwb3NBID0gcG9sYXIoY3gsIGN5LCA3OCwgYmFzZVN0YXJ0ICsgcHJvYmxlbS5hbmdsZUEgLyAyKTtcbiAgICBjb25zdCBwb3NCID0gcG9sYXIoY3gsIGN5LCA3OCwgc3BsaXREZWcgKyBwcm9ibGVtLmFuZ2xlQiAvIDIpO1xuICAgIGNvbnRlbnQgKz0gbGFiZWxCYWRnZShNYXRoLm1pbigzMDgsIHBvc0EueCArIDI4KSwgTWF0aC5taW4oMTUyLCBwb3NBLnkgKyA4KSwgcHJvYmxlbS5leHByQS50ZXh0LCB0YXJnZXRJc0EsIHBhbmVBY2NlbnRIZXgpO1xuICAgIGNvbnRlbnQgKz0gbGFiZWxCYWRnZShNYXRoLm1heCg1NCwgcG9zQi54IC0gMjgpLCBNYXRoLm1pbigxNTIsIHBvc0IueSArIDgpLCBwcm9ibGVtLmV4cHJCLnRleHQsICF0YXJnZXRJc0EsIHBhbmVBY2NlbnRIZXgpO1xuICB9XG5cbiAgLy8gVGFyZ2V0IGNhbGxvdXQgbGVnZW5kIGF0IGJvdHRvbS1sZWZ0XG4gIGNvbnN0IHRhcmdldEV4cHIgPSB0YXJnZXRJc0EgPyBwcm9ibGVtLmV4cHJBLnRleHQgOiBwcm9ibGVtLmV4cHJCLnRleHQ7XG4gIGNvbnRlbnQgKz0gYFxuICAgIDx0ZXh0IHg9XCIxMFwiIHk9XCIke0ggLSA2fVwiIGZvbnQtZmFtaWx5PVwiU3BlY3RyYWwsIHNlcmlmXCIgZm9udC1zaXplPVwiMTEuNVwiIGZvbnQtd2VpZ2h0PVwiNzAwXCIgZmlsbD1cIiNmZmQ5ODRcIj5cbiAgICAgIFRhcmdldCBMb2NrOiAke3RhcmdldEV4cHJ9XG4gICAgPC90ZXh0PlxuICBgO1xuXG4gIHN2Zy5pbm5lckhUTUwgPSBjb250ZW50O1xufVxuIiwgImV4cG9ydCBjbGFzcyBSb3RhcnlEaWFsIHtcbiAgcHJpdmF0ZSBzdmc6IFNWR1NWR0VsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG91dEVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWx1ZSA9IDkwO1xuICBwcml2YXRlIGRyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgb25DaGFuZ2U6IChkZWc6IG51bWJlcikgPT4gdm9pZDtcblxuICBwcml2YXRlIHJlYWRvbmx5IGN4ID0gMTIwO1xuICBwcml2YXRlIHJlYWRvbmx5IGN5ID0gMTI0O1xuICBwcml2YXRlIHJlYWRvbmx5IHJhZGl1cyA9IDk0O1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHN2ZzogU1ZHU1ZHRWxlbWVudCxcbiAgICByZWFkb3V0RWw6IEhUTUxFbGVtZW50LFxuICAgIG9uQ2hhbmdlOiAoZGVnOiBudW1iZXIpID0+IHZvaWRcbiAgKSB7XG4gICAgdGhpcy5zdmcgPSBzdmc7XG4gICAgdGhpcy5yZWFkb3V0RWwgPSByZWFkb3V0RWw7XG4gICAgdGhpcy5vbkNoYW5nZSA9IG9uQ2hhbmdlO1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRWYWx1ZSgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnZhbHVlO1xuICB9XG5cbiAgcHVibGljIHNldFZhbHVlKGRlZzogbnVtYmVyLCBlbWl0ID0gZmFsc2UpOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoNSwgTWF0aC5taW4oMTc1LCBNYXRoLnJvdW5kKGRlZykpKTtcbiAgICBpZiAoY2xhbXBlZCA9PT0gdGhpcy52YWx1ZSAmJiAhZW1pdCkge1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgY2hhbmdlZCA9IGNsYW1wZWQgIT09IHRoaXMudmFsdWU7XG4gICAgdGhpcy52YWx1ZSA9IGNsYW1wZWQ7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgICBpZiAoZW1pdCAmJiBjaGFuZ2VkKSB7XG4gICAgICB0aGlzLm9uQ2hhbmdlKHRoaXMudmFsdWUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNldFZhbHVlKHRoaXMudmFsdWUgKyBkZWx0YSwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgdXBkYXRlRnJvbVBvaW50ZXIgPSAoY2xpZW50WDogbnVtYmVyLCBjbGllbnRZOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IHJlY3QgPSB0aGlzLnN2Zy5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGNvbnN0IHN4ID0gKChjbGllbnRYIC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGgpICogMjQwO1xuICAgICAgY29uc3Qgc3kgPSAoKGNsaWVudFkgLSByZWN0LnRvcCkgLyByZWN0LmhlaWdodCkgKiAxNDI7XG4gICAgICBjb25zdCBkeCA9IHN4IC0gdGhpcy5jeDtcbiAgICAgIGNvbnN0IGR5ID0gdGhpcy5jeSAtIHN5OyAvLyB5IHVwd2FyZFxuICAgICAgbGV0IGRlZyA9IChNYXRoLmF0YW4yKGR5LCBkeCkgKiAxODApIC8gTWF0aC5QSTtcbiAgICAgIGlmIChkZWcgPCAwKSB7XG4gICAgICAgIGRlZyA9IGR4ID49IDAgPyA1IDogMTc1O1xuICAgICAgfVxuICAgICAgdGhpcy5zZXRWYWx1ZShkZWcsIHRydWUpO1xuICAgIH07XG5cbiAgICB0aGlzLnN2Zy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIHRoaXMuc3ZnLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIHVwZGF0ZUZyb21Qb2ludGVyKGUuY2xpZW50WCwgZS5jbGllbnRZKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc3ZnLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZykgcmV0dXJuO1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdXBkYXRlRnJvbVBvaW50ZXIoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIH0pO1xuXG4gICAgY29uc3QgZW5kRHJhZyA9ICgpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB9O1xuICAgIHRoaXMuc3ZnLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIGVuZERyYWcpO1xuICAgIHRoaXMuc3ZnLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJjYW5jZWwnLCBlbmREcmFnKTtcblxuICAgIHRoaXMuc3ZnLmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgICAnd2hlZWwnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBjb25zdCBkZWx0YSA9IGUuZGVsdGFZIDwgMCA/IDEgOiAtMTtcbiAgICAgICAgdGhpcy5zdGVwKGRlbHRhICogKGUuc2hpZnRLZXkgPyA1IDogMSkpO1xuICAgICAgfSxcbiAgICAgIHsgcGFzc2l2ZTogZmFsc2UgfVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlcigpOiB2b2lkIHtcbiAgICBjb25zdCB7IGN4LCBjeSwgcmFkaXVzLCB2YWx1ZSB9ID0gdGhpcztcbiAgICB0aGlzLnJlYWRvdXRFbC50ZXh0Q29udGVudCA9IGAke3ZhbHVlfVx1MDBCMGA7XG5cbiAgICBjb25zdCByYWQgPSAoLXZhbHVlICogTWF0aC5QSSkgLyAxODA7XG4gICAgY29uc3QgdGlwWCA9IGN4ICsgKHJhZGl1cyAtIDYpICogTWF0aC5jb3MocmFkKTtcbiAgICBjb25zdCB0aXBZID0gY3kgKyAocmFkaXVzIC0gNikgKiBNYXRoLnNpbihyYWQpO1xuICAgIGNvbnN0IGtub2JYID0gY3ggKyAocmFkaXVzICsgMikgKiBNYXRoLmNvcyhyYWQpO1xuICAgIGNvbnN0IGtub2JZID0gY3kgKyAocmFkaXVzICsgMikgKiBNYXRoLnNpbihyYWQpO1xuXG4gICAgLy8gV2VkZ2UgZnJvbSAwXHUwMEIwIHRvIHZhbHVlXHUwMEIwXG4gICAgY29uc3Qgc3RhcnRYID0gY3ggKyAocmFkaXVzIC0gMTQpO1xuICAgIGNvbnN0IHN0YXJ0WSA9IGN5O1xuICAgIGNvbnN0IGVuZFggPSBjeCArIChyYWRpdXMgLSAxNCkgKiBNYXRoLmNvcyhyYWQpO1xuICAgIGNvbnN0IGVuZFkgPSBjeSArIChyYWRpdXMgLSAxNCkgKiBNYXRoLnNpbihyYWQpO1xuXG4gICAgLy8gQnVpbGQgYnJhc3MgZGVncmVlIHRpY2tzXG4gICAgbGV0IHRpY2tzID0gJyc7XG4gICAgZm9yIChsZXQgZCA9IDA7IGQgPD0gMTgwOyBkICs9IDUpIHtcbiAgICAgIGNvbnN0IHJSYWQgPSAoLWQgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICAgIGNvbnN0IG1ham9yID0gZCAlIDMwID09PSAwO1xuICAgICAgY29uc3QgbWlkID0gZCAlIDEwID09PSAwO1xuICAgICAgY29uc3QgaW5uZXIgPSByYWRpdXMgLSAobWFqb3IgPyAxNCA6IG1pZCA/IDkgOiA1KTtcbiAgICAgIGNvbnN0IHgxID0gY3ggKyBpbm5lciAqIE1hdGguY29zKHJSYWQpO1xuICAgICAgY29uc3QgeTEgPSBjeSArIGlubmVyICogTWF0aC5zaW4oclJhZCk7XG4gICAgICBjb25zdCB4MiA9IGN4ICsgcmFkaXVzICogTWF0aC5jb3MoclJhZCk7XG4gICAgICBjb25zdCB5MiA9IGN5ICsgcmFkaXVzICogTWF0aC5zaW4oclJhZCk7XG4gICAgICB0aWNrcyArPSBgPGxpbmUgeDE9XCIke3gxLnRvRml4ZWQoMSl9XCIgeTE9XCIke3kxLnRvRml4ZWQoMSl9XCIgeDI9XCIke3gyLnRvRml4ZWQoMSl9XCIgeTI9XCIke3kyLnRvRml4ZWQoMSl9XCJcbiAgICAgICAgc3Ryb2tlPVwiJHttYWpvciA/ICcjZmZkOTg0JyA6ICcjOWM3ZDQyJ31cIiBzdHJva2Utd2lkdGg9XCIke21ham9yID8gMiA6IDF9XCIgLz5gO1xuICAgICAgaWYgKG1ham9yICYmIGQgPiAwICYmIGQgPCAxODApIHtcbiAgICAgICAgY29uc3QgbHggPSBjeCArIChyYWRpdXMgLSAyNSkgKiBNYXRoLmNvcyhyUmFkKTtcbiAgICAgICAgY29uc3QgbHkgPSBjeSArIChyYWRpdXMgLSAyNSkgKiBNYXRoLnNpbihyUmFkKTtcbiAgICAgICAgdGlja3MgKz0gYDx0ZXh0IHg9XCIke2x4LnRvRml4ZWQoMSl9XCIgeT1cIiR7KGx5ICsgMy41KS50b0ZpeGVkKDEpfVwiIHRleHQtYW5jaG9yPVwibWlkZGxlXCJcbiAgICAgICAgICBmb250LWZhbWlseT1cIlNwYWNlTW9ubywgbW9ub3NwYWNlXCIgZm9udC1zaXplPVwiOS41XCIgZmlsbD1cIiNkOGJjODJcIj4ke2R9XHUwMEIwPC90ZXh0PmA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5zdmcuaW5uZXJIVE1MID0gYFxuICAgICAgPGRlZnM+XG4gICAgICAgIDxsaW5lYXJHcmFkaWVudCBpZD1cImJyYXNzLWFyY1wiIHgxPVwiMCVcIiB5MT1cIjAlXCIgeDI9XCIxMDAlXCIgeTI9XCIwJVwiPlxuICAgICAgICAgIDxzdG9wIG9mZnNldD1cIjAlXCIgc3RvcC1jb2xvcj1cIiNhODdjMzJcIiAvPlxuICAgICAgICAgIDxzdG9wIG9mZnNldD1cIjUwJVwiIHN0b3AtY29sb3I9XCIjZmZlMTk0XCIgLz5cbiAgICAgICAgICA8c3RvcCBvZmZzZXQ9XCIxMDAlXCIgc3RvcC1jb2xvcj1cIiNhODdjMzJcIiAvPlxuICAgICAgICA8L2xpbmVhckdyYWRpZW50PlxuICAgICAgPC9kZWZzPlxuICAgICAgPCEtLSBQcm90cmFjdG9yIEJhY2twbGF0ZSAtLT5cbiAgICAgIDxwYXRoIGQ9XCJNICR7Y3ggLSByYWRpdXN9ICR7Y3l9IEEgJHtyYWRpdXN9ICR7cmFkaXVzfSAwIDAgMSAke2N4ICsgcmFkaXVzfSAke2N5fSBaXCJcbiAgICAgICAgICAgIGZpbGw9XCJyZ2JhKDIyLCAxNywgMTIsIDAuOTQpXCIgc3Ryb2tlPVwidXJsKCNicmFzcy1hcmMpXCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgLz5cbiAgICAgIDwhLS0gRmlsbGVkIFRhcmdldCBBbmdsZSBTZWN0b3IgLS0+XG4gICAgICA8cGF0aCBkPVwiTSAke2N4fSAke2N5fSBMICR7c3RhcnRYfSAke3N0YXJ0WX0gQSAke3JhZGl1cyAtIDE0fSAke3JhZGl1cyAtIDE0fSAwIDAgMCAke2VuZFgudG9GaXhlZCgxKX0gJHtlbmRZLnRvRml4ZWQoMSl9IFpcIlxuICAgICAgICAgICAgZmlsbD1cInJnYmEoMjQ1LCAxNzgsIDUyLCAwLjI4KVwiIC8+XG4gICAgICAke3RpY2tzfVxuICAgICAgPCEtLSBCYXNlbGluZSBTdGVlbCBSaWIgLS0+XG4gICAgICA8bGluZSB4MT1cIiR7Y3ggLSByYWRpdXMgLSA0fVwiIHkxPVwiJHtjeX1cIiB4Mj1cIiR7Y3ggKyByYWRpdXMgKyA0fVwiIHkyPVwiJHtjeX1cIiBzdHJva2U9XCIjMDkwODA3XCIgc3Ryb2tlLXdpZHRoPVwiNS41XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8bGluZSB4MT1cIiR7Y3ggLSByYWRpdXMgLSA0fVwiIHkxPVwiJHtjeX1cIiB4Mj1cIiR7Y3ggKyByYWRpdXMgKyA0fVwiIHkyPVwiJHtjeX1cIiBzdHJva2U9XCIjOWU4MjRjXCIgc3Ryb2tlLXdpZHRoPVwiMS40XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8IS0tIFJvdGF0aW5nIFN0ZWVsIFJpYiBOZWVkbGUgLS0+XG4gICAgICA8bGluZSB4MT1cIiR7Y3h9XCIgeTE9XCIke2N5fVwiIHgyPVwiJHt0aXBYLnRvRml4ZWQoMSl9XCIgeTI9XCIke3RpcFkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIjMDkwODA3XCIgc3Ryb2tlLXdpZHRoPVwiNi41XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8bGluZSB4MT1cIiR7Y3h9XCIgeTE9XCIke2N5fVwiIHgyPVwiJHt0aXBYLnRvRml4ZWQoMSl9XCIgeTI9XCIke3RpcFkudG9GaXhlZCgxKX1cIiBzdHJva2U9XCIjZmZkOTg0XCIgc3Ryb2tlLXdpZHRoPVwiMi4yXCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8IS0tIENlbnRlciBQaXZvdCAtLT5cbiAgICAgIDxjaXJjbGUgY3g9XCIke2N4fVwiIGN5PVwiJHtjeX1cIiByPVwiOFwiIGZpbGw9XCIjMWQxNTBjXCIgc3Ryb2tlPVwiI2ZmZDk4NFwiIHN0cm9rZS13aWR0aD1cIjIuMlwiIC8+XG4gICAgICA8Y2lyY2xlIGN4PVwiJHtjeH1cIiBjeT1cIiR7Y3l9XCIgcj1cIjNcIiBmaWxsPVwiI2ZmZDk4NFwiIC8+XG4gICAgICA8IS0tIERyYWdnYWJsZSBCcmFzcyBLbm9iIC0tPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7a25vYlgudG9GaXhlZCgxKX1cIiBjeT1cIiR7a25vYlkudG9GaXhlZCgxKX1cIiByPVwiMTBcIiBmaWxsPVwiI2U2Yjg1Y1wiIHN0cm9rZT1cIiNmZmYwYzJcIiBzdHJva2Utd2lkdGg9XCIyXCIgLz5cbiAgICAgIDxjaXJjbGUgY3g9XCIke2tub2JYLnRvRml4ZWQoMSl9XCIgY3k9XCIke2tub2JZLnRvRml4ZWQoMSl9XCIgcj1cIjMuNVwiIGZpbGw9XCIjMjExNjA4XCIgLz5cbiAgICBgO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBBbmdsZVJ1bGUsIEJsdWVwcmludERlZiwgSnVuY3Rpb25Ob2RlLCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgcmVuZGVySnVuY3Rpb25EaWFncmFtIH0gZnJvbSAnLi9qdW5jdGlvbkRpYWdyYW0nO1xuaW1wb3J0IHsgUm90YXJ5RGlhbCB9IGZyb20gJy4vcm90YXJ5RGlhbCc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0Qmx1ZXByaW50OiAoaW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25DbG9zZUluc3BlY3Q6ICgpID0+IHZvaWQ7XG4gIG9uUnVsZUF0dGVtcHQ6IChydWxlOiBBbmdsZVJ1bGUpID0+IGJvb2xlYW47XG4gIG9uWFN1Ym1pdDogKHZhbDogbnVtYmVyKSA9PiBib29sZWFuO1xuICBvbkxvY2tSaWJBdHRlbXB0OiAoZGVncmVlczogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkRpYWxDaGFuZ2U6IChkZWdyZWVzOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gYm9vbGVhbjtcbiAgb25SZXRyeUJsdWVwcmludDogKCkgPT4gdm9pZDtcbiAgb25OZXh0Qmx1ZXByaW50OiAoKSA9PiB2b2lkO1xuICBvblVpQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBjYjogSHVkQ2FsbGJhY2tzO1xuICBwcml2YXRlIHJvdGFyeURpYWw6IFJvdGFyeURpYWw7XG5cbiAgcHJpdmF0ZSBodWRCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRvbWVQcm9tcHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRvYXN0QmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0UGFuZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJ1bGVzTW9kYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJsdWVwcmludHNNb2RhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3V0Y29tZU1vZGFsOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZEJsdWVwcmludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUHJvZ3Jlc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkSW50ZWdyaXR5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBpbnNwZWN0Tm9kZUxhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBpbnNwZWN0U3VubGl0QmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGp1bmN0aW9uU3ZnOiBTVkdTVkdFbGVtZW50O1xuICBwcml2YXRlIHN0ZXAxQm94OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGVwMVN0YXR1czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcnVsZUNob2ljZXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blJ1bGVBZGphY2VudDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgZXF1YXRpb25EaXNwbGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGVwMUhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHNvbHZlWEFyZWE6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHhJbnB1dFZhbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzdGVwMkJveDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RlcDJTdGF0dXM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRhcmdldEFuZ2xlUHJvbXB0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGVwMkhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bkxvY2tSaWI6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYWN0aXZlTm9kZTogSnVuY3Rpb25Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcnVsZVNvbHZlZCA9IGZhbHNlO1xuICBwcml2YXRlIHhTb2x2ZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB4QnVmZmVyID0gJyc7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy5odWRCYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhcicpITtcbiAgICB0aGlzLmRvbWVQcm9tcHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9tZS1wcm9tcHQnKSE7XG4gICAgdGhpcy50b2FzdEJhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0b2FzdC1iYW5uZXInKSE7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgICB0aGlzLmJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaW5zcGVjdFBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3QtcGFuZWwnKSE7XG4gICAgdGhpcy5ydWxlc01vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bGVzLW1vZGFsJykhO1xuICAgIHRoaXMuYmx1ZXByaW50c01vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JsdWVwcmludHMtbW9kYWwnKSE7XG4gICAgdGhpcy5vdXRjb21lTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0Y29tZS1tb2RhbCcpITtcblxuICAgIHRoaXMuaHVkQmx1ZXByaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1ibHVlcHJpbnQnKSE7XG4gICAgdGhpcy5odWRQcm9ncmVzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZ3Jlc3MnKSE7XG4gICAgdGhpcy5odWRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcbiAgICB0aGlzLmh1ZEludGVncml0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW50ZWdyaXR5JykhO1xuICAgIHRoaXMuaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5pbnNwZWN0Tm9kZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2luc3BlY3Qtbm9kZS1sYWJlbCcpITtcbiAgICB0aGlzLmluc3BlY3RTdW5saXRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwZWN0LXN1bmxpdC1iYWRnZScpITtcbiAgICB0aGlzLmp1bmN0aW9uU3ZnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2p1bmN0aW9uLXN2ZycpIGFzIHVua25vd24gYXMgU1ZHU1ZHRWxlbWVudDtcbiAgICB0aGlzLnN0ZXAxQm94ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0ZXAtMS1ib3gnKSE7XG4gICAgdGhpcy5zdGVwMVN0YXR1cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLTEtc3RhdHVzJykhO1xuICAgIHRoaXMucnVsZUNob2ljZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncnVsZS1jaG9pY2VzJykhO1xuICAgIHRoaXMuYnRuUnVsZUFkamFjZW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ydWxlLWFkamFjZW50JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lcXVhdGlvbkRpc3BsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXF1YXRpb24tZGlzcGxheScpITtcbiAgICB0aGlzLnN0ZXAxSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLTEtaGludCcpITtcbiAgICB0aGlzLnNvbHZlWEFyZWEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc29sdmUteC1hcmVhJykhO1xuICAgIHRoaXMueElucHV0VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3gtaW5wdXQtdmFsJykhO1xuXG4gICAgdGhpcy5zdGVwMkJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGVwLTItYm94JykhO1xuICAgIHRoaXMuc3RlcDJTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC0yLXN0YXR1cycpITtcbiAgICB0aGlzLnRhcmdldEFuZ2xlUHJvbXB0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhcmdldC1hbmdsZS1wcm9tcHQnKSE7XG4gICAgdGhpcy5zdGVwMkhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RlcC0yLWhpbnQnKSE7XG4gICAgdGhpcy5idG5Mb2NrUmliID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2NrLXJpYicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgY29uc3Qgcm90YXJ5U3ZnID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JvdGFyeS1zdmcnKSBhcyB1bmtub3duIGFzIFNWR1NWR0VsZW1lbnQ7XG4gICAgY29uc3QgZGlhbFJlYWRvdXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlhbC1yZWFkb3V0JykhO1xuICAgIHRoaXMucm90YXJ5RGlhbCA9IG5ldyBSb3RhcnlEaWFsKHJvdGFyeVN2ZywgZGlhbFJlYWRvdXQsIChkZWcpID0+IHtcbiAgICAgIHRoaXMuY2Iub25EaWFsQ2hhbmdlKGRlZyk7XG4gICAgfSk7XG5cbiAgICAvLyBHYXRlIHN0YXJ0IGJ1dHRvbiB1bnRpbCBQaGFzZXIgc2NlbmUgc2lnbmFscyByZWFkeVxuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHVibGljIHNldFNjZW5lUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkTGFiZWwobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdTb3VuZCBPZmYnIDogJ1NvdW5kIE9uJztcbiAgfVxuXG4gIHB1YmxpYyBnZXREaWFsRGVncmVlcygpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLnJvdGFyeURpYWwuZ2V0VmFsdWUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRJbnNwZWN0aW9uU3RlcCgpOiAxIHwgMiB7XG4gICAgcmV0dXJuIHRoaXMueFNvbHZlZCA/IDIgOiAxO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IFNjcmVlbk1vZGUpOiB2b2lkIHtcbiAgICBjb25zdCBpc1RpdGxlID0gc2NyZWVuID09PSAndGl0bGUnO1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc1RpdGxlKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBpc1RpdGxlKTtcbiAgICB0aGlzLmRvbWVQcm9tcHQuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5hY3RpdmVOb2RlICE9PSBudWxsKTtcbiAgICBpZiAoc2NyZWVuICE9PSAncGxheWluZycpIHtcbiAgICAgIHRoaXMuY2xvc2VJbnNwZWN0aW9uKGZhbHNlKTtcbiAgICB9XG4gICAgaWYgKHNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLm91dGNvbWVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSHVkKGRhdGE6IHtcbiAgICBibHVlcHJpbnRMYWJlbDogc3RyaW5nO1xuICAgIHNvbHZlZDogbnVtYmVyO1xuICAgIHRvdGFsOiBudW1iZXI7XG4gICAgc3RyZWFrOiBudW1iZXI7XG4gICAgbGl2ZXM6IG51bWJlcjtcbiAgICBtYXhMaXZlczogbnVtYmVyO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZEJsdWVwcmludC50ZXh0Q29udGVudCA9IGRhdGEuYmx1ZXByaW50TGFiZWw7XG4gICAgdGhpcy5odWRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGAke2RhdGEuc29sdmVkfS8ke2RhdGEudG90YWx9YDtcbiAgICB0aGlzLmh1ZFN0cmVhay50ZXh0Q29udGVudCA9IGRhdGEuc3RyZWFrID4gMCA/IGAke2RhdGEuc3RyZWFrfXhgIDogJzAnO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgJHtkYXRhLnNjb3JlfWA7XG5cbiAgICB0aGlzLmh1ZEludGVncml0eS5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGRhdGEubWF4TGl2ZXM7IGkrKykge1xuICAgICAgY29uc3QgcGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgcGlwLmNsYXNzTmFtZSA9IGBpbnRlZ3JpdHktcGlwJHtpID49IGRhdGEubGl2ZXMgPyAnIGNyYWNrZWQnIDogJyd9YDtcbiAgICAgIHRoaXMuaHVkSW50ZWdyaXR5LmFwcGVuZENoaWxkKHBpcCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIG9wZW5JbnNwZWN0aW9uKG5vZGU6IEp1bmN0aW9uTm9kZSwgaGFzQWRqYWNlbnRJbkJsdWVwcmludDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlTm9kZSA9IG5vZGU7XG4gICAgdGhpcy5ydWxlU29sdmVkID0gZmFsc2U7XG4gICAgdGhpcy54U29sdmVkID0gZmFsc2U7XG4gICAgdGhpcy54QnVmZmVyID0gJyc7XG5cbiAgICB0aGlzLmluc3BlY3ROb2RlTGFiZWwudGV4dENvbnRlbnQgPSBgSnVuY3Rpb24gIyR7bm9kZS5pZCArIDF9YDtcbiAgICB0aGlzLmluc3BlY3RTdW5saXRCYWRnZS5zdHlsZS5kaXNwbGF5ID0gbm9kZS5zdW5saXQgPyAnaW5saW5lLWJsb2NrJyA6ICdub25lJztcblxuICAgIHJlbmRlckp1bmN0aW9uRGlhZ3JhbShcbiAgICAgIHRoaXMuanVuY3Rpb25TdmcsXG4gICAgICBub2RlLnByb2JsZW0sXG4gICAgICBub2RlLnBhbmVDb2xvckhleCxcbiAgICAgIG5vZGUucGFuZUFjY2VudEhleFxuICAgICk7XG5cbiAgICAvLyBDb25maWd1cmUgU3RlcCAxXG4gICAgdGhpcy5zdGVwMUJveC5jbGFzc05hbWUgPSAnc3RlcC1zZWN0aW9uIGFjdGl2ZSc7XG4gICAgdGhpcy5zdGVwMVN0YXR1cy50ZXh0Q29udGVudCA9ICdDaG9vc2UgUnVsZSc7XG4gICAgdGhpcy5ydWxlQ2hvaWNlcy5zdHlsZS5kaXNwbGF5ID0gJ2dyaWQnO1xuICAgIHRoaXMuZXF1YXRpb25EaXNwbGF5LnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5zb2x2ZVhBcmVhLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgdGhpcy5zdGVwMUhpbnQuY2xhc3NOYW1lID0gJ2hpbnQtdGV4dCc7XG4gICAgdGhpcy5zdGVwMUhpbnQudGV4dENvbnRlbnQgPSAnSW5zcGVjdCB0aGUgaW50ZXJzZWN0aW5nIHJpYnMgYW5kIHNlbGVjdCB0aGUgbWF0Y2hpbmcgYW5nbGUgcnVsZS4nO1xuICAgIHRoaXMueElucHV0VmFsLnRleHRDb250ZW50ID0gJ18nO1xuXG4gICAgLy8gU2hvdy9oaWRlIGFkamFjZW50IHJ1bGUgYnV0dG9uIGNsZWFubHlcbiAgICB0aGlzLmJ0blJ1bGVBZGphY2VudC5zdHlsZS5kaXNwbGF5ID1cbiAgICAgIGhhc0FkamFjZW50SW5CbHVlcHJpbnQgfHwgbm9kZS5wcm9ibGVtLnJ1bGUgPT09ICdhZGphY2VudCcgPyAnZmxleCcgOiAnbm9uZSc7XG4gICAgaWYgKG5vZGUucHJvYmxlbS5ydWxlID09PSAnYWRqYWNlbnQnICYmIG5vZGUucHJvYmxlbS50b3RhbERlZ3JlZXMpIHtcbiAgICAgIHRoaXMuYnRuUnVsZUFkamFjZW50LmlubmVySFRNTCA9IGBBZGphY2VudCBTcGFuPHNwYW4+QSArIEIgPSAke25vZGUucHJvYmxlbS50b3RhbERlZ3JlZXN9JmRlZzs8L3NwYW4+YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5SdWxlQWRqYWNlbnQuaW5uZXJIVE1MID0gYEFkamFjZW50IFNwYW48c3Bhbj5BICsgQiA9IFRvdGFsPC9zcGFuPmA7XG4gICAgfVxuXG4gICAgY29uc3QgYnV0dG9ucyA9IHRoaXMucnVsZUNob2ljZXMucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5ydWxlLWJ0bicpO1xuICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIGJ0bi5jbGFzc0xpc3QucmVtb3ZlKCdjb3JyZWN0JywgJ3dyb25nJyk7XG4gICAgfSk7XG5cbiAgICAvLyBIaWRlIFN0ZXAgMiB1bnRpbCB4IGlzIHNvbHZlZFxuICAgIHRoaXMuc3RlcDJCb3guc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB0aGlzLnN0ZXAyQm94LmNsYXNzTmFtZSA9ICdzdGVwLXNlY3Rpb24nO1xuICAgIHRoaXMuc3RlcDJIaW50LmNsYXNzTmFtZSA9ICdoaW50LXRleHQnO1xuICAgIHRoaXMuc3RlcDJIaW50LnRleHRDb250ZW50ID0gJyc7XG5cbiAgICAvLyBJbml0aWFsaXplIHJvdGFyeSBkaWFsIG9mZnNldCBhd2F5IGZyb20gdGFyZ2V0IHNvIHBsYXllciBhY3RpdmVseSBkaWFscyBpdFxuICAgIGNvbnN0IHN0YXJ0RGlhbCA9IE1hdGguYWJzKDkwIC0gbm9kZS5wcm9ibGVtLnRhcmdldERlZ3JlZXMpID49IDEyID8gOTAgOiA2MDtcbiAgICB0aGlzLnJvdGFyeURpYWwuc2V0VmFsdWUoc3RhcnREaWFsLCBmYWxzZSk7XG5cbiAgICB0aGlzLmluc3BlY3RQYW5lbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmRvbWVQcm9tcHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgY2xvc2VJbnNwZWN0aW9uKG5vdGlmeSA9IHRydWUpOiB2b2lkIHtcbiAgICBjb25zdCB3YXNPcGVuID0gdGhpcy5hY3RpdmVOb2RlICE9PSBudWxsO1xuICAgIHRoaXMuYWN0aXZlTm9kZSA9IG51bGw7XG4gICAgdGhpcy5pbnNwZWN0UGFuZWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHdhc09wZW4gJiYgbm90aWZ5KSB7XG4gICAgICB0aGlzLmNiLm9uQ2xvc2VJbnNwZWN0KCk7XG4gICAgfVxuICAgIGlmICghdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLm91dGNvbWVNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICB0aGlzLmRvbWVQcm9tcHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIHZhcmlhbnQ6ICdnb2xkJyB8ICdjcmFjaycgPSAnZ29sZCcpOiB2b2lkIHtcbiAgICB0aGlzLnRvYXN0QmFubmVyLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTmFtZSA9IHZhcmlhbnQgPT09ICdjcmFjaycgPyAnY3JhY2sgdmlzaWJsZScgOiAndmlzaWJsZSc7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0QmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9LCAyNDAwKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93Q3JhY2tGZWVkYmFjayhkaWFsZWQ6IG51bWJlciwgdGFyZ2V0RXhwcjogc3RyaW5nLCB4U29sOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0ZXAySGludC5jbGFzc05hbWUgPSAnaGludC10ZXh0IGVycm9yJztcbiAgICB0aGlzLnN0ZXAySGludC50ZXh0Q29udGVudCA9IGBQYW5lIGNyYWNrZWQgYXQgJHtkaWFsZWR9XHUwMEIwISBTdWJzdGl0dXRlIHggPSAke3hTb2x9IGludG8gJHt0YXJnZXRFeHByfSBhbmQgcmVkaWFsLmA7XG4gIH1cblxuICBwdWJsaWMgc2hvd091dGNvbWVNb2RhbChvcHRzOiB7XG4gICAgdmljdG9yeTogYm9vbGVhbjtcbiAgICBibHVlcHJpbnROYW1lOiBzdHJpbmc7XG4gICAgc2NvcmU6IG51bWJlcjtcbiAgICBiZXN0U3RyZWFrOiBudW1iZXI7XG4gICAgcmVzdG9yYXRpb25zOiBudW1iZXI7XG4gICAgaGFzTmV4dDogYm9vbGVhbjtcbiAgfSk6IHZvaWQge1xuICAgIHRoaXMuY2xvc2VJbnNwZWN0aW9uKGZhbHNlKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0Y29tZS1leWVicm93JykhLnRleHRDb250ZW50ID0gb3B0cy52aWN0b3J5XG4gICAgICA/ICdCbHVlcHJpbnQgQ29tcGxldGUnXG4gICAgICA6ICdHbGFzcyBJbnRlZ3JpdHkgTG9zdCc7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ291dGNvbWUtdGl0bGUnKSEudGV4dENvbnRlbnQgPSBvcHRzLnZpY3RvcnlcbiAgICAgID8gYCR7b3B0cy5ibHVlcHJpbnROYW1lfSBJbGx1bWluYXRlZCFgXG4gICAgICA6IGAke29wdHMuYmx1ZXByaW50TmFtZX0gRnJhY3R1cmVkYDtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3V0Y29tZS1kZXNjJykhLnRleHRDb250ZW50ID0gb3B0cy52aWN0b3J5XG4gICAgICA/ICdFdmVyeSBzdGVlbCByaWIgaXMgbG9ja2VkIGZsdXNoIGFuZCBjYXRoZWRyYWwgc3VubGlnaHQgcG91cnMgdGhyb3VnaCB0aGUgc3RhaW5lZC1nbGFzcyBkb21lLidcbiAgICAgIDogJ1RvbyBtYW55IHBhbmVzIGZyYWN0dXJlZCB1bmRlciBtaXNhbGlnbmVkIHN0ZWVsIHJpYnMuIFJlLWRyYWZ0IHRoZSBkb21lIGFuZCBsb2NrIGVhY2ggYW5nbGUgcHJlY2lzZWx5Lic7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ291dGNvbWUtc2NvcmUnKSEudGV4dENvbnRlbnQgPSBgJHtvcHRzLnNjb3JlfWA7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ291dGNvbWUtc3RyZWFrJykhLnRleHRDb250ZW50ID0gYCR7b3B0cy5iZXN0U3RyZWFrfXhgO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdXRjb21lLXJlc3RvcmVzJykhLnRleHRDb250ZW50ID0gYCR7b3B0cy5yZXN0b3JhdGlvbnN9YDtcblxuICAgIGNvbnN0IG5leHRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW91dGNvbWUtbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGlmIChvcHRzLnZpY3RvcnkgJiYgb3B0cy5oYXNOZXh0KSB7XG4gICAgICBuZXh0QnRuLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWJsb2NrJztcbiAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSAnTmV4dCBCbHVlcHJpbnQnO1xuICAgIH0gZWxzZSBpZiAob3B0cy52aWN0b3J5KSB7XG4gICAgICBuZXh0QnRuLnN0eWxlLmRpc3BsYXkgPSAnaW5saW5lLWJsb2NrJztcbiAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSAnUmVwbGF5IEZyb20gQmx1ZXByaW50IEknO1xuICAgIH0gZWxzZSB7XG4gICAgICBuZXh0QnRuLnN0eWxlLmRpc3BsYXkgPSAnbm9uZSc7XG4gICAgfVxuXG4gICAgdGhpcy5vdXRjb21lTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyQmx1ZXByaW50U2VsZWN0b3IoXG4gICAgYmx1ZXByaW50czogQmx1ZXByaW50RGVmW10sXG4gICAgY3VycmVudEluZGV4OiBudW1iZXIsXG4gICAgY29tcGxldGVkSWRzOiBzdHJpbmdbXVxuICApOiB2b2lkIHtcbiAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2JsdWVwcmludC1ncmlkJykhO1xuICAgIGdyaWQuaW5uZXJIVE1MID0gJyc7XG5cbiAgICBibHVlcHJpbnRzLmZvckVhY2goKGJwLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHRvdGFsID0gYnAucmluZ3MucmVkdWNlKChzLCByKSA9PiBzICsgci5jb3VudCwgMCk7XG4gICAgICBjb25zdCBkb25lID0gY29tcGxldGVkSWRzLmluY2x1ZGVzKGJwLmlkKTtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgYnAtY2FyZCR7aWR4ID09PSBjdXJyZW50SW5kZXggPyAnIGN1cnJlbnQnIDogJyd9YDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJicC1jYXJkLXRpdGxlXCI+JHticC5yb21hbn0uICR7YnAubmFtZX0gJHtkb25lID8gJyYjMTAwMDM7JyA6ICcnfTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYnAtY2FyZC1tZXRhXCI+JHt0b3RhbH0gSnVuY3Rpb25zICZtaWRkb3Q7IFRpZXIgJHticC5kaWZmaWN1bHR5fTwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYnAtY2FyZC1kZXNjXCI+JHticC5zdWJ0aXRsZX08L2Rpdj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICAgIHRoaXMuYmx1ZXByaW50c01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmNiLm9uU2VsZWN0Qmx1ZXByaW50KGlkeCk7XG4gICAgICB9KTtcbiAgICAgIGdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQWxzbyBhbGxvdyB0YXBwaW5nIGFueXdoZXJlIG9uIHRoZSB0aXRsZSBvdmVybGF5IGNhcmQncyBidXR0b24gb3IgcHJlc3NpbmcgRW50ZXIvU3BhY2Ugb24gdGl0bGVcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBpZiAoZS50YXJnZXQgPT09IHRoaXMudGl0bGVPdmVybGF5ICYmICF0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSB7XG4gICAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtaW5zcGVjdCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmNsb3NlSW5zcGVjdGlvbih0cnVlKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcnVsZXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5ydWxlc01vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuICAgIGNvbnN0IGNsb3NlUnVsZXMgPSAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5ydWxlc01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH07XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ydWxlcycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlUnVsZXMpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tb2stcnVsZXMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBjbG9zZVJ1bGVzKTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmx1ZXByaW50cycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLmJsdWVwcmludHNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcbiAgICBjb25zdCBjbG9zZUJwID0gKCkgPT4ge1xuICAgICAgdGhpcy5jYi5vblVpQ2xpY2soKTtcbiAgICAgIHRoaXMuYmx1ZXByaW50c01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH07XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbG9zZS1ibHVlcHJpbnRzJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgY2xvc2VCcCk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jYW5jZWwtYmx1ZXByaW50cycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGNsb3NlQnApO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlZExhYmVsKG11dGVkKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tb3V0Y29tZS1yZXRyeScpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLm91dGNvbWVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2Iub25SZXRyeUJsdWVwcmludCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1vdXRjb21lLW5leHQnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy5vdXRjb21lTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNiLm9uTmV4dEJsdWVwcmludCgpO1xuICAgIH0pO1xuXG4gICAgLy8gU3RlcCAxOiBSdWxlIHNlbGVjdGlvblxuICAgIHRoaXMucnVsZUNob2ljZXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gKGUudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5jbG9zZXN0PEhUTUxCdXR0b25FbGVtZW50PignLnJ1bGUtYnRuJyk7XG4gICAgICBpZiAoIWJ0biB8fCAhdGhpcy5hY3RpdmVOb2RlIHx8IHRoaXMucnVsZVNvbHZlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgcnVsZSA9IGJ0bi5kYXRhc2V0LnJ1bGUgYXMgQW5nbGVSdWxlO1xuICAgICAgY29uc3Qgb2sgPSB0aGlzLmNiLm9uUnVsZUF0dGVtcHQocnVsZSk7XG4gICAgICBpZiAob2spIHtcbiAgICAgICAgdGhpcy5ydWxlU29sdmVkID0gdHJ1ZTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2NvcnJlY3QnKTtcbiAgICAgICAgdGhpcy5ydWxlQ2hvaWNlcy5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnJ1bGUtYnRuJykuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgICAgIGIuZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zdGVwMVN0YXR1cy50ZXh0Q29udGVudCA9ICdTb2x2ZSBmb3IgeCc7XG4gICAgICAgIHRoaXMuZXF1YXRpb25EaXNwbGF5LnRleHRDb250ZW50ID0gdGhpcy5hY3RpdmVOb2RlLnByb2JsZW0uZXF1YXRpb25UZXh0O1xuICAgICAgICB0aGlzLmVxdWF0aW9uRGlzcGxheS5zdHlsZS5kaXNwbGF5ID0gJ2Jsb2NrJztcbiAgICAgICAgdGhpcy5zdGVwMUhpbnQuY2xhc3NOYW1lID0gJ2hpbnQtdGV4dCBzdWNjZXNzJztcbiAgICAgICAgdGhpcy5zdGVwMUhpbnQudGV4dENvbnRlbnQgPSAnRXF1YXRpb24gc2V0ISBTb2x2ZSBmb3IgeCB1c2luZyB0aGUga2V5cGFkIGJlbG93Lic7XG4gICAgICAgIHRoaXMuc29sdmVYQXJlYS5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5yZW1vdmUoJ3dyb25nJyk7XG4gICAgICAgIHZvaWQgYnRuLm9mZnNldFdpZHRoO1xuICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnd3JvbmcnKTtcbiAgICAgICAgdGhpcy5zdGVwMUhpbnQuY2xhc3NOYW1lID0gJ2hpbnQtdGV4dCBlcnJvcic7XG4gICAgICAgIHRoaXMuc3RlcDFIaW50LnRleHRDb250ZW50ID0gdGhpcy5hY3RpdmVOb2RlLnByb2JsZW0uaGludFRleHQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBTdGVwIDE6IE51bXBhZCBmb3IgeFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd4LW51bXBhZCcpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBjb25zdCBidG4gPSAoZS50YXJnZXQgYXMgSFRNTEVsZW1lbnQpLmNsb3Nlc3Q8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcubnVtLWtleScpO1xuICAgICAgaWYgKCFidG4gfHwgIXRoaXMuYWN0aXZlTm9kZSB8fCAhdGhpcy5ydWxlU29sdmVkIHx8IHRoaXMueFNvbHZlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5oYW5kbGVOdW1wYWRLZXkoYnRuLmRhdGFzZXQua2V5IHx8ICcnKTtcbiAgICB9KTtcblxuICAgIC8vIFN0ZXAgMjogUm90YXJ5IHN0ZXAgYnV0dG9uc1xuICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuZGlhbC1zdGVwLWJ0bicpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMueFNvbHZlZCkgcmV0dXJuO1xuICAgICAgICBjb25zdCBkZWx0YSA9IHBhcnNlSW50KGJ0bi5kYXRhc2V0LmRlbHRhIHx8ICcwJywgMTApO1xuICAgICAgICB0aGlzLnJvdGFyeURpYWwuc3RlcChkZWx0YSk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTG9ja1JpYi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5hY3RpdmVOb2RlIHx8ICF0aGlzLnhTb2x2ZWQpIHJldHVybjtcbiAgICAgIHRoaXMuY2Iub25Mb2NrUmliQXR0ZW1wdCh0aGlzLnJvdGFyeURpYWwuZ2V0VmFsdWUoKSk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBlcmdvbm9taWNzIChkaWdpdHMgZm9yIHgsIEVudGVyIHRvIHN1Ym1pdC9sb2NrLCBMZWZ0L1JpZ2h0IGFycm93cyBmb3Igcm90YXJ5IGRpYWwsIEVzY2FwZSB0byBjbG9zZSlcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiAhdGhpcy5idG5TdGFydC5kaXNhYmxlZCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNiLm9uU3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIGlmICghdGhpcy5ydWxlc01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICB0aGlzLnJ1bGVzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuYmx1ZXByaW50c01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgICB0aGlzLmJsdWVwcmludHNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmFjdGl2ZU5vZGUpIHtcbiAgICAgICAgICB0aGlzLmNsb3NlSW5zcGVjdGlvbih0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICghdGhpcy5hY3RpdmVOb2RlKSByZXR1cm47XG5cbiAgICAgIGlmICh0aGlzLnJ1bGVTb2x2ZWQgJiYgIXRoaXMueFNvbHZlZCkge1xuICAgICAgICBpZiAoL15bMC05XSQvLnRlc3QoZS5rZXkpKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuaGFuZGxlTnVtcGFkS2V5KGUua2V5KTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0JhY2tzcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5oYW5kbGVOdW1wYWRLZXkoJ2JhY2snKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmhhbmRsZU51bXBhZEtleSgnZW50ZXInKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnhTb2x2ZWQpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnJvdGFyeURpYWwuc3RlcChlLnNoaWZ0S2V5ID8gLTEwIDogLTEpO1xuICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5yb3RhcnlEaWFsLnN0ZXAoZS5zaGlmdEtleSA/IDEwIDogMSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jYi5vbkxvY2tSaWJBdHRlbXB0KHRoaXMucm90YXJ5RGlhbC5nZXRWYWx1ZSgpKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVOdW1wYWRLZXkoa2V5OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlTm9kZSkgcmV0dXJuO1xuICAgIGlmIChrZXkgPT09ICdjbGVhcicpIHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnhCdWZmZXIgPSAnJztcbiAgICAgIHRoaXMueElucHV0VmFsLnRleHRDb250ZW50ID0gJ18nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoa2V5ID09PSAnYmFjaycpIHtcbiAgICAgIHRoaXMuY2Iub25VaUNsaWNrKCk7XG4gICAgICB0aGlzLnhCdWZmZXIgPSB0aGlzLnhCdWZmZXIuc2xpY2UoMCwgLTEpO1xuICAgICAgdGhpcy54SW5wdXRWYWwudGV4dENvbnRlbnQgPSB0aGlzLnhCdWZmZXIgfHwgJ18nO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAoa2V5ID09PSAnZW50ZXInKSB7XG4gICAgICBpZiAoIXRoaXMueEJ1ZmZlcikgcmV0dXJuO1xuICAgICAgY29uc3QgdmFsID0gcGFyc2VJbnQodGhpcy54QnVmZmVyLCAxMCk7XG4gICAgICBjb25zdCBvayA9IHRoaXMuY2Iub25YU3VibWl0KHZhbCk7XG4gICAgICBpZiAob2spIHtcbiAgICAgICAgdGhpcy54U29sdmVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5zdGVwMUJveC5jbGFzc05hbWUgPSAnc3RlcC1zZWN0aW9uIGRvbmUnO1xuICAgICAgICB0aGlzLnN0ZXAxU3RhdHVzLnRleHRDb250ZW50ID0gYHggPSAke3ZhbH0gXHUyNzEzYDtcbiAgICAgICAgdGhpcy5ydWxlQ2hvaWNlcy5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgICAgICB0aGlzLnNvbHZlWEFyZWEuc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICAgICAgdGhpcy5zdGVwMUhpbnQuY2xhc3NOYW1lID0gJ2hpbnQtdGV4dCBzdWNjZXNzJztcbiAgICAgICAgdGhpcy5zdGVwMUhpbnQudGV4dENvbnRlbnQgPSBgVmVyaWZpZWQhIHggPSAke3ZhbH0uIERpYWwgdGhlIHRhcmdldCBhbmdsZSBiZWxvdy5gO1xuXG4gICAgICAgIC8vIFJldmVhbCBTdGVwIDJcbiAgICAgICAgY29uc3QgcHJvYiA9IHRoaXMuYWN0aXZlTm9kZS5wcm9ibGVtO1xuICAgICAgICBjb25zdCB0YXJnZXRFeHByID0gcHJvYi50YXJnZXRTbG90ID09PSAnQScgPyBwcm9iLmV4cHJBLnRleHQgOiBwcm9iLmV4cHJCLnRleHQ7XG4gICAgICAgIHRoaXMudGFyZ2V0QW5nbGVQcm9tcHQuaW5uZXJIVE1MID0gYFN1YnN0aXR1dGUgPHN0cm9uZz54ID0gJHt2YWx9PC9zdHJvbmc+IGludG8gPGNvZGU+JHt0YXJnZXRFeHByfTwvY29kZT4gYW5kIGRpYWwgdGhlIGxvY2s6YDtcbiAgICAgICAgdGhpcy5zdGVwMkJveC5zdHlsZS5kaXNwbGF5ID0gJ2ZsZXgnO1xuICAgICAgICB0aGlzLnN0ZXAyQm94LmNsYXNzTmFtZSA9ICdzdGVwLXNlY3Rpb24gYWN0aXZlJztcbiAgICAgICAgdGhpcy5zdGVwMkhpbnQuY2xhc3NOYW1lID0gJ2hpbnQtdGV4dCc7XG4gICAgICAgIHRoaXMuc3RlcDJIaW50LnRleHRDb250ZW50ID0gJ0RyYWcgdGhlIGJyYXNzIGtub2Igb3IgdXNlIC0xMFx1MDBCMC8tMVx1MDBCMC8rMVx1MDBCMC8rMTBcdTAwQjAgdG8gc2V0IGV4YWN0IGRlZ3JlZXMuJztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3RlcDFIaW50LmNsYXNzTmFtZSA9ICdoaW50LXRleHQgZXJyb3InO1xuICAgICAgICB0aGlzLnN0ZXAxSGludC50ZXh0Q29udGVudCA9IGB4ID0gJHt2YWx9IGRvZXMgbm90IHNhdGlzZnkgJHt0aGlzLmFjdGl2ZU5vZGUucHJvYmxlbS5lcXVhdGlvblRleHR9LiBUcnkgYWdhaW4hYDtcbiAgICAgICAgdGhpcy54QnVmZmVyID0gJyc7XG4gICAgICAgIHRoaXMueElucHV0VmFsLnRleHRDb250ZW50ID0gJ18nO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICgvXlswLTldJC8udGVzdChrZXkpICYmIHRoaXMueEJ1ZmZlci5sZW5ndGggPCAzKSB7XG4gICAgICB0aGlzLmNiLm9uVWlDbGljaygpO1xuICAgICAgdGhpcy54QnVmZmVyICs9IGtleTtcbiAgICAgIHRoaXMueElucHV0VmFsLnRleHRDb250ZW50ID0gdGhpcy54QnVmZmVyO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIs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Q04sa0JBQWtCLEtBQUssZUFBZSxLQUFLLGFBQWEsS0FBSztBQUFBLFVBQzdELGFBQWEsS0FBSyxJQUFJLGVBQWU7QUFBQSxRQUN2QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxTQUFxQjtBQUFBLFFBQ3pCLE9BQU8sS0FBSyxZQUFZO0FBQUEsUUFDeEIsS0FBSyxDQUFDLFlBQW9CO0FBQ3hCLGdCQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGdCQUFNLEtBQUssVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssT0FBTyxlQUFlLEVBQUU7QUFBQSxVQUMvQjtBQUNBLGVBQUssaUJBQWlCO0FBQUEsUUFDeEI7QUFBQSxRQUNBLE9BQU8sTUFBTTtBQUNYLGVBQUssWUFBWSxNQUFNLE1BQU0sV0FBVztBQUFBLFFBQzFDO0FBQUEsUUFDQSxRQUFRLE1BQU07QUFDWixlQUFLLFlBQVksTUFBTSxPQUFPLFdBQVc7QUFBQSxRQUMzQztBQUFBLFFBQ0EsZ0JBQWdCLENBQUMsT0FBZTtBQUM5QixnQkFBTSxPQUFPLEtBQUssT0FBTyxZQUFZLEVBQUU7QUFDdkMsY0FBSSxNQUFNO0FBQ1IsaUJBQUssU0FBUztBQUNkLGlCQUFLLGVBQWUsSUFBSTtBQUFBLFVBQzFCO0FBQUEsUUFDRjtBQUFBLFFBQ0EsZ0JBQWdCLENBQUMsVUFBa0I7QUFDakMsZUFBSyxjQUFjLEtBQUs7QUFBQSxRQUMxQjtBQUFBLE1BQ0Y7QUFDQSxhQUFPLE9BQU87QUFBQSxJQUNoQjtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFVBQUksT0FBTyxNQUFNO0FBQ2YsZUFBTyxLQUFLLFFBQVEsS0FBSyxZQUFZO0FBQUEsTUFDdkM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLGlCQUFlLE9BQXNCO0FBQ25DLFFBQUksU0FBUyxTQUFTLFNBQVMsTUFBTSxPQUFPO0FBQzFDLFVBQUk7QUFDRixjQUFNLFNBQVMsTUFBTTtBQUFBLE1BQ3ZCLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLFFBQUksZ0JBQWdCO0FBQUEsRUFDdEI7QUFFQSxNQUFJLFNBQVMsZUFBZSxXQUFXO0FBQ3JDLGFBQVMsaUJBQWlCLG9CQUFvQixNQUFNLEtBQUssS0FBSyxDQUFDO0FBQUEsRUFDakUsT0FBTztBQUNMLFNBQUssS0FBSztBQUFBLEVBQ1o7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAieCIsICJhQ29lZmYiLCAiYUNvbnN0IiwgImJDb2VmZiIsICJiQ29uc3QiLCAidGFyZ2V0U2xvdCIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
