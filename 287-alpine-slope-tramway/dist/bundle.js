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

  // ../tmp/pf-build-phaser-shim-d3J24R/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-d3J24R/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/TramwayScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/levels.ts
  var GRID_COLS = 12;
  var GRID_ROWS = 8;
  var LEVELS = [
    {
      id: 1,
      name: "Edelweiss Rise",
      subtitle: "Positive Slope Basics",
      goalText: "Build 1 right slope triangle anchored to the cable (m = 1/2)",
      stationA: { x: 1, y: 1 },
      stationB: { x: 11, y: 6 },
      targetRise: 1,
      targetRun: 2,
      slopeCategory: "positive",
      slopeDisplay: "m = 1/2",
      requiredTriangles: 1,
      requireDistinctSizes: false,
      proofTakeaway: "Every 2 units right (run) climbs 1 unit up (rise): 1/2 = 2/4 = 3/6.",
      hintText: "Try placing a horizontal run beam of 4 and a vertical rise pillar of 2 between two dots on the cable!"
    },
    {
      id: 2,
      name: "Twin Matterhorn Towers",
      subtitle: "Similar Right Triangles",
      goalText: "Build 2 DIFFERENT-SIZED right triangles along the same cable (m = 2/3)",
      stationA: { x: 1, y: 1 },
      stationB: { x: 10, y: 7 },
      targetRise: 2,
      targetRun: 3,
      slopeCategory: "positive",
      slopeDisplay: "m = 2/3",
      requiredTriangles: 2,
      requireDistinctSizes: true,
      proofTakeaway: "Right triangles of different sizes on the same line are similar: 2/3 = 4/6 = 2/3!",
      hintText: "Build one smaller triangle (rise 2, run 3) and one larger triangle (rise 4, run 6) anchored to the cable."
    },
    {
      id: 3,
      name: "Glacier Descent",
      subtitle: "Negative Slope",
      goalText: "Build 2 right slope triangles along the descending cable (m = -3/4)",
      stationA: { x: 1, y: 7 },
      stationB: { x: 9, y: 1 },
      targetRise: -3,
      targetRun: 4,
      slopeCategory: "negative",
      slopeDisplay: "m = -3/4",
      requiredTriangles: 2,
      requireDistinctSizes: false,
      proofTakeaway: "Moving left-to-right drops 3 units for every 4 units across: rise/run = -3/4.",
      hintText: "Descending cables have negative rise! Anchor two triangles with rise -3 and run 4."
    },
    {
      id: 4,
      name: "Alpine Ridge Crossing",
      subtitle: "Zero Slope (Horizontal)",
      goalText: "Place horizontal run beams along the flat cable (m = 0, no rise!)",
      stationA: { x: 1, y: 4 },
      stationB: { x: 11, y: 4 },
      targetRise: 0,
      targetRun: 1,
      slopeCategory: "zero",
      slopeDisplay: "m = 0",
      requiredTriangles: 0,
      requireDistinctSizes: false,
      minSpanLength: 4,
      proofTakeaway: "A horizontal cable has 0 vertical change: slope = 0 / run = 0 everywhere.",
      hintText: "Place horizontal run beams directly on the flat cable (at least 4 units total) with zero vertical pillars."
    },
    {
      id: 5,
      name: "Cliffside Funicular Lift",
      subtitle: "Undefined Slope (Vertical)",
      goalText: "Place vertical rise pillars along the sheer cliff shaft (m = undefined)",
      stationA: { x: 6, y: 1 },
      stationB: { x: 6, y: 7 },
      targetRise: 1,
      targetRun: 0,
      slopeCategory: "undefined",
      slopeDisplay: "m = undef.",
      requiredTriangles: 0,
      requireDistinctSizes: false,
      minSpanLength: 4,
      proofTakeaway: "A vertical lift has 0 horizontal run: rise / 0 is undefined!",
      hintText: "Place vertical rise pillars along x = 6 (at least 4 units tall) with zero horizontal beams."
    },
    {
      id: 6,
      name: "Grand Alpine Express",
      subtitle: "Master Similar Triangles",
      goalText: "Build 2 DIFFERENT-SIZED similar triangles on the descending cable (m = -1/2)",
      stationA: { x: 1, y: 6 },
      stationB: { x: 11, y: 1 },
      targetRise: -1,
      targetRun: 2,
      slopeCategory: "negative",
      slopeDisplay: "m = -1/2",
      requiredTriangles: 2,
      requireDistinctSizes: true,
      proofTakeaway: "Similar right triangles prove constant negative rate of change: -1/2 = -2/4 = -3/6!",
      hintText: "Combine two different sizes like (-2/4) and (-3/6), or (-1/2) and (-2/4), anchored to the cable."
    }
  ];

  // src/slopeMath.ts
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }
  function simplifyRatio(rise, run) {
    if (run === 0) return { rise: rise >= 0 ? 1 : -1, run: 0 };
    if (rise === 0) return { rise: 0, run: 1 };
    const g = gcd(rise, run);
    const sign = run < 0 ? -1 : 1;
    return {
      rise: rise / g * sign,
      run: run / g * sign
    };
  }
  function formatRatio(rise, run) {
    if (run === 0) return "undefined";
    if (rise === 0) return "0";
    if (run === 1) return `${rise}`;
    return `${rise}/${run}`;
  }
  function isPointOnCableSegment(p, level) {
    const { stationA: a, stationB: b } = level;
    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const minY = Math.min(a.y, b.y);
    const maxY = Math.max(a.y, b.y);
    if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) return false;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return (p.x - a.x) * dy === (p.y - a.y) * dx;
  }
  function projectParamT(p, level) {
    const { stationA: a, stationB: b } = level;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return 0;
    const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
    return Math.max(0.05, Math.min(0.95, t));
  }
  function edgeKeyH(x, y) {
    return `h:${x},${y}`;
  }
  function edgeKeyV(x, y) {
    return `v:${x},${y}`;
  }
  function decomposeEdges(beams) {
    const hEdges = /* @__PURE__ */ new Set();
    const vEdges = /* @__PURE__ */ new Set();
    for (const b of beams) {
      if (b.kind === "run") {
        const y = b.y1;
        const xStart = Math.min(b.x1, b.x2);
        const xEnd = Math.max(b.x1, b.x2);
        for (let x = xStart; x < xEnd; x++) {
          hEdges.add(edgeKeyH(x, y));
        }
      } else {
        const x = b.x1;
        const yStart = Math.min(b.y1, b.y2);
        const yEnd = Math.max(b.y1, b.y2);
        for (let y = yStart; y < yEnd; y++) {
          vEdges.add(edgeKeyV(x, y));
        }
      }
    }
    return { hEdges, vEdges };
  }
  function evaluateStructure(beams, level) {
    const { hEdges, vEdges } = decomposeEdges(beams);
    if (level.slopeCategory === "zero") {
      return evaluateZeroSlope(hEdges, vEdges, level);
    }
    if (level.slopeCategory === "undefined") {
      return evaluateUndefinedSlope(hEdges, vEdges, level);
    }
    const triangles = [];
    const faults = [];
    const nodes = /* @__PURE__ */ new Map();
    const addNode = (x, y) => {
      nodes.set(`${x},${y}`, { x, y });
    };
    for (const key of hEdges) {
      const [x, y] = key.slice(2).split(",").map(Number);
      addNode(x, y);
      addNode(x + 1, y);
    }
    for (const key of vEdges) {
      const [x, y] = key.slice(2).split(",").map(Number);
      addNode(x, y);
      addNode(x, y + 1);
    }
    const seenTriKeys = /* @__PURE__ */ new Set();
    for (const node of nodes.values()) {
      if (isPointOnCableSegment(node, level)) continue;
      const hasLeft = hEdges.has(edgeKeyH(node.x - 1, node.y));
      const hasRight = hEdges.has(edgeKeyH(node.x, node.y));
      const hasDown = vEdges.has(edgeKeyV(node.x, node.y - 1));
      const hasUp = vEdges.has(edgeKeyV(node.x, node.y));
      if (!((hasLeft || hasRight) && (hasDown || hasUp))) continue;
      const horizDirs = [];
      if (hasLeft) horizDirs.push(-1);
      if (hasRight) horizDirs.push(1);
      const vertDirs = [];
      if (hasDown) vertDirs.push(-1);
      if (hasUp) vertDirs.push(1);
      for (const hd of horizDirs) {
        let hx = node.x;
        while (hEdges.has(edgeKeyH(hd > 0 ? hx : hx - 1, node.y))) {
          hx += hd;
        }
        const horizEnd = { x: hx, y: node.y };
        for (const vd of vertDirs) {
          let vy = node.y;
          while (vEdges.has(edgeKeyV(node.x, vd > 0 ? vy : vy - 1))) {
            vy += vd;
          }
          const vertEnd = { x: node.x, y: vy };
          const triKey = `${node.x},${node.y}|${horizEnd.x},${horizEnd.y}|${vertEnd.x},${vertEnd.y}`;
          if (seenTriKeys.has(triKey)) continue;
          seenTriKeys.add(triKey);
          const leftVertex = horizEnd.x < vertEnd.x ? horizEnd : vertEnd;
          const rightVertex = horizEnd.x < vertEnd.x ? vertEnd : horizEnd;
          const run = rightVertex.x - leftVertex.x;
          const rise = rightVertex.y - leftVertex.y;
          const simp = simplifyRatio(rise, run);
          const bothOnCable = isPointOnCableSegment(horizEnd, level) && isPointOnCableSegment(vertEnd, level);
          const slopeMatches = rise * level.targetRun === level.targetRise * run;
          const isValid = bothOnCable && slopeMatches;
          let reason = "";
          if (!slopeMatches) {
            reason = `Tower ratio ${rise}/${run} (${formatRatio(simp.rise, simp.run)}) \u2260 Cable slope ${formatRatio(level.targetRise, level.targetRun)}`;
          } else if (!bothOnCable) {
            reason = `Slope ${formatRatio(simp.rise, simp.run)} matches, but triangle must anchor directly to the cable!`;
          } else {
            reason = `Matched! ${rise}/${run} = ${formatRatio(simp.rise, simp.run)}`;
          }
          const mid = {
            x: (leftVertex.x + rightVertex.x) / 2,
            y: (leftVertex.y + rightVertex.y) / 2
          };
          const cableT = projectParamT(mid, level);
          triangles.push({
            id: triKey,
            corner: node,
            horizEnd,
            vertEnd,
            leftVertex,
            rightVertex,
            rise,
            run,
            simplifiedRise: simp.rise,
            simplifiedRun: simp.run,
            bothOnCable,
            slopeMatches,
            isValid,
            reason,
            cableT
          });
          if (!isValid) {
            faults.push({
              x: mid.x,
              y: mid.y,
              cableT,
              message: reason
            });
          }
        }
      }
    }
    triangles.sort((a, b) => a.cableT - b.cableT);
    const validTris = triangles.filter((t) => t.isValid);
    const distinctSizes = new Set(validTris.map((t) => `${Math.abs(t.rise)}x${t.run}`));
    if (beams.length > 0 && triangles.length === 0) {
      faults.push({
        x: (level.stationA.x + level.stationB.x) / 2,
        y: (level.stationA.y + level.stationB.y) / 2,
        cableT: 0.45,
        message: "Connect a horizontal run beam and vertical rise pillar at a 90\xB0 corner to form a right triangle!"
      });
    }
    let passed = false;
    let summaryReason = "";
    if (faults.length > 0) {
      faults.sort((a, b) => a.cableT - b.cableT);
      summaryReason = faults[0].message;
    } else if (validTris.length < level.requiredTriangles) {
      const needed = level.requiredTriangles;
      summaryReason = `Need ${needed} valid right slope triangle${needed > 1 ? "s" : ""} (built ${validTris.length}/${needed}).`;
      faults.push({
        x: (level.stationA.x + level.stationB.x) / 2,
        y: (level.stationA.y + level.stationB.y) / 2,
        cableT: 0.55,
        message: summaryReason
      });
    } else if (level.requireDistinctSizes && distinctSizes.size < 2) {
      summaryReason = "Build 2 DIFFERENT-SIZED similar right triangles (for example, one small and one larger) with the same slope!";
      faults.push({
        x: (level.stationA.x + level.stationB.x) / 2,
        y: (level.stationA.y + level.stationB.y) / 2,
        cableT: 0.65,
        message: summaryReason
      });
    } else {
      passed = true;
      const ratioList = validTris.map((t) => `${t.rise}/${t.run}`).join(" = ");
      summaryReason = `Constant Slope Verified: ${ratioList} = ${formatRatio(level.targetRise, level.targetRun)}`;
    }
    return {
      triangles,
      spans: [],
      validCount: validTris.length,
      distinctSizeCount: distinctSizes.size,
      faults,
      passed,
      summaryReason
    };
  }
  function evaluateZeroSlope(hEdges, vEdges, level) {
    const spans = [];
    const faults = [];
    const cableY = level.stationA.y;
    const minX = Math.min(level.stationA.x, level.stationB.x);
    const maxX = Math.max(level.stationA.x, level.stationB.x);
    if (vEdges.size > 0) {
      const first = Array.from(vEdges)[0].slice(2).split(",").map(Number);
      faults.push({
        x: first[0],
        y: first[1] + 0.5,
        cableT: projectParamT({ x: first[0], y: cableY }, level),
        message: "Zero slope (m = 0) has NO vertical rise! Remove vertical pillars."
      });
    }
    const rows = /* @__PURE__ */ new Map();
    for (const key of hEdges) {
      const [x, y] = key.slice(2).split(",").map(Number);
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push(x);
    }
    let totalValidLen = 0;
    for (const [y, xs] of rows.entries()) {
      xs.sort((a, b) => a - b);
      let runStart = xs[0];
      let prev = xs[0];
      const flush = (s, e) => {
        const len = e - s + 1;
        const onCable = y === cableY && s >= minX && e + 1 <= maxX;
        const midX = (s + e + 1) / 2;
        const cableT = projectParamT({ x: midX, y }, level);
        const isValid = onCable && vEdges.size === 0;
        const reason = onCable ? `rise = 0, run = ${len} \u2192 m = 0/${len} = 0` : "Horizontal beam must sit directly along the flat cable!";
        spans.push({
          id: `hspan:${s},${y}-${e + 1},${y}`,
          start: { x: s, y },
          end: { x: e + 1, y },
          kind: "run",
          length: len,
          onCable,
          isValid,
          reason,
          cableT
        });
        if (onCable) {
          totalValidLen += len;
        } else {
          faults.push({ x: midX, y, cableT, message: reason });
        }
      };
      for (let i = 1; i < xs.length; i++) {
        if (xs[i] !== prev + 1) {
          flush(runStart, prev);
          runStart = xs[i];
        }
        prev = xs[i];
      }
      flush(runStart, prev);
    }
    const reqLen = level.minSpanLength ?? 4;
    let passed = false;
    let summaryReason = "";
    if (faults.length > 0) {
      faults.sort((a, b) => a.cableT - b.cableT);
      summaryReason = faults[0].message;
    } else if (totalValidLen < reqLen) {
      summaryReason = `Place at least ${reqLen} units of horizontal run beam along the flat cable (built ${totalValidLen}/${reqLen}).`;
      faults.push({
        x: (minX + maxX) / 2,
        y: cableY,
        cableT: 0.5,
        message: summaryReason
      });
    } else {
      passed = true;
      summaryReason = `Zero Slope Verified: rise = 0, run = ${totalValidLen} \u2192 m = 0/${totalValidLen} = 0`;
    }
    return {
      triangles: [],
      spans,
      validCount: totalValidLen >= reqLen && faults.length === 0 ? 1 : 0,
      distinctSizeCount: 0,
      faults,
      passed,
      summaryReason
    };
  }
  function evaluateUndefinedSlope(hEdges, vEdges, level) {
    const spans = [];
    const faults = [];
    const cableX = level.stationA.x;
    const minY = Math.min(level.stationA.y, level.stationB.y);
    const maxY = Math.max(level.stationA.y, level.stationB.y);
    if (hEdges.size > 0) {
      const first = Array.from(hEdges)[0].slice(2).split(",").map(Number);
      faults.push({
        x: first[0] + 0.5,
        y: first[1],
        cableT: projectParamT({ x: cableX, y: first[1] }, level),
        message: "Undefined vertical slope has NO horizontal run (run = 0)! Remove horizontal beams."
      });
    }
    const cols = /* @__PURE__ */ new Map();
    for (const key of vEdges) {
      const [x, y] = key.slice(2).split(",").map(Number);
      if (!cols.has(x)) cols.set(x, []);
      cols.get(x).push(y);
    }
    let totalValidLen = 0;
    for (const [x, ys] of cols.entries()) {
      ys.sort((a, b) => a - b);
      let riseStart = ys[0];
      let prev = ys[0];
      const flush = (s, e) => {
        const len = e - s + 1;
        const onCable = x === cableX && s >= minY && e + 1 <= maxY;
        const midY = (s + e + 1) / 2;
        const cableT = projectParamT({ x, y: midY }, level);
        const isValid = onCable && hEdges.size === 0;
        const reason = onCable ? `rise = ${len}, run = 0 \u2192 m = ${len}/0 = undefined` : "Vertical pillar must align with the cliff lift shaft!";
        spans.push({
          id: `vspan:${x},${s}-${x},${e + 1}`,
          start: { x, y: s },
          end: { x, y: e + 1 },
          kind: "rise",
          length: len,
          onCable,
          isValid,
          reason,
          cableT
        });
        if (onCable) {
          totalValidLen += len;
        } else {
          faults.push({ x, y: midY, cableT, message: reason });
        }
      };
      for (let i = 1; i < ys.length; i++) {
        if (ys[i] !== prev + 1) {
          flush(riseStart, prev);
          riseStart = ys[i];
        }
        prev = ys[i];
      }
      flush(riseStart, prev);
    }
    const reqLen = level.minSpanLength ?? 4;
    let passed = false;
    let summaryReason = "";
    if (faults.length > 0) {
      faults.sort((a, b) => a.cableT - b.cableT);
      summaryReason = faults[0].message;
    } else if (totalValidLen < reqLen) {
      summaryReason = `Place at least ${reqLen} units of vertical rise pillar along the lift shaft (built ${totalValidLen}/${reqLen}).`;
      faults.push({
        x: cableX,
        y: (minY + maxY) / 2,
        cableT: 0.5,
        message: summaryReason
      });
    } else {
      passed = true;
      summaryReason = `Undefined Slope Verified: rise = ${totalValidLen}, run = 0 \u2192 m = ${totalValidLen}/0 (undefined)`;
    }
    return {
      triangles: [],
      spans,
      validCount: totalValidLen >= reqLen && faults.length === 0 ? 1 : 0,
      distinctSizeCount: 0,
      faults,
      passed,
      summaryReason
    };
  }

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

  // src/sound.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "alpine_slope_tramway_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/alpine_bgm.mp3",
          clank: "assets/audio/clank.wav",
          remove: "assets/audio/remove.wav",
          click: "assets/audio/click.wav",
          hum: "assets/audio/hum.wav",
          chime: "assets/audio/chime.wav",
          derail: "assets/audio/derail.wav",
          victory: "assets/audio/victory.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playClank() {
      this.audio.playSfx("clank", { volume: 0.65, jitter: 0.08 });
    }
    playRemove() {
      this.audio.playSfx("remove", { volume: 0.55, jitter: 0.06 });
    }
    playClick() {
      this.audio.playSfx("click", { volume: 0.5 });
    }
    playHum() {
      this.audio.playSfx("hum", { volume: 0.45, minGapMs: 700 });
    }
    playChime(pitchRate = 1) {
      this.audio.playSfx("chime", { volume: 0.75, rate: pitchRate });
    }
    playDerail() {
      this.audio.playSfx("derail", { volume: 0.8 });
    }
    playVictory() {
      this.audio.playSfx("victory", { volume: 0.85 });
    }
    toggleMute() {
      this.audio.toggleMute();
      return this.audio.isMuted();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/storage.ts
  var SAVE_KEY = "alpine_tramway_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    completedLevels: [],
    highScore: 0,
    currentLevelIndex: 0
  };
  async function loadProgress() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, completedLevels: [] };
    }
    const completed = Array.isArray(raw.completedLevels) ? raw.completedLevels.filter((n) => Number.isInteger(n) && n >= 1 && n <= LEVELS.length) : [];
    const idx = Number.isInteger(raw.currentLevelIndex) && raw.currentLevelIndex >= 0 && raw.currentLevelIndex < LEVELS.length ? raw.currentLevelIndex : 0;
    return {
      schemaVersion: 1,
      completedLevels: Array.from(new Set(completed)),
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      currentLevelIndex: idx
    };
  }
  async function saveProgress(data) {
    await saveState(SAVE_KEY, data);
  }

  // src/scenes/TramwayScene.ts
  var TramwayScene = class extends import_phaser.default.Scene {
    soundCtrl;
    saveData = {
      schemaVersion: 1,
      completedLevels: [],
      highScore: 0,
      currentLevelIndex: 0
    };
    screenState = "title";
    levelIndex = 0;
    score = 0;
    lives = 3;
    nextBeamId = 1;
    beams = [];
    evaluation = null;
    // Gondola animation state
    gondolaState = "idle";
    gondolaT = 0;
    gondolaSwayTime = 0;
    derailTargetT = 0.5;
    derailMessage = "";
    derailResetTimer = 0;
    verifiedIds = /* @__PURE__ */ new Set();
    titleDemoT = 0;
    titleDemoDir = 1;
    // Input / building state
    selectedNode = null;
    dragStartNode = null;
    dragCurrentNode = null;
    hoverNode = null;
    isDragging = false;
    pointerDownPos = null;
    // Visual layers
    layout = { originX: 120, originY: 560, cellSize: 56, gridW: 672, gridH: 448 };
    bgImage;
    gridGfx;
    overlayGfx;
    beamGfx;
    previewGfx;
    fxGfx;
    stationASprite;
    stationBSprite;
    engineerSprite;
    gondolaSprite;
    axisLabels = [];
    stationLabels = [];
    triLabels = [];
    previewLabel;
    particles = [];
    pulseTime = 0;
    bannerTimeout = null;
    resizeHandler;
    domBound = false;
    constructor() {
      super({ key: "TramwayScene" });
    }
    preload() {
      this.load.image("alps_sky", "assets/backgrounds/alps_sky.png");
      this.load.image("gondola", "assets/sprites/gondola.png");
      this.load.image("station", "assets/sprites/station.png");
      this.load.image("engineer", "assets/sprites/engineer.png");
    }
    create() {
      this.screenState = "title";
      this.gondolaState = "idle";
      this.beams = [];
      this.selectedNode = null;
      this.dragStartNode = null;
      this.dragCurrentNode = null;
      this.particles = [];
      this.axisLabels = [];
      this.stationLabels = [];
      this.triLabels = [];
      if (!this.soundCtrl) {
        this.soundCtrl = new SoundController();
        void this.soundCtrl.preload();
      }
      this.bgImage = this.add.image(0, 0, "alps_sky").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.overlayGfx = this.add.graphics().setDepth(4);
      this.beamGfx = this.add.graphics().setDepth(6);
      this.previewGfx = this.add.graphics().setDepth(12);
      this.fxGfx = this.add.graphics().setDepth(20);
      this.stationASprite = this.add.image(0, 0, "station").setOrigin(0.75, 0.58).setDepth(7);
      this.stationBSprite = this.add.image(0, 0, "station").setOrigin(0.25, 0.58).setFlipX(true).setDepth(7);
      this.engineerSprite = this.add.image(0, 0, "engineer").setOrigin(0.5, 0.92).setDepth(8);
      this.gondolaSprite = this.add.image(0, 0, "gondola").setOrigin(0.5, 0.09).setDepth(10);
      this.previewLabel = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffffff",
        backgroundColor: "#0f1d30",
        padding: { x: 7, y: 3 }
      }).setOrigin(0.5).setDepth(15).setVisible(false);
      for (let x = 0; x <= GRID_COLS; x++) {
        const t = this.add.text(0, 0, `${x}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#cbd5e1",
          stroke: "#0b1626",
          strokeThickness: 3
        }).setOrigin(0.5, 0).setDepth(3);
        this.axisLabels.push(t);
      }
      for (let y = 0; y <= GRID_ROWS; y++) {
        const t = this.add.text(0, 0, `${y}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#cbd5e1",
          stroke: "#0b1626",
          strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(3);
        this.axisLabels.push(t);
      }
      for (let i = 0; i < 2; i++) {
        const st = this.add.text(0, 0, "", {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#fef08a",
          backgroundColor: "rgba(15, 29, 48, 0.85)",
          padding: { x: 6, y: 2 }
        }).setOrigin(0.5).setDepth(9);
        this.stationLabels.push(st);
      }
      this.bindInput();
      this.bindDomControls();
      this.registerWindowHandle();
      void loadProgress().then((saved) => {
        this.saveData = saved;
        this.score = saved.highScore;
        this.renderLevelSelectList();
      });
      this.updateLayout(this.scale.width, this.scale.height);
      this.setupTitleDemo();
      this.resizeHandler = (gameSize) => {
        this.updateLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
    }
    get currentLevel() {
      return LEVELS[this.levelIndex] ?? LEVELS[0];
    }
    setupTitleDemo() {
      this.levelIndex = 0;
      this.beams = [
        { id: 1, x1: 1, y1: 1, x2: 3, y2: 1, kind: "run" },
        { id: 2, x1: 3, y1: 1, x2: 3, y2: 2, kind: "rise" },
        { id: 3, x1: 5, y1: 3, x2: 9, y2: 3, kind: "run" },
        { id: 4, x1: 9, y1: 3, x2: 9, y2: 5, kind: "rise" }
      ];
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.redrawAll();
    }
    startGame() {
      if (this.screenState === "playing") return;
      this.soundCtrl.unlockAndStartBgm();
      this.soundCtrl.playClick();
      this.screenState = "playing";
      const titleEl = document.getElementById("title-overlay");
      const uiEl = document.getElementById("ui-layer");
      titleEl?.classList.add("hidden");
      uiEl?.classList.remove("hidden");
      const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches;
      const hintEl = document.getElementById("hud-hint");
      if (hintEl && isCoarse) {
        hintEl.innerHTML = "<strong>Build:</strong> Drag or tap two aligned grid dots to place <strong>rise</strong> pillars and <strong>run</strong> beams. Tap a beam to remove it.";
      }
      this.loadLevel(this.saveData.currentLevelIndex || 0);
    }
    loadLevel(index) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, index));
      this.beams = [];
      this.nextBeamId = 1;
      this.selectedNode = null;
      this.dragStartNode = null;
      this.dragCurrentNode = null;
      this.isDragging = false;
      this.gondolaState = "idle";
      this.gondolaT = 0;
      this.verifiedIds.clear();
      this.derailResetTimer = 0;
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.hideModal("modal-complete");
      this.hideModal("modal-levels");
      this.hideBanner();
      this.updateHud();
      this.updateLayout(this.scale.width, this.scale.height);
      this.redrawAll();
      this.syncWindowState();
    }
    updateHud() {
      const lvl = this.currentLevel;
      const badge = document.getElementById("hud-level-badge");
      const title = document.getElementById("hud-level-title");
      const goal = document.getElementById("hud-level-goal");
      const slope = document.getElementById("hud-slope-val");
      const launchBtn = document.getElementById("btn-launch");
      if (badge) badge.textContent = `LVL ${lvl.id}/${LEVELS.length}`;
      if (title) title.textContent = lvl.name;
      if (goal) goal.textContent = lvl.goalText;
      if (slope) slope.textContent = lvl.slopeDisplay;
      if (launchBtn) {
        launchBtn.disabled = this.gondolaState === "running";
        launchBtn.textContent = this.gondolaState === "running" ? "Inspecting..." : "Launch Gondola";
      }
    }
    updateLayout(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      if (this.bgImage && this.bgImage.texture) {
        const texW = this.bgImage.width || 2048;
        const texH = this.bgImage.height || 1024;
        const scale = Math.max(w / texW, h / texH);
        this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
      }
      const isShort = h < 460;
      const padTop = isShort ? 62 : 96;
      const padBottom = isShort ? 62 : 94;
      const padSide = Math.max(36, Math.min(84, w * 0.065));
      const availW = Math.max(200, w - padSide * 2);
      const availH = Math.max(140, h - padTop - padBottom);
      const cellSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
      const gridW = cellSize * GRID_COLS;
      const gridH = cellSize * GRID_ROWS;
      const originX = Math.floor((w - gridW) / 2);
      const originY = Math.floor(padTop + (availH + gridH) / 2);
      this.layout = { originX, originY, cellSize, gridW, gridH };
      for (let x = 0; x <= GRID_COLS; x++) {
        const pt = this.gridToScreen({ x, y: 0 });
        const lbl = this.axisLabels[x];
        if (lbl) {
          lbl.setPosition(pt.x, pt.y + 8);
          lbl.setVisible(cellSize >= 28 || x % 2 === 0);
        }
      }
      for (let y = 0; y <= GRID_ROWS; y++) {
        const pt = this.gridToScreen({ x: 0, y });
        const lbl = this.axisLabels[GRID_COLS + 1 + y];
        if (lbl) {
          lbl.setPosition(pt.x - 10, pt.y);
          lbl.setVisible(cellSize >= 24 || y % 2 === 0);
        }
      }
      const lvl = this.currentLevel;
      const posA = this.gridToScreen(lvl.stationA);
      const posB = this.gridToScreen(lvl.stationB);
      const stationScale = import_phaser.default.Math.Clamp(cellSize * 1.65 / 256, 0.22, 0.55);
      this.stationASprite.setPosition(posA.x, posA.y).setScale(stationScale);
      this.stationBSprite.setPosition(posB.x, posB.y).setScale(stationScale);
      if (lvl.slopeCategory === "undefined") {
        this.stationASprite.setOrigin(0.85, 0.65).setFlipX(false);
        this.stationBSprite.setOrigin(0.85, 0.65).setFlipX(false);
      } else {
        this.stationASprite.setOrigin(0.78, 0.6).setFlipX(false);
        this.stationBSprite.setOrigin(0.22, 0.6).setFlipX(true);
      }
      const engScale = import_phaser.default.Math.Clamp(cellSize * 1.15 / 256, 0.16, 0.36);
      this.engineerSprite.setPosition(posA.x - cellSize * 0.72, posA.y + cellSize * 0.22).setScale(engScale);
      const gondolaScale = import_phaser.default.Math.Clamp(cellSize * 1.35 / 256, 0.18, 0.42);
      this.gondolaSprite.setScale(gondolaScale);
      if (this.stationLabels[0] && this.stationLabels[1]) {
        this.stationLabels[0].setText(`A (${lvl.stationA.x}, ${lvl.stationA.y})`).setPosition(posA.x, posA.y - cellSize * 0.82);
        this.stationLabels[1].setText(`B (${lvl.stationB.x}, ${lvl.stationB.y})`).setPosition(posB.x, posB.y - cellSize * 0.82);
      }
      this.updateGondolaTransform();
      this.redrawAll();
    }
    gridToScreen(p) {
      return {
        x: this.layout.originX + p.x * this.layout.cellSize,
        y: this.layout.originY - p.y * this.layout.cellSize
      };
    }
    screenToNearestGrid(sx, sy, maxDistFactor = 0.48) {
      const gx = Math.round((sx - this.layout.originX) / this.layout.cellSize);
      const gy = Math.round((this.layout.originY - sy) / this.layout.cellSize);
      if (gx < 0 || gx > GRID_COLS || gy < 0 || gy > GRID_ROWS) return null;
      const snapped = this.gridToScreen({ x: gx, y: gy });
      const dist = Math.hypot(sx - snapped.x, sy - snapped.y);
      if (dist > this.layout.cellSize * maxDistFactor) return null;
      return { x: gx, y: gy };
    }
    snapAxisTarget(start, sx, sy) {
      const rawGx = (sx - this.layout.originX) / this.layout.cellSize;
      const rawGy = (this.layout.originY - sy) / this.layout.cellSize;
      const dx = rawGx - start.x;
      const dy = rawGy - start.y;
      if (Math.abs(dx) >= Math.abs(dy)) {
        const tx = import_phaser.default.Math.Clamp(Math.round(rawGx), 0, GRID_COLS);
        return { x: tx, y: start.y };
      } else {
        const ty = import_phaser.default.Math.Clamp(Math.round(rawGy), 0, GRID_ROWS);
        return { x: start.x, y: ty };
      }
    }
    bindInput() {
      this.input.on("pointerdown", (ptr) => {
        if (this.screenState !== "playing") return;
        if (this.gondolaState === "running") return;
        if (this.gondolaState === "derailed") {
          this.resetGondolaToIdle();
        }
        this.soundCtrl.unlockAndStartBgm();
        this.pointerDownPos = { x: ptr.x, y: ptr.y };
        const node = this.screenToNearestGrid(ptr.x, ptr.y, 0.46);
        if (node) {
          this.dragStartNode = node;
          this.dragCurrentNode = node;
          this.isDragging = true;
          this.redrawPreview();
        } else {
          const hitIdx = this.findBeamAtScreen(ptr.x, ptr.y);
          if (hitIdx >= 0) {
            this.removeBeamAtIndex(hitIdx);
            this.selectedNode = null;
            this.redrawAll();
          } else {
            this.selectedNode = null;
            this.redrawPreview();
          }
        }
      });
      this.input.on("pointermove", (ptr) => {
        if (this.screenState !== "playing") return;
        this.hoverNode = this.screenToNearestGrid(ptr.x, ptr.y, 0.45);
        if (this.isDragging && this.dragStartNode) {
          this.dragCurrentNode = this.snapAxisTarget(this.dragStartNode, ptr.x, ptr.y);
        }
        this.redrawPreview();
      });
      this.input.on("pointerup", (ptr) => {
        if (this.screenState !== "playing") return;
        if (!this.isDragging || !this.dragStartNode) {
          this.isDragging = false;
          return;
        }
        const start = this.dragStartNode;
        const end = this.snapAxisTarget(start, ptr.x, ptr.y);
        const movedDist = this.pointerDownPos ? Math.hypot(ptr.x - this.pointerDownPos.x, ptr.y - this.pointerDownPos.y) : 0;
        this.isDragging = false;
        this.dragStartNode = null;
        this.dragCurrentNode = null;
        if (movedDist > this.layout.cellSize * 0.35 && (start.x !== end.x || start.y !== end.y)) {
          this.placeBeam(start.x, start.y, end.x, end.y);
          this.selectedNode = null;
        } else {
          if (this.selectedNode) {
            const prev = this.selectedNode;
            if (prev.x === start.x && prev.y === start.y) {
              this.selectedNode = null;
            } else if (prev.x === start.x || prev.y === start.y) {
              this.placeBeam(prev.x, prev.y, start.x, start.y);
              this.selectedNode = null;
            } else {
              this.selectedNode = start;
              this.soundCtrl.playClick();
            }
          } else {
            this.selectedNode = start;
            this.soundCtrl.playClick();
          }
        }
        this.redrawPreview();
      });
      this.input.keyboard?.on("keydown", (ev) => {
        if (this.screenState === "title") {
          if (ev.code === "Space" || ev.code === "Enter") {
            this.startGame();
          }
          return;
        }
        if (this.screenState !== "playing") return;
        if (ev.code === "Space" || ev.code === "Enter") {
          ev.preventDefault();
          this.launchGondola();
        } else if (ev.code === "KeyZ") {
          this.undoBeam();
        } else if (ev.code === "KeyC") {
          this.clearBeams();
        } else if (ev.code === "Escape") {
          this.selectedNode = null;
          this.hideModal("modal-levels");
          this.redrawPreview();
        }
      });
    }
    bindDomControls() {
      if (this.domBound) return;
      this.domBound = true;
      document.getElementById("btn-start")?.addEventListener("click", () => this.startGame());
      document.getElementById("btn-undo")?.addEventListener("click", () => this.undoBeam());
      document.getElementById("btn-clear")?.addEventListener("click", () => this.clearBeams());
      document.getElementById("btn-launch")?.addEventListener("click", () => this.launchGondola());
      document.getElementById("btn-mute")?.addEventListener("click", () => {
        this.soundCtrl.unlockAndStartBgm();
        const muted = this.soundCtrl.toggleMute();
        const btn = document.getElementById("btn-mute");
        if (btn) btn.textContent = muted ? "Muted" : "SFX On";
      });
      document.getElementById("btn-levels")?.addEventListener("click", () => {
        this.soundCtrl.playClick();
        this.renderLevelSelectList();
        this.showModal("modal-levels");
      });
      document.getElementById("btn-close-levels")?.addEventListener("click", () => {
        this.soundCtrl.playClick();
        this.hideModal("modal-levels");
      });
      document.getElementById("btn-replay")?.addEventListener("click", () => {
        this.soundCtrl.playClick();
        this.loadLevel(this.levelIndex);
      });
      document.getElementById("btn-next")?.addEventListener("click", () => {
        this.soundCtrl.playClick();
        const nextIdx = (this.levelIndex + 1) % LEVELS.length;
        this.loadLevel(nextIdx);
      });
    }
    renderLevelSelectList() {
      const grid = document.getElementById("level-grid");
      if (!grid) return;
      grid.innerHTML = "";
      LEVELS.forEach((lvl, idx) => {
        const done = this.saveData.completedLevels.includes(lvl.id);
        const btn = document.createElement("button");
        btn.className = `level-item${idx === this.levelIndex ? " current" : ""}`;
        btn.innerHTML = `
        <div class="level-item-top">
          <span>${lvl.id}. ${lvl.name}</span>
          <span class="level-item-slope">${lvl.slopeDisplay}</span>
        </div>
        <div class="level-item-meta">${lvl.subtitle} ${done ? "\u2022 \u2713 Cleared" : ""}</div>
      `;
        btn.addEventListener("click", () => {
          this.soundCtrl.playClick();
          this.loadLevel(idx);
        });
        grid.appendChild(btn);
      });
    }
    placeBeam(x1, y1, x2, y2) {
      if (x1 === x2 && y1 === y2) return false;
      if (x1 !== x2 && y1 !== y2) return false;
      if (x1 < 0 || x1 > GRID_COLS || x2 < 0 || x2 > GRID_COLS || y1 < 0 || y1 > GRID_ROWS || y2 < 0 || y2 > GRID_ROWS) {
        return false;
      }
      const kind = y1 === y2 ? "run" : "rise";
      const nx1 = Math.min(x1, x2);
      const ny1 = Math.min(y1, y2);
      const nx2 = Math.max(x1, x2);
      const ny2 = Math.max(y1, y2);
      const duplicate = this.beams.some(
        (b) => b.x1 === nx1 && b.y1 === ny1 && b.x2 === nx2 && b.y2 === ny2
      );
      if (duplicate) return false;
      this.beams.push({
        id: this.nextBeamId++,
        x1: nx1,
        y1: ny1,
        x2: nx2,
        y2: ny2,
        kind
      });
      this.soundCtrl.playClank();
      const mid = this.gridToScreen({ x: (nx1 + nx2) / 2, y: (ny1 + ny2) / 2 });
      this.spawnSparks(mid.x, mid.y, kind === "run" ? 3718648 : 16498468, 8);
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.redrawAll();
      this.syncWindowState();
      return true;
    }
    findBeamAtScreen(sx, sy) {
      const threshold = Math.max(12, this.layout.cellSize * 0.24);
      for (let i = this.beams.length - 1; i >= 0; i--) {
        const b = this.beams[i];
        const p1 = this.gridToScreen({ x: b.x1, y: b.y1 });
        const p2 = this.gridToScreen({ x: b.x2, y: b.y2 });
        const d = this.pointToSegmentDist(sx, sy, p1.x, p1.y, p2.x, p2.y);
        if (d <= threshold) return i;
      }
      return -1;
    }
    pointToSegmentDist(px, py, x1, y1, x2, y2) {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq === 0) return Math.hypot(px - x1, py - y1);
      const t = import_phaser.default.Math.Clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    }
    removeBeamAtIndex(idx) {
      if (idx < 0 || idx >= this.beams.length) return;
      this.beams.splice(idx, 1);
      this.soundCtrl.playRemove();
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.syncWindowState();
    }
    undoBeam() {
      if (this.gondolaState === "running" || this.beams.length === 0) return;
      if (this.gondolaState === "derailed") this.resetGondolaToIdle();
      this.beams.pop();
      this.selectedNode = null;
      this.soundCtrl.playRemove();
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.redrawAll();
      this.syncWindowState();
    }
    clearBeams() {
      if (this.gondolaState === "running") return;
      this.resetGondolaToIdle();
      this.beams = [];
      this.selectedNode = null;
      this.soundCtrl.playRemove();
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.hideBanner();
      this.redrawAll();
      this.syncWindowState();
    }
    launchGondola() {
      if (this.screenState !== "playing") return;
      if (this.gondolaState === "running") return;
      this.soundCtrl.unlockAndStartBgm();
      this.selectedNode = null;
      this.evaluation = evaluateStructure(this.beams, this.currentLevel);
      this.verifiedIds.clear();
      this.gondolaState = "running";
      this.gondolaT = 0;
      this.derailResetTimer = 0;
      this.gondolaSprite.setRotation(0);
      if (!this.evaluation.passed && this.evaluation.faults.length > 0) {
        this.derailTargetT = import_phaser.default.Math.Clamp(this.evaluation.faults[0].cableT, 0.16, 0.88);
        this.derailMessage = this.evaluation.faults[0].message;
      } else {
        this.derailTargetT = 1.1;
        this.derailMessage = "";
      }
      this.soundCtrl.playHum();
      this.showBanner("Gondola departing Station A \u2014 checking support triangles...", "info", 2e3);
      this.updateHud();
      this.redrawPreview();
      this.syncWindowState();
    }
    resetGondolaToIdle() {
      this.gondolaState = "idle";
      this.gondolaT = 0;
      this.derailResetTimer = 0;
      this.gondolaSprite.setRotation(0);
      this.updateGondolaTransform();
      this.updateHud();
      this.syncWindowState();
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.pulseTime += dt;
      if (this.screenState === "title") {
        this.titleDemoT += dt * 0.22 * this.titleDemoDir;
        if (this.titleDemoT >= 1) {
          this.titleDemoT = 1;
          this.titleDemoDir = -1;
        } else if (this.titleDemoT <= 0) {
          this.titleDemoT = 0;
          this.titleDemoDir = 1;
        }
        this.gondolaT = this.titleDemoT;
        this.gondolaSwayTime += dt;
        this.updateGondolaTransform();
        return;
      }
      if (this.gondolaState === "running") {
        this.gondolaSwayTime += dt;
        const speed = 0.38;
        this.gondolaT = Math.min(1, this.gondolaT + dt * speed);
        this.updateGondolaTransform();
        this.syncWindowState();
        if (this.evaluation) {
          for (const tri of this.evaluation.triangles) {
            if (tri.isValid && !this.verifiedIds.has(tri.id) && this.gondolaT >= tri.cableT) {
              this.verifiedIds.add(tri.id);
              this.soundCtrl.playChime(1 + this.verifiedIds.size * 0.12);
              const mid = this.gridToScreen({
                x: (tri.leftVertex.x + tri.rightVertex.x) / 2,
                y: (tri.leftVertex.y + tri.rightVertex.y) / 2
              });
              this.spawnSparks(mid.x, mid.y, 3462041, 18);
              this.redrawOverlays();
            }
          }
          for (const sp of this.evaluation.spans) {
            if (sp.isValid && !this.verifiedIds.has(sp.id) && this.gondolaT >= sp.cableT) {
              this.verifiedIds.add(sp.id);
              this.soundCtrl.playChime(1.1);
              const mid = this.gridToScreen({
                x: (sp.start.x + sp.end.x) / 2,
                y: (sp.start.y + sp.end.y) / 2
              });
              this.spawnSparks(mid.x, mid.y, 3462041, 16);
            }
          }
        }
        if (this.evaluation && !this.evaluation.passed && this.gondolaT >= this.derailTargetT) {
          this.triggerDerailment();
        } else if (this.gondolaT >= 1) {
          this.triggerVictory();
        }
      } else if (this.gondolaState === "derailed") {
        this.derailResetTimer -= dt;
        if (this.derailResetTimer <= 0) {
          this.resetGondolaToIdle();
        }
      }
      if (this.particles.length > 0) {
        this.fxGfx.clear();
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.life -= dt;
          if (p.life <= 0) {
            this.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy += 260 * dt;
          const alpha = import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1);
          this.fxGfx.fillStyle(p.color, alpha);
          this.fxGfx.fillCircle(p.x, p.y, p.size * alpha);
        }
      } else {
        this.fxGfx.clear();
      }
    }
    triggerDerailment() {
      this.gondolaState = "derailed";
      this.derailResetTimer = 2.6;
      this.gondolaSprite.setRotation(0.45);
      this.soundCtrl.playDerail();
      this.cameras.main.shake(260, 8e-3);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        try {
          navigator.vibrate(25);
        } catch {
        }
      }
      this.spawnSparks(this.gondolaSprite.x, this.gondolaSprite.y + 12, 16281969, 24);
      this.showBanner(`Derailment! ${this.derailMessage}`, "error", 4200);
      this.updateHud();
      this.syncWindowState();
    }
    triggerVictory() {
      this.gondolaState = "arrived";
      this.gondolaT = 1;
      this.gondolaSprite.setRotation(0);
      this.updateGondolaTransform();
      this.soundCtrl.playVictory();
      const posB = this.gridToScreen(this.currentLevel.stationB);
      this.spawnSparks(posB.x, posB.y - 20, 16498468, 24);
      this.spawnSparks(posB.x, posB.y - 20, 3462041, 24);
      this.spawnSparks(posB.x, posB.y - 20, 3718648, 18);
      const lvl = this.currentLevel;
      this.score += 250;
      if (!this.saveData.completedLevels.includes(lvl.id)) {
        this.saveData.completedLevels.push(lvl.id);
      }
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      this.saveData.currentLevelIndex = (this.levelIndex + 1) % LEVELS.length;
      void saveProgress(this.saveData);
      this.showBanner(this.evaluation?.summaryReason || "Station Reached!", "success", 3200);
      const titleEl = document.getElementById("complete-title");
      const descEl = document.getElementById("complete-desc");
      const proofEl = document.getElementById("complete-proof");
      const nextBtn = document.getElementById("btn-next");
      const isLast = this.levelIndex === LEVELS.length - 1;
      if (titleEl) {
        titleEl.textContent = isLast ? "All Alpine Lines Certified!" : `Station B Reached!`;
      }
      if (descEl) {
        descEl.textContent = `${lvl.name} \u2014 ${this.evaluation?.summaryReason ?? ""}`;
      }
      if (proofEl) {
        proofEl.textContent = lvl.proofTakeaway;
      }
      if (nextBtn) {
        nextBtn.textContent = isLast ? "Play From Level 1" : "Next Mountain Line";
      }
      this.showModal("modal-complete");
      this.updateHud();
      this.syncWindowState();
    }
    updateGondolaTransform() {
      const lvl = this.currentLevel;
      const pA = this.gridToScreen(lvl.stationA);
      const pB = this.gridToScreen(lvl.stationB);
      const gx = import_phaser.default.Math.Linear(pA.x, pB.x, this.gondolaT);
      const gy = import_phaser.default.Math.Linear(pA.y, pB.y, this.gondolaT);
      this.gondolaSprite.setPosition(gx, gy);
      if (this.gondolaState === "running" || this.screenState === "title") {
        const sway = Math.sin(this.gondolaSwayTime * 5.2) * 0.055;
        this.gondolaSprite.setRotation(sway);
      }
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 50 + Math.random() * 160;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          life: 0.45 + Math.random() * 0.35,
          maxLife: 0.8,
          color,
          size: 3 + Math.random() * 3.5
        });
      }
    }
    redrawAll() {
      this.redrawGridAndCable();
      this.redrawOverlays();
      this.redrawBeams();
      this.redrawPreview();
    }
    redrawGridAndCable() {
      const g = this.gridGfx;
      g.clear();
      const { originX, originY, cellSize, gridW, gridH } = this.layout;
      const topY = originY - gridH;
      g.fillStyle(727340, 0.42);
      g.fillRoundedRect(originX - 16, topY - 16, gridW + 32, gridH + 32, 14);
      g.lineStyle(1.5, 8246268, 0.32);
      g.strokeRoundedRect(originX - 16, topY - 16, gridW + 32, gridH + 32, 14);
      for (let x = 0; x <= GRID_COLS; x++) {
        const sx = originX + x * cellSize;
        const isAxis = x === 0;
        g.lineStyle(isAxis ? 2 : 1, isAxis ? 9684477 : 12248829, isAxis ? 0.65 : 0.2);
        g.lineBetween(sx, topY, sx, originY);
      }
      for (let y = 0; y <= GRID_ROWS; y++) {
        const sy = originY - y * cellSize;
        const isAxis = y === 0;
        g.lineStyle(isAxis ? 2 : 1, isAxis ? 9684477 : 12248829, isAxis ? 0.65 : 0.2);
        g.lineBetween(originX, sy, originX + gridW, sy);
      }
      const lvl = this.currentLevel;
      const pA = this.gridToScreen(lvl.stationA);
      const pB = this.gridToScreen(lvl.stationB);
      g.lineStyle(10, 3718648, 0.16);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);
      g.lineStyle(4, 1976635, 0.95);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);
      g.lineStyle(1.5, 14870768, 0.85);
      g.lineBetween(pA.x, pA.y - 1.5, pB.x, pB.y - 1.5);
      for (let x = 0; x <= GRID_COLS; x++) {
        for (let y = 0; y <= GRID_ROWS; y++) {
          const pt = this.gridToScreen({ x, y });
          const onCable = isPointOnCableSegment({ x, y }, lvl);
          if (onCable) {
            g.fillStyle(16498468, 0.28);
            g.fillCircle(pt.x, pt.y, Math.max(7, cellSize * 0.16));
            g.lineStyle(2, 16498468, 0.95);
            g.strokeCircle(pt.x, pt.y, Math.max(5, cellSize * 0.12));
            g.fillStyle(16777215, 1);
            g.fillCircle(pt.x, pt.y, 2.5);
          } else {
            g.fillStyle(14742270, 0.42);
            g.fillCircle(pt.x, pt.y, 2.4);
          }
        }
      }
    }
    redrawOverlays() {
      const g = this.overlayGfx;
      g.clear();
      for (const t of this.triLabels) {
        t.destroy();
      }
      this.triLabels = [];
      if (!this.evaluation) return;
      const cs = this.layout.cellSize;
      for (const tri of this.evaluation.triangles) {
        const pC = this.gridToScreen(tri.corner);
        const pH = this.gridToScreen(tri.horizEnd);
        const pV = this.gridToScreen(tri.vertEnd);
        const isVerified = this.verifiedIds.has(tri.id);
        const fillColor = tri.isValid ? isVerified ? 3462041 : 2282478 : 16281969;
        const fillAlpha = isVerified ? 0.34 : 0.22;
        const strokeColor = tri.isValid ? isVerified ? 7268279 : 3718648 : 16557477;
        g.fillStyle(fillColor, fillAlpha);
        g.fillTriangle(pC.x, pC.y, pH.x, pH.y, pV.x, pV.y);
        g.lineStyle(3, strokeColor, 0.9);
        g.lineBetween(pH.x, pH.y, pV.x, pV.y);
        const sq = Math.max(8, Math.min(14, cs * 0.22));
        const sx = pH.x > pC.x ? 1 : -1;
        const sy = pV.y > pC.y ? 1 : -1;
        g.lineStyle(2, strokeColor, 0.95);
        g.lineBetween(pC.x + sx * sq, pC.y, pC.x + sx * sq, pC.y + sy * sq);
        g.lineBetween(pC.x, pC.y + sy * sq, pC.x + sx * sq, pC.y + sy * sq);
        const cx = (pC.x + pH.x + pV.x) / 3;
        const cy = (pC.y + pH.y + pV.y) / 3;
        const simpText = formatRatio(tri.simplifiedRise, tri.simplifiedRun);
        const rawText = `${tri.rise}/${tri.run}`;
        const badgeStr = rawText === simpText ? `${rawText} ${tri.isValid ? "\u2713" : "\u2717"}` : `${rawText} = ${simpText} ${tri.isValid ? "\u2713" : "\u2717"}`;
        const badge = this.add.text(cx, cy, badgeStr, {
          fontFamily: "SpaceMono, monospace",
          fontSize: cs < 42 ? "11px" : "13px",
          fontStyle: "bold",
          color: tri.isValid ? "#ecfdf5" : "#fef2f2",
          backgroundColor: tri.isValid ? "rgba(6, 78, 59, 0.9)" : "rgba(127, 29, 29, 0.92)",
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(11);
        this.triLabels.push(badge);
        const runMidX = (pC.x + pH.x) / 2;
        const runOffY = pV.y < pC.y ? 14 : -14;
        const runLbl = this.add.text(runMidX, pC.y + runOffY, `run ${tri.run}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#7dd3fc",
          stroke: "#081322",
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(11);
        this.triLabels.push(runLbl);
        const riseMidY = (pC.y + pV.y) / 2;
        const riseOffX = pH.x < pC.x ? 26 : -26;
        const riseLbl = this.add.text(pC.x + riseOffX, riseMidY, `rise ${tri.rise > 0 ? "+" : ""}${tri.rise}`, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#fde68a",
          stroke: "#081322",
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(11);
        this.triLabels.push(riseLbl);
      }
      for (const sp of this.evaluation.spans) {
        const p1 = this.gridToScreen(sp.start);
        const p2 = this.gridToScreen(sp.end);
        const mx = (p1.x + p2.x) / 2;
        const my = (p1.y + p2.y) / 2 + (sp.kind === "run" ? 24 : 0);
        const ox = sp.kind === "rise" ? 76 : 0;
        const labelText = sp.kind === "run" ? `0/${sp.length} = 0 ${sp.isValid ? "\u2713" : "\u2717"}` : `${sp.length}/0 = undef. ${sp.isValid ? "\u2713" : "\u2717"}`;
        const badge = this.add.text(mx + ox, my, labelText, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          fontStyle: "bold",
          color: sp.isValid ? "#ecfdf5" : "#fef2f2",
          backgroundColor: sp.isValid ? "rgba(6, 78, 59, 0.9)" : "rgba(127, 29, 29, 0.92)",
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5).setDepth(11);
        this.triLabels.push(badge);
      }
    }
    redrawBeams() {
      const g = this.beamGfx;
      g.clear();
      for (const b of this.beams) {
        const p1 = this.gridToScreen({ x: b.x1, y: b.y1 });
        const p2 = this.gridToScreen({ x: b.x2, y: b.y2 });
        const isRun = b.kind === "run";
        const mainColor = isRun ? 3718648 : 16498468;
        const darkColor = isRun ? 805486 : 7877903;
        const thickness = Math.max(7, Math.min(11, this.layout.cellSize * 0.18));
        g.lineStyle(thickness + 3, 594722, 0.85);
        g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        g.lineStyle(thickness, darkColor, 1);
        g.lineBetween(p1.x, p1.y, p2.x, p2.y);
        g.lineStyle(2.2, mainColor, 0.95);
        if (isRun) {
          g.lineBetween(p1.x, p1.y - thickness * 0.36, p2.x, p2.y - thickness * 0.36);
          g.lineBetween(p1.x, p1.y + thickness * 0.36, p2.x, p2.y + thickness * 0.36);
          const steps = Math.max(2, Math.round(Math.abs(p2.x - p1.x) / 14));
          for (let i = 0; i < steps; i++) {
            const xa = import_phaser.default.Math.Linear(p1.x, p2.x, i / steps);
            const xb = import_phaser.default.Math.Linear(p1.x, p2.x, (i + 1) / steps);
            const ya = i % 2 === 0 ? p1.y - thickness * 0.35 : p1.y + thickness * 0.35;
            const yb = i % 2 === 0 ? p1.y + thickness * 0.35 : p1.y - thickness * 0.35;
            g.lineBetween(xa, ya, xb, yb);
          }
        } else {
          g.lineBetween(p1.x - thickness * 0.36, p1.y, p2.x - thickness * 0.36, p2.y);
          g.lineBetween(p1.x + thickness * 0.36, p1.y, p2.x + thickness * 0.36, p2.y);
          const steps = Math.max(2, Math.round(Math.abs(p2.y - p1.y) / 14));
          for (let i = 0; i < steps; i++) {
            const ya = import_phaser.default.Math.Linear(p1.y, p2.y, i / steps);
            const yb = import_phaser.default.Math.Linear(p1.y, p2.y, (i + 1) / steps);
            const xa = i % 2 === 0 ? p1.x - thickness * 0.35 : p1.x + thickness * 0.35;
            const xb = i % 2 === 0 ? p1.x + thickness * 0.35 : p1.x - thickness * 0.35;
            g.lineBetween(xa, ya, xb, yb);
          }
        }
        g.fillStyle(16317180, 1);
        g.fillCircle(p1.x, p1.y, 4.2);
        g.fillCircle(p2.x, p2.y, 4.2);
        g.lineStyle(1.8, mainColor, 1);
        g.strokeCircle(p1.x, p1.y, 5.2);
        g.strokeCircle(p2.x, p2.y, 5.2);
      }
    }
    redrawPreview() {
      const g = this.previewGfx;
      g.clear();
      this.previewLabel.setVisible(false);
      if (this.screenState !== "playing" || this.gondolaState === "running") return;
      if (this.hoverNode) {
        const hp = this.gridToScreen(this.hoverNode);
        g.lineStyle(2, 14742270, 0.75);
        g.strokeCircle(hp.x, hp.y, 8);
      }
      if (this.selectedNode) {
        const sp = this.gridToScreen(this.selectedNode);
        g.lineStyle(3, 3718648, 0.95);
        g.strokeCircle(sp.x, sp.y, 11);
        g.fillStyle(3718648, 0.35);
        g.fillCircle(sp.x, sp.y, 11);
      }
      if (this.isDragging && this.dragStartNode && this.dragCurrentNode) {
        const s = this.dragStartNode;
        const e = this.dragCurrentNode;
        const p1 = this.gridToScreen(s);
        const p2 = this.gridToScreen(e);
        if (s.x !== e.x || s.y !== e.y) {
          const isRun = s.y === e.y;
          const len = isRun ? Math.abs(e.x - s.x) : Math.abs(e.y - s.y);
          const col = isRun ? 3718648 : 16498468;
          g.lineStyle(8, col, 0.45);
          g.lineBetween(p1.x, p1.y, p2.x, p2.y);
          g.lineStyle(3, 16777215, 0.9);
          g.lineBetween(p1.x, p1.y, p2.x, p2.y);
          g.fillStyle(col, 0.95);
          g.fillCircle(p1.x, p1.y, 6);
          g.fillCircle(p2.x, p2.y, 6);
          this.previewLabel.setText(isRun ? `run = ${len}` : `rise = ${len}`).setPosition((p1.x + p2.x) / 2, (p1.y + p2.y) / 2 - 20).setVisible(true);
        } else {
          g.lineStyle(3, 16498468, 0.95);
          g.strokeCircle(p1.x, p1.y, 10);
        }
      }
    }
    showBanner(msg, kind, durationMs = 3e3) {
      const el = document.getElementById("feedback-banner");
      if (!el) return;
      el.textContent = msg;
      el.className = `visible ${kind}`;
      if (this.bannerTimeout !== null) {
        window.clearTimeout(this.bannerTimeout);
      }
      this.bannerTimeout = window.setTimeout(() => {
        this.hideBanner();
      }, durationMs);
    }
    hideBanner() {
      const el = document.getElementById("feedback-banner");
      if (!el) return;
      el.className = "";
    }
    showModal(id) {
      document.getElementById(id)?.classList.add("open");
    }
    hideModal(id) {
      document.getElementById(id)?.classList.remove("open");
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        state: {
          screen: this.screenState,
          score: this.score,
          lives: this.lives,
          levelIndex: this.levelIndex,
          levelName: this.currentLevel.name,
          beamCount: this.beams.length,
          validTriangles: this.evaluation?.validCount ?? 0,
          gondolaState: this.gondolaState,
          player: { x: this.gondolaSprite.x, y: this.gondolaSprite.y }
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(stepDt);
          }
          self.syncWindowState();
        },
        pause() {
          self.scene.pause();
        },
        resume() {
          self.scene.resume();
        },
        loadLevel(idx) {
          if (self.screenState === "title") {
            self.startGame();
          }
          self.loadLevel(idx);
        },
        placeBeam(x1, y1, x2, y2) {
          return self.placeBeam(x1, y1, x2, y2);
        },
        launch() {
          self.launchGondola();
        }
      };
      this.syncWindowState();
    }
    syncWindowState() {
      if (!window.game) return;
      window.game.state.screen = this.screenState;
      window.game.state.score = this.score;
      window.game.state.lives = this.lives;
      window.game.state.levelIndex = this.levelIndex;
      window.game.state.levelName = this.currentLevel.name;
      window.game.state.beamCount = this.beams.length;
      window.game.state.validTriangles = this.evaluation?.validCount ?? 0;
      window.game.state.gondolaState = this.gondolaState;
      window.game.state.player = {
        x: Math.round(this.gondolaSprite?.x ?? 0),
        y: Math.round(this.gondolaSprite?.y ?? 0)
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 800))
        ]);
      } catch {
      }
    }
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#102033",
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER,
        width: "100%",
        height: "100%"
      },
      scene: [TramwayScene]
    };
    const game = new import_phaser2.default.Game(config);
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWQzSjI0Ui9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvVHJhbXdheVNjZW5lLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3Nsb3BlTWF0aC50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL3NvdW5kLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFRyYW13YXlTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1RyYW13YXlTY2VuZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgODAwKSksXG4gICAgICBdKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgaWYgZm9udCBsb2FkaW5nIGZhaWxzIGluIGhlYWRsZXNzIG1vZGVcbiAgICB9XG4gIH1cblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCB8fCAxMjgwLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTAyMDMzJyxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICAgIHdpZHRoOiAnMTAwJScsXG4gICAgICBoZWlnaHQ6ICcxMDAlJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbVHJhbXdheVNjZW5lXSxcbiAgfTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gIGlmIChjYW52YXMpIHtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH1cbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgR1JJRF9DT0xTLCBHUklEX1JPV1MsIExFVkVMUyB9IGZyb20gJy4uL2xldmVscyc7XG5pbXBvcnQgeyBldmFsdWF0ZVN0cnVjdHVyZSwgZm9ybWF0UmF0aW8sIGlzUG9pbnRPbkNhYmxlU2VnbWVudCB9IGZyb20gJy4uL3Nsb3BlTWF0aCc7XG5pbXBvcnQgeyBTb3VuZENvbnRyb2xsZXIgfSBmcm9tICcuLi9zb3VuZCc7XG5pbXBvcnQgeyBsb2FkUHJvZ3Jlc3MsIHNhdmVQcm9ncmVzcyB9IGZyb20gJy4uL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUge1xuICBCZWFtU2VnbWVudCxcbiAgRXZhbHVhdGlvblJlc3VsdCxcbiAgR3JpZFBvaW50LFxuICBMZXZlbENvbmZpZyxcbiAgU2F2ZURhdGEsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEdyaWRMYXlvdXQge1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjsgLy8gc2NyZWVuIFkgb2YgeSA9IDAgKGJvdHRvbSBvZiBncmlkKVxuICBjZWxsU2l6ZTogbnVtYmVyO1xuICBncmlkVzogbnVtYmVyO1xuICBncmlkSDogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmxvYXRpbmdQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgVHJhbXdheVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBzb3VuZEN0cmwhOiBTb3VuZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgY29tcGxldGVkTGV2ZWxzOiBbXSxcbiAgICBoaWdoU2NvcmU6IDAsXG4gICAgY3VycmVudExldmVsSW5kZXg6IDAsXG4gIH07XG5cbiAgcHJpdmF0ZSBzY3JlZW5TdGF0ZTogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgbmV4dEJlYW1JZCA9IDE7XG4gIHByaXZhdGUgYmVhbXM6IEJlYW1TZWdtZW50W10gPSBbXTtcbiAgcHJpdmF0ZSBldmFsdWF0aW9uOiBFdmFsdWF0aW9uUmVzdWx0IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gR29uZG9sYSBhbmltYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBnb25kb2xhU3RhdGU6ICdpZGxlJyB8ICdydW5uaW5nJyB8ICdkZXJhaWxlZCcgfCAnYXJyaXZlZCcgPSAnaWRsZSc7XG4gIHByaXZhdGUgZ29uZG9sYVQgPSAwO1xuICBwcml2YXRlIGdvbmRvbGFTd2F5VGltZSA9IDA7XG4gIHByaXZhdGUgZGVyYWlsVGFyZ2V0VCA9IDAuNTtcbiAgcHJpdmF0ZSBkZXJhaWxNZXNzYWdlID0gJyc7XG4gIHByaXZhdGUgZGVyYWlsUmVzZXRUaW1lciA9IDA7XG4gIHByaXZhdGUgdmVyaWZpZWRJZHMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcHJpdmF0ZSB0aXRsZURlbW9UID0gMDtcbiAgcHJpdmF0ZSB0aXRsZURlbW9EaXIgPSAxO1xuXG4gIC8vIElucHV0IC8gYnVpbGRpbmcgc3RhdGVcbiAgcHJpdmF0ZSBzZWxlY3RlZE5vZGU6IEdyaWRQb2ludCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdTdGFydE5vZGU6IEdyaWRQb2ludCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdDdXJyZW50Tm9kZTogR3JpZFBvaW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJOb2RlOiBHcmlkUG9pbnQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlckRvd25Qb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIFZpc3VhbCBsYXllcnNcbiAgcHJpdmF0ZSBsYXlvdXQ6IEdyaWRMYXlvdXQgPSB7IG9yaWdpblg6IDEyMCwgb3JpZ2luWTogNTYwLCBjZWxsU2l6ZTogNTYsIGdyaWRXOiA2NzIsIGdyaWRIOiA0NDggfTtcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBiZWFtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHByZXZpZXdHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG5cbiAgcHJpdmF0ZSBzdGF0aW9uQVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGF0aW9uQlNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBlbmdpbmVlclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBnb25kb2xhU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgYXhpc0xhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHN0YXRpb25MYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSB0cmlMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBwcmV2aWV3TGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICBwcml2YXRlIHBhcnRpY2xlczogRmxvYXRpbmdQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcHVsc2VUaW1lID0gMDtcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lb3V0OiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIGRvbUJvdW5kID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdUcmFtd2F5U2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdhbHBzX3NreScsICdhc3NldHMvYmFja2dyb3VuZHMvYWxwc19za3kucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnb25kb2xhJywgJ2Fzc2V0cy9zcHJpdGVzL2dvbmRvbGEucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGF0aW9uJywgJ2Fzc2V0cy9zcHJpdGVzL3N0YXRpb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdlbmdpbmVlcicsICdhc3NldHMvc3ByaXRlcy9lbmdpbmVlci5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBmbGFncyBzYWZlbHlcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgICB0aGlzLmdvbmRvbGFTdGF0ZSA9ICdpZGxlJztcbiAgICB0aGlzLmJlYW1zID0gW107XG4gICAgdGhpcy5zZWxlY3RlZE5vZGUgPSBudWxsO1xuICAgIHRoaXMuZHJhZ1N0YXJ0Tm9kZSA9IG51bGw7XG4gICAgdGhpcy5kcmFnQ3VycmVudE5vZGUgPSBudWxsO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5heGlzTGFiZWxzID0gW107XG4gICAgdGhpcy5zdGF0aW9uTGFiZWxzID0gW107XG4gICAgdGhpcy50cmlMYWJlbHMgPSBbXTtcblxuICAgIGlmICghdGhpcy5zb3VuZEN0cmwpIHtcbiAgICAgIHRoaXMuc291bmRDdHJsID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuICAgICAgdm9pZCB0aGlzLnNvdW5kQ3RybC5wcmVsb2FkKCk7XG4gICAgfVxuXG4gICAgLy8gQmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdhbHBzX3NreScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMYXllcmVkIGdyYXBoaWNzXG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMuYmVhbUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5wcmV2aWV3R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuXG4gICAgLy8gU3RhdGlvbnMgJiBFbmdpbmVlciAmIEdvbmRvbGFcbiAgICB0aGlzLnN0YXRpb25BU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0YXRpb24nKS5zZXRPcmlnaW4oMC43NSwgMC41OCkuc2V0RGVwdGgoNyk7XG4gICAgdGhpcy5zdGF0aW9uQlNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGF0aW9uJykuc2V0T3JpZ2luKDAuMjUsIDAuNTgpLnNldEZsaXBYKHRydWUpLnNldERlcHRoKDcpO1xuICAgIHRoaXMuZW5naW5lZXJTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZW5naW5lZXInKS5zZXRPcmlnaW4oMC41LCAwLjkyKS5zZXREZXB0aCg4KTtcbiAgICAvLyBHb25kb2xhIHB1bGxleSBjYXJyaWFnZSBpcyBhdCB0b3AtY2VudGVyICh5IH4gMjAvMjU2ID0gMC4wOClcbiAgICB0aGlzLmdvbmRvbGFTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZ29uZG9sYScpLnNldE9yaWdpbigwLjUsIDAuMDkpLnNldERlcHRoKDEwKTtcblxuICAgIHRoaXMucHJldmlld0xhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGYxZDMwJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA3LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoMTUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBDcmVhdGUgYXhpcyBsYWJlbHMgb25jZVxuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IEdSSURfQ09MUzsgeCsrKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYCR7eH1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2NiZDVlMScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzBiMTYyNicsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDMpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2godCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IEdSSURfUk9XUzsgeSsrKSB7XG4gICAgICBjb25zdCB0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYCR7eX1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2NiZDVlMScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzBiMTYyNicsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDMpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2godCk7XG4gICAgfVxuXG4gICAgLy8gU3RhdGlvbiBsYWJlbHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI7IGkrKykge1xuICAgICAgY29uc3Qgc3QgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZWYwOGEnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTUsIDI5LCA0OCwgMC44NSknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDkpO1xuICAgICAgdGhpcy5zdGF0aW9uTGFiZWxzLnB1c2goc3QpO1xuICAgIH1cblxuICAgIHRoaXMuYmluZElucHV0KCk7XG4gICAgdGhpcy5iaW5kRG9tQ29udHJvbHMoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyBMb2FkIHNhdmVkIHByb2dyZXNzIGFzeW5jaHJvbm91c2x5XG4gICAgdm9pZCBsb2FkUHJvZ3Jlc3MoKS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHNhdmVkO1xuICAgICAgdGhpcy5zY29yZSA9IHNhdmVkLmhpZ2hTY29yZTtcbiAgICAgIHRoaXMucmVuZGVyTGV2ZWxTZWxlY3RMaXN0KCk7XG4gICAgfSk7XG5cbiAgICAvLyBJbml0aWFsIGxheW91dCAmIHRpdGxlIGRlbW8gc2V0dXBcbiAgICB0aGlzLnVwZGF0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5zZXR1cFRpdGxlRGVtbygpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLnVwZGF0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXQgY3VycmVudExldmVsKCk6IExldmVsQ29uZmlnIHtcbiAgICByZXR1cm4gTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0gPz8gTEVWRUxTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cFRpdGxlRGVtbygpOiB2b2lkIHtcbiAgICB0aGlzLmxldmVsSW5kZXggPSAwO1xuICAgIHRoaXMuYmVhbXMgPSBbXG4gICAgICB7IGlkOiAxLCB4MTogMSwgeTE6IDEsIHgyOiAzLCB5MjogMSwga2luZDogJ3J1bicgfSxcbiAgICAgIHsgaWQ6IDIsIHgxOiAzLCB5MTogMSwgeDI6IDMsIHkyOiAyLCBraW5kOiAncmlzZScgfSxcbiAgICAgIHsgaWQ6IDMsIHgxOiA1LCB5MTogMywgeDI6IDksIHkyOiAzLCBraW5kOiAncnVuJyB9LFxuICAgICAgeyBpZDogNCwgeDE6IDksIHkxOiAzLCB4MjogOSwgeTI6IDUsIGtpbmQ6ICdyaXNlJyB9LFxuICAgIF07XG4gICAgdGhpcy5ldmFsdWF0aW9uID0gZXZhbHVhdGVTdHJ1Y3R1cmUodGhpcy5iZWFtcywgdGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5zb3VuZEN0cmwudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3BsYXlpbmcnO1xuXG4gICAgY29uc3QgdGl0bGVFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgY29uc3QgdWlFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1sYXllcicpO1xuICAgIHRpdGxlRWw/LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHVpRWw/LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgLy8gVXBkYXRlIGhpbnQgdGV4dCBmb3IgdG91Y2ggdnMgZGVza3RvcFxuICAgIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcztcbiAgICBjb25zdCBoaW50RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhpbnQnKTtcbiAgICBpZiAoaGludEVsICYmIGlzQ29hcnNlKSB7XG4gICAgICBoaW50RWwuaW5uZXJIVE1MID1cbiAgICAgICAgJzxzdHJvbmc+QnVpbGQ6PC9zdHJvbmc+IERyYWcgb3IgdGFwIHR3byBhbGlnbmVkIGdyaWQgZG90cyB0byBwbGFjZSA8c3Ryb25nPnJpc2U8L3N0cm9uZz4gcGlsbGFycyBhbmQgPHN0cm9uZz5ydW48L3N0cm9uZz4gYmVhbXMuIFRhcCBhIGJlYW0gdG8gcmVtb3ZlIGl0Lic7XG4gICAgfVxuXG4gICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5zYXZlRGF0YS5jdXJyZW50TGV2ZWxJbmRleCB8fCAwKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBpbmRleCkpO1xuICAgIHRoaXMuYmVhbXMgPSBbXTtcbiAgICB0aGlzLm5leHRCZWFtSWQgPSAxO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbnVsbDtcbiAgICB0aGlzLmRyYWdTdGFydE5vZGUgPSBudWxsO1xuICAgIHRoaXMuZHJhZ0N1cnJlbnROb2RlID0gbnVsbDtcbiAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICB0aGlzLmdvbmRvbGFTdGF0ZSA9ICdpZGxlJztcbiAgICB0aGlzLmdvbmRvbGFUID0gMDtcbiAgICB0aGlzLnZlcmlmaWVkSWRzLmNsZWFyKCk7XG4gICAgdGhpcy5kZXJhaWxSZXNldFRpbWVyID0gMDtcbiAgICB0aGlzLmV2YWx1YXRpb24gPSBldmFsdWF0ZVN0cnVjdHVyZSh0aGlzLmJlYW1zLCB0aGlzLmN1cnJlbnRMZXZlbCk7XG5cbiAgICB0aGlzLmhpZGVNb2RhbCgnbW9kYWwtY29tcGxldGUnKTtcbiAgICB0aGlzLmhpZGVNb2RhbCgnbW9kYWwtbGV2ZWxzJyk7XG4gICAgdGhpcy5oaWRlQmFubmVyKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgY29uc3QgYmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLWJhZGdlJyk7XG4gICAgY29uc3QgdGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxldmVsLXRpdGxlJyk7XG4gICAgY29uc3QgZ29hbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwtZ29hbCcpO1xuICAgIGNvbnN0IHNsb3BlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zbG9wZS12YWwnKTtcbiAgICBjb25zdCBsYXVuY2hCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWxhdW5jaCcpIGFzIEhUTUxCdXR0b25FbGVtZW50IHwgbnVsbDtcblxuICAgIGlmIChiYWRnZSkgYmFkZ2UudGV4dENvbnRlbnQgPSBgTFZMICR7bHZsLmlkfS8ke0xFVkVMUy5sZW5ndGh9YDtcbiAgICBpZiAodGl0bGUpIHRpdGxlLnRleHRDb250ZW50ID0gbHZsLm5hbWU7XG4gICAgaWYgKGdvYWwpIGdvYWwudGV4dENvbnRlbnQgPSBsdmwuZ29hbFRleHQ7XG4gICAgaWYgKHNsb3BlKSBzbG9wZS50ZXh0Q29udGVudCA9IGx2bC5zbG9wZURpc3BsYXk7XG4gICAgaWYgKGxhdW5jaEJ0bikge1xuICAgICAgbGF1bmNoQnRuLmRpc2FibGVkID0gdGhpcy5nb25kb2xhU3RhdGUgPT09ICdydW5uaW5nJztcbiAgICAgIGxhdW5jaEJ0bi50ZXh0Q29udGVudCA9XG4gICAgICAgIHRoaXMuZ29uZG9sYVN0YXRlID09PSAncnVubmluZycgPyAnSW5zcGVjdGluZy4uLicgOiAnTGF1bmNoIEdvbmRvbGEnO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IE1hdGgubWF4KDMyMCwgd2lkdGgpO1xuICAgIGNvbnN0IGggPSBNYXRoLm1heCgyNDAsIGhlaWdodCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGltYWdlXG4gICAgaWYgKHRoaXMuYmdJbWFnZSAmJiB0aGlzLmJnSW1hZ2UudGV4dHVyZSkge1xuICAgICAgY29uc3QgdGV4VyA9IHRoaXMuYmdJbWFnZS53aWR0aCB8fCAyMDQ4O1xuICAgICAgY29uc3QgdGV4SCA9IHRoaXMuYmdJbWFnZS5oZWlnaHQgfHwgMTAyNDtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRleFcsIGggLyB0ZXhIKTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBpc1Nob3J0ID0gaCA8IDQ2MDtcbiAgICBjb25zdCBwYWRUb3AgPSBpc1Nob3J0ID8gNjIgOiA5NjtcbiAgICBjb25zdCBwYWRCb3R0b20gPSBpc1Nob3J0ID8gNjIgOiA5NDtcbiAgICBjb25zdCBwYWRTaWRlID0gTWF0aC5tYXgoMzYsIE1hdGgubWluKDg0LCB3ICogMC4wNjUpKTtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDIwMCwgdyAtIHBhZFNpZGUgKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNDAsIGggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuICAgIGNvbnN0IGNlbGxTaXplID0gTWF0aC5mbG9vcihNYXRoLm1pbihhdmFpbFcgLyBHUklEX0NPTFMsIGF2YWlsSCAvIEdSSURfUk9XUykpO1xuICAgIGNvbnN0IGdyaWRXID0gY2VsbFNpemUgKiBHUklEX0NPTFM7XG4gICAgY29uc3QgZ3JpZEggPSBjZWxsU2l6ZSAqIEdSSURfUk9XUztcbiAgICBjb25zdCBvcmlnaW5YID0gTWF0aC5mbG9vcigodyAtIGdyaWRXKSAvIDIpO1xuICAgIGNvbnN0IG9yaWdpblkgPSBNYXRoLmZsb29yKHBhZFRvcCArIChhdmFpbEggKyBncmlkSCkgLyAyKTtcblxuICAgIHRoaXMubGF5b3V0ID0geyBvcmlnaW5YLCBvcmlnaW5ZLCBjZWxsU2l6ZSwgZ3JpZFcsIGdyaWRIIH07XG5cbiAgICAvLyBQb3NpdGlvbiBheGlzIGxhYmVsc1xuICAgIGZvciAobGV0IHggPSAwOyB4IDw9IEdSSURfQ09MUzsgeCsrKSB7XG4gICAgICBjb25zdCBwdCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHsgeCwgeTogMCB9KTtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYXhpc0xhYmVsc1t4XTtcbiAgICAgIGlmIChsYmwpIHtcbiAgICAgICAgbGJsLnNldFBvc2l0aW9uKHB0LngsIHB0LnkgKyA4KTtcbiAgICAgICAgbGJsLnNldFZpc2libGUoY2VsbFNpemUgPj0gMjggfHwgeCAlIDIgPT09IDApO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGxldCB5ID0gMDsgeSA8PSBHUklEX1JPV1M7IHkrKykge1xuICAgICAgY29uc3QgcHQgPSB0aGlzLmdyaWRUb1NjcmVlbih7IHg6IDAsIHkgfSk7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLmF4aXNMYWJlbHNbR1JJRF9DT0xTICsgMSArIHldO1xuICAgICAgaWYgKGxibCkge1xuICAgICAgICBsYmwuc2V0UG9zaXRpb24ocHQueCAtIDEwLCBwdC55KTtcbiAgICAgICAgbGJsLnNldFZpc2libGUoY2VsbFNpemUgPj0gMjQgfHwgeSAlIDIgPT09IDApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBvc2l0aW9uIFN0YXRpb25zICYgRW5naW5lZXJcbiAgICBjb25zdCBsdmwgPSB0aGlzLmN1cnJlbnRMZXZlbDtcbiAgICBjb25zdCBwb3NBID0gdGhpcy5ncmlkVG9TY3JlZW4obHZsLnN0YXRpb25BKTtcbiAgICBjb25zdCBwb3NCID0gdGhpcy5ncmlkVG9TY3JlZW4obHZsLnN0YXRpb25CKTtcbiAgICBjb25zdCBzdGF0aW9uU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgoY2VsbFNpemUgKiAxLjY1KSAvIDI1NiwgMC4yMiwgMC41NSk7XG5cbiAgICB0aGlzLnN0YXRpb25BU3ByaXRlLnNldFBvc2l0aW9uKHBvc0EueCwgcG9zQS55KS5zZXRTY2FsZShzdGF0aW9uU2NhbGUpO1xuICAgIHRoaXMuc3RhdGlvbkJTcHJpdGUuc2V0UG9zaXRpb24ocG9zQi54LCBwb3NCLnkpLnNldFNjYWxlKHN0YXRpb25TY2FsZSk7XG5cbiAgICAvLyBGb3IgdmVydGljYWwgbGlmdCwga2VlcCBib3RoIHN0YXRpb25zIG9yaWVudGVkIG5lYXRseSBiZXNpZGUgdGhlIHNoYWZ0XG4gICAgaWYgKGx2bC5zbG9wZUNhdGVnb3J5ID09PSAndW5kZWZpbmVkJykge1xuICAgICAgdGhpcy5zdGF0aW9uQVNwcml0ZS5zZXRPcmlnaW4oMC44NSwgMC42NSkuc2V0RmxpcFgoZmFsc2UpO1xuICAgICAgdGhpcy5zdGF0aW9uQlNwcml0ZS5zZXRPcmlnaW4oMC44NSwgMC42NSkuc2V0RmxpcFgoZmFsc2UpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRpb25BU3ByaXRlLnNldE9yaWdpbigwLjc4LCAwLjYpLnNldEZsaXBYKGZhbHNlKTtcbiAgICAgIHRoaXMuc3RhdGlvbkJTcHJpdGUuc2V0T3JpZ2luKDAuMjIsIDAuNikuc2V0RmxpcFgodHJ1ZSk7XG4gICAgfVxuXG4gICAgY29uc3QgZW5nU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgoY2VsbFNpemUgKiAxLjE1KSAvIDI1NiwgMC4xNiwgMC4zNik7XG4gICAgdGhpcy5lbmdpbmVlclNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHBvc0EueCAtIGNlbGxTaXplICogMC43MiwgcG9zQS55ICsgY2VsbFNpemUgKiAwLjIyKVxuICAgICAgLnNldFNjYWxlKGVuZ1NjYWxlKTtcblxuICAgIGNvbnN0IGdvbmRvbGFTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChjZWxsU2l6ZSAqIDEuMzUpIC8gMjU2LCAwLjE4LCAwLjQyKTtcbiAgICB0aGlzLmdvbmRvbGFTcHJpdGUuc2V0U2NhbGUoZ29uZG9sYVNjYWxlKTtcblxuICAgIC8vIFN0YXRpb24gY29vcmRpbmF0ZSBiYWRnZXNcbiAgICBpZiAodGhpcy5zdGF0aW9uTGFiZWxzWzBdICYmIHRoaXMuc3RhdGlvbkxhYmVsc1sxXSkge1xuICAgICAgdGhpcy5zdGF0aW9uTGFiZWxzWzBdXG4gICAgICAgIC5zZXRUZXh0KGBBICgke2x2bC5zdGF0aW9uQS54fSwgJHtsdmwuc3RhdGlvbkEueX0pYClcbiAgICAgICAgLnNldFBvc2l0aW9uKHBvc0EueCwgcG9zQS55IC0gY2VsbFNpemUgKiAwLjgyKTtcbiAgICAgIHRoaXMuc3RhdGlvbkxhYmVsc1sxXVxuICAgICAgICAuc2V0VGV4dChgQiAoJHtsdmwuc3RhdGlvbkIueH0sICR7bHZsLnN0YXRpb25CLnl9KWApXG4gICAgICAgIC5zZXRQb3NpdGlvbihwb3NCLngsIHBvc0IueSAtIGNlbGxTaXplICogMC44Mik7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVHb25kb2xhVHJhbnNmb3JtKCk7XG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ3JpZFRvU2NyZWVuKHA6IEdyaWRQb2ludCk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMubGF5b3V0Lm9yaWdpblggKyBwLnggKiB0aGlzLmxheW91dC5jZWxsU2l6ZSxcbiAgICAgIHk6IHRoaXMubGF5b3V0Lm9yaWdpblkgLSBwLnkgKiB0aGlzLmxheW91dC5jZWxsU2l6ZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub05lYXJlc3RHcmlkKHN4OiBudW1iZXIsIHN5OiBudW1iZXIsIG1heERpc3RGYWN0b3IgPSAwLjQ4KTogR3JpZFBvaW50IHwgbnVsbCB7XG4gICAgY29uc3QgZ3ggPSBNYXRoLnJvdW5kKChzeCAtIHRoaXMubGF5b3V0Lm9yaWdpblgpIC8gdGhpcy5sYXlvdXQuY2VsbFNpemUpO1xuICAgIGNvbnN0IGd5ID0gTWF0aC5yb3VuZCgodGhpcy5sYXlvdXQub3JpZ2luWSAtIHN5KSAvIHRoaXMubGF5b3V0LmNlbGxTaXplKTtcbiAgICBpZiAoZ3ggPCAwIHx8IGd4ID4gR1JJRF9DT0xTIHx8IGd5IDwgMCB8fCBneSA+IEdSSURfUk9XUykgcmV0dXJuIG51bGw7XG4gICAgY29uc3Qgc25hcHBlZCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHsgeDogZ3gsIHk6IGd5IH0pO1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KHN4IC0gc25hcHBlZC54LCBzeSAtIHNuYXBwZWQueSk7XG4gICAgaWYgKGRpc3QgPiB0aGlzLmxheW91dC5jZWxsU2l6ZSAqIG1heERpc3RGYWN0b3IpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IHg6IGd4LCB5OiBneSB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzbmFwQXhpc1RhcmdldChzdGFydDogR3JpZFBvaW50LCBzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogR3JpZFBvaW50IHtcbiAgICBjb25zdCByYXdHeCA9IChzeCAtIHRoaXMubGF5b3V0Lm9yaWdpblgpIC8gdGhpcy5sYXlvdXQuY2VsbFNpemU7XG4gICAgY29uc3QgcmF3R3kgPSAodGhpcy5sYXlvdXQub3JpZ2luWSAtIHN5KSAvIHRoaXMubGF5b3V0LmNlbGxTaXplO1xuICAgIGNvbnN0IGR4ID0gcmF3R3ggLSBzdGFydC54O1xuICAgIGNvbnN0IGR5ID0gcmF3R3kgLSBzdGFydC55O1xuICAgIGlmIChNYXRoLmFicyhkeCkgPj0gTWF0aC5hYnMoZHkpKSB7XG4gICAgICBjb25zdCB0eCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQocmF3R3gpLCAwLCBHUklEX0NPTFMpO1xuICAgICAgcmV0dXJuIHsgeDogdHgsIHk6IHN0YXJ0LnkgfTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgdHkgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKHJhd0d5KSwgMCwgR1JJRF9ST1dTKTtcbiAgICAgIHJldHVybiB7IHg6IHN0YXJ0LngsIHk6IHR5IH07XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXQoKTogdm9pZCB7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKHRoaXMuZ29uZG9sYVN0YXRlID09PSAncnVubmluZycpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmdvbmRvbGFTdGF0ZSA9PT0gJ2RlcmFpbGVkJykge1xuICAgICAgICB0aGlzLnJlc2V0R29uZG9sYVRvSWRsZSgpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnNvdW5kQ3RybC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5wb2ludGVyRG93blBvcyA9IHsgeDogcHRyLngsIHk6IHB0ci55IH07XG5cbiAgICAgIGNvbnN0IG5vZGUgPSB0aGlzLnNjcmVlblRvTmVhcmVzdEdyaWQocHRyLngsIHB0ci55LCAwLjQ2KTtcbiAgICAgIGlmIChub2RlKSB7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0Tm9kZSA9IG5vZGU7XG4gICAgICAgIHRoaXMuZHJhZ0N1cnJlbnROb2RlID0gbm9kZTtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5yZWRyYXdQcmV2aWV3KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDaGVjayBpZiBwbGF5ZXIgdGFwcGVkIHRoZSBtaWRkbGUgb2YgYW4gZXhpc3RpbmcgYmVhbSB0byByZW1vdmUgaXRcbiAgICAgICAgY29uc3QgaGl0SWR4ID0gdGhpcy5maW5kQmVhbUF0U2NyZWVuKHB0ci54LCBwdHIueSk7XG4gICAgICAgIGlmIChoaXRJZHggPj0gMCkge1xuICAgICAgICAgIHRoaXMucmVtb3ZlQmVhbUF0SW5kZXgoaGl0SWR4KTtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IG51bGw7XG4gICAgICAgICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IG51bGw7XG4gICAgICAgICAgdGhpcy5yZWRyYXdQcmV2aWV3KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMuaG92ZXJOb2RlID0gdGhpcy5zY3JlZW5Ub05lYXJlc3RHcmlkKHB0ci54LCBwdHIueSwgMC40NSk7XG4gICAgICBpZiAodGhpcy5pc0RyYWdnaW5nICYmIHRoaXMuZHJhZ1N0YXJ0Tm9kZSkge1xuICAgICAgICB0aGlzLmRyYWdDdXJyZW50Tm9kZSA9IHRoaXMuc25hcEF4aXNUYXJnZXQodGhpcy5kcmFnU3RhcnROb2RlLCBwdHIueCwgcHRyLnkpO1xuICAgICAgfVxuICAgICAgdGhpcy5yZWRyYXdQcmV2aWV3KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmcgfHwgIXRoaXMuZHJhZ1N0YXJ0Tm9kZSkge1xuICAgICAgICB0aGlzLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBzdGFydCA9IHRoaXMuZHJhZ1N0YXJ0Tm9kZTtcbiAgICAgIGNvbnN0IGVuZCA9IHRoaXMuc25hcEF4aXNUYXJnZXQoc3RhcnQsIHB0ci54LCBwdHIueSk7XG4gICAgICBjb25zdCBtb3ZlZERpc3QgPSB0aGlzLnBvaW50ZXJEb3duUG9zXG4gICAgICAgID8gTWF0aC5oeXBvdChwdHIueCAtIHRoaXMucG9pbnRlckRvd25Qb3MueCwgcHRyLnkgLSB0aGlzLnBvaW50ZXJEb3duUG9zLnkpXG4gICAgICAgIDogMDtcblxuICAgICAgdGhpcy5pc0RyYWdnaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYWdTdGFydE5vZGUgPSBudWxsO1xuICAgICAgdGhpcy5kcmFnQ3VycmVudE5vZGUgPSBudWxsO1xuXG4gICAgICBpZiAobW92ZWREaXN0ID4gdGhpcy5sYXlvdXQuY2VsbFNpemUgKiAwLjM1ICYmIChzdGFydC54ICE9PSBlbmQueCB8fCBzdGFydC55ICE9PSBlbmQueSkpIHtcbiAgICAgICAgLy8gQ29tcGxldGVkIGEgZHJhZyBiZWFtIHBsYWNlbWVudFxuICAgICAgICB0aGlzLnBsYWNlQmVhbShzdGFydC54LCBzdGFydC55LCBlbmQueCwgZW5kLnkpO1xuICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IG51bGw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBUcmVhdCBhcyBhIHRhcCBvbiBgc3RhcnRgXG4gICAgICAgIGlmICh0aGlzLnNlbGVjdGVkTm9kZSkge1xuICAgICAgICAgIGNvbnN0IHByZXYgPSB0aGlzLnNlbGVjdGVkTm9kZTtcbiAgICAgICAgICBpZiAocHJldi54ID09PSBzdGFydC54ICYmIHByZXYueSA9PT0gc3RhcnQueSkge1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGUgPSBudWxsO1xuICAgICAgICAgIH0gZWxzZSBpZiAocHJldi54ID09PSBzdGFydC54IHx8IHByZXYueSA9PT0gc3RhcnQueSkge1xuICAgICAgICAgICAgdGhpcy5wbGFjZUJlYW0ocHJldi54LCBwcmV2LnksIHN0YXJ0LngsIHN0YXJ0LnkpO1xuICAgICAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGUgPSBudWxsO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IHN0YXJ0O1xuICAgICAgICAgICAgdGhpcy5zb3VuZEN0cmwucGxheUNsaWNrKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIElmIHRhcHBpbmcgZGlyZWN0bHkgb24gYSBiZWFtIGVuZHBvaW50LCBzZWxlY3Qgbm9kZSBmb3IgdHdvLXRhcCBwbGFjZW1lbnRcbiAgICAgICAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IHN0YXJ0O1xuICAgICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlDbGljaygpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVkcmF3UHJldmlldygpO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24nLCAoZXY6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIGlmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5sYXVuY2hHb25kb2xhKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlaJykge1xuICAgICAgICB0aGlzLnVuZG9CZWFtKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmNvZGUgPT09ICdLZXlDJykge1xuICAgICAgICB0aGlzLmNsZWFyQmVhbXMoKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RlZE5vZGUgPSBudWxsO1xuICAgICAgICB0aGlzLmhpZGVNb2RhbCgnbW9kYWwtbGV2ZWxzJyk7XG4gICAgICAgIHRoaXMucmVkcmF3UHJldmlldygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRG9tQ29udHJvbHMoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZG9tQm91bmQpIHJldHVybjtcbiAgICB0aGlzLmRvbUJvdW5kID0gdHJ1ZTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXVuZG8nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnVuZG9CZWFtKCkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXInKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsZWFyQmVhbXMoKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sYXVuY2gnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmxhdW5jaEdvbmRvbGEoKSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLnNvdW5kQ3RybC50b2dnbGVNdXRlKCk7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKTtcbiAgICAgIGlmIChidG4pIGJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTRlggT24nO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sZXZlbHMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMucmVuZGVyTGV2ZWxTZWxlY3RMaXN0KCk7XG4gICAgICB0aGlzLnNob3dNb2RhbCgnbW9kYWwtbGV2ZWxzJyk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLWxldmVscycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5oaWRlTW9kYWwoJ21vZGFsLWxldmVscycpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXBsYXknKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMubG9hZExldmVsKHRoaXMubGV2ZWxJbmRleCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpY2soKTtcbiAgICAgIGNvbnN0IG5leHRJZHggPSAodGhpcy5sZXZlbEluZGV4ICsgMSkgJSBMRVZFTFMubGVuZ3RoO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwobmV4dElkeCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckxldmVsU2VsZWN0TGlzdCgpOiB2b2lkIHtcbiAgICBjb25zdCBncmlkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xldmVsLWdyaWQnKTtcbiAgICBpZiAoIWdyaWQpIHJldHVybjtcbiAgICBncmlkLmlubmVySFRNTCA9ICcnO1xuICAgIExFVkVMUy5mb3JFYWNoKChsdmwsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgZG9uZSA9IHRoaXMuc2F2ZURhdGEuY29tcGxldGVkTGV2ZWxzLmluY2x1ZGVzKGx2bC5pZCk7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi5jbGFzc05hbWUgPSBgbGV2ZWwtaXRlbSR7aWR4ID09PSB0aGlzLmxldmVsSW5kZXggPyAnIGN1cnJlbnQnIDogJyd9YDtcbiAgICAgIGJ0bi5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1pdGVtLXRvcFwiPlxuICAgICAgICAgIDxzcGFuPiR7bHZsLmlkfS4gJHtsdmwubmFtZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZXZlbC1pdGVtLXNsb3BlXCI+JHtsdmwuc2xvcGVEaXNwbGF5fTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJsZXZlbC1pdGVtLW1ldGFcIj4ke2x2bC5zdWJ0aXRsZX0gJHtkb25lID8gJ1x1MjAyMiBcdTI3MTMgQ2xlYXJlZCcgOiAnJ308L2Rpdj5cbiAgICAgIGA7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmxvYWRMZXZlbChpZHgpO1xuICAgICAgfSk7XG4gICAgICBncmlkLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxhY2VCZWFtKHgxOiBudW1iZXIsIHkxOiBudW1iZXIsIHgyOiBudW1iZXIsIHkyOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBpZiAoeDEgPT09IHgyICYmIHkxID09PSB5MikgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh4MSAhPT0geDIgJiYgeTEgIT09IHkyKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKFxuICAgICAgeDEgPCAwIHx8IHgxID4gR1JJRF9DT0xTIHx8IHgyIDwgMCB8fCB4MiA+IEdSSURfQ09MUyB8fFxuICAgICAgeTEgPCAwIHx8IHkxID4gR1JJRF9ST1dTIHx8IHkyIDwgMCB8fCB5MiA+IEdSSURfUk9XU1xuICAgICkge1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIGNvbnN0IGtpbmQ6ICdydW4nIHwgJ3Jpc2UnID0geTEgPT09IHkyID8gJ3J1bicgOiAncmlzZSc7XG4gICAgY29uc3QgbngxID0gTWF0aC5taW4oeDEsIHgyKTtcbiAgICBjb25zdCBueTEgPSBNYXRoLm1pbih5MSwgeTIpO1xuICAgIGNvbnN0IG54MiA9IE1hdGgubWF4KHgxLCB4Mik7XG4gICAgY29uc3QgbnkyID0gTWF0aC5tYXgoeTEsIHkyKTtcblxuICAgIC8vIEF2b2lkIGV4YWN0IGR1cGxpY2F0ZXNcbiAgICBjb25zdCBkdXBsaWNhdGUgPSB0aGlzLmJlYW1zLnNvbWUoXG4gICAgICAoYikgPT4gYi54MSA9PT0gbngxICYmIGIueTEgPT09IG55MSAmJiBiLngyID09PSBueDIgJiYgYi55MiA9PT0gbnkyXG4gICAgKTtcbiAgICBpZiAoZHVwbGljYXRlKSByZXR1cm4gZmFsc2U7XG5cbiAgICB0aGlzLmJlYW1zLnB1c2goe1xuICAgICAgaWQ6IHRoaXMubmV4dEJlYW1JZCsrLFxuICAgICAgeDE6IG54MSxcbiAgICAgIHkxOiBueTEsXG4gICAgICB4MjogbngyLFxuICAgICAgeTI6IG55MixcbiAgICAgIGtpbmQsXG4gICAgfSk7XG5cbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xhbmsoKTtcbiAgICBjb25zdCBtaWQgPSB0aGlzLmdyaWRUb1NjcmVlbih7IHg6IChueDEgKyBueDIpIC8gMiwgeTogKG55MSArIG55MikgLyAyIH0pO1xuICAgIHRoaXMuc3Bhd25TcGFya3MobWlkLngsIG1pZC55LCBraW5kID09PSAncnVuJyA/IDB4MzhiZGY4IDogMHhmYmJmMjQsIDgpO1xuXG4gICAgdGhpcy5ldmFsdWF0aW9uID0gZXZhbHVhdGVTdHJ1Y3R1cmUodGhpcy5iZWFtcywgdGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgZmluZEJlYW1BdFNjcmVlbihzeDogbnVtYmVyLCBzeTogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB0aHJlc2hvbGQgPSBNYXRoLm1heCgxMiwgdGhpcy5sYXlvdXQuY2VsbFNpemUgKiAwLjI0KTtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5iZWFtcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYmVhbXNbaV07XG4gICAgICBjb25zdCBwMSA9IHRoaXMuZ3JpZFRvU2NyZWVuKHsgeDogYi54MSwgeTogYi55MSB9KTtcbiAgICAgIGNvbnN0IHAyID0gdGhpcy5ncmlkVG9TY3JlZW4oeyB4OiBiLngyLCB5OiBiLnkyIH0pO1xuICAgICAgY29uc3QgZCA9IHRoaXMucG9pbnRUb1NlZ21lbnREaXN0KHN4LCBzeSwgcDEueCwgcDEueSwgcDIueCwgcDIueSk7XG4gICAgICBpZiAoZCA8PSB0aHJlc2hvbGQpIHJldHVybiBpO1xuICAgIH1cbiAgICByZXR1cm4gLTE7XG4gIH1cblxuICBwcml2YXRlIHBvaW50VG9TZWdtZW50RGlzdChcbiAgICBweDogbnVtYmVyLFxuICAgIHB5OiBudW1iZXIsXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlclxuICApOiBudW1iZXIge1xuICAgIGNvbnN0IGR4ID0geDIgLSB4MTtcbiAgICBjb25zdCBkeSA9IHkyIC0geTE7XG4gICAgY29uc3QgbGVuU3EgPSBkeCAqIGR4ICsgZHkgKiBkeTtcbiAgICBpZiAobGVuU3EgPT09IDApIHJldHVybiBNYXRoLmh5cG90KHB4IC0geDEsIHB5IC0geTEpO1xuICAgIGNvbnN0IHQgPSBQaGFzZXIuTWF0aC5DbGFtcCgoKHB4IC0geDEpICogZHggKyAocHkgLSB5MSkgKiBkeSkgLyBsZW5TcSwgMCwgMSk7XG4gICAgcmV0dXJuIE1hdGguaHlwb3QocHggLSAoeDEgKyB0ICogZHgpLCBweSAtICh5MSArIHQgKiBkeSkpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVCZWFtQXRJbmRleChpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmIChpZHggPCAwIHx8IGlkeCA+PSB0aGlzLmJlYW1zLmxlbmd0aCkgcmV0dXJuO1xuICAgIHRoaXMuYmVhbXMuc3BsaWNlKGlkeCwgMSk7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheVJlbW92ZSgpO1xuICAgIHRoaXMuZXZhbHVhdGlvbiA9IGV2YWx1YXRlU3RydWN0dXJlKHRoaXMuYmVhbXMsIHRoaXMuY3VycmVudExldmVsKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1bmRvQmVhbSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nb25kb2xhU3RhdGUgPT09ICdydW5uaW5nJyB8fCB0aGlzLmJlYW1zLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmdvbmRvbGFTdGF0ZSA9PT0gJ2RlcmFpbGVkJykgdGhpcy5yZXNldEdvbmRvbGFUb0lkbGUoKTtcbiAgICB0aGlzLmJlYW1zLnBvcCgpO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbnVsbDtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5UmVtb3ZlKCk7XG4gICAgdGhpcy5ldmFsdWF0aW9uID0gZXZhbHVhdGVTdHJ1Y3R1cmUodGhpcy5iZWFtcywgdGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJCZWFtcygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5nb25kb2xhU3RhdGUgPT09ICdydW5uaW5nJykgcmV0dXJuO1xuICAgIHRoaXMucmVzZXRHb25kb2xhVG9JZGxlKCk7XG4gICAgdGhpcy5iZWFtcyA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWROb2RlID0gbnVsbDtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5UmVtb3ZlKCk7XG4gICAgdGhpcy5ldmFsdWF0aW9uID0gZXZhbHVhdGVTdHJ1Y3R1cmUodGhpcy5iZWFtcywgdGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMuaGlkZUJhbm5lcigpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgdGhpcy5zeW5jV2luZG93U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBsYXVuY2hHb25kb2xhKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBpZiAodGhpcy5nb25kb2xhU3RhdGUgPT09ICdydW5uaW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy5zb3VuZEN0cmwudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNlbGVjdGVkTm9kZSA9IG51bGw7XG4gICAgdGhpcy5ldmFsdWF0aW9uID0gZXZhbHVhdGVTdHJ1Y3R1cmUodGhpcy5iZWFtcywgdGhpcy5jdXJyZW50TGV2ZWwpO1xuICAgIHRoaXMudmVyaWZpZWRJZHMuY2xlYXIoKTtcbiAgICB0aGlzLmdvbmRvbGFTdGF0ZSA9ICdydW5uaW5nJztcbiAgICB0aGlzLmdvbmRvbGFUID0gMDtcbiAgICB0aGlzLmRlcmFpbFJlc2V0VGltZXIgPSAwO1xuICAgIHRoaXMuZ29uZG9sYVNwcml0ZS5zZXRSb3RhdGlvbigwKTtcblxuICAgIGlmICghdGhpcy5ldmFsdWF0aW9uLnBhc3NlZCAmJiB0aGlzLmV2YWx1YXRpb24uZmF1bHRzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZGVyYWlsVGFyZ2V0VCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZXZhbHVhdGlvbi5mYXVsdHNbMF0uY2FibGVULCAwLjE2LCAwLjg4KTtcbiAgICAgIHRoaXMuZGVyYWlsTWVzc2FnZSA9IHRoaXMuZXZhbHVhdGlvbi5mYXVsdHNbMF0ubWVzc2FnZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5kZXJhaWxUYXJnZXRUID0gMS4xO1xuICAgICAgdGhpcy5kZXJhaWxNZXNzYWdlID0gJyc7XG4gICAgfVxuXG4gICAgdGhpcy5zb3VuZEN0cmwucGxheUh1bSgpO1xuICAgIHRoaXMuc2hvd0Jhbm5lcignR29uZG9sYSBkZXBhcnRpbmcgU3RhdGlvbiBBIFx1MjAxNCBjaGVja2luZyBzdXBwb3J0IHRyaWFuZ2xlcy4uLicsICdpbmZvJywgMjAwMCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnJlZHJhd1ByZXZpZXcoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldEdvbmRvbGFUb0lkbGUoKTogdm9pZCB7XG4gICAgdGhpcy5nb25kb2xhU3RhdGUgPSAnaWRsZSc7XG4gICAgdGhpcy5nb25kb2xhVCA9IDA7XG4gICAgdGhpcy5kZXJhaWxSZXNldFRpbWVyID0gMDtcbiAgICB0aGlzLmdvbmRvbGFTcHJpdGUuc2V0Um90YXRpb24oMCk7XG4gICAgdGhpcy51cGRhdGVHb25kb2xhVHJhbnNmb3JtKCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnB1bHNlVGltZSArPSBkdDtcblxuICAgIC8vIFRpdGxlIHNjcmVlbiBsaXZlIGdvbmRvbGEgY3J1aXNlXG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVEZW1vVCArPSBkdCAqIDAuMjIgKiB0aGlzLnRpdGxlRGVtb0RpcjtcbiAgICAgIGlmICh0aGlzLnRpdGxlRGVtb1QgPj0gMSkge1xuICAgICAgICB0aGlzLnRpdGxlRGVtb1QgPSAxO1xuICAgICAgICB0aGlzLnRpdGxlRGVtb0RpciA9IC0xO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnRpdGxlRGVtb1QgPD0gMCkge1xuICAgICAgICB0aGlzLnRpdGxlRGVtb1QgPSAwO1xuICAgICAgICB0aGlzLnRpdGxlRGVtb0RpciA9IDE7XG4gICAgICB9XG4gICAgICB0aGlzLmdvbmRvbGFUID0gdGhpcy50aXRsZURlbW9UO1xuICAgICAgdGhpcy5nb25kb2xhU3dheVRpbWUgKz0gZHQ7XG4gICAgICB0aGlzLnVwZGF0ZUdvbmRvbGFUcmFuc2Zvcm0oKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgZ29uZG9sYSB0cmF2ZWxcbiAgICBpZiAodGhpcy5nb25kb2xhU3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgdGhpcy5nb25kb2xhU3dheVRpbWUgKz0gZHQ7XG4gICAgICBjb25zdCBzcGVlZCA9IDAuMzg7IC8vIH4yLjZzIGZ1bGwgY2FibGUgY3Jvc3NpbmdcbiAgICAgIHRoaXMuZ29uZG9sYVQgPSBNYXRoLm1pbigxLCB0aGlzLmdvbmRvbGFUICsgZHQgKiBzcGVlZCk7XG4gICAgICB0aGlzLnVwZGF0ZUdvbmRvbGFUcmFuc2Zvcm0oKTtcbiAgICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG5cbiAgICAgIC8vIFRyaWdnZXIgdmVyaWZpZWQgY2hpbWVzIGFzIGdvbmRvbGEgcGFzc2VzIHZhbGlkIHRyaWFuZ2xlcy9zcGFuc1xuICAgICAgaWYgKHRoaXMuZXZhbHVhdGlvbikge1xuICAgICAgICBmb3IgKGNvbnN0IHRyaSBvZiB0aGlzLmV2YWx1YXRpb24udHJpYW5nbGVzKSB7XG4gICAgICAgICAgaWYgKHRyaS5pc1ZhbGlkICYmICF0aGlzLnZlcmlmaWVkSWRzLmhhcyh0cmkuaWQpICYmIHRoaXMuZ29uZG9sYVQgPj0gdHJpLmNhYmxlVCkge1xuICAgICAgICAgICAgdGhpcy52ZXJpZmllZElkcy5hZGQodHJpLmlkKTtcbiAgICAgICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlDaGltZSgxICsgdGhpcy52ZXJpZmllZElkcy5zaXplICogMC4xMik7XG4gICAgICAgICAgICBjb25zdCBtaWQgPSB0aGlzLmdyaWRUb1NjcmVlbih7XG4gICAgICAgICAgICAgIHg6ICh0cmkubGVmdFZlcnRleC54ICsgdHJpLnJpZ2h0VmVydGV4LngpIC8gMixcbiAgICAgICAgICAgICAgeTogKHRyaS5sZWZ0VmVydGV4LnkgKyB0cmkucmlnaHRWZXJ0ZXgueSkgLyAyLFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgICB0aGlzLnNwYXduU3BhcmtzKG1pZC54LCBtaWQueSwgMHgzNGQzOTksIDE4KTtcbiAgICAgICAgICAgIHRoaXMucmVkcmF3T3ZlcmxheXMoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLmV2YWx1YXRpb24uc3BhbnMpIHtcbiAgICAgICAgICBpZiAoc3AuaXNWYWxpZCAmJiAhdGhpcy52ZXJpZmllZElkcy5oYXMoc3AuaWQpICYmIHRoaXMuZ29uZG9sYVQgPj0gc3AuY2FibGVUKSB7XG4gICAgICAgICAgICB0aGlzLnZlcmlmaWVkSWRzLmFkZChzcC5pZCk7XG4gICAgICAgICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2hpbWUoMS4xKTtcbiAgICAgICAgICAgIGNvbnN0IG1pZCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHtcbiAgICAgICAgICAgICAgeDogKHNwLnN0YXJ0LnggKyBzcC5lbmQueCkgLyAyLFxuICAgICAgICAgICAgICB5OiAoc3Auc3RhcnQueSArIHNwLmVuZC55KSAvIDIsXG4gICAgICAgICAgICB9KTtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25TcGFya3MobWlkLngsIG1pZC55LCAweDM0ZDM5OSwgMTYpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBDaGVjayBkZXJhaWxtZW50XG4gICAgICBpZiAodGhpcy5ldmFsdWF0aW9uICYmICF0aGlzLmV2YWx1YXRpb24ucGFzc2VkICYmIHRoaXMuZ29uZG9sYVQgPj0gdGhpcy5kZXJhaWxUYXJnZXRUKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckRlcmFpbG1lbnQoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5nb25kb2xhVCA+PSAxKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlclZpY3RvcnkoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuZ29uZG9sYVN0YXRlID09PSAnZGVyYWlsZWQnKSB7XG4gICAgICB0aGlzLmRlcmFpbFJlc2V0VGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5kZXJhaWxSZXNldFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5yZXNldEdvbmRvbGFUb0lkbGUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgaWYgKHRoaXMucGFydGljbGVzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcbiAgICAgIGZvciAobGV0IGkgPSB0aGlzLnBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICAgIHAubGlmZSAtPSBkdDtcbiAgICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgICAgIGNvbnRpbnVlO1xuICAgICAgICB9XG4gICAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIHAudnkgKz0gMjYwICogZHQ7XG4gICAgICAgIGNvbnN0IGFscGhhID0gUGhhc2VyLk1hdGguQ2xhbXAocC5saWZlIC8gcC5tYXhMaWZlLCAwLCAxKTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocC5jb2xvciwgYWxwaGEpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGFscGhhKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckRlcmFpbG1lbnQoKTogdm9pZCB7XG4gICAgdGhpcy5nb25kb2xhU3RhdGUgPSAnZGVyYWlsZWQnO1xuICAgIHRoaXMuZGVyYWlsUmVzZXRUaW1lciA9IDIuNjtcbiAgICB0aGlzLmdvbmRvbGFTcHJpdGUuc2V0Um90YXRpb24oMC40NSk7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheURlcmFpbCgpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMDgpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMjUpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH1cbiAgICB0aGlzLnNwYXduU3BhcmtzKHRoaXMuZ29uZG9sYVNwcml0ZS54LCB0aGlzLmdvbmRvbGFTcHJpdGUueSArIDEyLCAweGY4NzE3MSwgMjQpO1xuICAgIHRoaXMuc2hvd0Jhbm5lcihgRGVyYWlsbWVudCEgJHt0aGlzLmRlcmFpbE1lc3NhZ2V9YCwgJ2Vycm9yJywgNDIwMCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyVmljdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLmdvbmRvbGFTdGF0ZSA9ICdhcnJpdmVkJztcbiAgICB0aGlzLmdvbmRvbGFUID0gMTtcbiAgICB0aGlzLmdvbmRvbGFTcHJpdGUuc2V0Um90YXRpb24oMCk7XG4gICAgdGhpcy51cGRhdGVHb25kb2xhVHJhbnNmb3JtKCk7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheVZpY3RvcnkoKTtcblxuICAgIGNvbnN0IHBvc0IgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLmN1cnJlbnRMZXZlbC5zdGF0aW9uQik7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhwb3NCLngsIHBvc0IueSAtIDIwLCAweGZiYmYyNCwgMjQpO1xuICAgIHRoaXMuc3Bhd25TcGFya3MocG9zQi54LCBwb3NCLnkgLSAyMCwgMHgzNGQzOTksIDI0KTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKHBvc0IueCwgcG9zQi55IC0gMjAsIDB4MzhiZGY4LCAxOCk7XG5cbiAgICAvLyBVcGRhdGUgc2NvcmUgJiBzYXZlIHByb2dyZXNzXG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgdGhpcy5zY29yZSArPSAyNTA7XG4gICAgaWYgKCF0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5pbmNsdWRlcyhsdmwuaWQpKSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmNvbXBsZXRlZExldmVscy5wdXNoKGx2bC5pZCk7XG4gICAgfVxuICAgIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuc2F2ZURhdGEuY3VycmVudExldmVsSW5kZXggPSAodGhpcy5sZXZlbEluZGV4ICsgMSkgJSBMRVZFTFMubGVuZ3RoO1xuICAgIHZvaWQgc2F2ZVByb2dyZXNzKHRoaXMuc2F2ZURhdGEpO1xuXG4gICAgdGhpcy5zaG93QmFubmVyKHRoaXMuZXZhbHVhdGlvbj8uc3VtbWFyeVJlYXNvbiB8fCAnU3RhdGlvbiBSZWFjaGVkIScsICdzdWNjZXNzJywgMzIwMCk7XG5cbiAgICAvLyBQb3B1bGF0ZSBMZXZlbCBDb21wbGV0ZSBNb2RhbFxuICAgIGNvbnN0IHRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtdGl0bGUnKTtcbiAgICBjb25zdCBkZXNjRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtZGVzYycpO1xuICAgIGNvbnN0IHByb29mRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtcHJvb2YnKTtcbiAgICBjb25zdCBuZXh0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0Jyk7XG5cbiAgICBjb25zdCBpc0xhc3QgPSB0aGlzLmxldmVsSW5kZXggPT09IExFVkVMUy5sZW5ndGggLSAxO1xuICAgIGlmICh0aXRsZUVsKSB7XG4gICAgICB0aXRsZUVsLnRleHRDb250ZW50ID0gaXNMYXN0ID8gJ0FsbCBBbHBpbmUgTGluZXMgQ2VydGlmaWVkIScgOiBgU3RhdGlvbiBCIFJlYWNoZWQhYDtcbiAgICB9XG4gICAgaWYgKGRlc2NFbCkge1xuICAgICAgZGVzY0VsLnRleHRDb250ZW50ID0gYCR7bHZsLm5hbWV9IFx1MjAxNCAke3RoaXMuZXZhbHVhdGlvbj8uc3VtbWFyeVJlYXNvbiA/PyAnJ31gO1xuICAgIH1cbiAgICBpZiAocHJvb2ZFbCkge1xuICAgICAgcHJvb2ZFbC50ZXh0Q29udGVudCA9IGx2bC5wcm9vZlRha2Vhd2F5O1xuICAgIH1cbiAgICBpZiAobmV4dEJ0bikge1xuICAgICAgbmV4dEJ0bi50ZXh0Q29udGVudCA9IGlzTGFzdCA/ICdQbGF5IEZyb20gTGV2ZWwgMScgOiAnTmV4dCBNb3VudGFpbiBMaW5lJztcbiAgICB9XG5cbiAgICB0aGlzLnNob3dNb2RhbCgnbW9kYWwtY29tcGxldGUnKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMuc3luY1dpbmRvd1N0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUdvbmRvbGFUcmFuc2Zvcm0oKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG4gICAgY29uc3QgcEEgPSB0aGlzLmdyaWRUb1NjcmVlbihsdmwuc3RhdGlvbkEpO1xuICAgIGNvbnN0IHBCID0gdGhpcy5ncmlkVG9TY3JlZW4obHZsLnN0YXRpb25CKTtcbiAgICBjb25zdCBneCA9IFBoYXNlci5NYXRoLkxpbmVhcihwQS54LCBwQi54LCB0aGlzLmdvbmRvbGFUKTtcbiAgICBjb25zdCBneSA9IFBoYXNlci5NYXRoLkxpbmVhcihwQS55LCBwQi55LCB0aGlzLmdvbmRvbGFUKTtcbiAgICB0aGlzLmdvbmRvbGFTcHJpdGUuc2V0UG9zaXRpb24oZ3gsIGd5KTtcblxuICAgIGlmICh0aGlzLmdvbmRvbGFTdGF0ZSA9PT0gJ3J1bm5pbmcnIHx8IHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHtcbiAgICAgIGNvbnN0IHN3YXkgPSBNYXRoLnNpbih0aGlzLmdvbmRvbGFTd2F5VGltZSAqIDUuMikgKiAwLjA1NTtcbiAgICAgIHRoaXMuZ29uZG9sYVNwcml0ZS5zZXRSb3RhdGlvbihzd2F5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZWVkID0gNTAgKyBNYXRoLnJhbmRvbSgpICogMTYwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNjAsXG4gICAgICAgIGxpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgbWF4TGlmZTogMC44LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd0FsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnJlZHJhd0dyaWRBbmRDYWJsZSgpO1xuICAgIHRoaXMucmVkcmF3T3ZlcmxheXMoKTtcbiAgICB0aGlzLnJlZHJhd0JlYW1zKCk7XG4gICAgdGhpcy5yZWRyYXdQcmV2aWV3KCk7XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd0dyaWRBbmRDYWJsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5ncmlkR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgb3JpZ2luWCwgb3JpZ2luWSwgY2VsbFNpemUsIGdyaWRXLCBncmlkSCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgdG9wWSA9IG9yaWdpblkgLSBncmlkSDtcblxuICAgIC8vIFRyYW5zbHVjZW50IGFscGluZSBibHVlcHJpbnQgYmFja2luZyBwYW5lbCBmb3IgaGlnaCBjb250cmFzdCBvdmVyIHNreS9tb3VudGFpbnNcbiAgICBnLmZpbGxTdHlsZSgweDBiMTkyYywgMC40Mik7XG4gICAgZy5maWxsUm91bmRlZFJlY3Qob3JpZ2luWCAtIDE2LCB0b3BZIC0gMTYsIGdyaWRXICsgMzIsIGdyaWRIICsgMzIsIDE0KTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4N2RkM2ZjLCAwLjMyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KG9yaWdpblggLSAxNiwgdG9wWSAtIDE2LCBncmlkVyArIDMyLCBncmlkSCArIDMyLCAxNCk7XG5cbiAgICAvLyBHcmlkIGxpbmVzXG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gR1JJRF9DT0xTOyB4KyspIHtcbiAgICAgIGNvbnN0IHN4ID0gb3JpZ2luWCArIHggKiBjZWxsU2l6ZTtcbiAgICAgIGNvbnN0IGlzQXhpcyA9IHggPT09IDA7XG4gICAgICBnLmxpbmVTdHlsZShpc0F4aXMgPyAyIDogMSwgaXNBeGlzID8gMHg5M2M1ZmQgOiAweGJhZTZmZCwgaXNBeGlzID8gMC42NSA6IDAuMik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHN4LCB0b3BZLCBzeCwgb3JpZ2luWSk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IEdSSURfUk9XUzsgeSsrKSB7XG4gICAgICBjb25zdCBzeSA9IG9yaWdpblkgLSB5ICogY2VsbFNpemU7XG4gICAgICBjb25zdCBpc0F4aXMgPSB5ID09PSAwO1xuICAgICAgZy5saW5lU3R5bGUoaXNBeGlzID8gMiA6IDEsIGlzQXhpcyA/IDB4OTNjNWZkIDogMHhiYWU2ZmQsIGlzQXhpcyA/IDAuNjUgOiAwLjIpO1xuICAgICAgZy5saW5lQmV0d2VlbihvcmlnaW5YLCBzeSwgb3JpZ2luWCArIGdyaWRXLCBzeSk7XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IENhYmxlIGJldHdlZW4gU3RhdGlvbiBBIGFuZCBTdGF0aW9uIEJcbiAgICBjb25zdCBsdmwgPSB0aGlzLmN1cnJlbnRMZXZlbDtcbiAgICBjb25zdCBwQSA9IHRoaXMuZ3JpZFRvU2NyZWVuKGx2bC5zdGF0aW9uQSk7XG4gICAgY29uc3QgcEIgPSB0aGlzLmdyaWRUb1NjcmVlbihsdmwuc3RhdGlvbkIpO1xuXG4gICAgLy8gT3V0ZXIgc3VidGxlIGdsb3dcbiAgICBnLmxpbmVTdHlsZSgxMCwgMHgzOGJkZjgsIDAuMTYpO1xuICAgIGcubGluZUJldHdlZW4ocEEueCwgcEEueSwgcEIueCwgcEIueSk7XG4gICAgLy8gTWFpbiBzdGVlbCBjYWJsZVxuICAgIGcubGluZVN0eWxlKDQsIDB4MWUyOTNiLCAwLjk1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHBBLngsIHBBLnksIHBCLngsIHBCLnkpO1xuICAgIC8vIFN1bmxpdCB0b3Agc2hlZW5cbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZTJlOGYwLCAwLjg1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHBBLngsIHBBLnkgLSAxLjUsIHBCLngsIHBCLnkgLSAxLjUpO1xuXG4gICAgLy8gR3JpZCBpbnRlcnNlY3Rpb24gZG90cywgd2l0aCBnb2xkZW4gYW5jaG9yIHJpbmdzIG9uIGludGVnZXIgY2FibGUgcG9pbnRzXG4gICAgZm9yIChsZXQgeCA9IDA7IHggPD0gR1JJRF9DT0xTOyB4KyspIHtcbiAgICAgIGZvciAobGV0IHkgPSAwOyB5IDw9IEdSSURfUk9XUzsgeSsrKSB7XG4gICAgICAgIGNvbnN0IHB0ID0gdGhpcy5ncmlkVG9TY3JlZW4oeyB4LCB5IH0pO1xuICAgICAgICBjb25zdCBvbkNhYmxlID0gaXNQb2ludE9uQ2FibGVTZWdtZW50KHsgeCwgeSB9LCBsdmwpO1xuICAgICAgICBpZiAob25DYWJsZSkge1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4ZmJiZjI0LCAwLjI4KTtcbiAgICAgICAgICBnLmZpbGxDaXJjbGUocHQueCwgcHQueSwgTWF0aC5tYXgoNywgY2VsbFNpemUgKiAwLjE2KSk7XG4gICAgICAgICAgZy5saW5lU3R5bGUoMiwgMHhmYmJmMjQsIDAuOTUpO1xuICAgICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHB0LngsIHB0LnksIE1hdGgubWF4KDUsIGNlbGxTaXplICogMC4xMikpO1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAxKTtcbiAgICAgICAgICBnLmZpbGxDaXJjbGUocHQueCwgcHQueSwgMi41KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBnLmZpbGxTdHlsZSgweGUwZjJmZSwgMC40Mik7XG4gICAgICAgICAgZy5maWxsQ2lyY2xlKHB0LngsIHB0LnksIDIuNCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd092ZXJsYXlzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLm92ZXJsYXlHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgLy8gQ2xlYXIgb2xkIHRyaWFuZ2xlIHRleHQgbGFiZWxzXG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMudHJpTGFiZWxzKSB7XG4gICAgICB0LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy50cmlMYWJlbHMgPSBbXTtcblxuICAgIGlmICghdGhpcy5ldmFsdWF0aW9uKSByZXR1cm47XG5cbiAgICBjb25zdCBjcyA9IHRoaXMubGF5b3V0LmNlbGxTaXplO1xuXG4gICAgZm9yIChjb25zdCB0cmkgb2YgdGhpcy5ldmFsdWF0aW9uLnRyaWFuZ2xlcykge1xuICAgICAgY29uc3QgcEMgPSB0aGlzLmdyaWRUb1NjcmVlbih0cmkuY29ybmVyKTtcbiAgICAgIGNvbnN0IHBIID0gdGhpcy5ncmlkVG9TY3JlZW4odHJpLmhvcml6RW5kKTtcbiAgICAgIGNvbnN0IHBWID0gdGhpcy5ncmlkVG9TY3JlZW4odHJpLnZlcnRFbmQpO1xuXG4gICAgICBjb25zdCBpc1ZlcmlmaWVkID0gdGhpcy52ZXJpZmllZElkcy5oYXModHJpLmlkKTtcbiAgICAgIGNvbnN0IGZpbGxDb2xvciA9IHRyaS5pc1ZhbGlkID8gKGlzVmVyaWZpZWQgPyAweDM0ZDM5OSA6IDB4MjJkM2VlKSA6IDB4Zjg3MTcxO1xuICAgICAgY29uc3QgZmlsbEFscGhhID0gaXNWZXJpZmllZCA/IDAuMzQgOiAwLjIyO1xuICAgICAgY29uc3Qgc3Ryb2tlQ29sb3IgPSB0cmkuaXNWYWxpZCA/IChpc1ZlcmlmaWVkID8gMHg2ZWU3YjcgOiAweDM4YmRmOCkgOiAweGZjYTVhNTtcblxuICAgICAgLy8gR2xvd2luZyB0cmlhbmdsZSBmaWxsXG4gICAgICBnLmZpbGxTdHlsZShmaWxsQ29sb3IsIGZpbGxBbHBoYSk7XG4gICAgICBnLmZpbGxUcmlhbmdsZShwQy54LCBwQy55LCBwSC54LCBwSC55LCBwVi54LCBwVi55KTtcblxuICAgICAgLy8gR2xvd2luZyBoeXBvdGVudXNlIGhpZ2hsaWdodFxuICAgICAgZy5saW5lU3R5bGUoMywgc3Ryb2tlQ29sb3IsIDAuOSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHBILngsIHBILnksIHBWLngsIHBWLnkpO1xuXG4gICAgICAvLyBSaWdodC1hbmdsZSBzcXVhcmUgc3ltYm9sIGF0IGNvcm5lciBDXG4gICAgICBjb25zdCBzcSA9IE1hdGgubWF4KDgsIE1hdGgubWluKDE0LCBjcyAqIDAuMjIpKTtcbiAgICAgIGNvbnN0IHN4ID0gcEgueCA+IHBDLnggPyAxIDogLTE7XG4gICAgICBjb25zdCBzeSA9IHBWLnkgPiBwQy55ID8gMSA6IC0xO1xuICAgICAgZy5saW5lU3R5bGUoMiwgc3Ryb2tlQ29sb3IsIDAuOTUpO1xuICAgICAgZy5saW5lQmV0d2VlbihwQy54ICsgc3ggKiBzcSwgcEMueSwgcEMueCArIHN4ICogc3EsIHBDLnkgKyBzeSAqIHNxKTtcbiAgICAgIGcubGluZUJldHdlZW4ocEMueCwgcEMueSArIHN5ICogc3EsIHBDLnggKyBzeCAqIHNxLCBwQy55ICsgc3kgKiBzcSk7XG5cbiAgICAgIC8vIFJhdGlvIHBpbGwgYXQgdHJpYW5nbGUgY2VudHJvaWRcbiAgICAgIGNvbnN0IGN4ID0gKHBDLnggKyBwSC54ICsgcFYueCkgLyAzO1xuICAgICAgY29uc3QgY3kgPSAocEMueSArIHBILnkgKyBwVi55KSAvIDM7XG4gICAgICBjb25zdCBzaW1wVGV4dCA9IGZvcm1hdFJhdGlvKHRyaS5zaW1wbGlmaWVkUmlzZSwgdHJpLnNpbXBsaWZpZWRSdW4pO1xuICAgICAgY29uc3QgcmF3VGV4dCA9IGAke3RyaS5yaXNlfS8ke3RyaS5ydW59YDtcbiAgICAgIGNvbnN0IGJhZGdlU3RyID1cbiAgICAgICAgcmF3VGV4dCA9PT0gc2ltcFRleHRcbiAgICAgICAgICA/IGAke3Jhd1RleHR9ICR7dHJpLmlzVmFsaWQgPyAnXHUyNzEzJyA6ICdcdTI3MTcnfWBcbiAgICAgICAgICA6IGAke3Jhd1RleHR9ID0gJHtzaW1wVGV4dH0gJHt0cmkuaXNWYWxpZCA/ICdcdTI3MTMnIDogJ1x1MjcxNyd9YDtcblxuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChjeCwgY3ksIGJhZGdlU3RyLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogY3MgPCA0MiA/ICcxMXB4JyA6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogdHJpLmlzVmFsaWQgPyAnI2VjZmRmNScgOiAnI2ZlZjJmMicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiB0cmkuaXNWYWxpZCA/ICdyZ2JhKDYsIDc4LCA1OSwgMC45KScgOiAncmdiYSgxMjcsIDI5LCAyOSwgMC45MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMyB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDExKTtcbiAgICAgIHRoaXMudHJpTGFiZWxzLnB1c2goYmFkZ2UpO1xuXG4gICAgICAvLyBSdW4gbGVnIGxhYmVsXG4gICAgICBjb25zdCBydW5NaWRYID0gKHBDLnggKyBwSC54KSAvIDI7XG4gICAgICBjb25zdCBydW5PZmZZID0gcFYueSA8IHBDLnkgPyAxNCA6IC0xNDtcbiAgICAgIGNvbnN0IHJ1bkxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KHJ1bk1pZFgsIHBDLnkgKyBydW5PZmZZLCBgcnVuICR7dHJpLnJ1bn1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnIzdkZDNmYycsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA4MTMyMicsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDExKTtcbiAgICAgIHRoaXMudHJpTGFiZWxzLnB1c2gocnVuTGJsKTtcblxuICAgICAgLy8gUmlzZSBsZWcgbGFiZWxcbiAgICAgIGNvbnN0IHJpc2VNaWRZID0gKHBDLnkgKyBwVi55KSAvIDI7XG4gICAgICBjb25zdCByaXNlT2ZmWCA9IHBILnggPCBwQy54ID8gMjYgOiAtMjY7XG4gICAgICBjb25zdCByaXNlTGJsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQocEMueCArIHJpc2VPZmZYLCByaXNlTWlkWSwgYHJpc2UgJHt0cmkucmlzZSA+IDAgPyAnKycgOiAnJ30ke3RyaS5yaXNlfWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmRlNjhhJyxcbiAgICAgICAgICBzdHJva2U6ICcjMDgxMzIyJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoMTEpO1xuICAgICAgdGhpcy50cmlMYWJlbHMucHVzaChyaXNlTGJsKTtcbiAgICB9XG5cbiAgICAvLyBaZXJvIC8gVW5kZWZpbmVkIHNwYW4gYmFkZ2VzXG4gICAgZm9yIChjb25zdCBzcCBvZiB0aGlzLmV2YWx1YXRpb24uc3BhbnMpIHtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5ncmlkVG9TY3JlZW4oc3Auc3RhcnQpO1xuICAgICAgY29uc3QgcDIgPSB0aGlzLmdyaWRUb1NjcmVlbihzcC5lbmQpO1xuICAgICAgY29uc3QgbXggPSAocDEueCArIHAyLngpIC8gMjtcbiAgICAgIGNvbnN0IG15ID0gKHAxLnkgKyBwMi55KSAvIDIgKyAoc3Aua2luZCA9PT0gJ3J1bicgPyAyNCA6IDApO1xuICAgICAgY29uc3Qgb3ggPSBzcC5raW5kID09PSAncmlzZScgPyA3NiA6IDA7XG5cbiAgICAgIGNvbnN0IGxhYmVsVGV4dCA9XG4gICAgICAgIHNwLmtpbmQgPT09ICdydW4nXG4gICAgICAgICAgPyBgMC8ke3NwLmxlbmd0aH0gPSAwICR7c3AuaXNWYWxpZCA/ICdcdTI3MTMnIDogJ1x1MjcxNyd9YFxuICAgICAgICAgIDogYCR7c3AubGVuZ3RofS8wID0gdW5kZWYuICR7c3AuaXNWYWxpZCA/ICdcdTI3MTMnIDogJ1x1MjcxNyd9YDtcblxuICAgICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChteCArIG94LCBteSwgbGFiZWxUZXh0LCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiBzcC5pc1ZhbGlkID8gJyNlY2ZkZjUnIDogJyNmZWYyZjInLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogc3AuaXNWYWxpZCA/ICdyZ2JhKDYsIDc4LCA1OSwgMC45KScgOiAncmdiYSgxMjcsIDI5LCAyOSwgMC45MiknLFxuICAgICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMyB9LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDExKTtcbiAgICAgIHRoaXMudHJpTGFiZWxzLnB1c2goYmFkZ2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3QmVhbXMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmVhbUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5iZWFtcykge1xuICAgICAgY29uc3QgcDEgPSB0aGlzLmdyaWRUb1NjcmVlbih7IHg6IGIueDEsIHk6IGIueTEgfSk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuZ3JpZFRvU2NyZWVuKHsgeDogYi54MiwgeTogYi55MiB9KTtcbiAgICAgIGNvbnN0IGlzUnVuID0gYi5raW5kID09PSAncnVuJztcbiAgICAgIGNvbnN0IG1haW5Db2xvciA9IGlzUnVuID8gMHgzOGJkZjggOiAweGZiYmYyNDtcbiAgICAgIGNvbnN0IGRhcmtDb2xvciA9IGlzUnVuID8gMHgwYzRhNmUgOiAweDc4MzUwZjtcbiAgICAgIGNvbnN0IHRoaWNrbmVzcyA9IE1hdGgubWF4KDcsIE1hdGgubWluKDExLCB0aGlzLmxheW91dC5jZWxsU2l6ZSAqIDAuMTgpKTtcblxuICAgICAgLy8gT3V0ZXIgZGFyayBzdGVlbCBzaGFkb3dcbiAgICAgIGcubGluZVN0eWxlKHRoaWNrbmVzcyArIDMsIDB4MDkxMzIyLCAwLjg1KTtcbiAgICAgIGcubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG5cbiAgICAgIC8vIENvcmUgc3RlZWwgdHJ1c3MgYmVhbVxuICAgICAgZy5saW5lU3R5bGUodGhpY2tuZXNzLCBkYXJrQ29sb3IsIDEpO1xuICAgICAgZy5saW5lQmV0d2VlbihwMS54LCBwMS55LCBwMi54LCBwMi55KTtcblxuICAgICAgLy8gSGlnaGxpZ2h0ZWQgc3RlZWwgcmFpbHMgJiBjcm9zcy10cnVzcyB0aWNrc1xuICAgICAgZy5saW5lU3R5bGUoMi4yLCBtYWluQ29sb3IsIDAuOTUpO1xuICAgICAgaWYgKGlzUnVuKSB7XG4gICAgICAgIGcubGluZUJldHdlZW4ocDEueCwgcDEueSAtIHRoaWNrbmVzcyAqIDAuMzYsIHAyLngsIHAyLnkgLSB0aGlja25lc3MgKiAwLjM2KTtcbiAgICAgICAgZy5saW5lQmV0d2VlbihwMS54LCBwMS55ICsgdGhpY2tuZXNzICogMC4zNiwgcDIueCwgcDIueSArIHRoaWNrbmVzcyAqIDAuMzYpO1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDIsIE1hdGgucm91bmQoTWF0aC5hYnMocDIueCAtIHAxLngpIC8gMTQpKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgY29uc3QgeGEgPSBQaGFzZXIuTWF0aC5MaW5lYXIocDEueCwgcDIueCwgaSAvIHN0ZXBzKTtcbiAgICAgICAgICBjb25zdCB4YiA9IFBoYXNlci5NYXRoLkxpbmVhcihwMS54LCBwMi54LCAoaSArIDEpIC8gc3RlcHMpO1xuICAgICAgICAgIGNvbnN0IHlhID0gaSAlIDIgPT09IDAgPyBwMS55IC0gdGhpY2tuZXNzICogMC4zNSA6IHAxLnkgKyB0aGlja25lc3MgKiAwLjM1O1xuICAgICAgICAgIGNvbnN0IHliID0gaSAlIDIgPT09IDAgPyBwMS55ICsgdGhpY2tuZXNzICogMC4zNSA6IHAxLnkgLSB0aGlja25lc3MgKiAwLjM1O1xuICAgICAgICAgIGcubGluZUJldHdlZW4oeGEsIHlhLCB4YiwgeWIpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHAxLnggLSB0aGlja25lc3MgKiAwLjM2LCBwMS55LCBwMi54IC0gdGhpY2tuZXNzICogMC4zNiwgcDIueSk7XG4gICAgICAgIGcubGluZUJldHdlZW4ocDEueCArIHRoaWNrbmVzcyAqIDAuMzYsIHAxLnksIHAyLnggKyB0aGlja25lc3MgKiAwLjM2LCBwMi55KTtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgyLCBNYXRoLnJvdW5kKE1hdGguYWJzKHAyLnkgLSBwMS55KSAvIDE0KSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGNvbnN0IHlhID0gUGhhc2VyLk1hdGguTGluZWFyKHAxLnksIHAyLnksIGkgLyBzdGVwcyk7XG4gICAgICAgICAgY29uc3QgeWIgPSBQaGFzZXIuTWF0aC5MaW5lYXIocDEueSwgcDIueSwgKGkgKyAxKSAvIHN0ZXBzKTtcbiAgICAgICAgICBjb25zdCB4YSA9IGkgJSAyID09PSAwID8gcDEueCAtIHRoaWNrbmVzcyAqIDAuMzUgOiBwMS54ICsgdGhpY2tuZXNzICogMC4zNTtcbiAgICAgICAgICBjb25zdCB4YiA9IGkgJSAyID09PSAwID8gcDEueCArIHRoaWNrbmVzcyAqIDAuMzUgOiBwMS54IC0gdGhpY2tuZXNzICogMC4zNTtcbiAgICAgICAgICBnLmxpbmVCZXR3ZWVuKHhhLCB5YSwgeGIsIHliKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBSaXZldGVkIGd1c3NldCBqb2ludHMgYXQgZW5kcG9pbnRzXG4gICAgICBnLmZpbGxTdHlsZSgweGY4ZmFmYywgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocDEueCwgcDEueSwgNC4yKTtcbiAgICAgIGcuZmlsbENpcmNsZShwMi54LCBwMi55LCA0LjIpO1xuICAgICAgZy5saW5lU3R5bGUoMS44LCBtYWluQ29sb3IsIDEpO1xuICAgICAgZy5zdHJva2VDaXJjbGUocDEueCwgcDEueSwgNS4yKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAyLngsIHAyLnksIDUuMik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdQcmV2aWV3KCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnByZXZpZXdHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIHRoaXMucHJldmlld0xhYmVsLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLmdvbmRvbGFTdGF0ZSA9PT0gJ3J1bm5pbmcnKSByZXR1cm47XG5cbiAgICAvLyBIb3ZlciBub2RlIHJpbmdcbiAgICBpZiAodGhpcy5ob3Zlck5vZGUpIHtcbiAgICAgIGNvbnN0IGhwID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5ob3Zlck5vZGUpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHhlMGYyZmUsIDAuNzUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUoaHAueCwgaHAueSwgOCk7XG4gICAgfVxuXG4gICAgLy8gU2VsZWN0ZWQgbm9kZSBmb3IgdHdvLXRhcCBidWlsZGluZ1xuICAgIGlmICh0aGlzLnNlbGVjdGVkTm9kZSkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmdyaWRUb1NjcmVlbih0aGlzLnNlbGVjdGVkTm9kZSk7XG4gICAgICBnLmxpbmVTdHlsZSgzLCAweDM4YmRmOCwgMC45NSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShzcC54LCBzcC55LCAxMSk7XG4gICAgICBnLmZpbGxTdHlsZSgweDM4YmRmOCwgMC4zNSk7XG4gICAgICBnLmZpbGxDaXJjbGUoc3AueCwgc3AueSwgMTEpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBkcmFnIHByZXZpZXdcbiAgICBpZiAodGhpcy5pc0RyYWdnaW5nICYmIHRoaXMuZHJhZ1N0YXJ0Tm9kZSAmJiB0aGlzLmRyYWdDdXJyZW50Tm9kZSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuZHJhZ1N0YXJ0Tm9kZTtcbiAgICAgIGNvbnN0IGUgPSB0aGlzLmRyYWdDdXJyZW50Tm9kZTtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5ncmlkVG9TY3JlZW4ocyk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuZ3JpZFRvU2NyZWVuKGUpO1xuXG4gICAgICBpZiAocy54ICE9PSBlLnggfHwgcy55ICE9PSBlLnkpIHtcbiAgICAgICAgY29uc3QgaXNSdW4gPSBzLnkgPT09IGUueTtcbiAgICAgICAgY29uc3QgbGVuID0gaXNSdW4gPyBNYXRoLmFicyhlLnggLSBzLngpIDogTWF0aC5hYnMoZS55IC0gcy55KTtcbiAgICAgICAgY29uc3QgY29sID0gaXNSdW4gPyAweDM4YmRmOCA6IDB4ZmJiZjI0O1xuXG4gICAgICAgIGcubGluZVN0eWxlKDgsIGNvbCwgMC40NSk7XG4gICAgICAgIGcubGluZUJldHdlZW4ocDEueCwgcDEueSwgcDIueCwgcDIueSk7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIDB4ZmZmZmZmLCAwLjkpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHAxLngsIHAxLnksIHAyLngsIHAyLnkpO1xuXG4gICAgICAgIGcuZmlsbFN0eWxlKGNvbCwgMC45NSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShwMS54LCBwMS55LCA2KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHAyLngsIHAyLnksIDYpO1xuXG4gICAgICAgIHRoaXMucHJldmlld0xhYmVsXG4gICAgICAgICAgLnNldFRleHQoaXNSdW4gPyBgcnVuID0gJHtsZW59YCA6IGByaXNlID0gJHtsZW59YClcbiAgICAgICAgICAuc2V0UG9zaXRpb24oKHAxLnggKyBwMi54KSAvIDIsIChwMS55ICsgcDIueSkgLyAyIC0gMjApXG4gICAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnLmxpbmVTdHlsZSgzLCAweGZiYmYyNCwgMC45NSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAxLngsIHAxLnksIDEwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNob3dCYW5uZXIobXNnOiBzdHJpbmcsIGtpbmQ6ICdlcnJvcicgfCAnc3VjY2VzcycgfCAnaW5mbycsIGR1cmF0aW9uTXMgPSAzMDAwKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stYmFubmVyJyk7XG4gICAgaWYgKCFlbCkgcmV0dXJuO1xuICAgIGVsLnRleHRDb250ZW50ID0gbXNnO1xuICAgIGVsLmNsYXNzTmFtZSA9IGB2aXNpYmxlICR7a2luZH1gO1xuICAgIGlmICh0aGlzLmJhbm5lclRpbWVvdXQgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5iYW5uZXJUaW1lb3V0KTtcbiAgICB9XG4gICAgdGhpcy5iYW5uZXJUaW1lb3V0ID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5oaWRlQmFubmVyKCk7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwcml2YXRlIGhpZGVCYW5uZXIoKTogdm9pZCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stYmFubmVyJyk7XG4gICAgaWYgKCFlbCkgcmV0dXJuO1xuICAgIGVsLmNsYXNzTmFtZSA9ICcnO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93TW9kYWwoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKT8uY2xhc3NMaXN0LmFkZCgnb3BlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlTW9kYWwoaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKT8uY2xhc3NMaXN0LnJlbW92ZSgnb3BlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBzZWxmID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB7XG4gICAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW5TdGF0ZSxcbiAgICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgICBsZXZlbEluZGV4OiB0aGlzLmxldmVsSW5kZXgsXG4gICAgICAgIGxldmVsTmFtZTogdGhpcy5jdXJyZW50TGV2ZWwubmFtZSxcbiAgICAgICAgYmVhbUNvdW50OiB0aGlzLmJlYW1zLmxlbmd0aCxcbiAgICAgICAgdmFsaWRUcmlhbmdsZXM6IHRoaXMuZXZhbHVhdGlvbj8udmFsaWRDb3VudCA/PyAwLFxuICAgICAgICBnb25kb2xhU3RhdGU6IHRoaXMuZ29uZG9sYVN0YXRlLFxuICAgICAgICBwbGF5ZXI6IHsgeDogdGhpcy5nb25kb2xhU3ByaXRlLngsIHk6IHRoaXMuZ29uZG9sYVNwcml0ZS55IH0sXG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgc2VsZi5zdGVwU2ltdWxhdGlvbihzdGVwRHQpO1xuICAgICAgICB9XG4gICAgICAgIHNlbGYuc3luY1dpbmRvd1N0YXRlKCk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNlbGYuc2NlbmUucGF1c2UoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKSB7XG4gICAgICAgIHNlbGYuc2NlbmUucmVzdW1lKCk7XG4gICAgICB9LFxuICAgICAgbG9hZExldmVsKGlkeDogbnVtYmVyKSB7XG4gICAgICAgIGlmIChzZWxmLnNjcmVlblN0YXRlID09PSAndGl0bGUnKSB7XG4gICAgICAgICAgc2VsZi5zdGFydEdhbWUoKTtcbiAgICAgICAgfVxuICAgICAgICBzZWxmLmxvYWRMZXZlbChpZHgpO1xuICAgICAgfSxcbiAgICAgIHBsYWNlQmVhbSh4MTogbnVtYmVyLCB5MTogbnVtYmVyLCB4MjogbnVtYmVyLCB5MjogbnVtYmVyKSB7XG4gICAgICAgIHJldHVybiBzZWxmLnBsYWNlQmVhbSh4MSwgeTEsIHgyLCB5Mik7XG4gICAgICB9LFxuICAgICAgbGF1bmNoKCkge1xuICAgICAgICBzZWxmLmxhdW5jaEdvbmRvbGEoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgICB0aGlzLnN5bmNXaW5kb3dTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jV2luZG93U3RhdGUoKTogdm9pZCB7XG4gICAgaWYgKCF3aW5kb3cuZ2FtZSkgcmV0dXJuO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLnNjcmVlbiA9IHRoaXMuc2NyZWVuU3RhdGU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuc2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxpdmVzID0gdGhpcy5saXZlcztcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5sZXZlbEluZGV4ID0gdGhpcy5sZXZlbEluZGV4O1xuICAgIHdpbmRvdy5nYW1lLnN0YXRlLmxldmVsTmFtZSA9IHRoaXMuY3VycmVudExldmVsLm5hbWU7XG4gICAgd2luZG93LmdhbWUuc3RhdGUuYmVhbUNvdW50ID0gdGhpcy5iZWFtcy5sZW5ndGg7XG4gICAgd2luZG93LmdhbWUuc3RhdGUudmFsaWRUcmlhbmdsZXMgPSB0aGlzLmV2YWx1YXRpb24/LnZhbGlkQ291bnQgPz8gMDtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5nb25kb2xhU3RhdGUgPSB0aGlzLmdvbmRvbGFTdGF0ZTtcbiAgICB3aW5kb3cuZ2FtZS5zdGF0ZS5wbGF5ZXIgPSB7XG4gICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZ29uZG9sYVNwcml0ZT8ueCA/PyAwKSxcbiAgICAgIHk6IE1hdGgucm91bmQodGhpcy5nb25kb2xhU3ByaXRlPy55ID8/IDApLFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX0NPTFMgPSAxMjsgLy8geDogMCAuLiAxMlxuZXhwb3J0IGNvbnN0IEdSSURfUk9XUyA9IDg7ICAvLyB5OiAwIC4uIDhcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdFZGVsd2Vpc3MgUmlzZScsXG4gICAgc3VidGl0bGU6ICdQb3NpdGl2ZSBTbG9wZSBCYXNpY3MnLFxuICAgIGdvYWxUZXh0OiAnQnVpbGQgMSByaWdodCBzbG9wZSB0cmlhbmdsZSBhbmNob3JlZCB0byB0aGUgY2FibGUgKG0gPSAxLzIpJyxcbiAgICBzdGF0aW9uQTogeyB4OiAxLCB5OiAxIH0sXG4gICAgc3RhdGlvbkI6IHsgeDogMTEsIHk6IDYgfSxcbiAgICB0YXJnZXRSaXNlOiAxLFxuICAgIHRhcmdldFJ1bjogMixcbiAgICBzbG9wZUNhdGVnb3J5OiAncG9zaXRpdmUnLFxuICAgIHNsb3BlRGlzcGxheTogJ20gPSAxLzInLFxuICAgIHJlcXVpcmVkVHJpYW5nbGVzOiAxLFxuICAgIHJlcXVpcmVEaXN0aW5jdFNpemVzOiBmYWxzZSxcbiAgICBwcm9vZlRha2Vhd2F5OiAnRXZlcnkgMiB1bml0cyByaWdodCAocnVuKSBjbGltYnMgMSB1bml0IHVwIChyaXNlKTogMS8yID0gMi80ID0gMy82LicsXG4gICAgaGludFRleHQ6ICdUcnkgcGxhY2luZyBhIGhvcml6b250YWwgcnVuIGJlYW0gb2YgNCBhbmQgYSB2ZXJ0aWNhbCByaXNlIHBpbGxhciBvZiAyIGJldHdlZW4gdHdvIGRvdHMgb24gdGhlIGNhYmxlIScsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnVHdpbiBNYXR0ZXJob3JuIFRvd2VycycsXG4gICAgc3VidGl0bGU6ICdTaW1pbGFyIFJpZ2h0IFRyaWFuZ2xlcycsXG4gICAgZ29hbFRleHQ6ICdCdWlsZCAyIERJRkZFUkVOVC1TSVpFRCByaWdodCB0cmlhbmdsZXMgYWxvbmcgdGhlIHNhbWUgY2FibGUgKG0gPSAyLzMpJyxcbiAgICBzdGF0aW9uQTogeyB4OiAxLCB5OiAxIH0sXG4gICAgc3RhdGlvbkI6IHsgeDogMTAsIHk6IDcgfSxcbiAgICB0YXJnZXRSaXNlOiAyLFxuICAgIHRhcmdldFJ1bjogMyxcbiAgICBzbG9wZUNhdGVnb3J5OiAncG9zaXRpdmUnLFxuICAgIHNsb3BlRGlzcGxheTogJ20gPSAyLzMnLFxuICAgIHJlcXVpcmVkVHJpYW5nbGVzOiAyLFxuICAgIHJlcXVpcmVEaXN0aW5jdFNpemVzOiB0cnVlLFxuICAgIHByb29mVGFrZWF3YXk6ICdSaWdodCB0cmlhbmdsZXMgb2YgZGlmZmVyZW50IHNpemVzIG9uIHRoZSBzYW1lIGxpbmUgYXJlIHNpbWlsYXI6IDIvMyA9IDQvNiA9IDIvMyEnLFxuICAgIGhpbnRUZXh0OiAnQnVpbGQgb25lIHNtYWxsZXIgdHJpYW5nbGUgKHJpc2UgMiwgcnVuIDMpIGFuZCBvbmUgbGFyZ2VyIHRyaWFuZ2xlIChyaXNlIDQsIHJ1biA2KSBhbmNob3JlZCB0byB0aGUgY2FibGUuJyxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdHbGFjaWVyIERlc2NlbnQnLFxuICAgIHN1YnRpdGxlOiAnTmVnYXRpdmUgU2xvcGUnLFxuICAgIGdvYWxUZXh0OiAnQnVpbGQgMiByaWdodCBzbG9wZSB0cmlhbmdsZXMgYWxvbmcgdGhlIGRlc2NlbmRpbmcgY2FibGUgKG0gPSAtMy80KScsXG4gICAgc3RhdGlvbkE6IHsgeDogMSwgeTogNyB9LFxuICAgIHN0YXRpb25COiB7IHg6IDksIHk6IDEgfSxcbiAgICB0YXJnZXRSaXNlOiAtMyxcbiAgICB0YXJnZXRSdW46IDQsXG4gICAgc2xvcGVDYXRlZ29yeTogJ25lZ2F0aXZlJyxcbiAgICBzbG9wZURpc3BsYXk6ICdtID0gLTMvNCcsXG4gICAgcmVxdWlyZWRUcmlhbmdsZXM6IDIsXG4gICAgcmVxdWlyZURpc3RpbmN0U2l6ZXM6IGZhbHNlLFxuICAgIHByb29mVGFrZWF3YXk6ICdNb3ZpbmcgbGVmdC10by1yaWdodCBkcm9wcyAzIHVuaXRzIGZvciBldmVyeSA0IHVuaXRzIGFjcm9zczogcmlzZS9ydW4gPSAtMy80LicsXG4gICAgaGludFRleHQ6ICdEZXNjZW5kaW5nIGNhYmxlcyBoYXZlIG5lZ2F0aXZlIHJpc2UhIEFuY2hvciB0d28gdHJpYW5nbGVzIHdpdGggcmlzZSAtMyBhbmQgcnVuIDQuJyxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdBbHBpbmUgUmlkZ2UgQ3Jvc3NpbmcnLFxuICAgIHN1YnRpdGxlOiAnWmVybyBTbG9wZSAoSG9yaXpvbnRhbCknLFxuICAgIGdvYWxUZXh0OiAnUGxhY2UgaG9yaXpvbnRhbCBydW4gYmVhbXMgYWxvbmcgdGhlIGZsYXQgY2FibGUgKG0gPSAwLCBubyByaXNlISknLFxuICAgIHN0YXRpb25BOiB7IHg6IDEsIHk6IDQgfSxcbiAgICBzdGF0aW9uQjogeyB4OiAxMSwgeTogNCB9LFxuICAgIHRhcmdldFJpc2U6IDAsXG4gICAgdGFyZ2V0UnVuOiAxLFxuICAgIHNsb3BlQ2F0ZWdvcnk6ICd6ZXJvJyxcbiAgICBzbG9wZURpc3BsYXk6ICdtID0gMCcsXG4gICAgcmVxdWlyZWRUcmlhbmdsZXM6IDAsXG4gICAgcmVxdWlyZURpc3RpbmN0U2l6ZXM6IGZhbHNlLFxuICAgIG1pblNwYW5MZW5ndGg6IDQsXG4gICAgcHJvb2ZUYWtlYXdheTogJ0EgaG9yaXpvbnRhbCBjYWJsZSBoYXMgMCB2ZXJ0aWNhbCBjaGFuZ2U6IHNsb3BlID0gMCAvIHJ1biA9IDAgZXZlcnl3aGVyZS4nLFxuICAgIGhpbnRUZXh0OiAnUGxhY2UgaG9yaXpvbnRhbCBydW4gYmVhbXMgZGlyZWN0bHkgb24gdGhlIGZsYXQgY2FibGUgKGF0IGxlYXN0IDQgdW5pdHMgdG90YWwpIHdpdGggemVybyB2ZXJ0aWNhbCBwaWxsYXJzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBuYW1lOiAnQ2xpZmZzaWRlIEZ1bmljdWxhciBMaWZ0JyxcbiAgICBzdWJ0aXRsZTogJ1VuZGVmaW5lZCBTbG9wZSAoVmVydGljYWwpJyxcbiAgICBnb2FsVGV4dDogJ1BsYWNlIHZlcnRpY2FsIHJpc2UgcGlsbGFycyBhbG9uZyB0aGUgc2hlZXIgY2xpZmYgc2hhZnQgKG0gPSB1bmRlZmluZWQpJyxcbiAgICBzdGF0aW9uQTogeyB4OiA2LCB5OiAxIH0sXG4gICAgc3RhdGlvbkI6IHsgeDogNiwgeTogNyB9LFxuICAgIHRhcmdldFJpc2U6IDEsXG4gICAgdGFyZ2V0UnVuOiAwLFxuICAgIHNsb3BlQ2F0ZWdvcnk6ICd1bmRlZmluZWQnLFxuICAgIHNsb3BlRGlzcGxheTogJ20gPSB1bmRlZi4nLFxuICAgIHJlcXVpcmVkVHJpYW5nbGVzOiAwLFxuICAgIHJlcXVpcmVEaXN0aW5jdFNpemVzOiBmYWxzZSxcbiAgICBtaW5TcGFuTGVuZ3RoOiA0LFxuICAgIHByb29mVGFrZWF3YXk6ICdBIHZlcnRpY2FsIGxpZnQgaGFzIDAgaG9yaXpvbnRhbCBydW46IHJpc2UgLyAwIGlzIHVuZGVmaW5lZCEnLFxuICAgIGhpbnRUZXh0OiAnUGxhY2UgdmVydGljYWwgcmlzZSBwaWxsYXJzIGFsb25nIHggPSA2IChhdCBsZWFzdCA0IHVuaXRzIHRhbGwpIHdpdGggemVybyBob3Jpem9udGFsIGJlYW1zLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBuYW1lOiAnR3JhbmQgQWxwaW5lIEV4cHJlc3MnLFxuICAgIHN1YnRpdGxlOiAnTWFzdGVyIFNpbWlsYXIgVHJpYW5nbGVzJyxcbiAgICBnb2FsVGV4dDogJ0J1aWxkIDIgRElGRkVSRU5ULVNJWkVEIHNpbWlsYXIgdHJpYW5nbGVzIG9uIHRoZSBkZXNjZW5kaW5nIGNhYmxlIChtID0gLTEvMiknLFxuICAgIHN0YXRpb25BOiB7IHg6IDEsIHk6IDYgfSxcbiAgICBzdGF0aW9uQjogeyB4OiAxMSwgeTogMSB9LFxuICAgIHRhcmdldFJpc2U6IC0xLFxuICAgIHRhcmdldFJ1bjogMixcbiAgICBzbG9wZUNhdGVnb3J5OiAnbmVnYXRpdmUnLFxuICAgIHNsb3BlRGlzcGxheTogJ20gPSAtMS8yJyxcbiAgICByZXF1aXJlZFRyaWFuZ2xlczogMixcbiAgICByZXF1aXJlRGlzdGluY3RTaXplczogdHJ1ZSxcbiAgICBwcm9vZlRha2Vhd2F5OiAnU2ltaWxhciByaWdodCB0cmlhbmdsZXMgcHJvdmUgY29uc3RhbnQgbmVnYXRpdmUgcmF0ZSBvZiBjaGFuZ2U6IC0xLzIgPSAtMi80ID0gLTMvNiEnLFxuICAgIGhpbnRUZXh0OiAnQ29tYmluZSB0d28gZGlmZmVyZW50IHNpemVzIGxpa2UgKC0yLzQpIGFuZCAoLTMvNiksIG9yICgtMS8yKSBhbmQgKC0yLzQpLCBhbmNob3JlZCB0byB0aGUgY2FibGUuJyxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCZWFtU2VnbWVudCxcbiAgRGV0ZWN0ZWRTcGFuLFxuICBEZXRlY3RlZFRyaWFuZ2xlLFxuICBFdmFsdWF0aW9uUmVzdWx0LFxuICBHcmlkUG9pbnQsXG4gIExldmVsQ29uZmlnLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChhKSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChiKSk7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHk7XG4gICAgeSA9IHggJSB5O1xuICAgIHggPSB0O1xuICB9XG4gIHJldHVybiB4IHx8IDE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzaW1wbGlmeVJhdGlvKHJpc2U6IG51bWJlciwgcnVuOiBudW1iZXIpOiB7IHJpc2U6IG51bWJlcjsgcnVuOiBudW1iZXIgfSB7XG4gIGlmIChydW4gPT09IDApIHJldHVybiB7IHJpc2U6IHJpc2UgPj0gMCA/IDEgOiAtMSwgcnVuOiAwIH07XG4gIGlmIChyaXNlID09PSAwKSByZXR1cm4geyByaXNlOiAwLCBydW46IDEgfTtcbiAgY29uc3QgZyA9IGdjZChyaXNlLCBydW4pO1xuICBjb25zdCBzaWduID0gcnVuIDwgMCA/IC0xIDogMTtcbiAgcmV0dXJuIHtcbiAgICByaXNlOiAocmlzZSAvIGcpICogc2lnbixcbiAgICBydW46IChydW4gLyBnKSAqIHNpZ24sXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRSYXRpbyhyaXNlOiBudW1iZXIsIHJ1bjogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKHJ1biA9PT0gMCkgcmV0dXJuICd1bmRlZmluZWQnO1xuICBpZiAocmlzZSA9PT0gMCkgcmV0dXJuICcwJztcbiAgaWYgKHJ1biA9PT0gMSkgcmV0dXJuIGAke3Jpc2V9YDtcbiAgcmV0dXJuIGAke3Jpc2V9LyR7cnVufWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc1BvaW50T25DYWJsZVNlZ21lbnQocDogR3JpZFBvaW50LCBsZXZlbDogTGV2ZWxDb25maWcpOiBib29sZWFuIHtcbiAgY29uc3QgeyBzdGF0aW9uQTogYSwgc3RhdGlvbkI6IGIgfSA9IGxldmVsO1xuICBjb25zdCBtaW5YID0gTWF0aC5taW4oYS54LCBiLngpO1xuICBjb25zdCBtYXhYID0gTWF0aC5tYXgoYS54LCBiLngpO1xuICBjb25zdCBtaW5ZID0gTWF0aC5taW4oYS55LCBiLnkpO1xuICBjb25zdCBtYXhZID0gTWF0aC5tYXgoYS55LCBiLnkpO1xuICBpZiAocC54IDwgbWluWCB8fCBwLnggPiBtYXhYIHx8IHAueSA8IG1pblkgfHwgcC55ID4gbWF4WSkgcmV0dXJuIGZhbHNlO1xuXG4gIGNvbnN0IGR4ID0gYi54IC0gYS54O1xuICBjb25zdCBkeSA9IGIueSAtIGEueTtcbiAgcmV0dXJuIChwLnggLSBhLngpICogZHkgPT09IChwLnkgLSBhLnkpICogZHg7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBwcm9qZWN0UGFyYW1UKHA6IEdyaWRQb2ludCwgbGV2ZWw6IExldmVsQ29uZmlnKTogbnVtYmVyIHtcbiAgY29uc3QgeyBzdGF0aW9uQTogYSwgc3RhdGlvbkI6IGIgfSA9IGxldmVsO1xuICBjb25zdCBkeCA9IGIueCAtIGEueDtcbiAgY29uc3QgZHkgPSBiLnkgLSBhLnk7XG4gIGNvbnN0IGxlblNxID0gZHggKiBkeCArIGR5ICogZHk7XG4gIGlmIChsZW5TcSA9PT0gMCkgcmV0dXJuIDA7XG4gIGNvbnN0IHQgPSAoKHAueCAtIGEueCkgKiBkeCArIChwLnkgLSBhLnkpICogZHkpIC8gbGVuU3E7XG4gIHJldHVybiBNYXRoLm1heCgwLjA1LCBNYXRoLm1pbigwLjk1LCB0KSk7XG59XG5cbmZ1bmN0aW9uIGVkZ2VLZXlIKHg6IG51bWJlciwgeTogbnVtYmVyKTogc3RyaW5nIHtcbiAgcmV0dXJuIGBoOiR7eH0sJHt5fWA7XG59XG5cbmZ1bmN0aW9uIGVkZ2VLZXlWKHg6IG51bWJlciwgeTogbnVtYmVyKTogc3RyaW5nIHtcbiAgcmV0dXJuIGB2OiR7eH0sJHt5fWA7XG59XG5cbmZ1bmN0aW9uIGRlY29tcG9zZUVkZ2VzKGJlYW1zOiBCZWFtU2VnbWVudFtdKTogeyBoRWRnZXM6IFNldDxzdHJpbmc+OyB2RWRnZXM6IFNldDxzdHJpbmc+IH0ge1xuICBjb25zdCBoRWRnZXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgdkVkZ2VzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGZvciAoY29uc3QgYiBvZiBiZWFtcykge1xuICAgIGlmIChiLmtpbmQgPT09ICdydW4nKSB7XG4gICAgICBjb25zdCB5ID0gYi55MTtcbiAgICAgIGNvbnN0IHhTdGFydCA9IE1hdGgubWluKGIueDEsIGIueDIpO1xuICAgICAgY29uc3QgeEVuZCA9IE1hdGgubWF4KGIueDEsIGIueDIpO1xuICAgICAgZm9yIChsZXQgeCA9IHhTdGFydDsgeCA8IHhFbmQ7IHgrKykge1xuICAgICAgICBoRWRnZXMuYWRkKGVkZ2VLZXlIKHgsIHkpKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgeCA9IGIueDE7XG4gICAgICBjb25zdCB5U3RhcnQgPSBNYXRoLm1pbihiLnkxLCBiLnkyKTtcbiAgICAgIGNvbnN0IHlFbmQgPSBNYXRoLm1heChiLnkxLCBiLnkyKTtcbiAgICAgIGZvciAobGV0IHkgPSB5U3RhcnQ7IHkgPCB5RW5kOyB5KyspIHtcbiAgICAgICAgdkVkZ2VzLmFkZChlZGdlS2V5Vih4LCB5KSk7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiB7IGhFZGdlcywgdkVkZ2VzIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZVN0cnVjdHVyZShiZWFtczogQmVhbVNlZ21lbnRbXSwgbGV2ZWw6IExldmVsQ29uZmlnKTogRXZhbHVhdGlvblJlc3VsdCB7XG4gIGNvbnN0IHsgaEVkZ2VzLCB2RWRnZXMgfSA9IGRlY29tcG9zZUVkZ2VzKGJlYW1zKTtcblxuICAvLyBTcGVjaWFsIENhc2UgMTogWmVybyBTbG9wZSAoaG9yaXpvbnRhbCBjYWJsZSlcbiAgaWYgKGxldmVsLnNsb3BlQ2F0ZWdvcnkgPT09ICd6ZXJvJykge1xuICAgIHJldHVybiBldmFsdWF0ZVplcm9TbG9wZShoRWRnZXMsIHZFZGdlcywgbGV2ZWwpO1xuICB9XG5cbiAgLy8gU3BlY2lhbCBDYXNlIDI6IFVuZGVmaW5lZCBTbG9wZSAodmVydGljYWwgY2xpZmYgbGlmdClcbiAgaWYgKGxldmVsLnNsb3BlQ2F0ZWdvcnkgPT09ICd1bmRlZmluZWQnKSB7XG4gICAgcmV0dXJuIGV2YWx1YXRlVW5kZWZpbmVkU2xvcGUoaEVkZ2VzLCB2RWRnZXMsIGxldmVsKTtcbiAgfVxuXG4gIC8vIEdlbmVyYWwgQ2FzZTogUG9zaXRpdmUgb3IgTmVnYXRpdmUgU2xvcGVkIENhYmxlXG4gIGNvbnN0IHRyaWFuZ2xlczogRGV0ZWN0ZWRUcmlhbmdsZVtdID0gW107XG4gIGNvbnN0IGZhdWx0czogRXZhbHVhdGlvblJlc3VsdFsnZmF1bHRzJ10gPSBbXTtcblxuICAvLyBDb2xsZWN0IGFsbCBjYW5kaWRhdGUgbm9kZXNcbiAgY29uc3Qgbm9kZXMgPSBuZXcgTWFwPHN0cmluZywgR3JpZFBvaW50PigpO1xuICBjb25zdCBhZGROb2RlID0gKHg6IG51bWJlciwgeTogbnVtYmVyKSA9PiB7XG4gICAgbm9kZXMuc2V0KGAke3h9LCR7eX1gLCB7IHgsIHkgfSk7XG4gIH07XG4gIGZvciAoY29uc3Qga2V5IG9mIGhFZGdlcykge1xuICAgIGNvbnN0IFt4LCB5XSA9IGtleS5zbGljZSgyKS5zcGxpdCgnLCcpLm1hcChOdW1iZXIpO1xuICAgIGFkZE5vZGUoeCwgeSk7XG4gICAgYWRkTm9kZSh4ICsgMSwgeSk7XG4gIH1cbiAgZm9yIChjb25zdCBrZXkgb2YgdkVkZ2VzKSB7XG4gICAgY29uc3QgW3gsIHldID0ga2V5LnNsaWNlKDIpLnNwbGl0KCcsJykubWFwKE51bWJlcik7XG4gICAgYWRkTm9kZSh4LCB5KTtcbiAgICBhZGROb2RlKHgsIHkgKyAxKTtcbiAgfVxuXG4gIGNvbnN0IHNlZW5UcmlLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG5cbiAgZm9yIChjb25zdCBub2RlIG9mIG5vZGVzLnZhbHVlcygpKSB7XG4gICAgLy8gQSByaWdodC1hbmdsZSBjb3JuZXIgb2YgYSBzbG9wZSB0cmlhbmdsZSBjYW5ub3QgbGllIGRpcmVjdGx5IG9uIGFuIGFuZ2xlZCBjYWJsZVxuICAgIGlmIChpc1BvaW50T25DYWJsZVNlZ21lbnQobm9kZSwgbGV2ZWwpKSBjb250aW51ZTtcblxuICAgIGNvbnN0IGhhc0xlZnQgPSBoRWRnZXMuaGFzKGVkZ2VLZXlIKG5vZGUueCAtIDEsIG5vZGUueSkpO1xuICAgIGNvbnN0IGhhc1JpZ2h0ID0gaEVkZ2VzLmhhcyhlZGdlS2V5SChub2RlLngsIG5vZGUueSkpO1xuICAgIGNvbnN0IGhhc0Rvd24gPSB2RWRnZXMuaGFzKGVkZ2VLZXlWKG5vZGUueCwgbm9kZS55IC0gMSkpO1xuICAgIGNvbnN0IGhhc1VwID0gdkVkZ2VzLmhhcyhlZGdlS2V5Vihub2RlLngsIG5vZGUueSkpO1xuXG4gICAgaWYgKCEoKGhhc0xlZnQgfHwgaGFzUmlnaHQpICYmIChoYXNEb3duIHx8IGhhc1VwKSkpIGNvbnRpbnVlO1xuXG4gICAgY29uc3QgaG9yaXpEaXJzOiBudW1iZXJbXSA9IFtdO1xuICAgIGlmIChoYXNMZWZ0KSBob3JpekRpcnMucHVzaCgtMSk7XG4gICAgaWYgKGhhc1JpZ2h0KSBob3JpekRpcnMucHVzaCgxKTtcblxuICAgIGNvbnN0IHZlcnREaXJzOiBudW1iZXJbXSA9IFtdO1xuICAgIGlmIChoYXNEb3duKSB2ZXJ0RGlycy5wdXNoKC0xKTtcbiAgICBpZiAoaGFzVXApIHZlcnREaXJzLnB1c2goMSk7XG5cbiAgICBmb3IgKGNvbnN0IGhkIG9mIGhvcml6RGlycykge1xuICAgICAgbGV0IGh4ID0gbm9kZS54O1xuICAgICAgd2hpbGUgKGhFZGdlcy5oYXMoZWRnZUtleUgoaGQgPiAwID8gaHggOiBoeCAtIDEsIG5vZGUueSkpKSB7XG4gICAgICAgIGh4ICs9IGhkO1xuICAgICAgfVxuICAgICAgY29uc3QgaG9yaXpFbmQ6IEdyaWRQb2ludCA9IHsgeDogaHgsIHk6IG5vZGUueSB9O1xuXG4gICAgICBmb3IgKGNvbnN0IHZkIG9mIHZlcnREaXJzKSB7XG4gICAgICAgIGxldCB2eSA9IG5vZGUueTtcbiAgICAgICAgd2hpbGUgKHZFZGdlcy5oYXMoZWRnZUtleVYobm9kZS54LCB2ZCA+IDAgPyB2eSA6IHZ5IC0gMSkpKSB7XG4gICAgICAgICAgdnkgKz0gdmQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgdmVydEVuZDogR3JpZFBvaW50ID0geyB4OiBub2RlLngsIHk6IHZ5IH07XG5cbiAgICAgICAgY29uc3QgdHJpS2V5ID0gYCR7bm9kZS54fSwke25vZGUueX18JHtob3JpekVuZC54fSwke2hvcml6RW5kLnl9fCR7dmVydEVuZC54fSwke3ZlcnRFbmQueX1gO1xuICAgICAgICBpZiAoc2VlblRyaUtleXMuaGFzKHRyaUtleSkpIGNvbnRpbnVlO1xuICAgICAgICBzZWVuVHJpS2V5cy5hZGQodHJpS2V5KTtcblxuICAgICAgICAvLyBDb21wdXRlIGxlZnQtdG8tcmlnaHQgcmlzZSBhbmQgcnVuXG4gICAgICAgIGNvbnN0IGxlZnRWZXJ0ZXggPSBob3JpekVuZC54IDwgdmVydEVuZC54ID8gaG9yaXpFbmQgOiB2ZXJ0RW5kO1xuICAgICAgICBjb25zdCByaWdodFZlcnRleCA9IGhvcml6RW5kLnggPCB2ZXJ0RW5kLnggPyB2ZXJ0RW5kIDogaG9yaXpFbmQ7XG4gICAgICAgIGNvbnN0IHJ1biA9IHJpZ2h0VmVydGV4LnggLSBsZWZ0VmVydGV4Lng7XG4gICAgICAgIGNvbnN0IHJpc2UgPSByaWdodFZlcnRleC55IC0gbGVmdFZlcnRleC55O1xuICAgICAgICBjb25zdCBzaW1wID0gc2ltcGxpZnlSYXRpbyhyaXNlLCBydW4pO1xuXG4gICAgICAgIGNvbnN0IGJvdGhPbkNhYmxlID1cbiAgICAgICAgICBpc1BvaW50T25DYWJsZVNlZ21lbnQoaG9yaXpFbmQsIGxldmVsKSAmJiBpc1BvaW50T25DYWJsZVNlZ21lbnQodmVydEVuZCwgbGV2ZWwpO1xuICAgICAgICBjb25zdCBzbG9wZU1hdGNoZXMgPSByaXNlICogbGV2ZWwudGFyZ2V0UnVuID09PSBsZXZlbC50YXJnZXRSaXNlICogcnVuO1xuICAgICAgICBjb25zdCBpc1ZhbGlkID0gYm90aE9uQ2FibGUgJiYgc2xvcGVNYXRjaGVzO1xuXG4gICAgICAgIGxldCByZWFzb24gPSAnJztcbiAgICAgICAgaWYgKCFzbG9wZU1hdGNoZXMpIHtcbiAgICAgICAgICByZWFzb24gPSBgVG93ZXIgcmF0aW8gJHtyaXNlfS8ke3J1bn0gKCR7Zm9ybWF0UmF0aW8oc2ltcC5yaXNlLCBzaW1wLnJ1bil9KSBcdTIyNjAgQ2FibGUgc2xvcGUgJHtmb3JtYXRSYXRpbyhsZXZlbC50YXJnZXRSaXNlLCBsZXZlbC50YXJnZXRSdW4pfWA7XG4gICAgICAgIH0gZWxzZSBpZiAoIWJvdGhPbkNhYmxlKSB7XG4gICAgICAgICAgcmVhc29uID0gYFNsb3BlICR7Zm9ybWF0UmF0aW8oc2ltcC5yaXNlLCBzaW1wLnJ1bil9IG1hdGNoZXMsIGJ1dCB0cmlhbmdsZSBtdXN0IGFuY2hvciBkaXJlY3RseSB0byB0aGUgY2FibGUhYDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICByZWFzb24gPSBgTWF0Y2hlZCEgJHtyaXNlfS8ke3J1bn0gPSAke2Zvcm1hdFJhdGlvKHNpbXAucmlzZSwgc2ltcC5ydW4pfWA7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBtaWQ6IEdyaWRQb2ludCA9IHtcbiAgICAgICAgICB4OiAobGVmdFZlcnRleC54ICsgcmlnaHRWZXJ0ZXgueCkgLyAyLFxuICAgICAgICAgIHk6IChsZWZ0VmVydGV4LnkgKyByaWdodFZlcnRleC55KSAvIDIsXG4gICAgICAgIH07XG4gICAgICAgIGNvbnN0IGNhYmxlVCA9IHByb2plY3RQYXJhbVQobWlkLCBsZXZlbCk7XG5cbiAgICAgICAgdHJpYW5nbGVzLnB1c2goe1xuICAgICAgICAgIGlkOiB0cmlLZXksXG4gICAgICAgICAgY29ybmVyOiBub2RlLFxuICAgICAgICAgIGhvcml6RW5kLFxuICAgICAgICAgIHZlcnRFbmQsXG4gICAgICAgICAgbGVmdFZlcnRleCxcbiAgICAgICAgICByaWdodFZlcnRleCxcbiAgICAgICAgICByaXNlLFxuICAgICAgICAgIHJ1bixcbiAgICAgICAgICBzaW1wbGlmaWVkUmlzZTogc2ltcC5yaXNlLFxuICAgICAgICAgIHNpbXBsaWZpZWRSdW46IHNpbXAucnVuLFxuICAgICAgICAgIGJvdGhPbkNhYmxlLFxuICAgICAgICAgIHNsb3BlTWF0Y2hlcyxcbiAgICAgICAgICBpc1ZhbGlkLFxuICAgICAgICAgIHJlYXNvbixcbiAgICAgICAgICBjYWJsZVQsXG4gICAgICAgIH0pO1xuXG4gICAgICAgIGlmICghaXNWYWxpZCkge1xuICAgICAgICAgIGZhdWx0cy5wdXNoKHtcbiAgICAgICAgICAgIHg6IG1pZC54LFxuICAgICAgICAgICAgeTogbWlkLnksXG4gICAgICAgICAgICBjYWJsZVQsXG4gICAgICAgICAgICBtZXNzYWdlOiByZWFzb24sXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICB0cmlhbmdsZXMuc29ydCgoYSwgYikgPT4gYS5jYWJsZVQgLSBiLmNhYmxlVCk7XG4gIGNvbnN0IHZhbGlkVHJpcyA9IHRyaWFuZ2xlcy5maWx0ZXIoKHQpID0+IHQuaXNWYWxpZCk7XG5cbiAgLy8gRGVkdXBsaWNhdGUgZGlzdGluY3Qgc2l6ZXMgYnkgKHxyaXNlfCwgcnVuKVxuICBjb25zdCBkaXN0aW5jdFNpemVzID0gbmV3IFNldCh2YWxpZFRyaXMubWFwKCh0KSA9PiBgJHtNYXRoLmFicyh0LnJpc2UpfXgke3QucnVufWApKTtcblxuICAvLyBDaGVjayBpZiB0aGVyZSBhcmUgc3RyYXkgYmVhbXMgdGhhdCBkaWRuJ3QgZm9ybSBhbnkgdHJpYW5nbGVcbiAgaWYgKGJlYW1zLmxlbmd0aCA+IDAgJiYgdHJpYW5nbGVzLmxlbmd0aCA9PT0gMCkge1xuICAgIGZhdWx0cy5wdXNoKHtcbiAgICAgIHg6IChsZXZlbC5zdGF0aW9uQS54ICsgbGV2ZWwuc3RhdGlvbkIueCkgLyAyLFxuICAgICAgeTogKGxldmVsLnN0YXRpb25BLnkgKyBsZXZlbC5zdGF0aW9uQi55KSAvIDIsXG4gICAgICBjYWJsZVQ6IDAuNDUsXG4gICAgICBtZXNzYWdlOiAnQ29ubmVjdCBhIGhvcml6b250YWwgcnVuIGJlYW0gYW5kIHZlcnRpY2FsIHJpc2UgcGlsbGFyIGF0IGEgOTBcdTAwQjAgY29ybmVyIHRvIGZvcm0gYSByaWdodCB0cmlhbmdsZSEnLFxuICAgIH0pO1xuICB9XG5cbiAgbGV0IHBhc3NlZCA9IGZhbHNlO1xuICBsZXQgc3VtbWFyeVJlYXNvbiA9ICcnO1xuXG4gIGlmIChmYXVsdHMubGVuZ3RoID4gMCkge1xuICAgIGZhdWx0cy5zb3J0KChhLCBiKSA9PiBhLmNhYmxlVCAtIGIuY2FibGVUKTtcbiAgICBzdW1tYXJ5UmVhc29uID0gZmF1bHRzWzBdLm1lc3NhZ2U7XG4gIH0gZWxzZSBpZiAodmFsaWRUcmlzLmxlbmd0aCA8IGxldmVsLnJlcXVpcmVkVHJpYW5nbGVzKSB7XG4gICAgY29uc3QgbmVlZGVkID0gbGV2ZWwucmVxdWlyZWRUcmlhbmdsZXM7XG4gICAgc3VtbWFyeVJlYXNvbiA9IGBOZWVkICR7bmVlZGVkfSB2YWxpZCByaWdodCBzbG9wZSB0cmlhbmdsZSR7bmVlZGVkID4gMSA/ICdzJyA6ICcnfSAoYnVpbHQgJHt2YWxpZFRyaXMubGVuZ3RofS8ke25lZWRlZH0pLmA7XG4gICAgZmF1bHRzLnB1c2goe1xuICAgICAgeDogKGxldmVsLnN0YXRpb25BLnggKyBsZXZlbC5zdGF0aW9uQi54KSAvIDIsXG4gICAgICB5OiAobGV2ZWwuc3RhdGlvbkEueSArIGxldmVsLnN0YXRpb25CLnkpIC8gMixcbiAgICAgIGNhYmxlVDogMC41NSxcbiAgICAgIG1lc3NhZ2U6IHN1bW1hcnlSZWFzb24sXG4gICAgfSk7XG4gIH0gZWxzZSBpZiAobGV2ZWwucmVxdWlyZURpc3RpbmN0U2l6ZXMgJiYgZGlzdGluY3RTaXplcy5zaXplIDwgMikge1xuICAgIHN1bW1hcnlSZWFzb24gPSAnQnVpbGQgMiBESUZGRVJFTlQtU0laRUQgc2ltaWxhciByaWdodCB0cmlhbmdsZXMgKGZvciBleGFtcGxlLCBvbmUgc21hbGwgYW5kIG9uZSBsYXJnZXIpIHdpdGggdGhlIHNhbWUgc2xvcGUhJztcbiAgICBmYXVsdHMucHVzaCh7XG4gICAgICB4OiAobGV2ZWwuc3RhdGlvbkEueCArIGxldmVsLnN0YXRpb25CLngpIC8gMixcbiAgICAgIHk6IChsZXZlbC5zdGF0aW9uQS55ICsgbGV2ZWwuc3RhdGlvbkIueSkgLyAyLFxuICAgICAgY2FibGVUOiAwLjY1LFxuICAgICAgbWVzc2FnZTogc3VtbWFyeVJlYXNvbixcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBwYXNzZWQgPSB0cnVlO1xuICAgIGNvbnN0IHJhdGlvTGlzdCA9IHZhbGlkVHJpcy5tYXAoKHQpID0+IGAke3QucmlzZX0vJHt0LnJ1bn1gKS5qb2luKCcgPSAnKTtcbiAgICBzdW1tYXJ5UmVhc29uID0gYENvbnN0YW50IFNsb3BlIFZlcmlmaWVkOiAke3JhdGlvTGlzdH0gPSAke2Zvcm1hdFJhdGlvKGxldmVsLnRhcmdldFJpc2UsIGxldmVsLnRhcmdldFJ1bil9YDtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgdHJpYW5nbGVzLFxuICAgIHNwYW5zOiBbXSxcbiAgICB2YWxpZENvdW50OiB2YWxpZFRyaXMubGVuZ3RoLFxuICAgIGRpc3RpbmN0U2l6ZUNvdW50OiBkaXN0aW5jdFNpemVzLnNpemUsXG4gICAgZmF1bHRzLFxuICAgIHBhc3NlZCxcbiAgICBzdW1tYXJ5UmVhc29uLFxuICB9O1xufVxuXG5mdW5jdGlvbiBldmFsdWF0ZVplcm9TbG9wZShcbiAgaEVkZ2VzOiBTZXQ8c3RyaW5nPixcbiAgdkVkZ2VzOiBTZXQ8c3RyaW5nPixcbiAgbGV2ZWw6IExldmVsQ29uZmlnXG4pOiBFdmFsdWF0aW9uUmVzdWx0IHtcbiAgY29uc3Qgc3BhbnM6IERldGVjdGVkU3BhbltdID0gW107XG4gIGNvbnN0IGZhdWx0czogRXZhbHVhdGlvblJlc3VsdFsnZmF1bHRzJ10gPSBbXTtcbiAgY29uc3QgY2FibGVZID0gbGV2ZWwuc3RhdGlvbkEueTtcbiAgY29uc3QgbWluWCA9IE1hdGgubWluKGxldmVsLnN0YXRpb25BLngsIGxldmVsLnN0YXRpb25CLngpO1xuICBjb25zdCBtYXhYID0gTWF0aC5tYXgobGV2ZWwuc3RhdGlvbkEueCwgbGV2ZWwuc3RhdGlvbkIueCk7XG5cbiAgLy8gQW55IHZlcnRpY2FsIGVkZ2UgaXMgYSBmYXVsdCBvbiBhIHplcm8tc2xvcGUgY2FibGVcbiAgaWYgKHZFZGdlcy5zaXplID4gMCkge1xuICAgIGNvbnN0IGZpcnN0ID0gQXJyYXkuZnJvbSh2RWRnZXMpWzBdLnNsaWNlKDIpLnNwbGl0KCcsJykubWFwKE51bWJlcik7XG4gICAgZmF1bHRzLnB1c2goe1xuICAgICAgeDogZmlyc3RbMF0sXG4gICAgICB5OiBmaXJzdFsxXSArIDAuNSxcbiAgICAgIGNhYmxlVDogcHJvamVjdFBhcmFtVCh7IHg6IGZpcnN0WzBdLCB5OiBjYWJsZVkgfSwgbGV2ZWwpLFxuICAgICAgbWVzc2FnZTogJ1plcm8gc2xvcGUgKG0gPSAwKSBoYXMgTk8gdmVydGljYWwgcmlzZSEgUmVtb3ZlIHZlcnRpY2FsIHBpbGxhcnMuJyxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIEdyb3VwIGhvcml6b250YWwgZWRnZXMgYnkgcm93IHlcbiAgY29uc3Qgcm93cyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXJbXT4oKTtcbiAgZm9yIChjb25zdCBrZXkgb2YgaEVkZ2VzKSB7XG4gICAgY29uc3QgW3gsIHldID0ga2V5LnNsaWNlKDIpLnNwbGl0KCcsJykubWFwKE51bWJlcik7XG4gICAgaWYgKCFyb3dzLmhhcyh5KSkgcm93cy5zZXQoeSwgW10pO1xuICAgIHJvd3MuZ2V0KHkpIS5wdXNoKHgpO1xuICB9XG5cbiAgbGV0IHRvdGFsVmFsaWRMZW4gPSAwO1xuICBmb3IgKGNvbnN0IFt5LCB4c10gb2Ygcm93cy5lbnRyaWVzKCkpIHtcbiAgICB4cy5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgbGV0IHJ1blN0YXJ0ID0geHNbMF07XG4gICAgbGV0IHByZXYgPSB4c1swXTtcbiAgICBjb25zdCBmbHVzaCA9IChzOiBudW1iZXIsIGU6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgbGVuID0gZSAtIHMgKyAxO1xuICAgICAgY29uc3Qgb25DYWJsZSA9IHkgPT09IGNhYmxlWSAmJiBzID49IG1pblggJiYgZSArIDEgPD0gbWF4WDtcbiAgICAgIGNvbnN0IG1pZFggPSAocyArIGUgKyAxKSAvIDI7XG4gICAgICBjb25zdCBjYWJsZVQgPSBwcm9qZWN0UGFyYW1UKHsgeDogbWlkWCwgeSB9LCBsZXZlbCk7XG4gICAgICBjb25zdCBpc1ZhbGlkID0gb25DYWJsZSAmJiB2RWRnZXMuc2l6ZSA9PT0gMDtcbiAgICAgIGNvbnN0IHJlYXNvbiA9IG9uQ2FibGVcbiAgICAgICAgPyBgcmlzZSA9IDAsIHJ1biA9ICR7bGVufSBcdTIxOTIgbSA9IDAvJHtsZW59ID0gMGBcbiAgICAgICAgOiAnSG9yaXpvbnRhbCBiZWFtIG11c3Qgc2l0IGRpcmVjdGx5IGFsb25nIHRoZSBmbGF0IGNhYmxlISc7XG4gICAgICBzcGFucy5wdXNoKHtcbiAgICAgICAgaWQ6IGBoc3Bhbjoke3N9LCR7eX0tJHtlICsgMX0sJHt5fWAsXG4gICAgICAgIHN0YXJ0OiB7IHg6IHMsIHkgfSxcbiAgICAgICAgZW5kOiB7IHg6IGUgKyAxLCB5IH0sXG4gICAgICAgIGtpbmQ6ICdydW4nLFxuICAgICAgICBsZW5ndGg6IGxlbixcbiAgICAgICAgb25DYWJsZSxcbiAgICAgICAgaXNWYWxpZCxcbiAgICAgICAgcmVhc29uLFxuICAgICAgICBjYWJsZVQsXG4gICAgICB9KTtcbiAgICAgIGlmIChvbkNhYmxlKSB7XG4gICAgICAgIHRvdGFsVmFsaWRMZW4gKz0gbGVuO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZmF1bHRzLnB1c2goeyB4OiBtaWRYLCB5LCBjYWJsZVQsIG1lc3NhZ2U6IHJlYXNvbiB9KTtcbiAgICAgIH1cbiAgICB9O1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgeHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmICh4c1tpXSAhPT0gcHJldiArIDEpIHtcbiAgICAgICAgZmx1c2gocnVuU3RhcnQsIHByZXYpO1xuICAgICAgICBydW5TdGFydCA9IHhzW2ldO1xuICAgICAgfVxuICAgICAgcHJldiA9IHhzW2ldO1xuICAgIH1cbiAgICBmbHVzaChydW5TdGFydCwgcHJldik7XG4gIH1cblxuICBjb25zdCByZXFMZW4gPSBsZXZlbC5taW5TcGFuTGVuZ3RoID8/IDQ7XG4gIGxldCBwYXNzZWQgPSBmYWxzZTtcbiAgbGV0IHN1bW1hcnlSZWFzb24gPSAnJztcblxuICBpZiAoZmF1bHRzLmxlbmd0aCA+IDApIHtcbiAgICBmYXVsdHMuc29ydCgoYSwgYikgPT4gYS5jYWJsZVQgLSBiLmNhYmxlVCk7XG4gICAgc3VtbWFyeVJlYXNvbiA9IGZhdWx0c1swXS5tZXNzYWdlO1xuICB9IGVsc2UgaWYgKHRvdGFsVmFsaWRMZW4gPCByZXFMZW4pIHtcbiAgICBzdW1tYXJ5UmVhc29uID0gYFBsYWNlIGF0IGxlYXN0ICR7cmVxTGVufSB1bml0cyBvZiBob3Jpem9udGFsIHJ1biBiZWFtIGFsb25nIHRoZSBmbGF0IGNhYmxlIChidWlsdCAke3RvdGFsVmFsaWRMZW59LyR7cmVxTGVufSkuYDtcbiAgICBmYXVsdHMucHVzaCh7XG4gICAgICB4OiAobWluWCArIG1heFgpIC8gMixcbiAgICAgIHk6IGNhYmxlWSxcbiAgICAgIGNhYmxlVDogMC41LFxuICAgICAgbWVzc2FnZTogc3VtbWFyeVJlYXNvbixcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBwYXNzZWQgPSB0cnVlO1xuICAgIHN1bW1hcnlSZWFzb24gPSBgWmVybyBTbG9wZSBWZXJpZmllZDogcmlzZSA9IDAsIHJ1biA9ICR7dG90YWxWYWxpZExlbn0gXHUyMTkyIG0gPSAwLyR7dG90YWxWYWxpZExlbn0gPSAwYDtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgdHJpYW5nbGVzOiBbXSxcbiAgICBzcGFucyxcbiAgICB2YWxpZENvdW50OiB0b3RhbFZhbGlkTGVuID49IHJlcUxlbiAmJiBmYXVsdHMubGVuZ3RoID09PSAwID8gMSA6IDAsXG4gICAgZGlzdGluY3RTaXplQ291bnQ6IDAsXG4gICAgZmF1bHRzLFxuICAgIHBhc3NlZCxcbiAgICBzdW1tYXJ5UmVhc29uLFxuICB9O1xufVxuXG5mdW5jdGlvbiBldmFsdWF0ZVVuZGVmaW5lZFNsb3BlKFxuICBoRWRnZXM6IFNldDxzdHJpbmc+LFxuICB2RWRnZXM6IFNldDxzdHJpbmc+LFxuICBsZXZlbDogTGV2ZWxDb25maWdcbik6IEV2YWx1YXRpb25SZXN1bHQge1xuICBjb25zdCBzcGFuczogRGV0ZWN0ZWRTcGFuW10gPSBbXTtcbiAgY29uc3QgZmF1bHRzOiBFdmFsdWF0aW9uUmVzdWx0WydmYXVsdHMnXSA9IFtdO1xuICBjb25zdCBjYWJsZVggPSBsZXZlbC5zdGF0aW9uQS54O1xuICBjb25zdCBtaW5ZID0gTWF0aC5taW4obGV2ZWwuc3RhdGlvbkEueSwgbGV2ZWwuc3RhdGlvbkIueSk7XG4gIGNvbnN0IG1heFkgPSBNYXRoLm1heChsZXZlbC5zdGF0aW9uQS55LCBsZXZlbC5zdGF0aW9uQi55KTtcblxuICAvLyBBbnkgaG9yaXpvbnRhbCBlZGdlIGlzIGEgZmF1bHQgb24gYW4gdW5kZWZpbmVkLXNsb3BlIHZlcnRpY2FsIGxpZnRcbiAgaWYgKGhFZGdlcy5zaXplID4gMCkge1xuICAgIGNvbnN0IGZpcnN0ID0gQXJyYXkuZnJvbShoRWRnZXMpWzBdLnNsaWNlKDIpLnNwbGl0KCcsJykubWFwKE51bWJlcik7XG4gICAgZmF1bHRzLnB1c2goe1xuICAgICAgeDogZmlyc3RbMF0gKyAwLjUsXG4gICAgICB5OiBmaXJzdFsxXSxcbiAgICAgIGNhYmxlVDogcHJvamVjdFBhcmFtVCh7IHg6IGNhYmxlWCwgeTogZmlyc3RbMV0gfSwgbGV2ZWwpLFxuICAgICAgbWVzc2FnZTogJ1VuZGVmaW5lZCB2ZXJ0aWNhbCBzbG9wZSBoYXMgTk8gaG9yaXpvbnRhbCBydW4gKHJ1biA9IDApISBSZW1vdmUgaG9yaXpvbnRhbCBiZWFtcy4nLFxuICAgIH0pO1xuICB9XG5cbiAgY29uc3QgY29scyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXJbXT4oKTtcbiAgZm9yIChjb25zdCBrZXkgb2YgdkVkZ2VzKSB7XG4gICAgY29uc3QgW3gsIHldID0ga2V5LnNsaWNlKDIpLnNwbGl0KCcsJykubWFwKE51bWJlcik7XG4gICAgaWYgKCFjb2xzLmhhcyh4KSkgY29scy5zZXQoeCwgW10pO1xuICAgIGNvbHMuZ2V0KHgpIS5wdXNoKHkpO1xuICB9XG5cbiAgbGV0IHRvdGFsVmFsaWRMZW4gPSAwO1xuICBmb3IgKGNvbnN0IFt4LCB5c10gb2YgY29scy5lbnRyaWVzKCkpIHtcbiAgICB5cy5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgbGV0IHJpc2VTdGFydCA9IHlzWzBdO1xuICAgIGxldCBwcmV2ID0geXNbMF07XG4gICAgY29uc3QgZmx1c2ggPSAoczogbnVtYmVyLCBlOiBudW1iZXIpID0+IHtcbiAgICAgIGNvbnN0IGxlbiA9IGUgLSBzICsgMTtcbiAgICAgIGNvbnN0IG9uQ2FibGUgPSB4ID09PSBjYWJsZVggJiYgcyA+PSBtaW5ZICYmIGUgKyAxIDw9IG1heFk7XG4gICAgICBjb25zdCBtaWRZID0gKHMgKyBlICsgMSkgLyAyO1xuICAgICAgY29uc3QgY2FibGVUID0gcHJvamVjdFBhcmFtVCh7IHgsIHk6IG1pZFkgfSwgbGV2ZWwpO1xuICAgICAgY29uc3QgaXNWYWxpZCA9IG9uQ2FibGUgJiYgaEVkZ2VzLnNpemUgPT09IDA7XG4gICAgICBjb25zdCByZWFzb24gPSBvbkNhYmxlXG4gICAgICAgID8gYHJpc2UgPSAke2xlbn0sIHJ1biA9IDAgXHUyMTkyIG0gPSAke2xlbn0vMCA9IHVuZGVmaW5lZGBcbiAgICAgICAgOiAnVmVydGljYWwgcGlsbGFyIG11c3QgYWxpZ24gd2l0aCB0aGUgY2xpZmYgbGlmdCBzaGFmdCEnO1xuICAgICAgc3BhbnMucHVzaCh7XG4gICAgICAgIGlkOiBgdnNwYW46JHt4fSwke3N9LSR7eH0sJHtlICsgMX1gLFxuICAgICAgICBzdGFydDogeyB4LCB5OiBzIH0sXG4gICAgICAgIGVuZDogeyB4LCB5OiBlICsgMSB9LFxuICAgICAgICBraW5kOiAncmlzZScsXG4gICAgICAgIGxlbmd0aDogbGVuLFxuICAgICAgICBvbkNhYmxlLFxuICAgICAgICBpc1ZhbGlkLFxuICAgICAgICByZWFzb24sXG4gICAgICAgIGNhYmxlVCxcbiAgICAgIH0pO1xuICAgICAgaWYgKG9uQ2FibGUpIHtcbiAgICAgICAgdG90YWxWYWxpZExlbiArPSBsZW47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBmYXVsdHMucHVzaCh7IHgsIHk6IG1pZFksIGNhYmxlVCwgbWVzc2FnZTogcmVhc29uIH0pO1xuICAgICAgfVxuICAgIH07XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCB5cy5sZW5ndGg7IGkrKykge1xuICAgICAgaWYgKHlzW2ldICE9PSBwcmV2ICsgMSkge1xuICAgICAgICBmbHVzaChyaXNlU3RhcnQsIHByZXYpO1xuICAgICAgICByaXNlU3RhcnQgPSB5c1tpXTtcbiAgICAgIH1cbiAgICAgIHByZXYgPSB5c1tpXTtcbiAgICB9XG4gICAgZmx1c2gocmlzZVN0YXJ0LCBwcmV2KTtcbiAgfVxuXG4gIGNvbnN0IHJlcUxlbiA9IGxldmVsLm1pblNwYW5MZW5ndGggPz8gNDtcbiAgbGV0IHBhc3NlZCA9IGZhbHNlO1xuICBsZXQgc3VtbWFyeVJlYXNvbiA9ICcnO1xuXG4gIGlmIChmYXVsdHMubGVuZ3RoID4gMCkge1xuICAgIGZhdWx0cy5zb3J0KChhLCBiKSA9PiBhLmNhYmxlVCAtIGIuY2FibGVUKTtcbiAgICBzdW1tYXJ5UmVhc29uID0gZmF1bHRzWzBdLm1lc3NhZ2U7XG4gIH0gZWxzZSBpZiAodG90YWxWYWxpZExlbiA8IHJlcUxlbikge1xuICAgIHN1bW1hcnlSZWFzb24gPSBgUGxhY2UgYXQgbGVhc3QgJHtyZXFMZW59IHVuaXRzIG9mIHZlcnRpY2FsIHJpc2UgcGlsbGFyIGFsb25nIHRoZSBsaWZ0IHNoYWZ0IChidWlsdCAke3RvdGFsVmFsaWRMZW59LyR7cmVxTGVufSkuYDtcbiAgICBmYXVsdHMucHVzaCh7XG4gICAgICB4OiBjYWJsZVgsXG4gICAgICB5OiAobWluWSArIG1heFkpIC8gMixcbiAgICAgIGNhYmxlVDogMC41LFxuICAgICAgbWVzc2FnZTogc3VtbWFyeVJlYXNvbixcbiAgICB9KTtcbiAgfSBlbHNlIHtcbiAgICBwYXNzZWQgPSB0cnVlO1xuICAgIHN1bW1hcnlSZWFzb24gPSBgVW5kZWZpbmVkIFNsb3BlIFZlcmlmaWVkOiByaXNlID0gJHt0b3RhbFZhbGlkTGVufSwgcnVuID0gMCBcdTIxOTIgbSA9ICR7dG90YWxWYWxpZExlbn0vMCAodW5kZWZpbmVkKWA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHRyaWFuZ2xlczogW10sXG4gICAgc3BhbnMsXG4gICAgdmFsaWRDb3VudDogdG90YWxWYWxpZExlbiA+PSByZXFMZW4gJiYgZmF1bHRzLmxlbmd0aCA9PT0gMCA/IDEgOiAwLFxuICAgIGRpc3RpbmN0U2l6ZUNvdW50OiAwLFxuICAgIGZhdWx0cyxcbiAgICBwYXNzZWQsXG4gICAgc3VtbWFyeVJlYXNvbixcbiAgfTtcbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2FscGluZV9zbG9wZV90cmFtd2F5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9hbHBpbmVfYmdtLm1wMycsXG4gICAgICAgIGNsYW5rOiAnYXNzZXRzL2F1ZGlvL2NsYW5rLndhdicsXG4gICAgICAgIHJlbW92ZTogJ2Fzc2V0cy9hdWRpby9yZW1vdmUud2F2JyxcbiAgICAgICAgY2xpY2s6ICdhc3NldHMvYXVkaW8vY2xpY2sud2F2JyxcbiAgICAgICAgaHVtOiAnYXNzZXRzL2F1ZGlvL2h1bS53YXYnLFxuICAgICAgICBjaGltZTogJ2Fzc2V0cy9hdWRpby9jaGltZS53YXYnLFxuICAgICAgICBkZXJhaWw6ICdhc3NldHMvYXVkaW8vZGVyYWlsLndhdicsXG4gICAgICAgIHZpY3Rvcnk6ICdhc3NldHMvYXVkaW8vdmljdG9yeS53YXYnLFxuICAgICAgfSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBOb24tZmF0YWwgaW4gaGVhZGxlc3MgZW52aXJvbm1lbnRzIHdpdGhvdXQgYXVkaW8gZGV2aWNlXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheUNsYW5rKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xhbmsnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA4IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlSZW1vdmUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyZW1vdmUnLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDbGljaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SHVtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnaHVtJywgeyB2b2x1bWU6IDAuNDUsIG1pbkdhcE1zOiA3MDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNoaW1lKHBpdGNoUmF0ZSA9IDEpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lJywgeyB2b2x1bWU6IDAuNzUsIHJhdGU6IHBpdGNoUmF0ZSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RGVyYWlsKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGVyYWlsJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VmljdG9yeSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3ZpY3RvcnknLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBMRVZFTFMgfSBmcm9tICcuL2xldmVscyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ2FscGluZV90cmFtd2F5X3NhdmVfdjEnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgY29tcGxldGVkTGV2ZWxzOiBbXSxcbiAgaGlnaFNjb3JlOiAwLFxuICBjdXJyZW50TGV2ZWxJbmRleDogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUHJvZ3Jlc3MoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFLCBjb21wbGV0ZWRMZXZlbHM6IFtdIH07XG4gIH1cbiAgY29uc3QgY29tcGxldGVkID0gQXJyYXkuaXNBcnJheShyYXcuY29tcGxldGVkTGV2ZWxzKVxuICAgID8gcmF3LmNvbXBsZXRlZExldmVscy5maWx0ZXIoKG4pID0+IE51bWJlci5pc0ludGVnZXIobikgJiYgbiA+PSAxICYmIG4gPD0gTEVWRUxTLmxlbmd0aClcbiAgICA6IFtdO1xuICBjb25zdCBpZHggPVxuICAgIE51bWJlci5pc0ludGVnZXIocmF3LmN1cnJlbnRMZXZlbEluZGV4KSAmJlxuICAgIChyYXcuY3VycmVudExldmVsSW5kZXggYXMgbnVtYmVyKSA+PSAwICYmXG4gICAgKHJhdy5jdXJyZW50TGV2ZWxJbmRleCBhcyBudW1iZXIpIDwgTEVWRUxTLmxlbmd0aFxuICAgICAgPyAocmF3LmN1cnJlbnRMZXZlbEluZGV4IGFzIG51bWJlcilcbiAgICAgIDogMDtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGNvbXBsZXRlZExldmVsczogQXJyYXkuZnJvbShuZXcgU2V0KGNvbXBsZXRlZCkpLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5oaWdoU2NvcmUpKSA6IDAsXG4gICAgY3VycmVudExldmVsSW5kZXg6IGlkeCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVQcm9ncmVzcyhkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEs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
