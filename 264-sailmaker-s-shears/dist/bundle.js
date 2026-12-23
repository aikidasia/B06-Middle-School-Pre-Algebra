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

  // ../tmp/pf-build-phaser-shim-BgHFZc/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-BgHFZc/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/BootScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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
  var LoftAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "sailmakers_shears_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/loft_bgm.mp3",
          snip: "assets/audio/snip.wav",
          slice: "assets/audio/slice.wav",
          chalk: "assets/audio/chalk.wav",
          snap: "assets/audio/snap.wav",
          error: "assets/audio/error.wav",
          coin: "assets/audio/coin.wav",
          stamp: "assets/audio/stamp.wav",
          click: "assets/audio/click.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.manager.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.manager.toggleMute();
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var loftAudio = new LoftAudio();

  // src/scenes/BootScene.ts
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("loft_floor", "assets/backgrounds/loft_floor.png");
      this.load.image("sailcloth_tile", "assets/backgrounds/sailcloth_tile.png");
      this.load.image("brass_shears", "assets/sprites/brass_shears.png");
      this.load.image("harbor_stamp", "assets/sprites/harbor_stamp.png");
      this.load.image("brass_coin", "assets/sprites/brass_coin.png");
      this.load.image("loft_compass", "assets/sprites/loft_compass.png");
    }
    create() {
      if (!this.textures.exists("chalk_dot")) {
        const g = this.make.graphics({ x: 0, y: 0 }, false);
        g.fillStyle(14479871, 1);
        g.fillCircle(8, 8, 7);
        g.generateTexture("chalk_dot", 16, 16);
        g.destroy();
      }
      void loftAudio.preload();
      this.scene.start("LoftScene");
    }
  };

  // src/scenes/LoftScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/geometry.ts
  function computeAngleToBaseDeg(p0, p1) {
    const dx = Math.abs(p1.x - p0.x);
    const dy = Math.abs(p1.y - p0.y);
    if (dx < 1e-3 && dy < 1e-3) return 0;
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }
  function perpendicularErrorDeg(p0, p1) {
    return Math.abs(90 - computeAngleToBaseDeg(p0, p1));
  }
  function accuracyFromErrorDeg(errDeg) {
    if (errDeg <= 1.5) return 100;
    if (errDeg <= 12) {
      return Math.round(100 - (errDeg - 1.5) / 10.5 * 18);
    }
    return Math.max(0, Math.round(75 - (errDeg - 12) * 1.8));
  }
  function slantLength(shear, height) {
    return Math.round(Math.hypot(shear, height) * 10) / 10;
  }
  function segmentIntersectHorizontal(p0, p1, yTarget) {
    const dy = p1.y - p0.y;
    if (Math.abs(dy) < 1e-3) return null;
    const t = (yTarget - p0.y) / dy;
    if (t < -0.25 || t > 1.25) return null;
    return p0.x + t * (p1.x - p0.x);
  }
  function segmentCrossesBand(p0, p1, topY, bottomY) {
    const minY = Math.min(p0.y, p1.y);
    const maxY = Math.max(p0.y, p1.y);
    const bandH = bottomY - topY;
    const overlap = Math.min(maxY, bottomY) - Math.max(minY, topY);
    return overlap >= bandH * 0.55;
  }
  function polygonBounds(pts) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const p of pts) {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    }
    return {
      minX,
      minY,
      maxX,
      maxY,
      width: maxX - minX,
      height: maxY - minY
    };
  }

  // src/orders.ts
  var DAILY_BOLT_SUPPLY = 180;
  var SAIL_ORDERS = [
    {
      id: 1,
      name: "Harbor Jib",
      subtitle: "Parallelogram Decomposition",
      kind: "parallelogram",
      base: 8,
      height: 5,
      shearOffset: 3,
      targetArea: 40,
      formulaText: "Area = b \xD7 h = 8 ft \xD7 5 ft = 40 sq ft",
      lessonNote: "Slicing along the 90\xB0 perpendicular altitude turns any parallelogram into a rectangle with the exact same base and height.",
      baseReward: 120,
      showGuideHint: true
    },
    {
      id: 2,
      name: "Trade Mainsail",
      subtitle: "Steep Parallelogram",
      kind: "parallelogram",
      base: 10,
      height: 4,
      shearOffset: 4,
      targetArea: 40,
      formulaText: "Area = b \xD7 h = 10 ft \xD7 4 ft = 40 sq ft",
      lessonNote: "Even with a long slant side (5.7 ft), only the true perpendicular height (4 ft) determines the sail area.",
      baseReward: 140,
      showGuideHint: false
    },
    {
      id: 3,
      name: "Gaff Topsail",
      subtitle: "Triangle \u2014 Duplicate & Halve",
      kind: "triangle",
      base: 8,
      height: 6,
      shearOffset: 3,
      targetArea: 24,
      formulaText: "Area = \xBD \xD7 b \xD7 h = \xBD \xD7 8 \xD7 6 = 24 sq ft",
      lessonNote: "Two identical triangles form a parallelogram of area b \xD7 h \u2014 so one triangle is always exactly half!",
      baseReward: 160,
      showGuideHint: true
    },
    {
      id: 4,
      name: "Storm Staysail",
      subtitle: "Wide Triangle \u2014 Duplicate & Halve",
      kind: "triangle",
      base: 10,
      height: 5,
      shearOffset: 4,
      targetArea: 25,
      formulaText: "Area = \xBD \xD7 b \xD7 h = \xBD \xD7 10 \xD7 5 = 25 sq ft",
      lessonNote: "Duplicate to build a 10 \xD7 5 parallelogram, slice straight down at 90\xB0, then halve the 50 sq ft rectangle to get 25 sq ft.",
      baseReward: 180,
      showGuideHint: false
    },
    {
      id: 5,
      name: "Brigantine Course",
      subtitle: "Trapezoid Decomposition",
      kind: "trapezoid",
      base: 12,
      topBase: 6,
      height: 4,
      shearOffset: 3,
      targetArea: 36,
      formulaText: "Area = \xBD \xD7 (12 + 6) \xD7 4 = 9 ft \xD7 4 ft = 36 sq ft",
      lessonNote: "Slicing both perpendicular altitudes detaches two wing triangles that pair into a 3 \xD7 4 rectangle beside the 6 \xD7 4 core!",
      baseReward: 210,
      showGuideHint: true
    },
    {
      id: 6,
      name: "Master Bolt Challenge",
      subtitle: "Massive Trapezoid + 2 Triangles",
      kind: "multipanel",
      base: 14,
      topBase: 8,
      height: 4,
      shearOffset: 3,
      boltWidth: 14,
      cornerTriBase: 3,
      targetArea: 56,
      formulaText: "Trapezoid (44) + 2 Triangles (6 + 6) = 56 sq ft Bolt!",
      lessonNote: "Master craft! Trimming two 3\xD74 corner triangles frees a massive 44 sq ft trapezoid from a single 14\xD74 bolt with zero waste.",
      baseReward: 280,
      showGuideHint: false
    }
  ];
  function getOrderById(id) {
    return SAIL_ORDERS.find((o) => o.id === id) ?? SAIL_ORDERS[0];
  }

  // src/storage.ts
  var SAVE_KEY = "sailmakers_shears_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    totalProfit: 0,
    highestUnlocked: 6,
    // Allow jumping to any order while tracking completion badges
    records: {}
  };
  async function loadLoftSave() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return structuredClone(DEFAULT_SAVE);
    }
    const records = {};
    if (raw.records && typeof raw.records === "object") {
      for (const [k, v] of Object.entries(raw.records)) {
        const id = Number(k);
        if (Number.isFinite(id) && v && typeof v === "object") {
          records[id] = {
            completed: Boolean(v.completed),
            bestProfit: Number.isFinite(v.bestProfit) ? v.bestProfit : 0,
            bestAccuracy: Number.isFinite(v.bestAccuracy) ? v.bestAccuracy : 0
          };
        }
      }
    }
    const totalProfit = typeof raw.totalProfit === "number" && Number.isFinite(raw.totalProfit) ? raw.totalProfit : 0;
    const highestUnlocked = typeof raw.highestUnlocked === "number" && Number.isFinite(raw.highestUnlocked) ? Math.max(1, Math.min(6, raw.highestUnlocked)) : 6;
    return {
      schemaVersion: 1,
      totalProfit,
      highestUnlocked,
      records
    };
  }
  async function persistLoftSave(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindLoftAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), {
      intervalMs: 12e3,
      key: SAVE_KEY
    });
  }

  // src/ui.ts
  var LoftUI = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    titleModal = document.getElementById("title-modal");
    completeModal = document.getElementById("complete-modal");
    ordersModal = document.getElementById("orders-modal");
    toastEl = document.getElementById("toast-banner");
    orderNumEl = document.getElementById("hud-order-num");
    orderNameEl = document.getElementById("hud-order-name");
    orderDimsEl = document.getElementById("hud-order-dims");
    boltEl = document.getElementById("hud-bolt");
    wasteEl = document.getElementById("hud-waste");
    profitEl = document.getElementById("hud-profit");
    chalkAngleEl = document.getElementById("chalk-angle");
    chalkBarFill = document.getElementById("chalk-bar-fill");
    chalkStatusEl = document.getElementById("chalk-status");
    promptEl = document.getElementById("hud-prompt");
    btnContext = document.getElementById("btn-context");
    btnMute = document.getElementById("btn-mute");
    completeKickerEl = document.getElementById("complete-kicker");
    completeTitleEl = document.getElementById("complete-title");
    completeFormulaEl = document.getElementById("complete-formula");
    sumAccuracyEl = document.getElementById("sum-accuracy");
    sumWasteEl = document.getElementById("sum-waste");
    sumProfitEl = document.getElementById("sum-profit");
    completeNoteEl = document.getElementById("complete-note");
    btnNextOrder = document.getElementById("btn-next-order");
    ordersGridEl = document.getElementById("orders-grid");
    toastTimer = null;
    actions;
    isTouch = window.matchMedia("(pointer: coarse)").matches;
    constructor(actions) {
      this.actions = actions;
      document.getElementById("btn-start")?.addEventListener("click", () => {
        this.actions.onStartGame();
      });
      document.getElementById("btn-title-orders")?.addEventListener("click", () => {
        this.openOrdersModal();
      });
      document.getElementById("btn-orders")?.addEventListener("click", () => {
        this.openOrdersModal();
      });
      document.getElementById("btn-close-orders")?.addEventListener("click", () => {
        this.ordersModal.classList.add("hidden");
      });
      document.getElementById("btn-reset")?.addEventListener("click", () => {
        this.actions.onResetOrder();
      });
      this.btnContext.addEventListener("click", () => {
        this.actions.onContextAction();
      });
      this.btnNextOrder.addEventListener("click", () => {
        this.completeModal.classList.add("hidden");
        this.actions.onNextOrder();
      });
      document.getElementById("btn-replay-order")?.addEventListener("click", () => {
        this.completeModal.classList.add("hidden");
        this.actions.onReplayOrder();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.actions.onToggleMute();
        this.setMutedLabel(muted);
      });
    }
    setMutedLabel(muted) {
      this.btnMute.textContent = muted ? "Muted" : "Sound";
    }
    showTitle() {
      this.titleModal.classList.remove("hidden");
      this.completeModal.classList.add("hidden");
      this.ordersModal.classList.add("hidden");
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
    }
    showGameplay() {
      this.titleModal.classList.add("hidden");
      this.completeModal.classList.add("hidden");
      this.ordersModal.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
    }
    updateOrderHeader(order) {
      this.orderNumEl.textContent = `Order ${order.id} of ${SAIL_ORDERS.length} \xB7 ${order.subtitle}`;
      this.orderNameEl.textContent = order.name;
      if (order.kind === "trapezoid") {
        this.orderDimsEl.textContent = `Bases ${order.base} ft & ${order.topBase} ft \xB7 Height ${order.height} ft \xB7 Target ${order.targetArea} sq ft`;
      } else if (order.kind === "multipanel") {
        this.orderDimsEl.textContent = `Bolt ${order.boltWidth}\xD7${order.height} ft \xB7 1 Trapezoid + 2 Triangles \xB7 ${order.targetArea} sq ft`;
      } else {
        this.orderDimsEl.textContent = `Base ${order.base} ft \xB7 True Height ${order.height} ft \xB7 Target ${order.targetArea} sq ft`;
      }
    }
    updateStats(boltRemaining, fabricWaste, profit) {
      this.boltEl.textContent = `${boltRemaining} sq ft`;
      this.boltEl.className = `stat-val ${boltRemaining < 60 ? "waste-warn" : "bolt-ok"}`;
      this.wasteEl.textContent = `${fabricWaste} sq ft`;
      this.wasteEl.className = `stat-val ${fabricWaste > 0 ? "waste-warn" : ""}`;
      this.profitEl.textContent = `${profit} sh`;
    }
    updateChalkMeter(angleDeg, accuracyPct, isBad, statusText) {
      if (angleDeg === null) {
        this.chalkAngleEl.textContent = "90.0\xB0";
        this.chalkBarFill.style.width = `${Math.max(0, Math.min(100, accuracyPct))}%`;
        this.chalkBarFill.classList.toggle("bad", false);
        this.chalkStatusEl.textContent = statusText;
        return;
      }
      this.chalkAngleEl.textContent = `${angleDeg.toFixed(1)}\xB0`;
      this.chalkBarFill.style.width = `${Math.max(5, Math.min(100, accuracyPct))}%`;
      this.chalkBarFill.classList.toggle("bad", isBad);
      this.chalkStatusEl.textContent = statusText;
    }
    updatePhaseUI(order, phase, slicesRemaining = 1) {
      const dragWord = this.isTouch ? "Swipe" : "Drag";
      this.btnContext.classList.add("hidden");
      this.btnContext.classList.remove("pulse");
      if (phase === "trim_bolt") {
        this.promptEl.innerHTML = "<strong>Step 1:</strong> Trim the two 3\xD74 corner triangles off the narrow bolt to free the massive trapezoid.";
        this.btnContext.textContent = "Trim Corner Triangles";
        this.btnContext.classList.remove("hidden");
        this.btnContext.classList.add("pulse");
      } else if (phase === "duplicate") {
        this.promptEl.innerHTML = "<strong>Step 1:</strong> Duplicate &amp; flip this triangle to pair it into a parallelogram!";
        this.btnContext.textContent = "Duplicate & Pair";
        this.btnContext.classList.remove("hidden");
        this.btnContext.classList.add("pulse");
      } else if (phase === "slice") {
        if (order.kind === "trapezoid" || order.kind === "multipanel") {
          const label = slicesRemaining === 2 ? "<strong>Slice Both Altitudes:</strong> " : "<strong>One Altitude Left:</strong> ";
          this.promptEl.innerHTML = `${label}${dragWord} the brass shears straight down at <strong>90\xB0</strong> from the top corners (never the slant sides!).`;
        } else {
          this.promptEl.innerHTML = `${dragWord} the brass shears straight down along the <strong>90\xB0 perpendicular altitude</strong> (never the slant side!).`;
        }
      } else if (phase === "snap") {
        if (order.kind === "trapezoid" || order.kind === "multipanel") {
          this.promptEl.innerHTML = "<strong>Snap Overhangs:</strong> Drag or tap the wing triangles into the blue chalk rectangle guide!";
          this.btnContext.textContent = "Snap Wings";
          this.btnContext.classList.remove("hidden");
        } else {
          this.promptEl.innerHTML = "<strong>Snap Overhang:</strong> Drag or tap the sliced triangle onto the opposite side to form a clean rectangle!";
          this.btnContext.textContent = "Snap to Rectangle";
          this.btnContext.classList.remove("hidden");
        }
      } else if (phase === "halve") {
        const rectArea = order.base * order.height;
        this.promptEl.innerHTML = `<strong>Final Step:</strong> Rectangle is <strong>${rectArea} sq ft</strong> (2 triangles). Halve it to get one sail!`;
        this.btnContext.textContent = "Halve Sail (\xF7 2)";
        this.btnContext.classList.remove("hidden");
        this.btnContext.classList.add("pulse");
      } else if (phase === "complete") {
        this.promptEl.innerHTML = `<strong>Order Stamped!</strong> ${order.formulaText}`;
      }
    }
    showToast(message, kind = "info", durationMs = 2600) {
      this.toastEl.textContent = message;
      this.toastEl.className = `visible ${kind}`;
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
        this.toastTimer = null;
      }, durationMs);
    }
    clearToast() {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      this.toastEl.classList.remove("visible");
    }
    showOrderComplete(order, accuracyPct, orderWaste, profitEarned, isLastOrder) {
      this.completeKickerEl.textContent = isLastOrder ? "Master Sailmaker Shift Complete" : `Order ${order.id} Approved`;
      this.completeTitleEl.textContent = `${order.name} Ready!`;
      this.completeFormulaEl.textContent = order.formulaText;
      this.sumAccuracyEl.textContent = `${accuracyPct}%`;
      this.sumWasteEl.textContent = `${orderWaste} sq ft`;
      this.sumProfitEl.textContent = `+${profitEarned} sh`;
      this.completeNoteEl.textContent = order.lessonNote;
      this.btnNextOrder.textContent = isLastOrder ? "Replay From Order 1" : "Next Sail Order";
      this.completeModal.classList.remove("hidden");
    }
    renderOrdersList(save, currentOrderId) {
      this.ordersGridEl.innerHTML = "";
      for (const order of SAIL_ORDERS) {
        const rec = save.records[order.id];
        const tile = document.createElement("button");
        tile.type = "button";
        tile.className = `order-tile${order.id === currentOrderId ? " active" : ""}`;
        const badge = rec?.completed ? `\u2713 ${rec.bestProfit} sh` : "Open";
        tile.innerHTML = `
        <div class="order-tile-head">
          <span>Order ${order.id}</span>
          <span>${badge}</span>
        </div>
        <div class="order-tile-name">${order.name}</div>
        <div class="order-tile-meta">${order.subtitle} \xB7 ${order.targetArea} sq ft</div>
      `;
        tile.addEventListener("click", () => {
          this.ordersModal.classList.add("hidden");
          this.actions.onSelectOrder(order.id);
        });
        this.ordersGridEl.appendChild(tile);
      }
    }
    openOrdersModal() {
      this.ordersModal.classList.remove("hidden");
    }
  };

  // src/scenes/LoftScene.ts
  var LoftScene = class extends import_phaser2.default.Scene {
    ui;
    saveData = structuredClone(DEFAULT_SAVE);
    unsubAutoSave = null;
    screenMode = "title";
    currentOrder = SAIL_ORDERS[0];
    phase = "slice";
    // Run / economy stats
    boltRemaining = DAILY_BOLT_SUPPLY;
    fabricWaste = 0;
    orderWaste = 0;
    totalProfit = 0;
    orderAccuracySamples = [];
    lastAccuracyPct = 100;
    // Multi-slice tracking for trapezoids / multipanel
    leftAltSliced = false;
    rightAltSliced = false;
    activeSliceSide = "left";
    // Layout geometry (world pixels)
    unitPx = 56;
    originX = 320;
    originY = 200;
    // Scene display objects
    bgFloor;
    propCompass;
    gridGraphics;
    guideGraphics;
    cutGraphics;
    labelGroup;
    shearsSprite;
    stampSprite;
    pieces = [];
    pieceCounter = 0;
    // Shears drag state
    isDraggingCut = false;
    dragStart = { x: 0, y: 0 };
    dragCurrent = { x: 0, y: 0 };
    lastChalkSoundAt = 0;
    // Piece drag state
    draggedPiece = null;
    dragPieceOffset = { x: 0, y: 0 };
    dragPieceStartPtr = { x: 0, y: 0 };
    // Title animation clock
    idleTime = 0;
    badCutResetTimer = null;
    resizeHandler = null;
    constructor() {
      super({ key: "LoftScene" });
    }
    create() {
      this.isDraggingCut = false;
      this.draggedPiece = null;
      this.pieces = [];
      this.idleTime = 0;
      this.boltRemaining = DAILY_BOLT_SUPPLY;
      this.fabricWaste = 0;
      this.orderWaste = 0;
      this.bgFloor = this.add.image(0, 0, "loft_floor").setOrigin(0.5, 0.5).setDepth(0);
      this.propCompass = this.add.image(0, 0, "loft_compass").setOrigin(0.5, 0.5).setDepth(2).setAlpha(0.92);
      this.gridGraphics = this.add.graphics().setDepth(3);
      this.guideGraphics = this.add.graphics().setDepth(25);
      this.cutGraphics = this.add.graphics().setDepth(35);
      this.labelGroup = this.add.container(0, 0).setDepth(30);
      this.shearsSprite = this.add.image(0, 0, "brass_shears").setOrigin(0.5, 0.32).setDepth(45).setScale(0.46);
      this.stampSprite = this.add.image(0, 0, "harbor_stamp").setOrigin(0.5, 0.5).setDepth(50).setVisible(false);
      this.ui = new LoftUI({
        onStartGame: () => this.startPlayFromTitle(),
        onSelectOrder: (orderId) => {
          loftAudio.unlockAndStartBgm();
          loftAudio.play("click");
          this.screenMode = "playing";
          this.ui.showGameplay();
          this.loadOrder(orderId);
        },
        onResetOrder: () => {
          loftAudio.unlockAndStartBgm();
          loftAudio.play("click");
          this.loadOrder(this.currentOrder.id);
        },
        onContextAction: () => {
          loftAudio.unlockAndStartBgm();
          this.performContextAction();
        },
        onNextOrder: () => {
          loftAudio.unlockAndStartBgm();
          loftAudio.play("click");
          const nextId = this.currentOrder.id >= SAIL_ORDERS.length ? 1 : this.currentOrder.id + 1;
          this.loadOrder(nextId);
        },
        onReplayOrder: () => {
          loftAudio.unlockAndStartBgm();
          loftAudio.play("click");
          this.loadOrder(this.currentOrder.id);
        },
        onToggleMute: () => {
          loftAudio.unlockAndStartBgm();
          const muted = loftAudio.toggleMute();
          if (!muted) loftAudio.play("click");
          return muted;
        }
      });
      this.ui.setMutedLabel(loftAudio.isMuted());
      void loadLoftSave().then((saved) => {
        this.saveData = saved;
        this.totalProfit = saved.totalProfit;
        this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
        this.ui.renderOrdersList(this.saveData, this.currentOrder.id);
      });
      this.unsubAutoSave = bindLoftAutoSave(() => this.saveData);
      this.bindInput();
      this.resizeHandler = () => this.handleResize();
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        if (this.unsubAutoSave) {
          this.unsubAutoSave();
          this.unsubAutoSave = null;
        }
        this.clearPieces();
      });
      this.handleResize();
      this.loadOrder(1);
      this.screenMode = "title";
      this.ui.showTitle();
    }
    bindInput() {
      this.input.on("pointerdown", (ptr) => {
        if (this.screenMode !== "playing") return;
        loftAudio.unlockAndStartBgm();
        if (this.phase === "slice") {
          this.isDraggingCut = true;
          this.dragStart = { x: ptr.x, y: ptr.y };
          this.dragCurrent = { x: ptr.x, y: ptr.y };
          this.shearsSprite.setVisible(true).setPosition(ptr.x, ptr.y);
          return;
        }
        if (this.phase === "snap") {
          const hit = this.findDraggablePieceAt(ptr.x, ptr.y);
          if (hit) {
            this.draggedPiece = hit;
            this.dragPieceOffset = { x: ptr.x - hit.sprite.x, y: ptr.y - hit.sprite.y };
            this.dragPieceStartPtr = { x: ptr.x, y: ptr.y };
            hit.sprite.setDepth(28);
            this.tweens.add({
              targets: hit.sprite,
              scaleX: 1.04,
              scaleY: 1.04,
              duration: 90
            });
            loftAudio.play("click", { volume: 0.45 });
          } else {
            this.trySnapNextPiece();
          }
          return;
        }
        if (this.phase === "duplicate" || this.phase === "halve" || this.phase === "trim_bolt") {
          if (this.isPointerOverAnyPiece(ptr.x, ptr.y)) {
            this.performContextAction();
          }
        }
      });
      this.input.on("pointermove", (ptr) => {
        if (this.screenMode !== "playing") return;
        if (this.isDraggingCut && this.phase === "slice") {
          this.dragCurrent = { x: ptr.x, y: ptr.y };
          this.updateLiveCutFeedback();
          return;
        }
        if (this.draggedPiece && this.phase === "snap") {
          this.draggedPiece.sprite.setPosition(
            ptr.x - this.dragPieceOffset.x,
            ptr.y - this.dragPieceOffset.y
          );
          return;
        }
        if (this.phase === "slice" && !ptr.isDown) {
          this.shearsSprite.setVisible(true).setPosition(ptr.x, ptr.y).setRotation(0);
        }
      });
      this.input.on("pointerup", (ptr) => {
        if (this.screenMode !== "playing") return;
        if (this.isDraggingCut) {
          this.isDraggingCut = false;
          this.dragCurrent = { x: ptr.x, y: ptr.y };
          this.evaluateSliceCut();
          return;
        }
        if (this.draggedPiece) {
          const piece = this.draggedPiece;
          this.draggedPiece = null;
          piece.sprite.setScale(1);
          const moveDist = Math.hypot(
            ptr.x - this.dragPieceStartPtr.x,
            ptr.y - this.dragPieceStartPtr.y
          );
          const distToTarget = piece.snapTargetX !== void 0 && piece.snapTargetY !== void 0 ? Math.hypot(piece.sprite.x - piece.snapTargetX, piece.sprite.y - piece.snapTargetY) : Infinity;
          if (moveDist < 16 || distToTarget < Math.max(95, this.unitPx * 2.1)) {
            this.snapPiece(piece);
          } else {
            piece.sprite.setDepth(18);
            this.tweens.add({
              targets: piece.sprite,
              x: piece.homeX,
              y: piece.homeY,
              duration: 180,
              ease: "Back.easeOut"
            });
          }
        }
      });
      this.input.keyboard?.on("keydown-R", () => {
        if (this.screenMode === "playing") {
          loftAudio.play("click");
          this.loadOrder(this.currentOrder.id);
        }
      });
      this.input.keyboard?.on("keydown-M", () => {
        const muted = loftAudio.toggleMute();
        this.ui.setMutedLabel(muted);
      });
      this.input.keyboard?.on("keydown-SPACE", () => {
        if (this.screenMode === "title") {
          this.startPlayFromTitle();
        } else if (this.screenMode === "playing") {
          if (this.phase === "duplicate" || this.phase === "halve" || this.phase === "trim_bolt" || this.phase === "snap") {
            this.performContextAction();
          }
        }
      });
    }
    startPlayFromTitle() {
      loftAudio.unlockAndStartBgm();
      loftAudio.play("click");
      this.screenMode = "playing";
      this.ui.showGameplay();
      this.loadOrder(this.currentOrder.id);
    }
    handleResize() {
      const w = this.scale.width;
      const h = this.scale.height;
      const tex = this.textures.get("loft_floor").getSourceImage();
      if (tex && tex.width > 0) {
        const scale = Math.max(w / tex.width, h / tex.height);
        this.bgFloor.setPosition(w / 2, h / 2).setScale(scale);
      }
      const compact = w < 860 || h < 480;
      this.propCompass.setPosition(w - (compact ? 68 : 110), h - (compact ? 92 : 126)).setScale(compact ? 0.34 : 0.48).setRotation(-0.18);
      this.computeBoardMetrics();
      this.drawLoftGrid();
      if (this.pieces.length > 0) {
        this.rebuildCurrentPhaseVisuals();
      }
    }
    computeBoardMetrics() {
      const w = this.scale.width;
      const h = this.scale.height;
      const compact = w < 860 || h < 480;
      const topReserve = compact ? 74 : 106;
      const bottomReserve = compact ? 86 : 114;
      const sideReserve = compact ? 42 : 84;
      const availW = Math.max(240, w - sideReserve * 2);
      const availH = Math.max(160, h - topReserve - bottomReserve);
      const order = this.currentOrder;
      let spanFtW = order.base + order.shearOffset + 1.5;
      if (order.kind === "trapezoid" || order.kind === "multipanel") {
        spanFtW = Math.max(order.base, order.boltWidth ?? order.base) + 2.2;
      }
      const spanFtH = order.height + (order.kind === "multipanel" ? 2.4 : 1.8);
      this.unitPx = Math.floor(Math.min(availW / spanFtW, availH / spanFtH, 68));
      this.unitPx = Math.max(24, this.unitPx);
      const shapeW = order.kind === "trapezoid" || order.kind === "multipanel" ? order.base * this.unitPx : (order.base + order.shearOffset) * this.unitPx;
      const shapeH = order.height * this.unitPx;
      this.originX = Math.round((w - shapeW) / 2);
      const verticalCenter = topReserve + availH / 2 + (order.kind === "multipanel" ? this.unitPx * 0.45 : 0);
      this.originY = Math.round(verticalCenter - shapeH / 2);
    }
    ftToWorld(xFt, yFt) {
      return {
        x: this.originX + xFt * this.unitPx,
        y: this.originY + yFt * this.unitPx
      };
    }
    drawLoftGrid() {
      const g = this.gridGraphics;
      g.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      g.lineStyle(1, 3876372, 0.14);
      const startX = (this.originX % this.unitPx + this.unitPx) % this.unitPx;
      const startY = (this.originY % this.unitPx + this.unitPx) % this.unitPx;
      for (let x = startX; x < w; x += this.unitPx) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.strokePath();
      }
      for (let y = startY; y < h; y += this.unitPx) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.strokePath();
      }
    }
    loadOrder(orderId) {
      if (this.badCutResetTimer) {
        this.badCutResetTimer.remove(false);
        this.badCutResetTimer = null;
      }
      this.currentOrder = getOrderById(orderId);
      this.orderWaste = 0;
      this.orderAccuracySamples = [];
      this.lastAccuracyPct = 100;
      this.leftAltSliced = false;
      this.rightAltSliced = false;
      this.activeSliceSide = "left";
      this.isDraggingCut = false;
      this.draggedPiece = null;
      this.stampSprite.setVisible(false);
      if (this.currentOrder.kind === "multipanel") {
        this.phase = "trim_bolt";
      } else if (this.currentOrder.kind === "triangle") {
        this.phase = "duplicate";
      } else {
        this.phase = "slice";
      }
      this.computeBoardMetrics();
      this.drawLoftGrid();
      this.rebuildCurrentPhaseVisuals();
      this.ui.clearToast();
      this.ui.updateOrderHeader(this.currentOrder);
      this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
      this.ui.updatePhaseUI(this.currentOrder, this.phase, 2);
      this.ui.updateChalkMeter(null, 0, false, "Drag shears straight down (90\xB0)");
      this.ui.renderOrdersList(this.saveData, this.currentOrder.id);
    }
    clearPieces() {
      for (const p of this.pieces) {
        p.sprite.destroy();
        if (this.textures.exists(p.texKey)) {
          this.textures.remove(p.texKey);
        }
      }
      this.pieces = [];
      this.guideGraphics.clear();
      this.cutGraphics.clear();
      this.labelGroup.removeAll(true);
    }
    createClothPiece(id, ptsFt, opts) {
      const pad = 16;
      const b = polygonBounds(ptsFt);
      const wPx = Math.max(8, Math.ceil(b.width * this.unitPx + pad * 2));
      const hPx = Math.max(8, Math.ceil(b.height * this.unitPx + pad * 2));
      const texKey = `cloth_piece_${++this.pieceCounter}`;
      const canvasTex = this.textures.createCanvas(texKey, wPx, hPx);
      if (!canvasTex) {
        throw new Error("Failed to create canvas texture");
      }
      const ctx = canvasTex.getContext();
      ctx.clearRect(0, 0, wPx, hPx);
      const toLocal = (pt) => ({
        x: (pt.x - b.minX) * this.unitPx + pad,
        y: (pt.y - b.minY) * this.unitPx + pad
      });
      const localPts = ptsFt.map(toLocal);
      ctx.save();
      ctx.beginPath();
      localPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x + 4, p.y + 6) : ctx.lineTo(p.x + 4, p.y + 6));
      ctx.closePath();
      ctx.fillStyle = "rgba(34, 20, 8, 0.34)";
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      localPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.clip();
      const tileImg = this.textures.get("sailcloth_tile").getSourceImage();
      if (tileImg && tileImg.width > 0) {
        const pattern = ctx.createPattern(tileImg, "repeat");
        if (pattern) {
          ctx.save();
          ctx.scale(0.35, 0.35);
          ctx.fillStyle = pattern;
          ctx.fillRect(0, 0, wPx / 0.35, hPx / 0.35);
          ctx.restore();
        } else {
          ctx.fillStyle = "#f4ebd4";
          ctx.fillRect(0, 0, wPx, hPx);
        }
      } else {
        ctx.fillStyle = "#f4ebd4";
        ctx.fillRect(0, 0, wPx, hPx);
      }
      if (opts?.tintWash) {
        ctx.fillStyle = opts.tintWash;
        ctx.fillRect(0, 0, wPx, hPx);
      }
      if (opts?.showGrid !== false) {
        ctx.strokeStyle = "rgba(43, 125, 196, 0.22)";
        ctx.lineWidth = 1;
        for (let gx = Math.floor(b.minX); gx <= Math.ceil(b.maxX); gx++) {
          const lx = (gx - b.minX) * this.unitPx + pad;
          ctx.beginPath();
          ctx.moveTo(lx, 0);
          ctx.lineTo(lx, hPx);
          ctx.stroke();
        }
        for (let gy = Math.floor(b.minY); gy <= Math.ceil(b.maxY); gy++) {
          const ly = (gy - b.minY) * this.unitPx + pad;
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(wPx, ly);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = "rgba(138, 102, 58, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      localPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      localPts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath();
      ctx.strokeStyle = "#4e3922";
      ctx.lineWidth = 2.6;
      ctx.lineJoin = "round";
      ctx.stroke();
      for (const p of localPts) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = "#d49d35";
        ctx.fill();
        ctx.strokeStyle = "#5c3f14";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2);
        ctx.fillStyle = "#4b341d";
        ctx.fill();
      }
      ctx.restore();
      canvasTex.refresh();
      const worldPos = this.ftToWorld(b.minX, b.minY);
      const spriteX = worldPos.x - pad + wPx / 2;
      const spriteY = worldPos.y - pad + hPx / 2;
      const sprite = this.add.image(spriteX, spriteY, texKey).setOrigin(0.5, 0.5).setDepth(opts?.depth ?? 12);
      const piece = {
        id,
        sprite,
        texKey,
        ptsFt,
        minXFt: b.minX,
        minYFt: b.minY,
        draggable: Boolean(opts?.draggable),
        homeX: spriteX,
        homeY: spriteY
      };
      this.pieces.push(piece);
      return piece;
    }
    rebuildCurrentPhaseVisuals() {
      this.clearPieces();
      const o = this.currentOrder;
      const b = o.base;
      const h = o.height;
      const s = o.shearOffset;
      if (o.kind === "parallelogram") {
        if (this.phase === "slice") {
          this.createClothPiece("para_whole", [
            { x: 0, y: h },
            { x: b, y: h },
            { x: b + s, y: 0 },
            { x: s, y: 0 }
          ]);
          this.drawDimensionLabels();
          this.drawGuideHints();
        } else if (this.phase === "snap") {
          this.setupParallelogramSnapPieces(b, h, s, false);
        } else if (this.phase === "complete") {
          this.createClothPiece("rect_done", [
            { x: s, y: h },
            { x: s + b, y: h },
            { x: s + b, y: 0 },
            { x: s, y: 0 }
          ]);
          this.drawCompletedRectLabels(s, b, h, `${b} \xD7 ${h} = ${o.targetArea} sq ft`);
        }
      } else if (o.kind === "triangle") {
        if (this.phase === "duplicate") {
          this.createClothPiece("tri_orig", [
            { x: 0, y: h },
            { x: b, y: h },
            { x: s, y: 0 }
          ]);
          this.drawDimensionLabels();
          this.drawGuideHints();
        } else if (this.phase === "slice") {
          this.createClothPiece("tri_orig", [
            { x: 0, y: h },
            { x: b, y: h },
            { x: s, y: 0 }
          ]);
          this.createClothPiece(
            "tri_twin",
            [
              { x: b, y: h },
              { x: b + s, y: 0 },
              { x: s, y: 0 }
            ],
            { tintWash: "rgba(65, 145, 215, 0.14)" }
          );
          this.drawDimensionLabels();
          this.drawGuideHints();
        } else if (this.phase === "snap") {
          this.setupParallelogramSnapPieces(b, h, s, true);
        } else if (this.phase === "halve" || this.phase === "complete") {
          this.createClothPiece("rect_full", [
            { x: s, y: h },
            { x: s + b, y: h },
            { x: s + b, y: 0 },
            { x: s, y: 0 }
          ]);
          if (this.phase === "halve") {
            const p1 = this.ftToWorld(s, 0);
            const p2 = this.ftToWorld(s + b, h);
            this.guideGraphics.lineStyle(3, 2850244, 0.85);
            this.drawDashedLine(this.guideGraphics, p1.x, p1.y, p2.x, p2.y, 10, 7);
            this.drawCompletedRectLabels(s, b, h, `2 Triangles = ${b * h} sq ft`);
          } else {
            const p1 = this.ftToWorld(s, 0);
            const p2 = this.ftToWorld(s + b, h);
            const p3 = this.ftToWorld(s + b, 0);
            this.guideGraphics.fillStyle(1981530, 0.35);
            this.guideGraphics.beginPath();
            this.guideGraphics.moveTo(p1.x, p1.y);
            this.guideGraphics.lineTo(p3.x, p3.y);
            this.guideGraphics.lineTo(p2.x, p2.y);
            this.guideGraphics.closePath();
            this.guideGraphics.fillPath();
            this.drawCompletedRectLabels(s, b, h, `\xBD \xD7 ${b} \xD7 ${h} = ${o.targetArea} sq ft`);
          }
        }
      } else if (o.kind === "trapezoid" || o.kind === "multipanel") {
        const topB = o.topBase ?? b - 2 * s;
        if (o.kind === "multipanel" && this.phase === "trim_bolt") {
          this.createClothPiece("bolt_tri_l", [
            { x: 0, y: 0 },
            { x: s, y: 0 },
            { x: 0, y: h }
          ], { tintWash: "rgba(210, 150, 50, 0.14)" });
          this.createClothPiece("bolt_tri_r", [
            { x: b - s, y: 0 },
            { x: b, y: 0 },
            { x: b, y: h }
          ], { tintWash: "rgba(210, 150, 50, 0.14)" });
          this.createClothPiece("bolt_trap", [
            { x: 0, y: h },
            { x: b, y: h },
            { x: b - s, y: 0 },
            { x: s, y: 0 }
          ]);
          const g = this.guideGraphics;
          g.lineStyle(3, 2850244, 0.9);
          const lTop = this.ftToWorld(s, 0);
          const lBot = this.ftToWorld(0, h);
          const rTop = this.ftToWorld(b - s, 0);
          const rBot = this.ftToWorld(b, h);
          this.drawDashedLine(g, lTop.x, lTop.y, lBot.x, lBot.y, 8, 6);
          this.drawDashedLine(g, rTop.x, rTop.y, rBot.x, rBot.y, 8, 6);
          this.addCanvasLabel(
            this.ftToWorld(b / 2, -0.55).x,
            this.ftToWorld(b / 2, -0.55).y,
            `Single Narrow Bolt: ${b} ft \xD7 ${h} ft = ${b * h} sq ft`,
            "#ffffff",
            "#1b3650"
          );
          this.addCanvasLabel(
            this.ftToWorld(s * 0.35, h * 0.32).x,
            this.ftToWorld(s * 0.35, h * 0.32).y,
            "6 sq ft",
            "#1b3650",
            "#f6eedc"
          );
          this.addCanvasLabel(
            this.ftToWorld(b - s * 0.35, h * 0.32).x,
            this.ftToWorld(b - s * 0.35, h * 0.32).y,
            "6 sq ft",
            "#1b3650",
            "#f6eedc"
          );
          this.addCanvasLabel(
            this.ftToWorld(b / 2, h * 0.55).x,
            this.ftToWorld(b / 2, h * 0.55).y,
            "Massive Trapezoid (44 sq ft)",
            "#1b3650",
            "#f6eedc"
          );
        } else if (this.phase === "slice") {
          if (o.kind === "multipanel") {
            this.drawTrimmedCornerBadge();
          }
          const leftPts = [
            { x: 0, y: h },
            { x: s, y: h },
            { x: s, y: 0 }
          ];
          const rightPts = [
            { x: b - s, y: h },
            { x: b, y: h },
            { x: b - s, y: 0 }
          ];
          if (!this.leftAltSliced && !this.rightAltSliced) {
            this.createClothPiece("trap_whole", [
              { x: 0, y: h },
              { x: b, y: h },
              { x: b - s, y: 0 },
              { x: s, y: 0 }
            ]);
          } else if (this.leftAltSliced && !this.rightAltSliced) {
            const wingL = this.createClothPiece("wing_l", leftPts, { depth: 16 });
            wingL.sprite.x -= 14;
            this.createClothPiece("trap_rem", [
              { x: s, y: h },
              { x: b, y: h },
              { x: b - s, y: 0 },
              { x: s, y: 0 }
            ]);
          } else if (!this.leftAltSliced && this.rightAltSliced) {
            this.createClothPiece("trap_rem", [
              { x: 0, y: h },
              { x: b - s, y: h },
              { x: b - s, y: 0 },
              { x: s, y: 0 }
            ]);
            const wingR = this.createClothPiece("wing_r", rightPts, { depth: 16 });
            wingR.sprite.x += 14;
          }
          this.drawDimensionLabels();
          this.drawGuideHints();
        } else if (this.phase === "snap") {
          if (o.kind === "multipanel") {
            this.drawTrimmedCornerBadge();
          }
          this.setupTrapezoidSnapPieces(b, topB, h, s);
        } else if (this.phase === "complete") {
          if (o.kind === "multipanel") {
            this.drawTrimmedCornerBadge();
          }
          const rectW = (b + topB) / 2;
          this.createClothPiece("trap_rect_done", [
            { x: s, y: h },
            { x: s + rectW, y: h },
            { x: s + rectW, y: 0 },
            { x: s, y: 0 }
          ]);
          const areaTrap = rectW * h;
          const summary = o.kind === "multipanel" ? `Trapezoid ${areaTrap} + 2 Triangles 12 = 56 sq ft` : `${rectW} ft \xD7 ${h} ft = ${areaTrap} sq ft`;
          this.drawCompletedRectLabels(s, rectW, h, summary);
        }
      }
      if (this.phase === "slice") {
        const topLeft = this.ftToWorld(s, -0.45);
        this.shearsSprite.setVisible(true).setPosition(topLeft.x, topLeft.y).setRotation(0);
      } else {
        this.shearsSprite.setVisible(false);
      }
    }
    drawTrimmedCornerBadge() {
      const o = this.currentOrder;
      const mid = this.ftToWorld(o.base / 2, -1.05);
      this.addCanvasLabel(
        mid.x,
        mid.y,
        "Trimmed Corner Panels: 2 \xD7 (\xBD \xD7 3 \xD7 4) = 12 sq ft  \u2713",
        "#eafff4",
        "#1e6b48"
      );
    }
    setupParallelogramSnapPieces(b, h, s, isTriPair) {
      if (this.activeSliceSide === "left") {
        this.createClothPiece("para_body", [
          { x: s, y: h },
          { x: b, y: h },
          { x: b + s, y: 0 },
          { x: s, y: 0 }
        ]);
        const over = this.createClothPiece(
          "overhang",
          [
            { x: 0, y: h },
            { x: s, y: h },
            { x: s, y: 0 }
          ],
          { draggable: true, depth: 20, tintWash: isTriPair ? "rgba(65, 145, 215, 0.1)" : void 0 }
        );
        over.sprite.x -= 16;
        over.homeX = over.sprite.x;
        over.snapTargetX = over.homeX + 16 + b * this.unitPx;
        over.snapTargetY = over.homeY;
        const g = this.guideGraphics;
        const p1 = this.ftToWorld(b, h);
        const p2 = this.ftToWorld(b + s, h);
        const p3 = this.ftToWorld(b + s, 0);
        g.fillStyle(4826864, 0.16);
        g.beginPath();
        g.moveTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.lineTo(p3.x, p3.y);
        g.closePath();
        g.fillPath();
        g.lineStyle(3, 2850244, 0.9);
        this.drawDashedLine(g, p1.x, p1.y, p2.x, p2.y, 8, 6);
        this.drawDashedLine(g, p2.x, p2.y, p3.x, p3.y, 8, 6);
        this.drawDashedLine(g, p3.x, p3.y, p1.x, p1.y, 8, 6);
        const ghostCenter = this.ftToWorld(b + s * 0.62, h * 0.66);
        this.addCanvasLabel(ghostCenter.x, ghostCenter.y, "Snap Here", "#ffffff", "#2b7dc4");
      } else {
        this.createClothPiece("para_body", [
          { x: 0, y: h },
          { x: b, y: h },
          { x: b, y: 0 },
          { x: s, y: 0 }
        ]);
        const over = this.createClothPiece(
          "overhang",
          [
            { x: b, y: h },
            { x: b + s, y: 0 },
            { x: b, y: 0 }
          ],
          { draggable: true, depth: 20 }
        );
        over.sprite.x += 16;
        over.homeX = over.sprite.x;
        over.snapTargetX = over.homeX - 16 - b * this.unitPx;
        over.snapTargetY = over.homeY;
        const g = this.guideGraphics;
        const p1 = this.ftToWorld(0, h);
        const p2 = this.ftToWorld(s, 0);
        const p3 = this.ftToWorld(0, 0);
        g.fillStyle(4826864, 0.16);
        g.beginPath();
        g.moveTo(p1.x, p1.y);
        g.lineTo(p2.x, p2.y);
        g.lineTo(p3.x, p3.y);
        g.closePath();
        g.fillPath();
        g.lineStyle(3, 2850244, 0.9);
        this.drawDashedLine(g, p1.x, p1.y, p2.x, p2.y, 8, 6);
        this.drawDashedLine(g, p2.x, p2.y, p3.x, p3.y, 8, 6);
        this.drawDashedLine(g, p3.x, p3.y, p1.x, p1.y, 8, 6);
        const ghostCenter = this.ftToWorld(s * 0.35, h * 0.35);
        this.addCanvasLabel(ghostCenter.x, ghostCenter.y, "Snap Here", "#ffffff", "#2b7dc4");
      }
    }
    setupTrapezoidSnapPieces(b, topB, h, s) {
      this.createClothPiece("trap_core", [
        { x: s, y: h },
        { x: b - s, y: h },
        { x: b - s, y: 0 },
        { x: s, y: 0 }
      ]);
      this.createClothPiece("wing_r_fixed", [
        { x: b - s, y: h },
        { x: b, y: h },
        { x: b - s, y: 0 }
      ]);
      const wingL = this.createClothPiece(
        "wing_l_move",
        [
          { x: 0, y: h },
          { x: s, y: h },
          { x: s, y: 0 }
        ],
        { draggable: true, depth: 20 }
      );
      wingL.sprite.x -= 18;
      wingL.homeX = wingL.sprite.x;
      const targetWorld = this.ftToWorld(b - s + s / 2, h / 2);
      wingL.snapTargetX = targetWorld.x;
      wingL.snapTargetY = targetWorld.y;
      wingL.snapTargetRot = Math.PI;
      const g = this.guideGraphics;
      const p1 = this.ftToWorld(b - s, 0);
      const p2 = this.ftToWorld(b, 0);
      const p3 = this.ftToWorld(b, h);
      g.fillStyle(4826864, 0.16);
      g.beginPath();
      g.moveTo(p1.x, p1.y);
      g.lineTo(p2.x, p2.y);
      g.lineTo(p3.x, p3.y);
      g.closePath();
      g.fillPath();
      g.lineStyle(3, 2850244, 0.9);
      this.drawDashedLine(g, p1.x, p1.y, p2.x, p2.y, 8, 6);
      this.drawDashedLine(g, p2.x, p2.y, p3.x, p3.y, 8, 6);
      this.drawDashedLine(g, p3.x, p3.y, p1.x, p1.y, 8, 6);
      const ghostCenter = this.ftToWorld(b - s * 0.35, h * 0.35);
      this.addCanvasLabel(ghostCenter.x, ghostCenter.y, "Pair & Snap", "#ffffff", "#2b7dc4");
      const coreMid = this.ftToWorld(s + topB / 2, h * 0.5);
      this.addCanvasLabel(coreMid.x, coreMid.y, `${topB} \xD7 ${h} Core`, "#1b3650", "#f6eedc");
    }
    drawDimensionLabels() {
      const o = this.currentOrder;
      const b = o.base;
      const h = o.height;
      const s = o.shearOffset;
      const slant = slantLength(s, h);
      const botMid = this.ftToWorld(b / 2, h + 0.45);
      this.addCanvasLabel(
        botMid.x,
        botMid.y,
        o.kind === "trapezoid" || o.kind === "multipanel" ? `b\u2081 = ${b} ft` : `base = ${b} ft`,
        "#ffffff",
        "#1b3650"
      );
      if (o.topBase !== void 0) {
        const topMid = this.ftToWorld(b / 2, -0.45);
        this.addCanvasLabel(topMid.x, topMid.y, `b\u2082 = ${o.topBase} ft`, "#ffffff", "#1b3650");
      }
      const slantMid = this.ftToWorld(s * 0.42 - 0.65, h * 0.5);
      this.addCanvasLabel(slantMid.x, slantMid.y, `slant ${slant} ft`, "#fff0f0", "#7a3535");
      const hPos = this.ftToWorld(s + 0.68, h * 0.5);
      this.addCanvasLabel(hPos.x, hPos.y, `h = ${h} ft (90\xB0)`, "#eef8ff", "#2b7dc4");
    }
    drawGuideHints() {
      const o = this.currentOrder;
      const h = o.height;
      const s = o.shearOffset;
      const g = this.guideGraphics;
      g.clear();
      const drawAltitudeHint = (xFt, strong) => {
        const top = this.ftToWorld(xFt, 0);
        const bot = this.ftToWorld(xFt, h);
        g.lineStyle(strong ? 3 : 2, 2850244, strong ? 0.8 : 0.42);
        this.drawDashedLine(g, top.x, top.y, bot.x, bot.y, 9, 7);
        const sq = Math.max(10, Math.round(this.unitPx * 0.24));
        g.lineStyle(2, 2850244, strong ? 0.9 : 0.55);
        g.strokeRect(bot.x, bot.y - sq, sq, sq);
      };
      if (o.kind === "trapezoid" || o.kind === "multipanel") {
        if (!this.leftAltSliced) drawAltitudeHint(s, Boolean(o.showGuideHint));
        if (!this.rightAltSliced) drawAltitudeHint(o.base - s, Boolean(o.showGuideHint));
      } else {
        drawAltitudeHint(s, Boolean(o.showGuideHint));
      }
    }
    drawCompletedRectLabels(startXFt, rectWFt, hFt, text) {
      const top = this.ftToWorld(startXFt + rectWFt / 2, -0.45);
      const left = this.ftToWorld(startXFt - 0.75, hFt / 2);
      const center = this.ftToWorld(startXFt + rectWFt / 2, hFt / 2);
      this.addCanvasLabel(top.x, top.y, `width = ${rectWFt} ft`, "#ffffff", "#1b3650");
      this.addCanvasLabel(left.x, left.y, `h = ${hFt} ft`, "#eef8ff", "#2b7dc4");
      this.addCanvasLabel(center.x, center.y, text, "#ffffff", "#1e6b48", 17);
      const sq = Math.max(12, Math.round(this.unitPx * 0.26));
      const bl = this.ftToWorld(startXFt, hFt);
      this.guideGraphics.lineStyle(2.5, 2850244, 0.95);
      this.guideGraphics.strokeRect(bl.x, bl.y - sq, sq, sq);
    }
    addCanvasLabel(x, y, text, fg, bg, fontSize = 13) {
      const label = this.add.text(x, y, text, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: `${fontSize}px`,
        color: fg,
        backgroundColor: bg,
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5, 0.5);
      this.labelGroup.add(label);
    }
    updateLiveCutFeedback() {
      const g = this.cutGraphics;
      g.clear();
      const dx = this.dragCurrent.x - this.dragStart.x;
      const dy = this.dragCurrent.y - this.dragStart.y;
      const dist = Math.hypot(dx, dy);
      const angleRad = Math.atan2(dy, dx) + Math.PI / 2;
      this.shearsSprite.setVisible(true).setPosition(this.dragCurrent.x, this.dragCurrent.y).setRotation(dist > 8 ? angleRad : 0);
      if (dist < 14) return;
      const angleToBase = computeAngleToBaseDeg(this.dragStart, this.dragCurrent);
      const errDeg = perpendicularErrorDeg(this.dragStart, this.dragCurrent);
      const acc = accuracyFromErrorDeg(errDeg);
      const isBad = errDeg > 12;
      const color = isBad ? 14239816 : 3906280;
      g.lineStyle(4, color, 0.95);
      this.drawDashedLine(g, this.dragStart.x, this.dragStart.y, this.dragCurrent.x, this.dragCurrent.y, 10, 6);
      const baseY = this.ftToWorld(0, this.currentOrder.height).y;
      const crossX = segmentIntersectHorizontal(this.dragStart, this.dragCurrent, baseY);
      if (!isBad && crossX !== null) {
        const sq = Math.max(12, Math.round(this.unitPx * 0.28));
        g.lineStyle(3, 6078719, 1);
        g.strokeRect(crossX, baseY - sq, sq, sq);
      }
      const status = isBad ? "Slant angle! Aim straight down (90\xB0)" : errDeg <= 3 ? "Perfect 90\xB0 true altitude!" : "True perpendicular altitude!";
      this.ui.updateChalkMeter(angleToBase, acc, isBad, status);
      const now = this.time.now;
      if (now - this.lastChalkSoundAt > 240) {
        this.lastChalkSoundAt = now;
        loftAudio.play("chalk", { volume: 0.25, jitter: 0.1 });
      }
    }
    evaluateSliceCut() {
      this.cutGraphics.clear();
      const dist = Math.hypot(
        this.dragCurrent.x - this.dragStart.x,
        this.dragCurrent.y - this.dragStart.y
      );
      if (dist < 36) {
        this.ui.updateChalkMeter(null, 0, false, "Drag all the way across the canvas");
        return;
      }
      const o = this.currentOrder;
      const topY = this.ftToWorld(0, 0).y;
      const botY = this.ftToWorld(0, o.height).y;
      if (!segmentCrossesBand(this.dragStart, this.dragCurrent, topY, botY)) {
        this.ui.showToast("Drag the shears from the top edge all the way to the base!", "info", 2e3);
        return;
      }
      const angleToBase = computeAngleToBaseDeg(this.dragStart, this.dragCurrent);
      const errDeg = perpendicularErrorDeg(this.dragStart, this.dragCurrent);
      const acc = accuracyFromErrorDeg(errDeg);
      if (errDeg > 12) {
        this.triggerBadCut(
          `Slant Cut (${angleToBase.toFixed(0)}\xB0)! Never cut along the slant \u2014 slice straight down at 90\xB0 for true height.`
        );
        return;
      }
      const midY = (topY + botY) / 2;
      const cutWorldX = segmentIntersectHorizontal(this.dragStart, this.dragCurrent, midY) ?? (this.dragStart.x + this.dragCurrent.x) / 2;
      const cutXFt = (cutWorldX - this.originX) / this.unitPx;
      if (o.kind === "parallelogram" || o.kind === "triangle") {
        const leftZone = cutXFt >= 0.2 && cutXFt <= o.shearOffset + 1.8;
        const rightZone = cutXFt >= o.base - 1.5 && cutXFt <= o.base + o.shearOffset - 0.2;
        if (!leftZone && !rightZone) {
          this.triggerBadCut(
            "Missed the overhang altitude! Slice straight down from a corner vertex to separate the overhang triangle."
          );
          return;
        }
        this.activeSliceSide = leftZone ? "left" : "right";
        const cutX = this.activeSliceSide === "left" ? o.shearOffset : o.base;
        this.executeCleanSlice(cutX, acc, angleToBase);
      } else if (o.kind === "trapezoid" || o.kind === "multipanel") {
        const leftAlt = o.shearOffset;
        const rightAlt = o.base - o.shearOffset;
        const nearLeft = Math.abs(cutXFt - leftAlt) <= 1.75;
        const nearRight = Math.abs(cutXFt - rightAlt) <= 1.75;
        if (nearLeft && !this.leftAltSliced) {
          this.leftAltSliced = true;
          this.executeCleanSlice(leftAlt, acc, angleToBase);
        } else if (nearRight && !this.rightAltSliced) {
          this.rightAltSliced = true;
          this.executeCleanSlice(rightAlt, acc, angleToBase);
        } else {
          this.triggerBadCut(
            "Slice straight down from the top-left or top-right corner of the trapezoid!"
          );
        }
      }
    }
    executeCleanSlice(cutXFt, acc, angleDeg) {
      this.orderAccuracySamples.push(acc);
      this.lastAccuracyPct = acc;
      loftAudio.play("snip");
      loftAudio.play("slice", { volume: 0.7 });
      navigator.vibrate?.(15);
      const top = this.ftToWorld(cutXFt, 0);
      const bot = this.ftToWorld(cutXFt, this.currentOrder.height);
      this.spawnChalkBurst(top.x, top.y, bot.x, bot.y, 24);
      this.tweens.add({
        targets: this.shearsSprite,
        scaleX: 0.36,
        scaleY: 0.52,
        duration: 85,
        yoyo: true
      });
      this.ui.updateChalkMeter(angleDeg, acc, false, `Clean 90\xB0 slice! (${acc}% accuracy)`);
      const o = this.currentOrder;
      if (o.kind === "trapezoid" || o.kind === "multipanel") {
        const remaining = (this.leftAltSliced ? 0 : 1) + (this.rightAltSliced ? 0 : 1);
        if (remaining > 0) {
          this.ui.showToast("Clean 90\xB0 altitude slice! Now slice the other perpendicular altitude.", "success", 2e3);
          this.rebuildCurrentPhaseVisuals();
          this.ui.updatePhaseUI(o, "slice", remaining);
          return;
        }
      }
      this.phase = "snap";
      this.rebuildCurrentPhaseVisuals();
      this.ui.updatePhaseUI(o, "snap");
      this.ui.showToast("Crisp perpendicular cut! Drag or tap the overhang to snap it into a rectangle.", "success", 2200);
    }
    triggerBadCut(reason) {
      const wastePenalty = 8;
      this.orderWaste += wastePenalty;
      this.fabricWaste += wastePenalty;
      this.boltRemaining = Math.max(0, this.boltRemaining - wastePenalty);
      loftAudio.play("error");
      navigator.vibrate?.([20, 30, 20]);
      this.cameras.main.shake(140, 45e-4);
      this.cutGraphics.clear();
      this.cutGraphics.lineStyle(5, 13711416, 0.95);
      this.cutGraphics.beginPath();
      this.cutGraphics.moveTo(this.dragStart.x, this.dragStart.y);
      this.cutGraphics.lineTo(this.dragCurrent.x, this.dragCurrent.y);
      this.cutGraphics.strokePath();
      this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
      this.ui.updateChalkMeter(
        computeAngleToBaseDeg(this.dragStart, this.dragCurrent),
        20,
        true,
        `Ill-fitting cut! -${wastePenalty} sq ft wasted`
      );
      this.ui.showToast(`${reason} (-${wastePenalty} sq ft cloth wasted)`, "error", 3e3);
      if (this.badCutResetTimer) {
        this.badCutResetTimer.remove(false);
      }
      this.badCutResetTimer = this.time.delayedCall(950, () => {
        this.cutGraphics.clear();
        this.badCutResetTimer = null;
      });
    }
    performContextAction() {
      const o = this.currentOrder;
      if (this.phase === "trim_bolt" && o.kind === "multipanel") {
        loftAudio.play("snip");
        loftAudio.play("slice");
        const lTop = this.ftToWorld(o.shearOffset, 0);
        const lBot = this.ftToWorld(0, o.height);
        const rTop = this.ftToWorld(o.base - o.shearOffset, 0);
        const rBot = this.ftToWorld(o.base, o.height);
        this.spawnChalkBurst(lTop.x, lTop.y, lBot.x, lBot.y, 16);
        this.spawnChalkBurst(rTop.x, rTop.y, rBot.x, rBot.y, 16);
        this.phase = "slice";
        this.rebuildCurrentPhaseVisuals();
        this.ui.updatePhaseUI(o, "slice", 2);
        this.ui.showToast(
          "Two 3\xD74 corner triangles trimmed (12 sq ft)! Now slice both 90\xB0 altitudes of the massive trapezoid.",
          "success",
          2600
        );
        return;
      }
      if (this.phase === "duplicate" && o.kind === "triangle") {
        loftAudio.play("snap");
        this.phase = "slice";
        this.rebuildCurrentPhaseVisuals();
        const twin = this.pieces.find((p) => p.id === "tri_twin");
        if (twin) {
          const destX = twin.sprite.x;
          const destY = twin.sprite.y;
          twin.sprite.setPosition(destX + 70, destY - 40).setRotation(Math.PI * 0.65).setAlpha(0.3);
          this.tweens.add({
            targets: twin.sprite,
            x: destX,
            y: destY,
            rotation: 0,
            alpha: 1,
            duration: 360,
            ease: "Back.easeOut"
          });
        }
        this.ui.updatePhaseUI(o, "slice");
        this.ui.showToast(
          "Duplicated & flipped into a parallelogram! Now slice straight down along the 90\xB0 altitude.",
          "info",
          2500
        );
        return;
      }
      if (this.phase === "snap") {
        this.trySnapNextPiece();
        return;
      }
      if (this.phase === "halve" && o.kind === "triangle") {
        loftAudio.play("snip");
        loftAudio.play("snap");
        this.completeOrder();
      }
    }
    findDraggablePieceAt(x, y) {
      for (let i = this.pieces.length - 1; i >= 0; i--) {
        const p = this.pieces[i];
        if (!p.draggable || p.snapped) continue;
        const bounds = p.sprite.getBounds();
        if (import_phaser2.default.Geom.Rectangle.Contains(bounds, x, y)) {
          return p;
        }
      }
      return null;
    }
    isPointerOverAnyPiece(x, y) {
      for (const p of this.pieces) {
        if (import_phaser2.default.Geom.Rectangle.Contains(p.sprite.getBounds(), x, y)) {
          return true;
        }
      }
      return false;
    }
    trySnapNextPiece() {
      const next = this.pieces.find((p) => p.draggable && !p.snapped);
      if (next) {
        this.snapPiece(next);
      }
    }
    snapPiece(piece) {
      if (piece.snapped) return;
      piece.snapped = true;
      piece.draggable = false;
      const tx = piece.snapTargetX ?? piece.homeX;
      const ty = piece.snapTargetY ?? piece.homeY;
      const trot = piece.snapTargetRot ?? 0;
      loftAudio.play("snap");
      navigator.vibrate?.(18);
      this.tweens.add({
        targets: piece.sprite,
        x: tx,
        y: ty,
        rotation: trot,
        duration: 240,
        ease: "Back.easeOut",
        onComplete: () => {
          this.spawnChalkBurst(tx - 24, ty - 24, tx + 24, ty + 24, 18);
          const allSnapped = this.pieces.every((p) => !p.draggable || p.snapped);
          if (!allSnapped) return;
          if (this.currentOrder.kind === "triangle") {
            this.phase = "halve";
            this.rebuildCurrentPhaseVisuals();
            this.ui.updatePhaseUI(this.currentOrder, "halve");
            this.ui.showToast(
              `Clean ${this.currentOrder.base}\xD7${this.currentOrder.height} rectangle formed! Tap Halve Sail (\xF7 2) for one triangle.`,
              "success",
              2600
            );
          } else {
            this.completeOrder();
          }
        }
      });
    }
    completeOrder() {
      this.phase = "complete";
      const o = this.currentOrder;
      this.rebuildCurrentPhaseVisuals();
      this.ui.updatePhaseUI(o, "complete");
      const avgAcc = this.orderAccuracySamples.length > 0 ? Math.round(
        this.orderAccuracySamples.reduce((a, b) => a + b, 0) / this.orderAccuracySamples.length
      ) : 100;
      const wastePenaltyCoins = this.orderWaste * 3;
      const accuracyBonus = Math.round(avgAcc / 100 * 30);
      const profitEarned = Math.max(30, o.baseReward + accuracyBonus - wastePenaltyCoins);
      this.totalProfit += profitEarned;
      const prev = this.saveData.records[o.id];
      this.saveData.records[o.id] = {
        completed: true,
        bestProfit: Math.max(prev?.bestProfit ?? 0, profitEarned),
        bestAccuracy: Math.max(prev?.bestAccuracy ?? 0, avgAcc)
      };
      this.saveData.totalProfit = Math.max(this.saveData.totalProfit, this.totalProfit);
      void persistLoftSave(this.saveData);
      this.ui.updateStats(this.boltRemaining, this.fabricWaste, this.totalProfit);
      this.ui.renderOrdersList(this.saveData, o.id);
      const stampPos = this.ftToWorld(o.shearOffset + Math.min(o.base, 8) - 0.9, o.height - 0.9);
      this.stampSprite.setPosition(stampPos.x, stampPos.y).setScale(1.1).setAlpha(0).setRotation(-0.18).setVisible(true);
      loftAudio.play("stamp");
      this.tweens.add({
        targets: this.stampSprite,
        scale: 0.34,
        alpha: 0.96,
        duration: 240,
        ease: "Cubic.easeIn",
        onComplete: () => {
          loftAudio.play("coin");
          this.spawnCoinBurst(stampPos.x, stampPos.y);
        }
      });
      const isLast = o.id >= SAIL_ORDERS.length;
      this.time.delayedCall(620, () => {
        if (this.phase === "complete") {
          this.ui.showOrderComplete(o, avgAcc, this.orderWaste, profitEarned, isLast);
        }
      });
    }
    spawnChalkBurst(x0, y0, x1, y1, count) {
      for (let i = 0; i < count; i++) {
        const t = i / Math.max(1, count - 1);
        const px = import_phaser2.default.Math.Linear(x0, x1, t) + import_phaser2.default.Math.Between(-6, 6);
        const py = import_phaser2.default.Math.Linear(y0, y1, t) + import_phaser2.default.Math.Between(-6, 6);
        const dot = this.add.image(px, py, "chalk_dot").setDepth(42).setScale(import_phaser2.default.Math.FloatBetween(0.25, 0.7)).setAlpha(0.85);
        this.tweens.add({
          targets: dot,
          x: px + import_phaser2.default.Math.Between(-24, 24),
          y: py + import_phaser2.default.Math.Between(-20, 20),
          alpha: 0,
          scale: 0.1,
          duration: import_phaser2.default.Math.Between(360, 620),
          ease: "Quad.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    spawnCoinBurst(cx, cy) {
      for (let i = 0; i < 8; i++) {
        const angle = i / 8 * Math.PI * 2;
        const startX = cx + Math.cos(angle) * 28;
        const startY = cy + Math.sin(angle) * 28;
        const coin = this.add.image(startX, startY, "brass_coin").setDepth(52).setScale(0.14);
        this.tweens.add({
          targets: coin,
          x: cx + Math.cos(angle) * import_phaser2.default.Math.Between(65, 115),
          y: cy + Math.sin(angle) * import_phaser2.default.Math.Between(55, 95) - 18,
          rotation: import_phaser2.default.Math.FloatBetween(-2, 2),
          alpha: 0,
          duration: 680,
          ease: "Cubic.easeOut",
          onComplete: () => coin.destroy()
        });
      }
    }
    drawDashedLine(g, x0, y0, x1, y1, dashLen, gapLen) {
      const dx = x1 - x0;
      const dy = y1 - y0;
      const total = Math.hypot(dx, dy);
      if (total < 1) return;
      const ux = dx / total;
      const uy = dy / total;
      let dist = 0;
      while (dist < total) {
        const segEnd = Math.min(total, dist + dashLen);
        g.beginPath();
        g.moveTo(x0 + ux * dist, y0 + uy * dist);
        g.lineTo(x0 + ux * segEnd, y0 + uy * segEnd);
        g.strokePath();
        dist = segEnd + gapLen;
      }
    }
    update(_time, delta) {
      this.idleTime += delta * 1e-3;
      if (this.screenMode === "title" && this.shearsSprite.visible) {
        const s = this.currentOrder.shearOffset;
        const top = this.ftToWorld(s, 0);
        const bot = this.ftToWorld(s, this.currentOrder.height);
        const t = (Math.sin(this.idleTime * 1.4) + 1) * 0.5;
        this.shearsSprite.setPosition(top.x, import_phaser2.default.Math.Linear(top.y - 12, bot.y - 16, t));
      }
    }
    // Deterministic helpers exposed to window.game for automated testing
    performAutoCleanSlice() {
      if (this.phase !== "slice") return;
      const o = this.currentOrder;
      if (o.kind === "trapezoid" || o.kind === "multipanel") {
        if (!this.leftAltSliced) {
          this.leftAltSliced = true;
          this.executeCleanSlice(o.shearOffset, 100, 90);
        } else if (!this.rightAltSliced) {
          this.rightAltSliced = true;
          this.executeCleanSlice(o.base - o.shearOffset, 100, 90);
        }
      } else {
        this.activeSliceSide = "left";
        this.executeCleanSlice(o.shearOffset, 100, 90);
      }
    }
    performAutoSnap() {
      if (this.phase !== "snap") return;
      this.trySnapNextPiece();
    }
    getStateSnapshot() {
      const completedCount = Object.values(this.saveData.records).filter((r) => r.completed).length;
      return {
        screen: this.screenMode,
        orderId: this.currentOrder.id,
        orderName: this.currentOrder.name,
        phase: this.phase,
        score: this.totalProfit,
        profit: this.totalProfit,
        boltRemaining: this.boltRemaining,
        fabricWaste: this.fabricWaste,
        orderWaste: this.orderWaste,
        accuracyPct: this.lastAccuracyPct,
        lives: Math.max(0, Math.ceil(this.boltRemaining / 30)),
        player: {
          x: Math.round(this.shearsSprite.x),
          y: Math.round(this.shearsSprite.y)
        },
        completedOrders: completedCount
      };
    }
  };

  // src/main.ts
  function bootGame() {
    const config = {
      type: import_phaser3.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#5c3f24",
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        autoCenter: import_phaser3.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [BootScene, LoftScene]
    };
    const game = new import_phaser3.default.Game(config);
    const getLoft = () => {
      const s = game.scene.getScene("LoftScene");
      return s && s.scene.isActive() ? s : null;
    };
    const handle = {
      get state() {
        const loft = getLoft();
        if (!loft) {
          return {
            screen: "title",
            orderId: 1,
            orderName: "Harbor Jib",
            phase: "slice",
            score: 0,
            profit: 0,
            boltRemaining: 180,
            fabricWaste: 0,
            orderWaste: 0,
            accuracyPct: 100,
            lives: 6,
            player: { x: 0, y: 0 },
            completedOrders: 0
          };
        }
        return loft.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = 1e3 / 60;
        for (let i = 0; i < steps; i++) {
          game.step(performance.now() + i * dt, dt);
        }
      },
      pause() {
        game.scene.pause("LoftScene");
      },
      resume() {
        game.scene.resume("LoftScene");
      },
      startOrder(orderId) {
        const loft = getLoft();
        if (loft) {
          loft.startPlayFromTitle();
          loft.loadOrder(orderId);
        }
      },
      performContextAction() {
        getLoft()?.performContextAction();
      },
      performAutoCleanSlice() {
        getLoft()?.performAutoCleanSlice();
      },
      performAutoSnap() {
        getLoft()?.performAutoSnap();
      }
    };
    window.game = handle;
    game.events.once(import_phaser3.default.Core.Events.READY, () => {
      game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    });
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(bootGame).catch(bootGame);
  } else {
    bootGame();
  }
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUJnSEZaYy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9vdFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9Mb2Z0U2NlbmUudHMiLCAiLi4vc3JjL2dlb21ldHJ5LnRzIiwgIi4uL3NyYy9vcmRlcnMudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJvb3RTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Jvb3RTY2VuZSc7XG5pbXBvcnQgeyBMb2Z0U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Mb2Z0U2NlbmUnO1xuaW1wb3J0IHsgR2FtZUhhbmRsZSwgR2FtZVN0YXRlU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gYm9vdEdhbWUoKTogdm9pZCB7XG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyM1YzNmMjQnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtCb290U2NlbmUsIExvZnRTY2VuZV0sXG4gIH07XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gIGNvbnN0IGdldExvZnQgPSAoKTogTG9mdFNjZW5lIHwgbnVsbCA9PiB7XG4gICAgY29uc3QgcyA9IGdhbWUuc2NlbmUuZ2V0U2NlbmUoJ0xvZnRTY2VuZScpO1xuICAgIHJldHVybiBzICYmIHMuc2NlbmUuaXNBY3RpdmUoKSA/IChzIGFzIExvZnRTY2VuZSkgOiBudWxsO1xuICB9O1xuXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgY29uc3QgbG9mdCA9IGdldExvZnQoKTtcbiAgICAgIGlmICghbG9mdCkge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgICAgICBvcmRlcklkOiAxLFxuICAgICAgICAgIG9yZGVyTmFtZTogJ0hhcmJvciBKaWInLFxuICAgICAgICAgIHBoYXNlOiAnc2xpY2UnLFxuICAgICAgICAgIHNjb3JlOiAwLFxuICAgICAgICAgIHByb2ZpdDogMCxcbiAgICAgICAgICBib2x0UmVtYWluaW5nOiAxODAsXG4gICAgICAgICAgZmFicmljV2FzdGU6IDAsXG4gICAgICAgICAgb3JkZXJXYXN0ZTogMCxcbiAgICAgICAgICBhY2N1cmFjeVBjdDogMTAwLFxuICAgICAgICAgIGxpdmVzOiA2LFxuICAgICAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwIH0sXG4gICAgICAgICAgY29tcGxldGVkT3JkZXJzOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgICAgcmV0dXJuIGxvZnQuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSAxMDAwIC8gNjA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgZ2FtZS5zdGVwKHBlcmZvcm1hbmNlLm5vdygpICsgaSAqIGR0LCBkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ0xvZnRTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0xvZnRTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRPcmRlcihvcmRlcklkOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IGxvZnQgPSBnZXRMb2Z0KCk7XG4gICAgICBpZiAobG9mdCkge1xuICAgICAgICBsb2Z0LnN0YXJ0UGxheUZyb21UaXRsZSgpO1xuICAgICAgICBsb2Z0LmxvYWRPcmRlcihvcmRlcklkKTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBlcmZvcm1Db250ZXh0QWN0aW9uKCkge1xuICAgICAgZ2V0TG9mdCgpPy5wZXJmb3JtQ29udGV4dEFjdGlvbigpO1xuICAgIH0sXG4gICAgcGVyZm9ybUF1dG9DbGVhblNsaWNlKCkge1xuICAgICAgZ2V0TG9mdCgpPy5wZXJmb3JtQXV0b0NsZWFuU2xpY2UoKTtcbiAgICB9LFxuICAgIHBlcmZvcm1BdXRvU25hcCgpIHtcbiAgICAgIGdldExvZnQoKT8ucGVyZm9ybUF1dG9TbmFwKCk7XG4gICAgfSxcbiAgfTtcblxuICB3aW5kb3cuZ2FtZSA9IGhhbmRsZTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZShQaGFzZXIuQ29yZS5FdmVudHMuUkVBRFksICgpID0+IHtcbiAgICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH0pO1xufVxuXG5pZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgZG9jdW1lbnQuZm9udHMucmVhZHkudGhlbihib290R2FtZSkuY2F0Y2goYm9vdEdhbWUpO1xufSBlbHNlIHtcbiAgYm9vdEdhbWUoKTtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2Z0QXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBCb290U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0Jvb3RTY2VuZScgfSk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbG9mdF9mbG9vcicsICdhc3NldHMvYmFja2dyb3VuZHMvbG9mdF9mbG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NhaWxjbG90aF90aWxlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9zYWlsY2xvdGhfdGlsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JyYXNzX3NoZWFycycsICdhc3NldHMvc3ByaXRlcy9icmFzc19zaGVhcnMucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdoYXJib3Jfc3RhbXAnLCAnYXNzZXRzL3Nwcml0ZXMvaGFyYm9yX3N0YW1wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYnJhc3NfY29pbicsICdhc3NldHMvc3ByaXRlcy9icmFzc19jb2luLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbG9mdF9jb21wYXNzJywgJ2Fzc2V0cy9zcHJpdGVzL2xvZnRfY29tcGFzcy5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBHZW5lcmF0ZSBjcmlzcCBjaGFsayBkdXN0IHBhcnRpY2xlIHRleHR1cmUgb25jZVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2NoYWxrX2RvdCcpKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5tYWtlLmdyYXBoaWNzKHsgeDogMCwgeTogMCB9LCBmYWxzZSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGRjZjFmZiwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUoOCwgOCwgNyk7XG4gICAgICBnLmdlbmVyYXRlVGV4dHVyZSgnY2hhbGtfZG90JywgMTYsIDE2KTtcbiAgICAgIGcuZGVzdHJveSgpO1xuICAgIH1cblxuICAgIC8vIFN0YXJ0IHByZWxvYWRpbmcgV2ViIEF1ZGlvIGFzc2V0cyBhc3luY2hyb25vdXNseVxuICAgIHZvaWQgbG9mdEF1ZGlvLnByZWxvYWQoKTtcblxuICAgIHRoaXMuc2NlbmUuc3RhcnQoJ0xvZnRTY2VuZScpO1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdzbmlwJ1xuICB8ICdzbGljZSdcbiAgfCAnY2hhbGsnXG4gIHwgJ3NuYXAnXG4gIHwgJ2Vycm9yJ1xuICB8ICdjb2luJ1xuICB8ICdzdGFtcCdcbiAgfCAnY2xpY2snO1xuXG5jbGFzcyBMb2Z0QXVkaW8ge1xuICBwcml2YXRlIG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjMyLFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdzYWlsbWFrZXJzX3NoZWFyc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWFuYWdlci5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2xvZnRfYmdtLm1wMycsXG4gICAgICAgIHNuaXA6ICdhc3NldHMvYXVkaW8vc25pcC53YXYnLFxuICAgICAgICBzbGljZTogJ2Fzc2V0cy9hdWRpby9zbGljZS53YXYnLFxuICAgICAgICBjaGFsazogJ2Fzc2V0cy9hdWRpby9jaGFsay53YXYnLFxuICAgICAgICBzbmFwOiAnYXNzZXRzL2F1ZGlvL3NuYXAud2F2JyxcbiAgICAgICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vZXJyb3Iud2F2JyxcbiAgICAgICAgY29pbjogJ2Fzc2V0cy9hdWRpby9jb2luLndhdicsXG4gICAgICAgIHN0YW1wOiAnYXNzZXRzL2F1ZGlvL3N0YW1wLndhdicsXG4gICAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGRlY29kZSBjYW4gZGVmZXIgdW50aWwgdXNlciBnZXN0dXJlIG9uIHNvbWUgYnJvd3NlcnNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgbG9mdEF1ZGlvID0gbmV3IExvZnRBdWRpbygpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvZnRBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIGFjY3VyYWN5RnJvbUVycm9yRGVnLFxuICBjb21wdXRlQW5nbGVUb0Jhc2VEZWcsXG4gIHBlcnBlbmRpY3VsYXJFcnJvckRlZyxcbiAgcG9seWdvbkJvdW5kcyxcbiAgc2VnbWVudENyb3NzZXNCYW5kLFxuICBzZWdtZW50SW50ZXJzZWN0SG9yaXpvbnRhbCxcbiAgc2xhbnRMZW5ndGgsXG59IGZyb20gJy4uL2dlb21ldHJ5JztcbmltcG9ydCB7IERBSUxZX0JPTFRfU1VQUExZLCBnZXRPcmRlckJ5SWQsIFNBSUxfT1JERVJTIH0gZnJvbSAnLi4vb3JkZXJzJztcbmltcG9ydCB7IGJpbmRMb2Z0QXV0b1NhdmUsIERFRkFVTFRfU0FWRSwgbG9hZExvZnRTYXZlLCBwZXJzaXN0TG9mdFNhdmUgfSBmcm9tICcuLi9zdG9yYWdlJztcbmltcG9ydCB7IEdhbWVTdGF0ZVNuYXBzaG90LCBPcmRlclBoYXNlLCBTYWlsT3JkZXIsIFNhdmVEYXRhLCBWZWMyIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgTG9mdFVJIH0gZnJvbSAnLi4vdWknO1xuXG5pbnRlcmZhY2UgQ2xvdGhQaWVjZSB7XG4gIGlkOiBzdHJpbmc7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB0ZXhLZXk6IHN0cmluZztcbiAgLyoqIExvY2FsIHBvbHlnb24gdmVydGljZXMgaW4gZmVldCByZWxhdGl2ZSB0byBzaGFwZSBvcmlnaW4gKi9cbiAgcHRzRnQ6IFZlYzJbXTtcbiAgLyoqIEJvdW5kaW5nIGJveCBvZmZzZXQgaW4gZmVldCAqL1xuICBtaW5YRnQ6IG51bWJlcjtcbiAgbWluWUZ0OiBudW1iZXI7XG4gIC8qKiBXaGV0aGVyIHBsYXllciBjYW4gZHJhZy90YXAgdG8gc25hcCB0aGlzIHBpZWNlICovXG4gIGRyYWdnYWJsZTogYm9vbGVhbjtcbiAgLyoqIFRhcmdldCB3b3JsZCBwb3NpdGlvbiB3aGVuIHNuYXBwZWQgKi9cbiAgc25hcFRhcmdldFg/OiBudW1iZXI7XG4gIHNuYXBUYXJnZXRZPzogbnVtYmVyO1xuICBzbmFwcGVkPzogYm9vbGVhbjtcbiAgLyoqIEluaXRpYWwgcmVzdGluZyB3b3JsZCBwb3NpdGlvbiAqL1xuICBob21lWDogbnVtYmVyO1xuICBob21lWTogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgdGFyZ2V0IHJvdGF0aW9uIGluIHJhZGlhbnMgd2hlbiBzbmFwcGVkICovXG4gIHNuYXBUYXJnZXRSb3Q/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBMb2Z0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHVpITogTG9mdFVJO1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgc2NyZWVuTW9kZTogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIGN1cnJlbnRPcmRlcjogU2FpbE9yZGVyID0gU0FJTF9PUkRFUlNbMF07XG4gIHByaXZhdGUgcGhhc2U6IE9yZGVyUGhhc2UgPSAnc2xpY2UnO1xuXG4gIC8vIFJ1biAvIGVjb25vbXkgc3RhdHNcbiAgcHJpdmF0ZSBib2x0UmVtYWluaW5nID0gREFJTFlfQk9MVF9TVVBQTFk7XG4gIHByaXZhdGUgZmFicmljV2FzdGUgPSAwO1xuICBwcml2YXRlIG9yZGVyV2FzdGUgPSAwO1xuICBwcml2YXRlIHRvdGFsUHJvZml0ID0gMDtcbiAgcHJpdmF0ZSBvcmRlckFjY3VyYWN5U2FtcGxlczogbnVtYmVyW10gPSBbXTtcbiAgcHJpdmF0ZSBsYXN0QWNjdXJhY3lQY3QgPSAxMDA7XG5cbiAgLy8gTXVsdGktc2xpY2UgdHJhY2tpbmcgZm9yIHRyYXBlem9pZHMgLyBtdWx0aXBhbmVsXG4gIHByaXZhdGUgbGVmdEFsdFNsaWNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJpZ2h0QWx0U2xpY2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYWN0aXZlU2xpY2VTaWRlOiAnbGVmdCcgfCAncmlnaHQnID0gJ2xlZnQnO1xuXG4gIC8vIExheW91dCBnZW9tZXRyeSAod29ybGQgcGl4ZWxzKVxuICBwcml2YXRlIHVuaXRQeCA9IDU2O1xuICBwcml2YXRlIG9yaWdpblggPSAzMjA7XG4gIHByaXZhdGUgb3JpZ2luWSA9IDIwMDtcblxuICAvLyBTY2VuZSBkaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0Zsb29yITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHByb3BDb21wYXNzITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBndWlkZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGN1dEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxhYmVsR3JvdXAhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHNoZWFyc1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGFtcFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIHBpZWNlczogQ2xvdGhQaWVjZVtdID0gW107XG4gIHByaXZhdGUgcGllY2VDb3VudGVyID0gMDtcblxuICAvLyBTaGVhcnMgZHJhZyBzdGF0ZVxuICBwcml2YXRlIGlzRHJhZ2dpbmdDdXQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnU3RhcnQ6IFZlYzIgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBkcmFnQ3VycmVudDogVmVjMiA9IHsgeDogMCwgeTogMCB9O1xuICBwcml2YXRlIGxhc3RDaGFsa1NvdW5kQXQgPSAwO1xuXG4gIC8vIFBpZWNlIGRyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnZ2VkUGllY2U6IENsb3RoUGllY2UgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkcmFnUGllY2VPZmZzZXQ6IFZlYzIgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBkcmFnUGllY2VTdGFydFB0cjogVmVjMiA9IHsgeDogMCwgeTogMCB9O1xuXG4gIC8vIFRpdGxlIGFuaW1hdGlvbiBjbG9ja1xuICBwcml2YXRlIGlkbGVUaW1lID0gMDtcbiAgcHJpdmF0ZSBiYWRDdXRSZXNldFRpbWVyOiBQaGFzZXIuVGltZS5UaW1lckV2ZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMb2Z0U2NlbmUnIH0pO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3Mgc2FmZWx5IG9uIHNjZW5lIHJlc3RhcnRcbiAgICB0aGlzLmlzRHJhZ2dpbmdDdXQgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdnZWRQaWVjZSA9IG51bGw7XG4gICAgdGhpcy5waWVjZXMgPSBbXTtcbiAgICB0aGlzLmlkbGVUaW1lID0gMDtcbiAgICB0aGlzLmJvbHRSZW1haW5pbmcgPSBEQUlMWV9CT0xUX1NVUFBMWTtcbiAgICB0aGlzLmZhYnJpY1dhc3RlID0gMDtcbiAgICB0aGlzLm9yZGVyV2FzdGUgPSAwO1xuXG4gICAgLy8gQmFja2dyb3VuZCB3b29kZW4gbG9mdCBmbG9vclxuICAgIHRoaXMuYmdGbG9vciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsb2Z0X2Zsb29yJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIERlY29yYXRpdmUgYnJhc3MgZHJhZnRpbmcgY29tcGFzcyArIGhlbXAgdHdpbmUgcHJvcCB0dWNrZWQgbmVhciBjb3JuZXJcbiAgICB0aGlzLnByb3BDb21wYXNzID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnbG9mdF9jb21wYXNzJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMilcbiAgICAgIC5zZXRBbHBoYSgwLjkyKTtcblxuICAgIC8vIFN1YnRsZSBsb2Z0IGdyaWQgJiBjaGFsayBtYXJraW5ncyBsYXllclxuICAgIHRoaXMuZ3JpZEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcblxuICAgIC8vIEJsdWUgY2hhbGsgZ3VpZGUgJiB0YXJnZXQgZ2hvc3QgbGF5ZXIgKGFib3ZlIGNsb3RoIHBpZWNlcylcbiAgICB0aGlzLmd1aWRlR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDI1KTtcblxuICAgIC8vIExpdmUgc2hlYXJzIGN1dCBsaW5lICYgOTAtZGVncmVlIHNxdWFyZSBsYXllclxuICAgIHRoaXMuY3V0R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDM1KTtcblxuICAgIC8vIERpbWVuc2lvbiBsYWJlbHMgY29udGFpbmVyXG4gICAgdGhpcy5sYWJlbEdyb3VwID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDMwKTtcblxuICAgIC8vIEJyYXNzIHNoZWFycyBjdXJzb3IvdG9vbCBzcHJpdGVcbiAgICB0aGlzLnNoZWFyc1Nwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2JyYXNzX3NoZWFycycpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC4zMilcbiAgICAgIC5zZXREZXB0aCg0NSlcbiAgICAgIC5zZXRTY2FsZSgwLjQ2KTtcblxuICAgIC8vIEhhcmJvciB3YXggc2VhbCBzdGFtcCAoaGlkZGVuIHVudGlsIG9yZGVyIGNvbXBsZXRpb24pXG4gICAgdGhpcy5zdGFtcFNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2hhcmJvcl9zdGFtcCcpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDUwKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBET00gVUlcbiAgICB0aGlzLnVpID0gbmV3IExvZnRVSSh7XG4gICAgICBvblN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydFBsYXlGcm9tVGl0bGUoKSxcbiAgICAgIG9uU2VsZWN0T3JkZXI6IChvcmRlcklkKSA9PiB7XG4gICAgICAgIGxvZnRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICBsb2Z0QXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLnVpLnNob3dHYW1lcGxheSgpO1xuICAgICAgICB0aGlzLmxvYWRPcmRlcihvcmRlcklkKTtcbiAgICAgIH0sXG4gICAgICBvblJlc2V0T3JkZXI6ICgpID0+IHtcbiAgICAgICAgbG9mdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGxvZnRBdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICB0aGlzLmxvYWRPcmRlcih0aGlzLmN1cnJlbnRPcmRlci5pZCk7XG4gICAgICB9LFxuICAgICAgb25Db250ZXh0QWN0aW9uOiAoKSA9PiB7XG4gICAgICAgIGxvZnRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnBlcmZvcm1Db250ZXh0QWN0aW9uKCk7XG4gICAgICB9LFxuICAgICAgb25OZXh0T3JkZXI6ICgpID0+IHtcbiAgICAgICAgbG9mdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGxvZnRBdWRpby5wbGF5KCdjbGljaycpO1xuICAgICAgICBjb25zdCBuZXh0SWQgPVxuICAgICAgICAgIHRoaXMuY3VycmVudE9yZGVyLmlkID49IFNBSUxfT1JERVJTLmxlbmd0aCA/IDEgOiB0aGlzLmN1cnJlbnRPcmRlci5pZCArIDE7XG4gICAgICAgIHRoaXMubG9hZE9yZGVyKG5leHRJZCk7XG4gICAgICB9LFxuICAgICAgb25SZXBsYXlPcmRlcjogKCkgPT4ge1xuICAgICAgICBsb2Z0QXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgbG9mdEF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMubG9hZE9yZGVyKHRoaXMuY3VycmVudE9yZGVyLmlkKTtcbiAgICAgIH0sXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgbG9mdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGNvbnN0IG11dGVkID0gbG9mdEF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgaWYgKCFtdXRlZCkgbG9mdEF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHJldHVybiBtdXRlZDtcbiAgICAgIH0sXG4gICAgfSk7XG4gICAgdGhpcy51aS5zZXRNdXRlZExhYmVsKGxvZnRBdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gSHlkcmF0ZSBzYXZlZCBwcm9ncmVzc1xuICAgIHZvaWQgbG9hZExvZnRTYXZlKCkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSBzYXZlZDtcbiAgICAgIHRoaXMudG90YWxQcm9maXQgPSBzYXZlZC50b3RhbFByb2ZpdDtcbiAgICAgIHRoaXMudWkudXBkYXRlU3RhdHModGhpcy5ib2x0UmVtYWluaW5nLCB0aGlzLmZhYnJpY1dhc3RlLCB0aGlzLnRvdGFsUHJvZml0KTtcbiAgICAgIHRoaXMudWkucmVuZGVyT3JkZXJzTGlzdCh0aGlzLnNhdmVEYXRhLCB0aGlzLmN1cnJlbnRPcmRlci5pZCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnVuc3ViQXV0b1NhdmUgPSBiaW5kTG9mdEF1dG9TYXZlKCgpID0+IHRoaXMuc2F2ZURhdGEpO1xuXG4gICAgLy8gQmluZCBwb2ludGVyICYga2V5Ym9hcmQgY29udHJvbHNcbiAgICB0aGlzLmJpbmRJbnB1dCgpO1xuXG4gICAgLy8gUmVzcG9uc2l2ZSByZXNpemVcbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoKSA9PiB0aGlzLmhhbmRsZVJlc2l6ZSgpO1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMudW5zdWJBdXRvU2F2ZSkge1xuICAgICAgICB0aGlzLnVuc3ViQXV0b1NhdmUoKTtcbiAgICAgICAgdGhpcy51bnN1YkF1dG9TYXZlID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2xlYXJQaWVjZXMoKTtcbiAgICB9KTtcblxuICAgIC8vIEluaXRpYWwgbGF5b3V0IGFuZCB0aXRsZSBzaG93Y2FzZVxuICAgIHRoaXMuaGFuZGxlUmVzaXplKCk7XG4gICAgdGhpcy5sb2FkT3JkZXIoMSk7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgICB0aGlzLnVpLnNob3dUaXRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXQoKTogdm9pZCB7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuTW9kZSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgICBsb2Z0QXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdzbGljZScpIHtcbiAgICAgICAgdGhpcy5pc0RyYWdnaW5nQ3V0ID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5kcmFnU3RhcnQgPSB7IHg6IHB0ci54LCB5OiBwdHIueSB9O1xuICAgICAgICB0aGlzLmRyYWdDdXJyZW50ID0geyB4OiBwdHIueCwgeTogcHRyLnkgfTtcbiAgICAgICAgdGhpcy5zaGVhcnNTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKS5zZXRQb3NpdGlvbihwdHIueCwgcHRyLnkpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnc25hcCcpIHtcbiAgICAgICAgY29uc3QgaGl0ID0gdGhpcy5maW5kRHJhZ2dhYmxlUGllY2VBdChwdHIueCwgcHRyLnkpO1xuICAgICAgICBpZiAoaGl0KSB7XG4gICAgICAgICAgdGhpcy5kcmFnZ2VkUGllY2UgPSBoaXQ7XG4gICAgICAgICAgdGhpcy5kcmFnUGllY2VPZmZzZXQgPSB7IHg6IHB0ci54IC0gaGl0LnNwcml0ZS54LCB5OiBwdHIueSAtIGhpdC5zcHJpdGUueSB9O1xuICAgICAgICAgIHRoaXMuZHJhZ1BpZWNlU3RhcnRQdHIgPSB7IHg6IHB0ci54LCB5OiBwdHIueSB9O1xuICAgICAgICAgIGhpdC5zcHJpdGUuc2V0RGVwdGgoMjgpO1xuICAgICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgICB0YXJnZXRzOiBoaXQuc3ByaXRlLFxuICAgICAgICAgICAgc2NhbGVYOiAxLjA0LFxuICAgICAgICAgICAgc2NhbGVZOiAxLjA0LFxuICAgICAgICAgICAgZHVyYXRpb246IDkwLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIGxvZnRBdWRpby5wbGF5KCdjbGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIENsaWNraW5nIG5lYXIgYSBnaG9zdCB0YXJnZXQgc25hcHMgdGhlIG5leHQgdW5zbmFwcGVkIHBpZWNlXG4gICAgICAgICAgdGhpcy50cnlTbmFwTmV4dFBpZWNlKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2R1cGxpY2F0ZScgfHwgdGhpcy5waGFzZSA9PT0gJ2hhbHZlJyB8fCB0aGlzLnBoYXNlID09PSAndHJpbV9ib2x0Jykge1xuICAgICAgICAvLyBBbGxvdyB0YXBwaW5nIGRpcmVjdGx5IG9uIHRoZSBjbG90aCB0byB0cmlnZ2VyIHRoZSBjb250ZXh0dWFsIHN0ZXBcbiAgICAgICAgaWYgKHRoaXMuaXNQb2ludGVyT3ZlckFueVBpZWNlKHB0ci54LCBwdHIueSkpIHtcbiAgICAgICAgICB0aGlzLnBlcmZvcm1Db250ZXh0QWN0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbk1vZGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgICBpZiAodGhpcy5pc0RyYWdnaW5nQ3V0ICYmIHRoaXMucGhhc2UgPT09ICdzbGljZScpIHtcbiAgICAgICAgdGhpcy5kcmFnQ3VycmVudCA9IHsgeDogcHRyLngsIHk6IHB0ci55IH07XG4gICAgICAgIHRoaXMudXBkYXRlTGl2ZUN1dEZlZWRiYWNrKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuZHJhZ2dlZFBpZWNlICYmIHRoaXMucGhhc2UgPT09ICdzbmFwJykge1xuICAgICAgICB0aGlzLmRyYWdnZWRQaWVjZS5zcHJpdGUuc2V0UG9zaXRpb24oXG4gICAgICAgICAgcHRyLnggLSB0aGlzLmRyYWdQaWVjZU9mZnNldC54LFxuICAgICAgICAgIHB0ci55IC0gdGhpcy5kcmFnUGllY2VPZmZzZXQueVxuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIEdlbnRsZSBob3ZlciBzaGVhcnMgdHJhY2tpbmcgb24gZGVza3RvcCB3aGVuIGluIHNsaWNlIG1vZGVcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnc2xpY2UnICYmICFwdHIuaXNEb3duKSB7XG4gICAgICAgIHRoaXMuc2hlYXJzU3ByaXRlLnNldFZpc2libGUodHJ1ZSkuc2V0UG9zaXRpb24ocHRyLngsIHB0ci55KS5zZXRSb3RhdGlvbigwKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwdHI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5Nb2RlICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuaXNEcmFnZ2luZ0N1dCkge1xuICAgICAgICB0aGlzLmlzRHJhZ2dpbmdDdXQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5kcmFnQ3VycmVudCA9IHsgeDogcHRyLngsIHk6IHB0ci55IH07XG4gICAgICAgIHRoaXMuZXZhbHVhdGVTbGljZUN1dCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmRyYWdnZWRQaWVjZSkge1xuICAgICAgICBjb25zdCBwaWVjZSA9IHRoaXMuZHJhZ2dlZFBpZWNlO1xuICAgICAgICB0aGlzLmRyYWdnZWRQaWVjZSA9IG51bGw7XG4gICAgICAgIHBpZWNlLnNwcml0ZS5zZXRTY2FsZSgxKTtcblxuICAgICAgICBjb25zdCBtb3ZlRGlzdCA9IE1hdGguaHlwb3QoXG4gICAgICAgICAgcHRyLnggLSB0aGlzLmRyYWdQaWVjZVN0YXJ0UHRyLngsXG4gICAgICAgICAgcHRyLnkgLSB0aGlzLmRyYWdQaWVjZVN0YXJ0UHRyLnlcbiAgICAgICAgKTtcbiAgICAgICAgY29uc3QgZGlzdFRvVGFyZ2V0ID1cbiAgICAgICAgICBwaWVjZS5zbmFwVGFyZ2V0WCAhPT0gdW5kZWZpbmVkICYmIHBpZWNlLnNuYXBUYXJnZXRZICE9PSB1bmRlZmluZWRcbiAgICAgICAgICAgID8gTWF0aC5oeXBvdChwaWVjZS5zcHJpdGUueCAtIHBpZWNlLnNuYXBUYXJnZXRYLCBwaWVjZS5zcHJpdGUueSAtIHBpZWNlLnNuYXBUYXJnZXRZKVxuICAgICAgICAgICAgOiBJbmZpbml0eTtcblxuICAgICAgICAvLyBUYXAtdG8tc25hcCAobW9iaWxlLWZyaWVuZGx5ISkgb3IgZHJvcCB3aXRoaW4gZ2VuZXJvdXMgbWFnbmV0aWMgcmFkaXVzXG4gICAgICAgIGlmIChtb3ZlRGlzdCA8IDE2IHx8IGRpc3RUb1RhcmdldCA8IE1hdGgubWF4KDk1LCB0aGlzLnVuaXRQeCAqIDIuMSkpIHtcbiAgICAgICAgICB0aGlzLnNuYXBQaWVjZShwaWVjZSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gUmV0dXJuIHNtb290aGx5IHRvIHdhaXRpbmcgc3BvdFxuICAgICAgICAgIHBpZWNlLnNwcml0ZS5zZXREZXB0aCgxOCk7XG4gICAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICAgIHRhcmdldHM6IHBpZWNlLnNwcml0ZSxcbiAgICAgICAgICAgIHg6IHBpZWNlLmhvbWVYLFxuICAgICAgICAgICAgeTogcGllY2UuaG9tZVksXG4gICAgICAgICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLVInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAncGxheWluZycpIHtcbiAgICAgICAgbG9mdEF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICAgIHRoaXMubG9hZE9yZGVyKHRoaXMuY3VycmVudE9yZGVyLmlkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duLU0nLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IGxvZnRBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVpLnNldE11dGVkTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tU1BBQ0UnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW5Nb2RlID09PSAndGl0bGUnKSB7XG4gICAgICAgIHRoaXMuc3RhcnRQbGF5RnJvbVRpdGxlKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChcbiAgICAgICAgICB0aGlzLnBoYXNlID09PSAnZHVwbGljYXRlJyB8fFxuICAgICAgICAgIHRoaXMucGhhc2UgPT09ICdoYWx2ZScgfHxcbiAgICAgICAgICB0aGlzLnBoYXNlID09PSAndHJpbV9ib2x0JyB8fFxuICAgICAgICAgIHRoaXMucGhhc2UgPT09ICdzbmFwJ1xuICAgICAgICApIHtcbiAgICAgICAgICB0aGlzLnBlcmZvcm1Db250ZXh0QWN0aW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFBsYXlGcm9tVGl0bGUoKTogdm9pZCB7XG4gICAgbG9mdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgbG9mdEF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgdGhpcy5zY3JlZW5Nb2RlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5KCk7XG4gICAgdGhpcy5sb2FkT3JkZXIodGhpcy5jdXJyZW50T3JkZXIuaWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQ292ZXIgZnVsbCB2aWV3cG9ydCB3aXRoIHdhcm0gd29vZGVuIGxvZnQgZmxvb3JcbiAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmdldCgnbG9mdF9mbG9vcicpLmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICBpZiAodGV4ICYmIHRleC53aWR0aCA+IDApIHtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIHRleC53aWR0aCwgaCAvIHRleC5oZWlnaHQpO1xuICAgICAgdGhpcy5iZ0Zsb29yLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoc2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFR1Y2sgZHJhZnRpbmcgY29tcGFzcyBwcm9wIG5pY2VseSBpbnRvIGxvd2VyLWxlZnQgLyByaWdodCBjb3JuZXJcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDg2MCB8fCBoIDwgNDgwO1xuICAgIHRoaXMucHJvcENvbXBhc3NcbiAgICAgIC5zZXRQb3NpdGlvbih3IC0gKGNvbXBhY3QgPyA2OCA6IDExMCksIGggLSAoY29tcGFjdCA/IDkyIDogMTI2KSlcbiAgICAgIC5zZXRTY2FsZShjb21wYWN0ID8gMC4zNCA6IDAuNDgpXG4gICAgICAuc2V0Um90YXRpb24oLTAuMTgpO1xuXG4gICAgdGhpcy5jb21wdXRlQm9hcmRNZXRyaWNzKCk7XG4gICAgdGhpcy5kcmF3TG9mdEdyaWQoKTtcblxuICAgIC8vIFJlLXJlbmRlciBhY3RpdmUgcGllY2VzIGNsZWFubHkgYXQgbmV3IHNjYWxlIGlmIGFscmVhZHkgbG9hZGVkXG4gICAgaWYgKHRoaXMucGllY2VzLmxlbmd0aCA+IDApIHtcbiAgICAgIHRoaXMucmVidWlsZEN1cnJlbnRQaGFzZVZpc3VhbHMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVCb2FyZE1ldHJpY3MoKTogdm9pZCB7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgODYwIHx8IGggPCA0ODA7XG5cbiAgICBjb25zdCB0b3BSZXNlcnZlID0gY29tcGFjdCA/IDc0IDogMTA2O1xuICAgIGNvbnN0IGJvdHRvbVJlc2VydmUgPSBjb21wYWN0ID8gODYgOiAxMTQ7XG4gICAgY29uc3Qgc2lkZVJlc2VydmUgPSBjb21wYWN0ID8gNDIgOiA4NDtcblxuICAgIGNvbnN0IGF2YWlsVyA9IE1hdGgubWF4KDI0MCwgdyAtIHNpZGVSZXNlcnZlICogMik7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTYwLCBoIC0gdG9wUmVzZXJ2ZSAtIGJvdHRvbVJlc2VydmUpO1xuXG4gICAgLy8gTWF4aW11bSBob3Jpem9udGFsIHNwYW4gaW4gZmVldCBmb3IgY3VycmVudCBvcmRlciAoaW5jbHVkaW5nIG92ZXJoYW5nICsgc25hcCByb29tKVxuICAgIGNvbnN0IG9yZGVyID0gdGhpcy5jdXJyZW50T3JkZXI7XG4gICAgbGV0IHNwYW5GdFcgPSBvcmRlci5iYXNlICsgb3JkZXIuc2hlYXJPZmZzZXQgKyAxLjU7XG4gICAgaWYgKG9yZGVyLmtpbmQgPT09ICd0cmFwZXpvaWQnIHx8IG9yZGVyLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgc3BhbkZ0VyA9IE1hdGgubWF4KG9yZGVyLmJhc2UsIG9yZGVyLmJvbHRXaWR0aCA/PyBvcmRlci5iYXNlKSArIDIuMjtcbiAgICB9XG4gICAgY29uc3Qgc3BhbkZ0SCA9IG9yZGVyLmhlaWdodCArIChvcmRlci5raW5kID09PSAnbXVsdGlwYW5lbCcgPyAyLjQgOiAxLjgpO1xuXG4gICAgdGhpcy51bml0UHggPSBNYXRoLmZsb29yKE1hdGgubWluKGF2YWlsVyAvIHNwYW5GdFcsIGF2YWlsSCAvIHNwYW5GdEgsIDY4KSk7XG4gICAgdGhpcy51bml0UHggPSBNYXRoLm1heCgyNCwgdGhpcy51bml0UHgpO1xuXG4gICAgY29uc3Qgc2hhcGVXID1cbiAgICAgIG9yZGVyLmtpbmQgPT09ICd0cmFwZXpvaWQnIHx8IG9yZGVyLmtpbmQgPT09ICdtdWx0aXBhbmVsJ1xuICAgICAgICA/IG9yZGVyLmJhc2UgKiB0aGlzLnVuaXRQeFxuICAgICAgICA6IChvcmRlci5iYXNlICsgb3JkZXIuc2hlYXJPZmZzZXQpICogdGhpcy51bml0UHg7XG4gICAgY29uc3Qgc2hhcGVIID0gb3JkZXIuaGVpZ2h0ICogdGhpcy51bml0UHg7XG5cbiAgICB0aGlzLm9yaWdpblggPSBNYXRoLnJvdW5kKCh3IC0gc2hhcGVXKSAvIDIpO1xuICAgIGNvbnN0IHZlcnRpY2FsQ2VudGVyID0gdG9wUmVzZXJ2ZSArIGF2YWlsSCAvIDIgKyAob3JkZXIua2luZCA9PT0gJ211bHRpcGFuZWwnID8gdGhpcy51bml0UHggKiAwLjQ1IDogMCk7XG4gICAgdGhpcy5vcmlnaW5ZID0gTWF0aC5yb3VuZCh2ZXJ0aWNhbENlbnRlciAtIHNoYXBlSCAvIDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBmdFRvV29ybGQoeEZ0OiBudW1iZXIsIHlGdDogbnVtYmVyKTogVmVjMiB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMub3JpZ2luWCArIHhGdCAqIHRoaXMudW5pdFB4LFxuICAgICAgeTogdGhpcy5vcmlnaW5ZICsgeUZ0ICogdGhpcy51bml0UHgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0xvZnRHcmlkKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gU3VidGxlIGNhcnBlbnRlcidzIDEtZnQgbG9mdCBmbG9vciBjaGFsayB0aWNrc1xuICAgIGcubGluZVN0eWxlKDEsIDB4M2IyNjE0LCAwLjE0KTtcbiAgICBjb25zdCBzdGFydFggPSAoKHRoaXMub3JpZ2luWCAlIHRoaXMudW5pdFB4KSArIHRoaXMudW5pdFB4KSAlIHRoaXMudW5pdFB4O1xuICAgIGNvbnN0IHN0YXJ0WSA9ICgodGhpcy5vcmlnaW5ZICUgdGhpcy51bml0UHgpICsgdGhpcy51bml0UHgpICUgdGhpcy51bml0UHg7XG5cbiAgICBmb3IgKGxldCB4ID0gc3RhcnRYOyB4IDwgdzsgeCArPSB0aGlzLnVuaXRQeCkge1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHgsIDApO1xuICAgICAgZy5saW5lVG8oeCwgaCk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHN0YXJ0WTsgeSA8IGg7IHkgKz0gdGhpcy51bml0UHgpIHtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbygwLCB5KTtcbiAgICAgIGcubGluZVRvKHcsIHkpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGxvYWRPcmRlcihvcmRlcklkOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iYWRDdXRSZXNldFRpbWVyKSB7XG4gICAgICB0aGlzLmJhZEN1dFJlc2V0VGltZXIucmVtb3ZlKGZhbHNlKTtcbiAgICAgIHRoaXMuYmFkQ3V0UmVzZXRUaW1lciA9IG51bGw7XG4gICAgfVxuXG4gICAgdGhpcy5jdXJyZW50T3JkZXIgPSBnZXRPcmRlckJ5SWQob3JkZXJJZCk7XG4gICAgdGhpcy5vcmRlcldhc3RlID0gMDtcbiAgICB0aGlzLm9yZGVyQWNjdXJhY3lTYW1wbGVzID0gW107XG4gICAgdGhpcy5sYXN0QWNjdXJhY3lQY3QgPSAxMDA7XG4gICAgdGhpcy5sZWZ0QWx0U2xpY2VkID0gZmFsc2U7XG4gICAgdGhpcy5yaWdodEFsdFNsaWNlZCA9IGZhbHNlO1xuICAgIHRoaXMuYWN0aXZlU2xpY2VTaWRlID0gJ2xlZnQnO1xuICAgIHRoaXMuaXNEcmFnZ2luZ0N1dCA9IGZhbHNlO1xuICAgIHRoaXMuZHJhZ2dlZFBpZWNlID0gbnVsbDtcbiAgICB0aGlzLnN0YW1wU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgaWYgKHRoaXMuY3VycmVudE9yZGVyLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgdGhpcy5waGFzZSA9ICd0cmltX2JvbHQnO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50T3JkZXIua2luZCA9PT0gJ3RyaWFuZ2xlJykge1xuICAgICAgdGhpcy5waGFzZSA9ICdkdXBsaWNhdGUnO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ3NsaWNlJztcbiAgICB9XG5cbiAgICB0aGlzLmNvbXB1dGVCb2FyZE1ldHJpY3MoKTtcbiAgICB0aGlzLmRyYXdMb2Z0R3JpZCgpO1xuICAgIHRoaXMucmVidWlsZEN1cnJlbnRQaGFzZVZpc3VhbHMoKTtcblxuICAgIHRoaXMudWkuY2xlYXJUb2FzdCgpO1xuICAgIHRoaXMudWkudXBkYXRlT3JkZXJIZWFkZXIodGhpcy5jdXJyZW50T3JkZXIpO1xuICAgIHRoaXMudWkudXBkYXRlU3RhdHModGhpcy5ib2x0UmVtYWluaW5nLCB0aGlzLmZhYnJpY1dhc3RlLCB0aGlzLnRvdGFsUHJvZml0KTtcbiAgICB0aGlzLnVpLnVwZGF0ZVBoYXNlVUkodGhpcy5jdXJyZW50T3JkZXIsIHRoaXMucGhhc2UsIDIpO1xuICAgIHRoaXMudWkudXBkYXRlQ2hhbGtNZXRlcihudWxsLCAwLCBmYWxzZSwgJ0RyYWcgc2hlYXJzIHN0cmFpZ2h0IGRvd24gKDkwXHUwMEIwKScpO1xuICAgIHRoaXMudWkucmVuZGVyT3JkZXJzTGlzdCh0aGlzLnNhdmVEYXRhLCB0aGlzLmN1cnJlbnRPcmRlci5pZCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUGllY2VzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnBpZWNlcykge1xuICAgICAgcC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgaWYgKHRoaXMudGV4dHVyZXMuZXhpc3RzKHAudGV4S2V5KSkge1xuICAgICAgICB0aGlzLnRleHR1cmVzLnJlbW92ZShwLnRleEtleSk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMucGllY2VzID0gW107XG4gICAgdGhpcy5ndWlkZUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgdGhpcy5jdXRHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMubGFiZWxHcm91cC5yZW1vdmVBbGwodHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUNsb3RoUGllY2UoXG4gICAgaWQ6IHN0cmluZyxcbiAgICBwdHNGdDogVmVjMltdLFxuICAgIG9wdHM/OiB7XG4gICAgICB0aW50V2FzaD86IHN0cmluZztcbiAgICAgIGRyYWdnYWJsZT86IGJvb2xlYW47XG4gICAgICBkZXB0aD86IG51bWJlcjtcbiAgICAgIHNob3dHcmlkPzogYm9vbGVhbjtcbiAgICB9XG4gICk6IENsb3RoUGllY2Uge1xuICAgIGNvbnN0IHBhZCA9IDE2O1xuICAgIGNvbnN0IGIgPSBwb2x5Z29uQm91bmRzKHB0c0Z0KTtcbiAgICBjb25zdCB3UHggPSBNYXRoLm1heCg4LCBNYXRoLmNlaWwoYi53aWR0aCAqIHRoaXMudW5pdFB4ICsgcGFkICogMikpO1xuICAgIGNvbnN0IGhQeCA9IE1hdGgubWF4KDgsIE1hdGguY2VpbChiLmhlaWdodCAqIHRoaXMudW5pdFB4ICsgcGFkICogMikpO1xuXG4gICAgY29uc3QgdGV4S2V5ID0gYGNsb3RoX3BpZWNlXyR7Kyt0aGlzLnBpZWNlQ291bnRlcn1gO1xuICAgIGNvbnN0IGNhbnZhc1RleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKHRleEtleSwgd1B4LCBoUHgpO1xuICAgIGlmICghY2FudmFzVGV4KSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0ZhaWxlZCB0byBjcmVhdGUgY2FudmFzIHRleHR1cmUnKTtcbiAgICB9XG4gICAgY29uc3QgY3R4ID0gY2FudmFzVGV4LmdldENvbnRleHQoKTtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHdQeCwgaFB4KTtcblxuICAgIGNvbnN0IHRvTG9jYWwgPSAocHQ6IFZlYzIpOiBWZWMyID0+ICh7XG4gICAgICB4OiAocHQueCAtIGIubWluWCkgKiB0aGlzLnVuaXRQeCArIHBhZCxcbiAgICAgIHk6IChwdC55IC0gYi5taW5ZKSAqIHRoaXMudW5pdFB4ICsgcGFkLFxuICAgIH0pO1xuICAgIGNvbnN0IGxvY2FsUHRzID0gcHRzRnQubWFwKHRvTG9jYWwpO1xuXG4gICAgLy8gMS4gU29mdCB3b29kLWZsb29yIGRyb3Agc2hhZG93XG4gICAgY3R4LnNhdmUoKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgbG9jYWxQdHMuZm9yRWFjaCgocCwgaSkgPT4gKGkgPT09IDAgPyBjdHgubW92ZVRvKHAueCArIDQsIHAueSArIDYpIDogY3R4LmxpbmVUbyhwLnggKyA0LCBwLnkgKyA2KSkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguZmlsbFN0eWxlID0gJ3JnYmEoMzQsIDIwLCA4LCAwLjM0KSc7XG4gICAgY3R4LmZpbGwoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gMi4gQ2xpcHBlZCB3b3ZlbiBzYWlsY2xvdGggdGV4dHVyZVxuICAgIGN0eC5zYXZlKCk7XG4gICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgIGxvY2FsUHRzLmZvckVhY2goKHAsIGkpID0+IChpID09PSAwID8gY3R4Lm1vdmVUbyhwLngsIHAueSkgOiBjdHgubGluZVRvKHAueCwgcC55KSkpO1xuICAgIGN0eC5jbG9zZVBhdGgoKTtcbiAgICBjdHguY2xpcCgpO1xuXG4gICAgY29uc3QgdGlsZUltZyA9IHRoaXMudGV4dHVyZXMuZ2V0KCdzYWlsY2xvdGhfdGlsZScpLmdldFNvdXJjZUltYWdlKCkgYXMgSFRNTEltYWdlRWxlbWVudDtcbiAgICBpZiAodGlsZUltZyAmJiB0aWxlSW1nLndpZHRoID4gMCkge1xuICAgICAgY29uc3QgcGF0dGVybiA9IGN0eC5jcmVhdGVQYXR0ZXJuKHRpbGVJbWcsICdyZXBlYXQnKTtcbiAgICAgIGlmIChwYXR0ZXJuKSB7XG4gICAgICAgIGN0eC5zYXZlKCk7XG4gICAgICAgIGN0eC5zY2FsZSgwLjM1LCAwLjM1KTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IHBhdHRlcm47XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3UHggLyAwLjM1LCBoUHggLyAwLjM1KTtcbiAgICAgICAgY3R4LnJlc3RvcmUoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0ZWJkNCc7XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCB3UHgsIGhQeCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnI2Y0ZWJkNCc7XG4gICAgICBjdHguZmlsbFJlY3QoMCwgMCwgd1B4LCBoUHgpO1xuICAgIH1cblxuICAgIC8vIE9wdGlvbmFsIHN1YnRsZSB3YXNoIChlLmcuIGR1cGxpY2F0ZWQgdHJpYW5nbGUgdHdpbilcbiAgICBpZiAob3B0cz8udGludFdhc2gpIHtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSBvcHRzLnRpbnRXYXNoO1xuICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIHdQeCwgaFB4KTtcbiAgICB9XG5cbiAgICAvLyAzLiBGYWludCBibHVlLWNoYWxrIDEtZnQgc3F1YXJlIGdyaWQgaW5zaWRlIGNhbnZhc1xuICAgIGlmIChvcHRzPy5zaG93R3JpZCAhPT0gZmFsc2UpIHtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICdyZ2JhKDQzLCAxMjUsIDE5NiwgMC4yMiknO1xuICAgICAgY3R4LmxpbmVXaWR0aCA9IDE7XG4gICAgICBmb3IgKGxldCBneCA9IE1hdGguZmxvb3IoYi5taW5YKTsgZ3ggPD0gTWF0aC5jZWlsKGIubWF4WCk7IGd4KyspIHtcbiAgICAgICAgY29uc3QgbHggPSAoZ3ggLSBiLm1pblgpICogdGhpcy51bml0UHggKyBwYWQ7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4Lm1vdmVUbyhseCwgMCk7XG4gICAgICAgIGN0eC5saW5lVG8obHgsIGhQeCk7XG4gICAgICAgIGN0eC5zdHJva2UoKTtcbiAgICAgIH1cbiAgICAgIGZvciAobGV0IGd5ID0gTWF0aC5mbG9vcihiLm1pblkpOyBneSA8PSBNYXRoLmNlaWwoYi5tYXhZKTsgZ3krKykge1xuICAgICAgICBjb25zdCBseSA9IChneSAtIGIubWluWSkgKiB0aGlzLnVuaXRQeCArIHBhZDtcbiAgICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgICBjdHgubW92ZVRvKDAsIGx5KTtcbiAgICAgICAgY3R4LmxpbmVUbyh3UHgsIGx5KTtcbiAgICAgICAgY3R4LnN0cm9rZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIFN0aXRjaGVkIHNhaWxjbG90aCBoZW0gYm9yZGVyXG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJ3JnYmEoMTM4LCAxMDIsIDU4LCAwLjU1KSc7XG4gICAgY3R4LmxpbmVXaWR0aCA9IDEuNjtcbiAgICBjdHguc2V0TGluZURhc2goWzYsIDRdKTtcbiAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgbG9jYWxQdHMuZm9yRWFjaCgocCwgaSkgPT4gKGkgPT09IDAgPyBjdHgubW92ZVRvKHAueCwgcC55KSA6IGN0eC5saW5lVG8ocC54LCBwLnkpKSk7XG4gICAgY3R4LmNsb3NlUGF0aCgpO1xuICAgIGN0eC5zdHJva2UoKTtcbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgLy8gNS4gQ3Jpc3AgZGFyay1pbmsgb3V0ZXIgY2FudmFzIG91dGxpbmVcbiAgICBjdHguc2F2ZSgpO1xuICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICBsb2NhbFB0cy5mb3JFYWNoKChwLCBpKSA9PiAoaSA9PT0gMCA/IGN0eC5tb3ZlVG8ocC54LCBwLnkpIDogY3R4LmxpbmVUbyhwLngsIHAueSkpKTtcbiAgICBjdHguY2xvc2VQYXRoKCk7XG4gICAgY3R4LnN0cm9rZVN0eWxlID0gJyM0ZTM5MjInO1xuICAgIGN0eC5saW5lV2lkdGggPSAyLjY7XG4gICAgY3R4LmxpbmVKb2luID0gJ3JvdW5kJztcbiAgICBjdHguc3Ryb2tlKCk7XG5cbiAgICAvLyA2LiBUaW55IGJyYXNzIGNvcm5lciBncm9tbWV0c1xuICAgIGZvciAoY29uc3QgcCBvZiBsb2NhbFB0cykge1xuICAgICAgY3R4LmJlZ2luUGF0aCgpO1xuICAgICAgY3R4LmFyYyhwLngsIHAueSwgNC4yLCAwLCBNYXRoLlBJICogMik7XG4gICAgICBjdHguZmlsbFN0eWxlID0gJyNkNDlkMzUnO1xuICAgICAgY3R4LmZpbGwoKTtcbiAgICAgIGN0eC5zdHJva2VTdHlsZSA9ICcjNWMzZjE0JztcbiAgICAgIGN0eC5saW5lV2lkdGggPSAxLjI7XG4gICAgICBjdHguc3Ryb2tlKCk7XG4gICAgICBjdHguYmVnaW5QYXRoKCk7XG4gICAgICBjdHguYXJjKHAueCwgcC55LCAxLjgsIDAsIE1hdGguUEkgKiAyKTtcbiAgICAgIGN0eC5maWxsU3R5bGUgPSAnIzRiMzQxZCc7XG4gICAgICBjdHguZmlsbCgpO1xuICAgIH1cbiAgICBjdHgucmVzdG9yZSgpO1xuXG4gICAgY2FudmFzVGV4LnJlZnJlc2goKTtcblxuICAgIGNvbnN0IHdvcmxkUG9zID0gdGhpcy5mdFRvV29ybGQoYi5taW5YLCBiLm1pblkpO1xuICAgIGNvbnN0IHNwcml0ZVggPSB3b3JsZFBvcy54IC0gcGFkICsgd1B4IC8gMjtcbiAgICBjb25zdCBzcHJpdGVZID0gd29ybGRQb3MueSAtIHBhZCArIGhQeCAvIDI7XG5cbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHNwcml0ZVgsIHNwcml0ZVksIHRleEtleSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgob3B0cz8uZGVwdGggPz8gMTIpO1xuXG4gICAgY29uc3QgcGllY2U6IENsb3RoUGllY2UgPSB7XG4gICAgICBpZCxcbiAgICAgIHNwcml0ZSxcbiAgICAgIHRleEtleSxcbiAgICAgIHB0c0Z0LFxuICAgICAgbWluWEZ0OiBiLm1pblgsXG4gICAgICBtaW5ZRnQ6IGIubWluWSxcbiAgICAgIGRyYWdnYWJsZTogQm9vbGVhbihvcHRzPy5kcmFnZ2FibGUpLFxuICAgICAgaG9tZVg6IHNwcml0ZVgsXG4gICAgICBob21lWTogc3ByaXRlWSxcbiAgICB9O1xuICAgIHRoaXMucGllY2VzLnB1c2gocGllY2UpO1xuICAgIHJldHVybiBwaWVjZTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZEN1cnJlbnRQaGFzZVZpc3VhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclBpZWNlcygpO1xuICAgIGNvbnN0IG8gPSB0aGlzLmN1cnJlbnRPcmRlcjtcbiAgICBjb25zdCBiID0gby5iYXNlO1xuICAgIGNvbnN0IGggPSBvLmhlaWdodDtcbiAgICBjb25zdCBzID0gby5zaGVhck9mZnNldDtcblxuICAgIGlmIChvLmtpbmQgPT09ICdwYXJhbGxlbG9ncmFtJykge1xuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdzbGljZScpIHtcbiAgICAgICAgdGhpcy5jcmVhdGVDbG90aFBpZWNlKCdwYXJhX3dob2xlJywgW1xuICAgICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgICAgIHsgeDogYiArIHMsIHk6IDAgfSxcbiAgICAgICAgICB7IHg6IHMsIHk6IDAgfSxcbiAgICAgICAgXSk7XG4gICAgICAgIHRoaXMuZHJhd0RpbWVuc2lvbkxhYmVscygpO1xuICAgICAgICB0aGlzLmRyYXdHdWlkZUhpbnRzKCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdzbmFwJykge1xuICAgICAgICB0aGlzLnNldHVwUGFyYWxsZWxvZ3JhbVNuYXBQaWVjZXMoYiwgaCwgcywgZmFsc2UpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSB7XG4gICAgICAgIHRoaXMuY3JlYXRlQ2xvdGhQaWVjZSgncmVjdF9kb25lJywgW1xuICAgICAgICAgIHsgeDogcywgeTogaCB9LFxuICAgICAgICAgIHsgeDogcyArIGIsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IHMgKyBiLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgIF0pO1xuICAgICAgICB0aGlzLmRyYXdDb21wbGV0ZWRSZWN0TGFiZWxzKHMsIGIsIGgsIGAke2J9IFx1MDBENyAke2h9ID0gJHtvLnRhcmdldEFyZWF9IHNxIGZ0YCk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChvLmtpbmQgPT09ICd0cmlhbmdsZScpIHtcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAnZHVwbGljYXRlJykge1xuICAgICAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3RyaV9vcmlnJywgW1xuICAgICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgICAgIHsgeDogcywgeTogMCB9LFxuICAgICAgICBdKTtcbiAgICAgICAgdGhpcy5kcmF3RGltZW5zaW9uTGFiZWxzKCk7XG4gICAgICAgIHRoaXMuZHJhd0d1aWRlSGludHMoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3NsaWNlJykge1xuICAgICAgICAvLyBPcmlnaW5hbCB0cmlhbmdsZSArIHBhaXJlZCB0d2luIGZvcm1pbmcgcGFyYWxsZWxvZ3JhbVxuICAgICAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3RyaV9vcmlnJywgW1xuICAgICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgICAgIHsgeDogcywgeTogMCB9LFxuICAgICAgICBdKTtcbiAgICAgICAgdGhpcy5jcmVhdGVDbG90aFBpZWNlKFxuICAgICAgICAgICd0cmlfdHdpbicsXG4gICAgICAgICAgW1xuICAgICAgICAgICAgeyB4OiBiLCB5OiBoIH0sXG4gICAgICAgICAgICB7IHg6IGIgKyBzLCB5OiAwIH0sXG4gICAgICAgICAgICB7IHg6IHMsIHk6IDAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICAgIHsgdGludFdhc2g6ICdyZ2JhKDY1LCAxNDUsIDIxNSwgMC4xNCknIH1cbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5kcmF3RGltZW5zaW9uTGFiZWxzKCk7XG4gICAgICAgIHRoaXMuZHJhd0d1aWRlSGludHMoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3NuYXAnKSB7XG4gICAgICAgIHRoaXMuc2V0dXBQYXJhbGxlbG9ncmFtU25hcFBpZWNlcyhiLCBoLCBzLCB0cnVlKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2hhbHZlJyB8fCB0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSB7XG4gICAgICAgIHRoaXMuY3JlYXRlQ2xvdGhQaWVjZSgncmVjdF9mdWxsJywgW1xuICAgICAgICAgIHsgeDogcywgeTogaCB9LFxuICAgICAgICAgIHsgeDogcyArIGIsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IHMgKyBiLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgIF0pO1xuICAgICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2hhbHZlJykge1xuICAgICAgICAgIC8vIEhpZ2hsaWdodCBkaWFnb25hbCBzcGxpdCByZXByZXNlbnRpbmcgdGhlIHR3byB0cmlhbmdsZXNcbiAgICAgICAgICBjb25zdCBwMSA9IHRoaXMuZnRUb1dvcmxkKHMsIDApO1xuICAgICAgICAgIGNvbnN0IHAyID0gdGhpcy5mdFRvV29ybGQocyArIGIsIGgpO1xuICAgICAgICAgIHRoaXMuZ3VpZGVHcmFwaGljcy5saW5lU3R5bGUoMywgMHgyYjdkYzQsIDAuODUpO1xuICAgICAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUodGhpcy5ndWlkZUdyYXBoaWNzLCBwMS54LCBwMS55LCBwMi54LCBwMi55LCAxMCwgNyk7XG4gICAgICAgICAgdGhpcy5kcmF3Q29tcGxldGVkUmVjdExhYmVscyhzLCBiLCBoLCBgMiBUcmlhbmdsZXMgPSAke2IgKiBofSBzcSBmdGApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNob3cgc2hhZGVkIGhhbGYgcmVwcmVzZW50aW5nIHRoZSBzaW5nbGUgdHJpYW5nbGUgYXJlYVxuICAgICAgICAgIGNvbnN0IHAxID0gdGhpcy5mdFRvV29ybGQocywgMCk7XG4gICAgICAgICAgY29uc3QgcDIgPSB0aGlzLmZ0VG9Xb3JsZChzICsgYiwgaCk7XG4gICAgICAgICAgY29uc3QgcDMgPSB0aGlzLmZ0VG9Xb3JsZChzICsgYiwgMCk7XG4gICAgICAgICAgdGhpcy5ndWlkZUdyYXBoaWNzLmZpbGxTdHlsZSgweDFlM2M1YSwgMC4zNSk7XG4gICAgICAgICAgdGhpcy5ndWlkZUdyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIHRoaXMuZ3VpZGVHcmFwaGljcy5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgICAgICAgdGhpcy5ndWlkZUdyYXBoaWNzLmxpbmVUbyhwMy54LCBwMy55KTtcbiAgICAgICAgICB0aGlzLmd1aWRlR3JhcGhpY3MubGluZVRvKHAyLngsIHAyLnkpO1xuICAgICAgICAgIHRoaXMuZ3VpZGVHcmFwaGljcy5jbG9zZVBhdGgoKTtcbiAgICAgICAgICB0aGlzLmd1aWRlR3JhcGhpY3MuZmlsbFBhdGgoKTtcbiAgICAgICAgICB0aGlzLmRyYXdDb21wbGV0ZWRSZWN0TGFiZWxzKHMsIGIsIGgsIGBcdTAwQkQgXHUwMEQ3ICR7Yn0gXHUwMEQ3ICR7aH0gPSAke28udGFyZ2V0QXJlYX0gc3EgZnRgKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoby5raW5kID09PSAndHJhcGV6b2lkJyB8fCBvLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgY29uc3QgdG9wQiA9IG8udG9wQmFzZSA/PyBiIC0gMiAqIHM7XG4gICAgICBpZiAoby5raW5kID09PSAnbXVsdGlwYW5lbCcgJiYgdGhpcy5waGFzZSA9PT0gJ3RyaW1fYm9sdCcpIHtcbiAgICAgICAgLy8gRnVsbCBuYXJyb3cgYm9sdCAxNCB4IDQgc2hvd2luZyB0aGUgMyBuZXN0ZWQgcGFuZWxzXG4gICAgICAgIHRoaXMuY3JlYXRlQ2xvdGhQaWVjZSgnYm9sdF90cmlfbCcsIFtcbiAgICAgICAgICB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgICB7IHg6IHMsIHk6IDAgfSxcbiAgICAgICAgICB7IHg6IDAsIHk6IGggfSxcbiAgICAgICAgXSwgeyB0aW50V2FzaDogJ3JnYmEoMjEwLCAxNTAsIDUwLCAwLjE0KScgfSk7XG4gICAgICAgIHRoaXMuY3JlYXRlQ2xvdGhQaWVjZSgnYm9sdF90cmlfcicsIFtcbiAgICAgICAgICB7IHg6IGIgLSBzLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBiLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBiLCB5OiBoIH0sXG4gICAgICAgIF0sIHsgdGludFdhc2g6ICdyZ2JhKDIxMCwgMTUwLCA1MCwgMC4xNCknIH0pO1xuICAgICAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ2JvbHRfdHJhcCcsIFtcbiAgICAgICAgICB7IHg6IDAsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IGIsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IGIgLSBzLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgIF0pO1xuXG4gICAgICAgIC8vIEJsdWUgY2hhbGsgdHJpbSBsaW5lcyBhbG9uZyB0aGUgdHdvIGNvcm5lciB0cmlhbmdsZXNcbiAgICAgICAgY29uc3QgZyA9IHRoaXMuZ3VpZGVHcmFwaGljcztcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHgyYjdkYzQsIDAuOSk7XG4gICAgICAgIGNvbnN0IGxUb3AgPSB0aGlzLmZ0VG9Xb3JsZChzLCAwKTtcbiAgICAgICAgY29uc3QgbEJvdCA9IHRoaXMuZnRUb1dvcmxkKDAsIGgpO1xuICAgICAgICBjb25zdCByVG9wID0gdGhpcy5mdFRvV29ybGQoYiAtIHMsIDApO1xuICAgICAgICBjb25zdCByQm90ID0gdGhpcy5mdFRvV29ybGQoYiwgaCk7XG4gICAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgbFRvcC54LCBsVG9wLnksIGxCb3QueCwgbEJvdC55LCA4LCA2KTtcbiAgICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCByVG9wLngsIHJUb3AueSwgckJvdC54LCByQm90LnksIDgsIDYpO1xuXG4gICAgICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwoXG4gICAgICAgICAgdGhpcy5mdFRvV29ybGQoYiAvIDIsIC0wLjU1KS54LFxuICAgICAgICAgIHRoaXMuZnRUb1dvcmxkKGIgLyAyLCAtMC41NSkueSxcbiAgICAgICAgICBgU2luZ2xlIE5hcnJvdyBCb2x0OiAke2J9IGZ0IFx1MDBENyAke2h9IGZ0ID0gJHtiICogaH0gc3EgZnRgLFxuICAgICAgICAgICcjZmZmZmZmJyxcbiAgICAgICAgICAnIzFiMzY1MCdcbiAgICAgICAgKTtcbiAgICAgICAgdGhpcy5hZGRDYW52YXNMYWJlbChcbiAgICAgICAgICB0aGlzLmZ0VG9Xb3JsZChzICogMC4zNSwgaCAqIDAuMzIpLngsXG4gICAgICAgICAgdGhpcy5mdFRvV29ybGQocyAqIDAuMzUsIGggKiAwLjMyKS55LFxuICAgICAgICAgICc2IHNxIGZ0JyxcbiAgICAgICAgICAnIzFiMzY1MCcsXG4gICAgICAgICAgJyNmNmVlZGMnXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwoXG4gICAgICAgICAgdGhpcy5mdFRvV29ybGQoYiAtIHMgKiAwLjM1LCBoICogMC4zMikueCxcbiAgICAgICAgICB0aGlzLmZ0VG9Xb3JsZChiIC0gcyAqIDAuMzUsIGggKiAwLjMyKS55LFxuICAgICAgICAgICc2IHNxIGZ0JyxcbiAgICAgICAgICAnIzFiMzY1MCcsXG4gICAgICAgICAgJyNmNmVlZGMnXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwoXG4gICAgICAgICAgdGhpcy5mdFRvV29ybGQoYiAvIDIsIGggKiAwLjU1KS54LFxuICAgICAgICAgIHRoaXMuZnRUb1dvcmxkKGIgLyAyLCBoICogMC41NSkueSxcbiAgICAgICAgICAnTWFzc2l2ZSBUcmFwZXpvaWQgKDQ0IHNxIGZ0KScsXG4gICAgICAgICAgJyMxYjM2NTAnLFxuICAgICAgICAgICcjZjZlZWRjJ1xuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc2xpY2UnKSB7XG4gICAgICAgIGlmIChvLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgICAgIHRoaXMuZHJhd1RyaW1tZWRDb3JuZXJCYWRnZSgpO1xuICAgICAgICB9XG4gICAgICAgIC8vIENvcmUgKyBhbnkgdW5zbGljZWQgd2luZ3NcbiAgICAgICAgY29uc3QgbGVmdFB0czogVmVjMltdID0gW1xuICAgICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICAgIHsgeDogcywgeTogaCB9LFxuICAgICAgICAgIHsgeDogcywgeTogMCB9LFxuICAgICAgICBdO1xuICAgICAgICBjb25zdCByaWdodFB0czogVmVjMltdID0gW1xuICAgICAgICAgIHsgeDogYiAtIHMsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IGIsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IGIgLSBzLCB5OiAwIH0sXG4gICAgICAgIF07XG5cbiAgICAgICAgaWYgKCF0aGlzLmxlZnRBbHRTbGljZWQgJiYgIXRoaXMucmlnaHRBbHRTbGljZWQpIHtcbiAgICAgICAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3RyYXBfd2hvbGUnLCBbXG4gICAgICAgICAgICB7IHg6IDAsIHk6IGggfSxcbiAgICAgICAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgICAgICAgeyB4OiBiIC0gcywgeTogMCB9LFxuICAgICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgICAgXSk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5sZWZ0QWx0U2xpY2VkICYmICF0aGlzLnJpZ2h0QWx0U2xpY2VkKSB7XG4gICAgICAgICAgY29uc3Qgd2luZ0wgPSB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3dpbmdfbCcsIGxlZnRQdHMsIHsgZGVwdGg6IDE2IH0pO1xuICAgICAgICAgIHdpbmdMLnNwcml0ZS54IC09IDE0O1xuICAgICAgICAgIHRoaXMuY3JlYXRlQ2xvdGhQaWVjZSgndHJhcF9yZW0nLCBbXG4gICAgICAgICAgICB7IHg6IHMsIHk6IGggfSxcbiAgICAgICAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgICAgICAgeyB4OiBiIC0gcywgeTogMCB9LFxuICAgICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgICAgXSk7XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMubGVmdEFsdFNsaWNlZCAmJiB0aGlzLnJpZ2h0QWx0U2xpY2VkKSB7XG4gICAgICAgICAgdGhpcy5jcmVhdGVDbG90aFBpZWNlKCd0cmFwX3JlbScsIFtcbiAgICAgICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICAgICAgeyB4OiBiIC0gcywgeTogaCB9LFxuICAgICAgICAgICAgeyB4OiBiIC0gcywgeTogMCB9LFxuICAgICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgICAgXSk7XG4gICAgICAgICAgY29uc3Qgd2luZ1IgPSB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3dpbmdfcicsIHJpZ2h0UHRzLCB7IGRlcHRoOiAxNiB9KTtcbiAgICAgICAgICB3aW5nUi5zcHJpdGUueCArPSAxNDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmRyYXdEaW1lbnNpb25MYWJlbHMoKTtcbiAgICAgICAgdGhpcy5kcmF3R3VpZGVIaW50cygpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAnc25hcCcpIHtcbiAgICAgICAgaWYgKG8ua2luZCA9PT0gJ211bHRpcGFuZWwnKSB7XG4gICAgICAgICAgdGhpcy5kcmF3VHJpbW1lZENvcm5lckJhZGdlKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zZXR1cFRyYXBlem9pZFNuYXBQaWVjZXMoYiwgdG9wQiwgaCwgcyk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdjb21wbGV0ZScpIHtcbiAgICAgICAgaWYgKG8ua2luZCA9PT0gJ211bHRpcGFuZWwnKSB7XG4gICAgICAgICAgdGhpcy5kcmF3VHJpbW1lZENvcm5lckJhZGdlKCk7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgcmVjdFcgPSAoYiArIHRvcEIpIC8gMjtcbiAgICAgICAgdGhpcy5jcmVhdGVDbG90aFBpZWNlKCd0cmFwX3JlY3RfZG9uZScsIFtcbiAgICAgICAgICB7IHg6IHMsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IHMgKyByZWN0VywgeTogaCB9LFxuICAgICAgICAgIHsgeDogcyArIHJlY3RXLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICAgIF0pO1xuICAgICAgICBjb25zdCBhcmVhVHJhcCA9IHJlY3RXICogaDtcbiAgICAgICAgY29uc3Qgc3VtbWFyeSA9XG4gICAgICAgICAgby5raW5kID09PSAnbXVsdGlwYW5lbCdcbiAgICAgICAgICAgID8gYFRyYXBlem9pZCAke2FyZWFUcmFwfSArIDIgVHJpYW5nbGVzIDEyID0gNTYgc3EgZnRgXG4gICAgICAgICAgICA6IGAke3JlY3RXfSBmdCBcdTAwRDcgJHtofSBmdCA9ICR7YXJlYVRyYXB9IHNxIGZ0YDtcbiAgICAgICAgdGhpcy5kcmF3Q29tcGxldGVkUmVjdExhYmVscyhzLCByZWN0VywgaCwgc3VtbWFyeSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUG9zaXRpb24gc2hlYXJzIG5lYXRseSByZWFkeSB0byBzbGljZVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnc2xpY2UnKSB7XG4gICAgICBjb25zdCB0b3BMZWZ0ID0gdGhpcy5mdFRvV29ybGQocywgLTAuNDUpO1xuICAgICAgdGhpcy5zaGVhcnNTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKS5zZXRQb3NpdGlvbih0b3BMZWZ0LngsIHRvcExlZnQueSkuc2V0Um90YXRpb24oMCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2hlYXJzU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RyaW1tZWRDb3JuZXJCYWRnZSgpOiB2b2lkIHtcbiAgICBjb25zdCBvID0gdGhpcy5jdXJyZW50T3JkZXI7XG4gICAgY29uc3QgbWlkID0gdGhpcy5mdFRvV29ybGQoby5iYXNlIC8gMiwgLTEuMDUpO1xuICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwoXG4gICAgICBtaWQueCxcbiAgICAgIG1pZC55LFxuICAgICAgJ1RyaW1tZWQgQ29ybmVyIFBhbmVsczogMiBcdTAwRDcgKFx1MDBCRCBcdTAwRDcgMyBcdTAwRDcgNCkgPSAxMiBzcSBmdCAgXHUyNzEzJyxcbiAgICAgICcjZWFmZmY0JyxcbiAgICAgICcjMWU2YjQ4J1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwUGFyYWxsZWxvZ3JhbVNuYXBQaWVjZXMoYjogbnVtYmVyLCBoOiBudW1iZXIsIHM6IG51bWJlciwgaXNUcmlQYWlyOiBib29sZWFuKTogdm9pZCB7XG4gICAgLy8gU3RhdGlvbmFyeSBtYWluIGJvZHlcbiAgICBpZiAodGhpcy5hY3RpdmVTbGljZVNpZGUgPT09ICdsZWZ0Jykge1xuICAgICAgdGhpcy5jcmVhdGVDbG90aFBpZWNlKCdwYXJhX2JvZHknLCBbXG4gICAgICAgIHsgeDogcywgeTogaCB9LFxuICAgICAgICB7IHg6IGIsIHk6IGggfSxcbiAgICAgICAgeyB4OiBiICsgcywgeTogMCB9LFxuICAgICAgICB7IHg6IHMsIHk6IDAgfSxcbiAgICAgIF0pO1xuICAgICAgLy8gRGV0YWNoZWQgbGVmdCBvdmVyaGFuZyB0cmlhbmdsZVxuICAgICAgY29uc3Qgb3ZlciA9IHRoaXMuY3JlYXRlQ2xvdGhQaWVjZShcbiAgICAgICAgJ292ZXJoYW5nJyxcbiAgICAgICAgW1xuICAgICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICAgIHsgeDogcywgeTogaCB9LFxuICAgICAgICAgIHsgeDogcywgeTogMCB9LFxuICAgICAgICBdLFxuICAgICAgICB7IGRyYWdnYWJsZTogdHJ1ZSwgZGVwdGg6IDIwLCB0aW50V2FzaDogaXNUcmlQYWlyID8gJ3JnYmEoNjUsIDE0NSwgMjE1LCAwLjEpJyA6IHVuZGVmaW5lZCB9XG4gICAgICApO1xuICAgICAgb3Zlci5zcHJpdGUueCAtPSAxNjtcbiAgICAgIG92ZXIuaG9tZVggPSBvdmVyLnNwcml0ZS54O1xuICAgICAgLy8gVGFyZ2V0IHBvc2l0aW9uIGlzIHNoaWZ0ZWQgcmlnaHQgYnkgK2IgZnRcbiAgICAgIG92ZXIuc25hcFRhcmdldFggPSBvdmVyLmhvbWVYICsgMTYgKyBiICogdGhpcy51bml0UHg7XG4gICAgICBvdmVyLnNuYXBUYXJnZXRZID0gb3Zlci5ob21lWTtcblxuICAgICAgLy8gRGFzaGVkIGJsdWUgY2hhbGsgdGFyZ2V0IGdob3N0IG9uIHRoZSByaWdodCBzaWRlXG4gICAgICBjb25zdCBnID0gdGhpcy5ndWlkZUdyYXBoaWNzO1xuICAgICAgY29uc3QgcDEgPSB0aGlzLmZ0VG9Xb3JsZChiLCBoKTtcbiAgICAgIGNvbnN0IHAyID0gdGhpcy5mdFRvV29ybGQoYiArIHMsIGgpO1xuICAgICAgY29uc3QgcDMgPSB0aGlzLmZ0VG9Xb3JsZChiICsgcywgMCk7XG4gICAgICBnLmZpbGxTdHlsZSgweDQ5YTZmMCwgMC4xNik7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ocDEueCwgcDEueSk7XG4gICAgICBnLmxpbmVUbyhwMi54LCBwMi55KTtcbiAgICAgIGcubGluZVRvKHAzLngsIHAzLnkpO1xuICAgICAgZy5jbG9zZVBhdGgoKTtcbiAgICAgIGcuZmlsbFBhdGgoKTtcbiAgICAgIGcubGluZVN0eWxlKDMsIDB4MmI3ZGM0LCAwLjkpO1xuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBwMS54LCBwMS55LCBwMi54LCBwMi55LCA4LCA2KTtcbiAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgcDIueCwgcDIueSwgcDMueCwgcDMueSwgOCwgNik7XG4gICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKGcsIHAzLngsIHAzLnksIHAxLngsIHAxLnksIDgsIDYpO1xuXG4gICAgICBjb25zdCBnaG9zdENlbnRlciA9IHRoaXMuZnRUb1dvcmxkKGIgKyBzICogMC42MiwgaCAqIDAuNjYpO1xuICAgICAgdGhpcy5hZGRDYW52YXNMYWJlbChnaG9zdENlbnRlci54LCBnaG9zdENlbnRlci55LCAnU25hcCBIZXJlJywgJyNmZmZmZmYnLCAnIzJiN2RjNCcpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBTbGljZWQgb24gcmlnaHQgc2lkZSAoeCA9IGIpXG4gICAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3BhcmFfYm9keScsIFtcbiAgICAgICAgeyB4OiAwLCB5OiBoIH0sXG4gICAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgICB7IHg6IGIsIHk6IDAgfSxcbiAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICBdKTtcbiAgICAgIGNvbnN0IG92ZXIgPSB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoXG4gICAgICAgICdvdmVyaGFuZycsXG4gICAgICAgIFtcbiAgICAgICAgICB7IHg6IGIsIHk6IGggfSxcbiAgICAgICAgICB7IHg6IGIgKyBzLCB5OiAwIH0sXG4gICAgICAgICAgeyB4OiBiLCB5OiAwIH0sXG4gICAgICAgIF0sXG4gICAgICAgIHsgZHJhZ2dhYmxlOiB0cnVlLCBkZXB0aDogMjAgfVxuICAgICAgKTtcbiAgICAgIG92ZXIuc3ByaXRlLnggKz0gMTY7XG4gICAgICBvdmVyLmhvbWVYID0gb3Zlci5zcHJpdGUueDtcbiAgICAgIG92ZXIuc25hcFRhcmdldFggPSBvdmVyLmhvbWVYIC0gMTYgLSBiICogdGhpcy51bml0UHg7XG4gICAgICBvdmVyLnNuYXBUYXJnZXRZID0gb3Zlci5ob21lWTtcblxuICAgICAgY29uc3QgZyA9IHRoaXMuZ3VpZGVHcmFwaGljcztcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5mdFRvV29ybGQoMCwgaCk7XG4gICAgICBjb25zdCBwMiA9IHRoaXMuZnRUb1dvcmxkKHMsIDApO1xuICAgICAgY29uc3QgcDMgPSB0aGlzLmZ0VG9Xb3JsZCgwLCAwKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4NDlhNmYwLCAwLjE2KTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICAgIGcubGluZVRvKHAyLngsIHAyLnkpO1xuICAgICAgZy5saW5lVG8ocDMueCwgcDMueSk7XG4gICAgICBnLmNsb3NlUGF0aCgpO1xuICAgICAgZy5maWxsUGF0aCgpO1xuICAgICAgZy5saW5lU3R5bGUoMywgMHgyYjdkYzQsIDAuOSk7XG4gICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKGcsIHAxLngsIHAxLnksIHAyLngsIHAyLnksIDgsIDYpO1xuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBwMi54LCBwMi55LCBwMy54LCBwMy55LCA4LCA2KTtcbiAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgcDMueCwgcDMueSwgcDEueCwgcDEueSwgOCwgNik7XG5cbiAgICAgIGNvbnN0IGdob3N0Q2VudGVyID0gdGhpcy5mdFRvV29ybGQocyAqIDAuMzUsIGggKiAwLjM1KTtcbiAgICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwoZ2hvc3RDZW50ZXIueCwgZ2hvc3RDZW50ZXIueSwgJ1NuYXAgSGVyZScsICcjZmZmZmZmJywgJyMyYjdkYzQnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNldHVwVHJhcGV6b2lkU25hcFBpZWNlcyhiOiBudW1iZXIsIHRvcEI6IG51bWJlciwgaDogbnVtYmVyLCBzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAvLyBDZW50ZXIgcmVjdGFuZ2xlIFtzIC4uIGItc11cbiAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3RyYXBfY29yZScsIFtcbiAgICAgIHsgeDogcywgeTogaCB9LFxuICAgICAgeyB4OiBiIC0gcywgeTogaCB9LFxuICAgICAgeyB4OiBiIC0gcywgeTogMCB9LFxuICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgXSk7XG5cbiAgICAvLyBSaWdodCB3aW5nIHN0YXlzIG9uIHRoZSByaWdodCBlZGdlIChmb3JtcyBsb3dlci1sZWZ0IGhhbGYgb2YgdGhlIDN4NCBzaWRlIHJlY3RhbmdsZSlcbiAgICB0aGlzLmNyZWF0ZUNsb3RoUGllY2UoJ3dpbmdfcl9maXhlZCcsIFtcbiAgICAgIHsgeDogYiAtIHMsIHk6IGggfSxcbiAgICAgIHsgeDogYiwgeTogaCB9LFxuICAgICAgeyB4OiBiIC0gcywgeTogMCB9LFxuICAgIF0pO1xuXG4gICAgLy8gTGVmdCB3aW5nIGRldGFjaGVzIGFuZCBmbGlwcyAxODBcdTAwQjAgb250byB0aGUgcmlnaHQgd2luZyB0byBjb21wbGV0ZSBhICh0b3BCICsgcykgeCBoIHJlY3RhbmdsZSFcbiAgICBjb25zdCB3aW5nTCA9IHRoaXMuY3JlYXRlQ2xvdGhQaWVjZShcbiAgICAgICd3aW5nX2xfbW92ZScsXG4gICAgICBbXG4gICAgICAgIHsgeDogMCwgeTogaCB9LFxuICAgICAgICB7IHg6IHMsIHk6IGggfSxcbiAgICAgICAgeyB4OiBzLCB5OiAwIH0sXG4gICAgICBdLFxuICAgICAgeyBkcmFnZ2FibGU6IHRydWUsIGRlcHRoOiAyMCB9XG4gICAgKTtcbiAgICB3aW5nTC5zcHJpdGUueCAtPSAxODtcbiAgICB3aW5nTC5ob21lWCA9IHdpbmdMLnNwcml0ZS54O1xuXG4gICAgLy8gVGFyZ2V0IGNlbnRlciBmb3IgdGhlIDE4MC1kZWcgcm90YXRlZCBsZWZ0IHdpbmcgc2l0cyBvbiBbYi1zIC4uIGIsIDAgLi4gaF1cbiAgICBjb25zdCB0YXJnZXRXb3JsZCA9IHRoaXMuZnRUb1dvcmxkKGIgLSBzICsgcyAvIDIsIGggLyAyKTtcbiAgICB3aW5nTC5zbmFwVGFyZ2V0WCA9IHRhcmdldFdvcmxkLng7XG4gICAgd2luZ0wuc25hcFRhcmdldFkgPSB0YXJnZXRXb3JsZC55O1xuICAgIHdpbmdMLnNuYXBUYXJnZXRSb3QgPSBNYXRoLlBJO1xuXG4gICAgLy8gQmx1ZSBjaGFsayBnaG9zdCB0YXJnZXQgY29tcGxldGluZyB0aGUgcmlnaHQtc2lkZSByZWN0YW5nbGVcbiAgICBjb25zdCBnID0gdGhpcy5ndWlkZUdyYXBoaWNzO1xuICAgIGNvbnN0IHAxID0gdGhpcy5mdFRvV29ybGQoYiAtIHMsIDApO1xuICAgIGNvbnN0IHAyID0gdGhpcy5mdFRvV29ybGQoYiwgMCk7XG4gICAgY29uc3QgcDMgPSB0aGlzLmZ0VG9Xb3JsZChiLCBoKTtcbiAgICBnLmZpbGxTdHlsZSgweDQ5YTZmMCwgMC4xNik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhwMS54LCBwMS55KTtcbiAgICBnLmxpbmVUbyhwMi54LCBwMi55KTtcbiAgICBnLmxpbmVUbyhwMy54LCBwMy55KTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweDJiN2RjNCwgMC45KTtcbiAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKGcsIHAxLngsIHAxLnksIHAyLngsIHAyLnksIDgsIDYpO1xuICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgcDIueCwgcDIueSwgcDMueCwgcDMueSwgOCwgNik7XG4gICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBwMy54LCBwMy55LCBwMS54LCBwMS55LCA4LCA2KTtcblxuICAgIGNvbnN0IGdob3N0Q2VudGVyID0gdGhpcy5mdFRvV29ybGQoYiAtIHMgKiAwLjM1LCBoICogMC4zNSk7XG4gICAgdGhpcy5hZGRDYW52YXNMYWJlbChnaG9zdENlbnRlci54LCBnaG9zdENlbnRlci55LCAnUGFpciAmIFNuYXAnLCAnI2ZmZmZmZicsICcjMmI3ZGM0Jyk7XG5cbiAgICAvLyBTaG93IGNvcmUgd2lkdGggbGFiZWxcbiAgICBjb25zdCBjb3JlTWlkID0gdGhpcy5mdFRvV29ybGQocyArIHRvcEIgLyAyLCBoICogMC41KTtcbiAgICB0aGlzLmFkZENhbnZhc0xhYmVsKGNvcmVNaWQueCwgY29yZU1pZC55LCBgJHt0b3BCfSBcdTAwRDcgJHtofSBDb3JlYCwgJyMxYjM2NTAnLCAnI2Y2ZWVkYycpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGltZW5zaW9uTGFiZWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IG8gPSB0aGlzLmN1cnJlbnRPcmRlcjtcbiAgICBjb25zdCBiID0gby5iYXNlO1xuICAgIGNvbnN0IGggPSBvLmhlaWdodDtcbiAgICBjb25zdCBzID0gby5zaGVhck9mZnNldDtcbiAgICBjb25zdCBzbGFudCA9IHNsYW50TGVuZ3RoKHMsIGgpO1xuXG4gICAgLy8gQm90dG9tIGJhc2UgbGFiZWxcbiAgICBjb25zdCBib3RNaWQgPSB0aGlzLmZ0VG9Xb3JsZChiIC8gMiwgaCArIDAuNDUpO1xuICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwoXG4gICAgICBib3RNaWQueCxcbiAgICAgIGJvdE1pZC55LFxuICAgICAgby5raW5kID09PSAndHJhcGV6b2lkJyB8fCBvLmtpbmQgPT09ICdtdWx0aXBhbmVsJyA/IGBiXHUyMDgxID0gJHtifSBmdGAgOiBgYmFzZSA9ICR7Yn0gZnRgLFxuICAgICAgJyNmZmZmZmYnLFxuICAgICAgJyMxYjM2NTAnXG4gICAgKTtcblxuICAgIC8vIFRvcCBiYXNlIGxhYmVsIGZvciB0cmFwZXpvaWQvbXVsdGlwYW5lbFxuICAgIGlmIChvLnRvcEJhc2UgIT09IHVuZGVmaW5lZCkge1xuICAgICAgY29uc3QgdG9wTWlkID0gdGhpcy5mdFRvV29ybGQoYiAvIDIsIC0wLjQ1KTtcbiAgICAgIHRoaXMuYWRkQ2FudmFzTGFiZWwodG9wTWlkLngsIHRvcE1pZC55LCBgYlx1MjA4MiA9ICR7by50b3BCYXNlfSBmdGAsICcjZmZmZmZmJywgJyMxYjM2NTAnKTtcbiAgICB9XG5cbiAgICAvLyBTbGFudCBzaWRlIG11dGVkIHdhcm5pbmcgbGFiZWwgKHNob3dzIHN0dWRlbnRzIHNsYW50ICE9IGhlaWdodClcbiAgICBjb25zdCBzbGFudE1pZCA9IHRoaXMuZnRUb1dvcmxkKHMgKiAwLjQyIC0gMC42NSwgaCAqIDAuNSk7XG4gICAgdGhpcy5hZGRDYW52YXNMYWJlbChzbGFudE1pZC54LCBzbGFudE1pZC55LCBgc2xhbnQgJHtzbGFudH0gZnRgLCAnI2ZmZjBmMCcsICcjN2EzNTM1Jyk7XG5cbiAgICAvLyBUcnVlIHBlcnBlbmRpY3VsYXIgaGVpZ2h0IGxhYmVsXG4gICAgY29uc3QgaFBvcyA9IHRoaXMuZnRUb1dvcmxkKHMgKyAwLjY4LCBoICogMC41KTtcbiAgICB0aGlzLmFkZENhbnZhc0xhYmVsKGhQb3MueCwgaFBvcy55LCBgaCA9ICR7aH0gZnQgKDkwXHUwMEIwKWAsICcjZWVmOGZmJywgJyMyYjdkYzQnKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0d1aWRlSGludHMoKTogdm9pZCB7XG4gICAgY29uc3QgbyA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGNvbnN0IGggPSBvLmhlaWdodDtcbiAgICBjb25zdCBzID0gby5zaGVhck9mZnNldDtcbiAgICBjb25zdCBnID0gdGhpcy5ndWlkZUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGRyYXdBbHRpdHVkZUhpbnQgPSAoeEZ0OiBudW1iZXIsIHN0cm9uZzogYm9vbGVhbikgPT4ge1xuICAgICAgY29uc3QgdG9wID0gdGhpcy5mdFRvV29ybGQoeEZ0LCAwKTtcbiAgICAgIGNvbnN0IGJvdCA9IHRoaXMuZnRUb1dvcmxkKHhGdCwgaCk7XG4gICAgICBnLmxpbmVTdHlsZShzdHJvbmcgPyAzIDogMiwgMHgyYjdkYzQsIHN0cm9uZyA/IDAuOCA6IDAuNDIpO1xuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCB0b3AueCwgdG9wLnksIGJvdC54LCBib3QueSwgOSwgNyk7XG5cbiAgICAgIC8vIFNtYWxsIDkwXHUwMEIwIHJpZ2h0LWFuZ2xlIHNxdWFyZSBhdCBiYXNlXG4gICAgICBjb25zdCBzcSA9IE1hdGgubWF4KDEwLCBNYXRoLnJvdW5kKHRoaXMudW5pdFB4ICogMC4yNCkpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHgyYjdkYzQsIHN0cm9uZyA/IDAuOSA6IDAuNTUpO1xuICAgICAgZy5zdHJva2VSZWN0KGJvdC54LCBib3QueSAtIHNxLCBzcSwgc3EpO1xuICAgIH07XG5cbiAgICBpZiAoby5raW5kID09PSAndHJhcGV6b2lkJyB8fCBvLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgaWYgKCF0aGlzLmxlZnRBbHRTbGljZWQpIGRyYXdBbHRpdHVkZUhpbnQocywgQm9vbGVhbihvLnNob3dHdWlkZUhpbnQpKTtcbiAgICAgIGlmICghdGhpcy5yaWdodEFsdFNsaWNlZCkgZHJhd0FsdGl0dWRlSGludChvLmJhc2UgLSBzLCBCb29sZWFuKG8uc2hvd0d1aWRlSGludCkpO1xuICAgIH0gZWxzZSB7XG4gICAgICBkcmF3QWx0aXR1ZGVIaW50KHMsIEJvb2xlYW4oby5zaG93R3VpZGVIaW50KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q29tcGxldGVkUmVjdExhYmVscyhzdGFydFhGdDogbnVtYmVyLCByZWN0V0Z0OiBudW1iZXIsIGhGdDogbnVtYmVyLCB0ZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB0b3AgPSB0aGlzLmZ0VG9Xb3JsZChzdGFydFhGdCArIHJlY3RXRnQgLyAyLCAtMC40NSk7XG4gICAgY29uc3QgbGVmdCA9IHRoaXMuZnRUb1dvcmxkKHN0YXJ0WEZ0IC0gMC43NSwgaEZ0IC8gMik7XG4gICAgY29uc3QgY2VudGVyID0gdGhpcy5mdFRvV29ybGQoc3RhcnRYRnQgKyByZWN0V0Z0IC8gMiwgaEZ0IC8gMik7XG5cbiAgICB0aGlzLmFkZENhbnZhc0xhYmVsKHRvcC54LCB0b3AueSwgYHdpZHRoID0gJHtyZWN0V0Z0fSBmdGAsICcjZmZmZmZmJywgJyMxYjM2NTAnKTtcbiAgICB0aGlzLmFkZENhbnZhc0xhYmVsKGxlZnQueCwgbGVmdC55LCBgaCA9ICR7aEZ0fSBmdGAsICcjZWVmOGZmJywgJyMyYjdkYzQnKTtcbiAgICB0aGlzLmFkZENhbnZhc0xhYmVsKGNlbnRlci54LCBjZW50ZXIueSwgdGV4dCwgJyNmZmZmZmYnLCAnIzFlNmI0OCcsIDE3KTtcblxuICAgIC8vIDkwLWRlZ3JlZSBjb3JuZXIgc3F1YXJlIG9uIGNvbXBsZXRlZCByZWN0YW5nbGVcbiAgICBjb25zdCBzcSA9IE1hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHRoaXMudW5pdFB4ICogMC4yNikpO1xuICAgIGNvbnN0IGJsID0gdGhpcy5mdFRvV29ybGQoc3RhcnRYRnQsIGhGdCk7XG4gICAgdGhpcy5ndWlkZUdyYXBoaWNzLmxpbmVTdHlsZSgyLjUsIDB4MmI3ZGM0LCAwLjk1KTtcbiAgICB0aGlzLmd1aWRlR3JhcGhpY3Muc3Ryb2tlUmVjdChibC54LCBibC55IC0gc3EsIHNxLCBzcSk7XG4gIH1cblxuICBwcml2YXRlIGFkZENhbnZhc0xhYmVsKFxuICAgIHg6IG51bWJlcixcbiAgICB5OiBudW1iZXIsXG4gICAgdGV4dDogc3RyaW5nLFxuICAgIGZnOiBzdHJpbmcsXG4gICAgYmc6IHN0cmluZyxcbiAgICBmb250U2l6ZSA9IDEzXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHRleHQsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1ZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGAke2ZvbnRTaXplfXB4YCxcbiAgICAgICAgY29sb3I6IGZnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGJnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDQgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICB0aGlzLmxhYmVsR3JvdXAuYWRkKGxhYmVsKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTGl2ZUN1dEZlZWRiYWNrKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmN1dEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGR4ID0gdGhpcy5kcmFnQ3VycmVudC54IC0gdGhpcy5kcmFnU3RhcnQueDtcbiAgICBjb25zdCBkeSA9IHRoaXMuZHJhZ0N1cnJlbnQueSAtIHRoaXMuZHJhZ1N0YXJ0Lnk7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHgsIGR5KTtcblxuICAgIC8vIFJvdGF0ZSBzaGVhcnMgYWxvbmcgZHJhZyB2ZWN0b3JcbiAgICBjb25zdCBhbmdsZVJhZCA9IE1hdGguYXRhbjIoZHksIGR4KSArIE1hdGguUEkgLyAyO1xuICAgIHRoaXMuc2hlYXJzU3ByaXRlXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuZHJhZ0N1cnJlbnQueCwgdGhpcy5kcmFnQ3VycmVudC55KVxuICAgICAgLnNldFJvdGF0aW9uKGRpc3QgPiA4ID8gYW5nbGVSYWQgOiAwKTtcblxuICAgIGlmIChkaXN0IDwgMTQpIHJldHVybjtcblxuICAgIGNvbnN0IGFuZ2xlVG9CYXNlID0gY29tcHV0ZUFuZ2xlVG9CYXNlRGVnKHRoaXMuZHJhZ1N0YXJ0LCB0aGlzLmRyYWdDdXJyZW50KTtcbiAgICBjb25zdCBlcnJEZWcgPSBwZXJwZW5kaWN1bGFyRXJyb3JEZWcodGhpcy5kcmFnU3RhcnQsIHRoaXMuZHJhZ0N1cnJlbnQpO1xuICAgIGNvbnN0IGFjYyA9IGFjY3VyYWN5RnJvbUVycm9yRGVnKGVyckRlZyk7XG4gICAgY29uc3QgaXNCYWQgPSBlcnJEZWcgPiAxMjtcblxuICAgIC8vIERyYXcgY2hhbGsgZ3VpZGVsaW5lXG4gICAgY29uc3QgY29sb3IgPSBpc0JhZCA/IDB4ZDk0ODQ4IDogMHgzYjlhZTg7XG4gICAgZy5saW5lU3R5bGUoNCwgY29sb3IsIDAuOTUpO1xuICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUoZywgdGhpcy5kcmFnU3RhcnQueCwgdGhpcy5kcmFnU3RhcnQueSwgdGhpcy5kcmFnQ3VycmVudC54LCB0aGlzLmRyYWdDdXJyZW50LnksIDEwLCA2KTtcblxuICAgIC8vIERyYXcgbGl2ZSA5MFx1MDBCMCByaWdodC1hbmdsZSBjYXJwZW50ZXIncyBzcXVhcmUgd2hlbiBhbGlnbmVkIHdpdGggcGVycGVuZGljdWxhciBhbHRpdHVkZVxuICAgIGNvbnN0IGJhc2VZID0gdGhpcy5mdFRvV29ybGQoMCwgdGhpcy5jdXJyZW50T3JkZXIuaGVpZ2h0KS55O1xuICAgIGNvbnN0IGNyb3NzWCA9IHNlZ21lbnRJbnRlcnNlY3RIb3Jpem9udGFsKHRoaXMuZHJhZ1N0YXJ0LCB0aGlzLmRyYWdDdXJyZW50LCBiYXNlWSk7XG4gICAgaWYgKCFpc0JhZCAmJiBjcm9zc1ggIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IHNxID0gTWF0aC5tYXgoMTIsIE1hdGgucm91bmQodGhpcy51bml0UHggKiAwLjI4KSk7XG4gICAgICBnLmxpbmVTdHlsZSgzLCAweDVjYzBmZiwgMSk7XG4gICAgICBnLnN0cm9rZVJlY3QoY3Jvc3NYLCBiYXNlWSAtIHNxLCBzcSwgc3EpO1xuICAgIH1cblxuICAgIGNvbnN0IHN0YXR1cyA9IGlzQmFkXG4gICAgICA/ICdTbGFudCBhbmdsZSEgQWltIHN0cmFpZ2h0IGRvd24gKDkwXHUwMEIwKSdcbiAgICAgIDogZXJyRGVnIDw9IDNcbiAgICAgICAgPyAnUGVyZmVjdCA5MFx1MDBCMCB0cnVlIGFsdGl0dWRlISdcbiAgICAgICAgOiAnVHJ1ZSBwZXJwZW5kaWN1bGFyIGFsdGl0dWRlISc7XG4gICAgdGhpcy51aS51cGRhdGVDaGFsa01ldGVyKGFuZ2xlVG9CYXNlLCBhY2MsIGlzQmFkLCBzdGF0dXMpO1xuXG4gICAgLy8gU29mdCBwZXJpb2RpYyBjaGFsayBzY3JhdGNoIHNvdW5kXG4gICAgY29uc3Qgbm93ID0gdGhpcy50aW1lLm5vdztcbiAgICBpZiAobm93IC0gdGhpcy5sYXN0Q2hhbGtTb3VuZEF0ID4gMjQwKSB7XG4gICAgICB0aGlzLmxhc3RDaGFsa1NvdW5kQXQgPSBub3c7XG4gICAgICBsb2Z0QXVkaW8ucGxheSgnY2hhbGsnLCB7IHZvbHVtZTogMC4yNSwgaml0dGVyOiAwLjEgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZVNsaWNlQ3V0KCk6IHZvaWQge1xuICAgIHRoaXMuY3V0R3JhcGhpY3MuY2xlYXIoKTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChcbiAgICAgIHRoaXMuZHJhZ0N1cnJlbnQueCAtIHRoaXMuZHJhZ1N0YXJ0LngsXG4gICAgICB0aGlzLmRyYWdDdXJyZW50LnkgLSB0aGlzLmRyYWdTdGFydC55XG4gICAgKTtcbiAgICBpZiAoZGlzdCA8IDM2KSB7XG4gICAgICB0aGlzLnVpLnVwZGF0ZUNoYWxrTWV0ZXIobnVsbCwgMCwgZmFsc2UsICdEcmFnIGFsbCB0aGUgd2F5IGFjcm9zcyB0aGUgY2FudmFzJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgbyA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGNvbnN0IHRvcFkgPSB0aGlzLmZ0VG9Xb3JsZCgwLCAwKS55O1xuICAgIGNvbnN0IGJvdFkgPSB0aGlzLmZ0VG9Xb3JsZCgwLCBvLmhlaWdodCkueTtcblxuICAgIGlmICghc2VnbWVudENyb3NzZXNCYW5kKHRoaXMuZHJhZ1N0YXJ0LCB0aGlzLmRyYWdDdXJyZW50LCB0b3BZLCBib3RZKSkge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoJ0RyYWcgdGhlIHNoZWFycyBmcm9tIHRoZSB0b3AgZWRnZSBhbGwgdGhlIHdheSB0byB0aGUgYmFzZSEnLCAnaW5mbycsIDIwMDApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGFuZ2xlVG9CYXNlID0gY29tcHV0ZUFuZ2xlVG9CYXNlRGVnKHRoaXMuZHJhZ1N0YXJ0LCB0aGlzLmRyYWdDdXJyZW50KTtcbiAgICBjb25zdCBlcnJEZWcgPSBwZXJwZW5kaWN1bGFyRXJyb3JEZWcodGhpcy5kcmFnU3RhcnQsIHRoaXMuZHJhZ0N1cnJlbnQpO1xuICAgIGNvbnN0IGFjYyA9IGFjY3VyYWN5RnJvbUVycm9yRGVnKGVyckRlZyk7XG5cbiAgICAvLyBDaGVjayBpZiBjdXQgaXMgc2xhbnRlZCAobm90IHBlcnBlbmRpY3VsYXIhKVxuICAgIGlmIChlcnJEZWcgPiAxMikge1xuICAgICAgdGhpcy50cmlnZ2VyQmFkQ3V0KFxuICAgICAgICBgU2xhbnQgQ3V0ICgke2FuZ2xlVG9CYXNlLnRvRml4ZWQoMCl9XHUwMEIwKSEgTmV2ZXIgY3V0IGFsb25nIHRoZSBzbGFudCBcdTIwMTQgc2xpY2Ugc3RyYWlnaHQgZG93biBhdCA5MFx1MDBCMCBmb3IgdHJ1ZSBoZWlnaHQuYFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDaGVjayBob3Jpem9udGFsIHBsYWNlbWVudCBvZiB2ZXJ0aWNhbCBjdXRcbiAgICBjb25zdCBtaWRZID0gKHRvcFkgKyBib3RZKSAvIDI7XG4gICAgY29uc3QgY3V0V29ybGRYID1cbiAgICAgIHNlZ21lbnRJbnRlcnNlY3RIb3Jpem9udGFsKHRoaXMuZHJhZ1N0YXJ0LCB0aGlzLmRyYWdDdXJyZW50LCBtaWRZKSA/P1xuICAgICAgKHRoaXMuZHJhZ1N0YXJ0LnggKyB0aGlzLmRyYWdDdXJyZW50LngpIC8gMjtcbiAgICBjb25zdCBjdXRYRnQgPSAoY3V0V29ybGRYIC0gdGhpcy5vcmlnaW5YKSAvIHRoaXMudW5pdFB4O1xuXG4gICAgaWYgKG8ua2luZCA9PT0gJ3BhcmFsbGVsb2dyYW0nIHx8IG8ua2luZCA9PT0gJ3RyaWFuZ2xlJykge1xuICAgICAgY29uc3QgbGVmdFpvbmUgPSBjdXRYRnQgPj0gMC4yICYmIGN1dFhGdCA8PSBvLnNoZWFyT2Zmc2V0ICsgMS44O1xuICAgICAgY29uc3QgcmlnaHRab25lID0gY3V0WEZ0ID49IG8uYmFzZSAtIDEuNSAmJiBjdXRYRnQgPD0gby5iYXNlICsgby5zaGVhck9mZnNldCAtIDAuMjtcblxuICAgICAgaWYgKCFsZWZ0Wm9uZSAmJiAhcmlnaHRab25lKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckJhZEN1dChcbiAgICAgICAgICAnTWlzc2VkIHRoZSBvdmVyaGFuZyBhbHRpdHVkZSEgU2xpY2Ugc3RyYWlnaHQgZG93biBmcm9tIGEgY29ybmVyIHZlcnRleCB0byBzZXBhcmF0ZSB0aGUgb3ZlcmhhbmcgdHJpYW5nbGUuJ1xuICAgICAgICApO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHRoaXMuYWN0aXZlU2xpY2VTaWRlID0gbGVmdFpvbmUgPyAnbGVmdCcgOiAncmlnaHQnO1xuICAgICAgY29uc3QgY3V0WCA9IHRoaXMuYWN0aXZlU2xpY2VTaWRlID09PSAnbGVmdCcgPyBvLnNoZWFyT2Zmc2V0IDogby5iYXNlO1xuICAgICAgdGhpcy5leGVjdXRlQ2xlYW5TbGljZShjdXRYLCBhY2MsIGFuZ2xlVG9CYXNlKTtcbiAgICB9IGVsc2UgaWYgKG8ua2luZCA9PT0gJ3RyYXBlem9pZCcgfHwgby5raW5kID09PSAnbXVsdGlwYW5lbCcpIHtcbiAgICAgIGNvbnN0IGxlZnRBbHQgPSBvLnNoZWFyT2Zmc2V0O1xuICAgICAgY29uc3QgcmlnaHRBbHQgPSBvLmJhc2UgLSBvLnNoZWFyT2Zmc2V0O1xuICAgICAgY29uc3QgbmVhckxlZnQgPSBNYXRoLmFicyhjdXRYRnQgLSBsZWZ0QWx0KSA8PSAxLjc1O1xuICAgICAgY29uc3QgbmVhclJpZ2h0ID0gTWF0aC5hYnMoY3V0WEZ0IC0gcmlnaHRBbHQpIDw9IDEuNzU7XG5cbiAgICAgIGlmIChuZWFyTGVmdCAmJiAhdGhpcy5sZWZ0QWx0U2xpY2VkKSB7XG4gICAgICAgIHRoaXMubGVmdEFsdFNsaWNlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZXhlY3V0ZUNsZWFuU2xpY2UobGVmdEFsdCwgYWNjLCBhbmdsZVRvQmFzZSk7XG4gICAgICB9IGVsc2UgaWYgKG5lYXJSaWdodCAmJiAhdGhpcy5yaWdodEFsdFNsaWNlZCkge1xuICAgICAgICB0aGlzLnJpZ2h0QWx0U2xpY2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5leGVjdXRlQ2xlYW5TbGljZShyaWdodEFsdCwgYWNjLCBhbmdsZVRvQmFzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnRyaWdnZXJCYWRDdXQoXG4gICAgICAgICAgJ1NsaWNlIHN0cmFpZ2h0IGRvd24gZnJvbSB0aGUgdG9wLWxlZnQgb3IgdG9wLXJpZ2h0IGNvcm5lciBvZiB0aGUgdHJhcGV6b2lkISdcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGV4ZWN1dGVDbGVhblNsaWNlKGN1dFhGdDogbnVtYmVyLCBhY2M6IG51bWJlciwgYW5nbGVEZWc6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMub3JkZXJBY2N1cmFjeVNhbXBsZXMucHVzaChhY2MpO1xuICAgIHRoaXMubGFzdEFjY3VyYWN5UGN0ID0gYWNjO1xuXG4gICAgbG9mdEF1ZGlvLnBsYXkoJ3NuaXAnKTtcbiAgICBsb2Z0QXVkaW8ucGxheSgnc2xpY2UnLCB7IHZvbHVtZTogMC43IH0pO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTUpO1xuXG4gICAgLy8gQ2hhbGsgZHVzdCBidXJzdCBhbG9uZyB0aGUgZXhhY3QgcGVycGVuZGljdWxhciBjdXQgbGluZVxuICAgIGNvbnN0IHRvcCA9IHRoaXMuZnRUb1dvcmxkKGN1dFhGdCwgMCk7XG4gICAgY29uc3QgYm90ID0gdGhpcy5mdFRvV29ybGQoY3V0WEZ0LCB0aGlzLmN1cnJlbnRPcmRlci5oZWlnaHQpO1xuICAgIHRoaXMuc3Bhd25DaGFsa0J1cnN0KHRvcC54LCB0b3AueSwgYm90LngsIGJvdC55LCAyNCk7XG5cbiAgICAvLyBTbmlwIGFuaW1hdGlvbiBvbiBzaGVhcnNcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5zaGVhcnNTcHJpdGUsXG4gICAgICBzY2FsZVg6IDAuMzYsXG4gICAgICBzY2FsZVk6IDAuNTIsXG4gICAgICBkdXJhdGlvbjogODUsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgIH0pO1xuXG4gICAgdGhpcy51aS51cGRhdGVDaGFsa01ldGVyKGFuZ2xlRGVnLCBhY2MsIGZhbHNlLCBgQ2xlYW4gOTBcdTAwQjAgc2xpY2UhICgke2FjY30lIGFjY3VyYWN5KWApO1xuXG4gICAgY29uc3QgbyA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGlmIChvLmtpbmQgPT09ICd0cmFwZXpvaWQnIHx8IG8ua2luZCA9PT0gJ211bHRpcGFuZWwnKSB7XG4gICAgICBjb25zdCByZW1haW5pbmcgPSAodGhpcy5sZWZ0QWx0U2xpY2VkID8gMCA6IDEpICsgKHRoaXMucmlnaHRBbHRTbGljZWQgPyAwIDogMSk7XG4gICAgICBpZiAocmVtYWluaW5nID4gMCkge1xuICAgICAgICB0aGlzLnVpLnNob3dUb2FzdCgnQ2xlYW4gOTBcdTAwQjAgYWx0aXR1ZGUgc2xpY2UhIE5vdyBzbGljZSB0aGUgb3RoZXIgcGVycGVuZGljdWxhciBhbHRpdHVkZS4nLCAnc3VjY2VzcycsIDIwMDApO1xuICAgICAgICB0aGlzLnJlYnVpbGRDdXJyZW50UGhhc2VWaXN1YWxzKCk7XG4gICAgICAgIHRoaXMudWkudXBkYXRlUGhhc2VVSShvLCAnc2xpY2UnLCByZW1haW5pbmcpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5waGFzZSA9ICdzbmFwJztcbiAgICB0aGlzLnJlYnVpbGRDdXJyZW50UGhhc2VWaXN1YWxzKCk7XG4gICAgdGhpcy51aS51cGRhdGVQaGFzZVVJKG8sICdzbmFwJyk7XG4gICAgdGhpcy51aS5zaG93VG9hc3QoJ0NyaXNwIHBlcnBlbmRpY3VsYXIgY3V0ISBEcmFnIG9yIHRhcCB0aGUgb3ZlcmhhbmcgdG8gc25hcCBpdCBpbnRvIGEgcmVjdGFuZ2xlLicsICdzdWNjZXNzJywgMjIwMCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJCYWRDdXQocmVhc29uOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCB3YXN0ZVBlbmFsdHkgPSA4O1xuICAgIHRoaXMub3JkZXJXYXN0ZSArPSB3YXN0ZVBlbmFsdHk7XG4gICAgdGhpcy5mYWJyaWNXYXN0ZSArPSB3YXN0ZVBlbmFsdHk7XG4gICAgdGhpcy5ib2x0UmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy5ib2x0UmVtYWluaW5nIC0gd2FzdGVQZW5hbHR5KTtcblxuICAgIGxvZnRBdWRpby5wbGF5KCdlcnJvcicpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzIwLCAzMCwgMjBdKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNDAsIDAuMDA0NSk7XG5cbiAgICAvLyBEcmF3IGphZ2dlZCBjcmltc29uIGlsbC1maXR0aW5nIGN1dCBtYXJrXG4gICAgdGhpcy5jdXRHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuY3V0R3JhcGhpY3MubGluZVN0eWxlKDUsIDB4ZDEzODM4LCAwLjk1KTtcbiAgICB0aGlzLmN1dEdyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuY3V0R3JhcGhpY3MubW92ZVRvKHRoaXMuZHJhZ1N0YXJ0LngsIHRoaXMuZHJhZ1N0YXJ0LnkpO1xuICAgIHRoaXMuY3V0R3JhcGhpY3MubGluZVRvKHRoaXMuZHJhZ0N1cnJlbnQueCwgdGhpcy5kcmFnQ3VycmVudC55KTtcbiAgICB0aGlzLmN1dEdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcblxuICAgIHRoaXMudWkudXBkYXRlU3RhdHModGhpcy5ib2x0UmVtYWluaW5nLCB0aGlzLmZhYnJpY1dhc3RlLCB0aGlzLnRvdGFsUHJvZml0KTtcbiAgICB0aGlzLnVpLnVwZGF0ZUNoYWxrTWV0ZXIoXG4gICAgICBjb21wdXRlQW5nbGVUb0Jhc2VEZWcodGhpcy5kcmFnU3RhcnQsIHRoaXMuZHJhZ0N1cnJlbnQpLFxuICAgICAgMjAsXG4gICAgICB0cnVlLFxuICAgICAgYElsbC1maXR0aW5nIGN1dCEgLSR7d2FzdGVQZW5hbHR5fSBzcSBmdCB3YXN0ZWRgXG4gICAgKTtcbiAgICB0aGlzLnVpLnNob3dUb2FzdChgJHtyZWFzb259ICgtJHt3YXN0ZVBlbmFsdHl9IHNxIGZ0IGNsb3RoIHdhc3RlZClgLCAnZXJyb3InLCAzMDAwKTtcblxuICAgIGlmICh0aGlzLmJhZEN1dFJlc2V0VGltZXIpIHtcbiAgICAgIHRoaXMuYmFkQ3V0UmVzZXRUaW1lci5yZW1vdmUoZmFsc2UpO1xuICAgIH1cbiAgICB0aGlzLmJhZEN1dFJlc2V0VGltZXIgPSB0aGlzLnRpbWUuZGVsYXllZENhbGwoOTUwLCAoKSA9PiB7XG4gICAgICB0aGlzLmN1dEdyYXBoaWNzLmNsZWFyKCk7XG4gICAgICB0aGlzLmJhZEN1dFJlc2V0VGltZXIgPSBudWxsO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHBlcmZvcm1Db250ZXh0QWN0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG8gPSB0aGlzLmN1cnJlbnRPcmRlcjtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAndHJpbV9ib2x0JyAmJiBvLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgbG9mdEF1ZGlvLnBsYXkoJ3NuaXAnKTtcbiAgICAgIGxvZnRBdWRpby5wbGF5KCdzbGljZScpO1xuICAgICAgY29uc3QgbFRvcCA9IHRoaXMuZnRUb1dvcmxkKG8uc2hlYXJPZmZzZXQsIDApO1xuICAgICAgY29uc3QgbEJvdCA9IHRoaXMuZnRUb1dvcmxkKDAsIG8uaGVpZ2h0KTtcbiAgICAgIGNvbnN0IHJUb3AgPSB0aGlzLmZ0VG9Xb3JsZChvLmJhc2UgLSBvLnNoZWFyT2Zmc2V0LCAwKTtcbiAgICAgIGNvbnN0IHJCb3QgPSB0aGlzLmZ0VG9Xb3JsZChvLmJhc2UsIG8uaGVpZ2h0KTtcbiAgICAgIHRoaXMuc3Bhd25DaGFsa0J1cnN0KGxUb3AueCwgbFRvcC55LCBsQm90LngsIGxCb3QueSwgMTYpO1xuICAgICAgdGhpcy5zcGF3bkNoYWxrQnVyc3QoclRvcC54LCByVG9wLnksIHJCb3QueCwgckJvdC55LCAxNik7XG5cbiAgICAgIHRoaXMucGhhc2UgPSAnc2xpY2UnO1xuICAgICAgdGhpcy5yZWJ1aWxkQ3VycmVudFBoYXNlVmlzdWFscygpO1xuICAgICAgdGhpcy51aS51cGRhdGVQaGFzZVVJKG8sICdzbGljZScsIDIpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICdUd28gM1x1MDBENzQgY29ybmVyIHRyaWFuZ2xlcyB0cmltbWVkICgxMiBzcSBmdCkhIE5vdyBzbGljZSBib3RoIDkwXHUwMEIwIGFsdGl0dWRlcyBvZiB0aGUgbWFzc2l2ZSB0cmFwZXpvaWQuJyxcbiAgICAgICAgJ3N1Y2Nlc3MnLFxuICAgICAgICAyNjAwXG4gICAgICApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnZHVwbGljYXRlJyAmJiBvLmtpbmQgPT09ICd0cmlhbmdsZScpIHtcbiAgICAgIGxvZnRBdWRpby5wbGF5KCdzbmFwJyk7XG4gICAgICB0aGlzLnBoYXNlID0gJ3NsaWNlJztcbiAgICAgIHRoaXMucmVidWlsZEN1cnJlbnRQaGFzZVZpc3VhbHMoKTtcblxuICAgICAgLy8gU3dvb3AgYW5pbWF0aW9uIG9uIHRoZSBuZXdseSBzcGF3bmVkIHR3aW4gdHJpYW5nbGVcbiAgICAgIGNvbnN0IHR3aW4gPSB0aGlzLnBpZWNlcy5maW5kKChwKSA9PiBwLmlkID09PSAndHJpX3R3aW4nKTtcbiAgICAgIGlmICh0d2luKSB7XG4gICAgICAgIGNvbnN0IGRlc3RYID0gdHdpbi5zcHJpdGUueDtcbiAgICAgICAgY29uc3QgZGVzdFkgPSB0d2luLnNwcml0ZS55O1xuICAgICAgICB0d2luLnNwcml0ZS5zZXRQb3NpdGlvbihkZXN0WCArIDcwLCBkZXN0WSAtIDQwKS5zZXRSb3RhdGlvbihNYXRoLlBJICogMC42NSkuc2V0QWxwaGEoMC4zKTtcbiAgICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgICB0YXJnZXRzOiB0d2luLnNwcml0ZSxcbiAgICAgICAgICB4OiBkZXN0WCxcbiAgICAgICAgICB5OiBkZXN0WSxcbiAgICAgICAgICByb3RhdGlvbjogMCxcbiAgICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgICBkdXJhdGlvbjogMzYwLFxuICAgICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cblxuICAgICAgdGhpcy51aS51cGRhdGVQaGFzZVVJKG8sICdzbGljZScpO1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoXG4gICAgICAgICdEdXBsaWNhdGVkICYgZmxpcHBlZCBpbnRvIGEgcGFyYWxsZWxvZ3JhbSEgTm93IHNsaWNlIHN0cmFpZ2h0IGRvd24gYWxvbmcgdGhlIDkwXHUwMEIwIGFsdGl0dWRlLicsXG4gICAgICAgICdpbmZvJyxcbiAgICAgICAgMjUwMFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3NuYXAnKSB7XG4gICAgICB0aGlzLnRyeVNuYXBOZXh0UGllY2UoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2hhbHZlJyAmJiBvLmtpbmQgPT09ICd0cmlhbmdsZScpIHtcbiAgICAgIGxvZnRBdWRpby5wbGF5KCdzbmlwJyk7XG4gICAgICBsb2Z0QXVkaW8ucGxheSgnc25hcCcpO1xuICAgICAgdGhpcy5jb21wbGV0ZU9yZGVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5kRHJhZ2dhYmxlUGllY2VBdCh4OiBudW1iZXIsIHk6IG51bWJlcik6IENsb3RoUGllY2UgfCBudWxsIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5waWVjZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBpZWNlc1tpXTtcbiAgICAgIGlmICghcC5kcmFnZ2FibGUgfHwgcC5zbmFwcGVkKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGJvdW5kcyA9IHAuc3ByaXRlLmdldEJvdW5kcygpO1xuICAgICAgaWYgKFBoYXNlci5HZW9tLlJlY3RhbmdsZS5Db250YWlucyhib3VuZHMsIHgsIHkpKSB7XG4gICAgICAgIHJldHVybiBwO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIHByaXZhdGUgaXNQb2ludGVyT3ZlckFueVBpZWNlKHg6IG51bWJlciwgeTogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGllY2VzKSB7XG4gICAgICBpZiAoUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zKHAuc3ByaXRlLmdldEJvdW5kcygpLCB4LCB5KSkge1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cnlTbmFwTmV4dFBpZWNlKCk6IHZvaWQge1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLnBpZWNlcy5maW5kKChwKSA9PiBwLmRyYWdnYWJsZSAmJiAhcC5zbmFwcGVkKTtcbiAgICBpZiAobmV4dCkge1xuICAgICAgdGhpcy5zbmFwUGllY2UobmV4dCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzbmFwUGllY2UocGllY2U6IENsb3RoUGllY2UpOiB2b2lkIHtcbiAgICBpZiAocGllY2Uuc25hcHBlZCkgcmV0dXJuO1xuICAgIHBpZWNlLnNuYXBwZWQgPSB0cnVlO1xuICAgIHBpZWNlLmRyYWdnYWJsZSA9IGZhbHNlO1xuXG4gICAgY29uc3QgdHggPSBwaWVjZS5zbmFwVGFyZ2V0WCA/PyBwaWVjZS5ob21lWDtcbiAgICBjb25zdCB0eSA9IHBpZWNlLnNuYXBUYXJnZXRZID8/IHBpZWNlLmhvbWVZO1xuICAgIGNvbnN0IHRyb3QgPSBwaWVjZS5zbmFwVGFyZ2V0Um90ID8/IDA7XG5cbiAgICBsb2Z0QXVkaW8ucGxheSgnc25hcCcpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHBpZWNlLnNwcml0ZSxcbiAgICAgIHg6IHR4LFxuICAgICAgeTogdHksXG4gICAgICByb3RhdGlvbjogdHJvdCxcbiAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zcGF3bkNoYWxrQnVyc3QodHggLSAyNCwgdHkgLSAyNCwgdHggKyAyNCwgdHkgKyAyNCwgMTgpO1xuICAgICAgICBjb25zdCBhbGxTbmFwcGVkID0gdGhpcy5waWVjZXMuZXZlcnkoKHApID0+ICFwLmRyYWdnYWJsZSB8fCBwLnNuYXBwZWQpO1xuICAgICAgICBpZiAoIWFsbFNuYXBwZWQpIHJldHVybjtcblxuICAgICAgICBpZiAodGhpcy5jdXJyZW50T3JkZXIua2luZCA9PT0gJ3RyaWFuZ2xlJykge1xuICAgICAgICAgIHRoaXMucGhhc2UgPSAnaGFsdmUnO1xuICAgICAgICAgIHRoaXMucmVidWlsZEN1cnJlbnRQaGFzZVZpc3VhbHMoKTtcbiAgICAgICAgICB0aGlzLnVpLnVwZGF0ZVBoYXNlVUkodGhpcy5jdXJyZW50T3JkZXIsICdoYWx2ZScpO1xuICAgICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICAgICAgYENsZWFuICR7dGhpcy5jdXJyZW50T3JkZXIuYmFzZX1cdTAwRDcke3RoaXMuY3VycmVudE9yZGVyLmhlaWdodH0gcmVjdGFuZ2xlIGZvcm1lZCEgVGFwIEhhbHZlIFNhaWwgKFx1MDBGNyAyKSBmb3Igb25lIHRyaWFuZ2xlLmAsXG4gICAgICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICAgICAyNjAwXG4gICAgICAgICAgKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmNvbXBsZXRlT3JkZXIoKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVPcmRlcigpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ2NvbXBsZXRlJztcbiAgICBjb25zdCBvID0gdGhpcy5jdXJyZW50T3JkZXI7XG4gICAgdGhpcy5yZWJ1aWxkQ3VycmVudFBoYXNlVmlzdWFscygpO1xuICAgIHRoaXMudWkudXBkYXRlUGhhc2VVSShvLCAnY29tcGxldGUnKTtcblxuICAgIC8vIENvbXB1dGUgYXZlcmFnZSBhY2N1cmFjeSAmIHByb2ZpdFxuICAgIGNvbnN0IGF2Z0FjYyA9XG4gICAgICB0aGlzLm9yZGVyQWNjdXJhY3lTYW1wbGVzLmxlbmd0aCA+IDBcbiAgICAgICAgPyBNYXRoLnJvdW5kKFxuICAgICAgICAgICAgdGhpcy5vcmRlckFjY3VyYWN5U2FtcGxlcy5yZWR1Y2UoKGEsIGIpID0+IGEgKyBiLCAwKSAvXG4gICAgICAgICAgICAgIHRoaXMub3JkZXJBY2N1cmFjeVNhbXBsZXMubGVuZ3RoXG4gICAgICAgICAgKVxuICAgICAgICA6IDEwMDtcbiAgICBjb25zdCB3YXN0ZVBlbmFsdHlDb2lucyA9IHRoaXMub3JkZXJXYXN0ZSAqIDM7XG4gICAgY29uc3QgYWNjdXJhY3lCb251cyA9IE1hdGgucm91bmQoKGF2Z0FjYyAvIDEwMCkgKiAzMCk7XG4gICAgY29uc3QgcHJvZml0RWFybmVkID0gTWF0aC5tYXgoMzAsIG8uYmFzZVJld2FyZCArIGFjY3VyYWN5Qm9udXMgLSB3YXN0ZVBlbmFsdHlDb2lucyk7XG5cbiAgICB0aGlzLnRvdGFsUHJvZml0ICs9IHByb2ZpdEVhcm5lZDtcbiAgICBjb25zdCBwcmV2ID0gdGhpcy5zYXZlRGF0YS5yZWNvcmRzW28uaWRdO1xuICAgIHRoaXMuc2F2ZURhdGEucmVjb3Jkc1tvLmlkXSA9IHtcbiAgICAgIGNvbXBsZXRlZDogdHJ1ZSxcbiAgICAgIGJlc3RQcm9maXQ6IE1hdGgubWF4KHByZXY/LmJlc3RQcm9maXQgPz8gMCwgcHJvZml0RWFybmVkKSxcbiAgICAgIGJlc3RBY2N1cmFjeTogTWF0aC5tYXgocHJldj8uYmVzdEFjY3VyYWN5ID8/IDAsIGF2Z0FjYyksXG4gICAgfTtcbiAgICB0aGlzLnNhdmVEYXRhLnRvdGFsUHJvZml0ID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS50b3RhbFByb2ZpdCwgdGhpcy50b3RhbFByb2ZpdCk7XG4gICAgdm9pZCBwZXJzaXN0TG9mdFNhdmUodGhpcy5zYXZlRGF0YSk7XG5cbiAgICB0aGlzLnVpLnVwZGF0ZVN0YXRzKHRoaXMuYm9sdFJlbWFpbmluZywgdGhpcy5mYWJyaWNXYXN0ZSwgdGhpcy50b3RhbFByb2ZpdCk7XG4gICAgdGhpcy51aS5yZW5kZXJPcmRlcnNMaXN0KHRoaXMuc2F2ZURhdGEsIG8uaWQpO1xuXG4gICAgLy8gU3RhbXAgdGhlIHJlZCBoYXJib3Igd2F4IHNlYWwgb250byB0aGUgZmluaXNoZWQgc2FpbCFcbiAgICBjb25zdCBzdGFtcFBvcyA9IHRoaXMuZnRUb1dvcmxkKG8uc2hlYXJPZmZzZXQgKyBNYXRoLm1pbihvLmJhc2UsIDgpIC0gMC45LCBvLmhlaWdodCAtIDAuOSk7XG4gICAgdGhpcy5zdGFtcFNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHN0YW1wUG9zLngsIHN0YW1wUG9zLnkpXG4gICAgICAuc2V0U2NhbGUoMS4xKVxuICAgICAgLnNldEFscGhhKDApXG4gICAgICAuc2V0Um90YXRpb24oLTAuMTgpXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIGxvZnRBdWRpby5wbGF5KCdzdGFtcCcpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wU3ByaXRlLFxuICAgICAgc2NhbGU6IDAuMzQsXG4gICAgICBhbHBoYTogMC45NixcbiAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZUluJyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgbG9mdEF1ZGlvLnBsYXkoJ2NvaW4nKTtcbiAgICAgICAgdGhpcy5zcGF3bkNvaW5CdXJzdChzdGFtcFBvcy54LCBzdGFtcFBvcy55KTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICBjb25zdCBpc0xhc3QgPSBvLmlkID49IFNBSUxfT1JERVJTLmxlbmd0aDtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoNjIwLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2NvbXBsZXRlJykge1xuICAgICAgICB0aGlzLnVpLnNob3dPcmRlckNvbXBsZXRlKG8sIGF2Z0FjYywgdGhpcy5vcmRlcldhc3RlLCBwcm9maXRFYXJuZWQsIGlzTGFzdCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2hhbGtCdXJzdCh4MDogbnVtYmVyLCB5MDogbnVtYmVyLCB4MTogbnVtYmVyLCB5MTogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIE1hdGgubWF4KDEsIGNvdW50IC0gMSk7XG4gICAgICBjb25zdCBweCA9IFBoYXNlci5NYXRoLkxpbmVhcih4MCwgeDEsIHQpICsgUGhhc2VyLk1hdGguQmV0d2VlbigtNiwgNik7XG4gICAgICBjb25zdCBweSA9IFBoYXNlci5NYXRoLkxpbmVhcih5MCwgeTEsIHQpICsgUGhhc2VyLk1hdGguQmV0d2VlbigtNiwgNik7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UocHgsIHB5LCAnY2hhbGtfZG90JylcbiAgICAgICAgLnNldERlcHRoKDQyKVxuICAgICAgICAuc2V0U2NhbGUoUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMjUsIDAuNykpXG4gICAgICAgIC5zZXRBbHBoYSgwLjg1KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGRvdCxcbiAgICAgICAgeDogcHggKyBQaGFzZXIuTWF0aC5CZXR3ZWVuKC0yNCwgMjQpLFxuICAgICAgICB5OiBweSArIFBoYXNlci5NYXRoLkJldHdlZW4oLTIwLCAyMCksXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC4xLFxuICAgICAgICBkdXJhdGlvbjogUGhhc2VyLk1hdGguQmV0d2VlbigzNjAsIDYyMCksXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkNvaW5CdXJzdChjeDogbnVtYmVyLCBjeTogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA4OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKGkgLyA4KSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3RhcnRYID0gY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiAyODtcbiAgICAgIGNvbnN0IHN0YXJ0WSA9IGN5ICsgTWF0aC5zaW4oYW5nbGUpICogMjg7XG4gICAgICBjb25zdCBjb2luID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHN0YXJ0WCwgc3RhcnRZLCAnYnJhc3NfY29pbicpXG4gICAgICAgIC5zZXREZXB0aCg1MilcbiAgICAgICAgLnNldFNjYWxlKDAuMTQpO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY29pbixcbiAgICAgICAgeDogY3ggKyBNYXRoLmNvcyhhbmdsZSkgKiBQaGFzZXIuTWF0aC5CZXR3ZWVuKDY1LCAxMTUpLFxuICAgICAgICB5OiBjeSArIE1hdGguc2luKGFuZ2xlKSAqIFBoYXNlci5NYXRoLkJldHdlZW4oNTUsIDk1KSAtIDE4LFxuICAgICAgICByb3RhdGlvbjogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yLCAyKSxcbiAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiA2ODAsXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gY29pbi5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEYXNoZWRMaW5lKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4MDogbnVtYmVyLFxuICAgIHkwOiBudW1iZXIsXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyLFxuICAgIGRhc2hMZW46IG51bWJlcixcbiAgICBnYXBMZW46IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCBkeCA9IHgxIC0geDA7XG4gICAgY29uc3QgZHkgPSB5MSAtIHkwO1xuICAgIGNvbnN0IHRvdGFsID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgIGlmICh0b3RhbCA8IDEpIHJldHVybjtcbiAgICBjb25zdCB1eCA9IGR4IC8gdG90YWw7XG4gICAgY29uc3QgdXkgPSBkeSAvIHRvdGFsO1xuICAgIGxldCBkaXN0ID0gMDtcbiAgICB3aGlsZSAoZGlzdCA8IHRvdGFsKSB7XG4gICAgICBjb25zdCBzZWdFbmQgPSBNYXRoLm1pbih0b3RhbCwgZGlzdCArIGRhc2hMZW4pO1xuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHgwICsgdXggKiBkaXN0LCB5MCArIHV5ICogZGlzdCk7XG4gICAgICBnLmxpbmVUbyh4MCArIHV4ICogc2VnRW5kLCB5MCArIHV5ICogc2VnRW5kKTtcbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgZGlzdCA9IHNlZ0VuZCArIGdhcExlbjtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaWRsZVRpbWUgKz0gZGVsdGEgKiAwLjAwMTtcbiAgICAvLyBHZW50bGUgbGl2ZSBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuIHNvIGJhY2tkcm9wIGZlZWxzIGFsaXZlXG4gICAgaWYgKHRoaXMuc2NyZWVuTW9kZSA9PT0gJ3RpdGxlJyAmJiB0aGlzLnNoZWFyc1Nwcml0ZS52aXNpYmxlKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5jdXJyZW50T3JkZXIuc2hlYXJPZmZzZXQ7XG4gICAgICBjb25zdCB0b3AgPSB0aGlzLmZ0VG9Xb3JsZChzLCAwKTtcbiAgICAgIGNvbnN0IGJvdCA9IHRoaXMuZnRUb1dvcmxkKHMsIHRoaXMuY3VycmVudE9yZGVyLmhlaWdodCk7XG4gICAgICBjb25zdCB0ID0gKE1hdGguc2luKHRoaXMuaWRsZVRpbWUgKiAxLjQpICsgMSkgKiAwLjU7XG4gICAgICB0aGlzLnNoZWFyc1Nwcml0ZS5zZXRQb3NpdGlvbih0b3AueCwgUGhhc2VyLk1hdGguTGluZWFyKHRvcC55IC0gMTIsIGJvdC55IC0gMTYsIHQpKTtcbiAgICB9XG4gIH1cblxuICAvLyBEZXRlcm1pbmlzdGljIGhlbHBlcnMgZXhwb3NlZCB0byB3aW5kb3cuZ2FtZSBmb3IgYXV0b21hdGVkIHRlc3RpbmdcbiAgcHVibGljIHBlcmZvcm1BdXRvQ2xlYW5TbGljZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3NsaWNlJykgcmV0dXJuO1xuICAgIGNvbnN0IG8gPSB0aGlzLmN1cnJlbnRPcmRlcjtcbiAgICBpZiAoby5raW5kID09PSAndHJhcGV6b2lkJyB8fCBvLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgaWYgKCF0aGlzLmxlZnRBbHRTbGljZWQpIHtcbiAgICAgICAgdGhpcy5sZWZ0QWx0U2xpY2VkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5leGVjdXRlQ2xlYW5TbGljZShvLnNoZWFyT2Zmc2V0LCAxMDAsIDkwKTtcbiAgICAgIH0gZWxzZSBpZiAoIXRoaXMucmlnaHRBbHRTbGljZWQpIHtcbiAgICAgICAgdGhpcy5yaWdodEFsdFNsaWNlZCA9IHRydWU7XG4gICAgICAgIHRoaXMuZXhlY3V0ZUNsZWFuU2xpY2Uoby5iYXNlIC0gby5zaGVhck9mZnNldCwgMTAwLCA5MCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYWN0aXZlU2xpY2VTaWRlID0gJ2xlZnQnO1xuICAgICAgdGhpcy5leGVjdXRlQ2xlYW5TbGljZShvLnNoZWFyT2Zmc2V0LCAxMDAsIDkwKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGVyZm9ybUF1dG9TbmFwKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnc25hcCcpIHJldHVybjtcbiAgICB0aGlzLnRyeVNuYXBOZXh0UGllY2UoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjb21wbGV0ZWRDb3VudCA9IE9iamVjdC52YWx1ZXModGhpcy5zYXZlRGF0YS5yZWNvcmRzKS5maWx0ZXIoKHIpID0+IHIuY29tcGxldGVkKS5sZW5ndGg7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW5Nb2RlLFxuICAgICAgb3JkZXJJZDogdGhpcy5jdXJyZW50T3JkZXIuaWQsXG4gICAgICBvcmRlck5hbWU6IHRoaXMuY3VycmVudE9yZGVyLm5hbWUsXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHNjb3JlOiB0aGlzLnRvdGFsUHJvZml0LFxuICAgICAgcHJvZml0OiB0aGlzLnRvdGFsUHJvZml0LFxuICAgICAgYm9sdFJlbWFpbmluZzogdGhpcy5ib2x0UmVtYWluaW5nLFxuICAgICAgZmFicmljV2FzdGU6IHRoaXMuZmFicmljV2FzdGUsXG4gICAgICBvcmRlcldhc3RlOiB0aGlzLm9yZGVyV2FzdGUsXG4gICAgICBhY2N1cmFjeVBjdDogdGhpcy5sYXN0QWNjdXJhY3lQY3QsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgTWF0aC5jZWlsKHRoaXMuYm9sdFJlbWFpbmluZyAvIDMwKSksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLnNoZWFyc1Nwcml0ZS54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnNoZWFyc1Nwcml0ZS55KSxcbiAgICAgIH0sXG4gICAgICBjb21wbGV0ZWRPcmRlcnM6IGNvbXBsZXRlZENvdW50LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBWZWMyIH0gZnJvbSAnLi90eXBlcyc7XG5cbi8qKlxuICogQ29tcHV0ZXMgdGhlIGFuZ2xlIChpbiBkZWdyZWVzLCAwLi45MCkgYmV0d2VlbiBhIGRyYWcgc2VnbWVudCBhbmQgdGhlIGhvcml6b250YWwgYmFzZS5cbiAqIEEgcGVyZmVjdGx5IHZlcnRpY2FsIHBlcnBlbmRpY3VsYXIgYWx0aXR1ZGUgY3V0IHJldHVybnMgOTAuMFx1MDBCMC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVBbmdsZVRvQmFzZURlZyhwMDogVmVjMiwgcDE6IFZlYzIpOiBudW1iZXIge1xuICBjb25zdCBkeCA9IE1hdGguYWJzKHAxLnggLSBwMC54KTtcbiAgY29uc3QgZHkgPSBNYXRoLmFicyhwMS55IC0gcDAueSk7XG4gIGlmIChkeCA8IDAuMDAxICYmIGR5IDwgMC4wMDEpIHJldHVybiAwO1xuICByZXR1cm4gKE1hdGguYXRhbjIoZHksIGR4KSAqIDE4MCkgLyBNYXRoLlBJO1xufVxuXG4vKipcbiAqIFJldHVybnMgaG93IGZhciBvZmYgZnJvbSBhIHRydWUgOTBcdTAwQjAgcGVycGVuZGljdWxhciBjdXQgdGhlIHNlZ21lbnQgaXMgKDBcdTAwQjAgPSBwZXJmZWN0KS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBlcnBlbmRpY3VsYXJFcnJvckRlZyhwMDogVmVjMiwgcDE6IFZlYzIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5hYnMoOTAgLSBjb21wdXRlQW5nbGVUb0Jhc2VEZWcocDAsIHAxKSk7XG59XG5cbi8qKlxuICogQ29udmVydHMgYSBwZXJwZW5kaWN1bGFyIGVycm9yIGluIGRlZ3JlZXMgaW50byBhIDAuLjEwMCBhY2N1cmFjeSBwZXJjZW50YWdlLlxuICovXG5leHBvcnQgZnVuY3Rpb24gYWNjdXJhY3lGcm9tRXJyb3JEZWcoZXJyRGVnOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoZXJyRGVnIDw9IDEuNSkgcmV0dXJuIDEwMDtcbiAgaWYgKGVyckRlZyA8PSAxMikge1xuICAgIC8vIFNtb290aCAxMDAgLT4gODIgYWNyb3NzIHZhbGlkIHBlcnBlbmRpY3VsYXIgem9uZVxuICAgIHJldHVybiBNYXRoLnJvdW5kKDEwMCAtICgoZXJyRGVnIC0gMS41KSAvIDEwLjUpICogMTgpO1xuICB9XG4gIHJldHVybiBNYXRoLm1heCgwLCBNYXRoLnJvdW5kKDc1IC0gKGVyckRlZyAtIDEyKSAqIDEuOCkpO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIHRoZSBzbGFudCBzaWRlIGxlbmd0aCBvZiBhIHJpZ2h0IHRyaWFuZ2xlIHdpdGggaG9yaXpvbnRhbCBzaGVhciBzIGFuZCBoZWlnaHQgaC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNsYW50TGVuZ3RoKHNoZWFyOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgucm91bmQoTWF0aC5oeXBvdChzaGVhciwgaGVpZ2h0KSAqIDEwKSAvIDEwO1xufVxuXG4vKipcbiAqIFJldHVybnMgdGhlIFggY29vcmRpbmF0ZSB3aGVyZSBzZWdtZW50IChwMC0+cDEpIGNyb3NzZXMgaG9yaXpvbnRhbCBsaW5lIHkgPSB5VGFyZ2V0LlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2VnbWVudEludGVyc2VjdEhvcml6b250YWwocDA6IFZlYzIsIHAxOiBWZWMyLCB5VGFyZ2V0OiBudW1iZXIpOiBudW1iZXIgfCBudWxsIHtcbiAgY29uc3QgZHkgPSBwMS55IC0gcDAueTtcbiAgaWYgKE1hdGguYWJzKGR5KSA8IDAuMDAxKSByZXR1cm4gbnVsbDtcbiAgY29uc3QgdCA9ICh5VGFyZ2V0IC0gcDAueSkgLyBkeTtcbiAgaWYgKHQgPCAtMC4yNSB8fCB0ID4gMS4yNSkgcmV0dXJuIG51bGw7XG4gIHJldHVybiBwMC54ICsgdCAqIChwMS54IC0gcDAueCk7XG59XG5cbi8qKlxuICogQ2hlY2tzIHdoZXRoZXIgYSBkcmFnIHNlZ21lbnQgc3BhbnMgZW5vdWdoIHZlcnRpY2FsIGhlaWdodCBhY3Jvc3MgW3RvcFksIGJvdHRvbVldIHRvIGNvdW50IGFzIGEgc2xpY2UuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZWdtZW50Q3Jvc3Nlc0JhbmQocDA6IFZlYzIsIHAxOiBWZWMyLCB0b3BZOiBudW1iZXIsIGJvdHRvbVk6IG51bWJlcik6IGJvb2xlYW4ge1xuICBjb25zdCBtaW5ZID0gTWF0aC5taW4ocDAueSwgcDEueSk7XG4gIGNvbnN0IG1heFkgPSBNYXRoLm1heChwMC55LCBwMS55KTtcbiAgY29uc3QgYmFuZEggPSBib3R0b21ZIC0gdG9wWTtcbiAgY29uc3Qgb3ZlcmxhcCA9IE1hdGgubWluKG1heFksIGJvdHRvbVkpIC0gTWF0aC5tYXgobWluWSwgdG9wWSk7XG4gIHJldHVybiBvdmVybGFwID49IGJhbmRIICogMC41NTtcbn1cblxuLyoqXG4gKiBDb21wdXRlcyB0aGUgYm91bmRpbmcgYm94IG9mIGEgcG9seWdvbi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBvbHlnb25Cb3VuZHMocHRzOiBWZWMyW10pOiB7XG4gIG1pblg6IG51bWJlcjtcbiAgbWluWTogbnVtYmVyO1xuICBtYXhYOiBudW1iZXI7XG4gIG1heFk6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgaGVpZ2h0OiBudW1iZXI7XG59IHtcbiAgbGV0IG1pblggPSBJbmZpbml0eTtcbiAgbGV0IG1pblkgPSBJbmZpbml0eTtcbiAgbGV0IG1heFggPSAtSW5maW5pdHk7XG4gIGxldCBtYXhZID0gLUluZmluaXR5O1xuICBmb3IgKGNvbnN0IHAgb2YgcHRzKSB7XG4gICAgaWYgKHAueCA8IG1pblgpIG1pblggPSBwLng7XG4gICAgaWYgKHAueSA8IG1pblkpIG1pblkgPSBwLnk7XG4gICAgaWYgKHAueCA+IG1heFgpIG1heFggPSBwLng7XG4gICAgaWYgKHAueSA+IG1heFkpIG1heFkgPSBwLnk7XG4gIH1cbiAgcmV0dXJuIHtcbiAgICBtaW5YLFxuICAgIG1pblksXG4gICAgbWF4WCxcbiAgICBtYXhZLFxuICAgIHdpZHRoOiBtYXhYIC0gbWluWCxcbiAgICBoZWlnaHQ6IG1heFkgLSBtaW5ZLFxuICB9O1xufVxuIiwgImltcG9ydCB7IFNhaWxPcmRlciB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgREFJTFlfQk9MVF9TVVBQTFkgPSAxODA7IC8vIHNxIGZ0IG9mIGNyZWFtIHNhaWxjbG90aCBpbiBkYWlseSBwaWxlXG5cbmV4cG9ydCBjb25zdCBTQUlMX09SREVSUzogU2FpbE9yZGVyW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnSGFyYm9yIEppYicsXG4gICAgc3VidGl0bGU6ICdQYXJhbGxlbG9ncmFtIERlY29tcG9zaXRpb24nLFxuICAgIGtpbmQ6ICdwYXJhbGxlbG9ncmFtJyxcbiAgICBiYXNlOiA4LFxuICAgIGhlaWdodDogNSxcbiAgICBzaGVhck9mZnNldDogMyxcbiAgICB0YXJnZXRBcmVhOiA0MCxcbiAgICBmb3JtdWxhVGV4dDogJ0FyZWEgPSBiIFx1MDBENyBoID0gOCBmdCBcdTAwRDcgNSBmdCA9IDQwIHNxIGZ0JyxcbiAgICBsZXNzb25Ob3RlOlxuICAgICAgJ1NsaWNpbmcgYWxvbmcgdGhlIDkwXHUwMEIwIHBlcnBlbmRpY3VsYXIgYWx0aXR1ZGUgdHVybnMgYW55IHBhcmFsbGVsb2dyYW0gaW50byBhIHJlY3RhbmdsZSB3aXRoIHRoZSBleGFjdCBzYW1lIGJhc2UgYW5kIGhlaWdodC4nLFxuICAgIGJhc2VSZXdhcmQ6IDEyMCxcbiAgICBzaG93R3VpZGVIaW50OiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgbmFtZTogJ1RyYWRlIE1haW5zYWlsJyxcbiAgICBzdWJ0aXRsZTogJ1N0ZWVwIFBhcmFsbGVsb2dyYW0nLFxuICAgIGtpbmQ6ICdwYXJhbGxlbG9ncmFtJyxcbiAgICBiYXNlOiAxMCxcbiAgICBoZWlnaHQ6IDQsXG4gICAgc2hlYXJPZmZzZXQ6IDQsXG4gICAgdGFyZ2V0QXJlYTogNDAsXG4gICAgZm9ybXVsYVRleHQ6ICdBcmVhID0gYiBcdTAwRDcgaCA9IDEwIGZ0IFx1MDBENyA0IGZ0ID0gNDAgc3EgZnQnLFxuICAgIGxlc3Nvbk5vdGU6XG4gICAgICAnRXZlbiB3aXRoIGEgbG9uZyBzbGFudCBzaWRlICg1LjcgZnQpLCBvbmx5IHRoZSB0cnVlIHBlcnBlbmRpY3VsYXIgaGVpZ2h0ICg0IGZ0KSBkZXRlcm1pbmVzIHRoZSBzYWlsIGFyZWEuJyxcbiAgICBiYXNlUmV3YXJkOiAxNDAsXG4gICAgc2hvd0d1aWRlSGludDogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBuYW1lOiAnR2FmZiBUb3BzYWlsJyxcbiAgICBzdWJ0aXRsZTogJ1RyaWFuZ2xlIFx1MjAxNCBEdXBsaWNhdGUgJiBIYWx2ZScsXG4gICAga2luZDogJ3RyaWFuZ2xlJyxcbiAgICBiYXNlOiA4LFxuICAgIGhlaWdodDogNixcbiAgICBzaGVhck9mZnNldDogMyxcbiAgICB0YXJnZXRBcmVhOiAyNCxcbiAgICBmb3JtdWxhVGV4dDogJ0FyZWEgPSBcdTAwQkQgXHUwMEQ3IGIgXHUwMEQ3IGggPSBcdTAwQkQgXHUwMEQ3IDggXHUwMEQ3IDYgPSAyNCBzcSBmdCcsXG4gICAgbGVzc29uTm90ZTpcbiAgICAgICdUd28gaWRlbnRpY2FsIHRyaWFuZ2xlcyBmb3JtIGEgcGFyYWxsZWxvZ3JhbSBvZiBhcmVhIGIgXHUwMEQ3IGggXHUyMDE0IHNvIG9uZSB0cmlhbmdsZSBpcyBhbHdheXMgZXhhY3RseSBoYWxmIScsXG4gICAgYmFzZVJld2FyZDogMTYwLFxuICAgIHNob3dHdWlkZUhpbnQ6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBuYW1lOiAnU3Rvcm0gU3RheXNhaWwnLFxuICAgIHN1YnRpdGxlOiAnV2lkZSBUcmlhbmdsZSBcdTIwMTQgRHVwbGljYXRlICYgSGFsdmUnLFxuICAgIGtpbmQ6ICd0cmlhbmdsZScsXG4gICAgYmFzZTogMTAsXG4gICAgaGVpZ2h0OiA1LFxuICAgIHNoZWFyT2Zmc2V0OiA0LFxuICAgIHRhcmdldEFyZWE6IDI1LFxuICAgIGZvcm11bGFUZXh0OiAnQXJlYSA9IFx1MDBCRCBcdTAwRDcgYiBcdTAwRDcgaCA9IFx1MDBCRCBcdTAwRDcgMTAgXHUwMEQ3IDUgPSAyNSBzcSBmdCcsXG4gICAgbGVzc29uTm90ZTpcbiAgICAgICdEdXBsaWNhdGUgdG8gYnVpbGQgYSAxMCBcdTAwRDcgNSBwYXJhbGxlbG9ncmFtLCBzbGljZSBzdHJhaWdodCBkb3duIGF0IDkwXHUwMEIwLCB0aGVuIGhhbHZlIHRoZSA1MCBzcSBmdCByZWN0YW5nbGUgdG8gZ2V0IDI1IHNxIGZ0LicsXG4gICAgYmFzZVJld2FyZDogMTgwLFxuICAgIHNob3dHdWlkZUhpbnQ6IGZhbHNlLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgbmFtZTogJ0JyaWdhbnRpbmUgQ291cnNlJyxcbiAgICBzdWJ0aXRsZTogJ1RyYXBlem9pZCBEZWNvbXBvc2l0aW9uJyxcbiAgICBraW5kOiAndHJhcGV6b2lkJyxcbiAgICBiYXNlOiAxMixcbiAgICB0b3BCYXNlOiA2LFxuICAgIGhlaWdodDogNCxcbiAgICBzaGVhck9mZnNldDogMyxcbiAgICB0YXJnZXRBcmVhOiAzNixcbiAgICBmb3JtdWxhVGV4dDogJ0FyZWEgPSBcdTAwQkQgXHUwMEQ3ICgxMiArIDYpIFx1MDBENyA0ID0gOSBmdCBcdTAwRDcgNCBmdCA9IDM2IHNxIGZ0JyxcbiAgICBsZXNzb25Ob3RlOlxuICAgICAgJ1NsaWNpbmcgYm90aCBwZXJwZW5kaWN1bGFyIGFsdGl0dWRlcyBkZXRhY2hlcyB0d28gd2luZyB0cmlhbmdsZXMgdGhhdCBwYWlyIGludG8gYSAzIFx1MDBENyA0IHJlY3RhbmdsZSBiZXNpZGUgdGhlIDYgXHUwMEQ3IDQgY29yZSEnLFxuICAgIGJhc2VSZXdhcmQ6IDIxMCxcbiAgICBzaG93R3VpZGVIaW50OiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6IDYsXG4gICAgbmFtZTogJ01hc3RlciBCb2x0IENoYWxsZW5nZScsXG4gICAgc3VidGl0bGU6ICdNYXNzaXZlIFRyYXBlem9pZCArIDIgVHJpYW5nbGVzJyxcbiAgICBraW5kOiAnbXVsdGlwYW5lbCcsXG4gICAgYmFzZTogMTQsXG4gICAgdG9wQmFzZTogOCxcbiAgICBoZWlnaHQ6IDQsXG4gICAgc2hlYXJPZmZzZXQ6IDMsXG4gICAgYm9sdFdpZHRoOiAxNCxcbiAgICBjb3JuZXJUcmlCYXNlOiAzLFxuICAgIHRhcmdldEFyZWE6IDU2LFxuICAgIGZvcm11bGFUZXh0OiAnVHJhcGV6b2lkICg0NCkgKyAyIFRyaWFuZ2xlcyAoNiArIDYpID0gNTYgc3EgZnQgQm9sdCEnLFxuICAgIGxlc3Nvbk5vdGU6XG4gICAgICAnTWFzdGVyIGNyYWZ0ISBUcmltbWluZyB0d28gM1x1MDBENzQgY29ybmVyIHRyaWFuZ2xlcyBmcmVlcyBhIG1hc3NpdmUgNDQgc3EgZnQgdHJhcGV6b2lkIGZyb20gYSBzaW5nbGUgMTRcdTAwRDc0IGJvbHQgd2l0aCB6ZXJvIHdhc3RlLicsXG4gICAgYmFzZVJld2FyZDogMjgwLFxuICAgIHNob3dHdWlkZUhpbnQ6IGZhbHNlLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdldE9yZGVyQnlJZChpZDogbnVtYmVyKTogU2FpbE9yZGVyIHtcbiAgcmV0dXJuIFNBSUxfT1JERVJTLmZpbmQoKG8pID0+IG8uaWQgPT09IGlkKSA/PyBTQUlMX09SREVSU1swXTtcbn1cbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU2F2ZURhdGEgfSBmcm9tICcuL3R5cGVzJztcblxuY29uc3QgU0FWRV9LRVkgPSAnc2FpbG1ha2Vyc19zaGVhcnNfc2F2ZV92MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB0b3RhbFByb2ZpdDogMCxcbiAgaGlnaGVzdFVubG9ja2VkOiA2LCAvLyBBbGxvdyBqdW1waW5nIHRvIGFueSBvcmRlciB3aGlsZSB0cmFja2luZyBjb21wbGV0aW9uIGJhZGdlc1xuICByZWNvcmRzOiB7fSxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkTG9mdFNhdmUoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICB9XG4gIGNvbnN0IHJlY29yZHM6IFNhdmVEYXRhWydyZWNvcmRzJ10gPSB7fTtcbiAgaWYgKHJhdy5yZWNvcmRzICYmIHR5cGVvZiByYXcucmVjb3JkcyA9PT0gJ29iamVjdCcpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhyYXcucmVjb3JkcykpIHtcbiAgICAgIGNvbnN0IGlkID0gTnVtYmVyKGspO1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShpZCkgJiYgdiAmJiB0eXBlb2YgdiA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgcmVjb3Jkc1tpZF0gPSB7XG4gICAgICAgICAgY29tcGxldGVkOiBCb29sZWFuKHYuY29tcGxldGVkKSxcbiAgICAgICAgICBiZXN0UHJvZml0OiBOdW1iZXIuaXNGaW5pdGUodi5iZXN0UHJvZml0KSA/IHYuYmVzdFByb2ZpdCA6IDAsXG4gICAgICAgICAgYmVzdEFjY3VyYWN5OiBOdW1iZXIuaXNGaW5pdGUodi5iZXN0QWNjdXJhY3kpID8gdi5iZXN0QWNjdXJhY3kgOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH1cbiAgfVxuICBjb25zdCB0b3RhbFByb2ZpdCA9XG4gICAgdHlwZW9mIHJhdy50b3RhbFByb2ZpdCA9PT0gJ251bWJlcicgJiYgTnVtYmVyLmlzRmluaXRlKHJhdy50b3RhbFByb2ZpdClcbiAgICAgID8gcmF3LnRvdGFsUHJvZml0XG4gICAgICA6IDA7XG4gIGNvbnN0IGhpZ2hlc3RVbmxvY2tlZCA9XG4gICAgdHlwZW9mIHJhdy5oaWdoZXN0VW5sb2NrZWQgPT09ICdudW1iZXInICYmIE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaGVzdFVubG9ja2VkKVxuICAgICAgPyBNYXRoLm1heCgxLCBNYXRoLm1pbig2LCByYXcuaGlnaGVzdFVubG9ja2VkKSlcbiAgICAgIDogNjtcbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHRvdGFsUHJvZml0LFxuICAgIGhpZ2hlc3RVbmxvY2tlZCxcbiAgICByZWNvcmRzLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gcGVyc2lzdExvZnRTYXZlKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTQVZFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kTG9mdEF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiBnZXRTbmFwc2hvdCgpIH0pLCB7XG4gICAgaW50ZXJ2YWxNczogMTIwMDAsXG4gICAga2V5OiBTQVZFX0tFWSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgU0FJTF9PUkRFUlMgfSBmcm9tICcuL29yZGVycyc7XG5pbXBvcnQgeyBPcmRlclBoYXNlLCBTYWlsT3JkZXIsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlBY3Rpb25zIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uU2VsZWN0T3JkZXI6IChvcmRlcklkOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uUmVzZXRPcmRlcjogKCkgPT4gdm9pZDtcbiAgb25Db250ZXh0QWN0aW9uOiAoKSA9PiB2b2lkO1xuICBvbk5leHRPcmRlcjogKCkgPT4gdm9pZDtcbiAgb25SZXBsYXlPcmRlcjogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgTG9mdFVJIHtcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykhO1xuICBwcml2YXRlIGNvbXBsZXRlTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtbW9kYWwnKSE7XG4gIHByaXZhdGUgb3JkZXJzTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXJzLW1vZGFsJykhO1xuICBwcml2YXRlIHRvYXN0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndG9hc3QtYmFubmVyJykhO1xuXG4gIHByaXZhdGUgb3JkZXJOdW1FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtb3JkZXItbnVtJykhO1xuICBwcml2YXRlIG9yZGVyTmFtZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vcmRlci1uYW1lJykhO1xuICBwcml2YXRlIG9yZGVyRGltc0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vcmRlci1kaW1zJykhO1xuICBwcml2YXRlIGJvbHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm9sdCcpITtcbiAgcHJpdmF0ZSB3YXN0ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13YXN0ZScpITtcbiAgcHJpdmF0ZSBwcm9maXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvZml0JykhO1xuXG4gIHByaXZhdGUgY2hhbGtBbmdsZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYWxrLWFuZ2xlJykhO1xuICBwcml2YXRlIGNoYWxrQmFyRmlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaGFsay1iYXItZmlsbCcpITtcbiAgcHJpdmF0ZSBjaGFsa1N0YXR1c0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoYWxrLXN0YXR1cycpITtcbiAgcHJpdmF0ZSBwcm9tcHRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcHJvbXB0JykhO1xuICBwcml2YXRlIGJ0bkNvbnRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNvbnRleHQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZUtpY2tlckVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLWtpY2tlcicpITtcbiAgcHJpdmF0ZSBjb21wbGV0ZVRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29tcGxldGVGb3JtdWxhRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtZm9ybXVsYScpITtcbiAgcHJpdmF0ZSBzdW1BY2N1cmFjeUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1hY2N1cmFjeScpITtcbiAgcHJpdmF0ZSBzdW1XYXN0ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS13YXN0ZScpITtcbiAgcHJpdmF0ZSBzdW1Qcm9maXRFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tcHJvZml0JykhO1xuICBwcml2YXRlIGNvbXBsZXRlTm90ZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLW5vdGUnKSE7XG4gIHByaXZhdGUgYnRuTmV4dE9yZGVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LW9yZGVyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvcmRlcnNHcmlkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXJzLWdyaWQnKSE7XG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYWN0aW9uczogVUlBY3Rpb25zO1xuICBwcml2YXRlIGlzVG91Y2ggPSB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuXG4gIGNvbnN0cnVjdG9yKGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hY3Rpb25zLm9uU3RhcnRHYW1lKCk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10aXRsZS1vcmRlcnMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLm9wZW5PcmRlcnNNb2RhbCgpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tb3JkZXJzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vcGVuT3JkZXJzTW9kYWwoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsb3NlLW9yZGVycycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMub3JkZXJzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXNldCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJlc2V0T3JkZXIoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkNvbnRleHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmFjdGlvbnMub25Db250ZXh0QWN0aW9uKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5OZXh0T3JkZXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmFjdGlvbnMub25OZXh0T3JkZXIoKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheS1vcmRlcicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblJlcGxheU9yZGVyKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmFjdGlvbnMub25Ub2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnNldE11dGVkTGFiZWwobXV0ZWQpO1xuICAgIH0pO1xuICB9XG5cbiAgc2V0TXV0ZWRMYWJlbChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ011dGVkJyA6ICdTb3VuZCc7XG4gIH1cblxuICBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm9yZGVyc01vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0dhbWVwbGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vcmRlcnNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHVwZGF0ZU9yZGVySGVhZGVyKG9yZGVyOiBTYWlsT3JkZXIpOiB2b2lkIHtcbiAgICB0aGlzLm9yZGVyTnVtRWwudGV4dENvbnRlbnQgPSBgT3JkZXIgJHtvcmRlci5pZH0gb2YgJHtTQUlMX09SREVSUy5sZW5ndGh9IFx1MDBCNyAke29yZGVyLnN1YnRpdGxlfWA7XG4gICAgdGhpcy5vcmRlck5hbWVFbC50ZXh0Q29udGVudCA9IG9yZGVyLm5hbWU7XG4gICAgaWYgKG9yZGVyLmtpbmQgPT09ICd0cmFwZXpvaWQnKSB7XG4gICAgICB0aGlzLm9yZGVyRGltc0VsLnRleHRDb250ZW50ID0gYEJhc2VzICR7b3JkZXIuYmFzZX0gZnQgJiAke29yZGVyLnRvcEJhc2V9IGZ0IFx1MDBCNyBIZWlnaHQgJHtvcmRlci5oZWlnaHR9IGZ0IFx1MDBCNyBUYXJnZXQgJHtvcmRlci50YXJnZXRBcmVhfSBzcSBmdGA7XG4gICAgfSBlbHNlIGlmIChvcmRlci5raW5kID09PSAnbXVsdGlwYW5lbCcpIHtcbiAgICAgIHRoaXMub3JkZXJEaW1zRWwudGV4dENvbnRlbnQgPSBgQm9sdCAke29yZGVyLmJvbHRXaWR0aH1cdTAwRDcke29yZGVyLmhlaWdodH0gZnQgXHUwMEI3IDEgVHJhcGV6b2lkICsgMiBUcmlhbmdsZXMgXHUwMEI3ICR7b3JkZXIudGFyZ2V0QXJlYX0gc3EgZnRgO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm9yZGVyRGltc0VsLnRleHRDb250ZW50ID0gYEJhc2UgJHtvcmRlci5iYXNlfSBmdCBcdTAwQjcgVHJ1ZSBIZWlnaHQgJHtvcmRlci5oZWlnaHR9IGZ0IFx1MDBCNyBUYXJnZXQgJHtvcmRlci50YXJnZXRBcmVhfSBzcSBmdGA7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlU3RhdHMoYm9sdFJlbWFpbmluZzogbnVtYmVyLCBmYWJyaWNXYXN0ZTogbnVtYmVyLCBwcm9maXQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYm9sdEVsLnRleHRDb250ZW50ID0gYCR7Ym9sdFJlbWFpbmluZ30gc3EgZnRgO1xuICAgIHRoaXMuYm9sdEVsLmNsYXNzTmFtZSA9IGBzdGF0LXZhbCAke2JvbHRSZW1haW5pbmcgPCA2MCA/ICd3YXN0ZS13YXJuJyA6ICdib2x0LW9rJ31gO1xuICAgIHRoaXMud2FzdGVFbC50ZXh0Q29udGVudCA9IGAke2ZhYnJpY1dhc3RlfSBzcSBmdGA7XG4gICAgdGhpcy53YXN0ZUVsLmNsYXNzTmFtZSA9IGBzdGF0LXZhbCAke2ZhYnJpY1dhc3RlID4gMCA/ICd3YXN0ZS13YXJuJyA6ICcnfWA7XG4gICAgdGhpcy5wcm9maXRFbC50ZXh0Q29udGVudCA9IGAke3Byb2ZpdH0gc2hgO1xuICB9XG5cbiAgdXBkYXRlQ2hhbGtNZXRlcihhbmdsZURlZzogbnVtYmVyIHwgbnVsbCwgYWNjdXJhY3lQY3Q6IG51bWJlciwgaXNCYWQ6IGJvb2xlYW4sIHN0YXR1c1RleHQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmIChhbmdsZURlZyA9PT0gbnVsbCkge1xuICAgICAgdGhpcy5jaGFsa0FuZ2xlRWwudGV4dENvbnRlbnQgPSAnOTAuMFx1MDBCMCc7XG4gICAgICB0aGlzLmNoYWxrQmFyRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgYWNjdXJhY3lQY3QpKX0lYDtcbiAgICAgIHRoaXMuY2hhbGtCYXJGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2JhZCcsIGZhbHNlKTtcbiAgICAgIHRoaXMuY2hhbGtTdGF0dXNFbC50ZXh0Q29udGVudCA9IHN0YXR1c1RleHQ7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY2hhbGtBbmdsZUVsLnRleHRDb250ZW50ID0gYCR7YW5nbGVEZWcudG9GaXhlZCgxKX1cdTAwQjBgO1xuICAgIHRoaXMuY2hhbGtCYXJGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoNSwgTWF0aC5taW4oMTAwLCBhY2N1cmFjeVBjdCkpfSVgO1xuICAgIHRoaXMuY2hhbGtCYXJGaWxsLmNsYXNzTGlzdC50b2dnbGUoJ2JhZCcsIGlzQmFkKTtcbiAgICB0aGlzLmNoYWxrU3RhdHVzRWwudGV4dENvbnRlbnQgPSBzdGF0dXNUZXh0O1xuICB9XG5cbiAgdXBkYXRlUGhhc2VVSShvcmRlcjogU2FpbE9yZGVyLCBwaGFzZTogT3JkZXJQaGFzZSwgc2xpY2VzUmVtYWluaW5nID0gMSk6IHZvaWQge1xuICAgIGNvbnN0IGRyYWdXb3JkID0gdGhpcy5pc1RvdWNoID8gJ1N3aXBlJyA6ICdEcmFnJztcbiAgICB0aGlzLmJ0bkNvbnRleHQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5Db250ZXh0LmNsYXNzTGlzdC5yZW1vdmUoJ3B1bHNlJyk7XG5cbiAgICBpZiAocGhhc2UgPT09ICd0cmltX2JvbHQnKSB7XG4gICAgICB0aGlzLnByb21wdEVsLmlubmVySFRNTCA9XG4gICAgICAgICc8c3Ryb25nPlN0ZXAgMTo8L3N0cm9uZz4gVHJpbSB0aGUgdHdvIDNcdTAwRDc0IGNvcm5lciB0cmlhbmdsZXMgb2ZmIHRoZSBuYXJyb3cgYm9sdCB0byBmcmVlIHRoZSBtYXNzaXZlIHRyYXBlem9pZC4nO1xuICAgICAgdGhpcy5idG5Db250ZXh0LnRleHRDb250ZW50ID0gJ1RyaW0gQ29ybmVyIFRyaWFuZ2xlcyc7XG4gICAgICB0aGlzLmJ0bkNvbnRleHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmJ0bkNvbnRleHQuY2xhc3NMaXN0LmFkZCgncHVsc2UnKTtcbiAgICB9IGVsc2UgaWYgKHBoYXNlID09PSAnZHVwbGljYXRlJykge1xuICAgICAgdGhpcy5wcm9tcHRFbC5pbm5lckhUTUwgPVxuICAgICAgICAnPHN0cm9uZz5TdGVwIDE6PC9zdHJvbmc+IER1cGxpY2F0ZSAmYW1wOyBmbGlwIHRoaXMgdHJpYW5nbGUgdG8gcGFpciBpdCBpbnRvIGEgcGFyYWxsZWxvZ3JhbSEnO1xuICAgICAgdGhpcy5idG5Db250ZXh0LnRleHRDb250ZW50ID0gJ0R1cGxpY2F0ZSAmIFBhaXInO1xuICAgICAgdGhpcy5idG5Db250ZXh0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5Db250ZXh0LmNsYXNzTGlzdC5hZGQoJ3B1bHNlJyk7XG4gICAgfSBlbHNlIGlmIChwaGFzZSA9PT0gJ3NsaWNlJykge1xuICAgICAgaWYgKG9yZGVyLmtpbmQgPT09ICd0cmFwZXpvaWQnIHx8IG9yZGVyLmtpbmQgPT09ICdtdWx0aXBhbmVsJykge1xuICAgICAgICBjb25zdCBsYWJlbCA9XG4gICAgICAgICAgc2xpY2VzUmVtYWluaW5nID09PSAyXG4gICAgICAgICAgICA/ICc8c3Ryb25nPlNsaWNlIEJvdGggQWx0aXR1ZGVzOjwvc3Ryb25nPiAnXG4gICAgICAgICAgICA6ICc8c3Ryb25nPk9uZSBBbHRpdHVkZSBMZWZ0Ojwvc3Ryb25nPiAnO1xuICAgICAgICB0aGlzLnByb21wdEVsLmlubmVySFRNTCA9IGAke2xhYmVsfSR7ZHJhZ1dvcmR9IHRoZSBicmFzcyBzaGVhcnMgc3RyYWlnaHQgZG93biBhdCA8c3Ryb25nPjkwXHUwMEIwPC9zdHJvbmc+IGZyb20gdGhlIHRvcCBjb3JuZXJzIChuZXZlciB0aGUgc2xhbnQgc2lkZXMhKS5gO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5wcm9tcHRFbC5pbm5lckhUTUwgPSBgJHtkcmFnV29yZH0gdGhlIGJyYXNzIHNoZWFycyBzdHJhaWdodCBkb3duIGFsb25nIHRoZSA8c3Ryb25nPjkwXHUwMEIwIHBlcnBlbmRpY3VsYXIgYWx0aXR1ZGU8L3N0cm9uZz4gKG5ldmVyIHRoZSBzbGFudCBzaWRlISkuYDtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHBoYXNlID09PSAnc25hcCcpIHtcbiAgICAgIGlmIChvcmRlci5raW5kID09PSAndHJhcGV6b2lkJyB8fCBvcmRlci5raW5kID09PSAnbXVsdGlwYW5lbCcpIHtcbiAgICAgICAgdGhpcy5wcm9tcHRFbC5pbm5lckhUTUwgPVxuICAgICAgICAgICc8c3Ryb25nPlNuYXAgT3ZlcmhhbmdzOjwvc3Ryb25nPiBEcmFnIG9yIHRhcCB0aGUgd2luZyB0cmlhbmdsZXMgaW50byB0aGUgYmx1ZSBjaGFsayByZWN0YW5nbGUgZ3VpZGUhJztcbiAgICAgICAgdGhpcy5idG5Db250ZXh0LnRleHRDb250ZW50ID0gJ1NuYXAgV2luZ3MnO1xuICAgICAgICB0aGlzLmJ0bkNvbnRleHQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnByb21wdEVsLmlubmVySFRNTCA9XG4gICAgICAgICAgJzxzdHJvbmc+U25hcCBPdmVyaGFuZzo8L3N0cm9uZz4gRHJhZyBvciB0YXAgdGhlIHNsaWNlZCB0cmlhbmdsZSBvbnRvIHRoZSBvcHBvc2l0ZSBzaWRlIHRvIGZvcm0gYSBjbGVhbiByZWN0YW5nbGUhJztcbiAgICAgICAgdGhpcy5idG5Db250ZXh0LnRleHRDb250ZW50ID0gJ1NuYXAgdG8gUmVjdGFuZ2xlJztcbiAgICAgICAgdGhpcy5idG5Db250ZXh0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICdoYWx2ZScpIHtcbiAgICAgIGNvbnN0IHJlY3RBcmVhID0gb3JkZXIuYmFzZSAqIG9yZGVyLmhlaWdodDtcbiAgICAgIHRoaXMucHJvbXB0RWwuaW5uZXJIVE1MID0gYDxzdHJvbmc+RmluYWwgU3RlcDo8L3N0cm9uZz4gUmVjdGFuZ2xlIGlzIDxzdHJvbmc+JHtyZWN0QXJlYX0gc3EgZnQ8L3N0cm9uZz4gKDIgdHJpYW5nbGVzKS4gSGFsdmUgaXQgdG8gZ2V0IG9uZSBzYWlsIWA7XG4gICAgICB0aGlzLmJ0bkNvbnRleHQudGV4dENvbnRlbnQgPSAnSGFsdmUgU2FpbCAoXHUwMEY3IDIpJztcbiAgICAgIHRoaXMuYnRuQ29udGV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYnRuQ29udGV4dC5jbGFzc0xpc3QuYWRkKCdwdWxzZScpO1xuICAgIH0gZWxzZSBpZiAocGhhc2UgPT09ICdjb21wbGV0ZScpIHtcbiAgICAgIHRoaXMucHJvbXB0RWwuaW5uZXJIVE1MID0gYDxzdHJvbmc+T3JkZXIgU3RhbXBlZCE8L3N0cm9uZz4gJHtvcmRlci5mb3JtdWxhVGV4dH1gO1xuICAgIH1cbiAgfVxuXG4gIHNob3dUb2FzdChtZXNzYWdlOiBzdHJpbmcsIGtpbmQ6ICdlcnJvcicgfCAnc3VjY2VzcycgfCAnaW5mbycgPSAnaW5mbycsIGR1cmF0aW9uTXMgPSAyNjAwKTogdm9pZCB7XG4gICAgdGhpcy50b2FzdEVsLnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLnRvYXN0RWwuY2xhc3NOYW1lID0gYHZpc2libGUgJHtraW5kfWA7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIGNsZWFyVG9hc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHNob3dPcmRlckNvbXBsZXRlKFxuICAgIG9yZGVyOiBTYWlsT3JkZXIsXG4gICAgYWNjdXJhY3lQY3Q6IG51bWJlcixcbiAgICBvcmRlcldhc3RlOiBudW1iZXIsXG4gICAgcHJvZml0RWFybmVkOiBudW1iZXIsXG4gICAgaXNMYXN0T3JkZXI6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy5jb21wbGV0ZUtpY2tlckVsLnRleHRDb250ZW50ID0gaXNMYXN0T3JkZXIgPyAnTWFzdGVyIFNhaWxtYWtlciBTaGlmdCBDb21wbGV0ZScgOiBgT3JkZXIgJHtvcmRlci5pZH0gQXBwcm92ZWRgO1xuICAgIHRoaXMuY29tcGxldGVUaXRsZUVsLnRleHRDb250ZW50ID0gYCR7b3JkZXIubmFtZX0gUmVhZHkhYDtcbiAgICB0aGlzLmNvbXBsZXRlRm9ybXVsYUVsLnRleHRDb250ZW50ID0gb3JkZXIuZm9ybXVsYVRleHQ7XG4gICAgdGhpcy5zdW1BY2N1cmFjeUVsLnRleHRDb250ZW50ID0gYCR7YWNjdXJhY3lQY3R9JWA7XG4gICAgdGhpcy5zdW1XYXN0ZUVsLnRleHRDb250ZW50ID0gYCR7b3JkZXJXYXN0ZX0gc3EgZnRgO1xuICAgIHRoaXMuc3VtUHJvZml0RWwudGV4dENvbnRlbnQgPSBgKyR7cHJvZml0RWFybmVkfSBzaGA7XG4gICAgdGhpcy5jb21wbGV0ZU5vdGVFbC50ZXh0Q29udGVudCA9IG9yZGVyLmxlc3Nvbk5vdGU7XG4gICAgdGhpcy5idG5OZXh0T3JkZXIudGV4dENvbnRlbnQgPSBpc0xhc3RPcmRlciA/ICdSZXBsYXkgRnJvbSBPcmRlciAxJyA6ICdOZXh0IFNhaWwgT3JkZXInO1xuICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHJlbmRlck9yZGVyc0xpc3Qoc2F2ZTogU2F2ZURhdGEsIGN1cnJlbnRPcmRlcklkOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm9yZGVyc0dyaWRFbC5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IG9yZGVyIG9mIFNBSUxfT1JERVJTKSB7XG4gICAgICBjb25zdCByZWMgPSBzYXZlLnJlY29yZHNbb3JkZXIuaWRdO1xuICAgICAgY29uc3QgdGlsZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgdGlsZS50eXBlID0gJ2J1dHRvbic7XG4gICAgICB0aWxlLmNsYXNzTmFtZSA9IGBvcmRlci10aWxlJHtvcmRlci5pZCA9PT0gY3VycmVudE9yZGVySWQgPyAnIGFjdGl2ZScgOiAnJ31gO1xuICAgICAgY29uc3QgYmFkZ2UgPSByZWM/LmNvbXBsZXRlZCA/IGBcdTI3MTMgJHtyZWMuYmVzdFByb2ZpdH0gc2hgIDogJ09wZW4nO1xuICAgICAgdGlsZS5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJvcmRlci10aWxlLWhlYWRcIj5cbiAgICAgICAgICA8c3Bhbj5PcmRlciAke29yZGVyLmlkfTwvc3Bhbj5cbiAgICAgICAgICA8c3Bhbj4ke2JhZGdlfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJvcmRlci10aWxlLW5hbWVcIj4ke29yZGVyLm5hbWV9PC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJvcmRlci10aWxlLW1ldGFcIj4ke29yZGVyLnN1YnRpdGxlfSBcdTAwQjcgJHtvcmRlci50YXJnZXRBcmVhfSBzcSBmdDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRpbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMub3JkZXJzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblNlbGVjdE9yZGVyKG9yZGVyLmlkKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5vcmRlcnNHcmlkRWwuYXBwZW5kQ2hpbGQodGlsZSk7XG4gICAgfVxuICB9XG5cbiAgb3Blbk9yZGVyc01vZGFsKCk6IHZvaWQge1xuICAgIHRoaXMub3JkZXJzTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFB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QSxZQUNQLFFBQVE7QUFBQSxZQUNSLGVBQWU7QUFBQSxZQUNmLGFBQWE7QUFBQSxZQUNiLFlBQVk7QUFBQSxZQUNaLGFBQWE7QUFBQSxZQUNiLE9BQU87QUFBQSxZQUNQLFFBQVEsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsWUFDckIsaUJBQWlCO0FBQUEsVUFDbkI7QUFBQSxRQUNGO0FBQ0EsZUFBTyxLQUFLLGlCQUFpQjtBQUFBLE1BQy9CO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLE1BQU87QUFDbEIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGVBQUssS0FBSyxZQUFZLElBQUksSUFBSSxJQUFJLElBQUksRUFBRTtBQUFBLFFBQzFDO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLFdBQVc7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGFBQUssTUFBTSxPQUFPLFdBQVc7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsV0FBVyxTQUFpQjtBQUMxQixjQUFNLE9BQU8sUUFBUTtBQUNyQixZQUFJLE1BQU07QUFDUixlQUFLLG1CQUFtQjtBQUN4QixlQUFLLFVBQVUsT0FBTztBQUFBLFFBQ3hCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsdUJBQXVCO0FBQ3JCLGdCQUFRLEdBQUcscUJBQXFCO0FBQUEsTUFDbEM7QUFBQSxNQUNBLHdCQUF3QjtBQUN0QixnQkFBUSxHQUFHLHNCQUFzQjtBQUFBLE1BQ25DO0FBQUEsTUFDQSxrQkFBa0I7QUFDaEIsZ0JBQVEsR0FBRyxnQkFBZ0I7QUFBQSxNQUM3QjtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFHZCxTQUFLLE9BQU8sS0FBSyxlQUFBQSxRQUFPLEtBQUssT0FBTyxPQUFPLE1BQU07QUFDL0MsV0FBSyxRQUFRLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ3ZELFVBQUUsZUFBZTtBQUFBLE1BQ25CLENBQUM7QUFBQSxJQUNILENBQUM7QUFBQSxFQUNIO0FBRUEsTUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE9BQU87QUFDMUMsYUFBUyxNQUFNLE1BQU0sS0FBSyxRQUFRLEVBQUUsTUFBTSxRQUFRO0FBQUEsRUFDcEQsT0FBTztBQUNMLGFBQVM7QUFBQSxFQUNYOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
