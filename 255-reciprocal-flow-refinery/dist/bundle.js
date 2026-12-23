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

  // ../tmp/pf-build-phaser-shim-g5rktM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-g5rktM/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/RefineryScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/math/fractions.ts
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
  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }
  function simplify(f) {
    const g = gcd(f.num, f.den);
    return { num: f.num / g, den: f.den / g };
  }
  function fractionsEqual(a, b) {
    return a.num * b.den === b.num * a.den;
  }
  function divideFractions(dividend, divisor) {
    const raw = {
      num: dividend.num * divisor.den,
      den: dividend.den * divisor.num
    };
    return { raw, simplified: simplify(raw) };
  }
  function isCommonMultiple(candidate, denA, denB) {
    return candidate >= 2 && candidate % denA === 0 && candidate % denB === 0;
  }
  function toMixedNumber(f) {
    const s = simplify(f);
    const whole = Math.floor(s.num / s.den);
    const remNum = s.num % s.den;
    return { whole, remNum, remDen: s.den };
  }
  function formatMixedText(f) {
    const m = toMixedNumber(f);
    if (m.remNum === 0) return `${m.whole}`;
    if (m.whole === 0) return `${m.remNum}/${m.remDen}`;
    return `${m.whole} ${m.remNum}/${m.remDen}`;
  }
  function fractionValue(f) {
    return f.den > 0 ? f.num / f.den : 0;
  }
  var CURATED_BATCHES = [
    { dividend: { num: 3, den: 4 }, divisor: { num: 1, den: 2 }, tier: 1 },
    // 3/2 = 1 1/2 (LCM 4)
    { dividend: { num: 3, den: 4 }, divisor: { num: 2, den: 5 }, tier: 1 },
    // 15/8 = 1 7/8 (LCM 20)
    { dividend: { num: 5, den: 6 }, divisor: { num: 1, den: 3 }, tier: 2 },
    // 5/2 = 2 1/2 (LCM 6, Cold Syrup!)
    { dividend: { num: 2, den: 3 }, divisor: { num: 1, den: 4 }, tier: 2 },
    // 8/3 = 2 2/3 (LCM 12)
    { dividend: { num: 4, den: 5 }, divisor: { num: 1, den: 2 }, tier: 2 },
    // 8/5 = 1 3/5 (LCM 10)
    { dividend: { num: 7, den: 8 }, divisor: { num: 1, den: 3 }, tier: 3 },
    // 21/8 = 2 5/8 (LCM 24, Cold Syrup!)
    { dividend: { num: 5, den: 6 }, divisor: { num: 2, den: 5 }, tier: 3 },
    // 25/12 = 2 1/12 (LCM 30)
    { dividend: { num: 7, den: 10 }, divisor: { num: 1, den: 4 }, tier: 3 },
    // 14/5 = 2 4/5 (LCM 20)
    { dividend: { num: 11, den: 12 }, divisor: { num: 3, den: 8 }, tier: 4 },
    // 22/9 = 2 4/9 (LCM 24, Cold Syrup!)
    { dividend: { num: 5, den: 8 }, divisor: { num: 2, den: 7 }, tier: 4 }
    // 35/16 = 2 3/16 (LCM 56 -> let's keep LCM <= 36!)
  ];
  CURATED_BATCHES[9] = { dividend: { num: 5, den: 8 }, divisor: { num: 3, den: 10 }, tier: 4 };
  CURATED_BATCHES[9] = { dividend: { num: 5, den: 9 }, divisor: { num: 1, den: 4 }, tier: 4 };
  var EXTRA_POOL = [
    { dividend: { num: 3, den: 5 }, divisor: { num: 1, den: 4 }, tier: 4 },
    { dividend: { num: 7, den: 8 }, divisor: { num: 2, den: 5 }, tier: 4 },
    { dividend: { num: 5, den: 6 }, divisor: { num: 3, den: 8 }, tier: 4 },
    { dividend: { num: 9, den: 10 }, divisor: { num: 2, den: 5 }, tier: 4 },
    { dividend: { num: 7, den: 12 }, divisor: { num: 1, den: 4 }, tier: 4 },
    { dividend: { num: 4, den: 5 }, divisor: { num: 3, den: 10 }, tier: 4 },
    { dividend: { num: 7, den: 9 }, divisor: { num: 1, den: 3 }, tier: 4 },
    { dividend: { num: 5, den: 8 }, divisor: { num: 1, den: 6 }, tier: 4 },
    { dividend: { num: 11, den: 12 }, divisor: { num: 1, den: 3 }, tier: 4 },
    { dividend: { num: 2, den: 3 }, divisor: { num: 2, den: 9 }, tier: 4 }
  ];
  function createBatchProblem(batchNumber) {
    const index = Math.max(0, batchNumber - 1);
    const spec = index < CURATED_BATCHES.length ? CURATED_BATCHES[index] : EXTRA_POOL[(index - CURATED_BATCHES.length) % EXTRA_POOL.length];
    const { raw, simplified } = divideFractions(spec.dividend, spec.divisor);
    const common = lcm(spec.dividend.den, spec.divisor.den);
    const isColdSyrup = batchNumber >= 3 && batchNumber % 3 === 0;
    return {
      batchNumber,
      dividend: { ...spec.dividend },
      divisor: { ...spec.divisor },
      lcmDen: common,
      exactQuotient: simplified,
      rawProduct: raw,
      isColdSyrup,
      tier: spec.tier
    };
  }
  var VALVE_UPGRADE_LEVELS = [
    { level: 1, flowMultiplier: 1, cost: 0 },
    { level: 2, flowMultiplier: 1.45, cost: 40 },
    { level: 3, flowMultiplier: 1.95, cost: 75 },
    { level: 4, flowMultiplier: 2.55, cost: 120 },
    { level: 5, flowMultiplier: 3.3, cost: 180 }
  ];
  function getValveUpgradeInfo(level) {
    const clamped = Math.max(1, Math.min(VALVE_UPGRADE_LEVELS.length, level));
    const current = VALVE_UPGRADE_LEVELS[clamped - 1];
    const next = VALVE_UPGRADE_LEVELS[clamped] ?? null;
    return {
      level: current.level,
      maxLevel: VALVE_UPGRADE_LEVELS.length,
      flowMultiplier: current.flowMultiplier,
      nextCost: next ? next.cost : null
    };
  }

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

  // src/systems/audio.ts
  var RefineryAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "reciprocal_refinery_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async unlockAndStart() {
      this.audio.unlock();
      if (!this.loaded) {
        this.loaded = true;
        await this.audio.load({
          bgm: "assets/audio/bgm_refinery.mp3",
          clink: "assets/audio/sfx_glass_clink.wav",
          valve: "assets/audio/sfx_valve_turn.wav",
          pour: "assets/audio/sfx_pour_bubble.wav",
          syrup: "assets/audio/sfx_syrup_glug.wav",
          tick: "assets/audio/sfx_gauge_tick.wav",
          success: "assets/audio/sfx_success.wav",
          overflow: "assets/audio/sfx_overflow.wav",
          upgrade: "assets/audio/sfx_upgrade.wav"
        });
      }
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      if (!this.loaded) return;
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var refineryAudio = new RefineryAudio();

  // src/systems/storage.ts
  var RECORDS_KEY = "refinery_records_v1";
  var DEFAULT_RECORDS = {
    highScore: 0,
    bestStreak: 0,
    totalBatches: 0
  };
  async function loadRecords() {
    const raw = await loadState(RECORDS_KEY, DEFAULT_RECORDS);
    return {
      highScore: Number.isFinite(raw?.highScore) ? Math.max(0, raw.highScore) : 0,
      bestStreak: Number.isFinite(raw?.bestStreak) ? Math.max(0, raw.bestStreak) : 0,
      totalBatches: Number.isFinite(raw?.totalBatches) ? Math.max(0, raw.totalBatches) : 0
    };
  }
  async function saveRecords(records) {
    await saveState(RECORDS_KEY, records);
  }

  // src/scenes/RefineryScene.ts
  var RefineryScene = class extends import_phaser.default.Scene {
    listener = null;
    records = { highScore: 0, bestStreak: 0, totalBatches: 0 };
    // Core game state
    screen = "title";
    phase = "align_gauge";
    score = 0;
    credits = 0;
    streak = 0;
    pressure = 0;
    maxPressure = 5;
    batchNumber = 1;
    batchesCleared = 0;
    valveLevel = 1;
    problem = createBatchProblem(1);
    // Player bench controls
    commonDen = 4;
    gaugeAligned = false;
    valveInverted = false;
    quotientNum = 1;
    quotientDen = 1;
    // Animation timers & visual state
    elapsed = 0;
    valveAngleDeg = 0;
    targetValveAngleDeg = 0;
    displayPressure = 0;
    pourProgress = 0;
    pourDuration = 2.2;
    pourOutcome = "exact";
    pourTargetVials = 0;
    resultTimer = 0;
    pourAudioCooldown = 0;
    gaugeTickCooldown = 0;
    screenShakeTimer = 0;
    paused = false;
    particles = [];
    statusMessage = "";
    statusTone = "neutral";
    // Display objects
    backdrop;
    graphics;
    overlayGraphics;
    valveSprite;
    gaugeSprite;
    rackSprite;
    labelTankTitle;
    labelTankFrac;
    labelValveCaption;
    labelGaugeCaption;
    labelRackTitle;
    labelSyrupBadge;
    vialLabels = [];
    tankTickLabels = [];
    geom;
    resizeHandler;
    constructor() {
      super({ key: "RefineryScene" });
    }
    setListener(listener) {
      this.listener = listener;
    }
    preload() {
      this.load.image("lab_backdrop", "assets/backgrounds/lab_backdrop.png");
      this.load.image("brass_valve", "assets/sprites/brass_valve.png");
      this.load.image("pressure_gauge", "assets/sprites/pressure_gauge.png");
      this.load.image("vial_rack", "assets/sprites/vial_rack.png");
    }
    create() {
      this.paused = false;
      this.particles = [];
      this.vialLabels = [];
      this.tankTickLabels = [];
      this.backdrop = this.add.image(0, 0, "lab_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.graphics = this.add.graphics().setDepth(2);
      this.rackSprite = this.add.image(0, 0, "vial_rack").setOrigin(0.5, 0.86).setDepth(3);
      this.valveSprite = this.add.image(0, 0, "brass_valve").setOrigin(0.5, 0.68).setDepth(5).setInteractive({ useHandCursor: true });
      this.gaugeSprite = this.add.image(0, 0, "pressure_gauge").setOrigin(0.5, 0.68).setDepth(5);
      this.overlayGraphics = this.add.graphics().setDepth(6);
      const fontTitle = {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#e7c073",
        stroke: "#0a0f14",
        strokeThickness: 4
      };
      const fontMono = {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        color: "#ffd36e",
        stroke: "#0a0f14",
        strokeThickness: 4
      };
      this.labelTankTitle = this.add.text(0, 0, "STORAGE TANK (1 L)", fontTitle).setOrigin(0.5, 1).setDepth(7);
      this.labelTankFrac = this.add.text(0, 0, "3/4 L", { ...fontMono, fontSize: "17px" }).setOrigin(0.5, 0).setDepth(7);
      this.labelValveCaption = this.add.text(0, 0, "RECIPROCAL VALVE", { ...fontTitle, fontSize: "12px" }).setOrigin(0.5, 0).setDepth(7);
      this.labelGaugeCaption = this.add.text(0, 0, "PRESSURE 0/5", { ...fontMono, fontSize: "12px", color: "#eef3f8" }).setOrigin(0.5, 0).setDepth(7);
      this.labelRackTitle = this.add.text(0, 0, "SAMPLE VIALS (1/2 L EACH)", fontTitle).setOrigin(0.5, 1).setDepth(7);
      this.labelSyrupBadge = this.add.text(0, 0, "COLD SYRUP \u2022 HIGH VISCOSITY", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#c9f0ff",
        backgroundColor: "#12364a",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 0.5).setDepth(8).setVisible(false);
      for (let i = 0; i < 5; i++) {
        const t = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#eef3f8",
          stroke: "#0a0f14",
          strokeThickness: 3
        }).setOrigin(0.5, 0.5).setDepth(8);
        this.vialLabels.push(t);
      }
      for (let i = 0; i < 5; i++) {
        const t = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "11px",
          color: "#9eb0c4",
          stroke: "#0a0f14",
          strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(7);
        this.tankTickLabels.push(t);
      }
      this.valveSprite.on("pointerdown", () => {
        if (this.screen === "playing" && (this.phase === "align_gauge" || this.phase === "invert_valve")) {
          this.invertValve();
        }
      });
      this.resizeHandler = (gameSize) => {
        this.layoutBench(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.loadBatch(1, false);
      this.layoutBench(this.scale.width, this.scale.height);
      this.emitState();
      loadRecords().then((rec) => {
        this.records = rec;
        this.listener?.onRecordsLoaded(rec);
      });
    }
    layoutBench(width, height) {
      const w = Math.max(320, width);
      const h = Math.max(240, height);
      const compact = w < 900 || h < 500;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.backdrop.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const topSafe = compact ? 44 : 62;
      const bottomSafe = compact ? 114 : 150;
      const playH = Math.max(150, h - topSafe - bottomSafe);
      const midY = topSafe + playH * 0.52;
      const tankW = Math.min(w * 0.17, compact ? 115 : 155);
      const tankH = Math.min(playH * 0.72, compact ? 185 : 290);
      const tankX = w * 0.19;
      const tankY = midY - tankH * 0.5;
      const valveX = w * 0.45;
      const valveY = midY + playH * 0.15;
      const valveSize = Math.min(playH * 0.34, w * 0.13, compact ? 84 : 124);
      const gaugeX = w * 0.45;
      const gaugeY = midY - playH * 0.22;
      const gaugeSize = Math.min(playH * 0.36, w * 0.14, compact ? 86 : 132);
      const rackW = Math.min(w * 0.36, compact ? 250 : 390);
      const rackH = rackW * 0.42;
      const rackX = w * 0.76;
      const rackY = tankY + tankH + (compact ? 10 : 14);
      const vialH = Math.min(tankH * 0.66, compact ? 120 : 185);
      const vialAreaY = rackY - rackH * 0.38 - vialH;
      this.geom = {
        w,
        h,
        compact,
        topSafe,
        bottomSafe,
        midY,
        tankX,
        tankY,
        tankW,
        tankH,
        valveX,
        valveY,
        valveSize,
        gaugeX,
        gaugeY,
        gaugeSize,
        rackX,
        rackY,
        rackW,
        rackH,
        vialAreaY,
        vialH
      };
      this.valveSprite.setPosition(valveX, valveY).setScale(valveSize / 320);
      this.gaugeSprite.setPosition(gaugeX, gaugeY).setScale(gaugeSize / 320);
      this.rackSprite.setPosition(rackX, rackY).setScale(rackW / 504);
      const titleFontSize = compact ? "11px" : "14px";
      const subFontSize = compact ? "12px" : "16px";
      this.labelTankTitle.setFontSize(titleFontSize).setPosition(tankX, tankY - (compact ? 14 : 18));
      this.labelTankFrac.setFontSize(subFontSize).setPosition(tankX, tankY + tankH + (compact ? 10 : 14));
      this.labelValveCaption.setFontSize(compact ? "10px" : "12px").setPosition(valveX, valveY + valveSize * 0.56);
      this.labelGaugeCaption.setFontSize(compact ? "10px" : "12px").setPosition(gaugeX, gaugeY + gaugeSize * 0.56);
      this.labelRackTitle.setFontSize(titleFontSize).setPosition(rackX + rackW * 0.04, vialAreaY - (compact ? 26 : 34));
      this.labelSyrupBadge.setFontSize(compact ? "10px" : "11px").setPosition(tankX, tankY + tankH * 0.5);
    }
    startGame() {
      refineryAudio.unlockAndStart();
      this.screen = "playing";
      this.score = 0;
      this.credits = 0;
      this.streak = 0;
      this.pressure = 0;
      this.displayPressure = 0;
      this.batchesCleared = 0;
      this.valveLevel = 1;
      this.particles = [];
      this.loadBatch(1, true);
      refineryAudio.play("valve", { volume: 0.65 });
    }
    restartGame() {
      this.startGame();
    }
    setPaused(p) {
      this.paused = p;
    }
    loadBatch(num, notify) {
      this.batchNumber = num;
      this.problem = createBatchProblem(num);
      this.phase = "align_gauge";
      const maxD = Math.max(this.problem.dividend.den, this.problem.divisor.den);
      this.commonDen = isCommonMultiple(maxD, this.problem.dividend.den, this.problem.divisor.den) ? Math.max(2, maxD - 1) : maxD;
      this.gaugeAligned = isCommonMultiple(
        this.commonDen,
        this.problem.dividend.den,
        this.problem.divisor.den
      );
      this.valveInverted = false;
      this.targetValveAngleDeg = 0;
      this.quotientNum = 1;
      this.quotientDen = 1;
      this.pourProgress = 0;
      this.resultTimer = 0;
      this.labelTankFrac.setText(`${this.problem.dividend.num}/${this.problem.dividend.den} L`);
      this.labelRackTitle.setText(
        `SAMPLE VIALS (${this.problem.divisor.num}/${this.problem.divisor.den} L EACH)`
      );
      this.labelSyrupBadge.setVisible(this.problem.isColdSyrup);
      this.statusMessage = this.problem.isColdSyrup ? `COLD SYRUP BATCH! Step 1: Align a Common Denominator for ${this.problem.dividend.num}/${this.problem.dividend.den} and ${this.problem.divisor.num}/${this.problem.divisor.den}.` : `Step 1: Align a Common Denominator gauge for ${this.problem.dividend.num}/${this.problem.dividend.den} L and ${this.problem.divisor.num}/${this.problem.divisor.den} L.`;
      this.statusTone = "neutral";
      if (notify) {
        this.emitState();
      }
    }
    adjustCommonDen(delta) {
      if (this.screen !== "playing" || this.phase !== "align_gauge" && this.phase !== "invert_valve") {
        return;
      }
      this.setCommonDen(this.commonDen + delta);
    }
    setCommonDen(den) {
      if (this.screen !== "playing" || this.phase !== "align_gauge" && this.phase !== "invert_valve") {
        return;
      }
      const clamped = Math.max(2, Math.min(48, Math.round(den)));
      if (clamped === this.commonDen) return;
      this.commonDen = clamped;
      const wasAligned = this.gaugeAligned;
      this.gaugeAligned = isCommonMultiple(
        this.commonDen,
        this.problem.dividend.den,
        this.problem.divisor.den
      );
      refineryAudio.play("clink", { rate: this.gaugeAligned ? 1.25 : 0.95, jitter: 0.04 });
      if (this.gaugeAligned && !wasAligned) {
        this.phase = "invert_valve";
        const tankTicks = this.problem.dividend.num * this.commonDen / this.problem.dividend.den;
        const vialTicks = this.problem.divisor.num * this.commonDen / this.problem.divisor.den;
        this.statusMessage = `Gauge locked at /${this.commonDen} (${tankTicks}/${this.commonDen} \xF7 ${vialTicks}/${this.commonDen})! Step 2: Turn the Reciprocal Valve.`;
        this.statusTone = "ok";
        this.spawnSparkles(this.geom.tankX + this.geom.tankW * 0.5, this.geom.tankY + this.geom.tankH * 0.4, 8, 5694463);
      } else if (!this.gaugeAligned) {
        this.phase = "align_gauge";
        this.statusMessage = `Find a denominator divisible by both ${this.problem.dividend.den} and ${this.problem.divisor.den}.`;
        this.statusTone = "neutral";
      }
      this.emitState();
    }
    invertValve() {
      if (this.screen !== "playing") return;
      if (this.phase === "pouring" || this.phase === "result_ok" || this.phase === "result_err") return;
      this.valveInverted = !this.valveInverted;
      this.targetValveAngleDeg = this.valveInverted ? 180 : 0;
      refineryAudio.play("valve", { rate: this.valveInverted ? 1.05 : 0.88 });
      this.spawnSteam(this.geom.valveX, this.geom.valveY, 10);
      if (this.valveInverted) {
        this.phase = "invert_valve";
        const { dividend, divisor } = this.problem;
        this.statusMessage = `Valve inverted! Multiply ${dividend.num}/${dividend.den} \xD7 ${divisor.den}/${divisor.num}, dial the quotient, then press POUR.`;
        this.statusTone = "ok";
      } else {
        this.statusMessage = "Reciprocal valve reset. Flip the valve to multiply by the reciprocal.";
        this.statusTone = "neutral";
      }
      this.emitState();
    }
    adjustQuotient(numDelta, denDelta) {
      if (this.screen !== "playing" || !this.valveInverted) return;
      if (this.phase === "pouring" || this.phase === "result_ok" || this.phase === "result_err") return;
      this.setQuotient(this.quotientNum + numDelta, this.quotientDen + denDelta);
    }
    setQuotient(num, den) {
      if (this.screen !== "playing") return;
      if (this.phase === "pouring" || this.phase === "result_ok" || this.phase === "result_err") return;
      this.quotientNum = Math.max(1, Math.min(60, Math.round(num)));
      this.quotientDen = Math.max(1, Math.min(36, Math.round(den)));
      refineryAudio.play("clink", { rate: 1.08, jitter: 0.05, volume: 0.45 });
      this.emitState();
    }
    buyUpgrade() {
      if (this.screen !== "playing") return false;
      const info = getValveUpgradeInfo(this.valveLevel);
      if (info.nextCost === null || this.credits < info.nextCost) return false;
      this.credits -= info.nextCost;
      this.valveLevel += 1;
      refineryAudio.play("upgrade");
      this.spawnSparkles(this.geom.valveX, this.geom.valveY, 14, 5694463);
      this.statusMessage = `Quick-Fill Valve upgraded to Lv.${this.valveLevel} (${getValveUpgradeInfo(this.valveLevel).flowMultiplier.toFixed(2)}\xD7 flow speed)!`;
      this.statusTone = "ok";
      this.emitState();
      return true;
    }
    triggerPour() {
      if (this.screen !== "playing" || !this.valveInverted) return;
      if (this.phase === "pouring" || this.phase === "result_ok" || this.phase === "result_err") return;
      const entered = { num: this.quotientNum, den: this.quotientDen };
      const exact = this.problem.exactQuotient;
      const enteredVal = fractionValue(entered);
      const exactVal = fractionValue(exact);
      if (fractionsEqual(entered, exact)) {
        this.pourOutcome = "exact";
        this.pourTargetVials = exactVal;
      } else if (enteredVal > exactVal) {
        this.pourOutcome = "overflow";
        this.pourTargetVials = Math.min(exactVal + 0.65, this.getVisibleVialCount() + 0.15);
      } else {
        this.pourOutcome = "underfill";
        this.pourTargetVials = Math.max(0.2, enteredVal);
      }
      const upgrade = getValveUpgradeInfo(this.valveLevel);
      const viscosityFactor = this.problem.isColdSyrup ? 2.65 : 1;
      this.pourDuration = Math.max(0.75, 1.85 * viscosityFactor / upgrade.flowMultiplier);
      this.pourProgress = 0;
      this.phase = "pouring";
      this.pourAudioCooldown = 0;
      this.statusMessage = this.problem.isColdSyrup ? "Pouring cold viscous syrup through manifold..." : "Opening manifold \u2014 pouring amber oil into sample vials...";
      this.statusTone = "neutral";
      refineryAudio.play(this.problem.isColdSyrup ? "syrup" : "pour");
      this.emitState();
    }
    finishPour() {
      const exact = this.problem.exactQuotient;
      const mixedStr = formatMixedText(exact);
      if (this.pourOutcome === "exact") {
        this.phase = "result_ok";
        this.streak += 1;
        this.batchesCleared += 1;
        const alignBonus = this.gaugeAligned ? 25 : 0;
        const syrupBonus = this.problem.isColdSyrup ? 40 : 0;
        const streakBonus = Math.min(100, (this.streak - 1) * 15);
        const earnedScore = 100 + alignBonus + syrupBonus + streakBonus;
        const earnedCredits = 25 + (this.problem.isColdSyrup ? 15 : 0) + (this.gaugeAligned ? 10 : 0);
        this.score += earnedScore;
        this.credits += earnedCredits;
        if (this.streak % 3 === 0 && this.pressure > 0) {
          this.pressure = Math.max(0, this.pressure - 1);
        }
        this.updateRecords();
        refineryAudio.play("success");
        this.spawnSparkles(this.geom.rackX, this.geom.vialAreaY + this.geom.vialH * 0.4, 18, 16765806);
        this.statusMessage = `Clean calibration! ${exact.num}/${exact.den} (${mixedStr} vials) \u2022 +${earnedScore} pts, +${earnedCredits} Cr`;
        this.statusTone = "ok";
        this.resultTimer = 1.65;
      } else {
        this.phase = "result_err";
        this.streak = 0;
        this.pressure = Math.min(this.maxPressure, this.pressure + 1);
        this.screenShakeTimer = 0.35;
        refineryAudio.play("overflow");
        refineryAudio.play("tick", { rate: 1 + this.pressure * 0.12 });
        if (this.pourOutcome === "overflow") {
          this.spawnOverflowDroplets();
          this.statusMessage = `OVERFLOW! ${this.quotientNum}/${this.quotientDen} is too high (exact: ${this.problem.rawProduct.num}/${this.problem.rawProduct.den} = ${exact.num}/${exact.den}). Pressure ${this.pressure}/${this.maxPressure}!`;
        } else {
          this.spawnSteam(this.geom.gaugeX, this.geom.gaugeY, 12);
          this.statusMessage = `UNDERFILL! ${this.quotientNum}/${this.quotientDen} is too low (exact: ${this.problem.rawProduct.num}/${this.problem.rawProduct.den} = ${exact.num}/${exact.den}). Pressure ${this.pressure}/${this.maxPressure}!`;
        }
        this.statusTone = "err";
        this.resultTimer = 2.1;
      }
      this.emitState();
    }
    updateRecords() {
      let changed = false;
      if (this.score > this.records.highScore) {
        this.records.highScore = this.score;
        changed = true;
      }
      if (this.streak > this.records.bestStreak) {
        this.records.bestStreak = this.streak;
        changed = true;
      }
      this.records.totalBatches += 1;
      changed = true;
      if (changed) {
        this.listener?.onRecordsLoaded({ ...this.records });
        void saveRecords(this.records);
      }
    }
    stepSimulation(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.1, Math.max(0, dt));
      this.elapsed += clampedDt;
      const angleDiff = this.targetValveAngleDeg - this.valveAngleDeg;
      this.valveAngleDeg += angleDiff * Math.min(1, clampedDt * 10);
      this.valveSprite.setAngle(this.valveAngleDeg);
      this.displayPressure += (this.pressure - this.displayPressure) * Math.min(1, clampedDt * 6);
      if (this.screen === "playing" && this.pressure >= 3 && this.phase !== "result_err") {
        this.gaugeTickCooldown -= clampedDt;
        if (this.gaugeTickCooldown <= 0) {
          this.gaugeTickCooldown = Math.max(0.45, 1.8 - this.pressure * 0.3);
          refineryAudio.play("tick", { volume: 0.25 + this.pressure * 0.08, rate: 0.95 + this.pressure * 0.08 });
        }
      }
      if (this.screenShakeTimer > 0) {
        this.screenShakeTimer = Math.max(0, this.screenShakeTimer - clampedDt);
      }
      if (this.phase === "pouring") {
        const prevPct = Math.floor(this.pourProgress * 20);
        this.pourProgress = Math.min(1, this.pourProgress + clampedDt / this.pourDuration);
        if (Math.floor(this.pourProgress * 20) !== prevPct) {
          this.emitState();
        }
        this.pourAudioCooldown -= clampedDt;
        if (this.pourAudioCooldown <= 0) {
          this.pourAudioCooldown = this.problem.isColdSyrup ? 0.58 : 0.42;
          refineryAudio.play(this.problem.isColdSyrup ? "syrup" : "pour", {
            volume: 0.5,
            rate: this.problem.isColdSyrup ? 0.9 : 1.05
          });
        }
        if (Math.random() < clampedDt * (this.problem.isColdSyrup ? 6 : 16)) {
          this.spawnTankBubble();
        }
        if (this.pourProgress >= 1) {
          this.finishPour();
        }
      } else if (this.phase === "result_ok") {
        this.resultTimer -= clampedDt;
        if (this.resultTimer <= 0) {
          this.loadBatch(this.batchNumber + 1, true);
        }
      } else if (this.phase === "result_err") {
        this.resultTimer -= clampedDt;
        if (this.resultTimer <= 0) {
          if (this.pressure >= this.maxPressure) {
            this.screen = "gameover";
            this.statusMessage = "Emergency Tank Reset triggered at max pressure.";
            this.emitState();
          } else {
            this.phase = "invert_valve";
            this.pourProgress = 0;
            this.statusMessage = `Recalibrate quotient for ${this.problem.dividend.num}/${this.problem.dividend.den} \xD7 ${this.problem.divisor.den}/${this.problem.divisor.num} and try pouring again.`;
            this.statusTone = "neutral";
            this.emitState();
          }
        }
      } else {
        if (Math.random() < clampedDt * (this.problem.isColdSyrup ? 1.5 : 4.5)) {
          this.spawnTankBubble();
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += clampedDt;
        if (p.life >= p.maxLife) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        if (p.kind === "droplet") {
          p.vy += 420 * clampedDt;
        } else if (p.kind === "steam") {
          p.radius += 16 * clampedDt;
        }
        p.alpha = 1 - p.life / p.maxLife;
      }
      this.drawBench();
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    getVisibleVialCount() {
      const exactVal = fractionValue(this.problem.exactQuotient);
      return Math.max(3, Math.min(5, Math.ceil(exactVal) + 1));
    }
    spawnTankBubble() {
      if (!this.geom) return;
      const { tankX, tankY, tankW, tankH } = this.geom;
      const level = this.getCurrentTankFillRatio();
      if (level <= 0.05) return;
      const fluidTop = tankY + tankH * (1 - level);
      this.particles.push({
        x: tankX - tankW * 0.36 + Math.random() * tankW * 0.72,
        y: tankY + tankH - 8,
        vx: (Math.random() - 0.5) * 8,
        vy: -(this.problem.isColdSyrup ? 18 : 42) - Math.random() * 20,
        radius: 2 + Math.random() * 3,
        alpha: 0.75,
        life: 0,
        maxLife: Math.max(0.5, (tankY + tankH - fluidTop) / (this.problem.isColdSyrup ? 22 : 52)),
        color: this.problem.isColdSyrup ? 12513535 : 16770204,
        kind: "bubble"
      });
    }
    spawnSteam(x, y, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 55;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 25,
          radius: 6 + Math.random() * 6,
          alpha: 0.6,
          life: 0,
          maxLife: 0.5 + Math.random() * 0.35,
          color: 14280949,
          kind: "steam"
        });
      }
    }
    spawnSparkles(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 90;
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 30,
          radius: 2.5 + Math.random() * 2.5,
          alpha: 1,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color,
          kind: "sparkle"
        });
      }
    }
    spawnOverflowDroplets() {
      if (!this.geom) return;
      const { rackX, vialAreaY } = this.geom;
      const color = this.problem.isColdSyrup ? 9099775 : 16098851;
      for (let i = 0; i < 24; i++) {
        this.particles.push({
          x: rackX + (Math.random() - 0.5) * 90,
          y: vialAreaY + 6,
          vx: (Math.random() - 0.5) * 160,
          vy: -70 - Math.random() * 110,
          radius: 3 + Math.random() * 3.5,
          alpha: 1,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.4,
          color,
          kind: "droplet"
        });
      }
    }
    getCurrentTankFillRatio() {
      const startFill = fractionValue(this.problem.dividend);
      if (this.phase === "pouring" || this.phase === "result_ok" || this.phase === "result_err") {
        const drainedFraction = this.pourOutcome === "underfill" ? Math.min(1, this.pourTargetVials / Math.max(0.01, fractionValue(this.problem.exactQuotient))) : 1;
        const p = this.phase === "pouring" ? this.pourProgress : 1;
        return Math.max(0, startFill * (1 - p * drainedFraction));
      }
      return startFill;
    }
    drawBench() {
      if (!this.geom) return;
      const g = this.graphics;
      const og = this.overlayGraphics;
      g.clear();
      og.clear();
      const shakeX = this.screenShakeTimer > 0 ? Math.sin(this.elapsed * 70) * 5 * (this.screenShakeTimer / 0.35) : 0;
      const shakeY = this.screenShakeTimer > 0 ? Math.cos(this.elapsed * 55) * 3 * (this.screenShakeTimer / 0.35) : 0;
      const {
        tankX,
        tankY,
        tankW,
        tankH,
        valveX,
        valveY,
        gaugeX,
        gaugeY,
        gaugeSize,
        rackX,
        rackW,
        vialAreaY,
        vialH,
        compact
      } = this.geom;
      const tx = tankX + shakeX;
      const ty = tankY + shakeY;
      const pipeY = valveY;
      const pipeR = compact ? 9 : 13;
      const tankOutX = tx + tankW * 0.5;
      const rackInX = rackX - rackW * 0.36;
      g.lineStyle(pipeR * 2 + 4, 593170, 0.85);
      g.beginPath();
      g.moveTo(tankOutX, pipeY);
      g.lineTo(valveX, pipeY);
      g.lineTo(rackInX, pipeY);
      g.lineTo(rackInX, vialAreaY - 14);
      g.lineTo(rackX + rackW * 0.36, vialAreaY - 14);
      g.strokePath();
      g.lineStyle(pipeR * 2 - 2, 10186800, 1);
      g.beginPath();
      g.moveTo(tankOutX, pipeY);
      g.lineTo(rackInX, pipeY);
      g.lineTo(rackInX, vialAreaY - 14);
      g.lineTo(rackX + rackW * 0.36, vialAreaY - 14);
      g.strokePath();
      g.lineStyle(3, 15912837, 0.65);
      g.beginPath();
      g.moveTo(tankOutX, pipeY - pipeR * 0.45);
      g.lineTo(rackInX - 2, pipeY - pipeR * 0.45);
      g.strokePath();
      g.lineStyle(compact ? 10 : 14, 8214562, 1);
      g.beginPath();
      g.moveTo(valveX, valveY);
      g.lineTo(gaugeX, gaugeY + gaugeSize * 0.42);
      g.strokePath();
      g.lineStyle(3, 15188083, 0.55);
      g.beginPath();
      g.moveTo(valveX - 2, valveY);
      g.lineTo(gaugeX - 2, gaugeY + gaugeSize * 0.42);
      g.strokePath();
      const sightX1 = tankOutX + 14;
      const sightX2 = valveX - this.geom.valveSize * 0.55;
      if (sightX2 > sightX1 + 16) {
        g.fillStyle(791581, 0.92);
        g.fillRoundedRect(sightX1, pipeY - pipeR * 0.62, sightX2 - sightX1, pipeR * 1.24, 5);
        if (this.phase === "pouring" || this.valveInverted) {
          const flowColor = this.problem.isColdSyrup ? 8377599 : 16098851;
          g.fillStyle(flowColor, this.phase === "pouring" ? 0.95 : 0.45);
          g.fillRoundedRect(sightX1 + 2, pipeY - pipeR * 0.42, sightX2 - sightX1 - 4, pipeR * 0.84, 3);
          if (this.phase === "pouring") {
            const speed = this.problem.isColdSyrup ? 45 : 130;
            const pulseX = sightX1 + this.elapsed * speed % Math.max(10, sightX2 - sightX1 - 12);
            g.fillStyle(16773569, 0.75);
            g.fillCircle(pulseX + 6, pipeY, pipeR * 0.28);
          }
        }
        g.lineStyle(1.5, 10082802, 0.55);
        g.strokeRoundedRect(sightX1, pipeY - pipeR * 0.62, sightX2 - sightX1, pipeR * 1.24, 5);
      }
      const tankLeft = tx - tankW * 0.5;
      const fluidRatio = this.getCurrentTankFillRatio();
      const fluidH = tankH * fluidRatio;
      const fluidTop = ty + tankH - fluidH;
      g.fillStyle(725530, 0.78);
      g.fillRoundedRect(tankLeft, ty, tankW, tankH, 10);
      if (fluidH > 2) {
        const fluidMain = this.problem.isColdSyrup ? 13079096 : 15044632;
        const fluidGlow = this.problem.isColdSyrup ? 8182015 : 16764764;
        g.fillStyle(fluidMain, 0.88);
        g.fillRect(tankLeft + 5, fluidTop, tankW - 10, fluidH - 4);
        g.fillStyle(fluidGlow, 0.34);
        g.fillRect(tankLeft + 10, fluidTop, tankW * 0.24, fluidH - 4);
        const waveAmp = this.problem.isColdSyrup ? 1.5 : 3.2;
        const waveFreq = this.problem.isColdSyrup ? 2.2 : 5.2;
        g.lineStyle(3, fluidGlow, 0.95);
        g.beginPath();
        for (let i = 0; i <= 14; i++) {
          const px = tankLeft + 6 + (tankW - 12) * i / 14;
          const py = fluidTop + Math.sin(this.elapsed * waveFreq + i * 0.65) * waveAmp;
          if (i === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.strokePath();
      }
      if (this.gaugeAligned) {
        const tankTicks = this.problem.dividend.num * this.commonDen / this.problem.dividend.den;
        const vialTicks = this.problem.divisor.num * this.commonDen / this.problem.divisor.den;
        const fullVials = Math.floor(tankTicks / vialTicks);
        const remTicks = tankTicks % vialTicks;
        const sliceH = tankH / this.commonDen;
        for (let v = 0; v < fullVials; v++) {
          const segBottom = ty + tankH - v * vialTicks * sliceH;
          const segH = vialTicks * sliceH;
          const segTop = segBottom - segH;
          og.lineStyle(2, 4514714, 0.9);
          og.strokeRect(tankLeft + 7, segTop + 1, tankW - 14, segH - 2);
        }
        if (remTicks > 0) {
          const segBottom = ty + tankH - fullVials * vialTicks * sliceH;
          const segH = remTicks * sliceH;
          const segTop = segBottom - segH;
          og.lineStyle(2, 5694463, 0.95);
          og.strokeRect(tankLeft + 7, segTop + 1, tankW - 14, segH - 2);
        }
      }
      const divDen = this.problem.dividend.den;
      for (let i = 0; i <= divDen; i++) {
        const py = ty + tankH - tankH * i / divDen;
        const isLevel = i === this.problem.dividend.num;
        og.lineStyle(isLevel ? 2.5 : 1.2, isLevel ? 16765806 : 9216698, isLevel ? 1 : 0.65);
        og.beginPath();
        og.moveTo(tankLeft - 6, py);
        og.lineTo(tankLeft + (isLevel ? 18 : 10), py);
        og.strokePath();
      }
      const keyIndices = [0, this.problem.dividend.num, divDen];
      this.tankTickLabels.forEach((lbl, idx) => {
        if (idx < keyIndices.length) {
          const k = keyIndices[idx];
          const py = ty + tankH - tankH * k / divDen;
          lbl.setVisible(true).setPosition(tankLeft - 10, py).setText(k === 0 ? "0" : k === divDen ? "1 L" : `${k}/${divDen}`).setColor(k === this.problem.dividend.num ? "#ffd36e" : "#9eb0c4");
        } else {
          lbl.setVisible(false);
        }
      });
      const laserColor = this.gaugeAligned ? 4514714 : 5694463;
      for (let i = 0; i <= this.commonDen; i++) {
        const py = ty + tankH - tankH * i / this.commonDen;
        const major = i % 5 === 0 || i === 0 || i === this.commonDen;
        og.lineStyle(major ? 2 : 1, laserColor, this.gaugeAligned ? 0.92 : 0.62);
        og.beginPath();
        og.moveTo(tankLeft + tankW - (major ? 16 : 9), py);
        og.lineTo(tankLeft + tankW + 5, py);
        og.strokePath();
      }
      og.lineStyle(3, this.problem.isColdSyrup ? 9363711 : 11195110, 0.72);
      og.strokeRoundedRect(tankLeft, ty, tankW, tankH, 10);
      og.fillStyle(16777215, 0.12);
      og.fillRoundedRect(tankLeft + 8, ty + 8, 10, tankH - 16, 4);
      const capH = compact ? 14 : 18;
      og.fillStyle(12159293, 1);
      og.fillRoundedRect(tankLeft - 8, ty - capH * 0.65, tankW + 16, capH, 5);
      og.fillRoundedRect(tankLeft - 8, ty + tankH - capH * 0.35, tankW + 16, capH, 5);
      og.lineStyle(2, 15912837, 0.85);
      og.strokeRoundedRect(tankLeft - 8, ty - capH * 0.65, tankW + 16, capH, 5);
      og.strokeRoundedRect(tankLeft - 8, ty + tankH - capH * 0.35, tankW + 16, capH, 5);
      const pressureRatio = this.displayPressure / this.maxPressure;
      const twitchAmp = this.pressure === 0 ? 0.4 : 1.5 + this.pressure * this.pressure * 1.45;
      const twitchFreq = 6 + this.pressure * 7.5;
      const twitchDeg = Math.sin(this.elapsed * twitchFreq) * twitchAmp + Math.sin(this.elapsed * twitchFreq * 2.3) * (twitchAmp * 0.45);
      const needleAngleDeg = -132 + pressureRatio * 264 + twitchDeg;
      const needleRad = import_phaser.default.Math.DegToRad(needleAngleDeg - 90);
      const needleLen = gaugeSize * 0.34;
      if (this.pressure >= 2) {
        const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * (4 + this.pressure * 3));
        const haloAlpha = (0.14 + this.pressure / this.maxPressure * 0.35) * (0.6 + 0.4 * pulse);
        g.fillStyle(16726832, haloAlpha);
        g.fillCircle(gaugeX, gaugeY, gaugeSize * (0.56 + pulse * 0.06));
      }
      const gx = gaugeX + shakeX * 0.5;
      const gy = gaugeY + shakeY * 0.5;
      og.lineStyle(compact ? 3 : 4, this.pressure >= 3 ? 16731471 : 16103746, 1);
      og.beginPath();
      og.moveTo(gx - Math.cos(needleRad) * 8, gy - Math.sin(needleRad) * 8);
      og.lineTo(gx + Math.cos(needleRad) * needleLen, gy + Math.sin(needleRad) * needleLen);
      og.strokePath();
      og.fillStyle(15188083, 1);
      og.fillCircle(gx, gy, compact ? 5 : 7);
      this.labelGaugeCaption.setText(`PRESSURE ${this.pressure}/${this.maxPressure}`).setColor(this.pressure >= 3 ? "#ff6b6b" : "#eef3f8");
      const vialCount = this.getVisibleVialCount();
      const usableW = rackW * 0.74;
      const spacing = usableW / vialCount;
      const vialW = Math.min(spacing * 0.66, compact ? 34 : 50);
      const startX = rackX + rackW * 0.055 - usableW * 0.5 + spacing * 0.5;
      let pouredVialsNow = 0;
      if (this.phase === "pouring") {
        pouredVialsNow = this.pourTargetVials * this.pourProgress;
      } else if (this.phase === "result_ok" || this.phase === "result_err") {
        pouredVialsNow = this.pourTargetVials;
      }
      for (let i = 0; i < 5; i++) {
        const lbl = this.vialLabels[i];
        if (i >= vialCount) {
          lbl.setVisible(false);
          continue;
        }
        const vx = startX + i * spacing + shakeX * 0.4;
        const vy = vialAreaY + shakeY * 0.4;
        const vLeft = vx - vialW * 0.5;
        g.fillStyle(12159293, 1);
        g.fillRect(vx - 4, vy - 15, 8, 12);
        g.fillStyle(725530, 0.72);
        g.fillRoundedRect(vLeft, vy, vialW, vialH, 7);
        const vialFillRaw = Math.max(0, pouredVialsNow - i);
        const vialFill = Math.min(1, vialFillRaw);
        const isOverflowingThisVial = this.pourOutcome === "overflow" && (this.phase === "pouring" || this.phase === "result_err") && vialFillRaw > 1.01;
        if (this.phase === "pouring" && vialFillRaw > 0.01 && vialFillRaw < 1.05) {
          const streamColor = this.problem.isColdSyrup ? 9099775 : 16760379;
          const streamW = this.problem.isColdSyrup ? 6 : 4;
          g.fillStyle(streamColor, 0.9);
          g.fillRect(vx - streamW * 0.5, vy - 3, streamW, vialH * (1 - vialFill) + 6);
        }
        if (vialFill > 5e-3) {
          const fh = vialH * vialFill;
          const fTop = vy + vialH - fh;
          const fillColor = isOverflowingThisVial ? 16734789 : this.problem.isColdSyrup ? 13079096 : 15044632;
          const topColor = isOverflowingThisVial ? 16751493 : this.problem.isColdSyrup ? 8182015 : 16765806;
          g.fillStyle(fillColor, 0.9);
          g.fillRect(vLeft + 3, fTop, vialW - 6, fh - 3);
          g.fillStyle(topColor, 0.88);
          g.fillRect(vLeft + 3, fTop, vialW - 6, 3);
        }
        if (this.gaugeAligned) {
          const vialTicks = Math.max(
            1,
            Math.round(this.problem.divisor.num * this.commonDen / this.problem.divisor.den)
          );
          for (let t = 1; t < vialTicks; t++) {
            const tyTick = vy + vialH - vialH * t / vialTicks;
            og.lineStyle(1, 4514714, 0.72);
            og.beginPath();
            og.moveTo(vLeft + vialW - 8, tyTick);
            og.lineTo(vLeft + vialW, tyTick);
            og.strokePath();
          }
        }
        const rimColor = this.phase === "result_ok" && vialFill > 0.01 ? 4514714 : isOverflowingThisVial ? 16731471 : 11195110;
        og.lineStyle(2, rimColor, 0.85);
        og.strokeRoundedRect(vLeft, vy, vialW, vialH, 7);
        og.fillStyle(16777215, 0.14);
        og.fillRect(vLeft + 4, vy + 6, 4, vialH - 12);
        let vialTxt = `#${i + 1}`;
        if (vialFill >= 0.995) {
          vialTxt = "FULL";
        } else if (vialFill > 0.01 && (this.phase === "result_ok" || this.phase === "pouring")) {
          vialTxt = `${Math.round(vialFill * 100)}%`;
        }
        lbl.setVisible(true).setPosition(vx, vy + vialH * 0.5).setText(vialTxt).setColor(vialFill >= 0.995 ? "#44e39a" : "#eef3f8");
      }
      for (const p of this.particles) {
        og.fillStyle(p.color, Math.max(0, Math.min(1, p.alpha)));
        og.fillCircle(p.x, p.y, p.radius);
      }
    }
    getSnapshot() {
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        lives: Math.max(0, this.maxPressure - this.pressure),
        pressure: this.pressure,
        maxPressure: this.maxPressure,
        credits: this.credits,
        streak: this.streak,
        batchNumber: this.batchNumber,
        batchesCleared: this.batchesCleared,
        valveLevel: this.valveLevel,
        commonDen: this.commonDen,
        gaugeAligned: this.gaugeAligned,
        valveInverted: this.valveInverted,
        quotientNum: this.quotientNum,
        quotientDen: this.quotientDen,
        isColdSyrup: this.problem.isColdSyrup,
        pourProgress: this.pourProgress,
        dividend: { ...this.problem.dividend },
        divisor: { ...this.problem.divisor },
        exactQuotient: { ...this.problem.exactQuotient },
        player: {
          valveLevel: this.valveLevel,
          pressure: this.pressure,
          credits: this.credits
        }
      };
    }
    emitState() {
      this.listener?.onStateChange(this.getSnapshot(), this.statusMessage, this.statusTone);
    }
  };

  // src/ui/BenchHUD.ts
  function fracHTML(num, den, cls = "") {
    return `<span class="frac ${cls}"><span class="num">${num}</span><span class="den">${den}</span></span>`;
  }
  var BenchHUD = class {
    topBar = document.getElementById("top-bar");
    benchWrap = document.getElementById("bench-wrap");
    overlayTitle = document.getElementById("overlay-title");
    overlayGameOver = document.getElementById("overlay-gameover");
    hudBatch = document.getElementById("hud-batch");
    hudViscosity = document.getElementById("hud-viscosity");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudCredits = document.getElementById("hud-credits");
    btnUpgrade = document.getElementById("btn-upgrade");
    btnMute = document.getElementById("btn-mute");
    promptStrip = document.getElementById("prompt-strip");
    cardStep1 = document.getElementById("card-step1");
    cardStep2 = document.getElementById("card-step2");
    cardStep3 = document.getElementById("card-step3");
    tagStep1 = document.getElementById("tag-step1");
    tagStep2 = document.getElementById("tag-step2");
    tagStep3 = document.getElementById("tag-step3");
    cdPreview = document.getElementById("cd-preview");
    valCd = document.getElementById("val-cd");
    btnCdDec = document.getElementById("btn-cd-dec");
    btnCdInc = document.getElementById("btn-cd-inc");
    eqInvert = document.getElementById("eq-invert");
    btnInvert = document.getElementById("btn-invert");
    valQNum = document.getElementById("val-qnum");
    valQDen = document.getElementById("val-qden");
    valMixed = document.getElementById("val-mixed");
    btnQNumDec = document.getElementById("btn-qnum-dec");
    btnQNumInc = document.getElementById("btn-qnum-inc");
    btnQDenDec = document.getElementById("btn-qden-dec");
    btnQDenInc = document.getElementById("btn-qden-inc");
    btnPour = document.getElementById("btn-pour");
    pourSpeedLbl = document.getElementById("pour-speed-lbl");
    titleHighScore = document.getElementById("title-highscore");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    goScore = document.getElementById("go-score");
    goBatches = document.getElementById("go-batches");
    goBest = document.getElementById("go-best");
    records = { highScore: 0, bestStreak: 0, totalBatches: 0 };
    bind(scene) {
      this.btnStart.addEventListener("click", () => scene.startGame());
      this.btnRestart.addEventListener("click", () => scene.restartGame());
      this.btnCdDec.addEventListener("click", () => scene.adjustCommonDen(-1));
      this.btnCdInc.addEventListener("click", () => scene.adjustCommonDen(1));
      this.btnInvert.addEventListener("click", () => scene.invertValve());
      this.btnQNumDec.addEventListener("click", () => scene.adjustQuotient(-1, 0));
      this.btnQNumInc.addEventListener("click", () => scene.adjustQuotient(1, 0));
      this.btnQDenDec.addEventListener("click", () => scene.adjustQuotient(0, -1));
      this.btnQDenInc.addEventListener("click", () => scene.adjustQuotient(0, 1));
      this.btnPour.addEventListener("click", () => scene.triggerPour());
      this.btnUpgrade.addEventListener("click", () => scene.buyUpgrade());
      this.btnMute.addEventListener("click", () => {
        const muted = refineryAudio.toggleMute();
        this.btnMute.textContent = muted ? "MUTE" : "SFX";
      });
      window.addEventListener("keydown", (e) => {
        const snap = scene.getSnapshot();
        if (snap.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          scene.startGame();
          return;
        }
        if (snap.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          scene.restartGame();
          return;
        }
        if (snap.screen !== "playing") return;
        if (e.key === "i" || e.key === "I") {
          scene.invertValve();
        } else if (e.key === "Enter" && snap.valveInverted) {
          scene.triggerPour();
        } else if (e.key === "ArrowLeft") {
          scene.adjustCommonDen(-1);
        } else if (e.key === "ArrowRight") {
          scene.adjustCommonDen(1);
        } else if (e.key === "ArrowUp" && snap.valveInverted) {
          scene.adjustQuotient(1, 0);
        } else if (e.key === "ArrowDown" && snap.valveInverted) {
          scene.adjustQuotient(-1, 0);
        }
      });
    }
    setRecords(rec) {
      this.records = rec;
      this.titleHighScore.textContent = `BEST SHIFT SCORE: ${rec.highScore}`;
      this.goBest.textContent = String(rec.highScore);
    }
    render(s, message, tone = "neutral") {
      this.overlayTitle.classList.toggle("hidden", s.screen !== "title");
      this.overlayGameOver.classList.toggle("hidden", s.screen !== "gameover");
      const playingVisible = s.screen === "playing";
      this.topBar.style.display = playingVisible ? "flex" : "none";
      this.benchWrap.style.display = playingVisible ? "flex" : "none";
      if (s.screen === "gameover") {
        this.goScore.textContent = String(s.score);
        this.goBatches.textContent = String(s.batchesCleared);
        this.goBest.textContent = String(Math.max(this.records.highScore, s.score));
      }
      this.hudBatch.textContent = `BATCH #${s.batchNumber}`;
      this.hudViscosity.textContent = s.isColdSyrup ? "COLD SYRUP \u2022 SLOW" : "STANDARD OIL";
      this.hudViscosity.classList.toggle("cold", s.isColdSyrup);
      this.hudScore.textContent = String(s.score);
      this.hudStreak.textContent = String(s.streak);
      this.hudCredits.textContent = `${s.credits} Cr`;
      const upg = getValveUpgradeInfo(s.valveLevel);
      if (upg.nextCost === null) {
        this.btnUpgrade.textContent = `VALVE MAX (${upg.flowMultiplier.toFixed(1)}\xD7)`;
        this.btnUpgrade.disabled = true;
      } else {
        this.btnUpgrade.textContent = `VALVE LV.${upg.level} \u2022 +SPEED (${upg.nextCost} Cr)`;
        this.btnUpgrade.disabled = s.credits < upg.nextCost;
      }
      if (message) {
        this.promptStrip.textContent = message;
      }
      this.promptStrip.classList.toggle("feedback-ok", tone === "ok");
      this.promptStrip.classList.toggle("feedback-err", tone === "err");
      const busy = s.phase === "pouring" || s.phase === "result_ok" || s.phase === "result_err";
      this.valCd.textContent = String(s.commonDen);
      if (s.gaugeAligned) {
        const tNum = s.dividend.num * s.commonDen / s.dividend.den;
        const vNum = s.divisor.num * s.commonDen / s.divisor.den;
        this.cdPreview.innerHTML = `${fracHTML(tNum, s.commonDen, "emerald")}<span class="op-sym">\xF7</span>${fracHTML(vNum, s.commonDen, "emerald")}`;
        this.tagStep1.textContent = "LOCKED";
        this.tagStep1.classList.add("ok");
      } else {
        this.cdPreview.innerHTML = `${fracHTML(s.dividend.num, s.dividend.den, "amber")}<span class="op-sym">\xF7</span>${fracHTML(s.divisor.num, s.divisor.den, "cyan")}`;
        this.tagStep1.textContent = "ALIGN";
        this.tagStep1.classList.remove("ok");
      }
      this.btnCdDec.disabled = busy || s.commonDen <= 2;
      this.btnCdInc.disabled = busy || s.commonDen >= 48;
      this.cardStep1.classList.toggle("active", !s.gaugeAligned && !busy);
      this.cardStep1.classList.toggle("done", s.gaugeAligned);
      if (s.valveInverted) {
        this.eqInvert.innerHTML = `${fracHTML(s.dividend.num, s.dividend.den, "amber")}<span class="op-sym">\xD7</span>${fracHTML(s.divisor.den, s.divisor.num, "emerald")}`;
        this.btnInvert.textContent = "INVERTED";
        this.btnInvert.classList.add("emerald");
        this.tagStep2.textContent = "FLIPPED";
        this.tagStep2.classList.add("ok");
      } else {
        this.eqInvert.innerHTML = `${fracHTML(s.dividend.num, s.dividend.den, "amber")}<span class="op-sym">\xF7</span>${fracHTML(s.divisor.num, s.divisor.den, "cyan")}`;
        this.btnInvert.textContent = "INVERT \xF7\u2192\xD7";
        this.btnInvert.classList.remove("emerald");
        this.tagStep2.textContent = "FLIP";
        this.tagStep2.classList.remove("ok");
      }
      this.btnInvert.disabled = busy;
      this.cardStep2.classList.toggle("active", s.gaugeAligned && !s.valveInverted && !busy);
      this.cardStep2.classList.toggle("done", s.valveInverted);
      this.valQNum.textContent = String(s.quotientNum);
      this.valQDen.textContent = String(s.quotientDen);
      const mixedText = formatMixedText({ num: s.quotientNum, den: s.quotientDen });
      this.valMixed.innerHTML = `<div>= <b>${mixedText}</b></div><div>vials</div>`;
      const qLocked = busy || !s.valveInverted;
      this.btnQNumDec.disabled = qLocked || s.quotientNum <= 1;
      this.btnQNumInc.disabled = qLocked || s.quotientNum >= 60;
      this.btnQDenDec.disabled = qLocked || s.quotientDen <= 1;
      this.btnQDenInc.disabled = qLocked || s.quotientDen >= 36;
      this.tagStep3.textContent = s.valveInverted ? "VERIFY" : "LOCKED";
      this.tagStep3.classList.toggle("ok", s.phase === "result_ok");
      this.cardStep3.classList.toggle("active", s.valveInverted && !busy);
      this.cardStep3.classList.toggle("done", s.phase === "result_ok");
      this.btnPour.disabled = qLocked;
      const effRate = (upg.flowMultiplier / (s.isColdSyrup ? 2.65 : 1)).toFixed(1);
      this.pourSpeedLbl.textContent = s.phase === "pouring" ? `${Math.round(s.pourProgress * 100)}%` : `${effRate}\xD7 FLOW`;
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const scene = new RefineryScene();
    const hud = new BenchHUD();
    hud.bind(scene);
    scene.setListener({
      onStateChange: (snapshot, message, tone) => {
        hud.render(snapshot, message, tone);
      },
      onRecordsLoaded: (records) => {
        hud.setRecords(records);
      }
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#10151c",
      width: window.innerWidth,
      height: window.innerHeight,
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
          scene.setPaused(true);
        });
        canvas.addEventListener("webglcontextrestored", () => {
          scene.setPaused(false);
        });
      }
    });
    window.game = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startGame() {
        scene.startGame();
      },
      restartGame() {
        scene.restartGame();
      },
      setCommonDen(den) {
        scene.setCommonDen(den);
      },
      invertValve() {
        scene.invertValve();
      },
      setQuotient(num, den) {
        scene.setQuotient(num, den);
      },
      triggerPour() {
        scene.triggerPour();
      },
      buyUpgrade() {
        return scene.buyUpgrade();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWc1cmt0TS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvUmVmaW5lcnlTY2VuZS50cyIsICIuLi9zcmMvbWF0aC9mcmFjdGlvbnMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL2F1ZGlvLnRzIiwgIi4uL3NyYy9zeXN0ZW1zL3N0b3JhZ2UudHMiLCAiLi4vc3JjL3VpL0JlbmNoSFVELnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFJlZmluZXJ5U2NlbmUgfSBmcm9tICcuL3NjZW5lcy9SZWZpbmVyeVNjZW5lJztcbmltcG9ydCB7IEJlbmNoSFVEIH0gZnJvbSAnLi91aS9CZW5jaEhVRCc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIFByb2NlZWQgZXZlbiBpZiBmb250IHJlYWRpbmVzcyByZWplY3RzXG4gIH1cblxuICBjb25zdCBzY2VuZSA9IG5ldyBSZWZpbmVyeVNjZW5lKCk7XG4gIGNvbnN0IGh1ZCA9IG5ldyBCZW5jaEhVRCgpO1xuICBodWQuYmluZChzY2VuZSk7XG5cbiAgc2NlbmUuc2V0TGlzdGVuZXIoe1xuICAgIG9uU3RhdGVDaGFuZ2U6IChzbmFwc2hvdCwgbWVzc2FnZSwgdG9uZSkgPT4ge1xuICAgICAgaHVkLnJlbmRlcihzbmFwc2hvdCwgbWVzc2FnZSwgdG9uZSk7XG4gICAgfSxcbiAgICBvblJlY29yZHNMb2FkZWQ6IChyZWNvcmRzKSA9PiB7XG4gICAgICBodWQuc2V0UmVjb3JkcyhyZWNvcmRzKTtcbiAgICB9LFxuICB9KTtcblxuICBjb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMxMDE1MWMnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2NlbmUuc2V0UGF1c2VkKHRydWUpO1xuICAgICAgfSk7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0cmVzdG9yZWQnLCAoKSA9PiB7XG4gICAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgYW5kIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHJlc3RhcnRHYW1lKCkge1xuICAgICAgc2NlbmUucmVzdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNldENvbW1vbkRlbihkZW46IG51bWJlcikge1xuICAgICAgc2NlbmUuc2V0Q29tbW9uRGVuKGRlbik7XG4gICAgfSxcbiAgICBpbnZlcnRWYWx2ZSgpIHtcbiAgICAgIHNjZW5lLmludmVydFZhbHZlKCk7XG4gICAgfSxcbiAgICBzZXRRdW90aWVudChudW06IG51bWJlciwgZGVuOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNldFF1b3RpZW50KG51bSwgZGVuKTtcbiAgICB9LFxuICAgIHRyaWdnZXJQb3VyKCkge1xuICAgICAgc2NlbmUudHJpZ2dlclBvdXIoKTtcbiAgICB9LFxuICAgIGJ1eVVwZ3JhZGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuYnV5VXBncmFkZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHtcbiAgQmF0Y2hQaGFzZSxcbiAgQmF0Y2hQcm9ibGVtLFxuICBHYW1lU2NyZWVuLFxuICBQZXJzaXN0ZW50UmVjb3JkcyxcbiAgUmVmaW5lcnlTdGF0ZVNuYXBzaG90LFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQge1xuICBjcmVhdGVCYXRjaFByb2JsZW0sXG4gIGZvcm1hdE1peGVkVGV4dCxcbiAgZnJhY3Rpb25zRXF1YWwsXG4gIGZyYWN0aW9uVmFsdWUsXG4gIGdldFZhbHZlVXBncmFkZUluZm8sXG4gIGlzQ29tbW9uTXVsdGlwbGUsXG59IGZyb20gJy4uL21hdGgvZnJhY3Rpb25zJztcbmltcG9ydCB7IHJlZmluZXJ5QXVkaW8gfSBmcm9tICcuLi9zeXN0ZW1zL2F1ZGlvJztcbmltcG9ydCB7IGxvYWRSZWNvcmRzLCBzYXZlUmVjb3JkcyB9IGZyb20gJy4uL3N5c3RlbXMvc3RvcmFnZSc7XG5cbmludGVyZmFjZSBQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIGtpbmQ6ICdidWJibGUnIHwgJ2Ryb3BsZXQnIHwgJ3N0ZWFtJyB8ICdzcGFya2xlJztcbn1cblxuaW50ZXJmYWNlIEJlbmNoR2VvbWV0cnkge1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbiAgY29tcGFjdDogYm9vbGVhbjtcbiAgdG9wU2FmZTogbnVtYmVyO1xuICBib3R0b21TYWZlOiBudW1iZXI7XG4gIG1pZFk6IG51bWJlcjtcbiAgdGFua1g6IG51bWJlcjtcbiAgdGFua1k6IG51bWJlcjtcbiAgdGFua1c6IG51bWJlcjtcbiAgdGFua0g6IG51bWJlcjtcbiAgdmFsdmVYOiBudW1iZXI7XG4gIHZhbHZlWTogbnVtYmVyO1xuICB2YWx2ZVNpemU6IG51bWJlcjtcbiAgZ2F1Z2VYOiBudW1iZXI7XG4gIGdhdWdlWTogbnVtYmVyO1xuICBnYXVnZVNpemU6IG51bWJlcjtcbiAgcmFja1g6IG51bWJlcjtcbiAgcmFja1k6IG51bWJlcjtcbiAgcmFja1c6IG51bWJlcjtcbiAgcmFja0g6IG51bWJlcjtcbiAgdmlhbEFyZWFZOiBudW1iZXI7XG4gIHZpYWxIOiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVMaXN0ZW5lciB7XG4gIG9uU3RhdGVDaGFuZ2Uoc25hcHNob3Q6IFJlZmluZXJ5U3RhdGVTbmFwc2hvdCwgbWVzc2FnZT86IHN0cmluZywgbWVzc2FnZVRvbmU/OiAnbmV1dHJhbCcgfCAnb2snIHwgJ2VycicpOiB2b2lkO1xuICBvblJlY29yZHNMb2FkZWQocmVjb3JkczogUGVyc2lzdGVudFJlY29yZHMpOiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgUmVmaW5lcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgbGlzdGVuZXI6IFNjZW5lTGlzdGVuZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSByZWNvcmRzOiBQZXJzaXN0ZW50UmVjb3JkcyA9IHsgaGlnaFNjb3JlOiAwLCBiZXN0U3RyZWFrOiAwLCB0b3RhbEJhdGNoZXM6IDAgfTtcblxuICAvLyBDb3JlIGdhbWUgc3RhdGVcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIHBoYXNlOiBCYXRjaFBoYXNlID0gJ2FsaWduX2dhdWdlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgY3JlZGl0cyA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBwcmVzc3VyZSA9IDA7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWF4UHJlc3N1cmUgPSA1O1xuICBwcml2YXRlIGJhdGNoTnVtYmVyID0gMTtcbiAgcHJpdmF0ZSBiYXRjaGVzQ2xlYXJlZCA9IDA7XG4gIHByaXZhdGUgdmFsdmVMZXZlbCA9IDE7XG4gIHByaXZhdGUgcHJvYmxlbTogQmF0Y2hQcm9ibGVtID0gY3JlYXRlQmF0Y2hQcm9ibGVtKDEpO1xuXG4gIC8vIFBsYXllciBiZW5jaCBjb250cm9sc1xuICBwcml2YXRlIGNvbW1vbkRlbiA9IDQ7XG4gIHByaXZhdGUgZ2F1Z2VBbGlnbmVkID0gZmFsc2U7XG4gIHByaXZhdGUgdmFsdmVJbnZlcnRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHF1b3RpZW50TnVtID0gMTtcbiAgcHJpdmF0ZSBxdW90aWVudERlbiA9IDE7XG5cbiAgLy8gQW5pbWF0aW9uIHRpbWVycyAmIHZpc3VhbCBzdGF0ZVxuICBwcml2YXRlIGVsYXBzZWQgPSAwO1xuICBwcml2YXRlIHZhbHZlQW5nbGVEZWcgPSAwO1xuICBwcml2YXRlIHRhcmdldFZhbHZlQW5nbGVEZWcgPSAwO1xuICBwcml2YXRlIGRpc3BsYXlQcmVzc3VyZSA9IDA7XG4gIHByaXZhdGUgcG91clByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBwb3VyRHVyYXRpb24gPSAyLjI7XG4gIHByaXZhdGUgcG91ck91dGNvbWU6ICdleGFjdCcgfCAnb3ZlcmZsb3cnIHwgJ3VuZGVyZmlsbCcgPSAnZXhhY3QnO1xuICBwcml2YXRlIHBvdXJUYXJnZXRWaWFscyA9IDA7XG4gIHByaXZhdGUgcmVzdWx0VGltZXIgPSAwO1xuICBwcml2YXRlIHBvdXJBdWRpb0Nvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBnYXVnZVRpY2tDb29sZG93biA9IDA7XG4gIHByaXZhdGUgc2NyZWVuU2hha2VUaW1lciA9IDA7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgcGFydGljbGVzOiBQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgc3RhdHVzTWVzc2FnZSA9ICcnO1xuICBwcml2YXRlIHN0YXR1c1RvbmU6ICduZXV0cmFsJyB8ICdvaycgfCAnZXJyJyA9ICduZXV0cmFsJztcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiYWNrZHJvcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBncmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBvdmVybGF5R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmFsdmVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ2F1Z2VTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmFja1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsYWJlbFRhbmtUaXRsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsVGFua0ZyYWMhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbFZhbHZlQ2FwdGlvbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGxhYmVsR2F1Z2VDYXB0aW9uITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbGFiZWxSYWNrVGl0bGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsYWJlbFN5cnVwQmFkZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB2aWFsTGFiZWxzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgdGFua1RpY2tMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICBwcml2YXRlIGdlb20hOiBCZW5jaEdlb21ldHJ5O1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdSZWZpbmVyeVNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRMaXN0ZW5lcihsaXN0ZW5lcjogU2NlbmVMaXN0ZW5lcik6IHZvaWQge1xuICAgIHRoaXMubGlzdGVuZXIgPSBsaXN0ZW5lcjtcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2JhY2tkcm9wJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc192YWx2ZScsICdhc3NldHMvc3ByaXRlcy9icmFzc192YWx2ZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3ByZXNzdXJlX2dhdWdlJywgJ2Fzc2V0cy9zcHJpdGVzL3ByZXNzdXJlX2dhdWdlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndmlhbF9yYWNrJywgJ2Fzc2V0cy9zcHJpdGVzL3ZpYWxfcmFjay5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBmbGFncyBzYWZlbHkgb24gc2NlbmUgY3JlYXRlL3Jlc3RhcnRcbiAgICB0aGlzLnBhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy52aWFsTGFiZWxzID0gW107XG4gICAgdGhpcy50YW5rVGlja0xhYmVscyA9IFtdO1xuXG4gICAgdGhpcy5iYWNrZHJvcCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfYmFja2Ryb3AnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuICAgIHRoaXMuZ3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuXG4gICAgdGhpcy5yYWNrU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZpYWxfcmFjaycpLnNldE9yaWdpbigwLjUsIDAuODYpLnNldERlcHRoKDMpO1xuICAgIC8vIGJyYXNzX3ZhbHZlICYgcHJlc3N1cmVfZ2F1Z2UgaGF2ZSBvcGFxdWUgYm9keSBodWIgY2VudGVyZWQgYXQgKDAuNSwgMC42OCkgaW4gNTEyeDUxMiBjYW52YXNcbiAgICB0aGlzLnZhbHZlU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnYnJhc3NfdmFsdmUnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNjgpXG4gICAgICAuc2V0RGVwdGgoNSlcbiAgICAgIC5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG5cbiAgICB0aGlzLmdhdWdlU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAncHJlc3N1cmVfZ2F1Z2UnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNjgpXG4gICAgICAuc2V0RGVwdGgoNSk7XG5cbiAgICB0aGlzLm92ZXJsYXlHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICBjb25zdCBmb250VGl0bGUgPSB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgIGNvbG9yOiAnI2U3YzA3MycsXG4gICAgICBzdHJva2U6ICcjMGEwZjE0JyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICB9O1xuICAgIGNvbnN0IGZvbnRNb25vID0ge1xuICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICBjb2xvcjogJyNmZmQzNmUnLFxuICAgICAgc3Ryb2tlOiAnIzBhMGYxNCcsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgfTtcblxuICAgIHRoaXMubGFiZWxUYW5rVGl0bGUgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTVE9SQUdFIFRBTksgKDEgTCknLCBmb250VGl0bGUpLnNldE9yaWdpbigwLjUsIDEpLnNldERlcHRoKDcpO1xuICAgIHRoaXMubGFiZWxUYW5rRnJhYyA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJzMvNCBMJywgeyAuLi5mb250TW9ubywgZm9udFNpemU6ICcxN3B4JyB9KS5zZXRPcmlnaW4oMC41LCAwKS5zZXREZXB0aCg3KTtcbiAgICB0aGlzLmxhYmVsVmFsdmVDYXB0aW9uID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnUkVDSVBST0NBTCBWQUxWRScsIHsgLi4uZm9udFRpdGxlLCBmb250U2l6ZTogJzEycHgnIH0pLnNldE9yaWdpbigwLjUsIDApLnNldERlcHRoKDcpO1xuICAgIHRoaXMubGFiZWxHYXVnZUNhcHRpb24gPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdQUkVTU1VSRSAwLzUnLCB7IC4uLmZvbnRNb25vLCBmb250U2l6ZTogJzEycHgnLCBjb2xvcjogJyNlZWYzZjgnIH0pLnNldE9yaWdpbigwLjUsIDApLnNldERlcHRoKDcpO1xuICAgIHRoaXMubGFiZWxSYWNrVGl0bGUgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTQU1QTEUgVklBTFMgKDEvMiBMIEVBQ0gpJywgZm9udFRpdGxlKS5zZXRPcmlnaW4oMC41LCAxKS5zZXREZXB0aCg3KTtcbiAgICB0aGlzLmxhYmVsU3lydXBCYWRnZSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnQ09MRCBTWVJVUCBcdTIwMjIgSElHSCBWSVNDT1NJVFknLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2M5ZjBmZicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMxMjM2NGEnLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDIgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDgpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDU7IGkrKykge1xuICAgICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2VlZjNmOCcsXG4gICAgICAgICAgc3Ryb2tlOiAnIzBhMGYxNCcsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgICAuc2V0RGVwdGgoOCk7XG4gICAgICB0aGlzLnZpYWxMYWJlbHMucHVzaCh0KTtcbiAgICB9XG5cbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDU7IGkrKykge1xuICAgICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzllYjBjNCcsXG4gICAgICAgICAgc3Ryb2tlOiAnIzBhMGYxNCcsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDEsIDAuNSlcbiAgICAgICAgLnNldERlcHRoKDcpO1xuICAgICAgdGhpcy50YW5rVGlja0xhYmVscy5wdXNoKHQpO1xuICAgIH1cblxuICAgIC8vIERpcmVjdCBjYW52YXMgaW50ZXJhY3Rpb24gb24gdGhlIGJyYXNzIHZhbHZlIHdoZWVsXG4gICAgdGhpcy52YWx2ZVNwcml0ZS5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAodGhpcy5waGFzZSA9PT0gJ2FsaWduX2dhdWdlJyB8fCB0aGlzLnBoYXNlID09PSAnaW52ZXJ0X3ZhbHZlJykpIHtcbiAgICAgICAgdGhpcy5pbnZlcnRWYWx2ZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dEJlbmNoKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmxvYWRCYXRjaCgxLCBmYWxzZSk7XG4gICAgdGhpcy5sYXlvdXRCZW5jaCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgbGlmZXRpbWUgcmVjb3JkcyBhc3luY2hyb25vdXNseVxuICAgIGxvYWRSZWNvcmRzKCkudGhlbigocmVjKSA9PiB7XG4gICAgICB0aGlzLnJlY29yZHMgPSByZWM7XG4gICAgICB0aGlzLmxpc3RlbmVyPy5vblJlY29yZHNMb2FkZWQocmVjKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0QmVuY2god2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gTWF0aC5tYXgoMzIwLCB3aWR0aCk7XG4gICAgY29uc3QgaCA9IE1hdGgubWF4KDI0MCwgaGVpZ2h0KTtcbiAgICBjb25zdCBjb21wYWN0ID0gdyA8IDkwMCB8fCBoIDwgNTAwO1xuXG4gICAgLy8gQ292ZXIgYmFja2Ryb3AgY2xlYW5seVxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmFja2Ryb3Auc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICBjb25zdCB0b3BTYWZlID0gY29tcGFjdCA/IDQ0IDogNjI7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGNvbXBhY3QgPyAxMTQgOiAxNTA7XG4gICAgY29uc3QgcGxheUggPSBNYXRoLm1heCgxNTAsIGggLSB0b3BTYWZlIC0gYm90dG9tU2FmZSk7XG4gICAgY29uc3QgbWlkWSA9IHRvcFNhZmUgKyBwbGF5SCAqIDAuNTI7XG5cbiAgICBjb25zdCB0YW5rVyA9IE1hdGgubWluKHcgKiAwLjE3LCBjb21wYWN0ID8gMTE1IDogMTU1KTtcbiAgICBjb25zdCB0YW5rSCA9IE1hdGgubWluKHBsYXlIICogMC43MiwgY29tcGFjdCA/IDE4NSA6IDI5MCk7XG4gICAgY29uc3QgdGFua1ggPSB3ICogMC4xOTtcbiAgICBjb25zdCB0YW5rWSA9IG1pZFkgLSB0YW5rSCAqIDAuNTtcblxuICAgIGNvbnN0IHZhbHZlWCA9IHcgKiAwLjQ1O1xuICAgIGNvbnN0IHZhbHZlWSA9IG1pZFkgKyBwbGF5SCAqIDAuMTU7XG4gICAgY29uc3QgdmFsdmVTaXplID0gTWF0aC5taW4ocGxheUggKiAwLjM0LCB3ICogMC4xMywgY29tcGFjdCA/IDg0IDogMTI0KTtcblxuICAgIGNvbnN0IGdhdWdlWCA9IHcgKiAwLjQ1O1xuICAgIGNvbnN0IGdhdWdlWSA9IG1pZFkgLSBwbGF5SCAqIDAuMjI7XG4gICAgY29uc3QgZ2F1Z2VTaXplID0gTWF0aC5taW4ocGxheUggKiAwLjM2LCB3ICogMC4xNCwgY29tcGFjdCA/IDg2IDogMTMyKTtcblxuICAgIGNvbnN0IHJhY2tXID0gTWF0aC5taW4odyAqIDAuMzYsIGNvbXBhY3QgPyAyNTAgOiAzOTApO1xuICAgIGNvbnN0IHJhY2tIID0gcmFja1cgKiAwLjQyO1xuICAgIGNvbnN0IHJhY2tYID0gdyAqIDAuNzY7XG4gICAgY29uc3QgcmFja1kgPSB0YW5rWSArIHRhbmtIICsgKGNvbXBhY3QgPyAxMCA6IDE0KTtcbiAgICBjb25zdCB2aWFsSCA9IE1hdGgubWluKHRhbmtIICogMC42NiwgY29tcGFjdCA/IDEyMCA6IDE4NSk7XG4gICAgY29uc3QgdmlhbEFyZWFZID0gcmFja1kgLSByYWNrSCAqIDAuMzggLSB2aWFsSDtcblxuICAgIHRoaXMuZ2VvbSA9IHtcbiAgICAgIHcsXG4gICAgICBoLFxuICAgICAgY29tcGFjdCxcbiAgICAgIHRvcFNhZmUsXG4gICAgICBib3R0b21TYWZlLFxuICAgICAgbWlkWSxcbiAgICAgIHRhbmtYLFxuICAgICAgdGFua1ksXG4gICAgICB0YW5rVyxcbiAgICAgIHRhbmtILFxuICAgICAgdmFsdmVYLFxuICAgICAgdmFsdmVZLFxuICAgICAgdmFsdmVTaXplLFxuICAgICAgZ2F1Z2VYLFxuICAgICAgZ2F1Z2VZLFxuICAgICAgZ2F1Z2VTaXplLFxuICAgICAgcmFja1gsXG4gICAgICByYWNrWSxcbiAgICAgIHJhY2tXLFxuICAgICAgcmFja0gsXG4gICAgICB2aWFsQXJlYVksXG4gICAgICB2aWFsSCxcbiAgICB9O1xuXG4gICAgLy8gU2NhbGUgYnJhc3NfdmFsdmUgJiBwcmVzc3VyZV9nYXVnZSBieSBvcGFxdWUgYm9keSBkaWFtZXRlciAoMzIwcHggaW5zaWRlIDUxMnB4KVxuICAgIHRoaXMudmFsdmVTcHJpdGUuc2V0UG9zaXRpb24odmFsdmVYLCB2YWx2ZVkpLnNldFNjYWxlKHZhbHZlU2l6ZSAvIDMyMCk7XG4gICAgdGhpcy5nYXVnZVNwcml0ZS5zZXRQb3NpdGlvbihnYXVnZVgsIGdhdWdlWSkuc2V0U2NhbGUoZ2F1Z2VTaXplIC8gMzIwKTtcbiAgICB0aGlzLnJhY2tTcHJpdGUuc2V0UG9zaXRpb24ocmFja1gsIHJhY2tZKS5zZXRTY2FsZShyYWNrVyAvIDUwNCk7XG5cbiAgICBjb25zdCB0aXRsZUZvbnRTaXplID0gY29tcGFjdCA/ICcxMXB4JyA6ICcxNHB4JztcbiAgICBjb25zdCBzdWJGb250U2l6ZSA9IGNvbXBhY3QgPyAnMTJweCcgOiAnMTZweCc7XG4gICAgdGhpcy5sYWJlbFRhbmtUaXRsZVxuICAgICAgLnNldEZvbnRTaXplKHRpdGxlRm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24odGFua1gsIHRhbmtZIC0gKGNvbXBhY3QgPyAxNCA6IDE4KSk7XG4gICAgdGhpcy5sYWJlbFRhbmtGcmFjXG4gICAgICAuc2V0Rm9udFNpemUoc3ViRm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24odGFua1gsIHRhbmtZICsgdGFua0ggKyAoY29tcGFjdCA/IDEwIDogMTQpKTtcbiAgICB0aGlzLmxhYmVsVmFsdmVDYXB0aW9uXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4JylcbiAgICAgIC5zZXRQb3NpdGlvbih2YWx2ZVgsIHZhbHZlWSArIHZhbHZlU2l6ZSAqIDAuNTYpO1xuICAgIHRoaXMubGFiZWxHYXVnZUNhcHRpb25cbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKVxuICAgICAgLnNldFBvc2l0aW9uKGdhdWdlWCwgZ2F1Z2VZICsgZ2F1Z2VTaXplICogMC41Nik7XG4gICAgdGhpcy5sYWJlbFJhY2tUaXRsZVxuICAgICAgLnNldEZvbnRTaXplKHRpdGxlRm9udFNpemUpXG4gICAgICAuc2V0UG9zaXRpb24ocmFja1ggKyByYWNrVyAqIDAuMDQsIHZpYWxBcmVhWSAtIChjb21wYWN0ID8gMjYgOiAzNCkpO1xuICAgIHRoaXMubGFiZWxTeXJ1cEJhZGdlXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JylcbiAgICAgIC5zZXRQb3NpdGlvbih0YW5rWCwgdGFua1kgKyB0YW5rSCAqIDAuNSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHJlZmluZXJ5QXVkaW8udW5sb2NrQW5kU3RhcnQoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmNyZWRpdHMgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnByZXNzdXJlID0gMDtcbiAgICB0aGlzLmRpc3BsYXlQcmVzc3VyZSA9IDA7XG4gICAgdGhpcy5iYXRjaGVzQ2xlYXJlZCA9IDA7XG4gICAgdGhpcy52YWx2ZUxldmVsID0gMTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMubG9hZEJhdGNoKDEsIHRydWUpO1xuICAgIHJlZmluZXJ5QXVkaW8ucGxheSgndmFsdmUnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN0YXJ0R2FtZSgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHJpdmF0ZSBsb2FkQmF0Y2gobnVtOiBudW1iZXIsIG5vdGlmeTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYmF0Y2hOdW1iZXIgPSBudW07XG4gICAgdGhpcy5wcm9ibGVtID0gY3JlYXRlQmF0Y2hQcm9ibGVtKG51bSk7XG4gICAgdGhpcy5waGFzZSA9ICdhbGlnbl9nYXVnZSc7XG4gICAgLy8gU3RhcnQgY29tbW9uRGVuIGF0IHRoZSBsYXJnZXIgb2YgdGhlIHR3byBkZW5vbWluYXRvcnMgKG9yIHNoaWZ0ZWQgYnkgMSBpZiBhbHJlYWR5IGEgbXVsdGlwbGUpXG4gICAgY29uc3QgbWF4RCA9IE1hdGgubWF4KHRoaXMucHJvYmxlbS5kaXZpZGVuZC5kZW4sIHRoaXMucHJvYmxlbS5kaXZpc29yLmRlbik7XG4gICAgdGhpcy5jb21tb25EZW4gPSBpc0NvbW1vbk11bHRpcGxlKG1heEQsIHRoaXMucHJvYmxlbS5kaXZpZGVuZC5kZW4sIHRoaXMucHJvYmxlbS5kaXZpc29yLmRlbilcbiAgICAgID8gTWF0aC5tYXgoMiwgbWF4RCAtIDEpXG4gICAgICA6IG1heEQ7XG4gICAgdGhpcy5nYXVnZUFsaWduZWQgPSBpc0NvbW1vbk11bHRpcGxlKFxuICAgICAgdGhpcy5jb21tb25EZW4sXG4gICAgICB0aGlzLnByb2JsZW0uZGl2aWRlbmQuZGVuLFxuICAgICAgdGhpcy5wcm9ibGVtLmRpdmlzb3IuZGVuLFxuICAgICk7XG4gICAgdGhpcy52YWx2ZUludmVydGVkID0gZmFsc2U7XG4gICAgdGhpcy50YXJnZXRWYWx2ZUFuZ2xlRGVnID0gMDtcbiAgICB0aGlzLnF1b3RpZW50TnVtID0gMTtcbiAgICB0aGlzLnF1b3RpZW50RGVuID0gMTtcbiAgICB0aGlzLnBvdXJQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy5yZXN1bHRUaW1lciA9IDA7XG5cbiAgICB0aGlzLmxhYmVsVGFua0ZyYWMuc2V0VGV4dChgJHt0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtfS8ke3RoaXMucHJvYmxlbS5kaXZpZGVuZC5kZW59IExgKTtcbiAgICB0aGlzLmxhYmVsUmFja1RpdGxlLnNldFRleHQoXG4gICAgICBgU0FNUExFIFZJQUxTICgke3RoaXMucHJvYmxlbS5kaXZpc29yLm51bX0vJHt0aGlzLnByb2JsZW0uZGl2aXNvci5kZW59IEwgRUFDSClgLFxuICAgICk7XG4gICAgdGhpcy5sYWJlbFN5cnVwQmFkZ2Uuc2V0VmlzaWJsZSh0aGlzLnByb2JsZW0uaXNDb2xkU3lydXApO1xuXG4gICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gdGhpcy5wcm9ibGVtLmlzQ29sZFN5cnVwXG4gICAgICA/IGBDT0xEIFNZUlVQIEJBVENIISBTdGVwIDE6IEFsaWduIGEgQ29tbW9uIERlbm9taW5hdG9yIGZvciAke3RoaXMucHJvYmxlbS5kaXZpZGVuZC5udW19LyR7dGhpcy5wcm9ibGVtLmRpdmlkZW5kLmRlbn0gYW5kICR7dGhpcy5wcm9ibGVtLmRpdmlzb3IubnVtfS8ke3RoaXMucHJvYmxlbS5kaXZpc29yLmRlbn0uYFxuICAgICAgOiBgU3RlcCAxOiBBbGlnbiBhIENvbW1vbiBEZW5vbWluYXRvciBnYXVnZSBmb3IgJHt0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtfS8ke3RoaXMucHJvYmxlbS5kaXZpZGVuZC5kZW59IEwgYW5kICR7dGhpcy5wcm9ibGVtLmRpdmlzb3IubnVtfS8ke3RoaXMucHJvYmxlbS5kaXZpc29yLmRlbn0gTC5gO1xuICAgIHRoaXMuc3RhdHVzVG9uZSA9ICduZXV0cmFsJztcblxuICAgIGlmIChub3RpZnkpIHtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFkanVzdENvbW1vbkRlbihkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgKHRoaXMucGhhc2UgIT09ICdhbGlnbl9nYXVnZScgJiYgdGhpcy5waGFzZSAhPT0gJ2ludmVydF92YWx2ZScpKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuc2V0Q29tbW9uRGVuKHRoaXMuY29tbW9uRGVuICsgZGVsdGEpO1xuICB9XG5cbiAgcHVibGljIHNldENvbW1vbkRlbihkZW46IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICh0aGlzLnBoYXNlICE9PSAnYWxpZ25fZ2F1Z2UnICYmIHRoaXMucGhhc2UgIT09ICdpbnZlcnRfdmFsdmUnKSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMiwgTWF0aC5taW4oNDgsIE1hdGgucm91bmQoZGVuKSkpO1xuICAgIGlmIChjbGFtcGVkID09PSB0aGlzLmNvbW1vbkRlbikgcmV0dXJuO1xuICAgIHRoaXMuY29tbW9uRGVuID0gY2xhbXBlZDtcbiAgICBjb25zdCB3YXNBbGlnbmVkID0gdGhpcy5nYXVnZUFsaWduZWQ7XG4gICAgdGhpcy5nYXVnZUFsaWduZWQgPSBpc0NvbW1vbk11bHRpcGxlKFxuICAgICAgdGhpcy5jb21tb25EZW4sXG4gICAgICB0aGlzLnByb2JsZW0uZGl2aWRlbmQuZGVuLFxuICAgICAgdGhpcy5wcm9ibGVtLmRpdmlzb3IuZGVuLFxuICAgICk7XG5cbiAgICByZWZpbmVyeUF1ZGlvLnBsYXkoJ2NsaW5rJywgeyByYXRlOiB0aGlzLmdhdWdlQWxpZ25lZCA/IDEuMjUgOiAwLjk1LCBqaXR0ZXI6IDAuMDQgfSk7XG5cbiAgICBpZiAodGhpcy5nYXVnZUFsaWduZWQgJiYgIXdhc0FsaWduZWQpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnaW52ZXJ0X3ZhbHZlJztcbiAgICAgIGNvbnN0IHRhbmtUaWNrcyA9ICh0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtICogdGhpcy5jb21tb25EZW4pIC8gdGhpcy5wcm9ibGVtLmRpdmlkZW5kLmRlbjtcbiAgICAgIGNvbnN0IHZpYWxUaWNrcyA9ICh0aGlzLnByb2JsZW0uZGl2aXNvci5udW0gKiB0aGlzLmNvbW1vbkRlbikgLyB0aGlzLnByb2JsZW0uZGl2aXNvci5kZW47XG4gICAgICB0aGlzLnN0YXR1c01lc3NhZ2UgPSBgR2F1Z2UgbG9ja2VkIGF0IC8ke3RoaXMuY29tbW9uRGVufSAoJHt0YW5rVGlja3N9LyR7dGhpcy5jb21tb25EZW59IFx1MDBGNyAke3ZpYWxUaWNrc30vJHt0aGlzLmNvbW1vbkRlbn0pISBTdGVwIDI6IFR1cm4gdGhlIFJlY2lwcm9jYWwgVmFsdmUuYDtcbiAgICAgIHRoaXMuc3RhdHVzVG9uZSA9ICdvayc7XG4gICAgICB0aGlzLnNwYXduU3BhcmtsZXModGhpcy5nZW9tLnRhbmtYICsgdGhpcy5nZW9tLnRhbmtXICogMC41LCB0aGlzLmdlb20udGFua1kgKyB0aGlzLmdlb20udGFua0ggKiAwLjQsIDgsIDB4NTZlM2ZmKTtcbiAgICB9IGVsc2UgaWYgKCF0aGlzLmdhdWdlQWxpZ25lZCkge1xuICAgICAgdGhpcy5waGFzZSA9ICdhbGlnbl9nYXVnZSc7XG4gICAgICB0aGlzLnN0YXR1c01lc3NhZ2UgPSBgRmluZCBhIGRlbm9taW5hdG9yIGRpdmlzaWJsZSBieSBib3RoICR7dGhpcy5wcm9ibGVtLmRpdmlkZW5kLmRlbn0gYW5kICR7dGhpcy5wcm9ibGVtLmRpdmlzb3IuZGVufS5gO1xuICAgICAgdGhpcy5zdGF0dXNUb25lID0gJ25ldXRyYWwnO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGludmVydFZhbHZlKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwb3VyaW5nJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X29rJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X2VycicpIHJldHVybjtcblxuICAgIHRoaXMudmFsdmVJbnZlcnRlZCA9ICF0aGlzLnZhbHZlSW52ZXJ0ZWQ7XG4gICAgdGhpcy50YXJnZXRWYWx2ZUFuZ2xlRGVnID0gdGhpcy52YWx2ZUludmVydGVkID8gMTgwIDogMDtcbiAgICByZWZpbmVyeUF1ZGlvLnBsYXkoJ3ZhbHZlJywgeyByYXRlOiB0aGlzLnZhbHZlSW52ZXJ0ZWQgPyAxLjA1IDogMC44OCB9KTtcbiAgICB0aGlzLnNwYXduU3RlYW0odGhpcy5nZW9tLnZhbHZlWCwgdGhpcy5nZW9tLnZhbHZlWSwgMTApO1xuXG4gICAgaWYgKHRoaXMudmFsdmVJbnZlcnRlZCkge1xuICAgICAgdGhpcy5waGFzZSA9ICdpbnZlcnRfdmFsdmUnO1xuICAgICAgY29uc3QgeyBkaXZpZGVuZCwgZGl2aXNvciB9ID0gdGhpcy5wcm9ibGVtO1xuICAgICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gYFZhbHZlIGludmVydGVkISBNdWx0aXBseSAke2RpdmlkZW5kLm51bX0vJHtkaXZpZGVuZC5kZW59IFx1MDBENyAke2Rpdmlzb3IuZGVufS8ke2Rpdmlzb3IubnVtfSwgZGlhbCB0aGUgcXVvdGllbnQsIHRoZW4gcHJlc3MgUE9VUi5gO1xuICAgICAgdGhpcy5zdGF0dXNUb25lID0gJ29rJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gJ1JlY2lwcm9jYWwgdmFsdmUgcmVzZXQuIEZsaXAgdGhlIHZhbHZlIHRvIG11bHRpcGx5IGJ5IHRoZSByZWNpcHJvY2FsLic7XG4gICAgICB0aGlzLnN0YXR1c1RvbmUgPSAnbmV1dHJhbCc7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0UXVvdGllbnQobnVtRGVsdGE6IG51bWJlciwgZGVuRGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLnZhbHZlSW52ZXJ0ZWQpIHJldHVybjtcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BvdXJpbmcnIHx8IHRoaXMucGhhc2UgPT09ICdyZXN1bHRfb2snIHx8IHRoaXMucGhhc2UgPT09ICdyZXN1bHRfZXJyJykgcmV0dXJuO1xuICAgIHRoaXMuc2V0UXVvdGllbnQodGhpcy5xdW90aWVudE51bSArIG51bURlbHRhLCB0aGlzLnF1b3RpZW50RGVuICsgZGVuRGVsdGEpO1xuICB9XG5cbiAgcHVibGljIHNldFF1b3RpZW50KG51bTogbnVtYmVyLCBkZW46IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwb3VyaW5nJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X29rJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X2VycicpIHJldHVybjtcbiAgICB0aGlzLnF1b3RpZW50TnVtID0gTWF0aC5tYXgoMSwgTWF0aC5taW4oNjAsIE1hdGgucm91bmQobnVtKSkpO1xuICAgIHRoaXMucXVvdGllbnREZW4gPSBNYXRoLm1heCgxLCBNYXRoLm1pbigzNiwgTWF0aC5yb3VuZChkZW4pKSk7XG4gICAgcmVmaW5lcnlBdWRpby5wbGF5KCdjbGluaycsIHsgcmF0ZTogMS4wOCwgaml0dGVyOiAwLjA1LCB2b2x1bWU6IDAuNDUgfSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBidXlVcGdyYWRlKCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgaW5mbyA9IGdldFZhbHZlVXBncmFkZUluZm8odGhpcy52YWx2ZUxldmVsKTtcbiAgICBpZiAoaW5mby5uZXh0Q29zdCA9PT0gbnVsbCB8fCB0aGlzLmNyZWRpdHMgPCBpbmZvLm5leHRDb3N0KSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5jcmVkaXRzIC09IGluZm8ubmV4dENvc3Q7XG4gICAgdGhpcy52YWx2ZUxldmVsICs9IDE7XG4gICAgcmVmaW5lcnlBdWRpby5wbGF5KCd1cGdyYWRlJyk7XG4gICAgdGhpcy5zcGF3blNwYXJrbGVzKHRoaXMuZ2VvbS52YWx2ZVgsIHRoaXMuZ2VvbS52YWx2ZVksIDE0LCAweDU2ZTNmZik7XG4gICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gYFF1aWNrLUZpbGwgVmFsdmUgdXBncmFkZWQgdG8gTHYuJHt0aGlzLnZhbHZlTGV2ZWx9ICgke2dldFZhbHZlVXBncmFkZUluZm8odGhpcy52YWx2ZUxldmVsKS5mbG93TXVsdGlwbGllci50b0ZpeGVkKDIpfVx1MDBENyBmbG93IHNwZWVkKSFgO1xuICAgIHRoaXMuc3RhdHVzVG9uZSA9ICdvayc7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyUG91cigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy52YWx2ZUludmVydGVkKSByZXR1cm47XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwb3VyaW5nJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X29rJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X2VycicpIHJldHVybjtcblxuICAgIGNvbnN0IGVudGVyZWQgPSB7IG51bTogdGhpcy5xdW90aWVudE51bSwgZGVuOiB0aGlzLnF1b3RpZW50RGVuIH07XG4gICAgY29uc3QgZXhhY3QgPSB0aGlzLnByb2JsZW0uZXhhY3RRdW90aWVudDtcbiAgICBjb25zdCBlbnRlcmVkVmFsID0gZnJhY3Rpb25WYWx1ZShlbnRlcmVkKTtcbiAgICBjb25zdCBleGFjdFZhbCA9IGZyYWN0aW9uVmFsdWUoZXhhY3QpO1xuXG4gICAgaWYgKGZyYWN0aW9uc0VxdWFsKGVudGVyZWQsIGV4YWN0KSkge1xuICAgICAgdGhpcy5wb3VyT3V0Y29tZSA9ICdleGFjdCc7XG4gICAgICB0aGlzLnBvdXJUYXJnZXRWaWFscyA9IGV4YWN0VmFsO1xuICAgIH0gZWxzZSBpZiAoZW50ZXJlZFZhbCA+IGV4YWN0VmFsKSB7XG4gICAgICB0aGlzLnBvdXJPdXRjb21lID0gJ292ZXJmbG93JztcbiAgICAgIHRoaXMucG91clRhcmdldFZpYWxzID0gTWF0aC5taW4oZXhhY3RWYWwgKyAwLjY1LCB0aGlzLmdldFZpc2libGVWaWFsQ291bnQoKSArIDAuMTUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBvdXJPdXRjb21lID0gJ3VuZGVyZmlsbCc7XG4gICAgICB0aGlzLnBvdXJUYXJnZXRWaWFscyA9IE1hdGgubWF4KDAuMiwgZW50ZXJlZFZhbCk7XG4gICAgfVxuXG4gICAgY29uc3QgdXBncmFkZSA9IGdldFZhbHZlVXBncmFkZUluZm8odGhpcy52YWx2ZUxldmVsKTtcbiAgICBjb25zdCB2aXNjb3NpdHlGYWN0b3IgPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAyLjY1IDogMS4wO1xuICAgIHRoaXMucG91ckR1cmF0aW9uID0gTWF0aC5tYXgoMC43NSwgKDEuODUgKiB2aXNjb3NpdHlGYWN0b3IpIC8gdXBncmFkZS5mbG93TXVsdGlwbGllcik7XG4gICAgdGhpcy5wb3VyUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMucGhhc2UgPSAncG91cmluZyc7XG4gICAgdGhpcy5wb3VyQXVkaW9Db29sZG93biA9IDA7XG5cbiAgICB0aGlzLnN0YXR1c01lc3NhZ2UgPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXBcbiAgICAgID8gJ1BvdXJpbmcgY29sZCB2aXNjb3VzIHN5cnVwIHRocm91Z2ggbWFuaWZvbGQuLi4nXG4gICAgICA6ICdPcGVuaW5nIG1hbmlmb2xkIFx1MjAxNCBwb3VyaW5nIGFtYmVyIG9pbCBpbnRvIHNhbXBsZSB2aWFscy4uLic7XG4gICAgdGhpcy5zdGF0dXNUb25lID0gJ25ldXRyYWwnO1xuICAgIHJlZmluZXJ5QXVkaW8ucGxheSh0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAnc3lydXAnIDogJ3BvdXInKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hQb3VyKCk6IHZvaWQge1xuICAgIGNvbnN0IGV4YWN0ID0gdGhpcy5wcm9ibGVtLmV4YWN0UXVvdGllbnQ7XG4gICAgY29uc3QgbWl4ZWRTdHIgPSBmb3JtYXRNaXhlZFRleHQoZXhhY3QpO1xuXG4gICAgaWYgKHRoaXMucG91ck91dGNvbWUgPT09ICdleGFjdCcpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAncmVzdWx0X29rJztcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICB0aGlzLmJhdGNoZXNDbGVhcmVkICs9IDE7XG4gICAgICBjb25zdCBhbGlnbkJvbnVzID0gdGhpcy5nYXVnZUFsaWduZWQgPyAyNSA6IDA7XG4gICAgICBjb25zdCBzeXJ1cEJvbnVzID0gdGhpcy5wcm9ibGVtLmlzQ29sZFN5cnVwID8gNDAgOiAwO1xuICAgICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbigxMDAsICh0aGlzLnN0cmVhayAtIDEpICogMTUpO1xuICAgICAgY29uc3QgZWFybmVkU2NvcmUgPSAxMDAgKyBhbGlnbkJvbnVzICsgc3lydXBCb251cyArIHN0cmVha0JvbnVzO1xuICAgICAgY29uc3QgZWFybmVkQ3JlZGl0cyA9IDI1ICsgKHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDE1IDogMCkgKyAodGhpcy5nYXVnZUFsaWduZWQgPyAxMCA6IDApO1xuXG4gICAgICB0aGlzLnNjb3JlICs9IGVhcm5lZFNjb3JlO1xuICAgICAgdGhpcy5jcmVkaXRzICs9IGVhcm5lZENyZWRpdHM7XG4gICAgICAvLyBDbGVhbiBwb3VyIGdlbnRseSByZWxpZXZlcyAwLjUgLT4gMSBwcmVzc3VyZSBvbiBhIDMrIHN0cmVha1xuICAgICAgaWYgKHRoaXMuc3RyZWFrICUgMyA9PT0gMCAmJiB0aGlzLnByZXNzdXJlID4gMCkge1xuICAgICAgICB0aGlzLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5wcmVzc3VyZSAtIDEpO1xuICAgICAgfVxuXG4gICAgICB0aGlzLnVwZGF0ZVJlY29yZHMoKTtcbiAgICAgIHJlZmluZXJ5QXVkaW8ucGxheSgnc3VjY2VzcycpO1xuICAgICAgdGhpcy5zcGF3blNwYXJrbGVzKHRoaXMuZ2VvbS5yYWNrWCwgdGhpcy5nZW9tLnZpYWxBcmVhWSArIHRoaXMuZ2VvbS52aWFsSCAqIDAuNCwgMTgsIDB4ZmZkMzZlKTtcblxuICAgICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gYENsZWFuIGNhbGlicmF0aW9uISAke2V4YWN0Lm51bX0vJHtleGFjdC5kZW59ICgke21peGVkU3RyfSB2aWFscykgXHUyMDIyICske2Vhcm5lZFNjb3JlfSBwdHMsICske2Vhcm5lZENyZWRpdHN9IENyYDtcbiAgICAgIHRoaXMuc3RhdHVzVG9uZSA9ICdvayc7XG4gICAgICB0aGlzLnJlc3VsdFRpbWVyID0gMS42NTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5waGFzZSA9ICdyZXN1bHRfZXJyJztcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMucHJlc3N1cmUgPSBNYXRoLm1pbih0aGlzLm1heFByZXNzdXJlLCB0aGlzLnByZXNzdXJlICsgMSk7XG4gICAgICB0aGlzLnNjcmVlblNoYWtlVGltZXIgPSAwLjM1O1xuICAgICAgcmVmaW5lcnlBdWRpby5wbGF5KCdvdmVyZmxvdycpO1xuICAgICAgcmVmaW5lcnlBdWRpby5wbGF5KCd0aWNrJywgeyByYXRlOiAxICsgdGhpcy5wcmVzc3VyZSAqIDAuMTIgfSk7XG5cbiAgICAgIGlmICh0aGlzLnBvdXJPdXRjb21lID09PSAnb3ZlcmZsb3cnKSB7XG4gICAgICAgIHRoaXMuc3Bhd25PdmVyZmxvd0Ryb3BsZXRzKCk7XG4gICAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBPVkVSRkxPVyEgJHt0aGlzLnF1b3RpZW50TnVtfS8ke3RoaXMucXVvdGllbnREZW59IGlzIHRvbyBoaWdoIChleGFjdDogJHt0aGlzLnByb2JsZW0ucmF3UHJvZHVjdC5udW19LyR7dGhpcy5wcm9ibGVtLnJhd1Byb2R1Y3QuZGVufSA9ICR7ZXhhY3QubnVtfS8ke2V4YWN0LmRlbn0pLiBQcmVzc3VyZSAke3RoaXMucHJlc3N1cmV9LyR7dGhpcy5tYXhQcmVzc3VyZX0hYDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc3Bhd25TdGVhbSh0aGlzLmdlb20uZ2F1Z2VYLCB0aGlzLmdlb20uZ2F1Z2VZLCAxMik7XG4gICAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBVTkRFUkZJTEwhICR7dGhpcy5xdW90aWVudE51bX0vJHt0aGlzLnF1b3RpZW50RGVufSBpcyB0b28gbG93IChleGFjdDogJHt0aGlzLnByb2JsZW0ucmF3UHJvZHVjdC5udW19LyR7dGhpcy5wcm9ibGVtLnJhd1Byb2R1Y3QuZGVufSA9ICR7ZXhhY3QubnVtfS8ke2V4YWN0LmRlbn0pLiBQcmVzc3VyZSAke3RoaXMucHJlc3N1cmV9LyR7dGhpcy5tYXhQcmVzc3VyZX0hYDtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhdHVzVG9uZSA9ICdlcnInO1xuICAgICAgdGhpcy5yZXN1bHRUaW1lciA9IDIuMTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUmVjb3JkcygpOiB2b2lkIHtcbiAgICBsZXQgY2hhbmdlZCA9IGZhbHNlO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5yZWNvcmRzLmhpZ2hTY29yZSkge1xuICAgICAgdGhpcy5yZWNvcmRzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgaWYgKHRoaXMuc3RyZWFrID4gdGhpcy5yZWNvcmRzLmJlc3RTdHJlYWspIHtcbiAgICAgIHRoaXMucmVjb3Jkcy5iZXN0U3RyZWFrID0gdGhpcy5zdHJlYWs7XG4gICAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICB9XG4gICAgdGhpcy5yZWNvcmRzLnRvdGFsQmF0Y2hlcyArPSAxO1xuICAgIGNoYW5nZWQgPSB0cnVlO1xuICAgIGlmIChjaGFuZ2VkKSB7XG4gICAgICB0aGlzLmxpc3RlbmVyPy5vblJlY29yZHNMb2FkZWQoeyAuLi50aGlzLnJlY29yZHMgfSk7XG4gICAgICB2b2lkIHNhdmVSZWNvcmRzKHRoaXMucmVjb3Jkcyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbigwLjEsIE1hdGgubWF4KDAsIGR0KSk7XG4gICAgdGhpcy5lbGFwc2VkICs9IGNsYW1wZWREdDtcblxuICAgIC8vIFNtb290aCBicmFzcyB2YWx2ZSByb3RhdGlvblxuICAgIGNvbnN0IGFuZ2xlRGlmZiA9IHRoaXMudGFyZ2V0VmFsdmVBbmdsZURlZyAtIHRoaXMudmFsdmVBbmdsZURlZztcbiAgICB0aGlzLnZhbHZlQW5nbGVEZWcgKz0gYW5nbGVEaWZmICogTWF0aC5taW4oMSwgY2xhbXBlZER0ICogMTApO1xuICAgIHRoaXMudmFsdmVTcHJpdGUuc2V0QW5nbGUodGhpcy52YWx2ZUFuZ2xlRGVnKTtcblxuICAgIC8vIFNtb290aCBwcmVzc3VyZSBkaWFsIGNsaW1iXG4gICAgdGhpcy5kaXNwbGF5UHJlc3N1cmUgKz0gKHRoaXMucHJlc3N1cmUgLSB0aGlzLmRpc3BsYXlQcmVzc3VyZSkgKiBNYXRoLm1pbigxLCBjbGFtcGVkRHQgKiA2KTtcblxuICAgIC8vIFBlcmlvZGljIHdhcm5pbmcgdGljayBhdWRpbyB3aGVuIHByZXNzdXJlIGlzIGhpZ2hcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnByZXNzdXJlID49IDMgJiYgdGhpcy5waGFzZSAhPT0gJ3Jlc3VsdF9lcnInKSB7XG4gICAgICB0aGlzLmdhdWdlVGlja0Nvb2xkb3duIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLmdhdWdlVGlja0Nvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5nYXVnZVRpY2tDb29sZG93biA9IE1hdGgubWF4KDAuNDUsIDEuOCAtIHRoaXMucHJlc3N1cmUgKiAwLjMpO1xuICAgICAgICByZWZpbmVyeUF1ZGlvLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC4yNSArIHRoaXMucHJlc3N1cmUgKiAwLjA4LCByYXRlOiAwLjk1ICsgdGhpcy5wcmVzc3VyZSAqIDAuMDggfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuU2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2NyZWVuU2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2NyZWVuU2hha2VUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgLy8gUG91cmluZyBwcm9ncmVzc2lvblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAncG91cmluZycpIHtcbiAgICAgIGNvbnN0IHByZXZQY3QgPSBNYXRoLmZsb29yKHRoaXMucG91clByb2dyZXNzICogMjApO1xuICAgICAgdGhpcy5wb3VyUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCB0aGlzLnBvdXJQcm9ncmVzcyArIGNsYW1wZWREdCAvIHRoaXMucG91ckR1cmF0aW9uKTtcbiAgICAgIGlmIChNYXRoLmZsb29yKHRoaXMucG91clByb2dyZXNzICogMjApICE9PSBwcmV2UGN0KSB7XG4gICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICB9XG4gICAgICB0aGlzLnBvdXJBdWRpb0Nvb2xkb3duIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnBvdXJBdWRpb0Nvb2xkb3duIDw9IDApIHtcbiAgICAgICAgdGhpcy5wb3VyQXVkaW9Db29sZG93biA9IHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDAuNTggOiAwLjQyO1xuICAgICAgICByZWZpbmVyeUF1ZGlvLnBsYXkodGhpcy5wcm9ibGVtLmlzQ29sZFN5cnVwID8gJ3N5cnVwJyA6ICdwb3VyJywge1xuICAgICAgICAgIHZvbHVtZTogMC41LFxuICAgICAgICAgIHJhdGU6IHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDAuOSA6IDEuMDUsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgICAgLy8gUmlzaW5nIGJ1YmJsZXMgaW4gdGFuayB3aGlsZSBwb3VyaW5nXG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IGNsYW1wZWREdCAqICh0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyA2IDogMTYpKSB7XG4gICAgICAgIHRoaXMuc3Bhd25UYW5rQnViYmxlKCk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5wb3VyUHJvZ3Jlc3MgPj0gMSkge1xuICAgICAgICB0aGlzLmZpbmlzaFBvdXIoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICdyZXN1bHRfb2snKSB7XG4gICAgICB0aGlzLnJlc3VsdFRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnJlc3VsdFRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5sb2FkQmF0Y2godGhpcy5iYXRjaE51bWJlciArIDEsIHRydWUpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3Jlc3VsdF9lcnInKSB7XG4gICAgICB0aGlzLnJlc3VsdFRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnJlc3VsdFRpbWVyIDw9IDApIHtcbiAgICAgICAgaWYgKHRoaXMucHJlc3N1cmUgPj0gdGhpcy5tYXhQcmVzc3VyZSkge1xuICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgICAgICB0aGlzLnN0YXR1c01lc3NhZ2UgPSAnRW1lcmdlbmN5IFRhbmsgUmVzZXQgdHJpZ2dlcmVkIGF0IG1heCBwcmVzc3VyZS4nO1xuICAgICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgLy8gTGV0IHBsYXllciByZXRyeSB0aGUgc2FtZSBiYXRjaCB3aXRoIGdhdWdlIHN0aWxsIGFsaWduZWRcbiAgICAgICAgICB0aGlzLnBoYXNlID0gJ2ludmVydF92YWx2ZSc7XG4gICAgICAgICAgdGhpcy5wb3VyUHJvZ3Jlc3MgPSAwO1xuICAgICAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBSZWNhbGlicmF0ZSBxdW90aWVudCBmb3IgJHt0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtfS8ke3RoaXMucHJvYmxlbS5kaXZpZGVuZC5kZW59IFx1MDBENyAke3RoaXMucHJvYmxlbS5kaXZpc29yLmRlbn0vJHt0aGlzLnByb2JsZW0uZGl2aXNvci5udW19IGFuZCB0cnkgcG91cmluZyBhZ2Fpbi5gO1xuICAgICAgICAgIHRoaXMuc3RhdHVzVG9uZSA9ICduZXV0cmFsJztcbiAgICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEdlbnRsZSBhbWJpZW50IGJ1YmJsZXMgaW4gdGFua1xuICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBjbGFtcGVkRHQgKiAodGhpcy5wcm9ibGVtLmlzQ29sZFN5cnVwID8gMS41IDogNC41KSkge1xuICAgICAgICB0aGlzLnNwYXduVGFua0J1YmJsZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBjbGFtcGVkRHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICB0aGlzLnBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmtpbmQgPT09ICdkcm9wbGV0Jykge1xuICAgICAgICBwLnZ5ICs9IDQyMCAqIGNsYW1wZWREdDtcbiAgICAgIH0gZWxzZSBpZiAocC5raW5kID09PSAnc3RlYW0nKSB7XG4gICAgICAgIHAucmFkaXVzICs9IDE2ICogY2xhbXBlZER0O1xuICAgICAgfVxuICAgICAgcC5hbHBoYSA9IDEgLSBwLmxpZmUgLyBwLm1heExpZmU7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3QmVuY2goKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0VmlzaWJsZVZpYWxDb3VudCgpOiBudW1iZXIge1xuICAgIGNvbnN0IGV4YWN0VmFsID0gZnJhY3Rpb25WYWx1ZSh0aGlzLnByb2JsZW0uZXhhY3RRdW90aWVudCk7XG4gICAgcmV0dXJuIE1hdGgubWF4KDMsIE1hdGgubWluKDUsIE1hdGguY2VpbChleGFjdFZhbCkgKyAxKSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduVGFua0J1YmJsZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZ2VvbSkgcmV0dXJuO1xuICAgIGNvbnN0IHsgdGFua1gsIHRhbmtZLCB0YW5rVywgdGFua0ggfSA9IHRoaXMuZ2VvbTtcbiAgICBjb25zdCBsZXZlbCA9IHRoaXMuZ2V0Q3VycmVudFRhbmtGaWxsUmF0aW8oKTtcbiAgICBpZiAobGV2ZWwgPD0gMC4wNSkgcmV0dXJuO1xuICAgIGNvbnN0IGZsdWlkVG9wID0gdGFua1kgKyB0YW5rSCAqICgxIC0gbGV2ZWwpO1xuICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgeDogdGFua1ggLSB0YW5rVyAqIDAuMzYgKyBNYXRoLnJhbmRvbSgpICogdGFua1cgKiAwLjcyLFxuICAgICAgeTogdGFua1kgKyB0YW5rSCAtIDgsXG4gICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOCxcbiAgICAgIHZ5OiAtKHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDE4IDogNDIpIC0gTWF0aC5yYW5kb20oKSAqIDIwLFxuICAgICAgcmFkaXVzOiAyICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICBhbHBoYTogMC43NSxcbiAgICAgIGxpZmU6IDAsXG4gICAgICBtYXhMaWZlOiBNYXRoLm1heCgwLjUsICh0YW5rWSArIHRhbmtIIC0gZmx1aWRUb3ApIC8gKHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDIyIDogNTIpKSxcbiAgICAgIGNvbG9yOiB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAweGJlZjBmZiA6IDB4ZmZlNDljLFxuICAgICAga2luZDogJ2J1YmJsZScsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3RlYW0oeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSAyNSArIE1hdGgucmFuZG9tKCkgKiA1NTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYSkgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhKSAqIHNwZCAtIDI1LFxuICAgICAgICByYWRpdXM6IDYgKyBNYXRoLnJhbmRvbSgpICogNixcbiAgICAgICAgYWxwaGE6IDAuNixcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC41ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICAgIGNvbG9yOiAweGQ5ZThmNSxcbiAgICAgICAga2luZDogJ3N0ZWFtJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya2xlcyh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlciwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDQ1ICsgTWF0aC5yYW5kb20oKSAqIDkwO1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHgsXG4gICAgICAgIHksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGEpICogc3BkIC0gMzAsXG4gICAgICAgIHJhZGl1czogMi41ICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgICAgYWxwaGE6IDEsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zNSxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGtpbmQ6ICdzcGFya2xlJyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25PdmVyZmxvd0Ryb3BsZXRzKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5nZW9tKSByZXR1cm47XG4gICAgY29uc3QgeyByYWNrWCwgdmlhbEFyZWFZIH0gPSB0aGlzLmdlb207XG4gICAgY29uc3QgY29sb3IgPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAweDhhZDlmZiA6IDB4ZjVhNjIzO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHJhY2tYICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogOTAsXG4gICAgICAgIHk6IHZpYWxBcmVhWSArIDYsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNjAsXG4gICAgICAgIHZ5OiAtNzAgLSBNYXRoLnJhbmRvbSgpICogMTEwLFxuICAgICAgICByYWRpdXM6IDMgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgICBhbHBoYTogMSxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC43ICsgTWF0aC5yYW5kb20oKSAqIDAuNCxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIGtpbmQ6ICdkcm9wbGV0JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3VycmVudFRhbmtGaWxsUmF0aW8oKTogbnVtYmVyIHtcbiAgICBjb25zdCBzdGFydEZpbGwgPSBmcmFjdGlvblZhbHVlKHRoaXMucHJvYmxlbS5kaXZpZGVuZCk7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwb3VyaW5nJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X29rJyB8fCB0aGlzLnBoYXNlID09PSAncmVzdWx0X2VycicpIHtcbiAgICAgIGNvbnN0IGRyYWluZWRGcmFjdGlvbiA9XG4gICAgICAgIHRoaXMucG91ck91dGNvbWUgPT09ICd1bmRlcmZpbGwnXG4gICAgICAgICAgPyBNYXRoLm1pbigxLCB0aGlzLnBvdXJUYXJnZXRWaWFscyAvIE1hdGgubWF4KDAuMDEsIGZyYWN0aW9uVmFsdWUodGhpcy5wcm9ibGVtLmV4YWN0UXVvdGllbnQpKSlcbiAgICAgICAgICA6IDE7XG4gICAgICBjb25zdCBwID0gdGhpcy5waGFzZSA9PT0gJ3BvdXJpbmcnID8gdGhpcy5wb3VyUHJvZ3Jlc3MgOiAxO1xuICAgICAgcmV0dXJuIE1hdGgubWF4KDAsIHN0YXJ0RmlsbCAqICgxIC0gcCAqIGRyYWluZWRGcmFjdGlvbikpO1xuICAgIH1cbiAgICByZXR1cm4gc3RhcnRGaWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3QmVuY2goKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmdlb20pIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy5ncmFwaGljcztcbiAgICBjb25zdCBvZyA9IHRoaXMub3ZlcmxheUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBvZy5jbGVhcigpO1xuXG4gICAgY29uc3Qgc2hha2VYID0gdGhpcy5zY3JlZW5TaGFrZVRpbWVyID4gMCA/IE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDcwKSAqIDUgKiAodGhpcy5zY3JlZW5TaGFrZVRpbWVyIC8gMC4zNSkgOiAwO1xuICAgIGNvbnN0IHNoYWtlWSA9IHRoaXMuc2NyZWVuU2hha2VUaW1lciA+IDAgPyBNYXRoLmNvcyh0aGlzLmVsYXBzZWQgKiA1NSkgKiAzICogKHRoaXMuc2NyZWVuU2hha2VUaW1lciAvIDAuMzUpIDogMDtcblxuICAgIGNvbnN0IHtcbiAgICAgIHRhbmtYLFxuICAgICAgdGFua1ksXG4gICAgICB0YW5rVyxcbiAgICAgIHRhbmtILFxuICAgICAgdmFsdmVYLFxuICAgICAgdmFsdmVZLFxuICAgICAgZ2F1Z2VYLFxuICAgICAgZ2F1Z2VZLFxuICAgICAgZ2F1Z2VTaXplLFxuICAgICAgcmFja1gsXG4gICAgICByYWNrVyxcbiAgICAgIHZpYWxBcmVhWSxcbiAgICAgIHZpYWxILFxuICAgICAgY29tcGFjdCxcbiAgICB9ID0gdGhpcy5nZW9tO1xuXG4gICAgY29uc3QgdHggPSB0YW5rWCArIHNoYWtlWDtcbiAgICBjb25zdCB0eSA9IHRhbmtZICsgc2hha2VZO1xuXG4gICAgLy8gMS4gQ29ubmVjdGluZyBCcmFzcyBQaXBlcyAoVGFuayAtPiBWYWx2ZSAtPiBTYW1wbGUgUmFjayBPdmVyaGVhZCBNYW5pZm9sZClcbiAgICBjb25zdCBwaXBlWSA9IHZhbHZlWTtcbiAgICBjb25zdCBwaXBlUiA9IGNvbXBhY3QgPyA5IDogMTM7XG4gICAgY29uc3QgdGFua091dFggPSB0eCArIHRhbmtXICogMC41O1xuICAgIGNvbnN0IHJhY2tJblggPSByYWNrWCAtIHJhY2tXICogMC4zNjtcblxuICAgIC8vIFBpcGUgc2hhZG93XG4gICAgZy5saW5lU3R5bGUocGlwZVIgKiAyICsgNCwgMHgwOTBkMTIsIDAuODUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8odGFua091dFgsIHBpcGVZKTtcbiAgICBnLmxpbmVUbyh2YWx2ZVgsIHBpcGVZKTtcbiAgICBnLmxpbmVUbyhyYWNrSW5YLCBwaXBlWSk7XG4gICAgZy5saW5lVG8ocmFja0luWCwgdmlhbEFyZWFZIC0gMTQpO1xuICAgIGcubGluZVRvKHJhY2tYICsgcmFja1cgKiAwLjM2LCB2aWFsQXJlYVkgLSAxNCk7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBCcmFzcyBwaXBlIGJvZHlcbiAgICBnLmxpbmVTdHlsZShwaXBlUiAqIDIgLSAyLCAweDliNzAzMCwgMSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBnLm1vdmVUbyh0YW5rT3V0WCwgcGlwZVkpO1xuICAgIGcubGluZVRvKHJhY2tJblgsIHBpcGVZKTtcbiAgICBnLmxpbmVUbyhyYWNrSW5YLCB2aWFsQXJlYVkgLSAxNCk7XG4gICAgZy5saW5lVG8ocmFja1ggKyByYWNrVyAqIDAuMzYsIHZpYWxBcmVhWSAtIDE0KTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFNwZWN1bGFyIGJyYXNzIGhpZ2hsaWdodCBhbG9uZyBwaXBlXG4gICAgZy5saW5lU3R5bGUoMywgMHhmMmNmODUsIDAuNjUpO1xuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8odGFua091dFgsIHBpcGVZIC0gcGlwZVIgKiAwLjQ1KTtcbiAgICBnLmxpbmVUbyhyYWNrSW5YIC0gMiwgcGlwZVkgLSBwaXBlUiAqIDAuNDUpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gVmVydGljYWwgcmlzZXIgcGlwZSBmcm9tIHZhbHZlIHVwIHRvIHByZXNzdXJlIGdhdWdlXG4gICAgZy5saW5lU3R5bGUoY29tcGFjdCA/IDEwIDogMTQsIDB4N2Q1ODIyLCAxKTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHZhbHZlWCwgdmFsdmVZKTtcbiAgICBnLmxpbmVUbyhnYXVnZVgsIGdhdWdlWSArIGdhdWdlU2l6ZSAqIDAuNDIpO1xuICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIGcubGluZVN0eWxlKDMsIDB4ZTdjMDczLCAwLjU1KTtcbiAgICBnLmJlZ2luUGF0aCgpO1xuICAgIGcubW92ZVRvKHZhbHZlWCAtIDIsIHZhbHZlWSk7XG4gICAgZy5saW5lVG8oZ2F1Z2VYIC0gMiwgZ2F1Z2VZICsgZ2F1Z2VTaXplICogMC40Mik7XG4gICAgZy5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBGbG93aW5nIGFtYmVyIHNpZ2h0LWdsYXNzIHdpbmRvdyBpbnNpZGUgaG9yaXpvbnRhbCBwaXBlXG4gICAgY29uc3Qgc2lnaHRYMSA9IHRhbmtPdXRYICsgMTQ7XG4gICAgY29uc3Qgc2lnaHRYMiA9IHZhbHZlWCAtIHRoaXMuZ2VvbS52YWx2ZVNpemUgKiAwLjU1O1xuICAgIGlmIChzaWdodFgyID4gc2lnaHRYMSArIDE2KSB7XG4gICAgICBnLmZpbGxTdHlsZSgweDBjMTQxZCwgMC45Mik7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChzaWdodFgxLCBwaXBlWSAtIHBpcGVSICogMC42Miwgc2lnaHRYMiAtIHNpZ2h0WDEsIHBpcGVSICogMS4yNCwgNSk7XG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ3BvdXJpbmcnIHx8IHRoaXMudmFsdmVJbnZlcnRlZCkge1xuICAgICAgICBjb25zdCBmbG93Q29sb3IgPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAweDdmZDRmZiA6IDB4ZjVhNjIzO1xuICAgICAgICBnLmZpbGxTdHlsZShmbG93Q29sb3IsIHRoaXMucGhhc2UgPT09ICdwb3VyaW5nJyA/IDAuOTUgOiAwLjQ1KTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3Qoc2lnaHRYMSArIDIsIHBpcGVZIC0gcGlwZVIgKiAwLjQyLCBzaWdodFgyIC0gc2lnaHRYMSAtIDQsIHBpcGVSICogMC44NCwgMyk7XG4gICAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncG91cmluZycpIHtcbiAgICAgICAgICBjb25zdCBzcGVlZCA9IHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDQ1IDogMTMwO1xuICAgICAgICAgIGNvbnN0IHB1bHNlWCA9IHNpZ2h0WDEgKyAoKHRoaXMuZWxhcHNlZCAqIHNwZWVkKSAlIE1hdGgubWF4KDEwLCBzaWdodFgyIC0gc2lnaHRYMSAtIDEyKSk7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHhmZmYxYzEsIDAuNzUpO1xuICAgICAgICAgIGcuZmlsbENpcmNsZShwdWxzZVggKyA2LCBwaXBlWSwgcGlwZVIgKiAwLjI4KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgZy5saW5lU3R5bGUoMS41LCAweDk5ZDlmMiwgMC41NSk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHNpZ2h0WDEsIHBpcGVZIC0gcGlwZVIgKiAwLjYyLCBzaWdodFgyIC0gc2lnaHRYMSwgcGlwZVIgKiAxLjI0LCA1KTtcbiAgICB9XG5cbiAgICAvLyAyLiBDYWxpYnJhdGVkIDEtTGl0ZXIgR2xhc3MgU3RvcmFnZSBUYW5rIChMZWZ0KVxuICAgIGNvbnN0IHRhbmtMZWZ0ID0gdHggLSB0YW5rVyAqIDAuNTtcbiAgICBjb25zdCBmbHVpZFJhdGlvID0gdGhpcy5nZXRDdXJyZW50VGFua0ZpbGxSYXRpbygpO1xuICAgIGNvbnN0IGZsdWlkSCA9IHRhbmtIICogZmx1aWRSYXRpbztcbiAgICBjb25zdCBmbHVpZFRvcCA9IHR5ICsgdGFua0ggLSBmbHVpZEg7XG5cbiAgICAvLyBHbGFzcyBiYWNraW5nXG4gICAgZy5maWxsU3R5bGUoMHgwYjEyMWEsIDAuNzgpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHRhbmtMZWZ0LCB0eSwgdGFua1csIHRhbmtILCAxMCk7XG5cbiAgICAvLyBBbWJlciAvIENvbGQgU3lydXAgRmx1aWQgQm9keVxuICAgIGlmIChmbHVpZEggPiAyKSB7XG4gICAgICBjb25zdCBmbHVpZE1haW4gPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAweGM3OTIzOCA6IDB4ZTU5MDE4O1xuICAgICAgY29uc3QgZmx1aWRHbG93ID0gdGhpcy5wcm9ibGVtLmlzQ29sZFN5cnVwID8gMHg3Y2Q4ZmYgOiAweGZmY2Y1YztcbiAgICAgIGcuZmlsbFN0eWxlKGZsdWlkTWFpbiwgMC44OCk7XG4gICAgICBnLmZpbGxSZWN0KHRhbmtMZWZ0ICsgNSwgZmx1aWRUb3AsIHRhbmtXIC0gMTAsIGZsdWlkSCAtIDQpO1xuXG4gICAgICAvLyBTdWJ0bGUgaW5uZXIgZ2xvdyBncmFkaWVudCBzdHJpcFxuICAgICAgZy5maWxsU3R5bGUoZmx1aWRHbG93LCAwLjM0KTtcbiAgICAgIGcuZmlsbFJlY3QodGFua0xlZnQgKyAxMCwgZmx1aWRUb3AsIHRhbmtXICogMC4yNCwgZmx1aWRIIC0gNCk7XG5cbiAgICAgIC8vIEFuaW1hdGVkIHdhdnkgbWVuaXNjdXNcbiAgICAgIGNvbnN0IHdhdmVBbXAgPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAxLjUgOiAzLjI7XG4gICAgICBjb25zdCB3YXZlRnJlcSA9IHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDIuMiA6IDUuMjtcbiAgICAgIGcubGluZVN0eWxlKDMsIGZsdWlkR2xvdywgMC45NSk7XG4gICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gMTQ7IGkrKykge1xuICAgICAgICBjb25zdCBweCA9IHRhbmtMZWZ0ICsgNiArICgodGFua1cgLSAxMikgKiBpKSAvIDE0O1xuICAgICAgICBjb25zdCBweSA9IGZsdWlkVG9wICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogd2F2ZUZyZXEgKyBpICogMC42NSkgKiB3YXZlQW1wO1xuICAgICAgICBpZiAoaSA9PT0gMCkgZy5tb3ZlVG8ocHgsIHB5KTtcbiAgICAgICAgZWxzZSBnLmxpbmVUbyhweCwgcHkpO1xuICAgICAgfVxuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gVmlzdWFsIHZpYWwtZ3JvdXAgYnJhY2tldHMgaW5zaWRlIHRhbmsgd2hlbiBDb21tb24gRGVub21pbmF0b3IgaXMgYWxpZ25lZCFcbiAgICBpZiAodGhpcy5nYXVnZUFsaWduZWQpIHtcbiAgICAgIGNvbnN0IHRhbmtUaWNrcyA9ICh0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtICogdGhpcy5jb21tb25EZW4pIC8gdGhpcy5wcm9ibGVtLmRpdmlkZW5kLmRlbjtcbiAgICAgIGNvbnN0IHZpYWxUaWNrcyA9ICh0aGlzLnByb2JsZW0uZGl2aXNvci5udW0gKiB0aGlzLmNvbW1vbkRlbikgLyB0aGlzLnByb2JsZW0uZGl2aXNvci5kZW47XG4gICAgICBjb25zdCBmdWxsVmlhbHMgPSBNYXRoLmZsb29yKHRhbmtUaWNrcyAvIHZpYWxUaWNrcyk7XG4gICAgICBjb25zdCByZW1UaWNrcyA9IHRhbmtUaWNrcyAlIHZpYWxUaWNrcztcbiAgICAgIGNvbnN0IHNsaWNlSCA9IHRhbmtIIC8gdGhpcy5jb21tb25EZW47XG5cbiAgICAgIGZvciAobGV0IHYgPSAwOyB2IDwgZnVsbFZpYWxzOyB2KyspIHtcbiAgICAgICAgY29uc3Qgc2VnQm90dG9tID0gdHkgKyB0YW5rSCAtIHYgKiB2aWFsVGlja3MgKiBzbGljZUg7XG4gICAgICAgIGNvbnN0IHNlZ0ggPSB2aWFsVGlja3MgKiBzbGljZUg7XG4gICAgICAgIGNvbnN0IHNlZ1RvcCA9IHNlZ0JvdHRvbSAtIHNlZ0g7XG4gICAgICAgIG9nLmxpbmVTdHlsZSgyLCAweDQ0ZTM5YSwgMC45KTtcbiAgICAgICAgb2cuc3Ryb2tlUmVjdCh0YW5rTGVmdCArIDcsIHNlZ1RvcCArIDEsIHRhbmtXIC0gMTQsIHNlZ0ggLSAyKTtcbiAgICAgIH1cbiAgICAgIGlmIChyZW1UaWNrcyA+IDApIHtcbiAgICAgICAgY29uc3Qgc2VnQm90dG9tID0gdHkgKyB0YW5rSCAtIGZ1bGxWaWFscyAqIHZpYWxUaWNrcyAqIHNsaWNlSDtcbiAgICAgICAgY29uc3Qgc2VnSCA9IHJlbVRpY2tzICogc2xpY2VIO1xuICAgICAgICBjb25zdCBzZWdUb3AgPSBzZWdCb3R0b20gLSBzZWdIO1xuICAgICAgICBvZy5saW5lU3R5bGUoMiwgMHg1NmUzZmYsIDAuOTUpO1xuICAgICAgICBvZy5zdHJva2VSZWN0KHRhbmtMZWZ0ICsgNywgc2VnVG9wICsgMSwgdGFua1cgLSAxNCwgc2VnSCAtIDIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIExlZnQtc2lkZSBEaXZpZGVuZCBGcmFjdGlvbiBUaWNrcyAob3JpZ2luYWwgdGFuayBjYWxpYnJhdGlvbilcbiAgICBjb25zdCBkaXZEZW4gPSB0aGlzLnByb2JsZW0uZGl2aWRlbmQuZGVuO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGRpdkRlbjsgaSsrKSB7XG4gICAgICBjb25zdCBweSA9IHR5ICsgdGFua0ggLSAodGFua0ggKiBpKSAvIGRpdkRlbjtcbiAgICAgIGNvbnN0IGlzTGV2ZWwgPSBpID09PSB0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtO1xuICAgICAgb2cubGluZVN0eWxlKGlzTGV2ZWwgPyAyLjUgOiAxLjIsIGlzTGV2ZWwgPyAweGZmZDM2ZSA6IDB4OGNhMmJhLCBpc0xldmVsID8gMSA6IDAuNjUpO1xuICAgICAgb2cuYmVnaW5QYXRoKCk7XG4gICAgICBvZy5tb3ZlVG8odGFua0xlZnQgLSA2LCBweSk7XG4gICAgICBvZy5saW5lVG8odGFua0xlZnQgKyAoaXNMZXZlbCA/IDE4IDogMTApLCBweSk7XG4gICAgICBvZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gUG9wdWxhdGUgY2xlYW4gdGFuayBsYWJlbHMgKDAsIDEvMiwgZGl2aWRlbmQsIDEgTClcbiAgICBjb25zdCBrZXlJbmRpY2VzID0gWzAsIHRoaXMucHJvYmxlbS5kaXZpZGVuZC5udW0sIGRpdkRlbl07XG4gICAgdGhpcy50YW5rVGlja0xhYmVscy5mb3JFYWNoKChsYmwsIGlkeCkgPT4ge1xuICAgICAgaWYgKGlkeCA8IGtleUluZGljZXMubGVuZ3RoKSB7XG4gICAgICAgIGNvbnN0IGsgPSBrZXlJbmRpY2VzW2lkeF07XG4gICAgICAgIGNvbnN0IHB5ID0gdHkgKyB0YW5rSCAtICh0YW5rSCAqIGspIC8gZGl2RGVuO1xuICAgICAgICBsYmxcbiAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAgIC5zZXRQb3NpdGlvbih0YW5rTGVmdCAtIDEwLCBweSlcbiAgICAgICAgICAuc2V0VGV4dChrID09PSAwID8gJzAnIDogayA9PT0gZGl2RGVuID8gJzEgTCcgOiBgJHtrfS8ke2RpdkRlbn1gKVxuICAgICAgICAgIC5zZXRDb2xvcihrID09PSB0aGlzLnByb2JsZW0uZGl2aWRlbmQubnVtID8gJyNmZmQzNmUnIDogJyM5ZWIwYzQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGxibC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFJpZ2h0LXNpZGUgTGFzZXItRXRjaGVkIENvbW1vbiBEZW5vbWluYXRvciBUaWNrc1xuICAgIGNvbnN0IGxhc2VyQ29sb3IgPSB0aGlzLmdhdWdlQWxpZ25lZCA/IDB4NDRlMzlhIDogMHg1NmUzZmY7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gdGhpcy5jb21tb25EZW47IGkrKykge1xuICAgICAgY29uc3QgcHkgPSB0eSArIHRhbmtIIC0gKHRhbmtIICogaSkgLyB0aGlzLmNvbW1vbkRlbjtcbiAgICAgIGNvbnN0IG1ham9yID0gaSAlIDUgPT09IDAgfHwgaSA9PT0gMCB8fCBpID09PSB0aGlzLmNvbW1vbkRlbjtcbiAgICAgIG9nLmxpbmVTdHlsZShtYWpvciA/IDIgOiAxLCBsYXNlckNvbG9yLCB0aGlzLmdhdWdlQWxpZ25lZCA/IDAuOTIgOiAwLjYyKTtcbiAgICAgIG9nLmJlZ2luUGF0aCgpO1xuICAgICAgb2cubW92ZVRvKHRhbmtMZWZ0ICsgdGFua1cgLSAobWFqb3IgPyAxNiA6IDkpLCBweSk7XG4gICAgICBvZy5saW5lVG8odGFua0xlZnQgKyB0YW5rVyArIDUsIHB5KTtcbiAgICAgIG9nLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBHbGFzcyB3YWxsIG91dGxpbmUgKyBzcGVjdWxhciBzaGVlblxuICAgIG9nLmxpbmVTdHlsZSgzLCB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyAweDhlZTBmZiA6IDB4YWFkMmU2LCAwLjcyKTtcbiAgICBvZy5zdHJva2VSb3VuZGVkUmVjdCh0YW5rTGVmdCwgdHksIHRhbmtXLCB0YW5rSCwgMTApO1xuICAgIG9nLmZpbGxTdHlsZSgweGZmZmZmZiwgMC4xMik7XG4gICAgb2cuZmlsbFJvdW5kZWRSZWN0KHRhbmtMZWZ0ICsgOCwgdHkgKyA4LCAxMCwgdGFua0ggLSAxNiwgNCk7XG5cbiAgICAvLyBCcmFzcyB0b3AgJiBib3R0b20gY29sbGFycyBvbiBzdG9yYWdlIHRhbmtcbiAgICBjb25zdCBjYXBIID0gY29tcGFjdCA/IDE0IDogMTg7XG4gICAgb2cuZmlsbFN0eWxlKDB4Yjk4OTNkLCAxKTtcbiAgICBvZy5maWxsUm91bmRlZFJlY3QodGFua0xlZnQgLSA4LCB0eSAtIGNhcEggKiAwLjY1LCB0YW5rVyArIDE2LCBjYXBILCA1KTtcbiAgICBvZy5maWxsUm91bmRlZFJlY3QodGFua0xlZnQgLSA4LCB0eSArIHRhbmtIIC0gY2FwSCAqIDAuMzUsIHRhbmtXICsgMTYsIGNhcEgsIDUpO1xuICAgIG9nLmxpbmVTdHlsZSgyLCAweGYyY2Y4NSwgMC44NSk7XG4gICAgb2cuc3Ryb2tlUm91bmRlZFJlY3QodGFua0xlZnQgLSA4LCB0eSAtIGNhcEggKiAwLjY1LCB0YW5rVyArIDE2LCBjYXBILCA1KTtcbiAgICBvZy5zdHJva2VSb3VuZGVkUmVjdCh0YW5rTGVmdCAtIDgsIHR5ICsgdGFua0ggLSBjYXBIICogMC4zNSwgdGFua1cgKyAxNiwgY2FwSCwgNSk7XG5cbiAgICAvLyAzLiBCcmFzcyBXYXJuaW5nIFByZXNzdXJlIEdhdWdlIE5lZWRsZSAoVHdpdGNoaW5nICYgVGhyb2JiaW5nISlcbiAgICBjb25zdCBwcmVzc3VyZVJhdGlvID0gdGhpcy5kaXNwbGF5UHJlc3N1cmUgLyB0aGlzLm1heFByZXNzdXJlO1xuICAgIC8vIERhbmdlciB0aHJvYiAmIHR3aXRjaCBpbnRlbnNpZmllcyBzaGFycGx5IHdpdGggcHJlc3N1cmVcbiAgICBjb25zdCB0d2l0Y2hBbXAgPSB0aGlzLnByZXNzdXJlID09PSAwID8gMC40IDogMS41ICsgdGhpcy5wcmVzc3VyZSAqIHRoaXMucHJlc3N1cmUgKiAxLjQ1O1xuICAgIGNvbnN0IHR3aXRjaEZyZXEgPSA2ICsgdGhpcy5wcmVzc3VyZSAqIDcuNTtcbiAgICBjb25zdCB0d2l0Y2hEZWcgPVxuICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogdHdpdGNoRnJlcSkgKiB0d2l0Y2hBbXAgK1xuICAgICAgTWF0aC5zaW4odGhpcy5lbGFwc2VkICogdHdpdGNoRnJlcSAqIDIuMykgKiAodHdpdGNoQW1wICogMC40NSk7XG4gICAgY29uc3QgbmVlZGxlQW5nbGVEZWcgPSAtMTMyICsgcHJlc3N1cmVSYXRpbyAqIDI2NCArIHR3aXRjaERlZztcbiAgICBjb25zdCBuZWVkbGVSYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZChuZWVkbGVBbmdsZURlZyAtIDkwKTtcbiAgICBjb25zdCBuZWVkbGVMZW4gPSBnYXVnZVNpemUgKiAwLjM0O1xuXG4gICAgLy8gUHVsc2luZyBkYW5nZXIgaGFsbyBiZWhpbmQgZ2F1Z2Ugd2hlbiBwcmVzc3VyZSA+PSAyXG4gICAgaWYgKHRoaXMucHJlc3N1cmUgPj0gMikge1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAoNCArIHRoaXMucHJlc3N1cmUgKiAzKSk7XG4gICAgICBjb25zdCBoYWxvQWxwaGEgPSAoMC4xNCArICh0aGlzLnByZXNzdXJlIC8gdGhpcy5tYXhQcmVzc3VyZSkgKiAwLjM1KSAqICgwLjYgKyAwLjQgKiBwdWxzZSk7XG4gICAgICBnLmZpbGxTdHlsZSgweGZmM2IzMCwgaGFsb0FscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShnYXVnZVgsIGdhdWdlWSwgZ2F1Z2VTaXplICogKDAuNTYgKyBwdWxzZSAqIDAuMDYpKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IG5lZWRsZSBvbiBvdmVybGF5R3JhcGhpY3Mgc28gaXQgc2l0cyBvbiB0b3Agb2YgcHJlc3N1cmVfZ2F1Z2UucG5nXG4gICAgY29uc3QgZ3ggPSBnYXVnZVggKyBzaGFrZVggKiAwLjU7XG4gICAgY29uc3QgZ3kgPSBnYXVnZVkgKyBzaGFrZVkgKiAwLjU7XG4gICAgb2cubGluZVN0eWxlKGNvbXBhY3QgPyAzIDogNCwgdGhpcy5wcmVzc3VyZSA+PSAzID8gMHhmZjRkNGYgOiAweGY1Yjk0MiwgMSk7XG4gICAgb2cuYmVnaW5QYXRoKCk7XG4gICAgb2cubW92ZVRvKGd4IC0gTWF0aC5jb3MobmVlZGxlUmFkKSAqIDgsIGd5IC0gTWF0aC5zaW4obmVlZGxlUmFkKSAqIDgpO1xuICAgIG9nLmxpbmVUbyhneCArIE1hdGguY29zKG5lZWRsZVJhZCkgKiBuZWVkbGVMZW4sIGd5ICsgTWF0aC5zaW4obmVlZGxlUmFkKSAqIG5lZWRsZUxlbik7XG4gICAgb2cuc3Ryb2tlUGF0aCgpO1xuICAgIG9nLmZpbGxTdHlsZSgweGU3YzA3MywgMSk7XG4gICAgb2cuZmlsbENpcmNsZShneCwgZ3ksIGNvbXBhY3QgPyA1IDogNyk7XG5cbiAgICB0aGlzLmxhYmVsR2F1Z2VDYXB0aW9uXG4gICAgICAuc2V0VGV4dChgUFJFU1NVUkUgJHt0aGlzLnByZXNzdXJlfS8ke3RoaXMubWF4UHJlc3N1cmV9YClcbiAgICAgIC5zZXRDb2xvcih0aGlzLnByZXNzdXJlID49IDMgPyAnI2ZmNmI2YicgOiAnI2VlZjNmOCcpO1xuXG4gICAgLy8gNC4gU2FtcGxlIFZpYWwgUmFjayAmIFZvbHVtZXRyaWMgVmlhbHMgKFJpZ2h0KVxuICAgIGNvbnN0IHZpYWxDb3VudCA9IHRoaXMuZ2V0VmlzaWJsZVZpYWxDb3VudCgpO1xuICAgIGNvbnN0IHVzYWJsZVcgPSByYWNrVyAqIDAuNzQ7XG4gICAgY29uc3Qgc3BhY2luZyA9IHVzYWJsZVcgLyB2aWFsQ291bnQ7XG4gICAgY29uc3QgdmlhbFcgPSBNYXRoLm1pbihzcGFjaW5nICogMC42NiwgY29tcGFjdCA/IDM0IDogNTApO1xuICAgIGNvbnN0IHN0YXJ0WCA9IHJhY2tYICsgcmFja1cgKiAwLjA1NSAtIHVzYWJsZVcgKiAwLjUgKyBzcGFjaW5nICogMC41O1xuXG4gICAgLy8gVG90YWwgcG91cmVkIHZpYWxzIHNvIGZhclxuICAgIGxldCBwb3VyZWRWaWFsc05vdyA9IDA7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwb3VyaW5nJykge1xuICAgICAgcG91cmVkVmlhbHNOb3cgPSB0aGlzLnBvdXJUYXJnZXRWaWFscyAqIHRoaXMucG91clByb2dyZXNzO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3Jlc3VsdF9vaycgfHwgdGhpcy5waGFzZSA9PT0gJ3Jlc3VsdF9lcnInKSB7XG4gICAgICBwb3VyZWRWaWFsc05vdyA9IHRoaXMucG91clRhcmdldFZpYWxzO1xuICAgIH1cblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNTsgaSsrKSB7XG4gICAgICBjb25zdCBsYmwgPSB0aGlzLnZpYWxMYWJlbHNbaV07XG4gICAgICBpZiAoaSA+PSB2aWFsQ291bnQpIHtcbiAgICAgICAgbGJsLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHZ4ID0gc3RhcnRYICsgaSAqIHNwYWNpbmcgKyBzaGFrZVggKiAwLjQ7XG4gICAgICBjb25zdCB2eSA9IHZpYWxBcmVhWSArIHNoYWtlWSAqIDAuNDtcbiAgICAgIGNvbnN0IHZMZWZ0ID0gdnggLSB2aWFsVyAqIDAuNTtcblxuICAgICAgLy8gT3ZlcmhlYWQgYnJhc3Mgbm96emxlIHNwb3V0IGZvciBlYWNoIHZpYWxcbiAgICAgIGcuZmlsbFN0eWxlKDB4Yjk4OTNkLCAxKTtcbiAgICAgIGcuZmlsbFJlY3QodnggLSA0LCB2eSAtIDE1LCA4LCAxMik7XG5cbiAgICAgIC8vIFZpYWwgZ2xhc3MgYm9keVxuICAgICAgZy5maWxsU3R5bGUoMHgwYjEyMWEsIDAuNzIpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QodkxlZnQsIHZ5LCB2aWFsVywgdmlhbEgsIDcpO1xuXG4gICAgICAvLyBGaWxsIGFtb3VudCBmb3IgdGhpcyB2aWFsICgwLi4xLCBvciA+MSBvbiBvdmVyZmxvdylcbiAgICAgIGNvbnN0IHZpYWxGaWxsUmF3ID0gTWF0aC5tYXgoMCwgcG91cmVkVmlhbHNOb3cgLSBpKTtcbiAgICAgIGNvbnN0IHZpYWxGaWxsID0gTWF0aC5taW4oMSwgdmlhbEZpbGxSYXcpO1xuICAgICAgY29uc3QgaXNPdmVyZmxvd2luZ1RoaXNWaWFsID1cbiAgICAgICAgdGhpcy5wb3VyT3V0Y29tZSA9PT0gJ292ZXJmbG93JyAmJlxuICAgICAgICAodGhpcy5waGFzZSA9PT0gJ3BvdXJpbmcnIHx8IHRoaXMucGhhc2UgPT09ICdyZXN1bHRfZXJyJykgJiZcbiAgICAgICAgdmlhbEZpbGxSYXcgPiAxLjAxO1xuXG4gICAgICAvLyBBY3RpdmUgcG91cmluZyBzdHJlYW0gZnJvbSBub3p6bGUgaW50byBjdXJyZW50IHZpYWxcbiAgICAgIGlmICh0aGlzLnBoYXNlID09PSAncG91cmluZycgJiYgdmlhbEZpbGxSYXcgPiAwLjAxICYmIHZpYWxGaWxsUmF3IDwgMS4wNSkge1xuICAgICAgICBjb25zdCBzdHJlYW1Db2xvciA9IHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCA/IDB4OGFkOWZmIDogMHhmZmJlM2I7XG4gICAgICAgIGNvbnN0IHN0cmVhbVcgPSB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXAgPyA2IDogNDtcbiAgICAgICAgZy5maWxsU3R5bGUoc3RyZWFtQ29sb3IsIDAuOSk7XG4gICAgICAgIGcuZmlsbFJlY3QodnggLSBzdHJlYW1XICogMC41LCB2eSAtIDMsIHN0cmVhbVcsIHZpYWxIICogKDEgLSB2aWFsRmlsbCkgKyA2KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHZpYWxGaWxsID4gMC4wMDUpIHtcbiAgICAgICAgY29uc3QgZmggPSB2aWFsSCAqIHZpYWxGaWxsO1xuICAgICAgICBjb25zdCBmVG9wID0gdnkgKyB2aWFsSCAtIGZoO1xuICAgICAgICBjb25zdCBmaWxsQ29sb3IgPSBpc092ZXJmbG93aW5nVGhpc1ZpYWxcbiAgICAgICAgICA/IDB4ZmY1YTQ1XG4gICAgICAgICAgOiB0aGlzLnByb2JsZW0uaXNDb2xkU3lydXBcbiAgICAgICAgICAgID8gMHhjNzkyMzhcbiAgICAgICAgICAgIDogMHhlNTkwMTg7XG4gICAgICAgIGNvbnN0IHRvcENvbG9yID0gaXNPdmVyZmxvd2luZ1RoaXNWaWFsXG4gICAgICAgICAgPyAweGZmOWI4NVxuICAgICAgICAgIDogdGhpcy5wcm9ibGVtLmlzQ29sZFN5cnVwXG4gICAgICAgICAgICA/IDB4N2NkOGZmXG4gICAgICAgICAgICA6IDB4ZmZkMzZlO1xuICAgICAgICBnLmZpbGxTdHlsZShmaWxsQ29sb3IsIDAuOSk7XG4gICAgICAgIGcuZmlsbFJlY3QodkxlZnQgKyAzLCBmVG9wLCB2aWFsVyAtIDYsIGZoIC0gMyk7XG4gICAgICAgIGcuZmlsbFN0eWxlKHRvcENvbG9yLCAwLjg4KTtcbiAgICAgICAgZy5maWxsUmVjdCh2TGVmdCArIDMsIGZUb3AsIHZpYWxXIC0gNiwgMyk7XG4gICAgICB9XG5cbiAgICAgIC8vIExhc2VyLWV0Y2hlZCB0aWNrcyBvbiBzYW1wbGUgdmlhbHMgd2hlbiBjb21tb24gZGVub21pbmF0b3IgaXMgYWxpZ25lZFxuICAgICAgaWYgKHRoaXMuZ2F1Z2VBbGlnbmVkKSB7XG4gICAgICAgIGNvbnN0IHZpYWxUaWNrcyA9IE1hdGgubWF4KFxuICAgICAgICAgIDEsXG4gICAgICAgICAgTWF0aC5yb3VuZCgodGhpcy5wcm9ibGVtLmRpdmlzb3IubnVtICogdGhpcy5jb21tb25EZW4pIC8gdGhpcy5wcm9ibGVtLmRpdmlzb3IuZGVuKSxcbiAgICAgICAgKTtcbiAgICAgICAgZm9yIChsZXQgdCA9IDE7IHQgPCB2aWFsVGlja3M7IHQrKykge1xuICAgICAgICAgIGNvbnN0IHR5VGljayA9IHZ5ICsgdmlhbEggLSAodmlhbEggKiB0KSAvIHZpYWxUaWNrcztcbiAgICAgICAgICBvZy5saW5lU3R5bGUoMSwgMHg0NGUzOWEsIDAuNzIpO1xuICAgICAgICAgIG9nLmJlZ2luUGF0aCgpO1xuICAgICAgICAgIG9nLm1vdmVUbyh2TGVmdCArIHZpYWxXIC0gOCwgdHlUaWNrKTtcbiAgICAgICAgICBvZy5saW5lVG8odkxlZnQgKyB2aWFsVywgdHlUaWNrKTtcbiAgICAgICAgICBvZy5zdHJva2VQYXRoKCk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gVmlhbCBnbGFzcyBvdXRsaW5lICYgcmltXG4gICAgICBjb25zdCByaW1Db2xvciA9XG4gICAgICAgIHRoaXMucGhhc2UgPT09ICdyZXN1bHRfb2snICYmIHZpYWxGaWxsID4gMC4wMVxuICAgICAgICAgID8gMHg0NGUzOWFcbiAgICAgICAgICA6IGlzT3ZlcmZsb3dpbmdUaGlzVmlhbFxuICAgICAgICAgICAgPyAweGZmNGQ0ZlxuICAgICAgICAgICAgOiAweGFhZDJlNjtcbiAgICAgIG9nLmxpbmVTdHlsZSgyLCByaW1Db2xvciwgMC44NSk7XG4gICAgICBvZy5zdHJva2VSb3VuZGVkUmVjdCh2TGVmdCwgdnksIHZpYWxXLCB2aWFsSCwgNyk7XG4gICAgICBvZy5maWxsU3R5bGUoMHhmZmZmZmYsIDAuMTQpO1xuICAgICAgb2cuZmlsbFJlY3QodkxlZnQgKyA0LCB2eSArIDYsIDQsIHZpYWxIIC0gMTIpO1xuXG4gICAgICAvLyBWaWFsIGxhYmVsIHVuZGVybmVhdGggb3IgaW5zaWRlXG4gICAgICBsZXQgdmlhbFR4dCA9IGAjJHtpICsgMX1gO1xuICAgICAgaWYgKHZpYWxGaWxsID49IDAuOTk1KSB7XG4gICAgICAgIHZpYWxUeHQgPSAnRlVMTCc7XG4gICAgICB9IGVsc2UgaWYgKHZpYWxGaWxsID4gMC4wMSAmJiAodGhpcy5waGFzZSA9PT0gJ3Jlc3VsdF9vaycgfHwgdGhpcy5waGFzZSA9PT0gJ3BvdXJpbmcnKSkge1xuICAgICAgICB2aWFsVHh0ID0gYCR7TWF0aC5yb3VuZCh2aWFsRmlsbCAqIDEwMCl9JWA7XG4gICAgICB9XG4gICAgICBsYmxcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSlcbiAgICAgICAgLnNldFBvc2l0aW9uKHZ4LCB2eSArIHZpYWxIICogMC41KVxuICAgICAgICAuc2V0VGV4dCh2aWFsVHh0KVxuICAgICAgICAuc2V0Q29sb3IodmlhbEZpbGwgPj0gMC45OTUgPyAnIzQ0ZTM5YScgOiAnI2VlZjNmOCcpO1xuICAgIH1cblxuICAgIC8vIDUuIFJlbmRlciBQYXJ0aWNsZXMgKGJ1YmJsZXMsIHN0ZWFtLCBkcm9wbGV0cywgc3BhcmtsZXMpXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBvZy5maWxsU3R5bGUocC5jb2xvciwgTWF0aC5tYXgoMCwgTWF0aC5taW4oMSwgcC5hbHBoYSkpKTtcbiAgICAgIG9nLmZpbGxDaXJjbGUocC54LCBwLnksIHAucmFkaXVzKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogUmVmaW5lcnlTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHBoYXNlOiB0aGlzLnBoYXNlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogTWF0aC5tYXgoMCwgdGhpcy5tYXhQcmVzc3VyZSAtIHRoaXMucHJlc3N1cmUpLFxuICAgICAgcHJlc3N1cmU6IHRoaXMucHJlc3N1cmUsXG4gICAgICBtYXhQcmVzc3VyZTogdGhpcy5tYXhQcmVzc3VyZSxcbiAgICAgIGNyZWRpdHM6IHRoaXMuY3JlZGl0cyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiYXRjaE51bWJlcjogdGhpcy5iYXRjaE51bWJlcixcbiAgICAgIGJhdGNoZXNDbGVhcmVkOiB0aGlzLmJhdGNoZXNDbGVhcmVkLFxuICAgICAgdmFsdmVMZXZlbDogdGhpcy52YWx2ZUxldmVsLFxuICAgICAgY29tbW9uRGVuOiB0aGlzLmNvbW1vbkRlbixcbiAgICAgIGdhdWdlQWxpZ25lZDogdGhpcy5nYXVnZUFsaWduZWQsXG4gICAgICB2YWx2ZUludmVydGVkOiB0aGlzLnZhbHZlSW52ZXJ0ZWQsXG4gICAgICBxdW90aWVudE51bTogdGhpcy5xdW90aWVudE51bSxcbiAgICAgIHF1b3RpZW50RGVuOiB0aGlzLnF1b3RpZW50RGVuLFxuICAgICAgaXNDb2xkU3lydXA6IHRoaXMucHJvYmxlbS5pc0NvbGRTeXJ1cCxcbiAgICAgIHBvdXJQcm9ncmVzczogdGhpcy5wb3VyUHJvZ3Jlc3MsXG4gICAgICBkaXZpZGVuZDogeyAuLi50aGlzLnByb2JsZW0uZGl2aWRlbmQgfSxcbiAgICAgIGRpdmlzb3I6IHsgLi4udGhpcy5wcm9ibGVtLmRpdmlzb3IgfSxcbiAgICAgIGV4YWN0UXVvdGllbnQ6IHsgLi4udGhpcy5wcm9ibGVtLmV4YWN0UXVvdGllbnQgfSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB2YWx2ZUxldmVsOiB0aGlzLnZhbHZlTGV2ZWwsXG4gICAgICAgIHByZXNzdXJlOiB0aGlzLnByZXNzdXJlLFxuICAgICAgICBjcmVkaXRzOiB0aGlzLmNyZWRpdHMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmxpc3RlbmVyPy5vblN0YXRlQ2hhbmdlKHRoaXMuZ2V0U25hcHNob3QoKSwgdGhpcy5zdGF0dXNNZXNzYWdlLCB0aGlzLnN0YXR1c1RvbmUpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBCYXRjaFByb2JsZW0sIEZyYWN0aW9uLCBNaXhlZE51bWJlciB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChhKSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChiKSk7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHk7XG4gICAgeSA9IHggJSB5O1xuICAgIHggPSB0O1xuICB9XG4gIHJldHVybiB4IHx8IDE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBsY20oYTogbnVtYmVyLCBiOiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5hYnMoYSAqIGIpIC8gZ2NkKGEsIGIpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc2ltcGxpZnkoZjogRnJhY3Rpb24pOiBGcmFjdGlvbiB7XG4gIGNvbnN0IGcgPSBnY2QoZi5udW0sIGYuZGVuKTtcbiAgcmV0dXJuIHsgbnVtOiBmLm51bSAvIGcsIGRlbjogZi5kZW4gLyBnIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmcmFjdGlvbnNFcXVhbChhOiBGcmFjdGlvbiwgYjogRnJhY3Rpb24pOiBib29sZWFuIHtcbiAgcmV0dXJuIGEubnVtICogYi5kZW4gPT09IGIubnVtICogYS5kZW47XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkaXZpZGVGcmFjdGlvbnMoZGl2aWRlbmQ6IEZyYWN0aW9uLCBkaXZpc29yOiBGcmFjdGlvbik6IHtcbiAgcmF3OiBGcmFjdGlvbjtcbiAgc2ltcGxpZmllZDogRnJhY3Rpb247XG59IHtcbiAgY29uc3QgcmF3OiBGcmFjdGlvbiA9IHtcbiAgICBudW06IGRpdmlkZW5kLm51bSAqIGRpdmlzb3IuZGVuLFxuICAgIGRlbjogZGl2aWRlbmQuZGVuICogZGl2aXNvci5udW0sXG4gIH07XG4gIHJldHVybiB7IHJhdywgc2ltcGxpZmllZDogc2ltcGxpZnkocmF3KSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNDb21tb25NdWx0aXBsZShjYW5kaWRhdGU6IG51bWJlciwgZGVuQTogbnVtYmVyLCBkZW5COiBudW1iZXIpOiBib29sZWFuIHtcbiAgcmV0dXJuIGNhbmRpZGF0ZSA+PSAyICYmIGNhbmRpZGF0ZSAlIGRlbkEgPT09IDAgJiYgY2FuZGlkYXRlICUgZGVuQiA9PT0gMDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHRvTWl4ZWROdW1iZXIoZjogRnJhY3Rpb24pOiBNaXhlZE51bWJlciB7XG4gIGNvbnN0IHMgPSBzaW1wbGlmeShmKTtcbiAgY29uc3Qgd2hvbGUgPSBNYXRoLmZsb29yKHMubnVtIC8gcy5kZW4pO1xuICBjb25zdCByZW1OdW0gPSBzLm51bSAlIHMuZGVuO1xuICByZXR1cm4geyB3aG9sZSwgcmVtTnVtLCByZW1EZW46IHMuZGVuIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRNaXhlZFRleHQoZjogRnJhY3Rpb24pOiBzdHJpbmcge1xuICBjb25zdCBtID0gdG9NaXhlZE51bWJlcihmKTtcbiAgaWYgKG0ucmVtTnVtID09PSAwKSByZXR1cm4gYCR7bS53aG9sZX1gO1xuICBpZiAobS53aG9sZSA9PT0gMCkgcmV0dXJuIGAke20ucmVtTnVtfS8ke20ucmVtRGVufWA7XG4gIHJldHVybiBgJHttLndob2xlfSAke20ucmVtTnVtfS8ke20ucmVtRGVufWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmcmFjdGlvblZhbHVlKGY6IEZyYWN0aW9uKTogbnVtYmVyIHtcbiAgcmV0dXJuIGYuZGVuID4gMCA/IGYubnVtIC8gZi5kZW4gOiAwO1xufVxuXG5pbnRlcmZhY2UgUmF3QmF0Y2hTcGVjIHtcbiAgZGl2aWRlbmQ6IEZyYWN0aW9uO1xuICBkaXZpc29yOiBGcmFjdGlvbjtcbiAgdGllcjogbnVtYmVyO1xufVxuXG4vLyBDdXJhdGVkIHByb2dyZXNzaW9uOiBCYXRjaCAxIGlzIGFwcHJvYWNoYWJsZSwgQmF0Y2ggMiBpcyB0aGUgaWNvbmljIDMvNCBcdTAwRjcgMi81LFxuLy8gQmF0Y2ggMyBpbnRyb2R1Y2VzIENvbGQgU3lydXAsIHRoZW4gZXNjYWxhdGVzIHRocm91Z2ggR3JhZGUgNiBkZW5vbWluYXRvcnMuXG5jb25zdCBDVVJBVEVEX0JBVENIRVM6IFJhd0JhdGNoU3BlY1tdID0gW1xuICB7IGRpdmlkZW5kOiB7IG51bTogMywgZGVuOiA0IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDIgfSwgdGllcjogMSB9LCAvLyAzLzIgPSAxIDEvMiAoTENNIDQpXG4gIHsgZGl2aWRlbmQ6IHsgbnVtOiAzLCBkZW46IDQgfSwgZGl2aXNvcjogeyBudW06IDIsIGRlbjogNSB9LCB0aWVyOiAxIH0sIC8vIDE1LzggPSAxIDcvOCAoTENNIDIwKVxuICB7IGRpdmlkZW5kOiB7IG51bTogNSwgZGVuOiA2IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDMgfSwgdGllcjogMiB9LCAvLyA1LzIgPSAyIDEvMiAoTENNIDYsIENvbGQgU3lydXAhKVxuICB7IGRpdmlkZW5kOiB7IG51bTogMiwgZGVuOiAzIH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDQgfSwgdGllcjogMiB9LCAvLyA4LzMgPSAyIDIvMyAoTENNIDEyKVxuICB7IGRpdmlkZW5kOiB7IG51bTogNCwgZGVuOiA1IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDIgfSwgdGllcjogMiB9LCAvLyA4LzUgPSAxIDMvNSAoTENNIDEwKVxuICB7IGRpdmlkZW5kOiB7IG51bTogNywgZGVuOiA4IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDMgfSwgdGllcjogMyB9LCAvLyAyMS84ID0gMiA1LzggKExDTSAyNCwgQ29sZCBTeXJ1cCEpXG4gIHsgZGl2aWRlbmQ6IHsgbnVtOiA1LCBkZW46IDYgfSwgZGl2aXNvcjogeyBudW06IDIsIGRlbjogNSB9LCB0aWVyOiAzIH0sIC8vIDI1LzEyID0gMiAxLzEyIChMQ00gMzApXG4gIHsgZGl2aWRlbmQ6IHsgbnVtOiA3LCBkZW46IDEwIH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDQgfSwgdGllcjogMyB9LCAvLyAxNC81ID0gMiA0LzUgKExDTSAyMClcbiAgeyBkaXZpZGVuZDogeyBudW06IDExLCBkZW46IDEyIH0sIGRpdmlzb3I6IHsgbnVtOiAzLCBkZW46IDggfSwgdGllcjogNCB9LCAvLyAyMi85ID0gMiA0LzkgKExDTSAyNCwgQ29sZCBTeXJ1cCEpXG4gIHsgZGl2aWRlbmQ6IHsgbnVtOiA1LCBkZW46IDggfSwgZGl2aXNvcjogeyBudW06IDIsIGRlbjogNyB9LCB0aWVyOiA0IH0sIC8vIDM1LzE2ID0gMiAzLzE2IChMQ00gNTYgLT4gbGV0J3Mga2VlcCBMQ00gPD0gMzYhKVxuXTtcblxuLy8gS2VlcCBjdXJhdGVkIGJhdGNoIDEwIGNsZWFuIHdpdGggTENNIDw9IDM2IGZvciBjcmlzcCBsYXNlciB0aWNrc1xuQ1VSQVRFRF9CQVRDSEVTWzldID0geyBkaXZpZGVuZDogeyBudW06IDUsIGRlbjogOCB9LCBkaXZpc29yOiB7IG51bTogMywgZGVuOiAxMCB9LCB0aWVyOiA0IH07IC8vIDI1LzEyID0gMiAxLzEyIChMQ00gNDAgLT4gbGV0J3MgdXNlIDUvOSBcdTAwRjcgMS80ID0gMjAvOSwgTENNIDM2KVxuQ1VSQVRFRF9CQVRDSEVTWzldID0geyBkaXZpZGVuZDogeyBudW06IDUsIGRlbjogOSB9LCBkaXZpc29yOiB7IG51bTogMSwgZGVuOiA0IH0sIHRpZXI6IDQgfTsgLy8gMjAvOSA9IDIgMi85IChMQ00gMzYpXG5cbmNvbnN0IEVYVFJBX1BPT0w6IFJhd0JhdGNoU3BlY1tdID0gW1xuICB7IGRpdmlkZW5kOiB7IG51bTogMywgZGVuOiA1IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDQgfSwgdGllcjogNCB9LFxuICB7IGRpdmlkZW5kOiB7IG51bTogNywgZGVuOiA4IH0sIGRpdmlzb3I6IHsgbnVtOiAyLCBkZW46IDUgfSwgdGllcjogNCB9LFxuICB7IGRpdmlkZW5kOiB7IG51bTogNSwgZGVuOiA2IH0sIGRpdmlzb3I6IHsgbnVtOiAzLCBkZW46IDggfSwgdGllcjogNCB9LFxuICB7IGRpdmlkZW5kOiB7IG51bTogOSwgZGVuOiAxMCB9LCBkaXZpc29yOiB7IG51bTogMiwgZGVuOiA1IH0sIHRpZXI6IDQgfSxcbiAgeyBkaXZpZGVuZDogeyBudW06IDcsIGRlbjogMTIgfSwgZGl2aXNvcjogeyBudW06IDEsIGRlbjogNCB9LCB0aWVyOiA0IH0sXG4gIHsgZGl2aWRlbmQ6IHsgbnVtOiA0LCBkZW46IDUgfSwgZGl2aXNvcjogeyBudW06IDMsIGRlbjogMTAgfSwgdGllcjogNCB9LFxuICB7IGRpdmlkZW5kOiB7IG51bTogNywgZGVuOiA5IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDMgfSwgdGllcjogNCB9LFxuICB7IGRpdmlkZW5kOiB7IG51bTogNSwgZGVuOiA4IH0sIGRpdmlzb3I6IHsgbnVtOiAxLCBkZW46IDYgfSwgdGllcjogNCB9LFxuICB7IGRpdmlkZW5kOiB7IG51bTogMTEsIGRlbjogMTIgfSwgZGl2aXNvcjogeyBudW06IDEsIGRlbjogMyB9LCB0aWVyOiA0IH0sXG4gIHsgZGl2aWRlbmQ6IHsgbnVtOiAyLCBkZW46IDMgfSwgZGl2aXNvcjogeyBudW06IDIsIGRlbjogOSB9LCB0aWVyOiA0IH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQmF0Y2hQcm9ibGVtKGJhdGNoTnVtYmVyOiBudW1iZXIpOiBCYXRjaFByb2JsZW0ge1xuICBjb25zdCBpbmRleCA9IE1hdGgubWF4KDAsIGJhdGNoTnVtYmVyIC0gMSk7XG4gIGNvbnN0IHNwZWMgPVxuICAgIGluZGV4IDwgQ1VSQVRFRF9CQVRDSEVTLmxlbmd0aFxuICAgICAgPyBDVVJBVEVEX0JBVENIRVNbaW5kZXhdXG4gICAgICA6IEVYVFJBX1BPT0xbKGluZGV4IC0gQ1VSQVRFRF9CQVRDSEVTLmxlbmd0aCkgJSBFWFRSQV9QT09MLmxlbmd0aF07XG5cbiAgY29uc3QgeyByYXcsIHNpbXBsaWZpZWQgfSA9IGRpdmlkZUZyYWN0aW9ucyhzcGVjLmRpdmlkZW5kLCBzcGVjLmRpdmlzb3IpO1xuICBjb25zdCBjb21tb24gPSBsY20oc3BlYy5kaXZpZGVuZC5kZW4sIHNwZWMuZGl2aXNvci5kZW4pO1xuICAvLyBFdmVyeSAzcmQgYmF0Y2ggKDMsIDYsIDksIC4uLikgaXMgYSBzbHVnZ2lzaCBDb2xkIFN5cnVwIEJhdGNoXG4gIGNvbnN0IGlzQ29sZFN5cnVwID0gYmF0Y2hOdW1iZXIgPj0gMyAmJiBiYXRjaE51bWJlciAlIDMgPT09IDA7XG5cbiAgcmV0dXJuIHtcbiAgICBiYXRjaE51bWJlcixcbiAgICBkaXZpZGVuZDogeyAuLi5zcGVjLmRpdmlkZW5kIH0sXG4gICAgZGl2aXNvcjogeyAuLi5zcGVjLmRpdmlzb3IgfSxcbiAgICBsY21EZW46IGNvbW1vbixcbiAgICBleGFjdFF1b3RpZW50OiBzaW1wbGlmaWVkLFxuICAgIHJhd1Byb2R1Y3Q6IHJhdyxcbiAgICBpc0NvbGRTeXJ1cCxcbiAgICB0aWVyOiBzcGVjLnRpZXIsXG4gIH07XG59XG5cbmV4cG9ydCBjb25zdCBWQUxWRV9VUEdSQURFX0xFVkVMUyA9IFtcbiAgeyBsZXZlbDogMSwgZmxvd011bHRpcGxpZXI6IDEuMCwgY29zdDogMCB9LFxuICB7IGxldmVsOiAyLCBmbG93TXVsdGlwbGllcjogMS40NSwgY29zdDogNDAgfSxcbiAgeyBsZXZlbDogMywgZmxvd011bHRpcGxpZXI6IDEuOTUsIGNvc3Q6IDc1IH0sXG4gIHsgbGV2ZWw6IDQsIGZsb3dNdWx0aXBsaWVyOiAyLjU1LCBjb3N0OiAxMjAgfSxcbiAgeyBsZXZlbDogNSwgZmxvd011bHRpcGxpZXI6IDMuMywgY29zdDogMTgwIH0sXG5dIGFzIGNvbnN0O1xuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VmFsdmVVcGdyYWRlSW5mbyhsZXZlbDogbnVtYmVyKSB7XG4gIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgxLCBNYXRoLm1pbihWQUxWRV9VUEdSQURFX0xFVkVMUy5sZW5ndGgsIGxldmVsKSk7XG4gIGNvbnN0IGN1cnJlbnQgPSBWQUxWRV9VUEdSQURFX0xFVkVMU1tjbGFtcGVkIC0gMV07XG4gIGNvbnN0IG5leHQgPSBWQUxWRV9VUEdSQURFX0xFVkVMU1tjbGFtcGVkXSA/PyBudWxsO1xuICByZXR1cm4ge1xuICAgIGxldmVsOiBjdXJyZW50LmxldmVsLFxuICAgIG1heExldmVsOiBWQUxWRV9VUEdSQURFX0xFVkVMUy5sZW5ndGgsXG4gICAgZmxvd011bHRpcGxpZXI6IGN1cnJlbnQuZmxvd011bHRpcGxpZXIsXG4gICAgbmV4dENvc3Q6IG5leHQgPyBuZXh0LmNvc3QgOiBudWxsLFxuICB9O1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnY2xpbmsnXG4gIHwgJ3ZhbHZlJ1xuICB8ICdwb3VyJ1xuICB8ICdzeXJ1cCdcbiAgfCAndGljaydcbiAgfCAnc3VjY2VzcydcbiAgfCAnb3ZlcmZsb3cnXG4gIHwgJ3VwZ3JhZGUnO1xuXG5jbGFzcyBSZWZpbmVyeUF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdyZWNpcHJvY2FsX3JlZmluZXJ5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgdW5sb2NrQW5kU3RhcnQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMubG9hZGVkKSB7XG4gICAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgICBhd2FpdCB0aGlzLmF1ZGlvLmxvYWQoe1xuICAgICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX3JlZmluZXJ5Lm1wMycsXG4gICAgICAgIGNsaW5rOiAnYXNzZXRzL2F1ZGlvL3NmeF9nbGFzc19jbGluay53YXYnLFxuICAgICAgICB2YWx2ZTogJ2Fzc2V0cy9hdWRpby9zZnhfdmFsdmVfdHVybi53YXYnLFxuICAgICAgICBwb3VyOiAnYXNzZXRzL2F1ZGlvL3NmeF9wb3VyX2J1YmJsZS53YXYnLFxuICAgICAgICBzeXJ1cDogJ2Fzc2V0cy9hdWRpby9zZnhfc3lydXBfZ2x1Zy53YXYnLFxuICAgICAgICB0aWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9nYXVnZV90aWNrLndhdicsXG4gICAgICAgIHN1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3N1Y2Nlc3Mud2F2JyxcbiAgICAgICAgb3ZlcmZsb3c6ICdhc3NldHMvYXVkaW8vc2Z4X292ZXJmbG93LndhdicsXG4gICAgICAgIHVwZ3JhZGU6ICdhc3NldHMvYXVkaW8vc2Z4X3VwZ3JhZGUud2F2JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlciB9KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9ICF0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmF1ZGlvLnNldE11dGVkKG5leHQpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCByZWZpbmVyeUF1ZGlvID0gbmV3IFJlZmluZXJ5QXVkaW8oKTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHR5cGUgeyBQZXJzaXN0ZW50UmVjb3JkcyB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgUkVDT1JEU19LRVkgPSAncmVmaW5lcnlfcmVjb3Jkc192MSc7XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEUzogUGVyc2lzdGVudFJlY29yZHMgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbiAgdG90YWxCYXRjaGVzOiAwLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRSZWNvcmRzKCk6IFByb21pc2U8UGVyc2lzdGVudFJlY29yZHM+IHtcbiAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8UGVyc2lzdGVudFJlY29yZHM+PihSRUNPUkRTX0tFWSwgREVGQVVMVF9SRUNPUkRTKTtcbiAgcmV0dXJuIHtcbiAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXc/LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCByYXchLmhpZ2hTY29yZSEpIDogMCxcbiAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U3RyZWFrKSA/IE1hdGgubWF4KDAsIHJhdyEuYmVzdFN0cmVhayEpIDogMCxcbiAgICB0b3RhbEJhdGNoZXM6IE51bWJlci5pc0Zpbml0ZShyYXc/LnRvdGFsQmF0Y2hlcykgPyBNYXRoLm1heCgwLCByYXchLnRvdGFsQmF0Y2hlcyEpIDogMCxcbiAgfTtcbn1cblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVSZWNvcmRzKHJlY29yZHM6IFBlcnNpc3RlbnRSZWNvcmRzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZShSRUNPUkRTX0tFWSwgcmVjb3Jkcyk7XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBQZXJzaXN0ZW50UmVjb3JkcywgUmVmaW5lcnlTdGF0ZVNuYXBzaG90IH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgZm9ybWF0TWl4ZWRUZXh0LCBnZXRWYWx2ZVVwZ3JhZGVJbmZvIH0gZnJvbSAnLi4vbWF0aC9mcmFjdGlvbnMnO1xuaW1wb3J0IHsgcmVmaW5lcnlBdWRpbyB9IGZyb20gJy4uL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHR5cGUgeyBSZWZpbmVyeVNjZW5lIH0gZnJvbSAnLi4vc2NlbmVzL1JlZmluZXJ5U2NlbmUnO1xuXG5mdW5jdGlvbiBmcmFjSFRNTChudW06IG51bWJlciwgZGVuOiBudW1iZXIsIGNscyA9ICcnKTogc3RyaW5nIHtcbiAgcmV0dXJuIGA8c3BhbiBjbGFzcz1cImZyYWMgJHtjbHN9XCI+PHNwYW4gY2xhc3M9XCJudW1cIj4ke251bX08L3NwYW4+PHNwYW4gY2xhc3M9XCJkZW5cIj4ke2Rlbn08L3NwYW4+PC9zcGFuPmA7XG59XG5cbmV4cG9ydCBjbGFzcyBCZW5jaEhVRCB7XG4gIHByaXZhdGUgdG9wQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RvcC1iYXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBiZW5jaFdyYXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmVuY2gtd3JhcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIG92ZXJsYXlUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVybGF5LXRpdGxlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3ZlcmxheUdhbWVPdmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXJsYXktZ2FtZW92ZXInKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZEJhdGNoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1iYXRjaCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFZpc2Nvc2l0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdmlzY29zaXR5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRDcmVkaXRzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jcmVkaXRzJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuVXBncmFkZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdXBncmFkZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHByb21wdFN0cmlwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Byb21wdC1zdHJpcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGNhcmRTdGVwMSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjYXJkLXN0ZXAxJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2FyZFN0ZXAyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NhcmQtc3RlcDInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBjYXJkU3RlcDMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY2FyZC1zdGVwMycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRhZ1N0ZXAxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhZy1zdGVwMScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRhZ1N0ZXAyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhZy1zdGVwMicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRhZ1N0ZXAzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RhZy1zdGVwMycpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgY2RQcmV2aWV3ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NkLXByZXZpZXcnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxDZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2YWwtY2QnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DZERlYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2QtZGVjJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2RJbmMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNkLWluYycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZXFJbnZlcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXEtaW52ZXJ0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSW52ZXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1pbnZlcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHZhbFFOdW0gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLXFudW0nKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB2YWxRRGVuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC1xZGVuJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmFsTWl4ZWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLW1peGVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUU51bURlYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcW51bS1kZWMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5RTnVtSW5jID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1xbnVtLWluYycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blFEZW5EZWMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXFkZW4tZGVjJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUURlbkluYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcWRlbi1pbmMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGJ0blBvdXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBvdXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBwb3VyU3BlZWRMYmwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncG91ci1zcGVlZC1sYmwnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHRpdGxlSGlnaFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWhpZ2hzY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBnb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZ29CYXRjaGVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWJhdGNoZXMnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBnb0Jlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ28tYmVzdCcpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgcmVjb3JkczogUGVyc2lzdGVudFJlY29yZHMgPSB7IGhpZ2hTY29yZTogMCwgYmVzdFN0cmVhazogMCwgdG90YWxCYXRjaGVzOiAwIH07XG5cbiAgcHVibGljIGJpbmQoc2NlbmU6IFJlZmluZXJ5U2NlbmUpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc2NlbmUuc3RhcnRHYW1lKCkpO1xuICAgIHRoaXMuYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLnJlc3RhcnRHYW1lKCkpO1xuXG4gICAgdGhpcy5idG5DZERlYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLmFkanVzdENvbW1vbkRlbigtMSkpO1xuICAgIHRoaXMuYnRuQ2RJbmMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzY2VuZS5hZGp1c3RDb21tb25EZW4oMSkpO1xuICAgIHRoaXMuYnRuSW52ZXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc2NlbmUuaW52ZXJ0VmFsdmUoKSk7XG5cbiAgICB0aGlzLmJ0blFOdW1EZWMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzY2VuZS5hZGp1c3RRdW90aWVudCgtMSwgMCkpO1xuICAgIHRoaXMuYnRuUU51bUluYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLmFkanVzdFF1b3RpZW50KDEsIDApKTtcbiAgICB0aGlzLmJ0blFEZW5EZWMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBzY2VuZS5hZGp1c3RRdW90aWVudCgwLCAtMSkpO1xuICAgIHRoaXMuYnRuUURlbkluYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLmFkanVzdFF1b3RpZW50KDAsIDEpKTtcblxuICAgIHRoaXMuYnRuUG91ci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLnRyaWdnZXJQb3VyKCkpO1xuICAgIHRoaXMuYnRuVXBncmFkZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHNjZW5lLmJ1eVVwZ3JhZGUoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSByZWZpbmVyeUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEUnIDogJ1NGWCc7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGZhc3QgZGVza3RvcCBwbGF5XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgY29uc3Qgc25hcCA9IHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgc2NlbmUuc3RhcnRHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChzbmFwLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBzY2VuZS5yZXN0YXJ0R2FtZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoc25hcC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgICAgaWYgKGUua2V5ID09PSAnaScgfHwgZS5rZXkgPT09ICdJJykge1xuICAgICAgICBzY2VuZS5pbnZlcnRWYWx2ZSgpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJyAmJiBzbmFwLnZhbHZlSW52ZXJ0ZWQpIHtcbiAgICAgICAgc2NlbmUudHJpZ2dlclBvdXIoKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnKSB7XG4gICAgICAgIHNjZW5lLmFkanVzdENvbW1vbkRlbigtMSk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcpIHtcbiAgICAgICAgc2NlbmUuYWRqdXN0Q29tbW9uRGVuKDEpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93VXAnICYmIHNuYXAudmFsdmVJbnZlcnRlZCkge1xuICAgICAgICBzY2VuZS5hZGp1c3RRdW90aWVudCgxLCAwKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0Rvd24nICYmIHNuYXAudmFsdmVJbnZlcnRlZCkge1xuICAgICAgICBzY2VuZS5hZGp1c3RRdW90aWVudCgtMSwgMCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0UmVjb3JkcyhyZWM6IFBlcnNpc3RlbnRSZWNvcmRzKTogdm9pZCB7XG4gICAgdGhpcy5yZWNvcmRzID0gcmVjO1xuICAgIHRoaXMudGl0bGVIaWdoU2NvcmUudGV4dENvbnRlbnQgPSBgQkVTVCBTSElGVCBTQ09SRTogJHtyZWMuaGlnaFNjb3JlfWA7XG4gICAgdGhpcy5nb0Jlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcocmVjLmhpZ2hTY29yZSk7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKFxuICAgIHM6IFJlZmluZXJ5U3RhdGVTbmFwc2hvdCxcbiAgICBtZXNzYWdlPzogc3RyaW5nLFxuICAgIHRvbmU6ICduZXV0cmFsJyB8ICdvaycgfCAnZXJyJyA9ICduZXV0cmFsJyxcbiAgKTogdm9pZCB7XG4gICAgLy8gT3ZlcmxheSB2aXNpYmlsaXR5XG4gICAgdGhpcy5vdmVybGF5VGl0bGUuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIHRoaXMub3ZlcmxheUdhbWVPdmVyLmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAnZ2FtZW92ZXInKTtcbiAgICBjb25zdCBwbGF5aW5nVmlzaWJsZSA9IHMuc2NyZWVuID09PSAncGxheWluZyc7XG4gICAgdGhpcy50b3BCYXIuc3R5bGUuZGlzcGxheSA9IHBsYXlpbmdWaXNpYmxlID8gJ2ZsZXgnIDogJ25vbmUnO1xuICAgIHRoaXMuYmVuY2hXcmFwLnN0eWxlLmRpc3BsYXkgPSBwbGF5aW5nVmlzaWJsZSA/ICdmbGV4JyA6ICdub25lJztcblxuICAgIGlmIChzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5nb1Njb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHMuc2NvcmUpO1xuICAgICAgdGhpcy5nb0JhdGNoZXMudGV4dENvbnRlbnQgPSBTdHJpbmcocy5iYXRjaGVzQ2xlYXJlZCk7XG4gICAgICB0aGlzLmdvQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhNYXRoLm1heCh0aGlzLnJlY29yZHMuaGlnaFNjb3JlLCBzLnNjb3JlKSk7XG4gICAgfVxuXG4gICAgLy8gVG9wIHRlbGVtZXRyeVxuICAgIHRoaXMuaHVkQmF0Y2gudGV4dENvbnRlbnQgPSBgQkFUQ0ggIyR7cy5iYXRjaE51bWJlcn1gO1xuICAgIHRoaXMuaHVkVmlzY29zaXR5LnRleHRDb250ZW50ID0gcy5pc0NvbGRTeXJ1cCA/ICdDT0xEIFNZUlVQIFx1MjAyMiBTTE9XJyA6ICdTVEFOREFSRCBPSUwnO1xuICAgIHRoaXMuaHVkVmlzY29zaXR5LmNsYXNzTGlzdC50b2dnbGUoJ2NvbGQnLCBzLmlzQ29sZFN5cnVwKTtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHMuc2NvcmUpO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gU3RyaW5nKHMuc3RyZWFrKTtcbiAgICB0aGlzLmh1ZENyZWRpdHMudGV4dENvbnRlbnQgPSBgJHtzLmNyZWRpdHN9IENyYDtcblxuICAgIGNvbnN0IHVwZyA9IGdldFZhbHZlVXBncmFkZUluZm8ocy52YWx2ZUxldmVsKTtcbiAgICBpZiAodXBnLm5leHRDb3N0ID09PSBudWxsKSB7XG4gICAgICB0aGlzLmJ0blVwZ3JhZGUudGV4dENvbnRlbnQgPSBgVkFMVkUgTUFYICgke3VwZy5mbG93TXVsdGlwbGllci50b0ZpeGVkKDEpfVx1MDBENylgO1xuICAgICAgdGhpcy5idG5VcGdyYWRlLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idG5VcGdyYWRlLnRleHRDb250ZW50ID0gYFZBTFZFIExWLiR7dXBnLmxldmVsfSBcdTIwMjIgK1NQRUVEICgke3VwZy5uZXh0Q29zdH0gQ3IpYDtcbiAgICAgIHRoaXMuYnRuVXBncmFkZS5kaXNhYmxlZCA9IHMuY3JlZGl0cyA8IHVwZy5uZXh0Q29zdDtcbiAgICB9XG5cbiAgICAvLyBJbnN0cnVjdGlvbiBwcm9tcHQgc3RyaXBcbiAgICBpZiAobWVzc2FnZSkge1xuICAgICAgdGhpcy5wcm9tcHRTdHJpcC50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgfVxuICAgIHRoaXMucHJvbXB0U3RyaXAuY2xhc3NMaXN0LnRvZ2dsZSgnZmVlZGJhY2stb2snLCB0b25lID09PSAnb2snKTtcbiAgICB0aGlzLnByb21wdFN0cmlwLmNsYXNzTGlzdC50b2dnbGUoJ2ZlZWRiYWNrLWVycicsIHRvbmUgPT09ICdlcnInKTtcblxuICAgIGNvbnN0IGJ1c3kgPSBzLnBoYXNlID09PSAncG91cmluZycgfHwgcy5waGFzZSA9PT0gJ3Jlc3VsdF9vaycgfHwgcy5waGFzZSA9PT0gJ3Jlc3VsdF9lcnInO1xuXG4gICAgLy8gU3RlcCAxOiBDb21tb24gRGVub21pbmF0b3IgR2F1Z2VcbiAgICB0aGlzLnZhbENkLnRleHRDb250ZW50ID0gU3RyaW5nKHMuY29tbW9uRGVuKTtcbiAgICBpZiAocy5nYXVnZUFsaWduZWQpIHtcbiAgICAgIGNvbnN0IHROdW0gPSAocy5kaXZpZGVuZC5udW0gKiBzLmNvbW1vbkRlbikgLyBzLmRpdmlkZW5kLmRlbjtcbiAgICAgIGNvbnN0IHZOdW0gPSAocy5kaXZpc29yLm51bSAqIHMuY29tbW9uRGVuKSAvIHMuZGl2aXNvci5kZW47XG4gICAgICB0aGlzLmNkUHJldmlldy5pbm5lckhUTUwgPVxuICAgICAgICBgJHtmcmFjSFRNTCh0TnVtLCBzLmNvbW1vbkRlbiwgJ2VtZXJhbGQnKX08c3BhbiBjbGFzcz1cIm9wLXN5bVwiPlx1MDBGNzwvc3Bhbj4ke2ZyYWNIVE1MKHZOdW0sIHMuY29tbW9uRGVuLCAnZW1lcmFsZCcpfWA7XG4gICAgICB0aGlzLnRhZ1N0ZXAxLnRleHRDb250ZW50ID0gJ0xPQ0tFRCc7XG4gICAgICB0aGlzLnRhZ1N0ZXAxLmNsYXNzTGlzdC5hZGQoJ29rJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY2RQcmV2aWV3LmlubmVySFRNTCA9XG4gICAgICAgIGAke2ZyYWNIVE1MKHMuZGl2aWRlbmQubnVtLCBzLmRpdmlkZW5kLmRlbiwgJ2FtYmVyJyl9PHNwYW4gY2xhc3M9XCJvcC1zeW1cIj5cdTAwRjc8L3NwYW4+JHtmcmFjSFRNTChzLmRpdmlzb3IubnVtLCBzLmRpdmlzb3IuZGVuLCAnY3lhbicpfWA7XG4gICAgICB0aGlzLnRhZ1N0ZXAxLnRleHRDb250ZW50ID0gJ0FMSUdOJztcbiAgICAgIHRoaXMudGFnU3RlcDEuY2xhc3NMaXN0LnJlbW92ZSgnb2snKTtcbiAgICB9XG4gICAgdGhpcy5idG5DZERlYy5kaXNhYmxlZCA9IGJ1c3kgfHwgcy5jb21tb25EZW4gPD0gMjtcbiAgICB0aGlzLmJ0bkNkSW5jLmRpc2FibGVkID0gYnVzeSB8fCBzLmNvbW1vbkRlbiA+PSA0ODtcbiAgICB0aGlzLmNhcmRTdGVwMS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCAhcy5nYXVnZUFsaWduZWQgJiYgIWJ1c3kpO1xuICAgIHRoaXMuY2FyZFN0ZXAxLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBzLmdhdWdlQWxpZ25lZCk7XG5cbiAgICAvLyBTdGVwIDI6IFJlY2lwcm9jYWwgSW52ZXJ0ZXIgVmFsdmVcbiAgICBpZiAocy52YWx2ZUludmVydGVkKSB7XG4gICAgICB0aGlzLmVxSW52ZXJ0LmlubmVySFRNTCA9XG4gICAgICAgIGAke2ZyYWNIVE1MKHMuZGl2aWRlbmQubnVtLCBzLmRpdmlkZW5kLmRlbiwgJ2FtYmVyJyl9PHNwYW4gY2xhc3M9XCJvcC1zeW1cIj5cdTAwRDc8L3NwYW4+JHtmcmFjSFRNTChzLmRpdmlzb3IuZGVuLCBzLmRpdmlzb3IubnVtLCAnZW1lcmFsZCcpfWA7XG4gICAgICB0aGlzLmJ0bkludmVydC50ZXh0Q29udGVudCA9ICdJTlZFUlRFRCc7XG4gICAgICB0aGlzLmJ0bkludmVydC5jbGFzc0xpc3QuYWRkKCdlbWVyYWxkJyk7XG4gICAgICB0aGlzLnRhZ1N0ZXAyLnRleHRDb250ZW50ID0gJ0ZMSVBQRUQnO1xuICAgICAgdGhpcy50YWdTdGVwMi5jbGFzc0xpc3QuYWRkKCdvaycpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmVxSW52ZXJ0LmlubmVySFRNTCA9XG4gICAgICAgIGAke2ZyYWNIVE1MKHMuZGl2aWRlbmQubnVtLCBzLmRpdmlkZW5kLmRlbiwgJ2FtYmVyJyl9PHNwYW4gY2xhc3M9XCJvcC1zeW1cIj5cdTAwRjc8L3NwYW4+JHtmcmFjSFRNTChzLmRpdmlzb3IubnVtLCBzLmRpdmlzb3IuZGVuLCAnY3lhbicpfWA7XG4gICAgICB0aGlzLmJ0bkludmVydC50ZXh0Q29udGVudCA9ICdJTlZFUlQgXHUwMEY3XHUyMTkyXHUwMEQ3JztcbiAgICAgIHRoaXMuYnRuSW52ZXJ0LmNsYXNzTGlzdC5yZW1vdmUoJ2VtZXJhbGQnKTtcbiAgICAgIHRoaXMudGFnU3RlcDIudGV4dENvbnRlbnQgPSAnRkxJUCc7XG4gICAgICB0aGlzLnRhZ1N0ZXAyLmNsYXNzTGlzdC5yZW1vdmUoJ29rJyk7XG4gICAgfVxuICAgIHRoaXMuYnRuSW52ZXJ0LmRpc2FibGVkID0gYnVzeTtcbiAgICB0aGlzLmNhcmRTdGVwMi5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzLmdhdWdlQWxpZ25lZCAmJiAhcy52YWx2ZUludmVydGVkICYmICFidXN5KTtcbiAgICB0aGlzLmNhcmRTdGVwMi5jbGFzc0xpc3QudG9nZ2xlKCdkb25lJywgcy52YWx2ZUludmVydGVkKTtcblxuICAgIC8vIFN0ZXAgMzogUXVvdGllbnQgSW5wdXRcbiAgICB0aGlzLnZhbFFOdW0udGV4dENvbnRlbnQgPSBTdHJpbmcocy5xdW90aWVudE51bSk7XG4gICAgdGhpcy52YWxRRGVuLnRleHRDb250ZW50ID0gU3RyaW5nKHMucXVvdGllbnREZW4pO1xuICAgIGNvbnN0IG1peGVkVGV4dCA9IGZvcm1hdE1peGVkVGV4dCh7IG51bTogcy5xdW90aWVudE51bSwgZGVuOiBzLnF1b3RpZW50RGVuIH0pO1xuICAgIHRoaXMudmFsTWl4ZWQuaW5uZXJIVE1MID0gYDxkaXY+PSA8Yj4ke21peGVkVGV4dH08L2I+PC9kaXY+PGRpdj52aWFsczwvZGl2PmA7XG5cbiAgICBjb25zdCBxTG9ja2VkID0gYnVzeSB8fCAhcy52YWx2ZUludmVydGVkO1xuICAgIHRoaXMuYnRuUU51bURlYy5kaXNhYmxlZCA9IHFMb2NrZWQgfHwgcy5xdW90aWVudE51bSA8PSAxO1xuICAgIHRoaXMuYnRuUU51bUluYy5kaXNhYmxlZCA9IHFMb2NrZWQgfHwgcy5xdW90aWVudE51bSA+PSA2MDtcbiAgICB0aGlzLmJ0blFEZW5EZWMuZGlzYWJsZWQgPSBxTG9ja2VkIHx8IHMucXVvdGllbnREZW4gPD0gMTtcbiAgICB0aGlzLmJ0blFEZW5JbmMuZGlzYWJsZWQgPSBxTG9ja2VkIHx8IHMucXVvdGllbnREZW4gPj0gMzY7XG4gICAgdGhpcy50YWdTdGVwMy50ZXh0Q29udGVudCA9IHMudmFsdmVJbnZlcnRlZCA/ICdWRVJJRlknIDogJ0xPQ0tFRCc7XG4gICAgdGhpcy50YWdTdGVwMy5jbGFzc0xpc3QudG9nZ2xlKCdvaycsIHMucGhhc2UgPT09ICdyZXN1bHRfb2snKTtcbiAgICB0aGlzLmNhcmRTdGVwMy5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBzLnZhbHZlSW52ZXJ0ZWQgJiYgIWJ1c3kpO1xuICAgIHRoaXMuY2FyZFN0ZXAzLmNsYXNzTGlzdC50b2dnbGUoJ2RvbmUnLCBzLnBoYXNlID09PSAncmVzdWx0X29rJyk7XG5cbiAgICAvLyBTdGVwIDQ6IFBvdXIgVHJpZ2dlclxuICAgIHRoaXMuYnRuUG91ci5kaXNhYmxlZCA9IHFMb2NrZWQ7XG4gICAgY29uc3QgZWZmUmF0ZSA9ICh1cGcuZmxvd011bHRpcGxpZXIgLyAocy5pc0NvbGRTeXJ1cCA/IDIuNjUgOiAxLjApKS50b0ZpeGVkKDEpO1xuICAgIHRoaXMucG91clNwZWVkTGJsLnRleHRDb250ZW50ID0gcy5waGFzZSA9PT0gJ3BvdXJpbmcnXG4gICAgICA/IGAke01hdGgucm91bmQocy5wb3VyUHJvZ3Jlc3MgKiAxMDApfSVgXG4gICAgICA6IGAke2VmZlJhdGV9XHUwMEQ3IEZMT1dgO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQ0FuQixzQkFBbUI7OztBQ0VaLFdBQVMsSUFBSSxHQUFXLEdBQW1CO0FBQ2hELFFBQUksSUFBSSxLQUFLLElBQUksS0FBSyxNQUFNLENBQUMsQ0FBQztBQUM5QixRQUFJLElBQUksS0FBSyxJQUFJLEtBQUssTUFBTSxDQUFDLENBQUM7QUFDOUIsV0FBTyxNQUFNLEdBQUc7QUFDZCxZQUFNLElBQUk7QUFDVixVQUFJLElBQUk7QUFDUixVQUFJO0FBQUEsSUFDTjtBQUNBLFdBQU8sS0FBSztBQUFBLEVBQ2Q7QUFFTyxXQUFTLElBQUksR0FBVyxHQUFtQjtBQUNoRCxXQUFPLEtBQUssSUFBSSxJQUFJLENBQUMsSUFBSSxJQUFJLEdBQUcsQ0FBQztBQUFBLEVBQ25DO0FBRU8sV0FBUyxTQUFTLEdBQXVCO0FBQzlDLFVBQU0sSUFBSSxJQUFJLEVBQUUsS0FBSyxFQUFFLEdBQUc7QUFDMUIsV0FBTyxFQUFFLEtBQUssRUFBRSxNQUFNLEdBQUcsS0FBSyxFQUFFLE1BQU0sRUFBRTtBQUFBLEVBQzFDO0FBRU8sV0FBUyxlQUFlLEdBQWEsR0FBc0I7QUFDaEUsV0FBTyxFQUFFLE1BQU0sRUFBRSxRQUFRLEVBQUUsTUFBTSxFQUFFO0FBQUEsRUFDckM7QUFFTyxXQUFTLGdCQUFnQixVQUFvQixTQUdsRDtBQUNBLFVBQU0sTUFBZ0I7QUFBQSxNQUNwQixLQUFLLFNBQVMsTUFBTSxRQUFRO0FBQUEsTUFDNUIsS0FBSyxTQUFTLE1BQU0sUUFBUTtBQUFBLElBQzlCO0FBQ0EsV0FBTyxFQUFFLEtBQUssWUFBWSxTQUFTLEdBQUcsRUFBRTtBQUFBLEVBQzFDO0FBRU8sV0FBUyxpQkFBaUIsV0FBbUIsTUFBYyxNQUF1QjtBQUN2RixXQUFPLGFBQWEsS0FBSyxZQUFZLFNBQVMsS0FBSyxZQUFZLFNBQVM7QUFBQSxFQUMxRTtBQUVPLFdBQVMsY0FBYyxHQUEwQjtBQUN0RCxVQUFNLElBQUksU0FBUyxDQUFDO0FBQ3BCLFVBQU0sUUFBUSxLQUFLLE1BQU0sRUFBRSxNQUFNLEVBQUUsR0FBRztBQUN0QyxVQUFNLFNBQVMsRUFBRSxNQUFNLEVBQUU7QUFDekIsV0FBTyxFQUFFLE9BQU8sUUFBUSxRQUFRLEVBQUUsSUFBSTtBQUFBLEVBQ3hDO0FBRU8sV0FBUyxnQkFBZ0IsR0FBcUI7QUFDbkQsVUFBTSxJQUFJLGNBQWMsQ0FBQztBQUN6QixRQUFJLEVBQUUsV0FBVyxFQUFHLFFBQU8sR0FBRyxFQUFFLEtBQUs7QUFDckMsUUFBSSxFQUFFLFVBQVUsRUFBRyxRQUFPLEdBQUcsRUFBRSxNQUFNLElBQUksRUFBRSxNQUFNO0FBQ2pELFdBQU8sR0FBRyxFQUFFLEtBQUssSUFBSSxFQUFFLE1BQU0sSUFBSSxFQUFFLE1BQU07QUFBQSxFQUMzQztBQUVPLFdBQVMsY0FBYyxHQUFxQjtBQUNqRCxXQUFPLEVBQUUsTUFBTSxJQUFJLEVBQUUsTUFBTSxFQUFFLE1BQU07QUFBQSxFQUNyQztBQVVBLE1BQU0sa0JBQWtDO0FBQUEsSUFDdEMsRUFBRSxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLFNBQVMsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsTUFBTSxFQUFFO0FBQUE7QUFBQSxJQUNyRSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQTtBQUFBLElBQ3JFLEVBQUUsVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxTQUFTLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLE1BQU0sRUFBRTtBQUFBO0FBQUEsSUFDckUsRUFBRSxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLFNBQVMsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsTUFBTSxFQUFFO0FBQUE7QUFBQSxJQUNyRSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQTtBQUFBLElBQ3JFLEVBQUUsVUFBVSxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxTQUFTLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLE1BQU0sRUFBRTtBQUFBO0FBQUEsSUFDckUsRUFBRSxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLFNBQVMsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsTUFBTSxFQUFFO0FBQUE7QUFBQSxJQUNyRSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQTtBQUFBLElBQ3RFLEVBQUUsVUFBVSxFQUFFLEtBQUssSUFBSSxLQUFLLEdBQUcsR0FBRyxTQUFTLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLE1BQU0sRUFBRTtBQUFBO0FBQUEsSUFDdkUsRUFBRSxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLFNBQVMsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsTUFBTSxFQUFFO0FBQUE7QUFBQSxFQUN2RTtBQUdBLGtCQUFnQixDQUFDLElBQUksRUFBRSxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLFNBQVMsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLEdBQUcsTUFBTSxFQUFFO0FBQzNGLGtCQUFnQixDQUFDLElBQUksRUFBRSxVQUFVLEVBQUUsS0FBSyxHQUFHLEtBQUssRUFBRSxHQUFHLFNBQVMsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsTUFBTSxFQUFFO0FBRTFGLE1BQU0sYUFBNkI7QUFBQSxJQUNqQyxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQSxJQUNyRSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQSxJQUNyRSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxFQUFFLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQSxJQUNyRSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUsR0FBRyxNQUFNLEVBQUU7QUFBQSxJQUN0RSxFQUFFLFVBQVUsRUFBRSxLQUFLLEdBQUcsS0FBSyxHQUFHLEdBQUcsU0FBUyxFQUFFLEtBQUssR0FBRyxLQUFLLEVBQUUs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
