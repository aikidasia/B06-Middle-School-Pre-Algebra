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

  // ../tmp/pf-build-phaser-shim-wdk3ZZ/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-wdk3ZZ/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio.ts
  var AUDIO_MANIFEST = {
    bgm: "assets/audio/bgm_dispatch.mp3",
    tick: "assets/audio/sfx_tick.wav",
    click: "assets/audio/sfx_click.wav",
    lock: "assets/audio/sfx_lock.wav",
    dispatch: "assets/audio/sfx_dispatch.wav",
    bonus: "assets/audio/sfx_bonus.wav",
    drain: "assets/audio/sfx_drain.wav",
    complete: "assets/audio/sfx_complete.wav",
    fail: "assets/audio/sfx_fail.wav"
  };
  var DispatchAudio = class {
    manager;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.65,
        muteStorageKey: "unit_rate_relay_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.manager.load(AUDIO_MANIFEST);
    }
    unlockAndStartBgm() {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.manager.unlock();
      this.manager.playSfx(key, {
        volume: opts?.volume ?? 0.75,
        rate: opts?.rate ?? 1,
        jitter: key === "tick" ? 0.04 : 0
      });
    }
    toggleMute() {
      this.manager.unlock();
      const muted = this.manager.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 400 });
      }
      return muted;
    }
    isMuted() {
      return this.manager.isMuted();
    }
    dispose() {
      this.manager.dispose();
    }
  };

  // src/data/legs.ts
  var RELAY_CITIES = [
    "PACIFIC HUB",
    "SIERRA PASS",
    "DESERT RELAY",
    "CANYON RIDGE",
    "PLAINS DEPOT",
    "RIVER CROSSING",
    "METRO CORRIDOR",
    "ATLANTIC PORT",
    "COASTAL TERMINAL"
  ];
  var TOTAL_LEGS = 8;
  var PACK_NAMES_A = [
    "Aero-Crate Alpha",
    "Titan-Pod S1",
    "Vanguard Case",
    "Helios Pack"
  ];
  var PACK_NAMES_B = [
    "Bulk-Pack Beta",
    "Strato-Box M2",
    "Meridian Crate",
    "Apex Canister"
  ];
  var DRONE_NAMES_A = [
    "Falcon-X4",
    "Zephyr-Jet",
    "Nova-Wing A1",
    "Pulse-Runner"
  ];
  var DRONE_NAMES_B = [
    "Stratos-V2",
    "Kestrel-GT",
    "Comet-Rig B9",
    "Vortex-Dash"
  ];
  var PAIR_POOL = [
    // Tier 1: Clean integers, small denominators (2..5)
    { type: "price", tier: 1, q1: 3, r1: 6, q2: 4, r2: 7 },
    { type: "price", tier: 1, q1: 2, r1: 9, q2: 5, r2: 8 },
    { type: "price", tier: 1, q1: 4, r1: 5, q2: 3, r2: 6 },
    { type: "price", tier: 1, q1: 5, r1: 4, q2: 3, r2: 5 },
    { type: "speed", tier: 1, q1: 3, r1: 60, q2: 4, r2: 55 },
    { type: "speed", tier: 1, q1: 2, r1: 75, q2: 4, r2: 80 },
    { type: "speed", tier: 1, q1: 5, r1: 50, q2: 3, r2: 60 },
    { type: "speed", tier: 1, q1: 4, r1: 65, q2: 2, r2: 70 },
    // Tier 2: Halves/quarters & medium denominators (3..8)
    { type: "price", tier: 2, q1: 4, r1: 4.5, q2: 6, r2: 4 },
    { type: "price", tier: 2, q1: 6, r1: 3.5, q2: 4, r2: 4.25 },
    { type: "price", tier: 2, q1: 5, r1: 6.4, q2: 8, r2: 5.75 },
    { type: "price", tier: 2, q1: 4, r1: 7.25, q2: 6, r2: 6.5 },
    { type: "speed", tier: 2, q1: 4, r1: 68, q2: 5, r2: 64 },
    { type: "speed", tier: 2, q1: 6, r1: 72, q2: 4, r2: 75 },
    { type: "speed", tier: 2, q1: 5, r1: 82, q2: 3, r2: 78 },
    { type: "speed", tier: 2, q1: 8, r1: 58, q2: 6, r2: 62 },
    // Tier 3: Closer margins & larger denominators (5..12)
    { type: "price", tier: 3, q1: 8, r1: 3.25, q2: 6, r2: 3.5 },
    { type: "price", tier: 3, q1: 10, r1: 4.6, q2: 8, r2: 4.75 },
    { type: "price", tier: 3, q1: 12, r1: 2.75, q2: 9, r2: 3 },
    { type: "price", tier: 3, q1: 8, r1: 5.5, q2: 12, r2: 5.25 },
    { type: "speed", tier: 3, q1: 8, r1: 74, q2: 6, r2: 71 },
    { type: "speed", tier: 3, q1: 10, r1: 86, q2: 8, r2: 88 },
    { type: "speed", tier: 3, q1: 9, r1: 64, q2: 7, r2: 66 },
    { type: "speed", tier: 3, q1: 12, r1: 78, q2: 8, r2: 76 }
  ];
  function round2(n) {
    return Math.round(n * 100) / 100;
  }
  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }
  function generateRelayLegs() {
    const legs = [];
    const usedKeys = /* @__PURE__ */ new Set();
    for (let i = 0; i < TOTAL_LEGS; i++) {
      const type = i % 2 === 0 ? "price" : "speed";
      const tier = i < 2 ? 1 : i < 5 ? 2 : 3;
      const candidates = shuffle(
        PAIR_POOL.filter((p) => p.type === type && p.tier === tier)
      );
      let chosen = candidates.find(
        (p) => !usedKeys.has(`${p.type}-${p.q1}-${p.r1}-${p.q2}-${p.r2}`)
      );
      if (!chosen) {
        chosen = candidates[0];
      }
      usedKeys.add(`${chosen.type}-${chosen.q1}-${chosen.r1}-${chosen.q2}-${chosen.r2}`);
      const swap = Math.random() < 0.5;
      const leftQ = swap ? chosen.q2 : chosen.q1;
      const leftR = swap ? chosen.r2 : chosen.r1;
      const rightQ = swap ? chosen.q1 : chosen.q2;
      const rightR = swap ? chosen.r1 : chosen.r2;
      const nameIdx = Math.floor(i / 2) % 4;
      const nameA = type === "price" ? PACK_NAMES_A[nameIdx] : DRONE_NAMES_A[nameIdx];
      const nameB = type === "price" ? PACK_NAMES_B[nameIdx] : DRONE_NAMES_B[nameIdx];
      const optionA = {
        id: "A",
        name: nameA,
        quantity: leftQ,
        unitRate: round2(leftR),
        totalValue: round2(leftQ * leftR)
      };
      const optionB = {
        id: "B",
        name: nameB,
        quantity: rightQ,
        unitRate: round2(rightR),
        totalValue: round2(rightQ * rightR)
      };
      const winner = type === "price" ? optionA.unitRate < optionB.unitRate ? "A" : "B" : optionA.unitRate > optionB.unitRate ? "A" : "B";
      legs.push({
        index: i,
        type,
        fromCity: RELAY_CITIES[i],
        toCity: RELAY_CITIES[i + 1],
        optionA,
        optionB,
        winner
      });
    }
    return legs;
  }
  function formatMoney(amount) {
    const rounded = round2(amount);
    return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
  }
  function formatRate(type, rate) {
    const rounded = round2(rate);
    if (type === "price") {
      return `$${rounded.toFixed(2)} / kg`;
    }
    const num = Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(1);
    return `${num} km/hr`;
  }
  function formatOffer(type, totalValue, quantity) {
    if (type === "price") {
      return `${formatMoney(totalValue)} for ${quantity} kg`;
    }
    const dist = Number.isInteger(totalValue) ? `${totalValue}` : totalValue.toFixed(1);
    return `${dist} km in ${quantity} hr`;
  }

  // src/scenes/DispatchScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var DispatchScene = class extends import_phaser.default.Scene {
    bg;
    coordinator;
    drone;
    trackGfx;
    fxGfx;
    nodeLabels = [];
    ambientParticles = [];
    burstParticles = [];
    elapsed = 0;
    currentLegProgress = 0;
    // 0..TOTAL_LEGS
    targetLegProgress = 0;
    flashColor = 2286544;
    flashAlpha = 0;
    droneSputter = 0;
    trackY = 98;
    trackLeft = 90;
    trackRight = 1190;
    readyCallback;
    onResizeBound;
    constructor() {
      super({ key: "DispatchScene" });
    }
    setReadyCallback(cb) {
      this.readyCallback = cb;
    }
    preload() {
      if (!this.textures.exists("bg_command")) {
        this.load.image("bg_command", "assets/backgrounds/command_center.png");
      }
      if (!this.textures.exists("coordinator")) {
        this.load.image("coordinator", "assets/sprites/coordinator.png");
      }
      if (!this.textures.exists("drone_map")) {
        this.load.image("drone_map", "assets/sprites/delivery_drone.png");
      }
    }
    create() {
      this.elapsed = 0;
      this.flashAlpha = 0;
      this.droneSputter = 0;
      this.burstParticles = [];
      this.nodeLabels = [];
      const w = this.scale.width;
      const h = this.scale.height;
      this.bg = this.add.image(w / 2, h / 2, "bg_command").setDepth(0);
      this.fxGfx = this.add.graphics().setDepth(2);
      this.coordinator = this.add.image(w / 2, h, "coordinator").setOrigin(0.5, 1).setDepth(3).setAlpha(0.92);
      this.trackGfx = this.add.graphics().setDepth(5);
      for (let i = 0; i <= TOTAL_LEGS; i++) {
        const shortName = i === 0 ? "START" : i === TOTAL_LEGS ? "FINISH" : `LEG ${i}`;
        const lbl = this.add.text(0, 0, shortName, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "10px",
          color: "#8fb4c4"
        }).setOrigin(0.5, 0).setDepth(6);
        this.nodeLabels.push(lbl);
      }
      this.drone = this.add.image(0, 0, "drone_map").setOrigin(0.5, 0.5).setDepth(7);
      this.ambientParticles = [];
      for (let i = 0; i < 34; i++) {
        this.ambientParticles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 18,
          vy: -8 - Math.random() * 18,
          size: 1.5 + Math.random() * 2.5,
          alpha: 0.15 + Math.random() * 0.35,
          color: Math.random() < 0.8 ? 2286544 : 16758840
        });
      }
      this.layout(w, h);
      this.onResizeBound = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
          this.onResizeBound = void 0;
        }
      });
      if (this.readyCallback) {
        this.readyCallback();
      }
    }
    layout(w, h) {
      if (!this.bg || !this.coordinator || !this.drone) return;
      const bgTex = this.textures.get("bg_command").getSourceImage();
      if (bgTex && bgTex.width && bgTex.height) {
        const scale = Math.max(w / bgTex.width, h / bgTex.height);
        this.bg.setPosition(w / 2, h / 2).setScale(scale);
      }
      const compact = h <= 480;
      this.trackY = compact ? 74 : 106;
      const marginX = Math.max(48, Math.min(130, w * 0.08));
      this.trackLeft = marginX;
      this.trackRight = w - marginX;
      const coordHeight = compact ? h * 0.32 : Math.min(240, h * 0.34);
      const coordScale = coordHeight / 512;
      this.coordinator.setPosition(w / 2, h + 14).setScale(coordScale).setAlpha(compact ? 0.5 : 0.88);
      const droneScale = compact ? 0.24 : 0.32;
      this.drone.setScale(droneScale);
      for (let i = 0; i <= TOTAL_LEGS; i++) {
        const t = i / TOTAL_LEGS;
        const nx = import_phaser.default.Math.Linear(this.trackLeft, this.trackRight, t);
        const lbl = this.nodeLabels[i];
        if (lbl) {
          lbl.setPosition(nx, this.trackY + (compact ? 11 : 14));
          lbl.setVisible(!compact || i === 0 || i === TOTAL_LEGS || i === Math.round(this.targetLegProgress));
        }
      }
    }
    resetTrack() {
      this.currentLegProgress = 0;
      this.targetLegProgress = 0;
      this.flashAlpha = 0;
      this.droneSputter = 0;
      this.burstParticles = [];
    }
    advanceDrone(legIndexAfter, perfect) {
      this.targetLegProgress = import_phaser.default.Math.Clamp(legIndexAfter, 0, TOTAL_LEGS);
      this.flashColor = perfect ? 16758840 : 2286544;
      this.flashAlpha = perfect ? 0.32 : 0.2;
      const droneX = this.getTrackX(this.currentLegProgress);
      this.spawnBurst(droneX, this.trackY, perfect ? 16758840 : 2286544, perfect ? 28 : 18);
    }
    triggerDrain(legIndexAfter) {
      this.targetLegProgress = import_phaser.default.Math.Clamp(legIndexAfter, 0, TOTAL_LEGS);
      this.flashColor = 16735086;
      this.flashAlpha = 0.28;
      this.droneSputter = 0.55;
      const droneX = this.getTrackX(this.currentLegProgress);
      this.spawnBurst(droneX, this.trackY, 16735086, 20);
    }
    getDronePosition() {
      return {
        x: Math.round(this.drone?.x ?? 0),
        y: Math.round(this.drone?.y ?? 0)
      };
    }
    getTrackX(progress) {
      const t = import_phaser.default.Math.Clamp(progress / TOTAL_LEGS, 0, 1);
      return import_phaser.default.Math.Linear(this.trackLeft, this.trackRight, t);
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 140;
        this.burstParticles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.4,
          size: 2 + Math.random() * 3.5,
          color
        });
      }
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsed += clampedDt;
      const w = this.scale.width;
      const h = this.scale.height;
      const diff = this.targetLegProgress - this.currentLegProgress;
      if (Math.abs(diff) > 2e-3) {
        this.currentLegProgress += diff * Math.min(1, clampedDt * 4.2);
        if (Math.random() < 0.75) {
          this.burstParticles.push({
            x: this.getTrackX(this.currentLegProgress) - 22,
            y: this.trackY + (Math.random() - 0.5) * 6,
            vx: -50 - Math.random() * 45,
            vy: (Math.random() - 0.5) * 18,
            life: 0,
            maxLife: 0.25 + Math.random() * 0.2,
            size: 2 + Math.random() * 2.5,
            color: 2286544
          });
        }
      } else {
        this.currentLegProgress = this.targetLegProgress;
      }
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.7);
      }
      if (this.droneSputter > 0) {
        this.droneSputter = Math.max(0, this.droneSputter - clampedDt);
      }
      if (this.coordinator) {
        const bob = Math.sin(this.elapsed * 2.2) * 3;
        this.coordinator.y = h + 14 + bob;
      }
      if (this.drone) {
        const dx = this.getTrackX(this.currentLegProgress);
        const sputterY = this.droneSputter > 0 ? Math.sin(this.elapsed * 42) * 5 : 0;
        const hoverY = Math.sin(this.elapsed * 4) * 3.5;
        this.drone.setPosition(dx, this.trackY - 4 + hoverY + sputterY);
        this.drone.setRotation(
          this.droneSputter > 0 ? Math.sin(this.elapsed * 30) * 0.14 : Math.abs(diff) > 0.05 ? 0.06 : Math.sin(this.elapsed * 2.5) * 0.025
        );
      }
      for (const p of this.ambientParticles) {
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < -10) p.x = w + 10;
        if (p.x > w + 10) p.x = -10;
      }
      for (let i = this.burstParticles.length - 1; i >= 0; i--) {
        const b = this.burstParticles[i];
        b.life += clampedDt;
        if (b.life >= b.maxLife) {
          this.burstParticles.splice(i, 1);
          continue;
        }
        b.x += b.vx * clampedDt;
        b.y += b.vy * clampedDt;
        b.vx *= 0.96;
        b.vy *= 0.96;
      }
      this.renderEffects(w, h);
      this.renderTrack();
    }
    renderEffects(w, h) {
      this.fxGfx.clear();
      this.fxGfx.fillStyle(265495, 0.34);
      this.fxGfx.fillRect(0, 0, w, h);
      const scanY = this.elapsed * 55 % (h + 80) - 40;
      this.fxGfx.fillStyle(2286544, 0.045);
      this.fxGfx.fillRect(0, scanY, w, 2);
      for (const p of this.ambientParticles) {
        this.fxGfx.fillStyle(p.color, p.alpha);
        this.fxGfx.fillCircle(p.x, p.y, p.size);
      }
      for (const b of this.burstParticles) {
        const t = 1 - b.life / b.maxLife;
        this.fxGfx.fillStyle(b.color, t * 0.85);
        this.fxGfx.fillCircle(b.x, b.y, b.size * t);
      }
      if (this.flashAlpha > 5e-3) {
        this.fxGfx.fillStyle(this.flashColor, this.flashAlpha);
        this.fxGfx.fillRect(0, 0, w, h);
      }
    }
    renderTrack() {
      this.trackGfx.clear();
      const left = this.trackLeft;
      const right = this.trackRight;
      const y = this.trackY;
      const span = right - left;
      this.trackGfx.fillStyle(398113, 0.78);
      this.trackGfx.fillRoundedRect(left - 24, y - 20, span + 48, 46, 12);
      this.trackGfx.lineStyle(1, 2286544, 0.32);
      this.trackGfx.strokeRoundedRect(left - 24, y - 20, span + 48, 46, 12);
      this.trackGfx.lineStyle(3, 1917015, 0.9);
      this.trackGfx.beginPath();
      this.trackGfx.moveTo(left, y);
      this.trackGfx.lineTo(right, y);
      this.trackGfx.strokePath();
      const droneX = this.getTrackX(this.currentLegProgress);
      this.trackGfx.lineStyle(4, 2286544, 0.95);
      this.trackGfx.beginPath();
      this.trackGfx.moveTo(left, y);
      this.trackGfx.lineTo(droneX, y);
      this.trackGfx.strokePath();
      const completedIdx = Math.floor(this.currentLegProgress + 0.05);
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 5);
      for (let i = 0; i <= TOTAL_LEGS; i++) {
        const nx = this.getTrackX(i);
        const isDone = i <= completedIdx;
        const isNext = i === Math.min(TOTAL_LEGS, completedIdx + 1);
        if (isNext) {
          this.trackGfx.fillStyle(16758840, 0.25 + pulse * 0.25);
          this.trackGfx.fillCircle(nx, y, 10 + pulse * 3);
        }
        this.trackGfx.fillStyle(isDone ? 2286544 : isNext ? 16758840 : 1058876, 1);
        this.trackGfx.fillCircle(nx, y, isDone || isNext ? 5.5 : 4.5);
        this.trackGfx.lineStyle(1.5, isDone ? 15398907 : isNext ? 16766330 : 3893118, 1);
        this.trackGfx.strokeCircle(nx, y, isDone || isNext ? 5.5 : 4.5);
        const lbl = this.nodeLabels[i];
        if (lbl) {
          lbl.setColor(isDone ? "#22e3d0" : isNext ? "#ffb838" : "#7ea2b3");
          if (i === Math.min(TOTAL_LEGS, completedIdx + 1) && i < RELAY_CITIES.length) {
            lbl.setText(RELAY_CITIES[i].split(" ")[0]);
          }
        }
      }
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
  };

  // src/ui/DispatchUI.ts
  var ARC_CIRCUMFERENCE = 2 * Math.PI * 24;
  var DispatchUI = class {
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.hudTop = this.mustGet("hud-top");
      this.hudLeg = this.mustGet("hud-leg");
      this.hudRoute = this.mustGet("hud-route");
      this.hudBudget = this.mustGet("hud-budget");
      this.hudBudgetBar = this.mustGet("hud-budget-bar");
      this.hudScore = this.mustGet("hud-score");
      this.btnMute = this.mustGet("btn-mute");
      this.promptBar = this.mustGet("prompt-bar");
      this.promptTag = this.mustGet("prompt-tag");
      this.promptText = this.mustGet("prompt-text");
      this.boardsContainer = this.mustGet("boards-container");
      this.bonusStrip = this.mustGet("bonus-strip");
      this.overlayTitle = this.mustGet("overlay-title");
      this.titleBest = this.mustGet("title-best");
      this.btnStart = this.mustGet("btn-start");
      this.overlayFeedback = this.mustGet("overlay-feedback");
      this.feedbackCard = this.mustGet("feedback-card");
      this.fbEyebrow = this.mustGet("fb-eyebrow");
      this.fbTitle = this.mustGet("fb-title");
      this.fbDesc = this.mustGet("fb-desc");
      this.fbBoxA = this.mustGet("fb-box-a");
      this.fbBoxB = this.mustGet("fb-box-b");
      this.fbMathA = this.mustGet("fb-math-a");
      this.fbMathB = this.mustGet("fb-math-b");
      this.btnNextLeg = this.mustGet("btn-next-leg");
      this.overlaySummary = this.mustGet("overlay-summary");
      this.summaryCard = this.mustGet("summary-card");
      this.sumEyebrow = this.mustGet("sum-eyebrow");
      this.sumTitle = this.mustGet("sum-title");
      this.sumDesc = this.mustGet("sum-desc");
      this.sumBudget = this.mustGet("sum-budget");
      this.sumAccuracy = this.mustGet("sum-accuracy");
      this.sumScore = this.mustGet("sum-score");
      this.sumBonuses = this.mustGet("sum-bonuses");
      this.btnRestart = this.mustGet("btn-restart");
      this.boards = {
        A: this.bindBoard("a", "A"),
        B: this.bindBoard("b", "B")
      };
      this.btnStart.addEventListener("click", () => this.callbacks.onStart());
      this.btnNextLeg.addEventListener("click", () => this.callbacks.onNextLeg());
      this.btnRestart.addEventListener("click", () => this.callbacks.onRestart());
      this.btnMute.addEventListener("click", () => this.callbacks.onToggleMute());
      for (const src of [
        "assets/sprites/cargo_pack.png",
        "assets/sprites/cargo_pack_b.png",
        "assets/sprites/delivery_drone.png",
        "assets/sprites/delivery_drone_b.png"
      ]) {
        const img = new Image();
        img.src = src;
      }
    }
    callbacks;
    hudTop;
    hudLeg;
    hudRoute;
    hudBudget;
    hudBudgetBar;
    hudScore;
    btnMute;
    promptBar;
    promptTag;
    promptText;
    boardsContainer;
    bonusStrip;
    overlayTitle;
    titleBest;
    btnStart;
    overlayFeedback;
    feedbackCard;
    fbEyebrow;
    fbTitle;
    fbDesc;
    fbBoxA;
    fbBoxB;
    fbMathA;
    fbMathB;
    btnNextLeg;
    overlaySummary;
    summaryCard;
    sumEyebrow;
    sumTitle;
    sumDesc;
    sumBudget;
    sumAccuracy;
    sumScore;
    sumBonuses;
    btnRestart;
    boards;
    mustGet(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    bindBoard(suffix, side) {
      const el = this.mustGet(`board-${suffix}`);
      const icon = this.mustGet(`icon-${suffix}`);
      const name = this.mustGet(`name-${suffix}`);
      const lock = this.mustGet(`lock-${suffix}`);
      const offer = this.mustGet(`offer-${suffix}`);
      const arc = document.getElementById(`arc-${suffix}`);
      const arcTxt = document.getElementById(`arc-txt-${suffix}`);
      const rateLbl = this.mustGet(`rate-lbl-${suffix}`);
      const rateVal = this.mustGet(`rate-val-${suffix}`);
      const formula = this.mustGet(`formula-${suffix}`);
      const slider = this.mustGet(`slider-${suffix}`);
      const minus = this.mustGet(`minus-${suffix}`);
      const plus = this.mustGet(`plus-${suffix}`);
      const tickMin = this.mustGet(`tick-min-${suffix}`);
      const tickMax = this.mustGet(`tick-max-${suffix}`);
      const dispatchBtn = this.mustGet(`dispatch-${suffix}`);
      slider.addEventListener("input", () => {
        this.callbacks.onDialChange(side, Number(slider.value));
      });
      minus.addEventListener("click", () => {
        const next = Math.max(1, Number(slider.value) - 1);
        this.callbacks.onDialChange(side, next);
      });
      plus.addEventListener("click", () => {
        const max = Number(slider.max);
        const next = Math.min(max, Number(slider.value) + 1);
        this.callbacks.onDialChange(side, next);
      });
      dispatchBtn.addEventListener("click", () => {
        this.callbacks.onDispatch(side);
      });
      return {
        el,
        icon,
        name,
        lock,
        offer,
        arc,
        arcTxt,
        rateLbl,
        rateVal,
        formula,
        slider,
        minus,
        plus,
        tickMin,
        tickMax,
        dispatchBtn
      };
    }
    setMutedIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showTitle(stats) {
      this.overlayTitle.classList.remove("hidden");
      this.overlayFeedback.classList.add("hidden");
      this.overlaySummary.classList.add("hidden");
      this.hudTop.classList.add("hidden");
      this.promptBar.classList.add("hidden");
      this.boardsContainer.classList.add("hidden");
      this.bonusStrip.classList.add("hidden");
      if (stats.bestScore > 0) {
        this.titleBest.textContent = `BEST SCORE: ${stats.bestScore}  \u2022  BEST BUDGET: $${stats.bestBudget}  \u2022  RELAYS: ${stats.relaysCompleted}`;
        this.titleBest.classList.remove("hidden");
      } else {
        this.titleBest.classList.add("hidden");
      }
    }
    showPlaying() {
      this.overlayTitle.classList.add("hidden");
      this.overlayFeedback.classList.add("hidden");
      this.overlaySummary.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.promptBar.classList.remove("hidden");
      this.boardsContainer.classList.remove("hidden");
      this.bonusStrip.classList.remove("hidden");
    }
    updateHud(legIndex, leg, budget, maxBudget, score) {
      this.hudLeg.textContent = `${Math.min(legIndex + 1, TOTAL_LEGS)} / ${TOTAL_LEGS}`;
      this.hudRoute.textContent = `${leg.fromCity.split(" ")[0]} \u2192 ${leg.toCity.split(" ")[0]}`;
      this.hudBudget.textContent = `$${budget}`;
      this.hudScore.textContent = `${score}`;
      const pct = Math.max(0, Math.min(100, budget / maxBudget * 100));
      this.hudBudgetBar.style.width = `${pct}%`;
      this.hudBudgetBar.classList.remove("warn", "danger");
      this.hudBudget.classList.remove("teal", "amber", "coral");
      if (budget <= 30) {
        this.hudBudgetBar.classList.add("danger");
        this.hudBudget.classList.add("coral");
      } else if (budget <= 60) {
        this.hudBudgetBar.classList.add("warn");
        this.hudBudget.classList.add("amber");
      } else {
        this.hudBudget.classList.add("teal");
      }
    }
    renderLeg(leg, dialA, dialB) {
      const isPrice = leg.type === "price";
      this.promptTag.textContent = isPrice ? "SUPPLY PACKS" : "DELIVERY DRONES";
      this.promptTag.classList.toggle("speed", !isPrice);
      this.promptText.textContent = isPrice ? "PICK THE BETTER BUY \u2014 Lowest Cost per Kilogram ($/kg)" : "PICK THE FASTEST DRONE \u2014 Highest Speed per Hour (km/hr)";
      this.setupBoard("A", leg, leg.optionA, dialA);
      this.setupBoard("B", leg, leg.optionB, dialB);
      this.updateBonusHint(dialA === 1 && dialB === 1);
    }
    setupBoard(side, leg, opt, dialVal) {
      const b = this.boards[side];
      const isPrice = leg.type === "price";
      const unit = isPrice ? "kg" : "hr";
      b.el.classList.remove("winner-flash", "wrong-flash");
      b.icon.src = isPrice ? side === "A" ? "assets/sprites/cargo_pack.png" : "assets/sprites/cargo_pack_b.png" : side === "A" ? "assets/sprites/delivery_drone.png" : "assets/sprites/delivery_drone_b.png";
      b.name.textContent = opt.name;
      b.offer.textContent = formatOffer(leg.type, opt.totalValue, opt.quantity);
      b.slider.min = "1";
      b.slider.max = String(opt.quantity);
      b.slider.value = String(dialVal);
      b.tickMin.textContent = `1 ${unit} (UNIT)`;
      b.tickMax.textContent = `${opt.quantity} ${unit}`;
      b.dispatchBtn.textContent = `DISPATCH ${side}`;
      b.dispatchBtn.disabled = false;
      this.updateDialVisual(side, leg, opt, dialVal);
    }
    updateDialVisual(side, leg, opt, dialVal) {
      const b = this.boards[side];
      const isPrice = leg.type === "price";
      const unit = isPrice ? "kg" : "hr";
      const isNormalized = dialVal === 1;
      b.slider.value = String(dialVal);
      b.minus.disabled = dialVal <= 1;
      b.plus.disabled = dialVal >= opt.quantity;
      const ratio = dialVal / opt.quantity;
      const offset = ARC_CIRCUMFERENCE * (1 - ratio);
      b.arc.style.strokeDashoffset = `${offset.toFixed(1)}`;
      b.arc.style.stroke = isNormalized ? "#ffb838" : side === "A" ? "#22e3d0" : "#62d4ff";
      b.arcTxt.textContent = `${dialVal}`;
      const scaledVal = Math.round(opt.unitRate * dialVal * 100) / 100;
      if (isNormalized) {
        b.el.classList.add("normalized");
        b.lock.classList.add("locked");
        b.lock.textContent = "PER-1 LOCKED \u2713";
        b.rateLbl.textContent = isPrice ? "UNIT PRICE (PER 1 KG)" : "UNIT SPEED (PER 1 HR)";
        b.rateVal.textContent = formatRate(leg.type, opt.unitRate);
        b.formula.textContent = isPrice ? `${formatMoney(opt.totalValue)} \xF7 ${opt.quantity} = ${formatRate(leg.type, opt.unitRate)}` : `${opt.totalValue} \xF7 ${opt.quantity} = ${formatRate(leg.type, opt.unitRate)}`;
      } else {
        b.el.classList.remove("normalized");
        b.lock.classList.remove("locked");
        b.lock.textContent = `DIAL TO 1 ${unit.toUpperCase()}`;
        b.rateLbl.textContent = `SCALED FOR ${dialVal} ${unit.toUpperCase()}`;
        b.rateVal.textContent = isPrice ? formatMoney(scaledVal) : `${Number.isInteger(scaledVal) ? scaledVal : scaledVal.toFixed(1)} km`;
        b.formula.textContent = `Slide to 1 ${unit} to normalize`;
      }
    }
    updateBonusHint(bothNormalized) {
      this.bonusStrip.classList.toggle("ready", bothNormalized);
      this.bonusStrip.textContent = bothNormalized ? "\u2605 PERFECT RATE READY \u2014 Both boards normalized! Pick the winner for +$10 Budget Bonus!" : "Dial both boards to 1 for a +$10 Perfect Rate Bonus \u2014 or dispatch directly!";
    }
    showFeedback(outcome, isLastOrFailed) {
      const { leg, picked, correct, perfectRateBonus, budgetDelta } = outcome;
      this.boards.A.dispatchBtn.disabled = true;
      this.boards.B.dispatchBtn.disabled = true;
      this.boards[picked].el.classList.add(correct ? "winner-flash" : "wrong-flash");
      this.feedbackCard.classList.remove("alert", "gold");
      if (correct) {
        this.feedbackCard.classList.toggle("gold", perfectRateBonus);
        this.fbEyebrow.textContent = perfectRateBonus ? "PERFECT UNIT RATE" : "DISPATCH CONFIRMED";
        this.fbTitle.textContent = perfectRateBonus ? `PERFECT RATE! +$${budgetDelta} BONUS` : "FAST DISPATCH!";
        this.fbDesc.textContent = leg.type === "price" ? `Option ${leg.winner} has the lower cost per kilogram.` : `Option ${leg.winner} has the higher speed per hour.`;
      } else {
        this.feedbackCard.classList.add("alert");
        this.fbEyebrow.textContent = "INEFFICIENT DISPATCH";
        this.fbTitle.textContent = `BUDGET DRAIN ${budgetDelta < 0 ? `-$${Math.abs(budgetDelta)}` : "$0"}`;
        this.fbDesc.textContent = leg.type === "price" ? `Option ${leg.winner} was the better buy (lower $/kg). Compare both per-1 unit rates below:` : `Option ${leg.winner} was faster (higher km/hr). Compare both per-1 unit rates below:`;
      }
      const optA = leg.optionA;
      const optB = leg.optionB;
      const unit = leg.type === "price" ? "kg" : "hr";
      this.fbMathA.textContent = leg.type === "price" ? `${formatMoney(optA.totalValue)} \xF7 ${optA.quantity} ${unit} = ${formatRate(leg.type, optA.unitRate)}` : `${optA.totalValue} km \xF7 ${optA.quantity} ${unit} = ${formatRate(leg.type, optA.unitRate)}`;
      this.fbMathB.textContent = leg.type === "price" ? `${formatMoney(optB.totalValue)} \xF7 ${optB.quantity} ${unit} = ${formatRate(leg.type, optB.unitRate)}` : `${optB.totalValue} km \xF7 ${optB.quantity} ${unit} = ${formatRate(leg.type, optB.unitRate)}`;
      this.fbBoxA.classList.remove("win", "lose");
      this.fbBoxB.classList.remove("win", "lose");
      this.fbBoxA.classList.add(leg.winner === "A" ? "win" : "lose");
      this.fbBoxB.classList.add(leg.winner === "B" ? "win" : "lose");
      this.btnNextLeg.textContent = isLastOrFailed ? "VIEW REPORT \u2192" : "NEXT LEG \u2192";
      this.overlayFeedback.classList.remove("hidden");
    }
    showSummary(victory, budget, correctCount, totalAttempted, perfectBonuses, score, stats) {
      this.overlayFeedback.classList.add("hidden");
      this.overlayTitle.classList.add("hidden");
      this.summaryCard.classList.remove("alert", "gold");
      if (victory) {
        this.summaryCard.classList.add("gold");
        this.sumEyebrow.textContent = "CROSS-COUNTRY RELAY COMPLETE";
        this.sumTitle.textContent = "MISSION COMPLETE";
        this.sumDesc.textContent = "All 8 courier sectors cleared! Your unit-rate precision kept the relay on budget and on schedule.";
        this.btnRestart.textContent = "PLAY AGAIN";
      } else {
        this.summaryCard.classList.add("alert");
        this.sumEyebrow.textContent = "DISPATCH BUDGET DEPLETED";
        this.sumTitle.textContent = "OUT OF BUDGET";
        this.sumDesc.textContent = "Your courier funds ran out before reaching the Coastal Terminal. Dial both offers to 1 to compare unit rates!";
        this.btnRestart.textContent = "RETRY RELAY";
      }
      this.sumBudget.textContent = `$${budget}`;
      this.sumAccuracy.textContent = `${correctCount} / ${Math.max(1, totalAttempted)}`;
      this.sumScore.textContent = `${score}`;
      this.sumBonuses.textContent = `Perfect Rate Bonuses: ${perfectBonuses}  \u2022  Best Score: ${stats.bestScore}`;
      this.overlaySummary.classList.remove("hidden");
    }
  };

  // src/main.ts
  var STARTING_BUDGET = 100;
  var MAX_BUDGET = 120;
  var PERFECT_BONUS = 10;
  var WRONG_PENALTY = 30;
  var STATS_KEY = "unit_rate_relay_stats";
  var DEFAULT_STATS = {
    schemaVersion: 1,
    bestScore: 0,
    bestBudget: 0,
    relaysCompleted: 0
  };
  var UnitRateRelayApp = class {
    phaserGame;
    scene;
    ui;
    audio;
    screen = "title";
    legs = [];
    legIndex = 0;
    budget = STARTING_BUDGET;
    score = 0;
    correctCount = 0;
    attemptedCount = 0;
    perfectBonuses = 0;
    dialA = 1;
    dialB = 1;
    paused = false;
    stats = { ...DEFAULT_STATS };
    autoAdvanceTimer = null;
    lastGamepadButtons = [];
    constructor() {
      this.audio = new DispatchAudio();
    }
    async init() {
      try {
        await document.fonts.ready;
      } catch {
      }
      await this.hydrateStats();
      void this.audio.preload();
      this.scene = new DispatchScene();
      this.ui = new DispatchUI({
        onStart: () => this.startGame(),
        onDialChange: (side, value) => this.setDial(side, value),
        onDispatch: (side) => this.pickOption(side),
        onNextLeg: () => this.nextLeg(),
        onRestart: () => this.startGame(),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.setMutedIcon(muted);
        }
      });
      this.ui.setMutedIcon(this.audio.isMuted());
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-root",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#07111c",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [this.scene]
      });
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.bindKeyboard();
      this.startGamepadPolling();
      this.registerWindowHandle();
      registerAutoSave(() => ({ [STATS_KEY]: this.stats }), { intervalMs: 15e3 });
      this.ui.showTitle(this.stats);
    }
    async hydrateStats() {
      const raw = await loadState(STATS_KEY, DEFAULT_STATS);
      this.stats = {
        schemaVersion: 1,
        bestScore: Number.isFinite(raw?.bestScore) ? Number(raw.bestScore) : 0,
        bestBudget: Number.isFinite(raw?.bestBudget) ? Number(raw.bestBudget) : 0,
        relaysCompleted: Number.isFinite(raw?.relaysCompleted) ? Number(raw.relaysCompleted) : 0
      };
    }
    persistStats() {
      void saveState(STATS_KEY, this.stats);
    }
    clearAutoAdvance() {
      if (this.autoAdvanceTimer !== null) {
        window.clearTimeout(this.autoAdvanceTimer);
        this.autoAdvanceTimer = null;
      }
    }
    startGame() {
      this.clearAutoAdvance();
      this.audio.unlockAndStartBgm();
      this.audio.play("click");
      this.legs = generateRelayLegs();
      this.legIndex = 0;
      this.budget = STARTING_BUDGET;
      this.score = 0;
      this.correctCount = 0;
      this.attemptedCount = 0;
      this.perfectBonuses = 0;
      this.screen = "playing";
      this.scene?.resetTrack();
      this.ui.showPlaying();
      this.loadCurrentLeg();
    }
    loadCurrentLeg() {
      const leg = this.legs[this.legIndex];
      if (!leg) return;
      this.dialA = leg.optionA.quantity;
      this.dialB = leg.optionB.quantity;
      this.ui.updateHud(this.legIndex, leg, this.budget, MAX_BUDGET, this.score);
      this.ui.renderLeg(leg, this.dialA, this.dialB);
    }
    setDial(side, rawValue) {
      if (this.screen !== "playing") return;
      const leg = this.legs[this.legIndex];
      if (!leg) return;
      const opt = side === "A" ? leg.optionA : leg.optionB;
      const clamped = Math.max(1, Math.min(opt.quantity, Math.round(rawValue)));
      const prev = side === "A" ? this.dialA : this.dialB;
      if (clamped === prev) return;
      if (side === "A") {
        this.dialA = clamped;
      } else {
        this.dialB = clamped;
      }
      this.audio.unlockAndStartBgm();
      if (clamped === 1) {
        this.audio.play("lock");
      } else {
        const pitch = 0.9 + (1 - clamped / opt.quantity) * 0.25;
        this.audio.play("tick", { rate: pitch });
      }
      this.ui.updateDialVisual(side, leg, opt, clamped);
      this.ui.updateBonusHint(this.dialA === 1 && this.dialB === 1);
    }
    pickOption(side) {
      if (this.screen !== "playing") return;
      const leg = this.legs[this.legIndex];
      if (!leg) return;
      this.audio.unlockAndStartBgm();
      this.attemptedCount += 1;
      const correct = side === leg.winner;
      const bothNormalized = this.dialA === 1 && this.dialB === 1;
      const perfectRateBonus = correct && bothNormalized;
      let budgetDelta = 0;
      let scoreDelta = 0;
      if (correct) {
        this.correctCount += 1;
        scoreDelta = 100;
        if (perfectRateBonus) {
          this.perfectBonuses += 1;
          budgetDelta = PERFECT_BONUS;
          scoreDelta += 50;
          this.budget = Math.min(MAX_BUDGET, this.budget + PERFECT_BONUS);
          this.audio.play("bonus");
        } else {
          this.audio.play("dispatch");
        }
        this.score += scoreDelta;
        this.scene?.advanceDrone(this.legIndex + 1, perfectRateBonus);
      } else {
        budgetDelta = -WRONG_PENALTY;
        this.budget = Math.max(0, this.budget - WRONG_PENALTY);
        this.audio.play("drain");
        this.scene?.triggerDrain(this.budget > 0 ? this.legIndex + 1 : this.legIndex);
      }
      this.ui.updateHud(this.legIndex, leg, this.budget, MAX_BUDGET, this.score);
      const outcome = {
        leg,
        picked: side,
        correct,
        perfectRateBonus,
        budgetDelta,
        scoreDelta
      };
      this.screen = "feedback";
      const isLastOrFailed = this.budget <= 0 || this.legIndex + 1 >= TOTAL_LEGS;
      this.ui.showFeedback(outcome, isLastOrFailed);
      if (navigator.vibrate) {
        navigator.vibrate(correct ? 15 : [25, 30, 25]);
      }
    }
    nextLeg() {
      if (this.screen !== "feedback") return;
      this.clearAutoAdvance();
      this.audio.play("click");
      if (this.budget <= 0) {
        this.finishRelay(false);
        return;
      }
      if (this.legIndex + 1 >= TOTAL_LEGS) {
        this.finishRelay(true);
        return;
      }
      this.legIndex += 1;
      this.screen = "playing";
      this.ui.showPlaying();
      this.loadCurrentLeg();
    }
    finishRelay(victory) {
      this.screen = "gameover";
      if (victory) {
        this.score += this.budget * 2;
        this.stats.relaysCompleted += 1;
        this.stats.bestBudget = Math.max(this.stats.bestBudget, this.budget);
        this.audio.play("complete");
      } else {
        this.audio.play("fail");
      }
      this.stats.bestScore = Math.max(this.stats.bestScore, this.score);
      this.persistStats();
      this.ui.showSummary(
        victory,
        this.budget,
        this.correctCount,
        this.attemptedCount,
        this.perfectBonuses,
        this.score,
        this.stats
      );
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        const key = e.key.toLowerCase();
        if (this.screen === "title") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.startGame();
          }
          return;
        }
        if (this.screen === "feedback") {
          if (key === "enter" || key === " ") {
            e.preventDefault();
            this.nextLeg();
          }
          return;
        }
        if (this.screen === "gameover") {
          if (key === "enter" || key === " " || key === "r") {
            e.preventDefault();
            this.startGame();
          }
          return;
        }
        if (this.screen === "playing") {
          if (key === "q") this.setDial("A", this.dialA - 1);
          else if (key === "w") this.setDial("A", this.dialA + 1);
          else if (key === "o" || key === "[") this.setDial("B", this.dialB - 1);
          else if (key === "p" || key === "]") this.setDial("B", this.dialB + 1);
          else if (key === "a" || key === "1") this.pickOption("A");
          else if (key === "b" || key === "2") this.pickOption("B");
          else if (key === "m") {
            const muted = this.audio.toggleMute();
            this.ui.setMutedIcon(muted);
          }
        }
      });
    }
    startGamepadPolling() {
      const poll = () => {
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads[0];
        if (pad) {
          const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
          const justPressed = (idx) => pressed(idx) && !this.lastGamepadButtons[idx];
          if (this.screen === "title" && (justPressed(0) || justPressed(9))) {
            this.startGame();
          } else if (this.screen === "feedback" && justPressed(0)) {
            this.nextLeg();
          } else if (this.screen === "gameover" && (justPressed(0) || justPressed(9))) {
            this.startGame();
          } else if (this.screen === "playing") {
            if (justPressed(4)) this.setDial("A", this.dialA - 1);
            if (justPressed(5)) this.setDial("B", this.dialB - 1);
            if (justPressed(2) || justPressed(14)) this.pickOption("A");
            if (justPressed(1) || justPressed(15)) this.pickOption("B");
          }
          this.lastGamepadButtons = pad.buttons.map((b) => b.pressed);
        }
        requestAnimationFrame(poll);
      };
      requestAnimationFrame(poll);
    }
    getSnapshot() {
      const dronePos = this.scene?.getDronePosition() ?? { x: 0, y: 0 };
      const currentLeg = this.legs[this.legIndex] ?? null;
      return {
        screen: this.screen,
        score: this.score,
        lives: Math.ceil(this.budget / WRONG_PENALTY),
        budget: this.budget,
        maxBudget: MAX_BUDGET,
        legIndex: this.legIndex,
        totalLegs: TOTAL_LEGS,
        correctCount: this.correctCount,
        perfectBonuses: this.perfectBonuses,
        dialA: this.dialA,
        dialB: this.dialB,
        currentLegType: currentLeg?.type ?? null,
        player: {
          x: dronePos.x,
          y: dronePos.y,
          budget: this.budget,
          legIndex: this.legIndex
        }
      };
    }
    registerWindowHandle() {
      const app2 = this;
      window.game = {
        get state() {
          return app2.getSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            app2.scene?.stepSimulation(dt);
          }
        },
        pause() {
          app2.paused = true;
          app2.phaserGame?.scene.pause("DispatchScene");
        },
        resume() {
          app2.paused = false;
          app2.phaserGame?.scene.resume("DispatchScene");
        },
        setDial(side, value) {
          app2.setDial(side, value);
        },
        pickOption(side) {
          app2.pickOption(side);
        },
        nextLeg() {
          app2.nextLeg();
        },
        startGame() {
          app2.startGame();
        }
      };
    }
  };
  var app = new UnitRateRelayApp();
  void app.init();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXdkazNaWi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvbGVncy50cyIsICIuLi9zcmMvc2NlbmVzL0Rpc3BhdGNoU2NlbmUudHMiLCAiLi4vc3JjL3VpL0Rpc3BhdGNoVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERpc3BhdGNoQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdlbmVyYXRlUmVsYXlMZWdzLCBUT1RBTF9MRUdTIH0gZnJvbSAnLi9kYXRhL2xlZ3MnO1xuaW1wb3J0IHsgRGlzcGF0Y2hTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rpc3BhdGNoU2NlbmUnO1xuaW1wb3J0IHsgR2FtZVN0YXRlU25hcHNob3QsIExlZ091dGNvbWUsIFJlbGF5TGVnLCBTYXZlZFN0YXRzLCBTY3JlZW5Nb2RlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBEaXNwYXRjaFVJIH0gZnJvbSAnLi91aS9EaXNwYXRjaFVJJztcblxuY29uc3QgU1RBUlRJTkdfQlVER0VUID0gMTAwO1xuY29uc3QgTUFYX0JVREdFVCA9IDEyMDtcbmNvbnN0IFBFUkZFQ1RfQk9OVVMgPSAxMDtcbmNvbnN0IFdST05HX1BFTkFMVFkgPSAzMDtcbmNvbnN0IFNUQVRTX0tFWSA9ICd1bml0X3JhdGVfcmVsYXlfc3RhdHMnO1xuXG5jb25zdCBERUZBVUxUX1NUQVRTOiBTYXZlZFN0YXRzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBiZXN0U2NvcmU6IDAsXG4gIGJlc3RCdWRnZXQ6IDAsXG4gIHJlbGF5c0NvbXBsZXRlZDogMCxcbn07XG5cbmNsYXNzIFVuaXRSYXRlUmVsYXlBcHAge1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBzY2VuZSE6IERpc3BhdGNoU2NlbmU7XG4gIHByaXZhdGUgdWkhOiBEaXNwYXRjaFVJO1xuICBwcml2YXRlIGF1ZGlvOiBEaXNwYXRjaEF1ZGlvO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZWdzOiBSZWxheUxlZ1tdID0gW107XG4gIHByaXZhdGUgbGVnSW5kZXggPSAwO1xuICBwcml2YXRlIGJ1ZGdldCA9IFNUQVJUSU5HX0JVREdFVDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgY29ycmVjdENvdW50ID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0ZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgcGVyZmVjdEJvbnVzZXMgPSAwO1xuICBwcml2YXRlIGRpYWxBID0gMTtcbiAgcHJpdmF0ZSBkaWFsQiA9IDE7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgc3RhdHM6IFNhdmVkU3RhdHMgPSB7IC4uLkRFRkFVTFRfU1RBVFMgfTtcbiAgcHJpdmF0ZSBhdXRvQWR2YW5jZVRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBsYXN0R2FtZXBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgRGlzcGF0Y2hBdWRpbygpO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICAvLyBXYWl0IGZvciBsb2NhbCBPRkwgZm9udHMgdG8gbG9hZCBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBpZiBmb250cyBBUEkgaXMgdW5hdmFpbGFibGVcbiAgICB9XG5cbiAgICBhd2FpdCB0aGlzLmh5ZHJhdGVTdGF0cygpO1xuICAgIHZvaWQgdGhpcy5hdWRpby5wcmVsb2FkKCk7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IERpc3BhdGNoU2NlbmUoKTtcbiAgICB0aGlzLnVpID0gbmV3IERpc3BhdGNoVUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uRGlhbENoYW5nZTogKHNpZGUsIHZhbHVlKSA9PiB0aGlzLnNldERpYWwoc2lkZSwgdmFsdWUpLFxuICAgICAgb25EaXNwYXRjaDogKHNpZGUpID0+IHRoaXMucGlja09wdGlvbihzaWRlKSxcbiAgICAgIG9uTmV4dExlZzogKCkgPT4gdGhpcy5uZXh0TGVnKCksXG4gICAgICBvblJlc3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51aS5zZXRNdXRlZEljb24obXV0ZWQpO1xuICAgICAgfSxcbiAgICB9KTtcbiAgICB0aGlzLnVpLnNldE11dGVkSWNvbih0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcxMTFjJyxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICB0aGlzLnBoYXNlckdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5zdGFydEdhbWVwYWRQb2xsaW5nKCk7XG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0hhbmRsZSgpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU1RBVFNfS0VZXTogdGhpcy5zdGF0cyB9KSwgeyBpbnRlcnZhbE1zOiAxNTAwMCB9KTtcblxuICAgIHRoaXMudWkuc2hvd1RpdGxlKHRoaXMuc3RhdHMpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU3RhdHMoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZWRTdGF0cz4+KFNUQVRTX0tFWSwgREVGQVVMVF9TVEFUUyk7XG4gICAgdGhpcy5zdGF0cyA9IHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBiZXN0U2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LmJlc3RTY29yZSkgPyBOdW1iZXIocmF3LmJlc3RTY29yZSkgOiAwLFxuICAgICAgYmVzdEJ1ZGdldDogTnVtYmVyLmlzRmluaXRlKHJhdz8uYmVzdEJ1ZGdldCkgPyBOdW1iZXIocmF3LmJlc3RCdWRnZXQpIDogMCxcbiAgICAgIHJlbGF5c0NvbXBsZXRlZDogTnVtYmVyLmlzRmluaXRlKHJhdz8ucmVsYXlzQ29tcGxldGVkKSA/IE51bWJlcihyYXcucmVsYXlzQ29tcGxldGVkKSA6IDAsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFN0YXRzKCk6IHZvaWQge1xuICAgIHZvaWQgc2F2ZVN0YXRlKFNUQVRTX0tFWSwgdGhpcy5zdGF0cyk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQXV0b0FkdmFuY2UoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYXV0b0FkdmFuY2VUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmF1dG9BZHZhbmNlVGltZXIpO1xuICAgICAgdGhpcy5hdXRvQWR2YW5jZVRpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckF1dG9BZHZhbmNlKCk7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcblxuICAgIHRoaXMubGVncyA9IGdlbmVyYXRlUmVsYXlMZWdzKCk7XG4gICAgdGhpcy5sZWdJbmRleCA9IDA7XG4gICAgdGhpcy5idWRnZXQgPSBTVEFSVElOR19CVURHRVQ7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMuYXR0ZW1wdGVkQ291bnQgPSAwO1xuICAgIHRoaXMucGVyZmVjdEJvbnVzZXMgPSAwO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuXG4gICAgdGhpcy5zY2VuZT8ucmVzZXRUcmFjaygpO1xuICAgIHRoaXMudWkuc2hvd1BsYXlpbmcoKTtcbiAgICB0aGlzLmxvYWRDdXJyZW50TGVnKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRDdXJyZW50TGVnKCk6IHZvaWQge1xuICAgIGNvbnN0IGxlZyA9IHRoaXMubGVnc1t0aGlzLmxlZ0luZGV4XTtcbiAgICBpZiAoIWxlZykgcmV0dXJuO1xuXG4gICAgdGhpcy5kaWFsQSA9IGxlZy5vcHRpb25BLnF1YW50aXR5O1xuICAgIHRoaXMuZGlhbEIgPSBsZWcub3B0aW9uQi5xdWFudGl0eTtcbiAgICB0aGlzLnVpLnVwZGF0ZUh1ZCh0aGlzLmxlZ0luZGV4LCBsZWcsIHRoaXMuYnVkZ2V0LCBNQVhfQlVER0VULCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnVpLnJlbmRlckxlZyhsZWcsIHRoaXMuZGlhbEEsIHRoaXMuZGlhbEIpO1xuICB9XG5cbiAgc2V0RGlhbChzaWRlOiAnQScgfCAnQicsIHJhd1ZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGxlZyA9IHRoaXMubGVnc1t0aGlzLmxlZ0luZGV4XTtcbiAgICBpZiAoIWxlZykgcmV0dXJuO1xuXG4gICAgY29uc3Qgb3B0ID0gc2lkZSA9PT0gJ0EnID8gbGVnLm9wdGlvbkEgOiBsZWcub3B0aW9uQjtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMSwgTWF0aC5taW4ob3B0LnF1YW50aXR5LCBNYXRoLnJvdW5kKHJhd1ZhbHVlKSkpO1xuICAgIGNvbnN0IHByZXYgPSBzaWRlID09PSAnQScgPyB0aGlzLmRpYWxBIDogdGhpcy5kaWFsQjtcbiAgICBpZiAoY2xhbXBlZCA9PT0gcHJldikgcmV0dXJuO1xuXG4gICAgaWYgKHNpZGUgPT09ICdBJykge1xuICAgICAgdGhpcy5kaWFsQSA9IGNsYW1wZWQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZGlhbEIgPSBjbGFtcGVkO1xuICAgIH1cblxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAoY2xhbXBlZCA9PT0gMSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdsb2NrJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHBpdGNoID0gMC45ICsgKDEgLSBjbGFtcGVkIC8gb3B0LnF1YW50aXR5KSAqIDAuMjU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RpY2snLCB7IHJhdGU6IHBpdGNoIH0pO1xuICAgIH1cblxuICAgIHRoaXMudWkudXBkYXRlRGlhbFZpc3VhbChzaWRlLCBsZWcsIG9wdCwgY2xhbXBlZCk7XG4gICAgdGhpcy51aS51cGRhdGVCb251c0hpbnQodGhpcy5kaWFsQSA9PT0gMSAmJiB0aGlzLmRpYWxCID09PSAxKTtcbiAgfVxuXG4gIHBpY2tPcHRpb24oc2lkZTogJ0EnIHwgJ0InKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBjb25zdCBsZWcgPSB0aGlzLmxlZ3NbdGhpcy5sZWdJbmRleF07XG4gICAgaWYgKCFsZWcpIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF0dGVtcHRlZENvdW50ICs9IDE7XG5cbiAgICBjb25zdCBjb3JyZWN0ID0gc2lkZSA9PT0gbGVnLndpbm5lcjtcbiAgICBjb25zdCBib3RoTm9ybWFsaXplZCA9IHRoaXMuZGlhbEEgPT09IDEgJiYgdGhpcy5kaWFsQiA9PT0gMTtcbiAgICBjb25zdCBwZXJmZWN0UmF0ZUJvbnVzID0gY29ycmVjdCAmJiBib3RoTm9ybWFsaXplZDtcblxuICAgIGxldCBidWRnZXREZWx0YSA9IDA7XG4gICAgbGV0IHNjb3JlRGVsdGEgPSAwO1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29ycmVjdENvdW50ICs9IDE7XG4gICAgICBzY29yZURlbHRhID0gMTAwO1xuICAgICAgaWYgKHBlcmZlY3RSYXRlQm9udXMpIHtcbiAgICAgICAgdGhpcy5wZXJmZWN0Qm9udXNlcyArPSAxO1xuICAgICAgICBidWRnZXREZWx0YSA9IFBFUkZFQ1RfQk9OVVM7XG4gICAgICAgIHNjb3JlRGVsdGEgKz0gNTA7XG4gICAgICAgIHRoaXMuYnVkZ2V0ID0gTWF0aC5taW4oTUFYX0JVREdFVCwgdGhpcy5idWRnZXQgKyBQRVJGRUNUX0JPTlVTKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdib251cycpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCdkaXNwYXRjaCcpO1xuICAgICAgfVxuICAgICAgdGhpcy5zY29yZSArPSBzY29yZURlbHRhO1xuICAgICAgdGhpcy5zY2VuZT8uYWR2YW5jZURyb25lKHRoaXMubGVnSW5kZXggKyAxLCBwZXJmZWN0UmF0ZUJvbnVzKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYnVkZ2V0RGVsdGEgPSAtV1JPTkdfUEVOQUxUWTtcbiAgICAgIHRoaXMuYnVkZ2V0ID0gTWF0aC5tYXgoMCwgdGhpcy5idWRnZXQgLSBXUk9OR19QRU5BTFRZKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZHJhaW4nKTtcbiAgICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJEcmFpbih0aGlzLmJ1ZGdldCA+IDAgPyB0aGlzLmxlZ0luZGV4ICsgMSA6IHRoaXMubGVnSW5kZXgpO1xuICAgIH1cblxuICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMubGVnSW5kZXgsIGxlZywgdGhpcy5idWRnZXQsIE1BWF9CVURHRVQsIHRoaXMuc2NvcmUpO1xuXG4gICAgY29uc3Qgb3V0Y29tZTogTGVnT3V0Y29tZSA9IHtcbiAgICAgIGxlZyxcbiAgICAgIHBpY2tlZDogc2lkZSxcbiAgICAgIGNvcnJlY3QsXG4gICAgICBwZXJmZWN0UmF0ZUJvbnVzLFxuICAgICAgYnVkZ2V0RGVsdGEsXG4gICAgICBzY29yZURlbHRhLFxuICAgIH07XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdmZWVkYmFjayc7XG4gICAgY29uc3QgaXNMYXN0T3JGYWlsZWQgPSB0aGlzLmJ1ZGdldCA8PSAwIHx8IHRoaXMubGVnSW5kZXggKyAxID49IFRPVEFMX0xFR1M7XG4gICAgdGhpcy51aS5zaG93RmVlZGJhY2sob3V0Y29tZSwgaXNMYXN0T3JGYWlsZWQpO1xuXG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSB7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZShjb3JyZWN0ID8gMTUgOiBbMjUsIDMwLCAyNV0pO1xuICAgIH1cbiAgfVxuXG4gIG5leHRMZWcoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAnZmVlZGJhY2snKSByZXR1cm47XG4gICAgdGhpcy5jbGVhckF1dG9BZHZhbmNlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycpO1xuXG4gICAgaWYgKHRoaXMuYnVkZ2V0IDw9IDApIHtcbiAgICAgIHRoaXMuZmluaXNoUmVsYXkoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmxlZ0luZGV4ICsgMSA+PSBUT1RBTF9MRUdTKSB7XG4gICAgICB0aGlzLmZpbmlzaFJlbGF5KHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubGVnSW5kZXggKz0gMTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnVpLnNob3dQbGF5aW5nKCk7XG4gICAgdGhpcy5sb2FkQ3VycmVudExlZygpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hSZWxheSh2aWN0b3J5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuXG4gICAgaWYgKHZpY3RvcnkpIHtcbiAgICAgIHRoaXMuc2NvcmUgKz0gdGhpcy5idWRnZXQgKiAyO1xuICAgICAgdGhpcy5zdGF0cy5yZWxheXNDb21wbGV0ZWQgKz0gMTtcbiAgICAgIHRoaXMuc3RhdHMuYmVzdEJ1ZGdldCA9IE1hdGgubWF4KHRoaXMuc3RhdHMuYmVzdEJ1ZGdldCwgdGhpcy5idWRnZXQpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjb21wbGV0ZScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2ZhaWwnKTtcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRzLmJlc3RTY29yZSA9IE1hdGgubWF4KHRoaXMuc3RhdHMuYmVzdFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnBlcnNpc3RTdGF0cygpO1xuXG4gICAgdGhpcy51aS5zaG93U3VtbWFyeShcbiAgICAgIHZpY3RvcnksXG4gICAgICB0aGlzLmJ1ZGdldCxcbiAgICAgIHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgdGhpcy5hdHRlbXB0ZWRDb3VudCxcbiAgICAgIHRoaXMucGVyZmVjdEJvbnVzZXMsXG4gICAgICB0aGlzLnNjb3JlLFxuICAgICAgdGhpcy5zdGF0c1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5yZXBlYXQpIHJldHVybjtcbiAgICAgIGNvbnN0IGtleSA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdmZWVkYmFjaycpIHtcbiAgICAgICAgaWYgKGtleSA9PT0gJ2VudGVyJyB8fCBrZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm5leHRMZWcoKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgICBpZiAoa2V5ID09PSAnZW50ZXInIHx8IGtleSA9PT0gJyAnIHx8IGtleSA9PT0gJ3InKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBpZiAoa2V5ID09PSAncScpIHRoaXMuc2V0RGlhbCgnQScsIHRoaXMuZGlhbEEgLSAxKTtcbiAgICAgICAgZWxzZSBpZiAoa2V5ID09PSAndycpIHRoaXMuc2V0RGlhbCgnQScsIHRoaXMuZGlhbEEgKyAxKTtcbiAgICAgICAgZWxzZSBpZiAoa2V5ID09PSAnbycgfHwga2V5ID09PSAnWycpIHRoaXMuc2V0RGlhbCgnQicsIHRoaXMuZGlhbEIgLSAxKTtcbiAgICAgICAgZWxzZSBpZiAoa2V5ID09PSAncCcgfHwga2V5ID09PSAnXScpIHRoaXMuc2V0RGlhbCgnQicsIHRoaXMuZGlhbEIgKyAxKTtcbiAgICAgICAgZWxzZSBpZiAoa2V5ID09PSAnYScgfHwga2V5ID09PSAnMScpIHRoaXMucGlja09wdGlvbignQScpO1xuICAgICAgICBlbHNlIGlmIChrZXkgPT09ICdiJyB8fCBrZXkgPT09ICcyJykgdGhpcy5waWNrT3B0aW9uKCdCJyk7XG4gICAgICAgIGVsc2UgaWYgKGtleSA9PT0gJ20nKSB7XG4gICAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgICB0aGlzLnVpLnNldE11dGVkSWNvbihtdXRlZCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRHYW1lcGFkUG9sbGluZygpOiB2b2lkIHtcbiAgICBjb25zdCBwb2xsID0gKCkgPT4ge1xuICAgICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgICAgaWYgKHBhZCkge1xuICAgICAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKSA9PiBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQpO1xuICAgICAgICBjb25zdCBqdXN0UHJlc3NlZCA9IChpZHg6IG51bWJlcikgPT4gcHJlc3NlZChpZHgpICYmICF0aGlzLmxhc3RHYW1lcGFkQnV0dG9uc1tpZHhdO1xuXG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoanVzdFByZXNzZWQoMCkgfHwganVzdFByZXNzZWQoOSkpKSB7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ2ZlZWRiYWNrJyAmJiBqdXN0UHJlc3NlZCgwKSkge1xuICAgICAgICAgIHRoaXMubmV4dExlZygpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChqdXN0UHJlc3NlZCgwKSB8fCBqdXN0UHJlc3NlZCg5KSkpIHtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICBpZiAoanVzdFByZXNzZWQoNCkpIHRoaXMuc2V0RGlhbCgnQScsIHRoaXMuZGlhbEEgLSAxKTsgLy8gTEJcbiAgICAgICAgICBpZiAoanVzdFByZXNzZWQoNSkpIHRoaXMuc2V0RGlhbCgnQicsIHRoaXMuZGlhbEIgLSAxKTsgLy8gUkJcbiAgICAgICAgICBpZiAoanVzdFByZXNzZWQoMikgfHwganVzdFByZXNzZWQoMTQpKSB0aGlzLnBpY2tPcHRpb24oJ0EnKTsgLy8gWCBvciBELXBhZCBMZWZ0XG4gICAgICAgICAgaWYgKGp1c3RQcmVzc2VkKDEpIHx8IGp1c3RQcmVzc2VkKDE1KSkgdGhpcy5waWNrT3B0aW9uKCdCJyk7IC8vIEIgb3IgRC1wYWQgUmlnaHRcbiAgICAgICAgfVxuXG4gICAgICAgIHRoaXMubGFzdEdhbWVwYWRCdXR0b25zID0gcGFkLmJ1dHRvbnMubWFwKChiKSA9PiBiLnByZXNzZWQpO1xuICAgICAgfVxuICAgICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGwpO1xuICAgIH07XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGwpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgZHJvbmVQb3MgPSB0aGlzLnNjZW5lPy5nZXREcm9uZVBvc2l0aW9uKCkgPz8geyB4OiAwLCB5OiAwIH07XG4gICAgY29uc3QgY3VycmVudExlZyA9IHRoaXMubGVnc1t0aGlzLmxlZ0luZGV4XSA/PyBudWxsO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5jZWlsKHRoaXMuYnVkZ2V0IC8gV1JPTkdfUEVOQUxUWSksXG4gICAgICBidWRnZXQ6IHRoaXMuYnVkZ2V0LFxuICAgICAgbWF4QnVkZ2V0OiBNQVhfQlVER0VULFxuICAgICAgbGVnSW5kZXg6IHRoaXMubGVnSW5kZXgsXG4gICAgICB0b3RhbExlZ3M6IFRPVEFMX0xFR1MsXG4gICAgICBjb3JyZWN0Q291bnQ6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgcGVyZmVjdEJvbnVzZXM6IHRoaXMucGVyZmVjdEJvbnVzZXMsXG4gICAgICBkaWFsQTogdGhpcy5kaWFsQSxcbiAgICAgIGRpYWxCOiB0aGlzLmRpYWxCLFxuICAgICAgY3VycmVudExlZ1R5cGU6IGN1cnJlbnRMZWc/LnR5cGUgPz8gbnVsbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBkcm9uZVBvcy54LFxuICAgICAgICB5OiBkcm9uZVBvcy55LFxuICAgICAgICBidWRnZXQ6IHRoaXMuYnVkZ2V0LFxuICAgICAgICBsZWdJbmRleDogdGhpcy5sZWdJbmRleCxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgYXBwID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBhcHAuZ2V0U25hcHNob3QoKTtcbiAgICAgIH0sXG4gICAgICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzICogNjApKTtcbiAgICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIGFwcC5zY2VuZT8uc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSB0cnVlO1xuICAgICAgICBhcHAucGhhc2VyR2FtZT8uc2NlbmUucGF1c2UoJ0Rpc3BhdGNoU2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIGFwcC5wYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgYXBwLnBoYXNlckdhbWU/LnNjZW5lLnJlc3VtZSgnRGlzcGF0Y2hTY2VuZScpO1xuICAgICAgfSxcbiAgICAgIHNldERpYWwoc2lkZTogJ0EnIHwgJ0InLCB2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgICAgIGFwcC5zZXREaWFsKHNpZGUsIHZhbHVlKTtcbiAgICAgIH0sXG4gICAgICBwaWNrT3B0aW9uKHNpZGU6ICdBJyB8ICdCJyk6IHZvaWQge1xuICAgICAgICBhcHAucGlja09wdGlvbihzaWRlKTtcbiAgICAgIH0sXG4gICAgICBuZXh0TGVnKCk6IHZvaWQge1xuICAgICAgICBhcHAubmV4dExlZygpO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICAgICAgYXBwLnN0YXJ0R2FtZSgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBVbml0UmF0ZVJlbGF5QXBwKCk7XG52b2lkIGFwcC5pbml0KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICd0aWNrJ1xuICB8ICdjbGljaydcbiAgfCAnbG9jaydcbiAgfCAnZGlzcGF0Y2gnXG4gIHwgJ2JvbnVzJ1xuICB8ICdkcmFpbidcbiAgfCAnY29tcGxldGUnXG4gIHwgJ2ZhaWwnO1xuXG5jb25zdCBBVURJT19NQU5JRkVTVDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9kaXNwYXRjaC5tcDMnLFxuICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrLndhdicsXG4gIGRpc3BhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNwYXRjaC53YXYnLFxuICBib251czogJ2Fzc2V0cy9hdWRpby9zZnhfYm9udXMud2F2JyxcbiAgZHJhaW46ICdhc3NldHMvYXVkaW8vc2Z4X2RyYWluLndhdicsXG4gIGNvbXBsZXRlOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21wbGV0ZS53YXYnLFxuICBmYWlsOiAnYXNzZXRzL2F1ZGlvL3NmeF9mYWlsLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgRGlzcGF0Y2hBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3VuaXRfcmF0ZV9yZWxheV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tYW5hZ2VyLmxvYWQoQVVESU9fTUFOSUZFU1QpO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyByYXRlPzogbnVtYmVyOyB2b2x1bWU/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIHtcbiAgICAgIHZvbHVtZTogb3B0cz8udm9sdW1lID8/IDAuNzUsXG4gICAgICByYXRlOiBvcHRzPy5yYXRlID8/IDEsXG4gICAgICBqaXR0ZXI6IGtleSA9PT0gJ3RpY2snID8gMC4wNCA6IDAsXG4gICAgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWFuYWdlci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tYW5hZ2VyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjMyLCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tYW5hZ2VyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IE9mZmVyT3B0aW9uLCBSZWxheUxlZywgTGVnVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFJFTEFZX0NJVElFUzogcmVhZG9ubHkgc3RyaW5nW10gPSBbXG4gICdQQUNJRklDIEhVQicsXG4gICdTSUVSUkEgUEFTUycsXG4gICdERVNFUlQgUkVMQVknLFxuICAnQ0FOWU9OIFJJREdFJyxcbiAgJ1BMQUlOUyBERVBPVCcsXG4gICdSSVZFUiBDUk9TU0lORycsXG4gICdNRVRSTyBDT1JSSURPUicsXG4gICdBVExBTlRJQyBQT1JUJyxcbiAgJ0NPQVNUQUwgVEVSTUlOQUwnLFxuXTtcblxuZXhwb3J0IGNvbnN0IFRPVEFMX0xFR1MgPSA4O1xuXG5jb25zdCBQQUNLX05BTUVTX0EgPSBbXG4gICdBZXJvLUNyYXRlIEFscGhhJyxcbiAgJ1RpdGFuLVBvZCBTMScsXG4gICdWYW5ndWFyZCBDYXNlJyxcbiAgJ0hlbGlvcyBQYWNrJyxcbl07XG5jb25zdCBQQUNLX05BTUVTX0IgPSBbXG4gICdCdWxrLVBhY2sgQmV0YScsXG4gICdTdHJhdG8tQm94IE0yJyxcbiAgJ01lcmlkaWFuIENyYXRlJyxcbiAgJ0FwZXggQ2FuaXN0ZXInLFxuXTtcbmNvbnN0IERST05FX05BTUVTX0EgPSBbXG4gICdGYWxjb24tWDQnLFxuICAnWmVwaHlyLUpldCcsXG4gICdOb3ZhLVdpbmcgQTEnLFxuICAnUHVsc2UtUnVubmVyJyxcbl07XG5jb25zdCBEUk9ORV9OQU1FU19CID0gW1xuICAnU3RyYXRvcy1WMicsXG4gICdLZXN0cmVsLUdUJyxcbiAgJ0NvbWV0LVJpZyBCOScsXG4gICdWb3J0ZXgtRGFzaCcsXG5dO1xuXG5pbnRlcmZhY2UgUmF3UGFpciB7XG4gIHR5cGU6IExlZ1R5cGU7XG4gIHRpZXI6IDEgfCAyIHwgMztcbiAgcTE6IG51bWJlcjtcbiAgcjE6IG51bWJlcjtcbiAgcTI6IG51bWJlcjtcbiAgcjI6IG51bWJlcjtcbn1cblxuLyoqXG4gKiBDdXJhdGVkIEdyYWRlIDYgdW5pdC1yYXRlIHBhaXJzIHdpdGggY2xlYW4gdGVybWluYXRpbmcgZGVjaW1hbHMgYW5kIGVzY2FsYXRpbmcgcHJlY2lzaW9uLlxuICogRm9yICdwcmljZSc6IHIgaXMgJC9rZyAobG93ZXIgd2lucykuXG4gKiBGb3IgJ3NwZWVkJzogciBpcyBrbS9ociAoaGlnaGVyIHdpbnMpLlxuICovXG5jb25zdCBQQUlSX1BPT0w6IFJhd1BhaXJbXSA9IFtcbiAgLy8gVGllciAxOiBDbGVhbiBpbnRlZ2Vycywgc21hbGwgZGVub21pbmF0b3JzICgyLi41KVxuICB7IHR5cGU6ICdwcmljZScsIHRpZXI6IDEsIHExOiAzLCByMTogNiwgcTI6IDQsIHIyOiA3IH0sXG4gIHsgdHlwZTogJ3ByaWNlJywgdGllcjogMSwgcTE6IDIsIHIxOiA5LCBxMjogNSwgcjI6IDggfSxcbiAgeyB0eXBlOiAncHJpY2UnLCB0aWVyOiAxLCBxMTogNCwgcjE6IDUsIHEyOiAzLCByMjogNiB9LFxuICB7IHR5cGU6ICdwcmljZScsIHRpZXI6IDEsIHExOiA1LCByMTogNCwgcTI6IDMsIHIyOiA1IH0sXG4gIHsgdHlwZTogJ3NwZWVkJywgdGllcjogMSwgcTE6IDMsIHIxOiA2MCwgcTI6IDQsIHIyOiA1NSB9LFxuICB7IHR5cGU6ICdzcGVlZCcsIHRpZXI6IDEsIHExOiAyLCByMTogNzUsIHEyOiA0LCByMjogODAgfSxcbiAgeyB0eXBlOiAnc3BlZWQnLCB0aWVyOiAxLCBxMTogNSwgcjE6IDUwLCBxMjogMywgcjI6IDYwIH0sXG4gIHsgdHlwZTogJ3NwZWVkJywgdGllcjogMSwgcTE6IDQsIHIxOiA2NSwgcTI6IDIsIHIyOiA3MCB9LFxuXG4gIC8vIFRpZXIgMjogSGFsdmVzL3F1YXJ0ZXJzICYgbWVkaXVtIGRlbm9taW5hdG9ycyAoMy4uOClcbiAgeyB0eXBlOiAncHJpY2UnLCB0aWVyOiAyLCBxMTogNCwgcjE6IDQuNSwgcTI6IDYsIHIyOiA0LjAgfSxcbiAgeyB0eXBlOiAncHJpY2UnLCB0aWVyOiAyLCBxMTogNiwgcjE6IDMuNSwgcTI6IDQsIHIyOiA0LjI1IH0sXG4gIHsgdHlwZTogJ3ByaWNlJywgdGllcjogMiwgcTE6IDUsIHIxOiA2LjQsIHEyOiA4LCByMjogNS43NSB9LFxuICB7IHR5cGU6ICdwcmljZScsIHRpZXI6IDIsIHExOiA0LCByMTogNy4yNSwgcTI6IDYsIHIyOiA2LjUgfSxcbiAgeyB0eXBlOiAnc3BlZWQnLCB0aWVyOiAyLCBxMTogNCwgcjE6IDY4LCBxMjogNSwgcjI6IDY0IH0sXG4gIHsgdHlwZTogJ3NwZWVkJywgdGllcjogMiwgcTE6IDYsIHIxOiA3MiwgcTI6IDQsIHIyOiA3NSB9LFxuICB7IHR5cGU6ICdzcGVlZCcsIHRpZXI6IDIsIHExOiA1LCByMTogODIsIHEyOiAzLCByMjogNzggfSxcbiAgeyB0eXBlOiAnc3BlZWQnLCB0aWVyOiAyLCBxMTogOCwgcjE6IDU4LCBxMjogNiwgcjI6IDYyIH0sXG5cbiAgLy8gVGllciAzOiBDbG9zZXIgbWFyZ2lucyAmIGxhcmdlciBkZW5vbWluYXRvcnMgKDUuLjEyKVxuICB7IHR5cGU6ICdwcmljZScsIHRpZXI6IDMsIHExOiA4LCByMTogMy4yNSwgcTI6IDYsIHIyOiAzLjUgfSxcbiAgeyB0eXBlOiAncHJpY2UnLCB0aWVyOiAzLCBxMTogMTAsIHIxOiA0LjYsIHEyOiA4LCByMjogNC43NSB9LFxuICB7IHR5cGU6ICdwcmljZScsIHRpZXI6IDMsIHExOiAxMiwgcjE6IDIuNzUsIHEyOiA5LCByMjogMy4wIH0sXG4gIHsgdHlwZTogJ3ByaWNlJywgdGllcjogMywgcTE6IDgsIHIxOiA1LjUsIHEyOiAxMiwgcjI6IDUuMjUgfSxcbiAgeyB0eXBlOiAnc3BlZWQnLCB0aWVyOiAzLCBxMTogOCwgcjE6IDc0LCBxMjogNiwgcjI6IDcxIH0sXG4gIHsgdHlwZTogJ3NwZWVkJywgdGllcjogMywgcTE6IDEwLCByMTogODYsIHEyOiA4LCByMjogODggfSxcbiAgeyB0eXBlOiAnc3BlZWQnLCB0aWVyOiAzLCBxMTogOSwgcjE6IDY0LCBxMjogNywgcjI6IDY2IH0sXG4gIHsgdHlwZTogJ3NwZWVkJywgdGllcjogMywgcTE6IDEyLCByMTogNzgsIHEyOiA4LCByMjogNzYgfSxcbl07XG5cbmZ1bmN0aW9uIHJvdW5kMihuOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5yb3VuZChuICogMTAwKSAvIDEwMDtcbn1cblxuZnVuY3Rpb24gc2h1ZmZsZTxUPihhcnI6IFRbXSk6IFRbXSB7XG4gIGNvbnN0IGNvcHkgPSBbLi4uYXJyXTtcbiAgZm9yIChsZXQgaSA9IGNvcHkubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbY29weVtpXSwgY29weVtqXV0gPSBbY29weVtqXSwgY29weVtpXV07XG4gIH1cbiAgcmV0dXJuIGNvcHk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZVJlbGF5TGVncygpOiBSZWxheUxlZ1tdIHtcbiAgY29uc3QgbGVnczogUmVsYXlMZWdbXSA9IFtdO1xuICBjb25zdCB1c2VkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIGZvciAobGV0IGkgPSAwOyBpIDwgVE9UQUxfTEVHUzsgaSsrKSB7XG4gICAgY29uc3QgdHlwZTogTGVnVHlwZSA9IGkgJSAyID09PSAwID8gJ3ByaWNlJyA6ICdzcGVlZCc7XG4gICAgY29uc3QgdGllcjogMSB8IDIgfCAzID0gaSA8IDIgPyAxIDogaSA8IDUgPyAyIDogMztcblxuICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBzaHVmZmxlKFxuICAgICAgUEFJUl9QT09MLmZpbHRlcigocCkgPT4gcC50eXBlID09PSB0eXBlICYmIHAudGllciA9PT0gdGllcilcbiAgICApO1xuICAgIGxldCBjaG9zZW4gPSBjYW5kaWRhdGVzLmZpbmQoXG4gICAgICAocCkgPT4gIXVzZWRLZXlzLmhhcyhgJHtwLnR5cGV9LSR7cC5xMX0tJHtwLnIxfS0ke3AucTJ9LSR7cC5yMn1gKVxuICAgICk7XG4gICAgaWYgKCFjaG9zZW4pIHtcbiAgICAgIGNob3NlbiA9IGNhbmRpZGF0ZXNbMF07XG4gICAgfVxuICAgIHVzZWRLZXlzLmFkZChgJHtjaG9zZW4udHlwZX0tJHtjaG9zZW4ucTF9LSR7Y2hvc2VuLnIxfS0ke2Nob3Nlbi5xMn0tJHtjaG9zZW4ucjJ9YCk7XG5cbiAgICBjb25zdCBzd2FwID0gTWF0aC5yYW5kb20oKSA8IDAuNTtcbiAgICBjb25zdCBsZWZ0USA9IHN3YXAgPyBjaG9zZW4ucTIgOiBjaG9zZW4ucTE7XG4gICAgY29uc3QgbGVmdFIgPSBzd2FwID8gY2hvc2VuLnIyIDogY2hvc2VuLnIxO1xuICAgIGNvbnN0IHJpZ2h0USA9IHN3YXAgPyBjaG9zZW4ucTEgOiBjaG9zZW4ucTI7XG4gICAgY29uc3QgcmlnaHRSID0gc3dhcCA/IGNob3Nlbi5yMSA6IGNob3Nlbi5yMjtcblxuICAgIGNvbnN0IG5hbWVJZHggPSBNYXRoLmZsb29yKGkgLyAyKSAlIDQ7XG4gICAgY29uc3QgbmFtZUEgPSB0eXBlID09PSAncHJpY2UnID8gUEFDS19OQU1FU19BW25hbWVJZHhdIDogRFJPTkVfTkFNRVNfQVtuYW1lSWR4XTtcbiAgICBjb25zdCBuYW1lQiA9IHR5cGUgPT09ICdwcmljZScgPyBQQUNLX05BTUVTX0JbbmFtZUlkeF0gOiBEUk9ORV9OQU1FU19CW25hbWVJZHhdO1xuXG4gICAgY29uc3Qgb3B0aW9uQTogT2ZmZXJPcHRpb24gPSB7XG4gICAgICBpZDogJ0EnLFxuICAgICAgbmFtZTogbmFtZUEsXG4gICAgICBxdWFudGl0eTogbGVmdFEsXG4gICAgICB1bml0UmF0ZTogcm91bmQyKGxlZnRSKSxcbiAgICAgIHRvdGFsVmFsdWU6IHJvdW5kMihsZWZ0USAqIGxlZnRSKSxcbiAgICB9O1xuXG4gICAgY29uc3Qgb3B0aW9uQjogT2ZmZXJPcHRpb24gPSB7XG4gICAgICBpZDogJ0InLFxuICAgICAgbmFtZTogbmFtZUIsXG4gICAgICBxdWFudGl0eTogcmlnaHRRLFxuICAgICAgdW5pdFJhdGU6IHJvdW5kMihyaWdodFIpLFxuICAgICAgdG90YWxWYWx1ZTogcm91bmQyKHJpZ2h0USAqIHJpZ2h0UiksXG4gICAgfTtcblxuICAgIGNvbnN0IHdpbm5lcjogJ0EnIHwgJ0InID1cbiAgICAgIHR5cGUgPT09ICdwcmljZSdcbiAgICAgICAgPyBvcHRpb25BLnVuaXRSYXRlIDwgb3B0aW9uQi51bml0UmF0ZVxuICAgICAgICAgID8gJ0EnXG4gICAgICAgICAgOiAnQidcbiAgICAgICAgOiBvcHRpb25BLnVuaXRSYXRlID4gb3B0aW9uQi51bml0UmF0ZVxuICAgICAgICAgID8gJ0EnXG4gICAgICAgICAgOiAnQic7XG5cbiAgICBsZWdzLnB1c2goe1xuICAgICAgaW5kZXg6IGksXG4gICAgICB0eXBlLFxuICAgICAgZnJvbUNpdHk6IFJFTEFZX0NJVElFU1tpXSxcbiAgICAgIHRvQ2l0eTogUkVMQVlfQ0lUSUVTW2kgKyAxXSxcbiAgICAgIG9wdGlvbkEsXG4gICAgICBvcHRpb25CLFxuICAgICAgd2lubmVyLFxuICAgIH0pO1xuICB9XG5cbiAgcmV0dXJuIGxlZ3M7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRNb25leShhbW91bnQ6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IHJvdW5kZWQgPSByb3VuZDIoYW1vdW50KTtcbiAgcmV0dXJuIE51bWJlci5pc0ludGVnZXIocm91bmRlZCkgPyBgJCR7cm91bmRlZH1gIDogYCQke3JvdW5kZWQudG9GaXhlZCgyKX1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0UmF0ZSh0eXBlOiBMZWdUeXBlLCByYXRlOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCByb3VuZGVkID0gcm91bmQyKHJhdGUpO1xuICBpZiAodHlwZSA9PT0gJ3ByaWNlJykge1xuICAgIHJldHVybiBgJCR7cm91bmRlZC50b0ZpeGVkKDIpfSAvIGtnYDtcbiAgfVxuICBjb25zdCBudW0gPSBOdW1iZXIuaXNJbnRlZ2VyKHJvdW5kZWQpID8gYCR7cm91bmRlZH1gIDogcm91bmRlZC50b0ZpeGVkKDEpO1xuICByZXR1cm4gYCR7bnVtfSBrbS9ocmA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRPZmZlcih0eXBlOiBMZWdUeXBlLCB0b3RhbFZhbHVlOiBudW1iZXIsIHF1YW50aXR5OiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAodHlwZSA9PT0gJ3ByaWNlJykge1xuICAgIHJldHVybiBgJHtmb3JtYXRNb25leSh0b3RhbFZhbHVlKX0gZm9yICR7cXVhbnRpdHl9IGtnYDtcbiAgfVxuICBjb25zdCBkaXN0ID0gTnVtYmVyLmlzSW50ZWdlcih0b3RhbFZhbHVlKSA/IGAke3RvdGFsVmFsdWV9YCA6IHRvdGFsVmFsdWUudG9GaXhlZCgxKTtcbiAgcmV0dXJuIGAke2Rpc3R9IGttIGluICR7cXVhbnRpdHl9IGhyYDtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBSRUxBWV9DSVRJRVMsIFRPVEFMX0xFR1MgfSBmcm9tICcuLi9kYXRhL2xlZ3MnO1xuXG5pbnRlcmZhY2UgVGVsZW1ldHJ5UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQnVyc3RQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgRGlzcGF0Y2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY29vcmRpbmF0b3IhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZHJvbmUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdHJhY2tHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbm9kZUxhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuXG4gIHByaXZhdGUgYW1iaWVudFBhcnRpY2xlczogVGVsZW1ldHJ5UGFydGljbGVbXSA9IFtdO1xuICBwcml2YXRlIGJ1cnN0UGFydGljbGVzOiBCdXJzdFBhcnRpY2xlW10gPSBbXTtcblxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIGN1cnJlbnRMZWdQcm9ncmVzcyA9IDA7IC8vIDAuLlRPVEFMX0xFR1NcbiAgcHJpdmF0ZSB0YXJnZXRMZWdQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgZmxhc2hDb2xvciA9IDB4MjJlM2QwO1xuICBwcml2YXRlIGZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIGRyb25lU3B1dHRlciA9IDA7XG5cbiAgcHJpdmF0ZSB0cmFja1kgPSA5ODtcbiAgcHJpdmF0ZSB0cmFja0xlZnQgPSA5MDtcbiAgcHJpdmF0ZSB0cmFja1JpZ2h0ID0gMTE5MDtcbiAgcHJpdmF0ZSByZWFkeUNhbGxiYWNrPzogKCkgPT4gdm9pZDtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdEaXNwYXRjaFNjZW5lJyB9KTtcbiAgfVxuXG4gIHNldFJlYWR5Q2FsbGJhY2soY2I6ICgpID0+IHZvaWQpOiB2b2lkIHtcbiAgICB0aGlzLnJlYWR5Q2FsbGJhY2sgPSBjYjtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnYmdfY29tbWFuZCcpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JnX2NvbW1hbmQnLCAnYXNzZXRzL2JhY2tncm91bmRzL2NvbW1hbmRfY2VudGVyLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdjb29yZGluYXRvcicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Nvb3JkaW5hdG9yJywgJ2Fzc2V0cy9zcHJpdGVzL2Nvb3JkaW5hdG9yLnBuZycpO1xuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdkcm9uZV9tYXAnKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdkcm9uZV9tYXAnLCAnYXNzZXRzL3Nwcml0ZXMvZGVsaXZlcnlfZHJvbmUucG5nJyk7XG4gICAgfVxuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCA9IDA7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLmRyb25lU3B1dHRlciA9IDA7XG4gICAgdGhpcy5idXJzdFBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMubm9kZUxhYmVscyA9IFtdO1xuXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKHcgLyAyLCBoIC8gMiwgJ2JnX2NvbW1hbmQnKS5zZXREZXB0aCgwKTtcblxuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy5jb29yZGluYXRvciA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UodyAvIDIsIGgsICdjb29yZGluYXRvcicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCgzKVxuICAgICAgLnNldEFscGhhKDAuOTIpO1xuXG4gICAgdGhpcy50cmFja0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBUT1RBTF9MRUdTOyBpKyspIHtcbiAgICAgIGNvbnN0IHNob3J0TmFtZSA9XG4gICAgICAgIGkgPT09IDBcbiAgICAgICAgICA/ICdTVEFSVCdcbiAgICAgICAgICA6IGkgPT09IFRPVEFMX0xFR1NcbiAgICAgICAgICAgID8gJ0ZJTklTSCdcbiAgICAgICAgICAgIDogYExFRyAke2l9YDtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIHNob3J0TmFtZSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMHB4JyxcbiAgICAgICAgICBjb2xvcjogJyM4ZmI0YzQnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDYpO1xuICAgICAgdGhpcy5ub2RlTGFiZWxzLnB1c2gobGJsKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyb25lID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnZHJvbmVfbWFwJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyBTZWVkIGFtYmllbnQgdGVsZW1ldHJ5IHBhcnRpY2xlc1xuICAgIHRoaXMuYW1iaWVudFBhcnRpY2xlcyA9IFtdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzQ7IGkrKykge1xuICAgICAgdGhpcy5hbWJpZW50UGFydGljbGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIGgsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgICAgdnk6IC04IC0gTWF0aC5yYW5kb20oKSAqIDE4LFxuICAgICAgICBzaXplOiAxLjUgKyBNYXRoLnJhbmRvbSgpICogMi41LFxuICAgICAgICBhbHBoYTogMC4xNSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBjb2xvcjogTWF0aC5yYW5kb20oKSA8IDAuOCA/IDB4MjJlM2QwIDogMHhmZmI4MzgsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dCh3LCBoKTtcblxuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgICB0aGlzLm9uUmVzaXplQm91bmQgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBpZiAodGhpcy5yZWFkeUNhbGxiYWNrKSB7XG4gICAgICB0aGlzLnJlYWR5Q2FsbGJhY2soKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZyB8fCAhdGhpcy5jb29yZGluYXRvciB8fCAhdGhpcy5kcm9uZSkgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnVGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoJ2JnX2NvbW1hbmQnKS5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gICAgaWYgKGJnVGV4ICYmIGJnVGV4LndpZHRoICYmIGJnVGV4LmhlaWdodCkge1xuICAgICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3IC8gYmdUZXgud2lkdGgsIGggLyBiZ1RleC5oZWlnaHQpO1xuICAgICAgdGhpcy5iZy5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKHNjYWxlKTtcbiAgICB9XG5cbiAgICAvLyBDb21wYWN0IGhlaWdodCBkZXRlY3Rpb24gKGUuZy4gODQ0eDM5MCBsYW5kc2NhcGUgcGhvbmUpXG4gICAgY29uc3QgY29tcGFjdCA9IGggPD0gNDgwO1xuXG4gICAgLy8gUG9zaXRpb24gdG9wIGNyb3NzLWNvdW50cnkgdGVsZW1ldHJ5IG1hcCBzdHJpcCBkaXJlY3RseSBpbnNpZGUgI21hcC1zcGFjZXJcbiAgICB0aGlzLnRyYWNrWSA9IGNvbXBhY3QgPyA3NCA6IDEwNjtcbiAgICBjb25zdCBtYXJnaW5YID0gTWF0aC5tYXgoNDgsIE1hdGgubWluKDEzMCwgdyAqIDAuMDgpKTtcbiAgICB0aGlzLnRyYWNrTGVmdCA9IG1hcmdpblg7XG4gICAgdGhpcy50cmFja1JpZ2h0ID0gdyAtIG1hcmdpblg7XG5cbiAgICAvLyBQb3NpdGlvbiBjb29yZGluYXRvciBiZWhpbmQgdGhlIGJvdHRvbSBnYXAgYmV0d2VlbiB0aGUgZHVhbCBib2FyZHNcbiAgICBjb25zdCBjb29yZEhlaWdodCA9IGNvbXBhY3QgPyBoICogMC4zMiA6IE1hdGgubWluKDI0MCwgaCAqIDAuMzQpO1xuICAgIGNvbnN0IGNvb3JkU2NhbGUgPSBjb29yZEhlaWdodCAvIDUxMjtcbiAgICB0aGlzLmNvb3JkaW5hdG9yXG4gICAgICAuc2V0UG9zaXRpb24odyAvIDIsIGggKyAxNClcbiAgICAgIC5zZXRTY2FsZShjb29yZFNjYWxlKVxuICAgICAgLnNldEFscGhhKGNvbXBhY3QgPyAwLjUgOiAwLjg4KTtcblxuICAgIC8vIFNjYWxlIG1hcCBkcm9uZSBjbGVhbmx5XG4gICAgY29uc3QgZHJvbmVTY2FsZSA9IGNvbXBhY3QgPyAwLjI0IDogMC4zMjtcbiAgICB0aGlzLmRyb25lLnNldFNjYWxlKGRyb25lU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gbm9kZSBsYWJlbHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBUT1RBTF9MRUdTOyBpKyspIHtcbiAgICAgIGNvbnN0IHQgPSBpIC8gVE9UQUxfTEVHUztcbiAgICAgIGNvbnN0IG54ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMudHJhY2tMZWZ0LCB0aGlzLnRyYWNrUmlnaHQsIHQpO1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5ub2RlTGFiZWxzW2ldO1xuICAgICAgaWYgKGxibCkge1xuICAgICAgICBsYmwuc2V0UG9zaXRpb24obngsIHRoaXMudHJhY2tZICsgKGNvbXBhY3QgPyAxMSA6IDE0KSk7XG4gICAgICAgIGxibC5zZXRWaXNpYmxlKCFjb21wYWN0IHx8IGkgPT09IDAgfHwgaSA9PT0gVE9UQUxfTEVHUyB8fCBpID09PSBNYXRoLnJvdW5kKHRoaXMudGFyZ2V0TGVnUHJvZ3Jlc3MpKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXNldFRyYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudExlZ1Byb2dyZXNzID0gMDtcbiAgICB0aGlzLnRhcmdldExlZ1Byb2dyZXNzID0gMDtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwO1xuICAgIHRoaXMuZHJvbmVTcHV0dGVyID0gMDtcbiAgICB0aGlzLmJ1cnN0UGFydGljbGVzID0gW107XG4gIH1cblxuICBhZHZhbmNlRHJvbmUobGVnSW5kZXhBZnRlcjogbnVtYmVyLCBwZXJmZWN0OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50YXJnZXRMZWdQcm9ncmVzcyA9IFBoYXNlci5NYXRoLkNsYW1wKGxlZ0luZGV4QWZ0ZXIsIDAsIFRPVEFMX0xFR1MpO1xuICAgIHRoaXMuZmxhc2hDb2xvciA9IHBlcmZlY3QgPyAweGZmYjgzOCA6IDB4MjJlM2QwO1xuICAgIHRoaXMuZmxhc2hBbHBoYSA9IHBlcmZlY3QgPyAwLjMyIDogMC4yO1xuXG4gICAgY29uc3QgZHJvbmVYID0gdGhpcy5nZXRUcmFja1godGhpcy5jdXJyZW50TGVnUHJvZ3Jlc3MpO1xuICAgIHRoaXMuc3Bhd25CdXJzdChkcm9uZVgsIHRoaXMudHJhY2tZLCBwZXJmZWN0ID8gMHhmZmI4MzggOiAweDIyZTNkMCwgcGVyZmVjdCA/IDI4IDogMTgpO1xuICB9XG5cbiAgdHJpZ2dlckRyYWluKGxlZ0luZGV4QWZ0ZXI6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudGFyZ2V0TGVnUHJvZ3Jlc3MgPSBQaGFzZXIuTWF0aC5DbGFtcChsZWdJbmRleEFmdGVyLCAwLCBUT1RBTF9MRUdTKTtcbiAgICB0aGlzLmZsYXNoQ29sb3IgPSAweGZmNWI2ZTtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjI4O1xuICAgIHRoaXMuZHJvbmVTcHV0dGVyID0gMC41NTtcblxuICAgIGNvbnN0IGRyb25lWCA9IHRoaXMuZ2V0VHJhY2tYKHRoaXMuY3VycmVudExlZ1Byb2dyZXNzKTtcbiAgICB0aGlzLnNwYXduQnVyc3QoZHJvbmVYLCB0aGlzLnRyYWNrWSwgMHhmZjViNmUsIDIwKTtcbiAgfVxuXG4gIGdldERyb25lUG9zaXRpb24oKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmRyb25lPy54ID8/IDApLFxuICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmRyb25lPy55ID8/IDApLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGdldFRyYWNrWChwcm9ncmVzczogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB0ID0gUGhhc2VyLk1hdGguQ2xhbXAocHJvZ3Jlc3MgLyBUT1RBTF9MRUdTLCAwLCAxKTtcbiAgICByZXR1cm4gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMudHJhY2tMZWZ0LCB0aGlzLnRyYWNrUmlnaHQsIHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA0MCArIE1hdGgucmFuZG9tKCkgKiAxNDA7XG4gICAgICB0aGlzLmJ1cnN0UGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC40LFxuICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDMuNSxcbiAgICAgICAgY29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZCArPSBjbGFtcGVkRHQ7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBTbW9vdGhseSBpbnRlcnBvbGF0ZSBkcm9uZSBhbG9uZyBjcm9zcy1jb3VudHJ5IHJlbGF5IHJvdXRlXG4gICAgY29uc3QgZGlmZiA9IHRoaXMudGFyZ2V0TGVnUHJvZ3Jlc3MgLSB0aGlzLmN1cnJlbnRMZWdQcm9ncmVzcztcbiAgICBpZiAoTWF0aC5hYnMoZGlmZikgPiAwLjAwMikge1xuICAgICAgdGhpcy5jdXJyZW50TGVnUHJvZ3Jlc3MgKz0gZGlmZiAqIE1hdGgubWluKDEsIGNsYW1wZWREdCAqIDQuMik7XG4gICAgICAvLyBFbWl0IHRocnVzdGVyIHRyYWlsIHdoaWxlIGZseWluZ1xuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCAwLjc1KSB7XG4gICAgICAgIHRoaXMuYnVyc3RQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5nZXRUcmFja1godGhpcy5jdXJyZW50TGVnUHJvZ3Jlc3MpIC0gMjIsXG4gICAgICAgICAgeTogdGhpcy50cmFja1kgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2LFxuICAgICAgICAgIHZ4OiAtNTAgLSBNYXRoLnJhbmRvbSgpICogNDUsXG4gICAgICAgICAgdnk6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4LFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMC4yNSArIE1hdGgucmFuZG9tKCkgKiAwLjIsXG4gICAgICAgICAgc2l6ZTogMiArIE1hdGgucmFuZG9tKCkgKiAyLjUsXG4gICAgICAgICAgY29sb3I6IDB4MjJlM2QwLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jdXJyZW50TGVnUHJvZ3Jlc3MgPSB0aGlzLnRhcmdldExlZ1Byb2dyZXNzO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICB0aGlzLmZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmZsYXNoQWxwaGEgLSBjbGFtcGVkRHQgKiAwLjcpO1xuICAgIH1cbiAgICBpZiAodGhpcy5kcm9uZVNwdXR0ZXIgPiAwKSB7XG4gICAgICB0aGlzLmRyb25lU3B1dHRlciA9IE1hdGgubWF4KDAsIHRoaXMuZHJvbmVTcHV0dGVyIC0gY2xhbXBlZER0KTtcbiAgICB9XG5cbiAgICAvLyBTdWJ0bGUgaWRsZSBicmVhdGhpbmcgb24gY29vcmRpbmF0b3JcbiAgICBpZiAodGhpcy5jb29yZGluYXRvcikge1xuICAgICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4yKSAqIDM7XG4gICAgICB0aGlzLmNvb3JkaW5hdG9yLnkgPSBoICsgMTQgKyBib2I7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGRyb25lIHNwcml0ZSBwb3NpdGlvbiArIGhvdmVyIGJvYlxuICAgIGlmICh0aGlzLmRyb25lKSB7XG4gICAgICBjb25zdCBkeCA9IHRoaXMuZ2V0VHJhY2tYKHRoaXMuY3VycmVudExlZ1Byb2dyZXNzKTtcbiAgICAgIGNvbnN0IHNwdXR0ZXJZID0gdGhpcy5kcm9uZVNwdXR0ZXIgPiAwID8gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNDIpICogNSA6IDA7XG4gICAgICBjb25zdCBob3ZlclkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjApICogMy41O1xuICAgICAgdGhpcy5kcm9uZS5zZXRQb3NpdGlvbihkeCwgdGhpcy50cmFja1kgLSA0ICsgaG92ZXJZICsgc3B1dHRlclkpO1xuICAgICAgdGhpcy5kcm9uZS5zZXRSb3RhdGlvbihcbiAgICAgICAgdGhpcy5kcm9uZVNwdXR0ZXIgPiAwXG4gICAgICAgICAgPyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzMCkgKiAwLjE0XG4gICAgICAgICAgOiBNYXRoLmFicyhkaWZmKSA+IDAuMDVcbiAgICAgICAgICAgID8gMC4wNlxuICAgICAgICAgICAgOiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjUpICogMC4wMjVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFtYmllbnQgdGVsZW1ldHJ5IHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLmFtYmllbnRQYXJ0aWNsZXMpIHtcbiAgICAgIHAueCArPSBwLnZ4ICogY2xhbXBlZER0O1xuICAgICAgcC55ICs9IHAudnkgKiBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC55IDwgLTEwKSB7XG4gICAgICAgIHAueSA9IGggKyAxMDtcbiAgICAgICAgcC54ID0gTWF0aC5yYW5kb20oKSAqIHc7XG4gICAgICB9XG4gICAgICBpZiAocC54IDwgLTEwKSBwLnggPSB3ICsgMTA7XG4gICAgICBpZiAocC54ID4gdyArIDEwKSBwLnggPSAtMTA7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGJ1cnN0IHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmJ1cnN0UGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5idXJzdFBhcnRpY2xlc1tpXTtcbiAgICAgIGIubGlmZSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAoYi5saWZlID49IGIubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmJ1cnN0UGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBiLnggKz0gYi52eCAqIGNsYW1wZWREdDtcbiAgICAgIGIueSArPSBiLnZ5ICogY2xhbXBlZER0O1xuICAgICAgYi52eCAqPSAwLjk2O1xuICAgICAgYi52eSAqPSAwLjk2O1xuICAgIH1cblxuICAgIHRoaXMucmVuZGVyRWZmZWN0cyh3LCBoKTtcbiAgICB0aGlzLnJlbmRlclRyYWNrKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckVmZmVjdHModzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBmb3IgY3Jpc3AgYm9hcmQgY29udHJhc3RcbiAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZSgweDA0MGQxNywgMC4zNCk7XG4gICAgdGhpcy5meEdmeC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcblxuICAgIC8vIFN1YnRsZSBtb3ZpbmcgaG9yaXpvbnRhbCB0ZWxlbWV0cnkgc2NhbmxpbmVcbiAgICBjb25zdCBzY2FuWSA9ICgodGhpcy5lbGFwc2VkICogNTUpICUgKGggKyA4MCkpIC0gNDA7XG4gICAgdGhpcy5meEdmeC5maWxsU3R5bGUoMHgyMmUzZDAsIDAuMDQ1KTtcbiAgICB0aGlzLmZ4R2Z4LmZpbGxSZWN0KDAsIHNjYW5ZLCB3LCAyKTtcblxuICAgIC8vIEFtYmllbnQgZmxvYXRpbmcgZGF0YSBzcGVja3NcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5hbWJpZW50UGFydGljbGVzKSB7XG4gICAgICB0aGlzLmZ4R2Z4LmZpbGxTdHlsZShwLmNvbG9yLCBwLmFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplKTtcbiAgICB9XG5cbiAgICAvLyBCdXJzdCAmIHRocnVzdGVyIHBhcnRpY2xlc1xuICAgIGZvciAoY29uc3QgYiBvZiB0aGlzLmJ1cnN0UGFydGljbGVzKSB7XG4gICAgICBjb25zdCB0ID0gMSAtIGIubGlmZSAvIGIubWF4TGlmZTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKGIuY29sb3IsIHQgKiAwLjg1KTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShiLngsIGIueSwgYi5zaXplICogdCk7XG4gICAgfVxuXG4gICAgLy8gRmVlZGJhY2sgZmxhc2ggdGludFxuICAgIGlmICh0aGlzLmZsYXNoQWxwaGEgPiAwLjAwNSkge1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUodGhpcy5mbGFzaENvbG9yLCB0aGlzLmZsYXNoQWxwaGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRyYWNrKCk6IHZvaWQge1xuICAgIHRoaXMudHJhY2tHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IGxlZnQgPSB0aGlzLnRyYWNrTGVmdDtcbiAgICBjb25zdCByaWdodCA9IHRoaXMudHJhY2tSaWdodDtcbiAgICBjb25zdCB5ID0gdGhpcy50cmFja1k7XG4gICAgY29uc3Qgc3BhbiA9IHJpZ2h0IC0gbGVmdDtcblxuICAgIC8vIFRyYW5zbHVjZW50IHRyYWNrIGJhY2tpbmcgcGxhdGVcbiAgICB0aGlzLnRyYWNrR2Z4LmZpbGxTdHlsZSgweDA2MTMyMSwgMC43OCk7XG4gICAgdGhpcy50cmFja0dmeC5maWxsUm91bmRlZFJlY3QobGVmdCAtIDI0LCB5IC0gMjAsIHNwYW4gKyA0OCwgNDYsIDEyKTtcbiAgICB0aGlzLnRyYWNrR2Z4LmxpbmVTdHlsZSgxLCAweDIyZTNkMCwgMC4zMik7XG4gICAgdGhpcy50cmFja0dmeC5zdHJva2VSb3VuZGVkUmVjdChsZWZ0IC0gMjQsIHkgLSAyMCwgc3BhbiArIDQ4LCA0NiwgMTIpO1xuXG4gICAgLy8gQmFzZSByb3V0ZSBsaW5lXG4gICAgdGhpcy50cmFja0dmeC5saW5lU3R5bGUoMywgMHgxZDQwNTcsIDAuOSk7XG4gICAgdGhpcy50cmFja0dmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLnRyYWNrR2Z4Lm1vdmVUbyhsZWZ0LCB5KTtcbiAgICB0aGlzLnRyYWNrR2Z4LmxpbmVUbyhyaWdodCwgeSk7XG4gICAgdGhpcy50cmFja0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBHbG93aW5nIGNvbXBsZXRlZCByb3V0ZSBsaW5lXG4gICAgY29uc3QgZHJvbmVYID0gdGhpcy5nZXRUcmFja1godGhpcy5jdXJyZW50TGVnUHJvZ3Jlc3MpO1xuICAgIHRoaXMudHJhY2tHZngubGluZVN0eWxlKDQsIDB4MjJlM2QwLCAwLjk1KTtcbiAgICB0aGlzLnRyYWNrR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMudHJhY2tHZngubW92ZVRvKGxlZnQsIHkpO1xuICAgIHRoaXMudHJhY2tHZngubGluZVRvKGRyb25lWCwgeSk7XG4gICAgdGhpcy50cmFja0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBDaGVja3BvaW50IG5vZGVzXG4gICAgY29uc3QgY29tcGxldGVkSWR4ID0gTWF0aC5mbG9vcih0aGlzLmN1cnJlbnRMZWdQcm9ncmVzcyArIDAuMDUpO1xuICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBUT1RBTF9MRUdTOyBpKyspIHtcbiAgICAgIGNvbnN0IG54ID0gdGhpcy5nZXRUcmFja1goaSk7XG4gICAgICBjb25zdCBpc0RvbmUgPSBpIDw9IGNvbXBsZXRlZElkeDtcbiAgICAgIGNvbnN0IGlzTmV4dCA9IGkgPT09IE1hdGgubWluKFRPVEFMX0xFR1MsIGNvbXBsZXRlZElkeCArIDEpO1xuXG4gICAgICBpZiAoaXNOZXh0KSB7XG4gICAgICAgIHRoaXMudHJhY2tHZnguZmlsbFN0eWxlKDB4ZmZiODM4LCAwLjI1ICsgcHVsc2UgKiAwLjI1KTtcbiAgICAgICAgdGhpcy50cmFja0dmeC5maWxsQ2lyY2xlKG54LCB5LCAxMCArIHB1bHNlICogMyk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMudHJhY2tHZnguZmlsbFN0eWxlKGlzRG9uZSA/IDB4MjJlM2QwIDogaXNOZXh0ID8gMHhmZmI4MzggOiAweDEwMjgzYywgMSk7XG4gICAgICB0aGlzLnRyYWNrR2Z4LmZpbGxDaXJjbGUobngsIHksIGlzRG9uZSB8fCBpc05leHQgPyA1LjUgOiA0LjUpO1xuICAgICAgdGhpcy50cmFja0dmeC5saW5lU3R5bGUoMS41LCBpc0RvbmUgPyAweGVhZjdmYiA6IGlzTmV4dCA/IDB4ZmZkNTdhIDogMHgzYjY3N2UsIDEpO1xuICAgICAgdGhpcy50cmFja0dmeC5zdHJva2VDaXJjbGUobngsIHksIGlzRG9uZSB8fCBpc05leHQgPyA1LjUgOiA0LjUpO1xuXG4gICAgICBjb25zdCBsYmwgPSB0aGlzLm5vZGVMYWJlbHNbaV07XG4gICAgICBpZiAobGJsKSB7XG4gICAgICAgIGxibC5zZXRDb2xvcihpc0RvbmUgPyAnIzIyZTNkMCcgOiBpc05leHQgPyAnI2ZmYjgzOCcgOiAnIzdlYTJiMycpO1xuICAgICAgICBpZiAoaSA9PT0gTWF0aC5taW4oVE9UQUxfTEVHUywgY29tcGxldGVkSWR4ICsgMSkgJiYgaSA8IFJFTEFZX0NJVElFUy5sZW5ndGgpIHtcbiAgICAgICAgICBsYmwuc2V0VGV4dChSRUxBWV9DSVRJRVNbaV0uc3BsaXQoJyAnKVswXSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxufVxuIiwgImltcG9ydCB7IGZvcm1hdE1vbmV5LCBmb3JtYXRPZmZlciwgZm9ybWF0UmF0ZSwgVE9UQUxfTEVHUyB9IGZyb20gJy4uL2RhdGEvbGVncyc7XG5pbXBvcnQgeyBMZWdPdXRjb21lLCBPZmZlck9wdGlvbiwgUmVsYXlMZWcsIFNhdmVkU3RhdHMgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbkRpYWxDaGFuZ2U6IChzaWRlOiAnQScgfCAnQicsIHZhbHVlOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uRGlzcGF0Y2g6IChzaWRlOiAnQScgfCAnQicpID0+IHZvaWQ7XG4gIG9uTmV4dExlZzogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IHZvaWQ7XG59XG5cbmNvbnN0IEFSQ19DSVJDVU1GRVJFTkNFID0gMiAqIE1hdGguUEkgKiAyNDsgLy8gfjE1MC44XG5cbmV4cG9ydCBjbGFzcyBEaXNwYXRjaFVJIHtcbiAgcHJpdmF0ZSBodWRUb3A6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZExlZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkUm91dGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZEJ1ZGdldDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQnVkZ2V0QmFyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZTogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBwcm9tcHRCYXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb21wdFRhZzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcHJvbXB0VGV4dDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYm9hcmRzQ29udGFpbmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBib251c1N0cmlwOiBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIG92ZXJsYXlUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdGl0bGVCZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydDogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBvdmVybGF5RmVlZGJhY2s6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrQ2FyZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmJFeWVicm93OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmYlRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmYkRlc2M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZiQm94QTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmJCb3hCOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmYk1hdGhBOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmYk1hdGhCOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5OZXh0TGVnOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIG92ZXJsYXlTdW1tYXJ5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5Q2FyZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtRXllYnJvdzogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bURlc2M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bUJ1ZGdldDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtQWNjdXJhY3k6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1Cb251c2VzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJvYXJkczogUmVjb3JkPFxuICAgICdBJyB8ICdCJyxcbiAgICB7XG4gICAgICBlbDogSFRNTEVsZW1lbnQ7XG4gICAgICBpY29uOiBIVE1MSW1hZ2VFbGVtZW50O1xuICAgICAgbmFtZTogSFRNTEVsZW1lbnQ7XG4gICAgICBsb2NrOiBIVE1MRWxlbWVudDtcbiAgICAgIG9mZmVyOiBIVE1MRWxlbWVudDtcbiAgICAgIGFyYzogU1ZHQ2lyY2xlRWxlbWVudDtcbiAgICAgIGFyY1R4dDogU1ZHVGV4dEVsZW1lbnQ7XG4gICAgICByYXRlTGJsOiBIVE1MRWxlbWVudDtcbiAgICAgIHJhdGVWYWw6IEhUTUxFbGVtZW50O1xuICAgICAgZm9ybXVsYTogSFRNTEVsZW1lbnQ7XG4gICAgICBzbGlkZXI6IEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgICBtaW51czogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgICBwbHVzOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICAgIHRpY2tNaW46IEhUTUxFbGVtZW50O1xuICAgICAgdGlja01heDogSFRNTEVsZW1lbnQ7XG4gICAgICBkaXNwYXRjaEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgfVxuICA+O1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgY2FsbGJhY2tzOiBVSUNhbGxiYWNrcykge1xuICAgIHRoaXMuaHVkVG9wID0gdGhpcy5tdXN0R2V0KCdodWQtdG9wJyk7XG4gICAgdGhpcy5odWRMZWcgPSB0aGlzLm11c3RHZXQoJ2h1ZC1sZWcnKTtcbiAgICB0aGlzLmh1ZFJvdXRlID0gdGhpcy5tdXN0R2V0KCdodWQtcm91dGUnKTtcbiAgICB0aGlzLmh1ZEJ1ZGdldCA9IHRoaXMubXVzdEdldCgnaHVkLWJ1ZGdldCcpO1xuICAgIHRoaXMuaHVkQnVkZ2V0QmFyID0gdGhpcy5tdXN0R2V0KCdodWQtYnVkZ2V0LWJhcicpO1xuICAgIHRoaXMuaHVkU2NvcmUgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuYnRuTXV0ZSA9IHRoaXMubXVzdEdldCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMucHJvbXB0QmFyID0gdGhpcy5tdXN0R2V0KCdwcm9tcHQtYmFyJyk7XG4gICAgdGhpcy5wcm9tcHRUYWcgPSB0aGlzLm11c3RHZXQoJ3Byb21wdC10YWcnKTtcbiAgICB0aGlzLnByb21wdFRleHQgPSB0aGlzLm11c3RHZXQoJ3Byb21wdC10ZXh0Jyk7XG4gICAgdGhpcy5ib2FyZHNDb250YWluZXIgPSB0aGlzLm11c3RHZXQoJ2JvYXJkcy1jb250YWluZXInKTtcbiAgICB0aGlzLmJvbnVzU3RyaXAgPSB0aGlzLm11c3RHZXQoJ2JvbnVzLXN0cmlwJyk7XG5cbiAgICB0aGlzLm92ZXJsYXlUaXRsZSA9IHRoaXMubXVzdEdldCgnb3ZlcmxheS10aXRsZScpO1xuICAgIHRoaXMudGl0bGVCZXN0ID0gdGhpcy5tdXN0R2V0KCd0aXRsZS1iZXN0Jyk7XG4gICAgdGhpcy5idG5TdGFydCA9IHRoaXMubXVzdEdldCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLm92ZXJsYXlGZWVkYmFjayA9IHRoaXMubXVzdEdldCgnb3ZlcmxheS1mZWVkYmFjaycpO1xuICAgIHRoaXMuZmVlZGJhY2tDYXJkID0gdGhpcy5tdXN0R2V0KCdmZWVkYmFjay1jYXJkJyk7XG4gICAgdGhpcy5mYkV5ZWJyb3cgPSB0aGlzLm11c3RHZXQoJ2ZiLWV5ZWJyb3cnKTtcbiAgICB0aGlzLmZiVGl0bGUgPSB0aGlzLm11c3RHZXQoJ2ZiLXRpdGxlJyk7XG4gICAgdGhpcy5mYkRlc2MgPSB0aGlzLm11c3RHZXQoJ2ZiLWRlc2MnKTtcbiAgICB0aGlzLmZiQm94QSA9IHRoaXMubXVzdEdldCgnZmItYm94LWEnKTtcbiAgICB0aGlzLmZiQm94QiA9IHRoaXMubXVzdEdldCgnZmItYm94LWInKTtcbiAgICB0aGlzLmZiTWF0aEEgPSB0aGlzLm11c3RHZXQoJ2ZiLW1hdGgtYScpO1xuICAgIHRoaXMuZmJNYXRoQiA9IHRoaXMubXVzdEdldCgnZmItbWF0aC1iJyk7XG4gICAgdGhpcy5idG5OZXh0TGVnID0gdGhpcy5tdXN0R2V0KCdidG4tbmV4dC1sZWcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMub3ZlcmxheVN1bW1hcnkgPSB0aGlzLm11c3RHZXQoJ292ZXJsYXktc3VtbWFyeScpO1xuICAgIHRoaXMuc3VtbWFyeUNhcmQgPSB0aGlzLm11c3RHZXQoJ3N1bW1hcnktY2FyZCcpO1xuICAgIHRoaXMuc3VtRXllYnJvdyA9IHRoaXMubXVzdEdldCgnc3VtLWV5ZWJyb3cnKTtcbiAgICB0aGlzLnN1bVRpdGxlID0gdGhpcy5tdXN0R2V0KCdzdW0tdGl0bGUnKTtcbiAgICB0aGlzLnN1bURlc2MgPSB0aGlzLm11c3RHZXQoJ3N1bS1kZXNjJyk7XG4gICAgdGhpcy5zdW1CdWRnZXQgPSB0aGlzLm11c3RHZXQoJ3N1bS1idWRnZXQnKTtcbiAgICB0aGlzLnN1bUFjY3VyYWN5ID0gdGhpcy5tdXN0R2V0KCdzdW0tYWNjdXJhY3knKTtcbiAgICB0aGlzLnN1bVNjb3JlID0gdGhpcy5tdXN0R2V0KCdzdW0tc2NvcmUnKTtcbiAgICB0aGlzLnN1bUJvbnVzZXMgPSB0aGlzLm11c3RHZXQoJ3N1bS1ib251c2VzJyk7XG4gICAgdGhpcy5idG5SZXN0YXJ0ID0gdGhpcy5tdXN0R2V0KCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5ib2FyZHMgPSB7XG4gICAgICBBOiB0aGlzLmJpbmRCb2FyZCgnYScsICdBJyksXG4gICAgICBCOiB0aGlzLmJpbmRCb2FyZCgnYicsICdCJyksXG4gICAgfTtcblxuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCkpO1xuICAgIHRoaXMuYnRuTmV4dExlZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uTmV4dExlZygpKTtcbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNhbGxiYWNrcy5vblJlc3RhcnQoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYWxsYmFja3Mub25Ub2dnbGVNdXRlKCkpO1xuXG4gICAgLy8gUHJlbG9hZCBhbGwgNCBib2FyZCBzcHJpdGUgaWNvbnMgc28gbGVnIHRyYW5zaXRpb25zIHN3YXAgaW5zdGFudGFuZW91c2x5XG4gICAgZm9yIChjb25zdCBzcmMgb2YgW1xuICAgICAgJ2Fzc2V0cy9zcHJpdGVzL2NhcmdvX3BhY2sucG5nJyxcbiAgICAgICdhc3NldHMvc3ByaXRlcy9jYXJnb19wYWNrX2IucG5nJyxcbiAgICAgICdhc3NldHMvc3ByaXRlcy9kZWxpdmVyeV9kcm9uZS5wbmcnLFxuICAgICAgJ2Fzc2V0cy9zcHJpdGVzL2RlbGl2ZXJ5X2Ryb25lX2IucG5nJyxcbiAgICBdKSB7XG4gICAgICBjb25zdCBpbWcgPSBuZXcgSW1hZ2UoKTtcbiAgICAgIGltZy5zcmMgPSBzcmM7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBtdXN0R2V0KGlkOiBzdHJpbmcpOiBIVE1MRWxlbWVudCB7XG4gICAgY29uc3QgZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChpZCk7XG4gICAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIFVJIGVsZW1lbnQgIyR7aWR9YCk7XG4gICAgcmV0dXJuIGVsO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQm9hcmQoc3VmZml4OiAnYScgfCAnYicsIHNpZGU6ICdBJyB8ICdCJykge1xuICAgIGNvbnN0IGVsID0gdGhpcy5tdXN0R2V0KGBib2FyZC0ke3N1ZmZpeH1gKTtcbiAgICBjb25zdCBpY29uID0gdGhpcy5tdXN0R2V0KGBpY29uLSR7c3VmZml4fWApIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gICAgY29uc3QgbmFtZSA9IHRoaXMubXVzdEdldChgbmFtZS0ke3N1ZmZpeH1gKTtcbiAgICBjb25zdCBsb2NrID0gdGhpcy5tdXN0R2V0KGBsb2NrLSR7c3VmZml4fWApO1xuICAgIGNvbnN0IG9mZmVyID0gdGhpcy5tdXN0R2V0KGBvZmZlci0ke3N1ZmZpeH1gKTtcbiAgICBjb25zdCBhcmMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgYXJjLSR7c3VmZml4fWApIGFzIHVua25vd24gYXMgU1ZHQ2lyY2xlRWxlbWVudDtcbiAgICBjb25zdCBhcmNUeHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChgYXJjLXR4dC0ke3N1ZmZpeH1gKSBhcyB1bmtub3duIGFzIFNWR1RleHRFbGVtZW50O1xuICAgIGNvbnN0IHJhdGVMYmwgPSB0aGlzLm11c3RHZXQoYHJhdGUtbGJsLSR7c3VmZml4fWApO1xuICAgIGNvbnN0IHJhdGVWYWwgPSB0aGlzLm11c3RHZXQoYHJhdGUtdmFsLSR7c3VmZml4fWApO1xuICAgIGNvbnN0IGZvcm11bGEgPSB0aGlzLm11c3RHZXQoYGZvcm11bGEtJHtzdWZmaXh9YCk7XG4gICAgY29uc3Qgc2xpZGVyID0gdGhpcy5tdXN0R2V0KGBzbGlkZXItJHtzdWZmaXh9YCkgYXMgSFRNTElucHV0RWxlbWVudDtcbiAgICBjb25zdCBtaW51cyA9IHRoaXMubXVzdEdldChgbWludXMtJHtzdWZmaXh9YCkgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgY29uc3QgcGx1cyA9IHRoaXMubXVzdEdldChgcGx1cy0ke3N1ZmZpeH1gKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCB0aWNrTWluID0gdGhpcy5tdXN0R2V0KGB0aWNrLW1pbi0ke3N1ZmZpeH1gKTtcbiAgICBjb25zdCB0aWNrTWF4ID0gdGhpcy5tdXN0R2V0KGB0aWNrLW1heC0ke3N1ZmZpeH1gKTtcbiAgICBjb25zdCBkaXNwYXRjaEJ0biA9IHRoaXMubXVzdEdldChgZGlzcGF0Y2gtJHtzdWZmaXh9YCkgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBzbGlkZXIuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkRpYWxDaGFuZ2Uoc2lkZSwgTnVtYmVyKHNsaWRlci52YWx1ZSkpO1xuICAgIH0pO1xuICAgIG1pbnVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KDEsIE51bWJlcihzbGlkZXIudmFsdWUpIC0gMSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkRpYWxDaGFuZ2Uoc2lkZSwgbmV4dCk7XG4gICAgfSk7XG4gICAgcGx1cy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG1heCA9IE51bWJlcihzbGlkZXIubWF4KTtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1pbihtYXgsIE51bWJlcihzbGlkZXIudmFsdWUpICsgMSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkRpYWxDaGFuZ2Uoc2lkZSwgbmV4dCk7XG4gICAgfSk7XG4gICAgZGlzcGF0Y2hCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vbkRpc3BhdGNoKHNpZGUpO1xuICAgIH0pO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGVsLFxuICAgICAgaWNvbixcbiAgICAgIG5hbWUsXG4gICAgICBsb2NrLFxuICAgICAgb2ZmZXIsXG4gICAgICBhcmMsXG4gICAgICBhcmNUeHQsXG4gICAgICByYXRlTGJsLFxuICAgICAgcmF0ZVZhbCxcbiAgICAgIGZvcm11bGEsXG4gICAgICBzbGlkZXIsXG4gICAgICBtaW51cyxcbiAgICAgIHBsdXMsXG4gICAgICB0aWNrTWluLFxuICAgICAgdGlja01heCxcbiAgICAgIGRpc3BhdGNoQnRuLFxuICAgIH07XG4gIH1cblxuICBzZXRNdXRlZEljb24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBzaG93VGl0bGUoc3RhdHM6IFNhdmVkU3RhdHMpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlTdW1tYXJ5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucHJvbXB0QmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYm9hcmRzQ29udGFpbmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuYm9udXNTdHJpcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcblxuICAgIGlmIChzdGF0cy5iZXN0U2NvcmUgPiAwKSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke3N0YXRzLmJlc3RTY29yZX0gIFx1MjAyMiAgQkVTVCBCVURHRVQ6ICQke3N0YXRzLmJlc3RCdWRnZXR9ICBcdTIwMjIgIFJFTEFZUzogJHtzdGF0cy5yZWxheXNDb21wbGV0ZWR9YDtcbiAgICAgIHRoaXMudGl0bGVCZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlQmVzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBzaG93UGxheWluZygpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlGZWVkYmFjay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlTdW1tYXJ5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucHJvbXB0QmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYm9hcmRzQ29udGFpbmVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuYm9udXNTdHJpcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHVwZGF0ZUh1ZChsZWdJbmRleDogbnVtYmVyLCBsZWc6IFJlbGF5TGVnLCBidWRnZXQ6IG51bWJlciwgbWF4QnVkZ2V0OiBudW1iZXIsIHNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmh1ZExlZy50ZXh0Q29udGVudCA9IGAke01hdGgubWluKGxlZ0luZGV4ICsgMSwgVE9UQUxfTEVHUyl9IC8gJHtUT1RBTF9MRUdTfWA7XG4gICAgdGhpcy5odWRSb3V0ZS50ZXh0Q29udGVudCA9IGAke2xlZy5mcm9tQ2l0eS5zcGxpdCgnICcpWzBdfSBcdTIxOTIgJHtsZWcudG9DaXR5LnNwbGl0KCcgJylbMF19YDtcbiAgICB0aGlzLmh1ZEJ1ZGdldC50ZXh0Q29udGVudCA9IGAkJHtidWRnZXR9YDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYCR7c2NvcmV9YDtcblxuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKGJ1ZGdldCAvIG1heEJ1ZGdldCkgKiAxMDApKTtcbiAgICB0aGlzLmh1ZEJ1ZGdldEJhci5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLmh1ZEJ1ZGdldEJhci5jbGFzc0xpc3QucmVtb3ZlKCd3YXJuJywgJ2RhbmdlcicpO1xuICAgIHRoaXMuaHVkQnVkZ2V0LmNsYXNzTGlzdC5yZW1vdmUoJ3RlYWwnLCAnYW1iZXInLCAnY29yYWwnKTtcblxuICAgIGlmIChidWRnZXQgPD0gMzApIHtcbiAgICAgIHRoaXMuaHVkQnVkZ2V0QmFyLmNsYXNzTGlzdC5hZGQoJ2RhbmdlcicpO1xuICAgICAgdGhpcy5odWRCdWRnZXQuY2xhc3NMaXN0LmFkZCgnY29yYWwnKTtcbiAgICB9IGVsc2UgaWYgKGJ1ZGdldCA8PSA2MCkge1xuICAgICAgdGhpcy5odWRCdWRnZXRCYXIuY2xhc3NMaXN0LmFkZCgnd2FybicpO1xuICAgICAgdGhpcy5odWRCdWRnZXQuY2xhc3NMaXN0LmFkZCgnYW1iZXInKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRCdWRnZXQuY2xhc3NMaXN0LmFkZCgndGVhbCcpO1xuICAgIH1cbiAgfVxuXG4gIHJlbmRlckxlZyhsZWc6IFJlbGF5TGVnLCBkaWFsQTogbnVtYmVyLCBkaWFsQjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgaXNQcmljZSA9IGxlZy50eXBlID09PSAncHJpY2UnO1xuICAgIHRoaXMucHJvbXB0VGFnLnRleHRDb250ZW50ID0gaXNQcmljZSA/ICdTVVBQTFkgUEFDS1MnIDogJ0RFTElWRVJZIERST05FUyc7XG4gICAgdGhpcy5wcm9tcHRUYWcuY2xhc3NMaXN0LnRvZ2dsZSgnc3BlZWQnLCAhaXNQcmljZSk7XG4gICAgdGhpcy5wcm9tcHRUZXh0LnRleHRDb250ZW50ID0gaXNQcmljZVxuICAgICAgPyAnUElDSyBUSEUgQkVUVEVSIEJVWSBcdTIwMTQgTG93ZXN0IENvc3QgcGVyIEtpbG9ncmFtICgkL2tnKSdcbiAgICAgIDogJ1BJQ0sgVEhFIEZBU1RFU1QgRFJPTkUgXHUyMDE0IEhpZ2hlc3QgU3BlZWQgcGVyIEhvdXIgKGttL2hyKSc7XG5cbiAgICB0aGlzLnNldHVwQm9hcmQoJ0EnLCBsZWcsIGxlZy5vcHRpb25BLCBkaWFsQSk7XG4gICAgdGhpcy5zZXR1cEJvYXJkKCdCJywgbGVnLCBsZWcub3B0aW9uQiwgZGlhbEIpO1xuICAgIHRoaXMudXBkYXRlQm9udXNIaW50KGRpYWxBID09PSAxICYmIGRpYWxCID09PSAxKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBCb2FyZChzaWRlOiAnQScgfCAnQicsIGxlZzogUmVsYXlMZWcsIG9wdDogT2ZmZXJPcHRpb24sIGRpYWxWYWw6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGIgPSB0aGlzLmJvYXJkc1tzaWRlXTtcbiAgICBjb25zdCBpc1ByaWNlID0gbGVnLnR5cGUgPT09ICdwcmljZSc7XG4gICAgY29uc3QgdW5pdCA9IGlzUHJpY2UgPyAna2cnIDogJ2hyJztcblxuICAgIGIuZWwuY2xhc3NMaXN0LnJlbW92ZSgnd2lubmVyLWZsYXNoJywgJ3dyb25nLWZsYXNoJyk7XG4gICAgYi5pY29uLnNyYyA9IGlzUHJpY2VcbiAgICAgID8gc2lkZSA9PT0gJ0EnXG4gICAgICAgID8gJ2Fzc2V0cy9zcHJpdGVzL2NhcmdvX3BhY2sucG5nJ1xuICAgICAgICA6ICdhc3NldHMvc3ByaXRlcy9jYXJnb19wYWNrX2IucG5nJ1xuICAgICAgOiBzaWRlID09PSAnQSdcbiAgICAgICAgPyAnYXNzZXRzL3Nwcml0ZXMvZGVsaXZlcnlfZHJvbmUucG5nJ1xuICAgICAgICA6ICdhc3NldHMvc3ByaXRlcy9kZWxpdmVyeV9kcm9uZV9iLnBuZyc7XG4gICAgYi5uYW1lLnRleHRDb250ZW50ID0gb3B0Lm5hbWU7XG4gICAgYi5vZmZlci50ZXh0Q29udGVudCA9IGZvcm1hdE9mZmVyKGxlZy50eXBlLCBvcHQudG90YWxWYWx1ZSwgb3B0LnF1YW50aXR5KTtcblxuICAgIGIuc2xpZGVyLm1pbiA9ICcxJztcbiAgICBiLnNsaWRlci5tYXggPSBTdHJpbmcob3B0LnF1YW50aXR5KTtcbiAgICBiLnNsaWRlci52YWx1ZSA9IFN0cmluZyhkaWFsVmFsKTtcbiAgICBiLnRpY2tNaW4udGV4dENvbnRlbnQgPSBgMSAke3VuaXR9IChVTklUKWA7XG4gICAgYi50aWNrTWF4LnRleHRDb250ZW50ID0gYCR7b3B0LnF1YW50aXR5fSAke3VuaXR9YDtcbiAgICBiLmRpc3BhdGNoQnRuLnRleHRDb250ZW50ID0gYERJU1BBVENIICR7c2lkZX1gO1xuICAgIGIuZGlzcGF0Y2hCdG4uZGlzYWJsZWQgPSBmYWxzZTtcblxuICAgIHRoaXMudXBkYXRlRGlhbFZpc3VhbChzaWRlLCBsZWcsIG9wdCwgZGlhbFZhbCk7XG4gIH1cblxuICB1cGRhdGVEaWFsVmlzdWFsKHNpZGU6ICdBJyB8ICdCJywgbGVnOiBSZWxheUxlZywgb3B0OiBPZmZlck9wdGlvbiwgZGlhbFZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYiA9IHRoaXMuYm9hcmRzW3NpZGVdO1xuICAgIGNvbnN0IGlzUHJpY2UgPSBsZWcudHlwZSA9PT0gJ3ByaWNlJztcbiAgICBjb25zdCB1bml0ID0gaXNQcmljZSA/ICdrZycgOiAnaHInO1xuICAgIGNvbnN0IGlzTm9ybWFsaXplZCA9IGRpYWxWYWwgPT09IDE7XG5cbiAgICBiLnNsaWRlci52YWx1ZSA9IFN0cmluZyhkaWFsVmFsKTtcbiAgICBiLm1pbnVzLmRpc2FibGVkID0gZGlhbFZhbCA8PSAxO1xuICAgIGIucGx1cy5kaXNhYmxlZCA9IGRpYWxWYWwgPj0gb3B0LnF1YW50aXR5O1xuXG4gICAgLy8gQXJjIHByb2dyZXNzOiBmdWxsIGNpcmNsZSBhdCBidW5kbGUgc2l6ZSwgdGlnaHQgdW5pdCBpbmRpY2F0b3IgYXQgMVxuICAgIGNvbnN0IHJhdGlvID0gZGlhbFZhbCAvIG9wdC5xdWFudGl0eTtcbiAgICBjb25zdCBvZmZzZXQgPSBBUkNfQ0lSQ1VNRkVSRU5DRSAqICgxIC0gcmF0aW8pO1xuICAgIGIuYXJjLnN0eWxlLnN0cm9rZURhc2hvZmZzZXQgPSBgJHtvZmZzZXQudG9GaXhlZCgxKX1gO1xuICAgIGIuYXJjLnN0eWxlLnN0cm9rZSA9IGlzTm9ybWFsaXplZCA/ICcjZmZiODM4JyA6IHNpZGUgPT09ICdBJyA/ICcjMjJlM2QwJyA6ICcjNjJkNGZmJztcbiAgICBiLmFyY1R4dC50ZXh0Q29udGVudCA9IGAke2RpYWxWYWx9YDtcblxuICAgIGNvbnN0IHNjYWxlZFZhbCA9IE1hdGgucm91bmQob3B0LnVuaXRSYXRlICogZGlhbFZhbCAqIDEwMCkgLyAxMDA7XG5cbiAgICBpZiAoaXNOb3JtYWxpemVkKSB7XG4gICAgICBiLmVsLmNsYXNzTGlzdC5hZGQoJ25vcm1hbGl6ZWQnKTtcbiAgICAgIGIubG9jay5jbGFzc0xpc3QuYWRkKCdsb2NrZWQnKTtcbiAgICAgIGIubG9jay50ZXh0Q29udGVudCA9ICdQRVItMSBMT0NLRUQgXHUyNzEzJztcbiAgICAgIGIucmF0ZUxibC50ZXh0Q29udGVudCA9IGlzUHJpY2UgPyAnVU5JVCBQUklDRSAoUEVSIDEgS0cpJyA6ICdVTklUIFNQRUVEIChQRVIgMSBIUiknO1xuICAgICAgYi5yYXRlVmFsLnRleHRDb250ZW50ID0gZm9ybWF0UmF0ZShsZWcudHlwZSwgb3B0LnVuaXRSYXRlKTtcbiAgICAgIGIuZm9ybXVsYS50ZXh0Q29udGVudCA9IGlzUHJpY2VcbiAgICAgICAgPyBgJHtmb3JtYXRNb25leShvcHQudG90YWxWYWx1ZSl9IFx1MDBGNyAke29wdC5xdWFudGl0eX0gPSAke2Zvcm1hdFJhdGUobGVnLnR5cGUsIG9wdC51bml0UmF0ZSl9YFxuICAgICAgICA6IGAke29wdC50b3RhbFZhbHVlfSBcdTAwRjcgJHtvcHQucXVhbnRpdHl9ID0gJHtmb3JtYXRSYXRlKGxlZy50eXBlLCBvcHQudW5pdFJhdGUpfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGIuZWwuY2xhc3NMaXN0LnJlbW92ZSgnbm9ybWFsaXplZCcpO1xuICAgICAgYi5sb2NrLmNsYXNzTGlzdC5yZW1vdmUoJ2xvY2tlZCcpO1xuICAgICAgYi5sb2NrLnRleHRDb250ZW50ID0gYERJQUwgVE8gMSAke3VuaXQudG9VcHBlckNhc2UoKX1gO1xuICAgICAgYi5yYXRlTGJsLnRleHRDb250ZW50ID0gYFNDQUxFRCBGT1IgJHtkaWFsVmFsfSAke3VuaXQudG9VcHBlckNhc2UoKX1gO1xuICAgICAgYi5yYXRlVmFsLnRleHRDb250ZW50ID0gaXNQcmljZVxuICAgICAgICA/IGZvcm1hdE1vbmV5KHNjYWxlZFZhbClcbiAgICAgICAgOiBgJHtOdW1iZXIuaXNJbnRlZ2VyKHNjYWxlZFZhbCkgPyBzY2FsZWRWYWwgOiBzY2FsZWRWYWwudG9GaXhlZCgxKX0ga21gO1xuICAgICAgYi5mb3JtdWxhLnRleHRDb250ZW50ID0gYFNsaWRlIHRvIDEgJHt1bml0fSB0byBub3JtYWxpemVgO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZUJvbnVzSGludChib3RoTm9ybWFsaXplZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYm9udXNTdHJpcC5jbGFzc0xpc3QudG9nZ2xlKCdyZWFkeScsIGJvdGhOb3JtYWxpemVkKTtcbiAgICB0aGlzLmJvbnVzU3RyaXAudGV4dENvbnRlbnQgPSBib3RoTm9ybWFsaXplZFxuICAgICAgPyAnXHUyNjA1IFBFUkZFQ1QgUkFURSBSRUFEWSBcdTIwMTQgQm90aCBib2FyZHMgbm9ybWFsaXplZCEgUGljayB0aGUgd2lubmVyIGZvciArJDEwIEJ1ZGdldCBCb251cyEnXG4gICAgICA6ICdEaWFsIGJvdGggYm9hcmRzIHRvIDEgZm9yIGEgKyQxMCBQZXJmZWN0IFJhdGUgQm9udXMgXHUyMDE0IG9yIGRpc3BhdGNoIGRpcmVjdGx5ISc7XG4gIH1cblxuICBzaG93RmVlZGJhY2sob3V0Y29tZTogTGVnT3V0Y29tZSwgaXNMYXN0T3JGYWlsZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCB7IGxlZywgcGlja2VkLCBjb3JyZWN0LCBwZXJmZWN0UmF0ZUJvbnVzLCBidWRnZXREZWx0YSB9ID0gb3V0Y29tZTtcbiAgICB0aGlzLmJvYXJkcy5BLmRpc3BhdGNoQnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB0aGlzLmJvYXJkcy5CLmRpc3BhdGNoQnRuLmRpc2FibGVkID0gdHJ1ZTtcblxuICAgIHRoaXMuYm9hcmRzW3BpY2tlZF0uZWwuY2xhc3NMaXN0LmFkZChjb3JyZWN0ID8gJ3dpbm5lci1mbGFzaCcgOiAnd3JvbmctZmxhc2gnKTtcblxuICAgIHRoaXMuZmVlZGJhY2tDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ2FsZXJ0JywgJ2dvbGQnKTtcbiAgICBpZiAoY29ycmVjdCkge1xuICAgICAgdGhpcy5mZWVkYmFja0NhcmQuY2xhc3NMaXN0LnRvZ2dsZSgnZ29sZCcsIHBlcmZlY3RSYXRlQm9udXMpO1xuICAgICAgdGhpcy5mYkV5ZWJyb3cudGV4dENvbnRlbnQgPSBwZXJmZWN0UmF0ZUJvbnVzID8gJ1BFUkZFQ1QgVU5JVCBSQVRFJyA6ICdESVNQQVRDSCBDT05GSVJNRUQnO1xuICAgICAgdGhpcy5mYlRpdGxlLnRleHRDb250ZW50ID0gcGVyZmVjdFJhdGVCb251c1xuICAgICAgICA/IGBQRVJGRUNUIFJBVEUhICskJHtidWRnZXREZWx0YX0gQk9OVVNgXG4gICAgICAgIDogJ0ZBU1QgRElTUEFUQ0ghJztcbiAgICAgIHRoaXMuZmJEZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgbGVnLnR5cGUgPT09ICdwcmljZSdcbiAgICAgICAgICA/IGBPcHRpb24gJHtsZWcud2lubmVyfSBoYXMgdGhlIGxvd2VyIGNvc3QgcGVyIGtpbG9ncmFtLmBcbiAgICAgICAgICA6IGBPcHRpb24gJHtsZWcud2lubmVyfSBoYXMgdGhlIGhpZ2hlciBzcGVlZCBwZXIgaG91ci5gO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQ2FyZC5jbGFzc0xpc3QuYWRkKCdhbGVydCcpO1xuICAgICAgdGhpcy5mYkV5ZWJyb3cudGV4dENvbnRlbnQgPSAnSU5FRkZJQ0lFTlQgRElTUEFUQ0gnO1xuICAgICAgdGhpcy5mYlRpdGxlLnRleHRDb250ZW50ID0gYEJVREdFVCBEUkFJTiAke2J1ZGdldERlbHRhIDwgMCA/IGAtJCR7TWF0aC5hYnMoYnVkZ2V0RGVsdGEpfWAgOiAnJDAnfWA7XG4gICAgICB0aGlzLmZiRGVzYy50ZXh0Q29udGVudCA9XG4gICAgICAgIGxlZy50eXBlID09PSAncHJpY2UnXG4gICAgICAgICAgPyBgT3B0aW9uICR7bGVnLndpbm5lcn0gd2FzIHRoZSBiZXR0ZXIgYnV5IChsb3dlciAkL2tnKS4gQ29tcGFyZSBib3RoIHBlci0xIHVuaXQgcmF0ZXMgYmVsb3c6YFxuICAgICAgICAgIDogYE9wdGlvbiAke2xlZy53aW5uZXJ9IHdhcyBmYXN0ZXIgKGhpZ2hlciBrbS9ocikuIENvbXBhcmUgYm90aCBwZXItMSB1bml0IHJhdGVzIGJlbG93OmA7XG4gICAgfVxuXG4gICAgY29uc3Qgb3B0QSA9IGxlZy5vcHRpb25BO1xuICAgIGNvbnN0IG9wdEIgPSBsZWcub3B0aW9uQjtcbiAgICBjb25zdCB1bml0ID0gbGVnLnR5cGUgPT09ICdwcmljZScgPyAna2cnIDogJ2hyJztcblxuICAgIHRoaXMuZmJNYXRoQS50ZXh0Q29udGVudCA9XG4gICAgICBsZWcudHlwZSA9PT0gJ3ByaWNlJ1xuICAgICAgICA/IGAke2Zvcm1hdE1vbmV5KG9wdEEudG90YWxWYWx1ZSl9IFx1MDBGNyAke29wdEEucXVhbnRpdHl9ICR7dW5pdH0gPSAke2Zvcm1hdFJhdGUobGVnLnR5cGUsIG9wdEEudW5pdFJhdGUpfWBcbiAgICAgICAgOiBgJHtvcHRBLnRvdGFsVmFsdWV9IGttIFx1MDBGNyAke29wdEEucXVhbnRpdHl9ICR7dW5pdH0gPSAke2Zvcm1hdFJhdGUobGVnLnR5cGUsIG9wdEEudW5pdFJhdGUpfWA7XG4gICAgdGhpcy5mYk1hdGhCLnRleHRDb250ZW50ID1cbiAgICAgIGxlZy50eXBlID09PSAncHJpY2UnXG4gICAgICAgID8gYCR7Zm9ybWF0TW9uZXkob3B0Qi50b3RhbFZhbHVlKX0gXHUwMEY3ICR7b3B0Qi5xdWFudGl0eX0gJHt1bml0fSA9ICR7Zm9ybWF0UmF0ZShsZWcudHlwZSwgb3B0Qi51bml0UmF0ZSl9YFxuICAgICAgICA6IGAke29wdEIudG90YWxWYWx1ZX0ga20gXHUwMEY3ICR7b3B0Qi5xdWFudGl0eX0gJHt1bml0fSA9ICR7Zm9ybWF0UmF0ZShsZWcudHlwZSwgb3B0Qi51bml0UmF0ZSl9YDtcblxuICAgIHRoaXMuZmJCb3hBLmNsYXNzTGlzdC5yZW1vdmUoJ3dpbicsICdsb3NlJyk7XG4gICAgdGhpcy5mYkJveEIuY2xhc3NMaXN0LnJlbW92ZSgnd2luJywgJ2xvc2UnKTtcbiAgICB0aGlzLmZiQm94QS5jbGFzc0xpc3QuYWRkKGxlZy53aW5uZXIgPT09ICdBJyA/ICd3aW4nIDogJ2xvc2UnKTtcbiAgICB0aGlzLmZiQm94Qi5jbGFzc0xpc3QuYWRkKGxlZy53aW5uZXIgPT09ICdCJyA/ICd3aW4nIDogJ2xvc2UnKTtcblxuICAgIHRoaXMuYnRuTmV4dExlZy50ZXh0Q29udGVudCA9IGlzTGFzdE9yRmFpbGVkID8gJ1ZJRVcgUkVQT1JUIFx1MjE5MicgOiAnTkVYVCBMRUcgXHUyMTkyJztcbiAgICB0aGlzLm92ZXJsYXlGZWVkYmFjay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dTdW1tYXJ5KFxuICAgIHZpY3Rvcnk6IGJvb2xlYW4sXG4gICAgYnVkZ2V0OiBudW1iZXIsXG4gICAgY29ycmVjdENvdW50OiBudW1iZXIsXG4gICAgdG90YWxBdHRlbXB0ZWQ6IG51bWJlcixcbiAgICBwZXJmZWN0Qm9udXNlczogbnVtYmVyLFxuICAgIHNjb3JlOiBudW1iZXIsXG4gICAgc3RhdHM6IFNhdmVkU3RhdHNcbiAgKTogdm9pZCB7XG4gICAgdGhpcy5vdmVybGF5RmVlZGJhY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5Q2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdhbGVydCcsICdnb2xkJyk7XG5cbiAgICBpZiAodmljdG9yeSkge1xuICAgICAgdGhpcy5zdW1tYXJ5Q2FyZC5jbGFzc0xpc3QuYWRkKCdnb2xkJyk7XG4gICAgICB0aGlzLnN1bUV5ZWJyb3cudGV4dENvbnRlbnQgPSAnQ1JPU1MtQ09VTlRSWSBSRUxBWSBDT01QTEVURSc7XG4gICAgICB0aGlzLnN1bVRpdGxlLnRleHRDb250ZW50ID0gJ01JU1NJT04gQ09NUExFVEUnO1xuICAgICAgdGhpcy5zdW1EZXNjLnRleHRDb250ZW50ID1cbiAgICAgICAgJ0FsbCA4IGNvdXJpZXIgc2VjdG9ycyBjbGVhcmVkISBZb3VyIHVuaXQtcmF0ZSBwcmVjaXNpb24ga2VwdCB0aGUgcmVsYXkgb24gYnVkZ2V0IGFuZCBvbiBzY2hlZHVsZS4nO1xuICAgICAgdGhpcy5idG5SZXN0YXJ0LnRleHRDb250ZW50ID0gJ1BMQVkgQUdBSU4nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1bW1hcnlDYXJkLmNsYXNzTGlzdC5hZGQoJ2FsZXJ0Jyk7XG4gICAgICB0aGlzLnN1bUV5ZWJyb3cudGV4dENvbnRlbnQgPSAnRElTUEFUQ0ggQlVER0VUIERFUExFVEVEJztcbiAgICAgIHRoaXMuc3VtVGl0bGUudGV4dENvbnRlbnQgPSAnT1VUIE9GIEJVREdFVCc7XG4gICAgICB0aGlzLnN1bURlc2MudGV4dENvbnRlbnQgPVxuICAgICAgICAnWW91ciBjb3VyaWVyIGZ1bmRzIHJhbiBvdXQgYmVmb3JlIHJlYWNoaW5nIHRoZSBDb2FzdGFsIFRlcm1pbmFsLiBEaWFsIGJvdGggb2ZmZXJzIHRvIDEgdG8gY29tcGFyZSB1bml0IHJhdGVzISc7XG4gICAgICB0aGlzLmJ0blJlc3RhcnQudGV4dENvbnRlbnQgPSAnUkVUUlkgUkVMQVknO1xuICAgIH1cblxuICAgIHRoaXMuc3VtQnVkZ2V0LnRleHRDb250ZW50ID0gYCQke2J1ZGdldH1gO1xuICAgIHRoaXMuc3VtQWNjdXJhY3kudGV4dENvbnRlbnQgPSBgJHtjb3JyZWN0Q291bnR9IC8gJHtNYXRoLm1heCgxLCB0b3RhbEF0dGVtcHRlZCl9YDtcbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gYCR7c2NvcmV9YDtcbiAgICB0aGlzLnN1bUJvbnVzZXMudGV4dENvbnRlbnQgPSBgUGVyZmVjdCBSYXRlIEJvbnVzZXM6ICR7cGVyZmVjdEJvbnVzZXN9ICBcdTIwMjIgIEJlc3QgU2NvcmU6ICR7c3RhdHMuYmVzdFNjb3JlfWA7XG5cbiAgICB0aGlzLm92ZXJsYXlTdW1tYXJ5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNaO0FBQUEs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SSxHQUFHO0FBQUEsSUFDdkQsRUFBRSxNQUFNLFNBQVMsTUFBTSxHQUFHLElBQUksR0FBRyxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksR0FBRztBQUFBLElBQ3ZELEVBQUUsTUFBTSxTQUFTLE1BQU0sR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksR0FBRyxJQUFJLEdBQUc7QUFBQTtBQUFBLElBR3ZELEVBQUUsTUFBTSxTQUFTLE1BQU0sR0FBRyxJQUFJLEdBQUcsSUFBSSxLQUFLLElBQUksR0FBRyxJQUFJLEVBQUk7QUFBQSxJQUN6RCxFQUFFLE1BQU0sU0FBUyxNQUFNLEdBQUcsSUFBSSxHQUFHLElBQUksS0FBSyxJQUFJLEdBQUcsSUFBSSxLQUFLO0FBQUEsSUFDMUQsRUFBRSxNQUFNLFNBQVMsTUFBTSxHQUFHLElBQUksR0FBRyxJQUFJLEtBQUssSUFBSSxHQUFHLElBQUksS0FBSztBQUFBLElBQzFELEVBQUUsTUFBTSxTQUFTLE1BQU0sR0FBRyxJQUFJLEdBQUcsSUFBSSxNQUFNLElBQUksR0FBRyxJQUFJLElBQUk7QUFBQSxJQUMxRCxFQUFFLE1BQU0sU0FBUyxNQUFNLEdBQUcsSUFBSSxHQUFHLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHO0FBQUEsSUFDdkQsRUFBRSxNQUFNLFNBQVMsTUFBTSxHQUFHLElBQUksR0FBRyxJQUFJLElBQUksSUFBSSxHQUFHLElBQUksR0FBRztBQUFBLElBQ3ZELEVBQUUsTUFBTSxTQUFTLE1BQU0sR0FBRyxJQUFJLEdBQUcsSUFBSSxJQUFJLElBQUksR0FBRyxJQUFJLEdBQUc7QUFBQSxJQUN2RCxFQUFFLE1BQU0sU0FBUyxNQUFNLEdBQUcsSUFBSSxHQUFHLElBQUksSUFBSSxJQUFJLEdBQUcsSUFBSSxHQUFHO0FBQUE7QUFBQSxJQUd2RCxFQUFFLE1BQU0sU0FBUyxNQUFNLEdBQUcsSUFBSSxHQUFHLElBQUksTUFBTSxJQUFJLEdBQUcsSUFBSSxJQUFJO0FBQUEsSUFDMUQsRUFBRSxNQUFNLFNBQVMsTUFBTSxHQUFHLElBQUksSUFBSSxJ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QUEsVUFDOUI7QUFBQSxRQUNGO0FBQUEsUUFDQSxRQUFjO0FBQ1osVUFBQUEsS0FBSSxTQUFTO0FBQ2IsVUFBQUEsS0FBSSxZQUFZLE1BQU0sTUFBTSxlQUFlO0FBQUEsUUFDN0M7QUFBQSxRQUNBLFNBQWU7QUFDYixVQUFBQSxLQUFJLFNBQVM7QUFDYixVQUFBQSxLQUFJLFlBQVksTUFBTSxPQUFPLGVBQWU7QUFBQSxRQUM5QztBQUFBLFFBQ0EsUUFBUSxNQUFpQixPQUFxQjtBQUM1QyxVQUFBQSxLQUFJLFFBQVEsTUFBTSxLQUFLO0FBQUEsUUFDekI7QUFBQSxRQUNBLFdBQVcsTUFBdUI7QUFDaEMsVUFBQUEsS0FBSSxXQUFXLElBQUk7QUFBQSxRQUNyQjtBQUFBLFFBQ0EsVUFBZ0I7QUFDZCxVQUFBQSxLQUFJLFFBQVE7QUFBQSxRQUNkO0FBQUEsUUFDQSxZQUFrQjtBQUNoQixVQUFBQSxLQUFJLFVBQVU7QUFBQSxRQUNoQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE1BQU0sTUFBTSxJQUFJLGlCQUFpQjtBQUNqQyxPQUFLLElBQUksS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIiwgImFwcCJdCn0K
