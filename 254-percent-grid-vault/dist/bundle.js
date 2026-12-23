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

  // ../tmp/pf-build-phaser-shim-w6VFtj/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-w6VFtj/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/BootScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("console_bg", "assets/backgrounds/bunker_console_bg.png");
      this.load.spritesheet("cell_states", "assets/sprites/cell_states_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.spritesheet("booster_icons", "assets/sprites/booster_icons_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
    }
    create() {
      if (!this.textures.exists("spark_dot")) {
        const canvas = this.textures.createCanvas("spark_dot", 32, 32);
        if (canvas) {
          const ctx = canvas.getContext();
          const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(0.4, "rgba(0,230,118,0.85)");
          grad.addColorStop(1, "rgba(0,230,118,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          canvas.refresh();
        }
      }
      const startVault = () => {
        this.scene.start("VaultScene");
      };
      if (document.fonts && document.fonts.load) {
        Promise.all([
          document.fonts.load("16px ChakraPetch"),
          document.fonts.load("16px SpaceMono"),
          document.fonts.ready
        ]).then(startVault).catch(startVault);
      } else {
        startVault();
      }
    }
  };

  // src/scenes/VaultScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/levels.ts
  var CONDUIT_CHALLENGES = [
    // Sector 1: Percentages & Decimals on the 100-cell bank
    {
      id: 1,
      sector: 1,
      sectorName: "SECTOR 01 \xB7 DIRECT BANK",
      mode: "percent",
      prompt: "40%",
      subLabel: "PERCENT \u2192 100-CELL BANK",
      targetCells: 40,
      hint: "40% means 40 out of 100 cells (4 full rows)."
    },
    {
      id: 2,
      sector: 1,
      sectorName: "SECTOR 01 \xB7 DIRECT BANK",
      mode: "decimal",
      prompt: "0.65",
      subLabel: "DECIMAL \u2192 100-CELL BANK",
      targetCells: 65,
      hint: "0.65 = 65 hundredths = 65 cells (6 rows + 5 cells)."
    },
    {
      id: 3,
      sector: 1,
      sectorName: "SECTOR 01 \xB7 DIRECT BANK",
      mode: "percent",
      prompt: "28%",
      subLabel: "PERCENT \u2192 100-CELL BANK",
      targetCells: 28,
      hint: "28% = 28 cells (2 full rows + 8 cells)."
    },
    {
      id: 4,
      sector: 1,
      sectorName: "SECTOR 01 \xB7 DIRECT BANK",
      mode: "decimal",
      prompt: "0.07",
      subLabel: "DECIMAL \u2192 100-CELL BANK",
      targetCells: 7,
      hint: "0.07 = 7 hundredths = 7 cells (not 70!)."
    },
    // Sector 2: Fractions -> Hundredths / Percentages
    {
      id: 5,
      sector: 2,
      sectorName: "SECTOR 02 \xB7 FRACTION CONDUITS",
      mode: "fraction",
      prompt: "3 / 4",
      subLabel: "FRACTION \u2192 100-CELL BANK",
      targetCells: 75,
      hint: "3/4 = 75/100 = 75 cells (7 rows + 5 cells)."
    },
    {
      id: 6,
      sector: 2,
      sectorName: "SECTOR 02 \xB7 FRACTION CONDUITS",
      mode: "fraction",
      prompt: "2 / 5",
      subLabel: "FRACTION \u2192 100-CELL BANK",
      targetCells: 40,
      hint: "2/5 = 40/100 = 40 cells (4 full rows)."
    },
    {
      id: 7,
      sector: 2,
      sectorName: "SECTOR 02 \xB7 FRACTION CONDUITS",
      mode: "fraction",
      prompt: "7 / 10",
      subLabel: "FRACTION \u2192 100-CELL BANK",
      targetCells: 70,
      hint: "7/10 = 70/100 = 70 cells (7 full rows)."
    },
    {
      id: 8,
      sector: 2,
      sectorName: "SECTOR 02 \xB7 FRACTION CONDUITS",
      mode: "fraction",
      prompt: "3 / 20",
      subLabel: "FRACTION \u2192 100-CELL BANK",
      targetCells: 15,
      hint: "3/20 = 15/100 = 15 cells (1 row + 5 cells)."
    },
    // Sector 3: Percent of a Number (1 cell = 1 kWh)
    {
      id: 9,
      sector: 3,
      sectorName: "SECTOR 03 \xB7 kWh OUTPUT",
      mode: "percent_of_number",
      prompt: "50% of 60 kWh",
      subLabel: "1 CELL = 1 kWh \xB7 CHARGE OUTPUT",
      targetCells: 30,
      baseNumber: 60,
      percentValue: 50,
      hint: "50% is half of 60 kWh = 30 kWh (30 cells)."
    },
    {
      id: 10,
      sector: 3,
      sectorName: "SECTOR 03 \xB7 kWh OUTPUT",
      mode: "percent_of_number",
      prompt: "25% of 80 kWh",
      subLabel: "1 CELL = 1 kWh \xB7 CHARGE OUTPUT",
      targetCells: 20,
      baseNumber: 80,
      percentValue: 25,
      hint: "25% is 1/4 of 80 kWh = 20 kWh (20 cells)."
    },
    {
      id: 11,
      sector: 3,
      sectorName: "SECTOR 03 \xB7 kWh OUTPUT",
      mode: "percent_of_number",
      prompt: "35% of 80 kWh",
      subLabel: "1 CELL = 1 kWh \xB7 CHARGE OUTPUT",
      targetCells: 28,
      baseNumber: 80,
      percentValue: 35,
      hint: "10% of 80 is 8, so 30% is 24 and 5% is 4 \u2192 28 kWh."
    },
    {
      id: 12,
      sector: 3,
      sectorName: "SECTOR 03 \xB7 kWh OUTPUT",
      mode: "percent_of_number",
      prompt: "45% of 120 kWh",
      subLabel: "1 CELL = 1 kWh \xB7 CHARGE OUTPUT",
      targetCells: 54,
      baseNumber: 120,
      percentValue: 45,
      hint: "50% of 120 is 60; minus 5% (6) = 54 kWh (54 cells)."
    }
  ];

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
  var TRACKS = {
    bgm: "assets/audio/bunker_bgm.mp3",
    cell_on: "assets/audio/cell_on.wav",
    cell_off: "assets/audio/cell_off.wav",
    row_fill: "assets/audio/row_fill.wav",
    conduit_lock: "assets/audio/conduit_lock.wav",
    breaker_trip: "assets/audio/breaker_trip.wav",
    fuse_reset: "assets/audio/fuse_reset.wav",
    booster: "assets/audio/booster.wav",
    undercharge: "assets/audio/undercharge.wav",
    victory: "assets/audio/victory.wav"
  };
  var VaultAudio = class {
    manager;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "percent_grid_vault_muted",
        defaultSfxMinGapMs: 28
      });
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.loadingPromise) {
        this.loadingPromise = this.manager.load(TRACKS).then(() => {
          this.loaded = true;
          if (!this.bgmStarted) {
            this.bgmStarted = true;
            this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
          }
        }).catch(() => {
        });
      } else if (this.loaded && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 400 });
      }
    }
    playCellToggle(on, chargedCount) {
      if (!this.loaded) return;
      const pitch = 0.85 + Math.min(100, Math.max(0, chargedCount)) * 65e-4;
      this.manager.playSfx(on ? "cell_on" : "cell_off", {
        volume: on ? 0.55 : 0.42,
        rate: on ? pitch : 0.96,
        minGapMs: 22
      });
    }
    playRowFill(on) {
      if (!this.loaded) return;
      this.manager.playSfx(on ? "row_fill" : "cell_off", {
        volume: 0.62,
        rate: on ? 1.05 : 0.82,
        minGapMs: 40
      });
    }
    playConduitLock() {
      if (!this.loaded) return;
      this.manager.playSfx("conduit_lock", { volume: 0.78, minGapMs: 80 });
    }
    playBreakerTrip() {
      if (!this.loaded) return;
      this.manager.playSfx("breaker_trip", { volume: 0.8, minGapMs: 120 });
    }
    playFuseReset() {
      if (!this.loaded) return;
      this.manager.playSfx("fuse_reset", { volume: 0.65, minGapMs: 80 });
    }
    playBooster() {
      if (!this.loaded) return;
      this.manager.playSfx("booster", { volume: 0.7, minGapMs: 80 });
    }
    playUndercharge() {
      if (!this.loaded) return;
      this.manager.playSfx("undercharge", { volume: 0.68, minGapMs: 100 });
    }
    playVictory() {
      if (!this.loaded) return;
      this.manager.playSfx("victory", { volume: 0.82, minGapMs: 200 });
    }
    toggleMute() {
      this.manager.unlock();
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };
  var vaultAudio = new VaultAudio();

  // src/storage.ts
  var STORAGE_KEY = "percent_grid_vault_records";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    conduitsCleared: 0
  };
  async function loadRecords() {
    const raw = await loadState(STORAGE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE };
    }
    return {
      schemaVersion: 1,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
      bestStreak: Number.isFinite(raw.bestStreak) ? Math.max(0, Number(raw.bestStreak)) : 0,
      conduitsCleared: Number.isFinite(raw.conduitsCleared) ? Math.max(0, Number(raw.conduitsCleared)) : 0
    };
  }
  async function saveRecords(data) {
    await saveState(STORAGE_KEY, data);
  }
  function bindAutoSave(getData) {
    return registerAutoSave(() => ({ [STORAGE_KEY]: getData() }), { intervalMs: 12e3 });
  }

  // src/scenes/VaultScene.ts
  var GRID_DIM = 10;
  var TOTAL_CELLS = 100;
  var FUSE_COOLDOWN_SEC = 2.5;
  var PRECISION_DURATION_SEC = 8;
  var CELL_BODY_PX = 256;
  var ICON_BODY_PX = 256;
  var VaultScene = class extends import_phaser2.default.Scene {
    // Core gameplay state
    screen = "title";
    conduitIndex = 0;
    score = 0;
    streak = 0;
    bestRunStreak = 0;
    lives = 3;
    victory = false;
    paused = false;
    cells = new Array(TOTAL_CELLS).fill(false);
    chargedCount = 0;
    // Breaker & boosters
    breakerTripped = false;
    fuseCooldown = 0;
    precisionCharges = 3;
    magnetCharges = 3;
    precisionTimer = 0;
    lockTransitionTimer = 0;
    feedbackText = "TAP OR DRAG CELLS \xB7 USE ROW STRIP FOR FAST FILL";
    feedbackColor = "#8FA4B8";
    feedbackTimer = 0;
    // Persistent records
    records = { ...DEFAULT_SAVE };
    unsubAutoSave = null;
    // Input & drag-painting state
    isPaintingGrid = false;
    paintMode = "on";
    lastPaintX = 0;
    lastPaintY = 0;
    isPaintingRows = false;
    rowPaintMode = "on";
    lastRowY = 0;
    cursorRow = 0;
    cursorCol = 0;
    showKeyboardCursor = false;
    gamepadCooldown = 0;
    prevGamepadButtons = [];
    // Visuals
    bgImage;
    consoleGraphics;
    chargeBarGraphics;
    overlayGraphics;
    cellSprites = [];
    rowLabels = [];
    rowIndicators = [];
    particles;
    // Top HUD
    hudTitleText;
    hudConduitText;
    hudScoreText;
    hudStreakText;
    muteBtn;
    // Right Command Panel texts
    sectorText;
    targetHeaderText;
    targetPromptText;
    targetSubText;
    telemetryCellsText;
    telemetryUnitText;
    statusBannerText;
    meterLabelTop;
    meterLabelBot;
    // Interactive Buttons
    bulkButtons = [];
    precisionBtn;
    magnetBtn;
    fuseBtn;
    fuseBarGraphics;
    engageBtn;
    // Title & GameOver overlays
    titleContainer;
    titleBg;
    titleMainText;
    titleSubText;
    titleRecordText;
    titleHintText;
    startBtn;
    titleBackdropZone;
    endContainer;
    endBg;
    endTitleText;
    endStatsText;
    restartBtn;
    // Cached layout geometry
    gridLeft = 0;
    gridTop = 0;
    gridSize = 0;
    cellPitch = 0;
    cellVisualSize = 0;
    rowStripLeft = 0;
    rowStripW = 0;
    meterX = 0;
    meterW = 0;
    rightPanelX = 0;
    rightPanelW = 0;
    fuseBarRect = { x: 0, y: 0, w: 0, h: 0 };
    // Ambient title wave timer
    ambientTime = 0;
    isCoarsePointer = false;
    // Resize listener reference for clean shutdown
    onResizeBound;
    constructor() {
      super({ key: "VaultScene" });
    }
    init() {
      this.screen = "title";
      this.conduitIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestRunStreak = 0;
      this.lives = 3;
      this.victory = false;
      this.paused = false;
      this.cells = new Array(TOTAL_CELLS).fill(false);
      this.chargedCount = 0;
      this.breakerTripped = false;
      this.fuseCooldown = 0;
      this.precisionCharges = 3;
      this.magnetCharges = 3;
      this.precisionTimer = 0;
      this.lockTransitionTimer = 0;
      this.isPaintingGrid = false;
      this.isPaintingRows = false;
      this.cursorRow = 0;
      this.cursorCol = 0;
      this.showKeyboardCursor = false;
      this.ambientTime = 0;
      this.cellSprites = [];
      this.rowLabels = [];
      this.rowIndicators = [];
      this.bulkButtons = [];
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    }
    create() {
      this.cameras.main.setBackgroundColor("#0D1116");
      this.bgImage = this.add.image(0, 0, "console_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.consoleGraphics = this.add.graphics().setDepth(1);
      this.chargeBarGraphics = this.add.graphics().setDepth(3);
      this.overlayGraphics = this.add.graphics().setDepth(5);
      this.fuseBarGraphics = this.add.graphics().setDepth(6);
      for (let i = 0; i < TOTAL_CELLS; i++) {
        const spr = this.add.image(0, 0, "cell_states", 0).setDepth(3);
        this.cellSprites.push(spr);
      }
      for (let r = 0; r < GRID_DIM; r++) {
        const g = this.add.graphics().setDepth(3);
        this.rowIndicators.push(g);
        const txt = this.add.text(0, 0, `${(r + 1) * 10}`, {
          fontFamily: "SpaceMono",
          fontSize: "12px",
          color: "#7D95AA"
        }).setOrigin(0.5, 0.5).setDepth(4);
        this.rowLabels.push(txt);
      }
      this.particles = this.add.particles(0, 0, "spark_dot", {
        emitting: false,
        lifespan: { min: 220, max: 520 },
        speed: { min: 60, max: 220 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 0.95, end: 0 },
        blendMode: "ADD"
      });
      this.particles.setDepth(20);
      this.hudTitleText = this.add.text(0, 0, "PERCENT GRID VAULT", {
        fontFamily: "ChakraPetch",
        fontSize: "20px",
        color: "#E6F4F1"
      }).setOrigin(0, 0.5).setDepth(6);
      this.hudConduitText = this.add.text(0, 0, "CONDUIT 01 / 12", {
        fontFamily: "SpaceMono",
        fontSize: "15px",
        color: "#00E676"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "SpaceMono",
        fontSize: "15px",
        color: "#E6F4F1"
      }).setOrigin(1, 0.5).setDepth(6);
      this.hudStreakText = this.add.text(0, 0, "STREAK 0", {
        fontFamily: "SpaceMono",
        fontSize: "14px",
        color: "#38BDF8"
      }).setOrigin(1, 0.5).setDepth(6);
      this.muteBtn = this.createButton("mute", "SFX ON", 1096065, () => {
        const muted = vaultAudio.toggleMute();
        this.muteBtn.label.setText(muted ? "MUTED" : "SFX ON");
        this.drawButton(this.muteBtn, false);
      });
      this.meterLabelTop = this.add.text(0, 0, "100", {
        fontFamily: "SpaceMono",
        fontSize: "11px",
        color: "#7D95AA"
      }).setOrigin(0.5, 1).setDepth(6);
      this.meterLabelBot = this.add.text(0, 0, "0", {
        fontFamily: "SpaceMono",
        fontSize: "11px",
        color: "#7D95AA"
      }).setOrigin(0.5, 0).setDepth(6);
      this.sectorText = this.add.text(0, 0, "SECTOR 01 \xB7 DIRECT BANK", {
        fontFamily: "SpaceMono",
        fontSize: "13px",
        color: "#00E676"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.targetHeaderText = this.add.text(0, 0, "TARGET CHARGE", {
        fontFamily: "ChakraPetch",
        fontSize: "13px",
        color: "#8FA4B8"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.targetPromptText = this.add.text(0, 0, "40%", {
        fontFamily: "SpaceMono",
        fontSize: "42px",
        color: "#F4FFFA"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.targetSubText = this.add.text(0, 0, "PERCENT \u2192 100-CELL BANK", {
        fontFamily: "ChakraPetch",
        fontSize: "13px",
        color: "#6CE5B1"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.telemetryCellsText = this.add.text(0, 0, "ACTIVE: 0 / 100 CELLS", {
        fontFamily: "SpaceMono",
        fontSize: "18px",
        color: "#E6F4F1"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.telemetryUnitText = this.add.text(0, 0, "BANK OUTPUT: 0% \xB7 0.00", {
        fontFamily: "SpaceMono",
        fontSize: "13px",
        color: "#8FA4B8"
      }).setOrigin(0.5, 0.5).setDepth(6);
      this.statusBannerText = this.add.text(0, 0, this.feedbackText, {
        fontFamily: "ChakraPetch",
        fontSize: "13px",
        color: "#8FA4B8",
        align: "center",
        wordWrap: { width: 320 }
      }).setOrigin(0.5, 0.5).setDepth(6);
      const bulkDefs = [
        { id: "m10", text: "-10", color: 4674921, action: () => this.applyBulkDelta(-10) },
        { id: "m5", text: "-5", color: 4674921, action: () => this.applyBulkDelta(-5) },
        { id: "p5", text: "+5", color: 366185, action: () => this.applyBulkDelta(5) },
        { id: "p10", text: "+10", color: 1096065, action: () => this.applyBulkDelta(10) },
        { id: "clr", text: "CLEAR", color: 14251782, action: () => this.clearAllCells(true) }
      ];
      for (const def of bulkDefs) {
        this.bulkButtons.push(this.createButton(def.id, def.text, def.color, def.action));
      }
      this.precisionBtn = this.createButton(
        "precision",
        "OVERRIDE",
        440020,
        () => this.activatePrecisionOverride(),
        0,
        "x3"
      );
      this.magnetBtn = this.createButton(
        "magnet",
        "MAGNET",
        1096065,
        () => this.activateEnergyMagnet(),
        1,
        "x3"
      );
      this.fuseBtn = this.createButton(
        "fuse",
        "BREAKER",
        16096779,
        () => {
          if (this.breakerTripped) {
            this.setFeedback("FUSE COOLING DOWN \u2014 STAND BY", "#FF7043", 1.2);
          } else {
            this.setFeedback("BREAKER NOMINAL \u2014 DO NOT OVERCHARGE", "#6CE5B1", 1.6);
          }
        },
        2,
        "OK"
      );
      this.engageBtn = this.createButton(
        "engage",
        "ENGAGE CONDUIT",
        58998,
        () => this.engageConduit()
      );
      this.createTitleOverlay();
      this.createEndOverlay();
      this.bindPointerInput();
      this.bindKeyboardInput();
      this.onResizeBound = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
        if (this.unsubAutoSave) {
          this.unsubAutoSave();
          this.unsubAutoSave = null;
        }
      });
      loadRecords().then((data) => {
        this.records = data;
        this.refreshTitleRecord();
      }).catch(() => {
      });
      this.unsubAutoSave = bindAutoSave(() => ({
        schemaVersion: 1,
        highScore: Math.max(this.records.highScore, this.score),
        bestStreak: Math.max(this.records.bestStreak, this.bestRunStreak),
        conduitsCleared: Math.max(this.records.conduitsCleared, this.conduitIndex)
      }));
      this.layout(this.scale.width, this.scale.height);
      this.updateChallengeUI();
      this.refreshGridVisuals();
      this.registerWindowHandle();
    }
    createButton(id, text, accentColor, onClick, iconFrame, subText) {
      const bg = this.add.graphics().setDepth(5);
      const label = this.add.text(0, 0, text, {
        fontFamily: "ChakraPetch",
        fontSize: "15px",
        color: "#F4FFFA"
      }).setOrigin(0.5, 0.5).setDepth(6);
      let subLabel;
      if (subText !== void 0) {
        subLabel = this.add.text(0, 0, subText, {
          fontFamily: "SpaceMono",
          fontSize: "12px",
          color: "#94A3B8"
        }).setOrigin(0.5, 0.5).setDepth(6);
      }
      let icon;
      if (iconFrame !== void 0) {
        icon = this.add.image(0, 0, "booster_icons", iconFrame).setDepth(6);
      }
      const hitZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true }).setDepth(7);
      const spec = {
        id,
        x: 0,
        y: 0,
        w: 10,
        h: 10,
        bg,
        label,
        subLabel,
        icon,
        hitZone,
        enabled: true,
        accentColor
      };
      hitZone.on("pointerdown", (pointer) => {
        pointer.event?.stopPropagation?.();
        vaultAudio.unlockAndStartBgm();
        if (!spec.enabled) return;
        this.drawButton(spec, true);
        onClick();
      });
      hitZone.on("pointerup", () => this.drawButton(spec, false));
      hitZone.on("pointerout", () => this.drawButton(spec, false));
      return spec;
    }
    positionButton(btn, x, y, w, h, fontSize, iconSize = 0) {
      btn.x = x;
      btn.y = y;
      btn.w = w;
      btn.h = h;
      btn.hitZone.setPosition(x + w / 2, y + h / 2).setSize(w, h);
      btn.label.setFontSize(fontSize);
      if (btn.icon && btn.subLabel) {
        const ic = Math.max(20, iconSize);
        btn.icon.setScale(ic / ICON_BODY_PX);
        if (h >= 66) {
          btn.icon.setPosition(x + w / 2, y + h * 0.3);
          btn.label.setPosition(x + w / 2, y + h * 0.64);
          btn.subLabel.setFontSize(Math.max(11, Math.floor(fontSize * 0.85)));
          btn.subLabel.setPosition(x + w / 2, y + h * 0.84);
        } else {
          btn.icon.setPosition(x + Math.min(22, w * 0.2), y + h / 2);
          btn.label.setPosition(x + w * 0.56, y + h * 0.36);
          btn.subLabel.setFontSize(Math.max(10, Math.floor(fontSize * 0.85)));
          btn.subLabel.setPosition(x + w * 0.56, y + h * 0.72);
        }
      } else {
        btn.label.setPosition(x + w / 2, y + h / 2);
      }
      this.drawButton(btn, false);
    }
    drawButton(btn, pressed) {
      const g = btn.bg;
      g.clear();
      const { x, y, w, h, accentColor, enabled } = btn;
      const isEngage = btn.id === "engage" || btn.id === "start" || btn.id === "restart";
      const fill = !enabled ? 1712168 : isEngage ? pressed ? 366185 : 998188 : pressed ? 2503233 : 1449254;
      const border = !enabled ? 3359061 : accentColor;
      const borderAlpha = !enabled ? 0.5 : isEngage ? 1 : 0.75;
      g.fillStyle(fill, isEngage ? 0.96 : 0.92);
      g.fillRoundedRect(x, y, w, h, 8);
      g.lineStyle(isEngage ? 2.5 : 1.5, border, borderAlpha);
      g.strokeRoundedRect(x, y, w, h, 8);
      if (isEngage && enabled) {
        g.fillStyle(accentColor, pressed ? 0.28 : 0.16);
        g.fillRoundedRect(x + 2, y + 2, w - 4, h - 4, 6);
      }
      btn.label.setColor(!enabled ? "#64748B" : isEngage ? "#E8FFF5" : "#E2E8F0");
    }
    createTitleOverlay() {
      this.titleContainer = this.add.container(0, 0).setDepth(30);
      this.titleBg = this.add.graphics();
      this.titleBackdropZone = this.add.zone(0, 0, 10, 10).setOrigin(0, 0).setInteractive();
      this.titleMainText = this.add.text(0, 0, "PERCENT GRID VAULT", {
        fontFamily: "ChakraPetch",
        fontSize: "42px",
        color: "#E8FFF5",
        stroke: "#062116",
        strokeThickness: 6
      }).setOrigin(0.5, 0.5);
      this.titleSubText = this.add.text(
        0,
        0,
        "CHARGE THE 100-CELL SOLAR BANK TO EXACT FRACTIONS, DECIMALS, PERCENTS & kWh OUTPUTS",
        {
          fontFamily: "ChakraPetch",
          fontSize: "15px",
          color: "#7CE8B5",
          align: "center",
          wordWrap: { width: 560 }
        }
      ).setOrigin(0.5, 0.5);
      this.titleHintText = this.add.text(
        0,
        0,
        this.isCoarsePointer ? "DRAG ACROSS CELLS OR SWIPE THE ROW STRIP \xB7 DON\u2019T OVERCHARGE" : "DRAG-PAINT CELLS \xB7 SWIPE LEFT ROW STRIP \xB7 PRESS SPACE TO ENGAGE",
        {
          fontFamily: "SpaceMono",
          fontSize: "13px",
          color: "#94A3B8",
          align: "center",
          wordWrap: { width: 560 }
        }
      ).setOrigin(0.5, 0.5);
      this.titleRecordText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono",
        fontSize: "13px",
        color: "#38BDF8"
      }).setOrigin(0.5, 0.5);
      this.startBtn = this.createButton("start", "INITIALIZE VAULT", 58998, () => {
        this.startRun();
      });
      this.startBtn.bg.setDepth(32);
      this.startBtn.label.setDepth(33);
      this.startBtn.hitZone.setDepth(34);
      this.titleBackdropZone.on("pointerdown", () => {
        vaultAudio.unlockAndStartBgm();
        this.startRun();
      });
      this.titleContainer.add([
        this.titleBackdropZone,
        this.titleBg,
        this.titleMainText,
        this.titleSubText,
        this.titleHintText,
        this.titleRecordText
      ]);
    }
    createEndOverlay() {
      this.endContainer = this.add.container(0, 0).setDepth(30).setVisible(false);
      this.endBg = this.add.graphics();
      this.endTitleText = this.add.text(0, 0, "VAULT FULLY ENERGIZED", {
        fontFamily: "ChakraPetch",
        fontSize: "36px",
        color: "#00E676",
        stroke: "#062116",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5);
      this.endStatsText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono",
        fontSize: "16px",
        color: "#E6F4F1",
        align: "center",
        lineSpacing: 8
      }).setOrigin(0.5, 0.5);
      this.restartBtn = this.createButton("restart", "RECALIBRATE VAULT", 58998, () => {
        this.startRun();
      });
      this.restartBtn.bg.setDepth(32).setVisible(false);
      this.restartBtn.label.setDepth(33).setVisible(false);
      this.restartBtn.hitZone.setDepth(34).setVisible(false);
      this.endContainer.add([this.endBg, this.endTitleText, this.endStatsText]);
    }
    refreshTitleRecord() {
      if (!this.titleRecordText) return;
      if (this.records.highScore > 0) {
        this.titleRecordText.setText(
          `BEST SCORE: ${this.records.highScore}  \xB7  BEST STREAK: ${this.records.bestStreak}`
        );
      } else {
        this.titleRecordText.setText("12 EMERGENCY CONDUITS AWAITING CALIBRATION");
      }
    }
    startRun() {
      vaultAudio.unlockAndStartBgm();
      this.screen = "playing";
      this.conduitIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.bestRunStreak = 0;
      this.lives = 3;
      this.victory = false;
      this.breakerTripped = false;
      this.fuseCooldown = 0;
      this.precisionCharges = 3;
      this.magnetCharges = 3;
      this.precisionTimer = 0;
      this.lockTransitionTimer = 0;
      this.cells.fill(false);
      this.chargedCount = 0;
      this.titleContainer.setVisible(false);
      this.setButtonVisible(this.startBtn, false);
      this.endContainer.setVisible(false);
      this.setButtonVisible(this.restartBtn, false);
      this.setFeedback(
        this.isCoarsePointer ? "DRAG CELLS OR SWIPE ROW STRIP TO CHARGE" : "DRAG-PAINT CELLS OR SWIPE ROW STRIP \xB7 SPACE TO ENGAGE",
        "#8FA4B8",
        3.5
      );
      this.updateChallengeUI();
      this.refreshGridVisuals();
      vaultAudio.playFuseReset();
    }
    setButtonVisible(btn, visible) {
      btn.bg.setVisible(visible);
      btn.label.setVisible(visible);
      btn.hitZone.setVisible(visible);
      if (visible) {
        btn.hitZone.setInteractive({ useHandCursor: true });
      } else {
        btn.hitZone.disableInteractive();
      }
      btn.subLabel?.setVisible(visible);
      btn.icon?.setVisible(visible);
    }
    currentChallenge() {
      return CONDUIT_CHALLENGES[Math.min(this.conduitIndex, CONDUIT_CHALLENGES.length - 1)];
    }
    bindPointerInput() {
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
          return;
        }
        vaultAudio.unlockAndStartBgm();
        if (this.isInsideGrid(pointer.x, pointer.y)) {
          const cell = this.pointToCell(pointer.x, pointer.y);
          if (cell) {
            this.showKeyboardCursor = false;
            this.isPaintingGrid = true;
            this.lastPaintX = pointer.x;
            this.lastPaintY = pointer.y;
            const idx = cell.row * GRID_DIM + cell.col;
            this.paintMode = this.cells[idx] ? "off" : "on";
            this.applyCellState(idx, this.paintMode === "on", true);
          }
          return;
        }
        if (this.isInsideRowStrip(pointer.x, pointer.y)) {
          const row = import_phaser2.default.Math.Clamp(
            Math.floor((pointer.y - this.gridTop) / this.cellPitch),
            0,
            GRID_DIM - 1
          );
          this.showKeyboardCursor = false;
          this.isPaintingRows = true;
          this.lastRowY = pointer.y;
          const rowLit = this.countRowLit(row);
          this.rowPaintMode = rowLit === GRID_DIM ? "off" : "on";
          this.applyRowState(row, this.rowPaintMode === "on");
        }
      });
      this.input.on("pointermove", (pointer) => {
        if (!pointer.isDown || this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
          return;
        }
        if (this.isPaintingGrid) {
          const dx = pointer.x - this.lastPaintX;
          const dy = pointer.y - this.lastPaintY;
          const dist = Math.hypot(dx, dy);
          const step = Math.max(4, this.cellPitch * 0.3);
          const steps = Math.max(1, Math.ceil(dist / step));
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const sx = this.lastPaintX + dx * t;
            const sy = this.lastPaintY + dy * t;
            if (this.isInsideGrid(sx, sy)) {
              const cell = this.pointToCell(sx, sy);
              if (cell) {
                const idx = cell.row * GRID_DIM + cell.col;
                this.applyCellState(idx, this.paintMode === "on", true);
              }
            }
          }
          this.lastPaintX = pointer.x;
          this.lastPaintY = pointer.y;
          return;
        }
        if (this.isPaintingRows) {
          const dy = pointer.y - this.lastRowY;
          const steps = Math.max(1, Math.ceil(Math.abs(dy) / Math.max(6, this.cellPitch * 0.35)));
          for (let s = 1; s <= steps; s++) {
            const sy = this.lastRowY + dy * s / steps;
            if (sy >= this.gridTop && sy <= this.gridTop + this.gridSize) {
              const row = import_phaser2.default.Math.Clamp(
                Math.floor((sy - this.gridTop) / this.cellPitch),
                0,
                GRID_DIM - 1
              );
              this.applyRowState(row, this.rowPaintMode === "on");
            }
          }
          this.lastRowY = pointer.y;
        }
      });
      const endPainting = () => {
        const wasPainting = this.isPaintingGrid || this.isPaintingRows;
        this.isPaintingGrid = false;
        this.isPaintingRows = false;
        if (wasPainting && this.screen === "playing" && !this.breakerTripped && this.lockTransitionTimer <= 0) {
          const target = this.currentChallenge().targetCells;
          if (this.chargedCount > target && this.precisionTimer <= 0) {
            this.tripBreaker();
          }
        }
      };
      this.input.on("pointerup", endPainting);
      this.input.on("pointerupoutside", endPainting);
    }
    bindKeyboardInput() {
      const kb = this.input.keyboard;
      if (!kb) return;
      kb.on("keydown", (ev) => {
        if (this.screen === "title") {
          if (ev.code === "Space" || ev.code === "Enter") {
            this.startRun();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (ev.code === "Space" || ev.code === "Enter") {
            this.startRun();
          }
          return;
        }
        if (this.paused || this.breakerTripped || this.lockTransitionTimer > 0) return;
        switch (ev.code) {
          case "ArrowUp":
          case "KeyW":
            this.showKeyboardCursor = true;
            this.cursorRow = (this.cursorRow + GRID_DIM - 1) % GRID_DIM;
            this.refreshGridVisuals();
            break;
          case "ArrowDown":
          case "KeyS":
            this.showKeyboardCursor = true;
            this.cursorRow = (this.cursorRow + 1) % GRID_DIM;
            this.refreshGridVisuals();
            break;
          case "ArrowLeft":
          case "KeyA":
            this.showKeyboardCursor = true;
            this.cursorCol = (this.cursorCol + GRID_DIM - 1) % GRID_DIM;
            this.refreshGridVisuals();
            break;
          case "ArrowRight":
          case "KeyD":
            this.showKeyboardCursor = true;
            this.cursorCol = (this.cursorCol + 1) % GRID_DIM;
            this.refreshGridVisuals();
            break;
          case "KeyF":
          case "KeyZ": {
            this.showKeyboardCursor = true;
            const idx = this.cursorRow * GRID_DIM + this.cursorCol;
            this.applyCellState(idx, !this.cells[idx], true);
            this.checkImmediateOvercharge();
            break;
          }
          case "KeyR": {
            this.showKeyboardCursor = true;
            const full = this.countRowLit(this.cursorRow) === GRID_DIM;
            this.applyRowState(this.cursorRow, !full);
            this.checkImmediateOvercharge();
            break;
          }
          case "Digit1":
            this.activatePrecisionOverride();
            break;
          case "Digit2":
            this.activateEnergyMagnet();
            break;
          case "Backspace":
          case "KeyC":
            this.clearAllCells(true);
            break;
          case "Space":
          case "Enter":
            this.engageConduit();
            break;
        }
      });
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      let pad = null;
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          pad = pads[i];
          break;
        }
      }
      if (!pad) return;
      const pressed = pad.buttons.map((b) => b.pressed);
      const justPressed = (idx) => pressed[idx] && !this.prevGamepadButtons[idx];
      if (this.screen !== "playing") {
        if (justPressed(0) || justPressed(9)) {
          this.startRun();
        }
        this.prevGamepadButtons = pressed;
        return;
      }
      if (this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
        this.prevGamepadButtons = pressed;
        return;
      }
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      const ax = pad.axes[0] ?? 0;
      const ay = pad.axes[1] ?? 0;
      if (this.gamepadCooldown <= 0) {
        let moved = false;
        if (ay < -0.5 || pressed[12]) {
          this.cursorRow = (this.cursorRow + GRID_DIM - 1) % GRID_DIM;
          moved = true;
        } else if (ay > 0.5 || pressed[13]) {
          this.cursorRow = (this.cursorRow + 1) % GRID_DIM;
          moved = true;
        } else if (ax < -0.5 || pressed[14]) {
          this.cursorCol = (this.cursorCol + GRID_DIM - 1) % GRID_DIM;
          moved = true;
        } else if (ax > 0.5 || pressed[15]) {
          this.cursorCol = (this.cursorCol + 1) % GRID_DIM;
          moved = true;
        }
        if (moved) {
          this.showKeyboardCursor = true;
          this.gamepadCooldown = 0.14;
          this.refreshGridVisuals();
        }
      }
      if (justPressed(0)) {
        this.showKeyboardCursor = true;
        const idx = this.cursorRow * GRID_DIM + this.cursorCol;
        this.applyCellState(idx, !this.cells[idx], true);
        this.checkImmediateOvercharge();
      } else if (justPressed(2)) {
        this.engageConduit();
      } else if (justPressed(1)) {
        const full = this.countRowLit(this.cursorRow) === GRID_DIM;
        this.applyRowState(this.cursorRow, !full);
        this.checkImmediateOvercharge();
      } else if (justPressed(4)) {
        this.activatePrecisionOverride();
      } else if (justPressed(5)) {
        this.activateEnergyMagnet();
      }
      this.prevGamepadButtons = pressed;
    }
    isInsideGrid(x, y) {
      return x >= this.gridLeft && x < this.gridLeft + this.gridSize && y >= this.gridTop && y < this.gridTop + this.gridSize;
    }
    isInsideRowStrip(x, y) {
      return x >= this.rowStripLeft && x <= this.rowStripLeft + this.rowStripW && y >= this.gridTop && y < this.gridTop + this.gridSize;
    }
    pointToCell(x, y) {
      const col = Math.floor((x - this.gridLeft) / this.cellPitch);
      const row = Math.floor((y - this.gridTop) / this.cellPitch);
      if (row < 0 || row >= GRID_DIM || col < 0 || col >= GRID_DIM) return null;
      return { row, col };
    }
    countRowLit(row) {
      let count = 0;
      const base = row * GRID_DIM;
      for (let c = 0; c < GRID_DIM; c++) {
        if (this.cells[base + c]) count++;
      }
      return count;
    }
    applyCellState(idx, on, withSfx) {
      if (idx < 0 || idx >= TOTAL_CELLS) return false;
      if (this.cells[idx] === on) return false;
      const target = this.currentChallenge().targetCells;
      if (on && this.precisionTimer > 0 && this.chargedCount >= target) {
        return false;
      }
      this.cells[idx] = on;
      this.chargedCount += on ? 1 : -1;
      const spr = this.cellSprites[idx];
      const baseScale = this.cellVisualSize / CELL_BODY_PX;
      this.tweens.killTweensOf(spr);
      spr.setScale(baseScale * (on ? 1.12 : 0.92));
      this.tweens.add({
        targets: spr,
        scale: baseScale,
        duration: 110,
        ease: "Quad.easeOut"
      });
      if (withSfx) {
        vaultAudio.playCellToggle(on, this.chargedCount);
        if (on && this.isCoarsePointer) {
          navigator.vibrate?.(8);
        }
      }
      this.updateTelemetryUI();
      this.refreshGridVisuals();
      return true;
    }
    applyRowState(row, on) {
      const base = row * GRID_DIM;
      let changed = false;
      const target = this.currentChallenge().targetCells;
      for (let c = 0; c < GRID_DIM; c++) {
        const idx = base + c;
        if (this.cells[idx] === on) continue;
        if (on && this.precisionTimer > 0 && this.chargedCount >= target) break;
        this.cells[idx] = on;
        this.chargedCount += on ? 1 : -1;
        changed = true;
        const spr = this.cellSprites[idx];
        const baseScale = this.cellVisualSize / CELL_BODY_PX;
        this.tweens.killTweensOf(spr);
        spr.setScale(baseScale * (on ? 1.12 : 0.92));
        this.tweens.add({
          targets: spr,
          scale: baseScale,
          duration: 130,
          delay: c * 12,
          ease: "Quad.easeOut"
        });
      }
      if (changed) {
        vaultAudio.playRowFill(on);
        if (this.isCoarsePointer) navigator.vibrate?.(12);
        this.updateTelemetryUI();
        this.refreshGridVisuals();
      }
    }
    applyBulkDelta(delta) {
      if (this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
        return;
      }
      const target = this.currentChallenge().targetCells;
      let remaining = Math.abs(delta);
      let changed = 0;
      if (delta > 0) {
        for (let i = 0; i < TOTAL_CELLS && remaining > 0; i++) {
          if (!this.cells[i]) {
            if (this.precisionTimer > 0 && this.chargedCount >= target) break;
            this.cells[i] = true;
            this.chargedCount++;
            remaining--;
            changed++;
          }
        }
      } else {
        for (let i = TOTAL_CELLS - 1; i >= 0 && remaining > 0; i--) {
          if (this.cells[i]) {
            this.cells[i] = false;
            this.chargedCount--;
            remaining--;
            changed++;
          }
        }
      }
      if (changed > 0) {
        vaultAudio.playRowFill(delta > 0);
        this.updateTelemetryUI();
        this.refreshGridVisuals();
        this.checkImmediateOvercharge();
      }
    }
    clearAllCells(withSfx) {
      if (this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
        return;
      }
      if (this.chargedCount === 0) return;
      this.cells.fill(false);
      this.chargedCount = 0;
      if (withSfx) vaultAudio.playRowFill(false);
      this.updateTelemetryUI();
      this.refreshGridVisuals();
    }
    checkImmediateOvercharge() {
      const target = this.currentChallenge().targetCells;
      if (this.chargedCount > target && this.precisionTimer <= 0 && !this.breakerTripped) {
        this.tripBreaker();
      }
    }
    activatePrecisionOverride() {
      if (this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0 || this.precisionCharges <= 0) {
        return;
      }
      this.precisionCharges--;
      this.precisionTimer = PRECISION_DURATION_SEC;
      vaultAudio.playBooster();
      this.setFeedback(
        `OVERRIDE ACTIVE: ${this.currentChallenge().hint.toUpperCase()}`,
        "#38BDF8",
        PRECISION_DURATION_SEC
      );
      this.emitGridSparks(58879, 14);
      this.updateChallengeUI();
      this.refreshGridVisuals();
    }
    activateEnergyMagnet() {
      if (this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0 || this.magnetCharges <= 0) {
        return;
      }
      const target = this.currentChallenge().targetCells;
      const diff = target - this.chargedCount;
      if (diff === 0) {
        this.setFeedback("BANK ALREADY AT EXACT TARGET \u2014 ENGAGE CONDUIT!", "#00E676", 2);
        return;
      }
      this.magnetCharges--;
      vaultAudio.playBooster();
      if (diff > 0) {
        const pull = diff >= 10 ? 10 : diff >= 5 ? 5 : diff;
        let added = 0;
        for (let i = 0; i < TOTAL_CELLS && added < pull; i++) {
          if (!this.cells[i]) {
            this.cells[i] = true;
            this.chargedCount++;
            added++;
            const spr = this.cellSprites[i];
            this.emitSparkAt(spr.x, spr.y, 58998, 3);
          }
        }
        this.setFeedback(`ENERGY MAGNET PULLED +${added} CELLS TOWARD TARGET`, "#00E676", 2.2);
      } else {
        let drained = 0;
        const toDrain = Math.abs(diff);
        for (let i = TOTAL_CELLS - 1; i >= 0 && drained < toDrain; i--) {
          if (this.cells[i]) {
            this.cells[i] = false;
            this.chargedCount--;
            drained++;
          }
        }
        this.setFeedback(`ENERGY MAGNET BLED OFF ${drained} EXCESS CELLS`, "#00E676", 2.2);
      }
      this.updateChallengeUI();
      this.refreshGridVisuals();
    }
    engageConduit() {
      if (this.screen !== "playing" || this.paused || this.breakerTripped || this.lockTransitionTimer > 0) {
        return;
      }
      vaultAudio.unlockAndStartBgm();
      const ch = this.currentChallenge();
      if (this.chargedCount === ch.targetCells) {
        this.streak++;
        this.bestRunStreak = Math.max(this.bestRunStreak, this.streak);
        const pts = 100 + Math.min(5, this.streak - 1) * 25 + (ch.sector - 1) * 25;
        this.score += pts;
        if ((this.conduitIndex + 1) % 3 === 0) {
          this.precisionCharges = Math.min(5, this.precisionCharges + 1);
          this.magnetCharges = Math.min(5, this.magnetCharges + 1);
        }
        vaultAudio.playConduitLock();
        this.emitGridSparks(58998, 28);
        this.setFeedback(`CONDUIT ${String(ch.id).padStart(2, "0")} LOCKED! +${pts} PTS`, "#00E676", 1.4);
        this.lockTransitionTimer = 0.85;
        this.persistRecords();
        this.updateChallengeUI();
        this.refreshGridVisuals();
        return;
      }
      if (this.chargedCount < ch.targetCells) {
        vaultAudio.playUndercharge();
        this.setFeedback("UNDERCHARGED \u2014 CONDUIT REMAINS DARK", "#FBBF24", 2.4);
        this.cameras.main.shake(90, 25e-4);
        return;
      }
      this.tripBreaker();
    }
    tripBreaker() {
      this.breakerTripped = true;
      this.fuseCooldown = FUSE_COOLDOWN_SEC;
      this.streak = 0;
      this.isPaintingGrid = false;
      this.isPaintingRows = false;
      vaultAudio.playBreakerTrip();
      if (this.isCoarsePointer) navigator.vibrate?.([35, 25, 35]);
      this.cameras.main.shake(220, 7e-3);
      this.emitGridSparks(16727383, 26);
      this.setFeedback("OVERCHARGE! BREAKER TRIPPED \u2014 FUSE RESETTING", "#FF5252", FUSE_COOLDOWN_SEC);
      this.updateChallengeUI();
      this.refreshGridVisuals();
    }
    completeFuseReset() {
      this.breakerTripped = false;
      this.fuseCooldown = 0;
      let bled = 0;
      for (let i = TOTAL_CELLS - 1; i >= 0 && bled < 10; i--) {
        if (this.cells[i]) {
          this.cells[i] = false;
          this.chargedCount--;
          bled++;
        }
      }
      vaultAudio.playFuseReset();
      this.setFeedback("FUSE RESET COMPLETE \u2014 EXCESS BLED OFF", "#6CE5B1", 2.2);
      this.updateChallengeUI();
      this.refreshGridVisuals();
    }
    advanceConduit() {
      this.conduitIndex++;
      this.precisionTimer = 0;
      this.cells.fill(false);
      this.chargedCount = 0;
      if (this.conduitIndex >= CONDUIT_CHALLENGES.length) {
        this.finishVaultRun();
        return;
      }
      this.setFeedback(
        `CONDUIT ${String(this.conduitIndex + 1).padStart(2, "0")} ONLINE \u2014 CALIBRATE CHARGE`,
        "#8FA4B8",
        2.5
      );
      this.updateChallengeUI();
      this.refreshGridVisuals();
    }
    finishVaultRun() {
      this.screen = "gameover";
      this.victory = true;
      this.persistRecords();
      vaultAudio.playVictory();
      this.emitGridSparks(58998, 40);
      this.endTitleText.setText("VAULT FULLY ENERGIZED");
      this.endStatsText.setText(
        `CONDUITS UNLOCKED: ${CONDUIT_CHALLENGES.length} / ${CONDUIT_CHALLENGES.length}
FINAL SCORE: ${this.score}
HIGH SCORE: ${this.records.highScore}
BEST STREAK: ${this.bestRunStreak}`
      );
      this.endContainer.setVisible(true);
      this.setButtonVisible(this.restartBtn, true);
      this.layout(this.scale.width, this.scale.height);
    }
    persistRecords() {
      const updated = {
        schemaVersion: 1,
        highScore: Math.max(this.records.highScore, this.score),
        bestStreak: Math.max(this.records.bestStreak, this.bestRunStreak),
        conduitsCleared: Math.max(this.records.conduitsCleared, this.conduitIndex)
      };
      this.records = updated;
      saveRecords(updated).catch(() => {
      });
    }
    setFeedback(msg, color, duration = 2.5) {
      this.feedbackText = msg;
      this.feedbackColor = color;
      this.feedbackTimer = duration;
      if (this.statusBannerText) {
        this.statusBannerText.setText(msg).setColor(color);
      }
    }
    emitSparkAt(x, y, tint, count) {
      this.particles.setParticleTint(tint);
      this.particles.emitParticleAt(x, y, count);
    }
    emitGridSparks(tint, count) {
      this.particles.setParticleTint(tint);
      for (let i = 0; i < count; i++) {
        const rx = this.gridLeft + Math.random() * this.gridSize;
        const ry = this.gridTop + Math.random() * this.gridSize;
        this.particles.emitParticleAt(rx, ry, 1);
      }
    }
    sim(seconds) {
      const dt = Math.max(0, seconds);
      this.stepSimulation(dt);
    }
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.pollGamepad(dt);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      if (this.screen === "title") {
        this.ambientTime += dt;
        this.renderAmbientTitleWave();
        return;
      }
      if (this.screen !== "playing") return;
      if (this.lockTransitionTimer > 0) {
        this.lockTransitionTimer = Math.max(0, this.lockTransitionTimer - dt);
        if (this.lockTransitionTimer === 0) {
          this.advanceConduit();
        }
        return;
      }
      if (this.breakerTripped) {
        this.fuseCooldown = Math.max(0, this.fuseCooldown - dt);
        this.drawFuseCooldownBar();
        this.fuseBtn.subLabel?.setText(`${this.fuseCooldown.toFixed(1)}s`);
        if (this.fuseCooldown <= 0) {
          this.completeFuseReset();
        }
      }
      if (this.precisionTimer > 0) {
        this.precisionTimer = Math.max(0, this.precisionTimer - dt);
        this.precisionBtn.subLabel?.setText(`${Math.ceil(this.precisionTimer)}s`);
        if (this.precisionTimer === 0) {
          this.updateChallengeUI();
          this.refreshGridVisuals();
        }
      }
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
        if (this.feedbackTimer === 0 && !this.breakerTripped) {
          this.setFeedback("DIAL EXACT TARGET CHARGE & ENGAGE CONDUIT", "#8FA4B8", 0);
        }
      }
    }
    renderAmbientTitleWave() {
      const wave = this.ambientTime * 2.2;
      for (let r = 0; r < GRID_DIM; r++) {
        for (let c = 0; c < GRID_DIM; c++) {
          const idx = r * GRID_DIM + c;
          const v = Math.sin(wave - (r + c) * 0.45);
          this.cellSprites[idx].setFrame(v > 0.35 ? 1 : 0);
        }
      }
    }
    updateChallengeUI() {
      const ch = this.currentChallenge();
      this.hudConduitText.setText(
        `CONDUIT ${String(ch.id).padStart(2, "0")} / ${CONDUIT_CHALLENGES.length}`
      );
      this.hudScoreText.setText(`SCORE ${this.score}`);
      this.hudStreakText.setText(`STREAK ${this.streak}`);
      this.sectorText.setText(ch.sectorName);
      this.targetPromptText.setText(ch.prompt);
      this.targetSubText.setText(ch.subLabel);
      const controlsActive = !this.breakerTripped && this.lockTransitionTimer <= 0;
      this.precisionBtn.enabled = controlsActive && this.precisionCharges > 0;
      this.precisionBtn.subLabel?.setText(
        this.precisionTimer > 0 ? `${Math.ceil(this.precisionTimer)}s` : `x${this.precisionCharges}`
      );
      this.drawButton(this.precisionBtn, false);
      this.magnetBtn.enabled = controlsActive && this.magnetCharges > 0;
      this.magnetBtn.subLabel?.setText(`x${this.magnetCharges}`);
      this.drawButton(this.magnetBtn, false);
      this.fuseBtn.accentColor = this.breakerTripped ? 16727383 : 1096065;
      this.fuseBtn.subLabel?.setText(
        this.breakerTripped ? `${this.fuseCooldown.toFixed(1)}s` : "READY"
      );
      this.fuseBtn.subLabel?.setColor(this.breakerTripped ? "#FF7043" : "#6CE5B1");
      this.drawButton(this.fuseBtn, false);
      this.engageBtn.enabled = controlsActive;
      this.engageBtn.accentColor = this.breakerTripped ? 16727383 : 58998;
      this.engageBtn.label.setText(this.breakerTripped ? "BREAKER TRIPPED" : "ENGAGE CONDUIT");
      this.drawButton(this.engageBtn, false);
      for (const b of this.bulkButtons) {
        b.enabled = controlsActive;
        this.drawButton(b, false);
      }
      this.updateTelemetryUI();
      this.drawFuseCooldownBar();
    }
    updateTelemetryUI() {
      const ch = this.currentChallenge();
      this.telemetryCellsText.setText(`ACTIVE: ${this.chargedCount} / 100 CELLS`);
      if (ch.mode === "percent_of_number") {
        this.telemetryUnitText.setText(`CONDUIT OUTPUT: ${this.chargedCount} kWh`);
      } else {
        const dec = (this.chargedCount / 100).toFixed(2);
        this.telemetryUnitText.setText(`BANK CHARGE: ${this.chargedCount}%  \xB7  ${dec}`);
      }
      this.drawChargeMeter();
    }
    refreshGridVisuals() {
      const ch = this.currentChallenge();
      const target = ch.targetCells;
      const isOver = this.chargedCount > target;
      let seenLit = 0;
      for (let i = 0; i < TOTAL_CELLS; i++) {
        const spr = this.cellSprites[i];
        if (!this.cells[i]) {
          spr.setFrame(0);
        } else {
          seenLit++;
          if (this.breakerTripped || isOver && seenLit > target) {
            spr.setFrame(2);
          } else {
            spr.setFrame(1);
          }
        }
      }
      for (let r = 0; r < GRID_DIM; r++) {
        const lit = this.countRowLit(r);
        const g = this.rowIndicators[r];
        g.clear();
        const ry = this.gridTop + r * this.cellPitch + 2;
        const rh = this.cellPitch - 4;
        const full = lit === GRID_DIM;
        g.fillStyle(full ? 998188 : 1449254, 0.92);
        g.fillRoundedRect(this.rowStripLeft, ry, this.rowStripW - 4, rh, 5);
        g.lineStyle(1.5, full ? 58998 : lit > 0 ? 3718648 : 2964043, 0.9);
        g.strokeRoundedRect(this.rowStripLeft, ry, this.rowStripW - 4, rh, 5);
        this.rowLabels[r].setColor(full ? "#00E676" : lit > 0 ? "#E2E8F0" : "#7D95AA");
      }
      this.overlayGraphics.clear();
      if (this.precisionTimer > 0 && this.screen === "playing") {
        this.overlayGraphics.lineStyle(2, 58879, 0.85);
        for (let i = 0; i < target; i++) {
          const r = Math.floor(i / GRID_DIM);
          const c = i % GRID_DIM;
          const cx = this.gridLeft + c * this.cellPitch + 2;
          const cy = this.gridTop + r * this.cellPitch + 2;
          this.overlayGraphics.strokeRoundedRect(cx, cy, this.cellPitch - 4, this.cellPitch - 4, 4);
        }
      }
      if (this.showKeyboardCursor && this.screen === "playing") {
        this.overlayGraphics.lineStyle(2.5, 16317180, 0.95);
        const cx = this.gridLeft + this.cursorCol * this.cellPitch + 1;
        const cy = this.gridTop + this.cursorRow * this.cellPitch + 1;
        this.overlayGraphics.strokeRoundedRect(cx, cy, this.cellPitch - 2, this.cellPitch - 2, 5);
      }
      this.drawChargeMeter();
    }
    drawChargeMeter() {
      const g = this.chargeBarGraphics;
      g.clear();
      const x = this.meterX;
      const y = this.gridTop;
      const w = this.meterW;
      const h = this.gridSize;
      g.fillStyle(856600, 0.95);
      g.fillRoundedRect(x, y, w, h, 6);
      g.lineStyle(1.5, 2766664, 0.9);
      g.strokeRoundedRect(x, y, w, h, 6);
      const ratio = import_phaser2.default.Math.Clamp(this.chargedCount / TOTAL_CELLS, 0, 1);
      const fillH = Math.max(0, (h - 6) * ratio);
      if (fillH > 0) {
        const target = this.currentChallenge().targetCells;
        const color = this.breakerTripped || this.chargedCount > target ? 16727383 : 58998;
        g.fillStyle(color, 0.92);
        g.fillRoundedRect(x + 3, y + h - 3 - fillH, w - 6, fillH, 4);
      }
      g.lineStyle(1, 6583435, 0.65);
      for (const frac of [0.25, 0.5, 0.75]) {
        const ty = y + h * (1 - frac);
        g.lineBetween(x + 2, ty, x + w - 2, ty);
      }
      if (this.precisionTimer > 0) {
        const targetFrac = this.currentChallenge().targetCells / TOTAL_CELLS;
        const ty = y + h * (1 - targetFrac);
        g.lineStyle(2.5, 58879, 1);
        g.lineBetween(x - 3, ty, x + w + 3, ty);
      }
    }
    drawFuseCooldownBar() {
      const g = this.fuseBarGraphics;
      g.clear();
      if (!this.breakerTripped) return;
      const { x, y, w, h } = this.fuseBarRect;
      const progress = 1 - import_phaser2.default.Math.Clamp(this.fuseCooldown / FUSE_COOLDOWN_SEC, 0, 1);
      g.fillStyle(2035990, 0.95);
      g.fillRoundedRect(x, y, w, h, 3);
      g.fillStyle(16732754, 0.95);
      g.fillRoundedRect(x, y, Math.max(4, w * progress), h, 3);
    }
    layout(W, H) {
      const isPortrait = H > W;
      const isCompact = H < 460 || W < 700;
      const pad = Math.max(10, Math.min(22, Math.floor(Math.min(W, H) * 0.025)));
      const bgScale = Math.max(W / 2048, H / 1024);
      this.bgImage.setPosition(W / 2, H / 2).setScale(bgScale);
      const topH = isCompact ? 34 : 44;
      const topCenterY = pad + topH / 2;
      const leftSafeX = isCompact ? Math.max(pad, 52) : pad;
      const muteW = isCompact ? 68 : 84;
      const muteH = isCompact ? 30 : 34;
      this.positionButton(this.muteBtn, W - pad - muteW, topCenterY - muteH / 2, muteW, muteH, isCompact ? 11 : 13);
      this.hudTitleText.setFontSize(isCompact ? 14 : 20).setPosition(leftSafeX, topCenterY).setVisible(!isPortrait || W >= 380);
      this.hudConduitText.setFontSize(isCompact ? 13 : 16).setPosition(isPortrait ? W * 0.5 : W * 0.44, topCenterY);
      const scoreRightX = W - pad - muteW - (isCompact ? 10 : 18);
      this.hudScoreText.setFontSize(isCompact ? 13 : 16).setPosition(scoreRightX, topCenterY);
      this.hudStreakText.setFontSize(isCompact ? 12 : 14).setPosition(scoreRightX - (isCompact ? 86 : 122), topCenterY).setVisible(!isPortrait);
      const workTop = pad + topH + (isCompact ? 6 : 12);
      const workH = H - workTop - pad;
      this.consoleGraphics.clear();
      this.consoleGraphics.fillStyle(856600, 0.85);
      this.consoleGraphics.fillRoundedRect(pad, pad, W - pad * 2, topH, 8);
      this.consoleGraphics.lineStyle(1, 2306370, 0.9);
      this.consoleGraphics.strokeRoundedRect(pad, pad, W - pad * 2, topH, 8);
      if (!isPortrait) {
        const bulkH = isCompact ? 32 : 42;
        const bulkGap = isCompact ? 6 : 10;
        const maxGridH = workH - bulkH - bulkGap - 16;
        const maxGridW = (W - pad * 2) * 0.54 - (isCompact ? 56 : 74);
        const rawSize = Math.max(180, Math.min(maxGridH, maxGridW));
        this.cellPitch = Math.floor(rawSize / GRID_DIM);
        this.gridSize = this.cellPitch * GRID_DIM;
        this.cellVisualSize = Math.max(14, this.cellPitch - 3);
        this.rowStripW = Math.max(28, Math.min(44, Math.floor(this.cellPitch * 0.95)));
        this.meterW = isCompact ? 14 : 20;
        const leftBlockW = this.rowStripW + this.gridSize + 10 + this.meterW;
        const colGap = isCompact ? 12 : 22;
        const totalLeftX = pad + 8;
        this.rowStripLeft = totalLeftX;
        this.gridLeft = this.rowStripLeft + this.rowStripW;
        this.gridTop = workTop + Math.floor((workH - (this.gridSize + bulkGap + bulkH)) / 2);
        this.meterX = this.gridLeft + this.gridSize + 10;
        this.consoleGraphics.fillStyle(1120031, 0.92);
        this.consoleGraphics.fillRoundedRect(
          this.rowStripLeft - 8,
          this.gridTop - 8,
          leftBlockW + 16,
          this.gridSize + bulkGap + bulkH + 16,
          12
        );
        this.consoleGraphics.lineStyle(1.5, 2504007, 0.95);
        this.consoleGraphics.strokeRoundedRect(
          this.rowStripLeft - 8,
          this.gridTop - 8,
          leftBlockW + 16,
          this.gridSize + bulkGap + bulkH + 16,
          12
        );
        const bulkY = this.gridTop + this.gridSize + bulkGap;
        const btnGap = 6;
        const btnW = (this.gridSize - btnGap * (this.bulkButtons.length - 1)) / this.bulkButtons.length;
        for (let i = 0; i < this.bulkButtons.length; i++) {
          this.positionButton(
            this.bulkButtons[i],
            this.gridLeft + i * (btnW + btnGap),
            bulkY,
            btnW,
            bulkH,
            isCompact ? 12 : 14
          );
        }
        this.rightPanelX = this.rowStripLeft - 8 + leftBlockW + 16 + colGap;
        this.rightPanelW = Math.max(220, W - pad - this.rightPanelX);
        const rpX = this.rightPanelX;
        const rpW = this.rightPanelW;
        const rpY = this.gridTop - 8;
        const rpH = this.gridSize + bulkGap + bulkH + 16;
        this.consoleGraphics.fillStyle(1120031, 0.92);
        this.consoleGraphics.fillRoundedRect(rpX, rpY, rpW, rpH, 12);
        this.consoleGraphics.lineStyle(1.5, 2504007, 0.95);
        this.consoleGraphics.strokeRoundedRect(rpX, rpY, rpW, rpH, 12);
        const innerPad = isCompact ? 10 : 16;
        const innerX = rpX + innerPad;
        const innerW = rpW - innerPad * 2;
        const innerH = rpH - innerPad * 2;
        const card1Y = rpY + innerPad;
        const card1H = Math.floor(innerH * 0.33);
        this.consoleGraphics.fillStyle(1515563, 0.95);
        this.consoleGraphics.fillRoundedRect(innerX, card1Y, innerW, card1H, 10);
        this.consoleGraphics.lineStyle(1.5, 58998, 0.55);
        this.consoleGraphics.strokeRoundedRect(innerX, card1Y, innerW, card1H, 10);
        this.sectorText.setFontSize(isCompact ? 11 : 13).setPosition(innerX + innerW / 2, card1Y + card1H * 0.16);
        this.targetHeaderText.setFontSize(isCompact ? 10 : 12).setPosition(innerX + innerW / 2, card1Y + card1H * 0.32).setVisible(!isCompact);
        const promptSize = Math.min(isCompact ? 26 : 40, Math.floor(innerW / 8.5));
        this.targetPromptText.setFontSize(promptSize).setPosition(innerX + innerW / 2, card1Y + card1H * (isCompact ? 0.54 : 0.58));
        this.targetSubText.setFontSize(isCompact ? 11 : 13).setPosition(innerX + innerW / 2, card1Y + card1H * 0.85);
        const gapY = isCompact ? 6 : 10;
        const card2Y = card1Y + card1H + gapY;
        const card2H = Math.floor(innerH * 0.22);
        this.consoleGraphics.fillStyle(1317668, 0.95);
        this.consoleGraphics.fillRoundedRect(innerX, card2Y, innerW, card2H, 10);
        this.consoleGraphics.lineStyle(1, 2833230, 0.9);
        this.consoleGraphics.strokeRoundedRect(innerX, card2Y, innerW, card2H, 10);
        this.telemetryCellsText.setFontSize(isCompact ? 14 : 18).setPosition(innerX + innerW / 2, card2Y + card2H * 0.26);
        this.telemetryUnitText.setFontSize(isCompact ? 11 : 13).setPosition(innerX + innerW / 2, card2Y + card2H * 0.54);
        this.statusBannerText.setFontSize(isCompact ? 11 : 12).setWordWrapWidth(innerW - 14).setPosition(innerX + innerW / 2, card2Y + card2H * 0.82);
        const card3Y = card2Y + card2H + gapY;
        const card3H = Math.floor(innerH * 0.24);
        const bGap = isCompact ? 6 : 10;
        const bW = (innerW - bGap * 2) / 3;
        const iconSz = Math.min(isCompact ? 24 : 38, Math.floor(card3H * 0.46));
        this.positionButton(this.precisionBtn, innerX, card3Y, bW, card3H, isCompact ? 11 : 13, iconSz);
        this.positionButton(this.magnetBtn, innerX + bW + bGap, card3Y, bW, card3H, isCompact ? 11 : 13, iconSz);
        this.positionButton(this.fuseBtn, innerX + (bW + bGap) * 2, card3Y, bW, card3H, isCompact ? 11 : 13, iconSz);
        this.fuseBarRect = {
          x: innerX + (bW + bGap) * 2 + 8,
          y: card3Y + card3H - 10,
          w: bW - 16,
          h: 6
        };
        const ctaY = card3Y + card3H + gapY;
        const ctaH = Math.max(40, rpY + rpH - innerPad - ctaY);
        this.positionButton(this.engageBtn, innerX, ctaY, innerW, ctaH, isCompact ? 16 : 20);
      } else {
        const topCardH = Math.floor(workH * 0.17);
        const bottomH = Math.floor(workH * 0.22);
        const bulkH = 38;
        const availGridH = workH - topCardH - bottomH - bulkH - 28;
        const availGridW = W - pad * 2 - 58;
        const rawSize = Math.max(180, Math.min(availGridH, availGridW));
        this.cellPitch = Math.floor(rawSize / GRID_DIM);
        this.gridSize = this.cellPitch * GRID_DIM;
        this.cellVisualSize = Math.max(14, this.cellPitch - 3);
        this.rowStripW = Math.max(30, Math.floor(this.cellPitch * 0.95));
        this.meterW = 14;
        const totalBlockW = this.rowStripW + this.gridSize + 8 + this.meterW;
        this.rowStripLeft = Math.floor((W - totalBlockW) / 2);
        this.gridLeft = this.rowStripLeft + this.rowStripW;
        this.gridTop = workTop + topCardH + 10;
        this.meterX = this.gridLeft + this.gridSize + 8;
        const cx = pad;
        const cw = W - pad * 2;
        this.consoleGraphics.fillStyle(1317668, 0.95);
        this.consoleGraphics.fillRoundedRect(cx, workTop, cw, topCardH, 10);
        this.consoleGraphics.lineStyle(1.5, 58998, 0.55);
        this.consoleGraphics.strokeRoundedRect(cx, workTop, cw, topCardH, 10);
        this.sectorText.setFontSize(11).setPosition(W / 2, workTop + topCardH * 0.16);
        this.targetHeaderText.setVisible(false);
        this.targetPromptText.setFontSize(26).setPosition(W / 2, workTop + topCardH * 0.44);
        this.targetSubText.setFontSize(11).setPosition(W / 2, workTop + topCardH * 0.68);
        this.telemetryCellsText.setFontSize(13).setPosition(W * 0.3, workTop + topCardH * 0.88);
        this.telemetryUnitText.setFontSize(12).setPosition(W * 0.72, workTop + topCardH * 0.88);
        const bulkY = this.gridTop + this.gridSize + 8;
        const btnGap = 6;
        const btnW = (this.gridSize - btnGap * (this.bulkButtons.length - 1)) / this.bulkButtons.length;
        for (let i = 0; i < this.bulkButtons.length; i++) {
          this.positionButton(this.bulkButtons[i], this.gridLeft + i * (btnW + btnGap), bulkY, btnW, bulkH, 13);
        }
        const botY = bulkY + bulkH + 10;
        const bGap = 8;
        const bW = (cw - bGap * 2) / 3;
        const bH = Math.min(64, Math.floor(bottomH * 0.48));
        this.positionButton(this.precisionBtn, cx, botY, bW, bH, 12, 24);
        this.positionButton(this.magnetBtn, cx + bW + bGap, botY, bW, bH, 12, 24);
        this.positionButton(this.fuseBtn, cx + (bW + bGap) * 2, botY, bW, bH, 12, 24);
        this.fuseBarRect = { x: cx + (bW + bGap) * 2 + 6, y: botY + bH - 8, w: bW - 12, h: 5 };
        this.statusBannerText.setFontSize(12).setWordWrapWidth(cw - 16).setPosition(W / 2, botY + bH + 14);
        const ctaY = botY + bH + 28;
        const ctaH = Math.max(44, H - pad - ctaY);
        this.positionButton(this.engageBtn, cx, ctaY, cw, ctaH, 17);
      }
      const cellScale = this.cellVisualSize / CELL_BODY_PX;
      for (let r = 0; r < GRID_DIM; r++) {
        this.rowLabels[r].setFontSize(Math.max(10, Math.min(13, Math.floor(this.cellPitch * 0.34)))).setPosition(this.rowStripLeft + (this.rowStripW - 4) / 2, this.gridTop + (r + 0.5) * this.cellPitch);
        for (let c = 0; c < GRID_DIM; c++) {
          const idx = r * GRID_DIM + c;
          this.cellSprites[idx].setPosition(
            this.gridLeft + (c + 0.5) * this.cellPitch,
            this.gridTop + (r + 0.5) * this.cellPitch
          ).setScale(cellScale);
        }
      }
      this.meterLabelTop.setPosition(this.meterX + this.meterW / 2, this.gridTop - 2);
      this.meterLabelBot.setPosition(this.meterX + this.meterW / 2, this.gridTop + this.gridSize + 2);
      this.layoutTitleOverlay(W, H, isCompact);
      this.layoutEndOverlay(W, H, isCompact);
      this.refreshGridVisuals();
      this.drawFuseCooldownBar();
    }
    layoutTitleOverlay(W, H, isCompact) {
      this.titleBackdropZone.setSize(W, H);
      const cardW = Math.min(620, W - 32);
      const cardH = Math.min(isCompact ? 260 : 320, H - 32);
      const cx = W / 2;
      const cy = H / 2;
      this.titleBg.clear();
      this.titleBg.fillStyle(461326, 0.72);
      this.titleBg.fillRect(0, 0, W, H);
      this.titleBg.fillStyle(1120289, 0.95);
      this.titleBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
      this.titleBg.lineStyle(2, 58998, 0.85);
      this.titleBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
      this.titleMainText.setFontSize(isCompact ? 28 : 42).setPosition(cx, cy - cardH * 0.31);
      this.titleSubText.setFontSize(isCompact ? 13 : 15).setWordWrapWidth(cardW - 44).setPosition(cx, cy - cardH * 0.11);
      this.titleHintText.setFontSize(isCompact ? 11 : 13).setWordWrapWidth(cardW - 44).setPosition(cx, cy + cardH * 0.04);
      this.titleRecordText.setFontSize(isCompact ? 11 : 13).setPosition(cx, cy + cardH * 0.42);
      const btnW = Math.min(280, cardW - 48);
      const btnH = isCompact ? 46 : 54;
      this.positionButton(
        this.startBtn,
        cx - btnW / 2,
        cy + cardH * 0.24 - btnH / 2,
        btnW,
        btnH,
        isCompact ? 17 : 20
      );
      this.refreshTitleRecord();
    }
    layoutEndOverlay(W, H, isCompact) {
      const cardW = Math.min(520, W - 32);
      const cardH = Math.min(isCompact ? 260 : 310, H - 32);
      const cx = W / 2;
      const cy = H / 2;
      this.endBg.clear();
      this.endBg.fillStyle(461326, 0.78);
      this.endBg.fillRect(0, 0, W, H);
      this.endBg.fillStyle(1120289, 0.96);
      this.endBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
      this.endBg.lineStyle(2, 58998, 0.9);
      this.endBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 16);
      this.endTitleText.setFontSize(isCompact ? 24 : 34).setPosition(cx, cy - cardH * 0.3);
      this.endStatsText.setFontSize(isCompact ? 14 : 17).setPosition(cx, cy - cardH * 0.02);
      const btnW = Math.min(260, cardW - 48);
      const btnH = isCompact ? 46 : 52;
      this.positionButton(
        this.restartBtn,
        cx - btnW / 2,
        cy + cardH * 0.3 - btnH / 2,
        btnW,
        btnH,
        isCompact ? 16 : 19
      );
    }
    registerWindowHandle() {
      const scene = this;
      window.game = {
        get state() {
          const ch = scene.currentChallenge();
          return {
            screen: scene.screen,
            score: scene.score,
            highScore: scene.records.highScore,
            lives: scene.lives,
            streak: scene.streak,
            conduitIndex: scene.conduitIndex,
            totalConduits: CONDUIT_CHALLENGES.length,
            targetCells: ch.targetCells,
            chargedCells: scene.chargedCount,
            breakerTripped: scene.breakerTripped,
            fuseCooldown: Number(scene.fuseCooldown.toFixed(2)),
            precisionActive: scene.precisionTimer > 0,
            precisionCharges: scene.precisionCharges,
            magnetCharges: scene.magnetCharges,
            victory: scene.victory,
            player: {
              x: scene.cursorCol,
              y: scene.cursorRow,
              cursorRow: scene.cursorRow,
              cursorCol: scene.cursorCol
            }
          };
        },
        sim(seconds) {
          scene.sim(seconds);
        },
        pause() {
          scene.paused = true;
        },
        resume() {
          scene.paused = false;
        },
        startGame() {
          scene.startRun();
        },
        engageConduit() {
          scene.engageConduit();
        },
        setChargeCount(count) {
          const clamped = import_phaser2.default.Math.Clamp(Math.floor(count), 0, TOTAL_CELLS);
          scene.cells.fill(false);
          for (let i = 0; i < clamped; i++) {
            scene.cells[i] = true;
          }
          scene.chargedCount = clamped;
          scene.updateTelemetryUI();
          scene.refreshGridVisuals();
        }
      };
    }
  };

  // src/main.ts
  var config = {
    type: import_phaser3.default.AUTO,
    parent: "game-root",
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#0D1116",
    scale: {
      mode: import_phaser3.default.Scale.RESIZE,
      autoCenter: import_phaser3.default.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: "LINEAR_MIPMAP_LINEAR",
      roundPixels: false
    },
    scene: [BootScene, VaultScene]
  };
  var game = new import_phaser3.default.Game(config);
  game.canvas?.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
  });
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXc2VkZ0ai9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9vdFNjZW5lLnRzIiwgIi4uL3NyYy9zY2VuZXMvVmF1bHRTY2VuZS50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQm9vdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm9vdFNjZW5lJztcbmltcG9ydCB7IFZhdWx0U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9WYXVsdFNjZW5lJztcblxuY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgYmFja2dyb3VuZENvbG9yOiAnIzBEMTExNicsXG4gIHNjYWxlOiB7XG4gICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICB9LFxuICByZW5kZXI6IHtcbiAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIHJvdW5kUGl4ZWxzOiBmYWxzZSxcbiAgfSxcbiAgc2NlbmU6IFtCb290U2NlbmUsIFZhdWx0U2NlbmVdLFxufTtcblxuY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4vLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbmdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGV2ZW50KSA9PiB7XG4gIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG59KTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5cbmV4cG9ydCBjbGFzcyBCb290U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0Jvb3RTY2VuZScgfSk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29uc29sZV9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvYnVua2VyX2NvbnNvbGVfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdjZWxsX3N0YXRlcycsICdhc3NldHMvc3ByaXRlcy9jZWxsX3N0YXRlc180eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ2Jvb3N0ZXJfaWNvbnMnLCAnYXNzZXRzL3Nwcml0ZXMvYm9vc3Rlcl9pY29uc180eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBHZW5lcmF0ZSBhIHRpbnkgc29mdCByYWRpYWwgZ2xvdyB0ZXh0dXJlIGZvciBzcGFya3MgYW5kIGVuZXJneSBwdWxzZXNcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzcGFya19kb3QnKSkge1xuICAgICAgY29uc3QgY2FudmFzID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ3NwYXJrX2RvdCcsIDMyLCAzMik7XG4gICAgICBpZiAoY2FudmFzKSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCk7XG4gICAgICAgIGNvbnN0IGdyYWQgPSBjdHguY3JlYXRlUmFkaWFsR3JhZGllbnQoMTYsIDE2LCAxLCAxNiwgMTYsIDE1KTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMCwgJ3JnYmEoMjU1LDI1NSwyNTUsMSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC40LCAncmdiYSgwLDIzMCwxMTgsMC44NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwyMzAsMTE4LDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMzIsIDMyKTtcbiAgICAgICAgY2FudmFzLnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBzdGFydFZhdWx0ID0gKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zdGFydCgnVmF1bHRTY2VuZScpO1xuICAgIH07XG5cbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMubG9hZCkge1xuICAgICAgUHJvbWlzZS5hbGwoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5sb2FkKCcxNnB4IENoYWtyYVBldGNoJyksXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLmxvYWQoJzE2cHggU3BhY2VNb25vJyksXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgXSlcbiAgICAgICAgLnRoZW4oc3RhcnRWYXVsdClcbiAgICAgICAgLmNhdGNoKHN0YXJ0VmF1bHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICBzdGFydFZhdWx0KCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgQ09ORFVJVF9DSEFMTEVOR0VTIH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB7IHZhdWx0QXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBiaW5kQXV0b1NhdmUsIERFRkFVTFRfU0FWRSwgbG9hZFJlY29yZHMsIHNhdmVSZWNvcmRzIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5pbXBvcnQgeyBDb25kdWl0Q2hhbGxlbmdlLCBHYW1lU2NyZWVuLCBHYW1lU3RhdGVTbmFwc2hvdCwgU2F2ZURhdGEgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IEdSSURfRElNID0gMTA7XG5jb25zdCBUT1RBTF9DRUxMUyA9IDEwMDtcbmNvbnN0IEZVU0VfQ09PTERPV05fU0VDID0gMi41O1xuY29uc3QgUFJFQ0lTSU9OX0RVUkFUSU9OX1NFQyA9IDguMDtcbmNvbnN0IENFTExfQk9EWV9QWCA9IDI1NjsgLy8gT3BhcXVlIGJvZHkgd2lkdGgvaGVpZ2h0IGluc2lkZSA1MTJ4NTEyIGNlbGxfc3RhdGVzIGZyYW1lXG5jb25zdCBJQ09OX0JPRFlfUFggPSAyNTY7IC8vIE9wYXF1ZSBib2R5IHdpZHRoL2hlaWdodCBpbnNpZGUgNTEyeDUxMiBib29zdGVyX2ljb25zIGZyYW1lXG5cbmludGVyZmFjZSBCdXR0b25TcGVjIHtcbiAgaWQ6IHN0cmluZztcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHN1YkxhYmVsPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGljb24/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGhpdFpvbmU6IFBoYXNlci5HYW1lT2JqZWN0cy5ab25lO1xuICBlbmFibGVkOiBib29sZWFuO1xuICBhY2NlbnRDb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgVmF1bHRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIC8vIENvcmUgZ2FtZXBsYXkgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIGNvbmR1aXRJbmRleCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFJ1blN0cmVhayA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSAzO1xuICBwcml2YXRlIHZpY3RvcnkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcblxuICBwcml2YXRlIGNlbGxzOiBib29sZWFuW10gPSBuZXcgQXJyYXkoVE9UQUxfQ0VMTFMpLmZpbGwoZmFsc2UpO1xuICBwcml2YXRlIGNoYXJnZWRDb3VudCA9IDA7XG5cbiAgLy8gQnJlYWtlciAmIGJvb3N0ZXJzXG4gIHByaXZhdGUgYnJlYWtlclRyaXBwZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBmdXNlQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIHByZWNpc2lvbkNoYXJnZXMgPSAzO1xuICBwcml2YXRlIG1hZ25ldENoYXJnZXMgPSAzO1xuICBwcml2YXRlIHByZWNpc2lvblRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsb2NrVHJhbnNpdGlvblRpbWVyID0gMDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RleHQgPSAnVEFQIE9SIERSQUcgQ0VMTFMgXHUwMEI3IFVTRSBST1cgU1RSSVAgRk9SIEZBU1QgRklMTCc7XG4gIHByaXZhdGUgZmVlZGJhY2tDb2xvciA9ICcjOEZBNEI4JztcbiAgcHJpdmF0ZSBmZWVkYmFja1RpbWVyID0gMDtcblxuICAvLyBQZXJzaXN0ZW50IHJlY29yZHNcbiAgcHJpdmF0ZSByZWNvcmRzOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIHByaXZhdGUgdW5zdWJBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gSW5wdXQgJiBkcmFnLXBhaW50aW5nIHN0YXRlXG4gIHByaXZhdGUgaXNQYWludGluZ0dyaWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwYWludE1vZGU6ICdvbicgfCAnb2ZmJyA9ICdvbic7XG4gIHByaXZhdGUgbGFzdFBhaW50WCA9IDA7XG4gIHByaXZhdGUgbGFzdFBhaW50WSA9IDA7XG4gIHByaXZhdGUgaXNQYWludGluZ1Jvd3MgPSBmYWxzZTtcbiAgcHJpdmF0ZSByb3dQYWludE1vZGU6ICdvbicgfCAnb2ZmJyA9ICdvbic7XG4gIHByaXZhdGUgbGFzdFJvd1kgPSAwO1xuICBwcml2YXRlIGN1cnNvclJvdyA9IDA7XG4gIHByaXZhdGUgY3Vyc29yQ29sID0gMDtcbiAgcHJpdmF0ZSBzaG93S2V5Ym9hcmRDdXJzb3IgPSBmYWxzZTtcbiAgcHJpdmF0ZSBnYW1lcGFkQ29vbGRvd24gPSAwO1xuICBwcml2YXRlIHByZXZHYW1lcGFkQnV0dG9uczogYm9vbGVhbltdID0gW107XG5cbiAgLy8gVmlzdWFsc1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY29uc29sZUdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGNoYXJnZUJhckdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJsYXlHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjZWxsU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSByb3dMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSByb3dJbmRpY2F0b3JzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3NbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5QYXJ0aWNsZXMuUGFydGljbGVFbWl0dGVyO1xuXG4gIC8vIFRvcCBIVURcbiAgcHJpdmF0ZSBodWRUaXRsZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBodWRDb25kdWl0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFNjb3JlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFN0cmVha1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtdXRlQnRuITogQnV0dG9uU3BlYztcblxuICAvLyBSaWdodCBDb21tYW5kIFBhbmVsIHRleHRzXG4gIHByaXZhdGUgc2VjdG9yVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRhcmdldEhlYWRlclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0YXJnZXRQcm9tcHRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdGFyZ2V0U3ViVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRlbGVtZXRyeUNlbGxzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHRlbGVtZXRyeVVuaXRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RhdHVzQmFubmVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIG1ldGVyTGFiZWxUb3AhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtZXRlckxhYmVsQm90ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gSW50ZXJhY3RpdmUgQnV0dG9uc1xuICBwcml2YXRlIGJ1bGtCdXR0b25zOiBCdXR0b25TcGVjW10gPSBbXTtcbiAgcHJpdmF0ZSBwcmVjaXNpb25CdG4hOiBCdXR0b25TcGVjO1xuICBwcml2YXRlIG1hZ25ldEJ0biE6IEJ1dHRvblNwZWM7XG4gIHByaXZhdGUgZnVzZUJ0biE6IEJ1dHRvblNwZWM7XG4gIHByaXZhdGUgZnVzZUJhckdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGVuZ2FnZUJ0biE6IEJ1dHRvblNwZWM7XG5cbiAgLy8gVGl0bGUgJiBHYW1lT3ZlciBvdmVybGF5c1xuICBwcml2YXRlIHRpdGxlQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSB0aXRsZUJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRpdGxlTWFpblRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aXRsZVN1YlRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aXRsZVJlY29yZFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aXRsZUhpbnRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RhcnRCdG4hOiBCdXR0b25TcGVjO1xuICBwcml2YXRlIHRpdGxlQmFja2Ryb3Bab25lITogUGhhc2VyLkdhbWVPYmplY3RzLlpvbmU7XG5cbiAgcHJpdmF0ZSBlbmRDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGVuZEJnITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGVuZFRpdGxlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGVuZFN0YXRzVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJlc3RhcnRCdG4hOiBCdXR0b25TcGVjO1xuXG4gIC8vIENhY2hlZCBsYXlvdXQgZ2VvbWV0cnlcbiAgcHJpdmF0ZSBncmlkTGVmdCA9IDA7XG4gIHByaXZhdGUgZ3JpZFRvcCA9IDA7XG4gIHByaXZhdGUgZ3JpZFNpemUgPSAwO1xuICBwcml2YXRlIGNlbGxQaXRjaCA9IDA7XG4gIHByaXZhdGUgY2VsbFZpc3VhbFNpemUgPSAwO1xuICBwcml2YXRlIHJvd1N0cmlwTGVmdCA9IDA7XG4gIHByaXZhdGUgcm93U3RyaXBXID0gMDtcbiAgcHJpdmF0ZSBtZXRlclggPSAwO1xuICBwcml2YXRlIG1ldGVyVyA9IDA7XG4gIHByaXZhdGUgcmlnaHRQYW5lbFggPSAwO1xuICBwcml2YXRlIHJpZ2h0UGFuZWxXID0gMDtcbiAgcHJpdmF0ZSBmdXNlQmFyUmVjdCA9IHsgeDogMCwgeTogMCwgdzogMCwgaDogMCB9O1xuXG4gIC8vIEFtYmllbnQgdGl0bGUgd2F2ZSB0aW1lclxuICBwcml2YXRlIGFtYmllbnRUaW1lID0gMDtcbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICAvLyBSZXNpemUgbGlzdGVuZXIgcmVmZXJlbmNlIGZvciBjbGVhbiBzaHV0ZG93blxuICBwcml2YXRlIG9uUmVzaXplQm91bmQhOiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdWYXVsdFNjZW5lJyB9KTtcbiAgfVxuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuY29uZHVpdEluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0UnVuU3RyZWFrID0gMDtcbiAgICB0aGlzLmxpdmVzID0gMztcbiAgICB0aGlzLnZpY3RvcnkgPSBmYWxzZTtcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuY2VsbHMgPSBuZXcgQXJyYXkoVE9UQUxfQ0VMTFMpLmZpbGwoZmFsc2UpO1xuICAgIHRoaXMuY2hhcmdlZENvdW50ID0gMDtcbiAgICB0aGlzLmJyZWFrZXJUcmlwcGVkID0gZmFsc2U7XG4gICAgdGhpcy5mdXNlQ29vbGRvd24gPSAwO1xuICAgIHRoaXMucHJlY2lzaW9uQ2hhcmdlcyA9IDM7XG4gICAgdGhpcy5tYWduZXRDaGFyZ2VzID0gMztcbiAgICB0aGlzLnByZWNpc2lvblRpbWVyID0gMDtcbiAgICB0aGlzLmxvY2tUcmFuc2l0aW9uVGltZXIgPSAwO1xuICAgIHRoaXMuaXNQYWludGluZ0dyaWQgPSBmYWxzZTtcbiAgICB0aGlzLmlzUGFpbnRpbmdSb3dzID0gZmFsc2U7XG4gICAgdGhpcy5jdXJzb3JSb3cgPSAwO1xuICAgIHRoaXMuY3Vyc29yQ29sID0gMDtcbiAgICB0aGlzLnNob3dLZXlib2FyZEN1cnNvciA9IGZhbHNlO1xuICAgIHRoaXMuYW1iaWVudFRpbWUgPSAwO1xuICAgIHRoaXMuY2VsbFNwcml0ZXMgPSBbXTtcbiAgICB0aGlzLnJvd0xhYmVscyA9IFtdO1xuICAgIHRoaXMucm93SW5kaWNhdG9ycyA9IFtdO1xuICAgIHRoaXMuYnVsa0J1dHRvbnMgPSBbXTtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCYWNrZ3JvdW5kQ29sb3IoJyMwRDExMTYnKTtcblxuICAgIC8vIEJhY2tncm91bmQgaW1hZ2VcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29uc29sZV9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdHJ1Y3R1cmFsIGNvbnNvbGUgcGFuZWxzICYgZ3JpZCBmcmFtZVxuICAgIHRoaXMuY29uc29sZUdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcbiAgICB0aGlzLmNoYXJnZUJhckdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLm92ZXJsYXlHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5mdXNlQmFyR3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuXG4gICAgLy8gQnVpbGQgMTAwIGNlbGwgc3ByaXRlc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgVE9UQUxfQ0VMTFM7IGkrKykge1xuICAgICAgY29uc3Qgc3ByID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2NlbGxfc3RhdGVzJywgMCkuc2V0RGVwdGgoMyk7XG4gICAgICB0aGlzLmNlbGxTcHJpdGVzLnB1c2goc3ByKTtcbiAgICB9XG5cbiAgICAvLyBCdWlsZCAxMCByb3ctZmlsbCBsYWJlbHMgJiBpbmRpY2F0b3IgZ3JhcGhpY3NcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfRElNOyByKyspIHtcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgICAgdGhpcy5yb3dJbmRpY2F0b3JzLnB1c2goZyk7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgJHsociArIDEpICogMTB9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjN0Q5NUFBJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDQpO1xuICAgICAgdGhpcy5yb3dMYWJlbHMucHVzaCh0eHQpO1xuICAgIH1cblxuICAgIC8vIFNwYXJrIHBhcnRpY2xlc1xuICAgIHRoaXMucGFydGljbGVzID0gdGhpcy5hZGQucGFydGljbGVzKDAsIDAsICdzcGFya19kb3QnLCB7XG4gICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgICBsaWZlc3BhbjogeyBtaW46IDIyMCwgbWF4OiA1MjAgfSxcbiAgICAgIHNwZWVkOiB7IG1pbjogNjAsIG1heDogMjIwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMC41NSwgZW5kOiAwIH0sXG4gICAgICBhbHBoYTogeyBzdGFydDogMC45NSwgZW5kOiAwIH0sXG4gICAgICBibGVuZE1vZGU6ICdBREQnLFxuICAgIH0pO1xuICAgIHRoaXMucGFydGljbGVzLnNldERlcHRoKDIwKTtcblxuICAgIC8vIFRvcCBIVURcbiAgICB0aGlzLmh1ZFRpdGxlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnUEVSQ0VOVCBHUklEIFZBVUxUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyNFNkY0RjEnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5odWRDb25kdWl0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ09ORFVJVCAwMSAvIDEyJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgY29sb3I6ICcjMDBFNjc2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5odWRTY29yZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NDT1JFIDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyNFNkY0RjEnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5odWRTdHJlYWtUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdTVFJFQUsgMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4QkRGOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLm11dGVCdG4gPSB0aGlzLmNyZWF0ZUJ1dHRvbignbXV0ZScsICdTRlggT04nLCAweDEwYjk4MSwgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB2YXVsdEF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bi5sYWJlbC5zZXRUZXh0KG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nKTtcbiAgICAgIHRoaXMuZHJhd0J1dHRvbih0aGlzLm11dGVCdG4sIGZhbHNlKTtcbiAgICB9KTtcblxuICAgIC8vIENoYXJnZSBtZXRlciBlbmQgbGFiZWxzXG4gICAgdGhpcy5tZXRlckxhYmVsVG9wID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcxMDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICBjb2xvcjogJyM3RDk1QUEnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5tZXRlckxhYmVsQm90ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjN0Q5NUFBJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIC8vIENvbW1hbmQgUGFuZWwgVGV4dHNcbiAgICB0aGlzLnNlY3RvclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NFQ1RPUiAwMSBcdTAwQjcgRElSRUNUIEJBTksnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyMwMEU2NzYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLnRhcmdldEhlYWRlclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1RBUkdFVCBDSEFSR0UnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnIzhGQTRCOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIHRoaXMudGFyZ2V0UHJvbXB0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnNDAlJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICc0MnB4JyxcbiAgICAgICAgY29sb3I6ICcjRjRGRkZBJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy50YXJnZXRTdWJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdQRVJDRU5UIFx1MjE5MiAxMDAtQ0VMTCBCQU5LJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyM2Q0U1QjEnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICB0aGlzLnRlbGVtZXRyeUNlbGxzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQUNUSVZFOiAwIC8gMTAwIENFTExTJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgY29sb3I6ICcjRTZGNEYxJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy50ZWxlbWV0cnlVbml0VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQkFOSyBPVVRQVVQ6IDAlIFx1MDBCNyAwLjAwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjOEZBNEI4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgdGhpcy5zdGF0dXNCYW5uZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIHRoaXMuZmVlZGJhY2tUZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnIzhGQTRCOCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDMyMCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBRdWljayBCdWxrIENvbnRyb2xzIGJlbG93IGdyaWRcbiAgICBjb25zdCBidWxrRGVmczogQXJyYXk8eyBpZDogc3RyaW5nOyB0ZXh0OiBzdHJpbmc7IGNvbG9yOiBudW1iZXI7IGFjdGlvbjogKCkgPT4gdm9pZCB9PiA9IFtcbiAgICAgIHsgaWQ6ICdtMTAnLCB0ZXh0OiAnLTEwJywgY29sb3I6IDB4NDc1NTY5LCBhY3Rpb246ICgpID0+IHRoaXMuYXBwbHlCdWxrRGVsdGEoLTEwKSB9LFxuICAgICAgeyBpZDogJ201JywgdGV4dDogJy01JywgY29sb3I6IDB4NDc1NTY5LCBhY3Rpb246ICgpID0+IHRoaXMuYXBwbHlCdWxrRGVsdGEoLTUpIH0sXG4gICAgICB7IGlkOiAncDUnLCB0ZXh0OiAnKzUnLCBjb2xvcjogMHgwNTk2NjksIGFjdGlvbjogKCkgPT4gdGhpcy5hcHBseUJ1bGtEZWx0YSg1KSB9LFxuICAgICAgeyBpZDogJ3AxMCcsIHRleHQ6ICcrMTAnLCBjb2xvcjogMHgxMGI5ODEsIGFjdGlvbjogKCkgPT4gdGhpcy5hcHBseUJ1bGtEZWx0YSgxMCkgfSxcbiAgICAgIHsgaWQ6ICdjbHInLCB0ZXh0OiAnQ0xFQVInLCBjb2xvcjogMHhkOTc3MDYsIGFjdGlvbjogKCkgPT4gdGhpcy5jbGVhckFsbENlbGxzKHRydWUpIH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGRlZiBvZiBidWxrRGVmcykge1xuICAgICAgdGhpcy5idWxrQnV0dG9ucy5wdXNoKHRoaXMuY3JlYXRlQnV0dG9uKGRlZi5pZCwgZGVmLnRleHQsIGRlZi5jb2xvciwgZGVmLmFjdGlvbikpO1xuICAgIH1cblxuICAgIC8vIEJvb3N0ZXIgYnV0dG9ucyAod2l0aCBib29zdGVyX2ljb25zIGZyYW1lcyAwLCAxLCAyKVxuICAgIHRoaXMucHJlY2lzaW9uQnRuID0gdGhpcy5jcmVhdGVCdXR0b24oXG4gICAgICAncHJlY2lzaW9uJyxcbiAgICAgICdPVkVSUklERScsXG4gICAgICAweDA2YjZkNCxcbiAgICAgICgpID0+IHRoaXMuYWN0aXZhdGVQcmVjaXNpb25PdmVycmlkZSgpLFxuICAgICAgMCxcbiAgICAgICd4MydcbiAgICApO1xuICAgIHRoaXMubWFnbmV0QnRuID0gdGhpcy5jcmVhdGVCdXR0b24oXG4gICAgICAnbWFnbmV0JyxcbiAgICAgICdNQUdORVQnLFxuICAgICAgMHgxMGI5ODEsXG4gICAgICAoKSA9PiB0aGlzLmFjdGl2YXRlRW5lcmd5TWFnbmV0KCksXG4gICAgICAxLFxuICAgICAgJ3gzJ1xuICAgICk7XG4gICAgdGhpcy5mdXNlQnRuID0gdGhpcy5jcmVhdGVCdXR0b24oXG4gICAgICAnZnVzZScsXG4gICAgICAnQlJFQUtFUicsXG4gICAgICAweGY1OWUwYixcbiAgICAgICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuYnJlYWtlclRyaXBwZWQpIHtcbiAgICAgICAgICB0aGlzLnNldEZlZWRiYWNrKCdGVVNFIENPT0xJTkcgRE9XTiBcdTIwMTQgU1RBTkQgQlknLCAnI0ZGNzA0MycsIDEuMik7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zZXRGZWVkYmFjaygnQlJFQUtFUiBOT01JTkFMIFx1MjAxNCBETyBOT1QgT1ZFUkNIQVJHRScsICcjNkNFNUIxJywgMS42KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIDIsXG4gICAgICAnT0snXG4gICAgKTtcblxuICAgIC8vIFByaW1hcnkgRW5nYWdlIENvbmR1aXQgQ1RBXG4gICAgdGhpcy5lbmdhZ2VCdG4gPSB0aGlzLmNyZWF0ZUJ1dHRvbignZW5nYWdlJywgJ0VOR0FHRSBDT05EVUlUJywgMHgwMGU2NzYsICgpID0+XG4gICAgICB0aGlzLmVuZ2FnZUNvbmR1aXQoKVxuICAgICk7XG5cbiAgICAvLyBCdWlsZCBUaXRsZSBPdmVybGF5ICYgRW5kIE92ZXJsYXlcbiAgICB0aGlzLmNyZWF0ZVRpdGxlT3ZlcmxheSgpO1xuICAgIHRoaXMuY3JlYXRlRW5kT3ZlcmxheSgpO1xuXG4gICAgLy8gUG9pbnRlciBsaXN0ZW5lcnMgZm9yIGNvbnRpbnVvdXMgemVyby1nYXAgZHJhZy1wYWludGluZyBhbmQgcm93LWZpbGwgc3dlZXBpbmdcbiAgICB0aGlzLmJpbmRQb2ludGVySW5wdXQoKTtcbiAgICB0aGlzLmJpbmRLZXlib2FyZElucHV0KCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIHJlc2l6ZSBoYW5kbGluZ1xuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIGlmICh0aGlzLnVuc3ViQXV0b1NhdmUpIHtcbiAgICAgICAgdGhpcy51bnN1YkF1dG9TYXZlKCk7XG4gICAgICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IG51bGw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBIeWRyYXRlIHNhdmVkIHJlY29yZHMgYXN5bmNocm9ub3VzbHlcbiAgICBsb2FkUmVjb3JkcygpXG4gICAgICAudGhlbigoZGF0YSkgPT4ge1xuICAgICAgICB0aGlzLnJlY29yZHMgPSBkYXRhO1xuICAgICAgICB0aGlzLnJlZnJlc2hUaXRsZVJlY29yZCgpO1xuICAgICAgfSlcbiAgICAgIC5jYXRjaCgoKSA9PiB7XG4gICAgICAgIC8vIGZhbGxiYWNrIGFscmVhZHkgc2V0XG4gICAgICB9KTtcblxuICAgIHRoaXMudW5zdWJBdXRvU2F2ZSA9IGJpbmRBdXRvU2F2ZSgoKSA9PiAoe1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnJlY29yZHMuYmVzdFN0cmVhaywgdGhpcy5iZXN0UnVuU3RyZWFrKSxcbiAgICAgIGNvbmR1aXRzQ2xlYXJlZDogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmNvbmR1aXRzQ2xlYXJlZCwgdGhpcy5jb25kdWl0SW5kZXgpLFxuICAgIH0pKTtcblxuICAgIC8vIEluaXRpYWwgbGF5b3V0ICYgdmlzdWFsIHJlZnJlc2hcbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy51cGRhdGVDaGFsbGVuZ2VVSSgpO1xuICAgIHRoaXMucmVmcmVzaEdyaWRWaXN1YWxzKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVCdXR0b24oXG4gICAgaWQ6IHN0cmluZyxcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgYWNjZW50Q29sb3I6IG51bWJlcixcbiAgICBvbkNsaWNrOiAoKSA9PiB2b2lkLFxuICAgIGljb25GcmFtZT86IG51bWJlcixcbiAgICBzdWJUZXh0Pzogc3RyaW5nXG4gICk6IEJ1dHRvblNwZWMge1xuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg1KTtcbiAgICBjb25zdCBsYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI0Y0RkZGQScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIGxldCBzdWJMYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQgfCB1bmRlZmluZWQ7XG4gICAgaWYgKHN1YlRleHQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgc3ViTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBzdWJUZXh0LCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyM5NEEzQjgnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoNik7XG4gICAgfVxuXG4gICAgbGV0IGljb246IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICBpZiAoaWNvbkZyYW1lICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGljb24gPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYm9vc3Rlcl9pY29ucycsIGljb25GcmFtZSkuc2V0RGVwdGgoNik7XG4gICAgfVxuXG4gICAgY29uc3QgaGl0Wm9uZSA9IHRoaXMuYWRkXG4gICAgICAuem9uZSgwLCAwLCAxMCwgMTApXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KVxuICAgICAgLnNldERlcHRoKDcpO1xuXG4gICAgY29uc3Qgc3BlYzogQnV0dG9uU3BlYyA9IHtcbiAgICAgIGlkLFxuICAgICAgeDogMCxcbiAgICAgIHk6IDAsXG4gICAgICB3OiAxMCxcbiAgICAgIGg6IDEwLFxuICAgICAgYmcsXG4gICAgICBsYWJlbCxcbiAgICAgIHN1YkxhYmVsLFxuICAgICAgaWNvbixcbiAgICAgIGhpdFpvbmUsXG4gICAgICBlbmFibGVkOiB0cnVlLFxuICAgICAgYWNjZW50Q29sb3IsXG4gICAgfTtcblxuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBwb2ludGVyLmV2ZW50Py5zdG9wUHJvcGFnYXRpb24/LigpO1xuICAgICAgdmF1bHRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgaWYgKCFzcGVjLmVuYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuZHJhd0J1dHRvbihzcGVjLCB0cnVlKTtcbiAgICAgIG9uQ2xpY2soKTtcbiAgICB9KTtcblxuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJ1cCcsICgpID0+IHRoaXMuZHJhd0J1dHRvbihzcGVjLCBmYWxzZSkpO1xuICAgIGhpdFpvbmUub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiB0aGlzLmRyYXdCdXR0b24oc3BlYywgZmFsc2UpKTtcblxuICAgIHJldHVybiBzcGVjO1xuICB9XG5cbiAgcHJpdmF0ZSBwb3NpdGlvbkJ1dHRvbihcbiAgICBidG46IEJ1dHRvblNwZWMsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGZvbnRTaXplOiBudW1iZXIsXG4gICAgaWNvblNpemUgPSAwXG4gICk6IHZvaWQge1xuICAgIGJ0bi54ID0geDtcbiAgICBidG4ueSA9IHk7XG4gICAgYnRuLncgPSB3O1xuICAgIGJ0bi5oID0gaDtcbiAgICBidG4uaGl0Wm9uZS5zZXRQb3NpdGlvbih4ICsgdyAvIDIsIHkgKyBoIC8gMikuc2V0U2l6ZSh3LCBoKTtcbiAgICBidG4ubGFiZWwuc2V0Rm9udFNpemUoZm9udFNpemUpO1xuXG4gICAgaWYgKGJ0bi5pY29uICYmIGJ0bi5zdWJMYWJlbCkge1xuICAgICAgY29uc3QgaWMgPSBNYXRoLm1heCgyMCwgaWNvblNpemUpO1xuICAgICAgYnRuLmljb24uc2V0U2NhbGUoaWMgLyBJQ09OX0JPRFlfUFgpO1xuICAgICAgaWYgKGggPj0gNjYpIHtcbiAgICAgICAgYnRuLmljb24uc2V0UG9zaXRpb24oeCArIHcgLyAyLCB5ICsgaCAqIDAuMyk7XG4gICAgICAgIGJ0bi5sYWJlbC5zZXRQb3NpdGlvbih4ICsgdyAvIDIsIHkgKyBoICogMC42NCk7XG4gICAgICAgIGJ0bi5zdWJMYWJlbC5zZXRGb250U2l6ZShNYXRoLm1heCgxMSwgTWF0aC5mbG9vcihmb250U2l6ZSAqIDAuODUpKSk7XG4gICAgICAgIGJ0bi5zdWJMYWJlbC5zZXRQb3NpdGlvbih4ICsgdyAvIDIsIHkgKyBoICogMC44NCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBDb21wYWN0IGhvcml6b250YWwgbGF5b3V0IG9uIHBob25lIGxhbmRzY2FwZVxuICAgICAgICBidG4uaWNvbi5zZXRQb3NpdGlvbih4ICsgTWF0aC5taW4oMjIsIHcgKiAwLjIpLCB5ICsgaCAvIDIpO1xuICAgICAgICBidG4ubGFiZWwuc2V0UG9zaXRpb24oeCArIHcgKiAwLjU2LCB5ICsgaCAqIDAuMzYpO1xuICAgICAgICBidG4uc3ViTGFiZWwuc2V0Rm9udFNpemUoTWF0aC5tYXgoMTAsIE1hdGguZmxvb3IoZm9udFNpemUgKiAwLjg1KSkpO1xuICAgICAgICBidG4uc3ViTGFiZWwuc2V0UG9zaXRpb24oeCArIHcgKiAwLjU2LCB5ICsgaCAqIDAuNzIpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBidG4ubGFiZWwuc2V0UG9zaXRpb24oeCArIHcgLyAyLCB5ICsgaCAvIDIpO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0J1dHRvbihidG4sIGZhbHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0J1dHRvbihidG46IEJ1dHRvblNwZWMsIHByZXNzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBnID0gYnRuLmJnO1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCB7IHgsIHksIHcsIGgsIGFjY2VudENvbG9yLCBlbmFibGVkIH0gPSBidG47XG4gICAgY29uc3QgaXNFbmdhZ2UgPSBidG4uaWQgPT09ICdlbmdhZ2UnIHx8IGJ0bi5pZCA9PT0gJ3N0YXJ0JyB8fCBidG4uaWQgPT09ICdyZXN0YXJ0JztcblxuICAgIGNvbnN0IGZpbGwgPSAhZW5hYmxlZFxuICAgICAgPyAweDFhMjAyOFxuICAgICAgOiBpc0VuZ2FnZVxuICAgICAgICA/IHByZXNzZWRcbiAgICAgICAgICA/IDB4MDU5NjY5XG4gICAgICAgICAgOiAweDBmM2IyY1xuICAgICAgICA6IHByZXNzZWRcbiAgICAgICAgICA/IDB4MjYzMjQxXG4gICAgICAgICAgOiAweDE2MWQyNjtcblxuICAgIGNvbnN0IGJvcmRlciA9ICFlbmFibGVkID8gMHgzMzQxNTUgOiBhY2NlbnRDb2xvcjtcbiAgICBjb25zdCBib3JkZXJBbHBoYSA9ICFlbmFibGVkID8gMC41IDogaXNFbmdhZ2UgPyAxIDogMC43NTtcblxuICAgIGcuZmlsbFN0eWxlKGZpbGwsIGlzRW5nYWdlID8gMC45NiA6IDAuOTIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDgpO1xuICAgIGcubGluZVN0eWxlKGlzRW5nYWdlID8gMi41IDogMS41LCBib3JkZXIsIGJvcmRlckFscGhhKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHgsIHksIHcsIGgsIDgpO1xuXG4gICAgaWYgKGlzRW5nYWdlICYmIGVuYWJsZWQpIHtcbiAgICAgIGcuZmlsbFN0eWxlKGFjY2VudENvbG9yLCBwcmVzc2VkID8gMC4yOCA6IDAuMTYpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoeCArIDIsIHkgKyAyLCB3IC0gNCwgaCAtIDQsIDYpO1xuICAgIH1cblxuICAgIGJ0bi5sYWJlbC5zZXRDb2xvcighZW5hYmxlZCA/ICcjNjQ3NDhCJyA6IGlzRW5nYWdlID8gJyNFOEZGRjUnIDogJyNFMkU4RjAnKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlVGl0bGVPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMzApO1xuICAgIHRoaXMudGl0bGVCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy50aXRsZUJhY2tkcm9wWm9uZSA9IHRoaXMuYWRkLnpvbmUoMCwgMCwgMTAsIDEwKS5zZXRPcmlnaW4oMCwgMCkuc2V0SW50ZXJhY3RpdmUoKTtcblxuICAgIHRoaXMudGl0bGVNYWluVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnUEVSQ0VOVCBHUklEIFZBVUxUJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U2l6ZTogJzQycHgnLFxuICAgICAgICBjb2xvcjogJyNFOEZGRjUnLFxuICAgICAgICBzdHJva2U6ICcjMDYyMTE2JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA2LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgdGhpcy50aXRsZVN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoXG4gICAgICAgIDAsXG4gICAgICAgIDAsXG4gICAgICAgICdDSEFSR0UgVEhFIDEwMC1DRUxMIFNPTEFSIEJBTksgVE8gRVhBQ1QgRlJBQ1RJT05TLCBERUNJTUFMUywgUEVSQ0VOVFMgJiBrV2ggT1VUUFVUUycsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgY29sb3I6ICcjN0NFOEI1JyxcbiAgICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDU2MCB9LFxuICAgICAgICB9XG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMudGl0bGVIaW50VGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgMCxcbiAgICAgICAgMCxcbiAgICAgICAgdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgICA/ICdEUkFHIEFDUk9TUyBDRUxMUyBPUiBTV0lQRSBUSEUgUk9XIFNUUklQIFx1MDBCNyBET05cdTIwMTlUIE9WRVJDSEFSR0UnXG4gICAgICAgICAgOiAnRFJBRy1QQUlOVCBDRUxMUyBcdTAwQjcgU1dJUEUgTEVGVCBST1cgU1RSSVAgXHUwMEI3IFBSRVNTIFNQQUNFIFRPIEVOR0FHRScsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzk0QTNCOCcsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIHdvcmRXcmFwOiB7IHdpZHRoOiA1NjAgfSxcbiAgICAgICAgfVxuICAgICAgKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLnRpdGxlUmVjb3JkVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjMzhCREY4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMuc3RhcnRCdG4gPSB0aGlzLmNyZWF0ZUJ1dHRvbignc3RhcnQnLCAnSU5JVElBTElaRSBWQVVMVCcsIDB4MDBlNjc2LCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgfSk7XG4gICAgdGhpcy5zdGFydEJ0bi5iZy5zZXREZXB0aCgzMik7XG4gICAgdGhpcy5zdGFydEJ0bi5sYWJlbC5zZXREZXB0aCgzMyk7XG4gICAgdGhpcy5zdGFydEJ0bi5oaXRab25lLnNldERlcHRoKDM0KTtcblxuICAgIHRoaXMudGl0bGVCYWNrZHJvcFpvbmUub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgdmF1bHRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50aXRsZUNvbnRhaW5lci5hZGQoW1xuICAgICAgdGhpcy50aXRsZUJhY2tkcm9wWm9uZSxcbiAgICAgIHRoaXMudGl0bGVCZyxcbiAgICAgIHRoaXMudGl0bGVNYWluVGV4dCxcbiAgICAgIHRoaXMudGl0bGVTdWJUZXh0LFxuICAgICAgdGhpcy50aXRsZUhpbnRUZXh0LFxuICAgICAgdGhpcy50aXRsZVJlY29yZFRleHQsXG4gICAgXSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUVuZE92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5lbmRDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMzApLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZW5kQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZW5kVGl0bGVUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdWQVVMVCBGVUxMWSBFTkVSR0laRUQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiAnMzZweCcsXG4gICAgICAgIGNvbG9yOiAnIzAwRTY3NicsXG4gICAgICAgIHN0cm9rZTogJyMwNjIxMTYnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICB0aGlzLmVuZFN0YXRzVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjRTZGNEYxJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICBsaW5lU3BhY2luZzogOCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgIHRoaXMucmVzdGFydEJ0biA9IHRoaXMuY3JlYXRlQnV0dG9uKCdyZXN0YXJ0JywgJ1JFQ0FMSUJSQVRFIFZBVUxUJywgMHgwMGU2NzYsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRSdW4oKTtcbiAgICB9KTtcbiAgICB0aGlzLnJlc3RhcnRCdG4uYmcuc2V0RGVwdGgoMzIpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMucmVzdGFydEJ0bi5sYWJlbC5zZXREZXB0aCgzMykuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5yZXN0YXJ0QnRuLmhpdFpvbmUuc2V0RGVwdGgoMzQpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5lbmRDb250YWluZXIuYWRkKFt0aGlzLmVuZEJnLCB0aGlzLmVuZFRpdGxlVGV4dCwgdGhpcy5lbmRTdGF0c1RleHRdKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaFRpdGxlUmVjb3JkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy50aXRsZVJlY29yZFRleHQpIHJldHVybjtcbiAgICBpZiAodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmRUZXh0LnNldFRleHQoXG4gICAgICAgIGBCRVNUIFNDT1JFOiAke3RoaXMucmVjb3Jkcy5oaWdoU2NvcmV9ICBcdTAwQjcgIEJFU1QgU1RSRUFLOiAke3RoaXMucmVjb3Jkcy5iZXN0U3RyZWFrfWBcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmRUZXh0LnNldFRleHQoJzEyIEVNRVJHRU5DWSBDT05EVUlUUyBBV0FJVElORyBDQUxJQlJBVElPTicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydFJ1bigpOiB2b2lkIHtcbiAgICB2YXVsdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5jb25kdWl0SW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RSdW5TdHJlYWsgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgIHRoaXMuYnJlYWtlclRyaXBwZWQgPSBmYWxzZTtcbiAgICB0aGlzLmZ1c2VDb29sZG93biA9IDA7XG4gICAgdGhpcy5wcmVjaXNpb25DaGFyZ2VzID0gMztcbiAgICB0aGlzLm1hZ25ldENoYXJnZXMgPSAzO1xuICAgIHRoaXMucHJlY2lzaW9uVGltZXIgPSAwO1xuICAgIHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA9IDA7XG4gICAgdGhpcy5jZWxscy5maWxsKGZhbHNlKTtcbiAgICB0aGlzLmNoYXJnZWRDb3VudCA9IDA7XG5cbiAgICB0aGlzLnRpdGxlQ29udGFpbmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc2V0QnV0dG9uVmlzaWJsZSh0aGlzLnN0YXJ0QnRuLCBmYWxzZSk7XG4gICAgdGhpcy5lbmRDb250YWluZXIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5zZXRCdXR0b25WaXNpYmxlKHRoaXMucmVzdGFydEJ0biwgZmFsc2UpO1xuXG4gICAgdGhpcy5zZXRGZWVkYmFjayhcbiAgICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyXG4gICAgICAgID8gJ0RSQUcgQ0VMTFMgT1IgU1dJUEUgUk9XIFNUUklQIFRPIENIQVJHRSdcbiAgICAgICAgOiAnRFJBRy1QQUlOVCBDRUxMUyBPUiBTV0lQRSBST1cgU1RSSVAgXHUwMEI3IFNQQUNFIFRPIEVOR0FHRScsXG4gICAgICAnIzhGQTRCOCcsXG4gICAgICAzLjVcbiAgICApO1xuICAgIHRoaXMudXBkYXRlQ2hhbGxlbmdlVUkoKTtcbiAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgIHZhdWx0QXVkaW8ucGxheUZ1c2VSZXNldCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRCdXR0b25WaXNpYmxlKGJ0bjogQnV0dG9uU3BlYywgdmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGJ0bi5iZy5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIGJ0bi5sYWJlbC5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIGJ0bi5oaXRab25lLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgaWYgKHZpc2libGUpIHtcbiAgICAgIGJ0bi5oaXRab25lLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgYnRuLmhpdFpvbmUuZGlzYWJsZUludGVyYWN0aXZlKCk7XG4gICAgfVxuICAgIGJ0bi5zdWJMYWJlbD8uc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICBidG4uaWNvbj8uc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgfVxuXG4gIHByaXZhdGUgY3VycmVudENoYWxsZW5nZSgpOiBDb25kdWl0Q2hhbGxlbmdlIHtcbiAgICByZXR1cm4gQ09ORFVJVF9DSEFMTEVOR0VTW01hdGgubWluKHRoaXMuY29uZHVpdEluZGV4LCBDT05EVUlUX0NIQUxMRU5HRVMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kUG9pbnRlcklucHV0KCk6IHZvaWQge1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmJyZWFrZXJUcmlwcGVkIHx8IHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdmF1bHRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgICAvLyAxLiBDaGVjayBjb250aW51b3VzIDEweDEwIGNlbGwgZ3JpZCBoaXRcbiAgICAgIGlmICh0aGlzLmlzSW5zaWRlR3JpZChwb2ludGVyLngsIHBvaW50ZXIueSkpIHtcbiAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMucG9pbnRUb0NlbGwocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgICBpZiAoY2VsbCkge1xuICAgICAgICAgIHRoaXMuc2hvd0tleWJvYXJkQ3Vyc29yID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5pc1BhaW50aW5nR3JpZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5sYXN0UGFpbnRYID0gcG9pbnRlci54O1xuICAgICAgICAgIHRoaXMubGFzdFBhaW50WSA9IHBvaW50ZXIueTtcbiAgICAgICAgICBjb25zdCBpZHggPSBjZWxsLnJvdyAqIEdSSURfRElNICsgY2VsbC5jb2w7XG4gICAgICAgICAgdGhpcy5wYWludE1vZGUgPSB0aGlzLmNlbGxzW2lkeF0gPyAnb2ZmJyA6ICdvbic7XG4gICAgICAgICAgdGhpcy5hcHBseUNlbGxTdGF0ZShpZHgsIHRoaXMucGFpbnRNb2RlID09PSAnb24nLCB0cnVlKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIDIuIENoZWNrIGxlZnQgUXVpY2sgUm93LUZpbGwgc3RyaXAgaGl0XG4gICAgICBpZiAodGhpcy5pc0luc2lkZVJvd1N0cmlwKHBvaW50ZXIueCwgcG9pbnRlci55KSkge1xuICAgICAgICBjb25zdCByb3cgPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgICAgICBNYXRoLmZsb29yKChwb2ludGVyLnkgLSB0aGlzLmdyaWRUb3ApIC8gdGhpcy5jZWxsUGl0Y2gpLFxuICAgICAgICAgIDAsXG4gICAgICAgICAgR1JJRF9ESU0gLSAxXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuc2hvd0tleWJvYXJkQ3Vyc29yID0gZmFsc2U7XG4gICAgICAgIHRoaXMuaXNQYWludGluZ1Jvd3MgPSB0cnVlO1xuICAgICAgICB0aGlzLmxhc3RSb3dZID0gcG9pbnRlci55O1xuICAgICAgICBjb25zdCByb3dMaXQgPSB0aGlzLmNvdW50Um93TGl0KHJvdyk7XG4gICAgICAgIHRoaXMucm93UGFpbnRNb2RlID0gcm93TGl0ID09PSBHUklEX0RJTSA/ICdvZmYnIDogJ29uJztcbiAgICAgICAgdGhpcy5hcHBseVJvd1N0YXRlKHJvdywgdGhpcy5yb3dQYWludE1vZGUgPT09ICdvbicpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghcG9pbnRlci5pc0Rvd24gfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmJyZWFrZXJUcmlwcGVkIHx8IHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5pc1BhaW50aW5nR3JpZCkge1xuICAgICAgICAvLyBJbnRlcnBvbGF0ZSBhbG9uZyBwb2ludGVyIHBhdGggc28gZmFzdCBzd2lwZXMgbmV2ZXIgc2tpcCBjZWxsc1xuICAgICAgICBjb25zdCBkeCA9IHBvaW50ZXIueCAtIHRoaXMubGFzdFBhaW50WDtcbiAgICAgICAgY29uc3QgZHkgPSBwb2ludGVyLnkgLSB0aGlzLmxhc3RQYWludFk7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGR4LCBkeSk7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSBNYXRoLm1heCg0LCB0aGlzLmNlbGxQaXRjaCAqIDAuMyk7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKGRpc3QgLyBzdGVwKSk7XG4gICAgICAgIGZvciAobGV0IHMgPSAxOyBzIDw9IHN0ZXBzOyBzKyspIHtcbiAgICAgICAgICBjb25zdCB0ID0gcyAvIHN0ZXBzO1xuICAgICAgICAgIGNvbnN0IHN4ID0gdGhpcy5sYXN0UGFpbnRYICsgZHggKiB0O1xuICAgICAgICAgIGNvbnN0IHN5ID0gdGhpcy5sYXN0UGFpbnRZICsgZHkgKiB0O1xuICAgICAgICAgIGlmICh0aGlzLmlzSW5zaWRlR3JpZChzeCwgc3kpKSB7XG4gICAgICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5wb2ludFRvQ2VsbChzeCwgc3kpO1xuICAgICAgICAgICAgaWYgKGNlbGwpIHtcbiAgICAgICAgICAgICAgY29uc3QgaWR4ID0gY2VsbC5yb3cgKiBHUklEX0RJTSArIGNlbGwuY29sO1xuICAgICAgICAgICAgICB0aGlzLmFwcGx5Q2VsbFN0YXRlKGlkeCwgdGhpcy5wYWludE1vZGUgPT09ICdvbicsIHRydWUpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICB0aGlzLmxhc3RQYWludFggPSBwb2ludGVyLng7XG4gICAgICAgIHRoaXMubGFzdFBhaW50WSA9IHBvaW50ZXIueTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5pc1BhaW50aW5nUm93cykge1xuICAgICAgICBjb25zdCBkeSA9IHBvaW50ZXIueSAtIHRoaXMubGFzdFJvd1k7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKE1hdGguYWJzKGR5KSAvIE1hdGgubWF4KDYsIHRoaXMuY2VsbFBpdGNoICogMC4zNSkpKTtcbiAgICAgICAgZm9yIChsZXQgcyA9IDE7IHMgPD0gc3RlcHM7IHMrKykge1xuICAgICAgICAgIGNvbnN0IHN5ID0gdGhpcy5sYXN0Um93WSArIChkeSAqIHMpIC8gc3RlcHM7XG4gICAgICAgICAgaWYgKHN5ID49IHRoaXMuZ3JpZFRvcCAmJiBzeSA8PSB0aGlzLmdyaWRUb3AgKyB0aGlzLmdyaWRTaXplKSB7XG4gICAgICAgICAgICBjb25zdCByb3cgPSBQaGFzZXIuTWF0aC5DbGFtcChcbiAgICAgICAgICAgICAgTWF0aC5mbG9vcigoc3kgLSB0aGlzLmdyaWRUb3ApIC8gdGhpcy5jZWxsUGl0Y2gpLFxuICAgICAgICAgICAgICAwLFxuICAgICAgICAgICAgICBHUklEX0RJTSAtIDFcbiAgICAgICAgICAgICk7XG4gICAgICAgICAgICB0aGlzLmFwcGx5Um93U3RhdGUocm93LCB0aGlzLnJvd1BhaW50TW9kZSA9PT0gJ29uJyk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICAgIHRoaXMubGFzdFJvd1kgPSBwb2ludGVyLnk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBjb25zdCBlbmRQYWludGluZyA9ICgpID0+IHtcbiAgICAgIGNvbnN0IHdhc1BhaW50aW5nID0gdGhpcy5pc1BhaW50aW5nR3JpZCB8fCB0aGlzLmlzUGFpbnRpbmdSb3dzO1xuICAgICAgdGhpcy5pc1BhaW50aW5nR3JpZCA9IGZhbHNlO1xuICAgICAgdGhpcy5pc1BhaW50aW5nUm93cyA9IGZhbHNlO1xuICAgICAgaWYgKHdhc1BhaW50aW5nICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMuYnJlYWtlclRyaXBwZWQgJiYgdGhpcy5sb2NrVHJhbnNpdGlvblRpbWVyIDw9IDApIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5jdXJyZW50Q2hhbGxlbmdlKCkudGFyZ2V0Q2VsbHM7XG4gICAgICAgIGlmICh0aGlzLmNoYXJnZWRDb3VudCA+IHRhcmdldCAmJiB0aGlzLnByZWNpc2lvblRpbWVyIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnRyaXBCcmVha2VyKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9O1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgZW5kUGFpbnRpbmcpO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cG91dHNpZGUnLCBlbmRQYWludGluZyk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZElucHV0KCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZDtcbiAgICBpZiAoIWtiKSByZXR1cm47XG5cbiAgICBrYi5vbigna2V5ZG93bicsIChldjogS2V5Ym9hcmRFdmVudCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInKSB7XG4gICAgICAgIGlmIChldi5jb2RlID09PSAnU3BhY2UnIHx8IGV2LmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0UnVuKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMucGF1c2VkIHx8IHRoaXMuYnJlYWtlclRyaXBwZWQgfHwgdGhpcy5sb2NrVHJhbnNpdGlvblRpbWVyID4gMCkgcmV0dXJuO1xuXG4gICAgICBzd2l0Y2ggKGV2LmNvZGUpIHtcbiAgICAgICAgY2FzZSAnQXJyb3dVcCc6XG4gICAgICAgIGNhc2UgJ0tleVcnOlxuICAgICAgICAgIHRoaXMuc2hvd0tleWJvYXJkQ3Vyc29yID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmN1cnNvclJvdyA9ICh0aGlzLmN1cnNvclJvdyArIEdSSURfRElNIC0gMSkgJSBHUklEX0RJTTtcbiAgICAgICAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBcnJvd0Rvd24nOlxuICAgICAgICBjYXNlICdLZXlTJzpcbiAgICAgICAgICB0aGlzLnNob3dLZXlib2FyZEN1cnNvciA9IHRydWU7XG4gICAgICAgICAgdGhpcy5jdXJzb3JSb3cgPSAodGhpcy5jdXJzb3JSb3cgKyAxKSAlIEdSSURfRElNO1xuICAgICAgICAgIHRoaXMucmVmcmVzaEdyaWRWaXN1YWxzKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ0Fycm93TGVmdCc6XG4gICAgICAgIGNhc2UgJ0tleUEnOlxuICAgICAgICAgIHRoaXMuc2hvd0tleWJvYXJkQ3Vyc29yID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmN1cnNvckNvbCA9ICh0aGlzLmN1cnNvckNvbCArIEdSSURfRElNIC0gMSkgJSBHUklEX0RJTTtcbiAgICAgICAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBcnJvd1JpZ2h0JzpcbiAgICAgICAgY2FzZSAnS2V5RCc6XG4gICAgICAgICAgdGhpcy5zaG93S2V5Ym9hcmRDdXJzb3IgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuY3Vyc29yQ29sID0gKHRoaXMuY3Vyc29yQ29sICsgMSkgJSBHUklEX0RJTTtcbiAgICAgICAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdLZXlGJzpcbiAgICAgICAgY2FzZSAnS2V5Wic6IHtcbiAgICAgICAgICB0aGlzLnNob3dLZXlib2FyZEN1cnNvciA9IHRydWU7XG4gICAgICAgICAgY29uc3QgaWR4ID0gdGhpcy5jdXJzb3JSb3cgKiBHUklEX0RJTSArIHRoaXMuY3Vyc29yQ29sO1xuICAgICAgICAgIHRoaXMuYXBwbHlDZWxsU3RhdGUoaWR4LCAhdGhpcy5jZWxsc1tpZHhdLCB0cnVlKTtcbiAgICAgICAgICB0aGlzLmNoZWNrSW1tZWRpYXRlT3ZlcmNoYXJnZSgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICB9XG4gICAgICAgIGNhc2UgJ0tleVInOiB7XG4gICAgICAgICAgdGhpcy5zaG93S2V5Ym9hcmRDdXJzb3IgPSB0cnVlO1xuICAgICAgICAgIGNvbnN0IGZ1bGwgPSB0aGlzLmNvdW50Um93TGl0KHRoaXMuY3Vyc29yUm93KSA9PT0gR1JJRF9ESU07XG4gICAgICAgICAgdGhpcy5hcHBseVJvd1N0YXRlKHRoaXMuY3Vyc29yUm93LCAhZnVsbCk7XG4gICAgICAgICAgdGhpcy5jaGVja0ltbWVkaWF0ZU92ZXJjaGFyZ2UoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBjYXNlICdEaWdpdDEnOlxuICAgICAgICAgIHRoaXMuYWN0aXZhdGVQcmVjaXNpb25PdmVycmlkZSgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdEaWdpdDInOlxuICAgICAgICAgIHRoaXMuYWN0aXZhdGVFbmVyZ3lNYWduZXQoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnQmFja3NwYWNlJzpcbiAgICAgICAgY2FzZSAnS2V5Qyc6XG4gICAgICAgICAgdGhpcy5jbGVhckFsbENlbGxzKHRydWUpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdTcGFjZSc6XG4gICAgICAgIGNhc2UgJ0VudGVyJzpcbiAgICAgICAgICB0aGlzLmVuZ2FnZUNvbmR1aXQoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcG9sbEdhbWVwYWQoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGxldCBwYWQ6IEdhbWVwYWQgfCBudWxsID0gbnVsbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHBhZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChwYWRzW2ldICYmIHBhZHNbaV0hLmNvbm5lY3RlZCkge1xuICAgICAgICBwYWQgPSBwYWRzW2ldO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSBwYWQuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gICAgY29uc3QganVzdFByZXNzZWQgPSAoaWR4OiBudW1iZXIpID0+IHByZXNzZWRbaWR4XSAmJiAhdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnNbaWR4XTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICBpZiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpIHtcbiAgICAgICAgdGhpcy5zdGFydFJ1bigpO1xuICAgICAgfVxuICAgICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMgPSBwcmVzc2VkO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBhdXNlZCB8fCB0aGlzLmJyZWFrZXJUcmlwcGVkIHx8IHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgIHRoaXMucHJldkdhbWVwYWRCdXR0b25zID0gcHJlc3NlZDtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ2FtZXBhZENvb2xkb3duIC0gZHQpO1xuICAgIGNvbnN0IGF4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgaWYgKHRoaXMuZ2FtZXBhZENvb2xkb3duIDw9IDApIHtcbiAgICAgIGxldCBtb3ZlZCA9IGZhbHNlO1xuICAgICAgaWYgKGF5IDwgLTAuNSB8fCBwcmVzc2VkWzEyXSkge1xuICAgICAgICB0aGlzLmN1cnNvclJvdyA9ICh0aGlzLmN1cnNvclJvdyArIEdSSURfRElNIC0gMSkgJSBHUklEX0RJTTtcbiAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgfSBlbHNlIGlmIChheSA+IDAuNSB8fCBwcmVzc2VkWzEzXSkge1xuICAgICAgICB0aGlzLmN1cnNvclJvdyA9ICh0aGlzLmN1cnNvclJvdyArIDEpICUgR1JJRF9ESU07XG4gICAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSBpZiAoYXggPCAtMC41IHx8IHByZXNzZWRbMTRdKSB7XG4gICAgICAgIHRoaXMuY3Vyc29yQ29sID0gKHRoaXMuY3Vyc29yQ29sICsgR1JJRF9ESU0gLSAxKSAlIEdSSURfRElNO1xuICAgICAgICBtb3ZlZCA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKGF4ID4gMC41IHx8IHByZXNzZWRbMTVdKSB7XG4gICAgICAgIHRoaXMuY3Vyc29yQ29sID0gKHRoaXMuY3Vyc29yQ29sICsgMSkgJSBHUklEX0RJTTtcbiAgICAgICAgbW92ZWQgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKG1vdmVkKSB7XG4gICAgICAgIHRoaXMuc2hvd0tleWJvYXJkQ3Vyc29yID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjE0O1xuICAgICAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChqdXN0UHJlc3NlZCgwKSkge1xuICAgICAgdGhpcy5zaG93S2V5Ym9hcmRDdXJzb3IgPSB0cnVlO1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5jdXJzb3JSb3cgKiBHUklEX0RJTSArIHRoaXMuY3Vyc29yQ29sO1xuICAgICAgdGhpcy5hcHBseUNlbGxTdGF0ZShpZHgsICF0aGlzLmNlbGxzW2lkeF0sIHRydWUpO1xuICAgICAgdGhpcy5jaGVja0ltbWVkaWF0ZU92ZXJjaGFyZ2UoKTtcbiAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDIpKSB7XG4gICAgICB0aGlzLmVuZ2FnZUNvbmR1aXQoKTtcbiAgICB9IGVsc2UgaWYgKGp1c3RQcmVzc2VkKDEpKSB7XG4gICAgICBjb25zdCBmdWxsID0gdGhpcy5jb3VudFJvd0xpdCh0aGlzLmN1cnNvclJvdykgPT09IEdSSURfRElNO1xuICAgICAgdGhpcy5hcHBseVJvd1N0YXRlKHRoaXMuY3Vyc29yUm93LCAhZnVsbCk7XG4gICAgICB0aGlzLmNoZWNrSW1tZWRpYXRlT3ZlcmNoYXJnZSgpO1xuICAgIH0gZWxzZSBpZiAoanVzdFByZXNzZWQoNCkpIHtcbiAgICAgIHRoaXMuYWN0aXZhdGVQcmVjaXNpb25PdmVycmlkZSgpO1xuICAgIH0gZWxzZSBpZiAoanVzdFByZXNzZWQoNSkpIHtcbiAgICAgIHRoaXMuYWN0aXZhdGVFbmVyZ3lNYWduZXQoKTtcbiAgICB9XG5cbiAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucyA9IHByZXNzZWQ7XG4gIH1cblxuICBwcml2YXRlIGlzSW5zaWRlR3JpZCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICB4ID49IHRoaXMuZ3JpZExlZnQgJiZcbiAgICAgIHggPCB0aGlzLmdyaWRMZWZ0ICsgdGhpcy5ncmlkU2l6ZSAmJlxuICAgICAgeSA+PSB0aGlzLmdyaWRUb3AgJiZcbiAgICAgIHkgPCB0aGlzLmdyaWRUb3AgKyB0aGlzLmdyaWRTaXplXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgaXNJbnNpZGVSb3dTdHJpcCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIHJldHVybiAoXG4gICAgICB4ID49IHRoaXMucm93U3RyaXBMZWZ0ICYmXG4gICAgICB4IDw9IHRoaXMucm93U3RyaXBMZWZ0ICsgdGhpcy5yb3dTdHJpcFcgJiZcbiAgICAgIHkgPj0gdGhpcy5ncmlkVG9wICYmXG4gICAgICB5IDwgdGhpcy5ncmlkVG9wICsgdGhpcy5ncmlkU2l6ZVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHBvaW50VG9DZWxsKHg6IG51bWJlciwgeTogbnVtYmVyKTogeyByb3c6IG51bWJlcjsgY29sOiBudW1iZXIgfSB8IG51bGwge1xuICAgIGNvbnN0IGNvbCA9IE1hdGguZmxvb3IoKHggLSB0aGlzLmdyaWRMZWZ0KSAvIHRoaXMuY2VsbFBpdGNoKTtcbiAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKCh5IC0gdGhpcy5ncmlkVG9wKSAvIHRoaXMuY2VsbFBpdGNoKTtcbiAgICBpZiAocm93IDwgMCB8fCByb3cgPj0gR1JJRF9ESU0gfHwgY29sIDwgMCB8fCBjb2wgPj0gR1JJRF9ESU0pIHJldHVybiBudWxsO1xuICAgIHJldHVybiB7IHJvdywgY29sIH07XG4gIH1cblxuICBwcml2YXRlIGNvdW50Um93TGl0KHJvdzogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBsZXQgY291bnQgPSAwO1xuICAgIGNvbnN0IGJhc2UgPSByb3cgKiBHUklEX0RJTTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfRElNOyBjKyspIHtcbiAgICAgIGlmICh0aGlzLmNlbGxzW2Jhc2UgKyBjXSkgY291bnQrKztcbiAgICB9XG4gICAgcmV0dXJuIGNvdW50O1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUNlbGxTdGF0ZShpZHg6IG51bWJlciwgb246IGJvb2xlYW4sIHdpdGhTZng6IGJvb2xlYW4pOiBib29sZWFuIHtcbiAgICBpZiAoaWR4IDwgMCB8fCBpZHggPj0gVE9UQUxfQ0VMTFMpIHJldHVybiBmYWxzZTtcbiAgICBpZiAodGhpcy5jZWxsc1tpZHhdID09PSBvbikgcmV0dXJuIGZhbHNlO1xuXG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5jdXJyZW50Q2hhbGxlbmdlKCkudGFyZ2V0Q2VsbHM7XG4gICAgLy8gUHJlY2lzaW9uIE92ZXJyaWRlIGNsYW1wcyBjaGFyZ2luZyBzbyB0aGUgcGxheWVyIGNhbiBuZXZlciBhY2NpZGVudGFsbHkgb3ZlcmNoYXJnZVxuICAgIGlmIChvbiAmJiB0aGlzLnByZWNpc2lvblRpbWVyID4gMCAmJiB0aGlzLmNoYXJnZWRDb3VudCA+PSB0YXJnZXQpIHtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICB0aGlzLmNlbGxzW2lkeF0gPSBvbjtcbiAgICB0aGlzLmNoYXJnZWRDb3VudCArPSBvbiA/IDEgOiAtMTtcblxuICAgIC8vIENyaXNwIHBvcCBhbmltYXRpb24gb24gdGhlIHRvZ2dsZWQgY2VsbFxuICAgIGNvbnN0IHNwciA9IHRoaXMuY2VsbFNwcml0ZXNbaWR4XTtcbiAgICBjb25zdCBiYXNlU2NhbGUgPSB0aGlzLmNlbGxWaXN1YWxTaXplIC8gQ0VMTF9CT0RZX1BYO1xuICAgIHRoaXMudHdlZW5zLmtpbGxUd2VlbnNPZihzcHIpO1xuICAgIHNwci5zZXRTY2FsZShiYXNlU2NhbGUgKiAob24gPyAxLjEyIDogMC45MikpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBzcHIsXG4gICAgICBzY2FsZTogYmFzZVNjYWxlLFxuICAgICAgZHVyYXRpb246IDExMCxcbiAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgaWYgKHdpdGhTZngpIHtcbiAgICAgIHZhdWx0QXVkaW8ucGxheUNlbGxUb2dnbGUob24sIHRoaXMuY2hhcmdlZENvdW50KTtcbiAgICAgIGlmIChvbiAmJiB0aGlzLmlzQ29hcnNlUG9pbnRlcikge1xuICAgICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlVGVsZW1ldHJ5VUkoKTtcbiAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseVJvd1N0YXRlKHJvdzogbnVtYmVyLCBvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGJhc2UgPSByb3cgKiBHUklEX0RJTTtcbiAgICBsZXQgY2hhbmdlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY3VycmVudENoYWxsZW5nZSgpLnRhcmdldENlbGxzO1xuXG4gICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX0RJTTsgYysrKSB7XG4gICAgICBjb25zdCBpZHggPSBiYXNlICsgYztcbiAgICAgIGlmICh0aGlzLmNlbGxzW2lkeF0gPT09IG9uKSBjb250aW51ZTtcbiAgICAgIGlmIChvbiAmJiB0aGlzLnByZWNpc2lvblRpbWVyID4gMCAmJiB0aGlzLmNoYXJnZWRDb3VudCA+PSB0YXJnZXQpIGJyZWFrO1xuICAgICAgdGhpcy5jZWxsc1tpZHhdID0gb247XG4gICAgICB0aGlzLmNoYXJnZWRDb3VudCArPSBvbiA/IDEgOiAtMTtcbiAgICAgIGNoYW5nZWQgPSB0cnVlO1xuXG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmNlbGxTcHJpdGVzW2lkeF07XG4gICAgICBjb25zdCBiYXNlU2NhbGUgPSB0aGlzLmNlbGxWaXN1YWxTaXplIC8gQ0VMTF9CT0RZX1BYO1xuICAgICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHNwcik7XG4gICAgICBzcHIuc2V0U2NhbGUoYmFzZVNjYWxlICogKG9uID8gMS4xMiA6IDAuOTIpKTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHNwcixcbiAgICAgICAgc2NhbGU6IGJhc2VTY2FsZSxcbiAgICAgICAgZHVyYXRpb246IDEzMCxcbiAgICAgICAgZGVsYXk6IGMgKiAxMixcbiAgICAgICAgZWFzZTogJ1F1YWQuZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBpZiAoY2hhbmdlZCkge1xuICAgICAgdmF1bHRBdWRpby5wbGF5Um93RmlsbChvbik7XG4gICAgICBpZiAodGhpcy5pc0NvYXJzZVBvaW50ZXIpIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgdGhpcy51cGRhdGVUZWxlbWV0cnlVSSgpO1xuICAgICAgdGhpcy5yZWZyZXNoR3JpZFZpc3VhbHMoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFwcGx5QnVsa0RlbHRhKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmJyZWFrZXJUcmlwcGVkIHx8IHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmN1cnJlbnRDaGFsbGVuZ2UoKS50YXJnZXRDZWxscztcbiAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5hYnMoZGVsdGEpO1xuICAgIGxldCBjaGFuZ2VkID0gMDtcblxuICAgIGlmIChkZWx0YSA+IDApIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgVE9UQUxfQ0VMTFMgJiYgcmVtYWluaW5nID4gMDsgaSsrKSB7XG4gICAgICAgIGlmICghdGhpcy5jZWxsc1tpXSkge1xuICAgICAgICAgIGlmICh0aGlzLnByZWNpc2lvblRpbWVyID4gMCAmJiB0aGlzLmNoYXJnZWRDb3VudCA+PSB0YXJnZXQpIGJyZWFrO1xuICAgICAgICAgIHRoaXMuY2VsbHNbaV0gPSB0cnVlO1xuICAgICAgICAgIHRoaXMuY2hhcmdlZENvdW50Kys7XG4gICAgICAgICAgcmVtYWluaW5nLS07XG4gICAgICAgICAgY2hhbmdlZCsrO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGZvciAobGV0IGkgPSBUT1RBTF9DRUxMUyAtIDE7IGkgPj0gMCAmJiByZW1haW5pbmcgPiAwOyBpLS0pIHtcbiAgICAgICAgaWYgKHRoaXMuY2VsbHNbaV0pIHtcbiAgICAgICAgICB0aGlzLmNlbGxzW2ldID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5jaGFyZ2VkQ291bnQtLTtcbiAgICAgICAgICByZW1haW5pbmctLTtcbiAgICAgICAgICBjaGFuZ2VkKys7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2hhbmdlZCA+IDApIHtcbiAgICAgIHZhdWx0QXVkaW8ucGxheVJvd0ZpbGwoZGVsdGEgPiAwKTtcbiAgICAgIHRoaXMudXBkYXRlVGVsZW1ldHJ5VUkoKTtcbiAgICAgIHRoaXMucmVmcmVzaEdyaWRWaXN1YWxzKCk7XG4gICAgICB0aGlzLmNoZWNrSW1tZWRpYXRlT3ZlcmNoYXJnZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJBbGxDZWxscyh3aXRoU2Z4OiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5wYXVzZWQgfHwgdGhpcy5icmVha2VyVHJpcHBlZCB8fCB0aGlzLmxvY2tUcmFuc2l0aW9uVGltZXIgPiAwKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICh0aGlzLmNoYXJnZWRDb3VudCA9PT0gMCkgcmV0dXJuO1xuICAgIHRoaXMuY2VsbHMuZmlsbChmYWxzZSk7XG4gICAgdGhpcy5jaGFyZ2VkQ291bnQgPSAwO1xuICAgIGlmICh3aXRoU2Z4KSB2YXVsdEF1ZGlvLnBsYXlSb3dGaWxsKGZhbHNlKTtcbiAgICB0aGlzLnVwZGF0ZVRlbGVtZXRyeVVJKCk7XG4gICAgdGhpcy5yZWZyZXNoR3JpZFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tJbW1lZGlhdGVPdmVyY2hhcmdlKCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY3VycmVudENoYWxsZW5nZSgpLnRhcmdldENlbGxzO1xuICAgIGlmICh0aGlzLmNoYXJnZWRDb3VudCA+IHRhcmdldCAmJiB0aGlzLnByZWNpc2lvblRpbWVyIDw9IDAgJiYgIXRoaXMuYnJlYWtlclRyaXBwZWQpIHtcbiAgICAgIHRoaXMudHJpcEJyZWFrZXIoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGFjdGl2YXRlUHJlY2lzaW9uT3ZlcnJpZGUoKTogdm9pZCB7XG4gICAgaWYgKFxuICAgICAgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fFxuICAgICAgdGhpcy5wYXVzZWQgfHxcbiAgICAgIHRoaXMuYnJlYWtlclRyaXBwZWQgfHxcbiAgICAgIHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDAgfHxcbiAgICAgIHRoaXMucHJlY2lzaW9uQ2hhcmdlcyA8PSAwXG4gICAgKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMucHJlY2lzaW9uQ2hhcmdlcy0tO1xuICAgIHRoaXMucHJlY2lzaW9uVGltZXIgPSBQUkVDSVNJT05fRFVSQVRJT05fU0VDO1xuICAgIHZhdWx0QXVkaW8ucGxheUJvb3N0ZXIoKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrKFxuICAgICAgYE9WRVJSSURFIEFDVElWRTogJHt0aGlzLmN1cnJlbnRDaGFsbGVuZ2UoKS5oaW50LnRvVXBwZXJDYXNlKCl9YCxcbiAgICAgICcjMzhCREY4JyxcbiAgICAgIFBSRUNJU0lPTl9EVVJBVElPTl9TRUNcbiAgICApO1xuICAgIHRoaXMuZW1pdEdyaWRTcGFya3MoMHgwMGU1ZmYsIDE0KTtcbiAgICB0aGlzLnVwZGF0ZUNoYWxsZW5nZVVJKCk7XG4gICAgdGhpcy5yZWZyZXNoR3JpZFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYWN0aXZhdGVFbmVyZ3lNYWduZXQoKTogdm9pZCB7XG4gICAgaWYgKFxuICAgICAgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fFxuICAgICAgdGhpcy5wYXVzZWQgfHxcbiAgICAgIHRoaXMuYnJlYWtlclRyaXBwZWQgfHxcbiAgICAgIHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDAgfHxcbiAgICAgIHRoaXMubWFnbmV0Q2hhcmdlcyA8PSAwXG4gICAgKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgdGFyZ2V0ID0gdGhpcy5jdXJyZW50Q2hhbGxlbmdlKCkudGFyZ2V0Q2VsbHM7XG4gICAgY29uc3QgZGlmZiA9IHRhcmdldCAtIHRoaXMuY2hhcmdlZENvdW50O1xuICAgIGlmIChkaWZmID09PSAwKSB7XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKCdCQU5LIEFMUkVBRFkgQVQgRVhBQ1QgVEFSR0VUIFx1MjAxNCBFTkdBR0UgQ09ORFVJVCEnLCAnIzAwRTY3NicsIDIuMCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5tYWduZXRDaGFyZ2VzLS07XG4gICAgdmF1bHRBdWRpby5wbGF5Qm9vc3RlcigpO1xuXG4gICAgaWYgKGRpZmYgPiAwKSB7XG4gICAgICBjb25zdCBwdWxsID0gZGlmZiA+PSAxMCA/IDEwIDogZGlmZiA+PSA1ID8gNSA6IGRpZmY7XG4gICAgICBsZXQgYWRkZWQgPSAwO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBUT1RBTF9DRUxMUyAmJiBhZGRlZCA8IHB1bGw7IGkrKykge1xuICAgICAgICBpZiAoIXRoaXMuY2VsbHNbaV0pIHtcbiAgICAgICAgICB0aGlzLmNlbGxzW2ldID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNoYXJnZWRDb3VudCsrO1xuICAgICAgICAgIGFkZGVkKys7XG4gICAgICAgICAgY29uc3Qgc3ByID0gdGhpcy5jZWxsU3ByaXRlc1tpXTtcbiAgICAgICAgICB0aGlzLmVtaXRTcGFya0F0KHNwci54LCBzcHIueSwgMHgwMGU2NzYsIDMpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKGBFTkVSR1kgTUFHTkVUIFBVTExFRCArJHthZGRlZH0gQ0VMTFMgVE9XQVJEIFRBUkdFVGAsICcjMDBFNjc2JywgMi4yKTtcbiAgICB9IGVsc2Uge1xuICAgICAgbGV0IGRyYWluZWQgPSAwO1xuICAgICAgY29uc3QgdG9EcmFpbiA9IE1hdGguYWJzKGRpZmYpO1xuICAgICAgZm9yIChsZXQgaSA9IFRPVEFMX0NFTExTIC0gMTsgaSA+PSAwICYmIGRyYWluZWQgPCB0b0RyYWluOyBpLS0pIHtcbiAgICAgICAgaWYgKHRoaXMuY2VsbHNbaV0pIHtcbiAgICAgICAgICB0aGlzLmNlbGxzW2ldID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5jaGFyZ2VkQ291bnQtLTtcbiAgICAgICAgICBkcmFpbmVkKys7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soYEVORVJHWSBNQUdORVQgQkxFRCBPRkYgJHtkcmFpbmVkfSBFWENFU1MgQ0VMTFNgLCAnIzAwRTY3NicsIDIuMik7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVDaGFsbGVuZ2VVSSgpO1xuICAgIHRoaXMucmVmcmVzaEdyaWRWaXN1YWxzKCk7XG4gIH1cblxuICBwdWJsaWMgZW5nYWdlQ29uZHVpdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBhdXNlZCB8fCB0aGlzLmJyZWFrZXJUcmlwcGVkIHx8IHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdmF1bHRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3QgY2ggPSB0aGlzLmN1cnJlbnRDaGFsbGVuZ2UoKTtcbiAgICBpZiAodGhpcy5jaGFyZ2VkQ291bnQgPT09IGNoLnRhcmdldENlbGxzKSB7XG4gICAgICAvLyBFeGFjdCBsb2NrLWluIVxuICAgICAgdGhpcy5zdHJlYWsrKztcbiAgICAgIHRoaXMuYmVzdFJ1blN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFJ1blN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgY29uc3QgcHRzID0gMTAwICsgTWF0aC5taW4oNSwgdGhpcy5zdHJlYWsgLSAxKSAqIDI1ICsgKGNoLnNlY3RvciAtIDEpICogMjU7XG4gICAgICB0aGlzLnNjb3JlICs9IHB0cztcblxuICAgICAgLy8gUmVwbGVuaXNoIDEgYm9vc3RlciBldmVyeSAzIGNvbmR1aXRzIGNsZWFyZWRcbiAgICAgIGlmICgodGhpcy5jb25kdWl0SW5kZXggKyAxKSAlIDMgPT09IDApIHtcbiAgICAgICAgdGhpcy5wcmVjaXNpb25DaGFyZ2VzID0gTWF0aC5taW4oNSwgdGhpcy5wcmVjaXNpb25DaGFyZ2VzICsgMSk7XG4gICAgICAgIHRoaXMubWFnbmV0Q2hhcmdlcyA9IE1hdGgubWluKDUsIHRoaXMubWFnbmV0Q2hhcmdlcyArIDEpO1xuICAgICAgfVxuXG4gICAgICB2YXVsdEF1ZGlvLnBsYXlDb25kdWl0TG9jaygpO1xuICAgICAgdGhpcy5lbWl0R3JpZFNwYXJrcygweDAwZTY3NiwgMjgpO1xuICAgICAgdGhpcy5zZXRGZWVkYmFjayhgQ09ORFVJVCAke1N0cmluZyhjaC5pZCkucGFkU3RhcnQoMiwgJzAnKX0gTE9DS0VEISArJHtwdHN9IFBUU2AsICcjMDBFNjc2JywgMS40KTtcbiAgICAgIHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA9IDAuODU7XG4gICAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgICB0aGlzLnVwZGF0ZUNoYWxsZW5nZVVJKCk7XG4gICAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNoYXJnZWRDb3VudCA8IGNoLnRhcmdldENlbGxzKSB7XG4gICAgICB2YXVsdEF1ZGlvLnBsYXlVbmRlcmNoYXJnZSgpO1xuICAgICAgdGhpcy5zZXRGZWVkYmFjaygnVU5ERVJDSEFSR0VEIFx1MjAxNCBDT05EVUlUIFJFTUFJTlMgREFSSycsICcjRkJCRjI0JywgMi40KTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDkwLCAwLjAwMjUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE92ZXJjaGFyZ2VkIVxuICAgIHRoaXMudHJpcEJyZWFrZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgdHJpcEJyZWFrZXIoKTogdm9pZCB7XG4gICAgdGhpcy5icmVha2VyVHJpcHBlZCA9IHRydWU7XG4gICAgdGhpcy5mdXNlQ29vbGRvd24gPSBGVVNFX0NPT0xET1dOX1NFQztcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5pc1BhaW50aW5nR3JpZCA9IGZhbHNlO1xuICAgIHRoaXMuaXNQYWludGluZ1Jvd3MgPSBmYWxzZTtcblxuICAgIHZhdWx0QXVkaW8ucGxheUJyZWFrZXJUcmlwKCk7XG4gICAgaWYgKHRoaXMuaXNDb2Fyc2VQb2ludGVyKSBuYXZpZ2F0b3IudmlicmF0ZT8uKFszNSwgMjUsIDM1XSk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNyk7XG4gICAgdGhpcy5lbWl0R3JpZFNwYXJrcygweGZmM2Q1NywgMjYpO1xuICAgIHRoaXMuc2V0RmVlZGJhY2soJ09WRVJDSEFSR0UhIEJSRUFLRVIgVFJJUFBFRCBcdTIwMTQgRlVTRSBSRVNFVFRJTkcnLCAnI0ZGNTI1MicsIEZVU0VfQ09PTERPV05fU0VDKTtcbiAgICB0aGlzLnVwZGF0ZUNoYWxsZW5nZVVJKCk7XG4gICAgdGhpcy5yZWZyZXNoR3JpZFZpc3VhbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVGdXNlUmVzZXQoKTogdm9pZCB7XG4gICAgdGhpcy5icmVha2VyVHJpcHBlZCA9IGZhbHNlO1xuICAgIHRoaXMuZnVzZUNvb2xkb3duID0gMDtcblxuICAgIC8vIEJsZWVkIG9mZiB0aGUgbGFzdCAxMCBsaXQgY2VsbHMgc28gcGxheWVyIHJlY292ZXJzIHNhZmVseSB3aXRob3V0IHJldmVhbGluZyBleGFjdCBhbnN3ZXJcbiAgICBsZXQgYmxlZCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IFRPVEFMX0NFTExTIC0gMTsgaSA+PSAwICYmIGJsZWQgPCAxMDsgaS0tKSB7XG4gICAgICBpZiAodGhpcy5jZWxsc1tpXSkge1xuICAgICAgICB0aGlzLmNlbGxzW2ldID0gZmFsc2U7XG4gICAgICAgIHRoaXMuY2hhcmdlZENvdW50LS07XG4gICAgICAgIGJsZWQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB2YXVsdEF1ZGlvLnBsYXlGdXNlUmVzZXQoKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrKCdGVVNFIFJFU0VUIENPTVBMRVRFIFx1MjAxNCBFWENFU1MgQkxFRCBPRkYnLCAnIzZDRTVCMScsIDIuMik7XG4gICAgdGhpcy51cGRhdGVDaGFsbGVuZ2VVSSgpO1xuICAgIHRoaXMucmVmcmVzaEdyaWRWaXN1YWxzKCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VDb25kdWl0KCk6IHZvaWQge1xuICAgIHRoaXMuY29uZHVpdEluZGV4Kys7XG4gICAgdGhpcy5wcmVjaXNpb25UaW1lciA9IDA7XG4gICAgdGhpcy5jZWxscy5maWxsKGZhbHNlKTtcbiAgICB0aGlzLmNoYXJnZWRDb3VudCA9IDA7XG5cbiAgICBpZiAodGhpcy5jb25kdWl0SW5kZXggPj0gQ09ORFVJVF9DSEFMTEVOR0VTLmxlbmd0aCkge1xuICAgICAgdGhpcy5maW5pc2hWYXVsdFJ1bigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICBgQ09ORFVJVCAke1N0cmluZyh0aGlzLmNvbmR1aXRJbmRleCArIDEpLnBhZFN0YXJ0KDIsICcwJyl9IE9OTElORSBcdTIwMTQgQ0FMSUJSQVRFIENIQVJHRWAsXG4gICAgICAnIzhGQTRCOCcsXG4gICAgICAyLjVcbiAgICApO1xuICAgIHRoaXMudXBkYXRlQ2hhbGxlbmdlVUkoKTtcbiAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hWYXVsdFJ1bigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy52aWN0b3J5ID0gdHJ1ZTtcbiAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgdmF1bHRBdWRpby5wbGF5VmljdG9yeSgpO1xuICAgIHRoaXMuZW1pdEdyaWRTcGFya3MoMHgwMGU2NzYsIDQwKTtcblxuICAgIHRoaXMuZW5kVGl0bGVUZXh0LnNldFRleHQoJ1ZBVUxUIEZVTExZIEVORVJHSVpFRCcpO1xuICAgIHRoaXMuZW5kU3RhdHNUZXh0LnNldFRleHQoXG4gICAgICBgQ09ORFVJVFMgVU5MT0NLRUQ6ICR7Q09ORFVJVF9DSEFMTEVOR0VTLmxlbmd0aH0gLyAke0NPTkRVSVRfQ0hBTExFTkdFUy5sZW5ndGh9XFxuYCArXG4gICAgICAgIGBGSU5BTCBTQ09SRTogJHt0aGlzLnNjb3JlfVxcbmAgK1xuICAgICAgICBgSElHSCBTQ09SRTogJHt0aGlzLnJlY29yZHMuaGlnaFNjb3JlfVxcbmAgK1xuICAgICAgICBgQkVTVCBTVFJFQUs6ICR7dGhpcy5iZXN0UnVuU3RyZWFrfWBcbiAgICApO1xuXG4gICAgdGhpcy5lbmRDb250YWluZXIuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB0aGlzLnNldEJ1dHRvblZpc2libGUodGhpcy5yZXN0YXJ0QnRuLCB0cnVlKTtcbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RSZWNvcmRzKCk6IHZvaWQge1xuICAgIGNvbnN0IHVwZGF0ZWQ6IFNhdmVEYXRhID0ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnJlY29yZHMuYmVzdFN0cmVhaywgdGhpcy5iZXN0UnVuU3RyZWFrKSxcbiAgICAgIGNvbmR1aXRzQ2xlYXJlZDogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmNvbmR1aXRzQ2xlYXJlZCwgdGhpcy5jb25kdWl0SW5kZXgpLFxuICAgIH07XG4gICAgdGhpcy5yZWNvcmRzID0gdXBkYXRlZDtcbiAgICBzYXZlUmVjb3Jkcyh1cGRhdGVkKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBwcml2YXRlIHNldEZlZWRiYWNrKG1zZzogc3RyaW5nLCBjb2xvcjogc3RyaW5nLCBkdXJhdGlvbiA9IDIuNSk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gbXNnO1xuICAgIHRoaXMuZmVlZGJhY2tDb2xvciA9IGNvbG9yO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IGR1cmF0aW9uO1xuICAgIGlmICh0aGlzLnN0YXR1c0Jhbm5lclRleHQpIHtcbiAgICAgIHRoaXMuc3RhdHVzQmFubmVyVGV4dC5zZXRUZXh0KG1zZykuc2V0Q29sb3IoY29sb3IpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZW1pdFNwYXJrQXQoeDogbnVtYmVyLCB5OiBudW1iZXIsIHRpbnQ6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzLnNldFBhcnRpY2xlVGludCh0aW50KTtcbiAgICB0aGlzLnBhcnRpY2xlcy5lbWl0UGFydGljbGVBdCh4LCB5LCBjb3VudCk7XG4gIH1cblxuICBwcml2YXRlIGVtaXRHcmlkU3BhcmtzKHRpbnQ6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucGFydGljbGVzLnNldFBhcnRpY2xlVGludCh0aW50KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHJ4ID0gdGhpcy5ncmlkTGVmdCArIE1hdGgucmFuZG9tKCkgKiB0aGlzLmdyaWRTaXplO1xuICAgICAgY29uc3QgcnkgPSB0aGlzLmdyaWRUb3AgKyBNYXRoLnJhbmRvbSgpICogdGhpcy5ncmlkU2l6ZTtcbiAgICAgIHRoaXMucGFydGljbGVzLmVtaXRQYXJ0aWNsZUF0KHJ4LCByeSwgMSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWF4KDAsIHNlY29uZHMpO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwcml2YXRlIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMuYW1iaWVudFRpbWUgKz0gZHQ7XG4gICAgICB0aGlzLnJlbmRlckFtYmllbnRUaXRsZVdhdmUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmICh0aGlzLmxvY2tUcmFuc2l0aW9uVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmxvY2tUcmFuc2l0aW9uVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmxvY2tUcmFuc2l0aW9uVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5sb2NrVHJhbnNpdGlvblRpbWVyID09PSAwKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZUNvbmR1aXQoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5icmVha2VyVHJpcHBlZCkge1xuICAgICAgdGhpcy5mdXNlQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLmZ1c2VDb29sZG93biAtIGR0KTtcbiAgICAgIHRoaXMuZHJhd0Z1c2VDb29sZG93bkJhcigpO1xuICAgICAgdGhpcy5mdXNlQnRuLnN1YkxhYmVsPy5zZXRUZXh0KGAke3RoaXMuZnVzZUNvb2xkb3duLnRvRml4ZWQoMSl9c2ApO1xuICAgICAgaWYgKHRoaXMuZnVzZUNvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5jb21wbGV0ZUZ1c2VSZXNldCgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnByZWNpc2lvblRpbWVyID4gMCkge1xuICAgICAgdGhpcy5wcmVjaXNpb25UaW1lciA9IE1hdGgubWF4KDAsIHRoaXMucHJlY2lzaW9uVGltZXIgLSBkdCk7XG4gICAgICB0aGlzLnByZWNpc2lvbkJ0bi5zdWJMYWJlbD8uc2V0VGV4dChgJHtNYXRoLmNlaWwodGhpcy5wcmVjaXNpb25UaW1lcil9c2ApO1xuICAgICAgaWYgKHRoaXMucHJlY2lzaW9uVGltZXIgPT09IDApIHtcbiAgICAgICAgdGhpcy51cGRhdGVDaGFsbGVuZ2VVSSgpO1xuICAgICAgICB0aGlzLnJlZnJlc2hHcmlkVmlzdWFscygpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLmZlZWRiYWNrVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZlZWRiYWNrVGltZXIgLSBkdCk7XG4gICAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID09PSAwICYmICF0aGlzLmJyZWFrZXJUcmlwcGVkKSB7XG4gICAgICAgIHRoaXMuc2V0RmVlZGJhY2soJ0RJQUwgRVhBQ1QgVEFSR0VUIENIQVJHRSAmIEVOR0FHRSBDT05EVUlUJywgJyM4RkE0QjgnLCAwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckFtYmllbnRUaXRsZVdhdmUoKTogdm9pZCB7XG4gICAgY29uc3Qgd2F2ZSA9IHRoaXMuYW1iaWVudFRpbWUgKiAyLjI7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX0RJTTsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfRElNOyBjKyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gciAqIEdSSURfRElNICsgYztcbiAgICAgICAgY29uc3QgdiA9IE1hdGguc2luKHdhdmUgLSAociArIGMpICogMC40NSk7XG4gICAgICAgIHRoaXMuY2VsbFNwcml0ZXNbaWR4XS5zZXRGcmFtZSh2ID4gMC4zNSA/IDEgOiAwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNoYWxsZW5nZVVJKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gdGhpcy5jdXJyZW50Q2hhbGxlbmdlKCk7XG4gICAgdGhpcy5odWRDb25kdWl0VGV4dC5zZXRUZXh0KFxuICAgICAgYENPTkRVSVQgJHtTdHJpbmcoY2guaWQpLnBhZFN0YXJ0KDIsICcwJyl9IC8gJHtDT05EVUlUX0NIQUxMRU5HRVMubGVuZ3RofWBcbiAgICApO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFRleHQoYFNDT1JFICR7dGhpcy5zY29yZX1gKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHQuc2V0VGV4dChgU1RSRUFLICR7dGhpcy5zdHJlYWt9YCk7XG5cbiAgICB0aGlzLnNlY3RvclRleHQuc2V0VGV4dChjaC5zZWN0b3JOYW1lKTtcbiAgICB0aGlzLnRhcmdldFByb21wdFRleHQuc2V0VGV4dChjaC5wcm9tcHQpO1xuICAgIHRoaXMudGFyZ2V0U3ViVGV4dC5zZXRUZXh0KGNoLnN1YkxhYmVsKTtcblxuICAgIC8vIEJvb3N0ZXIgbGFiZWxzICYgZW5hYmxlZCBzdGF0ZXNcbiAgICBjb25zdCBjb250cm9sc0FjdGl2ZSA9ICF0aGlzLmJyZWFrZXJUcmlwcGVkICYmIHRoaXMubG9ja1RyYW5zaXRpb25UaW1lciA8PSAwO1xuICAgIHRoaXMucHJlY2lzaW9uQnRuLmVuYWJsZWQgPSBjb250cm9sc0FjdGl2ZSAmJiB0aGlzLnByZWNpc2lvbkNoYXJnZXMgPiAwO1xuICAgIHRoaXMucHJlY2lzaW9uQnRuLnN1YkxhYmVsPy5zZXRUZXh0KFxuICAgICAgdGhpcy5wcmVjaXNpb25UaW1lciA+IDAgPyBgJHtNYXRoLmNlaWwodGhpcy5wcmVjaXNpb25UaW1lcil9c2AgOiBgeCR7dGhpcy5wcmVjaXNpb25DaGFyZ2VzfWBcbiAgICApO1xuICAgIHRoaXMuZHJhd0J1dHRvbih0aGlzLnByZWNpc2lvbkJ0biwgZmFsc2UpO1xuXG4gICAgdGhpcy5tYWduZXRCdG4uZW5hYmxlZCA9IGNvbnRyb2xzQWN0aXZlICYmIHRoaXMubWFnbmV0Q2hhcmdlcyA+IDA7XG4gICAgdGhpcy5tYWduZXRCdG4uc3ViTGFiZWw/LnNldFRleHQoYHgke3RoaXMubWFnbmV0Q2hhcmdlc31gKTtcbiAgICB0aGlzLmRyYXdCdXR0b24odGhpcy5tYWduZXRCdG4sIGZhbHNlKTtcblxuICAgIHRoaXMuZnVzZUJ0bi5hY2NlbnRDb2xvciA9IHRoaXMuYnJlYWtlclRyaXBwZWQgPyAweGZmM2Q1NyA6IDB4MTBiOTgxO1xuICAgIHRoaXMuZnVzZUJ0bi5zdWJMYWJlbD8uc2V0VGV4dChcbiAgICAgIHRoaXMuYnJlYWtlclRyaXBwZWQgPyBgJHt0aGlzLmZ1c2VDb29sZG93bi50b0ZpeGVkKDEpfXNgIDogJ1JFQURZJ1xuICAgICk7XG4gICAgdGhpcy5mdXNlQnRuLnN1YkxhYmVsPy5zZXRDb2xvcih0aGlzLmJyZWFrZXJUcmlwcGVkID8gJyNGRjcwNDMnIDogJyM2Q0U1QjEnKTtcbiAgICB0aGlzLmRyYXdCdXR0b24odGhpcy5mdXNlQnRuLCBmYWxzZSk7XG5cbiAgICB0aGlzLmVuZ2FnZUJ0bi5lbmFibGVkID0gY29udHJvbHNBY3RpdmU7XG4gICAgdGhpcy5lbmdhZ2VCdG4uYWNjZW50Q29sb3IgPSB0aGlzLmJyZWFrZXJUcmlwcGVkID8gMHhmZjNkNTcgOiAweDAwZTY3NjtcbiAgICB0aGlzLmVuZ2FnZUJ0bi5sYWJlbC5zZXRUZXh0KHRoaXMuYnJlYWtlclRyaXBwZWQgPyAnQlJFQUtFUiBUUklQUEVEJyA6ICdFTkdBR0UgQ09ORFVJVCcpO1xuICAgIHRoaXMuZHJhd0J1dHRvbih0aGlzLmVuZ2FnZUJ0biwgZmFsc2UpO1xuXG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYnVsa0J1dHRvbnMpIHtcbiAgICAgIGIuZW5hYmxlZCA9IGNvbnRyb2xzQWN0aXZlO1xuICAgICAgdGhpcy5kcmF3QnV0dG9uKGIsIGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZVRlbGVtZXRyeVVJKCk7XG4gICAgdGhpcy5kcmF3RnVzZUNvb2xkb3duQmFyKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVRlbGVtZXRyeVVJKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gdGhpcy5jdXJyZW50Q2hhbGxlbmdlKCk7XG4gICAgdGhpcy50ZWxlbWV0cnlDZWxsc1RleHQuc2V0VGV4dChgQUNUSVZFOiAke3RoaXMuY2hhcmdlZENvdW50fSAvIDEwMCBDRUxMU2ApO1xuICAgIGlmIChjaC5tb2RlID09PSAncGVyY2VudF9vZl9udW1iZXInKSB7XG4gICAgICB0aGlzLnRlbGVtZXRyeVVuaXRUZXh0LnNldFRleHQoYENPTkRVSVQgT1VUUFVUOiAke3RoaXMuY2hhcmdlZENvdW50fSBrV2hgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZGVjID0gKHRoaXMuY2hhcmdlZENvdW50IC8gMTAwKS50b0ZpeGVkKDIpO1xuICAgICAgdGhpcy50ZWxlbWV0cnlVbml0VGV4dC5zZXRUZXh0KGBCQU5LIENIQVJHRTogJHt0aGlzLmNoYXJnZWRDb3VudH0lICBcdTAwQjcgICR7ZGVjfWApO1xuICAgIH1cbiAgICB0aGlzLmRyYXdDaGFyZ2VNZXRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWZyZXNoR3JpZFZpc3VhbHMoKTogdm9pZCB7XG4gICAgY29uc3QgY2ggPSB0aGlzLmN1cnJlbnRDaGFsbGVuZ2UoKTtcbiAgICBjb25zdCB0YXJnZXQgPSBjaC50YXJnZXRDZWxscztcbiAgICBjb25zdCBpc092ZXIgPSB0aGlzLmNoYXJnZWRDb3VudCA+IHRhcmdldDtcblxuICAgIC8vIFVwZGF0ZSBlYWNoIGNlbGwgZnJhbWVcbiAgICBsZXQgc2VlbkxpdCA9IDA7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBUT1RBTF9DRUxMUzsgaSsrKSB7XG4gICAgICBjb25zdCBzcHIgPSB0aGlzLmNlbGxTcHJpdGVzW2ldO1xuICAgICAgaWYgKCF0aGlzLmNlbGxzW2ldKSB7XG4gICAgICAgIHNwci5zZXRGcmFtZSgwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHNlZW5MaXQrKztcbiAgICAgICAgaWYgKHRoaXMuYnJlYWtlclRyaXBwZWQgfHwgKGlzT3ZlciAmJiBzZWVuTGl0ID4gdGFyZ2V0KSkge1xuICAgICAgICAgIHNwci5zZXRGcmFtZSgyKTsgLy8gT3ZlcmNoYXJnZSB3YXJuaW5nIGFtYmVyLXJlZFxuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNwci5zZXRGcmFtZSgxKTsgLy8gTHVtaW5vdXMgZW1lcmFsZFxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHJvdy1maWxsIGluZGljYXRvciBiYWRnZXNcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfRElNOyByKyspIHtcbiAgICAgIGNvbnN0IGxpdCA9IHRoaXMuY291bnRSb3dMaXQocik7XG4gICAgICBjb25zdCBnID0gdGhpcy5yb3dJbmRpY2F0b3JzW3JdO1xuICAgICAgZy5jbGVhcigpO1xuICAgICAgY29uc3QgcnkgPSB0aGlzLmdyaWRUb3AgKyByICogdGhpcy5jZWxsUGl0Y2ggKyAyO1xuICAgICAgY29uc3QgcmggPSB0aGlzLmNlbGxQaXRjaCAtIDQ7XG4gICAgICBjb25zdCBmdWxsID0gbGl0ID09PSBHUklEX0RJTTtcbiAgICAgIGcuZmlsbFN0eWxlKGZ1bGwgPyAweDBmM2IyYyA6IDB4MTYxZDI2LCAwLjkyKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRoaXMucm93U3RyaXBMZWZ0LCByeSwgdGhpcy5yb3dTdHJpcFcgLSA0LCByaCwgNSk7XG4gICAgICBnLmxpbmVTdHlsZSgxLjUsIGZ1bGwgPyAweDAwZTY3NiA6IGxpdCA+IDAgPyAweDM4YmRmOCA6IDB4MmQzYTRiLCAwLjkpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLnJvd1N0cmlwTGVmdCwgcnksIHRoaXMucm93U3RyaXBXIC0gNCwgcmgsIDUpO1xuICAgICAgdGhpcy5yb3dMYWJlbHNbcl0uc2V0Q29sb3IoZnVsbCA/ICcjMDBFNjc2JyA6IGxpdCA+IDAgPyAnI0UyRThGMCcgOiAnIzdEOTVBQScpO1xuICAgIH1cblxuICAgIC8vIERyYXcgUHJlY2lzaW9uIE92ZXJyaWRlIHRhcmdldCBoaWdobGlnaHRzIGFuZCBrZXlib2FyZCBjdXJzb3JcbiAgICB0aGlzLm92ZXJsYXlHcmFwaGljcy5jbGVhcigpO1xuICAgIGlmICh0aGlzLnByZWNpc2lvblRpbWVyID4gMCAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLm92ZXJsYXlHcmFwaGljcy5saW5lU3R5bGUoMiwgMHgwMGU1ZmYsIDAuODUpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0YXJnZXQ7IGkrKykge1xuICAgICAgICBjb25zdCByID0gTWF0aC5mbG9vcihpIC8gR1JJRF9ESU0pO1xuICAgICAgICBjb25zdCBjID0gaSAlIEdSSURfRElNO1xuICAgICAgICBjb25zdCBjeCA9IHRoaXMuZ3JpZExlZnQgKyBjICogdGhpcy5jZWxsUGl0Y2ggKyAyO1xuICAgICAgICBjb25zdCBjeSA9IHRoaXMuZ3JpZFRvcCArIHIgKiB0aGlzLmNlbGxQaXRjaCArIDI7XG4gICAgICAgIHRoaXMub3ZlcmxheUdyYXBoaWNzLnN0cm9rZVJvdW5kZWRSZWN0KGN4LCBjeSwgdGhpcy5jZWxsUGl0Y2ggLSA0LCB0aGlzLmNlbGxQaXRjaCAtIDQsIDQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh0aGlzLnNob3dLZXlib2FyZEN1cnNvciAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLm92ZXJsYXlHcmFwaGljcy5saW5lU3R5bGUoMi41LCAweGY4ZmFmYywgMC45NSk7XG4gICAgICBjb25zdCBjeCA9IHRoaXMuZ3JpZExlZnQgKyB0aGlzLmN1cnNvckNvbCAqIHRoaXMuY2VsbFBpdGNoICsgMTtcbiAgICAgIGNvbnN0IGN5ID0gdGhpcy5ncmlkVG9wICsgdGhpcy5jdXJzb3JSb3cgKiB0aGlzLmNlbGxQaXRjaCArIDE7XG4gICAgICB0aGlzLm92ZXJsYXlHcmFwaGljcy5zdHJva2VSb3VuZGVkUmVjdChjeCwgY3ksIHRoaXMuY2VsbFBpdGNoIC0gMiwgdGhpcy5jZWxsUGl0Y2ggLSAyLCA1KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdDaGFyZ2VNZXRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hhcmdlTWV0ZXIoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuY2hhcmdlQmFyR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IHggPSB0aGlzLm1ldGVyWDtcbiAgICBjb25zdCB5ID0gdGhpcy5ncmlkVG9wO1xuICAgIGNvbnN0IHcgPSB0aGlzLm1ldGVyVztcbiAgICBjb25zdCBoID0gdGhpcy5ncmlkU2l6ZTtcblxuICAgIC8vIERhcmsgcmVjZXNzZWQgbWV0ZXIgd2VsbFxuICAgIGcuZmlsbFN0eWxlKDB4MGQxMjE4LCAwLjk1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCA2KTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MmEzNzQ4LCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoeCwgeSwgdywgaCwgNik7XG5cbiAgICAvLyBGaWxsIGhlaWdodFxuICAgIGNvbnN0IHJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jaGFyZ2VkQ291bnQgLyBUT1RBTF9DRUxMUywgMCwgMSk7XG4gICAgY29uc3QgZmlsbEggPSBNYXRoLm1heCgwLCAoaCAtIDYpICogcmF0aW8pO1xuICAgIGlmIChmaWxsSCA+IDApIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY3VycmVudENoYWxsZW5nZSgpLnRhcmdldENlbGxzO1xuICAgICAgY29uc3QgY29sb3IgPVxuICAgICAgICB0aGlzLmJyZWFrZXJUcmlwcGVkIHx8IHRoaXMuY2hhcmdlZENvdW50ID4gdGFyZ2V0ID8gMHhmZjNkNTcgOiAweDAwZTY3NjtcbiAgICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAwLjkyKTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHggKyAzLCB5ICsgaCAtIDMgLSBmaWxsSCwgdyAtIDYsIGZpbGxILCA0KTtcbiAgICB9XG5cbiAgICAvLyBRdWFydGVyIHRpY2sgbWFya3MgKDI1LCA1MCwgNzUpXG4gICAgZy5saW5lU3R5bGUoMSwgMHg2NDc0OGIsIDAuNjUpO1xuICAgIGZvciAoY29uc3QgZnJhYyBvZiBbMC4yNSwgMC41LCAwLjc1XSkge1xuICAgICAgY29uc3QgdHkgPSB5ICsgaCAqICgxIC0gZnJhYyk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHggKyAyLCB0eSwgeCArIHcgLSAyLCB0eSk7XG4gICAgfVxuXG4gICAgLy8gUHJlY2lzaW9uIE92ZXJyaWRlIHRhcmdldCBtYXJrZXIgbGluZVxuICAgIGlmICh0aGlzLnByZWNpc2lvblRpbWVyID4gMCkge1xuICAgICAgY29uc3QgdGFyZ2V0RnJhYyA9IHRoaXMuY3VycmVudENoYWxsZW5nZSgpLnRhcmdldENlbGxzIC8gVE9UQUxfQ0VMTFM7XG4gICAgICBjb25zdCB0eSA9IHkgKyBoICogKDEgLSB0YXJnZXRGcmFjKTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHgwMGU1ZmYsIDEpO1xuICAgICAgZy5saW5lQmV0d2Vlbih4IC0gMywgdHksIHggKyB3ICsgMywgdHkpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0Z1c2VDb29sZG93bkJhcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5mdXNlQmFyR3JhcGhpY3M7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5icmVha2VyVHJpcHBlZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgeyB4LCB5LCB3LCBoIH0gPSB0aGlzLmZ1c2VCYXJSZWN0O1xuICAgIGNvbnN0IHByb2dyZXNzID0gMSAtIFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZnVzZUNvb2xkb3duIC8gRlVTRV9DT09MRE9XTl9TRUMsIDAsIDEpO1xuICAgIGcuZmlsbFN0eWxlKDB4MWYxMTE2LCAwLjk1KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh4LCB5LCB3LCBoLCAzKTtcbiAgICBnLmZpbGxTdHlsZSgweGZmNTI1MiwgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoeCwgeSwgTWF0aC5tYXgoNCwgdyAqIHByb2dyZXNzKSwgaCwgMyk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dChXOiBudW1iZXIsIEg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGlzUG9ydHJhaXQgPSBIID4gVztcbiAgICBjb25zdCBpc0NvbXBhY3QgPSBIIDwgNDYwIHx8IFcgPCA3MDA7XG4gICAgY29uc3QgcGFkID0gTWF0aC5tYXgoMTAsIE1hdGgubWluKDIyLCBNYXRoLmZsb29yKE1hdGgubWluKFcsIEgpICogMC4wMjUpKSk7XG5cbiAgICAvLyBDb3ZlciB2aWV3cG9ydCB3aXRoIGJhY2tncm91bmQgaW1hZ2VcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgoVyAvIDIwNDgsIEggLyAxMDI0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oVyAvIDIsIEggLyAyKS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIC8vIFRvcCBIVUQgYmFyIChsZWF2ZSA1NHB4IGxlZnQgbWFyZ2luIG9uIGNvbXBhY3QgcGhvbmVzIGZvciBob3N0IFBsYXkgbWVudSlcbiAgICBjb25zdCB0b3BIID0gaXNDb21wYWN0ID8gMzQgOiA0NDtcbiAgICBjb25zdCB0b3BDZW50ZXJZID0gcGFkICsgdG9wSCAvIDI7XG4gICAgY29uc3QgbGVmdFNhZmVYID0gaXNDb21wYWN0ID8gTWF0aC5tYXgocGFkLCA1MikgOiBwYWQ7XG5cbiAgICBjb25zdCBtdXRlVyA9IGlzQ29tcGFjdCA/IDY4IDogODQ7XG4gICAgY29uc3QgbXV0ZUggPSBpc0NvbXBhY3QgPyAzMCA6IDM0O1xuICAgIHRoaXMucG9zaXRpb25CdXR0b24odGhpcy5tdXRlQnRuLCBXIC0gcGFkIC0gbXV0ZVcsIHRvcENlbnRlclkgLSBtdXRlSCAvIDIsIG11dGVXLCBtdXRlSCwgaXNDb21wYWN0ID8gMTEgOiAxMyk7XG5cbiAgICB0aGlzLmh1ZFRpdGxlVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/IDE0IDogMjApXG4gICAgICAuc2V0UG9zaXRpb24obGVmdFNhZmVYLCB0b3BDZW50ZXJZKVxuICAgICAgLnNldFZpc2libGUoIWlzUG9ydHJhaXQgfHwgVyA+PSAzODApO1xuXG4gICAgdGhpcy5odWRDb25kdWl0VGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/IDEzIDogMTYpXG4gICAgICAuc2V0UG9zaXRpb24oaXNQb3J0cmFpdCA/IFcgKiAwLjUgOiBXICogMC40NCwgdG9wQ2VudGVyWSk7XG5cbiAgICBjb25zdCBzY29yZVJpZ2h0WCA9IFcgLSBwYWQgLSBtdXRlVyAtIChpc0NvbXBhY3QgPyAxMCA6IDE4KTtcbiAgICB0aGlzLmh1ZFNjb3JlVGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAxMyA6IDE2KS5zZXRQb3NpdGlvbihzY29yZVJpZ2h0WCwgdG9wQ2VudGVyWSk7XG5cbiAgICB0aGlzLmh1ZFN0cmVha1RleHRcbiAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAxMiA6IDE0KVxuICAgICAgLnNldFBvc2l0aW9uKHNjb3JlUmlnaHRYIC0gKGlzQ29tcGFjdCA/IDg2IDogMTIyKSwgdG9wQ2VudGVyWSlcbiAgICAgIC5zZXRWaXNpYmxlKCFpc1BvcnRyYWl0KTtcblxuICAgIGNvbnN0IHdvcmtUb3AgPSBwYWQgKyB0b3BIICsgKGlzQ29tcGFjdCA/IDYgOiAxMik7XG4gICAgY29uc3Qgd29ya0ggPSBIIC0gd29ya1RvcCAtIHBhZDtcblxuICAgIHRoaXMuY29uc29sZUdyYXBoaWNzLmNsZWFyKCk7XG4gICAgLy8gVG9wIEhVRCBiYWNraW5nIGJhclxuICAgIHRoaXMuY29uc29sZUdyYXBoaWNzLmZpbGxTdHlsZSgweDBkMTIxOCwgMC44NSk7XG4gICAgdGhpcy5jb25zb2xlR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KHBhZCwgcGFkLCBXIC0gcGFkICogMiwgdG9wSCwgOCk7XG4gICAgdGhpcy5jb25zb2xlR3JhcGhpY3MubGluZVN0eWxlKDEsIDB4MjMzMTQyLCAwLjkpO1xuICAgIHRoaXMuY29uc29sZUdyYXBoaWNzLnN0cm9rZVJvdW5kZWRSZWN0KHBhZCwgcGFkLCBXIC0gcGFkICogMiwgdG9wSCwgOCk7XG5cbiAgICBpZiAoIWlzUG9ydHJhaXQpIHtcbiAgICAgIC8vIExBTkRTQ0FQRSBMQVlPVVQgKERlc2t0b3AgMTI4MHg3MjAsIEVkaXRvciB+ODIweDU2MCwgTW9iaWxlIExhbmRzY2FwZSA4NDR4MzkwKVxuICAgICAgY29uc3QgYnVsa0ggPSBpc0NvbXBhY3QgPyAzMiA6IDQyO1xuICAgICAgY29uc3QgYnVsa0dhcCA9IGlzQ29tcGFjdCA/IDYgOiAxMDtcbiAgICAgIGNvbnN0IG1heEdyaWRIID0gd29ya0ggLSBidWxrSCAtIGJ1bGtHYXAgLSAxNjtcbiAgICAgIGNvbnN0IG1heEdyaWRXID0gKFcgLSBwYWQgKiAyKSAqIDAuNTQgLSAoaXNDb21wYWN0ID8gNTYgOiA3NCk7XG4gICAgICBjb25zdCByYXdTaXplID0gTWF0aC5tYXgoMTgwLCBNYXRoLm1pbihtYXhHcmlkSCwgbWF4R3JpZFcpKTtcblxuICAgICAgdGhpcy5jZWxsUGl0Y2ggPSBNYXRoLmZsb29yKHJhd1NpemUgLyBHUklEX0RJTSk7XG4gICAgICB0aGlzLmdyaWRTaXplID0gdGhpcy5jZWxsUGl0Y2ggKiBHUklEX0RJTTtcbiAgICAgIHRoaXMuY2VsbFZpc3VhbFNpemUgPSBNYXRoLm1heCgxNCwgdGhpcy5jZWxsUGl0Y2ggLSAzKTtcbiAgICAgIHRoaXMucm93U3RyaXBXID0gTWF0aC5tYXgoMjgsIE1hdGgubWluKDQ0LCBNYXRoLmZsb29yKHRoaXMuY2VsbFBpdGNoICogMC45NSkpKTtcbiAgICAgIHRoaXMubWV0ZXJXID0gaXNDb21wYWN0ID8gMTQgOiAyMDtcblxuICAgICAgY29uc3QgbGVmdEJsb2NrVyA9IHRoaXMucm93U3RyaXBXICsgdGhpcy5ncmlkU2l6ZSArIDEwICsgdGhpcy5tZXRlclc7XG4gICAgICBjb25zdCBjb2xHYXAgPSBpc0NvbXBhY3QgPyAxMiA6IDIyO1xuICAgICAgY29uc3QgdG90YWxMZWZ0WCA9IHBhZCArIDg7XG5cbiAgICAgIHRoaXMucm93U3RyaXBMZWZ0ID0gdG90YWxMZWZ0WDtcbiAgICAgIHRoaXMuZ3JpZExlZnQgPSB0aGlzLnJvd1N0cmlwTGVmdCArIHRoaXMucm93U3RyaXBXO1xuICAgICAgdGhpcy5ncmlkVG9wID0gd29ya1RvcCArIE1hdGguZmxvb3IoKHdvcmtIIC0gKHRoaXMuZ3JpZFNpemUgKyBidWxrR2FwICsgYnVsa0gpKSAvIDIpO1xuICAgICAgdGhpcy5tZXRlclggPSB0aGlzLmdyaWRMZWZ0ICsgdGhpcy5ncmlkU2l6ZSArIDEwO1xuXG4gICAgICAvLyBHcmlkIHBhbmVsIGZyYW1lXG4gICAgICB0aGlzLmNvbnNvbGVHcmFwaGljcy5maWxsU3R5bGUoMHgxMTE3MWYsIDAuOTIpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KFxuICAgICAgICB0aGlzLnJvd1N0cmlwTGVmdCAtIDgsXG4gICAgICAgIHRoaXMuZ3JpZFRvcCAtIDgsXG4gICAgICAgIGxlZnRCbG9ja1cgKyAxNixcbiAgICAgICAgdGhpcy5ncmlkU2l6ZSArIGJ1bGtHYXAgKyBidWxrSCArIDE2LFxuICAgICAgICAxMlxuICAgICAgKTtcbiAgICAgIHRoaXMuY29uc29sZUdyYXBoaWNzLmxpbmVTdHlsZSgxLjUsIDB4MjYzNTQ3LCAwLjk1KTtcbiAgICAgIHRoaXMuY29uc29sZUdyYXBoaWNzLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICB0aGlzLnJvd1N0cmlwTGVmdCAtIDgsXG4gICAgICAgIHRoaXMuZ3JpZFRvcCAtIDgsXG4gICAgICAgIGxlZnRCbG9ja1cgKyAxNixcbiAgICAgICAgdGhpcy5ncmlkU2l6ZSArIGJ1bGtHYXAgKyBidWxrSCArIDE2LFxuICAgICAgICAxMlxuICAgICAgKTtcblxuICAgICAgLy8gUG9zaXRpb24gYnVsayBjb250cm9scyBkaXJlY3RseSBiZW5lYXRoIGdyaWRcbiAgICAgIGNvbnN0IGJ1bGtZID0gdGhpcy5ncmlkVG9wICsgdGhpcy5ncmlkU2l6ZSArIGJ1bGtHYXA7XG4gICAgICBjb25zdCBidG5HYXAgPSA2O1xuICAgICAgY29uc3QgYnRuVyA9ICh0aGlzLmdyaWRTaXplIC0gYnRuR2FwICogKHRoaXMuYnVsa0J1dHRvbnMubGVuZ3RoIC0gMSkpIC8gdGhpcy5idWxrQnV0dG9ucy5sZW5ndGg7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuYnVsa0J1dHRvbnMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgdGhpcy5wb3NpdGlvbkJ1dHRvbihcbiAgICAgICAgICB0aGlzLmJ1bGtCdXR0b25zW2ldLFxuICAgICAgICAgIHRoaXMuZ3JpZExlZnQgKyBpICogKGJ0blcgKyBidG5HYXApLFxuICAgICAgICAgIGJ1bGtZLFxuICAgICAgICAgIGJ0blcsXG4gICAgICAgICAgYnVsa0gsXG4gICAgICAgICAgaXNDb21wYWN0ID8gMTIgOiAxNFxuICAgICAgICApO1xuICAgICAgfVxuXG4gICAgICAvLyBSaWdodCBDb21tYW5kICYgVGVsZW1ldHJ5IFBhbmVsXG4gICAgICB0aGlzLnJpZ2h0UGFuZWxYID0gdGhpcy5yb3dTdHJpcExlZnQgLSA4ICsgbGVmdEJsb2NrVyArIDE2ICsgY29sR2FwO1xuICAgICAgdGhpcy5yaWdodFBhbmVsVyA9IE1hdGgubWF4KDIyMCwgVyAtIHBhZCAtIHRoaXMucmlnaHRQYW5lbFgpO1xuICAgICAgY29uc3QgcnBYID0gdGhpcy5yaWdodFBhbmVsWDtcbiAgICAgIGNvbnN0IHJwVyA9IHRoaXMucmlnaHRQYW5lbFc7XG4gICAgICBjb25zdCBycFkgPSB0aGlzLmdyaWRUb3AgLSA4O1xuICAgICAgY29uc3QgcnBIID0gdGhpcy5ncmlkU2l6ZSArIGJ1bGtHYXAgKyBidWxrSCArIDE2O1xuXG4gICAgICB0aGlzLmNvbnNvbGVHcmFwaGljcy5maWxsU3R5bGUoMHgxMTE3MWYsIDAuOTIpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KHJwWCwgcnBZLCBycFcsIHJwSCwgMTIpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MubGluZVN0eWxlKDEuNSwgMHgyNjM1NDcsIDAuOTUpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QocnBYLCBycFksIHJwVywgcnBILCAxMik7XG5cbiAgICAgIGNvbnN0IGlubmVyUGFkID0gaXNDb21wYWN0ID8gMTAgOiAxNjtcbiAgICAgIGNvbnN0IGlubmVyWCA9IHJwWCArIGlubmVyUGFkO1xuICAgICAgY29uc3QgaW5uZXJXID0gcnBXIC0gaW5uZXJQYWQgKiAyO1xuICAgICAgY29uc3QgaW5uZXJIID0gcnBIIC0gaW5uZXJQYWQgKiAyO1xuXG4gICAgICAvLyAxLiBUYXJnZXQgRGlyZWN0aXZlIENhcmQgKDMyJSBoZWlnaHQpXG4gICAgICBjb25zdCBjYXJkMVkgPSBycFkgKyBpbm5lclBhZDtcbiAgICAgIGNvbnN0IGNhcmQxSCA9IE1hdGguZmxvb3IoaW5uZXJIICogMC4zMyk7XG4gICAgICB0aGlzLmNvbnNvbGVHcmFwaGljcy5maWxsU3R5bGUoMHgxNzIwMmIsIDAuOTUpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KGlubmVyWCwgY2FyZDFZLCBpbm5lclcsIGNhcmQxSCwgMTApO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MubGluZVN0eWxlKDEuNSwgMHgwMGU2NzYsIDAuNTUpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoaW5uZXJYLCBjYXJkMVksIGlubmVyVywgY2FyZDFILCAxMCk7XG5cbiAgICAgIHRoaXMuc2VjdG9yVGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gMTEgOiAxMylcbiAgICAgICAgLnNldFBvc2l0aW9uKGlubmVyWCArIGlubmVyVyAvIDIsIGNhcmQxWSArIGNhcmQxSCAqIDAuMTYpO1xuICAgICAgdGhpcy50YXJnZXRIZWFkZXJUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAxMCA6IDEyKVxuICAgICAgICAuc2V0UG9zaXRpb24oaW5uZXJYICsgaW5uZXJXIC8gMiwgY2FyZDFZICsgY2FyZDFIICogMC4zMilcbiAgICAgICAgLnNldFZpc2libGUoIWlzQ29tcGFjdCk7XG4gICAgICBjb25zdCBwcm9tcHRTaXplID0gTWF0aC5taW4oaXNDb21wYWN0ID8gMjYgOiA0MCwgTWF0aC5mbG9vcihpbm5lclcgLyA4LjUpKTtcbiAgICAgIHRoaXMudGFyZ2V0UHJvbXB0VGV4dFxuICAgICAgICAuc2V0Rm9udFNpemUocHJvbXB0U2l6ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKGlubmVyWCArIGlubmVyVyAvIDIsIGNhcmQxWSArIGNhcmQxSCAqIChpc0NvbXBhY3QgPyAwLjU0IDogMC41OCkpO1xuICAgICAgdGhpcy50YXJnZXRTdWJUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAxMSA6IDEzKVxuICAgICAgICAuc2V0UG9zaXRpb24oaW5uZXJYICsgaW5uZXJXIC8gMiwgY2FyZDFZICsgY2FyZDFIICogMC44NSk7XG5cbiAgICAgIC8vIDIuIExpdmUgVGVsZW1ldHJ5ICYgU3RhdHVzIENhcmQgKDIyJSBoZWlnaHQpXG4gICAgICBjb25zdCBnYXBZID0gaXNDb21wYWN0ID8gNiA6IDEwO1xuICAgICAgY29uc3QgY2FyZDJZID0gY2FyZDFZICsgY2FyZDFIICsgZ2FwWTtcbiAgICAgIGNvbnN0IGNhcmQySCA9IE1hdGguZmxvb3IoaW5uZXJIICogMC4yMik7XG4gICAgICB0aGlzLmNvbnNvbGVHcmFwaGljcy5maWxsU3R5bGUoMHgxNDFiMjQsIDAuOTUpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KGlubmVyWCwgY2FyZDJZLCBpbm5lclcsIGNhcmQySCwgMTApO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MubGluZVN0eWxlKDEsIDB4MmIzYjRlLCAwLjkpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoaW5uZXJYLCBjYXJkMlksIGlubmVyVywgY2FyZDJILCAxMCk7XG5cbiAgICAgIHRoaXMudGVsZW1ldHJ5Q2VsbHNUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAxNCA6IDE4KVxuICAgICAgICAuc2V0UG9zaXRpb24oaW5uZXJYICsgaW5uZXJXIC8gMiwgY2FyZDJZICsgY2FyZDJIICogMC4yNik7XG4gICAgICB0aGlzLnRlbGVtZXRyeVVuaXRUZXh0XG4gICAgICAgIC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAxMSA6IDEzKVxuICAgICAgICAuc2V0UG9zaXRpb24oaW5uZXJYICsgaW5uZXJXIC8gMiwgY2FyZDJZICsgY2FyZDJIICogMC41NCk7XG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lclRleHRcbiAgICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/IDExIDogMTIpXG4gICAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGlubmVyVyAtIDE0KVxuICAgICAgICAuc2V0UG9zaXRpb24oaW5uZXJYICsgaW5uZXJXIC8gMiwgY2FyZDJZICsgY2FyZDJIICogMC44Mik7XG5cbiAgICAgIC8vIDMuIEJvb3N0ZXJzIFJvdyAoMjQlIGhlaWdodClcbiAgICAgIGNvbnN0IGNhcmQzWSA9IGNhcmQyWSArIGNhcmQySCArIGdhcFk7XG4gICAgICBjb25zdCBjYXJkM0ggPSBNYXRoLmZsb29yKGlubmVySCAqIDAuMjQpO1xuICAgICAgY29uc3QgYkdhcCA9IGlzQ29tcGFjdCA/IDYgOiAxMDtcbiAgICAgIGNvbnN0IGJXID0gKGlubmVyVyAtIGJHYXAgKiAyKSAvIDM7XG4gICAgICBjb25zdCBpY29uU3ogPSBNYXRoLm1pbihpc0NvbXBhY3QgPyAyNCA6IDM4LCBNYXRoLmZsb29yKGNhcmQzSCAqIDAuNDYpKTtcblxuICAgICAgdGhpcy5wb3NpdGlvbkJ1dHRvbih0aGlzLnByZWNpc2lvbkJ0biwgaW5uZXJYLCBjYXJkM1ksIGJXLCBjYXJkM0gsIGlzQ29tcGFjdCA/IDExIDogMTMsIGljb25Teik7XG4gICAgICB0aGlzLnBvc2l0aW9uQnV0dG9uKHRoaXMubWFnbmV0QnRuLCBpbm5lclggKyBiVyArIGJHYXAsIGNhcmQzWSwgYlcsIGNhcmQzSCwgaXNDb21wYWN0ID8gMTEgOiAxMywgaWNvblN6KTtcbiAgICAgIHRoaXMucG9zaXRpb25CdXR0b24odGhpcy5mdXNlQnRuLCBpbm5lclggKyAoYlcgKyBiR2FwKSAqIDIsIGNhcmQzWSwgYlcsIGNhcmQzSCwgaXNDb21wYWN0ID8gMTEgOiAxMywgaWNvblN6KTtcblxuICAgICAgdGhpcy5mdXNlQmFyUmVjdCA9IHtcbiAgICAgICAgeDogaW5uZXJYICsgKGJXICsgYkdhcCkgKiAyICsgOCxcbiAgICAgICAgeTogY2FyZDNZICsgY2FyZDNIIC0gMTAsXG4gICAgICAgIHc6IGJXIC0gMTYsXG4gICAgICAgIGg6IDYsXG4gICAgICB9O1xuXG4gICAgICAvLyA0LiBQcmltYXJ5IEVuZ2FnZSBDb25kdWl0IEJ1dHRvbiAocmVtYWluaW5nIGhlaWdodClcbiAgICAgIGNvbnN0IGN0YVkgPSBjYXJkM1kgKyBjYXJkM0ggKyBnYXBZO1xuICAgICAgY29uc3QgY3RhSCA9IE1hdGgubWF4KDQwLCBycFkgKyBycEggLSBpbm5lclBhZCAtIGN0YVkpO1xuICAgICAgdGhpcy5wb3NpdGlvbkJ1dHRvbih0aGlzLmVuZ2FnZUJ0biwgaW5uZXJYLCBjdGFZLCBpbm5lclcsIGN0YUgsIGlzQ29tcGFjdCA/IDE2IDogMjApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBQT1JUUkFJVCBGQUxMQkFDSyAoaWYgcGhvbmUgcm90YXRlZCB2ZXJ0aWNhbGx5KVxuICAgICAgY29uc3QgdG9wQ2FyZEggPSBNYXRoLmZsb29yKHdvcmtIICogMC4xNyk7XG4gICAgICBjb25zdCBib3R0b21IID0gTWF0aC5mbG9vcih3b3JrSCAqIDAuMjIpO1xuICAgICAgY29uc3QgYnVsa0ggPSAzODtcbiAgICAgIGNvbnN0IGF2YWlsR3JpZEggPSB3b3JrSCAtIHRvcENhcmRIIC0gYm90dG9tSCAtIGJ1bGtIIC0gMjg7XG4gICAgICBjb25zdCBhdmFpbEdyaWRXID0gVyAtIHBhZCAqIDIgLSA1ODtcbiAgICAgIGNvbnN0IHJhd1NpemUgPSBNYXRoLm1heCgxODAsIE1hdGgubWluKGF2YWlsR3JpZEgsIGF2YWlsR3JpZFcpKTtcblxuICAgICAgdGhpcy5jZWxsUGl0Y2ggPSBNYXRoLmZsb29yKHJhd1NpemUgLyBHUklEX0RJTSk7XG4gICAgICB0aGlzLmdyaWRTaXplID0gdGhpcy5jZWxsUGl0Y2ggKiBHUklEX0RJTTtcbiAgICAgIHRoaXMuY2VsbFZpc3VhbFNpemUgPSBNYXRoLm1heCgxNCwgdGhpcy5jZWxsUGl0Y2ggLSAzKTtcbiAgICAgIHRoaXMucm93U3RyaXBXID0gTWF0aC5tYXgoMzAsIE1hdGguZmxvb3IodGhpcy5jZWxsUGl0Y2ggKiAwLjk1KSk7XG4gICAgICB0aGlzLm1ldGVyVyA9IDE0O1xuXG4gICAgICBjb25zdCB0b3RhbEJsb2NrVyA9IHRoaXMucm93U3RyaXBXICsgdGhpcy5ncmlkU2l6ZSArIDggKyB0aGlzLm1ldGVyVztcbiAgICAgIHRoaXMucm93U3RyaXBMZWZ0ID0gTWF0aC5mbG9vcigoVyAtIHRvdGFsQmxvY2tXKSAvIDIpO1xuICAgICAgdGhpcy5ncmlkTGVmdCA9IHRoaXMucm93U3RyaXBMZWZ0ICsgdGhpcy5yb3dTdHJpcFc7XG4gICAgICB0aGlzLmdyaWRUb3AgPSB3b3JrVG9wICsgdG9wQ2FyZEggKyAxMDtcbiAgICAgIHRoaXMubWV0ZXJYID0gdGhpcy5ncmlkTGVmdCArIHRoaXMuZ3JpZFNpemUgKyA4O1xuXG4gICAgICAvLyBUb3AgZGlyZWN0aXZlICsgdGVsZW1ldHJ5IGNhcmRcbiAgICAgIGNvbnN0IGN4ID0gcGFkO1xuICAgICAgY29uc3QgY3cgPSBXIC0gcGFkICogMjtcbiAgICAgIHRoaXMuY29uc29sZUdyYXBoaWNzLmZpbGxTdHlsZSgweDE0MWIyNCwgMC45NSk7XG4gICAgICB0aGlzLmNvbnNvbGVHcmFwaGljcy5maWxsUm91bmRlZFJlY3QoY3gsIHdvcmtUb3AsIGN3LCB0b3BDYXJkSCwgMTApO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3MubGluZVN0eWxlKDEuNSwgMHgwMGU2NzYsIDAuNTUpO1xuICAgICAgdGhpcy5jb25zb2xlR3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoY3gsIHdvcmtUb3AsIGN3LCB0b3BDYXJkSCwgMTApO1xuXG4gICAgICB0aGlzLnNlY3RvclRleHQuc2V0Rm9udFNpemUoMTEpLnNldFBvc2l0aW9uKFcgLyAyLCB3b3JrVG9wICsgdG9wQ2FyZEggKiAwLjE2KTtcbiAgICAgIHRoaXMudGFyZ2V0SGVhZGVyVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMudGFyZ2V0UHJvbXB0VGV4dC5zZXRGb250U2l6ZSgyNikuc2V0UG9zaXRpb24oVyAvIDIsIHdvcmtUb3AgKyB0b3BDYXJkSCAqIDAuNDQpO1xuICAgICAgdGhpcy50YXJnZXRTdWJUZXh0LnNldEZvbnRTaXplKDExKS5zZXRQb3NpdGlvbihXIC8gMiwgd29ya1RvcCArIHRvcENhcmRIICogMC42OCk7XG4gICAgICB0aGlzLnRlbGVtZXRyeUNlbGxzVGV4dC5zZXRGb250U2l6ZSgxMykuc2V0UG9zaXRpb24oVyAqIDAuMywgd29ya1RvcCArIHRvcENhcmRIICogMC44OCk7XG4gICAgICB0aGlzLnRlbGVtZXRyeVVuaXRUZXh0LnNldEZvbnRTaXplKDEyKS5zZXRQb3NpdGlvbihXICogMC43Miwgd29ya1RvcCArIHRvcENhcmRIICogMC44OCk7XG5cbiAgICAgIC8vIEJ1bGsgYnV0dG9uc1xuICAgICAgY29uc3QgYnVsa1kgPSB0aGlzLmdyaWRUb3AgKyB0aGlzLmdyaWRTaXplICsgODtcbiAgICAgIGNvbnN0IGJ0bkdhcCA9IDY7XG4gICAgICBjb25zdCBidG5XID0gKHRoaXMuZ3JpZFNpemUgLSBidG5HYXAgKiAodGhpcy5idWxrQnV0dG9ucy5sZW5ndGggLSAxKSkgLyB0aGlzLmJ1bGtCdXR0b25zLmxlbmd0aDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy5idWxrQnV0dG9ucy5sZW5ndGg7IGkrKykge1xuICAgICAgICB0aGlzLnBvc2l0aW9uQnV0dG9uKHRoaXMuYnVsa0J1dHRvbnNbaV0sIHRoaXMuZ3JpZExlZnQgKyBpICogKGJ0blcgKyBidG5HYXApLCBidWxrWSwgYnRuVywgYnVsa0gsIDEzKTtcbiAgICAgIH1cblxuICAgICAgLy8gQm90dG9tIGJvb3N0ZXJzICsgRW5nYWdlIENUQVxuICAgICAgY29uc3QgYm90WSA9IGJ1bGtZICsgYnVsa0ggKyAxMDtcbiAgICAgIGNvbnN0IGJHYXAgPSA4O1xuICAgICAgY29uc3QgYlcgPSAoY3cgLSBiR2FwICogMikgLyAzO1xuICAgICAgY29uc3QgYkggPSBNYXRoLm1pbig2NCwgTWF0aC5mbG9vcihib3R0b21IICogMC40OCkpO1xuICAgICAgdGhpcy5wb3NpdGlvbkJ1dHRvbih0aGlzLnByZWNpc2lvbkJ0biwgY3gsIGJvdFksIGJXLCBiSCwgMTIsIDI0KTtcbiAgICAgIHRoaXMucG9zaXRpb25CdXR0b24odGhpcy5tYWduZXRCdG4sIGN4ICsgYlcgKyBiR2FwLCBib3RZLCBiVywgYkgsIDEyLCAyNCk7XG4gICAgICB0aGlzLnBvc2l0aW9uQnV0dG9uKHRoaXMuZnVzZUJ0biwgY3ggKyAoYlcgKyBiR2FwKSAqIDIsIGJvdFksIGJXLCBiSCwgMTIsIDI0KTtcbiAgICAgIHRoaXMuZnVzZUJhclJlY3QgPSB7IHg6IGN4ICsgKGJXICsgYkdhcCkgKiAyICsgNiwgeTogYm90WSArIGJIIC0gOCwgdzogYlcgLSAxMiwgaDogNSB9O1xuXG4gICAgICB0aGlzLnN0YXR1c0Jhbm5lclRleHRcbiAgICAgICAgLnNldEZvbnRTaXplKDEyKVxuICAgICAgICAuc2V0V29yZFdyYXBXaWR0aChjdyAtIDE2KVxuICAgICAgICAuc2V0UG9zaXRpb24oVyAvIDIsIGJvdFkgKyBiSCArIDE0KTtcblxuICAgICAgY29uc3QgY3RhWSA9IGJvdFkgKyBiSCArIDI4O1xuICAgICAgY29uc3QgY3RhSCA9IE1hdGgubWF4KDQ0LCBIIC0gcGFkIC0gY3RhWSk7XG4gICAgICB0aGlzLnBvc2l0aW9uQnV0dG9uKHRoaXMuZW5nYWdlQnRuLCBjeCwgY3RhWSwgY3csIGN0YUgsIDE3KTtcbiAgICB9XG5cbiAgICAvLyBQb3NpdGlvbiAxMDAgY2VsbCBzcHJpdGVzICYgMTAgcm93IGxhYmVsc1xuICAgIGNvbnN0IGNlbGxTY2FsZSA9IHRoaXMuY2VsbFZpc3VhbFNpemUgLyBDRUxMX0JPRFlfUFg7XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX0RJTTsgcisrKSB7XG4gICAgICB0aGlzLnJvd0xhYmVsc1tyXVxuICAgICAgICAuc2V0Rm9udFNpemUoTWF0aC5tYXgoMTAsIE1hdGgubWluKDEzLCBNYXRoLmZsb29yKHRoaXMuY2VsbFBpdGNoICogMC4zNCkpKSlcbiAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMucm93U3RyaXBMZWZ0ICsgKHRoaXMucm93U3RyaXBXIC0gNCkgLyAyLCB0aGlzLmdyaWRUb3AgKyAociArIDAuNSkgKiB0aGlzLmNlbGxQaXRjaCk7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfRElNOyBjKyspIHtcbiAgICAgICAgY29uc3QgaWR4ID0gciAqIEdSSURfRElNICsgYztcbiAgICAgICAgdGhpcy5jZWxsU3ByaXRlc1tpZHhdXG4gICAgICAgICAgLnNldFBvc2l0aW9uKFxuICAgICAgICAgICAgdGhpcy5ncmlkTGVmdCArIChjICsgMC41KSAqIHRoaXMuY2VsbFBpdGNoLFxuICAgICAgICAgICAgdGhpcy5ncmlkVG9wICsgKHIgKyAwLjUpICogdGhpcy5jZWxsUGl0Y2hcbiAgICAgICAgICApXG4gICAgICAgICAgLnNldFNjYWxlKGNlbGxTY2FsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5tZXRlckxhYmVsVG9wLnNldFBvc2l0aW9uKHRoaXMubWV0ZXJYICsgdGhpcy5tZXRlclcgLyAyLCB0aGlzLmdyaWRUb3AgLSAyKTtcbiAgICB0aGlzLm1ldGVyTGFiZWxCb3Quc2V0UG9zaXRpb24odGhpcy5tZXRlclggKyB0aGlzLm1ldGVyVyAvIDIsIHRoaXMuZ3JpZFRvcCArIHRoaXMuZ3JpZFNpemUgKyAyKTtcblxuICAgIC8vIFBvc2l0aW9uIFRpdGxlIE92ZXJsYXlcbiAgICB0aGlzLmxheW91dFRpdGxlT3ZlcmxheShXLCBILCBpc0NvbXBhY3QpO1xuICAgIHRoaXMubGF5b3V0RW5kT3ZlcmxheShXLCBILCBpc0NvbXBhY3QpO1xuXG4gICAgdGhpcy5yZWZyZXNoR3JpZFZpc3VhbHMoKTtcbiAgICB0aGlzLmRyYXdGdXNlQ29vbGRvd25CYXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0VGl0bGVPdmVybGF5KFc6IG51bWJlciwgSDogbnVtYmVyLCBpc0NvbXBhY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlQmFja2Ryb3Bab25lLnNldFNpemUoVywgSCk7XG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbig2MjAsIFcgLSAzMik7XG4gICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbihpc0NvbXBhY3QgPyAyNjAgOiAzMjAsIEggLSAzMik7XG4gICAgY29uc3QgY3ggPSBXIC8gMjtcbiAgICBjb25zdCBjeSA9IEggLyAyO1xuXG4gICAgdGhpcy50aXRsZUJnLmNsZWFyKCk7XG4gICAgdGhpcy50aXRsZUJnLmZpbGxTdHlsZSgweDA3MGEwZSwgMC43Mik7XG4gICAgdGhpcy50aXRsZUJnLmZpbGxSZWN0KDAsIDAsIFcsIEgpO1xuICAgIHRoaXMudGl0bGVCZy5maWxsU3R5bGUoMHgxMTE4MjEsIDAuOTUpO1xuICAgIHRoaXMudGl0bGVCZy5maWxsUm91bmRlZFJlY3QoY3ggLSBjYXJkVyAvIDIsIGN5IC0gY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE2KTtcbiAgICB0aGlzLnRpdGxlQmcubGluZVN0eWxlKDIsIDB4MDBlNjc2LCAwLjg1KTtcbiAgICB0aGlzLnRpdGxlQmcuc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBjYXJkVyAvIDIsIGN5IC0gY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE2KTtcblxuICAgIHRoaXMudGl0bGVNYWluVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/IDI4IDogNDIpXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5IC0gY2FyZEggKiAwLjMxKTtcblxuICAgIHRoaXMudGl0bGVTdWJUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gMTMgOiAxNSlcbiAgICAgIC5zZXRXb3JkV3JhcFdpZHRoKGNhcmRXIC0gNDQpXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5IC0gY2FyZEggKiAwLjExKTtcblxuICAgIHRoaXMudGl0bGVIaW50VGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/IDExIDogMTMpXG4gICAgICAuc2V0V29yZFdyYXBXaWR0aChjYXJkVyAtIDQ0KVxuICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSArIGNhcmRIICogMC4wNCk7XG5cbiAgICB0aGlzLnRpdGxlUmVjb3JkVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGlzQ29tcGFjdCA/IDExIDogMTMpXG4gICAgICAuc2V0UG9zaXRpb24oY3gsIGN5ICsgY2FyZEggKiAwLjQyKTtcblxuICAgIGNvbnN0IGJ0blcgPSBNYXRoLm1pbigyODAsIGNhcmRXIC0gNDgpO1xuICAgIGNvbnN0IGJ0bkggPSBpc0NvbXBhY3QgPyA0NiA6IDU0O1xuICAgIHRoaXMucG9zaXRpb25CdXR0b24oXG4gICAgICB0aGlzLnN0YXJ0QnRuLFxuICAgICAgY3ggLSBidG5XIC8gMixcbiAgICAgIGN5ICsgY2FyZEggKiAwLjI0IC0gYnRuSCAvIDIsXG4gICAgICBidG5XLFxuICAgICAgYnRuSCxcbiAgICAgIGlzQ29tcGFjdCA/IDE3IDogMjBcbiAgICApO1xuICAgIHRoaXMucmVmcmVzaFRpdGxlUmVjb3JkKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEVuZE92ZXJsYXkoVzogbnVtYmVyLCBIOiBudW1iZXIsIGlzQ29tcGFjdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGNhcmRXID0gTWF0aC5taW4oNTIwLCBXIC0gMzIpO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5taW4oaXNDb21wYWN0ID8gMjYwIDogMzEwLCBIIC0gMzIpO1xuICAgIGNvbnN0IGN4ID0gVyAvIDI7XG4gICAgY29uc3QgY3kgPSBIIC8gMjtcblxuICAgIHRoaXMuZW5kQmcuY2xlYXIoKTtcbiAgICB0aGlzLmVuZEJnLmZpbGxTdHlsZSgweDA3MGEwZSwgMC43OCk7XG4gICAgdGhpcy5lbmRCZy5maWxsUmVjdCgwLCAwLCBXLCBIKTtcbiAgICB0aGlzLmVuZEJnLmZpbGxTdHlsZSgweDExMTgyMSwgMC45Nik7XG4gICAgdGhpcy5lbmRCZy5maWxsUm91bmRlZFJlY3QoY3ggLSBjYXJkVyAvIDIsIGN5IC0gY2FyZEggLyAyLCBjYXJkVywgY2FyZEgsIDE2KTtcbiAgICB0aGlzLmVuZEJnLmxpbmVTdHlsZSgyLCAweDAwZTY3NiwgMC45KTtcbiAgICB0aGlzLmVuZEJnLnN0cm9rZVJvdW5kZWRSZWN0KGN4IC0gY2FyZFcgLyAyLCBjeSAtIGNhcmRIIC8gMiwgY2FyZFcsIGNhcmRILCAxNik7XG5cbiAgICB0aGlzLmVuZFRpdGxlVGV4dC5zZXRGb250U2l6ZShpc0NvbXBhY3QgPyAyNCA6IDM0KS5zZXRQb3NpdGlvbihjeCwgY3kgLSBjYXJkSCAqIDAuMyk7XG4gICAgdGhpcy5lbmRTdGF0c1RleHQuc2V0Rm9udFNpemUoaXNDb21wYWN0ID8gMTQgOiAxNykuc2V0UG9zaXRpb24oY3gsIGN5IC0gY2FyZEggKiAwLjAyKTtcblxuICAgIGNvbnN0IGJ0blcgPSBNYXRoLm1pbigyNjAsIGNhcmRXIC0gNDgpO1xuICAgIGNvbnN0IGJ0bkggPSBpc0NvbXBhY3QgPyA0NiA6IDUyO1xuICAgIHRoaXMucG9zaXRpb25CdXR0b24oXG4gICAgICB0aGlzLnJlc3RhcnRCdG4sXG4gICAgICBjeCAtIGJ0blcgLyAyLFxuICAgICAgY3kgKyBjYXJkSCAqIDAuMyAtIGJ0bkggLyAyLFxuICAgICAgYnRuVyxcbiAgICAgIGJ0bkgsXG4gICAgICBpc0NvbXBhY3QgPyAxNiA6IDE5XG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2NlbmUgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICAgICAgY29uc3QgY2ggPSBzY2VuZS5jdXJyZW50Q2hhbGxlbmdlKCk7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgc2NyZWVuOiBzY2VuZS5zY3JlZW4sXG4gICAgICAgICAgc2NvcmU6IHNjZW5lLnNjb3JlLFxuICAgICAgICAgIGhpZ2hTY29yZTogc2NlbmUucmVjb3Jkcy5oaWdoU2NvcmUsXG4gICAgICAgICAgbGl2ZXM6IHNjZW5lLmxpdmVzLFxuICAgICAgICAgIHN0cmVhazogc2NlbmUuc3RyZWFrLFxuICAgICAgICAgIGNvbmR1aXRJbmRleDogc2NlbmUuY29uZHVpdEluZGV4LFxuICAgICAgICAgIHRvdGFsQ29uZHVpdHM6IENPTkRVSVRfQ0hBTExFTkdFUy5sZW5ndGgsXG4gICAgICAgICAgdGFyZ2V0Q2VsbHM6IGNoLnRhcmdldENlbGxzLFxuICAgICAgICAgIGNoYXJnZWRDZWxsczogc2NlbmUuY2hhcmdlZENvdW50LFxuICAgICAgICAgIGJyZWFrZXJUcmlwcGVkOiBzY2VuZS5icmVha2VyVHJpcHBlZCxcbiAgICAgICAgICBmdXNlQ29vbGRvd246IE51bWJlcihzY2VuZS5mdXNlQ29vbGRvd24udG9GaXhlZCgyKSksXG4gICAgICAgICAgcHJlY2lzaW9uQWN0aXZlOiBzY2VuZS5wcmVjaXNpb25UaW1lciA+IDAsXG4gICAgICAgICAgcHJlY2lzaW9uQ2hhcmdlczogc2NlbmUucHJlY2lzaW9uQ2hhcmdlcyxcbiAgICAgICAgICBtYWduZXRDaGFyZ2VzOiBzY2VuZS5tYWduZXRDaGFyZ2VzLFxuICAgICAgICAgIHZpY3Rvcnk6IHNjZW5lLnZpY3RvcnksXG4gICAgICAgICAgcGxheWVyOiB7XG4gICAgICAgICAgICB4OiBzY2VuZS5jdXJzb3JDb2wsXG4gICAgICAgICAgICB5OiBzY2VuZS5jdXJzb3JSb3csXG4gICAgICAgICAgICBjdXJzb3JSb3c6IHNjZW5lLmN1cnNvclJvdyxcbiAgICAgICAgICAgIGN1cnNvckNvbDogc2NlbmUuY3Vyc29yQ29sLFxuICAgICAgICAgIH0sXG4gICAgICAgIH07XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBzY2VuZS5zaW0oc2Vjb25kcyk7XG4gICAgICB9LFxuICAgICAgcGF1c2UoKSB7XG4gICAgICAgIHNjZW5lLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzY2VuZS5wYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKSB7XG4gICAgICAgIHNjZW5lLnN0YXJ0UnVuKCk7XG4gICAgICB9LFxuICAgICAgZW5nYWdlQ29uZHVpdCgpIHtcbiAgICAgICAgc2NlbmUuZW5nYWdlQ29uZHVpdCgpO1xuICAgICAgfSxcbiAgICAgIHNldENoYXJnZUNvdW50KGNvdW50OiBudW1iZXIpIHtcbiAgICAgICAgY29uc3QgY2xhbXBlZCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGguZmxvb3IoY291bnQpLCAwLCBUT1RBTF9DRUxMUyk7XG4gICAgICAgIHNjZW5lLmNlbGxzLmZpbGwoZmFsc2UpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNsYW1wZWQ7IGkrKykge1xuICAgICAgICAgIHNjZW5lLmNlbGxzW2ldID0gdHJ1ZTtcbiAgICAgICAgfVxuICAgICAgICBzY2VuZS5jaGFyZ2VkQ291bnQgPSBjbGFtcGVkO1xuICAgICAgICBzY2VuZS51cGRhdGVUZWxlbWV0cnlVSSgpO1xuICAgICAgICBzY2VuZS5yZWZyZXNoR3JpZFZpc3VhbHMoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IENvbmR1aXRDaGFsbGVuZ2UgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IENPTkRVSVRfQ0hBTExFTkdFUzogQ29uZHVpdENoYWxsZW5nZVtdID0gW1xuICAvLyBTZWN0b3IgMTogUGVyY2VudGFnZXMgJiBEZWNpbWFscyBvbiB0aGUgMTAwLWNlbGwgYmFua1xuICB7XG4gICAgaWQ6IDEsXG4gICAgc2VjdG9yOiAxLFxuICAgIHNlY3Rvck5hbWU6ICdTRUNUT1IgMDEgXHUwMEI3IERJUkVDVCBCQU5LJyxcbiAgICBtb2RlOiAncGVyY2VudCcsXG4gICAgcHJvbXB0OiAnNDAlJyxcbiAgICBzdWJMYWJlbDogJ1BFUkNFTlQgXHUyMTkyIDEwMC1DRUxMIEJBTksnLFxuICAgIHRhcmdldENlbGxzOiA0MCxcbiAgICBoaW50OiAnNDAlIG1lYW5zIDQwIG91dCBvZiAxMDAgY2VsbHMgKDQgZnVsbCByb3dzKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgc2VjdG9yOiAxLFxuICAgIHNlY3Rvck5hbWU6ICdTRUNUT1IgMDEgXHUwMEI3IERJUkVDVCBCQU5LJyxcbiAgICBtb2RlOiAnZGVjaW1hbCcsXG4gICAgcHJvbXB0OiAnMC42NScsXG4gICAgc3ViTGFiZWw6ICdERUNJTUFMIFx1MjE5MiAxMDAtQ0VMTCBCQU5LJyxcbiAgICB0YXJnZXRDZWxsczogNjUsXG4gICAgaGludDogJzAuNjUgPSA2NSBodW5kcmVkdGhzID0gNjUgY2VsbHMgKDYgcm93cyArIDUgY2VsbHMpLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBzZWN0b3I6IDEsXG4gICAgc2VjdG9yTmFtZTogJ1NFQ1RPUiAwMSBcdTAwQjcgRElSRUNUIEJBTksnLFxuICAgIG1vZGU6ICdwZXJjZW50JyxcbiAgICBwcm9tcHQ6ICcyOCUnLFxuICAgIHN1YkxhYmVsOiAnUEVSQ0VOVCBcdTIxOTIgMTAwLUNFTEwgQkFOSycsXG4gICAgdGFyZ2V0Q2VsbHM6IDI4LFxuICAgIGhpbnQ6ICcyOCUgPSAyOCBjZWxscyAoMiBmdWxsIHJvd3MgKyA4IGNlbGxzKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgc2VjdG9yOiAxLFxuICAgIHNlY3Rvck5hbWU6ICdTRUNUT1IgMDEgXHUwMEI3IERJUkVDVCBCQU5LJyxcbiAgICBtb2RlOiAnZGVjaW1hbCcsXG4gICAgcHJvbXB0OiAnMC4wNycsXG4gICAgc3ViTGFiZWw6ICdERUNJTUFMIFx1MjE5MiAxMDAtQ0VMTCBCQU5LJyxcbiAgICB0YXJnZXRDZWxsczogNyxcbiAgICBoaW50OiAnMC4wNyA9IDcgaHVuZHJlZHRocyA9IDcgY2VsbHMgKG5vdCA3MCEpLicsXG4gIH0sXG5cbiAgLy8gU2VjdG9yIDI6IEZyYWN0aW9ucyAtPiBIdW5kcmVkdGhzIC8gUGVyY2VudGFnZXNcbiAge1xuICAgIGlkOiA1LFxuICAgIHNlY3RvcjogMixcbiAgICBzZWN0b3JOYW1lOiAnU0VDVE9SIDAyIFx1MDBCNyBGUkFDVElPTiBDT05EVUlUUycsXG4gICAgbW9kZTogJ2ZyYWN0aW9uJyxcbiAgICBwcm9tcHQ6ICczIC8gNCcsXG4gICAgc3ViTGFiZWw6ICdGUkFDVElPTiBcdTIxOTIgMTAwLUNFTEwgQkFOSycsXG4gICAgdGFyZ2V0Q2VsbHM6IDc1LFxuICAgIGhpbnQ6ICczLzQgPSA3NS8xMDAgPSA3NSBjZWxscyAoNyByb3dzICsgNSBjZWxscykuJyxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHNlY3RvcjogMixcbiAgICBzZWN0b3JOYW1lOiAnU0VDVE9SIDAyIFx1MDBCNyBGUkFDVElPTiBDT05EVUlUUycsXG4gICAgbW9kZTogJ2ZyYWN0aW9uJyxcbiAgICBwcm9tcHQ6ICcyIC8gNScsXG4gICAgc3ViTGFiZWw6ICdGUkFDVElPTiBcdTIxOTIgMTAwLUNFTEwgQkFOSycsXG4gICAgdGFyZ2V0Q2VsbHM6IDQwLFxuICAgIGhpbnQ6ICcyLzUgPSA0MC8xMDAgPSA0MCBjZWxscyAoNCBmdWxsIHJvd3MpLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNyxcbiAgICBzZWN0b3I6IDIsXG4gICAgc2VjdG9yTmFtZTogJ1NFQ1RPUiAwMiBcdTAwQjcgRlJBQ1RJT04gQ09ORFVJVFMnLFxuICAgIG1vZGU6ICdmcmFjdGlvbicsXG4gICAgcHJvbXB0OiAnNyAvIDEwJyxcbiAgICBzdWJMYWJlbDogJ0ZSQUNUSU9OIFx1MjE5MiAxMDAtQ0VMTCBCQU5LJyxcbiAgICB0YXJnZXRDZWxsczogNzAsXG4gICAgaGludDogJzcvMTAgPSA3MC8xMDAgPSA3MCBjZWxscyAoNyBmdWxsIHJvd3MpLicsXG4gIH0sXG4gIHtcbiAgICBpZDogOCxcbiAgICBzZWN0b3I6IDIsXG4gICAgc2VjdG9yTmFtZTogJ1NFQ1RPUiAwMiBcdTAwQjcgRlJBQ1RJT04gQ09ORFVJVFMnLFxuICAgIG1vZGU6ICdmcmFjdGlvbicsXG4gICAgcHJvbXB0OiAnMyAvIDIwJyxcbiAgICBzdWJMYWJlbDogJ0ZSQUNUSU9OIFx1MjE5MiAxMDAtQ0VMTCBCQU5LJyxcbiAgICB0YXJnZXRDZWxsczogMTUsXG4gICAgaGludDogJzMvMjAgPSAxNS8xMDAgPSAxNSBjZWxscyAoMSByb3cgKyA1IGNlbGxzKS4nLFxuICB9LFxuXG4gIC8vIFNlY3RvciAzOiBQZXJjZW50IG9mIGEgTnVtYmVyICgxIGNlbGwgPSAxIGtXaClcbiAge1xuICAgIGlkOiA5LFxuICAgIHNlY3RvcjogMyxcbiAgICBzZWN0b3JOYW1lOiAnU0VDVE9SIDAzIFx1MDBCNyBrV2ggT1VUUFVUJyxcbiAgICBtb2RlOiAncGVyY2VudF9vZl9udW1iZXInLFxuICAgIHByb21wdDogJzUwJSBvZiA2MCBrV2gnLFxuICAgIHN1YkxhYmVsOiAnMSBDRUxMID0gMSBrV2ggXHUwMEI3IENIQVJHRSBPVVRQVVQnLFxuICAgIHRhcmdldENlbGxzOiAzMCxcbiAgICBiYXNlTnVtYmVyOiA2MCxcbiAgICBwZXJjZW50VmFsdWU6IDUwLFxuICAgIGhpbnQ6ICc1MCUgaXMgaGFsZiBvZiA2MCBrV2ggPSAzMCBrV2ggKDMwIGNlbGxzKS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEwLFxuICAgIHNlY3RvcjogMyxcbiAgICBzZWN0b3JOYW1lOiAnU0VDVE9SIDAzIFx1MDBCNyBrV2ggT1VUUFVUJyxcbiAgICBtb2RlOiAncGVyY2VudF9vZl9udW1iZXInLFxuICAgIHByb21wdDogJzI1JSBvZiA4MCBrV2gnLFxuICAgIHN1YkxhYmVsOiAnMSBDRUxMID0gMSBrV2ggXHUwMEI3IENIQVJHRSBPVVRQVVQnLFxuICAgIHRhcmdldENlbGxzOiAyMCxcbiAgICBiYXNlTnVtYmVyOiA4MCxcbiAgICBwZXJjZW50VmFsdWU6IDI1LFxuICAgIGhpbnQ6ICcyNSUgaXMgMS80IG9mIDgwIGtXaCA9IDIwIGtXaCAoMjAgY2VsbHMpLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMTEsXG4gICAgc2VjdG9yOiAzLFxuICAgIHNlY3Rvck5hbWU6ICdTRUNUT1IgMDMgXHUwMEI3IGtXaCBPVVRQVVQnLFxuICAgIG1vZGU6ICdwZXJjZW50X29mX251bWJlcicsXG4gICAgcHJvbXB0OiAnMzUlIG9mIDgwIGtXaCcsXG4gICAgc3ViTGFiZWw6ICcxIENFTEwgPSAxIGtXaCBcdTAwQjcgQ0hBUkdFIE9VVFBVVCcsXG4gICAgdGFyZ2V0Q2VsbHM6IDI4LFxuICAgIGJhc2VOdW1iZXI6IDgwLFxuICAgIHBlcmNlbnRWYWx1ZTogMzUsXG4gICAgaGludDogJzEwJSBvZiA4MCBpcyA4LCBzbyAzMCUgaXMgMjQgYW5kIDUlIGlzIDQgXHUyMTkyIDI4IGtXaC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEyLFxuICAgIHNlY3RvcjogMyxcbiAgICBzZWN0b3JOYW1lOiAnU0VDVE9SIDAzIFx1MDBCNyBrV2ggT1VUUFVUJyxcbiAgICBtb2RlOiAncGVyY2VudF9vZl9udW1iZXInLFxuICAgIHByb21wdDogJzQ1JSBvZiAxMjAga1doJyxcbiAgICBzdWJMYWJlbDogJzEgQ0VMTCA9IDEga1doIFx1MDBCNyBDSEFSR0UgT1VUUFVUJyxcbiAgICB0YXJnZXRDZWxsczogNTQsXG4gICAgYmFzZU51bWJlcjogMTIwLFxuICAgIHBlcmNlbnRWYWx1ZTogNDUsXG4gICAgaGludDogJzUwJSBvZiAxMjAgaXMgNjA7IG1pbnVzIDUlICg2KSA9IDU0IGtXaCAoNTQgY2VsbHMpLicsXG4gIH0sXG5dO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vYnVua2VyX2JnbS5tcDMnLFxuICBjZWxsX29uOiAnYXNzZXRzL2F1ZGlvL2NlbGxfb24ud2F2JyxcbiAgY2VsbF9vZmY6ICdhc3NldHMvYXVkaW8vY2VsbF9vZmYud2F2JyxcbiAgcm93X2ZpbGw6ICdhc3NldHMvYXVkaW8vcm93X2ZpbGwud2F2JyxcbiAgY29uZHVpdF9sb2NrOiAnYXNzZXRzL2F1ZGlvL2NvbmR1aXRfbG9jay53YXYnLFxuICBicmVha2VyX3RyaXA6ICdhc3NldHMvYXVkaW8vYnJlYWtlcl90cmlwLndhdicsXG4gIGZ1c2VfcmVzZXQ6ICdhc3NldHMvYXVkaW8vZnVzZV9yZXNldC53YXYnLFxuICBib29zdGVyOiAnYXNzZXRzL2F1ZGlvL2Jvb3N0ZXIud2F2JyxcbiAgdW5kZXJjaGFyZ2U6ICdhc3NldHMvYXVkaW8vdW5kZXJjaGFyZ2Uud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby92aWN0b3J5LndhdicsXG59O1xuXG5jbGFzcyBWYXVsdEF1ZGlvIHtcbiAgcHJpdmF0ZSBtYW5hZ2VyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGluZ1Byb21pc2U6IFByb21pc2U8dm9pZD4gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tYW5hZ2VyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdwZXJjZW50X2dyaWRfdmF1bHRfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAyOCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1hbmFnZXIudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRpbmdQcm9taXNlKSB7XG4gICAgICB0aGlzLmxvYWRpbmdQcm9taXNlID0gdGhpcy5tYW5hZ2VyXG4gICAgICAgIC5sb2FkKFRSQUNLUylcbiAgICAgICAgLnRoZW4oKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICAgICAgfVxuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIC8vIEF1ZGlvIGxvYWQgZmFpbHVyZSBzaG91bGQgbmV2ZXIgYmxvY2sgZ2FtZXBsYXlcbiAgICAgICAgfSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmxvYWRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjI4LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheUNlbGxUb2dnbGUob246IGJvb2xlYW4sIGNoYXJnZWRDb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIC8vIFN1YnRsZSBhc2NlbmRpbmcgcGl0Y2ggYXMgYmFuayBjaGFyZ2VzIHVwIGZvciB0YWN0aWxlIGRyYWctcGFpbnQgZmVlZGJhY2tcbiAgICBjb25zdCBwaXRjaCA9IDAuODUgKyBNYXRoLm1pbigxMDAsIE1hdGgubWF4KDAsIGNoYXJnZWRDb3VudCkpICogMC4wMDY1O1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KG9uID8gJ2NlbGxfb24nIDogJ2NlbGxfb2ZmJywge1xuICAgICAgdm9sdW1lOiBvbiA/IDAuNTUgOiAwLjQyLFxuICAgICAgcmF0ZTogb24gPyBwaXRjaCA6IDAuOTYsXG4gICAgICBtaW5HYXBNczogMjIsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheVJvd0ZpbGwob246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngob24gPyAncm93X2ZpbGwnIDogJ2NlbGxfb2ZmJywge1xuICAgICAgdm9sdW1lOiAwLjYyLFxuICAgICAgcmF0ZTogb24gPyAxLjA1IDogMC44MixcbiAgICAgIG1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29uZHVpdExvY2soKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCdjb25kdWl0X2xvY2snLCB7IHZvbHVtZTogMC43OCwgbWluR2FwTXM6IDgwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlCcmVha2VyVHJpcCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2JyZWFrZXJfdHJpcCcsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUZ1c2VSZXNldCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5tYW5hZ2VyLnBsYXlTZngoJ2Z1c2VfcmVzZXQnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDgwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlCb29zdGVyKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgnYm9vc3RlcicsIHsgdm9sdW1lOiAwLjcsIG1pbkdhcE1zOiA4MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5VW5kZXJjaGFyZ2UoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWFuYWdlci5wbGF5U2Z4KCd1bmRlcmNoYXJnZScsIHsgdm9sdW1lOiAwLjY4LCBtaW5HYXBNczogMTAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlWaWN0b3J5KCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeCgndmljdG9yeScsIHsgdm9sdW1lOiAwLjgyLCBtaW5HYXBNczogMjAwIH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLm1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHZhdWx0QXVkaW8gPSBuZXcgVmF1bHRBdWRpbygpO1xuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdwZXJjZW50X2dyaWRfdmF1bHRfcmVjb3Jkcyc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RTdHJlYWs6IDAsXG4gIGNvbmR1aXRzQ2xlYXJlZDogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUmVjb3JkcygpOiBQcm9taXNlPFNhdmVEYXRhPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPiB8IG51bGw+KFNUT1JBR0VfS0VZLCBudWxsKTtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHtcbiAgICByZXR1cm4geyAuLi5ERUZBVUxUX1NBVkUgfTtcbiAgfVxuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCBOdW1iZXIocmF3LmhpZ2hTY29yZSkpIDogMCxcbiAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUocmF3LmJlc3RTdHJlYWspID8gTWF0aC5tYXgoMCwgTnVtYmVyKHJhdy5iZXN0U3RyZWFrKSkgOiAwLFxuICAgIGNvbmR1aXRzQ2xlYXJlZDogTnVtYmVyLmlzRmluaXRlKHJhdy5jb25kdWl0c0NsZWFyZWQpXG4gICAgICA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuY29uZHVpdHNDbGVhcmVkKSlcbiAgICAgIDogMCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVSZWNvcmRzKGRhdGE6IFNhdmVEYXRhKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgZGF0YSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBiaW5kQXV0b1NhdmUoZ2V0RGF0YTogKCkgPT4gU2F2ZURhdGEpOiAoKSA9PiB2b2lkIHtcbiAgcmV0dXJuIHJlZ2lzdGVyQXV0b1NhdmUoKCkgPT4gKHsgW1NUT1JBR0VfS0VZXTogZ2V0RGF0YSgpIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1CO0FBRVosTUFBTSxZQUFOLGNBQXdCLGNBQUFDLFFBQU8sTUFBTTtBQUFBLElBQzFDLGNBQWM7QUFDWixZQUFNLEVBQUUsS0FBSyxZQUFZLENBQUM7QUFBQSxJQUM1QjtBQUFBLElBRUEsVUFBZ0I7QUFDZCxXQUFLLEtBQUssTUFBTSxjQUFjLDBDQUEwQztBQUN4RSxXQUFLLEtBQUssWUFBWSxlQUFlLHNDQUFzQztBQUFBLFFBQ3pFLFlBQVk7QUFBQSxRQUNaLGFBQWE7QUFBQSxNQUNmLENBQUM7QUFDRCxXQUFLLEtBQUssWUFBWSxpQkFBaUIsd0NBQXdDO0FBQUEsUUFDN0UsWUFBWTtBQUFBLFFBQ1osYUFBYTtBQUFBLE1BQ2YsQ0FBQztBQUFBLElBQ0g7QUFBQSxJQUVBLFNBQWU7QUFFYixVQUFJLENBQUMsS0FBSyxTQUFTLE9BQU8sV0FBVyxHQUFHO0FBQ3RDLGNBQU0sU0FBUyxLQUFLLFNBQVMsYUFBYSxhQUFhLElBQUksRUFBRTtBQUM3RCxZQUFJLFFBQVE7QUFDVixnQkFBTSxNQUFNLE9BQU8sV0FBVztBQUM5QixnQkFBTSxPQUFPLElBQUkscUJBQXFCLElBQUksSUFBSSxHQUFHLElBQUksSUFBSSxFQUFFO0FBQzNELGVBQUssYUFBYSxHQUFHLHFCQUFxQjtBQUMxQyxlQUFLLGFBQWEsS0FBSyxzQkFBc0I7QUFDN0MsZUFBSyxhQUFhLEdBQUcsbUJBQW1CO0FBQ3hDLGNBQUksWUFBWTtBQUNoQixjQUFJLFNBQVMsR0FBRyxHQUFHLElBQUksRUFBRTtBQUN6QixpQkFBTyxRQUFRO0FBQUEsUUFDakI7QUFBQSxNQUNGO0FBRUEsWUFBTSxhQUFhLE1BQU07QUFDdkIsYUFBSyxNQUFNLE1BQU0sWUFBWTtBQUFBLE1BQy9CO0FBRUEsVUFBSSxTQUFTLFNBQVMsU0FBUyxNQUFNLE1BQU07QUFDekMsZ0JBQVEsSUFBSTtBQUFBLFVBQ1YsU0FBUyxNQUFNLEtBQUssa0JBQWtCO0FBQUEsVUFDdEMsU0FBUyxNQUFNLEtBQUssZ0JBQWdCO0FBQUEsVUFDcEMsU0FBUyxNQUFNO0FBQUEsUUFDakIsQ0FBQyxFQUNFLEtBQUssVUFBVSxFQUNmLE1BQU0sVUFBVTtBQUFBLE1BQ3JCLE9BQU87QUFDTCxtQkFBVztBQUFBLE1BQ2I7QUFBQSxJQUNGO0FBQUEsRUFDRjs7O0FDbkRBLE1BQUFDLGlCQUFtQjs7O0FDRVosTUFBTSxxQkFBeUM7QUFBQTtBQUFBLElBRXBEO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBO0FBQUEsSUFHQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQSxJQUNBO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixRQUFRO0FBQUEsTUFDUixZQUFZO0FBQUEsTUFDWixNQUFNO0FBQUEsTUFDTixRQUFRO0FBQUEsTUFDUixVQUFVO0FBQUEsTUFDVixhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLGFBQWE7QUFBQSxNQUNiLE1BQU07QUFBQSxJQUNSO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osUUFBUTtBQUFBLE1BQ1IsWUFBWTtBQUFBLE1BQ1osTUFBTTtBQUFBLE1BQ04sUUFBUTtBQUFBLE1BQ1IsVUFBVTtBQUFBLE1BQ1YsYUFBYTtBQUFBLE1BQ2IsTUFBTTtBQUFBLElBQ1I7QUFBQTtBQUFBLElBR0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLFFBQVE7QUFBQSxNQUNSLFlBQVk7QUFBQSxNQUNaLE1BQU07QUFBQSxNQUNOLFFBQVE7QUFBQSxNQUNSLFVBQVU7QUFBQSxNQUNWLGFBQWE7QUFBQSxNQUNiLFlBQVk7QUFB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
