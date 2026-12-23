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

  // ../tmp/pf-build-phaser-shim-iFMxlz/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-iFMxlz/phaser-global-shim.cjs"(exports, module) {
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

  // src/audio/SoundController.ts
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "ratio_alchemy_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/workshop_bgm.mp3",
        clink: "assets/audio/clink.wav",
        pour: "assets/audio/pour.wav",
        chime: "assets/audio/chime.wav",
        fizz: "assets/audio/fizz.wav",
        rinse: "assets/audio/rinse.wav",
        fanfare: "assets/audio/fanfare.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 650 });
      }
    }
    isMuted() {
      return this.audio.isMuted();
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    playClink(pitchShift = 1) {
      this.audio.playSfx("clink", { volume: 0.52, rate: pitchShift, jitter: 0.05 });
    }
    playPour() {
      this.audio.playSfx("pour", { volume: 0.75, minGapMs: 250 });
    }
    playChime() {
      this.audio.playSfx("chime", { volume: 0.8, minGapMs: 200 });
    }
    playFizz() {
      this.audio.playSfx("fizz", { volume: 0.78, minGapMs: 200 });
    }
    playRinse() {
      this.audio.playSfx("rinse", { volume: 0.72, minGapMs: 200 });
    }
    playFanfare() {
      this.audio.playSfx("fanfare", { volume: 0.82, minGapMs: 300 });
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/scenes/WorkbenchScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/orders.ts
  var SHIFTS = [
    {
      shiftNumber: 1,
      title: "Apprentice Dye-Maker",
      unlockPigment: "crimson",
      orders: [
        {
          id: "s1_o1",
          textileName: "Ceremonial Sash",
          pigmentA: "indigo",
          pigmentB: "saffron",
          baseA: 2,
          baseB: 3,
          targetType: "total",
          targetValue: 15,
          expectedA: 6,
          expectedB: 9,
          expectedTotal: 15,
          guideRows: [{ label: "\xD72", a: 4, b: 6 }]
        },
        {
          id: "s1_o2",
          textileName: "Guild Tunic",
          pigmentA: "indigo",
          pigmentB: "saffron",
          baseA: 3,
          baseB: 5,
          targetType: "pigmentA",
          targetValue: 9,
          expectedA: 9,
          expectedB: 15,
          expectedTotal: 24,
          guideRows: [{ label: "\xD72", a: 6, b: 10 }]
        },
        {
          id: "s1_o3",
          textileName: "Festival Drape",
          pigmentA: "indigo",
          pigmentB: "saffron",
          baseA: 4,
          baseB: 3,
          targetType: "pigmentB",
          targetValue: 12,
          expectedA: 16,
          expectedB: 12,
          expectedTotal: 28,
          guideRows: [{ label: "\xD72", a: 8, b: 6 }]
        }
      ],
      royalCommission: {
        id: "s1_royal",
        textileName: "Royal Velvet Mantle",
        pigmentA: "indigo",
        pigmentB: "saffron",
        baseA: 3,
        baseB: 5,
        targetType: "total",
        targetValue: 32,
        expectedA: 12,
        expectedB: 20,
        expectedTotal: 32,
        guideRows: [{ label: "\xD72", a: 6, b: 10 }],
        isRoyal: true
      }
    },
    {
      shiftNumber: 2,
      title: "Journeyman Colorist",
      unlockPigment: "emerald",
      orders: [
        {
          id: "s2_o1",
          textileName: "Amethyst Shawl",
          pigmentA: "indigo",
          pigmentB: "crimson",
          baseA: 3,
          baseB: 4,
          targetType: "total",
          targetValue: 21,
          expectedA: 9,
          expectedB: 12,
          expectedTotal: 21,
          guideRows: [{ label: "\xD72", a: 6, b: 8 }]
        },
        {
          id: "s2_o2",
          textileName: "Noble Ribbon",
          pigmentA: "indigo",
          pigmentB: "crimson",
          baseA: 12,
          baseB: 18,
          targetType: "total",
          targetValue: 10,
          expectedA: 4,
          expectedB: 6,
          expectedTotal: 10,
          guideRows: [{ label: "\xF72", a: 6, b: 9 }]
        },
        {
          id: "s2_o3",
          textileName: "Courtyard Canopy",
          pigmentA: "indigo",
          pigmentB: "crimson",
          baseA: 5,
          baseB: 2,
          targetType: "pigmentB",
          targetValue: 8,
          expectedA: 20,
          expectedB: 8,
          expectedTotal: 28,
          guideRows: [{ label: "\xD72", a: 10, b: 4 }]
        }
      ],
      royalCommission: {
        id: "s2_royal",
        textileName: "Imperial Silk Banner",
        pigmentA: "indigo",
        pigmentB: "crimson",
        baseA: 15,
        baseB: 25,
        targetType: "pigmentA",
        targetValue: 9,
        expectedA: 9,
        expectedB: 15,
        expectedTotal: 24,
        guideRows: [{ label: "\xF75", a: 3, b: 5 }],
        isRoyal: true
      }
    },
    {
      shiftNumber: 3,
      title: "Master Alchemist",
      unlockPigment: "cobalt",
      orders: [
        {
          id: "s3_o1",
          textileName: "Sunburst Tapestry",
          pigmentA: "saffron",
          pigmentB: "crimson",
          baseA: 4,
          baseB: 5,
          targetType: "total",
          targetValue: 27,
          expectedA: 12,
          expectedB: 15,
          expectedTotal: 27,
          guideRows: [{ label: "\xD72", a: 8, b: 10 }]
        },
        {
          id: "s3_o2",
          textileName: "Hearthside Cloak",
          pigmentA: "saffron",
          pigmentB: "crimson",
          baseA: 16,
          baseB: 24,
          targetType: "pigmentB",
          targetValue: 6,
          expectedA: 4,
          expectedB: 6,
          expectedTotal: 10,
          guideRows: [{ label: "\xF72", a: 8, b: 12 }]
        },
        {
          id: "s3_o3",
          textileName: "Verdant Altar Cloth",
          pigmentA: "indigo",
          pigmentB: "emerald",
          baseA: 2,
          baseB: 5,
          targetType: "total",
          targetValue: 28,
          expectedA: 8,
          expectedB: 20,
          expectedTotal: 28,
          guideRows: [{ label: "\xD72", a: 4, b: 10 }]
        }
      ],
      royalCommission: {
        id: "s3_royal",
        textileName: "Sovereign Coronation Robe",
        pigmentA: "saffron",
        pigmentB: "crimson",
        baseA: 14,
        baseB: 21,
        targetType: "total",
        targetValue: 25,
        expectedA: 10,
        expectedB: 15,
        expectedTotal: 25,
        guideRows: [{ label: "\xF77", a: 2, b: 3 }],
        isRoyal: true
      }
    },
    {
      shiftNumber: 4,
      title: "Grand Guildmaster",
      orders: [
        {
          id: "s4_o1",
          textileName: "Peacock Pavilion",
          pigmentA: "cobalt",
          pigmentB: "emerald",
          baseA: 3,
          baseB: 7,
          targetType: "total",
          targetValue: 30,
          expectedA: 9,
          expectedB: 21,
          expectedTotal: 30,
          guideRows: [{ label: "\xD72", a: 6, b: 14 }]
        },
        {
          id: "s4_o2",
          textileName: "Gilded Brocade",
          pigmentA: "cobalt",
          pigmentB: "saffron",
          baseA: 18,
          baseB: 12,
          targetType: "pigmentA",
          targetValue: 9,
          expectedA: 9,
          expectedB: 6,
          expectedTotal: 15,
          guideRows: [{ label: "\xF73", a: 6, b: 4 }]
        },
        {
          id: "s4_o3",
          textileName: "Ceremonial Standard",
          pigmentA: "crimson",
          pigmentB: "emerald",
          baseA: 5,
          baseB: 3,
          targetType: "total",
          targetValue: 32,
          expectedA: 20,
          expectedB: 12,
          expectedTotal: 32,
          guideRows: [{ label: "\xD72", a: 10, b: 6 }]
        }
      ],
      royalCommission: {
        id: "s4_royal",
        textileName: "Crown Jewel Tapestry",
        pigmentA: "cobalt",
        pigmentB: "crimson",
        baseA: 20,
        baseB: 15,
        targetType: "total",
        targetValue: 28,
        expectedA: 16,
        expectedB: 12,
        expectedTotal: 28,
        guideRows: [{ label: "\xF75", a: 4, b: 3 }],
        isRoyal: true
      }
    }
  ];
  var MASTER_TEXTILES = [
    "Palace Curtain",
    "Gilded Tapestry",
    "Artisan Mantle",
    "Imperial Banner",
    "Ceremonial Silk",
    "Royal Velvet Trim"
  ];
  var MASTER_PAIRS = [
    ["indigo", "saffron"],
    ["indigo", "crimson"],
    ["saffron", "crimson"],
    ["cobalt", "emerald"],
    ["cobalt", "saffron"],
    ["indigo", "emerald"]
  ];
  var BASE_RATIOS = [
    [2, 3],
    [3, 4],
    [3, 5],
    [4, 5],
    [2, 5],
    [5, 3],
    [3, 7]
  ];
  function getShiftDef(shiftNumber) {
    if (shiftNumber <= SHIFTS.length) {
      return SHIFTS[shiftNumber - 1];
    }
    const seed = shiftNumber * 17;
    const makeOrder = (idx, isRoyal = false) => {
      const pair = MASTER_PAIRS[(seed + idx) % MASTER_PAIRS.length];
      const [unitA, unitB] = BASE_RATIOS[(seed + idx * 3) % BASE_RATIOS.length];
      const scaleDown = idx % 2 === 1 || isRoyal;
      const baseMult = scaleDown ? 3 + (seed + idx) % 3 : 1;
      const targetMult = scaleDown ? 2 + (seed + idx) % 2 : 3 + (seed + idx) % 2;
      const baseA = unitA * baseMult;
      const baseB = unitB * baseMult;
      const expectedA = unitA * targetMult;
      const expectedB = unitB * targetMult;
      const expectedTotal = expectedA + expectedB;
      const targetTypes = ["total", "pigmentA", "pigmentB"];
      const targetType = isRoyal ? "total" : targetTypes[(seed + idx) % 3];
      const targetValue = targetType === "total" ? expectedTotal : targetType === "pigmentA" ? expectedA : expectedB;
      return {
        id: `s${shiftNumber}_${isRoyal ? "royal" : "o" + (idx + 1)}`,
        textileName: isRoyal ? `Royal ${MASTER_TEXTILES[(seed + idx) % MASTER_TEXTILES.length]}` : MASTER_TEXTILES[(seed + idx) % MASTER_TEXTILES.length],
        pigmentA: pair[0],
        pigmentB: pair[1],
        baseA,
        baseB,
        targetType,
        targetValue,
        expectedA,
        expectedB,
        expectedTotal,
        guideRows: scaleDown ? [{ label: `\xF7${baseMult}`, a: unitA, b: unitB }] : [{ label: "\xD72", a: unitA * 2, b: unitB * 2 }],
        isRoyal
      };
    };
    return {
      shiftNumber,
      title: `Grand Guildmaster ${shiftNumber - SHIFTS.length + 1}`,
      orders: [makeOrder(0), makeOrder(1), makeOrder(2)],
      royalCommission: makeOrder(3, true)
    };
  }

  // src/math/ratioLogic.ts
  var PIGMENTS = {
    indigo: {
      id: "indigo",
      name: "Indigo",
      hex: "#283ca8",
      num: 2636968,
      highlightHex: "#6b7ff0"
    },
    saffron: {
      id: "saffron",
      name: "Saffron",
      hex: "#f2b305",
      num: 15905541,
      highlightHex: "#ffe073"
    },
    crimson: {
      id: "crimson",
      name: "Crimson",
      hex: "#c82246",
      num: 13115974,
      highlightHex: "#f56e8c"
    },
    emerald: {
      id: "emerald",
      name: "Emerald",
      hex: "#149456",
      num: 1348694,
      highlightHex: "#5ce09e"
    },
    cobalt: {
      id: "cobalt",
      name: "Cobalt",
      hex: "#1668c4",
      num: 1468612,
      highlightHex: "#63afff"
    }
  };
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
  function simplifyRatio(a, b) {
    if (a <= 0 && b <= 0) return [0, 0];
    if (a <= 0) return [0, 1];
    if (b <= 0) return [1, 0];
    const d = gcd(a, b);
    return [a / d, b / d];
  }
  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    const n = parseInt(clean, 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return "#" + [clamp(r), clamp(g), clamp(b)].map((v) => v.toString(16).padStart(2, "0")).join("");
  }
  function hexToNumber(hex) {
    return parseInt(hex.replace("#", ""), 16);
  }
  function getPairMidpointHex(a, b) {
    const pair = [a, b].sort().join("+");
    switch (pair) {
      case "indigo+saffron":
        return "#1a8666";
      // Jewel Viridian / Peacock Jade
      case "crimson+indigo":
        return "#7b257d";
      // Royal Amethyst
      case "crimson+saffron":
        return "#e66712";
      // Sunburst Amber
      case "emerald+indigo":
        return "#156a88";
      // Deep Cerulean Teal
      case "cobalt+emerald":
        return "#12858f";
      // Aegean Turquoise
      case "crimson+emerald":
        return "#8a5228";
      // Imperial Bronze-Garnet
      case "cobalt+saffron":
        return "#22965c";
      // Mediterranean Malachite
      case "cobalt+crimson":
        return "#6d3094";
      // Sovereign Violet
      default:
        return "#5c6b73";
    }
  }
  function mixPigmentColors(pigmentA, pigmentB, amountA, amountB) {
    const total = amountA + amountB;
    if (total <= 0) {
      return { hex: "#4a3525", num: 4863269 };
    }
    const fracB = Math.max(0, Math.min(1, amountB / total));
    const rgbA = hexToRgb(PIGMENTS[pigmentA].hex);
    const rgbB = hexToRgb(PIGMENTS[pigmentB].hex);
    const rgbMid = hexToRgb(getPairMidpointHex(pigmentA, pigmentB));
    let r;
    let g;
    let b;
    if (fracB <= 0.5) {
      const t = fracB * 2;
      r = rgbA[0] + (rgbMid[0] - rgbA[0]) * t;
      g = rgbA[1] + (rgbMid[1] - rgbA[1]) * t;
      b = rgbA[2] + (rgbMid[2] - rgbA[2]) * t;
    } else {
      const t = (fracB - 0.5) * 2;
      r = rgbMid[0] + (rgbB[0] - rgbMid[0]) * t;
      g = rgbMid[1] + (rgbB[1] - rgbMid[1]) * t;
      b = rgbMid[2] + (rgbB[2] - rgbMid[2]) * t;
    }
    const hex = rgbToHex(r, g, b);
    return { hex, num: hexToNumber(hex) };
  }
  function evaluateBatch(order, pouredA, pouredB, rinsesThisOrder) {
    const nameA = PIGMENTS[order.pigmentA].name;
    const nameB = PIGMENTS[order.pigmentB].name;
    const pouredTotal = pouredA + pouredB;
    const targetColor = mixPigmentColors(
      order.pigmentA,
      order.pigmentB,
      order.baseA,
      order.baseB
    );
    const pouredColor = mixPigmentColors(
      order.pigmentA,
      order.pigmentB,
      pouredA,
      pouredB
    );
    const [sBaseA, sBaseB] = simplifyRatio(order.baseA, order.baseB);
    const [sPourA, sPourB] = simplifyRatio(pouredA, pouredB);
    const simplifiedBase = `${sBaseA} : ${sBaseB}`;
    const simplifiedPoured = `${sPourA} : ${sPourB}`;
    const isRatioEquivalent = pouredA > 0 && pouredB > 0 && pouredA * order.baseB === pouredB * order.baseA;
    const matchesVolume = pouredA === order.expectedA && pouredB === order.expectedB;
    if (isRatioEquivalent && matchesVolume) {
      const baseStars = rinsesThisOrder === 0 ? 3 : rinsesThisOrder === 1 ? 2 : 1;
      const starsEarned = order.isRoyal ? baseStars + 2 : baseStars;
      return {
        status: "perfect",
        pouredA,
        pouredB,
        pouredTotal,
        expectedA: order.expectedA,
        expectedB: order.expectedB,
        expectedTotal: order.expectedTotal,
        targetColorHex: targetColor.hex,
        pouredColorHex: pouredColor.hex,
        targetColorNum: targetColor.num,
        pouredColorNum: pouredColor.num,
        title: order.isRoyal ? "Royal Shade Perfected!" : "Perfect Equivalent Ratio!",
        message: `${pouredA} : ${pouredB} simplifies to ${simplifiedBase} and fills the exact ${order.expectedTotal} L vat.`,
        starsEarned,
        simplifiedBase,
        simplifiedPoured
      };
    }
    if (isRatioEquivalent && !matchesVolume) {
      const tooSmall = pouredTotal < order.expectedTotal;
      const scaleHint = tooSmall ? `Scale both parts UP to reach ${order.expectedTotal} L.` : `Scale both parts DOWN to reach ${order.expectedTotal} L.`;
      return {
        status: "wrong_volume",
        pouredA,
        pouredB,
        pouredTotal,
        expectedA: order.expectedA,
        expectedB: order.expectedB,
        expectedTotal: order.expectedTotal,
        targetColorHex: targetColor.hex,
        pouredColorHex: pouredColor.hex,
        targetColorNum: targetColor.num,
        pouredColorNum: pouredColor.num,
        title: tooSmall ? "Right Shade, Vat Underfilled!" : "Right Shade, Too Much Dye!",
        message: `Your ratio ${pouredA}:${pouredB} matches ${simplifiedBase}, but total volume is ${pouredTotal} L instead of ${order.expectedTotal} L. ${scaleHint}`,
        starsEarned: 0,
        simplifiedBase,
        simplifiedPoured
      };
    }
    let reason = "";
    if (pouredA === 0 || pouredB === 0) {
      const missing = pouredA === 0 ? nameA : nameB;
      reason = `Missing ${missing}! Both pigments are needed for a ${order.baseA}:${order.baseB} ratio.`;
    } else {
      const crossDiff = pouredA * order.baseB - pouredB * order.baseA;
      if (crossDiff > 0) {
        reason = `Too much ${nameA}! Expected ${simplifiedBase}, poured ${pouredA}:${pouredB} (${simplifiedPoured}). Multiply or divide both parts by the same factor.`;
      } else {
        reason = `Too much ${nameB}! Expected ${simplifiedBase}, poured ${pouredA}:${pouredB} (${simplifiedPoured}). Multiply or divide both parts by the same factor.`;
      }
    }
    return {
      status: "off_ratio",
      pouredA,
      pouredB,
      pouredTotal,
      expectedA: order.expectedA,
      expectedB: order.expectedB,
      expectedTotal: order.expectedTotal,
      targetColorHex: targetColor.hex,
      pouredColorHex: pouredColor.hex,
      targetColorNum: targetColor.num,
      pouredColorNum: pouredColor.num,
      title: "Shade Off-Spec \u2014 Batch Fizzed!",
      message: reason,
      starsEarned: 0,
      simplifiedBase,
      simplifiedPoured
    };
  }

  // src/scenes/WorkbenchScene.ts
  var WorkbenchScene = class extends import_phaser.default.Scene {
    soundCtrl;
    callbacks;
    // Game state
    screen = "title";
    shiftNumber = 1;
    orderIndex = 0;
    isRoyalOrder = false;
    currentOrder;
    stars = 0;
    streak = 0;
    rinsesThisOrder = 0;
    rinsesThisShift = 0;
    shiftStarsEarned = 0;
    amountA = 2;
    amountB = 3;
    vatPhase = "idle";
    lastEvaluation = null;
    // Display objects
    bgImage;
    vatSprite;
    beakerASprite;
    beakerBSprite;
    textileSprite;
    royalScrollSprite;
    liquidGraphics;
    beakerLiquidGraphics;
    fxGraphics;
    vatLabelText;
    beakerALabelText;
    beakerBLabelText;
    swatchLabelText;
    // Layout anchors
    vatPos = { x: 340, y: 420, scale: 0.72 };
    beakerAPos = { x: 180, y: 230, scale: 0.52 };
    beakerBPos = { x: 500, y: 230, scale: 0.52 };
    textilePos = { x: 140, y: 470, scale: 0.44 };
    scrollPos = { x: 530, y: 475, scale: 0.42 };
    // Animation state
    elapsedTime = 0;
    pourProgress = 0;
    rinseProgress = 0;
    vatFillRatio = 0.65;
    // Shimmering demo liquid on title screen
    vatColorNum = 1738342;
    beakerATilt = 0;
    beakerBTilt = 0;
    pendingEval = null;
    dustMotes = [];
    fxParticles = [];
    resizeHandler;
    unlockedPigments = /* @__PURE__ */ new Set(["indigo", "saffron"]);
    constructor() {
      super({ key: "WorkbenchScene" });
    }
    configure(soundCtrl, callbacks) {
      this.soundCtrl = soundCtrl;
      this.callbacks = callbacks;
    }
    init() {
      this.vatPhase = "idle";
      this.pourProgress = 0;
      this.rinseProgress = 0;
      this.beakerATilt = 0;
      this.beakerBTilt = 0;
      this.fxParticles = [];
      this.lastEvaluation = null;
      this.pendingEval = null;
    }
    preload() {
      this.load.image("workbench_bg", "assets/backgrounds/workbench.png");
      this.load.image("copper_vat", "assets/sprites/copper_vat.png");
      this.load.image("ceramic_vessel", "assets/sprites/ceramic_vessel.png");
      this.load.image("textile_swatch", "assets/sprites/textile_swatch.png");
      this.load.image("royal_scroll", "assets/sprites/royal_scroll.png");
    }
    create() {
      this.bgImage = this.add.image(0, 0, "workbench_bg").setOrigin(0.5, 0.5);
      this.textileSprite = this.add.image(0, 0, "textile_swatch").setOrigin(0.5, 0.5);
      this.royalScrollSprite = this.add.image(0, 0, "royal_scroll").setOrigin(0.5, 0.5).setVisible(false);
      this.vatSprite = this.add.image(0, 0, "copper_vat").setOrigin(0.5, 0.5);
      this.liquidGraphics = this.add.graphics();
      this.beakerASprite = this.add.image(0, 0, "ceramic_vessel").setOrigin(0.5, 0.5).setInteractive({ useHandCursor: true });
      this.beakerBSprite = this.add.image(0, 0, "ceramic_vessel").setOrigin(0.5, 0.5).setFlipX(true).setInteractive({ useHandCursor: true });
      this.beakerLiquidGraphics = this.add.graphics();
      this.fxGraphics = this.add.graphics();
      const labelStyle = {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        color: "#fff8ea",
        backgroundColor: "#3a2011dd",
        padding: { left: 10, right: 10, top: 4, bottom: 4 }
      };
      this.vatLabelText = this.add.text(0, 0, "Vat: 0 / 15 L", labelStyle).setOrigin(0.5, 0.5);
      this.beakerALabelText = this.add.text(0, 0, "Indigo: 2 L", labelStyle).setOrigin(0.5, 0.5);
      this.beakerBLabelText = this.add.text(0, 0, "Saffron: 3 L", labelStyle).setOrigin(0.5, 0.5);
      this.swatchLabelText = this.add.text(0, 0, "Silk Bolt", {
        ...labelStyle,
        fontSize: "13px"
      }).setOrigin(0.5, 0.5);
      this.beakerASprite.on("pointerdown", () => {
        if (this.screen === "playing" && this.vatPhase === "idle") {
          this.adjustAmount("A", 1);
        }
      });
      this.beakerBSprite.on("pointerdown", () => {
        if (this.screen === "playing" && this.vatPhase === "idle") {
          this.adjustAmount("B", 1);
        }
      });
      this.dustMotes = [];
      for (let i = 0; i < 24; i++) {
        this.dustMotes.push({
          x: Math.random() * this.scale.width,
          y: Math.random() * this.scale.height,
          r: 1.5 + Math.random() * 2.4,
          vx: 4 + Math.random() * 8,
          vy: -3 - Math.random() * 5,
          alpha: 0.25 + Math.random() * 0.45,
          phase: Math.random() * Math.PI * 2
        });
      }
      this.loadOrder(1, 0, false);
      this.vatFillRatio = 0.72;
      this.vatColorNum = mixPigmentColors("indigo", "saffron", 2, 3).num;
      this.applyLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.callbacks?.onReady();
    }
    applyLayout(w, h) {
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const ledgerWidth = w <= 900 ? Math.min(380, w * 0.48) : Math.min(430, w * 0.42);
      const stageW = Math.max(260, w - ledgerWidth - 16);
      const stageCenterX = stageW * 0.5;
      const topSafe = h < 480 ? 52 : 70;
      const stageH = h - topSafe;
      const unit = Math.min(stageW / 620, stageH / 540);
      const vatScale = import_phaser.default.Math.Clamp(unit * 0.74, 0.36, 0.88);
      const beakerScale = import_phaser.default.Math.Clamp(unit * 0.48, 0.24, 0.58);
      const swatchScale = import_phaser.default.Math.Clamp(unit * 0.38, 0.2, 0.46);
      const vatY = topSafe + stageH * 0.56;
      const beakerY = topSafe + stageH * 0.25;
      const beakerSpread = Math.min(stageW * 0.29, 200 * unit);
      this.vatPos = { x: stageCenterX, y: vatY, scale: vatScale };
      this.beakerAPos = { x: stageCenterX - beakerSpread, y: beakerY, scale: beakerScale };
      this.beakerBPos = { x: stageCenterX + beakerSpread, y: beakerY, scale: beakerScale };
      this.textilePos = {
        x: Math.max(58, stageCenterX - beakerSpread * 1.15),
        y: Math.min(h - 70, vatY + 62 * unit),
        scale: swatchScale
      };
      this.scrollPos = {
        x: Math.min(stageW - 60, stageCenterX + beakerSpread * 1.12),
        y: Math.min(h - 70, vatY + 58 * unit),
        scale: swatchScale * 0.95
      };
      this.vatSprite.setPosition(this.vatPos.x, this.vatPos.y).setScale(this.vatPos.scale);
      this.beakerASprite.setPosition(this.beakerAPos.x, this.beakerAPos.y).setScale(this.beakerAPos.scale);
      this.beakerBSprite.setPosition(this.beakerBPos.x, this.beakerBPos.y).setScale(this.beakerBPos.scale);
      this.textileSprite.setPosition(this.textilePos.x, this.textilePos.y).setScale(this.textilePos.scale);
      this.royalScrollSprite.setPosition(this.scrollPos.x, this.scrollPos.y).setScale(this.scrollPos.scale);
      const fontSize = h < 480 ? "12px" : "14px";
      this.vatLabelText.setFontSize(fontSize).setPosition(this.vatPos.x, this.vatPos.y + 185 * vatScale);
      this.beakerALabelText.setFontSize(fontSize).setPosition(this.beakerAPos.x, this.beakerAPos.y + 215 * beakerScale);
      this.beakerBLabelText.setFontSize(fontSize).setPosition(this.beakerBPos.x, this.beakerBPos.y + 215 * beakerScale);
      this.swatchLabelText.setFontSize(h < 480 ? "11px" : "12px").setPosition(this.textilePos.x, this.textilePos.y + 195 * swatchScale);
    }
    startGame(savedHighestShift) {
      this.soundCtrl.unlockAndStartBgm();
      this.screen = "playing";
      this.shiftNumber = 1;
      this.stars = 0;
      this.streak = 0;
      this.rinsesThisShift = 0;
      this.shiftStarsEarned = 0;
      if (savedHighestShift && savedHighestShift > 1) {
      }
      this.loadOrder(1, 0, false);
      this.vatFillRatio = 0;
      this.emitState();
    }
    loadOrder(shiftNum, orderIdx, royal) {
      const shiftDef = getShiftDef(shiftNum);
      this.shiftNumber = shiftNum;
      this.orderIndex = orderIdx;
      this.isRoyalOrder = royal;
      this.currentOrder = royal ? shiftDef.royalCommission : shiftDef.orders[orderIdx];
      this.rinsesThisOrder = 0;
      this.amountA = this.currentOrder.baseA;
      this.amountB = this.currentOrder.baseB;
      this.vatPhase = "idle";
      this.vatFillRatio = 0;
      this.pourProgress = 0;
      this.rinseProgress = 0;
      this.beakerATilt = 0;
      this.beakerBTilt = 0;
      this.lastEvaluation = null;
      this.pendingEval = null;
      this.fxParticles = [];
      if (this.textileSprite) {
        this.textileSprite.clearTint();
      }
      if (this.royalScrollSprite) {
        this.royalScrollSprite.setVisible(royal);
      }
      this.updateCanvasLabels();
    }
    adjustAmount(which, delta) {
      if (this.screen !== "playing" || this.vatPhase !== "idle") return;
      if (which === "A") {
        this.amountA = import_phaser.default.Math.Clamp(this.amountA + delta, 0, 48);
      } else {
        this.amountB = import_phaser.default.Math.Clamp(this.amountB + delta, 0, 48);
      }
      this.soundCtrl.playClink(which === "A" ? 1 : 1.14);
      this.updateCanvasLabels();
      this.emitState();
    }
    setAmounts(a, b) {
      if (this.vatPhase !== "idle") return;
      this.amountA = import_phaser.default.Math.Clamp(Math.round(a), 0, 48);
      this.amountB = import_phaser.default.Math.Clamp(Math.round(b), 0, 48);
      this.soundCtrl.playClink(1.06);
      this.updateCanvasLabels();
      this.emitState();
    }
    applyScaleFactor(factor) {
      if (this.screen !== "playing" || this.vatPhase !== "idle") return;
      const nextA = this.currentOrder.baseA * factor;
      const nextB = this.currentOrder.baseB * factor;
      if (Number.isInteger(nextA) && Number.isInteger(nextB) && nextA >= 1 && nextB >= 1 && nextA <= 48 && nextB <= 48) {
        this.amountA = nextA;
        this.amountB = nextB;
        this.soundCtrl.playClink(factor >= 1 ? 1.18 : 0.92);
        this.updateCanvasLabels();
        this.emitState();
      } else {
        const roundedA = Math.max(1, Math.round(nextA));
        const roundedB = Math.max(1, Math.round(nextB));
        this.amountA = import_phaser.default.Math.Clamp(roundedA, 1, 48);
        this.amountB = import_phaser.default.Math.Clamp(roundedB, 1, 48);
        this.soundCtrl.playClink(0.84);
        this.updateCanvasLabels();
        this.emitState();
      }
    }
    triggerPour() {
      if (this.screen !== "playing" || this.vatPhase !== "idle") return;
      if (this.amountA + this.amountB <= 0) return;
      this.vatPhase = "pouring";
      this.pourProgress = 0;
      this.pendingEval = evaluateBatch(
        this.currentOrder,
        this.amountA,
        this.amountB,
        this.rinsesThisOrder
      );
      this.vatColorNum = this.pendingEval.pouredColorNum;
      this.soundCtrl.playPour();
      this.emitState();
    }
    triggerRinse() {
      if (this.screen !== "playing" || this.vatPhase !== "botched" && this.vatPhase !== "idle") {
        return;
      }
      this.vatPhase = "rinsing";
      this.rinseProgress = 0;
      this.lastEvaluation = null;
      this.soundCtrl.playRinse();
      this.emitState();
    }
    advanceOrder() {
      if (this.screen !== "playing" || this.vatPhase !== "matched") return;
      const shiftDef = getShiftDef(this.shiftNumber);
      if (this.isRoyalOrder) {
        if (shiftDef.unlockPigment) {
          this.unlockedPigments.add(shiftDef.unlockPigment);
        }
        this.callbacks?.onSaveProgress({
          bestStars: this.stars,
          highestShift: this.shiftNumber + 1,
          unlockedPigments: Array.from(this.unlockedPigments)
        });
        this.callbacks?.onShiftComplete(
          this.shiftNumber,
          this.shiftStarsEarned,
          shiftDef.unlockPigment,
          true
        );
        return;
      }
      if (this.orderIndex + 1 < shiftDef.orders.length) {
        this.loadOrder(this.shiftNumber, this.orderIndex + 1, false);
        this.emitState();
      } else {
        if (this.rinsesThisShift === 0) {
          this.soundCtrl.playFanfare();
          this.callbacks?.onRoyalPrompt(this.shiftNumber, shiftDef.royalCommission);
        } else {
          if (shiftDef.unlockPigment) {
            this.unlockedPigments.add(shiftDef.unlockPigment);
          }
          this.callbacks?.onSaveProgress({
            bestStars: this.stars,
            highestShift: this.shiftNumber + 1,
            unlockedPigments: Array.from(this.unlockedPigments)
          });
          this.callbacks?.onShiftComplete(
            this.shiftNumber,
            this.shiftStarsEarned,
            shiftDef.unlockPigment,
            false
          );
        }
      }
    }
    beginRoyalCommission() {
      this.loadOrder(this.shiftNumber, 3, true);
      this.emitState();
    }
    beginNextShift() {
      this.rinsesThisShift = 0;
      this.shiftStarsEarned = 0;
      this.loadOrder(this.shiftNumber + 1, 0, false);
      this.emitState();
    }
    stepSimulation(dtSeconds) {
      this.elapsedTime += dtSeconds;
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      for (const m of this.dustMotes) {
        m.x += m.vx * dtSeconds;
        m.y += m.vy * dtSeconds;
        if (m.x > w + 10) m.x = -10;
        if (m.y < -10) m.y = h + 10;
      }
      if (this.vatPhase === "pouring" && this.pendingEval) {
        this.pourProgress = Math.min(1, this.pourProgress + dtSeconds / 0.85);
        const ease = Math.sin(this.pourProgress * Math.PI);
        this.beakerATilt = ease * 0.56;
        this.beakerBTilt = -ease * 0.56;
        const targetFill = import_phaser.default.Math.Clamp(
          (this.amountA + this.amountB) / Math.max(1, this.currentOrder.expectedTotal),
          0.18,
          1.15
        );
        this.vatFillRatio = import_phaser.default.Math.Linear(0, Math.min(1, targetFill), this.pourProgress);
        const liveLiters = Math.round((this.amountA + this.amountB) * this.pourProgress);
        this.vatLabelText.setText(`Vat: ${liveLiters} / ${this.currentOrder.expectedTotal} L`);
        if (Math.random() < 0.45) {
          this.fxParticles.push({
            kind: "bubble",
            x: this.vatPos.x + (Math.random() - 0.5) * 90 * this.vatPos.scale,
            y: this.vatPos.y - 14 * this.vatPos.scale + (Math.random() - 0.5) * 26 * this.vatPos.scale,
            vx: (Math.random() - 0.5) * 26,
            vy: -20 - Math.random() * 28,
            r: 3 + Math.random() * 4,
            alpha: 0.85,
            life: 0,
            maxLife: 0.45 + Math.random() * 0.25,
            color: this.vatColorNum
          });
        }
        if (this.pourProgress >= 1) {
          this.beakerATilt = 0;
          this.beakerBTilt = 0;
          this.completePourEvaluation(this.pendingEval);
          this.pendingEval = null;
        }
      }
      if (this.vatPhase === "rinsing") {
        this.rinseProgress = Math.min(1, this.rinseProgress + dtSeconds / 0.48);
        this.vatFillRatio = Math.max(0, 1 - this.rinseProgress);
        this.vatColorNum = 5945292;
        if (this.rinseProgress >= 1) {
          this.vatPhase = "idle";
          this.vatFillRatio = 0;
          this.updateCanvasLabels();
          this.emitState();
        }
      }
      if (this.vatPhase === "botched" && Math.random() < 0.28) {
        this.fxParticles.push({
          kind: "smoke",
          x: this.vatPos.x + (Math.random() - 0.5) * 110 * this.vatPos.scale,
          y: this.vatPos.y - 20 * this.vatPos.scale,
          vx: (Math.random() - 0.5) * 24,
          vy: -42 - Math.random() * 35,
          r: 10 + Math.random() * 14,
          alpha: 0.62,
          life: 0,
          maxLife: 1 + Math.random() * 0.45,
          color: 14208962
        });
      }
      if (this.vatPhase === "matched" && Math.random() < 0.16) {
        this.fxParticles.push({
          kind: "sparkle",
          x: this.vatPos.x + (Math.random() - 0.5) * 140 * this.vatPos.scale,
          y: this.vatPos.y - 22 * this.vatPos.scale + (Math.random() - 0.5) * 40 * this.vatPos.scale,
          vx: (Math.random() - 0.5) * 18,
          vy: -24 - Math.random() * 24,
          r: 3 + Math.random() * 3.5,
          alpha: 1,
          life: 0,
          maxLife: 0.75 + Math.random() * 0.35,
          color: 16770180
        });
      }
      for (let i = this.fxParticles.length - 1; i >= 0; i--) {
        const p = this.fxParticles[i];
        p.life += dtSeconds;
        if (p.life >= p.maxLife) {
          this.fxParticles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dtSeconds;
        p.y += p.vy * dtSeconds;
        if (p.kind === "smoke") {
          p.r += 14 * dtSeconds;
        }
        p.alpha = 1 - p.life / p.maxLife;
      }
      this.beakerASprite.setRotation(this.beakerATilt);
      this.beakerBSprite.setRotation(this.beakerBTilt);
      this.renderDynamicLiquidsAndFx();
    }
    completePourEvaluation(evalResult) {
      this.lastEvaluation = evalResult;
      if (evalResult.status === "perfect") {
        this.vatPhase = "matched";
        this.stars += evalResult.starsEarned;
        this.shiftStarsEarned += evalResult.starsEarned;
        this.streak += 1;
        this.soundCtrl.playChime();
        this.textileSprite.setTint(evalResult.targetColorNum);
        for (let i = 0; i < 22; i++) {
          const angle = Math.PI * 2 * i / 22;
          const speed = 45 + Math.random() * 70;
          this.fxParticles.push({
            kind: "sparkle",
            x: this.vatPos.x,
            y: this.vatPos.y - 20 * this.vatPos.scale,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 30,
            r: 4 + Math.random() * 4,
            alpha: 1,
            life: 0,
            maxLife: 0.8 + Math.random() * 0.4,
            color: i % 2 === 0 ? 16770431 : 16777215
          });
        }
        this.callbacks?.onSaveProgress({ bestStars: this.stars });
      } else {
        this.vatPhase = "botched";
        this.rinsesThisOrder += 1;
        this.rinsesThisShift += 1;
        this.streak = 0;
        this.soundCtrl.playFizz();
        for (let i = 0; i < 14; i++) {
          this.fxParticles.push({
            kind: "smoke",
            x: this.vatPos.x + (Math.random() - 0.5) * 100 * this.vatPos.scale,
            y: this.vatPos.y - 20 * this.vatPos.scale,
            vx: (Math.random() - 0.5) * 45,
            vy: -55 - Math.random() * 55,
            r: 12 + Math.random() * 14,
            alpha: 0.85,
            life: 0,
            maxLife: 0.9 + Math.random() * 0.5,
            color: evalResult.status === "wrong_volume" ? 15261384 : 13090738
          });
        }
      }
      this.updateCanvasLabels();
      this.emitState();
    }
    updateCanvasLabels() {
      if (!this.vatLabelText || !this.currentOrder) return;
      const pA = PIGMENTS[this.currentOrder.pigmentA];
      const pB = PIGMENTS[this.currentOrder.pigmentB];
      const pouredTotal = this.vatPhase === "idle" ? 0 : this.amountA + this.amountB;
      this.vatLabelText.setText(
        `Vat: ${pouredTotal} / ${this.currentOrder.expectedTotal} L`
      );
      this.beakerALabelText.setText(`${pA.name}: ${this.amountA} L`);
      this.beakerBLabelText.setText(`${pB.name}: ${this.amountB} L`);
      this.swatchLabelText.setText(this.currentOrder.textileName);
    }
    renderDynamicLiquidsAndFx() {
      this.liquidGraphics.clear();
      this.beakerLiquidGraphics.clear();
      this.fxGraphics.clear();
      const pA = PIGMENTS[this.currentOrder.pigmentA];
      const pB = PIGMENTS[this.currentOrder.pigmentB];
      const maxRef = Math.max(
        12,
        Math.ceil(Math.max(this.currentOrder.expectedA, this.currentOrder.expectedB) * 1.25),
        this.amountA,
        this.amountB
      );
      this.drawBeakerLiquid(
        this.beakerAPos.x,
        this.beakerAPos.y,
        this.beakerAPos.scale,
        this.beakerATilt,
        this.amountA / maxRef,
        pA.num,
        false
      );
      this.drawBeakerLiquid(
        this.beakerBPos.x,
        this.beakerBPos.y,
        this.beakerBPos.scale,
        this.beakerBTilt,
        this.amountB / maxRef,
        pB.num,
        true
      );
      if (this.vatFillRatio > 0.01) {
        const vs = this.vatPos.scale;
        const cx = this.vatPos.x;
        const cy = this.vatPos.y - (2 + this.vatFillRatio * 20) * vs;
        const rx = (146 + this.vatFillRatio * 24) * vs;
        const ry = (66 + this.vatFillRatio * 14) * vs;
        this.liquidGraphics.fillStyle(1707270, 0.35);
        this.liquidGraphics.fillEllipse(cx, cy + 4 * vs, rx * 2.02, ry * 2.02);
        this.liquidGraphics.fillStyle(this.vatColorNum, 0.94);
        this.liquidGraphics.fillEllipse(cx, cy, rx * 2, ry * 2);
        const ripplePulse = (Math.sin(this.elapsedTime * 3.4) + 1) * 0.5;
        this.liquidGraphics.lineStyle(2.5 * vs, 16777215, 0.24 + ripplePulse * 0.14);
        this.liquidGraphics.strokeEllipse(
          cx,
          cy,
          rx * (1.15 + ripplePulse * 0.25),
          ry * (1.15 + ripplePulse * 0.25)
        );
        this.liquidGraphics.lineStyle(2 * vs, 16774614, 0.22);
        this.liquidGraphics.strokeEllipse(
          cx,
          cy,
          rx * (0.62 + (1 - ripplePulse) * 0.24),
          ry * (0.62 + (1 - ripplePulse) * 0.24)
        );
        this.liquidGraphics.fillStyle(16777215, 0.24);
        this.liquidGraphics.fillEllipse(cx - rx * 0.32, cy - ry * 0.24, rx * 0.72, ry * 0.34);
      }
      if (this.vatPhase === "pouring" && this.pourProgress > 0.12 && this.pourProgress < 0.9) {
        const vs = this.vatPos.scale;
        const targetX = this.vatPos.x;
        const targetY = this.vatPos.y - 16 * vs;
        const startAX = this.beakerAPos.x + 86 * this.beakerAPos.scale;
        const startAY = this.beakerAPos.y - 36 * this.beakerAPos.scale;
        const startBX = this.beakerBPos.x - 86 * this.beakerBPos.scale;
        const startBY = this.beakerBPos.y - 36 * this.beakerBPos.scale;
        const streamWidth = Math.max(5, 11 * vs);
        if (this.amountA > 0) {
          this.drawPourArc(startAX, startAY, targetX - 16 * vs, targetY, pA.num, streamWidth);
        }
        if (this.amountB > 0) {
          this.drawPourArc(startBX, startBY, targetX + 16 * vs, targetY, pB.num, streamWidth);
        }
      }
      for (const m of this.dustMotes) {
        const tw = 0.65 + 0.35 * Math.sin(this.elapsedTime * 2.2 + m.phase);
        this.fxGraphics.fillStyle(16771509, m.alpha * tw);
        this.fxGraphics.fillCircle(m.x, m.y, m.r);
      }
      for (const p of this.fxParticles) {
        if (p.kind === "smoke") {
          this.fxGraphics.fillStyle(p.color, p.alpha * 0.58);
          this.fxGraphics.fillCircle(p.x, p.y, p.r);
        } else if (p.kind === "sparkle") {
          this.fxGraphics.fillStyle(p.color, p.alpha);
          this.fxGraphics.fillCircle(p.x, p.y, p.r);
          this.fxGraphics.fillStyle(16777215, p.alpha * 0.9);
          this.fxGraphics.fillCircle(p.x, p.y, p.r * 0.45);
        } else {
          this.fxGraphics.fillStyle(p.color, p.alpha * 0.85);
          this.fxGraphics.fillCircle(p.x, p.y, p.r);
          this.fxGraphics.lineStyle(1, 16777215, p.alpha * 0.65);
          this.fxGraphics.strokeCircle(p.x, p.y, p.r);
        }
      }
    }
    drawBeakerLiquid(cx, cy, scale, tiltRad, fillFraction, colorNum, flipped) {
      const clamped = import_phaser.default.Math.Clamp(fillFraction, 0, 1);
      if (clamped <= 0.01) return;
      const pourShrink = this.vatPhase === "pouring" ? 1 - this.pourProgress * 0.72 : 1;
      const f = clamped * pourShrink;
      if (f <= 0.02) return;
      const liquidW = 148 * scale;
      const maxLiquidH = 210 * scale;
      const liquidH = Math.max(20 * scale, maxLiquidH * f);
      const offsetX = (flipped ? 8 : -8) * scale + Math.sin(tiltRad) * 18 * scale;
      const bottomY = cy + 148 * scale;
      const topY = bottomY - liquidH;
      this.beakerLiquidGraphics.fillStyle(colorNum, 0.74);
      this.beakerLiquidGraphics.fillRoundedRect(
        cx + offsetX - liquidW * 0.5,
        topY,
        liquidW,
        liquidH,
        14 * scale
      );
      this.beakerLiquidGraphics.fillStyle(colorNum, 0.92);
      this.beakerLiquidGraphics.fillEllipse(cx + offsetX, topY + 2 * scale, liquidW, 24 * scale);
      this.beakerLiquidGraphics.fillStyle(16777215, 0.34);
      this.beakerLiquidGraphics.fillEllipse(
        cx + offsetX - liquidW * 0.2,
        topY + 2 * scale,
        liquidW * 0.36,
        9 * scale
      );
    }
    drawPourArc(x0, y0, x2, y2, colorNum, width) {
      const ctrlX = (x0 + x2) * 0.5;
      const ctrlY = Math.min(y0, y2) - 24;
      this.fxGraphics.lineStyle(width, colorNum, 0.92);
      this.fxGraphics.beginPath();
      this.fxGraphics.moveTo(x0, y0);
      const steps = 12;
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const inv = 1 - t;
        const px = inv * inv * x0 + 2 * inv * t * ctrlX + t * t * x2;
        const py = inv * inv * y0 + 2 * inv * t * ctrlY + t * t * y2;
        this.fxGraphics.lineTo(px, py);
      }
      this.fxGraphics.strokePath();
      this.fxGraphics.lineStyle(width * 0.35, 16777215, 0.45);
      this.fxGraphics.beginPath();
      this.fxGraphics.moveTo(x0, y0);
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const inv = 1 - t;
        const px = inv * inv * x0 + 2 * inv * t * ctrlX + t * t * x2;
        const py = inv * inv * y0 + 2 * inv * t * ctrlY + t * t * y2;
        this.fxGraphics.lineTo(px, py);
      }
      this.fxGraphics.strokePath();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    getStateSnapshot() {
      const shiftDef = getShiftDef(this.shiftNumber);
      return {
        screen: this.screen,
        shift: this.shiftNumber,
        orderIndex: this.orderIndex,
        totalOrdersInShift: shiftDef.orders.length,
        isRoyal: this.isRoyalOrder,
        score: this.stars * 100,
        stars: this.stars,
        streak: this.streak,
        rinsesThisOrder: this.rinsesThisOrder,
        rinsesThisShift: this.rinsesThisShift,
        amountA: this.amountA,
        amountB: this.amountB,
        vatPhase: this.vatPhase,
        lives: 3,
        player: {
          x: Math.round(this.vatPos.x),
          y: Math.round(this.vatPos.y)
        }
      };
    }
    emitState() {
      this.callbacks?.onStateChange(
        this.getStateSnapshot(),
        this.currentOrder,
        this.lastEvaluation
      );
    }
  };

  // src/ui/WorkbenchUI.ts
  var WorkbenchUI = class {
    soundCtrl;
    actions;
    modalMode = "none";
    // Cached DOM references
    titleOverlay = document.getElementById("title-overlay");
    startBtn = document.getElementById("start-btn");
    hudBar = document.getElementById("hud-bar");
    workspaceGrid = document.getElementById("workspace-grid");
    hudShift = document.getElementById("hud-shift");
    hudOrder = document.getElementById("hud-order");
    hudStars = document.getElementById("hud-stars");
    hudStreak = document.getElementById("hud-streak");
    muteBtn = document.getElementById("mute-btn");
    ledgerPanel = document.getElementById("ledger-panel");
    orderKicker = document.getElementById("order-kicker");
    orderTitle = document.getElementById("order-title");
    targetChipDot = document.getElementById("target-chip-dot");
    orderGoalBanner = document.getElementById("order-goal-banner");
    thDotA = document.getElementById("th-dot-a");
    thNameA = document.getElementById("th-name-a");
    thDotB = document.getElementById("th-dot-b");
    thNameB = document.getElementById("th-name-b");
    tableBody = document.getElementById("ratio-table-body");
    ctrlDotA = document.getElementById("ctrl-dot-a");
    ctrlNameA = document.getElementById("ctrl-name-a");
    ctrlValA = document.getElementById("ctrl-val-a");
    ctrlDotB = document.getElementById("ctrl-dot-b");
    ctrlNameB = document.getElementById("ctrl-name-b");
    ctrlValB = document.getElementById("ctrl-val-b");
    primaryBtn = document.getElementById("primary-action-btn");
    shadeReadout = document.getElementById("shade-readout");
    readoutTitle = document.getElementById("readout-title");
    readoutStars = document.getElementById("readout-stars");
    swatchTarget = document.getElementById("swatch-target");
    swatchTargetRatio = document.getElementById("swatch-target-ratio");
    swatchYours = document.getElementById("swatch-yours");
    swatchYoursRatio = document.getElementById("swatch-yours-ratio");
    readoutMsg = document.getElementById("readout-msg");
    modalOverlay = document.getElementById("modal-overlay");
    modalCard = document.getElementById("modal-card");
    modalBadge = document.getElementById("modal-badge");
    modalTitle = document.getElementById("modal-title");
    modalUnlock = document.getElementById("modal-unlock");
    modalBody = document.getElementById("modal-body");
    modalCtaBtn = document.getElementById("modal-cta-btn");
    currentVatPhase = "idle";
    constructor(soundCtrl, actions) {
      this.soundCtrl = soundCtrl;
      this.actions = actions;
      this.bindEvents();
      this.updateMuteLabel();
    }
    markReady() {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "Begin Shift";
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        if (this.startBtn.disabled) return;
        this.titleOverlay.classList.add("hidden");
        this.hudBar.classList.remove("hidden");
        this.workspaceGrid.classList.remove("hidden");
        this.actions.onStart();
        this.updateMuteLabel();
      });
      this.muteBtn.addEventListener("click", () => {
        this.soundCtrl.toggleMute();
        this.updateMuteLabel();
      });
      document.getElementById("btn-a-minus")?.addEventListener("click", () => this.actions.onAdjust("A", -1));
      document.getElementById("btn-a-plus")?.addEventListener("click", () => this.actions.onAdjust("A", 1));
      document.getElementById("btn-a-minus5")?.addEventListener("click", () => this.actions.onAdjust("A", -5));
      document.getElementById("btn-a-plus5")?.addEventListener("click", () => this.actions.onAdjust("A", 5));
      document.getElementById("btn-b-minus")?.addEventListener("click", () => this.actions.onAdjust("B", -1));
      document.getElementById("btn-b-plus")?.addEventListener("click", () => this.actions.onAdjust("B", 1));
      document.getElementById("btn-b-minus5")?.addEventListener("click", () => this.actions.onAdjust("B", -5));
      document.getElementById("btn-b-plus5")?.addEventListener("click", () => this.actions.onAdjust("B", 5));
      document.querySelectorAll("#scale-btns .scale-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const factor = parseFloat(btn.dataset.scale || "1");
          if (Number.isFinite(factor)) {
            this.actions.onScale(factor);
          }
        });
      });
      this.primaryBtn.addEventListener("click", () => {
        if (this.currentVatPhase === "idle") {
          this.actions.onPour();
        } else if (this.currentVatPhase === "botched") {
          this.actions.onRinse();
        } else if (this.currentVatPhase === "matched") {
          this.actions.onNextOrder();
        }
      });
      this.modalCtaBtn.addEventListener("click", () => {
        const mode = this.modalMode;
        this.modalMode = "none";
        this.modalOverlay.classList.add("hidden");
        if (mode === "royal") {
          this.actions.onAcceptRoyal();
        } else if (mode === "shift") {
          this.actions.onNextShift();
        }
      });
      window.addEventListener("keydown", (e) => {
        if (!this.titleOverlay.classList.contains("hidden")) {
          if ((e.key === "Enter" || e.key === " ") && !this.startBtn.disabled) {
            e.preventDefault();
            this.startBtn.click();
          }
          return;
        }
        if (!this.modalOverlay.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.modalCtaBtn.click();
          }
          return;
        }
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.primaryBtn.click();
        } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
          this.actions.onAdjust("A", 1);
        } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
          this.actions.onAdjust("A", -1);
        } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
          this.actions.onAdjust("B", 1);
        } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
          this.actions.onAdjust("B", -1);
        } else if (e.key === "m" || e.key === "M") {
          this.soundCtrl.toggleMute();
          this.updateMuteLabel();
        }
      });
    }
    updateMuteLabel() {
      const muted = this.soundCtrl.isMuted();
      this.muteBtn.textContent = muted ? "\u{1F507} Muted" : "\u{1F50A} Sound";
    }
    sync(snapshot, order, evaluation) {
      this.currentVatPhase = snapshot.vatPhase;
      if (snapshot.screen === "playing") {
        this.titleOverlay.classList.add("hidden");
        this.hudBar.classList.remove("hidden");
        this.workspaceGrid.classList.remove("hidden");
      }
      this.hudShift.textContent = `${snapshot.shift}`;
      this.hudOrder.textContent = snapshot.isRoyal ? "Royal" : `${snapshot.orderIndex + 1} / ${snapshot.totalOrdersInShift}`;
      this.hudStars.textContent = `${snapshot.stars} \u2605`;
      this.hudStreak.textContent = `${snapshot.streak}`;
      const pA = PIGMENTS[order.pigmentA];
      const pB = PIGMENTS[order.pigmentB];
      const targetColor = mixPigmentColors(order.pigmentA, order.pigmentB, order.baseA, order.baseB);
      this.ledgerPanel.classList.toggle("royal-mode", Boolean(order.isRoyal));
      this.orderKicker.classList.toggle("royal", Boolean(order.isRoyal));
      this.orderKicker.textContent = order.isRoyal ? "\u{1F451} Royal Courier Commission" : `Shift ${snapshot.shift} \u2022 Order ${snapshot.orderIndex + 1}`;
      this.orderTitle.textContent = order.textileName;
      this.targetChipDot.style.backgroundColor = targetColor.hex;
      if (order.targetType === "total") {
        this.orderGoalBanner.innerHTML = `Keep ratio <strong>${order.baseA} : ${order.baseB}</strong> to fill a <strong>${order.targetValue} L</strong> vat.`;
      } else if (order.targetType === "pigmentA") {
        this.orderGoalBanner.innerHTML = `Keep ratio <strong>${order.baseA} : ${order.baseB}</strong> using <strong>${order.targetValue} L</strong> of ${pA.name}.`;
      } else {
        this.orderGoalBanner.innerHTML = `Keep ratio <strong>${order.baseA} : ${order.baseB}</strong> using <strong>${order.targetValue} L</strong> of ${pB.name}.`;
      }
      this.thDotA.style.backgroundColor = pA.hex;
      this.thNameA.textContent = pA.name;
      this.thDotB.style.backgroundColor = pB.hex;
      this.thNameB.textContent = pB.name;
      this.ctrlDotA.style.backgroundColor = pA.hex;
      this.ctrlNameA.textContent = pA.name;
      this.ctrlValA.textContent = `${snapshot.amountA} L`;
      this.ctrlDotB.style.backgroundColor = pB.hex;
      this.ctrlNameB.textContent = pB.name;
      this.ctrlValB.textContent = `${snapshot.amountB} L`;
      this.renderRatioTable(order, snapshot.amountA, snapshot.amountB);
      this.primaryBtn.classList.remove("btn-rinse", "btn-next");
      if (snapshot.vatPhase === "idle") {
        this.primaryBtn.disabled = snapshot.amountA + snapshot.amountB <= 0;
        this.primaryBtn.textContent = "Pour Batch";
      } else if (snapshot.vatPhase === "pouring") {
        this.primaryBtn.disabled = true;
        this.primaryBtn.textContent = "Pouring...";
      } else if (snapshot.vatPhase === "rinsing") {
        this.primaryBtn.disabled = true;
        this.primaryBtn.textContent = "Rinsing Vat...";
      } else if (snapshot.vatPhase === "botched") {
        this.primaryBtn.disabled = false;
        this.primaryBtn.classList.add("btn-rinse");
        this.primaryBtn.textContent = "Rinse Vat";
      } else if (snapshot.vatPhase === "matched") {
        this.primaryBtn.disabled = false;
        this.primaryBtn.classList.add("btn-next");
        this.primaryBtn.textContent = order.isRoyal ? "Claim Royal Seal" : "Next Order";
      }
      if (evaluation && (snapshot.vatPhase === "matched" || snapshot.vatPhase === "botched")) {
        this.shadeReadout.classList.remove("hidden", "state-perfect", "state-off", "state-volume");
        if (evaluation.status === "perfect") {
          this.shadeReadout.classList.add("state-perfect");
          this.readoutStars.textContent = "\u2605".repeat(Math.min(5, evaluation.starsEarned));
        } else if (evaluation.status === "wrong_volume") {
          this.shadeReadout.classList.add("state-volume");
          this.readoutStars.textContent = "";
        } else {
          this.shadeReadout.classList.add("state-off");
          this.readoutStars.textContent = "";
        }
        this.readoutTitle.textContent = evaluation.title;
        this.swatchTarget.style.backgroundColor = evaluation.targetColorHex;
        this.swatchTargetRatio.textContent = `${evaluation.simplifiedBase} (${evaluation.expectedTotal} L)`;
        this.swatchYours.style.backgroundColor = evaluation.pouredColorHex;
        this.swatchYoursRatio.textContent = `${evaluation.pouredA} : ${evaluation.pouredB} (${evaluation.pouredTotal} L)`;
        this.readoutMsg.textContent = evaluation.message;
      } else {
        this.shadeReadout.classList.add("hidden");
      }
    }
    renderRatioTable(order, amountA, amountB) {
      const baseTotal = order.baseA + order.baseB;
      const curTotal = amountA + amountB;
      const rowsHtml = [];
      rowsHtml.push(`
      <tr class="row-base">
        <td class="row-tag">Base Recipe</td>
        <td>${order.baseA}</td>
        <td>${order.baseB}</td>
        <td>${baseTotal} L</td>
      </tr>
    `);
      for (const g of order.guideRows) {
        rowsHtml.push(`
        <tr class="row-guide">
          <td class="row-tag">Guide (${g.label})</td>
          <td>${g.a}</td>
          <td>${g.b}</td>
          <td>${g.a + g.b} L</td>
        </tr>
      `);
      }
      const targetA = order.targetType === "pigmentA" ? `<span class="target-cell-highlight">${order.targetValue}</span>` : "?";
      const targetB = order.targetType === "pigmentB" ? `<span class="target-cell-highlight">${order.targetValue}</span>` : "?";
      const targetT = order.targetType === "total" ? `<span class="target-cell-highlight">${order.targetValue} L</span>` : "?";
      rowsHtml.push(`
      <tr class="row-guide">
        <td class="row-tag">Target Vat</td>
        <td>${targetA}</td>
        <td>${targetB}</td>
        <td>${targetT}</td>
      </tr>
    `);
      rowsHtml.push(`
      <tr class="row-active">
        <td class="row-tag">Your Batch</td>
        <td>${amountA}</td>
        <td>${amountB}</td>
        <td>${curTotal} L</td>
      </tr>
    `);
      this.tableBody.innerHTML = rowsHtml.join("");
    }
    showRoyalCommissionModal(shiftNumber, order) {
      this.modalMode = "royal";
      this.modalCard.classList.add("royal-card");
      this.modalBadge.textContent = "\u{1F451} Zero-Botch Shift Bonus!";
      this.modalTitle.textContent = "Royal Courier Arrived!";
      this.modalUnlock.classList.add("hidden");
      this.modalBody.textContent = `Flawless precision across all 3 orders of Shift ${shiftNumber}! A royal courier has delivered a prestigious commission: "${order.textileName}". Complete it for bonus stars!`;
      this.modalCtaBtn.textContent = "Accept Royal Commission";
      this.modalOverlay.classList.remove("hidden");
    }
    showShiftCompleteModal(shiftNumber, starsEarned, unlockedPigment, completedRoyal) {
      this.modalMode = "shift";
      this.modalCard.classList.toggle("royal-card", Boolean(completedRoyal));
      this.modalBadge.textContent = completedRoyal ? "\u{1F451} Royal Seal Earned" : `Shift ${shiftNumber} Complete`;
      this.modalTitle.textContent = completedRoyal ? "Masterpiece Delivered!" : "Shift Complete!";
      if (unlockedPigment) {
        const p = PIGMENTS[unlockedPigment];
        this.modalUnlock.innerHTML = `<span class="pigment-dot" style="background:${p.hex}"></span> Unlocked Pigment: <strong>${p.name}</strong>`;
        this.modalUnlock.classList.remove("hidden");
      } else {
        this.modalUnlock.classList.add("hidden");
      }
      this.modalBody.textContent = `You earned ${starsEarned} \u2605 in Shift ${shiftNumber}. Ready for deeper pigments and new ratio challenges in Shift ${shiftNumber + 1}?`;
      this.modalCtaBtn.textContent = `Start Shift ${shiftNumber + 1}`;
      this.modalOverlay.classList.remove("hidden");
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    bestStars: 0,
    highestShift: 1,
    royalCommissionsCompleted: 0,
    unlockedPigments: ["indigo", "saffron"]
  };
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const progress = {
      ...DEFAULT_SAVE,
      unlockedPigments: [...DEFAULT_SAVE.unlockedPigments]
    };
    void loadState("ratio_alchemy_save", DEFAULT_SAVE).then((savedRaw) => {
      if (!savedRaw || typeof savedRaw !== "object") return;
      if (Number.isFinite(savedRaw.bestStars)) {
        progress.bestStars = Math.max(progress.bestStars, Number(savedRaw.bestStars));
      }
      if (Number.isFinite(savedRaw.highestShift)) {
        progress.highestShift = Math.max(progress.highestShift, Number(savedRaw.highestShift));
      }
      if (Number.isFinite(savedRaw.royalCommissionsCompleted)) {
        progress.royalCommissionsCompleted = Math.max(
          progress.royalCommissionsCompleted,
          Number(savedRaw.royalCommissionsCompleted)
        );
      }
      if (Array.isArray(savedRaw.unlockedPigments)) {
        progress.unlockedPigments = Array.from(
          /* @__PURE__ */ new Set([...progress.unlockedPigments, ...savedRaw.unlockedPigments])
        );
      }
    });
    const soundCtrl = new SoundController();
    void soundCtrl.preload();
    const workbenchScene = new WorkbenchScene();
    const ui = new WorkbenchUI(soundCtrl, {
      onStart: () => workbenchScene.startGame(progress.highestShift),
      onAdjust: (which, delta) => workbenchScene.adjustAmount(which, delta),
      onScale: (factor) => workbenchScene.applyScaleFactor(factor),
      onPour: () => workbenchScene.triggerPour(),
      onRinse: () => workbenchScene.triggerRinse(),
      onNextOrder: () => workbenchScene.advanceOrder(),
      onAcceptRoyal: () => workbenchScene.beginRoyalCommission(),
      onNextShift: () => workbenchScene.beginNextShift()
    });
    workbenchScene.configure(soundCtrl, {
      onReady: () => {
        ui.markReady();
      },
      onStateChange: (snapshot, order, evaluation) => {
        ui.sync(snapshot, order, evaluation);
      },
      onRoyalPrompt: (shiftNumber, royalOrder) => {
        ui.showRoyalCommissionModal(shiftNumber, royalOrder);
      },
      onShiftComplete: (shiftNumber, starsEarned, unlockedPigment, completedRoyal) => {
        if (completedRoyal) {
          progress.royalCommissionsCompleted += 1;
        }
        ui.showShiftCompleteModal(shiftNumber, starsEarned, unlockedPigment, completedRoyal);
      },
      onSaveProgress: (patch) => {
        if (patch.bestStars !== void 0) {
          progress.bestStars = Math.max(progress.bestStars, patch.bestStars);
        }
        if (patch.highestShift !== void 0) {
          progress.highestShift = Math.max(progress.highestShift, patch.highestShift);
        }
        if (patch.unlockedPigments) {
          progress.unlockedPigments = Array.from(
            /* @__PURE__ */ new Set([...progress.unlockedPigments, ...patch.unlockedPigments])
          );
        }
        void saveState("ratio_alchemy_save", progress);
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#2c190e",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [workbenchScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    registerAutoSave(() => ({ ratio_alchemy_save: progress }), {
      intervalMs: 15e3
    });
    window.game = {
      get state() {
        return workbenchScene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          workbenchScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("WorkbenchScene");
      },
      resume() {
        game.scene.resume("WorkbenchScene");
      },
      setAmounts(a, b) {
        workbenchScene.setAmounts(a, b);
      },
      pour() {
        workbenchScene.triggerPour();
      },
      rinse() {
        workbenchScene.triggerRinse();
      },
      nextOrder() {
        workbenchScene.advanceOrder();
      },
      startGame() {
        workbenchScene.startGame(progress.highestShift);
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWlGTXhsei9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vU291bmRDb250cm9sbGVyLnRzIiwgIi4uL3NyYy9zY2VuZXMvV29ya2JlbmNoU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvb3JkZXJzLnRzIiwgIi4uL3NyYy9tYXRoL3JhdGlvTG9naWMudHMiLCAiLi4vc3JjL3VpL1dvcmtiZW5jaFVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBTYXZlUHJvZ3Jlc3MgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFNvdW5kQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8vU291bmRDb250cm9sbGVyJztcbmltcG9ydCB7IFdvcmtiZW5jaFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvV29ya2JlbmNoU2NlbmUnO1xuaW1wb3J0IHsgV29ya2JlbmNoVUkgfSBmcm9tICcuL3VpL1dvcmtiZW5jaFVJJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlUHJvZ3Jlc3MgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGJlc3RTdGFyczogMCxcbiAgaGlnaGVzdFNoaWZ0OiAxLFxuICByb3lhbENvbW1pc3Npb25zQ29tcGxldGVkOiAwLFxuICB1bmxvY2tlZFBpZ21lbnRzOiBbJ2luZGlnbycsICdzYWZmcm9uJ10sXG59O1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIEVuc3VyZSBvZmZsaW5lIE9GTCBmb250cyBhcmUgcmVhZHkgYmVmb3JlIGRyYXdpbmcgQ2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFByb2NlZWQgZ3JhY2VmdWxseSBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgcHJvZ3Jlc3M6IFNhdmVQcm9ncmVzcyA9IHtcbiAgICAuLi5ERUZBVUxUX1NBVkUsXG4gICAgdW5sb2NrZWRQaWdtZW50czogWy4uLkRFRkFVTFRfU0FWRS51bmxvY2tlZFBpZ21lbnRzXSxcbiAgfTtcblxuICB2b2lkIGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVQcm9ncmVzcz4+KCdyYXRpb19hbGNoZW15X3NhdmUnLCBERUZBVUxUX1NBVkUpLnRoZW4oKHNhdmVkUmF3KSA9PiB7XG4gICAgaWYgKCFzYXZlZFJhdyB8fCB0eXBlb2Ygc2F2ZWRSYXcgIT09ICdvYmplY3QnKSByZXR1cm47XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShzYXZlZFJhdy5iZXN0U3RhcnMpKSB7XG4gICAgICBwcm9ncmVzcy5iZXN0U3RhcnMgPSBNYXRoLm1heChwcm9ncmVzcy5iZXN0U3RhcnMsIE51bWJlcihzYXZlZFJhdy5iZXN0U3RhcnMpKTtcbiAgICB9XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShzYXZlZFJhdy5oaWdoZXN0U2hpZnQpKSB7XG4gICAgICBwcm9ncmVzcy5oaWdoZXN0U2hpZnQgPSBNYXRoLm1heChwcm9ncmVzcy5oaWdoZXN0U2hpZnQsIE51bWJlcihzYXZlZFJhdy5oaWdoZXN0U2hpZnQpKTtcbiAgICB9XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShzYXZlZFJhdy5yb3lhbENvbW1pc3Npb25zQ29tcGxldGVkKSkge1xuICAgICAgcHJvZ3Jlc3Mucm95YWxDb21taXNzaW9uc0NvbXBsZXRlZCA9IE1hdGgubWF4KFxuICAgICAgICBwcm9ncmVzcy5yb3lhbENvbW1pc3Npb25zQ29tcGxldGVkLFxuICAgICAgICBOdW1iZXIoc2F2ZWRSYXcucm95YWxDb21taXNzaW9uc0NvbXBsZXRlZCksXG4gICAgICApO1xuICAgIH1cbiAgICBpZiAoQXJyYXkuaXNBcnJheShzYXZlZFJhdy51bmxvY2tlZFBpZ21lbnRzKSkge1xuICAgICAgcHJvZ3Jlc3MudW5sb2NrZWRQaWdtZW50cyA9IEFycmF5LmZyb20oXG4gICAgICAgIG5ldyBTZXQoWy4uLnByb2dyZXNzLnVubG9ja2VkUGlnbWVudHMsIC4uLnNhdmVkUmF3LnVubG9ja2VkUGlnbWVudHNdKSxcbiAgICAgICk7XG4gICAgfVxuICB9KTtcblxuICBjb25zdCBzb3VuZEN0cmwgPSBuZXcgU291bmRDb250cm9sbGVyKCk7XG4gIHZvaWQgc291bmRDdHJsLnByZWxvYWQoKTtcblxuICBjb25zdCB3b3JrYmVuY2hTY2VuZSA9IG5ldyBXb3JrYmVuY2hTY2VuZSgpO1xuXG4gIGNvbnN0IHVpID0gbmV3IFdvcmtiZW5jaFVJKHNvdW5kQ3RybCwge1xuICAgIG9uU3RhcnQ6ICgpID0+IHdvcmtiZW5jaFNjZW5lLnN0YXJ0R2FtZShwcm9ncmVzcy5oaWdoZXN0U2hpZnQpLFxuICAgIG9uQWRqdXN0OiAod2hpY2gsIGRlbHRhKSA9PiB3b3JrYmVuY2hTY2VuZS5hZGp1c3RBbW91bnQod2hpY2gsIGRlbHRhKSxcbiAgICBvblNjYWxlOiAoZmFjdG9yKSA9PiB3b3JrYmVuY2hTY2VuZS5hcHBseVNjYWxlRmFjdG9yKGZhY3RvciksXG4gICAgb25Qb3VyOiAoKSA9PiB3b3JrYmVuY2hTY2VuZS50cmlnZ2VyUG91cigpLFxuICAgIG9uUmluc2U6ICgpID0+IHdvcmtiZW5jaFNjZW5lLnRyaWdnZXJSaW5zZSgpLFxuICAgIG9uTmV4dE9yZGVyOiAoKSA9PiB3b3JrYmVuY2hTY2VuZS5hZHZhbmNlT3JkZXIoKSxcbiAgICBvbkFjY2VwdFJveWFsOiAoKSA9PiB3b3JrYmVuY2hTY2VuZS5iZWdpblJveWFsQ29tbWlzc2lvbigpLFxuICAgIG9uTmV4dFNoaWZ0OiAoKSA9PiB3b3JrYmVuY2hTY2VuZS5iZWdpbk5leHRTaGlmdCgpLFxuICB9KTtcblxuICB3b3JrYmVuY2hTY2VuZS5jb25maWd1cmUoc291bmRDdHJsLCB7XG4gICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgdWkubWFya1JlYWR5KCk7XG4gICAgfSxcbiAgICBvblN0YXRlQ2hhbmdlOiAoc25hcHNob3QsIG9yZGVyLCBldmFsdWF0aW9uKSA9PiB7XG4gICAgICB1aS5zeW5jKHNuYXBzaG90LCBvcmRlciwgZXZhbHVhdGlvbik7XG4gICAgfSxcbiAgICBvblJveWFsUHJvbXB0OiAoc2hpZnROdW1iZXIsIHJveWFsT3JkZXIpID0+IHtcbiAgICAgIHVpLnNob3dSb3lhbENvbW1pc3Npb25Nb2RhbChzaGlmdE51bWJlciwgcm95YWxPcmRlcik7XG4gICAgfSxcbiAgICBvblNoaWZ0Q29tcGxldGU6IChzaGlmdE51bWJlciwgc3RhcnNFYXJuZWQsIHVubG9ja2VkUGlnbWVudCwgY29tcGxldGVkUm95YWwpID0+IHtcbiAgICAgIGlmIChjb21wbGV0ZWRSb3lhbCkge1xuICAgICAgICBwcm9ncmVzcy5yb3lhbENvbW1pc3Npb25zQ29tcGxldGVkICs9IDE7XG4gICAgICB9XG4gICAgICB1aS5zaG93U2hpZnRDb21wbGV0ZU1vZGFsKHNoaWZ0TnVtYmVyLCBzdGFyc0Vhcm5lZCwgdW5sb2NrZWRQaWdtZW50LCBjb21wbGV0ZWRSb3lhbCk7XG4gICAgfSxcbiAgICBvblNhdmVQcm9ncmVzczogKHBhdGNoKSA9PiB7XG4gICAgICBpZiAocGF0Y2guYmVzdFN0YXJzICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgcHJvZ3Jlc3MuYmVzdFN0YXJzID0gTWF0aC5tYXgocHJvZ3Jlc3MuYmVzdFN0YXJzLCBwYXRjaC5iZXN0U3RhcnMpO1xuICAgICAgfVxuICAgICAgaWYgKHBhdGNoLmhpZ2hlc3RTaGlmdCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgIHByb2dyZXNzLmhpZ2hlc3RTaGlmdCA9IE1hdGgubWF4KHByb2dyZXNzLmhpZ2hlc3RTaGlmdCwgcGF0Y2guaGlnaGVzdFNoaWZ0KTtcbiAgICAgIH1cbiAgICAgIGlmIChwYXRjaC51bmxvY2tlZFBpZ21lbnRzKSB7XG4gICAgICAgIHByb2dyZXNzLnVubG9ja2VkUGlnbWVudHMgPSBBcnJheS5mcm9tKFxuICAgICAgICAgIG5ldyBTZXQoWy4uLnByb2dyZXNzLnVubG9ja2VkUGlnbWVudHMsIC4uLnBhdGNoLnVubG9ja2VkUGlnbWVudHNdKSxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdyYXRpb19hbGNoZW15X3NhdmUnLCBwcm9ncmVzcyk7XG4gICAgfSxcbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMyYzE5MGUnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbd29ya2JlbmNoU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gUmVnaXN0ZXIgcGVyaW9kaWMgJiB0YWItY2xvc2UgYXV0b3NhdmVcbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyByYXRpb19hbGNoZW15X3NhdmU6IHByb2dyZXNzIH0pLCB7XG4gICAgaW50ZXJ2YWxNczogMTUwMDAsXG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHdvcmtiZW5jaFNjZW5lLmdldFN0YXRlU25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgd29ya2JlbmNoU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdXb3JrYmVuY2hTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ1dvcmtiZW5jaFNjZW5lJyk7XG4gICAgfSxcbiAgICBzZXRBbW91bnRzKGE6IG51bWJlciwgYjogbnVtYmVyKSB7XG4gICAgICB3b3JrYmVuY2hTY2VuZS5zZXRBbW91bnRzKGEsIGIpO1xuICAgIH0sXG4gICAgcG91cigpIHtcbiAgICAgIHdvcmtiZW5jaFNjZW5lLnRyaWdnZXJQb3VyKCk7XG4gICAgfSxcbiAgICByaW5zZSgpIHtcbiAgICAgIHdvcmtiZW5jaFNjZW5lLnRyaWdnZXJSaW5zZSgpO1xuICAgIH0sXG4gICAgbmV4dE9yZGVyKCkge1xuICAgICAgd29ya2JlbmNoU2NlbmUuYWR2YW5jZU9yZGVyKCk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICB3b3JrYmVuY2hTY2VuZS5zdGFydEdhbWUocHJvZ3Jlc3MuaGlnaGVzdFNoaWZ0KTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3JhdGlvX2FsY2hlbXlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA1NSxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3dvcmtzaG9wX2JnbS5tcDMnLFxuICAgICAgY2xpbms6ICdhc3NldHMvYXVkaW8vY2xpbmsud2F2JyxcbiAgICAgIHBvdXI6ICdhc3NldHMvYXVkaW8vcG91ci53YXYnLFxuICAgICAgY2hpbWU6ICdhc3NldHMvYXVkaW8vY2hpbWUud2F2JyxcbiAgICAgIGZpeno6ICdhc3NldHMvYXVkaW8vZml6ei53YXYnLFxuICAgICAgcmluc2U6ICdhc3NldHMvYXVkaW8vcmluc2Uud2F2JyxcbiAgICAgIGZhbmZhcmU6ICdhc3NldHMvYXVkaW8vZmFuZmFyZS53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDY1MCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpbmsocGl0Y2hTaGlmdCA9IDEuMCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xpbmsnLCB7IHZvbHVtZTogMC41MiwgcmF0ZTogcGl0Y2hTaGlmdCwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlQb3VyKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncG91cicsIHsgdm9sdW1lOiAwLjc1LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlDaGltZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NoaW1lJywgeyB2b2x1bWU6IDAuOCwgbWluR2FwTXM6IDIwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Rml6eigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2ZpenonLCB7IHZvbHVtZTogMC43OCwgbWluR2FwTXM6IDIwMCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Umluc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdyaW5zZScsIHsgdm9sdW1lOiAwLjcyLCBtaW5HYXBNczogMjAwIH0pO1xuICB9XG5cbiAgcHVibGljIHBsYXlGYW5mYXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmFuZmFyZScsIHsgdm9sdW1lOiAwLjgyLCBtaW5HYXBNczogMzAwIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5kaXNwb3NlKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBCYXRjaEV2YWx1YXRpb24sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQaWdtZW50SWQsXG4gIFJhdGlvT3JkZXIsXG4gIFNhdmVQcm9ncmVzcyxcbiAgVmF0UGhhc2UsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGdldFNoaWZ0RGVmIH0gZnJvbSAnLi4vZGF0YS9vcmRlcnMnO1xuaW1wb3J0IHsgZXZhbHVhdGVCYXRjaCwgbWl4UGlnbWVudENvbG9ycywgUElHTUVOVFMgfSBmcm9tICcuLi9tYXRoL3JhdGlvTG9naWMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8vU291bmRDb250cm9sbGVyJztcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIEZ4UGFydGljbGUge1xuICBraW5kOiAnc21va2UnIHwgJ3NwYXJrbGUnIHwgJ2J1YmJsZScgfCAnZHJvcGxldCc7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFdvcmtiZW5jaFNjZW5lQ2FsbGJhY2tzIHtcbiAgb25SZWFkeTogKCkgPT4gdm9pZDtcbiAgb25TdGF0ZUNoYW5nZTogKFxuICAgIHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgICBvcmRlcjogUmF0aW9PcmRlcixcbiAgICBldmFsdWF0aW9uOiBCYXRjaEV2YWx1YXRpb24gfCBudWxsLFxuICApID0+IHZvaWQ7XG4gIG9uUm95YWxQcm9tcHQ6IChzaGlmdE51bWJlcjogbnVtYmVyLCBvcmRlcjogUmF0aW9PcmRlcikgPT4gdm9pZDtcbiAgb25TaGlmdENvbXBsZXRlOiAoXG4gICAgc2hpZnROdW1iZXI6IG51bWJlcixcbiAgICBzdGFyc0Vhcm5lZDogbnVtYmVyLFxuICAgIHVubG9ja2VkUGlnbWVudD86IFBpZ21lbnRJZCxcbiAgICBjb21wbGV0ZWRSb3lhbD86IGJvb2xlYW4sXG4gICkgPT4gdm9pZDtcbiAgb25TYXZlUHJvZ3Jlc3M6IChwcm9ncmVzczogUGFydGlhbDxTYXZlUHJvZ3Jlc3M+KSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgV29ya2JlbmNoU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIHNvdW5kQ3RybCE6IFNvdW5kQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBjYWxsYmFja3MhOiBXb3JrYmVuY2hTY2VuZUNhbGxiYWNrcztcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiAndGl0bGUnIHwgJ3BsYXlpbmcnIHwgJ2dhbWVvdmVyJyA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2hpZnROdW1iZXIgPSAxO1xuICBwcml2YXRlIG9yZGVySW5kZXggPSAwO1xuICBwcml2YXRlIGlzUm95YWxPcmRlciA9IGZhbHNlO1xuICBwcml2YXRlIGN1cnJlbnRPcmRlciE6IFJhdGlvT3JkZXI7XG4gIHByaXZhdGUgc3RhcnMgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgcmluc2VzVGhpc09yZGVyID0gMDtcbiAgcHJpdmF0ZSByaW5zZXNUaGlzU2hpZnQgPSAwO1xuICBwcml2YXRlIHNoaWZ0U3RhcnNFYXJuZWQgPSAwO1xuICBwcml2YXRlIGFtb3VudEEgPSAyO1xuICBwcml2YXRlIGFtb3VudEIgPSAzO1xuICBwcml2YXRlIHZhdFBoYXNlOiBWYXRQaGFzZSA9ICdpZGxlJztcbiAgcHJpdmF0ZSBsYXN0RXZhbHVhdGlvbjogQmF0Y2hFdmFsdWF0aW9uIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB2YXRTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmVha2VyQVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBiZWFrZXJCU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHRleHRpbGVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcm95YWxTY3JvbGxTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGlxdWlkR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYmVha2VyTGlxdWlkR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB2YXRMYWJlbFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBiZWFrZXJBTGFiZWxUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgYmVha2VyQkxhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN3YXRjaExhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIExheW91dCBhbmNob3JzXG4gIHByaXZhdGUgdmF0UG9zID0geyB4OiAzNDAsIHk6IDQyMCwgc2NhbGU6IDAuNzIgfTtcbiAgcHJpdmF0ZSBiZWFrZXJBUG9zID0geyB4OiAxODAsIHk6IDIzMCwgc2NhbGU6IDAuNTIgfTtcbiAgcHJpdmF0ZSBiZWFrZXJCUG9zID0geyB4OiA1MDAsIHk6IDIzMCwgc2NhbGU6IDAuNTIgfTtcbiAgcHJpdmF0ZSB0ZXh0aWxlUG9zID0geyB4OiAxNDAsIHk6IDQ3MCwgc2NhbGU6IDAuNDQgfTtcbiAgcHJpdmF0ZSBzY3JvbGxQb3MgPSB7IHg6IDUzMCwgeTogNDc1LCBzY2FsZTogMC40MiB9O1xuXG4gIC8vIEFuaW1hdGlvbiBzdGF0ZVxuICBwcml2YXRlIGVsYXBzZWRUaW1lID0gMDtcbiAgcHJpdmF0ZSBwb3VyUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHJpbnNlUHJvZ3Jlc3MgPSAwO1xuICBwcml2YXRlIHZhdEZpbGxSYXRpbyA9IDAuNjU7IC8vIFNoaW1tZXJpbmcgZGVtbyBsaXF1aWQgb24gdGl0bGUgc2NyZWVuXG4gIHByaXZhdGUgdmF0Q29sb3JOdW0gPSAweDFhODY2NjtcbiAgcHJpdmF0ZSBiZWFrZXJBVGlsdCA9IDA7XG4gIHByaXZhdGUgYmVha2VyQlRpbHQgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdFdmFsOiBCYXRjaEV2YWx1YXRpb24gfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBkdXN0TW90ZXM6IER1c3RNb3RlW10gPSBbXTtcbiAgcHJpdmF0ZSBmeFBhcnRpY2xlczogRnhQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSB1bmxvY2tlZFBpZ21lbnRzOiBTZXQ8UGlnbWVudElkPiA9IG5ldyBTZXQoWydpbmRpZ28nLCAnc2FmZnJvbiddKTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dvcmtiZW5jaFNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoc291bmRDdHJsOiBTb3VuZENvbnRyb2xsZXIsIGNhbGxiYWNrczogV29ya2JlbmNoU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLnNvdW5kQ3RybCA9IHNvdW5kQ3RybDtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyBpbml0KCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gZmxhZ3MgY2xlYW5seSBvbiBzY2VuZSByZXN0YXJ0XG4gICAgdGhpcy52YXRQaGFzZSA9ICdpZGxlJztcbiAgICB0aGlzLnBvdXJQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5yaW5zZVByb2dyZXNzID0gMDtcbiAgICB0aGlzLmJlYWtlckFUaWx0ID0gMDtcbiAgICB0aGlzLmJlYWtlckJUaWx0ID0gMDtcbiAgICB0aGlzLmZ4UGFydGljbGVzID0gW107XG4gICAgdGhpcy5sYXN0RXZhbHVhdGlvbiA9IG51bGw7XG4gICAgdGhpcy5wZW5kaW5nRXZhbCA9IG51bGw7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dvcmtiZW5jaF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvd29ya2JlbmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29wcGVyX3ZhdCcsICdhc3NldHMvc3ByaXRlcy9jb3BwZXJfdmF0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2VyYW1pY192ZXNzZWwnLCAnYXNzZXRzL3Nwcml0ZXMvY2VyYW1pY192ZXNzZWwucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0ZXh0aWxlX3N3YXRjaCcsICdhc3NldHMvc3ByaXRlcy90ZXh0aWxlX3N3YXRjaC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JveWFsX3Njcm9sbCcsICdhc3NldHMvc3ByaXRlcy9yb3lhbF9zY3JvbGwucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd3b3JrYmVuY2hfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gVGV4dGlsZSBzd2F0Y2ggKGxlZnQgb2YgdmF0KVxuICAgIHRoaXMudGV4dGlsZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0ZXh0aWxlX3N3YXRjaCcpLnNldE9yaWdpbigwLjUsIDAuNSk7XG5cbiAgICAvLyBSb3lhbCBzY3JvbGwgKHJpZ2h0IG9mIHZhdCwgdmlzaWJsZSBvbiBSb3lhbCBDb21taXNzaW9ucylcbiAgICB0aGlzLnJveWFsU2Nyb2xsU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3JveWFsX3Njcm9sbCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBDb3BwZXIgY2VyZW1vbmlhbCB2YXQgKyBsaXF1aWQgbGF5ZXIgaW5zaWRlIG1vdXRoXG4gICAgdGhpcy52YXRTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY29wcGVyX3ZhdCcpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5saXF1aWRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG5cbiAgICAvLyBCZWFrZXIgbGlxdWlkIGxheWVyIGRyYXduIGJlaGluZC9vdmVyIGdsYXNzIGJlYWtlcnNcbiAgICB0aGlzLmJlYWtlckFTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdjZXJhbWljX3Zlc3NlbCcpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICB0aGlzLmJlYWtlckJTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdjZXJhbWljX3Zlc3NlbCcpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldEZsaXBYKHRydWUpXG4gICAgICAuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuXG4gICAgdGhpcy5iZWFrZXJMaXF1aWRHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5meEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIC8vIENyaXNwIGluLXdvcmxkIGNhbnZhcyBsYWJlbHMgYmFja2VkIHdpdGggd2FybSBkYXJrIGNvbnRyYXN0IHBsYXRlc1xuICAgIGNvbnN0IGxhYmVsU3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9IHtcbiAgICAgIGZvbnRGYW1pbHk6ICdWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgY29sb3I6ICcjZmZmOGVhJyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMzYTIwMTFkZCcsXG4gICAgICBwYWRkaW5nOiB7IGxlZnQ6IDEwLCByaWdodDogMTAsIHRvcDogNCwgYm90dG9tOiA0IH0sXG4gICAgfTtcblxuICAgIHRoaXMudmF0TGFiZWxUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnVmF0OiAwIC8gMTUgTCcsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5iZWFrZXJBTGFiZWxUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnSW5kaWdvOiAyIEwnLCBsYWJlbFN0eWxlKS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMuYmVha2VyQkxhYmVsVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1NhZmZyb246IDMgTCcsIGxhYmVsU3R5bGUpLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5zd2F0Y2hMYWJlbFRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTaWxrIEJvbHQnLCB7XG4gICAgICAuLi5sYWJlbFN0eWxlLFxuICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgLy8gQ2xpY2tpbmcgYSBiZWFrZXIgZGlyZWN0bHkgYWRkcyArMSBMICh0YWN0aWxlIGRpcmVjdCBpbnRlcmFjdGlvbiEpXG4gICAgdGhpcy5iZWFrZXJBU3ByaXRlLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMudmF0UGhhc2UgPT09ICdpZGxlJykge1xuICAgICAgICB0aGlzLmFkanVzdEFtb3VudCgnQScsIDEpO1xuICAgICAgfVxuICAgIH0pO1xuICAgIHRoaXMuYmVha2VyQlNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnZhdFBoYXNlID09PSAnaWRsZScpIHtcbiAgICAgICAgdGhpcy5hZGp1c3RBbW91bnQoJ0InLCAxKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIEFtYmllbnQgZ29sZGVuIHN1bmxpdCBkdXN0IG1vdGVzXG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI0OyBpKyspIHtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy5zY2FsZS53aWR0aCxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMuc2NhbGUuaGVpZ2h0LFxuICAgICAgICByOiAxLjUgKyBNYXRoLnJhbmRvbSgpICogMi40LFxuICAgICAgICB2eDogNCArIE1hdGgucmFuZG9tKCkgKiA4LFxuICAgICAgICB2eTogLTMgLSBNYXRoLnJhbmRvbSgpICogNSxcbiAgICAgICAgYWxwaGE6IDAuMjUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgcGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIExvYWQgZmlyc3Qgb3JkZXIgZm9yIGluaXRpYWwgc2V0dXBcbiAgICB0aGlzLmxvYWRPcmRlcigxLCAwLCBmYWxzZSk7XG4gICAgdGhpcy52YXRGaWxsUmF0aW8gPSAwLjcyOyAvLyBTaG93IGludml0aW5nIGpld2VsLXRvbmVkIGR5ZSBvbiB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLnZhdENvbG9yTnVtID0gbWl4UGlnbWVudENvbG9ycygnaW5kaWdvJywgJ3NhZmZyb24nLCAyLCAzKS5udW07XG5cbiAgICAvLyBMYXlvdXQgb25jZSBub3cgYW5kIG9uIHJlc2l6ZSAoY2xlYW5seSB1bnN1YnNjcmliZWQgb24gc2h1dGRvd24pXG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuY2FsbGJhY2tzPy5vblJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBjbGVhbmx5XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUmVzZXJ2ZSByaWdodCBzaWRlIGZvciB0aGUgZGllZ2V0aWMgUmF0aW8gTGVkZ2VyIHBhbmVsICh+NDQlIG9uIG5hcnJvdywgbWF4IDQzMHB4KVxuICAgIGNvbnN0IGxlZGdlcldpZHRoID0gdyA8PSA5MDAgPyBNYXRoLm1pbigzODAsIHcgKiAwLjQ4KSA6IE1hdGgubWluKDQzMCwgdyAqIDAuNDIpO1xuICAgIGNvbnN0IHN0YWdlVyA9IE1hdGgubWF4KDI2MCwgdyAtIGxlZGdlcldpZHRoIC0gMTYpO1xuICAgIGNvbnN0IHN0YWdlQ2VudGVyWCA9IHN0YWdlVyAqIDAuNTtcbiAgICBjb25zdCB0b3BTYWZlID0gaCA8IDQ4MCA/IDUyIDogNzA7XG4gICAgY29uc3Qgc3RhZ2VIID0gaCAtIHRvcFNhZmU7XG5cbiAgICAvLyBSZXNwb25zaXZlIHNjYWxlIGZhY3RvciBiYXNlZCBvbiBhdmFpbGFibGUgd29ya2JlbmNoIHN0YWdlXG4gICAgY29uc3QgdW5pdCA9IE1hdGgubWluKHN0YWdlVyAvIDYyMCwgc3RhZ2VIIC8gNTQwKTtcbiAgICBjb25zdCB2YXRTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHVuaXQgKiAwLjc0LCAwLjM2LCAwLjg4KTtcbiAgICBjb25zdCBiZWFrZXJTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHVuaXQgKiAwLjQ4LCAwLjI0LCAwLjU4KTtcbiAgICBjb25zdCBzd2F0Y2hTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHVuaXQgKiAwLjM4LCAwLjIsIDAuNDYpO1xuXG4gICAgY29uc3QgdmF0WSA9IHRvcFNhZmUgKyBzdGFnZUggKiAwLjU2O1xuICAgIGNvbnN0IGJlYWtlclkgPSB0b3BTYWZlICsgc3RhZ2VIICogMC4yNTtcbiAgICBjb25zdCBiZWFrZXJTcHJlYWQgPSBNYXRoLm1pbihzdGFnZVcgKiAwLjI5LCAyMDAgKiB1bml0KTtcblxuICAgIHRoaXMudmF0UG9zID0geyB4OiBzdGFnZUNlbnRlclgsIHk6IHZhdFksIHNjYWxlOiB2YXRTY2FsZSB9O1xuICAgIHRoaXMuYmVha2VyQVBvcyA9IHsgeDogc3RhZ2VDZW50ZXJYIC0gYmVha2VyU3ByZWFkLCB5OiBiZWFrZXJZLCBzY2FsZTogYmVha2VyU2NhbGUgfTtcbiAgICB0aGlzLmJlYWtlckJQb3MgPSB7IHg6IHN0YWdlQ2VudGVyWCArIGJlYWtlclNwcmVhZCwgeTogYmVha2VyWSwgc2NhbGU6IGJlYWtlclNjYWxlIH07XG4gICAgdGhpcy50ZXh0aWxlUG9zID0ge1xuICAgICAgeDogTWF0aC5tYXgoNTgsIHN0YWdlQ2VudGVyWCAtIGJlYWtlclNwcmVhZCAqIDEuMTUpLFxuICAgICAgeTogTWF0aC5taW4oaCAtIDcwLCB2YXRZICsgNjIgKiB1bml0KSxcbiAgICAgIHNjYWxlOiBzd2F0Y2hTY2FsZSxcbiAgICB9O1xuICAgIHRoaXMuc2Nyb2xsUG9zID0ge1xuICAgICAgeDogTWF0aC5taW4oc3RhZ2VXIC0gNjAsIHN0YWdlQ2VudGVyWCArIGJlYWtlclNwcmVhZCAqIDEuMTIpLFxuICAgICAgeTogTWF0aC5taW4oaCAtIDcwLCB2YXRZICsgNTggKiB1bml0KSxcbiAgICAgIHNjYWxlOiBzd2F0Y2hTY2FsZSAqIDAuOTUsXG4gICAgfTtcblxuICAgIHRoaXMudmF0U3ByaXRlLnNldFBvc2l0aW9uKHRoaXMudmF0UG9zLngsIHRoaXMudmF0UG9zLnkpLnNldFNjYWxlKHRoaXMudmF0UG9zLnNjYWxlKTtcbiAgICB0aGlzLmJlYWtlckFTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5iZWFrZXJBUG9zLngsIHRoaXMuYmVha2VyQVBvcy55KS5zZXRTY2FsZSh0aGlzLmJlYWtlckFQb3Muc2NhbGUpO1xuICAgIHRoaXMuYmVha2VyQlNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmJlYWtlckJQb3MueCwgdGhpcy5iZWFrZXJCUG9zLnkpLnNldFNjYWxlKHRoaXMuYmVha2VyQlBvcy5zY2FsZSk7XG4gICAgdGhpcy50ZXh0aWxlU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMudGV4dGlsZVBvcy54LCB0aGlzLnRleHRpbGVQb3MueSkuc2V0U2NhbGUodGhpcy50ZXh0aWxlUG9zLnNjYWxlKTtcbiAgICB0aGlzLnJveWFsU2Nyb2xsU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuc2Nyb2xsUG9zLngsIHRoaXMuc2Nyb2xsUG9zLnkpLnNldFNjYWxlKHRoaXMuc2Nyb2xsUG9zLnNjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIGNyaXNwIGNhbnZhcyBsYWJlbHNcbiAgICBjb25zdCBmb250U2l6ZSA9IGggPCA0ODAgPyAnMTJweCcgOiAnMTRweCc7XG4gICAgdGhpcy52YXRMYWJlbFRleHQuc2V0Rm9udFNpemUoZm9udFNpemUpLnNldFBvc2l0aW9uKHRoaXMudmF0UG9zLngsIHRoaXMudmF0UG9zLnkgKyAxODUgKiB2YXRTY2FsZSk7XG4gICAgdGhpcy5iZWFrZXJBTGFiZWxUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoZm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5iZWFrZXJBUG9zLngsIHRoaXMuYmVha2VyQVBvcy55ICsgMjE1ICogYmVha2VyU2NhbGUpO1xuICAgIHRoaXMuYmVha2VyQkxhYmVsVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGZvbnRTaXplKVxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMuYmVha2VyQlBvcy54LCB0aGlzLmJlYWtlckJQb3MueSArIDIxNSAqIGJlYWtlclNjYWxlKTtcbiAgICB0aGlzLnN3YXRjaExhYmVsVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGggPCA0ODAgPyAnMTFweCcgOiAnMTJweCcpXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy50ZXh0aWxlUG9zLngsIHRoaXMudGV4dGlsZVBvcy55ICsgMTk1ICogc3dhdGNoU2NhbGUpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZShzYXZlZEhpZ2hlc3RTaGlmdD86IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc291bmRDdHJsLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zaGlmdE51bWJlciA9IDE7XG4gICAgdGhpcy5zdGFycyA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMucmluc2VzVGhpc1NoaWZ0ID0gMDtcbiAgICB0aGlzLnNoaWZ0U3RhcnNFYXJuZWQgPSAwO1xuICAgIGlmIChzYXZlZEhpZ2hlc3RTaGlmdCAmJiBzYXZlZEhpZ2hlc3RTaGlmdCA+IDEpIHtcbiAgICAgIC8vIEtlZXAgc3RhcnRpbmcgY2xlYW5seSBhdCBTaGlmdCAxIGZvciBmcmVzaCBydW4sIHdoaWxlIGxpZmV0aW1lIHByb2dyZXNzIGlzIHByZXNlcnZlZFxuICAgIH1cbiAgICB0aGlzLmxvYWRPcmRlcigxLCAwLCBmYWxzZSk7XG4gICAgdGhpcy52YXRGaWxsUmF0aW8gPSAwO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgbG9hZE9yZGVyKHNoaWZ0TnVtOiBudW1iZXIsIG9yZGVySWR4OiBudW1iZXIsIHJveWFsOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3Qgc2hpZnREZWYgPSBnZXRTaGlmdERlZihzaGlmdE51bSk7XG4gICAgdGhpcy5zaGlmdE51bWJlciA9IHNoaWZ0TnVtO1xuICAgIHRoaXMub3JkZXJJbmRleCA9IG9yZGVySWR4O1xuICAgIHRoaXMuaXNSb3lhbE9yZGVyID0gcm95YWw7XG4gICAgdGhpcy5jdXJyZW50T3JkZXIgPSByb3lhbCA/IHNoaWZ0RGVmLnJveWFsQ29tbWlzc2lvbiA6IHNoaWZ0RGVmLm9yZGVyc1tvcmRlcklkeF07XG4gICAgdGhpcy5yaW5zZXNUaGlzT3JkZXIgPSAwO1xuICAgIHRoaXMuYW1vdW50QSA9IHRoaXMuY3VycmVudE9yZGVyLmJhc2VBO1xuICAgIHRoaXMuYW1vdW50QiA9IHRoaXMuY3VycmVudE9yZGVyLmJhc2VCO1xuICAgIHRoaXMudmF0UGhhc2UgPSAnaWRsZSc7XG4gICAgdGhpcy52YXRGaWxsUmF0aW8gPSAwO1xuICAgIHRoaXMucG91clByb2dyZXNzID0gMDtcbiAgICB0aGlzLnJpbnNlUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMuYmVha2VyQVRpbHQgPSAwO1xuICAgIHRoaXMuYmVha2VyQlRpbHQgPSAwO1xuICAgIHRoaXMubGFzdEV2YWx1YXRpb24gPSBudWxsO1xuICAgIHRoaXMucGVuZGluZ0V2YWwgPSBudWxsO1xuICAgIHRoaXMuZnhQYXJ0aWNsZXMgPSBbXTtcblxuICAgIGlmICh0aGlzLnRleHRpbGVTcHJpdGUpIHtcbiAgICAgIHRoaXMudGV4dGlsZVNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICB9XG4gICAgaWYgKHRoaXMucm95YWxTY3JvbGxTcHJpdGUpIHtcbiAgICAgIHRoaXMucm95YWxTY3JvbGxTcHJpdGUuc2V0VmlzaWJsZShyb3lhbCk7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVDYW52YXNMYWJlbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZGp1c3RBbW91bnQod2hpY2g6ICdBJyB8ICdCJywgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudmF0UGhhc2UgIT09ICdpZGxlJykgcmV0dXJuO1xuICAgIGlmICh3aGljaCA9PT0gJ0EnKSB7XG4gICAgICB0aGlzLmFtb3VudEEgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFtb3VudEEgKyBkZWx0YSwgMCwgNDgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmFtb3VudEIgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmFtb3VudEIgKyBkZWx0YSwgMCwgNDgpO1xuICAgIH1cbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpbmsod2hpY2ggPT09ICdBJyA/IDEuMCA6IDEuMTQpO1xuICAgIHRoaXMudXBkYXRlQ2FudmFzTGFiZWxzKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRBbW91bnRzKGE6IG51bWJlciwgYjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudmF0UGhhc2UgIT09ICdpZGxlJykgcmV0dXJuO1xuICAgIHRoaXMuYW1vdW50QSA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoYSksIDAsIDQ4KTtcbiAgICB0aGlzLmFtb3VudEIgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKGIpLCAwLCA0OCk7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheUNsaW5rKDEuMDYpO1xuICAgIHRoaXMudXBkYXRlQ2FudmFzTGFiZWxzKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseVNjYWxlRmFjdG9yKGZhY3RvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy52YXRQaGFzZSAhPT0gJ2lkbGUnKSByZXR1cm47XG4gICAgY29uc3QgbmV4dEEgPSB0aGlzLmN1cnJlbnRPcmRlci5iYXNlQSAqIGZhY3RvcjtcbiAgICBjb25zdCBuZXh0QiA9IHRoaXMuY3VycmVudE9yZGVyLmJhc2VCICogZmFjdG9yO1xuICAgIGlmIChOdW1iZXIuaXNJbnRlZ2VyKG5leHRBKSAmJiBOdW1iZXIuaXNJbnRlZ2VyKG5leHRCKSAmJiBuZXh0QSA+PSAxICYmIG5leHRCID49IDEgJiYgbmV4dEEgPD0gNDggJiYgbmV4dEIgPD0gNDgpIHtcbiAgICAgIHRoaXMuYW1vdW50QSA9IG5leHRBO1xuICAgICAgdGhpcy5hbW91bnRCID0gbmV4dEI7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpbmsoZmFjdG9yID49IDEgPyAxLjE4IDogMC45Mik7XG4gICAgICB0aGlzLnVwZGF0ZUNhbnZhc0xhYmVscygpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gR2VudGx5IHJvdW5kIG9yIHBsYXkgbG93IGNsaW5rIGlmIG5vbi1pbnRlZ2VyXG4gICAgICBjb25zdCByb3VuZGVkQSA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQobmV4dEEpKTtcbiAgICAgIGNvbnN0IHJvdW5kZWRCID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChuZXh0QikpO1xuICAgICAgdGhpcy5hbW91bnRBID0gUGhhc2VyLk1hdGguQ2xhbXAocm91bmRlZEEsIDEsIDQ4KTtcbiAgICAgIHRoaXMuYW1vdW50QiA9IFBoYXNlci5NYXRoLkNsYW1wKHJvdW5kZWRCLCAxLCA0OCk7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2xpbmsoMC44NCk7XG4gICAgICB0aGlzLnVwZGF0ZUNhbnZhc0xhYmVscygpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclBvdXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy52YXRQaGFzZSAhPT0gJ2lkbGUnKSByZXR1cm47XG4gICAgaWYgKHRoaXMuYW1vdW50QSArIHRoaXMuYW1vdW50QiA8PSAwKSByZXR1cm47XG5cbiAgICB0aGlzLnZhdFBoYXNlID0gJ3BvdXJpbmcnO1xuICAgIHRoaXMucG91clByb2dyZXNzID0gMDtcbiAgICB0aGlzLnBlbmRpbmdFdmFsID0gZXZhbHVhdGVCYXRjaChcbiAgICAgIHRoaXMuY3VycmVudE9yZGVyLFxuICAgICAgdGhpcy5hbW91bnRBLFxuICAgICAgdGhpcy5hbW91bnRCLFxuICAgICAgdGhpcy5yaW5zZXNUaGlzT3JkZXIsXG4gICAgKTtcbiAgICB0aGlzLnZhdENvbG9yTnVtID0gdGhpcy5wZW5kaW5nRXZhbC5wb3VyZWRDb2xvck51bTtcbiAgICB0aGlzLnNvdW5kQ3RybC5wbGF5UG91cigpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclJpbnNlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICh0aGlzLnZhdFBoYXNlICE9PSAnYm90Y2hlZCcgJiYgdGhpcy52YXRQaGFzZSAhPT0gJ2lkbGUnKSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLnZhdFBoYXNlID0gJ3JpbnNpbmcnO1xuICAgIHRoaXMucmluc2VQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5sYXN0RXZhbHVhdGlvbiA9IG51bGw7XG4gICAgdGhpcy5zb3VuZEN0cmwucGxheVJpbnNlKCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBhZHZhbmNlT3JkZXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy52YXRQaGFzZSAhPT0gJ21hdGNoZWQnKSByZXR1cm47XG5cbiAgICBjb25zdCBzaGlmdERlZiA9IGdldFNoaWZ0RGVmKHRoaXMuc2hpZnROdW1iZXIpO1xuXG4gICAgaWYgKHRoaXMuaXNSb3lhbE9yZGVyKSB7XG4gICAgICAvLyBSb3lhbCBjb21taXNzaW9uIGZpbmlzaGVkISBVbmxvY2sgcGlnbWVudCBhbmQgc2hvdyBzaGlmdCBjb21wbGV0ZVxuICAgICAgaWYgKHNoaWZ0RGVmLnVubG9ja1BpZ21lbnQpIHtcbiAgICAgICAgdGhpcy51bmxvY2tlZFBpZ21lbnRzLmFkZChzaGlmdERlZi51bmxvY2tQaWdtZW50KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblNhdmVQcm9ncmVzcyh7XG4gICAgICAgIGJlc3RTdGFyczogdGhpcy5zdGFycyxcbiAgICAgICAgaGlnaGVzdFNoaWZ0OiB0aGlzLnNoaWZ0TnVtYmVyICsgMSxcbiAgICAgICAgdW5sb2NrZWRQaWdtZW50czogQXJyYXkuZnJvbSh0aGlzLnVubG9ja2VkUGlnbWVudHMpLFxuICAgICAgfSk7XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25TaGlmdENvbXBsZXRlKFxuICAgICAgICB0aGlzLnNoaWZ0TnVtYmVyLFxuICAgICAgICB0aGlzLnNoaWZ0U3RhcnNFYXJuZWQsXG4gICAgICAgIHNoaWZ0RGVmLnVubG9ja1BpZ21lbnQsXG4gICAgICAgIHRydWUsXG4gICAgICApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm9yZGVySW5kZXggKyAxIDwgc2hpZnREZWYub3JkZXJzLmxlbmd0aCkge1xuICAgICAgdGhpcy5sb2FkT3JkZXIodGhpcy5zaGlmdE51bWJlciwgdGhpcy5vcmRlckluZGV4ICsgMSwgZmFsc2UpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gRW5kIG9mIHRoZSAzIHJlZ3VsYXIgc2hpZnQgb3JkZXJzIVxuICAgICAgaWYgKHRoaXMucmluc2VzVGhpc1NoaWZ0ID09PSAwKSB7XG4gICAgICAgIC8vIFplcm8gYm90Y2hlZCBiYXRjaGVzIC0+IFJveWFsIENvbW1pc3Npb24hXG4gICAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlGYW5mYXJlKCk7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5vblJveWFsUHJvbXB0KHRoaXMuc2hpZnROdW1iZXIsIHNoaWZ0RGVmLnJveWFsQ29tbWlzc2lvbik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBpZiAoc2hpZnREZWYudW5sb2NrUGlnbWVudCkge1xuICAgICAgICAgIHRoaXMudW5sb2NrZWRQaWdtZW50cy5hZGQoc2hpZnREZWYudW5sb2NrUGlnbWVudCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5jYWxsYmFja3M/Lm9uU2F2ZVByb2dyZXNzKHtcbiAgICAgICAgICBiZXN0U3RhcnM6IHRoaXMuc3RhcnMsXG4gICAgICAgICAgaGlnaGVzdFNoaWZ0OiB0aGlzLnNoaWZ0TnVtYmVyICsgMSxcbiAgICAgICAgICB1bmxvY2tlZFBpZ21lbnRzOiBBcnJheS5mcm9tKHRoaXMudW5sb2NrZWRQaWdtZW50cyksXG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25TaGlmdENvbXBsZXRlKFxuICAgICAgICAgIHRoaXMuc2hpZnROdW1iZXIsXG4gICAgICAgICAgdGhpcy5zaGlmdFN0YXJzRWFybmVkLFxuICAgICAgICAgIHNoaWZ0RGVmLnVubG9ja1BpZ21lbnQsXG4gICAgICAgICAgZmFsc2UsXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGJlZ2luUm95YWxDb21taXNzaW9uKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZE9yZGVyKHRoaXMuc2hpZnROdW1iZXIsIDMsIHRydWUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgYmVnaW5OZXh0U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5yaW5zZXNUaGlzU2hpZnQgPSAwO1xuICAgIHRoaXMuc2hpZnRTdGFyc0Vhcm5lZCA9IDA7XG4gICAgdGhpcy5sb2FkT3JkZXIodGhpcy5zaGlmdE51bWJlciArIDEsIDAsIGZhbHNlKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkVGltZSArPSBkdFNlY29uZHM7XG5cbiAgICAvLyBVcGRhdGUgYW1iaWVudCBkdXN0IG1vdGVzXG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgbS54ICs9IG0udnggKiBkdFNlY29uZHM7XG4gICAgICBtLnkgKz0gbS52eSAqIGR0U2Vjb25kcztcbiAgICAgIGlmIChtLnggPiB3ICsgMTApIG0ueCA9IC0xMDtcbiAgICAgIGlmIChtLnkgPCAtMTApIG0ueSA9IGggKyAxMDtcbiAgICB9XG5cbiAgICAvLyBQb3VyaW5nIGFuaW1hdGlvblxuICAgIGlmICh0aGlzLnZhdFBoYXNlID09PSAncG91cmluZycgJiYgdGhpcy5wZW5kaW5nRXZhbCkge1xuICAgICAgdGhpcy5wb3VyUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLnBvdXJQcm9ncmVzcyArIGR0U2Vjb25kcyAvIDAuODUpO1xuICAgICAgY29uc3QgZWFzZSA9IE1hdGguc2luKHRoaXMucG91clByb2dyZXNzICogTWF0aC5QSSk7XG4gICAgICB0aGlzLmJlYWtlckFUaWx0ID0gZWFzZSAqIDAuNTY7XG4gICAgICB0aGlzLmJlYWtlckJUaWx0ID0gLWVhc2UgKiAwLjU2O1xuXG4gICAgICBjb25zdCB0YXJnZXRGaWxsID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgICh0aGlzLmFtb3VudEEgKyB0aGlzLmFtb3VudEIpIC8gTWF0aC5tYXgoMSwgdGhpcy5jdXJyZW50T3JkZXIuZXhwZWN0ZWRUb3RhbCksXG4gICAgICAgIDAuMTgsXG4gICAgICAgIDEuMTUsXG4gICAgICApO1xuICAgICAgdGhpcy52YXRGaWxsUmF0aW8gPSBQaGFzZXIuTWF0aC5MaW5lYXIoMCwgTWF0aC5taW4oMSwgdGFyZ2V0RmlsbCksIHRoaXMucG91clByb2dyZXNzKTtcbiAgICAgIGNvbnN0IGxpdmVMaXRlcnMgPSBNYXRoLnJvdW5kKCh0aGlzLmFtb3VudEEgKyB0aGlzLmFtb3VudEIpICogdGhpcy5wb3VyUHJvZ3Jlc3MpO1xuICAgICAgdGhpcy52YXRMYWJlbFRleHQuc2V0VGV4dChgVmF0OiAke2xpdmVMaXRlcnN9IC8gJHt0aGlzLmN1cnJlbnRPcmRlci5leHBlY3RlZFRvdGFsfSBMYCk7XG5cbiAgICAgIC8vIFNwYXduIHNwbGFzaCBidWJibGVzIHdoaWxlIHBvdXJpbmdcbiAgICAgIGlmIChNYXRoLnJhbmRvbSgpIDwgMC40NSkge1xuICAgICAgICB0aGlzLmZ4UGFydGljbGVzLnB1c2goe1xuICAgICAgICAgIGtpbmQ6ICdidWJibGUnLFxuICAgICAgICAgIHg6IHRoaXMudmF0UG9zLnggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA5MCAqIHRoaXMudmF0UG9zLnNjYWxlLFxuICAgICAgICAgIHk6IHRoaXMudmF0UG9zLnkgLSAxNCAqIHRoaXMudmF0UG9zLnNjYWxlICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjYgKiB0aGlzLnZhdFBvcy5zY2FsZSxcbiAgICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjYsXG4gICAgICAgICAgdnk6IC0yMCAtIE1hdGgucmFuZG9tKCkgKiAyOCxcbiAgICAgICAgICByOiAzICsgTWF0aC5yYW5kb20oKSAqIDQsXG4gICAgICAgICAgYWxwaGE6IDAuODUsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgICAgY29sb3I6IHRoaXMudmF0Q29sb3JOdW0sXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5wb3VyUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLmJlYWtlckFUaWx0ID0gMDtcbiAgICAgICAgdGhpcy5iZWFrZXJCVGlsdCA9IDA7XG4gICAgICAgIHRoaXMuY29tcGxldGVQb3VyRXZhbHVhdGlvbih0aGlzLnBlbmRpbmdFdmFsKTtcbiAgICAgICAgdGhpcy5wZW5kaW5nRXZhbCA9IG51bGw7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmluc2luZyBhbmltYXRpb25cbiAgICBpZiAodGhpcy52YXRQaGFzZSA9PT0gJ3JpbnNpbmcnKSB7XG4gICAgICB0aGlzLnJpbnNlUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLnJpbnNlUHJvZ3Jlc3MgKyBkdFNlY29uZHMgLyAwLjQ4KTtcbiAgICAgIHRoaXMudmF0RmlsbFJhdGlvID0gTWF0aC5tYXgoMCwgMSAtIHRoaXMucmluc2VQcm9ncmVzcyk7XG4gICAgICB0aGlzLnZhdENvbG9yTnVtID0gMHg1YWI3Y2M7XG4gICAgICBpZiAodGhpcy5yaW5zZVByb2dyZXNzID49IDEpIHtcbiAgICAgICAgdGhpcy52YXRQaGFzZSA9ICdpZGxlJztcbiAgICAgICAgdGhpcy52YXRGaWxsUmF0aW8gPSAwO1xuICAgICAgICB0aGlzLnVwZGF0ZUNhbnZhc0xhYmVscygpO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIENvbnRpbnVvdXMgZml6emluZyBzbW9rZSB3aGVuIGJvdGNoZWRcbiAgICBpZiAodGhpcy52YXRQaGFzZSA9PT0gJ2JvdGNoZWQnICYmIE1hdGgucmFuZG9tKCkgPCAwLjI4KSB7XG4gICAgICB0aGlzLmZ4UGFydGljbGVzLnB1c2goe1xuICAgICAgICBraW5kOiAnc21va2UnLFxuICAgICAgICB4OiB0aGlzLnZhdFBvcy54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTEwICogdGhpcy52YXRQb3Muc2NhbGUsXG4gICAgICAgIHk6IHRoaXMudmF0UG9zLnkgLSAyMCAqIHRoaXMudmF0UG9zLnNjYWxlLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMjQsXG4gICAgICAgIHZ5OiAtNDIgLSBNYXRoLnJhbmRvbSgpICogMzUsXG4gICAgICAgIHI6IDEwICsgTWF0aC5yYW5kb20oKSAqIDE0LFxuICAgICAgICBhbHBoYTogMC42MixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMS4wICsgTWF0aC5yYW5kb20oKSAqIDAuNDUsXG4gICAgICAgIGNvbG9yOiAweGQ4Y2ZjMixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEdlbnRsZSBjZWxlYnJhdG9yeSBzaGltbWVyIHdoZW4gbWF0Y2hlZFxuICAgIGlmICh0aGlzLnZhdFBoYXNlID09PSAnbWF0Y2hlZCcgJiYgTWF0aC5yYW5kb20oKSA8IDAuMTYpIHtcbiAgICAgIHRoaXMuZnhQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIGtpbmQ6ICdzcGFya2xlJyxcbiAgICAgICAgeDogdGhpcy52YXRQb3MueCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0MCAqIHRoaXMudmF0UG9zLnNjYWxlLFxuICAgICAgICB5OiB0aGlzLnZhdFBvcy55IC0gMjIgKiB0aGlzLnZhdFBvcy5zY2FsZSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQwICogdGhpcy52YXRQb3Muc2NhbGUsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxOCxcbiAgICAgICAgdnk6IC0yNCAtIE1hdGgucmFuZG9tKCkgKiAyNCxcbiAgICAgICAgcjogMyArIE1hdGgucmFuZG9tKCkgKiAzLjUsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjc1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIGNvbG9yOiAweGZmZTQ4NCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBGWCBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5meFBhcnRpY2xlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZnhQYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHRTZWNvbmRzO1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5meFBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBkdFNlY29uZHM7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0U2Vjb25kcztcbiAgICAgIGlmIChwLmtpbmQgPT09ICdzbW9rZScpIHtcbiAgICAgICAgcC5yICs9IDE0ICogZHRTZWNvbmRzO1xuICAgICAgfVxuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGJlYWtlciByb3RhdGlvbnNcbiAgICB0aGlzLmJlYWtlckFTcHJpdGUuc2V0Um90YXRpb24odGhpcy5iZWFrZXJBVGlsdCk7XG4gICAgdGhpcy5iZWFrZXJCU3ByaXRlLnNldFJvdGF0aW9uKHRoaXMuYmVha2VyQlRpbHQpO1xuXG4gICAgdGhpcy5yZW5kZXJEeW5hbWljTGlxdWlkc0FuZEZ4KCk7XG4gIH1cblxuICBwcml2YXRlIGNvbXBsZXRlUG91ckV2YWx1YXRpb24oZXZhbFJlc3VsdDogQmF0Y2hFdmFsdWF0aW9uKTogdm9pZCB7XG4gICAgdGhpcy5sYXN0RXZhbHVhdGlvbiA9IGV2YWxSZXN1bHQ7XG4gICAgaWYgKGV2YWxSZXN1bHQuc3RhdHVzID09PSAncGVyZmVjdCcpIHtcbiAgICAgIHRoaXMudmF0UGhhc2UgPSAnbWF0Y2hlZCc7XG4gICAgICB0aGlzLnN0YXJzICs9IGV2YWxSZXN1bHQuc3RhcnNFYXJuZWQ7XG4gICAgICB0aGlzLnNoaWZ0U3RhcnNFYXJuZWQgKz0gZXZhbFJlc3VsdC5zdGFyc0Vhcm5lZDtcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLnNvdW5kQ3RybC5wbGF5Q2hpbWUoKTtcbiAgICAgIHRoaXMudGV4dGlsZVNwcml0ZS5zZXRUaW50KGV2YWxSZXN1bHQudGFyZ2V0Q29sb3JOdW0pO1xuXG4gICAgICAvLyBCdXJzdCBvZiBnb2xkZW4gY2VsZWJyYXRpb24gc3BhcmtsZXNcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjI7IGkrKykge1xuICAgICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gMjI7XG4gICAgICAgIGNvbnN0IHNwZWVkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogNzA7XG4gICAgICAgIHRoaXMuZnhQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAga2luZDogJ3NwYXJrbGUnLFxuICAgICAgICAgIHg6IHRoaXMudmF0UG9zLngsXG4gICAgICAgICAgeTogdGhpcy52YXRQb3MueSAtIDIwICogdGhpcy52YXRQb3Muc2NhbGUsXG4gICAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDMwLFxuICAgICAgICAgIHI6IDQgKyBNYXRoLnJhbmRvbSgpICogNCxcbiAgICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDAuOCArIE1hdGgucmFuZG9tKCkgKiAwLjQsXG4gICAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gMHhmZmU1N2YgOiAweGZmZmZmZixcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25TYXZlUHJvZ3Jlc3MoeyBiZXN0U3RhcnM6IHRoaXMuc3RhcnMgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudmF0UGhhc2UgPSAnYm90Y2hlZCc7XG4gICAgICB0aGlzLnJpbnNlc1RoaXNPcmRlciArPSAxO1xuICAgICAgdGhpcy5yaW5zZXNUaGlzU2hpZnQgKz0gMTtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc291bmRDdHJsLnBsYXlGaXp6KCk7XG5cbiAgICAgIC8vIEltbWVkaWF0ZSBidXJzdCBvZiBzaXp6bGluZyBzbW9rZSBwdWZmc1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNDsgaSsrKSB7XG4gICAgICAgIHRoaXMuZnhQYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgICAga2luZDogJ3Ntb2tlJyxcbiAgICAgICAgICB4OiB0aGlzLnZhdFBvcy54ICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTAwICogdGhpcy52YXRQb3Muc2NhbGUsXG4gICAgICAgICAgeTogdGhpcy52YXRQb3MueSAtIDIwICogdGhpcy52YXRQb3Muc2NhbGUsXG4gICAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ1LFxuICAgICAgICAgIHZ5OiAtNTUgLSBNYXRoLnJhbmRvbSgpICogNTUsXG4gICAgICAgICAgcjogMTIgKyBNYXRoLnJhbmRvbSgpICogMTQsXG4gICAgICAgICAgYWxwaGE6IDAuODUsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjkgKyBNYXRoLnJhbmRvbSgpICogMC41LFxuICAgICAgICAgIGNvbG9yOiBldmFsUmVzdWx0LnN0YXR1cyA9PT0gJ3dyb25nX3ZvbHVtZScgPyAweGU4ZGVjOCA6IDB4YzdiZmIyLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnVwZGF0ZUNhbnZhc0xhYmVscygpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNhbnZhc0xhYmVscygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudmF0TGFiZWxUZXh0IHx8ICF0aGlzLmN1cnJlbnRPcmRlcikgcmV0dXJuO1xuICAgIGNvbnN0IHBBID0gUElHTUVOVFNbdGhpcy5jdXJyZW50T3JkZXIucGlnbWVudEFdO1xuICAgIGNvbnN0IHBCID0gUElHTUVOVFNbdGhpcy5jdXJyZW50T3JkZXIucGlnbWVudEJdO1xuICAgIGNvbnN0IHBvdXJlZFRvdGFsID0gdGhpcy52YXRQaGFzZSA9PT0gJ2lkbGUnID8gMCA6IHRoaXMuYW1vdW50QSArIHRoaXMuYW1vdW50QjtcbiAgICB0aGlzLnZhdExhYmVsVGV4dC5zZXRUZXh0KFxuICAgICAgYFZhdDogJHtwb3VyZWRUb3RhbH0gLyAke3RoaXMuY3VycmVudE9yZGVyLmV4cGVjdGVkVG90YWx9IExgLFxuICAgICk7XG4gICAgdGhpcy5iZWFrZXJBTGFiZWxUZXh0LnNldFRleHQoYCR7cEEubmFtZX06ICR7dGhpcy5hbW91bnRBfSBMYCk7XG4gICAgdGhpcy5iZWFrZXJCTGFiZWxUZXh0LnNldFRleHQoYCR7cEIubmFtZX06ICR7dGhpcy5hbW91bnRCfSBMYCk7XG4gICAgdGhpcy5zd2F0Y2hMYWJlbFRleHQuc2V0VGV4dCh0aGlzLmN1cnJlbnRPcmRlci50ZXh0aWxlTmFtZSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckR5bmFtaWNMaXF1aWRzQW5kRngoKTogdm9pZCB7XG4gICAgdGhpcy5saXF1aWRHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMuYmVha2VyTGlxdWlkR3JhcGhpY3MuY2xlYXIoKTtcbiAgICB0aGlzLmZ4R3JhcGhpY3MuY2xlYXIoKTtcblxuICAgIGNvbnN0IHBBID0gUElHTUVOVFNbdGhpcy5jdXJyZW50T3JkZXIucGlnbWVudEFdO1xuICAgIGNvbnN0IHBCID0gUElHTUVOVFNbdGhpcy5jdXJyZW50T3JkZXIucGlnbWVudEJdO1xuXG4gICAgLy8gMS4gUmVuZGVyIGdsb3dpbmcgbGlxdWlkIGluc2lkZSBCZWFrZXIgQSAmIEJlYWtlciBCXG4gICAgY29uc3QgbWF4UmVmID0gTWF0aC5tYXgoXG4gICAgICAxMixcbiAgICAgIE1hdGguY2VpbChNYXRoLm1heCh0aGlzLmN1cnJlbnRPcmRlci5leHBlY3RlZEEsIHRoaXMuY3VycmVudE9yZGVyLmV4cGVjdGVkQikgKiAxLjI1KSxcbiAgICAgIHRoaXMuYW1vdW50QSxcbiAgICAgIHRoaXMuYW1vdW50QixcbiAgICApO1xuICAgIHRoaXMuZHJhd0JlYWtlckxpcXVpZChcbiAgICAgIHRoaXMuYmVha2VyQVBvcy54LFxuICAgICAgdGhpcy5iZWFrZXJBUG9zLnksXG4gICAgICB0aGlzLmJlYWtlckFQb3Muc2NhbGUsXG4gICAgICB0aGlzLmJlYWtlckFUaWx0LFxuICAgICAgdGhpcy5hbW91bnRBIC8gbWF4UmVmLFxuICAgICAgcEEubnVtLFxuICAgICAgZmFsc2UsXG4gICAgKTtcbiAgICB0aGlzLmRyYXdCZWFrZXJMaXF1aWQoXG4gICAgICB0aGlzLmJlYWtlckJQb3MueCxcbiAgICAgIHRoaXMuYmVha2VyQlBvcy55LFxuICAgICAgdGhpcy5iZWFrZXJCUG9zLnNjYWxlLFxuICAgICAgdGhpcy5iZWFrZXJCVGlsdCxcbiAgICAgIHRoaXMuYW1vdW50QiAvIG1heFJlZixcbiAgICAgIHBCLm51bSxcbiAgICAgIHRydWUsXG4gICAgKTtcblxuICAgIC8vIDIuIFJlbmRlciBibGVuZGVkIGpld2VsLXRvbmVkIGxpcXVpZCBzdXJmYWNlIHNudWdseSBpbnNpZGUgdGhlIGNvcHBlciB2YXQgYmFzaW5cbiAgICBpZiAodGhpcy52YXRGaWxsUmF0aW8gPiAwLjAxKSB7XG4gICAgICBjb25zdCB2cyA9IHRoaXMudmF0UG9zLnNjYWxlO1xuICAgICAgY29uc3QgY3ggPSB0aGlzLnZhdFBvcy54O1xuICAgICAgLy8gU2l0IG5hdHVyYWxseSBpbnNpZGUgdGhlIGhhbW1lcmVkIGNvcHBlciBiYXNpbiBhbmQgcmlzZSB0b3dhcmQgdGhlIHJpbSBhcyBmaWxsIGluY3JlYXNlc1xuICAgICAgY29uc3QgY3kgPSB0aGlzLnZhdFBvcy55IC0gKDIgKyB0aGlzLnZhdEZpbGxSYXRpbyAqIDIwKSAqIHZzO1xuICAgICAgY29uc3QgcnggPSAoMTQ2ICsgdGhpcy52YXRGaWxsUmF0aW8gKiAyNCkgKiB2cztcbiAgICAgIGNvbnN0IHJ5ID0gKDY2ICsgdGhpcy52YXRGaWxsUmF0aW8gKiAxNCkgKiB2cztcblxuICAgICAgLy8gU3VidGxlIGRlZXBlciBsaXF1aWQgZWRnZSBzaGFkb3dcbiAgICAgIHRoaXMubGlxdWlkR3JhcGhpY3MuZmlsbFN0eWxlKDB4MWEwZDA2LCAwLjM1KTtcbiAgICAgIHRoaXMubGlxdWlkR3JhcGhpY3MuZmlsbEVsbGlwc2UoY3gsIGN5ICsgNCAqIHZzLCByeCAqIDIuMDIsIHJ5ICogMi4wMik7XG5cbiAgICAgIC8vIEJhc2UgbHVtaW5vdXMgamV3ZWwtdG9uZWQgZHllIHBvb2xcbiAgICAgIHRoaXMubGlxdWlkR3JhcGhpY3MuZmlsbFN0eWxlKHRoaXMudmF0Q29sb3JOdW0sIDAuOTQpO1xuICAgICAgdGhpcy5saXF1aWRHcmFwaGljcy5maWxsRWxsaXBzZShjeCwgY3ksIHJ4ICogMiwgcnkgKiAyKTtcblxuICAgICAgLy8gSW5uZXIgc3VubGl0IHNwZWN1bGFyIHNoaW1tZXIgJiBhbmltYXRlZCBjb25jZW50cmljIHJpcHBsZXNcbiAgICAgIGNvbnN0IHJpcHBsZVB1bHNlID0gKE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAzLjQpICsgMSkgKiAwLjU7XG4gICAgICB0aGlzLmxpcXVpZEdyYXBoaWNzLmxpbmVTdHlsZSgyLjUgKiB2cywgMHhmZmZmZmYsIDAuMjQgKyByaXBwbGVQdWxzZSAqIDAuMTQpO1xuICAgICAgdGhpcy5saXF1aWRHcmFwaGljcy5zdHJva2VFbGxpcHNlKFxuICAgICAgICBjeCxcbiAgICAgICAgY3ksXG4gICAgICAgIHJ4ICogKDEuMTUgKyByaXBwbGVQdWxzZSAqIDAuMjUpLFxuICAgICAgICByeSAqICgxLjE1ICsgcmlwcGxlUHVsc2UgKiAwLjI1KSxcbiAgICAgICk7XG4gICAgICB0aGlzLmxpcXVpZEdyYXBoaWNzLmxpbmVTdHlsZSgyICogdnMsIDB4ZmZmNWQ2LCAwLjIyKTtcbiAgICAgIHRoaXMubGlxdWlkR3JhcGhpY3Muc3Ryb2tlRWxsaXBzZShcbiAgICAgICAgY3gsXG4gICAgICAgIGN5LFxuICAgICAgICByeCAqICgwLjYyICsgKDEgLSByaXBwbGVQdWxzZSkgKiAwLjI0KSxcbiAgICAgICAgcnkgKiAoMC42MiArICgxIC0gcmlwcGxlUHVsc2UpICogMC4yNCksXG4gICAgICApO1xuXG4gICAgICAvLyBTb2Z0IHRvcC1sZWZ0IHN1bmxpZ2h0IGNyZXNjZW50IGhpZ2hsaWdodFxuICAgICAgdGhpcy5saXF1aWRHcmFwaGljcy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuMjQpO1xuICAgICAgdGhpcy5saXF1aWRHcmFwaGljcy5maWxsRWxsaXBzZShjeCAtIHJ4ICogMC4zMiwgY3kgLSByeSAqIDAuMjQsIHJ4ICogMC43MiwgcnkgKiAwLjM0KTtcbiAgICB9XG5cbiAgICAvLyAzLiBSZW5kZXIgdHdpbiBjdXJ2aW5nIGxpcXVpZCBwb3VyIHN0cmVhbXMgd2hpbGUgcG91cmluZ1xuICAgIGlmICh0aGlzLnZhdFBoYXNlID09PSAncG91cmluZycgJiYgdGhpcy5wb3VyUHJvZ3Jlc3MgPiAwLjEyICYmIHRoaXMucG91clByb2dyZXNzIDwgMC45KSB7XG4gICAgICBjb25zdCB2cyA9IHRoaXMudmF0UG9zLnNjYWxlO1xuICAgICAgY29uc3QgdGFyZ2V0WCA9IHRoaXMudmF0UG9zLng7XG4gICAgICBjb25zdCB0YXJnZXRZID0gdGhpcy52YXRQb3MueSAtIDE2ICogdnM7XG5cbiAgICAgIGNvbnN0IHN0YXJ0QVggPSB0aGlzLmJlYWtlckFQb3MueCArIDg2ICogdGhpcy5iZWFrZXJBUG9zLnNjYWxlO1xuICAgICAgY29uc3Qgc3RhcnRBWSA9IHRoaXMuYmVha2VyQVBvcy55IC0gMzYgKiB0aGlzLmJlYWtlckFQb3Muc2NhbGU7XG4gICAgICBjb25zdCBzdGFydEJYID0gdGhpcy5iZWFrZXJCUG9zLnggLSA4NiAqIHRoaXMuYmVha2VyQlBvcy5zY2FsZTtcbiAgICAgIGNvbnN0IHN0YXJ0QlkgPSB0aGlzLmJlYWtlckJQb3MueSAtIDM2ICogdGhpcy5iZWFrZXJCUG9zLnNjYWxlO1xuXG4gICAgICBjb25zdCBzdHJlYW1XaWR0aCA9IE1hdGgubWF4KDUsIDExICogdnMpO1xuICAgICAgaWYgKHRoaXMuYW1vdW50QSA+IDApIHtcbiAgICAgICAgdGhpcy5kcmF3UG91ckFyYyhzdGFydEFYLCBzdGFydEFZLCB0YXJnZXRYIC0gMTYgKiB2cywgdGFyZ2V0WSwgcEEubnVtLCBzdHJlYW1XaWR0aCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5hbW91bnRCID4gMCkge1xuICAgICAgICB0aGlzLmRyYXdQb3VyQXJjKHN0YXJ0QlgsIHN0YXJ0QlksIHRhcmdldFggKyAxNiAqIHZzLCB0YXJnZXRZLCBwQi5udW0sIHN0cmVhbVdpZHRoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBSZW5kZXIgYW1iaWVudCBzdW5saXQgZHVzdCBtb3Rlc1xuICAgIGZvciAoY29uc3QgbSBvZiB0aGlzLmR1c3RNb3Rlcykge1xuICAgICAgY29uc3QgdHcgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAyLjIgKyBtLnBoYXNlKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUoMHhmZmU5YjUsIG0uYWxwaGEgKiB0dyk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbENpcmNsZShtLngsIG0ueSwgbS5yKTtcbiAgICB9XG5cbiAgICAvLyA1LiBSZW5kZXIgc21va2UsIGJ1YmJsZXMsIGFuZCBnb2xkZW4gc3BhcmtsZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5meFBhcnRpY2xlcykge1xuICAgICAgaWYgKHAua2luZCA9PT0gJ3Ntb2tlJykge1xuICAgICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbFN0eWxlKHAuY29sb3IsIHAuYWxwaGEgKiAwLjU4KTtcbiAgICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxDaXJjbGUocC54LCBwLnksIHAucik7XG4gICAgICB9IGVsc2UgaWYgKHAua2luZCA9PT0gJ3NwYXJrbGUnKSB7XG4gICAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUocC5jb2xvciwgcC5hbHBoYSk7XG4gICAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnIpO1xuICAgICAgICB0aGlzLmZ4R3JhcGhpY3MuZmlsbFN0eWxlKDB4ZmZmZmZmLCBwLmFscGhhICogMC45KTtcbiAgICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxDaXJjbGUocC54LCBwLnksIHAuciAqIDAuNDUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxTdHlsZShwLmNvbG9yLCBwLmFscGhhICogMC44NSk7XG4gICAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsQ2lyY2xlKHAueCwgcC55LCBwLnIpO1xuICAgICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDEsIDB4ZmZmZmZmLCBwLmFscGhhICogMC42NSk7XG4gICAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VDaXJjbGUocC54LCBwLnksIHAucik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVha2VyTGlxdWlkKFxuICAgIGN4OiBudW1iZXIsXG4gICAgY3k6IG51bWJlcixcbiAgICBzY2FsZTogbnVtYmVyLFxuICAgIHRpbHRSYWQ6IG51bWJlcixcbiAgICBmaWxsRnJhY3Rpb246IG51bWJlcixcbiAgICBjb2xvck51bTogbnVtYmVyLFxuICAgIGZsaXBwZWQ6IGJvb2xlYW4sXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBQaGFzZXIuTWF0aC5DbGFtcChmaWxsRnJhY3Rpb24sIDAsIDEpO1xuICAgIGlmIChjbGFtcGVkIDw9IDAuMDEpIHJldHVybjtcblxuICAgIC8vIFN1YnRsZSB2aXN1YWwgcmVkdWN0aW9uIHdoaWxlIHBvdXJpbmdcbiAgICBjb25zdCBwb3VyU2hyaW5rID0gdGhpcy52YXRQaGFzZSA9PT0gJ3BvdXJpbmcnID8gMSAtIHRoaXMucG91clByb2dyZXNzICogMC43MiA6IDE7XG4gICAgY29uc3QgZiA9IGNsYW1wZWQgKiBwb3VyU2hyaW5rO1xuICAgIGlmIChmIDw9IDAuMDIpIHJldHVybjtcblxuICAgIGNvbnN0IGxpcXVpZFcgPSAxNDggKiBzY2FsZTtcbiAgICBjb25zdCBtYXhMaXF1aWRIID0gMjEwICogc2NhbGU7XG4gICAgY29uc3QgbGlxdWlkSCA9IE1hdGgubWF4KDIwICogc2NhbGUsIG1heExpcXVpZEggKiBmKTtcbiAgICBjb25zdCBvZmZzZXRYID0gKGZsaXBwZWQgPyA4IDogLTgpICogc2NhbGUgKyBNYXRoLnNpbih0aWx0UmFkKSAqIDE4ICogc2NhbGU7XG4gICAgY29uc3QgYm90dG9tWSA9IGN5ICsgMTQ4ICogc2NhbGU7XG4gICAgY29uc3QgdG9wWSA9IGJvdHRvbVkgLSBsaXF1aWRIO1xuXG4gICAgLy8gVHJhbnNsdWNlbnQgamV3ZWwtdG9uZWQgY29sdW1uIGluc2lkZSB0aGUgY2xlYXIgZ2xhc3MgYmVha2VyXG4gICAgdGhpcy5iZWFrZXJMaXF1aWRHcmFwaGljcy5maWxsU3R5bGUoY29sb3JOdW0sIDAuNzQpO1xuICAgIHRoaXMuYmVha2VyTGlxdWlkR3JhcGhpY3MuZmlsbFJvdW5kZWRSZWN0KFxuICAgICAgY3ggKyBvZmZzZXRYIC0gbGlxdWlkVyAqIDAuNSxcbiAgICAgIHRvcFksXG4gICAgICBsaXF1aWRXLFxuICAgICAgbGlxdWlkSCxcbiAgICAgIDE0ICogc2NhbGUsXG4gICAgKTtcblxuICAgIC8vIFRvcCBlbGxpcHRpY2FsIGxpcXVpZCBtZW5pc2N1c1xuICAgIHRoaXMuYmVha2VyTGlxdWlkR3JhcGhpY3MuZmlsbFN0eWxlKGNvbG9yTnVtLCAwLjkyKTtcbiAgICB0aGlzLmJlYWtlckxpcXVpZEdyYXBoaWNzLmZpbGxFbGxpcHNlKGN4ICsgb2Zmc2V0WCwgdG9wWSArIDIgKiBzY2FsZSwgbGlxdWlkVywgMjQgKiBzY2FsZSk7XG5cbiAgICAvLyBHbGFzcyBzcGVjdWxhciBoaWdobGlnaHQgZ2xpbnRcbiAgICB0aGlzLmJlYWtlckxpcXVpZEdyYXBoaWNzLmZpbGxTdHlsZSgweGZmZmZmZiwgMC4zNCk7XG4gICAgdGhpcy5iZWFrZXJMaXF1aWRHcmFwaGljcy5maWxsRWxsaXBzZShcbiAgICAgIGN4ICsgb2Zmc2V0WCAtIGxpcXVpZFcgKiAwLjIsXG4gICAgICB0b3BZICsgMiAqIHNjYWxlLFxuICAgICAgbGlxdWlkVyAqIDAuMzYsXG4gICAgICA5ICogc2NhbGUsXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1BvdXJBcmMoXG4gICAgeDA6IG51bWJlcixcbiAgICB5MDogbnVtYmVyLFxuICAgIHgyOiBudW1iZXIsXG4gICAgeTI6IG51bWJlcixcbiAgICBjb2xvck51bTogbnVtYmVyLFxuICAgIHdpZHRoOiBudW1iZXIsXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGN0cmxYID0gKHgwICsgeDIpICogMC41O1xuICAgIGNvbnN0IGN0cmxZID0gTWF0aC5taW4oeTAsIHkyKSAtIDI0O1xuICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUod2lkdGgsIGNvbG9yTnVtLCAwLjkyKTtcbiAgICB0aGlzLmZ4R3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5meEdyYXBoaWNzLm1vdmVUbyh4MCwgeTApO1xuICAgIGNvbnN0IHN0ZXBzID0gMTI7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgY29uc3QgdCA9IGkgLyBzdGVwcztcbiAgICAgIGNvbnN0IGludiA9IDEgLSB0O1xuICAgICAgY29uc3QgcHggPSBpbnYgKiBpbnYgKiB4MCArIDIgKiBpbnYgKiB0ICogY3RybFggKyB0ICogdCAqIHgyO1xuICAgICAgY29uc3QgcHkgPSBpbnYgKiBpbnYgKiB5MCArIDIgKiBpbnYgKiB0ICogY3RybFkgKyB0ICogdCAqIHkyO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVUbyhweCwgcHkpO1xuICAgIH1cbiAgICB0aGlzLmZ4R3JhcGhpY3Muc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gSW5uZXIgYnJpZ2h0IHNoZWVuIHRocmVhZFxuICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUod2lkdGggKiAwLjM1LCAweGZmZmZmZiwgMC40NSk7XG4gICAgdGhpcy5meEdyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgIHRoaXMuZnhHcmFwaGljcy5tb3ZlVG8oeDAsIHkwKTtcbiAgICBmb3IgKGxldCBpID0gMTsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgaW52ID0gMSAtIHQ7XG4gICAgICBjb25zdCBweCA9IGludiAqIGludiAqIHgwICsgMiAqIGludiAqIHQgKiBjdHJsWCArIHQgKiB0ICogeDI7XG4gICAgICBjb25zdCBweSA9IGludiAqIGludiAqIHkwICsgMiAqIGludiAqIHQgKiBjdHJsWSArIHQgKiB0ICogeTI7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVRvKHB4LCBweSk7XG4gICAgfVxuICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3Qgc2hpZnREZWYgPSBnZXRTaGlmdERlZih0aGlzLnNoaWZ0TnVtYmVyKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNoaWZ0OiB0aGlzLnNoaWZ0TnVtYmVyLFxuICAgICAgb3JkZXJJbmRleDogdGhpcy5vcmRlckluZGV4LFxuICAgICAgdG90YWxPcmRlcnNJblNoaWZ0OiBzaGlmdERlZi5vcmRlcnMubGVuZ3RoLFxuICAgICAgaXNSb3lhbDogdGhpcy5pc1JveWFsT3JkZXIsXG4gICAgICBzY29yZTogdGhpcy5zdGFycyAqIDEwMCxcbiAgICAgIHN0YXJzOiB0aGlzLnN0YXJzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIHJpbnNlc1RoaXNPcmRlcjogdGhpcy5yaW5zZXNUaGlzT3JkZXIsXG4gICAgICByaW5zZXNUaGlzU2hpZnQ6IHRoaXMucmluc2VzVGhpc1NoaWZ0LFxuICAgICAgYW1vdW50QTogdGhpcy5hbW91bnRBLFxuICAgICAgYW1vdW50QjogdGhpcy5hbW91bnRCLFxuICAgICAgdmF0UGhhc2U6IHRoaXMudmF0UGhhc2UsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMudmF0UG9zLngpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMudmF0UG9zLnkpLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3M/Lm9uU3RhdGVDaGFuZ2UoXG4gICAgICB0aGlzLmdldFN0YXRlU25hcHNob3QoKSxcbiAgICAgIHRoaXMuY3VycmVudE9yZGVyLFxuICAgICAgdGhpcy5sYXN0RXZhbHVhdGlvbixcbiAgICApO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgUGlnbWVudElkLCBSYXRpb09yZGVyLCBTaGlmdERlZiB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnREZWZbXSA9IFtcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAxLFxuICAgIHRpdGxlOiAnQXBwcmVudGljZSBEeWUtTWFrZXInLFxuICAgIHVubG9ja1BpZ21lbnQ6ICdjcmltc29uJyxcbiAgICBvcmRlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMV9vMScsXG4gICAgICAgIHRleHRpbGVOYW1lOiAnQ2VyZW1vbmlhbCBTYXNoJyxcbiAgICAgICAgcGlnbWVudEE6ICdpbmRpZ28nLFxuICAgICAgICBwaWdtZW50QjogJ3NhZmZyb24nLFxuICAgICAgICBiYXNlQTogMixcbiAgICAgICAgYmFzZUI6IDMsXG4gICAgICAgIHRhcmdldFR5cGU6ICd0b3RhbCcsXG4gICAgICAgIHRhcmdldFZhbHVlOiAxNSxcbiAgICAgICAgZXhwZWN0ZWRBOiA2LFxuICAgICAgICBleHBlY3RlZEI6IDksXG4gICAgICAgIGV4cGVjdGVkVG90YWw6IDE1LFxuICAgICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEQ3MicsIGE6IDQsIGI6IDYgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3MxX28yJyxcbiAgICAgICAgdGV4dGlsZU5hbWU6ICdHdWlsZCBUdW5pYycsXG4gICAgICAgIHBpZ21lbnRBOiAnaW5kaWdvJyxcbiAgICAgICAgcGlnbWVudEI6ICdzYWZmcm9uJyxcbiAgICAgICAgYmFzZUE6IDMsXG4gICAgICAgIGJhc2VCOiA1LFxuICAgICAgICB0YXJnZXRUeXBlOiAncGlnbWVudEEnLFxuICAgICAgICB0YXJnZXRWYWx1ZTogOSxcbiAgICAgICAgZXhwZWN0ZWRBOiA5LFxuICAgICAgICBleHBlY3RlZEI6IDE1LFxuICAgICAgICBleHBlY3RlZFRvdGFsOiAyNCxcbiAgICAgICAgZ3VpZGVSb3dzOiBbeyBsYWJlbDogJ1x1MDBENzInLCBhOiA2LCBiOiAxMCB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczFfbzMnLFxuICAgICAgICB0ZXh0aWxlTmFtZTogJ0Zlc3RpdmFsIERyYXBlJyxcbiAgICAgICAgcGlnbWVudEE6ICdpbmRpZ28nLFxuICAgICAgICBwaWdtZW50QjogJ3NhZmZyb24nLFxuICAgICAgICBiYXNlQTogNCxcbiAgICAgICAgYmFzZUI6IDMsXG4gICAgICAgIHRhcmdldFR5cGU6ICdwaWdtZW50QicsXG4gICAgICAgIHRhcmdldFZhbHVlOiAxMixcbiAgICAgICAgZXhwZWN0ZWRBOiAxNixcbiAgICAgICAgZXhwZWN0ZWRCOiAxMixcbiAgICAgICAgZXhwZWN0ZWRUb3RhbDogMjgsXG4gICAgICAgIGd1aWRlUm93czogW3sgbGFiZWw6ICdcdTAwRDcyJywgYTogOCwgYjogNiB9XSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICByb3lhbENvbW1pc3Npb246IHtcbiAgICAgIGlkOiAnczFfcm95YWwnLFxuICAgICAgdGV4dGlsZU5hbWU6ICdSb3lhbCBWZWx2ZXQgTWFudGxlJyxcbiAgICAgIHBpZ21lbnRBOiAnaW5kaWdvJyxcbiAgICAgIHBpZ21lbnRCOiAnc2FmZnJvbicsXG4gICAgICBiYXNlQTogMyxcbiAgICAgIGJhc2VCOiA1LFxuICAgICAgdGFyZ2V0VHlwZTogJ3RvdGFsJyxcbiAgICAgIHRhcmdldFZhbHVlOiAzMixcbiAgICAgIGV4cGVjdGVkQTogMTIsXG4gICAgICBleHBlY3RlZEI6IDIwLFxuICAgICAgZXhwZWN0ZWRUb3RhbDogMzIsXG4gICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEQ3MicsIGE6IDYsIGI6IDEwIH1dLFxuICAgICAgaXNSb3lhbDogdHJ1ZSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDIsXG4gICAgdGl0bGU6ICdKb3VybmV5bWFuIENvbG9yaXN0JyxcbiAgICB1bmxvY2tQaWdtZW50OiAnZW1lcmFsZCcsXG4gICAgb3JkZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfbzEnLFxuICAgICAgICB0ZXh0aWxlTmFtZTogJ0FtZXRoeXN0IFNoYXdsJyxcbiAgICAgICAgcGlnbWVudEE6ICdpbmRpZ28nLFxuICAgICAgICBwaWdtZW50QjogJ2NyaW1zb24nLFxuICAgICAgICBiYXNlQTogMyxcbiAgICAgICAgYmFzZUI6IDQsXG4gICAgICAgIHRhcmdldFR5cGU6ICd0b3RhbCcsXG4gICAgICAgIHRhcmdldFZhbHVlOiAyMSxcbiAgICAgICAgZXhwZWN0ZWRBOiA5LFxuICAgICAgICBleHBlY3RlZEI6IDEyLFxuICAgICAgICBleHBlY3RlZFRvdGFsOiAyMSxcbiAgICAgICAgZ3VpZGVSb3dzOiBbeyBsYWJlbDogJ1x1MDBENzInLCBhOiA2LCBiOiA4IH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzMl9vMicsXG4gICAgICAgIHRleHRpbGVOYW1lOiAnTm9ibGUgUmliYm9uJyxcbiAgICAgICAgcGlnbWVudEE6ICdpbmRpZ28nLFxuICAgICAgICBwaWdtZW50QjogJ2NyaW1zb24nLFxuICAgICAgICBiYXNlQTogMTIsXG4gICAgICAgIGJhc2VCOiAxOCxcbiAgICAgICAgdGFyZ2V0VHlwZTogJ3RvdGFsJyxcbiAgICAgICAgdGFyZ2V0VmFsdWU6IDEwLFxuICAgICAgICBleHBlY3RlZEE6IDQsXG4gICAgICAgIGV4cGVjdGVkQjogNixcbiAgICAgICAgZXhwZWN0ZWRUb3RhbDogMTAsXG4gICAgICAgIGd1aWRlUm93czogW3sgbGFiZWw6ICdcdTAwRjcyJywgYTogNiwgYjogOSB9XSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnczJfbzMnLFxuICAgICAgICB0ZXh0aWxlTmFtZTogJ0NvdXJ0eWFyZCBDYW5vcHknLFxuICAgICAgICBwaWdtZW50QTogJ2luZGlnbycsXG4gICAgICAgIHBpZ21lbnRCOiAnY3JpbXNvbicsXG4gICAgICAgIGJhc2VBOiA1LFxuICAgICAgICBiYXNlQjogMixcbiAgICAgICAgdGFyZ2V0VHlwZTogJ3BpZ21lbnRCJyxcbiAgICAgICAgdGFyZ2V0VmFsdWU6IDgsXG4gICAgICAgIGV4cGVjdGVkQTogMjAsXG4gICAgICAgIGV4cGVjdGVkQjogOCxcbiAgICAgICAgZXhwZWN0ZWRUb3RhbDogMjgsXG4gICAgICAgIGd1aWRlUm93czogW3sgbGFiZWw6ICdcdTAwRDcyJywgYTogMTAsIGI6IDQgfV0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgcm95YWxDb21taXNzaW9uOiB7XG4gICAgICBpZDogJ3MyX3JveWFsJyxcbiAgICAgIHRleHRpbGVOYW1lOiAnSW1wZXJpYWwgU2lsayBCYW5uZXInLFxuICAgICAgcGlnbWVudEE6ICdpbmRpZ28nLFxuICAgICAgcGlnbWVudEI6ICdjcmltc29uJyxcbiAgICAgIGJhc2VBOiAxNSxcbiAgICAgIGJhc2VCOiAyNSxcbiAgICAgIHRhcmdldFR5cGU6ICdwaWdtZW50QScsXG4gICAgICB0YXJnZXRWYWx1ZTogOSxcbiAgICAgIGV4cGVjdGVkQTogOSxcbiAgICAgIGV4cGVjdGVkQjogMTUsXG4gICAgICBleHBlY3RlZFRvdGFsOiAyNCxcbiAgICAgIGd1aWRlUm93czogW3sgbGFiZWw6ICdcdTAwRjc1JywgYTogMywgYjogNSB9XSxcbiAgICAgIGlzUm95YWw6IHRydWUsXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIHNoaWZ0TnVtYmVyOiAzLFxuICAgIHRpdGxlOiAnTWFzdGVyIEFsY2hlbWlzdCcsXG4gICAgdW5sb2NrUGlnbWVudDogJ2NvYmFsdCcsXG4gICAgb3JkZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczNfbzEnLFxuICAgICAgICB0ZXh0aWxlTmFtZTogJ1N1bmJ1cnN0IFRhcGVzdHJ5JyxcbiAgICAgICAgcGlnbWVudEE6ICdzYWZmcm9uJyxcbiAgICAgICAgcGlnbWVudEI6ICdjcmltc29uJyxcbiAgICAgICAgYmFzZUE6IDQsXG4gICAgICAgIGJhc2VCOiA1LFxuICAgICAgICB0YXJnZXRUeXBlOiAndG90YWwnLFxuICAgICAgICB0YXJnZXRWYWx1ZTogMjcsXG4gICAgICAgIGV4cGVjdGVkQTogMTIsXG4gICAgICAgIGV4cGVjdGVkQjogMTUsXG4gICAgICAgIGV4cGVjdGVkVG90YWw6IDI3LFxuICAgICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEQ3MicsIGE6IDgsIGI6IDEwIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19vMicsXG4gICAgICAgIHRleHRpbGVOYW1lOiAnSGVhcnRoc2lkZSBDbG9haycsXG4gICAgICAgIHBpZ21lbnRBOiAnc2FmZnJvbicsXG4gICAgICAgIHBpZ21lbnRCOiAnY3JpbXNvbicsXG4gICAgICAgIGJhc2VBOiAxNixcbiAgICAgICAgYmFzZUI6IDI0LFxuICAgICAgICB0YXJnZXRUeXBlOiAncGlnbWVudEInLFxuICAgICAgICB0YXJnZXRWYWx1ZTogNixcbiAgICAgICAgZXhwZWN0ZWRBOiA0LFxuICAgICAgICBleHBlY3RlZEI6IDYsXG4gICAgICAgIGV4cGVjdGVkVG90YWw6IDEwLFxuICAgICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEY3MicsIGE6IDgsIGI6IDEyIH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzM19vMycsXG4gICAgICAgIHRleHRpbGVOYW1lOiAnVmVyZGFudCBBbHRhciBDbG90aCcsXG4gICAgICAgIHBpZ21lbnRBOiAnaW5kaWdvJyxcbiAgICAgICAgcGlnbWVudEI6ICdlbWVyYWxkJyxcbiAgICAgICAgYmFzZUE6IDIsXG4gICAgICAgIGJhc2VCOiA1LFxuICAgICAgICB0YXJnZXRUeXBlOiAndG90YWwnLFxuICAgICAgICB0YXJnZXRWYWx1ZTogMjgsXG4gICAgICAgIGV4cGVjdGVkQTogOCxcbiAgICAgICAgZXhwZWN0ZWRCOiAyMCxcbiAgICAgICAgZXhwZWN0ZWRUb3RhbDogMjgsXG4gICAgICAgIGd1aWRlUm93czogW3sgbGFiZWw6ICdcdTAwRDcyJywgYTogNCwgYjogMTAgfV0sXG4gICAgICB9LFxuICAgIF0sXG4gICAgcm95YWxDb21taXNzaW9uOiB7XG4gICAgICBpZDogJ3MzX3JveWFsJyxcbiAgICAgIHRleHRpbGVOYW1lOiAnU292ZXJlaWduIENvcm9uYXRpb24gUm9iZScsXG4gICAgICBwaWdtZW50QTogJ3NhZmZyb24nLFxuICAgICAgcGlnbWVudEI6ICdjcmltc29uJyxcbiAgICAgIGJhc2VBOiAxNCxcbiAgICAgIGJhc2VCOiAyMSxcbiAgICAgIHRhcmdldFR5cGU6ICd0b3RhbCcsXG4gICAgICB0YXJnZXRWYWx1ZTogMjUsXG4gICAgICBleHBlY3RlZEE6IDEwLFxuICAgICAgZXhwZWN0ZWRCOiAxNSxcbiAgICAgIGV4cGVjdGVkVG90YWw6IDI1LFxuICAgICAgZ3VpZGVSb3dzOiBbeyBsYWJlbDogJ1x1MDBGNzcnLCBhOiAyLCBiOiAzIH1dLFxuICAgICAgaXNSb3lhbDogdHJ1ZSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgc2hpZnROdW1iZXI6IDQsXG4gICAgdGl0bGU6ICdHcmFuZCBHdWlsZG1hc3RlcicsXG4gICAgb3JkZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnczRfbzEnLFxuICAgICAgICB0ZXh0aWxlTmFtZTogJ1BlYWNvY2sgUGF2aWxpb24nLFxuICAgICAgICBwaWdtZW50QTogJ2NvYmFsdCcsXG4gICAgICAgIHBpZ21lbnRCOiAnZW1lcmFsZCcsXG4gICAgICAgIGJhc2VBOiAzLFxuICAgICAgICBiYXNlQjogNyxcbiAgICAgICAgdGFyZ2V0VHlwZTogJ3RvdGFsJyxcbiAgICAgICAgdGFyZ2V0VmFsdWU6IDMwLFxuICAgICAgICBleHBlY3RlZEE6IDksXG4gICAgICAgIGV4cGVjdGVkQjogMjEsXG4gICAgICAgIGV4cGVjdGVkVG90YWw6IDMwLFxuICAgICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEQ3MicsIGE6IDYsIGI6IDE0IH1dLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdzNF9vMicsXG4gICAgICAgIHRleHRpbGVOYW1lOiAnR2lsZGVkIEJyb2NhZGUnLFxuICAgICAgICBwaWdtZW50QTogJ2NvYmFsdCcsXG4gICAgICAgIHBpZ21lbnRCOiAnc2FmZnJvbicsXG4gICAgICAgIGJhc2VBOiAxOCxcbiAgICAgICAgYmFzZUI6IDEyLFxuICAgICAgICB0YXJnZXRUeXBlOiAncGlnbWVudEEnLFxuICAgICAgICB0YXJnZXRWYWx1ZTogOSxcbiAgICAgICAgZXhwZWN0ZWRBOiA5LFxuICAgICAgICBleHBlY3RlZEI6IDYsXG4gICAgICAgIGV4cGVjdGVkVG90YWw6IDE1LFxuICAgICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEY3MycsIGE6IDYsIGI6IDQgfV0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ3M0X28zJyxcbiAgICAgICAgdGV4dGlsZU5hbWU6ICdDZXJlbW9uaWFsIFN0YW5kYXJkJyxcbiAgICAgICAgcGlnbWVudEE6ICdjcmltc29uJyxcbiAgICAgICAgcGlnbWVudEI6ICdlbWVyYWxkJyxcbiAgICAgICAgYmFzZUE6IDUsXG4gICAgICAgIGJhc2VCOiAzLFxuICAgICAgICB0YXJnZXRUeXBlOiAndG90YWwnLFxuICAgICAgICB0YXJnZXRWYWx1ZTogMzIsXG4gICAgICAgIGV4cGVjdGVkQTogMjAsXG4gICAgICAgIGV4cGVjdGVkQjogMTIsXG4gICAgICAgIGV4cGVjdGVkVG90YWw6IDMyLFxuICAgICAgICBndWlkZVJvd3M6IFt7IGxhYmVsOiAnXHUwMEQ3MicsIGE6IDEwLCBiOiA2IH1dLFxuICAgICAgfSxcbiAgICBdLFxuICAgIHJveWFsQ29tbWlzc2lvbjoge1xuICAgICAgaWQ6ICdzNF9yb3lhbCcsXG4gICAgICB0ZXh0aWxlTmFtZTogJ0Nyb3duIEpld2VsIFRhcGVzdHJ5JyxcbiAgICAgIHBpZ21lbnRBOiAnY29iYWx0JyxcbiAgICAgIHBpZ21lbnRCOiAnY3JpbXNvbicsXG4gICAgICBiYXNlQTogMjAsXG4gICAgICBiYXNlQjogMTUsXG4gICAgICB0YXJnZXRUeXBlOiAndG90YWwnLFxuICAgICAgdGFyZ2V0VmFsdWU6IDI4LFxuICAgICAgZXhwZWN0ZWRBOiAxNixcbiAgICAgIGV4cGVjdGVkQjogMTIsXG4gICAgICBleHBlY3RlZFRvdGFsOiAyOCxcbiAgICAgIGd1aWRlUm93czogW3sgbGFiZWw6ICdcdTAwRjc1JywgYTogNCwgYjogMyB9XSxcbiAgICAgIGlzUm95YWw6IHRydWUsXG4gICAgfSxcbiAgfSxcbl07XG5cbmNvbnN0IE1BU1RFUl9URVhUSUxFUyA9IFtcbiAgJ1BhbGFjZSBDdXJ0YWluJyxcbiAgJ0dpbGRlZCBUYXBlc3RyeScsXG4gICdBcnRpc2FuIE1hbnRsZScsXG4gICdJbXBlcmlhbCBCYW5uZXInLFxuICAnQ2VyZW1vbmlhbCBTaWxrJyxcbiAgJ1JveWFsIFZlbHZldCBUcmltJyxcbl07XG5cbmNvbnN0IE1BU1RFUl9QQUlSUzogW1BpZ21lbnRJZCwgUGlnbWVudElkXVtdID0gW1xuICBbJ2luZGlnbycsICdzYWZmcm9uJ10sXG4gIFsnaW5kaWdvJywgJ2NyaW1zb24nXSxcbiAgWydzYWZmcm9uJywgJ2NyaW1zb24nXSxcbiAgWydjb2JhbHQnLCAnZW1lcmFsZCddLFxuICBbJ2NvYmFsdCcsICdzYWZmcm9uJ10sXG4gIFsnaW5kaWdvJywgJ2VtZXJhbGQnXSxcbl07XG5cbmNvbnN0IEJBU0VfUkFUSU9TOiBbbnVtYmVyLCBudW1iZXJdW10gPSBbXG4gIFsyLCAzXSxcbiAgWzMsIDRdLFxuICBbMywgNV0sXG4gIFs0LCA1XSxcbiAgWzIsIDVdLFxuICBbNSwgM10sXG4gIFszLCA3XSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRTaGlmdERlZihzaGlmdE51bWJlcjogbnVtYmVyKTogU2hpZnREZWYge1xuICBpZiAoc2hpZnROdW1iZXIgPD0gU0hJRlRTLmxlbmd0aCkge1xuICAgIHJldHVybiBTSElGVFNbc2hpZnROdW1iZXIgLSAxXTtcbiAgfVxuICAvLyBQcm9jZWR1cmFsIEdyYW5kbWFzdGVyIFNoaWZ0cyBmb3IgZW5kbGVzcyByZXBsYXlhYmlsaXR5XG4gIGNvbnN0IHNlZWQgPSBzaGlmdE51bWJlciAqIDE3O1xuICBjb25zdCBtYWtlT3JkZXIgPSAoaWR4OiBudW1iZXIsIGlzUm95YWwgPSBmYWxzZSk6IFJhdGlvT3JkZXIgPT4ge1xuICAgIGNvbnN0IHBhaXIgPSBNQVNURVJfUEFJUlNbKHNlZWQgKyBpZHgpICUgTUFTVEVSX1BBSVJTLmxlbmd0aF07XG4gICAgY29uc3QgW3VuaXRBLCB1bml0Ql0gPSBCQVNFX1JBVElPU1soc2VlZCArIGlkeCAqIDMpICUgQkFTRV9SQVRJT1MubGVuZ3RoXTtcbiAgICBjb25zdCBzY2FsZURvd24gPSAoaWR4ICUgMiA9PT0gMSkgfHwgaXNSb3lhbDtcbiAgICBjb25zdCBiYXNlTXVsdCA9IHNjYWxlRG93biA/IDMgKyAoKHNlZWQgKyBpZHgpICUgMykgOiAxO1xuICAgIGNvbnN0IHRhcmdldE11bHQgPSBzY2FsZURvd24gPyAyICsgKChzZWVkICsgaWR4KSAlIDIpIDogMyArICgoc2VlZCArIGlkeCkgJSAyKTtcbiAgICBjb25zdCBiYXNlQSA9IHVuaXRBICogYmFzZU11bHQ7XG4gICAgY29uc3QgYmFzZUIgPSB1bml0QiAqIGJhc2VNdWx0O1xuICAgIGNvbnN0IGV4cGVjdGVkQSA9IHVuaXRBICogdGFyZ2V0TXVsdDtcbiAgICBjb25zdCBleHBlY3RlZEIgPSB1bml0QiAqIHRhcmdldE11bHQ7XG4gICAgY29uc3QgZXhwZWN0ZWRUb3RhbCA9IGV4cGVjdGVkQSArIGV4cGVjdGVkQjtcbiAgICBjb25zdCB0YXJnZXRUeXBlczogKCd0b3RhbCcgfCAncGlnbWVudEEnIHwgJ3BpZ21lbnRCJylbXSA9IFsndG90YWwnLCAncGlnbWVudEEnLCAncGlnbWVudEInXTtcbiAgICBjb25zdCB0YXJnZXRUeXBlID0gaXNSb3lhbCA/ICd0b3RhbCcgOiB0YXJnZXRUeXBlc1soc2VlZCArIGlkeCkgJSAzXTtcbiAgICBjb25zdCB0YXJnZXRWYWx1ZSA9XG4gICAgICB0YXJnZXRUeXBlID09PSAndG90YWwnXG4gICAgICAgID8gZXhwZWN0ZWRUb3RhbFxuICAgICAgICA6IHRhcmdldFR5cGUgPT09ICdwaWdtZW50QSdcbiAgICAgICAgICA/IGV4cGVjdGVkQVxuICAgICAgICAgIDogZXhwZWN0ZWRCO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBgcyR7c2hpZnROdW1iZXJ9XyR7aXNSb3lhbCA/ICdyb3lhbCcgOiAnbycgKyAoaWR4ICsgMSl9YCxcbiAgICAgIHRleHRpbGVOYW1lOiBpc1JveWFsXG4gICAgICAgID8gYFJveWFsICR7TUFTVEVSX1RFWFRJTEVTWyhzZWVkICsgaWR4KSAlIE1BU1RFUl9URVhUSUxFUy5sZW5ndGhdfWBcbiAgICAgICAgOiBNQVNURVJfVEVYVElMRVNbKHNlZWQgKyBpZHgpICUgTUFTVEVSX1RFWFRJTEVTLmxlbmd0aF0sXG4gICAgICBwaWdtZW50QTogcGFpclswXSxcbiAgICAgIHBpZ21lbnRCOiBwYWlyWzFdLFxuICAgICAgYmFzZUEsXG4gICAgICBiYXNlQixcbiAgICAgIHRhcmdldFR5cGUsXG4gICAgICB0YXJnZXRWYWx1ZSxcbiAgICAgIGV4cGVjdGVkQSxcbiAgICAgIGV4cGVjdGVkQixcbiAgICAgIGV4cGVjdGVkVG90YWwsXG4gICAgICBndWlkZVJvd3M6IHNjYWxlRG93blxuICAgICAgICA/IFt7IGxhYmVsOiBgXHUwMEY3JHtiYXNlTXVsdH1gLCBhOiB1bml0QSwgYjogdW5pdEIgfV1cbiAgICAgICAgOiBbeyBsYWJlbDogJ1x1MDBENzInLCBhOiB1bml0QSAqIDIsIGI6IHVuaXRCICogMiB9XSxcbiAgICAgIGlzUm95YWwsXG4gICAgfTtcbiAgfTtcblxuICByZXR1cm4ge1xuICAgIHNoaWZ0TnVtYmVyLFxuICAgIHRpdGxlOiBgR3JhbmQgR3VpbGRtYXN0ZXIgJHtzaGlmdE51bWJlciAtIFNISUZUUy5sZW5ndGggKyAxfWAsXG4gICAgb3JkZXJzOiBbbWFrZU9yZGVyKDApLCBtYWtlT3JkZXIoMSksIG1ha2VPcmRlcigyKV0sXG4gICAgcm95YWxDb21taXNzaW9uOiBtYWtlT3JkZXIoMywgdHJ1ZSksXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQmF0Y2hFdmFsdWF0aW9uLCBQaWdtZW50RGVmLCBQaWdtZW50SWQsIFJhdGlvT3JkZXIgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQSUdNRU5UUzogUmVjb3JkPFBpZ21lbnRJZCwgUGlnbWVudERlZj4gPSB7XG4gIGluZGlnbzoge1xuICAgIGlkOiAnaW5kaWdvJyxcbiAgICBuYW1lOiAnSW5kaWdvJyxcbiAgICBoZXg6ICcjMjgzY2E4JyxcbiAgICBudW06IDB4MjgzY2E4LFxuICAgIGhpZ2hsaWdodEhleDogJyM2YjdmZjAnLFxuICB9LFxuICBzYWZmcm9uOiB7XG4gICAgaWQ6ICdzYWZmcm9uJyxcbiAgICBuYW1lOiAnU2FmZnJvbicsXG4gICAgaGV4OiAnI2YyYjMwNScsXG4gICAgbnVtOiAweGYyYjMwNSxcbiAgICBoaWdobGlnaHRIZXg6ICcjZmZlMDczJyxcbiAgfSxcbiAgY3JpbXNvbjoge1xuICAgIGlkOiAnY3JpbXNvbicsXG4gICAgbmFtZTogJ0NyaW1zb24nLFxuICAgIGhleDogJyNjODIyNDYnLFxuICAgIG51bTogMHhjODIyNDYsXG4gICAgaGlnaGxpZ2h0SGV4OiAnI2Y1NmU4YycsXG4gIH0sXG4gIGVtZXJhbGQ6IHtcbiAgICBpZDogJ2VtZXJhbGQnLFxuICAgIG5hbWU6ICdFbWVyYWxkJyxcbiAgICBoZXg6ICcjMTQ5NDU2JyxcbiAgICBudW06IDB4MTQ5NDU2LFxuICAgIGhpZ2hsaWdodEhleDogJyM1Y2UwOWUnLFxuICB9LFxuICBjb2JhbHQ6IHtcbiAgICBpZDogJ2NvYmFsdCcsXG4gICAgbmFtZTogJ0NvYmFsdCcsXG4gICAgaGV4OiAnIzE2NjhjNCcsXG4gICAgbnVtOiAweDE2NjhjNCxcbiAgICBoaWdobGlnaHRIZXg6ICcjNjNhZmZmJyxcbiAgfSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBnY2QoYTogbnVtYmVyLCBiOiBudW1iZXIpOiBudW1iZXIge1xuICBsZXQgeCA9IE1hdGguYWJzKE1hdGgucm91bmQoYSkpO1xuICBsZXQgeSA9IE1hdGguYWJzKE1hdGgucm91bmQoYikpO1xuICB3aGlsZSAoeSAhPT0gMCkge1xuICAgIGNvbnN0IHQgPSB5O1xuICAgIHkgPSB4ICUgeTtcbiAgICB4ID0gdDtcbiAgfVxuICByZXR1cm4geCB8fCAxO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc2ltcGxpZnlSYXRpbyhhOiBudW1iZXIsIGI6IG51bWJlcik6IFtudW1iZXIsIG51bWJlcl0ge1xuICBpZiAoYSA8PSAwICYmIGIgPD0gMCkgcmV0dXJuIFswLCAwXTtcbiAgaWYgKGEgPD0gMCkgcmV0dXJuIFswLCAxXTtcbiAgaWYgKGIgPD0gMCkgcmV0dXJuIFsxLCAwXTtcbiAgY29uc3QgZCA9IGdjZChhLCBiKTtcbiAgcmV0dXJuIFthIC8gZCwgYiAvIGRdO1xufVxuXG5mdW5jdGlvbiBoZXhUb1JnYihoZXg6IHN0cmluZyk6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXSB7XG4gIGNvbnN0IGNsZWFuID0gaGV4LnJlcGxhY2UoJyMnLCAnJyk7XG4gIGNvbnN0IG4gPSBwYXJzZUludChjbGVhbiwgMTYpO1xuICByZXR1cm4gWyhuID4+IDE2KSAmIDI1NSwgKG4gPj4gOCkgJiAyNTUsIG4gJiAyNTVdO1xufVxuXG5mdW5jdGlvbiByZ2JUb0hleChyOiBudW1iZXIsIGc6IG51bWJlciwgYjogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgY2xhbXAgPSAodjogbnVtYmVyKSA9PiBNYXRoLm1heCgwLCBNYXRoLm1pbigyNTUsIE1hdGgucm91bmQodikpKTtcbiAgcmV0dXJuIChcbiAgICAnIycgK1xuICAgIFtjbGFtcChyKSwgY2xhbXAoZyksIGNsYW1wKGIpXVxuICAgICAgLm1hcCgodikgPT4gdi50b1N0cmluZygxNikucGFkU3RhcnQoMiwgJzAnKSlcbiAgICAgIC5qb2luKCcnKVxuICApO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaGV4VG9OdW1iZXIoaGV4OiBzdHJpbmcpOiBudW1iZXIge1xuICByZXR1cm4gcGFyc2VJbnQoaGV4LnJlcGxhY2UoJyMnLCAnJyksIDE2KTtcbn1cblxuLyoqXG4gKiBDdXJhdGVkIG1pZHBvaW50IGpld2VsLXRvbmVkIGNvbG9ycyBmb3IgcGlnbWVudCBwYWlycyBzbyBwaHlzaWNhbCBkeWUgbWl4aW5nXG4gKiAobGlrZSBJbmRpZ28gKyBTYWZmcm9uIC0+IEx1bWlub3VzIEphZGUvVGVhbCkgbG9va3MgdmlicmFudCBpbnN0ZWFkIG9mIG11ZGR5IGdyYXkuXG4gKi9cbmZ1bmN0aW9uIGdldFBhaXJNaWRwb2ludEhleChhOiBQaWdtZW50SWQsIGI6IFBpZ21lbnRJZCk6IHN0cmluZyB7XG4gIGNvbnN0IHBhaXIgPSBbYSwgYl0uc29ydCgpLmpvaW4oJysnKTtcbiAgc3dpdGNoIChwYWlyKSB7XG4gICAgY2FzZSAnaW5kaWdvK3NhZmZyb24nOlxuICAgICAgcmV0dXJuICcjMWE4NjY2JzsgLy8gSmV3ZWwgVmlyaWRpYW4gLyBQZWFjb2NrIEphZGVcbiAgICBjYXNlICdjcmltc29uK2luZGlnbyc6XG4gICAgICByZXR1cm4gJyM3YjI1N2QnOyAvLyBSb3lhbCBBbWV0aHlzdFxuICAgIGNhc2UgJ2NyaW1zb24rc2FmZnJvbic6XG4gICAgICByZXR1cm4gJyNlNjY3MTInOyAvLyBTdW5idXJzdCBBbWJlclxuICAgIGNhc2UgJ2VtZXJhbGQraW5kaWdvJzpcbiAgICAgIHJldHVybiAnIzE1NmE4OCc7IC8vIERlZXAgQ2VydWxlYW4gVGVhbFxuICAgIGNhc2UgJ2NvYmFsdCtlbWVyYWxkJzpcbiAgICAgIHJldHVybiAnIzEyODU4Zic7IC8vIEFlZ2VhbiBUdXJxdW9pc2VcbiAgICBjYXNlICdjcmltc29uK2VtZXJhbGQnOlxuICAgICAgcmV0dXJuICcjOGE1MjI4JzsgLy8gSW1wZXJpYWwgQnJvbnplLUdhcm5ldFxuICAgIGNhc2UgJ2NvYmFsdCtzYWZmcm9uJzpcbiAgICAgIHJldHVybiAnIzIyOTY1Yyc7IC8vIE1lZGl0ZXJyYW5lYW4gTWFsYWNoaXRlXG4gICAgY2FzZSAnY29iYWx0K2NyaW1zb24nOlxuICAgICAgcmV0dXJuICcjNmQzMDk0JzsgLy8gU292ZXJlaWduIFZpb2xldFxuICAgIGRlZmF1bHQ6XG4gICAgICByZXR1cm4gJyM1YzZiNzMnO1xuICB9XG59XG5cbi8qKlxuICogTWl4ZXMgdHdvIHBpZ21lbnRzIGJ5IHRoZWlyIHBhcnQgcXVhbnRpdGllcyAoYSwgYikgdGhyb3VnaCBhIHZpYnJhbnQgbWlkcG9pbnRcbiAqIHNvIGV4YWN0IHJhdGlvcyB5aWVsZCByaWNoIGpld2VsIHRvbmVzIGFuZCBvZmYtc3BlYyByYXRpb3MgdmlzaWJseSBzaGlmdCBodWUuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBtaXhQaWdtZW50Q29sb3JzKFxuICBwaWdtZW50QTogUGlnbWVudElkLFxuICBwaWdtZW50QjogUGlnbWVudElkLFxuICBhbW91bnRBOiBudW1iZXIsXG4gIGFtb3VudEI6IG51bWJlcixcbik6IHsgaGV4OiBzdHJpbmc7IG51bTogbnVtYmVyIH0ge1xuICBjb25zdCB0b3RhbCA9IGFtb3VudEEgKyBhbW91bnRCO1xuICBpZiAodG90YWwgPD0gMCkge1xuICAgIHJldHVybiB7IGhleDogJyM0YTM1MjUnLCBudW06IDB4NGEzNTI1IH07XG4gIH1cbiAgY29uc3QgZnJhY0IgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBhbW91bnRCIC8gdG90YWwpKTtcbiAgY29uc3QgcmdiQSA9IGhleFRvUmdiKFBJR01FTlRTW3BpZ21lbnRBXS5oZXgpO1xuICBjb25zdCByZ2JCID0gaGV4VG9SZ2IoUElHTUVOVFNbcGlnbWVudEJdLmhleCk7XG4gIGNvbnN0IHJnYk1pZCA9IGhleFRvUmdiKGdldFBhaXJNaWRwb2ludEhleChwaWdtZW50QSwgcGlnbWVudEIpKTtcblxuICBsZXQgcjogbnVtYmVyO1xuICBsZXQgZzogbnVtYmVyO1xuICBsZXQgYjogbnVtYmVyO1xuICBpZiAoZnJhY0IgPD0gMC41KSB7XG4gICAgY29uc3QgdCA9IGZyYWNCICogMjtcbiAgICByID0gcmdiQVswXSArIChyZ2JNaWRbMF0gLSByZ2JBWzBdKSAqIHQ7XG4gICAgZyA9IHJnYkFbMV0gKyAocmdiTWlkWzFdIC0gcmdiQVsxXSkgKiB0O1xuICAgIGIgPSByZ2JBWzJdICsgKHJnYk1pZFsyXSAtIHJnYkFbMl0pICogdDtcbiAgfSBlbHNlIHtcbiAgICBjb25zdCB0ID0gKGZyYWNCIC0gMC41KSAqIDI7XG4gICAgciA9IHJnYk1pZFswXSArIChyZ2JCWzBdIC0gcmdiTWlkWzBdKSAqIHQ7XG4gICAgZyA9IHJnYk1pZFsxXSArIChyZ2JCWzFdIC0gcmdiTWlkWzFdKSAqIHQ7XG4gICAgYiA9IHJnYk1pZFsyXSArIChyZ2JCWzJdIC0gcmdiTWlkWzJdKSAqIHQ7XG4gIH1cblxuICBjb25zdCBoZXggPSByZ2JUb0hleChyLCBnLCBiKTtcbiAgcmV0dXJuIHsgaGV4LCBudW06IGhleFRvTnVtYmVyKGhleCkgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlQmF0Y2goXG4gIG9yZGVyOiBSYXRpb09yZGVyLFxuICBwb3VyZWRBOiBudW1iZXIsXG4gIHBvdXJlZEI6IG51bWJlcixcbiAgcmluc2VzVGhpc09yZGVyOiBudW1iZXIsXG4pOiBCYXRjaEV2YWx1YXRpb24ge1xuICBjb25zdCBuYW1lQSA9IFBJR01FTlRTW29yZGVyLnBpZ21lbnRBXS5uYW1lO1xuICBjb25zdCBuYW1lQiA9IFBJR01FTlRTW29yZGVyLnBpZ21lbnRCXS5uYW1lO1xuICBjb25zdCBwb3VyZWRUb3RhbCA9IHBvdXJlZEEgKyBwb3VyZWRCO1xuXG4gIGNvbnN0IHRhcmdldENvbG9yID0gbWl4UGlnbWVudENvbG9ycyhcbiAgICBvcmRlci5waWdtZW50QSxcbiAgICBvcmRlci5waWdtZW50QixcbiAgICBvcmRlci5iYXNlQSxcbiAgICBvcmRlci5iYXNlQixcbiAgKTtcbiAgY29uc3QgcG91cmVkQ29sb3IgPSBtaXhQaWdtZW50Q29sb3JzKFxuICAgIG9yZGVyLnBpZ21lbnRBLFxuICAgIG9yZGVyLnBpZ21lbnRCLFxuICAgIHBvdXJlZEEsXG4gICAgcG91cmVkQixcbiAgKTtcblxuICBjb25zdCBbc0Jhc2VBLCBzQmFzZUJdID0gc2ltcGxpZnlSYXRpbyhvcmRlci5iYXNlQSwgb3JkZXIuYmFzZUIpO1xuICBjb25zdCBbc1BvdXJBLCBzUG91ckJdID0gc2ltcGxpZnlSYXRpbyhwb3VyZWRBLCBwb3VyZWRCKTtcbiAgY29uc3Qgc2ltcGxpZmllZEJhc2UgPSBgJHtzQmFzZUF9IDogJHtzQmFzZUJ9YDtcbiAgY29uc3Qgc2ltcGxpZmllZFBvdXJlZCA9IGAke3NQb3VyQX0gOiAke3NQb3VyQn1gO1xuXG4gIGNvbnN0IGlzUmF0aW9FcXVpdmFsZW50ID1cbiAgICBwb3VyZWRBID4gMCAmJlxuICAgIHBvdXJlZEIgPiAwICYmXG4gICAgcG91cmVkQSAqIG9yZGVyLmJhc2VCID09PSBwb3VyZWRCICogb3JkZXIuYmFzZUE7XG5cbiAgY29uc3QgbWF0Y2hlc1ZvbHVtZSA9XG4gICAgcG91cmVkQSA9PT0gb3JkZXIuZXhwZWN0ZWRBICYmIHBvdXJlZEIgPT09IG9yZGVyLmV4cGVjdGVkQjtcblxuICBpZiAoaXNSYXRpb0VxdWl2YWxlbnQgJiYgbWF0Y2hlc1ZvbHVtZSkge1xuICAgIGNvbnN0IGJhc2VTdGFycyA9IHJpbnNlc1RoaXNPcmRlciA9PT0gMCA/IDMgOiByaW5zZXNUaGlzT3JkZXIgPT09IDEgPyAyIDogMTtcbiAgICBjb25zdCBzdGFyc0Vhcm5lZCA9IG9yZGVyLmlzUm95YWwgPyBiYXNlU3RhcnMgKyAyIDogYmFzZVN0YXJzO1xuICAgIHJldHVybiB7XG4gICAgICBzdGF0dXM6ICdwZXJmZWN0JyxcbiAgICAgIHBvdXJlZEEsXG4gICAgICBwb3VyZWRCLFxuICAgICAgcG91cmVkVG90YWwsXG4gICAgICBleHBlY3RlZEE6IG9yZGVyLmV4cGVjdGVkQSxcbiAgICAgIGV4cGVjdGVkQjogb3JkZXIuZXhwZWN0ZWRCLFxuICAgICAgZXhwZWN0ZWRUb3RhbDogb3JkZXIuZXhwZWN0ZWRUb3RhbCxcbiAgICAgIHRhcmdldENvbG9ySGV4OiB0YXJnZXRDb2xvci5oZXgsXG4gICAgICBwb3VyZWRDb2xvckhleDogcG91cmVkQ29sb3IuaGV4LFxuICAgICAgdGFyZ2V0Q29sb3JOdW06IHRhcmdldENvbG9yLm51bSxcbiAgICAgIHBvdXJlZENvbG9yTnVtOiBwb3VyZWRDb2xvci5udW0sXG4gICAgICB0aXRsZTogb3JkZXIuaXNSb3lhbCA/ICdSb3lhbCBTaGFkZSBQZXJmZWN0ZWQhJyA6ICdQZXJmZWN0IEVxdWl2YWxlbnQgUmF0aW8hJyxcbiAgICAgIG1lc3NhZ2U6IGAke3BvdXJlZEF9IDogJHtwb3VyZWRCfSBzaW1wbGlmaWVzIHRvICR7c2ltcGxpZmllZEJhc2V9IGFuZCBmaWxscyB0aGUgZXhhY3QgJHtvcmRlci5leHBlY3RlZFRvdGFsfSBMIHZhdC5gLFxuICAgICAgc3RhcnNFYXJuZWQsXG4gICAgICBzaW1wbGlmaWVkQmFzZSxcbiAgICAgIHNpbXBsaWZpZWRQb3VyZWQsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChpc1JhdGlvRXF1aXZhbGVudCAmJiAhbWF0Y2hlc1ZvbHVtZSkge1xuICAgIGNvbnN0IHRvb1NtYWxsID0gcG91cmVkVG90YWwgPCBvcmRlci5leHBlY3RlZFRvdGFsO1xuICAgIGNvbnN0IHNjYWxlSGludCA9IHRvb1NtYWxsXG4gICAgICA/IGBTY2FsZSBib3RoIHBhcnRzIFVQIHRvIHJlYWNoICR7b3JkZXIuZXhwZWN0ZWRUb3RhbH0gTC5gXG4gICAgICA6IGBTY2FsZSBib3RoIHBhcnRzIERPV04gdG8gcmVhY2ggJHtvcmRlci5leHBlY3RlZFRvdGFsfSBMLmA7XG4gICAgcmV0dXJuIHtcbiAgICAgIHN0YXR1czogJ3dyb25nX3ZvbHVtZScsXG4gICAgICBwb3VyZWRBLFxuICAgICAgcG91cmVkQixcbiAgICAgIHBvdXJlZFRvdGFsLFxuICAgICAgZXhwZWN0ZWRBOiBvcmRlci5leHBlY3RlZEEsXG4gICAgICBleHBlY3RlZEI6IG9yZGVyLmV4cGVjdGVkQixcbiAgICAgIGV4cGVjdGVkVG90YWw6IG9yZGVyLmV4cGVjdGVkVG90YWwsXG4gICAgICB0YXJnZXRDb2xvckhleDogdGFyZ2V0Q29sb3IuaGV4LFxuICAgICAgcG91cmVkQ29sb3JIZXg6IHBvdXJlZENvbG9yLmhleCxcbiAgICAgIHRhcmdldENvbG9yTnVtOiB0YXJnZXRDb2xvci5udW0sXG4gICAgICBwb3VyZWRDb2xvck51bTogcG91cmVkQ29sb3IubnVtLFxuICAgICAgdGl0bGU6IHRvb1NtYWxsID8gJ1JpZ2h0IFNoYWRlLCBWYXQgVW5kZXJmaWxsZWQhJyA6ICdSaWdodCBTaGFkZSwgVG9vIE11Y2ggRHllIScsXG4gICAgICBtZXNzYWdlOiBgWW91ciByYXRpbyAke3BvdXJlZEF9OiR7cG91cmVkQn0gbWF0Y2hlcyAke3NpbXBsaWZpZWRCYXNlfSwgYnV0IHRvdGFsIHZvbHVtZSBpcyAke3BvdXJlZFRvdGFsfSBMIGluc3RlYWQgb2YgJHtvcmRlci5leHBlY3RlZFRvdGFsfSBMLiAke3NjYWxlSGludH1gLFxuICAgICAgc3RhcnNFYXJuZWQ6IDAsXG4gICAgICBzaW1wbGlmaWVkQmFzZSxcbiAgICAgIHNpbXBsaWZpZWRQb3VyZWQsXG4gICAgfTtcbiAgfVxuXG4gIC8vIE91dC1vZi1wcm9wb3J0aW9uIGJhdGNoXG4gIGxldCByZWFzb24gPSAnJztcbiAgaWYgKHBvdXJlZEEgPT09IDAgfHwgcG91cmVkQiA9PT0gMCkge1xuICAgIGNvbnN0IG1pc3NpbmcgPSBwb3VyZWRBID09PSAwID8gbmFtZUEgOiBuYW1lQjtcbiAgICByZWFzb24gPSBgTWlzc2luZyAke21pc3Npbmd9ISBCb3RoIHBpZ21lbnRzIGFyZSBuZWVkZWQgZm9yIGEgJHtvcmRlci5iYXNlQX06JHtvcmRlci5iYXNlQn0gcmF0aW8uYDtcbiAgfSBlbHNlIHtcbiAgICAvLyBDb21wYXJlIHBvdXJlZEEvcG91cmVkQiB2cyBiYXNlQS9iYXNlQlxuICAgIGNvbnN0IGNyb3NzRGlmZiA9IHBvdXJlZEEgKiBvcmRlci5iYXNlQiAtIHBvdXJlZEIgKiBvcmRlci5iYXNlQTtcbiAgICBpZiAoY3Jvc3NEaWZmID4gMCkge1xuICAgICAgcmVhc29uID0gYFRvbyBtdWNoICR7bmFtZUF9ISBFeHBlY3RlZCAke3NpbXBsaWZpZWRCYXNlfSwgcG91cmVkICR7cG91cmVkQX06JHtwb3VyZWRCfSAoJHtzaW1wbGlmaWVkUG91cmVkfSkuIE11bHRpcGx5IG9yIGRpdmlkZSBib3RoIHBhcnRzIGJ5IHRoZSBzYW1lIGZhY3Rvci5gO1xuICAgIH0gZWxzZSB7XG4gICAgICByZWFzb24gPSBgVG9vIG11Y2ggJHtuYW1lQn0hIEV4cGVjdGVkICR7c2ltcGxpZmllZEJhc2V9LCBwb3VyZWQgJHtwb3VyZWRBfToke3BvdXJlZEJ9ICgke3NpbXBsaWZpZWRQb3VyZWR9KS4gTXVsdGlwbHkgb3IgZGl2aWRlIGJvdGggcGFydHMgYnkgdGhlIHNhbWUgZmFjdG9yLmA7XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBzdGF0dXM6ICdvZmZfcmF0aW8nLFxuICAgIHBvdXJlZEEsXG4gICAgcG91cmVkQixcbiAgICBwb3VyZWRUb3RhbCxcbiAgICBleHBlY3RlZEE6IG9yZGVyLmV4cGVjdGVkQSxcbiAgICBleHBlY3RlZEI6IG9yZGVyLmV4cGVjdGVkQixcbiAgICBleHBlY3RlZFRvdGFsOiBvcmRlci5leHBlY3RlZFRvdGFsLFxuICAgIHRhcmdldENvbG9ySGV4OiB0YXJnZXRDb2xvci5oZXgsXG4gICAgcG91cmVkQ29sb3JIZXg6IHBvdXJlZENvbG9yLmhleCxcbiAgICB0YXJnZXRDb2xvck51bTogdGFyZ2V0Q29sb3IubnVtLFxuICAgIHBvdXJlZENvbG9yTnVtOiBwb3VyZWRDb2xvci5udW0sXG4gICAgdGl0bGU6ICdTaGFkZSBPZmYtU3BlYyBcdTIwMTQgQmF0Y2ggRml6emVkIScsXG4gICAgbWVzc2FnZTogcmVhc29uLFxuICAgIHN0YXJzRWFybmVkOiAwLFxuICAgIHNpbXBsaWZpZWRCYXNlLFxuICAgIHNpbXBsaWZpZWRQb3VyZWQsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgQmF0Y2hFdmFsdWF0aW9uLCBHYW1lU3RhdGVTbmFwc2hvdCwgUGlnbWVudElkLCBSYXRpb09yZGVyIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgbWl4UGlnbWVudENvbG9ycywgUElHTUVOVFMgfSBmcm9tICcuLi9tYXRoL3JhdGlvTG9naWMnO1xuaW1wb3J0IHsgU291bmRDb250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8vU291bmRDb250cm9sbGVyJztcblxuZXhwb3J0IGludGVyZmFjZSBVSUFjdGlvbnMge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbkFkanVzdDogKHdoaWNoOiAnQScgfCAnQicsIGRlbHRhOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uU2NhbGU6IChmYWN0b3I6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Qb3VyOiAoKSA9PiB2b2lkO1xuICBvblJpbnNlOiAoKSA9PiB2b2lkO1xuICBvbk5leHRPcmRlcjogKCkgPT4gdm9pZDtcbiAgb25BY2NlcHRSb3lhbDogKCkgPT4gdm9pZDtcbiAgb25OZXh0U2hpZnQ6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBXb3JrYmVuY2hVSSB7XG4gIHByaXZhdGUgc291bmRDdHJsOiBTb3VuZENvbnRyb2xsZXI7XG4gIHByaXZhdGUgYWN0aW9uczogVUlBY3Rpb25zO1xuICBwcml2YXRlIG1vZGFsTW9kZTogJ25vbmUnIHwgJ3JveWFsJyB8ICdzaGlmdCcgPSAnbm9uZSc7XG5cbiAgLy8gQ2FjaGVkIERPTSByZWZlcmVuY2VzXG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgc3RhcnRCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhcnQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXInKSE7XG4gIHByaXZhdGUgd29ya3NwYWNlR3JpZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd3b3Jrc3BhY2UtZ3JpZCcpITtcbiAgcHJpdmF0ZSBodWRTaGlmdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZnQnKSE7XG4gIHByaXZhdGUgaHVkT3JkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9yZGVyJykhO1xuICBwcml2YXRlIGh1ZFN0YXJzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdGFycycpITtcbiAgcHJpdmF0ZSBodWRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcbiAgcHJpdmF0ZSBtdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsZWRnZXJQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsZWRnZXItcGFuZWwnKSE7XG4gIHByaXZhdGUgb3JkZXJLaWNrZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXIta2lja2VyJykhO1xuICBwcml2YXRlIG9yZGVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItdGl0bGUnKSE7XG4gIHByaXZhdGUgdGFyZ2V0Q2hpcERvdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0YXJnZXQtY2hpcC1kb3QnKSE7XG4gIHByaXZhdGUgb3JkZXJHb2FsQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29yZGVyLWdvYWwtYmFubmVyJykhO1xuICBwcml2YXRlIHRoRG90QSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aC1kb3QtYScpITtcbiAgcHJpdmF0ZSB0aE5hbWVBID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RoLW5hbWUtYScpITtcbiAgcHJpdmF0ZSB0aERvdEIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGgtZG90LWInKSE7XG4gIHByaXZhdGUgdGhOYW1lQiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aC1uYW1lLWInKSE7XG4gIHByaXZhdGUgdGFibGVCb2R5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JhdGlvLXRhYmxlLWJvZHknKSE7XG5cbiAgcHJpdmF0ZSBjdHJsRG90QSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjdHJsLWRvdC1hJykhO1xuICBwcml2YXRlIGN0cmxOYW1lQSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjdHJsLW5hbWUtYScpITtcbiAgcHJpdmF0ZSBjdHJsVmFsQSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjdHJsLXZhbC1hJykhO1xuICBwcml2YXRlIGN0cmxEb3RCID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N0cmwtZG90LWInKSE7XG4gIHByaXZhdGUgY3RybE5hbWVCID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N0cmwtbmFtZS1iJykhO1xuICBwcml2YXRlIGN0cmxWYWxCID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2N0cmwtdmFsLWInKSE7XG4gIHByaXZhdGUgcHJpbWFyeUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwcmltYXJ5LWFjdGlvbi1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHNoYWRlUmVhZG91dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzaGFkZS1yZWFkb3V0JykhO1xuICBwcml2YXRlIHJlYWRvdXRUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlYWRvdXRTdGFycyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWFkb3V0LXN0YXJzJykhO1xuICBwcml2YXRlIHN3YXRjaFRhcmdldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzd2F0Y2gtdGFyZ2V0JykhO1xuICBwcml2YXRlIHN3YXRjaFRhcmdldFJhdGlvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N3YXRjaC10YXJnZXQtcmF0aW8nKSE7XG4gIHByaXZhdGUgc3dhdGNoWW91cnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3dhdGNoLXlvdXJzJykhO1xuICBwcml2YXRlIHN3YXRjaFlvdXJzUmF0aW8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3dhdGNoLXlvdXJzLXJhdGlvJykhO1xuICBwcml2YXRlIHJlYWRvdXRNc2cgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVhZG91dC1tc2cnKSE7XG5cbiAgcHJpdmF0ZSBtb2RhbE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBtb2RhbENhcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtY2FyZCcpITtcbiAgcHJpdmF0ZSBtb2RhbEJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWJhZGdlJykhO1xuICBwcml2YXRlIG1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gIHByaXZhdGUgbW9kYWxVbmxvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdW5sb2NrJykhO1xuICBwcml2YXRlIG1vZGFsQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1ib2R5JykhO1xuICBwcml2YXRlIG1vZGFsQ3RhQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWN0YS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGN1cnJlbnRWYXRQaGFzZTogR2FtZVN0YXRlU25hcHNob3RbJ3ZhdFBoYXNlJ10gPSAnaWRsZSc7XG5cbiAgY29uc3RydWN0b3Ioc291bmRDdHJsOiBTb3VuZENvbnRyb2xsZXIsIGFjdGlvbnM6IFVJQWN0aW9ucykge1xuICAgIHRoaXMuc291bmRDdHJsID0gc291bmRDdHJsO1xuICAgIHRoaXMuYWN0aW9ucyA9IGFjdGlvbnM7XG4gICAgdGhpcy5iaW5kRXZlbnRzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHB1YmxpYyBtYXJrUmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhcnRCdG4udGV4dENvbnRlbnQgPSAnQmVnaW4gU2hpZnQnO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zdGFydEJ0bi5kaXNhYmxlZCkgcmV0dXJuO1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMud29ya3NwYWNlR3JpZC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuYWN0aW9ucy5vblN0YXJ0KCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zb3VuZEN0cmwudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYS1taW51cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkFkanVzdCgnQScsIC0xKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hLXBsdXMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25BZGp1c3QoJ0EnLCAxKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hLW1pbnVzNScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkFkanVzdCgnQScsIC01KSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hLXBsdXM1Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQWRqdXN0KCdBJywgNSkpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1iLW1pbnVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQWRqdXN0KCdCJywgLTEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWItcGx1cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYWN0aW9ucy5vbkFkanVzdCgnQicsIDEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWItbWludXM1Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5hY3Rpb25zLm9uQWRqdXN0KCdCJywgLTUpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWItcGx1czUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmFjdGlvbnMub25BZGp1c3QoJ0InLCA1KSk7XG5cbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI3NjYWxlLWJ0bnMgLnNjYWxlLWNoaXAnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgZmFjdG9yID0gcGFyc2VGbG9hdChidG4uZGF0YXNldC5zY2FsZSB8fCAnMScpO1xuICAgICAgICBpZiAoTnVtYmVyLmlzRmluaXRlKGZhY3RvcikpIHtcbiAgICAgICAgICB0aGlzLmFjdGlvbnMub25TY2FsZShmYWN0b3IpO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucHJpbWFyeUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRWYXRQaGFzZSA9PT0gJ2lkbGUnKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vblBvdXIoKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50VmF0UGhhc2UgPT09ICdib3RjaGVkJykge1xuICAgICAgICB0aGlzLmFjdGlvbnMub25SaW5zZSgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmN1cnJlbnRWYXRQaGFzZSA9PT0gJ21hdGNoZWQnKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbk5leHRPcmRlcigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5tb2RhbEN0YUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGNvbnN0IG1vZGUgPSB0aGlzLm1vZGFsTW9kZTtcbiAgICAgIHRoaXMubW9kYWxNb2RlID0gJ25vbmUnO1xuICAgICAgdGhpcy5tb2RhbE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAobW9kZSA9PT0gJ3JveWFsJykge1xuICAgICAgICB0aGlzLmFjdGlvbnMub25BY2NlcHRSb3lhbCgpO1xuICAgICAgfSBlbHNlIGlmIChtb2RlID09PSAnc2hpZnQnKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbk5leHRTaGlmdCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBkZXNrdG9wIHBsYXllcnNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSAmJiAhdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCkge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0QnRuLmNsaWNrKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCF0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMubW9kYWxDdGFCdG4uY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMucHJpbWFyeUJ0bi5jbGljaygpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnIHx8IGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICB0aGlzLmFjdGlvbnMub25BZGp1c3QoJ0EnLCAxKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nIHx8IGUua2V5ID09PSAncycgfHwgZS5rZXkgPT09ICdTJykge1xuICAgICAgICB0aGlzLmFjdGlvbnMub25BZGp1c3QoJ0EnLCAtMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbkFkanVzdCgnQicsIDEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ0EnKSB7XG4gICAgICAgIHRoaXMuYWN0aW9ucy5vbkFkanVzdCgnQicsIC0xKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuc291bmRDdHJsLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5zb3VuZEN0cmwuaXNNdXRlZCgpO1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNyBNdXRlZCcgOiAnXHVEODNEXHVERDBBIFNvdW5kJztcbiAgfVxuXG4gIHB1YmxpYyBzeW5jKFxuICAgIHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgICBvcmRlcjogUmF0aW9PcmRlcixcbiAgICBldmFsdWF0aW9uOiBCYXRjaEV2YWx1YXRpb24gfCBudWxsLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRWYXRQaGFzZSA9IHNuYXBzaG90LnZhdFBoYXNlO1xuXG4gICAgaWYgKHNuYXBzaG90LnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy53b3Jrc3BhY2VHcmlkLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFRvcCBIVURcbiAgICB0aGlzLmh1ZFNoaWZ0LnRleHRDb250ZW50ID0gYCR7c25hcHNob3Quc2hpZnR9YDtcbiAgICB0aGlzLmh1ZE9yZGVyLnRleHRDb250ZW50ID0gc25hcHNob3QuaXNSb3lhbFxuICAgICAgPyAnUm95YWwnXG4gICAgICA6IGAke3NuYXBzaG90Lm9yZGVySW5kZXggKyAxfSAvICR7c25hcHNob3QudG90YWxPcmRlcnNJblNoaWZ0fWA7XG4gICAgdGhpcy5odWRTdGFycy50ZXh0Q29udGVudCA9IGAke3NuYXBzaG90LnN0YXJzfSBcdTI2MDVgO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gYCR7c25hcHNob3Quc3RyZWFrfWA7XG5cbiAgICAvLyBPcmRlciBoZWFkZXIgJiBwaWdtZW50c1xuICAgIGNvbnN0IHBBID0gUElHTUVOVFNbb3JkZXIucGlnbWVudEFdO1xuICAgIGNvbnN0IHBCID0gUElHTUVOVFNbb3JkZXIucGlnbWVudEJdO1xuICAgIGNvbnN0IHRhcmdldENvbG9yID0gbWl4UGlnbWVudENvbG9ycyhvcmRlci5waWdtZW50QSwgb3JkZXIucGlnbWVudEIsIG9yZGVyLmJhc2VBLCBvcmRlci5iYXNlQik7XG5cbiAgICB0aGlzLmxlZGdlclBhbmVsLmNsYXNzTGlzdC50b2dnbGUoJ3JveWFsLW1vZGUnLCBCb29sZWFuKG9yZGVyLmlzUm95YWwpKTtcbiAgICB0aGlzLm9yZGVyS2lja2VyLmNsYXNzTGlzdC50b2dnbGUoJ3JveWFsJywgQm9vbGVhbihvcmRlci5pc1JveWFsKSk7XG4gICAgdGhpcy5vcmRlcktpY2tlci50ZXh0Q29udGVudCA9IG9yZGVyLmlzUm95YWxcbiAgICAgID8gJ1x1RDgzRFx1REM1MSBSb3lhbCBDb3VyaWVyIENvbW1pc3Npb24nXG4gICAgICA6IGBTaGlmdCAke3NuYXBzaG90LnNoaWZ0fSBcdTIwMjIgT3JkZXIgJHtzbmFwc2hvdC5vcmRlckluZGV4ICsgMX1gO1xuICAgIHRoaXMub3JkZXJUaXRsZS50ZXh0Q29udGVudCA9IG9yZGVyLnRleHRpbGVOYW1lO1xuICAgIHRoaXMudGFyZ2V0Q2hpcERvdC5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSB0YXJnZXRDb2xvci5oZXg7XG5cbiAgICAvLyBHb2FsIGRlc2NyaXB0aW9uXG4gICAgaWYgKG9yZGVyLnRhcmdldFR5cGUgPT09ICd0b3RhbCcpIHtcbiAgICAgIHRoaXMub3JkZXJHb2FsQmFubmVyLmlubmVySFRNTCA9IGBLZWVwIHJhdGlvIDxzdHJvbmc+JHtvcmRlci5iYXNlQX0gOiAke29yZGVyLmJhc2VCfTwvc3Ryb25nPiB0byBmaWxsIGEgPHN0cm9uZz4ke29yZGVyLnRhcmdldFZhbHVlfSBMPC9zdHJvbmc+IHZhdC5gO1xuICAgIH0gZWxzZSBpZiAob3JkZXIudGFyZ2V0VHlwZSA9PT0gJ3BpZ21lbnRBJykge1xuICAgICAgdGhpcy5vcmRlckdvYWxCYW5uZXIuaW5uZXJIVE1MID0gYEtlZXAgcmF0aW8gPHN0cm9uZz4ke29yZGVyLmJhc2VBfSA6ICR7b3JkZXIuYmFzZUJ9PC9zdHJvbmc+IHVzaW5nIDxzdHJvbmc+JHtvcmRlci50YXJnZXRWYWx1ZX0gTDwvc3Ryb25nPiBvZiAke3BBLm5hbWV9LmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMub3JkZXJHb2FsQmFubmVyLmlubmVySFRNTCA9IGBLZWVwIHJhdGlvIDxzdHJvbmc+JHtvcmRlci5iYXNlQX0gOiAke29yZGVyLmJhc2VCfTwvc3Ryb25nPiB1c2luZyA8c3Ryb25nPiR7b3JkZXIudGFyZ2V0VmFsdWV9IEw8L3N0cm9uZz4gb2YgJHtwQi5uYW1lfS5gO1xuICAgIH1cblxuICAgIC8vIFBpZ21lbnQgdGFibGUgaGVhZGVycyAmIGNvbnRyb2xzXG4gICAgdGhpcy50aERvdEEuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gcEEuaGV4O1xuICAgIHRoaXMudGhOYW1lQS50ZXh0Q29udGVudCA9IHBBLm5hbWU7XG4gICAgdGhpcy50aERvdEIuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gcEIuaGV4O1xuICAgIHRoaXMudGhOYW1lQi50ZXh0Q29udGVudCA9IHBCLm5hbWU7XG5cbiAgICB0aGlzLmN0cmxEb3RBLnN0eWxlLmJhY2tncm91bmRDb2xvciA9IHBBLmhleDtcbiAgICB0aGlzLmN0cmxOYW1lQS50ZXh0Q29udGVudCA9IHBBLm5hbWU7XG4gICAgdGhpcy5jdHJsVmFsQS50ZXh0Q29udGVudCA9IGAke3NuYXBzaG90LmFtb3VudEF9IExgO1xuXG4gICAgdGhpcy5jdHJsRG90Qi5zdHlsZS5iYWNrZ3JvdW5kQ29sb3IgPSBwQi5oZXg7XG4gICAgdGhpcy5jdHJsTmFtZUIudGV4dENvbnRlbnQgPSBwQi5uYW1lO1xuICAgIHRoaXMuY3RybFZhbEIudGV4dENvbnRlbnQgPSBgJHtzbmFwc2hvdC5hbW91bnRCfSBMYDtcblxuICAgIC8vIFJlbmRlciBNdWx0aS1Sb3cgUmF0aW8gVGFibGVcbiAgICB0aGlzLnJlbmRlclJhdGlvVGFibGUob3JkZXIsIHNuYXBzaG90LmFtb3VudEEsIHNuYXBzaG90LmFtb3VudEIpO1xuXG4gICAgLy8gUHJpbWFyeSBidXR0b24gc3RhdGVcbiAgICB0aGlzLnByaW1hcnlCdG4uY2xhc3NMaXN0LnJlbW92ZSgnYnRuLXJpbnNlJywgJ2J0bi1uZXh0Jyk7XG4gICAgaWYgKHNuYXBzaG90LnZhdFBoYXNlID09PSAnaWRsZScpIHtcbiAgICAgIHRoaXMucHJpbWFyeUJ0bi5kaXNhYmxlZCA9IHNuYXBzaG90LmFtb3VudEEgKyBzbmFwc2hvdC5hbW91bnRCIDw9IDA7XG4gICAgICB0aGlzLnByaW1hcnlCdG4udGV4dENvbnRlbnQgPSAnUG91ciBCYXRjaCc7XG4gICAgfSBlbHNlIGlmIChzbmFwc2hvdC52YXRQaGFzZSA9PT0gJ3BvdXJpbmcnKSB7XG4gICAgICB0aGlzLnByaW1hcnlCdG4uZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgdGhpcy5wcmltYXJ5QnRuLnRleHRDb250ZW50ID0gJ1BvdXJpbmcuLi4nO1xuICAgIH0gZWxzZSBpZiAoc25hcHNob3QudmF0UGhhc2UgPT09ICdyaW5zaW5nJykge1xuICAgICAgdGhpcy5wcmltYXJ5QnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMucHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9ICdSaW5zaW5nIFZhdC4uLic7XG4gICAgfSBlbHNlIGlmIChzbmFwc2hvdC52YXRQaGFzZSA9PT0gJ2JvdGNoZWQnKSB7XG4gICAgICB0aGlzLnByaW1hcnlCdG4uZGlzYWJsZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMucHJpbWFyeUJ0bi5jbGFzc0xpc3QuYWRkKCdidG4tcmluc2UnKTtcbiAgICAgIHRoaXMucHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9ICdSaW5zZSBWYXQnO1xuICAgIH0gZWxzZSBpZiAoc25hcHNob3QudmF0UGhhc2UgPT09ICdtYXRjaGVkJykge1xuICAgICAgdGhpcy5wcmltYXJ5QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB0aGlzLnByaW1hcnlCdG4uY2xhc3NMaXN0LmFkZCgnYnRuLW5leHQnKTtcbiAgICAgIHRoaXMucHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9IG9yZGVyLmlzUm95YWwgPyAnQ2xhaW0gUm95YWwgU2VhbCcgOiAnTmV4dCBPcmRlcic7XG4gICAgfVxuXG4gICAgLy8gU2hhZGUtQ29tcGFyaXNvbiBSZWFkb3V0XG4gICAgaWYgKGV2YWx1YXRpb24gJiYgKHNuYXBzaG90LnZhdFBoYXNlID09PSAnbWF0Y2hlZCcgfHwgc25hcHNob3QudmF0UGhhc2UgPT09ICdib3RjaGVkJykpIHtcbiAgICAgIHRoaXMuc2hhZGVSZWFkb3V0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicsICdzdGF0ZS1wZXJmZWN0JywgJ3N0YXRlLW9mZicsICdzdGF0ZS12b2x1bWUnKTtcbiAgICAgIGlmIChldmFsdWF0aW9uLnN0YXR1cyA9PT0gJ3BlcmZlY3QnKSB7XG4gICAgICAgIHRoaXMuc2hhZGVSZWFkb3V0LmNsYXNzTGlzdC5hZGQoJ3N0YXRlLXBlcmZlY3QnKTtcbiAgICAgICAgdGhpcy5yZWFkb3V0U3RhcnMudGV4dENvbnRlbnQgPSAnXHUyNjA1Jy5yZXBlYXQoTWF0aC5taW4oNSwgZXZhbHVhdGlvbi5zdGFyc0Vhcm5lZCkpO1xuICAgICAgfSBlbHNlIGlmIChldmFsdWF0aW9uLnN0YXR1cyA9PT0gJ3dyb25nX3ZvbHVtZScpIHtcbiAgICAgICAgdGhpcy5zaGFkZVJlYWRvdXQuY2xhc3NMaXN0LmFkZCgnc3RhdGUtdm9sdW1lJyk7XG4gICAgICAgIHRoaXMucmVhZG91dFN0YXJzLnRleHRDb250ZW50ID0gJyc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNoYWRlUmVhZG91dC5jbGFzc0xpc3QuYWRkKCdzdGF0ZS1vZmYnKTtcbiAgICAgICAgdGhpcy5yZWFkb3V0U3RhcnMudGV4dENvbnRlbnQgPSAnJztcbiAgICAgIH1cblxuICAgICAgdGhpcy5yZWFkb3V0VGl0bGUudGV4dENvbnRlbnQgPSBldmFsdWF0aW9uLnRpdGxlO1xuICAgICAgdGhpcy5zd2F0Y2hUYXJnZXQuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gZXZhbHVhdGlvbi50YXJnZXRDb2xvckhleDtcbiAgICAgIHRoaXMuc3dhdGNoVGFyZ2V0UmF0aW8udGV4dENvbnRlbnQgPSBgJHtldmFsdWF0aW9uLnNpbXBsaWZpZWRCYXNlfSAoJHtldmFsdWF0aW9uLmV4cGVjdGVkVG90YWx9IEwpYDtcbiAgICAgIHRoaXMuc3dhdGNoWW91cnMuc3R5bGUuYmFja2dyb3VuZENvbG9yID0gZXZhbHVhdGlvbi5wb3VyZWRDb2xvckhleDtcbiAgICAgIHRoaXMuc3dhdGNoWW91cnNSYXRpby50ZXh0Q29udGVudCA9IGAke2V2YWx1YXRpb24ucG91cmVkQX0gOiAke2V2YWx1YXRpb24ucG91cmVkQn0gKCR7ZXZhbHVhdGlvbi5wb3VyZWRUb3RhbH0gTClgO1xuICAgICAgdGhpcy5yZWFkb3V0TXNnLnRleHRDb250ZW50ID0gZXZhbHVhdGlvbi5tZXNzYWdlO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoYWRlUmVhZG91dC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclJhdGlvVGFibGUob3JkZXI6IFJhdGlvT3JkZXIsIGFtb3VudEE6IG51bWJlciwgYW1vdW50QjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmFzZVRvdGFsID0gb3JkZXIuYmFzZUEgKyBvcmRlci5iYXNlQjtcbiAgICBjb25zdCBjdXJUb3RhbCA9IGFtb3VudEEgKyBhbW91bnRCO1xuXG4gICAgY29uc3Qgcm93c0h0bWw6IHN0cmluZ1tdID0gW107XG5cbiAgICAvLyBSb3cgMTogQmFzZSBSYXRpb1xuICAgIHJvd3NIdG1sLnB1c2goYFxuICAgICAgPHRyIGNsYXNzPVwicm93LWJhc2VcIj5cbiAgICAgICAgPHRkIGNsYXNzPVwicm93LXRhZ1wiPkJhc2UgUmVjaXBlPC90ZD5cbiAgICAgICAgPHRkPiR7b3JkZXIuYmFzZUF9PC90ZD5cbiAgICAgICAgPHRkPiR7b3JkZXIuYmFzZUJ9PC90ZD5cbiAgICAgICAgPHRkPiR7YmFzZVRvdGFsfSBMPC90ZD5cbiAgICAgIDwvdHI+XG4gICAgYCk7XG5cbiAgICAvLyBHdWlkZSByb3dzIChlLmcuLCBcdTAwRDcyIG9yIFx1MDBGNzIpXG4gICAgZm9yIChjb25zdCBnIG9mIG9yZGVyLmd1aWRlUm93cykge1xuICAgICAgcm93c0h0bWwucHVzaChgXG4gICAgICAgIDx0ciBjbGFzcz1cInJvdy1ndWlkZVwiPlxuICAgICAgICAgIDx0ZCBjbGFzcz1cInJvdy10YWdcIj5HdWlkZSAoJHtnLmxhYmVsfSk8L3RkPlxuICAgICAgICAgIDx0ZD4ke2cuYX08L3RkPlxuICAgICAgICAgIDx0ZD4ke2cuYn08L3RkPlxuICAgICAgICAgIDx0ZD4ke2cuYSArIGcuYn0gTDwvdGQ+XG4gICAgICAgIDwvdHI+XG4gICAgICBgKTtcbiAgICB9XG5cbiAgICAvLyBUYXJnZXQgUmVxdWlyZW1lbnQgUm93XG4gICAgY29uc3QgdGFyZ2V0QSA9IG9yZGVyLnRhcmdldFR5cGUgPT09ICdwaWdtZW50QScgPyBgPHNwYW4gY2xhc3M9XCJ0YXJnZXQtY2VsbC1oaWdobGlnaHRcIj4ke29yZGVyLnRhcmdldFZhbHVlfTwvc3Bhbj5gIDogJz8nO1xuICAgIGNvbnN0IHRhcmdldEIgPSBvcmRlci50YXJnZXRUeXBlID09PSAncGlnbWVudEInID8gYDxzcGFuIGNsYXNzPVwidGFyZ2V0LWNlbGwtaGlnaGxpZ2h0XCI+JHtvcmRlci50YXJnZXRWYWx1ZX08L3NwYW4+YCA6ICc/JztcbiAgICBjb25zdCB0YXJnZXRUID0gb3JkZXIudGFyZ2V0VHlwZSA9PT0gJ3RvdGFsJyA/IGA8c3BhbiBjbGFzcz1cInRhcmdldC1jZWxsLWhpZ2hsaWdodFwiPiR7b3JkZXIudGFyZ2V0VmFsdWV9IEw8L3NwYW4+YCA6ICc/JztcbiAgICByb3dzSHRtbC5wdXNoKGBcbiAgICAgIDx0ciBjbGFzcz1cInJvdy1ndWlkZVwiPlxuICAgICAgICA8dGQgY2xhc3M9XCJyb3ctdGFnXCI+VGFyZ2V0IFZhdDwvdGQ+XG4gICAgICAgIDx0ZD4ke3RhcmdldEF9PC90ZD5cbiAgICAgICAgPHRkPiR7dGFyZ2V0Qn08L3RkPlxuICAgICAgICA8dGQ+JHt0YXJnZXRUfTwvdGQ+XG4gICAgICA8L3RyPlxuICAgIGApO1xuXG4gICAgLy8gQWN0aXZlIFBsYXllciBCYXRjaCBSb3dcbiAgICByb3dzSHRtbC5wdXNoKGBcbiAgICAgIDx0ciBjbGFzcz1cInJvdy1hY3RpdmVcIj5cbiAgICAgICAgPHRkIGNsYXNzPVwicm93LXRhZ1wiPllvdXIgQmF0Y2g8L3RkPlxuICAgICAgICA8dGQ+JHthbW91bnRBfTwvdGQ+XG4gICAgICAgIDx0ZD4ke2Ftb3VudEJ9PC90ZD5cbiAgICAgICAgPHRkPiR7Y3VyVG90YWx9IEw8L3RkPlxuICAgICAgPC90cj5cbiAgICBgKTtcblxuICAgIHRoaXMudGFibGVCb2R5LmlubmVySFRNTCA9IHJvd3NIdG1sLmpvaW4oJycpO1xuICB9XG5cbiAgcHVibGljIHNob3dSb3lhbENvbW1pc3Npb25Nb2RhbChzaGlmdE51bWJlcjogbnVtYmVyLCBvcmRlcjogUmF0aW9PcmRlcik6IHZvaWQge1xuICAgIHRoaXMubW9kYWxNb2RlID0gJ3JveWFsJztcbiAgICB0aGlzLm1vZGFsQ2FyZC5jbGFzc0xpc3QuYWRkKCdyb3lhbC1jYXJkJyk7XG4gICAgdGhpcy5tb2RhbEJhZGdlLnRleHRDb250ZW50ID0gJ1x1RDgzRFx1REM1MSBaZXJvLUJvdGNoIFNoaWZ0IEJvbnVzISc7XG4gICAgdGhpcy5tb2RhbFRpdGxlLnRleHRDb250ZW50ID0gJ1JveWFsIENvdXJpZXIgQXJyaXZlZCEnO1xuICAgIHRoaXMubW9kYWxVbmxvY2suY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEJvZHkudGV4dENvbnRlbnQgPSBgRmxhd2xlc3MgcHJlY2lzaW9uIGFjcm9zcyBhbGwgMyBvcmRlcnMgb2YgU2hpZnQgJHtzaGlmdE51bWJlcn0hIEEgcm95YWwgY291cmllciBoYXMgZGVsaXZlcmVkIGEgcHJlc3RpZ2lvdXMgY29tbWlzc2lvbjogXCIke29yZGVyLnRleHRpbGVOYW1lfVwiLiBDb21wbGV0ZSBpdCBmb3IgYm9udXMgc3RhcnMhYDtcbiAgICB0aGlzLm1vZGFsQ3RhQnRuLnRleHRDb250ZW50ID0gJ0FjY2VwdCBSb3lhbCBDb21taXNzaW9uJztcbiAgICB0aGlzLm1vZGFsT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93U2hpZnRDb21wbGV0ZU1vZGFsKFxuICAgIHNoaWZ0TnVtYmVyOiBudW1iZXIsXG4gICAgc3RhcnNFYXJuZWQ6IG51bWJlcixcbiAgICB1bmxvY2tlZFBpZ21lbnQ/OiBQaWdtZW50SWQsXG4gICAgY29tcGxldGVkUm95YWw/OiBib29sZWFuLFxuICApOiB2b2lkIHtcbiAgICB0aGlzLm1vZGFsTW9kZSA9ICdzaGlmdCc7XG4gICAgdGhpcy5tb2RhbENhcmQuY2xhc3NMaXN0LnRvZ2dsZSgncm95YWwtY2FyZCcsIEJvb2xlYW4oY29tcGxldGVkUm95YWwpKTtcbiAgICB0aGlzLm1vZGFsQmFkZ2UudGV4dENvbnRlbnQgPSBjb21wbGV0ZWRSb3lhbFxuICAgICAgPyAnXHVEODNEXHVEQzUxIFJveWFsIFNlYWwgRWFybmVkJ1xuICAgICAgOiBgU2hpZnQgJHtzaGlmdE51bWJlcn0gQ29tcGxldGVgO1xuICAgIHRoaXMubW9kYWxUaXRsZS50ZXh0Q29udGVudCA9IGNvbXBsZXRlZFJveWFsXG4gICAgICA/ICdNYXN0ZXJwaWVjZSBEZWxpdmVyZWQhJ1xuICAgICAgOiAnU2hpZnQgQ29tcGxldGUhJztcblxuICAgIGlmICh1bmxvY2tlZFBpZ21lbnQpIHtcbiAgICAgIGNvbnN0IHAgPSBQSUdNRU5UU1t1bmxvY2tlZFBpZ21lbnRdO1xuICAgICAgdGhpcy5tb2RhbFVubG9jay5pbm5lckhUTUwgPSBgPHNwYW4gY2xhc3M9XCJwaWdtZW50LWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDoke3AuaGV4fVwiPjwvc3Bhbj4gVW5sb2NrZWQgUGlnbWVudDogPHN0cm9uZz4ke3AubmFtZX08L3N0cm9uZz5gO1xuICAgICAgdGhpcy5tb2RhbFVubG9jay5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5tb2RhbFVubG9jay5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICB0aGlzLm1vZGFsQm9keS50ZXh0Q29udGVudCA9IGBZb3UgZWFybmVkICR7c3RhcnNFYXJuZWR9IFx1MjYwNSBpbiBTaGlmdCAke3NoaWZ0TnVtYmVyfS4gUmVhZHkgZm9yIGRlZXBlciBwaWdtZW50cyBhbmQgbmV3IHJhdGlvIGNoYWxsZW5nZXMgaW4gU2hpZnQgJHtzaGlmdE51bWJlciArIDF9P2A7XG4gICAgdGhpcy5tb2RhbEN0YUJ0bi50ZXh0Q29udGVudCA9IGBTdGFydCBTaGlmdCAke3NoaWZ0TnVtYmVyICsgMX1gO1xuICAgIHRoaXMubW9kYWxPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FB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UyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIseUJBQWUsZUFBZSxFQUFFO0FBQUEsUUFDbEM7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sYUFBSyxNQUFNLE1BQU0sZ0JBQWdCO0FBQUEsTUFDbkM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxnQkFBZ0I7QUFBQSxNQUNwQztBQUFBLE1BQ0EsV0FBVyxHQUFXLEdBQVc7QUFDL0IsdUJBQWUsV0FBVyxHQUFHLENBQUM7QUFBQSxNQUNoQztBQUFBLE1BQ0EsT0FBTztBQUNMLHVCQUFlLFlBQVk7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLHVCQUFlLGFBQWE7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsWUFBWTtBQUNWLHVCQUFlLGFBQWE7QUFBQSxNQUM5QjtBQUFBLE1BQ0EsWUFBWTtBQUNWLHVCQUFlLFVBQVUsU0FBUyxZQUFZO0FBQUEsTUFDaEQ7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
