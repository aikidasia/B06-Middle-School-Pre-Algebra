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

  // ../tmp/pf-build-phaser-shim-Ycx5Q9/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Ycx5Q9/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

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
  function setTouchControls(controls) {
    try {
      globalThis.pillowfort?.gamepad?.setControls(controls);
    } catch {
    }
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
    bgm: "assets/audio/bgm_labyrinth.mp3",
    slide: "assets/audio/sfx_slide.wav",
    pulse: "assets/audio/sfx_pulse.wav",
    lockInt: "assets/audio/sfx_lock_int.wav",
    unlock: "assets/audio/sfx_unlock.wav",
    sortOk: "assets/audio/sfx_sort_ok.wav",
    wrong: "assets/audio/sfx_wrong.wav",
    golemAlert: "assets/audio/sfx_golem_alert.wav",
    lanternDim: "assets/audio/sfx_lantern_dim.wav",
    jump: "assets/audio/sfx_jump.wav",
    victory: "assets/audio/sfx_victory.wav"
  };
  var GameAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "irrational_root_labyrinth_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async initAndUnlock() {
      try {
        await this.mgr.unlock();
        if (!this.loaded) {
          this.loaded = true;
          await this.mgr.load(TRACKS);
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
        }
      } catch {
      }
    }
    play(key, rate = 1, volume = 0.75) {
      if (!this.loaded) return;
      this.mgr.playSfx(key, { rate, volume, jitter: 0.03 });
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/puzzles.ts
  function makeRootPuzzle(id, kind, radicand, minInt, maxInt) {
    const trueValue = kind === "square" ? Math.sqrt(radicand) : Math.cbrt(radicand);
    const intLow = Math.floor(trueValue);
    const intHigh = intLow + 1;
    const tenthLow = Math.floor(trueValue * 10) / 10;
    const tenthHigh = Math.round((tenthLow + 0.1) * 10) / 10;
    const symbol = kind === "square" ? "\u221A" : "\xB3\u221A";
    return {
      id,
      kind,
      radicand,
      label: `${symbol}${radicand}`,
      trueValue,
      minInt,
      maxInt,
      intLow,
      intHigh,
      tenthLow,
      tenthHigh
    };
  }
  function evalPower(value, kind) {
    return kind === "square" ? value * value : value * value * value;
  }
  function formatPowerEq(value, kind, isTenths) {
    const vStr = isTenths ? value.toFixed(1) : String(Math.round(value));
    const pow = evalPower(value, kind);
    const pStr = isTenths ? kind === "square" ? pow.toFixed(2) : pow.toFixed(3) : String(Math.round(pow));
    const exp = kind === "square" ? "\xB2" : "\xB3";
    return `${vStr}${exp} = ${pStr}`;
  }
  var CHAMBERS = [
    {
      index: 0,
      name: "Chamber 1: Hall of Squares",
      subtitle: "Trap square roots between consecutive integers and tenths, and sort ancient vault runes.",
      worldWidth: 2600,
      spawnX: 220,
      exitX: 2360,
      doors: [
        {
          x: 780,
          type: "root",
          rootPuzzle: makeRootPuzzle("c1_sqrt50", "square", 50, 2, 12)
        },
        {
          x: 1360,
          type: "vault",
          vaultPuzzle: {
            id: "c1_vault1",
            title: "Hall of Fractions Vault",
            items: [
              {
                label: "3/4",
                isRational: true,
                explanation: "3/4 is a ratio of two integers (0.75) \u2014 Rational!"
              },
              {
                label: "\u221A11",
                isRational: false,
                explanation: "11 is not a perfect square, so \u221A11 is non-repeating \u2014 Irrational!"
              },
              {
                label: "0.333...",
                isRational: true,
                explanation: "0.333... is a repeating decimal equal to 1/3 \u2014 Rational!"
              }
            ]
          }
        },
        {
          x: 1920,
          type: "root",
          rootPuzzle: makeRootPuzzle("c1_sqrt20", "square", 20, 0, 10)
        }
      ],
      golems: [
        { x: 1080, minX: 860, maxX: 1290, patrolSpeed: 72, chaseSpeed: 215 },
        { x: 1650, minX: 1430, maxX: 1850, patrolSpeed: 78, chaseSpeed: 220 }
      ]
    },
    {
      index: 1,
      name: "Chamber 2: Vault of Cubes",
      subtitle: "Wield cube-volume brackets for \xB3\u221A30 and classify perfect roots vs. irrationals.",
      worldWidth: 2700,
      spawnX: 220,
      exitX: 2460,
      doors: [
        {
          x: 800,
          type: "root",
          rootPuzzle: makeRootPuzzle("c2_cbrt30", "cube", 30, 0, 8)
        },
        {
          x: 1400,
          type: "vault",
          vaultPuzzle: {
            id: "c2_vault1",
            title: "Perfect Root Vault",
            items: [
              {
                label: "\u221A16",
                isRational: true,
                explanation: "\u221A16 = 4, an exact integer \u2014 Rational!"
              },
              {
                label: "\u03C0",
                isRational: false,
                explanation: "\u03C0 = 3.14159... never terminates or repeats \u2014 Irrational!"
              },
              {
                label: "\xB3\u221A8",
                isRational: true,
                explanation: "\xB3\u221A8 = 2 because 2\xB3 = 8 \u2014 Rational!"
              },
              {
                label: "\xB3\u221A25",
                isRational: false,
                explanation: "25 is not a perfect cube (between 2\xB3=8 and 3\xB3=27) \u2014 Irrational!"
              }
            ]
          }
        },
        {
          x: 1980,
          type: "root",
          rootPuzzle: makeRootPuzzle("c2_sqrt75", "square", 75, 4, 14)
        }
      ],
      golems: [
        { x: 1120, minX: 880, maxX: 1320, patrolSpeed: 84, chaseSpeed: 228 },
        { x: 1700, minX: 1480, maxX: 1910, patrolSpeed: 88, chaseSpeed: 232 }
      ]
    },
    {
      index: 2,
      name: "Chamber 3: Sanctum of the Unbounded",
      subtitle: "Master high-order roots like \xB3\u221A100 and \u221A110 to unseal the final ancient exit.",
      worldWidth: 2800,
      spawnX: 220,
      exitX: 2540,
      doors: [
        {
          x: 820,
          type: "root",
          rootPuzzle: makeRootPuzzle("c3_cbrt100", "cube", 100, 1, 9)
        },
        {
          x: 1440,
          type: "vault",
          vaultPuzzle: {
            id: "c3_vault1",
            title: "Unbounded Rune Vault",
            items: [
              {
                label: "0.666...",
                isRational: true,
                explanation: "0.666... is a repeating decimal equal to 2/3 \u2014 Rational!"
              },
              {
                label: "\u221A2",
                isRational: false,
                explanation: "\u221A2 \u2248 1.4142... is a classic irrational root \u2014 Irrational!"
              },
              {
                label: "2/3",
                isRational: true,
                explanation: "2/3 is a fraction of integers \u2014 Rational!"
              },
              {
                label: "\u221A45",
                isRational: false,
                explanation: "45 is not a perfect square (between 6\xB2=36 and 7\xB2=49) \u2014 Irrational!"
              }
            ]
          }
        },
        {
          x: 2040,
          type: "root",
          rootPuzzle: makeRootPuzzle("c3_sqrt110", "square", 110, 6, 16)
        }
      ],
      golems: [
        { x: 1150, minX: 900, maxX: 1360, patrolSpeed: 92, chaseSpeed: 238 },
        { x: 1740, minX: 1520, maxX: 1960, patrolSpeed: 96, chaseSpeed: 242 }
      ]
    }
  ];

  // src/ui/PuzzleOverlay.ts
  var PuzzleOverlay = class {
    audio;
    cb;
    // DOM Elements
    hudBar = document.getElementById("hud-bar");
    lanternSegs = Array.from(document.querySelectorAll("#lantern-segments .lantern-seg"));
    lanternFrac = document.getElementById("lantern-fraction");
    hudChamber = document.getElementById("hud-chamber");
    hudScore = document.getElementById("hud-score");
    muteBtn = document.getElementById("mute-btn");
    statusBanner = document.getElementById("status-banner");
    interactPill = document.getElementById("interact-pill");
    titleOverlay = document.getElementById("title-overlay");
    titleControls = document.getElementById("title-controls");
    startBtn = document.getElementById("start-btn");
    resultOverlay = document.getElementById("result-overlay");
    resultBadge = document.getElementById("result-badge");
    resultTitle = document.getElementById("result-title");
    resultDesc = document.getElementById("result-desc");
    resultStats = document.getElementById("result-stats");
    resultBtn = document.getElementById("result-btn");
    resultAction = null;
    // Squeezer DOM
    sqOverlay = document.getElementById("squeezer-overlay");
    sqTablet = document.getElementById("squeezer-tablet");
    sqStepBadge = document.getElementById("sq-step-badge");
    sqTitle = document.getElementById("sq-title");
    sqCloseBtn = document.getElementById("sq-close-btn");
    sqLeftEq = document.getElementById("sq-left-eq");
    sqLeftCmp = document.getElementById("sq-left-cmp");
    sqLeftGeom = document.getElementById("sq-left-geom");
    sqRightEq = document.getElementById("sq-right-eq");
    sqRightCmp = document.getElementById("sq-right-cmp");
    sqRightGeom = document.getElementById("sq-right-geom");
    sqRuneCore = document.getElementById("sq-rune-core");
    sqTargetVal = document.getElementById("sq-target-val");
    sqResonanceLabel = document.getElementById("sq-resonance-label");
    nlShell = document.getElementById("nl-shell");
    nlTrack = document.getElementById("nl-track");
    nlFill = document.getElementById("nl-fill");
    nlTicks = document.getElementById("nl-ticks");
    nlLeftHandle = document.getElementById("nl-left-handle");
    nlRightHandle = document.getElementById("nl-right-handle");
    sqLeftVal = document.getElementById("sq-left-val");
    sqRightVal = document.getElementById("sq-right-val");
    sqLockBtn = document.getElementById("sq-lock-btn");
    sqFeedback = document.getElementById("sq-feedback");
    // Vault DOM
    vaultOverlay = document.getElementById("vault-overlay");
    vaultCloseBtn = document.getElementById("vault-close-btn");
    vaultProgress = document.getElementById("vault-progress");
    vaultRuneNum = document.getElementById("vault-rune-num");
    vaultRationalBtn = document.getElementById("vault-rational-btn");
    vaultIrrationalBtn = document.getElementById("vault-irrational-btn");
    vaultFeedback = document.getElementById("vault-feedback");
    // Active Squeezer State
    activeRoot = null;
    sqStep = 1;
    rangeMin = 0;
    rangeMax = 10;
    stepSize = 1;
    leftVal = 0;
    rightVal = 10;
    rootMistakes = 0;
    draggingHandle = null;
    // Active Vault State
    activeVault = null;
    vaultIndex = 0;
    vaultMistakes = 0;
    vaultLocked = false;
    isCoarsePointer = false;
    constructor(audio2, cb) {
      this.audio = audio2;
      this.cb = cb;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.updateDeviceCopy();
      this.bindEvents();
    }
    updateDeviceCopy() {
      if (this.isCoarsePointer) {
        this.titleControls.innerHTML = `
        <span class="ctrl-chip">D-Pad Move &amp; Jump</span>
        <span class="ctrl-chip">Tap Button to Inspect Lock</span>
        <span class="ctrl-chip">Drag Brackets on Number Line</span>
      `;
      }
    }
    bindEvents() {
      this.startBtn.addEventListener("click", () => {
        if (this.startBtn.disabled) return;
        this.audio.initAndUnlock();
        this.hideTitle();
        this.cb.onStartGame();
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.initAndUnlock();
        const muted = this.audio.toggleMute();
        this.muteBtn.textContent = muted ? "SFX OFF" : "SFX ON";
      });
      this.interactPill.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.cb.onInteractClick();
      });
      this.resultBtn.addEventListener("click", () => {
        this.audio.initAndUnlock();
        this.resultOverlay.classList.remove("visible");
        this.resultAction?.();
      });
      this.sqCloseBtn.addEventListener("click", () => this.closeAllPuzzles(true));
      document.getElementById("sq-left-dec").addEventListener("click", () => this.nudgeBracket("left", -1));
      document.getElementById("sq-left-inc").addEventListener("click", () => this.nudgeBracket("left", 1));
      document.getElementById("sq-right-dec").addEventListener("click", () => this.nudgeBracket("right", -1));
      document.getElementById("sq-right-inc").addEventListener("click", () => this.nudgeBracket("right", 1));
      this.sqLockBtn.addEventListener("click", () => this.submitSqueezer());
      const startDrag = (which, ev) => {
        ev.preventDefault();
        this.draggingHandle = which;
        ev.target.setPointerCapture?.(ev.pointerId);
      };
      this.nlLeftHandle.addEventListener("pointerdown", (e) => startDrag("left", e));
      this.nlRightHandle.addEventListener("pointerdown", (e) => startDrag("right", e));
      window.addEventListener("pointermove", (e) => {
        if (!this.draggingHandle || !this.activeRoot) return;
        this.updateHandleFromPointer(e.clientX);
      });
      window.addEventListener("pointerup", () => {
        this.draggingHandle = null;
      });
      this.vaultCloseBtn.addEventListener("click", () => this.closeAllPuzzles(true));
      this.vaultRationalBtn.addEventListener("click", () => this.submitVaultChoice(true));
      this.vaultIrrationalBtn.addEventListener("click", () => this.submitVaultChoice(false));
      window.addEventListener("keydown", (e) => {
        if (this.activeRoot) {
          if (e.code === "Escape") {
            e.preventDefault();
            this.closeAllPuzzles(true);
          } else if (e.code === "KeyA") {
            e.preventDefault();
            this.nudgeBracket("left", -1);
          } else if (e.code === "KeyD") {
            e.preventDefault();
            this.nudgeBracket("left", 1);
          } else if (e.code === "ArrowLeft") {
            e.preventDefault();
            this.nudgeBracket("right", -1);
          } else if (e.code === "ArrowRight") {
            e.preventDefault();
            this.nudgeBracket("right", 1);
          } else if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.submitSqueezer();
          }
        } else if (this.activeVault) {
          if (e.code === "Escape") {
            e.preventDefault();
            this.closeAllPuzzles(true);
          } else if (e.code === "KeyA" || e.code === "ArrowLeft") {
            e.preventDefault();
            this.submitVaultChoice(true);
          } else if (e.code === "KeyD" || e.code === "ArrowRight") {
            e.preventDefault();
            this.submitVaultChoice(false);
          }
        } else if (this.titleOverlay.classList.contains("visible") && !this.startBtn.disabled) {
          if (e.code === "Enter" || e.code === "Space") {
            e.preventDefault();
            this.startBtn.click();
          }
        }
      });
    }
    setReady() {
      this.startBtn.disabled = false;
      this.startBtn.textContent = "Enter the Labyrinth";
      this.muteBtn.textContent = this.audio.isMuted() ? "SFX OFF" : "SFX ON";
    }
    showTitle() {
      this.titleOverlay.classList.add("visible");
      this.hudBar.classList.remove("visible");
      this.resultOverlay.classList.remove("visible");
      this.closeAllPuzzles(false);
    }
    hideTitle() {
      this.titleOverlay.classList.remove("visible");
      this.hudBar.classList.add("visible");
    }
    updateHud(lives, maxLives, chamberName, score) {
      this.lanternSegs.forEach((seg, i) => {
        seg.classList.toggle("lit", i < lives);
      });
      this.lanternFrac.textContent = `${lives}/${maxLives}`;
      this.hudChamber.textContent = chamberName;
      this.hudScore.textContent = `Score ${score}`;
    }
    setGolemAlert(alerted) {
      this.statusBanner.classList.toggle("visible", alerted);
    }
    setInteractPrompt(text) {
      if (!text || this.activeRoot || this.activeVault) {
        this.interactPill.classList.remove("visible");
        return;
      }
      this.interactPill.textContent = text;
      this.interactPill.classList.add("visible");
    }
    isPuzzleOpen() {
      return this.activeRoot !== null || this.activeVault !== null;
    }
    getActivePuzzleType() {
      if (this.activeRoot) return "root";
      if (this.activeVault) return "vault";
      return "none";
    }
    closeAllPuzzles(notify) {
      this.activeRoot = null;
      this.activeVault = null;
      this.draggingHandle = null;
      this.sqOverlay.classList.remove("visible");
      this.vaultOverlay.classList.remove("visible");
      if (notify) this.cb.onClosePuzzle();
    }
    // =========================================================================
    // NESTED-INTERVAL SQUEEZER
    // =========================================================================
    openRootPuzzle(spec) {
      this.activeRoot = spec;
      this.sqStep = 1;
      this.rootMistakes = 0;
      this.rangeMin = spec.minInt;
      this.rangeMax = spec.maxInt;
      this.stepSize = 1;
      this.leftVal = spec.minInt;
      this.rightVal = spec.maxInt;
      this.sqTargetVal.textContent = spec.label;
      this.sqStepBadge.textContent = "STEP 1 OF 2 \u2022 CONSECUTIVE INTEGERS";
      this.sqTitle.textContent = spec.kind === "square" ? `Pinch ${spec.label} with Square-Area Brackets` : `Pinch ${spec.label} with Cube-Volume Brackets`;
      this.sqLockBtn.textContent = "Lock Integers";
      this.setSqueezerFeedback(
        this.isCoarsePointer ? `Drag L & R handles (or tap ticks) to trap ${spec.label} between consecutive integers.` : `Use A/D (Left) & \u2190/\u2192 (Right) or drag handles to trap ${spec.label} between consecutive integers.`,
        ""
      );
      this.interactPill.classList.remove("visible");
      this.sqOverlay.classList.add("visible");
      this.buildTicks();
      this.renderSqueezer();
    }
    zoomToTenths() {
      if (!this.activeRoot) return;
      this.sqStep = 2;
      this.rangeMin = this.activeRoot.intLow;
      this.rangeMax = this.activeRoot.intHigh;
      this.stepSize = 0.1;
      this.leftVal = this.rangeMin;
      this.rightVal = this.rangeMax;
      this.sqStepBadge.textContent = "STEP 2 OF 2 \u2022 ZOOMED TENTHS INTERVAL";
      this.sqTitle.textContent = `Zoom In: Trap ${this.activeRoot.label} Between Consecutive Tenths`;
      this.sqLockBtn.textContent = "Unlock Root Door";
      this.setSqueezerFeedback(
        `Integers locked! Now squeeze between consecutive tenths (e.g. ${this.rangeMin.toFixed(1)} and ${(this.rangeMin + 0.1).toFixed(1)}).`,
        "success"
      );
      this.nlShell.classList.remove("zoom-flash");
      void this.nlShell.offsetWidth;
      this.nlShell.classList.add("zoom-flash");
      this.buildTicks();
      this.renderSqueezer();
    }
    buildTicks() {
      this.nlTicks.innerHTML = "";
      const count = Math.round((this.rangeMax - this.rangeMin) / this.stepSize);
      for (let i = 0; i <= count; i++) {
        const val = Math.round((this.rangeMin + i * this.stepSize) * 10) / 10;
        const pct = i / count * 100;
        const tick = document.createElement("div");
        tick.className = "nl-tick";
        tick.style.left = `${pct}%`;
        tick.innerHTML = `
        <div class="nl-tick-mark"></div>
        <span class="nl-tick-label">${this.sqStep === 2 ? val.toFixed(1) : String(Math.round(val))}</span>
      `;
        tick.addEventListener("click", () => {
          const distL = Math.abs(val - this.leftVal);
          const distR = Math.abs(val - this.rightVal);
          if (distL <= distR) {
            this.setBracket("left", val);
          } else {
            this.setBracket("right", val);
          }
        });
        this.nlTicks.appendChild(tick);
      }
    }
    updateHandleFromPointer(clientX) {
      const rect = this.nlTrack.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const raw = this.rangeMin + t * (this.rangeMax - this.rangeMin);
      const snapped = Math.round((Math.round((raw - this.rangeMin) / this.stepSize) * this.stepSize + this.rangeMin) * 10) / 10;
      if (this.draggingHandle) {
        this.setBracket(this.draggingHandle, snapped);
      }
    }
    nudgeBracket(which, dir) {
      if (!this.activeRoot) return;
      const current = which === "left" ? this.leftVal : this.rightVal;
      const next = Math.round((current + dir * this.stepSize) * 10) / 10;
      this.setBracket(which, next);
    }
    setBracket(which, val) {
      if (!this.activeRoot) return;
      const clamped = Math.max(this.rangeMin, Math.min(this.rangeMax, val));
      if (which === "left") {
        const maxL = Math.round((this.rightVal - this.stepSize) * 10) / 10;
        const nextL = Math.min(clamped, maxL);
        if (nextL === this.leftVal) return;
        this.leftVal = nextL;
      } else {
        const minR = Math.round((this.leftVal + this.stepSize) * 10) / 10;
        const nextR = Math.max(clamped, minR);
        if (nextR === this.rightVal) return;
        this.rightVal = nextR;
      }
      this.audio.play("slide", 0.95 + Math.random() * 0.12, 0.55);
      this.renderSqueezer();
    }
    renderSqueezer() {
      if (!this.activeRoot) return;
      const spec = this.activeRoot;
      const isTenths = this.sqStep === 2;
      const span = this.rangeMax - this.rangeMin;
      const leftPct = (this.leftVal - this.rangeMin) / span * 100;
      const rightPct = (this.rightVal - this.rangeMin) / span * 100;
      this.nlLeftHandle.style.left = `${leftPct}%`;
      this.nlRightHandle.style.left = `${rightPct}%`;
      this.nlFill.style.left = `${leftPct}%`;
      this.nlFill.style.width = `${Math.max(1, rightPct - leftPct)}%`;
      this.sqLeftVal.textContent = `L: ${isTenths ? this.leftVal.toFixed(1) : Math.round(this.leftVal)}`;
      this.sqRightVal.textContent = `R: ${isTenths ? this.rightVal.toFixed(1) : Math.round(this.rightVal)}`;
      const leftPow = evalPower(this.leftVal, spec.kind);
      const rightPow = evalPower(this.rightVal, spec.kind);
      this.sqLeftEq.textContent = formatPowerEq(this.leftVal, spec.kind, isTenths);
      this.sqRightEq.textContent = formatPowerEq(this.rightVal, spec.kind, isTenths);
      const leftOk = leftPow < spec.radicand;
      const rightOk = rightPow > spec.radicand;
      this.sqLeftCmp.textContent = leftOk ? `${isTenths ? leftPow.toFixed(2) : Math.round(leftPow)} < ${spec.radicand}` : `${isTenths ? leftPow.toFixed(2) : Math.round(leftPow)} > ${spec.radicand} (too high!)`;
      this.sqLeftCmp.classList.toggle("bad", !leftOk);
      this.sqRightCmp.textContent = rightOk ? `${spec.radicand} < ${isTenths ? rightPow.toFixed(2) : Math.round(rightPow)}` : `${isTenths ? rightPow.toFixed(2) : Math.round(rightPow)} < ${spec.radicand} (too low!)`;
      this.sqRightCmp.classList.toggle("bad", !rightOk);
      const lSize = Math.round(14 + (this.leftVal - this.rangeMin) / span * 24);
      const rSize = Math.round(14 + (this.rightVal - this.rangeMin) / span * 24);
      this.sqLeftGeom.style.width = `${lSize}px`;
      this.sqLeftGeom.style.height = `${lSize}px`;
      this.sqRightGeom.style.width = `${rSize}px`;
      this.sqRightGeom.style.height = `${rSize}px`;
      const trapped = this.leftVal < spec.trueValue && spec.trueValue < this.rightVal;
      const widthSteps = Math.round((this.rightVal - this.leftVal) / this.stepSize);
      const maxSteps = Math.round(span / this.stepSize);
      const tightness = trapped ? 1 - (widthSteps - 1) / Math.max(1, maxSteps - 1) : 0;
      if (!trapped) {
        this.sqRuneCore.style.setProperty("--rune-period", "2.6s");
        this.sqRuneCore.style.setProperty("--rune-glow", "8px");
        this.sqRuneCore.style.setProperty("--rune-alpha", "0.25");
        this.sqResonanceLabel.textContent = "RUNE DIM: OUTSIDE";
        this.sqResonanceLabel.style.color = "#f7c552";
      } else if (widthSteps === 1) {
        this.sqRuneCore.style.setProperty("--rune-period", "0.45s");
        this.sqRuneCore.style.setProperty("--rune-glow", "34px");
        this.sqRuneCore.style.setProperty("--rune-alpha", "0.95");
        this.sqResonanceLabel.textContent = "RESONANCE: LOCKED!";
        this.sqResonanceLabel.style.color = "#34f5a8";
        this.audio.play("pulse", 1.25, 0.35);
      } else {
        const period = (1.9 - tightness * 1.2).toFixed(2);
        const glow = Math.round(14 + tightness * 18);
        this.sqRuneCore.style.setProperty("--rune-period", `${period}s`);
        this.sqRuneCore.style.setProperty("--rune-glow", `${glow}px`);
        this.sqRuneCore.style.setProperty("--rune-alpha", (0.45 + tightness * 0.4).toFixed(2));
        this.sqResonanceLabel.textContent = tightness > 0.6 ? "RESONANCE: STRONG" : "RESONANCE: WARM";
        this.sqResonanceLabel.style.color = "#7affc9";
      }
    }
    submitSqueezer() {
      if (!this.activeRoot) return;
      const spec = this.activeRoot;
      const widthSteps = Math.round((this.rightVal - this.leftVal) / this.stepSize);
      if (this.sqStep === 1) {
        const isCorrect = Math.round(this.leftVal) === spec.intLow && Math.round(this.rightVal) === spec.intHigh;
        if (isCorrect) {
          this.audio.play("lockInt", 1, 0.85);
          this.zoomToTenths();
          return;
        }
        this.rootMistakes++;
        this.audio.play("wrong", 1, 0.8);
        this.shakeTablet(this.sqTablet);
        if (widthSteps !== 1) {
          this.setSqueezerFeedback(
            `Brackets must be consecutive integers (1 apart), such as ${spec.intLow} and ${spec.intHigh}!`,
            "error"
          );
        } else {
          this.setSqueezerFeedback(
            `${spec.label} is not between ${Math.round(this.leftVal)} and ${Math.round(this.rightVal)}. Check the ${spec.kind} values!`,
            "error"
          );
        }
        if (this.rootMistakes >= 2) {
          this.cb.onMistakeAlertGolem("Wrong bracket awakened a stone golem!", true);
          this.closeAllPuzzles(false);
        }
        return;
      }
      const lOk = Math.abs(this.leftVal - spec.tenthLow) < 0.01;
      const rOk = Math.abs(this.rightVal - spec.tenthHigh) < 0.01;
      if (lOk && rOk) {
        this.audio.play("unlock", 1, 0.9);
        const id = spec.id;
        const bonus = Math.max(50, 200 - this.rootMistakes * 50);
        this.closeAllPuzzles(false);
        this.cb.onRootSolved(id, bonus);
        return;
      }
      this.rootMistakes++;
      this.audio.play("wrong", 0.95, 0.85);
      this.shakeTablet(this.sqTablet);
      if (widthSteps !== 1) {
        this.setSqueezerFeedback(
          "Narrow the brackets to consecutive tenths (0.1 apart) before locking! Stone golem awakened!",
          "error"
        );
      } else {
        this.setSqueezerFeedback(
          `Wrong tenths interval! Stone golem awakened \u2014 evade it before retrying!`,
          "error"
        );
      }
      this.cb.onMistakeAlertGolem("Wrong tenths bracket alerted a stone golem!", true);
      setTimeout(() => {
        if (this.activeRoot) {
          this.closeAllPuzzles(false);
        }
      }, 650);
    }
    setSqueezerFeedback(msg, cls) {
      this.sqFeedback.textContent = msg;
      this.sqFeedback.className = `squeezer-feedback ${cls}`.trim();
    }
    shakeTablet(el) {
      el.classList.remove("shake");
      void el.offsetWidth;
      el.classList.add("shake");
    }
    // =========================================================================
    // RATIONAL vs IRRATIONAL VAULT GATE
    // =========================================================================
    openVaultPuzzle(spec) {
      this.activeVault = spec;
      this.vaultIndex = 0;
      this.vaultMistakes = 0;
      this.vaultLocked = false;
      this.interactPill.classList.remove("visible");
      this.vaultOverlay.classList.add("visible");
      this.renderVaultItem();
    }
    renderVaultItem() {
      if (!this.activeVault) return;
      const item = this.activeVault.items[this.vaultIndex];
      this.vaultProgress.textContent = `Rune ${this.vaultIndex + 1} of ${this.activeVault.items.length}`;
      this.vaultRuneNum.textContent = item.label;
      this.vaultFeedback.textContent = "Sort into the Rational or Irrational Vault Gate.";
      this.vaultFeedback.className = "squeezer-feedback";
    }
    submitVaultChoice(choseRational) {
      if (!this.activeVault || this.vaultLocked) return;
      const item = this.activeVault.items[this.vaultIndex];
      if (choseRational === item.isRational) {
        this.audio.play("sortOk", 1 + this.vaultIndex * 0.08, 0.8);
        this.vaultFeedback.textContent = item.explanation;
        this.vaultFeedback.className = "squeezer-feedback success";
        this.vaultLocked = true;
        setTimeout(() => {
          if (!this.activeVault) return;
          this.vaultLocked = false;
          this.vaultIndex++;
          if (this.vaultIndex >= this.activeVault.items.length) {
            this.audio.play("unlock", 1, 0.9);
            const id = this.activeVault.id;
            const bonus = Math.max(50, 180 - this.vaultMistakes * 45);
            this.closeAllPuzzles(false);
            this.cb.onVaultSolved(id, bonus);
          } else {
            this.renderVaultItem();
          }
        }, 650);
      } else {
        this.vaultMistakes++;
        this.audio.play("wrong", 0.95, 0.85);
        this.shakeTablet(document.getElementById("vault-tablet"));
        this.vaultFeedback.textContent = `Incorrect! ${item.explanation} Stone golem alerted!`;
        this.vaultFeedback.className = "squeezer-feedback error";
        this.cb.onMistakeAlertGolem("Wrong vault gate alerted a stone golem!", true);
        setTimeout(() => {
          if (this.activeVault) {
            this.closeAllPuzzles(false);
          }
        }, 850);
      }
    }
    // =========================================================================
    // RESULT MODALS (Chamber Clear / Game Over / Victory)
    // =========================================================================
    showChamberClear(chamberIndex, score, lives) {
      this.closeAllPuzzles(false);
      this.interactPill.classList.remove("visible");
      this.resultBadge.textContent = `CHAMBER ${chamberIndex + 1} UNSEALED`;
      this.resultTitle.textContent = "Sanctuary Portal Reached!";
      this.resultDesc.textContent = "Every root lock and vault gate in this chamber has been unsealed. Your caliper lantern recharges as you descend deeper.";
      this.resultStats.innerHTML = `
      <span class="ctrl-chip">Score: ${score}</span>
      <span class="ctrl-chip">Lantern Restored: 4/4</span>
    `;
      this.resultBtn.textContent = `Enter Chamber ${chamberIndex + 2}`;
      this.resultAction = () => this.cb.onNextChamber();
      this.resultOverlay.classList.add("visible");
    }
    showGameOver(chamberName, score) {
      this.closeAllPuzzles(false);
      this.interactPill.classList.remove("visible");
      this.resultBadge.textContent = "LANTERN EXTINGUISHED";
      this.resultTitle.textContent = "Caught in the Dark";
      this.resultDesc.textContent = `The ancient stone golems dimmed the final fraction segment of your caliper lantern in ${chamberName}.`;
      this.resultStats.innerHTML = `<span class="ctrl-chip">Score: ${score}</span>`;
      this.resultBtn.textContent = "Retry Chamber";
      this.resultAction = () => this.cb.onRetryChamber();
      this.resultOverlay.classList.add("visible");
    }
    showVictory(score, highScore) {
      this.closeAllPuzzles(false);
      this.interactPill.classList.remove("visible");
      this.resultBadge.textContent = "LABYRINTH MASTERED";
      this.resultTitle.textContent = "Escape From the Root Ruins!";
      this.resultDesc.textContent = "You trapped every irrational square and cube root to the nearest tenth and mastered rational vs. irrational vaults across all three subterranean chambers.";
      this.resultStats.innerHTML = `
      <span class="ctrl-chip">Final Score: ${score}</span>
      <span class="ctrl-chip">Best Score: ${highScore}</span>
    `;
      this.resultBtn.textContent = "Explore Again";
      this.resultAction = () => this.cb.onPlayAgain();
      this.resultOverlay.classList.add("visible");
    }
  };

  // src/scenes/BootScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var ANIM_PACKS = [
    "explorer_idle",
    "explorer_walk",
    "explorer_hurt",
    "golem_idle",
    "golem_walk",
    "golem_chase"
  ];
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("ruin_far", "assets/backgrounds/ruin_far.png");
      this.load.image("ruin_mid", "assets/backgrounds/ruin_mid.png");
      this.load.image("stone_floor", "assets/sprites/stone_floor.png");
      this.load.image("exit_portal", "assets/sprites/exit_portal.png");
      this.load.spritesheet("root_door", "assets/sprites/root_door_2x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      this.load.spritesheet("vault_gate", "assets/sprites/vault_gate_2x1.png", {
        frameWidth: 256,
        frameHeight: 256
      });
      for (const anim of ANIM_PACKS) {
        this.load.pack(`${anim}_pack`, `assets/${anim}/pack.json`);
      }
    }
    create() {
      let started = false;
      const startMain = () => {
        if (started) return;
        started = true;
        this.scene.start("LabyrinthScene");
      };
      if (!document.fonts || document.fonts.status === "loaded") {
        startMain();
        return;
      }
      Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 250))
      ]).then(startMain);
    }
  };

  // src/scenes/LabyrinthScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestChamber: 0
  };
  var FLOOR_H = 112;
  var PLAYER_BODY_W = 48;
  var PLAYER_BODY_H = 118;
  var GOLEM_BODY_W = 86;
  var GOLEM_BODY_H = 152;
  var MAX_LIVES = 4;
  var LabyrinthScene = class extends import_phaser2.default.Scene {
    audio;
    ui;
    screenState = "title";
    chamberIndex = 0;
    score = 0;
    highScore = 0;
    lives = MAX_LIVES;
    worldWidth = 2600;
    groundY = 580;
    // Background layers
    bgFar;
    bgMid;
    floorTile;
    groundPlatform;
    groundBody;
    // Entities
    player;
    playerAnim = "";
    playerHurtTimer = 0;
    playerInvulnTimer = 0;
    lanternGlow;
    darknessOverlay;
    doors = [];
    golems = [];
    exitPortal;
    exitPlaque;
    dustMotes = [];
    // Input
    cursors;
    keyA;
    keyD;
    keyW;
    keyE;
    keySpace;
    animMeta = /* @__PURE__ */ new Map();
    nearestLock = null;
    nearExit = false;
    unsubAutoSave = null;
    resizeHandler = null;
    constructor() {
      super({ key: "LabyrinthScene" });
    }
    init() {
      this.audio = this.registry.get("audio");
      this.ui = this.registry.get("ui");
      this.bgFar = void 0;
      this.bgMid = void 0;
      this.floorTile = void 0;
      this.groundPlatform = void 0;
      this.groundBody = void 0;
      this.player = void 0;
      this.lanternGlow = void 0;
      this.darknessOverlay = void 0;
      this.exitPortal = void 0;
      this.exitPlaque = void 0;
      this.doors = [];
      this.golems = [];
      this.dustMotes = [];
      this.nearestLock = null;
      this.nearExit = false;
      this.playerHurtTimer = 0;
      this.playerInvulnTimer = 0;
      this.playerAnim = "";
    }
    create() {
      this.parseAnimationMetadata();
      this.ensureGlowTextures();
      this.setupInput();
      loadState("irrational_root_save", DEFAULT_SAVE).then((saved) => {
        if (saved && Number.isFinite(saved.highScore)) {
          this.highScore = Math.max(this.highScore, saved.highScore);
        }
      });
      this.unsubAutoSave = registerAutoSave(
        () => ({
          irrational_root_save: {
            schemaVersion: 1,
            highScore: Math.max(this.highScore, this.score),
            highestChamber: this.chamberIndex
          }
        }),
        { intervalMs: 12e3 }
      );
      this.buildChamber(0);
      this.resizeHandler = (gameSize) => {
        this.layoutViewport(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.layoutViewport(this.scale.width, this.scale.height);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = null;
        }
        this.unsubAutoSave?.();
        this.unsubAutoSave = null;
        setTouchControls(null);
      });
      this.registerDebugHandle();
      this.ui.setReady();
      this.ui.showTitle();
      this.syncHud();
    }
    parseAnimationMetadata() {
      const keys = [
        "explorer_idle",
        "explorer_walk",
        "explorer_hurt",
        "golem_idle",
        "golem_walk",
        "golem_chase"
      ];
      for (const key of keys) {
        const json = this.cache.json.get(`${key}__anims`);
        const origin = Array.isArray(json?.origin) && json.origin.length === 2 ? [Number(json.origin[0]), Number(json.origin[1])] : [0.5, 1];
        const texSize = Array.isArray(json?.textureSize) && json.textureSize.length === 2 ? [Number(json.textureSize[0]), Number(json.textureSize[1])] : [256, 256];
        const animDef = Array.isArray(json?.anims) ? json.anims[0] : null;
        const frameCount = animDef?.frames?.length ?? 8;
        const frameRate = Number(animDef?.frameRate) || 12;
        const cycleSeconds = Number(json?.cycleSeconds) || frameCount / frameRate;
        const strideHeights = Number(json?.strideHeights) || (key.includes("chase") ? 1.6 : 0.9);
        this.animMeta.set(key, {
          origin,
          frameW: texSize[0],
          frameH: texSize[1],
          cycleSeconds,
          strideHeights,
          durationSeconds: frameCount / frameRate
        });
      }
    }
    ensureGlowTextures() {
      if (!this.textures.exists("lantern_glow")) {
        const tex = this.textures.createCanvas("lantern_glow", 256, 256);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
          grad.addColorStop(0, "rgba(255, 232, 150, 0.95)");
          grad.addColorStop(0.32, "rgba(92, 245, 176, 0.42)");
          grad.addColorStop(0.7, "rgba(42, 160, 120, 0.14)");
          grad.addColorStop(1, "rgba(10, 30, 26, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 256, 256);
          tex.refresh();
        }
      }
      if (!this.textures.exists("emerald_glow")) {
        const tex = this.textures.createCanvas("emerald_glow", 160, 160);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(80, 80, 6, 80, 80, 78);
          grad.addColorStop(0, "rgba(84, 255, 186, 0.85)");
          grad.addColorStop(0.5, "rgba(30, 195, 130, 0.25)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 160, 160);
          tex.refresh();
        }
      }
      if (!this.textures.exists("alert_glow")) {
        const tex = this.textures.createCanvas("alert_glow", 128, 128);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
          grad.addColorStop(0, "rgba(255, 90, 70, 0.95)");
          grad.addColorStop(0.5, "rgba(255, 60, 40, 0.28)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 128, 128);
          tex.refresh();
        }
      }
    }
    setupInput() {
      const kb = this.input.keyboard;
      this.cursors = kb.createCursorKeys();
      this.keyA = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.A);
      this.keyD = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.D);
      this.keyW = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.W);
      this.keyE = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.E);
      this.keySpace = kb.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.SPACE);
    }
    clearChamberObjects() {
      this.playerAnim = "";
      this.bgFar?.destroy();
      this.bgMid?.destroy();
      this.floorTile?.destroy();
      this.groundPlatform?.destroy();
      if (this.groundBody && this.groundBody.children) {
        this.groundBody.clear(true, true);
      }
      this.player?.destroy();
      this.lanternGlow?.destroy();
      this.darknessOverlay?.destroy();
      this.exitPortal?.destroy();
      this.exitPlaque?.destroy();
      for (const d of this.doors) {
        d.sprite.destroy();
        d.plaqueBg.destroy();
        d.plaqueText.destroy();
        d.runeGlow.destroy();
      }
      this.doors = [];
      for (const g of this.golems) {
        g.sprite.destroy();
        g.alertText.destroy();
        g.eyeGlow.destroy();
      }
      this.golems = [];
      for (const m of this.dustMotes) {
        m.obj.destroy();
      }
      this.dustMotes = [];
    }
    getFloorHeight(viewH) {
      return viewH < 480 ? 62 : FLOOR_H;
    }
    buildChamber(index) {
      this.clearChamberObjects();
      this.chamberIndex = index;
      const spec = CHAMBERS[index];
      this.worldWidth = spec.worldWidth;
      const viewH = Math.max(360, this.scale.height);
      const floorH = this.getFloorHeight(viewH);
      this.groundY = viewH - floorH;
      this.physics.world.setBounds(0, 0, this.worldWidth, viewH + 200);
      this.bgFar = this.add.tileSprite(0, 0, this.scale.width, viewH, "ruin_far").setOrigin(0, 0).setScrollFactor(0).setDepth(0);
      const farScale = Math.max(viewH / 1024, 0.55);
      this.bgFar.setTileScale(farScale, farScale);
      this.bgMid = this.add.tileSprite(0, 0, this.scale.width, viewH, "ruin_mid").setOrigin(0, 0).setScrollFactor(0).setDepth(2).setAlpha(0.92);
      const midScale = Math.max(viewH / 1024, 0.55);
      this.bgMid.setTileScale(midScale, midScale);
      this.floorTile = this.add.tileSprite(0, this.groundY, this.worldWidth, FLOOR_H + 120, "stone_floor").setOrigin(0, 0).setDepth(6);
      this.floorTile.setTileScale(0.28, 0.28);
      this.groundBody = this.physics.add.staticGroup();
      this.groundPlatform = this.add.rectangle(
        this.worldWidth / 2,
        this.groundY + 56,
        this.worldWidth,
        112,
        0,
        0
      );
      this.groundBody.add(this.groundPlatform);
      for (let i = 0; i < 36; i++) {
        const mx = import_phaser2.default.Math.Between(80, this.worldWidth - 80);
        const my = import_phaser2.default.Math.Between(90, this.groundY - 40);
        const r = import_phaser2.default.Math.FloatBetween(1.8, 3.8);
        const mote = this.add.circle(mx, my, r, 3470760, import_phaser2.default.Math.FloatBetween(0.25, 0.65)).setDepth(5);
        this.dustMotes.push({
          obj: mote,
          baseY: my,
          phase: Math.random() * Math.PI * 2,
          speed: import_phaser2.default.Math.FloatBetween(0.8, 1.8)
        });
      }
      const plaqueOffsetY = viewH < 480 ? 202 : 232;
      const doorScale = viewH < 480 ? 0.82 : 0.94;
      for (const d of spec.doors) {
        const isRoot = d.type === "root";
        const texKey = isRoot ? "root_door" : "vault_gate";
        const sprite = this.add.sprite(d.x, this.groundY + 4, texKey, 0).setOrigin(0.5, 1).setScale(doorScale).setDepth(8);
        const runeGlow = this.add.image(d.x, this.groundY - 120, "emerald_glow").setBlendMode(import_phaser2.default.BlendModes.ADD).setAlpha(0.55).setScale(1.25).setDepth(7);
        const labelText = isRoot ? d.rootPuzzle.label : "R / I VAULT";
        const plaqueBg = this.add.rectangle(d.x, this.groundY - plaqueOffsetY, isRoot ? 112 : 152, 34, 1055776, 0.92).setStrokeStyle(2, 3470760, 0.9).setDepth(12);
        const plaqueText = this.add.text(d.x, this.groundY - plaqueOffsetY, labelText, {
          fontFamily: "SpaceMono, monospace",
          fontSize: "17px",
          color: "#7affc9",
          fontStyle: "bold"
        }).setOrigin(0.5, 0.5).setDepth(13);
        this.doors.push({
          placement: d,
          sprite,
          plaqueBg,
          plaqueText,
          runeGlow,
          unlocked: false
        });
      }
      this.exitPortal = this.add.image(spec.exitX, this.groundY + 6, "exit_portal").setOrigin(0.5, 1).setScale(viewH < 480 ? 0.5 : 0.58).setAlpha(0.45).setTint(7045765).setDepth(8);
      this.exitPlaque = this.add.text(spec.exitX, this.groundY - plaqueOffsetY, "SEALED EXIT", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color: "#f7c552",
        backgroundColor: "#101a1e",
        padding: { x: 8, y: 4 }
      }).setOrigin(0.5, 0.5).setDepth(12);
      this.player = this.physics.add.sprite(spec.spawnX, this.groundY - 2, "explorer_idle__f000");
      this.player.setDepth(15);
      this.player.setCollideWorldBounds(true);
      this.player.setGravityY(1150);
      this.player.setMaxVelocity(290, 720);
      this.playPlayerAnim("explorer_idle");
      this.physics.add.collider(this.player, this.groundBody);
      this.lanternGlow = this.add.image(this.player.x + 28, this.player.y - 72, "lantern_glow").setBlendMode(import_phaser2.default.BlendModes.ADD).setDepth(16).setAlpha(0.75).setScale(1.8);
      this.darknessOverlay = this.add.rectangle(0, 0, this.scale.width, viewH, 330767, 0.14).setOrigin(0, 0).setScrollFactor(0).setDepth(14);
      for (const gp of spec.golems) {
        const gs = this.physics.add.sprite(gp.x, this.groundY - 2, "golem_walk__f000");
        gs.setDepth(14);
        gs.setCollideWorldBounds(true);
        gs.setGravityY(1100);
        this.physics.add.collider(gs, this.groundBody);
        const alertText = this.add.text(gp.x, this.groundY - 195, "!", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "28px",
          color: "#ff5b5b",
          stroke: "#1a0a0a",
          strokeThickness: 5
        }).setOrigin(0.5, 0.5).setDepth(18).setVisible(false);
        const eyeGlow = this.add.image(gp.x, this.groundY - 135, "alert_glow").setBlendMode(import_phaser2.default.BlendModes.ADD).setDepth(15).setAlpha(0).setScale(1.1);
        const entity = {
          sprite: gs,
          alertText,
          eyeGlow,
          minX: gp.minX,
          maxX: gp.maxX,
          patrolSpeed: gp.patrolSpeed,
          chaseSpeed: gp.chaseSpeed,
          dir: 1,
          alertTimer: 0,
          currentAnim: ""
        };
        this.playGolemAnim(entity, "golem_walk");
        this.golems.push(entity);
        this.physics.add.overlap(this.player, gs, () => this.onGolemHitPlayer(entity));
      }
      this.cameras.main.setBounds(0, 0, this.worldWidth, viewH);
      this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
      this.updateLanternVisuals();
      this.updateExitVisuals();
      this.syncHud();
    }
    layoutViewport(w, h) {
      const viewH = Math.max(360, h);
      const oldGroundY = this.groundY;
      const floorH = this.getFloorHeight(viewH);
      this.groundY = viewH - floorH;
      const dy = this.groundY - oldGroundY;
      const plaqueOffsetY = viewH < 480 ? 202 : 232;
      const doorScale = viewH < 480 ? 0.82 : 0.94;
      if (this.bgFar) {
        this.bgFar.setSize(w, viewH);
        const farScale = Math.max(viewH / 1024, 0.45);
        this.bgFar.setTileScale(farScale, farScale);
      }
      if (this.bgMid) {
        this.bgMid.setSize(w, viewH);
        const midScale = Math.max(viewH / 1024, 0.45);
        this.bgMid.setTileScale(midScale, midScale);
      }
      if (this.floorTile) {
        this.floorTile.setPosition(0, this.groundY);
        this.floorTile.setSize(this.worldWidth, floorH + 120);
      }
      if (this.groundPlatform && this.groundPlatform.body) {
        this.groundPlatform.setPosition(this.worldWidth / 2, this.groundY + 56);
        this.groundPlatform.body.updateFromGameObject();
      }
      if (this.darknessOverlay) {
        this.darknessOverlay.setSize(w, viewH);
      }
      if (dy !== 0) {
        if (this.player) this.player.y += dy;
        for (const g of this.golems) g.sprite.y += dy;
      }
      for (const d of this.doors) {
        d.sprite.y = this.groundY + 4;
        d.sprite.setScale(doorScale);
        d.runeGlow.y = this.groundY - 120;
        d.plaqueBg.y = this.groundY - plaqueOffsetY;
        d.plaqueText.y = this.groundY - plaqueOffsetY;
      }
      if (this.exitPortal) {
        this.exitPortal.y = this.groundY + 6;
        this.exitPortal.setScale(viewH < 480 ? 0.5 : 0.58);
      }
      if (this.exitPlaque) this.exitPlaque.y = this.groundY - plaqueOffsetY;
      this.physics.world.setBounds(0, 0, this.worldWidth, viewH + 200);
      this.cameras.main.setBounds(0, 0, this.worldWidth, viewH);
    }
    playPlayerAnim(key) {
      if (this.playerAnim === key) return;
      this.playerAnim = key;
      const meta = this.animMeta.get(key);
      this.player.play(key, true);
      if (meta) {
        this.player.setOrigin(meta.origin[0], meta.origin[1]);
        const body = this.player.body;
        if (body) {
          body.setSize(PLAYER_BODY_W, PLAYER_BODY_H, false);
          body.setOffset(
            (meta.frameW - PLAYER_BODY_W) / 2,
            meta.origin[1] * meta.frameH - PLAYER_BODY_H
          );
        }
      }
      if (key !== "explorer_walk") {
        this.player.anims.timeScale = 1;
      }
    }
    playGolemAnim(entity, key) {
      if (entity.currentAnim === key) return;
      entity.currentAnim = key;
      const meta = this.animMeta.get(key);
      entity.sprite.play(key, true);
      if (meta) {
        entity.sprite.setOrigin(meta.origin[0], meta.origin[1]);
        const body = entity.sprite.body;
        if (body) {
          body.setSize(GOLEM_BODY_W, GOLEM_BODY_H, false);
          body.setOffset(
            (meta.frameW - GOLEM_BODY_W) / 2,
            meta.origin[1] * meta.frameH - GOLEM_BODY_H
          );
        }
      }
      if (key === "golem_idle") {
        entity.sprite.anims.timeScale = 1;
      }
    }
    // =========================================================================
    // GAME FLOW CALLBACKS
    // =========================================================================
    startGame() {
      this.screenState = "playing";
      this.score = 0;
      this.lives = MAX_LIVES;
      this.buildChamber(0);
      this.updateTouchGamepad(true);
    }
    retryChamber() {
      this.screenState = "playing";
      this.lives = MAX_LIVES;
      this.buildChamber(this.chamberIndex);
      this.updateTouchGamepad(true);
    }
    nextChamber() {
      this.screenState = "playing";
      this.lives = MAX_LIVES;
      const nextIdx = this.chamberIndex + 1;
      if (nextIdx < CHAMBERS.length) {
        this.buildChamber(nextIdx);
        this.updateTouchGamepad(true);
      } else {
        this.triggerVictory();
      }
    }
    onPuzzleSolved(puzzleId, bonus) {
      this.score += bonus;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        saveState("irrational_root_save", {
          schemaVersion: 1,
          highScore: this.highScore,
          highestChamber: this.chamberIndex
        });
      }
      const door = this.doors.find(
        (d) => d.placement.rootPuzzle && d.placement.rootPuzzle.id === puzzleId || d.placement.vaultPuzzle && d.placement.vaultPuzzle.id === puzzleId
      );
      if (door && !door.unlocked) {
        door.unlocked = true;
        door.sprite.setFrame(1);
        door.plaqueBg.setStrokeStyle(2, 16237906, 1);
        door.plaqueText.setText("OPEN");
        door.plaqueText.setColor("#ffe49c");
        door.runeGlow.setScale(1.8).setAlpha(0.85);
        this.cameras.main.flash(260, 42, 210, 140, false);
      }
      for (const g of this.golems) {
        g.alertTimer = 0;
      }
      this.ui.setGolemAlert(false);
      this.updateExitVisuals();
      this.syncHud();
      this.updateTouchGamepad(true);
    }
    alertNearestGolem() {
      let nearest = null;
      let bestDist = Infinity;
      for (const g of this.golems) {
        const dist = Math.abs(g.sprite.x - this.player.x);
        if (dist < bestDist) {
          bestDist = dist;
          nearest = g;
        }
      }
      if (nearest) {
        nearest.alertTimer = 6.5;
        this.audio.play("golemAlert", 1, 0.85);
        this.cameras.main.shake(220, 8e-3);
        this.ui.setGolemAlert(true);
      }
      this.updateTouchGamepad(true);
    }
    onClosePuzzle() {
      this.updateTouchGamepad(this.screenState === "playing");
    }
    inspectNearest() {
      if (this.screenState !== "playing" || this.ui.isPuzzleOpen()) return false;
      if (this.nearExit && this.allLocksUnlocked()) {
        this.onEnterExitPortal();
        return true;
      }
      if (this.nearestLock && !this.nearestLock.unlocked) {
        this.player.setVelocityX(0);
        this.playPlayerAnim("explorer_idle");
        this.updateTouchGamepad(false);
        if (this.nearestLock.placement.type === "root" && this.nearestLock.placement.rootPuzzle) {
          this.ui.openRootPuzzle(this.nearestLock.placement.rootPuzzle);
          return true;
        }
        if (this.nearestLock.placement.type === "vault" && this.nearestLock.placement.vaultPuzzle) {
          this.ui.openVaultPuzzle(this.nearestLock.placement.vaultPuzzle);
          return true;
        }
      }
      return false;
    }
    allLocksUnlocked() {
      return this.doors.every((d) => d.unlocked);
    }
    updateExitVisuals() {
      const ready = this.allLocksUnlocked();
      if (ready) {
        this.exitPortal.clearTint().setAlpha(1);
        this.exitPlaque.setText("EXIT OPEN \u2014 ENTER");
        this.exitPlaque.setColor("#34f5a8");
      } else {
        const left = this.doors.filter((d) => !d.unlocked).length;
        this.exitPortal.setTint(7045765).setAlpha(0.45);
        this.exitPlaque.setText(`EXIT SEALED (${left} LOCKS)`);
        this.exitPlaque.setColor("#f7c552");
      }
    }
    onEnterExitPortal() {
      this.player.setVelocity(0, 0);
      this.updateTouchGamepad(false);
      this.score += 250;
      if (this.score > this.highScore) {
        this.highScore = this.score;
        saveState("irrational_root_save", {
          schemaVersion: 1,
          highScore: this.highScore,
          highestChamber: this.chamberIndex + 1
        });
      }
      this.syncHud();
      if (this.chamberIndex + 1 >= CHAMBERS.length) {
        this.triggerVictory();
      } else {
        this.audio.play("victory", 1, 0.85);
        this.ui.showChamberClear(this.chamberIndex, this.score, this.lives);
      }
    }
    triggerVictory() {
      this.screenState = "victory";
      this.audio.play("victory", 1.05, 0.9);
      this.updateTouchGamepad(false);
      this.ui.showVictory(this.score, this.highScore);
    }
    onGolemHitPlayer(golem) {
      if (this.screenState !== "playing" || this.playerInvulnTimer > 0) return;
      if (this.ui.isPuzzleOpen()) {
        this.ui.closeAllPuzzles(false);
      }
      this.lives = Math.max(0, this.lives - 1);
      this.playerInvulnTimer = 2.1;
      this.playerHurtTimer = 0.5;
      this.audio.play("lanternDim", 1, 0.9);
      this.cameras.main.shake(260, 0.012);
      navigator.vibrate?.(30);
      const pushDir = this.player.x < golem.sprite.x ? -1 : 1;
      this.player.setVelocity(pushDir * 240, -280);
      this.playPlayerAnim("explorer_hurt");
      this.player.setTint(16739179).setTintMode(import_phaser2.default.TintModes.FILL);
      this.time.delayedCall(180, () => {
        if (this.player && this.player.active) {
          this.player.clearTint().setTintMode(import_phaser2.default.TintModes.MULTIPLY);
        }
      });
      golem.alertTimer = 1.5;
      this.updateLanternVisuals();
      this.syncHud();
      if (this.lives <= 0) {
        this.screenState = "gameover";
        this.player.setVelocity(0, 0);
        this.ui.setGolemAlert(false);
        this.updateTouchGamepad(false);
        this.ui.showGameOver(CHAMBERS[this.chamberIndex].name, this.score);
      }
    }
    updateLanternVisuals() {
      const ratio = this.lives / MAX_LIVES;
      const scale = 0.65 + ratio * 1.25;
      const alpha = 0.18 + ratio * 0.62;
      this.lanternGlow.setScale(scale).setAlpha(alpha);
      this.darknessOverlay.setFillStyle(330767, 0.1 + (1 - ratio) * 0.44);
    }
    updateTouchGamepad(active) {
      if (!active) {
        setTouchControls(null);
        return;
      }
      setTouchControls({
        dpad: "arrows",
        a: { label: "JUMP", key: "KeyW" },
        b: { label: "INSPECT", key: "KeyE" }
      });
    }
    syncHud() {
      this.ui.updateHud(this.lives, MAX_LIVES, CHAMBERS[this.chamberIndex].name, this.score);
    }
    // =========================================================================
    // MAIN UPDATE LOOP
    // =========================================================================
    update(time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      const camX = this.cameras.main.scrollX;
      this.bgFar.tilePositionX = camX * 0.2;
      this.bgMid.tilePositionX = camX * 0.5;
      for (const m of this.dustMotes) {
        m.obj.y = m.baseY + Math.sin(time * 14e-4 * m.speed + m.phase) * 10;
      }
      for (const d of this.doors) {
        const pulse = d.unlocked ? 0.72 + Math.sin(time * 3e-3) * 0.12 : 0.42 + Math.sin(time * 5e-3) * 0.18;
        d.runeGlow.setAlpha(pulse);
      }
      if (this.screenState !== "playing") {
        this.updateLanternPosition(time);
        return;
      }
      if (this.playerInvulnTimer > 0) {
        this.playerInvulnTimer = Math.max(0, this.playerInvulnTimer - dt);
        this.player.setAlpha(Math.sin(time * 0.03) > 0 ? 1 : 0.45);
        if (this.playerInvulnTimer === 0) {
          this.player.setAlpha(1);
        }
      }
      if (this.playerHurtTimer > 0) {
        this.playerHurtTimer = Math.max(0, this.playerHurtTimer - dt);
      }
      if (!this.ui.isPuzzleOpen()) {
        this.updatePlayerMovement();
        this.updateGolems(dt, time);
        this.checkNearbyInteractables();
      } else {
        this.player.setVelocityX(0);
        for (const g of this.golems) {
          g.sprite.setVelocityX(0);
          this.playGolemAnim(g, "golem_idle");
        }
      }
      this.updateLanternPosition(time);
    }
    updateLanternPosition(time) {
      const facingDir = this.player.flipX ? -1 : 1;
      const flicker = 1 + Math.sin(time * 7e-3) * 0.04;
      const ratio = this.lives / MAX_LIVES;
      this.lanternGlow.setPosition(this.player.x + facingDir * 30, this.player.y - 74);
      this.lanternGlow.setScale((0.65 + ratio * 1.25) * flicker);
    }
    updatePlayerMovement() {
      if (this.playerHurtTimer > 0) return;
      let moveX = 0;
      let wantJump = false;
      let wantInteract = false;
      if (this.cursors.left.isDown || this.keyA.isDown) moveX -= 1;
      if (this.cursors.right.isDown || this.keyD.isDown) moveX += 1;
      if (import_phaser2.default.Input.Keyboard.JustDown(this.cursors.up) || import_phaser2.default.Input.Keyboard.JustDown(this.keyW)) {
        wantJump = true;
      }
      if (import_phaser2.default.Input.Keyboard.JustDown(this.keyE) || import_phaser2.default.Input.Keyboard.JustDown(this.keySpace)) {
        if (this.nearestLock || this.nearExit && this.allLocksUnlocked()) {
          wantInteract = true;
        } else {
          wantJump = true;
        }
      }
      const pads = navigator.getGamepads?.();
      if (pads) {
        for (const pad of pads) {
          if (!pad) continue;
          const ax = pad.axes[0] ?? 0;
          if (ax < -0.25 || pad.buttons[14]?.pressed) moveX = -1;
          else if (ax > 0.25 || pad.buttons[15]?.pressed) moveX = 1;
          if (pad.buttons[0]?.pressed) wantJump = true;
          if (pad.buttons[2]?.pressed || pad.buttons[1]?.pressed) wantInteract = true;
        }
      }
      if (wantInteract) {
        this.inspectNearest();
        return;
      }
      const speed = 260;
      this.player.setVelocityX(moveX * speed);
      const body = this.player.body;
      const onGround = body.blocked.down || body.touching.down;
      if (wantJump && onGround) {
        this.player.setVelocityY(-540);
        this.audio.play("jump", 1, 0.55);
      }
      if (moveX !== 0) {
        this.player.setFlipX(moveX < 0);
        this.playPlayerAnim("explorer_walk");
        const meta = this.animMeta.get("explorer_walk");
        if (meta) {
          const rate = import_phaser2.default.Math.Clamp(
            speed * meta.cycleSeconds / (meta.strideHeights * 136),
            0.6,
            2
          );
          this.player.anims.timeScale = rate;
        }
      } else {
        this.playPlayerAnim("explorer_idle");
      }
    }
    updateGolems(dt, time) {
      let anyAlerted = false;
      for (const g of this.golems) {
        if (g.alertTimer > 0) {
          anyAlerted = true;
          g.alertTimer = Math.max(0, g.alertTimer - dt);
          const dx = this.player.x - g.sprite.x;
          const dir = dx >= 0 ? 1 : -1;
          g.dir = dir;
          g.sprite.setFlipX(dir < 0);
          g.sprite.setVelocityX(dir * g.chaseSpeed);
          this.playGolemAnim(g, "golem_chase");
          const meta = this.animMeta.get("golem_chase");
          if (meta) {
            g.sprite.anims.timeScale = import_phaser2.default.Math.Clamp(
              g.chaseSpeed * meta.cycleSeconds / (meta.strideHeights * 176),
              0.7,
              1.9
            );
          }
          g.alertText.setVisible(true).setPosition(g.sprite.x, g.sprite.y - 195 + Math.sin(time * 0.015) * 4);
          g.eyeGlow.setAlpha(0.75).setPosition(g.sprite.x + dir * 24, g.sprite.y - 135);
        } else {
          if (g.sprite.x <= g.minX) g.dir = 1;
          else if (g.sprite.x >= g.maxX) g.dir = -1;
          g.sprite.setFlipX(g.dir < 0);
          g.sprite.setVelocityX(g.dir * g.patrolSpeed);
          this.playGolemAnim(g, "golem_walk");
          const meta = this.animMeta.get("golem_walk");
          if (meta) {
            g.sprite.anims.timeScale = import_phaser2.default.Math.Clamp(
              g.patrolSpeed * meta.cycleSeconds / (meta.strideHeights * 176),
              0.6,
              1.6
            );
          }
          g.alertText.setVisible(false);
          g.eyeGlow.setAlpha(0);
        }
      }
      this.ui.setGolemAlert(anyAlerted);
    }
    checkNearbyInteractables() {
      this.nearestLock = null;
      for (const d of this.doors) {
        if (!d.unlocked && Math.abs(this.player.x - d.sprite.x) < 115) {
          this.nearestLock = d;
          break;
        }
      }
      this.nearExit = Math.abs(this.player.x - this.exitPortal.x) < 120;
      if (this.nearestLock) {
        const label = this.nearestLock.placement.type === "root" ? `Inspect Root Lock (${this.nearestLock.placement.rootPuzzle.label}) [E / Space]` : `Inspect Vault Gate [E / Space]`;
        this.ui.setInteractPrompt(label);
      } else if (this.nearExit) {
        if (this.allLocksUnlocked()) {
          this.ui.setInteractPrompt("Enter Exit Sanctuary [E / Space]");
        } else {
          this.ui.setInteractPrompt("Unlock All Chamber Locks to Unseal Exit");
        }
      } else {
        this.ui.setInteractPrompt(null);
      }
    }
    registerDebugHandle() {
      const getDebugState = () => ({
        screen: this.screenState,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: MAX_LIVES,
        chamber: this.chamberIndex + 1,
        totalChambers: CHAMBERS.length,
        unlockedCount: this.doors.filter((d) => d.unlocked).length,
        totalLocks: this.doors.length,
        activePuzzle: this.ui.getActivePuzzleType(),
        golemAlerted: this.golems.some((g) => g.alertTimer > 0),
        player: {
          x: Math.round(this.player?.x ?? 0),
          y: Math.round(this.player?.y ?? 0),
          vx: Math.round(this.player?.body?.velocity.x ?? 0),
          vy: Math.round(this.player?.body?.velocity.y ?? 0)
        }
      });
      window.game = {
        get state() {
          return getDebugState();
        },
        sim: (seconds) => {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            this.physics.world.step(1 / 60);
            this.update(this.time.now + i * 16.67, 16.67);
          }
        },
        pause: () => this.scene.pause(),
        resume: () => this.scene.resume(),
        openNearestLock: () => this.inspectNearest(),
        triggerGolemAlert: () => this.alertNearestGolem()
      };
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game2) {
    const nodes = game2.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser3.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser3.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  var audio = new GameAudio();
  var game;
  function getLabyrinthScene() {
    if (!game) return null;
    return game.scene.getScene("LabyrinthScene") ?? null;
  }
  var ui = new PuzzleOverlay(audio, {
    onStartGame: () => getLabyrinthScene()?.startGame(),
    onRootSolved: (id, bonus) => getLabyrinthScene()?.onPuzzleSolved(id, bonus),
    onVaultSolved: (id, bonus) => getLabyrinthScene()?.onPuzzleSolved(id, bonus),
    onMistakeAlertGolem: () => getLabyrinthScene()?.alertNearestGolem(),
    onClosePuzzle: () => getLabyrinthScene()?.onClosePuzzle(),
    onInteractClick: () => getLabyrinthScene()?.inspectNearest(),
    onNextChamber: () => getLabyrinthScene()?.nextChamber(),
    onRetryChamber: () => getLabyrinthScene()?.retryChamber(),
    onPlayAgain: () => getLabyrinthScene()?.startGame()
  });
  var config = {
    type: import_phaser3.default.AUTO,
    parent: "game-container",
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: "#0b1215",
    scale: {
      mode: import_phaser3.default.Scale.RESIZE,
      autoCenter: import_phaser3.default.Scale.NO_CENTER
    },
    render: {
      antialias: true,
      mipmapFilter: "LINEAR_MIPMAP_LINEAR"
    },
    physics: {
      default: "arcade",
      arcade: {
        gravity: { x: 0, y: 0 },
        debug: false
      }
    },
    callbacks: {
      postBoot: (bootedGame) => {
        enableTileSpriteHardwareRepeat(bootedGame);
        bootedGame.registry.set("audio", audio);
        bootedGame.registry.set("ui", ui);
        const canvas = bootedGame.canvas;
        if (canvas) {
          canvas.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
          });
        }
      }
    },
    scene: [BootScene, LabyrinthScene]
  };
  game = new import_phaser3.default.Game(config);
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVljeDVROS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3B1enpsZXMudHMiLCAiLi4vc3JjL3VpL1B1enpsZU92ZXJsYXkudHMiLCAiLi4vc3JjL3NjZW5lcy9Cb290U2NlbmUudHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJ5cmludGhTY2VuZS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBHYW1lQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IFB1enpsZU92ZXJsYXkgfSBmcm9tICcuL3VpL1B1enpsZU92ZXJsYXknO1xuaW1wb3J0IHsgQm9vdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm9vdFNjZW5lJztcbmltcG9ydCB7IExhYnlyaW50aFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFieXJpbnRoU2NlbmUnO1xuXG4vLyBQaGFzZXIgNCBUaWxlU3ByaXRlIGhhcmR3YXJlLXJlcGVhdCBtaXBtYXAgc2VhbSBmaXhcbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIGFueSk/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJyk7XG4gIGNvbnN0IHRleHR1cmVyID0gbm9kZXM/LmdldE5vZGU/LignVGV4dHVyZXJUaWxlU3ByaXRlJyk7XG4gIGlmICghc3VibWl0dGVyIHx8ICF0ZXh0dXJlciB8fCB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkKSByZXR1cm47XG4gIHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQgPSB0cnVlO1xuICBjb25zdCBvcmlnUnVuID0gdGV4dHVyZXIucnVuO1xuICB0ZXh0dXJlci5ydW4gPSBmdW5jdGlvbiAodGhpczogYW55LCBjdHg6IGFueSwgZ286IGFueSwgZWw6IGFueSkge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmNvbnN0IGF1ZGlvID0gbmV3IEdhbWVBdWRpbygpO1xubGV0IGdhbWU6IFBoYXNlci5HYW1lO1xuXG5mdW5jdGlvbiBnZXRMYWJ5cmludGhTY2VuZSgpOiBMYWJ5cmludGhTY2VuZSB8IG51bGwge1xuICBpZiAoIWdhbWUpIHJldHVybiBudWxsO1xuICByZXR1cm4gKGdhbWUuc2NlbmUuZ2V0U2NlbmUoJ0xhYnlyaW50aFNjZW5lJykgYXMgTGFieXJpbnRoU2NlbmUpID8/IG51bGw7XG59XG5cbmNvbnN0IHVpID0gbmV3IFB1enpsZU92ZXJsYXkoYXVkaW8sIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IGdldExhYnlyaW50aFNjZW5lKCk/LnN0YXJ0R2FtZSgpLFxuICBvblJvb3RTb2x2ZWQ6IChpZCwgYm9udXMpID0+IGdldExhYnlyaW50aFNjZW5lKCk/Lm9uUHV6emxlU29sdmVkKGlkLCBib251cyksXG4gIG9uVmF1bHRTb2x2ZWQ6IChpZCwgYm9udXMpID0+IGdldExhYnlyaW50aFNjZW5lKCk/Lm9uUHV6emxlU29sdmVkKGlkLCBib251cyksXG4gIG9uTWlzdGFrZUFsZXJ0R29sZW06ICgpID0+IGdldExhYnlyaW50aFNjZW5lKCk/LmFsZXJ0TmVhcmVzdEdvbGVtKCksXG4gIG9uQ2xvc2VQdXp6bGU6ICgpID0+IGdldExhYnlyaW50aFNjZW5lKCk/Lm9uQ2xvc2VQdXp6bGUoKSxcbiAgb25JbnRlcmFjdENsaWNrOiAoKSA9PiBnZXRMYWJ5cmludGhTY2VuZSgpPy5pbnNwZWN0TmVhcmVzdCgpLFxuICBvbk5leHRDaGFtYmVyOiAoKSA9PiBnZXRMYWJ5cmludGhTY2VuZSgpPy5uZXh0Q2hhbWJlcigpLFxuICBvblJldHJ5Q2hhbWJlcjogKCkgPT4gZ2V0TGFieXJpbnRoU2NlbmUoKT8ucmV0cnlDaGFtYmVyKCksXG4gIG9uUGxheUFnYWluOiAoKSA9PiBnZXRMYWJ5cmludGhTY2VuZSgpPy5zdGFydEdhbWUoKSxcbn0pO1xuXG5jb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gIHR5cGU6IFBoYXNlci5BVVRPLFxuICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gIGJhY2tncm91bmRDb2xvcjogJyMwYjEyMTUnLFxuICBzY2FsZToge1xuICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgfSxcbiAgcmVuZGVyOiB7XG4gICAgYW50aWFsaWFzOiB0cnVlLFxuICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgfSxcbiAgcGh5c2ljczoge1xuICAgIGRlZmF1bHQ6ICdhcmNhZGUnLFxuICAgIGFyY2FkZToge1xuICAgICAgZ3Jhdml0eTogeyB4OiAwLCB5OiAwIH0sXG4gICAgICBkZWJ1ZzogZmFsc2UsXG4gICAgfSxcbiAgfSxcbiAgY2FsbGJhY2tzOiB7XG4gICAgcG9zdEJvb3Q6IChib290ZWRHYW1lOiBQaGFzZXIuR2FtZSkgPT4ge1xuICAgICAgZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGJvb3RlZEdhbWUpO1xuICAgICAgYm9vdGVkR2FtZS5yZWdpc3RyeS5zZXQoJ2F1ZGlvJywgYXVkaW8pO1xuICAgICAgYm9vdGVkR2FtZS5yZWdpc3RyeS5zZXQoJ3VpJywgdWkpO1xuXG4gICAgICBjb25zdCBjYW52YXMgPSBib290ZWRHYW1lLmNhbnZhcztcbiAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfSxcbiAgfSxcbiAgc2NlbmU6IFtCb290U2NlbmUsIExhYnlyaW50aFNjZW5lXSxcbn07XG5cbmdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9sYWJ5cmludGgubXAzJyxcbiAgc2xpZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3NsaWRlLndhdicsXG4gIHB1bHNlOiAnYXNzZXRzL2F1ZGlvL3NmeF9wdWxzZS53YXYnLFxuICBsb2NrSW50OiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrX2ludC53YXYnLFxuICB1bmxvY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3VubG9jay53YXYnLFxuICBzb3J0T2s6ICdhc3NldHMvYXVkaW8vc2Z4X3NvcnRfb2sud2F2JyxcbiAgd3Jvbmc6ICdhc3NldHMvYXVkaW8vc2Z4X3dyb25nLndhdicsXG4gIGdvbGVtQWxlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2dvbGVtX2FsZXJ0LndhdicsXG4gIGxhbnRlcm5EaW06ICdhc3NldHMvYXVkaW8vc2Z4X2xhbnRlcm5fZGltLndhdicsXG4gIGp1bXA6ICdhc3NldHMvYXVkaW8vc2Z4X2p1bXAud2F2JyxcbiAgdmljdG9yeTogJ2Fzc2V0cy9hdWRpby9zZnhfdmljdG9yeS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEdhbWVBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdpcnJhdGlvbmFsX3Jvb3RfbGFieXJpbnRoX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0QW5kVW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBIZWFkbGVzcyBvciByZXN0cmljdGVkIGF1dG9wbGF5IGVudmlyb25tZW50c1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBrZXlvZiB0eXBlb2YgVFJBQ0tTLCByYXRlID0gMS4wLCB2b2x1bWUgPSAwLjc1KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7IHJhdGUsIHZvbHVtZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDaGFtYmVyU3BlYywgUm9vdEtpbmQsIFJvb3RQdXp6bGVTcGVjIH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIG1ha2VSb290UHV6emxlKFxuICBpZDogc3RyaW5nLFxuICBraW5kOiBSb290S2luZCxcbiAgcmFkaWNhbmQ6IG51bWJlcixcbiAgbWluSW50OiBudW1iZXIsXG4gIG1heEludDogbnVtYmVyLFxuKTogUm9vdFB1enpsZVNwZWMge1xuICBjb25zdCB0cnVlVmFsdWUgPSBraW5kID09PSAnc3F1YXJlJyA/IE1hdGguc3FydChyYWRpY2FuZCkgOiBNYXRoLmNicnQocmFkaWNhbmQpO1xuICBjb25zdCBpbnRMb3cgPSBNYXRoLmZsb29yKHRydWVWYWx1ZSk7XG4gIGNvbnN0IGludEhpZ2ggPSBpbnRMb3cgKyAxO1xuICBjb25zdCB0ZW50aExvdyA9IE1hdGguZmxvb3IodHJ1ZVZhbHVlICogMTApIC8gMTA7XG4gIGNvbnN0IHRlbnRoSGlnaCA9IE1hdGgucm91bmQoKHRlbnRoTG93ICsgMC4xKSAqIDEwKSAvIDEwO1xuICBjb25zdCBzeW1ib2wgPSBraW5kID09PSAnc3F1YXJlJyA/ICdcdTIyMUEnIDogJ1x1MDBCM1x1MjIxQSc7XG4gIHJldHVybiB7XG4gICAgaWQsXG4gICAga2luZCxcbiAgICByYWRpY2FuZCxcbiAgICBsYWJlbDogYCR7c3ltYm9sfSR7cmFkaWNhbmR9YCxcbiAgICB0cnVlVmFsdWUsXG4gICAgbWluSW50LFxuICAgIG1heEludCxcbiAgICBpbnRMb3csXG4gICAgaW50SGlnaCxcbiAgICB0ZW50aExvdyxcbiAgICB0ZW50aEhpZ2gsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsUG93ZXIodmFsdWU6IG51bWJlciwga2luZDogUm9vdEtpbmQpOiBudW1iZXIge1xuICByZXR1cm4ga2luZCA9PT0gJ3NxdWFyZScgPyB2YWx1ZSAqIHZhbHVlIDogdmFsdWUgKiB2YWx1ZSAqIHZhbHVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0UG93ZXJFcSh2YWx1ZTogbnVtYmVyLCBraW5kOiBSb290S2luZCwgaXNUZW50aHM6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBjb25zdCB2U3RyID0gaXNUZW50aHMgPyB2YWx1ZS50b0ZpeGVkKDEpIDogU3RyaW5nKE1hdGgucm91bmQodmFsdWUpKTtcbiAgY29uc3QgcG93ID0gZXZhbFBvd2VyKHZhbHVlLCBraW5kKTtcbiAgY29uc3QgcFN0ciA9IGlzVGVudGhzXG4gICAgPyAoa2luZCA9PT0gJ3NxdWFyZScgPyBwb3cudG9GaXhlZCgyKSA6IHBvdy50b0ZpeGVkKDMpKVxuICAgIDogU3RyaW5nKE1hdGgucm91bmQocG93KSk7XG4gIGNvbnN0IGV4cCA9IGtpbmQgPT09ICdzcXVhcmUnID8gJ1x1MDBCMicgOiAnXHUwMEIzJztcbiAgcmV0dXJuIGAke3ZTdHJ9JHtleHB9ID0gJHtwU3RyfWA7XG59XG5cbmV4cG9ydCBjb25zdCBDSEFNQkVSUzogQ2hhbWJlclNwZWNbXSA9IFtcbiAge1xuICAgIGluZGV4OiAwLFxuICAgIG5hbWU6ICdDaGFtYmVyIDE6IEhhbGwgb2YgU3F1YXJlcycsXG4gICAgc3VidGl0bGU6ICdUcmFwIHNxdWFyZSByb290cyBiZXR3ZWVuIGNvbnNlY3V0aXZlIGludGVnZXJzIGFuZCB0ZW50aHMsIGFuZCBzb3J0IGFuY2llbnQgdmF1bHQgcnVuZXMuJyxcbiAgICB3b3JsZFdpZHRoOiAyNjAwLFxuICAgIHNwYXduWDogMjIwLFxuICAgIGV4aXRYOiAyMzYwLFxuICAgIGRvb3JzOiBbXG4gICAgICB7XG4gICAgICAgIHg6IDc4MCxcbiAgICAgICAgdHlwZTogJ3Jvb3QnLFxuICAgICAgICByb290UHV6emxlOiBtYWtlUm9vdFB1enpsZSgnYzFfc3FydDUwJywgJ3NxdWFyZScsIDUwLCAyLCAxMiksXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB4OiAxMzYwLFxuICAgICAgICB0eXBlOiAndmF1bHQnLFxuICAgICAgICB2YXVsdFB1enpsZToge1xuICAgICAgICAgIGlkOiAnYzFfdmF1bHQxJyxcbiAgICAgICAgICB0aXRsZTogJ0hhbGwgb2YgRnJhY3Rpb25zIFZhdWx0JyxcbiAgICAgICAgICBpdGVtczogW1xuICAgICAgICAgICAge1xuICAgICAgICAgICAgICBsYWJlbDogJzMvNCcsXG4gICAgICAgICAgICAgIGlzUmF0aW9uYWw6IHRydWUsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnMy80IGlzIGEgcmF0aW8gb2YgdHdvIGludGVnZXJzICgwLjc1KSBcdTIwMTQgUmF0aW9uYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnXHUyMjFBMTEnLFxuICAgICAgICAgICAgICBpc1JhdGlvbmFsOiBmYWxzZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICcxMSBpcyBub3QgYSBwZXJmZWN0IHNxdWFyZSwgc28gXHUyMjFBMTEgaXMgbm9uLXJlcGVhdGluZyBcdTIwMTQgSXJyYXRpb25hbCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgbGFiZWw6ICcwLjMzMy4uLicsXG4gICAgICAgICAgICAgIGlzUmF0aW9uYWw6IHRydWUsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnMC4zMzMuLi4gaXMgYSByZXBlYXRpbmcgZGVjaW1hbCBlcXVhbCB0byAxLzMgXHUyMDE0IFJhdGlvbmFsIScsXG4gICAgICAgICAgICB9LFxuICAgICAgICAgIF0sXG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICB4OiAxOTIwLFxuICAgICAgICB0eXBlOiAncm9vdCcsXG4gICAgICAgIHJvb3RQdXp6bGU6IG1ha2VSb290UHV6emxlKCdjMV9zcXJ0MjAnLCAnc3F1YXJlJywgMjAsIDAsIDEwKSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBnb2xlbXM6IFtcbiAgICAgIHsgeDogMTA4MCwgbWluWDogODYwLCBtYXhYOiAxMjkwLCBwYXRyb2xTcGVlZDogNzIsIGNoYXNlU3BlZWQ6IDIxNSB9LFxuICAgICAgeyB4OiAxNjUwLCBtaW5YOiAxNDMwLCBtYXhYOiAxODUwLCBwYXRyb2xTcGVlZDogNzgsIGNoYXNlU3BlZWQ6IDIyMCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpbmRleDogMSxcbiAgICBuYW1lOiAnQ2hhbWJlciAyOiBWYXVsdCBvZiBDdWJlcycsXG4gICAgc3VidGl0bGU6ICdXaWVsZCBjdWJlLXZvbHVtZSBicmFja2V0cyBmb3IgXHUwMEIzXHUyMjFBMzAgYW5kIGNsYXNzaWZ5IHBlcmZlY3Qgcm9vdHMgdnMuIGlycmF0aW9uYWxzLicsXG4gICAgd29ybGRXaWR0aDogMjcwMCxcbiAgICBzcGF3blg6IDIyMCxcbiAgICBleGl0WDogMjQ2MCxcbiAgICBkb29yczogW1xuICAgICAge1xuICAgICAgICB4OiA4MDAsXG4gICAgICAgIHR5cGU6ICdyb290JyxcbiAgICAgICAgcm9vdFB1enpsZTogbWFrZVJvb3RQdXp6bGUoJ2MyX2NicnQzMCcsICdjdWJlJywgMzAsIDAsIDgpLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogMTQwMCxcbiAgICAgICAgdHlwZTogJ3ZhdWx0JyxcbiAgICAgICAgdmF1bHRQdXp6bGU6IHtcbiAgICAgICAgICBpZDogJ2MyX3ZhdWx0MScsXG4gICAgICAgICAgdGl0bGU6ICdQZXJmZWN0IFJvb3QgVmF1bHQnLFxuICAgICAgICAgIGl0ZW1zOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnXHUyMjFBMTYnLFxuICAgICAgICAgICAgICBpc1JhdGlvbmFsOiB0cnVlLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJ1x1MjIxQTE2ID0gNCwgYW4gZXhhY3QgaW50ZWdlciBcdTIwMTQgUmF0aW9uYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnXHUwM0MwJyxcbiAgICAgICAgICAgICAgaXNSYXRpb25hbDogZmFsc2UsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnXHUwM0MwID0gMy4xNDE1OS4uLiBuZXZlciB0ZXJtaW5hdGVzIG9yIHJlcGVhdHMgXHUyMDE0IElycmF0aW9uYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnXHUwMEIzXHUyMjFBOCcsXG4gICAgICAgICAgICAgIGlzUmF0aW9uYWw6IHRydWUsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnXHUwMEIzXHUyMjFBOCA9IDIgYmVjYXVzZSAyXHUwMEIzID0gOCBcdTIwMTQgUmF0aW9uYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnXHUwMEIzXHUyMjFBMjUnLFxuICAgICAgICAgICAgICBpc1JhdGlvbmFsOiBmYWxzZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICcyNSBpcyBub3QgYSBwZXJmZWN0IGN1YmUgKGJldHdlZW4gMlx1MDBCMz04IGFuZCAzXHUwMEIzPTI3KSBcdTIwMTQgSXJyYXRpb25hbCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogMTk4MCxcbiAgICAgICAgdHlwZTogJ3Jvb3QnLFxuICAgICAgICByb290UHV6emxlOiBtYWtlUm9vdFB1enpsZSgnYzJfc3FydDc1JywgJ3NxdWFyZScsIDc1LCA0LCAxNCksXG4gICAgICB9LFxuICAgIF0sXG4gICAgZ29sZW1zOiBbXG4gICAgICB7IHg6IDExMjAsIG1pblg6IDg4MCwgbWF4WDogMTMyMCwgcGF0cm9sU3BlZWQ6IDg0LCBjaGFzZVNwZWVkOiAyMjggfSxcbiAgICAgIHsgeDogMTcwMCwgbWluWDogMTQ4MCwgbWF4WDogMTkxMCwgcGF0cm9sU3BlZWQ6IDg4LCBjaGFzZVNwZWVkOiAyMzIgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaW5kZXg6IDIsXG4gICAgbmFtZTogJ0NoYW1iZXIgMzogU2FuY3R1bSBvZiB0aGUgVW5ib3VuZGVkJyxcbiAgICBzdWJ0aXRsZTogJ01hc3RlciBoaWdoLW9yZGVyIHJvb3RzIGxpa2UgXHUwMEIzXHUyMjFBMTAwIGFuZCBcdTIyMUExMTAgdG8gdW5zZWFsIHRoZSBmaW5hbCBhbmNpZW50IGV4aXQuJyxcbiAgICB3b3JsZFdpZHRoOiAyODAwLFxuICAgIHNwYXduWDogMjIwLFxuICAgIGV4aXRYOiAyNTQwLFxuICAgIGRvb3JzOiBbXG4gICAgICB7XG4gICAgICAgIHg6IDgyMCxcbiAgICAgICAgdHlwZTogJ3Jvb3QnLFxuICAgICAgICByb290UHV6emxlOiBtYWtlUm9vdFB1enpsZSgnYzNfY2JydDEwMCcsICdjdWJlJywgMTAwLCAxLCA5KSxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIHg6IDE0NDAsXG4gICAgICAgIHR5cGU6ICd2YXVsdCcsXG4gICAgICAgIHZhdWx0UHV6emxlOiB7XG4gICAgICAgICAgaWQ6ICdjM192YXVsdDEnLFxuICAgICAgICAgIHRpdGxlOiAnVW5ib3VuZGVkIFJ1bmUgVmF1bHQnLFxuICAgICAgICAgIGl0ZW1zOiBbXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnMC42NjYuLi4nLFxuICAgICAgICAgICAgICBpc1JhdGlvbmFsOiB0cnVlLFxuICAgICAgICAgICAgICBleHBsYW5hdGlvbjogJzAuNjY2Li4uIGlzIGEgcmVwZWF0aW5nIGRlY2ltYWwgZXF1YWwgdG8gMi8zIFx1MjAxNCBSYXRpb25hbCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgbGFiZWw6ICdcdTIyMUEyJyxcbiAgICAgICAgICAgICAgaXNSYXRpb25hbDogZmFsc2UsXG4gICAgICAgICAgICAgIGV4cGxhbmF0aW9uOiAnXHUyMjFBMiBcdTIyNDggMS40MTQyLi4uIGlzIGEgY2xhc3NpYyBpcnJhdGlvbmFsIHJvb3QgXHUyMDE0IElycmF0aW9uYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnMi8zJyxcbiAgICAgICAgICAgICAgaXNSYXRpb25hbDogdHJ1ZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICcyLzMgaXMgYSBmcmFjdGlvbiBvZiBpbnRlZ2VycyBcdTIwMTQgUmF0aW9uYWwhJyxcbiAgICAgICAgICAgIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIGxhYmVsOiAnXHUyMjFBNDUnLFxuICAgICAgICAgICAgICBpc1JhdGlvbmFsOiBmYWxzZSxcbiAgICAgICAgICAgICAgZXhwbGFuYXRpb246ICc0NSBpcyBub3QgYSBwZXJmZWN0IHNxdWFyZSAoYmV0d2VlbiA2XHUwMEIyPTM2IGFuZCA3XHUwMEIyPTQ5KSBcdTIwMTQgSXJyYXRpb25hbCEnLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICBdLFxuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgeDogMjA0MCxcbiAgICAgICAgdHlwZTogJ3Jvb3QnLFxuICAgICAgICByb290UHV6emxlOiBtYWtlUm9vdFB1enpsZSgnYzNfc3FydDExMCcsICdzcXVhcmUnLCAxMTAsIDYsIDE2KSxcbiAgICAgIH0sXG4gICAgXSxcbiAgICBnb2xlbXM6IFtcbiAgICAgIHsgeDogMTE1MCwgbWluWDogOTAwLCBtYXhYOiAxMzYwLCBwYXRyb2xTcGVlZDogOTIsIGNoYXNlU3BlZWQ6IDIzOCB9LFxuICAgICAgeyB4OiAxNzQwLCBtaW5YOiAxNTIwLCBtYXhYOiAxOTYwLCBwYXRyb2xTcGVlZDogOTYsIGNoYXNlU3BlZWQ6IDI0MiB9LFxuICAgIF0sXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IGV2YWxQb3dlciwgZm9ybWF0UG93ZXJFcSB9IGZyb20gJy4uL3B1enpsZXMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IFJvb3RQdXp6bGVTcGVjLCBWYXVsdFB1enpsZVNwZWMgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgUHV6emxlQ2FsbGJhY2tzIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uUm9vdFNvbHZlZDogKHB1enpsZUlkOiBzdHJpbmcsIGJvbnVzOiBudW1iZXIpID0+IHZvaWQ7XG4gIG9uVmF1bHRTb2x2ZWQ6IChwdXp6bGVJZDogc3RyaW5nLCBib251czogbnVtYmVyKSA9PiB2b2lkO1xuICBvbk1pc3Rha2VBbGVydEdvbGVtOiAocmVhc29uOiBzdHJpbmcsIGZvcmNlQ2xvc2U6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uQ2xvc2VQdXp6bGU6ICgpID0+IHZvaWQ7XG4gIG9uSW50ZXJhY3RDbGljazogKCkgPT4gdm9pZDtcbiAgb25OZXh0Q2hhbWJlcjogKCkgPT4gdm9pZDtcbiAgb25SZXRyeUNoYW1iZXI6ICgpID0+IHZvaWQ7XG4gIG9uUGxheUFnYWluOiAoKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgUHV6emxlT3ZlcmxheSB7XG4gIHByaXZhdGUgYXVkaW86IEdhbWVBdWRpbztcbiAgcHJpdmF0ZSBjYjogUHV6emxlQ2FsbGJhY2tzO1xuXG4gIC8vIERPTSBFbGVtZW50c1xuICBwcml2YXRlIGh1ZEJhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmFyJykhO1xuICBwcml2YXRlIGxhbnRlcm5TZWdzID0gQXJyYXkuZnJvbShkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxFbGVtZW50PignI2xhbnRlcm4tc2VnbWVudHMgLmxhbnRlcm4tc2VnJykpO1xuICBwcml2YXRlIGxhbnRlcm5GcmFjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhbnRlcm4tZnJhY3Rpb24nKSE7XG4gIHByaXZhdGUgaHVkQ2hhbWJlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY2hhbWJlcicpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN0YXR1c0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYmFubmVyJykhO1xuICBwcml2YXRlIGludGVyYWN0UGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdpbnRlcmFjdC1waWxsJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSB0aXRsZUNvbnRyb2xzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWNvbnRyb2xzJykhO1xuICBwcml2YXRlIHN0YXJ0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVzdWx0T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSByZXN1bHRCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtYmFkZ2UnKSE7XG4gIHByaXZhdGUgcmVzdWx0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXRpdGxlJykhO1xuICBwcml2YXRlIHJlc3VsdERlc2MgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LWRlc2MnKSE7XG4gIHByaXZhdGUgcmVzdWx0U3RhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVzdWx0LXN0YXRzJykhO1xuICBwcml2YXRlIHJlc3VsdEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN1bHQtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVzdWx0QWN0aW9uOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICAvLyBTcXVlZXplciBET01cbiAgcHJpdmF0ZSBzcU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3F1ZWV6ZXItb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBzcVRhYmxldCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcXVlZXplci10YWJsZXQnKSE7XG4gIHByaXZhdGUgc3FTdGVwQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3Etc3RlcC1iYWRnZScpITtcbiAgcHJpdmF0ZSBzcVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NxLXRpdGxlJykhO1xuICBwcml2YXRlIHNxQ2xvc2VCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtY2xvc2UtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc3FMZWZ0RXEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtbGVmdC1lcScpITtcbiAgcHJpdmF0ZSBzcUxlZnRDbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtbGVmdC1jbXAnKSE7XG4gIHByaXZhdGUgc3FMZWZ0R2VvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcS1sZWZ0LWdlb20nKSE7XG4gIHByaXZhdGUgc3FSaWdodEVxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NxLXJpZ2h0LWVxJykhO1xuICBwcml2YXRlIHNxUmlnaHRDbXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtcmlnaHQtY21wJykhO1xuICBwcml2YXRlIHNxUmlnaHRHZW9tID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NxLXJpZ2h0LWdlb20nKSE7XG4gIHByaXZhdGUgc3FSdW5lQ29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcS1ydW5lLWNvcmUnKSE7XG4gIHByaXZhdGUgc3FUYXJnZXRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtdGFyZ2V0LXZhbCcpITtcbiAgcHJpdmF0ZSBzcVJlc29uYW5jZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NxLXJlc29uYW5jZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBubFNoZWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25sLXNoZWxsJykhO1xuICBwcml2YXRlIG5sVHJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmwtdHJhY2snKSE7XG4gIHByaXZhdGUgbmxGaWxsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ25sLWZpbGwnKSE7XG4gIHByaXZhdGUgbmxUaWNrcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdubC10aWNrcycpITtcbiAgcHJpdmF0ZSBubExlZnRIYW5kbGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbmwtbGVmdC1oYW5kbGUnKSE7XG4gIHByaXZhdGUgbmxSaWdodEhhbmRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdubC1yaWdodC1oYW5kbGUnKSE7XG4gIHByaXZhdGUgc3FMZWZ0VmFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NxLWxlZnQtdmFsJykhO1xuICBwcml2YXRlIHNxUmlnaHRWYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtcmlnaHQtdmFsJykhO1xuICBwcml2YXRlIHNxTG9ja0J0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcS1sb2NrLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHNxRmVlZGJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3EtZmVlZGJhY2snKSE7XG5cbiAgLy8gVmF1bHQgRE9NXG4gIHByaXZhdGUgdmF1bHRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhdWx0LW92ZXJsYXknKSE7XG4gIHByaXZhdGUgdmF1bHRDbG9zZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YXVsdC1jbG9zZS1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB2YXVsdFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhdWx0LXByb2dyZXNzJykhO1xuICBwcml2YXRlIHZhdWx0UnVuZU51bSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YXVsdC1ydW5lLW51bScpITtcbiAgcHJpdmF0ZSB2YXVsdFJhdGlvbmFsQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhdWx0LXJhdGlvbmFsLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHZhdWx0SXJyYXRpb25hbEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YXVsdC1pcnJhdGlvbmFsLWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHZhdWx0RmVlZGJhY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmF1bHQtZmVlZGJhY2snKSE7XG5cbiAgLy8gQWN0aXZlIFNxdWVlemVyIFN0YXRlXG4gIHByaXZhdGUgYWN0aXZlUm9vdDogUm9vdFB1enpsZVNwZWMgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzcVN0ZXA6IDEgfCAyID0gMTtcbiAgcHJpdmF0ZSByYW5nZU1pbiA9IDA7XG4gIHByaXZhdGUgcmFuZ2VNYXggPSAxMDtcbiAgcHJpdmF0ZSBzdGVwU2l6ZSA9IDE7XG4gIHByaXZhdGUgbGVmdFZhbCA9IDA7XG4gIHByaXZhdGUgcmlnaHRWYWwgPSAxMDtcbiAgcHJpdmF0ZSByb290TWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIGRyYWdnaW5nSGFuZGxlOiAnbGVmdCcgfCAncmlnaHQnIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gQWN0aXZlIFZhdWx0IFN0YXRlXG4gIHByaXZhdGUgYWN0aXZlVmF1bHQ6IFZhdWx0UHV6emxlU3BlYyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHZhdWx0SW5kZXggPSAwO1xuICBwcml2YXRlIHZhdWx0TWlzdGFrZXMgPSAwO1xuICBwcml2YXRlIHZhdWx0TG9ja2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBpc0NvYXJzZVBvaW50ZXIgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihhdWRpbzogR2FtZUF1ZGlvLCBjYjogUHV6emxlQ2FsbGJhY2tzKSB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuY2IgPSBjYjtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLnVwZGF0ZURldmljZUNvcHkoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlQ29weSgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc0NvYXJzZVBvaW50ZXIpIHtcbiAgICAgIHRoaXMudGl0bGVDb250cm9scy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC1jaGlwXCI+RC1QYWQgTW92ZSAmYW1wOyBKdW1wPC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtY2hpcFwiPlRhcCBCdXR0b24gdG8gSW5zcGVjdCBMb2NrPC9zcGFuPlxuICAgICAgICA8c3BhbiBjbGFzcz1cImN0cmwtY2hpcFwiPkRyYWcgQnJhY2tldHMgb24gTnVtYmVyIExpbmU8L3NwYW4+XG4gICAgICBgO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc3RhcnRCdG4uZGlzYWJsZWQpIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5oaWRlVGl0bGUoKTtcbiAgICAgIHRoaXMuY2Iub25TdGFydEdhbWUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMubXV0ZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IG11dGVkID8gJ1NGWCBPRkYnIDogJ1NGWCBPTic7XG4gICAgfSk7XG5cbiAgICB0aGlzLmludGVyYWN0UGlsbC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8uaW5pdEFuZFVubG9jaygpO1xuICAgICAgdGhpcy5jYi5vbkludGVyYWN0Q2xpY2soKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVzdWx0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5pbml0QW5kVW5sb2NrKCk7XG4gICAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy5yZXN1bHRBY3Rpb24/LigpO1xuICAgIH0pO1xuXG4gICAgLy8gU3F1ZWV6ZXIgY29udHJvbHNcbiAgICB0aGlzLnNxQ2xvc2VCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNsb3NlQWxsUHV6emxlcyh0cnVlKSk7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NxLWxlZnQtZGVjJykhLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5udWRnZUJyYWNrZXQoJ2xlZnQnLCAtMSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcS1sZWZ0LWluYycpIS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMubnVkZ2VCcmFja2V0KCdsZWZ0JywgMSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcS1yaWdodC1kZWMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm51ZGdlQnJhY2tldCgncmlnaHQnLCAtMSkpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzcS1yaWdodC1pbmMnKSEuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLm51ZGdlQnJhY2tldCgncmlnaHQnLCAxKSk7XG4gICAgdGhpcy5zcUxvY2tCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN1Ym1pdFNxdWVlemVyKCkpO1xuXG4gICAgLy8gUG9pbnRlciBkcmFnZ2luZyBvbiBjYWxpcGVyIGhhbmRsZXNcbiAgICBjb25zdCBzdGFydERyYWcgPSAod2hpY2g6ICdsZWZ0JyB8ICdyaWdodCcsIGV2OiBQb2ludGVyRXZlbnQpID0+IHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmRyYWdnaW5nSGFuZGxlID0gd2hpY2g7XG4gICAgICAoZXYudGFyZ2V0IGFzIEhUTUxFbGVtZW50KS5zZXRQb2ludGVyQ2FwdHVyZT8uKGV2LnBvaW50ZXJJZCk7XG4gICAgfTtcbiAgICB0aGlzLm5sTGVmdEhhbmRsZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIChlKSA9PiBzdGFydERyYWcoJ2xlZnQnLCBlKSk7XG4gICAgdGhpcy5ubFJpZ2h0SGFuZGxlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHN0YXJ0RHJhZygncmlnaHQnLCBlKSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcm1vdmUnLCAoZSkgPT4ge1xuICAgICAgaWYgKCF0aGlzLmRyYWdnaW5nSGFuZGxlIHx8ICF0aGlzLmFjdGl2ZVJvb3QpIHJldHVybjtcbiAgICAgIHRoaXMudXBkYXRlSGFuZGxlRnJvbVBvaW50ZXIoZS5jbGllbnRYKTtcbiAgICB9KTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgdGhpcy5kcmFnZ2luZ0hhbmRsZSA9IG51bGw7XG4gICAgfSk7XG5cbiAgICAvLyBWYXVsdCBjb250cm9sc1xuICAgIHRoaXMudmF1bHRDbG9zZUJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2xvc2VBbGxQdXp6bGVzKHRydWUpKTtcbiAgICB0aGlzLnZhdWx0UmF0aW9uYWxCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN1Ym1pdFZhdWx0Q2hvaWNlKHRydWUpKTtcbiAgICB0aGlzLnZhdWx0SXJyYXRpb25hbEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3VibWl0VmF1bHRDaG9pY2UoZmFsc2UpKTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0cyB3aGlsZSBwdXp6bGVzIGFyZSBvcGVuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKHRoaXMuYWN0aXZlUm9vdCkge1xuICAgICAgICBpZiAoZS5jb2RlID09PSAnRXNjYXBlJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLmNsb3NlQWxsUHV6emxlcyh0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlBJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm51ZGdlQnJhY2tldCgnbGVmdCcsIC0xKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdLZXlEJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLm51ZGdlQnJhY2tldCgnbGVmdCcsIDEpO1xuICAgICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5udWRnZUJyYWNrZXQoJ3JpZ2h0JywgLTEpO1xuICAgICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMubnVkZ2VCcmFja2V0KCdyaWdodCcsIDEpO1xuICAgICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0VudGVyJyB8fCBlLmNvZGUgPT09ICdTcGFjZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zdWJtaXRTcXVlZXplcigpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuYWN0aXZlVmF1bHQpIHtcbiAgICAgICAgaWYgKGUuY29kZSA9PT0gJ0VzY2FwZScpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5jbG9zZUFsbFB1enpsZXModHJ1ZSk7XG4gICAgICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnS2V5QScgfHwgZS5jb2RlID09PSAnQXJyb3dMZWZ0Jykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN1Ym1pdFZhdWx0Q2hvaWNlKHRydWUpO1xuICAgICAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0tleUQnIHx8IGUuY29kZSA9PT0gJ0Fycm93UmlnaHQnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3VibWl0VmF1bHRDaG9pY2UoZmFsc2UpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygndmlzaWJsZScpICYmICF0aGlzLnN0YXJ0QnRuLmRpc2FibGVkKSB7XG4gICAgICAgIGlmIChlLmNvZGUgPT09ICdFbnRlcicgfHwgZS5jb2RlID09PSAnU3BhY2UnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRCdG4uY2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgc2V0UmVhZHkoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuc3RhcnRCdG4udGV4dENvbnRlbnQgPSAnRW50ZXIgdGhlIExhYnlyaW50aCc7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgfVxuXG4gIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5odWRCYXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy5jbG9zZUFsbFB1enpsZXMoZmFsc2UpO1xuICB9XG5cbiAgaGlkZVRpdGxlKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmh1ZEJhci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG4gIH1cblxuICB1cGRhdGVIdWQobGl2ZXM6IG51bWJlciwgbWF4TGl2ZXM6IG51bWJlciwgY2hhbWJlck5hbWU6IHN0cmluZywgc2NvcmU6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGFudGVyblNlZ3MuZm9yRWFjaCgoc2VnLCBpKSA9PiB7XG4gICAgICBzZWcuY2xhc3NMaXN0LnRvZ2dsZSgnbGl0JywgaSA8IGxpdmVzKTtcbiAgICB9KTtcbiAgICB0aGlzLmxhbnRlcm5GcmFjLnRleHRDb250ZW50ID0gYCR7bGl2ZXN9LyR7bWF4TGl2ZXN9YDtcbiAgICB0aGlzLmh1ZENoYW1iZXIudGV4dENvbnRlbnQgPSBjaGFtYmVyTmFtZTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gYFNjb3JlICR7c2NvcmV9YDtcbiAgfVxuXG4gIHNldEdvbGVtQWxlcnQoYWxlcnRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3RhdHVzQmFubmVyLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCBhbGVydGVkKTtcbiAgfVxuXG4gIHNldEludGVyYWN0UHJvbXB0KHRleHQ6IHN0cmluZyB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXRleHQgfHwgdGhpcy5hY3RpdmVSb290IHx8IHRoaXMuYWN0aXZlVmF1bHQpIHtcbiAgICAgIHRoaXMuaW50ZXJhY3RQaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5pbnRlcmFjdFBpbGwudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuaW50ZXJhY3RQaWxsLmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIGlzUHV6emxlT3BlbigpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hY3RpdmVSb290ICE9PSBudWxsIHx8IHRoaXMuYWN0aXZlVmF1bHQgIT09IG51bGw7XG4gIH1cblxuICBnZXRBY3RpdmVQdXp6bGVUeXBlKCk6ICdub25lJyB8ICdyb290JyB8ICd2YXVsdCcge1xuICAgIGlmICh0aGlzLmFjdGl2ZVJvb3QpIHJldHVybiAncm9vdCc7XG4gICAgaWYgKHRoaXMuYWN0aXZlVmF1bHQpIHJldHVybiAndmF1bHQnO1xuICAgIHJldHVybiAnbm9uZSc7XG4gIH1cblxuICBjbG9zZUFsbFB1enpsZXMobm90aWZ5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVSb290ID0gbnVsbDtcbiAgICB0aGlzLmFjdGl2ZVZhdWx0ID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnaW5nSGFuZGxlID0gbnVsbDtcbiAgICB0aGlzLnNxT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy52YXVsdE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIGlmIChub3RpZnkpIHRoaXMuY2Iub25DbG9zZVB1enpsZSgpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBORVNURUQtSU5URVJWQUwgU1FVRUVaRVJcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBvcGVuUm9vdFB1enpsZShzcGVjOiBSb290UHV6emxlU3BlYyk6IHZvaWQge1xuICAgIHRoaXMuYWN0aXZlUm9vdCA9IHNwZWM7XG4gICAgdGhpcy5zcVN0ZXAgPSAxO1xuICAgIHRoaXMucm9vdE1pc3Rha2VzID0gMDtcbiAgICB0aGlzLnJhbmdlTWluID0gc3BlYy5taW5JbnQ7XG4gICAgdGhpcy5yYW5nZU1heCA9IHNwZWMubWF4SW50O1xuICAgIHRoaXMuc3RlcFNpemUgPSAxO1xuICAgIHRoaXMubGVmdFZhbCA9IHNwZWMubWluSW50O1xuICAgIHRoaXMucmlnaHRWYWwgPSBzcGVjLm1heEludDtcblxuICAgIHRoaXMuc3FUYXJnZXRWYWwudGV4dENvbnRlbnQgPSBzcGVjLmxhYmVsO1xuICAgIHRoaXMuc3FTdGVwQmFkZ2UudGV4dENvbnRlbnQgPSAnU1RFUCAxIE9GIDIgXHUyMDIyIENPTlNFQ1VUSVZFIElOVEVHRVJTJztcbiAgICB0aGlzLnNxVGl0bGUudGV4dENvbnRlbnQgPVxuICAgICAgc3BlYy5raW5kID09PSAnc3F1YXJlJ1xuICAgICAgICA/IGBQaW5jaCAke3NwZWMubGFiZWx9IHdpdGggU3F1YXJlLUFyZWEgQnJhY2tldHNgXG4gICAgICAgIDogYFBpbmNoICR7c3BlYy5sYWJlbH0gd2l0aCBDdWJlLVZvbHVtZSBCcmFja2V0c2A7XG4gICAgdGhpcy5zcUxvY2tCdG4udGV4dENvbnRlbnQgPSAnTG9jayBJbnRlZ2Vycyc7XG4gICAgdGhpcy5zZXRTcXVlZXplckZlZWRiYWNrKFxuICAgICAgdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgPyBgRHJhZyBMICYgUiBoYW5kbGVzIChvciB0YXAgdGlja3MpIHRvIHRyYXAgJHtzcGVjLmxhYmVsfSBiZXR3ZWVuIGNvbnNlY3V0aXZlIGludGVnZXJzLmBcbiAgICAgICAgOiBgVXNlIEEvRCAoTGVmdCkgJiBcdTIxOTAvXHUyMTkyIChSaWdodCkgb3IgZHJhZyBoYW5kbGVzIHRvIHRyYXAgJHtzcGVjLmxhYmVsfSBiZXR3ZWVuIGNvbnNlY3V0aXZlIGludGVnZXJzLmAsXG4gICAgICAnJyxcbiAgICApO1xuXG4gICAgdGhpcy5pbnRlcmFjdFBpbGwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMuc3FPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgICB0aGlzLmJ1aWxkVGlja3MoKTtcbiAgICB0aGlzLnJlbmRlclNxdWVlemVyKCk7XG4gIH1cblxuICBwcml2YXRlIHpvb21Ub1RlbnRocygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUm9vdCkgcmV0dXJuO1xuICAgIHRoaXMuc3FTdGVwID0gMjtcbiAgICB0aGlzLnJhbmdlTWluID0gdGhpcy5hY3RpdmVSb290LmludExvdztcbiAgICB0aGlzLnJhbmdlTWF4ID0gdGhpcy5hY3RpdmVSb290LmludEhpZ2g7XG4gICAgdGhpcy5zdGVwU2l6ZSA9IDAuMTtcbiAgICB0aGlzLmxlZnRWYWwgPSB0aGlzLnJhbmdlTWluO1xuICAgIHRoaXMucmlnaHRWYWwgPSB0aGlzLnJhbmdlTWF4O1xuXG4gICAgdGhpcy5zcVN0ZXBCYWRnZS50ZXh0Q29udGVudCA9ICdTVEVQIDIgT0YgMiBcdTIwMjIgWk9PTUVEIFRFTlRIUyBJTlRFUlZBTCc7XG4gICAgdGhpcy5zcVRpdGxlLnRleHRDb250ZW50ID0gYFpvb20gSW46IFRyYXAgJHt0aGlzLmFjdGl2ZVJvb3QubGFiZWx9IEJldHdlZW4gQ29uc2VjdXRpdmUgVGVudGhzYDtcbiAgICB0aGlzLnNxTG9ja0J0bi50ZXh0Q29udGVudCA9ICdVbmxvY2sgUm9vdCBEb29yJztcbiAgICB0aGlzLnNldFNxdWVlemVyRmVlZGJhY2soXG4gICAgICBgSW50ZWdlcnMgbG9ja2VkISBOb3cgc3F1ZWV6ZSBiZXR3ZWVuIGNvbnNlY3V0aXZlIHRlbnRocyAoZS5nLiAke3RoaXMucmFuZ2VNaW4udG9GaXhlZCgxKX0gYW5kICR7KHRoaXMucmFuZ2VNaW4gKyAwLjEpLnRvRml4ZWQoMSl9KS5gLFxuICAgICAgJ3N1Y2Nlc3MnLFxuICAgICk7XG5cbiAgICB0aGlzLm5sU2hlbGwuY2xhc3NMaXN0LnJlbW92ZSgnem9vbS1mbGFzaCcpO1xuICAgIHZvaWQgdGhpcy5ubFNoZWxsLm9mZnNldFdpZHRoO1xuICAgIHRoaXMubmxTaGVsbC5jbGFzc0xpc3QuYWRkKCd6b29tLWZsYXNoJyk7XG5cbiAgICB0aGlzLmJ1aWxkVGlja3MoKTtcbiAgICB0aGlzLnJlbmRlclNxdWVlemVyKCk7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVGlja3MoKTogdm9pZCB7XG4gICAgdGhpcy5ubFRpY2tzLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGNvdW50ID0gTWF0aC5yb3VuZCgodGhpcy5yYW5nZU1heCAtIHRoaXMucmFuZ2VNaW4pIC8gdGhpcy5zdGVwU2l6ZSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdmFsID0gTWF0aC5yb3VuZCgodGhpcy5yYW5nZU1pbiArIGkgKiB0aGlzLnN0ZXBTaXplKSAqIDEwKSAvIDEwO1xuICAgICAgY29uc3QgcGN0ID0gKGkgLyBjb3VudCkgKiAxMDA7XG4gICAgICBjb25zdCB0aWNrID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgICB0aWNrLmNsYXNzTmFtZSA9ICdubC10aWNrJztcbiAgICAgIHRpY2suc3R5bGUubGVmdCA9IGAke3BjdH0lYDtcbiAgICAgIHRpY2suaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwibmwtdGljay1tYXJrXCI+PC9kaXY+XG4gICAgICAgIDxzcGFuIGNsYXNzPVwibmwtdGljay1sYWJlbFwiPiR7dGhpcy5zcVN0ZXAgPT09IDIgPyB2YWwudG9GaXhlZCgxKSA6IFN0cmluZyhNYXRoLnJvdW5kKHZhbCkpfTwvc3Bhbj5cbiAgICAgIGA7XG4gICAgICB0aWNrLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBkaXN0TCA9IE1hdGguYWJzKHZhbCAtIHRoaXMubGVmdFZhbCk7XG4gICAgICAgIGNvbnN0IGRpc3RSID0gTWF0aC5hYnModmFsIC0gdGhpcy5yaWdodFZhbCk7XG4gICAgICAgIGlmIChkaXN0TCA8PSBkaXN0Uikge1xuICAgICAgICAgIHRoaXMuc2V0QnJhY2tldCgnbGVmdCcsIHZhbCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zZXRCcmFja2V0KCdyaWdodCcsIHZhbCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5ubFRpY2tzLmFwcGVuZENoaWxkKHRpY2spO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSGFuZGxlRnJvbVBvaW50ZXIoY2xpZW50WDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmVjdCA9IHRoaXMubmxUcmFjay5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCB0ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgKGNsaWVudFggLSByZWN0LmxlZnQpIC8gTWF0aC5tYXgoMSwgcmVjdC53aWR0aCkpKTtcbiAgICBjb25zdCByYXcgPSB0aGlzLnJhbmdlTWluICsgdCAqICh0aGlzLnJhbmdlTWF4IC0gdGhpcy5yYW5nZU1pbik7XG4gICAgY29uc3Qgc25hcHBlZCA9XG4gICAgICBNYXRoLnJvdW5kKChNYXRoLnJvdW5kKChyYXcgLSB0aGlzLnJhbmdlTWluKSAvIHRoaXMuc3RlcFNpemUpICogdGhpcy5zdGVwU2l6ZSArIHRoaXMucmFuZ2VNaW4pICogMTApIC8gMTA7XG4gICAgaWYgKHRoaXMuZHJhZ2dpbmdIYW5kbGUpIHtcbiAgICAgIHRoaXMuc2V0QnJhY2tldCh0aGlzLmRyYWdnaW5nSGFuZGxlLCBzbmFwcGVkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG51ZGdlQnJhY2tldCh3aGljaDogJ2xlZnQnIHwgJ3JpZ2h0JywgZGlyOiAtMSB8IDEpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUm9vdCkgcmV0dXJuO1xuICAgIGNvbnN0IGN1cnJlbnQgPSB3aGljaCA9PT0gJ2xlZnQnID8gdGhpcy5sZWZ0VmFsIDogdGhpcy5yaWdodFZhbDtcbiAgICBjb25zdCBuZXh0ID0gTWF0aC5yb3VuZCgoY3VycmVudCArIGRpciAqIHRoaXMuc3RlcFNpemUpICogMTApIC8gMTA7XG4gICAgdGhpcy5zZXRCcmFja2V0KHdoaWNoLCBuZXh0KTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0QnJhY2tldCh3aGljaDogJ2xlZnQnIHwgJ3JpZ2h0JywgdmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUm9vdCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCh0aGlzLnJhbmdlTWluLCBNYXRoLm1pbih0aGlzLnJhbmdlTWF4LCB2YWwpKTtcbiAgICBpZiAod2hpY2ggPT09ICdsZWZ0Jykge1xuICAgICAgY29uc3QgbWF4TCA9IE1hdGgucm91bmQoKHRoaXMucmlnaHRWYWwgLSB0aGlzLnN0ZXBTaXplKSAqIDEwKSAvIDEwO1xuICAgICAgY29uc3QgbmV4dEwgPSBNYXRoLm1pbihjbGFtcGVkLCBtYXhMKTtcbiAgICAgIGlmIChuZXh0TCA9PT0gdGhpcy5sZWZ0VmFsKSByZXR1cm47XG4gICAgICB0aGlzLmxlZnRWYWwgPSBuZXh0TDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbWluUiA9IE1hdGgucm91bmQoKHRoaXMubGVmdFZhbCArIHRoaXMuc3RlcFNpemUpICogMTApIC8gMTA7XG4gICAgICBjb25zdCBuZXh0UiA9IE1hdGgubWF4KGNsYW1wZWQsIG1pblIpO1xuICAgICAgaWYgKG5leHRSID09PSB0aGlzLnJpZ2h0VmFsKSByZXR1cm47XG4gICAgICB0aGlzLnJpZ2h0VmFsID0gbmV4dFI7XG4gICAgfVxuICAgIHRoaXMuYXVkaW8ucGxheSgnc2xpZGUnLCAwLjk1ICsgTWF0aC5yYW5kb20oKSAqIDAuMTIsIDAuNTUpO1xuICAgIHRoaXMucmVuZGVyU3F1ZWV6ZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU3F1ZWV6ZXIoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmFjdGl2ZVJvb3QpIHJldHVybjtcbiAgICBjb25zdCBzcGVjID0gdGhpcy5hY3RpdmVSb290O1xuICAgIGNvbnN0IGlzVGVudGhzID0gdGhpcy5zcVN0ZXAgPT09IDI7XG4gICAgY29uc3Qgc3BhbiA9IHRoaXMucmFuZ2VNYXggLSB0aGlzLnJhbmdlTWluO1xuICAgIGNvbnN0IGxlZnRQY3QgPSAoKHRoaXMubGVmdFZhbCAtIHRoaXMucmFuZ2VNaW4pIC8gc3BhbikgKiAxMDA7XG4gICAgY29uc3QgcmlnaHRQY3QgPSAoKHRoaXMucmlnaHRWYWwgLSB0aGlzLnJhbmdlTWluKSAvIHNwYW4pICogMTAwO1xuXG4gICAgdGhpcy5ubExlZnRIYW5kbGUuc3R5bGUubGVmdCA9IGAke2xlZnRQY3R9JWA7XG4gICAgdGhpcy5ubFJpZ2h0SGFuZGxlLnN0eWxlLmxlZnQgPSBgJHtyaWdodFBjdH0lYDtcbiAgICB0aGlzLm5sRmlsbC5zdHlsZS5sZWZ0ID0gYCR7bGVmdFBjdH0lYDtcbiAgICB0aGlzLm5sRmlsbC5zdHlsZS53aWR0aCA9IGAke01hdGgubWF4KDEsIHJpZ2h0UGN0IC0gbGVmdFBjdCl9JWA7XG5cbiAgICB0aGlzLnNxTGVmdFZhbC50ZXh0Q29udGVudCA9IGBMOiAke2lzVGVudGhzID8gdGhpcy5sZWZ0VmFsLnRvRml4ZWQoMSkgOiBNYXRoLnJvdW5kKHRoaXMubGVmdFZhbCl9YDtcbiAgICB0aGlzLnNxUmlnaHRWYWwudGV4dENvbnRlbnQgPSBgUjogJHtpc1RlbnRocyA/IHRoaXMucmlnaHRWYWwudG9GaXhlZCgxKSA6IE1hdGgucm91bmQodGhpcy5yaWdodFZhbCl9YDtcblxuICAgIC8vIFBvd2VyIGVxdWF0aW9ucyAmIGNvbXBhcmlzb24gaGludHNcbiAgICBjb25zdCBsZWZ0UG93ID0gZXZhbFBvd2VyKHRoaXMubGVmdFZhbCwgc3BlYy5raW5kKTtcbiAgICBjb25zdCByaWdodFBvdyA9IGV2YWxQb3dlcih0aGlzLnJpZ2h0VmFsLCBzcGVjLmtpbmQpO1xuICAgIHRoaXMuc3FMZWZ0RXEudGV4dENvbnRlbnQgPSBmb3JtYXRQb3dlckVxKHRoaXMubGVmdFZhbCwgc3BlYy5raW5kLCBpc1RlbnRocyk7XG4gICAgdGhpcy5zcVJpZ2h0RXEudGV4dENvbnRlbnQgPSBmb3JtYXRQb3dlckVxKHRoaXMucmlnaHRWYWwsIHNwZWMua2luZCwgaXNUZW50aHMpO1xuXG4gICAgY29uc3QgbGVmdE9rID0gbGVmdFBvdyA8IHNwZWMucmFkaWNhbmQ7XG4gICAgY29uc3QgcmlnaHRPayA9IHJpZ2h0UG93ID4gc3BlYy5yYWRpY2FuZDtcbiAgICB0aGlzLnNxTGVmdENtcC50ZXh0Q29udGVudCA9IGxlZnRPa1xuICAgICAgPyBgJHtpc1RlbnRocyA/IGxlZnRQb3cudG9GaXhlZCgyKSA6IE1hdGgucm91bmQobGVmdFBvdyl9IDwgJHtzcGVjLnJhZGljYW5kfWBcbiAgICAgIDogYCR7aXNUZW50aHMgPyBsZWZ0UG93LnRvRml4ZWQoMikgOiBNYXRoLnJvdW5kKGxlZnRQb3cpfSA+ICR7c3BlYy5yYWRpY2FuZH0gKHRvbyBoaWdoISlgO1xuICAgIHRoaXMuc3FMZWZ0Q21wLmNsYXNzTGlzdC50b2dnbGUoJ2JhZCcsICFsZWZ0T2spO1xuXG4gICAgdGhpcy5zcVJpZ2h0Q21wLnRleHRDb250ZW50ID0gcmlnaHRPa1xuICAgICAgPyBgJHtzcGVjLnJhZGljYW5kfSA8ICR7aXNUZW50aHMgPyByaWdodFBvdy50b0ZpeGVkKDIpIDogTWF0aC5yb3VuZChyaWdodFBvdyl9YFxuICAgICAgOiBgJHtpc1RlbnRocyA/IHJpZ2h0UG93LnRvRml4ZWQoMikgOiBNYXRoLnJvdW5kKHJpZ2h0UG93KX0gPCAke3NwZWMucmFkaWNhbmR9ICh0b28gbG93ISlgO1xuICAgIHRoaXMuc3FSaWdodENtcC5jbGFzc0xpc3QudG9nZ2xlKCdiYWQnLCAhcmlnaHRPayk7XG5cbiAgICAvLyBWaXN1YWwgc3F1YXJlL2N1YmUgZ2VvbWV0cnkgc2NhbGluZ1xuICAgIGNvbnN0IGxTaXplID0gTWF0aC5yb3VuZCgxNCArICgodGhpcy5sZWZ0VmFsIC0gdGhpcy5yYW5nZU1pbikgLyBzcGFuKSAqIDI0KTtcbiAgICBjb25zdCByU2l6ZSA9IE1hdGgucm91bmQoMTQgKyAoKHRoaXMucmlnaHRWYWwgLSB0aGlzLnJhbmdlTWluKSAvIHNwYW4pICogMjQpO1xuICAgIHRoaXMuc3FMZWZ0R2VvbS5zdHlsZS53aWR0aCA9IGAke2xTaXplfXB4YDtcbiAgICB0aGlzLnNxTGVmdEdlb20uc3R5bGUuaGVpZ2h0ID0gYCR7bFNpemV9cHhgO1xuICAgIHRoaXMuc3FSaWdodEdlb20uc3R5bGUud2lkdGggPSBgJHtyU2l6ZX1weGA7XG4gICAgdGhpcy5zcVJpZ2h0R2VvbS5zdHlsZS5oZWlnaHQgPSBgJHtyU2l6ZX1weGA7XG5cbiAgICAvLyBMdW1pbm91cyBFbWVyYWxkIFJvb3QgUnVuZSBSZXNvbmFuY2U6IHB1bHNlcyBmYXN0ZXIgJiBicmlnaHRlciBhcyBicmFja2V0IG5hcnJvd3MgYXJvdW5kIHRydWUgdmFsdWUhXG4gICAgY29uc3QgdHJhcHBlZCA9IHRoaXMubGVmdFZhbCA8IHNwZWMudHJ1ZVZhbHVlICYmIHNwZWMudHJ1ZVZhbHVlIDwgdGhpcy5yaWdodFZhbDtcbiAgICBjb25zdCB3aWR0aFN0ZXBzID0gTWF0aC5yb3VuZCgodGhpcy5yaWdodFZhbCAtIHRoaXMubGVmdFZhbCkgLyB0aGlzLnN0ZXBTaXplKTtcbiAgICBjb25zdCBtYXhTdGVwcyA9IE1hdGgucm91bmQoc3BhbiAvIHRoaXMuc3RlcFNpemUpO1xuICAgIGNvbnN0IHRpZ2h0bmVzcyA9IHRyYXBwZWQgPyAxIC0gKHdpZHRoU3RlcHMgLSAxKSAvIE1hdGgubWF4KDEsIG1heFN0ZXBzIC0gMSkgOiAwO1xuXG4gICAgaWYgKCF0cmFwcGVkKSB7XG4gICAgICB0aGlzLnNxUnVuZUNvcmUuc3R5bGUuc2V0UHJvcGVydHkoJy0tcnVuZS1wZXJpb2QnLCAnMi42cycpO1xuICAgICAgdGhpcy5zcVJ1bmVDb3JlLnN0eWxlLnNldFByb3BlcnR5KCctLXJ1bmUtZ2xvdycsICc4cHgnKTtcbiAgICAgIHRoaXMuc3FSdW5lQ29yZS5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1ydW5lLWFscGhhJywgJzAuMjUnKTtcbiAgICAgIHRoaXMuc3FSZXNvbmFuY2VMYWJlbC50ZXh0Q29udGVudCA9ICdSVU5FIERJTTogT1VUU0lERSc7XG4gICAgICB0aGlzLnNxUmVzb25hbmNlTGFiZWwuc3R5bGUuY29sb3IgPSAnI2Y3YzU1Mic7XG4gICAgfSBlbHNlIGlmICh3aWR0aFN0ZXBzID09PSAxKSB7XG4gICAgICB0aGlzLnNxUnVuZUNvcmUuc3R5bGUuc2V0UHJvcGVydHkoJy0tcnVuZS1wZXJpb2QnLCAnMC40NXMnKTtcbiAgICAgIHRoaXMuc3FSdW5lQ29yZS5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1ydW5lLWdsb3cnLCAnMzRweCcpO1xuICAgICAgdGhpcy5zcVJ1bmVDb3JlLnN0eWxlLnNldFByb3BlcnR5KCctLXJ1bmUtYWxwaGEnLCAnMC45NScpO1xuICAgICAgdGhpcy5zcVJlc29uYW5jZUxhYmVsLnRleHRDb250ZW50ID0gJ1JFU09OQU5DRTogTE9DS0VEISc7XG4gICAgICB0aGlzLnNxUmVzb25hbmNlTGFiZWwuc3R5bGUuY29sb3IgPSAnIzM0ZjVhOCc7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3B1bHNlJywgMS4yNSwgMC4zNSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHBlcmlvZCA9ICgxLjkgLSB0aWdodG5lc3MgKiAxLjIpLnRvRml4ZWQoMik7XG4gICAgICBjb25zdCBnbG93ID0gTWF0aC5yb3VuZCgxNCArIHRpZ2h0bmVzcyAqIDE4KTtcbiAgICAgIHRoaXMuc3FSdW5lQ29yZS5zdHlsZS5zZXRQcm9wZXJ0eSgnLS1ydW5lLXBlcmlvZCcsIGAke3BlcmlvZH1zYCk7XG4gICAgICB0aGlzLnNxUnVuZUNvcmUuc3R5bGUuc2V0UHJvcGVydHkoJy0tcnVuZS1nbG93JywgYCR7Z2xvd31weGApO1xuICAgICAgdGhpcy5zcVJ1bmVDb3JlLnN0eWxlLnNldFByb3BlcnR5KCctLXJ1bmUtYWxwaGEnLCAoMC40NSArIHRpZ2h0bmVzcyAqIDAuNCkudG9GaXhlZCgyKSk7XG4gICAgICB0aGlzLnNxUmVzb25hbmNlTGFiZWwudGV4dENvbnRlbnQgPSB0aWdodG5lc3MgPiAwLjYgPyAnUkVTT05BTkNFOiBTVFJPTkcnIDogJ1JFU09OQU5DRTogV0FSTSc7XG4gICAgICB0aGlzLnNxUmVzb25hbmNlTGFiZWwuc3R5bGUuY29sb3IgPSAnIzdhZmZjOSc7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdWJtaXRTcXVlZXplcigpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlUm9vdCkgcmV0dXJuO1xuICAgIGNvbnN0IHNwZWMgPSB0aGlzLmFjdGl2ZVJvb3Q7XG4gICAgY29uc3Qgd2lkdGhTdGVwcyA9IE1hdGgucm91bmQoKHRoaXMucmlnaHRWYWwgLSB0aGlzLmxlZnRWYWwpIC8gdGhpcy5zdGVwU2l6ZSk7XG5cbiAgICBpZiAodGhpcy5zcVN0ZXAgPT09IDEpIHtcbiAgICAgIGNvbnN0IGlzQ29ycmVjdCA9XG4gICAgICAgIE1hdGgucm91bmQodGhpcy5sZWZ0VmFsKSA9PT0gc3BlYy5pbnRMb3cgJiYgTWF0aC5yb3VuZCh0aGlzLnJpZ2h0VmFsKSA9PT0gc3BlYy5pbnRIaWdoO1xuICAgICAgaWYgKGlzQ29ycmVjdCkge1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2xvY2tJbnQnLCAxLjAsIDAuODUpO1xuICAgICAgICB0aGlzLnpvb21Ub1RlbnRocygpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICB0aGlzLnJvb3RNaXN0YWtlcysrO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd3cm9uZycsIDEuMCwgMC44KTtcbiAgICAgIHRoaXMuc2hha2VUYWJsZXQodGhpcy5zcVRhYmxldCk7XG4gICAgICBpZiAod2lkdGhTdGVwcyAhPT0gMSkge1xuICAgICAgICB0aGlzLnNldFNxdWVlemVyRmVlZGJhY2soXG4gICAgICAgICAgYEJyYWNrZXRzIG11c3QgYmUgY29uc2VjdXRpdmUgaW50ZWdlcnMgKDEgYXBhcnQpLCBzdWNoIGFzICR7c3BlYy5pbnRMb3d9IGFuZCAke3NwZWMuaW50SGlnaH0hYCxcbiAgICAgICAgICAnZXJyb3InLFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zZXRTcXVlZXplckZlZWRiYWNrKFxuICAgICAgICAgIGAke3NwZWMubGFiZWx9IGlzIG5vdCBiZXR3ZWVuICR7TWF0aC5yb3VuZCh0aGlzLmxlZnRWYWwpfSBhbmQgJHtNYXRoLnJvdW5kKHRoaXMucmlnaHRWYWwpfS4gQ2hlY2sgdGhlICR7c3BlYy5raW5kfSB2YWx1ZXMhYCxcbiAgICAgICAgICAnZXJyb3InLFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMucm9vdE1pc3Rha2VzID49IDIpIHtcbiAgICAgICAgdGhpcy5jYi5vbk1pc3Rha2VBbGVydEdvbGVtKCdXcm9uZyBicmFja2V0IGF3YWtlbmVkIGEgc3RvbmUgZ29sZW0hJywgdHJ1ZSk7XG4gICAgICAgIHRoaXMuY2xvc2VBbGxQdXp6bGVzKGZhbHNlKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTdGVwIDI6IENvbnNlY3V0aXZlIFRlbnRoc1xuICAgIGNvbnN0IGxPayA9IE1hdGguYWJzKHRoaXMubGVmdFZhbCAtIHNwZWMudGVudGhMb3cpIDwgMC4wMTtcbiAgICBjb25zdCByT2sgPSBNYXRoLmFicyh0aGlzLnJpZ2h0VmFsIC0gc3BlYy50ZW50aEhpZ2gpIDwgMC4wMTtcbiAgICBpZiAobE9rICYmIHJPaykge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1bmxvY2snLCAxLjAsIDAuOSk7XG4gICAgICBjb25zdCBpZCA9IHNwZWMuaWQ7XG4gICAgICBjb25zdCBib251cyA9IE1hdGgubWF4KDUwLCAyMDAgLSB0aGlzLnJvb3RNaXN0YWtlcyAqIDUwKTtcbiAgICAgIHRoaXMuY2xvc2VBbGxQdXp6bGVzKGZhbHNlKTtcbiAgICAgIHRoaXMuY2Iub25Sb290U29sdmVkKGlkLCBib251cyk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gV3JvbmcgdGVudGhzIHZhbHVlIGFsZXJ0cyB0aGUgcm92aW5nIHN0b25lIGdvbGVtIVxuICAgIHRoaXMucm9vdE1pc3Rha2VzKys7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd3cm9uZycsIDAuOTUsIDAuODUpO1xuICAgIHRoaXMuc2hha2VUYWJsZXQodGhpcy5zcVRhYmxldCk7XG4gICAgaWYgKHdpZHRoU3RlcHMgIT09IDEpIHtcbiAgICAgIHRoaXMuc2V0U3F1ZWV6ZXJGZWVkYmFjayhcbiAgICAgICAgJ05hcnJvdyB0aGUgYnJhY2tldHMgdG8gY29uc2VjdXRpdmUgdGVudGhzICgwLjEgYXBhcnQpIGJlZm9yZSBsb2NraW5nISBTdG9uZSBnb2xlbSBhd2FrZW5lZCEnLFxuICAgICAgICAnZXJyb3InLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zZXRTcXVlZXplckZlZWRiYWNrKFxuICAgICAgICBgV3JvbmcgdGVudGhzIGludGVydmFsISBTdG9uZSBnb2xlbSBhd2FrZW5lZCBcdTIwMTQgZXZhZGUgaXQgYmVmb3JlIHJldHJ5aW5nIWAsXG4gICAgICAgICdlcnJvcicsXG4gICAgICApO1xuICAgIH1cbiAgICB0aGlzLmNiLm9uTWlzdGFrZUFsZXJ0R29sZW0oJ1dyb25nIHRlbnRocyBicmFja2V0IGFsZXJ0ZWQgYSBzdG9uZSBnb2xlbSEnLCB0cnVlKTtcbiAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmICh0aGlzLmFjdGl2ZVJvb3QpIHtcbiAgICAgICAgdGhpcy5jbG9zZUFsbFB1enpsZXMoZmFsc2UpO1xuICAgICAgfVxuICAgIH0sIDY1MCk7XG4gIH1cblxuICBwcml2YXRlIHNldFNxdWVlemVyRmVlZGJhY2sobXNnOiBzdHJpbmcsIGNsczogJycgfCAnZXJyb3InIHwgJ3N1Y2Nlc3MnKTogdm9pZCB7XG4gICAgdGhpcy5zcUZlZWRiYWNrLnRleHRDb250ZW50ID0gbXNnO1xuICAgIHRoaXMuc3FGZWVkYmFjay5jbGFzc05hbWUgPSBgc3F1ZWV6ZXItZmVlZGJhY2sgJHtjbHN9YC50cmltKCk7XG4gIH1cblxuICBwcml2YXRlIHNoYWtlVGFibGV0KGVsOiBIVE1MRWxlbWVudCk6IHZvaWQge1xuICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ3NoYWtlJyk7XG4gICAgdm9pZCBlbC5vZmZzZXRXaWR0aDtcbiAgICBlbC5jbGFzc0xpc3QuYWRkKCdzaGFrZScpO1xuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBSQVRJT05BTCB2cyBJUlJBVElPTkFMIFZBVUxUIEdBVEVcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICBvcGVuVmF1bHRQdXp6bGUoc3BlYzogVmF1bHRQdXp6bGVTcGVjKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVWYXVsdCA9IHNwZWM7XG4gICAgdGhpcy52YXVsdEluZGV4ID0gMDtcbiAgICB0aGlzLnZhdWx0TWlzdGFrZXMgPSAwO1xuICAgIHRoaXMudmF1bHRMb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLmludGVyYWN0UGlsbC5jbGFzc0xpc3QucmVtb3ZlKCd2aXNpYmxlJyk7XG4gICAgdGhpcy52YXVsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIHRoaXMucmVuZGVyVmF1bHRJdGVtKCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclZhdWx0SXRlbSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYWN0aXZlVmF1bHQpIHJldHVybjtcbiAgICBjb25zdCBpdGVtID0gdGhpcy5hY3RpdmVWYXVsdC5pdGVtc1t0aGlzLnZhdWx0SW5kZXhdO1xuICAgIHRoaXMudmF1bHRQcm9ncmVzcy50ZXh0Q29udGVudCA9IGBSdW5lICR7dGhpcy52YXVsdEluZGV4ICsgMX0gb2YgJHt0aGlzLmFjdGl2ZVZhdWx0Lml0ZW1zLmxlbmd0aH1gO1xuICAgIHRoaXMudmF1bHRSdW5lTnVtLnRleHRDb250ZW50ID0gaXRlbS5sYWJlbDtcbiAgICB0aGlzLnZhdWx0RmVlZGJhY2sudGV4dENvbnRlbnQgPSAnU29ydCBpbnRvIHRoZSBSYXRpb25hbCBvciBJcnJhdGlvbmFsIFZhdWx0IEdhdGUuJztcbiAgICB0aGlzLnZhdWx0RmVlZGJhY2suY2xhc3NOYW1lID0gJ3NxdWVlemVyLWZlZWRiYWNrJztcbiAgfVxuXG4gIHByaXZhdGUgc3VibWl0VmF1bHRDaG9pY2UoY2hvc2VSYXRpb25hbDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5hY3RpdmVWYXVsdCB8fCB0aGlzLnZhdWx0TG9ja2VkKSByZXR1cm47XG4gICAgY29uc3QgaXRlbSA9IHRoaXMuYWN0aXZlVmF1bHQuaXRlbXNbdGhpcy52YXVsdEluZGV4XTtcblxuICAgIGlmIChjaG9zZVJhdGlvbmFsID09PSBpdGVtLmlzUmF0aW9uYWwpIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc29ydE9rJywgMS4wICsgdGhpcy52YXVsdEluZGV4ICogMC4wOCwgMC44KTtcbiAgICAgIHRoaXMudmF1bHRGZWVkYmFjay50ZXh0Q29udGVudCA9IGl0ZW0uZXhwbGFuYXRpb247XG4gICAgICB0aGlzLnZhdWx0RmVlZGJhY2suY2xhc3NOYW1lID0gJ3NxdWVlemVyLWZlZWRiYWNrIHN1Y2Nlc3MnO1xuICAgICAgdGhpcy52YXVsdExvY2tlZCA9IHRydWU7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgaWYgKCF0aGlzLmFjdGl2ZVZhdWx0KSByZXR1cm47XG4gICAgICAgIHRoaXMudmF1bHRMb2NrZWQgPSBmYWxzZTtcbiAgICAgICAgdGhpcy52YXVsdEluZGV4Kys7XG4gICAgICAgIGlmICh0aGlzLnZhdWx0SW5kZXggPj0gdGhpcy5hY3RpdmVWYXVsdC5pdGVtcy5sZW5ndGgpIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3VubG9jaycsIDEuMCwgMC45KTtcbiAgICAgICAgICBjb25zdCBpZCA9IHRoaXMuYWN0aXZlVmF1bHQuaWQ7XG4gICAgICAgICAgY29uc3QgYm9udXMgPSBNYXRoLm1heCg1MCwgMTgwIC0gdGhpcy52YXVsdE1pc3Rha2VzICogNDUpO1xuICAgICAgICAgIHRoaXMuY2xvc2VBbGxQdXp6bGVzKGZhbHNlKTtcbiAgICAgICAgICB0aGlzLmNiLm9uVmF1bHRTb2x2ZWQoaWQsIGJvbnVzKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnJlbmRlclZhdWx0SXRlbSgpO1xuICAgICAgICB9XG4gICAgICB9LCA2NTApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnZhdWx0TWlzdGFrZXMrKztcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnd3JvbmcnLCAwLjk1LCAwLjg1KTtcbiAgICAgIHRoaXMuc2hha2VUYWJsZXQoZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhdWx0LXRhYmxldCcpISk7XG4gICAgICB0aGlzLnZhdWx0RmVlZGJhY2sudGV4dENvbnRlbnQgPSBgSW5jb3JyZWN0ISAke2l0ZW0uZXhwbGFuYXRpb259IFN0b25lIGdvbGVtIGFsZXJ0ZWQhYDtcbiAgICAgIHRoaXMudmF1bHRGZWVkYmFjay5jbGFzc05hbWUgPSAnc3F1ZWV6ZXItZmVlZGJhY2sgZXJyb3InO1xuICAgICAgdGhpcy5jYi5vbk1pc3Rha2VBbGVydEdvbGVtKCdXcm9uZyB2YXVsdCBnYXRlIGFsZXJ0ZWQgYSBzdG9uZSBnb2xlbSEnLCB0cnVlKTtcbiAgICAgIHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5hY3RpdmVWYXVsdCkge1xuICAgICAgICAgIHRoaXMuY2xvc2VBbGxQdXp6bGVzKGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSwgODUwKTtcbiAgICB9XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIFJFU1VMVCBNT0RBTFMgKENoYW1iZXIgQ2xlYXIgLyBHYW1lIE92ZXIgLyBWaWN0b3J5KVxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIHNob3dDaGFtYmVyQ2xlYXIoY2hhbWJlckluZGV4OiBudW1iZXIsIHNjb3JlOiBudW1iZXIsIGxpdmVzOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlQWxsUHV6emxlcyhmYWxzZSk7XG4gICAgdGhpcy5pbnRlcmFjdFBpbGwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMucmVzdWx0QmFkZ2UudGV4dENvbnRlbnQgPSBgQ0hBTUJFUiAke2NoYW1iZXJJbmRleCArIDF9IFVOU0VBTEVEYDtcbiAgICB0aGlzLnJlc3VsdFRpdGxlLnRleHRDb250ZW50ID0gJ1NhbmN0dWFyeSBQb3J0YWwgUmVhY2hlZCEnO1xuICAgIHRoaXMucmVzdWx0RGVzYy50ZXh0Q29udGVudCA9XG4gICAgICAnRXZlcnkgcm9vdCBsb2NrIGFuZCB2YXVsdCBnYXRlIGluIHRoaXMgY2hhbWJlciBoYXMgYmVlbiB1bnNlYWxlZC4gWW91ciBjYWxpcGVyIGxhbnRlcm4gcmVjaGFyZ2VzIGFzIHlvdSBkZXNjZW5kIGRlZXBlci4nO1xuICAgIHRoaXMucmVzdWx0U3RhdHMuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4gY2xhc3M9XCJjdHJsLWNoaXBcIj5TY29yZTogJHtzY29yZX08L3NwYW4+XG4gICAgICA8c3BhbiBjbGFzcz1cImN0cmwtY2hpcFwiPkxhbnRlcm4gUmVzdG9yZWQ6IDQvNDwvc3Bhbj5cbiAgICBgO1xuICAgIHRoaXMucmVzdWx0QnRuLnRleHRDb250ZW50ID0gYEVudGVyIENoYW1iZXIgJHtjaGFtYmVySW5kZXggKyAyfWA7XG4gICAgdGhpcy5yZXN1bHRBY3Rpb24gPSAoKSA9PiB0aGlzLmNiLm9uTmV4dENoYW1iZXIoKTtcbiAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICB9XG5cbiAgc2hvd0dhbWVPdmVyKGNoYW1iZXJOYW1lOiBzdHJpbmcsIHNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNsb3NlQWxsUHV6emxlcyhmYWxzZSk7XG4gICAgdGhpcy5pbnRlcmFjdFBpbGwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIHRoaXMucmVzdWx0QmFkZ2UudGV4dENvbnRlbnQgPSAnTEFOVEVSTiBFWFRJTkdVSVNIRUQnO1xuICAgIHRoaXMucmVzdWx0VGl0bGUudGV4dENvbnRlbnQgPSAnQ2F1Z2h0IGluIHRoZSBEYXJrJztcbiAgICB0aGlzLnJlc3VsdERlc2MudGV4dENvbnRlbnQgPSBgVGhlIGFuY2llbnQgc3RvbmUgZ29sZW1zIGRpbW1lZCB0aGUgZmluYWwgZnJhY3Rpb24gc2VnbWVudCBvZiB5b3VyIGNhbGlwZXIgbGFudGVybiBpbiAke2NoYW1iZXJOYW1lfS5gO1xuICAgIHRoaXMucmVzdWx0U3RhdHMuaW5uZXJIVE1MID0gYDxzcGFuIGNsYXNzPVwiY3RybC1jaGlwXCI+U2NvcmU6ICR7c2NvcmV9PC9zcGFuPmA7XG4gICAgdGhpcy5yZXN1bHRCdG4udGV4dENvbnRlbnQgPSAnUmV0cnkgQ2hhbWJlcic7XG4gICAgdGhpcy5yZXN1bHRBY3Rpb24gPSAoKSA9PiB0aGlzLmNiLm9uUmV0cnlDaGFtYmVyKCk7XG4gICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHNob3dWaWN0b3J5KHNjb3JlOiBudW1iZXIsIGhpZ2hTY29yZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jbG9zZUFsbFB1enpsZXMoZmFsc2UpO1xuICAgIHRoaXMuaW50ZXJhY3RQaWxsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB0aGlzLnJlc3VsdEJhZGdlLnRleHRDb250ZW50ID0gJ0xBQllSSU5USCBNQVNURVJFRCc7XG4gICAgdGhpcy5yZXN1bHRUaXRsZS50ZXh0Q29udGVudCA9ICdFc2NhcGUgRnJvbSB0aGUgUm9vdCBSdWlucyEnO1xuICAgIHRoaXMucmVzdWx0RGVzYy50ZXh0Q29udGVudCA9XG4gICAgICAnWW91IHRyYXBwZWQgZXZlcnkgaXJyYXRpb25hbCBzcXVhcmUgYW5kIGN1YmUgcm9vdCB0byB0aGUgbmVhcmVzdCB0ZW50aCBhbmQgbWFzdGVyZWQgcmF0aW9uYWwgdnMuIGlycmF0aW9uYWwgdmF1bHRzIGFjcm9zcyBhbGwgdGhyZWUgc3VidGVycmFuZWFuIGNoYW1iZXJzLic7XG4gICAgdGhpcy5yZXN1bHRTdGF0cy5pbm5lckhUTUwgPSBgXG4gICAgICA8c3BhbiBjbGFzcz1cImN0cmwtY2hpcFwiPkZpbmFsIFNjb3JlOiAke3Njb3JlfTwvc3Bhbj5cbiAgICAgIDxzcGFuIGNsYXNzPVwiY3RybC1jaGlwXCI+QmVzdCBTY29yZTogJHtoaWdoU2NvcmV9PC9zcGFuPlxuICAgIGA7XG4gICAgdGhpcy5yZXN1bHRCdG4udGV4dENvbnRlbnQgPSAnRXhwbG9yZSBBZ2Fpbic7XG4gICAgdGhpcy5yZXN1bHRBY3Rpb24gPSAoKSA9PiB0aGlzLmNiLm9uUGxheUFnYWluKCk7XG4gICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ3Zpc2libGUnKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcblxuY29uc3QgQU5JTV9QQUNLUyA9IFtcbiAgJ2V4cGxvcmVyX2lkbGUnLFxuICAnZXhwbG9yZXJfd2FsaycsXG4gICdleHBsb3Jlcl9odXJ0JyxcbiAgJ2dvbGVtX2lkbGUnLFxuICAnZ29sZW1fd2FsaycsXG4gICdnb2xlbV9jaGFzZScsXG5dO1xuXG5leHBvcnQgY2xhc3MgQm9vdFNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdCb290U2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3J1aW5fZmFyJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9ydWluX2Zhci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3J1aW5fbWlkJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9ydWluX21pZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0b25lX2Zsb29yJywgJ2Fzc2V0cy9zcHJpdGVzL3N0b25lX2Zsb29yLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZXhpdF9wb3J0YWwnLCAnYXNzZXRzL3Nwcml0ZXMvZXhpdF9wb3J0YWwucG5nJyk7XG5cbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ3Jvb3RfZG9vcicsICdhc3NldHMvc3ByaXRlcy9yb290X2Rvb3JfMngxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG4gICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCd2YXVsdF9nYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL3ZhdWx0X2dhdGVfMngxLnBuZycsIHtcbiAgICAgIGZyYW1lV2lkdGg6IDI1NixcbiAgICAgIGZyYW1lSGVpZ2h0OiAyNTYsXG4gICAgfSk7XG5cbiAgICBmb3IgKGNvbnN0IGFuaW0gb2YgQU5JTV9QQUNLUykge1xuICAgICAgdGhpcy5sb2FkLnBhY2soYCR7YW5pbX1fcGFja2AsIGBhc3NldHMvJHthbmltfS9wYWNrLmpzb25gKTtcbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgbGV0IHN0YXJ0ZWQgPSBmYWxzZTtcbiAgICBjb25zdCBzdGFydE1haW4gPSAoKSA9PiB7XG4gICAgICBpZiAoc3RhcnRlZCkgcmV0dXJuO1xuICAgICAgc3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0KCdMYWJ5cmludGhTY2VuZScpO1xuICAgIH07XG5cbiAgICBpZiAoIWRvY3VtZW50LmZvbnRzIHx8IGRvY3VtZW50LmZvbnRzLnN0YXR1cyA9PT0gJ2xvYWRlZCcpIHtcbiAgICAgIHN0YXJ0TWFpbigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDI1MCkpLFxuICAgIF0pLnRoZW4oc3RhcnRNYWluKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlLCByZWdpc3RlckF1dG9TYXZlLCBzZXRUb3VjaENvbnRyb2xzIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBDSEFNQkVSUyB9IGZyb20gJy4uL3B1enpsZXMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgdHlwZSB7IFB1enpsZU92ZXJsYXkgfSBmcm9tICcuLi91aS9QdXp6bGVPdmVybGF5JztcbmltcG9ydCB0eXBlIHtcbiAgQ2hhbWJlckRvb3JQbGFjZW1lbnQsXG4gIENoYW1iZXJTcGVjLFxuICBHYW1lRGVidWdTdGF0ZSxcbiAgU2F2ZWRQcm9ncmVzcyxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEFuaW1NZXRhIHtcbiAgb3JpZ2luOiBbbnVtYmVyLCBudW1iZXJdO1xuICBmcmFtZVc6IG51bWJlcjtcbiAgZnJhbWVIOiBudW1iZXI7XG4gIGN5Y2xlU2Vjb25kczogbnVtYmVyO1xuICBzdHJpZGVIZWlnaHRzOiBudW1iZXI7XG4gIGR1cmF0aW9uU2Vjb25kczogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRG9vckVudGl0eSB7XG4gIHBsYWNlbWVudDogQ2hhbWJlckRvb3JQbGFjZW1lbnQ7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcGxhcXVlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHBsYXF1ZVRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBydW5lR2xvdzogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB1bmxvY2tlZDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIEdvbGVtRW50aXR5IHtcbiAgc3ByaXRlOiBQaGFzZXIuUGh5c2ljcy5BcmNhZGUuU3ByaXRlO1xuICBhbGVydFRleHQ6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBleWVHbG93OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIG1pblg6IG51bWJlcjtcbiAgbWF4WDogbnVtYmVyO1xuICBwYXRyb2xTcGVlZDogbnVtYmVyO1xuICBjaGFzZVNwZWVkOiBudW1iZXI7XG4gIGRpcjogbnVtYmVyO1xuICBhbGVydFRpbWVyOiBudW1iZXI7XG4gIGN1cnJlbnRBbmltOiBzdHJpbmc7XG59XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZWRQcm9ncmVzcyA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBoaWdoZXN0Q2hhbWJlcjogMCxcbn07XG5cbmNvbnN0IEZMT09SX0ggPSAxMTI7XG5jb25zdCBQTEFZRVJfQk9EWV9XID0gNDg7XG5jb25zdCBQTEFZRVJfQk9EWV9IID0gMTE4O1xuY29uc3QgR09MRU1fQk9EWV9XID0gODY7XG5jb25zdCBHT0xFTV9CT0RZX0ggPSAxNTI7XG5jb25zdCBNQVhfTElWRVMgPSA0O1xuXG5leHBvcnQgY2xhc3MgTGFieXJpbnRoU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogR2FtZUF1ZGlvO1xuICBwcml2YXRlIHVpITogUHV6emxlT3ZlcmxheTtcblxuICBwcml2YXRlIHNjcmVlblN0YXRlOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY2hhbWJlckluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IE1BWF9MSVZFUztcblxuICBwcml2YXRlIHdvcmxkV2lkdGggPSAyNjAwO1xuICBwcml2YXRlIGdyb3VuZFkgPSA1ODA7XG5cbiAgLy8gQmFja2dyb3VuZCBsYXllcnNcbiAgcHJpdmF0ZSBiZ0ZhciE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGJnTWlkITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgZmxvb3JUaWxlITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgZ3JvdW5kUGxhdGZvcm0hOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIGdyb3VuZEJvZHkhOiBQaGFzZXIuUGh5c2ljcy5BcmNhZGUuU3RhdGljR3JvdXA7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSBwbGF5ZXIhOiBQaGFzZXIuUGh5c2ljcy5BcmNhZGUuU3ByaXRlO1xuICBwcml2YXRlIHBsYXllckFuaW0gPSAnJztcbiAgcHJpdmF0ZSBwbGF5ZXJIdXJ0VGltZXIgPSAwO1xuICBwcml2YXRlIHBsYXllckludnVsblRpbWVyID0gMDtcbiAgcHJpdmF0ZSBsYW50ZXJuR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBkYXJrbmVzc092ZXJsYXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuXG4gIHByaXZhdGUgZG9vcnM6IERvb3JFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGdvbGVtczogR29sZW1FbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGV4aXRQb3J0YWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZXhpdFBsYXF1ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGR1c3RNb3RlczogeyBvYmo6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7IGJhc2VZOiBudW1iZXI7IHBoYXNlOiBudW1iZXI7IHNwZWVkOiBudW1iZXIgfVtdID0gW107XG5cbiAgLy8gSW5wdXRcbiAgcHJpdmF0ZSBjdXJzb3JzITogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUga2V5QSE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RCE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5VyE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RSE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5U3BhY2UhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuXG4gIHByaXZhdGUgYW5pbU1ldGEgPSBuZXcgTWFwPHN0cmluZywgQW5pbU1ldGE+KCk7XG4gIHByaXZhdGUgbmVhcmVzdExvY2s6IERvb3JFbnRpdHkgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBuZWFyRXhpdCA9IGZhbHNlO1xuICBwcml2YXRlIHVuc3ViQXV0b1NhdmU6ICgoKSA9PiB2b2lkKSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI6ICgoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJ5cmludGhTY2VuZScgfSk7XG4gIH1cblxuICBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSB0aGlzLnJlZ2lzdHJ5LmdldCgnYXVkaW8nKSBhcyBHYW1lQXVkaW87XG4gICAgdGhpcy51aSA9IHRoaXMucmVnaXN0cnkuZ2V0KCd1aScpIGFzIFB1enpsZU92ZXJsYXk7XG4gICAgdGhpcy5iZ0ZhciA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICAgIHRoaXMuYmdNaWQgPSB1bmRlZmluZWQgYXMgdW5rbm93biBhcyBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgICB0aGlzLmZsb29yVGlsZSA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICAgIHRoaXMuZ3JvdW5kUGxhdGZvcm0gPSB1bmRlZmluZWQgYXMgdW5rbm93biBhcyBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICAgIHRoaXMuZ3JvdW5kQm9keSA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5TdGF0aWNHcm91cDtcbiAgICB0aGlzLnBsYXllciA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5TcHJpdGU7XG4gICAgdGhpcy5sYW50ZXJuR2xvdyA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgICB0aGlzLmRhcmtuZXNzT3ZlcmxheSA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gICAgdGhpcy5leGl0UG9ydGFsID0gdW5kZWZpbmVkIGFzIHVua25vd24gYXMgUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICAgIHRoaXMuZXhpdFBsYXF1ZSA9IHVuZGVmaW5lZCBhcyB1bmtub3duIGFzIFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICAgIHRoaXMuZG9vcnMgPSBbXTtcbiAgICB0aGlzLmdvbGVtcyA9IFtdO1xuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gICAgdGhpcy5uZWFyZXN0TG9jayA9IG51bGw7XG4gICAgdGhpcy5uZWFyRXhpdCA9IGZhbHNlO1xuICAgIHRoaXMucGxheWVySHVydFRpbWVyID0gMDtcbiAgICB0aGlzLnBsYXllckludnVsblRpbWVyID0gMDtcbiAgICB0aGlzLnBsYXllckFuaW0gPSAnJztcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBhcnNlQW5pbWF0aW9uTWV0YWRhdGEoKTtcbiAgICB0aGlzLmVuc3VyZUdsb3dUZXh0dXJlcygpO1xuICAgIHRoaXMuc2V0dXBJbnB1dCgpO1xuXG4gICAgLy8gTG9hZCBzYXZlZCBoaWdoIHNjb3JlIGFzeW5jaHJvbm91c2x5XG4gICAgbG9hZFN0YXRlPFNhdmVkUHJvZ3Jlc3M+KCdpcnJhdGlvbmFsX3Jvb3Rfc2F2ZScsIERFRkFVTFRfU0FWRSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmIChzYXZlZCAmJiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQuaGlnaFNjb3JlKSkge1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCBzYXZlZC5oaWdoU2NvcmUpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy51bnN1YkF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIGlycmF0aW9uYWxfcm9vdF9zYXZlOiB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgICBoaWdoZXN0Q2hhbWJlcjogdGhpcy5jaGFtYmVySW5kZXgsXG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgICApO1xuXG4gICAgdGhpcy5idWlsZENoYW1iZXIoMCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRWaWV3cG9ydChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5sYXlvdXRWaWV3cG9ydCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IG51bGw7XG4gICAgICB9XG4gICAgICB0aGlzLnVuc3ViQXV0b1NhdmU/LigpO1xuICAgICAgdGhpcy51bnN1YkF1dG9TYXZlID0gbnVsbDtcbiAgICAgIHNldFRvdWNoQ29udHJvbHMobnVsbCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlZ2lzdGVyRGVidWdIYW5kbGUoKTtcbiAgICB0aGlzLnVpLnNldFJlYWR5KCk7XG4gICAgdGhpcy51aS5zaG93VGl0bGUoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcGFyc2VBbmltYXRpb25NZXRhZGF0YSgpOiB2b2lkIHtcbiAgICBjb25zdCBrZXlzID0gW1xuICAgICAgJ2V4cGxvcmVyX2lkbGUnLFxuICAgICAgJ2V4cGxvcmVyX3dhbGsnLFxuICAgICAgJ2V4cGxvcmVyX2h1cnQnLFxuICAgICAgJ2dvbGVtX2lkbGUnLFxuICAgICAgJ2dvbGVtX3dhbGsnLFxuICAgICAgJ2dvbGVtX2NoYXNlJyxcbiAgICBdO1xuICAgIGZvciAoY29uc3Qga2V5IG9mIGtleXMpIHtcbiAgICAgIGNvbnN0IGpzb24gPSB0aGlzLmNhY2hlLmpzb24uZ2V0KGAke2tleX1fX2FuaW1zYCkgYXMgYW55O1xuICAgICAgY29uc3Qgb3JpZ2luOiBbbnVtYmVyLCBudW1iZXJdID1cbiAgICAgICAgQXJyYXkuaXNBcnJheShqc29uPy5vcmlnaW4pICYmIGpzb24ub3JpZ2luLmxlbmd0aCA9PT0gMlxuICAgICAgICAgID8gW051bWJlcihqc29uLm9yaWdpblswXSksIE51bWJlcihqc29uLm9yaWdpblsxXSldXG4gICAgICAgICAgOiBbMC41LCAxLjBdO1xuICAgICAgY29uc3QgdGV4U2l6ZTogW251bWJlciwgbnVtYmVyXSA9XG4gICAgICAgIEFycmF5LmlzQXJyYXkoanNvbj8udGV4dHVyZVNpemUpICYmIGpzb24udGV4dHVyZVNpemUubGVuZ3RoID09PSAyXG4gICAgICAgICAgPyBbTnVtYmVyKGpzb24udGV4dHVyZVNpemVbMF0pLCBOdW1iZXIoanNvbi50ZXh0dXJlU2l6ZVsxXSldXG4gICAgICAgICAgOiBbMjU2LCAyNTZdO1xuICAgICAgY29uc3QgYW5pbURlZiA9IEFycmF5LmlzQXJyYXkoanNvbj8uYW5pbXMpID8ganNvbi5hbmltc1swXSA6IG51bGw7XG4gICAgICBjb25zdCBmcmFtZUNvdW50ID0gYW5pbURlZj8uZnJhbWVzPy5sZW5ndGggPz8gODtcbiAgICAgIGNvbnN0IGZyYW1lUmF0ZSA9IE51bWJlcihhbmltRGVmPy5mcmFtZVJhdGUpIHx8IDEyO1xuICAgICAgY29uc3QgY3ljbGVTZWNvbmRzID0gTnVtYmVyKGpzb24/LmN5Y2xlU2Vjb25kcykgfHwgZnJhbWVDb3VudCAvIGZyYW1lUmF0ZTtcbiAgICAgIGNvbnN0IHN0cmlkZUhlaWdodHMgPSBOdW1iZXIoanNvbj8uc3RyaWRlSGVpZ2h0cykgfHwgKGtleS5pbmNsdWRlcygnY2hhc2UnKSA/IDEuNiA6IDAuOSk7XG4gICAgICB0aGlzLmFuaW1NZXRhLnNldChrZXksIHtcbiAgICAgICAgb3JpZ2luLFxuICAgICAgICBmcmFtZVc6IHRleFNpemVbMF0sXG4gICAgICAgIGZyYW1lSDogdGV4U2l6ZVsxXSxcbiAgICAgICAgY3ljbGVTZWNvbmRzLFxuICAgICAgICBzdHJpZGVIZWlnaHRzLFxuICAgICAgICBkdXJhdGlvblNlY29uZHM6IGZyYW1lQ291bnQgLyBmcmFtZVJhdGUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVuc3VyZUdsb3dUZXh0dXJlcygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdsYW50ZXJuX2dsb3cnKSkge1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ2xhbnRlcm5fZ2xvdycsIDI1NiwgMjU2KTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgxMjgsIDEyOCwgOCwgMTI4LCAxMjgsIDEyNik7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjMyLCAxNTAsIDAuOTUpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuMzIsICdyZ2JhKDkyLCAyNDUsIDE3NiwgMC40MiknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43LCAncmdiYSg0MiwgMTYwLCAxMjAsIDAuMTQpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDEsICdyZ2JhKDEwLCAzMCwgMjYsIDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMjU2LCAyNTYpO1xuICAgICAgICB0ZXgucmVmcmVzaCgpO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdlbWVyYWxkX2dsb3cnKSkge1xuICAgICAgY29uc3QgdGV4ID0gdGhpcy50ZXh0dXJlcy5jcmVhdGVDYW52YXMoJ2VtZXJhbGRfZ2xvdycsIDE2MCwgMTYwKTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCg4MCwgODAsIDYsIDgwLCA4MCwgNzgpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSg4NCwgMjU1LCAxODYsIDAuODUpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNSwgJ3JnYmEoMzAsIDE5NSwgMTMwLCAwLjI1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgwLCAwLCAwLCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDE2MCwgMTYwKTtcbiAgICAgICAgdGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnYWxlcnRfZ2xvdycpKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnYWxlcnRfZ2xvdycsIDEyOCwgMTI4KTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCg2NCwgNjQsIDQsIDY0LCA2NCwgNjIpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyNTUsIDkwLCA3MCwgMC45NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC41LCAncmdiYSgyNTUsIDYwLCA0MCwgMC4yOCknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwgMCwgMCwgMCknKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCAxMjgsIDEyOCk7XG4gICAgICAgIHRleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cElucHV0KCk6IHZvaWQge1xuICAgIGNvbnN0IGtiID0gdGhpcy5pbnB1dC5rZXlib2FyZCE7XG4gICAgdGhpcy5jdXJzb3JzID0ga2IuY3JlYXRlQ3Vyc29yS2V5cygpO1xuICAgIHRoaXMua2V5QSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuQSk7XG4gICAgdGhpcy5rZXlEID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKTtcbiAgICB0aGlzLmtleVcgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLlcpO1xuICAgIHRoaXMua2V5RSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRSk7XG4gICAgdGhpcy5rZXlTcGFjZSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhckNoYW1iZXJPYmplY3RzKCk6IHZvaWQge1xuICAgIHRoaXMucGxheWVyQW5pbSA9ICcnO1xuICAgIHRoaXMuYmdGYXI/LmRlc3Ryb3koKTtcbiAgICB0aGlzLmJnTWlkPy5kZXN0cm95KCk7XG4gICAgdGhpcy5mbG9vclRpbGU/LmRlc3Ryb3koKTtcbiAgICB0aGlzLmdyb3VuZFBsYXRmb3JtPy5kZXN0cm95KCk7XG4gICAgaWYgKHRoaXMuZ3JvdW5kQm9keSAmJiAodGhpcy5ncm91bmRCb2R5IGFzIGFueSkuY2hpbGRyZW4pIHtcbiAgICAgIHRoaXMuZ3JvdW5kQm9keS5jbGVhcih0cnVlLCB0cnVlKTtcbiAgICB9XG4gICAgdGhpcy5wbGF5ZXI/LmRlc3Ryb3koKTtcbiAgICB0aGlzLmxhbnRlcm5HbG93Py5kZXN0cm95KCk7XG4gICAgdGhpcy5kYXJrbmVzc092ZXJsYXk/LmRlc3Ryb3koKTtcbiAgICB0aGlzLmV4aXRQb3J0YWw/LmRlc3Ryb3koKTtcbiAgICB0aGlzLmV4aXRQbGFxdWU/LmRlc3Ryb3koKTtcblxuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRvb3JzKSB7XG4gICAgICBkLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBkLnBsYXF1ZUJnLmRlc3Ryb3koKTtcbiAgICAgIGQucGxhcXVlVGV4dC5kZXN0cm95KCk7XG4gICAgICBkLnJ1bmVHbG93LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5kb29ycyA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ29sZW1zKSB7XG4gICAgICBnLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgICBnLmFsZXJ0VGV4dC5kZXN0cm95KCk7XG4gICAgICBnLmV5ZUdsb3cuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLmdvbGVtcyA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBtLm9iai5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuZHVzdE1vdGVzID0gW107XG4gIH1cblxuICBwcml2YXRlIGdldEZsb29ySGVpZ2h0KHZpZXdIOiBudW1iZXIpOiBudW1iZXIge1xuICAgIHJldHVybiB2aWV3SCA8IDQ4MCA/IDYyIDogRkxPT1JfSDtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRDaGFtYmVyKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyQ2hhbWJlck9iamVjdHMoKTtcbiAgICB0aGlzLmNoYW1iZXJJbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IHNwZWM6IENoYW1iZXJTcGVjID0gQ0hBTUJFUlNbaW5kZXhdO1xuICAgIHRoaXMud29ybGRXaWR0aCA9IHNwZWMud29ybGRXaWR0aDtcbiAgICBjb25zdCB2aWV3SCA9IE1hdGgubWF4KDM2MCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIGNvbnN0IGZsb29ySCA9IHRoaXMuZ2V0Rmxvb3JIZWlnaHQodmlld0gpO1xuICAgIHRoaXMuZ3JvdW5kWSA9IHZpZXdIIC0gZmxvb3JIO1xuXG4gICAgdGhpcy5waHlzaWNzLndvcmxkLnNldEJvdW5kcygwLCAwLCB0aGlzLndvcmxkV2lkdGgsIHZpZXdIICsgMjAwKTtcblxuICAgIC8vIDEuIEZhciAmIE1pZCBQYXJhbGxheCBCYWNrZ3JvdW5kcyAoc2NyZWVuLWxvY2tlZCBUaWxlU3ByaXRlcyBzY3JvbGxlZCBtYW51YWxseSBieSBjYW1lcmEuc2Nyb2xsWClcbiAgICB0aGlzLmJnRmFyID0gdGhpcy5hZGRcbiAgICAgIC50aWxlU3ByaXRlKDAsIDAsIHRoaXMuc2NhbGUud2lkdGgsIHZpZXdILCAncnVpbl9mYXInKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldFNjcm9sbEZhY3RvcigwKVxuICAgICAgLnNldERlcHRoKDApO1xuICAgIGNvbnN0IGZhclNjYWxlID0gTWF0aC5tYXgodmlld0ggLyAxMDI0LCAwLjU1KTtcbiAgICB0aGlzLmJnRmFyLnNldFRpbGVTY2FsZShmYXJTY2FsZSwgZmFyU2NhbGUpO1xuXG4gICAgdGhpcy5iZ01pZCA9IHRoaXMuYWRkXG4gICAgICAudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnNjYWxlLndpZHRoLCB2aWV3SCwgJ3J1aW5fbWlkJylcbiAgICAgIC5zZXRPcmlnaW4oMCwgMClcbiAgICAgIC5zZXRTY3JvbGxGYWN0b3IoMClcbiAgICAgIC5zZXREZXB0aCgyKVxuICAgICAgLnNldEFscGhhKDAuOTIpO1xuICAgIGNvbnN0IG1pZFNjYWxlID0gTWF0aC5tYXgodmlld0ggLyAxMDI0LCAwLjU1KTtcbiAgICB0aGlzLmJnTWlkLnNldFRpbGVTY2FsZShtaWRTY2FsZSwgbWlkU2NhbGUpO1xuXG4gICAgLy8gMi4gQ2FydmVkIFN0b25lIEZsb29yIFRpbGVTcHJpdGUgKyBTdGF0aWMgUGh5c2ljcyBDb2xsaWRlclxuICAgIHRoaXMuZmxvb3JUaWxlID0gdGhpcy5hZGRcbiAgICAgIC50aWxlU3ByaXRlKDAsIHRoaXMuZ3JvdW5kWSwgdGhpcy53b3JsZFdpZHRoLCBGTE9PUl9IICsgMTIwLCAnc3RvbmVfZmxvb3InKVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldERlcHRoKDYpO1xuICAgIHRoaXMuZmxvb3JUaWxlLnNldFRpbGVTY2FsZSgwLjI4LCAwLjI4KTtcblxuICAgIHRoaXMuZ3JvdW5kQm9keSA9IHRoaXMucGh5c2ljcy5hZGQuc3RhdGljR3JvdXAoKTtcbiAgICB0aGlzLmdyb3VuZFBsYXRmb3JtID0gdGhpcy5hZGQucmVjdGFuZ2xlKFxuICAgICAgdGhpcy53b3JsZFdpZHRoIC8gMixcbiAgICAgIHRoaXMuZ3JvdW5kWSArIDU2LFxuICAgICAgdGhpcy53b3JsZFdpZHRoLFxuICAgICAgMTEyLFxuICAgICAgMHgwMDAwMDAsXG4gICAgICAwLFxuICAgICk7XG4gICAgdGhpcy5ncm91bmRCb2R5LmFkZCh0aGlzLmdyb3VuZFBsYXRmb3JtKTtcblxuICAgIC8vIEFtYmllbnQgZmxvYXRpbmcgZW1lcmFsZCBkdXN0IG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzNjsgaSsrKSB7XG4gICAgICBjb25zdCBteCA9IFBoYXNlci5NYXRoLkJldHdlZW4oODAsIHRoaXMud29ybGRXaWR0aCAtIDgwKTtcbiAgICAgIGNvbnN0IG15ID0gUGhhc2VyLk1hdGguQmV0d2Vlbig5MCwgdGhpcy5ncm91bmRZIC0gNDApO1xuICAgICAgY29uc3QgciA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjgsIDMuOCk7XG4gICAgICBjb25zdCBtb3RlID0gdGhpcy5hZGQuY2lyY2xlKG14LCBteSwgciwgMHgzNGY1YTgsIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI1LCAwLjY1KSkuc2V0RGVwdGgoNSk7XG4gICAgICB0aGlzLmR1c3RNb3Rlcy5wdXNoKHtcbiAgICAgICAgb2JqOiBtb3RlLFxuICAgICAgICBiYXNlWTogbXksXG4gICAgICAgIHBoYXNlOiBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDIsXG4gICAgICAgIHNwZWVkOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC44LCAxLjgpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gMy4gUm9vdCBEb29ycyAmIFZhdWx0IEdhdGVzXG4gICAgY29uc3QgcGxhcXVlT2Zmc2V0WSA9IHZpZXdIIDwgNDgwID8gMjAyIDogMjMyO1xuICAgIGNvbnN0IGRvb3JTY2FsZSA9IHZpZXdIIDwgNDgwID8gMC44MiA6IDAuOTQ7XG4gICAgZm9yIChjb25zdCBkIG9mIHNwZWMuZG9vcnMpIHtcbiAgICAgIGNvbnN0IGlzUm9vdCA9IGQudHlwZSA9PT0gJ3Jvb3QnO1xuICAgICAgY29uc3QgdGV4S2V5ID0gaXNSb290ID8gJ3Jvb3RfZG9vcicgOiAndmF1bHRfZ2F0ZSc7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuc3ByaXRlKGQueCwgdGhpcy5ncm91bmRZICsgNCwgdGV4S2V5LCAwKVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgICAgLnNldFNjYWxlKGRvb3JTY2FsZSlcbiAgICAgICAgLnNldERlcHRoKDgpO1xuXG4gICAgICBjb25zdCBydW5lR2xvdyA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShkLngsIHRoaXMuZ3JvdW5kWSAtIDEyMCwgJ2VtZXJhbGRfZ2xvdycpXG4gICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgICAuc2V0QWxwaGEoMC41NSlcbiAgICAgICAgLnNldFNjYWxlKDEuMjUpXG4gICAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgICAgY29uc3QgbGFiZWxUZXh0ID0gaXNSb290ID8gZC5yb290UHV6emxlIS5sYWJlbCA6ICdSIC8gSSBWQVVMVCc7XG4gICAgICBjb25zdCBwbGFxdWVCZyA9IHRoaXMuYWRkXG4gICAgICAgIC5yZWN0YW5nbGUoZC54LCB0aGlzLmdyb3VuZFkgLSBwbGFxdWVPZmZzZXRZLCBpc1Jvb3QgPyAxMTIgOiAxNTIsIDM0LCAweDEwMWMyMCwgMC45MilcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDIsIDB4MzRmNWE4LCAwLjkpXG4gICAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgICBjb25zdCBwbGFxdWVUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoZC54LCB0aGlzLmdyb3VuZFkgLSBwbGFxdWVPZmZzZXRZLCBsYWJlbFRleHQsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTdweCcsXG4gICAgICAgICAgY29sb3I6ICcjN2FmZmM5JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDEzKTtcblxuICAgICAgdGhpcy5kb29ycy5wdXNoKHtcbiAgICAgICAgcGxhY2VtZW50OiBkLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHBsYXF1ZUJnLFxuICAgICAgICBwbGFxdWVUZXh0LFxuICAgICAgICBydW5lR2xvdyxcbiAgICAgICAgdW5sb2NrZWQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gNC4gRXhpdCBTYW5jdHVhcnkgUG9ydGFsXG4gICAgdGhpcy5leGl0UG9ydGFsID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShzcGVjLmV4aXRYLCB0aGlzLmdyb3VuZFkgKyA2LCAnZXhpdF9wb3J0YWwnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0U2NhbGUodmlld0ggPCA0ODAgPyAwLjUgOiAwLjU4KVxuICAgICAgLnNldEFscGhhKDAuNDUpXG4gICAgICAuc2V0VGludCgweDZiODI4NSlcbiAgICAgIC5zZXREZXB0aCg4KTtcblxuICAgIHRoaXMuZXhpdFBsYXF1ZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dChzcGVjLmV4aXRYLCB0aGlzLmdyb3VuZFkgLSBwbGFxdWVPZmZzZXRZLCAnU0VBTEVEIEVYSVQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2Y3YzU1MicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMxMDFhMWUnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDgsIHk6IDQgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIC8vIDUuIFBsYXllciBFeHBsb3JlclxuICAgIHRoaXMucGxheWVyID0gdGhpcy5waHlzaWNzLmFkZC5zcHJpdGUoc3BlYy5zcGF3blgsIHRoaXMuZ3JvdW5kWSAtIDIsICdleHBsb3Jlcl9pZGxlX19mMDAwJyk7XG4gICAgdGhpcy5wbGF5ZXIuc2V0RGVwdGgoMTUpO1xuICAgIHRoaXMucGxheWVyLnNldENvbGxpZGVXb3JsZEJvdW5kcyh0cnVlKTtcbiAgICB0aGlzLnBsYXllci5zZXRHcmF2aXR5WSgxMTUwKTtcbiAgICB0aGlzLnBsYXllci5zZXRNYXhWZWxvY2l0eSgyOTAsIDcyMCk7XG4gICAgdGhpcy5wbGF5UGxheWVyQW5pbSgnZXhwbG9yZXJfaWRsZScpO1xuICAgIHRoaXMucGh5c2ljcy5hZGQuY29sbGlkZXIodGhpcy5wbGF5ZXIsIHRoaXMuZ3JvdW5kQm9keSk7XG5cbiAgICAvLyBMYW50ZXJuIHJhZGlhbCBnbG93IGF0dGFjaGVkIHRvIHBsYXllclxuICAgIHRoaXMubGFudGVybkdsb3cgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKHRoaXMucGxheWVyLnggKyAyOCwgdGhpcy5wbGF5ZXIueSAtIDcyLCAnbGFudGVybl9nbG93JylcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgLnNldERlcHRoKDE2KVxuICAgICAgLnNldEFscGhhKDAuNzUpXG4gICAgICAuc2V0U2NhbGUoMS44KTtcblxuICAgIC8vIFN1YnRsZSBhdG1vc3BoZXJpYyBkYXJrbmVzcyB2ZWlsIHRoYXQgZGVlcGVucyBhcyBsYW50ZXJuIHNlZ21lbnRzIGRpbVxuICAgIHRoaXMuZGFya25lc3NPdmVybGF5ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgdGhpcy5zY2FsZS53aWR0aCwgdmlld0gsIDB4MDUwYzBmLCAwLjE0KVxuICAgICAgLnNldE9yaWdpbigwLCAwKVxuICAgICAgLnNldFNjcm9sbEZhY3RvcigwKVxuICAgICAgLnNldERlcHRoKDE0KTtcblxuICAgIC8vIDYuIFJvdmluZyBBbmNpZW50IFN0b25lIEdvbGVtc1xuICAgIGZvciAoY29uc3QgZ3Agb2Ygc3BlYy5nb2xlbXMpIHtcbiAgICAgIGNvbnN0IGdzID0gdGhpcy5waHlzaWNzLmFkZC5zcHJpdGUoZ3AueCwgdGhpcy5ncm91bmRZIC0gMiwgJ2dvbGVtX3dhbGtfX2YwMDAnKTtcbiAgICAgIGdzLnNldERlcHRoKDE0KTtcbiAgICAgIGdzLnNldENvbGxpZGVXb3JsZEJvdW5kcyh0cnVlKTtcbiAgICAgIGdzLnNldEdyYXZpdHlZKDExMDApO1xuICAgICAgdGhpcy5waHlzaWNzLmFkZC5jb2xsaWRlcihncywgdGhpcy5ncm91bmRCb2R5KTtcblxuICAgICAgY29uc3QgYWxlcnRUZXh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoZ3AueCwgdGhpcy5ncm91bmRZIC0gMTk1LCAnIScsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMjhweCcsXG4gICAgICAgICAgY29sb3I6ICcjZmY1YjViJyxcbiAgICAgICAgICBzdHJva2U6ICcjMWEwYTBhJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxOClcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgICBjb25zdCBleWVHbG93ID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKGdwLngsIHRoaXMuZ3JvdW5kWSAtIDEzNSwgJ2FsZXJ0X2dsb3cnKVxuICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERClcbiAgICAgICAgLnNldERlcHRoKDE1KVxuICAgICAgICAuc2V0QWxwaGEoMClcbiAgICAgICAgLnNldFNjYWxlKDEuMSk7XG5cbiAgICAgIGNvbnN0IGVudGl0eTogR29sZW1FbnRpdHkgPSB7XG4gICAgICAgIHNwcml0ZTogZ3MsXG4gICAgICAgIGFsZXJ0VGV4dCxcbiAgICAgICAgZXllR2xvdyxcbiAgICAgICAgbWluWDogZ3AubWluWCxcbiAgICAgICAgbWF4WDogZ3AubWF4WCxcbiAgICAgICAgcGF0cm9sU3BlZWQ6IGdwLnBhdHJvbFNwZWVkLFxuICAgICAgICBjaGFzZVNwZWVkOiBncC5jaGFzZVNwZWVkLFxuICAgICAgICBkaXI6IDEsXG4gICAgICAgIGFsZXJ0VGltZXI6IDAsXG4gICAgICAgIGN1cnJlbnRBbmltOiAnJyxcbiAgICAgIH07XG4gICAgICB0aGlzLnBsYXlHb2xlbUFuaW0oZW50aXR5LCAnZ29sZW1fd2FsaycpO1xuICAgICAgdGhpcy5nb2xlbXMucHVzaChlbnRpdHkpO1xuXG4gICAgICB0aGlzLnBoeXNpY3MuYWRkLm92ZXJsYXAodGhpcy5wbGF5ZXIsIGdzLCAoKSA9PiB0aGlzLm9uR29sZW1IaXRQbGF5ZXIoZW50aXR5KSk7XG4gICAgfVxuXG4gICAgLy8gQ2FtZXJhIHNldHVwXG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2V0Qm91bmRzKDAsIDAsIHRoaXMud29ybGRXaWR0aCwgdmlld0gpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnN0YXJ0Rm9sbG93KHRoaXMucGxheWVyLCB0cnVlLCAwLjEyLCAwLjEyKTtcbiAgICB0aGlzLnVwZGF0ZUxhbnRlcm5WaXN1YWxzKCk7XG4gICAgdGhpcy51cGRhdGVFeGl0VmlzdWFscygpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRWaWV3cG9ydCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHZpZXdIID0gTWF0aC5tYXgoMzYwLCBoKTtcbiAgICBjb25zdCBvbGRHcm91bmRZID0gdGhpcy5ncm91bmRZO1xuICAgIGNvbnN0IGZsb29ySCA9IHRoaXMuZ2V0Rmxvb3JIZWlnaHQodmlld0gpO1xuICAgIHRoaXMuZ3JvdW5kWSA9IHZpZXdIIC0gZmxvb3JIO1xuICAgIGNvbnN0IGR5ID0gdGhpcy5ncm91bmRZIC0gb2xkR3JvdW5kWTtcbiAgICBjb25zdCBwbGFxdWVPZmZzZXRZID0gdmlld0ggPCA0ODAgPyAyMDIgOiAyMzI7XG4gICAgY29uc3QgZG9vclNjYWxlID0gdmlld0ggPCA0ODAgPyAwLjgyIDogMC45NDtcblxuICAgIGlmICh0aGlzLmJnRmFyKSB7XG4gICAgICB0aGlzLmJnRmFyLnNldFNpemUodywgdmlld0gpO1xuICAgICAgY29uc3QgZmFyU2NhbGUgPSBNYXRoLm1heCh2aWV3SCAvIDEwMjQsIDAuNDUpO1xuICAgICAgdGhpcy5iZ0Zhci5zZXRUaWxlU2NhbGUoZmFyU2NhbGUsIGZhclNjYWxlKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuYmdNaWQpIHtcbiAgICAgIHRoaXMuYmdNaWQuc2V0U2l6ZSh3LCB2aWV3SCk7XG4gICAgICBjb25zdCBtaWRTY2FsZSA9IE1hdGgubWF4KHZpZXdIIC8gMTAyNCwgMC40NSk7XG4gICAgICB0aGlzLmJnTWlkLnNldFRpbGVTY2FsZShtaWRTY2FsZSwgbWlkU2NhbGUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5mbG9vclRpbGUpIHtcbiAgICAgIHRoaXMuZmxvb3JUaWxlLnNldFBvc2l0aW9uKDAsIHRoaXMuZ3JvdW5kWSk7XG4gICAgICB0aGlzLmZsb29yVGlsZS5zZXRTaXplKHRoaXMud29ybGRXaWR0aCwgZmxvb3JIICsgMTIwKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZ3JvdW5kUGxhdGZvcm0gJiYgdGhpcy5ncm91bmRQbGF0Zm9ybS5ib2R5KSB7XG4gICAgICB0aGlzLmdyb3VuZFBsYXRmb3JtLnNldFBvc2l0aW9uKHRoaXMud29ybGRXaWR0aCAvIDIsIHRoaXMuZ3JvdW5kWSArIDU2KTtcbiAgICAgICh0aGlzLmdyb3VuZFBsYXRmb3JtLmJvZHkgYXMgUGhhc2VyLlBoeXNpY3MuQXJjYWRlLlN0YXRpY0JvZHkpLnVwZGF0ZUZyb21HYW1lT2JqZWN0KCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmRhcmtuZXNzT3ZlcmxheSkge1xuICAgICAgdGhpcy5kYXJrbmVzc092ZXJsYXkuc2V0U2l6ZSh3LCB2aWV3SCk7XG4gICAgfVxuXG4gICAgaWYgKGR5ICE9PSAwKSB7XG4gICAgICBpZiAodGhpcy5wbGF5ZXIpIHRoaXMucGxheWVyLnkgKz0gZHk7XG4gICAgICBmb3IgKGNvbnN0IGcgb2YgdGhpcy5nb2xlbXMpIGcuc3ByaXRlLnkgKz0gZHk7XG4gICAgfVxuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRvb3JzKSB7XG4gICAgICBkLnNwcml0ZS55ID0gdGhpcy5ncm91bmRZICsgNDtcbiAgICAgIGQuc3ByaXRlLnNldFNjYWxlKGRvb3JTY2FsZSk7XG4gICAgICBkLnJ1bmVHbG93LnkgPSB0aGlzLmdyb3VuZFkgLSAxMjA7XG4gICAgICBkLnBsYXF1ZUJnLnkgPSB0aGlzLmdyb3VuZFkgLSBwbGFxdWVPZmZzZXRZO1xuICAgICAgZC5wbGFxdWVUZXh0LnkgPSB0aGlzLmdyb3VuZFkgLSBwbGFxdWVPZmZzZXRZO1xuICAgIH1cbiAgICBpZiAodGhpcy5leGl0UG9ydGFsKSB7XG4gICAgICB0aGlzLmV4aXRQb3J0YWwueSA9IHRoaXMuZ3JvdW5kWSArIDY7XG4gICAgICB0aGlzLmV4aXRQb3J0YWwuc2V0U2NhbGUodmlld0ggPCA0ODAgPyAwLjUgOiAwLjU4KTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZXhpdFBsYXF1ZSkgdGhpcy5leGl0UGxhcXVlLnkgPSB0aGlzLmdyb3VuZFkgLSBwbGFxdWVPZmZzZXRZO1xuXG4gICAgdGhpcy5waHlzaWNzLndvcmxkLnNldEJvdW5kcygwLCAwLCB0aGlzLndvcmxkV2lkdGgsIHZpZXdIICsgMjAwKTtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zZXRCb3VuZHMoMCwgMCwgdGhpcy53b3JsZFdpZHRoLCB2aWV3SCk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlQbGF5ZXJBbmltKGtleTogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGxheWVyQW5pbSA9PT0ga2V5KSByZXR1cm47XG4gICAgdGhpcy5wbGF5ZXJBbmltID0ga2V5O1xuICAgIGNvbnN0IG1ldGEgPSB0aGlzLmFuaW1NZXRhLmdldChrZXkpO1xuICAgIHRoaXMucGxheWVyLnBsYXkoa2V5LCB0cnVlKTtcbiAgICBpZiAobWV0YSkge1xuICAgICAgdGhpcy5wbGF5ZXIuc2V0T3JpZ2luKG1ldGEub3JpZ2luWzBdLCBtZXRhLm9yaWdpblsxXSk7XG4gICAgICBjb25zdCBib2R5ID0gdGhpcy5wbGF5ZXIuYm9keSBhcyBQaGFzZXIuUGh5c2ljcy5BcmNhZGUuQm9keTtcbiAgICAgIGlmIChib2R5KSB7XG4gICAgICAgIGJvZHkuc2V0U2l6ZShQTEFZRVJfQk9EWV9XLCBQTEFZRVJfQk9EWV9ILCBmYWxzZSk7XG4gICAgICAgIGJvZHkuc2V0T2Zmc2V0KFxuICAgICAgICAgIChtZXRhLmZyYW1lVyAtIFBMQVlFUl9CT0RZX1cpIC8gMixcbiAgICAgICAgICBtZXRhLm9yaWdpblsxXSAqIG1ldGEuZnJhbWVIIC0gUExBWUVSX0JPRFlfSCxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGtleSAhPT0gJ2V4cGxvcmVyX3dhbGsnKSB7XG4gICAgICB0aGlzLnBsYXllci5hbmltcy50aW1lU2NhbGUgPSAxO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGxheUdvbGVtQW5pbShlbnRpdHk6IEdvbGVtRW50aXR5LCBrZXk6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmIChlbnRpdHkuY3VycmVudEFuaW0gPT09IGtleSkgcmV0dXJuO1xuICAgIGVudGl0eS5jdXJyZW50QW5pbSA9IGtleTtcbiAgICBjb25zdCBtZXRhID0gdGhpcy5hbmltTWV0YS5nZXQoa2V5KTtcbiAgICBlbnRpdHkuc3ByaXRlLnBsYXkoa2V5LCB0cnVlKTtcbiAgICBpZiAobWV0YSkge1xuICAgICAgZW50aXR5LnNwcml0ZS5zZXRPcmlnaW4obWV0YS5vcmlnaW5bMF0sIG1ldGEub3JpZ2luWzFdKTtcbiAgICAgIGNvbnN0IGJvZHkgPSBlbnRpdHkuc3ByaXRlLmJvZHkgYXMgUGhhc2VyLlBoeXNpY3MuQXJjYWRlLkJvZHk7XG4gICAgICBpZiAoYm9keSkge1xuICAgICAgICBib2R5LnNldFNpemUoR09MRU1fQk9EWV9XLCBHT0xFTV9CT0RZX0gsIGZhbHNlKTtcbiAgICAgICAgYm9keS5zZXRPZmZzZXQoXG4gICAgICAgICAgKG1ldGEuZnJhbWVXIC0gR09MRU1fQk9EWV9XKSAvIDIsXG4gICAgICAgICAgbWV0YS5vcmlnaW5bMV0gKiBtZXRhLmZyYW1lSCAtIEdPTEVNX0JPRFlfSCxcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGtleSA9PT0gJ2dvbGVtX2lkbGUnKSB7XG4gICAgICBlbnRpdHkuc3ByaXRlLmFuaW1zLnRpbWVTY2FsZSA9IDE7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBHQU1FIEZMT1cgQ0FMTEJBQ0tTXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1BWF9MSVZFUztcbiAgICB0aGlzLmJ1aWxkQ2hhbWJlcigwKTtcbiAgICB0aGlzLnVwZGF0ZVRvdWNoR2FtZXBhZCh0cnVlKTtcbiAgfVxuXG4gIHJldHJ5Q2hhbWJlcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubGl2ZXMgPSBNQVhfTElWRVM7XG4gICAgdGhpcy5idWlsZENoYW1iZXIodGhpcy5jaGFtYmVySW5kZXgpO1xuICAgIHRoaXMudXBkYXRlVG91Y2hHYW1lcGFkKHRydWUpO1xuICB9XG5cbiAgbmV4dENoYW1iZXIoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxpdmVzID0gTUFYX0xJVkVTO1xuICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLmNoYW1iZXJJbmRleCArIDE7XG4gICAgaWYgKG5leHRJZHggPCBDSEFNQkVSUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuYnVpbGRDaGFtYmVyKG5leHRJZHgpO1xuICAgICAgdGhpcy51cGRhdGVUb3VjaEdhbWVwYWQodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHJpZ2dlclZpY3RvcnkoKTtcbiAgICB9XG4gIH1cblxuICBvblB1enpsZVNvbHZlZChwdXp6bGVJZDogc3RyaW5nLCBib251czogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICBpZiAodGhpcy5zY29yZSA+IHRoaXMuaGlnaFNjb3JlKSB7XG4gICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICBzYXZlU3RhdGUoJ2lycmF0aW9uYWxfcm9vdF9zYXZlJywge1xuICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICBoaWdoU2NvcmU6IHRoaXMuaGlnaFNjb3JlLFxuICAgICAgICBoaWdoZXN0Q2hhbWJlcjogdGhpcy5jaGFtYmVySW5kZXgsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBkb29yID0gdGhpcy5kb29ycy5maW5kKFxuICAgICAgKGQpID0+XG4gICAgICAgIChkLnBsYWNlbWVudC5yb290UHV6emxlICYmIGQucGxhY2VtZW50LnJvb3RQdXp6bGUuaWQgPT09IHB1enpsZUlkKSB8fFxuICAgICAgICAoZC5wbGFjZW1lbnQudmF1bHRQdXp6bGUgJiYgZC5wbGFjZW1lbnQudmF1bHRQdXp6bGUuaWQgPT09IHB1enpsZUlkKSxcbiAgICApO1xuICAgIGlmIChkb29yICYmICFkb29yLnVubG9ja2VkKSB7XG4gICAgICBkb29yLnVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIGRvb3Iuc3ByaXRlLnNldEZyYW1lKDEpO1xuICAgICAgZG9vci5wbGFxdWVCZy5zZXRTdHJva2VTdHlsZSgyLCAweGY3YzU1MiwgMSk7XG4gICAgICBkb29yLnBsYXF1ZVRleHQuc2V0VGV4dCgnT1BFTicpO1xuICAgICAgZG9vci5wbGFxdWVUZXh0LnNldENvbG9yKCcjZmZlNDljJyk7XG4gICAgICBkb29yLnJ1bmVHbG93LnNldFNjYWxlKDEuOCkuc2V0QWxwaGEoMC44NSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5mbGFzaCgyNjAsIDQyLCAyMTAsIDE0MCwgZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIENhbG0gZG93biBnb2xlbXMgd2hlbiBhIGxvY2sgaXMgc29sdmVkXG4gICAgZm9yIChjb25zdCBnIG9mIHRoaXMuZ29sZW1zKSB7XG4gICAgICBnLmFsZXJ0VGltZXIgPSAwO1xuICAgIH1cbiAgICB0aGlzLnVpLnNldEdvbGVtQWxlcnQoZmFsc2UpO1xuICAgIHRoaXMudXBkYXRlRXhpdFZpc3VhbHMoKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgICB0aGlzLnVwZGF0ZVRvdWNoR2FtZXBhZCh0cnVlKTtcbiAgfVxuXG4gIGFsZXJ0TmVhcmVzdEdvbGVtKCk6IHZvaWQge1xuICAgIGxldCBuZWFyZXN0OiBHb2xlbUVudGl0eSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdvbGVtcykge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguYWJzKGcuc3ByaXRlLnggLSB0aGlzLnBsYXllci54KTtcbiAgICAgIGlmIChkaXN0IDwgYmVzdERpc3QpIHtcbiAgICAgICAgYmVzdERpc3QgPSBkaXN0O1xuICAgICAgICBuZWFyZXN0ID0gZztcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKG5lYXJlc3QpIHtcbiAgICAgIG5lYXJlc3QuYWxlcnRUaW1lciA9IDYuNTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZ29sZW1BbGVydCcsIDEuMCwgMC44NSk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA4KTtcbiAgICAgIHRoaXMudWkuc2V0R29sZW1BbGVydCh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy51cGRhdGVUb3VjaEdhbWVwYWQodHJ1ZSk7XG4gIH1cblxuICBvbkNsb3NlUHV6emxlKCk6IHZvaWQge1xuICAgIHRoaXMudXBkYXRlVG91Y2hHYW1lcGFkKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyk7XG4gIH1cblxuICBpbnNwZWN0TmVhcmVzdCgpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMudWkuaXNQdXp6bGVPcGVuKCkpIHJldHVybiBmYWxzZTtcblxuICAgIGlmICh0aGlzLm5lYXJFeGl0ICYmIHRoaXMuYWxsTG9ja3NVbmxvY2tlZCgpKSB7XG4gICAgICB0aGlzLm9uRW50ZXJFeGl0UG9ydGFsKCk7XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5uZWFyZXN0TG9jayAmJiAhdGhpcy5uZWFyZXN0TG9jay51bmxvY2tlZCkge1xuICAgICAgdGhpcy5wbGF5ZXIuc2V0VmVsb2NpdHlYKDApO1xuICAgICAgdGhpcy5wbGF5UGxheWVyQW5pbSgnZXhwbG9yZXJfaWRsZScpO1xuICAgICAgdGhpcy51cGRhdGVUb3VjaEdhbWVwYWQoZmFsc2UpO1xuICAgICAgaWYgKHRoaXMubmVhcmVzdExvY2sucGxhY2VtZW50LnR5cGUgPT09ICdyb290JyAmJiB0aGlzLm5lYXJlc3RMb2NrLnBsYWNlbWVudC5yb290UHV6emxlKSB7XG4gICAgICAgIHRoaXMudWkub3BlblJvb3RQdXp6bGUodGhpcy5uZWFyZXN0TG9jay5wbGFjZW1lbnQucm9vdFB1enpsZSk7XG4gICAgICAgIHJldHVybiB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMubmVhcmVzdExvY2sucGxhY2VtZW50LnR5cGUgPT09ICd2YXVsdCcgJiYgdGhpcy5uZWFyZXN0TG9jay5wbGFjZW1lbnQudmF1bHRQdXp6bGUpIHtcbiAgICAgICAgdGhpcy51aS5vcGVuVmF1bHRQdXp6bGUodGhpcy5uZWFyZXN0TG9jay5wbGFjZW1lbnQudmF1bHRQdXp6bGUpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGZhbHNlO1xuICB9XG5cbiAgcHJpdmF0ZSBhbGxMb2Nrc1VubG9ja2VkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmRvb3JzLmV2ZXJ5KChkKSA9PiBkLnVubG9ja2VkKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRXhpdFZpc3VhbHMoKTogdm9pZCB7XG4gICAgY29uc3QgcmVhZHkgPSB0aGlzLmFsbExvY2tzVW5sb2NrZWQoKTtcbiAgICBpZiAocmVhZHkpIHtcbiAgICAgIHRoaXMuZXhpdFBvcnRhbC5jbGVhclRpbnQoKS5zZXRBbHBoYSgxKTtcbiAgICAgIHRoaXMuZXhpdFBsYXF1ZS5zZXRUZXh0KCdFWElUIE9QRU4gXHUyMDE0IEVOVEVSJyk7XG4gICAgICB0aGlzLmV4aXRQbGFxdWUuc2V0Q29sb3IoJyMzNGY1YTgnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbGVmdCA9IHRoaXMuZG9vcnMuZmlsdGVyKChkKSA9PiAhZC51bmxvY2tlZCkubGVuZ3RoO1xuICAgICAgdGhpcy5leGl0UG9ydGFsLnNldFRpbnQoMHg2YjgyODUpLnNldEFscGhhKDAuNDUpO1xuICAgICAgdGhpcy5leGl0UGxhcXVlLnNldFRleHQoYEVYSVQgU0VBTEVEICgke2xlZnR9IExPQ0tTKWApO1xuICAgICAgdGhpcy5leGl0UGxhcXVlLnNldENvbG9yKCcjZjdjNTUyJyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvbkVudGVyRXhpdFBvcnRhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnBsYXllci5zZXRWZWxvY2l0eSgwLCAwKTtcbiAgICB0aGlzLnVwZGF0ZVRvdWNoR2FtZXBhZChmYWxzZSk7XG4gICAgdGhpcy5zY29yZSArPSAyNTA7XG4gICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5oaWdoU2NvcmUgPSB0aGlzLnNjb3JlO1xuICAgICAgc2F2ZVN0YXRlKCdpcnJhdGlvbmFsX3Jvb3Rfc2F2ZScsIHtcbiAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgICAgaGlnaGVzdENoYW1iZXI6IHRoaXMuY2hhbWJlckluZGV4ICsgMSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLnN5bmNIdWQoKTtcblxuICAgIGlmICh0aGlzLmNoYW1iZXJJbmRleCArIDEgPj0gQ0hBTUJFUlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnRyaWdnZXJWaWN0b3J5KCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndmljdG9yeScsIDEuMCwgMC44NSk7XG4gICAgICB0aGlzLnVpLnNob3dDaGFtYmVyQ2xlYXIodGhpcy5jaGFtYmVySW5kZXgsIHRoaXMuc2NvcmUsIHRoaXMubGl2ZXMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlclZpY3RvcnkoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICd2aWN0b3J5JztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3ZpY3RvcnknLCAxLjA1LCAwLjkpO1xuICAgIHRoaXMudXBkYXRlVG91Y2hHYW1lcGFkKGZhbHNlKTtcbiAgICB0aGlzLnVpLnNob3dWaWN0b3J5KHRoaXMuc2NvcmUsIHRoaXMuaGlnaFNjb3JlKTtcbiAgfVxuXG4gIHByaXZhdGUgb25Hb2xlbUhpdFBsYXllcihnb2xlbTogR29sZW1FbnRpdHkpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGxheWVySW52dWxuVGltZXIgPiAwKSByZXR1cm47XG4gICAgaWYgKHRoaXMudWkuaXNQdXp6bGVPcGVuKCkpIHtcbiAgICAgIHRoaXMudWkuY2xvc2VBbGxQdXp6bGVzKGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMucGxheWVySW52dWxuVGltZXIgPSAyLjE7XG4gICAgdGhpcy5wbGF5ZXJIdXJ0VGltZXIgPSAwLjU7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdsYW50ZXJuRGltJywgMS4wLCAwLjkpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMTIpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMzApO1xuXG4gICAgLy8gS25vY2tiYWNrIGF3YXkgZnJvbSBnb2xlbVxuICAgIGNvbnN0IHB1c2hEaXIgPSB0aGlzLnBsYXllci54IDwgZ29sZW0uc3ByaXRlLnggPyAtMSA6IDE7XG4gICAgdGhpcy5wbGF5ZXIuc2V0VmVsb2NpdHkocHVzaERpciAqIDI0MCwgLTI4MCk7XG4gICAgdGhpcy5wbGF5UGxheWVyQW5pbSgnZXhwbG9yZXJfaHVydCcpO1xuXG4gICAgLy8gUGhhc2VyIDQgZGFtYWdlIGZpbGwgdGludFxuICAgIHRoaXMucGxheWVyLnNldFRpbnQoMHhmZjZiNmIpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuRklMTCk7XG4gICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDE4MCwgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucGxheWVyICYmIHRoaXMucGxheWVyLmFjdGl2ZSkge1xuICAgICAgICB0aGlzLnBsYXllci5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIENhbG0gZ29sZW0gYnJpZWZseSBhZnRlciBhIGhpdCBzbyBwbGF5ZXIgaXNuJ3QgdHJhcHBlZFxuICAgIGdvbGVtLmFsZXJ0VGltZXIgPSAxLjU7XG5cbiAgICB0aGlzLnVwZGF0ZUxhbnRlcm5WaXN1YWxzKCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG5cbiAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICB0aGlzLnNjcmVlblN0YXRlID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMucGxheWVyLnNldFZlbG9jaXR5KDAsIDApO1xuICAgICAgdGhpcy51aS5zZXRHb2xlbUFsZXJ0KGZhbHNlKTtcbiAgICAgIHRoaXMudXBkYXRlVG91Y2hHYW1lcGFkKGZhbHNlKTtcbiAgICAgIHRoaXMudWkuc2hvd0dhbWVPdmVyKENIQU1CRVJTW3RoaXMuY2hhbWJlckluZGV4XS5uYW1lLCB0aGlzLnNjb3JlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUxhbnRlcm5WaXN1YWxzKCk6IHZvaWQge1xuICAgIGNvbnN0IHJhdGlvID0gdGhpcy5saXZlcyAvIE1BWF9MSVZFUztcbiAgICBjb25zdCBzY2FsZSA9IDAuNjUgKyByYXRpbyAqIDEuMjU7XG4gICAgY29uc3QgYWxwaGEgPSAwLjE4ICsgcmF0aW8gKiAwLjYyO1xuICAgIHRoaXMubGFudGVybkdsb3cuc2V0U2NhbGUoc2NhbGUpLnNldEFscGhhKGFscGhhKTtcbiAgICAvLyBEZWVwZW4gZGFya25lc3MgYXMgbGFudGVybiBkaW1zXG4gICAgdGhpcy5kYXJrbmVzc092ZXJsYXkuc2V0RmlsbFN0eWxlKDB4MDUwYzBmLCAwLjEgKyAoMSAtIHJhdGlvKSAqIDAuNDQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVUb3VjaEdhbWVwYWQoYWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgaWYgKCFhY3RpdmUpIHtcbiAgICAgIHNldFRvdWNoQ29udHJvbHMobnVsbCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHNldFRvdWNoQ29udHJvbHMoe1xuICAgICAgZHBhZDogJ2Fycm93cycsXG4gICAgICBhOiB7IGxhYmVsOiAnSlVNUCcsIGtleTogJ0tleVcnIH0sXG4gICAgICBiOiB7IGxhYmVsOiAnSU5TUEVDVCcsIGtleTogJ0tleUUnIH0sXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNIdWQoKTogdm9pZCB7XG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5saXZlcywgTUFYX0xJVkVTLCBDSEFNQkVSU1t0aGlzLmNoYW1iZXJJbmRleF0ubmFtZSwgdGhpcy5zY29yZSk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG4gIC8vIE1BSU4gVVBEQVRFIExPT1BcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICB1cGRhdGUodGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YSAvIDEwMDAsIDAuMDUpO1xuXG4gICAgLy8gUGFyYWxsYXggc2Nyb2xsIHN5bmNlZCB0byBjYW1lcmFcbiAgICBjb25zdCBjYW1YID0gdGhpcy5jYW1lcmFzLm1haW4uc2Nyb2xsWDtcbiAgICB0aGlzLmJnRmFyLnRpbGVQb3NpdGlvblggPSBjYW1YICogMC4yO1xuICAgIHRoaXMuYmdNaWQudGlsZVBvc2l0aW9uWCA9IGNhbVggKiAwLjU7XG5cbiAgICAvLyBBbWJpZW50IGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0ub2JqLnkgPSBtLmJhc2VZICsgTWF0aC5zaW4odGltZSAqIDAuMDAxNCAqIG0uc3BlZWQgKyBtLnBoYXNlKSAqIDEwO1xuICAgIH1cblxuICAgIC8vIFB1bHNlIHVubG9ja2VkL2xvY2tlZCBkb29yIGdsb3dzXG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZG9vcnMpIHtcbiAgICAgIGNvbnN0IHB1bHNlID0gZC51bmxvY2tlZFxuICAgICAgICA/IDAuNzIgKyBNYXRoLnNpbih0aW1lICogMC4wMDMpICogMC4xMlxuICAgICAgICA6IDAuNDIgKyBNYXRoLnNpbih0aW1lICogMC4wMDUpICogMC4xODtcbiAgICAgIGQucnVuZUdsb3cuc2V0QWxwaGEocHVsc2UpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycpIHtcbiAgICAgIC8vIEdlbnRsZSBpZGxlIGFuaW1hdGlvbiBvbiB0aXRsZSBzY3JlZW5cbiAgICAgIHRoaXMudXBkYXRlTGFudGVyblBvc2l0aW9uKHRpbWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnBsYXllckludnVsblRpbWVyID4gMCkge1xuICAgICAgdGhpcy5wbGF5ZXJJbnZ1bG5UaW1lciA9IE1hdGgubWF4KDAsIHRoaXMucGxheWVySW52dWxuVGltZXIgLSBkdCk7XG4gICAgICB0aGlzLnBsYXllci5zZXRBbHBoYShNYXRoLnNpbih0aW1lICogMC4wMykgPiAwID8gMSA6IDAuNDUpO1xuICAgICAgaWYgKHRoaXMucGxheWVySW52dWxuVGltZXIgPT09IDApIHtcbiAgICAgICAgdGhpcy5wbGF5ZXIuc2V0QWxwaGEoMSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMucGxheWVySHVydFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5wbGF5ZXJIdXJ0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnBsYXllckh1cnRUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICBpZiAoIXRoaXMudWkuaXNQdXp6bGVPcGVuKCkpIHtcbiAgICAgIHRoaXMudXBkYXRlUGxheWVyTW92ZW1lbnQoKTtcbiAgICAgIHRoaXMudXBkYXRlR29sZW1zKGR0LCB0aW1lKTtcbiAgICAgIHRoaXMuY2hlY2tOZWFyYnlJbnRlcmFjdGFibGVzKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheWVyLnNldFZlbG9jaXR5WCgwKTtcbiAgICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdvbGVtcykge1xuICAgICAgICBnLnNwcml0ZS5zZXRWZWxvY2l0eVgoMCk7XG4gICAgICAgIHRoaXMucGxheUdvbGVtQW5pbShnLCAnZ29sZW1faWRsZScpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMudXBkYXRlTGFudGVyblBvc2l0aW9uKHRpbWUpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVMYW50ZXJuUG9zaXRpb24odGltZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZmFjaW5nRGlyID0gdGhpcy5wbGF5ZXIuZmxpcFggPyAtMSA6IDE7XG4gICAgY29uc3QgZmxpY2tlciA9IDEgKyBNYXRoLnNpbih0aW1lICogMC4wMDcpICogMC4wNDtcbiAgICBjb25zdCByYXRpbyA9IHRoaXMubGl2ZXMgLyBNQVhfTElWRVM7XG4gICAgdGhpcy5sYW50ZXJuR2xvdy5zZXRQb3NpdGlvbih0aGlzLnBsYXllci54ICsgZmFjaW5nRGlyICogMzAsIHRoaXMucGxheWVyLnkgLSA3NCk7XG4gICAgdGhpcy5sYW50ZXJuR2xvdy5zZXRTY2FsZSgoMC42NSArIHJhdGlvICogMS4yNSkgKiBmbGlja2VyKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUGxheWVyTW92ZW1lbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGxheWVySHVydFRpbWVyID4gMCkgcmV0dXJuO1xuXG4gICAgbGV0IG1vdmVYID0gMDtcbiAgICBsZXQgd2FudEp1bXAgPSBmYWxzZTtcbiAgICBsZXQgd2FudEludGVyYWN0ID0gZmFsc2U7XG5cbiAgICBpZiAodGhpcy5jdXJzb3JzLmxlZnQuaXNEb3duIHx8IHRoaXMua2V5QS5pc0Rvd24pIG1vdmVYIC09IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycy5yaWdodC5pc0Rvd24gfHwgdGhpcy5rZXlELmlzRG93bikgbW92ZVggKz0gMTtcblxuICAgIGlmIChQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5jdXJzb3JzLnVwKSB8fCBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuSnVzdERvd24odGhpcy5rZXlXKSkge1xuICAgICAgd2FudEp1bXAgPSB0cnVlO1xuICAgIH1cbiAgICBpZiAoUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5RSkgfHwgUGhhc2VyLklucHV0LktleWJvYXJkLkp1c3REb3duKHRoaXMua2V5U3BhY2UpKSB7XG4gICAgICBpZiAodGhpcy5uZWFyZXN0TG9jayB8fCAodGhpcy5uZWFyRXhpdCAmJiB0aGlzLmFsbExvY2tzVW5sb2NrZWQoKSkpIHtcbiAgICAgICAgd2FudEludGVyYWN0ID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHdhbnRKdW1wID0gdHJ1ZTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBIYXJkd2FyZSBHYW1lcGFkIHN1cHBvcnRcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAocGFkcykge1xuICAgICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgICBpZiAoIXBhZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGF4ID0gcGFkLmF4ZXNbMF0gPz8gMDtcbiAgICAgICAgaWYgKGF4IDwgLTAuMjUgfHwgcGFkLmJ1dHRvbnNbMTRdPy5wcmVzc2VkKSBtb3ZlWCA9IC0xO1xuICAgICAgICBlbHNlIGlmIChheCA+IDAuMjUgfHwgcGFkLmJ1dHRvbnNbMTVdPy5wcmVzc2VkKSBtb3ZlWCA9IDE7XG4gICAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCkgd2FudEp1bXAgPSB0cnVlO1xuICAgICAgICBpZiAocGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQpIHdhbnRJbnRlcmFjdCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHdhbnRJbnRlcmFjdCkge1xuICAgICAgdGhpcy5pbnNwZWN0TmVhcmVzdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHNwZWVkID0gMjYwO1xuICAgIHRoaXMucGxheWVyLnNldFZlbG9jaXR5WChtb3ZlWCAqIHNwZWVkKTtcblxuICAgIGNvbnN0IGJvZHkgPSB0aGlzLnBsYXllci5ib2R5IGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5Cb2R5O1xuICAgIGNvbnN0IG9uR3JvdW5kID0gYm9keS5ibG9ja2VkLmRvd24gfHwgYm9keS50b3VjaGluZy5kb3duO1xuXG4gICAgaWYgKHdhbnRKdW1wICYmIG9uR3JvdW5kKSB7XG4gICAgICB0aGlzLnBsYXllci5zZXRWZWxvY2l0eVkoLTU0MCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2p1bXAnLCAxLjAsIDAuNTUpO1xuICAgIH1cblxuICAgIGlmIChtb3ZlWCAhPT0gMCkge1xuICAgICAgdGhpcy5wbGF5ZXIuc2V0RmxpcFgobW92ZVggPCAwKTtcbiAgICAgIHRoaXMucGxheVBsYXllckFuaW0oJ2V4cGxvcmVyX3dhbGsnKTtcbiAgICAgIGNvbnN0IG1ldGEgPSB0aGlzLmFuaW1NZXRhLmdldCgnZXhwbG9yZXJfd2FsaycpO1xuICAgICAgaWYgKG1ldGEpIHtcbiAgICAgICAgY29uc3QgcmF0ZSA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgICAgIChzcGVlZCAqIG1ldGEuY3ljbGVTZWNvbmRzKSAvIChtZXRhLnN0cmlkZUhlaWdodHMgKiAxMzYpLFxuICAgICAgICAgIDAuNixcbiAgICAgICAgICAyLjAsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMucGxheWVyLmFuaW1zLnRpbWVTY2FsZSA9IHJhdGU7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGxheVBsYXllckFuaW0oJ2V4cGxvcmVyX2lkbGUnKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUdvbGVtcyhkdDogbnVtYmVyLCB0aW1lOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsZXQgYW55QWxlcnRlZCA9IGZhbHNlO1xuICAgIGZvciAoY29uc3QgZyBvZiB0aGlzLmdvbGVtcykge1xuICAgICAgaWYgKGcuYWxlcnRUaW1lciA+IDApIHtcbiAgICAgICAgYW55QWxlcnRlZCA9IHRydWU7XG4gICAgICAgIGcuYWxlcnRUaW1lciA9IE1hdGgubWF4KDAsIGcuYWxlcnRUaW1lciAtIGR0KTtcbiAgICAgICAgY29uc3QgZHggPSB0aGlzLnBsYXllci54IC0gZy5zcHJpdGUueDtcbiAgICAgICAgY29uc3QgZGlyID0gZHggPj0gMCA/IDEgOiAtMTtcbiAgICAgICAgZy5kaXIgPSBkaXI7XG4gICAgICAgIGcuc3ByaXRlLnNldEZsaXBYKGRpciA8IDApO1xuICAgICAgICBnLnNwcml0ZS5zZXRWZWxvY2l0eVgoZGlyICogZy5jaGFzZVNwZWVkKTtcbiAgICAgICAgdGhpcy5wbGF5R29sZW1BbmltKGcsICdnb2xlbV9jaGFzZScpO1xuICAgICAgICBjb25zdCBtZXRhID0gdGhpcy5hbmltTWV0YS5nZXQoJ2dvbGVtX2NoYXNlJyk7XG4gICAgICAgIGlmIChtZXRhKSB7XG4gICAgICAgICAgZy5zcHJpdGUuYW5pbXMudGltZVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgICAgICAoZy5jaGFzZVNwZWVkICogbWV0YS5jeWNsZVNlY29uZHMpIC8gKG1ldGEuc3RyaWRlSGVpZ2h0cyAqIDE3NiksXG4gICAgICAgICAgICAwLjcsXG4gICAgICAgICAgICAxLjksXG4gICAgICAgICAgKTtcbiAgICAgICAgfVxuICAgICAgICBnLmFsZXJ0VGV4dC5zZXRWaXNpYmxlKHRydWUpLnNldFBvc2l0aW9uKGcuc3ByaXRlLngsIGcuc3ByaXRlLnkgLSAxOTUgKyBNYXRoLnNpbih0aW1lICogMC4wMTUpICogNCk7XG4gICAgICAgIGcuZXllR2xvdy5zZXRBbHBoYSgwLjc1KS5zZXRQb3NpdGlvbihnLnNwcml0ZS54ICsgZGlyICogMjQsIGcuc3ByaXRlLnkgLSAxMzUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gUGF0cm9sIGNhbG1seSBiZXR3ZWVuIG1pblggYW5kIG1heFhcbiAgICAgICAgaWYgKGcuc3ByaXRlLnggPD0gZy5taW5YKSBnLmRpciA9IDE7XG4gICAgICAgIGVsc2UgaWYgKGcuc3ByaXRlLnggPj0gZy5tYXhYKSBnLmRpciA9IC0xO1xuICAgICAgICBnLnNwcml0ZS5zZXRGbGlwWChnLmRpciA8IDApO1xuICAgICAgICBnLnNwcml0ZS5zZXRWZWxvY2l0eVgoZy5kaXIgKiBnLnBhdHJvbFNwZWVkKTtcbiAgICAgICAgdGhpcy5wbGF5R29sZW1BbmltKGcsICdnb2xlbV93YWxrJyk7XG4gICAgICAgIGNvbnN0IG1ldGEgPSB0aGlzLmFuaW1NZXRhLmdldCgnZ29sZW1fd2FsaycpO1xuICAgICAgICBpZiAobWV0YSkge1xuICAgICAgICAgIGcuc3ByaXRlLmFuaW1zLnRpbWVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgICAgICAgKGcucGF0cm9sU3BlZWQgKiBtZXRhLmN5Y2xlU2Vjb25kcykgLyAobWV0YS5zdHJpZGVIZWlnaHRzICogMTc2KSxcbiAgICAgICAgICAgIDAuNixcbiAgICAgICAgICAgIDEuNixcbiAgICAgICAgICApO1xuICAgICAgICB9XG4gICAgICAgIGcuYWxlcnRUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBnLmV5ZUdsb3cuc2V0QWxwaGEoMCk7XG4gICAgICB9XG4gICAgfVxuICAgIHRoaXMudWkuc2V0R29sZW1BbGVydChhbnlBbGVydGVkKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tOZWFyYnlJbnRlcmFjdGFibGVzKCk6IHZvaWQge1xuICAgIHRoaXMubmVhcmVzdExvY2sgPSBudWxsO1xuICAgIGZvciAoY29uc3QgZCBvZiB0aGlzLmRvb3JzKSB7XG4gICAgICBpZiAoIWQudW5sb2NrZWQgJiYgTWF0aC5hYnModGhpcy5wbGF5ZXIueCAtIGQuc3ByaXRlLngpIDwgMTE1KSB7XG4gICAgICAgIHRoaXMubmVhcmVzdExvY2sgPSBkO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLm5lYXJFeGl0ID0gTWF0aC5hYnModGhpcy5wbGF5ZXIueCAtIHRoaXMuZXhpdFBvcnRhbC54KSA8IDEyMDtcblxuICAgIGlmICh0aGlzLm5lYXJlc3RMb2NrKSB7XG4gICAgICBjb25zdCBsYWJlbCA9XG4gICAgICAgIHRoaXMubmVhcmVzdExvY2sucGxhY2VtZW50LnR5cGUgPT09ICdyb290J1xuICAgICAgICAgID8gYEluc3BlY3QgUm9vdCBMb2NrICgke3RoaXMubmVhcmVzdExvY2sucGxhY2VtZW50LnJvb3RQdXp6bGUhLmxhYmVsfSkgW0UgLyBTcGFjZV1gXG4gICAgICAgICAgOiBgSW5zcGVjdCBWYXVsdCBHYXRlIFtFIC8gU3BhY2VdYDtcbiAgICAgIHRoaXMudWkuc2V0SW50ZXJhY3RQcm9tcHQobGFiZWwpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5uZWFyRXhpdCkge1xuICAgICAgaWYgKHRoaXMuYWxsTG9ja3NVbmxvY2tlZCgpKSB7XG4gICAgICAgIHRoaXMudWkuc2V0SW50ZXJhY3RQcm9tcHQoJ0VudGVyIEV4aXQgU2FuY3R1YXJ5IFtFIC8gU3BhY2VdJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnVpLnNldEludGVyYWN0UHJvbXB0KCdVbmxvY2sgQWxsIENoYW1iZXIgTG9ja3MgdG8gVW5zZWFsIEV4aXQnKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy51aS5zZXRJbnRlcmFjdFByb21wdChudWxsKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyRGVidWdIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3QgZ2V0RGVidWdTdGF0ZSA9ICgpOiBHYW1lRGVidWdTdGF0ZSA9PiAoe1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlblN0YXRlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IHRoaXMuaGlnaFNjb3JlLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBtYXhMaXZlczogTUFYX0xJVkVTLFxuICAgICAgY2hhbWJlcjogdGhpcy5jaGFtYmVySW5kZXggKyAxLFxuICAgICAgdG90YWxDaGFtYmVyczogQ0hBTUJFUlMubGVuZ3RoLFxuICAgICAgdW5sb2NrZWRDb3VudDogdGhpcy5kb29ycy5maWx0ZXIoKGQpID0+IGQudW5sb2NrZWQpLmxlbmd0aCxcbiAgICAgIHRvdGFsTG9ja3M6IHRoaXMuZG9vcnMubGVuZ3RoLFxuICAgICAgYWN0aXZlUHV6emxlOiB0aGlzLnVpLmdldEFjdGl2ZVB1enpsZVR5cGUoKSxcbiAgICAgIGdvbGVtQWxlcnRlZDogdGhpcy5nb2xlbXMuc29tZSgoZykgPT4gZy5hbGVydFRpbWVyID4gMCksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLnBsYXllcj8ueCA/PyAwKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnBsYXllcj8ueSA/PyAwKSxcbiAgICAgICAgdng6IE1hdGgucm91bmQoKHRoaXMucGxheWVyPy5ib2R5IGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5Cb2R5KT8udmVsb2NpdHkueCA/PyAwKSxcbiAgICAgICAgdnk6IE1hdGgucm91bmQoKHRoaXMucGxheWVyPy5ib2R5IGFzIFBoYXNlci5QaHlzaWNzLkFyY2FkZS5Cb2R5KT8udmVsb2NpdHkueSA/PyAwKSxcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgICAgcmV0dXJuIGdldERlYnVnU3RhdGUoKTtcbiAgICAgIH0sXG4gICAgICBzaW06IChzZWNvbmRzOiBudW1iZXIpID0+IHtcbiAgICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICB0aGlzLnBoeXNpY3Mud29ybGQuc3RlcCgxIC8gNjApO1xuICAgICAgICAgIHRoaXMudXBkYXRlKHRoaXMudGltZS5ub3cgKyBpICogMTYuNjcsIDE2LjY3KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlOiAoKSA9PiB0aGlzLnNjZW5lLnBhdXNlKCksXG4gICAgICByZXN1bWU6ICgpID0+IHRoaXMuc2NlbmUucmVzdW1lKCksXG4gICAgICBvcGVuTmVhcmVzdExvY2s6ICgpID0+IHRoaXMuaW5zcGVjdE5lYXJlc3QoKSxcbiAgICAgIHRyaWdnZXJHb2xlbUFsZXJ0OiAoKSA9PiB0aGlzLmFsZXJ0TmVhcmVzdEdvbGVtKCksXG4gICAgfTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFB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T0FBTztBQUFBLElBQ2YsaUJBQWlCO0FBQUEsSUFDakIsT0FBTztBQUFBLE1BQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLElBQzNCO0FBQUEsSUFDQSxRQUFRO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxjQUFjO0FBQUEsSUFDaEI7QUFBQSxJQUNBLFNBQVM7QUFBQSxNQUNQLFNBQVM7QUFBQSxNQUNULFFBQVE7QUFBQSxRQUNOLFNBQVMsRUFBRSxHQUFHLEdBQUcsR0FBRyxFQUFFO0FBQUEsUUFDdEIsT0FBTztBQUFBLE1BQ1Q7QUFBQSxJQUNGO0FBQUEsSUFDQSxXQUFXO0FBQUEsTUFDVCxVQUFVLENBQUMsZUFBNEI7QUFDckMsdUNBQStCLFVBQVU7QUFDekMsbUJBQVcsU0FBUyxJQUFJLFNBQVMsS0FBSztBQUN0QyxtQkFBVyxTQUFTLElBQUksTUFBTSxFQUFFO0FBRWhDLGNBQU0sU0FBUyxXQUFXO0FBQzFCLFlBQUksUUFBUTtBQUNWLGlCQUFPLGlCQUFpQixvQkFBb0IsQ0FBQyxNQUFNO0FBQ2pELGNBQUUsZUFBZTtBQUFBLFVBQ25CLENBQUM7QUFBQSxRQUNIO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxJQUNBLE9BQU8sQ0FBQyxXQUFXLGNBQWM7QUFBQSxFQUNuQztBQUVBLFNBQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJhdWRpbyIsICJQaGFzZXIiLCAiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiZ2FtZSIsICJQaGFzZXIiXQp9Cg==
