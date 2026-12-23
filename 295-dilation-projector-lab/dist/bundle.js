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

  // ../tmp/pf-build-phaser-shim-3PdAf7/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-3PdAf7/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "dilation_lab_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.manager.load({
          bgm: "assets/audio/lab_bgm.mp3",
          lens_click: "assets/audio/sfx_lens_click.wav",
          fire: "assets/audio/sfx_fire.wav",
          align: "assets/audio/sfx_align.wav",
          crack: "assets/audio/sfx_crack.wav",
          upgrade: "assets/audio/sfx_upgrade.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      try {
        this.manager.unlock();
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    playLensClick(rate = 1) {
      this.manager.playSfx("lens_click", { volume: 0.65, rate, jitter: 0.04, minGapMs: 35 });
    }
    playFire() {
      this.manager.playSfx("fire", { volume: 0.78, rate: 1 });
    }
    playAlign() {
      this.manager.playSfx("align", { volume: 0.85, rate: 1 });
    }
    playCrack() {
      this.manager.playSfx("crack", { volume: 0.85, rate: 1 });
    }
    playUpgrade() {
      this.manager.playSfx("upgrade", { volume: 0.82, rate: 1 });
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/types.ts
  var LENS_STOPS = [0.25, 0.5, 0.75, 1.5, 2, 2.5, 3, 4];

  // src/puzzles.ts
  var GRID_HALF_X = 12;
  var GRID_HALF_Y = 8;
  function formatScaleFactor(k) {
    switch (k) {
      case 0.25:
        return "0.25";
      case 0.5:
        return "0.5";
      case 0.75:
        return "0.75";
      default:
        return String(k);
    }
  }
  function formatScaleFraction(k) {
    switch (k) {
      case 0.25:
        return "\xBC";
      case 0.5:
        return "\xBD";
      case 0.75:
        return "\xBE";
      case 1.5:
        return "3/2";
      case 2.5:
        return "5/2";
      default:
        return String(k);
    }
  }
  var SLIDE_LIBRARY = [
    // ===== TIER 1: Clean Triangles (k = 2, 0.5, 3) =====
    {
      id: "t1-tri-enlarge-2",
      name: "Aperture Triangle",
      tier: 1,
      vertices: [
        { x: 1, y: 1 },
        { x: 4, y: 1 },
        { x: 2, y: 3 }
      ],
      labels: ["A", "B", "C"],
      targetK: 2
    },
    {
      id: "t1-tri-shrink-05",
      name: "Condenser Triangle",
      tier: 1,
      vertices: [
        { x: 2, y: 2 },
        { x: 10, y: 2 },
        { x: 6, y: 8 }
      ],
      labels: ["A", "B", "C"],
      targetK: 0.5
    },
    {
      id: "t1-tri-enlarge-3",
      name: "Prism Triangle",
      tier: 1,
      vertices: [
        { x: 1, y: 1 },
        { x: 3, y: 1 },
        { x: 1, y: 2 }
      ],
      labels: ["A", "B", "C"],
      targetK: 3
    },
    {
      id: "t1-tri-q2-enlarge-2",
      name: "Lantern Triangle",
      tier: 1,
      vertices: [
        { x: -1, y: 1 },
        { x: -5, y: 2 },
        { x: -2, y: 4 }
      ],
      labels: ["A", "B", "C"],
      targetK: 2
    },
    // ===== TIER 2: Rectangles & Multi-Quadrant Triangles (k = 0.5, 1.5, 2, 0.25) =====
    {
      id: "t2-rect-enlarge-2",
      name: "Cinema Frame",
      tier: 2,
      vertices: [
        { x: -2, y: 1 },
        { x: 3, y: 1 },
        { x: 3, y: 3 },
        { x: -2, y: 3 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 2
    },
    {
      id: "t2-tri-enlarge-15",
      name: "Shutter Delta",
      tier: 2,
      vertices: [
        { x: 2, y: -2 },
        { x: 6, y: -2 },
        { x: 4, y: 4 }
      ],
      labels: ["A", "B", "C"],
      targetK: 1.5
    },
    {
      id: "t2-rect-shrink-05",
      name: "35mm Slide Plate",
      tier: 2,
      vertices: [
        { x: -8, y: -4 },
        { x: 4, y: -4 },
        { x: 4, y: 6 },
        { x: -8, y: 6 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 0.5
    },
    {
      id: "t2-rect-shrink-025",
      name: "Wide Reel Plate",
      tier: 2,
      vertices: [
        { x: 4, y: 4 },
        { x: 12, y: 4 },
        { x: 12, y: 8 },
        { x: 4, y: 8 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 0.25
    },
    {
      id: "t2-tri-multi-enlarge-2",
      name: "Cross-Axis Delta",
      tier: 2,
      vertices: [
        { x: -3, y: -2 },
        { x: 4, y: -1 },
        { x: 1, y: 3 }
      ],
      labels: ["A", "B", "C"],
      targetK: 2
    },
    // ===== TIER 3: Trapezoids & Parallelograms (k = 0.75, 1.5, 2.5, 3, 4) =====
    {
      id: "t3-trap-shrink-075",
      name: "Optical Trapezoid",
      tier: 3,
      vertices: [
        { x: -8, y: -4 },
        { x: 8, y: -4 },
        { x: 4, y: 4 },
        { x: -4, y: 4 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 0.75
    },
    {
      id: "t3-para-enlarge-25",
      name: "Beam Parallelogram",
      tier: 3,
      vertices: [
        { x: -2, y: -2 },
        { x: 2, y: -2 },
        { x: 4, y: 2 },
        { x: 0, y: 2 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 2.5
    },
    {
      id: "t3-trap-enlarge-15",
      name: "Spotlight Hood",
      tier: 3,
      vertices: [
        { x: -6, y: -2 },
        { x: -2, y: -2 },
        { x: 0, y: 4 },
        { x: -8, y: 4 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 1.5
    },
    {
      id: "t3-rect-enlarge-4",
      name: "Micro-Slide Frame",
      tier: 3,
      vertices: [
        { x: 1, y: -1 },
        { x: 3, y: -1 },
        { x: 3, y: 2 },
        { x: 1, y: 2 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 4
    },
    {
      id: "t3-trap-enlarge-3",
      name: "Condenser Hood",
      tier: 3,
      vertices: [
        { x: -3, y: -2 },
        { x: 3, y: -2 },
        { x: 2, y: 2 },
        { x: -1, y: 2 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 3
    },
    // ===== TIER 4: Complex L-Shapes, Pentagons & Master Optics =====
    {
      id: "t4-lshape-enlarge-2",
      name: "Aperture L-Bracket",
      tier: 4,
      vertices: [
        { x: 1, y: 1 },
        { x: 4, y: 1 },
        { x: 4, y: 2 },
        { x: 2, y: 2 },
        { x: 2, y: 4 },
        { x: 1, y: 4 }
      ],
      labels: ["A", "B", "C", "D", "E", "F"],
      targetK: 2
    },
    {
      id: "t4-pent-shrink-05",
      name: "Pentagon Prism",
      tier: 4,
      vertices: [
        { x: -6, y: -4 },
        { x: 6, y: -4 },
        { x: 8, y: 2 },
        { x: 0, y: 8 },
        { x: -8, y: 2 }
      ],
      labels: ["A", "B", "C", "D", "E"],
      targetK: 0.5
    },
    {
      id: "t4-lshape-shrink-075",
      name: "Mirror L-Mount",
      tier: 4,
      vertices: [
        { x: -12, y: -4 },
        { x: -4, y: -4 },
        { x: -4, y: 0 },
        { x: -8, y: 0 },
        { x: -8, y: 8 },
        { x: -12, y: 8 }
      ],
      labels: ["A", "B", "C", "D", "E", "F"],
      targetK: 0.75
    },
    {
      id: "t4-pent-enlarge-15",
      name: "Crown Lens Slide",
      tier: 4,
      vertices: [
        { x: -4, y: -4 },
        { x: 4, y: -4 },
        { x: 6, y: 0 },
        { x: 0, y: 4 },
        { x: -6, y: 0 }
      ],
      labels: ["A", "B", "C", "D", "E"],
      targetK: 1.5
    },
    {
      id: "t4-kite-enlarge-25",
      name: "Diamond Aperture",
      tier: 4,
      vertices: [
        { x: 0, y: 2 },
        { x: 4, y: 0 },
        { x: 0, y: -2 },
        { x: -2, y: 0 }
      ],
      labels: ["A", "B", "C", "D"],
      targetK: 2.5
    },
    {
      id: "t4-lshape-shrink-025",
      name: "Master Rail Slide",
      tier: 4,
      vertices: [
        { x: -12, y: -8 },
        { x: 4, y: -8 },
        { x: 4, y: -4 },
        { x: -4, y: -4 },
        { x: -4, y: 8 },
        { x: -12, y: 8 }
      ],
      labels: ["A", "B", "C", "D", "E", "F"],
      targetK: 0.25
    }
  ];
  function tierForAlignmentCount(alignments) {
    if (alignments < 2) return 1;
    if (alignments < 5) return 2;
    if (alignments < 8) return 3;
    return 4;
  }
  function pickNextSlide(tier, recentIds) {
    const tierPool = SLIDE_LIBRARY.filter((s) => s.tier === tier);
    const fresh = tierPool.filter((s) => !recentIds.includes(s.id));
    const candidates = fresh.length > 0 ? fresh : tierPool;
    const idx = Math.floor(Math.random() * candidates.length);
    return candidates[idx];
  }

  // src/scenes/LabScene.ts
  var ROUND_DURATION_SECONDS = 90;
  var MISS_TIME_PENALTY = 5;
  var LabScene = class extends import_phaser.default.Scene {
    audio;
    callbacks;
    // Game state
    screen = "title";
    score = 0;
    highScore = 0;
    timeLeft = ROUND_DURATION_SECONDS;
    streak = 0;
    bestStreak = 0;
    alignments = 0;
    attempts = 0;
    cracks = 0;
    slideIndex = 1;
    tier = 1;
    selectedStopIdx = 4;
    // default k = 2
    phase = "idle";
    projProgress = 0;
    phaseTimer = 0;
    demoTime = 0;
    paused = false;
    recentSlideIds = [];
    currentSlide = pickNextSlide(1, []);
    lastFeedbackTitle = "";
    lastFeedbackSub = "";
    lastFeedbackColor = "#ffd37a";
    upgradedThisSlide = false;
    // Display objects
    backdrop;
    gridGraphics;
    targetGraphics;
    sourceGraphics;
    rayGraphics;
    railGraphics;
    feedbackGraphics;
    apertureSprite;
    lensSprite;
    lensDisplayX = 0;
    axisLabels = [];
    slideLabels = [];
    projLabels = [];
    railStopTexts = [];
    railHeaderLeft;
    railHeaderRight;
    formulaText;
    slideTitleText;
    fireBtnText;
    feedbackTitleText;
    feedbackSubText;
    layout;
    isDraggingRail = false;
    gamepadCooldown = 0;
    gamepadFireWasDown = false;
    constructor() {
      super("LabScene");
    }
    configure(audio, callbacks, initialHighScore) {
      this.audio = audio;
      this.callbacks = callbacks;
      this.highScore = initialHighScore;
    }
    setHighScore(score) {
      this.highScore = Math.max(this.highScore, score);
    }
    preload() {
      this.load.image("lab_backdrop", "assets/backgrounds/lab_backdrop.png");
      this.load.image("projector_aperture", "assets/sprites/projector_aperture.png");
      this.load.image("lens_carriage", "assets/sprites/lens_carriage.png");
      this.load.image("lens_carriage_cracked", "assets/sprites/lens_carriage_cracked.png");
    }
    create() {
      this.isDraggingRail = false;
      this.paused = false;
      this.demoTime = 0;
      this.backdrop = this.add.image(0, 0, "lab_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGraphics = this.add.graphics().setDepth(2);
      this.targetGraphics = this.add.graphics().setDepth(4);
      this.sourceGraphics = this.add.graphics().setDepth(5);
      this.rayGraphics = this.add.graphics().setDepth(7);
      this.railGraphics = this.add.graphics().setDepth(10);
      this.feedbackGraphics = this.add.graphics().setDepth(14);
      this.apertureSprite = this.add.image(0, 0, "projector_aperture").setOrigin(0.5, 0.5).setDepth(8);
      this.lensSprite = this.add.image(0, 0, "lens_carriage").setOrigin(0.5, 0.5).setDepth(12);
      this.railHeaderLeft = this.add.text(0, 0, "SHRINK (0 < k < 1)", {
        fontFamily: "SpaceMono",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#8ecae6"
      }).setOrigin(0.5, 0.5).setDepth(11);
      this.railHeaderRight = this.add.text(0, 0, "ENLARGE (k > 1)", {
        fontFamily: "SpaceMono",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ffd37a"
      }).setOrigin(0.5, 0.5).setDepth(11);
      this.formulaText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#f5ebd6",
        backgroundColor: "#161b23",
        padding: { x: 8, y: 3 }
      }).setOrigin(0.5, 0.5).setDepth(13);
      this.slideTitleText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#d9a441",
        backgroundColor: "rgba(18, 22, 29, 0.85)",
        padding: { x: 8, y: 3 }
      }).setOrigin(0, 0.5).setDepth(9);
      this.fireBtnText = this.add.text(0, 0, "FIRE\nRAYS", {
        fontFamily: "SpaceMono",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#161007",
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(13);
      this.feedbackTitleText = this.add.text(0, 0, "", {
        fontFamily: "Spectral",
        fontSize: "26px",
        fontStyle: "bold",
        color: "#ffd37a",
        stroke: "#110d08",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(15).setVisible(false);
      this.feedbackSubText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#f5ebd6",
        stroke: "#110d08",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5).setDepth(15).setVisible(false);
      this.railStopTexts = LENS_STOPS.map(
        (k) => this.add.text(0, 0, formatScaleFactor(k), {
          fontFamily: "SpaceMono",
          fontSize: "13px",
          fontStyle: "bold",
          color: "#f5ebd6"
        }).setOrigin(0.5, 0.5).setDepth(11)
      );
      this.input.on("pointerdown", this.handlePointerDown, this);
      this.input.on("pointermove", this.handlePointerMove, this);
      this.input.on("pointerup", this.handlePointerUp, this);
      this.input.keyboard?.on("keydown", this.handleKeyDown, this);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        this.input.off("pointerdown", this.handlePointerDown, this);
        this.input.off("pointermove", this.handlePointerMove, this);
        this.input.off("pointerup", this.handlePointerUp, this);
        this.input.keyboard?.off("keydown", this.handleKeyDown, this);
      });
      this.rebuildLayout(this.scale.width, this.scale.height);
      this.lensDisplayX = this.layout.stopPositions[this.selectedStopIdx];
      this.lensSprite.setPosition(this.lensDisplayX, this.layout.railY);
      this.redrawAll();
      this.callbacks?.onStateChange(this.getSnapshot());
      this.callbacks?.onReady();
    }
    startGame() {
      this.audio?.unlockAndStartBgm();
      this.screen = "playing";
      this.score = 0;
      this.timeLeft = ROUND_DURATION_SECONDS;
      this.streak = 0;
      this.bestStreak = 0;
      this.alignments = 0;
      this.attempts = 0;
      this.cracks = 0;
      this.slideIndex = 1;
      this.tier = 1;
      this.phase = "idle";
      this.projProgress = 0;
      this.phaseTimer = 0;
      this.recentSlideIds = [];
      this.upgradedThisSlide = false;
      this.lensSprite.setTexture("lens_carriage");
      this.loadNextSlide(true);
      this.callbacks?.onStateChange(this.getSnapshot());
    }
    selectScaleFactor(k) {
      const idx = LENS_STOPS.findIndex((stop) => Math.abs(stop - k) < 1e-6);
      if (idx >= 0) {
        this.selectStopIndex(idx, true);
      }
    }
    fireProjector() {
      if (this.screen !== "playing") return;
      if (this.phase === "aligned") {
        this.phaseTimer = 0;
        this.advanceAfterAlignment();
        return;
      }
      if (this.phase !== "idle") return;
      this.audio?.unlockAndStartBgm();
      this.audio?.playFire();
      this.attempts += 1;
      this.phase = "projecting";
      this.projProgress = 0;
      this.lensSprite.setTexture("lens_carriage");
      this.callbacks?.onStateChange(this.getSnapshot());
    }
    setPaused(p) {
      this.paused = p;
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-5) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
    }
    getSnapshot() {
      const k = LENS_STOPS[this.selectedStopIdx];
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.max(0, Math.ceil(this.timeLeft)),
        timeLeft: Number(this.timeLeft.toFixed(2)),
        streak: this.streak,
        bestStreak: this.bestStreak,
        alignments: this.alignments,
        attempts: this.attempts,
        cracks: this.cracks,
        slideIndex: this.slideIndex,
        tier: this.tier,
        selectedK: k,
        targetK: this.currentSlide.targetK,
        phase: this.phase,
        highScore: this.highScore,
        player: {
          x: Math.round(this.lensDisplayX),
          y: Math.round(this.layout?.railY ?? 0),
          k
        }
      };
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad(dt);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.demoTime += dt;
      const targetX = this.layout.stopPositions[this.selectedStopIdx];
      this.lensDisplayX = import_phaser.default.Math.Linear(this.lensDisplayX, targetX, Math.min(1, dt * 16));
      this.lensSprite.setPosition(this.lensDisplayX, this.layout.railY);
      const pulse = this.phase === "projecting" ? 1.12 + Math.sin(this.demoTime * 22) * 0.06 : 1 + Math.sin(this.demoTime * 2.4) * 0.03;
      const baseApScale = Math.min(50, Math.max(28, this.layout.cellSize * 1.25)) / 256;
      this.apertureSprite.setScale(baseApScale * pulse);
      if (this.screen === "title") {
        this.drawAmbientTitleRays();
        return;
      }
      if (this.screen !== "playing") return;
      if (this.phase === "idle" || this.phase === "projecting") {
        const prevSec = Math.ceil(this.timeLeft);
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        if (Math.ceil(this.timeLeft) !== prevSec) {
          this.callbacks?.onStateChange(this.getSnapshot());
        }
        if (this.timeLeft <= 0) {
          this.triggerGameOver();
          return;
        }
      }
      if (this.phase === "projecting") {
        this.projProgress = Math.min(1, this.projProgress + dt / 0.52);
        this.drawProjectionRays(this.projProgress);
        if (this.projProgress >= 1) {
          this.resolveProjection();
        }
      } else if (this.phase === "aligned") {
        this.phaseTimer -= dt;
        this.drawProjectionRays(1);
        this.drawFeedbackOverlay();
        if (this.phaseTimer <= 0) {
          this.advanceAfterAlignment();
        }
      } else if (this.phase === "missed") {
        this.phaseTimer -= dt;
        this.drawProjectionRays(1);
        this.drawFeedbackOverlay();
        if (this.phaseTimer <= 0) {
          this.phase = "idle";
          this.lensSprite.setTexture("lens_carriage");
          this.rayGraphics.clear();
          this.clearProjLabels();
          this.hideFeedbackOverlay();
          this.callbacks?.onStateChange(this.getSnapshot());
        }
      }
    }
    resolveProjection() {
      const selectedK = LENS_STOPS[this.selectedStopIdx];
      const targetK = this.currentSlide.targetK;
      const isMatch = Math.abs(selectedK - targetK) < 1e-6;
      if (isMatch) {
        this.phase = "aligned";
        this.phaseTimer = 1.45;
        this.alignments += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const points = 100 + (this.streak - 1) * 50 + this.tier * 25;
        this.score += points;
        if (this.score > this.highScore) {
          this.highScore = this.score;
        }
        const nextTier = tierForAlignmentCount(this.alignments);
        this.upgradedThisSlide = nextTier > this.tier;
        this.tier = nextTier;
        if (this.upgradedThisSlide) {
          this.audio?.playUpgrade();
        } else {
          this.audio?.playAlign();
        }
        try {
          navigator.vibrate?.(18);
        } catch {
        }
        this.lastFeedbackTitle = this.upgradedThisSlide ? `SIMILAR FIGURE ALIGNED! \xB7 SLIDE TIER ${this.tier}` : "SIMILAR FIGURE ALIGNED!";
        this.lastFeedbackSub = `Angles Preserved  \u2022  Side Ratio ${formatScaleFactor(selectedK)} : 1  \u2022  +${points} PTS`;
        this.lastFeedbackColor = "#ffd37a";
        this.drawFeedbackOverlay();
        this.callbacks?.onStateChange(this.getSnapshot());
      } else {
        this.phase = "missed";
        this.phaseTimer = 1.18;
        this.streak = 0;
        this.cracks += 1;
        this.timeLeft = Math.max(0, this.timeLeft - MISS_TIME_PENALTY);
        this.lensSprite.setTexture("lens_carriage_cracked");
        this.audio?.playCrack();
        this.cameras.main.shake(180, 6e-3);
        try {
          navigator.vibrate?.([25, 40, 25]);
        } catch {
        }
        const overshoot = selectedK > targetK;
        this.lastFeedbackTitle = overshoot ? "LENS CRACK \xB7 OVERSHOT!" : "LENS CRACK \xB7 UNDERSHOT!";
        this.lastFeedbackSub = overshoot ? `k = ${formatScaleFactor(selectedK)} is too large \u2014 try a smaller scale factor (-${MISS_TIME_PENALTY}s)` : `k = ${formatScaleFactor(selectedK)} is too small \u2014 try a larger scale factor (-${MISS_TIME_PENALTY}s)`;
        this.lastFeedbackColor = "#ff7b66";
        this.drawFeedbackOverlay();
        if (this.timeLeft <= 0) {
          this.triggerGameOver();
          return;
        }
        this.callbacks?.onStateChange(this.getSnapshot());
      }
    }
    advanceAfterAlignment() {
      this.slideIndex += 1;
      this.phase = "idle";
      this.projProgress = 0;
      this.lensSprite.setTexture("lens_carriage");
      this.hideFeedbackOverlay();
      this.loadNextSlide(false);
      this.callbacks?.onStateChange(this.getSnapshot());
    }
    loadNextSlide(isFirst) {
      const slide = pickNextSlide(this.tier, this.recentSlideIds);
      this.currentSlide = slide;
      this.recentSlideIds.push(slide.id);
      if (this.recentSlideIds.length > 6) {
        this.recentSlideIds.shift();
      }
      if (isFirst || Math.abs(LENS_STOPS[this.selectedStopIdx] - slide.targetK) < 1e-6) {
        const altIdx = LENS_STOPS.findIndex((k) => Math.abs(k - slide.targetK) > 1e-6 && k === 1.5);
        this.selectedStopIdx = altIdx >= 0 ? altIdx : (this.selectedStopIdx + 1) % LENS_STOPS.length;
      }
      this.rayGraphics.clear();
      this.clearProjLabels();
      this.redrawPolygons();
      this.redrawRail();
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.phase = "idle";
      this.hideFeedbackOverlay();
      const snap = this.getSnapshot();
      this.callbacks?.onStateChange(snap);
      this.callbacks?.onGameOver(snap);
    }
    selectStopIndex(idx, playSfx) {
      const clamped = import_phaser.default.Math.Clamp(idx, 0, LENS_STOPS.length - 1);
      if (clamped === this.selectedStopIdx) return;
      this.selectedStopIdx = clamped;
      if (this.phase === "missed") {
        this.phase = "idle";
        this.lensSprite.setTexture("lens_carriage");
        this.rayGraphics.clear();
        this.clearProjLabels();
        this.hideFeedbackOverlay();
      }
      if (playSfx) {
        this.audio?.unlockAndStartBgm();
        this.audio?.playLensClick(0.88 + clamped * 0.045);
      }
      this.redrawRail();
      this.callbacks?.onStateChange(this.getSnapshot());
    }
    // ===== INPUT HANDLERS =====
    handlePointerDown(pointer) {
      if (this.screen !== "playing") return;
      this.audio?.unlockAndStartBgm();
      const { x, y } = pointer;
      const fb = this.layout.fireBtnRect;
      if (x >= fb.x && x <= fb.x + fb.w && y >= fb.y && y <= fb.y + fb.h) {
        this.fireProjector();
        return;
      }
      if (y >= this.layout.height - this.layout.bottomReserve - 10) {
        this.isDraggingRail = true;
        this.selectNearestStopToX(x);
      }
    }
    handlePointerMove(pointer) {
      if (!this.isDraggingRail || this.screen !== "playing" || !pointer.isDown) return;
      this.selectNearestStopToX(pointer.x);
    }
    handlePointerUp() {
      this.isDraggingRail = false;
    }
    selectNearestStopToX(px) {
      let bestIdx = this.selectedStopIdx;
      let bestDist = Infinity;
      for (let i = 0; i < this.layout.stopPositions.length; i++) {
        const d = Math.abs(px - this.layout.stopPositions[i]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = i;
        }
      }
      this.selectStopIndex(bestIdx, true);
    }
    handleKeyDown(event) {
      if (this.screen !== "playing") return;
      if (event.code === "ArrowLeft" || event.code === "KeyA") {
        event.preventDefault();
        this.selectStopIndex(this.selectedStopIdx - 1, true);
      } else if (event.code === "ArrowRight" || event.code === "KeyD") {
        event.preventDefault();
        this.selectStopIndex(this.selectedStopIdx + 1, true);
      } else if (event.code === "Space" || event.code === "Enter") {
        event.preventDefault();
        this.fireProjector();
      } else if (event.key >= "1" && event.key <= "8") {
        const idx = Number(event.key) - 1;
        this.selectStopIndex(idx, true);
      }
    }
    pollGamepad(dt) {
      if (this.screen !== "playing") return;
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = Array.from(pads).find((p) => p && p.connected);
      if (!pad) return;
      const axisX = pad.axes[0] ?? 0;
      const dpadLeft = pad.buttons[14]?.pressed ?? false;
      const dpadRight = pad.buttons[15]?.pressed ?? false;
      if (this.gamepadCooldown <= 0) {
        if (axisX < -0.55 || dpadLeft) {
          this.selectStopIndex(this.selectedStopIdx - 1, true);
          this.gamepadCooldown = 0.18;
        } else if (axisX > 0.55 || dpadRight) {
          this.selectStopIndex(this.selectedStopIdx + 1, true);
          this.gamepadCooldown = 0.18;
        }
      }
      const fireDown = (pad.buttons[0]?.pressed ?? false) || (pad.buttons[1]?.pressed ?? false);
      if (fireDown && !this.gamepadFireWasDown) {
        this.fireProjector();
      }
      this.gamepadFireWasDown = fireDown;
    }
    // ===== LAYOUT & RENDERING =====
    handleResize(gameSize) {
      if (!this.scene || !this.scene.isActive()) return;
      this.rebuildLayout(gameSize.width, gameSize.height);
      this.lensDisplayX = this.layout.stopPositions[this.selectedStopIdx];
      this.lensSprite.setPosition(this.lensDisplayX, this.layout.railY);
      this.redrawAll();
    }
    rebuildLayout(width, height) {
      const isCompact = height < 460 || width < 760;
      const topReserve = isCompact ? 46 : 60;
      const bottomReserve = isCompact ? 82 : 112;
      const sideMargin = isCompact ? 18 : 38;
      const availW = Math.max(200, width - sideMargin * 2);
      const availH = Math.max(150, height - topReserve - bottomReserve);
      const cellSize = Math.max(
        11,
        Math.floor(Math.min(availW / (GRID_HALF_X * 2 + 1.4), availH / (GRID_HALF_Y * 2 + 1.4)))
      );
      const originX = Math.round(width / 2);
      const originY = Math.round(topReserve + availH / 2);
      const planeW = cellSize * GRID_HALF_X * 2;
      const planeH = cellSize * GRID_HALF_Y * 2;
      const planeLeft = originX - planeW / 2;
      const planeRight = originX + planeW / 2;
      const planeTop = originY - planeH / 2;
      const planeBottom = originY + planeH / 2;
      const consolePad = isCompact ? 14 : 28;
      const fireW = isCompact ? 96 : 126;
      const fireH = isCompact ? 48 : 58;
      const consoleWidth = Math.min(width - consolePad * 2, 960);
      const consoleLeft = Math.round((width - consoleWidth) / 2);
      const consoleRight = consoleLeft + consoleWidth;
      const railY = Math.round(height - bottomReserve * 0.45);
      const railLeft = consoleLeft + (isCompact ? 26 : 36);
      const railRight = consoleRight - fireW - (isCompact ? 26 : 40);
      const stopPositions = [];
      const count = LENS_STOPS.length;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const extraShift = i >= 3 ? 0.025 : -0.015;
        const clampedT = import_phaser.default.Math.Clamp(t + extraShift, 0, 1);
        stopPositions.push(Math.round(import_phaser.default.Math.Linear(railLeft, railRight, clampedT)));
      }
      const fireBtnRect = {
        x: consoleRight - fireW,
        y: Math.round(railY - fireH / 2),
        w: fireW,
        h: fireH
      };
      this.layout = {
        width,
        height,
        isCompact,
        topReserve,
        bottomReserve,
        originX,
        originY,
        cellSize,
        planeLeft,
        planeRight,
        planeTop,
        planeBottom,
        railY,
        railLeft,
        railRight,
        stopPositions,
        fireBtnRect
      };
      const scaleX = width / this.backdrop.width;
      const scaleY = height / this.backdrop.height;
      const coverScale = Math.max(scaleX, scaleY);
      this.backdrop.setPosition(width / 2, height / 2).setScale(coverScale);
      const apSize = Math.min(50, Math.max(28, cellSize * 1.25));
      this.apertureSprite.setPosition(originX, originY).setScale(apSize / 256);
      const lensSize = isCompact ? 42 : 54;
      this.lensSprite.setScale(lensSize / 256);
    }
    gridToScreen(gx, gy) {
      return {
        x: this.layout.originX + gx * this.layout.cellSize,
        y: this.layout.originY - gy * this.layout.cellSize
      };
    }
    redrawAll() {
      this.redrawCoordinatePlane();
      this.redrawPolygons();
      this.redrawRail();
      if (this.phase === "projecting" || this.phase === "aligned" || this.phase === "missed") {
        this.drawProjectionRays(this.projProgress);
      }
      if (this.phase === "aligned" || this.phase === "missed") {
        this.drawFeedbackOverlay();
      }
    }
    redrawCoordinatePlane() {
      const g = this.gridGraphics;
      g.clear();
      for (const t of this.axisLabels) t.destroy();
      this.axisLabels = [];
      const { planeLeft, planeRight, planeTop, planeBottom, originX, originY, cellSize, isCompact } = this.layout;
      const pad = Math.max(10, Math.round(cellSize * 0.45));
      g.fillStyle(1053981, 0.92);
      g.fillRoundedRect(planeLeft - pad, planeTop - pad, planeRight - planeLeft + pad * 2, planeBottom - planeTop + pad * 2, 10);
      g.lineStyle(2, 9069604, 0.9);
      g.strokeRoundedRect(planeLeft - pad, planeTop - pad, planeRight - planeLeft + pad * 2, planeBottom - planeTop + pad * 2, 10);
      for (let x = -GRID_HALF_X; x <= GRID_HALF_X; x++) {
        if (x === 0) continue;
        const sx = originX + x * cellSize;
        const isMajor = x % 4 === 0;
        g.lineStyle(isMajor ? 1.25 : 0.8, isMajor ? 3688800 : 2239804, isMajor ? 0.8 : 0.65);
        g.lineBetween(sx, planeTop, sx, planeBottom);
      }
      for (let y = -GRID_HALF_Y; y <= GRID_HALF_Y; y++) {
        if (y === 0) continue;
        const sy = originY - y * cellSize;
        const isMajor = y % 4 === 0;
        g.lineStyle(isMajor ? 1.25 : 0.8, isMajor ? 3688800 : 2239804, isMajor ? 0.8 : 0.65);
        g.lineBetween(planeLeft, sy, planeRight, sy);
      }
      g.lineStyle(2.2, 14263361, 0.95);
      g.lineBetween(planeLeft - 4, originY, planeRight + 4, originY);
      g.lineBetween(originX, planeTop - 4, originX, planeBottom + 4);
      const tickStep = cellSize < 17 ? 4 : 2;
      const fontSize = isCompact ? "9px" : "10px";
      const labelStyle = {
        fontFamily: "SpaceMono",
        fontSize,
        color: "#9aa8bc"
      };
      for (let x = -GRID_HALF_X; x <= GRID_HALF_X; x += tickStep) {
        if (x === 0) continue;
        const sx = originX + x * cellSize;
        g.lineStyle(1.5, 14263361, 0.85);
        g.lineBetween(sx, originY - 3, sx, originY + 3);
        this.axisLabels.push(
          this.add.text(sx, originY + 6, String(x), labelStyle).setOrigin(0.5, 0).setDepth(3)
        );
      }
      for (let y = -GRID_HALF_Y; y <= GRID_HALF_Y; y += tickStep) {
        if (y === 0) continue;
        const sy = originY - y * cellSize;
        g.lineStyle(1.5, 14263361, 0.85);
        g.lineBetween(originX - 3, sy, originX + 3, sy);
        this.axisLabels.push(
          this.add.text(originX - 7, sy, String(y), labelStyle).setOrigin(1, 0.5).setDepth(3)
        );
      }
      const axisTagStyle = {
        fontFamily: "SpaceMono",
        fontSize: isCompact ? "10px" : "12px",
        fontStyle: "bold",
        color: "#ffd37a"
      };
      this.axisLabels.push(
        this.add.text(planeRight + 4, originY - 12, "x", axisTagStyle).setOrigin(0.5, 0.5).setDepth(3),
        this.add.text(originX + 10, planeTop - 2, "y", axisTagStyle).setOrigin(0, 0.5).setDepth(3)
      );
      this.slideTitleText.setPosition(planeLeft + 2, planeTop - pad + (isCompact ? 12 : 14));
    }
    redrawPolygons() {
      this.targetGraphics.clear();
      this.sourceGraphics.clear();
      for (const t of this.slideLabels) t.destroy();
      this.slideLabels = [];
      const slide = this.currentSlide;
      const k = slide.targetK;
      const sourcePts = slide.vertices.map((v) => this.gridToScreen(v.x, v.y));
      const targetPts = slide.vertices.map((v) => this.gridToScreen(v.x * k, v.y * k));
      this.slideTitleText.setText(`SLIDE: ${slide.name.toUpperCase()}  \u2022  ORIGIN (0,0)`);
      const tg = this.targetGraphics;
      tg.fillStyle(16760647, 0.08);
      tg.beginPath();
      targetPts.forEach((p, i) => i === 0 ? tg.moveTo(p.x, p.y) : tg.lineTo(p.x, p.y));
      tg.closePath();
      tg.fillPath();
      tg.lineStyle(2.4, 16760647, 0.92);
      for (let i = 0; i < targetPts.length; i++) {
        const a = targetPts[i];
        const b = targetPts[(i + 1) % targetPts.length];
        this.drawDashedLine(tg, a.x, a.y, b.x, b.y, 8, 5);
      }
      const targetCentroid = this.computeCentroid(targetPts);
      const labelFont = this.layout.isCompact ? "10px" : "11px";
      targetPts.forEach((p, i) => {
        tg.lineStyle(1.8, 16765818, 0.95);
        tg.strokeRect(p.x - 4, p.y - 4, 8, 8);
        const tx = slide.vertices[i].x * k;
        const ty = slide.vertices[i].y * k;
        const dir = this.outwardOffset(p, targetCentroid, this.layout.isCompact ? 15 : 19);
        const lx = import_phaser.default.Math.Clamp(p.x + dir.x, this.layout.planeLeft + 28, this.layout.planeRight - 28);
        const ly = import_phaser.default.Math.Clamp(p.y + dir.y, this.layout.planeTop + 10, this.layout.planeBottom - 10);
        const labelStr = i === 0 ? `${slide.labels[i]}'(${tx},${ty})` : `${slide.labels[i]}'`;
        const txt = this.add.text(lx, ly, labelStr, {
          fontFamily: "SpaceMono",
          fontSize: labelFont,
          fontStyle: "bold",
          color: "#ffd37a",
          backgroundColor: "rgba(20, 16, 10, 0.78)",
          padding: { x: 3, y: 1 }
        }).setOrigin(0.5, 0.5).setDepth(6);
        this.slideLabels.push(txt);
      });
      const sg = this.sourceGraphics;
      sg.fillStyle(5040383, 0.16);
      sg.beginPath();
      sourcePts.forEach((p, i) => i === 0 ? sg.moveTo(p.x, p.y) : sg.lineTo(p.x, p.y));
      sg.closePath();
      sg.fillPath();
      sg.lineStyle(2.4, 5040383, 0.98);
      sg.beginPath();
      sourcePts.forEach((p, i) => i === 0 ? sg.moveTo(p.x, p.y) : sg.lineTo(p.x, p.y));
      sg.closePath();
      sg.strokePath();
      const sourceCentroid = this.computeCentroid(sourcePts);
      sourcePts.forEach((p, i) => {
        sg.fillStyle(5040383, 1);
        sg.fillCircle(p.x, p.y, 4);
        sg.lineStyle(1.5, 726304, 1);
        sg.strokeCircle(p.x, p.y, 4);
        const vx = slide.vertices[i].x;
        const vy = slide.vertices[i].y;
        const dir = this.outwardOffset(p, sourceCentroid, this.layout.isCompact ? 15 : 19);
        const lx = import_phaser.default.Math.Clamp(p.x + dir.x, this.layout.planeLeft + 28, this.layout.planeRight - 28);
        const ly = import_phaser.default.Math.Clamp(p.y + dir.y, this.layout.planeTop + 10, this.layout.planeBottom - 10);
        const txt = this.add.text(lx, ly, `${slide.labels[i]}(${vx},${vy})`, {
          fontFamily: "SpaceMono",
          fontSize: labelFont,
          fontStyle: "bold",
          color: "#7ef0ff",
          backgroundColor: "rgba(10, 20, 30, 0.82)",
          padding: { x: 3, y: 1 }
        }).setOrigin(0.5, 0.5).setDepth(6);
        this.slideLabels.push(txt);
      });
    }
    drawAmbientTitleRays() {
      const g = this.rayGraphics;
      g.clear();
      const { originX, originY } = this.layout;
      const slide = this.currentSlide;
      const sweep = 0.5 + 0.5 * Math.sin(this.demoTime * 1.4);
      const liveK = import_phaser.default.Math.Linear(1, slide.targetK, sweep);
      const pts = slide.vertices.map((v) => this.gridToScreen(v.x * liveK, v.y * liveK));
      for (const p of pts) {
        g.lineStyle(6, 16760647, 0.08);
        g.lineBetween(originX, originY, p.x, p.y);
        g.lineStyle(1.5, 16765818, 0.42);
        g.lineBetween(originX, originY, p.x, p.y);
      }
      g.lineStyle(2, 16769412, 0.55);
      g.beginPath();
      pts.forEach((p, i) => i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y));
      g.closePath();
      g.strokePath();
    }
    drawProjectionRays(progress) {
      const g = this.rayGraphics;
      g.clear();
      this.clearProjLabels();
      const eased = 1 - Math.pow(1 - progress, 3);
      const selectedK = LENS_STOPS[this.selectedStopIdx];
      const currK = import_phaser.default.Math.Linear(1, selectedK, eased);
      const { originX, originY } = this.layout;
      const slide = this.currentSlide;
      const isMissed = this.phase === "missed";
      const rayColor = isMissed ? 16743270 : 16765818;
      const polyColor = isMissed ? 16747125 : 16773299;
      const sourcePts = slide.vertices.map((v) => this.gridToScreen(v.x, v.y));
      const projPts = slide.vertices.map((v) => this.gridToScreen(v.x * currK, v.y * currK));
      const finalPts = slide.vertices.map((v) => this.gridToScreen(v.x * selectedK, v.y * selectedK));
      for (let i = 0; i < projPts.length; i++) {
        const a = projPts[i];
        const b = projPts[(i + 1) % projPts.length];
        g.fillStyle(rayColor, isMissed ? 0.05 : 0.065);
        g.fillTriangle(originX, originY, a.x, a.y, b.x, b.y);
      }
      for (let i = 0; i < projPts.length; i++) {
        const sp = sourcePts[i];
        const p = projPts[i];
        const fp = finalPts[i];
        const farPt = Math.hypot(p.x - originX, p.y - originY) >= Math.hypot(sp.x - originX, sp.y - originY) ? p : sp;
        g.lineStyle(6, rayColor, 0.16);
        g.lineBetween(originX, originY, farPt.x, farPt.y);
        g.lineStyle(1.8, rayColor, 0.9);
        g.lineBetween(originX, originY, farPt.x, farPt.y);
        if (progress < 1) {
          g.lineStyle(1, rayColor, 0.25);
          g.lineBetween(p.x, p.y, fp.x, fp.y);
        }
      }
      g.fillStyle(polyColor, this.phase === "aligned" ? 0.22 : 0.12);
      g.beginPath();
      projPts.forEach((p, i) => i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y));
      g.closePath();
      g.fillPath();
      g.lineStyle(this.phase === "aligned" ? 3.2 : 2.5, polyColor, 0.98);
      g.beginPath();
      projPts.forEach((p, i) => i === 0 ? g.moveTo(p.x, p.y) : g.lineTo(p.x, p.y));
      g.closePath();
      g.strokePath();
      projPts.forEach((p, i) => {
        g.fillStyle(polyColor, 1);
        g.fillCircle(p.x, p.y, 4.5);
        if (i === 0) {
          const vx = slide.vertices[0].x;
          const vy = slide.vertices[0].y;
          const px = Number((vx * currK).toFixed(1));
          const py = Number((vy * currK).toFixed(1));
          const tag = `${slide.labels[0]}(${vx},${vy}) \xD7 ${formatScaleFactor(selectedK)} \u2192 (${px},${py})`;
          const lbl = this.add.text(p.x, p.y - 20, tag, {
            fontFamily: "SpaceMono",
            fontSize: this.layout.isCompact ? "10px" : "11px",
            fontStyle: "bold",
            color: isMissed ? "#ffd2c8" : "#fff4cc",
            backgroundColor: isMissed ? "rgba(62, 18, 14, 0.9)" : "rgba(28, 22, 10, 0.9)",
            padding: { x: 5, y: 2 }
          }).setOrigin(0.5, 0.5).setDepth(9);
          this.projLabels.push(lbl);
        }
      });
      if (isMissed) {
        const lx = this.lensSprite.x;
        const ly = this.lensSprite.y;
        g.lineStyle(2, 16751493, 0.85);
        for (let a = 0; a < 6; a++) {
          const ang = a / 6 * Math.PI * 2 + 0.35;
          g.lineBetween(lx + Math.cos(ang) * 8, ly + Math.sin(ang) * 8, lx + Math.cos(ang) * 28, ly + Math.sin(ang) * 28);
        }
      }
    }
    redrawRail() {
      const g = this.railGraphics;
      g.clear();
      const { width, height, bottomReserve, railY, railLeft, railRight, stopPositions, fireBtnRect, isCompact } = this.layout;
      const panelTop = height - bottomReserve + 4;
      const panelH = bottomReserve - 10;
      const panelW = Math.min(width - (isCompact ? 16 : 36), 990);
      const panelLeft = Math.round((width - panelW) / 2);
      g.fillStyle(2364944, 0.94);
      g.fillRoundedRect(panelLeft, panelTop, panelW, panelH, 10);
      g.lineStyle(2, 10252842, 0.92);
      g.strokeRoundedRect(panelLeft, panelTop, panelW, panelH, 10);
      g.fillStyle(8149020, 0.95);
      g.fillRoundedRect(railLeft - 14, railY - 7, railRight - railLeft + 28, 4, 2);
      g.fillStyle(14263361, 0.95);
      g.fillRoundedRect(railLeft - 14, railY + 3, railRight - railLeft + 28, 4, 2);
      const divX = Math.round((stopPositions[2] + stopPositions[3]) / 2);
      g.lineStyle(1.5, 9069604, 0.75);
      g.lineBetween(divX, panelTop + 8, divX, panelTop + panelH - 8);
      const headerY = panelTop + (isCompact ? 12 : 16);
      this.railHeaderLeft.setPosition(Math.round((stopPositions[0] + stopPositions[2]) / 2), headerY).setFontSize(isCompact ? "9px" : "11px");
      this.railHeaderRight.setPosition(Math.round((stopPositions[3] + stopPositions[7]) / 2), headerY).setFontSize(isCompact ? "9px" : "11px");
      const stopLabelY = railY + (isCompact ? 22 : 29);
      for (let i = 0; i < LENS_STOPS.length; i++) {
        const sx = stopPositions[i];
        const isSelected = i === this.selectedStopIdx;
        g.fillStyle(isSelected ? 16765818 : 3877917, 1);
        g.fillCircle(sx, railY, isSelected ? 7 : 5);
        g.lineStyle(1.5, isSelected ? 16774614 : 11897144, 1);
        g.strokeCircle(sx, railY, isSelected ? 7 : 5);
        const txt = this.railStopTexts[i];
        txt.setPosition(sx, stopLabelY).setFontSize(isCompact ? "11px" : "13px").setColor(isSelected ? "#ffd37a" : "#c9bca3");
      }
      const k = LENS_STOPS[this.selectedStopIdx];
      const modeLabel = k < 1 ? "SHRINK" : "ENLARGE";
      const frac = formatScaleFraction(k);
      const kDisplay = frac !== String(k) ? `${formatScaleFactor(k)} (${frac})` : formatScaleFactor(k);
      this.formulaText.setText(`LENS k = ${kDisplay}  \u2022  ${modeLabel}  \u2022  (x, y) \u2192 (${formatScaleFactor(k)}x, ${formatScaleFactor(k)}y)`).setPosition(Math.round((railLeft + railRight) / 2), panelTop - (isCompact ? 11 : 13)).setFontSize(isCompact ? "10px" : "12px").setColor(k < 1 ? "#7ef0ff" : "#ffd37a");
      const fb = fireBtnRect;
      g.fillStyle(14261302, 1);
      g.fillRoundedRect(fb.x, fb.y, fb.w, fb.h, 9);
      g.fillStyle(16106851, 0.35);
      g.fillRoundedRect(fb.x + 2, fb.y + 2, fb.w - 4, fb.h * 0.45, 7);
      g.lineStyle(2, 16770728, 1);
      g.strokeRoundedRect(fb.x, fb.y, fb.w, fb.h, 9);
      this.fireBtnText.setPosition(fb.x + fb.w / 2, fb.y + fb.h / 2).setFontSize(isCompact ? "12px" : "14px");
    }
    drawFeedbackOverlay() {
      const g = this.feedbackGraphics;
      g.clear();
      const cx = this.layout.width / 2;
      const cy = this.layout.planeTop + (this.layout.isCompact ? 34 : 42);
      const bannerW = Math.min(this.layout.width - 36, 540);
      const bannerH = this.layout.isCompact ? 50 : 62;
      const borderCol = this.phase === "aligned" ? 16765818 : 16743270;
      g.fillStyle(1250845, 0.92);
      g.fillRoundedRect(cx - bannerW / 2, cy - bannerH / 2, bannerW, bannerH, 10);
      g.lineStyle(2, borderCol, 0.95);
      g.strokeRoundedRect(cx - bannerW / 2, cy - bannerH / 2, bannerW, bannerH, 10);
      this.feedbackTitleText.setText(this.lastFeedbackTitle).setColor(this.lastFeedbackColor).setFontSize(this.layout.isCompact ? "17px" : "22px").setPosition(cx, cy - (this.layout.isCompact ? 9 : 11)).setVisible(true);
      this.feedbackSubText.setText(this.lastFeedbackSub).setFontSize(this.layout.isCompact ? "10px" : "12px").setPosition(cx, cy + (this.layout.isCompact ? 11 : 14)).setVisible(true);
    }
    hideFeedbackOverlay() {
      this.feedbackGraphics.clear();
      this.feedbackTitleText.setVisible(false);
      this.feedbackSubText.setVisible(false);
    }
    clearProjLabels() {
      for (const lbl of this.projLabels) lbl.destroy();
      this.projLabels = [];
    }
    computeCentroid(pts) {
      const n = pts.length || 1;
      let sx = 0;
      let sy = 0;
      for (const p of pts) {
        sx += p.x;
        sy += p.y;
      }
      return { x: sx / n, y: sy / n };
    }
    outwardOffset(pt, centroid, dist) {
      const dx = pt.x - centroid.x;
      const dy = pt.y - centroid.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len * dist, y: dy / len * dist };
    }
    drawDashedLine(g, x1, y1, x2, y2, dashLen, gapLen) {
      const total = Math.hypot(x2 - x1, y2 - y1);
      if (total < 1) return;
      const ux = (x2 - x1) / total;
      const uy = (y2 - y1) / total;
      let pos = 0;
      while (pos < total) {
        const end = Math.min(total, pos + dashLen);
        g.lineBetween(x1 + ux * pos, y1 + uy * pos, x1 + ux * end, y1 + uy * end);
        pos += dashLen + gapLen;
      }
    }
  };

  // src/main.ts
  var SAVE_KEY = "dilation_projector_lab_v1";
  async function bootstrap() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const audio = new LabAudio();
    void audio.preload();
    const saved = await loadState(SAVE_KEY, { highScore: 0 });
    let highScore = saved?.highScore ?? 0;
    const hudBar = document.getElementById("hud-bar");
    const hudScore = document.getElementById("hud-score");
    const hudStreak = document.getElementById("hud-streak");
    const hudSlide = document.getElementById("hud-slide");
    const hudTimer = document.getElementById("hud-timer");
    const muteBtn = document.getElementById("mute-btn");
    const titleModal = document.getElementById("title-modal");
    const startBtn = document.getElementById("start-btn");
    const titleHint = document.getElementById("title-controls-hint");
    const gameoverModal = document.getElementById("gameover-modal");
    const restartBtn = document.getElementById("restart-btn");
    const sumScore = document.getElementById("sum-score");
    const sumAlignments = document.getElementById("sum-alignments");
    const sumAccuracy = document.getElementById("sum-accuracy");
    const sumBest = document.getElementById("sum-best");
    const gameoverNote = document.getElementById("gameover-note");
    if (window.matchMedia?.("(pointer: coarse)").matches) {
      titleHint.textContent = "Tap or drag the brass lens rail to pick k \u2022 Tap FIRE RAYS to project";
    }
    const syncMuteLabel = () => {
      muteBtn.textContent = audio.isMuted() ? "SFX OFF" : "SFX ON";
    };
    syncMuteLabel();
    const updateHud = (snap) => {
      hudScore.textContent = String(snap.score);
      hudStreak.textContent = `${snap.streak}\xD7`;
      hudSlide.textContent = `${snap.slideIndex} \xB7 T${snap.tier}`;
      const sec = Math.max(0, Math.ceil(snap.timeLeft));
      hudTimer.textContent = `${sec}s`;
      hudTimer.classList.toggle("danger", sec <= 15);
      if (window.game) {
        window.game.state = snap;
      }
    };
    const showGameOver = (snap) => {
      hudBar.classList.add("hidden");
      gameoverModal.classList.remove("hidden");
      if (snap.score > highScore) {
        highScore = snap.score;
        void saveState(SAVE_KEY, { highScore });
      }
      labScene.setHighScore(highScore);
      const acc = snap.attempts > 0 ? Math.round(snap.alignments / snap.attempts * 100) : 0;
      sumScore.textContent = String(snap.score);
      sumAlignments.textContent = String(snap.alignments);
      sumAccuracy.textContent = `${acc}%`;
      sumBest.textContent = String(highScore);
      if (snap.alignments >= 8) {
        gameoverNote.textContent = "Master Projectionist! Precision dilations across all slide tiers.";
      } else if (snap.alignments >= 4) {
        gameoverNote.textContent = "Great optical calibration! Your origin rays locked cleanly onto target frames.";
      } else {
        gameoverNote.textContent = "Keep practicing (x, y) \u2192 (k\xB7x, k\xB7y) to lock onto every similar figure.";
      }
    };
    const labScene = new LabScene();
    labScene.configure(
      audio,
      {
        onReady: () => {
          startBtn.disabled = false;
        },
        onStateChange: updateHud,
        onGameOver: showGameOver
      },
      highScore
    );
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#14171c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [labScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      labScene.setPaused(true);
    });
    game.canvas?.addEventListener("webglcontextrestored", () => {
      labScene.setPaused(false);
    });
    const beginSession = () => {
      titleModal.classList.add("hidden");
      gameoverModal.classList.add("hidden");
      hudBar.classList.remove("hidden");
      labScene.startGame();
    };
    startBtn.addEventListener("click", beginSession);
    restartBtn.addEventListener("click", beginSession);
    muteBtn.addEventListener("click", () => {
      audio.unlockAndStartBgm();
      audio.toggleMute();
      syncMuteLabel();
    });
    window.addEventListener("keydown", (e) => {
      if (e.code === "KeyM") {
        audio.toggleMute();
        syncMuteLabel();
      }
    });
    window.game = {
      state: labScene.getSnapshot(),
      sim: (seconds) => {
        labScene.sim(seconds);
        if (window.game) {
          window.game.state = labScene.getSnapshot();
        }
      },
      pause: () => labScene.setPaused(true),
      resume: () => labScene.setPaused(false),
      start: beginSession,
      selectK: (k) => labScene.selectScaleFactor(k),
      fire: () => labScene.fireProjector()
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTNQZEFmNy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvdHlwZXMudHMiLCAiLi4vc3JjL3B1enpsZXMudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IExhYkF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBMYWJTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0xhYlNjZW5lJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcblxuaW50ZXJmYWNlIFNhdmVkU3RhdHMge1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbn1cblxuY29uc3QgU0FWRV9LRVkgPSAnZGlsYXRpb25fcHJvamVjdG9yX2xhYl92MSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgQGZvbnQtZmFjZSBmb250cyBhcmUgcmVhZHkgYmVmb3JlIENhbnZhcy9QaGFzZXIgZHJhd3MgdGV4dFxuICB0cnkge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICB9IGNhdGNoIHtcbiAgICAvLyBDb250aW51ZSBpZiBmb250IGxvYWRpbmcgQVBJIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBMYWJBdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlZFN0YXRzPihTQVZFX0tFWSwgeyBoaWdoU2NvcmU6IDAgfSk7XG4gIGxldCBoaWdoU2NvcmUgPSBzYXZlZD8uaGlnaFNjb3JlID8/IDA7XG5cbiAgLy8gRE9NIGVsZW1lbnRzXG4gIGNvbnN0IGh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykhO1xuICBjb25zdCBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIGNvbnN0IGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICBjb25zdCBodWRTbGlkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2xpZGUnKSE7XG4gIGNvbnN0IGh1ZFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpITtcbiAgY29uc3QgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpITtcblxuICBjb25zdCB0aXRsZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW1vZGFsJykhO1xuICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgdGl0bGVIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzLWhpbnQnKSE7XG5cbiAgY29uc3QgZ2FtZW92ZXJNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1tb2RhbCcpITtcbiAgY29uc3QgcmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBzdW1TY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc2NvcmUnKSE7XG4gIGNvbnN0IHN1bUFsaWdubWVudHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtLWFsaWdubWVudHMnKSE7XG4gIGNvbnN0IHN1bUFjY3VyYWN5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1hY2N1cmFjeScpITtcbiAgY29uc3Qgc3VtQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tYmVzdCcpITtcbiAgY29uc3QgZ2FtZW92ZXJOb3RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW5vdGUnKSE7XG5cbiAgLy8gRGV2aWNlLWF3YXJlIGNvbnRyb2wgcHJvbXB0XG4gIGlmICh3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXMpIHtcbiAgICB0aXRsZUhpbnQudGV4dENvbnRlbnQgPSAnVGFwIG9yIGRyYWcgdGhlIGJyYXNzIGxlbnMgcmFpbCB0byBwaWNrIGsgXHUyMDIyIFRhcCBGSVJFIFJBWVMgdG8gcHJvamVjdCc7XG4gIH1cblxuICBjb25zdCBzeW5jTXV0ZUxhYmVsID0gKCk6IHZvaWQgPT4ge1xuICAgIG11dGVCdG4udGV4dENvbnRlbnQgPSBhdWRpby5pc011dGVkKCkgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgfTtcbiAgc3luY011dGVMYWJlbCgpO1xuXG4gIGNvbnN0IHVwZGF0ZUh1ZCA9IChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCk6IHZvaWQgPT4ge1xuICAgIGh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHNuYXAuc2NvcmUpO1xuICAgIGh1ZFN0cmVhay50ZXh0Q29udGVudCA9IGAke3NuYXAuc3RyZWFrfVx1MDBEN2A7XG4gICAgaHVkU2xpZGUudGV4dENvbnRlbnQgPSBgJHtzbmFwLnNsaWRlSW5kZXh9IFx1MDBCNyBUJHtzbmFwLnRpZXJ9YDtcbiAgICBjb25zdCBzZWMgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwoc25hcC50aW1lTGVmdCkpO1xuICAgIGh1ZFRpbWVyLnRleHRDb250ZW50ID0gYCR7c2VjfXNgO1xuICAgIGh1ZFRpbWVyLmNsYXNzTGlzdC50b2dnbGUoJ2RhbmdlcicsIHNlYyA8PSAxNSk7XG5cbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gc25hcDtcbiAgICB9XG4gIH07XG5cbiAgY29uc3Qgc2hvd0dhbWVPdmVyID0gKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCA9PiB7XG4gICAgaHVkQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGdhbWVvdmVyTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAoc25hcC5zY29yZSA+IGhpZ2hTY29yZSkge1xuICAgICAgaGlnaFNjb3JlID0gc25hcC5zY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlPFNhdmVkU3RhdHM+KFNBVkVfS0VZLCB7IGhpZ2hTY29yZSB9KTtcbiAgICB9XG4gICAgbGFiU2NlbmUuc2V0SGlnaFNjb3JlKGhpZ2hTY29yZSk7XG5cbiAgICBjb25zdCBhY2MgPSBzbmFwLmF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHNuYXAuYWxpZ25tZW50cyAvIHNuYXAuYXR0ZW1wdHMpICogMTAwKSA6IDA7XG4gICAgc3VtU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc25hcC5zY29yZSk7XG4gICAgc3VtQWxpZ25tZW50cy50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLmFsaWdubWVudHMpO1xuICAgIHN1bUFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHN1bUJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoaGlnaFNjb3JlKTtcblxuICAgIGlmIChzbmFwLmFsaWdubWVudHMgPj0gOCkge1xuICAgICAgZ2FtZW92ZXJOb3RlLnRleHRDb250ZW50ID0gJ01hc3RlciBQcm9qZWN0aW9uaXN0ISBQcmVjaXNpb24gZGlsYXRpb25zIGFjcm9zcyBhbGwgc2xpZGUgdGllcnMuJztcbiAgICB9IGVsc2UgaWYgKHNuYXAuYWxpZ25tZW50cyA+PSA0KSB7XG4gICAgICBnYW1lb3Zlck5vdGUudGV4dENvbnRlbnQgPSAnR3JlYXQgb3B0aWNhbCBjYWxpYnJhdGlvbiEgWW91ciBvcmlnaW4gcmF5cyBsb2NrZWQgY2xlYW5seSBvbnRvIHRhcmdldCBmcmFtZXMuJztcbiAgICB9IGVsc2Uge1xuICAgICAgZ2FtZW92ZXJOb3RlLnRleHRDb250ZW50ID0gJ0tlZXAgcHJhY3RpY2luZyAoeCwgeSkgXHUyMTkyIChrXHUwMEI3eCwga1x1MDBCN3kpIHRvIGxvY2sgb250byBldmVyeSBzaW1pbGFyIGZpZ3VyZS4nO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBsYWJTY2VuZSA9IG5ldyBMYWJTY2VuZSgpO1xuICBsYWJTY2VuZS5jb25maWd1cmUoXG4gICAgYXVkaW8sXG4gICAge1xuICAgICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgICBzdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIG9uU3RhdGVDaGFuZ2U6IHVwZGF0ZUh1ZCxcbiAgICAgIG9uR2FtZU92ZXI6IHNob3dHYW1lT3ZlcixcbiAgICB9LFxuICAgIGhpZ2hTY29yZVxuICApO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTQxNzFjJyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2xhYlNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgbGFiU2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICB9KTtcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dHJlc3RvcmVkJywgKCkgPT4ge1xuICAgIGxhYlNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gIH0pO1xuXG4gIGNvbnN0IGJlZ2luU2Vzc2lvbiA9ICgpOiB2b2lkID0+IHtcbiAgICB0aXRsZU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGdhbWVvdmVyTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGxhYlNjZW5lLnN0YXJ0R2FtZSgpO1xuICB9O1xuXG4gIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYmVnaW5TZXNzaW9uKTtcbiAgcmVzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIGJlZ2luU2Vzc2lvbik7XG5cbiAgbXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBhdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICBzeW5jTXV0ZUxhYmVsKCk7XG4gIH0pO1xuXG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICBpZiAoZS5jb2RlID09PSAnS2V5TScpIHtcbiAgICAgIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHN5bmNNdXRlTGFiZWwoKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgdGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgc3RhdGU6IGxhYlNjZW5lLmdldFNuYXBzaG90KCksXG4gICAgc2ltOiAoc2Vjb25kczogbnVtYmVyKSA9PiB7XG4gICAgICBsYWJTY2VuZS5zaW0oc2Vjb25kcyk7XG4gICAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBsYWJTY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2U6ICgpID0+IGxhYlNjZW5lLnNldFBhdXNlZCh0cnVlKSxcbiAgICByZXN1bWU6ICgpID0+IGxhYlNjZW5lLnNldFBhdXNlZChmYWxzZSksXG4gICAgc3RhcnQ6IGJlZ2luU2Vzc2lvbixcbiAgICBzZWxlY3RLOiAoazogbnVtYmVyKSA9PiBsYWJTY2VuZS5zZWxlY3RTY2FsZUZhY3RvcihrKSxcbiAgICBmaXJlOiAoKSA9PiBsYWJTY2VuZS5maXJlUHJvamVjdG9yKCksXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdkaWxhdGlvbl9sYWJfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2JnbS5tcDMnLFxuICAgICAgICBsZW5zX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9sZW5zX2NsaWNrLndhdicsXG4gICAgICAgIGZpcmU6ICdhc3NldHMvYXVkaW8vc2Z4X2ZpcmUud2F2JyxcbiAgICAgICAgYWxpZ246ICdhc3NldHMvYXVkaW8vc2Z4X2FsaWduLndhdicsXG4gICAgICAgIGNyYWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jcmFjay53YXYnLFxuICAgICAgICB1cGdyYWRlOiAnYXNzZXRzL2F1ZGlvL3NmeF91cGdyYWRlLndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBvciBhdWRpby1yZXN0cmljdGVkIGNvbnRleHRzXG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1dG9wbGF5IGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5TGVuc0NsaWNrKHJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnbGVuc19jbGljaycsIHsgdm9sdW1lOiAwLjY1LCByYXRlLCBqaXR0ZXI6IDAuMDQsIG1pbkdhcE1zOiAzNSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RmlyZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnZmlyZScsIHsgdm9sdW1lOiAwLjc4LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFsaWduKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdhbGlnbicsIHsgdm9sdW1lOiAwLjg1LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUNyYWNrKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdjcmFjaycsIHsgdm9sdW1lOiAwLjg1LCByYXRlOiAxLjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVwZ3JhZGUoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ3VwZ3JhZGUnLCB7IHZvbHVtZTogMC44MiwgcmF0ZTogMS4wIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgTEVOU19TVE9QUyxcbiAgdHlwZSBHYW1lU2NyZWVuLFxuICB0eXBlIEdhbWVTdGF0ZVNuYXBzaG90LFxuICB0eXBlIFBvaW50LFxuICB0eXBlIFBvbHlnb25TbGlkZSxcbiAgdHlwZSBQcm9qZWN0aW9uUGhhc2UsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIEdSSURfSEFMRl9YLFxuICBHUklEX0hBTEZfWSxcbiAgZm9ybWF0U2NhbGVGYWN0b3IsXG4gIGZvcm1hdFNjYWxlRnJhY3Rpb24sXG4gIHBpY2tOZXh0U2xpZGUsXG4gIHRpZXJGb3JBbGlnbm1lbnRDb3VudCxcbn0gZnJvbSAnLi4vcHV6emxlcyc7XG5pbXBvcnQgdHlwZSB7IExhYkF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8nO1xuXG5jb25zdCBST1VORF9EVVJBVElPTl9TRUNPTkRTID0gOTA7XG5jb25zdCBNSVNTX1RJTUVfUEVOQUxUWSA9IDU7XG5cbmV4cG9ydCBpbnRlcmZhY2UgTGFiQ2FsbGJhY2tzIHtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbiAgb25TdGF0ZUNoYW5nZTogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbiAgb25HYW1lT3ZlcjogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIExheW91dE1ldHJpY3Mge1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgaXNDb21wYWN0OiBib29sZWFuO1xuICB0b3BSZXNlcnZlOiBudW1iZXI7XG4gIGJvdHRvbVJlc2VydmU6IG51bWJlcjtcbiAgb3JpZ2luWDogbnVtYmVyO1xuICBvcmlnaW5ZOiBudW1iZXI7XG4gIGNlbGxTaXplOiBudW1iZXI7XG4gIHBsYW5lTGVmdDogbnVtYmVyO1xuICBwbGFuZVJpZ2h0OiBudW1iZXI7XG4gIHBsYW5lVG9wOiBudW1iZXI7XG4gIHBsYW5lQm90dG9tOiBudW1iZXI7XG4gIHJhaWxZOiBudW1iZXI7XG4gIHJhaWxMZWZ0OiBudW1iZXI7XG4gIHJhaWxSaWdodDogbnVtYmVyO1xuICBzdG9wUG9zaXRpb25zOiBudW1iZXJbXTtcbiAgZmlyZUJ0blJlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG59XG5cbmV4cG9ydCBjbGFzcyBMYWJTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYXVkaW8hOiBMYWJBdWRpbztcbiAgcHJpdmF0ZSBjYWxsYmFja3MhOiBMYWJDYWxsYmFja3M7XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgdGltZUxlZnQgPSBST1VORF9EVVJBVElPTl9TRUNPTkRTO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgYWxpZ25tZW50cyA9IDA7XG4gIHByaXZhdGUgYXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIGNyYWNrcyA9IDA7XG4gIHByaXZhdGUgc2xpZGVJbmRleCA9IDE7XG4gIHByaXZhdGUgdGllciA9IDE7XG4gIHByaXZhdGUgc2VsZWN0ZWRTdG9wSWR4ID0gNDsgLy8gZGVmYXVsdCBrID0gMlxuICBwcml2YXRlIHBoYXNlOiBQcm9qZWN0aW9uUGhhc2UgPSAnaWRsZSc7XG4gIHByaXZhdGUgcHJvalByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBwaGFzZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBkZW1vVGltZSA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcmVjZW50U2xpZGVJZHM6IHN0cmluZ1tdID0gW107XG4gIHByaXZhdGUgY3VycmVudFNsaWRlOiBQb2x5Z29uU2xpZGUgPSBwaWNrTmV4dFNsaWRlKDEsIFtdKTtcbiAgcHJpdmF0ZSBsYXN0RmVlZGJhY2tUaXRsZSA9ICcnO1xuICBwcml2YXRlIGxhc3RGZWVkYmFja1N1YiA9ICcnO1xuICBwcml2YXRlIGxhc3RGZWVkYmFja0NvbG9yID0gJyNmZmQzN2EnO1xuICBwcml2YXRlIHVwZ3JhZGVkVGhpc1NsaWRlID0gZmFsc2U7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmFja2Ryb3AhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ3JpZEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRhcmdldEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHNvdXJjZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJheUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHJhaWxHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmZWVkYmFja0dyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIHByaXZhdGUgYXBlcnR1cmVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGVuc1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsZW5zRGlzcGxheVggPSAwO1xuXG4gIHByaXZhdGUgYXhpc0xhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHNsaWRlTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgcHJvakxhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHJhaWxTdG9wVGV4dHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSByYWlsSGVhZGVyTGVmdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJhaWxIZWFkZXJSaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZvcm11bGFUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2xpZGVUaXRsZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBmaXJlQnRuVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZlZWRiYWNrVGl0bGVUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZmVlZGJhY2tTdWJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgcHJpdmF0ZSBsYXlvdXQhOiBMYXlvdXRNZXRyaWNzO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdSYWlsID0gZmFsc2U7XG4gIHByaXZhdGUgZ2FtZXBhZENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBnYW1lcGFkRmlyZVdhc0Rvd24gPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignTGFiU2NlbmUnKTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoYXVkaW86IExhYkF1ZGlvLCBjYWxsYmFja3M6IExhYkNhbGxiYWNrcywgaW5pdGlhbEhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuY2FsbGJhY2tzID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuaGlnaFNjb3JlID0gaW5pdGlhbEhpZ2hTY29yZTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRIaWdoU2NvcmUoc2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHNjb3JlKTtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2JhY2tkcm9wJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwcm9qZWN0b3JfYXBlcnR1cmUnLCAnYXNzZXRzL3Nwcml0ZXMvcHJvamVjdG9yX2FwZXJ0dXJlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGVuc19jYXJyaWFnZScsICdhc3NldHMvc3ByaXRlcy9sZW5zX2NhcnJpYWdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGVuc19jYXJyaWFnZV9jcmFja2VkJywgJ2Fzc2V0cy9zcHJpdGVzL2xlbnNfY2FycmlhZ2VfY3JhY2tlZC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBmbGFncyBjbGVhbmx5XG4gICAgdGhpcy5pc0RyYWdnaW5nUmFpbCA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5kZW1vVGltZSA9IDA7XG5cbiAgICAvLyBMYXllciAwOiBCYWNrZHJvcFxuICAgIHRoaXMuYmFja2Ryb3AgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGFiX2JhY2tkcm9wJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIEdyYXBoaWNzIGxheWVyc1xuICAgIHRoaXMuZ3JpZEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnRhcmdldEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLnNvdXJjZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICB0aGlzLnJheUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcbiAgICB0aGlzLnJhaWxHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMuZmVlZGJhY2tHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTQpO1xuXG4gICAgLy8gU3ByaXRlc1xuICAgIHRoaXMuYXBlcnR1cmVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAncHJvamVjdG9yX2FwZXJ0dXJlJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmxlbnNTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGVuc19jYXJyaWFnZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTIpO1xuXG4gICAgLy8gUGVyc2lzdGVudCBVSSB0ZXh0cyBvbiBjYW52YXNcbiAgICB0aGlzLnJhaWxIZWFkZXJMZWZ0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTSFJJTksgKDAgPCBrIDwgMSknLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOGVjYWU2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDExKTtcblxuICAgIHRoaXMucmFpbEhlYWRlclJpZ2h0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdFTkxBUkdFIChrID4gMSknLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZkMzdhJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDExKTtcblxuICAgIHRoaXMuZm9ybXVsYVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmNWViZDYnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTYxYjIzJyxcbiAgICAgICAgcGFkZGluZzogeyB4OiA4LCB5OiAzIH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMyk7XG5cbiAgICB0aGlzLnNsaWRlVGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZDlhNDQxJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxOCwgMjIsIDI5LCAwLjg1KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMyB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5maXJlQnRuVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnRklSRVxcblJBWVMnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMTYxMDA3JyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTMpO1xuXG4gICAgdGhpcy5mZWVkYmFja1RpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BlY3RyYWwnLFxuICAgICAgICBmb250U2l6ZTogJzI2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZkMzdhJyxcbiAgICAgICAgc3Ryb2tlOiAnIzExMGQwOCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDE1KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5mZWVkYmFja1N1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmNWViZDYnLFxuICAgICAgICBzdHJva2U6ICcjMTEwZDA4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTUpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBSYWlsIHN0b3AgbGFiZWxzXG4gICAgdGhpcy5yYWlsU3RvcFRleHRzID0gTEVOU19TVE9QUy5tYXAoKGspID0+XG4gICAgICB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBmb3JtYXRTY2FsZUZhY3RvcihrKSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZjVlYmQ2JyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDExKVxuICAgICk7XG5cbiAgICAvLyBQb2ludGVyIGlucHV0IGZvciBicmFzcyBsZW5zIHJhaWwgJiBmaXJlIGJ1dHRvblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93biwgdGhpcyk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlLCB0aGlzKTtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCB0aGlzLmhhbmRsZVBvaW50ZXJVcCwgdGhpcyk7XG5cbiAgICAvLyBLZXlib2FyZCBpbnB1dFxuICAgIHRoaXMuaW5wdXQua2V5Ym9hcmQ/Lm9uKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duLCB0aGlzKTtcblxuICAgIC8vIFJlc2l6ZSBsaXN0ZW5lciB3aXRoIGNsZWFuIHNodXRkb3duIHRlYXJkb3duXG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQub2ZmKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24sIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5vZmYoJ3BvaW50ZXJtb3ZlJywgdGhpcy5oYW5kbGVQb2ludGVyTW92ZSwgdGhpcyk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXAsIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub2ZmKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIC8vIEluaXRpYWwgbGF5b3V0ICYgcmVuZGVyXG4gICAgdGhpcy5yZWJ1aWxkTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLmxlbnNEaXNwbGF5WCA9IHRoaXMubGF5b3V0LnN0b3BQb3NpdGlvbnNbdGhpcy5zZWxlY3RlZFN0b3BJZHhdO1xuICAgIHRoaXMubGVuc1Nwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmxlbnNEaXNwbGF5WCwgdGhpcy5sYXlvdXQucmFpbFkpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25TdGF0ZUNoYW5nZSh0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblJlYWR5KCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy50aW1lTGVmdCA9IFJPVU5EX0RVUkFUSU9OX1NFQ09ORFM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5hbGlnbm1lbnRzID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmNyYWNrcyA9IDA7XG4gICAgdGhpcy5zbGlkZUluZGV4ID0gMTtcbiAgICB0aGlzLnRpZXIgPSAxO1xuICAgIHRoaXMucGhhc2UgPSAnaWRsZSc7XG4gICAgdGhpcy5wcm9qUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMucGhhc2VUaW1lciA9IDA7XG4gICAgdGhpcy5yZWNlbnRTbGlkZUlkcyA9IFtdO1xuICAgIHRoaXMudXBncmFkZWRUaGlzU2xpZGUgPSBmYWxzZTtcbiAgICB0aGlzLmxlbnNTcHJpdGUuc2V0VGV4dHVyZSgnbGVuc19jYXJyaWFnZScpO1xuXG4gICAgdGhpcy5sb2FkTmV4dFNsaWRlKHRydWUpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwdWJsaWMgc2VsZWN0U2NhbGVGYWN0b3IoazogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaWR4ID0gTEVOU19TVE9QUy5maW5kSW5kZXgoKHN0b3ApID0+IE1hdGguYWJzKHN0b3AgLSBrKSA8IDFlLTYpO1xuICAgIGlmIChpZHggPj0gMCkge1xuICAgICAgdGhpcy5zZWxlY3RTdG9wSW5kZXgoaWR4LCB0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZmlyZVByb2plY3RvcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWxpZ25lZCcpIHtcbiAgICAgIC8vIEFsbG93IHF1aWNrLXNraXAgdG8gbmV4dCBzbGlkZVxuICAgICAgdGhpcy5waGFzZVRpbWVyID0gMDtcbiAgICAgIHRoaXMuYWR2YW5jZUFmdGVyQWxpZ25tZW50KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnaWRsZScpIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheUZpcmUoKTtcbiAgICB0aGlzLmF0dGVtcHRzICs9IDE7XG4gICAgdGhpcy5waGFzZSA9ICdwcm9qZWN0aW5nJztcbiAgICB0aGlzLnByb2pQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5sZW5zU3ByaXRlLnNldFRleHR1cmUoJ2xlbnNfY2FycmlhZ2UnKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8ub25TdGF0ZUNoYW5nZSh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwID0gMSAvIDYwO1xuICAgIGxldCByZW1haW5pbmcgPSBNYXRoLm1heCgwLCBzZWNvbmRzKTtcbiAgICB3aGlsZSAocmVtYWluaW5nID4gMWUtNSkge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW1haW5pbmcpO1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBrID0gTEVOU19TVE9QU1t0aGlzLnNlbGVjdGVkU3RvcElkeF07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgwLCBNYXRoLmNlaWwodGhpcy50aW1lTGVmdCkpLFxuICAgICAgdGltZUxlZnQ6IE51bWJlcih0aGlzLnRpbWVMZWZ0LnRvRml4ZWQoMikpLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIGFsaWdubWVudHM6IHRoaXMuYWxpZ25tZW50cyxcbiAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzLFxuICAgICAgY3JhY2tzOiB0aGlzLmNyYWNrcyxcbiAgICAgIHNsaWRlSW5kZXg6IHRoaXMuc2xpZGVJbmRleCxcbiAgICAgIHRpZXI6IHRoaXMudGllcixcbiAgICAgIHNlbGVjdGVkSzogayxcbiAgICAgIHRhcmdldEs6IHRoaXMuY3VycmVudFNsaWRlLnRhcmdldEssXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmxlbnNEaXNwbGF5WCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5sYXlvdXQ/LnJhaWxZID8/IDApLFxuICAgICAgICBrLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kZW1vVGltZSArPSBkdDtcblxuICAgIC8vIFNtb290aGx5IGdsaWRlIGxlbnMgY2FycmlhZ2UgdG93YXJkIHRhcmdldCBzdG9wIFhcbiAgICBjb25zdCB0YXJnZXRYID0gdGhpcy5sYXlvdXQuc3RvcFBvc2l0aW9uc1t0aGlzLnNlbGVjdGVkU3RvcElkeF07XG4gICAgdGhpcy5sZW5zRGlzcGxheVggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5sZW5zRGlzcGxheVgsIHRhcmdldFgsIE1hdGgubWluKDEsIGR0ICogMTYpKTtcbiAgICB0aGlzLmxlbnNTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5sZW5zRGlzcGxheVgsIHRoaXMubGF5b3V0LnJhaWxZKTtcblxuICAgIC8vIFN1YnRsZSBhcGVydHVyZSBnbG93IGJyZWF0aGluZ1xuICAgIGNvbnN0IHB1bHNlID0gdGhpcy5waGFzZSA9PT0gJ3Byb2plY3RpbmcnID8gMS4xMiArIE1hdGguc2luKHRoaXMuZGVtb1RpbWUgKiAyMikgKiAwLjA2IDogMSArIE1hdGguc2luKHRoaXMuZGVtb1RpbWUgKiAyLjQpICogMC4wMztcbiAgICBjb25zdCBiYXNlQXBTY2FsZSA9IE1hdGgubWluKDUwLCBNYXRoLm1heCgyOCwgdGhpcy5sYXlvdXQuY2VsbFNpemUgKiAxLjI1KSkgLyAyNTY7XG4gICAgdGhpcy5hcGVydHVyZVNwcml0ZS5zZXRTY2FsZShiYXNlQXBTY2FsZSAqIHB1bHNlKTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy5kcmF3QW1iaWVudFRpdGxlUmF5cygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBDb3VudGRvd24gdGltZXIgZHVyaW5nIGFjdGl2ZSBnYW1lcGxheVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaWRsZScgfHwgdGhpcy5waGFzZSA9PT0gJ3Byb2plY3RpbmcnKSB7XG4gICAgICBjb25zdCBwcmV2U2VjID0gTWF0aC5jZWlsKHRoaXMudGltZUxlZnQpO1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBkdCk7XG4gICAgICBpZiAoTWF0aC5jZWlsKHRoaXMudGltZUxlZnQpICE9PSBwcmV2U2VjKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3Byb2plY3RpbmcnKSB7XG4gICAgICB0aGlzLnByb2pQcm9ncmVzcyA9IE1hdGgubWluKDEsIHRoaXMucHJvalByb2dyZXNzICsgZHQgLyAwLjUyKTtcbiAgICAgIHRoaXMuZHJhd1Byb2plY3Rpb25SYXlzKHRoaXMucHJvalByb2dyZXNzKTtcbiAgICAgIGlmICh0aGlzLnByb2pQcm9ncmVzcyA+PSAxKSB7XG4gICAgICAgIHRoaXMucmVzb2x2ZVByb2plY3Rpb24oKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdhbGlnbmVkJykge1xuICAgICAgdGhpcy5waGFzZVRpbWVyIC09IGR0O1xuICAgICAgdGhpcy5kcmF3UHJvamVjdGlvblJheXMoMSk7XG4gICAgICB0aGlzLmRyYXdGZWVkYmFja092ZXJsYXkoKTtcbiAgICAgIGlmICh0aGlzLnBoYXNlVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLmFkdmFuY2VBZnRlckFsaWdubWVudCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ21pc3NlZCcpIHtcbiAgICAgIHRoaXMucGhhc2VUaW1lciAtPSBkdDtcbiAgICAgIHRoaXMuZHJhd1Byb2plY3Rpb25SYXlzKDEpO1xuICAgICAgdGhpcy5kcmF3RmVlZGJhY2tPdmVybGF5KCk7XG4gICAgICBpZiAodGhpcy5waGFzZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICdpZGxlJztcbiAgICAgICAgdGhpcy5sZW5zU3ByaXRlLnNldFRleHR1cmUoJ2xlbnNfY2FycmlhZ2UnKTtcbiAgICAgICAgdGhpcy5yYXlHcmFwaGljcy5jbGVhcigpO1xuICAgICAgICB0aGlzLmNsZWFyUHJvakxhYmVscygpO1xuICAgICAgICB0aGlzLmhpZGVGZWVkYmFja092ZXJsYXkoKTtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU3RhdGVDaGFuZ2UodGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlc29sdmVQcm9qZWN0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGVjdGVkSyA9IExFTlNfU1RPUFNbdGhpcy5zZWxlY3RlZFN0b3BJZHhdO1xuICAgIGNvbnN0IHRhcmdldEsgPSB0aGlzLmN1cnJlbnRTbGlkZS50YXJnZXRLO1xuICAgIGNvbnN0IGlzTWF0Y2ggPSBNYXRoLmFicyhzZWxlY3RlZEsgLSB0YXJnZXRLKSA8IDFlLTY7XG5cbiAgICBpZiAoaXNNYXRjaCkge1xuICAgICAgdGhpcy5waGFzZSA9ICdhbGlnbmVkJztcbiAgICAgIHRoaXMucGhhc2VUaW1lciA9IDEuNDU7XG4gICAgICB0aGlzLmFsaWdubWVudHMgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJlc3RTdHJlYWsgPSBNYXRoLm1heCh0aGlzLmJlc3RTdHJlYWssIHRoaXMuc3RyZWFrKTtcblxuICAgICAgY29uc3QgcG9pbnRzID0gMTAwICsgKHRoaXMuc3RyZWFrIC0gMSkgKiA1MCArIHRoaXMudGllciAqIDI1O1xuICAgICAgdGhpcy5zY29yZSArPSBwb2ludHM7XG4gICAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgbmV4dFRpZXIgPSB0aWVyRm9yQWxpZ25tZW50Q291bnQodGhpcy5hbGlnbm1lbnRzKTtcbiAgICAgIHRoaXMudXBncmFkZWRUaGlzU2xpZGUgPSBuZXh0VGllciA+IHRoaXMudGllcjtcbiAgICAgIHRoaXMudGllciA9IG5leHRUaWVyO1xuXG4gICAgICBpZiAodGhpcy51cGdyYWRlZFRoaXNTbGlkZSkge1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5VXBncmFkZSgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUFsaWduKCk7XG4gICAgICB9XG5cbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIElnbm9yZSB1bnN1cHBvcnRlZCBoYXB0aWNzXG4gICAgICB9XG5cbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrVGl0bGUgPSB0aGlzLnVwZ3JhZGVkVGhpc1NsaWRlXG4gICAgICAgID8gYFNJTUlMQVIgRklHVVJFIEFMSUdORUQhIFx1MDBCNyBTTElERSBUSUVSICR7dGhpcy50aWVyfWBcbiAgICAgICAgOiAnU0lNSUxBUiBGSUdVUkUgQUxJR05FRCEnO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tTdWIgPSBgQW5nbGVzIFByZXNlcnZlZCAgXHUyMDIyICBTaWRlIFJhdGlvICR7Zm9ybWF0U2NhbGVGYWN0b3Ioc2VsZWN0ZWRLKX0gOiAxICBcdTIwMjIgICske3BvaW50c30gUFRTYDtcbiAgICAgIHRoaXMubGFzdEZlZWRiYWNrQ29sb3IgPSAnI2ZmZDM3YSc7XG4gICAgICB0aGlzLmRyYXdGZWVkYmFja092ZXJsYXkoKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnbWlzc2VkJztcbiAgICAgIHRoaXMucGhhc2VUaW1lciA9IDEuMTg7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmNyYWNrcyArPSAxO1xuICAgICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBNSVNTX1RJTUVfUEVOQUxUWSk7XG5cbiAgICAgIHRoaXMubGVuc1Nwcml0ZS5zZXRUZXh0dXJlKCdsZW5zX2NhcnJpYWdlX2NyYWNrZWQnKTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlDcmFjaygpO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTgwLCAwLjAwNik7XG5cbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzI1LCA0MCwgMjVdKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBJZ25vcmUgdW5zdXBwb3J0ZWQgaGFwdGljc1xuICAgICAgfVxuXG4gICAgICBjb25zdCBvdmVyc2hvb3QgPSBzZWxlY3RlZEsgPiB0YXJnZXRLO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tUaXRsZSA9IG92ZXJzaG9vdCA/ICdMRU5TIENSQUNLIFx1MDBCNyBPVkVSU0hPVCEnIDogJ0xFTlMgQ1JBQ0sgXHUwMEI3IFVOREVSU0hPVCEnO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tTdWIgPSBvdmVyc2hvb3RcbiAgICAgICAgPyBgayA9ICR7Zm9ybWF0U2NhbGVGYWN0b3Ioc2VsZWN0ZWRLKX0gaXMgdG9vIGxhcmdlIFx1MjAxNCB0cnkgYSBzbWFsbGVyIHNjYWxlIGZhY3RvciAoLSR7TUlTU19USU1FX1BFTkFMVFl9cylgXG4gICAgICAgIDogYGsgPSAke2Zvcm1hdFNjYWxlRmFjdG9yKHNlbGVjdGVkSyl9IGlzIHRvbyBzbWFsbCBcdTIwMTQgdHJ5IGEgbGFyZ2VyIHNjYWxlIGZhY3RvciAoLSR7TUlTU19USU1FX1BFTkFMVFl9cylgO1xuICAgICAgdGhpcy5sYXN0RmVlZGJhY2tDb2xvciA9ICcjZmY3YjY2JztcbiAgICAgIHRoaXMuZHJhd0ZlZWRiYWNrT3ZlcmxheSgpO1xuXG4gICAgICBpZiAodGhpcy50aW1lTGVmdCA8PSAwKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckdhbWVPdmVyKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQWZ0ZXJBbGlnbm1lbnQoKTogdm9pZCB7XG4gICAgdGhpcy5zbGlkZUluZGV4ICs9IDE7XG4gICAgdGhpcy5waGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLnByb2pQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5sZW5zU3ByaXRlLnNldFRleHR1cmUoJ2xlbnNfY2FycmlhZ2UnKTtcbiAgICB0aGlzLmhpZGVGZWVkYmFja092ZXJsYXkoKTtcbiAgICB0aGlzLmxvYWROZXh0U2xpZGUoZmFsc2UpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICBwcml2YXRlIGxvYWROZXh0U2xpZGUoaXNGaXJzdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IHNsaWRlID0gcGlja05leHRTbGlkZSh0aGlzLnRpZXIsIHRoaXMucmVjZW50U2xpZGVJZHMpO1xuICAgIHRoaXMuY3VycmVudFNsaWRlID0gc2xpZGU7XG4gICAgdGhpcy5yZWNlbnRTbGlkZUlkcy5wdXNoKHNsaWRlLmlkKTtcbiAgICBpZiAodGhpcy5yZWNlbnRTbGlkZUlkcy5sZW5ndGggPiA2KSB7XG4gICAgICB0aGlzLnJlY2VudFNsaWRlSWRzLnNoaWZ0KCk7XG4gICAgfVxuXG4gICAgLy8gU3RhcnQgdGhlIGxlbnMgb24gYSBub24tYW5zd2VyIHN0b3AgaWYgcG9zc2libGUgc28gdGhlIHBsYXllciBhY3RpdmVseSBjaG9vc2VzXG4gICAgaWYgKGlzRmlyc3QgfHwgTWF0aC5hYnMoTEVOU19TVE9QU1t0aGlzLnNlbGVjdGVkU3RvcElkeF0gLSBzbGlkZS50YXJnZXRLKSA8IDFlLTYpIHtcbiAgICAgIGNvbnN0IGFsdElkeCA9IExFTlNfU1RPUFMuZmluZEluZGV4KChrKSA9PiBNYXRoLmFicyhrIC0gc2xpZGUudGFyZ2V0SykgPiAxZS02ICYmIGsgPT09IDEuNSk7XG4gICAgICB0aGlzLnNlbGVjdGVkU3RvcElkeCA9IGFsdElkeCA+PSAwID8gYWx0SWR4IDogKHRoaXMuc2VsZWN0ZWRTdG9wSWR4ICsgMSkgJSBMRU5TX1NUT1BTLmxlbmd0aDtcbiAgICB9XG5cbiAgICB0aGlzLnJheUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgdGhpcy5jbGVhclByb2pMYWJlbHMoKTtcbiAgICB0aGlzLnJlZHJhd1BvbHlnb25zKCk7XG4gICAgdGhpcy5yZWRyYXdSYWlsKCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5waGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLmhpZGVGZWVkYmFja092ZXJsYXkoKTtcbiAgICBjb25zdCBzbmFwID0gdGhpcy5nZXRTbmFwc2hvdCgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHNuYXApO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkdhbWVPdmVyKHNuYXApO1xuICB9XG5cbiAgcHJpdmF0ZSBzZWxlY3RTdG9wSW5kZXgoaWR4OiBudW1iZXIsIHBsYXlTZng6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjbGFtcGVkID0gUGhhc2VyLk1hdGguQ2xhbXAoaWR4LCAwLCBMRU5TX1NUT1BTLmxlbmd0aCAtIDEpO1xuICAgIGlmIChjbGFtcGVkID09PSB0aGlzLnNlbGVjdGVkU3RvcElkeCkgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0ZWRTdG9wSWR4ID0gY2xhbXBlZDtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ21pc3NlZCcpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnaWRsZSc7XG4gICAgICB0aGlzLmxlbnNTcHJpdGUuc2V0VGV4dHVyZSgnbGVuc19jYXJyaWFnZScpO1xuICAgICAgdGhpcy5yYXlHcmFwaGljcy5jbGVhcigpO1xuICAgICAgdGhpcy5jbGVhclByb2pMYWJlbHMoKTtcbiAgICAgIHRoaXMuaGlkZUZlZWRiYWNrT3ZlcmxheSgpO1xuICAgIH1cbiAgICBpZiAocGxheVNmeCkge1xuICAgICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlMZW5zQ2xpY2soMC44OCArIGNsYW1wZWQgKiAwLjA0NSk7XG4gICAgfVxuICAgIHRoaXMucmVkcmF3UmFpbCgpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gIH1cblxuICAvLyA9PT09PSBJTlBVVCBIQU5ETEVSUyA9PT09PVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlckRvd24ocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCB7IHgsIHkgfSA9IHBvaW50ZXI7XG4gICAgY29uc3QgZmIgPSB0aGlzLmxheW91dC5maXJlQnRuUmVjdDtcbiAgICBpZiAoeCA+PSBmYi54ICYmIHggPD0gZmIueCArIGZiLncgJiYgeSA+PSBmYi55ICYmIHkgPD0gZmIueSArIGZiLmgpIHtcbiAgICAgIHRoaXMuZmlyZVByb2plY3RvcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIHBvaW50ZXIgaXMgaW4gdGhlIGJyYXNzIHJhaWwgcmVnaW9uXG4gICAgaWYgKHkgPj0gdGhpcy5sYXlvdXQuaGVpZ2h0IC0gdGhpcy5sYXlvdXQuYm90dG9tUmVzZXJ2ZSAtIDEwKSB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdSYWlsID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2VsZWN0TmVhcmVzdFN0b3BUb1goeCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyTW92ZShwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc0RyYWdnaW5nUmFpbCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICFwb2ludGVyLmlzRG93bikgcmV0dXJuO1xuICAgIHRoaXMuc2VsZWN0TmVhcmVzdFN0b3BUb1gocG9pbnRlci54KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlclVwKCk6IHZvaWQge1xuICAgIHRoaXMuaXNEcmFnZ2luZ1JhaWwgPSBmYWxzZTtcbiAgfVxuXG4gIHByaXZhdGUgc2VsZWN0TmVhcmVzdFN0b3BUb1gocHg6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCBiZXN0SWR4ID0gdGhpcy5zZWxlY3RlZFN0b3BJZHg7XG4gICAgbGV0IGJlc3REaXN0ID0gSW5maW5pdHk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmxheW91dC5zdG9wUG9zaXRpb25zLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBkID0gTWF0aC5hYnMocHggLSB0aGlzLmxheW91dC5zdG9wUG9zaXRpb25zW2ldKTtcbiAgICAgIGlmIChkIDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICBiZXN0SWR4ID0gaTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5zZWxlY3RTdG9wSW5kZXgoYmVzdElkeCwgdHJ1ZSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUtleURvd24oZXZlbnQ6IEtleWJvYXJkRXZlbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGV2ZW50LmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGV2ZW50LmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc2VsZWN0U3RvcEluZGV4KHRoaXMuc2VsZWN0ZWRTdG9wSWR4IC0gMSwgdHJ1ZSk7XG4gICAgfSBlbHNlIGlmIChldmVudC5jb2RlID09PSAnQXJyb3dSaWdodCcgfHwgZXZlbnQuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zZWxlY3RTdG9wSW5kZXgodGhpcy5zZWxlY3RlZFN0b3BJZHggKyAxLCB0cnVlKTtcbiAgICB9IGVsc2UgaWYgKGV2ZW50LmNvZGUgPT09ICdTcGFjZScgfHwgZXZlbnQuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuZmlyZVByb2plY3RvcigpO1xuICAgIH0gZWxzZSBpZiAoZXZlbnQua2V5ID49ICcxJyAmJiBldmVudC5rZXkgPD0gJzgnKSB7XG4gICAgICBjb25zdCBpZHggPSBOdW1iZXIoZXZlbnQua2V5KSAtIDE7XG4gICAgICB0aGlzLnNlbGVjdFN0b3BJbmRleChpZHgsIHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmdhbWVwYWRDb29sZG93biAtIGR0KTtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBBcnJheS5mcm9tKHBhZHMpLmZpbmQoKHApID0+IHAgJiYgcC5jb25uZWN0ZWQpO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBheGlzWCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgY29uc3QgZHBhZExlZnQgPSBwYWQuYnV0dG9uc1sxNF0/LnByZXNzZWQgPz8gZmFsc2U7XG4gICAgY29uc3QgZHBhZFJpZ2h0ID0gcGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkID8/IGZhbHNlO1xuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA8PSAwKSB7XG4gICAgICBpZiAoYXhpc1ggPCAtMC41NSB8fCBkcGFkTGVmdCkge1xuICAgICAgICB0aGlzLnNlbGVjdFN0b3BJbmRleCh0aGlzLnNlbGVjdGVkU3RvcElkeCAtIDEsIHRydWUpO1xuICAgICAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IDAuMTg7XG4gICAgICB9IGVsc2UgaWYgKGF4aXNYID4gMC41NSB8fCBkcGFkUmlnaHQpIHtcbiAgICAgICAgdGhpcy5zZWxlY3RTdG9wSW5kZXgodGhpcy5zZWxlY3RlZFN0b3BJZHggKyAxLCB0cnVlKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjE4O1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGZpcmVEb3duID0gKHBhZC5idXR0b25zWzBdPy5wcmVzc2VkID8/IGZhbHNlKSB8fCAocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQgPz8gZmFsc2UpO1xuICAgIGlmIChmaXJlRG93biAmJiAhdGhpcy5nYW1lcGFkRmlyZVdhc0Rvd24pIHtcbiAgICAgIHRoaXMuZmlyZVByb2plY3RvcigpO1xuICAgIH1cbiAgICB0aGlzLmdhbWVwYWRGaXJlV2FzRG93biA9IGZpcmVEb3duO1xuICB9XG5cbiAgLy8gPT09PT0gTEFZT1VUICYgUkVOREVSSU5HID09PT09XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuc2NlbmUgfHwgIXRoaXMuc2NlbmUuaXNBY3RpdmUoKSkgcmV0dXJuO1xuICAgIHRoaXMucmVidWlsZExheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB0aGlzLmxlbnNEaXNwbGF5WCA9IHRoaXMubGF5b3V0LnN0b3BQb3NpdGlvbnNbdGhpcy5zZWxlY3RlZFN0b3BJZHhdO1xuICAgIHRoaXMubGVuc1Nwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmxlbnNEaXNwbGF5WCwgdGhpcy5sYXlvdXQucmFpbFkpO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRMYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvbXBhY3QgPSBoZWlnaHQgPCA0NjAgfHwgd2lkdGggPCA3NjA7XG4gICAgY29uc3QgdG9wUmVzZXJ2ZSA9IGlzQ29tcGFjdCA/IDQ2IDogNjA7XG4gICAgY29uc3QgYm90dG9tUmVzZXJ2ZSA9IGlzQ29tcGFjdCA/IDgyIDogMTEyO1xuICAgIGNvbnN0IHNpZGVNYXJnaW4gPSBpc0NvbXBhY3QgPyAxOCA6IDM4O1xuXG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjAwLCB3aWR0aCAtIHNpZGVNYXJnaW4gKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxNTAsIGhlaWdodCAtIHRvcFJlc2VydmUgLSBib3R0b21SZXNlcnZlKTtcblxuICAgIGNvbnN0IGNlbGxTaXplID0gTWF0aC5tYXgoXG4gICAgICAxMSxcbiAgICAgIE1hdGguZmxvb3IoTWF0aC5taW4oYXZhaWxXIC8gKEdSSURfSEFMRl9YICogMiArIDEuNCksIGF2YWlsSCAvIChHUklEX0hBTEZfWSAqIDIgKyAxLjQpKSlcbiAgICApO1xuXG4gICAgY29uc3Qgb3JpZ2luWCA9IE1hdGgucm91bmQod2lkdGggLyAyKTtcbiAgICBjb25zdCBvcmlnaW5ZID0gTWF0aC5yb3VuZCh0b3BSZXNlcnZlICsgYXZhaWxIIC8gMik7XG5cbiAgICBjb25zdCBwbGFuZVcgPSBjZWxsU2l6ZSAqIEdSSURfSEFMRl9YICogMjtcbiAgICBjb25zdCBwbGFuZUggPSBjZWxsU2l6ZSAqIEdSSURfSEFMRl9ZICogMjtcbiAgICBjb25zdCBwbGFuZUxlZnQgPSBvcmlnaW5YIC0gcGxhbmVXIC8gMjtcbiAgICBjb25zdCBwbGFuZVJpZ2h0ID0gb3JpZ2luWCArIHBsYW5lVyAvIDI7XG4gICAgY29uc3QgcGxhbmVUb3AgPSBvcmlnaW5ZIC0gcGxhbmVIIC8gMjtcbiAgICBjb25zdCBwbGFuZUJvdHRvbSA9IG9yaWdpblkgKyBwbGFuZUggLyAyO1xuXG4gICAgLy8gQnJhc3MgTGVucyBSYWlsICYgRmlyZSBCdXR0b24gYWxvbmcgYm90dG9tIGNvbnNvbGVcbiAgICBjb25zdCBjb25zb2xlUGFkID0gaXNDb21wYWN0ID8gMTQgOiAyODtcbiAgICBjb25zdCBmaXJlVyA9IGlzQ29tcGFjdCA/IDk2IDogMTI2O1xuICAgIGNvbnN0IGZpcmVIID0gaXNDb21wYWN0ID8gNDggOiA1ODtcbiAgICBjb25zdCBjb25zb2xlV2lkdGggPSBNYXRoLm1pbih3aWR0aCAtIGNvbnNvbGVQYWQgKiAyLCA5NjApO1xuICAgIGNvbnN0IGNvbnNvbGVMZWZ0ID0gTWF0aC5yb3VuZCgod2lkdGggLSBjb25zb2xlV2lkdGgpIC8gMik7XG4gICAgY29uc3QgY29uc29sZVJpZ2h0ID0gY29uc29sZUxlZnQgKyBjb25zb2xlV2lkdGg7XG5cbiAgICBjb25zdCByYWlsWSA9IE1hdGgucm91bmQoaGVpZ2h0IC0gYm90dG9tUmVzZXJ2ZSAqIDAuNDUpO1xuICAgIGNvbnN0IHJhaWxMZWZ0ID0gY29uc29sZUxlZnQgKyAoaXNDb21wYWN0ID8gMjYgOiAzNik7XG4gICAgY29uc3QgcmFpbFJpZ2h0ID0gY29uc29sZVJpZ2h0IC0gZmlyZVcgLSAoaXNDb21wYWN0ID8gMjYgOiA0MCk7XG5cbiAgICBjb25zdCBzdG9wUG9zaXRpb25zOiBudW1iZXJbXSA9IFtdO1xuICAgIGNvbnN0IGNvdW50ID0gTEVOU19TVE9QUy5sZW5ndGg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICAvLyBTbGlnaHQgZXh0cmEgZ2FwIGJldHdlZW4gaW5kZXggMiAoMC43NSkgYW5kIGluZGV4IDMgKDEuNSkgdG8gc2VwYXJhdGUgc2hyaW5rIHZzIGVubGFyZ2VcbiAgICAgIGNvbnN0IHQgPSBpIC8gKGNvdW50IC0gMSk7XG4gICAgICBjb25zdCBleHRyYVNoaWZ0ID0gaSA+PSAzID8gMC4wMjUgOiAtMC4wMTU7XG4gICAgICBjb25zdCBjbGFtcGVkVCA9IFBoYXNlci5NYXRoLkNsYW1wKHQgKyBleHRyYVNoaWZ0LCAwLCAxKTtcbiAgICAgIHN0b3BQb3NpdGlvbnMucHVzaChNYXRoLnJvdW5kKFBoYXNlci5NYXRoLkxpbmVhcihyYWlsTGVmdCwgcmFpbFJpZ2h0LCBjbGFtcGVkVCkpKTtcbiAgICB9XG5cbiAgICBjb25zdCBmaXJlQnRuUmVjdCA9IHtcbiAgICAgIHg6IGNvbnNvbGVSaWdodCAtIGZpcmVXLFxuICAgICAgeTogTWF0aC5yb3VuZChyYWlsWSAtIGZpcmVIIC8gMiksXG4gICAgICB3OiBmaXJlVyxcbiAgICAgIGg6IGZpcmVILFxuICAgIH07XG5cbiAgICB0aGlzLmxheW91dCA9IHtcbiAgICAgIHdpZHRoLFxuICAgICAgaGVpZ2h0LFxuICAgICAgaXNDb21wYWN0LFxuICAgICAgdG9wUmVzZXJ2ZSxcbiAgICAgIGJvdHRvbVJlc2VydmUsXG4gICAgICBvcmlnaW5YLFxuICAgICAgb3JpZ2luWSxcbiAgICAgIGNlbGxTaXplLFxuICAgICAgcGxhbmVMZWZ0LFxuICAgICAgcGxhbmVSaWdodCxcbiAgICAgIHBsYW5lVG9wLFxuICAgICAgcGxhbmVCb3R0b20sXG4gICAgICByYWlsWSxcbiAgICAgIHJhaWxMZWZ0LFxuICAgICAgcmFpbFJpZ2h0LFxuICAgICAgc3RvcFBvc2l0aW9ucyxcbiAgICAgIGZpcmVCdG5SZWN0LFxuICAgIH07XG5cbiAgICAvLyBTY2FsZSBiYWNrZHJvcCB0byBjb3ZlciB2aWV3cG9ydCBjbGVhbmx5XG4gICAgY29uc3Qgc2NhbGVYID0gd2lkdGggLyB0aGlzLmJhY2tkcm9wLndpZHRoO1xuICAgIGNvbnN0IHNjYWxlWSA9IGhlaWdodCAvIHRoaXMuYmFja2Ryb3AuaGVpZ2h0O1xuICAgIGNvbnN0IGNvdmVyU2NhbGUgPSBNYXRoLm1heChzY2FsZVgsIHNjYWxlWSk7XG4gICAgdGhpcy5iYWNrZHJvcC5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gT3JpZ2luIFByb2plY3RvciBBcGVydHVyZVxuICAgIGNvbnN0IGFwU2l6ZSA9IE1hdGgubWluKDUwLCBNYXRoLm1heCgyOCwgY2VsbFNpemUgKiAxLjI1KSk7XG4gICAgdGhpcy5hcGVydHVyZVNwcml0ZS5zZXRQb3NpdGlvbihvcmlnaW5YLCBvcmlnaW5ZKS5zZXRTY2FsZShhcFNpemUgLyAyNTYpO1xuXG4gICAgLy8gU2NhbGUgTGVucyBDYXJyaWFnZSBTcHJpdGVcbiAgICBjb25zdCBsZW5zU2l6ZSA9IGlzQ29tcGFjdCA/IDQyIDogNTQ7XG4gICAgdGhpcy5sZW5zU3ByaXRlLnNldFNjYWxlKGxlbnNTaXplIC8gMjU2KTtcbiAgfVxuXG4gIHByaXZhdGUgZ3JpZFRvU2NyZWVuKGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiBQb2ludCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMubGF5b3V0Lm9yaWdpblggKyBneCAqIHRoaXMubGF5b3V0LmNlbGxTaXplLFxuICAgICAgeTogdGhpcy5sYXlvdXQub3JpZ2luWSAtIGd5ICogdGhpcy5sYXlvdXQuY2VsbFNpemUsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3QWxsKCk6IHZvaWQge1xuICAgIHRoaXMucmVkcmF3Q29vcmRpbmF0ZVBsYW5lKCk7XG4gICAgdGhpcy5yZWRyYXdQb2x5Z29ucygpO1xuICAgIHRoaXMucmVkcmF3UmFpbCgpO1xuICAgIGlmICh0aGlzLnBoYXNlID09PSAncHJvamVjdGluZycgfHwgdGhpcy5waGFzZSA9PT0gJ2FsaWduZWQnIHx8IHRoaXMucGhhc2UgPT09ICdtaXNzZWQnKSB7XG4gICAgICB0aGlzLmRyYXdQcm9qZWN0aW9uUmF5cyh0aGlzLnByb2pQcm9ncmVzcyk7XG4gICAgfVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnYWxpZ25lZCcgfHwgdGhpcy5waGFzZSA9PT0gJ21pc3NlZCcpIHtcbiAgICAgIHRoaXMuZHJhd0ZlZWRiYWNrT3ZlcmxheSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3Q29vcmRpbmF0ZVBsYW5lKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmdyaWRHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMuYXhpc0xhYmVscykgdC5kZXN0cm95KCk7XG4gICAgdGhpcy5heGlzTGFiZWxzID0gW107XG5cbiAgICBjb25zdCB7IHBsYW5lTGVmdCwgcGxhbmVSaWdodCwgcGxhbmVUb3AsIHBsYW5lQm90dG9tLCBvcmlnaW5YLCBvcmlnaW5ZLCBjZWxsU2l6ZSwgaXNDb21wYWN0IH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBwYWQgPSBNYXRoLm1heCgxMCwgTWF0aC5yb3VuZChjZWxsU2l6ZSAqIDAuNDUpKTtcblxuICAgIC8vIERhcmsgcmVjZXNzZWQgb3B0aWNhbCBjb29yZGluYXRlIHNjcmVlblxuICAgIGcuZmlsbFN0eWxlKDB4MTAxNTFkLCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChwbGFuZUxlZnQgLSBwYWQsIHBsYW5lVG9wIC0gcGFkLCBwbGFuZVJpZ2h0IC0gcGxhbmVMZWZ0ICsgcGFkICogMiwgcGxhbmVCb3R0b20gLSBwbGFuZVRvcCArIHBhZCAqIDIsIDEwKTtcblxuICAgIC8vIEJyYXNzIHNjcmVlbiBiZXplbFxuICAgIGcubGluZVN0eWxlKDIsIDB4OGE2NDI0LCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocGxhbmVMZWZ0IC0gcGFkLCBwbGFuZVRvcCAtIHBhZCwgcGxhbmVSaWdodCAtIHBsYW5lTGVmdCArIHBhZCAqIDIsIHBsYW5lQm90dG9tIC0gcGxhbmVUb3AgKyBwYWQgKiAyLCAxMCk7XG5cbiAgICAvLyBHcmlkIGxpbmVzXG4gICAgZm9yIChsZXQgeCA9IC1HUklEX0hBTEZfWDsgeCA8PSBHUklEX0hBTEZfWDsgeCsrKSB7XG4gICAgICBpZiAoeCA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCBzeCA9IG9yaWdpblggKyB4ICogY2VsbFNpemU7XG4gICAgICBjb25zdCBpc01ham9yID0geCAlIDQgPT09IDA7XG4gICAgICBnLmxpbmVTdHlsZShpc01ham9yID8gMS4yNSA6IDAuOCwgaXNNYWpvciA/IDB4Mzg0OTYwIDogMHgyMjJkM2MsIGlzTWFqb3IgPyAwLjggOiAwLjY1KTtcbiAgICAgIGcubGluZUJldHdlZW4oc3gsIHBsYW5lVG9wLCBzeCwgcGxhbmVCb3R0b20pO1xuICAgIH1cblxuICAgIGZvciAobGV0IHkgPSAtR1JJRF9IQUxGX1k7IHkgPD0gR1JJRF9IQUxGX1k7IHkrKykge1xuICAgICAgaWYgKHkgPT09IDApIGNvbnRpbnVlO1xuICAgICAgY29uc3Qgc3kgPSBvcmlnaW5ZIC0geSAqIGNlbGxTaXplO1xuICAgICAgY29uc3QgaXNNYWpvciA9IHkgJSA0ID09PSAwO1xuICAgICAgZy5saW5lU3R5bGUoaXNNYWpvciA/IDEuMjUgOiAwLjgsIGlzTWFqb3IgPyAweDM4NDk2MCA6IDB4MjIyZDNjLCBpc01ham9yID8gMC44IDogMC42NSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHBsYW5lTGVmdCwgc3ksIHBsYW5lUmlnaHQsIHN5KTtcbiAgICB9XG5cbiAgICAvLyBHbG93aW5nIGJyYXNzIFggYW5kIFkgYXhlc1xuICAgIGcubGluZVN0eWxlKDIuMiwgMHhkOWE0NDEsIDAuOTUpO1xuICAgIGcubGluZUJldHdlZW4ocGxhbmVMZWZ0IC0gNCwgb3JpZ2luWSwgcGxhbmVSaWdodCArIDQsIG9yaWdpblkpO1xuICAgIGcubGluZUJldHdlZW4ob3JpZ2luWCwgcGxhbmVUb3AgLSA0LCBvcmlnaW5YLCBwbGFuZUJvdHRvbSArIDQpO1xuXG4gICAgLy8gQXhpcyB0aWNrcyAmIG51bWJlcnNcbiAgICBjb25zdCB0aWNrU3RlcCA9IGNlbGxTaXplIDwgMTcgPyA0IDogMjtcbiAgICBjb25zdCBmb250U2l6ZSA9IGlzQ29tcGFjdCA/ICc5cHgnIDogJzEwcHgnO1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgZm9udFNpemUsXG4gICAgICBjb2xvcjogJyM5YWE4YmMnLFxuICAgIH07XG5cbiAgICBmb3IgKGxldCB4ID0gLUdSSURfSEFMRl9YOyB4IDw9IEdSSURfSEFMRl9YOyB4ICs9IHRpY2tTdGVwKSB7XG4gICAgICBpZiAoeCA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCBzeCA9IG9yaWdpblggKyB4ICogY2VsbFNpemU7XG4gICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZDlhNDQxLCAwLjg1KTtcbiAgICAgIGcubGluZUJldHdlZW4oc3gsIG9yaWdpblkgLSAzLCBzeCwgb3JpZ2luWSArIDMpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2goXG4gICAgICAgIHRoaXMuYWRkLnRleHQoc3gsIG9yaWdpblkgKyA2LCBTdHJpbmcoeCksIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUsIDApLnNldERlcHRoKDMpXG4gICAgICApO1xuICAgIH1cblxuICAgIGZvciAobGV0IHkgPSAtR1JJRF9IQUxGX1k7IHkgPD0gR1JJRF9IQUxGX1k7IHkgKz0gdGlja1N0ZXApIHtcbiAgICAgIGlmICh5ID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHN5ID0gb3JpZ2luWSAtIHkgKiBjZWxsU2l6ZTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHhkOWE0NDEsIDAuODUpO1xuICAgICAgZy5saW5lQmV0d2VlbihvcmlnaW5YIC0gMywgc3ksIG9yaWdpblggKyAzLCBzeSk7XG4gICAgICB0aGlzLmF4aXNMYWJlbHMucHVzaChcbiAgICAgICAgdGhpcy5hZGQudGV4dChvcmlnaW5YIC0gNywgc3ksIFN0cmluZyh5KSwgbGFiZWxTdHlsZSkuc2V0T3JpZ2luKDEsIDAuNSkuc2V0RGVwdGgoMylcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gQXhpcyBsZXR0ZXJzIHgsIHkgYW5kIG9yaWdpbiB0YWdcbiAgICBjb25zdCBheGlzVGFnU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgZm9udFNpemU6IGlzQ29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjZmZkMzdhJyxcbiAgICB9O1xuICAgIHRoaXMuYXhpc0xhYmVscy5wdXNoKFxuICAgICAgdGhpcy5hZGQudGV4dChwbGFuZVJpZ2h0ICsgNCwgb3JpZ2luWSAtIDEyLCAneCcsIGF4aXNUYWdTdHlsZSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgzKSxcbiAgICAgIHRoaXMuYWRkLnRleHQob3JpZ2luWCArIDEwLCBwbGFuZVRvcCAtIDIsICd5JywgYXhpc1RhZ1N0eWxlKS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCgzKVxuICAgICk7XG5cbiAgICAvLyBTbGlkZSB0aXRsZSBiYWRnZSBpbiB0b3AtbGVmdCBjb3JuZXIgaW5zaWRlIHRoZSBzY3JlZW5cbiAgICB0aGlzLnNsaWRlVGl0bGVUZXh0LnNldFBvc2l0aW9uKHBsYW5lTGVmdCArIDIsIHBsYW5lVG9wIC0gcGFkICsgKGlzQ29tcGFjdCA/IDEyIDogMTQpKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVkcmF3UG9seWdvbnMoKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuc291cmNlR3JhcGhpY3MuY2xlYXIoKTtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5zbGlkZUxhYmVscykgdC5kZXN0cm95KCk7XG4gICAgdGhpcy5zbGlkZUxhYmVscyA9IFtdO1xuXG4gICAgY29uc3Qgc2xpZGUgPSB0aGlzLmN1cnJlbnRTbGlkZTtcbiAgICBjb25zdCBrID0gc2xpZGUudGFyZ2V0SztcbiAgICBjb25zdCBzb3VyY2VQdHMgPSBzbGlkZS52ZXJ0aWNlcy5tYXAoKHYpID0+IHRoaXMuZ3JpZFRvU2NyZWVuKHYueCwgdi55KSk7XG4gICAgY29uc3QgdGFyZ2V0UHRzID0gc2xpZGUudmVydGljZXMubWFwKCh2KSA9PiB0aGlzLmdyaWRUb1NjcmVlbih2LnggKiBrLCB2LnkgKiBrKSk7XG5cbiAgICAvLyBVcGRhdGUgc2xpZGUgdGl0bGUgYmFkZ2VcbiAgICB0aGlzLnNsaWRlVGl0bGVUZXh0LnNldFRleHQoYFNMSURFOiAke3NsaWRlLm5hbWUudG9VcHBlckNhc2UoKX0gIFx1MjAyMiAgT1JJR0lOICgwLDApYCk7XG5cbiAgICAvLyAxLiBUYXJnZXQgU2NyZWVuIEZyYW1lIChXYXJtIEFtYmVyIGRhc2hlZCBvdXRsaW5lICsgY2luZW1hIGJyYWNrZXRzKVxuICAgIGNvbnN0IHRnID0gdGhpcy50YXJnZXRHcmFwaGljcztcbiAgICB0Zy5maWxsU3R5bGUoMHhmZmJmNDcsIDAuMDgpO1xuICAgIHRnLmJlZ2luUGF0aCgpO1xuICAgIHRhcmdldFB0cy5mb3JFYWNoKChwLCBpKSA9PiAoaSA9PT0gMCA/IHRnLm1vdmVUbyhwLngsIHAueSkgOiB0Zy5saW5lVG8ocC54LCBwLnkpKSk7XG4gICAgdGcuY2xvc2VQYXRoKCk7XG4gICAgdGcuZmlsbFBhdGgoKTtcblxuICAgIC8vIERhc2hlZCBhbWJlciBwZXJpbWV0ZXJcbiAgICB0Zy5saW5lU3R5bGUoMi40LCAweGZmYmY0NywgMC45Mik7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0YXJnZXRQdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSB0YXJnZXRQdHNbaV07XG4gICAgICBjb25zdCBiID0gdGFyZ2V0UHRzWyhpICsgMSkgJSB0YXJnZXRQdHMubGVuZ3RoXTtcbiAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUodGcsIGEueCwgYS55LCBiLngsIGIueSwgOCwgNSk7XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IHZlcnRleCBtYXJrZXJzICYgcHJpbWFyeSBBJyh4JywgeScpIGxhYmVsXG4gICAgY29uc3QgdGFyZ2V0Q2VudHJvaWQgPSB0aGlzLmNvbXB1dGVDZW50cm9pZCh0YXJnZXRQdHMpO1xuICAgIGNvbnN0IGxhYmVsRm9udCA9IHRoaXMubGF5b3V0LmlzQ29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JztcblxuICAgIHRhcmdldFB0cy5mb3JFYWNoKChwLCBpKSA9PiB7XG4gICAgICAvLyBTbWFsbCBjaW5lbWEgY3Jvc3NoYWlyIC8gc3F1YXJlIGJyYWNrZXQgYXJvdW5kIHRhcmdldCB2ZXJ0ZXhcbiAgICAgIHRnLmxpbmVTdHlsZSgxLjgsIDB4ZmZkMzdhLCAwLjk1KTtcbiAgICAgIHRnLnN0cm9rZVJlY3QocC54IC0gNCwgcC55IC0gNCwgOCwgOCk7XG5cbiAgICAgIGNvbnN0IHR4ID0gc2xpZGUudmVydGljZXNbaV0ueCAqIGs7XG4gICAgICBjb25zdCB0eSA9IHNsaWRlLnZlcnRpY2VzW2ldLnkgKiBrO1xuICAgICAgY29uc3QgZGlyID0gdGhpcy5vdXR3YXJkT2Zmc2V0KHAsIHRhcmdldENlbnRyb2lkLCB0aGlzLmxheW91dC5pc0NvbXBhY3QgPyAxNSA6IDE5KTtcbiAgICAgIGNvbnN0IGx4ID0gUGhhc2VyLk1hdGguQ2xhbXAocC54ICsgZGlyLngsIHRoaXMubGF5b3V0LnBsYW5lTGVmdCArIDI4LCB0aGlzLmxheW91dC5wbGFuZVJpZ2h0IC0gMjgpO1xuICAgICAgY29uc3QgbHkgPSBQaGFzZXIuTWF0aC5DbGFtcChwLnkgKyBkaXIueSwgdGhpcy5sYXlvdXQucGxhbmVUb3AgKyAxMCwgdGhpcy5sYXlvdXQucGxhbmVCb3R0b20gLSAxMCk7XG4gICAgICBjb25zdCBsYWJlbFN0ciA9IGkgPT09IDAgPyBgJHtzbGlkZS5sYWJlbHNbaV19Jygke3R4fSwke3R5fSlgIDogYCR7c2xpZGUubGFiZWxzW2ldfSdgO1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQobHgsIGx5LCBsYWJlbFN0ciwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICAgIGZvbnRTaXplOiBsYWJlbEZvbnQsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZkMzdhJyxcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDIwLCAxNiwgMTAsIDAuNzgpJyxcbiAgICAgICAgICBwYWRkaW5nOiB7IHg6IDMsIHk6IDEgfSxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDYpO1xuICAgICAgdGhpcy5zbGlkZUxhYmVscy5wdXNoKHR4dCk7XG4gICAgfSk7XG5cbiAgICAvLyAyLiBTb3VyY2UgUG9seWdvbiBTbGlkZSAoQ3Jpc3AgTHVtaW5vdXMgQ3lhbilcbiAgICBjb25zdCBzZyA9IHRoaXMuc291cmNlR3JhcGhpY3M7XG4gICAgc2cuZmlsbFN0eWxlKDB4NGNlOGZmLCAwLjE2KTtcbiAgICBzZy5iZWdpblBhdGgoKTtcbiAgICBzb3VyY2VQdHMuZm9yRWFjaCgocCwgaSkgPT4gKGkgPT09IDAgPyBzZy5tb3ZlVG8ocC54LCBwLnkpIDogc2cubGluZVRvKHAueCwgcC55KSkpO1xuICAgIHNnLmNsb3NlUGF0aCgpO1xuICAgIHNnLmZpbGxQYXRoKCk7XG5cbiAgICBzZy5saW5lU3R5bGUoMi40LCAweDRjZThmZiwgMC45OCk7XG4gICAgc2cuYmVnaW5QYXRoKCk7XG4gICAgc291cmNlUHRzLmZvckVhY2goKHAsIGkpID0+IChpID09PSAwID8gc2cubW92ZVRvKHAueCwgcC55KSA6IHNnLmxpbmVUbyhwLngsIHAueSkpKTtcbiAgICBzZy5jbG9zZVBhdGgoKTtcbiAgICBzZy5zdHJva2VQYXRoKCk7XG5cbiAgICBjb25zdCBzb3VyY2VDZW50cm9pZCA9IHRoaXMuY29tcHV0ZUNlbnRyb2lkKHNvdXJjZVB0cyk7XG4gICAgc291cmNlUHRzLmZvckVhY2goKHAsIGkpID0+IHtcbiAgICAgIHNnLmZpbGxTdHlsZSgweDRjZThmZiwgMSk7XG4gICAgICBzZy5maWxsQ2lyY2xlKHAueCwgcC55LCA0KTtcbiAgICAgIHNnLmxpbmVTdHlsZSgxLjUsIDB4MGIxNTIwLCAxKTtcbiAgICAgIHNnLnN0cm9rZUNpcmNsZShwLngsIHAueSwgNCk7XG5cbiAgICAgIGNvbnN0IHZ4ID0gc2xpZGUudmVydGljZXNbaV0ueDtcbiAgICAgIGNvbnN0IHZ5ID0gc2xpZGUudmVydGljZXNbaV0ueTtcbiAgICAgIGNvbnN0IGRpciA9IHRoaXMub3V0d2FyZE9mZnNldChwLCBzb3VyY2VDZW50cm9pZCwgdGhpcy5sYXlvdXQuaXNDb21wYWN0ID8gMTUgOiAxOSk7XG4gICAgICBjb25zdCBseCA9IFBoYXNlci5NYXRoLkNsYW1wKHAueCArIGRpci54LCB0aGlzLmxheW91dC5wbGFuZUxlZnQgKyAyOCwgdGhpcy5sYXlvdXQucGxhbmVSaWdodCAtIDI4KTtcbiAgICAgIGNvbnN0IGx5ID0gUGhhc2VyLk1hdGguQ2xhbXAocC55ICsgZGlyLnksIHRoaXMubGF5b3V0LnBsYW5lVG9wICsgMTAsIHRoaXMubGF5b3V0LnBsYW5lQm90dG9tIC0gMTApO1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQobHgsIGx5LCBgJHtzbGlkZS5sYWJlbHNbaV19KCR7dnh9LCR7dnl9KWAsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgICBmb250U2l6ZTogbGFiZWxGb250LFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnIzdlZjBmZicsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMCwgMjAsIDMwLCAwLjgyKScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiAzLCB5OiAxIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg2KTtcbiAgICAgIHRoaXMuc2xpZGVMYWJlbHMucHVzaCh0eHQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QW1iaWVudFRpdGxlUmF5cygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5yYXlHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgeyBvcmlnaW5YLCBvcmlnaW5ZIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBzbGlkZSA9IHRoaXMuY3VycmVudFNsaWRlO1xuICAgIGNvbnN0IHN3ZWVwID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5kZW1vVGltZSAqIDEuNCk7XG4gICAgY29uc3QgbGl2ZUsgPSBQaGFzZXIuTWF0aC5MaW5lYXIoMS4wLCBzbGlkZS50YXJnZXRLLCBzd2VlcCk7XG5cbiAgICBjb25zdCBwdHMgPSBzbGlkZS52ZXJ0aWNlcy5tYXAoKHYpID0+IHRoaXMuZ3JpZFRvU2NyZWVuKHYueCAqIGxpdmVLLCB2LnkgKiBsaXZlSykpO1xuICAgIGZvciAoY29uc3QgcCBvZiBwdHMpIHtcbiAgICAgIGcubGluZVN0eWxlKDYsIDB4ZmZiZjQ3LCAwLjA4KTtcbiAgICAgIGcubGluZUJldHdlZW4ob3JpZ2luWCwgb3JpZ2luWSwgcC54LCBwLnkpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweGZmZDM3YSwgMC40Mik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKG9yaWdpblgsIG9yaWdpblksIHAueCwgcC55KTtcbiAgICB9XG5cbiAgICBnLmxpbmVTdHlsZSgyLCAweGZmZTE4NCwgMC41NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBwdHMuZm9yRWFjaCgocCwgaSkgPT4gKGkgPT09IDAgPyBnLm1vdmVUbyhwLngsIHAueSkgOiBnLmxpbmVUbyhwLngsIHAueSkpKTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3UHJvamVjdGlvblJheXMocHJvZ3Jlc3M6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnJheUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICB0aGlzLmNsZWFyUHJvakxhYmVscygpO1xuXG4gICAgY29uc3QgZWFzZWQgPSAxIC0gTWF0aC5wb3coMSAtIHByb2dyZXNzLCAzKTtcbiAgICBjb25zdCBzZWxlY3RlZEsgPSBMRU5TX1NUT1BTW3RoaXMuc2VsZWN0ZWRTdG9wSWR4XTtcbiAgICBjb25zdCBjdXJySyA9IFBoYXNlci5NYXRoLkxpbmVhcigxLCBzZWxlY3RlZEssIGVhc2VkKTtcbiAgICBjb25zdCB7IG9yaWdpblgsIG9yaWdpblkgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHNsaWRlID0gdGhpcy5jdXJyZW50U2xpZGU7XG5cbiAgICBjb25zdCBpc01pc3NlZCA9IHRoaXMucGhhc2UgPT09ICdtaXNzZWQnO1xuICAgIGNvbnN0IHJheUNvbG9yID0gaXNNaXNzZWQgPyAweGZmN2I2NiA6IDB4ZmZkMzdhO1xuICAgIGNvbnN0IHBvbHlDb2xvciA9IGlzTWlzc2VkID8gMHhmZjhhNzUgOiAweGZmZjBiMztcblxuICAgIGNvbnN0IHNvdXJjZVB0cyA9IHNsaWRlLnZlcnRpY2VzLm1hcCgodikgPT4gdGhpcy5ncmlkVG9TY3JlZW4odi54LCB2LnkpKTtcbiAgICBjb25zdCBwcm9qUHRzID0gc2xpZGUudmVydGljZXMubWFwKCh2KSA9PiB0aGlzLmdyaWRUb1NjcmVlbih2LnggKiBjdXJySywgdi55ICogY3VyckspKTtcbiAgICBjb25zdCBmaW5hbFB0cyA9IHNsaWRlLnZlcnRpY2VzLm1hcCgodikgPT4gdGhpcy5ncmlkVG9TY3JlZW4odi54ICogc2VsZWN0ZWRLLCB2LnkgKiBzZWxlY3RlZEspKTtcblxuICAgIC8vIFNvZnQgZ29sZGVuIHByb2plY3Rpb24gY29uZSBmaWxsIGJldHdlZW4gY29uc2VjdXRpdmUgcmF5c1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcHJvalB0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHByb2pQdHNbaV07XG4gICAgICBjb25zdCBiID0gcHJvalB0c1soaSArIDEpICUgcHJvalB0cy5sZW5ndGhdO1xuICAgICAgZy5maWxsU3R5bGUocmF5Q29sb3IsIGlzTWlzc2VkID8gMC4wNSA6IDAuMDY1KTtcbiAgICAgIGcuZmlsbFRyaWFuZ2xlKG9yaWdpblgsIG9yaWdpblksIGEueCwgYS55LCBiLngsIGIueSk7XG4gICAgfVxuXG4gICAgLy8gT3JpZ2luIHJheXMgc3RyYWlnaHQgZnJvbSAoMCwgMCkgdGhyb3VnaCBib3RoIHNvdXJjZSBhbmQgcHJvamVjdGVkIHZlcnRpY2VzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBwcm9qUHRzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzcCA9IHNvdXJjZVB0c1tpXTtcbiAgICAgIGNvbnN0IHAgPSBwcm9qUHRzW2ldO1xuICAgICAgY29uc3QgZnAgPSBmaW5hbFB0c1tpXTtcbiAgICAgIGNvbnN0IGZhclB0ID0gTWF0aC5oeXBvdChwLnggLSBvcmlnaW5YLCBwLnkgLSBvcmlnaW5ZKSA+PSBNYXRoLmh5cG90KHNwLnggLSBvcmlnaW5YLCBzcC55IC0gb3JpZ2luWSkgPyBwIDogc3A7XG4gICAgICAvLyBPdXRlciBzb2Z0IGJlYW1cbiAgICAgIGcubGluZVN0eWxlKDYsIHJheUNvbG9yLCAwLjE2KTtcbiAgICAgIGcubGluZUJldHdlZW4ob3JpZ2luWCwgb3JpZ2luWSwgZmFyUHQueCwgZmFyUHQueSk7XG4gICAgICAvLyBDcmlzcCBjb3JlIHJheVxuICAgICAgZy5saW5lU3R5bGUoMS44LCByYXlDb2xvciwgMC45KTtcbiAgICAgIGcubGluZUJldHdlZW4ob3JpZ2luWCwgb3JpZ2luWSwgZmFyUHQueCwgZmFyUHQueSk7XG5cbiAgICAgIC8vIFN1YnRsZSBndWlkZSBoYWlybGluZSB0byBmaW5hbCBwb2ludFxuICAgICAgaWYgKHByb2dyZXNzIDwgMSkge1xuICAgICAgICBnLmxpbmVTdHlsZSgxLCByYXlDb2xvciwgMC4yNSk7XG4gICAgICAgIGcubGluZUJldHdlZW4ocC54LCBwLnksIGZwLngsIGZwLnkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFuaW1hdGVkIHByb2plY3RlZCBwb2x5Z29uXG4gICAgZy5maWxsU3R5bGUocG9seUNvbG9yLCB0aGlzLnBoYXNlID09PSAnYWxpZ25lZCcgPyAwLjIyIDogMC4xMik7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBwcm9qUHRzLmZvckVhY2goKHAsIGkpID0+IChpID09PSAwID8gZy5tb3ZlVG8ocC54LCBwLnkpIDogZy5saW5lVG8ocC54LCBwLnkpKSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLmZpbGxQYXRoKCk7XG5cbiAgICBnLmxpbmVTdHlsZSh0aGlzLnBoYXNlID09PSAnYWxpZ25lZCcgPyAzLjIgOiAyLjUsIHBvbHlDb2xvciwgMC45OCk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBwcm9qUHRzLmZvckVhY2goKHAsIGkpID0+IChpID09PSAwID8gZy5tb3ZlVG8ocC54LCBwLnkpIDogZy5saW5lVG8ocC54LCBwLnkpKSk7XG4gICAgZy5jbG9zZVBhdGgoKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFZlcnRpY2VzICYgbGl2ZSBtdWx0aXBsaWNhdGlvbiByZWFkb3V0IG9uIHZlcnRleCBBXG4gICAgcHJvalB0cy5mb3JFYWNoKChwLCBpKSA9PiB7XG4gICAgICBnLmZpbGxTdHlsZShwb2x5Q29sb3IsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKHAueCwgcC55LCA0LjUpO1xuXG4gICAgICBpZiAoaSA9PT0gMCkge1xuICAgICAgICBjb25zdCB2eCA9IHNsaWRlLnZlcnRpY2VzWzBdLng7XG4gICAgICAgIGNvbnN0IHZ5ID0gc2xpZGUudmVydGljZXNbMF0ueTtcbiAgICAgICAgY29uc3QgcHggPSBOdW1iZXIoKHZ4ICogY3VyckspLnRvRml4ZWQoMSkpO1xuICAgICAgICBjb25zdCBweSA9IE51bWJlcigodnkgKiBjdXJySykudG9GaXhlZCgxKSk7XG4gICAgICAgIGNvbnN0IHRhZyA9IGAke3NsaWRlLmxhYmVsc1swXX0oJHt2eH0sJHt2eX0pIFx1MDBENyAke2Zvcm1hdFNjYWxlRmFjdG9yKHNlbGVjdGVkSyl9IFx1MjE5MiAoJHtweH0sJHtweX0pYDtcbiAgICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChwLngsIHAueSAtIDIwLCB0YWcsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICAgICAgZm9udFNpemU6IHRoaXMubGF5b3V0LmlzQ29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6IGlzTWlzc2VkID8gJyNmZmQyYzgnIDogJyNmZmY0Y2MnLFxuICAgICAgICAgICAgYmFja2dyb3VuZENvbG9yOiBpc01pc3NlZCA/ICdyZ2JhKDYyLCAxOCwgMTQsIDAuOSknIDogJ3JnYmEoMjgsIDIyLCAxMCwgMC45KScsXG4gICAgICAgICAgICBwYWRkaW5nOiB7IHg6IDUsIHk6IDIgfSxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgICAgLnNldERlcHRoKDkpO1xuICAgICAgICB0aGlzLnByb2pMYWJlbHMucHVzaChsYmwpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gQ3JhY2tlZCBnbGFzcyByYWRpYWwgZnJhY3R1cmUgb3ZlcmxheSBuZWFyIGxlbnMgb24gbWlzc1xuICAgIGlmIChpc01pc3NlZCkge1xuICAgICAgY29uc3QgbHggPSB0aGlzLmxlbnNTcHJpdGUueDtcbiAgICAgIGNvbnN0IGx5ID0gdGhpcy5sZW5zU3ByaXRlLnk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweGZmOWI4NSwgMC44NSk7XG4gICAgICBmb3IgKGxldCBhID0gMDsgYSA8IDY7IGErKykge1xuICAgICAgICBjb25zdCBhbmcgPSAoYSAvIDYpICogTWF0aC5QSSAqIDIgKyAwLjM1O1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGx4ICsgTWF0aC5jb3MoYW5nKSAqIDgsIGx5ICsgTWF0aC5zaW4oYW5nKSAqIDgsIGx4ICsgTWF0aC5jb3MoYW5nKSAqIDI4LCBseSArIE1hdGguc2luKGFuZykgKiAyOCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdSYWlsKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnJhaWxHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQsIGJvdHRvbVJlc2VydmUsIHJhaWxZLCByYWlsTGVmdCwgcmFpbFJpZ2h0LCBzdG9wUG9zaXRpb25zLCBmaXJlQnRuUmVjdCwgaXNDb21wYWN0IH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBwYW5lbFRvcCA9IGhlaWdodCAtIGJvdHRvbVJlc2VydmUgKyA0O1xuICAgIGNvbnN0IHBhbmVsSCA9IGJvdHRvbVJlc2VydmUgLSAxMDtcbiAgICBjb25zdCBwYW5lbFcgPSBNYXRoLm1pbih3aWR0aCAtIChpc0NvbXBhY3QgPyAxNiA6IDM2KSwgOTkwKTtcbiAgICBjb25zdCBwYW5lbExlZnQgPSBNYXRoLnJvdW5kKCh3aWR0aCAtIHBhbmVsVykgLyAyKTtcblxuICAgIC8vIE1haG9nYW55ICYgZGFyayBzbGF0ZSBjb25zb2xlIHRyYXlcbiAgICBnLmZpbGxTdHlsZSgweDI0MTYxMCwgMC45NCk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocGFuZWxMZWZ0LCBwYW5lbFRvcCwgcGFuZWxXLCBwYW5lbEgsIDEwKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDljNzIyYSwgMC45Mik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChwYW5lbExlZnQsIHBhbmVsVG9wLCBwYW5lbFcsIHBhbmVsSCwgMTApO1xuXG4gICAgLy8gVHdpbiBob3Jpem9udGFsIGJydXNoZWQgYnJhc3MgZ3VpZGUgcmFpbHNcbiAgICBnLmZpbGxTdHlsZSgweDdjNTgxYywgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocmFpbExlZnQgLSAxNCwgcmFpbFkgLSA3LCByYWlsUmlnaHQgLSByYWlsTGVmdCArIDI4LCA0LCAyKTtcbiAgICBnLmZpbGxTdHlsZSgweGQ5YTQ0MSwgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocmFpbExlZnQgLSAxNCwgcmFpbFkgKyAzLCByYWlsUmlnaHQgLSByYWlsTGVmdCArIDI4LCA0LCAyKTtcblxuICAgIC8vIERpdmlkZXIgdGljayBiZXR3ZWVuIFNocmluayAoPDEpIGFuZCBFbmxhcmdlICg+MSlcbiAgICBjb25zdCBkaXZYID0gTWF0aC5yb3VuZCgoc3RvcFBvc2l0aW9uc1syXSArIHN0b3BQb3NpdGlvbnNbM10pIC8gMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDhhNjQyNCwgMC43NSk7XG4gICAgZy5saW5lQmV0d2VlbihkaXZYLCBwYW5lbFRvcCArIDgsIGRpdlgsIHBhbmVsVG9wICsgcGFuZWxIIC0gOCk7XG5cbiAgICAvLyBTaHJpbmsgJiBFbmxhcmdlIGhlYWRlcnNcbiAgICBjb25zdCBoZWFkZXJZID0gcGFuZWxUb3AgKyAoaXNDb21wYWN0ID8gMTIgOiAxNik7XG4gICAgdGhpcy5yYWlsSGVhZGVyTGVmdFxuICAgICAgLnNldFBvc2l0aW9uKE1hdGgucm91bmQoKHN0b3BQb3NpdGlvbnNbMF0gKyBzdG9wUG9zaXRpb25zWzJdKSAvIDIpLCBoZWFkZXJZKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICc5cHgnIDogJzExcHgnKTtcbiAgICB0aGlzLnJhaWxIZWFkZXJSaWdodFxuICAgICAgLnNldFBvc2l0aW9uKE1hdGgucm91bmQoKHN0b3BQb3NpdGlvbnNbM10gKyBzdG9wUG9zaXRpb25zWzddKSAvIDIpLCBoZWFkZXJZKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICc5cHgnIDogJzExcHgnKTtcblxuICAgIC8vIExlbnMgc3RvcHMgYWxvbmcgdGhlIHJhaWxcbiAgICBjb25zdCBzdG9wTGFiZWxZID0gcmFpbFkgKyAoaXNDb21wYWN0ID8gMjIgOiAyOSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBMRU5TX1NUT1BTLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBzeCA9IHN0b3BQb3NpdGlvbnNbaV07XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gaSA9PT0gdGhpcy5zZWxlY3RlZFN0b3BJZHg7XG5cbiAgICAgIGcuZmlsbFN0eWxlKGlzU2VsZWN0ZWQgPyAweGZmZDM3YSA6IDB4M2IyYzFkLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShzeCwgcmFpbFksIGlzU2VsZWN0ZWQgPyA3IDogNSk7XG4gICAgICBnLmxpbmVTdHlsZSgxLjUsIGlzU2VsZWN0ZWQgPyAweGZmZjVkNiA6IDB4YjU4OTM4LCAxKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHN4LCByYWlsWSwgaXNTZWxlY3RlZCA/IDcgOiA1KTtcblxuICAgICAgY29uc3QgdHh0ID0gdGhpcy5yYWlsU3RvcFRleHRzW2ldO1xuICAgICAgdHh0XG4gICAgICAgIC5zZXRQb3NpdGlvbihzeCwgc3RvcExhYmVsWSlcbiAgICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMXB4JyA6ICcxM3B4JylcbiAgICAgICAgLnNldENvbG9yKGlzU2VsZWN0ZWQgPyAnI2ZmZDM3YScgOiAnI2M5YmNhMycpO1xuICAgIH1cblxuICAgIC8vIExpdmUgZm9ybXVsYSBwaWxsIGFib3ZlIHRoZSByYWlsIGNvbnNvbGVcbiAgICBjb25zdCBrID0gTEVOU19TVE9QU1t0aGlzLnNlbGVjdGVkU3RvcElkeF07XG4gICAgY29uc3QgbW9kZUxhYmVsID0gayA8IDEgPyAnU0hSSU5LJyA6ICdFTkxBUkdFJztcbiAgICBjb25zdCBmcmFjID0gZm9ybWF0U2NhbGVGcmFjdGlvbihrKTtcbiAgICBjb25zdCBrRGlzcGxheSA9IGZyYWMgIT09IFN0cmluZyhrKSA/IGAke2Zvcm1hdFNjYWxlRmFjdG9yKGspfSAoJHtmcmFjfSlgIDogZm9ybWF0U2NhbGVGYWN0b3Ioayk7XG4gICAgdGhpcy5mb3JtdWxhVGV4dFxuICAgICAgLnNldFRleHQoYExFTlMgayA9ICR7a0Rpc3BsYXl9ICBcdTIwMjIgICR7bW9kZUxhYmVsfSAgXHUyMDIyICAoeCwgeSkgXHUyMTkyICgke2Zvcm1hdFNjYWxlRmFjdG9yKGspfXgsICR7Zm9ybWF0U2NhbGVGYWN0b3Ioayl9eSlgKVxuICAgICAgLnNldFBvc2l0aW9uKE1hdGgucm91bmQoKHJhaWxMZWZ0ICsgcmFpbFJpZ2h0KSAvIDIpLCBwYW5lbFRvcCAtIChpc0NvbXBhY3QgPyAxMSA6IDEzKSlcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcpXG4gICAgICAuc2V0Q29sb3IoayA8IDEgPyAnIzdlZjBmZicgOiAnI2ZmZDM3YScpO1xuXG4gICAgLy8gR2xvd2luZyBicmFzcyBGSVJFIFBST0pFQ1RPUiBidXR0b25cbiAgICBjb25zdCBmYiA9IGZpcmVCdG5SZWN0O1xuICAgIGcuZmlsbFN0eWxlKDB4ZDk5YzM2LCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChmYi54LCBmYi55LCBmYi53LCBmYi5oLCA5KTtcbiAgICBnLmZpbGxTdHlsZSgweGY1YzU2MywgMC4zNSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoZmIueCArIDIsIGZiLnkgKyAyLCBmYi53IC0gNCwgZmIuaCAqIDAuNDUsIDcpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4ZmZlNmE4LCAxKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGZiLngsIGZiLnksIGZiLncsIGZiLmgsIDkpO1xuXG4gICAgdGhpcy5maXJlQnRuVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKGZiLnggKyBmYi53IC8gMiwgZmIueSArIGZiLmggLyAyKVxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4Jyk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGZWVkYmFja092ZXJsYXkoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZmVlZGJhY2tHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCBjeCA9IHRoaXMubGF5b3V0LndpZHRoIC8gMjtcbiAgICBjb25zdCBjeSA9IHRoaXMubGF5b3V0LnBsYW5lVG9wICsgKHRoaXMubGF5b3V0LmlzQ29tcGFjdCA/IDM0IDogNDIpO1xuICAgIGNvbnN0IGJhbm5lclcgPSBNYXRoLm1pbih0aGlzLmxheW91dC53aWR0aCAtIDM2LCA1NDApO1xuICAgIGNvbnN0IGJhbm5lckggPSB0aGlzLmxheW91dC5pc0NvbXBhY3QgPyA1MCA6IDYyO1xuXG4gICAgY29uc3QgYm9yZGVyQ29sID0gdGhpcy5waGFzZSA9PT0gJ2FsaWduZWQnID8gMHhmZmQzN2EgOiAweGZmN2I2NjtcbiAgICBnLmZpbGxTdHlsZSgweDEzMTYxZCwgMC45Mik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSBiYW5uZXJXIC8gMiwgY3kgLSBiYW5uZXJIIC8gMiwgYmFubmVyVywgYmFubmVySCwgMTApO1xuICAgIGcubGluZVN0eWxlKDIsIGJvcmRlckNvbCwgMC45NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChjeCAtIGJhbm5lclcgLyAyLCBjeSAtIGJhbm5lckggLyAyLCBiYW5uZXJXLCBiYW5uZXJILCAxMCk7XG5cbiAgICB0aGlzLmZlZWRiYWNrVGl0bGVUZXh0XG4gICAgICAuc2V0VGV4dCh0aGlzLmxhc3RGZWVkYmFja1RpdGxlKVxuICAgICAgLnNldENvbG9yKHRoaXMubGFzdEZlZWRiYWNrQ29sb3IpXG4gICAgICAuc2V0Rm9udFNpemUodGhpcy5sYXlvdXQuaXNDb21wYWN0ID8gJzE3cHgnIDogJzIycHgnKVxuICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSAtICh0aGlzLmxheW91dC5pc0NvbXBhY3QgPyA5IDogMTEpKVxuICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrU3ViVGV4dFxuICAgICAgLnNldFRleHQodGhpcy5sYXN0RmVlZGJhY2tTdWIpXG4gICAgICAuc2V0Rm9udFNpemUodGhpcy5sYXlvdXQuaXNDb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKVxuICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSArICh0aGlzLmxheW91dC5pc0NvbXBhY3QgPyAxMSA6IDE0KSlcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlRmVlZGJhY2tPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuZmVlZGJhY2tUaXRsZVRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5mZWVkYmFja1N1YlRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyUHJvakxhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGxibCBvZiB0aGlzLnByb2pMYWJlbHMpIGxibC5kZXN0cm95KCk7XG4gICAgdGhpcy5wcm9qTGFiZWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVDZW50cm9pZChwdHM6IFBvaW50W10pOiBQb2ludCB7XG4gICAgY29uc3QgbiA9IHB0cy5sZW5ndGggfHwgMTtcbiAgICBsZXQgc3ggPSAwO1xuICAgIGxldCBzeSA9IDA7XG4gICAgZm9yIChjb25zdCBwIG9mIHB0cykge1xuICAgICAgc3ggKz0gcC54O1xuICAgICAgc3kgKz0gcC55O1xuICAgIH1cbiAgICByZXR1cm4geyB4OiBzeCAvIG4sIHk6IHN5IC8gbiB9O1xuICB9XG5cbiAgcHJpdmF0ZSBvdXR3YXJkT2Zmc2V0KHB0OiBQb2ludCwgY2VudHJvaWQ6IFBvaW50LCBkaXN0OiBudW1iZXIpOiBQb2ludCB7XG4gICAgY29uc3QgZHggPSBwdC54IC0gY2VudHJvaWQueDtcbiAgICBjb25zdCBkeSA9IHB0LnkgLSBjZW50cm9pZC55O1xuICAgIGNvbnN0IGxlbiA9IE1hdGguaHlwb3QoZHgsIGR5KSB8fCAxO1xuICAgIHJldHVybiB7IHg6IChkeCAvIGxlbikgKiBkaXN0LCB5OiAoZHkgLyBsZW4pICogZGlzdCB9O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RGFzaGVkTGluZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgeDE6IG51bWJlcixcbiAgICB5MTogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlcixcbiAgICBkYXNoTGVuOiBudW1iZXIsXG4gICAgZ2FwTGVuOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdG90YWwgPSBNYXRoLmh5cG90KHgyIC0geDEsIHkyIC0geTEpO1xuICAgIGlmICh0b3RhbCA8IDEpIHJldHVybjtcbiAgICBjb25zdCB1eCA9ICh4MiAtIHgxKSAvIHRvdGFsO1xuICAgIGNvbnN0IHV5ID0gKHkyIC0geTEpIC8gdG90YWw7XG4gICAgbGV0IHBvcyA9IDA7XG4gICAgd2hpbGUgKHBvcyA8IHRvdGFsKSB7XG4gICAgICBjb25zdCBlbmQgPSBNYXRoLm1pbih0b3RhbCwgcG9zICsgZGFzaExlbik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHgxICsgdXggKiBwb3MsIHkxICsgdXkgKiBwb3MsIHgxICsgdXggKiBlbmQsIHkxICsgdXkgKiBlbmQpO1xuICAgICAgcG9zICs9IGRhc2hMZW4gKyBnYXBMZW47XG4gICAgfVxuICB9XG59XG4iLCAiZXhwb3J0IGludGVyZmFjZSBQb2ludCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFBvbHlnb25TbGlkZSB7XG4gIGlkOiBzdHJpbmc7XG4gIG5hbWU6IHN0cmluZztcbiAgdGllcjogbnVtYmVyO1xuICB2ZXJ0aWNlczogUG9pbnRbXTtcbiAgbGFiZWxzOiBzdHJpbmdbXTtcbiAgdGFyZ2V0SzogbnVtYmVyO1xufVxuXG5leHBvcnQgY29uc3QgTEVOU19TVE9QUyA9IFswLjI1LCAwLjUsIDAuNzUsIDEuNSwgMiwgMi41LCAzLCA0XSBhcyBjb25zdDtcbmV4cG9ydCB0eXBlIExlbnNTdG9wID0gKHR5cGVvZiBMRU5TX1NUT1BTKVtudW1iZXJdO1xuXG5leHBvcnQgdHlwZSBHYW1lU2NyZWVuID0gJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3Zlcic7XG5cbmV4cG9ydCB0eXBlIFByb2plY3Rpb25QaGFzZSA9ICdpZGxlJyB8ICdwcm9qZWN0aW5nJyB8ICdhbGlnbmVkJyB8ICdtaXNzZWQnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgc2NyZWVuOiBHYW1lU2NyZWVuO1xuICBzY29yZTogbnVtYmVyO1xuICBsaXZlczogbnVtYmVyO1xuICB0aW1lTGVmdDogbnVtYmVyO1xuICBzdHJlYWs6IG51bWJlcjtcbiAgYmVzdFN0cmVhazogbnVtYmVyO1xuICBhbGlnbm1lbnRzOiBudW1iZXI7XG4gIGF0dGVtcHRzOiBudW1iZXI7XG4gIGNyYWNrczogbnVtYmVyO1xuICBzbGlkZUluZGV4OiBudW1iZXI7XG4gIHRpZXI6IG51bWJlcjtcbiAgc2VsZWN0ZWRLOiBudW1iZXI7XG4gIHRhcmdldEs6IG51bWJlcjtcbiAgcGhhc2U6IFByb2plY3Rpb25QaGFzZTtcbiAgaGlnaFNjb3JlOiBudW1iZXI7XG4gIHBsYXllcjoge1xuICAgIHg6IG51bWJlcjtcbiAgICB5OiBudW1iZXI7XG4gICAgazogbnVtYmVyO1xuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVIYW5kbGUge1xuICBzdGF0ZTogR2FtZVN0YXRlU25hcHNob3Q7XG4gIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkO1xuICBwYXVzZSgpOiB2b2lkO1xuICByZXN1bWUoKTogdm9pZDtcbiAgc3RhcnQoKTogdm9pZDtcbiAgc2VsZWN0SyhrOiBudW1iZXIpOiB2b2lkO1xuICBmaXJlKCk6IHZvaWQ7XG59XG5cbmRlY2xhcmUgZ2xvYmFsIHtcbiAgaW50ZXJmYWNlIFdpbmRvdyB7XG4gICAgZ2FtZT86IEdhbWVIYW5kbGU7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFBvbHlnb25TbGlkZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR1JJRF9IQUxGX1ggPSAxMjtcbmV4cG9ydCBjb25zdCBHUklEX0hBTEZfWSA9IDg7XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRTY2FsZUZhY3RvcihrOiBudW1iZXIpOiBzdHJpbmcge1xuICBzd2l0Y2ggKGspIHtcbiAgICBjYXNlIDAuMjU6XG4gICAgICByZXR1cm4gJzAuMjUnO1xuICAgIGNhc2UgMC41OlxuICAgICAgcmV0dXJuICcwLjUnO1xuICAgIGNhc2UgMC43NTpcbiAgICAgIHJldHVybiAnMC43NSc7XG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiBTdHJpbmcoayk7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFNjYWxlRnJhY3Rpb24oazogbnVtYmVyKTogc3RyaW5nIHtcbiAgc3dpdGNoIChrKSB7XG4gICAgY2FzZSAwLjI1OlxuICAgICAgcmV0dXJuICdcdTAwQkMnO1xuICAgIGNhc2UgMC41OlxuICAgICAgcmV0dXJuICdcdTAwQkQnO1xuICAgIGNhc2UgMC43NTpcbiAgICAgIHJldHVybiAnXHUwMEJFJztcbiAgICBjYXNlIDEuNTpcbiAgICAgIHJldHVybiAnMy8yJztcbiAgICBjYXNlIDIuNTpcbiAgICAgIHJldHVybiAnNS8yJztcbiAgICBkZWZhdWx0OlxuICAgICAgcmV0dXJuIFN0cmluZyhrKTtcbiAgfVxufVxuXG4vKipcbiAqIEN1cmF0ZWQgR3JhZGUgOCBEaWxhdGlvbiBTbGlkZXMgYWNyb3NzIDQgcHJvZ3Jlc3NpdmUgdGllcnMuXG4gKiBFdmVyeSBwcmUtaW1hZ2UgdmVydGV4ICh4LCB5KSBhbmQgZGlsYXRlZCB2ZXJ0ZXggKGsqeCwgayp5KSBpcyBhbiBleGFjdCBpbnRlZ2VyXG4gKiBzdHJpY3RseSBpbnNpZGUgWy0xMi4uMTJdIHggWy04Li44XSwgd2l0aCBubyB2ZXJ0ZXggYXQgKDAsIDApLlxuICovXG5leHBvcnQgY29uc3QgU0xJREVfTElCUkFSWTogUG9seWdvblNsaWRlW10gPSBbXG4gIC8vID09PT09IFRJRVIgMTogQ2xlYW4gVHJpYW5nbGVzIChrID0gMiwgMC41LCAzKSA9PT09PVxuICB7XG4gICAgaWQ6ICd0MS10cmktZW5sYXJnZS0yJyxcbiAgICBuYW1lOiAnQXBlcnR1cmUgVHJpYW5nbGUnLFxuICAgIHRpZXI6IDEsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogMSwgeTogMSB9LFxuICAgICAgeyB4OiA0LCB5OiAxIH0sXG4gICAgICB7IHg6IDIsIHk6IDMgfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQyddLFxuICAgIHRhcmdldEs6IDIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QxLXRyaS1zaHJpbmstMDUnLFxuICAgIG5hbWU6ICdDb25kZW5zZXIgVHJpYW5nbGUnLFxuICAgIHRpZXI6IDEsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogMiwgeTogMiB9LFxuICAgICAgeyB4OiAxMCwgeTogMiB9LFxuICAgICAgeyB4OiA2LCB5OiA4IH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnXSxcbiAgICB0YXJnZXRLOiAwLjUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QxLXRyaS1lbmxhcmdlLTMnLFxuICAgIG5hbWU6ICdQcmlzbSBUcmlhbmdsZScsXG4gICAgdGllcjogMSxcbiAgICB2ZXJ0aWNlczogW1xuICAgICAgeyB4OiAxLCB5OiAxIH0sXG4gICAgICB7IHg6IDMsIHk6IDEgfSxcbiAgICAgIHsgeDogMSwgeTogMiB9LFxuICAgIF0sXG4gICAgbGFiZWxzOiBbJ0EnLCAnQicsICdDJ10sXG4gICAgdGFyZ2V0SzogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAndDEtdHJpLXEyLWVubGFyZ2UtMicsXG4gICAgbmFtZTogJ0xhbnRlcm4gVHJpYW5nbGUnLFxuICAgIHRpZXI6IDEsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogLTEsIHk6IDEgfSxcbiAgICAgIHsgeDogLTUsIHk6IDIgfSxcbiAgICAgIHsgeDogLTIsIHk6IDQgfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQyddLFxuICAgIHRhcmdldEs6IDIsXG4gIH0sXG5cbiAgLy8gPT09PT0gVElFUiAyOiBSZWN0YW5nbGVzICYgTXVsdGktUXVhZHJhbnQgVHJpYW5nbGVzIChrID0gMC41LCAxLjUsIDIsIDAuMjUpID09PT09XG4gIHtcbiAgICBpZDogJ3QyLXJlY3QtZW5sYXJnZS0yJyxcbiAgICBuYW1lOiAnQ2luZW1hIEZyYW1lJyxcbiAgICB0aWVyOiAyLFxuICAgIHZlcnRpY2VzOiBbXG4gICAgICB7IHg6IC0yLCB5OiAxIH0sXG4gICAgICB7IHg6IDMsIHk6IDEgfSxcbiAgICAgIHsgeDogMywgeTogMyB9LFxuICAgICAgeyB4OiAtMiwgeTogMyB9LFxuICAgIF0sXG4gICAgbGFiZWxzOiBbJ0EnLCAnQicsICdDJywgJ0QnXSxcbiAgICB0YXJnZXRLOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Mi10cmktZW5sYXJnZS0xNScsXG4gICAgbmFtZTogJ1NodXR0ZXIgRGVsdGEnLFxuICAgIHRpZXI6IDIsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogMiwgeTogLTIgfSxcbiAgICAgIHsgeDogNiwgeTogLTIgfSxcbiAgICAgIHsgeDogNCwgeTogNCB9LFxuICAgIF0sXG4gICAgbGFiZWxzOiBbJ0EnLCAnQicsICdDJ10sXG4gICAgdGFyZ2V0SzogMS41LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Mi1yZWN0LXNocmluay0wNScsXG4gICAgbmFtZTogJzM1bW0gU2xpZGUgUGxhdGUnLFxuICAgIHRpZXI6IDIsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogLTgsIHk6IC00IH0sXG4gICAgICB7IHg6IDQsIHk6IC00IH0sXG4gICAgICB7IHg6IDQsIHk6IDYgfSxcbiAgICAgIHsgeDogLTgsIHk6IDYgfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQycsICdEJ10sXG4gICAgdGFyZ2V0SzogMC41LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0Mi1yZWN0LXNocmluay0wMjUnLFxuICAgIG5hbWU6ICdXaWRlIFJlZWwgUGxhdGUnLFxuICAgIHRpZXI6IDIsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogNCwgeTogNCB9LFxuICAgICAgeyB4OiAxMiwgeTogNCB9LFxuICAgICAgeyB4OiAxMiwgeTogOCB9LFxuICAgICAgeyB4OiA0LCB5OiA4IH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCddLFxuICAgIHRhcmdldEs6IDAuMjUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QyLXRyaS1tdWx0aS1lbmxhcmdlLTInLFxuICAgIG5hbWU6ICdDcm9zcy1BeGlzIERlbHRhJyxcbiAgICB0aWVyOiAyLFxuICAgIHZlcnRpY2VzOiBbXG4gICAgICB7IHg6IC0zLCB5OiAtMiB9LFxuICAgICAgeyB4OiA0LCB5OiAtMSB9LFxuICAgICAgeyB4OiAxLCB5OiAzIH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnXSxcbiAgICB0YXJnZXRLOiAyLFxuICB9LFxuXG4gIC8vID09PT09IFRJRVIgMzogVHJhcGV6b2lkcyAmIFBhcmFsbGVsb2dyYW1zIChrID0gMC43NSwgMS41LCAyLjUsIDMsIDQpID09PT09XG4gIHtcbiAgICBpZDogJ3QzLXRyYXAtc2hyaW5rLTA3NScsXG4gICAgbmFtZTogJ09wdGljYWwgVHJhcGV6b2lkJyxcbiAgICB0aWVyOiAzLFxuICAgIHZlcnRpY2VzOiBbXG4gICAgICB7IHg6IC04LCB5OiAtNCB9LFxuICAgICAgeyB4OiA4LCB5OiAtNCB9LFxuICAgICAgeyB4OiA0LCB5OiA0IH0sXG4gICAgICB7IHg6IC00LCB5OiA0IH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCddLFxuICAgIHRhcmdldEs6IDAuNzUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3QzLXBhcmEtZW5sYXJnZS0yNScsXG4gICAgbmFtZTogJ0JlYW0gUGFyYWxsZWxvZ3JhbScsXG4gICAgdGllcjogMyxcbiAgICB2ZXJ0aWNlczogW1xuICAgICAgeyB4OiAtMiwgeTogLTIgfSxcbiAgICAgIHsgeDogMiwgeTogLTIgfSxcbiAgICAgIHsgeDogNCwgeTogMiB9LFxuICAgICAgeyB4OiAwLCB5OiAyIH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCddLFxuICAgIHRhcmdldEs6IDIuNSxcbiAgfSxcbiAge1xuICAgIGlkOiAndDMtdHJhcC1lbmxhcmdlLTE1JyxcbiAgICBuYW1lOiAnU3BvdGxpZ2h0IEhvb2QnLFxuICAgIHRpZXI6IDMsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogLTYsIHk6IC0yIH0sXG4gICAgICB7IHg6IC0yLCB5OiAtMiB9LFxuICAgICAgeyB4OiAwLCB5OiA0IH0sXG4gICAgICB7IHg6IC04LCB5OiA0IH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCddLFxuICAgIHRhcmdldEs6IDEuNSxcbiAgfSxcbiAge1xuICAgIGlkOiAndDMtcmVjdC1lbmxhcmdlLTQnLFxuICAgIG5hbWU6ICdNaWNyby1TbGlkZSBGcmFtZScsXG4gICAgdGllcjogMyxcbiAgICB2ZXJ0aWNlczogW1xuICAgICAgeyB4OiAxLCB5OiAtMSB9LFxuICAgICAgeyB4OiAzLCB5OiAtMSB9LFxuICAgICAgeyB4OiAzLCB5OiAyIH0sXG4gICAgICB7IHg6IDEsIHk6IDIgfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQycsICdEJ10sXG4gICAgdGFyZ2V0SzogNCxcbiAgfSxcbiAge1xuICAgIGlkOiAndDMtdHJhcC1lbmxhcmdlLTMnLFxuICAgIG5hbWU6ICdDb25kZW5zZXIgSG9vZCcsXG4gICAgdGllcjogMyxcbiAgICB2ZXJ0aWNlczogW1xuICAgICAgeyB4OiAtMywgeTogLTIgfSxcbiAgICAgIHsgeDogMywgeTogLTIgfSxcbiAgICAgIHsgeDogMiwgeTogMiB9LFxuICAgICAgeyB4OiAtMSwgeTogMiB9LFxuICAgIF0sXG4gICAgbGFiZWxzOiBbJ0EnLCAnQicsICdDJywgJ0QnXSxcbiAgICB0YXJnZXRLOiAzLFxuICB9LFxuXG4gIC8vID09PT09IFRJRVIgNDogQ29tcGxleCBMLVNoYXBlcywgUGVudGFnb25zICYgTWFzdGVyIE9wdGljcyA9PT09PVxuICB7XG4gICAgaWQ6ICd0NC1sc2hhcGUtZW5sYXJnZS0yJyxcbiAgICBuYW1lOiAnQXBlcnR1cmUgTC1CcmFja2V0JyxcbiAgICB0aWVyOiA0LFxuICAgIHZlcnRpY2VzOiBbXG4gICAgICB7IHg6IDEsIHk6IDEgfSxcbiAgICAgIHsgeDogNCwgeTogMSB9LFxuICAgICAgeyB4OiA0LCB5OiAyIH0sXG4gICAgICB7IHg6IDIsIHk6IDIgfSxcbiAgICAgIHsgeDogMiwgeTogNCB9LFxuICAgICAgeyB4OiAxLCB5OiA0IH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCcsICdFJywgJ0YnXSxcbiAgICB0YXJnZXRLOiAyLFxuICB9LFxuICB7XG4gICAgaWQ6ICd0NC1wZW50LXNocmluay0wNScsXG4gICAgbmFtZTogJ1BlbnRhZ29uIFByaXNtJyxcbiAgICB0aWVyOiA0LFxuICAgIHZlcnRpY2VzOiBbXG4gICAgICB7IHg6IC02LCB5OiAtNCB9LFxuICAgICAgeyB4OiA2LCB5OiAtNCB9LFxuICAgICAgeyB4OiA4LCB5OiAyIH0sXG4gICAgICB7IHg6IDAsIHk6IDggfSxcbiAgICAgIHsgeDogLTgsIHk6IDIgfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQycsICdEJywgJ0UnXSxcbiAgICB0YXJnZXRLOiAwLjUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Q0LWxzaGFwZS1zaHJpbmstMDc1JyxcbiAgICBuYW1lOiAnTWlycm9yIEwtTW91bnQnLFxuICAgIHRpZXI6IDQsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogLTEyLCB5OiAtNCB9LFxuICAgICAgeyB4OiAtNCwgeTogLTQgfSxcbiAgICAgIHsgeDogLTQsIHk6IDAgfSxcbiAgICAgIHsgeDogLTgsIHk6IDAgfSxcbiAgICAgIHsgeDogLTgsIHk6IDggfSxcbiAgICAgIHsgeDogLTEyLCB5OiA4IH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCcsICdFJywgJ0YnXSxcbiAgICB0YXJnZXRLOiAwLjc1LFxuICB9LFxuICB7XG4gICAgaWQ6ICd0NC1wZW50LWVubGFyZ2UtMTUnLFxuICAgIG5hbWU6ICdDcm93biBMZW5zIFNsaWRlJyxcbiAgICB0aWVyOiA0LFxuICAgIHZlcnRpY2VzOiBbXG4gICAgICB7IHg6IC00LCB5OiAtNCB9LFxuICAgICAgeyB4OiA0LCB5OiAtNCB9LFxuICAgICAgeyB4OiA2LCB5OiAwIH0sXG4gICAgICB7IHg6IDAsIHk6IDQgfSxcbiAgICAgIHsgeDogLTYsIHk6IDAgfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQycsICdEJywgJ0UnXSxcbiAgICB0YXJnZXRLOiAxLjUsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3Q0LWtpdGUtZW5sYXJnZS0yNScsXG4gICAgbmFtZTogJ0RpYW1vbmQgQXBlcnR1cmUnLFxuICAgIHRpZXI6IDQsXG4gICAgdmVydGljZXM6IFtcbiAgICAgIHsgeDogMCwgeTogMiB9LFxuICAgICAgeyB4OiA0LCB5OiAwIH0sXG4gICAgICB7IHg6IDAsIHk6IC0yIH0sXG4gICAgICB7IHg6IC0yLCB5OiAwIH0sXG4gICAgXSxcbiAgICBsYWJlbHM6IFsnQScsICdCJywgJ0MnLCAnRCddLFxuICAgIHRhcmdldEs6IDIuNSxcbiAgfSxcbiAge1xuICAgIGlkOiAndDQtbHNoYXBlLXNocmluay0wMjUnLFxuICAgIG5hbWU6ICdNYXN0ZXIgUmFpbCBTbGlkZScsXG4gICAgdGllcjogNCxcbiAgICB2ZXJ0aWNlczogW1xuICAgICAgeyB4OiAtMTIsIHk6IC04IH0sXG4gICAgICB7IHg6IDQsIHk6IC04IH0sXG4gICAgICB7IHg6IDQsIHk6IC00IH0sXG4gICAgICB7IHg6IC00LCB5OiAtNCB9LFxuICAgICAgeyB4OiAtNCwgeTogOCB9LFxuICAgICAgeyB4OiAtMTIsIHk6IDggfSxcbiAgICBdLFxuICAgIGxhYmVsczogWydBJywgJ0InLCAnQycsICdEJywgJ0UnLCAnRiddLFxuICAgIHRhcmdldEs6IDAuMjUsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gdGllckZvckFsaWdubWVudENvdW50KGFsaWdubWVudHM6IG51bWJlcik6IG51bWJlciB7XG4gIGlmIChhbGlnbm1lbnRzIDwgMikgcmV0dXJuIDE7XG4gIGlmIChhbGlnbm1lbnRzIDwgNSkgcmV0dXJuIDI7XG4gIGlmIChhbGlnbm1lbnRzIDwgOCkgcmV0dXJuIDM7XG4gIHJldHVybiA0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcGlja05leHRTbGlkZSh0aWVyOiBudW1iZXIsIHJlY2VudElkczogc3RyaW5nW10pOiBQb2x5Z29uU2xpZGUge1xuICBjb25zdCB0aWVyUG9vbCA9IFNMSURFX0xJQlJBUlkuZmlsdGVyKChzKSA9PiBzLnRpZXIgPT09IHRpZXIpO1xuICBjb25zdCBmcmVzaCA9IHRpZXJQb29sLmZpbHRlcigocykgPT4gIXJlY2VudElkcy5pbmNsdWRlcyhzLmlkKSk7XG4gIGNvbnN0IGNhbmRpZGF0ZXMgPSBmcmVzaC5sZW5ndGggPiAwID8gZnJlc2ggOiB0aWVyUG9vbDtcbiAgY29uc3QgaWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogY2FuZGlkYXRlcy5sZW5ndGgpO1xuICByZXR1cm4gY2FuZGlkYXRlc1tpZHhdO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFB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QWU7QUFBQSxRQUNmLFlBQVk7QUFBQSxNQUNkO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFFQSxVQUFNLE9BQU8sSUFBSSxlQUFBQyxRQUFPLEtBQUs7QUFBQSxNQUMzQixNQUFNLGVBQUFBLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsT0FBTyxPQUFPO0FBQUEsUUFDZCxRQUFRLE9BQU87QUFBQSxNQUNqQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsUUFBUTtBQUFBLElBQ2xCLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQ2pCLGVBQVMsVUFBVSxJQUFJO0FBQUEsSUFDekIsQ0FBQztBQUNELFNBQUssUUFBUSxpQkFBaUIsd0JBQXdCLE1BQU07QUFDMUQsZUFBUyxVQUFVLEtBQUs7QUFBQSxJQUMxQixDQUFDO0FBRUQsVUFBTSxlQUFlLE1BQVk7QUFDL0IsaUJBQVcsVUFBVSxJQUFJLFFBQVE7QUFDakMsb0JBQWMsVUFBVSxJQUFJLFFBQVE7QUFDcEMsYUFBTyxVQUFVLE9BQU8sUUFBUTtBQUNoQyxlQUFTLFVBQVU7QUFBQSxJQUNyQjtBQUVBLGFBQVMsaUJBQWlCLFNBQVMsWUFBWTtBQUMvQyxlQUFXLGlCQUFpQixTQUFTLFlBQVk7QUFFakQsWUFBUSxpQkFBaUIsU0FBUyxNQUFNO0FBQ3RDLFlBQU0sa0JBQWtCO0FBQ3hCLFlBQU0sV0FBVztBQUNqQixvQkFBYztBQUFBLElBQ2hCLENBQUM7QUFFRCxXQUFPLGlCQUFpQixXQUFXLENBQUMsTUFBTTtBQUN4QyxVQUFJLEVBQUUsU0FBUyxRQUFRO0FBQ3JCLGNBQU0sV0FBVztBQUNqQixzQkFBYztBQUFBLE1BQ2hCO0FBQUEsSUFDRixDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixPQUFPLFNBQVMsWUFBWTtBQUFBLE1BQzVCLEtBQUssQ0FBQyxZQUFvQjtBQUN4QixpQkFBUyxJQUFJLE9BQU87QUFDcEIsWUFBSSxPQUFPLE1BQU07QUFDZixpQkFBTyxLQUFLLFFBQVEsU0FBUyxZQUFZO0FBQUEsUUFDM0M7QUFBQSxNQUNGO0FBQUEsTUFDQSxPQUFPLE1BQU0sU0FBUyxVQUFVLElBQUk7QUFBQSxNQUNwQyxRQUFRLE1BQU0sU0FBUyxVQUFVLEtBQUs7QUFBQSxNQUN0QyxPQUFPO0FBQUEsTUFDUCxTQUFTLENBQUMsTUFBYyxTQUFTLGtCQUFrQixDQUFDO0FBQUEsTUFDcEQsTUFBTSxNQUFNLFNBQVMsY0FBYztBQUFBLElBQ3JDO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
