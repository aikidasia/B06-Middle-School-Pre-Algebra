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

  // ../tmp/pf-build-phaser-shim-iheuRD/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-iheuRD/phaser-global-shim.cjs"(exports, module) {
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
  var TelegraphAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.78,
        muteStorageKey: "tape_diagram_telegraph_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_telegraph.mp3",
        snap: "assets/audio/sfx_snap.wav",
        remove: "assets/audio/sfx_remove.wav",
        tick: "assets/audio/sfx_tick.wav",
        stamp: "assets/audio/sfx_stamp.wav",
        dispatch: "assets/audio/sfx_dispatch.wav",
        klaxon: "assets/audio/sfx_klaxon.wav",
        medal: "assets/audio/sfx_medal.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    playSnap() {
      this.mgr.playSfx("snap", { volume: 0.72, jitter: 0.05 });
    }
    playRemove() {
      this.mgr.playSfx("remove", { volume: 0.65, jitter: 0.04 });
    }
    playTick() {
      this.mgr.playSfx("tick", { volume: 0.55, jitter: 0.03 });
    }
    playStamp() {
      this.mgr.playSfx("stamp", { volume: 0.95 });
    }
    playDispatch() {
      this.mgr.playSfx("dispatch", { volume: 0.8 });
    }
    playKlaxon() {
      this.mgr.playSfx("klaxon", { volume: 0.82 });
    }
    playMedal() {
      this.mgr.playSfx("medal", { volume: 0.75 });
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/scenes/DispatchScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/levels.ts
  var MAX_BOXES_PER_ROW = 8;
  var MIN_BOXES_PER_ROW = 1;
  var MIN_PER_BOX_TONS = 1;
  var MAX_PER_BOX_TONS = 40;
  var LEVELS = [
    {
      id: 1,
      code: "STN 01",
      name: "Pine Ridge Pass",
      ratioP: 1,
      ratioF: 2,
      problemType: "total",
      givenValue: 30,
      orderHtml: "Passenger to Freight ratio is <strong>1:2</strong>. Total train weight is <strong>30 tons</strong>.",
      orderPlain: "Passenger to Freight ratio is 1:2. Total train weight is 30 tons.",
      hintText: "Build 1 Passenger box and 2 Freight boxes (3 boxes total). Divide 30 tons \xF7 3 boxes = 10 t/box.",
      expectedPassTons: 10,
      expectedFreightTons: 20
    },
    {
      id: 2,
      code: "STN 02",
      name: "Copper Creek Trestle",
      ratioP: 2,
      ratioF: 3,
      problemType: "total",
      givenValue: 40,
      orderHtml: "Passenger to Freight ratio is <strong>2:3</strong>. Total train weight is <strong>40 tons</strong>.",
      orderPlain: "Passenger to Freight ratio is 2:3. Total train weight is 40 tons.",
      hintText: "Build 2 Passenger boxes and 3 Freight boxes (5 boxes total). Divide 40 tons \xF7 5 boxes = 8 t/box.",
      expectedPassTons: 16,
      expectedFreightTons: 24
    },
    {
      id: 3,
      code: "STN 03",
      name: "Timberline Switchback",
      ratioP: 2,
      ratioF: 5,
      problemType: "difference",
      givenValue: 18,
      heavier: "freight",
      orderHtml: "Passenger to Freight ratio is <strong>2:5</strong>. Freight exceeds Passenger by <strong>18 tons</strong>.",
      orderPlain: "Passenger to Freight ratio is 2:5. Freight exceeds Passenger by 18 tons.",
      hintText: "With 2 Passenger and 5 Freight boxes, Freight has 3 extra boxes. Divide 18 tons \xF7 3 extra boxes = 6 t/box.",
      expectedPassTons: 12,
      expectedFreightTons: 30
    },
    {
      id: 4,
      code: "STN 04",
      name: "Granite Gorge Viaduct",
      ratioP: 3,
      ratioF: 4,
      problemType: "total",
      givenValue: 63,
      carCap: 12,
      orderHtml: "Passenger to Freight ratio is <strong>3:4</strong>. Total weight is <strong>63 tons</strong>. Car cap: <strong>\u2264 12 t/box</strong>.",
      orderPlain: "Passenger to Freight ratio is 3:4. Total weight is 63 tons. Car cap: <= 12 t/box.",
      hintText: "Build 3 Passenger and 4 Freight boxes (7 boxes total). 63 \xF7 7 = 9 t/box, safely under the 12 t cap.",
      expectedPassTons: 27,
      expectedFreightTons: 36
    },
    {
      id: 5,
      code: "STN 05",
      name: "Silvermist Tunnel",
      ratioP: 5,
      ratioF: 2,
      problemType: "difference",
      givenValue: 27,
      heavier: "passenger",
      orderHtml: "Passenger to Freight ratio is <strong>5:2</strong>. Passenger outweighs Freight by <strong>27 tons</strong>.",
      orderPlain: "Passenger to Freight ratio is 5:2. Passenger outweighs Freight by 27 tons.",
      hintText: "With 5 Passenger and 2 Freight boxes, Passenger has 3 extra boxes. Divide 27 tons \xF7 3 = 9 t/box.",
      expectedPassTons: 45,
      expectedFreightTons: 18
    },
    {
      id: 6,
      code: "STN 06",
      name: "Ironclad Summit",
      ratioP: 1,
      ratioF: 2,
      problemType: "total",
      givenValue: 48,
      carCap: 10,
      orderHtml: "Ratio is <strong>1:2</strong>. Total weight is <strong>48 tons</strong>. Strict car cap: <strong>max 10 t/box</strong>!",
      orderPlain: "Ratio is 1:2. Total weight is 48 tons. Strict car cap: max 10 t/box!",
      hintText: "1:2 gives 16 t/box (over the 10 t cap!). Scale up to equivalent ratio 2:4 (6 boxes): 48 \xF7 6 = 8 t/box.",
      expectedPassTons: 16,
      expectedFreightTons: 32
    },
    {
      id: 7,
      code: "STN 07",
      name: "Glacier Spire Crossing",
      ratioP: 3,
      ratioF: 5,
      problemType: "difference",
      givenValue: 28,
      heavier: "freight",
      carCap: 16,
      orderHtml: "Ratio is <strong>3:5</strong>. Freight exceeds Passenger by <strong>28 tons</strong>. Car cap: <strong>\u2264 16 t/box</strong>.",
      orderPlain: "Ratio is 3:5. Freight exceeds Passenger by 28 tons. Car cap: <= 16 t/box.",
      hintText: "With 3 Passenger and 5 Freight boxes, Freight has 2 extra boxes. Divide 28 \xF7 2 = 14 t/box (\u2264 16 t).",
      expectedPassTons: 42,
      expectedFreightTons: 70
    },
    {
      id: 8,
      code: "STN 08",
      name: "Crown Peak Express",
      ratioP: 1,
      ratioF: 3,
      problemType: "difference",
      givenValue: 48,
      heavier: "freight",
      carCap: 14,
      orderHtml: "Ratio is <strong>1:3</strong>. Freight exceeds Passenger by <strong>48 tons</strong>. Car cap: <strong>max 14 t/box</strong>!",
      orderPlain: "Ratio is 1:3. Freight exceeds Passenger by 48 tons. Car cap: max 14 t/box!",
      hintText: "1:3 gives 24 t/box (too heavy!). Scale up to equivalent ratio 2:6 (4 extra boxes): 48 \xF7 4 = 12 t/box.",
      expectedPassTons: 24,
      expectedFreightTons: 72
    }
  ];
  var YARD_UPGRADES = [
    {
      id: "brass_key",
      name: "Brass Telegraph Key",
      desc: "Clear 1 mountain route to earn your yard telegraph license.",
      requiredClears: 1
    },
    {
      id: "alpine_coupler",
      name: "Heavy Alpine Coupler",
      desc: "Clear 3 routes including your first difference-ratio dispatch.",
      requiredClears: 3
    },
    {
      id: "viaduct_gauge",
      name: "Viaduct Tonnage Gauge",
      desc: "Clear 5 routes to unlock certified bridge-load calibration.",
      requiredClears: 5
    },
    {
      id: "chief_seal",
      name: "Chief Dispatcher Seal",
      desc: "Clear all 8 mountain routes across the Alpine Division!",
      requiredClears: 8
    }
  ];
  function evaluateDispatch(level, passBoxes, freightBoxes, perBoxValue) {
    const passTons = passBoxes * perBoxValue;
    const freightTons = freightBoxes * perBoxValue;
    const activeBoxCount = level.problemType === "total" ? passBoxes + freightBoxes : Math.abs(freightBoxes - passBoxes);
    const ratioValid = passBoxes > 0 && freightBoxes > 0 && passBoxes * level.ratioF === freightBoxes * level.ratioP;
    if (!ratioValid) {
      return {
        ok: false,
        reason: "ratio",
        message: `RATIO MISMATCH: Board shows ${passBoxes}:${freightBoxes}, but dispatch order requires ${level.ratioP}:${level.ratioF}.`,
        passTons,
        freightTons,
        activeBoxCount
      };
    }
    if (level.carCap !== void 0 && perBoxValue > level.carCap) {
      const neededScale = level.problemType === "total" ? Math.ceil(level.givenValue / (level.carCap * (level.ratioP + level.ratioF))) : Math.ceil(level.givenValue / (level.carCap * Math.abs(level.ratioF - level.ratioP)));
      const scaleTip = neededScale > 1 ? ` Try scaling ${level.ratioP}:${level.ratioF} up to ${level.ratioP * neededScale}:${level.ratioF * neededScale}!` : "";
      return {
        ok: false,
        reason: "cap",
        message: `TONNAGE CAP EXCEEDED: ${perBoxValue} t/box exceeds the ${level.carCap} t car limit!${scaleTip}`,
        passTons,
        freightTons,
        activeBoxCount
      };
    }
    if (level.problemType === "total") {
      const actualTotal = passTons + freightTons;
      if (actualTotal !== level.givenValue) {
        const exactDiv = level.givenValue / activeBoxCount;
        const divHint = Number.isInteger(exactDiv) ? ` (${activeBoxCount} boxes: try ${level.givenValue} \xF7 ${activeBoxCount})` : "";
        return {
          ok: false,
          reason: "value",
          message: `WEIGHT OFF BALANCE: Total is ${actualTotal} t (${activeBoxCount} \xD7 ${perBoxValue} t), target is ${level.givenValue} t.${divHint}`,
          passTons,
          freightTons,
          activeBoxCount
        };
      }
    } else {
      const actualDiff = level.heavier === "passenger" ? passTons - freightTons : freightTons - passTons;
      if (actualDiff !== level.givenValue) {
        const exactDiv = activeBoxCount > 0 ? level.givenValue / activeBoxCount : 0;
        const divHint = activeBoxCount > 0 && Number.isInteger(exactDiv) ? ` (${activeBoxCount} extra boxes: try ${level.givenValue} \xF7 ${activeBoxCount})` : "";
        return {
          ok: false,
          reason: "value",
          message: `DIFFERENCE OFF BALANCE: Difference is ${actualDiff} t (${activeBoxCount} \xD7 ${perBoxValue} t), target is ${level.givenValue} t.${divHint}`,
          passTons,
          freightTons,
          activeBoxCount
        };
      }
    }
    return {
      ok: true,
      reason: "ok",
      message: `DISPATCHED! Passenger: ${passTons} t (${passBoxes} \xD7 ${perBoxValue} t) \xB7 Freight: ${freightTons} t (${freightBoxes} \xD7 ${perBoxValue} t).`,
      passTons,
      freightTons,
      activeBoxCount
    };
  }
  function computeMedal(attempts) {
    if (attempts <= 1) return "gold";
    if (attempts === 2) return "silver";
    return "bronze";
  }
  function medalRank(tier) {
    switch (tier) {
      case "gold":
        return 3;
      case "silver":
        return 2;
      case "bronze":
        return 1;
      default:
        return 0;
    }
  }
  function medalPoints(tier) {
    switch (tier) {
      case "gold":
        return 300;
      case "silver":
        return 200;
      case "bronze":
        return 120;
      default:
        return 0;
    }
  }

  // src/scenes/DispatchScene.ts
  var LOCO_BODY_H = 90;
  var PASS_BODY_H = 60;
  var FREIGHT_BODY_H = 92;
  var DispatchScene = class extends import_phaser.default.Scene {
    callbacks = null;
    level = null;
    isTitleMode = true;
    // Board state mirrored from controller
    passBoxes = 1;
    freightBoxes = 1;
    perBoxValue = 5;
    stamped = false;
    // Animation state
    elapsed = 0;
    alarmTimer = 0;
    stampAnim = 0;
    // 0..1 when stamped
    trainOffsetX = 0;
    trainDeparting = false;
    trainDepartedNotified = false;
    trainWobble = 0;
    titleTrainX = 0;
    steamPuffs = [];
    steamAccum = 0;
    snapPulsePass = 0;
    snapPulseFreight = 0;
    // Display objects
    bgImage;
    gridGfx;
    trackGfx;
    alarmGfx;
    diagramGfx;
    fxGfx;
    trainContainer;
    klaxonLeft;
    klaxonRight;
    stampContainer;
    stampPlateGfx;
    stampLabel;
    stampSub;
    // Dynamic text pool for diagram labels
    labelPassTitle;
    labelFreightTitle;
    labelPassTotal;
    labelFreightTotal;
    labelBracket;
    labelCap;
    boxTextsPass = [];
    boxTextsFreight = [];
    endcapTexts = [];
    hitZones = [];
    // Layout cache
    viewW = 1280;
    viewH = 720;
    trackY = 170;
    constructor() {
      super("DispatchScene");
    }
    setCallbacks(cb) {
      this.callbacks = cb;
    }
    preload() {
      this.load.image("blueprint_board", "assets/backgrounds/blueprint_board.png");
      this.load.image("locomotive", "assets/sprites/locomotive.png");
      this.load.image("passenger_car", "assets/sprites/passenger_car.png");
      this.load.image("freight_car", "assets/sprites/freight_car.png");
      this.load.image("klaxon_beacon", "assets/sprites/klaxon_beacon.png");
      this.load.image("medal_badge", "assets/sprites/medal_badge.png");
    }
    create() {
      this.elapsed = 0;
      this.alarmTimer = 0;
      this.stampAnim = 0;
      this.trainOffsetX = 0;
      this.trainDeparting = false;
      this.trainDepartedNotified = false;
      this.trainWobble = 0;
      this.steamPuffs = [];
      this.hitZones = [];
      this.viewW = this.scale.width;
      this.viewH = this.scale.height;
      this.bgImage = this.add.image(this.viewW / 2, this.viewH / 2, "blueprint_board").setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(1);
      this.trackGfx = this.add.graphics().setDepth(2);
      this.trainContainer = this.add.container(0, 0).setDepth(4);
      this.klaxonLeft = this.add.image(0, 0, "klaxon_beacon").setDepth(6);
      this.klaxonRight = this.add.image(0, 0, "klaxon_beacon").setDepth(6);
      this.alarmGfx = this.add.graphics().setDepth(5);
      this.diagramGfx = this.add.graphics().setDepth(7);
      const monoStyle = (size, color) => ({
        fontFamily: "SpaceMono, monospace",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color
      });
      const displayStyle = (size, color) => ({
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: `${size}px`,
        fontStyle: "bold",
        color
      });
      this.labelPassTitle = this.add.text(0, 0, "PASSENGER", displayStyle(15, "#ffd07a")).setDepth(8);
      this.labelFreightTitle = this.add.text(0, 0, "FREIGHT", displayStyle(15, "#95d2e8")).setDepth(8);
      this.labelPassTotal = this.add.text(0, 0, "", monoStyle(14, "#ffd07a")).setDepth(8);
      this.labelFreightTotal = this.add.text(0, 0, "", monoStyle(14, "#95d2e8")).setDepth(8);
      this.labelBracket = this.add.text(0, 0, "", monoStyle(13, "#f4ebd4")).setOrigin(0.5, 0.5).setDepth(8);
      this.labelCap = this.add.text(0, 0, "", monoStyle(12, "#ffd07a")).setOrigin(0.5, 0.5).setDepth(8);
      this.boxTextsPass = [];
      this.boxTextsFreight = [];
      for (let i = 0; i < MAX_BOXES_PER_ROW; i++) {
        this.boxTextsPass.push(
          this.add.text(0, 0, "", monoStyle(16, "#101d2c")).setOrigin(0.5, 0.5).setDepth(8)
        );
        this.boxTextsFreight.push(
          this.add.text(0, 0, "", monoStyle(16, "#f4ebd4")).setOrigin(0.5, 0.5).setDepth(8)
        );
      }
      this.endcapTexts = [];
      for (let i = 0; i < 4; i++) {
        const sym = i % 2 === 0 ? "\u2212" : "+";
        this.endcapTexts.push(
          this.add.text(0, 0, sym, displayStyle(18, "#f4ebd4")).setOrigin(0.5, 0.5).setDepth(9)
        );
      }
      this.fxGfx = this.add.graphics().setDepth(10);
      this.stampContainer = this.add.container(this.viewW / 2, this.viewH / 2).setDepth(12).setVisible(false);
      this.stampPlateGfx = this.add.graphics();
      this.stampLabel = this.add.text(0, -8, "DISPATCHED", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "34px",
        fontStyle: "bold",
        color: "#4cd48b"
      }).setOrigin(0.5, 0.5);
      this.stampSub = this.add.text(0, 20, "WEIGHT BALANCED \xB7 CLEAR TO ROLL", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#d6ffea"
      }).setOrigin(0.5, 0.5);
      this.stampContainer.add([this.stampPlateGfx, this.stampLabel, this.stampSub]);
      this.stampContainer.setAngle(-7);
      this.input.on("pointerdown", (pointer) => {
        if (this.isTitleMode || this.stamped) return;
        for (const hz of this.hitZones) {
          if (pointer.x >= hz.x && pointer.x <= hz.x + hz.w && pointer.y >= hz.y && pointer.y <= hz.y + hz.h) {
            if (hz.action === "pass_plus") this.callbacks?.onCanvasAdjustPass(1);
            else if (hz.action === "pass_minus") this.callbacks?.onCanvasAdjustPass(-1);
            else if (hz.action === "freight_plus") this.callbacks?.onCanvasAdjustFreight(1);
            else if (hz.action === "freight_minus") this.callbacks?.onCanvasAdjustFreight(-1);
            return;
          }
        }
      });
      this.scale.on("resize", this.onResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResize, this);
      });
      this.rebuildTrainSprites();
      this.layout(this.viewW, this.viewH);
    }
    onResize(gameSize) {
      this.layout(gameSize.width, gameSize.height);
    }
    setTitleMode(active) {
      this.isTitleMode = active;
      this.titleTrainX = -160;
      if (active) {
        this.passBoxes = 2;
        this.freightBoxes = 3;
        this.perBoxValue = 8;
        this.stamped = false;
        this.trainDeparting = false;
        this.alarmTimer = 0;
      }
      this.rebuildTrainSprites();
      this.layout(this.viewW, this.viewH);
    }
    syncBoard(level, passBoxes, freightBoxes, perBoxValue, stamped, changedRow) {
      const carsChanged = this.passBoxes !== passBoxes || this.freightBoxes !== freightBoxes || this.level?.id !== level.id;
      this.level = level;
      this.passBoxes = passBoxes;
      this.freightBoxes = freightBoxes;
      this.perBoxValue = perBoxValue;
      this.stamped = stamped;
      if (changedRow === "pass") this.snapPulsePass = 1;
      if (changedRow === "freight") this.snapPulseFreight = 1;
      if (!stamped) {
        this.trainDeparting = false;
        this.trainDepartedNotified = false;
        this.trainOffsetX = 0;
        this.stampAnim = 0;
        this.stampContainer?.setVisible(false);
      }
      if (carsChanged) {
        this.rebuildTrainSprites();
      }
      this.drawDiagram();
    }
    triggerAlarm() {
      this.alarmTimer = 2;
      this.trainWobble = 1;
      this.cameras.main?.shake(160, 6e-3);
      for (let i = 0; i < 16; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 110;
        this.steamPuffs.push({
          x: this.viewW * 0.5 + (Math.random() - 0.5) * 180,
          y: this.trackY + (Math.random() - 0.5) * 14,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 3 + Math.random() * 4,
          alpha: 0.95,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          color: 16732754
        });
      }
    }
    triggerDispatchSuccess() {
      this.stamped = true;
      this.alarmTimer = 0;
      this.stampAnim = 0.01;
      this.trainDeparting = true;
      this.trainDepartedNotified = false;
      this.cameras.main?.shake(220, 9e-3);
      if (this.stampContainer && this.stampPlateGfx) {
        this.stampContainer.setVisible(true);
        this.stampContainer.setScale(2.1);
        this.stampContainer.setAlpha(0.95);
        this.stampPlateGfx.clear();
        this.stampPlateGfx.fillStyle(731677, 0.92);
        this.stampPlateGfx.fillRoundedRect(-146, -42, 292, 84, 8);
        this.stampPlateGfx.lineStyle(4, 5035147, 1);
        this.stampPlateGfx.strokeRoundedRect(-146, -42, 292, 84, 8);
        this.stampPlateGfx.lineStyle(1.5, 14090218, 0.55);
        this.stampPlateGfx.strokeRoundedRect(-138, -34, 276, 68, 5);
      }
      const cx = this.viewW * 0.5;
      const cy = this.viewH * 0.52;
      for (let i = 0; i < 24; i++) {
        const ang = i / 24 * Math.PI * 2 + Math.random() * 0.2;
        const spd = 70 + Math.random() * 160;
        this.steamPuffs.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 3 + Math.random() * 4,
          alpha: 1,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35,
          color: i % 2 === 0 ? 16765050 : 5035147
        });
      }
      this.drawDiagram();
    }
    rebuildTrainSprites() {
      if (!this.trainContainer) return;
      this.trainContainer.removeAll(true);
      const compact = this.viewH < 480 || this.viewW < 860;
      const targetGaugeH = compact ? 22 : 34;
      const locoScale = targetGaugeH / LOCO_BODY_H;
      const passScale = targetGaugeH / PASS_BODY_H;
      const freightScale = targetGaugeH / FREIGHT_BODY_H;
      const locoLen = 370 * locoScale;
      const passLen = 296 * passScale;
      const freightLen = 292 * freightScale;
      const gap = compact ? 2 : 4;
      const totalCars = this.freightBoxes + this.passBoxes;
      const maxDisplayCars = Math.min(totalCars, 14);
      const totalW = locoLen + this.passBoxes * (passLen + gap) + this.freightBoxes * (freightLen + gap);
      const maxAvailW = this.viewW * 0.78;
      const fitScale = totalW > maxAvailW ? maxAvailW / totalW : 1;
      let cursorX = -(totalW * fitScale) / 2;
      for (let i = 0; i < this.freightBoxes && i < maxDisplayCars; i++) {
        const w = freightLen * fitScale;
        const car = this.add.image(cursorX + w / 2, 0, "freight_car");
        car.setScale(freightScale * fitScale);
        this.trainContainer.add(car);
        cursorX += w + gap * fitScale;
      }
      for (let i = 0; i < this.passBoxes; i++) {
        const w = passLen * fitScale;
        const car = this.add.image(cursorX + w / 2, 0, "passenger_car");
        car.setScale(passScale * fitScale);
        this.trainContainer.add(car);
        cursorX += w + gap * fitScale;
      }
      const locoW = locoLen * fitScale;
      const loco = this.add.image(cursorX + locoW / 2, 0, "locomotive");
      loco.setScale(locoScale * fitScale);
      this.trainContainer.add(loco);
    }
    layout(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(240, h);
      if (this.bgImage) {
        this.bgImage.setPosition(this.viewW / 2, this.viewH / 2);
        const scale = Math.max(this.viewW / 2048, this.viewH / 1024);
        this.bgImage.setScale(scale);
      }
      const compact = this.viewH < 480 || this.viewW < 860;
      const topSafe = compact ? 74 : 108;
      const bottomSafe = compact ? 92 : 124;
      const usableH = Math.max(120, this.viewH - topSafe - bottomSafe);
      this.trackY = topSafe + usableH * 0.2;
      if (this.klaxonLeft && this.klaxonRight) {
        const ks = compact ? 0.13 : 0.19;
        const marginX = compact ? 30 : 54;
        this.klaxonLeft.setPosition(marginX, this.trackY).setScale(ks);
        this.klaxonRight.setPosition(this.viewW - marginX, this.trackY).setScale(ks);
      }
      if (this.stampContainer) {
        this.stampContainer.setPosition(this.viewW / 2, topSafe + usableH * 0.62);
      }
      this.rebuildTrainSprites();
      this.drawGridAndTrack();
      this.drawDiagram();
    }
    drawGridAndTrack() {
      if (!this.gridGfx || !this.trackGfx) return;
      const w = this.viewW;
      const h = this.viewH;
      const compact = h < 480 || w < 860;
      this.gridGfx.clear();
      const step = compact ? 32 : 44;
      this.gridGfx.lineStyle(1, 7252431, 0.08);
      for (let x = step; x < w; x += step) {
        this.gridGfx.beginPath();
        this.gridGfx.moveTo(x, 0);
        this.gridGfx.lineTo(x, h);
        this.gridGfx.strokePath();
      }
      for (let y = step; y < h; y += step) {
        this.gridGfx.beginPath();
        this.gridGfx.moveTo(0, y);
        this.gridGfx.lineTo(w, y);
        this.gridGfx.strokePath();
      }
      this.trackGfx.clear();
      const ty = this.trackY;
      const railHalf = compact ? 9 : 14;
      const bedHalf = compact ? 18 : 26;
      this.trackGfx.fillStyle(595494, 0.72);
      this.trackGfx.fillRect(0, ty - bedHalf, w, bedHalf * 2);
      this.trackGfx.lineStyle(1, 13211206, 0.35);
      this.trackGfx.lineBetween(0, ty - bedHalf, w, ty - bedHalf);
      this.trackGfx.lineBetween(0, ty + bedHalf, w, ty + bedHalf);
      const tieStep = compact ? 14 : 18;
      this.trackGfx.fillStyle(3820899, 0.75);
      for (let x = 6; x < w; x += tieStep) {
        this.trackGfx.fillRect(x, ty - railHalf - 4, 4, (railHalf + 4) * 2);
      }
      this.trackGfx.lineStyle(2.5, 11062240, 0.85);
      this.trackGfx.lineBetween(0, ty - railHalf, w, ty - railHalf);
      this.trackGfx.lineBetween(0, ty + railHalf, w, ty + railHalf);
    }
    drawDiagram() {
      if (!this.diagramGfx) return;
      this.diagramGfx.clear();
      this.hitZones = [];
      const w = this.viewW;
      const h = this.viewH;
      const compact = h < 480 || w < 860;
      const showDiag = !this.isTitleMode;
      this.labelPassTitle?.setVisible(showDiag);
      this.labelFreightTitle?.setVisible(showDiag);
      this.labelPassTotal?.setVisible(showDiag);
      this.labelFreightTotal?.setVisible(showDiag);
      this.labelBracket?.setVisible(showDiag);
      this.labelCap?.setVisible(showDiag && Boolean(this.level?.carCap));
      for (const t of this.boxTextsPass) t.setVisible(false);
      for (const t of this.boxTextsFreight) t.setVisible(false);
      for (const t of this.endcapTexts) t.setVisible(showDiag && !this.stamped);
      if (!showDiag) return;
      const topSafe = compact ? 66 : 108;
      const bottomSafe = compact ? 76 : 124;
      const usableH = Math.max(110, h - topSafe - bottomSafe);
      const boardPadX = compact ? 14 : 48;
      const boardX = boardPadX;
      const boardW = w - boardPadX * 2;
      const boardY = topSafe + usableH * 0.34;
      const boardH = usableH * 0.62;
      this.diagramGfx.fillStyle(727853, 0.78);
      this.diagramGfx.fillRoundedRect(boardX, boardY, boardW, boardH, 10);
      this.diagramGfx.lineStyle(1.5, 13211206, 0.55);
      this.diagramGfx.strokeRoundedRect(boardX, boardY, boardW, boardH, 10);
      const labelColW = compact ? 86 : 126;
      const rightReserveW = compact ? 130 : 185;
      const barStartX = boardX + labelColW;
      const availBarW = Math.max(140, boardW - labelColW - rightReserveW);
      const maxCols = Math.max(MAX_BOXES_PER_ROW, this.passBoxes, this.freightBoxes);
      const boxGap = compact ? 4 : 6;
      const boxW = Math.min(compact ? 58 : 88, Math.floor((availBarW - boxGap * (maxCols - 1)) / maxCols));
      const rowH = Math.min(compact ? 30 : 54, Math.floor(boardH * 0.27));
      const rowGap = compact ? 8 : 16;
      const row1Y = boardY + (boardH - (rowH * 2 + rowGap + (compact ? 22 : 30))) / 2 + 2;
      const row2Y = row1Y + rowH + rowGap;
      const overCap = Boolean(this.level?.carCap && this.perBoxValue > this.level.carCap);
      const cellLabel = `${this.perBoxValue}t`;
      this.labelPassTitle?.setFontSize(compact ? 12 : 15).setPosition(boardX + 12, row1Y + rowH / 2 - (compact ? 13 : 16));
      this.labelPassTotal?.setFontSize(compact ? 11 : 13).setPosition(boardX + 12, row1Y + rowH / 2 + 2).setText(this.stamped ? `${this.passBoxes * this.perBoxValue} tons` : `${this.passBoxes} box${this.passBoxes > 1 ? "es" : ""}`);
      this.labelFreightTitle?.setFontSize(compact ? 12 : 15).setPosition(boardX + 12, row2Y + rowH / 2 - (compact ? 13 : 16));
      this.labelFreightTotal?.setFontSize(compact ? 11 : 13).setPosition(boardX + 12, row2Y + rowH / 2 + 2).setText(this.stamped ? `${this.freightBoxes * this.perBoxValue} tons` : `${this.freightBoxes} box${this.freightBoxes > 1 ? "es" : ""}`);
      const maxActive = Math.max(this.passBoxes, this.freightBoxes);
      this.diagramGfx.lineStyle(1, 9225190, 0.16);
      for (let c = 0; c <= maxActive; c++) {
        const gx = barStartX + c * (boxW + boxGap) - boxGap / 2;
        this.diagramGfx.lineBetween(gx, row1Y - 6, gx, row2Y + rowH + 6);
      }
      const passGrow = this.snapPulsePass * 3;
      for (let i = 0; i < this.passBoxes; i++) {
        const x = barStartX + i * (boxW + boxGap);
        const isLast = i === this.passBoxes - 1;
        const expand = isLast ? passGrow : 0;
        this.diagramGfx.fillStyle(overCap ? 15222856 : 15902779, this.stamped ? 0.35 : 0.18);
        this.diagramGfx.fillRoundedRect(x - 2 - expand, row1Y - 2 - expand, boxW + 4 + expand * 2, rowH + 4 + expand * 2, 6);
        this.diagramGfx.fillStyle(overCap ? 13187899 : 15902779, this.stamped ? 1 : 0.88);
        this.diagramGfx.fillRoundedRect(x - expand, row1Y - expand, boxW + expand * 2, rowH + expand * 2, 5);
        this.diagramGfx.fillStyle(16770728, 0.32);
        this.diagramGfx.fillRect(x + 3, row1Y + 2, boxW - 6, 4);
        this.diagramGfx.lineStyle(2, this.stamped ? 5035147 : 16769182, 0.95);
        this.diagramGfx.strokeRoundedRect(x - expand, row1Y - expand, boxW + expand * 2, rowH + expand * 2, 5);
        const txt = this.boxTextsPass[i];
        if (txt) {
          txt.setVisible(true).setFontSize(compact ? 13 : 17).setColor(overCap ? "#fff0f0" : "#111e2d").setText(cellLabel).setPosition(x + boxW / 2, row1Y + rowH / 2);
        }
      }
      const freightGrow = this.snapPulseFreight * 3;
      for (let i = 0; i < this.freightBoxes; i++) {
        const x = barStartX + i * (boxW + boxGap);
        const isLast = i === this.freightBoxes - 1;
        const expand = isLast ? freightGrow : 0;
        this.diagramGfx.fillStyle(overCap ? 15222856 : 6267064, this.stamped ? 0.35 : 0.18);
        this.diagramGfx.fillRoundedRect(x - 2 - expand, row2Y - 2 - expand, boxW + 4 + expand * 2, rowH + 4 + expand * 2, 6);
        this.diagramGfx.fillStyle(overCap ? 10235700 : 3896975, this.stamped ? 1 : 0.92);
        this.diagramGfx.fillRoundedRect(x - expand, row2Y - expand, boxW + expand * 2, rowH + expand * 2, 5);
        this.diagramGfx.fillStyle(11921402, 0.25);
        this.diagramGfx.fillRect(x + 3, row2Y + 2, boxW - 6, 4);
        this.diagramGfx.lineStyle(2, this.stamped ? 5035147 : 9818856, 0.95);
        this.diagramGfx.strokeRoundedRect(x - expand, row2Y - expand, boxW + expand * 2, rowH + expand * 2, 5);
        const txt = this.boxTextsFreight[i];
        if (txt) {
          txt.setVisible(true).setFontSize(compact ? 13 : 17).setColor("#f4ebd4").setText(cellLabel).setPosition(x + boxW / 2, row2Y + rowH / 2);
        }
      }
      if (!this.stamped) {
        const btnSize = compact ? 26 : 32;
        const passEndX = barStartX + this.passBoxes * (boxW + boxGap) + 6;
        const freightEndX = barStartX + this.freightBoxes * (boxW + boxGap) + 6;
        const drawCapBtn = (x, y, color, action, textIdx) => {
          this.diagramGfx.fillStyle(1256261, 0.95);
          this.diagramGfx.fillRoundedRect(x, y, btnSize, btnSize, 5);
          this.diagramGfx.lineStyle(1.5, color, 0.9);
          this.diagramGfx.strokeRoundedRect(x, y, btnSize, btnSize, 5);
          this.endcapTexts[textIdx]?.setFontSize(compact ? 15 : 18).setPosition(x + btnSize / 2, y + btnSize / 2);
          this.hitZones.push({ x: x - 4, y: y - 4, w: btnSize + 8, h: btnSize + 8, action });
        };
        drawCapBtn(passEndX, row1Y + (rowH - btnSize) / 2, 15902779, "pass_minus", 0);
        drawCapBtn(passEndX + btnSize + 5, row1Y + (rowH - btnSize) / 2, 15902779, "pass_plus", 1);
        drawCapBtn(freightEndX, row2Y + (rowH - btnSize) / 2, 9818856, "freight_minus", 2);
        drawCapBtn(freightEndX + btnSize + 5, row2Y + (rowH - btnSize) / 2, 9818856, "freight_plus", 3);
      }
      const bracketY = row2Y + rowH + (compact ? 12 : 16);
      if (this.level) {
        if (this.level.problemType === "total") {
          const totalBoxes = this.passBoxes + this.freightBoxes;
          const spanEndX = barStartX + maxActive * (boxW + boxGap) - boxGap;
          this.diagramGfx.lineStyle(1.5, 16051156, 0.65);
          this.diagramGfx.lineBetween(barStartX, bracketY - 4, barStartX, bracketY + 3);
          this.diagramGfx.lineBetween(barStartX, bracketY + 3, spanEndX, bracketY + 3);
          this.diagramGfx.lineBetween(spanEndX, bracketY - 4, spanEndX, bracketY + 3);
          const totalCenterX = Math.max(boardX + (compact ? 145 : 210), (barStartX + spanEndX) / 2);
          this.labelBracket?.setFontSize(compact ? 11 : 13).setColor("#f4ebd4").setPosition(totalCenterX, bracketY + (compact ? 12 : 15)).setText(
            `TOTAL ACTIVE: ${this.passBoxes} + ${this.freightBoxes} = ${totalBoxes} BOXES  \xB7  TARGET: ${this.level.givenValue} t`
          );
        } else {
          const minB = Math.min(this.passBoxes, this.freightBoxes);
          const maxB = Math.max(this.passBoxes, this.freightBoxes);
          const diffBoxes = maxB - minB;
          const cutX = barStartX + minB * (boxW + boxGap) - boxGap / 2;
          const endX = barStartX + maxB * (boxW + boxGap) - boxGap;
          this.diagramGfx.lineStyle(2, 16765050, 0.85);
          for (let dy = row1Y - 6; dy < row2Y + rowH + 6; dy += 8) {
            this.diagramGfx.lineBetween(cutX, dy, cutX, Math.min(dy + 4, row2Y + rowH + 6));
          }
          if (diffBoxes > 0) {
            this.diagramGfx.lineStyle(2, 16765050, 0.9);
            this.diagramGfx.lineBetween(cutX + 2, bracketY - 4, cutX + 2, bracketY + 3);
            this.diagramGfx.lineBetween(cutX + 2, bracketY + 3, endX, bracketY + 3);
            this.diagramGfx.lineBetween(endX, bracketY - 4, endX, bracketY + 3);
            const diffCenterX = Math.min(
              boardX + boardW - (compact ? 145 : 210),
              Math.max(boardX + (compact ? 145 : 210), (cutX + endX) / 2)
            );
            this.labelBracket?.setFontSize(compact ? 11 : 13).setColor("#ffd07a").setPosition(diffCenterX, bracketY + (compact ? 12 : 15)).setText(`DIFFERENCE: ${diffBoxes} EXTRA BOX${diffBoxes > 1 ? "ES" : ""}  \xB7  TARGET: ${this.level.givenValue} t`);
          } else {
            this.labelBracket?.setFontSize(compact ? 11 : 13).setColor("#ffd07a").setPosition(boardX + boardW * 0.5, bracketY + (compact ? 12 : 15)).setText(`DIFFERENCE: 0 EXTRA BOXES  \xB7  TARGET: ${this.level.givenValue} t`);
          }
        }
        if (this.level.carCap !== void 0 && this.labelCap) {
          const capX = boardX + boardW - (compact ? 70 : 96);
          const capY = boardY + (compact ? 16 : 20);
          this.diagramGfx.fillStyle(overCap ? 7345693 : 1454412, 0.92);
          this.diagramGfx.fillRoundedRect(capX - (compact ? 58 : 76), capY - 12, compact ? 116 : 152, 24, 5);
          this.diagramGfx.lineStyle(1.5, overCap ? 16732754 : 15902779, 0.9);
          this.diagramGfx.strokeRoundedRect(capX - (compact ? 58 : 76), capY - 12, compact ? 116 : 152, 24, 5);
          this.labelCap.setFontSize(compact ? 10 : 12).setColor(overCap ? "#ffd2d2" : "#ffd07a").setPosition(capX, capY).setText(`CAP \u2264 ${this.level.carCap} t/BOX`);
        }
      }
    }
    stepSim(dt) {
      this.elapsed += dt;
      let needRedraw = false;
      if (this.snapPulsePass > 0) {
        this.snapPulsePass = Math.max(0, this.snapPulsePass - dt * 5);
        needRedraw = true;
      }
      if (this.snapPulseFreight > 0) {
        this.snapPulseFreight = Math.max(0, this.snapPulseFreight - dt * 5);
        needRedraw = true;
      }
      if (needRedraw) this.drawDiagram();
      if (this.trainContainer) {
        if (this.isTitleMode) {
          this.titleTrainX += dt * 78;
          if (this.titleTrainX > this.viewW + 260) {
            this.titleTrainX = -260;
          }
          this.trainContainer.setPosition(this.titleTrainX, this.trackY);
          this.trainContainer.setAngle(0);
        } else if (this.trainDeparting) {
          this.trainOffsetX += dt * (220 + this.trainOffsetX * 1.4);
          this.trainContainer.setPosition(this.viewW * 0.5 + this.trainOffsetX, this.trackY);
          this.trainContainer.setAngle(0);
          if (!this.trainDepartedNotified && this.trainOffsetX > this.viewW * 0.65) {
            this.trainDepartedNotified = true;
            this.callbacks?.onTrainDeparted();
          }
        } else {
          const idleBob = Math.sin(this.elapsed * 3.2) * 0.8;
          const wobbleAngle = this.trainWobble > 0 ? Math.sin(this.elapsed * 42) * 3.2 * this.trainWobble : 0;
          const wobbleX = this.trainWobble > 0 ? Math.sin(this.elapsed * 55) * 6 * this.trainWobble : 0;
          this.trainContainer.setPosition(this.viewW * 0.5 + wobbleX, this.trackY + idleBob);
          this.trainContainer.setAngle(wobbleAngle);
        }
      }
      if (this.trainWobble > 0) {
        this.trainWobble = Math.max(0, this.trainWobble - dt * 1.4);
      }
      if (this.stampAnim > 0 && this.stampAnim < 1 && this.stampContainer) {
        this.stampAnim = Math.min(1, this.stampAnim + dt * 5.2);
        const ease = 1 - Math.pow(1 - this.stampAnim, 3);
        const scale = 2.1 - 1.1 * ease;
        this.stampContainer.setScale(scale);
      }
      this.steamAccum += dt;
      const steamRate = this.trainDeparting ? 0.045 : this.isTitleMode ? 0.14 : 0.32;
      if (this.steamAccum >= steamRate && this.trainContainer) {
        this.steamAccum = 0;
        const bounds = this.trainContainer.getBounds();
        const stackX = bounds.right - 26;
        const stackY = this.trackY - 4;
        if (stackX > -40 && stackX < this.viewW + 40) {
          this.steamPuffs.push({
            x: stackX,
            y: stackY,
            vx: this.trainDeparting ? -48 : -18,
            vy: -16 - Math.random() * 14,
            radius: 4 + Math.random() * 4,
            alpha: 0.45,
            life: 0,
            maxLife: 0.75 + Math.random() * 0.35,
            color: 16051156
          });
        }
      }
      if (this.alarmGfx) {
        this.alarmGfx.clear();
        if (this.alarmTimer > 0) {
          this.alarmTimer = Math.max(0, this.alarmTimer - dt);
          const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 18);
          const fade = Math.min(1, this.alarmTimer * 1.5);
          this.alarmGfx.fillStyle(15214632, 0.16 * pulse * fade);
          this.alarmGfx.fillRect(0, 0, this.viewW, this.viewH);
          const drawBeam = (bx, by, phase) => {
            const ang = this.elapsed * 7.5 + phase;
            const len = Math.max(this.viewW, this.viewH) * 0.55;
            const spread = 0.24;
            this.alarmGfx.fillStyle(16726072, 0.26 * fade);
            this.alarmGfx.beginPath();
            this.alarmGfx.moveTo(bx, by);
            this.alarmGfx.lineTo(bx + Math.cos(ang - spread) * len, by + Math.sin(ang - spread) * len);
            this.alarmGfx.lineTo(bx + Math.cos(ang + spread) * len, by + Math.sin(ang + spread) * len);
            this.alarmGfx.closePath();
            this.alarmGfx.fillPath();
            const ang2 = ang + Math.PI;
            this.alarmGfx.beginPath();
            this.alarmGfx.moveTo(bx, by);
            this.alarmGfx.lineTo(bx + Math.cos(ang2 - spread) * len, by + Math.sin(ang2 - spread) * len);
            this.alarmGfx.lineTo(bx + Math.cos(ang2 + spread) * len, by + Math.sin(ang2 + spread) * len);
            this.alarmGfx.closePath();
            this.alarmGfx.fillPath();
          };
          if (this.klaxonLeft) drawBeam(this.klaxonLeft.x, this.klaxonLeft.y, 0);
          if (this.klaxonRight) drawBeam(this.klaxonRight.x, this.klaxonRight.y, Math.PI * 0.5);
          this.klaxonLeft?.setRotation(this.elapsed * 6);
          this.klaxonRight?.setRotation(-this.elapsed * 6);
        } else {
          this.klaxonLeft?.setRotation(0);
          this.klaxonRight?.setRotation(0);
        }
      }
      if (this.fxGfx) {
        this.fxGfx.clear();
        for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
          const p = this.steamPuffs[i];
          p.life += dt;
          if (p.life >= p.maxLife) {
            this.steamPuffs.splice(i, 1);
            continue;
          }
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          const frac = 1 - p.life / p.maxLife;
          const r = p.radius * (1 + (1 - frac) * 0.9);
          this.fxGfx.fillStyle(p.color, p.alpha * frac);
          this.fxGfx.fillCircle(p.x, p.y, r);
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSim(dt);
    }
  };

  // src/storage.ts
  var SAVE_KEY = "tape_diagram_telegraph_save_v1";
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevelId: 1,
    medals: {},
    highScore: 0,
    totalScore: 0
  };
  async function loadProgress() {
    const raw = await loadState(SAVE_KEY, null);
    if (!raw || typeof raw !== "object") {
      return { ...DEFAULT_SAVE, medals: {} };
    }
    const medals = {};
    if (raw.medals && typeof raw.medals === "object") {
      for (const lvl of LEVELS) {
        const m = raw.medals[lvl.id];
        if (m === "gold" || m === "silver" || m === "bronze") {
          medals[lvl.id] = m;
        }
      }
    }
    const unlockedLevelId = Number.isFinite(raw.unlockedLevelId) && raw.unlockedLevelId >= 1 ? Math.min(LEVELS.length, Math.floor(raw.unlockedLevelId)) : 1;
    return {
      schemaVersion: 1,
      unlockedLevelId,
      medals,
      highScore: Number.isFinite(raw.highScore) ? Math.max(0, raw.highScore) : 0,
      totalScore: Number.isFinite(raw.totalScore) ? Math.max(0, raw.totalScore) : 0
    };
  }
  async function persistProgress(data) {
    await saveState(SAVE_KEY, data);
  }
  function bindAutoSave(getSnapshot) {
    return registerAutoSave(() => ({ [SAVE_KEY]: getSnapshot() }), { intervalMs: 12e3 });
  }
  function recordLevelClear(save, levelId, medal, pointsEarned) {
    const prevMedal = save.medals[levelId] ?? "none";
    const bestMedal = medalRank(medal) > medalRank(prevMedal) ? medal : prevMedal;
    const nextMedals = { ...save.medals, [levelId]: bestMedal };
    const nextUnlocked = Math.min(LEVELS.length, Math.max(save.unlockedLevelId, levelId + 1));
    const nextTotalScore = save.totalScore + pointsEarned;
    const nextHighScore = Math.max(save.highScore, nextTotalScore);
    return {
      ...save,
      unlockedLevelId: nextUnlocked,
      medals: nextMedals,
      totalScore: nextTotalScore,
      highScore: nextHighScore
    };
  }

  // src/ui.ts
  var TelegraphController = class {
    scene;
    audio;
    save;
    state;
    typedBuffer = "";
    typedTimer = null;
    pendingClearModal = null;
    // Gamepad edge-trigger state
    prevGpButtons = [];
    // DOM references
    titleOverlay;
    hudTop;
    hudBottom;
    clearModal;
    routesModal;
    hudStnCode;
    hudStnName;
    orderBadges;
    orderText;
    hudScore;
    hudMedals;
    btnMute;
    feedbackStrip;
    valPass;
    valFreight;
    valTon;
    btnStamp;
    clearTitle;
    clearMedalPill;
    clearPassTons;
    clearFreightTons;
    clearPerBox;
    clearPoints;
    clearUpgradeBanner;
    clearEquation;
    btnClearNext;
    routeGrid;
    upgradesList;
    constructor(scene, audio, initialSave) {
      this.scene = scene;
      this.audio = audio;
      this.save = initialSave;
      const startIdx = Math.min(LEVELS.length - 1, Math.max(0, initialSave.unlockedLevelId - 1));
      this.state = {
        screen: "title",
        levelIndex: startIdx,
        levelId: LEVELS[startIdx].id,
        passBoxes: 1,
        freightBoxes: 1,
        perBoxValue: 5,
        attempts: 0,
        stamped: false,
        alarmTimer: 0,
        score: initialSave.totalScore,
        lives: 3,
        clearedCount: Object.keys(initialSave.medals).length,
        player: {
          passBoxes: 1,
          freightBoxes: 1,
          perBoxValue: 5
        }
      };
      this.titleOverlay = document.getElementById("title-overlay");
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.clearModal = document.getElementById("clear-modal");
      this.routesModal = document.getElementById("routes-modal");
      this.hudStnCode = document.getElementById("hud-stn-code");
      this.hudStnName = document.getElementById("hud-stn-name");
      this.orderBadges = document.getElementById("order-badges");
      this.orderText = document.getElementById("order-text");
      this.hudScore = document.getElementById("hud-score");
      this.hudMedals = document.getElementById("hud-medals");
      this.btnMute = document.getElementById("btn-mute");
      this.feedbackStrip = document.getElementById("feedback-strip");
      this.valPass = document.getElementById("val-pass");
      this.valFreight = document.getElementById("val-freight");
      this.valTon = document.getElementById("val-ton");
      this.btnStamp = document.getElementById("btn-stamp");
      this.clearTitle = document.getElementById("clear-title");
      this.clearMedalPill = document.getElementById("clear-medal-pill");
      this.clearPassTons = document.getElementById("clear-pass-tons");
      this.clearFreightTons = document.getElementById("clear-freight-tons");
      this.clearPerBox = document.getElementById("clear-per-box");
      this.clearPoints = document.getElementById("clear-points");
      this.clearUpgradeBanner = document.getElementById("clear-upgrade-banner");
      this.clearEquation = document.getElementById("clear-equation");
      this.btnClearNext = document.getElementById("btn-clear-next");
      this.routeGrid = document.getElementById("route-grid");
      this.upgradesList = document.getElementById("upgrades-list");
      this.scene.setCallbacks({
        onCanvasAdjustPass: (d) => this.adjustPass(d),
        onCanvasAdjustFreight: (d) => this.adjustFreight(d),
        onTrainDeparted: () => this.showClearModal()
      });
      this.bindEvents();
      this.updateMuteIcon();
      this.scene.setTitleMode(true);
    }
    getSaveSnapshot() {
      return this.save;
    }
    bindEvents() {
      const unlock = () => this.audio.unlockAndStartBgm();
      document.getElementById("btn-start")?.addEventListener("click", () => {
        unlock();
        this.startGame();
      });
      document.getElementById("btn-title-routes")?.addEventListener("click", () => {
        unlock();
        this.openRoutesModal();
      });
      document.getElementById("btn-routes")?.addEventListener("click", () => {
        unlock();
        this.openRoutesModal();
      });
      document.getElementById("btn-routes-close")?.addEventListener("click", () => {
        this.audio.playTick();
        this.routesModal.classList.add("hidden");
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteIcon();
      });
      document.getElementById("btn-pass-minus")?.addEventListener("click", () => {
        unlock();
        this.adjustPass(-1);
      });
      document.getElementById("btn-pass-plus")?.addEventListener("click", () => {
        unlock();
        this.adjustPass(1);
      });
      document.getElementById("btn-freight-minus")?.addEventListener("click", () => {
        unlock();
        this.adjustFreight(-1);
      });
      document.getElementById("btn-freight-plus")?.addEventListener("click", () => {
        unlock();
        this.adjustFreight(1);
      });
      document.getElementById("btn-ton-m5")?.addEventListener("click", () => {
        unlock();
        this.adjustTons(-5);
      });
      document.getElementById("btn-ton-m1")?.addEventListener("click", () => {
        unlock();
        this.adjustTons(-1);
      });
      document.getElementById("btn-ton-p1")?.addEventListener("click", () => {
        unlock();
        this.adjustTons(1);
      });
      document.getElementById("btn-ton-p5")?.addEventListener("click", () => {
        unlock();
        this.adjustTons(5);
      });
      this.btnStamp.addEventListener("click", () => {
        unlock();
        this.stamp();
      });
      document.getElementById("btn-hint")?.addEventListener("click", () => {
        unlock();
        this.audio.playTick();
        const lvl = LEVELS[this.state.levelIndex];
        this.setFeedback(`BLUEPRINT HINT: ${lvl.hintText}`, "neutral");
      });
      document.getElementById("btn-clear-next")?.addEventListener("click", () => {
        this.audio.playTick();
        this.clearModal.classList.add("hidden");
        const nextIdx = (this.state.levelIndex + 1) % LEVELS.length;
        this.loadLevel(nextIdx);
      });
      document.getElementById("btn-clear-replay")?.addEventListener("click", () => {
        this.audio.playTick();
        this.clearModal.classList.add("hidden");
        this.loadLevel(this.state.levelIndex);
      });
      document.getElementById("btn-clear-routes")?.addEventListener("click", () => {
        this.audio.playTick();
        this.clearModal.classList.add("hidden");
        this.openRoutesModal();
      });
      window.addEventListener("keydown", (e) => {
        if (this.state.screen === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            unlock();
            this.startGame();
          }
          return;
        }
        if (!this.routesModal.classList.contains("hidden")) {
          if (e.key === "Escape") this.routesModal.classList.add("hidden");
          return;
        }
        if (!this.clearModal.classList.contains("hidden")) {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.clearModal.classList.add("hidden");
            const nextIdx = (this.state.levelIndex + 1) % LEVELS.length;
            this.loadLevel(nextIdx);
          }
          return;
        }
        if (this.state.stamped) return;
        if (e.key === "ArrowUp") {
          e.preventDefault();
          this.adjustTons(1);
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          this.adjustTons(-1);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          this.adjustTons(5);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          this.adjustTons(-5);
        } else if (e.key === "w" || e.key === "W") {
          this.adjustPass(1);
        } else if (e.key === "q" || e.key === "Q") {
          this.adjustPass(-1);
        } else if (e.key === "s" || e.key === "S") {
          this.adjustFreight(1);
        } else if (e.key === "a" || e.key === "A") {
          this.adjustFreight(-1);
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.stamp();
        } else if (e.key >= "0" && e.key <= "9") {
          this.handleDigitInput(e.key);
        } else if (e.key === "Backspace") {
          this.typedBuffer = "";
          this.setPerBoxValue(1);
        }
      });
    }
    handleDigitInput(digit) {
      this.typedBuffer = (this.typedBuffer + digit).slice(-2);
      const num = parseInt(this.typedBuffer, 10);
      if (Number.isFinite(num) && num >= MIN_PER_BOX_TONS) {
        this.setPerBoxValue(Math.min(MAX_PER_BOX_TONS, num));
      }
      if (this.typedTimer !== null) window.clearTimeout(this.typedTimer);
      this.typedTimer = window.setTimeout(() => {
        this.typedBuffer = "";
      }, 1100);
    }
    pollGamepad() {
      if (typeof navigator === "undefined" || !navigator.getGamepads) return;
      const pads = navigator.getGamepads();
      const gp = pads?.[0];
      if (!gp) return;
      const pressed = (idx) => {
        const cur = Boolean(gp.buttons[idx]?.pressed);
        const prev = Boolean(this.prevGpButtons[idx]);
        return cur && !prev;
      };
      if (this.state.screen === "title") {
        if (pressed(0) || pressed(9)) {
          this.audio.unlockAndStartBgm();
          this.startGame();
        }
      } else if (!this.clearModal.classList.contains("hidden")) {
        if (pressed(0)) {
          this.clearModal.classList.add("hidden");
          this.loadLevel((this.state.levelIndex + 1) % LEVELS.length);
        }
      } else if (!this.state.stamped) {
        if (pressed(12)) this.adjustTons(1);
        if (pressed(13)) this.adjustTons(-1);
        if (pressed(14)) this.adjustPass(-1);
        if (pressed(15)) this.adjustPass(1);
        if (pressed(4)) this.adjustFreight(-1);
        if (pressed(5)) this.adjustFreight(1);
        if (pressed(0)) this.stamp();
      }
      this.prevGpButtons = gp.buttons.map((b) => b.pressed);
    }
    startGame() {
      this.state.screen = "playing";
      this.titleOverlay.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.hudBottom.classList.remove("hidden");
      this.scene.setTitleMode(false);
      this.loadLevel(this.state.levelIndex);
    }
    loadLevel(index) {
      const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
      const lvl = LEVELS[safeIdx];
      this.state.screen = "playing";
      this.state.levelIndex = safeIdx;
      this.state.levelId = lvl.id;
      this.state.passBoxes = 1;
      this.state.freightBoxes = 1;
      this.state.perBoxValue = 5;
      this.state.attempts = 0;
      this.state.stamped = false;
      this.state.alarmTimer = 0;
      this.syncPlayerMirror();
      this.pendingClearModal = null;
      this.clearModal.classList.add("hidden");
      this.routesModal.classList.add("hidden");
      this.btnStamp.disabled = false;
      this.hudStnCode.textContent = `${lvl.code} / 0${LEVELS.length}`;
      this.hudStnName.textContent = lvl.name;
      this.orderText.innerHTML = lvl.orderHtml;
      this.orderBadges.innerHTML = "";
      const typeSpan = document.createElement("span");
      typeSpan.className = "type-badge";
      typeSpan.textContent = lvl.problemType === "total" ? "Known Total" : "Known Difference";
      this.orderBadges.appendChild(typeSpan);
      if (lvl.carCap !== void 0) {
        const capSpan = document.createElement("span");
        capSpan.className = "type-badge cap";
        capSpan.textContent = `Cap \u2264 ${lvl.carCap}t/box`;
        this.orderBadges.appendChild(capSpan);
      }
      this.updateCountersAndScore();
      this.setFeedback(
        lvl.problemType === "total" ? `Match ratio ${lvl.ratioP}:${lvl.ratioF}, then divide ${lvl.givenValue} tons evenly across all active boxes.` : `Match ratio ${lvl.ratioP}:${lvl.ratioF}, then divide ${lvl.givenValue} tons evenly across the extra boxes.`,
        "neutral"
      );
      this.scene.syncBoard(lvl, this.state.passBoxes, this.state.freightBoxes, this.state.perBoxValue, false);
    }
    setBoard(passBoxes, freightBoxes, perBoxValue) {
      this.state.passBoxes = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, Math.round(passBoxes)));
      this.state.freightBoxes = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, Math.round(freightBoxes)));
      this.state.perBoxValue = Math.max(MIN_PER_BOX_TONS, Math.min(MAX_PER_BOX_TONS, Math.round(perBoxValue)));
      this.syncPlayerMirror();
      this.updateCountersAndScore();
      this.scene.syncBoard(
        LEVELS[this.state.levelIndex],
        this.state.passBoxes,
        this.state.freightBoxes,
        this.state.perBoxValue,
        this.state.stamped
      );
    }
    adjustPass(delta) {
      if (this.state.stamped) return;
      const next = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, this.state.passBoxes + delta));
      if (next === this.state.passBoxes) return;
      this.state.passBoxes = next;
      this.syncPlayerMirror();
      if (delta > 0) this.audio.playSnap();
      else this.audio.playRemove();
      this.updateCountersAndScore();
      this.scene.syncBoard(
        LEVELS[this.state.levelIndex],
        this.state.passBoxes,
        this.state.freightBoxes,
        this.state.perBoxValue,
        false,
        "pass"
      );
    }
    adjustFreight(delta) {
      if (this.state.stamped) return;
      const next = Math.max(MIN_BOXES_PER_ROW, Math.min(MAX_BOXES_PER_ROW, this.state.freightBoxes + delta));
      if (next === this.state.freightBoxes) return;
      this.state.freightBoxes = next;
      this.syncPlayerMirror();
      if (delta > 0) this.audio.playSnap();
      else this.audio.playRemove();
      this.updateCountersAndScore();
      this.scene.syncBoard(
        LEVELS[this.state.levelIndex],
        this.state.passBoxes,
        this.state.freightBoxes,
        this.state.perBoxValue,
        false,
        "freight"
      );
    }
    adjustTons(delta) {
      if (this.state.stamped) return;
      const next = Math.max(MIN_PER_BOX_TONS, Math.min(MAX_PER_BOX_TONS, this.state.perBoxValue + delta));
      this.setPerBoxValue(next);
    }
    setPerBoxValue(val) {
      if (val === this.state.perBoxValue) return;
      this.state.perBoxValue = val;
      this.syncPlayerMirror();
      this.audio.playTick();
      this.updateCountersAndScore();
      this.scene.syncBoard(
        LEVELS[this.state.levelIndex],
        this.state.passBoxes,
        this.state.freightBoxes,
        this.state.perBoxValue,
        false
      );
    }
    stamp() {
      const lvl = LEVELS[this.state.levelIndex];
      this.state.attempts += 1;
      const evalResult = evaluateDispatch(
        lvl,
        this.state.passBoxes,
        this.state.freightBoxes,
        this.state.perBoxValue
      );
      if (!evalResult.ok) {
        this.state.alarmTimer = 2;
        this.audio.playKlaxon();
        this.scene.triggerAlarm();
        this.setFeedback(`\u26A0 ${evalResult.message}`, "error");
        if (navigator.vibrate) navigator.vibrate([40, 30, 40]);
        return evalResult;
      }
      this.state.stamped = true;
      this.btnStamp.disabled = true;
      this.audio.playStamp();
      window.setTimeout(() => this.audio.playDispatch(), 140);
      if (navigator.vibrate) navigator.vibrate(25);
      const medal = computeMedal(this.state.attempts);
      const points = medalPoints(medal);
      const prevClears = Object.keys(this.save.medals).length;
      this.save = recordLevelClear(this.save, lvl.id, medal, points);
      const nextClears = Object.keys(this.save.medals).length;
      let newUpgradeName = null;
      for (const upg of YARD_UPGRADES) {
        if (prevClears < upg.requiredClears && nextClears >= upg.requiredClears) {
          newUpgradeName = upg.name;
        }
      }
      this.state.score = this.save.totalScore;
      this.state.clearedCount = nextClears;
      void persistProgress(this.save);
      this.updateCountersAndScore();
      this.setFeedback(`\u2713 ${evalResult.message}`, "success");
      this.pendingClearModal = {
        medal,
        points,
        passTons: evalResult.passTons,
        freightTons: evalResult.freightTons,
        perBox: this.state.perBoxValue,
        newUpgradeName
      };
      this.scene.triggerDispatchSuccess();
      return evalResult;
    }
    showClearModal() {
      if (!this.pendingClearModal) return;
      const info = this.pendingClearModal;
      const lvl = LEVELS[this.state.levelIndex];
      this.audio.playMedal();
      this.clearTitle.textContent = `${lvl.code} \xB7 ${lvl.name.toUpperCase()} CLEARED!`;
      this.clearMedalPill.textContent = `${info.medal.toUpperCase()} MEDAL`;
      this.clearMedalPill.className = `medal-pill medal-${info.medal}`;
      this.clearPassTons.textContent = `${info.passTons} t`;
      this.clearFreightTons.textContent = `${info.freightTons} t`;
      this.clearPerBox.textContent = `${info.perBox} t / box`;
      this.clearPoints.textContent = `+${info.points}`;
      if (info.newUpgradeName) {
        this.clearUpgradeBanner.textContent = `\u2605 VINTAGE YARD UPGRADE UNLOCKED: ${info.newUpgradeName}!`;
        this.clearUpgradeBanner.classList.remove("hidden");
      } else {
        this.clearUpgradeBanner.classList.add("hidden");
      }
      if (lvl.problemType === "total") {
        this.clearEquation.textContent = `Check: ${info.passTons} t + ${info.freightTons} t = ${info.passTons + info.freightTons} t (ratio ${this.state.passBoxes}:${this.state.freightBoxes}).`;
      } else {
        const diff = Math.abs(info.freightTons - info.passTons);
        this.clearEquation.textContent = `Check: |${info.freightTons} t \u2212 ${info.passTons} t| = ${diff} t difference (ratio ${this.state.passBoxes}:${this.state.freightBoxes}).`;
      }
      const isLast = this.state.levelIndex === LEVELS.length - 1;
      this.btnClearNext.textContent = isLast ? "REPLAY FROM STN 01" : "NEXT ROUTE";
      this.clearModal.classList.remove("hidden");
    }
    openRoutesModal() {
      this.routeGrid.innerHTML = "";
      const clearedCount = Object.keys(this.save.medals).length;
      LEVELS.forEach((lvl, idx) => {
        const unlocked = lvl.id <= this.save.unlockedLevelId;
        const medal = this.save.medals[lvl.id] ?? "none";
        const btn = document.createElement("button");
        btn.className = `route-item${idx === this.state.levelIndex && this.state.screen === "playing" ? " active" : ""}`;
        btn.disabled = !unlocked;
        const medalLabel = medal === "none" ? unlocked ? "OPEN" : "LOCKED" : medal.toUpperCase();
        btn.innerHTML = `
        <div class="r-top">
          <span>${lvl.code}</span>
          <span class="medal-pill medal-${medal}">${medalLabel}</span>
        </div>
        <div class="r-title">${lvl.name}</div>
        <div class="r-meta">${lvl.ratioP}:${lvl.ratioF} \xB7 ${lvl.problemType === "total" ? "Total" : "Diff"}${lvl.carCap ? ` \xB7 Cap ${lvl.carCap}t` : ""}</div>
      `;
        btn.addEventListener("click", () => {
          this.audio.playTick();
          if (this.state.screen === "title") {
            this.state.levelIndex = idx;
            this.startGame();
          } else {
            this.loadLevel(idx);
          }
        });
        this.routeGrid.appendChild(btn);
      });
      this.upgradesList.innerHTML = "";
      for (const upg of YARD_UPGRADES) {
        const unlocked = clearedCount >= upg.requiredClears;
        const div = document.createElement("div");
        div.className = `upgrade-chip${unlocked ? " unlocked" : ""}`;
        div.innerHTML = `<b>${unlocked ? "\u2605 " : "\u{1F512} "}${upg.name}</b>${upg.desc}`;
        this.upgradesList.appendChild(div);
      }
      this.routesModal.classList.remove("hidden");
    }
    updateCountersAndScore() {
      this.valPass.textContent = String(this.state.passBoxes);
      this.valFreight.textContent = String(this.state.freightBoxes);
      this.valTon.textContent = `${this.state.perBoxValue} t`;
      this.hudScore.textContent = String(this.state.score);
      this.hudMedals.textContent = `${Object.keys(this.save.medals).length}/${LEVELS.length}`;
    }
    setFeedback(msg, tone) {
      this.feedbackStrip.textContent = msg;
      this.feedbackStrip.classList.remove("error", "success");
      if (tone !== "neutral") {
        this.feedbackStrip.classList.add(tone);
      }
    }
    updateMuteIcon() {
      this.btnMute.textContent = this.audio.isMuted() ? "MUTE" : "SFX";
    }
    syncPlayerMirror() {
      this.state.player = {
        passBoxes: this.state.passBoxes,
        freightBoxes: this.state.freightBoxes,
        perBoxValue: this.state.perBoxValue
      };
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new TelegraphAudio();
    const [save] = await Promise.all([loadProgress(), audio.preload()]);
    const dispatchScene = new DispatchScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0e2034",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [dispatchScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const controller = new TelegraphController(dispatchScene, audio, save);
    bindAutoSave(() => controller.getSaveSnapshot());
    const pollLoop = () => {
      controller.pollGamepad();
      requestAnimationFrame(pollLoop);
    };
    requestAnimationFrame(pollLoop);
    window.game = {
      get state() {
        return controller.state;
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          dispatchScene.stepSim(dt);
        }
      },
      pause() {
        game.scene.pause("DispatchScene");
      },
      resume() {
        game.scene.resume("DispatchScene");
      },
      setBoard(passBoxes, freightBoxes, perBoxValue) {
        controller.setBoard(passBoxes, freightBoxes, perBoxValue);
      },
      stamp() {
        return controller.stamp();
      },
      loadLevel(index) {
        controller.loadLevel(index);
      },
      startGame() {
        controller.startGame();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWloZXVSRC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9EaXNwYXRjaFNjZW5lLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFRlbGVncmFwaEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBEaXNwYXRjaFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRGlzcGF0Y2hTY2VuZSc7XG5pbXBvcnQgeyBiaW5kQXV0b1NhdmUsIGxvYWRQcm9ncmVzcyB9IGZyb20gJy4vc3RvcmFnZSc7XG5pbXBvcnQgeyBUZWxlZ3JhcGhDb250cm9sbGVyIH0gZnJvbSAnLi91aSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgYnVuZGxlZCBvZmZsaW5lIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgZm9udCBsb2FkaW5nIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IFRlbGVncmFwaEF1ZGlvKCk7XG4gIGNvbnN0IFtzYXZlXSA9IGF3YWl0IFByb21pc2UuYWxsKFtsb2FkUHJvZ3Jlc3MoKSwgYXVkaW8ucHJlbG9hZCgpXSk7XG5cbiAgY29uc3QgZGlzcGF0Y2hTY2VuZSA9IG5ldyBEaXNwYXRjaFNjZW5lKCk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMGUyMDM0JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbZGlzcGF0Y2hTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICBjb25zdCBjb250cm9sbGVyID0gbmV3IFRlbGVncmFwaENvbnRyb2xsZXIoZGlzcGF0Y2hTY2VuZSwgYXVkaW8sIHNhdmUpO1xuXG4gIGJpbmRBdXRvU2F2ZSgoKSA9PiBjb250cm9sbGVyLmdldFNhdmVTbmFwc2hvdCgpKTtcblxuICAvLyBQb2xsIGhhcmR3YXJlIGdhbWVwYWQgb24gYW5pbWF0aW9uIGZyYW1lc1xuICBjb25zdCBwb2xsTG9vcCA9ICgpID0+IHtcbiAgICBjb250cm9sbGVyLnBvbGxHYW1lcGFkKCk7XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxMb29wKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxMb29wKTtcblxuICAvLyBSZWdpc3RlciBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGNvbnRyb2xsZXIuc3RhdGU7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBkaXNwYXRjaFNjZW5lLnN0ZXBTaW0oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdEaXNwYXRjaFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnRGlzcGF0Y2hTY2VuZScpO1xuICAgIH0sXG4gICAgc2V0Qm9hcmQocGFzc0JveGVzOiBudW1iZXIsIGZyZWlnaHRCb3hlczogbnVtYmVyLCBwZXJCb3hWYWx1ZTogbnVtYmVyKSB7XG4gICAgICBjb250cm9sbGVyLnNldEJvYXJkKHBhc3NCb3hlcywgZnJlaWdodEJveGVzLCBwZXJCb3hWYWx1ZSk7XG4gICAgfSxcbiAgICBzdGFtcCgpIHtcbiAgICAgIHJldHVybiBjb250cm9sbGVyLnN0YW1wKCk7XG4gICAgfSxcbiAgICBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlcikge1xuICAgICAgY29udHJvbGxlci5sb2FkTGV2ZWwoaW5kZXgpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgY29udHJvbGxlci5zdGFydEdhbWUoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFRlbGVncmFwaEF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3RhcGVfZGlhZ3JhbV90ZWxlZ3JhcGhfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiAzNSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV90ZWxlZ3JhcGgubXAzJyxcbiAgICAgIHNuYXA6ICdhc3NldHMvYXVkaW8vc2Z4X3NuYXAud2F2JyxcbiAgICAgIHJlbW92ZTogJ2Fzc2V0cy9hdWRpby9zZnhfcmVtb3ZlLndhdicsXG4gICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF90aWNrLndhdicsXG4gICAgICBzdGFtcDogJ2Fzc2V0cy9hdWRpby9zZnhfc3RhbXAud2F2JyxcbiAgICAgIGRpc3BhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNwYXRjaC53YXYnLFxuICAgICAga2xheG9uOiAnYXNzZXRzL2F1ZGlvL3NmeF9rbGF4b24ud2F2JyxcbiAgICAgIG1lZGFsOiAnYXNzZXRzL2F1ZGlvL3NmeF9tZWRhbC53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHBsYXlTbmFwKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ3NuYXAnLCB7IHZvbHVtZTogMC43Miwgaml0dGVyOiAwLjA1IH0pO1xuICB9XG5cbiAgcGxheVJlbW92ZSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdyZW1vdmUnLCB7IHZvbHVtZTogMC42NSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcGxheVRpY2soKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgndGljaycsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDMgfSk7XG4gIH1cblxuICBwbGF5U3RhbXAoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IucGxheVNmeCgnc3RhbXAnLCB7IHZvbHVtZTogMC45NSB9KTtcbiAgfVxuXG4gIHBsYXlEaXNwYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KCdkaXNwYXRjaCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICBwbGF5S2xheG9uKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ2tsYXhvbicsIHsgdm9sdW1lOiAwLjgyIH0pO1xuICB9XG5cbiAgcGxheU1lZGFsKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoJ21lZGFsJywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IE1BWF9CT1hFU19QRVJfUk9XIH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgTGV2ZWxEZWYgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVDYWxsYmFja3Mge1xuICBvbkNhbnZhc0FkanVzdFBhc3M6IChkZWx0YTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkNhbnZhc0FkanVzdEZyZWlnaHQ6IChkZWx0YTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblRyYWluRGVwYXJ0ZWQ6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBTdGVhbVB1ZmYge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgSGl0Wm9uZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgYWN0aW9uOiAncGFzc19wbHVzJyB8ICdwYXNzX21pbnVzJyB8ICdmcmVpZ2h0X3BsdXMnIHwgJ2ZyZWlnaHRfbWludXMnO1xufVxuXG4vLyBCb2R5IGhlaWdodHMgZnJvbSBnZW5lcmF0ZWQgc3ByaXRlIG1ldGFkYXRhIGZvciAxOjEgcmFpbC1nYXVnZSBzY2FsZSBtYXRjaGluZ1xuY29uc3QgTE9DT19CT0RZX0ggPSA5MDtcbmNvbnN0IFBBU1NfQk9EWV9IID0gNjA7XG5jb25zdCBGUkVJR0hUX0JPRFlfSCA9IDkyO1xuXG5leHBvcnQgY2xhc3MgRGlzcGF0Y2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgY2FsbGJhY2tzOiBTY2VuZUNhbGxiYWNrcyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGxldmVsOiBMZXZlbERlZiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGlzVGl0bGVNb2RlID0gdHJ1ZTtcblxuICAvLyBCb2FyZCBzdGF0ZSBtaXJyb3JlZCBmcm9tIGNvbnRyb2xsZXJcbiAgcHJpdmF0ZSBwYXNzQm94ZXMgPSAxO1xuICBwcml2YXRlIGZyZWlnaHRCb3hlcyA9IDE7XG4gIHByaXZhdGUgcGVyQm94VmFsdWUgPSA1O1xuICBwcml2YXRlIHN0YW1wZWQgPSBmYWxzZTtcblxuICAvLyBBbmltYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBhbGFybVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzdGFtcEFuaW0gPSAwOyAvLyAwLi4xIHdoZW4gc3RhbXBlZFxuICBwcml2YXRlIHRyYWluT2Zmc2V0WCA9IDA7XG4gIHByaXZhdGUgdHJhaW5EZXBhcnRpbmcgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmFpbkRlcGFydGVkTm90aWZpZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSB0cmFpbldvYmJsZSA9IDA7XG4gIHByaXZhdGUgdGl0bGVUcmFpblggPSAwO1xuICBwcml2YXRlIHN0ZWFtUHVmZnM6IFN0ZWFtUHVmZltdID0gW107XG4gIHByaXZhdGUgc3RlYW1BY2N1bSA9IDA7XG4gIHByaXZhdGUgc25hcFB1bHNlUGFzcyA9IDA7XG4gIHByaXZhdGUgc25hcFB1bHNlRnJlaWdodCA9IDA7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZT86IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBncmlkR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRyYWNrR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGFsYXJtR2Z4PzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGRpYWdyYW1HZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdHJhaW5Db250YWluZXI/OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGtsYXhvbkxlZnQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUga2xheG9uUmlnaHQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3RhbXBDb250YWluZXI/OiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHN0YW1wUGxhdGVHZng/OiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RhbXBMYWJlbD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHN0YW1wU3ViPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gRHluYW1pYyB0ZXh0IHBvb2wgZm9yIGRpYWdyYW0gbGFiZWxzXG4gIHByaXZhdGUgbGFiZWxQYXNzVGl0bGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbEZyZWlnaHRUaXRsZT86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsUGFzc1RvdGFsPzogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxGcmVpZ2h0VG90YWw/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbEJyYWNrZXQ/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbENhcD86IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGJveFRleHRzUGFzczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGJveFRleHRzRnJlaWdodDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGVuZGNhcFRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgaGl0Wm9uZXM6IEhpdFpvbmVbXSA9IFtdO1xuXG4gIC8vIExheW91dCBjYWNoZVxuICBwcml2YXRlIHZpZXdXID0gMTI4MDtcbiAgcHJpdmF0ZSB2aWV3SCA9IDcyMDtcbiAgcHJpdmF0ZSB0cmFja1kgPSAxNzA7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0Rpc3BhdGNoU2NlbmUnKTtcbiAgfVxuXG4gIHNldENhbGxiYWNrcyhjYjogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNiO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JsdWVwcmludF9ib2FyZCcsICdhc3NldHMvYmFja2dyb3VuZHMvYmx1ZXByaW50X2JvYXJkLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbG9jb21vdGl2ZScsICdhc3NldHMvc3ByaXRlcy9sb2NvbW90aXZlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgncGFzc2VuZ2VyX2NhcicsICdhc3NldHMvc3ByaXRlcy9wYXNzZW5nZXJfY2FyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZnJlaWdodF9jYXInLCAnYXNzZXRzL3Nwcml0ZXMvZnJlaWdodF9jYXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdrbGF4b25fYmVhY29uJywgJ2Fzc2V0cy9zcHJpdGVzL2tsYXhvbl9iZWFjb24ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtZWRhbF9iYWRnZScsICdhc3NldHMvc3ByaXRlcy9tZWRhbF9iYWRnZS5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGZsYWdzIGNsZWFubHlcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMuYWxhcm1UaW1lciA9IDA7XG4gICAgdGhpcy5zdGFtcEFuaW0gPSAwO1xuICAgIHRoaXMudHJhaW5PZmZzZXRYID0gMDtcbiAgICB0aGlzLnRyYWluRGVwYXJ0aW5nID0gZmFsc2U7XG4gICAgdGhpcy50cmFpbkRlcGFydGVkTm90aWZpZWQgPSBmYWxzZTtcbiAgICB0aGlzLnRyYWluV29iYmxlID0gMDtcbiAgICB0aGlzLnN0ZWFtUHVmZnMgPSBbXTtcbiAgICB0aGlzLmhpdFpvbmVzID0gW107XG5cbiAgICB0aGlzLnZpZXdXID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBCbHVlcHJpbnQgYmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKHRoaXMudmlld1cgLyAyLCB0aGlzLnZpZXdIIC8gMiwgJ2JsdWVwcmludF9ib2FyZCcpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gU3VidGxlIGdyaWQgJiB0cmFjayBncmFwaGljc1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy50cmFja0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyAzLiBUcmFpbiBjb250YWluZXJcbiAgICB0aGlzLnRyYWluQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDQpO1xuXG4gICAgLy8gNC4gS2xheG9uIGJlYWNvbnMgZmxhbmtpbmcgdGhlIHRyYWNrXG4gICAgdGhpcy5rbGF4b25MZWZ0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2tsYXhvbl9iZWFjb24nKS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmtsYXhvblJpZ2h0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2tsYXhvbl9iZWFjb24nKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIDUuIEFsYXJtIHJlZCBsaWdodCBzd2VlcCBsYXllclxuICAgIHRoaXMuYWxhcm1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDUpO1xuXG4gICAgLy8gNi4gVGFwZSBkaWFncmFtIGdyYXBoaWNzICsgdGV4dHNcbiAgICB0aGlzLmRpYWdyYW1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDcpO1xuXG4gICAgY29uc3QgbW9ub1N0eWxlID0gKHNpemU6IG51bWJlciwgY29sb3I6IHN0cmluZyk6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9PiAoe1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiBgJHtzaXplfXB4YCxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3IsXG4gICAgfSk7XG4gICAgY29uc3QgZGlzcGxheVN0eWxlID0gKHNpemU6IG51bWJlciwgY29sb3I6IHN0cmluZyk6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSA9PiAoe1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiBgJHtzaXplfXB4YCxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3IsXG4gICAgfSk7XG5cbiAgICB0aGlzLmxhYmVsUGFzc1RpdGxlID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnUEFTU0VOR0VSJywgZGlzcGxheVN0eWxlKDE1LCAnI2ZmZDA3YScpKS5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmxhYmVsRnJlaWdodFRpdGxlID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnRlJFSUdIVCcsIGRpc3BsYXlTdHlsZSgxNSwgJyM5NWQyZTgnKSkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5sYWJlbFBhc3NUb3RhbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIG1vbm9TdHlsZSgxNCwgJyNmZmQwN2EnKSkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5sYWJlbEZyZWlnaHRUb3RhbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIG1vbm9TdHlsZSgxNCwgJyM5NWQyZTgnKSkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5sYWJlbEJyYWNrZXQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICcnLCBtb25vU3R5bGUoMTMsICcjZjRlYmQ0JykpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5sYWJlbENhcCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIG1vbm9TdHlsZSgxMiwgJyNmZmQwN2EnKSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KTtcblxuICAgIHRoaXMuYm94VGV4dHNQYXNzID0gW107XG4gICAgdGhpcy5ib3hUZXh0c0ZyZWlnaHQgPSBbXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IE1BWF9CT1hFU19QRVJfUk9XOyBpKyspIHtcbiAgICAgIHRoaXMuYm94VGV4dHNQYXNzLnB1c2goXG4gICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIG1vbm9TdHlsZSgxNiwgJyMxMDFkMmMnKSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KVxuICAgICAgKTtcbiAgICAgIHRoaXMuYm94VGV4dHNGcmVpZ2h0LnB1c2goXG4gICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgJycsIG1vbm9TdHlsZSgxNiwgJyNmNGViZDQnKSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KVxuICAgICAgKTtcbiAgICB9XG5cbiAgICB0aGlzLmVuZGNhcFRleHRzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIGNvbnN0IHN5bSA9IGkgJSAyID09PSAwID8gJ1x1MjIxMicgOiAnKyc7XG4gICAgICB0aGlzLmVuZGNhcFRleHRzLnB1c2goXG4gICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgc3ltLCBkaXNwbGF5U3R5bGUoMTgsICcjZjRlYmQ0JykpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOSlcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNy4gUGFydGljbGVzIC8gRlggbGF5ZXJcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMCk7XG5cbiAgICAvLyA4LiBIZWF2eSBtZWNoYW5pY2FsIFwiRElTUEFUQ0hFRFwiIHN0YW1wIGdyYXBoaWNcbiAgICB0aGlzLnN0YW1wQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHRoaXMudmlld1cgLyAyLCB0aGlzLnZpZXdIIC8gMikuc2V0RGVwdGgoMTIpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc3RhbXBQbGF0ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5zdGFtcExhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC04LCAnRElTUEFUQ0hFRCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICczNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzRjZDQ4YicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5zdGFtcFN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAyMCwgJ1dFSUdIVCBCQUxBTkNFRCBcdTAwQjcgQ0xFQVIgVE8gUk9MTCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2Q2ZmZlYScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5hZGQoW3RoaXMuc3RhbXBQbGF0ZUdmeCwgdGhpcy5zdGFtcExhYmVsLCB0aGlzLnN0YW1wU3ViXSk7XG4gICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRBbmdsZSgtNyk7XG5cbiAgICAvLyBQb2ludGVyIGludGVyYWN0aW9uIGRpcmVjdGx5IG9uIGNhbnZhcyB0YXBlIGRpYWdyYW0gZW5kY2Fwc1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc1RpdGxlTW9kZSB8fCB0aGlzLnN0YW1wZWQpIHJldHVybjtcbiAgICAgIGZvciAoY29uc3QgaHogb2YgdGhpcy5oaXRab25lcykge1xuICAgICAgICBpZiAoXG4gICAgICAgICAgcG9pbnRlci54ID49IGh6LnggJiZcbiAgICAgICAgICBwb2ludGVyLnggPD0gaHoueCArIGh6LncgJiZcbiAgICAgICAgICBwb2ludGVyLnkgPj0gaHoueSAmJlxuICAgICAgICAgIHBvaW50ZXIueSA8PSBoei55ICsgaHouaFxuICAgICAgICApIHtcbiAgICAgICAgICBpZiAoaHouYWN0aW9uID09PSAncGFzc19wbHVzJykgdGhpcy5jYWxsYmFja3M/Lm9uQ2FudmFzQWRqdXN0UGFzcygxKTtcbiAgICAgICAgICBlbHNlIGlmIChoei5hY3Rpb24gPT09ICdwYXNzX21pbnVzJykgdGhpcy5jYWxsYmFja3M/Lm9uQ2FudmFzQWRqdXN0UGFzcygtMSk7XG4gICAgICAgICAgZWxzZSBpZiAoaHouYWN0aW9uID09PSAnZnJlaWdodF9wbHVzJykgdGhpcy5jYWxsYmFja3M/Lm9uQ2FudmFzQWRqdXN0RnJlaWdodCgxKTtcbiAgICAgICAgICBlbHNlIGlmIChoei5hY3Rpb24gPT09ICdmcmVpZ2h0X21pbnVzJykgdGhpcy5jYWxsYmFja3M/Lm9uQ2FudmFzQWRqdXN0RnJlaWdodCgtMSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplLCB0aGlzKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVidWlsZFRyYWluU3ByaXRlcygpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICB9XG5cbiAgcHJpdmF0ZSBvblJlc2l6ZShnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSk6IHZvaWQge1xuICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICB9XG5cbiAgc2V0VGl0bGVNb2RlKGFjdGl2ZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNUaXRsZU1vZGUgPSBhY3RpdmU7XG4gICAgdGhpcy50aXRsZVRyYWluWCA9IC0xNjA7XG4gICAgaWYgKGFjdGl2ZSkge1xuICAgICAgdGhpcy5wYXNzQm94ZXMgPSAyO1xuICAgICAgdGhpcy5mcmVpZ2h0Qm94ZXMgPSAzO1xuICAgICAgdGhpcy5wZXJCb3hWYWx1ZSA9IDg7XG4gICAgICB0aGlzLnN0YW1wZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMudHJhaW5EZXBhcnRpbmcgPSBmYWxzZTtcbiAgICAgIHRoaXMuYWxhcm1UaW1lciA9IDA7XG4gICAgfVxuICAgIHRoaXMucmVidWlsZFRyYWluU3ByaXRlcygpO1xuICAgIHRoaXMubGF5b3V0KHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICB9XG5cbiAgc3luY0JvYXJkKFxuICAgIGxldmVsOiBMZXZlbERlZixcbiAgICBwYXNzQm94ZXM6IG51bWJlcixcbiAgICBmcmVpZ2h0Qm94ZXM6IG51bWJlcixcbiAgICBwZXJCb3hWYWx1ZTogbnVtYmVyLFxuICAgIHN0YW1wZWQ6IGJvb2xlYW4sXG4gICAgY2hhbmdlZFJvdz86ICdwYXNzJyB8ICdmcmVpZ2h0J1xuICApOiB2b2lkIHtcbiAgICBjb25zdCBjYXJzQ2hhbmdlZCA9XG4gICAgICB0aGlzLnBhc3NCb3hlcyAhPT0gcGFzc0JveGVzIHx8IHRoaXMuZnJlaWdodEJveGVzICE9PSBmcmVpZ2h0Qm94ZXMgfHwgdGhpcy5sZXZlbD8uaWQgIT09IGxldmVsLmlkO1xuICAgIHRoaXMubGV2ZWwgPSBsZXZlbDtcbiAgICB0aGlzLnBhc3NCb3hlcyA9IHBhc3NCb3hlcztcbiAgICB0aGlzLmZyZWlnaHRCb3hlcyA9IGZyZWlnaHRCb3hlcztcbiAgICB0aGlzLnBlckJveFZhbHVlID0gcGVyQm94VmFsdWU7XG4gICAgdGhpcy5zdGFtcGVkID0gc3RhbXBlZDtcblxuICAgIGlmIChjaGFuZ2VkUm93ID09PSAncGFzcycpIHRoaXMuc25hcFB1bHNlUGFzcyA9IDE7XG4gICAgaWYgKGNoYW5nZWRSb3cgPT09ICdmcmVpZ2h0JykgdGhpcy5zbmFwUHVsc2VGcmVpZ2h0ID0gMTtcblxuICAgIGlmICghc3RhbXBlZCkge1xuICAgICAgdGhpcy50cmFpbkRlcGFydGluZyA9IGZhbHNlO1xuICAgICAgdGhpcy50cmFpbkRlcGFydGVkTm90aWZpZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMudHJhaW5PZmZzZXRYID0gMDtcbiAgICAgIHRoaXMuc3RhbXBBbmltID0gMDtcbiAgICAgIHRoaXMuc3RhbXBDb250YWluZXI/LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIGlmIChjYXJzQ2hhbmdlZCkge1xuICAgICAgdGhpcy5yZWJ1aWxkVHJhaW5TcHJpdGVzKCk7XG4gICAgfVxuICAgIHRoaXMuZHJhd0RpYWdyYW0oKTtcbiAgfVxuXG4gIHRyaWdnZXJBbGFybSgpOiB2b2lkIHtcbiAgICB0aGlzLmFsYXJtVGltZXIgPSAyLjA7XG4gICAgdGhpcy50cmFpbldvYmJsZSA9IDEuMDtcbiAgICB0aGlzLmNhbWVyYXMubWFpbj8uc2hha2UoMTYwLCAwLjAwNik7XG4gICAgLy8gQnVyc3QgY3JpbXNvbiB3YXJuaW5nIHNwYXJrcyBmcm9tIHRyYWluXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSA0MCArIE1hdGgucmFuZG9tKCkgKiAxMTA7XG4gICAgICB0aGlzLnN0ZWFtUHVmZnMucHVzaCh7XG4gICAgICAgIHg6IHRoaXMudmlld1cgKiAwLjUgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxODAsXG4gICAgICAgIHk6IHRoaXMudHJhY2tZICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmcpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYW5nKSAqIHNwZCxcbiAgICAgICAgcmFkaXVzOiAzICsgTWF0aC5yYW5kb20oKSAqIDQsXG4gICAgICAgIGFscGhhOiAwLjk1LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgIGNvbG9yOiAweGZmNTI1MixcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHRyaWdnZXJEaXNwYXRjaFN1Y2Nlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFtcGVkID0gdHJ1ZTtcbiAgICB0aGlzLmFsYXJtVGltZXIgPSAwO1xuICAgIHRoaXMuc3RhbXBBbmltID0gMC4wMTtcbiAgICB0aGlzLnRyYWluRGVwYXJ0aW5nID0gdHJ1ZTtcbiAgICB0aGlzLnRyYWluRGVwYXJ0ZWROb3RpZmllZCA9IGZhbHNlO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluPy5zaGFrZSgyMjAsIDAuMDA5KTtcblxuICAgIGlmICh0aGlzLnN0YW1wQ29udGFpbmVyICYmIHRoaXMuc3RhbXBQbGF0ZUdmeCkge1xuICAgICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRTY2FsZSgyLjEpO1xuICAgICAgdGhpcy5zdGFtcENvbnRhaW5lci5zZXRBbHBoYSgwLjk1KTtcbiAgICAgIHRoaXMuc3RhbXBQbGF0ZUdmeC5jbGVhcigpO1xuICAgICAgdGhpcy5zdGFtcFBsYXRlR2Z4LmZpbGxTdHlsZSgweDBiMmExZCwgMC45Mik7XG4gICAgICB0aGlzLnN0YW1wUGxhdGVHZnguZmlsbFJvdW5kZWRSZWN0KC0xNDYsIC00MiwgMjkyLCA4NCwgOCk7XG4gICAgICB0aGlzLnN0YW1wUGxhdGVHZngubGluZVN0eWxlKDQsIDB4NGNkNDhiLCAxKTtcbiAgICAgIHRoaXMuc3RhbXBQbGF0ZUdmeC5zdHJva2VSb3VuZGVkUmVjdCgtMTQ2LCAtNDIsIDI5MiwgODQsIDgpO1xuICAgICAgdGhpcy5zdGFtcFBsYXRlR2Z4LmxpbmVTdHlsZSgxLjUsIDB4ZDZmZmVhLCAwLjU1KTtcbiAgICAgIHRoaXMuc3RhbXBQbGF0ZUdmeC5zdHJva2VSb3VuZGVkUmVjdCgtMTM4LCAtMzQsIDI3NiwgNjgsIDUpO1xuICAgIH1cblxuICAgIC8vIEJ1cnN0IGJyYXNzIGNlbGVicmF0aW9uIHNwYXJrc1xuICAgIGNvbnN0IGN4ID0gdGhpcy52aWV3VyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHRoaXMudmlld0ggKiAwLjUyO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKGkgLyAyNCkgKiBNYXRoLlBJICogMiArIE1hdGgucmFuZG9tKCkgKiAwLjI7XG4gICAgICBjb25zdCBzcGQgPSA3MCArIE1hdGgucmFuZG9tKCkgKiAxNjA7XG4gICAgICB0aGlzLnN0ZWFtUHVmZnMucHVzaCh7XG4gICAgICAgIHg6IGN4LFxuICAgICAgICB5OiBjeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICByYWRpdXM6IDMgKyBNYXRoLnJhbmRvbSgpICogNCxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgY29sb3I6IGkgJSAyID09PSAwID8gMHhmZmQwN2EgOiAweDRjZDQ4YixcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuZHJhd0RpYWdyYW0oKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFRyYWluU3ByaXRlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudHJhaW5Db250YWluZXIpIHJldHVybjtcbiAgICB0aGlzLnRyYWluQ29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdIIDwgNDgwIHx8IHRoaXMudmlld1cgPCA4NjA7XG4gICAgY29uc3QgdGFyZ2V0R2F1Z2VIID0gY29tcGFjdCA/IDIyIDogMzQ7XG5cbiAgICBjb25zdCBsb2NvU2NhbGUgPSB0YXJnZXRHYXVnZUggLyBMT0NPX0JPRFlfSDtcbiAgICBjb25zdCBwYXNzU2NhbGUgPSB0YXJnZXRHYXVnZUggLyBQQVNTX0JPRFlfSDtcbiAgICBjb25zdCBmcmVpZ2h0U2NhbGUgPSB0YXJnZXRHYXVnZUggLyBGUkVJR0hUX0JPRFlfSDtcblxuICAgIC8vIEVmZmVjdGl2ZSB2aXN1YWwgbGVuZ3RocyAodGlnaHQgYm9keSB3aWR0aHMgKiBzY2FsZSArIHRpbnkgY291cGxlciBnYXApXG4gICAgY29uc3QgbG9jb0xlbiA9IDM3MCAqIGxvY29TY2FsZTtcbiAgICBjb25zdCBwYXNzTGVuID0gMjk2ICogcGFzc1NjYWxlO1xuICAgIGNvbnN0IGZyZWlnaHRMZW4gPSAyOTIgKiBmcmVpZ2h0U2NhbGU7XG4gICAgY29uc3QgZ2FwID0gY29tcGFjdCA/IDIgOiA0O1xuXG4gICAgLy8gQXNzZW1ibGUgbGVmdC10by1yaWdodDogRnJlaWdodCBjYXJzIC0+IFBhc3NlbmdlciBjYXJzIC0+IExvY29tb3RpdmUgKGZyb250LCBmYWNpbmcgcmlnaHQpXG4gICAgY29uc3QgdG90YWxDYXJzID0gdGhpcy5mcmVpZ2h0Qm94ZXMgKyB0aGlzLnBhc3NCb3hlcztcbiAgICBjb25zdCBtYXhEaXNwbGF5Q2FycyA9IE1hdGgubWluKHRvdGFsQ2FycywgMTQpO1xuICAgIGNvbnN0IHRvdGFsVyA9XG4gICAgICBsb2NvTGVuICtcbiAgICAgIHRoaXMucGFzc0JveGVzICogKHBhc3NMZW4gKyBnYXApICtcbiAgICAgIHRoaXMuZnJlaWdodEJveGVzICogKGZyZWlnaHRMZW4gKyBnYXApO1xuXG4gICAgLy8gU2hyaW5rIHNsaWdodGx5IGlmIHZlcnkgbG9uZyB0cmFpbiBvbiBuYXJyb3cgc2NyZWVuXG4gICAgY29uc3QgbWF4QXZhaWxXID0gdGhpcy52aWV3VyAqIDAuNzg7XG4gICAgY29uc3QgZml0U2NhbGUgPSB0b3RhbFcgPiBtYXhBdmFpbFcgPyBtYXhBdmFpbFcgLyB0b3RhbFcgOiAxO1xuXG4gICAgbGV0IGN1cnNvclggPSAtKHRvdGFsVyAqIGZpdFNjYWxlKSAvIDI7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMuZnJlaWdodEJveGVzICYmIGkgPCBtYXhEaXNwbGF5Q2FyczsgaSsrKSB7XG4gICAgICBjb25zdCB3ID0gZnJlaWdodExlbiAqIGZpdFNjYWxlO1xuICAgICAgY29uc3QgY2FyID0gdGhpcy5hZGQuaW1hZ2UoY3Vyc29yWCArIHcgLyAyLCAwLCAnZnJlaWdodF9jYXInKTtcbiAgICAgIGNhci5zZXRTY2FsZShmcmVpZ2h0U2NhbGUgKiBmaXRTY2FsZSk7XG4gICAgICB0aGlzLnRyYWluQ29udGFpbmVyLmFkZChjYXIpO1xuICAgICAgY3Vyc29yWCArPSB3ICsgZ2FwICogZml0U2NhbGU7XG4gICAgfVxuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBhc3NCb3hlczsgaSsrKSB7XG4gICAgICBjb25zdCB3ID0gcGFzc0xlbiAqIGZpdFNjYWxlO1xuICAgICAgY29uc3QgY2FyID0gdGhpcy5hZGQuaW1hZ2UoY3Vyc29yWCArIHcgLyAyLCAwLCAncGFzc2VuZ2VyX2NhcicpO1xuICAgICAgY2FyLnNldFNjYWxlKHBhc3NTY2FsZSAqIGZpdFNjYWxlKTtcbiAgICAgIHRoaXMudHJhaW5Db250YWluZXIuYWRkKGNhcik7XG4gICAgICBjdXJzb3JYICs9IHcgKyBnYXAgKiBmaXRTY2FsZTtcbiAgICB9XG5cbiAgICBjb25zdCBsb2NvVyA9IGxvY29MZW4gKiBmaXRTY2FsZTtcbiAgICBjb25zdCBsb2NvID0gdGhpcy5hZGQuaW1hZ2UoY3Vyc29yWCArIGxvY29XIC8gMiwgMCwgJ2xvY29tb3RpdmUnKTtcbiAgICBsb2NvLnNldFNjYWxlKGxvY29TY2FsZSAqIGZpdFNjYWxlKTtcbiAgICB0aGlzLnRyYWluQ29udGFpbmVyLmFkZChsb2NvKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgdyk7XG4gICAgdGhpcy52aWV3SCA9IE1hdGgubWF4KDI0MCwgaCk7XG5cbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odGhpcy52aWV3VyAvIDIsIHRoaXMudmlld0ggLyAyKTtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodGhpcy52aWV3VyAvIDIwNDgsIHRoaXMudmlld0ggLyAxMDI0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0ODAgfHwgdGhpcy52aWV3VyA8IDg2MDtcbiAgICBjb25zdCB0b3BTYWZlID0gY29tcGFjdCA/IDc0IDogMTA4O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBjb21wYWN0ID8gOTIgOiAxMjQ7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDEyMCwgdGhpcy52aWV3SCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIHRoaXMudHJhY2tZID0gdG9wU2FmZSArIHVzYWJsZUggKiAwLjI7XG5cbiAgICBpZiAodGhpcy5rbGF4b25MZWZ0ICYmIHRoaXMua2xheG9uUmlnaHQpIHtcbiAgICAgIGNvbnN0IGtzID0gY29tcGFjdCA/IDAuMTMgOiAwLjE5O1xuICAgICAgY29uc3QgbWFyZ2luWCA9IGNvbXBhY3QgPyAzMCA6IDU0O1xuICAgICAgdGhpcy5rbGF4b25MZWZ0LnNldFBvc2l0aW9uKG1hcmdpblgsIHRoaXMudHJhY2tZKS5zZXRTY2FsZShrcyk7XG4gICAgICB0aGlzLmtsYXhvblJpZ2h0LnNldFBvc2l0aW9uKHRoaXMudmlld1cgLSBtYXJnaW5YLCB0aGlzLnRyYWNrWSkuc2V0U2NhbGUoa3MpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YW1wQ29udGFpbmVyKSB7XG4gICAgICB0aGlzLnN0YW1wQ29udGFpbmVyLnNldFBvc2l0aW9uKHRoaXMudmlld1cgLyAyLCB0b3BTYWZlICsgdXNhYmxlSCAqIDAuNjIpO1xuICAgIH1cblxuICAgIHRoaXMucmVidWlsZFRyYWluU3ByaXRlcygpO1xuICAgIHRoaXMuZHJhd0dyaWRBbmRUcmFjaygpO1xuICAgIHRoaXMuZHJhd0RpYWdyYW0oKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dyaWRBbmRUcmFjaygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZ3JpZEdmeCB8fCAhdGhpcy50cmFja0dmeCkgcmV0dXJuO1xuICAgIGNvbnN0IHcgPSB0aGlzLnZpZXdXO1xuICAgIGNvbnN0IGggPSB0aGlzLnZpZXdIO1xuICAgIGNvbnN0IGNvbXBhY3QgPSBoIDwgNDgwIHx8IHcgPCA4NjA7XG5cbiAgICB0aGlzLmdyaWRHZnguY2xlYXIoKTtcbiAgICAvLyBTdWJ0bGUgc2Vjb25kYXJ5IGRyYWZ0aW5nIGdyaWQgbGluZXNcbiAgICBjb25zdCBzdGVwID0gY29tcGFjdCA/IDMyIDogNDQ7XG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgxLCAweDZlYTljZiwgMC4wOCk7XG4gICAgZm9yIChsZXQgeCA9IHN0ZXA7IHggPCB3OyB4ICs9IHN0ZXApIHtcbiAgICAgIHRoaXMuZ3JpZEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5tb3ZlVG8oeCwgMCk7XG4gICAgICB0aGlzLmdyaWRHZngubGluZVRvKHgsIGgpO1xuICAgICAgdGhpcy5ncmlkR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IHN0ZXA7IHkgPCBoOyB5ICs9IHN0ZXApIHtcbiAgICAgIHRoaXMuZ3JpZEdmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5tb3ZlVG8oMCwgeSk7XG4gICAgICB0aGlzLmdyaWRHZngubGluZVRvKHcsIHkpO1xuICAgICAgdGhpcy5ncmlkR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBUcmFjayBiZWQgYWNyb3NzIHVwcGVyIGRpc3BhdGNoIHlhcmRcbiAgICB0aGlzLnRyYWNrR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgdHkgPSB0aGlzLnRyYWNrWTtcbiAgICBjb25zdCByYWlsSGFsZiA9IGNvbXBhY3QgPyA5IDogMTQ7XG4gICAgY29uc3QgYmVkSGFsZiA9IGNvbXBhY3QgPyAxOCA6IDI2O1xuXG4gICAgLy8gR3JhdmVsIGJhbGxhc3Qgc3RyaXBcbiAgICB0aGlzLnRyYWNrR2Z4LmZpbGxTdHlsZSgweDA5MTYyNiwgMC43Mik7XG4gICAgdGhpcy50cmFja0dmeC5maWxsUmVjdCgwLCB0eSAtIGJlZEhhbGYsIHcsIGJlZEhhbGYgKiAyKTtcbiAgICB0aGlzLnRyYWNrR2Z4LmxpbmVTdHlsZSgxLCAweGM5OTY0NiwgMC4zNSk7XG4gICAgdGhpcy50cmFja0dmeC5saW5lQmV0d2VlbigwLCB0eSAtIGJlZEhhbGYsIHcsIHR5IC0gYmVkSGFsZik7XG4gICAgdGhpcy50cmFja0dmeC5saW5lQmV0d2VlbigwLCB0eSArIGJlZEhhbGYsIHcsIHR5ICsgYmVkSGFsZik7XG5cbiAgICAvLyBUaW1iZXIgdGllc1xuICAgIGNvbnN0IHRpZVN0ZXAgPSBjb21wYWN0ID8gMTQgOiAxODtcbiAgICB0aGlzLnRyYWNrR2Z4LmZpbGxTdHlsZSgweDNhNGQ2MywgMC43NSk7XG4gICAgZm9yIChsZXQgeCA9IDY7IHggPCB3OyB4ICs9IHRpZVN0ZXApIHtcbiAgICAgIHRoaXMudHJhY2tHZnguZmlsbFJlY3QoeCwgdHkgLSByYWlsSGFsZiAtIDQsIDQsIChyYWlsSGFsZiArIDQpICogMik7XG4gICAgfVxuXG4gICAgLy8gVHdpbiBzdGVlbCByYWlsc1xuICAgIHRoaXMudHJhY2tHZngubGluZVN0eWxlKDIuNSwgMHhhOGNiZTAsIDAuODUpO1xuICAgIHRoaXMudHJhY2tHZngubGluZUJldHdlZW4oMCwgdHkgLSByYWlsSGFsZiwgdywgdHkgLSByYWlsSGFsZik7XG4gICAgdGhpcy50cmFja0dmeC5saW5lQmV0d2VlbigwLCB0eSArIHJhaWxIYWxmLCB3LCB0eSArIHJhaWxIYWxmKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RpYWdyYW0oKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRpYWdyYW1HZngpIHJldHVybjtcbiAgICB0aGlzLmRpYWdyYW1HZnguY2xlYXIoKTtcbiAgICB0aGlzLmhpdFpvbmVzID0gW107XG5cbiAgICBjb25zdCB3ID0gdGhpcy52aWV3VztcbiAgICBjb25zdCBoID0gdGhpcy52aWV3SDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDQ4MCB8fCB3IDwgODYwO1xuXG4gICAgLy8gSGlkZSBkaWFncmFtIHRleHRzIGluIHRpdGxlIG1vZGUgc28gdGhlIHRpdGxlIGNhcmQgc3RheXMgY2xlYW5cbiAgICBjb25zdCBzaG93RGlhZyA9ICF0aGlzLmlzVGl0bGVNb2RlO1xuICAgIHRoaXMubGFiZWxQYXNzVGl0bGU/LnNldFZpc2libGUoc2hvd0RpYWcpO1xuICAgIHRoaXMubGFiZWxGcmVpZ2h0VGl0bGU/LnNldFZpc2libGUoc2hvd0RpYWcpO1xuICAgIHRoaXMubGFiZWxQYXNzVG90YWw/LnNldFZpc2libGUoc2hvd0RpYWcpO1xuICAgIHRoaXMubGFiZWxGcmVpZ2h0VG90YWw/LnNldFZpc2libGUoc2hvd0RpYWcpO1xuICAgIHRoaXMubGFiZWxCcmFja2V0Py5zZXRWaXNpYmxlKHNob3dEaWFnKTtcbiAgICB0aGlzLmxhYmVsQ2FwPy5zZXRWaXNpYmxlKHNob3dEaWFnICYmIEJvb2xlYW4odGhpcy5sZXZlbD8uY2FyQ2FwKSk7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMuYm94VGV4dHNQYXNzKSB0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLmJveFRleHRzRnJlaWdodCkgdC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5lbmRjYXBUZXh0cykgdC5zZXRWaXNpYmxlKHNob3dEaWFnICYmICF0aGlzLnN0YW1wZWQpO1xuXG4gICAgaWYgKCFzaG93RGlhZykgcmV0dXJuO1xuXG4gICAgY29uc3QgdG9wU2FmZSA9IGNvbXBhY3QgPyA2NiA6IDEwODtcbiAgICBjb25zdCBib3R0b21TYWZlID0gY29tcGFjdCA/IDc2IDogMTI0O1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxMTAsIGggLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG5cbiAgICAvLyBCbHVlcHJpbnQgZHJhZnRpbmcgZnJhbWUgYXJvdW5kIHRoZSB0YXBlIGRpYWdyYW0gd29yayBhcmVhXG4gICAgY29uc3QgYm9hcmRQYWRYID0gY29tcGFjdCA/IDE0IDogNDg7XG4gICAgY29uc3QgYm9hcmRYID0gYm9hcmRQYWRYO1xuICAgIGNvbnN0IGJvYXJkVyA9IHcgLSBib2FyZFBhZFggKiAyO1xuICAgIGNvbnN0IGJvYXJkWSA9IHRvcFNhZmUgKyB1c2FibGVIICogMC4zNDtcbiAgICBjb25zdCBib2FyZEggPSB1c2FibGVIICogMC42MjtcblxuICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsU3R5bGUoMHgwYjFiMmQsIDAuNzgpO1xuICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsUm91bmRlZFJlY3QoYm9hcmRYLCBib2FyZFksIGJvYXJkVywgYm9hcmRILCAxMCk7XG4gICAgdGhpcy5kaWFncmFtR2Z4LmxpbmVTdHlsZSgxLjUsIDB4Yzk5NjQ2LCAwLjU1KTtcbiAgICB0aGlzLmRpYWdyYW1HZnguc3Ryb2tlUm91bmRlZFJlY3QoYm9hcmRYLCBib2FyZFksIGJvYXJkVywgYm9hcmRILCAxMCk7XG5cbiAgICAvLyBDb21wdXRlIGFsaWduZWQgdGFwZSBiYXIgZ2VvbWV0cnlcbiAgICBjb25zdCBsYWJlbENvbFcgPSBjb21wYWN0ID8gODYgOiAxMjY7XG4gICAgY29uc3QgcmlnaHRSZXNlcnZlVyA9IGNvbXBhY3QgPyAxMzAgOiAxODU7XG4gICAgY29uc3QgYmFyU3RhcnRYID0gYm9hcmRYICsgbGFiZWxDb2xXO1xuICAgIGNvbnN0IGF2YWlsQmFyVyA9IE1hdGgubWF4KDE0MCwgYm9hcmRXIC0gbGFiZWxDb2xXIC0gcmlnaHRSZXNlcnZlVyk7XG5cbiAgICBjb25zdCBtYXhDb2xzID0gTWF0aC5tYXgoTUFYX0JPWEVTX1BFUl9ST1csIHRoaXMucGFzc0JveGVzLCB0aGlzLmZyZWlnaHRCb3hlcyk7XG4gICAgY29uc3QgYm94R2FwID0gY29tcGFjdCA/IDQgOiA2O1xuICAgIGNvbnN0IGJveFcgPSBNYXRoLm1pbihjb21wYWN0ID8gNTggOiA4OCwgTWF0aC5mbG9vcigoYXZhaWxCYXJXIC0gYm94R2FwICogKG1heENvbHMgLSAxKSkgLyBtYXhDb2xzKSk7XG4gICAgY29uc3Qgcm93SCA9IE1hdGgubWluKGNvbXBhY3QgPyAzMCA6IDU0LCBNYXRoLmZsb29yKGJvYXJkSCAqIDAuMjcpKTtcbiAgICBjb25zdCByb3dHYXAgPSBjb21wYWN0ID8gOCA6IDE2O1xuXG4gICAgY29uc3Qgcm93MVkgPSBib2FyZFkgKyAoYm9hcmRIIC0gKHJvd0ggKiAyICsgcm93R2FwICsgKGNvbXBhY3QgPyAyMiA6IDMwKSkpIC8gMiArIDI7XG4gICAgY29uc3Qgcm93MlkgPSByb3cxWSArIHJvd0ggKyByb3dHYXA7XG5cbiAgICBjb25zdCBvdmVyQ2FwID0gQm9vbGVhbih0aGlzLmxldmVsPy5jYXJDYXAgJiYgdGhpcy5wZXJCb3hWYWx1ZSA+IHRoaXMubGV2ZWwuY2FyQ2FwKTtcbiAgICBjb25zdCBjZWxsTGFiZWwgPSBgJHt0aGlzLnBlckJveFZhbHVlfXRgO1xuXG4gICAgLy8gUm93IDE6IFBBU1NFTkdFUiAoV2FybSBBbWJlcilcbiAgICB0aGlzLmxhYmVsUGFzc1RpdGxlPy5zZXRGb250U2l6ZShjb21wYWN0ID8gMTIgOiAxNSkuc2V0UG9zaXRpb24oYm9hcmRYICsgMTIsIHJvdzFZICsgcm93SCAvIDIgLSAoY29tcGFjdCA/IDEzIDogMTYpKTtcbiAgICB0aGlzLmxhYmVsUGFzc1RvdGFsXG4gICAgICA/LnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMSA6IDEzKVxuICAgICAgLnNldFBvc2l0aW9uKGJvYXJkWCArIDEyLCByb3cxWSArIHJvd0ggLyAyICsgMilcbiAgICAgIC5zZXRUZXh0KHRoaXMuc3RhbXBlZCA/IGAke3RoaXMucGFzc0JveGVzICogdGhpcy5wZXJCb3hWYWx1ZX0gdG9uc2AgOiBgJHt0aGlzLnBhc3NCb3hlc30gYm94JHt0aGlzLnBhc3NCb3hlcyA+IDEgPyAnZXMnIDogJyd9YCk7XG5cbiAgICAvLyBSb3cgMjogRlJFSUdIVCAoU2xhdGUtVGVhbClcbiAgICB0aGlzLmxhYmVsRnJlaWdodFRpdGxlPy5zZXRGb250U2l6ZShjb21wYWN0ID8gMTIgOiAxNSkuc2V0UG9zaXRpb24oYm9hcmRYICsgMTIsIHJvdzJZICsgcm93SCAvIDIgLSAoY29tcGFjdCA/IDEzIDogMTYpKTtcbiAgICB0aGlzLmxhYmVsRnJlaWdodFRvdGFsXG4gICAgICA/LnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMSA6IDEzKVxuICAgICAgLnNldFBvc2l0aW9uKGJvYXJkWCArIDEyLCByb3cyWSArIHJvd0ggLyAyICsgMilcbiAgICAgIC5zZXRUZXh0KHRoaXMuc3RhbXBlZCA/IGAke3RoaXMuZnJlaWdodEJveGVzICogdGhpcy5wZXJCb3hWYWx1ZX0gdG9uc2AgOiBgJHt0aGlzLmZyZWlnaHRCb3hlc30gYm94JHt0aGlzLmZyZWlnaHRCb3hlcyA+IDEgPyAnZXMnIDogJyd9YCk7XG5cbiAgICAvLyBEcmF3IGZhaW50IGNvbHVtbiBhbGlnbm1lbnQgZ3VpZGVsaW5lcyBhY3Jvc3MgYm90aCByb3dzXG4gICAgY29uc3QgbWF4QWN0aXZlID0gTWF0aC5tYXgodGhpcy5wYXNzQm94ZXMsIHRoaXMuZnJlaWdodEJveGVzKTtcbiAgICB0aGlzLmRpYWdyYW1HZngubGluZVN0eWxlKDEsIDB4OGNjM2U2LCAwLjE2KTtcbiAgICBmb3IgKGxldCBjID0gMDsgYyA8PSBtYXhBY3RpdmU7IGMrKykge1xuICAgICAgY29uc3QgZ3ggPSBiYXJTdGFydFggKyBjICogKGJveFcgKyBib3hHYXApIC0gYm94R2FwIC8gMjtcbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5saW5lQmV0d2VlbihneCwgcm93MVkgLSA2LCBneCwgcm93MlkgKyByb3dIICsgNik7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBQYXNzZW5nZXIgc2VnbWVudHNcbiAgICBjb25zdCBwYXNzR3JvdyA9IHRoaXMuc25hcFB1bHNlUGFzcyAqIDM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnBhc3NCb3hlczsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gYmFyU3RhcnRYICsgaSAqIChib3hXICsgYm94R2FwKTtcbiAgICAgIGNvbnN0IGlzTGFzdCA9IGkgPT09IHRoaXMucGFzc0JveGVzIC0gMTtcbiAgICAgIGNvbnN0IGV4cGFuZCA9IGlzTGFzdCA/IHBhc3NHcm93IDogMDtcblxuICAgICAgLy8gR2xvdyBiYWNraW5nXG4gICAgICB0aGlzLmRpYWdyYW1HZnguZmlsbFN0eWxlKG92ZXJDYXAgPyAweGU4NDg0OCA6IDB4ZjJhODNiLCB0aGlzLnN0YW1wZWQgPyAwLjM1IDogMC4xOCk7XG4gICAgICB0aGlzLmRpYWdyYW1HZnguZmlsbFJvdW5kZWRSZWN0KHggLSAyIC0gZXhwYW5kLCByb3cxWSAtIDIgLSBleHBhbmQsIGJveFcgKyA0ICsgZXhwYW5kICogMiwgcm93SCArIDQgKyBleHBhbmQgKiAyLCA2KTtcblxuICAgICAgLy8gU2VnbWVudCBmaWxsXG4gICAgICB0aGlzLmRpYWdyYW1HZnguZmlsbFN0eWxlKG92ZXJDYXAgPyAweGM5M2IzYiA6IDB4ZjJhODNiLCB0aGlzLnN0YW1wZWQgPyAxIDogMC44OCk7XG4gICAgICB0aGlzLmRpYWdyYW1HZnguZmlsbFJvdW5kZWRSZWN0KHggLSBleHBhbmQsIHJvdzFZIC0gZXhwYW5kLCBib3hXICsgZXhwYW5kICogMiwgcm93SCArIGV4cGFuZCAqIDIsIDUpO1xuXG4gICAgICAvLyBUb3AgaGlnaGxpZ2h0IGJldmVsXG4gICAgICB0aGlzLmRpYWdyYW1HZnguZmlsbFN0eWxlKDB4ZmZlNmE4LCAwLjMyKTtcbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsUmVjdCh4ICsgMywgcm93MVkgKyAyLCBib3hXIC0gNiwgNCk7XG5cbiAgICAgIC8vIENyaXNwIGJvcmRlclxuICAgICAgdGhpcy5kaWFncmFtR2Z4LmxpbmVTdHlsZSgyLCB0aGlzLnN0YW1wZWQgPyAweDRjZDQ4YiA6IDB4ZmZlMDllLCAwLjk1KTtcbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5zdHJva2VSb3VuZGVkUmVjdCh4IC0gZXhwYW5kLCByb3cxWSAtIGV4cGFuZCwgYm94VyArIGV4cGFuZCAqIDIsIHJvd0ggKyBleHBhbmQgKiAyLCA1KTtcblxuICAgICAgY29uc3QgdHh0ID0gdGhpcy5ib3hUZXh0c1Bhc3NbaV07XG4gICAgICBpZiAodHh0KSB7XG4gICAgICAgIHR4dFxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMyA6IDE3KVxuICAgICAgICAgIC5zZXRDb2xvcihvdmVyQ2FwID8gJyNmZmYwZjAnIDogJyMxMTFlMmQnKVxuICAgICAgICAgIC5zZXRUZXh0KGNlbGxMYWJlbClcbiAgICAgICAgICAuc2V0UG9zaXRpb24oeCArIGJveFcgLyAyLCByb3cxWSArIHJvd0ggLyAyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBEcmF3IEZyZWlnaHQgc2VnbWVudHNcbiAgICBjb25zdCBmcmVpZ2h0R3JvdyA9IHRoaXMuc25hcFB1bHNlRnJlaWdodCAqIDM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLmZyZWlnaHRCb3hlczsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gYmFyU3RhcnRYICsgaSAqIChib3hXICsgYm94R2FwKTtcbiAgICAgIGNvbnN0IGlzTGFzdCA9IGkgPT09IHRoaXMuZnJlaWdodEJveGVzIC0gMTtcbiAgICAgIGNvbnN0IGV4cGFuZCA9IGlzTGFzdCA/IGZyZWlnaHRHcm93IDogMDtcblxuICAgICAgdGhpcy5kaWFncmFtR2Z4LmZpbGxTdHlsZShvdmVyQ2FwID8gMHhlODQ4NDggOiAweDVmYTBiOCwgdGhpcy5zdGFtcGVkID8gMC4zNSA6IDAuMTgpO1xuICAgICAgdGhpcy5kaWFncmFtR2Z4LmZpbGxSb3VuZGVkUmVjdCh4IC0gMiAtIGV4cGFuZCwgcm93MlkgLSAyIC0gZXhwYW5kLCBib3hXICsgNCArIGV4cGFuZCAqIDIsIHJvd0ggKyA0ICsgZXhwYW5kICogMiwgNik7XG5cbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsU3R5bGUob3ZlckNhcCA/IDB4OWMyZjM0IDogMHgzYjc2OGYsIHRoaXMuc3RhbXBlZCA/IDEgOiAwLjkyKTtcbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsUm91bmRlZFJlY3QoeCAtIGV4cGFuZCwgcm93MlkgLSBleHBhbmQsIGJveFcgKyBleHBhbmQgKiAyLCByb3dIICsgZXhwYW5kICogMiwgNSk7XG5cbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsU3R5bGUoMHhiNWU3ZmEsIDAuMjUpO1xuICAgICAgdGhpcy5kaWFncmFtR2Z4LmZpbGxSZWN0KHggKyAzLCByb3cyWSArIDIsIGJveFcgLSA2LCA0KTtcblxuICAgICAgdGhpcy5kaWFncmFtR2Z4LmxpbmVTdHlsZSgyLCB0aGlzLnN0YW1wZWQgPyAweDRjZDQ4YiA6IDB4OTVkMmU4LCAwLjk1KTtcbiAgICAgIHRoaXMuZGlhZ3JhbUdmeC5zdHJva2VSb3VuZGVkUmVjdCh4IC0gZXhwYW5kLCByb3cyWSAtIGV4cGFuZCwgYm94VyArIGV4cGFuZCAqIDIsIHJvd0ggKyBleHBhbmQgKiAyLCA1KTtcblxuICAgICAgY29uc3QgdHh0ID0gdGhpcy5ib3hUZXh0c0ZyZWlnaHRbaV07XG4gICAgICBpZiAodHh0KSB7XG4gICAgICAgIHR4dFxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMyA6IDE3KVxuICAgICAgICAgIC5zZXRDb2xvcignI2Y0ZWJkNCcpXG4gICAgICAgICAgLnNldFRleHQoY2VsbExhYmVsKVxuICAgICAgICAgIC5zZXRQb3NpdGlvbih4ICsgYm94VyAvIDIsIHJvdzJZICsgcm93SCAvIDIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEludGVyYWN0aXZlIG9uLWNhbnZhcyBlbmRjYXAgKy8tIGJ1dHRvbnMgbmV4dCB0byBlYWNoIGJhclxuICAgIGlmICghdGhpcy5zdGFtcGVkKSB7XG4gICAgICBjb25zdCBidG5TaXplID0gY29tcGFjdCA/IDI2IDogMzI7XG4gICAgICBjb25zdCBwYXNzRW5kWCA9IGJhclN0YXJ0WCArIHRoaXMucGFzc0JveGVzICogKGJveFcgKyBib3hHYXApICsgNjtcbiAgICAgIGNvbnN0IGZyZWlnaHRFbmRYID0gYmFyU3RhcnRYICsgdGhpcy5mcmVpZ2h0Qm94ZXMgKiAoYm94VyArIGJveEdhcCkgKyA2O1xuXG4gICAgICBjb25zdCBkcmF3Q2FwQnRuID0gKFxuICAgICAgICB4OiBudW1iZXIsXG4gICAgICAgIHk6IG51bWJlcixcbiAgICAgICAgY29sb3I6IG51bWJlcixcbiAgICAgICAgYWN0aW9uOiBIaXRab25lWydhY3Rpb24nXSxcbiAgICAgICAgdGV4dElkeDogbnVtYmVyXG4gICAgICApID0+IHtcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4IS5maWxsU3R5bGUoMHgxMzJiNDUsIDAuOTUpO1xuICAgICAgICB0aGlzLmRpYWdyYW1HZnghLmZpbGxSb3VuZGVkUmVjdCh4LCB5LCBidG5TaXplLCBidG5TaXplLCA1KTtcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4IS5saW5lU3R5bGUoMS41LCBjb2xvciwgMC45KTtcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4IS5zdHJva2VSb3VuZGVkUmVjdCh4LCB5LCBidG5TaXplLCBidG5TaXplLCA1KTtcbiAgICAgICAgdGhpcy5lbmRjYXBUZXh0c1t0ZXh0SWR4XT8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDE1IDogMTgpLnNldFBvc2l0aW9uKHggKyBidG5TaXplIC8gMiwgeSArIGJ0blNpemUgLyAyKTtcbiAgICAgICAgdGhpcy5oaXRab25lcy5wdXNoKHsgeDogeCAtIDQsIHk6IHkgLSA0LCB3OiBidG5TaXplICsgOCwgaDogYnRuU2l6ZSArIDgsIGFjdGlvbiB9KTtcbiAgICAgIH07XG5cbiAgICAgIGRyYXdDYXBCdG4ocGFzc0VuZFgsIHJvdzFZICsgKHJvd0ggLSBidG5TaXplKSAvIDIsIDB4ZjJhODNiLCAncGFzc19taW51cycsIDApO1xuICAgICAgZHJhd0NhcEJ0bihwYXNzRW5kWCArIGJ0blNpemUgKyA1LCByb3cxWSArIChyb3dIIC0gYnRuU2l6ZSkgLyAyLCAweGYyYTgzYiwgJ3Bhc3NfcGx1cycsIDEpO1xuICAgICAgZHJhd0NhcEJ0bihmcmVpZ2h0RW5kWCwgcm93MlkgKyAocm93SCAtIGJ0blNpemUpIC8gMiwgMHg5NWQyZTgsICdmcmVpZ2h0X21pbnVzJywgMik7XG4gICAgICBkcmF3Q2FwQnRuKGZyZWlnaHRFbmRYICsgYnRuU2l6ZSArIDUsIHJvdzJZICsgKHJvd0ggLSBidG5TaXplKSAvIDIsIDB4OTVkMmU4LCAnZnJlaWdodF9wbHVzJywgMyk7XG4gICAgfVxuXG4gICAgLy8gQmx1ZXByaW50IERyYWZ0aW5nIEJyYWNrZXRzIChUb3RhbCB2cyBEaWZmZXJlbmNlKVxuICAgIGNvbnN0IGJyYWNrZXRZID0gcm93MlkgKyByb3dIICsgKGNvbXBhY3QgPyAxMiA6IDE2KTtcbiAgICBpZiAodGhpcy5sZXZlbCkge1xuICAgICAgaWYgKHRoaXMubGV2ZWwucHJvYmxlbVR5cGUgPT09ICd0b3RhbCcpIHtcbiAgICAgICAgY29uc3QgdG90YWxCb3hlcyA9IHRoaXMucGFzc0JveGVzICsgdGhpcy5mcmVpZ2h0Qm94ZXM7XG4gICAgICAgIGNvbnN0IHNwYW5FbmRYID0gYmFyU3RhcnRYICsgbWF4QWN0aXZlICogKGJveFcgKyBib3hHYXApIC0gYm94R2FwO1xuICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZVN0eWxlKDEuNSwgMHhmNGViZDQsIDAuNjUpO1xuICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZUJldHdlZW4oYmFyU3RhcnRYLCBicmFja2V0WSAtIDQsIGJhclN0YXJ0WCwgYnJhY2tldFkgKyAzKTtcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4LmxpbmVCZXR3ZWVuKGJhclN0YXJ0WCwgYnJhY2tldFkgKyAzLCBzcGFuRW5kWCwgYnJhY2tldFkgKyAzKTtcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4LmxpbmVCZXR3ZWVuKHNwYW5FbmRYLCBicmFja2V0WSAtIDQsIHNwYW5FbmRYLCBicmFja2V0WSArIDMpO1xuXG4gICAgICAgIGNvbnN0IHRvdGFsQ2VudGVyWCA9IE1hdGgubWF4KGJvYXJkWCArIChjb21wYWN0ID8gMTQ1IDogMjEwKSwgKGJhclN0YXJ0WCArIHNwYW5FbmRYKSAvIDIpO1xuICAgICAgICB0aGlzLmxhYmVsQnJhY2tldFxuICAgICAgICAgID8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDExIDogMTMpXG4gICAgICAgICAgLnNldENvbG9yKCcjZjRlYmQ0JylcbiAgICAgICAgICAuc2V0UG9zaXRpb24odG90YWxDZW50ZXJYLCBicmFja2V0WSArIChjb21wYWN0ID8gMTIgOiAxNSkpXG4gICAgICAgICAgLnNldFRleHQoXG4gICAgICAgICAgICBgVE9UQUwgQUNUSVZFOiAke3RoaXMucGFzc0JveGVzfSArICR7dGhpcy5mcmVpZ2h0Qm94ZXN9ID0gJHt0b3RhbEJveGVzfSBCT1hFUyAgXHUwMEI3ICBUQVJHRVQ6ICR7dGhpcy5sZXZlbC5naXZlblZhbHVlfSB0YFxuICAgICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBEaWZmZXJlbmNlIGJyYWNrZXQgc3Bhbm5pbmcgT05MWSB0aGUgZXhjZXNzIGJveGVzIVxuICAgICAgICBjb25zdCBtaW5CID0gTWF0aC5taW4odGhpcy5wYXNzQm94ZXMsIHRoaXMuZnJlaWdodEJveGVzKTtcbiAgICAgICAgY29uc3QgbWF4QiA9IE1hdGgubWF4KHRoaXMucGFzc0JveGVzLCB0aGlzLmZyZWlnaHRCb3hlcyk7XG4gICAgICAgIGNvbnN0IGRpZmZCb3hlcyA9IG1heEIgLSBtaW5CO1xuICAgICAgICBjb25zdCBjdXRYID0gYmFyU3RhcnRYICsgbWluQiAqIChib3hXICsgYm94R2FwKSAtIGJveEdhcCAvIDI7XG4gICAgICAgIGNvbnN0IGVuZFggPSBiYXJTdGFydFggKyBtYXhCICogKGJveFcgKyBib3hHYXApIC0gYm94R2FwO1xuXG4gICAgICAgIC8vIERhc2hlZCB2ZXJ0aWNhbCBhbGlnbm1lbnQgZGl2aWRlciBhdCBtaW4oUCwgRilcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4LmxpbmVTdHlsZSgyLCAweGZmZDA3YSwgMC44NSk7XG4gICAgICAgIGZvciAobGV0IGR5ID0gcm93MVkgLSA2OyBkeSA8IHJvdzJZICsgcm93SCArIDY7IGR5ICs9IDgpIHtcbiAgICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZUJldHdlZW4oY3V0WCwgZHksIGN1dFgsIE1hdGgubWluKGR5ICsgNCwgcm93MlkgKyByb3dIICsgNikpO1xuICAgICAgICB9XG5cbiAgICAgICAgaWYgKGRpZmZCb3hlcyA+IDApIHtcbiAgICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZVN0eWxlKDIsIDB4ZmZkMDdhLCAwLjkpO1xuICAgICAgICAgIHRoaXMuZGlhZ3JhbUdmeC5saW5lQmV0d2VlbihjdXRYICsgMiwgYnJhY2tldFkgLSA0LCBjdXRYICsgMiwgYnJhY2tldFkgKyAzKTtcbiAgICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZUJldHdlZW4oY3V0WCArIDIsIGJyYWNrZXRZICsgMywgZW5kWCwgYnJhY2tldFkgKyAzKTtcbiAgICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZUJldHdlZW4oZW5kWCwgYnJhY2tldFkgLSA0LCBlbmRYLCBicmFja2V0WSArIDMpO1xuICAgICAgICAgIGNvbnN0IGRpZmZDZW50ZXJYID0gTWF0aC5taW4oXG4gICAgICAgICAgICBib2FyZFggKyBib2FyZFcgLSAoY29tcGFjdCA/IDE0NSA6IDIxMCksXG4gICAgICAgICAgICBNYXRoLm1heChib2FyZFggKyAoY29tcGFjdCA/IDE0NSA6IDIxMCksIChjdXRYICsgZW5kWCkgLyAyKVxuICAgICAgICAgICk7XG4gICAgICAgICAgdGhpcy5sYWJlbEJyYWNrZXRcbiAgICAgICAgICAgID8uc2V0Rm9udFNpemUoY29tcGFjdCA/IDExIDogMTMpXG4gICAgICAgICAgICAuc2V0Q29sb3IoJyNmZmQwN2EnKVxuICAgICAgICAgICAgLnNldFBvc2l0aW9uKGRpZmZDZW50ZXJYLCBicmFja2V0WSArIChjb21wYWN0ID8gMTIgOiAxNSkpXG4gICAgICAgICAgICAuc2V0VGV4dChgRElGRkVSRU5DRTogJHtkaWZmQm94ZXN9IEVYVFJBIEJPWCR7ZGlmZkJveGVzID4gMSA/ICdFUycgOiAnJ30gIFx1MDBCNyAgVEFSR0VUOiAke3RoaXMubGV2ZWwuZ2l2ZW5WYWx1ZX0gdGApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMubGFiZWxCcmFja2V0XG4gICAgICAgICAgICA/LnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMSA6IDEzKVxuICAgICAgICAgICAgLnNldENvbG9yKCcjZmZkMDdhJylcbiAgICAgICAgICAgIC5zZXRQb3NpdGlvbihib2FyZFggKyBib2FyZFcgKiAwLjUsIGJyYWNrZXRZICsgKGNvbXBhY3QgPyAxMiA6IDE1KSlcbiAgICAgICAgICAgIC5zZXRUZXh0KGBESUZGRVJFTkNFOiAwIEVYVFJBIEJPWEVTICBcdTAwQjcgIFRBUkdFVDogJHt0aGlzLmxldmVsLmdpdmVuVmFsdWV9IHRgKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5sZXZlbC5jYXJDYXAgIT09IHVuZGVmaW5lZCAmJiB0aGlzLmxhYmVsQ2FwKSB7XG4gICAgICAgIGNvbnN0IGNhcFggPSBib2FyZFggKyBib2FyZFcgLSAoY29tcGFjdCA/IDcwIDogOTYpO1xuICAgICAgICBjb25zdCBjYXBZID0gYm9hcmRZICsgKGNvbXBhY3QgPyAxNiA6IDIwKTtcbiAgICAgICAgdGhpcy5kaWFncmFtR2Z4LmZpbGxTdHlsZShvdmVyQ2FwID8gMHg3MDE2MWQgOiAweDE2MzE0YywgMC45Mik7XG4gICAgICAgIHRoaXMuZGlhZ3JhbUdmeC5maWxsUm91bmRlZFJlY3QoY2FwWCAtIChjb21wYWN0ID8gNTggOiA3NiksIGNhcFkgLSAxMiwgY29tcGFjdCA/IDExNiA6IDE1MiwgMjQsIDUpO1xuICAgICAgICB0aGlzLmRpYWdyYW1HZngubGluZVN0eWxlKDEuNSwgb3ZlckNhcCA/IDB4ZmY1MjUyIDogMHhmMmE4M2IsIDAuOSk7XG4gICAgICAgIHRoaXMuZGlhZ3JhbUdmeC5zdHJva2VSb3VuZGVkUmVjdChjYXBYIC0gKGNvbXBhY3QgPyA1OCA6IDc2KSwgY2FwWSAtIDEyLCBjb21wYWN0ID8gMTE2IDogMTUyLCAyNCwgNSk7XG4gICAgICAgIHRoaXMubGFiZWxDYXBcbiAgICAgICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEwIDogMTIpXG4gICAgICAgICAgLnNldENvbG9yKG92ZXJDYXAgPyAnI2ZmZDJkMicgOiAnI2ZmZDA3YScpXG4gICAgICAgICAgLnNldFBvc2l0aW9uKGNhcFgsIGNhcFkpXG4gICAgICAgICAgLnNldFRleHQoYENBUCBcdTIyNjQgJHt0aGlzLmxldmVsLmNhckNhcH0gdC9CT1hgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBzdGVwU2ltKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBEZWNheSBzbmFwIHB1bHNlc1xuICAgIGxldCBuZWVkUmVkcmF3ID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuc25hcFB1bHNlUGFzcyA+IDApIHtcbiAgICAgIHRoaXMuc25hcFB1bHNlUGFzcyA9IE1hdGgubWF4KDAsIHRoaXMuc25hcFB1bHNlUGFzcyAtIGR0ICogNSk7XG4gICAgICBuZWVkUmVkcmF3ID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc25hcFB1bHNlRnJlaWdodCA+IDApIHtcbiAgICAgIHRoaXMuc25hcFB1bHNlRnJlaWdodCA9IE1hdGgubWF4KDAsIHRoaXMuc25hcFB1bHNlRnJlaWdodCAtIGR0ICogNSk7XG4gICAgICBuZWVkUmVkcmF3ID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKG5lZWRSZWRyYXcpIHRoaXMuZHJhd0RpYWdyYW0oKTtcblxuICAgIC8vIFVwZGF0ZSB0cmFpbiBtb3Rpb25cbiAgICBpZiAodGhpcy50cmFpbkNvbnRhaW5lcikge1xuICAgICAgaWYgKHRoaXMuaXNUaXRsZU1vZGUpIHtcbiAgICAgICAgdGhpcy50aXRsZVRyYWluWCArPSBkdCAqIDc4O1xuICAgICAgICBpZiAodGhpcy50aXRsZVRyYWluWCA+IHRoaXMudmlld1cgKyAyNjApIHtcbiAgICAgICAgICB0aGlzLnRpdGxlVHJhaW5YID0gLTI2MDtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnRyYWluQ29udGFpbmVyLnNldFBvc2l0aW9uKHRoaXMudGl0bGVUcmFpblgsIHRoaXMudHJhY2tZKTtcbiAgICAgICAgdGhpcy50cmFpbkNvbnRhaW5lci5zZXRBbmdsZSgwKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy50cmFpbkRlcGFydGluZykge1xuICAgICAgICB0aGlzLnRyYWluT2Zmc2V0WCArPSBkdCAqICgyMjAgKyB0aGlzLnRyYWluT2Zmc2V0WCAqIDEuNCk7XG4gICAgICAgIHRoaXMudHJhaW5Db250YWluZXIuc2V0UG9zaXRpb24odGhpcy52aWV3VyAqIDAuNSArIHRoaXMudHJhaW5PZmZzZXRYLCB0aGlzLnRyYWNrWSk7XG4gICAgICAgIHRoaXMudHJhaW5Db250YWluZXIuc2V0QW5nbGUoMCk7XG4gICAgICAgIGlmICghdGhpcy50cmFpbkRlcGFydGVkTm90aWZpZWQgJiYgdGhpcy50cmFpbk9mZnNldFggPiB0aGlzLnZpZXdXICogMC42NSkge1xuICAgICAgICAgIHRoaXMudHJhaW5EZXBhcnRlZE5vdGlmaWVkID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8ub25UcmFpbkRlcGFydGVkKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGNvbnN0IGlkbGVCb2IgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAzLjIpICogMC44O1xuICAgICAgICBjb25zdCB3b2JibGVBbmdsZSA9IHRoaXMudHJhaW5Xb2JibGUgPiAwID8gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNDIpICogMy4yICogdGhpcy50cmFpbldvYmJsZSA6IDA7XG4gICAgICAgIGNvbnN0IHdvYmJsZVggPSB0aGlzLnRyYWluV29iYmxlID4gMCA/IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDU1KSAqIDYgKiB0aGlzLnRyYWluV29iYmxlIDogMDtcbiAgICAgICAgdGhpcy50cmFpbkNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLnZpZXdXICogMC41ICsgd29iYmxlWCwgdGhpcy50cmFja1kgKyBpZGxlQm9iKTtcbiAgICAgICAgdGhpcy50cmFpbkNvbnRhaW5lci5zZXRBbmdsZSh3b2JibGVBbmdsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudHJhaW5Xb2JibGUgPiAwKSB7XG4gICAgICB0aGlzLnRyYWluV29iYmxlID0gTWF0aC5tYXgoMCwgdGhpcy50cmFpbldvYmJsZSAtIGR0ICogMS40KTtcbiAgICB9XG5cbiAgICAvLyBTdGFtcCBpbXBhY3Qgc2V0dGxlXG4gICAgaWYgKHRoaXMuc3RhbXBBbmltID4gMCAmJiB0aGlzLnN0YW1wQW5pbSA8IDEgJiYgdGhpcy5zdGFtcENvbnRhaW5lcikge1xuICAgICAgdGhpcy5zdGFtcEFuaW0gPSBNYXRoLm1pbigxLCB0aGlzLnN0YW1wQW5pbSArIGR0ICogNS4yKTtcbiAgICAgIGNvbnN0IGVhc2UgPSAxIC0gTWF0aC5wb3coMSAtIHRoaXMuc3RhbXBBbmltLCAzKTtcbiAgICAgIGNvbnN0IHNjYWxlID0gMi4xIC0gMS4xICogZWFzZTtcbiAgICAgIHRoaXMuc3RhbXBDb250YWluZXIuc2V0U2NhbGUoc2NhbGUpO1xuICAgIH1cblxuICAgIC8vIEVtaXQgZ2VudGxlIGxvY29tb3RpdmUgc3RlYW0gcHVmZnMgd2hlbiBtb3Zpbmcgb3IgaWRsaW5nXG4gICAgdGhpcy5zdGVhbUFjY3VtICs9IGR0O1xuICAgIGNvbnN0IHN0ZWFtUmF0ZSA9IHRoaXMudHJhaW5EZXBhcnRpbmcgPyAwLjA0NSA6IHRoaXMuaXNUaXRsZU1vZGUgPyAwLjE0IDogMC4zMjtcbiAgICBpZiAodGhpcy5zdGVhbUFjY3VtID49IHN0ZWFtUmF0ZSAmJiB0aGlzLnRyYWluQ29udGFpbmVyKSB7XG4gICAgICB0aGlzLnN0ZWFtQWNjdW0gPSAwO1xuICAgICAgY29uc3QgYm91bmRzID0gdGhpcy50cmFpbkNvbnRhaW5lci5nZXRCb3VuZHMoKTtcbiAgICAgIGNvbnN0IHN0YWNrWCA9IGJvdW5kcy5yaWdodCAtIDI2O1xuICAgICAgY29uc3Qgc3RhY2tZID0gdGhpcy50cmFja1kgLSA0O1xuICAgICAgaWYgKHN0YWNrWCA+IC00MCAmJiBzdGFja1ggPCB0aGlzLnZpZXdXICsgNDApIHtcbiAgICAgICAgdGhpcy5zdGVhbVB1ZmZzLnB1c2goe1xuICAgICAgICAgIHg6IHN0YWNrWCxcbiAgICAgICAgICB5OiBzdGFja1ksXG4gICAgICAgICAgdng6IHRoaXMudHJhaW5EZXBhcnRpbmcgPyAtNDggOiAtMTgsXG4gICAgICAgICAgdnk6IC0xNiAtIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgICByYWRpdXM6IDQgKyBNYXRoLnJhbmRvbSgpICogNCxcbiAgICAgICAgICBhbHBoYTogMC40NSxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDAuNzUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgICBjb2xvcjogMHhmNGViZDQsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSByZWQgYWxhcm0ga2xheG9uIGxpZ2h0c1xuICAgIGlmICh0aGlzLmFsYXJtR2Z4KSB7XG4gICAgICB0aGlzLmFsYXJtR2Z4LmNsZWFyKCk7XG4gICAgICBpZiAodGhpcy5hbGFybVRpbWVyID4gMCkge1xuICAgICAgICB0aGlzLmFsYXJtVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLmFsYXJtVGltZXIgLSBkdCk7XG4gICAgICAgIGNvbnN0IHB1bHNlID0gMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMTgpO1xuICAgICAgICBjb25zdCBmYWRlID0gTWF0aC5taW4oMSwgdGhpcy5hbGFybVRpbWVyICogMS41KTtcblxuICAgICAgICAvLyBGdWxsLWJvYXJkIGNyaW1zb24ga2xheG9uIGZsYXNoIHdhc2hcbiAgICAgICAgdGhpcy5hbGFybUdmeC5maWxsU3R5bGUoMHhlODI4MjgsIDAuMTYgKiBwdWxzZSAqIGZhZGUpO1xuICAgICAgICB0aGlzLmFsYXJtR2Z4LmZpbGxSZWN0KDAsIDAsIHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuXG4gICAgICAgIC8vIFJvdGF0aW5nIHNwb3RsaWdodCBjb25lcyBmcm9tIGJvdGgga2xheG9uIGJlYWNvbnNcbiAgICAgICAgY29uc3QgZHJhd0JlYW0gPSAoYng6IG51bWJlciwgYnk6IG51bWJlciwgcGhhc2U6IG51bWJlcikgPT4ge1xuICAgICAgICAgIGNvbnN0IGFuZyA9IHRoaXMuZWxhcHNlZCAqIDcuNSArIHBoYXNlO1xuICAgICAgICAgIGNvbnN0IGxlbiA9IE1hdGgubWF4KHRoaXMudmlld1csIHRoaXMudmlld0gpICogMC41NTtcbiAgICAgICAgICBjb25zdCBzcHJlYWQgPSAwLjI0O1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLmZpbGxTdHlsZSgweGZmMzgzOCwgMC4yNiAqIGZhZGUpO1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLm1vdmVUbyhieCwgYnkpO1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLmxpbmVUbyhieCArIE1hdGguY29zKGFuZyAtIHNwcmVhZCkgKiBsZW4sIGJ5ICsgTWF0aC5zaW4oYW5nIC0gc3ByZWFkKSAqIGxlbik7XG4gICAgICAgICAgdGhpcy5hbGFybUdmeCEubGluZVRvKGJ4ICsgTWF0aC5jb3MoYW5nICsgc3ByZWFkKSAqIGxlbiwgYnkgKyBNYXRoLnNpbihhbmcgKyBzcHJlYWQpICogbGVuKTtcbiAgICAgICAgICB0aGlzLmFsYXJtR2Z4IS5jbG9zZVBhdGgoKTtcbiAgICAgICAgICB0aGlzLmFsYXJtR2Z4IS5maWxsUGF0aCgpO1xuXG4gICAgICAgICAgLy8gT3Bwb3NpdGUgYmVhbVxuICAgICAgICAgIGNvbnN0IGFuZzIgPSBhbmcgKyBNYXRoLlBJO1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLm1vdmVUbyhieCwgYnkpO1xuICAgICAgICAgIHRoaXMuYWxhcm1HZnghLmxpbmVUbyhieCArIE1hdGguY29zKGFuZzIgLSBzcHJlYWQpICogbGVuLCBieSArIE1hdGguc2luKGFuZzIgLSBzcHJlYWQpICogbGVuKTtcbiAgICAgICAgICB0aGlzLmFsYXJtR2Z4IS5saW5lVG8oYnggKyBNYXRoLmNvcyhhbmcyICsgc3ByZWFkKSAqIGxlbiwgYnkgKyBNYXRoLnNpbihhbmcyICsgc3ByZWFkKSAqIGxlbik7XG4gICAgICAgICAgdGhpcy5hbGFybUdmeCEuY2xvc2VQYXRoKCk7XG4gICAgICAgICAgdGhpcy5hbGFybUdmeCEuZmlsbFBhdGgoKTtcbiAgICAgICAgfTtcblxuICAgICAgICBpZiAodGhpcy5rbGF4b25MZWZ0KSBkcmF3QmVhbSh0aGlzLmtsYXhvbkxlZnQueCwgdGhpcy5rbGF4b25MZWZ0LnksIDApO1xuICAgICAgICBpZiAodGhpcy5rbGF4b25SaWdodCkgZHJhd0JlYW0odGhpcy5rbGF4b25SaWdodC54LCB0aGlzLmtsYXhvblJpZ2h0LnksIE1hdGguUEkgKiAwLjUpO1xuXG4gICAgICAgIHRoaXMua2xheG9uTGVmdD8uc2V0Um90YXRpb24odGhpcy5lbGFwc2VkICogNik7XG4gICAgICAgIHRoaXMua2xheG9uUmlnaHQ/LnNldFJvdGF0aW9uKC10aGlzLmVsYXBzZWQgKiA2KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMua2xheG9uTGVmdD8uc2V0Um90YXRpb24oMCk7XG4gICAgICAgIHRoaXMua2xheG9uUmlnaHQ/LnNldFJvdGF0aW9uKDApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSAmIHJlbmRlciBwYXJ0aWNsZXNcbiAgICBpZiAodGhpcy5meEdmeCkge1xuICAgICAgdGhpcy5meEdmeC5jbGVhcigpO1xuICAgICAgZm9yIChsZXQgaSA9IHRoaXMuc3RlYW1QdWZmcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5zdGVhbVB1ZmZzW2ldO1xuICAgICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgICAgdGhpcy5zdGVhbVB1ZmZzLnNwbGljZShpLCAxKTtcbiAgICAgICAgICBjb250aW51ZTtcbiAgICAgICAgfVxuICAgICAgICBwLnggKz0gcC52eCAqIGR0O1xuICAgICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgICBjb25zdCBmcmFjID0gMSAtIHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgICAgY29uc3QgciA9IHAucmFkaXVzICogKDEgKyAoMSAtIGZyYWMpICogMC45KTtcbiAgICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUocC5jb2xvciwgcC5hbHBoYSAqIGZyYWMpO1xuICAgICAgICB0aGlzLmZ4R2Z4LmZpbGxDaXJjbGUocC54LCBwLnksIHIpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFNpbShkdCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IERpc3BhdGNoRXZhbHVhdGlvbiwgTGV2ZWxEZWYsIE1lZGFsVGllciwgWWFyZFVwZ3JhZGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IE1BWF9CT1hFU19QRVJfUk9XID0gODtcbmV4cG9ydCBjb25zdCBNSU5fQk9YRVNfUEVSX1JPVyA9IDE7XG5leHBvcnQgY29uc3QgTUlOX1BFUl9CT1hfVE9OUyA9IDE7XG5leHBvcnQgY29uc3QgTUFYX1BFUl9CT1hfVE9OUyA9IDQwO1xuXG5leHBvcnQgY29uc3QgTEVWRUxTOiBMZXZlbERlZltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY29kZTogJ1NUTiAwMScsXG4gICAgbmFtZTogJ1BpbmUgUmlkZ2UgUGFzcycsXG4gICAgcmF0aW9QOiAxLFxuICAgIHJhdGlvRjogMixcbiAgICBwcm9ibGVtVHlwZTogJ3RvdGFsJyxcbiAgICBnaXZlblZhbHVlOiAzMCxcbiAgICBvcmRlckh0bWw6ICdQYXNzZW5nZXIgdG8gRnJlaWdodCByYXRpbyBpcyA8c3Ryb25nPjE6Mjwvc3Ryb25nPi4gVG90YWwgdHJhaW4gd2VpZ2h0IGlzIDxzdHJvbmc+MzAgdG9uczwvc3Ryb25nPi4nLFxuICAgIG9yZGVyUGxhaW46ICdQYXNzZW5nZXIgdG8gRnJlaWdodCByYXRpbyBpcyAxOjIuIFRvdGFsIHRyYWluIHdlaWdodCBpcyAzMCB0b25zLicsXG4gICAgaGludFRleHQ6ICdCdWlsZCAxIFBhc3NlbmdlciBib3ggYW5kIDIgRnJlaWdodCBib3hlcyAoMyBib3hlcyB0b3RhbCkuIERpdmlkZSAzMCB0b25zIFx1MDBGNyAzIGJveGVzID0gMTAgdC9ib3guJyxcbiAgICBleHBlY3RlZFBhc3NUb25zOiAxMCxcbiAgICBleHBlY3RlZEZyZWlnaHRUb25zOiAyMCxcbiAgfSxcbiAge1xuICAgIGlkOiAyLFxuICAgIGNvZGU6ICdTVE4gMDInLFxuICAgIG5hbWU6ICdDb3BwZXIgQ3JlZWsgVHJlc3RsZScsXG4gICAgcmF0aW9QOiAyLFxuICAgIHJhdGlvRjogMyxcbiAgICBwcm9ibGVtVHlwZTogJ3RvdGFsJyxcbiAgICBnaXZlblZhbHVlOiA0MCxcbiAgICBvcmRlckh0bWw6ICdQYXNzZW5nZXIgdG8gRnJlaWdodCByYXRpbyBpcyA8c3Ryb25nPjI6Mzwvc3Ryb25nPi4gVG90YWwgdHJhaW4gd2VpZ2h0IGlzIDxzdHJvbmc+NDAgdG9uczwvc3Ryb25nPi4nLFxuICAgIG9yZGVyUGxhaW46ICdQYXNzZW5nZXIgdG8gRnJlaWdodCByYXRpbyBpcyAyOjMuIFRvdGFsIHRyYWluIHdlaWdodCBpcyA0MCB0b25zLicsXG4gICAgaGludFRleHQ6ICdCdWlsZCAyIFBhc3NlbmdlciBib3hlcyBhbmQgMyBGcmVpZ2h0IGJveGVzICg1IGJveGVzIHRvdGFsKS4gRGl2aWRlIDQwIHRvbnMgXHUwMEY3IDUgYm94ZXMgPSA4IHQvYm94LicsXG4gICAgZXhwZWN0ZWRQYXNzVG9uczogMTYsXG4gICAgZXhwZWN0ZWRGcmVpZ2h0VG9uczogMjQsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBjb2RlOiAnU1ROIDAzJyxcbiAgICBuYW1lOiAnVGltYmVybGluZSBTd2l0Y2hiYWNrJyxcbiAgICByYXRpb1A6IDIsXG4gICAgcmF0aW9GOiA1LFxuICAgIHByb2JsZW1UeXBlOiAnZGlmZmVyZW5jZScsXG4gICAgZ2l2ZW5WYWx1ZTogMTgsXG4gICAgaGVhdmllcjogJ2ZyZWlnaHQnLFxuICAgIG9yZGVySHRtbDogJ1Bhc3NlbmdlciB0byBGcmVpZ2h0IHJhdGlvIGlzIDxzdHJvbmc+Mjo1PC9zdHJvbmc+LiBGcmVpZ2h0IGV4Y2VlZHMgUGFzc2VuZ2VyIGJ5IDxzdHJvbmc+MTggdG9uczwvc3Ryb25nPi4nLFxuICAgIG9yZGVyUGxhaW46ICdQYXNzZW5nZXIgdG8gRnJlaWdodCByYXRpbyBpcyAyOjUuIEZyZWlnaHQgZXhjZWVkcyBQYXNzZW5nZXIgYnkgMTggdG9ucy4nLFxuICAgIGhpbnRUZXh0OiAnV2l0aCAyIFBhc3NlbmdlciBhbmQgNSBGcmVpZ2h0IGJveGVzLCBGcmVpZ2h0IGhhcyAzIGV4dHJhIGJveGVzLiBEaXZpZGUgMTggdG9ucyBcdTAwRjcgMyBleHRyYSBib3hlcyA9IDYgdC9ib3guJyxcbiAgICBleHBlY3RlZFBhc3NUb25zOiAxMixcbiAgICBleHBlY3RlZEZyZWlnaHRUb25zOiAzMCxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIGNvZGU6ICdTVE4gMDQnLFxuICAgIG5hbWU6ICdHcmFuaXRlIEdvcmdlIFZpYWR1Y3QnLFxuICAgIHJhdGlvUDogMyxcbiAgICByYXRpb0Y6IDQsXG4gICAgcHJvYmxlbVR5cGU6ICd0b3RhbCcsXG4gICAgZ2l2ZW5WYWx1ZTogNjMsXG4gICAgY2FyQ2FwOiAxMixcbiAgICBvcmRlckh0bWw6ICdQYXNzZW5nZXIgdG8gRnJlaWdodCByYXRpbyBpcyA8c3Ryb25nPjM6NDwvc3Ryb25nPi4gVG90YWwgd2VpZ2h0IGlzIDxzdHJvbmc+NjMgdG9uczwvc3Ryb25nPi4gQ2FyIGNhcDogPHN0cm9uZz5cdTIyNjQgMTIgdC9ib3g8L3N0cm9uZz4uJyxcbiAgICBvcmRlclBsYWluOiAnUGFzc2VuZ2VyIHRvIEZyZWlnaHQgcmF0aW8gaXMgMzo0LiBUb3RhbCB3ZWlnaHQgaXMgNjMgdG9ucy4gQ2FyIGNhcDogPD0gMTIgdC9ib3guJyxcbiAgICBoaW50VGV4dDogJ0J1aWxkIDMgUGFzc2VuZ2VyIGFuZCA0IEZyZWlnaHQgYm94ZXMgKDcgYm94ZXMgdG90YWwpLiA2MyBcdTAwRjcgNyA9IDkgdC9ib3gsIHNhZmVseSB1bmRlciB0aGUgMTIgdCBjYXAuJyxcbiAgICBleHBlY3RlZFBhc3NUb25zOiAyNyxcbiAgICBleHBlY3RlZEZyZWlnaHRUb25zOiAzNixcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIGNvZGU6ICdTVE4gMDUnLFxuICAgIG5hbWU6ICdTaWx2ZXJtaXN0IFR1bm5lbCcsXG4gICAgcmF0aW9QOiA1LFxuICAgIHJhdGlvRjogMixcbiAgICBwcm9ibGVtVHlwZTogJ2RpZmZlcmVuY2UnLFxuICAgIGdpdmVuVmFsdWU6IDI3LFxuICAgIGhlYXZpZXI6ICdwYXNzZW5nZXInLFxuICAgIG9yZGVySHRtbDogJ1Bhc3NlbmdlciB0byBGcmVpZ2h0IHJhdGlvIGlzIDxzdHJvbmc+NToyPC9zdHJvbmc+LiBQYXNzZW5nZXIgb3V0d2VpZ2hzIEZyZWlnaHQgYnkgPHN0cm9uZz4yNyB0b25zPC9zdHJvbmc+LicsXG4gICAgb3JkZXJQbGFpbjogJ1Bhc3NlbmdlciB0byBGcmVpZ2h0IHJhdGlvIGlzIDU6Mi4gUGFzc2VuZ2VyIG91dHdlaWdocyBGcmVpZ2h0IGJ5IDI3IHRvbnMuJyxcbiAgICBoaW50VGV4dDogJ1dpdGggNSBQYXNzZW5nZXIgYW5kIDIgRnJlaWdodCBib3hlcywgUGFzc2VuZ2VyIGhhcyAzIGV4dHJhIGJveGVzLiBEaXZpZGUgMjcgdG9ucyBcdTAwRjcgMyA9IDkgdC9ib3guJyxcbiAgICBleHBlY3RlZFBhc3NUb25zOiA0NSxcbiAgICBleHBlY3RlZEZyZWlnaHRUb25zOiAxOCxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIGNvZGU6ICdTVE4gMDYnLFxuICAgIG5hbWU6ICdJcm9uY2xhZCBTdW1taXQnLFxuICAgIHJhdGlvUDogMSxcbiAgICByYXRpb0Y6IDIsXG4gICAgcHJvYmxlbVR5cGU6ICd0b3RhbCcsXG4gICAgZ2l2ZW5WYWx1ZTogNDgsXG4gICAgY2FyQ2FwOiAxMCxcbiAgICBvcmRlckh0bWw6ICdSYXRpbyBpcyA8c3Ryb25nPjE6Mjwvc3Ryb25nPi4gVG90YWwgd2VpZ2h0IGlzIDxzdHJvbmc+NDggdG9uczwvc3Ryb25nPi4gU3RyaWN0IGNhciBjYXA6IDxzdHJvbmc+bWF4IDEwIHQvYm94PC9zdHJvbmc+IScsXG4gICAgb3JkZXJQbGFpbjogJ1JhdGlvIGlzIDE6Mi4gVG90YWwgd2VpZ2h0IGlzIDQ4IHRvbnMuIFN0cmljdCBjYXIgY2FwOiBtYXggMTAgdC9ib3ghJyxcbiAgICBoaW50VGV4dDogJzE6MiBnaXZlcyAxNiB0L2JveCAob3ZlciB0aGUgMTAgdCBjYXAhKS4gU2NhbGUgdXAgdG8gZXF1aXZhbGVudCByYXRpbyAyOjQgKDYgYm94ZXMpOiA0OCBcdTAwRjcgNiA9IDggdC9ib3guJyxcbiAgICBleHBlY3RlZFBhc3NUb25zOiAxNixcbiAgICBleHBlY3RlZEZyZWlnaHRUb25zOiAzMixcbiAgfSxcbiAge1xuICAgIGlkOiA3LFxuICAgIGNvZGU6ICdTVE4gMDcnLFxuICAgIG5hbWU6ICdHbGFjaWVyIFNwaXJlIENyb3NzaW5nJyxcbiAgICByYXRpb1A6IDMsXG4gICAgcmF0aW9GOiA1LFxuICAgIHByb2JsZW1UeXBlOiAnZGlmZmVyZW5jZScsXG4gICAgZ2l2ZW5WYWx1ZTogMjgsXG4gICAgaGVhdmllcjogJ2ZyZWlnaHQnLFxuICAgIGNhckNhcDogMTYsXG4gICAgb3JkZXJIdG1sOiAnUmF0aW8gaXMgPHN0cm9uZz4zOjU8L3N0cm9uZz4uIEZyZWlnaHQgZXhjZWVkcyBQYXNzZW5nZXIgYnkgPHN0cm9uZz4yOCB0b25zPC9zdHJvbmc+LiBDYXIgY2FwOiA8c3Ryb25nPlx1MjI2NCAxNiB0L2JveDwvc3Ryb25nPi4nLFxuICAgIG9yZGVyUGxhaW46ICdSYXRpbyBpcyAzOjUuIEZyZWlnaHQgZXhjZWVkcyBQYXNzZW5nZXIgYnkgMjggdG9ucy4gQ2FyIGNhcDogPD0gMTYgdC9ib3guJyxcbiAgICBoaW50VGV4dDogJ1dpdGggMyBQYXNzZW5nZXIgYW5kIDUgRnJlaWdodCBib3hlcywgRnJlaWdodCBoYXMgMiBleHRyYSBib3hlcy4gRGl2aWRlIDI4IFx1MDBGNyAyID0gMTQgdC9ib3ggKFx1MjI2NCAxNiB0KS4nLFxuICAgIGV4cGVjdGVkUGFzc1RvbnM6IDQyLFxuICAgIGV4cGVjdGVkRnJlaWdodFRvbnM6IDcwLFxuICB9LFxuICB7XG4gICAgaWQ6IDgsXG4gICAgY29kZTogJ1NUTiAwOCcsXG4gICAgbmFtZTogJ0Nyb3duIFBlYWsgRXhwcmVzcycsXG4gICAgcmF0aW9QOiAxLFxuICAgIHJhdGlvRjogMyxcbiAgICBwcm9ibGVtVHlwZTogJ2RpZmZlcmVuY2UnLFxuICAgIGdpdmVuVmFsdWU6IDQ4LFxuICAgIGhlYXZpZXI6ICdmcmVpZ2h0JyxcbiAgICBjYXJDYXA6IDE0LFxuICAgIG9yZGVySHRtbDogJ1JhdGlvIGlzIDxzdHJvbmc+MTozPC9zdHJvbmc+LiBGcmVpZ2h0IGV4Y2VlZHMgUGFzc2VuZ2VyIGJ5IDxzdHJvbmc+NDggdG9uczwvc3Ryb25nPi4gQ2FyIGNhcDogPHN0cm9uZz5tYXggMTQgdC9ib3g8L3N0cm9uZz4hJyxcbiAgICBvcmRlclBsYWluOiAnUmF0aW8gaXMgMTozLiBGcmVpZ2h0IGV4Y2VlZHMgUGFzc2VuZ2VyIGJ5IDQ4IHRvbnMuIENhciBjYXA6IG1heCAxNCB0L2JveCEnLFxuICAgIGhpbnRUZXh0OiAnMTozIGdpdmVzIDI0IHQvYm94ICh0b28gaGVhdnkhKS4gU2NhbGUgdXAgdG8gZXF1aXZhbGVudCByYXRpbyAyOjYgKDQgZXh0cmEgYm94ZXMpOiA0OCBcdTAwRjcgNCA9IDEyIHQvYm94LicsXG4gICAgZXhwZWN0ZWRQYXNzVG9uczogMjQsXG4gICAgZXhwZWN0ZWRGcmVpZ2h0VG9uczogNzIsXG4gIH0sXG5dO1xuXG5leHBvcnQgY29uc3QgWUFSRF9VUEdSQURFUzogWWFyZFVwZ3JhZGVbXSA9IFtcbiAge1xuICAgIGlkOiAnYnJhc3Nfa2V5JyxcbiAgICBuYW1lOiAnQnJhc3MgVGVsZWdyYXBoIEtleScsXG4gICAgZGVzYzogJ0NsZWFyIDEgbW91bnRhaW4gcm91dGUgdG8gZWFybiB5b3VyIHlhcmQgdGVsZWdyYXBoIGxpY2Vuc2UuJyxcbiAgICByZXF1aXJlZENsZWFyczogMSxcbiAgfSxcbiAge1xuICAgIGlkOiAnYWxwaW5lX2NvdXBsZXInLFxuICAgIG5hbWU6ICdIZWF2eSBBbHBpbmUgQ291cGxlcicsXG4gICAgZGVzYzogJ0NsZWFyIDMgcm91dGVzIGluY2x1ZGluZyB5b3VyIGZpcnN0IGRpZmZlcmVuY2UtcmF0aW8gZGlzcGF0Y2guJyxcbiAgICByZXF1aXJlZENsZWFyczogMyxcbiAgfSxcbiAge1xuICAgIGlkOiAndmlhZHVjdF9nYXVnZScsXG4gICAgbmFtZTogJ1ZpYWR1Y3QgVG9ubmFnZSBHYXVnZScsXG4gICAgZGVzYzogJ0NsZWFyIDUgcm91dGVzIHRvIHVubG9jayBjZXJ0aWZpZWQgYnJpZGdlLWxvYWQgY2FsaWJyYXRpb24uJyxcbiAgICByZXF1aXJlZENsZWFyczogNSxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hpZWZfc2VhbCcsXG4gICAgbmFtZTogJ0NoaWVmIERpc3BhdGNoZXIgU2VhbCcsXG4gICAgZGVzYzogJ0NsZWFyIGFsbCA4IG1vdW50YWluIHJvdXRlcyBhY3Jvc3MgdGhlIEFscGluZSBEaXZpc2lvbiEnLFxuICAgIHJlcXVpcmVkQ2xlYXJzOiA4LFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWx1YXRlRGlzcGF0Y2goXG4gIGxldmVsOiBMZXZlbERlZixcbiAgcGFzc0JveGVzOiBudW1iZXIsXG4gIGZyZWlnaHRCb3hlczogbnVtYmVyLFxuICBwZXJCb3hWYWx1ZTogbnVtYmVyXG4pOiBEaXNwYXRjaEV2YWx1YXRpb24ge1xuICBjb25zdCBwYXNzVG9ucyA9IHBhc3NCb3hlcyAqIHBlckJveFZhbHVlO1xuICBjb25zdCBmcmVpZ2h0VG9ucyA9IGZyZWlnaHRCb3hlcyAqIHBlckJveFZhbHVlO1xuICBjb25zdCBhY3RpdmVCb3hDb3VudCA9XG4gICAgbGV2ZWwucHJvYmxlbVR5cGUgPT09ICd0b3RhbCdcbiAgICAgID8gcGFzc0JveGVzICsgZnJlaWdodEJveGVzXG4gICAgICA6IE1hdGguYWJzKGZyZWlnaHRCb3hlcyAtIHBhc3NCb3hlcyk7XG5cbiAgLy8gMS4gQ2hlY2sgcmF0aW8gZXF1aXZhbGVuY2U6IHBhc3NCb3hlcyAvIGZyZWlnaHRCb3hlcyA9PT0gcmF0aW9QIC8gcmF0aW9GXG4gIGNvbnN0IHJhdGlvVmFsaWQgPVxuICAgIHBhc3NCb3hlcyA+IDAgJiZcbiAgICBmcmVpZ2h0Qm94ZXMgPiAwICYmXG4gICAgcGFzc0JveGVzICogbGV2ZWwucmF0aW9GID09PSBmcmVpZ2h0Qm94ZXMgKiBsZXZlbC5yYXRpb1A7XG5cbiAgaWYgKCFyYXRpb1ZhbGlkKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG9rOiBmYWxzZSxcbiAgICAgIHJlYXNvbjogJ3JhdGlvJyxcbiAgICAgIG1lc3NhZ2U6IGBSQVRJTyBNSVNNQVRDSDogQm9hcmQgc2hvd3MgJHtwYXNzQm94ZXN9OiR7ZnJlaWdodEJveGVzfSwgYnV0IGRpc3BhdGNoIG9yZGVyIHJlcXVpcmVzICR7bGV2ZWwucmF0aW9QfToke2xldmVsLnJhdGlvRn0uYCxcbiAgICAgIHBhc3NUb25zLFxuICAgICAgZnJlaWdodFRvbnMsXG4gICAgICBhY3RpdmVCb3hDb3VudCxcbiAgICB9O1xuICB9XG5cbiAgLy8gMi4gQ2hlY2sgcGVyLWNhciB0b25uYWdlIGNhcFxuICBpZiAobGV2ZWwuY2FyQ2FwICE9PSB1bmRlZmluZWQgJiYgcGVyQm94VmFsdWUgPiBsZXZlbC5jYXJDYXApIHtcbiAgICBjb25zdCBuZWVkZWRTY2FsZSA9XG4gICAgICBsZXZlbC5wcm9ibGVtVHlwZSA9PT0gJ3RvdGFsJ1xuICAgICAgICA/IE1hdGguY2VpbChsZXZlbC5naXZlblZhbHVlIC8gKGxldmVsLmNhckNhcCAqIChsZXZlbC5yYXRpb1AgKyBsZXZlbC5yYXRpb0YpKSlcbiAgICAgICAgOiBNYXRoLmNlaWwobGV2ZWwuZ2l2ZW5WYWx1ZSAvIChsZXZlbC5jYXJDYXAgKiBNYXRoLmFicyhsZXZlbC5yYXRpb0YgLSBsZXZlbC5yYXRpb1ApKSk7XG4gICAgY29uc3Qgc2NhbGVUaXAgPVxuICAgICAgbmVlZGVkU2NhbGUgPiAxXG4gICAgICAgID8gYCBUcnkgc2NhbGluZyAke2xldmVsLnJhdGlvUH06JHtsZXZlbC5yYXRpb0Z9IHVwIHRvICR7bGV2ZWwucmF0aW9QICogbmVlZGVkU2NhbGV9OiR7bGV2ZWwucmF0aW9GICogbmVlZGVkU2NhbGV9IWBcbiAgICAgICAgOiAnJztcbiAgICByZXR1cm4ge1xuICAgICAgb2s6IGZhbHNlLFxuICAgICAgcmVhc29uOiAnY2FwJyxcbiAgICAgIG1lc3NhZ2U6IGBUT05OQUdFIENBUCBFWENFRURFRDogJHtwZXJCb3hWYWx1ZX0gdC9ib3ggZXhjZWVkcyB0aGUgJHtsZXZlbC5jYXJDYXB9IHQgY2FyIGxpbWl0ISR7c2NhbGVUaXB9YCxcbiAgICAgIHBhc3NUb25zLFxuICAgICAgZnJlaWdodFRvbnMsXG4gICAgICBhY3RpdmVCb3hDb3VudCxcbiAgICB9O1xuICB9XG5cbiAgLy8gMy4gQ2hlY2sgdG90YWwgb3IgZGlmZmVyZW5jZSBtYXRjaFxuICBpZiAobGV2ZWwucHJvYmxlbVR5cGUgPT09ICd0b3RhbCcpIHtcbiAgICBjb25zdCBhY3R1YWxUb3RhbCA9IHBhc3NUb25zICsgZnJlaWdodFRvbnM7XG4gICAgaWYgKGFjdHVhbFRvdGFsICE9PSBsZXZlbC5naXZlblZhbHVlKSB7XG4gICAgICBjb25zdCBleGFjdERpdiA9IGxldmVsLmdpdmVuVmFsdWUgLyBhY3RpdmVCb3hDb3VudDtcbiAgICAgIGNvbnN0IGRpdkhpbnQgPSBOdW1iZXIuaXNJbnRlZ2VyKGV4YWN0RGl2KVxuICAgICAgICA/IGAgKCR7YWN0aXZlQm94Q291bnR9IGJveGVzOiB0cnkgJHtsZXZlbC5naXZlblZhbHVlfSBcdTAwRjcgJHthY3RpdmVCb3hDb3VudH0pYFxuICAgICAgICA6ICcnO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICByZWFzb246ICd2YWx1ZScsXG4gICAgICAgIG1lc3NhZ2U6IGBXRUlHSFQgT0ZGIEJBTEFOQ0U6IFRvdGFsIGlzICR7YWN0dWFsVG90YWx9IHQgKCR7YWN0aXZlQm94Q291bnR9IFx1MDBENyAke3BlckJveFZhbHVlfSB0KSwgdGFyZ2V0IGlzICR7bGV2ZWwuZ2l2ZW5WYWx1ZX0gdC4ke2RpdkhpbnR9YCxcbiAgICAgICAgcGFzc1RvbnMsXG4gICAgICAgIGZyZWlnaHRUb25zLFxuICAgICAgICBhY3RpdmVCb3hDb3VudCxcbiAgICAgIH07XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGNvbnN0IGFjdHVhbERpZmYgPVxuICAgICAgbGV2ZWwuaGVhdmllciA9PT0gJ3Bhc3NlbmdlcidcbiAgICAgICAgPyBwYXNzVG9ucyAtIGZyZWlnaHRUb25zXG4gICAgICAgIDogZnJlaWdodFRvbnMgLSBwYXNzVG9ucztcbiAgICBpZiAoYWN0dWFsRGlmZiAhPT0gbGV2ZWwuZ2l2ZW5WYWx1ZSkge1xuICAgICAgY29uc3QgZXhhY3REaXYgPSBhY3RpdmVCb3hDb3VudCA+IDAgPyBsZXZlbC5naXZlblZhbHVlIC8gYWN0aXZlQm94Q291bnQgOiAwO1xuICAgICAgY29uc3QgZGl2SGludCA9XG4gICAgICAgIGFjdGl2ZUJveENvdW50ID4gMCAmJiBOdW1iZXIuaXNJbnRlZ2VyKGV4YWN0RGl2KVxuICAgICAgICAgID8gYCAoJHthY3RpdmVCb3hDb3VudH0gZXh0cmEgYm94ZXM6IHRyeSAke2xldmVsLmdpdmVuVmFsdWV9IFx1MDBGNyAke2FjdGl2ZUJveENvdW50fSlgXG4gICAgICAgICAgOiAnJztcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgcmVhc29uOiAndmFsdWUnLFxuICAgICAgICBtZXNzYWdlOiBgRElGRkVSRU5DRSBPRkYgQkFMQU5DRTogRGlmZmVyZW5jZSBpcyAke2FjdHVhbERpZmZ9IHQgKCR7YWN0aXZlQm94Q291bnR9IFx1MDBENyAke3BlckJveFZhbHVlfSB0KSwgdGFyZ2V0IGlzICR7bGV2ZWwuZ2l2ZW5WYWx1ZX0gdC4ke2RpdkhpbnR9YCxcbiAgICAgICAgcGFzc1RvbnMsXG4gICAgICAgIGZyZWlnaHRUb25zLFxuICAgICAgICBhY3RpdmVCb3hDb3VudCxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBvazogdHJ1ZSxcbiAgICByZWFzb246ICdvaycsXG4gICAgbWVzc2FnZTogYERJU1BBVENIRUQhIFBhc3NlbmdlcjogJHtwYXNzVG9uc30gdCAoJHtwYXNzQm94ZXN9IFx1MDBENyAke3BlckJveFZhbHVlfSB0KSBcdTAwQjcgRnJlaWdodDogJHtmcmVpZ2h0VG9uc30gdCAoJHtmcmVpZ2h0Qm94ZXN9IFx1MDBENyAke3BlckJveFZhbHVlfSB0KS5gLFxuICAgIHBhc3NUb25zLFxuICAgIGZyZWlnaHRUb25zLFxuICAgIGFjdGl2ZUJveENvdW50LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZU1lZGFsKGF0dGVtcHRzOiBudW1iZXIpOiBNZWRhbFRpZXIge1xuICBpZiAoYXR0ZW1wdHMgPD0gMSkgcmV0dXJuICdnb2xkJztcbiAgaWYgKGF0dGVtcHRzID09PSAyKSByZXR1cm4gJ3NpbHZlcic7XG4gIHJldHVybiAnYnJvbnplJztcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG1lZGFsUmFuayh0aWVyOiBNZWRhbFRpZXIpOiBudW1iZXIge1xuICBzd2l0Y2ggKHRpZXIpIHtcbiAgICBjYXNlICdnb2xkJzpcbiAgICAgIHJldHVybiAzO1xuICAgIGNhc2UgJ3NpbHZlcic6XG4gICAgICByZXR1cm4gMjtcbiAgICBjYXNlICdicm9uemUnOlxuICAgICAgcmV0dXJuIDE7XG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiAwO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBtZWRhbFBvaW50cyh0aWVyOiBNZWRhbFRpZXIpOiBudW1iZXIge1xuICBzd2l0Y2ggKHRpZXIpIHtcbiAgICBjYXNlICdnb2xkJzpcbiAgICAgIHJldHVybiAzMDA7XG4gICAgY2FzZSAnc2lsdmVyJzpcbiAgICAgIHJldHVybiAyMDA7XG4gICAgY2FzZSAnYnJvbnplJzpcbiAgICAgIHJldHVybiAxMjA7XG4gICAgZGVmYXVsdDpcbiAgICAgIHJldHVybiAwO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IExFVkVMUywgbWVkYWxSYW5rIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHR5cGUgeyBNZWRhbFRpZXIsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNBVkVfS0VZID0gJ3RhcGVfZGlhZ3JhbV90ZWxlZ3JhcGhfc2F2ZV92MSc7XG5cbmV4cG9ydCBjb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICB1bmxvY2tlZExldmVsSWQ6IDEsXG4gIG1lZGFsczoge30sXG4gIGhpZ2hTY29yZTogMCxcbiAgdG90YWxTY29yZTogMCxcbn07XG5cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkUHJvZ3Jlc3MoKTogUHJvbWlzZTxTYXZlRGF0YT4ge1xuICBjb25zdCByYXcgPSBhd2FpdCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlRGF0YT4gfCBudWxsPihTQVZFX0tFWSwgbnVsbCk7XG4gIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSB7XG4gICAgcmV0dXJuIHsgLi4uREVGQVVMVF9TQVZFLCBtZWRhbHM6IHt9IH07XG4gIH1cblxuICBjb25zdCBtZWRhbHM6IFJlY29yZDxudW1iZXIsIE1lZGFsVGllcj4gPSB7fTtcbiAgaWYgKHJhdy5tZWRhbHMgJiYgdHlwZW9mIHJhdy5tZWRhbHMgPT09ICdvYmplY3QnKSB7XG4gICAgZm9yIChjb25zdCBsdmwgb2YgTEVWRUxTKSB7XG4gICAgICBjb25zdCBtID0gKHJhdy5tZWRhbHMgYXMgUmVjb3JkPHN0cmluZyB8IG51bWJlciwgdW5rbm93bj4pW2x2bC5pZF07XG4gICAgICBpZiAobSA9PT0gJ2dvbGQnIHx8IG0gPT09ICdzaWx2ZXInIHx8IG0gPT09ICdicm9uemUnKSB7XG4gICAgICAgIG1lZGFsc1tsdmwuaWRdID0gbTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCB1bmxvY2tlZExldmVsSWQgPVxuICAgIE51bWJlci5pc0Zpbml0ZShyYXcudW5sb2NrZWRMZXZlbElkKSAmJiAocmF3LnVubG9ja2VkTGV2ZWxJZCBhcyBudW1iZXIpID49IDFcbiAgICAgID8gTWF0aC5taW4oTEVWRUxTLmxlbmd0aCwgTWF0aC5mbG9vcihyYXcudW5sb2NrZWRMZXZlbElkIGFzIG51bWJlcikpXG4gICAgICA6IDE7XG5cbiAgcmV0dXJuIHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIHVubG9ja2VkTGV2ZWxJZCxcbiAgICBtZWRhbHMsXG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCByYXcuaGlnaFNjb3JlIGFzIG51bWJlcikgOiAwLFxuICAgIHRvdGFsU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcudG90YWxTY29yZSkgPyBNYXRoLm1heCgwLCByYXcudG90YWxTY29yZSBhcyBudW1iZXIpIDogMCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RQcm9ncmVzcyhkYXRhOiBTYXZlRGF0YSk6IFByb21pc2U8dm9pZD4ge1xuICBhd2FpdCBzYXZlU3RhdGUoU0FWRV9LRVksIGRhdGEpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYmluZEF1dG9TYXZlKGdldFNuYXBzaG90OiAoKSA9PiBTYXZlRGF0YSk6ICgpID0+IHZvaWQge1xuICByZXR1cm4gcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoeyBbU0FWRV9LRVldOiBnZXRTbmFwc2hvdCgpIH0pLCB7IGludGVydmFsTXM6IDEyMDAwIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmVjb3JkTGV2ZWxDbGVhcihcbiAgc2F2ZTogU2F2ZURhdGEsXG4gIGxldmVsSWQ6IG51bWJlcixcbiAgbWVkYWw6IE1lZGFsVGllcixcbiAgcG9pbnRzRWFybmVkOiBudW1iZXJcbik6IFNhdmVEYXRhIHtcbiAgY29uc3QgcHJldk1lZGFsID0gc2F2ZS5tZWRhbHNbbGV2ZWxJZF0gPz8gJ25vbmUnO1xuICBjb25zdCBiZXN0TWVkYWwgPSBtZWRhbFJhbmsobWVkYWwpID4gbWVkYWxSYW5rKHByZXZNZWRhbCkgPyBtZWRhbCA6IHByZXZNZWRhbDtcbiAgY29uc3QgbmV4dE1lZGFscyA9IHsgLi4uc2F2ZS5tZWRhbHMsIFtsZXZlbElkXTogYmVzdE1lZGFsIH07XG4gIGNvbnN0IG5leHRVbmxvY2tlZCA9IE1hdGgubWluKExFVkVMUy5sZW5ndGgsIE1hdGgubWF4KHNhdmUudW5sb2NrZWRMZXZlbElkLCBsZXZlbElkICsgMSkpO1xuICBjb25zdCBuZXh0VG90YWxTY29yZSA9IHNhdmUudG90YWxTY29yZSArIHBvaW50c0Vhcm5lZDtcbiAgY29uc3QgbmV4dEhpZ2hTY29yZSA9IE1hdGgubWF4KHNhdmUuaGlnaFNjb3JlLCBuZXh0VG90YWxTY29yZSk7XG5cbiAgcmV0dXJuIHtcbiAgICAuLi5zYXZlLFxuICAgIHVubG9ja2VkTGV2ZWxJZDogbmV4dFVubG9ja2VkLFxuICAgIG1lZGFsczogbmV4dE1lZGFscyxcbiAgICB0b3RhbFNjb3JlOiBuZXh0VG90YWxTY29yZSxcbiAgICBoaWdoU2NvcmU6IG5leHRIaWdoU2NvcmUsXG4gIH07XG59XG4iLCAiaW1wb3J0IHtcbiAgTEVWRUxTLFxuICBNQVhfQk9YRVNfUEVSX1JPVyxcbiAgTUFYX1BFUl9CT1hfVE9OUyxcbiAgTUlOX0JPWEVTX1BFUl9ST1csXG4gIE1JTl9QRVJfQk9YX1RPTlMsXG4gIFlBUkRfVVBHUkFERVMsXG4gIGNvbXB1dGVNZWRhbCxcbiAgZXZhbHVhdGVEaXNwYXRjaCxcbiAgbWVkYWxQb2ludHMsXG59IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgVGVsZWdyYXBoQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgRGlzcGF0Y2hTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rpc3BhdGNoU2NlbmUnO1xuaW1wb3J0IHsgcGVyc2lzdFByb2dyZXNzLCByZWNvcmRMZXZlbENsZWFyIH0gZnJvbSAnLi9zdG9yYWdlJztcbmltcG9ydCB0eXBlIHsgQm9hcmRTdGF0ZSwgRGlzcGF0Y2hFdmFsdWF0aW9uLCBNZWRhbFRpZXIsIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjbGFzcyBUZWxlZ3JhcGhDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBzY2VuZTogRGlzcGF0Y2hTY2VuZTtcbiAgcHJpdmF0ZSBhdWRpbzogVGVsZWdyYXBoQXVkaW87XG4gIHByaXZhdGUgc2F2ZTogU2F2ZURhdGE7XG5cbiAgcHVibGljIHN0YXRlOiBCb2FyZFN0YXRlO1xuICBwcml2YXRlIHR5cGVkQnVmZmVyID0gJyc7XG4gIHByaXZhdGUgdHlwZWRUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGVuZGluZ0NsZWFyTW9kYWw6IHtcbiAgICBtZWRhbDogTWVkYWxUaWVyO1xuICAgIHBvaW50czogbnVtYmVyO1xuICAgIHBhc3NUb25zOiBudW1iZXI7XG4gICAgZnJlaWdodFRvbnM6IG51bWJlcjtcbiAgICBwZXJCb3g6IG51bWJlcjtcbiAgICBuZXdVcGdyYWRlTmFtZTogc3RyaW5nIHwgbnVsbDtcbiAgfSB8IG51bGwgPSBudWxsO1xuXG4gIC8vIEdhbWVwYWQgZWRnZS10cmlnZ2VyIHN0YXRlXG4gIHByaXZhdGUgcHJldkdwQnV0dG9uczogYm9vbGVhbltdID0gW107XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXk6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQm90dG9tOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGVhck1vZGFsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSByb3V0ZXNNb2RhbDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBodWRTdG5Db2RlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTdG5OYW1lOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBvcmRlckJhZGdlczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3JkZXJUZXh0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRTY29yZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTWVkYWxzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGZlZWRiYWNrU3RyaXA6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbFBhc3M6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbEZyZWlnaHQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHZhbFRvbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuU3RhbXA6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgY2xlYXJUaXRsZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xlYXJNZWRhbFBpbGw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsZWFyUGFzc1RvbnM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsZWFyRnJlaWdodFRvbnM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNsZWFyUGVyQm94OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGVhclBvaW50czogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2xlYXJVcGdyYWRlQmFubmVyOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjbGVhckVxdWF0aW9uOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhck5leHQ6IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcm91dGVHcmlkOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB1cGdyYWRlc0xpc3Q6IEhUTUxFbGVtZW50O1xuXG4gIGNvbnN0cnVjdG9yKHNjZW5lOiBEaXNwYXRjaFNjZW5lLCBhdWRpbzogVGVsZWdyYXBoQXVkaW8sIGluaXRpYWxTYXZlOiBTYXZlRGF0YSkge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5zYXZlID0gaW5pdGlhbFNhdmU7XG5cbiAgICBjb25zdCBzdGFydElkeCA9IE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCBNYXRoLm1heCgwLCBpbml0aWFsU2F2ZS51bmxvY2tlZExldmVsSWQgLSAxKSk7XG4gICAgdGhpcy5zdGF0ZSA9IHtcbiAgICAgIHNjcmVlbjogJ3RpdGxlJyxcbiAgICAgIGxldmVsSW5kZXg6IHN0YXJ0SWR4LFxuICAgICAgbGV2ZWxJZDogTEVWRUxTW3N0YXJ0SWR4XS5pZCxcbiAgICAgIHBhc3NCb3hlczogMSxcbiAgICAgIGZyZWlnaHRCb3hlczogMSxcbiAgICAgIHBlckJveFZhbHVlOiA1LFxuICAgICAgYXR0ZW1wdHM6IDAsXG4gICAgICBzdGFtcGVkOiBmYWxzZSxcbiAgICAgIGFsYXJtVGltZXI6IDAsXG4gICAgICBzY29yZTogaW5pdGlhbFNhdmUudG90YWxTY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgY2xlYXJlZENvdW50OiBPYmplY3Qua2V5cyhpbml0aWFsU2F2ZS5tZWRhbHMpLmxlbmd0aCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBwYXNzQm94ZXM6IDEsXG4gICAgICAgIGZyZWlnaHRCb3hlczogMSxcbiAgICAgICAgcGVyQm94VmFsdWU6IDUsXG4gICAgICB9LFxuICAgIH07XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICAgIHRoaXMuaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gICAgdGhpcy5odWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgICB0aGlzLmNsZWFyTW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItbW9kYWwnKSE7XG4gICAgdGhpcy5yb3V0ZXNNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyb3V0ZXMtbW9kYWwnKSE7XG5cbiAgICB0aGlzLmh1ZFN0bkNvZGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0bi1jb2RlJykhO1xuICAgIHRoaXMuaHVkU3RuTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RuLW5hbWUnKSE7XG4gICAgdGhpcy5vcmRlckJhZGdlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1iYWRnZXMnKSE7XG4gICAgdGhpcy5vcmRlclRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItdGV4dCcpITtcbiAgICB0aGlzLmh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmh1ZE1lZGFscyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWVkYWxzJykhO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5mZWVkYmFja1N0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLXN0cmlwJykhO1xuICAgIHRoaXMudmFsUGFzcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtcGFzcycpITtcbiAgICB0aGlzLnZhbEZyZWlnaHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWZyZWlnaHQnKSE7XG4gICAgdGhpcy52YWxUb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXRvbicpITtcbiAgICB0aGlzLmJ0blN0YW1wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFtcCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5jbGVhclRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLXRpdGxlJykhO1xuICAgIHRoaXMuY2xlYXJNZWRhbFBpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItbWVkYWwtcGlsbCcpITtcbiAgICB0aGlzLmNsZWFyUGFzc1RvbnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItcGFzcy10b25zJykhO1xuICAgIHRoaXMuY2xlYXJGcmVpZ2h0VG9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGVhci1mcmVpZ2h0LXRvbnMnKSE7XG4gICAgdGhpcy5jbGVhclBlckJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGVhci1wZXItYm94JykhO1xuICAgIHRoaXMuY2xlYXJQb2ludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2xlYXItcG9pbnRzJykhO1xuICAgIHRoaXMuY2xlYXJVcGdyYWRlQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NsZWFyLXVwZ3JhZGUtYmFubmVyJykhO1xuICAgIHRoaXMuY2xlYXJFcXVhdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjbGVhci1lcXVhdGlvbicpITtcbiAgICB0aGlzLmJ0bkNsZWFyTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXItbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5yb3V0ZUdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncm91dGUtZ3JpZCcpITtcbiAgICB0aGlzLnVwZ3JhZGVzTGlzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1cGdyYWRlcy1saXN0JykhO1xuXG4gICAgdGhpcy5zY2VuZS5zZXRDYWxsYmFja3Moe1xuICAgICAgb25DYW52YXNBZGp1c3RQYXNzOiAoZCkgPT4gdGhpcy5hZGp1c3RQYXNzKGQpLFxuICAgICAgb25DYW52YXNBZGp1c3RGcmVpZ2h0OiAoZCkgPT4gdGhpcy5hZGp1c3RGcmVpZ2h0KGQpLFxuICAgICAgb25UcmFpbkRlcGFydGVkOiAoKSA9PiB0aGlzLnNob3dDbGVhck1vZGFsKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVJY29uKCk7XG4gICAgdGhpcy5zY2VuZS5zZXRUaXRsZU1vZGUodHJ1ZSk7XG4gIH1cblxuICBnZXRTYXZlU25hcHNob3QoKTogU2F2ZURhdGEge1xuICAgIHJldHVybiB0aGlzLnNhdmU7XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgY29uc3QgdW5sb2NrID0gKCkgPT4gdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdGl0bGUtcm91dGVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLm9wZW5Sb3V0ZXNNb2RhbCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yb3V0ZXMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMub3BlblJvdXRlc01vZGFsKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJvdXRlcy1jbG9zZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVRpY2soKTtcbiAgICAgIHRoaXMucm91dGVzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUljb24oKTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcGFzcy1taW51cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGp1c3RQYXNzKC0xKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBhc3MtcGx1cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGp1c3RQYXNzKDEpO1xuICAgIH0pO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZnJlaWdodC1taW51cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGp1c3RGcmVpZ2h0KC0xKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWZyZWlnaHQtcGx1cycpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGp1c3RGcmVpZ2h0KDEpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b24tbTUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYWRqdXN0VG9ucygtNSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b24tbTEnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYWRqdXN0VG9ucygtMSk7XG4gICAgfSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi10b24tcDEnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB1bmxvY2soKTtcbiAgICAgIHRoaXMuYWRqdXN0VG9ucygxKTtcbiAgICB9KTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXRvbi1wNScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5hZGp1c3RUb25zKDUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5TdGFtcC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHVubG9jaygpO1xuICAgICAgdGhpcy5zdGFtcCgpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oaW50Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlUaWNrKCk7XG4gICAgICBjb25zdCBsdmwgPSBMRVZFTFNbdGhpcy5zdGF0ZS5sZXZlbEluZGV4XTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soYEJMVUVQUklOVCBISU5UOiAke2x2bC5oaW50VGV4dH1gLCAnbmV1dHJhbCcpO1xuICAgIH0pO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbGVhci1uZXh0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgdGhpcy5jbGVhck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgY29uc3QgbmV4dElkeCA9ICh0aGlzLnN0YXRlLmxldmVsSW5kZXggKyAxKSAlIExFVkVMUy5sZW5ndGg7XG4gICAgICB0aGlzLmxvYWRMZXZlbChuZXh0SWR4KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXItcmVwbGF5Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgdGhpcy5jbGVhck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5zdGF0ZS5sZXZlbEluZGV4KTtcbiAgICB9KTtcblxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXItcm91dGVzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgdGhpcy5jbGVhck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5vcGVuUm91dGVzTW9kYWwoKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB1bmxvY2soKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKCF0aGlzLnJvdXRlc01vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykgdGhpcy5yb3V0ZXNNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMuY2xlYXJNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY2xlYXJNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgICBjb25zdCBuZXh0SWR4ID0gKHRoaXMuc3RhdGUubGV2ZWxJbmRleCArIDEpICUgTEVWRUxTLmxlbmd0aDtcbiAgICAgICAgICB0aGlzLmxvYWRMZXZlbChuZXh0SWR4KTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnN0YXRlLnN0YW1wZWQpIHJldHVybjtcblxuICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkanVzdFRvbnMoMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dEb3duJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWRqdXN0VG9ucygtMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmFkanVzdFRvbnMoNSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuYWRqdXN0VG9ucygtNSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAndycgfHwgZS5rZXkgPT09ICdXJykge1xuICAgICAgICB0aGlzLmFkanVzdFBhc3MoMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAncScgfHwgZS5rZXkgPT09ICdRJykge1xuICAgICAgICB0aGlzLmFkanVzdFBhc3MoLTEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ3MnIHx8IGUua2V5ID09PSAnUycpIHtcbiAgICAgICAgdGhpcy5hZGp1c3RGcmVpZ2h0KDEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ2EnIHx8IGUua2V5ID09PSAnQScpIHtcbiAgICAgICAgdGhpcy5hZGp1c3RGcmVpZ2h0KC0xKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RhbXAoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPj0gJzAnICYmIGUua2V5IDw9ICc5Jykge1xuICAgICAgICB0aGlzLmhhbmRsZURpZ2l0SW5wdXQoZS5rZXkpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0JhY2tzcGFjZScpIHtcbiAgICAgICAgdGhpcy50eXBlZEJ1ZmZlciA9ICcnO1xuICAgICAgICB0aGlzLnNldFBlckJveFZhbHVlKDEpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVEaWdpdElucHV0KGRpZ2l0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnR5cGVkQnVmZmVyID0gKHRoaXMudHlwZWRCdWZmZXIgKyBkaWdpdCkuc2xpY2UoLTIpO1xuICAgIGNvbnN0IG51bSA9IHBhcnNlSW50KHRoaXMudHlwZWRCdWZmZXIsIDEwKTtcbiAgICBpZiAoTnVtYmVyLmlzRmluaXRlKG51bSkgJiYgbnVtID49IE1JTl9QRVJfQk9YX1RPTlMpIHtcbiAgICAgIHRoaXMuc2V0UGVyQm94VmFsdWUoTWF0aC5taW4oTUFYX1BFUl9CT1hfVE9OUywgbnVtKSk7XG4gICAgfVxuICAgIGlmICh0aGlzLnR5cGVkVGltZXIgIT09IG51bGwpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy50eXBlZFRpbWVyKTtcbiAgICB0aGlzLnR5cGVkVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnR5cGVkQnVmZmVyID0gJyc7XG4gICAgfSwgMTEwMCk7XG4gIH1cblxuICBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciA9PT0gJ3VuZGVmaW5lZCcgfHwgIW5hdmlnYXRvci5nZXRHYW1lcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHMoKTtcbiAgICBjb25zdCBncCA9IHBhZHM/LlswXTtcbiAgICBpZiAoIWdwKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiB7XG4gICAgICBjb25zdCBjdXIgPSBCb29sZWFuKGdwLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBwcmV2ID0gQm9vbGVhbih0aGlzLnByZXZHcEJ1dHRvbnNbaWR4XSk7XG4gICAgICByZXR1cm4gY3VyICYmICFwcmV2O1xuICAgIH07XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChwcmVzc2VkKDApIHx8IHByZXNzZWQoOSkpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoIXRoaXMuY2xlYXJNb2RhbC5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICBpZiAocHJlc3NlZCgwKSkge1xuICAgICAgICB0aGlzLmNsZWFyTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMubG9hZExldmVsKCh0aGlzLnN0YXRlLmxldmVsSW5kZXggKyAxKSAlIExFVkVMUy5sZW5ndGgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoIXRoaXMuc3RhdGUuc3RhbXBlZCkge1xuICAgICAgaWYgKHByZXNzZWQoMTIpKSB0aGlzLmFkanVzdFRvbnMoMSk7IC8vIEQtcGFkIFVwXG4gICAgICBpZiAocHJlc3NlZCgxMykpIHRoaXMuYWRqdXN0VG9ucygtMSk7IC8vIEQtcGFkIERvd25cbiAgICAgIGlmIChwcmVzc2VkKDE0KSkgdGhpcy5hZGp1c3RQYXNzKC0xKTsgLy8gRC1wYWQgTGVmdFxuICAgICAgaWYgKHByZXNzZWQoMTUpKSB0aGlzLmFkanVzdFBhc3MoMSk7IC8vIEQtcGFkIFJpZ2h0XG4gICAgICBpZiAocHJlc3NlZCg0KSkgdGhpcy5hZGp1c3RGcmVpZ2h0KC0xKTsgLy8gTEJcbiAgICAgIGlmIChwcmVzc2VkKDUpKSB0aGlzLmFkanVzdEZyZWlnaHQoMSk7IC8vIFJCXG4gICAgICBpZiAocHJlc3NlZCgwKSkgdGhpcy5zdGFtcCgpOyAvLyBBXG4gICAgfVxuXG4gICAgdGhpcy5wcmV2R3BCdXR0b25zID0gZ3AuYnV0dG9ucy5tYXAoKGIpID0+IGIucHJlc3NlZCk7XG4gIH1cblxuICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zY2VuZS5zZXRUaXRsZU1vZGUoZmFsc2UpO1xuICAgIHRoaXMubG9hZExldmVsKHRoaXMuc3RhdGUubGV2ZWxJbmRleCk7XG4gIH1cblxuICBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNhZmVJZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgaW5kZXgpKTtcbiAgICBjb25zdCBsdmwgPSBMRVZFTFNbc2FmZUlkeF07XG4gICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zdGF0ZS5sZXZlbEluZGV4ID0gc2FmZUlkeDtcbiAgICB0aGlzLnN0YXRlLmxldmVsSWQgPSBsdmwuaWQ7XG4gICAgdGhpcy5zdGF0ZS5wYXNzQm94ZXMgPSAxO1xuICAgIHRoaXMuc3RhdGUuZnJlaWdodEJveGVzID0gMTtcbiAgICB0aGlzLnN0YXRlLnBlckJveFZhbHVlID0gNTtcbiAgICB0aGlzLnN0YXRlLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLnN0YXRlLnN0YW1wZWQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YXRlLmFsYXJtVGltZXIgPSAwO1xuICAgIHRoaXMuc3luY1BsYXllck1pcnJvcigpO1xuXG4gICAgdGhpcy5wZW5kaW5nQ2xlYXJNb2RhbCA9IG51bGw7XG4gICAgdGhpcy5jbGVhck1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucm91dGVzTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5idG5TdGFtcC5kaXNhYmxlZCA9IGZhbHNlO1xuXG4gICAgdGhpcy5odWRTdG5Db2RlLnRleHRDb250ZW50ID0gYCR7bHZsLmNvZGV9IC8gMCR7TEVWRUxTLmxlbmd0aH1gO1xuICAgIHRoaXMuaHVkU3RuTmFtZS50ZXh0Q29udGVudCA9IGx2bC5uYW1lO1xuICAgIHRoaXMub3JkZXJUZXh0LmlubmVySFRNTCA9IGx2bC5vcmRlckh0bWw7XG5cbiAgICB0aGlzLm9yZGVyQmFkZ2VzLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IHR5cGVTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgIHR5cGVTcGFuLmNsYXNzTmFtZSA9ICd0eXBlLWJhZGdlJztcbiAgICB0eXBlU3Bhbi50ZXh0Q29udGVudCA9IGx2bC5wcm9ibGVtVHlwZSA9PT0gJ3RvdGFsJyA/ICdLbm93biBUb3RhbCcgOiAnS25vd24gRGlmZmVyZW5jZSc7XG4gICAgdGhpcy5vcmRlckJhZGdlcy5hcHBlbmRDaGlsZCh0eXBlU3Bhbik7XG5cbiAgICBpZiAobHZsLmNhckNhcCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBjb25zdCBjYXBTcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgY2FwU3Bhbi5jbGFzc05hbWUgPSAndHlwZS1iYWRnZSBjYXAnO1xuICAgICAgY2FwU3Bhbi50ZXh0Q29udGVudCA9IGBDYXAgXHUyMjY0ICR7bHZsLmNhckNhcH10L2JveGA7XG4gICAgICB0aGlzLm9yZGVyQmFkZ2VzLmFwcGVuZENoaWxkKGNhcFNwYW4pO1xuICAgIH1cblxuICAgIHRoaXMudXBkYXRlQ291bnRlcnNBbmRTY29yZSgpO1xuICAgIHRoaXMuc2V0RmVlZGJhY2soXG4gICAgICBsdmwucHJvYmxlbVR5cGUgPT09ICd0b3RhbCdcbiAgICAgICAgPyBgTWF0Y2ggcmF0aW8gJHtsdmwucmF0aW9QfToke2x2bC5yYXRpb0Z9LCB0aGVuIGRpdmlkZSAke2x2bC5naXZlblZhbHVlfSB0b25zIGV2ZW5seSBhY3Jvc3MgYWxsIGFjdGl2ZSBib3hlcy5gXG4gICAgICAgIDogYE1hdGNoIHJhdGlvICR7bHZsLnJhdGlvUH06JHtsdmwucmF0aW9GfSwgdGhlbiBkaXZpZGUgJHtsdmwuZ2l2ZW5WYWx1ZX0gdG9ucyBldmVubHkgYWNyb3NzIHRoZSBleHRyYSBib3hlcy5gLFxuICAgICAgJ25ldXRyYWwnXG4gICAgKTtcblxuICAgIHRoaXMuc2NlbmUuc3luY0JvYXJkKGx2bCwgdGhpcy5zdGF0ZS5wYXNzQm94ZXMsIHRoaXMuc3RhdGUuZnJlaWdodEJveGVzLCB0aGlzLnN0YXRlLnBlckJveFZhbHVlLCBmYWxzZSk7XG4gIH1cblxuICBzZXRCb2FyZChwYXNzQm94ZXM6IG51bWJlciwgZnJlaWdodEJveGVzOiBudW1iZXIsIHBlckJveFZhbHVlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBhc3NCb3hlcyA9IE1hdGgubWF4KE1JTl9CT1hFU19QRVJfUk9XLCBNYXRoLm1pbihNQVhfQk9YRVNfUEVSX1JPVywgTWF0aC5yb3VuZChwYXNzQm94ZXMpKSk7XG4gICAgdGhpcy5zdGF0ZS5mcmVpZ2h0Qm94ZXMgPSBNYXRoLm1heChNSU5fQk9YRVNfUEVSX1JPVywgTWF0aC5taW4oTUFYX0JPWEVTX1BFUl9ST1csIE1hdGgucm91bmQoZnJlaWdodEJveGVzKSkpO1xuICAgIHRoaXMuc3RhdGUucGVyQm94VmFsdWUgPSBNYXRoLm1heChNSU5fUEVSX0JPWF9UT05TLCBNYXRoLm1pbihNQVhfUEVSX0JPWF9UT05TLCBNYXRoLnJvdW5kKHBlckJveFZhbHVlKSkpO1xuICAgIHRoaXMuc3luY1BsYXllck1pcnJvcigpO1xuICAgIHRoaXMudXBkYXRlQ291bnRlcnNBbmRTY29yZSgpO1xuICAgIHRoaXMuc2NlbmUuc3luY0JvYXJkKFxuICAgICAgTEVWRUxTW3RoaXMuc3RhdGUubGV2ZWxJbmRleF0sXG4gICAgICB0aGlzLnN0YXRlLnBhc3NCb3hlcyxcbiAgICAgIHRoaXMuc3RhdGUuZnJlaWdodEJveGVzLFxuICAgICAgdGhpcy5zdGF0ZS5wZXJCb3hWYWx1ZSxcbiAgICAgIHRoaXMuc3RhdGUuc3RhbXBlZFxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIGFkanVzdFBhc3MoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnN0YW1wZWQpIHJldHVybjtcbiAgICBjb25zdCBuZXh0ID0gTWF0aC5tYXgoTUlOX0JPWEVTX1BFUl9ST1csIE1hdGgubWluKE1BWF9CT1hFU19QRVJfUk9XLCB0aGlzLnN0YXRlLnBhc3NCb3hlcyArIGRlbHRhKSk7XG4gICAgaWYgKG5leHQgPT09IHRoaXMuc3RhdGUucGFzc0JveGVzKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5wYXNzQm94ZXMgPSBuZXh0O1xuICAgIHRoaXMuc3luY1BsYXllck1pcnJvcigpO1xuICAgIGlmIChkZWx0YSA+IDApIHRoaXMuYXVkaW8ucGxheVNuYXAoKTtcbiAgICBlbHNlIHRoaXMuYXVkaW8ucGxheVJlbW92ZSgpO1xuICAgIHRoaXMudXBkYXRlQ291bnRlcnNBbmRTY29yZSgpO1xuICAgIHRoaXMuc2NlbmUuc3luY0JvYXJkKFxuICAgICAgTEVWRUxTW3RoaXMuc3RhdGUubGV2ZWxJbmRleF0sXG4gICAgICB0aGlzLnN0YXRlLnBhc3NCb3hlcyxcbiAgICAgIHRoaXMuc3RhdGUuZnJlaWdodEJveGVzLFxuICAgICAgdGhpcy5zdGF0ZS5wZXJCb3hWYWx1ZSxcbiAgICAgIGZhbHNlLFxuICAgICAgJ3Bhc3MnXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYWRqdXN0RnJlaWdodChkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc3RhbXBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heChNSU5fQk9YRVNfUEVSX1JPVywgTWF0aC5taW4oTUFYX0JPWEVTX1BFUl9ST1csIHRoaXMuc3RhdGUuZnJlaWdodEJveGVzICsgZGVsdGEpKTtcbiAgICBpZiAobmV4dCA9PT0gdGhpcy5zdGF0ZS5mcmVpZ2h0Qm94ZXMpIHJldHVybjtcbiAgICB0aGlzLnN0YXRlLmZyZWlnaHRCb3hlcyA9IG5leHQ7XG4gICAgdGhpcy5zeW5jUGxheWVyTWlycm9yKCk7XG4gICAgaWYgKGRlbHRhID4gMCkgdGhpcy5hdWRpby5wbGF5U25hcCgpO1xuICAgIGVsc2UgdGhpcy5hdWRpby5wbGF5UmVtb3ZlKCk7XG4gICAgdGhpcy51cGRhdGVDb3VudGVyc0FuZFNjb3JlKCk7XG4gICAgdGhpcy5zY2VuZS5zeW5jQm9hcmQoXG4gICAgICBMRVZFTFNbdGhpcy5zdGF0ZS5sZXZlbEluZGV4XSxcbiAgICAgIHRoaXMuc3RhdGUucGFzc0JveGVzLFxuICAgICAgdGhpcy5zdGF0ZS5mcmVpZ2h0Qm94ZXMsXG4gICAgICB0aGlzLnN0YXRlLnBlckJveFZhbHVlLFxuICAgICAgZmFsc2UsXG4gICAgICAnZnJlaWdodCdcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGp1c3RUb25zKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zdGFtcGVkKSByZXR1cm47XG4gICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KE1JTl9QRVJfQk9YX1RPTlMsIE1hdGgubWluKE1BWF9QRVJfQk9YX1RPTlMsIHRoaXMuc3RhdGUucGVyQm94VmFsdWUgKyBkZWx0YSkpO1xuICAgIHRoaXMuc2V0UGVyQm94VmFsdWUobmV4dCk7XG4gIH1cblxuICBwcml2YXRlIHNldFBlckJveFZhbHVlKHZhbDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHZhbCA9PT0gdGhpcy5zdGF0ZS5wZXJCb3hWYWx1ZSkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUucGVyQm94VmFsdWUgPSB2YWw7XG4gICAgdGhpcy5zeW5jUGxheWVyTWlycm9yKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgIHRoaXMudXBkYXRlQ291bnRlcnNBbmRTY29yZSgpO1xuICAgIHRoaXMuc2NlbmUuc3luY0JvYXJkKFxuICAgICAgTEVWRUxTW3RoaXMuc3RhdGUubGV2ZWxJbmRleF0sXG4gICAgICB0aGlzLnN0YXRlLnBhc3NCb3hlcyxcbiAgICAgIHRoaXMuc3RhdGUuZnJlaWdodEJveGVzLFxuICAgICAgdGhpcy5zdGF0ZS5wZXJCb3hWYWx1ZSxcbiAgICAgIGZhbHNlXG4gICAgKTtcbiAgfVxuXG4gIHN0YW1wKCk6IERpc3BhdGNoRXZhbHVhdGlvbiB7XG4gICAgY29uc3QgbHZsID0gTEVWRUxTW3RoaXMuc3RhdGUubGV2ZWxJbmRleF07XG4gICAgdGhpcy5zdGF0ZS5hdHRlbXB0cyArPSAxO1xuICAgIGNvbnN0IGV2YWxSZXN1bHQgPSBldmFsdWF0ZURpc3BhdGNoKFxuICAgICAgbHZsLFxuICAgICAgdGhpcy5zdGF0ZS5wYXNzQm94ZXMsXG4gICAgICB0aGlzLnN0YXRlLmZyZWlnaHRCb3hlcyxcbiAgICAgIHRoaXMuc3RhdGUucGVyQm94VmFsdWVcbiAgICApO1xuXG4gICAgaWYgKCFldmFsUmVzdWx0Lm9rKSB7XG4gICAgICB0aGlzLnN0YXRlLmFsYXJtVGltZXIgPSAyLjA7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlLbGF4b24oKTtcbiAgICAgIHRoaXMuc2NlbmUudHJpZ2dlckFsYXJtKCk7XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKGBcdTI2QTAgJHtldmFsUmVzdWx0Lm1lc3NhZ2V9YCwgJ2Vycm9yJyk7XG4gICAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIG5hdmlnYXRvci52aWJyYXRlKFs0MCwgMzAsIDQwXSk7XG4gICAgICByZXR1cm4gZXZhbFJlc3VsdDtcbiAgICB9XG5cbiAgICAvLyBTdWNjZXNzIVxuICAgIHRoaXMuc3RhdGUuc3RhbXBlZCA9IHRydWU7XG4gICAgdGhpcy5idG5TdGFtcC5kaXNhYmxlZCA9IHRydWU7XG4gICAgdGhpcy5hdWRpby5wbGF5U3RhbXAoKTtcbiAgICB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB0aGlzLmF1ZGlvLnBsYXlEaXNwYXRjaCgpLCAxNDApO1xuICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoMjUpO1xuXG4gICAgY29uc3QgbWVkYWwgPSBjb21wdXRlTWVkYWwodGhpcy5zdGF0ZS5hdHRlbXB0cyk7XG4gICAgY29uc3QgcG9pbnRzID0gbWVkYWxQb2ludHMobWVkYWwpO1xuICAgIGNvbnN0IHByZXZDbGVhcnMgPSBPYmplY3Qua2V5cyh0aGlzLnNhdmUubWVkYWxzKS5sZW5ndGg7XG4gICAgdGhpcy5zYXZlID0gcmVjb3JkTGV2ZWxDbGVhcih0aGlzLnNhdmUsIGx2bC5pZCwgbWVkYWwsIHBvaW50cyk7XG4gICAgY29uc3QgbmV4dENsZWFycyA9IE9iamVjdC5rZXlzKHRoaXMuc2F2ZS5tZWRhbHMpLmxlbmd0aDtcblxuICAgIGxldCBuZXdVcGdyYWRlTmFtZTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gICAgZm9yIChjb25zdCB1cGcgb2YgWUFSRF9VUEdSQURFUykge1xuICAgICAgaWYgKHByZXZDbGVhcnMgPCB1cGcucmVxdWlyZWRDbGVhcnMgJiYgbmV4dENsZWFycyA+PSB1cGcucmVxdWlyZWRDbGVhcnMpIHtcbiAgICAgICAgbmV3VXBncmFkZU5hbWUgPSB1cGcubmFtZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN0YXRlLnNjb3JlID0gdGhpcy5zYXZlLnRvdGFsU2NvcmU7XG4gICAgdGhpcy5zdGF0ZS5jbGVhcmVkQ291bnQgPSBuZXh0Q2xlYXJzO1xuICAgIHZvaWQgcGVyc2lzdFByb2dyZXNzKHRoaXMuc2F2ZSk7XG5cbiAgICB0aGlzLnVwZGF0ZUNvdW50ZXJzQW5kU2NvcmUoKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrKGBcdTI3MTMgJHtldmFsUmVzdWx0Lm1lc3NhZ2V9YCwgJ3N1Y2Nlc3MnKTtcblxuICAgIHRoaXMucGVuZGluZ0NsZWFyTW9kYWwgPSB7XG4gICAgICBtZWRhbCxcbiAgICAgIHBvaW50cyxcbiAgICAgIHBhc3NUb25zOiBldmFsUmVzdWx0LnBhc3NUb25zLFxuICAgICAgZnJlaWdodFRvbnM6IGV2YWxSZXN1bHQuZnJlaWdodFRvbnMsXG4gICAgICBwZXJCb3g6IHRoaXMuc3RhdGUucGVyQm94VmFsdWUsXG4gICAgICBuZXdVcGdyYWRlTmFtZSxcbiAgICB9O1xuXG4gICAgdGhpcy5zY2VuZS50cmlnZ2VyRGlzcGF0Y2hTdWNjZXNzKCk7XG4gICAgcmV0dXJuIGV2YWxSZXN1bHQ7XG4gIH1cblxuICBwcml2YXRlIHNob3dDbGVhck1vZGFsKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5wZW5kaW5nQ2xlYXJNb2RhbCkgcmV0dXJuO1xuICAgIGNvbnN0IGluZm8gPSB0aGlzLnBlbmRpbmdDbGVhck1vZGFsO1xuICAgIGNvbnN0IGx2bCA9IExFVkVMU1t0aGlzLnN0YXRlLmxldmVsSW5kZXhdO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5TWVkYWwoKTtcblxuICAgIHRoaXMuY2xlYXJUaXRsZS50ZXh0Q29udGVudCA9IGAke2x2bC5jb2RlfSBcdTAwQjcgJHtsdmwubmFtZS50b1VwcGVyQ2FzZSgpfSBDTEVBUkVEIWA7XG4gICAgdGhpcy5jbGVhck1lZGFsUGlsbC50ZXh0Q29udGVudCA9IGAke2luZm8ubWVkYWwudG9VcHBlckNhc2UoKX0gTUVEQUxgO1xuICAgIHRoaXMuY2xlYXJNZWRhbFBpbGwuY2xhc3NOYW1lID0gYG1lZGFsLXBpbGwgbWVkYWwtJHtpbmZvLm1lZGFsfWA7XG4gICAgdGhpcy5jbGVhclBhc3NUb25zLnRleHRDb250ZW50ID0gYCR7aW5mby5wYXNzVG9uc30gdGA7XG4gICAgdGhpcy5jbGVhckZyZWlnaHRUb25zLnRleHRDb250ZW50ID0gYCR7aW5mby5mcmVpZ2h0VG9uc30gdGA7XG4gICAgdGhpcy5jbGVhclBlckJveC50ZXh0Q29udGVudCA9IGAke2luZm8ucGVyQm94fSB0IC8gYm94YDtcbiAgICB0aGlzLmNsZWFyUG9pbnRzLnRleHRDb250ZW50ID0gYCske2luZm8ucG9pbnRzfWA7XG5cbiAgICBpZiAoaW5mby5uZXdVcGdyYWRlTmFtZSkge1xuICAgICAgdGhpcy5jbGVhclVwZ3JhZGVCYW5uZXIudGV4dENvbnRlbnQgPSBgXHUyNjA1IFZJTlRBR0UgWUFSRCBVUEdSQURFIFVOTE9DS0VEOiAke2luZm8ubmV3VXBncmFkZU5hbWV9IWA7XG4gICAgICB0aGlzLmNsZWFyVXBncmFkZUJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jbGVhclVwZ3JhZGVCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgaWYgKGx2bC5wcm9ibGVtVHlwZSA9PT0gJ3RvdGFsJykge1xuICAgICAgdGhpcy5jbGVhckVxdWF0aW9uLnRleHRDb250ZW50ID0gYENoZWNrOiAke2luZm8ucGFzc1RvbnN9IHQgKyAke2luZm8uZnJlaWdodFRvbnN9IHQgPSAke2luZm8ucGFzc1RvbnMgKyBpbmZvLmZyZWlnaHRUb25zfSB0IChyYXRpbyAke3RoaXMuc3RhdGUucGFzc0JveGVzfToke3RoaXMuc3RhdGUuZnJlaWdodEJveGVzfSkuYDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgZGlmZiA9IE1hdGguYWJzKGluZm8uZnJlaWdodFRvbnMgLSBpbmZvLnBhc3NUb25zKTtcbiAgICAgIHRoaXMuY2xlYXJFcXVhdGlvbi50ZXh0Q29udGVudCA9IGBDaGVjazogfCR7aW5mby5mcmVpZ2h0VG9uc30gdCBcdTIyMTIgJHtpbmZvLnBhc3NUb25zfSB0fCA9ICR7ZGlmZn0gdCBkaWZmZXJlbmNlIChyYXRpbyAke3RoaXMuc3RhdGUucGFzc0JveGVzfToke3RoaXMuc3RhdGUuZnJlaWdodEJveGVzfSkuYDtcbiAgICB9XG5cbiAgICBjb25zdCBpc0xhc3QgPSB0aGlzLnN0YXRlLmxldmVsSW5kZXggPT09IExFVkVMUy5sZW5ndGggLSAxO1xuICAgIHRoaXMuYnRuQ2xlYXJOZXh0LnRleHRDb250ZW50ID0gaXNMYXN0ID8gJ1JFUExBWSBGUk9NIFNUTiAwMScgOiAnTkVYVCBST1VURSc7XG4gICAgdGhpcy5jbGVhck1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHJpdmF0ZSBvcGVuUm91dGVzTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5yb3V0ZUdyaWQuaW5uZXJIVE1MID0gJyc7XG4gICAgY29uc3QgY2xlYXJlZENvdW50ID0gT2JqZWN0LmtleXModGhpcy5zYXZlLm1lZGFscykubGVuZ3RoO1xuXG4gICAgTEVWRUxTLmZvckVhY2goKGx2bCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IGx2bC5pZCA8PSB0aGlzLnNhdmUudW5sb2NrZWRMZXZlbElkO1xuICAgICAgY29uc3QgbWVkYWw6IE1lZGFsVGllciA9IHRoaXMuc2F2ZS5tZWRhbHNbbHZsLmlkXSA/PyAnbm9uZSc7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGByb3V0ZS1pdGVtJHtpZHggPT09IHRoaXMuc3RhdGUubGV2ZWxJbmRleCAmJiB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gJyBhY3RpdmUnIDogJyd9YDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9ICF1bmxvY2tlZDtcblxuICAgICAgY29uc3QgbWVkYWxMYWJlbCA9IG1lZGFsID09PSAnbm9uZScgPyAodW5sb2NrZWQgPyAnT1BFTicgOiAnTE9DS0VEJykgOiBtZWRhbC50b1VwcGVyQ2FzZSgpO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInItdG9wXCI+XG4gICAgICAgICAgPHNwYW4+JHtsdmwuY29kZX08L3NwYW4+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJtZWRhbC1waWxsIG1lZGFsLSR7bWVkYWx9XCI+JHttZWRhbExhYmVsfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJyLXRpdGxlXCI+JHtsdmwubmFtZX08L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cInItbWV0YVwiPiR7bHZsLnJhdGlvUH06JHtsdmwucmF0aW9GfSBcdTAwQjcgJHtsdmwucHJvYmxlbVR5cGUgPT09ICd0b3RhbCcgPyAnVG90YWwnIDogJ0RpZmYnfSR7bHZsLmNhckNhcCA/IGAgXHUwMEI3IENhcCAke2x2bC5jYXJDYXB9dGAgOiAnJ308L2Rpdj5cbiAgICAgIGA7XG5cbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5VGljaygpO1xuICAgICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgICB0aGlzLnN0YXRlLmxldmVsSW5kZXggPSBpZHg7XG4gICAgICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmxvYWRMZXZlbChpZHgpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5yb3V0ZUdyaWQuYXBwZW5kQ2hpbGQoYnRuKTtcbiAgICB9KTtcblxuICAgIHRoaXMudXBncmFkZXNMaXN0LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgdXBnIG9mIFlBUkRfVVBHUkFERVMpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gY2xlYXJlZENvdW50ID49IHVwZy5yZXF1aXJlZENsZWFycztcbiAgICAgIGNvbnN0IGRpdiA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgZGl2LmNsYXNzTmFtZSA9IGB1cGdyYWRlLWNoaXAke3VubG9ja2VkID8gJyB1bmxvY2tlZCcgOiAnJ31gO1xuICAgICAgZGl2LmlubmVySFRNTCA9IGA8Yj4ke3VubG9ja2VkID8gJ1x1MjYwNSAnIDogJ1x1RDgzRFx1REQxMiAnfSR7dXBnLm5hbWV9PC9iPiR7dXBnLmRlc2N9YDtcbiAgICAgIHRoaXMudXBncmFkZXNMaXN0LmFwcGVuZENoaWxkKGRpdik7XG4gICAgfVxuXG4gICAgdGhpcy5yb3V0ZXNNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ291bnRlcnNBbmRTY29yZSgpOiB2b2lkIHtcbiAgICB0aGlzLnZhbFBhc3MudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5zdGF0ZS5wYXNzQm94ZXMpO1xuICAgIHRoaXMudmFsRnJlaWdodC50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLnN0YXRlLmZyZWlnaHRCb3hlcyk7XG4gICAgdGhpcy52YWxUb24udGV4dENvbnRlbnQgPSBgJHt0aGlzLnN0YXRlLnBlckJveFZhbHVlfSB0YDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHRoaXMuc3RhdGUuc2NvcmUpO1xuICAgIHRoaXMuaHVkTWVkYWxzLnRleHRDb250ZW50ID0gYCR7T2JqZWN0LmtleXModGhpcy5zYXZlLm1lZGFscykubGVuZ3RofS8ke0xFVkVMUy5sZW5ndGh9YDtcbiAgfVxuXG4gIHByaXZhdGUgc2V0RmVlZGJhY2sobXNnOiBzdHJpbmcsIHRvbmU6ICduZXV0cmFsJyB8ICdlcnJvcicgfCAnc3VjY2VzcycpOiB2b2lkIHtcbiAgICB0aGlzLmZlZWRiYWNrU3RyaXAudGV4dENvbnRlbnQgPSBtc2c7XG4gICAgdGhpcy5mZWVkYmFja1N0cmlwLmNsYXNzTGlzdC5yZW1vdmUoJ2Vycm9yJywgJ3N1Y2Nlc3MnKTtcbiAgICBpZiAodG9uZSAhPT0gJ25ldXRyYWwnKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrU3RyaXAuY2xhc3NMaXN0LmFkZCh0b25lKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVJY29uKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ01VVEUnIDogJ1NGWCc7XG4gIH1cblxuICBwcml2YXRlIHN5bmNQbGF5ZXJNaXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIgPSB7XG4gICAgICBwYXNzQm94ZXM6IHRoaXMuc3RhdGUucGFzc0JveGVzLFxuICAgICAgZnJlaWdodEJveGVzOiB0aGlzLnN0YXRlLmZyZWlnaHRCb3hlcyxcbiAgICAgIHBlckJveFZhbHVlOiB0aGlzLnN0YXRlLnBlckJveFZhbHVlLFxuICAgIH07XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FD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RVI7QUFBQSxJQUNGO0FBRUEsVUFBTSxRQUFRLElBQUksZUFBZTtBQUNqQyxVQUFNLENBQUMsSUFBSSxJQUFJLE1BQU0sUUFBUSxJQUFJLENBQUMsYUFBYSxHQUFHLE1BQU0sUUFBUSxDQUFDLENBQUM7QUFFbEUsVUFBTSxnQkFBZ0IsSUFBSSxjQUFjO0FBRXhDLFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsYUFBYTtBQUFBLElBQ3ZCLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUVELFVBQU0sYUFBYSxJQUFJLG9CQUFvQixlQUFlLE9BQU8sSUFBSTtBQUVyRSxpQkFBYSxNQUFNLFdBQVcsZ0JBQWdCLENBQUM7QUFHL0MsVUFBTSxXQUFXLE1BQU07QUFDckIsaUJBQVcsWUFBWTtBQUN2Qiw0QkFBc0IsUUFBUTtBQUFBLElBQ2hDO0FBQ0EsMEJBQXNCLFFBQVE7QUFHOUIsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLFdBQVc7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5Qix3QkFBYyxRQUFRLEVBQUU7QUFBQSxRQUMxQjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxlQUFlO0FBQUEsTUFDbEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxlQUFlO0FBQUEsTUFDbkM7QUFBQSxNQUNBLFNBQVMsV0FBbUIsY0FBc0IsYUFBcUI7QUFDckUsbUJBQVcsU0FBUyxXQUFXLGNBQWMsV0FBVztBQUFBLE1BQzFEO0FBQUEsTUFDQSxRQUFRO0FBQ04sZUFBTyxXQUFXLE1BQU07QUFBQSxNQUMxQjtBQUFBLE1BQ0EsVUFBVSxPQUFlO0FBQ3ZCLG1CQUFXLFVBQVUsS0FBSztBQUFBLE1BQzVCO0FBQUEsTUFDQSxZQUFZO0FBQ1YsbUJBQVcsVUFBVTtBQUFBLE1BQ3ZCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
