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

  // ../tmp/pf-build-phaser-shim-amSKl2/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-amSKl2/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/foundryAudio.ts
  var FoundryAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "origin_ray_foundry_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load({
        bgm: "assets/audio/bgm_foundry.mp3",
        laser: "assets/audio/sfx_laser.wav",
        calibrate: "assets/audio/sfx_calibrate.wav",
        divert: "assets/audio/sfx_divert.wav",
        fault: "assets/audio/sfx_fault.wav",
        wave: "assets/audio/sfx_wave.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playSfx(key, rate = 1) {
      this.manager.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      this.manager.toggleMute();
      return this.manager.isMuted();
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/scenes/FoundryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/math/problems.ts
  var GRID_MAX = 12;
  var WAVE1_PROP = [
    { k: 1, kLabel: "1", eqLabel: "y = x", points: [{ x: 2, y: 2 }, { x: 5, y: 5 }, { x: 9, y: 9 }] },
    { k: 2, kLabel: "2", eqLabel: "y = 2x", points: [{ x: 1, y: 2 }, { x: 3, y: 6 }, { x: 5, y: 10 }] },
    { k: 3, kLabel: "3", eqLabel: "y = 3x", points: [{ x: 1, y: 3 }, { x: 2, y: 6 }, { x: 4, y: 12 }] },
    { k: 0.5, kLabel: "0.5", eqLabel: "y = 0.5x", points: [{ x: 2, y: 1 }, { x: 6, y: 3 }, { x: 10, y: 5 }] },
    { k: 2, kLabel: "2", eqLabel: "y = 2x", points: [{ x: 2, y: 4 }, { x: 4, y: 8 }, { x: 6, y: 12 }] }
  ];
  var WAVE2_PROP = [
    { k: 1.5, kLabel: "1.5", eqLabel: "y = 1.5x", points: [{ x: 2, y: 3 }, { x: 4, y: 6 }, { x: 8, y: 12 }] },
    { k: 2.5, kLabel: "2.5", eqLabel: "y = 2.5x", points: [{ x: 2, y: 5 }, { x: 4, y: 10 }] },
    { k: 0.5, kLabel: "1/2", eqLabel: "y = 0.5x", points: [{ x: 4, y: 2 }, { x: 8, y: 4 }, { x: 12, y: 6 }] },
    { k: 3, kLabel: "3", eqLabel: "y = 3x", points: [{ x: 1, y: 3 }, { x: 3, y: 9 }, { x: 4, y: 12 }] },
    { k: 1, kLabel: "1", eqLabel: "y = x", points: [{ x: 3, y: 3 }, { x: 7, y: 7 }, { x: 11, y: 11 }] }
  ];
  var WAVE3_PROP = [
    { k: 2 / 3, kLabel: "2/3", eqLabel: "y = (2/3)x", points: [{ x: 3, y: 2 }, { x: 6, y: 4 }, { x: 9, y: 6 }] },
    { k: 3 / 4, kLabel: "3/4", eqLabel: "y = (3/4)x", points: [{ x: 4, y: 3 }, { x: 8, y: 6 }, { x: 12, y: 9 }] },
    { k: 4 / 3, kLabel: "4/3", eqLabel: "y = (4/3)x", points: [{ x: 3, y: 4 }, { x: 6, y: 8 }, { x: 9, y: 12 }] },
    { k: 1.5, kLabel: "1.5", eqLabel: "y = 1.5x", points: [{ x: 2, y: 3 }, { x: 6, y: 9 }, { x: 8, y: 12 }] },
    { k: 0.25, kLabel: "1/4", eqLabel: "y = 0.25x", points: [{ x: 4, y: 1 }, { x: 8, y: 2 }, { x: 12, y: 3 }] },
    { k: 4, kLabel: "4", eqLabel: "y = 4x", points: [{ x: 1, y: 4 }, { x: 2, y: 8 }, { x: 3, y: 12 }] },
    { k: 2.5, kLabel: "2.5", eqLabel: "y = 2.5x", points: [{ x: 2, y: 5 }, { x: 3, y: 7.5 }, { x: 4, y: 10 }] }
  ];
  var WAVE1_FAULT = [
    {
      eqLabel: "y = x + 3",
      points: [{ x: 1, y: 4 }, { x: 4, y: 7 }, { x: 7, y: 10 }],
      reason: "y_intercept",
      explanation: "Nonzero y-intercept (+3): line misses origin (0, 0)."
    },
    {
      eqLabel: "y = 2x + 2",
      points: [{ x: 1, y: 4 }, { x: 3, y: 8 }, { x: 5, y: 12 }],
      reason: "y_intercept",
      explanation: "Nonzero y-intercept (+2): ratios 4/1 \u2260 8/3."
    },
    {
      eqLabel: "y = 0.5x + 4",
      points: [{ x: 2, y: 5 }, { x: 6, y: 7 }, { x: 10, y: 9 }],
      reason: "y_intercept",
      explanation: "Starts at (0, 4) instead of (0, 0)."
    },
    {
      eqLabel: "y = x + 4",
      points: [{ x: 2, y: 6 }, { x: 5, y: 9 }, { x: 8, y: 12 }],
      reason: "y_intercept",
      explanation: "Constant offset +4 breaks proportionality."
    }
  ];
  var WAVE2_FAULT = [
    {
      eqLabel: "y = 2x + 3",
      points: [{ x: 1, y: 5 }, { x: 2, y: 7 }, { x: 4, y: 11 }],
      reason: "y_intercept",
      explanation: "Nonzero y-intercept (+3): does not pass through (0, 0)."
    },
    {
      eqLabel: "y = 0.25x\xB2",
      points: [{ x: 2, y: 1 }, { x: 4, y: 4 }, { x: 6, y: 9 }],
      reason: "curve",
      explanation: "Bending curve (x\xB2): ratio y/x changes from 0.5 to 1.5."
    },
    {
      eqLabel: "y = 1.5x + 2",
      points: [{ x: 2, y: 5 }, { x: 4, y: 8 }, { x: 6, y: 11 }],
      reason: "y_intercept",
      explanation: "Line has y-intercept +2 and misses (0, 0)."
    },
    {
      eqLabel: "y = 0.5x\xB2",
      points: [{ x: 2, y: 2 }, { x: 3, y: 4.5 }, { x: 4, y: 8 }],
      reason: "curve",
      explanation: "Quadratic curve: y/x is not constant."
    }
  ];
  var WAVE3_FAULT = [
    {
      eqLabel: "y = 2x + 1",
      points: [{ x: 1, y: 3 }, { x: 3, y: 7 }, { x: 5, y: 11 }],
      reason: "y_intercept",
      explanation: "Subtle y-intercept (+1): 3/1 \u2260 7/3."
    },
    {
      eqLabel: "y = (2/3)x + 2",
      points: [{ x: 3, y: 4 }, { x: 6, y: 6 }, { x: 9, y: 8 }],
      reason: "y_intercept",
      explanation: "Nonzero y-intercept (+2) misses origin (0, 0)."
    },
    {
      eqLabel: "y = 12 / x",
      points: [{ x: 2, y: 6 }, { x: 4, y: 3 }, { x: 6, y: 2 }],
      reason: "curve",
      explanation: "Inverse curve (xy = 12): y/x is not constant."
    },
    {
      eqLabel: "y = 0.2x\xB2 + 1",
      points: [{ x: 2, y: 1.8 }, { x: 5, y: 6 }, { x: 7, y: 10.8 }],
      reason: "curve",
      explanation: "Curving relationship with nonzero intercept."
    },
    {
      eqLabel: "Variable Gear",
      points: [{ x: 2, y: 3 }, { x: 4, y: 6 }, { x: 8, y: 10 }],
      reason: "inconsistent_ratio",
      explanation: "Third point bends off: 3/2 = 1.5, but 10/8 = 1.25."
    },
    {
      eqLabel: "y = 1.5x - 1",
      points: [{ x: 2, y: 2 }, { x: 4, y: 5 }, { x: 8, y: 11 }],
      reason: "y_intercept",
      explanation: "Negative y-intercept (-1) misses origin (0, 0)."
    }
  ];
  function pick(arr, seedOffset) {
    const idx = Math.floor(Math.random() * arr.length + seedOffset) % arr.length;
    return arr[idx];
  }
  function formatNumber(n) {
    if (Math.abs(n - Math.round(n)) < 1e-6) return String(Math.round(n));
    return Number(n.toFixed(2)).toString();
  }
  function formatSlopeReadout(k) {
    if (!Number.isFinite(k) || k < 0) return "\u2014";
    if (k > 25) return "> 25";
    const fracs = [
      [1 / 4, "0.25 (1/4)"],
      [1 / 3, "0.33 (1/3)"],
      [1 / 2, "0.5 (1/2)"],
      [2 / 3, "0.67 (2/3)"],
      [3 / 4, "0.75 (3/4)"],
      [4 / 3, "1.33 (4/3)"],
      [3 / 2, "1.5 (3/2)"],
      [5 / 2, "2.5 (5/2)"]
    ];
    for (const [val, label] of fracs) {
      if (Math.abs(k - val) < 0.03) return label;
    }
    if (Math.abs(k - Math.round(k)) < 0.03) {
      return String(Math.round(k));
    }
    return k.toFixed(2);
  }
  function generateMachineProblem(wave, unitIndex, serialCounter) {
    const isProportional = wave === 1 && unitIndex === 0 ? true : Math.random() < (wave === 1 ? 0.6 : 0.56);
    let representation = "table";
    if (wave === 1) {
      representation = "table";
    } else if (wave === 2) {
      representation = "equation";
    } else {
      const reps = ["table", "equation", "mixed"];
      representation = reps[(unitIndex + wave) % reps.length];
    }
    const id = `BELT #${wave}${String(serialCounter).padStart(2, "0")}`;
    if (isProportional) {
      const pool = wave === 1 ? WAVE1_PROP : wave === 2 ? WAVE2_PROP : WAVE3_PROP;
      const spec = pick(pool, serialCounter);
      return {
        id,
        wave,
        representation,
        isProportional: true,
        k: spec.k,
        kLabel: spec.kLabel,
        equationText: representation === "table" ? null : spec.eqLabel,
        points: spec.points.map((p) => ({ ...p })),
        faultReason: "none",
        explanation: `Proportional! Constant k = y/x = ${spec.kLabel} through (0, 0).`
      };
    }
    const faultPool = wave === 1 ? WAVE1_FAULT : wave === 2 ? WAVE2_FAULT : WAVE3_FAULT;
    const fSpec = pick(faultPool, serialCounter);
    const finalRep = fSpec.reason === "inconsistent_ratio" && representation === "equation" ? "table" : representation;
    return {
      id,
      wave,
      representation: finalRep,
      isProportional: false,
      k: null,
      kLabel: "N/A",
      equationText: finalRep === "table" ? null : fSpec.eqLabel,
      points: fSpec.points.map((p) => ({ ...p })),
      faultReason: fSpec.reason,
      explanation: fSpec.explanation
    };
  }
  function pointDistanceToOriginRay(pt, thetaRad) {
    const dx = Math.cos(thetaRad);
    const dy = Math.sin(thetaRad);
    const dot = pt.x * dx + pt.y * dy;
    if (dot < 0) return Math.hypot(pt.x, pt.y);
    return Math.abs(pt.x * dy - pt.y * dx);
  }
  function isRayAlignedWithProblem(problem, thetaRad) {
    if (!problem.isProportional || problem.k === null) return false;
    const trueAngle = Math.atan(problem.k);
    const angleDiffDeg = Math.abs((thetaRad - trueAngle) * (180 / Math.PI));
    if (angleDiffDeg <= 4.2) return true;
    return problem.points.every((pt) => pointDistanceToOriginRay(pt, thetaRad) <= 0.52);
  }

  // src/ui/hudOverlay.ts
  var HudOverlay = class {
    hudTop;
    hudBody;
    inspectPanel;
    titleOverlay;
    gameoverOverlay;
    feedbackBanner;
    elScore;
    elStreak;
    elWave;
    elUnit;
    elShields;
    btnMute;
    elMachineId;
    elRepBadge;
    elSpeedVal;
    elSpeedFill;
    elEqBox;
    elEqText;
    elTableBox;
    elTableBody;
    elAimK;
    elPromptHint;
    elRejectHotkey;
    btnReject;
    elTitleBest;
    btnStart;
    btnRestart;
    elGoScore;
    elGoBest;
    elGoWave;
    elGoAcc;
    feedbackTimer = null;
    isCoarsePointer;
    constructor(callbacks) {
      this.hudTop = document.getElementById("hud-top");
      this.hudBody = document.getElementById("hud-body");
      this.inspectPanel = document.getElementById("inspect-panel");
      this.titleOverlay = document.getElementById("title-overlay");
      this.gameoverOverlay = document.getElementById("gameover-overlay");
      this.feedbackBanner = document.getElementById("feedback-banner");
      this.elScore = document.getElementById("hud-score");
      this.elStreak = document.getElementById("hud-streak");
      this.elWave = document.getElementById("hud-wave");
      this.elUnit = document.getElementById("hud-unit");
      this.elShields = document.getElementById("hud-shields");
      this.btnMute = document.getElementById("btn-mute");
      this.elMachineId = document.getElementById("machine-id");
      this.elRepBadge = document.getElementById("rep-badge");
      this.elSpeedVal = document.getElementById("speed-bonus-val");
      this.elSpeedFill = document.getElementById("speed-bar-fill");
      this.elEqBox = document.getElementById("eq-box");
      this.elEqText = document.getElementById("eq-text");
      this.elTableBox = document.getElementById("table-box");
      this.elTableBody = document.getElementById("table-body");
      this.elAimK = document.getElementById("aim-k-val");
      this.elPromptHint = document.getElementById("prompt-hint");
      this.elRejectHotkey = document.getElementById("reject-hotkey");
      this.btnReject = document.getElementById("btn-reject");
      this.elTitleBest = document.getElementById("title-best");
      this.btnStart = document.getElementById("btn-start");
      this.btnRestart = document.getElementById("btn-restart");
      this.elGoScore = document.getElementById("go-score");
      this.elGoBest = document.getElementById("go-best");
      this.elGoWave = document.getElementById("go-wave");
      this.elGoAcc = document.getElementById("go-acc");
      this.isCoarsePointer = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
      if (this.isCoarsePointer) {
        this.elPromptHint.textContent = "Drag or tap the grid to aim & fire the gold origin ray from (0, 0), or tap Reject / Divert.";
        this.elRejectHotkey.textContent = "Tap to Divert Faulty Belt";
      }
      this.btnStart.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.onStart();
      });
      this.btnRestart.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.onRestart();
      });
      this.btnReject.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.onReject();
      });
      this.btnMute.addEventListener("click", (e) => {
        e.stopPropagation();
        callbacks.onToggleMute();
      });
    }
    setScreen(screen) {
      this.titleOverlay.classList.toggle("hidden", screen !== "title");
      this.gameoverOverlay.classList.toggle("hidden", screen !== "gameover");
      this.hudTop.classList.toggle("hidden", screen !== "playing");
      this.hudBody.classList.toggle("hidden", screen !== "playing");
      if (screen !== "playing") {
        this.hideFeedback();
      }
    }
    setStartEnabled(enabled) {
      this.btnStart.disabled = !enabled;
    }
    syncStats(state) {
      this.elScore.textContent = String(state.score);
      const mult = Math.min(4, 1 + Math.floor(state.streak / 3));
      this.elStreak.textContent = state.streak > 0 ? `${state.streak} (${mult}x)` : "0";
      this.elWave.textContent = String(state.wave);
      this.elUnit.textContent = `${Math.min(state.unitInWave + 1, state.unitsPerWave)}/${state.unitsPerWave}`;
      this.elTitleBest.textContent = `BEST SHIFT: ${state.highScore} GEAR PARTS`;
      const pips = this.elShields.querySelectorAll(".shield-pip");
      pips.forEach((pip, idx) => {
        pip.classList.toggle("lost", idx >= state.lives);
      });
      this.btnMute.textContent = state.muted ? "MUTED" : "SFX ON";
    }
    setMachine(problem) {
      if (!problem) return;
      this.elMachineId.textContent = problem.id;
      const badgeMap = {
        table: "TABLE + GRAPH",
        equation: "EQUATION + GRAPH",
        mixed: "MIXED SPEC"
      };
      this.elRepBadge.textContent = badgeMap[problem.representation];
      const showEq = problem.equationText !== null && (problem.representation === "equation" || problem.representation === "mixed");
      const showTable = problem.representation === "table" || problem.representation === "mixed";
      this.elEqBox.classList.toggle("hidden", !showEq);
      if (showEq && problem.equationText) {
        this.elEqText.textContent = problem.equationText;
      }
      this.elTableBox.classList.toggle("hidden", !showTable);
      if (showTable) {
        this.elTableBody.innerHTML = "";
        for (const pt of problem.points) {
          const tr = document.createElement("tr");
          const tdX = document.createElement("td");
          const tdY = document.createElement("td");
          tdX.textContent = formatNumber(pt.x);
          tdY.textContent = formatNumber(pt.y);
          tr.appendChild(tdX);
          tr.appendChild(tdY);
          this.elTableBody.appendChild(tr);
        }
      }
    }
    updateSpeedBonus(bonus, maxBonus) {
      const pct = Math.max(0, Math.min(100, bonus / maxBonus * 100));
      this.elSpeedVal.textContent = `+${Math.round(bonus)}`;
      this.elSpeedFill.style.width = `${pct.toFixed(1)}%`;
    }
    updateAimReadout(slope) {
      this.elAimK.textContent = formatSlopeReadout(slope);
    }
    showFeedback(text, kind, durationMs = 2e3) {
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
        this.feedbackTimer = null;
      }
      this.feedbackBanner.textContent = text;
      this.feedbackBanner.className = `show ${kind}`;
      this.feedbackTimer = window.setTimeout(() => {
        this.feedbackBanner.classList.remove("show");
        this.feedbackTimer = null;
      }, durationMs);
    }
    hideFeedback() {
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
        this.feedbackTimer = null;
      }
      this.feedbackBanner.classList.remove("show");
    }
    showGameOver(state) {
      this.elGoScore.textContent = String(state.score);
      this.elGoBest.textContent = String(state.highScore);
      this.elGoWave.textContent = String(state.wave);
      const acc = state.attempts > 0 ? Math.round(state.correctCount / state.attempts * 100) : 0;
      this.elGoAcc.textContent = `${acc}%`;
      this.setScreen("gameover");
    }
    /**
     * Returns reserved screen margins in pixels so Phaser lays out the coordinate grid
     * without colliding with the top HUD bar or the right inspection panel.
     */
    getReservedMargins(viewW, viewH) {
      const isPortraitPhone = viewW <= 600 && viewH > viewW;
      if (isPortraitPhone) {
        return {
          top: 66,
          right: 14,
          bottom: Math.round(viewH * 0.42),
          left: 14
        };
      }
      const panelW = this.inspectPanel.offsetWidth || (viewW <= 900 ? 245 : 296);
      const topH = this.hudTop.offsetHeight || (viewH <= 460 ? 44 : 58);
      return {
        top: topH + 18,
        right: panelW + 26,
        bottom: 18,
        left: 18
      };
    }
  };

  // src/scenes/FoundryScene.ts
  var UNITS_PER_WAVE = 5;
  var MAX_LIVES = 3;
  var MAX_SPEED_BONUS = 60;
  var SPEED_DECAY_SECONDS = 14;
  var HIGH_SCORE_KEY = "origin_ray_foundry_high_score";
  var FoundryScene = class extends import_phaser.default.Scene {
    audio;
    hud;
    // Persistent visual layers
    bgImage;
    gridGraphics;
    chuteGraphics;
    aimGraphics;
    fxGraphics;
    gridLabels = [];
    originLabel;
    chuteLabel;
    // Entities
    turretSprite;
    conveyorSprite;
    nodeVisuals = [];
    activeLaser = null;
    sparks = [];
    flyingGears = [];
    pulseRings = [];
    // Layout
    layout = {
      originX: 140,
      originY: 560,
      cellPx: 40,
      gridSizePx: 480,
      panelLeft: 80,
      panelTop: 60,
      panelWidth: 580,
      panelHeight: 540,
      chuteX: 520,
      chuteY: 550,
      chuteW: 120,
      chuteH: 48
    };
    // Game state
    screen = "title";
    score = 0;
    highScore = 0;
    lives = MAX_LIVES;
    streak = 0;
    maxStreak = 0;
    wave = 1;
    unitInWave = 0;
    serialCounter = 1;
    machinesCleared = 0;
    attempts = 0;
    correctCount = 0;
    paused = false;
    // Current machine & timing
    currentProblem = null;
    machineElapsedSec = 0;
    inputLocked = false;
    pendingNextTimer = null;
    // Aim state (first quadrant math angle: 0 = +X right, PI/2 = +Y up)
    aimAngleRad = Math.PI / 4;
    demoPhase = 0;
    isPointerDownOnGrid = false;
    keys = {};
    gamepadPrevFire = false;
    gamepadPrevReject = false;
    unsubscribeAutoSave = null;
    resizeHandler = null;
    constructor(audio) {
      super({ key: "FoundryScene" });
      this.audio = audio;
    }
    preload() {
      this.load.image("foundry_bg", "assets/backgrounds/foundry_bg.png");
      this.load.image("engineer_turret", "assets/sprites/engineer_turret.png");
      this.load.image("data_node", "assets/sprites/data_node.png");
      this.load.image("gear_part", "assets/sprites/gear_part.png");
      this.load.image("conveyor_unit", "assets/sprites/conveyor_unit.png");
    }
    create() {
      this.screen = "title";
      this.inputLocked = false;
      this.paused = false;
      this.nodeVisuals = [];
      this.gridLabels = [];
      this.sparks = [];
      this.flyingGears = [];
      this.pulseRings = [];
      this.activeLaser = null;
      this.pendingNextTimer = null;
      this.bgImage = this.add.image(0, 0, "foundry_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gridGraphics = this.add.graphics().setDepth(2);
      this.chuteGraphics = this.add.graphics().setDepth(3);
      this.aimGraphics = this.add.graphics().setDepth(6);
      this.fxGraphics = this.add.graphics().setDepth(12);
      this.conveyorSprite = this.add.image(0, 0, "conveyor_unit").setOrigin(0.5, 0.5).setDepth(4).setAlpha(0.92);
      this.turretSprite = this.add.image(0, 0, "engineer_turret").setOrigin(0.46, 0.5).setDepth(9);
      this.originLabel = this.add.text(0, 0, "ORIGIN (0,0)", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        color: "#ffd15c",
        backgroundColor: "#091524cc",
        padding: { x: 5, y: 2 }
      }).setOrigin(0, 0).setDepth(10);
      this.chuteLabel = this.add.text(0, 0, "REJECTION CHUTE", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#ff9678"
      }).setOrigin(0.5, 0.5).setDepth(5);
      this.hud = new HudOverlay({
        onStart: () => this.startShift(),
        onRestart: () => this.startShift(),
        onReject: () => this.rejectCurrent(),
        onToggleMute: () => this.toggleMute()
      });
      this.hud.setScreen("title");
      this.recomputeLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.recomputeLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.setupInput();
      void this.hydratePersistence();
      this.registerWindowHandle();
      void this.audio.preload();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = null;
        }
        if (this.unsubscribeAutoSave) {
          this.unsubscribeAutoSave();
          this.unsubscribeAutoSave = null;
        }
      });
    }
    async hydratePersistence() {
      try {
        const saved = await loadState(HIGH_SCORE_KEY, 0);
        if (Number.isFinite(saved) && saved > 0) {
          this.highScore = Math.max(this.highScore, Math.floor(saved));
          this.hud.syncStats(this.getSnapshot());
        }
      } catch {
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({ [HIGH_SCORE_KEY]: this.highScore }),
        { intervalMs: 15e3 }
      );
    }
    setupInput() {
      this.input.mouse?.disableContextMenu();
      this.input.on("pointermove", (pointer) => {
        if (this.screen !== "playing" || this.paused) return;
        if (this.isInsideGridArea(pointer.x, pointer.y)) {
          this.updateAimFromScreenPoint(pointer.x, pointer.y);
        }
      });
      this.input.on("pointerdown", (pointer) => {
        this.audio.unlockAndStartBgm();
        if (this.screen !== "playing" || this.paused || this.inputLocked) return;
        if (pointer.rightButtonDown()) {
          this.rejectCurrent();
          return;
        }
        if (this.isInsideGridArea(pointer.x, pointer.y)) {
          this.updateAimFromScreenPoint(pointer.x, pointer.y);
          if (pointer.wasTouch) {
            this.isPointerDownOnGrid = true;
          } else {
            this.fireCurrentRay();
          }
        }
      });
      this.input.on("pointerup", (pointer) => {
        if (this.screen !== "playing" || this.paused || this.inputLocked) {
          this.isPointerDownOnGrid = false;
          return;
        }
        if (this.isPointerDownOnGrid && pointer.wasTouch) {
          this.isPointerDownOnGrid = false;
          if (this.isInsideGridArea(pointer.x, pointer.y)) {
            this.updateAimFromScreenPoint(pointer.x, pointer.y);
            this.fireCurrentRay();
          }
        }
      });
      if (this.input.keyboard) {
        this.keys = {
          up: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.UP),
          down: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.DOWN),
          w: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.W),
          s: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.S),
          space: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE),
          r: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.R),
          enter: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ENTER),
          m: this.input.keyboard.addKey(import_phaser.default.Input.Keyboard.KeyCodes.M)
        };
        this.input.keyboard.on("keydown-SPACE", () => {
          if (this.screen === "playing" && !this.paused) this.rejectCurrent();
        });
        this.input.keyboard.on("keydown-R", () => {
          if (this.screen === "playing" && !this.paused) this.rejectCurrent();
        });
        this.input.keyboard.on("keydown-ENTER", () => {
          if (this.screen === "title" || this.screen === "gameover") {
            this.startShift();
          } else if (this.screen === "playing" && !this.paused) {
            this.fireCurrentRay();
          }
        });
        this.input.keyboard.on("keydown-M", () => {
          this.toggleMute();
        });
      }
    }
    recomputeLayout(viewW, viewH) {
      const w = Math.max(320, viewW);
      const h = Math.max(240, viewH);
      const bgTex = this.textures.get("foundry_bg").getSourceImage();
      if (bgTex && bgTex.width > 0 && bgTex.height > 0) {
        const scale = Math.max(w / bgTex.width, h / bgTex.height);
        this.bgImage.setPosition(w / 2, h / 2).setScale(scale);
      }
      const margins = this.hud.getReservedMargins(w, h);
      const availW = Math.max(220, w - margins.left - margins.right);
      const availH = Math.max(180, h - margins.top - margins.bottom);
      const padLeft = 48;
      const padBottom = 40;
      const padTop = 22;
      const padRight = 24;
      const maxGridW = Math.max(140, availW - padLeft - padRight);
      const maxGridH = Math.max(140, availH - padTop - padBottom);
      const gridSizePx = Math.floor(Math.min(maxGridW, maxGridH));
      const cellPx = gridSizePx / GRID_MAX;
      const totalBoxW = gridSizePx + padLeft + padRight;
      const totalBoxH = gridSizePx + padTop + padBottom;
      const panelLeft = Math.round(margins.left + (availW - totalBoxW) / 2);
      const panelTop = Math.round(margins.top + (availH - totalBoxH) / 2);
      const originX = Math.round(panelLeft + padLeft);
      const originY = Math.round(panelTop + padTop + gridSizePx);
      const chuteW = Math.min(136, Math.max(92, gridSizePx * 0.28));
      const chuteH = Math.min(40, Math.max(28, cellPx * 0.95));
      const chuteX = originX + gridSizePx - chuteW - 4;
      const chuteY = originY - chuteH - 4;
      this.layout = {
        originX,
        originY,
        cellPx,
        gridSizePx,
        panelLeft,
        panelTop,
        panelWidth: totalBoxW,
        panelHeight: totalBoxH,
        chuteX,
        chuteY,
        chuteW,
        chuteH
      };
      this.drawBlueprintGrid();
      this.positionStaticSprites();
      this.repositionCurrentNodes();
    }
    drawBlueprintGrid() {
      const g = this.gridGraphics;
      g.clear();
      for (const lbl of this.gridLabels) lbl.destroy();
      this.gridLabels = [];
      const { originX, originY, cellPx, gridSizePx, panelLeft, panelTop, panelWidth, panelHeight } = this.layout;
      g.fillStyle(463906, 0.88);
      g.fillRoundedRect(panelLeft, panelTop, panelWidth, panelHeight, 12);
      g.lineStyle(2, 2530227, 0.65);
      g.strokeRoundedRect(panelLeft, panelTop, panelWidth, panelHeight, 12);
      g.fillStyle(596782, 0.72);
      g.fillRect(originX, originY - gridSizePx, gridSizePx, gridSizePx);
      for (let i = 0; i <= GRID_MAX; i++) {
        const xPos = originX + i * cellPx;
        const yPos = originY - i * cellPx;
        const isMajor = i % 2 === 0;
        g.lineStyle(isMajor ? 1.2 : 0.7, isMajor ? 3065051 : 1463147, isMajor ? 0.34 : 0.22);
        g.beginPath();
        g.moveTo(xPos, originY);
        g.lineTo(xPos, originY - gridSizePx);
        g.strokePath();
        g.beginPath();
        g.moveTo(originX, yPos);
        g.lineTo(originX + gridSizePx, yPos);
        g.strokePath();
        if (i > 0 && (i % 2 === 0 || cellPx >= 36)) {
          const fontSize = cellPx < 24 ? "10px" : "12px";
          const lx = this.add.text(xPos, originY + 8, String(i), {
            fontFamily: '"Space Mono", monospace',
            fontSize,
            color: "#7cd7e8"
          }).setOrigin(0.5, 0).setDepth(5);
          this.gridLabels.push(lx);
          const ly = this.add.text(originX - 10, yPos, String(i), {
            fontFamily: '"Space Mono", monospace',
            fontSize,
            color: "#7cd7e8"
          }).setOrigin(1, 0.5).setDepth(5);
          this.gridLabels.push(ly);
        }
      }
      g.lineStyle(2.5, 3729663, 0.95);
      g.beginPath();
      g.moveTo(originX, originY);
      g.lineTo(originX + gridSizePx + 6, originY);
      g.strokePath();
      g.beginPath();
      g.moveTo(originX, originY);
      g.lineTo(originX, originY - gridSizePx - 6);
      g.strokePath();
      const xTag = this.add.text(originX + gridSizePx + 8, originY - 2, "x", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "14px",
        color: "#38e8ff"
      }).setOrigin(0, 0.5).setDepth(5);
      const yTag = this.add.text(originX, originY - gridSizePx - 16, "y", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "14px",
        color: "#38e8ff"
      }).setOrigin(0.5, 0.5).setDepth(5);
      this.gridLabels.push(xTag, yTag);
      g.lineStyle(2, 16765276, 0.9);
      g.strokeCircle(originX, originY, Math.max(12, cellPx * 0.42));
      g.fillStyle(16765276, 0.16);
      g.fillCircle(originX, originY, Math.max(12, cellPx * 0.42));
      const cg = this.chuteGraphics;
      cg.clear();
      const { chuteX, chuteY, chuteW, chuteH } = this.layout;
      cg.fillStyle(2625556, 0.78);
      cg.fillRoundedRect(chuteX, chuteY, chuteW, chuteH, 6);
      cg.lineStyle(1.5, 16739154, 0.65);
      cg.strokeRoundedRect(chuteX, chuteY, chuteW, chuteH, 6);
      cg.lineStyle(2, 16756290, 0.25);
      for (let sx = chuteX + 8; sx < chuteX + chuteW - 8; sx += 14) {
        cg.beginPath();
        cg.moveTo(sx, chuteY + chuteH - 3);
        cg.lineTo(sx + 8, chuteY + 3);
        cg.strokePath();
      }
      this.chuteLabel.setPosition(chuteX + chuteW / 2, chuteY + chuteH / 2);
    }
    positionStaticSprites() {
      const { originX, originY, cellPx, panelLeft, panelTop, gridSizePx } = this.layout;
      const turretTargetW = import_phaser.default.Math.Clamp(cellPx * 1.9, 54, 96);
      const turretScale = turretTargetW / 256;
      this.turretSprite.setPosition(originX, originY).setScale(turretScale);
      this.originLabel.setPosition(originX - 38, originY + 14);
      const convScale = import_phaser.default.Math.Clamp(cellPx * 2.1 / 256, 0.22, 0.42);
      this.conveyorSprite.setPosition(panelLeft + gridSizePx + 8, panelTop + 34).setScale(convScale);
    }
    getNodeLabelPlacement(pt, pos) {
      const nearTop = pt.y >= GRID_MAX - 1;
      const nearRight = pt.x >= GRID_MAX - 1;
      return {
        x: nearRight ? pos.x - 14 : pos.x + 14,
        y: nearTop ? pos.y + 14 : pos.y - 14,
        ox: nearRight ? 1 : 0,
        oy: nearTop ? 0 : 1
      };
    }
    gridToScreen(gx, gy) {
      return {
        x: this.layout.originX + gx * this.layout.cellPx,
        y: this.layout.originY - gy * this.layout.cellPx
      };
    }
    screenToGrid(sx, sy) {
      return {
        x: (sx - this.layout.originX) / this.layout.cellPx,
        y: (this.layout.originY - sy) / this.layout.cellPx
      };
    }
    isInsideGridArea(sx, sy) {
      const { panelLeft, panelTop, panelWidth, panelHeight } = this.layout;
      return sx >= panelLeft - 10 && sx <= panelLeft + panelWidth + 10 && sy >= panelTop - 10 && sy <= panelTop + panelHeight + 10;
    }
    updateAimFromScreenPoint(sx, sy) {
      const g = this.screenToGrid(sx, sy);
      const clampedX = Math.max(0.06, g.x);
      const clampedY = Math.max(0.02, g.y);
      let angle = Math.atan2(clampedY, clampedX);
      if (this.currentProblem) {
        let bestDist = Infinity;
        let snapAngle = angle;
        for (const pt of this.currentProblem.points) {
          const ptScreen = this.gridToScreen(pt.x, pt.y);
          const distPx = import_phaser.default.Math.Distance.Between(sx, sy, ptScreen.x, ptScreen.y);
          if (distPx < Math.max(22, this.layout.cellPx * 0.65) && distPx < bestDist) {
            bestDist = distPx;
            snapAngle = Math.atan2(pt.y, pt.x);
          }
        }
        angle = snapAngle;
      }
      this.aimAngleRad = import_phaser.default.Math.Clamp(angle, 0.04, Math.PI / 2 - 0.04);
      this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
    }
    startShift() {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      if (this.pendingNextTimer) {
        this.pendingNextTimer.remove(false);
        this.pendingNextTimer = null;
      }
      this.screen = "playing";
      this.score = 0;
      this.lives = MAX_LIVES;
      this.streak = 0;
      this.maxStreak = 0;
      this.wave = 1;
      this.unitInWave = 0;
      this.serialCounter = 1;
      this.machinesCleared = 0;
      this.attempts = 0;
      this.correctCount = 0;
      this.inputLocked = false;
      this.paused = false;
      this.activeLaser = null;
      this.sparks = [];
      this.pulseRings = [];
      this.clearFlyingGears();
      this.hud.setScreen("playing");
      this.hud.syncStats(this.getSnapshot());
      this.spawnNextMachine();
    }
    spawnNextMachine() {
      this.clearCurrentNodes();
      this.inputLocked = false;
      this.machineElapsedSec = 0;
      const problem = generateMachineProblem(this.wave, this.unitInWave, this.serialCounter++);
      this.currentProblem = problem;
      this.hud.setMachine(problem);
      this.hud.syncStats(this.getSnapshot());
      this.hud.updateSpeedBonus(MAX_SPEED_BONUS, MAX_SPEED_BONUS);
      const targetConvX = this.layout.panelLeft + this.layout.gridSizePx + 8;
      this.conveyorSprite.setX(targetConvX + 46).setAlpha(0.5);
      this.tweens.add({
        targets: this.conveyorSprite,
        x: targetConvX,
        alpha: 0.94,
        duration: 320,
        ease: "Cubic.Out"
      });
      const nodeScale = import_phaser.default.Math.Clamp(this.layout.cellPx * 0.72 / 256, 0.08, 0.16);
      const ringRadius = Math.max(12, this.layout.cellPx * 0.42);
      problem.points.forEach((pt, idx) => {
        const pos = this.gridToScreen(pt.x, pt.y);
        const ring = this.add.circle(pos.x, pos.y, ringRadius, 3729663, 0.12).setStrokeStyle(1.8, 3729663, 0.85).setDepth(7).setScale(0.2);
        const sprite = this.add.image(pos.x, pos.y, "data_node").setScale(nodeScale * 0.2).setDepth(8);
        const lp = this.getNodeLabelPlacement(pt, pos);
        const label = this.add.text(lp.x, lp.y, `(${formatNumber(pt.x)}, ${formatNumber(pt.y)})`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: this.layout.cellPx < 28 ? "11px" : "12px",
          color: "#e6f8ff",
          backgroundColor: "#071422cc",
          padding: { x: 4, y: 2 }
        }).setOrigin(lp.ox, lp.oy).setDepth(10).setAlpha(0);
        this.tweens.add({
          targets: sprite,
          scale: nodeScale,
          duration: 240,
          delay: idx * 70,
          ease: "Back.Out"
        });
        this.tweens.add({
          targets: ring,
          scale: 1,
          duration: 240,
          delay: idx * 70,
          ease: "Quad.Out"
        });
        this.tweens.add({
          targets: label,
          alpha: 1,
          duration: 220,
          delay: idx * 70 + 60
        });
        this.nodeVisuals.push({ point: pt, sprite, ring, label });
      });
    }
    repositionCurrentNodes() {
      const nodeScale = import_phaser.default.Math.Clamp(this.layout.cellPx * 0.72 / 256, 0.08, 0.16);
      const ringRadius = Math.max(12, this.layout.cellPx * 0.42);
      for (const nv of this.nodeVisuals) {
        const pos = this.gridToScreen(nv.point.x, nv.point.y);
        const lp = this.getNodeLabelPlacement(nv.point, pos);
        nv.sprite.setPosition(pos.x, pos.y).setScale(nodeScale);
        nv.ring.setPosition(pos.x, pos.y).setRadius(ringRadius);
        nv.label.setPosition(lp.x, lp.y).setOrigin(lp.ox, lp.oy);
      }
    }
    clearCurrentNodes() {
      for (const nv of this.nodeVisuals) {
        nv.sprite.destroy();
        nv.ring.destroy();
        nv.label.destroy();
      }
      this.nodeVisuals = [];
    }
    clearFlyingGears() {
      for (const fg of this.flyingGears) {
        fg.sprite.destroy();
      }
      this.flyingGears = [];
    }
    getCurrentSpeedBonus() {
      const ratio = Math.max(0, 1 - this.machineElapsedSec / SPEED_DECAY_SECONDS);
      return Math.round(MAX_SPEED_BONUS * ratio);
    }
    fireCurrentRay() {
      if (this.screen !== "playing" || this.inputLocked || !this.currentProblem) return;
      this.audio.playSfx("laser");
      this.attempts++;
      const problem = this.currentProblem;
      if (problem.isProportional && problem.k !== null) {
        const aligned = isRayAlignedWithProblem(problem, this.aimAngleRad);
        if (aligned) {
          const trueAngle = Math.atan(problem.k);
          this.aimAngleRad = trueAngle;
          this.activeLaser = {
            angleRad: trueAngle,
            color: 16765276,
            alpha: 1,
            life: 0,
            maxLife: 0.75
          };
          this.handleCalibrationSuccess(problem);
        } else {
          this.activeLaser = {
            angleRad: this.aimAngleRad,
            color: 16756290,
            alpha: 1,
            life: 0,
            maxLife: 0.45
          };
          this.handleFault(
            "MISALIGNED! Aim the origin ray straight through all plotted points.",
            false
          );
        }
        return;
      }
      this.activeLaser = {
        angleRad: this.aimAngleRad,
        color: 16735067,
        alpha: 1,
        life: 0,
        maxLife: 0.65
      };
      for (const nv of this.nodeVisuals) {
        const dist = pointDistanceToOriginRay(nv.point, this.aimAngleRad);
        if (dist > 0.35) {
          const pos = this.gridToScreen(nv.point.x, nv.point.y);
          this.spawnSparks(pos.x, pos.y, 16735067, 12);
          nv.ring.setStrokeStyle(2.5, 16735067, 1);
        }
      }
      this.handleFault(`FAULTY BELT! ${problem.explanation}`, true);
    }
    rejectCurrent() {
      if (this.screen !== "playing" || this.inputLocked || !this.currentProblem) return;
      this.audio.playSfx("divert");
      this.attempts++;
      const problem = this.currentProblem;
      if (!problem.isProportional) {
        this.handleDiversionSuccess(problem);
      } else {
        if (problem.k !== null) {
          const trueAngle = Math.atan(problem.k);
          this.activeLaser = {
            angleRad: trueAngle,
            color: 16765276,
            alpha: 0.9,
            life: 0,
            maxLife: 0.7
          };
        }
        this.handleFault(
          `FALSE REJECT! Machine was proportional (k = ${problem.kLabel}).`,
          true
        );
      }
    }
    handleCalibrationSuccess(problem) {
      this.inputLocked = true;
      this.correctCount++;
      this.streak++;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.machinesCleared++;
      const speedBonus = this.getCurrentSpeedBonus();
      const mult = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
      const gained = (100 + speedBonus) * mult;
      this.addScore(gained);
      this.audio.playSfx("calibrate", 1 + Math.min(0.2, this.streak * 0.02));
      this.hud.showFeedback(
        `CALIBRATED! k = ${problem.kLabel}  +${gained} GEAR PARTS`,
        "ok",
        1700
      );
      this.nodeVisuals.forEach((nv, idx) => {
        const pos = this.gridToScreen(nv.point.x, nv.point.y);
        this.time.delayedCall(idx * 90, () => {
          if (!nv.sprite.active) return;
          nv.ring.setStrokeStyle(3, 4063134, 1).setFillStyle(4063134, 0.28);
          this.pulseRings.push({
            x: pos.x,
            y: pos.y,
            radius: 10,
            maxRadius: Math.max(40, this.layout.cellPx * 1.2),
            alpha: 0.95,
            color: 4063134
          });
          this.spawnSparks(pos.x, pos.y, 4063134, 8);
          this.spawnFlyingGear(pos.x, pos.y);
        });
      });
      this.scheduleAdvance(950);
    }
    handleDiversionSuccess(problem) {
      this.inputLocked = true;
      this.correctCount++;
      this.streak++;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.machinesCleared++;
      const speedBonus = this.getCurrentSpeedBonus();
      const mult = Math.min(4, 1 + Math.floor((this.streak - 1) / 3));
      const gained = (90 + speedBonus) * mult;
      this.addScore(gained);
      this.audio.playSfx("calibrate", 0.95);
      this.hud.showFeedback(
        `DIVERTED TO CHUTE! ${problem.explanation}  +${gained}`,
        "ok",
        1900
      );
      const chuteCenterX = this.layout.chuteX + this.layout.chuteW / 2;
      const chuteCenterY = this.layout.chuteY + this.layout.chuteH / 2;
      this.pulseRings.push({
        x: chuteCenterX,
        y: chuteCenterY,
        radius: 14,
        maxRadius: 68,
        alpha: 0.9,
        color: 16756290
      });
      this.spawnSparks(chuteCenterX, chuteCenterY, 16756290, 16);
      this.spawnFlyingGear(chuteCenterX, chuteCenterY);
      for (const nv of this.nodeVisuals) {
        this.tweens.add({
          targets: [nv.sprite, nv.ring, nv.label],
          x: chuteCenterX,
          y: chuteCenterY,
          scale: 0.05,
          alpha: 0,
          duration: 420,
          ease: "Cubic.In"
        });
      }
      this.scheduleAdvance(900);
    }
    handleFault(message, advanceAfter) {
      this.audio.playSfx("fault");
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.cameras.main.shake(180, 6e-3);
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        try {
          navigator.vibrate(25);
        } catch {
        }
      }
      this.hud.syncStats(this.getSnapshot());
      this.hud.showFeedback(message, "fault", 2100);
      if (this.lives <= 0) {
        this.inputLocked = true;
        this.pendingNextTimer = this.time.delayedCall(900, () => {
          this.triggerGameOver();
        });
        return;
      }
      if (advanceAfter) {
        this.inputLocked = true;
        this.scheduleAdvance(1100);
      }
    }
    scheduleAdvance(delayMs) {
      this.hud.syncStats(this.getSnapshot());
      this.pendingNextTimer = this.time.delayedCall(delayMs, () => {
        if (this.screen !== "playing") return;
        this.unitInWave++;
        if (this.unitInWave >= UNITS_PER_WAVE) {
          this.wave++;
          this.unitInWave = 0;
          this.addScore(150);
          if (this.lives < MAX_LIVES) {
            this.lives++;
          }
          this.audio.playSfx("wave");
          this.hud.showFeedback(
            `SHIFT ${this.wave - 1} CLEARED! +150 BONUS \xB7 SHIFT ${this.wave} STARTING`,
            "info",
            2200
          );
        }
        this.spawnNextMachine();
      });
    }
    addScore(points) {
      this.score += points;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        void saveState(HIGH_SCORE_KEY, this.highScore).catch(() => {
        });
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.inputLocked = true;
      this.clearCurrentNodes();
      this.hud.showGameOver(this.getSnapshot());
      void saveState(HIGH_SCORE_KEY, this.highScore).catch(() => {
      });
    }
    toggleMute() {
      this.audio.toggleMute();
      this.hud.syncStats(this.getSnapshot());
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 140;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.3,
          color,
          size: 2 + Math.random() * 2.5
        });
      }
    }
    spawnFlyingGear(startX, startY) {
      const sprite = this.add.image(startX, startY, "gear_part").setScale(0.11).setDepth(14);
      this.flyingGears.push({
        sprite,
        startX,
        startY,
        targetX: 90,
        targetY: 28,
        t: 0,
        duration: 0.65
      });
    }
    update(_time, deltaMs) {
      const dt = Math.min(0.05, deltaMs / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      if (this.paused) return;
      if (this.screen === "title") {
        this.demoPhase += dt;
        this.aimAngleRad = Math.PI / 4 + Math.sin(this.demoPhase * 0.9) * 0.42;
      }
      if (this.screen === "playing") {
        const sweepSpeed = 1.15;
        if (this.keys.up?.isDown || this.keys.w?.isDown) {
          this.aimAngleRad = import_phaser.default.Math.Clamp(this.aimAngleRad + sweepSpeed * dt, 0.04, Math.PI / 2 - 0.04);
          this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
        } else if (this.keys.down?.isDown || this.keys.s?.isDown) {
          this.aimAngleRad = import_phaser.default.Math.Clamp(this.aimAngleRad - sweepSpeed * dt, 0.04, Math.PI / 2 - 0.04);
          this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
        }
        this.pollGamepad(dt);
        if (!this.inputLocked && this.currentProblem) {
          this.machineElapsedSec += dt;
          this.hud.updateSpeedBonus(this.getCurrentSpeedBonus(), MAX_SPEED_BONUS);
        }
        for (const nv of this.nodeVisuals) {
          nv.sprite.rotation += dt * 0.65;
        }
      }
      this.turretSprite.rotation = -this.aimAngleRad;
      this.renderRays(dt);
      this.renderEffects(dt);
    }
    pollGamepad(dt) {
      if (typeof navigator === "undefined" || typeof navigator.getGamepads !== "function") return;
      const pads = navigator.getGamepads();
      const pad = pads?.[0];
      if (!pad) return;
      const ay = pad.axes[1] ?? 0;
      if (Math.abs(ay) > 0.2) {
        this.aimAngleRad = import_phaser.default.Math.Clamp(this.aimAngleRad - ay * 1.2 * dt, 0.04, Math.PI / 2 - 0.04);
        this.hud.updateAimReadout(Math.tan(this.aimAngleRad));
      }
      const fireNow = Boolean(pad.buttons[0]?.pressed);
      const rejectNow = Boolean(pad.buttons[1]?.pressed);
      if (fireNow && !this.gamepadPrevFire) {
        this.fireCurrentRay();
      }
      if (rejectNow && !this.gamepadPrevReject) {
        this.rejectCurrent();
      }
      this.gamepadPrevFire = fireNow;
      this.gamepadPrevReject = rejectNow;
    }
    computeRayEndpoint(angleRad) {
      const dx = Math.cos(angleRad);
      const dy = Math.sin(angleRad);
      const tx = dx > 1e-5 ? GRID_MAX / dx : Infinity;
      const ty = dy > 1e-5 ? GRID_MAX / dy : Infinity;
      const t = Math.min(tx, ty);
      return this.gridToScreen(dx * t, dy * t);
    }
    renderRays(dt) {
      const ag = this.aimGraphics;
      ag.clear();
      const { originX, originY } = this.layout;
      const end = this.computeRayEndpoint(this.aimAngleRad);
      const segLen = 10;
      const gapLen = 7;
      const totalDist = import_phaser.default.Math.Distance.Between(originX, originY, end.x, end.y);
      const ux = (end.x - originX) / Math.max(1, totalDist);
      const uy = (end.y - originY) / Math.max(1, totalDist);
      ag.lineStyle(2, 16765276, this.screen === "title" ? 0.38 : 0.55);
      for (let d = 18; d < totalDist; d += segLen + gapLen) {
        const d2 = Math.min(d + segLen, totalDist);
        ag.beginPath();
        ag.moveTo(originX + ux * d, originY + uy * d);
        ag.lineTo(originX + ux * d2, originY + uy * d2);
        ag.strokePath();
      }
      if (this.activeLaser) {
        this.activeLaser.life += dt;
        const progress = this.activeLaser.life / this.activeLaser.maxLife;
        if (progress >= 1) {
          this.activeLaser = null;
        } else {
          const alpha = 1 - progress * progress;
          const beamEnd = this.computeRayEndpoint(this.activeLaser.angleRad);
          ag.lineStyle(12, this.activeLaser.color, alpha * 0.28);
          ag.beginPath();
          ag.moveTo(originX, originY);
          ag.lineTo(beamEnd.x, beamEnd.y);
          ag.strokePath();
          ag.lineStyle(5, this.activeLaser.color, alpha * 0.85);
          ag.beginPath();
          ag.moveTo(originX, originY);
          ag.lineTo(beamEnd.x, beamEnd.y);
          ag.strokePath();
          ag.lineStyle(2, 16777215, alpha);
          ag.beginPath();
          ag.moveTo(originX, originY);
          ag.lineTo(beamEnd.x, beamEnd.y);
          ag.strokePath();
        }
      }
    }
    renderEffects(dt) {
      const fg = this.fxGraphics;
      fg.clear();
      for (let i = this.pulseRings.length - 1; i >= 0; i--) {
        const r = this.pulseRings[i];
        r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8.5);
        r.alpha -= dt * 1.65;
        if (r.alpha <= 0.02) {
          this.pulseRings.splice(i, 1);
          continue;
        }
        fg.lineStyle(3, r.color, r.alpha);
        fg.strokeCircle(r.x, r.y, r.radius);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.94;
        s.vy *= 0.94;
        const alpha = 1 - s.life / s.maxLife;
        fg.fillStyle(s.color, alpha);
        fg.fillCircle(s.x, s.y, s.size * alpha);
      }
      for (let i = this.flyingGears.length - 1; i >= 0; i--) {
        const g = this.flyingGears[i];
        g.t += dt / g.duration;
        if (g.t >= 1) {
          g.sprite.destroy();
          this.flyingGears.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - g.t, 3);
        const x = import_phaser.default.Math.Linear(g.startX, g.targetX, ease);
        const y = import_phaser.default.Math.Linear(g.startY, g.targetY, ease) - Math.sin(g.t * Math.PI) * 40;
        g.sprite.setPosition(x, y).setRotation(g.t * 8).setAlpha(1 - g.t * 0.4);
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: MAX_LIVES,
        streak: this.streak,
        maxStreak: this.maxStreak,
        wave: this.wave,
        unitInWave: this.unitInWave,
        unitsPerWave: UNITS_PER_WAVE,
        machinesCleared: this.machinesCleared,
        attempts: this.attempts,
        correctCount: this.correctCount,
        muted: this.audio.isMuted(),
        player: {
          x: 0,
          y: 0,
          aimAngleRad: this.aimAngleRad,
          aimSlope: Math.tan(this.aimAngleRad)
        },
        currentMachine: this.currentProblem ? {
          id: this.currentProblem.id,
          isProportional: this.currentProblem.isProportional,
          k: this.currentProblem.k,
          representation: this.currentProblem.representation
        } : null
      };
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startShift() {
          self.startShift();
        },
        fireAt(gridX, gridY) {
          if (gridX > 0.01) {
            self.aimAngleRad = import_phaser.default.Math.Clamp(Math.atan2(gridY, gridX), 0.04, Math.PI / 2 - 0.04);
            self.hud.updateAimReadout(Math.tan(self.aimAngleRad));
          }
          self.fireCurrentRay();
        },
        rejectCurrent() {
          self.rejectCurrent();
        }
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new FoundryAudio();
    const scene = new FoundryScene(audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#09131f",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [scene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFtU0tsMi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vZm91bmRyeUF1ZGlvLnRzIiwgIi4uL3NyYy9zY2VuZXMvRm91bmRyeVNjZW5lLnRzIiwgIi4uL3NyYy9tYXRoL3Byb2JsZW1zLnRzIiwgIi4uL3NyYy91aS9odWRPdmVybGF5LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEZvdW5kcnlBdWRpbyB9IGZyb20gJy4vYXVkaW8vZm91bmRyeUF1ZGlvJztcbmltcG9ydCB7IEZvdW5kcnlTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0ZvdW5kcnlTY2VuZSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBGb3VuZHJ5QXVkaW8oKTtcbiAgY29uc3Qgc2NlbmUgPSBuZXcgRm91bmRyeVNjZW5lKGF1ZGlvKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwOTEzMWYnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcm91bmRQaXhlbHM6IGZhbHNlLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmV2ZW50cy5vbmNlKFBoYXNlci5Db3JlLkV2ZW50cy5SRUFEWSwgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9ICdsYXNlcicgfCAnY2FsaWJyYXRlJyB8ICdkaXZlcnQnIHwgJ2ZhdWx0JyB8ICd3YXZlJyB8ICdjbGljayc7XG5cbmV4cG9ydCBjbGFzcyBGb3VuZHJ5QXVkaW8ge1xuICBwcml2YXRlIHJlYWRvbmx5IG1hbmFnZXI6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdvcmlnaW5fcmF5X2ZvdW5kcnlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2ZvdW5kcnkubXAzJyxcbiAgICAgIGxhc2VyOiAnYXNzZXRzL2F1ZGlvL3NmeF9sYXNlci53YXYnLFxuICAgICAgY2FsaWJyYXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jYWxpYnJhdGUud2F2JyxcbiAgICAgIGRpdmVydDogJ2Fzc2V0cy9hdWRpby9zZnhfZGl2ZXJ0LndhdicsXG4gICAgICBmYXVsdDogJ2Fzc2V0cy9hdWRpby9zZnhfZmF1bHQud2F2JyxcbiAgICAgIHdhdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3dhdmUud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXlTZngoa2V5OiBTZnhLZXksIHJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTY3JlZW4sIEdhbWVTdGF0ZVNuYXBzaG90LCBNYWNoaW5lUHJvYmxlbSwgUG9pbnQyRCB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIEdSSURfTUFYLFxuICBmb3JtYXROdW1iZXIsXG4gIGdlbmVyYXRlTWFjaGluZVByb2JsZW0sXG4gIGlzUmF5QWxpZ25lZFdpdGhQcm9ibGVtLFxuICBwb2ludERpc3RhbmNlVG9PcmlnaW5SYXksXG59IGZyb20gJy4uL21hdGgvcHJvYmxlbXMnO1xuaW1wb3J0IHsgRm91bmRyeUF1ZGlvIH0gZnJvbSAnLi4vYXVkaW8vZm91bmRyeUF1ZGlvJztcbmltcG9ydCB7IEh1ZE92ZXJsYXkgfSBmcm9tICcuLi91aS9odWRPdmVybGF5JztcblxuaW50ZXJmYWNlIEdyaWRMYXlvdXQge1xuICBvcmlnaW5YOiBudW1iZXI7XG4gIG9yaWdpblk6IG51bWJlcjtcbiAgY2VsbFB4OiBudW1iZXI7XG4gIGdyaWRTaXplUHg6IG51bWJlcjtcbiAgcGFuZWxMZWZ0OiBudW1iZXI7XG4gIHBhbmVsVG9wOiBudW1iZXI7XG4gIHBhbmVsV2lkdGg6IG51bWJlcjtcbiAgcGFuZWxIZWlnaHQ6IG51bWJlcjtcbiAgY2h1dGVYOiBudW1iZXI7XG4gIGNodXRlWTogbnVtYmVyO1xuICBjaHV0ZVc6IG51bWJlcjtcbiAgY2h1dGVIOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBOb2RlVmlzdWFsIHtcbiAgcG9pbnQ6IFBvaW50MkQ7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICByaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG59XG5cbmludGVyZmFjZSBBY3RpdmVMYXNlciB7XG4gIGFuZ2xlUmFkOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3BhcmtQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRmx5aW5nR2VhciB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBzdGFydFg6IG51bWJlcjtcbiAgc3RhcnRZOiBudW1iZXI7XG4gIHRhcmdldFg6IG51bWJlcjtcbiAgdGFyZ2V0WTogbnVtYmVyO1xuICB0OiBudW1iZXI7XG4gIGR1cmF0aW9uOiBudW1iZXI7XG59XG5cbmNvbnN0IFVOSVRTX1BFUl9XQVZFID0gNTtcbmNvbnN0IE1BWF9MSVZFUyA9IDM7XG5jb25zdCBNQVhfU1BFRURfQk9OVVMgPSA2MDtcbmNvbnN0IFNQRUVEX0RFQ0FZX1NFQ09ORFMgPSAxNDtcbmNvbnN0IEhJR0hfU0NPUkVfS0VZID0gJ29yaWdpbl9yYXlfZm91bmRyeV9oaWdoX3Njb3JlJztcblxuZXhwb3J0IGNsYXNzIEZvdW5kcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgYXVkaW86IEZvdW5kcnlBdWRpbztcbiAgcHJpdmF0ZSBodWQhOiBIdWRPdmVybGF5O1xuXG4gIC8vIFBlcnNpc3RlbnQgdmlzdWFsIGxheWVyc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ3JpZEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNodXRlR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYWltR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBncmlkTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgb3JpZ2luTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBjaHV0ZUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSB0dXJyZXRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY29udmV5b3JTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbm9kZVZpc3VhbHM6IE5vZGVWaXN1YWxbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZUxhc2VyOiBBY3RpdmVMYXNlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZmx5aW5nR2VhcnM6IEZseWluZ0dlYXJbXSA9IFtdO1xuICBwcml2YXRlIHB1bHNlUmluZ3M6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHJhZGl1czogbnVtYmVyOyBtYXhSYWRpdXM6IG51bWJlcjsgYWxwaGE6IG51bWJlcjsgY29sb3I6IG51bWJlciB9PiA9IFtdO1xuXG4gIC8vIExheW91dFxuICBwcml2YXRlIGxheW91dDogR3JpZExheW91dCA9IHtcbiAgICBvcmlnaW5YOiAxNDAsXG4gICAgb3JpZ2luWTogNTYwLFxuICAgIGNlbGxQeDogNDAsXG4gICAgZ3JpZFNpemVQeDogNDgwLFxuICAgIHBhbmVsTGVmdDogODAsXG4gICAgcGFuZWxUb3A6IDYwLFxuICAgIHBhbmVsV2lkdGg6IDU4MCxcbiAgICBwYW5lbEhlaWdodDogNTQwLFxuICAgIGNodXRlWDogNTIwLFxuICAgIGNodXRlWTogNTUwLFxuICAgIGNodXRlVzogMTIwLFxuICAgIGNodXRlSDogNDgsXG4gIH07XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSBNQVhfTElWRVM7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBtYXhTdHJlYWsgPSAwO1xuICBwcml2YXRlIHdhdmUgPSAxO1xuICBwcml2YXRlIHVuaXRJbldhdmUgPSAwO1xuICBwcml2YXRlIHNlcmlhbENvdW50ZXIgPSAxO1xuICBwcml2YXRlIG1hY2hpbmVzQ2xlYXJlZCA9IDA7XG4gIHByaXZhdGUgYXR0ZW1wdHMgPSAwO1xuICBwcml2YXRlIGNvcnJlY3RDb3VudCA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gQ3VycmVudCBtYWNoaW5lICYgdGltaW5nXG4gIHByaXZhdGUgY3VycmVudFByb2JsZW06IE1hY2hpbmVQcm9ibGVtIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbWFjaGluZUVsYXBzZWRTZWMgPSAwO1xuICBwcml2YXRlIGlucHV0TG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcGVuZGluZ05leHRUaW1lcjogUGhhc2VyLlRpbWUuVGltZXJFdmVudCB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEFpbSBzdGF0ZSAoZmlyc3QgcXVhZHJhbnQgbWF0aCBhbmdsZTogMCA9ICtYIHJpZ2h0LCBQSS8yID0gK1kgdXApXG4gIHByaXZhdGUgYWltQW5nbGVSYWQgPSBNYXRoLlBJIC8gNDtcbiAgcHJpdmF0ZSBkZW1vUGhhc2UgPSAwO1xuICBwcml2YXRlIGlzUG9pbnRlckRvd25PbkdyaWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBrZXlzOiB7XG4gICAgdXA/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIGRvd24/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHc/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHM/OiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICAgIHNwYWNlPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICByPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgICBlbnRlcj86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gICAgbT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIH0gPSB7fTtcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldkZpcmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBnYW1lcGFkUHJldlJlamVjdCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogRm91bmRyeUF1ZGlvKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdGb3VuZHJ5U2NlbmUnIH0pO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZm91bmRyeV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvZm91bmRyeV9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2VuZ2luZWVyX3R1cnJldCcsICdhc3NldHMvc3ByaXRlcy9lbmdpbmVlcl90dXJyZXQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkYXRhX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvZGF0YV9ub2RlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ2Vhcl9wYXJ0JywgJ2Fzc2V0cy9zcHJpdGVzL2dlYXJfcGFydC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbnZleW9yX3VuaXQnLCAnYXNzZXRzL3Nwcml0ZXMvY29udmV5b3JfdW5pdC5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBzY2VuZSBzdGF0ZSBzYWZlbHlcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5pbnB1dExvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5ub2RlVmlzdWFscyA9IFtdO1xuICAgIHRoaXMuZ3JpZExhYmVscyA9IFtdO1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy5mbHlpbmdHZWFycyA9IFtdO1xuICAgIHRoaXMucHVsc2VSaW5ncyA9IFtdO1xuICAgIHRoaXMuYWN0aXZlTGFzZXIgPSBudWxsO1xuICAgIHRoaXMucGVuZGluZ05leHRUaW1lciA9IG51bGw7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGNvdmVyXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2ZvdW5kcnlfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gR3JhcGhpY3MgbGF5ZXJzXG4gICAgdGhpcy5ncmlkR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuY2h1dGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMyk7XG4gICAgdGhpcy5haW1HcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5meEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMik7XG5cbiAgICAvLyAzLiBDb252ZXlvciBtYWNoaW5lIGNoYXNzaXMgKHNsaWRlcyBpbiBhdCB0b3AtbGVmdC9ib3R0b20gb2YgYmx1ZXByaW50IGZyYW1lKVxuICAgIHRoaXMuY29udmV5b3JTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29udmV5b3JfdW5pdCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNCkuc2V0QWxwaGEoMC45Mik7XG5cbiAgICAvLyA0LiBFbmdpbmVlciBsYXNlciBvcmlnaW4tc2lnaHQgdHVycmV0IGFuY2hvcmVkIGF0ICgwLCAwKVxuICAgIC8vIGVuZ2luZWVyX3R1cnJldC5wbmcgaXMgMjU2eDEyOCwgdHVycmV0IHBpdm90IG5lYXIgKDAuNDYsIDAuNSksIGxlbnMgZmFjaW5nIHJpZ2h0IChhbmdsZSAwKVxuICAgIHRoaXMudHVycmV0U3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2VuZ2luZWVyX3R1cnJldCcpLnNldE9yaWdpbigwLjQ2LCAwLjUpLnNldERlcHRoKDkpO1xuXG4gICAgLy8gNS4gT3JpZ2luICYgQ2h1dGUgbGFiZWxzXG4gICAgdGhpcy5vcmlnaW5MYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnT1JJR0lOICgwLDApJywge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDE1YycsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwOTE1MjRjYycsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICB0aGlzLmNodXRlTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1JFSkVDVElPTiBDSFVURScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmY5Njc4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDUpO1xuXG4gICAgLy8gNi4gSW5pdGlhbGl6ZSBIVUQgb3ZlcmxheVxuICAgIHRoaXMuaHVkID0gbmV3IEh1ZE92ZXJsYXkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydFNoaWZ0KCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRTaGlmdCgpLFxuICAgICAgb25SZWplY3Q6ICgpID0+IHRoaXMucmVqZWN0Q3VycmVudCgpLFxuICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLnRvZ2dsZU11dGUoKSxcbiAgICB9KTtcbiAgICB0aGlzLmh1ZC5zZXRTY3JlZW4oJ3RpdGxlJyk7XG5cbiAgICAvLyA3LiBDb21wdXRlIHJlc3BvbnNpdmUgbGF5b3V0ICYgZHJhdyBzdGF0aWMgYmx1ZXByaW50IGdyaWRcbiAgICB0aGlzLnJlY29tcHV0ZUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMucmVjb21wdXRlTGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIDguIFNldHVwIGlucHV0IChwb2ludGVyLCBrZXlib2FyZCwgcHJldmVudCBjb250ZXh0IG1lbnUgZm9yIHJpZ2h0LWNsaWNrIHJlamVjdClcbiAgICB0aGlzLnNldHVwSW5wdXQoKTtcblxuICAgIC8vIDkuIEh5ZHJhdGUgaGlnaCBzY29yZSAmIHJlZ2lzdGVyIGF1dG8tc2F2ZVxuICAgIHZvaWQgdGhpcy5oeWRyYXRlUGVyc2lzdGVuY2UoKTtcblxuICAgIC8vIDEwLiBSZWdpc3RlciB3aW5kb3cuZ2FtZSBkZWJ1Zy9wbGF5dGVzdCBoYW5kbGVcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyAxMS4gUHJlbG9hZCBhdWRpbyBhc3NldHMgaW4gYmFja2dyb3VuZFxuICAgIHZvaWQgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKSB7XG4gICAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlUGVyc2lzdGVuY2UoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPG51bWJlcj4oSElHSF9TQ09SRV9LRVksIDApO1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShzYXZlZCkgJiYgc2F2ZWQgPiAwKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIE1hdGguZmxvb3Ioc2F2ZWQpKTtcbiAgICAgICAgdGhpcy5odWQuc3luY1N0YXRzKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgc3RvcmFnZSBmYWlsdXJlXG4gICAgfVxuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7IFtISUdIX1NDT1JFX0tFWV06IHRoaXMuaGlnaFNjb3JlIH0pLFxuICAgICAgeyBpbnRlcnZhbE1zOiAxNTAwMCB9LFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwSW5wdXQoKTogdm9pZCB7XG4gICAgLy8gRGlzYWJsZSByaWdodC1jbGljayBjb250ZXh0IG1lbnUgb24gY2FudmFzIHNvIHJpZ2h0LWNsaWNrIGNhbiByZWplY3QgY2xlYW5seVxuICAgIHRoaXMuaW5wdXQubW91c2U/LmRpc2FibGVDb250ZXh0TWVudSgpO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGF1c2VkKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5pc0luc2lkZUdyaWRBcmVhKHBvaW50ZXIueCwgcG9pbnRlci55KSkge1xuICAgICAgICB0aGlzLnVwZGF0ZUFpbUZyb21TY3JlZW5Qb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5pbnB1dExvY2tlZCkgcmV0dXJuO1xuXG4gICAgICBpZiAocG9pbnRlci5yaWdodEJ1dHRvbkRvd24oKSkge1xuICAgICAgICB0aGlzLnJlamVjdEN1cnJlbnQoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5pc0luc2lkZUdyaWRBcmVhKHBvaW50ZXIueCwgcG9pbnRlci55KSkge1xuICAgICAgICB0aGlzLnVwZGF0ZUFpbUZyb21TY3JlZW5Qb2ludChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICAgIGlmIChwb2ludGVyLndhc1RvdWNoKSB7XG4gICAgICAgICAgdGhpcy5pc1BvaW50ZXJEb3duT25HcmlkID0gdHJ1ZTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmZpcmVDdXJyZW50UmF5KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5pbnB1dExvY2tlZCkge1xuICAgICAgICB0aGlzLmlzUG9pbnRlckRvd25PbkdyaWQgPSBmYWxzZTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaXNQb2ludGVyRG93bk9uR3JpZCAmJiBwb2ludGVyLndhc1RvdWNoKSB7XG4gICAgICAgIHRoaXMuaXNQb2ludGVyRG93bk9uR3JpZCA9IGZhbHNlO1xuICAgICAgICBpZiAodGhpcy5pc0luc2lkZUdyaWRBcmVhKHBvaW50ZXIueCwgcG9pbnRlci55KSkge1xuICAgICAgICAgIHRoaXMudXBkYXRlQWltRnJvbVNjcmVlblBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgICAgICB0aGlzLmZpcmVDdXJyZW50UmF5KCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmtleXMgPSB7XG4gICAgICAgIHVwOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVVApLFxuICAgICAgICBkb3duOiB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRE9XTiksXG4gICAgICAgIHc6IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKSxcbiAgICAgICAgczogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlMpLFxuICAgICAgICBzcGFjZTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlNQQUNFKSxcbiAgICAgICAgcjogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlIpLFxuICAgICAgICBlbnRlcjogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkVOVEVSKSxcbiAgICAgICAgbTogdGhpcy5pbnB1dC5rZXlib2FyZC5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLk0pLFxuICAgICAgfTtcblxuICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZC5vbigna2V5ZG93bi1TUEFDRScsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB0aGlzLnJlamVjdEN1cnJlbnQoKTtcbiAgICAgIH0pO1xuICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZC5vbigna2V5ZG93bi1SJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWQpIHRoaXMucmVqZWN0Q3VycmVudCgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmlucHV0LmtleWJvYXJkLm9uKCdrZXlkb3duLUVOVEVSJywgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgfHwgdGhpcy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnBhdXNlZCkge1xuICAgICAgICAgIHRoaXMuZmlyZUN1cnJlbnRSYXkoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgICB0aGlzLmlucHV0LmtleWJvYXJkLm9uKCdrZXlkb3duLU0nLCAoKSA9PiB7XG4gICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWNvbXB1dGVMYXlvdXQodmlld1c6IG51bWJlciwgdmlld0g6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSBNYXRoLm1heCgzMjAsIHZpZXdXKTtcbiAgICBjb25zdCBoID0gTWF0aC5tYXgoMjQwLCB2aWV3SCk7XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGltYWdlIHNtb290aGx5XG4gICAgY29uc3QgYmdUZXggPSB0aGlzLnRleHR1cmVzLmdldCgnZm91bmRyeV9iZycpLmdldFNvdXJjZUltYWdlKCk7XG4gICAgaWYgKGJnVGV4ICYmIGJnVGV4LndpZHRoID4gMCAmJiBiZ1RleC5oZWlnaHQgPiAwKSB7XG4gICAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyBiZ1RleC53aWR0aCwgaCAvIGJnVGV4LmhlaWdodCk7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgbWFyZ2lucyA9IHRoaXMuaHVkLmdldFJlc2VydmVkTWFyZ2lucyh3LCBoKTtcbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMjAsIHcgLSBtYXJnaW5zLmxlZnQgLSBtYXJnaW5zLnJpZ2h0KTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgxODAsIGggLSBtYXJnaW5zLnRvcCAtIG1hcmdpbnMuYm90dG9tKTtcblxuICAgIC8vIExlYXZlIGlubmVyIHBhZGRpbmcgZm9yIGF4aXMgdGljayBudW1iZXJzICYgb3JpZ2luIHR1cnJldCBjbGVhcmFuY2VcbiAgICBjb25zdCBwYWRMZWZ0ID0gNDg7XG4gICAgY29uc3QgcGFkQm90dG9tID0gNDA7XG4gICAgY29uc3QgcGFkVG9wID0gMjI7XG4gICAgY29uc3QgcGFkUmlnaHQgPSAyNDtcblxuICAgIGNvbnN0IG1heEdyaWRXID0gTWF0aC5tYXgoMTQwLCBhdmFpbFcgLSBwYWRMZWZ0IC0gcGFkUmlnaHQpO1xuICAgIGNvbnN0IG1heEdyaWRIID0gTWF0aC5tYXgoMTQwLCBhdmFpbEggLSBwYWRUb3AgLSBwYWRCb3R0b20pO1xuICAgIGNvbnN0IGdyaWRTaXplUHggPSBNYXRoLmZsb29yKE1hdGgubWluKG1heEdyaWRXLCBtYXhHcmlkSCkpO1xuICAgIGNvbnN0IGNlbGxQeCA9IGdyaWRTaXplUHggLyBHUklEX01BWDtcblxuICAgIGNvbnN0IHRvdGFsQm94VyA9IGdyaWRTaXplUHggKyBwYWRMZWZ0ICsgcGFkUmlnaHQ7XG4gICAgY29uc3QgdG90YWxCb3hIID0gZ3JpZFNpemVQeCArIHBhZFRvcCArIHBhZEJvdHRvbTtcbiAgICBjb25zdCBwYW5lbExlZnQgPSBNYXRoLnJvdW5kKG1hcmdpbnMubGVmdCArIChhdmFpbFcgLSB0b3RhbEJveFcpIC8gMik7XG4gICAgY29uc3QgcGFuZWxUb3AgPSBNYXRoLnJvdW5kKG1hcmdpbnMudG9wICsgKGF2YWlsSCAtIHRvdGFsQm94SCkgLyAyKTtcblxuICAgIGNvbnN0IG9yaWdpblggPSBNYXRoLnJvdW5kKHBhbmVsTGVmdCArIHBhZExlZnQpO1xuICAgIGNvbnN0IG9yaWdpblkgPSBNYXRoLnJvdW5kKHBhbmVsVG9wICsgcGFkVG9wICsgZ3JpZFNpemVQeCk7XG5cbiAgICBjb25zdCBjaHV0ZVcgPSBNYXRoLm1pbigxMzYsIE1hdGgubWF4KDkyLCBncmlkU2l6ZVB4ICogMC4yOCkpO1xuICAgIGNvbnN0IGNodXRlSCA9IE1hdGgubWluKDQwLCBNYXRoLm1heCgyOCwgY2VsbFB4ICogMC45NSkpO1xuICAgIGNvbnN0IGNodXRlWCA9IG9yaWdpblggKyBncmlkU2l6ZVB4IC0gY2h1dGVXIC0gNDtcbiAgICBjb25zdCBjaHV0ZVkgPSBvcmlnaW5ZIC0gY2h1dGVIIC0gNDtcblxuICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgb3JpZ2luWCxcbiAgICAgIG9yaWdpblksXG4gICAgICBjZWxsUHgsXG4gICAgICBncmlkU2l6ZVB4LFxuICAgICAgcGFuZWxMZWZ0LFxuICAgICAgcGFuZWxUb3AsXG4gICAgICBwYW5lbFdpZHRoOiB0b3RhbEJveFcsXG4gICAgICBwYW5lbEhlaWdodDogdG90YWxCb3hILFxuICAgICAgY2h1dGVYLFxuICAgICAgY2h1dGVZLFxuICAgICAgY2h1dGVXLFxuICAgICAgY2h1dGVILFxuICAgIH07XG5cbiAgICB0aGlzLmRyYXdCbHVlcHJpbnRHcmlkKCk7XG4gICAgdGhpcy5wb3NpdGlvblN0YXRpY1Nwcml0ZXMoKTtcbiAgICB0aGlzLnJlcG9zaXRpb25DdXJyZW50Tm9kZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JsdWVwcmludEdyaWQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ3JpZEdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIENsZWFyIG9sZCBheGlzIGxhYmVsc1xuICAgIGZvciAoY29uc3QgbGJsIG9mIHRoaXMuZ3JpZExhYmVscykgbGJsLmRlc3Ryb3koKTtcbiAgICB0aGlzLmdyaWRMYWJlbHMgPSBbXTtcblxuICAgIGNvbnN0IHsgb3JpZ2luWCwgb3JpZ2luWSwgY2VsbFB4LCBncmlkU2l6ZVB4LCBwYW5lbExlZnQsIHBhbmVsVG9wLCBwYW5lbFdpZHRoLCBwYW5lbEhlaWdodCB9ID0gdGhpcy5sYXlvdXQ7XG5cbiAgICAvLyBCbHVlcHJpbnQgc2xhdGUgYmFja2Ryb3AgcGxhdGVcbiAgICBnLmZpbGxTdHlsZSgweDA3MTQyMiwgMC44OCk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocGFuZWxMZWZ0LCBwYW5lbFRvcCwgcGFuZWxXaWR0aCwgcGFuZWxIZWlnaHQsIDEyKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDI2OWJiMywgMC42NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChwYW5lbExlZnQsIHBhbmVsVG9wLCBwYW5lbFdpZHRoLCBwYW5lbEhlaWdodCwgMTIpO1xuXG4gICAgLy8gSW5uZXIgY29vcmRpbmF0ZSBhcmVhIHN1YnRsZSBmaWxsXG4gICAgZy5maWxsU3R5bGUoMHgwOTFiMmUsIDAuNzIpO1xuICAgIGcuZmlsbFJlY3Qob3JpZ2luWCwgb3JpZ2luWSAtIGdyaWRTaXplUHgsIGdyaWRTaXplUHgsIGdyaWRTaXplUHgpO1xuXG4gICAgLy8gR3JpZCBsaW5lc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IEdSSURfTUFYOyBpKyspIHtcbiAgICAgIGNvbnN0IHhQb3MgPSBvcmlnaW5YICsgaSAqIGNlbGxQeDtcbiAgICAgIGNvbnN0IHlQb3MgPSBvcmlnaW5ZIC0gaSAqIGNlbGxQeDtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBpICUgMiA9PT0gMDtcblxuICAgICAgZy5saW5lU3R5bGUoaXNNYWpvciA/IDEuMiA6IDAuNywgaXNNYWpvciA/IDB4MmVjNGRiIDogMHgxNjUzNmIsIGlzTWFqb3IgPyAwLjM0IDogMC4yMik7XG4gICAgICAvLyBWZXJ0aWNhbFxuICAgICAgZy5iZWdpblBhdGgoKTtcbiAgICAgIGcubW92ZVRvKHhQb3MsIG9yaWdpblkpO1xuICAgICAgZy5saW5lVG8oeFBvcywgb3JpZ2luWSAtIGdyaWRTaXplUHgpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICAvLyBIb3Jpem9udGFsXG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZy5tb3ZlVG8ob3JpZ2luWCwgeVBvcyk7XG4gICAgICBnLmxpbmVUbyhvcmlnaW5YICsgZ3JpZFNpemVQeCwgeVBvcyk7XG4gICAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgICAgLy8gQXhpcyB0aWNrcyAmIG51bWVyaWMgbGFiZWxzIGV2ZXJ5IDIgdW5pdHMgKGFuZCAwKVxuICAgICAgaWYgKGkgPiAwICYmIChpICUgMiA9PT0gMCB8fCBjZWxsUHggPj0gMzYpKSB7XG4gICAgICAgIGNvbnN0IGZvbnRTaXplID0gY2VsbFB4IDwgMjQgPyAnMTBweCcgOiAnMTJweCc7XG4gICAgICAgIGNvbnN0IGx4ID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dCh4UG9zLCBvcmlnaW5ZICsgOCwgU3RyaW5nKGkpLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZSxcbiAgICAgICAgICAgIGNvbG9yOiAnIzdjZDdlOCcsXG4gICAgICAgICAgfSlcbiAgICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgICAuc2V0RGVwdGgoNSk7XG4gICAgICAgIHRoaXMuZ3JpZExhYmVscy5wdXNoKGx4KTtcblxuICAgICAgICBjb25zdCBseSA9IHRoaXMuYWRkXG4gICAgICAgICAgLnRleHQob3JpZ2luWCAtIDEwLCB5UG9zLCBTdHJpbmcoaSksIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplLFxuICAgICAgICAgICAgY29sb3I6ICcjN2NkN2U4JyxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgICAgIC5zZXREZXB0aCg1KTtcbiAgICAgICAgdGhpcy5ncmlkTGFiZWxzLnB1c2gobHkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENyaXNwIGdsb3dpbmcgWCBhbmQgWSBheGVzXG4gICAgZy5saW5lU3R5bGUoMi41LCAweDM4ZThmZiwgMC45NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICBnLmxpbmVUbyhvcmlnaW5YICsgZ3JpZFNpemVQeCArIDYsIG9yaWdpblkpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICBnLmxpbmVUbyhvcmlnaW5YLCBvcmlnaW5ZIC0gZ3JpZFNpemVQeCAtIDYpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gQXhpcyBsZXR0ZXIgYmFkZ2VzXG4gICAgY29uc3QgeFRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dChvcmlnaW5YICsgZ3JpZFNpemVQeCArIDgsIG9yaWdpblkgLSAyLCAneCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyMzOGU4ZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDUpO1xuICAgIGNvbnN0IHlUYWcgPSB0aGlzLmFkZFxuICAgICAgLnRleHQob3JpZ2luWCwgb3JpZ2luWSAtIGdyaWRTaXplUHggLSAxNiwgJ3knLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgY29sb3I6ICcjMzhlOGZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZ3JpZExhYmVscy5wdXNoKHhUYWcsIHlUYWcpO1xuXG4gICAgLy8gSGlnaGxpZ2h0ZWQgT3JpZ2luICgwLDApIGVtaXR0ZXIgcGVkZXN0YWxcbiAgICBnLmxpbmVTdHlsZSgyLCAweGZmZDE1YywgMC45KTtcbiAgICBnLnN0cm9rZUNpcmNsZShvcmlnaW5YLCBvcmlnaW5ZLCBNYXRoLm1heCgxMiwgY2VsbFB4ICogMC40MikpO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZkMTVjLCAwLjE2KTtcbiAgICBnLmZpbGxDaXJjbGUob3JpZ2luWCwgb3JpZ2luWSwgTWF0aC5tYXgoMTIsIGNlbGxQeCAqIDAuNDIpKTtcblxuICAgIC8vIFJlamVjdGlvbiBiYXkgY2h1dGUgaW5kaWNhdG9yIGluIGxvd2VyLXJpZ2h0IGNvcm5lciBvZiBncmlkXG4gICAgY29uc3QgY2cgPSB0aGlzLmNodXRlR3JhcGhpY3M7XG4gICAgY2cuY2xlYXIoKTtcbiAgICBjb25zdCB7IGNodXRlWCwgY2h1dGVZLCBjaHV0ZVcsIGNodXRlSCB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY2cuZmlsbFN0eWxlKDB4MjgxMDE0LCAwLjc4KTtcbiAgICBjZy5maWxsUm91bmRlZFJlY3QoY2h1dGVYLCBjaHV0ZVksIGNodXRlVywgY2h1dGVILCA2KTtcbiAgICBjZy5saW5lU3R5bGUoMS41LCAweGZmNmI1MiwgMC42NSk7XG4gICAgY2cuc3Ryb2tlUm91bmRlZFJlY3QoY2h1dGVYLCBjaHV0ZVksIGNodXRlVywgY2h1dGVILCA2KTtcbiAgICAvLyBIYXphcmQgZGlhZ29uYWwgc3RyaXBlc1xuICAgIGNnLmxpbmVTdHlsZSgyLCAweGZmYWU0MiwgMC4yNSk7XG4gICAgZm9yIChsZXQgc3ggPSBjaHV0ZVggKyA4OyBzeCA8IGNodXRlWCArIGNodXRlVyAtIDg7IHN4ICs9IDE0KSB7XG4gICAgICBjZy5iZWdpblBhdGgoKTtcbiAgICAgIGNnLm1vdmVUbyhzeCwgY2h1dGVZICsgY2h1dGVIIC0gMyk7XG4gICAgICBjZy5saW5lVG8oc3ggKyA4LCBjaHV0ZVkgKyAzKTtcbiAgICAgIGNnLnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gICAgdGhpcy5jaHV0ZUxhYmVsLnNldFBvc2l0aW9uKGNodXRlWCArIGNodXRlVyAvIDIsIGNodXRlWSArIGNodXRlSCAvIDIpO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvblN0YXRpY1Nwcml0ZXMoKTogdm9pZCB7XG4gICAgY29uc3QgeyBvcmlnaW5YLCBvcmlnaW5ZLCBjZWxsUHgsIHBhbmVsTGVmdCwgcGFuZWxUb3AsIGdyaWRTaXplUHggfSA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gUG9zaXRpb24gdHVycmV0IHJpZ2h0IGF0ICgwLCAwKVxuICAgIGNvbnN0IHR1cnJldFRhcmdldFcgPSBQaGFzZXIuTWF0aC5DbGFtcChjZWxsUHggKiAxLjksIDU0LCA5Nik7XG4gICAgY29uc3QgdHVycmV0U2NhbGUgPSB0dXJyZXRUYXJnZXRXIC8gMjU2O1xuICAgIHRoaXMudHVycmV0U3ByaXRlLnNldFBvc2l0aW9uKG9yaWdpblgsIG9yaWdpblkpLnNldFNjYWxlKHR1cnJldFNjYWxlKTtcblxuICAgIC8vIE9yaWdpbiBsYWJlbCB0dWNrZWQgbmVhdGx5IGJlbG93LWxlZnQgb2YgKDAsMClcbiAgICB0aGlzLm9yaWdpbkxhYmVsLnNldFBvc2l0aW9uKG9yaWdpblggLSAzOCwgb3JpZ2luWSArIDE0KTtcblxuICAgIC8vIENvbnZleW9yIHVuaXQgZG9ja2VkIGFsb25nIHRvcC1yaWdodCBvZiB0aGUgYmx1ZXByaW50IGhlYWRlclxuICAgIGNvbnN0IGNvbnZTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChjZWxsUHggKiAyLjEpIC8gMjU2LCAwLjIyLCAwLjQyKTtcbiAgICB0aGlzLmNvbnZleW9yU3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24ocGFuZWxMZWZ0ICsgZ3JpZFNpemVQeCArIDgsIHBhbmVsVG9wICsgMzQpXG4gICAgICAuc2V0U2NhbGUoY29udlNjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Tm9kZUxhYmVsUGxhY2VtZW50KHB0OiBQb2ludDJELCBwb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSk6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IG94OiBudW1iZXI7IG95OiBudW1iZXIgfSB7XG4gICAgY29uc3QgbmVhclRvcCA9IHB0LnkgPj0gR1JJRF9NQVggLSAxO1xuICAgIGNvbnN0IG5lYXJSaWdodCA9IHB0LnggPj0gR1JJRF9NQVggLSAxO1xuICAgIHJldHVybiB7XG4gICAgICB4OiBuZWFyUmlnaHQgPyBwb3MueCAtIDE0IDogcG9zLnggKyAxNCxcbiAgICAgIHk6IG5lYXJUb3AgPyBwb3MueSArIDE0IDogcG9zLnkgLSAxNCxcbiAgICAgIG94OiBuZWFyUmlnaHQgPyAxIDogMCxcbiAgICAgIG95OiBuZWFyVG9wID8gMCA6IDEsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ3JpZFRvU2NyZWVuKGd4OiBudW1iZXIsIGd5OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIHJldHVybiB7XG4gICAgICB4OiB0aGlzLmxheW91dC5vcmlnaW5YICsgZ3ggKiB0aGlzLmxheW91dC5jZWxsUHgsXG4gICAgICB5OiB0aGlzLmxheW91dC5vcmlnaW5ZIC0gZ3kgKiB0aGlzLmxheW91dC5jZWxsUHgsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc2NyZWVuVG9HcmlkKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiBQb2ludDJEIHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogKHN4IC0gdGhpcy5sYXlvdXQub3JpZ2luWCkgLyB0aGlzLmxheW91dC5jZWxsUHgsXG4gICAgICB5OiAodGhpcy5sYXlvdXQub3JpZ2luWSAtIHN5KSAvIHRoaXMubGF5b3V0LmNlbGxQeCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBpc0luc2lkZUdyaWRBcmVhKHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCB7IHBhbmVsTGVmdCwgcGFuZWxUb3AsIHBhbmVsV2lkdGgsIHBhbmVsSGVpZ2h0IH0gPSB0aGlzLmxheW91dDtcbiAgICByZXR1cm4gKFxuICAgICAgc3ggPj0gcGFuZWxMZWZ0IC0gMTAgJiZcbiAgICAgIHN4IDw9IHBhbmVsTGVmdCArIHBhbmVsV2lkdGggKyAxMCAmJlxuICAgICAgc3kgPj0gcGFuZWxUb3AgLSAxMCAmJlxuICAgICAgc3kgPD0gcGFuZWxUb3AgKyBwYW5lbEhlaWdodCArIDEwXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQWltRnJvbVNjcmVlblBvaW50KHN4OiBudW1iZXIsIHN5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5zY3JlZW5Ub0dyaWQoc3gsIHN5KTtcbiAgICBjb25zdCBjbGFtcGVkWCA9IE1hdGgubWF4KDAuMDYsIGcueCk7XG4gICAgY29uc3QgY2xhbXBlZFkgPSBNYXRoLm1heCgwLjAyLCBnLnkpO1xuICAgIGxldCBhbmdsZSA9IE1hdGguYXRhbjIoY2xhbXBlZFksIGNsYW1wZWRYKTtcblxuICAgIC8vIEdlbnRsZSBtYWduZXRpYyBzbmFwIHdoZW4gYWltaW5nIGRpcmVjdGx5IG5lYXIgYSBwbG90dGVkIGRhdGEgbm9kZVxuICAgIGlmICh0aGlzLmN1cnJlbnRQcm9ibGVtKSB7XG4gICAgICBsZXQgYmVzdERpc3QgPSBJbmZpbml0eTtcbiAgICAgIGxldCBzbmFwQW5nbGUgPSBhbmdsZTtcbiAgICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5jdXJyZW50UHJvYmxlbS5wb2ludHMpIHtcbiAgICAgICAgY29uc3QgcHRTY3JlZW4gPSB0aGlzLmdyaWRUb1NjcmVlbihwdC54LCBwdC55KTtcbiAgICAgICAgY29uc3QgZGlzdFB4ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihzeCwgc3ksIHB0U2NyZWVuLngsIHB0U2NyZWVuLnkpO1xuICAgICAgICBpZiAoZGlzdFB4IDwgTWF0aC5tYXgoMjIsIHRoaXMubGF5b3V0LmNlbGxQeCAqIDAuNjUpICYmIGRpc3RQeCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkaXN0UHg7XG4gICAgICAgICAgc25hcEFuZ2xlID0gTWF0aC5hdGFuMihwdC55LCBwdC54KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgYW5nbGUgPSBzbmFwQW5nbGU7XG4gICAgfVxuXG4gICAgdGhpcy5haW1BbmdsZVJhZCA9IFBoYXNlci5NYXRoLkNsYW1wKGFuZ2xlLCAwLjA0LCBNYXRoLlBJIC8gMiAtIDAuMDQpO1xuICAgIHRoaXMuaHVkLnVwZGF0ZUFpbVJlYWRvdXQoTWF0aC50YW4odGhpcy5haW1BbmdsZVJhZCkpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpY2snKTtcblxuICAgIGlmICh0aGlzLnBlbmRpbmdOZXh0VGltZXIpIHtcbiAgICAgIHRoaXMucGVuZGluZ05leHRUaW1lci5yZW1vdmUoZmFsc2UpO1xuICAgICAgdGhpcy5wZW5kaW5nTmV4dFRpbWVyID0gbnVsbDtcbiAgICB9XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTUFYX0xJVkVTO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLm1heFN0cmVhayA9IDA7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLnVuaXRJbldhdmUgPSAwO1xuICAgIHRoaXMuc2VyaWFsQ291bnRlciA9IDE7XG4gICAgdGhpcy5tYWNoaW5lc0NsZWFyZWQgPSAwO1xuICAgIHRoaXMuYXR0ZW1wdHMgPSAwO1xuICAgIHRoaXMuY29ycmVjdENvdW50ID0gMDtcbiAgICB0aGlzLmlucHV0TG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmFjdGl2ZUxhc2VyID0gbnVsbDtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMucHVsc2VSaW5ncyA9IFtdO1xuICAgIHRoaXMuY2xlYXJGbHlpbmdHZWFycygpO1xuXG4gICAgdGhpcy5odWQuc2V0U2NyZWVuKCdwbGF5aW5nJyk7XG4gICAgdGhpcy5odWQuc3luY1N0YXRzKHRoaXMuZ2V0U25hcHNob3QoKSk7XG4gICAgdGhpcy5zcGF3bk5leHRNYWNoaW5lKCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduTmV4dE1hY2hpbmUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckN1cnJlbnROb2RlcygpO1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLm1hY2hpbmVFbGFwc2VkU2VjID0gMDtcblxuICAgIGNvbnN0IHByb2JsZW0gPSBnZW5lcmF0ZU1hY2hpbmVQcm9ibGVtKHRoaXMud2F2ZSwgdGhpcy51bml0SW5XYXZlLCB0aGlzLnNlcmlhbENvdW50ZXIrKyk7XG4gICAgdGhpcy5jdXJyZW50UHJvYmxlbSA9IHByb2JsZW07XG4gICAgdGhpcy5odWQuc2V0TWFjaGluZShwcm9ibGVtKTtcbiAgICB0aGlzLmh1ZC5zeW5jU3RhdHModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICB0aGlzLmh1ZC51cGRhdGVTcGVlZEJvbnVzKE1BWF9TUEVFRF9CT05VUywgTUFYX1NQRUVEX0JPTlVTKTtcblxuICAgIC8vIEFuaW1hdGUgY29udmV5b3IgYXJyaXZhbCBwdWxzZVxuICAgIGNvbnN0IHRhcmdldENvbnZYID0gdGhpcy5sYXlvdXQucGFuZWxMZWZ0ICsgdGhpcy5sYXlvdXQuZ3JpZFNpemVQeCArIDg7XG4gICAgdGhpcy5jb252ZXlvclNwcml0ZS5zZXRYKHRhcmdldENvbnZYICsgNDYpLnNldEFscGhhKDAuNSk7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMuY29udmV5b3JTcHJpdGUsXG4gICAgICB4OiB0YXJnZXRDb252WCxcbiAgICAgIGFscGhhOiAwLjk0LFxuICAgICAgZHVyYXRpb246IDMyMCxcbiAgICAgIGVhc2U6ICdDdWJpYy5PdXQnLFxuICAgIH0pO1xuXG4gICAgLy8gU3Bhd24gcGxvdHRlZCBkYXRhIG5vZGVzIG9uIHRoZSBibHVlcHJpbnQgZ3JpZFxuICAgIGNvbnN0IG5vZGVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKCh0aGlzLmxheW91dC5jZWxsUHggKiAwLjcyKSAvIDI1NiwgMC4wOCwgMC4xNik7XG4gICAgY29uc3QgcmluZ1JhZGl1cyA9IE1hdGgubWF4KDEyLCB0aGlzLmxheW91dC5jZWxsUHggKiAwLjQyKTtcblxuICAgIHByb2JsZW0ucG9pbnRzLmZvckVhY2goKHB0LCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKHB0LngsIHB0LnkpO1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUocG9zLngsIHBvcy55LCByaW5nUmFkaXVzLCAweDM4ZThmZiwgMC4xMilcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEuOCwgMHgzOGU4ZmYsIDAuODUpXG4gICAgICAgIC5zZXREZXB0aCg3KVxuICAgICAgICAuc2V0U2NhbGUoMC4yKTtcblxuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHBvcy54LCBwb3MueSwgJ2RhdGFfbm9kZScpXG4gICAgICAgIC5zZXRTY2FsZShub2RlU2NhbGUgKiAwLjIpXG4gICAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgICAgY29uc3QgbHAgPSB0aGlzLmdldE5vZGVMYWJlbFBsYWNlbWVudChwdCwgcG9zKTtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQobHAueCwgbHAueSwgYCgke2Zvcm1hdE51bWJlcihwdC54KX0sICR7Zm9ybWF0TnVtYmVyKHB0LnkpfSlgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiB0aGlzLmxheW91dC5jZWxsUHggPCAyOCA/ICcxMXB4JyA6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNlNmY4ZmYnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzE0MjJjYycsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA0LCB5OiAyIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4obHAub3gsIGxwLm95KVxuICAgICAgICAuc2V0RGVwdGgoMTApXG4gICAgICAgIC5zZXRBbHBoYSgwKTtcblxuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogc3ByaXRlLFxuICAgICAgICBzY2FsZTogbm9kZVNjYWxlLFxuICAgICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgICBkZWxheTogaWR4ICogNzAsXG4gICAgICAgIGVhc2U6ICdCYWNrLk91dCcsXG4gICAgICB9KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHJpbmcsXG4gICAgICAgIHNjYWxlOiAxLFxuICAgICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgICBkZWxheTogaWR4ICogNzAsXG4gICAgICAgIGVhc2U6ICdRdWFkLk91dCcsXG4gICAgICB9KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGxhYmVsLFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgZHVyYXRpb246IDIyMCxcbiAgICAgICAgZGVsYXk6IGlkeCAqIDcwICsgNjAsXG4gICAgICB9KTtcblxuICAgICAgdGhpcy5ub2RlVmlzdWFscy5wdXNoKHsgcG9pbnQ6IHB0LCBzcHJpdGUsIHJpbmcsIGxhYmVsIH0pO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZXBvc2l0aW9uQ3VycmVudE5vZGVzKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vZGVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKCh0aGlzLmxheW91dC5jZWxsUHggKiAwLjcyKSAvIDI1NiwgMC4wOCwgMC4xNik7XG4gICAgY29uc3QgcmluZ1JhZGl1cyA9IE1hdGgubWF4KDEyLCB0aGlzLmxheW91dC5jZWxsUHggKiAwLjQyKTtcbiAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMpIHtcbiAgICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvU2NyZWVuKG52LnBvaW50LngsIG52LnBvaW50LnkpO1xuICAgICAgY29uc3QgbHAgPSB0aGlzLmdldE5vZGVMYWJlbFBsYWNlbWVudChudi5wb2ludCwgcG9zKTtcbiAgICAgIG52LnNwcml0ZS5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpLnNldFNjYWxlKG5vZGVTY2FsZSk7XG4gICAgICBudi5yaW5nLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSkuc2V0UmFkaXVzKHJpbmdSYWRpdXMpO1xuICAgICAgbnYubGFiZWwuc2V0UG9zaXRpb24obHAueCwgbHAueSkuc2V0T3JpZ2luKGxwLm94LCBscC5veSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckN1cnJlbnROb2RlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMpIHtcbiAgICAgIG52LnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBudi5yaW5nLmRlc3Ryb3koKTtcbiAgICAgIG52LmxhYmVsLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5ub2RlVmlzdWFscyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckZseWluZ0dlYXJzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgZmcgb2YgdGhpcy5mbHlpbmdHZWFycykge1xuICAgICAgZmcuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5mbHlpbmdHZWFycyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRDdXJyZW50U3BlZWRCb251cygpOiBudW1iZXIge1xuICAgIGNvbnN0IHJhdGlvID0gTWF0aC5tYXgoMCwgMSAtIHRoaXMubWFjaGluZUVsYXBzZWRTZWMgLyBTUEVFRF9ERUNBWV9TRUNPTkRTKTtcbiAgICByZXR1cm4gTWF0aC5yb3VuZChNQVhfU1BFRURfQk9OVVMgKiByYXRpbyk7XG4gIH1cblxuICBwdWJsaWMgZmlyZUN1cnJlbnRSYXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pbnB1dExvY2tlZCB8fCAhdGhpcy5jdXJyZW50UHJvYmxlbSkgcmV0dXJuO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdsYXNlcicpO1xuICAgIHRoaXMuYXR0ZW1wdHMrKztcblxuICAgIGNvbnN0IHByb2JsZW0gPSB0aGlzLmN1cnJlbnRQcm9ibGVtO1xuXG4gICAgaWYgKHByb2JsZW0uaXNQcm9wb3J0aW9uYWwgJiYgcHJvYmxlbS5rICE9PSBudWxsKSB7XG4gICAgICBjb25zdCBhbGlnbmVkID0gaXNSYXlBbGlnbmVkV2l0aFByb2JsZW0ocHJvYmxlbSwgdGhpcy5haW1BbmdsZVJhZCk7XG4gICAgICBpZiAoYWxpZ25lZCkge1xuICAgICAgICAvLyBTbmFwIGJlYW0gdG8gZXhhY3QgcHJvcG9ydGlvbmFsaXR5IHJheSB5ID0ga3hcbiAgICAgICAgY29uc3QgdHJ1ZUFuZ2xlID0gTWF0aC5hdGFuKHByb2JsZW0uayk7XG4gICAgICAgIHRoaXMuYWltQW5nbGVSYWQgPSB0cnVlQW5nbGU7XG4gICAgICAgIHRoaXMuYWN0aXZlTGFzZXIgPSB7XG4gICAgICAgICAgYW5nbGVSYWQ6IHRydWVBbmdsZSxcbiAgICAgICAgICBjb2xvcjogMHhmZmQxNWMsXG4gICAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjc1LFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLmhhbmRsZUNhbGlicmF0aW9uU3VjY2Vzcyhwcm9ibGVtKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIE1pc3NlZCBzbG9wZSBvbiBhIHByb3BvcnRpb25hbCBtYWNoaW5lXG4gICAgICAgIHRoaXMuYWN0aXZlTGFzZXIgPSB7XG4gICAgICAgICAgYW5nbGVSYWQ6IHRoaXMuYWltQW5nbGVSYWQsXG4gICAgICAgICAgY29sb3I6IDB4ZmZhZTQyLFxuICAgICAgICAgIGFscGhhOiAxLFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC40NSxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5oYW5kbGVGYXVsdChcbiAgICAgICAgICAnTUlTQUxJR05FRCEgQWltIHRoZSBvcmlnaW4gcmF5IHN0cmFpZ2h0IHRocm91Z2ggYWxsIHBsb3R0ZWQgcG9pbnRzLicsXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gRmlyZWQgb3JpZ2luIHJheSBhdCBhIE5PTi1QUk9QT1JUSU9OQUwgbWFjaGluZSFcbiAgICB0aGlzLmFjdGl2ZUxhc2VyID0ge1xuICAgICAgYW5nbGVSYWQ6IHRoaXMuYWltQW5nbGVSYWQsXG4gICAgICBjb2xvcjogMHhmZjViNWIsXG4gICAgICBhbHBoYTogMSxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiAwLjY1LFxuICAgIH07XG5cbiAgICAvLyBTcGF3biBmYXVsdCBzcGFya3Mgb24gcG9pbnRzIG1pc3NlZCBieSB0aGUgb3JpZ2luIHJheVxuICAgIGZvciAoY29uc3QgbnYgb2YgdGhpcy5ub2RlVmlzdWFscykge1xuICAgICAgY29uc3QgZGlzdCA9IHBvaW50RGlzdGFuY2VUb09yaWdpblJheShudi5wb2ludCwgdGhpcy5haW1BbmdsZVJhZCk7XG4gICAgICBpZiAoZGlzdCA+IDAuMzUpIHtcbiAgICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4obnYucG9pbnQueCwgbnYucG9pbnQueSk7XG4gICAgICAgIHRoaXMuc3Bhd25TcGFya3MocG9zLngsIHBvcy55LCAweGZmNWI1YiwgMTIpO1xuICAgICAgICBudi5yaW5nLnNldFN0cm9rZVN0eWxlKDIuNSwgMHhmZjViNWIsIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuaGFuZGxlRmF1bHQoYEZBVUxUWSBCRUxUISAke3Byb2JsZW0uZXhwbGFuYXRpb259YCwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgcmVqZWN0Q3VycmVudCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlucHV0TG9ja2VkIHx8ICF0aGlzLmN1cnJlbnRQcm9ibGVtKSByZXR1cm47XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2RpdmVydCcpO1xuICAgIHRoaXMuYXR0ZW1wdHMrKztcblxuICAgIGNvbnN0IHByb2JsZW0gPSB0aGlzLmN1cnJlbnRQcm9ibGVtO1xuXG4gICAgaWYgKCFwcm9ibGVtLmlzUHJvcG9ydGlvbmFsKSB7XG4gICAgICAvLyBDb3JyZWN0bHkgaWRlbnRpZmllZCAmIGRpdmVydGVkIG5vbi1wcm9wb3J0aW9uYWwgbWFjaGluZSFcbiAgICAgIHRoaXMuaGFuZGxlRGl2ZXJzaW9uU3VjY2Vzcyhwcm9ibGVtKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRmFsc2UgcmVqZWN0aW9uIG9mIGEgdmFsaWQgcHJvcG9ydGlvbmFsIG1hY2hpbmUhXG4gICAgICBpZiAocHJvYmxlbS5rICE9PSBudWxsKSB7XG4gICAgICAgIGNvbnN0IHRydWVBbmdsZSA9IE1hdGguYXRhbihwcm9ibGVtLmspO1xuICAgICAgICB0aGlzLmFjdGl2ZUxhc2VyID0ge1xuICAgICAgICAgIGFuZ2xlUmFkOiB0cnVlQW5nbGUsXG4gICAgICAgICAgY29sb3I6IDB4ZmZkMTVjLFxuICAgICAgICAgIGFscGhhOiAwLjksXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjcsXG4gICAgICAgIH07XG4gICAgICB9XG4gICAgICB0aGlzLmhhbmRsZUZhdWx0KFxuICAgICAgICBgRkFMU0UgUkVKRUNUISBNYWNoaW5lIHdhcyBwcm9wb3J0aW9uYWwgKGsgPSAke3Byb2JsZW0ua0xhYmVsfSkuYCxcbiAgICAgICAgdHJ1ZSxcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDYWxpYnJhdGlvblN1Y2Nlc3MocHJvYmxlbTogTWFjaGluZVByb2JsZW0pOiB2b2lkIHtcbiAgICB0aGlzLmlucHV0TG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCsrO1xuICAgIHRoaXMuc3RyZWFrKys7XG4gICAgdGhpcy5tYXhTdHJlYWsgPSBNYXRoLm1heCh0aGlzLm1heFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgIHRoaXMubWFjaGluZXNDbGVhcmVkKys7XG5cbiAgICBjb25zdCBzcGVlZEJvbnVzID0gdGhpcy5nZXRDdXJyZW50U3BlZWRCb251cygpO1xuICAgIGNvbnN0IG11bHQgPSBNYXRoLm1pbig0LCAxICsgTWF0aC5mbG9vcigodGhpcy5zdHJlYWsgLSAxKSAvIDMpKTtcbiAgICBjb25zdCBnYWluZWQgPSAoMTAwICsgc3BlZWRCb251cykgKiBtdWx0O1xuICAgIHRoaXMuYWRkU2NvcmUoZ2FpbmVkKTtcblxuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2FsaWJyYXRlJywgMSArIE1hdGgubWluKDAuMiwgdGhpcy5zdHJlYWsgKiAwLjAyKSk7XG4gICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKFxuICAgICAgYENBTElCUkFURUQhIGsgPSAke3Byb2JsZW0ua0xhYmVsfSAgKyR7Z2FpbmVkfSBHRUFSIFBBUlRTYCxcbiAgICAgICdvaycsXG4gICAgICAxNzAwLFxuICAgICk7XG5cbiAgICAvLyBCcmlnaHQgZ3JlZW4gY2FsaWJyYXRpb24gcHVsc2VzIHNlcXVlbnRpYWxseSB0aHJvdWdoIGVhY2ggcGxvdHRlZCBwb2ludFxuICAgIHRoaXMubm9kZVZpc3VhbHMuZm9yRWFjaCgobnYsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgcG9zID0gdGhpcy5ncmlkVG9TY3JlZW4obnYucG9pbnQueCwgbnYucG9pbnQueSk7XG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoaWR4ICogOTAsICgpID0+IHtcbiAgICAgICAgaWYgKCFudi5zcHJpdGUuYWN0aXZlKSByZXR1cm47XG4gICAgICAgIG52LnJpbmcuc2V0U3Ryb2tlU3R5bGUoMywgMHgzZGZmOWUsIDEpLnNldEZpbGxTdHlsZSgweDNkZmY5ZSwgMC4yOCk7XG4gICAgICAgIHRoaXMucHVsc2VSaW5ncy5wdXNoKHtcbiAgICAgICAgICB4OiBwb3MueCxcbiAgICAgICAgICB5OiBwb3MueSxcbiAgICAgICAgICByYWRpdXM6IDEwLFxuICAgICAgICAgIG1heFJhZGl1czogTWF0aC5tYXgoNDAsIHRoaXMubGF5b3V0LmNlbGxQeCAqIDEuMiksXG4gICAgICAgICAgYWxwaGE6IDAuOTUsXG4gICAgICAgICAgY29sb3I6IDB4M2RmZjllLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5zcGF3blNwYXJrcyhwb3MueCwgcG9zLnksIDB4M2RmZjllLCA4KTtcbiAgICAgICAgdGhpcy5zcGF3bkZseWluZ0dlYXIocG9zLngsIHBvcy55KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2hlZHVsZUFkdmFuY2UoOTUwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRGl2ZXJzaW9uU3VjY2Vzcyhwcm9ibGVtOiBNYWNoaW5lUHJvYmxlbSk6IHZvaWQge1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMuY29ycmVjdENvdW50Kys7XG4gICAgdGhpcy5zdHJlYWsrKztcbiAgICB0aGlzLm1heFN0cmVhayA9IE1hdGgubWF4KHRoaXMubWF4U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgdGhpcy5tYWNoaW5lc0NsZWFyZWQrKztcblxuICAgIGNvbnN0IHNwZWVkQm9udXMgPSB0aGlzLmdldEN1cnJlbnRTcGVlZEJvbnVzKCk7XG4gICAgY29uc3QgbXVsdCA9IE1hdGgubWluKDQsIDEgKyBNYXRoLmZsb29yKCh0aGlzLnN0cmVhayAtIDEpIC8gMykpO1xuICAgIGNvbnN0IGdhaW5lZCA9ICg5MCArIHNwZWVkQm9udXMpICogbXVsdDtcbiAgICB0aGlzLmFkZFNjb3JlKGdhaW5lZCk7XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NhbGlicmF0ZScsIDAuOTUpO1xuICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhcbiAgICAgIGBESVZFUlRFRCBUTyBDSFVURSEgJHtwcm9ibGVtLmV4cGxhbmF0aW9ufSAgKyR7Z2FpbmVkfWAsXG4gICAgICAnb2snLFxuICAgICAgMTkwMCxcbiAgICApO1xuXG4gICAgLy8gQW5pbWF0ZSBhbGwgbm9kZXMgc3dlZXBpbmcgaW50byB0aGUgcmVqZWN0aW9uIGJheSBjaHV0ZVxuICAgIGNvbnN0IGNodXRlQ2VudGVyWCA9IHRoaXMubGF5b3V0LmNodXRlWCArIHRoaXMubGF5b3V0LmNodXRlVyAvIDI7XG4gICAgY29uc3QgY2h1dGVDZW50ZXJZID0gdGhpcy5sYXlvdXQuY2h1dGVZICsgdGhpcy5sYXlvdXQuY2h1dGVIIC8gMjtcbiAgICB0aGlzLnB1bHNlUmluZ3MucHVzaCh7XG4gICAgICB4OiBjaHV0ZUNlbnRlclgsXG4gICAgICB5OiBjaHV0ZUNlbnRlclksXG4gICAgICByYWRpdXM6IDE0LFxuICAgICAgbWF4UmFkaXVzOiA2OCxcbiAgICAgIGFscGhhOiAwLjksXG4gICAgICBjb2xvcjogMHhmZmFlNDIsXG4gICAgfSk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhjaHV0ZUNlbnRlclgsIGNodXRlQ2VudGVyWSwgMHhmZmFlNDIsIDE2KTtcbiAgICB0aGlzLnNwYXduRmx5aW5nR2VhcihjaHV0ZUNlbnRlclgsIGNodXRlQ2VudGVyWSk7XG5cbiAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMpIHtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IFtudi5zcHJpdGUsIG52LnJpbmcsIG52LmxhYmVsXSxcbiAgICAgICAgeDogY2h1dGVDZW50ZXJYLFxuICAgICAgICB5OiBjaHV0ZUNlbnRlclksXG4gICAgICAgIHNjYWxlOiAwLjA1LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDQyMCxcbiAgICAgICAgZWFzZTogJ0N1YmljLkluJyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuc2NoZWR1bGVBZHZhbmNlKDkwMCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUZhdWx0KG1lc3NhZ2U6IHN0cmluZywgYWR2YW5jZUFmdGVyOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdmYXVsdCcpO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDYpO1xuXG4gICAgaWYgKHR5cGVvZiBuYXZpZ2F0b3IgIT09ICd1bmRlZmluZWQnICYmIHR5cGVvZiBuYXZpZ2F0b3IudmlicmF0ZSA9PT0gJ2Z1bmN0aW9uJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMjUpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuaHVkLnN5bmNTdGF0cyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhtZXNzYWdlLCAnZmF1bHQnLCAyMTAwKTtcblxuICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgIHRoaXMuaW5wdXRMb2NrZWQgPSB0cnVlO1xuICAgICAgdGhpcy5wZW5kaW5nTmV4dFRpbWVyID0gdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDkwMCwgKCkgPT4ge1xuICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGFkdmFuY2VBZnRlcikge1xuICAgICAgdGhpcy5pbnB1dExvY2tlZCA9IHRydWU7XG4gICAgICB0aGlzLnNjaGVkdWxlQWR2YW5jZSgxMTAwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNjaGVkdWxlQWR2YW5jZShkZWxheU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZC5zeW5jU3RhdHModGhpcy5nZXRTbmFwc2hvdCgpKTtcbiAgICB0aGlzLnBlbmRpbmdOZXh0VGltZXIgPSB0aGlzLnRpbWUuZGVsYXllZENhbGwoZGVsYXlNcywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgIHRoaXMudW5pdEluV2F2ZSsrO1xuICAgICAgaWYgKHRoaXMudW5pdEluV2F2ZSA+PSBVTklUU19QRVJfV0FWRSkge1xuICAgICAgICB0aGlzLndhdmUrKztcbiAgICAgICAgdGhpcy51bml0SW5XYXZlID0gMDtcbiAgICAgICAgdGhpcy5hZGRTY29yZSgxNTApO1xuICAgICAgICBpZiAodGhpcy5saXZlcyA8IE1BWF9MSVZFUykge1xuICAgICAgICAgIHRoaXMubGl2ZXMrKztcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3dhdmUnKTtcbiAgICAgICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKFxuICAgICAgICAgIGBTSElGVCAke3RoaXMud2F2ZSAtIDF9IENMRUFSRUQhICsxNTAgQk9OVVMgXHUwMEI3IFNISUZUICR7dGhpcy53YXZlfSBTVEFSVElOR2AsXG4gICAgICAgICAgJ2luZm8nLFxuICAgICAgICAgIDIyMDAsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgICB0aGlzLnNwYXduTmV4dE1hY2hpbmUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkU2NvcmUocG9pbnRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB2b2lkIHNhdmVTdGF0ZShISUdIX1NDT1JFX0tFWSwgdGhpcy5oaWdoU2NvcmUpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5pbnB1dExvY2tlZCA9IHRydWU7XG4gICAgdGhpcy5jbGVhckN1cnJlbnROb2RlcygpO1xuICAgIHRoaXMuaHVkLnNob3dHYW1lT3Zlcih0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKEhJR0hfU0NPUkVfS0VZLCB0aGlzLmhpZ2hTY29yZSkuY2F0Y2goKCkgPT4ge30pO1xuICB9XG5cbiAgcHJpdmF0ZSB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHRoaXMuaHVkLnN5bmNTdGF0cyh0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNwYXJrcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDE0MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbHlpbmdHZWFyKHN0YXJ0WDogbnVtYmVyLCBzdGFydFk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHN0YXJ0WCwgc3RhcnRZLCAnZ2Vhcl9wYXJ0Jykuc2V0U2NhbGUoMC4xMSkuc2V0RGVwdGgoMTQpO1xuICAgIHRoaXMuZmx5aW5nR2VhcnMucHVzaCh7XG4gICAgICBzcHJpdGUsXG4gICAgICBzdGFydFgsXG4gICAgICBzdGFydFksXG4gICAgICB0YXJnZXRYOiA5MCxcbiAgICAgIHRhcmdldFk6IDI4LFxuICAgICAgdDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjY1LFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YU1zOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhTXMgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGF1c2VkKSByZXR1cm47XG5cbiAgICAvLyBUaXRsZSBzY3JlZW4gaWRsZSB0dXJyZXQgc3dlZXAgYW5pbWF0aW9uXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmRlbW9QaGFzZSArPSBkdDtcbiAgICAgIHRoaXMuYWltQW5nbGVSYWQgPSBNYXRoLlBJIC8gNCArIE1hdGguc2luKHRoaXMuZGVtb1BoYXNlICogMC45KSAqIDAuNDI7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIC8vIEtleWJvYXJkIHN3ZWVwIGNvbnRyb2xzXG4gICAgICBjb25zdCBzd2VlcFNwZWVkID0gMS4xNTtcbiAgICAgIGlmICh0aGlzLmtleXMudXA/LmlzRG93biB8fCB0aGlzLmtleXMudz8uaXNEb3duKSB7XG4gICAgICAgIHRoaXMuYWltQW5nbGVSYWQgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFpbUFuZ2xlUmFkICsgc3dlZXBTcGVlZCAqIGR0LCAwLjA0LCBNYXRoLlBJIC8gMiAtIDAuMDQpO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVBaW1SZWFkb3V0KE1hdGgudGFuKHRoaXMuYWltQW5nbGVSYWQpKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5rZXlzLmRvd24/LmlzRG93biB8fCB0aGlzLmtleXMucz8uaXNEb3duKSB7XG4gICAgICAgIHRoaXMuYWltQW5nbGVSYWQgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFpbUFuZ2xlUmFkIC0gc3dlZXBTcGVlZCAqIGR0LCAwLjA0LCBNYXRoLlBJIC8gMiAtIDAuMDQpO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVBaW1SZWFkb3V0KE1hdGgudGFuKHRoaXMuYWltQW5nbGVSYWQpKTtcbiAgICAgIH1cblxuICAgICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgICB0aGlzLnBvbGxHYW1lcGFkKGR0KTtcblxuICAgICAgLy8gVXBkYXRlIHNwZWVkIGJvbnVzIHRpbWVyXG4gICAgICBpZiAoIXRoaXMuaW5wdXRMb2NrZWQgJiYgdGhpcy5jdXJyZW50UHJvYmxlbSkge1xuICAgICAgICB0aGlzLm1hY2hpbmVFbGFwc2VkU2VjICs9IGR0O1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVTcGVlZEJvbnVzKHRoaXMuZ2V0Q3VycmVudFNwZWVkQm9udXMoKSwgTUFYX1NQRUVEX0JPTlVTKTtcbiAgICAgIH1cblxuICAgICAgLy8gR2VudGx5IHJvdGF0ZSBkYXRhIG5vZGVzXG4gICAgICBmb3IgKGNvbnN0IG52IG9mIHRoaXMubm9kZVZpc3VhbHMpIHtcbiAgICAgICAgbnYuc3ByaXRlLnJvdGF0aW9uICs9IGR0ICogMC42NTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSb3RhdGUgdHVycmV0IHNwcml0ZSAoUGhhc2VyIGFuZ2xlcyBpbmNyZWFzZSBjbG9ja3dpc2UsIG1hdGggYW5nbGVzIGluY3JlYXNlIGNvdW50ZXItY2xvY2t3aXNlKVxuICAgIHRoaXMudHVycmV0U3ByaXRlLnJvdGF0aW9uID0gLXRoaXMuYWltQW5nbGVSYWQ7XG5cbiAgICAvLyBEcmF3IGFpbSBzaWdodGxpbmUgJiBhY3RpdmUgbGFzZXJcbiAgICB0aGlzLnJlbmRlclJheXMoZHQpO1xuXG4gICAgLy8gVXBkYXRlICYgcmVuZGVyIHBhcnRpY2xlcywgcHVsc2UgcmluZ3MsIGZseWluZyBnZWFyc1xuICAgIHRoaXMucmVuZGVyRWZmZWN0cyhkdCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciA9PT0gJ3VuZGVmaW5lZCcgfHwgdHlwZW9mIG5hdmlnYXRvci5nZXRHYW1lcGFkcyAhPT0gJ2Z1bmN0aW9uJykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBwYWQgPSBwYWRzPy5bMF07XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IGF5ID0gcGFkLmF4ZXNbMV0gPz8gMDtcbiAgICBpZiAoTWF0aC5hYnMoYXkpID4gMC4yKSB7XG4gICAgICB0aGlzLmFpbUFuZ2xlUmFkID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5haW1BbmdsZVJhZCAtIGF5ICogMS4yICogZHQsIDAuMDQsIE1hdGguUEkgLyAyIC0gMC4wNCk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVBaW1SZWFkb3V0KE1hdGgudGFuKHRoaXMuYWltQW5nbGVSYWQpKTtcbiAgICB9XG5cbiAgICBjb25zdCBmaXJlTm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgcmVqZWN0Tm93ID0gQm9vbGVhbihwYWQuYnV0dG9uc1sxXT8ucHJlc3NlZCk7XG4gICAgaWYgKGZpcmVOb3cgJiYgIXRoaXMuZ2FtZXBhZFByZXZGaXJlKSB7XG4gICAgICB0aGlzLmZpcmVDdXJyZW50UmF5KCk7XG4gICAgfVxuICAgIGlmIChyZWplY3ROb3cgJiYgIXRoaXMuZ2FtZXBhZFByZXZSZWplY3QpIHtcbiAgICAgIHRoaXMucmVqZWN0Q3VycmVudCgpO1xuICAgIH1cbiAgICB0aGlzLmdhbWVwYWRQcmV2RmlyZSA9IGZpcmVOb3c7XG4gICAgdGhpcy5nYW1lcGFkUHJldlJlamVjdCA9IHJlamVjdE5vdztcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZVJheUVuZHBvaW50KGFuZ2xlUmFkOiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IGR4ID0gTWF0aC5jb3MoYW5nbGVSYWQpO1xuICAgIGNvbnN0IGR5ID0gTWF0aC5zaW4oYW5nbGVSYWQpO1xuICAgIGNvbnN0IHR4ID0gZHggPiAxZS01ID8gR1JJRF9NQVggLyBkeCA6IEluZmluaXR5O1xuICAgIGNvbnN0IHR5ID0gZHkgPiAxZS01ID8gR1JJRF9NQVggLyBkeSA6IEluZmluaXR5O1xuICAgIGNvbnN0IHQgPSBNYXRoLm1pbih0eCwgdHkpO1xuICAgIHJldHVybiB0aGlzLmdyaWRUb1NjcmVlbihkeCAqIHQsIGR5ICogdCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJheXMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGFnID0gdGhpcy5haW1HcmFwaGljcztcbiAgICBhZy5jbGVhcigpO1xuXG4gICAgY29uc3QgeyBvcmlnaW5YLCBvcmlnaW5ZIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBlbmQgPSB0aGlzLmNvbXB1dGVSYXlFbmRwb2ludCh0aGlzLmFpbUFuZ2xlUmFkKTtcblxuICAgIC8vIERhc2hlZCBwcmVjaXNpb24gdGFyZ2V0aW5nIHNpZ2h0bGluZSBmcm9tICgwLCAwKVxuICAgIGNvbnN0IHNlZ0xlbiA9IDEwO1xuICAgIGNvbnN0IGdhcExlbiA9IDc7XG4gICAgY29uc3QgdG90YWxEaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2VlbihvcmlnaW5YLCBvcmlnaW5ZLCBlbmQueCwgZW5kLnkpO1xuICAgIGNvbnN0IHV4ID0gKGVuZC54IC0gb3JpZ2luWCkgLyBNYXRoLm1heCgxLCB0b3RhbERpc3QpO1xuICAgIGNvbnN0IHV5ID0gKGVuZC55IC0gb3JpZ2luWSkgLyBNYXRoLm1heCgxLCB0b3RhbERpc3QpO1xuXG4gICAgYWcubGluZVN0eWxlKDIsIDB4ZmZkMTVjLCB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDAuMzggOiAwLjU1KTtcbiAgICBmb3IgKGxldCBkID0gMTg7IGQgPCB0b3RhbERpc3Q7IGQgKz0gc2VnTGVuICsgZ2FwTGVuKSB7XG4gICAgICBjb25zdCBkMiA9IE1hdGgubWluKGQgKyBzZWdMZW4sIHRvdGFsRGlzdCk7XG4gICAgICBhZy5iZWdpblBhdGgoKTtcbiAgICAgIGFnLm1vdmVUbyhvcmlnaW5YICsgdXggKiBkLCBvcmlnaW5ZICsgdXkgKiBkKTtcbiAgICAgIGFnLmxpbmVUbyhvcmlnaW5YICsgdXggKiBkMiwgb3JpZ2luWSArIHV5ICogZDIpO1xuICAgICAgYWcuc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSBmaXJlZCBsYXNlciBiZWFtXG4gICAgaWYgKHRoaXMuYWN0aXZlTGFzZXIpIHtcbiAgICAgIHRoaXMuYWN0aXZlTGFzZXIubGlmZSArPSBkdDtcbiAgICAgIGNvbnN0IHByb2dyZXNzID0gdGhpcy5hY3RpdmVMYXNlci5saWZlIC8gdGhpcy5hY3RpdmVMYXNlci5tYXhMaWZlO1xuICAgICAgaWYgKHByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy5hY3RpdmVMYXNlciA9IG51bGw7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBhbHBoYSA9IDEgLSBwcm9ncmVzcyAqIHByb2dyZXNzO1xuICAgICAgICBjb25zdCBiZWFtRW5kID0gdGhpcy5jb21wdXRlUmF5RW5kcG9pbnQodGhpcy5hY3RpdmVMYXNlci5hbmdsZVJhZCk7XG4gICAgICAgIC8vIE91dGVyIGdsb3cgaGFsb1xuICAgICAgICBhZy5saW5lU3R5bGUoMTIsIHRoaXMuYWN0aXZlTGFzZXIuY29sb3IsIGFscGhhICogMC4yOCk7XG4gICAgICAgIGFnLmJlZ2luUGF0aCgpO1xuICAgICAgICBhZy5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgICAgIGFnLmxpbmVUbyhiZWFtRW5kLngsIGJlYW1FbmQueSk7XG4gICAgICAgIGFnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgLy8gTWlkIGJlYW1cbiAgICAgICAgYWcubGluZVN0eWxlKDUsIHRoaXMuYWN0aXZlTGFzZXIuY29sb3IsIGFscGhhICogMC44NSk7XG4gICAgICAgIGFnLmJlZ2luUGF0aCgpO1xuICAgICAgICBhZy5tb3ZlVG8ob3JpZ2luWCwgb3JpZ2luWSk7XG4gICAgICAgIGFnLmxpbmVUbyhiZWFtRW5kLngsIGJlYW1FbmQueSk7XG4gICAgICAgIGFnLnN0cm9rZVBhdGgoKTtcbiAgICAgICAgLy8gQnJpZ2h0IHdoaXRlLWdvbGQgY29yZVxuICAgICAgICBhZy5saW5lU3R5bGUoMiwgMHhmZmZmZmYsIGFscGhhKTtcbiAgICAgICAgYWcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGFnLm1vdmVUbyhvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICAgICAgYWcubGluZVRvKGJlYW1FbmQueCwgYmVhbUVuZC55KTtcbiAgICAgICAgYWcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRWZmZWN0cyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZmcgPSB0aGlzLmZ4R3JhcGhpY3M7XG4gICAgZmcuY2xlYXIoKTtcblxuICAgIC8vIEV4cGFuZGluZyBjYWxpYnJhdGlvbiAvIGZhdWx0IHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucHVsc2VSaW5ncy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgciA9IHRoaXMucHVsc2VSaW5nc1tpXTtcbiAgICAgIHIucmFkaXVzICs9IChyLm1heFJhZGl1cyAtIHIucmFkaXVzKSAqIE1hdGgubWluKDEsIGR0ICogOC41KTtcbiAgICAgIHIuYWxwaGEgLT0gZHQgKiAxLjY1O1xuICAgICAgaWYgKHIuYWxwaGEgPD0gMC4wMikge1xuICAgICAgICB0aGlzLnB1bHNlUmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGZnLmxpbmVTdHlsZSgzLCByLmNvbG9yLCByLmFscGhhKTtcbiAgICAgIGZnLnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yYWRpdXMpO1xuICAgIH1cblxuICAgIC8vIFNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcy5saWZlICs9IGR0O1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eCAqPSAwLjk0O1xuICAgICAgcy52eSAqPSAwLjk0O1xuICAgICAgY29uc3QgYWxwaGEgPSAxIC0gcy5saWZlIC8gcy5tYXhMaWZlO1xuICAgICAgZmcuZmlsbFN0eWxlKHMuY29sb3IsIGFscGhhKTtcbiAgICAgIGZnLmZpbGxDaXJjbGUocy54LCBzLnksIHMuc2l6ZSAqIGFscGhhKTtcbiAgICB9XG5cbiAgICAvLyBGbHlpbmcgZ2VhciBwYXJ0cyByZXdhcmRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuZmx5aW5nR2VhcnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmZseWluZ0dlYXJzW2ldO1xuICAgICAgZy50ICs9IGR0IC8gZy5kdXJhdGlvbjtcbiAgICAgIGlmIChnLnQgPj0gMSkge1xuICAgICAgICBnLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuZmx5aW5nR2VhcnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIGcudCwgMyk7XG4gICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKGcuc3RhcnRYLCBnLnRhcmdldFgsIGVhc2UpO1xuICAgICAgY29uc3QgeSA9IFBoYXNlci5NYXRoLkxpbmVhcihnLnN0YXJ0WSwgZy50YXJnZXRZLCBlYXNlKSAtIE1hdGguc2luKGcudCAqIE1hdGguUEkpICogNDA7XG4gICAgICBnLnNwcml0ZS5zZXRQb3NpdGlvbih4LCB5KS5zZXRSb3RhdGlvbihnLnQgKiA4KS5zZXRBbHBoYSgxIC0gZy50ICogMC40KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMuaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBtYXhMaXZlczogTUFYX0xJVkVTLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIG1heFN0cmVhazogdGhpcy5tYXhTdHJlYWssXG4gICAgICB3YXZlOiB0aGlzLndhdmUsXG4gICAgICB1bml0SW5XYXZlOiB0aGlzLnVuaXRJbldhdmUsXG4gICAgICB1bml0c1BlcldhdmU6IFVOSVRTX1BFUl9XQVZFLFxuICAgICAgbWFjaGluZXNDbGVhcmVkOiB0aGlzLm1hY2hpbmVzQ2xlYXJlZCxcbiAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzLFxuICAgICAgY29ycmVjdENvdW50OiB0aGlzLmNvcnJlY3RDb3VudCxcbiAgICAgIG11dGVkOiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiAwLFxuICAgICAgICB5OiAwLFxuICAgICAgICBhaW1BbmdsZVJhZDogdGhpcy5haW1BbmdsZVJhZCxcbiAgICAgICAgYWltU2xvcGU6IE1hdGgudGFuKHRoaXMuYWltQW5nbGVSYWQpLFxuICAgICAgfSxcbiAgICAgIGN1cnJlbnRNYWNoaW5lOiB0aGlzLmN1cnJlbnRQcm9ibGVtXG4gICAgICAgID8ge1xuICAgICAgICAgICAgaWQ6IHRoaXMuY3VycmVudFByb2JsZW0uaWQsXG4gICAgICAgICAgICBpc1Byb3BvcnRpb25hbDogdGhpcy5jdXJyZW50UHJvYmxlbS5pc1Byb3BvcnRpb25hbCxcbiAgICAgICAgICAgIGs6IHRoaXMuY3VycmVudFByb2JsZW0uayxcbiAgICAgICAgICAgIHJlcHJlc2VudGF0aW9uOiB0aGlzLmN1cnJlbnRQcm9ibGVtLnJlcHJlc2VudGF0aW9uLFxuICAgICAgICAgIH1cbiAgICAgICAgOiBudWxsLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgcmV0dXJuIHNlbGYuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGF1c2VkID0gZmFsc2U7XG4gICAgICB9LFxuICAgICAgc3RhcnRTaGlmdCgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zdGFydFNoaWZ0KCk7XG4gICAgICB9LFxuICAgICAgZmlyZUF0KGdyaWRYOiBudW1iZXIsIGdyaWRZOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgICAgaWYgKGdyaWRYID4gMC4wMSkge1xuICAgICAgICAgIHNlbGYuYWltQW5nbGVSYWQgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLmF0YW4yKGdyaWRZLCBncmlkWCksIDAuMDQsIE1hdGguUEkgLyAyIC0gMC4wNCk7XG4gICAgICAgICAgc2VsZi5odWQudXBkYXRlQWltUmVhZG91dChNYXRoLnRhbihzZWxmLmFpbUFuZ2xlUmFkKSk7XG4gICAgICAgIH1cbiAgICAgICAgc2VsZi5maXJlQ3VycmVudFJheSgpO1xuICAgICAgfSxcbiAgICAgIHJlamVjdEN1cnJlbnQoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucmVqZWN0Q3VycmVudCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBNYWNoaW5lUHJvYmxlbSwgUG9pbnQyRCwgUmVwcmVzZW50YXRpb25UeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR1JJRF9NQVggPSAxMjtcblxuaW50ZXJmYWNlIFByb3BTcGVjIHtcbiAgazogbnVtYmVyO1xuICBrTGFiZWw6IHN0cmluZztcbiAgZXFMYWJlbDogc3RyaW5nO1xuICBwb2ludHM6IFBvaW50MkRbXTtcbn1cblxuY29uc3QgV0FWRTFfUFJPUDogUHJvcFNwZWNbXSA9IFtcbiAgeyBrOiAxLCBrTGFiZWw6ICcxJywgZXFMYWJlbDogJ3kgPSB4JywgcG9pbnRzOiBbeyB4OiAyLCB5OiAyIH0sIHsgeDogNSwgeTogNSB9LCB7IHg6IDksIHk6IDkgfV0gfSxcbiAgeyBrOiAyLCBrTGFiZWw6ICcyJywgZXFMYWJlbDogJ3kgPSAyeCcsIHBvaW50czogW3sgeDogMSwgeTogMiB9LCB7IHg6IDMsIHk6IDYgfSwgeyB4OiA1LCB5OiAxMCB9XSB9LFxuICB7IGs6IDMsIGtMYWJlbDogJzMnLCBlcUxhYmVsOiAneSA9IDN4JywgcG9pbnRzOiBbeyB4OiAxLCB5OiAzIH0sIHsgeDogMiwgeTogNiB9LCB7IHg6IDQsIHk6IDEyIH1dIH0sXG4gIHsgazogMC41LCBrTGFiZWw6ICcwLjUnLCBlcUxhYmVsOiAneSA9IDAuNXgnLCBwb2ludHM6IFt7IHg6IDIsIHk6IDEgfSwgeyB4OiA2LCB5OiAzIH0sIHsgeDogMTAsIHk6IDUgfV0gfSxcbiAgeyBrOiAyLCBrTGFiZWw6ICcyJywgZXFMYWJlbDogJ3kgPSAyeCcsIHBvaW50czogW3sgeDogMiwgeTogNCB9LCB7IHg6IDQsIHk6IDggfSwgeyB4OiA2LCB5OiAxMiB9XSB9LFxuXTtcblxuY29uc3QgV0FWRTJfUFJPUDogUHJvcFNwZWNbXSA9IFtcbiAgeyBrOiAxLjUsIGtMYWJlbDogJzEuNScsIGVxTGFiZWw6ICd5ID0gMS41eCcsIHBvaW50czogW3sgeDogMiwgeTogMyB9LCB7IHg6IDQsIHk6IDYgfSwgeyB4OiA4LCB5OiAxMiB9XSB9LFxuICB7IGs6IDIuNSwga0xhYmVsOiAnMi41JywgZXFMYWJlbDogJ3kgPSAyLjV4JywgcG9pbnRzOiBbeyB4OiAyLCB5OiA1IH0sIHsgeDogNCwgeTogMTAgfV0gfSxcbiAgeyBrOiAwLjUsIGtMYWJlbDogJzEvMicsIGVxTGFiZWw6ICd5ID0gMC41eCcsIHBvaW50czogW3sgeDogNCwgeTogMiB9LCB7IHg6IDgsIHk6IDQgfSwgeyB4OiAxMiwgeTogNiB9XSB9LFxuICB7IGs6IDMsIGtMYWJlbDogJzMnLCBlcUxhYmVsOiAneSA9IDN4JywgcG9pbnRzOiBbeyB4OiAxLCB5OiAzIH0sIHsgeDogMywgeTogOSB9LCB7IHg6IDQsIHk6IDEyIH1dIH0sXG4gIHsgazogMSwga0xhYmVsOiAnMScsIGVxTGFiZWw6ICd5ID0geCcsIHBvaW50czogW3sgeDogMywgeTogMyB9LCB7IHg6IDcsIHk6IDcgfSwgeyB4OiAxMSwgeTogMTEgfV0gfSxcbl07XG5cbmNvbnN0IFdBVkUzX1BST1A6IFByb3BTcGVjW10gPSBbXG4gIHsgazogMiAvIDMsIGtMYWJlbDogJzIvMycsIGVxTGFiZWw6ICd5ID0gKDIvMyl4JywgcG9pbnRzOiBbeyB4OiAzLCB5OiAyIH0sIHsgeDogNiwgeTogNCB9LCB7IHg6IDksIHk6IDYgfV0gfSxcbiAgeyBrOiAzIC8gNCwga0xhYmVsOiAnMy80JywgZXFMYWJlbDogJ3kgPSAoMy80KXgnLCBwb2ludHM6IFt7IHg6IDQsIHk6IDMgfSwgeyB4OiA4LCB5OiA2IH0sIHsgeDogMTIsIHk6IDkgfV0gfSxcbiAgeyBrOiA0IC8gMywga0xhYmVsOiAnNC8zJywgZXFMYWJlbDogJ3kgPSAoNC8zKXgnLCBwb2ludHM6IFt7IHg6IDMsIHk6IDQgfSwgeyB4OiA2LCB5OiA4IH0sIHsgeDogOSwgeTogMTIgfV0gfSxcbiAgeyBrOiAxLjUsIGtMYWJlbDogJzEuNScsIGVxTGFiZWw6ICd5ID0gMS41eCcsIHBvaW50czogW3sgeDogMiwgeTogMyB9LCB7IHg6IDYsIHk6IDkgfSwgeyB4OiA4LCB5OiAxMiB9XSB9LFxuICB7IGs6IDAuMjUsIGtMYWJlbDogJzEvNCcsIGVxTGFiZWw6ICd5ID0gMC4yNXgnLCBwb2ludHM6IFt7IHg6IDQsIHk6IDEgfSwgeyB4OiA4LCB5OiAyIH0sIHsgeDogMTIsIHk6IDMgfV0gfSxcbiAgeyBrOiA0LCBrTGFiZWw6ICc0JywgZXFMYWJlbDogJ3kgPSA0eCcsIHBvaW50czogW3sgeDogMSwgeTogNCB9LCB7IHg6IDIsIHk6IDggfSwgeyB4OiAzLCB5OiAxMiB9XSB9LFxuICB7IGs6IDIuNSwga0xhYmVsOiAnMi41JywgZXFMYWJlbDogJ3kgPSAyLjV4JywgcG9pbnRzOiBbeyB4OiAyLCB5OiA1IH0sIHsgeDogMywgeTogNy41IH0sIHsgeDogNCwgeTogMTAgfV0gfSxcbl07XG5cbmludGVyZmFjZSBGYXVsdFNwZWMge1xuICBlcUxhYmVsOiBzdHJpbmc7XG4gIHBvaW50czogUG9pbnQyRFtdO1xuICByZWFzb246ICd5X2ludGVyY2VwdCcgfCAnY3VydmUnIHwgJ2luY29uc2lzdGVudF9yYXRpbyc7XG4gIGV4cGxhbmF0aW9uOiBzdHJpbmc7XG59XG5cbmNvbnN0IFdBVkUxX0ZBVUxUOiBGYXVsdFNwZWNbXSA9IFtcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0geCArIDMnLFxuICAgIHBvaW50czogW3sgeDogMSwgeTogNCB9LCB7IHg6IDQsIHk6IDcgfSwgeyB4OiA3LCB5OiAxMCB9XSxcbiAgICByZWFzb246ICd5X2ludGVyY2VwdCcsXG4gICAgZXhwbGFuYXRpb246ICdOb256ZXJvIHktaW50ZXJjZXB0ICgrMyk6IGxpbmUgbWlzc2VzIG9yaWdpbiAoMCwgMCkuJyxcbiAgfSxcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0gMnggKyAyJyxcbiAgICBwb2ludHM6IFt7IHg6IDEsIHk6IDQgfSwgeyB4OiAzLCB5OiA4IH0sIHsgeDogNSwgeTogMTIgfV0sXG4gICAgcmVhc29uOiAneV9pbnRlcmNlcHQnLFxuICAgIGV4cGxhbmF0aW9uOiAnTm9uemVybyB5LWludGVyY2VwdCAoKzIpOiByYXRpb3MgNC8xIFx1MjI2MCA4LzMuJyxcbiAgfSxcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0gMC41eCArIDQnLFxuICAgIHBvaW50czogW3sgeDogMiwgeTogNSB9LCB7IHg6IDYsIHk6IDcgfSwgeyB4OiAxMCwgeTogOSB9XSxcbiAgICByZWFzb246ICd5X2ludGVyY2VwdCcsXG4gICAgZXhwbGFuYXRpb246ICdTdGFydHMgYXQgKDAsIDQpIGluc3RlYWQgb2YgKDAsIDApLicsXG4gIH0sXG4gIHtcbiAgICBlcUxhYmVsOiAneSA9IHggKyA0JyxcbiAgICBwb2ludHM6IFt7IHg6IDIsIHk6IDYgfSwgeyB4OiA1LCB5OiA5IH0sIHsgeDogOCwgeTogMTIgfV0sXG4gICAgcmVhc29uOiAneV9pbnRlcmNlcHQnLFxuICAgIGV4cGxhbmF0aW9uOiAnQ29uc3RhbnQgb2Zmc2V0ICs0IGJyZWFrcyBwcm9wb3J0aW9uYWxpdHkuJyxcbiAgfSxcbl07XG5cbmNvbnN0IFdBVkUyX0ZBVUxUOiBGYXVsdFNwZWNbXSA9IFtcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0gMnggKyAzJyxcbiAgICBwb2ludHM6IFt7IHg6IDEsIHk6IDUgfSwgeyB4OiAyLCB5OiA3IH0sIHsgeDogNCwgeTogMTEgfV0sXG4gICAgcmVhc29uOiAneV9pbnRlcmNlcHQnLFxuICAgIGV4cGxhbmF0aW9uOiAnTm9uemVybyB5LWludGVyY2VwdCAoKzMpOiBkb2VzIG5vdCBwYXNzIHRocm91Z2ggKDAsIDApLicsXG4gIH0sXG4gIHtcbiAgICBlcUxhYmVsOiAneSA9IDAuMjV4XHUwMEIyJyxcbiAgICBwb2ludHM6IFt7IHg6IDIsIHk6IDEgfSwgeyB4OiA0LCB5OiA0IH0sIHsgeDogNiwgeTogOSB9XSxcbiAgICByZWFzb246ICdjdXJ2ZScsXG4gICAgZXhwbGFuYXRpb246ICdCZW5kaW5nIGN1cnZlICh4XHUwMEIyKTogcmF0aW8geS94IGNoYW5nZXMgZnJvbSAwLjUgdG8gMS41LicsXG4gIH0sXG4gIHtcbiAgICBlcUxhYmVsOiAneSA9IDEuNXggKyAyJyxcbiAgICBwb2ludHM6IFt7IHg6IDIsIHk6IDUgfSwgeyB4OiA0LCB5OiA4IH0sIHsgeDogNiwgeTogMTEgfV0sXG4gICAgcmVhc29uOiAneV9pbnRlcmNlcHQnLFxuICAgIGV4cGxhbmF0aW9uOiAnTGluZSBoYXMgeS1pbnRlcmNlcHQgKzIgYW5kIG1pc3NlcyAoMCwgMCkuJyxcbiAgfSxcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0gMC41eFx1MDBCMicsXG4gICAgcG9pbnRzOiBbeyB4OiAyLCB5OiAyIH0sIHsgeDogMywgeTogNC41IH0sIHsgeDogNCwgeTogOCB9XSxcbiAgICByZWFzb246ICdjdXJ2ZScsXG4gICAgZXhwbGFuYXRpb246ICdRdWFkcmF0aWMgY3VydmU6IHkveCBpcyBub3QgY29uc3RhbnQuJyxcbiAgfSxcbl07XG5cbmNvbnN0IFdBVkUzX0ZBVUxUOiBGYXVsdFNwZWNbXSA9IFtcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0gMnggKyAxJyxcbiAgICBwb2ludHM6IFt7IHg6IDEsIHk6IDMgfSwgeyB4OiAzLCB5OiA3IH0sIHsgeDogNSwgeTogMTEgfV0sXG4gICAgcmVhc29uOiAneV9pbnRlcmNlcHQnLFxuICAgIGV4cGxhbmF0aW9uOiAnU3VidGxlIHktaW50ZXJjZXB0ICgrMSk6IDMvMSBcdTIyNjAgNy8zLicsXG4gIH0sXG4gIHtcbiAgICBlcUxhYmVsOiAneSA9ICgyLzMpeCArIDInLFxuICAgIHBvaW50czogW3sgeDogMywgeTogNCB9LCB7IHg6IDYsIHk6IDYgfSwgeyB4OiA5LCB5OiA4IH1dLFxuICAgIHJlYXNvbjogJ3lfaW50ZXJjZXB0JyxcbiAgICBleHBsYW5hdGlvbjogJ05vbnplcm8geS1pbnRlcmNlcHQgKCsyKSBtaXNzZXMgb3JpZ2luICgwLCAwKS4nLFxuICB9LFxuICB7XG4gICAgZXFMYWJlbDogJ3kgPSAxMiAvIHgnLFxuICAgIHBvaW50czogW3sgeDogMiwgeTogNiB9LCB7IHg6IDQsIHk6IDMgfSwgeyB4OiA2LCB5OiAyIH1dLFxuICAgIHJlYXNvbjogJ2N1cnZlJyxcbiAgICBleHBsYW5hdGlvbjogJ0ludmVyc2UgY3VydmUgKHh5ID0gMTIpOiB5L3ggaXMgbm90IGNvbnN0YW50LicsXG4gIH0sXG4gIHtcbiAgICBlcUxhYmVsOiAneSA9IDAuMnhcdTAwQjIgKyAxJyxcbiAgICBwb2ludHM6IFt7IHg6IDIsIHk6IDEuOCB9LCB7IHg6IDUsIHk6IDYgfSwgeyB4OiA3LCB5OiAxMC44IH1dLFxuICAgIHJlYXNvbjogJ2N1cnZlJyxcbiAgICBleHBsYW5hdGlvbjogJ0N1cnZpbmcgcmVsYXRpb25zaGlwIHdpdGggbm9uemVybyBpbnRlcmNlcHQuJyxcbiAgfSxcbiAge1xuICAgIGVxTGFiZWw6ICdWYXJpYWJsZSBHZWFyJyxcbiAgICBwb2ludHM6IFt7IHg6IDIsIHk6IDMgfSwgeyB4OiA0LCB5OiA2IH0sIHsgeDogOCwgeTogMTAgfV0sXG4gICAgcmVhc29uOiAnaW5jb25zaXN0ZW50X3JhdGlvJyxcbiAgICBleHBsYW5hdGlvbjogJ1RoaXJkIHBvaW50IGJlbmRzIG9mZjogMy8yID0gMS41LCBidXQgMTAvOCA9IDEuMjUuJyxcbiAgfSxcbiAge1xuICAgIGVxTGFiZWw6ICd5ID0gMS41eCAtIDEnLFxuICAgIHBvaW50czogW3sgeDogMiwgeTogMiB9LCB7IHg6IDQsIHk6IDUgfSwgeyB4OiA4LCB5OiAxMSB9XSxcbiAgICByZWFzb246ICd5X2ludGVyY2VwdCcsXG4gICAgZXhwbGFuYXRpb246ICdOZWdhdGl2ZSB5LWludGVyY2VwdCAoLTEpIG1pc3NlcyBvcmlnaW4gKDAsIDApLicsXG4gIH0sXG5dO1xuXG5mdW5jdGlvbiBwaWNrPFQ+KGFycjogVFtdLCBzZWVkT2Zmc2V0OiBudW1iZXIpOiBUIHtcbiAgY29uc3QgaWR4ID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogYXJyLmxlbmd0aCArIHNlZWRPZmZzZXQpICUgYXJyLmxlbmd0aDtcbiAgcmV0dXJuIGFycltpZHhdO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0TnVtYmVyKG46IG51bWJlcik6IHN0cmluZyB7XG4gIGlmIChNYXRoLmFicyhuIC0gTWF0aC5yb3VuZChuKSkgPCAxZS02KSByZXR1cm4gU3RyaW5nKE1hdGgucm91bmQobikpO1xuICByZXR1cm4gTnVtYmVyKG4udG9GaXhlZCgyKSkudG9TdHJpbmcoKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFNsb3BlUmVhZG91dChrOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoIU51bWJlci5pc0Zpbml0ZShrKSB8fCBrIDwgMCkgcmV0dXJuICdcdTIwMTQnO1xuICBpZiAoayA+IDI1KSByZXR1cm4gJz4gMjUnO1xuICAvLyBDaGVjayBjb21tb24gY2xlYW4gZnJhY3Rpb25zIGZpcnN0XG4gIGNvbnN0IGZyYWNzOiBBcnJheTxbbnVtYmVyLCBzdHJpbmddPiA9IFtcbiAgICBbMSAvIDQsICcwLjI1ICgxLzQpJ10sXG4gICAgWzEgLyAzLCAnMC4zMyAoMS8zKSddLFxuICAgIFsxIC8gMiwgJzAuNSAoMS8yKSddLFxuICAgIFsyIC8gMywgJzAuNjcgKDIvMyknXSxcbiAgICBbMyAvIDQsICcwLjc1ICgzLzQpJ10sXG4gICAgWzQgLyAzLCAnMS4zMyAoNC8zKSddLFxuICAgIFszIC8gMiwgJzEuNSAoMy8yKSddLFxuICAgIFs1IC8gMiwgJzIuNSAoNS8yKSddLFxuICBdO1xuICBmb3IgKGNvbnN0IFt2YWwsIGxhYmVsXSBvZiBmcmFjcykge1xuICAgIGlmIChNYXRoLmFicyhrIC0gdmFsKSA8IDAuMDMpIHJldHVybiBsYWJlbDtcbiAgfVxuICBpZiAoTWF0aC5hYnMoayAtIE1hdGgucm91bmQoaykpIDwgMC4wMykge1xuICAgIHJldHVybiBTdHJpbmcoTWF0aC5yb3VuZChrKSk7XG4gIH1cbiAgcmV0dXJuIGsudG9GaXhlZCgyKTtcbn1cblxuLyoqXG4gKiBHZW5lcmF0ZXMgYSBHcmFkZSA3IGNhbmRpZGF0ZSBjb252ZXlvciBtYWNoaW5lIGZvciB0aGUgZ2l2ZW4gd2F2ZSAmIHVuaXQgaW5kZXguXG4gKiBHdWFyYW50ZWVzIGEgYmFsYW5jZWQgbWl4IG9mIHByb3BvcnRpb25hbCAofjYwJSkgYW5kIG5vbi1wcm9wb3J0aW9uYWwgKH40MCUpIG1hY2hpbmVzLlxuICovXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVNYWNoaW5lUHJvYmxlbShcbiAgd2F2ZTogbnVtYmVyLFxuICB1bml0SW5kZXg6IG51bWJlcixcbiAgc2VyaWFsQ291bnRlcjogbnVtYmVyLFxuKTogTWFjaGluZVByb2JsZW0ge1xuICAvLyBHdWFyYW50ZWUgZmlyc3QgbWFjaGluZSBvZiBXYXZlIDEgaXMgYSBjbGVhbiBwcm9wb3J0aW9uYWwgbWFjaGluZSBzbyB0aGUgcGxheWVyIGV4cGVyaWVuY2VzIGZpcmluZyB0aGUgZ29sZCByYXkgaW1tZWRpYXRlbHlcbiAgY29uc3QgaXNQcm9wb3J0aW9uYWwgPVxuICAgIHdhdmUgPT09IDEgJiYgdW5pdEluZGV4ID09PSAwXG4gICAgICA/IHRydWVcbiAgICAgIDogTWF0aC5yYW5kb20oKSA8ICh3YXZlID09PSAxID8gMC42IDogMC41Nik7XG5cbiAgbGV0IHJlcHJlc2VudGF0aW9uOiBSZXByZXNlbnRhdGlvblR5cGUgPSAndGFibGUnO1xuICBpZiAod2F2ZSA9PT0gMSkge1xuICAgIHJlcHJlc2VudGF0aW9uID0gJ3RhYmxlJztcbiAgfSBlbHNlIGlmICh3YXZlID09PSAyKSB7XG4gICAgcmVwcmVzZW50YXRpb24gPSAnZXF1YXRpb24nO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IHJlcHM6IFJlcHJlc2VudGF0aW9uVHlwZVtdID0gWyd0YWJsZScsICdlcXVhdGlvbicsICdtaXhlZCddO1xuICAgIHJlcHJlc2VudGF0aW9uID0gcmVwc1sodW5pdEluZGV4ICsgd2F2ZSkgJSByZXBzLmxlbmd0aF07XG4gIH1cblxuICBjb25zdCBpZCA9IGBCRUxUICMke3dhdmV9JHtTdHJpbmcoc2VyaWFsQ291bnRlcikucGFkU3RhcnQoMiwgJzAnKX1gO1xuXG4gIGlmIChpc1Byb3BvcnRpb25hbCkge1xuICAgIGNvbnN0IHBvb2wgPSB3YXZlID09PSAxID8gV0FWRTFfUFJPUCA6IHdhdmUgPT09IDIgPyBXQVZFMl9QUk9QIDogV0FWRTNfUFJPUDtcbiAgICBjb25zdCBzcGVjID0gcGljayhwb29sLCBzZXJpYWxDb3VudGVyKTtcbiAgICByZXR1cm4ge1xuICAgICAgaWQsXG4gICAgICB3YXZlLFxuICAgICAgcmVwcmVzZW50YXRpb24sXG4gICAgICBpc1Byb3BvcnRpb25hbDogdHJ1ZSxcbiAgICAgIGs6IHNwZWMuayxcbiAgICAgIGtMYWJlbDogc3BlYy5rTGFiZWwsXG4gICAgICBlcXVhdGlvblRleHQ6IHJlcHJlc2VudGF0aW9uID09PSAndGFibGUnID8gbnVsbCA6IHNwZWMuZXFMYWJlbCxcbiAgICAgIHBvaW50czogc3BlYy5wb2ludHMubWFwKChwKSA9PiAoeyAuLi5wIH0pKSxcbiAgICAgIGZhdWx0UmVhc29uOiAnbm9uZScsXG4gICAgICBleHBsYW5hdGlvbjogYFByb3BvcnRpb25hbCEgQ29uc3RhbnQgayA9IHkveCA9ICR7c3BlYy5rTGFiZWx9IHRocm91Z2ggKDAsIDApLmAsXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IGZhdWx0UG9vbCA9IHdhdmUgPT09IDEgPyBXQVZFMV9GQVVMVCA6IHdhdmUgPT09IDIgPyBXQVZFMl9GQVVMVCA6IFdBVkUzX0ZBVUxUO1xuICBjb25zdCBmU3BlYyA9IHBpY2soZmF1bHRQb29sLCBzZXJpYWxDb3VudGVyKTtcbiAgLy8gSWYgVmFyaWFibGUgR2VhciBpcyBzZWxlY3RlZCBvbiBlcXVhdGlvbi1vbmx5IG1vZGUsIHN3aXRjaCB0byB0YWJsZSBzbyB0aGUgcGxheWVyIGNhbiBpbnNwZWN0IHRoZSBudW1iZXJzXG4gIGNvbnN0IGZpbmFsUmVwOiBSZXByZXNlbnRhdGlvblR5cGUgPVxuICAgIGZTcGVjLnJlYXNvbiA9PT0gJ2luY29uc2lzdGVudF9yYXRpbycgJiYgcmVwcmVzZW50YXRpb24gPT09ICdlcXVhdGlvbidcbiAgICAgID8gJ3RhYmxlJ1xuICAgICAgOiByZXByZXNlbnRhdGlvbjtcblxuICByZXR1cm4ge1xuICAgIGlkLFxuICAgIHdhdmUsXG4gICAgcmVwcmVzZW50YXRpb246IGZpbmFsUmVwLFxuICAgIGlzUHJvcG9ydGlvbmFsOiBmYWxzZSxcbiAgICBrOiBudWxsLFxuICAgIGtMYWJlbDogJ04vQScsXG4gICAgZXF1YXRpb25UZXh0OiBmaW5hbFJlcCA9PT0gJ3RhYmxlJyA/IG51bGwgOiBmU3BlYy5lcUxhYmVsLFxuICAgIHBvaW50czogZlNwZWMucG9pbnRzLm1hcCgocCkgPT4gKHsgLi4ucCB9KSksXG4gICAgZmF1bHRSZWFzb246IGZTcGVjLnJlYXNvbixcbiAgICBleHBsYW5hdGlvbjogZlNwZWMuZXhwbGFuYXRpb24sXG4gIH07XG59XG5cbi8qKlxuICogUGVycGVuZGljdWxhciBkaXN0YW5jZSBmcm9tIHBvaW50ICh4LCB5KSB0byB0aGUgcmF5IHN0YXJ0aW5nIGF0ICgwLCAwKSBhdCBhbmdsZSB0aGV0YVJhZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHBvaW50RGlzdGFuY2VUb09yaWdpblJheShwdDogUG9pbnQyRCwgdGhldGFSYWQ6IG51bWJlcik6IG51bWJlciB7XG4gIGNvbnN0IGR4ID0gTWF0aC5jb3ModGhldGFSYWQpO1xuICBjb25zdCBkeSA9IE1hdGguc2luKHRoZXRhUmFkKTtcbiAgY29uc3QgZG90ID0gcHQueCAqIGR4ICsgcHQueSAqIGR5O1xuICBpZiAoZG90IDwgMCkgcmV0dXJuIE1hdGguaHlwb3QocHQueCwgcHQueSk7XG4gIC8vIDJEIGNyb3NzIHByb2R1Y3QgbWFnbml0dWRlIGdpdmVzIHBlcnBlbmRpY3VsYXIgZGlzdGFuY2UgdG8gdW5pdCByYXlcbiAgcmV0dXJuIE1hdGguYWJzKHB0LnggKiBkeSAtIHB0LnkgKiBkeCk7XG59XG5cbi8qKlxuICogQ2hlY2tzIGlmIGEgcmF5IGF0IHRoZXRhUmFkIGZyb20gKDAsIDApIHBhc3NlcyBjbGVhbmx5IHRocm91Z2ggYWxsIHBvaW50cyBvZiBhIHByb3BvcnRpb25hbCBtYWNoaW5lLlxuICovXG5leHBvcnQgZnVuY3Rpb24gaXNSYXlBbGlnbmVkV2l0aFByb2JsZW0ocHJvYmxlbTogTWFjaGluZVByb2JsZW0sIHRoZXRhUmFkOiBudW1iZXIpOiBib29sZWFuIHtcbiAgaWYgKCFwcm9ibGVtLmlzUHJvcG9ydGlvbmFsIHx8IHByb2JsZW0uayA9PT0gbnVsbCkgcmV0dXJuIGZhbHNlO1xuICBjb25zdCB0cnVlQW5nbGUgPSBNYXRoLmF0YW4ocHJvYmxlbS5rKTtcbiAgY29uc3QgYW5nbGVEaWZmRGVnID0gTWF0aC5hYnMoKHRoZXRhUmFkIC0gdHJ1ZUFuZ2xlKSAqICgxODAgLyBNYXRoLlBJKSk7XG4gIGlmIChhbmdsZURpZmZEZWcgPD0gNC4yKSByZXR1cm4gdHJ1ZTtcbiAgLy8gQWxzbyBhbGxvdyBpZiBldmVyeSBwbG90dGVkIHBvaW50IGlzIHdpdGhpbiAwLjUyIGdyaWQgdW5pdHMgb2YgdGhlIHJheVxuICByZXR1cm4gcHJvYmxlbS5wb2ludHMuZXZlcnkoKHB0KSA9PiBwb2ludERpc3RhbmNlVG9PcmlnaW5SYXkocHQsIHRoZXRhUmFkKSA8PSAwLjUyKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IEdhbWVTY3JlZW4sIEdhbWVTdGF0ZVNuYXBzaG90LCBNYWNoaW5lUHJvYmxlbSB9IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGZvcm1hdE51bWJlciwgZm9ybWF0U2xvcGVSZWFkb3V0IH0gZnJvbSAnLi4vbWF0aC9wcm9ibGVtcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlamVjdDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgSHVkT3ZlcmxheSB7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkVG9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRCb2R5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBpbnNwZWN0UGFuZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZ2FtZW92ZXJPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBmZWVkYmFja0Jhbm5lcjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBlbFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFN0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxXYXZlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFVuaXQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsU2hpZWxkczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSByZWFkb25seSBlbE1hY2hpbmVJZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxSZXBCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTcGVlZFZhbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxTcGVlZEZpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRXFCb3g6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsRXFUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFRhYmxlQm94OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFRhYmxlQm9keTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxBaW1LOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbFByb21wdEhpbnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsUmVqZWN0SG90a2V5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5SZWplY3Q6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgZWxUaXRsZUJlc3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5SZXN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEdvU2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGVsR29CZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBlbEdvV2F2ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgZWxHb0FjYzogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja1RpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWFkb25seSBpc0NvYXJzZVBvaW50ZXI6IGJvb2xlYW47XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICAgIHRoaXMuaHVkQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm9keScpITtcbiAgICB0aGlzLmluc3BlY3RQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnNwZWN0LXBhbmVsJykhO1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItb3ZlcmxheScpITtcbiAgICB0aGlzLmZlZWRiYWNrQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpITtcblxuICAgIHRoaXMuZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gICAgdGhpcy5lbFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICAgIHRoaXMuZWxXYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC13YXZlJykhO1xuICAgIHRoaXMuZWxVbml0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC11bml0JykhO1xuICAgIHRoaXMuZWxTaGllbGRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zaGllbGRzJykhO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5lbE1hY2hpbmVJZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtYWNoaW5lLWlkJykhO1xuICAgIHRoaXMuZWxSZXBCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXAtYmFkZ2UnKSE7XG4gICAgdGhpcy5lbFNwZWVkVmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWVkLWJvbnVzLXZhbCcpITtcbiAgICB0aGlzLmVsU3BlZWRGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NwZWVkLWJhci1maWxsJykhO1xuICAgIHRoaXMuZWxFcUJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcS1ib3gnKSE7XG4gICAgdGhpcy5lbEVxVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcS10ZXh0JykhO1xuICAgIHRoaXMuZWxUYWJsZUJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJsZS1ib3gnKSE7XG4gICAgdGhpcy5lbFRhYmxlQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YWJsZS1ib2R5JykhO1xuICAgIHRoaXMuZWxBaW1LID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FpbS1rLXZhbCcpITtcbiAgICB0aGlzLmVsUHJvbXB0SGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcm9tcHQtaGludCcpITtcbiAgICB0aGlzLmVsUmVqZWN0SG90a2V5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlamVjdC1ob3RrZXknKSE7XG4gICAgdGhpcy5idG5SZWplY3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlamVjdCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5lbFRpdGxlQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0JykhO1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbEdvU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tc2NvcmUnKSE7XG4gICAgdGhpcy5lbEdvQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1iZXN0JykhO1xuICAgIHRoaXMuZWxHb1dhdmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28td2F2ZScpITtcbiAgICB0aGlzLmVsR29BY2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYWNjJykhO1xuXG4gICAgdGhpcy5pc0NvYXJzZVBvaW50ZXIgPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIHR5cGVvZiB3aW5kb3cubWF0Y2hNZWRpYSA9PT0gJ2Z1bmN0aW9uJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIGlmICh0aGlzLmlzQ29hcnNlUG9pbnRlcikge1xuICAgICAgdGhpcy5lbFByb21wdEhpbnQudGV4dENvbnRlbnQgPVxuICAgICAgICAnRHJhZyBvciB0YXAgdGhlIGdyaWQgdG8gYWltICYgZmlyZSB0aGUgZ29sZCBvcmlnaW4gcmF5IGZyb20gKDAsIDApLCBvciB0YXAgUmVqZWN0IC8gRGl2ZXJ0Lic7XG4gICAgICB0aGlzLmVsUmVqZWN0SG90a2V5LnRleHRDb250ZW50ID0gJ1RhcCB0byBEaXZlcnQgRmF1bHR5IEJlbHQnO1xuICAgIH1cblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKGUpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICBjYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5SZWplY3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIGNhbGxiYWNrcy5vblJlamVjdCgpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgY2FsbGJhY2tzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNldFNjcmVlbihzY3JlZW46IEdhbWVTY3JlZW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgIHRoaXMuaHVkQm9keS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzY3JlZW4gIT09ICdwbGF5aW5nJyk7XG4gICAgaWYgKHNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmhpZGVGZWVkYmFjaygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRTdGFydEVuYWJsZWQoZW5hYmxlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuZGlzYWJsZWQgPSAhZW5hYmxlZDtcbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdHMoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy5lbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNCwgMSArIE1hdGguZmxvb3Ioc3RhdGUuc3RyZWFrIC8gMykpO1xuICAgIHRoaXMuZWxTdHJlYWsudGV4dENvbnRlbnQgPSBzdGF0ZS5zdHJlYWsgPiAwID8gYCR7c3RhdGUuc3RyZWFrfSAoJHttdWx0fXgpYCA6ICcwJztcbiAgICB0aGlzLmVsV2F2ZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS53YXZlKTtcbiAgICB0aGlzLmVsVW5pdC50ZXh0Q29udGVudCA9IGAke01hdGgubWluKHN0YXRlLnVuaXRJbldhdmUgKyAxLCBzdGF0ZS51bml0c1BlcldhdmUpfS8ke3N0YXRlLnVuaXRzUGVyV2F2ZX1gO1xuICAgIHRoaXMuZWxUaXRsZUJlc3QudGV4dENvbnRlbnQgPSBgQkVTVCBTSElGVDogJHtzdGF0ZS5oaWdoU2NvcmV9IEdFQVIgUEFSVFNgO1xuXG4gICAgY29uc3QgcGlwcyA9IHRoaXMuZWxTaGllbGRzLnF1ZXJ5U2VsZWN0b3JBbGwoJy5zaGllbGQtcGlwJyk7XG4gICAgcGlwcy5mb3JFYWNoKChwaXAsIGlkeCkgPT4ge1xuICAgICAgcGlwLmNsYXNzTGlzdC50b2dnbGUoJ2xvc3QnLCBpZHggPj0gc3RhdGUubGl2ZXMpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gc3RhdGUubXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBwdWJsaWMgc2V0TWFjaGluZShwcm9ibGVtOiBNYWNoaW5lUHJvYmxlbSB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXByb2JsZW0pIHJldHVybjtcbiAgICB0aGlzLmVsTWFjaGluZUlkLnRleHRDb250ZW50ID0gcHJvYmxlbS5pZDtcblxuICAgIGNvbnN0IGJhZGdlTWFwOiBSZWNvcmQ8TWFjaGluZVByb2JsZW1bJ3JlcHJlc2VudGF0aW9uJ10sIHN0cmluZz4gPSB7XG4gICAgICB0YWJsZTogJ1RBQkxFICsgR1JBUEgnLFxuICAgICAgZXF1YXRpb246ICdFUVVBVElPTiArIEdSQVBIJyxcbiAgICAgIG1peGVkOiAnTUlYRUQgU1BFQycsXG4gICAgfTtcbiAgICB0aGlzLmVsUmVwQmFkZ2UudGV4dENvbnRlbnQgPSBiYWRnZU1hcFtwcm9ibGVtLnJlcHJlc2VudGF0aW9uXTtcblxuICAgIGNvbnN0IHNob3dFcSA9IHByb2JsZW0uZXF1YXRpb25UZXh0ICE9PSBudWxsICYmIChwcm9ibGVtLnJlcHJlc2VudGF0aW9uID09PSAnZXF1YXRpb24nIHx8IHByb2JsZW0ucmVwcmVzZW50YXRpb24gPT09ICdtaXhlZCcpO1xuICAgIGNvbnN0IHNob3dUYWJsZSA9IHByb2JsZW0ucmVwcmVzZW50YXRpb24gPT09ICd0YWJsZScgfHwgcHJvYmxlbS5yZXByZXNlbnRhdGlvbiA9PT0gJ21peGVkJztcblxuICAgIHRoaXMuZWxFcUJveC5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc2hvd0VxKTtcbiAgICBpZiAoc2hvd0VxICYmIHByb2JsZW0uZXF1YXRpb25UZXh0KSB7XG4gICAgICB0aGlzLmVsRXFUZXh0LnRleHRDb250ZW50ID0gcHJvYmxlbS5lcXVhdGlvblRleHQ7XG4gICAgfVxuXG4gICAgdGhpcy5lbFRhYmxlQm94LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFzaG93VGFibGUpO1xuICAgIGlmIChzaG93VGFibGUpIHtcbiAgICAgIHRoaXMuZWxUYWJsZUJvZHkuaW5uZXJIVE1MID0gJyc7XG4gICAgICBmb3IgKGNvbnN0IHB0IG9mIHByb2JsZW0ucG9pbnRzKSB7XG4gICAgICAgIGNvbnN0IHRyID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndHInKTtcbiAgICAgICAgY29uc3QgdGRYID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndGQnKTtcbiAgICAgICAgY29uc3QgdGRZID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndGQnKTtcbiAgICAgICAgdGRYLnRleHRDb250ZW50ID0gZm9ybWF0TnVtYmVyKHB0LngpO1xuICAgICAgICB0ZFkudGV4dENvbnRlbnQgPSBmb3JtYXROdW1iZXIocHQueSk7XG4gICAgICAgIHRyLmFwcGVuZENoaWxkKHRkWCk7XG4gICAgICAgIHRyLmFwcGVuZENoaWxkKHRkWSk7XG4gICAgICAgIHRoaXMuZWxUYWJsZUJvZHkuYXBwZW5kQ2hpbGQodHIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVTcGVlZEJvbnVzKGJvbnVzOiBudW1iZXIsIG1heEJvbnVzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsIChib251cyAvIG1heEJvbnVzKSAqIDEwMCkpO1xuICAgIHRoaXMuZWxTcGVlZFZhbC50ZXh0Q29udGVudCA9IGArJHtNYXRoLnJvdW5kKGJvbnVzKX1gO1xuICAgIHRoaXMuZWxTcGVlZEZpbGwuc3R5bGUud2lkdGggPSBgJHtwY3QudG9GaXhlZCgxKX0lYDtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVBaW1SZWFkb3V0KHNsb3BlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsQWltSy50ZXh0Q29udGVudCA9IGZvcm1hdFNsb3BlUmVhZG91dChzbG9wZSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKHRleHQ6IHN0cmluZywga2luZDogJ29rJyB8ICdmYXVsdCcgfCAnaW5mbycsIGR1cmF0aW9uTXMgPSAyMDAwKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmZlZWRiYWNrVGltZXIpO1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci50ZXh0Q29udGVudCA9IHRleHQ7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc05hbWUgPSBgc2hvdyAke2tpbmR9YDtcbiAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5yZW1vdmUoJ3Nob3cnKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IG51bGw7XG4gICAgfSwgZHVyYXRpb25Ncyk7XG4gIH1cblxuICBwdWJsaWMgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLmZlZWRiYWNrVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5mZWVkYmFja1RpbWVyKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IG51bGw7XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnc2hvdycpO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lT3ZlcihzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLmVsR29TY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5lbEdvQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5oaWdoU2NvcmUpO1xuICAgIHRoaXMuZWxHb1dhdmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUud2F2ZSk7XG4gICAgY29uc3QgYWNjID0gc3RhdGUuYXR0ZW1wdHMgPiAwID8gTWF0aC5yb3VuZCgoc3RhdGUuY29ycmVjdENvdW50IC8gc3RhdGUuYXR0ZW1wdHMpICogMTAwKSA6IDA7XG4gICAgdGhpcy5lbEdvQWNjLnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHRoaXMuc2V0U2NyZWVuKCdnYW1lb3ZlcicpO1xuICB9XG5cbiAgLyoqXG4gICAqIFJldHVybnMgcmVzZXJ2ZWQgc2NyZWVuIG1hcmdpbnMgaW4gcGl4ZWxzIHNvIFBoYXNlciBsYXlzIG91dCB0aGUgY29vcmRpbmF0ZSBncmlkXG4gICAqIHdpdGhvdXQgY29sbGlkaW5nIHdpdGggdGhlIHRvcCBIVUQgYmFyIG9yIHRoZSByaWdodCBpbnNwZWN0aW9uIHBhbmVsLlxuICAgKi9cbiAgcHVibGljIGdldFJlc2VydmVkTWFyZ2lucyh2aWV3VzogbnVtYmVyLCB2aWV3SDogbnVtYmVyKTogeyB0b3A6IG51bWJlcjsgcmlnaHQ6IG51bWJlcjsgYm90dG9tOiBudW1iZXI7IGxlZnQ6IG51bWJlciB9IHtcbiAgICBjb25zdCBpc1BvcnRyYWl0UGhvbmUgPSB2aWV3VyA8PSA2MDAgJiYgdmlld0ggPiB2aWV3VztcbiAgICBpZiAoaXNQb3J0cmFpdFBob25lKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICB0b3A6IDY2LFxuICAgICAgICByaWdodDogMTQsXG4gICAgICAgIGJvdHRvbTogTWF0aC5yb3VuZCh2aWV3SCAqIDAuNDIpLFxuICAgICAgICBsZWZ0OiAxNCxcbiAgICAgIH07XG4gICAgfVxuICAgIGNvbnN0IHBhbmVsVyA9IHRoaXMuaW5zcGVjdFBhbmVsLm9mZnNldFdpZHRoIHx8ICh2aWV3VyA8PSA5MDAgPyAyNDUgOiAyOTYpO1xuICAgIGNvbnN0IHRvcEggPSB0aGlzLmh1ZFRvcC5vZmZzZXRIZWlnaHQgfHwgKHZpZXdIIDw9IDQ2MCA/IDQ0IDogNTgpO1xuICAgIHJldHVybiB7XG4gICAgICB0b3A6IHRvcEggKyAxOCxcbiAgICAgIHJpZ2h0OiBwYW5lbFcgKyAyNixcbiAgICAgIGJvdHRvbTogMTgsXG4gICAgICBsZWZ0OiAxOCxcbiAgICB9O1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxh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
