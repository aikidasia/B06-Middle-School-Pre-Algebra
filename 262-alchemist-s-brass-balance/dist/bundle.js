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

  // ../tmp/pf-build-phaser-shim-afLhvd/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-afLhvd/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/ApothecaryScene.ts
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
  function mirrorAutoSaveToLocalStorage(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      writeLocalStorage(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      for (const [k, v] of Object.entries(data)) {
        if (v !== void 0) writeLocalStorage(k, v);
      }
    }
  }
  async function persistAutoSaveResult(data, options) {
    if (data === void 0 || data === null) return;
    if (options.key) {
      await saveState(options.key, data);
    } else if (typeof data === "object" && !Array.isArray(data)) {
      await Promise.all(
        Object.entries(data).filter(([, v]) => v !== void 0).map(([k, v]) => saveState(k, v))
      );
    }
  }
  function registerAutoSave(callback, options = {}) {
    const storage = getPillowfort()?.storage;
    if (storage?.onAutoSave && !timedOutStorages.has(storage)) {
      return storage.onAutoSave(async (reason) => {
        const data = await callback(reason);
        if (timedOutStorages.has(storage)) {
          await persistAutoSaveResult(data, options);
          return void 0;
        }
        mirrorAutoSaveToLocalStorage(data, options);
        return data;
      }, options);
    }
    let disposed = false;
    const run = async (reason) => {
      if (disposed) return;
      try {
        const data = await callback(reason);
        await persistAutoSaveResult(data, options);
      } catch (error) {
        console.error("[web-kit] auto-save:", error);
      }
    };
    const abort = new AbortController();
    const listenerOpts = { signal: abort.signal };
    const doc = globalThis.document;
    const win = globalThis.window;
    doc?.addEventListener(
      "visibilitychange",
      () => {
        if (doc?.visibilityState === "hidden") void run("visibilitychange");
      },
      listenerOpts
    );
    win?.addEventListener("pagehide", () => void run("pagehide"), listenerOpts);
    const rawInterval = options.intervalMs ?? 1e4;
    let timer = null;
    if (Number.isFinite(rawInterval) && rawInterval > 0) {
      const clampedMs = Math.max(1e3, rawInterval);
      timer = setInterval(() => void run("interval"), clampedMs);
    }
    return () => {
      disposed = true;
      abort.abort();
      if (timer !== null) clearInterval(timer);
    };
  }

  // src/puzzles.ts
  var PUZZLES = [
    {
      id: 1,
      kind: "add",
      pouches: 1,
      leftGrams: 3,
      rightGrams: 8,
      solution: 5,
      subOptions: [1, 2, 3, 5],
      divOptions: [2, 3, 4]
    },
    {
      id: 2,
      kind: "add",
      pouches: 1,
      leftGrams: 5,
      rightGrams: 12,
      solution: 7,
      subOptions: [1, 2, 5, 10],
      divOptions: [2, 3, 4]
    },
    {
      id: 3,
      kind: "mul",
      pouches: 2,
      leftGrams: 0,
      rightGrams: 10,
      solution: 5,
      subOptions: [1, 2, 5, 10],
      divOptions: [2, 3, 4, 5]
    },
    {
      id: 4,
      kind: "add",
      pouches: 1,
      leftGrams: 7,
      rightGrams: 15,
      solution: 8,
      subOptions: [1, 2, 5, 7],
      divOptions: [2, 3, 4]
    },
    {
      id: 5,
      kind: "mul",
      pouches: 3,
      leftGrams: 0,
      rightGrams: 15,
      solution: 5,
      subOptions: [1, 3, 5, 10],
      divOptions: [2, 3, 4, 5]
    },
    {
      id: 6,
      kind: "add",
      pouches: 1,
      leftGrams: 9,
      rightGrams: 21,
      solution: 12,
      subOptions: [1, 3, 5, 9],
      divOptions: [2, 3, 4]
    },
    {
      id: 7,
      kind: "mul",
      pouches: 4,
      leftGrams: 0,
      rightGrams: 24,
      solution: 6,
      subOptions: [2, 4, 6, 10],
      divOptions: [2, 3, 4, 6]
    },
    {
      id: 8,
      kind: "add",
      pouches: 1,
      leftGrams: 12,
      rightGrams: 27,
      solution: 15,
      subOptions: [2, 5, 10, 12],
      divOptions: [2, 3, 5]
    },
    {
      id: 9,
      kind: "mul",
      pouches: 5,
      leftGrams: 0,
      rightGrams: 35,
      solution: 7,
      subOptions: [1, 5, 7, 10],
      divOptions: [2, 3, 5, 7]
    },
    {
      id: 10,
      kind: "mul",
      pouches: 6,
      leftGrams: 0,
      rightGrams: 42,
      solution: 7,
      subOptions: [2, 6, 7, 10],
      divOptions: [2, 3, 4, 6]
    }
  ];
  function decomposeWeights(grams, preferredGroupSize = 0) {
    if (grams <= 0) return [];
    if (preferredGroupSize >= 2 && grams % preferredGroupSize === 0) {
      const share = grams / preferredGroupSize;
      const perGroup = decomposeStandard(share);
      if (perGroup.length * preferredGroupSize <= 12) {
        const out = [];
        for (let g = 0; g < preferredGroupSize; g++) {
          out.push(...perGroup);
        }
        return out;
      }
    }
    return decomposeStandard(grams);
  }
  function decomposeStandard(grams) {
    const denoms = [10, 5, 2, 1];
    const result = [];
    let rem = Math.max(0, Math.floor(grams));
    for (const d of denoms) {
      while (rem >= d) {
        result.push(d);
        rem -= d;
      }
    }
    return result;
  }
  function formatSideText(pouches, grams, includeUnit = false) {
    const parts = [];
    if (pouches === 1) parts.push("x");
    else if (pouches > 1) parts.push(`${pouches}x`);
    const suffix = includeUnit ? "g" : "";
    if (grams > 0 || parts.length === 0) parts.push(`${grams}${suffix}`);
    return parts.join(" + ");
  }
  function formatEquationPlain(pans) {
    return `${formatSideText(pans.leftPouches, pans.leftGrams)} = ${formatSideText(pans.rightPouches, pans.rightGrams)}`;
  }
  function formatEquationHtml(pans) {
    const fmtSide = (p, g) => {
      const segs = [];
      if (p === 1) segs.push('<span class="var-x">x</span>');
      else if (p > 1) segs.push(`${p}<span class="var-x">x</span>`);
      if (g > 0 || segs.length === 0) segs.push(`${g}`);
      return segs.join(" + ");
    };
    return `${fmtSide(pans.leftPouches, pans.leftGrams)} <span class="eq-sign">=</span> ${fmtSide(pans.rightPouches, pans.rightGrams)}`;
  }
  function getHintMessage(pans) {
    if (pans.leftGrams > 0) {
      return `Psst... there is + ${pans.leftGrams}g beside x. Try subtracting ${pans.leftGrams}g from both pans!`;
    }
    if (pans.leftPouches > 1) {
      return `Psst... you have ${pans.leftPouches} pouches of x! Try splitting both pans into ${pans.leftPouches} equal groups (\xF7 ${pans.leftPouches})!`;
    }
    return "The mystery pouch x is already isolated!";
  }

  // src/scaleRig.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ScaleRig = class {
    scene;
    root;
    baseSprite;
    beamContainer;
    beamGraphics;
    dialGraphics;
    needleGraphics;
    leftPanContainer;
    rightPanContainer;
    leftPanSprite;
    rightPanSprite;
    leftItemsContainer;
    rightItemsContainer;
    leftDividerGraphics;
    rightDividerGraphics;
    leftLabelBg;
    leftLabelText;
    rightLabelBg;
    rightLabelText;
    tongsSprite;
    fxLayer;
    items = [];
    currentPans = {
      leftPouches: 1,
      leftGrams: 3,
      rightPouches: 0,
      rightGrams: 8
    };
    // Layout geometry (in root-local coordinates where (0, 0) is fulcrum pivot)
    halfBeam = 195;
    panScale = 0.48;
    scaleFactor = 1;
    pivotX = 640;
    pivotY = 260;
    // Physics / animation state
    beamAngle = 0;
    // radians
    targetAngle = 0;
    idleTime = 0;
    wobbleActive = false;
    wobbleElapsed = 0;
    wobbleDuration = 1.15;
    wobbleDir = 1;
    // +1 tips right down, -1 tips left down
    panSwing = 0;
    tongsFollowingPointer = false;
    tongsOverride = false;
    onSingleItemClicked;
    constructor(scene, onSingleItemClicked) {
      this.scene = scene;
      this.onSingleItemClicked = onSingleItemClicked;
      this.root = scene.add.container(640, 260);
      this.root.setDepth(10);
      this.baseSprite = scene.add.image(0, 0, "scale_base");
      this.baseSprite.setOrigin(0.5, 0.225);
      this.root.add(this.baseSprite);
      this.dialGraphics = scene.add.graphics();
      this.root.add(this.dialGraphics);
      this.beamContainer = scene.add.container(0, 0);
      this.beamGraphics = scene.add.graphics();
      this.needleGraphics = scene.add.graphics();
      this.beamContainer.add([this.beamGraphics, this.needleGraphics]);
      this.root.add(this.beamContainer);
      this.leftPanContainer = scene.add.container(-this.halfBeam, 0);
      this.leftPanSprite = scene.add.image(0, 0, "scale_pan");
      this.leftPanSprite.setOrigin(0.5, 0.285);
      this.leftItemsContainer = scene.add.container(0, 0);
      this.leftDividerGraphics = scene.add.graphics();
      this.leftLabelBg = scene.add.graphics();
      this.leftLabelText = scene.add.text(0, 0, "x + 3", {
        fontFamily: "MedievalSharp, Spectral, serif",
        fontSize: "20px",
        color: "#fff6df",
        stroke: "#24130a",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.leftPanContainer.add([
        this.leftPanSprite,
        this.leftItemsContainer,
        this.leftDividerGraphics,
        this.leftLabelBg,
        this.leftLabelText
      ]);
      this.rightPanContainer = scene.add.container(this.halfBeam, 0);
      this.rightPanSprite = scene.add.image(0, 0, "scale_pan");
      this.rightPanSprite.setOrigin(0.5, 0.285);
      this.rightItemsContainer = scene.add.container(0, 0);
      this.rightDividerGraphics = scene.add.graphics();
      this.rightLabelBg = scene.add.graphics();
      this.rightLabelText = scene.add.text(0, 0, "8", {
        fontFamily: "MedievalSharp, Spectral, serif",
        fontSize: "20px",
        color: "#fff6df",
        stroke: "#24130a",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.rightPanContainer.add([
        this.rightPanSprite,
        this.rightItemsContainer,
        this.rightDividerGraphics,
        this.rightLabelBg,
        this.rightLabelText
      ]);
      this.root.add([this.leftPanContainer, this.rightPanContainer]);
      this.fxLayer = scene.add.container(0, 0);
      this.fxLayer.setDepth(25);
      this.tongsSprite = scene.add.image(640, 260, "alchemist_tongs");
      this.tongsSprite.setFlipX(true);
      this.tongsSprite.setOrigin(0.12, 0.14);
      this.tongsSprite.setDepth(35);
      this.tongsSprite.setAlpha(0);
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      if (!isCoarse) {
        scene.input.on("pointermove", (p) => {
          if (this.tongsOverride) return;
          const dx = Math.abs(p.x - this.pivotX);
          const dy = p.y - this.pivotY;
          const inScaleZone = dx < this.halfBeam * this.scaleFactor * 1.55 && dy > -60 && dy < 240 * this.scaleFactor;
          this.tongsFollowingPointer = inScaleZone;
          if (inScaleZone) {
            this.tongsSprite.setPosition(p.x + 8, p.y + 8);
            this.tongsSprite.setAlpha(0.88);
          } else {
            this.tongsSprite.setAlpha(0);
          }
        });
      }
      this.drawBeam();
    }
    getPivotPosition() {
      return { x: this.pivotX, y: this.pivotY };
    }
    layout(width, height) {
      const isCompactH = height < 470;
      const usableTop = isCompactH ? 62 : 108;
      const usableBottom = isCompactH ? height - 74 : height - 118;
      const usableH = Math.max(180, usableBottom - usableTop);
      const usableW = Math.max(300, width - 36);
      const sW = usableW / 680;
      const sH = usableH / 385;
      this.scaleFactor = import_phaser.default.Math.Clamp(Math.min(sW, sH), 0.46, 1.18);
      this.pivotX = width * 0.5;
      this.pivotY = usableTop + usableH * 0.34;
      this.root.setPosition(this.pivotX, this.pivotY);
      this.root.setScale(this.scaleFactor);
      this.baseSprite.setScale(0.68);
      this.panScale = 0.56;
      this.leftPanSprite.setScale(this.panScale);
      this.rightPanSprite.setScale(this.panScale);
      this.tongsSprite.setScale(0.32 * this.scaleFactor);
      this.drawBeam();
      this.positionPans();
      this.refreshPanLabels();
    }
    drawBeam() {
      const hb = this.halfBeam;
      this.dialGraphics.clear();
      this.dialGraphics.lineStyle(2.5, 15252580, 0.55);
      this.dialGraphics.beginPath();
      this.dialGraphics.arc(0, 0, 44, import_phaser.default.Math.DegToRad(-145), import_phaser.default.Math.DegToRad(-35), false);
      this.dialGraphics.strokePath();
      this.dialGraphics.lineStyle(3, 16639626, 0.9);
      this.dialGraphics.lineBetween(0, -52, 0, -38);
      this.beamGraphics.clear();
      this.beamGraphics.fillStyle(2035718, 0.45);
      this.beamGraphics.fillRoundedRect(-hb - 6, -5, (hb + 6) * 2, 16, 7);
      this.beamGraphics.fillStyle(11959848, 1);
      this.beamGraphics.fillRoundedRect(-hb - 4, -9, (hb + 4) * 2, 16, 7);
      this.beamGraphics.fillStyle(16243083, 0.85);
      this.beamGraphics.fillRoundedRect(-hb + 4, -7, (hb - 4) * 2, 5, 3);
      this.beamGraphics.fillStyle(13868354, 1);
      this.beamGraphics.fillCircle(0, 0, 18);
      this.beamGraphics.lineStyle(2.5, 16771494, 0.9);
      this.beamGraphics.strokeCircle(0, 0, 18);
      this.beamGraphics.fillStyle(5386517, 1);
      this.beamGraphics.fillCircle(0, 0, 7);
      this.beamGraphics.fillStyle(16639626, 1);
      this.beamGraphics.fillCircle(0, 0, 3.5);
      for (const sx of [-hb, hb]) {
        this.beamGraphics.fillStyle(15976811, 1);
        this.beamGraphics.fillCircle(sx, 0, 9);
        this.beamGraphics.lineStyle(2, 6043156, 0.9);
        this.beamGraphics.strokeCircle(sx, 0, 9);
        this.beamGraphics.fillStyle(2758154, 1);
        this.beamGraphics.fillCircle(sx, 0, 3.5);
      }
      this.needleGraphics.clear();
      this.needleGraphics.fillStyle(16639626, 1);
      this.needleGraphics.fillTriangle(-4, -14, 4, -14, 0, -48);
      this.needleGraphics.lineStyle(1.5, 7226133, 0.9);
      this.needleGraphics.strokeTriangle(-4, -14, 4, -14, 0, -48);
    }
    setPans(pans, animateDrop = false) {
      this.currentPans = { ...pans };
      this.rebuildPanItems(animateDrop);
      this.refreshPanLabels();
    }
    rebuildPanItems(animateDrop) {
      this.leftItemsContainer.removeAll(true);
      this.rightItemsContainer.removeAll(true);
      this.items = [];
      const dishFloorY = (434 - 146) * this.panScale;
      this.populateSide("left", this.leftItemsContainer, this.currentPans.leftPouches, this.currentPans.leftGrams, dishFloorY, animateDrop);
      this.populateSide("right", this.rightItemsContainer, this.currentPans.rightPouches, this.currentPans.rightGrams, dishFloorY, animateDrop);
    }
    populateSide(side, container, pouches, grams, dishFloorY, animateDrop) {
      const preferredGroup = side === "right" && this.currentPans.leftPouches > 1 && this.currentPans.leftGrams === 0 ? this.currentPans.leftPouches : 0;
      const weights = decomposeWeights(grams, preferredGroup);
      const entries = [];
      for (let i = 0; i < pouches; i++) entries.push({ kind: "pouch", value: 1 });
      for (const w of weights) entries.push({ kind: "weight", value: w });
      if (entries.length === 0) return;
      const maxPerRow = entries.length <= 5 ? entries.length : Math.ceil(entries.length / 2);
      const dishWidth = 148;
      entries.forEach((entry, idx) => {
        const row = Math.floor(idx / maxPerRow);
        const col = idx % maxPerRow;
        const itemsInRow = row === 0 ? Math.min(maxPerRow, entries.length) : entries.length - maxPerRow;
        const spacing = itemsInRow <= 1 ? 0 : Math.min(36, dishWidth / Math.max(1, itemsInRow - 0.35));
        const x = (col - (itemsInRow - 1) / 2) * spacing;
        const y = dishFloorY - row * 32;
        const itemNode = this.scene.add.container(x, animateDrop ? y - 34 : y);
        let glow;
        if (entry.kind === "pouch") {
          const s = entries.length > 5 ? 0.17 : 0.21;
          glow = this.scene.add.circle(0, -20 * (s / 0.21), 24 * (s / 0.21), 12616956, 0.26);
          const img = this.scene.add.image(0, 0, "mystery_pouch");
          img.setOrigin(0.5, 0.94);
          img.setScale(s);
          const lbl = this.scene.add.text(0, -19 * (s / 0.21), "x", {
            fontFamily: "MedievalSharp, serif",
            fontSize: entries.length > 5 ? "18px" : "22px",
            color: "#fef08a",
            stroke: "#2e1065",
            strokeThickness: 4
          }).setOrigin(0.5);
          itemNode.add([glow, img, lbl]);
          img.setInteractive({ useHandCursor: true });
          img.on("pointerdown", (pointer) => {
            pointer.event?.stopPropagation?.();
            const m = itemNode.getWorldTransformMatrix();
            this.onSingleItemClicked(side, "pouch", 1, { x: m.tx, y: m.ty - 20 });
          });
        } else {
          const baseScale = entry.value >= 10 ? 0.195 : entry.value >= 5 ? 0.175 : entry.value >= 2 ? 0.155 : 0.138;
          const s = entries.length > 6 ? baseScale * 0.84 : baseScale;
          const img = this.scene.add.image(0, 0, "brass_weight");
          img.setOrigin(0.5, 0.94);
          img.setScale(s);
          const lbl = this.scene.add.text(0, -17 * (s / 0.175), `${entry.value}g`, {
            fontFamily: "Spectral, serif",
            fontSize: entries.length > 6 ? "12px" : "14px",
            fontStyle: "bold",
            color: "#fff8e1",
            stroke: "#241106",
            strokeThickness: 3.5
          }).setOrigin(0.5);
          itemNode.add([img, lbl]);
          img.setInteractive({ useHandCursor: true });
          img.on("pointerdown", (pointer) => {
            pointer.event?.stopPropagation?.();
            const m = itemNode.getWorldTransformMatrix();
            this.onSingleItemClicked(side, "weight", entry.value, { x: m.tx, y: m.ty - 16 });
          });
        }
        container.add(itemNode);
        this.items.push({
          container: itemNode,
          kind: entry.kind,
          value: entry.value,
          side,
          baseX: x,
          baseY: y,
          glow
        });
        if (animateDrop) {
          itemNode.setAlpha(0);
          this.scene.tweens.add({
            targets: itemNode,
            y,
            alpha: 1,
            duration: 280,
            delay: idx * 24,
            ease: "Back.easeOut"
          });
        }
      });
    }
    refreshPanLabels() {
      const labelY = (496 - 146) * this.panScale + 18;
      const drawPill = (bg, txt, label) => {
        txt.setText(label);
        txt.setPosition(0, labelY);
        const w = Math.max(76, txt.width + 26);
        const h = 30;
        bg.clear();
        bg.fillStyle(2364170, 0.92);
        bg.fillRoundedRect(-w / 2, labelY - h / 2, w, h, 14);
        bg.lineStyle(2, 13868354, 0.95);
        bg.strokeRoundedRect(-w / 2, labelY - h / 2, w, h, 14);
      };
      const leftStr = formatSideText(this.currentPans.leftPouches, this.currentPans.leftGrams, true);
      const rightStr = `${this.currentPans.rightGrams}g`;
      drawPill(this.leftLabelBg, this.leftLabelText, leftStr);
      drawPill(this.rightLabelBg, this.rightLabelText, rightStr);
    }
    positionPans() {
      const cos = Math.cos(this.beamAngle);
      const sin = Math.sin(this.beamAngle);
      const lx = -this.halfBeam * cos;
      const ly = -this.halfBeam * sin;
      const rx = this.halfBeam * cos;
      const ry = this.halfBeam * sin;
      this.beamContainer.setRotation(this.beamAngle);
      this.leftPanContainer.setPosition(lx, ly);
      this.rightPanContainer.setPosition(rx, ry);
      this.leftPanContainer.setRotation(this.panSwing);
      this.rightPanContainer.setRotation(this.panSwing);
    }
    update(dt) {
      this.idleTime += dt;
      for (const item of this.items) {
        if (item.glow) {
          const pulse = 0.22 + 0.14 * Math.sin(this.idleTime * 3.8 + item.baseX * 0.05);
          item.glow.setAlpha(pulse);
        }
      }
      if (this.wobbleActive) {
        this.wobbleElapsed += dt;
        const t = this.wobbleElapsed;
        const p = Math.min(1, t / this.wobbleDuration);
        const env = Math.pow(1 - p, 1.35);
        const initialTip = Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5) * 0.34 * Math.exp(-t * 1.9);
        const bounce = Math.sin(t * 19.5) * 0.24 * env;
        this.beamAngle = this.wobbleDir * (initialTip + bounce);
        this.panSwing = -Math.cos(t * 19.5) * 0.16 * env * this.wobbleDir;
        if (this.wobbleElapsed >= this.wobbleDuration) {
          this.wobbleActive = false;
          this.beamAngle = 0;
          this.panSwing = 0;
        }
      } else {
        const breathe = Math.sin(this.idleTime * 1.65) * 8e-3;
        this.beamAngle = import_phaser.default.Math.Linear(this.beamAngle, this.targetAngle + breathe, Math.min(1, dt * 8));
        this.panSwing = import_phaser.default.Math.Linear(this.panSwing, -breathe * 0.5, Math.min(1, dt * 8));
      }
      this.positionPans();
    }
    /**
     * Violent scale wobble when player attempts a one-sided or invalid operation.
     */
    playWobble(heavySide, focusWorldPos, onComplete) {
      this.wobbleActive = true;
      this.wobbleElapsed = 0;
      this.wobbleDir = heavySide === "right" ? 1 : -1;
      if (focusWorldPos) {
        this.tongsOverride = true;
        this.tongsSprite.setAlpha(1);
        this.tongsSprite.setPosition(focusWorldPos.x + 48, focusWorldPos.y - 68);
        this.scene.tweens.add({
          targets: this.tongsSprite,
          x: focusWorldPos.x + 6,
          y: focusWorldPos.y - 10,
          duration: 180,
          ease: "Quad.easeOut",
          yoyo: true,
          hold: 260,
          onComplete: () => {
            this.tongsOverride = false;
            if (!this.tongsFollowingPointer) {
              this.tongsSprite.setAlpha(0);
            }
          }
        });
      }
      this.spawnSparkBurst(this.pivotX, this.pivotY, 16281969, 10);
      this.scene.time.delayedCall(this.wobbleDuration * 1e3, () => {
        onComplete?.();
      });
    }
    /**
     * Paired subtraction animation: removes matching weights from BOTH pans simultaneously!
     */
    playPairedSubtract(amount, onMidpoint, onComplete) {
      const leftM = this.leftPanContainer.getWorldTransformMatrix();
      const rightM = this.rightPanContainer.getWorldTransformMatrix();
      const dishOffY = 140 * this.scaleFactor;
      const makeGhost = (wx, wy) => {
        const c = this.scene.add.container(wx, wy);
        const img = this.scene.add.image(0, 0, "brass_weight").setScale(0.18 * this.scaleFactor);
        const txt = this.scene.add.text(0, 2, `-${amount}g`, {
          fontFamily: "MedievalSharp, serif",
          fontSize: `${Math.round(18 * this.scaleFactor)}px`,
          color: "#fef08a",
          stroke: "#251307",
          strokeThickness: 4
        }).setOrigin(0.5);
        c.add([img, txt]);
        this.fxLayer.add(c);
        this.scene.tweens.add({
          targets: c,
          y: wy - 95 * this.scaleFactor,
          alpha: 0,
          scale: 1.25,
          duration: 540,
          ease: "Cubic.easeOut",
          onComplete: () => c.destroy()
        });
      };
      onMidpoint();
      makeGhost(leftM.tx, leftM.ty + dishOffY);
      makeGhost(rightM.tx, rightM.ty + dishOffY);
      this.spawnSparkBurst(leftM.tx, leftM.ty + dishOffY, 7268279, 10);
      this.spawnSparkBurst(rightM.tx, rightM.ty + dishOffY, 7268279, 10);
      this.scene.time.delayedCall(460, onComplete);
    }
    /**
     * Paired partitioning / division animation: slices BOTH pans into `divisor` equal groups simultaneously!
     */
    playPairedDivide(divisor, onMidpoint, onComplete) {
      const drawDividers = (g) => {
        g.clear();
        const dishFloorY = (434 - 146) * this.panScale;
        const span = 156;
        g.lineStyle(3, 16639626, 0.95);
        for (let i = 1; i < divisor; i++) {
          const dx = -span / 2 + span * i / divisor;
          g.lineBetween(dx, dishFloorY - 68, dx, dishFloorY + 6);
        }
        const groupW = span / divisor;
        g.fillStyle(16639626, 0.22);
        g.fillRoundedRect(-span / 2, dishFloorY - 66, groupW, 70, 8);
      };
      drawDividers(this.leftDividerGraphics);
      drawDividers(this.rightDividerGraphics);
      const leftM = this.leftPanContainer.getWorldTransformMatrix();
      const rightM = this.rightPanContainer.getWorldTransformMatrix();
      const dishOffY = 140 * this.scaleFactor;
      this.spawnSparkBurst(leftM.tx, leftM.ty + dishOffY, 14202110, 12);
      this.spawnSparkBurst(rightM.tx, rightM.ty + dishOffY, 16639626, 12);
      this.scene.time.delayedCall(340, () => {
        onMidpoint();
        this.leftDividerGraphics.clear();
        this.rightDividerGraphics.clear();
        this.scene.time.delayedCall(260, onComplete);
      });
    }
    /**
     * Win celebration: isolated mystery pouch bursts into sparkling stars & reward coins!
     */
    playIsolationCelebration(solution, onComplete) {
      const leftM = this.leftPanContainer.getWorldTransformMatrix();
      const cx = leftM.tx;
      const cy = leftM.ty + 130 * this.scaleFactor;
      this.spawnSparkBurst(cx, cy, 16639626, 24);
      this.spawnSparkBurst(cx, cy, 14202110, 16);
      const reveal = this.scene.add.text(cx, cy - 12, `x = ${solution}!`, {
        fontFamily: "MedievalSharp, serif",
        fontSize: `${Math.round(34 * this.scaleFactor)}px`,
        color: "#fef08a",
        stroke: "#3b0764",
        strokeThickness: 6
      }).setOrigin(0.5);
      this.fxLayer.add(reveal);
      this.scene.tweens.add({
        targets: reveal,
        y: cy - 86 * this.scaleFactor,
        scale: 1.18,
        alpha: { from: 1, to: 0 },
        duration: 1250,
        ease: "Cubic.easeOut",
        onComplete: () => reveal.destroy()
      });
      const targetX = this.scene.scale.width - 140;
      const targetY = 36;
      for (let i = 0; i < 8; i++) {
        const coin = this.scene.add.image(cx, cy, "gold_coin").setScale(0.14 * this.scaleFactor);
        this.fxLayer.add(coin);
        const midX = cx + import_phaser.default.Math.Between(-90, 90);
        const midY = cy - import_phaser.default.Math.Between(60, 140);
        this.scene.tweens.add({
          targets: coin,
          x: midX,
          y: midY,
          duration: 280 + i * 35,
          ease: "Quad.easeOut",
          onComplete: () => {
            this.scene.tweens.add({
              targets: coin,
              x: targetX,
              y: targetY,
              scale: 0.08,
              alpha: 0.2,
              duration: 520,
              ease: "Cubic.easeIn",
              onComplete: () => coin.destroy()
            });
          }
        });
      }
      this.scene.time.delayedCall(1250, onComplete);
    }
    spawnSparkBurst(wx, wy, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.25, 0.25);
        const dist = import_phaser.default.Math.FloatBetween(32, 96) * this.scaleFactor;
        const star = this.scene.add.star(wx, wy, 4, 3, 7, color, 1);
        star.setScale(import_phaser.default.Math.FloatBetween(0.7, 1.35) * this.scaleFactor);
        this.fxLayer.add(star);
        this.scene.tweens.add({
          targets: star,
          x: wx + Math.cos(angle) * dist,
          y: wy + Math.sin(angle) * dist - 14,
          angle: import_phaser.default.Math.Between(-180, 180),
          alpha: 0,
          scale: 0.2,
          duration: import_phaser.default.Math.Between(420, 740),
          ease: "Cubic.easeOut",
          onComplete: () => star.destroy()
        });
      }
    }
    destroy() {
      this.root.destroy(true);
      this.fxLayer.destroy(true);
      this.tongsSprite.destroy();
    }
  };

  // src/ui.ts
  var HudController = class {
    uiLayer;
    titleOverlay;
    victoryOverlay;
    startBtn;
    replayBtn;
    levelText;
    typeText;
    equationPlaque;
    equationText;
    feedbackToast;
    coinPill;
    coinText;
    hintBtn;
    muteBtn;
    muteIcon;
    wispBubble;
    wispBubbleText;
    subGroup;
    divGroup;
    trayInstruction;
    titleBestBadge;
    titleBestVal;
    sumCoins;
    sumPerfect;
    sumBest;
    toastTimer = null;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.uiLayer = document.getElementById("ui-layer");
      this.titleOverlay = document.getElementById("title-overlay");
      this.victoryOverlay = document.getElementById("victory-overlay");
      this.startBtn = document.getElementById("start-btn");
      this.replayBtn = document.getElementById("replay-btn");
      this.levelText = document.getElementById("level-text");
      this.typeText = document.getElementById("type-text");
      this.equationPlaque = document.getElementById("equation-plaque");
      this.equationText = document.getElementById("equation-text");
      this.feedbackToast = document.getElementById("feedback-toast");
      this.coinPill = document.getElementById("coin-pill");
      this.coinText = document.getElementById("coin-text");
      this.hintBtn = document.getElementById("hint-btn");
      this.muteBtn = document.getElementById("mute-btn");
      this.muteIcon = document.getElementById("mute-icon");
      this.wispBubble = document.getElementById("wisp-bubble");
      this.wispBubbleText = document.getElementById("wisp-bubble-text");
      this.subGroup = document.getElementById("sub-group");
      this.divGroup = document.getElementById("div-group");
      this.trayInstruction = document.getElementById("tray-instruction");
      this.titleBestBadge = document.getElementById("title-best-badge");
      this.titleBestVal = document.getElementById("title-best-val");
      this.sumCoins = document.getElementById("sum-coins");
      this.sumPerfect = document.getElementById("sum-perfect");
      this.sumBest = document.getElementById("sum-best");
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.trayInstruction.textContent = isCoarse ? "Tap an operation for BOTH pans \u2014 or tap one weight to test balance" : "Apply an inverse operation to BOTH pans \u2014 or click any single weight to test balance";
      this.startBtn.addEventListener("click", () => this.callbacks.onStart());
      this.replayBtn.addEventListener("click", () => this.callbacks.onReplay());
      this.hintBtn.addEventListener("click", () => this.callbacks.onToggleHint());
      this.muteBtn.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMuted(muted);
      });
    }
    setReady(bestCoins) {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "Begin Balancing";
      if (bestCoins > 0) {
        this.titleBestBadge.classList.remove("hidden-el");
        this.titleBestVal.textContent = String(bestCoins);
      }
    }
    setScreen(mode) {
      if (mode === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.victoryOverlay.classList.add("hidden");
        this.uiLayer.classList.add("hidden-el");
      } else if (mode === "playing") {
        this.titleOverlay.classList.add("hidden");
        this.victoryOverlay.classList.add("hidden");
        this.uiLayer.classList.remove("hidden-el");
      } else {
        this.titleOverlay.classList.add("hidden");
        this.victoryOverlay.classList.remove("hidden");
        this.uiLayer.classList.add("hidden-el");
      }
    }
    setPuzzle(puzzle, index, total, pans) {
      this.levelText.textContent = `Puzzle ${index + 1} / ${total}`;
      this.typeText.textContent = puzzle.kind === "add" ? "Addition" : "Multiplication";
      this.updateEquation(pans, "normal");
      this.renderToolButtons(puzzle);
      this.hideWispBubble();
    }
    updateEquation(pans, state) {
      this.equationText.innerHTML = formatEquationHtml(pans);
      this.equationPlaque.classList.toggle("solved", state === "solved");
      this.equationPlaque.classList.toggle("error", state === "error");
    }
    renderToolButtons(puzzle) {
      this.subGroup.querySelectorAll("button").forEach((b) => b.remove());
      this.divGroup.querySelectorAll("button").forEach((b) => b.remove());
      for (const n of puzzle.subOptions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "op-btn sub-btn";
        btn.textContent = `\u2212 ${n}g`;
        btn.setAttribute("aria-label", `Subtract ${n} grams from both pans`);
        btn.addEventListener("click", () => this.callbacks.onSubtract(n));
        this.subGroup.appendChild(btn);
      }
      for (const d of puzzle.divOptions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "op-btn div-btn";
        btn.textContent = `\xF7 ${d}`;
        btn.setAttribute("aria-label", `Split both pans into ${d} equal groups`);
        btn.addEventListener("click", () => this.callbacks.onDivide(d));
        this.divGroup.appendChild(btn);
      }
    }
    setButtonsEnabled(enabled) {
      this.subGroup.querySelectorAll("button").forEach((b) => {
        b.disabled = !enabled;
      });
      this.divGroup.querySelectorAll("button").forEach((b) => {
        b.disabled = !enabled;
      });
    }
    setCoins(coins, animate = false) {
      this.coinText.textContent = String(coins);
      if (animate) {
        this.coinPill.classList.add("bump");
        window.setTimeout(() => this.coinPill.classList.remove("bump"), 260);
      }
    }
    showToast(message, tone = "good", durationMs = 2400) {
      this.feedbackToast.textContent = message;
      this.feedbackToast.className = `feedback-toast visible ${tone}`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.feedbackToast.classList.remove("visible");
        this.toastTimer = null;
      }, durationMs);
    }
    showWispBubble(text) {
      this.wispBubbleText.textContent = text;
      this.wispBubble.classList.add("visible");
      this.hintBtn.classList.add("glow-hint");
    }
    hideWispBubble() {
      this.wispBubble.classList.remove("visible");
      this.hintBtn.classList.remove("glow-hint");
    }
    setMuted(muted) {
      this.muteIcon.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showVictory(coins, perfectSolves, total, bestCoins) {
      this.sumCoins.textContent = String(coins);
      this.sumPerfect.textContent = `${perfectSolves}/${total}`;
      this.sumBest.textContent = String(bestCoins);
      this.setScreen("gameover");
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

  // src/audio.ts
  var ApothecaryAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "alchemist_brass_balance_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/apothecary_bgm.mp3",
        clink: "assets/audio/sfx_clink.wav",
        remove: "assets/audio/sfx_remove.wav",
        partition: "assets/audio/sfx_partition.wav",
        wobble: "assets/audio/sfx_wobble.wav",
        wisp: "assets/audio/sfx_wisp.wav",
        win: "assets/audio/sfx_win.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, {
        volume: opts?.volume ?? 0.82,
        rate: opts?.rate ?? 1,
        jitter: opts?.jitter ?? 0.04
      });
    }
    toggleMute() {
      this.audio.unlock();
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var gameAudio = new ApothecaryAudio();

  // src/scenes/ApothecaryScene.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestCoins: 0,
    puzzlesCompleted: 0
  };
  var ApothecaryScene = class extends import_phaser2.default.Scene {
    bgImage;
    lanternGlows = [];
    dustMotes = [];
    scaleRig;
    wispContainer;
    wispSprite;
    wispGlow;
    hud;
    // Game state
    screenMode = "title";
    puzzleIndex = 0;
    coins = 0;
    bestCoins = 0;
    mistakesOnPuzzle = 0;
    perfectSolves = 0;
    hintVisible = false;
    isAnimating = false;
    pans = {
      leftPouches: 1,
      leftGrams: 3,
      rightPouches: 0,
      rightGrams: 8
    };
    wispTime = 0;
    gamepadCooldown = 0;
    unsubAutoSave = null;
    resizeHandler = null;
    constructor() {
      super({ key: "ApothecaryScene" });
    }
    preload() {
      this.load.image("apothecary_shop", "assets/backgrounds/apothecary_shop.png");
      this.load.image("scale_base", "assets/sprites/scale_base.png");
      this.load.image("scale_pan", "assets/sprites/scale_pan.png");
      this.load.image("mystery_pouch", "assets/sprites/mystery_pouch.png");
      this.load.image("brass_weight", "assets/sprites/brass_weight.png");
      this.load.image("alchemist_tongs", "assets/sprites/alchemist_tongs.png");
      this.load.image("hint_wisp", "assets/sprites/hint_wisp.png");
      this.load.image("gold_coin", "assets/sprites/gold_coin.png");
    }
    create() {
      this.screenMode = "title";
      this.puzzleIndex = 0;
      this.coins = 0;
      this.mistakesOnPuzzle = 0;
      this.perfectSolves = 0;
      this.hintVisible = false;
      this.isAnimating = false;
      this.bgImage = this.add.image(0, 0, "apothecary_shop").setOrigin(0.5);
      this.bgImage.setDepth(0);
      this.lanternGlows = [];
      const glowSpecs = [
        { color: 16757575, r: 95, alpha: 0.14 },
        { color: 16764006, r: 110, alpha: 0.14 },
        { color: 16754491, r: 85, alpha: 0.12 }
      ];
      for (const spec of glowSpecs) {
        const arc = this.add.circle(0, 0, spec.r, spec.color, spec.alpha);
        arc.setDepth(2);
        arc.setBlendMode(import_phaser2.default.BlendModes.ADD);
        this.lanternGlows.push(arc);
      }
      this.dustMotes = [];
      for (let i = 0; i < 24; i++) {
        const sprite = this.add.circle(
          import_phaser2.default.Math.Between(0, this.scale.width),
          import_phaser2.default.Math.Between(0, this.scale.height),
          import_phaser2.default.Math.FloatBetween(1.4, 3.2),
          16639626,
          0.35
        );
        sprite.setDepth(5);
        this.dustMotes.push({
          sprite,
          vx: import_phaser2.default.Math.FloatBetween(-8, 8),
          vy: import_phaser2.default.Math.FloatBetween(-12, -3),
          baseAlpha: import_phaser2.default.Math.FloatBetween(0.18, 0.45),
          phase: import_phaser2.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.scaleRig = new ScaleRig(this, (side, kind, value, worldPos) => {
        this.handleSingleItemTap(side, kind, value, worldPos);
      });
      this.wispContainer = this.add.container(0, 0).setDepth(28).setAlpha(0);
      this.wispGlow = this.add.circle(0, 0, 42, 8317178, 0.25);
      this.wispGlow.setBlendMode(import_phaser2.default.BlendModes.ADD);
      this.wispSprite = this.add.image(0, 0, "hint_wisp").setScale(0.32);
      this.wispContainer.add([this.wispGlow, this.wispSprite]);
      this.hud = new HudController({
        onStart: () => this.startGame(),
        onReplay: () => this.startGame(),
        onSubtract: (amount) => this.applySubtract(amount),
        onDivide: (divisor) => this.applyDivide(divisor),
        onToggleHint: () => this.toggleHint(),
        onToggleMute: () => {
          const muted = gameAudio.toggleMute();
          return muted;
        }
      });
      this.hud.setMuted(gameAudio.isMuted());
      this.loadPuzzleState(0, false);
      this.applyLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      gameAudio.preload().catch(() => {
      });
      this.hydrateSave();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = null;
        }
        if (this.unsubAutoSave) {
          this.unsubAutoSave();
          this.unsubAutoSave = null;
        }
        this.scaleRig.destroy();
      });
    }
    async hydrateSave() {
      try {
        const saved = await loadState("alchemist_balance_save", DEFAULT_SAVE);
        if (saved && Number.isFinite(saved.bestCoins)) {
          this.bestCoins = Math.max(0, Math.floor(saved.bestCoins));
        }
      } catch {
        this.bestCoins = 0;
      }
      this.hud.setReady(this.bestCoins);
      this.unsubAutoSave = registerAutoSave(
        () => ({
          schemaVersion: 1,
          bestCoins: Math.max(this.bestCoins, this.coins),
          puzzlesCompleted: this.puzzleIndex
        }),
        { intervalMs: 12e3, key: "alchemist_balance_save" }
      );
    }
    applyLayout(width, height) {
      if (!this.bgImage || !this.scaleRig) return;
      const texW = 2048;
      const texH = 1024;
      const bgScale = Math.max(width / texW, height / texH);
      this.bgImage.setPosition(width * 0.5, height * 0.5);
      this.bgImage.setScale(bgScale);
      if (this.lanternGlows.length >= 3) {
        this.lanternGlows[0].setPosition(width * 0.36, height * 0.25);
        this.lanternGlows[1].setPosition(width * 0.65, height * 0.24);
        this.lanternGlows[2].setPosition(width * 0.22, height * 0.42);
      }
      this.scaleRig.layout(width, height);
      const wispX = Math.min(width - 74, width * 0.5 + Math.min(280, width * 0.34));
      const wispY = height < 470 ? 115 : 175;
      this.wispContainer.setPosition(wispX, wispY);
    }
    startGame() {
      gameAudio.unlockAndStartBgm();
      gameAudio.play("click");
      this.screenMode = "playing";
      this.puzzleIndex = 0;
      this.coins = 0;
      this.perfectSolves = 0;
      this.isAnimating = false;
      this.hud.setCoins(0, false);
      this.hud.setScreen("playing");
      this.loadPuzzleState(0, true);
    }
    loadPuzzleState(index, animateDrop) {
      const puzzle = PUZZLES[index];
      this.puzzleIndex = index;
      this.mistakesOnPuzzle = 0;
      this.hintVisible = false;
      this.isAnimating = false;
      this.hideWispVisual();
      this.pans = {
        leftPouches: puzzle.pouches,
        leftGrams: puzzle.leftGrams,
        rightPouches: 0,
        rightGrams: puzzle.rightGrams
      };
      this.scaleRig.setPans(this.pans, animateDrop);
      this.hud.setPuzzle(puzzle, index, PUZZLES.length, this.pans);
      this.hud.setButtonsEnabled(true);
      if (animateDrop) {
        gameAudio.play("clink", { rate: 1.05 });
      }
    }
    /**
     * Clicking/tapping a single weight or pouch on ONE pan tests balance and triggers a violent tip!
     */
    handleSingleItemTap(side, kind, value, worldPos) {
      if (this.screenMode !== "playing" || this.isAnimating) return;
      this.isAnimating = true;
      this.hud.setButtonsEnabled(false);
      this.mistakesOnPuzzle += 1;
      const heavySide = side === "left" ? "right" : "left";
      const itemLabel = kind === "pouch" ? "a mystery pouch" : `the ${value}g weight`;
      gameAudio.play("wobble");
      navigator.vibrate?.(35);
      this.hud.updateEquation(this.pans, "error");
      this.hud.showToast(
        `Unbalanced! Removing ${itemLabel} from only one pan tips the scale!`,
        "warn",
        2600
      );
      this.scaleRig.playWobble(heavySide, worldPos, () => {
        this.isAnimating = false;
        this.hud.updateEquation(this.pans, "normal");
        this.hud.setButtonsEnabled(true);
        this.checkAutoHint();
      });
    }
    /**
     * Paired subtraction: removes `amount` grams from BOTH pans simultaneously.
     */
    applySubtract(amount) {
      if (this.screenMode !== "playing" || this.isAnimating) return;
      gameAudio.unlockAndStartBgm();
      if (amount <= 0) return;
      if (this.pans.leftGrams < amount || this.pans.rightGrams < amount) {
        this.triggerInvalidOperation(
          this.pans.leftGrams === 0 ? `No loose gram weights beside x! Try splitting both pans (\xF7) instead.` : `Can't subtract ${amount}g from both pans \u2014 only ${this.pans.leftGrams}g is beside x!`,
          "right"
        );
        return;
      }
      this.isAnimating = true;
      this.hud.setButtonsEnabled(false);
      gameAudio.play("remove");
      navigator.vibrate?.(15);
      this.scaleRig.playPairedSubtract(
        amount,
        () => {
          this.pans = {
            ...this.pans,
            leftGrams: this.pans.leftGrams - amount,
            rightGrams: this.pans.rightGrams - amount
          };
          this.scaleRig.setPans(this.pans, false);
          this.hud.updateEquation(this.pans, "normal");
        },
        () => {
          this.hud.showToast(`Balanced! Subtracted ${amount}g from both pans.`, "good", 2e3);
          this.checkWinOrContinue();
        }
      );
    }
    /**
     * Paired division / partitioning: splits BOTH pans into `divisor` equal groups simultaneously.
     */
    applyDivide(divisor) {
      if (this.screenMode !== "playing" || this.isAnimating) return;
      gameAudio.unlockAndStartBgm();
      if (divisor <= 1) return;
      const canDivide = this.pans.leftPouches % divisor === 0 && this.pans.leftGrams % divisor === 0 && this.pans.rightGrams % divisor === 0 && this.pans.leftPouches >= divisor;
      if (!canDivide) {
        const msg = this.pans.leftGrams > 0 ? `Subtract the +${this.pans.leftGrams}g from both pans first!` : `Cannot split ${this.pans.leftPouches} pouches evenly into ${divisor} equal groups!`;
        this.triggerInvalidOperation(msg, "left");
        return;
      }
      this.isAnimating = true;
      this.hud.setButtonsEnabled(false);
      gameAudio.play("partition");
      navigator.vibrate?.(15);
      this.scaleRig.playPairedDivide(
        divisor,
        () => {
          this.pans = {
            leftPouches: this.pans.leftPouches / divisor,
            leftGrams: this.pans.leftGrams / divisor,
            rightPouches: 0,
            rightGrams: this.pans.rightGrams / divisor
          };
          this.scaleRig.setPans(this.pans, false);
          this.hud.updateEquation(this.pans, "normal");
        },
        () => {
          this.hud.showToast(`Balanced! Split both pans into ${divisor} equal groups.`, "good", 2e3);
          this.checkWinOrContinue();
        }
      );
    }
    triggerInvalidOperation(reason, heavySide) {
      this.isAnimating = true;
      this.hud.setButtonsEnabled(false);
      this.mistakesOnPuzzle += 1;
      gameAudio.play("wobble");
      navigator.vibrate?.(35);
      this.hud.updateEquation(this.pans, "error");
      this.hud.showToast(reason, "warn", 2600);
      this.scaleRig.playWobble(heavySide, void 0, () => {
        this.isAnimating = false;
        this.hud.updateEquation(this.pans, "normal");
        this.hud.setButtonsEnabled(true);
        this.checkAutoHint();
      });
    }
    checkAutoHint() {
      if (this.mistakesOnPuzzle >= 2 && !this.hintVisible) {
        this.showHint();
      }
    }
    toggleHint() {
      if (this.screenMode !== "playing") return;
      if (this.hintVisible) {
        this.hintVisible = false;
        this.hideWispVisual();
        this.hud.hideWispBubble();
      } else {
        this.showHint();
      }
    }
    showHint() {
      this.hintVisible = true;
      gameAudio.play("wisp");
      this.hud.showWispBubble(getHintMessage(this.pans));
      this.tweens.killTweensOf(this.wispContainer);
      this.tweens.add({
        targets: this.wispContainer,
        alpha: 1,
        scale: { from: 0.65, to: 1 },
        duration: 360,
        ease: "Back.easeOut"
      });
    }
    hideWispVisual() {
      this.tweens.killTweensOf(this.wispContainer);
      this.wispContainer.setAlpha(0);
    }
    checkWinOrContinue() {
      const solved = this.pans.leftPouches === 1 && this.pans.leftGrams === 0 && this.pans.rightPouches === 0;
      if (!solved) {
        this.isAnimating = false;
        this.hud.setButtonsEnabled(true);
        if (this.hintVisible) {
          this.hud.showWispBubble(getHintMessage(this.pans));
        }
        return;
      }
      const reward = Math.max(40, 100 - this.mistakesOnPuzzle * 15);
      if (this.mistakesOnPuzzle === 0) {
        this.perfectSolves += 1;
      }
      this.coins += reward;
      this.bestCoins = Math.max(this.bestCoins, this.coins);
      this.hud.updateEquation(this.pans, "solved");
      this.hud.hideWispBubble();
      this.hideWispVisual();
      this.hud.setCoins(this.coins, true);
      this.hud.showToast(`Isolated x = ${this.pans.rightGrams}! +${reward} gold coins!`, "gold", 2400);
      gameAudio.play("win");
      navigator.vibrate?.([20, 40, 25]);
      saveState("alchemist_balance_save", {
        schemaVersion: 1,
        bestCoins: this.bestCoins,
        puzzlesCompleted: this.puzzleIndex + 1
      }).catch(() => {
      });
      this.scaleRig.playIsolationCelebration(this.pans.rightGrams, () => {
        if (this.puzzleIndex + 1 < PUZZLES.length) {
          this.loadPuzzleState(this.puzzleIndex + 1, true);
        } else {
          this.screenMode = "gameover";
          this.isAnimating = false;
          this.hud.showVictory(this.coins, this.perfectSolves, PUZZLES.length, this.bestCoins);
        }
      });
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.wispTime += dt;
      for (let i = 0; i < this.lanternGlows.length; i++) {
        const g = this.lanternGlows[i];
        g.setAlpha(0.11 + 0.045 * Math.sin(this.wispTime * (3.2 + i * 0.7) + i * 1.9));
      }
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        m.sprite.x += m.vx * dt;
        m.sprite.y += m.vy * dt;
        m.sprite.setAlpha(m.baseAlpha * (0.65 + 0.35 * Math.sin(this.wispTime * 2.1 + m.phase)));
        if (m.sprite.y < -10) {
          m.sprite.y = h + 10;
          m.sprite.x = import_phaser2.default.Math.Between(0, w);
        }
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
      }
      if (this.wispContainer.alpha > 0.01) {
        this.wispSprite.y = Math.sin(this.wispTime * 3.4) * 7;
        this.wispGlow.y = this.wispSprite.y;
        this.wispGlow.setScale(0.95 + 0.1 * Math.sin(this.wispTime * 5.2));
      }
      this.scaleRig.update(dt);
      this.pollGamepad(dt);
    }
    pollGamepad(dt) {
      if (this.gamepadCooldown > 0) {
        this.gamepadCooldown -= dt;
        return;
      }
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      if (this.screenMode !== "playing" && pad.buttons[0]?.pressed) {
        this.gamepadCooldown = 0.35;
        this.startGame();
        return;
      }
      if (this.screenMode === "playing" && !this.isAnimating) {
        const puzzle = PUZZLES[this.puzzleIndex];
        if (pad.buttons[0]?.pressed && puzzle.subOptions[0] !== void 0) {
          this.gamepadCooldown = 0.35;
          this.applySubtract(puzzle.subOptions[0]);
        } else if (pad.buttons[1]?.pressed && puzzle.divOptions[0] !== void 0) {
          this.gamepadCooldown = 0.35;
          this.applyDivide(puzzle.divOptions[0]);
        } else if (pad.buttons[3]?.pressed) {
          this.gamepadCooldown = 0.35;
          this.toggleHint();
        }
      }
    }
    getSnapshot() {
      const pivot = this.scaleRig ? this.scaleRig.getPivotPosition() : { x: 640, y: 260 };
      return {
        screen: this.screenMode,
        score: this.coins,
        coins: this.coins,
        bestScore: this.bestCoins,
        lives: 3,
        level: this.puzzleIndex + 1,
        totalLevels: PUZZLES.length,
        equation: formatEquationPlain(this.pans),
        mistakesOnPuzzle: this.mistakesOnPuzzle,
        perfectSolves: this.perfectSolves,
        hintVisible: this.hintVisible,
        isAnimating: this.isAnimating,
        pans: { ...this.pans },
        player: { x: Math.round(pivot.x), y: Math.round(pivot.y) }
      };
    }
  };

  // src/main.ts
  function boot() {
    const parent = document.getElementById("game-root");
    const scene = new ApothecaryScene();
    const config = {
      type: import_phaser3.default.AUTO,
      parent,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#1a0f09",
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        autoCenter: import_phaser3.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    };
    const game = new import_phaser3.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const handle = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("ApothecaryScene");
      },
      resume() {
        game.scene.resume("ApothecaryScene");
      },
      startGame() {
        scene.startGame();
      },
      applySubtract(amount) {
        scene.applySubtract(amount);
      },
      applyDivide(divisor) {
        scene.applyDivide(divisor);
      },
      triggerOneSideMistake(side) {
        scene.handleSingleItemTap(side, "weight", 1);
      }
    };
    window.game = handle;
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(boot).catch(boot);
  } else {
    boot();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFmTGh2ZC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQXBvdGhlY2FyeVNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL3B1enpsZXMudHMiLCAiLi4vc3JjL3NjYWxlUmlnLnRzIiwgIi4uL3NyYy91aS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBBcG90aGVjYXJ5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9BcG90aGVjYXJ5U2NlbmUnO1xuaW1wb3J0IHsgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5mdW5jdGlvbiBib290KCk6IHZvaWQge1xuICBjb25zdCBwYXJlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1yb290JykhO1xuICBjb25zdCBzY2VuZSA9IG5ldyBBcG90aGVjYXJ5U2NlbmUoKTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMWEwZjA5JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBpbnNwZWN0aW9uXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIHNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnQXBvdGhlY2FyeVNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnQXBvdGhlY2FyeVNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIGFwcGx5U3VidHJhY3QoYW1vdW50OiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLmFwcGx5U3VidHJhY3QoYW1vdW50KTtcbiAgICB9LFxuICAgIGFwcGx5RGl2aWRlKGRpdmlzb3I6IG51bWJlcikge1xuICAgICAgc2NlbmUuYXBwbHlEaXZpZGUoZGl2aXNvcik7XG4gICAgfSxcbiAgICB0cmlnZ2VyT25lU2lkZU1pc3Rha2Uoc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0Jykge1xuICAgICAgc2NlbmUuaGFuZGxlU2luZ2xlSXRlbVRhcChzaWRlLCAnd2VpZ2h0JywgMSk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcbn1cblxuLy8gV2FpdCBmb3IgbG9jYWwgb2ZmbGluZSBmb250cyBiZWZvcmUgaW5pdGlhbGl6aW5nIFBoYXNlciB0ZXh0IG9iamVjdHNcbmlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICBkb2N1bWVudC5mb250cy5yZWFkeS50aGVuKGJvb3QpLmNhdGNoKGJvb3QpO1xufSBlbHNlIHtcbiAgYm9vdCgpO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBHYW1lU3RhdGVTbmFwc2hvdCwgUGFuU3RhdGUsIFNhdmVEYXRhLCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgUFVaWkxFUywgZm9ybWF0RXF1YXRpb25QbGFpbiwgZ2V0SGludE1lc3NhZ2UgfSBmcm9tICcuLi9wdXp6bGVzJztcbmltcG9ydCB7IFNjYWxlUmlnIH0gZnJvbSAnLi4vc2NhbGVSaWcnO1xuaW1wb3J0IHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4uL3VpJztcbmltcG9ydCB7IGdhbWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgYmVzdENvaW5zOiAwLFxuICBwdXp6bGVzQ29tcGxldGVkOiAwLFxufTtcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEFwb3RoZWNhcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsYW50ZXJuR2xvd3M6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmNbXSA9IFtdO1xuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHNjYWxlUmlnITogU2NhbGVSaWc7XG4gIHByaXZhdGUgd2lzcENvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgd2lzcFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3aXNwR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG5cbiAgcHJpdmF0ZSBodWQhOiBIdWRDb250cm9sbGVyO1xuXG4gIC8vIEdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW5Nb2RlOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwdXp6bGVJbmRleCA9IDA7XG4gIHByaXZhdGUgY29pbnMgPSAwO1xuICBwcml2YXRlIGJlc3RDb2lucyA9IDA7XG4gIHByaXZhdGUgbWlzdGFrZXNPblB1enpsZSA9IDA7XG4gIHByaXZhdGUgcGVyZmVjdFNvbHZlcyA9IDA7XG4gIHByaXZhdGUgaGludFZpc2libGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc0FuaW1hdGluZyA9IGZhbHNlO1xuICBwcml2YXRlIHBhbnM6IFBhblN0YXRlID0ge1xuICAgIGxlZnRQb3VjaGVzOiAxLFxuICAgIGxlZnRHcmFtczogMyxcbiAgICByaWdodFBvdWNoZXM6IDAsXG4gICAgcmlnaHRHcmFtczogOCxcbiAgfTtcblxuICBwcml2YXRlIHdpc3BUaW1lID0gMDtcbiAgcHJpdmF0ZSBnYW1lcGFkQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI6ICgoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdBcG90aGVjYXJ5U2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhcG90aGVjYXJ5X3Nob3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL2Fwb3RoZWNhcnlfc2hvcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NjYWxlX2Jhc2UnLCAnYXNzZXRzL3Nwcml0ZXMvc2NhbGVfYmFzZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NjYWxlX3BhbicsICdhc3NldHMvc3ByaXRlcy9zY2FsZV9wYW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdteXN0ZXJ5X3BvdWNoJywgJ2Fzc2V0cy9zcHJpdGVzL215c3RlcnlfcG91Y2gucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc193ZWlnaHQnLCAnYXNzZXRzL3Nwcml0ZXMvYnJhc3Nfd2VpZ2h0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYWxjaGVtaXN0X3RvbmdzJywgJ2Fzc2V0cy9zcHJpdGVzL2FsY2hlbWlzdF90b25ncy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2hpbnRfd2lzcCcsICdhc3NldHMvc3ByaXRlcy9oaW50X3dpc3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnb2xkX2NvaW4nLCAnYXNzZXRzL3Nwcml0ZXMvZ29sZF9jb2luLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGZsYWdzIGNsZWFubHlcbiAgICB0aGlzLnNjcmVlbk1vZGUgPSAndGl0bGUnO1xuICAgIHRoaXMucHV6emxlSW5kZXggPSAwO1xuICAgIHRoaXMuY29pbnMgPSAwO1xuICAgIHRoaXMubWlzdGFrZXNPblB1enpsZSA9IDA7XG4gICAgdGhpcy5wZXJmZWN0U29sdmVzID0gMDtcbiAgICB0aGlzLmhpbnRWaXNpYmxlID0gZmFsc2U7XG4gICAgdGhpcy5pc0FuaW1hdGluZyA9IGZhbHNlO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBhcG90aGVjYXJ5IHNob3BcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYXBvdGhlY2FyeV9zaG9wJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gV2FybSBjYW5kbGVsaXQgbGFudGVybiBnbG93IGJsb29tc1xuICAgIHRoaXMubGFudGVybkdsb3dzID0gW107XG4gICAgY29uc3QgZ2xvd1NwZWNzID0gW1xuICAgICAgeyBjb2xvcjogMHhmZmIzNDcsIHI6IDk1LCBhbHBoYTogMC4xNCB9LFxuICAgICAgeyBjb2xvcjogMHhmZmNjNjYsIHI6IDExMCwgYWxwaGE6IDAuMTQgfSxcbiAgICAgIHsgY29sb3I6IDB4ZmZhNzNiLCByOiA4NSwgYWxwaGE6IDAuMTIgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3Qgc3BlYyBvZiBnbG93U3BlY3MpIHtcbiAgICAgIGNvbnN0IGFyYyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCBzcGVjLnIsIHNwZWMuY29sb3IsIHNwZWMuYWxwaGEpO1xuICAgICAgYXJjLnNldERlcHRoKDIpO1xuICAgICAgYXJjLnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuICAgICAgdGhpcy5sYW50ZXJuR2xvd3MucHVzaChhcmMpO1xuICAgIH1cblxuICAgIC8vIDMuIEFtYmllbnQgZ29sZGVuIGFsY2hlbWljYWwgZHVzdCBtb3Rlc1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5jaXJjbGUoXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgdGhpcy5zY2FsZS53aWR0aCksXG4gICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgdGhpcy5zY2FsZS5oZWlnaHQpLFxuICAgICAgICBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS40LCAzLjIpLFxuICAgICAgICAweGZkZTY4YSxcbiAgICAgICAgMC4zNVxuICAgICAgKTtcbiAgICAgIHNwcml0ZS5zZXREZXB0aCg1KTtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTgsIDgpLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0xMiwgLTMpLFxuICAgICAgICBiYXNlQWxwaGE6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjE4LCAwLjQ1KSxcbiAgICAgICAgcGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA0LiBJbnRlcmFjdGl2ZSBCcmFzcyBCYWxhbmNlIFNjYWxlXG4gICAgdGhpcy5zY2FsZVJpZyA9IG5ldyBTY2FsZVJpZyh0aGlzLCAoc2lkZSwga2luZCwgdmFsdWUsIHdvcmxkUG9zKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVNpbmdsZUl0ZW1UYXAoc2lkZSwga2luZCwgdmFsdWUsIHdvcmxkUG9zKTtcbiAgICB9KTtcblxuICAgIC8vIDUuIEhpbnQgV2lzcCBjb21wYW5pb24gKGluaXRpYWxseSBoaWRkZW4gb2ZmLXNjcmVlbilcbiAgICB0aGlzLndpc3BDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMjgpLnNldEFscGhhKDApO1xuICAgIHRoaXMud2lzcEdsb3cgPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgNDIsIDB4N2VlOGZhLCAwLjI1KTtcbiAgICB0aGlzLndpc3BHbG93LnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuICAgIHRoaXMud2lzcFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdoaW50X3dpc3AnKS5zZXRTY2FsZSgwLjMyKTtcbiAgICB0aGlzLndpc3BDb250YWluZXIuYWRkKFt0aGlzLndpc3BHbG93LCB0aGlzLndpc3BTcHJpdGVdKTtcblxuICAgIC8vIDYuIEhVRCBDb250cm9sbGVyXG4gICAgdGhpcy5odWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25SZXBsYXk6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblN1YnRyYWN0OiAoYW1vdW50KSA9PiB0aGlzLmFwcGx5U3VidHJhY3QoYW1vdW50KSxcbiAgICAgIG9uRGl2aWRlOiAoZGl2aXNvcikgPT4gdGhpcy5hcHBseURpdmlkZShkaXZpc29yKSxcbiAgICAgIG9uVG9nZ2xlSGludDogKCkgPT4gdGhpcy50b2dnbGVIaW50KCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSBnYW1lQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgICB9LFxuICAgIH0pO1xuICAgIHRoaXMuaHVkLnNldE11dGVkKGdhbWVBdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gSW5pdGlhbCBsaXZlIHByZXZpZXcgb24gc2NhbGUgYmVoaW5kIFRpdGxlIHNjcmVlblxuICAgIHRoaXMubG9hZFB1enpsZVN0YXRlKDAsIGZhbHNlKTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIFByZWxvYWQgYXVkaW8gJiBoeWRyYXRlIHNhdmVkIGJlc3Qgc2NvcmVcbiAgICBnYW1lQXVkaW8ucHJlbG9hZCgpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICAvLyBDbGVhbnVwIG9uIHNodXRkb3duXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMudW5zdWJBdXRvU2F2ZSkge1xuICAgICAgICB0aGlzLnVuc3ViQXV0b1NhdmUoKTtcbiAgICAgICAgdGhpcy51bnN1YkF1dG9TYXZlID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIHRoaXMuc2NhbGVSaWcuZGVzdHJveSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3Qgc2F2ZWQgPSBhd2FpdCBsb2FkU3RhdGU8U2F2ZURhdGE+KCdhbGNoZW1pc3RfYmFsYW5jZV9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChzYXZlZCAmJiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuYmVzdENvaW5zKSkge1xuICAgICAgICB0aGlzLmJlc3RDb2lucyA9IE1hdGgubWF4KDAsIE1hdGguZmxvb3Ioc2F2ZWQuYmVzdENvaW5zKSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICB0aGlzLmJlc3RDb2lucyA9IDA7XG4gICAgfVxuXG4gICAgdGhpcy5odWQuc2V0UmVhZHkodGhpcy5iZXN0Q29pbnMpO1xuXG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIGJlc3RDb2luczogTWF0aC5tYXgodGhpcy5iZXN0Q29pbnMsIHRoaXMuY29pbnMpLFxuICAgICAgICBwdXp6bGVzQ29tcGxldGVkOiB0aGlzLnB1enpsZUluZGV4LFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwLCBrZXk6ICdhbGNoZW1pc3RfYmFsYW5jZV9zYXZlJyB9XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlMYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSB8fCAhdGhpcy5zY2FsZVJpZykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZCBpbWFnZSBjbGVhbmx5XG4gICAgY29uc3QgdGV4VyA9IDIwNDg7XG4gICAgY29uc3QgdGV4SCA9IDEwMjQ7XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHdpZHRoIC8gdGV4VywgaGVpZ2h0IC8gdGV4SCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHdpZHRoICogMC41LCBoZWlnaHQgKiAwLjUpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIEFuY2hvciB3YXJtIGxhbnRlcm4gYmxvb21zIHRvIGxhbnRlcm4gcG9zaXRpb25zIGluIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5sYW50ZXJuR2xvd3MubGVuZ3RoID49IDMpIHtcbiAgICAgIHRoaXMubGFudGVybkdsb3dzWzBdLnNldFBvc2l0aW9uKHdpZHRoICogMC4zNiwgaGVpZ2h0ICogMC4yNSk7XG4gICAgICB0aGlzLmxhbnRlcm5HbG93c1sxXS5zZXRQb3NpdGlvbih3aWR0aCAqIDAuNjUsIGhlaWdodCAqIDAuMjQpO1xuICAgICAgdGhpcy5sYW50ZXJuR2xvd3NbMl0uc2V0UG9zaXRpb24od2lkdGggKiAwLjIyLCBoZWlnaHQgKiAwLjQyKTtcbiAgICB9XG5cbiAgICAvLyBTY2FsZSByaWcgbGF5b3V0XG4gICAgdGhpcy5zY2FsZVJpZy5sYXlvdXQod2lkdGgsIGhlaWdodCk7XG5cbiAgICAvLyBQb3NpdGlvbiBIaW50IFdpc3AgbmVhciB0b3AtcmlnaHQgYmVzaWRlIHRoZSBzY2FsZVxuICAgIGNvbnN0IHdpc3BYID0gTWF0aC5taW4od2lkdGggLSA3NCwgd2lkdGggKiAwLjUgKyBNYXRoLm1pbigyODAsIHdpZHRoICogMC4zNCkpO1xuICAgIGNvbnN0IHdpc3BZID0gaGVpZ2h0IDwgNDcwID8gMTE1IDogMTc1O1xuICAgIHRoaXMud2lzcENvbnRhaW5lci5zZXRQb3NpdGlvbih3aXNwWCwgd2lzcFkpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBnYW1lQXVkaW8ucGxheSgnY2xpY2snKTtcblxuICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnB1enpsZUluZGV4ID0gMDtcbiAgICB0aGlzLmNvaW5zID0gMDtcbiAgICB0aGlzLnBlcmZlY3RTb2x2ZXMgPSAwO1xuICAgIHRoaXMuaXNBbmltYXRpbmcgPSBmYWxzZTtcblxuICAgIHRoaXMuaHVkLnNldENvaW5zKDAsIGZhbHNlKTtcbiAgICB0aGlzLmh1ZC5zZXRTY3JlZW4oJ3BsYXlpbmcnKTtcbiAgICB0aGlzLmxvYWRQdXp6bGVTdGF0ZSgwLCB0cnVlKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZFB1enpsZVN0YXRlKGluZGV4OiBudW1iZXIsIGFuaW1hdGVEcm9wOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgcHV6emxlID0gUFVaWkxFU1tpbmRleF07XG4gICAgdGhpcy5wdXp6bGVJbmRleCA9IGluZGV4O1xuICAgIHRoaXMubWlzdGFrZXNPblB1enpsZSA9IDA7XG4gICAgdGhpcy5oaW50VmlzaWJsZSA9IGZhbHNlO1xuICAgIHRoaXMuaXNBbmltYXRpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmhpZGVXaXNwVmlzdWFsKCk7XG5cbiAgICB0aGlzLnBhbnMgPSB7XG4gICAgICBsZWZ0UG91Y2hlczogcHV6emxlLnBvdWNoZXMsXG4gICAgICBsZWZ0R3JhbXM6IHB1enpsZS5sZWZ0R3JhbXMsXG4gICAgICByaWdodFBvdWNoZXM6IDAsXG4gICAgICByaWdodEdyYW1zOiBwdXp6bGUucmlnaHRHcmFtcyxcbiAgICB9O1xuXG4gICAgdGhpcy5zY2FsZVJpZy5zZXRQYW5zKHRoaXMucGFucywgYW5pbWF0ZURyb3ApO1xuICAgIHRoaXMuaHVkLnNldFB1enpsZShwdXp6bGUsIGluZGV4LCBQVVpaTEVTLmxlbmd0aCwgdGhpcy5wYW5zKTtcbiAgICB0aGlzLmh1ZC5zZXRCdXR0b25zRW5hYmxlZCh0cnVlKTtcbiAgICBpZiAoYW5pbWF0ZURyb3ApIHtcbiAgICAgIGdhbWVBdWRpby5wbGF5KCdjbGluaycsIHsgcmF0ZTogMS4wNSB9KTtcbiAgICB9XG4gIH1cblxuICAvKipcbiAgICogQ2xpY2tpbmcvdGFwcGluZyBhIHNpbmdsZSB3ZWlnaHQgb3IgcG91Y2ggb24gT05FIHBhbiB0ZXN0cyBiYWxhbmNlIGFuZCB0cmlnZ2VycyBhIHZpb2xlbnQgdGlwIVxuICAgKi9cbiAgcHVibGljIGhhbmRsZVNpbmdsZUl0ZW1UYXAoXG4gICAgc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0JyxcbiAgICBraW5kOiAncG91Y2gnIHwgJ3dlaWdodCcsXG4gICAgdmFsdWU6IG51bWJlcixcbiAgICB3b3JsZFBvcz86IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVxuICApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycgfHwgdGhpcy5pc0FuaW1hdGluZykgcmV0dXJuO1xuXG4gICAgdGhpcy5pc0FuaW1hdGluZyA9IHRydWU7XG4gICAgdGhpcy5odWQuc2V0QnV0dG9uc0VuYWJsZWQoZmFsc2UpO1xuICAgIHRoaXMubWlzdGFrZXNPblB1enpsZSArPSAxO1xuXG4gICAgLy8gUmVtb3ZpbmcgZnJvbSBsZWZ0IG1ha2VzIHJpZ2h0IGhlYXZpZXI7IHJlbW92aW5nIGZyb20gcmlnaHQgbWFrZXMgbGVmdCBoZWF2aWVyXG4gICAgY29uc3QgaGVhdnlTaWRlOiAnbGVmdCcgfCAncmlnaHQnID0gc2lkZSA9PT0gJ2xlZnQnID8gJ3JpZ2h0JyA6ICdsZWZ0JztcbiAgICBjb25zdCBpdGVtTGFiZWwgPSBraW5kID09PSAncG91Y2gnID8gJ2EgbXlzdGVyeSBwb3VjaCcgOiBgdGhlICR7dmFsdWV9ZyB3ZWlnaHRgO1xuXG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ3dvYmJsZScpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzUpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUVxdWF0aW9uKHRoaXMucGFucywgJ2Vycm9yJyk7XG4gICAgdGhpcy5odWQuc2hvd1RvYXN0KFxuICAgICAgYFVuYmFsYW5jZWQhIFJlbW92aW5nICR7aXRlbUxhYmVsfSBmcm9tIG9ubHkgb25lIHBhbiB0aXBzIHRoZSBzY2FsZSFgLFxuICAgICAgJ3dhcm4nLFxuICAgICAgMjYwMFxuICAgICk7XG5cbiAgICB0aGlzLnNjYWxlUmlnLnBsYXlXb2JibGUoaGVhdnlTaWRlLCB3b3JsZFBvcywgKCkgPT4ge1xuICAgICAgdGhpcy5pc0FuaW1hdGluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5odWQudXBkYXRlRXF1YXRpb24odGhpcy5wYW5zLCAnbm9ybWFsJyk7XG4gICAgICB0aGlzLmh1ZC5zZXRCdXR0b25zRW5hYmxlZCh0cnVlKTtcbiAgICAgIHRoaXMuY2hlY2tBdXRvSGludCgpO1xuICAgIH0pO1xuICB9XG5cbiAgLyoqXG4gICAqIFBhaXJlZCBzdWJ0cmFjdGlvbjogcmVtb3ZlcyBgYW1vdW50YCBncmFtcyBmcm9tIEJPVEggcGFucyBzaW11bHRhbmVvdXNseS5cbiAgICovXG4gIHB1YmxpYyBhcHBseVN1YnRyYWN0KGFtb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNBbmltYXRpbmcpIHJldHVybjtcbiAgICBnYW1lQXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGlmIChhbW91bnQgPD0gMCkgcmV0dXJuO1xuXG4gICAgLy8gQ2hlY2sgaWYgQk9USCBwYW5zIGhhdmUgYXQgbGVhc3QgYGFtb3VudGAga25vd24gZ3JhbXMgdG8gcmVtb3ZlXG4gICAgaWYgKHRoaXMucGFucy5sZWZ0R3JhbXMgPCBhbW91bnQgfHwgdGhpcy5wYW5zLnJpZ2h0R3JhbXMgPCBhbW91bnQpIHtcbiAgICAgIHRoaXMudHJpZ2dlckludmFsaWRPcGVyYXRpb24oXG4gICAgICAgIHRoaXMucGFucy5sZWZ0R3JhbXMgPT09IDBcbiAgICAgICAgICA/IGBObyBsb29zZSBncmFtIHdlaWdodHMgYmVzaWRlIHghIFRyeSBzcGxpdHRpbmcgYm90aCBwYW5zIChcdTAwRjcpIGluc3RlYWQuYFxuICAgICAgICAgIDogYENhbid0IHN1YnRyYWN0ICR7YW1vdW50fWcgZnJvbSBib3RoIHBhbnMgXHUyMDE0IG9ubHkgJHt0aGlzLnBhbnMubGVmdEdyYW1zfWcgaXMgYmVzaWRlIHghYCxcbiAgICAgICAgJ3JpZ2h0J1xuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmlzQW5pbWF0aW5nID0gdHJ1ZTtcbiAgICB0aGlzLmh1ZC5zZXRCdXR0b25zRW5hYmxlZChmYWxzZSk7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ3JlbW92ZScpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuXG4gICAgdGhpcy5zY2FsZVJpZy5wbGF5UGFpcmVkU3VidHJhY3QoXG4gICAgICBhbW91bnQsXG4gICAgICAoKSA9PiB7XG4gICAgICAgIHRoaXMucGFucyA9IHtcbiAgICAgICAgICAuLi50aGlzLnBhbnMsXG4gICAgICAgICAgbGVmdEdyYW1zOiB0aGlzLnBhbnMubGVmdEdyYW1zIC0gYW1vdW50LFxuICAgICAgICAgIHJpZ2h0R3JhbXM6IHRoaXMucGFucy5yaWdodEdyYW1zIC0gYW1vdW50LFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNjYWxlUmlnLnNldFBhbnModGhpcy5wYW5zLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuaHVkLnVwZGF0ZUVxdWF0aW9uKHRoaXMucGFucywgJ25vcm1hbCcpO1xuICAgICAgfSxcbiAgICAgICgpID0+IHtcbiAgICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KGBCYWxhbmNlZCEgU3VidHJhY3RlZCAke2Ftb3VudH1nIGZyb20gYm90aCBwYW5zLmAsICdnb29kJywgMjAwMCk7XG4gICAgICAgIHRoaXMuY2hlY2tXaW5PckNvbnRpbnVlKCk7XG4gICAgICB9XG4gICAgKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBQYWlyZWQgZGl2aXNpb24gLyBwYXJ0aXRpb25pbmc6IHNwbGl0cyBCT1RIIHBhbnMgaW50byBgZGl2aXNvcmAgZXF1YWwgZ3JvdXBzIHNpbXVsdGFuZW91c2x5LlxuICAgKi9cbiAgcHVibGljIGFwcGx5RGl2aWRlKGRpdmlzb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzQW5pbWF0aW5nKSByZXR1cm47XG4gICAgZ2FtZUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAoZGl2aXNvciA8PSAxKSByZXR1cm47XG5cbiAgICAvLyBGb3Igb25lLXN0ZXAgR3JhZGUgNiBlcXVhdGlvbnM6IG11c3QgZXZlbmx5IGRpdmlkZSBwb3VjaGVzIEFORCBncmFtcyBvbiBib3RoIHBhbnNcbiAgICBjb25zdCBjYW5EaXZpZGUgPVxuICAgICAgdGhpcy5wYW5zLmxlZnRQb3VjaGVzICUgZGl2aXNvciA9PT0gMCAmJlxuICAgICAgdGhpcy5wYW5zLmxlZnRHcmFtcyAlIGRpdmlzb3IgPT09IDAgJiZcbiAgICAgIHRoaXMucGFucy5yaWdodEdyYW1zICUgZGl2aXNvciA9PT0gMCAmJlxuICAgICAgdGhpcy5wYW5zLmxlZnRQb3VjaGVzID49IGRpdmlzb3I7XG5cbiAgICBpZiAoIWNhbkRpdmlkZSkge1xuICAgICAgY29uc3QgbXNnID1cbiAgICAgICAgdGhpcy5wYW5zLmxlZnRHcmFtcyA+IDBcbiAgICAgICAgICA/IGBTdWJ0cmFjdCB0aGUgKyR7dGhpcy5wYW5zLmxlZnRHcmFtc31nIGZyb20gYm90aCBwYW5zIGZpcnN0IWBcbiAgICAgICAgICA6IGBDYW5ub3Qgc3BsaXQgJHt0aGlzLnBhbnMubGVmdFBvdWNoZXN9IHBvdWNoZXMgZXZlbmx5IGludG8gJHtkaXZpc29yfSBlcXVhbCBncm91cHMhYDtcbiAgICAgIHRoaXMudHJpZ2dlckludmFsaWRPcGVyYXRpb24obXNnLCAnbGVmdCcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuaXNBbmltYXRpbmcgPSB0cnVlO1xuICAgIHRoaXMuaHVkLnNldEJ1dHRvbnNFbmFibGVkKGZhbHNlKTtcbiAgICBnYW1lQXVkaW8ucGxheSgncGFydGl0aW9uJyk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxNSk7XG5cbiAgICB0aGlzLnNjYWxlUmlnLnBsYXlQYWlyZWREaXZpZGUoXG4gICAgICBkaXZpc29yLFxuICAgICAgKCkgPT4ge1xuICAgICAgICB0aGlzLnBhbnMgPSB7XG4gICAgICAgICAgbGVmdFBvdWNoZXM6IHRoaXMucGFucy5sZWZ0UG91Y2hlcyAvIGRpdmlzb3IsXG4gICAgICAgICAgbGVmdEdyYW1zOiB0aGlzLnBhbnMubGVmdEdyYW1zIC8gZGl2aXNvcixcbiAgICAgICAgICByaWdodFBvdWNoZXM6IDAsXG4gICAgICAgICAgcmlnaHRHcmFtczogdGhpcy5wYW5zLnJpZ2h0R3JhbXMgLyBkaXZpc29yLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnNjYWxlUmlnLnNldFBhbnModGhpcy5wYW5zLCBmYWxzZSk7XG4gICAgICAgIHRoaXMuaHVkLnVwZGF0ZUVxdWF0aW9uKHRoaXMucGFucywgJ25vcm1hbCcpO1xuICAgICAgfSxcbiAgICAgICgpID0+IHtcbiAgICAgICAgdGhpcy5odWQuc2hvd1RvYXN0KGBCYWxhbmNlZCEgU3BsaXQgYm90aCBwYW5zIGludG8gJHtkaXZpc29yfSBlcXVhbCBncm91cHMuYCwgJ2dvb2QnLCAyMDAwKTtcbiAgICAgICAgdGhpcy5jaGVja1dpbk9yQ29udGludWUoKTtcbiAgICAgIH1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VySW52YWxpZE9wZXJhdGlvbihyZWFzb246IHN0cmluZywgaGVhdnlTaWRlOiAnbGVmdCcgfCAncmlnaHQnKTogdm9pZCB7XG4gICAgdGhpcy5pc0FuaW1hdGluZyA9IHRydWU7XG4gICAgdGhpcy5odWQuc2V0QnV0dG9uc0VuYWJsZWQoZmFsc2UpO1xuICAgIHRoaXMubWlzdGFrZXNPblB1enpsZSArPSAxO1xuXG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ3dvYmJsZScpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzUpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUVxdWF0aW9uKHRoaXMucGFucywgJ2Vycm9yJyk7XG4gICAgdGhpcy5odWQuc2hvd1RvYXN0KHJlYXNvbiwgJ3dhcm4nLCAyNjAwKTtcblxuICAgIHRoaXMuc2NhbGVSaWcucGxheVdvYmJsZShoZWF2eVNpZGUsIHVuZGVmaW5lZCwgKCkgPT4ge1xuICAgICAgdGhpcy5pc0FuaW1hdGluZyA9IGZhbHNlO1xuICAgICAgdGhpcy5odWQudXBkYXRlRXF1YXRpb24odGhpcy5wYW5zLCAnbm9ybWFsJyk7XG4gICAgICB0aGlzLmh1ZC5zZXRCdXR0b25zRW5hYmxlZCh0cnVlKTtcbiAgICAgIHRoaXMuY2hlY2tBdXRvSGludCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja0F1dG9IaW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1pc3Rha2VzT25QdXp6bGUgPj0gMiAmJiAhdGhpcy5oaW50VmlzaWJsZSkge1xuICAgICAgdGhpcy5zaG93SGludCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlSGludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5oaW50VmlzaWJsZSkge1xuICAgICAgdGhpcy5oaW50VmlzaWJsZSA9IGZhbHNlO1xuICAgICAgdGhpcy5oaWRlV2lzcFZpc3VhbCgpO1xuICAgICAgdGhpcy5odWQuaGlkZVdpc3BCdWJibGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaG93SGludCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0hpbnQoKTogdm9pZCB7XG4gICAgdGhpcy5oaW50VmlzaWJsZSA9IHRydWU7XG4gICAgZ2FtZUF1ZGlvLnBsYXkoJ3dpc3AnKTtcbiAgICB0aGlzLmh1ZC5zaG93V2lzcEJ1YmJsZShnZXRIaW50TWVzc2FnZSh0aGlzLnBhbnMpKTtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy53aXNwQ29udGFpbmVyKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy53aXNwQ29udGFpbmVyLFxuICAgICAgYWxwaGE6IDEsXG4gICAgICBzY2FsZTogeyBmcm9tOiAwLjY1LCB0bzogMSB9LFxuICAgICAgZHVyYXRpb246IDM2MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlV2lzcFZpc3VhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy53aXNwQ29udGFpbmVyKTtcbiAgICB0aGlzLndpc3BDb250YWluZXIuc2V0QWxwaGEoMCk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrV2luT3JDb250aW51ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzb2x2ZWQgPVxuICAgICAgdGhpcy5wYW5zLmxlZnRQb3VjaGVzID09PSAxICYmXG4gICAgICB0aGlzLnBhbnMubGVmdEdyYW1zID09PSAwICYmXG4gICAgICB0aGlzLnBhbnMucmlnaHRQb3VjaGVzID09PSAwO1xuXG4gICAgaWYgKCFzb2x2ZWQpIHtcbiAgICAgIHRoaXMuaXNBbmltYXRpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuaHVkLnNldEJ1dHRvbnNFbmFibGVkKHRydWUpO1xuICAgICAgaWYgKHRoaXMuaGludFZpc2libGUpIHtcbiAgICAgICAgdGhpcy5odWQuc2hvd1dpc3BCdWJibGUoZ2V0SGludE1lc3NhZ2UodGhpcy5wYW5zKSk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUHV6emxlIHNvbHZlZCFcbiAgICBjb25zdCByZXdhcmQgPSBNYXRoLm1heCg0MCwgMTAwIC0gdGhpcy5taXN0YWtlc09uUHV6emxlICogMTUpO1xuICAgIGlmICh0aGlzLm1pc3Rha2VzT25QdXp6bGUgPT09IDApIHtcbiAgICAgIHRoaXMucGVyZmVjdFNvbHZlcyArPSAxO1xuICAgIH1cbiAgICB0aGlzLmNvaW5zICs9IHJld2FyZDtcbiAgICB0aGlzLmJlc3RDb2lucyA9IE1hdGgubWF4KHRoaXMuYmVzdENvaW5zLCB0aGlzLmNvaW5zKTtcblxuICAgIHRoaXMuaHVkLnVwZGF0ZUVxdWF0aW9uKHRoaXMucGFucywgJ3NvbHZlZCcpO1xuICAgIHRoaXMuaHVkLmhpZGVXaXNwQnViYmxlKCk7XG4gICAgdGhpcy5oaWRlV2lzcFZpc3VhbCgpO1xuICAgIHRoaXMuaHVkLnNldENvaW5zKHRoaXMuY29pbnMsIHRydWUpO1xuICAgIHRoaXMuaHVkLnNob3dUb2FzdChgSXNvbGF0ZWQgeCA9ICR7dGhpcy5wYW5zLnJpZ2h0R3JhbXN9ISArJHtyZXdhcmR9IGdvbGQgY29pbnMhYCwgJ2dvbGQnLCAyNDAwKTtcbiAgICBnYW1lQXVkaW8ucGxheSgnd2luJyk7XG4gICAgbmF2aWdhdG9yLnZpYnJhdGU/LihbMjAsIDQwLCAyNV0pO1xuXG4gICAgLy8gUGVyc2lzdCBjaGVja3BvaW50XG4gICAgc2F2ZVN0YXRlPFNhdmVEYXRhPignYWxjaGVtaXN0X2JhbGFuY2Vfc2F2ZScsIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBiZXN0Q29pbnM6IHRoaXMuYmVzdENvaW5zLFxuICAgICAgcHV6emxlc0NvbXBsZXRlZDogdGhpcy5wdXp6bGVJbmRleCArIDEsXG4gICAgfSkuY2F0Y2goKCkgPT4ge30pO1xuXG4gICAgdGhpcy5zY2FsZVJpZy5wbGF5SXNvbGF0aW9uQ2VsZWJyYXRpb24odGhpcy5wYW5zLnJpZ2h0R3JhbXMsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnB1enpsZUluZGV4ICsgMSA8IFBVWlpMRVMubGVuZ3RoKSB7XG4gICAgICAgIHRoaXMubG9hZFB1enpsZVN0YXRlKHRoaXMucHV6emxlSW5kZXggKyAxLCB0cnVlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2NyZWVuTW9kZSA9ICdnYW1lb3Zlcic7XG4gICAgICAgIHRoaXMuaXNBbmltYXRpbmcgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5odWQuc2hvd1ZpY3RvcnkodGhpcy5jb2lucywgdGhpcy5wZXJmZWN0U29sdmVzLCBQVVpaTEVTLmxlbmd0aCwgdGhpcy5iZXN0Q29pbnMpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLndpc3BUaW1lICs9IGR0O1xuXG4gICAgLy8gQ2FuZGxlbGlnaHQgd2FybSBmbGlja2VyXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxhbnRlcm5HbG93cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgZyA9IHRoaXMubGFudGVybkdsb3dzW2ldO1xuICAgICAgZy5zZXRBbHBoYSgwLjExICsgMC4wNDUgKiBNYXRoLnNpbih0aGlzLndpc3BUaW1lICogKDMuMiArIGkgKiAwLjcpICsgaSAqIDEuOSkpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGR1c3QgbW90ZXNcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBtLnNwcml0ZS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0uc3ByaXRlLnkgKz0gbS52eSAqIGR0O1xuICAgICAgbS5zcHJpdGUuc2V0QWxwaGEobS5iYXNlQWxwaGEgKiAoMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLndpc3BUaW1lICogMi4xICsgbS5waGFzZSkpKTtcbiAgICAgIGlmIChtLnNwcml0ZS55IDwgLTEwKSB7XG4gICAgICAgIG0uc3ByaXRlLnkgPSBoICsgMTA7XG4gICAgICAgIG0uc3ByaXRlLnggPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDAsIHcpO1xuICAgICAgfVxuICAgICAgaWYgKG0uc3ByaXRlLnggPCAtMTApIG0uc3ByaXRlLnggPSB3ICsgMTA7XG4gICAgICBpZiAobS5zcHJpdGUueCA+IHcgKyAxMCkgbS5zcHJpdGUueCA9IC0xMDtcbiAgICB9XG5cbiAgICAvLyBIaW50IFdpc3AgaG92ZXJpbmcgYm9iXG4gICAgaWYgKHRoaXMud2lzcENvbnRhaW5lci5hbHBoYSA+IDAuMDEpIHtcbiAgICAgIHRoaXMud2lzcFNwcml0ZS55ID0gTWF0aC5zaW4odGhpcy53aXNwVGltZSAqIDMuNCkgKiA3O1xuICAgICAgdGhpcy53aXNwR2xvdy55ID0gdGhpcy53aXNwU3ByaXRlLnk7XG4gICAgICB0aGlzLndpc3BHbG93LnNldFNjYWxlKDAuOTUgKyAwLjEgKiBNYXRoLnNpbih0aGlzLndpc3BUaW1lICogNS4yKSk7XG4gICAgfVxuXG4gICAgLy8gU2NhbGUgcmlnIHBoeXNpY3NcbiAgICB0aGlzLnNjYWxlUmlnLnVwZGF0ZShkdCk7XG5cbiAgICAvLyBPcHRpb25hbCBoYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmdcbiAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA+IDApIHtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duIC09IGR0O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycgJiYgcGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQpIHtcbiAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4zNTtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc0FuaW1hdGluZykge1xuICAgICAgY29uc3QgcHV6emxlID0gUFVaWkxFU1t0aGlzLnB1enpsZUluZGV4XTtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCAmJiBwdXp6bGUuc3ViT3B0aW9uc1swXSAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHRoaXMuZ2FtZXBhZENvb2xkb3duID0gMC4zNTtcbiAgICAgICAgdGhpcy5hcHBseVN1YnRyYWN0KHB1enpsZS5zdWJPcHRpb25zWzBdKTtcbiAgICAgIH0gZWxzZSBpZiAocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQgJiYgcHV6emxlLmRpdk9wdGlvbnNbMF0gIT09IHVuZGVmaW5lZCkge1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIHRoaXMuYXBwbHlEaXZpZGUocHV6emxlLmRpdk9wdGlvbnNbMF0pO1xuICAgICAgfSBlbHNlIGlmIChwYWQuYnV0dG9uc1szXT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMzU7XG4gICAgICAgIHRoaXMudG9nZ2xlSGludCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgcGl2b3QgPSB0aGlzLnNjYWxlUmlnID8gdGhpcy5zY2FsZVJpZy5nZXRQaXZvdFBvc2l0aW9uKCkgOiB7IHg6IDY0MCwgeTogMjYwIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW5Nb2RlLFxuICAgICAgc2NvcmU6IHRoaXMuY29pbnMsXG4gICAgICBjb2luczogdGhpcy5jb2lucyxcbiAgICAgIGJlc3RTY29yZTogdGhpcy5iZXN0Q29pbnMsXG4gICAgICBsaXZlczogMyxcbiAgICAgIGxldmVsOiB0aGlzLnB1enpsZUluZGV4ICsgMSxcbiAgICAgIHRvdGFsTGV2ZWxzOiBQVVpaTEVTLmxlbmd0aCxcbiAgICAgIGVxdWF0aW9uOiBmb3JtYXRFcXVhdGlvblBsYWluKHRoaXMucGFucyksXG4gICAgICBtaXN0YWtlc09uUHV6emxlOiB0aGlzLm1pc3Rha2VzT25QdXp6bGUsXG4gICAgICBwZXJmZWN0U29sdmVzOiB0aGlzLnBlcmZlY3RTb2x2ZXMsXG4gICAgICBoaW50VmlzaWJsZTogdGhpcy5oaW50VmlzaWJsZSxcbiAgICAgIGlzQW5pbWF0aW5nOiB0aGlzLmlzQW5pbWF0aW5nLFxuICAgICAgcGFuczogeyAuLi50aGlzLnBhbnMgfSxcbiAgICAgIHBsYXllcjogeyB4OiBNYXRoLnJvdW5kKHBpdm90LngpLCB5OiBNYXRoLnJvdW5kKHBpdm90LnkpIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgImltcG9ydCB7IFBhblN0YXRlLCBQdXp6bGVEZWYgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFBVWlpMRVM6IFB1enpsZURlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAga2luZDogJ2FkZCcsXG4gICAgcG91Y2hlczogMSxcbiAgICBsZWZ0R3JhbXM6IDMsXG4gICAgcmlnaHRHcmFtczogOCxcbiAgICBzb2x1dGlvbjogNSxcbiAgICBzdWJPcHRpb25zOiBbMSwgMiwgMywgNV0sXG4gICAgZGl2T3B0aW9uczogWzIsIDMsIDRdLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAga2luZDogJ2FkZCcsXG4gICAgcG91Y2hlczogMSxcbiAgICBsZWZ0R3JhbXM6IDUsXG4gICAgcmlnaHRHcmFtczogMTIsXG4gICAgc29sdXRpb246IDcsXG4gICAgc3ViT3B0aW9uczogWzEsIDIsIDUsIDEwXSxcbiAgICBkaXZPcHRpb25zOiBbMiwgMywgNF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBraW5kOiAnbXVsJyxcbiAgICBwb3VjaGVzOiAyLFxuICAgIGxlZnRHcmFtczogMCxcbiAgICByaWdodEdyYW1zOiAxMCxcbiAgICBzb2x1dGlvbjogNSxcbiAgICBzdWJPcHRpb25zOiBbMSwgMiwgNSwgMTBdLFxuICAgIGRpdk9wdGlvbnM6IFsyLCAzLCA0LCA1XSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGtpbmQ6ICdhZGQnLFxuICAgIHBvdWNoZXM6IDEsXG4gICAgbGVmdEdyYW1zOiA3LFxuICAgIHJpZ2h0R3JhbXM6IDE1LFxuICAgIHNvbHV0aW9uOiA4LFxuICAgIHN1Yk9wdGlvbnM6IFsxLCAyLCA1LCA3XSxcbiAgICBkaXZPcHRpb25zOiBbMiwgMywgNF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBraW5kOiAnbXVsJyxcbiAgICBwb3VjaGVzOiAzLFxuICAgIGxlZnRHcmFtczogMCxcbiAgICByaWdodEdyYW1zOiAxNSxcbiAgICBzb2x1dGlvbjogNSxcbiAgICBzdWJPcHRpb25zOiBbMSwgMywgNSwgMTBdLFxuICAgIGRpdk9wdGlvbnM6IFsyLCAzLCA0LCA1XSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIGtpbmQ6ICdhZGQnLFxuICAgIHBvdWNoZXM6IDEsXG4gICAgbGVmdEdyYW1zOiA5LFxuICAgIHJpZ2h0R3JhbXM6IDIxLFxuICAgIHNvbHV0aW9uOiAxMixcbiAgICBzdWJPcHRpb25zOiBbMSwgMywgNSwgOV0sXG4gICAgZGl2T3B0aW9uczogWzIsIDMsIDRdLFxuICB9LFxuICB7XG4gICAgaWQ6IDcsXG4gICAga2luZDogJ211bCcsXG4gICAgcG91Y2hlczogNCxcbiAgICBsZWZ0R3JhbXM6IDAsXG4gICAgcmlnaHRHcmFtczogMjQsXG4gICAgc29sdXRpb246IDYsXG4gICAgc3ViT3B0aW9uczogWzIsIDQsIDYsIDEwXSxcbiAgICBkaXZPcHRpb25zOiBbMiwgMywgNCwgNl0sXG4gIH0sXG4gIHtcbiAgICBpZDogOCxcbiAgICBraW5kOiAnYWRkJyxcbiAgICBwb3VjaGVzOiAxLFxuICAgIGxlZnRHcmFtczogMTIsXG4gICAgcmlnaHRHcmFtczogMjcsXG4gICAgc29sdXRpb246IDE1LFxuICAgIHN1Yk9wdGlvbnM6IFsyLCA1LCAxMCwgMTJdLFxuICAgIGRpdk9wdGlvbnM6IFsyLCAzLCA1XSxcbiAgfSxcbiAge1xuICAgIGlkOiA5LFxuICAgIGtpbmQ6ICdtdWwnLFxuICAgIHBvdWNoZXM6IDUsXG4gICAgbGVmdEdyYW1zOiAwLFxuICAgIHJpZ2h0R3JhbXM6IDM1LFxuICAgIHNvbHV0aW9uOiA3LFxuICAgIHN1Yk9wdGlvbnM6IFsxLCA1LCA3LCAxMF0sXG4gICAgZGl2T3B0aW9uczogWzIsIDMsIDUsIDddLFxuICB9LFxuICB7XG4gICAgaWQ6IDEwLFxuICAgIGtpbmQ6ICdtdWwnLFxuICAgIHBvdWNoZXM6IDYsXG4gICAgbGVmdEdyYW1zOiAwLFxuICAgIHJpZ2h0R3JhbXM6IDQyLFxuICAgIHNvbHV0aW9uOiA3LFxuICAgIHN1Yk9wdGlvbnM6IFsyLCA2LCA3LCAxMF0sXG4gICAgZGl2T3B0aW9uczogWzIsIDMsIDQsIDZdLFxuICB9LFxuXTtcblxuLyoqXG4gKiBEZWNvbXBvc2VzIGEgZ3JhbSB0b3RhbCBpbnRvIHRhY3RpbGUgYnJhc3Mgd2VpZ2h0cyAoMTBnLCA1ZywgMmcsIDFnKS5cbiAqIEZvciBtdWx0aXBsaWNhdGlvbiBwdXp6bGVzLCBvcHRpb25hbGx5IGdyb3VwcyBuaWNlbHkgYnkgcG91Y2ggY291bnQgd2hlbiBzbWFsbC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGRlY29tcG9zZVdlaWdodHMoZ3JhbXM6IG51bWJlciwgcHJlZmVycmVkR3JvdXBTaXplID0gMCk6IG51bWJlcltdIHtcbiAgaWYgKGdyYW1zIDw9IDApIHJldHVybiBbXTtcbiAgLy8gSWYgd2UgaGF2ZSBhIG11bHRpcGxpY2F0aW9uIHB1enpsZSB3aGVyZSBncmFtcyA9IGsgKiBwZXJHcm91cCBhbmQgayA8PSA2LFxuICAvLyB0cnkgdG8gcmVwcmVzZW50IGVhY2ggZ3JvdXAgY2xlYW5seSBzbyBwYXJ0aXRpb25pbmcgbG9va3MgaW50dWl0aXZlIVxuICBpZiAocHJlZmVycmVkR3JvdXBTaXplID49IDIgJiYgZ3JhbXMgJSBwcmVmZXJyZWRHcm91cFNpemUgPT09IDApIHtcbiAgICBjb25zdCBzaGFyZSA9IGdyYW1zIC8gcHJlZmVycmVkR3JvdXBTaXplO1xuICAgIGNvbnN0IHBlckdyb3VwID0gZGVjb21wb3NlU3RhbmRhcmQoc2hhcmUpO1xuICAgIGlmIChwZXJHcm91cC5sZW5ndGggKiBwcmVmZXJyZWRHcm91cFNpemUgPD0gMTIpIHtcbiAgICAgIGNvbnN0IG91dDogbnVtYmVyW10gPSBbXTtcbiAgICAgIGZvciAobGV0IGcgPSAwOyBnIDwgcHJlZmVycmVkR3JvdXBTaXplOyBnKyspIHtcbiAgICAgICAgb3V0LnB1c2goLi4ucGVyR3JvdXApO1xuICAgICAgfVxuICAgICAgcmV0dXJuIG91dDtcbiAgICB9XG4gIH1cbiAgcmV0dXJuIGRlY29tcG9zZVN0YW5kYXJkKGdyYW1zKTtcbn1cblxuZnVuY3Rpb24gZGVjb21wb3NlU3RhbmRhcmQoZ3JhbXM6IG51bWJlcik6IG51bWJlcltdIHtcbiAgY29uc3QgZGVub21zID0gWzEwLCA1LCAyLCAxXTtcbiAgY29uc3QgcmVzdWx0OiBudW1iZXJbXSA9IFtdO1xuICBsZXQgcmVtID0gTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihncmFtcykpO1xuICBmb3IgKGNvbnN0IGQgb2YgZGVub21zKSB7XG4gICAgd2hpbGUgKHJlbSA+PSBkKSB7XG4gICAgICByZXN1bHQucHVzaChkKTtcbiAgICAgIHJlbSAtPSBkO1xuICAgIH1cbiAgfVxuICByZXR1cm4gcmVzdWx0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U2lkZVRleHQocG91Y2hlczogbnVtYmVyLCBncmFtczogbnVtYmVyLCBpbmNsdWRlVW5pdCA9IGZhbHNlKTogc3RyaW5nIHtcbiAgY29uc3QgcGFydHM6IHN0cmluZ1tdID0gW107XG4gIGlmIChwb3VjaGVzID09PSAxKSBwYXJ0cy5wdXNoKCd4Jyk7XG4gIGVsc2UgaWYgKHBvdWNoZXMgPiAxKSBwYXJ0cy5wdXNoKGAke3BvdWNoZXN9eGApO1xuICBjb25zdCBzdWZmaXggPSBpbmNsdWRlVW5pdCA/ICdnJyA6ICcnO1xuICBpZiAoZ3JhbXMgPiAwIHx8IHBhcnRzLmxlbmd0aCA9PT0gMCkgcGFydHMucHVzaChgJHtncmFtc30ke3N1ZmZpeH1gKTtcbiAgcmV0dXJuIHBhcnRzLmpvaW4oJyArICcpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0RXF1YXRpb25QbGFpbihwYW5zOiBQYW5TdGF0ZSk6IHN0cmluZyB7XG4gIHJldHVybiBgJHtmb3JtYXRTaWRlVGV4dChwYW5zLmxlZnRQb3VjaGVzLCBwYW5zLmxlZnRHcmFtcyl9ID0gJHtmb3JtYXRTaWRlVGV4dChwYW5zLnJpZ2h0UG91Y2hlcywgcGFucy5yaWdodEdyYW1zKX1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0RXF1YXRpb25IdG1sKHBhbnM6IFBhblN0YXRlKTogc3RyaW5nIHtcbiAgY29uc3QgZm10U2lkZSA9IChwOiBudW1iZXIsIGc6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IHNlZ3M6IHN0cmluZ1tdID0gW107XG4gICAgaWYgKHAgPT09IDEpIHNlZ3MucHVzaCgnPHNwYW4gY2xhc3M9XCJ2YXIteFwiPng8L3NwYW4+Jyk7XG4gICAgZWxzZSBpZiAocCA+IDEpIHNlZ3MucHVzaChgJHtwfTxzcGFuIGNsYXNzPVwidmFyLXhcIj54PC9zcGFuPmApO1xuICAgIGlmIChnID4gMCB8fCBzZWdzLmxlbmd0aCA9PT0gMCkgc2Vncy5wdXNoKGAke2d9YCk7XG4gICAgcmV0dXJuIHNlZ3Muam9pbignICsgJyk7XG4gIH07XG4gIHJldHVybiBgJHtmbXRTaWRlKHBhbnMubGVmdFBvdWNoZXMsIHBhbnMubGVmdEdyYW1zKX0gPHNwYW4gY2xhc3M9XCJlcS1zaWduXCI+PTwvc3Bhbj4gJHtmbXRTaWRlKHBhbnMucmlnaHRQb3VjaGVzLCBwYW5zLnJpZ2h0R3JhbXMpfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRIaW50TWVzc2FnZShwYW5zOiBQYW5TdGF0ZSk6IHN0cmluZyB7XG4gIGlmIChwYW5zLmxlZnRHcmFtcyA+IDApIHtcbiAgICByZXR1cm4gYFBzc3QuLi4gdGhlcmUgaXMgKyAke3BhbnMubGVmdEdyYW1zfWcgYmVzaWRlIHguIFRyeSBzdWJ0cmFjdGluZyAke3BhbnMubGVmdEdyYW1zfWcgZnJvbSBib3RoIHBhbnMhYDtcbiAgfVxuICBpZiAocGFucy5sZWZ0UG91Y2hlcyA+IDEpIHtcbiAgICByZXR1cm4gYFBzc3QuLi4geW91IGhhdmUgJHtwYW5zLmxlZnRQb3VjaGVzfSBwb3VjaGVzIG9mIHghIFRyeSBzcGxpdHRpbmcgYm90aCBwYW5zIGludG8gJHtwYW5zLmxlZnRQb3VjaGVzfSBlcXVhbCBncm91cHMgKFx1MDBGNyAke3BhbnMubGVmdFBvdWNoZXN9KSFgO1xuICB9XG4gIHJldHVybiAnVGhlIG15c3RlcnkgcG91Y2ggeCBpcyBhbHJlYWR5IGlzb2xhdGVkISc7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgUGFuU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGRlY29tcG9zZVdlaWdodHMsIGZvcm1hdFNpZGVUZXh0IH0gZnJvbSAnLi9wdXp6bGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBQYW5JdGVtVmlzdWFsIHtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBraW5kOiAncG91Y2gnIHwgJ3dlaWdodCc7XG4gIHZhbHVlOiBudW1iZXI7XG4gIHNpZGU6ICdsZWZ0JyB8ICdyaWdodCc7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIGdsb3c/OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xufVxuXG5leHBvcnQgY2xhc3MgU2NhbGVSaWcge1xuICBwcml2YXRlIHNjZW5lOiBQaGFzZXIuU2NlbmU7XG4gIHByaXZhdGUgcm9vdDogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBiYXNlU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmVhbUNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBiZWFtR3JhcGhpY3M6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkaWFsR3JhcGhpY3M6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBuZWVkbGVHcmFwaGljczogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgbGVmdFBhbkNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSByaWdodFBhbkNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBsZWZ0UGFuU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRQYW5TcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsZWZ0SXRlbXNDb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgcmlnaHRJdGVtc0NvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBsZWZ0RGl2aWRlckdyYXBoaWNzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmlnaHREaXZpZGVyR3JhcGhpY3M6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGxlZnRMYWJlbEJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGVmdExhYmVsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmlnaHRMYWJlbEJnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmlnaHRMYWJlbFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIHByaXZhdGUgdG9uZ3NTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBmeExheWVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuXG4gIHByaXZhdGUgaXRlbXM6IFBhbkl0ZW1WaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRQYW5zOiBQYW5TdGF0ZSA9IHtcbiAgICBsZWZ0UG91Y2hlczogMSxcbiAgICBsZWZ0R3JhbXM6IDMsXG4gICAgcmlnaHRQb3VjaGVzOiAwLFxuICAgIHJpZ2h0R3JhbXM6IDgsXG4gIH07XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5IChpbiByb290LWxvY2FsIGNvb3JkaW5hdGVzIHdoZXJlICgwLCAwKSBpcyBmdWxjcnVtIHBpdm90KVxuICBwcml2YXRlIGhhbGZCZWFtID0gMTk1O1xuICBwcml2YXRlIHBhblNjYWxlID0gMC40ODtcbiAgcHJpdmF0ZSBzY2FsZUZhY3RvciA9IDE7XG4gIHByaXZhdGUgcGl2b3RYID0gNjQwO1xuICBwcml2YXRlIHBpdm90WSA9IDI2MDtcblxuICAvLyBQaHlzaWNzIC8gYW5pbWF0aW9uIHN0YXRlXG4gIHByaXZhdGUgYmVhbUFuZ2xlID0gMDsgLy8gcmFkaWFuc1xuICBwcml2YXRlIHRhcmdldEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBpZGxlVGltZSA9IDA7XG4gIHByaXZhdGUgd29iYmxlQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgd29iYmxlRWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgd29iYmxlRHVyYXRpb24gPSAxLjE1O1xuICBwcml2YXRlIHdvYmJsZURpciA9IDE7IC8vICsxIHRpcHMgcmlnaHQgZG93biwgLTEgdGlwcyBsZWZ0IGRvd25cbiAgcHJpdmF0ZSBwYW5Td2luZyA9IDA7XG5cbiAgcHJpdmF0ZSB0b25nc0ZvbGxvd2luZ1BvaW50ZXIgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0b25nc092ZXJyaWRlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBvblNpbmdsZUl0ZW1DbGlja2VkOiAoc2lkZTogJ2xlZnQnIHwgJ3JpZ2h0Jywga2luZDogJ3BvdWNoJyB8ICd3ZWlnaHQnLCB2YWx1ZTogbnVtYmVyLCB3b3JsZFBvczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9KSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKFxuICAgIHNjZW5lOiBQaGFzZXIuU2NlbmUsXG4gICAgb25TaW5nbGVJdGVtQ2xpY2tlZDogKHNpZGU6ICdsZWZ0JyB8ICdyaWdodCcsIGtpbmQ6ICdwb3VjaCcgfCAnd2VpZ2h0JywgdmFsdWU6IG51bWJlciwgd29ybGRQb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSkgPT4gdm9pZFxuICApIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5vblNpbmdsZUl0ZW1DbGlja2VkID0gb25TaW5nbGVJdGVtQ2xpY2tlZDtcblxuICAgIHRoaXMucm9vdCA9IHNjZW5lLmFkZC5jb250YWluZXIoNjQwLCAyNjApO1xuICAgIHRoaXMucm9vdC5zZXREZXB0aCgxMCk7XG5cbiAgICAvLyBDZW50cmFsIG9ybmF0ZSBicmFzcyBwaWxsYXIgYmFzZVxuICAgIC8vIEluIHNjYWxlX2Jhc2UucG5nICgyNTZ4NTEyKSwgcGl2b3QgcmluZyBjZW50ZXIgaXMgYXJvdW5kIHkgPSAxMTUgLyA1MTIgPSAwLjIyNVxuICAgIHRoaXMuYmFzZVNwcml0ZSA9IHNjZW5lLmFkZC5pbWFnZSgwLCAwLCAnc2NhbGVfYmFzZScpO1xuICAgIHRoaXMuYmFzZVNwcml0ZS5zZXRPcmlnaW4oMC41LCAwLjIyNSk7XG4gICAgdGhpcy5yb290LmFkZCh0aGlzLmJhc2VTcHJpdGUpO1xuXG4gICAgLy8gU3VidGxlIGJyYXNzIGRlZ3JlZSBkaWFsIGJlaGluZCBmdWxjcnVtXG4gICAgdGhpcy5kaWFsR3JhcGhpY3MgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJvb3QuYWRkKHRoaXMuZGlhbEdyYXBoaWNzKTtcblxuICAgIC8vIFBpdm90aW5nIGJyYXNzIGJlYW0gY29udGFpbmVyXG4gICAgdGhpcy5iZWFtQ29udGFpbmVyID0gc2NlbmUuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLmJlYW1HcmFwaGljcyA9IHNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubmVlZGxlR3JhcGhpY3MgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmJlYW1Db250YWluZXIuYWRkKFt0aGlzLmJlYW1HcmFwaGljcywgdGhpcy5uZWVkbGVHcmFwaGljc10pO1xuICAgIHRoaXMucm9vdC5hZGQodGhpcy5iZWFtQ29udGFpbmVyKTtcblxuICAgIC8vIExlZnQgJiBSaWdodCBzdXNwZW5kZWQgcGFuc1xuICAgIC8vIEluIHNjYWxlX3Bhbi5wbmcgKDUxMng1MTIpLCBoYW5naW5nIHJpbmcgY2VudGVyIGlzIGFyb3VuZCB5ID0gMTQ2IC8gNTEyID0gMC4yODVcbiAgICB0aGlzLmxlZnRQYW5Db250YWluZXIgPSBzY2VuZS5hZGQuY29udGFpbmVyKC10aGlzLmhhbGZCZWFtLCAwKTtcbiAgICB0aGlzLmxlZnRQYW5TcHJpdGUgPSBzY2VuZS5hZGQuaW1hZ2UoMCwgMCwgJ3NjYWxlX3BhbicpO1xuICAgIHRoaXMubGVmdFBhblNwcml0ZS5zZXRPcmlnaW4oMC41LCAwLjI4NSk7XG4gICAgdGhpcy5sZWZ0SXRlbXNDb250YWluZXIgPSBzY2VuZS5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMubGVmdERpdmlkZXJHcmFwaGljcyA9IHNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMubGVmdExhYmVsQmcgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmxlZnRMYWJlbFRleHQgPSBzY2VuZS5hZGQudGV4dCgwLCAwLCAneCArIDMnLCB7XG4gICAgICBmb250RmFtaWx5OiAnTWVkaWV2YWxTaGFycCwgU3BlY3RyYWwsIHNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICBjb2xvcjogJyNmZmY2ZGYnLFxuICAgICAgc3Ryb2tlOiAnIzI0MTMwYScsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5sZWZ0UGFuQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLmxlZnRQYW5TcHJpdGUsXG4gICAgICB0aGlzLmxlZnRJdGVtc0NvbnRhaW5lcixcbiAgICAgIHRoaXMubGVmdERpdmlkZXJHcmFwaGljcyxcbiAgICAgIHRoaXMubGVmdExhYmVsQmcsXG4gICAgICB0aGlzLmxlZnRMYWJlbFRleHQsXG4gICAgXSk7XG5cbiAgICB0aGlzLnJpZ2h0UGFuQ29udGFpbmVyID0gc2NlbmUuYWRkLmNvbnRhaW5lcih0aGlzLmhhbGZCZWFtLCAwKTtcbiAgICB0aGlzLnJpZ2h0UGFuU3ByaXRlID0gc2NlbmUuYWRkLmltYWdlKDAsIDAsICdzY2FsZV9wYW4nKTtcbiAgICB0aGlzLnJpZ2h0UGFuU3ByaXRlLnNldE9yaWdpbigwLjUsIDAuMjg1KTtcbiAgICB0aGlzLnJpZ2h0SXRlbXNDb250YWluZXIgPSBzY2VuZS5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMucmlnaHREaXZpZGVyR3JhcGhpY3MgPSBzY2VuZS5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnJpZ2h0TGFiZWxCZyA9IHNjZW5lLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMucmlnaHRMYWJlbFRleHQgPSBzY2VuZS5hZGQudGV4dCgwLCAwLCAnOCcsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdNZWRpZXZhbFNoYXJwLCBTcGVjdHJhbCwgc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgIGNvbG9yOiAnI2ZmZjZkZicsXG4gICAgICBzdHJva2U6ICcjMjQxMzBhJyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICB9KS5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLnJpZ2h0UGFuQ29udGFpbmVyLmFkZChbXG4gICAgICB0aGlzLnJpZ2h0UGFuU3ByaXRlLFxuICAgICAgdGhpcy5yaWdodEl0ZW1zQ29udGFpbmVyLFxuICAgICAgdGhpcy5yaWdodERpdmlkZXJHcmFwaGljcyxcbiAgICAgIHRoaXMucmlnaHRMYWJlbEJnLFxuICAgICAgdGhpcy5yaWdodExhYmVsVGV4dCxcbiAgICBdKTtcblxuICAgIHRoaXMucm9vdC5hZGQoW3RoaXMubGVmdFBhbkNvbnRhaW5lciwgdGhpcy5yaWdodFBhbkNvbnRhaW5lcl0pO1xuXG4gICAgLy8gRlggbGF5ZXIgYWJvdmUgcGFuc1xuICAgIHRoaXMuZnhMYXllciA9IHNjZW5lLmFkZC5jb250YWluZXIoMCwgMCk7XG4gICAgdGhpcy5meExheWVyLnNldERlcHRoKDI1KTtcblxuICAgIC8vIFByZWNpc2lvbiBicmFzcyB0b25ncyB2aXN1YWwgY3VlXG4gICAgdGhpcy50b25nc1Nwcml0ZSA9IHNjZW5lLmFkZC5pbWFnZSg2NDAsIDI2MCwgJ2FsY2hlbWlzdF90b25ncycpO1xuICAgIC8vIFRpcHMgYXJlIGF0IHRvcC1yaWdodCBvZiBhbGNoZW1pc3RfdG9uZ3MucG5nOyBmbGlwWCBzbyB0aXBzIHBvaW50IHRvcC1sZWZ0IGxpa2UgYSBuYXR1cmFsIHBvaW50ZXIhXG4gICAgdGhpcy50b25nc1Nwcml0ZS5zZXRGbGlwWCh0cnVlKTtcbiAgICB0aGlzLnRvbmdzU3ByaXRlLnNldE9yaWdpbigwLjEyLCAwLjE0KTtcbiAgICB0aGlzLnRvbmdzU3ByaXRlLnNldERlcHRoKDM1KTtcbiAgICB0aGlzLnRvbmdzU3ByaXRlLnNldEFscGhhKDApO1xuXG4gICAgLy8gRGVza3RvcCBzdWJ0bGUgdG9uZ3MgY3Vyc29yIGN1ZSB3aGVuIGhvdmVyaW5nIG92ZXIgdGhlIHNjYWxlIHpvbmVcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJyk/Lm1hdGNoZXMgPz8gZmFsc2U7XG4gICAgaWYgKCFpc0NvYXJzZSkge1xuICAgICAgc2NlbmUuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnRvbmdzT3ZlcnJpZGUpIHJldHVybjtcbiAgICAgICAgY29uc3QgZHggPSBNYXRoLmFicyhwLnggLSB0aGlzLnBpdm90WCk7XG4gICAgICAgIGNvbnN0IGR5ID0gcC55IC0gdGhpcy5waXZvdFk7XG4gICAgICAgIGNvbnN0IGluU2NhbGVab25lID0gZHggPCB0aGlzLmhhbGZCZWFtICogdGhpcy5zY2FsZUZhY3RvciAqIDEuNTUgJiYgZHkgPiAtNjAgJiYgZHkgPCAyNDAgKiB0aGlzLnNjYWxlRmFjdG9yO1xuICAgICAgICB0aGlzLnRvbmdzRm9sbG93aW5nUG9pbnRlciA9IGluU2NhbGVab25lO1xuICAgICAgICBpZiAoaW5TY2FsZVpvbmUpIHtcbiAgICAgICAgICB0aGlzLnRvbmdzU3ByaXRlLnNldFBvc2l0aW9uKHAueCArIDgsIHAueSArIDgpO1xuICAgICAgICAgIHRoaXMudG9uZ3NTcHJpdGUuc2V0QWxwaGEoMC44OCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy50b25nc1Nwcml0ZS5zZXRBbHBoYSgwKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3QmVhbSgpO1xuICB9XG5cbiAgcHVibGljIGdldFBpdm90UG9zaXRpb24oKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4geyB4OiB0aGlzLnBpdm90WCwgeTogdGhpcy5waXZvdFkgfTtcbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBGaXQgY2xlYW5seSBiZXR3ZWVuIHRoZSB0b3AgZXF1YXRpb24gcGxhcXVlIGFuZCBib3R0b20gYnJhc3MgdG9vbCB0cmF5XG4gICAgY29uc3QgaXNDb21wYWN0SCA9IGhlaWdodCA8IDQ3MDtcbiAgICBjb25zdCB1c2FibGVUb3AgPSBpc0NvbXBhY3RIID8gNjIgOiAxMDg7XG4gICAgY29uc3QgdXNhYmxlQm90dG9tID0gaXNDb21wYWN0SCA/IGhlaWdodCAtIDc0IDogaGVpZ2h0IC0gMTE4O1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxODAsIHVzYWJsZUJvdHRvbSAtIHVzYWJsZVRvcCk7XG4gICAgY29uc3QgdXNhYmxlVyA9IE1hdGgubWF4KDMwMCwgd2lkdGggLSAzNik7XG5cbiAgICAvLyBCYXNlIGRlc2lnbiBzaXplIG9mIHRoZSBmdWxsIHNjYWxlIGlzIH42NjB3IHggMzgwaFxuICAgIGNvbnN0IHNXID0gdXNhYmxlVyAvIDY4MDtcbiAgICBjb25zdCBzSCA9IHVzYWJsZUggLyAzODU7XG4gICAgdGhpcy5zY2FsZUZhY3RvciA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHNXLCBzSCksIDAuNDYsIDEuMTgpO1xuXG4gICAgdGhpcy5waXZvdFggPSB3aWR0aCAqIDAuNTtcbiAgICB0aGlzLnBpdm90WSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjM0O1xuXG4gICAgdGhpcy5yb290LnNldFBvc2l0aW9uKHRoaXMucGl2b3RYLCB0aGlzLnBpdm90WSk7XG4gICAgdGhpcy5yb290LnNldFNjYWxlKHRoaXMuc2NhbGVGYWN0b3IpO1xuXG4gICAgLy8gQmFzZSBwaWxsYXIgc2NhbGluZyBzbyBpdHMgcGVkZXN0YWwgc2l0cyBuZWF0bHkgb24gdGhlIHdvcmtiZW5jaFxuICAgIHRoaXMuYmFzZVNwcml0ZS5zZXRTY2FsZSgwLjY4KTtcbiAgICB0aGlzLnBhblNjYWxlID0gMC41NjtcbiAgICB0aGlzLmxlZnRQYW5TcHJpdGUuc2V0U2NhbGUodGhpcy5wYW5TY2FsZSk7XG4gICAgdGhpcy5yaWdodFBhblNwcml0ZS5zZXRTY2FsZSh0aGlzLnBhblNjYWxlKTtcbiAgICB0aGlzLnRvbmdzU3ByaXRlLnNldFNjYWxlKDAuMzIgKiB0aGlzLnNjYWxlRmFjdG9yKTtcblxuICAgIHRoaXMuZHJhd0JlYW0oKTtcbiAgICB0aGlzLnBvc2l0aW9uUGFucygpO1xuICAgIHRoaXMucmVmcmVzaFBhbkxhYmVscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVhbSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYiA9IHRoaXMuaGFsZkJlYW07XG4gICAgdGhpcy5kaWFsR3JhcGhpY3MuY2xlYXIoKTtcbiAgICAvLyBFbmdyYXZlZCBnb2xkZW4gYXJjIGJlaGluZCBwaXZvdFxuICAgIHRoaXMuZGlhbEdyYXBoaWNzLmxpbmVTdHlsZSgyLjUsIDB4ZThiYzY0LCAwLjU1KTtcbiAgICB0aGlzLmRpYWxHcmFwaGljcy5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmRpYWxHcmFwaGljcy5hcmMoMCwgMCwgNDQsIFBoYXNlci5NYXRoLkRlZ1RvUmFkKC0xNDUpLCBQaGFzZXIuTWF0aC5EZWdUb1JhZCgtMzUpLCBmYWxzZSk7XG4gICAgdGhpcy5kaWFsR3JhcGhpY3Muc3Ryb2tlUGF0aCgpO1xuICAgIC8vIENlbnRlciB0aWNrIG1hcmsgKHBlcmZlY3QgYmFsYW5jZSlcbiAgICB0aGlzLmRpYWxHcmFwaGljcy5saW5lU3R5bGUoMywgMHhmZGU2OGEsIDAuOSk7XG4gICAgdGhpcy5kaWFsR3JhcGhpY3MubGluZUJldHdlZW4oMCwgLTUyLCAwLCAtMzgpO1xuXG4gICAgdGhpcy5iZWFtR3JhcGhpY3MuY2xlYXIoKTtcbiAgICAvLyBTaGFkb3cgdW5kZXIgYmVhbVxuICAgIHRoaXMuYmVhbUdyYXBoaWNzLmZpbGxTdHlsZSgweDFmMTAwNiwgMC40NSk7XG4gICAgdGhpcy5iZWFtR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KC1oYiAtIDYsIC01LCAoaGIgKyA2KSAqIDIsIDE2LCA3KTtcblxuICAgIC8vIE1haW4gYnVybmlzaGVkIGJyYXNzIGJhclxuICAgIHRoaXMuYmVhbUdyYXBoaWNzLmZpbGxTdHlsZSgweGI2N2UyOCwgMSk7XG4gICAgdGhpcy5iZWFtR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KC1oYiAtIDQsIC05LCAoaGIgKyA0KSAqIDIsIDE2LCA3KTtcblxuICAgIC8vIEJyaWdodCBnb2xkZW4gdXBwZXIgc3BlY3VsYXIgaGlnaGxpZ2h0XG4gICAgdGhpcy5iZWFtR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZjdkOThiLCAwLjg1KTtcbiAgICB0aGlzLmJlYW1HcmFwaGljcy5maWxsUm91bmRlZFJlY3QoLWhiICsgNCwgLTcsIChoYiAtIDQpICogMiwgNSwgMyk7XG5cbiAgICAvLyBEZWNvcmF0aXZlIGZsYXJlZCBjZW50ZXIgbWVkYWxsaW9uXG4gICAgdGhpcy5iZWFtR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZDM5ZDQyLCAxKTtcbiAgICB0aGlzLmJlYW1HcmFwaGljcy5maWxsQ2lyY2xlKDAsIDAsIDE4KTtcbiAgICB0aGlzLmJlYW1HcmFwaGljcy5saW5lU3R5bGUoMi41LCAweGZmZTlhNiwgMC45KTtcbiAgICB0aGlzLmJlYW1HcmFwaGljcy5zdHJva2VDaXJjbGUoMCwgMCwgMTgpO1xuICAgIHRoaXMuYmVhbUdyYXBoaWNzLmZpbGxTdHlsZSgweDUyMzExNSwgMSk7XG4gICAgdGhpcy5iZWFtR3JhcGhpY3MuZmlsbENpcmNsZSgwLCAwLCA3KTtcbiAgICB0aGlzLmJlYW1HcmFwaGljcy5maWxsU3R5bGUoMHhmZGU2OGEsIDEpO1xuICAgIHRoaXMuYmVhbUdyYXBoaWNzLmZpbGxDaXJjbGUoMCwgMCwgMy41KTtcblxuICAgIC8vIEVuZCBob29rcyAvIHJpbmdzXG4gICAgZm9yIChjb25zdCBzeCBvZiBbLWhiLCBoYl0pIHtcbiAgICAgIHRoaXMuYmVhbUdyYXBoaWNzLmZpbGxTdHlsZSgweGYzYzk2YiwgMSk7XG4gICAgICB0aGlzLmJlYW1HcmFwaGljcy5maWxsQ2lyY2xlKHN4LCAwLCA5KTtcbiAgICAgIHRoaXMuYmVhbUdyYXBoaWNzLmxpbmVTdHlsZSgyLCAweDVjMzYxNCwgMC45KTtcbiAgICAgIHRoaXMuYmVhbUdyYXBoaWNzLnN0cm9rZUNpcmNsZShzeCwgMCwgOSk7XG4gICAgICB0aGlzLmJlYW1HcmFwaGljcy5maWxsU3R5bGUoMHgyYTE2MGEsIDEpO1xuICAgICAgdGhpcy5iZWFtR3JhcGhpY3MuZmlsbENpcmNsZShzeCwgMCwgMy41KTtcbiAgICB9XG5cbiAgICAvLyBCYWxhbmNlIHBvaW50ZXIgbmVlZGxlIHBvaW50aW5nIHVwd2FyZCBmcm9tIHBpdm90XG4gICAgdGhpcy5uZWVkbGVHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMubmVlZGxlR3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmRlNjhhLCAxKTtcbiAgICB0aGlzLm5lZWRsZUdyYXBoaWNzLmZpbGxUcmlhbmdsZSgtNCwgLTE0LCA0LCAtMTQsIDAsIC00OCk7XG4gICAgdGhpcy5uZWVkbGVHcmFwaGljcy5saW5lU3R5bGUoMS41LCAweDZlNDMxNSwgMC45KTtcbiAgICB0aGlzLm5lZWRsZUdyYXBoaWNzLnN0cm9rZVRyaWFuZ2xlKC00LCAtMTQsIDQsIC0xNCwgMCwgLTQ4KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRQYW5zKHBhbnM6IFBhblN0YXRlLCBhbmltYXRlRHJvcCA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50UGFucyA9IHsgLi4ucGFucyB9O1xuICAgIHRoaXMucmVidWlsZFBhbkl0ZW1zKGFuaW1hdGVEcm9wKTtcbiAgICB0aGlzLnJlZnJlc2hQYW5MYWJlbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFBhbkl0ZW1zKGFuaW1hdGVEcm9wOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sZWZ0SXRlbXNDb250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMucmlnaHRJdGVtc0NvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgdGhpcy5pdGVtcyA9IFtdO1xuXG4gICAgLy8gRGlzaCBmbG9vciBpbiBwYW4tbG9jYWwgY29vcmRzOlxuICAgIC8vIHNjYWxlX3Bhbi5wbmcgaXMgNTEyeDUxMiwgb3JpZ2luIFkgPSAwLjI4NSAtPiBoYW5naW5nIHJpbmcgYXQgeT0wLCBkaXNoIGZsb29yIGF0IHkgPSAoNDMwIC0gMTQ2KSAqIHBhblNjYWxlXG4gICAgY29uc3QgZGlzaEZsb29yWSA9ICg0MzQgLSAxNDYpICogdGhpcy5wYW5TY2FsZTtcblxuICAgIHRoaXMucG9wdWxhdGVTaWRlKCdsZWZ0JywgdGhpcy5sZWZ0SXRlbXNDb250YWluZXIsIHRoaXMuY3VycmVudFBhbnMubGVmdFBvdWNoZXMsIHRoaXMuY3VycmVudFBhbnMubGVmdEdyYW1zLCBkaXNoRmxvb3JZLCBhbmltYXRlRHJvcCk7XG4gICAgdGhpcy5wb3B1bGF0ZVNpZGUoJ3JpZ2h0JywgdGhpcy5yaWdodEl0ZW1zQ29udGFpbmVyLCB0aGlzLmN1cnJlbnRQYW5zLnJpZ2h0UG91Y2hlcywgdGhpcy5jdXJyZW50UGFucy5yaWdodEdyYW1zLCBkaXNoRmxvb3JZLCBhbmltYXRlRHJvcCk7XG4gIH1cblxuICBwcml2YXRlIHBvcHVsYXRlU2lkZShcbiAgICBzaWRlOiAnbGVmdCcgfCAncmlnaHQnLFxuICAgIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcixcbiAgICBwb3VjaGVzOiBudW1iZXIsXG4gICAgZ3JhbXM6IG51bWJlcixcbiAgICBkaXNoRmxvb3JZOiBudW1iZXIsXG4gICAgYW5pbWF0ZURyb3A6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcHJlZmVycmVkR3JvdXAgPSBzaWRlID09PSAncmlnaHQnICYmIHRoaXMuY3VycmVudFBhbnMubGVmdFBvdWNoZXMgPiAxICYmIHRoaXMuY3VycmVudFBhbnMubGVmdEdyYW1zID09PSAwXG4gICAgICA/IHRoaXMuY3VycmVudFBhbnMubGVmdFBvdWNoZXNcbiAgICAgIDogMDtcbiAgICBjb25zdCB3ZWlnaHRzID0gZGVjb21wb3NlV2VpZ2h0cyhncmFtcywgcHJlZmVycmVkR3JvdXApO1xuXG4gICAgdHlwZSBFbnRyeSA9IHsga2luZDogJ3BvdWNoJyB8ICd3ZWlnaHQnOyB2YWx1ZTogbnVtYmVyIH07XG4gICAgY29uc3QgZW50cmllczogRW50cnlbXSA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG91Y2hlczsgaSsrKSBlbnRyaWVzLnB1c2goeyBraW5kOiAncG91Y2gnLCB2YWx1ZTogMSB9KTtcbiAgICBmb3IgKGNvbnN0IHcgb2Ygd2VpZ2h0cykgZW50cmllcy5wdXNoKHsga2luZDogJ3dlaWdodCcsIHZhbHVlOiB3IH0pO1xuXG4gICAgaWYgKGVudHJpZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG5cbiAgICAvLyBBcnJhbmdlIG5lYXRseSBpbiAxIG9yIDIgcm93cyBpbnNpZGUgdGhlIHdpZGUgYnJhc3MgZGlzaFxuICAgIGNvbnN0IG1heFBlclJvdyA9IGVudHJpZXMubGVuZ3RoIDw9IDUgPyBlbnRyaWVzLmxlbmd0aCA6IE1hdGguY2VpbChlbnRyaWVzLmxlbmd0aCAvIDIpO1xuICAgIGNvbnN0IGRpc2hXaWR0aCA9IDE0ODtcblxuICAgIGVudHJpZXMuZm9yRWFjaCgoZW50cnksIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpZHggLyBtYXhQZXJSb3cpO1xuICAgICAgY29uc3QgY29sID0gaWR4ICUgbWF4UGVyUm93O1xuICAgICAgY29uc3QgaXRlbXNJblJvdyA9IHJvdyA9PT0gMCA/IE1hdGgubWluKG1heFBlclJvdywgZW50cmllcy5sZW5ndGgpIDogZW50cmllcy5sZW5ndGggLSBtYXhQZXJSb3c7XG4gICAgICBjb25zdCBzcGFjaW5nID0gaXRlbXNJblJvdyA8PSAxID8gMCA6IE1hdGgubWluKDM2LCBkaXNoV2lkdGggLyBNYXRoLm1heCgxLCBpdGVtc0luUm93IC0gMC4zNSkpO1xuICAgICAgY29uc3QgeCA9IChjb2wgLSAoaXRlbXNJblJvdyAtIDEpIC8gMikgKiBzcGFjaW5nO1xuICAgICAgY29uc3QgeSA9IGRpc2hGbG9vclkgLSByb3cgKiAzMjtcblxuICAgICAgY29uc3QgaXRlbU5vZGUgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIoeCwgYW5pbWF0ZURyb3AgPyB5IC0gMzQgOiB5KTtcbiAgICAgIGxldCBnbG93OiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjIHwgdW5kZWZpbmVkO1xuXG4gICAgICBpZiAoZW50cnkua2luZCA9PT0gJ3BvdWNoJykge1xuICAgICAgICBjb25zdCBzID0gZW50cmllcy5sZW5ndGggPiA1ID8gMC4xNyA6IDAuMjE7XG4gICAgICAgIGdsb3cgPSB0aGlzLnNjZW5lLmFkZC5jaXJjbGUoMCwgLTIwICogKHMgLyAwLjIxKSwgMjQgKiAocyAvIDAuMjEpLCAweGMwODRmYywgMC4yNik7XG4gICAgICAgIGNvbnN0IGltZyA9IHRoaXMuc2NlbmUuYWRkLmltYWdlKDAsIDAsICdteXN0ZXJ5X3BvdWNoJyk7XG4gICAgICAgIGltZy5zZXRPcmlnaW4oMC41LCAwLjk0KTtcbiAgICAgICAgaW1nLnNldFNjYWxlKHMpO1xuXG4gICAgICAgIGNvbnN0IGxibCA9IHRoaXMuc2NlbmUuYWRkLnRleHQoMCwgLTE5ICogKHMgLyAwLjIxKSwgJ3gnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ01lZGlldmFsU2hhcnAsIHNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogZW50cmllcy5sZW5ndGggPiA1ID8gJzE4cHgnIDogJzIycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2ZlZjA4YScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzJlMTA2NScsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KS5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgICBpdGVtTm9kZS5hZGQoW2dsb3csIGltZywgbGJsXSk7XG4gICAgICAgIGltZy5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICAgIGltZy5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgICBwb2ludGVyLmV2ZW50Py5zdG9wUHJvcGFnYXRpb24/LigpO1xuICAgICAgICAgIGNvbnN0IG0gPSBpdGVtTm9kZS5nZXRXb3JsZFRyYW5zZm9ybU1hdHJpeCgpO1xuICAgICAgICAgIHRoaXMub25TaW5nbGVJdGVtQ2xpY2tlZChzaWRlLCAncG91Y2gnLCAxLCB7IHg6IG0udHgsIHk6IG0udHkgLSAyMCB9KTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBiYXNlU2NhbGUgPSBlbnRyeS52YWx1ZSA+PSAxMCA/IDAuMTk1IDogZW50cnkudmFsdWUgPj0gNSA/IDAuMTc1IDogZW50cnkudmFsdWUgPj0gMiA/IDAuMTU1IDogMC4xMzg7XG4gICAgICAgIGNvbnN0IHMgPSBlbnRyaWVzLmxlbmd0aCA+IDYgPyBiYXNlU2NhbGUgKiAwLjg0IDogYmFzZVNjYWxlO1xuICAgICAgICBjb25zdCBpbWcgPSB0aGlzLnNjZW5lLmFkZC5pbWFnZSgwLCAwLCAnYnJhc3Nfd2VpZ2h0Jyk7XG4gICAgICAgIGltZy5zZXRPcmlnaW4oMC41LCAwLjk0KTtcbiAgICAgICAgaW1nLnNldFNjYWxlKHMpO1xuXG4gICAgICAgIGNvbnN0IGxibCA9IHRoaXMuc2NlbmUuYWRkLnRleHQoMCwgLTE3ICogKHMgLyAwLjE3NSksIGAke2VudHJ5LnZhbHVlfWdgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwZWN0cmFsLCBzZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGVudHJpZXMubGVuZ3RoID4gNiA/ICcxMnB4JyA6ICcxNHB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmY4ZTEnLFxuICAgICAgICAgIHN0cm9rZTogJyMyNDExMDYnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMy41LFxuICAgICAgICB9KS5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgICBpdGVtTm9kZS5hZGQoW2ltZywgbGJsXSk7XG4gICAgICAgIGltZy5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgICAgIGltZy5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgICBwb2ludGVyLmV2ZW50Py5zdG9wUHJvcGFnYXRpb24/LigpO1xuICAgICAgICAgIGNvbnN0IG0gPSBpdGVtTm9kZS5nZXRXb3JsZFRyYW5zZm9ybU1hdHJpeCgpO1xuICAgICAgICAgIHRoaXMub25TaW5nbGVJdGVtQ2xpY2tlZChzaWRlLCAnd2VpZ2h0JywgZW50cnkudmFsdWUsIHsgeDogbS50eCwgeTogbS50eSAtIDE2IH0pO1xuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgY29udGFpbmVyLmFkZChpdGVtTm9kZSk7XG4gICAgICB0aGlzLml0ZW1zLnB1c2goe1xuICAgICAgICBjb250YWluZXI6IGl0ZW1Ob2RlLFxuICAgICAgICBraW5kOiBlbnRyeS5raW5kLFxuICAgICAgICB2YWx1ZTogZW50cnkudmFsdWUsXG4gICAgICAgIHNpZGUsXG4gICAgICAgIGJhc2VYOiB4LFxuICAgICAgICBiYXNlWTogeSxcbiAgICAgICAgZ2xvdyxcbiAgICAgIH0pO1xuXG4gICAgICBpZiAoYW5pbWF0ZURyb3ApIHtcbiAgICAgICAgaXRlbU5vZGUuc2V0QWxwaGEoMCk7XG4gICAgICAgIHRoaXMuc2NlbmUudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogaXRlbU5vZGUsXG4gICAgICAgICAgeSxcbiAgICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgICBkdXJhdGlvbjogMjgwLFxuICAgICAgICAgIGRlbGF5OiBpZHggKiAyNCxcbiAgICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hQYW5MYWJlbHMoKTogdm9pZCB7XG4gICAgY29uc3QgbGFiZWxZID0gKDQ5NiAtIDE0NikgKiB0aGlzLnBhblNjYWxlICsgMTg7XG4gICAgY29uc3QgZHJhd1BpbGwgPSAoYmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcywgdHh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCwgbGFiZWw6IHN0cmluZykgPT4ge1xuICAgICAgdHh0LnNldFRleHQobGFiZWwpO1xuICAgICAgdHh0LnNldFBvc2l0aW9uKDAsIGxhYmVsWSk7XG4gICAgICBjb25zdCB3ID0gTWF0aC5tYXgoNzYsIHR4dC53aWR0aCArIDI2KTtcbiAgICAgIGNvbnN0IGggPSAzMDtcbiAgICAgIGJnLmNsZWFyKCk7XG4gICAgICBiZy5maWxsU3R5bGUoMHgyNDEzMGEsIDAuOTIpO1xuICAgICAgYmcuZmlsbFJvdW5kZWRSZWN0KC13IC8gMiwgbGFiZWxZIC0gaCAvIDIsIHcsIGgsIDE0KTtcbiAgICAgIGJnLmxpbmVTdHlsZSgyLCAweGQzOWQ0MiwgMC45NSk7XG4gICAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtdyAvIDIsIGxhYmVsWSAtIGggLyAyLCB3LCBoLCAxNCk7XG4gICAgfTtcblxuICAgIGNvbnN0IGxlZnRTdHIgPSBmb3JtYXRTaWRlVGV4dCh0aGlzLmN1cnJlbnRQYW5zLmxlZnRQb3VjaGVzLCB0aGlzLmN1cnJlbnRQYW5zLmxlZnRHcmFtcywgdHJ1ZSk7XG4gICAgY29uc3QgcmlnaHRTdHIgPSBgJHt0aGlzLmN1cnJlbnRQYW5zLnJpZ2h0R3JhbXN9Z2A7XG4gICAgZHJhd1BpbGwodGhpcy5sZWZ0TGFiZWxCZywgdGhpcy5sZWZ0TGFiZWxUZXh0LCBsZWZ0U3RyKTtcbiAgICBkcmF3UGlsbCh0aGlzLnJpZ2h0TGFiZWxCZywgdGhpcy5yaWdodExhYmVsVGV4dCwgcmlnaHRTdHIpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvblBhbnMoKTogdm9pZCB7XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3ModGhpcy5iZWFtQW5nbGUpO1xuICAgIGNvbnN0IHNpbiA9IE1hdGguc2luKHRoaXMuYmVhbUFuZ2xlKTtcbiAgICBjb25zdCBseCA9IC10aGlzLmhhbGZCZWFtICogY29zO1xuICAgIGNvbnN0IGx5ID0gLXRoaXMuaGFsZkJlYW0gKiBzaW47XG4gICAgY29uc3QgcnggPSB0aGlzLmhhbGZCZWFtICogY29zO1xuICAgIGNvbnN0IHJ5ID0gdGhpcy5oYWxmQmVhbSAqIHNpbjtcblxuICAgIHRoaXMuYmVhbUNvbnRhaW5lci5zZXRSb3RhdGlvbih0aGlzLmJlYW1BbmdsZSk7XG4gICAgdGhpcy5sZWZ0UGFuQ29udGFpbmVyLnNldFBvc2l0aW9uKGx4LCBseSk7XG4gICAgdGhpcy5yaWdodFBhbkNvbnRhaW5lci5zZXRQb3NpdGlvbihyeCwgcnkpO1xuICAgIHRoaXMubGVmdFBhbkNvbnRhaW5lci5zZXRSb3RhdGlvbih0aGlzLnBhblN3aW5nKTtcbiAgICB0aGlzLnJpZ2h0UGFuQ29udGFpbmVyLnNldFJvdGF0aW9uKHRoaXMucGFuU3dpbmcpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5pZGxlVGltZSArPSBkdDtcblxuICAgIC8vIEdlbnRsZSBtYWdpY2FsIHB1bHNlIG9uIG15c3RlcnkgcG91Y2ggZ2xvd3NcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdGhpcy5pdGVtcykge1xuICAgICAgaWYgKGl0ZW0uZ2xvdykge1xuICAgICAgICBjb25zdCBwdWxzZSA9IDAuMjIgKyAwLjE0ICogTWF0aC5zaW4odGhpcy5pZGxlVGltZSAqIDMuOCArIGl0ZW0uYmFzZVggKiAwLjA1KTtcbiAgICAgICAgaXRlbS5nbG93LnNldEFscGhhKHB1bHNlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy53b2JibGVBY3RpdmUpIHtcbiAgICAgIHRoaXMud29iYmxlRWxhcHNlZCArPSBkdDtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLndvYmJsZUVsYXBzZWQ7XG4gICAgICBjb25zdCBwID0gTWF0aC5taW4oMSwgdCAvIHRoaXMud29iYmxlRHVyYXRpb24pO1xuICAgICAgLy8gVmlvbGVudCB0aXAgdG93YXJkIGhlYXZ5IHNpZGUgZm9sbG93ZWQgYnkgaGVhdnkgYm91bmNpbmcgd29iYmxlXG4gICAgICBjb25zdCBlbnYgPSBNYXRoLnBvdygxIC0gcCwgMS4zNSk7XG4gICAgICBjb25zdCBpbml0aWFsVGlwID0gTWF0aC5zaW4oTWF0aC5taW4oMSwgdCAqIDQuNSkgKiBNYXRoLlBJICogMC41KSAqIDAuMzQgKiBNYXRoLmV4cCgtdCAqIDEuOSk7XG4gICAgICBjb25zdCBib3VuY2UgPSBNYXRoLnNpbih0ICogMTkuNSkgKiAwLjI0ICogZW52O1xuICAgICAgdGhpcy5iZWFtQW5nbGUgPSB0aGlzLndvYmJsZURpciAqIChpbml0aWFsVGlwICsgYm91bmNlKTtcbiAgICAgIHRoaXMucGFuU3dpbmcgPSAtTWF0aC5jb3ModCAqIDE5LjUpICogMC4xNiAqIGVudiAqIHRoaXMud29iYmxlRGlyO1xuXG4gICAgICBpZiAodGhpcy53b2JibGVFbGFwc2VkID49IHRoaXMud29iYmxlRHVyYXRpb24pIHtcbiAgICAgICAgdGhpcy53b2JibGVBY3RpdmUgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5iZWFtQW5nbGUgPSAwO1xuICAgICAgICB0aGlzLnBhblN3aW5nID0gMDtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU3VidGxlIGxpdmluZyBlcXVpbGlicml1bSBicmVhdGhpbmdcbiAgICAgIGNvbnN0IGJyZWF0aGUgPSBNYXRoLnNpbih0aGlzLmlkbGVUaW1lICogMS42NSkgKiAwLjAwODtcbiAgICAgIHRoaXMuYmVhbUFuZ2xlID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuYmVhbUFuZ2xlLCB0aGlzLnRhcmdldEFuZ2xlICsgYnJlYXRoZSwgTWF0aC5taW4oMSwgZHQgKiA4KSk7XG4gICAgICB0aGlzLnBhblN3aW5nID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMucGFuU3dpbmcsIC1icmVhdGhlICogMC41LCBNYXRoLm1pbigxLCBkdCAqIDgpKTtcbiAgICB9XG5cbiAgICB0aGlzLnBvc2l0aW9uUGFucygpO1xuICB9XG5cbiAgLyoqXG4gICAqIFZpb2xlbnQgc2NhbGUgd29iYmxlIHdoZW4gcGxheWVyIGF0dGVtcHRzIGEgb25lLXNpZGVkIG9yIGludmFsaWQgb3BlcmF0aW9uLlxuICAgKi9cbiAgcHVibGljIHBsYXlXb2JibGUoXG4gICAgaGVhdnlTaWRlOiAnbGVmdCcgfCAncmlnaHQnLFxuICAgIGZvY3VzV29ybGRQb3M/OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0sXG4gICAgb25Db21wbGV0ZT86ICgpID0+IHZvaWRcbiAgKTogdm9pZCB7XG4gICAgdGhpcy53b2JibGVBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMud29iYmxlRWxhcHNlZCA9IDA7XG4gICAgdGhpcy53b2JibGVEaXIgPSBoZWF2eVNpZGUgPT09ICdyaWdodCcgPyAxIDogLTE7XG5cbiAgICAvLyBTd29vcCB0b25ncyB0byB0aGUgYXR0ZW1wdGVkIHNpbmdsZSBpdGVtIGlmIHByb3ZpZGVkXG4gICAgaWYgKGZvY3VzV29ybGRQb3MpIHtcbiAgICAgIHRoaXMudG9uZ3NPdmVycmlkZSA9IHRydWU7XG4gICAgICB0aGlzLnRvbmdzU3ByaXRlLnNldEFscGhhKDEpO1xuICAgICAgdGhpcy50b25nc1Nwcml0ZS5zZXRQb3NpdGlvbihmb2N1c1dvcmxkUG9zLnggKyA0OCwgZm9jdXNXb3JsZFBvcy55IC0gNjgpO1xuICAgICAgdGhpcy5zY2VuZS50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogdGhpcy50b25nc1Nwcml0ZSxcbiAgICAgICAgeDogZm9jdXNXb3JsZFBvcy54ICsgNixcbiAgICAgICAgeTogZm9jdXNXb3JsZFBvcy55IC0gMTAsXG4gICAgICAgIGR1cmF0aW9uOiAxODAsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICB5b3lvOiB0cnVlLFxuICAgICAgICBob2xkOiAyNjAsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnRvbmdzT3ZlcnJpZGUgPSBmYWxzZTtcbiAgICAgICAgICBpZiAoIXRoaXMudG9uZ3NGb2xsb3dpbmdQb2ludGVyKSB7XG4gICAgICAgICAgICB0aGlzLnRvbmdzU3ByaXRlLnNldEFscGhhKDApO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFB1ZmYgb2YgYWxjaGVtaWNhbCBkdXN0IHNwYXJrcyBmcm9tIHRoZSBmdWxjcnVtXG4gICAgdGhpcy5zcGF3blNwYXJrQnVyc3QodGhpcy5waXZvdFgsIHRoaXMucGl2b3RZLCAweGY4NzE3MSwgMTApO1xuXG4gICAgdGhpcy5zY2VuZS50aW1lLmRlbGF5ZWRDYWxsKHRoaXMud29iYmxlRHVyYXRpb24gKiAxMDAwLCAoKSA9PiB7XG4gICAgICBvbkNvbXBsZXRlPy4oKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8qKlxuICAgKiBQYWlyZWQgc3VidHJhY3Rpb24gYW5pbWF0aW9uOiByZW1vdmVzIG1hdGNoaW5nIHdlaWdodHMgZnJvbSBCT1RIIHBhbnMgc2ltdWx0YW5lb3VzbHkhXG4gICAqL1xuICBwdWJsaWMgcGxheVBhaXJlZFN1YnRyYWN0KGFtb3VudDogbnVtYmVyLCBvbk1pZHBvaW50OiAoKSA9PiB2b2lkLCBvbkNvbXBsZXRlOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgY29uc3QgbGVmdE0gPSB0aGlzLmxlZnRQYW5Db250YWluZXIuZ2V0V29ybGRUcmFuc2Zvcm1NYXRyaXgoKTtcbiAgICBjb25zdCByaWdodE0gPSB0aGlzLnJpZ2h0UGFuQ29udGFpbmVyLmdldFdvcmxkVHJhbnNmb3JtTWF0cml4KCk7XG4gICAgY29uc3QgZGlzaE9mZlkgPSAxNDAgKiB0aGlzLnNjYWxlRmFjdG9yO1xuXG4gICAgY29uc3QgbWFrZUdob3N0ID0gKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnNjZW5lLmFkZC5jb250YWluZXIod3gsIHd5KTtcbiAgICAgIGNvbnN0IGltZyA9IHRoaXMuc2NlbmUuYWRkLmltYWdlKDAsIDAsICdicmFzc193ZWlnaHQnKS5zZXRTY2FsZSgwLjE4ICogdGhpcy5zY2FsZUZhY3Rvcik7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLnNjZW5lLmFkZC50ZXh0KDAsIDIsIGAtJHthbW91bnR9Z2AsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ01lZGlldmFsU2hhcnAsIHNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGAke01hdGgucm91bmQoMTggKiB0aGlzLnNjYWxlRmFjdG9yKX1weGAsXG4gICAgICAgIGNvbG9yOiAnI2ZlZjA4YScsXG4gICAgICAgIHN0cm9rZTogJyMyNTEzMDcnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KS5zZXRPcmlnaW4oMC41KTtcbiAgICAgIGMuYWRkKFtpbWcsIHR4dF0pO1xuICAgICAgdGhpcy5meExheWVyLmFkZChjKTtcbiAgICAgIHRoaXMuc2NlbmUudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGMsXG4gICAgICAgIHk6IHd5IC0gOTUgKiB0aGlzLnNjYWxlRmFjdG9yLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDEuMjUsXG4gICAgICAgIGR1cmF0aW9uOiA1NDAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gYy5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9O1xuXG4gICAgb25NaWRwb2ludCgpO1xuICAgIG1ha2VHaG9zdChsZWZ0TS50eCwgbGVmdE0udHkgKyBkaXNoT2ZmWSk7XG4gICAgbWFrZUdob3N0KHJpZ2h0TS50eCwgcmlnaHRNLnR5ICsgZGlzaE9mZlkpO1xuICAgIHRoaXMuc3Bhd25TcGFya0J1cnN0KGxlZnRNLnR4LCBsZWZ0TS50eSArIGRpc2hPZmZZLCAweDZlZTdiNywgMTApO1xuICAgIHRoaXMuc3Bhd25TcGFya0J1cnN0KHJpZ2h0TS50eCwgcmlnaHRNLnR5ICsgZGlzaE9mZlksIDB4NmVlN2I3LCAxMCk7XG5cbiAgICB0aGlzLnNjZW5lLnRpbWUuZGVsYXllZENhbGwoNDYwLCBvbkNvbXBsZXRlKTtcbiAgfVxuXG4gIC8qKlxuICAgKiBQYWlyZWQgcGFydGl0aW9uaW5nIC8gZGl2aXNpb24gYW5pbWF0aW9uOiBzbGljZXMgQk9USCBwYW5zIGludG8gYGRpdmlzb3JgIGVxdWFsIGdyb3VwcyBzaW11bHRhbmVvdXNseSFcbiAgICovXG4gIHB1YmxpYyBwbGF5UGFpcmVkRGl2aWRlKGRpdmlzb3I6IG51bWJlciwgb25NaWRwb2ludDogKCkgPT4gdm9pZCwgb25Db21wbGV0ZTogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGNvbnN0IGRyYXdEaXZpZGVycyA9IChnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MpID0+IHtcbiAgICAgIGcuY2xlYXIoKTtcbiAgICAgIGNvbnN0IGRpc2hGbG9vclkgPSAoNDM0IC0gMTQ2KSAqIHRoaXMucGFuU2NhbGU7XG4gICAgICBjb25zdCBzcGFuID0gMTU2O1xuICAgICAgZy5saW5lU3R5bGUoMywgMHhmZGU2OGEsIDAuOTUpO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBkaXZpc29yOyBpKyspIHtcbiAgICAgICAgY29uc3QgZHggPSAtc3BhbiAvIDIgKyAoc3BhbiAqIGkpIC8gZGl2aXNvcjtcbiAgICAgICAgZy5saW5lQmV0d2VlbihkeCwgZGlzaEZsb29yWSAtIDY4LCBkeCwgZGlzaEZsb29yWSArIDYpO1xuICAgICAgfVxuICAgICAgLy8gSGlnaGxpZ2h0IHRoZSBrZXB0IGZpcnN0IGdyb3VwXG4gICAgICBjb25zdCBncm91cFcgPSBzcGFuIC8gZGl2aXNvcjtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmRlNjhhLCAwLjIyKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KC1zcGFuIC8gMiwgZGlzaEZsb29yWSAtIDY2LCBncm91cFcsIDcwLCA4KTtcbiAgICB9O1xuXG4gICAgZHJhd0RpdmlkZXJzKHRoaXMubGVmdERpdmlkZXJHcmFwaGljcyk7XG4gICAgZHJhd0RpdmlkZXJzKHRoaXMucmlnaHREaXZpZGVyR3JhcGhpY3MpO1xuXG4gICAgY29uc3QgbGVmdE0gPSB0aGlzLmxlZnRQYW5Db250YWluZXIuZ2V0V29ybGRUcmFuc2Zvcm1NYXRyaXgoKTtcbiAgICBjb25zdCByaWdodE0gPSB0aGlzLnJpZ2h0UGFuQ29udGFpbmVyLmdldFdvcmxkVHJhbnNmb3JtTWF0cml4KCk7XG4gICAgY29uc3QgZGlzaE9mZlkgPSAxNDAgKiB0aGlzLnNjYWxlRmFjdG9yO1xuXG4gICAgdGhpcy5zcGF3blNwYXJrQnVyc3QobGVmdE0udHgsIGxlZnRNLnR5ICsgZGlzaE9mZlksIDB4ZDhiNGZlLCAxMik7XG4gICAgdGhpcy5zcGF3blNwYXJrQnVyc3QocmlnaHRNLnR4LCByaWdodE0udHkgKyBkaXNoT2ZmWSwgMHhmZGU2OGEsIDEyKTtcblxuICAgIHRoaXMuc2NlbmUudGltZS5kZWxheWVkQ2FsbCgzNDAsICgpID0+IHtcbiAgICAgIG9uTWlkcG9pbnQoKTtcbiAgICAgIHRoaXMubGVmdERpdmlkZXJHcmFwaGljcy5jbGVhcigpO1xuICAgICAgdGhpcy5yaWdodERpdmlkZXJHcmFwaGljcy5jbGVhcigpO1xuICAgICAgdGhpcy5zY2VuZS50aW1lLmRlbGF5ZWRDYWxsKDI2MCwgb25Db21wbGV0ZSk7XG4gICAgfSk7XG4gIH1cblxuICAvKipcbiAgICogV2luIGNlbGVicmF0aW9uOiBpc29sYXRlZCBteXN0ZXJ5IHBvdWNoIGJ1cnN0cyBpbnRvIHNwYXJrbGluZyBzdGFycyAmIHJld2FyZCBjb2lucyFcbiAgICovXG4gIHB1YmxpYyBwbGF5SXNvbGF0aW9uQ2VsZWJyYXRpb24oc29sdXRpb246IG51bWJlciwgb25Db21wbGV0ZTogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGNvbnN0IGxlZnRNID0gdGhpcy5sZWZ0UGFuQ29udGFpbmVyLmdldFdvcmxkVHJhbnNmb3JtTWF0cml4KCk7XG4gICAgY29uc3QgY3ggPSBsZWZ0TS50eDtcbiAgICBjb25zdCBjeSA9IGxlZnRNLnR5ICsgMTMwICogdGhpcy5zY2FsZUZhY3RvcjtcblxuICAgIC8vIFJhZGlhbnQgZ29sZGVuLXZpb2xldCBzdGFyYnVyc3RcbiAgICB0aGlzLnNwYXduU3BhcmtCdXJzdChjeCwgY3ksIDB4ZmRlNjhhLCAyNCk7XG4gICAgdGhpcy5zcGF3blNwYXJrQnVyc3QoY3gsIGN5LCAweGQ4YjRmZSwgMTYpO1xuXG4gICAgLy8gRmxvYXRpbmcgZ29sZGVuIFwieCA9IE5cIiByZXZlYWwgYmFubmVyIG92ZXIgdGhlIHBvdWNoXG4gICAgY29uc3QgcmV2ZWFsID0gdGhpcy5zY2VuZS5hZGQudGV4dChjeCwgY3kgLSAxMiwgYHggPSAke3NvbHV0aW9ufSFgLCB7XG4gICAgICBmb250RmFtaWx5OiAnTWVkaWV2YWxTaGFycCwgc2VyaWYnLFxuICAgICAgZm9udFNpemU6IGAke01hdGgucm91bmQoMzQgKiB0aGlzLnNjYWxlRmFjdG9yKX1weGAsXG4gICAgICBjb2xvcjogJyNmZWYwOGEnLFxuICAgICAgc3Ryb2tlOiAnIzNiMDc2NCcsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDYsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5meExheWVyLmFkZChyZXZlYWwpO1xuICAgIHRoaXMuc2NlbmUudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiByZXZlYWwsXG4gICAgICB5OiBjeSAtIDg2ICogdGhpcy5zY2FsZUZhY3RvcixcbiAgICAgIHNjYWxlOiAxLjE4LFxuICAgICAgYWxwaGE6IHsgZnJvbTogMSwgdG86IDAgfSxcbiAgICAgIGR1cmF0aW9uOiAxMjUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gcmV2ZWFsLmRlc3Ryb3koKSxcbiAgICB9KTtcblxuICAgIC8vIEZvdW50YWluIG9mIHNwaW5uaW5nIGdvbGQgY29pbnMgYXJjaW5nIHRvd2FyZCB0b3AtcmlnaHQgY29pbiBjb3VudGVyXG4gICAgY29uc3QgdGFyZ2V0WCA9IHRoaXMuc2NlbmUuc2NhbGUud2lkdGggLSAxNDA7XG4gICAgY29uc3QgdGFyZ2V0WSA9IDM2O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgODsgaSsrKSB7XG4gICAgICBjb25zdCBjb2luID0gdGhpcy5zY2VuZS5hZGQuaW1hZ2UoY3gsIGN5LCAnZ29sZF9jb2luJykuc2V0U2NhbGUoMC4xNCAqIHRoaXMuc2NhbGVGYWN0b3IpO1xuICAgICAgdGhpcy5meExheWVyLmFkZChjb2luKTtcbiAgICAgIGNvbnN0IG1pZFggPSBjeCArIFBoYXNlci5NYXRoLkJldHdlZW4oLTkwLCA5MCk7XG4gICAgICBjb25zdCBtaWRZID0gY3kgLSBQaGFzZXIuTWF0aC5CZXR3ZWVuKDYwLCAxNDApO1xuICAgICAgdGhpcy5zY2VuZS50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY29pbixcbiAgICAgICAgeDogbWlkWCxcbiAgICAgICAgeTogbWlkWSxcbiAgICAgICAgZHVyYXRpb246IDI4MCArIGkgKiAzNSxcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLnNjZW5lLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgdGFyZ2V0czogY29pbixcbiAgICAgICAgICAgIHg6IHRhcmdldFgsXG4gICAgICAgICAgICB5OiB0YXJnZXRZLFxuICAgICAgICAgICAgc2NhbGU6IDAuMDgsXG4gICAgICAgICAgICBhbHBoYTogMC4yLFxuICAgICAgICAgICAgZHVyYXRpb246IDUyMCxcbiAgICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gY29pbi5kZXN0cm95KCksXG4gICAgICAgICAgfSk7XG4gICAgICAgIH0sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lLnRpbWUuZGVsYXllZENhbGwoMTI1MCwgb25Db21wbGV0ZSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtCdXJzdCh3eDogbnVtYmVyLCB3eTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTAuMjUsIDAuMjUpO1xuICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigzMiwgOTYpICogdGhpcy5zY2FsZUZhY3RvcjtcbiAgICAgIGNvbnN0IHN0YXIgPSB0aGlzLnNjZW5lLmFkZC5zdGFyKHd4LCB3eSwgNCwgMywgNywgY29sb3IsIDEpO1xuICAgICAgc3Rhci5zZXRTY2FsZShQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC43LCAxLjM1KSAqIHRoaXMuc2NhbGVGYWN0b3IpO1xuICAgICAgdGhpcy5meExheWVyLmFkZChzdGFyKTtcbiAgICAgIHRoaXMuc2NlbmUudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHN0YXIsXG4gICAgICAgIHg6IHd4ICsgTWF0aC5jb3MoYW5nbGUpICogZGlzdCxcbiAgICAgICAgeTogd3kgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0IC0gMTQsXG4gICAgICAgIGFuZ2xlOiBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0xODAsIDE4MCksXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC4yLFxuICAgICAgICBkdXJhdGlvbjogUGhhc2VyLk1hdGguQmV0d2Vlbig0MjAsIDc0MCksXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gc3Rhci5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveSgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QuZGVzdHJveSh0cnVlKTtcbiAgICB0aGlzLmZ4TGF5ZXIuZGVzdHJveSh0cnVlKTtcbiAgICB0aGlzLnRvbmdzU3ByaXRlLmRlc3Ryb3koKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IFBhblN0YXRlLCBQdXp6bGVEZWYsIFNjcmVlbk1vZGUgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IGZvcm1hdEVxdWF0aW9uSHRtbCB9IGZyb20gJy4vcHV6emxlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVWlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlcGxheTogKCkgPT4gdm9pZDtcbiAgb25TdWJ0cmFjdDogKGFtb3VudDogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkRpdmlkZTogKGRpdmlzb3I6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVIaW50OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSB1aUxheWVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZpY3RvcnlPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVwbGF5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBsZXZlbFRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHR5cGVUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlcXVhdGlvblBsYXF1ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXF1YXRpb25UZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjb2luUGlsbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY29pblRleHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGhpbnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIG11dGVJY29uOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXNwQnViYmxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB3aXNwQnViYmxlVGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3ViR3JvdXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpdkdyb3VwOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0cmF5SW5zdHJ1Y3Rpb246IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpdGxlQmVzdEJhZGdlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RWYWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bUNvaW5zOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1QZXJmZWN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1CZXN0OiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNhbGxiYWNrczogVWlDYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBVaUNhbGxiYWNrcykge1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuXG4gICAgdGhpcy51aUxheWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLWxheWVyJykhO1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy52aWN0b3J5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LW92ZXJsYXknKSE7XG4gICAgdGhpcy5zdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnJlcGxheUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXBsYXktYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5sZXZlbFRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGV2ZWwtdGV4dCcpITtcbiAgICB0aGlzLnR5cGVUZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3R5cGUtdGV4dCcpITtcbiAgICB0aGlzLmVxdWF0aW9uUGxhcXVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxdWF0aW9uLXBsYXF1ZScpITtcbiAgICB0aGlzLmVxdWF0aW9uVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcXVhdGlvbi10ZXh0JykhO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10b2FzdCcpITtcbiAgICB0aGlzLmNvaW5QaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvaW4tcGlsbCcpITtcbiAgICB0aGlzLmNvaW5UZXh0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvaW4tdGV4dCcpITtcbiAgICB0aGlzLmhpbnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGludC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbXV0ZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLm11dGVJY29uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtaWNvbicpITtcbiAgICB0aGlzLndpc3BCdWJibGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnd2lzcC1idWJibGUnKSE7XG4gICAgdGhpcy53aXNwQnViYmxlVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3aXNwLWJ1YmJsZS10ZXh0JykhO1xuICAgIHRoaXMuc3ViR3JvdXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3ViLWdyb3VwJykhO1xuICAgIHRoaXMuZGl2R3JvdXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGl2LWdyb3VwJykhO1xuICAgIHRoaXMudHJheUluc3RydWN0aW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RyYXktaW5zdHJ1Y3Rpb24nKSE7XG4gICAgdGhpcy50aXRsZUJlc3RCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LWJhZGdlJykhO1xuICAgIHRoaXMudGl0bGVCZXN0VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QtdmFsJykhO1xuICAgIHRoaXMuc3VtQ29pbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWNvaW5zJykhO1xuICAgIHRoaXMuc3VtUGVyZmVjdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tcGVyZmVjdCcpITtcbiAgICB0aGlzLnN1bUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWJlc3QnKSE7XG5cbiAgICAvLyBEZXZpY2UtYXdhcmUgcHJvbXB0IGNvcHlcbiAgICBjb25zdCBpc0NvYXJzZSA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJyk/Lm1hdGNoZXMgPz8gZmFsc2U7XG4gICAgdGhpcy50cmF5SW5zdHJ1Y3Rpb24udGV4dENvbnRlbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnVGFwIGFuIG9wZXJhdGlvbiBmb3IgQk9USCBwYW5zIFx1MjAxNCBvciB0YXAgb25lIHdlaWdodCB0byB0ZXN0IGJhbGFuY2UnXG4gICAgICA6ICdBcHBseSBhbiBpbnZlcnNlIG9wZXJhdGlvbiB0byBCT1RIIHBhbnMgXHUyMDE0IG9yIGNsaWNrIGFueSBzaW5nbGUgd2VpZ2h0IHRvIHRlc3QgYmFsYW5jZSc7XG5cbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25TdGFydCgpKTtcbiAgICB0aGlzLnJlcGxheUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uUmVwbGF5KCkpO1xuICAgIHRoaXMuaGludEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlSGludCgpKTtcbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlZChtdXRlZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVhZHkoYmVzdENvaW5zOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5zdGFydEJ0bi50ZXh0Q29udGVudCA9ICdCZWdpbiBCYWxhbmNpbmcnO1xuICAgIGlmIChiZXN0Q29pbnMgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdEJhZGdlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbi1lbCcpO1xuICAgICAgdGhpcy50aXRsZUJlc3RWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcoYmVzdENvaW5zKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0U2NyZWVuKG1vZGU6IFNjcmVlbk1vZGUpOiB2b2lkIHtcbiAgICBpZiAobW9kZSA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnZpY3RvcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbi1lbCcpO1xuICAgIH0gZWxzZSBpZiAobW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudmljdG9yeU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuLWVsJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy52aWN0b3J5T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4tZWwnKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UHV6emxlKHB1enpsZTogUHV6emxlRGVmLCBpbmRleDogbnVtYmVyLCB0b3RhbDogbnVtYmVyLCBwYW5zOiBQYW5TdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxUZXh0LnRleHRDb250ZW50ID0gYFB1enpsZSAke2luZGV4ICsgMX0gLyAke3RvdGFsfWA7XG4gICAgdGhpcy50eXBlVGV4dC50ZXh0Q29udGVudCA9IHB1enpsZS5raW5kID09PSAnYWRkJyA/ICdBZGRpdGlvbicgOiAnTXVsdGlwbGljYXRpb24nO1xuICAgIHRoaXMudXBkYXRlRXF1YXRpb24ocGFucywgJ25vcm1hbCcpO1xuICAgIHRoaXMucmVuZGVyVG9vbEJ1dHRvbnMocHV6emxlKTtcbiAgICB0aGlzLmhpZGVXaXNwQnViYmxlKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlRXF1YXRpb24ocGFuczogUGFuU3RhdGUsIHN0YXRlOiAnbm9ybWFsJyB8ICdzb2x2ZWQnIHwgJ2Vycm9yJyk6IHZvaWQge1xuICAgIHRoaXMuZXF1YXRpb25UZXh0LmlubmVySFRNTCA9IGZvcm1hdEVxdWF0aW9uSHRtbChwYW5zKTtcbiAgICB0aGlzLmVxdWF0aW9uUGxhcXVlLmNsYXNzTGlzdC50b2dnbGUoJ3NvbHZlZCcsIHN0YXRlID09PSAnc29sdmVkJyk7XG4gICAgdGhpcy5lcXVhdGlvblBsYXF1ZS5jbGFzc0xpc3QudG9nZ2xlKCdlcnJvcicsIHN0YXRlID09PSAnZXJyb3InKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyVG9vbEJ1dHRvbnMocHV6emxlOiBQdXp6bGVEZWYpOiB2b2lkIHtcbiAgICAvLyBDbGVhciBleGlzdGluZyBidXR0b25zIHdoaWxlIHByZXNlcnZpbmcgZ3JvdXAgbGFiZWxzXG4gICAgdGhpcy5zdWJHcm91cC5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKS5mb3JFYWNoKChiKSA9PiBiLnJlbW92ZSgpKTtcbiAgICB0aGlzLmRpdkdyb3VwLnF1ZXJ5U2VsZWN0b3JBbGwoJ2J1dHRvbicpLmZvckVhY2goKGIpID0+IGIucmVtb3ZlKCkpO1xuXG4gICAgZm9yIChjb25zdCBuIG9mIHB1enpsZS5zdWJPcHRpb25zKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gJ29wLWJ0biBzdWItYnRuJztcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGBcdTIyMTIgJHtufWdgO1xuICAgICAgYnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIGBTdWJ0cmFjdCAke259IGdyYW1zIGZyb20gYm90aCBwYW5zYCk7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN1YnRyYWN0KG4pKTtcbiAgICAgIHRoaXMuc3ViR3JvdXAuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG5cbiAgICBmb3IgKGNvbnN0IGQgb2YgcHV6emxlLmRpdk9wdGlvbnMpIHtcbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSAnb3AtYnRuIGRpdi1idG4nO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYFx1MDBGNyAke2R9YDtcbiAgICAgIGJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgU3BsaXQgYm90aCBwYW5zIGludG8gJHtkfSBlcXVhbCBncm91cHNgKTtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uRGl2aWRlKGQpKTtcbiAgICAgIHRoaXMuZGl2R3JvdXAuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0QnV0dG9uc0VuYWJsZWQoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3ViR3JvdXAucXVlcnlTZWxlY3RvckFsbCgnYnV0dG9uJykuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgKGIgYXMgSFRNTEJ1dHRvbkVsZW1lbnQpLmRpc2FibGVkID0gIWVuYWJsZWQ7XG4gICAgfSk7XG4gICAgdGhpcy5kaXZHcm91cC5xdWVyeVNlbGVjdG9yQWxsKCdidXR0b24nKS5mb3JFYWNoKChiKSA9PiB7XG4gICAgICAoYiBhcyBIVE1MQnV0dG9uRWxlbWVudCkuZGlzYWJsZWQgPSAhZW5hYmxlZDtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDb2lucyhjb2luczogbnVtYmVyLCBhbmltYXRlID0gZmFsc2UpOiB2b2lkIHtcbiAgICB0aGlzLmNvaW5UZXh0LnRleHRDb250ZW50ID0gU3RyaW5nKGNvaW5zKTtcbiAgICBpZiAoYW5pbWF0ZSkge1xuICAgICAgdGhpcy5jb2luUGlsbC5jbGFzc0xpc3QuYWRkKCdidW1wJyk7XG4gICAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB0aGlzLmNvaW5QaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ2J1bXAnKSwgMjYwKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd1RvYXN0KG1lc3NhZ2U6IHN0cmluZywgdG9uZTogJ2dvb2QnIHwgJ3dhcm4nIHwgJ2dvbGQnID0gJ2dvb2QnLCBkdXJhdGlvbk1zID0gMjQwMCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTmFtZSA9IGBmZWVkYmFjay10b2FzdCB2aXNpYmxlICR7dG9uZX1gO1xuICAgIGlmICh0aGlzLnRvYXN0VGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50b2FzdFRpbWVyKTtcbiAgICB9XG4gICAgdGhpcy50b2FzdFRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHRoaXMudG9hc3RUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1dpc3BCdWJibGUodGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy53aXNwQnViYmxlVGV4dC50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy53aXNwQnViYmxlLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmhpbnRCdG4uY2xhc3NMaXN0LmFkZCgnZ2xvdy1oaW50Jyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZVdpc3BCdWJibGUoKTogdm9pZCB7XG4gICAgdGhpcy53aXNwQnViYmxlLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmhpbnRCdG4uY2xhc3NMaXN0LnJlbW92ZSgnZ2xvdy1oaW50Jyk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLm11dGVJY29uLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICB9XG5cbiAgcHVibGljIHNob3dWaWN0b3J5KGNvaW5zOiBudW1iZXIsIHBlcmZlY3RTb2x2ZXM6IG51bWJlciwgdG90YWw6IG51bWJlciwgYmVzdENvaW5zOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN1bUNvaW5zLnRleHRDb250ZW50ID0gU3RyaW5nKGNvaW5zKTtcbiAgICB0aGlzLnN1bVBlcmZlY3QudGV4dENvbnRlbnQgPSBgJHtwZXJmZWN0U29sdmVzfS8ke3RvdGFsfWA7XG4gICAgdGhpcy5zdW1CZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKGJlc3RDb2lucyk7XG4gICAgdGhpcy5zZXRTY3JlZW4oJ2dhbWVvdmVyJyk7XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2NsaW5rJ1xuICB8ICdyZW1vdmUnXG4gIHwgJ3BhcnRpdGlvbidcbiAgfCAnd29iYmxlJ1xuICB8ICd3aXNwJ1xuICB8ICd3aW4nXG4gIHwgJ2NsaWNrJztcblxuY2xhc3MgQXBvdGhlY2FyeUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjc4LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdhbGNoZW1pc3RfYnJhc3NfYmFsYW5jZV9tdXRlJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hcG90aGVjYXJ5X2JnbS5tcDMnLFxuICAgICAgY2xpbms6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaW5rLndhdicsXG4gICAgICByZW1vdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3JlbW92ZS53YXYnLFxuICAgICAgcGFydGl0aW9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXJ0aXRpb24ud2F2JyxcbiAgICAgIHdvYmJsZTogJ2Fzc2V0cy9hdWRpby9zZnhfd29iYmxlLndhdicsXG4gICAgICB3aXNwOiAnYXNzZXRzL2F1ZGlvL3NmeF93aXNwLndhdicsXG4gICAgICB3aW46ICdhc3NldHMvYXVkaW8vc2Z4X3dpbi53YXYnLFxuICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NsaWNrLndhdicsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXI7IHZvbHVtZT86IG51bWJlciB9KTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCB7XG4gICAgICB2b2x1bWU6IG9wdHM/LnZvbHVtZSA/PyAwLjgyLFxuICAgICAgcmF0ZTogb3B0cz8ucmF0ZSA/PyAxLFxuICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBnYW1lQXVkaW8gPSBuZXcgQXBvdGhlY2FyeUF1ZGlvKCk7XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQ0FuQixNQUFBQyxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxJQUNKLENBQUM7QUFBQSxFQUNIO0FBRUEsV0FBUyxpQkFBb0IsS0FBYSxjQUFvQjtBQUM1RCxRQUFJO0FBQ0YsWUFBTSxNQUFNLFdBQVcsY0FBYyxRQUFRLEdBQUc7QUFDaEQsVUFBSSxRQUFRLFFBQVEsUUFBUSxPQUFXLFFBQU87QUFDOUMsYUFBTyxLQUFLLE1BQU0sR0FBRztBQUFBLElBQ3ZCLFFBQVE7QUFDTixhQUFPO0FBQUEsSUFDVDtBQUFBLEVBQ0Y7QUFFQSxXQUFTLGtCQUFrQixLQUFhLE9BQXNCO0FBQzVELFFBQUk7QUFDRixVQUFJLFVBQVUsUUFBVztBQUN2QixtQkFBVyxjQUFjLFdBQVcsR0FBRztBQUN2QztBQUFBLE1BQ0Y7QUFDQSxZQUFNLGFBQWEsS0FBSyxVQUFVLEtBQUs7QUFDdkMsVUFBSSxlQUFlLFFBQVc7QUFDNUIsbUJBQVcsY0FBYyxRQUFRLEtBQUssVUFBVTtBQUFBLE1BQ2xEO0FBQUEsSUFDRixRQUFRO0FBQUEsSUFFUjtBQUFBLEVBQ0Y7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLGNBQTZCO0FBQzNFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGNBQU0sUUFBUSxNQUFNO0FBQUEsVUFBZ0I7QUFBQSxVQUFTLE1BQzNDLFFBQVEsSUFBTyxLQUFLLFlBQVk7QUFBQSxRQUNsQztBQUNBLGVBQU8sVUFBVSxRQUFRLFVBQVUsU0FBWSxlQUFlO0FBQUEsTUFDaEUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0EsV0FBTyxpQkFBaUIsS0FBSyxZQUFZO0FBQUEsRUFDM0M7QUFNQSxpQkFBc0IsVUFBYSxLQUFhLE9BQXNCO0FBQ3BFLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLEtBQUs7QUFDaEIsVUFBSTtBQUNGLGVBQU8sTUFBTSxnQkFBZ0IsU0FBUyxNQUFNLFFBQVEsSUFBSSxLQUFLLEtBQUssQ0FBQztBQUFBLE1BQ3JFLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUNBLHNCQUFrQixLQUFLLEtBQUs7QUFDNUIsV0FBTztBQUFBLEVBQ1Q7QUFvQkEsV0FBUyw2QkFDUCxNQUNBLFNBQ007QUFDTixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZix3QkFBa0IsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNyQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxpQkFBVyxDQUFDLEdBQUcsQ0FBQyxLQUFLLE9BQU8sUUFBUSxJQUErQixHQUFHO0FBQ3BFLFlBQUksTUFBTSxPQUFXLG1CQUFrQixHQUFHLENBQUM7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsc0JBQ2IsTUFDQSxTQUNlO0FBQ2YsUUFBSSxTQUFTLFVBQWEsU0FBUyxLQUFNO0FBQ3pDLFFBQUksUUFBUSxLQUFLO0FBQ2YsWUFBTSxVQUFVLFFBQVEsS0FBSyxJQUFJO0FBQUEsSUFDbkMsV0FBVyxPQUFPLFNBQVMsWUFBWSxDQUFDLE1BQU0sUUFBUSxJQUFJLEdBQUc7QUFDM0QsWUFBTSxRQUFRO0FBQUEsUUFDWixPQUFPLFFBQVEsSUFBK0IsRUFDM0MsT0FBTyxDQUFDLENBQUMsRUFBRSxDQUFDLE1BQU0sTUFBTSxNQUFTLEVBQ2pDLElBQUksQ0FBQyxDQUFDLEdBQUcsQ0FBQyxNQUFNLFVBQVUsR0FBRyxDQUFDLENBQUM7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBT08sV0FBUyxpQkFDZCxVQUNBLFVBQTJCLENBQUMsR0FDaEI7QUFDWixVQUFNLFVBQVUsY0FBYyxHQUFHO0FBQ2pDLFFBQUksU0FBUyxjQUFjLENBQUMsaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ3pELGFBQU8sUUFBUSxXQUFXLE9BQU8sV0FBVztBQUMxQyxjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsWUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsZ0JBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUN6QyxpQkFBTztBQUFBLFFBQ1Q7QUFJQSxxQ0FBNkIsTUFBTSxPQUFPO0FBQzFDLGVBQU87QUFBQSxNQUNULEdBQUcsT0FBTztBQUFBLElBQ1o7QUFFQSxRQUFJLFdBQVc7QUFDZixVQUFNLE1BQU0sT0FBTyxXQUFtQjtBQUNwQyxVQUFJLFNBQVU7QUFDZCxVQUFJO0FBQ0YsY0FBTSxPQUFPLE1BQU0sU0FBUyxNQUFNO0FBQ2xDLGNBQU0sc0JBQXNCLE1BQU0sT0FBTztBQUFBLE1BQzNDLFNBQVMsT0FBTztBQUNkLGdCQUFRLE1BQU0sd0JBQXdCLEtBQUs7QUFBQSxNQUM3QztBQUFBLElBQ0Y7QUFFQSxVQUFNLFFBQVEsSUFBSSxnQkFBZ0I7QUFDbEMsVUFBTSxlQUFlLEVBQUMsUUFBUSxNQUFNLE9BQU07QUFDMUMsVUFBTSxNQUFPLFdBQXFDO0FBQ2xELFVBQU0sTUFBTyxXQUFpQztBQUM5QyxTQUFLO0FBQUEsTUFDSDtBQUFBLE1BQ0EsTUFBTTtBQUNKLFlBQUksS0FBSyxvQkFBb0IsU0FBVSxNQUFLLElBQUksa0JBQWtCO0FBQUEsTUFDcEU7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUNBLFNBQUssaUJBQWlCLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFlBQVk7QUFFMUUsVUFBTSxjQUFjLFFBQVEsY0FBYztBQUMxQyxRQUFJLFFBQStDO0FBQ25ELFFBQUksT0FBTyxTQUFTLFdBQVcsS0FBSyxjQUFjLEdBQUc7QUFDbkQsWUFBTSxZQUFZLEtBQUssSUFBSSxLQUFNLFdBQVc7QUFDNUMsY0FBUSxZQUFZLE1BQU0sS0FBSyxJQUFJLFVBQVUsR0FBRyxTQUFTO0FBQUEsSUFDM0Q7QUFFQSxXQUFPLE1BQU07QUFDWCxpQkFBVztBQUNYLFlBQU0sTUFBTTtBQUNaLFVBQUksVUFBVSxLQUFNLGVBQWMsS0FBSztBQUFBLElBQ3pDO0FBQUEsRUFDRjs7O0FDclJPLE1BQU0sVUFBdUI7QUFBQSxJQUNsQztBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWSxDQUFDLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUN2QixZQUFZLENBQUMsR0FBRyxHQUFHLENBQUM7QUFBQSxJQUN0QjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVksQ0FBQyxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDeEIsWUFBWSxDQUFDLEdBQUcsR0FBRyxDQUFDO0FBQUEsSUFDdEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3hCLFlBQVksQ0FBQyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsSUFDekI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUFBLE1BQ3ZCLFlBQVksQ0FBQyxHQUFHLEdBQUcsQ0FBQztBQUFBLElBQ3RCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWSxDQUFDLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFBQSxNQUN4QixZQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsQ0FBQztBQUFBLElBQ3pCO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLE1BQ1QsV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osVUFBVTtBQUFBLE1BQ1YsWUFBWSxDQUFDLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxNQUN2QixZQUFZLENBQUMsR0FBRyxHQUFHLENBQUM7QUFBQSxJQUN0QjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVksQ0FBQyxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDeEIsWUFBWSxDQUFDLEdBQUcsR0FBRyxHQUFHLENBQUM7QUFBQSxJQUN6QjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxNQUNULFdBQVc7QUFBQSxNQUNYLFlBQVk7QUFBQSxNQUNaLFVBQVU7QUFBQSxNQUNWLFlBQVksQ0FBQyxHQUFHLEdBQUcsSUFBSSxFQUFFO0FBQUEsTUFDekIsWUFBWSxDQUFDLEdBQUcsR0FBRyxDQUFDO0FBQUEsSUFDdEI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3hCLFlBQVksQ0FBQyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsSUFDekI7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixTQUFTO0FBQUEsTUFDVCxXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixVQUFVO0FBQUEsTUFDVixZQUFZLENBQUMsR0FBRyxHQUFHLEdBQUcsRUFBRTtBQUFBLE1BQ3hCLFlBQVksQ0FBQyxHQUFHLEdBQUcsR0FBRyxDQUFDO0FBQUEsSUFDekI7QUFBQSxFQUNGO0FBTU8sV0FBUyxpQkFBaUIsT0FBZSxxQkFBcUIsR0FBYTtBQUNoRixRQUFJLFNBQVMsRUFBRyxRQUFPLENBQUM7QUFHeEIsUUFBSSxzQkFBc0IsS0FBSyxRQUFRLHVCQUF1QixHQUFHO0FBQy9ELFlBQU0sUUFBUSxRQUFRO0FBQ3RCLFlBQU0sV0FBVyxrQkFBa0IsS0FBSztBQUN4QyxVQUFJLFNBQVMsU0FBUyxzQkFBc0IsSUFBSTtBQUM5QyxjQUFNLE1BQWdCLENBQUM7QUFDdkIsaUJBQVMsSUFBSSxHQUFHLElBQUksb0JBQW9CLEtBQUs7QUFDM0MsY0FBSSxLQUFLLEdBQUcsUUFBUTtBQUFBLFFBQ3RCO0FBQ0EsZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBQ0EsV0FBTyxrQkFBa0IsS0FBSztBQUFBLEVBQ2hDO0FBRUEsV0FBUyxrQkFBa0IsT0FBeUI7QUFDbEQsVUFBTSxTQUFTLENBQUMsSUFBSSxHQUFHLEdBQUcsQ0FBQztBQUMzQixVQUFNLFNBQW1CLENBQUM7QUFDMUIsUUFBSSxNQUFNLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxLQUFLLENBQUM7QUFDdkMsZUFBVyxLQUFLLFFBQVE7QUFDdEIsYUFBTyxPQUFPLEdBQUc7QUFDZixlQUFPLEtBQUssQ0FBQztBQUNiLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUNBLFdBQU87QUFBQSxFQUNUO0FBRU8sV0FBUyxlQUFlLFNBQWlCLE9BQWUsY0FBYyxPQUFlO0FBQzFGLFVBQU0sUUFBa0IsQ0FBQztBQUN6QixRQUFJLFlBQVksRUFBRyxPQUFNLEtBQUssR0FBRztBQUFBLGFBQ3hCLFVBQVUsRUFBRyxPQUFNLEtBQUssR0FBRyxPQUFPLEdBQUc7QUFDOUMsVUFBTSxTQUFTLGNBQWMsTUFBTTtBQUNuQyxRQUFJLFFBQVEsS0FBSyxNQUFNLFdBQVcsRUFBRyxPQUFNLEtBQUssR0FBRyxLQUFLLEdBQUcsTUFBTSxFQUFFO0FBQ25FLFdBQU8sTUFBTSxLQUFLLEtBQUs7QUFBQSxFQUN6QjtBQUVPLFdBQVMsb0JBQW9CLE1BQXdCO0FBQzFELFdBQU8sR0FBRyxlQUFlLEtBQUssYUFBYSxLQUFLLFNBQVMsQ0FBQyxNQUFNLGVBQWUsS0FBSyxjQUFjLEtBQUssVUFBVSxDQUFDO0FBQUEsRUFDcEg7QUFFTyxXQUFTLG1CQUFtQixNQUF3QjtBQUN6RCxVQUFNLFVBQVUsQ0FBQyxHQUFXLE1BQWM7QUFDeEMsWUFBTSxPQUFpQixDQUFDO0FBQ3hCLFVBQUksTUFBTSxFQUFHLE1BQUssS0FBSyw4QkFBOEI7QUFBQSxlQUM1QyxJQUFJLEVBQUcsTUFBSyxLQUFLLEdBQUcsQ0FBQyw4QkFBOEI7QUFDNUQsVUFBSSxJQUFJLEtBQUssS0FBSyxXQUFXLEVBQUcsTUFBSyxLQUFLLEdBQUcsQ0FBQyxFQUFFO0FBQ2hELGFBQU8sS0FBSyxLQUFLLEtBQUs7QUFBQSxJQUN4QjtBQUNBLFdBQU8sR0FBRyxRQUFRLEtBQUssYUFBYSxLQUFLLFNBQVMsQ0FBQyxtQ0FBbUMsUUFBUSxLQUFLLGNBQWMsS0FBSyxVQUFVLENBQUM7QUFBQSxFQUNuSTtBQUVPLFdBQVMsZUFBZSxNQUF3QjtBQUNyRCxRQUFJLEtBQUssWUFBWSxHQUFHO0FBQ3RCLGFBQU8sc0JBQXNCLEtBQUssU0FBUywrQkFBK0IsS0FBSyxTQUFTO0FBQUEsSUFDMUY7QUFDQSxRQUFJLEtBQUssY0FBYyxHQUFHO0FBQ3hCLGFBQU8sb0JBQW9CLEtBQUssV0FBVywrQ0FBK0MsS0FBSyxXQUFXLHVCQUFvQixLQUFLLFdBQVc7QUFBQSxJQUNoSjtBQUNBLFdBQU87QUFBQSxFQUNUOzs7QUM1S0Esc0JBQW1CO0FBY1osTUFBTSxXQUFOLE1BQWU7QUFBQSxJQUNaO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQTtBQUFBLElBQ0E7QUFBQSxJQUVBLFFBQXlCLENBQUM7QUFBQSxJQUMxQixjQUF3QjtBQUFBLE1BQzlCLGFBQWE7QUFBQSxNQUNiLFdBQVc7QUFBQSxNQUNYLGNBQWM7QUFBQSxNQUNkLFlBQVk7QUFBQSxJQUNkO0FBQUE7QUFBQSxJQUdRLFdBQVc7QUFBQSxJQUNYLFdBQVc7QUFBQSxJQUNYLGNBQWM7QUFBQSxJQUNkLFNBQVM7QUFBQSxJQUNULFNBQVM7QUFBQTtBQUFBLElBR1QsWUFBWTtBQUFBO0FBQUEsSUFDWixjQUFjO0FBQUEsSUFDZCxXQUFXO0FBQUEsSUFDWCxlQUFlO0FBQUEsSUFDZixnQkFBZ0I7QUFBQSxJQUNoQixpQkFBaUI7QUFBQSxJQUNqQixZQUFZO0FBQUE7QUFBQSxJQUNaLFdBQVc7QUFBQSxJQUVYLHdCQUF3QjtBQUFBLElBQ3hCLGdCQUFnQjtBQUFBLElBRWhCO0FBQUEsSUFFUixZQUNFLE9BQ0EscUJBQ0E7QUFDQSxXQUFLLFFBQVE7QUFDYixXQUFLLHNCQUFzQjtBQUUzQixXQUFLLE9BQU8sTUFBTSxJQUFJLFVBQVUsS0FBSyxHQUFHO0FBQ3hDLFdBQUssS0FBSyxTQUFTLEVBQUU7QUFJckIsV0FBSyxhQUFhLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxZQUFZO0FBQ3BELFdBQUssV0FBVyxVQUFVLEtBQUssS0FBSztBQUNwQyxXQUFLLEtBQUssSUFBSSxLQUFLLFVBQVU7QUFHN0IsV0FBSyxlQUFlLE1BQU0sSUFBSSxTQUFTO0FBQ3ZDLFdBQUssS0FBSyxJQUFJLEtBQUssWUFBWTtBQUcvQixXQUFLLGdCQUFnQixNQUFNLElBQUksVUFBVSxHQUFHLENBQUM7QUFDN0MsV0FBSyxlQUFlLE1BQU0sSUFBSSxTQUFTO0FBQ3ZDLFdBQUssaUJBQWlCLE1BQU0sSUFBSSxTQUFTO0FBQ3pDLFdBQUssY0FBYyxJQUFJLENBQUMsS0FBSyxjQUFjLEtBQUssY0FBYyxDQUFDO0FBQy9ELFdBQUssS0FBSyxJQUFJLEtBQUssYUFBYTtBQUloQyxXQUFLLG1CQUFtQixNQUFNLElBQUksVUFBVSxDQUFDLEtBQUssVUFBVSxDQUFDO0FBQzdELFdBQUssZ0JBQWdCLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxXQUFXO0FBQ3RELFdBQUssY0FBYyxVQUFVLEtBQUssS0FBSztBQUN2QyxXQUFLLHFCQUFxQixNQUFNLElBQUksVUFBVSxHQUFHLENBQUM7QUFDbEQsV0FBSyxzQkFBc0IsTUFBTSxJQUFJLFNBQVM7QUFDOUMsV0FBSyxjQUFjLE1BQU0sSUFBSSxTQUFTO0FBQ3RDLFdBQUssZ0JBQWdCLE1BQU0sSUFBSSxLQUFLLEdBQUcsR0FBRyxTQUFTO0FBQUEsUUFDakQsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkIsQ0FBQyxFQUFFLFVBQVUsR0FBRztBQUNoQixXQUFLLGlCQUFpQixJQUFJO0FBQUEsUUFDeEIsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLE1BQ1AsQ0FBQztBQUVELFdBQUssb0JBQW9CLE1BQU0sSUFBSSxVQUFVLEtBQUssVUFBVSxDQUFDO0FBQzdELFdBQUssaUJBQWlCLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxXQUFXO0FBQ3ZELFdBQUssZUFBZSxVQUFVLEtBQUssS0FBSztBQUN4QyxXQUFLLHNCQUFzQixNQUFNLElBQUksVUFBVSxHQUFHLENBQUM7QUFDbkQsV0FBSyx1QkFBdUIsTUFBTSxJQUFJLFNBQVM7QUFDL0MsV0FBSyxlQUFlLE1BQU0sSUFBSSxTQUFTO0FBQ3ZDLFdBQUssaUJBQWlCLE1BQU0sSUFBSSxLQUFLLEdBQUcsR0FBRyxLQUFLO0FBQUEsUUFDOUMsWUFBWTtBQUFBLFFBQ1osVUFBVTtBQUFBLFFBQ1YsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkIsQ0FBQyxFQUFFLFVBQVUsR0FBRztBQUNoQixXQUFLLGtCQUFrQixJQUFJO0FBQUEsUUFDekIsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLFFBQ0wsS0FBSztBQUFBLE1BQ1AsQ0FBQztBQUVELFdBQUssS0FBSyxJQUFJLENBQUMsS0FBSyxrQkFBa0IsS0FBSyxpQkFBaUIsQ0FBQztBQUc3RCxXQUFLLFVBQVUsTUFBTSxJQUFJLFVBQVUsR0FBRyxDQUFDO0FBQ3ZDLFdBQUssUUFBUSxTQUFTLEVBQUU7QUFHeEIsV0FBSyxjQUFjLE1BQU0sSUFBSSxNQUFNLEtBQUssS0FBSyxpQkFBaUI7QUFFOUQsV0FBSyxZQUFZLFNBQVMsSUFBSTtBQUM5QixXQUFLLFlBQVksVUFBVSxNQUFNLElBQUk7QUFDckMsV0FBSyxZQUFZLFNBQVMsRUFBRTtBQUM1QixXQUFLLFlBQVksU0FBUyxDQUFDO0FBRzNCLFlBQU0sV0FBVyxPQUFPLGFBQWEsbUJBQW1CLEdBQUcsV0FBVztBQUN0RSxVQUFJLENBQUMsVUFBVTtBQUNiLGNBQU0sTUFBTSxHQUFHLGVBQWUsQ0FBQyxNQUE0QjtBQUN6RCxjQUFJLEtBQUssY0FBZTtBQUN4QixnQkFBTSxLQUFLLEtBQUssSUFBSSxFQUFFLElBQUksS0FBSyxNQUFNO0FBQ3JDLGdCQUFNLEtBQUssRUFBRSxJQUFJLEtBQUs7QUFDdEIsZ0JBQU0sY0FBYyxLQUFLLEtBQUssV0FBVyxLQUFLLGNBQWMsUUFBUSxLQUFLLE9BQU8sS0FBSyxNQUFNLEtBQUs7QUFDaEcsZUFBSyx3QkFBd0I7QUFDN0IsY0FBSSxhQUFhO0FBQ2YsaUJBQUssWUFBWSxZQUFZLEVBQUUsSUFBSSxHQUFHLEVBQUUsSUFBSSxDQUFDO0FBQzdDLGlCQUFLLFlBQVksU0FBUyxJQUFJO0FBQUEsVUFDaEMsT0FBTztBQUNMLGlCQUFLLFlBQVksU0FBUyxDQUFDO0FBQUEsVUFDN0I7QUFBQSxRQUNGLENBQUM7QUFBQSxNQUNIO0FBRUEsV0FBSyxTQUFTO0FBQUEsSUFDaEI7QUFBQSxJQUVPLG1CQUE2QztBQUNsRCxhQUFPLEVBQUUsR0FBRyxLQUFLLFFBQVEsR0FBRyxLQUFLLE9BQU87QUFBQSxJQUMxQztBQUFBLElBRU8sT0FBTyxPQUFlLFFBQXNCO0FBRWpELFlBQU0sYUFBYSxTQUFTO0FBQzVCLFlBQU0sWUFBWSxhQUFhLEtBQUs7QUFDcEMsWUFBTSxlQUFlLGFBQWEsU0FBUyxLQUFLLFNBQVM7QUFDekQsWUFBTSxVQUFVLEtBQUssSUFBSSxLQUFLLGVBQWUsU0FBUztBQUN0RCxZQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssUUFBUSxFQUFFO0FBR3hDLFlBQU0sS0FBSyxVQUFVO0FBQ3JCLFlBQU0sS0FBSyxVQUFVO0FBQ3JCLFdBQUssY0FBYyxjQUFBQyxRQUFPLEtBQUssTUFBTSxLQUFLLElBQUksSUFBSSxFQUFFLEdBQUcsTUFBTSxJQUFJO0FBRWpFLFdBQUssU0FBUyxRQUFRO0FBQ3RCLFdBQUssU0FBUyxZQUFZLFVBQVU7QUFFcEMsV0FBSyxLQUFLLFlBQVksS0FBSyxRQUFRLEtBQUssTUFBTTtBQUM5QyxXQUFLLEtBQUssU0FBUyxLQUFLLFdBQVc7QUFHbkMsV0FBSyxXQUFXLFNBQVMsSUFBSTtBQUM3QixXQUFLLFdBQVc7QUFDaEIsV0FBSyxjQUFjLFNBQVMsS0FBSyxRQUFRO0FBQ3pDLFdBQUssZUFBZSxTQUFTLEtBQUssUUFBUTtBQUMxQyxXQUFLLFlBQVksU0FBUyxPQUFPLEtBQUssV0FBVztBQUVqRCxXQUFLLFNBQVM7QUFDZCxXQUFLLGFBQWE7QUFDbEIsV0FBSyxpQkFBaUI7QUFBQSxJQUN4QjtBQUFBLElBRVEsV0FBaUI7QUFDdkIsWUFBTSxLQUFLLEtBQUs7QUFDaEIsV0FBSyxhQUFhLE1BQU07QUFFeEIsV0FBSyxhQUFhLFVBQVUsS0FBSyxVQUFVLElBQUk7QUFDL0MsV0FBSyxhQUFhLFVBQVU7QUFDNUIsV0FBSyxhQUFhLElBQUksR0FBRyxHQUFHLElBQUksY0FBQUEsUUFBTyxLQUFLLFNBQVMsSUFBSSxHQUFHLGNBQUFBLFFBQU8sS0FBSyxTQUFTLEdBQUcsR0FBRyxLQUFLO0FBQzVGLFdBQUssYUFBYSxXQUFXO0FBRTdCLFdBQUssYUFBYSxVQUFVLEdBQUcsVUFBVSxHQUFHO0FBQzVDLFdBQUssYUFBYSxZQUFZLEdBQUcsS0FBSyxHQUFHLEdBQUc7QUFFNUMsV0FBSyxhQUFhLE1BQU07QUFFeEIsV0FBSyxhQUFhLFVBQVUsU0FBVSxJQUFJO0FBQzFDLFdBQUssYUFBYSxnQkFBZ0IsQ0FBQyxLQUFLLEdBQUcsS0FBSyxLQUFLLEtBQUssR0FBRyxJQUFJLENBQUM7QUFHbEUsV0FBSyxhQUFhLFVBQVUsVUFBVSxDQUFDO0FBQ3ZDLFdBQUssYUFBYSxnQkFBZ0IsQ0FBQyxLQUFLLEdBQUcsS0FBSyxLQUFLLEtBQUssR0FBRyxJQUFJLENBQUM7QUFHbEUsV0FBSyxhQUFhLFVBQVUsVUFBVSxJQUFJO0FBQzFDLFdBQUssYUFBYSxnQkFBZ0IsQ0FBQyxLQUFLLEdBQUcsS0FBSyxLQUFLLEtBQUssR0FBRyxHQUFHLENBQUM7QUFHakUsV0FBSyxhQUFhLFVBQVUsVUFBVSxDQUFDO0FBQ3ZDLFdBQUssYUFBYSxXQUFXLEdBQUcsR0FBRyxFQUFFO0FBQ3JDLFdBQUssYUFBYSxVQUFVLEtBQUssVUFBVSxHQUFHO0FBQzlDLFdBQUssYUFBYSxhQUFhLEdBQUcsR0FBRyxFQUFFO0FBQ3ZDLFdBQUssYUFBYSxVQUFVLFNBQVUsQ0FBQztBQUN2QyxXQUFLLGFBQWEsV0FBVyxHQUFHLEdBQUcsQ0FBQztBQUNwQyxXQUFLLGFBQWEsVUFBVSxVQUFVLENBQUM7QUFDdkMsV0FBSyxhQUFhLFdBQVcsR0FBRyxHQUFHLEdBQUc7QUFHdEMsaUJBQVcsTUFBTSxDQUFDLENBQUMsSUFBSSxFQUFFLEdBQUc7QUFDMUIsYUFBSyxhQUFhLFVBQVUsVUFBVSxDQUFDO0FBQ3ZDLGFBQUssYUFBYSxXQUFXLElBQUksR0FBRyxDQUFDO0FBQ3JDLGFBQUssYUFBYSxVQUFVLEdBQUcsU0FBVSxHQUFHO0FBQzVDLGFBQUssYUFBYSxhQUFhLElBQUksR0FBRyxDQUFDO0FBQ3ZDLGFBQUssYUFBYSxVQUFVLFNBQVUsQ0FBQztBQUN2QyxhQUFLLGFBQWEsV0FBVyxJQUFJLEdBQUcsR0FBRztBQUFBLE1BQ3pDO0FBR0EsV0FBSyxlQUFlLE1BQU07QUFDMUIsV0FBSyxlQUFlLFVBQVUsVUFBVSxDQUFDO0FBQ3pDLFdBQUssZUFBZSxhQUFhLElBQUksS0FBSyxHQUFHLEtBQUssR0FBRyxHQUFHO0FBQ3hELFdBQUssZUFBZSxVQUFVLEtBQUssU0FBVSxHQUFHO0FBQ2hELFdBQUssZUFBZSxlQUFlLElBQUksS0FBSyxHQUFHLEtBQUssR0FBRyxHQUFHO0FBQUEsSUFDNUQ7QUFBQSxJQUVPLFFBQVEsTUFBZ0IsY0FBYyxPQUFhO0FBQ3hELFdBQUssY0FBYyxFQUFFLEdBQUcsS0FBSztBQUM3QixXQUFLLGdCQUFnQixXQUFXO0FBQ2hDLFdBQUssaUJBQWlCO0FBQUEsSUFDeEI7QUFBQSxJQUVRLGdCQUFnQixhQUE0QjtBQUNsRCxXQUFLLG1CQUFtQixVQUFVLElBQUk7QUFDdEMsV0FBSyxvQkFBb0IsVUFBVSxJQUFJO0FBQ3ZDLFdBQUssUUFBUSxDQUFDO0FBSWQsWUFBTSxjQUFjLE1BQU0sT0FBTyxLQUFLO0FBRXRDLFdBQUssYUFBYSxRQUFRLEtBQUssb0JBQW9CLEtBQUssWUFBWSxhQUFhLEtBQUssWUFBWSxXQUFXLFlBQVksV0FBVztBQUNwSSxXQUFLLGFBQWEsU0FBUyxLQUFLLHFCQUFxQixLQUFLLFlBQVksY0FBYyxLQUFLLFlBQVksWUFBWSxZQUFZLFdBQVc7QUFBQSxJQUMxSTtBQUFBLElBRVEsYUFDTixNQUNBLFdBQ0EsU0FDQSxPQUNBLFlBQ0EsYUFDTTtBQUNOLFlBQU0saUJBQWlCLFNBQVMsV0FBVyxLQUFLLFlBQVksY0FBYyxLQUFLLEtBQUssWUFBWSxjQUFjLElBQzFHLEtBQUssWUFBWSxjQUNqQjtBQUNKLFlBQU0sVUFBVSxpQkFBaUIsT0FBTyxjQUFjO0FBR3RELFlBQU0sVUFBbUIsQ0FBQztBQUMxQixlQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsSUFBSyxTQUFRLEtBQUssRUFBRSxNQUFNLFNBQVMsT0FBTyxFQUFFLENBQUM7QUFDMUUsaUJBQVcsS0FBSyxRQUFTLFNBQVEsS0FBSyxFQUFFLE1BQU0sVUFBVSxPQUFPLEVBQUUsQ0FBQztBQUVsRSxVQUFJLFFBQVEsV0FBVyxFQUFHO0FBRzFCLFlBQU0sWUFBWSxRQUFRLFVBQVUsSUFBSSxRQUFRLFNBQVMsS0FBSyxLQUFLLFFBQVEsU0FBUyxDQUFDO0FBQ3JGLFlBQU0sWUFBWTtBQUVsQixjQUFRLFFBQVEsQ0FBQyxPQUFPLFFBQVE7QUFDOUIsY0FBTSxNQUFNLEtBQUssTUFBTSxNQUFNLFNBQVM7QUFDdEMsY0FBTSxNQUFNLE1BQU07QUFDbEIsY0FBTSxhQUFhLFFBQVEsSUFBSSxLQUFLLElBQUksV0FBVyxRQUFRLE1BQU0sSUFBSSxRQUFRLFNBQVM7QUFDdEYsY0FBTSxVQUFVLGNBQWMsSUFBSSxJQUFJLEtBQUssSUFBSSxJQUFJLFlBQVksS0FBSyxJQUFJLEdBQUcsYUFBYSxJQUFJLENBQUM7QUFDN0YsY0FBTSxLQUFLLE9BQU8sYUFBYSxLQUFLLEtBQUs7QUFDekMsY0FBTSxJQUFJLGFBQWEsTUFBTTtBQUU3QixjQUFNLFdBQVcsS0FBSyxNQUFNLElBQUksVUFBVSxHQUFHLGNBQWMsSUFBSSxLQUFLLENBQUM7QUFDckUsWUFBSTtBQUVKLFlBQUksTUFBTSxTQUFTLFNBQVM7QUFDMUIsZ0JBQU0sSUFBSSxRQUFRLFNBQVMsSUFBSSxPQUFPO0FBQ3RDLGlCQUFPLEtBQUssTUFBTSxJQUFJLE9BQU8sR0FBRyxPQUFPLElBQUksT0FBTyxNQUFNLElBQUksT0FBTyxVQUFVLElBQUk7QUFDakYsZ0JBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxlQUFlO0FBQ3RELGNBQUksVUFBVSxLQUFLLElBQUk7QUFDdkIsY0FBSSxTQUFTLENBQUM7QUFFZCxnQkFBTSxNQUFNLEtBQUssTUFBTSxJQUFJLEtBQUssR0FBRyxPQUFPLElBQUksT0FBTyxLQUFLO0FBQUEsWUFDeEQsWUFBWTtBQUFBLFlBQ1osVUFBVSxRQUFRLFNBQVMsSUFBSSxTQUFTO0FBQUEsWUFDeEMsT0FBTztBQUFBLFlBQ1AsUUFBUTtBQUFBLFlBQ1IsaUJBQWlCO0FBQUEsVUFDbkIsQ0FBQyxFQUFFLFVBQVUsR0FBRztBQUVoQixtQkFBUyxJQUFJLENBQUMsTUFBTSxLQUFLLEdBQUcsQ0FBQztBQUM3QixjQUFJLGVBQWUsRUFBRSxlQUFlLEtBQUssQ0FBQztBQUMxQyxjQUFJLEdBQUcsZUFBZSxDQUFDLFlBQWtDO0FBQ3ZELG9CQUFRLE9BQU8sa0JBQWtCO0FBQ2pDLGtCQUFNLElBQUksU0FBUyx3QkFBd0I7QUFDM0MsaUJBQUssb0JBQW9CLE1BQU0sU0FBUyxHQUFHLEVBQUUsR0FBRyxFQUFFLElBQUksR0FBRyxFQUFFLEtBQUssR0FBRyxDQUFDO0FBQUEsVUFDdEUsQ0FBQztBQUFBLFFBQ0gsT0FBTztBQUNMLGdCQUFNLFlBQVksTUFBTSxTQUFTLEtBQUssUUFBUSxNQUFNLFNBQVMsSUFBSSxRQUFRLE1BQU0sU0FBUyxJQUFJLFFBQVE7QUFDcEcsZ0JBQU0sSUFBSSxRQUFRLFNBQVMsSUFBSSxZQUFZLE9BQU87QUFDbEQsZ0JBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxjQUFjO0FBQ3JELGNBQUksVUFBVSxLQUFLLElBQUk7QUFDdkIsY0FBSSxTQUFTLENBQUM7QUFFZCxnQkFBTSxNQUFNLEtBQUssTUFBTSxJQUFJLEtBQUssR0FBRyxPQUFPLElBQUksUUFBUSxHQUFHLE1BQU0sS0FBSyxLQUFLO0FBQUEsWUFDdkUsWUFBWTtBQUFBLFlBQ1osVUFBVSxRQUFRLFNBQVMsSUFBSSxTQUFTO0FBQUEsWUFDeEMsV0FBVztBQUFBLFlBQ1gsT0FBTztBQUFBLFlBQ1AsUUFBUTtBQUFBLFlBQ1IsaUJBQWlCO0FBQUEsVUFDbkIsQ0FBQyxFQUFFLFVBQVUsR0FBRztBQUVoQixtQkFBUyxJQUFJLENBQUMsS0FBSyxHQUFHLENBQUM7QUFDdkIsY0FBSSxlQUFlLEVBQUUsZUFBZSxLQUFLLENBQUM7QUFDMUMsY0FBSSxHQUFHLGVBQWUsQ0FBQyxZQUFrQztBQUN2RCxvQkFBUSxPQUFPLGtCQUFrQjtBQUNqQyxrQkFBTSxJQUFJLFNBQVMsd0JBQXdCO0FBQzNDLGlCQUFLLG9CQUFvQixNQUFNLFVBQVUsTUFBTSxPQUFPLEVBQUUsR0FBRyxFQUFFLElBQUksR0FBRyxFQUFFLEtBQUssR0FBRyxDQUFDO0FBQUEsVUFDakYsQ0FBQztBQUFBLFFBQ0g7QUFFQSxrQkFBVSxJQUFJLFFBQVE7QUFDdEIsYUFBSyxNQUFNLEtBQUs7QUFBQSxVQUNkLFdBQVc7QUFBQSxVQUNYLE1BQU0sTUFBTTtBQUFBLFVBQ1osT0FBTyxNQUFNO0FBQUEsVUFDYjtBQUFBLFVBQ0EsT0FBTztBQUFBLFVBQ1AsT0FBTztBQUFBLFVBQ1A7QUFBQSxRQUNGLENBQUM7QUFFRCxZQUFJLGFBQWE7QUFDZixtQkFBUyxTQUFTLENBQUM7QUFDbkIsZUFBSyxNQUFNLE9BQU8sSUFBSTtBQUFBLFlBQ3BCLFNBQVM7QUFBQSxZQUNUO0FBQUEsWUFDQSxPQUFPO0FBQUEsWUFDUCxVQUFVO0FBQUEsWUFDVixPQUFPLE1BQU07QUFBQSxZQUNiLE1BQU07QUFBQSxVQUNSLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsbUJBQXlCO0FBQy9CLFlBQU0sVUFBVSxNQUFNLE9BQU8sS0FBSyxXQUFXO0FBQzdDLFlBQU0sV0FBVyxDQUFDLElBQWlDLEtBQThCLFVBQWtCO0FBQ2pHLFlBQUksUUFBUSxLQUFLO0FBQ2pCLFlBQUksWUFBWSxHQUFHLE1BQU07QUFDekIsY0FBTSxJQUFJLEtBQUssSUFBSSxJQUFJLElBQUksUUFBUSxFQUFFO0FBQ3JDLGNBQU0sSUFBSTtBQUNWLFdBQUcsTUFBTTtBQUNULFdBQUcsVUFBVSxTQUFVLElBQUk7QUFDM0IsV0FBRyxnQkFBZ0IsQ0FBQyxJQUFJLEdBQUcsU0FBUyxJQUFJLEdBQUcsR0FBRyxHQUFHLEVBQUU7QUFDbkQsV0FBRyxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQzlCLFdBQUcsa0JBQWtCLENBQUMsSUFBSSxHQUFHLFNBQVMsSUFBSSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsTUFDdkQ7QUFFQSxZQUFNLFVBQVUsZUFBZSxLQUFLLFlBQVksYUFBYSxLQUFLLFlBQVksV0FBVyxJQUFJO0FBQzdGLFlBQU0sV0FBVyxHQUFHLEtBQUssWUFBWSxVQUFVO0FBQy9DLGVBQVMsS0FBSyxhQUFhLEtBQUssZUFBZSxPQUFPO0FBQ3RELGVBQVMsS0FBSyxjQUFjLEtBQUssZ0JBQWdCLFFBQVE7QUFBQSxJQUMzRDtBQUFBLElBRVEsZUFBcUI7QUFDM0IsWUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLFNBQVM7QUFDbkMsWUFBTSxNQUFNLEtBQUssSUFBSSxLQUFLLFNBQVM7QUFDbkMsWUFBTSxLQUFLLENBQUMsS0FBSyxXQUFXO0FBQzVCLFlBQU0sS0FBSyxDQUFDLEtBQUssV0FBVztBQUM1QixZQUFNLEtBQUssS0FBSyxXQUFXO0FBQzNCLFlBQU0sS0FBSyxLQUFLLFdBQVc7QUFFM0IsV0FBSyxjQUFjLFlBQVksS0FBSyxTQUFTO0FBQzdDLFdBQUssaUJBQWlCLFlBQVksSUFBSSxFQUFFO0FBQ3hDLFdBQUssa0JBQWtCLFlBQVksSUFBSSxFQUFFO0FBQ3pDLFdBQUssaUJBQWlCLFlBQVksS0FBSyxRQUFRO0FBQy9DLFdBQUssa0JBQWtCLFlBQVksS0FBSyxRQUFRO0FBQUEsSUFDbEQ7QUFBQSxJQUVPLE9BQU8sSUFBa0I7QUFDOUIsV0FBSyxZQUFZO0FBR2pCLGlCQUFXLFFBQVEsS0FBSyxPQUFPO0FBQzdCLFlBQUksS0FBSyxNQUFNO0FBQ2IsZ0JBQU0sUUFBUSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssV0FBVyxNQUFNLEtBQUssUUFBUSxJQUFJO0FBQzVFLGVBQUssS0FBSyxTQUFTLEtBQUs7QUFBQSxRQUMxQjtBQUFBLE1BQ0Y7QUFFQSxVQUFJLEtBQUssY0FBYztBQUNyQixhQUFLLGlCQUFpQjtBQUN0QixjQUFNLElBQUksS0FBSztBQUNmLGNBQU0sSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLEtBQUssY0FBYztBQUU3QyxjQUFNLE1BQU0sS0FBSyxJQUFJLElBQUksR0FBRyxJQUFJO0FBQ2hDLGNBQU0sYUFBYSxLQUFLLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSSxHQUFHLElBQUksS0FBSyxLQUFLLEdBQUcsSUFBSSxPQUFPLEtBQUssSUFBSSxDQUFDLElBQUksR0FBRztBQUM1RixjQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksSUFBSSxJQUFJLE9BQU87QUFDM0MsYUFBSyxZQUFZLEtBQUssYUFBYSxhQUFhO0FBQ2hELGFBQUssV0FBVyxDQUFDLEtBQUssSUFBSSxJQUFJLElBQUksSUFBSSxPQUFPLE1BQU0sS0FBSztBQUV4RCxZQUFJLEtBQUssaUJBQWlCLEtBQUssZ0JBQWdCO0FBQzdDLGVBQUssZUFBZTtBQUNwQixlQUFLLFlBQVk7QUFDakIsZUFBSyxXQUFXO0FBQUEsUUFDbEI7QUFBQSxNQUNGLE9BQU87QUFFTCxjQUFNLFVBQVUsS0FBSyxJQUFJLEtBQUssV0FBVyxJQUFJLElBQUk7QUFDakQsYUFBSyxZQUFZLGNBQUFBLFFBQU8sS0FBSyxPQUFPLEtBQUssV0FBVyxLQUFLLGNBQWMsU0FBUyxLQUFLLElBQUksR0FBRyxLQUFLLENBQUMsQ0FBQztBQUNuRyxhQUFLLFdBQVcsY0FBQUEsUUFBTyxLQUFLLE9BQU8sS0FBSyxVQUFVLENBQUMsVUFBVSxLQUFLLEtBQUssSUFBSSxHQUFHLEtBQUssQ0FBQyxDQUFDO0FBQUEsTUFDdkY7QUFFQSxXQUFLLGFBQWE7QUFBQSxJQUNwQjtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS08sV0FDTCxXQUNBLGVBQ0EsWUFDTTtBQUNOLFdBQUssZUFBZTtBQUNwQixXQUFLLGdCQUFnQjtBQUNyQixXQUFLLFlBQVksY0FBYyxVQUFVLElBQUk7QUFHN0MsVUFBSSxlQUFlO0FBQ2pCLGFBQUssZ0JBQWdCO0FBQ3JCLGFBQUssWUFBWSxTQUFTLENBQUM7QUFDM0IsYUFBSyxZQUFZLFlBQVksY0FBYyxJQUFJLElBQUksY0FBYyxJQUFJLEVBQUU7QUFDdkUsYUFBSyxNQUFNLE9BQU8sSUFBSTtBQUFBLFVBQ3BCLFNBQVMsS0FBSztBQUFBLFVBQ2QsR0FBRyxjQUFjLElBQUk7QUFBQSxVQUNyQixHQUFHLGNBQWMsSUFBSTtBQUFBLFVBQ3JCLFVBQVU7QUFBQSxVQUNWLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLE1BQU07QUFBQSxVQUNOLFlBQVksTUFBTTtBQUNoQixpQkFBSyxnQkFBZ0I7QUFDckIsZ0JBQUksQ0FBQyxLQUFLLHVCQUF1QjtBQUMvQixtQkFBSyxZQUFZLFNBQVMsQ0FBQztBQUFBLFlBQzdCO0FBQUEsVUFDRjtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0g7QUFHQSxXQUFLLGdCQUFnQixLQUFLLFFBQVEsS0FBSyxRQUFRLFVBQVUsRUFBRTtBQUUzRCxXQUFLLE1BQU0sS0FBSyxZQUFZLEtBQUssaUJBQWlCLEtBQU0sTUFBTTtBQUM1RCxxQkFBYTtBQUFBLE1BQ2YsQ0FBQztBQUFBLElBQ0g7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUtPLG1CQUFtQixRQUFnQixZQUF3QixZQUE4QjtBQUM5RixZQUFNLFFBQVEsS0FBSyxpQkFBaUIsd0JBQXdCO0FBQzVELFlBQU0sU0FBUyxLQUFLLGtCQUFrQix3QkFBd0I7QUFDOUQsWUFBTSxXQUFXLE1BQU0sS0FBSztBQUU1QixZQUFNLFlBQVksQ0FBQyxJQUFZLE9BQWU7QUFDNUMsY0FBTSxJQUFJLEtBQUssTUFBTSxJQUFJLFVBQVUsSUFBSSxFQUFFO0FBQ3pDLGNBQU0sTUFBTSxLQUFLLE1BQU0sSUFBSSxNQUFNLEdBQUcsR0FBRyxjQUFjLEVBQUUsU0FBUyxPQUFPLEtBQUssV0FBVztBQUN2RixjQUFNLE1BQU0sS0FBSyxNQUFNLElBQUksS0FBSyxHQUFHLEdBQUcsSUFBSSxNQUFNLEtBQUs7QUFBQSxVQUNuRCxZQUFZO0FBQUEsVUFDWixVQUFVLEdBQUcsS0FBSyxNQUFNLEtBQUssS0FBSyxXQUFXLENBQUM7QUFBQSxVQUM5QyxPQUFPO0FBQUEsVUFDUCxRQUFRO0FBQUEsVUFDUixpQkFBaUI7QUFBQSxRQUNuQixDQUFDLEVBQUUsVUFBVSxHQUFHO0FBQ2hCLFVBQUUsSUFBSSxDQUFDLEtBQUssR0FBRyxDQUFDO0FBQ2hCLGFBQUssUUFBUSxJQUFJLENBQUM7QUFDbEIsYUFBSyxNQUFNLE9BQU8sSUFBSTtBQUFBLFVBQ3BCLFNBQVM7QUFBQSxVQUNULEdBQUcsS0FBSyxLQUFLLEtBQUs7QUFBQSxVQUNsQixPQUFPO0FBQUEsVUFDUCxPQUFPO0FBQUEsVUFDUCxVQUFVO0FBQUEsVUFDVixNQUFNO0FBQUEsVUFDTixZQUFZLE1BQU0sRUFBRSxRQUFRO0FBQUEsUUFDOUIsQ0FBQztBQUFBLE1BQ0g7QUFFQSxpQkFBVztBQUNYLGdCQUFVLE1BQU0sSUFBSSxNQUFNLEtBQUssUUFBUTtBQUN2QyxnQkFBVSxPQUFPLElBQUksT0FBTyxLQUFLLFFBQVE7QUFDekMsV0FBSyxnQkFBZ0IsTUFBTSxJQUFJLE1BQU0sS0FBSyxVQUFVLFNBQVUsRUFBRTtBQUNoRSxXQUFLLGdCQUFnQixPQUFPLElBQUksT0FBTyxLQUFLLFVBQVUsU0FBVSxFQUFFO0FBRWxFLFdBQUssTUFBTSxLQUFLLFlBQVksS0FBSyxVQUFVO0FBQUEsSUFDN0M7QUFBQTtBQUFBO0FBQUE7QUFBQSxJQUtPLGlCQUFpQixTQUFpQixZQUF3QixZQUE4QjtBQUM3RixZQUFNLGVBQWUsQ0FBQyxNQUFtQztBQUN2RCxVQUFFLE1BQU07QUFDUixjQUFNLGNBQWMsTUFBTSxPQUFPLEtBQUs7QUFDdEMsY0FBTSxPQUFPO0FBQ2IsVUFBRSxVQUFVLEdBQUcsVUFBVSxJQUFJO0FBQzdCLGlCQUFTLElBQUksR0FBRyxJQUFJLFNBQVMsS0FBSztBQUNoQyxnQkFBTSxLQUFLLENBQUMsT0FBTyxJQUFLLE9BQU8sSUFBSztBQUNwQyxZQUFFLFlBQVksSUFBSSxhQUFhLElBQUksSUFBSSxhQUFhLENBQUM7QUFBQSxRQUN2RDtBQUVBLGNBQU0sU0FBUyxPQUFPO0FBQ3RCLFVBQUUsVUFBVSxVQUFVLElBQUk7QUFDMUIsVUFBRSxnQkFBZ0IsQ0FBQyxPQUFPLEdBQUcsYUFBYSxJQUFJLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDN0Q7QUFFQSxtQkFBYSxLQUFLLG1CQUFtQjtBQUNyQyxtQkFBYSxLQUFLLG9CQUFvQjtBQUV0QyxZQUFNLFFBQVEsS0FBSyxpQkFBaUIsd0JBQXdCO0FBQzVELFlBQU0sU0FBUyxLQUFLLGtCQUFrQix3QkFBd0I7QUFDOUQsWUFBTSxXQUFXLE1BQU0sS0FBSztBQUU1QixXQUFLLGdCQUFnQixNQUFNLElBQUksTUFBTSxLQUFLLFVBQVUsVUFBVSxFQUFFO0FBQ2hFLFdBQUssZ0JBQWdCLE9BQU8sSUFBSSxPQUFPLEtBQUssVUFBVSxVQUFVLEVBQUU7QUFFbEUsV0FBSyxNQUFNLEtBQUssWUFBWSxLQUFLLE1BQU07QUFDckMsbUJBQVc7QUFDWCxhQUFLLG9CQUFvQixNQUFNO0FBQy9CLGFBQUsscUJBQXFCLE1BQU07QUFDaEMsYUFBSyxNQUFNLEtBQUssWUFBWSxLQUFLLFVBQVU7QUFBQSxNQUM3QyxDQUFDO0FBQUEsSUFDSDtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS08seUJBQXlCLFVBQWtCLFlBQThCO0FBQzlFLFlBQU0sUUFBUSxLQUFLLGlCQUFpQix3QkFBd0I7QUFDNUQsWUFBTSxLQUFLLE1BQU07QUFDakIsWUFBTSxLQUFLLE1BQU0sS0FBSyxNQUFNLEtBQUs7QUFHakMsV0FBSyxnQkFBZ0IsSUFBSSxJQUFJLFVBQVUsRUFBRTtBQUN6QyxXQUFLLGdCQUFnQixJQUFJLElBQUksVUFBVSxFQUFFO0FBR3pDLFlBQU0sU0FBUyxLQUFLLE1BQU0sSUFBSSxLQUFLLElBQUksS0FBSyxJQUFJLE9BQU8sUUFBUSxLQUFLO0FBQUEsUUFDbEUsWUFBWTtBQUFBLFFBQ1osVUFBVSxHQUFHLEtBQUssTUFBTSxLQUFLLEtBQUssV0FBVyxDQUFDO0FBQUEsUUFDOUMsT0FBTztBQUFBLFFBQ1AsUUFBUTtBQUFBLFFBQ1IsaUJBQWlCO0FBQUEsTUFDbkIsQ0FBQyxFQUFFLFVBQVUsR0FBRztBQUNoQixXQUFLLFFBQVEsSUFBSSxNQUFNO0FBQ3ZCLFdBQUssTUFBTSxPQUFPLElBQUk7QUFBQSxRQUNwQixTQUFTO0FBQUEsUUFDVCxHQUFHLEtBQUssS0FBSyxLQUFLO0FBQUEsUUFDbEIsT0FBTztBQUFBLFFBQ1AsT0FBTyxFQUFFLE1BQU0sR0FBRyxJQUFJLEVBQUU7QUFBQSxRQUN4QixVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsUUFDTixZQUFZLE1BQU0sT0FBTyxRQUFRO0FBQUEsTUFDbkMsQ0FBQztBQUdELFlBQU0sVUFBVSxLQUFLLE1BQU0sTUFBTSxRQUFRO0FBQ3pDLFlBQU0sVUFBVTtBQUNoQixlQUFTLElBQUksR0FBRyxJQUFJLEdBQUcsS0FBSztBQUMxQixjQUFNLE9BQU8sS0FBSyxNQUFNLElBQUksTUFBTSxJQUFJLElBQUksV0FBVyxFQUFFLFNBQVMsT0FBTyxLQUFLLFdBQVc7QUFDdkYsYUFBSyxRQUFRLElBQUksSUFBSTtBQUNyQixjQUFNLE9BQU8sS0FBSyxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLEVBQUU7QUFDN0MsY0FBTSxPQUFPLEtBQUssY0FBQUEsUUFBTyxLQUFLLFFBQVEsSUFBSSxHQUFHO0FBQzdDLGFBQUssTUFBTSxPQUFPLElBQUk7QUFBQSxVQUNwQixTQUFTO0FBQUEsVUFDVCxHQUFHO0FBQUEsVUFDSCxHQUFHO0FBQUEsVUFDSCxVQUFVLE1BQU0sSUFBSTtBQUFBLFVBQ3BCLE1BQU07QUFBQSxVQUNOLFlBQVksTUFBTTtBQUNoQixpQkFBSyxNQUFNLE9BQU8sSUFBSTtBQUFBLGNBQ3BCLFNBQVM7QUFBQSxjQUNULEdBQUc7QUFBQSxjQUNILEdBQUc7QUFBQSxjQUNILE9BQU87QUFBQSxjQUNQLE9BQU87QUFBQSxjQUNQLFVBQVU7QUFBQSxjQUNWLE1BQU07QUFBQSxjQUNOLFlBQVksTUFBTSxLQUFLLFFBQVE7QUFBQSxZQUNqQyxDQUFDO0FBQUEsVUFDSDtBQUFBLFFBQ0YsQ0FBQztBQUFBLE1BQ0g7QUFFQSxXQUFLLE1BQU0sS0FBSyxZQUFZLE1BQU0sVUFBVTtBQUFBLElBQzlDO0FBQUEsSUFFUSxnQkFBZ0IsSUFBWSxJQUFZLE9BQWUsT0FBcUI7QUFDbEYsZUFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsY0FBTSxRQUFTLEtBQUssS0FBSyxJQUFJLElBQUssUUFBUSxjQUFBQSxRQUFPLEtBQUssYUFBYSxPQUFPLElBQUk7QUFDOUUsY0FBTSxPQUFPLGNBQUFBLFFBQU8sS0FBSyxhQUFhLElBQUksRUFBRSxJQUFJLEtBQUs7QUFDckQsY0FBTSxPQUFPLEtBQUssTUFBTSxJQUFJLEtBQUssSUFBSSxJQUFJLEdBQUcsR0FBRyxHQUFHLE9BQU8sQ0FBQztBQUMxRCxhQUFLLFNBQVMsY0FBQUEsUUFBTyxLQUFLLGFBQWEsS0FBSyxJQUFJLElBQUksS0FBSyxXQUFXO0FBQ3BFLGFBQUssUUFBUSxJQUFJLElBQUk7QUFDckIsYUFBSyxNQUFNLE9BQU8sSUFBSTtBQUFBLFVBQ3BCLFNBQVM7QUFBQSxVQUNULEdBQUcsS0FBSyxLQUFLLElBQUksS0FBSyxJQUFJO0FBQUEsVUFDMUIsR0FBRyxLQUFLLEtBQUssSUFBSSxLQUFLLElBQUksT0FBTztBQUFBLFVBQ2pDLE9BQU8sY0FBQUEsUUFBTyxLQUFLLFFBQVEsTUFBTSxHQUFHO0FBQUEsVUFDcEMsT0FBTztBQUFBLFVBQ1AsT0FBTztBQUFBLFVBQ1AsVUFBVSxjQUFBQSxRQUFPLEtBQUssUUFBUSxLQUFLLEdBQUc7QUFBQSxVQUN0QyxNQUFNO0FBQUEsVUFDTixZQUFZLE1BQU0sS0FBSyxRQUFRO0FBQUEsUUFDakMsQ0FBQztBQUFBLE1BQ0g7QUFBQSxJQUNGO0FBQUEsSUFFTyxVQUFnQjtBQUNyQixXQUFLLEtBQUssUUFBUSxJQUFJO0FBQ3RCLFdBQUssUUFBUSxRQUFRLElBQUk7QUFDekIsV0FBSyxZQUFZLFFBQVE7QUFBQSxJQUMzQjtBQUFBLEVBQ0Y7OztBQ2xwQk8sTUFBTSxnQkFBTixNQUFvQjtBQUFBLElBQ2pCO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUNBO0FBQUEsSUFFQSxhQUE0QjtBQUFBLElBQzVCO0FBQUEsSUFFUixZQUFZLFdBQXdCO0FBQ2xDLFdBQUssWUFBWTtBQUVqQixXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDakQsV0FBSyxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQzNELFdBQUssaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFDL0QsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssWUFBWSxTQUFTLGVBQWUsWUFBWTtBQUNyRCxXQUFLLFlBQVksU0FBUyxlQUFlLFlBQVk7QUFDckQsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssaUJBQWlCLFNBQVMsZUFBZSxpQkFBaUI7QUFDL0QsV0FBSyxlQUFlLFNBQVMsZUFBZSxlQUFlO0FBQzNELFdBQUssZ0JBQWdCLFNBQVMsZUFBZSxnQkFBZ0I7QUFDN0QsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNuRCxXQUFLLFVBQVUsU0FBUyxlQUFlLFVBQVU7QUFDakQsV0FBSyxVQUFVLFNBQVMsZUFBZSxVQUFVO0FBQ2pELFdBQUssV0FBVyxTQUFTLGVBQWUsV0FBVztBQUNuRCxXQUFLLGFBQWEsU0FBUyxlQUFlLGFBQWE7QUFDdkQsV0FBSyxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUNoRSxXQUFLLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDbkQsV0FBSyxXQUFXLFNBQVMsZUFBZSxXQUFXO0FBQ25ELFdBQUssa0JBQWtCLFNBQVMsZUFBZSxrQkFBa0I7QUFDakUsV0FBSyxpQkFBaUIsU0FBUyxlQUFlLGtCQUFrQjtBQUNoRSxXQUFLLGVBQWUsU0FBUyxlQUFlLGdCQUFnQjtBQUM1RCxXQUFLLFdBQVcsU0FBUyxlQUFlLFdBQVc7QUFDbkQsV0FBSyxhQUFhLFNBQVMsZUFBZSxhQUFhO0FBQ3ZELFdBQUssVUFBVSxTQUFTLGVBQWUsVUFBVTtBQUdqRCxZQUFNLFdBQVcsT0FBTyxhQUFhLG1CQUFtQixHQUFHLFdBQVc7QUFDdEUsV0FBSyxnQkFBZ0IsY0FBYyxXQUMvQiw0RUFDQTtBQUVKLFdBQUssU0FBUyxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxRQUFRLENBQUM7QUFDdEUsV0FBSyxVQUFVLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxVQUFVLFNBQVMsQ0FBQztBQUN4RSxXQUFLLFFBQVEsaUJBQWlCLFNBQVMsTUFBTSxLQUFLLFVBQVUsYUFBYSxDQUFDO0FBQzFFLFdBQUssUUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQzNDLGNBQU0sUUFBUSxLQUFLLFVBQVUsYUFBYTtBQUMxQyxhQUFLLFNBQVMsS0FBSztBQUFBLE1BQ3JCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxTQUFTLFdBQXlCO0FBQ3ZDLFdBQUssU0FBUyxXQUFXO0FBQ3pCLFdBQUssU0FBUyxjQUFjO0FBQzVCLFVBQUksWUFBWSxHQUFHO0FBQ2pCLGFBQUssZUFBZSxVQUFVLE9BQU8sV0FBVztBQUNoRCxhQUFLLGFBQWEsY0FBYyxPQUFPLFNBQVM7QUFBQSxNQUNsRDtBQUFBLElBQ0Y7QUFBQSxJQUVPLFVBQVUsTUFBd0I7QUFDdkMsVUFBSSxTQUFTLFNBQVM7QUFDcEIsYUFBSyxhQUFhLFVBQVUsT0FBTyxRQUFRO0FBQzNDLGFBQUssZUFBZSxVQUFVLElBQUksUUFBUTtBQUMxQyxhQUFLLFFBQVEsVUFBVSxJQUFJLFdBQVc7QUFBQSxNQUN4QyxXQUFXLFNBQVMsV0FBVztBQUM3QixhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxlQUFlLFVBQVUsSUFBSSxRQUFRO0FBQzFDLGFBQUssUUFBUSxVQUFVLE9BQU8sV0FBVztBQUFBLE1BQzNDLE9BQU87QUFDTCxhQUFLLGFBQWEsVUFBVSxJQUFJLFFBQVE7QUFDeEMsYUFBSyxlQUFlLFVBQVUsT0FBTyxRQUFRO0FBQzdDLGFBQUssUUFBUSxVQUFVLElBQUksV0FBVztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBVSxRQUFtQixPQUFlLE9BQWUsTUFBc0I7QUFDdEYsV0FBSyxVQUFVLGNBQWMsVUFBVSxRQUFRLENBQUMsTUFBTSxLQUFLO0FBQzNELFdBQUssU0FBUyxjQUFjLE9BQU8sU0FBUyxRQUFRLGFBQWE7QUFDakUsV0FBSyxlQUFlLE1BQU0sUUFBUTtBQUNsQyxXQUFLLGtCQUFrQixNQUFNO0FBQzdCLFdBQUssZUFBZTtBQUFBLElBQ3RCO0FBQUEsSUFFTyxlQUFlLE1BQWdCLE9BQTRDO0FBQ2hGLFdBQUssYUFBYSxZQUFZLG1CQUFtQixJQUFJO0FBQ3JELFdBQUssZUFBZSxVQUFVLE9BQU8sVUFBVSxVQUFVLFFBQVE7QUFDakUsV0FBSyxlQUFlLFVBQVUsT0FBTyxTQUFTLFVBQVUsT0FBTztBQUFBLElBQ2pFO0FBQUEsSUFFUSxrQkFBa0IsUUFBeUI7QUFFakQsV0FBSyxTQUFTLGlCQUFpQixRQUFRLEVBQUUsUUFBUSxDQUFDLE1BQU0sRUFBRSxPQUFPLENBQUM7QUFDbEUsV0FBSyxTQUFTLGlCQUFpQixRQUFRLEVBQUUsUUFBUSxDQUFDLE1BQU0sRUFBRSxPQUFPLENBQUM7QUFFbEUsaUJBQVcsS0FBSyxPQUFPLFlBQVk7QUFDakMsY0FBTSxNQUFNLFNBQVMsY0FBYyxRQUFRO0FBQzNDLFlBQUksT0FBTztBQUNYLFlBQUksWUFBWTtBQUNoQixZQUFJLGNBQWMsVUFBSyxDQUFDO0FBQ3hCLFlBQUksYUFBYSxjQUFjLFlBQVksQ0FBQyx1QkFBdUI7QUFDbkUsWUFBSSxpQkFBaUIsU0FBUyxNQUFNLEtBQUssVUFBVSxXQUFXLENBQUMsQ0FBQztBQUNoRSxhQUFLLFNBQVMsWUFBWSxHQUFHO0FBQUEsTUFDL0I7QUFFQSxpQkFBVyxLQUFLLE9BQU8sWUFBWTtBQUNqQyxjQUFNLE1BQU0sU0FBUyxjQUFjLFFBQVE7QUFDM0MsWUFBSSxPQUFPO0FBQ1gsWUFBSSxZQUFZO0FBQ2hCLFlBQUksY0FBYyxRQUFLLENBQUM7QUFDeEIsWUFBSSxhQUFhLGNBQWMsd0JBQXdCLENBQUMsZUFBZTtBQUN2RSxZQUFJLGlCQUFpQixTQUFTLE1BQU0sS0FBSyxVQUFVLFNBQVMsQ0FBQyxDQUFDO0FBQzlELGFBQUssU0FBUyxZQUFZLEdBQUc7QUFBQSxNQUMvQjtBQUFBLElBQ0Y7QUFBQSxJQUVPLGtCQUFrQixTQUF3QjtBQUMvQyxXQUFLLFNBQVMsaUJBQWlCLFFBQVEsRUFBRSxRQUFRLENBQUMsTUFBTTtBQUN0RCxRQUFDLEVBQXdCLFdBQVcsQ0FBQztBQUFBLE1BQ3ZDLENBQUM7QUFDRCxXQUFLLFNBQVMsaUJBQWlCLFFBQVEsRUFBRSxRQUFRLENBQUMsTUFBTTtBQUN0RCxRQUFDLEVBQXdCLFdBQVcsQ0FBQztBQUFBLE1BQ3ZDLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxTQUFTLE9BQWUsVUFBVSxPQUFhO0FBQ3BELFdBQUssU0FBUyxjQUFjLE9BQU8sS0FBSztBQUN4QyxVQUFJLFNBQVM7QUFDWCxhQUFLLFNBQVMsVUFBVSxJQUFJLE1BQU07QUFDbEMsZUFBTyxXQUFXLE1BQU0sS0FBSyxTQUFTLFVBQVUsT0FBTyxNQUFNLEdBQUcsR0FBRztBQUFBLE1BQ3JFO0FBQUEsSUFDRjtBQUFBLElBRU8sVUFBVSxTQUFpQixPQUFpQyxRQUFRLGFBQWEsTUFBWTtBQUNsRyxXQUFLLGNBQWMsY0FBYztBQUNqQyxXQUFLLGNBQWMsWUFBWSwwQkFBMEIsSUFBSTtBQUM3RCxVQUFJLEtBQUssZUFBZSxNQUFNO0FBQzVCLGVBQU8sYUFBYSxLQUFLLFVBQVU7QUFBQSxNQUNyQztBQUNBLFdBQUssYUFBYSxPQUFPLFdBQVcsTUFBTTtBQUN4QyxhQUFLLGNBQWMsVUFBVSxPQUFPLFNBQVM7QUFDN0MsYUFBSyxhQUFhO0FBQUEsTUFDcEIsR0FBRyxVQUFVO0FBQUEsSUFDZjtBQUFBLElBRU8sZUFBZSxNQUFvQjtBQUN4QyxXQUFLLGVBQWUsY0FBYztBQUNsQyxXQUFLLFdBQVcsVUFBVSxJQUFJLFNBQVM7QUFDdkMsV0FBSyxRQUFRLFVBQVUsSUFBSSxXQUFXO0FBQUEsSUFDeEM7QUFBQSxJQUVPLGlCQUF1QjtBQUM1QixXQUFLLFdBQVcsVUFBVSxPQUFPLFNBQVM7QUFDMUMsV0FBSyxRQUFRLFVBQVUsT0FBTyxXQUFXO0FBQUEsSUFDM0M7QUFBQSxJQUVPLFNBQVMsT0FBc0I7QUFDcEMsV0FBSyxTQUFTLGNBQWMsUUFBUSxjQUFPO0FBQUEsSUFDN0M7QUFBQSxJQUVPLFlBQVksT0FBZSxlQUF1QixPQUFlLFdBQXlCO0FBQy9GLFdBQUssU0FBUyxjQUFjLE9BQU8sS0FBSztBQUN4QyxXQUFLLFdBQVcsY0FBYyxHQUFHLGFBQWEsSUFBSSxLQUFLO0FBQ3ZELFdBQUssUUFBUSxjQUFjLE9BQU8sU0FBUztBQUMzQyxXQUFLLFVBQVUsVUFBVTtBQUFBLElBQzNCO0FBQUEsRUFDRjs7O0FDekhBLFdBQVMsUUFBUSxHQUFtQjtBQUNsQyxXQUFPLE9BQU8sU0FBUyxDQUFDLElBQUksS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsQ0FBQyxDQUFDLElBQUk7QUFBQSxFQUM1RDtBQUVBLGlCQUFlLGNBQWMsS0FBc0M7QUFDakUsVUFBTSxNQUFNLE1BQU0sVUFBMEIsS0FBSyxJQUFJO0FBQ3JELFdBQU8sT0FBTyxRQUFRLFlBQVksTUFBTTtBQUFBLEVBQzFDO0FBRUEsV0FBUyxlQUFlLEtBQWEsT0FBc0I7QUFDekQsU0FBSyxVQUFVLEtBQUssS0FBSztBQUFBLEVBQzNCO0FBR08sV0FBUyxZQUFZLFVBQXdCLENBQUMsR0FBaUI7QUFDcEUsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxZQUFZLFFBQVEsUUFBUSxhQUFhLEdBQUc7QUFDaEQsUUFBSSxRQUFRLFFBQVEsUUFBUSxTQUFTLEtBQUs7QUFDMUMsVUFBTSxpQkFBaUIsUUFBUTtBQUMvQixVQUFNLHFCQUFxQixLQUFLLElBQUksR0FBRyxRQUFRLHNCQUFzQixFQUFFO0FBQ3ZFLFVBQU0sTUFBTSxRQUFRLFFBQVEsTUFBTSxZQUFZLElBQUk7QUFFbEQsUUFBSSxNQUEyQjtBQUMvQixRQUFJLGFBQThCO0FBQ2xDLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxVQUEyQjtBQUMvQixRQUFJLFdBQVc7QUFDZixRQUFJLG9CQUFvQjtBQUV4QixVQUFNLFdBQVcsb0JBQUksSUFBeUI7QUFDOUMsVUFBTSxVQUFVLG9CQUFJLElBQXlCO0FBQzdDLFVBQU0sZUFBZSxvQkFBSSxJQUEyQjtBQUNwRCxVQUFNLGlCQUFpQixvQkFBSSxJQUFZO0FBQ3ZDLFVBQU0saUJBQWlCLG9CQUFJLElBQXlDO0FBQ3BFLFVBQU0sWUFBWSxvQkFBSSxJQUFvQjtBQUUxQyxRQUFJLGFBSU87QUFDWCxRQUFJLGFBQXlEO0FBQzdELFFBQUksZ0JBQStCO0FBQ25DLFFBQUksZ0JBQWdCO0FBRXBCLFFBQUksZ0JBQWdCO0FBQ2xCLFdBQUssY0FBYyxjQUFjLEVBQUUsS0FBSyxDQUFDLFVBQVU7QUFDakQsWUFBSSxDQUFDLFlBQVksQ0FBQyxxQkFBcUIsVUFBVSxNQUFNO0FBQ3JELGtCQUFRO0FBQ1Isb0JBQVU7QUFBQSxRQUNaO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsWUFBa0I7QUFDekIsVUFBSSxXQUFZLFlBQVcsS0FBSyxRQUFRLFFBQVEsSUFBSTtBQUNwRCxVQUFJLFFBQVMsU0FBUSxLQUFLLFFBQVE7QUFDbEMsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQUEsSUFDcEM7QUFFQSxhQUFTLGdCQUFxQztBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUNyQixVQUFJLElBQUssUUFBTztBQUNoQixZQUFNLE9BQ0osUUFBUSxrQkFDUCxNQUFNO0FBQ0wsY0FBTSxXQUNKLFdBQVcsZ0JBQ1YsV0FDRTtBQUNMLFlBQUksQ0FBQyxTQUFVLE9BQU0sSUFBSSxNQUFNLDBCQUEwQjtBQUN6RCxlQUFPLElBQUksU0FBUztBQUFBLE1BQ3RCO0FBQ0YsVUFBSTtBQUNGLGNBQU0sS0FBSztBQUNYLHFCQUFhLElBQUksV0FBVztBQUM1QixrQkFBVSxJQUFJLFdBQVc7QUFDekIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGdCQUFRLFFBQVEsVUFBVTtBQUMxQixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsbUJBQVcsUUFBUSxJQUFJLFdBQVc7QUFDbEMsa0JBQVU7QUFDVixlQUFPO0FBQUEsTUFDVCxRQUFRO0FBQ04sY0FBTTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLFdBQVcsS0FBZ0Q7QUFDeEUsVUFBSTtBQUVGLGNBQU0sTUFBTSxNQUFNLE1BQU0sT0FBTyxHQUFHLENBQUM7QUFDbkMsWUFBSSxDQUFDLElBQUksR0FBSSxRQUFPO0FBQ3BCLGVBQU8sTUFBTSxJQUFJLFlBQVk7QUFBQSxNQUMvQixRQUFRO0FBQ04sZUFBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBRUEsbUJBQWUsY0FBYyxVQUErQztBQUMxRSxVQUFJLFNBQVUsUUFBTztBQUNyQixZQUFNLFNBQVMsUUFBUSxJQUFJLFFBQVE7QUFDbkMsVUFBSSxPQUFRLFFBQU87QUFDbkIsWUFBTSxXQUFXLGVBQWUsSUFBSSxRQUFRO0FBQzVDLFVBQUksU0FBVSxRQUFPO0FBRXJCLFlBQU0sUUFBUSxZQUFZO0FBQ3hCLFlBQUk7QUFDRixnQkFBTSxjQUFjLGFBQWEsSUFBSSxRQUFRO0FBQzdDLGNBQUksYUFBYTtBQUNmLGtCQUFNO0FBQ04sZ0JBQUksU0FBVSxRQUFPO0FBQ3JCLGtCQUFNLFlBQVksUUFBUSxJQUFJLFFBQVE7QUFDdEMsZ0JBQUksVUFBVyxRQUFPO0FBQUEsVUFDeEI7QUFDQSxnQkFBTSxXQUFXLGNBQWM7QUFDL0IsY0FBSSxDQUFDLFNBQVUsUUFBTztBQUN0QixjQUFJLFFBQVEsU0FBUyxJQUFJLFFBQVE7QUFDakMsY0FBSSxDQUFDLE9BQU87QUFDVixnQkFBSSxlQUFlLElBQUksUUFBUSxFQUFHLFFBQU87QUFDekMsa0JBQU0sVUFBVSxNQUFNLFdBQVcsUUFBUTtBQUN6QyxnQkFBSSxDQUFDLFdBQVcsU0FBVSxRQUFPO0FBQ2pDLG9CQUFRO0FBQUEsVUFDVjtBQUVBLGdCQUFNLE1BQU0sTUFBTSxTQUFTLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3pELGNBQUksU0FBVSxRQUFPO0FBQ3JCLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixrQkFBUSxJQUFJLFVBQVUsR0FBRztBQUN6QixpQkFBTztBQUFBLFFBQ1QsUUFBUTtBQUNOLG1CQUFTLE9BQU8sUUFBUTtBQUN4QixpQkFBTztBQUFBLFFBQ1QsVUFBRTtBQUNBLHlCQUFlLE9BQU8sUUFBUTtBQUFBLFFBQ2hDO0FBQUEsTUFDRixHQUFHO0FBQ0gscUJBQWUsSUFBSSxVQUFVLElBQUk7QUFDakMsYUFBTztBQUFBLElBQ1Q7QUFFQSxhQUFTLFFBQVEsU0FBUyxHQUFTO0FBQ2pDO0FBQ0EsbUJBQWE7QUFDYixzQkFBZ0I7QUFDaEIsVUFBSSxDQUFDLFdBQVk7QUFDakIsWUFBTSxTQUFTO0FBQ2YsbUJBQWE7QUFDYixVQUFJO0FBQ0YsWUFBSSxTQUFTLEtBQUssT0FBTyxPQUFPLEtBQUssS0FBSyx5QkFBeUI7QUFDakUsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsaUJBQU8sS0FBSyxLQUFLLHdCQUF3QixDQUFDO0FBQzFDLGlCQUFPLEtBQUssS0FBSyxpQkFBaUIsT0FBTyxLQUFLLEtBQUssT0FBTyxDQUFDO0FBQzNELGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsR0FBRyxJQUFJLFNBQVMsR0FBSTtBQUM3RCxpQkFBTyxPQUFPLEtBQUssSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUN0QyxPQUFPO0FBQ0wsaUJBQU8sT0FBTyxLQUFLO0FBQUEsUUFDckI7QUFBQSxNQUNGLFFBQVE7QUFBQSxNQUVSO0FBQUEsSUFDRjtBQUVBLGFBQVMsWUFBWSxLQUFhLE1BQXNCLEtBQW1CO0FBQ3pFLHNCQUFnQjtBQUNoQixXQUFLLGNBQWMsR0FBRyxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQ3ZDLFlBQUksUUFBUSxpQkFBaUIsa0JBQWtCLEtBQUs7QUFDbEQsMEJBQWdCO0FBQUEsUUFDbEI7QUFDQSxZQUFJLFlBQVksUUFBUSxpQkFBaUIsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFNBQVM7QUFDcEU7QUFBQSxRQUNGO0FBQ0EsWUFBSSxJQUFJLFVBQVUsYUFBYTtBQUM3Qix1QkFBYSxFQUFDLEtBQUssS0FBSTtBQUN2QjtBQUFBLFFBQ0Y7QUFDQSxjQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsY0FBTSxPQUFPLElBQUksV0FBVztBQUM1QixjQUFNLFlBQVksUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxlQUFPLFNBQVM7QUFDaEIsZUFBTyxPQUFPLEtBQUssUUFBUTtBQUMzQixlQUFPLFFBQVEsSUFBSTtBQUNuQixhQUFLLFFBQVEsT0FBTztBQUNwQixjQUFNLFNBQVMsS0FBSyxJQUFJLEdBQUcsS0FBSyxVQUFVLENBQUM7QUFDM0MsWUFBSSxTQUFTLEtBQUssS0FBSyxLQUFLLHlCQUF5QjtBQUNuRCxnQkFBTSxJQUFJLElBQUk7QUFDZCxlQUFLLEtBQUssaUJBQWlCLEdBQUcsQ0FBQztBQUMvQixlQUFLLEtBQUssd0JBQXdCLFdBQVcsSUFBSSxTQUFTLEdBQUk7QUFBQSxRQUNoRSxPQUFPO0FBQ0wsZUFBSyxLQUFLLFFBQVE7QUFBQSxRQUNwQjtBQUNBLGVBQU8sVUFBVSxNQUFNO0FBQ3JCLGNBQUksWUFBWSxXQUFXLFFBQVE7QUFDakMseUJBQWE7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUNBLGVBQU8sTUFBTTtBQUNiLHFCQUFhLEVBQUMsS0FBSyxRQUFRLEtBQUk7QUFBQSxNQUNqQyxDQUFDO0FBQUEsSUFDSDtBQUVBLGFBQVMsUUFBUSxVQUFrQixPQUF1QixDQUFDLEdBQVM7QUFDbEUsVUFBSSxTQUFVO0FBQ2QsVUFBSSxZQUFZLFFBQVEsWUFBWSxrQkFBa0IsU0FBVTtBQUNoRSxjQUFRLEtBQUssVUFBVSxDQUFDO0FBQ3hCLFlBQU0sTUFBTSxFQUFFO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGFBQWE7QUFDL0MscUJBQWEsRUFBQyxLQUFLLFVBQVUsS0FBSTtBQUNqQztBQUFBLE1BQ0Y7QUFDQSxrQkFBWSxVQUFVLE1BQU0sR0FBRztBQUFBLElBQ2pDO0FBRUEsbUJBQWUsU0FBd0I7QUFDckMsVUFBSSxTQUFVO0FBQ2QsWUFBTSxXQUFXLGNBQWM7QUFDL0IsVUFBSSxDQUFDLFNBQVU7QUFDZixVQUFJLFNBQVMsVUFBVSxhQUFhO0FBQ2xDLFlBQUk7QUFDRixnQkFBTSxTQUFTLE9BQU87QUFBQSxRQUN4QixRQUFRO0FBQ047QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUNBLFVBQUksU0FBUyxVQUFVLFdBQVc7QUFDaEMsY0FBTSxNQUFNO0FBQ1osWUFBSSxjQUFjLENBQUMsVUFBVTtBQUMzQixnQkFBTSxFQUFDLEtBQUssS0FBSSxJQUFJO0FBQ3BCLHVCQUFhO0FBQ2Isc0JBQVksS0FBSyxNQUFNLGFBQWE7QUFBQSxRQUN0QztBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBQ2xDLFVBQU0sTUFBTyxXQUFpQztBQUM5QyxRQUFJLEtBQUssa0JBQWtCO0FBQ3pCLFlBQU0sWUFBWSxNQUFNO0FBQ3RCLGFBQUssT0FBTztBQUFBLE1BQ2Q7QUFDQSxVQUFJLGlCQUFpQixlQUFlLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQ3JFLFVBQUksaUJBQWlCLFdBQVcsV0FBVyxFQUFDLFFBQVEsTUFBTSxPQUFNLENBQUM7QUFBQSxJQUNuRTtBQUVBLFdBQU87QUFBQSxNQUNMLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQSxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBO0FBQUEsTUFDQSxNQUFNLEtBQUssUUFBUTtBQUNqQixZQUFJLFNBQVUsUUFBTyxFQUFDLFFBQVEsQ0FBQyxHQUFHLFFBQVEsT0FBTyxLQUFLLE1BQU0sRUFBQztBQUM3RCxjQUFNLFNBQW1CLENBQUM7QUFDMUIsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sUUFBUTtBQUFBLFVBQ1osT0FBTyxRQUFRLE1BQU0sRUFBRSxJQUFJLENBQUMsQ0FBQyxLQUFLLEdBQUcsTUFBTTtBQUN6QywyQkFBZSxJQUFJLEdBQUc7QUFDdEIsa0JBQU0sUUFBUSxZQUFZO0FBQ3hCLG9CQUFNLFFBQVEsTUFBTSxXQUFXLEdBQUc7QUFDbEMsa0JBQUksQ0FBQyxTQUFTLFVBQVU7QUFDdEIsdUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxjQUNGO0FBQ0Esa0JBQUksS0FBSztBQUNQLG9CQUFJO0FBQ0Ysd0JBQU0sTUFBTSxNQUFNLElBQUksZ0JBQWdCLE1BQU0sTUFBTSxDQUFDLENBQUM7QUFDcEQsc0JBQUksVUFBVTtBQUNaLDJCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsa0JBQ0Y7QUFDQSwwQkFBUSxJQUFJLEtBQUssR0FBRztBQUNwQix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGLFFBQVE7QUFDTix5QkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGdCQUNGO0FBQUEsY0FDRjtBQUNBLHVCQUFTLElBQUksS0FBSyxLQUFLO0FBQ3ZCLHFCQUFPLEtBQUssR0FBRztBQUFBLFlBQ2pCLEdBQUc7QUFDSCxrQkFBTSxVQUFVLEtBQUssUUFBUSxNQUFNO0FBQ2pDLGtCQUFJLGFBQWEsSUFBSSxHQUFHLE1BQU0sU0FBUztBQUNyQyw2QkFBYSxPQUFPLEdBQUc7QUFBQSxjQUN6QjtBQUFBLFlBQ0YsQ0FBQztBQUNELHlCQUFhLElBQUksS0FBSyxPQUFPO0FBQzdCLG1CQUFPO0FBQUEsVUFDVCxDQUFDO0FBQUEsUUFDSDtBQUNBLGVBQU8sRUFBQyxRQUFRLE9BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQSxRQUFRLFVBQVUsT0FBTyxDQUFDLEdBQUc7QUFDM0IsWUFBSSxZQUFZLE1BQU87QUFDdkIsY0FBTSxXQUFXLGNBQWM7QUFDL0IsWUFBSSxDQUFDLFlBQVksU0FBUyxVQUFVLGVBQWUsQ0FBQyxRQUFTO0FBQzdELGNBQU0sU0FBUyxLQUFLLFlBQVk7QUFDaEMsY0FBTSxJQUFJLElBQUk7QUFDZCxjQUFNLE9BQU8sVUFBVSxJQUFJLFFBQVE7QUFDbkMsWUFBSSxTQUFTLEtBQUssU0FBUyxVQUFhLElBQUksT0FBTyxPQUFRO0FBQzNELGtCQUFVLElBQUksVUFBVSxDQUFDO0FBRXpCLGFBQUssY0FBYyxRQUFRLEVBQUUsS0FBSyxDQUFDLFdBQVc7QUFDNUMsY0FBSSxZQUFZLFNBQVMsQ0FBQyxVQUFVLENBQUMsT0FBTyxDQUFDLFFBQVM7QUFDdEQsZ0JBQU0sU0FBUyxJQUFJLG1CQUFtQjtBQUN0QyxnQkFBTSxPQUFPLElBQUksV0FBVztBQUM1QixpQkFBTyxTQUFTO0FBQ2hCLGdCQUFNLFdBQVcsS0FBSyxRQUFRO0FBQzlCLGdCQUFNLFNBQVMsS0FBSyxVQUFVO0FBQzlCLGNBQUksT0FBTyxjQUFjO0FBQ3ZCLG1CQUFPLGFBQWEsUUFDbEIsU0FBUyxJQUNMLEtBQUssSUFBSSxNQUFNLFlBQVksS0FBSyxPQUFPLElBQUksSUFBSSxLQUFLLE1BQU0sSUFDMUQ7QUFBQSxVQUNSO0FBQ0EsZUFBSyxLQUFLLFFBQVEsUUFBUSxLQUFLLFVBQVUsQ0FBQztBQUMxQyxpQkFBTyxRQUFRLElBQUk7QUFDbkIsZUFBSyxRQUFRLE9BQU87QUFDcEIsaUJBQU8sTUFBTTtBQUFBLFFBQ2YsQ0FBQztBQUFBLE1BQ0g7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUNiLDRCQUFvQjtBQUNwQixnQkFBUSxRQUFRLElBQUk7QUFDcEIsa0JBQVU7QUFDVixZQUFJLGVBQWdCLGdCQUFlLGdCQUFnQixLQUFLO0FBQUEsTUFDMUQ7QUFBQSxNQUNBLGFBQWE7QUFDWCw0QkFBb0I7QUFDcEIsZ0JBQVEsQ0FBQztBQUNULGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUN4RCxlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsU0FBUyxNQUFNO0FBQUEsTUFDZixhQUFhLFFBQVE7QUFDbkIsb0JBQVksUUFBUSxNQUFNO0FBQzFCLGtCQUFVO0FBQUEsTUFDWjtBQUFBLE1BQ0EsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLFVBQVU7QUFDUixtQkFBVztBQUNYLGdCQUFRO0FBQ1IsY0FBTSxNQUFNO0FBQ1osY0FBTSxVQUFVO0FBQ2hCLGNBQU07QUFDTixxQkFBYTtBQUNiLGtCQUFVO0FBQ1Ysa0JBQVU7QUFDVixhQUFLLFNBQVMsUUFBUSxFQUFFLE1BQU0sTUFBTTtBQUFBLFFBQUMsQ0FBQztBQUFBLE1BQ3hDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7OztBQ2piQSxNQUFNLGtCQUFOLE1BQXNCO0FBQUEsSUFDWjtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLFFBQVEsWUFBWTtBQUFBLFFBQ3ZCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFhLFVBQXlCO0FBQ3BDLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFlBQU0sS0FBSyxNQUFNLEtBQUs7QUFBQSxRQUNwQixLQUFLO0FBQUEsUUFDTCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixXQUFXO0FBQUEsUUFDWCxRQUFRO0FBQUEsUUFDUixNQUFNO0FBQUEsUUFDTixLQUFLO0FBQUEsUUFDTCxPQUFPO0FBQUEsTUFDVCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sb0JBQTBCO0FBQy9CLFdBQUssTUFBTSxPQUFPO0FBQ2xCLFVBQUksQ0FBQyxLQUFLLFlBQVk7QUFDcEIsYUFBSyxhQUFhO0FBQ2xCLGFBQUssTUFBTSxRQUFRLE9BQU8sRUFBRSxNQUFNLE1BQU0sUUFBUSxNQUFNLFFBQVEsSUFBSSxDQUFDO0FBQUEsTUFDckU7QUFBQSxJQUNGO0FBQUEsSUFFTyxLQUFLLEtBQWEsTUFBa0U7QUFDekYsV0FBSyxNQUFNLE9BQU87QUFDbEIsV0FBSyxNQUFNLFFBQVEsS0FBSztBQUFBLFFBQ3RCLFFBQVEsTUFBTSxVQUFVO0FBQUEsUUFDeEIsTUFBTSxNQUFNLFFBQVE7QUFBQSxRQUNwQixRQUFRLE1BQU0sVUFBVTtBQUFBLE1BQzFCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFTyxhQUFzQjtBQUMzQixXQUFLLE1BQU0sT0FBTztBQUNsQixZQUFNLE9BQU8sQ0FBQyxLQUFLLE1BQU0sUUFBUTtBQUNqQyxXQUFLLE1BQU0sU0FBUyxJQUFJO0FBQ3hCLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFTyxVQUFtQjtBQUN4QixhQUFPLEtBQUssTUFBTSxRQUFRO0FBQUEsSUFDNUI7QUFBQSxFQUNGO0FBRU8sTUFBTSxZQUFZLElBQUksZ0JBQWdCOzs7QU43RDdDLE1BQU0sZUFBeUI7QUFBQSxJQUM3QixlQUFlO0FBQUEsSUFDZixXQUFXO0FBQUEsSUFDWCxrQkFBa0I7QUFBQSxFQUNwQjtBQVVPLE1BQU0sa0JBQU4sY0FBOEIsZUFBQUMsUUFBTyxNQUFNO0FBQUEsSUFDeEM7QUFBQSxJQUNBLGVBQXlDLENBQUM7QUFBQSxJQUMxQyxZQUF3QixDQUFDO0FBQUEsSUFDekI7QUFBQSxJQUNBO0FBQUEsSUFDQTtBQUFBLElBQ0E7QUFBQSxJQUVBO0FBQUE7QUFBQSxJQUdBLGFBQXlCO0FBQUEsSUFDekIsY0FBYztBQUFBLElBQ2QsUUFBUTtBQUFBLElBQ1IsWUFBWTtBQUFBLElBQ1osbUJBQW1CO0FBQUEsSUFDbkIsZ0JBQWdCO0FBQUEsSUFDaEIsY0FBYztBQUFBLElBQ2QsY0FBYztBQUFBLElBQ2QsT0FBaUI7QUFBQSxNQUN2QixhQUFhO0FBQUEsTUFDYixXQUFXO0FBQUEsTUFDWCxjQUFjO0FBQUEsTUFDZCxZQUFZO0FBQUEsSUFDZDtBQUFBLElBRVEsV0FBVztBQUFBLElBQ1gsa0JBQWtCO0FBQUEsSUFDbEIsZ0JBQXFDO0FBQUEsSUFDckMsZ0JBQWtFO0FBQUEsSUFFMUUsY0FBYztBQUNaLFlBQU0sRUFBRSxLQUFLLGtCQUFrQixDQUFDO0FBQUEsSUFDbEM7QUFBQSxJQUVPLFVBQWdCO0FBQ3JCLFdBQUssS0FBSyxNQUFNLG1CQUFtQix3Q0FBd0M7QUFDM0UsV0FBSyxLQUFLLE1BQU0sY0FBYywrQkFBK0I7QUFDN0QsV0FBSyxLQUFLLE1BQU0sYUFBYSw4QkFBOEI7QUFDM0QsV0FBSyxLQUFLLE1BQU0saUJBQWlCLGtDQUFrQztBQUNuRSxXQUFLLEtBQUssTUFBTSxnQkFBZ0IsaUNBQWlDO0FBQ2pFLFdBQUssS0FBSyxNQUFNLG1CQUFtQixvQ0FBb0M7QUFDdkUsV0FBSyxLQUFLLE1BQU0sYUFBYSw4QkFBOEI7QUFDM0QsV0FBSyxLQUFLLE1BQU0sYUFBYSw4QkFBOEI7QUFBQSxJQUM3RDtBQUFBLElBRU8sU0FBZTtBQUVwQixXQUFLLGFBQWE7QUFDbEIsV0FBSyxjQUFjO0FBQ25CLFdBQUssUUFBUTtBQUNiLFdBQUssbUJBQW1CO0FBQ3hCLFdBQUssZ0JBQWdCO0FBQ3JCLFdBQUssY0FBYztBQUNuQixXQUFLLGNBQWM7QUFHbkIsV0FBSyxVQUFVLEtBQUssSUFBSSxNQUFNLEdBQUcsR0FBRyxpQkFBaUIsRUFBRSxVQUFVLEdBQUc7QUFDcEUsV0FBSyxRQUFRLFNBQVMsQ0FBQztBQUd2QixXQUFLLGVBQWUsQ0FBQztBQUNyQixZQUFNLFlBQVk7QUFBQSxRQUNoQixFQUFFLE9BQU8sVUFBVSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQUEsUUFDdEMsRUFBRSxPQUFPLFVBQVUsR0FBRyxLQUFLLE9BQU8sS0FBSztBQUFBLFFBQ3ZDLEVBQUUsT0FBTyxVQUFVLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFBQSxNQUN4QztBQUNBLGlCQUFXLFFBQVEsV0FBVztBQUM1QixjQUFNLE1BQU0sS0FBSyxJQUFJLE9BQU8sR0FBRyxHQUFHLEtBQUssR0FBRyxLQUFLLE9BQU8sS0FBSyxLQUFLO0FBQ2hFLFlBQUksU0FBUyxDQUFDO0FBQ2QsWUFBSSxhQUFhLGVBQUFBLFFBQU8sV0FBVyxHQUFHO0FBQ3RDLGFBQUssYUFBYSxLQUFLLEdBQUc7QUFBQSxNQUM1QjtBQUdBLFdBQUssWUFBWSxDQUFDO0FBQ2xCLGVBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxLQUFLO0FBQzNCLGNBQU0sU0FBUyxLQUFLLElBQUk7QUFBQSxVQUN0QixlQUFBQSxRQUFPLEtBQUssUUFBUSxHQUFHLEtBQUssTUFBTSxLQUFLO0FBQUEsVUFDdkMsZUFBQUEsUUFBTyxLQUFLLFFBQVEsR0FBRyxLQUFLLE1BQU0sTUFBTTtBQUFBLFVBQ3hDLGVBQUFBLFFBQU8sS0FBSyxhQUFhLEtBQUssR0FBRztBQUFBLFVBQ2pDO0FBQUEsVUFDQTtBQUFBLFFBQ0Y7QUFDQSxlQUFPLFNBQVMsQ0FBQztBQUNqQixhQUFLLFVBQVUsS0FBSztBQUFBLFVBQ2xCO0FBQUEsVUFDQSxJQUFJLGVBQUFBLFFBQU8sS0FBSyxhQUFhLElBQUksQ0FBQztBQUFBLFVBQ2xDLElBQUksZUFBQUEsUUFBTyxLQUFLLGFBQWEsS0FBSyxFQUFFO0FBQUEsVUFDcEMsV0FBVyxlQUFBQSxRQUFPLEtBQUssYUFBYSxNQUFNLElBQUk7QUFBQSxVQUM5QyxPQUFPLGVBQUFBLFFBQU8sS0FBSyxhQUFhLEdBQUcsS0FBSyxLQUFLLENBQUM7QUFBQSxRQUNoRCxDQUFDO0FBQUEsTUFDSDtBQUdBLFdBQUssV0FBVyxJQUFJLFNBQVMsTUFBTSxDQUFDLE1BQU0sTUFBTSxPQUFPLGFBQWE7QUFDbEUsYUFBSyxvQkFBb0IsTUFBTSxNQUFNLE9BQU8sUUFBUTtBQUFBLE1BQ3RELENBQUM7QUFHRCxXQUFLLGdCQUFnQixLQUFLLElBQUksVUFBVSxHQUFHLENBQUMsRUFBRSxTQUFTLEVBQUUsRUFBRSxTQUFTLENBQUM7QUFDckUsV0FBSyxXQUFXLEtBQUssSUFBSSxPQUFPLEdBQUcsR0FBRyxJQUFJLFNBQVUsSUFBSTtBQUN4RCxXQUFLLFNBQVMsYUFBYSxlQUFBQSxRQUFPLFdBQVcsR0FBRztBQUNoRCxXQUFLLGFBQWEsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFdBQVcsRUFBRSxTQUFTLElBQUk7QUFDakUsV0FBSyxjQUFjLElBQUksQ0FBQyxLQUFLLFVBQVUsS0FBSyxVQUFVLENBQUM7QUFHdkQsV0FBSyxNQUFNLElBQUksY0FBYztBQUFBLFFBQzNCLFNBQVMsTUFBTSxLQUFLLFVBQVU7QUFBQSxRQUM5QixVQUFVLE1BQU0sS0FBSyxVQUFVO0FBQUEsUUFDL0IsWUFBWSxDQUFDLFdBQVcsS0FBSyxjQUFjLE1BQU07QUFBQSxRQUNqRCxVQUFVLENBQUMsWUFBWSxLQUFLLFlBQVksT0FBTztBQUFBLFFBQy9DLGNBQWMsTUFBTSxLQUFLLFdBQVc7QUFBQSxRQUNwQyxjQUFjLE1BQU07QUFDbEIsZ0JBQU0sUUFBUSxVQUFVLFdBQVc7QUFDbkMsaUJBQU87QUFBQSxRQUNUO0FBQUEsTUFDRixDQUFDO0FBQ0QsV0FBSyxJQUFJLFNBQVMsVUFBVSxRQUFRLENBQUM7QUFHckMsV0FBSyxnQkFBZ0IsR0FBRyxLQUFLO0FBRzdCLFdBQUssWUFBWSxLQUFLLE1BQU0sT0FBTyxLQUFLLE1BQU0sTUFBTTtBQUNwRCxXQUFLLGdCQUFnQixDQUFDLGFBQWtDO0FBQ3RELGFBQUssWUFBWSxTQUFTLE9BQU8sU0FBUyxNQUFNO0FBQUEsTUFDbEQ7QUFDQSxXQUFLLE1BQU0sR0FBRyxVQUFVLEtBQUssYUFBYTtBQUcxQyxnQkFBVSxRQUFRLEVBQUUsTUFBTSxNQUFNO0FBQUEsTUFBQyxDQUFDO0FBQ2xDLFdBQUssWUFBWTtBQUdqQixXQUFLLE9BQU8sS0FBSyxZQUFZLE1BQU07QUFDakMsWUFBSSxLQUFLLGVBQWU7QUFDdEIsZUFBSyxNQUFNLElBQUksVUFBVSxLQUFLLGFBQWE7QUFDM0MsZUFBSyxnQkFBZ0I7QUFBQSxRQUN2QjtBQUNBLFlBQUksS0FBSyxlQUFlO0FBQ3RCLGVBQUssY0FBYztBQUNuQixlQUFLLGdCQUFnQjtBQUFBLFFBQ3ZCO0FBQ0EsYUFBSyxTQUFTLFFBQVE7QUFBQSxNQUN4QixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsTUFBYyxjQUE2QjtBQUN6QyxVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU0sVUFBb0IsMEJBQTBCLFlBQVk7QUFDOUUsWUFBSSxTQUFTLE9BQU8sU0FBUyxNQUFNLFNBQVMsR0FBRztBQUM3QyxlQUFLLFlBQVksS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLE1BQU0sU0FBUyxDQUFDO0FBQUEsUUFDMUQ7QUFBQSxNQUNGLFFBQVE7QUFDTixhQUFLLFlBQVk7QUFBQSxNQUNuQjtBQUVBLFdBQUssSUFBSSxTQUFTLEtBQUssU0FBUztBQUVoQyxXQUFLLGdCQUFnQjtBQUFBLFFBQ25CLE9BQU87QUFBQSxVQUNMLGVBQWU7QUFBQSxVQUNmLFdBQVcsS0FBSyxJQUFJLEtBQUssV0FBVyxLQUFLLEtBQUs7QUFBQSxVQUM5QyxrQkFBa0IsS0FBSztBQUFBLFFBQ3pCO0FBQUEsUUFDQSxFQUFFLFlBQVksTUFBTyxLQUFLLHlCQUF5QjtBQUFBLE1BQ3JEO0FBQUEsSUFDRjtBQUFBLElBRVEsWUFBWSxPQUFlLFFBQXNCO0FBQ3ZELFVBQUksQ0FBQyxLQUFLLFdBQVcsQ0FBQyxLQUFLLFNBQVU7QUFHckMsWUFBTSxPQUFPO0FBQ2IsWUFBTSxPQUFPO0FBQ2IsWUFBTSxVQUFVLEtBQUssSUFBSSxRQUFRLE1BQU0sU0FBUyxJQUFJO0FBQ3BELFdBQUssUUFBUSxZQUFZLFFBQVEsS0FBSyxTQUFTLEdBQUc7QUFDbEQsV0FBSyxRQUFRLFNBQVMsT0FBTztBQUc3QixVQUFJLEtBQUssYUFBYSxVQUFVLEdBQUc7QUFDakMsYUFBSyxhQUFhLENBQUMsRUFBRSxZQUFZLFFBQVEsTUFBTSxTQUFTLElBQUk7QUFDNUQsYUFBSyxhQUFhLENBQUMsRUFBRSxZQUFZLFFBQVEsTUFBTSxTQUFTLElBQUk7QUFDNUQsYUFBSyxhQUFhLENBQUMsRUFBRSxZQUFZLFFBQVEsTUFBTSxTQUFTLElBQUk7QUFBQSxNQUM5RDtBQUdBLFdBQUssU0FBUyxPQUFPLE9BQU8sTUFBTTtBQUdsQyxZQUFNLFFBQVEsS0FBSyxJQUFJLFFBQVEsSUFBSSxRQUFRLE1BQU0sS0FBSyxJQUFJLEtBQUssUUFBUSxJQUFJLENBQUM7QUFDNUUsWUFBTSxRQUFRLFNBQVMsTUFBTSxNQUFNO0FBQ25DLFdBQUssY0FBYyxZQUFZLE9BQU8sS0FBSztBQUFBLElBQzdDO0FBQUEsSUFFTyxZQUFrQjtBQUN2QixnQkFBVSxrQkFBa0I7QUFDNUIsZ0JBQVUsS0FBSyxPQUFPO0FBRXRCLFdBQUssYUFBYTtBQUNsQixXQUFLLGNBQWM7QUFDbkIsV0FBSyxRQUFRO0FBQ2IsV0FBSyxnQkFBZ0I7QUFDckIsV0FBSyxjQUFjO0FBRW5CLFdBQUssSUFBSSxTQUFTLEdBQUcsS0FBSztBQUMxQixXQUFLLElBQUksVUFBVSxTQUFTO0FBQzVCLFdBQUssZ0JBQWdCLEdBQUcsSUFBSTtBQUFBLElBQzlCO0FBQUEsSUFFUSxnQkFBZ0IsT0FBZSxhQUE0QjtBQUNqRSxZQUFNLFNBQVMsUUFBUSxLQUFLO0FBQzVCLFdBQUssY0FBYztBQUNuQixXQUFLLG1CQUFtQjtBQUN4QixXQUFLLGNBQWM7QUFDbkIsV0FBSyxjQUFjO0FBQ25CLFdBQUssZUFBZTtBQUVwQixXQUFLLE9BQU87QUFBQSxRQUNWLGFBQWEsT0FBTztBQUFBLFFBQ3BCLFdBQVcsT0FBTztBQUFBLFFBQ2xCLGNBQWM7QUFBQSxRQUNkLFlBQVksT0FBTztBQUFBLE1BQ3JCO0FBRUEsV0FBSyxTQUFTLFFBQVEsS0FBSyxNQUFNLFdBQVc7QUFDNUMsV0FBSyxJQUFJLFVBQVUsUUFBUSxPQUFPLFFBQVEsUUFBUSxLQUFLLElBQUk7QUFDM0QsV0FBSyxJQUFJLGtCQUFrQixJQUFJO0FBQy9CLFVBQUksYUFBYTtBQUNmLGtCQUFVLEtBQUssU0FBUyxFQUFFLE1BQU0sS0FBSyxDQUFDO0FBQUEsTUFDeEM7QUFBQSxJQUNGO0FBQUE7QUFBQTtBQUFBO0FBQUEsSUFLTyxvQkFDTCxNQUNBLE1BQ0EsT0FDQSxVQUNNO0FBQ04sVUFBSSxLQUFLLGVBQWUsYUFBYSxLQUFLLFlBQWE7QUFFdkQsV0FBSyxjQUFjO0FBQ25CLFdBQUssSUFBSSxrQkFBa0IsS0FBSztBQUNoQyxXQUFLLG9CQUFvQjtBQUd6QixZQUFNLFlBQThCLFNBQVMsU0FBUyxVQUFVO0FBQ2hFLFlBQU0sWUFBWSxTQUFTLFVBQVUsb0JBQW9CLE9BQU8sS0FBSztBQUVyRSxnQkFBVSxLQUFLLFFBQVE7QUFDdkIsZ0JBQVUsVUFBVSxFQUFFO0FBQ3RCLFdBQUssSUFBSSxlQUFlLEtBQUssTUFBTSxPQUFPO0FBQzFDLFdBQUssSUFBSTtBQUFBLFFBQ1Asd0JBQXdCLFNBQVM7QUFBQSxRQUNqQztBQUFBLFFBQ0E7QUFBQSxNQUNGO0FBRUEsV0FBSyxTQUFTLFdBQVcsV0FBVyxVQUFVLE1BQU07QUFDbEQsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxlQUFlLEtBQUssTUFBTSxRQUFRO0FBQzNDLGFBQUssSUFBSSxrQkFBa0IsSUFBSTtBQUMvQixhQUFLLGNBQWM7QUFBQSxNQUNyQixDQUFDO0FBQUEsSUFDSDtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS08sY0FBYyxRQUFzQjtBQUN6QyxVQUFJLEtBQUssZUFBZSxhQUFhLEtBQUssWUFBYTtBQUN2RCxnQkFBVSxrQkFBa0I7QUFFNUIsVUFBSSxVQUFVLEVBQUc7QUFHakIsVUFBSSxLQUFLLEtBQUssWUFBWSxVQUFVLEtBQUssS0FBSyxhQUFhLFFBQVE7QUFDakUsYUFBSztBQUFBLFVBQ0gsS0FBSyxLQUFLLGNBQWMsSUFDcEIsNEVBQ0Esa0JBQWtCLE1BQU0sZ0NBQTJCLEtBQUssS0FBSyxTQUFTO0FBQUEsVUFDMUU7QUFBQSxRQUNGO0FBQ0E7QUFBQSxNQUNGO0FBRUEsV0FBSyxjQUFjO0FBQ25CLFdBQUssSUFBSSxrQkFBa0IsS0FBSztBQUNoQyxnQkFBVSxLQUFLLFFBQVE7QUFDdkIsZ0JBQVUsVUFBVSxFQUFFO0FBRXRCLFdBQUssU0FBUztBQUFBLFFBQ1o7QUFBQSxRQUNBLE1BQU07QUFDSixlQUFLLE9BQU87QUFBQSxZQUNWLEdBQUcsS0FBSztBQUFBLFlBQ1IsV0FBVyxLQUFLLEtBQUssWUFBWTtBQUFBLFlBQ2pDLFlBQVksS0FBSyxLQUFLLGFBQWE7QUFBQSxVQUNyQztBQUNBLGVBQUssU0FBUyxRQUFRLEtBQUssTUFBTSxLQUFLO0FBQ3RDLGVBQUssSUFBSSxlQUFlLEtBQUssTUFBTSxRQUFRO0FBQUEsUUFDN0M7QUFBQSxRQUNBLE1BQU07QUFDSixlQUFLLElBQUksVUFBVSx3QkFBd0IsTUFBTSxxQkFBcUIsUUFBUSxHQUFJO0FBQ2xGLGVBQUssbUJBQW1CO0FBQUEsUUFDMUI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBO0FBQUE7QUFBQTtBQUFBLElBS08sWUFBWSxTQUF1QjtBQUN4QyxVQUFJLEtBQUssZUFBZSxhQUFhLEtBQUssWUFBYTtBQUN2RCxnQkFBVSxrQkFBa0I7QUFFNUIsVUFBSSxXQUFXLEVBQUc7QUFHbEIsWUFBTSxZQUNKLEtBQUssS0FBSyxjQUFjLFlBQVksS0FDcEMsS0FBSyxLQUFLLFlBQVksWUFBWSxLQUNsQyxLQUFLLEtBQUssYUFBYSxZQUFZLEtBQ25DLEtBQUssS0FBSyxlQUFlO0FBRTNCLFVBQUksQ0FBQyxXQUFXO0FBQ2QsY0FBTSxNQUNKLEtBQUssS0FBSyxZQUFZLElBQ2xCLGlCQUFpQixLQUFLLEtBQUssU0FBUyw0QkFDcEMsZ0JBQWdCLEtBQUssS0FBSyxXQUFXLHdCQUF3QixPQUFPO0FBQzFFLGFBQUssd0JBQXdCLEtBQUssTUFBTTtBQUN4QztBQUFBLE1BQ0Y7QUFFQSxXQUFLLGNBQWM7QUFDbkIsV0FBSyxJQUFJLGtCQUFrQixLQUFLO0FBQ2hDLGdCQUFVLEtBQUssV0FBVztBQUMxQixnQkFBVSxVQUFVLEVBQUU7QUFFdEIsV0FBSyxTQUFTO0FBQUEsUUFDWjtBQUFBLFFBQ0EsTUFBTTtBQUNKLGVBQUssT0FBTztBQUFBLFlBQ1YsYUFBYSxLQUFLLEtBQUssY0FBYztBQUFBLFlBQ3JDLFdBQVcsS0FBSyxLQUFLLFlBQVk7QUFBQSxZQUNqQyxjQUFjO0FBQUEsWUFDZCxZQUFZLEtBQUssS0FBSyxhQUFhO0FBQUEsVUFDckM7QUFDQSxlQUFLLFNBQVMsUUFBUSxLQUFLLE1BQU0sS0FBSztBQUN0QyxlQUFLLElBQUksZUFBZSxLQUFLLE1BQU0sUUFBUTtBQUFBLFFBQzdDO0FBQUEsUUFDQSxNQUFNO0FBQ0osZUFBSyxJQUFJLFVBQVUsa0NBQWtDLE9BQU8sa0JBQWtCLFFBQVEsR0FBSTtBQUMxRixlQUFLLG1CQUFtQjtBQUFBLFFBQzFCO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUVRLHdCQUF3QixRQUFnQixXQUFtQztBQUNqRixXQUFLLGNBQWM7QUFDbkIsV0FBSyxJQUFJLGtCQUFrQixLQUFLO0FBQ2hDLFdBQUssb0JBQW9CO0FBRXpCLGdCQUFVLEtBQUssUUFBUTtBQUN2QixnQkFBVSxVQUFVLEVBQUU7QUFDdEIsV0FBSyxJQUFJLGVBQWUsS0FBSyxNQUFNLE9BQU87QUFDMUMsV0FBSyxJQUFJLFVBQVUsUUFBUSxRQUFRLElBQUk7QUFFdkMsV0FBSyxTQUFTLFdBQVcsV0FBVyxRQUFXLE1BQU07QUFDbkQsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxlQUFlLEtBQUssTUFBTSxRQUFRO0FBQzNDLGFBQUssSUFBSSxrQkFBa0IsSUFBSTtBQUMvQixhQUFLLGNBQWM7QUFBQSxNQUNyQixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsZ0JBQXNCO0FBQzVCLFVBQUksS0FBSyxvQkFBb0IsS0FBSyxDQUFDLEtBQUssYUFBYTtBQUNuRCxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLGFBQW1CO0FBQ3pCLFVBQUksS0FBSyxlQUFlLFVBQVc7QUFDbkMsVUFBSSxLQUFLLGFBQWE7QUFDcEIsYUFBSyxjQUFjO0FBQ25CLGFBQUssZUFBZTtBQUNwQixhQUFLLElBQUksZUFBZTtBQUFBLE1BQzFCLE9BQU87QUFDTCxhQUFLLFNBQVM7QUFBQSxNQUNoQjtBQUFBLElBQ0Y7QUFBQSxJQUVRLFdBQWlCO0FBQ3ZCLFdBQUssY0FBYztBQUNuQixnQkFBVSxLQUFLLE1BQU07QUFDckIsV0FBSyxJQUFJLGVBQWUsZUFBZSxLQUFLLElBQUksQ0FBQztBQUNqRCxXQUFLLE9BQU8sYUFBYSxLQUFLLGFBQWE7QUFDM0MsV0FBSyxPQUFPLElBQUk7QUFBQSxRQUNkLFNBQVMsS0FBSztBQUFBLFFBQ2QsT0FBTztBQUFBLFFBQ1AsT0FBTyxFQUFFLE1BQU0sTUFBTSxJQUFJLEVBQUU7QUFBQSxRQUMzQixVQUFVO0FBQUEsUUFDVixNQUFNO0FBQUEsTUFDUixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRVEsaUJBQXVCO0FBQzdCLFdBQUssT0FBTyxhQUFhLEtBQUssYUFBYTtBQUMzQyxXQUFLLGNBQWMsU0FBUyxDQUFDO0FBQUEsSUFDL0I7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxZQUFNLFNBQ0osS0FBSyxLQUFLLGdCQUFnQixLQUMxQixLQUFLLEtBQUssY0FBYyxLQUN4QixLQUFLLEtBQUssaUJBQWlCO0FBRTdCLFVBQUksQ0FBQyxRQUFRO0FBQ1gsYUFBSyxjQUFjO0FBQ25CLGFBQUssSUFBSSxrQkFBa0IsSUFBSTtBQUMvQixZQUFJLEtBQUssYUFBYTtBQUNwQixlQUFLLElBQUksZUFBZSxlQUFlLEtBQUssSUFBSSxDQUFDO0FBQUEsUUFDbkQ7QUFDQTtBQUFBLE1BQ0Y7QUFHQSxZQUFNLFNBQVMsS0FBSyxJQUFJLElBQUksTUFBTSxLQUFLLG1CQUFtQixFQUFFO0FBQzVELFVBQUksS0FBSyxxQkFBcUIsR0FBRztBQUMvQixhQUFLLGlCQUFpQjtBQUFBLE1BQ3hCO0FBQ0EsV0FBSyxTQUFTO0FBQ2QsV0FBSyxZQUFZLEtBQUssSUFBSSxLQUFLLFdBQVcsS0FBSyxLQUFLO0FBRXBELFdBQUssSUFBSSxlQUFlLEtBQUssTUFBTSxRQUFRO0FBQzNDLFdBQUssSUFBSSxlQUFlO0FBQ3hCLFdBQUssZUFBZTtBQUNwQixXQUFLLElBQUksU0FBUyxLQUFLLE9BQU8sSUFBSTtBQUNsQyxXQUFLLElBQUksVUFBVSxnQkFBZ0IsS0FBSyxLQUFLLFVBQVUsTUFBTSxNQUFNLGdCQUFnQixRQUFRLElBQUk7QUFDL0YsZ0JBQVUsS0FBSyxLQUFLO0FBQ3BCLGdCQUFVLFVBQVUsQ0FBQyxJQUFJLElBQUksRUFBRSxDQUFDO0FBR2hDLGdCQUFvQiwwQkFBMEI7QUFBQSxRQUM1QyxlQUFlO0FBQUEsUUFDZixXQUFXLEtBQUs7QUFBQSxRQUNoQixrQkFBa0IsS0FBSyxjQUFjO0FBQUEsTUFDdkMsQ0FBQyxFQUFFLE1BQU0sTUFBTTtBQUFBLE1BQUMsQ0FBQztBQUVqQixXQUFLLFNBQVMseUJBQXlCLEtBQUssS0FBSyxZQUFZLE1BQU07QUFDakUsWUFBSSxLQUFLLGNBQWMsSUFBSSxRQUFRLFFBQVE7QUFDekMsZUFBSyxnQkFBZ0IsS0FBSyxjQUFjLEdBQUcsSUFBSTtBQUFBLFFBQ2pELE9BQU87QUFDTCxlQUFLLGFBQWE7QUFDbEIsZUFBSyxjQUFjO0FBQ25CLGVBQUssSUFBSSxZQUFZLEtBQUssT0FBTyxLQUFLLGVBQWUsUUFBUSxRQUFRLEtBQUssU0FBUztBQUFBLFFBQ3JGO0FBQUEsTUFDRixDQUFDO0FBQUEsSUFDSDtBQUFBLElBRU8sT0FBTyxPQUFlLE9BQXFCO0FBQ2hELFlBQU0sS0FBSyxLQUFLLElBQUksTUFBTSxRQUFRLEdBQUk7QUFDdEMsV0FBSyxlQUFlLEVBQUU7QUFBQSxJQUN4QjtBQUFBLElBRU8sZUFBZSxJQUFrQjtBQUN0QyxXQUFLLFlBQVk7QUFHakIsZUFBUyxJQUFJLEdBQUcsSUFBSSxLQUFLLGFBQWEsUUFBUSxLQUFLO0FBQ2pELGNBQU0sSUFBSSxLQUFLLGFBQWEsQ0FBQztBQUM3QixVQUFFLFNBQVMsT0FBTyxRQUFRLEtBQUssSUFBSSxLQUFLLFlBQVksTUFBTSxJQUFJLE9BQU8sSUFBSSxHQUFHLENBQUM7QUFBQSxNQUMvRTtBQUdBLFlBQU0sSUFBSSxLQUFLLE1BQU07QUFDckIsWUFBTSxJQUFJLEtBQUssTUFBTTtBQUNyQixpQkFBVyxLQUFLLEtBQUssV0FBVztBQUM5QixVQUFFLE9BQU8sS0FBSyxFQUFFLEtBQUs7QUFDckIsVUFBRSxPQUFPLEtBQUssRUFBRSxLQUFLO0FBQ3JCLFVBQUUsT0FBTyxTQUFTLEVBQUUsYUFBYSxPQUFPLE9BQU8sS0FBSyxJQUFJLEtBQUssV0FBVyxNQUFNLEVBQUUsS0FBSyxFQUFFO0FBQ3ZGLFlBQUksRUFBRSxPQUFPLElBQUksS0FBSztBQUNwQixZQUFFLE9BQU8sSUFBSSxJQUFJO0FBQ2pCLFlBQUUsT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSyxRQUFRLEdBQUcsQ0FBQztBQUFBLFFBQ3ZDO0FBQ0EsWUFBSSxFQUFFLE9BQU8sSUFBSSxJQUFLLEdBQUUsT0FBTyxJQUFJLElBQUk7QUFDdkMsWUFBSSxFQUFFLE9BQU8sSUFBSSxJQUFJLEdBQUksR0FBRSxPQUFPLElBQUk7QUFBQSxNQUN4QztBQUdBLFVBQUksS0FBSyxjQUFjLFFBQVEsTUFBTTtBQUNuQyxhQUFLLFdBQVcsSUFBSSxLQUFLLElBQUksS0FBSyxXQUFXLEdBQUcsSUFBSTtBQUNwRCxhQUFLLFNBQVMsSUFBSSxLQUFLLFdBQVc7QUFDbEMsYUFBSyxTQUFTLFNBQVMsT0FBTyxNQUFNLEtBQUssSUFBSSxLQUFLLFdBQVcsR0FBRyxDQUFDO0FBQUEsTUFDbkU7QUFHQSxXQUFLLFNBQVMsT0FBTyxFQUFFO0FBR3ZCLFdBQUssWUFBWSxFQUFFO0FBQUEsSUFDckI7QUFBQSxJQUVRLFlBQVksSUFBa0I7QUFDcEMsVUFBSSxLQUFLLGtCQUFrQixHQUFHO0FBQzVCLGFBQUssbUJBQW1CO0FBQ3hCO0FBQUEsTUFDRjtBQUNBLFlBQU0sT0FBTyxVQUFVLGNBQWM7QUFDckMsVUFBSSxDQUFDLEtBQU07QUFDWCxZQUFNLE1BQU0sS0FBSyxDQUFDO0FBQ2xCLFVBQUksQ0FBQyxJQUFLO0FBRVYsVUFBSSxLQUFLLGVBQWUsYUFBYSxJQUFJLFFBQVEsQ0FBQyxHQUFHLFNBQVM7QUFDNUQsYUFBSyxrQkFBa0I7QUFDdkIsYUFBSyxVQUFVO0FBQ2Y7QUFBQSxNQUNGO0FBQ0EsVUFBSSxLQUFLLGVBQWUsYUFBYSxDQUFDLEtBQUssYUFBYTtBQUN0RCxjQUFNLFNBQVMsUUFBUSxLQUFLLFdBQVc7QUFDdkMsWUFBSSxJQUFJLFFBQVEsQ0FBQyxHQUFHLFdBQVcsT0FBTyxXQUFXLENBQUMsTUFBTSxRQUFXO0FBQ2pFLGVBQUssa0JBQWtCO0FBQ3ZCLGVBQUssY0FBYyxPQUFPLFdBQVcsQ0FBQyxDQUFDO0FBQUEsUUFDekMsV0FBVyxJQUFJLFFBQVEsQ0FBQyxHQUFHLFdBQVcsT0FBTyxXQUFXLENBQUMsTUFBTSxRQUFXO0FBQ3hFLGVBQUssa0JBQWtCO0FBQ3ZCLGVBQUssWUFBWSxPQUFPLFdBQVcsQ0FBQyxDQUFDO0FBQUEsUUFDdkMsV0FBVyxJQUFJLFFBQVEsQ0FBQyxHQUFHLFNBQVM7QUFDbEMsZUFBSyxrQkFBa0I7QUFDdkIsZUFBSyxXQUFXO0FBQUEsUUFDbEI7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLElBRU8sY0FBaUM7QUFDdEMsWUFBTSxRQUFRLEtBQUssV0FBVyxLQUFLLFNBQVMsaUJBQWlCLElBQUksRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQ2xGLGFBQU87QUFBQSxRQUNMLFFBQVEsS0FBSztBQUFBLFFBQ2IsT0FBTyxLQUFLO0FBQUEsUUFDWixPQUFPLEtBQUs7QUFBQSxRQUNaLFdBQVcsS0FBSztBQUFBLFFBQ2hCLE9BQU87QUFBQSxRQUNQLE9BQU8sS0FBSyxjQUFjO0FBQUEsUUFDMUIsYUFBYSxRQUFRO0FBQUEsUUFDckIsVUFBVSxvQkFBb0IsS0FBSyxJQUFJO0FBQUEsUUFDdkMsa0JBQWtCLEtBQUs7QUFBQSxRQUN2QixlQUFlLEtBQUs7QUFBQSxRQUNwQixhQUFhLEtBQUs7QUFBQSxRQUNsQixhQUFhLEtBQUs7QUFBQSxRQUNsQixNQUFNLEVBQUUsR0FBRyxLQUFLLEtBQUs7QUFBQSxRQUNyQixRQUFRLEVBQUUsR0FBRyxLQUFLLE1BQU0sTUFBTSxDQUFDLEdBQUcsR0FBRyxLQUFLLE1BQU0sTUFBTSxDQUFDLEVBQUU7QUFBQSxNQUMzRDtBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QURoa0JBLFdBQVMsT0FBYTtBQUNwQixVQUFNLFNBQVMsU0FBUyxlQUFlLFdBQVc7QUFDbEQsVUFBTSxRQUFRLElBQUksZ0JBQWdCO0FBRWxDLFVBQU0sU0FBdUM7QUFBQSxNQUMzQyxNQUFNLGVBQUFDLFFBQU87QUFBQSxNQUNiO0FBQUEsTUFDQSxPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZjtBQUVBLFVBQU0sT0FBTyxJQUFJLGVBQUFBLFFBQU8sS0FBSyxNQUFNO0FBR25DLFNBQUssT0FBTyxLQUFLLFNBQVMsTUFBTTtBQUM5QixZQUFNLFNBQVMsS0FBSztBQUNwQixVQUFJLFFBQVE7QUFDVixlQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ2pELFlBQUUsZUFBZTtBQUFBLFFBQ25CLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBR0QsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sTUFBTSxZQUFZO0FBQUEsTUFDM0I7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sZUFBZSxFQUFFO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0saUJBQWlCO0FBQUEsTUFDcEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxpQkFBaUI7QUFBQSxNQUNyQztBQUFBLE1BQ0EsWUFBWTtBQUNWLGNBQU0sVUFBVTtBQUFBLE1BQ2xCO0FBQUEsTUFDQSxjQUFjLFFBQWdCO0FBQzVCLGNBQU0sY0FBYyxNQUFNO0FBQUEsTUFDNUI7QUFBQSxNQUNBLFlBQVksU0FBaUI7QUFDM0IsY0FBTSxZQUFZLE9BQU87QUFBQSxNQUMzQjtBQUFBLE1BQ0Esc0JBQXNCLE1BQXdCO0FBQzVDLGNBQU0sb0JBQW9CLE1BQU0sVUFBVSxDQUFDO0FBQUEsTUFDN0M7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFHQSxNQUFJLFNBQVMsU0FBUyxTQUFTLE1BQU0sT0FBTztBQUMxQyxhQUFTLE1BQU0sTUFBTSxLQUFLLElBQUksRUFBRSxNQUFNLElBQUk7QUFBQSxFQUM1QyxPQUFPO0FBQ0wsU0FBSztBQUFBLEVBQ1A7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
