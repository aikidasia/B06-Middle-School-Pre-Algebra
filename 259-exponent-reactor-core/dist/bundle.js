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

  // ../tmp/pf-build-phaser-shim-GySYKC/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-GySYKC/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/bgm_reactor.mp3",
    dial_click: "assets/audio/dial_click.wav",
    resonance_chime: "assets/audio/resonance_chime.wav",
    turbine_stall: "assets/audio/turbine_stall.wav",
    error_buzz: "assets/audio/error_buzz.wav",
    amber_pulse: "assets/audio/amber_pulse.wav",
    steam_hiss: "assets/audio/steam_hiss.wav",
    cooling_whoosh: "assets/audio/cooling_whoosh.wav",
    overdrive_boost: "assets/audio/overdrive_boost.wav",
    magnetic_drift: "assets/audio/magnetic_drift.wav",
    gameover_shutdown: "assets/audio/gameover_shutdown.wav"
  };
  var ReactorAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "exponent_reactor_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 450 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/ReactorScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/challenges.ts
  var ALLOWED_PRIMES = [2, 3, 5, 7];
  var MIN_BASE = 1;
  var MAX_BASE = 10;
  var MIN_EXP = 0;
  var MAX_EXP = 6;
  var STAGE1_EXPONENTS = [
    [2, 4],
    // 16 (classic 2^4 vs 2x4=8)
    [2, 3],
    // 8
    [3, 2],
    // 9
    [3, 3],
    // 27
    [5, 2],
    // 25
    [4, 2],
    // 16
    [2, 5]
    // 32
  ];
  var STAGE2_EXPONENTS = [
    [3, 4],
    // 81
    [4, 3],
    // 64
    [5, 3],
    // 125
    [6, 2],
    // 36
    [7, 2],
    // 49
    [2, 6],
    // 64
    [10, 2],
    // 100
    [8, 2]
    // 64
  ];
  var STAGE3_EXPONENTS = [
    [10, 3],
    // 1000
    [6, 3],
    // 216
    [3, 5],
    // 243
    [4, 4],
    // 256
    [7, 3],
    // 343
    [5, 4],
    // 625
    [9, 2],
    // 81
    [8, 3],
    // 512
    [9, 3]
    // 729
  ];
  var PRIME_POOLS_2 = [
    [{ base: 2, exp: 2 }, { base: 3, exp: 3 }],
    // 2×2×3×3×3 = 108
    [{ base: 2, exp: 3 }, { base: 3, exp: 2 }],
    // 2×2×2×3×3 = 72
    [{ base: 2, exp: 2 }, { base: 5, exp: 2 }],
    // 2×2×5×5 = 100
    [{ base: 2, exp: 3 }, { base: 5, exp: 2 }],
    // 2×2×2×5×5 = 200
    [{ base: 3, exp: 2 }, { base: 5, exp: 2 }],
    // 3×3×5×5 = 225
    [{ base: 2, exp: 4 }, { base: 3, exp: 2 }],
    // 144
    [{ base: 2, exp: 2 }, { base: 7, exp: 2 }],
    // 196
    [{ base: 3, exp: 3 }, { base: 5, exp: 2 }],
    // 675
    [{ base: 2, exp: 3 }, { base: 7, exp: 2 }]
    // 392
  ];
  var PRIME_POOLS_3 = [
    [{ base: 2, exp: 2 }, { base: 3, exp: 2 }, { base: 5, exp: 1 }],
    // 180
    [{ base: 2, exp: 3 }, { base: 3, exp: 1 }, { base: 5, exp: 2 }],
    // 600
    [{ base: 2, exp: 2 }, { base: 3, exp: 3 }, { base: 5, exp: 1 }],
    // 540
    [{ base: 2, exp: 1 }, { base: 3, exp: 2 }, { base: 7, exp: 2 }],
    // 882
    [{ base: 2, exp: 2 }, { base: 5, exp: 2 }, { base: 7, exp: 1 }]
    // 700
  ];
  function evalPower(base, exp) {
    return Math.pow(base, exp);
  }
  function toSuperscript(n) {
    const map = {
      "0": "\u2070",
      "1": "\xB9",
      "2": "\xB2",
      "3": "\xB3",
      "4": "\u2074",
      "5": "\u2075",
      "6": "\u2076",
      "7": "\u2077",
      "8": "\u2078",
      "9": "\u2079"
    };
    return String(n).split("").map((ch) => map[ch] ?? ch).join("");
  }
  function formatExpanded(base, exp) {
    if (exp === 0) return "1";
    if (exp === 1) return String(base);
    return Array(exp).fill(String(base)).join(" \xD7 ");
  }
  function makeExponentChallenge(base, exp, allowExpOneOrZero = false) {
    const target = evalPower(base, exp);
    const hintText = allowExpOneOrZero ? "Any non-zero base to the 0 power equals 1" : "Dial Base ^ Exponent";
    return {
      mode: "exponent",
      target,
      allowExpOneOrZero,
      hintText,
      canonicalBase: base,
      canonicalExp: exp
    };
  }
  function makePrimeChallenge(terms) {
    const factors = [];
    let product = 1;
    for (const t of terms) {
      for (let i = 0; i < t.exp; i++) {
        factors.push(t.base);
        product *= t.base;
      }
    }
    return {
      mode: "prime",
      factors,
      terms: terms.map((t) => ({ ...t })),
      product,
      slotCount: terms.length
    };
  }
  function generateChallenge(checksCleared, prevTarget) {
    if (checksCleared === 0) {
      return makeExponentChallenge(2, 4, false);
    }
    if (checksCleared === 1) {
      return makeExponentChallenge(3, 3, false);
    }
    if (checksCleared === 2) {
      return makePrimeChallenge([
        { base: 2, exp: 2 },
        { base: 3, exp: 3 }
      ]);
    }
    const stage = Math.floor(checksCleared / 3) + 1;
    const wantPrime = checksCleared % 2 === 0;
    if (wantPrime) {
      const pool2 = stage >= 4 && checksCleared % 4 === 0 ? PRIME_POOLS_3 : PRIME_POOLS_2;
      for (let attempt = 0; attempt < 8; attempt++) {
        const pick = pool2[Math.floor(Math.random() * pool2.length)];
        const ch = makePrimeChallenge(pick);
        if (ch.product !== prevTarget) return ch;
      }
      return makePrimeChallenge(pool2[0]);
    }
    if (stage >= 3 && checksCleared % 7 === 0 && prevTarget !== 1) {
      return makeExponentChallenge(5, 0, true);
    }
    const pool = stage <= 1 ? STAGE1_EXPONENTS : stage === 2 ? STAGE2_EXPONENTS : [...STAGE2_EXPONENTS, ...STAGE3_EXPONENTS];
    for (let attempt = 0; attempt < 10; attempt++) {
      const [b2, e2] = pool[Math.floor(Math.random() * pool.length)];
      if (evalPower(b2, e2) !== prevTarget) {
        return makeExponentChallenge(b2, e2, false);
      }
    }
    const [b, e] = pool[0];
    return makeExponentChallenge(b, e, false);
  }
  function evaluateExponentSubmission(challenge, base, exp) {
    const actual = evalPower(base, exp);
    const multValue = base * exp;
    if (actual !== challenge.target && multValue === challenge.target && exp >= 2) {
      return {
        status: "mult_trap",
        message: `TURBINE STALL! ${base}${toSuperscript(exp)} = ${formatExpanded(base, exp)} = ${actual}, not ${base} \xD7 ${exp} = ${multValue}!`
      };
    }
    if (actual === challenge.target) {
      if (!challenge.allowExpOneOrZero && exp === 1 && challenge.target > 1) {
        return {
          status: "exp_one_hint",
          message: `AMPLIFY WITH EXPONENT \u2265 2 (don't just use ${base}\xB9 = ${base})`
        };
      }
      return {
        status: "correct",
        message: `RESONANCE LOCKED! ${base}${toSuperscript(exp)} = ${actual} MW`
      };
    }
    if (actual < challenge.target) {
      return {
        status: "too_low",
        message: `OUTPUT ${base}${toSuperscript(exp)} = ${actual} MW \u2014 TOO LOW (Need ${challenge.target} MW)`
      };
    }
    return {
      status: "too_high",
      message: `OUTPUT ${base}${toSuperscript(exp)} = ${actual} MW \u2014 TOO HIGH (Need ${challenge.target} MW)`
    };
  }
  function evaluatePrimeSubmission(challenge, slots) {
    const targetMap = /* @__PURE__ */ new Map();
    for (const t of challenge.terms) {
      targetMap.set(t.base, (targetMap.get(t.base) ?? 0) + t.exp);
    }
    const playerMap = /* @__PURE__ */ new Map();
    let playerProduct = 1;
    for (const s of slots) {
      playerMap.set(s.base, (playerMap.get(s.base) ?? 0) + s.exp);
      playerProduct *= evalPower(s.base, s.exp);
    }
    if (playerMap.size === targetMap.size) {
      let allMatch = true;
      for (const [b, e] of targetMap.entries()) {
        if (playerMap.get(b) !== e) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        const expr = challenge.terms.map((t) => `${t.base}${toSuperscript(t.exp)}`).join(" \xD7 ");
        return {
          status: "correct",
          message: `STREAM COMPRESSED! ${expr} = ${challenge.product}`
        };
      }
    }
    for (const s of slots) {
      const targetExp = targetMap.get(s.base);
      if (targetExp && s.exp === s.base * targetExp) {
        return {
          status: "mult_trap",
          message: `TURBINE STALL! Count how many ${s.base}s appear (${targetExp}), don't multiply ${s.base}\xD7${targetExp}!`
        };
      }
    }
    for (const [b, e] of targetMap.entries()) {
      const got = playerMap.get(b) ?? 0;
      if (got === 0) {
        return {
          status: "wrong",
          message: `MISSING PRIME BASE ${b} \u2014 check each factor in the stream!`
        };
      }
      if (got !== e) {
        return {
          status: "wrong",
          message: `COUNT PRIME ${b} AGAIN \u2014 stream has ${e} factor${e > 1 ? "s" : ""} of ${b}, not ${got}`
        };
      }
    }
    return {
      status: "wrong",
      message: `STREAM MISMATCH (${playerProduct} \u2260 ${challenge.product}) \u2014 check prime bases & exponents`
    };
  }

  // src/ReactorScene.ts
  var PRIME_COLORS = {
    2: 2287359,
    3: 3732148,
    5: 16762941,
    7: 12616956
  };
  var ReactorScene = class extends import_phaser.default.Scene {
    bg;
    coreSprite;
    leftLens;
    rightLens;
    warnGfx;
    fxGfx;
    treeGfx;
    treeLabels = [];
    callouts = [];
    steamPuffs = [];
    sparks = [];
    arcs = [];
    stateGetter = null;
    onReadyCallback = null;
    elapsed = 0;
    turbineAngle = 0;
    turbineSpeed = 0.85;
    pulseRingRadius = 0;
    pulseRingAlpha = 0;
    lensFlash = 0;
    lastTreeSignature = "";
    steamEmitAcc = 0;
    arcEmitAcc = 0;
    constructor() {
      super({ key: "ReactorScene" });
    }
    bindExternal(getState, onReady) {
      this.stateGetter = getState;
      this.onReadyCallback = onReady;
    }
    preload() {
      this.load.image("reactor_chamber", "assets/backgrounds/reactor_chamber.png");
      this.load.image("reactor_core", "assets/sprites/reactor_core.png");
      this.load.image("crystal_lens", "assets/sprites/crystal_lens.png");
    }
    create() {
      this.elapsed = 0;
      this.turbineAngle = 0;
      this.turbineSpeed = 0.85;
      this.pulseRingRadius = 0;
      this.pulseRingAlpha = 0;
      this.lensFlash = 0;
      this.lastTreeSignature = "";
      this.steamPuffs = [];
      this.sparks = [];
      this.arcs = [];
      this.treeLabels = [];
      this.callouts = [];
      this.bg = this.add.image(0, 0, "reactor_chamber").setOrigin(0.5, 0.5).setDepth(0);
      this.coreSprite = this.add.image(0, 0, "reactor_core").setOrigin(0.5, 0.679).setDepth(2).setAlpha(0.52);
      this.leftLens = this.add.image(0, 0, "crystal_lens").setOrigin(0.5, 0.5).setDepth(3);
      this.rightLens = this.add.image(0, 0, "crystal_lens").setOrigin(0.5, 0.5).setDepth(3);
      this.warnGfx = this.add.graphics().setDepth(4);
      this.treeGfx = this.add.graphics().setDepth(5);
      this.fxGfx = this.add.graphics().setDepth(8);
      this.layout(this.scale.width, this.scale.height);
      const onResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
        this.lastTreeSignature = "";
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        this.clearTreeLabels();
        for (const c of this.callouts) c.text.destroy();
        this.callouts = [];
      });
      this.onReadyCallback?.();
    }
    getBayBounds() {
      const w = this.scale.width;
      const h = this.scale.height;
      const compact = h < 500;
      const top = compact ? 124 : Math.max(156, h * 0.23);
      const bottom = h - (compact ? 90 : Math.max(118, h * 0.18));
      const left = Math.max(70, w * 0.14);
      const right = w - Math.max(70, w * 0.14);
      return {
        cx: w * 0.5,
        cy: (top + bottom) * 0.5,
        left,
        right,
        top,
        bottom,
        width: Math.max(200, right - left),
        height: Math.max(110, bottom - top)
      };
    }
    layout(w, h) {
      if (!this.bg) return;
      const tex = this.textures.get("reactor_chamber").getSourceImage();
      const bw = tex?.width || 2048;
      const bh = tex?.height || 1024;
      const scale = Math.max(w / bw, h / bh);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(scale);
      const bay = this.getBayBounds();
      const coreScale = import_phaser.default.Math.Clamp(Math.min(bay.width, bay.height) / 420, 0.24, 0.68);
      this.coreSprite.setPosition(bay.cx, bay.cy).setScale(coreScale);
      const lensScale = import_phaser.default.Math.Clamp(Math.min(w, h) / 1450, 0.22, 0.44);
      const lensInset = Math.max(44, w * 0.085);
      this.leftLens.setPosition(lensInset, bay.cy).setScale(lensScale);
      this.rightLens.setPosition(w - lensInset, bay.cy).setScale(lensScale);
    }
    triggerDialPulse() {
      this.lensFlash = 1;
      this.lastTreeSignature = "";
    }
    triggerResonance(scoreGain, coolAmount, overdrive) {
      const bay = this.getBayBounds();
      this.pulseRingRadius = 28;
      this.pulseRingAlpha = 1;
      this.turbineSpeed = Math.min(4.2, 1.4 + overdrive * 0.65);
      this.lensFlash = 1.2;
      for (let i = 0; i < 26; i++) {
        const a = Math.PI * 2 * i / 26 + (Math.random() - 0.5) * 0.2;
        const spd = 90 + Math.random() * 190;
        this.sparks.push({
          x: bay.cx,
          y: bay.cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color: i % 3 === 0 ? 3076772 : 2287359,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.35
        });
      }
      this.spawnCallout(
        bay.cx,
        bay.cy - 24,
        `+${scoreGain}${overdrive > 1 ? ` (\xD7${overdrive} OVERDRIVE!)` : ""}`,
        "#7fffe0",
        22
      );
      this.spawnCallout(
        bay.cx,
        bay.cy + 8,
        `COOLING -${coolAmount}%`,
        "#7ef2ff",
        15
      );
    }
    triggerTurbineStall() {
      const bay = this.getBayBounds();
      this.turbineSpeed = 0.02;
      this.cameras.main.shake(260, 8e-3);
      this.spawnGridArc(16729943);
      this.spawnGridArc(16755229);
      for (let i = 0; i < 20; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 160;
        this.sparks.push({
          x: bay.cx,
          y: bay.cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 30,
          color: i % 2 === 0 ? 16755229 : 16729943,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3
        });
      }
      this.spawnCallout(bay.cx, bay.cy - 18, "TURBINE STALL!", "#ff6b7a", 22);
    }
    triggerMismatch() {
      const bay = this.getBayBounds();
      this.cameras.main.shake(150, 4e-3);
      this.spawnGridArc(16755229);
      this.spawnCallout(bay.cx, bay.cy - 18, "HEAT SPIKE!", "#ffbe4d", 18);
    }
    triggerMagneticDrift(label) {
      const bay = this.getBayBounds();
      this.spawnGridArc(16755229);
      this.spawnGridArc(2287359);
      this.spawnCallout(bay.cx, bay.top + 26, `MAGNETIC DRIFT: ${label}`, "#ffcb57", 16);
    }
    spawnCallout(x, y, msg, color, fontSize) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${fontSize}px`,
        fontStyle: "bold",
        color,
        stroke: "#050c18",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(12);
      this.callouts.push({
        text: txt,
        vy: -36,
        life: 0,
        maxLife: 1.25
      });
    }
    spawnGridArc(color) {
      const bay = this.getBayBounds();
      const horizontal = Math.random() > 0.35;
      const pts = [];
      const steps = 8;
      if (horizontal) {
        const yBase = bay.top + Math.random() * bay.height;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          pts.push({
            x: import_phaser.default.Math.Linear(bay.left - 24, bay.right + 24, t),
            y: yBase + (i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 44)
          });
        }
      } else {
        const xBase = bay.left + Math.random() * bay.width;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          pts.push({
            x: xBase + (i === 0 || i === steps ? 0 : (Math.random() - 0.5) * 44),
            y: import_phaser.default.Math.Linear(bay.top, bay.bottom, t)
          });
        }
      }
      this.arcs.push({ points: pts, color, life: 0, maxLife: 0.24 });
    }
    clearTreeLabels() {
      for (const lbl of this.treeLabels) lbl.destroy();
      this.treeLabels = [];
    }
    addTreeLabel(x, y, str, size, color, bgColor) {
      const txt = this.add.text(x, y, str, {
        fontFamily: '"Space Mono", monospace',
        fontSize: `${size}px`,
        fontStyle: "bold",
        color,
        backgroundColor: bgColor,
        padding: bgColor ? { x: 6, y: 2 } : void 0,
        stroke: "#040a14",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(7);
      this.treeLabels.push(txt);
    }
    stepVisuals(dt) {
      const state = this.stateGetter?.();
      if (!state) return;
      this.elapsed += dt;
      const w = this.scale.width;
      const h = this.scale.height;
      const bay = this.getBayBounds();
      const targetSpeed = state.screen === "gameover" ? 0.04 : state.stallTimer > 0 ? 0.03 : 0.75 + state.overdrive * 0.35;
      this.turbineSpeed = import_phaser.default.Math.Linear(this.turbineSpeed, targetSpeed, Math.min(1, dt * 3.5));
      this.turbineAngle += this.turbineSpeed * dt;
      this.coreSprite.setRotation(this.turbineAngle * 0.45);
      if (state.stallTimer > 0 || state.heat > 85) {
        const flash = Math.sin(this.elapsed * 24) > 0;
        this.coreSprite.setTint(flash ? 16734810 : 16755229);
      } else if (state.resonanceTimer > 0) {
        this.coreSprite.setTint(8454120);
      } else {
        this.coreSprite.clearTint();
      }
      this.lensFlash = Math.max(0, this.lensFlash - dt * 2.4);
      const lensBaseScale = import_phaser.default.Math.Clamp(Math.min(w, h) / 1450, 0.22, 0.44);
      const lPulse = 1 + this.lensFlash * 0.14 + Math.sin(this.elapsed * 3) * 0.02;
      this.leftLens.setScale(lensBaseScale * lPulse).setRotation(this.elapsed * 0.25);
      this.rightLens.setScale(lensBaseScale * lPulse).setRotation(-this.elapsed * 0.25);
      this.drawWarningPanelsAndBeams(state, w, h, bay);
      const sig = this.computeTreeSignature(state, w, h);
      if (sig !== this.lastTreeSignature) {
        this.lastTreeSignature = sig;
        this.drawMathVisualization(state, bay);
      }
      if (state.screen === "playing" && state.heat > 50) {
        const rate = import_phaser.default.Math.Linear(1.8, 7.5, (state.heat - 50) / 50);
        this.steamEmitAcc += dt * rate;
        while (this.steamEmitAcc >= 1) {
          this.steamEmitAcc -= 1;
          const ventX = Math.random() < 0.33 ? w * 0.2 : Math.random() < 0.5 ? w * 0.5 : w * 0.8;
          this.steamPuffs.push({
            x: ventX + (Math.random() - 0.5) * 60,
            y: h - 18,
            vx: (Math.random() - 0.5) * 26,
            vy: -(65 + Math.random() * 65),
            r: 10 + Math.random() * 14,
            alpha: 0.42,
            life: 0,
            maxLife: 1 + Math.random() * 0.6
          });
        }
      }
      if (state.screen === "playing" && state.heat > 70) {
        const arcRate = import_phaser.default.Math.Linear(0.7, 3.2, (state.heat - 70) / 30);
        this.arcEmitAcc += dt * arcRate;
        if (this.arcEmitAcc >= 1) {
          this.arcEmitAcc = 0;
          this.spawnGridArc(state.heat > 84 ? 16729943 : 16755229);
        }
      }
      this.updateAndDrawFx(dt, bay);
    }
    computeTreeSignature(state, w, h) {
      if (state.challenge.mode === "exponent") {
        return `exp|${w}x${h}|${state.base}^${state.exp}|t=${state.challenge.target}|s=${state.screen}`;
      }
      const slots = state.primeSlots.map((s) => `${s.base}^${s.exp}`).join(",");
      return `prm|${w}x${h}|${state.challenge.factors.join("*")}|${slots}|s=${state.screen}`;
    }
    drawWarningPanelsAndBeams(state, w, h, bay) {
      this.warnGfx.clear();
      this.warnGfx.fillStyle(330776, 0.52);
      this.warnGfx.fillRoundedRect(
        bay.left - 10,
        bay.top - 8,
        bay.width + 20,
        bay.height + 16,
        14
      );
      this.warnGfx.lineStyle(1.5, 2287359, 0.25 + this.lensFlash * 0.35);
      this.warnGfx.strokeRoundedRect(
        bay.left - 10,
        bay.top - 8,
        bay.width + 20,
        bay.height + 16,
        14
      );
      const beamAlpha = 0.16 + this.lensFlash * 0.38;
      const beamColor = state.stallTimer > 0 ? 16734810 : 2287359;
      this.warnGfx.lineStyle(3 + this.lensFlash * 4, beamColor, beamAlpha);
      this.warnGfx.beginPath();
      this.warnGfx.moveTo(this.leftLens.x + 18, this.leftLens.y);
      this.warnGfx.lineTo(bay.left, bay.cy);
      this.warnGfx.moveTo(this.rightLens.x - 18, this.rightLens.y);
      this.warnGfx.lineTo(bay.right, bay.cy);
      this.warnGfx.strokePath();
      const heatNorm = import_phaser.default.Math.Clamp(state.heat / 100, 0, 1);
      const pulseFreq = 1.4 + heatNorm * 6.8;
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * Math.PI * 2 * pulseFreq);
      const panelAlpha = state.heat < 35 ? 0.08 + pulse * 0.05 : import_phaser.default.Math.Linear(0.18, 0.85, (state.heat - 35) / 65) * (0.45 + 0.55 * pulse);
      const panelColor = state.heat > 82 ? 16729943 : 16755229;
      const stripW = Math.max(12, Math.min(24, w * 0.02));
      const stripTop = bay.top;
      const stripH = bay.height;
      const segCount = 6;
      const segGap = 8;
      const segH = (stripH - segGap * (segCount - 1)) / segCount;
      for (let side = 0; side < 2; side++) {
        const sx = side === 0 ? 10 : w - 10 - stripW;
        this.warnGfx.fillStyle(panelColor, panelAlpha * 0.25);
        this.warnGfx.fillRoundedRect(sx - 4, stripTop - 4, stripW + 8, stripH + 8, 6);
        for (let i = 0; i < segCount; i++) {
          const sy = stripTop + i * (segH + segGap);
          const lit = (segCount - i) / segCount <= heatNorm + 0.16;
          this.warnGfx.fillStyle(panelColor, lit ? panelAlpha : 0.08);
          this.warnGfx.fillRoundedRect(sx, sy, stripW, segH, 3);
        }
      }
    }
    drawMathVisualization(state, bay) {
      this.treeGfx.clear();
      this.clearTreeLabels();
      if (state.challenge.mode === "exponent") {
        this.drawBranchingTree(state.base, state.exp, bay);
      } else {
        this.drawPrimeStream(state, bay);
      }
    }
    drawBranchingTree(base, exp, bay) {
      const compact = bay.height < 185;
      const total = evalPower(base, exp);
      if (exp === 0) {
        this.treeGfx.fillStyle(2287359, 0.22);
        this.treeGfx.fillCircle(bay.cx, bay.cy, compact ? 28 : 38);
        this.treeGfx.lineStyle(3, 8321023, 0.95);
        this.treeGfx.strokeCircle(bay.cx, bay.cy, compact ? 28 : 38);
        this.addTreeLabel(
          bay.cx,
          bay.cy,
          `${base}\u2070 = 1`,
          compact ? 16 : 22,
          "#ffffff"
        );
        this.addTreeLabel(
          bay.cx,
          bay.cy + (compact ? 42 : 56),
          "ZERO POWER = UNITY (1)",
          compact ? 11 : 13,
          "#9df7ff"
        );
        return;
      }
      const stages = exp;
      const padX = Math.min(72, bay.width * 0.11);
      const usableW = bay.width - padX * 2;
      const usableH = bay.height - (compact ? 48 : 66);
      const topY = bay.top + (compact ? 18 : 24);
      const fullExactTree = total <= 16 && base >= 2 && exp >= 2;
      const stageXs = [];
      for (let s = 0; s < stages; s++) {
        const t = stages === 1 ? 0.5 : s / (stages - 1);
        stageXs.push(bay.left + padX + t * usableW);
      }
      const stageNodes = [];
      for (let s = 0; s < stages; s++) {
        const stageVal = evalPower(base, s + 1);
        const count = fullExactTree ? stageVal : Math.min(stageVal, s === 0 ? Math.min(base, 4) : Math.min(10, 2 + s * 2));
        const nodes = [];
        for (let i = 0; i < count; i++) {
          const y = count === 1 ? topY + usableH * 0.5 : topY + (i + 0.5) / count * usableH;
          nodes.push({ x: stageXs[s], y });
        }
        stageNodes.push(nodes);
      }
      for (let s = 0; s < stages - 1; s++) {
        const parents = stageNodes[s];
        const children = stageNodes[s + 1];
        for (let ci = 0; ci < children.length; ci++) {
          const pi = fullExactTree ? Math.floor(ci / base) : Math.floor(ci / children.length * parents.length);
          const p = parents[Math.min(pi, parents.length - 1)];
          const c = children[ci];
          this.treeGfx.lineStyle(5, 2287359, 0.18);
          this.treeGfx.beginPath();
          this.treeGfx.moveTo(p.x, p.y);
          this.treeGfx.lineTo(c.x, c.y);
          this.treeGfx.strokePath();
          this.treeGfx.lineStyle(1.8, 9369855, 0.78);
          this.treeGfx.beginPath();
          this.treeGfx.moveTo(p.x, p.y);
          this.treeGfx.lineTo(c.x, c.y);
          this.treeGfx.strokePath();
        }
        const midX = (stageXs[s] + stageXs[s + 1]) * 0.5;
        this.addTreeLabel(
          midX,
          bay.top + (compact ? 10 : 14),
          `\xD7${base}`,
          compact ? 11 : 13,
          "#9df7ff",
          "rgba(8, 28, 52, 0.85)"
        );
      }
      for (let s = 0; s < stages; s++) {
        const nodes = stageNodes[s];
        const isLast = s === stages - 1;
        const r = fullExactTree ? import_phaser.default.Math.Clamp(usableH / (nodes.length * 2.5), compact ? 4.5 : 6, compact ? 11 : 15) : compact ? 7 : 9;
        for (const n of nodes) {
          this.treeGfx.fillStyle(2287359, isLast ? 0.34 : 0.22);
          this.treeGfx.fillCircle(n.x, n.y, r * 1.65);
          this.treeGfx.fillStyle(isLast ? 11205631 : 2287359, 0.95);
          this.treeGfx.beginPath();
          this.treeGfx.moveTo(n.x, n.y - r);
          this.treeGfx.lineTo(n.x + r * 0.82, n.y);
          this.treeGfx.lineTo(n.x, n.y + r);
          this.treeGfx.lineTo(n.x - r * 0.82, n.y);
          this.treeGfx.closePath();
          this.treeGfx.fillPath();
        }
        const stageVal = evalPower(base, s + 1);
        const labelY = bay.bottom - (compact ? 12 : 16);
        this.addTreeLabel(
          stageXs[s],
          labelY,
          `${base}${toSuperscript(s + 1)}=${stageVal}`,
          compact ? 11 : 14,
          isLast ? "#ffffff" : "#9df7ff",
          isLast ? "rgba(14, 72, 98, 0.92)" : "rgba(8, 20, 38, 0.85)"
        );
      }
    }
    drawPrimeStream(state, bay) {
      if (state.challenge.mode !== "prime") return;
      const factors = state.challenge.factors;
      const compact = bay.height < 185;
      const dialedMap = /* @__PURE__ */ new Map();
      for (const sl of state.primeSlots) {
        dialedMap.set(sl.base, (dialedMap.get(sl.base) ?? 0) + sl.exp);
      }
      const targetMap = /* @__PURE__ */ new Map();
      for (const t of state.challenge.terms) {
        targetMap.set(t.base, t.exp);
      }
      const n = factors.length;
      const padX = Math.min(64, bay.width * 0.09);
      const spanW = bay.width - padX * 2;
      const nodeR = import_phaser.default.Math.Clamp(spanW / (n * 2.8), compact ? 15 : 20, compact ? 22 : 30);
      const cy = bay.cy - (compact ? 6 : 10);
      const firstX = n === 1 ? bay.cx : bay.left + padX;
      const lastX = n === 1 ? bay.cx : bay.right - padX;
      this.treeGfx.lineStyle(6, 2287359, 0.18);
      this.treeGfx.beginPath();
      this.treeGfx.moveTo(firstX, cy);
      this.treeGfx.lineTo(lastX, cy);
      this.treeGfx.strokePath();
      this.treeGfx.lineStyle(2, 9369855, 0.72);
      this.treeGfx.beginPath();
      this.treeGfx.moveTo(firstX, cy);
      this.treeGfx.lineTo(lastX, cy);
      this.treeGfx.strokePath();
      for (let i = 0; i < n; i++) {
        const f = factors[i];
        const t = n === 1 ? 0.5 : i / (n - 1);
        const x = firstX + t * (lastX - firstX);
        const col = PRIME_COLORS[f] ?? 2287359;
        const matched = dialedMap.get(f) === targetMap.get(f);
        this.treeGfx.fillStyle(col, matched ? 0.36 : 0.18);
        this.treeGfx.fillCircle(x, cy, nodeR * 1.38);
        this.treeGfx.fillStyle(727600, 0.92);
        this.treeGfx.fillCircle(x, cy, nodeR);
        this.treeGfx.lineStyle(matched ? 3.5 : 2.2, col, 0.95);
        this.treeGfx.strokeCircle(x, cy, nodeR);
        this.addTreeLabel(x, cy, String(f), compact ? 16 : 22, "#ffffff");
        if (i < n - 1) {
          const nextX = firstX + (i + 1) / (n - 1) * (lastX - firstX);
          this.addTreeLabel((x + nextX) * 0.5, cy, "\xD7", compact ? 12 : 16, "#8cb2cf");
        }
      }
      const previewExpr = state.primeSlots.map((s) => `${s.base}${toSuperscript(s.exp)}`).join(" \xD7 ");
      let dialedProd = 1;
      for (const s of state.primeSlots) dialedProd *= evalPower(s.base, s.exp);
      this.addTreeLabel(
        bay.cx,
        bay.bottom - (compact ? 14 : 20),
        `COMPRESSED: ${previewExpr} = ${dialedProd}  (STREAM = ${state.challenge.product})`,
        compact ? 11 : 14,
        dialedProd === state.challenge.product ? "#7fffe0" : "#9df7ff",
        "rgba(8, 22, 42, 0.9)"
      );
    }
    updateAndDrawFx(dt, bay) {
      this.fxGfx.clear();
      if (this.pulseRingAlpha > 0) {
        this.pulseRingRadius += dt * 420;
        this.pulseRingAlpha = Math.max(0, this.pulseRingAlpha - dt * 1.4);
        this.fxGfx.lineStyle(4, 6225890, this.pulseRingAlpha);
        this.fxGfx.strokeCircle(bay.cx, bay.cy, this.pulseRingRadius);
        this.fxGfx.lineStyle(2, 2287359, this.pulseRingAlpha * 0.6);
        this.fxGfx.strokeCircle(bay.cx, bay.cy, this.pulseRingRadius * 0.78);
      }
      for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
        const p = this.steamPuffs[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.steamPuffs.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += dt * 18;
        const a = p.alpha * (1 - p.life / p.maxLife);
        this.fxGfx.fillStyle(14217471, a);
        this.fxGfx.fillCircle(p.x, p.y, p.r);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const sp = this.sparks[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 120 * dt;
        const a = 1 - sp.life / sp.maxLife;
        this.fxGfx.fillStyle(sp.color, a);
        this.fxGfx.fillCircle(sp.x, sp.y, 3.2);
      }
      for (let i = this.arcs.length - 1; i >= 0; i--) {
        const arc = this.arcs[i];
        arc.life += dt;
        if (arc.life >= arc.maxLife) {
          this.arcs.splice(i, 1);
          continue;
        }
        const a = 1 - arc.life / arc.maxLife;
        this.fxGfx.lineStyle(2.5, arc.color, a);
        this.fxGfx.beginPath();
        arc.points.forEach((pt, idx) => {
          if (idx === 0) this.fxGfx.moveTo(pt.x, pt.y);
          else this.fxGfx.lineTo(pt.x, pt.y);
        });
        this.fxGfx.strokePath();
      }
      for (let i = this.callouts.length - 1; i >= 0; i--) {
        const c = this.callouts[i];
        c.life += dt;
        if (c.life >= c.maxLife) {
          c.text.destroy();
          this.callouts.splice(i, 1);
          continue;
        }
        c.text.y += c.vy * dt;
        c.text.setAlpha(1 - Math.pow(c.life / c.maxLife, 1.8));
      }
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepVisuals(dt);
    }
  };

  // src/hud.ts
  var ReactorHud = class {
    cb;
    elScore = document.getElementById("hud-score");
    elStage = document.getElementById("hud-stage");
    elOverdrive = document.getElementById("hud-overdrive");
    elHeatText = document.getElementById("hud-heat-text");
    elHeatFill = document.getElementById("hud-heat-fill");
    elBtnMute = document.getElementById("btn-mute");
    elDirectiveCard = document.getElementById("directive-card");
    elModePill = document.getElementById("mode-pill");
    elDirectiveText = document.getElementById("directive-text");
    elDirectiveSub = document.getElementById("directive-sub");
    elFeedback = document.getElementById("feedback-banner");
    elControlDeck = document.getElementById("control-deck");
    elExpControls = document.getElementById("exponent-controls");
    elPrimeControls = document.getElementById("prime-controls");
    elValBase = document.getElementById("val-base");
    elValExp = document.getElementById("val-exp");
    elReadoutEq = document.getElementById("readout-eq");
    elReadoutContrast = document.getElementById("readout-contrast");
    elBtnEngage = document.getElementById("btn-engage");
    elTitleOverlay = document.getElementById("title-overlay");
    elTitleBest = document.getElementById("title-best");
    elBtnStart = document.getElementById("btn-start");
    elGameOverOverlay = document.getElementById("gameover-overlay");
    elGoScore = document.getElementById("go-score");
    elGoCleared = document.getElementById("go-cleared");
    elGoBest = document.getElementById("go-best");
    elBtnRestart = document.getElementById("btn-restart");
    lastPrimeSlotCount = -1;
    ready = false;
    constructor(cb) {
      this.cb = cb;
      this.elBtnStart.disabled = true;
      this.bindEvents();
    }
    setReady() {
      this.ready = true;
      this.elBtnStart.disabled = false;
    }
    bindEvents() {
      this.elBtnStart.addEventListener("click", () => {
        if (!this.ready) return;
        this.cb.onStart();
      });
      this.elBtnRestart.addEventListener("click", () => {
        this.cb.onRestart();
      });
      this.elBtnMute.addEventListener("click", () => {
        this.cb.onToggleMute();
      });
      document.getElementById("btn-base-dec").addEventListener("click", () => this.cb.onAdjustBase(-1));
      document.getElementById("btn-base-inc").addEventListener("click", () => this.cb.onAdjustBase(1));
      document.getElementById("btn-exp-dec").addEventListener("click", () => this.cb.onAdjustExp(-1));
      document.getElementById("btn-exp-inc").addEventListener("click", () => this.cb.onAdjustExp(1));
      this.elBtnEngage.addEventListener("click", () => this.cb.onSubmit());
    }
    ensurePrimeSlotDom(slotCount) {
      if (this.lastPrimeSlotCount === slotCount) return;
      this.lastPrimeSlotCount = slotCount;
      this.elPrimeControls.innerHTML = "";
      for (let i = 0; i < slotCount; i++) {
        const slot = document.createElement("div");
        slot.className = "prime-slot";
        const baseBtn = document.createElement("button");
        baseBtn.type = "button";
        baseBtn.className = "prime-base-btn";
        baseBtn.dataset.role = "base";
        baseBtn.setAttribute("aria-label", `Cycle Prime Base ${i + 1}`);
        baseBtn.addEventListener("click", () => this.cb.onCyclePrimeBase(i));
        const caret = document.createElement("span");
        caret.className = "caret-symbol";
        caret.style.fontSize = "16px";
        caret.textContent = "^";
        const decBtn = document.createElement("button");
        decBtn.type = "button";
        decBtn.className = "dial-btn";
        decBtn.textContent = "\u2212";
        decBtn.setAttribute("aria-label", `Decrease Exponent ${i + 1}`);
        decBtn.addEventListener("click", () => this.cb.onAdjustPrimeExp(i, -1));
        const expVal = document.createElement("span");
        expVal.className = "prime-exp-val";
        expVal.dataset.role = "exp";
        expVal.textContent = "1";
        const incBtn = document.createElement("button");
        incBtn.type = "button";
        incBtn.className = "dial-btn";
        incBtn.textContent = "+";
        incBtn.setAttribute("aria-label", `Increase Exponent ${i + 1}`);
        incBtn.addEventListener("click", () => this.cb.onAdjustPrimeExp(i, 1));
        slot.append(baseBtn, caret, decBtn, expVal, incBtn);
        this.elPrimeControls.appendChild(slot);
      }
    }
    render(state) {
      this.elScore.textContent = String(state.score);
      this.elStage.textContent = String(state.stage);
      this.elOverdrive.textContent = `\xD7${state.overdrive}`;
      const heatPct = Math.round(state.heat);
      this.elHeatText.textContent = `${heatPct}%`;
      this.elHeatFill.style.width = `${Math.max(0, Math.min(100, state.heat))}%`;
      this.elHeatText.className = "heat-temp" + (heatPct >= 75 ? " critical" : heatPct >= 50 ? " warm" : "");
      this.elBtnMute.textContent = state.muted ? "SFX OFF" : "SFX ON";
      const uiRoot = document.getElementById("ui-root");
      if (uiRoot) {
        uiRoot.classList.toggle("hidden", state.screen !== "playing");
      }
      this.elTitleOverlay.classList.toggle("hidden", state.screen !== "title");
      this.elGameOverOverlay.classList.toggle("hidden", state.screen !== "gameover");
      this.elTitleBest.textContent = `BEST SCORE: ${state.bestScore}`;
      if (state.screen === "gameover") {
        this.elGoScore.textContent = String(state.score);
        this.elGoCleared.textContent = String(state.checksCleared);
        this.elGoBest.textContent = String(state.bestScore);
      }
      this.elControlDeck.style.visibility = state.screen === "playing" ? "visible" : "hidden";
      if (state.challenge.mode === "exponent") {
        this.elDirectiveCard.classList.remove("prime-mode");
        this.elModePill.textContent = "EXPONENT CHAMBER";
        this.elDirectiveText.textContent = `TARGET: ${state.challenge.target} MW`;
        this.elDirectiveSub.textContent = state.challenge.hintText;
        this.elExpControls.classList.remove("hidden");
        this.elPrimeControls.classList.add("hidden");
        this.elBtnEngage.textContent = "ENGAGE PULSE";
        this.elValBase.textContent = String(state.base);
        this.elValExp.textContent = String(state.exp);
        const powerVal = evalPower(state.base, state.exp);
        const multVal = state.base * state.exp;
        const expanded = state.exp <= 4 ? `${formatExpanded(state.base, state.exp)} = ${powerVal}` : `${powerVal}`;
        this.elReadoutEq.innerHTML = `${state.base}<sup>${state.exp}</sup> = ${expanded}`;
        if (state.exp >= 2 && powerVal !== multVal) {
          this.elReadoutContrast.textContent = `vs. ${state.base} \xD7 ${state.exp} = ${multVal}`;
        } else if (state.exp === 0) {
          this.elReadoutContrast.textContent = "Zero exponent = 1";
        } else {
          this.elReadoutContrast.textContent = `Repeated \xD7${state.exp}`;
        }
      } else {
        this.elDirectiveCard.classList.add("prime-mode");
        this.elModePill.textContent = "PRIME COMPRESSION";
        this.elDirectiveText.textContent = state.challenge.factors.join(" \xD7 ");
        this.elDirectiveSub.textContent = `Compress to powers (= ${state.challenge.product})`;
        this.elExpControls.classList.add("hidden");
        this.elPrimeControls.classList.remove("hidden");
        this.elBtnEngage.textContent = "COMPRESS STREAM";
        this.ensurePrimeSlotDom(state.primeSlots.length);
        const slotEls = this.elPrimeControls.querySelectorAll(".prime-slot");
        state.primeSlots.forEach((sl, idx) => {
          const el = slotEls[idx];
          if (!el) return;
          const baseBtn = el.querySelector('[data-role="base"]');
          const expEl = el.querySelector('[data-role="exp"]');
          if (baseBtn) {
            baseBtn.innerHTML = `<small>PRIME</small>${sl.base}`;
          }
          if (expEl) {
            expEl.textContent = String(sl.exp);
          }
        });
      }
      if (state.feedback.timer > 0 && state.feedback.kind !== "none") {
        this.elFeedback.textContent = state.feedback.message;
        this.elFeedback.className = `feedback-banner visible ${state.feedback.kind}`;
      } else {
        this.elFeedback.className = "feedback-banner";
      }
    }
  };
  function nextPrimeValue(current) {
    const idx = ALLOWED_PRIMES.indexOf(current);
    return ALLOWED_PRIMES[(idx + 1) % ALLOWED_PRIMES.length];
  }

  // src/main.ts
  function makeDefaultPrimeSlots(challenge) {
    if (challenge.mode !== "prime") return [];
    return challenge.terms.map((_, idx) => ({
      base: ALLOWED_PRIMES[idx % ALLOWED_PRIMES.length],
      exp: 1
    }));
  }
  var ExponentReactorApp = class {
    audio = new ReactorAudio();
    scene;
    hud;
    phaserGame;
    state;
    paused = false;
    amberSoundTimer = 0;
    steamSoundTimer = 0;
    driftTimer = 6.5;
    lastGamepadButtons = [];
    rafId = 0;
    lastRafTime = 0;
    constructor() {
      const firstChallenge = generateChallenge(0, -1);
      this.state = {
        screen: "title",
        score: 0,
        bestScore: 0,
        stage: 1,
        checksCleared: 0,
        streak: 0,
        overdrive: 1,
        heat: 20,
        lives: 1,
        base: 2,
        exp: 3,
        primeSlots: [],
        challenge: firstChallenge,
        stallTimer: 0,
        resonanceTimer: 0,
        driftFlashTimer: 0,
        muted: this.audio.isMuted(),
        feedback: { kind: "none", message: "", timer: 0 },
        player: { base: 2, exp: 3, heat: 20, overdrive: 1 }
      };
    }
    async boot() {
      try {
        await document.fonts.ready;
      } catch {
      }
      const savedBest = await loadState("best_score", 0);
      if (Number.isFinite(savedBest) && savedBest > 0) {
        this.state.bestScore = savedBest;
      }
      registerAutoSave(
        () => ({
          best_score: Math.max(this.state.bestScore, this.state.score)
        }),
        { intervalMs: 12e3 }
      );
      void this.audio.preload();
      this.hud = new ReactorHud({
        onStart: () => this.startGame(),
        onRestart: () => this.restartGame(),
        onAdjustBase: (d) => this.adjustBase(d),
        onAdjustExp: (d) => this.adjustExp(d),
        onCyclePrimeBase: (i) => this.cyclePrimeBase(i),
        onAdjustPrimeExp: (i, d) => this.adjustPrimeExp(i, d),
        onSubmit: () => this.submitCurrent(),
        onToggleMute: () => this.toggleMute()
      });
      this.scene = new ReactorScene();
      this.scene.bindExternal(
        () => this.state,
        () => {
          this.hud.setReady();
          this.hud.render(this.state);
        }
      );
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-container",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#070d18",
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        scene: [this.scene]
      });
      this.bindKeyboard();
      this.bindWebGLContextLost();
      this.exposeWindowHandle();
      this.lastRafTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.05, Math.max(0, (now - this.lastRafTime) / 1e3));
        this.lastRafTime = now;
        if (!this.paused) {
          this.stepSimulation(dt);
          this.pollGamepad();
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }
    bindWebGLContextLost() {
      window.addEventListener(
        "webglcontextlost",
        (e) => {
          e.preventDefault();
        },
        false
      );
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (e.repeat && (e.code === "Space" || e.code === "Enter")) return;
        if (this.state.screen === "title") {
          if (e.code === "Space" || e.code === "Enter") {
            e.preventDefault();
            this.startGame();
          }
          return;
        }
        if (this.state.screen === "gameover") {
          if (e.code === "Space" || e.code === "Enter" || e.code === "KeyR") {
            e.preventDefault();
            this.restartGame();
          }
          return;
        }
        if (e.code === "KeyM") {
          this.toggleMute();
          return;
        }
        if (e.code === "Space" || e.code === "Enter") {
          e.preventDefault();
          this.submitCurrent();
          return;
        }
        if (this.state.challenge.mode === "exponent") {
          if (e.code === "ArrowLeft" || e.code === "KeyA") {
            e.preventDefault();
            this.adjustBase(-1);
          } else if (e.code === "ArrowRight" || e.code === "KeyD") {
            e.preventDefault();
            this.adjustBase(1);
          } else if (e.code === "ArrowUp" || e.code === "KeyW") {
            e.preventDefault();
            this.adjustExp(1);
          } else if (e.code === "ArrowDown" || e.code === "KeyS") {
            e.preventDefault();
            this.adjustExp(-1);
          }
        } else {
          if (e.code === "ArrowLeft" || e.code === "KeyA") {
            e.preventDefault();
            this.adjustPrimeExp(0, -1);
          } else if (e.code === "ArrowRight" || e.code === "KeyD") {
            e.preventDefault();
            this.adjustPrimeExp(0, 1);
          } else if (e.code === "ArrowUp" || e.code === "KeyW") {
            e.preventDefault();
            if (this.state.primeSlots.length > 1) this.adjustPrimeExp(1, 1);
          } else if (e.code === "ArrowDown" || e.code === "KeyS") {
            e.preventDefault();
            if (this.state.primeSlots.length > 1) this.adjustPrimeExp(1, -1);
          }
        }
      });
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      const pressed = (idx) => {
        const now = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.lastGamepadButtons[idx]);
        this.lastGamepadButtons[idx] = now;
        return now && !prev;
      };
      if (this.state.screen === "title" && (pressed(0) || pressed(9))) {
        this.startGame();
        return;
      }
      if (this.state.screen === "gameover" && (pressed(0) || pressed(9))) {
        this.restartGame();
        return;
      }
      if (this.state.screen !== "playing") return;
      if (pressed(0)) this.submitCurrent();
      if (this.state.challenge.mode === "exponent") {
        if (pressed(14)) this.adjustBase(-1);
        if (pressed(15)) this.adjustBase(1);
        if (pressed(12)) this.adjustExp(1);
        if (pressed(13)) this.adjustExp(-1);
      } else {
        if (pressed(14)) this.adjustPrimeExp(0, -1);
        if (pressed(15)) this.adjustPrimeExp(0, 1);
        if (pressed(12) && this.state.primeSlots.length > 1) this.adjustPrimeExp(1, 1);
        if (pressed(13) && this.state.primeSlots.length > 1) this.adjustPrimeExp(1, -1);
      }
    }
    syncPlayerMirror() {
      this.state.player.base = this.state.base;
      this.state.player.exp = this.state.exp;
      this.state.player.heat = Math.round(this.state.heat * 10) / 10;
      this.state.player.overdrive = this.state.overdrive;
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.play("resonance_chime", { volume: 0.65 });
      this.resetRun();
    }
    restartGame() {
      this.audio.unlockAndStartBgm();
      this.audio.play("cooling_whoosh", { volume: 0.75 });
      this.resetRun();
    }
    resetRun() {
      const ch = generateChallenge(0, -1);
      this.state.screen = "playing";
      this.state.score = 0;
      this.state.stage = 1;
      this.state.checksCleared = 0;
      this.state.streak = 0;
      this.state.overdrive = 1;
      this.state.heat = 20;
      this.state.lives = 1;
      this.state.base = 2;
      this.state.exp = 2;
      this.state.challenge = ch;
      this.state.primeSlots = makeDefaultPrimeSlots(ch);
      this.state.stallTimer = 0;
      this.state.resonanceTimer = 0;
      this.state.driftFlashTimer = 0;
      this.state.feedback = {
        kind: "ok",
        message: "CHAMBER ONLINE \u2014 Match 16 MW using Base ^ Exponent!",
        timer: 3
      };
      this.amberSoundTimer = 0;
      this.steamSoundTimer = 0;
      this.driftTimer = 6.5;
      this.syncPlayerMirror();
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    adjustBase(delta) {
      if (this.state.screen !== "playing" || this.state.challenge.mode !== "exponent") return;
      this.setBase(this.state.base + delta);
    }
    setBase(v) {
      const next = Math.max(MIN_BASE, Math.min(MAX_BASE, Math.round(v)));
      if (next === this.state.base) return;
      this.state.base = next;
      this.syncPlayerMirror();
      this.audio.play("dial_click", { rate: 0.92 + next * 0.025 });
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    adjustExp(delta) {
      if (this.state.screen !== "playing" || this.state.challenge.mode !== "exponent") return;
      this.setExp(this.state.exp + delta);
    }
    setExp(v) {
      const next = Math.max(MIN_EXP, Math.min(MAX_EXP, Math.round(v)));
      if (next === this.state.exp) return;
      this.state.exp = next;
      this.syncPlayerMirror();
      this.audio.play("dial_click", { rate: 1 + next * 0.05 });
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    cyclePrimeBase(slotIndex) {
      if (this.state.screen !== "playing" || this.state.challenge.mode !== "prime") return;
      const slot = this.state.primeSlots[slotIndex];
      if (!slot) return;
      slot.base = nextPrimeValue(slot.base);
      this.audio.play("dial_click", { rate: 1.05 });
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    adjustPrimeExp(slotIndex, delta) {
      if (this.state.screen !== "playing" || this.state.challenge.mode !== "prime") return;
      const slot = this.state.primeSlots[slotIndex];
      if (!slot) return;
      const next = Math.max(1, Math.min(6, slot.exp + delta));
      if (next === slot.exp) return;
      slot.exp = next;
      this.audio.play("dial_click", { rate: 1 + next * 0.04 });
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    setPrimeSlot(slotIndex, base, exp) {
      const slot = this.state.primeSlots[slotIndex];
      if (!slot) return;
      slot.base = base;
      slot.exp = Math.max(1, Math.min(6, Math.round(exp)));
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    toggleMute() {
      this.state.muted = this.audio.toggleMute();
      this.hud.render(this.state);
    }
    submitCurrent() {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      if (this.state.challenge.mode === "exponent") {
        const res = evaluateExponentSubmission(
          this.state.challenge,
          this.state.base,
          this.state.exp
        );
        if (res.status === "correct") {
          this.handleCheckCleared(res.message);
        } else if (res.status === "mult_trap") {
          this.handleTurbineStall(res.message);
        } else {
          this.handleMismatch(res.message);
        }
      } else {
        const res = evaluatePrimeSubmission(this.state.challenge, this.state.primeSlots);
        if (res.status === "correct") {
          this.handleCheckCleared(res.message);
        } else if (res.status === "mult_trap") {
          this.handleTurbineStall(res.message);
        } else {
          this.handleMismatch(res.message);
        }
      }
    }
    handleCheckCleared(msg) {
      this.state.checksCleared += 1;
      this.state.streak += 1;
      const prevOverdrive = this.state.overdrive;
      this.state.overdrive = Math.min(4, 1 + Math.floor(this.state.streak / 2));
      this.state.stage = Math.floor(this.state.checksCleared / 3) + 1;
      const basePts = this.state.challenge.mode === "prime" ? 150 : 100;
      const gain = basePts * this.state.overdrive;
      this.state.score += gain;
      if (this.state.score > this.state.bestScore) {
        this.state.bestScore = this.state.score;
        void saveState("best_score", this.state.bestScore);
      }
      const coolAmount = this.state.overdrive >= 3 ? 28 : 22;
      this.state.heat = Math.max(8, this.state.heat - coolAmount);
      this.state.resonanceTimer = 0.85;
      this.state.stallTimer = 0;
      this.state.feedback = { kind: "ok", message: msg, timer: 2.6 };
      this.audio.play("resonance_chime", { volume: 0.78 });
      this.audio.play("cooling_whoosh", { volume: 0.55 });
      if (this.state.overdrive > prevOverdrive) {
        this.audio.play("overdrive_boost", { volume: 0.72 });
      }
      this.scene?.triggerResonance(gain, coolAmount, this.state.overdrive);
      const prevTarget = this.state.challenge.mode === "exponent" ? this.state.challenge.target : this.state.challenge.product;
      const nextCh = generateChallenge(this.state.checksCleared, prevTarget);
      this.state.challenge = nextCh;
      if (nextCh.mode === "exponent") {
        this.state.base = nextCh.canonicalBase === 2 ? 2 : Math.max(2, Math.min(5, nextCh.canonicalBase - 1));
        this.state.exp = nextCh.allowExpOneOrZero ? 2 : 2;
        if (Math.pow(this.state.base, this.state.exp) === nextCh.target) {
          this.state.exp = 3;
        }
        this.state.primeSlots = [];
      } else {
        this.state.primeSlots = makeDefaultPrimeSlots(nextCh);
      }
      this.driftTimer = Math.max(4.5, 7.2 - this.state.stage * 0.35);
      this.syncPlayerMirror();
      this.scene?.triggerDialPulse();
      this.hud.render(this.state);
    }
    handleTurbineStall(msg) {
      this.state.streak = 0;
      this.state.overdrive = 1;
      this.state.stallTimer = 1.1;
      this.state.heat = Math.min(100, this.state.heat + 22);
      this.state.feedback = { kind: "stall", message: msg, timer: 4 };
      this.audio.play("turbine_stall", { volume: 0.85 });
      this.scene?.triggerTurbineStall();
      this.checkOverheat();
      this.syncPlayerMirror();
      this.hud.render(this.state);
    }
    handleMismatch(msg) {
      this.state.streak = 0;
      this.state.overdrive = 1;
      this.state.heat = Math.min(100, this.state.heat + 14);
      this.state.feedback = { kind: "warn", message: msg, timer: 3 };
      this.audio.play("error_buzz", { volume: 0.72 });
      this.scene?.triggerMismatch();
      this.checkOverheat();
      this.syncPlayerMirror();
      this.hud.render(this.state);
    }
    checkOverheat() {
      if (this.state.heat >= 100 && this.state.screen === "playing") {
        this.state.heat = 100;
        this.state.lives = 0;
        this.state.screen = "gameover";
        if (this.state.score > this.state.bestScore) {
          this.state.bestScore = this.state.score;
          void saveState("best_score", this.state.bestScore);
        }
        this.audio.play("gameover_shutdown", { volume: 0.85 });
      }
    }
    stepSimulation(dt) {
      if (this.state.feedback.timer > 0) {
        this.state.feedback.timer = Math.max(0, this.state.feedback.timer - dt);
      }
      if (this.state.stallTimer > 0) {
        this.state.stallTimer = Math.max(0, this.state.stallTimer - dt);
      }
      if (this.state.resonanceTimer > 0) {
        this.state.resonanceTimer = Math.max(0, this.state.resonanceTimer - dt);
      }
      if (this.state.driftFlashTimer > 0) {
        this.state.driftFlashTimer = Math.max(0, this.state.driftFlashTimer - dt);
      }
      if (this.state.screen !== "playing") {
        return;
      }
      const heatRate = (2.1 + Math.min(3.5, (this.state.stage - 1) * 0.45)) * (this.state.overdrive >= 3 ? 0.82 : 1);
      this.state.heat = Math.min(100, this.state.heat + heatRate * dt);
      if (this.state.heat >= 62) {
        this.amberSoundTimer -= dt;
        if (this.amberSoundTimer <= 0) {
          this.audio.play("amber_pulse", { volume: 0.32 });
          this.amberSoundTimer = import_phaser2.default.Math.Linear(1.7, 0.55, (this.state.heat - 62) / 38);
        }
      }
      if (this.state.heat >= 55) {
        this.steamSoundTimer -= dt;
        if (this.steamSoundTimer <= 0) {
          this.audio.play("steam_hiss", { volume: 0.28 });
          this.steamSoundTimer = 3.2 + Math.random() * 2.5;
        }
      }
      if (this.state.heat >= 72) {
        this.driftTimer -= dt;
        if (this.driftTimer <= 0) {
          this.driftTimer = 6.5;
          this.applyMagneticDrift();
        }
      }
      this.checkOverheat();
      this.syncPlayerMirror();
      this.hud.render(this.state);
    }
    applyMagneticDrift() {
      this.state.driftFlashTimer = 0.65;
      this.audio.play("magnetic_drift", { volume: 0.65 });
      if (this.state.challenge.mode === "exponent") {
        const nudgeExp = Math.random() > 0.45;
        if (nudgeExp) {
          const dir = this.state.exp >= MAX_EXP ? -1 : this.state.exp <= 1 ? 1 : Math.random() > 0.5 ? 1 : -1;
          this.state.exp = Math.max(MIN_EXP, Math.min(MAX_EXP, this.state.exp + dir));
          this.scene?.triggerMagneticDrift(`EXP ${dir > 0 ? "+1" : "-1"}`);
        } else {
          const dir = this.state.base >= MAX_BASE ? -1 : this.state.base <= 2 ? 1 : Math.random() > 0.5 ? 1 : -1;
          this.state.base = Math.max(MIN_BASE, Math.min(MAX_BASE, this.state.base + dir));
          this.scene?.triggerMagneticDrift(`BASE ${dir > 0 ? "+1" : "-1"}`);
        }
      } else if (this.state.primeSlots.length > 0) {
        const idx = Math.floor(Math.random() * this.state.primeSlots.length);
        const sl = this.state.primeSlots[idx];
        const dir = sl.exp >= 6 ? -1 : sl.exp <= 1 ? 1 : Math.random() > 0.5 ? 1 : -1;
        sl.exp = Math.max(1, Math.min(6, sl.exp + dir));
        this.scene?.triggerMagneticDrift(`SLOT ${idx + 1} EXP ${dir > 0 ? "+1" : "-1"}`);
      }
      this.scene?.triggerDialPulse();
    }
    exposeWindowHandle() {
      window.game = {
        state: this.state,
        sim: (seconds) => {
          const steps = Math.max(1, Math.ceil(seconds / 0.05));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            this.stepSimulation(dt);
            this.scene?.stepVisuals(dt);
          }
        },
        pause: () => {
          this.paused = true;
        },
        resume: () => {
          this.paused = false;
          this.lastRafTime = performance.now();
        },
        startGame: () => this.startGame(),
        restartGame: () => this.restartGame(),
        setBase: (v) => this.setBase(v),
        setExp: (v) => this.setExp(v),
        setPrimeSlot: (i, b, e) => this.setPrimeSlot(i, b, e),
        submitCurrent: () => this.submitCurrent()
      };
    }
  };
  var app = new ExponentReactorApp();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUd5U1lLQy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL1JlYWN0b3JTY2VuZS50cyIsICIuLi9zcmMvY2hhbGxlbmdlcy50cyIsICIuLi9zcmMvaHVkLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBSZWFjdG9yQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFJlYWN0b3JTY2VuZSB9IGZyb20gJy4vUmVhY3RvclNjZW5lJztcbmltcG9ydCB7IFJlYWN0b3JIdWQsIG5leHRQcmltZVZhbHVlIH0gZnJvbSAnLi9odWQnO1xuaW1wb3J0IHtcbiAgQUxMT1dFRF9QUklNRVMsXG4gIE1JTl9CQVNFLFxuICBNQVhfQkFTRSxcbiAgTUlOX0VYUCxcbiAgTUFYX0VYUCxcbiAgZ2VuZXJhdGVDaGFsbGVuZ2UsXG4gIGV2YWx1YXRlRXhwb25lbnRTdWJtaXNzaW9uLFxuICBldmFsdWF0ZVByaW1lU3VibWlzc2lvbixcbn0gZnJvbSAnLi9jaGFsbGVuZ2VzJztcbmltcG9ydCB7IENoYWxsZW5nZSwgUHJpbWVTbG90LCBSZWFjdG9yU3RhdGUgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gbWFrZURlZmF1bHRQcmltZVNsb3RzKGNoYWxsZW5nZTogQ2hhbGxlbmdlKTogUHJpbWVTbG90W10ge1xuICBpZiAoY2hhbGxlbmdlLm1vZGUgIT09ICdwcmltZScpIHJldHVybiBbXTtcbiAgLy8gUHJlLWZpbGwgZGlzdGluY3QgcHJpbWUgYmFzZXMgaW4gb3JkZXIgZm9yIGZpcnN0IHByaW1lIGNoZWNrIHNvIHBsYXllcnMgbGVhcm4gaW5zdGFudGx5O1xuICAvLyBvbiBsYXRlciBwcmltZSBjaGVja3Mgc3RhcnQgd2l0aCAyLCAzLCAoNSkgc28gcGxheWVycyBtYXkgYWxzbyBhZGp1c3QgYmFzZSBsZW5zZXMuXG4gIHJldHVybiBjaGFsbGVuZ2UudGVybXMubWFwKChfLCBpZHgpID0+ICh7XG4gICAgYmFzZTogQUxMT1dFRF9QUklNRVNbaWR4ICUgQUxMT1dFRF9QUklNRVMubGVuZ3RoXSxcbiAgICBleHA6IDEsXG4gIH0pKTtcbn1cblxuY2xhc3MgRXhwb25lbnRSZWFjdG9yQXBwIHtcbiAgcHJpdmF0ZSBhdWRpbyA9IG5ldyBSZWFjdG9yQXVkaW8oKTtcbiAgcHJpdmF0ZSBzY2VuZSE6IFJlYWN0b3JTY2VuZTtcbiAgcHJpdmF0ZSBodWQhOiBSZWFjdG9ySHVkO1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBzdGF0ZTogUmVhY3RvclN0YXRlO1xuXG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgYW1iZXJTb3VuZFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBzdGVhbVNvdW5kVGltZXIgPSAwO1xuICBwcml2YXRlIGRyaWZ0VGltZXIgPSA2LjU7XG4gIHByaXZhdGUgbGFzdEdhbWVwYWRCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgcHJpdmF0ZSByYWZJZCA9IDA7XG4gIHByaXZhdGUgbGFzdFJhZlRpbWUgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIGNvbnN0IGZpcnN0Q2hhbGxlbmdlID0gZ2VuZXJhdGVDaGFsbGVuZ2UoMCwgLTEpO1xuICAgIHRoaXMuc3RhdGUgPSB7XG4gICAgICBzY3JlZW46ICd0aXRsZScsXG4gICAgICBzY29yZTogMCxcbiAgICAgIGJlc3RTY29yZTogMCxcbiAgICAgIHN0YWdlOiAxLFxuICAgICAgY2hlY2tzQ2xlYXJlZDogMCxcbiAgICAgIHN0cmVhazogMCxcbiAgICAgIG92ZXJkcml2ZTogMSxcbiAgICAgIGhlYXQ6IDIwLFxuICAgICAgbGl2ZXM6IDEsXG4gICAgICBiYXNlOiAyLFxuICAgICAgZXhwOiAzLFxuICAgICAgcHJpbWVTbG90czogW10sXG4gICAgICBjaGFsbGVuZ2U6IGZpcnN0Q2hhbGxlbmdlLFxuICAgICAgc3RhbGxUaW1lcjogMCxcbiAgICAgIHJlc29uYW5jZVRpbWVyOiAwLFxuICAgICAgZHJpZnRGbGFzaFRpbWVyOiAwLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgZmVlZGJhY2s6IHsga2luZDogJ25vbmUnLCBtZXNzYWdlOiAnJywgdGltZXI6IDAgfSxcbiAgICAgIHBsYXllcjogeyBiYXNlOiAyLCBleHA6IDMsIGhlYXQ6IDIwLCBvdmVyZHJpdmU6IDEgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGFzeW5jIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gaWdub3JlIGZvbnQgbG9hZGluZyB0aW1lb3V0XG4gICAgfVxuXG4gICAgLy8gTG9hZCBwZXJzaXN0ZWQgYmVzdCBzY29yZVxuICAgIGNvbnN0IHNhdmVkQmVzdCA9IGF3YWl0IGxvYWRTdGF0ZTxudW1iZXI+KCdiZXN0X3Njb3JlJywgMCk7XG4gICAgaWYgKE51bWJlci5pc0Zpbml0ZShzYXZlZEJlc3QpICYmIHNhdmVkQmVzdCA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gc2F2ZWRCZXN0O1xuICAgIH1cblxuICAgIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAoKSA9PiAoe1xuICAgICAgICBiZXN0X3Njb3JlOiBNYXRoLm1heCh0aGlzLnN0YXRlLmJlc3RTY29yZSwgdGhpcy5zdGF0ZS5zY29yZSksXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICk7XG5cbiAgICAvLyBQcmVsb2FkIGF1ZGlvIGJ1ZmZlcnNcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgdGhpcy5odWQgPSBuZXcgUmVhY3Rvckh1ZCh7XG4gICAgICBvblN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25SZXN0YXJ0OiAoKSA9PiB0aGlzLnJlc3RhcnRHYW1lKCksXG4gICAgICBvbkFkanVzdEJhc2U6IChkKSA9PiB0aGlzLmFkanVzdEJhc2UoZCksXG4gICAgICBvbkFkanVzdEV4cDogKGQpID0+IHRoaXMuYWRqdXN0RXhwKGQpLFxuICAgICAgb25DeWNsZVByaW1lQmFzZTogKGkpID0+IHRoaXMuY3ljbGVQcmltZUJhc2UoaSksXG4gICAgICBvbkFkanVzdFByaW1lRXhwOiAoaSwgZCkgPT4gdGhpcy5hZGp1c3RQcmltZUV4cChpLCBkKSxcbiAgICAgIG9uU3VibWl0OiAoKSA9PiB0aGlzLnN1Ym1pdEN1cnJlbnQoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy50b2dnbGVNdXRlKCksXG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lID0gbmV3IFJlYWN0b3JTY2VuZSgpO1xuICAgIHRoaXMuc2NlbmUuYmluZEV4dGVybmFsKFxuICAgICAgKCkgPT4gdGhpcy5zdGF0ZSxcbiAgICAgICgpID0+IHtcbiAgICAgICAgdGhpcy5odWQuc2V0UmVhZHkoKTtcbiAgICAgICAgdGhpcy5odWQucmVuZGVyKHRoaXMuc3RhdGUpO1xuICAgICAgfVxuICAgICk7XG5cbiAgICB0aGlzLnBoYXNlckdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMTgnLFxuICAgICAgcmVuZGVyOiB7XG4gICAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgfSxcbiAgICAgIHNjYWxlOiB7XG4gICAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgICB9LFxuICAgICAgc2NlbmU6IFt0aGlzLnNjZW5lXSxcbiAgICB9KTtcblxuICAgIHRoaXMuYmluZEtleWJvYXJkKCk7XG4gICAgdGhpcy5iaW5kV2ViR0xDb250ZXh0TG9zdCgpO1xuICAgIHRoaXMuZXhwb3NlV2luZG93SGFuZGxlKCk7XG5cbiAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCAobm93IC0gdGhpcy5sYXN0UmFmVGltZSkgLyAxMDAwKSk7XG4gICAgICB0aGlzLmxhc3RSYWZUaW1lID0gbm93O1xuICAgICAgaWYgKCF0aGlzLnBhdXNlZCkge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgdGhpcy5wb2xsR2FtZXBhZCgpO1xuICAgICAgfVxuICAgICAgdGhpcy5yYWZJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHRoaXMucmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGljayk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRXZWJHTENvbnRleHRMb3N0KCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKFxuICAgICAgJ3dlYmdsY29udGV4dGxvc3QnLFxuICAgICAgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSxcbiAgICAgIGZhbHNlXG4gICAgKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEtleWJvYXJkKCk6IHZvaWQge1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCAmJiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykpIHJldHVybjtcblxuICAgICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ1NwYWNlJyB8fCBlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnS2V5UicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5yZXN0YXJ0R2FtZSgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gUGxheWluZyBjb250cm9sc1xuICAgICAgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgIHRoaXMudG9nZ2xlTXV0ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdWJtaXRDdXJyZW50KCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMuc3RhdGUuY2hhbGxlbmdlLm1vZGUgPT09ICdleHBvbmVudCcpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcgfHwgZS5jb2RlID09PSAnS2V5QScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hZGp1c3RCYXNlKC0xKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1JpZ2h0JyB8fCBlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmFkanVzdEJhc2UoMSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dVcCcgfHwgZS5jb2RlID09PSAnS2V5VycpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5hZGp1c3RFeHAoMSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dEb3duJyB8fCBlLmNvZGUgPT09ICdLZXlTJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmFkanVzdEV4cCgtMSk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFF1aWNrIGtleWJvYXJkIGNvbnRyb2wgZm9yIHByaW1lIHNsb3RzIDAgJiAxXG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGUuY29kZSA9PT0gJ0tleUEnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuYWRqdXN0UHJpbWVFeHAoMCwgLTEpO1xuICAgICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUuY29kZSA9PT0gJ0tleUQnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuYWRqdXN0UHJpbWVFeHAoMCwgMSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dVcCcgfHwgZS5jb2RlID09PSAnS2V5VycpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgaWYgKHRoaXMuc3RhdGUucHJpbWVTbG90cy5sZW5ndGggPiAxKSB0aGlzLmFkanVzdFByaW1lRXhwKDEsIDEpO1xuICAgICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZS5jb2RlID09PSAnS2V5UycpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgaWYgKHRoaXMuc3RhdGUucHJpbWVTbG90cy5sZW5ndGggPiAxKSB0aGlzLmFkanVzdFByaW1lRXhwKDEsIC0xKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBwb2xsR2FtZXBhZCgpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVzc2VkID0gKGlkeDogbnVtYmVyKTogYm9vbGVhbiA9PiB7XG4gICAgICBjb25zdCBub3cgPSBCb29sZWFuKHBhZC5idXR0b25zW2lkeF0/LnByZXNzZWQpO1xuICAgICAgY29uc3QgcHJldiA9IEJvb2xlYW4odGhpcy5sYXN0R2FtZXBhZEJ1dHRvbnNbaWR4XSk7XG4gICAgICB0aGlzLmxhc3RHYW1lcGFkQnV0dG9uc1tpZHhdID0gbm93O1xuICAgICAgcmV0dXJuIG5vdyAmJiAhcHJldjtcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIChwcmVzc2VkKDApIHx8IHByZXNzZWQoOSkpKSB7XG4gICAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgJiYgKHByZXNzZWQoMCkgfHwgcHJlc3NlZCg5KSkpIHtcbiAgICAgIHRoaXMucmVzdGFydEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChwcmVzc2VkKDApKSB0aGlzLnN1Ym1pdEN1cnJlbnQoKTtcbiAgICBpZiAodGhpcy5zdGF0ZS5jaGFsbGVuZ2UubW9kZSA9PT0gJ2V4cG9uZW50Jykge1xuICAgICAgaWYgKHByZXNzZWQoMTQpKSB0aGlzLmFkanVzdEJhc2UoLTEpO1xuICAgICAgaWYgKHByZXNzZWQoMTUpKSB0aGlzLmFkanVzdEJhc2UoMSk7XG4gICAgICBpZiAocHJlc3NlZCgxMikpIHRoaXMuYWRqdXN0RXhwKDEpO1xuICAgICAgaWYgKHByZXNzZWQoMTMpKSB0aGlzLmFkanVzdEV4cCgtMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChwcmVzc2VkKDE0KSkgdGhpcy5hZGp1c3RQcmltZUV4cCgwLCAtMSk7XG4gICAgICBpZiAocHJlc3NlZCgxNSkpIHRoaXMuYWRqdXN0UHJpbWVFeHAoMCwgMSk7XG4gICAgICBpZiAocHJlc3NlZCgxMikgJiYgdGhpcy5zdGF0ZS5wcmltZVNsb3RzLmxlbmd0aCA+IDEpIHRoaXMuYWRqdXN0UHJpbWVFeHAoMSwgMSk7XG4gICAgICBpZiAocHJlc3NlZCgxMykgJiYgdGhpcy5zdGF0ZS5wcmltZVNsb3RzLmxlbmd0aCA+IDEpIHRoaXMuYWRqdXN0UHJpbWVFeHAoMSwgLTEpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY1BsYXllck1pcnJvcigpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5iYXNlID0gdGhpcy5zdGF0ZS5iYXNlO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLmV4cCA9IHRoaXMuc3RhdGUuZXhwO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLmhlYXQgPSBNYXRoLnJvdW5kKHRoaXMuc3RhdGUuaGVhdCAqIDEwKSAvIDEwO1xuICAgIHRoaXMuc3RhdGUucGxheWVyLm92ZXJkcml2ZSA9IHRoaXMuc3RhdGUub3ZlcmRyaXZlO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdyZXNvbmFuY2VfY2hpbWUnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICB0aGlzLnJlc2V0UnVuKCk7XG4gIH1cblxuICBwdWJsaWMgcmVzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY29vbGluZ193aG9vc2gnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICB0aGlzLnJlc2V0UnVuKCk7XG4gIH1cblxuICBwcml2YXRlIHJlc2V0UnVuKCk6IHZvaWQge1xuICAgIGNvbnN0IGNoID0gZ2VuZXJhdGVDaGFsbGVuZ2UoMCwgLTEpO1xuICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RhdGUuc3RhZ2UgPSAxO1xuICAgIHRoaXMuc3RhdGUuY2hlY2tzQ2xlYXJlZCA9IDA7XG4gICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdGUub3ZlcmRyaXZlID0gMTtcbiAgICB0aGlzLnN0YXRlLmhlYXQgPSAyMDtcbiAgICB0aGlzLnN0YXRlLmxpdmVzID0gMTtcbiAgICB0aGlzLnN0YXRlLmJhc2UgPSAyO1xuICAgIHRoaXMuc3RhdGUuZXhwID0gMjtcbiAgICB0aGlzLnN0YXRlLmNoYWxsZW5nZSA9IGNoO1xuICAgIHRoaXMuc3RhdGUucHJpbWVTbG90cyA9IG1ha2VEZWZhdWx0UHJpbWVTbG90cyhjaCk7XG4gICAgdGhpcy5zdGF0ZS5zdGFsbFRpbWVyID0gMDtcbiAgICB0aGlzLnN0YXRlLnJlc29uYW5jZVRpbWVyID0gMDtcbiAgICB0aGlzLnN0YXRlLmRyaWZ0Rmxhc2hUaW1lciA9IDA7XG4gICAgdGhpcy5zdGF0ZS5mZWVkYmFjayA9IHtcbiAgICAgIGtpbmQ6ICdvaycsXG4gICAgICBtZXNzYWdlOiAnQ0hBTUJFUiBPTkxJTkUgXHUyMDE0IE1hdGNoIDE2IE1XIHVzaW5nIEJhc2UgXiBFeHBvbmVudCEnLFxuICAgICAgdGltZXI6IDMuMCxcbiAgICB9O1xuICAgIHRoaXMuYW1iZXJTb3VuZFRpbWVyID0gMDtcbiAgICB0aGlzLnN0ZWFtU291bmRUaW1lciA9IDA7XG4gICAgdGhpcy5kcmlmdFRpbWVyID0gNi41O1xuICAgIHRoaXMuc3luY1BsYXllck1pcnJvcigpO1xuICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJEaWFsUHVsc2UoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0QmFzZShkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zdGF0ZS5jaGFsbGVuZ2UubW9kZSAhPT0gJ2V4cG9uZW50JykgcmV0dXJuO1xuICAgIHRoaXMuc2V0QmFzZSh0aGlzLnN0YXRlLmJhc2UgKyBkZWx0YSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QmFzZSh2OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBuZXh0ID0gTWF0aC5tYXgoTUlOX0JBU0UsIE1hdGgubWluKE1BWF9CQVNFLCBNYXRoLnJvdW5kKHYpKSk7XG4gICAgaWYgKG5leHQgPT09IHRoaXMuc3RhdGUuYmFzZSkgcmV0dXJuO1xuICAgIHRoaXMuc3RhdGUuYmFzZSA9IG5leHQ7XG4gICAgdGhpcy5zeW5jUGxheWVyTWlycm9yKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdkaWFsX2NsaWNrJywgeyByYXRlOiAwLjkyICsgbmV4dCAqIDAuMDI1IH0pO1xuICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJEaWFsUHVsc2UoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0RXhwKGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnN0YXRlLmNoYWxsZW5nZS5tb2RlICE9PSAnZXhwb25lbnQnKSByZXR1cm47XG4gICAgdGhpcy5zZXRFeHAodGhpcy5zdGF0ZS5leHAgKyBkZWx0YSk7XG4gIH1cblxuICBwdWJsaWMgc2V0RXhwKHY6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heChNSU5fRVhQLCBNYXRoLm1pbihNQVhfRVhQLCBNYXRoLnJvdW5kKHYpKSk7XG4gICAgaWYgKG5leHQgPT09IHRoaXMuc3RhdGUuZXhwKSByZXR1cm47XG4gICAgdGhpcy5zdGF0ZS5leHAgPSBuZXh0O1xuICAgIHRoaXMuc3luY1BsYXllck1pcnJvcigpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZGlhbF9jbGljaycsIHsgcmF0ZTogMS4wICsgbmV4dCAqIDAuMDUgfSk7XG4gICAgdGhpcy5zY2VuZT8udHJpZ2dlckRpYWxQdWxzZSgpO1xuICAgIHRoaXMuaHVkLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBjeWNsZVByaW1lQmFzZShzbG90SW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuY2hhbGxlbmdlLm1vZGUgIT09ICdwcmltZScpIHJldHVybjtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5zdGF0ZS5wcmltZVNsb3RzW3Nsb3RJbmRleF07XG4gICAgaWYgKCFzbG90KSByZXR1cm47XG4gICAgc2xvdC5iYXNlID0gbmV4dFByaW1lVmFsdWUoc2xvdC5iYXNlKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snLCB7IHJhdGU6IDEuMDUgfSk7XG4gICAgdGhpcy5zY2VuZT8udHJpZ2dlckRpYWxQdWxzZSgpO1xuICAgIHRoaXMuaHVkLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyBhZGp1c3RQcmltZUV4cChzbG90SW5kZXg6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuc3RhdGUuY2hhbGxlbmdlLm1vZGUgIT09ICdwcmltZScpIHJldHVybjtcbiAgICBjb25zdCBzbG90ID0gdGhpcy5zdGF0ZS5wcmltZVNsb3RzW3Nsb3RJbmRleF07XG4gICAgaWYgKCFzbG90KSByZXR1cm47XG4gICAgY29uc3QgbmV4dCA9IE1hdGgubWF4KDEsIE1hdGgubWluKDYsIHNsb3QuZXhwICsgZGVsdGEpKTtcbiAgICBpZiAobmV4dCA9PT0gc2xvdC5leHApIHJldHVybjtcbiAgICBzbG90LmV4cCA9IG5leHQ7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdkaWFsX2NsaWNrJywgeyByYXRlOiAxLjAgKyBuZXh0ICogMC4wNCB9KTtcbiAgICB0aGlzLnNjZW5lPy50cmlnZ2VyRGlhbFB1bHNlKCk7XG4gICAgdGhpcy5odWQucmVuZGVyKHRoaXMuc3RhdGUpO1xuICB9XG5cbiAgcHVibGljIHNldFByaW1lU2xvdChzbG90SW5kZXg6IG51bWJlciwgYmFzZTogbnVtYmVyLCBleHA6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHNsb3QgPSB0aGlzLnN0YXRlLnByaW1lU2xvdHNbc2xvdEluZGV4XTtcbiAgICBpZiAoIXNsb3QpIHJldHVybjtcbiAgICBzbG90LmJhc2UgPSBiYXNlO1xuICAgIHNsb3QuZXhwID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oNiwgTWF0aC5yb3VuZChleHApKSk7XG4gICAgdGhpcy5zY2VuZT8udHJpZ2dlckRpYWxQdWxzZSgpO1xuICAgIHRoaXMuaHVkLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGUubXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwdWJsaWMgc3VibWl0Q3VycmVudCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGlmICh0aGlzLnN0YXRlLmNoYWxsZW5nZS5tb2RlID09PSAnZXhwb25lbnQnKSB7XG4gICAgICBjb25zdCByZXMgPSBldmFsdWF0ZUV4cG9uZW50U3VibWlzc2lvbihcbiAgICAgICAgdGhpcy5zdGF0ZS5jaGFsbGVuZ2UsXG4gICAgICAgIHRoaXMuc3RhdGUuYmFzZSxcbiAgICAgICAgdGhpcy5zdGF0ZS5leHBcbiAgICAgICk7XG4gICAgICBpZiAocmVzLnN0YXR1cyA9PT0gJ2NvcnJlY3QnKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlQ2hlY2tDbGVhcmVkKHJlcy5tZXNzYWdlKTtcbiAgICAgIH0gZWxzZSBpZiAocmVzLnN0YXR1cyA9PT0gJ211bHRfdHJhcCcpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVUdXJiaW5lU3RhbGwocmVzLm1lc3NhZ2UpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5oYW5kbGVNaXNtYXRjaChyZXMubWVzc2FnZSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHJlcyA9IGV2YWx1YXRlUHJpbWVTdWJtaXNzaW9uKHRoaXMuc3RhdGUuY2hhbGxlbmdlLCB0aGlzLnN0YXRlLnByaW1lU2xvdHMpO1xuICAgICAgaWYgKHJlcy5zdGF0dXMgPT09ICdjb3JyZWN0Jykge1xuICAgICAgICB0aGlzLmhhbmRsZUNoZWNrQ2xlYXJlZChyZXMubWVzc2FnZSk7XG4gICAgICB9IGVsc2UgaWYgKHJlcy5zdGF0dXMgPT09ICdtdWx0X3RyYXAnKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlVHVyYmluZVN0YWxsKHJlcy5tZXNzYWdlKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaGFuZGxlTWlzbWF0Y2gocmVzLm1lc3NhZ2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ2hlY2tDbGVhcmVkKG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5jaGVja3NDbGVhcmVkICs9IDE7XG4gICAgdGhpcy5zdGF0ZS5zdHJlYWsgKz0gMTtcbiAgICBjb25zdCBwcmV2T3ZlcmRyaXZlID0gdGhpcy5zdGF0ZS5vdmVyZHJpdmU7XG4gICAgdGhpcy5zdGF0ZS5vdmVyZHJpdmUgPSBNYXRoLm1pbig0LCAxICsgTWF0aC5mbG9vcih0aGlzLnN0YXRlLnN0cmVhayAvIDIpKTtcbiAgICB0aGlzLnN0YXRlLnN0YWdlID0gTWF0aC5mbG9vcih0aGlzLnN0YXRlLmNoZWNrc0NsZWFyZWQgLyAzKSArIDE7XG5cbiAgICBjb25zdCBiYXNlUHRzID0gdGhpcy5zdGF0ZS5jaGFsbGVuZ2UubW9kZSA9PT0gJ3ByaW1lJyA/IDE1MCA6IDEwMDtcbiAgICBjb25zdCBnYWluID0gYmFzZVB0cyAqIHRoaXMuc3RhdGUub3ZlcmRyaXZlO1xuICAgIHRoaXMuc3RhdGUuc2NvcmUgKz0gZ2FpbjtcblxuICAgIGlmICh0aGlzLnN0YXRlLnNjb3JlID4gdGhpcy5zdGF0ZS5iZXN0U2NvcmUpIHtcbiAgICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gdGhpcy5zdGF0ZS5zY29yZTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdiZXN0X3Njb3JlJywgdGhpcy5zdGF0ZS5iZXN0U2NvcmUpO1xuICAgIH1cblxuICAgIGNvbnN0IGNvb2xBbW91bnQgPSB0aGlzLnN0YXRlLm92ZXJkcml2ZSA+PSAzID8gMjggOiAyMjtcbiAgICB0aGlzLnN0YXRlLmhlYXQgPSBNYXRoLm1heCg4LCB0aGlzLnN0YXRlLmhlYXQgLSBjb29sQW1vdW50KTtcbiAgICB0aGlzLnN0YXRlLnJlc29uYW5jZVRpbWVyID0gMC44NTtcbiAgICB0aGlzLnN0YXRlLnN0YWxsVGltZXIgPSAwO1xuXG4gICAgdGhpcy5zdGF0ZS5mZWVkYmFjayA9IHsga2luZDogJ29rJywgbWVzc2FnZTogbXNnLCB0aW1lcjogMi42IH07XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3Jlc29uYW5jZV9jaGltZScsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnY29vbGluZ193aG9vc2gnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICBpZiAodGhpcy5zdGF0ZS5vdmVyZHJpdmUgPiBwcmV2T3ZlcmRyaXZlKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ292ZXJkcml2ZV9ib29zdCcsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIH1cbiAgICB0aGlzLnNjZW5lPy50cmlnZ2VyUmVzb25hbmNlKGdhaW4sIGNvb2xBbW91bnQsIHRoaXMuc3RhdGUub3ZlcmRyaXZlKTtcblxuICAgIC8vIEFkdmFuY2UgdG8gbmV4dCBjaGFsbGVuZ2VcbiAgICBjb25zdCBwcmV2VGFyZ2V0ID1cbiAgICAgIHRoaXMuc3RhdGUuY2hhbGxlbmdlLm1vZGUgPT09ICdleHBvbmVudCdcbiAgICAgICAgPyB0aGlzLnN0YXRlLmNoYWxsZW5nZS50YXJnZXRcbiAgICAgICAgOiB0aGlzLnN0YXRlLmNoYWxsZW5nZS5wcm9kdWN0O1xuICAgIGNvbnN0IG5leHRDaCA9IGdlbmVyYXRlQ2hhbGxlbmdlKHRoaXMuc3RhdGUuY2hlY2tzQ2xlYXJlZCwgcHJldlRhcmdldCk7XG4gICAgdGhpcy5zdGF0ZS5jaGFsbGVuZ2UgPSBuZXh0Q2g7XG5cbiAgICBpZiAobmV4dENoLm1vZGUgPT09ICdleHBvbmVudCcpIHtcbiAgICAgIC8vIFJlc2V0IGRpYWxzIGdlbnRseSBuZWFyIGEgc2FmZSBzdGFydGluZyBwb2ludCB0aGF0IGRvZXNuJ3QgYWxyZWFkeSBlcXVhbCB0YXJnZXRcbiAgICAgIHRoaXMuc3RhdGUuYmFzZSA9IG5leHRDaC5jYW5vbmljYWxCYXNlID09PSAyID8gMiA6IE1hdGgubWF4KDIsIE1hdGgubWluKDUsIG5leHRDaC5jYW5vbmljYWxCYXNlIC0gMSkpO1xuICAgICAgdGhpcy5zdGF0ZS5leHAgPSBuZXh0Q2guYWxsb3dFeHBPbmVPclplcm8gPyAyIDogMjtcbiAgICAgIGlmIChNYXRoLnBvdyh0aGlzLnN0YXRlLmJhc2UsIHRoaXMuc3RhdGUuZXhwKSA9PT0gbmV4dENoLnRhcmdldCkge1xuICAgICAgICB0aGlzLnN0YXRlLmV4cCA9IDM7XG4gICAgICB9XG4gICAgICB0aGlzLnN0YXRlLnByaW1lU2xvdHMgPSBbXTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0ZS5wcmltZVNsb3RzID0gbWFrZURlZmF1bHRQcmltZVNsb3RzKG5leHRDaCk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmlmdFRpbWVyID0gTWF0aC5tYXgoNC41LCA3LjIgLSB0aGlzLnN0YXRlLnN0YWdlICogMC4zNSk7XG4gICAgdGhpcy5zeW5jUGxheWVyTWlycm9yKCk7XG4gICAgdGhpcy5zY2VuZT8udHJpZ2dlckRpYWxQdWxzZSgpO1xuICAgIHRoaXMuaHVkLnJlbmRlcih0aGlzLnN0YXRlKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlVHVyYmluZVN0YWxsKG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdGUub3ZlcmRyaXZlID0gMTtcbiAgICB0aGlzLnN0YXRlLnN0YWxsVGltZXIgPSAxLjE7XG4gICAgdGhpcy5zdGF0ZS5oZWF0ID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLmhlYXQgKyAyMik7XG4gICAgdGhpcy5zdGF0ZS5mZWVkYmFjayA9IHsga2luZDogJ3N0YWxsJywgbWVzc2FnZTogbXNnLCB0aW1lcjogNC4wIH07XG5cbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3R1cmJpbmVfc3RhbGwnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB0aGlzLnNjZW5lPy50cmlnZ2VyVHVyYmluZVN0YWxsKCk7XG5cbiAgICB0aGlzLmNoZWNrT3ZlcmhlYXQoKTtcbiAgICB0aGlzLnN5bmNQbGF5ZXJNaXJyb3IoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZU1pc21hdGNoKG1zZzogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdGUub3ZlcmRyaXZlID0gMTtcbiAgICB0aGlzLnN0YXRlLmhlYXQgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdGUuaGVhdCArIDE0KTtcbiAgICB0aGlzLnN0YXRlLmZlZWRiYWNrID0geyBraW5kOiAnd2FybicsIG1lc3NhZ2U6IG1zZywgdGltZXI6IDMuMCB9O1xuXG4gICAgdGhpcy5hdWRpby5wbGF5KCdlcnJvcl9idXp6JywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gICAgdGhpcy5zY2VuZT8udHJpZ2dlck1pc21hdGNoKCk7XG5cbiAgICB0aGlzLmNoZWNrT3ZlcmhlYXQoKTtcbiAgICB0aGlzLnN5bmNQbGF5ZXJNaXJyb3IoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGNoZWNrT3ZlcmhlYXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuaGVhdCA+PSAxMDAgJiYgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy5zdGF0ZS5oZWF0ID0gMTAwO1xuICAgICAgdGhpcy5zdGF0ZS5saXZlcyA9IDA7XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICBpZiAodGhpcy5zdGF0ZS5zY29yZSA+IHRoaXMuc3RhdGUuYmVzdFNjb3JlKSB7XG4gICAgICAgIHRoaXMuc3RhdGUuYmVzdFNjb3JlID0gdGhpcy5zdGF0ZS5zY29yZTtcbiAgICAgICAgdm9pZCBzYXZlU3RhdGUoJ2Jlc3Rfc2NvcmUnLCB0aGlzLnN0YXRlLmJlc3RTY29yZSk7XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2dhbWVvdmVyX3NodXRkb3duJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5mZWVkYmFjay50aW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUuZmVlZGJhY2sudGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLmZlZWRiYWNrLnRpbWVyIC0gZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5zdGFsbFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zdGF0ZS5zdGFsbFRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5zdGFsbFRpbWVyIC0gZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5yZXNvbmFuY2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RhdGUucmVzb25hbmNlVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLnJlc29uYW5jZVRpbWVyIC0gZHQpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zdGF0ZS5kcmlmdEZsYXNoVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLnN0YXRlLmRyaWZ0Rmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdGUuZHJpZnRGbGFzaFRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gUGFzc2l2ZSBoZWF0IGNsaW1iIChzY2FsZXMgZ2VudGx5IHdpdGggc3RhZ2U7IHNsb3dlciB3aGVuIGluIE92ZXJkcml2ZSlcbiAgICBjb25zdCBoZWF0UmF0ZSA9XG4gICAgICAoMi4xICsgTWF0aC5taW4oMy41LCAodGhpcy5zdGF0ZS5zdGFnZSAtIDEpICogMC40NSkpICpcbiAgICAgICh0aGlzLnN0YXRlLm92ZXJkcml2ZSA+PSAzID8gMC44MiA6IDEuMCk7XG4gICAgdGhpcy5zdGF0ZS5oZWF0ID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRlLmhlYXQgKyBoZWF0UmF0ZSAqIGR0KTtcblxuICAgIC8vIEFtYmVyIHdhcm5pbmcgcHVsc2UgYXVkaW8gd2hlbiBob3RcbiAgICBpZiAodGhpcy5zdGF0ZS5oZWF0ID49IDYyKSB7XG4gICAgICB0aGlzLmFtYmVyU291bmRUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLmFtYmVyU291bmRUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnYW1iZXJfcHVsc2UnLCB7IHZvbHVtZTogMC4zMiB9KTtcbiAgICAgICAgdGhpcy5hbWJlclNvdW5kVGltZXIgPSBQaGFzZXIuTWF0aC5MaW5lYXIoMS43LCAwLjU1LCAodGhpcy5zdGF0ZS5oZWF0IC0gNjIpIC8gMzgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN0ZWFtIGhpc3MgYXVkaW8gd2hlbiBoZWF0ID4gNTVcbiAgICBpZiAodGhpcy5zdGF0ZS5oZWF0ID49IDU1KSB7XG4gICAgICB0aGlzLnN0ZWFtU291bmRUaW1lciAtPSBkdDtcbiAgICAgIGlmICh0aGlzLnN0ZWFtU291bmRUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3RlYW1faGlzcycsIHsgdm9sdW1lOiAwLjI4IH0pO1xuICAgICAgICB0aGlzLnN0ZWFtU291bmRUaW1lciA9IDMuMiArIE1hdGgucmFuZG9tKCkgKiAyLjU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gTWFnbmV0aWMgZGlhbCBkcmlmdCB3aGVuIGhlYXQgPj0gNzIlXG4gICAgaWYgKHRoaXMuc3RhdGUuaGVhdCA+PSA3Mikge1xuICAgICAgdGhpcy5kcmlmdFRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuZHJpZnRUaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuZHJpZnRUaW1lciA9IDYuNTtcbiAgICAgICAgdGhpcy5hcHBseU1hZ25ldGljRHJpZnQoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmNoZWNrT3ZlcmhlYXQoKTtcbiAgICB0aGlzLnN5bmNQbGF5ZXJNaXJyb3IoKTtcbiAgICB0aGlzLmh1ZC5yZW5kZXIodGhpcy5zdGF0ZSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TWFnbmV0aWNEcmlmdCgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXRlLmRyaWZ0Rmxhc2hUaW1lciA9IDAuNjU7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdtYWduZXRpY19kcmlmdCcsIHsgdm9sdW1lOiAwLjY1IH0pO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuY2hhbGxlbmdlLm1vZGUgPT09ICdleHBvbmVudCcpIHtcbiAgICAgIGNvbnN0IG51ZGdlRXhwID0gTWF0aC5yYW5kb20oKSA+IDAuNDU7XG4gICAgICBpZiAobnVkZ2VFeHApIHtcbiAgICAgICAgY29uc3QgZGlyID0gdGhpcy5zdGF0ZS5leHAgPj0gTUFYX0VYUCA/IC0xIDogdGhpcy5zdGF0ZS5leHAgPD0gMSA/IDEgOiBNYXRoLnJhbmRvbSgpID4gMC41ID8gMSA6IC0xO1xuICAgICAgICB0aGlzLnN0YXRlLmV4cCA9IE1hdGgubWF4KE1JTl9FWFAsIE1hdGgubWluKE1BWF9FWFAsIHRoaXMuc3RhdGUuZXhwICsgZGlyKSk7XG4gICAgICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJNYWduZXRpY0RyaWZ0KGBFWFAgJHtkaXIgPiAwID8gJysxJyA6ICctMSd9YCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBkaXIgPSB0aGlzLnN0YXRlLmJhc2UgPj0gTUFYX0JBU0UgPyAtMSA6IHRoaXMuc3RhdGUuYmFzZSA8PSAyID8gMSA6IE1hdGgucmFuZG9tKCkgPiAwLjUgPyAxIDogLTE7XG4gICAgICAgIHRoaXMuc3RhdGUuYmFzZSA9IE1hdGgubWF4KE1JTl9CQVNFLCBNYXRoLm1pbihNQVhfQkFTRSwgdGhpcy5zdGF0ZS5iYXNlICsgZGlyKSk7XG4gICAgICAgIHRoaXMuc2NlbmU/LnRyaWdnZXJNYWduZXRpY0RyaWZ0KGBCQVNFICR7ZGlyID4gMCA/ICcrMScgOiAnLTEnfWApO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5zdGF0ZS5wcmltZVNsb3RzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHRoaXMuc3RhdGUucHJpbWVTbG90cy5sZW5ndGgpO1xuICAgICAgY29uc3Qgc2wgPSB0aGlzLnN0YXRlLnByaW1lU2xvdHNbaWR4XTtcbiAgICAgIGNvbnN0IGRpciA9IHNsLmV4cCA+PSA2ID8gLTEgOiBzbC5leHAgPD0gMSA/IDEgOiBNYXRoLnJhbmRvbSgpID4gMC41ID8gMSA6IC0xO1xuICAgICAgc2wuZXhwID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oNiwgc2wuZXhwICsgZGlyKSk7XG4gICAgICB0aGlzLnNjZW5lPy50cmlnZ2VyTWFnbmV0aWNEcmlmdChgU0xPVCAke2lkeCArIDF9IEVYUCAke2RpciA+IDAgPyAnKzEnIDogJy0xJ31gKTtcbiAgICB9XG4gICAgdGhpcy5zY2VuZT8udHJpZ2dlckRpYWxQdWxzZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBleHBvc2VXaW5kb3dIYW5kbGUoKTogdm9pZCB7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBzdGF0ZTogdGhpcy5zdGF0ZSxcbiAgICAgIHNpbTogKHNlY29uZHM6IG51bWJlcikgPT4ge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4wNSkpO1xuICAgICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgICAgdGhpcy5zY2VuZT8uc3RlcFZpc3VhbHMoZHQpO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2U6ICgpID0+IHtcbiAgICAgICAgdGhpcy5wYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmxhc3RSYWZUaW1lID0gcGVyZm9ybWFuY2Uubm93KCk7XG4gICAgICB9LFxuICAgICAgc3RhcnRHYW1lOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgcmVzdGFydEdhbWU6ICgpID0+IHRoaXMucmVzdGFydEdhbWUoKSxcbiAgICAgIHNldEJhc2U6ICh2OiBudW1iZXIpID0+IHRoaXMuc2V0QmFzZSh2KSxcbiAgICAgIHNldEV4cDogKHY6IG51bWJlcikgPT4gdGhpcy5zZXRFeHAodiksXG4gICAgICBzZXRQcmltZVNsb3Q6IChpOiBudW1iZXIsIGI6IG51bWJlciwgZTogbnVtYmVyKSA9PiB0aGlzLnNldFByaW1lU2xvdChpLCBiLCBlKSxcbiAgICAgIHN1Ym1pdEN1cnJlbnQ6ICgpID0+IHRoaXMuc3VibWl0Q3VycmVudCgpLFxuICAgIH07XG4gIH1cbn1cblxuY29uc3QgYXBwID0gbmV3IEV4cG9uZW50UmVhY3RvckFwcCgpO1xudm9pZCBhcHAuYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmV4cG9ydCB0eXBlIFNmeEtleSA9XG4gIHwgJ2RpYWxfY2xpY2snXG4gIHwgJ3Jlc29uYW5jZV9jaGltZSdcbiAgfCAndHVyYmluZV9zdGFsbCdcbiAgfCAnZXJyb3JfYnV6eidcbiAgfCAnYW1iZXJfcHVsc2UnXG4gIHwgJ3N0ZWFtX2hpc3MnXG4gIHwgJ2Nvb2xpbmdfd2hvb3NoJ1xuICB8ICdvdmVyZHJpdmVfYm9vc3QnXG4gIHwgJ21hZ25ldGljX2RyaWZ0J1xuICB8ICdnYW1lb3Zlcl9zaHV0ZG93bic7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9yZWFjdG9yLm1wMycsXG4gIGRpYWxfY2xpY2s6ICdhc3NldHMvYXVkaW8vZGlhbF9jbGljay53YXYnLFxuICByZXNvbmFuY2VfY2hpbWU6ICdhc3NldHMvYXVkaW8vcmVzb25hbmNlX2NoaW1lLndhdicsXG4gIHR1cmJpbmVfc3RhbGw6ICdhc3NldHMvYXVkaW8vdHVyYmluZV9zdGFsbC53YXYnLFxuICBlcnJvcl9idXp6OiAnYXNzZXRzL2F1ZGlvL2Vycm9yX2J1enoud2F2JyxcbiAgYW1iZXJfcHVsc2U6ICdhc3NldHMvYXVkaW8vYW1iZXJfcHVsc2Uud2F2JyxcbiAgc3RlYW1faGlzczogJ2Fzc2V0cy9hdWRpby9zdGVhbV9oaXNzLndhdicsXG4gIGNvb2xpbmdfd2hvb3NoOiAnYXNzZXRzL2F1ZGlvL2Nvb2xpbmdfd2hvb3NoLndhdicsXG4gIG92ZXJkcml2ZV9ib29zdDogJ2Fzc2V0cy9hdWRpby9vdmVyZHJpdmVfYm9vc3Qud2F2JyxcbiAgbWFnbmV0aWNfZHJpZnQ6ICdhc3NldHMvYXVkaW8vbWFnbmV0aWNfZHJpZnQud2F2JyxcbiAgZ2FtZW92ZXJfc2h1dGRvd246ICdhc3NldHMvYXVkaW8vZ2FtZW92ZXJfc2h1dGRvd24ud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBSZWFjdG9yQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnZXhwb25lbnRfcmVhY3Rvcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA0NTAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBkaXNwb3NlKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFJlYWN0b3JTdGF0ZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgZXZhbFBvd2VyLCB0b1N1cGVyc2NyaXB0IH0gZnJvbSAnLi9jaGFsbGVuZ2VzJztcblxuaW50ZXJmYWNlIFN0ZWFtUHVmZiB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgU3Bhcmsge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBGbG9hdGluZ0NhbGxvdXQge1xuICB0ZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBHcmlkQXJjIHtcbiAgcG9pbnRzOiBBcnJheTx7IHg6IG51bWJlcjsgeTogbnVtYmVyIH0+O1xuICBjb2xvcjogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbn1cblxuY29uc3QgUFJJTUVfQ09MT1JTOiBSZWNvcmQ8bnVtYmVyLCBudW1iZXI+ID0ge1xuICAyOiAweDIyZTZmZixcbiAgMzogMHgzOGYyYjQsXG4gIDU6IDB4ZmZjODNkLFxuICA3OiAweGMwODRmYyxcbn07XG5cbmV4cG9ydCBjbGFzcyBSZWFjdG9yU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvcmVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGVmdExlbnMhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRMZW5zITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgd2FybkdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB0cmVlR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHRyZWVMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSBjYWxsb3V0czogRmxvYXRpbmdDYWxsb3V0W10gPSBbXTtcblxuICBwcml2YXRlIHN0ZWFtUHVmZnM6IFN0ZWFtUHVmZltdID0gW107XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1tdID0gW107XG4gIHByaXZhdGUgYXJjczogR3JpZEFyY1tdID0gW107XG5cbiAgcHJpdmF0ZSBzdGF0ZUdldHRlcjogKCgpID0+IFJlYWN0b3JTdGF0ZSkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvblJlYWR5Q2FsbGJhY2s6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuXG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgdHVyYmluZUFuZ2xlID0gMDtcbiAgcHJpdmF0ZSB0dXJiaW5lU3BlZWQgPSAwLjg1O1xuICBwcml2YXRlIHB1bHNlUmluZ1JhZGl1cyA9IDA7XG4gIHByaXZhdGUgcHVsc2VSaW5nQWxwaGEgPSAwO1xuICBwcml2YXRlIGxlbnNGbGFzaCA9IDA7XG4gIHByaXZhdGUgbGFzdFRyZWVTaWduYXR1cmUgPSAnJztcbiAgcHJpdmF0ZSBzdGVhbUVtaXRBY2MgPSAwO1xuICBwcml2YXRlIGFyY0VtaXRBY2MgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnUmVhY3RvclNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBiaW5kRXh0ZXJuYWwoXG4gICAgZ2V0U3RhdGU6ICgpID0+IFJlYWN0b3JTdGF0ZSxcbiAgICBvblJlYWR5OiAoKSA9PiB2b2lkXG4gICk6IHZvaWQge1xuICAgIHRoaXMuc3RhdGVHZXR0ZXIgPSBnZXRTdGF0ZTtcbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjayA9IG9uUmVhZHk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgncmVhY3Rvcl9jaGFtYmVyJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9yZWFjdG9yX2NoYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyZWFjdG9yX2NvcmUnLCAnYXNzZXRzL3Nwcml0ZXMvcmVhY3Rvcl9jb3JlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3J5c3RhbF9sZW5zJywgJ2Fzc2V0cy9zcHJpdGVzL2NyeXN0YWxfbGVucy5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuICAgIHRoaXMudHVyYmluZUFuZ2xlID0gMDtcbiAgICB0aGlzLnR1cmJpbmVTcGVlZCA9IDAuODU7XG4gICAgdGhpcy5wdWxzZVJpbmdSYWRpdXMgPSAwO1xuICAgIHRoaXMucHVsc2VSaW5nQWxwaGEgPSAwO1xuICAgIHRoaXMubGVuc0ZsYXNoID0gMDtcbiAgICB0aGlzLmxhc3RUcmVlU2lnbmF0dXJlID0gJyc7XG4gICAgdGhpcy5zdGVhbVB1ZmZzID0gW107XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLmFyY3MgPSBbXTtcbiAgICB0aGlzLnRyZWVMYWJlbHMgPSBbXTtcbiAgICB0aGlzLmNhbGxvdXRzID0gW107XG5cbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3JlYWN0b3JfY2hhbWJlcicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBDb3JlIHNwcml0ZSAob3JpZ2luWSB0dW5lZCB0byBnZW9tZXRyaWMgY2VudGVyIG9mIG9jdGFnb25hbCBjb3JlIGJvZHkpXG4gICAgdGhpcy5jb3JlU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAncmVhY3Rvcl9jb3JlJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjY3OSlcbiAgICAgIC5zZXREZXB0aCgyKVxuICAgICAgLnNldEFscGhhKDAuNTIpO1xuXG4gICAgdGhpcy5sZWZ0TGVucyA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2NyeXN0YWxfbGVucycpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDMpO1xuICAgIHRoaXMucmlnaHRMZW5zID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnY3J5c3RhbF9sZW5zJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMyk7XG5cbiAgICB0aGlzLndhcm5HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuICAgIHRoaXMudHJlZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICBjb25zdCBvblJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgICB0aGlzLmxhc3RUcmVlU2lnbmF0dXJlID0gJyc7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCBvblJlc2l6ZSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICB0aGlzLmNsZWFyVHJlZUxhYmVscygpO1xuICAgICAgZm9yIChjb25zdCBjIG9mIHRoaXMuY2FsbG91dHMpIGMudGV4dC5kZXN0cm95KCk7XG4gICAgICB0aGlzLmNhbGxvdXRzID0gW107XG4gICAgfSk7XG5cbiAgICB0aGlzLm9uUmVhZHlDYWxsYmFjaz8uKCk7XG4gIH1cblxuICBwcml2YXRlIGdldEJheUJvdW5kcygpOiB7XG4gICAgY3g6IG51bWJlcjtcbiAgICBjeTogbnVtYmVyO1xuICAgIGxlZnQ6IG51bWJlcjtcbiAgICByaWdodDogbnVtYmVyO1xuICAgIHRvcDogbnVtYmVyO1xuICAgIGJvdHRvbTogbnVtYmVyO1xuICAgIHdpZHRoOiBudW1iZXI7XG4gICAgaGVpZ2h0OiBudW1iZXI7XG4gIH0ge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDUwMDtcbiAgICBjb25zdCB0b3AgPSBjb21wYWN0ID8gMTI0IDogTWF0aC5tYXgoMTU2LCBoICogMC4yMyk7XG4gICAgY29uc3QgYm90dG9tID0gaCAtIChjb21wYWN0ID8gOTAgOiBNYXRoLm1heCgxMTgsIGggKiAwLjE4KSk7XG4gICAgY29uc3QgbGVmdCA9IE1hdGgubWF4KDcwLCB3ICogMC4xNCk7XG4gICAgY29uc3QgcmlnaHQgPSB3IC0gTWF0aC5tYXgoNzAsIHcgKiAwLjE0KTtcbiAgICByZXR1cm4ge1xuICAgICAgY3g6IHcgKiAwLjUsXG4gICAgICBjeTogKHRvcCArIGJvdHRvbSkgKiAwLjUsXG4gICAgICBsZWZ0LFxuICAgICAgcmlnaHQsXG4gICAgICB0b3AsXG4gICAgICBib3R0b20sXG4gICAgICB3aWR0aDogTWF0aC5tYXgoMjAwLCByaWdodCAtIGxlZnQpLFxuICAgICAgaGVpZ2h0OiBNYXRoLm1heCgxMTAsIGJvdHRvbSAtIHRvcCksXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnKSByZXR1cm47XG5cbiAgICAvLyBDb3ZlciBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmdldCgncmVhY3Rvcl9jaGFtYmVyJykuZ2V0U291cmNlSW1hZ2UoKSBhcyBIVE1MSW1hZ2VFbGVtZW50O1xuICAgIGNvbnN0IGJ3ID0gdGV4Py53aWR0aCB8fCAyMDQ4O1xuICAgIGNvbnN0IGJoID0gdGV4Py5oZWlnaHQgfHwgMTAyNDtcbiAgICBjb25zdCBzY2FsZSA9IE1hdGgubWF4KHcgLyBidywgaCAvIGJoKTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKHNjYWxlKTtcblxuICAgIGNvbnN0IGJheSA9IHRoaXMuZ2V0QmF5Qm91bmRzKCk7XG4gICAgY29uc3QgY29yZVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4oYmF5LndpZHRoLCBiYXkuaGVpZ2h0KSAvIDQyMCwgMC4yNCwgMC42OCk7XG4gICAgdGhpcy5jb3JlU3ByaXRlLnNldFBvc2l0aW9uKGJheS5jeCwgYmF5LmN5KS5zZXRTY2FsZShjb3JlU2NhbGUpO1xuXG4gICAgY29uc3QgbGVuc1NjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4odywgaCkgLyAxNDUwLCAwLjIyLCAwLjQ0KTtcbiAgICBjb25zdCBsZW5zSW5zZXQgPSBNYXRoLm1heCg0NCwgdyAqIDAuMDg1KTtcbiAgICB0aGlzLmxlZnRMZW5zLnNldFBvc2l0aW9uKGxlbnNJbnNldCwgYmF5LmN5KS5zZXRTY2FsZShsZW5zU2NhbGUpO1xuICAgIHRoaXMucmlnaHRMZW5zLnNldFBvc2l0aW9uKHcgLSBsZW5zSW5zZXQsIGJheS5jeSkuc2V0U2NhbGUobGVuc1NjYWxlKTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyRGlhbFB1bHNlKCk6IHZvaWQge1xuICAgIHRoaXMubGVuc0ZsYXNoID0gMS4wO1xuICAgIHRoaXMubGFzdFRyZWVTaWduYXR1cmUgPSAnJztcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUmVzb25hbmNlKHNjb3JlR2FpbjogbnVtYmVyLCBjb29sQW1vdW50OiBudW1iZXIsIG92ZXJkcml2ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYmF5ID0gdGhpcy5nZXRCYXlCb3VuZHMoKTtcbiAgICB0aGlzLnB1bHNlUmluZ1JhZGl1cyA9IDI4O1xuICAgIHRoaXMucHVsc2VSaW5nQWxwaGEgPSAxLjA7XG4gICAgdGhpcy50dXJiaW5lU3BlZWQgPSBNYXRoLm1pbig0LjIsIDEuNCArIG92ZXJkcml2ZSAqIDAuNjUpO1xuICAgIHRoaXMubGVuc0ZsYXNoID0gMS4yO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNjsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gKE1hdGguUEkgKiAyICogaSkgLyAyNiArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuMjtcbiAgICAgIGNvbnN0IHNwZCA9IDkwICsgTWF0aC5yYW5kb20oKSAqIDE5MDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBiYXkuY3gsXG4gICAgICAgIHk6IGJheS5jeSxcbiAgICAgICAgdng6IE1hdGguY29zKGEpICogc3BkLFxuICAgICAgICB2eTogTWF0aC5zaW4oYSkgKiBzcGQsXG4gICAgICAgIGNvbG9yOiBpICUgMyA9PT0gMCA/IDB4MmVmMmE0IDogMHgyMmU2ZmYsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgYmF5LmN4LFxuICAgICAgYmF5LmN5IC0gMjQsXG4gICAgICBgKyR7c2NvcmVHYWlufSR7b3ZlcmRyaXZlID4gMSA/IGAgKFx1MDBENyR7b3ZlcmRyaXZlfSBPVkVSRFJJVkUhKWAgOiAnJ31gLFxuICAgICAgJyM3ZmZmZTAnLFxuICAgICAgMjJcbiAgICApO1xuICAgIHRoaXMuc3Bhd25DYWxsb3V0KFxuICAgICAgYmF5LmN4LFxuICAgICAgYmF5LmN5ICsgOCxcbiAgICAgIGBDT09MSU5HIC0ke2Nvb2xBbW91bnR9JWAsXG4gICAgICAnIzdlZjJmZicsXG4gICAgICAxNVxuICAgICk7XG4gIH1cblxuICBwdWJsaWMgdHJpZ2dlclR1cmJpbmVTdGFsbCgpOiB2b2lkIHtcbiAgICBjb25zdCBiYXkgPSB0aGlzLmdldEJheUJvdW5kcygpO1xuICAgIHRoaXMudHVyYmluZVNwZWVkID0gMC4wMjtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyNjAsIDAuMDA4KTtcbiAgICB0aGlzLnNwYXduR3JpZEFyYygweGZmNDc1Nyk7XG4gICAgdGhpcy5zcGF3bkdyaWRBcmMoMHhmZmFhMWQpO1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyMDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyO1xuICAgICAgY29uc3Qgc3BkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTYwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHg6IGJheS5jeCxcbiAgICAgICAgeTogYmF5LmN5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCAtIDMwLFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweGZmYWExZCA6IDB4ZmY0NzU3LFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuc3Bhd25DYWxsb3V0KGJheS5jeCwgYmF5LmN5IC0gMTgsICdUVVJCSU5FIFNUQUxMIScsICcjZmY2YjdhJywgMjIpO1xuICB9XG5cbiAgcHVibGljIHRyaWdnZXJNaXNtYXRjaCgpOiB2b2lkIHtcbiAgICBjb25zdCBiYXkgPSB0aGlzLmdldEJheUJvdW5kcygpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE1MCwgMC4wMDQpO1xuICAgIHRoaXMuc3Bhd25HcmlkQXJjKDB4ZmZhYTFkKTtcbiAgICB0aGlzLnNwYXduQ2FsbG91dChiYXkuY3gsIGJheS5jeSAtIDE4LCAnSEVBVCBTUElLRSEnLCAnI2ZmYmU0ZCcsIDE4KTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyTWFnbmV0aWNEcmlmdChsYWJlbDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgYmF5ID0gdGhpcy5nZXRCYXlCb3VuZHMoKTtcbiAgICB0aGlzLnNwYXduR3JpZEFyYygweGZmYWExZCk7XG4gICAgdGhpcy5zcGF3bkdyaWRBcmMoMHgyMmU2ZmYpO1xuICAgIHRoaXMuc3Bhd25DYWxsb3V0KGJheS5jeCwgYmF5LnRvcCArIDI2LCBgTUFHTkVUSUMgRFJJRlQ6ICR7bGFiZWx9YCwgJyNmZmNiNTcnLCAxNik7XG4gIH1cblxuICBwcml2YXRlIHNwYXduQ2FsbG91dChcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIG1zZzogc3RyaW5nLFxuICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgZm9udFNpemU6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbXNnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGAke2ZvbnRTaXplfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMDUwYzE4JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTIpO1xuXG4gICAgdGhpcy5jYWxsb3V0cy5wdXNoKHtcbiAgICAgIHRleHQ6IHR4dCxcbiAgICAgIHZ5OiAtMzYsXG4gICAgICBsaWZlOiAwLFxuICAgICAgbWF4TGlmZTogMS4yNSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25HcmlkQXJjKGNvbG9yOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBiYXkgPSB0aGlzLmdldEJheUJvdW5kcygpO1xuICAgIGNvbnN0IGhvcml6b250YWwgPSBNYXRoLnJhbmRvbSgpID4gMC4zNTtcbiAgICBjb25zdCBwdHM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcbiAgICBjb25zdCBzdGVwcyA9IDg7XG4gICAgaWYgKGhvcml6b250YWwpIHtcbiAgICAgIGNvbnN0IHlCYXNlID0gYmF5LnRvcCArIE1hdGgucmFuZG9tKCkgKiBiYXkuaGVpZ2h0O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgICBwdHMucHVzaCh7XG4gICAgICAgICAgeDogUGhhc2VyLk1hdGguTGluZWFyKGJheS5sZWZ0IC0gMjQsIGJheS5yaWdodCArIDI0LCB0KSxcbiAgICAgICAgICB5OiB5QmFzZSArIChpID09PSAwIHx8IGkgPT09IHN0ZXBzID8gMCA6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDQ0KSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHhCYXNlID0gYmF5LmxlZnQgKyBNYXRoLnJhbmRvbSgpICogYmF5LndpZHRoO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0ID0gaSAvIHN0ZXBzO1xuICAgICAgICBwdHMucHVzaCh7XG4gICAgICAgICAgeDogeEJhc2UgKyAoaSA9PT0gMCB8fCBpID09PSBzdGVwcyA/IDAgOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA0NCksXG4gICAgICAgICAgeTogUGhhc2VyLk1hdGguTGluZWFyKGJheS50b3AsIGJheS5ib3R0b20sIHQpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5hcmNzLnB1c2goeyBwb2ludHM6IHB0cywgY29sb3IsIGxpZmU6IDAsIG1heExpZmU6IDAuMjQgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVHJlZUxhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGxibCBvZiB0aGlzLnRyZWVMYWJlbHMpIGxibC5kZXN0cm95KCk7XG4gICAgdGhpcy50cmVlTGFiZWxzID0gW107XG4gIH1cblxuICBwcml2YXRlIGFkZFRyZWVMYWJlbChcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHN0cjogc3RyaW5nLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBjb2xvcjogc3RyaW5nLFxuICAgIGJnQ29sb3I/OiBzdHJpbmdcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIHN0ciwge1xuICAgICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiBgJHtzaXplfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGJnQ29sb3IsXG4gICAgICAgIHBhZGRpbmc6IGJnQ29sb3IgPyB7IHg6IDYsIHk6IDIgfSA6IHVuZGVmaW5lZCxcbiAgICAgICAgc3Ryb2tlOiAnIzA0MGExNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDcpO1xuICAgIHRoaXMudHJlZUxhYmVscy5wdXNoKHR4dCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFZpc3VhbHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5zdGF0ZUdldHRlcj8uKCk7XG4gICAgaWYgKCFzdGF0ZSkgcmV0dXJuO1xuXG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCBiYXkgPSB0aGlzLmdldEJheUJvdW5kcygpO1xuXG4gICAgLy8gVHVyYmluZSByb3RhdGlvbiAmIHN0YWxsIHJlY292ZXJ5XG4gICAgY29uc3QgdGFyZ2V0U3BlZWQgPVxuICAgICAgc3RhdGUuc2NyZWVuID09PSAnZ2FtZW92ZXInXG4gICAgICAgID8gMC4wNFxuICAgICAgICA6IHN0YXRlLnN0YWxsVGltZXIgPiAwXG4gICAgICAgID8gMC4wM1xuICAgICAgICA6IDAuNzUgKyBzdGF0ZS5vdmVyZHJpdmUgKiAwLjM1O1xuICAgIHRoaXMudHVyYmluZVNwZWVkID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMudHVyYmluZVNwZWVkLCB0YXJnZXRTcGVlZCwgTWF0aC5taW4oMSwgZHQgKiAzLjUpKTtcbiAgICB0aGlzLnR1cmJpbmVBbmdsZSArPSB0aGlzLnR1cmJpbmVTcGVlZCAqIGR0O1xuICAgIHRoaXMuY29yZVNwcml0ZS5zZXRSb3RhdGlvbih0aGlzLnR1cmJpbmVBbmdsZSAqIDAuNDUpO1xuXG4gICAgLy8gQ29yZSB0aW50IHdoZW4gc3RhbGxlZCBvciBvdmVyaGVhdGluZ1xuICAgIGlmIChzdGF0ZS5zdGFsbFRpbWVyID4gMCB8fCBzdGF0ZS5oZWF0ID4gODUpIHtcbiAgICAgIGNvbnN0IGZsYXNoID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMjQpID4gMDtcbiAgICAgIHRoaXMuY29yZVNwcml0ZS5zZXRUaW50KGZsYXNoID8gMHhmZjVhNWEgOiAweGZmYWExZCk7XG4gICAgfSBlbHNlIGlmIChzdGF0ZS5yZXNvbmFuY2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuY29yZVNwcml0ZS5zZXRUaW50KDB4ODBmZmU4KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5jb3JlU3ByaXRlLmNsZWFyVGludCgpO1xuICAgIH1cblxuICAgIC8vIExlbnMgcm90YXRpb24gJiBwdWxzZVxuICAgIHRoaXMubGVuc0ZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5sZW5zRmxhc2ggLSBkdCAqIDIuNCk7XG4gICAgY29uc3QgbGVuc0Jhc2VTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgubWluKHcsIGgpIC8gMTQ1MCwgMC4yMiwgMC40NCk7XG4gICAgY29uc3QgbFB1bHNlID0gMSArIHRoaXMubGVuc0ZsYXNoICogMC4xNCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDMuMCkgKiAwLjAyO1xuICAgIHRoaXMubGVmdExlbnMuc2V0U2NhbGUobGVuc0Jhc2VTY2FsZSAqIGxQdWxzZSkuc2V0Um90YXRpb24odGhpcy5lbGFwc2VkICogMC4yNSk7XG4gICAgdGhpcy5yaWdodExlbnMuc2V0U2NhbGUobGVuc0Jhc2VTY2FsZSAqIGxQdWxzZSkuc2V0Um90YXRpb24oLXRoaXMuZWxhcHNlZCAqIDAuMjUpO1xuXG4gICAgLy8gMS4gRmxhc2hpbmcgQW1iZXIgV2FybmluZyBTaWRlIFBhbmVscyAmIExlbnMgQmVhbXNcbiAgICB0aGlzLmRyYXdXYXJuaW5nUGFuZWxzQW5kQmVhbXMoc3RhdGUsIHcsIGgsIGJheSk7XG5cbiAgICAvLyAyLiBCcmFuY2hpbmcgTXVsdGlwbGljYXRpb24gVHJlZSBvciBQcmltZSBTdHJlYW0gKHJlYnVpbGQgbGFiZWxzIG9ubHkgd2hlbiBzdGF0ZSBjaGFuZ2VzKVxuICAgIGNvbnN0IHNpZyA9IHRoaXMuY29tcHV0ZVRyZWVTaWduYXR1cmUoc3RhdGUsIHcsIGgpO1xuICAgIGlmIChzaWcgIT09IHRoaXMubGFzdFRyZWVTaWduYXR1cmUpIHtcbiAgICAgIHRoaXMubGFzdFRyZWVTaWduYXR1cmUgPSBzaWc7XG4gICAgICB0aGlzLmRyYXdNYXRoVmlzdWFsaXphdGlvbihzdGF0ZSwgYmF5KTtcbiAgICB9XG5cbiAgICAvLyAzLiBTdGVhbSBMZWFrcyAmIEdyaWQgU3Bpa2VzIGF0IGVsZXZhdGVkIGhlYXRcbiAgICBpZiAoc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgJiYgc3RhdGUuaGVhdCA+IDUwKSB7XG4gICAgICBjb25zdCByYXRlID0gUGhhc2VyLk1hdGguTGluZWFyKDEuOCwgNy41LCAoc3RhdGUuaGVhdCAtIDUwKSAvIDUwKTtcbiAgICAgIHRoaXMuc3RlYW1FbWl0QWNjICs9IGR0ICogcmF0ZTtcbiAgICAgIHdoaWxlICh0aGlzLnN0ZWFtRW1pdEFjYyA+PSAxKSB7XG4gICAgICAgIHRoaXMuc3RlYW1FbWl0QWNjIC09IDE7XG4gICAgICAgIGNvbnN0IHZlbnRYID1cbiAgICAgICAgICBNYXRoLnJhbmRvbSgpIDwgMC4zM1xuICAgICAgICAgICAgPyB3ICogMC4yXG4gICAgICAgICAgICA6IE1hdGgucmFuZG9tKCkgPCAwLjVcbiAgICAgICAgICAgID8gdyAqIDAuNVxuICAgICAgICAgICAgOiB3ICogMC44O1xuICAgICAgICB0aGlzLnN0ZWFtUHVmZnMucHVzaCh7XG4gICAgICAgICAgeDogdmVudFggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA2MCxcbiAgICAgICAgICB5OiBoIC0gMTgsXG4gICAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDI2LFxuICAgICAgICAgIHZ5OiAtKDY1ICsgTWF0aC5yYW5kb20oKSAqIDY1KSxcbiAgICAgICAgICByOiAxMCArIE1hdGgucmFuZG9tKCkgKiAxNCxcbiAgICAgICAgICBhbHBoYTogMC40MixcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDEuMCArIE1hdGgucmFuZG9tKCkgKiAwLjYsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiBzdGF0ZS5oZWF0ID4gNzApIHtcbiAgICAgIGNvbnN0IGFyY1JhdGUgPSBQaGFzZXIuTWF0aC5MaW5lYXIoMC43LCAzLjIsIChzdGF0ZS5oZWF0IC0gNzApIC8gMzApO1xuICAgICAgdGhpcy5hcmNFbWl0QWNjICs9IGR0ICogYXJjUmF0ZTtcbiAgICAgIGlmICh0aGlzLmFyY0VtaXRBY2MgPj0gMSkge1xuICAgICAgICB0aGlzLmFyY0VtaXRBY2MgPSAwO1xuICAgICAgICB0aGlzLnNwYXduR3JpZEFyYyhzdGF0ZS5oZWF0ID4gODQgPyAweGZmNDc1NyA6IDB4ZmZhYTFkKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyA0LiBVcGRhdGUgJiBkcmF3IEZYIHBhcnRpY2xlcywgcmVzb25hbmNlIHJpbmcsIGFyY3MsIGNhbGxvdXRzXG4gICAgdGhpcy51cGRhdGVBbmREcmF3RngoZHQsIGJheSk7XG4gIH1cblxuICBwcml2YXRlIGNvbXB1dGVUcmVlU2lnbmF0dXJlKHN0YXRlOiBSZWFjdG9yU3RhdGUsIHc6IG51bWJlciwgaDogbnVtYmVyKTogc3RyaW5nIHtcbiAgICBpZiAoc3RhdGUuY2hhbGxlbmdlLm1vZGUgPT09ICdleHBvbmVudCcpIHtcbiAgICAgIHJldHVybiBgZXhwfCR7d314JHtofXwke3N0YXRlLmJhc2V9XiR7c3RhdGUuZXhwfXx0PSR7c3RhdGUuY2hhbGxlbmdlLnRhcmdldH18cz0ke3N0YXRlLnNjcmVlbn1gO1xuICAgIH1cbiAgICBjb25zdCBzbG90cyA9IHN0YXRlLnByaW1lU2xvdHMubWFwKChzKSA9PiBgJHtzLmJhc2V9XiR7cy5leHB9YCkuam9pbignLCcpO1xuICAgIHJldHVybiBgcHJtfCR7d314JHtofXwke3N0YXRlLmNoYWxsZW5nZS5mYWN0b3JzLmpvaW4oJyonKX18JHtzbG90c318cz0ke3N0YXRlLnNjcmVlbn1gO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V2FybmluZ1BhbmVsc0FuZEJlYW1zKFxuICAgIHN0YXRlOiBSZWFjdG9yU3RhdGUsXG4gICAgdzogbnVtYmVyLFxuICAgIGg6IG51bWJlcixcbiAgICBiYXk6IFJldHVyblR5cGU8UmVhY3RvclNjZW5lWydnZXRCYXlCb3VuZHMnXT5cbiAgKTogdm9pZCB7XG4gICAgdGhpcy53YXJuR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgZGFyayBjb250YWlubWVudCBiYWNrZHJvcCBwbGF0ZSBmb3IgY3J5c3RhbCBjbGFyaXR5IG9mIHRoZSBtYXRoIHRyZWVcbiAgICB0aGlzLndhcm5HZnguZmlsbFN0eWxlKDB4MDUwYzE4LCAwLjUyKTtcbiAgICB0aGlzLndhcm5HZnguZmlsbFJvdW5kZWRSZWN0KFxuICAgICAgYmF5LmxlZnQgLSAxMCxcbiAgICAgIGJheS50b3AgLSA4LFxuICAgICAgYmF5LndpZHRoICsgMjAsXG4gICAgICBiYXkuaGVpZ2h0ICsgMTYsXG4gICAgICAxNFxuICAgICk7XG4gICAgdGhpcy53YXJuR2Z4LmxpbmVTdHlsZSgxLjUsIDB4MjJlNmZmLCAwLjI1ICsgdGhpcy5sZW5zRmxhc2ggKiAwLjM1KTtcbiAgICB0aGlzLndhcm5HZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICBiYXkubGVmdCAtIDEwLFxuICAgICAgYmF5LnRvcCAtIDgsXG4gICAgICBiYXkud2lkdGggKyAyMCxcbiAgICAgIGJheS5oZWlnaHQgKyAxNixcbiAgICAgIDE0XG4gICAgKTtcblxuICAgIC8vIEZvY3VzaW5nIGxlbnMgYmVhbXMgaW50byBjb250YWlubWVudCBiYXlcbiAgICBjb25zdCBiZWFtQWxwaGEgPSAwLjE2ICsgdGhpcy5sZW5zRmxhc2ggKiAwLjM4O1xuICAgIGNvbnN0IGJlYW1Db2xvciA9IHN0YXRlLnN0YWxsVGltZXIgPiAwID8gMHhmZjVhNWEgOiAweDIyZTZmZjtcbiAgICB0aGlzLndhcm5HZngubGluZVN0eWxlKDMgKyB0aGlzLmxlbnNGbGFzaCAqIDQsIGJlYW1Db2xvciwgYmVhbUFscGhhKTtcbiAgICB0aGlzLndhcm5HZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy53YXJuR2Z4Lm1vdmVUbyh0aGlzLmxlZnRMZW5zLnggKyAxOCwgdGhpcy5sZWZ0TGVucy55KTtcbiAgICB0aGlzLndhcm5HZngubGluZVRvKGJheS5sZWZ0LCBiYXkuY3kpO1xuICAgIHRoaXMud2FybkdmeC5tb3ZlVG8odGhpcy5yaWdodExlbnMueCAtIDE4LCB0aGlzLnJpZ2h0TGVucy55KTtcbiAgICB0aGlzLndhcm5HZngubGluZVRvKGJheS5yaWdodCwgYmF5LmN5KTtcbiAgICB0aGlzLndhcm5HZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gRmxhc2hpbmcgQW1iZXIgV2FybmluZyBTaWRlIFBhbmVscyAocHVsc2UgZmFzdGVyIGFzIGhlYXQgY2xpbWJzKVxuICAgIGNvbnN0IGhlYXROb3JtID0gUGhhc2VyLk1hdGguQ2xhbXAoc3RhdGUuaGVhdCAvIDEwMCwgMCwgMSk7XG4gICAgY29uc3QgcHVsc2VGcmVxID0gMS40ICsgaGVhdE5vcm0gKiA2Ljg7XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiBNYXRoLlBJICogMiAqIHB1bHNlRnJlcSk7XG4gICAgY29uc3QgcGFuZWxBbHBoYSA9XG4gICAgICBzdGF0ZS5oZWF0IDwgMzVcbiAgICAgICAgPyAwLjA4ICsgcHVsc2UgKiAwLjA1XG4gICAgICAgIDogUGhhc2VyLk1hdGguTGluZWFyKDAuMTgsIDAuODUsIChzdGF0ZS5oZWF0IC0gMzUpIC8gNjUpICogKDAuNDUgKyAwLjU1ICogcHVsc2UpO1xuICAgIGNvbnN0IHBhbmVsQ29sb3IgPSBzdGF0ZS5oZWF0ID4gODIgPyAweGZmNDc1NyA6IDB4ZmZhYTFkO1xuXG4gICAgY29uc3Qgc3RyaXBXID0gTWF0aC5tYXgoMTIsIE1hdGgubWluKDI0LCB3ICogMC4wMikpO1xuICAgIGNvbnN0IHN0cmlwVG9wID0gYmF5LnRvcDtcbiAgICBjb25zdCBzdHJpcEggPSBiYXkuaGVpZ2h0O1xuICAgIGNvbnN0IHNlZ0NvdW50ID0gNjtcbiAgICBjb25zdCBzZWdHYXAgPSA4O1xuICAgIGNvbnN0IHNlZ0ggPSAoc3RyaXBIIC0gc2VnR2FwICogKHNlZ0NvdW50IC0gMSkpIC8gc2VnQ291bnQ7XG5cbiAgICBmb3IgKGxldCBzaWRlID0gMDsgc2lkZSA8IDI7IHNpZGUrKykge1xuICAgICAgY29uc3Qgc3ggPSBzaWRlID09PSAwID8gMTAgOiB3IC0gMTAgLSBzdHJpcFc7XG4gICAgICAvLyBPdXRlciBnbG93IGJhclxuICAgICAgdGhpcy53YXJuR2Z4LmZpbGxTdHlsZShwYW5lbENvbG9yLCBwYW5lbEFscGhhICogMC4yNSk7XG4gICAgICB0aGlzLndhcm5HZnguZmlsbFJvdW5kZWRSZWN0KHN4IC0gNCwgc3RyaXBUb3AgLSA0LCBzdHJpcFcgKyA4LCBzdHJpcEggKyA4LCA2KTtcblxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzZWdDb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHN5ID0gc3RyaXBUb3AgKyBpICogKHNlZ0ggKyBzZWdHYXApO1xuICAgICAgICBjb25zdCBsaXQgPSAoc2VnQ291bnQgLSBpKSAvIHNlZ0NvdW50IDw9IGhlYXROb3JtICsgMC4xNjtcbiAgICAgICAgdGhpcy53YXJuR2Z4LmZpbGxTdHlsZShwYW5lbENvbG9yLCBsaXQgPyBwYW5lbEFscGhhIDogMC4wOCk7XG4gICAgICAgIHRoaXMud2FybkdmeC5maWxsUm91bmRlZFJlY3Qoc3gsIHN5LCBzdHJpcFcsIHNlZ0gsIDMpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd01hdGhWaXN1YWxpemF0aW9uKFxuICAgIHN0YXRlOiBSZWFjdG9yU3RhdGUsXG4gICAgYmF5OiBSZXR1cm5UeXBlPFJlYWN0b3JTY2VuZVsnZ2V0QmF5Qm91bmRzJ10+XG4gICk6IHZvaWQge1xuICAgIHRoaXMudHJlZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuY2xlYXJUcmVlTGFiZWxzKCk7XG5cbiAgICBpZiAoc3RhdGUuY2hhbGxlbmdlLm1vZGUgPT09ICdleHBvbmVudCcpIHtcbiAgICAgIHRoaXMuZHJhd0JyYW5jaGluZ1RyZWUoc3RhdGUuYmFzZSwgc3RhdGUuZXhwLCBiYXkpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyYXdQcmltZVN0cmVhbShzdGF0ZSwgYmF5KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdCcmFuY2hpbmdUcmVlKFxuICAgIGJhc2U6IG51bWJlcixcbiAgICBleHA6IG51bWJlcixcbiAgICBiYXk6IFJldHVyblR5cGU8UmVhY3RvclNjZW5lWydnZXRCYXlCb3VuZHMnXT5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgY29tcGFjdCA9IGJheS5oZWlnaHQgPCAxODU7XG4gICAgY29uc3QgdG90YWwgPSBldmFsUG93ZXIoYmFzZSwgZXhwKTtcblxuICAgIC8vIFNwZWNpYWwgY2FzZTogZXhwID09PSAwIC0+IFVuaXR5IHB1bHNlXG4gICAgaWYgKGV4cCA9PT0gMCkge1xuICAgICAgdGhpcy50cmVlR2Z4LmZpbGxTdHlsZSgweDIyZTZmZiwgMC4yMik7XG4gICAgICB0aGlzLnRyZWVHZnguZmlsbENpcmNsZShiYXkuY3gsIGJheS5jeSwgY29tcGFjdCA/IDI4IDogMzgpO1xuICAgICAgdGhpcy50cmVlR2Z4LmxpbmVTdHlsZSgzLCAweDdlZjdmZiwgMC45NSk7XG4gICAgICB0aGlzLnRyZWVHZnguc3Ryb2tlQ2lyY2xlKGJheS5jeCwgYmF5LmN5LCBjb21wYWN0ID8gMjggOiAzOCk7XG4gICAgICB0aGlzLmFkZFRyZWVMYWJlbChcbiAgICAgICAgYmF5LmN4LFxuICAgICAgICBiYXkuY3ksXG4gICAgICAgIGAke2Jhc2V9XHUyMDcwID0gMWAsXG4gICAgICAgIGNvbXBhY3QgPyAxNiA6IDIyLFxuICAgICAgICAnI2ZmZmZmZidcbiAgICAgICk7XG4gICAgICB0aGlzLmFkZFRyZWVMYWJlbChcbiAgICAgICAgYmF5LmN4LFxuICAgICAgICBiYXkuY3kgKyAoY29tcGFjdCA/IDQyIDogNTYpLFxuICAgICAgICAnWkVSTyBQT1dFUiA9IFVOSVRZICgxKScsXG4gICAgICAgIGNvbXBhY3QgPyAxMSA6IDEzLFxuICAgICAgICAnIzlkZjdmZidcbiAgICAgICk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQnVpbGQgc3RhZ2UgY29sdW1ucyBsZWZ0LXRvLXJpZ2h0OiBTdGFnZSAxIChiYXNlXjEpIC4uLiBTdGFnZSBleHAgKGJhc2VeZXhwKVxuICAgIGNvbnN0IHN0YWdlcyA9IGV4cDtcbiAgICBjb25zdCBwYWRYID0gTWF0aC5taW4oNzIsIGJheS53aWR0aCAqIDAuMTEpO1xuICAgIGNvbnN0IHVzYWJsZVcgPSBiYXkud2lkdGggLSBwYWRYICogMjtcbiAgICBjb25zdCB1c2FibGVIID0gYmF5LmhlaWdodCAtIChjb21wYWN0ID8gNDggOiA2Nik7XG4gICAgY29uc3QgdG9wWSA9IGJheS50b3AgKyAoY29tcGFjdCA/IDE4IDogMjQpO1xuICAgIGNvbnN0IGZ1bGxFeGFjdFRyZWUgPSB0b3RhbCA8PSAxNiAmJiBiYXNlID49IDIgJiYgZXhwID49IDI7XG5cbiAgICBjb25zdCBzdGFnZVhzOiBudW1iZXJbXSA9IFtdO1xuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc3RhZ2VzOyBzKyspIHtcbiAgICAgIGNvbnN0IHQgPSBzdGFnZXMgPT09IDEgPyAwLjUgOiBzIC8gKHN0YWdlcyAtIDEpO1xuICAgICAgc3RhZ2VYcy5wdXNoKGJheS5sZWZ0ICsgcGFkWCArIHQgKiB1c2FibGVXKTtcbiAgICB9XG5cbiAgICAvLyBDb21wdXRlIG5vZGUgcG9zaXRpb25zIHBlciBzdGFnZVxuICAgIGNvbnN0IHN0YWdlTm9kZXM6IEFycmF5PEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4+ID0gW107XG4gICAgZm9yIChsZXQgcyA9IDA7IHMgPCBzdGFnZXM7IHMrKykge1xuICAgICAgY29uc3Qgc3RhZ2VWYWwgPSBldmFsUG93ZXIoYmFzZSwgcyArIDEpO1xuICAgICAgY29uc3QgY291bnQgPSBmdWxsRXhhY3RUcmVlXG4gICAgICAgID8gc3RhZ2VWYWxcbiAgICAgICAgOiBNYXRoLm1pbihzdGFnZVZhbCwgcyA9PT0gMCA/IE1hdGgubWluKGJhc2UsIDQpIDogTWF0aC5taW4oMTAsIDIgKyBzICogMikpO1xuICAgICAgY29uc3Qgbm9kZXM6IEFycmF5PHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4gPSBbXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgICBjb25zdCB5ID1cbiAgICAgICAgICBjb3VudCA9PT0gMVxuICAgICAgICAgICAgPyB0b3BZICsgdXNhYmxlSCAqIDAuNVxuICAgICAgICAgICAgOiB0b3BZICsgKChpICsgMC41KSAvIGNvdW50KSAqIHVzYWJsZUg7XG4gICAgICAgIG5vZGVzLnB1c2goeyB4OiBzdGFnZVhzW3NdLCB5IH0pO1xuICAgICAgfVxuICAgICAgc3RhZ2VOb2Rlcy5wdXNoKG5vZGVzKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGdsb3dpbmcgY3lhbiBicmFuY2hlcyBjb25uZWN0aW5nIGNvbnNlY3V0aXZlIHN0YWdlc1xuICAgIGZvciAobGV0IHMgPSAwOyBzIDwgc3RhZ2VzIC0gMTsgcysrKSB7XG4gICAgICBjb25zdCBwYXJlbnRzID0gc3RhZ2VOb2Rlc1tzXTtcbiAgICAgIGNvbnN0IGNoaWxkcmVuID0gc3RhZ2VOb2Rlc1tzICsgMV07XG5cbiAgICAgIGZvciAobGV0IGNpID0gMDsgY2kgPCBjaGlsZHJlbi5sZW5ndGg7IGNpKyspIHtcbiAgICAgICAgY29uc3QgcGkgPSBmdWxsRXhhY3RUcmVlXG4gICAgICAgICAgPyBNYXRoLmZsb29yKGNpIC8gYmFzZSlcbiAgICAgICAgICA6IE1hdGguZmxvb3IoKGNpIC8gY2hpbGRyZW4ubGVuZ3RoKSAqIHBhcmVudHMubGVuZ3RoKTtcbiAgICAgICAgY29uc3QgcCA9IHBhcmVudHNbTWF0aC5taW4ocGksIHBhcmVudHMubGVuZ3RoIC0gMSldO1xuICAgICAgICBjb25zdCBjID0gY2hpbGRyZW5bY2ldO1xuXG4gICAgICAgIC8vIE91dGVyIGdsb3cgbGluZVxuICAgICAgICB0aGlzLnRyZWVHZngubGluZVN0eWxlKDUsIDB4MjJlNmZmLCAwLjE4KTtcbiAgICAgICAgdGhpcy50cmVlR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLnRyZWVHZngubW92ZVRvKHAueCwgcC55KTtcbiAgICAgICAgdGhpcy50cmVlR2Z4LmxpbmVUbyhjLngsIGMueSk7XG4gICAgICAgIHRoaXMudHJlZUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gQ3Jpc3AgY3lhbiBjb3JlIGxpbmVcbiAgICAgICAgdGhpcy50cmVlR2Z4LmxpbmVTdHlsZSgxLjgsIDB4OGVmOGZmLCAwLjc4KTtcbiAgICAgICAgdGhpcy50cmVlR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLnRyZWVHZngubW92ZVRvKHAueCwgcC55KTtcbiAgICAgICAgdGhpcy50cmVlR2Z4LmxpbmVUbyhjLngsIGMueSk7XG4gICAgICAgIHRoaXMudHJlZUdmeC5zdHJva2VQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFN0YWdlIG11bHRpcGxpZXIgYmFkZ2UgYmV0d2VlbiBjb2x1bW5zXG4gICAgICBjb25zdCBtaWRYID0gKHN0YWdlWHNbc10gKyBzdGFnZVhzW3MgKyAxXSkgKiAwLjU7XG4gICAgICB0aGlzLmFkZFRyZWVMYWJlbChcbiAgICAgICAgbWlkWCxcbiAgICAgICAgYmF5LnRvcCArIChjb21wYWN0ID8gMTAgOiAxNCksXG4gICAgICAgIGBcdTAwRDcke2Jhc2V9YCxcbiAgICAgICAgY29tcGFjdCA/IDExIDogMTMsXG4gICAgICAgICcjOWRmN2ZmJyxcbiAgICAgICAgJ3JnYmEoOCwgMjgsIDUyLCAwLjg1KSdcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBnbG93aW5nIGNyeXN0YWwgbm9kZXNcbiAgICBmb3IgKGxldCBzID0gMDsgcyA8IHN0YWdlczsgcysrKSB7XG4gICAgICBjb25zdCBub2RlcyA9IHN0YWdlTm9kZXNbc107XG4gICAgICBjb25zdCBpc0xhc3QgPSBzID09PSBzdGFnZXMgLSAxO1xuICAgICAgY29uc3QgciA9IGZ1bGxFeGFjdFRyZWVcbiAgICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcCh1c2FibGVIIC8gKG5vZGVzLmxlbmd0aCAqIDIuNSksIGNvbXBhY3QgPyA0LjUgOiA2LCBjb21wYWN0ID8gMTEgOiAxNSlcbiAgICAgICAgOiBjb21wYWN0XG4gICAgICAgID8gN1xuICAgICAgICA6IDk7XG5cbiAgICAgIGZvciAoY29uc3QgbiBvZiBub2Rlcykge1xuICAgICAgICB0aGlzLnRyZWVHZnguZmlsbFN0eWxlKDB4MjJlNmZmLCBpc0xhc3QgPyAwLjM0IDogMC4yMik7XG4gICAgICAgIHRoaXMudHJlZUdmeC5maWxsQ2lyY2xlKG4ueCwgbi55LCByICogMS42NSk7XG5cbiAgICAgICAgLy8gRGlhbW9uZCBjcnlzdGFsIHNoYXBlXG4gICAgICAgIHRoaXMudHJlZUdmeC5maWxsU3R5bGUoaXNMYXN0ID8gMHhhYWZiZmYgOiAweDIyZTZmZiwgMC45NSk7XG4gICAgICAgIHRoaXMudHJlZUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy50cmVlR2Z4Lm1vdmVUbyhuLngsIG4ueSAtIHIpO1xuICAgICAgICB0aGlzLnRyZWVHZngubGluZVRvKG4ueCArIHIgKiAwLjgyLCBuLnkpO1xuICAgICAgICB0aGlzLnRyZWVHZngubGluZVRvKG4ueCwgbi55ICsgcik7XG4gICAgICAgIHRoaXMudHJlZUdmeC5saW5lVG8obi54IC0gciAqIDAuODIsIG4ueSk7XG4gICAgICAgIHRoaXMudHJlZUdmeC5jbG9zZVBhdGgoKTtcbiAgICAgICAgdGhpcy50cmVlR2Z4LmZpbGxQYXRoKCk7XG4gICAgICB9XG5cbiAgICAgIC8vIFN0YWdlIGN1bXVsYXRpdmUgcmVhZG91dCBhdCBib3R0b20gb2YgY29sdW1uXG4gICAgICBjb25zdCBzdGFnZVZhbCA9IGV2YWxQb3dlcihiYXNlLCBzICsgMSk7XG4gICAgICBjb25zdCBsYWJlbFkgPSBiYXkuYm90dG9tIC0gKGNvbXBhY3QgPyAxMiA6IDE2KTtcbiAgICAgIHRoaXMuYWRkVHJlZUxhYmVsKFxuICAgICAgICBzdGFnZVhzW3NdLFxuICAgICAgICBsYWJlbFksXG4gICAgICAgIGAke2Jhc2V9JHt0b1N1cGVyc2NyaXB0KHMgKyAxKX09JHtzdGFnZVZhbH1gLFxuICAgICAgICBjb21wYWN0ID8gMTEgOiAxNCxcbiAgICAgICAgaXNMYXN0ID8gJyNmZmZmZmYnIDogJyM5ZGY3ZmYnLFxuICAgICAgICBpc0xhc3QgPyAncmdiYSgxNCwgNzIsIDk4LCAwLjkyKScgOiAncmdiYSg4LCAyMCwgMzgsIDAuODUpJ1xuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQcmltZVN0cmVhbShcbiAgICBzdGF0ZTogUmVhY3RvclN0YXRlLFxuICAgIGJheTogUmV0dXJuVHlwZTxSZWFjdG9yU2NlbmVbJ2dldEJheUJvdW5kcyddPlxuICApOiB2b2lkIHtcbiAgICBpZiAoc3RhdGUuY2hhbGxlbmdlLm1vZGUgIT09ICdwcmltZScpIHJldHVybjtcbiAgICBjb25zdCBmYWN0b3JzID0gc3RhdGUuY2hhbGxlbmdlLmZhY3RvcnM7XG4gICAgY29uc3QgY29tcGFjdCA9IGJheS5oZWlnaHQgPCAxODU7XG5cbiAgICAvLyBDb3VudCBkaWFsZWQgZXhwb25lbnRzIHBlciBwcmltZSBmb3IgbGl2ZSB2aXN1YWwgaGlnaGxpZ2h0XG4gICAgY29uc3QgZGlhbGVkTWFwID0gbmV3IE1hcDxudW1iZXIsIG51bWJlcj4oKTtcbiAgICBmb3IgKGNvbnN0IHNsIG9mIHN0YXRlLnByaW1lU2xvdHMpIHtcbiAgICAgIGRpYWxlZE1hcC5zZXQoc2wuYmFzZSwgKGRpYWxlZE1hcC5nZXQoc2wuYmFzZSkgPz8gMCkgKyBzbC5leHApO1xuICAgIH1cbiAgICBjb25zdCB0YXJnZXRNYXAgPSBuZXcgTWFwPG51bWJlciwgbnVtYmVyPigpO1xuICAgIGZvciAoY29uc3QgdCBvZiBzdGF0ZS5jaGFsbGVuZ2UudGVybXMpIHtcbiAgICAgIHRhcmdldE1hcC5zZXQodC5iYXNlLCB0LmV4cCk7XG4gICAgfVxuXG4gICAgY29uc3QgbiA9IGZhY3RvcnMubGVuZ3RoO1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1pbig2NCwgYmF5LndpZHRoICogMC4wOSk7XG4gICAgY29uc3Qgc3BhblcgPSBiYXkud2lkdGggLSBwYWRYICogMjtcbiAgICBjb25zdCBub2RlUiA9IFBoYXNlci5NYXRoLkNsYW1wKHNwYW5XIC8gKG4gKiAyLjgpLCBjb21wYWN0ID8gMTUgOiAyMCwgY29tcGFjdCA/IDIyIDogMzApO1xuICAgIGNvbnN0IGN5ID0gYmF5LmN5IC0gKGNvbXBhY3QgPyA2IDogMTApO1xuXG4gICAgLy8gRW5lcmd5IGNvbmR1aXQgbGluZSBjb25uZWN0aW5nIGFsbCBwcmltZSBub2Rlc1xuICAgIGNvbnN0IGZpcnN0WCA9IG4gPT09IDEgPyBiYXkuY3ggOiBiYXkubGVmdCArIHBhZFg7XG4gICAgY29uc3QgbGFzdFggPSBuID09PSAxID8gYmF5LmN4IDogYmF5LnJpZ2h0IC0gcGFkWDtcbiAgICB0aGlzLnRyZWVHZngubGluZVN0eWxlKDYsIDB4MjJlNmZmLCAwLjE4KTtcbiAgICB0aGlzLnRyZWVHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy50cmVlR2Z4Lm1vdmVUbyhmaXJzdFgsIGN5KTtcbiAgICB0aGlzLnRyZWVHZngubGluZVRvKGxhc3RYLCBjeSk7XG4gICAgdGhpcy50cmVlR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB0aGlzLnRyZWVHZngubGluZVN0eWxlKDIsIDB4OGVmOGZmLCAwLjcyKTtcbiAgICB0aGlzLnRyZWVHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy50cmVlR2Z4Lm1vdmVUbyhmaXJzdFgsIGN5KTtcbiAgICB0aGlzLnRyZWVHZngubGluZVRvKGxhc3RYLCBjeSk7XG4gICAgdGhpcy50cmVlR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgbjsgaSsrKSB7XG4gICAgICBjb25zdCBmID0gZmFjdG9yc1tpXTtcbiAgICAgIGNvbnN0IHQgPSBuID09PSAxID8gMC41IDogaSAvIChuIC0gMSk7XG4gICAgICBjb25zdCB4ID0gZmlyc3RYICsgdCAqIChsYXN0WCAtIGZpcnN0WCk7XG4gICAgICBjb25zdCBjb2wgPSBQUklNRV9DT0xPUlNbZl0gPz8gMHgyMmU2ZmY7XG4gICAgICBjb25zdCBtYXRjaGVkID0gZGlhbGVkTWFwLmdldChmKSA9PT0gdGFyZ2V0TWFwLmdldChmKTtcblxuICAgICAgLy8gR2xvdyBhdXJhXG4gICAgICB0aGlzLnRyZWVHZnguZmlsbFN0eWxlKGNvbCwgbWF0Y2hlZCA/IDAuMzYgOiAwLjE4KTtcbiAgICAgIHRoaXMudHJlZUdmeC5maWxsQ2lyY2xlKHgsIGN5LCBub2RlUiAqIDEuMzgpO1xuXG4gICAgICAvLyBDcnlzdGFsIG9yYlxuICAgICAgdGhpcy50cmVlR2Z4LmZpbGxTdHlsZSgweDBiMWEzMCwgMC45Mik7XG4gICAgICB0aGlzLnRyZWVHZnguZmlsbENpcmNsZSh4LCBjeSwgbm9kZVIpO1xuICAgICAgdGhpcy50cmVlR2Z4LmxpbmVTdHlsZShtYXRjaGVkID8gMy41IDogMi4yLCBjb2wsIDAuOTUpO1xuICAgICAgdGhpcy50cmVlR2Z4LnN0cm9rZUNpcmNsZSh4LCBjeSwgbm9kZVIpO1xuXG4gICAgICB0aGlzLmFkZFRyZWVMYWJlbCh4LCBjeSwgU3RyaW5nKGYpLCBjb21wYWN0ID8gMTYgOiAyMiwgJyNmZmZmZmYnKTtcblxuICAgICAgaWYgKGkgPCBuIC0gMSkge1xuICAgICAgICBjb25zdCBuZXh0WCA9IGZpcnN0WCArICgoaSArIDEpIC8gKG4gLSAxKSkgKiAobGFzdFggLSBmaXJzdFgpO1xuICAgICAgICB0aGlzLmFkZFRyZWVMYWJlbCgoeCArIG5leHRYKSAqIDAuNSwgY3ksICdcdTAwRDcnLCBjb21wYWN0ID8gMTIgOiAxNiwgJyM4Y2IyY2YnKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBCb3R0b20gY29tcHJlc3NlZCBwcmV2aWV3IGJhciBpbnNpZGUgYmF5XG4gICAgY29uc3QgcHJldmlld0V4cHIgPSBzdGF0ZS5wcmltZVNsb3RzXG4gICAgICAubWFwKChzKSA9PiBgJHtzLmJhc2V9JHt0b1N1cGVyc2NyaXB0KHMuZXhwKX1gKVxuICAgICAgLmpvaW4oJyBcdTAwRDcgJyk7XG4gICAgbGV0IGRpYWxlZFByb2QgPSAxO1xuICAgIGZvciAoY29uc3QgcyBvZiBzdGF0ZS5wcmltZVNsb3RzKSBkaWFsZWRQcm9kICo9IGV2YWxQb3dlcihzLmJhc2UsIHMuZXhwKTtcbiAgICB0aGlzLmFkZFRyZWVMYWJlbChcbiAgICAgIGJheS5jeCxcbiAgICAgIGJheS5ib3R0b20gLSAoY29tcGFjdCA/IDE0IDogMjApLFxuICAgICAgYENPTVBSRVNTRUQ6ICR7cHJldmlld0V4cHJ9ID0gJHtkaWFsZWRQcm9kfSAgKFNUUkVBTSA9ICR7c3RhdGUuY2hhbGxlbmdlLnByb2R1Y3R9KWAsXG4gICAgICBjb21wYWN0ID8gMTEgOiAxNCxcbiAgICAgIGRpYWxlZFByb2QgPT09IHN0YXRlLmNoYWxsZW5nZS5wcm9kdWN0ID8gJyM3ZmZmZTAnIDogJyM5ZGY3ZmYnLFxuICAgICAgJ3JnYmEoOCwgMjIsIDQyLCAwLjkpJ1xuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUFuZERyYXdGeChcbiAgICBkdDogbnVtYmVyLFxuICAgIGJheTogUmV0dXJuVHlwZTxSZWFjdG9yU2NlbmVbJ2dldEJheUJvdW5kcyddPlxuICApOiB2b2lkIHtcbiAgICB0aGlzLmZ4R2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBDcnlzdGFsIFJlc29uYW5jZSBTaG9ja3dhdmUgUmluZ1xuICAgIGlmICh0aGlzLnB1bHNlUmluZ0FscGhhID4gMCkge1xuICAgICAgdGhpcy5wdWxzZVJpbmdSYWRpdXMgKz0gZHQgKiA0MjA7XG4gICAgICB0aGlzLnB1bHNlUmluZ0FscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5wdWxzZVJpbmdBbHBoYSAtIGR0ICogMS40KTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDQsIDB4NWVmZmUyLCB0aGlzLnB1bHNlUmluZ0FscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKGJheS5jeCwgYmF5LmN5LCB0aGlzLnB1bHNlUmluZ1JhZGl1cyk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLCAweDIyZTZmZiwgdGhpcy5wdWxzZVJpbmdBbHBoYSAqIDAuNik7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShiYXkuY3gsIGJheS5jeSwgdGhpcy5wdWxzZVJpbmdSYWRpdXMgKiAwLjc4KTtcbiAgICB9XG5cbiAgICAvLyBTdGVhbSBQdWZmc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnN0ZWFtUHVmZnMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnN0ZWFtUHVmZnNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnN0ZWFtUHVmZnMuc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC5yICs9IGR0ICogMTg7XG4gICAgICBjb25zdCBhID0gcC5hbHBoYSAqICgxIC0gcC5saWZlIC8gcC5tYXhMaWZlKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKDB4ZDhmMGZmLCBhKTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5yKTtcbiAgICB9XG5cbiAgICAvLyBTcGFya3NcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zcGFya3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHNwID0gdGhpcy5zcGFya3NbaV07XG4gICAgICBzcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHNwLmxpZmUgPj0gc3AubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnNwYXJrcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgc3AueCArPSBzcC52eCAqIGR0O1xuICAgICAgc3AueSArPSBzcC52eSAqIGR0O1xuICAgICAgc3AudnkgKz0gMTIwICogZHQ7XG4gICAgICBjb25zdCBhID0gMSAtIHNwLmxpZmUgLyBzcC5tYXhMaWZlO1xuICAgICAgdGhpcy5meEdmeC5maWxsU3R5bGUoc3AuY29sb3IsIGEpO1xuICAgICAgdGhpcy5meEdmeC5maWxsQ2lyY2xlKHNwLngsIHNwLnksIDMuMik7XG4gICAgfVxuXG4gICAgLy8gRWxlY3RyaWMgR3JpZCBTcGlrZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5hcmNzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBhcmMgPSB0aGlzLmFyY3NbaV07XG4gICAgICBhcmMubGlmZSArPSBkdDtcbiAgICAgIGlmIChhcmMubGlmZSA+PSBhcmMubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmFyY3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGEgPSAxIC0gYXJjLmxpZmUgLyBhcmMubWF4TGlmZTtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgYXJjLmNvbG9yLCBhKTtcbiAgICAgIHRoaXMuZnhHZnguYmVnaW5QYXRoKCk7XG4gICAgICBhcmMucG9pbnRzLmZvckVhY2goKHB0LCBpZHgpID0+IHtcbiAgICAgICAgaWYgKGlkeCA9PT0gMCkgdGhpcy5meEdmeC5tb3ZlVG8ocHQueCwgcHQueSk7XG4gICAgICAgIGVsc2UgdGhpcy5meEdmeC5saW5lVG8ocHQueCwgcHQueSk7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIENhbGxvdXRzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuY2FsbG91dHMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNhbGxvdXRzW2ldO1xuICAgICAgYy5saWZlICs9IGR0O1xuICAgICAgaWYgKGMubGlmZSA+PSBjLm1heExpZmUpIHtcbiAgICAgICAgYy50ZXh0LmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5jYWxsb3V0cy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgYy50ZXh0LnkgKz0gYy52eSAqIGR0O1xuICAgICAgYy50ZXh0LnNldEFscGhhKDEgLSBNYXRoLnBvdyhjLmxpZmUgLyBjLm1heExpZmUsIDEuOCkpO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbigwLjA1LCBkZWx0YSAvIDEwMDApO1xuICAgIHRoaXMuc3RlcFZpc3VhbHMoZHQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgQ2hhbGxlbmdlLCBFeHBvbmVudENoYWxsZW5nZSwgUHJpbWVDaGFsbGVuZ2UsIFByaW1lU2xvdCwgUHJpbWVUZXJtIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBBTExPV0VEX1BSSU1FUyA9IFsyLCAzLCA1LCA3XSBhcyBjb25zdDtcblxuZXhwb3J0IGNvbnN0IE1JTl9CQVNFID0gMTtcbmV4cG9ydCBjb25zdCBNQVhfQkFTRSA9IDEwO1xuZXhwb3J0IGNvbnN0IE1JTl9FWFAgPSAwO1xuZXhwb3J0IGNvbnN0IE1BWF9FWFAgPSA2O1xuXG5jb25zdCBTVEFHRTFfRVhQT05FTlRTOiBBcnJheTxbbnVtYmVyLCBudW1iZXJdPiA9IFtcbiAgWzIsIDRdLCAvLyAxNiAoY2xhc3NpYyAyXjQgdnMgMng0PTgpXG4gIFsyLCAzXSwgLy8gOFxuICBbMywgMl0sIC8vIDlcbiAgWzMsIDNdLCAvLyAyN1xuICBbNSwgMl0sIC8vIDI1XG4gIFs0LCAyXSwgLy8gMTZcbiAgWzIsIDVdLCAvLyAzMlxuXTtcblxuY29uc3QgU1RBR0UyX0VYUE9ORU5UUzogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXG4gIFszLCA0XSwgLy8gODFcbiAgWzQsIDNdLCAvLyA2NFxuICBbNSwgM10sIC8vIDEyNVxuICBbNiwgMl0sIC8vIDM2XG4gIFs3LCAyXSwgLy8gNDlcbiAgWzIsIDZdLCAvLyA2NFxuICBbMTAsIDJdLCAvLyAxMDBcbiAgWzgsIDJdLCAvLyA2NFxuXTtcblxuY29uc3QgU1RBR0UzX0VYUE9ORU5UUzogQXJyYXk8W251bWJlciwgbnVtYmVyXT4gPSBbXG4gIFsxMCwgM10sIC8vIDEwMDBcbiAgWzYsIDNdLCAvLyAyMTZcbiAgWzMsIDVdLCAvLyAyNDNcbiAgWzQsIDRdLCAvLyAyNTZcbiAgWzcsIDNdLCAvLyAzNDNcbiAgWzUsIDRdLCAvLyA2MjVcbiAgWzksIDJdLCAvLyA4MVxuICBbOCwgM10sIC8vIDUxMlxuICBbOSwgM10sIC8vIDcyOVxuXTtcblxuY29uc3QgUFJJTUVfUE9PTFNfMjogUHJpbWVUZXJtW11bXSA9IFtcbiAgW3sgYmFzZTogMiwgZXhwOiAyIH0sIHsgYmFzZTogMywgZXhwOiAzIH1dLCAvLyAyXHUwMEQ3Mlx1MDBENzNcdTAwRDczXHUwMEQ3MyA9IDEwOFxuICBbeyBiYXNlOiAyLCBleHA6IDMgfSwgeyBiYXNlOiAzLCBleHA6IDIgfV0sIC8vIDJcdTAwRDcyXHUwMEQ3Mlx1MDBENzNcdTAwRDczID0gNzJcbiAgW3sgYmFzZTogMiwgZXhwOiAyIH0sIHsgYmFzZTogNSwgZXhwOiAyIH1dLCAvLyAyXHUwMEQ3Mlx1MDBENzVcdTAwRDc1ID0gMTAwXG4gIFt7IGJhc2U6IDIsIGV4cDogMyB9LCB7IGJhc2U6IDUsIGV4cDogMiB9XSwgLy8gMlx1MDBENzJcdTAwRDcyXHUwMEQ3NVx1MDBENzUgPSAyMDBcbiAgW3sgYmFzZTogMywgZXhwOiAyIH0sIHsgYmFzZTogNSwgZXhwOiAyIH1dLCAvLyAzXHUwMEQ3M1x1MDBENzVcdTAwRDc1ID0gMjI1XG4gIFt7IGJhc2U6IDIsIGV4cDogNCB9LCB7IGJhc2U6IDMsIGV4cDogMiB9XSwgLy8gMTQ0XG4gIFt7IGJhc2U6IDIsIGV4cDogMiB9LCB7IGJhc2U6IDcsIGV4cDogMiB9XSwgLy8gMTk2XG4gIFt7IGJhc2U6IDMsIGV4cDogMyB9LCB7IGJhc2U6IDUsIGV4cDogMiB9XSwgLy8gNjc1XG4gIFt7IGJhc2U6IDIsIGV4cDogMyB9LCB7IGJhc2U6IDcsIGV4cDogMiB9XSwgLy8gMzkyXG5dO1xuXG5jb25zdCBQUklNRV9QT09MU18zOiBQcmltZVRlcm1bXVtdID0gW1xuICBbeyBiYXNlOiAyLCBleHA6IDIgfSwgeyBiYXNlOiAzLCBleHA6IDIgfSwgeyBiYXNlOiA1LCBleHA6IDEgfV0sIC8vIDE4MFxuICBbeyBiYXNlOiAyLCBleHA6IDMgfSwgeyBiYXNlOiAzLCBleHA6IDEgfSwgeyBiYXNlOiA1LCBleHA6IDIgfV0sIC8vIDYwMFxuICBbeyBiYXNlOiAyLCBleHA6IDIgfSwgeyBiYXNlOiAzLCBleHA6IDMgfSwgeyBiYXNlOiA1LCBleHA6IDEgfV0sIC8vIDU0MFxuICBbeyBiYXNlOiAyLCBleHA6IDEgfSwgeyBiYXNlOiAzLCBleHA6IDIgfSwgeyBiYXNlOiA3LCBleHA6IDIgfV0sIC8vIDg4MlxuICBbeyBiYXNlOiAyLCBleHA6IDIgfSwgeyBiYXNlOiA1LCBleHA6IDIgfSwgeyBiYXNlOiA3LCBleHA6IDEgfV0sIC8vIDcwMFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGV2YWxQb3dlcihiYXNlOiBudW1iZXIsIGV4cDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgucG93KGJhc2UsIGV4cCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiB0b1N1cGVyc2NyaXB0KG46IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IG1hcDogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgICAnMCc6ICdcdTIwNzAnLFxuICAgICcxJzogJ1x1MDBCOScsXG4gICAgJzInOiAnXHUwMEIyJyxcbiAgICAnMyc6ICdcdTAwQjMnLFxuICAgICc0JzogJ1x1MjA3NCcsXG4gICAgJzUnOiAnXHUyMDc1JyxcbiAgICAnNic6ICdcdTIwNzYnLFxuICAgICc3JzogJ1x1MjA3NycsXG4gICAgJzgnOiAnXHUyMDc4JyxcbiAgICAnOSc6ICdcdTIwNzknLFxuICB9O1xuICByZXR1cm4gU3RyaW5nKG4pXG4gICAgLnNwbGl0KCcnKVxuICAgIC5tYXAoKGNoKSA9PiBtYXBbY2hdID8/IGNoKVxuICAgIC5qb2luKCcnKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEV4cGFuZGVkKGJhc2U6IG51bWJlciwgZXhwOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoZXhwID09PSAwKSByZXR1cm4gJzEnO1xuICBpZiAoZXhwID09PSAxKSByZXR1cm4gU3RyaW5nKGJhc2UpO1xuICByZXR1cm4gQXJyYXkoZXhwKS5maWxsKFN0cmluZyhiYXNlKSkuam9pbignIFx1MDBENyAnKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIG1ha2VFeHBvbmVudENoYWxsZW5nZShcbiAgYmFzZTogbnVtYmVyLFxuICBleHA6IG51bWJlcixcbiAgYWxsb3dFeHBPbmVPclplcm8gPSBmYWxzZVxuKTogRXhwb25lbnRDaGFsbGVuZ2Uge1xuICBjb25zdCB0YXJnZXQgPSBldmFsUG93ZXIoYmFzZSwgZXhwKTtcbiAgY29uc3QgaGludFRleHQgPSBhbGxvd0V4cE9uZU9yWmVyb1xuICAgID8gJ0FueSBub24temVybyBiYXNlIHRvIHRoZSAwIHBvd2VyIGVxdWFscyAxJ1xuICAgIDogJ0RpYWwgQmFzZSBeIEV4cG9uZW50JztcbiAgcmV0dXJuIHtcbiAgICBtb2RlOiAnZXhwb25lbnQnLFxuICAgIHRhcmdldCxcbiAgICBhbGxvd0V4cE9uZU9yWmVybyxcbiAgICBoaW50VGV4dCxcbiAgICBjYW5vbmljYWxCYXNlOiBiYXNlLFxuICAgIGNhbm9uaWNhbEV4cDogZXhwLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gbWFrZVByaW1lQ2hhbGxlbmdlKHRlcm1zOiBQcmltZVRlcm1bXSk6IFByaW1lQ2hhbGxlbmdlIHtcbiAgY29uc3QgZmFjdG9yczogbnVtYmVyW10gPSBbXTtcbiAgbGV0IHByb2R1Y3QgPSAxO1xuICBmb3IgKGNvbnN0IHQgb2YgdGVybXMpIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHQuZXhwOyBpKyspIHtcbiAgICAgIGZhY3RvcnMucHVzaCh0LmJhc2UpO1xuICAgICAgcHJvZHVjdCAqPSB0LmJhc2U7XG4gICAgfVxuICB9XG4gIHJldHVybiB7XG4gICAgbW9kZTogJ3ByaW1lJyxcbiAgICBmYWN0b3JzLFxuICAgIHRlcm1zOiB0ZXJtcy5tYXAoKHQpID0+ICh7IC4uLnQgfSkpLFxuICAgIHByb2R1Y3QsXG4gICAgc2xvdENvdW50OiB0ZXJtcy5sZW5ndGgsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZUNoYWxsZW5nZShcbiAgY2hlY2tzQ2xlYXJlZDogbnVtYmVyLFxuICBwcmV2VGFyZ2V0OiBudW1iZXJcbik6IENoYWxsZW5nZSB7XG4gIC8vIEZpcnN0IGNoZWNrIGlzIGFsd2F5cyB0aGUgc2lnbmF0dXJlIDJeNCA9IDE2IGxlc3NvbiFcbiAgaWYgKGNoZWNrc0NsZWFyZWQgPT09IDApIHtcbiAgICByZXR1cm4gbWFrZUV4cG9uZW50Q2hhbGxlbmdlKDIsIDQsIGZhbHNlKTtcbiAgfVxuICAvLyBTZWNvbmQgY2hlY2sgaXMgYW5vdGhlciBxdWljayBleHBvbmVudCBjaGVjayAoZS5nLiAzXjMgPSAyNylcbiAgaWYgKGNoZWNrc0NsZWFyZWQgPT09IDEpIHtcbiAgICByZXR1cm4gbWFrZUV4cG9uZW50Q2hhbGxlbmdlKDMsIDMsIGZhbHNlKTtcbiAgfVxuICAvLyBUaGlyZCBjaGVjayBpbnRyb2R1Y2VzIFByaW1lLUZhY3Rvcml6YXRpb24gQ29tcHJlc3Npb24hXG4gIGlmIChjaGVja3NDbGVhcmVkID09PSAyKSB7XG4gICAgcmV0dXJuIG1ha2VQcmltZUNoYWxsZW5nZShbXG4gICAgICB7IGJhc2U6IDIsIGV4cDogMiB9LFxuICAgICAgeyBiYXNlOiAzLCBleHA6IDMgfSxcbiAgICBdKTtcbiAgfVxuXG4gIGNvbnN0IHN0YWdlID0gTWF0aC5mbG9vcihjaGVja3NDbGVhcmVkIC8gMykgKyAxO1xuICAvLyBBbHRlcm5hdGUgYmV0d2VlbiBleHBvbmVudCBhbmQgcHJpbWUgY29tcHJlc3Npb24gKH40NSUgcHJpbWUgZnJvbSBzdGFnZSAyKylcbiAgY29uc3Qgd2FudFByaW1lID0gY2hlY2tzQ2xlYXJlZCAlIDIgPT09IDA7XG5cbiAgaWYgKHdhbnRQcmltZSkge1xuICAgIGNvbnN0IHBvb2wgPSBzdGFnZSA+PSA0ICYmIGNoZWNrc0NsZWFyZWQgJSA0ID09PSAwID8gUFJJTUVfUE9PTFNfMyA6IFBSSU1FX1BPT0xTXzI7XG4gICAgZm9yIChsZXQgYXR0ZW1wdCA9IDA7IGF0dGVtcHQgPCA4OyBhdHRlbXB0KyspIHtcbiAgICAgIGNvbnN0IHBpY2sgPSBwb29sW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIHBvb2wubGVuZ3RoKV07XG4gICAgICBjb25zdCBjaCA9IG1ha2VQcmltZUNoYWxsZW5nZShwaWNrKTtcbiAgICAgIGlmIChjaC5wcm9kdWN0ICE9PSBwcmV2VGFyZ2V0KSByZXR1cm4gY2g7XG4gICAgfVxuICAgIHJldHVybiBtYWtlUHJpbWVDaGFsbGVuZ2UocG9vbFswXSk7XG4gIH1cblxuICAvLyBPY2Nhc2lvbmFsIHplcm8tZXhwb25lbnQgY2hlY2sgaW4gc3RhZ2UgMytcbiAgaWYgKHN0YWdlID49IDMgJiYgY2hlY2tzQ2xlYXJlZCAlIDcgPT09IDAgJiYgcHJldlRhcmdldCAhPT0gMSkge1xuICAgIHJldHVybiBtYWtlRXhwb25lbnRDaGFsbGVuZ2UoNSwgMCwgdHJ1ZSk7XG4gIH1cblxuICBjb25zdCBwb29sID1cbiAgICBzdGFnZSA8PSAxXG4gICAgICA/IFNUQUdFMV9FWFBPTkVOVFNcbiAgICAgIDogc3RhZ2UgPT09IDJcbiAgICAgID8gU1RBR0UyX0VYUE9ORU5UU1xuICAgICAgOiBbLi4uU1RBR0UyX0VYUE9ORU5UUywgLi4uU1RBR0UzX0VYUE9ORU5UU107XG5cbiAgZm9yIChsZXQgYXR0ZW1wdCA9IDA7IGF0dGVtcHQgPCAxMDsgYXR0ZW1wdCsrKSB7XG4gICAgY29uc3QgW2IsIGVdID0gcG9vbFtNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBwb29sLmxlbmd0aCldO1xuICAgIGlmIChldmFsUG93ZXIoYiwgZSkgIT09IHByZXZUYXJnZXQpIHtcbiAgICAgIHJldHVybiBtYWtlRXhwb25lbnRDaGFsbGVuZ2UoYiwgZSwgZmFsc2UpO1xuICAgIH1cbiAgfVxuICBjb25zdCBbYiwgZV0gPSBwb29sWzBdO1xuICByZXR1cm4gbWFrZUV4cG9uZW50Q2hhbGxlbmdlKGIsIGUsIGZhbHNlKTtcbn1cblxuZXhwb3J0IGludGVyZmFjZSBFeHBvbmVudENoZWNrUmVzdWx0IHtcbiAgc3RhdHVzOiAnY29ycmVjdCcgfCAnbXVsdF90cmFwJyB8ICdleHBfb25lX2hpbnQnIHwgJ3Rvb19sb3cnIHwgJ3Rvb19oaWdoJztcbiAgbWVzc2FnZTogc3RyaW5nO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVFeHBvbmVudFN1Ym1pc3Npb24oXG4gIGNoYWxsZW5nZTogRXhwb25lbnRDaGFsbGVuZ2UsXG4gIGJhc2U6IG51bWJlcixcbiAgZXhwOiBudW1iZXJcbik6IEV4cG9uZW50Q2hlY2tSZXN1bHQge1xuICBjb25zdCBhY3R1YWwgPSBldmFsUG93ZXIoYmFzZSwgZXhwKTtcbiAgY29uc3QgbXVsdFZhbHVlID0gYmFzZSAqIGV4cDtcblxuICAvLyBDaGVjayBpZiBwbGF5ZXIgZmVsbCBmb3IgdGhlIHNpbXBsZSBtdWx0aXBsaWNhdGlvbiB0cmFwIChiYXNlICogZXhwID09PSB0YXJnZXQpXG4gIC8vIHdoaWxlIGFjdHVhbCAhPT0gdGFyZ2V0IChlLmcuIHRhcmdldD04LCBwbGF5ZXIgc3VibWl0cyAyXjQgYmVjYXVzZSAyeDQ9OCwgb3IgdGFyZ2V0PTksIHN1Ym1pdHMgM14zKVxuICBpZiAoYWN0dWFsICE9PSBjaGFsbGVuZ2UudGFyZ2V0ICYmIG11bHRWYWx1ZSA9PT0gY2hhbGxlbmdlLnRhcmdldCAmJiBleHAgPj0gMikge1xuICAgIHJldHVybiB7XG4gICAgICBzdGF0dXM6ICdtdWx0X3RyYXAnLFxuICAgICAgbWVzc2FnZTogYFRVUkJJTkUgU1RBTEwhICR7YmFzZX0ke3RvU3VwZXJzY3JpcHQoZXhwKX0gPSAke2Zvcm1hdEV4cGFuZGVkKGJhc2UsIGV4cCl9ID0gJHthY3R1YWx9LCBub3QgJHtiYXNlfSBcdTAwRDcgJHtleHB9ID0gJHttdWx0VmFsdWV9IWAsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChhY3R1YWwgPT09IGNoYWxsZW5nZS50YXJnZXQpIHtcbiAgICBpZiAoIWNoYWxsZW5nZS5hbGxvd0V4cE9uZU9yWmVybyAmJiBleHAgPT09IDEgJiYgY2hhbGxlbmdlLnRhcmdldCA+IDEpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHN0YXR1czogJ2V4cF9vbmVfaGludCcsXG4gICAgICAgIG1lc3NhZ2U6IGBBTVBMSUZZIFdJVEggRVhQT05FTlQgXHUyMjY1IDIgKGRvbid0IGp1c3QgdXNlICR7YmFzZX1cdTAwQjkgPSAke2Jhc2V9KWAsXG4gICAgICB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgc3RhdHVzOiAnY29ycmVjdCcsXG4gICAgICBtZXNzYWdlOiBgUkVTT05BTkNFIExPQ0tFRCEgJHtiYXNlfSR7dG9TdXBlcnNjcmlwdChleHApfSA9ICR7YWN0dWFsfSBNV2AsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChhY3R1YWwgPCBjaGFsbGVuZ2UudGFyZ2V0KSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHN0YXR1czogJ3Rvb19sb3cnLFxuICAgICAgbWVzc2FnZTogYE9VVFBVVCAke2Jhc2V9JHt0b1N1cGVyc2NyaXB0KGV4cCl9ID0gJHthY3R1YWx9IE1XIFx1MjAxNCBUT08gTE9XIChOZWVkICR7Y2hhbGxlbmdlLnRhcmdldH0gTVcpYCxcbiAgICB9O1xuICB9XG4gIHJldHVybiB7XG4gICAgc3RhdHVzOiAndG9vX2hpZ2gnLFxuICAgIG1lc3NhZ2U6IGBPVVRQVVQgJHtiYXNlfSR7dG9TdXBlcnNjcmlwdChleHApfSA9ICR7YWN0dWFsfSBNVyBcdTIwMTQgVE9PIEhJR0ggKE5lZWQgJHtjaGFsbGVuZ2UudGFyZ2V0fSBNVylgLFxuICB9O1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIFByaW1lQ2hlY2tSZXN1bHQge1xuICBzdGF0dXM6ICdjb3JyZWN0JyB8ICdtdWx0X3RyYXAnIHwgJ3dyb25nJztcbiAgbWVzc2FnZTogc3RyaW5nO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVQcmltZVN1Ym1pc3Npb24oXG4gIGNoYWxsZW5nZTogUHJpbWVDaGFsbGVuZ2UsXG4gIHNsb3RzOiBQcmltZVNsb3RbXVxuKTogUHJpbWVDaGVja1Jlc3VsdCB7XG4gIC8vIEJ1aWxkIHRhcmdldCBtYXA6IGJhc2UgLT4gZXhwXG4gIGNvbnN0IHRhcmdldE1hcCA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG4gIGZvciAoY29uc3QgdCBvZiBjaGFsbGVuZ2UudGVybXMpIHtcbiAgICB0YXJnZXRNYXAuc2V0KHQuYmFzZSwgKHRhcmdldE1hcC5nZXQodC5iYXNlKSA/PyAwKSArIHQuZXhwKTtcbiAgfVxuXG4gIC8vIEJ1aWxkIHBsYXllciBtYXA6IGJhc2UgLT4gZXhwIChjb21iaW5pbmcgZHVwbGljYXRlIGJhc2VzIGlmIGFueSlcbiAgY29uc3QgcGxheWVyTWFwID0gbmV3IE1hcDxudW1iZXIsIG51bWJlcj4oKTtcbiAgbGV0IHBsYXllclByb2R1Y3QgPSAxO1xuICBmb3IgKGNvbnN0IHMgb2Ygc2xvdHMpIHtcbiAgICBwbGF5ZXJNYXAuc2V0KHMuYmFzZSwgKHBsYXllck1hcC5nZXQocy5iYXNlKSA/PyAwKSArIHMuZXhwKTtcbiAgICBwbGF5ZXJQcm9kdWN0ICo9IGV2YWxQb3dlcihzLmJhc2UsIHMuZXhwKTtcbiAgfVxuXG4gIC8vIEV4YWN0IGZhY3RvciBleHBvbmVudCBtYXRjaCAob3JkZXItaW5kZXBlbmRlbnQpXG4gIGlmIChwbGF5ZXJNYXAuc2l6ZSA9PT0gdGFyZ2V0TWFwLnNpemUpIHtcbiAgICBsZXQgYWxsTWF0Y2ggPSB0cnVlO1xuICAgIGZvciAoY29uc3QgW2IsIGVdIG9mIHRhcmdldE1hcC5lbnRyaWVzKCkpIHtcbiAgICAgIGlmIChwbGF5ZXJNYXAuZ2V0KGIpICE9PSBlKSB7XG4gICAgICAgIGFsbE1hdGNoID0gZmFsc2U7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYWxsTWF0Y2gpIHtcbiAgICAgIGNvbnN0IGV4cHIgPSBjaGFsbGVuZ2UudGVybXNcbiAgICAgICAgLm1hcCgodCkgPT4gYCR7dC5iYXNlfSR7dG9TdXBlcnNjcmlwdCh0LmV4cCl9YClcbiAgICAgICAgLmpvaW4oJyBcdTAwRDcgJyk7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzdGF0dXM6ICdjb3JyZWN0JyxcbiAgICAgICAgbWVzc2FnZTogYFNUUkVBTSBDT01QUkVTU0VEISAke2V4cHJ9ID0gJHtjaGFsbGVuZ2UucHJvZHVjdH1gLFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICAvLyBEZXRlY3QgaWYgcGxheWVyIHNldCBleHBvbmVudCBlcXVhbCB0byB0aGUgc3VtL3Byb2R1Y3Qgb2YgZmFjdG9ycyBpbnN0ZWFkIG9mIGNvdW50XG4gIGZvciAoY29uc3QgcyBvZiBzbG90cykge1xuICAgIGNvbnN0IHRhcmdldEV4cCA9IHRhcmdldE1hcC5nZXQocy5iYXNlKTtcbiAgICBpZiAodGFyZ2V0RXhwICYmIHMuZXhwID09PSBzLmJhc2UgKiB0YXJnZXRFeHApIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHN0YXR1czogJ211bHRfdHJhcCcsXG4gICAgICAgIG1lc3NhZ2U6IGBUVVJCSU5FIFNUQUxMISBDb3VudCBob3cgbWFueSAke3MuYmFzZX1zIGFwcGVhciAoJHt0YXJnZXRFeHB9KSwgZG9uJ3QgbXVsdGlwbHkgJHtzLmJhc2V9XHUwMEQ3JHt0YXJnZXRFeHB9IWAsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIC8vIEdpdmUgc3BlY2lmaWMgaGVscGZ1bCBmZWVkYmFja1xuICBmb3IgKGNvbnN0IFtiLCBlXSBvZiB0YXJnZXRNYXAuZW50cmllcygpKSB7XG4gICAgY29uc3QgZ290ID0gcGxheWVyTWFwLmdldChiKSA/PyAwO1xuICAgIGlmIChnb3QgPT09IDApIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIHN0YXR1czogJ3dyb25nJyxcbiAgICAgICAgbWVzc2FnZTogYE1JU1NJTkcgUFJJTUUgQkFTRSAke2J9IFx1MjAxNCBjaGVjayBlYWNoIGZhY3RvciBpbiB0aGUgc3RyZWFtIWAsXG4gICAgICB9O1xuICAgIH1cbiAgICBpZiAoZ290ICE9PSBlKSB7XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzdGF0dXM6ICd3cm9uZycsXG4gICAgICAgIG1lc3NhZ2U6IGBDT1VOVCBQUklNRSAke2J9IEFHQUlOIFx1MjAxNCBzdHJlYW0gaGFzICR7ZX0gZmFjdG9yJHtlID4gMSA/ICdzJyA6ICcnfSBvZiAke2J9LCBub3QgJHtnb3R9YCxcbiAgICAgIH07XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBzdGF0dXM6ICd3cm9uZycsXG4gICAgbWVzc2FnZTogYFNUUkVBTSBNSVNNQVRDSCAoJHtwbGF5ZXJQcm9kdWN0fSBcdTIyNjAgJHtjaGFsbGVuZ2UucHJvZHVjdH0pIFx1MjAxNCBjaGVjayBwcmltZSBiYXNlcyAmIGV4cG9uZW50c2AsXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgUmVhY3RvclN0YXRlIH0gZnJvbSAnLi90eXBlcyc7XG5pbXBvcnQgeyBBTExPV0VEX1BSSU1FUywgZXZhbFBvd2VyLCBmb3JtYXRFeHBhbmRlZCwgdG9TdXBlcnNjcmlwdCB9IGZyb20gJy4vY2hhbGxlbmdlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgSHVkQ2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbkFkanVzdEJhc2U6IChkZWx0YTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkFkanVzdEV4cDogKGRlbHRhOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uQ3ljbGVQcmltZUJhc2U6IChzbG90SW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb25BZGp1c3RQcmltZUV4cDogKHNsb3RJbmRleDogbnVtYmVyLCBkZWx0YTogbnVtYmVyKSA9PiB2b2lkO1xuICBvblN1Ym1pdDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNdXRlOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgUmVhY3Rvckh1ZCB7XG4gIHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcztcblxuICBwcml2YXRlIGVsU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGVsU3RhZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0YWdlJykhO1xuICBwcml2YXRlIGVsT3ZlcmRyaXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1vdmVyZHJpdmUnKSE7XG4gIHByaXZhdGUgZWxIZWF0VGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaGVhdC10ZXh0JykhO1xuICBwcml2YXRlIGVsSGVhdEZpbGwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWhlYXQtZmlsbCcpITtcbiAgcHJpdmF0ZSBlbEJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsRGlyZWN0aXZlQ2FyZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdkaXJlY3RpdmUtY2FyZCcpITtcbiAgcHJpdmF0ZSBlbE1vZGVQaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtcGlsbCcpITtcbiAgcHJpdmF0ZSBlbERpcmVjdGl2ZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlyZWN0aXZlLXRleHQnKSE7XG4gIHByaXZhdGUgZWxEaXJlY3RpdmVTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlyZWN0aXZlLXN1YicpITtcbiAgcHJpdmF0ZSBlbEZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpITtcblxuICBwcml2YXRlIGVsQ29udHJvbERlY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1kZWNrJykhO1xuICBwcml2YXRlIGVsRXhwQ29udHJvbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXhwb25lbnQtY29udHJvbHMnKSE7XG4gIHByaXZhdGUgZWxQcmltZUNvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ByaW1lLWNvbnRyb2xzJykhO1xuICBwcml2YXRlIGVsVmFsQmFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtYmFzZScpITtcbiAgcHJpdmF0ZSBlbFZhbEV4cCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtZXhwJykhO1xuICBwcml2YXRlIGVsUmVhZG91dEVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlYWRvdXQtZXEnKSE7XG4gIHByaXZhdGUgZWxSZWFkb3V0Q29udHJhc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVhZG91dC1jb250cmFzdCcpITtcbiAgcHJpdmF0ZSBlbEJ0bkVuZ2FnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZW5nYWdlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbFRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGVsVGl0bGVCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QnKSE7XG4gIHByaXZhdGUgZWxCdG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVsR2FtZU92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZWxHb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuICBwcml2YXRlIGVsR29DbGVhcmVkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWNsZWFyZWQnKSE7XG4gIHByaXZhdGUgZWxHb0Jlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYmVzdCcpITtcbiAgcHJpdmF0ZSBlbEJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGxhc3RQcmltZVNsb3RDb3VudCA9IC0xO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoY2I6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuY2IgPSBjYjtcbiAgICB0aGlzLmVsQnRuU3RhcnQuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICB9XG5cbiAgcHVibGljIHNldFJlYWR5KCk6IHZvaWQge1xuICAgIHRoaXMucmVhZHkgPSB0cnVlO1xuICAgIHRoaXMuZWxCdG5TdGFydC5kaXNhYmxlZCA9IGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuZWxCdG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5yZWFkeSkgcmV0dXJuO1xuICAgICAgdGhpcy5jYi5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY2Iub25Ub2dnbGVNdXRlKCk7XG4gICAgfSk7XG5cbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJhc2UtZGVjJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkFkanVzdEJhc2UoLTEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJhc2UtaW5jJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkFkanVzdEJhc2UoMSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZXhwLWRlYycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25BZGp1c3RFeHAoLTEpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWV4cC1pbmMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQWRqdXN0RXhwKDEpKTtcbiAgICB0aGlzLmVsQnRuRW5nYWdlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblN1Ym1pdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgZW5zdXJlUHJpbWVTbG90RG9tKHNsb3RDb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGFzdFByaW1lU2xvdENvdW50ID09PSBzbG90Q291bnQpIHJldHVybjtcbiAgICB0aGlzLmxhc3RQcmltZVNsb3RDb3VudCA9IHNsb3RDb3VudDtcbiAgICB0aGlzLmVsUHJpbWVDb250cm9scy5pbm5lckhUTUwgPSAnJztcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2xvdENvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHNsb3QgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIHNsb3QuY2xhc3NOYW1lID0gJ3ByaW1lLXNsb3QnO1xuXG4gICAgICBjb25zdCBiYXNlQnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBiYXNlQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGJhc2VCdG4uY2xhc3NOYW1lID0gJ3ByaW1lLWJhc2UtYnRuJztcbiAgICAgIGJhc2VCdG4uZGF0YXNldC5yb2xlID0gJ2Jhc2UnO1xuICAgICAgYmFzZUJ0bi5zZXRBdHRyaWJ1dGUoJ2FyaWEtbGFiZWwnLCBgQ3ljbGUgUHJpbWUgQmFzZSAke2kgKyAxfWApO1xuICAgICAgYmFzZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25DeWNsZVByaW1lQmFzZShpKSk7XG5cbiAgICAgIGNvbnN0IGNhcmV0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgY2FyZXQuY2xhc3NOYW1lID0gJ2NhcmV0LXN5bWJvbCc7XG4gICAgICBjYXJldC5zdHlsZS5mb250U2l6ZSA9ICcxNnB4JztcbiAgICAgIGNhcmV0LnRleHRDb250ZW50ID0gJ14nO1xuXG4gICAgICBjb25zdCBkZWNCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGRlY0J0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBkZWNCdG4uY2xhc3NOYW1lID0gJ2RpYWwtYnRuJztcbiAgICAgIGRlY0J0bi50ZXh0Q29udGVudCA9ICdcdTIyMTInO1xuICAgICAgZGVjQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIGBEZWNyZWFzZSBFeHBvbmVudCAke2kgKyAxfWApO1xuICAgICAgZGVjQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkFkanVzdFByaW1lRXhwKGksIC0xKSk7XG5cbiAgICAgIGNvbnN0IGV4cFZhbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGV4cFZhbC5jbGFzc05hbWUgPSAncHJpbWUtZXhwLXZhbCc7XG4gICAgICBleHBWYWwuZGF0YXNldC5yb2xlID0gJ2V4cCc7XG4gICAgICBleHBWYWwudGV4dENvbnRlbnQgPSAnMSc7XG5cbiAgICAgIGNvbnN0IGluY0J0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgaW5jQnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGluY0J0bi5jbGFzc05hbWUgPSAnZGlhbC1idG4nO1xuICAgICAgaW5jQnRuLnRleHRDb250ZW50ID0gJysnO1xuICAgICAgaW5jQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsIGBJbmNyZWFzZSBFeHBvbmVudCAke2kgKyAxfWApO1xuICAgICAgaW5jQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vbkFkanVzdFByaW1lRXhwKGksIDEpKTtcblxuICAgICAgc2xvdC5hcHBlbmQoYmFzZUJ0biwgY2FyZXQsIGRlY0J0biwgZXhwVmFsLCBpbmNCdG4pO1xuICAgICAgdGhpcy5lbFByaW1lQ29udHJvbHMuYXBwZW5kQ2hpbGQoc2xvdCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHJlbmRlcihzdGF0ZTogUmVhY3RvclN0YXRlKTogdm9pZCB7XG4gICAgLy8gVG9wIHN0YXRzXG4gICAgdGhpcy5lbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICB0aGlzLmVsU3RhZ2UudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc3RhZ2UpO1xuICAgIHRoaXMuZWxPdmVyZHJpdmUudGV4dENvbnRlbnQgPSBgXHUwMEQ3JHtzdGF0ZS5vdmVyZHJpdmV9YDtcblxuICAgIGNvbnN0IGhlYXRQY3QgPSBNYXRoLnJvdW5kKHN0YXRlLmhlYXQpO1xuICAgIHRoaXMuZWxIZWF0VGV4dC50ZXh0Q29udGVudCA9IGAke2hlYXRQY3R9JWA7XG4gICAgdGhpcy5lbEhlYXRGaWxsLnN0eWxlLndpZHRoID0gYCR7TWF0aC5tYXgoMCwgTWF0aC5taW4oMTAwLCBzdGF0ZS5oZWF0KSl9JWA7XG4gICAgdGhpcy5lbEhlYXRUZXh0LmNsYXNzTmFtZSA9XG4gICAgICAnaGVhdC10ZW1wJyArIChoZWF0UGN0ID49IDc1ID8gJyBjcml0aWNhbCcgOiBoZWF0UGN0ID49IDUwID8gJyB3YXJtJyA6ICcnKTtcblxuICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gc3RhdGUubXV0ZWQgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcblxuICAgIC8vIE92ZXJsYXlzXG4gICAgY29uc3QgdWlSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3VpLXJvb3QnKTtcbiAgICBpZiAodWlSb290KSB7XG4gICAgICB1aVJvb3QuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpO1xuICAgIH1cbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHN0YXRlLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5lbEdhbWVPdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdGF0ZS5zY3JlZW4gIT09ICdnYW1lb3ZlcicpO1xuICAgIHRoaXMuZWxUaXRsZUJlc3QudGV4dENvbnRlbnQgPSBgQkVTVCBTQ09SRTogJHtzdGF0ZS5iZXN0U2NvcmV9YDtcblxuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZWxHb1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNjb3JlKTtcbiAgICAgIHRoaXMuZWxHb0NsZWFyZWQudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuY2hlY2tzQ2xlYXJlZCk7XG4gICAgICB0aGlzLmVsR29CZXN0LnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmJlc3RTY29yZSk7XG4gICAgfVxuXG4gICAgLy8gU2hvdyBvciBkaW0gY29udHJvbCBkZWNrIGR1cmluZyBvdmVybGF5c1xuICAgIHRoaXMuZWxDb250cm9sRGVjay5zdHlsZS52aXNpYmlsaXR5ID0gc3RhdGUuc2NyZWVuID09PSAncGxheWluZycgPyAndmlzaWJsZScgOiAnaGlkZGVuJztcblxuICAgIC8vIERpcmVjdGl2ZSBiYXJcbiAgICBpZiAoc3RhdGUuY2hhbGxlbmdlLm1vZGUgPT09ICdleHBvbmVudCcpIHtcbiAgICAgIHRoaXMuZWxEaXJlY3RpdmVDYXJkLmNsYXNzTGlzdC5yZW1vdmUoJ3ByaW1lLW1vZGUnKTtcbiAgICAgIHRoaXMuZWxNb2RlUGlsbC50ZXh0Q29udGVudCA9ICdFWFBPTkVOVCBDSEFNQkVSJztcbiAgICAgIHRoaXMuZWxEaXJlY3RpdmVUZXh0LnRleHRDb250ZW50ID0gYFRBUkdFVDogJHtzdGF0ZS5jaGFsbGVuZ2UudGFyZ2V0fSBNV2A7XG4gICAgICB0aGlzLmVsRGlyZWN0aXZlU3ViLnRleHRDb250ZW50ID0gc3RhdGUuY2hhbGxlbmdlLmhpbnRUZXh0O1xuXG4gICAgICB0aGlzLmVsRXhwQ29udHJvbHMuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsUHJpbWVDb250cm9scy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxCdG5FbmdhZ2UudGV4dENvbnRlbnQgPSAnRU5HQUdFIFBVTFNFJztcblxuICAgICAgdGhpcy5lbFZhbEJhc2UudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuYmFzZSk7XG4gICAgICB0aGlzLmVsVmFsRXhwLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLmV4cCk7XG5cbiAgICAgIGNvbnN0IHBvd2VyVmFsID0gZXZhbFBvd2VyKHN0YXRlLmJhc2UsIHN0YXRlLmV4cCk7XG4gICAgICBjb25zdCBtdWx0VmFsID0gc3RhdGUuYmFzZSAqIHN0YXRlLmV4cDtcbiAgICAgIGNvbnN0IGV4cGFuZGVkID1cbiAgICAgICAgc3RhdGUuZXhwIDw9IDRcbiAgICAgICAgICA/IGAke2Zvcm1hdEV4cGFuZGVkKHN0YXRlLmJhc2UsIHN0YXRlLmV4cCl9ID0gJHtwb3dlclZhbH1gXG4gICAgICAgICAgOiBgJHtwb3dlclZhbH1gO1xuICAgICAgdGhpcy5lbFJlYWRvdXRFcS5pbm5lckhUTUwgPSBgJHtzdGF0ZS5iYXNlfTxzdXA+JHtzdGF0ZS5leHB9PC9zdXA+ID0gJHtleHBhbmRlZH1gO1xuICAgICAgaWYgKHN0YXRlLmV4cCA+PSAyICYmIHBvd2VyVmFsICE9PSBtdWx0VmFsKSB7XG4gICAgICAgIHRoaXMuZWxSZWFkb3V0Q29udHJhc3QudGV4dENvbnRlbnQgPSBgdnMuICR7c3RhdGUuYmFzZX0gXHUwMEQ3ICR7c3RhdGUuZXhwfSA9ICR7bXVsdFZhbH1gO1xuICAgICAgfSBlbHNlIGlmIChzdGF0ZS5leHAgPT09IDApIHtcbiAgICAgICAgdGhpcy5lbFJlYWRvdXRDb250cmFzdC50ZXh0Q29udGVudCA9ICdaZXJvIGV4cG9uZW50ID0gMSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmVsUmVhZG91dENvbnRyYXN0LnRleHRDb250ZW50ID0gYFJlcGVhdGVkIFx1MDBENyR7c3RhdGUuZXhwfWA7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZWxEaXJlY3RpdmVDYXJkLmNsYXNzTGlzdC5hZGQoJ3ByaW1lLW1vZGUnKTtcbiAgICAgIHRoaXMuZWxNb2RlUGlsbC50ZXh0Q29udGVudCA9ICdQUklNRSBDT01QUkVTU0lPTic7XG4gICAgICB0aGlzLmVsRGlyZWN0aXZlVGV4dC50ZXh0Q29udGVudCA9IHN0YXRlLmNoYWxsZW5nZS5mYWN0b3JzLmpvaW4oJyBcdTAwRDcgJyk7XG4gICAgICB0aGlzLmVsRGlyZWN0aXZlU3ViLnRleHRDb250ZW50ID0gYENvbXByZXNzIHRvIHBvd2VycyAoPSAke3N0YXRlLmNoYWxsZW5nZS5wcm9kdWN0fSlgO1xuXG4gICAgICB0aGlzLmVsRXhwQ29udHJvbHMuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmVsUHJpbWVDb250cm9scy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuZWxCdG5FbmdhZ2UudGV4dENvbnRlbnQgPSAnQ09NUFJFU1MgU1RSRUFNJztcblxuICAgICAgdGhpcy5lbnN1cmVQcmltZVNsb3REb20oc3RhdGUucHJpbWVTbG90cy5sZW5ndGgpO1xuICAgICAgY29uc3Qgc2xvdEVscyA9IHRoaXMuZWxQcmltZUNvbnRyb2xzLnF1ZXJ5U2VsZWN0b3JBbGwoJy5wcmltZS1zbG90Jyk7XG4gICAgICBzdGF0ZS5wcmltZVNsb3RzLmZvckVhY2goKHNsLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgZWwgPSBzbG90RWxzW2lkeF07XG4gICAgICAgIGlmICghZWwpIHJldHVybjtcbiAgICAgICAgY29uc3QgYmFzZUJ0biA9IGVsLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJvbGU9XCJiYXNlXCJdJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQgfCBudWxsO1xuICAgICAgICBjb25zdCBleHBFbCA9IGVsLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXJvbGU9XCJleHBcIl0nKTtcbiAgICAgICAgaWYgKGJhc2VCdG4pIHtcbiAgICAgICAgICBiYXNlQnRuLmlubmVySFRNTCA9IGA8c21hbGw+UFJJTUU8L3NtYWxsPiR7c2wuYmFzZX1gO1xuICAgICAgICB9XG4gICAgICAgIGlmIChleHBFbCkge1xuICAgICAgICAgIGV4cEVsLnRleHRDb250ZW50ID0gU3RyaW5nKHNsLmV4cCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEZlZWRiYWNrIGJhbm5lclxuICAgIGlmIChzdGF0ZS5mZWVkYmFjay50aW1lciA+IDAgJiYgc3RhdGUuZmVlZGJhY2sua2luZCAhPT0gJ25vbmUnKSB7XG4gICAgICB0aGlzLmVsRmVlZGJhY2sudGV4dENvbnRlbnQgPSBzdGF0ZS5mZWVkYmFjay5tZXNzYWdlO1xuICAgICAgdGhpcy5lbEZlZWRiYWNrLmNsYXNzTmFtZSA9IGBmZWVkYmFjay1iYW5uZXIgdmlzaWJsZSAke3N0YXRlLmZlZWRiYWNrLmtpbmR9YDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEZlZWRiYWNrLmNsYXNzTmFtZSA9ICdmZWVkYmFjay1iYW5uZXInO1xuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gbmV4dFByaW1lVmFsdWUoY3VycmVudDogbnVtYmVyKTogbnVtYmVyIHtcbiAgY29uc3QgaWR4ID0gQUxMT1dFRF9QUklNRVMuaW5kZXhPZihjdXJyZW50IGFzICh0eXBlb2YgQUxMT1dFRF9QUklNRVMpW251bWJlcl0pO1xuICByZXR1cm4gQUxMT1dFRF9QUklNRVNbKGlkeCArIDEpICUgQUxMT1dFRF9QUklNRVMubGVuZ3RoXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFByaW1lU29sdXRpb24oc2xvdHM6IEFycmF5PHsgYmFzZTogbnVtYmVyOyBleHA6IG51bWJlciB9Pik6IHN0cmluZyB7XG4gIHJldHVybiBzbG90cy5tYXAoKHMpID0+IGAke3MuYmFzZX0ke3RvU3VwZXJzY3JpcHQocy5leHApfWApLmpvaW4oJyBcdTAwRDcgJyk7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07QUFDN0IsWUFBSSxRQUFTO0FBQ2Isa0JBQVU7QUFDVix5QkFBaUIsSUFBSSxPQUFPO0FBQzVCLGdCQUFRO0FBQUEsVUFDTjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLE1BQzVDLEdBQUcsdUJBQXVCO0FBRTFCLGNBQVEsUUFBUSxFQUNiLEtBQUssRUFBRSxFQUNQO0FBQUEsUUFDQyxDQUFDLFVBQVU7QUFDVCx1QkFBYSxLQUFLO0FBQ2xCLGNBQUksQ0FBQyxTQUFTO0FBQ1osc0JBQVU7QUFDVixvQkFBUSxLQUFLO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLENBQUMsUUFBUTtBQUNQLHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG1CQUFPLEdBQUc7QUFBQSxVQUNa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RUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxJQUN6QyxDQUFDLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxHQUFHLEVBQUUsTUFBTSxHQUFHLEtBQUssRUFBRSxDQUFDO0FBQUE7QUFBQSxFQUMzQztBQUVBLE1BQU0sZ0JBQStCO0FBQUEsSUFDbkMsQ0FBQyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVBQUUsR0FBRyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVBQUUsR0FBRyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUEsSUFDOUQsQ0FBQyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVBQUUsR0FBRyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVBQUUsR0FBRyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVBQUUsQ0FBQztBQUFBO0FBQUEsSUFDOUQsQ0FBQyxFQUFFLE1BQU0sR0FBRyxLQUFLLEVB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RSxlQUFLLE9BQU8scUJBQXFCLFFBQVEsTUFBTSxJQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsUUFDbEU7QUFBQSxNQUNGLFdBQVcsS0FBSyxNQUFNLFdBQVcsU0FBUyxHQUFHO0FBQzNDLGNBQU0sTUFBTSxLQUFLLE1BQU0sS0FBSyxPQUFPLElBQUksS0FBSyxNQUFNLFdBQVcsTUFBTTtBQUNuRSxjQUFNLEtBQUssS0FBSyxNQUFNLFdBQVcsR0FBRztBQUNwQyxjQUFNLE1BQU0sR0FBRyxPQUFPLElBQUksS0FBSyxHQUFHLE9BQU8sSUFBSSxJQUFJLEtBQUssT0FBTyxJQUFJLE1BQU0sSUFBSTtBQUMzRSxXQUFHLE1BQU0sS0FBSyxJQUFJLEdBQUcsS0FBSyxJQUFJLEdBQUcsR0FBRyxNQUFNLEdBQUcsQ0FBQztBQUM5QyxhQUFLLE9BQU8scUJBQXFCLFFBQVEsTUFBTSxDQUFDLFFBQVEsTUFBTSxJQUFJLE9BQU8sSUFBSSxFQUFFO0FBQUEsTUFDakY7QUFDQSxXQUFLLE9BQU8saUJBQWlCO0FBQUEsSUFDL0I7QUFBQSxJQUVRLHFCQUEyQjtBQUNqQyxhQUFPLE9BQU87QUFBQSxRQUNaLE9BQU8sS0FBSztBQUFBLFFBQ1osS0FBSyxDQUFDLFlBQW9CO0FBQ3hCLGdCQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsSUFBSSxDQUFDO0FBQ25ELGdCQUFNLEtBQUssVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssZUFBZSxFQUFFO0FBQ3RCLGlCQUFLLE9BQU8sWUFBWSxFQUFFO0FBQUEsVUFDNUI7QUFBQSxRQUNGO0FBQUEsUUFDQSxPQUFPLE1BQU07QUFDWCxlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsUUFBUSxNQUFNO0FBQ1osZUFBSyxTQUFTO0FBQ2QsZUFBSyxjQUFjLFlBQVksSUFBSTtBQUFBLFFBQ3JDO0FBQUEsUUFDQSxXQUFXLE1BQU0sS0FBSyxVQUFVO0FBQUEsUUFDaEMsYUFBYSxNQUFNLEtBQUssWUFBWTtBQUFBLFFBQ3BDLFNBQVMsQ0FBQyxNQUFjLEtBQUssUUFBUSxDQUFDO0FBQUEsUUFDdEMsUUFBUSxDQUFDLE1BQWMsS0FBSyxPQUFPLENBQUM7QUFBQSxRQUNwQyxjQUFjLENBQUMsR0FBVyxHQUFXLE1BQWMsS0FBSyxhQUFhLEdBQUcsR0FBRyxDQUFDO0FBQUEsUUFDNUUsZUFBZSxNQUFNLEtBQUssY0FBYztBQUFBLE1BQzFDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxNQUFNLE1BQU0sSUFBSSxtQkFBbUI7QUFDbkMsT0FBSyxJQUFJLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAicG9vbCIsICJiIiwgImUiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
