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

  // ../tmp/pf-build-phaser-shim-7SEUcW/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-7SEUcW/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/coastal_twilight_bgm.mp3",
    dial: "assets/audio/sfx_dial_click.wav",
    factor: "assets/audio/sfx_factor_toggle.wav",
    harmony: "assets/audio/sfx_harmony.wav",
    pack: "assets/audio/sfx_crate_pack.wav",
    mismatch: "assets/audio/sfx_mismatch.wav",
    pause: "assets/audio/sfx_pause_tick.wav",
    ping: "assets/audio/sfx_beacon_ping.wav"
  };
  var AudioController = class {
    audio;
    loaded = false;
    loadingPromise = null;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "twin_beacon_sync_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async ensureLoaded() {
      if (this.loaded) return;
      if (!this.loadingPromise) {
        this.loadingPromise = this.audio.load(TRACKS).then(() => {
          this.loaded = true;
        }).catch(() => {
          this.loaded = true;
        });
      }
      return this.loadingPromise;
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      void this.ensureLoaded().then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 900 });
        }
      });
    }
    playDialClick(pitchStep = 0) {
      this.audio.unlock();
      if (!this.loaded) return;
      const rate = 0.94 + pitchStep % 12 / 12 * 0.14;
      this.audio.playSfx("dial", { volume: 0.55, rate, minGapMs: 28 });
    }
    playFactorToggle(active) {
      this.audio.unlock();
      if (!this.loaded) return;
      this.audio.playSfx("factor", { volume: 0.6, rate: active ? 1.08 : 0.86, minGapMs: 30 });
    }
    playHarmony() {
      this.audio.unlock();
      if (!this.loaded) return;
      this.audio.playSfx("harmony", { volume: 0.85, minGapMs: 120 });
    }
    playCratePack() {
      this.audio.unlock();
      if (!this.loaded) return;
      this.audio.playSfx("pack", { volume: 0.8, minGapMs: 120 });
    }
    playMismatch() {
      this.audio.unlock();
      if (!this.loaded) return;
      this.audio.playSfx("mismatch", { volume: 0.65, minGapMs: 120 });
    }
    playPauseTick(paused) {
      this.audio.unlock();
      if (!this.loaded) return;
      this.audio.playSfx("pause", { volume: 0.6, rate: paused ? 0.92 : 1.12, minGapMs: 40 });
    }
    playBeaconPing(isEast) {
      if (!this.loaded || this.audio.isMuted()) return;
      this.audio.playSfx("ping", { volume: 0.18, rate: isEast ? 1.25 : 0.95, minGapMs: 180 });
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/math/factors.ts
  function primeFactors(n) {
    const result = [];
    let v = Math.max(2, Math.floor(n));
    let d = 2;
    while (d * d <= v) {
      while (v % d === 0) {
        result.push(d);
        v = Math.floor(v / d);
      }
      d += d === 2 ? 1 : 2;
    }
    if (v > 1) result.push(v);
    return result;
  }
  function gcd(a, b) {
    let x = Math.abs(Math.floor(a));
    let y = Math.abs(Math.floor(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }
  function lcm(a, b) {
    return Math.floor(a * b / gcd(a, b));
  }
  function buildVennData(a, b) {
    const fa = primeFactors(a);
    const fb = primeFactors(b);
    const leftOnly = [];
    const shared = [];
    const rightOnly = [];
    const bPool = [...fb];
    let idx = 0;
    for (const p of fa) {
      const matchIdx = bPool.indexOf(p);
      if (matchIdx !== -1) {
        bPool.splice(matchIdx, 1);
        shared.push({ id: `s_${idx++}_${p}`, prime: p, region: "shared" });
      } else {
        leftOnly.push({ id: `l_${idx++}_${p}`, prime: p, region: "left" });
      }
    }
    for (const p of bPool) {
      rightOnly.push({ id: `r_${idx++}_${p}`, prime: p, region: "right" });
    }
    return {
      a,
      b,
      leftOnly,
      shared,
      rightOnly,
      allTokens: [...leftOnly, ...shared, ...rightOnly]
    };
  }
  var CURATED_MIXED = [
    { mode: "lcm", a: 4, b: 6, timeLimit: 45, flavorTitle: "Dusk Fog Signal" },
    { mode: "gcf", a: 12, b: 18, timeLimit: 45, flavorTitle: "Lantern Oil Crates" },
    { mode: "lcm", a: 6, b: 8, timeLimit: 45, flavorTitle: "Harbor Channel Sweep" },
    { mode: "gcf", a: 18, b: 24, timeLimit: 45, flavorTitle: "Rope & Buoy Kits" },
    { mode: "lcm", a: 9, b: 12, timeLimit: 50, flavorTitle: "High Tide Crossing" },
    { mode: "gcf", a: 24, b: 36, timeLimit: 50, flavorTitle: "Storm Ration Bundles" },
    { mode: "lcm", a: 8, b: 10, timeLimit: 50, flavorTitle: "Midnight Ferry Guide" },
    { mode: "gcf", a: 30, b: 45, timeLimit: 55, flavorTitle: "Flare Signal Packs" },
    { mode: "lcm", a: 12, b: 15, timeLimit: 55, flavorTitle: "Outer Reef Alignment" },
    { mode: "gcf", a: 36, b: 48, timeLimit: 55, flavorTitle: "Dawn Relief Shipment" }
  ];
  var CURATED_LCM = [
    { mode: "lcm", a: 4, b: 6, timeLimit: 45, flavorTitle: "Dusk Fog Signal" },
    { mode: "lcm", a: 6, b: 8, timeLimit: 45, flavorTitle: "Harbor Channel Sweep" },
    { mode: "lcm", a: 6, b: 9, timeLimit: 45, flavorTitle: "Shoal Marker Sync" },
    { mode: "lcm", a: 8, b: 12, timeLimit: 48, flavorTitle: "Breakwater Pulse" },
    { mode: "lcm", a: 9, b: 12, timeLimit: 50, flavorTitle: "High Tide Crossing" },
    { mode: "lcm", a: 8, b: 10, timeLimit: 50, flavorTitle: "Midnight Ferry Guide" },
    { mode: "lcm", a: 10, b: 15, timeLimit: 52, flavorTitle: "Cape Foghorn Relay" },
    { mode: "lcm", a: 12, b: 16, timeLimit: 55, flavorTitle: "Deepwater Convoy" },
    { mode: "lcm", a: 12, b: 15, timeLimit: 55, flavorTitle: "Outer Reef Alignment" },
    { mode: "lcm", a: 14, b: 21, timeLimit: 55, flavorTitle: "First Light Harmony" }
  ];
  var CURATED_GCF = [
    { mode: "gcf", a: 12, b: 18, timeLimit: 45, flavorTitle: "Lantern Oil Crates" },
    { mode: "gcf", a: 16, b: 24, timeLimit: 45, flavorTitle: "Brass Lens Cases" },
    { mode: "gcf", a: 18, b: 24, timeLimit: 45, flavorTitle: "Rope & Buoy Kits" },
    { mode: "gcf", a: 20, b: 30, timeLimit: 48, flavorTitle: "Harbor Biscuit Tins" },
    { mode: "gcf", a: 24, b: 36, timeLimit: 50, flavorTitle: "Storm Ration Bundles" },
    { mode: "gcf", a: 28, b: 42, timeLimit: 50, flavorTitle: "Anchor Chain Links" },
    { mode: "gcf", a: 30, b: 45, timeLimit: 52, flavorTitle: "Flare Signal Packs" },
    { mode: "gcf", a: 32, b: 48, timeLimit: 55, flavorTitle: "Compass Repair Kits" },
    { mode: "gcf", a: 36, b: 48, timeLimit: 55, flavorTitle: "Dawn Relief Shipment" },
    { mode: "gcf", a: 42, b: 56, timeLimit: 55, flavorTitle: "Lighthouse Keeper Cargo" }
  ];
  function createShiftPuzzle(shiftNumber, modeOption) {
    const list = modeOption === "lcm" ? CURATED_LCM : modeOption === "gcf" ? CURATED_GCF : CURATED_MIXED;
    const idx = (shiftNumber - 1) % list.length;
    const spec = list[idx];
    const answer = spec.mode === "lcm" ? lcm(spec.a, spec.b) : gcd(spec.a, spec.b);
    const maxDial = spec.mode === "lcm" ? Math.max(36, Math.min(72, Math.ceil(answer * 1.4 / 6) * 6)) : Math.max(24, Math.min(48, Math.min(spec.a, spec.b)));
    return {
      shiftNumber,
      mode: spec.mode,
      a: spec.a,
      b: spec.b,
      answer,
      maxDial,
      timeLimit: spec.timeLimit,
      venn: buildVennData(spec.a, spec.b),
      flavorTitle: spec.flavorTitle
    };
  }
  function evaluateAttempt(puzzle, dialValue) {
    const v = Math.max(1, Math.floor(dialValue));
    if (puzzle.mode === "lcm") {
      const westActive = v % puzzle.a === 0;
      const eastActive = v % puzzle.b === 0;
      if (v === puzzle.answer) {
        return {
          correct: true,
          status: "harmony",
          headline: "LIGHTHOUSE HARMONY!",
          detail: `Both beams lock in phase at ${v}s \u2014 LCM(${puzzle.a}, ${puzzle.b}) = ${v}.`,
          westActive: true,
          eastActive: true
        };
      }
      if (westActive && eastActive && v > puzzle.answer) {
        return {
          correct: false,
          status: "too_late",
          headline: "SYNCED TOO LATE",
          detail: `Both flash at ${v}s, but they meet earlier! Multiply each Venn prime once.`,
          westActive: true,
          eastActive: true
        };
      }
      if (westActive && !eastActive) {
        return {
          correct: false,
          status: "phase_mismatch",
          headline: "BEAMS OUT OF PHASE",
          detail: `At ${v}s, West (${puzzle.a}s) flashes but East (${puzzle.b}s) is dark.`,
          westActive: true,
          eastActive: false
        };
      }
      if (!westActive && eastActive) {
        return {
          correct: false,
          status: "phase_mismatch",
          headline: "BEAMS OUT OF PHASE",
          detail: `At ${v}s, East (${puzzle.b}s) flashes but West (${puzzle.a}s) is dark.`,
          westActive: false,
          eastActive: true
        };
      }
      return {
        correct: false,
        status: "phase_mismatch",
        headline: "BOTH BEACONS DARK",
        detail: `Neither ${puzzle.a}s nor ${puzzle.b}s divides ${v}s. Check all Venn factors!`,
        westActive: false,
        eastActive: false
      };
    }
    const westRem = puzzle.a % v;
    const eastRem = puzzle.b % v;
    if (v === puzzle.answer) {
      const kitsA = puzzle.a / v;
      const kitsB = puzzle.b / v;
      return {
        correct: true,
        status: "packed",
        headline: "CARGO PACKED CLEANLY!",
        detail: `${kitsA} West kits + ${kitsB} East kits of ${v} crates each \u2014 GCF(${puzzle.a}, ${puzzle.b}) = ${v}.`,
        westRem: 0,
        eastRem: 0
      };
    }
    if (westRem === 0 && eastRem === 0 && v < puzzle.answer) {
      return {
        correct: false,
        status: "too_small",
        headline: "KITS CAN BE LARGER!",
        detail: `Size ${v} leaves 0 leftovers, but multiply ALL shared center primes for the GREATEST kit size.`,
        westRem: 0,
        eastRem: 0
      };
    }
    const parts = [];
    if (westRem > 0) parts.push(`West has ${westRem} leftover`);
    if (eastRem > 0) parts.push(`East has ${eastRem} leftover`);
    return {
      correct: false,
      status: "leftovers",
      headline: "HALF-EMPTY CRATES!",
      detail: `Kit size ${v} doesn't divide evenly: ${parts.join(" and ")}.`,
      westRem,
      eastRem
    };
  }

  // src/scenes/CoastScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var CoastScene = class extends import_phaser.default.Scene {
    bgImage;
    westTower;
    eastTower;
    cargoShip;
    waterFxGfx;
    beamGfx;
    worldHudGfx;
    harmonyGfx;
    westLabel;
    eastLabel;
    crateSprites = [];
    floatingBanners = [];
    sparkles = [];
    // Background cover transform state
    bgX = 0;
    bgY = 0;
    bgW = 1280;
    bgH = 720;
    // World anchor positions in screen pixels
    westPos = { x: 220, y: 140 };
    eastPos = { x: 1060, y: 140 };
    channelCenter = { x: 640, y: 230 };
    // Simulation state (single source of truth lives in TwinBeaconGame)
    elapsed = 0;
    puzzle = null;
    dialValue = 1;
    isTitle = true;
    getPausedFn = () => false;
    // Beam & feedback animation state
    westAngle = 0.65;
    eastAngle = Math.PI - 0.65;
    fx = {
      harmonyTimer: 0,
      mismatchTimer: 0,
      mismatchWestActive: false,
      mismatchEastActive: false,
      crateSuccessTimer: 0
    };
    shipProgress = 0;
    lastPulseSecond = -1;
    onReadyCallback = null;
    onBeaconPulseCallback = null;
    constructor() {
      super({ key: "CoastScene" });
    }
    setCallbacks(onReady, onBeaconPulse, getPaused) {
      this.onReadyCallback = onReady;
      this.onBeaconPulseCallback = onBeaconPulse ?? null;
      if (getPaused) this.getPausedFn = getPaused;
    }
    preload() {
      this.load.image("twilight_coast", "assets/backgrounds/twilight_coast.png");
      this.load.image("lighthouse_west", "assets/sprites/lighthouse_west.png");
      this.load.image("lighthouse_east", "assets/sprites/lighthouse_east.png");
      this.load.image("supply_crate", "assets/sprites/supply_crate.png");
      this.load.image("cargo_ship", "assets/sprites/cargo_ship.png");
    }
    create() {
      this.elapsed = 0;
      this.fx = {
        harmonyTimer: 0,
        mismatchTimer: 0,
        mismatchWestActive: false,
        mismatchEastActive: false,
        crateSuccessTimer: 0
      };
      this.shipProgress = 0;
      this.lastPulseSecond = -1;
      this.floatingBanners = [];
      this.crateSprites = [];
      this.sparkles = [];
      for (let i = 0; i < 36; i++) {
        this.sparkles.push({
          xFrac: 0.14 + i * 37 % 72 / 100,
          yFrac: 0.08 + i * 53 % 52 / 100,
          phase: i * 0.71,
          speed: 0.9 + i % 5 * 0.25,
          size: 1.5 + i % 3 * 1.1
        });
      }
      this.bgImage = this.add.image(0, 0, "twilight_coast").setOrigin(0.5, 0.5).setDepth(0);
      this.waterFxGfx = this.add.graphics().setDepth(2);
      this.cargoShip = this.add.image(640, 260, "cargo_ship").setOrigin(0.5, 0.5).setDepth(5).setAlpha(0.95);
      this.beamGfx = this.add.graphics().setDepth(8);
      this.beamGfx.setBlendMode(import_phaser.default.BlendModes.ADD);
      this.westTower = this.add.image(220, 140, "lighthouse_west").setOrigin(0.5, 0.5).setDepth(12);
      this.eastTower = this.add.image(1060, 140, "lighthouse_east").setOrigin(0.5, 0.5).setDepth(12);
      this.worldHudGfx = this.add.graphics().setDepth(14);
      this.harmonyGfx = this.add.graphics().setDepth(18);
      this.harmonyGfx.setBlendMode(import_phaser.default.BlendModes.ADD);
      const badgeStyle = {
        fontFamily: '"SpaceMono", monospace',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fff4d6",
        backgroundColor: "#0e192bcc",
        padding: { left: 9, right: 9, top: 4, bottom: 4 },
        stroke: "#09111f",
        strokeThickness: 2
      };
      this.westLabel = this.add.text(220, 210, "WEST \xB7 4s", badgeStyle).setOrigin(0.5, 0).setDepth(16);
      this.eastLabel = this.add.text(1060, 210, "EAST \xB7 6s", badgeStyle).setOrigin(0.5, 0).setDepth(16);
      this.layout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        this.clearCrateSprites();
      });
      if (this.onReadyCallback) {
        this.onReadyCallback();
      }
    }
    setTitleMode(isTitle) {
      this.isTitle = isTitle;
      if (this.westLabel && this.eastLabel) {
        this.westLabel.setVisible(!isTitle);
        this.eastLabel.setVisible(!isTitle);
      }
      if (isTitle) {
        this.clearCrateSprites();
      }
    }
    setPuzzle(puzzle, dialValue) {
      this.puzzle = puzzle;
      this.dialValue = dialValue;
      this.fx.harmonyTimer = 0;
      this.fx.mismatchTimer = 0;
      this.fx.crateSuccessTimer = 0;
      this.lastPulseSecond = -1;
      if (this.westLabel && this.eastLabel) {
        this.westLabel.setVisible(!this.isTitle);
        this.eastLabel.setVisible(!this.isTitle);
        if (puzzle.mode === "lcm") {
          this.westLabel.setText(`WEST \xB7 every ${puzzle.a}s`);
          this.eastLabel.setText(`EAST \xB7 every ${puzzle.b}s`);
        } else {
          this.westLabel.setText(`WEST \xB7 ${puzzle.a} crates`);
          this.eastLabel.setText(`EAST \xB7 ${puzzle.b} crates`);
        }
      }
      this.rebuildCrateVisuals();
    }
    setDialValue(value) {
      this.dialValue = Math.max(1, Math.floor(value));
      if (this.puzzle?.mode === "gcf") {
        this.rebuildCrateVisuals();
      }
    }
    triggerFeedback(result, bonusAmount = 0) {
      if (result.correct) {
        if (this.puzzle?.mode === "lcm") {
          this.fx.harmonyTimer = 1.65;
          this.spawnFloatingBanner(
            this.channelCenter.x,
            this.channelCenter.y - 16,
            `HARMONY! +$${bonusAmount}`,
            "#ffe082"
          );
        } else {
          this.fx.crateSuccessTimer = 1.5;
          this.fx.harmonyTimer = 1.1;
          this.spawnFloatingBanner(
            this.channelCenter.x,
            this.channelCenter.y - 16,
            `PACKED! +$${bonusAmount}`,
            "#7ef2d4"
          );
        }
      } else {
        this.fx.mismatchTimer = 1.1;
        this.fx.mismatchWestActive = Boolean(result.westActive);
        this.fx.mismatchEastActive = Boolean(result.eastActive);
        this.cameras.main.shake(180, 4e-3);
        this.spawnFloatingBanner(
          this.channelCenter.x,
          this.channelCenter.y - 10,
          result.headline,
          "#ff9e7d"
        );
      }
    }
    spawnFloatingBanner(x, y, label, color) {
      for (const existing of this.floatingBanners) {
        existing.text.destroy();
      }
      this.floatingBanners = [];
      const txt = this.add.text(x, y, label, {
        fontFamily: '"Spectral", serif',
        fontSize: "28px",
        fontStyle: "bold",
        color,
        stroke: "#07101f",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(24);
      this.floatingBanners.push({
        text: txt,
        vy: -32,
        life: 1.35,
        maxLife: 1.35
      });
    }
    clearCrateSprites() {
      for (const sp of this.crateSprites) {
        sp.destroy();
      }
      this.crateSprites = [];
    }
    rebuildCrateVisuals() {
      this.clearCrateSprites();
      if (!this.puzzle || this.puzzle.mode !== "gcf" || this.isTitle) return;
      const w = this.scale.width;
      const h = this.scale.height;
      const compact = h < 480 || w < 760;
      const crateScale = compact ? 0.085 : 0.115;
      const leftBaseX = this.westPos.x + (compact ? 116 : 185);
      const leftBaseY = this.westPos.y + (compact ? 64 : 112);
      const rightBaseX = this.eastPos.x - (compact ? 116 : 185);
      const rightBaseY = this.eastPos.y + (compact ? 64 : 112);
      const drawCluster = (count, baseX, baseY, dir) => {
        const shown = Math.min(count, 18);
        const cols = 6;
        const step = compact ? 23 : 32;
        const rem = count % Math.max(1, this.dialValue);
        const fullCount = count - rem;
        const shownFull = Math.round(fullCount / count * shown);
        for (let i = 0; i < shown; i++) {
          const col = i % cols;
          const row = Math.floor(i / cols);
          const cx = baseX + dir * (col - 2.5) * step;
          const cy = baseY + row * step;
          const sp = this.add.image(cx, cy, "supply_crate").setScale(crateScale).setDepth(10);
          if (rem > 0 && i >= shownFull) {
            sp.setTint(16743270);
          } else if (rem === 0 && this.dialValue === this.puzzle?.answer) {
            sp.setTint(16771491);
          }
          this.crateSprites.push(sp);
        }
      };
      drawCluster(this.puzzle.a, leftBaseX, leftBaseY, 1);
      drawCluster(this.puzzle.b, rightBaseX, rightBaseY, -1);
    }
    bgToScreen(u, v) {
      return {
        x: this.bgX - this.bgW / 2 + u * this.bgW,
        y: this.bgY - this.bgH / 2 + v * this.bgH
      };
    }
    layout(width, height) {
      if (!this.bgImage) return;
      const texW = 2048;
      const texH = 1024;
      const scale = Math.max(width / texW, height / texH);
      this.bgW = texW * scale;
      this.bgH = texH * scale;
      this.bgX = width * 0.5;
      const extraH = Math.max(0, this.bgH - height);
      this.bgY = height * 0.5 + Math.min(extraH * 0.35, height * 0.08);
      this.bgImage.setPosition(this.bgX, this.bgY).setDisplaySize(this.bgW, this.bgH);
      const leftAnchor = this.bgToScreen(0.165, 0.185);
      const rightAnchor = this.bgToScreen(0.845, 0.185);
      const safeTop = Math.max(76, height * 0.16);
      const safeSide = Math.max(72, width * 0.11);
      this.westPos = {
        x: import_phaser.default.Math.Clamp(leftAnchor.x, safeSide, width * 0.3),
        y: import_phaser.default.Math.Clamp(leftAnchor.y, safeTop, height * 0.34)
      };
      this.eastPos = {
        x: import_phaser.default.Math.Clamp(rightAnchor.x, width * 0.7, width - safeSide),
        y: import_phaser.default.Math.Clamp(rightAnchor.y, safeTop, height * 0.34)
      };
      this.channelCenter = {
        x: width * 0.5,
        y: Math.min(height * 0.34, Math.max(this.westPos.y + 52, height * 0.28))
      };
      const compact = height < 480 || width < 760;
      const towerDisplay = compact ? Math.min(82, width * 0.11) : Math.min(118, width * 0.105);
      this.westTower.setPosition(this.westPos.x, this.westPos.y).setDisplaySize(towerDisplay, towerDisplay);
      this.eastTower.setPosition(this.eastPos.x, this.eastPos.y).setDisplaySize(towerDisplay, towerDisplay);
      const shipDisplay = compact ? 72 : 108;
      this.cargoShip.setPosition(this.channelCenter.x, this.channelCenter.y + (compact ? 18 : 34)).setDisplaySize(shipDisplay, shipDisplay * 0.54);
      const labelOffset = towerDisplay * 0.56 + 6;
      const fontSize = compact ? "12px" : "15px";
      this.westLabel.setFontSize(fontSize).setPosition(this.westPos.x, this.westPos.y + labelOffset);
      this.eastLabel.setFontSize(fontSize).setPosition(this.eastPos.x, this.eastPos.y + labelOffset);
      this.rebuildCrateVisuals();
    }
    stepSimulation(dt) {
      const safeDt = Math.min(0.1, Math.max(0, dt));
      const paused = this.getPausedFn();
      if (!paused) {
        this.elapsed += safeDt;
      }
      if (this.fx.harmonyTimer > 0) {
        this.fx.harmonyTimer = Math.max(0, this.fx.harmonyTimer - safeDt);
      }
      if (this.fx.mismatchTimer > 0) {
        this.fx.mismatchTimer = Math.max(0, this.fx.mismatchTimer - safeDt);
      }
      if (this.fx.crateSuccessTimer > 0) {
        this.fx.crateSuccessTimer = Math.max(0, this.fx.crateSuccessTimer - safeDt);
      }
      for (let i = this.floatingBanners.length - 1; i >= 0; i--) {
        const b = this.floatingBanners[i];
        b.life -= safeDt;
        b.text.y += b.vy * safeDt;
        b.text.setAlpha(import_phaser.default.Math.Clamp(b.life / (b.maxLife * 0.45), 0, 1));
        if (b.life <= 0) {
          b.text.destroy();
          this.floatingBanners.splice(i, 1);
        }
      }
      this.shipProgress += safeDt * (this.fx.harmonyTimer > 0 ? 1.8 : 0.35);
      const bobY = Math.sin(this.elapsed * 1.9) * 3.5;
      const swayX = Math.sin(this.shipProgress * 0.6) * 28;
      const isGcf = this.puzzle?.mode === "gcf";
      if (this.cargoShip) {
        this.cargoShip.setVisible(isGcf || this.isTitle || this.fx.harmonyTimer > 0);
        this.cargoShip.setPosition(
          this.channelCenter.x + swayX,
          this.channelCenter.y + (this.scale.height < 480 ? 18 : 34) + bobY
        );
        this.cargoShip.setRotation(Math.sin(this.elapsed * 1.3) * 0.05);
      }
      this.drawWaterFx();
      this.drawBeams();
      this.drawWorldTimelineOrKits();
      this.drawHarmonyEffects();
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    drawWaterFx() {
      const g = this.waterFxGfx;
      g.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      for (const s of this.sparkles) {
        const alpha = 0.08 + 0.16 * (0.5 + 0.5 * Math.sin(this.elapsed * s.speed + s.phase));
        const x = s.xFrac * w + Math.sin(this.elapsed * 0.7 + s.phase) * 8;
        const y = s.yFrac * h;
        g.fillStyle(14280959, alpha);
        g.fillEllipse(x, y, s.size * 7, s.size * 1.4);
      }
      if (this.cargoShip?.visible) {
        const wakePulse = this.elapsed * 0.6 % 1;
        g.lineStyle(1.5, 10078719, (1 - wakePulse) * 0.25);
        g.strokeEllipse(
          this.cargoShip.x,
          this.cargoShip.y + 4,
          56 + wakePulse * 48,
          24 + wakePulse * 22
        );
      }
    }
    drawBeamCone(g, ox, oy, angle, length, halfSpread, color, intensity) {
      if (intensity <= 0.01) return;
      g.fillStyle(color, 0.08 * intensity);
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(ox + Math.cos(angle - halfSpread * 1.45) * length, oy + Math.sin(angle - halfSpread * 1.45) * length);
      g.lineTo(ox + Math.cos(angle + halfSpread * 1.45) * length, oy + Math.sin(angle + halfSpread * 1.45) * length);
      g.closePath();
      g.fillPath();
      g.fillStyle(color, 0.15 * intensity);
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(ox + Math.cos(angle - halfSpread * 0.85) * length * 0.96, oy + Math.sin(angle - halfSpread * 0.85) * length * 0.96);
      g.lineTo(ox + Math.cos(angle + halfSpread * 0.85) * length * 0.96, oy + Math.sin(angle + halfSpread * 0.85) * length * 0.96);
      g.closePath();
      g.fillPath();
      g.fillStyle(16774865, 0.2 * intensity);
      g.beginPath();
      g.moveTo(ox, oy);
      g.lineTo(ox + Math.cos(angle - halfSpread * 0.32) * length * 0.88, oy + Math.sin(angle - halfSpread * 0.32) * length * 0.88);
      g.lineTo(ox + Math.cos(angle + halfSpread * 0.32) * length * 0.88, oy + Math.sin(angle + halfSpread * 0.32) * length * 0.88);
      g.closePath();
      g.fillPath();
      g.fillStyle(color, 0.32 * intensity);
      g.fillCircle(ox, oy, 22 + intensity * 10);
      g.fillStyle(16776168, 0.42 * intensity);
      g.fillCircle(ox, oy, 10 + intensity * 4);
    }
    drawBeams() {
      const g = this.beamGfx;
      g.clear();
      const w = this.scale.width;
      const h = this.scale.height;
      const beamLen = Math.max(w, h) * 0.58;
      const angleToCenterWest = import_phaser.default.Math.Angle.Between(
        this.westPos.x,
        this.westPos.y,
        this.channelCenter.x,
        this.channelCenter.y + 10
      );
      const angleToCenterEast = import_phaser.default.Math.Angle.Between(
        this.eastPos.x,
        this.eastPos.y,
        this.channelCenter.x,
        this.channelCenter.y + 10
      );
      let westIntensity = 0.62;
      let eastIntensity = 0.62;
      if (this.fx.harmonyTimer > 0) {
        const t = import_phaser.default.Math.Clamp(this.fx.harmonyTimer / 1.4, 0, 1);
        this.westAngle = import_phaser.default.Math.Angle.RotateTo(this.westAngle, angleToCenterWest, 0.16);
        this.eastAngle = import_phaser.default.Math.Angle.RotateTo(this.eastAngle, angleToCenterEast, 0.16);
        westIntensity = 1.15 + 0.25 * Math.sin(this.elapsed * 18) * t;
        eastIntensity = 1.15 + 0.25 * Math.sin(this.elapsed * 18) * t;
      } else if (this.fx.mismatchTimer > 0 && this.puzzle?.mode === "lcm") {
        this.westAngle = angleToCenterWest + (this.fx.mismatchWestActive ? 0 : -0.55);
        this.eastAngle = angleToCenterEast + (this.fx.mismatchEastActive ? 0 : 0.55);
        westIntensity = this.fx.mismatchWestActive ? 1.05 : 0.14;
        eastIntensity = this.fx.mismatchEastActive ? 1.05 : 0.14;
      } else if (this.puzzle && this.puzzle.mode === "lcm" && !this.isTitle) {
        const simSec = this.elapsed * 1.45;
        const wholeSec = Math.floor(simSec);
        const fracA = simSec % this.puzzle.a / this.puzzle.a;
        const fracB = simSec % this.puzzle.b / this.puzzle.b;
        const flashA = Math.exp(-Math.pow(Math.min(fracA, 1 - fracA) * 7.5, 2));
        const flashB = Math.exp(-Math.pow(Math.min(fracB, 1 - fracB) * 7.5, 2));
        this.westAngle = angleToCenterWest + Math.sin(fracA * Math.PI * 2) * 0.42;
        this.eastAngle = angleToCenterEast - Math.sin(fracB * Math.PI * 2) * 0.42;
        westIntensity = 0.32 + flashA * 0.78;
        eastIntensity = 0.32 + flashB * 0.78;
        if (wholeSec !== this.lastPulseSecond && wholeSec > 0 && !this.getPausedFn()) {
          this.lastPulseSecond = wholeSec;
          if (wholeSec % this.puzzle.a === 0) {
            this.onBeaconPulseCallback?.(false);
          } else if (wholeSec % this.puzzle.b === 0) {
            this.onBeaconPulseCallback?.(true);
          }
        }
      } else {
        this.westAngle = angleToCenterWest + Math.sin(this.elapsed * 0.55) * 0.45;
        this.eastAngle = angleToCenterEast + Math.cos(this.elapsed * 0.47) * 0.45;
        westIntensity = 0.55;
        eastIntensity = 0.55;
      }
      const spread = this.fx.harmonyTimer > 0 ? 0.24 : 0.18;
      this.drawBeamCone(g, this.westPos.x, this.westPos.y, this.westAngle, beamLen, spread, 16760399, westIntensity);
      this.drawBeamCone(g, this.eastPos.x, this.eastPos.y, this.eastAngle, beamLen, spread, 7792085, eastIntensity);
    }
    drawWorldTimelineOrKits() {
      const g = this.worldHudGfx;
      g.clear();
      if (this.isTitle || !this.puzzle) return;
      const w = this.scale.width;
      const h = this.scale.height;
      const compact = h < 480 || w < 760;
      if (this.puzzle.mode === "lcm") {
        const barW = Math.min(compact ? 300 : 420, w * 0.48);
        const barX = w * 0.5 - barW * 0.5;
        const barY = Math.min(this.channelCenter.y + (compact ? 42 : 68), h * 0.44);
        const maxT = this.puzzle.maxDial;
        g.fillStyle(594724, 0.72);
        g.fillRoundedRect(barX - 14, barY - 16, barW + 28, 36, 10);
        g.lineStyle(1.5, 13146955, 0.55);
        g.strokeRoundedRect(barX - 14, barY - 16, barW + 28, 36, 10);
        g.lineStyle(1, 4941188, 0.6);
        g.lineBetween(barX, barY - 4, barX + barW, barY - 4);
        g.lineBetween(barX, barY + 8, barX + barW, barY + 8);
        for (let t = this.puzzle.a; t <= maxT; t += this.puzzle.a) {
          const tx = barX + t / maxT * barW;
          g.fillStyle(16760399, 0.9);
          g.fillCircle(tx, barY - 4, 3.2);
        }
        for (let t = this.puzzle.b; t <= maxT; t += this.puzzle.b) {
          const tx = barX + t / maxT * barW;
          g.fillStyle(7792085, 0.9);
          g.fillCircle(tx, barY + 8, 3.2);
        }
        const dialClamped = import_phaser.default.Math.Clamp(this.dialValue, 1, maxT);
        const needleX = barX + dialClamped / maxT * barW;
        const onWest = this.dialValue % this.puzzle.a === 0;
        const onEast = this.dialValue % this.puzzle.b === 0;
        const needleColor = onWest && onEast ? 16769126 : 16777215;
        g.lineStyle(2.5, needleColor, 0.95);
        g.lineBetween(needleX, barY - 13, needleX, barY + 16);
        g.fillStyle(needleColor, 1);
        g.fillTriangle(needleX, barY - 16, needleX - 5, barY - 10, needleX + 5, barY - 10);
      } else {
        const remA = this.puzzle.a % Math.max(1, this.dialValue);
        const remB = this.puzzle.b % Math.max(1, this.dialValue);
        const leftColor = remA === 0 ? 7792085 : 16743270;
        const rightColor = remB === 0 ? 7792085 : 16743270;
        g.lineStyle(2, leftColor, 0.45);
        g.strokeCircle(this.westPos.x, this.westPos.y, compact ? 48 : 66);
        g.lineStyle(2, rightColor, 0.45);
        g.strokeCircle(this.eastPos.x, this.eastPos.y, compact ? 48 : 66);
      }
    }
    drawHarmonyEffects() {
      const g = this.harmonyGfx;
      g.clear();
      if (this.fx.harmonyTimer > 0) {
        const progress = 1 - this.fx.harmonyTimer / 1.65;
        const cx = this.channelCenter.x;
        const cy = this.channelCenter.y + 8;
        const radius = 28 + progress * Math.max(this.scale.width, this.scale.height) * 0.55;
        const alpha = (1 - progress) * 0.65;
        g.fillStyle(16769674, alpha * 0.35);
        g.fillCircle(cx, cy, radius * 0.55);
        g.lineStyle(5 * (1 - progress) + 1.5, 16774084, alpha);
        g.strokeCircle(cx, cy, radius);
        g.lineStyle(2.5, 7792085, alpha * 0.75);
        g.strokeCircle(cx, cy, radius * 0.72);
        const rays = 12;
        const rayLen = 40 + (1 - progress) * 110;
        g.lineStyle(2.5, 16774865, alpha * 0.9);
        for (let i = 0; i < rays; i++) {
          const a = i / rays * Math.PI * 2 + this.elapsed * 0.8;
          g.lineBetween(cx, cy, cx + Math.cos(a) * rayLen, cy + Math.sin(a) * rayLen);
        }
      }
      if (this.fx.mismatchTimer > 0) {
        const alpha = Math.min(1, this.fx.mismatchTimer) * 0.55;
        if (!this.fx.mismatchWestActive) {
          g.lineStyle(3, 16743270, alpha);
          g.strokeCircle(this.westPos.x, this.westPos.y, 68 + (1 - this.fx.mismatchTimer) * 18);
        }
        if (!this.fx.mismatchEastActive) {
          g.lineStyle(3, 16743270, alpha);
          g.strokeCircle(this.eastPos.x, this.eastPos.y, 68 + (1 - this.fx.mismatchTimer) * 18);
        }
      }
    }
  };

  // src/ui/ConsoleUI.ts
  var ConsoleUI = class {
    callbacks;
    titleOverlay;
    startBtn;
    titleHighScore;
    modeButtons;
    hudBar;
    hudShift;
    hudModeBadge;
    hudTimer;
    pauseBtn;
    hudScore;
    hudLanterns;
    hudStreak;
    muteBtn;
    feedbackToast;
    pauseBanner;
    consolePanel;
    promptTitle;
    promptHint;
    vennWestLabel;
    vennEastLabel;
    vennLeftChips;
    vennSharedChips;
    vennRightChips;
    vennFormula;
    clearFactorsBtn;
    dialWheel;
    dialNeedle;
    dialValueEl;
    dialUnitEl;
    dialMetaEl;
    confirmBtn;
    stepButtons;
    endOverlay;
    endTitle;
    endSubtitle;
    endStats;
    endReplayBtn;
    endEndlessBtn;
    endTitleBtn;
    selectedMode = "mixed";
    currentMaxDial = 36;
    currentDialValue = 1;
    isDraggingDial = false;
    lastDragAngle = 0;
    dragAccum = 0;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.titleOverlay = this.mustGet("title-overlay");
      this.startBtn = this.mustGet("start-btn");
      this.titleHighScore = this.mustGet("title-highscore");
      this.modeButtons = Array.from(document.querySelectorAll(".mode-pill"));
      this.hudBar = this.mustGet("hud-bar");
      this.hudShift = this.mustGet("hud-shift");
      this.hudModeBadge = this.mustGet("hud-mode-badge");
      this.hudTimer = this.mustGet("hud-timer");
      this.pauseBtn = this.mustGet("pause-btn");
      this.hudScore = this.mustGet("hud-score");
      this.hudLanterns = this.mustGet("hud-lanterns");
      this.hudStreak = this.mustGet("hud-streak");
      this.muteBtn = this.mustGet("mute-btn");
      this.feedbackToast = this.mustGet("feedback-toast");
      this.pauseBanner = this.mustGet("pause-banner");
      this.consolePanel = this.mustGet("console-panel");
      this.promptTitle = this.mustGet("prompt-title");
      this.promptHint = this.mustGet("prompt-hint");
      this.vennWestLabel = this.mustGet("venn-west-label");
      this.vennEastLabel = this.mustGet("venn-east-label");
      this.vennLeftChips = this.mustGet("venn-left-chips");
      this.vennSharedChips = this.mustGet("venn-shared-chips");
      this.vennRightChips = this.mustGet("venn-right-chips");
      this.vennFormula = this.mustGet("venn-formula");
      this.clearFactorsBtn = this.mustGet("clear-factors-btn");
      this.dialWheel = this.mustGet("dial-wheel");
      this.dialNeedle = this.mustGet("dial-needle");
      this.dialValueEl = this.mustGet("dial-value");
      this.dialUnitEl = this.mustGet("dial-unit");
      this.dialMetaEl = this.mustGet("dial-meta");
      this.confirmBtn = this.mustGet("confirm-btn");
      this.stepButtons = Array.from(document.querySelectorAll(".dial-step-btn"));
      this.endOverlay = this.mustGet("end-overlay");
      this.endTitle = this.mustGet("end-title");
      this.endSubtitle = this.mustGet("end-subtitle");
      this.endStats = this.mustGet("end-stats");
      this.endReplayBtn = this.mustGet("end-replay-btn");
      this.endEndlessBtn = this.mustGet("end-endless-btn");
      this.endTitleBtn = this.mustGet("end-title-btn");
      this.bindEvents();
    }
    mustGet(id) {
      const el = document.getElementById(id);
      if (!el) throw new Error(`Missing required UI element #${id}`);
      return el;
    }
    bindEvents() {
      this.modeButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const mode = btn.dataset.mode || "mixed";
          this.setSelectedMode(mode);
        });
      });
      this.startBtn.addEventListener("click", () => {
        this.callbacks.onStartGame(this.selectedMode);
      });
      this.pauseBtn.addEventListener("click", () => {
        this.callbacks.onTogglePause();
      });
      this.muteBtn.addEventListener("click", () => {
        this.callbacks.onToggleMute();
      });
      this.clearFactorsBtn.addEventListener("click", () => {
        this.callbacks.onClearFactors();
      });
      this.confirmBtn.addEventListener("click", () => {
        this.callbacks.onSubmit();
      });
      this.stepButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const delta = Number(btn.dataset.delta || "0");
          this.callbacks.onDialChange(this.currentDialValue + delta);
        });
      });
      const getAngle = (clientX, clientY) => {
        const rect = this.dialWheel.getBoundingClientRect();
        const cx = rect.left + rect.width * 0.5;
        const cy = rect.top + rect.height * 0.5;
        return Math.atan2(clientY - cy, clientX - cx);
      };
      this.dialWheel.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.isDraggingDial = true;
        this.lastDragAngle = getAngle(e.clientX, e.clientY);
        this.dragAccum = 0;
        this.dialWheel.setPointerCapture(e.pointerId);
        this.dialWheel.classList.add("dragging");
      });
      this.dialWheel.addEventListener("pointermove", (e) => {
        if (!this.isDraggingDial) return;
        const angle = getAngle(e.clientX, e.clientY);
        let diff = angle - this.lastDragAngle;
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        this.lastDragAngle = angle;
        this.dragAccum += diff / 0.24;
        const steps = this.dragAccum > 0 ? Math.floor(this.dragAccum) : Math.ceil(this.dragAccum);
        if (steps !== 0) {
          this.dragAccum -= steps;
          this.callbacks.onDialChange(this.currentDialValue + steps);
        }
      });
      const endDrag = () => {
        this.isDraggingDial = false;
        this.dialWheel.classList.remove("dragging");
      };
      this.dialWheel.addEventListener("pointerup", endDrag);
      this.dialWheel.addEventListener("pointercancel", endDrag);
      this.dialWheel.addEventListener(
        "wheel",
        (e) => {
          e.preventDefault();
          const step = e.deltaY < 0 ? 1 : -1;
          this.callbacks.onDialChange(this.currentDialValue + step);
        },
        { passive: false }
      );
      this.endReplayBtn.addEventListener("click", () => {
        this.callbacks.onStartGame(this.selectedMode);
      });
      this.endEndlessBtn.addEventListener("click", () => {
        this.callbacks.onContinueEndless();
      });
      this.endTitleBtn.addEventListener("click", () => {
        this.callbacks.onReturnTitle();
      });
    }
    setReady(ready) {
      this.startBtn.disabled = !ready;
      this.startBtn.textContent = ready ? "BEGIN WATCH" : "LOADING...";
    }
    setSelectedMode(mode) {
      this.selectedMode = mode;
      this.modeButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === mode);
      });
    }
    setMuted(muted) {
      this.muteBtn.textContent = muted ? "AUDIO OFF" : "AUDIO ON";
      this.muteBtn.classList.toggle("muted", muted);
    }
    renderPuzzle(puzzle, selectedFactorIds, dialValue) {
      this.currentMaxDial = puzzle.maxDial;
      this.currentDialValue = dialValue;
      const isLcm = puzzle.mode === "lcm";
      this.hudModeBadge.textContent = isLcm ? "BEACON SYNC \xB7 LCM" : "CARGO PACKING \xB7 GCF";
      this.hudModeBadge.className = `hud-badge ${isLcm ? "mode-lcm" : "mode-gcf"}`;
      this.promptTitle.textContent = isLcm ? `Sync Beacons: ${puzzle.a}s & ${puzzle.b}s` : `Pack Equal Kits: ${puzzle.a} & ${puzzle.b} Crates`;
      this.promptHint.textContent = isLcm ? "LCM: Multiply ALL prime factors in the Venn diagram once." : "GCF: Multiply ONLY the SHARED prime factors in the center overlap.";
      this.vennWestLabel.textContent = `West ${puzzle.a}`;
      this.vennEastLabel.textContent = `East ${puzzle.b}`;
      this.confirmBtn.textContent = isLcm ? "SYNC BEACONS" : "PACK KITS";
      this.confirmBtn.className = `confirm-btn ${isLcm ? "btn-lcm" : "btn-gcf"}`;
      this.renderVennChips(puzzle, selectedFactorIds);
      this.renderDial(puzzle, dialValue);
    }
    renderVennChips(puzzle, selectedFactorIds) {
      const selectedSet = new Set(selectedFactorIds);
      const populate = (container, tokens) => {
        container.innerHTML = "";
        if (tokens.length === 0) {
          const dash = document.createElement("span");
          dash.className = "venn-empty";
          dash.textContent = "\u2014";
          container.appendChild(dash);
          return;
        }
        for (const tok of tokens) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = `factor-chip region-${tok.region}${selectedSet.has(tok.id) ? " selected" : ""}`;
          btn.textContent = String(tok.prime);
          btn.setAttribute("aria-pressed", String(selectedSet.has(tok.id)));
          btn.addEventListener("click", () => {
            this.callbacks.onToggleFactor(tok.id);
          });
          container.appendChild(btn);
        }
      };
      populate(this.vennLeftChips, puzzle.venn.leftOnly);
      populate(this.vennSharedChips, puzzle.venn.shared);
      populate(this.vennRightChips, puzzle.venn.rightOnly);
      const chosenTokens = puzzle.venn.allTokens.filter((t) => selectedSet.has(t.id));
      if (chosenTokens.length === 0) {
        this.vennFormula.textContent = "Tap prime chips to multiply, or turn the brass dial";
      } else {
        const product = chosenTokens.reduce((acc, t) => acc * t.prime, 1);
        const expr = chosenTokens.map((t) => t.prime).join(" \xD7 ");
        this.vennFormula.textContent = `Selected: ${expr} = ${product}`;
      }
    }
    renderDial(puzzle, dialValue) {
      this.currentDialValue = dialValue;
      this.currentMaxDial = puzzle.maxDial;
      const isLcm = puzzle.mode === "lcm";
      this.dialValueEl.textContent = String(dialValue);
      this.dialUnitEl.textContent = isLcm ? "SEC" : "/ KIT";
      const frac = Math.min(1, Math.max(0, (dialValue - 1) / Math.max(1, this.currentMaxDial - 1)));
      const deg = -135 + frac * 270;
      this.dialNeedle.style.transform = `translate(-50%, -100%) rotate(${deg.toFixed(1)}deg)`;
      if (isLcm) {
        const westOn = dialValue % puzzle.a === 0;
        const eastOn = dialValue % puzzle.b === 0;
        this.dialMetaEl.innerHTML = `<span class="${westOn ? "meta-ok" : "meta-dim"}">West: ${westOn ? "FLASH" : "dark"}</span> \xB7 <span class="${eastOn ? "meta-ok" : "meta-dim"}">East: ${eastOn ? "FLASH" : "dark"}</span>`;
      } else {
        const remA = puzzle.a % Math.max(1, dialValue);
        const remB = puzzle.b % Math.max(1, dialValue);
        const kitsA = Math.floor(puzzle.a / Math.max(1, dialValue));
        const kitsB = Math.floor(puzzle.b / Math.max(1, dialValue));
        this.dialMetaEl.innerHTML = `<span class="${remA === 0 ? "meta-ok" : "meta-warn"}">W: ${kitsA}k${remA > 0 ? `+${remA}` : ""}</span> \xB7 <span class="${remB === 0 ? "meta-ok" : "meta-warn"}">E: ${kitsB}k${remB > 0 ? `+${remB}` : ""}</span>`;
      }
    }
    updateHud(state) {
      this.titleHighScore.textContent = `BEST HARBOR FUND: $${state.highScore}`;
      const isTitle = state.screen === "title";
      const isPlaying = state.screen === "playing";
      const isEnd = state.screen === "gameover" || state.screen === "victory";
      this.titleOverlay.classList.toggle("hidden", !isTitle);
      this.hudBar.classList.toggle("hidden", !isPlaying);
      this.consolePanel.classList.toggle("hidden", !isPlaying);
      this.endOverlay.classList.toggle("hidden", !isEnd);
      if (!isPlaying) {
        this.pauseBanner.classList.add("hidden");
        this.feedbackToast.classList.add("hidden");
      }
      if (isPlaying) {
        const shiftLabel = state.shiftNumber <= state.totalShifts ? `SHIFT ${state.shiftNumber}/${state.totalShifts}` : `ENDLESS #${state.shiftNumber}`;
        this.hudShift.textContent = shiftLabel;
        const secs = Math.max(0, Math.ceil(state.timeRemaining));
        this.hudTimer.textContent = `${secs}s`;
        this.hudTimer.classList.toggle("timer-low", secs <= 10 && !state.paused);
        this.hudTimer.classList.toggle("timer-paused", state.paused);
        this.pauseBtn.textContent = state.paused ? "RESUME" : "INSPECT";
        this.pauseBtn.classList.toggle("paused", state.paused);
        this.pauseBanner.classList.toggle("hidden", !state.paused);
        this.hudScore.textContent = `$${state.score}`;
        this.hudStreak.textContent = state.streak > 1 ? `${state.streak}x STREAK` : "WATCH ACTIVE";
        let lanternsHtml = "";
        for (let i = 0; i < state.maxLives; i++) {
          lanternsHtml += `<span class="lantern-dot ${i < state.lives ? "lit" : "out"}" title="Signal Integrity"></span>`;
        }
        this.hudLanterns.innerHTML = lanternsHtml;
      }
    }
    showFeedback(result) {
      if (!result) {
        this.feedbackToast.classList.add("hidden");
        return;
      }
      this.feedbackToast.classList.remove("hidden", "toast-success", "toast-warn");
      this.feedbackToast.classList.add(result.correct ? "toast-success" : "toast-warn");
      this.feedbackToast.innerHTML = `<strong>${result.headline}</strong> <span>${result.detail}</span>`;
    }
    showEndScreen(victory, score, highScore, shiftsCleared, bestStreak) {
      this.endTitle.textContent = victory ? "NIGHT WATCH COMPLETE!" : "FOG CLOSED THE HARBOR";
      this.endSubtitle.textContent = victory ? "Both coastal beacons shone in perfect harmony all night." : "Signal integrity faded before dawn. Ready to relight the towers?";
      this.endStats.innerHTML = `
      <div class="stat-box"><span class="stat-k">HARBOR FUNDS</span><span class="stat-v">$${score}</span></div>
      <div class="stat-box"><span class="stat-k">SHIFTS CLEARED</span><span class="stat-v">${shiftsCleared}</span></div>
      <div class="stat-box"><span class="stat-k">BEST STREAK</span><span class="stat-v">${bestStreak}x</span></div>
      <div class="stat-box"><span class="stat-k">HIGH RECORD</span><span class="stat-v">$${highScore}</span></div>
    `;
      this.endEndlessBtn.classList.toggle("hidden", !victory);
    }
  };

  // src/main.ts
  var TOTAL_WATCH_SHIFTS = 10;
  var MAX_LIVES = 3;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    totalShiftsCleared: 0,
    preferredMode: "mixed"
  };
  var TwinBeaconGame = class {
    phaserGame;
    scene;
    ui;
    audio;
    screen = "title";
    modeOption = "mixed";
    score = 0;
    highScore = 0;
    lives = MAX_LIVES;
    streak = 0;
    runBestStreak = 0;
    shiftsCleared = 0;
    shiftNumber = 1;
    endlessMode = false;
    puzzle;
    dialValue = 1;
    selectedFactorIds = [];
    timeRemaining = 45;
    paused = false;
    transitionTimer = 0;
    feedbackClearTimer = 0;
    saveData = { ...DEFAULT_SAVE };
    // Gamepad polling state
    gpCooldown = 0;
    lastSubmitPressed = false;
    lastPausePressed = false;
    constructor() {
      this.audio = new AudioController();
      this.puzzle = createShiftPuzzle(1, "mixed");
      this.scene = new CoastScene();
      this.ui = new ConsoleUI({
        onStartGame: (mode) => this.startGame(mode),
        onDialChange: (val) => this.setDial(val),
        onToggleFactor: (id) => this.toggleFactor(id),
        onClearFactors: () => this.clearFactors(),
        onSubmit: () => this.submit(),
        onTogglePause: () => this.togglePause(),
        onToggleMute: () => {
          const muted = this.audio.toggleMute();
          this.ui.setMuted(muted);
        },
        onReturnTitle: () => this.returnToTitle(),
        onContinueEndless: () => this.continueEndless()
      });
      this.ui.setReady(false);
      this.ui.setMuted(this.audio.isMuted());
      let sceneBooted = false;
      this.scene.setCallbacks(
        () => {
          if (!sceneBooted) {
            sceneBooted = true;
            this.ui.setReady(true);
            this.scene.setTitleMode(this.screen === "title");
            this.syncAllViews();
          }
        },
        (isEast) => {
          if (this.screen === "playing" && !this.paused) {
            this.audio.playBeaconPing(isEast);
          }
        },
        () => this.paused
      );
      const config = {
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#091224",
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        scene: [this.scene]
      };
      this.phaserGame = new import_phaser2.default.Game(config);
      this.phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
      this.bindKeyboard();
      this.hydrateStorage();
      this.registerWindowHandle();
      this.startLogicTicker();
    }
    async hydrateStorage() {
      try {
        const loaded = await loadState("twin_beacon_save", DEFAULT_SAVE);
        this.saveData = {
          ...DEFAULT_SAVE,
          ...loaded,
          highScore: Number.isFinite(loaded?.highScore) ? Number(loaded.highScore) : 0,
          bestStreak: Number.isFinite(loaded?.bestStreak) ? Number(loaded.bestStreak) : 0,
          totalShiftsCleared: Number.isFinite(loaded?.totalShiftsCleared) ? Number(loaded.totalShiftsCleared) : 0,
          preferredMode: loaded?.preferredMode === "lcm" || loaded?.preferredMode === "gcf" ? loaded.preferredMode : "mixed"
        };
        this.highScore = this.saveData.highScore;
        this.modeOption = this.saveData.preferredMode;
        this.ui.setSelectedMode(this.modeOption);
        this.ui.updateHud(this.getStateSnapshot());
      } catch {
      }
      registerAutoSave(
        () => ({
          twin_beacon_save: {
            ...this.saveData,
            highScore: Math.max(this.highScore, this.score),
            bestStreak: Math.max(this.saveData.bestStreak, this.runBestStreak),
            preferredMode: this.modeOption
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    persistMilestone() {
      this.highScore = Math.max(this.highScore, this.score);
      this.saveData = {
        ...this.saveData,
        highScore: this.highScore,
        bestStreak: Math.max(this.saveData.bestStreak, this.runBestStreak),
        totalShiftsCleared: this.saveData.totalShiftsCleared + 1,
        preferredMode: this.modeOption
      };
      void saveState("twin_beacon_save", this.saveData);
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.screen === "title") {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.startGame(this.modeOption);
          }
          return;
        }
        if (this.screen !== "playing") {
          if (e.code === "Enter") {
            e.preventDefault();
            this.startGame(this.modeOption);
          }
          return;
        }
        if (e.code === "Space") {
          e.preventDefault();
          this.togglePause();
        } else if (e.code === "Enter") {
          e.preventDefault();
          this.submit();
        } else if (e.code === "ArrowRight" || e.code === "KeyD") {
          e.preventDefault();
          this.setDial(this.dialValue + 1);
        } else if (e.code === "ArrowLeft" || e.code === "KeyA") {
          e.preventDefault();
          this.setDial(this.dialValue - 1);
        } else if (e.code === "ArrowUp" || e.code === "KeyW") {
          e.preventDefault();
          this.setDial(this.dialValue + 5);
        } else if (e.code === "ArrowDown" || e.code === "KeyS") {
          e.preventDefault();
          this.setDial(this.dialValue - 5);
        } else if (e.code === "KeyM") {
          const muted = this.audio.toggleMute();
          this.ui.setMuted(muted);
        }
      });
    }
    startLogicTicker() {
      let lastTs = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.1, Math.max(0, (now - lastTs) / 1e3));
        lastTs = now;
        this.stepLogic(dt);
        this.pollGamepad(dt);
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const gp = pads.find((p) => p && p.connected);
      if (!gp) return;
      if (this.gpCooldown > 0) this.gpCooldown = Math.max(0, this.gpCooldown - dt);
      const submitNow = Boolean(gp.buttons[0]?.pressed);
      const pauseNow = Boolean(gp.buttons[9]?.pressed || gp.buttons[2]?.pressed);
      if (this.screen === "title" && submitNow && !this.lastSubmitPressed) {
        this.startGame(this.modeOption);
      } else if (this.screen === "playing") {
        if (submitNow && !this.lastSubmitPressed) this.submit();
        if (pauseNow && !this.lastPausePressed) this.togglePause();
        const axisX = gp.axes[0] ?? 0;
        const dLeft = Boolean(gp.buttons[14]?.pressed) || axisX < -0.5;
        const dRight = Boolean(gp.buttons[15]?.pressed) || axisX > 0.5;
        if (this.gpCooldown <= 0) {
          if (dRight) {
            this.setDial(this.dialValue + 1);
            this.gpCooldown = 0.14;
          } else if (dLeft) {
            this.setDial(this.dialValue - 1);
            this.gpCooldown = 0.14;
          }
        }
      }
      this.lastSubmitPressed = submitNow;
      this.lastPausePressed = pauseNow;
    }
    startGame(mode = this.modeOption) {
      this.audio.unlockAndStartBgm();
      this.modeOption = mode;
      this.screen = "playing";
      this.score = 0;
      this.lives = MAX_LIVES;
      this.streak = 0;
      this.runBestStreak = 0;
      this.shiftsCleared = 0;
      this.shiftNumber = 1;
      this.endlessMode = false;
      this.paused = false;
      this.transitionTimer = 0;
      this.feedbackClearTimer = 0;
      this.ui.setSelectedMode(mode);
      this.scene.setTitleMode(false);
      this.loadShift(1);
      this.audio.playPauseTick(false);
    }
    continueEndless() {
      this.audio.unlockAndStartBgm();
      this.endlessMode = true;
      this.screen = "playing";
      this.paused = false;
      this.transitionTimer = 0;
      this.scene.setTitleMode(false);
      this.loadShift(this.shiftNumber + 1);
    }
    returnToTitle() {
      this.screen = "title";
      this.paused = false;
      this.scene.setTitleMode(true);
      this.ui.showFeedback(null);
      this.ui.updateHud(this.getStateSnapshot());
    }
    loadShift(num) {
      this.shiftNumber = num;
      this.puzzle = createShiftPuzzle(num, this.modeOption);
      this.timeRemaining = this.puzzle.timeLimit;
      this.selectedFactorIds = [];
      this.dialValue = this.puzzle.mode === "lcm" ? Math.max(this.puzzle.a, this.puzzle.b) : 2;
      if (this.dialValue === this.puzzle.answer) {
        this.dialValue = Math.max(1, this.dialValue - 1);
      }
      this.paused = false;
      this.scene.setPuzzle(this.puzzle, this.dialValue);
      this.ui.showFeedback(null);
      this.syncAllViews();
    }
    setDial(value) {
      if (this.screen !== "playing" || this.transitionTimer > 0) return;
      const clamped = Math.max(1, Math.min(this.puzzle.maxDial, Math.floor(value)));
      if (clamped !== this.dialValue) {
        this.dialValue = clamped;
        this.audio.playDialClick(clamped);
        this.scene.setDialValue(clamped);
        this.ui.renderDial(this.puzzle, clamped);
        this.syncHandleState();
      }
    }
    toggleFactor(factorId) {
      if (this.screen !== "playing" || this.transitionTimer > 0) return;
      const idx = this.selectedFactorIds.indexOf(factorId);
      const becomingActive = idx === -1;
      if (becomingActive) {
        this.selectedFactorIds.push(factorId);
      } else {
        this.selectedFactorIds.splice(idx, 1);
      }
      this.audio.playFactorToggle(becomingActive);
      if (this.selectedFactorIds.length > 0) {
        const selectedSet = new Set(this.selectedFactorIds);
        const product = this.puzzle.venn.allTokens.filter((t) => selectedSet.has(t.id)).reduce((acc, t) => acc * t.prime, 1);
        const clamped = Math.max(1, Math.min(this.puzzle.maxDial, product));
        this.dialValue = clamped;
        this.scene.setDialValue(clamped);
        this.ui.renderDial(this.puzzle, clamped);
      }
      this.ui.renderVennChips(this.puzzle, this.selectedFactorIds);
      this.syncHandleState();
    }
    clearFactors() {
      if (this.screen !== "playing" || this.transitionTimer > 0) return;
      this.selectedFactorIds = [];
      this.audio.playFactorToggle(false);
      this.ui.renderVennChips(this.puzzle, this.selectedFactorIds);
      this.syncHandleState();
    }
    togglePause() {
      if (this.screen !== "playing" || this.transitionTimer > 0) return;
      this.paused = !this.paused;
      this.audio.playPauseTick(this.paused);
      this.ui.updateHud(this.getStateSnapshot());
      this.syncHandleState();
    }
    submit() {
      if (this.screen !== "playing" || this.transitionTimer > 0) return null;
      if (this.paused) {
        this.paused = false;
      }
      const result = evaluateAttempt(this.puzzle, this.dialValue);
      this.ui.showFeedback(result);
      if (result.correct) {
        this.streak += 1;
        this.runBestStreak = Math.max(this.runBestStreak, this.streak);
        this.shiftsCleared += 1;
        const timeBonus = Math.round(this.timeRemaining * 3);
        const streakBonus = (this.streak - 1) * 50;
        const totalEarned = 150 + timeBonus + streakBonus;
        this.score += totalEarned;
        this.persistMilestone();
        if (this.puzzle.mode === "lcm") {
          this.audio.playHarmony();
        } else {
          this.audio.playCratePack();
        }
        navigator.vibrate?.([18, 30, 22]);
        this.scene.triggerFeedback(result, totalEarned);
        this.transitionTimer = 1.45;
        this.feedbackClearTimer = 0;
      } else {
        this.streak = 0;
        this.timeRemaining = Math.max(1, this.timeRemaining - 4);
        this.audio.playMismatch();
        navigator.vibrate?.(25);
        this.scene.triggerFeedback(result, 0);
        this.feedbackClearTimer = 4.2;
      }
      this.ui.updateHud(this.getStateSnapshot());
      this.syncHandleState();
      return result;
    }
    stepLogic(dt) {
      if (this.screen !== "playing") return;
      if (this.transitionTimer > 0) {
        this.transitionTimer -= dt;
        if (this.transitionTimer <= 0) {
          this.transitionTimer = 0;
          if (!this.endlessMode && this.shiftNumber >= TOTAL_WATCH_SHIFTS) {
            this.screen = "victory";
            this.highScore = Math.max(this.highScore, this.score);
            this.ui.showEndScreen(
              true,
              this.score,
              this.highScore,
              this.shiftsCleared,
              this.runBestStreak
            );
            this.ui.updateHud(this.getStateSnapshot());
          } else {
            this.loadShift(this.shiftNumber + 1);
          }
        }
        this.syncHandleState();
        return;
      }
      if (this.feedbackClearTimer > 0) {
        this.feedbackClearTimer -= dt;
        if (this.feedbackClearTimer <= 0) {
          this.ui.showFeedback(null);
        }
      }
      if (!this.paused) {
        this.timeRemaining = Math.max(0, this.timeRemaining - dt);
        if (this.timeRemaining <= 0) {
          this.lives -= 1;
          this.streak = 0;
          this.audio.playMismatch();
          if (this.lives <= 0) {
            this.screen = "gameover";
            this.highScore = Math.max(this.highScore, this.score);
            this.ui.showEndScreen(
              false,
              this.score,
              this.highScore,
              this.shiftsCleared,
              this.runBestStreak
            );
            this.ui.updateHud(this.getStateSnapshot());
          } else {
            this.ui.showFeedback({
              correct: false,
              status: "phase_mismatch",
              headline: "SIGNAL LOST \u2014 NEW SHIFT",
              detail: `The answer was ${this.puzzle.answer}. Keep one lantern lit and press on!`
            });
            this.transitionTimer = 1.6;
          }
        }
      }
      this.ui.updateHud(this.getStateSnapshot());
      this.syncHandleState();
    }
    syncAllViews() {
      this.ui.renderPuzzle(this.puzzle, this.selectedFactorIds, this.dialValue);
      this.ui.updateHud(this.getStateSnapshot());
      this.syncHandleState();
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: MAX_LIVES,
        streak: this.streak,
        shiftNumber: this.shiftNumber,
        totalShifts: TOTAL_WATCH_SHIFTS,
        modeOption: this.modeOption,
        shiftMode: this.puzzle.mode,
        paused: this.paused,
        timeRemaining: Math.round(this.timeRemaining * 100) / 100,
        dialValue: this.dialValue,
        targetAnswer: this.puzzle.answer,
        a: this.puzzle.a,
        b: this.puzzle.b,
        selectedFactorIds: [...this.selectedFactorIds],
        player: {
          dialValue: this.dialValue,
          paused: this.paused,
          streak: this.streak
        }
      };
    }
    syncHandleState() {
      if (window.game) {
        window.game.state = this.getStateSnapshot();
      }
    }
    registerWindowHandle() {
      window.game = {
        state: this.getStateSnapshot(),
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          const stepDt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepLogic(stepDt);
            this.scene.stepSimulation(stepDt);
          }
          this.syncHandleState();
        },
        pause: () => {
          if (this.screen === "playing" && !this.paused) this.togglePause();
        },
        resume: () => {
          if (this.screen === "playing" && this.paused) this.togglePause();
        },
        startGame: (mode) => this.startGame(mode),
        setDial: (val) => this.setDial(val),
        submit: () => this.submit()
      };
    }
  };
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    new TwinBeaconGame();
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTdTRVVjVy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL21hdGgvZmFjdG9ycy50cyIsICIuLi9zcmMvc2NlbmVzL0NvYXN0U2NlbmUudHMiLCAiLi4vc3JjL3VpL0NvbnNvbGVVSS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBjcmVhdGVTaGlmdFB1enpsZSwgZXZhbHVhdGVBdHRlbXB0IH0gZnJvbSAnLi9tYXRoL2ZhY3RvcnMnO1xuaW1wb3J0IHsgQ29hc3RTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0NvYXN0U2NlbmUnO1xuaW1wb3J0IHR5cGUge1xuICBBdHRlbXB0UmVzdWx0LFxuICBHYW1lTW9kZU9wdGlvbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFNhdmVEYXRhLFxuICBTY3JlZW5TdGF0ZSxcbiAgU2hpZnRQdXp6bGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgQ29uc29sZVVJIH0gZnJvbSAnLi91aS9Db25zb2xlVUknO1xuXG5jb25zdCBUT1RBTF9XQVRDSF9TSElGVFMgPSAxMDtcbmNvbnN0IE1BWF9MSVZFUyA9IDM7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgdG90YWxTaGlmdHNDbGVhcmVkOiAwLFxuICBwcmVmZXJyZWRNb2RlOiAnbWl4ZWQnLFxufTtcblxuY2xhc3MgVHdpbkJlYWNvbkdhbWUge1xuICBwcml2YXRlIHBoYXNlckdhbWU6IFBoYXNlci5HYW1lO1xuICBwcml2YXRlIHNjZW5lOiBDb2FzdFNjZW5lO1xuICBwcml2YXRlIHVpOiBDb25zb2xlVUk7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvQ29udHJvbGxlcjtcblxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIG1vZGVPcHRpb246IEdhbWVNb2RlT3B0aW9uID0gJ21peGVkJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IE1BWF9MSVZFUztcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIHJ1bkJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIHNoaWZ0c0NsZWFyZWQgPSAwO1xuICBwcml2YXRlIHNoaWZ0TnVtYmVyID0gMTtcbiAgcHJpdmF0ZSBlbmRsZXNzTW9kZSA9IGZhbHNlO1xuXG4gIHByaXZhdGUgcHV6emxlOiBTaGlmdFB1enpsZTtcbiAgcHJpdmF0ZSBkaWFsVmFsdWUgPSAxO1xuICBwcml2YXRlIHNlbGVjdGVkRmFjdG9ySWRzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIHRpbWVSZW1haW5pbmcgPSA0NTtcbiAgcHJpdmF0ZSBwYXVzZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmFuc2l0aW9uVGltZXIgPSAwO1xuICBwcml2YXRlIGZlZWRiYWNrQ2xlYXJUaW1lciA9IDA7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICAvLyBHYW1lcGFkIHBvbGxpbmcgc3RhdGVcbiAgcHJpdmF0ZSBncENvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBsYXN0U3VibWl0UHJlc3NlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxhc3RQYXVzZVByZXNzZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gbmV3IEF1ZGlvQ29udHJvbGxlcigpO1xuICAgIHRoaXMucHV6emxlID0gY3JlYXRlU2hpZnRQdXp6bGUoMSwgJ21peGVkJyk7XG4gICAgdGhpcy5zY2VuZSA9IG5ldyBDb2FzdFNjZW5lKCk7XG5cbiAgICB0aGlzLnVpID0gbmV3IENvbnNvbGVVSSh7XG4gICAgICBvblN0YXJ0R2FtZTogKG1vZGUpID0+IHRoaXMuc3RhcnRHYW1lKG1vZGUpLFxuICAgICAgb25EaWFsQ2hhbmdlOiAodmFsKSA9PiB0aGlzLnNldERpYWwodmFsKSxcbiAgICAgIG9uVG9nZ2xlRmFjdG9yOiAoaWQpID0+IHRoaXMudG9nZ2xlRmFjdG9yKGlkKSxcbiAgICAgIG9uQ2xlYXJGYWN0b3JzOiAoKSA9PiB0aGlzLmNsZWFyRmFjdG9ycygpLFxuICAgICAgb25TdWJtaXQ6ICgpID0+IHRoaXMuc3VibWl0KCksXG4gICAgICBvblRvZ2dsZVBhdXNlOiAoKSA9PiB0aGlzLnRvZ2dsZVBhdXNlKCksXG4gICAgICBvblRvZ2dsZU11dGU6ICgpID0+IHtcbiAgICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51aS5zZXRNdXRlZChtdXRlZCk7XG4gICAgICB9LFxuICAgICAgb25SZXR1cm5UaXRsZTogKCkgPT4gdGhpcy5yZXR1cm5Ub1RpdGxlKCksXG4gICAgICBvbkNvbnRpbnVlRW5kbGVzczogKCkgPT4gdGhpcy5jb250aW51ZUVuZGxlc3MoKSxcbiAgICB9KTtcblxuICAgIHRoaXMudWkuc2V0UmVhZHkoZmFsc2UpO1xuICAgIHRoaXMudWkuc2V0TXV0ZWQodGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgbGV0IHNjZW5lQm9vdGVkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5zZXRDYWxsYmFja3MoXG4gICAgICAoKSA9PiB7XG4gICAgICAgIGlmICghc2NlbmVCb290ZWQpIHtcbiAgICAgICAgICBzY2VuZUJvb3RlZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy51aS5zZXRSZWFkeSh0cnVlKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLnNldFRpdGxlTW9kZSh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyk7XG4gICAgICAgICAgdGhpcy5zeW5jQWxsVmlld3MoKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIChpc0Vhc3QpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucGF1c2VkKSB7XG4gICAgICAgICAgdGhpcy5hdWRpby5wbGF5QmVhY29uUGluZyhpc0Vhc3QpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgKCkgPT4gdGhpcy5wYXVzZWQsXG4gICAgKTtcblxuICAgIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDkxMjI0JyxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIH0sXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZShjb25maWcpO1xuXG4gICAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gICAgdGhpcy5waGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMuaHlkcmF0ZVN0b3JhZ2UoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgdGhpcy5zdGFydExvZ2ljVGlja2VyKCk7XG4gIH1cblxuICBwcml2YXRlIGFzeW5jIGh5ZHJhdGVTdG9yYWdlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBsb2FkZWQgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4+KCd0d2luX2JlYWNvbl9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgIC4uLkRFRkFVTFRfU0FWRSxcbiAgICAgICAgLi4ubG9hZGVkLFxuICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQ/LmhpZ2hTY29yZSkgPyBOdW1iZXIobG9hZGVkLmhpZ2hTY29yZSkgOiAwLFxuICAgICAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0U3RyZWFrKSA/IE51bWJlcihsb2FkZWQuYmVzdFN0cmVhaykgOiAwLFxuICAgICAgICB0b3RhbFNoaWZ0c0NsZWFyZWQ6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQ/LnRvdGFsU2hpZnRzQ2xlYXJlZClcbiAgICAgICAgICA/IE51bWJlcihsb2FkZWQudG90YWxTaGlmdHNDbGVhcmVkKVxuICAgICAgICAgIDogMCxcbiAgICAgICAgcHJlZmVycmVkTW9kZTpcbiAgICAgICAgICBsb2FkZWQ/LnByZWZlcnJlZE1vZGUgPT09ICdsY20nIHx8IGxvYWRlZD8ucHJlZmVycmVkTW9kZSA9PT0gJ2djZidcbiAgICAgICAgICAgID8gbG9hZGVkLnByZWZlcnJlZE1vZGVcbiAgICAgICAgICAgIDogJ21peGVkJyxcbiAgICAgIH07XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlO1xuICAgICAgdGhpcy5tb2RlT3B0aW9uID0gdGhpcy5zYXZlRGF0YS5wcmVmZXJyZWRNb2RlO1xuICAgICAgdGhpcy51aS5zZXRTZWxlY3RlZE1vZGUodGhpcy5tb2RlT3B0aW9uKTtcbiAgICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHRvIGRlZmF1bHQgc2F2ZVxuICAgIH1cblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICB0d2luX2JlYWNvbl9zYXZlOiB7XG4gICAgICAgICAgLi4udGhpcy5zYXZlRGF0YSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTdHJlYWssIHRoaXMucnVuQmVzdFN0cmVhayksXG4gICAgICAgICAgcHJlZmVycmVkTW9kZTogdGhpcy5tb2RlT3B0aW9uLFxuICAgICAgICB9LFxuICAgICAgfSksXG4gICAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdE1pbGVzdG9uZSgpOiB2b2lkIHtcbiAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnNhdmVEYXRhID0ge1xuICAgICAgLi4udGhpcy5zYXZlRGF0YSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTdHJlYWssIHRoaXMucnVuQmVzdFN0cmVhayksXG4gICAgICB0b3RhbFNoaWZ0c0NsZWFyZWQ6IHRoaXMuc2F2ZURhdGEudG90YWxTaGlmdHNDbGVhcmVkICsgMSxcbiAgICAgIHByZWZlcnJlZE1vZGU6IHRoaXMubW9kZU9wdGlvbixcbiAgICB9O1xuICAgIHZvaWQgc2F2ZVN0YXRlKCd0d2luX2JlYWNvbl9zYXZlJywgdGhpcy5zYXZlRGF0YSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUodGhpcy5tb2RlT3B0aW9uKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdFbnRlcicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUodGhpcy5tb2RlT3B0aW9uKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnRvZ2dsZVBhdXNlKCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3VibWl0KCk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zZXREaWFsKHRoaXMuZGlhbFZhbHVlICsgMSk7XG4gICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldERpYWwodGhpcy5kaWFsVmFsdWUgLSAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dVcCcgfHwgZS5jb2RlID09PSAnS2V5VycpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNldERpYWwodGhpcy5kaWFsVmFsdWUgKyA1KTtcbiAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dEb3duJyB8fCBlLmNvZGUgPT09ICdLZXlTJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2V0RGlhbCh0aGlzLmRpYWxWYWx1ZSAtIDUpO1xuICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlNJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVpLnNldE11dGVkKG11dGVkKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRMb2dpY1RpY2tlcigpOiB2b2lkIHtcbiAgICBsZXQgbGFzdFRzID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIChub3cgLSBsYXN0VHMpIC8gMTAwMCkpO1xuICAgICAgbGFzdFRzID0gbm93O1xuICAgICAgdGhpcy5zdGVwTG9naWMoZHQpO1xuICAgICAgdGhpcy5wb2xsR2FtZXBhZChkdCk7XG4gICAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gICAgfTtcbiAgICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBncCA9IHBhZHMuZmluZCgocCkgPT4gcCAmJiBwLmNvbm5lY3RlZCk7XG4gICAgaWYgKCFncCkgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuZ3BDb29sZG93biA+IDApIHRoaXMuZ3BDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ3BDb29sZG93biAtIGR0KTtcblxuICAgIGNvbnN0IHN1Ym1pdE5vdyA9IEJvb2xlYW4oZ3AuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgcGF1c2VOb3cgPSBCb29sZWFuKGdwLmJ1dHRvbnNbOV0/LnByZXNzZWQgfHwgZ3AuYnV0dG9uc1syXT8ucHJlc3NlZCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScgJiYgc3VibWl0Tm93ICYmICF0aGlzLmxhc3RTdWJtaXRQcmVzc2VkKSB7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSh0aGlzLm1vZGVPcHRpb24pO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKHN1Ym1pdE5vdyAmJiAhdGhpcy5sYXN0U3VibWl0UHJlc3NlZCkgdGhpcy5zdWJtaXQoKTtcbiAgICAgIGlmIChwYXVzZU5vdyAmJiAhdGhpcy5sYXN0UGF1c2VQcmVzc2VkKSB0aGlzLnRvZ2dsZVBhdXNlKCk7XG5cbiAgICAgIGNvbnN0IGF4aXNYID0gZ3AuYXhlc1swXSA/PyAwO1xuICAgICAgY29uc3QgZExlZnQgPSBCb29sZWFuKGdwLmJ1dHRvbnNbMTRdPy5wcmVzc2VkKSB8fCBheGlzWCA8IC0wLjU7XG4gICAgICBjb25zdCBkUmlnaHQgPSBCb29sZWFuKGdwLmJ1dHRvbnNbMTVdPy5wcmVzc2VkKSB8fCBheGlzWCA+IDAuNTtcbiAgICAgIGlmICh0aGlzLmdwQ29vbGRvd24gPD0gMCkge1xuICAgICAgICBpZiAoZFJpZ2h0KSB7XG4gICAgICAgICAgdGhpcy5zZXREaWFsKHRoaXMuZGlhbFZhbHVlICsgMSk7XG4gICAgICAgICAgdGhpcy5ncENvb2xkb3duID0gMC4xNDtcbiAgICAgICAgfSBlbHNlIGlmIChkTGVmdCkge1xuICAgICAgICAgIHRoaXMuc2V0RGlhbCh0aGlzLmRpYWxWYWx1ZSAtIDEpO1xuICAgICAgICAgIHRoaXMuZ3BDb29sZG93biA9IDAuMTQ7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmxhc3RTdWJtaXRQcmVzc2VkID0gc3VibWl0Tm93O1xuICAgIHRoaXMubGFzdFBhdXNlUHJlc3NlZCA9IHBhdXNlTm93O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZShtb2RlOiBHYW1lTW9kZU9wdGlvbiA9IHRoaXMubW9kZU9wdGlvbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLm1vZGVPcHRpb24gPSBtb2RlO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSBNQVhfTElWRVM7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMucnVuQmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5zaGlmdHNDbGVhcmVkID0gMDtcbiAgICB0aGlzLnNoaWZ0TnVtYmVyID0gMTtcbiAgICB0aGlzLmVuZGxlc3NNb2RlID0gZmFsc2U7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnRyYW5zaXRpb25UaW1lciA9IDA7XG4gICAgdGhpcy5mZWVkYmFja0NsZWFyVGltZXIgPSAwO1xuXG4gICAgdGhpcy51aS5zZXRTZWxlY3RlZE1vZGUobW9kZSk7XG4gICAgdGhpcy5zY2VuZS5zZXRUaXRsZU1vZGUoZmFsc2UpO1xuICAgIHRoaXMubG9hZFNoaWZ0KDEpO1xuICAgIHRoaXMuYXVkaW8ucGxheVBhdXNlVGljayhmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgY29udGludWVFbmRsZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmVuZGxlc3NNb2RlID0gdHJ1ZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMudHJhbnNpdGlvblRpbWVyID0gMDtcbiAgICB0aGlzLnNjZW5lLnNldFRpdGxlTW9kZShmYWxzZSk7XG4gICAgdGhpcy5sb2FkU2hpZnQodGhpcy5zaGlmdE51bWJlciArIDEpO1xuICB9XG5cbiAgcHVibGljIHJldHVyblRvVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY2VuZS5zZXRUaXRsZU1vZGUodHJ1ZSk7XG4gICAgdGhpcy51aS5zaG93RmVlZGJhY2sobnVsbCk7XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5nZXRTdGF0ZVNuYXBzaG90KCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkU2hpZnQobnVtOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNoaWZ0TnVtYmVyID0gbnVtO1xuICAgIHRoaXMucHV6emxlID0gY3JlYXRlU2hpZnRQdXp6bGUobnVtLCB0aGlzLm1vZGVPcHRpb24pO1xuICAgIHRoaXMudGltZVJlbWFpbmluZyA9IHRoaXMucHV6emxlLnRpbWVMaW1pdDtcbiAgICB0aGlzLnNlbGVjdGVkRmFjdG9ySWRzID0gW107XG4gICAgLy8gU3RhcnQgZGlhbCBhdCBhIG5ldXRyYWwgbm9uLWFuc3dlciB2YWx1ZVxuICAgIHRoaXMuZGlhbFZhbHVlID0gdGhpcy5wdXp6bGUubW9kZSA9PT0gJ2xjbScgPyBNYXRoLm1heCh0aGlzLnB1enpsZS5hLCB0aGlzLnB1enpsZS5iKSA6IDI7XG4gICAgaWYgKHRoaXMuZGlhbFZhbHVlID09PSB0aGlzLnB1enpsZS5hbnN3ZXIpIHtcbiAgICAgIHRoaXMuZGlhbFZhbHVlID0gTWF0aC5tYXgoMSwgdGhpcy5kaWFsVmFsdWUgLSAxKTtcbiAgICB9XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNjZW5lLnNldFB1enpsZSh0aGlzLnB1enpsZSwgdGhpcy5kaWFsVmFsdWUpO1xuICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKG51bGwpO1xuICAgIHRoaXMuc3luY0FsbFZpZXdzKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0RGlhbCh2YWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy50cmFuc2l0aW9uVGltZXIgPiAwKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KDEsIE1hdGgubWluKHRoaXMucHV6emxlLm1heERpYWwsIE1hdGguZmxvb3IodmFsdWUpKSk7XG4gICAgaWYgKGNsYW1wZWQgIT09IHRoaXMuZGlhbFZhbHVlKSB7XG4gICAgICB0aGlzLmRpYWxWYWx1ZSA9IGNsYW1wZWQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlEaWFsQ2xpY2soY2xhbXBlZCk7XG4gICAgICB0aGlzLnNjZW5lLnNldERpYWxWYWx1ZShjbGFtcGVkKTtcbiAgICAgIHRoaXMudWkucmVuZGVyRGlhbCh0aGlzLnB1enpsZSwgY2xhbXBlZCk7XG4gICAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdG9nZ2xlRmFjdG9yKGZhY3RvcklkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnRyYW5zaXRpb25UaW1lciA+IDApIHJldHVybjtcbiAgICBjb25zdCBpZHggPSB0aGlzLnNlbGVjdGVkRmFjdG9ySWRzLmluZGV4T2YoZmFjdG9ySWQpO1xuICAgIGNvbnN0IGJlY29taW5nQWN0aXZlID0gaWR4ID09PSAtMTtcbiAgICBpZiAoYmVjb21pbmdBY3RpdmUpIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRGYWN0b3JJZHMucHVzaChmYWN0b3JJZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2VsZWN0ZWRGYWN0b3JJZHMuc3BsaWNlKGlkeCwgMSk7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheUZhY3RvclRvZ2dsZShiZWNvbWluZ0FjdGl2ZSk7XG5cbiAgICAvLyBNdWx0aXBseSBzZWxlY3RlZCBwcmltZSBmYWN0b3JzIGFuZCBzeW5jIHRoZSByb3RhcnkgZGlhbCBhdXRvbWF0aWNhbGx5XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRGYWN0b3JJZHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3Qgc2VsZWN0ZWRTZXQgPSBuZXcgU2V0KHRoaXMuc2VsZWN0ZWRGYWN0b3JJZHMpO1xuICAgICAgY29uc3QgcHJvZHVjdCA9IHRoaXMucHV6emxlLnZlbm4uYWxsVG9rZW5zXG4gICAgICAgIC5maWx0ZXIoKHQpID0+IHNlbGVjdGVkU2V0Lmhhcyh0LmlkKSlcbiAgICAgICAgLnJlZHVjZSgoYWNjLCB0KSA9PiBhY2MgKiB0LnByaW1lLCAxKTtcbiAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgxLCBNYXRoLm1pbih0aGlzLnB1enpsZS5tYXhEaWFsLCBwcm9kdWN0KSk7XG4gICAgICB0aGlzLmRpYWxWYWx1ZSA9IGNsYW1wZWQ7XG4gICAgICB0aGlzLnNjZW5lLnNldERpYWxWYWx1ZShjbGFtcGVkKTtcbiAgICAgIHRoaXMudWkucmVuZGVyRGlhbCh0aGlzLnB1enpsZSwgY2xhbXBlZCk7XG4gICAgfVxuXG4gICAgdGhpcy51aS5yZW5kZXJWZW5uQ2hpcHModGhpcy5wdXp6bGUsIHRoaXMuc2VsZWN0ZWRGYWN0b3JJZHMpO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyRmFjdG9ycygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnRyYW5zaXRpb25UaW1lciA+IDApIHJldHVybjtcbiAgICB0aGlzLnNlbGVjdGVkRmFjdG9ySWRzID0gW107XG4gICAgdGhpcy5hdWRpby5wbGF5RmFjdG9yVG9nZ2xlKGZhbHNlKTtcbiAgICB0aGlzLnVpLnJlbmRlclZlbm5DaGlwcyh0aGlzLnB1enpsZSwgdGhpcy5zZWxlY3RlZEZhY3Rvcklkcyk7XG4gICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVQYXVzZSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnRyYW5zaXRpb25UaW1lciA+IDApIHJldHVybjtcbiAgICB0aGlzLnBhdXNlZCA9ICF0aGlzLnBhdXNlZDtcbiAgICB0aGlzLmF1ZGlvLnBsYXlQYXVzZVRpY2sodGhpcy5wYXVzZWQpO1xuICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpKTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdCgpOiBBdHRlbXB0UmVzdWx0IHwgbnVsbCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy50cmFuc2l0aW9uVGltZXIgPiAwKSByZXR1cm4gbnVsbDtcblxuICAgIGlmICh0aGlzLnBhdXNlZCkge1xuICAgICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB9XG5cbiAgICBjb25zdCByZXN1bHQgPSBldmFsdWF0ZUF0dGVtcHQodGhpcy5wdXp6bGUsIHRoaXMuZGlhbFZhbHVlKTtcbiAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhyZXN1bHQpO1xuXG4gICAgaWYgKHJlc3VsdC5jb3JyZWN0KSB7XG4gICAgICB0aGlzLnN0cmVhayArPSAxO1xuICAgICAgdGhpcy5ydW5CZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5ydW5CZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgICB0aGlzLnNoaWZ0c0NsZWFyZWQgKz0gMTtcblxuICAgICAgY29uc3QgdGltZUJvbnVzID0gTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAzKTtcbiAgICAgIGNvbnN0IHN0cmVha0JvbnVzID0gKHRoaXMuc3RyZWFrIC0gMSkgKiA1MDtcbiAgICAgIGNvbnN0IHRvdGFsRWFybmVkID0gMTUwICsgdGltZUJvbnVzICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IHRvdGFsRWFybmVkO1xuICAgICAgdGhpcy5wZXJzaXN0TWlsZXN0b25lKCk7XG5cbiAgICAgIGlmICh0aGlzLnB1enpsZS5tb2RlID09PSAnbGNtJykge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlIYXJtb255KCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlDcmF0ZVBhY2soKTtcbiAgICAgIH1cbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzE4LCAzMCwgMjJdKTtcblxuICAgICAgdGhpcy5zY2VuZS50cmlnZ2VyRmVlZGJhY2socmVzdWx0LCB0b3RhbEVhcm5lZCk7XG4gICAgICB0aGlzLnRyYW5zaXRpb25UaW1lciA9IDEuNDU7XG4gICAgICB0aGlzLmZlZWRiYWNrQ2xlYXJUaW1lciA9IDA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIC8vIEdlbnRsZSB0aW1lIHBlbmFsdHkgc28gc3R1ZGVudHMgY2FuIGxlYXJuIGZyb20gZmVlZGJhY2sgYW5kIHJldHJ5IHdpdGhvdXQgaW5zdGFudCBsb3NzXG4gICAgICB0aGlzLnRpbWVSZW1haW5pbmcgPSBNYXRoLm1heCgxLCB0aGlzLnRpbWVSZW1haW5pbmcgLSA0KTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheU1pc21hdGNoKCk7XG4gICAgICBuYXZpZ2F0b3IudmlicmF0ZT8uKDI1KTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlckZlZWRiYWNrKHJlc3VsdCwgMCk7XG4gICAgICB0aGlzLmZlZWRiYWNrQ2xlYXJUaW1lciA9IDQuMjtcbiAgICB9XG5cbiAgICB0aGlzLnVpLnVwZGF0ZUh1ZCh0aGlzLmdldFN0YXRlU25hcHNob3QoKSk7XG4gICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICByZXR1cm4gcmVzdWx0O1xuICB9XG5cbiAgcHVibGljIHN0ZXBMb2dpYyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmICh0aGlzLnRyYW5zaXRpb25UaW1lciA+IDApIHtcbiAgICAgIHRoaXMudHJhbnNpdGlvblRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudHJhbnNpdGlvblRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy50cmFuc2l0aW9uVGltZXIgPSAwO1xuICAgICAgICBpZiAoIXRoaXMuZW5kbGVzc01vZGUgJiYgdGhpcy5zaGlmdE51bWJlciA+PSBUT1RBTF9XQVRDSF9TSElGVFMpIHtcbiAgICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgICAgICB0aGlzLnVpLnNob3dFbmRTY3JlZW4oXG4gICAgICAgICAgICB0cnVlLFxuICAgICAgICAgICAgdGhpcy5zY29yZSxcbiAgICAgICAgICAgIHRoaXMuaGlnaFNjb3JlLFxuICAgICAgICAgICAgdGhpcy5zaGlmdHNDbGVhcmVkLFxuICAgICAgICAgICAgdGhpcy5ydW5CZXN0U3RyZWFrLFxuICAgICAgICAgICk7XG4gICAgICAgICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5nZXRTdGF0ZVNuYXBzaG90KCkpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMubG9hZFNoaWZ0KHRoaXMuc2hpZnROdW1iZXIgKyAxKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mZWVkYmFja0NsZWFyVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQ2xlYXJUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmZlZWRiYWNrQ2xlYXJUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKG51bGwpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICghdGhpcy5wYXVzZWQpIHtcbiAgICAgIHRoaXMudGltZVJlbWFpbmluZyA9IE1hdGgubWF4KDAsIHRoaXMudGltZVJlbWFpbmluZyAtIGR0KTtcbiAgICAgIGlmICh0aGlzLnRpbWVSZW1haW5pbmcgPD0gMCkge1xuICAgICAgICB0aGlzLmxpdmVzIC09IDE7XG4gICAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5TWlzbWF0Y2goKTtcbiAgICAgICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKTtcbiAgICAgICAgICB0aGlzLnVpLnNob3dFbmRTY3JlZW4oXG4gICAgICAgICAgICBmYWxzZSxcbiAgICAgICAgICAgIHRoaXMuc2NvcmUsXG4gICAgICAgICAgICB0aGlzLmhpZ2hTY29yZSxcbiAgICAgICAgICAgIHRoaXMuc2hpZnRzQ2xlYXJlZCxcbiAgICAgICAgICAgIHRoaXMucnVuQmVzdFN0cmVhayxcbiAgICAgICAgICApO1xuICAgICAgICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnVpLnNob3dGZWVkYmFjayh7XG4gICAgICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgICAgIHN0YXR1czogJ3BoYXNlX21pc21hdGNoJyxcbiAgICAgICAgICAgIGhlYWRsaW5lOiAnU0lHTkFMIExPU1QgXHUyMDE0IE5FVyBTSElGVCcsXG4gICAgICAgICAgICBkZXRhaWw6IGBUaGUgYW5zd2VyIHdhcyAke3RoaXMucHV6emxlLmFuc3dlcn0uIEtlZXAgb25lIGxhbnRlcm4gbGl0IGFuZCBwcmVzcyBvbiFgLFxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHRoaXMudHJhbnNpdGlvblRpbWVyID0gMS42O1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5nZXRTdGF0ZVNuYXBzaG90KCkpO1xuICAgIHRoaXMuc3luY0hhbmRsZVN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNBbGxWaWV3cygpOiB2b2lkIHtcbiAgICB0aGlzLnVpLnJlbmRlclB1enpsZSh0aGlzLnB1enpsZSwgdGhpcy5zZWxlY3RlZEZhY3RvcklkcywgdGhpcy5kaWFsVmFsdWUpO1xuICAgIHRoaXMudWkudXBkYXRlSHVkKHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpKTtcbiAgICB0aGlzLnN5bmNIYW5kbGVTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbWF4TGl2ZXM6IE1BWF9MSVZFUyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBzaGlmdE51bWJlcjogdGhpcy5zaGlmdE51bWJlcixcbiAgICAgIHRvdGFsU2hpZnRzOiBUT1RBTF9XQVRDSF9TSElGVFMsXG4gICAgICBtb2RlT3B0aW9uOiB0aGlzLm1vZGVPcHRpb24sXG4gICAgICBzaGlmdE1vZGU6IHRoaXMucHV6emxlLm1vZGUsXG4gICAgICBwYXVzZWQ6IHRoaXMucGF1c2VkLFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAxMDApIC8gMTAwLFxuICAgICAgZGlhbFZhbHVlOiB0aGlzLmRpYWxWYWx1ZSxcbiAgICAgIHRhcmdldEFuc3dlcjogdGhpcy5wdXp6bGUuYW5zd2VyLFxuICAgICAgYTogdGhpcy5wdXp6bGUuYSxcbiAgICAgIGI6IHRoaXMucHV6emxlLmIsXG4gICAgICBzZWxlY3RlZEZhY3RvcklkczogWy4uLnRoaXMuc2VsZWN0ZWRGYWN0b3JJZHNdLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIGRpYWxWYWx1ZTogdGhpcy5kaWFsVmFsdWUsXG4gICAgICAgIHBhdXNlZDogdGhpcy5wYXVzZWQsXG4gICAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHN5bmNIYW5kbGVTdGF0ZSgpOiB2b2lkIHtcbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gdGhpcy5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlcldpbmRvd0hhbmRsZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIHN0YXRlOiB0aGlzLmdldFN0YXRlU25hcHNob3QoKSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IHN0ZXBEdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwTG9naWMoc3RlcER0KTtcbiAgICAgICAgICB0aGlzLnNjZW5lLnN0ZXBTaW11bGF0aW9uKHN0ZXBEdCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5zeW5jSGFuZGxlU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBwYXVzZTogKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5wYXVzZWQpIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgIH0sXG4gICAgICByZXN1bWU6ICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5wYXVzZWQpIHRoaXMudG9nZ2xlUGF1c2UoKTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWU6IChtb2RlPzogR2FtZU1vZGVPcHRpb24pID0+IHRoaXMuc3RhcnRHYW1lKG1vZGUpLFxuICAgICAgc2V0RGlhbDogKHZhbDogbnVtYmVyKSA9PiB0aGlzLnNldERpYWwodmFsKSxcbiAgICAgIHN1Ym1pdDogKCkgPT4gdGhpcy5zdWJtaXQoKSxcbiAgICB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuICBuZXcgVHdpbkJlYWNvbkdhbWUoKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9jb2FzdGFsX3R3aWxpZ2h0X2JnbS5tcDMnLFxuICBkaWFsOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaWFsX2NsaWNrLndhdicsXG4gIGZhY3RvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZmFjdG9yX3RvZ2dsZS53YXYnLFxuICBoYXJtb255OiAnYXNzZXRzL2F1ZGlvL3NmeF9oYXJtb255LndhdicsXG4gIHBhY2s6ICdhc3NldHMvYXVkaW8vc2Z4X2NyYXRlX3BhY2sud2F2JyxcbiAgbWlzbWF0Y2g6ICdhc3NldHMvYXVkaW8vc2Z4X21pc21hdGNoLndhdicsXG4gIHBhdXNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wYXVzZV90aWNrLndhdicsXG4gIHBpbmc6ICdhc3NldHMvYXVkaW8vc2Z4X2JlYWNvbl9waW5nLndhdicsXG59O1xuXG5leHBvcnQgY2xhc3MgQXVkaW9Db250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGxvYWRpbmdQcm9taXNlOiBQcm9taXNlPHZvaWQ+IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNjUsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3R3aW5fYmVhY29uX3N5bmNfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgZW5zdXJlTG9hZGVkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIGlmICghdGhpcy5sb2FkaW5nUHJvbWlzZSkge1xuICAgICAgdGhpcy5sb2FkaW5nUHJvbWlzZSA9IHRoaXMuYXVkaW9cbiAgICAgICAgLmxvYWQoVFJBQ0tTKVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICB9KVxuICAgICAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICAgICAgfSk7XG4gICAgfVxuICAgIHJldHVybiB0aGlzLmxvYWRpbmdQcm9taXNlO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdm9pZCB0aGlzLmVuc3VyZUxvYWRlZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA5MDAgfSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheURpYWxDbGljayhwaXRjaFN0ZXAgPSAwKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgY29uc3QgcmF0ZSA9IDAuOTQgKyAoKHBpdGNoU3RlcCAlIDEyKSAvIDEyKSAqIDAuMTQ7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkaWFsJywgeyB2b2x1bWU6IDAuNTUsIHJhdGUsIG1pbkdhcE1zOiAyOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RmFjdG9yVG9nZ2xlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmFjdG9yJywgeyB2b2x1bWU6IDAuNiwgcmF0ZTogYWN0aXZlID8gMS4wOCA6IDAuODYsIG1pbkdhcE1zOiAzMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5SGFybW9ueSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2hhcm1vbnknLCB7IHZvbHVtZTogMC44NSwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q3JhdGVQYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGFjaycsIHsgdm9sdW1lOiAwLjgsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheU1pc21hdGNoKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbWlzbWF0Y2gnLCB7IHZvbHVtZTogMC42NSwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGF1c2VUaWNrKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncGF1c2UnLCB7IHZvbHVtZTogMC42LCByYXRlOiBwYXVzZWQgPyAwLjkyIDogMS4xMiwgbWluR2FwTXM6IDQwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlCZWFjb25QaW5nKGlzRWFzdDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQgfHwgdGhpcy5hdWRpby5pc011dGVkKCkpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpbmcnLCB7IHZvbHVtZTogMC4xOCwgcmF0ZTogaXNFYXN0ID8gMS4yNSA6IDAuOTUsIG1pbkdhcE1zOiAxODAgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUge1xuICBBdHRlbXB0UmVzdWx0LFxuICBGYWN0b3JUb2tlbixcbiAgR2FtZU1vZGVPcHRpb24sXG4gIFNoaWZ0TW9kZSxcbiAgU2hpZnRQdXp6bGUsXG4gIFZlbm5EYXRhLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBmdW5jdGlvbiBwcmltZUZhY3RvcnMobjogbnVtYmVyKTogbnVtYmVyW10ge1xuICBjb25zdCByZXN1bHQ6IG51bWJlcltdID0gW107XG4gIGxldCB2ID0gTWF0aC5tYXgoMiwgTWF0aC5mbG9vcihuKSk7XG4gIGxldCBkID0gMjtcbiAgd2hpbGUgKGQgKiBkIDw9IHYpIHtcbiAgICB3aGlsZSAodiAlIGQgPT09IDApIHtcbiAgICAgIHJlc3VsdC5wdXNoKGQpO1xuICAgICAgdiA9IE1hdGguZmxvb3IodiAvIGQpO1xuICAgIH1cbiAgICBkICs9IGQgPT09IDIgPyAxIDogMjtcbiAgfVxuICBpZiAodiA+IDEpIHJlc3VsdC5wdXNoKHYpO1xuICByZXR1cm4gcmVzdWx0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2NkKGE6IG51bWJlciwgYjogbnVtYmVyKTogbnVtYmVyIHtcbiAgbGV0IHggPSBNYXRoLmFicyhNYXRoLmZsb29yKGEpKTtcbiAgbGV0IHkgPSBNYXRoLmFicyhNYXRoLmZsb29yKGIpKTtcbiAgd2hpbGUgKHkgIT09IDApIHtcbiAgICBjb25zdCB0ID0geTtcbiAgICB5ID0geCAlIHk7XG4gICAgeCA9IHQ7XG4gIH1cbiAgcmV0dXJuIHggfHwgMTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGxjbShhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLmZsb29yKChhICogYikgLyBnY2QoYSwgYikpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRWZW5uRGF0YShhOiBudW1iZXIsIGI6IG51bWJlcik6IFZlbm5EYXRhIHtcbiAgY29uc3QgZmEgPSBwcmltZUZhY3RvcnMoYSk7XG4gIGNvbnN0IGZiID0gcHJpbWVGYWN0b3JzKGIpO1xuXG4gIGNvbnN0IGxlZnRPbmx5OiBGYWN0b3JUb2tlbltdID0gW107XG4gIGNvbnN0IHNoYXJlZDogRmFjdG9yVG9rZW5bXSA9IFtdO1xuICBjb25zdCByaWdodE9ubHk6IEZhY3RvclRva2VuW10gPSBbXTtcblxuICBjb25zdCBiUG9vbCA9IFsuLi5mYl07XG4gIGxldCBpZHggPSAwO1xuXG4gIGZvciAoY29uc3QgcCBvZiBmYSkge1xuICAgIGNvbnN0IG1hdGNoSWR4ID0gYlBvb2wuaW5kZXhPZihwKTtcbiAgICBpZiAobWF0Y2hJZHggIT09IC0xKSB7XG4gICAgICBiUG9vbC5zcGxpY2UobWF0Y2hJZHgsIDEpO1xuICAgICAgc2hhcmVkLnB1c2goeyBpZDogYHNfJHtpZHgrK31fJHtwfWAsIHByaW1lOiBwLCByZWdpb246ICdzaGFyZWQnIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBsZWZ0T25seS5wdXNoKHsgaWQ6IGBsXyR7aWR4Kyt9XyR7cH1gLCBwcmltZTogcCwgcmVnaW9uOiAnbGVmdCcgfSk7XG4gICAgfVxuICB9XG5cbiAgZm9yIChjb25zdCBwIG9mIGJQb29sKSB7XG4gICAgcmlnaHRPbmx5LnB1c2goeyBpZDogYHJfJHtpZHgrK31fJHtwfWAsIHByaW1lOiBwLCByZWdpb246ICdyaWdodCcgfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGEsXG4gICAgYixcbiAgICBsZWZ0T25seSxcbiAgICBzaGFyZWQsXG4gICAgcmlnaHRPbmx5LFxuICAgIGFsbFRva2VuczogWy4uLmxlZnRPbmx5LCAuLi5zaGFyZWQsIC4uLnJpZ2h0T25seV0sXG4gIH07XG59XG5cbmludGVyZmFjZSBQYWlyU3BlYyB7XG4gIG1vZGU6IFNoaWZ0TW9kZTtcbiAgYTogbnVtYmVyO1xuICBiOiBudW1iZXI7XG4gIHRpbWVMaW1pdDogbnVtYmVyO1xuICBmbGF2b3JUaXRsZTogc3RyaW5nO1xufVxuXG5jb25zdCBDVVJBVEVEX01JWEVEOiBQYWlyU3BlY1tdID0gW1xuICB7IG1vZGU6ICdsY20nLCBhOiA0LCBiOiA2LCB0aW1lTGltaXQ6IDQ1LCBmbGF2b3JUaXRsZTogJ0R1c2sgRm9nIFNpZ25hbCcgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMTIsIGI6IDE4LCB0aW1lTGltaXQ6IDQ1LCBmbGF2b3JUaXRsZTogJ0xhbnRlcm4gT2lsIENyYXRlcycgfSxcbiAgeyBtb2RlOiAnbGNtJywgYTogNiwgYjogOCwgdGltZUxpbWl0OiA0NSwgZmxhdm9yVGl0bGU6ICdIYXJib3IgQ2hhbm5lbCBTd2VlcCcgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMTgsIGI6IDI0LCB0aW1lTGltaXQ6IDQ1LCBmbGF2b3JUaXRsZTogJ1JvcGUgJiBCdW95IEtpdHMnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDksIGI6IDEyLCB0aW1lTGltaXQ6IDUwLCBmbGF2b3JUaXRsZTogJ0hpZ2ggVGlkZSBDcm9zc2luZycgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMjQsIGI6IDM2LCB0aW1lTGltaXQ6IDUwLCBmbGF2b3JUaXRsZTogJ1N0b3JtIFJhdGlvbiBCdW5kbGVzJyB9LFxuICB7IG1vZGU6ICdsY20nLCBhOiA4LCBiOiAxMCwgdGltZUxpbWl0OiA1MCwgZmxhdm9yVGl0bGU6ICdNaWRuaWdodCBGZXJyeSBHdWlkZScgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMzAsIGI6IDQ1LCB0aW1lTGltaXQ6IDU1LCBmbGF2b3JUaXRsZTogJ0ZsYXJlIFNpZ25hbCBQYWNrcycgfSxcbiAgeyBtb2RlOiAnbGNtJywgYTogMTIsIGI6IDE1LCB0aW1lTGltaXQ6IDU1LCBmbGF2b3JUaXRsZTogJ091dGVyIFJlZWYgQWxpZ25tZW50JyB9LFxuICB7IG1vZGU6ICdnY2YnLCBhOiAzNiwgYjogNDgsIHRpbWVMaW1pdDogNTUsIGZsYXZvclRpdGxlOiAnRGF3biBSZWxpZWYgU2hpcG1lbnQnIH0sXG5dO1xuXG5jb25zdCBDVVJBVEVEX0xDTTogUGFpclNwZWNbXSA9IFtcbiAgeyBtb2RlOiAnbGNtJywgYTogNCwgYjogNiwgdGltZUxpbWl0OiA0NSwgZmxhdm9yVGl0bGU6ICdEdXNrIEZvZyBTaWduYWwnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDYsIGI6IDgsIHRpbWVMaW1pdDogNDUsIGZsYXZvclRpdGxlOiAnSGFyYm9yIENoYW5uZWwgU3dlZXAnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDYsIGI6IDksIHRpbWVMaW1pdDogNDUsIGZsYXZvclRpdGxlOiAnU2hvYWwgTWFya2VyIFN5bmMnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDgsIGI6IDEyLCB0aW1lTGltaXQ6IDQ4LCBmbGF2b3JUaXRsZTogJ0JyZWFrd2F0ZXIgUHVsc2UnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDksIGI6IDEyLCB0aW1lTGltaXQ6IDUwLCBmbGF2b3JUaXRsZTogJ0hpZ2ggVGlkZSBDcm9zc2luZycgfSxcbiAgeyBtb2RlOiAnbGNtJywgYTogOCwgYjogMTAsIHRpbWVMaW1pdDogNTAsIGZsYXZvclRpdGxlOiAnTWlkbmlnaHQgRmVycnkgR3VpZGUnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDEwLCBiOiAxNSwgdGltZUxpbWl0OiA1MiwgZmxhdm9yVGl0bGU6ICdDYXBlIEZvZ2hvcm4gUmVsYXknIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDEyLCBiOiAxNiwgdGltZUxpbWl0OiA1NSwgZmxhdm9yVGl0bGU6ICdEZWVwd2F0ZXIgQ29udm95JyB9LFxuICB7IG1vZGU6ICdsY20nLCBhOiAxMiwgYjogMTUsIHRpbWVMaW1pdDogNTUsIGZsYXZvclRpdGxlOiAnT3V0ZXIgUmVlZiBBbGlnbm1lbnQnIH0sXG4gIHsgbW9kZTogJ2xjbScsIGE6IDE0LCBiOiAyMSwgdGltZUxpbWl0OiA1NSwgZmxhdm9yVGl0bGU6ICdGaXJzdCBMaWdodCBIYXJtb255JyB9LFxuXTtcblxuY29uc3QgQ1VSQVRFRF9HQ0Y6IFBhaXJTcGVjW10gPSBbXG4gIHsgbW9kZTogJ2djZicsIGE6IDEyLCBiOiAxOCwgdGltZUxpbWl0OiA0NSwgZmxhdm9yVGl0bGU6ICdMYW50ZXJuIE9pbCBDcmF0ZXMnIH0sXG4gIHsgbW9kZTogJ2djZicsIGE6IDE2LCBiOiAyNCwgdGltZUxpbWl0OiA0NSwgZmxhdm9yVGl0bGU6ICdCcmFzcyBMZW5zIENhc2VzJyB9LFxuICB7IG1vZGU6ICdnY2YnLCBhOiAxOCwgYjogMjQsIHRpbWVMaW1pdDogNDUsIGZsYXZvclRpdGxlOiAnUm9wZSAmIEJ1b3kgS2l0cycgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMjAsIGI6IDMwLCB0aW1lTGltaXQ6IDQ4LCBmbGF2b3JUaXRsZTogJ0hhcmJvciBCaXNjdWl0IFRpbnMnIH0sXG4gIHsgbW9kZTogJ2djZicsIGE6IDI0LCBiOiAzNiwgdGltZUxpbWl0OiA1MCwgZmxhdm9yVGl0bGU6ICdTdG9ybSBSYXRpb24gQnVuZGxlcycgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMjgsIGI6IDQyLCB0aW1lTGltaXQ6IDUwLCBmbGF2b3JUaXRsZTogJ0FuY2hvciBDaGFpbiBMaW5rcycgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMzAsIGI6IDQ1LCB0aW1lTGltaXQ6IDUyLCBmbGF2b3JUaXRsZTogJ0ZsYXJlIFNpZ25hbCBQYWNrcycgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogMzIsIGI6IDQ4LCB0aW1lTGltaXQ6IDU1LCBmbGF2b3JUaXRsZTogJ0NvbXBhc3MgUmVwYWlyIEtpdHMnIH0sXG4gIHsgbW9kZTogJ2djZicsIGE6IDM2LCBiOiA0OCwgdGltZUxpbWl0OiA1NSwgZmxhdm9yVGl0bGU6ICdEYXduIFJlbGllZiBTaGlwbWVudCcgfSxcbiAgeyBtb2RlOiAnZ2NmJywgYTogNDIsIGI6IDU2LCB0aW1lTGltaXQ6IDU1LCBmbGF2b3JUaXRsZTogJ0xpZ2h0aG91c2UgS2VlcGVyIENhcmdvJyB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZVNoaWZ0UHV6emxlKHNoaWZ0TnVtYmVyOiBudW1iZXIsIG1vZGVPcHRpb246IEdhbWVNb2RlT3B0aW9uKTogU2hpZnRQdXp6bGUge1xuICBjb25zdCBsaXN0ID1cbiAgICBtb2RlT3B0aW9uID09PSAnbGNtJ1xuICAgICAgPyBDVVJBVEVEX0xDTVxuICAgICAgOiBtb2RlT3B0aW9uID09PSAnZ2NmJ1xuICAgICAgICA/IENVUkFURURfR0NGXG4gICAgICAgIDogQ1VSQVRFRF9NSVhFRDtcblxuICBjb25zdCBpZHggPSAoc2hpZnROdW1iZXIgLSAxKSAlIGxpc3QubGVuZ3RoO1xuICBjb25zdCBzcGVjID0gbGlzdFtpZHhdO1xuICBjb25zdCBhbnN3ZXIgPSBzcGVjLm1vZGUgPT09ICdsY20nID8gbGNtKHNwZWMuYSwgc3BlYy5iKSA6IGdjZChzcGVjLmEsIHNwZWMuYik7XG4gIGNvbnN0IG1heERpYWwgPVxuICAgIHNwZWMubW9kZSA9PT0gJ2xjbSdcbiAgICAgID8gTWF0aC5tYXgoMzYsIE1hdGgubWluKDcyLCBNYXRoLmNlaWwoKGFuc3dlciAqIDEuNCkgLyA2KSAqIDYpKVxuICAgICAgOiBNYXRoLm1heCgyNCwgTWF0aC5taW4oNDgsIE1hdGgubWluKHNwZWMuYSwgc3BlYy5iKSkpO1xuXG4gIHJldHVybiB7XG4gICAgc2hpZnROdW1iZXIsXG4gICAgbW9kZTogc3BlYy5tb2RlLFxuICAgIGE6IHNwZWMuYSxcbiAgICBiOiBzcGVjLmIsXG4gICAgYW5zd2VyLFxuICAgIG1heERpYWwsXG4gICAgdGltZUxpbWl0OiBzcGVjLnRpbWVMaW1pdCxcbiAgICB2ZW5uOiBidWlsZFZlbm5EYXRhKHNwZWMuYSwgc3BlYy5iKSxcbiAgICBmbGF2b3JUaXRsZTogc3BlYy5mbGF2b3JUaXRsZSxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQXR0ZW1wdChwdXp6bGU6IFNoaWZ0UHV6emxlLCBkaWFsVmFsdWU6IG51bWJlcik6IEF0dGVtcHRSZXN1bHQge1xuICBjb25zdCB2ID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihkaWFsVmFsdWUpKTtcblxuICBpZiAocHV6emxlLm1vZGUgPT09ICdsY20nKSB7XG4gICAgY29uc3Qgd2VzdEFjdGl2ZSA9IHYgJSBwdXp6bGUuYSA9PT0gMDtcbiAgICBjb25zdCBlYXN0QWN0aXZlID0gdiAlIHB1enpsZS5iID09PSAwO1xuXG4gICAgaWYgKHYgPT09IHB1enpsZS5hbnN3ZXIpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGNvcnJlY3Q6IHRydWUsXG4gICAgICAgIHN0YXR1czogJ2hhcm1vbnknLFxuICAgICAgICBoZWFkbGluZTogJ0xJR0hUSE9VU0UgSEFSTU9OWSEnLFxuICAgICAgICBkZXRhaWw6IGBCb3RoIGJlYW1zIGxvY2sgaW4gcGhhc2UgYXQgJHt2fXMgXHUyMDE0IExDTSgke3B1enpsZS5hfSwgJHtwdXp6bGUuYn0pID0gJHt2fS5gLFxuICAgICAgICB3ZXN0QWN0aXZlOiB0cnVlLFxuICAgICAgICBlYXN0QWN0aXZlOiB0cnVlLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAod2VzdEFjdGl2ZSAmJiBlYXN0QWN0aXZlICYmIHYgPiBwdXp6bGUuYW5zd2VyKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgICAgc3RhdHVzOiAndG9vX2xhdGUnLFxuICAgICAgICBoZWFkbGluZTogJ1NZTkNFRCBUT08gTEFURScsXG4gICAgICAgIGRldGFpbDogYEJvdGggZmxhc2ggYXQgJHt2fXMsIGJ1dCB0aGV5IG1lZXQgZWFybGllciEgTXVsdGlwbHkgZWFjaCBWZW5uIHByaW1lIG9uY2UuYCxcbiAgICAgICAgd2VzdEFjdGl2ZTogdHJ1ZSxcbiAgICAgICAgZWFzdEFjdGl2ZTogdHJ1ZSxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgaWYgKHdlc3RBY3RpdmUgJiYgIWVhc3RBY3RpdmUpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgICAgICBzdGF0dXM6ICdwaGFzZV9taXNtYXRjaCcsXG4gICAgICAgIGhlYWRsaW5lOiAnQkVBTVMgT1VUIE9GIFBIQVNFJyxcbiAgICAgICAgZGV0YWlsOiBgQXQgJHt2fXMsIFdlc3QgKCR7cHV6emxlLmF9cykgZmxhc2hlcyBidXQgRWFzdCAoJHtwdXp6bGUuYn1zKSBpcyBkYXJrLmAsXG4gICAgICAgIHdlc3RBY3RpdmU6IHRydWUsXG4gICAgICAgIGVhc3RBY3RpdmU6IGZhbHNlLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAoIXdlc3RBY3RpdmUgJiYgZWFzdEFjdGl2ZSkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgY29ycmVjdDogZmFsc2UsXG4gICAgICAgIHN0YXR1czogJ3BoYXNlX21pc21hdGNoJyxcbiAgICAgICAgaGVhZGxpbmU6ICdCRUFNUyBPVVQgT0YgUEhBU0UnLFxuICAgICAgICBkZXRhaWw6IGBBdCAke3Z9cywgRWFzdCAoJHtwdXp6bGUuYn1zKSBmbGFzaGVzIGJ1dCBXZXN0ICgke3B1enpsZS5hfXMpIGlzIGRhcmsuYCxcbiAgICAgICAgd2VzdEFjdGl2ZTogZmFsc2UsXG4gICAgICAgIGVhc3RBY3RpdmU6IHRydWUsXG4gICAgICB9O1xuICAgIH1cblxuICAgIHJldHVybiB7XG4gICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgIHN0YXR1czogJ3BoYXNlX21pc21hdGNoJyxcbiAgICAgIGhlYWRsaW5lOiAnQk9USCBCRUFDT05TIERBUksnLFxuICAgICAgZGV0YWlsOiBgTmVpdGhlciAke3B1enpsZS5hfXMgbm9yICR7cHV6emxlLmJ9cyBkaXZpZGVzICR7dn1zLiBDaGVjayBhbGwgVmVubiBmYWN0b3JzIWAsXG4gICAgICB3ZXN0QWN0aXZlOiBmYWxzZSxcbiAgICAgIGVhc3RBY3RpdmU6IGZhbHNlLFxuICAgIH07XG4gIH1cblxuICAvLyBHQ0YgQ2FyZ28gUGFja2luZyBtb2RlXG4gIGNvbnN0IHdlc3RSZW0gPSBwdXp6bGUuYSAlIHY7XG4gIGNvbnN0IGVhc3RSZW0gPSBwdXp6bGUuYiAlIHY7XG5cbiAgaWYgKHYgPT09IHB1enpsZS5hbnN3ZXIpIHtcbiAgICBjb25zdCBraXRzQSA9IHB1enpsZS5hIC8gdjtcbiAgICBjb25zdCBraXRzQiA9IHB1enpsZS5iIC8gdjtcbiAgICByZXR1cm4ge1xuICAgICAgY29ycmVjdDogdHJ1ZSxcbiAgICAgIHN0YXR1czogJ3BhY2tlZCcsXG4gICAgICBoZWFkbGluZTogJ0NBUkdPIFBBQ0tFRCBDTEVBTkxZIScsXG4gICAgICBkZXRhaWw6IGAke2tpdHNBfSBXZXN0IGtpdHMgKyAke2tpdHNCfSBFYXN0IGtpdHMgb2YgJHt2fSBjcmF0ZXMgZWFjaCBcdTIwMTQgR0NGKCR7cHV6emxlLmF9LCAke3B1enpsZS5ifSkgPSAke3Z9LmAsXG4gICAgICB3ZXN0UmVtOiAwLFxuICAgICAgZWFzdFJlbTogMCxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHdlc3RSZW0gPT09IDAgJiYgZWFzdFJlbSA9PT0gMCAmJiB2IDwgcHV6emxlLmFuc3dlcikge1xuICAgIHJldHVybiB7XG4gICAgICBjb3JyZWN0OiBmYWxzZSxcbiAgICAgIHN0YXR1czogJ3Rvb19zbWFsbCcsXG4gICAgICBoZWFkbGluZTogJ0tJVFMgQ0FOIEJFIExBUkdFUiEnLFxuICAgICAgZGV0YWlsOiBgU2l6ZSAke3Z9IGxlYXZlcyAwIGxlZnRvdmVycywgYnV0IG11bHRpcGx5IEFMTCBzaGFyZWQgY2VudGVyIHByaW1lcyBmb3IgdGhlIEdSRUFURVNUIGtpdCBzaXplLmAsXG4gICAgICB3ZXN0UmVtOiAwLFxuICAgICAgZWFzdFJlbTogMCxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgcGFydHM6IHN0cmluZ1tdID0gW107XG4gIGlmICh3ZXN0UmVtID4gMCkgcGFydHMucHVzaChgV2VzdCBoYXMgJHt3ZXN0UmVtfSBsZWZ0b3ZlcmApO1xuICBpZiAoZWFzdFJlbSA+IDApIHBhcnRzLnB1c2goYEVhc3QgaGFzICR7ZWFzdFJlbX0gbGVmdG92ZXJgKTtcblxuICByZXR1cm4ge1xuICAgIGNvcnJlY3Q6IGZhbHNlLFxuICAgIHN0YXR1czogJ2xlZnRvdmVycycsXG4gICAgaGVhZGxpbmU6ICdIQUxGLUVNUFRZIENSQVRFUyEnLFxuICAgIGRldGFpbDogYEtpdCBzaXplICR7dn0gZG9lc24ndCBkaXZpZGUgZXZlbmx5OiAke3BhcnRzLmpvaW4oJyBhbmQgJyl9LmAsXG4gICAgd2VzdFJlbSxcbiAgICBlYXN0UmVtLFxuICB9O1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgQXR0ZW1wdFJlc3VsdCwgU2hpZnRQdXp6bGUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmludGVyZmFjZSBXYXRlclNwYXJrbGUge1xuICB4RnJhYzogbnVtYmVyO1xuICB5RnJhYzogbnVtYmVyO1xuICBwaGFzZTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0Jhbm5lciB7XG4gIHRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIENvYXN0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgd2VzdFRvd2VyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGVhc3RUb3dlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjYXJnb1NoaXAhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgcHJpdmF0ZSB3YXRlckZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJlYW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd29ybGRIdWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGFybW9ueUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIHdlc3RMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGVhc3RMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNyYXRlU3ByaXRlczogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlW10gPSBbXTtcbiAgcHJpdmF0ZSBmbG9hdGluZ0Jhbm5lcnM6IEZsb2F0aW5nQmFubmVyW10gPSBbXTtcblxuICBwcml2YXRlIHNwYXJrbGVzOiBXYXRlclNwYXJrbGVbXSA9IFtdO1xuXG4gIC8vIEJhY2tncm91bmQgY292ZXIgdHJhbnNmb3JtIHN0YXRlXG4gIHByaXZhdGUgYmdYID0gMDtcbiAgcHJpdmF0ZSBiZ1kgPSAwO1xuICBwcml2YXRlIGJnVyA9IDEyODA7XG4gIHByaXZhdGUgYmdIID0gNzIwO1xuXG4gIC8vIFdvcmxkIGFuY2hvciBwb3NpdGlvbnMgaW4gc2NyZWVuIHBpeGVsc1xuICBwcml2YXRlIHdlc3RQb3MgPSB7IHg6IDIyMCwgeTogMTQwIH07XG4gIHByaXZhdGUgZWFzdFBvcyA9IHsgeDogMTA2MCwgeTogMTQwIH07XG4gIHByaXZhdGUgY2hhbm5lbENlbnRlciA9IHsgeDogNjQwLCB5OiAyMzAgfTtcblxuICAvLyBTaW11bGF0aW9uIHN0YXRlIChzaW5nbGUgc291cmNlIG9mIHRydXRoIGxpdmVzIGluIFR3aW5CZWFjb25HYW1lKVxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHB1enpsZTogU2hpZnRQdXp6bGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkaWFsVmFsdWUgPSAxO1xuICBwcml2YXRlIGlzVGl0bGUgPSB0cnVlO1xuICBwcml2YXRlIGdldFBhdXNlZEZuOiAoKSA9PiBib29sZWFuID0gKCkgPT4gZmFsc2U7XG5cbiAgLy8gQmVhbSAmIGZlZWRiYWNrIGFuaW1hdGlvbiBzdGF0ZVxuICBwcml2YXRlIHdlc3RBbmdsZSA9IDAuNjU7XG4gIHByaXZhdGUgZWFzdEFuZ2xlID0gTWF0aC5QSSAtIDAuNjU7XG4gIHByaXZhdGUgZnggPSB7XG4gICAgaGFybW9ueVRpbWVyOiAwLFxuICAgIG1pc21hdGNoVGltZXI6IDAsXG4gICAgbWlzbWF0Y2hXZXN0QWN0aXZlOiBmYWxzZSxcbiAgICBtaXNtYXRjaEVhc3RBY3RpdmU6IGZhbHNlLFxuICAgIGNyYXRlU3VjY2Vzc1RpbWVyOiAwLFxuICB9O1xuICBwcml2YXRlIHNoaXBQcm9ncmVzcyA9IDA7XG4gIHByaXZhdGUgbGFzdFB1bHNlU2Vjb25kID0gLTE7XG5cbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG9uQmVhY29uUHVsc2VDYWxsYmFjazogKChpc0Vhc3Q6IGJvb2xlYW4pID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdDb2FzdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRDYWxsYmFja3MoXG4gICAgb25SZWFkeTogKCkgPT4gdm9pZCxcbiAgICBvbkJlYWNvblB1bHNlPzogKGlzRWFzdDogYm9vbGVhbikgPT4gdm9pZCxcbiAgICBnZXRQYXVzZWQ/OiAoKSA9PiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gICAgdGhpcy5vbkJlYWNvblB1bHNlQ2FsbGJhY2sgPSBvbkJlYWNvblB1bHNlID8/IG51bGw7XG4gICAgaWYgKGdldFBhdXNlZCkgdGhpcy5nZXRQYXVzZWRGbiA9IGdldFBhdXNlZDtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgndHdpbGlnaHRfY29hc3QnLCAnYXNzZXRzL2JhY2tncm91bmRzL3R3aWxpZ2h0X2NvYXN0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGlnaHRob3VzZV93ZXN0JywgJ2Fzc2V0cy9zcHJpdGVzL2xpZ2h0aG91c2Vfd2VzdC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xpZ2h0aG91c2VfZWFzdCcsICdhc3NldHMvc3ByaXRlcy9saWdodGhvdXNlX2Vhc3QucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdXBwbHlfY3JhdGUnLCAnYXNzZXRzL3Nwcml0ZXMvc3VwcGx5X2NyYXRlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2FyZ29fc2hpcCcsICdhc3NldHMvc3ByaXRlcy9jYXJnb19zaGlwLnBuZycpO1xuICB9XG5cbiAgcHVibGljIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuZnggPSB7XG4gICAgICBoYXJtb255VGltZXI6IDAsXG4gICAgICBtaXNtYXRjaFRpbWVyOiAwLFxuICAgICAgbWlzbWF0Y2hXZXN0QWN0aXZlOiBmYWxzZSxcbiAgICAgIG1pc21hdGNoRWFzdEFjdGl2ZTogZmFsc2UsXG4gICAgICBjcmF0ZVN1Y2Nlc3NUaW1lcjogMCxcbiAgICB9O1xuICAgIHRoaXMuc2hpcFByb2dyZXNzID0gMDtcbiAgICB0aGlzLmxhc3RQdWxzZVNlY29uZCA9IC0xO1xuICAgIHRoaXMuZmxvYXRpbmdCYW5uZXJzID0gW107XG4gICAgdGhpcy5jcmF0ZVNwcml0ZXMgPSBbXTtcblxuICAgIC8vIFNlZWQgdHdpbGlnaHQgd2F0ZXIgc2hpbW1lciBtb3Rlc1xuICAgIHRoaXMuc3BhcmtsZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM2OyBpKyspIHtcbiAgICAgIHRoaXMuc3BhcmtsZXMucHVzaCh7XG4gICAgICAgIHhGcmFjOiAwLjE0ICsgKChpICogMzcpICUgNzIpIC8gMTAwLFxuICAgICAgICB5RnJhYzogMC4wOCArICgoaSAqIDUzKSAlIDUyKSAvIDEwMCxcbiAgICAgICAgcGhhc2U6IGkgKiAwLjcxLFxuICAgICAgICBzcGVlZDogMC45ICsgKGkgJSA1KSAqIDAuMjUsXG4gICAgICAgIHNpemU6IDEuNSArIChpICUgMykgKiAxLjEsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndHdpbGlnaHRfY29hc3QnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMud2F0ZXJGeEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICB0aGlzLmNhcmdvU2hpcCA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoNjQwLCAyNjAsICdjYXJnb19zaGlwJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNSlcbiAgICAgIC5zZXRBbHBoYSgwLjk1KTtcblxuICAgIHRoaXMuYmVhbUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5iZWFtR2Z4LnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuXG4gICAgdGhpcy53ZXN0VG93ZXIgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDIyMCwgMTQwLCAnbGlnaHRob3VzZV93ZXN0JylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMuZWFzdFRvd2VyID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgxMDYwLCAxNDAsICdsaWdodGhvdXNlX2Vhc3QnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICB0aGlzLndvcmxkSHVkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG4gICAgdGhpcy5oYXJtb255R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxOCk7XG4gICAgdGhpcy5oYXJtb255R2Z4LnNldEJsZW5kTW9kZShQaGFzZXIuQmxlbmRNb2Rlcy5BREQpO1xuXG4gICAgY29uc3QgYmFkZ2VTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2VNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNmZmY0ZDYnLFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzBlMTkyYmNjJyxcbiAgICAgIHBhZGRpbmc6IHsgbGVmdDogOSwgcmlnaHQ6IDksIHRvcDogNCwgYm90dG9tOiA0IH0sXG4gICAgICBzdHJva2U6ICcjMDkxMTFmJyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogMixcbiAgICB9O1xuXG4gICAgdGhpcy53ZXN0TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMjIwLCAyMTAsICdXRVNUIFx1MDBCNyA0cycsIGJhZGdlU3R5bGUpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgIC5zZXREZXB0aCgxNik7XG4gICAgdGhpcy5lYXN0TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMTA2MCwgMjEwLCAnRUFTVCBcdTAwQjcgNnMnLCBiYWRnZVN0eWxlKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDApXG4gICAgICAuc2V0RGVwdGgoMTYpO1xuXG4gICAgdGhpcy5sYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgY29uc3Qgb25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgb25SZXNpemUpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICAgIHRoaXMuY2xlYXJDcmF0ZVNwcml0ZXMoKTtcbiAgICB9KTtcblxuICAgIGlmICh0aGlzLm9uUmVhZHlDYWxsYmFjaykge1xuICAgICAgdGhpcy5vblJlYWR5Q2FsbGJhY2soKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0VGl0bGVNb2RlKGlzVGl0bGU6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzVGl0bGUgPSBpc1RpdGxlO1xuICAgIGlmICh0aGlzLndlc3RMYWJlbCAmJiB0aGlzLmVhc3RMYWJlbCkge1xuICAgICAgdGhpcy53ZXN0TGFiZWwuc2V0VmlzaWJsZSghaXNUaXRsZSk7XG4gICAgICB0aGlzLmVhc3RMYWJlbC5zZXRWaXNpYmxlKCFpc1RpdGxlKTtcbiAgICB9XG4gICAgaWYgKGlzVGl0bGUpIHtcbiAgICAgIHRoaXMuY2xlYXJDcmF0ZVNwcml0ZXMoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UHV6emxlKHB1enpsZTogU2hpZnRQdXp6bGUsIGRpYWxWYWx1ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wdXp6bGUgPSBwdXp6bGU7XG4gICAgdGhpcy5kaWFsVmFsdWUgPSBkaWFsVmFsdWU7XG4gICAgdGhpcy5meC5oYXJtb255VGltZXIgPSAwO1xuICAgIHRoaXMuZngubWlzbWF0Y2hUaW1lciA9IDA7XG4gICAgdGhpcy5meC5jcmF0ZVN1Y2Nlc3NUaW1lciA9IDA7XG4gICAgdGhpcy5sYXN0UHVsc2VTZWNvbmQgPSAtMTtcblxuICAgIGlmICh0aGlzLndlc3RMYWJlbCAmJiB0aGlzLmVhc3RMYWJlbCkge1xuICAgICAgdGhpcy53ZXN0TGFiZWwuc2V0VmlzaWJsZSghdGhpcy5pc1RpdGxlKTtcbiAgICAgIHRoaXMuZWFzdExhYmVsLnNldFZpc2libGUoIXRoaXMuaXNUaXRsZSk7XG4gICAgICBpZiAocHV6emxlLm1vZGUgPT09ICdsY20nKSB7XG4gICAgICAgIHRoaXMud2VzdExhYmVsLnNldFRleHQoYFdFU1QgXHUwMEI3IGV2ZXJ5ICR7cHV6emxlLmF9c2ApO1xuICAgICAgICB0aGlzLmVhc3RMYWJlbC5zZXRUZXh0KGBFQVNUIFx1MDBCNyBldmVyeSAke3B1enpsZS5ifXNgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMud2VzdExhYmVsLnNldFRleHQoYFdFU1QgXHUwMEI3ICR7cHV6emxlLmF9IGNyYXRlc2ApO1xuICAgICAgICB0aGlzLmVhc3RMYWJlbC5zZXRUZXh0KGBFQVNUIFx1MDBCNyAke3B1enpsZS5ifSBjcmF0ZXNgKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlYnVpbGRDcmF0ZVZpc3VhbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXREaWFsVmFsdWUodmFsdWU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZGlhbFZhbHVlID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcih2YWx1ZSkpO1xuICAgIGlmICh0aGlzLnB1enpsZT8ubW9kZSA9PT0gJ2djZicpIHtcbiAgICAgIHRoaXMucmVidWlsZENyYXRlVmlzdWFscygpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRmVlZGJhY2socmVzdWx0OiBBdHRlbXB0UmVzdWx0LCBib251c0Ftb3VudCA9IDApOiB2b2lkIHtcbiAgICBpZiAocmVzdWx0LmNvcnJlY3QpIHtcbiAgICAgIGlmICh0aGlzLnB1enpsZT8ubW9kZSA9PT0gJ2xjbScpIHtcbiAgICAgICAgdGhpcy5meC5oYXJtb255VGltZXIgPSAxLjY1O1xuICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdCYW5uZXIoXG4gICAgICAgICAgdGhpcy5jaGFubmVsQ2VudGVyLngsXG4gICAgICAgICAgdGhpcy5jaGFubmVsQ2VudGVyLnkgLSAxNixcbiAgICAgICAgICBgSEFSTU9OWSEgKyQke2JvbnVzQW1vdW50fWAsXG4gICAgICAgICAgJyNmZmUwODInLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5meC5jcmF0ZVN1Y2Nlc3NUaW1lciA9IDEuNTtcbiAgICAgICAgdGhpcy5meC5oYXJtb255VGltZXIgPSAxLjE7XG4gICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ0Jhbm5lcihcbiAgICAgICAgICB0aGlzLmNoYW5uZWxDZW50ZXIueCxcbiAgICAgICAgICB0aGlzLmNoYW5uZWxDZW50ZXIueSAtIDE2LFxuICAgICAgICAgIGBQQUNLRUQhICskJHtib251c0Ftb3VudH1gLFxuICAgICAgICAgICcjN2VmMmQ0JyxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5meC5taXNtYXRjaFRpbWVyID0gMS4xO1xuICAgICAgdGhpcy5meC5taXNtYXRjaFdlc3RBY3RpdmUgPSBCb29sZWFuKHJlc3VsdC53ZXN0QWN0aXZlKTtcbiAgICAgIHRoaXMuZngubWlzbWF0Y2hFYXN0QWN0aXZlID0gQm9vbGVhbihyZXN1bHQuZWFzdEFjdGl2ZSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0KTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ0Jhbm5lcihcbiAgICAgICAgdGhpcy5jaGFubmVsQ2VudGVyLngsXG4gICAgICAgIHRoaXMuY2hhbm5lbENlbnRlci55IC0gMTAsXG4gICAgICAgIHJlc3VsdC5oZWFkbGluZSxcbiAgICAgICAgJyNmZjllN2QnLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduRmxvYXRpbmdCYW5uZXIoeDogbnVtYmVyLCB5OiBudW1iZXIsIGxhYmVsOiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGV4aXN0aW5nIG9mIHRoaXMuZmxvYXRpbmdCYW5uZXJzKSB7XG4gICAgICBleGlzdGluZy50ZXh0LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5mbG9hdGluZ0Jhbm5lcnMgPSBbXTtcblxuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGVjdHJhbFwiLCBzZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjhweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA3MTAxZicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDI0KTtcblxuICAgIHRoaXMuZmxvYXRpbmdCYW5uZXJzLnB1c2goe1xuICAgICAgdGV4dDogdHh0LFxuICAgICAgdnk6IC0zMixcbiAgICAgIGxpZmU6IDEuMzUsXG4gICAgICBtYXhMaWZlOiAxLjM1LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckNyYXRlU3ByaXRlcygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHNwIG9mIHRoaXMuY3JhdGVTcHJpdGVzKSB7XG4gICAgICBzcC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuY3JhdGVTcHJpdGVzID0gW107XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRDcmF0ZVZpc3VhbHMoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhckNyYXRlU3ByaXRlcygpO1xuICAgIGlmICghdGhpcy5wdXp6bGUgfHwgdGhpcy5wdXp6bGUubW9kZSAhPT0gJ2djZicgfHwgdGhpcy5pc1RpdGxlKSByZXR1cm47XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgY29tcGFjdCA9IGggPCA0ODAgfHwgdyA8IDc2MDtcblxuICAgIC8vIFBsYWNlIGRlY29yYXRpdmUgY3JhdGUgc3RhY2tzIGNsZWFubHkgYmVzaWRlIHRoZSB0d28gd29vZGVuIHBpZXJzLCBjbGVhciBvZiB0b3dlciBsYWJlbHNcbiAgICBjb25zdCBjcmF0ZVNjYWxlID0gY29tcGFjdCA/IDAuMDg1IDogMC4xMTU7XG4gICAgY29uc3QgbGVmdEJhc2VYID0gdGhpcy53ZXN0UG9zLnggKyAoY29tcGFjdCA/IDExNiA6IDE4NSk7XG4gICAgY29uc3QgbGVmdEJhc2VZID0gdGhpcy53ZXN0UG9zLnkgKyAoY29tcGFjdCA/IDY0IDogMTEyKTtcbiAgICBjb25zdCByaWdodEJhc2VYID0gdGhpcy5lYXN0UG9zLnggLSAoY29tcGFjdCA/IDExNiA6IDE4NSk7XG4gICAgY29uc3QgcmlnaHRCYXNlWSA9IHRoaXMuZWFzdFBvcy55ICsgKGNvbXBhY3QgPyA2NCA6IDExMik7XG5cbiAgICBjb25zdCBkcmF3Q2x1c3RlciA9IChjb3VudDogbnVtYmVyLCBiYXNlWDogbnVtYmVyLCBiYXNlWTogbnVtYmVyLCBkaXI6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3Qgc2hvd24gPSBNYXRoLm1pbihjb3VudCwgMTgpO1xuICAgICAgY29uc3QgY29scyA9IDY7XG4gICAgICBjb25zdCBzdGVwID0gY29tcGFjdCA/IDIzIDogMzI7XG4gICAgICBjb25zdCByZW0gPSBjb3VudCAlIE1hdGgubWF4KDEsIHRoaXMuZGlhbFZhbHVlKTtcbiAgICAgIGNvbnN0IGZ1bGxDb3VudCA9IGNvdW50IC0gcmVtO1xuICAgICAgY29uc3Qgc2hvd25GdWxsID0gTWF0aC5yb3VuZCgoZnVsbENvdW50IC8gY291bnQpICogc2hvd24pO1xuXG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHNob3duOyBpKyspIHtcbiAgICAgICAgY29uc3QgY29sID0gaSAlIGNvbHM7XG4gICAgICAgIGNvbnN0IHJvdyA9IE1hdGguZmxvb3IoaSAvIGNvbHMpO1xuICAgICAgICBjb25zdCBjeCA9IGJhc2VYICsgZGlyICogKGNvbCAtIDIuNSkgKiBzdGVwO1xuICAgICAgICBjb25zdCBjeSA9IGJhc2VZICsgcm93ICogc3RlcDtcbiAgICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZFxuICAgICAgICAgIC5pbWFnZShjeCwgY3ksICdzdXBwbHlfY3JhdGUnKVxuICAgICAgICAgIC5zZXRTY2FsZShjcmF0ZVNjYWxlKVxuICAgICAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICAgICAgaWYgKHJlbSA+IDAgJiYgaSA+PSBzaG93bkZ1bGwpIHtcbiAgICAgICAgICBzcC5zZXRUaW50KDB4ZmY3YjY2KTtcbiAgICAgICAgfSBlbHNlIGlmIChyZW0gPT09IDAgJiYgdGhpcy5kaWFsVmFsdWUgPT09IHRoaXMucHV6emxlPy5hbnN3ZXIpIHtcbiAgICAgICAgICBzcC5zZXRUaW50KDB4ZmZlOWEzKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmNyYXRlU3ByaXRlcy5wdXNoKHNwKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgZHJhd0NsdXN0ZXIodGhpcy5wdXp6bGUuYSwgbGVmdEJhc2VYLCBsZWZ0QmFzZVksIDEpO1xuICAgIGRyYXdDbHVzdGVyKHRoaXMucHV6emxlLmIsIHJpZ2h0QmFzZVgsIHJpZ2h0QmFzZVksIC0xKTtcbiAgfVxuXG4gIHByaXZhdGUgYmdUb1NjcmVlbih1OiBudW1iZXIsIHY6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuYmdYIC0gdGhpcy5iZ1cgLyAyICsgdSAqIHRoaXMuYmdXLFxuICAgICAgeTogdGhpcy5iZ1kgLSB0aGlzLmJnSCAvIDIgKyB2ICogdGhpcy5iZ0gsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBsYXlvdXQod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmdJbWFnZSkgcmV0dXJuO1xuXG4gICAgY29uc3QgdGV4VyA9IDIwNDg7XG4gICAgY29uc3QgdGV4SCA9IDEwMjQ7XG4gICAgY29uc3Qgc2NhbGUgPSBNYXRoLm1heCh3aWR0aCAvIHRleFcsIGhlaWdodCAvIHRleEgpO1xuICAgIHRoaXMuYmdXID0gdGV4VyAqIHNjYWxlO1xuICAgIHRoaXMuYmdIID0gdGV4SCAqIHNjYWxlO1xuICAgIHRoaXMuYmdYID0gd2lkdGggKiAwLjU7XG4gICAgLy8gU2hpZnQgYmFja2dyb3VuZCBzbGlnaHRseSB1cHdhcmQgc28gdGhlIHR3byBjb2FzdGFsIHRlcnJhY2VzIHNpdCBuaWNlbHkgaW4gdGhlIHVwcGVyIHN0YWdlXG4gICAgY29uc3QgZXh0cmFIID0gTWF0aC5tYXgoMCwgdGhpcy5iZ0ggLSBoZWlnaHQpO1xuICAgIHRoaXMuYmdZID0gaGVpZ2h0ICogMC41ICsgTWF0aC5taW4oZXh0cmFIICogMC4zNSwgaGVpZ2h0ICogMC4wOCk7XG5cbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odGhpcy5iZ1gsIHRoaXMuYmdZKS5zZXREaXNwbGF5U2l6ZSh0aGlzLmJnVywgdGhpcy5iZ0gpO1xuXG4gICAgLy8gQW5jaG9yIGxpZ2h0aG91c2VzIHRvIHRoZSBsZWZ0IGFuZCByaWdodCBjaXJjdWxhciBzdG9uZSB0ZXJyYWNlc1xuICAgIGNvbnN0IGxlZnRBbmNob3IgPSB0aGlzLmJnVG9TY3JlZW4oMC4xNjUsIDAuMTg1KTtcbiAgICBjb25zdCByaWdodEFuY2hvciA9IHRoaXMuYmdUb1NjcmVlbigwLjg0NSwgMC4xODUpO1xuXG4gICAgY29uc3Qgc2FmZVRvcCA9IE1hdGgubWF4KDc2LCBoZWlnaHQgKiAwLjE2KTtcbiAgICBjb25zdCBzYWZlU2lkZSA9IE1hdGgubWF4KDcyLCB3aWR0aCAqIDAuMTEpO1xuXG4gICAgdGhpcy53ZXN0UG9zID0ge1xuICAgICAgeDogUGhhc2VyLk1hdGguQ2xhbXAobGVmdEFuY2hvci54LCBzYWZlU2lkZSwgd2lkdGggKiAwLjMpLFxuICAgICAgeTogUGhhc2VyLk1hdGguQ2xhbXAobGVmdEFuY2hvci55LCBzYWZlVG9wLCBoZWlnaHQgKiAwLjM0KSxcbiAgICB9O1xuICAgIHRoaXMuZWFzdFBvcyA9IHtcbiAgICAgIHg6IFBoYXNlci5NYXRoLkNsYW1wKHJpZ2h0QW5jaG9yLngsIHdpZHRoICogMC43LCB3aWR0aCAtIHNhZmVTaWRlKSxcbiAgICAgIHk6IFBoYXNlci5NYXRoLkNsYW1wKHJpZ2h0QW5jaG9yLnksIHNhZmVUb3AsIGhlaWdodCAqIDAuMzQpLFxuICAgIH07XG4gICAgdGhpcy5jaGFubmVsQ2VudGVyID0ge1xuICAgICAgeDogd2lkdGggKiAwLjUsXG4gICAgICB5OiBNYXRoLm1pbihoZWlnaHQgKiAwLjM0LCBNYXRoLm1heCh0aGlzLndlc3RQb3MueSArIDUyLCBoZWlnaHQgKiAwLjI4KSksXG4gICAgfTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSBoZWlnaHQgPCA0ODAgfHwgd2lkdGggPCA3NjA7XG4gICAgY29uc3QgdG93ZXJEaXNwbGF5ID0gY29tcGFjdCA/IE1hdGgubWluKDgyLCB3aWR0aCAqIDAuMTEpIDogTWF0aC5taW4oMTE4LCB3aWR0aCAqIDAuMTA1KTtcbiAgICB0aGlzLndlc3RUb3dlci5zZXRQb3NpdGlvbih0aGlzLndlc3RQb3MueCwgdGhpcy53ZXN0UG9zLnkpLnNldERpc3BsYXlTaXplKHRvd2VyRGlzcGxheSwgdG93ZXJEaXNwbGF5KTtcbiAgICB0aGlzLmVhc3RUb3dlci5zZXRQb3NpdGlvbih0aGlzLmVhc3RQb3MueCwgdGhpcy5lYXN0UG9zLnkpLnNldERpc3BsYXlTaXplKHRvd2VyRGlzcGxheSwgdG93ZXJEaXNwbGF5KTtcblxuICAgIGNvbnN0IHNoaXBEaXNwbGF5ID0gY29tcGFjdCA/IDcyIDogMTA4O1xuICAgIHRoaXMuY2FyZ29TaGlwXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5jaGFubmVsQ2VudGVyLngsIHRoaXMuY2hhbm5lbENlbnRlci55ICsgKGNvbXBhY3QgPyAxOCA6IDM0KSlcbiAgICAgIC5zZXREaXNwbGF5U2l6ZShzaGlwRGlzcGxheSwgc2hpcERpc3BsYXkgKiAwLjU0KTtcblxuICAgIGNvbnN0IGxhYmVsT2Zmc2V0ID0gdG93ZXJEaXNwbGF5ICogMC41NiArIDY7XG4gICAgY29uc3QgZm9udFNpemUgPSBjb21wYWN0ID8gJzEycHgnIDogJzE1cHgnO1xuICAgIHRoaXMud2VzdExhYmVsXG4gICAgICAuc2V0Rm9udFNpemUoZm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy53ZXN0UG9zLngsIHRoaXMud2VzdFBvcy55ICsgbGFiZWxPZmZzZXQpO1xuICAgIHRoaXMuZWFzdExhYmVsXG4gICAgICAuc2V0Rm9udFNpemUoZm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5lYXN0UG9zLngsIHRoaXMuZWFzdFBvcy55ICsgbGFiZWxPZmZzZXQpO1xuXG4gICAgdGhpcy5yZWJ1aWxkQ3JhdGVWaXN1YWxzKCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVEdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgZHQpKTtcbiAgICBjb25zdCBwYXVzZWQgPSB0aGlzLmdldFBhdXNlZEZuKCk7XG4gICAgaWYgKCFwYXVzZWQpIHtcbiAgICAgIHRoaXMuZWxhcHNlZCArPSBzYWZlRHQ7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZnguaGFybW9ueVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5meC5oYXJtb255VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZ4Lmhhcm1vbnlUaW1lciAtIHNhZmVEdCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmZ4Lm1pc21hdGNoVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmZ4Lm1pc21hdGNoVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZ4Lm1pc21hdGNoVGltZXIgLSBzYWZlRHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5meC5jcmF0ZVN1Y2Nlc3NUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuZnguY3JhdGVTdWNjZXNzVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmZ4LmNyYXRlU3VjY2Vzc1RpbWVyIC0gc2FmZUR0KTtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZmxvYXRpbmcgYmFubmVyc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmZsb2F0aW5nQmFubmVycy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuZmxvYXRpbmdCYW5uZXJzW2ldO1xuICAgICAgYi5saWZlIC09IHNhZmVEdDtcbiAgICAgIGIudGV4dC55ICs9IGIudnkgKiBzYWZlRHQ7XG4gICAgICBiLnRleHQuc2V0QWxwaGEoUGhhc2VyLk1hdGguQ2xhbXAoYi5saWZlIC8gKGIubWF4TGlmZSAqIDAuNDUpLCAwLCAxKSk7XG4gICAgICBpZiAoYi5saWZlIDw9IDApIHtcbiAgICAgICAgYi50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5mbG9hdGluZ0Jhbm5lcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEdlbnRsZSBib2F0IGRyaWZ0XG4gICAgdGhpcy5zaGlwUHJvZ3Jlc3MgKz0gc2FmZUR0ICogKHRoaXMuZnguaGFybW9ueVRpbWVyID4gMCA/IDEuOCA6IDAuMzUpO1xuICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAxLjkpICogMy41O1xuICAgIGNvbnN0IHN3YXlYID0gTWF0aC5zaW4odGhpcy5zaGlwUHJvZ3Jlc3MgKiAwLjYpICogMjg7XG4gICAgY29uc3QgaXNHY2YgPSB0aGlzLnB1enpsZT8ubW9kZSA9PT0gJ2djZic7XG4gICAgaWYgKHRoaXMuY2FyZ29TaGlwKSB7XG4gICAgICB0aGlzLmNhcmdvU2hpcC5zZXRWaXNpYmxlKGlzR2NmIHx8IHRoaXMuaXNUaXRsZSB8fCB0aGlzLmZ4Lmhhcm1vbnlUaW1lciA+IDApO1xuICAgICAgdGhpcy5jYXJnb1NoaXAuc2V0UG9zaXRpb24oXG4gICAgICAgIHRoaXMuY2hhbm5lbENlbnRlci54ICsgc3dheVgsXG4gICAgICAgIHRoaXMuY2hhbm5lbENlbnRlci55ICsgKHRoaXMuc2NhbGUuaGVpZ2h0IDwgNDgwID8gMTggOiAzNCkgKyBib2JZLFxuICAgICAgKTtcbiAgICAgIHRoaXMuY2FyZ29TaGlwLnNldFJvdGF0aW9uKE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuMykgKiAwLjA1KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdXYXRlckZ4KCk7XG4gICAgdGhpcy5kcmF3QmVhbXMoKTtcbiAgICB0aGlzLmRyYXdXb3JsZFRpbWVsaW5lT3JLaXRzKCk7XG4gICAgdGhpcy5kcmF3SGFybW9ueUVmZmVjdHMoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhdGVyRngoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMud2F0ZXJGeEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyBTdWJ0bGUgdHdpbGlnaHQgd2F0ZXIgc2hpbW1lciBsaW5lc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnNwYXJrbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IDAuMDggKyAwLjE2ICogKDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIHMuc3BlZWQgKyBzLnBoYXNlKSk7XG4gICAgICBjb25zdCB4ID0gcy54RnJhYyAqIHcgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjcgKyBzLnBoYXNlKSAqIDg7XG4gICAgICBjb25zdCB5ID0gcy55RnJhYyAqIGg7XG4gICAgICBnLmZpbGxTdHlsZSgweGQ5ZThmZiwgYWxwaGEpO1xuICAgICAgZy5maWxsRWxsaXBzZSh4LCB5LCBzLnNpemUgKiA3LCBzLnNpemUgKiAxLjQpO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBib2F0IHdha2UgcmluZ1xuICAgIGlmICh0aGlzLmNhcmdvU2hpcD8udmlzaWJsZSkge1xuICAgICAgY29uc3Qgd2FrZVB1bHNlID0gKHRoaXMuZWxhcHNlZCAqIDAuNikgJSAxO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweDk5YzlmZiwgKDEgLSB3YWtlUHVsc2UpICogMC4yNSk7XG4gICAgICBnLnN0cm9rZUVsbGlwc2UoXG4gICAgICAgIHRoaXMuY2FyZ29TaGlwLngsXG4gICAgICAgIHRoaXMuY2FyZ29TaGlwLnkgKyA0LFxuICAgICAgICA1NiArIHdha2VQdWxzZSAqIDQ4LFxuICAgICAgICAyNCArIHdha2VQdWxzZSAqIDIyLFxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCZWFtQ29uZShcbiAgICBnOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3MsXG4gICAgb3g6IG51bWJlcixcbiAgICBveTogbnVtYmVyLFxuICAgIGFuZ2xlOiBudW1iZXIsXG4gICAgbGVuZ3RoOiBudW1iZXIsXG4gICAgaGFsZlNwcmVhZDogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgaW50ZW5zaXR5OiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGlmIChpbnRlbnNpdHkgPD0gMC4wMSkgcmV0dXJuO1xuXG4gICAgLy8gT3V0ZXIgc29mdCB2b2x1bWV0cmljIGdsb3dcbiAgICBnLmZpbGxTdHlsZShjb2xvciwgMC4wOCAqIGludGVuc2l0eSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhveCwgb3kpO1xuICAgIGcubGluZVRvKG94ICsgTWF0aC5jb3MoYW5nbGUgLSBoYWxmU3ByZWFkICogMS40NSkgKiBsZW5ndGgsIG95ICsgTWF0aC5zaW4oYW5nbGUgLSBoYWxmU3ByZWFkICogMS40NSkgKiBsZW5ndGgpO1xuICAgIGcubGluZVRvKG94ICsgTWF0aC5jb3MoYW5nbGUgKyBoYWxmU3ByZWFkICogMS40NSkgKiBsZW5ndGgsIG95ICsgTWF0aC5zaW4oYW5nbGUgKyBoYWxmU3ByZWFkICogMS40NSkgKiBsZW5ndGgpO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuXG4gICAgLy8gTWlkIGNvcmUgYmVhbVxuICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAwLjE1ICogaW50ZW5zaXR5KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKG94LCBveSk7XG4gICAgZy5saW5lVG8ob3ggKyBNYXRoLmNvcyhhbmdsZSAtIGhhbGZTcHJlYWQgKiAwLjg1KSAqIGxlbmd0aCAqIDAuOTYsIG95ICsgTWF0aC5zaW4oYW5nbGUgLSBoYWxmU3ByZWFkICogMC44NSkgKiBsZW5ndGggKiAwLjk2KTtcbiAgICBnLmxpbmVUbyhveCArIE1hdGguY29zKGFuZ2xlICsgaGFsZlNwcmVhZCAqIDAuODUpICogbGVuZ3RoICogMC45Niwgb3kgKyBNYXRoLnNpbihhbmdsZSArIGhhbGZTcHJlYWQgKiAwLjg1KSAqIGxlbmd0aCAqIDAuOTYpO1xuICAgIGcuY2xvc2VQYXRoKCk7XG4gICAgZy5maWxsUGF0aCgpO1xuXG4gICAgLy8gQnJpZ2h0IGlubmVyIGZpbGFtZW50XG4gICAgZy5maWxsU3R5bGUoMHhmZmY2ZDEsIDAuMiAqIGludGVuc2l0eSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyhveCwgb3kpO1xuICAgIGcubGluZVRvKG94ICsgTWF0aC5jb3MoYW5nbGUgLSBoYWxmU3ByZWFkICogMC4zMikgKiBsZW5ndGggKiAwLjg4LCBveSArIE1hdGguc2luKGFuZ2xlIC0gaGFsZlNwcmVhZCAqIDAuMzIpICogbGVuZ3RoICogMC44OCk7XG4gICAgZy5saW5lVG8ob3ggKyBNYXRoLmNvcyhhbmdsZSArIGhhbGZTcHJlYWQgKiAwLjMyKSAqIGxlbmd0aCAqIDAuODgsIG95ICsgTWF0aC5zaW4oYW5nbGUgKyBoYWxmU3ByZWFkICogMC4zMikgKiBsZW5ndGggKiAwLjg4KTtcbiAgICBnLmNsb3NlUGF0aCgpO1xuICAgIGcuZmlsbFBhdGgoKTtcblxuICAgIC8vIExhbnRlcm4gY29yZSBoYWxvXG4gICAgZy5maWxsU3R5bGUoY29sb3IsIDAuMzIgKiBpbnRlbnNpdHkpO1xuICAgIGcuZmlsbENpcmNsZShveCwgb3ksIDIyICsgaW50ZW5zaXR5ICogMTApO1xuICAgIGcuZmlsbFN0eWxlKDB4ZmZmYmU4LCAwLjQyICogaW50ZW5zaXR5KTtcbiAgICBnLmZpbGxDaXJjbGUob3gsIG95LCAxMCArIGludGVuc2l0eSAqIDQpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVhbXMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmVhbUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgYmVhbUxlbiA9IE1hdGgubWF4KHcsIGgpICogMC41ODtcblxuICAgIGNvbnN0IGFuZ2xlVG9DZW50ZXJXZXN0ID0gUGhhc2VyLk1hdGguQW5nbGUuQmV0d2VlbihcbiAgICAgIHRoaXMud2VzdFBvcy54LFxuICAgICAgdGhpcy53ZXN0UG9zLnksXG4gICAgICB0aGlzLmNoYW5uZWxDZW50ZXIueCxcbiAgICAgIHRoaXMuY2hhbm5lbENlbnRlci55ICsgMTAsXG4gICAgKTtcbiAgICBjb25zdCBhbmdsZVRvQ2VudGVyRWFzdCA9IFBoYXNlci5NYXRoLkFuZ2xlLkJldHdlZW4oXG4gICAgICB0aGlzLmVhc3RQb3MueCxcbiAgICAgIHRoaXMuZWFzdFBvcy55LFxuICAgICAgdGhpcy5jaGFubmVsQ2VudGVyLngsXG4gICAgICB0aGlzLmNoYW5uZWxDZW50ZXIueSArIDEwLFxuICAgICk7XG5cbiAgICBsZXQgd2VzdEludGVuc2l0eSA9IDAuNjI7XG4gICAgbGV0IGVhc3RJbnRlbnNpdHkgPSAwLjYyO1xuXG4gICAgaWYgKHRoaXMuZnguaGFybW9ueVRpbWVyID4gMCkge1xuICAgICAgLy8gTG9jayBiZWFtcyB0b2dldGhlciBvbnRvIHRoZSBoYXJib3IgY2hhbm5lbCBpbiBicmlsbGlhbnQgTGlnaHRob3VzZSBIYXJtb255XG4gICAgICBjb25zdCB0ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5meC5oYXJtb255VGltZXIgLyAxLjQsIDAsIDEpO1xuICAgICAgdGhpcy53ZXN0QW5nbGUgPSBQaGFzZXIuTWF0aC5BbmdsZS5Sb3RhdGVUbyh0aGlzLndlc3RBbmdsZSwgYW5nbGVUb0NlbnRlcldlc3QsIDAuMTYpO1xuICAgICAgdGhpcy5lYXN0QW5nbGUgPSBQaGFzZXIuTWF0aC5BbmdsZS5Sb3RhdGVUbyh0aGlzLmVhc3RBbmdsZSwgYW5nbGVUb0NlbnRlckVhc3QsIDAuMTYpO1xuICAgICAgd2VzdEludGVuc2l0eSA9IDEuMTUgKyAwLjI1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTgpICogdDtcbiAgICAgIGVhc3RJbnRlbnNpdHkgPSAxLjE1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDE4KSAqIHQ7XG4gICAgfSBlbHNlIGlmICh0aGlzLmZ4Lm1pc21hdGNoVGltZXIgPiAwICYmIHRoaXMucHV6emxlPy5tb2RlID09PSAnbGNtJykge1xuICAgICAgLy8gU2hvdyBvdXQtb2YtcGhhc2UgbWlzbWF0Y2ggY2xlYXJseVxuICAgICAgdGhpcy53ZXN0QW5nbGUgPSBhbmdsZVRvQ2VudGVyV2VzdCArICh0aGlzLmZ4Lm1pc21hdGNoV2VzdEFjdGl2ZSA/IDAgOiAtMC41NSk7XG4gICAgICB0aGlzLmVhc3RBbmdsZSA9IGFuZ2xlVG9DZW50ZXJFYXN0ICsgKHRoaXMuZngubWlzbWF0Y2hFYXN0QWN0aXZlID8gMCA6IDAuNTUpO1xuICAgICAgd2VzdEludGVuc2l0eSA9IHRoaXMuZngubWlzbWF0Y2hXZXN0QWN0aXZlID8gMS4wNSA6IDAuMTQ7XG4gICAgICBlYXN0SW50ZW5zaXR5ID0gdGhpcy5meC5taXNtYXRjaEVhc3RBY3RpdmUgPyAxLjA1IDogMC4xNDtcbiAgICB9IGVsc2UgaWYgKHRoaXMucHV6emxlICYmIHRoaXMucHV6emxlLm1vZGUgPT09ICdsY20nICYmICF0aGlzLmlzVGl0bGUpIHtcbiAgICAgIC8vIExpdmUgcHVsc2luZyBzd2VlcCBzeW5jZWQgdG8gcHV6emxlIGludGVydmFscyBBIGFuZCBCIChhY2NlbGVyYXRlZCBmb3Igc25hcHB5IHZpc3VhbCBmZWVsKVxuICAgICAgY29uc3Qgc2ltU2VjID0gdGhpcy5lbGFwc2VkICogMS40NTtcbiAgICAgIGNvbnN0IHdob2xlU2VjID0gTWF0aC5mbG9vcihzaW1TZWMpO1xuICAgICAgY29uc3QgZnJhY0EgPSAoc2ltU2VjICUgdGhpcy5wdXp6bGUuYSkgLyB0aGlzLnB1enpsZS5hO1xuICAgICAgY29uc3QgZnJhY0IgPSAoc2ltU2VjICUgdGhpcy5wdXp6bGUuYikgLyB0aGlzLnB1enpsZS5iO1xuXG4gICAgICBjb25zdCBmbGFzaEEgPSBNYXRoLmV4cCgtTWF0aC5wb3coTWF0aC5taW4oZnJhY0EsIDEgLSBmcmFjQSkgKiA3LjUsIDIpKTtcbiAgICAgIGNvbnN0IGZsYXNoQiA9IE1hdGguZXhwKC1NYXRoLnBvdyhNYXRoLm1pbihmcmFjQiwgMSAtIGZyYWNCKSAqIDcuNSwgMikpO1xuXG4gICAgICB0aGlzLndlc3RBbmdsZSA9IGFuZ2xlVG9DZW50ZXJXZXN0ICsgTWF0aC5zaW4oZnJhY0EgKiBNYXRoLlBJICogMikgKiAwLjQyO1xuICAgICAgdGhpcy5lYXN0QW5nbGUgPSBhbmdsZVRvQ2VudGVyRWFzdCAtIE1hdGguc2luKGZyYWNCICogTWF0aC5QSSAqIDIpICogMC40MjtcbiAgICAgIHdlc3RJbnRlbnNpdHkgPSAwLjMyICsgZmxhc2hBICogMC43ODtcbiAgICAgIGVhc3RJbnRlbnNpdHkgPSAwLjMyICsgZmxhc2hCICogMC43ODtcblxuICAgICAgaWYgKHdob2xlU2VjICE9PSB0aGlzLmxhc3RQdWxzZVNlY29uZCAmJiB3aG9sZVNlYyA+IDAgJiYgIXRoaXMuZ2V0UGF1c2VkRm4oKSkge1xuICAgICAgICB0aGlzLmxhc3RQdWxzZVNlY29uZCA9IHdob2xlU2VjO1xuICAgICAgICBpZiAod2hvbGVTZWMgJSB0aGlzLnB1enpsZS5hID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5vbkJlYWNvblB1bHNlQ2FsbGJhY2s/LihmYWxzZSk7XG4gICAgICAgIH0gZWxzZSBpZiAod2hvbGVTZWMgJSB0aGlzLnB1enpsZS5iID09PSAwKSB7XG4gICAgICAgICAgdGhpcy5vbkJlYWNvblB1bHNlQ2FsbGJhY2s/Lih0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDYWxtIGF0bW9zcGhlcmljIHN3ZWVwaW5nIGJlYW1zIG9uIHRpdGxlIHNjcmVlbiBhbmQgZHVyaW5nIENhcmdvIFBhY2tpbmdcbiAgICAgIHRoaXMud2VzdEFuZ2xlID0gYW5nbGVUb0NlbnRlcldlc3QgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAwLjU1KSAqIDAuNDU7XG4gICAgICB0aGlzLmVhc3RBbmdsZSA9IGFuZ2xlVG9DZW50ZXJFYXN0ICsgTWF0aC5jb3ModGhpcy5lbGFwc2VkICogMC40NykgKiAwLjQ1O1xuICAgICAgd2VzdEludGVuc2l0eSA9IDAuNTU7XG4gICAgICBlYXN0SW50ZW5zaXR5ID0gMC41NTtcbiAgICB9XG5cbiAgICBjb25zdCBzcHJlYWQgPSB0aGlzLmZ4Lmhhcm1vbnlUaW1lciA+IDAgPyAwLjI0IDogMC4xODtcbiAgICB0aGlzLmRyYXdCZWFtQ29uZShnLCB0aGlzLndlc3RQb3MueCwgdGhpcy53ZXN0UG9zLnksIHRoaXMud2VzdEFuZ2xlLCBiZWFtTGVuLCBzcHJlYWQsIDB4ZmZiZTRmLCB3ZXN0SW50ZW5zaXR5KTtcbiAgICB0aGlzLmRyYXdCZWFtQ29uZShnLCB0aGlzLmVhc3RQb3MueCwgdGhpcy5lYXN0UG9zLnksIHRoaXMuZWFzdEFuZ2xlLCBiZWFtTGVuLCBzcHJlYWQsIDB4NzZlNWQ1LCBlYXN0SW50ZW5zaXR5KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dvcmxkVGltZWxpbmVPcktpdHMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMud29ybGRIdWRHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMuaXNUaXRsZSB8fCAhdGhpcy5wdXp6bGUpIHJldHVybjtcblxuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDQ4MCB8fCB3IDwgNzYwO1xuXG4gICAgaWYgKHRoaXMucHV6emxlLm1vZGUgPT09ICdsY20nKSB7XG4gICAgICAvLyBEcmF3IGEgc2xlZWsgZGllZ2V0aWMgcGhhc2UtcHVsc2UgZ2F1Z2UgYWNyb3NzIHRoZSBjZW50ZXIgaGFyYm9yIHdhdGVyXG4gICAgICBjb25zdCBiYXJXID0gTWF0aC5taW4oY29tcGFjdCA/IDMwMCA6IDQyMCwgdyAqIDAuNDgpO1xuICAgICAgY29uc3QgYmFyWCA9IHcgKiAwLjUgLSBiYXJXICogMC41O1xuICAgICAgY29uc3QgYmFyWSA9IE1hdGgubWluKHRoaXMuY2hhbm5lbENlbnRlci55ICsgKGNvbXBhY3QgPyA0MiA6IDY4KSwgaCAqIDAuNDQpO1xuICAgICAgY29uc3QgbWF4VCA9IHRoaXMucHV6emxlLm1heERpYWw7XG5cbiAgICAgIC8vIFRyYW5zbHVjZW50IGJyYXNzLWZyYW1lZCBwbGF0ZVxuICAgICAgZy5maWxsU3R5bGUoMHgwOTEzMjQsIDAuNzIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoYmFyWCAtIDE0LCBiYXJZIC0gMTYsIGJhclcgKyAyOCwgMzYsIDEwKTtcbiAgICAgIGcubGluZVN0eWxlKDEuNSwgMHhjODliNGIsIDAuNTUpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChiYXJYIC0gMTQsIGJhclkgLSAxNiwgYmFyVyArIDI4LCAzNiwgMTApO1xuXG4gICAgICAvLyBCYXNlbGluZSByYWlsc1xuICAgICAgZy5saW5lU3R5bGUoMSwgMHg0YjY1ODQsIDAuNik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGJhclgsIGJhclkgLSA0LCBiYXJYICsgYmFyVywgYmFyWSAtIDQpO1xuICAgICAgZy5saW5lQmV0d2VlbihiYXJYLCBiYXJZICsgOCwgYmFyWCArIGJhclcsIGJhclkgKyA4KTtcblxuICAgICAgLy8gV2VzdCBpbnRlcnZhbCB0aWNrcyAodG9wIHJhaWwgLSB3YXJtIGdvbGQpXG4gICAgICBmb3IgKGxldCB0ID0gdGhpcy5wdXp6bGUuYTsgdCA8PSBtYXhUOyB0ICs9IHRoaXMucHV6emxlLmEpIHtcbiAgICAgICAgY29uc3QgdHggPSBiYXJYICsgKHQgLyBtYXhUKSAqIGJhclc7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmZiZTRmLCAwLjkpO1xuICAgICAgICBnLmZpbGxDaXJjbGUodHgsIGJhclkgLSA0LCAzLjIpO1xuICAgICAgfVxuXG4gICAgICAvLyBFYXN0IGludGVydmFsIHRpY2tzIChib3R0b20gcmFpbCAtIGdvbGRlbi1jeWFuKVxuICAgICAgZm9yIChsZXQgdCA9IHRoaXMucHV6emxlLmI7IHQgPD0gbWF4VDsgdCArPSB0aGlzLnB1enpsZS5iKSB7XG4gICAgICAgIGNvbnN0IHR4ID0gYmFyWCArICh0IC8gbWF4VCkgKiBiYXJXO1xuICAgICAgICBnLmZpbGxTdHlsZSgweDc2ZTVkNSwgMC45KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHR4LCBiYXJZICsgOCwgMy4yKTtcbiAgICAgIH1cblxuICAgICAgLy8gQ3VycmVudCBwbGF5ZXIgZGlhbCBuZWVkbGUgb24gdGltZWxpbmVcbiAgICAgIGNvbnN0IGRpYWxDbGFtcGVkID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5kaWFsVmFsdWUsIDEsIG1heFQpO1xuICAgICAgY29uc3QgbmVlZGxlWCA9IGJhclggKyAoZGlhbENsYW1wZWQgLyBtYXhUKSAqIGJhclc7XG4gICAgICBjb25zdCBvbldlc3QgPSB0aGlzLmRpYWxWYWx1ZSAlIHRoaXMucHV6emxlLmEgPT09IDA7XG4gICAgICBjb25zdCBvbkVhc3QgPSB0aGlzLmRpYWxWYWx1ZSAlIHRoaXMucHV6emxlLmIgPT09IDA7XG4gICAgICBjb25zdCBuZWVkbGVDb2xvciA9IG9uV2VzdCAmJiBvbkVhc3QgPyAweGZmZTA2NiA6IDB4ZmZmZmZmO1xuXG4gICAgICBnLmxpbmVTdHlsZSgyLjUsIG5lZWRsZUNvbG9yLCAwLjk1KTtcbiAgICAgIGcubGluZUJldHdlZW4obmVlZGxlWCwgYmFyWSAtIDEzLCBuZWVkbGVYLCBiYXJZICsgMTYpO1xuICAgICAgZy5maWxsU3R5bGUobmVlZGxlQ29sb3IsIDEpO1xuICAgICAgZy5maWxsVHJpYW5nbGUobmVlZGxlWCwgYmFyWSAtIDE2LCBuZWVkbGVYIC0gNSwgYmFyWSAtIDEwLCBuZWVkbGVYICsgNSwgYmFyWSAtIDEwKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR0NGIENhcmdvIFBhY2tpbmc6IGhpZ2hsaWdodCBraXQgZ3JvdXBpbmcgcmluZ3MgYXJvdW5kIHRoZSBwaWVyc1xuICAgICAgY29uc3QgcmVtQSA9IHRoaXMucHV6emxlLmEgJSBNYXRoLm1heCgxLCB0aGlzLmRpYWxWYWx1ZSk7XG4gICAgICBjb25zdCByZW1CID0gdGhpcy5wdXp6bGUuYiAlIE1hdGgubWF4KDEsIHRoaXMuZGlhbFZhbHVlKTtcbiAgICAgIGNvbnN0IGxlZnRDb2xvciA9IHJlbUEgPT09IDAgPyAweDc2ZTVkNSA6IDB4ZmY3YjY2O1xuICAgICAgY29uc3QgcmlnaHRDb2xvciA9IHJlbUIgPT09IDAgPyAweDc2ZTVkNSA6IDB4ZmY3YjY2O1xuXG4gICAgICBnLmxpbmVTdHlsZSgyLCBsZWZ0Q29sb3IsIDAuNDUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUodGhpcy53ZXN0UG9zLngsIHRoaXMud2VzdFBvcy55LCBjb21wYWN0ID8gNDggOiA2Nik7XG4gICAgICBnLmxpbmVTdHlsZSgyLCByaWdodENvbG9yLCAwLjQ1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHRoaXMuZWFzdFBvcy54LCB0aGlzLmVhc3RQb3MueSwgY29tcGFjdCA/IDQ4IDogNjYpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0hhcm1vbnlFZmZlY3RzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmhhcm1vbnlHZng7XG4gICAgZy5jbGVhcigpO1xuXG4gICAgaWYgKHRoaXMuZnguaGFybW9ueVRpbWVyID4gMCkge1xuICAgICAgY29uc3QgcHJvZ3Jlc3MgPSAxIC0gdGhpcy5meC5oYXJtb255VGltZXIgLyAxLjY1O1xuICAgICAgY29uc3QgY3ggPSB0aGlzLmNoYW5uZWxDZW50ZXIueDtcbiAgICAgIGNvbnN0IGN5ID0gdGhpcy5jaGFubmVsQ2VudGVyLnkgKyA4O1xuXG4gICAgICAvLyBTY3JlZW4tc3Bhbm5pbmcgZ29sZGVuIGhhcm1vbnkgcHVsc2VcbiAgICAgIGNvbnN0IHJhZGl1cyA9IDI4ICsgcHJvZ3Jlc3MgKiBNYXRoLm1heCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCkgKiAwLjU1O1xuICAgICAgY29uc3QgYWxwaGEgPSAoMSAtIHByb2dyZXNzKSAqIDAuNjU7XG5cbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZlMjhhLCBhbHBoYSAqIDAuMzUpO1xuICAgICAgZy5maWxsQ2lyY2xlKGN4LCBjeSwgcmFkaXVzICogMC41NSk7XG5cbiAgICAgIGcubGluZVN0eWxlKDUgKiAoMSAtIHByb2dyZXNzKSArIDEuNSwgMHhmZmYzYzQsIGFscGhhKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcmFkaXVzKTtcblxuICAgICAgZy5saW5lU3R5bGUoMi41LCAweDc2ZTVkNSwgYWxwaGEgKiAwLjc1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKGN4LCBjeSwgcmFkaXVzICogMC43Mik7XG5cbiAgICAgIC8vIFJhZGlhbnQgc3RhciBidXJzdCBhdCBjb252ZXJnZW5jZSBwb2ludFxuICAgICAgY29uc3QgcmF5cyA9IDEyO1xuICAgICAgY29uc3QgcmF5TGVuID0gNDAgKyAoMSAtIHByb2dyZXNzKSAqIDExMDtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZmY2ZDEsIGFscGhhICogMC45KTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcmF5czsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSAoaSAvIHJheXMpICogTWF0aC5QSSAqIDIgKyB0aGlzLmVsYXBzZWQgKiAwLjg7XG4gICAgICAgIGcubGluZUJldHdlZW4oY3gsIGN5LCBjeCArIE1hdGguY29zKGEpICogcmF5TGVuLCBjeSArIE1hdGguc2luKGEpICogcmF5TGVuKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5meC5taXNtYXRjaFRpbWVyID4gMCkge1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1pbigxLCB0aGlzLmZ4Lm1pc21hdGNoVGltZXIpICogMC41NTtcbiAgICAgIGlmICghdGhpcy5meC5taXNtYXRjaFdlc3RBY3RpdmUpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHhmZjdiNjYsIGFscGhhKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUodGhpcy53ZXN0UG9zLngsIHRoaXMud2VzdFBvcy55LCA2OCArICgxIC0gdGhpcy5meC5taXNtYXRjaFRpbWVyKSAqIDE4KTtcbiAgICAgIH1cbiAgICAgIGlmICghdGhpcy5meC5taXNtYXRjaEVhc3RBY3RpdmUpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMywgMHhmZjdiNjYsIGFscGhhKTtcbiAgICAgICAgZy5zdHJva2VDaXJjbGUodGhpcy5lYXN0UG9zLngsIHRoaXMuZWFzdFBvcy55LCA2OCArICgxIC0gdGhpcy5meC5taXNtYXRjaFRpbWVyKSAqIDE4KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7XG4gIEF0dGVtcHRSZXN1bHQsXG4gIEdhbWVNb2RlT3B0aW9uLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgU2hpZnRQdXp6bGUsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBDb25zb2xlQ2FsbGJhY2tzIHtcbiAgb25TdGFydEdhbWU6IChtb2RlOiBHYW1lTW9kZU9wdGlvbikgPT4gdm9pZDtcbiAgb25EaWFsQ2hhbmdlOiAodmFsdWU6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVGYWN0b3I6IChmYWN0b3JJZDogc3RyaW5nKSA9PiB2b2lkO1xuICBvbkNsZWFyRmFjdG9yczogKCkgPT4gdm9pZDtcbiAgb25TdWJtaXQ6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUGF1c2U6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdm9pZDtcbiAgb25SZXR1cm5UaXRsZTogKCkgPT4gdm9pZDtcbiAgb25Db250aW51ZUVuZGxlc3M6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBDb25zb2xlVUkge1xuICBwcml2YXRlIGNhbGxiYWNrczogQ29uc29sZUNhbGxiYWNrcztcblxuICBwcml2YXRlIHRpdGxlT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3RhcnRCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHRpdGxlSGlnaFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RlQnV0dG9uczogSFRNTEJ1dHRvbkVsZW1lbnRbXTtcblxuICBwcml2YXRlIGh1ZEJhcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2hpZnQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZE1vZGVCYWRnZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGltZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHBhdXNlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGFudGVybnM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVhazogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgbXV0ZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja1RvYXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwYXVzZUJhbm5lcjogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb25zb2xlUGFuZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHByb21wdFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBwcm9tcHRIaW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZW5uV2VzdExhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZW5uRWFzdExhYmVsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZW5uTGVmdENoaXBzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZW5uU2hhcmVkQ2hpcHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZlbm5SaWdodENoaXBzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2ZW5uRm9ybXVsYTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xlYXJGYWN0b3JzQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGRpYWxXaGVlbDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlhbE5lZWRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZGlhbFZhbHVlRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpYWxVbml0RWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGRpYWxNZXRhRWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNvbmZpcm1CdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN0ZXBCdXR0b25zOiBIVE1MQnV0dG9uRWxlbWVudFtdO1xuXG4gIHByaXZhdGUgZW5kT3ZlcmxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFN1YnRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRTdGF0czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kUmVwbGF5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRFbmRsZXNzQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbmRUaXRsZUJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBzZWxlY3RlZE1vZGU6IEdhbWVNb2RlT3B0aW9uID0gJ21peGVkJztcbiAgcHJpdmF0ZSBjdXJyZW50TWF4RGlhbCA9IDM2O1xuICBwcml2YXRlIGN1cnJlbnREaWFsVmFsdWUgPSAxO1xuICBwcml2YXRlIGlzRHJhZ2dpbmdEaWFsID0gZmFsc2U7XG4gIHByaXZhdGUgbGFzdERyYWdBbmdsZSA9IDA7XG4gIHByaXZhdGUgZHJhZ0FjY3VtID0gMDtcblxuICBjb25zdHJ1Y3RvcihjYWxsYmFja3M6IENvbnNvbGVDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcblxuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gdGhpcy5tdXN0R2V0KCd0aXRsZS1vdmVybGF5Jyk7XG4gICAgdGhpcy5zdGFydEJ0biA9IHRoaXMubXVzdEdldCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy50aXRsZUhpZ2hTY29yZSA9IHRoaXMubXVzdEdldCgndGl0bGUtaGlnaHNjb3JlJyk7XG4gICAgdGhpcy5tb2RlQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5tb2RlLXBpbGwnKSk7XG5cbiAgICB0aGlzLmh1ZEJhciA9IHRoaXMubXVzdEdldCgnaHVkLWJhcicpO1xuICAgIHRoaXMuaHVkU2hpZnQgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zaGlmdCcpO1xuICAgIHRoaXMuaHVkTW9kZUJhZGdlID0gdGhpcy5tdXN0R2V0KCdodWQtbW9kZS1iYWRnZScpO1xuICAgIHRoaXMuaHVkVGltZXIgPSB0aGlzLm11c3RHZXQoJ2h1ZC10aW1lcicpO1xuICAgIHRoaXMucGF1c2VCdG4gPSB0aGlzLm11c3RHZXQoJ3BhdXNlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuaHVkU2NvcmUgPSB0aGlzLm11c3RHZXQoJ2h1ZC1zY29yZScpO1xuICAgIHRoaXMuaHVkTGFudGVybnMgPSB0aGlzLm11c3RHZXQoJ2h1ZC1sYW50ZXJucycpO1xuICAgIHRoaXMuaHVkU3RyZWFrID0gdGhpcy5tdXN0R2V0KCdodWQtc3RyZWFrJyk7XG4gICAgdGhpcy5tdXRlQnRuID0gdGhpcy5tdXN0R2V0KCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5mZWVkYmFja1RvYXN0ID0gdGhpcy5tdXN0R2V0KCdmZWVkYmFjay10b2FzdCcpO1xuICAgIHRoaXMucGF1c2VCYW5uZXIgPSB0aGlzLm11c3RHZXQoJ3BhdXNlLWJhbm5lcicpO1xuXG4gICAgdGhpcy5jb25zb2xlUGFuZWwgPSB0aGlzLm11c3RHZXQoJ2NvbnNvbGUtcGFuZWwnKTtcbiAgICB0aGlzLnByb21wdFRpdGxlID0gdGhpcy5tdXN0R2V0KCdwcm9tcHQtdGl0bGUnKTtcbiAgICB0aGlzLnByb21wdEhpbnQgPSB0aGlzLm11c3RHZXQoJ3Byb21wdC1oaW50Jyk7XG4gICAgdGhpcy52ZW5uV2VzdExhYmVsID0gdGhpcy5tdXN0R2V0KCd2ZW5uLXdlc3QtbGFiZWwnKTtcbiAgICB0aGlzLnZlbm5FYXN0TGFiZWwgPSB0aGlzLm11c3RHZXQoJ3Zlbm4tZWFzdC1sYWJlbCcpO1xuICAgIHRoaXMudmVubkxlZnRDaGlwcyA9IHRoaXMubXVzdEdldCgndmVubi1sZWZ0LWNoaXBzJyk7XG4gICAgdGhpcy52ZW5uU2hhcmVkQ2hpcHMgPSB0aGlzLm11c3RHZXQoJ3Zlbm4tc2hhcmVkLWNoaXBzJyk7XG4gICAgdGhpcy52ZW5uUmlnaHRDaGlwcyA9IHRoaXMubXVzdEdldCgndmVubi1yaWdodC1jaGlwcycpO1xuICAgIHRoaXMudmVubkZvcm11bGEgPSB0aGlzLm11c3RHZXQoJ3Zlbm4tZm9ybXVsYScpO1xuICAgIHRoaXMuY2xlYXJGYWN0b3JzQnRuID0gdGhpcy5tdXN0R2V0KCdjbGVhci1mYWN0b3JzLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5kaWFsV2hlZWwgPSB0aGlzLm11c3RHZXQoJ2RpYWwtd2hlZWwnKTtcbiAgICB0aGlzLmRpYWxOZWVkbGUgPSB0aGlzLm11c3RHZXQoJ2RpYWwtbmVlZGxlJyk7XG4gICAgdGhpcy5kaWFsVmFsdWVFbCA9IHRoaXMubXVzdEdldCgnZGlhbC12YWx1ZScpO1xuICAgIHRoaXMuZGlhbFVuaXRFbCA9IHRoaXMubXVzdEdldCgnZGlhbC11bml0Jyk7XG4gICAgdGhpcy5kaWFsTWV0YUVsID0gdGhpcy5tdXN0R2V0KCdkaWFsLW1ldGEnKTtcbiAgICB0aGlzLmNvbmZpcm1CdG4gPSB0aGlzLm11c3RHZXQoJ2NvbmZpcm0tYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5zdGVwQnV0dG9ucyA9IEFycmF5LmZyb20oZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5kaWFsLXN0ZXAtYnRuJykpO1xuXG4gICAgdGhpcy5lbmRPdmVybGF5ID0gdGhpcy5tdXN0R2V0KCdlbmQtb3ZlcmxheScpO1xuICAgIHRoaXMuZW5kVGl0bGUgPSB0aGlzLm11c3RHZXQoJ2VuZC10aXRsZScpO1xuICAgIHRoaXMuZW5kU3VidGl0bGUgPSB0aGlzLm11c3RHZXQoJ2VuZC1zdWJ0aXRsZScpO1xuICAgIHRoaXMuZW5kU3RhdHMgPSB0aGlzLm11c3RHZXQoJ2VuZC1zdGF0cycpO1xuICAgIHRoaXMuZW5kUmVwbGF5QnRuID0gdGhpcy5tdXN0R2V0KCdlbmQtcmVwbGF5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZW5kRW5kbGVzc0J0biA9IHRoaXMubXVzdEdldCgnZW5kLWVuZGxlc3MtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5lbmRUaXRsZUJ0biA9IHRoaXMubXVzdEdldCgnZW5kLXRpdGxlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gIH1cblxuICBwcml2YXRlIG11c3RHZXQoaWQ6IHN0cmluZyk6IEhUTUxFbGVtZW50IHtcbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgICBpZiAoIWVsKSB0aHJvdyBuZXcgRXJyb3IoYE1pc3NpbmcgcmVxdWlyZWQgVUkgZWxlbWVudCAjJHtpZH1gKTtcbiAgICByZXR1cm4gZWw7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RlQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgbW9kZSA9IChidG4uZGF0YXNldC5tb2RlIGFzIEdhbWVNb2RlT3B0aW9uKSB8fCAnbWl4ZWQnO1xuICAgICAgICB0aGlzLnNldFNlbGVjdGVkTW9kZShtb2RlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnRHYW1lKHRoaXMuc2VsZWN0ZWRNb2RlKTtcbiAgICB9KTtcblxuICAgIHRoaXMucGF1c2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZVBhdXNlKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm11dGVCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY2xlYXJGYWN0b3JzQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25DbGVhckZhY3RvcnMoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuY29uZmlybUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3VibWl0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnN0ZXBCdXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkZWx0YSA9IE51bWJlcihidG4uZGF0YXNldC5kZWx0YSB8fCAnMCcpO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcy5vbkRpYWxDaGFuZ2UodGhpcy5jdXJyZW50RGlhbFZhbHVlICsgZGVsdGEpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyLWRyYWcgcm90YXJ5IGJyYXNzIGRpYWxcbiAgICBjb25zdCBnZXRBbmdsZSA9IChjbGllbnRYOiBudW1iZXIsIGNsaWVudFk6IG51bWJlcik6IG51bWJlciA9PiB7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5kaWFsV2hlZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBjb25zdCBjeCA9IHJlY3QubGVmdCArIHJlY3Qud2lkdGggKiAwLjU7XG4gICAgICBjb25zdCBjeSA9IHJlY3QudG9wICsgcmVjdC5oZWlnaHQgKiAwLjU7XG4gICAgICByZXR1cm4gTWF0aC5hdGFuMihjbGllbnRZIC0gY3ksIGNsaWVudFggLSBjeCk7XG4gICAgfTtcblxuICAgIHRoaXMuZGlhbFdoZWVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ0RpYWwgPSB0cnVlO1xuICAgICAgdGhpcy5sYXN0RHJhZ0FuZ2xlID0gZ2V0QW5nbGUoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgICAgdGhpcy5kcmFnQWNjdW0gPSAwO1xuICAgICAgdGhpcy5kaWFsV2hlZWwuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgdGhpcy5kaWFsV2hlZWwuY2xhc3NMaXN0LmFkZCgnZHJhZ2dpbmcnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZGlhbFdoZWVsLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nRGlhbCkgcmV0dXJuO1xuICAgICAgY29uc3QgYW5nbGUgPSBnZXRBbmdsZShlLmNsaWVudFgsIGUuY2xpZW50WSk7XG4gICAgICBsZXQgZGlmZiA9IGFuZ2xlIC0gdGhpcy5sYXN0RHJhZ0FuZ2xlO1xuICAgICAgaWYgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgICAgaWYgKGRpZmYgPCAtTWF0aC5QSSkgZGlmZiArPSBNYXRoLlBJICogMjtcbiAgICAgIHRoaXMubGFzdERyYWdBbmdsZSA9IGFuZ2xlO1xuXG4gICAgICAvLyB+MTQgZGVncmVlcyBwZXIgZGlhbCBzdGVwIGZvciB0YWN0aWxlIHByZWNpc2lvblxuICAgICAgdGhpcy5kcmFnQWNjdW0gKz0gZGlmZiAvIDAuMjQ7XG4gICAgICBjb25zdCBzdGVwcyA9IHRoaXMuZHJhZ0FjY3VtID4gMCA/IE1hdGguZmxvb3IodGhpcy5kcmFnQWNjdW0pIDogTWF0aC5jZWlsKHRoaXMuZHJhZ0FjY3VtKTtcbiAgICAgIGlmIChzdGVwcyAhPT0gMCkge1xuICAgICAgICB0aGlzLmRyYWdBY2N1bSAtPSBzdGVwcztcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25EaWFsQ2hhbmdlKHRoaXMuY3VycmVudERpYWxWYWx1ZSArIHN0ZXBzKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnN0IGVuZERyYWcgPSAoKSA9PiB7XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdEaWFsID0gZmFsc2U7XG4gICAgICB0aGlzLmRpYWxXaGVlbC5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnZ2luZycpO1xuICAgIH07XG4gICAgdGhpcy5kaWFsV2hlZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgZW5kRHJhZyk7XG4gICAgdGhpcy5kaWFsV2hlZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmNhbmNlbCcsIGVuZERyYWcpO1xuXG4gICAgLy8gTW91c2Ugd2hlZWwgb3ZlciBkaWFsXG4gICAgdGhpcy5kaWFsV2hlZWwuYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAgICd3aGVlbCcsXG4gICAgICAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSBlLmRlbHRhWSA8IDAgPyAxIDogLTE7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzLm9uRGlhbENoYW5nZSh0aGlzLmN1cnJlbnREaWFsVmFsdWUgKyBzdGVwKTtcbiAgICAgIH0sXG4gICAgICB7IHBhc3NpdmU6IGZhbHNlIH0sXG4gICAgKTtcblxuICAgIHRoaXMuZW5kUmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25TdGFydEdhbWUodGhpcy5zZWxlY3RlZE1vZGUpO1xuICAgIH0pO1xuICAgIHRoaXMuZW5kRW5kbGVzc0J0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uQ29udGludWVFbmRsZXNzKCk7XG4gICAgfSk7XG4gICAgdGhpcy5lbmRUaXRsZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uUmV0dXJuVGl0bGUoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeShyZWFkeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQgPSAhcmVhZHk7XG4gICAgdGhpcy5zdGFydEJ0bi50ZXh0Q29udGVudCA9IHJlYWR5ID8gJ0JFR0lOIFdBVENIJyA6ICdMT0FESU5HLi4uJztcbiAgfVxuXG4gIHB1YmxpYyBzZXRTZWxlY3RlZE1vZGUobW9kZTogR2FtZU1vZGVPcHRpb24pOiB2b2lkIHtcbiAgICB0aGlzLnNlbGVjdGVkTW9kZSA9IG1vZGU7XG4gICAgdGhpcy5tb2RlQnV0dG9ucy5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBidG4uZGF0YXNldC5tb2RlID09PSBtb2RlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ0FVRElPIE9GRicgOiAnQVVESU8gT04nO1xuICAgIHRoaXMubXV0ZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdtdXRlZCcsIG11dGVkKTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXJQdXp6bGUocHV6emxlOiBTaGlmdFB1enpsZSwgc2VsZWN0ZWRGYWN0b3JJZHM6IHN0cmluZ1tdLCBkaWFsVmFsdWU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudE1heERpYWwgPSBwdXp6bGUubWF4RGlhbDtcbiAgICB0aGlzLmN1cnJlbnREaWFsVmFsdWUgPSBkaWFsVmFsdWU7XG5cbiAgICBjb25zdCBpc0xjbSA9IHB1enpsZS5tb2RlID09PSAnbGNtJztcbiAgICB0aGlzLmh1ZE1vZGVCYWRnZS50ZXh0Q29udGVudCA9IGlzTGNtID8gJ0JFQUNPTiBTWU5DIFx1MDBCNyBMQ00nIDogJ0NBUkdPIFBBQ0tJTkcgXHUwMEI3IEdDRic7XG4gICAgdGhpcy5odWRNb2RlQmFkZ2UuY2xhc3NOYW1lID0gYGh1ZC1iYWRnZSAke2lzTGNtID8gJ21vZGUtbGNtJyA6ICdtb2RlLWdjZid9YDtcblxuICAgIHRoaXMucHJvbXB0VGl0bGUudGV4dENvbnRlbnQgPSBpc0xjbVxuICAgICAgPyBgU3luYyBCZWFjb25zOiAke3B1enpsZS5hfXMgJiAke3B1enpsZS5ifXNgXG4gICAgICA6IGBQYWNrIEVxdWFsIEtpdHM6ICR7cHV6emxlLmF9ICYgJHtwdXp6bGUuYn0gQ3JhdGVzYDtcblxuICAgIHRoaXMucHJvbXB0SGludC50ZXh0Q29udGVudCA9IGlzTGNtXG4gICAgICA/ICdMQ006IE11bHRpcGx5IEFMTCBwcmltZSBmYWN0b3JzIGluIHRoZSBWZW5uIGRpYWdyYW0gb25jZS4nXG4gICAgICA6ICdHQ0Y6IE11bHRpcGx5IE9OTFkgdGhlIFNIQVJFRCBwcmltZSBmYWN0b3JzIGluIHRoZSBjZW50ZXIgb3ZlcmxhcC4nO1xuXG4gICAgdGhpcy52ZW5uV2VzdExhYmVsLnRleHRDb250ZW50ID0gYFdlc3QgJHtwdXp6bGUuYX1gO1xuICAgIHRoaXMudmVubkVhc3RMYWJlbC50ZXh0Q29udGVudCA9IGBFYXN0ICR7cHV6emxlLmJ9YDtcblxuICAgIHRoaXMuY29uZmlybUJ0bi50ZXh0Q29udGVudCA9IGlzTGNtID8gJ1NZTkMgQkVBQ09OUycgOiAnUEFDSyBLSVRTJztcbiAgICB0aGlzLmNvbmZpcm1CdG4uY2xhc3NOYW1lID0gYGNvbmZpcm0tYnRuICR7aXNMY20gPyAnYnRuLWxjbScgOiAnYnRuLWdjZid9YDtcblxuICAgIHRoaXMucmVuZGVyVmVubkNoaXBzKHB1enpsZSwgc2VsZWN0ZWRGYWN0b3JJZHMpO1xuICAgIHRoaXMucmVuZGVyRGlhbChwdXp6bGUsIGRpYWxWYWx1ZSk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyVmVubkNoaXBzKHB1enpsZTogU2hpZnRQdXp6bGUsIHNlbGVjdGVkRmFjdG9ySWRzOiBzdHJpbmdbXSk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGVjdGVkU2V0ID0gbmV3IFNldChzZWxlY3RlZEZhY3Rvcklkcyk7XG5cbiAgICBjb25zdCBwb3B1bGF0ZSA9IChjb250YWluZXI6IEhUTUxFbGVtZW50LCB0b2tlbnM6IHR5cGVvZiBwdXp6bGUudmVubi5sZWZ0T25seSkgPT4ge1xuICAgICAgY29udGFpbmVyLmlubmVySFRNTCA9ICcnO1xuICAgICAgaWYgKHRva2Vucy5sZW5ndGggPT09IDApIHtcbiAgICAgICAgY29uc3QgZGFzaCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgZGFzaC5jbGFzc05hbWUgPSAndmVubi1lbXB0eSc7XG4gICAgICAgIGRhc2gudGV4dENvbnRlbnQgPSAnXHUyMDE0JztcbiAgICAgICAgY29udGFpbmVyLmFwcGVuZENoaWxkKGRhc2gpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBmb3IgKGNvbnN0IHRvayBvZiB0b2tlbnMpIHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSBgZmFjdG9yLWNoaXAgcmVnaW9uLSR7dG9rLnJlZ2lvbn0ke3NlbGVjdGVkU2V0Lmhhcyh0b2suaWQpID8gJyBzZWxlY3RlZCcgOiAnJ31gO1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSBTdHJpbmcodG9rLnByaW1lKTtcbiAgICAgICAgYnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1wcmVzc2VkJywgU3RyaW5nKHNlbGVjdGVkU2V0Lmhhcyh0b2suaWQpKSk7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZUZhY3Rvcih0b2suaWQpO1xuICAgICAgICB9KTtcbiAgICAgICAgY29udGFpbmVyLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9XG4gICAgfTtcblxuICAgIHBvcHVsYXRlKHRoaXMudmVubkxlZnRDaGlwcywgcHV6emxlLnZlbm4ubGVmdE9ubHkpO1xuICAgIHBvcHVsYXRlKHRoaXMudmVublNoYXJlZENoaXBzLCBwdXp6bGUudmVubi5zaGFyZWQpO1xuICAgIHBvcHVsYXRlKHRoaXMudmVublJpZ2h0Q2hpcHMsIHB1enpsZS52ZW5uLnJpZ2h0T25seSk7XG5cbiAgICBjb25zdCBjaG9zZW5Ub2tlbnMgPSBwdXp6bGUudmVubi5hbGxUb2tlbnMuZmlsdGVyKCh0KSA9PiBzZWxlY3RlZFNldC5oYXModC5pZCkpO1xuICAgIGlmIChjaG9zZW5Ub2tlbnMubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnZlbm5Gb3JtdWxhLnRleHRDb250ZW50ID0gJ1RhcCBwcmltZSBjaGlwcyB0byBtdWx0aXBseSwgb3IgdHVybiB0aGUgYnJhc3MgZGlhbCc7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHByb2R1Y3QgPSBjaG9zZW5Ub2tlbnMucmVkdWNlKChhY2MsIHQpID0+IGFjYyAqIHQucHJpbWUsIDEpO1xuICAgICAgY29uc3QgZXhwciA9IGNob3NlblRva2Vucy5tYXAoKHQpID0+IHQucHJpbWUpLmpvaW4oJyBcdTAwRDcgJyk7XG4gICAgICB0aGlzLnZlbm5Gb3JtdWxhLnRleHRDb250ZW50ID0gYFNlbGVjdGVkOiAke2V4cHJ9ID0gJHtwcm9kdWN0fWA7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlckRpYWwocHV6emxlOiBTaGlmdFB1enpsZSwgZGlhbFZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnREaWFsVmFsdWUgPSBkaWFsVmFsdWU7XG4gICAgdGhpcy5jdXJyZW50TWF4RGlhbCA9IHB1enpsZS5tYXhEaWFsO1xuXG4gICAgY29uc3QgaXNMY20gPSBwdXp6bGUubW9kZSA9PT0gJ2xjbSc7XG4gICAgdGhpcy5kaWFsVmFsdWVFbC50ZXh0Q29udGVudCA9IFN0cmluZyhkaWFsVmFsdWUpO1xuICAgIHRoaXMuZGlhbFVuaXRFbC50ZXh0Q29udGVudCA9IGlzTGNtID8gJ1NFQycgOiAnLyBLSVQnO1xuXG4gICAgLy8gTWFwIGRpYWwgdmFsdWUgMS4ubWF4RGlhbCBhY3Jvc3MgLTEzNWRlZyB0byArMTM1ZGVnXG4gICAgY29uc3QgZnJhYyA9IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIChkaWFsVmFsdWUgLSAxKSAvIE1hdGgubWF4KDEsIHRoaXMuY3VycmVudE1heERpYWwgLSAxKSkpO1xuICAgIGNvbnN0IGRlZyA9IC0xMzUgKyBmcmFjICogMjcwO1xuICAgIHRoaXMuZGlhbE5lZWRsZS5zdHlsZS50cmFuc2Zvcm0gPSBgdHJhbnNsYXRlKC01MCUsIC0xMDAlKSByb3RhdGUoJHtkZWcudG9GaXhlZCgxKX1kZWcpYDtcblxuICAgIGlmIChpc0xjbSkge1xuICAgICAgY29uc3Qgd2VzdE9uID0gZGlhbFZhbHVlICUgcHV6emxlLmEgPT09IDA7XG4gICAgICBjb25zdCBlYXN0T24gPSBkaWFsVmFsdWUgJSBwdXp6bGUuYiA9PT0gMDtcbiAgICAgIHRoaXMuZGlhbE1ldGFFbC5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCIke3dlc3RPbiA/ICdtZXRhLW9rJyA6ICdtZXRhLWRpbSd9XCI+V2VzdDogJHt3ZXN0T24gPyAnRkxBU0gnIDogJ2RhcmsnfTwvc3Bhbj4gXHUwMEI3IDxzcGFuIGNsYXNzPVwiJHtlYXN0T24gPyAnbWV0YS1vaycgOiAnbWV0YS1kaW0nfVwiPkVhc3Q6ICR7ZWFzdE9uID8gJ0ZMQVNIJyA6ICdkYXJrJ308L3NwYW4+YDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgcmVtQSA9IHB1enpsZS5hICUgTWF0aC5tYXgoMSwgZGlhbFZhbHVlKTtcbiAgICAgIGNvbnN0IHJlbUIgPSBwdXp6bGUuYiAlIE1hdGgubWF4KDEsIGRpYWxWYWx1ZSk7XG4gICAgICBjb25zdCBraXRzQSA9IE1hdGguZmxvb3IocHV6emxlLmEgLyBNYXRoLm1heCgxLCBkaWFsVmFsdWUpKTtcbiAgICAgIGNvbnN0IGtpdHNCID0gTWF0aC5mbG9vcihwdXp6bGUuYiAvIE1hdGgubWF4KDEsIGRpYWxWYWx1ZSkpO1xuICAgICAgdGhpcy5kaWFsTWV0YUVsLmlubmVySFRNTCA9IGA8c3BhbiBjbGFzcz1cIiR7cmVtQSA9PT0gMCA/ICdtZXRhLW9rJyA6ICdtZXRhLXdhcm4nfVwiPlc6ICR7a2l0c0F9ayR7cmVtQSA+IDAgPyBgKyR7cmVtQX1gIDogJyd9PC9zcGFuPiBcdTAwQjcgPHNwYW4gY2xhc3M9XCIke3JlbUIgPT09IDAgPyAnbWV0YS1vaycgOiAnbWV0YS13YXJuJ31cIj5FOiAke2tpdHNCfWske3JlbUIgPiAwID8gYCske3JlbUJ9YCA6ICcnfTwvc3Bhbj5gO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVIdWQoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy50aXRsZUhpZ2hTY29yZS50ZXh0Q29udGVudCA9IGBCRVNUIEhBUkJPUiBGVU5EOiAkJHtzdGF0ZS5oaWdoU2NvcmV9YDtcblxuICAgIGNvbnN0IGlzVGl0bGUgPSBzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZSc7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgY29uc3QgaXNFbmQgPSBzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgc3RhdGUuc2NyZWVuID09PSAndmljdG9yeSc7XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhaXNUaXRsZSk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgdGhpcy5jb25zb2xlUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgdGhpcy5lbmRPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsICFpc0VuZCk7XG5cbiAgICBpZiAoIWlzUGxheWluZykge1xuICAgICAgdGhpcy5wYXVzZUJhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICBpZiAoaXNQbGF5aW5nKSB7XG4gICAgICBjb25zdCBzaGlmdExhYmVsID1cbiAgICAgICAgc3RhdGUuc2hpZnROdW1iZXIgPD0gc3RhdGUudG90YWxTaGlmdHNcbiAgICAgICAgICA/IGBTSElGVCAke3N0YXRlLnNoaWZ0TnVtYmVyfS8ke3N0YXRlLnRvdGFsU2hpZnRzfWBcbiAgICAgICAgICA6IGBFTkRMRVNTICMke3N0YXRlLnNoaWZ0TnVtYmVyfWA7XG4gICAgICB0aGlzLmh1ZFNoaWZ0LnRleHRDb250ZW50ID0gc2hpZnRMYWJlbDtcblxuICAgICAgY29uc3Qgc2VjcyA9IE1hdGgubWF4KDAsIE1hdGguY2VpbChzdGF0ZS50aW1lUmVtYWluaW5nKSk7XG4gICAgICB0aGlzLmh1ZFRpbWVyLnRleHRDb250ZW50ID0gYCR7c2Vjc31zYDtcbiAgICAgIHRoaXMuaHVkVGltZXIuY2xhc3NMaXN0LnRvZ2dsZSgndGltZXItbG93Jywgc2VjcyA8PSAxMCAmJiAhc3RhdGUucGF1c2VkKTtcbiAgICAgIHRoaXMuaHVkVGltZXIuY2xhc3NMaXN0LnRvZ2dsZSgndGltZXItcGF1c2VkJywgc3RhdGUucGF1c2VkKTtcblxuICAgICAgdGhpcy5wYXVzZUJ0bi50ZXh0Q29udGVudCA9IHN0YXRlLnBhdXNlZCA/ICdSRVNVTUUnIDogJ0lOU1BFQ1QnO1xuICAgICAgdGhpcy5wYXVzZUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdwYXVzZWQnLCBzdGF0ZS5wYXVzZWQpO1xuICAgICAgdGhpcy5wYXVzZUJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhc3RhdGUucGF1c2VkKTtcblxuICAgICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IGAkJHtzdGF0ZS5zY29yZX1gO1xuICAgICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBzdGF0ZS5zdHJlYWsgPiAxID8gYCR7c3RhdGUuc3RyZWFrfXggU1RSRUFLYCA6ICdXQVRDSCBBQ1RJVkUnO1xuXG4gICAgICBsZXQgbGFudGVybnNIdG1sID0gJyc7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0YXRlLm1heExpdmVzOyBpKyspIHtcbiAgICAgICAgbGFudGVybnNIdG1sICs9IGA8c3BhbiBjbGFzcz1cImxhbnRlcm4tZG90ICR7aSA8IHN0YXRlLmxpdmVzID8gJ2xpdCcgOiAnb3V0J31cIiB0aXRsZT1cIlNpZ25hbCBJbnRlZ3JpdHlcIj48L3NwYW4+YDtcbiAgICAgIH1cbiAgICAgIHRoaXMuaHVkTGFudGVybnMuaW5uZXJIVE1MID0gbGFudGVybnNIdG1sO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzaG93RmVlZGJhY2socmVzdWx0OiBBdHRlbXB0UmVzdWx0IHwgbnVsbCk6IHZvaWQge1xuICAgIGlmICghcmVzdWx0KSB7XG4gICAgICB0aGlzLmZlZWRiYWNrVG9hc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAndG9hc3Qtc3VjY2VzcycsICd0b2FzdC13YXJuJyk7XG4gICAgdGhpcy5mZWVkYmFja1RvYXN0LmNsYXNzTGlzdC5hZGQocmVzdWx0LmNvcnJlY3QgPyAndG9hc3Qtc3VjY2VzcycgOiAndG9hc3Qtd2FybicpO1xuICAgIHRoaXMuZmVlZGJhY2tUb2FzdC5pbm5lckhUTUwgPSBgPHN0cm9uZz4ke3Jlc3VsdC5oZWFkbGluZX08L3N0cm9uZz4gPHNwYW4+JHtyZXN1bHQuZGV0YWlsfTwvc3Bhbj5gO1xuICB9XG5cbiAgcHVibGljIHNob3dFbmRTY3JlZW4oXG4gICAgdmljdG9yeTogYm9vbGVhbixcbiAgICBzY29yZTogbnVtYmVyLFxuICAgIGhpZ2hTY29yZTogbnVtYmVyLFxuICAgIHNoaWZ0c0NsZWFyZWQ6IG51bWJlcixcbiAgICBiZXN0U3RyZWFrOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIHRoaXMuZW5kVGl0bGUudGV4dENvbnRlbnQgPSB2aWN0b3J5ID8gJ05JR0hUIFdBVENIIENPTVBMRVRFIScgOiAnRk9HIENMT1NFRCBUSEUgSEFSQk9SJztcbiAgICB0aGlzLmVuZFN1YnRpdGxlLnRleHRDb250ZW50ID0gdmljdG9yeVxuICAgICAgPyAnQm90aCBjb2FzdGFsIGJlYWNvbnMgc2hvbmUgaW4gcGVyZmVjdCBoYXJtb255IGFsbCBuaWdodC4nXG4gICAgICA6ICdTaWduYWwgaW50ZWdyaXR5IGZhZGVkIGJlZm9yZSBkYXduLiBSZWFkeSB0byByZWxpZ2h0IHRoZSB0b3dlcnM/JztcblxuICAgIHRoaXMuZW5kU3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PHNwYW4gY2xhc3M9XCJzdGF0LWtcIj5IQVJCT1IgRlVORFM8L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGF0LXZcIj4kJHtzY29yZX08L3NwYW4+PC9kaXY+XG4gICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48c3BhbiBjbGFzcz1cInN0YXQta1wiPlNISUZUUyBDTEVBUkVEPC9zcGFuPjxzcGFuIGNsYXNzPVwic3RhdC12XCI+JHtzaGlmdHNDbGVhcmVkfTwvc3Bhbj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1rXCI+QkVTVCBTVFJFQUs8L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGF0LXZcIj4ke2Jlc3RTdHJlYWt9eDwvc3Bhbj48L2Rpdj5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxzcGFuIGNsYXNzPVwic3RhdC1rXCI+SElHSCBSRUNPUkQ8L3NwYW4+PHNwYW4gY2xhc3M9XCJzdGF0LXZcIj4kJHtoaWdoU2NvcmV9PC9zcGFuPjwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLmVuZEVuZGxlc3NCdG4uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIXZpY3RvcnkpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVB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
