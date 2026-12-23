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

  // ../tmp/pf-build-phaser-shim-bQJ3Nh/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-bQJ3Nh/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/ParkScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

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
  var SFX_TRACKS = {
    bgm: "assets/audio/park_theme.mp3",
    click: "assets/audio/click.wav",
    toggle: "assets/audio/toggle.wav",
    laser_lock: "assets/audio/laser_lock.wav",
    ding: "assets/audio/ding.wav",
    confetti: "assets/audio/confetti.wav",
    buzzer: "assets/audio/buzzer.wav",
    vip_siren: "assets/audio/vip_siren.wav",
    unlock: "assets/audio/unlock.wav",
    turnaway: "assets/audio/turnaway.wav"
  };
  var ParkAudio = class {
    manager;
    initStarted = false;
    loadedKeys = /* @__PURE__ */ new Set();
    bgmRequested = false;
    bgmStarted = false;
    constructor() {
      this.manager = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "inequality_gatekeeper_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async init() {
      if (this.initStarted) return;
      this.initStarted = true;
      try {
        const res = await this.manager.load(SFX_TRACKS);
        for (const k of res.loaded) {
          this.loadedKeys.add(k);
        }
        if (this.bgmRequested && !this.bgmStarted && this.loadedKeys.has("bgm")) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.bgmRequested = true;
      try {
        this.manager.unlock();
        if (!this.bgmStarted && this.loadedKeys.has("bgm")) {
          this.bgmStarted = true;
          this.manager.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        }
      } catch {
      }
    }
    play(key, opts) {
      if (!this.loadedKeys.has(key)) return;
      try {
        this.manager.playSfx(key, opts);
      } catch {
      }
    }
    toggleMute() {
      return this.manager.toggleMute();
    }
    isMuted() {
      return this.manager.isMuted();
    }
  };

  // src/levels.ts
  var ATTRACTIONS = [
    {
      id: "coaster",
      name: "Turbo Loop Coaster",
      iconFrame: 0,
      unlockAtWave: 2,
      tagline: "Triple-loop blueprint unlocked!"
    },
    {
      id: "ferris",
      name: "Skyline Ferris Wheel",
      iconFrame: 1,
      unlockAtWave: 4,
      tagline: "Panoramic gondola blueprint unlocked!"
    },
    {
      id: "drop",
      name: "Gravity Drop Tower",
      iconFrame: 2,
      unlockAtWave: 6,
      tagline: "Freefall tower blueprint unlocked!"
    },
    {
      id: "bumper",
      name: "Volt Bumper Arena",
      iconFrame: 3,
      unlockAtWave: 8,
      tagline: "Electric bumper arena unlocked!"
    }
  ];
  function evaluateInequality(value, boundary, circle, ray) {
    if (ray === "right") {
      return circle === "closed" ? value >= boundary : value > boundary;
    }
    return circle === "closed" ? value <= boundary : value < boundary;
  }
  function operatorToParts(op) {
    switch (op) {
      case ">=":
        return { circle: "closed", ray: "right" };
      case ">":
        return { circle: "open", ray: "right" };
      case "<=":
        return { circle: "closed", ray: "left" };
      case "<":
        return { circle: "open", ray: "left" };
    }
  }
  function partsToSymbol(circle, ray) {
    if (ray === "right") return circle === "closed" ? "\u2265" : ">";
    return circle === "closed" ? "\u2264" : "<";
  }
  function diagnoseGateError(rule, actual, triggerRiderValue) {
    const phrase = `"${rule.phrasePrefix} ${rule.boundary} ${rule.unit}"`;
    if (actual.boundary !== rule.boundary) {
      return `Boundary set to ${actual.boundary} ${rule.unit}, but ${phrase} starts at ${rule.boundary} ${rule.unit}!`;
    }
    if (actual.ray !== rule.expectedRay) {
      const dirLabel = rule.expectedRay === "right" ? "RIGHT (\u25B6)" : "LEFT (\u25C0)";
      return `Ray aimed the wrong way! ${phrase} accepts values to the ${dirLabel}.`;
    }
    if (actual.circle !== rule.expectedCircle) {
      const valStr = `${triggerRiderValue ?? rule.boundary} ${rule.unit}`;
      if (rule.expectedCircle === "closed") {
        return `${valStr} IS allowed for ${phrase} \u2014 needs a CLOSED circle (\u25CF)!`;
      }
      return `${valStr} is NOT allowed for ${phrase} \u2014 needs an OPEN circle (\u25CB)!`;
    }
    return `Check the boundary circle and ray for ${phrase}.`;
  }
  var HANDCRAFTED_WAVES = [
    {
      rideIndex: 0,
      metricName: "Height",
      variable: "h",
      unit: "cm",
      phrasePrefix: "At least",
      boundary: 120,
      operator: ">=",
      minTick: 100,
      maxTick: 140,
      tickStep: 5,
      riderValues: [110, 120, 135],
      hasVipRush: false,
      tutorialHint: "Tap 120 on the line \u2022 Pick CLOSED (\u25CF) \u2022 Aim RAY RIGHT (\u25B6) \u2022 Press LOCK GATE!"
    },
    {
      rideIndex: 3,
      metricName: "Weight",
      variable: "w",
      unit: "kg",
      phrasePrefix: "Under",
      boundary: 50,
      operator: "<",
      minTick: 30,
      maxTick: 70,
      tickStep: 5,
      riderValues: [42, 50, 58],
      hasVipRush: false,
      tutorialHint: '"Under 50 kg" excludes 50 \u2014 use an OPEN circle (\u25CB) and aim LEFT (\u25C0)!'
    },
    {
      rideIndex: 1,
      metricName: "Height",
      variable: "h",
      unit: "cm",
      phrasePrefix: "Over",
      boundary: 115,
      operator: ">",
      minTick: 95,
      maxTick: 135,
      tickStep: 5,
      riderValues: [115, 128, 105],
      hasVipRush: true
    },
    {
      rideIndex: 2,
      metricName: "Height",
      variable: "h",
      unit: "cm",
      phrasePrefix: "No more than",
      boundary: 140,
      operator: "<=",
      minTick: 120,
      maxTick: 160,
      tickStep: 5,
      riderValues: [130, 140, 152],
      hasVipRush: false
    },
    {
      rideIndex: 0,
      metricName: "Weight",
      variable: "w",
      unit: "kg",
      phrasePrefix: "At most",
      boundary: 80,
      operator: "<=",
      minTick: 60,
      maxTick: 100,
      tickStep: 5,
      riderValues: [72, 80, 92],
      hasVipRush: true
    },
    {
      rideIndex: 2,
      metricName: "Height",
      variable: "h",
      unit: "cm",
      phrasePrefix: "Greater than",
      boundary: 125,
      operator: ">",
      minTick: 105,
      maxTick: 145,
      tickStep: 5,
      riderValues: [120, 125, 138],
      hasVipRush: false
    },
    {
      rideIndex: 1,
      metricName: "Weight",
      variable: "w",
      unit: "kg",
      phrasePrefix: "Minimum",
      boundary: 45,
      operator: ">=",
      minTick: 25,
      maxTick: 65,
      tickStep: 5,
      riderValues: [38, 45, 56],
      hasVipRush: true
    },
    {
      rideIndex: 3,
      metricName: "Height",
      variable: "h",
      unit: "cm",
      phrasePrefix: "Less than",
      boundary: 130,
      operator: "<",
      minTick: 110,
      maxTick: 150,
      tickStep: 5,
      riderValues: [118, 130, 142],
      hasVipRush: true
    }
  ];
  var PHRASES_BY_OP = {
    ">=": {
      height: ["At least", "Minimum", "No less than"],
      weight: ["At least", "Minimum", "No less than"]
    },
    ">": {
      height: ["Over", "Greater than", "Taller than"],
      weight: ["Over", "Greater than", "More than"]
    },
    "<=": {
      height: ["At most", "No more than", "Maximum"],
      weight: ["At most", "No more than", "Maximum"]
    },
    "<": {
      height: ["Under", "Less than", "Shorter than"],
      weight: ["Under", "Less than", "Below"]
    }
  };
  function buildRiderSpecs(values, metric, hasVipRush) {
    return values.map((val, idx) => {
      const isVip = hasVipRush && idx === 0;
      const kind = isVip ? "vip" : metric === "Height" ? val < 125 ? "kid" : "adult" : val < 50 ? "kid" : "adult";
      return { value: val, kind, isVip };
    });
  }
  function getWaveRule(waveNumber) {
    if (waveNumber <= HANDCRAFTED_WAVES.length) {
      const t = HANDCRAFTED_WAVES[waveNumber - 1];
      const parts2 = operatorToParts(t.operator);
      return {
        waveNumber,
        rideIndex: t.rideIndex,
        metricName: t.metricName,
        variable: t.variable,
        unit: t.unit,
        phrasePrefix: t.phrasePrefix,
        boundary: t.boundary,
        operator: t.operator,
        expectedCircle: parts2.circle,
        expectedRay: parts2.ray,
        minTick: t.minTick,
        maxTick: t.maxTick,
        tickStep: t.tickStep,
        riders: buildRiderSpecs(t.riderValues, t.metricName, t.hasVipRush),
        hasVipRush: t.hasVipRush,
        tutorialHint: t.tutorialHint
      };
    }
    const ops = [">=", "<", ">", "<="];
    const op = ops[(waveNumber * 3 + 1) % ops.length];
    const isHeight = waveNumber % 2 === 1;
    const tickStep = 5;
    const baseBoundary = isHeight ? 105 + waveNumber * 7 % 8 * 5 : 40 + waveNumber * 5 % 9 * 5;
    const minTick = baseBoundary - 20;
    const maxTick = baseBoundary + 20;
    const phrases = PHRASES_BY_OP[op][isHeight ? "height" : "weight"];
    const phrasePrefix = phrases[waveNumber % phrases.length];
    const parts = operatorToParts(op);
    const hasVipRush = waveNumber % 2 === 0;
    const riderValues = [
      baseBoundary,
      baseBoundary - 12,
      baseBoundary + 11
    ];
    const rot = waveNumber % 3;
    const rotated = [...riderValues.slice(rot), ...riderValues.slice(0, rot)];
    return {
      waveNumber,
      rideIndex: (waveNumber - 1) % ATTRACTIONS.length,
      metricName: isHeight ? "Height" : "Weight",
      variable: isHeight ? "h" : "w",
      unit: isHeight ? "cm" : "kg",
      phrasePrefix,
      boundary: baseBoundary,
      operator: op,
      expectedCircle: parts.circle,
      expectedRay: parts.ray,
      minTick,
      maxTick,
      tickStep,
      riders: buildRiderSpecs(rotated, isHeight ? "Height" : "Weight", hasVipRush),
      hasVipRush
    };
  }

  // src/hud.ts
  var ParkHud = class {
    constructor(cb) {
      this.cb = cb;
      this.btnStart.addEventListener("click", () => this.cb.onStart());
      this.btnRestart.addEventListener("click", () => this.cb.onRestart());
      this.btnCircle.addEventListener("click", () => this.cb.onToggleCircle());
      this.btnRay.addEventListener("click", () => this.cb.onToggleRay());
      this.btnLock.addEventListener("click", () => this.cb.onLockGate());
      this.btnMute.addEventListener("click", () => {
        const muted = this.cb.onToggleMute();
        this.setMuteIcon(muted);
      });
      const handlePointer = (clientX) => {
        if (!this.currentRule) return;
        const rect = this.nlWrap.getBoundingClientRect();
        if (rect.width <= 0) return;
        const padFrac = 44 / 880;
        const usableLeft = rect.left + rect.width * padFrac;
        const usableWidth = rect.width * (1 - 2 * padFrac);
        const t = Math.max(0, Math.min(1, (clientX - usableLeft) / usableWidth));
        const { minTick, maxTick, tickStep } = this.currentRule;
        const raw = minTick + t * (maxTick - minTick);
        const snapped = Math.round(raw / tickStep) * tickStep;
        const clamped = Math.max(minTick, Math.min(maxTick, snapped));
        this.cb.onSetBoundary(clamped);
      };
      this.nlWrap.addEventListener("pointerdown", (e) => {
        this.dragging = true;
        this.nlWrap.setPointerCapture(e.pointerId);
        handlePointer(e.clientX);
      });
      this.nlWrap.addEventListener("pointermove", (e) => {
        if (!this.dragging) return;
        handlePointer(e.clientX);
      });
      const endDrag = () => {
        this.dragging = false;
      };
      this.nlWrap.addEventListener("pointerup", endDrag);
      this.nlWrap.addEventListener("pointercancel", endDrag);
    }
    cb;
    hudLayer = document.getElementById("hud-layer");
    titleOverlay = document.getElementById("title-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    btnStart = document.getElementById("btn-start");
    btnRestart = document.getElementById("btn-restart");
    btnMute = document.getElementById("btn-mute");
    btnCircle = document.getElementById("btn-circle");
    btnCircleIcon = document.getElementById("btn-circle-icon");
    btnCircleLabel = document.getElementById("btn-circle-label");
    btnRay = document.getElementById("btn-ray");
    btnRayLabel = document.getElementById("btn-ray-label");
    btnLock = document.getElementById("btn-lock");
    hudWave = document.getElementById("hud-wave");
    hudScore = document.getElementById("hud-score");
    hudLives = document.getElementById("hud-lives");
    hudBlueprints = document.getElementById("hud-blueprints");
    ruleRideSprite = document.getElementById("rule-ride-sprite");
    ruleRideName = document.getElementById("rule-ride-name");
    rulePrompt = document.getElementById("rule-prompt");
    exprBadge = document.getElementById("expr-badge");
    consoleDeck = document.getElementById("console-deck");
    bannerTutorial = document.getElementById("banner-tutorial");
    bannerVip = document.getElementById("banner-vip");
    bannerFeedback = document.getElementById("banner-feedback");
    bannerUnlock = document.getElementById("banner-unlock");
    overKicker = document.getElementById("over-kicker");
    overTitle = document.getElementById("over-title");
    overDesc = document.getElementById("over-desc");
    overScore = document.getElementById("over-score");
    overBest = document.getElementById("over-best");
    overBlueprints = document.getElementById("over-blueprints");
    nlWrap = document.getElementById("numberline-wrap");
    nlSvg = document.getElementById("numberline-svg");
    dragging = false;
    currentRule = null;
    feedbackTimer = null;
    unlockTimer = null;
    setReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "START SHIFT!";
    }
    setMuteIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.gameoverOverlay.classList.add("hidden");
      this.hudLayer.classList.add("hidden");
    }
    showPlaying() {
      this.titleOverlay.classList.add("hidden");
      this.gameoverOverlay.classList.add("hidden");
      this.hudLayer.classList.remove("hidden");
    }
    showGameOver(score, highScore, blueprints, wave) {
      this.titleOverlay.classList.add("hidden");
      this.hudLayer.classList.add("hidden");
      this.gameoverOverlay.classList.remove("hidden");
      const wonAll = blueprints >= ATTRACTIONS.length;
      this.overKicker.textContent = wonAll ? "Master Park Inspector!" : `Reached Wave ${wave}`;
      this.overTitle.textContent = wonAll ? "ALL BLUEPRINTS UNLOCKED!" : "SAFETY SHIFT COMPLETE!";
      this.overDesc.textContent = wonAll ? "Incredible inequality mastery! Every wild attraction is open and safe for riders!" : "Nice work calibrating the laser turnstiles. Ready for another shift?";
      this.overScore.textContent = String(score);
      this.overBest.textContent = String(Math.max(score, highScore));
      this.overBlueprints.textContent = `${blueprints}/${ATTRACTIONS.length}`;
    }
    showFeedback(message, kind, durationMs = 2600) {
      if (this.feedbackTimer !== null) window.clearTimeout(this.feedbackTimer);
      this.bannerFeedback.textContent = message;
      this.bannerFeedback.className = `banner-pill visible ${kind === "error" ? "banner-error" : "banner-success"}`;
      if (kind === "error") {
        this.consoleDeck.classList.add("error-flash");
        window.setTimeout(() => this.consoleDeck.classList.remove("error-flash"), 450);
      }
      this.feedbackTimer = window.setTimeout(() => {
        this.bannerFeedback.className = "banner-pill";
        this.feedbackTimer = null;
      }, durationMs);
    }
    clearFeedback() {
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
        this.feedbackTimer = null;
      }
      this.bannerFeedback.className = "banner-pill";
    }
    showUnlockBanner(rideName, tagline) {
      if (this.unlockTimer !== null) window.clearTimeout(this.unlockTimer);
      this.bannerUnlock.textContent = `\u2605 NEW ATTRACTION: ${rideName} \u2014 ${tagline}`;
      this.bannerUnlock.className = "banner-pill visible banner-unlock";
      this.unlockTimer = window.setTimeout(() => {
        this.bannerUnlock.className = "banner-pill";
        this.unlockTimer = null;
      }, 3400);
    }
    setVipBanner(visible) {
      this.bannerVip.classList.toggle("visible", visible);
    }
    syncState(state, rule) {
      this.currentRule = rule;
      this.hudWave.textContent = String(state.wave);
      this.hudScore.textContent = String(state.score);
      this.hudLives.textContent = "\u2764\uFE0F".repeat(Math.max(0, state.lives)) + "\u{1F5A4}".repeat(Math.max(0, 3 - state.lives));
      this.hudBlueprints.textContent = `${state.blueprints}/${ATTRACTIONS.length}`;
      const ride = ATTRACTIONS[rule.rideIndex % ATTRACTIONS.length];
      const isCompact = window.innerHeight <= 460;
      const iconW = isCompact ? 56 : 76;
      this.ruleRideSprite.style.transform = `translateX(-${ride.iconFrame * iconW}px)`;
      this.ruleRideName.textContent = `${ride.name.toUpperCase()} \u2022 ${rule.metricName.toUpperCase()} RULE`;
      this.rulePrompt.innerHTML = `${rule.phrasePrefix} <span class="highlight">${rule.boundary} ${rule.unit}</span>`;
      if (rule.tutorialHint && state.phase === "configuring") {
        this.bannerTutorial.textContent = rule.tutorialHint;
        this.bannerTutorial.classList.add("visible");
      } else {
        this.bannerTutorial.classList.remove("visible");
      }
      const sym = partsToSymbol(state.gate.circle, state.gate.ray);
      this.exprBadge.textContent = `${rule.variable} ${sym} ${state.gate.boundary}`;
      const isClosed = state.gate.circle === "closed";
      this.btnCircleIcon.className = `circle-icon ${isClosed ? "closed" : "open"}`;
      this.btnCircleLabel.textContent = isClosed ? "CLOSED (\u2264 / \u2265)" : "OPEN (< / >)";
      this.btnCircle.classList.toggle("active", isClosed);
      const isRight = state.gate.ray === "right";
      this.btnRayLabel.textContent = isRight ? "RAY RIGHT \u25B6" : "\u25C0 RAY LEFT";
      this.btnRay.classList.toggle("active", isRight);
      const editable = state.phase === "configuring" && !state.gate.locked;
      this.btnCircle.disabled = !editable;
      this.btnRay.disabled = !editable;
      this.btnLock.disabled = !editable;
      this.btnLock.textContent = state.gate.locked ? "GATE LOCKED \u2713" : "LOCK GATE";
      this.consoleDeck.classList.toggle("locked", state.gate.locked);
      this.renderNumberLine(rule, state.gate.boundary, state.gate.circle, state.gate.ray, state.gate.locked);
    }
    renderNumberLine(rule, boundary, circle, ray, locked) {
      const W = 880;
      const padX = 44;
      const y = 30;
      const usable = W - padX * 2;
      const { minTick, maxTick, tickStep } = rule;
      const span = Math.max(1, maxTick - minTick);
      const valToX = (v) => padX + (v - minTick) / span * usable;
      const bx = valToX(boundary);
      const rayColor = locked ? "#10b981" : "#22d3ee";
      const rayGlow = locked ? "rgba(16, 185, 129, 0.45)" : "rgba(34, 211, 238, 0.45)";
      let ticksSvg = "";
      for (let v = minTick; v <= maxTick; v += tickStep) {
        const tx = valToX(v);
        const isSelected = v === boundary;
        ticksSvg += `
        <line x1="${tx}" y1="${y - 9}" x2="${tx}" y2="${y + 9}" stroke="${isSelected ? "#fde047" : "#7dd3fc"}" stroke-width="${isSelected ? 3 : 2}" stroke-linecap="round" />
        <text x="${tx}" y="${y + 29}" text-anchor="middle" fill="${isSelected ? "#fde047" : "#e0f2fe"}" font-family="VarelaRound, sans-serif" font-size="${isSelected ? 17 : 15}" font-weight="700">${v}</text>
      `;
      }
      const rayStartX = bx;
      const rayEndX = ray === "right" ? W - 14 : 14;
      const arrowPts = ray === "right" ? `${W - 8},${y} ${W - 24},${y - 10} ${W - 24},${y + 10}` : `8,${y} 24,${y - 10} 24,${y + 10}`;
      const circleFill = circle === "closed" ? rayColor : "#0c2444";
      this.nlSvg.innerHTML = `
      <!-- Base blueprint axis -->
      <line x1="20" y1="${y}" x2="${W - 20}" y2="${y}" stroke="#38bdf8" stroke-opacity="0.45" stroke-width="5" stroke-linecap="round" />
      <polygon points="10,${y} 22,${y - 6} 22,${y + 6}" fill="#38bdf8" fill-opacity="0.55" />
      <polygon points="${W - 10},${y} ${W - 22},${y - 6} ${W - 22},${y + 6}" fill="#38bdf8" fill-opacity="0.55" />

      <!-- Glowing Laser Acceptance Ray -->
      <line x1="${rayStartX}" y1="${y}" x2="${rayEndX}" y2="${y}" stroke="${rayGlow}" stroke-width="18" stroke-linecap="round" />
      <line x1="${rayStartX}" y1="${y}" x2="${rayEndX}" y2="${y}" stroke="${rayColor}" stroke-width="7" stroke-linecap="round" />
      <polygon points="${arrowPts}" fill="${rayColor}" />

      <!-- Ticks & labels -->
      ${ticksSvg}

      <!-- Boundary Ring (Open vs Closed) -->
      <circle cx="${bx}" cy="${y}" r="14" fill="${circleFill}" stroke="#fef08a" stroke-width="4.5" />
      ${circle === "open" ? `<circle cx="${bx}" cy="${y}" r="9" fill="#0c2444" stroke="${rayColor}" stroke-width="2.5" />` : ""}
    `;
    }
  };

  // src/storage.ts
  var STORAGE_KEY = "inequality_gatekeeper_progress";
  var DEFAULT_PROGRESS = {
    schemaVersion: 1,
    highScore: 0,
    bestWave: 1,
    unlockedBlueprints: 0
  };
  async function loadProgress() {
    try {
      const raw = await loadState(STORAGE_KEY, DEFAULT_PROGRESS);
      if (!raw || typeof raw !== "object") return { ...DEFAULT_PROGRESS };
      return {
        schemaVersion: 1,
        highScore: Number.isFinite(raw.highScore) ? Math.max(0, Number(raw.highScore)) : 0,
        bestWave: Number.isFinite(raw.bestWave) ? Math.max(1, Number(raw.bestWave)) : 1,
        unlockedBlueprints: Number.isFinite(raw.unlockedBlueprints) ? Math.max(0, Math.min(4, Number(raw.unlockedBlueprints))) : 0
      };
    } catch {
      return { ...DEFAULT_PROGRESS };
    }
  }
  async function saveProgress(next) {
    try {
      await saveState(STORAGE_KEY, next);
    } catch {
    }
  }

  // src/scenes/ParkScene.ts
  var DEFAULT_ANIM_META = {
    origin: [0.5, 0.94],
    cycleSeconds: 0.7,
    strideHeights: 0.9
  };
  var ParkScene = class extends import_phaser.default.Scene {
    audio = new ParkAudio();
    hud;
    screen = "title";
    phase = "configuring";
    score = 0;
    lives = 3;
    wave = 1;
    blueprints = 0;
    streak = 0;
    progress = { ...DEFAULT_PROGRESS };
    currentRule = getWaveRule(1);
    gate = {
      boundary: 110,
      circle: "open",
      ray: "left",
      locked: false
    };
    // World display objects
    bg;
    gateSprite;
    engineerSprite;
    laserGfx;
    unlockedBadges = [];
    activeRiders = [];
    riderQueue = [];
    spawnTimer = 0;
    phaseTimer = 0;
    laserPulse = 0;
    laserColorMode = "idle";
    confetti = [];
    animMetas = /* @__PURE__ */ new Map();
    hasPackedAnims = /* @__PURE__ */ new Set();
    // Layout coordinates
    groundY = 500;
    gateX = 820;
    engineerX = 980;
    worldScale = 1;
    boundKeyHandler;
    resizeHandler;
    constructor() {
      super({ key: "ParkScene" });
    }
    preload() {
      this.load.image("park_backdrop", "assets/backgrounds/park_backdrop.png");
      this.load.image("turnstile_gate", "assets/sprites/turnstile_gate.png");
      this.load.spritesheet("ride_icons", "assets/sprites/ride_icons_4x1.png", {
        frameWidth: 512,
        frameHeight: 512
      });
      this.load.image("engineer_static", "assets/engineer_idle.png");
      this.load.image("rider_kid_static", "assets/rider_kid_idle.png");
      this.load.image("rider_adult_static", "assets/rider_adult_idle.png");
      this.load.image("rider_vip_static", "assets/rider_vip_idle.png");
      const animKeys = [
        "engineer_idle",
        "engineer_calibrate",
        "rider_kid_walk",
        "rider_adult_walk",
        "rider_vip_run"
      ];
      for (const key of animKeys) {
        this.load.pack(`${key}_pack`, `assets/${key}/pack.json`);
      }
    }
    init() {
      this.activeRiders = [];
      this.riderQueue = [];
      this.confetti = [];
      this.unlockedBadges = [];
      this.spawnTimer = 0;
      this.phaseTimer = 0;
      this.laserPulse = 0;
      this.laserColorMode = "idle";
    }
    create() {
      this.audio.init();
      this.parseAnimMetas();
      this.bg = this.add.image(0, 0, "park_backdrop").setOrigin(0.5, 0.5).setDepth(0);
      this.laserGfx = this.add.graphics().setDepth(15);
      this.gateSprite = this.add.image(0, 0, "turnstile_gate").setOrigin(0.5, 0.96).setDepth(12);
      const engAnim = this.hasPackedAnims.has("engineer_idle") ? "engineer_idle" : null;
      this.engineerSprite = this.add.sprite(0, 0, engAnim ? "engineer_idle__f000" : "engineer_static").setDepth(14);
      if (engAnim) {
        const meta = this.getAnimMeta("engineer_idle");
        this.engineerSprite.setOrigin(meta.origin[0], meta.origin[1]);
        this.engineerSprite.play("engineer_idle");
      } else {
        this.engineerSprite.setOrigin(0.5, 1);
      }
      if (!this.hud) {
        this.hud = new ParkHud({
          onStart: () => this.startGame(),
          onRestart: () => this.startGame(),
          onSetBoundary: (val) => this.setBoundary(val),
          onToggleCircle: () => this.toggleCircle(),
          onToggleRay: () => this.toggleRay(),
          onLockGate: () => this.lockGate(),
          onToggleMute: () => this.audio.toggleMute()
        });
      }
      this.hud.setMuteIcon(this.audio.isMuted());
      loadProgress().then((p) => {
        this.progress = p;
      });
      this.layoutWorld(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layoutWorld(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.boundKeyHandler = (e) => this.onKeyDown(e);
      window.addEventListener("keydown", this.boundKeyHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) this.scale.off("resize", this.resizeHandler);
        if (this.boundKeyHandler) window.removeEventListener("keydown", this.boundKeyHandler);
        this.activeRiders = [];
        this.confetti = [];
        this.unlockedBadges = [];
      });
      this.screen = "title";
      this.hud.showTitle();
      this.hud.setReady();
      this.rebuildUnlockedSkyline();
    }
    parseAnimMetas() {
      const animKeys = [
        "engineer_idle",
        "engineer_calibrate",
        "rider_kid_walk",
        "rider_adult_walk",
        "rider_vip_run"
      ];
      for (const key of animKeys) {
        if (this.anims.exists(key)) {
          this.hasPackedAnims.add(key);
        }
        const data = this.cache.json.get(`${key}__anims`);
        if (data) {
          this.animMetas.set(key, {
            origin: Array.isArray(data.origin) ? data.origin : DEFAULT_ANIM_META.origin,
            cycleSeconds: typeof data.cycleSeconds === "number" ? data.cycleSeconds : DEFAULT_ANIM_META.cycleSeconds,
            strideHeights: typeof data.strideHeights === "number" ? data.strideHeights : DEFAULT_ANIM_META.strideHeights
          });
        }
      }
    }
    getAnimMeta(key) {
      return this.animMetas.get(key) ?? DEFAULT_ANIM_META;
    }
    layoutWorld(w, h) {
      if (!this.bg || !this.gateSprite || !this.engineerSprite) return;
      const bgTexW = this.bg.width || 2048;
      const bgTexH = this.bg.height || 1024;
      const coverScale = Math.max(w / bgTexW, h / bgTexH);
      this.bg.setPosition(w * 0.5, h * 0.46).setScale(coverScale);
      const isCompact = h <= 460;
      this.groundY = isCompact ? h * 0.7 : h * 0.76;
      this.worldScale = import_phaser.default.Math.Clamp(h / 720, 0.58, 1.15);
      this.gateX = w * 0.66;
      this.engineerX = Math.min(w - 58 * this.worldScale, this.gateX + 145 * this.worldScale);
      this.gateSprite.setPosition(this.gateX, this.groundY + 6 * this.worldScale);
      this.gateSprite.setScale(0.56 * this.worldScale);
      this.engineerSprite.setPosition(this.engineerX, this.groundY);
      this.engineerSprite.setScale(this.worldScale);
      for (const r of this.activeRiders) {
        r.sprite.setY(this.groundY);
        r.sprite.setScale(this.worldScale);
      }
      this.layoutUnlockedSkyline(w, h);
    }
    rebuildUnlockedSkyline() {
      for (const c of this.unlockedBadges) c.destroy();
      this.unlockedBadges = [];
      const count = Math.min(this.blueprints, ATTRACTIONS.length);
      for (let i = 0; i < count; i++) {
        const ride = ATTRACTIONS[i];
        const container = this.add.container(0, 0).setDepth(6);
        const plate = this.add.circle(0, 0, 34, 1061468, 0.85).setStrokeStyle(3, 16498468);
        const icon = this.add.image(0, 0, "ride_icons", ride.iconFrame).setScale(0.115);
        container.add([plate, icon]);
        this.unlockedBadges.push(container);
      }
      this.layoutUnlockedSkyline(this.scale.width, this.scale.height);
    }
    layoutUnlockedSkyline(w, h) {
      const startY = h <= 460 ? 64 : 96;
      const spacing = h <= 460 ? 54 : 74;
      const startX = 48;
      const s = h <= 460 ? 0.72 : 0.95;
      this.unlockedBadges.forEach((c, idx) => {
        c.setPosition(startX + idx * spacing, startY).setScale(s);
      });
    }
    startGame() {
      if (!this.hud) return;
      this.audio.unlockAndStartBgm();
      this.audio.play("laser_lock");
      this.screen = "playing";
      this.score = 0;
      this.lives = 3;
      this.wave = 1;
      this.blueprints = 0;
      this.streak = 0;
      this.clearActiveRiders();
      this.rebuildUnlockedSkyline();
      this.hud.showPlaying();
      this.hud.clearFeedback();
      this.startWave(1);
    }
    startWave(waveNum) {
      this.wave = waveNum;
      this.currentRule = getWaveRule(waveNum);
      this.phase = "configuring";
      this.laserColorMode = "idle";
      this.clearActiveRiders();
      this.riderQueue = [];
      this.spawnTimer = 0;
      this.phaseTimer = 0;
      const midTick = Math.round((this.currentRule.minTick + this.currentRule.maxTick) * 0.5 / this.currentRule.tickStep) * this.currentRule.tickStep;
      const startBoundary = midTick === this.currentRule.boundary ? Math.max(this.currentRule.minTick, midTick - this.currentRule.tickStep * 2) : midTick;
      this.gate = {
        boundary: startBoundary,
        circle: this.currentRule.expectedCircle === "closed" ? "open" : "closed",
        ray: this.currentRule.expectedRay === "right" ? "left" : "right",
        locked: false
      };
      if (this.currentRule.hasVipRush && this.currentRule.riders.length > 0) {
        const vipSpec = this.currentRule.riders[0];
        this.riderQueue = this.currentRule.riders.slice(1);
        this.spawnRider(vipSpec, true);
        this.hud.setVipBanner(true);
        this.audio.play("vip_siren");
      } else {
        this.hud.setVipBanner(false);
      }
      this.syncHud();
    }
    setBoundary(val) {
      if (!this.hud || this.screen !== "playing" || this.phase !== "configuring" || this.gate.locked) return;
      const clamped = Math.max(this.currentRule.minTick, Math.min(this.currentRule.maxTick, val));
      if (clamped !== this.gate.boundary) {
        this.gate.boundary = clamped;
        this.audio.play("click", { jitter: 0.05 });
        this.syncHud();
      }
    }
    setGateDirect(boundary, circle, ray) {
      if (!this.hud || this.screen !== "playing" || this.phase !== "configuring" || this.gate.locked) return;
      this.gate.boundary = Math.max(this.currentRule.minTick, Math.min(this.currentRule.maxTick, boundary));
      this.gate.circle = circle;
      this.gate.ray = ray;
      this.syncHud();
    }
    toggleCircle() {
      if (!this.hud || this.screen !== "playing" || this.phase !== "configuring" || this.gate.locked) return;
      this.gate.circle = this.gate.circle === "closed" ? "open" : "closed";
      this.audio.play("toggle", { rate: this.gate.circle === "closed" ? 1.08 : 0.92 });
      this.syncHud();
    }
    toggleRay() {
      if (!this.hud || this.screen !== "playing" || this.phase !== "configuring" || this.gate.locked) return;
      this.gate.ray = this.gate.ray === "right" ? "left" : "right";
      this.audio.play("toggle", { rate: this.gate.ray === "right" ? 1.12 : 0.88 });
      this.syncHud();
    }
    lockGate() {
      if (!this.hud || this.screen !== "playing" || this.phase !== "configuring" || this.gate.locked) return;
      this.gate.locked = true;
      this.phase = "testing";
      this.laserColorMode = "locked";
      this.hud.setVipBanner(false);
      this.audio.play("laser_lock");
      this.playEngineerCalibrate();
      if (!this.currentRule.hasVipRush) {
        this.riderQueue = [...this.currentRule.riders];
        this.spawnTimer = 0.05;
      } else {
        this.spawnTimer = 1.05;
      }
      this.syncHud();
    }
    playEngineerCalibrate() {
      if (this.hasPackedAnims.has("engineer_calibrate")) {
        const meta = this.getAnimMeta("engineer_calibrate");
        this.engineerSprite.setOrigin(meta.origin[0], meta.origin[1]);
        this.engineerSprite.play("engineer_calibrate");
        this.engineerSprite.once(import_phaser.default.Animations.Events.ANIMATION_COMPLETE, () => {
          if (this.hasPackedAnims.has("engineer_idle") && this.engineerSprite.active) {
            const idleMeta = this.getAnimMeta("engineer_idle");
            this.engineerSprite.setOrigin(idleMeta.origin[0], idleMeta.origin[1]);
            this.engineerSprite.play("engineer_idle");
          }
        });
      }
    }
    spawnRider(spec, isVipRush) {
      const animKey = spec.kind === "vip" ? "rider_vip_run" : spec.kind === "kid" ? "rider_kid_walk" : "rider_adult_walk";
      const staticKey = spec.kind === "vip" ? "rider_vip_static" : spec.kind === "kid" ? "rider_kid_static" : "rider_adult_static";
      const startX = -55;
      const useAnim = this.hasPackedAnims.has(animKey);
      const sprite = this.add.sprite(startX, this.groundY, useAnim ? `${animKey}__f000` : staticKey).setDepth(13).setScale(this.worldScale);
      const distToGate = Math.max(360, this.gateX - startX);
      const speed = isVipRush ? distToGate / 5.8 : spec.kind === "vip" ? 245 * this.worldScale : 165 * this.worldScale;
      if (useAnim) {
        const meta = this.getAnimMeta(animKey);
        sprite.setOrigin(meta.origin[0], meta.origin[1]);
        sprite.play(animKey);
        const bodyH = (spec.kind === "kid" ? 135 : 162) * this.worldScale;
        const rate = import_phaser.default.Math.Clamp(speed * meta.cycleSeconds / (meta.strideHeights * bodyH), 0.65, 1.9);
        sprite.anims.timeScale = rate;
      } else {
        sprite.setOrigin(0.5, 1);
      }
      const badgeContainer = this.add.container(startX, this.groundY - 175 * this.worldScale).setDepth(18);
      const bgColor = spec.isVip ? 8266446 : 1061468;
      const borderColor = spec.isVip ? 16638023 : 3718648;
      const labelText = `${spec.isVip ? "\u26A1 " : ""}${spec.value} ${this.currentRule.unit}`;
      const pillW = Math.max(82, labelText.length * 10 + 22);
      const pillBg = this.add.rectangle(0, 0, pillW, 30, bgColor, 0.94).setStrokeStyle(2.5, borderColor);
      const txt = this.add.text(0, 0, labelText, {
        fontFamily: "VarelaRound, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: spec.isVip ? "#fef08a" : "#ffffff"
      }).setOrigin(0.5, 0.5);
      badgeContainer.add([pillBg, txt]);
      this.activeRiders.push({
        spec,
        sprite,
        badgeContainer,
        speed,
        state: "approaching",
        evaluated: false,
        isVipRush,
        animKey
      });
    }
    clearActiveRiders() {
      for (const r of this.activeRiders) {
        r.sprite.destroy();
        r.badgeContainer.destroy();
      }
      this.activeRiders = [];
    }
    onKeyDown(e) {
      if (e.code === "KeyM") {
        const muted = this.audio.toggleMute();
        this.hud.setMuteIcon(muted);
        return;
      }
      if (this.screen === "title" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen === "gameover" && (e.code === "Space" || e.code === "Enter")) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== "playing" || this.phase !== "configuring" || this.gate.locked) return;
      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        e.preventDefault();
        this.setBoundary(this.gate.boundary - this.currentRule.tickStep);
      } else if (e.code === "ArrowRight" || e.code === "KeyD") {
        e.preventDefault();
        this.setBoundary(this.gate.boundary + this.currentRule.tickStep);
      } else if (e.code === "ArrowUp" || e.code === "KeyW" || e.code === "KeyC" || e.code === "KeyO") {
        e.preventDefault();
        this.toggleCircle();
      } else if (e.code === "ArrowDown" || e.code === "KeyS" || e.code === "KeyQ" || e.code === "KeyE") {
        e.preventDefault();
        this.toggleRay();
      } else if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        this.lockGate();
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.laserPulse += dt * 4.5;
      this.drawLaserBeam();
      this.updateConfetti(dt);
      if (this.screen !== "playing") return;
      if (this.phase === "testing" && this.riderQueue.length > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          const next = this.riderQueue.shift();
          this.spawnRider(next, false);
          this.spawnTimer = 1.15;
        }
      }
      let waveErrorTriggered = false;
      for (let i = this.activeRiders.length - 1; i >= 0; i--) {
        const r = this.activeRiders[i];
        const headOffset = (r.spec.kind === "kid" ? 148 : 178) * this.worldScale;
        if (r.state === "approaching") {
          r.sprite.x += r.speed * dt;
          if (r.sprite.x >= this.gateX - 24 * this.worldScale && !r.evaluated) {
            r.evaluated = true;
            if (!this.gate.locked) {
              this.gate.locked = true;
              this.phase = "testing";
              this.laserColorMode = "locked";
              this.hud.setVipBanner(false);
              this.syncHud();
            }
            const expectedAllowed = evaluateInequality(
              r.spec.value,
              this.currentRule.boundary,
              this.currentRule.expectedCircle,
              this.currentRule.expectedRay
            );
            const playerAllowed = evaluateInequality(
              r.spec.value,
              this.gate.boundary,
              this.gate.circle,
              this.gate.ray
            );
            if (expectedAllowed === playerAllowed) {
              const pts = r.spec.isVip ? 250 : 100;
              this.score += pts;
              this.streak += 1;
              if (expectedAllowed) {
                r.state = "passed";
                this.audio.play("ding");
                this.audio.play("confetti", { volume: 0.55 });
                this.spawnConfetti(this.gateX, this.groundY - 95 * this.worldScale, r.spec.isVip ? 26 : 16);
                this.spawnFloatingText(
                  this.gateX,
                  this.groundY - 155 * this.worldScale,
                  r.spec.isVip ? `V.I.P. PASS! +${pts}` : `SAFE PASS! +${pts}`,
                  "#10b981"
                );
              } else {
                r.state = "turned_away";
                r.sprite.setFlipX(true);
                this.audio.play("turnaway");
                this.spawnFloatingText(
                  this.gateX,
                  this.groundY - 155 * this.worldScale,
                  `BLOCKED! +${pts}`,
                  "#38bdf8"
                );
              }
              this.syncHud();
            } else {
              r.state = "error_stop";
              waveErrorTriggered = true;
              this.handleGateViolation(r.spec.value, playerAllowed);
              break;
            }
          }
        } else if (r.state === "passed") {
          r.sprite.x += r.speed * 1.15 * dt;
        } else if (r.state === "turned_away") {
          r.sprite.x -= r.speed * 1.1 * dt;
        }
        r.badgeContainer.setPosition(r.sprite.x, this.groundY - headOffset);
        if (r.state === "passed" && r.sprite.x > this.scale.width + 80 || r.state === "turned_away" && r.sprite.x < -90) {
          r.sprite.destroy();
          r.badgeContainer.destroy();
          this.activeRiders.splice(i, 1);
        }
      }
      if (waveErrorTriggered) return;
      if (this.phase === "testing" && this.riderQueue.length === 0 && this.activeRiders.length === 0) {
        this.completeWave();
      }
      if (this.phase === "feedback") {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          if (this.lives <= 0) {
            this.triggerGameOver();
          } else {
            this.startWave(this.wave);
          }
        }
      } else if (this.phase === "transition") {
        this.phaseTimer -= dt;
        if (this.phaseTimer <= 0) {
          this.startWave(this.wave + 1);
        }
      }
    }
    handleGateViolation(riderValue, playerAllowed) {
      this.phase = "feedback";
      this.phaseTimer = 2.4;
      this.laserColorMode = "error";
      this.lives = Math.max(0, this.lives - 1);
      this.streak = 0;
      this.riderQueue = [];
      this.audio.play("buzzer");
      this.cameras.main.shake(200, 8e-3);
      const headline = playerAllowed ? "UNSAFE RIDER ADMITTED!" : "VALID RIDER BLOCKED!";
      this.spawnFloatingText(this.gateX, this.groundY - 165 * this.worldScale, headline, "#f43f5e");
      const reason = diagnoseGateError(this.currentRule, this.gate, riderValue);
      this.hud.showFeedback(`${headline} ${reason}`, "error", 3600);
      this.syncHud();
    }
    completeWave() {
      this.phase = "transition";
      this.phaseTimer = 1.45;
      this.score += 150;
      let unlockedRide = null;
      for (let i = 0; i < ATTRACTIONS.length; i++) {
        if (this.wave >= ATTRACTIONS[i].unlockAtWave && this.blueprints < i + 1) {
          this.blueprints = i + 1;
          unlockedRide = ATTRACTIONS[i];
        }
      }
      if (unlockedRide) {
        this.audio.play("unlock");
        this.spawnConfetti(this.gateX, this.groundY - 140 * this.worldScale, 36);
        this.hud.showUnlockBanner(unlockedRide.name, unlockedRide.tagline);
        this.rebuildUnlockedSkyline();
      } else {
        this.audio.play("confetti");
        this.hud.showFeedback(`Wave ${this.wave} Cleared! +150 Safety Bonus`, "success", 1400);
      }
      const updated = {
        schemaVersion: 1,
        highScore: Math.max(this.progress.highScore, this.score),
        bestWave: Math.max(this.progress.bestWave, this.wave),
        unlockedBlueprints: Math.max(this.progress.unlockedBlueprints, this.blueprints)
      };
      this.progress = updated;
      saveProgress(updated);
      this.syncHud();
    }
    triggerGameOver() {
      this.screen = "gameover";
      this.clearActiveRiders();
      this.hud.setVipBanner(false);
      const updated = {
        schemaVersion: 1,
        highScore: Math.max(this.progress.highScore, this.score),
        bestWave: Math.max(this.progress.bestWave, this.wave),
        unlockedBlueprints: Math.max(this.progress.unlockedBlueprints, this.blueprints)
      };
      this.progress = updated;
      saveProgress(updated);
      this.hud.showGameOver(this.score, updated.highScore, this.blueprints, this.wave);
    }
    drawLaserBeam() {
      if (!this.laserGfx) return;
      this.laserGfx.clear();
      const color = this.laserColorMode === "error" ? 16007006 : this.laserColorMode === "locked" ? 1096065 : 2282478;
      const pulse = 0.65 + 0.35 * Math.sin(this.laserPulse);
      const startX = this.engineerX - 24 * this.worldScale;
      const startY = this.groundY - 78 * this.worldScale;
      const endX = this.gateX + 34 * this.worldScale;
      const endY = this.groundY - 86 * this.worldScale;
      this.laserGfx.lineStyle(8 * this.worldScale, color, 0.25 * pulse);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(startX, startY);
      this.laserGfx.lineTo(endX, endY);
      this.laserGfx.strokePath();
      this.laserGfx.lineStyle(3 * this.worldScale, color, 0.9);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(startX, startY);
      this.laserGfx.lineTo(endX, endY);
      this.laserGfx.strokePath();
      const gateTop = this.groundY - 125 * this.worldScale;
      const gateBot = this.groundY - 8 * this.worldScale;
      this.laserGfx.lineStyle(6 * this.worldScale, color, 0.22 * pulse);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(this.gateX, gateTop);
      this.laserGfx.lineTo(this.gateX, gateBot);
      this.laserGfx.strokePath();
      this.laserGfx.lineStyle(2.5 * this.worldScale, color, 0.85);
      this.laserGfx.beginPath();
      this.laserGfx.moveTo(this.gateX, gateTop);
      this.laserGfx.lineTo(this.gateX, gateBot);
      this.laserGfx.strokePath();
    }
    spawnConfetti(x, y, count) {
      const colors = [16498468, 2282478, 16007006, 1096065, 11032055, 16777215];
      for (let i = 0; i < count; i++) {
        const angle = import_phaser.default.Math.FloatBetween(-Math.PI * 0.9, -Math.PI * 0.1);
        const speed = import_phaser.default.Math.FloatBetween(130, 310);
        const rect = this.add.rectangle(x, y, import_phaser.default.Math.Between(6, 11), import_phaser.default.Math.Between(5, 9), colors[i % colors.length]).setDepth(22);
        this.confetti.push({
          rect,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          rotSpeed: import_phaser.default.Math.FloatBetween(-8, 8),
          life: import_phaser.default.Math.FloatBetween(0.75, 1.35)
        });
      }
    }
    updateConfetti(dt) {
      for (let i = this.confetti.length - 1; i >= 0; i--) {
        const p = this.confetti[i];
        p.life -= dt;
        p.vy += 480 * dt;
        p.rect.x += p.vx * dt;
        p.rect.y += p.vy * dt;
        p.rect.rotation += p.rotSpeed * dt;
        p.rect.setAlpha(Math.max(0, Math.min(1, p.life * 2)));
        if (p.life <= 0) {
          p.rect.destroy();
          this.confetti.splice(i, 1);
        }
      }
    }
    spawnFloatingText(x, y, msg, colorHex) {
      const txt = this.add.text(x, y, msg, {
        fontFamily: "LilitaOne, sans-serif",
        fontSize: `${Math.round(22 * this.worldScale)}px`,
        color: colorHex,
        stroke: "#0c2444",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(24);
      this.tweens.add({
        targets: txt,
        y: y - 48 * this.worldScale,
        alpha: 0,
        duration: 1050,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    syncHud() {
      if (!this.hud) return;
      this.hud.syncState(this.getSnapshot(), this.currentRule);
    }
    getSnapshot() {
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        highScore: Math.max(this.progress.highScore, this.score),
        lives: this.lives,
        wave: this.wave,
        blueprints: this.blueprints,
        streak: this.streak,
        gate: { ...this.gate },
        target: {
          boundary: this.currentRule.boundary,
          circle: this.currentRule.expectedCircle,
          ray: this.currentRule.expectedRay,
          operator: this.currentRule.operator,
          ruleText: `${this.currentRule.phrasePrefix} ${this.currentRule.boundary} ${this.currentRule.unit}`
        },
        player: {
          x: Math.round(this.engineerX),
          y: Math.round(this.groundY)
        },
        activeRiders: this.activeRiders.length
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => window.setTimeout(resolve, 1200))
        ]);
      } catch {
      }
    }
    const parkScene = new ParkScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#10325c",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [parkScene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    window.game = {
      get state() {
        return parkScene.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          parkScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("ParkScene");
      },
      resume() {
        game.scene.resume("ParkScene");
      },
      setGate(boundary, circle, ray) {
        parkScene.setGateDirect(boundary, circle, ray);
      },
      lockGate() {
        parkScene.lockGate();
      },
      startGame() {
        parkScene.startGame();
      }
    };
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWJRSjNOaC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvUGFya1NjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2xldmVscy50cyIsICIuLi9zcmMvaHVkLnRzIiwgIi4uL3NyYy9zdG9yYWdlLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFBhcmtTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1BhcmtTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IENpcmNsZVR5cGUsIFJheURpciB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBidW5kbGVkIE9GTCBmb250cyBiZWZvcmUgcmVuZGVyaW5nIGNhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBQcm9taXNlLnJhY2UoW1xuICAgICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgICAgbmV3IFByb21pc2UoKHJlc29sdmUpID0+IHdpbmRvdy5zZXRUaW1lb3V0KHJlc29sdmUsIDEyMDApKSxcbiAgICAgIF0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCB3aXRoIGZhbGxiYWNrIGZvbnRzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgcGFya1NjZW5lID0gbmV3IFBhcmtTY2VuZSgpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMxMDMyNWMnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtwYXJrU2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgaGFuZGxlIGZvciBhdXRvbWF0ZWQgdGVzdGluZyAmIGluc3BlY3Rpb25cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHBhcmtTY2VuZS5nZXRTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgcGFya1NjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnUGFya1NjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnUGFya1NjZW5lJyk7XG4gICAgfSxcbiAgICBzZXRHYXRlKGJvdW5kYXJ5OiBudW1iZXIsIGNpcmNsZTogQ2lyY2xlVHlwZSwgcmF5OiBSYXlEaXIpIHtcbiAgICAgIHBhcmtTY2VuZS5zZXRHYXRlRGlyZWN0KGJvdW5kYXJ5LCBjaXJjbGUsIHJheSk7XG4gICAgfSxcbiAgICBsb2NrR2F0ZSgpIHtcbiAgICAgIHBhcmtTY2VuZS5sb2NrR2F0ZSgpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgcGFya1NjZW5lLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbmJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBQYXJrQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBQYXJrSHVkIH0gZnJvbSAnLi4vaHVkJztcbmltcG9ydCB7IEFUVFJBQ1RJT05TLCBkaWFnbm9zZUdhdGVFcnJvciwgZXZhbHVhdGVJbmVxdWFsaXR5LCBnZXRXYXZlUnVsZSB9IGZyb20gJy4uL2xldmVscyc7XG5pbXBvcnQgeyBERUZBVUxUX1BST0dSRVNTLCBsb2FkUHJvZ3Jlc3MsIHNhdmVQcm9ncmVzcyB9IGZyb20gJy4uL3N0b3JhZ2UnO1xuaW1wb3J0IHR5cGUge1xuICBDaXJjbGVUeXBlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgR2F0ZUNvbmZpZyxcbiAgUmF5RGlyLFxuICBSaWRlclNwZWMsXG4gIFNhdmVQcm9ncmVzcyxcbiAgV2F2ZVBoYXNlLFxuICBXYXZlUnVsZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5pbnRlcmZhY2UgQW5pbU1ldGEge1xuICBvcmlnaW46IFtudW1iZXIsIG51bWJlcl07XG4gIGN5Y2xlU2Vjb25kczogbnVtYmVyO1xuICBzdHJpZGVIZWlnaHRzOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBBY3RpdmVSaWRlciB7XG4gIHNwZWM6IFJpZGVyU3BlYztcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBiYWRnZUNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgc3RhdGU6ICdhcHByb2FjaGluZycgfCAncGFzc2VkJyB8ICd0dXJuZWRfYXdheScgfCAnZXJyb3Jfc3RvcCc7XG4gIGV2YWx1YXRlZDogYm9vbGVhbjtcbiAgaXNWaXBSdXNoOiBib29sZWFuO1xuICBhbmltS2V5OiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBDb25mZXR0aVBpZWNlIHtcbiAgcmVjdDogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgcm90U3BlZWQ6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xufVxuXG5jb25zdCBERUZBVUxUX0FOSU1fTUVUQTogQW5pbU1ldGEgPSB7XG4gIG9yaWdpbjogWzAuNSwgMC45NF0sXG4gIGN5Y2xlU2Vjb25kczogMC43LFxuICBzdHJpZGVIZWlnaHRzOiAwLjksXG59O1xuXG5leHBvcnQgY2xhc3MgUGFya1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIGF1ZGlvID0gbmV3IFBhcmtBdWRpbygpO1xuICBwdWJsaWMgaHVkITogUGFya0h1ZDtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGhhc2U6IFdhdmVQaGFzZSA9ICdjb25maWd1cmluZyc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSB3YXZlID0gMTtcbiAgcHJpdmF0ZSBibHVlcHJpbnRzID0gMDtcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIHByb2dyZXNzOiBTYXZlUHJvZ3Jlc3MgPSB7IC4uLkRFRkFVTFRfUFJPR1JFU1MgfTtcblxuICBwcml2YXRlIGN1cnJlbnRSdWxlOiBXYXZlUnVsZSA9IGdldFdhdmVSdWxlKDEpO1xuICBwcml2YXRlIGdhdGU6IEdhdGVDb25maWcgPSB7XG4gICAgYm91bmRhcnk6IDExMCxcbiAgICBjaXJjbGU6ICdvcGVuJyxcbiAgICByYXk6ICdsZWZ0JyxcbiAgICBsb2NrZWQ6IGZhbHNlLFxuICB9O1xuXG4gIC8vIFdvcmxkIGRpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdhdGVTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZW5naW5lZXJTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuU3ByaXRlO1xuICBwcml2YXRlIGxhc2VyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHVubG9ja2VkQmFkZ2VzOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyW10gPSBbXTtcblxuICBwcml2YXRlIGFjdGl2ZVJpZGVyczogQWN0aXZlUmlkZXJbXSA9IFtdO1xuICBwcml2YXRlIHJpZGVyUXVldWU6IFJpZGVyU3BlY1tdID0gW107XG4gIHByaXZhdGUgc3Bhd25UaW1lciA9IDA7XG4gIHByaXZhdGUgcGhhc2VUaW1lciA9IDA7XG4gIHByaXZhdGUgbGFzZXJQdWxzZSA9IDA7XG4gIHByaXZhdGUgbGFzZXJDb2xvck1vZGU6ICdpZGxlJyB8ICdsb2NrZWQnIHwgJ2Vycm9yJyA9ICdpZGxlJztcblxuICBwcml2YXRlIGNvbmZldHRpOiBDb25mZXR0aVBpZWNlW10gPSBbXTtcbiAgcHJpdmF0ZSBhbmltTWV0YXMgPSBuZXcgTWFwPHN0cmluZywgQW5pbU1ldGE+KCk7XG4gIHByaXZhdGUgaGFzUGFja2VkQW5pbXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcblxuICAvLyBMYXlvdXQgY29vcmRpbmF0ZXNcbiAgcHJpdmF0ZSBncm91bmRZID0gNTAwO1xuICBwcml2YXRlIGdhdGVYID0gODIwO1xuICBwcml2YXRlIGVuZ2luZWVyWCA9IDk4MDtcbiAgcHJpdmF0ZSB3b3JsZFNjYWxlID0gMTtcblxuICBwcml2YXRlIGJvdW5kS2V5SGFuZGxlcj86IChlOiBLZXlib2FyZEV2ZW50KSA9PiB2b2lkO1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdQYXJrU2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3BhcmtfYmFja2Ryb3AnLCAnYXNzZXRzL2JhY2tncm91bmRzL3BhcmtfYmFja2Ryb3AucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0dXJuc3RpbGVfZ2F0ZScsICdhc3NldHMvc3ByaXRlcy90dXJuc3RpbGVfZ2F0ZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuc3ByaXRlc2hlZXQoJ3JpZGVfaWNvbnMnLCAnYXNzZXRzL3Nwcml0ZXMvcmlkZV9pY29uc180eDEucG5nJywge1xuICAgICAgZnJhbWVXaWR0aDogNTEyLFxuICAgICAgZnJhbWVIZWlnaHQ6IDUxMixcbiAgICB9KTtcblxuICAgIC8vIEZhbGxiYWNrIHN0YXRpYyBzcHJpdGVzIGluIGNhc2UgYW55IGFuaW1hdGlvbiBwYWNrIGlzbid0IHJlYWR5XG4gICAgdGhpcy5sb2FkLmltYWdlKCdlbmdpbmVlcl9zdGF0aWMnLCAnYXNzZXRzL2VuZ2luZWVyX2lkbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdyaWRlcl9raWRfc3RhdGljJywgJ2Fzc2V0cy9yaWRlcl9raWRfaWRsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JpZGVyX2FkdWx0X3N0YXRpYycsICdhc3NldHMvcmlkZXJfYWR1bHRfaWRsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3JpZGVyX3ZpcF9zdGF0aWMnLCAnYXNzZXRzL3JpZGVyX3ZpcF9pZGxlLnBuZycpO1xuXG4gICAgLy8gTG9hZCBhbmltYXRlZCBmcmFtZSBwYWNrc1xuICAgIGNvbnN0IGFuaW1LZXlzID0gW1xuICAgICAgJ2VuZ2luZWVyX2lkbGUnLFxuICAgICAgJ2VuZ2luZWVyX2NhbGlicmF0ZScsXG4gICAgICAncmlkZXJfa2lkX3dhbGsnLFxuICAgICAgJ3JpZGVyX2FkdWx0X3dhbGsnLFxuICAgICAgJ3JpZGVyX3ZpcF9ydW4nLFxuICAgIF07XG4gICAgZm9yIChjb25zdCBrZXkgb2YgYW5pbUtleXMpIHtcbiAgICAgIHRoaXMubG9hZC5wYWNrKGAke2tleX1fcGFja2AsIGBhc3NldHMvJHtrZXl9L3BhY2suanNvbmApO1xuICAgIH1cbiAgfVxuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVSaWRlcnMgPSBbXTtcbiAgICB0aGlzLnJpZGVyUXVldWUgPSBbXTtcbiAgICB0aGlzLmNvbmZldHRpID0gW107XG4gICAgdGhpcy51bmxvY2tlZEJhZGdlcyA9IFtdO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDA7XG4gICAgdGhpcy5waGFzZVRpbWVyID0gMDtcbiAgICB0aGlzLmxhc2VyUHVsc2UgPSAwO1xuICAgIHRoaXMubGFzZXJDb2xvck1vZGUgPSAnaWRsZSc7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5pbml0KCk7XG4gICAgdGhpcy5wYXJzZUFuaW1NZXRhcygpO1xuXG4gICAgLy8gQ3JlYXRlIGJhY2tncm91bmRcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3BhcmtfYmFja2Ryb3AnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gTGFzZXIgZ3JhcGhpY3MgbGF5ZXJcbiAgICB0aGlzLmxhc2VyR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNSk7XG5cbiAgICAvLyBUdXJuc3RpbGUgZ2F0ZVxuICAgIHRoaXMuZ2F0ZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0dXJuc3RpbGVfZ2F0ZScpLnNldE9yaWdpbigwLjUsIDAuOTYpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIFNhZmV0eSBFbmdpbmVlclxuICAgIGNvbnN0IGVuZ0FuaW0gPSB0aGlzLmhhc1BhY2tlZEFuaW1zLmhhcygnZW5naW5lZXJfaWRsZScpID8gJ2VuZ2luZWVyX2lkbGUnIDogbnVsbDtcbiAgICB0aGlzLmVuZ2luZWVyU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5zcHJpdGUoMCwgMCwgZW5nQW5pbSA/ICdlbmdpbmVlcl9pZGxlX19mMDAwJyA6ICdlbmdpbmVlcl9zdGF0aWMnKVxuICAgICAgLnNldERlcHRoKDE0KTtcbiAgICBpZiAoZW5nQW5pbSkge1xuICAgICAgY29uc3QgbWV0YSA9IHRoaXMuZ2V0QW5pbU1ldGEoJ2VuZ2luZWVyX2lkbGUnKTtcbiAgICAgIHRoaXMuZW5naW5lZXJTcHJpdGUuc2V0T3JpZ2luKG1ldGEub3JpZ2luWzBdLCBtZXRhLm9yaWdpblsxXSk7XG4gICAgICB0aGlzLmVuZ2luZWVyU3ByaXRlLnBsYXkoJ2VuZ2luZWVyX2lkbGUnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbmdpbmVlclNwcml0ZS5zZXRPcmlnaW4oMC41LCAxLjApO1xuICAgIH1cblxuICAgIC8vIEJpbmQgSFVEIG9uY2UgYWNyb3NzIHNjZW5lIHJlc3RhcnRzIHRvIGF2b2lkIGR1cGxpY2F0ZSBET00gbGlzdGVuZXJzXG4gICAgaWYgKCF0aGlzLmh1ZCkge1xuICAgICAgdGhpcy5odWQgPSBuZXcgUGFya0h1ZCh7XG4gICAgICAgIG9uU3RhcnQ6ICgpID0+IHRoaXMuc3RhcnRHYW1lKCksXG4gICAgICAgIG9uUmVzdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgICAgb25TZXRCb3VuZGFyeTogKHZhbCkgPT4gdGhpcy5zZXRCb3VuZGFyeSh2YWwpLFxuICAgICAgICBvblRvZ2dsZUNpcmNsZTogKCkgPT4gdGhpcy50b2dnbGVDaXJjbGUoKSxcbiAgICAgICAgb25Ub2dnbGVSYXk6ICgpID0+IHRoaXMudG9nZ2xlUmF5KCksXG4gICAgICAgIG9uTG9ja0dhdGU6ICgpID0+IHRoaXMubG9ja0dhdGUoKSxcbiAgICAgICAgb25Ub2dnbGVNdXRlOiAoKSA9PiB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICB0aGlzLmh1ZC5zZXRNdXRlSWNvbih0aGlzLmF1ZGlvLmlzTXV0ZWQoKSk7XG5cbiAgICAvLyBMb2FkIHBlcnNpc3RlbnQgcHJvZ3Jlc3NcbiAgICBsb2FkUHJvZ3Jlc3MoKS50aGVuKChwKSA9PiB7XG4gICAgICB0aGlzLnByb2dyZXNzID0gcDtcbiAgICB9KTtcblxuICAgIC8vIExheW91dCBvbmNlIG5vdyArIG9uIHJlc2l6ZVxuICAgIHRoaXMubGF5b3V0V29ybGQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRXb3JsZChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICAvLyBLZXlib2FyZCBjb250cm9sc1xuICAgIHRoaXMuYm91bmRLZXlIYW5kbGVyID0gKGU6IEtleWJvYXJkRXZlbnQpID0+IHRoaXMub25LZXlEb3duKGUpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5ib3VuZEtleUhhbmRsZXIpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLmJvdW5kS2V5SGFuZGxlcikgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmJvdW5kS2V5SGFuZGxlcik7XG4gICAgICB0aGlzLmFjdGl2ZVJpZGVycyA9IFtdO1xuICAgICAgdGhpcy5jb25mZXR0aSA9IFtdO1xuICAgICAgdGhpcy51bmxvY2tlZEJhZGdlcyA9IFtdO1xuICAgIH0pO1xuXG4gICAgLy8gU2hvdyB0aXRsZSBzY3JlZW4gcmVhZHlcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5odWQuc2hvd1RpdGxlKCk7XG4gICAgdGhpcy5odWQuc2V0UmVhZHkoKTtcbiAgICB0aGlzLnJlYnVpbGRVbmxvY2tlZFNreWxpbmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcGFyc2VBbmltTWV0YXMoKTogdm9pZCB7XG4gICAgY29uc3QgYW5pbUtleXMgPSBbXG4gICAgICAnZW5naW5lZXJfaWRsZScsXG4gICAgICAnZW5naW5lZXJfY2FsaWJyYXRlJyxcbiAgICAgICdyaWRlcl9raWRfd2FsaycsXG4gICAgICAncmlkZXJfYWR1bHRfd2FsaycsXG4gICAgICAncmlkZXJfdmlwX3J1bicsXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGtleSBvZiBhbmltS2V5cykge1xuICAgICAgaWYgKHRoaXMuYW5pbXMuZXhpc3RzKGtleSkpIHtcbiAgICAgICAgdGhpcy5oYXNQYWNrZWRBbmltcy5hZGQoa2V5KTtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGRhdGEgPSB0aGlzLmNhY2hlLmpzb24uZ2V0KGAke2tleX1fX2FuaW1zYCkgYXNcbiAgICAgICAgfCB7IG9yaWdpbj86IFtudW1iZXIsIG51bWJlcl07IGN5Y2xlU2Vjb25kcz86IG51bWJlcjsgc3RyaWRlSGVpZ2h0cz86IG51bWJlciB9XG4gICAgICAgIHwgdW5kZWZpbmVkO1xuICAgICAgaWYgKGRhdGEpIHtcbiAgICAgICAgdGhpcy5hbmltTWV0YXMuc2V0KGtleSwge1xuICAgICAgICAgIG9yaWdpbjogQXJyYXkuaXNBcnJheShkYXRhLm9yaWdpbikgPyBkYXRhLm9yaWdpbiA6IERFRkFVTFRfQU5JTV9NRVRBLm9yaWdpbixcbiAgICAgICAgICBjeWNsZVNlY29uZHM6IHR5cGVvZiBkYXRhLmN5Y2xlU2Vjb25kcyA9PT0gJ251bWJlcicgPyBkYXRhLmN5Y2xlU2Vjb25kcyA6IERFRkFVTFRfQU5JTV9NRVRBLmN5Y2xlU2Vjb25kcyxcbiAgICAgICAgICBzdHJpZGVIZWlnaHRzOiB0eXBlb2YgZGF0YS5zdHJpZGVIZWlnaHRzID09PSAnbnVtYmVyJyA/IGRhdGEuc3RyaWRlSGVpZ2h0cyA6IERFRkFVTFRfQU5JTV9NRVRBLnN0cmlkZUhlaWdodHMsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0QW5pbU1ldGEoa2V5OiBzdHJpbmcpOiBBbmltTWV0YSB7XG4gICAgcmV0dXJuIHRoaXMuYW5pbU1ldGFzLmdldChrZXkpID8/IERFRkFVTFRfQU5JTV9NRVRBO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRXb3JsZCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZyB8fCAhdGhpcy5nYXRlU3ByaXRlIHx8ICF0aGlzLmVuZ2luZWVyU3ByaXRlKSByZXR1cm47XG5cbiAgICAvLyBDb3Zlci1zY2FsZSBwYXJrIGJhY2tkcm9wXG4gICAgY29uc3QgYmdUZXhXID0gdGhpcy5iZy53aWR0aCB8fCAyMDQ4O1xuICAgIGNvbnN0IGJnVGV4SCA9IHRoaXMuYmcuaGVpZ2h0IHx8IDEwMjQ7XG4gICAgY29uc3QgY292ZXJTY2FsZSA9IE1hdGgubWF4KHcgLyBiZ1RleFcsIGggLyBiZ1RleEgpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNDYpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgLy8gQ29tcHV0ZSBncm91bmQgbGluZSBzYWZlbHkgb24gdGhlIHN0b25lIHdhbGt3YXkgYWJvdmUgYm90dG9tIGNvbnNvbGUgZGVja1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IGggPD0gNDYwO1xuICAgIHRoaXMuZ3JvdW5kWSA9IGlzQ29tcGFjdCA/IGggKiAwLjcwIDogaCAqIDAuNzY7XG4gICAgdGhpcy53b3JsZFNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoaCAvIDcyMCwgMC41OCwgMS4xNSk7XG5cbiAgICB0aGlzLmdhdGVYID0gdyAqIDAuNjY7XG4gICAgdGhpcy5lbmdpbmVlclggPSBNYXRoLm1pbih3IC0gNTggKiB0aGlzLndvcmxkU2NhbGUsIHRoaXMuZ2F0ZVggKyAxNDUgKiB0aGlzLndvcmxkU2NhbGUpO1xuXG4gICAgdGhpcy5nYXRlU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuZ2F0ZVgsIHRoaXMuZ3JvdW5kWSArIDYgKiB0aGlzLndvcmxkU2NhbGUpO1xuICAgIHRoaXMuZ2F0ZVNwcml0ZS5zZXRTY2FsZSgwLjU2ICogdGhpcy53b3JsZFNjYWxlKTtcblxuICAgIHRoaXMuZW5naW5lZXJTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5lbmdpbmVlclgsIHRoaXMuZ3JvdW5kWSk7XG4gICAgdGhpcy5lbmdpbmVlclNwcml0ZS5zZXRTY2FsZSh0aGlzLndvcmxkU2NhbGUpO1xuXG4gICAgLy8gUmVwb3NpdGlvbiBhY3RpdmUgcmlkZXJzIG9udG8gdXBkYXRlZCBncm91bmRZXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMuYWN0aXZlUmlkZXJzKSB7XG4gICAgICByLnNwcml0ZS5zZXRZKHRoaXMuZ3JvdW5kWSk7XG4gICAgICByLnNwcml0ZS5zZXRTY2FsZSh0aGlzLndvcmxkU2NhbGUpO1xuICAgIH1cblxuICAgIHRoaXMubGF5b3V0VW5sb2NrZWRTa3lsaW5lKHcsIGgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkVW5sb2NrZWRTa3lsaW5lKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLnVubG9ja2VkQmFkZ2VzKSBjLmRlc3Ryb3koKTtcbiAgICB0aGlzLnVubG9ja2VkQmFkZ2VzID0gW107XG5cbiAgICBjb25zdCBjb3VudCA9IE1hdGgubWluKHRoaXMuYmx1ZXByaW50cywgQVRUUkFDVElPTlMubGVuZ3RoKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IHJpZGUgPSBBVFRSQUNUSU9OU1tpXTtcbiAgICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg2KTtcbiAgICAgIGNvbnN0IHBsYXRlID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDM0LCAweDEwMzI1YywgMC44NSkuc2V0U3Ryb2tlU3R5bGUoMywgMHhmYmJmMjQpO1xuICAgICAgY29uc3QgaWNvbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdyaWRlX2ljb25zJywgcmlkZS5pY29uRnJhbWUpLnNldFNjYWxlKDAuMTE1KTtcbiAgICAgIGNvbnRhaW5lci5hZGQoW3BsYXRlLCBpY29uXSk7XG4gICAgICB0aGlzLnVubG9ja2VkQmFkZ2VzLnB1c2goY29udGFpbmVyKTtcbiAgICB9XG4gICAgdGhpcy5sYXlvdXRVbmxvY2tlZFNreWxpbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRVbmxvY2tlZFNreWxpbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydFkgPSBoIDw9IDQ2MCA/IDY0IDogOTY7XG4gICAgY29uc3Qgc3BhY2luZyA9IGggPD0gNDYwID8gNTQgOiA3NDtcbiAgICBjb25zdCBzdGFydFggPSA0ODtcbiAgICBjb25zdCBzID0gaCA8PSA0NjAgPyAwLjcyIDogMC45NTtcbiAgICB0aGlzLnVubG9ja2VkQmFkZ2VzLmZvckVhY2goKGMsIGlkeCkgPT4ge1xuICAgICAgYy5zZXRQb3NpdGlvbihzdGFydFggKyBpZHggKiBzcGFjaW5nLCBzdGFydFkpLnNldFNjYWxlKHMpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaHVkKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnbGFzZXJfbG9jaycpO1xuXG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy53YXZlID0gMTtcbiAgICB0aGlzLmJsdWVwcmludHMgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmNsZWFyQWN0aXZlUmlkZXJzKCk7XG4gICAgdGhpcy5yZWJ1aWxkVW5sb2NrZWRTa3lsaW5lKCk7XG5cbiAgICB0aGlzLmh1ZC5zaG93UGxheWluZygpO1xuICAgIHRoaXMuaHVkLmNsZWFyRmVlZGJhY2soKTtcbiAgICB0aGlzLnN0YXJ0V2F2ZSgxKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRXYXZlKHdhdmVOdW06IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMud2F2ZSA9IHdhdmVOdW07XG4gICAgdGhpcy5jdXJyZW50UnVsZSA9IGdldFdhdmVSdWxlKHdhdmVOdW0pO1xuICAgIHRoaXMucGhhc2UgPSAnY29uZmlndXJpbmcnO1xuICAgIHRoaXMubGFzZXJDb2xvck1vZGUgPSAnaWRsZSc7XG4gICAgdGhpcy5jbGVhckFjdGl2ZVJpZGVycygpO1xuICAgIHRoaXMucmlkZXJRdWV1ZSA9IFtdO1xuICAgIHRoaXMuc3Bhd25UaW1lciA9IDA7XG4gICAgdGhpcy5waGFzZVRpbWVyID0gMDtcblxuICAgIC8vIFN0YXJ0IHBsYXllciB3aXRoIGEgbmV1dHJhbCBub24tc3BvaWxlciBib3VuZGFyeS9jaXJjbGUvcmF5XG4gICAgY29uc3QgbWlkVGljayA9IE1hdGgucm91bmQoKCh0aGlzLmN1cnJlbnRSdWxlLm1pblRpY2sgKyB0aGlzLmN1cnJlbnRSdWxlLm1heFRpY2spICogMC41KSAvIHRoaXMuY3VycmVudFJ1bGUudGlja1N0ZXApICogdGhpcy5jdXJyZW50UnVsZS50aWNrU3RlcDtcbiAgICBjb25zdCBzdGFydEJvdW5kYXJ5ID1cbiAgICAgIG1pZFRpY2sgPT09IHRoaXMuY3VycmVudFJ1bGUuYm91bmRhcnlcbiAgICAgICAgPyBNYXRoLm1heCh0aGlzLmN1cnJlbnRSdWxlLm1pblRpY2ssIG1pZFRpY2sgLSB0aGlzLmN1cnJlbnRSdWxlLnRpY2tTdGVwICogMilcbiAgICAgICAgOiBtaWRUaWNrO1xuICAgIHRoaXMuZ2F0ZSA9IHtcbiAgICAgIGJvdW5kYXJ5OiBzdGFydEJvdW5kYXJ5LFxuICAgICAgY2lyY2xlOiB0aGlzLmN1cnJlbnRSdWxlLmV4cGVjdGVkQ2lyY2xlID09PSAnY2xvc2VkJyA/ICdvcGVuJyA6ICdjbG9zZWQnLFxuICAgICAgcmF5OiB0aGlzLmN1cnJlbnRSdWxlLmV4cGVjdGVkUmF5ID09PSAncmlnaHQnID8gJ2xlZnQnIDogJ3JpZ2h0JyxcbiAgICAgIGxvY2tlZDogZmFsc2UsXG4gICAgfTtcblxuICAgIC8vIElmIHRoaXMgd2F2ZSBoYXMgYSBWLkkuUC4gRXhwcmVzcyBSdXNoLCBsYXVuY2ggdGhlIFYuSS5QLiBpbW1lZGlhdGVseSBkdXJpbmcgY29uZmlndXJpbmchXG4gICAgaWYgKHRoaXMuY3VycmVudFJ1bGUuaGFzVmlwUnVzaCAmJiB0aGlzLmN1cnJlbnRSdWxlLnJpZGVycy5sZW5ndGggPiAwKSB7XG4gICAgICBjb25zdCB2aXBTcGVjID0gdGhpcy5jdXJyZW50UnVsZS5yaWRlcnNbMF07XG4gICAgICB0aGlzLnJpZGVyUXVldWUgPSB0aGlzLmN1cnJlbnRSdWxlLnJpZGVycy5zbGljZSgxKTtcbiAgICAgIHRoaXMuc3Bhd25SaWRlcih2aXBTcGVjLCB0cnVlKTtcbiAgICAgIHRoaXMuaHVkLnNldFZpcEJhbm5lcih0cnVlKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgndmlwX3NpcmVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkLnNldFZpcEJhbm5lcihmYWxzZSk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgc2V0Qm91bmRhcnkodmFsOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuaHVkIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2NvbmZpZ3VyaW5nJyB8fCB0aGlzLmdhdGUubG9ja2VkKSByZXR1cm47XG4gICAgY29uc3QgY2xhbXBlZCA9IE1hdGgubWF4KHRoaXMuY3VycmVudFJ1bGUubWluVGljaywgTWF0aC5taW4odGhpcy5jdXJyZW50UnVsZS5tYXhUaWNrLCB2YWwpKTtcbiAgICBpZiAoY2xhbXBlZCAhPT0gdGhpcy5nYXRlLmJvdW5kYXJ5KSB7XG4gICAgICB0aGlzLmdhdGUuYm91bmRhcnkgPSBjbGFtcGVkO1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCdjbGljaycsIHsgaml0dGVyOiAwLjA1IH0pO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldEdhdGVEaXJlY3QoYm91bmRhcnk6IG51bWJlciwgY2lyY2xlOiBDaXJjbGVUeXBlLCByYXk6IFJheURpcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5odWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnY29uZmlndXJpbmcnIHx8IHRoaXMuZ2F0ZS5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmdhdGUuYm91bmRhcnkgPSBNYXRoLm1heCh0aGlzLmN1cnJlbnRSdWxlLm1pblRpY2ssIE1hdGgubWluKHRoaXMuY3VycmVudFJ1bGUubWF4VGljaywgYm91bmRhcnkpKTtcbiAgICB0aGlzLmdhdGUuY2lyY2xlID0gY2lyY2xlO1xuICAgIHRoaXMuZ2F0ZS5yYXkgPSByYXk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlQ2lyY2xlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5odWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnY29uZmlndXJpbmcnIHx8IHRoaXMuZ2F0ZS5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmdhdGUuY2lyY2xlID0gdGhpcy5nYXRlLmNpcmNsZSA9PT0gJ2Nsb3NlZCcgPyAnb3BlbicgOiAnY2xvc2VkJztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScsIHsgcmF0ZTogdGhpcy5nYXRlLmNpcmNsZSA9PT0gJ2Nsb3NlZCcgPyAxLjA4IDogMC45MiB9KTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVSYXkoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmh1ZCB8fCB0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdjb25maWd1cmluZycgfHwgdGhpcy5nYXRlLmxvY2tlZCkgcmV0dXJuO1xuICAgIHRoaXMuZ2F0ZS5yYXkgPSB0aGlzLmdhdGUucmF5ID09PSAncmlnaHQnID8gJ2xlZnQnIDogJ3JpZ2h0JztcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3RvZ2dsZScsIHsgcmF0ZTogdGhpcy5nYXRlLnJheSA9PT0gJ3JpZ2h0JyA/IDEuMTIgOiAwLjg4IH0pO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHVibGljIGxvY2tHYXRlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5odWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnY29uZmlndXJpbmcnIHx8IHRoaXMuZ2F0ZS5sb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmdhdGUubG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLnBoYXNlID0gJ3Rlc3RpbmcnO1xuICAgIHRoaXMubGFzZXJDb2xvck1vZGUgPSAnbG9ja2VkJztcbiAgICB0aGlzLmh1ZC5zZXRWaXBCYW5uZXIoZmFsc2UpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnbGFzZXJfbG9jaycpO1xuICAgIHRoaXMucGxheUVuZ2luZWVyQ2FsaWJyYXRlKCk7XG5cbiAgICAvLyBRdWV1ZSByZW1haW5pbmcgcmlkZXJzIGlmIG5vdCBhbHJlYWR5IHNwYXduZWQgdmlhIFZJUCBydXNoXG4gICAgaWYgKCF0aGlzLmN1cnJlbnRSdWxlLmhhc1ZpcFJ1c2gpIHtcbiAgICAgIHRoaXMucmlkZXJRdWV1ZSA9IFsuLi50aGlzLmN1cnJlbnRSdWxlLnJpZGVyc107XG4gICAgICB0aGlzLnNwYXduVGltZXIgPSAwLjA1O1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBWLkkuUC4gaXMgYWxyZWFkeSBydW5uaW5nOyByZW1haW5pbmcgcmlkZXJzIGZvbGxvdyBzaG9ydGx5IGFmdGVyXG4gICAgICB0aGlzLnNwYXduVGltZXIgPSAxLjA1O1xuICAgIH1cblxuICAgIHRoaXMuc3luY0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGF5RW5naW5lZXJDYWxpYnJhdGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuaGFzUGFja2VkQW5pbXMuaGFzKCdlbmdpbmVlcl9jYWxpYnJhdGUnKSkge1xuICAgICAgY29uc3QgbWV0YSA9IHRoaXMuZ2V0QW5pbU1ldGEoJ2VuZ2luZWVyX2NhbGlicmF0ZScpO1xuICAgICAgdGhpcy5lbmdpbmVlclNwcml0ZS5zZXRPcmlnaW4obWV0YS5vcmlnaW5bMF0sIG1ldGEub3JpZ2luWzFdKTtcbiAgICAgIHRoaXMuZW5naW5lZXJTcHJpdGUucGxheSgnZW5naW5lZXJfY2FsaWJyYXRlJyk7XG4gICAgICB0aGlzLmVuZ2luZWVyU3ByaXRlLm9uY2UoUGhhc2VyLkFuaW1hdGlvbnMuRXZlbnRzLkFOSU1BVElPTl9DT01QTEVURSwgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5oYXNQYWNrZWRBbmltcy5oYXMoJ2VuZ2luZWVyX2lkbGUnKSAmJiB0aGlzLmVuZ2luZWVyU3ByaXRlLmFjdGl2ZSkge1xuICAgICAgICAgIGNvbnN0IGlkbGVNZXRhID0gdGhpcy5nZXRBbmltTWV0YSgnZW5naW5lZXJfaWRsZScpO1xuICAgICAgICAgIHRoaXMuZW5naW5lZXJTcHJpdGUuc2V0T3JpZ2luKGlkbGVNZXRhLm9yaWdpblswXSwgaWRsZU1ldGEub3JpZ2luWzFdKTtcbiAgICAgICAgICB0aGlzLmVuZ2luZWVyU3ByaXRlLnBsYXkoJ2VuZ2luZWVyX2lkbGUnKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blJpZGVyKHNwZWM6IFJpZGVyU3BlYywgaXNWaXBSdXNoOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYW5pbUtleSA9XG4gICAgICBzcGVjLmtpbmQgPT09ICd2aXAnXG4gICAgICAgID8gJ3JpZGVyX3ZpcF9ydW4nXG4gICAgICAgIDogc3BlYy5raW5kID09PSAna2lkJ1xuICAgICAgICAgID8gJ3JpZGVyX2tpZF93YWxrJ1xuICAgICAgICAgIDogJ3JpZGVyX2FkdWx0X3dhbGsnO1xuICAgIGNvbnN0IHN0YXRpY0tleSA9XG4gICAgICBzcGVjLmtpbmQgPT09ICd2aXAnXG4gICAgICAgID8gJ3JpZGVyX3ZpcF9zdGF0aWMnXG4gICAgICAgIDogc3BlYy5raW5kID09PSAna2lkJ1xuICAgICAgICAgID8gJ3JpZGVyX2tpZF9zdGF0aWMnXG4gICAgICAgICAgOiAncmlkZXJfYWR1bHRfc3RhdGljJztcblxuICAgIGNvbnN0IHN0YXJ0WCA9IC01NTtcbiAgICBjb25zdCB1c2VBbmltID0gdGhpcy5oYXNQYWNrZWRBbmltcy5oYXMoYW5pbUtleSk7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5zcHJpdGUoc3RhcnRYLCB0aGlzLmdyb3VuZFksIHVzZUFuaW0gPyBgJHthbmltS2V5fV9fZjAwMGAgOiBzdGF0aWNLZXkpXG4gICAgICAuc2V0RGVwdGgoMTMpXG4gICAgICAuc2V0U2NhbGUodGhpcy53b3JsZFNjYWxlKTtcblxuICAgIC8vIENvbXB1dGUgbW92ZW1lbnQgc3BlZWQgKFZJUCBzcHJpbnRzIGZhc3RlciwgYnV0IGR1cmluZyBydXNoIGdpdmVzIH41LjVzIGFjcm9zcyBzY3JlZW4pXG4gICAgY29uc3QgZGlzdFRvR2F0ZSA9IE1hdGgubWF4KDM2MCwgdGhpcy5nYXRlWCAtIHN0YXJ0WCk7XG4gICAgY29uc3Qgc3BlZWQgPSBpc1ZpcFJ1c2hcbiAgICAgID8gZGlzdFRvR2F0ZSAvIDUuOFxuICAgICAgOiBzcGVjLmtpbmQgPT09ICd2aXAnXG4gICAgICAgID8gMjQ1ICogdGhpcy53b3JsZFNjYWxlXG4gICAgICAgIDogMTY1ICogdGhpcy53b3JsZFNjYWxlO1xuXG4gICAgaWYgKHVzZUFuaW0pIHtcbiAgICAgIGNvbnN0IG1ldGEgPSB0aGlzLmdldEFuaW1NZXRhKGFuaW1LZXkpO1xuICAgICAgc3ByaXRlLnNldE9yaWdpbihtZXRhLm9yaWdpblswXSwgbWV0YS5vcmlnaW5bMV0pO1xuICAgICAgc3ByaXRlLnBsYXkoYW5pbUtleSk7XG4gICAgICBjb25zdCBib2R5SCA9IChzcGVjLmtpbmQgPT09ICdraWQnID8gMTM1IDogMTYyKSAqIHRoaXMud29ybGRTY2FsZTtcbiAgICAgIGNvbnN0IHJhdGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgoc3BlZWQgKiBtZXRhLmN5Y2xlU2Vjb25kcykgLyAobWV0YS5zdHJpZGVIZWlnaHRzICogYm9keUgpLCAwLjY1LCAxLjkpO1xuICAgICAgc3ByaXRlLmFuaW1zLnRpbWVTY2FsZSA9IHJhdGU7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNwcml0ZS5zZXRPcmlnaW4oMC41LCAxLjApO1xuICAgIH1cblxuICAgIC8vIE1lYXN1cmVtZW50IGJhZGdlIGZsb2F0aW5nIGFib3ZlIHJpZGVyJ3MgaGVhZFxuICAgIGNvbnN0IGJhZGdlQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKHN0YXJ0WCwgdGhpcy5ncm91bmRZIC0gMTc1ICogdGhpcy53b3JsZFNjYWxlKS5zZXREZXB0aCgxOCk7XG4gICAgY29uc3QgYmdDb2xvciA9IHNwZWMuaXNWaXAgPyAweDdlMjJjZSA6IDB4MTAzMjVjO1xuICAgIGNvbnN0IGJvcmRlckNvbG9yID0gc3BlYy5pc1ZpcCA/IDB4ZmRlMDQ3IDogMHgzOGJkZjg7XG4gICAgY29uc3QgbGFiZWxUZXh0ID0gYCR7c3BlYy5pc1ZpcCA/ICdcdTI2QTEgJyA6ICcnfSR7c3BlYy52YWx1ZX0gJHt0aGlzLmN1cnJlbnRSdWxlLnVuaXR9YDtcblxuICAgIGNvbnN0IHBpbGxXID0gTWF0aC5tYXgoODIsIGxhYmVsVGV4dC5sZW5ndGggKiAxMCArIDIyKTtcbiAgICBjb25zdCBwaWxsQmcgPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCBwaWxsVywgMzAsIGJnQ29sb3IsIDAuOTQpXG4gICAgICAuc2V0U3Ryb2tlU3R5bGUoMi41LCBib3JkZXJDb2xvcik7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIGxhYmVsVGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnVmFyZWxhUm91bmQsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IHNwZWMuaXNWaXAgPyAnI2ZlZjA4YScgOiAnI2ZmZmZmZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgYmFkZ2VDb250YWluZXIuYWRkKFtwaWxsQmcsIHR4dF0pO1xuXG4gICAgdGhpcy5hY3RpdmVSaWRlcnMucHVzaCh7XG4gICAgICBzcGVjLFxuICAgICAgc3ByaXRlLFxuICAgICAgYmFkZ2VDb250YWluZXIsXG4gICAgICBzcGVlZCxcbiAgICAgIHN0YXRlOiAnYXBwcm9hY2hpbmcnLFxuICAgICAgZXZhbHVhdGVkOiBmYWxzZSxcbiAgICAgIGlzVmlwUnVzaCxcbiAgICAgIGFuaW1LZXksXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQWN0aXZlUmlkZXJzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgciBvZiB0aGlzLmFjdGl2ZVJpZGVycykge1xuICAgICAgci5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgci5iYWRnZUNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYWN0aXZlUmlkZXJzID0gW107XG4gIH1cblxuICBwcml2YXRlIG9uS2V5RG93bihlOiBLZXlib2FyZEV2ZW50KTogdm9pZCB7XG4gICAgaWYgKGUuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5odWQuc2V0TXV0ZUljb24obXV0ZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5jb2RlID09PSAnU3BhY2UnIHx8IGUuY29kZSA9PT0gJ0VudGVyJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSkge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnY29uZmlndXJpbmcnIHx8IHRoaXMuZ2F0ZS5sb2NrZWQpIHJldHVybjtcblxuICAgIGlmIChlLmNvZGUgPT09ICdBcnJvd0xlZnQnIHx8IGUuY29kZSA9PT0gJ0tleUEnKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLnNldEJvdW5kYXJ5KHRoaXMuZ2F0ZS5ib3VuZGFyeSAtIHRoaXMuY3VycmVudFJ1bGUudGlja1N0ZXApO1xuICAgIH0gZWxzZSBpZiAoZS5jb2RlID09PSAnQXJyb3dSaWdodCcgfHwgZS5jb2RlID09PSAnS2V5RCcpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc2V0Qm91bmRhcnkodGhpcy5nYXRlLmJvdW5kYXJ5ICsgdGhpcy5jdXJyZW50UnVsZS50aWNrU3RlcCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdBcnJvd1VwJyB8fCBlLmNvZGUgPT09ICdLZXlXJyB8fCBlLmNvZGUgPT09ICdLZXlDJyB8fCBlLmNvZGUgPT09ICdLZXlPJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy50b2dnbGVDaXJjbGUoKTtcbiAgICB9IGVsc2UgaWYgKGUuY29kZSA9PT0gJ0Fycm93RG93bicgfHwgZS5jb2RlID09PSAnS2V5UycgfHwgZS5jb2RlID09PSAnS2V5UScgfHwgZS5jb2RlID09PSAnS2V5RScpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMudG9nZ2xlUmF5KCk7XG4gICAgfSBlbHNlIGlmIChlLmNvZGUgPT09ICdTcGFjZScgfHwgZS5jb2RlID09PSAnRW50ZXInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB0aGlzLmxvY2tHYXRlKCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGFzZXJQdWxzZSArPSBkdCAqIDQuNTtcbiAgICB0aGlzLmRyYXdMYXNlckJlYW0oKTtcbiAgICB0aGlzLnVwZGF0ZUNvbmZldHRpKGR0KTtcblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyBTcGF3biBxdWV1ZWQgcmlkZXJzIGR1cmluZyB0ZXN0aW5nXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0ZXN0aW5nJyAmJiB0aGlzLnJpZGVyUXVldWUubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5zcGF3blRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuc3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIGNvbnN0IG5leHQgPSB0aGlzLnJpZGVyUXVldWUuc2hpZnQoKSE7XG4gICAgICAgIHRoaXMuc3Bhd25SaWRlcihuZXh0LCBmYWxzZSk7XG4gICAgICAgIHRoaXMuc3Bhd25UaW1lciA9IDEuMTU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGFjdGl2ZSByaWRlcnNcbiAgICBsZXQgd2F2ZUVycm9yVHJpZ2dlcmVkID0gZmFsc2U7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYWN0aXZlUmlkZXJzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5hY3RpdmVSaWRlcnNbaV07XG4gICAgICBjb25zdCBoZWFkT2Zmc2V0ID0gKHIuc3BlYy5raW5kID09PSAna2lkJyA/IDE0OCA6IDE3OCkgKiB0aGlzLndvcmxkU2NhbGU7XG5cbiAgICAgIGlmIChyLnN0YXRlID09PSAnYXBwcm9hY2hpbmcnKSB7XG4gICAgICAgIHIuc3ByaXRlLnggKz0gci5zcGVlZCAqIGR0O1xuICAgICAgICAvLyBDaGVjayBpZiByaWRlciByZWFjaGVkIHR1cm5zdGlsZSBnYXRlXG4gICAgICAgIGlmIChyLnNwcml0ZS54ID49IHRoaXMuZ2F0ZVggLSAyNCAqIHRoaXMud29ybGRTY2FsZSAmJiAhci5ldmFsdWF0ZWQpIHtcbiAgICAgICAgICByLmV2YWx1YXRlZCA9IHRydWU7XG5cbiAgICAgICAgICAvLyBJZiBWLkkuUC4gYXJyaXZlZCB3aGlsZSBzdGlsbCBjb25maWd1cmluZywgYXV0by1sb2NrIHdoYXRldmVyIHRoZSBwbGF5ZXIgZGlhbGVkIGluIVxuICAgICAgICAgIGlmICghdGhpcy5nYXRlLmxvY2tlZCkge1xuICAgICAgICAgICAgdGhpcy5nYXRlLmxvY2tlZCA9IHRydWU7XG4gICAgICAgICAgICB0aGlzLnBoYXNlID0gJ3Rlc3RpbmcnO1xuICAgICAgICAgICAgdGhpcy5sYXNlckNvbG9yTW9kZSA9ICdsb2NrZWQnO1xuICAgICAgICAgICAgdGhpcy5odWQuc2V0VmlwQmFubmVyKGZhbHNlKTtcbiAgICAgICAgICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGNvbnN0IGV4cGVjdGVkQWxsb3dlZCA9IGV2YWx1YXRlSW5lcXVhbGl0eShcbiAgICAgICAgICAgIHIuc3BlYy52YWx1ZSxcbiAgICAgICAgICAgIHRoaXMuY3VycmVudFJ1bGUuYm91bmRhcnksXG4gICAgICAgICAgICB0aGlzLmN1cnJlbnRSdWxlLmV4cGVjdGVkQ2lyY2xlLFxuICAgICAgICAgICAgdGhpcy5jdXJyZW50UnVsZS5leHBlY3RlZFJheVxuICAgICAgICAgICk7XG4gICAgICAgICAgY29uc3QgcGxheWVyQWxsb3dlZCA9IGV2YWx1YXRlSW5lcXVhbGl0eShcbiAgICAgICAgICAgIHIuc3BlYy52YWx1ZSxcbiAgICAgICAgICAgIHRoaXMuZ2F0ZS5ib3VuZGFyeSxcbiAgICAgICAgICAgIHRoaXMuZ2F0ZS5jaXJjbGUsXG4gICAgICAgICAgICB0aGlzLmdhdGUucmF5XG4gICAgICAgICAgKTtcblxuICAgICAgICAgIGlmIChleHBlY3RlZEFsbG93ZWQgPT09IHBsYXllckFsbG93ZWQpIHtcbiAgICAgICAgICAgIGNvbnN0IHB0cyA9IHIuc3BlYy5pc1ZpcCA/IDI1MCA6IDEwMDtcbiAgICAgICAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuICAgICAgICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcblxuICAgICAgICAgICAgaWYgKGV4cGVjdGVkQWxsb3dlZCkge1xuICAgICAgICAgICAgICByLnN0YXRlID0gJ3Bhc3NlZCc7XG4gICAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheSgnZGluZycpO1xuICAgICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NvbmZldHRpJywgeyB2b2x1bWU6IDAuNTUgfSk7XG4gICAgICAgICAgICAgIHRoaXMuc3Bhd25Db25mZXR0aSh0aGlzLmdhdGVYLCB0aGlzLmdyb3VuZFkgLSA5NSAqIHRoaXMud29ybGRTY2FsZSwgci5zcGVjLmlzVmlwID8gMjYgOiAxNik7XG4gICAgICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgICAgICAgICAgdGhpcy5nYXRlWCxcbiAgICAgICAgICAgICAgICB0aGlzLmdyb3VuZFkgLSAxNTUgKiB0aGlzLndvcmxkU2NhbGUsXG4gICAgICAgICAgICAgICAgci5zcGVjLmlzVmlwID8gYFYuSS5QLiBQQVNTISArJHtwdHN9YCA6IGBTQUZFIFBBU1MhICske3B0c31gLFxuICAgICAgICAgICAgICAgICcjMTBiOTgxJ1xuICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgci5zdGF0ZSA9ICd0dXJuZWRfYXdheSc7XG4gICAgICAgICAgICAgIHIuc3ByaXRlLnNldEZsaXBYKHRydWUpO1xuICAgICAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3R1cm5hd2F5Jyk7XG4gICAgICAgICAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoXG4gICAgICAgICAgICAgICAgdGhpcy5nYXRlWCxcbiAgICAgICAgICAgICAgICB0aGlzLmdyb3VuZFkgLSAxNTUgKiB0aGlzLndvcmxkU2NhbGUsXG4gICAgICAgICAgICAgICAgYEJMT0NLRUQhICske3B0c31gLFxuICAgICAgICAgICAgICAgICcjMzhiZGY4J1xuICAgICAgICAgICAgICApO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIC8vIFNhZmV0eSB2aW9sYXRpb24hXG4gICAgICAgICAgICByLnN0YXRlID0gJ2Vycm9yX3N0b3AnO1xuICAgICAgICAgICAgd2F2ZUVycm9yVHJpZ2dlcmVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuaGFuZGxlR2F0ZVZpb2xhdGlvbihyLnNwZWMudmFsdWUsIHBsYXllckFsbG93ZWQpO1xuICAgICAgICAgICAgYnJlYWs7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHIuc3RhdGUgPT09ICdwYXNzZWQnKSB7XG4gICAgICAgIHIuc3ByaXRlLnggKz0gci5zcGVlZCAqIDEuMTUgKiBkdDtcbiAgICAgIH0gZWxzZSBpZiAoci5zdGF0ZSA9PT0gJ3R1cm5lZF9hd2F5Jykge1xuICAgICAgICByLnNwcml0ZS54IC09IHIuc3BlZWQgKiAxLjEgKiBkdDtcbiAgICAgIH1cblxuICAgICAgci5iYWRnZUNvbnRhaW5lci5zZXRQb3NpdGlvbihyLnNwcml0ZS54LCB0aGlzLmdyb3VuZFkgLSBoZWFkT2Zmc2V0KTtcblxuICAgICAgLy8gQ3VsbCBvZmYtc2NyZWVuIGNvbXBsZXRlZCByaWRlcnNcbiAgICAgIGlmIChcbiAgICAgICAgKHIuc3RhdGUgPT09ICdwYXNzZWQnICYmIHIuc3ByaXRlLnggPiB0aGlzLnNjYWxlLndpZHRoICsgODApIHx8XG4gICAgICAgIChyLnN0YXRlID09PSAndHVybmVkX2F3YXknICYmIHIuc3ByaXRlLnggPCAtOTApXG4gICAgICApIHtcbiAgICAgICAgci5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICByLmJhZGdlQ29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5hY3RpdmVSaWRlcnMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmICh3YXZlRXJyb3JUcmlnZ2VyZWQpIHJldHVybjtcblxuICAgIC8vIENoZWNrIHdhdmUgY29tcGxldGlvblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAndGVzdGluZycgJiYgdGhpcy5yaWRlclF1ZXVlLmxlbmd0aCA9PT0gMCAmJiB0aGlzLmFjdGl2ZVJpZGVycy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuY29tcGxldGVXYXZlKCk7XG4gICAgfVxuXG4gICAgLy8gSGFuZGxlIGZlZWRiYWNrIC8gdHJhbnNpdGlvbiB0aW1lcnNcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2ZlZWRiYWNrJykge1xuICAgICAgdGhpcy5waGFzZVRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMucGhhc2VUaW1lciA8PSAwKSB7XG4gICAgICAgIGlmICh0aGlzLmxpdmVzIDw9IDApIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFJldHJ5IHNhbWUgd2F2ZSBjbGVhbmx5XG4gICAgICAgICAgdGhpcy5zdGFydFdhdmUodGhpcy53YXZlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ3RyYW5zaXRpb24nKSB7XG4gICAgICB0aGlzLnBoYXNlVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5waGFzZVRpbWVyIDw9IDApIHtcbiAgICAgICAgdGhpcy5zdGFydFdhdmUodGhpcy53YXZlICsgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVHYXRlVmlvbGF0aW9uKHJpZGVyVmFsdWU6IG51bWJlciwgcGxheWVyQWxsb3dlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAnZmVlZGJhY2snO1xuICAgIHRoaXMucGhhc2VUaW1lciA9IDIuNDtcbiAgICB0aGlzLmxhc2VyQ29sb3JNb2RlID0gJ2Vycm9yJztcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnJpZGVyUXVldWUgPSBbXTtcblxuICAgIHRoaXMuYXVkaW8ucGxheSgnYnV6emVyJyk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjAwLCAwLjAwOCk7XG5cbiAgICBjb25zdCBoZWFkbGluZSA9IHBsYXllckFsbG93ZWQgPyAnVU5TQUZFIFJJREVSIEFETUlUVEVEIScgOiAnVkFMSUQgUklERVIgQkxPQ0tFRCEnO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQodGhpcy5nYXRlWCwgdGhpcy5ncm91bmRZIC0gMTY1ICogdGhpcy53b3JsZFNjYWxlLCBoZWFkbGluZSwgJyNmNDNmNWUnKTtcblxuICAgIGNvbnN0IHJlYXNvbiA9IGRpYWdub3NlR2F0ZUVycm9yKHRoaXMuY3VycmVudFJ1bGUsIHRoaXMuZ2F0ZSwgcmlkZXJWYWx1ZSk7XG4gICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKGAke2hlYWRsaW5lfSAke3JlYXNvbn1gLCAnZXJyb3InLCAzNjAwKTtcbiAgICB0aGlzLnN5bmNIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVXYXZlKCk6IHZvaWQge1xuICAgIHRoaXMucGhhc2UgPSAndHJhbnNpdGlvbic7XG4gICAgdGhpcy5waGFzZVRpbWVyID0gMS40NTtcbiAgICB0aGlzLnNjb3JlICs9IDE1MDtcblxuICAgIC8vIENoZWNrIGF0dHJhY3Rpb24gYmx1ZXByaW50IHVubG9jayBldmVyeSAyIHdhdmVzICh3YXZlcyAyLCA0LCA2LCA4KVxuICAgIGxldCB1bmxvY2tlZFJpZGU6ICh0eXBlb2YgQVRUUkFDVElPTlMpW251bWJlcl0gfCBudWxsID0gbnVsbDtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IEFUVFJBQ1RJT05TLmxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAodGhpcy53YXZlID49IEFUVFJBQ1RJT05TW2ldLnVubG9ja0F0V2F2ZSAmJiB0aGlzLmJsdWVwcmludHMgPCBpICsgMSkge1xuICAgICAgICB0aGlzLmJsdWVwcmludHMgPSBpICsgMTtcbiAgICAgICAgdW5sb2NrZWRSaWRlID0gQVRUUkFDVElPTlNbaV07XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHVubG9ja2VkUmlkZSkge1xuICAgICAgdGhpcy5hdWRpby5wbGF5KCd1bmxvY2snKTtcbiAgICAgIHRoaXMuc3Bhd25Db25mZXR0aSh0aGlzLmdhdGVYLCB0aGlzLmdyb3VuZFkgLSAxNDAgKiB0aGlzLndvcmxkU2NhbGUsIDM2KTtcbiAgICAgIHRoaXMuaHVkLnNob3dVbmxvY2tCYW5uZXIodW5sb2NrZWRSaWRlLm5hbWUsIHVubG9ja2VkUmlkZS50YWdsaW5lKTtcbiAgICAgIHRoaXMucmVidWlsZFVubG9ja2VkU2t5bGluZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NvbmZldHRpJyk7XG4gICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soYFdhdmUgJHt0aGlzLndhdmV9IENsZWFyZWQhICsxNTAgU2FmZXR5IEJvbnVzYCwgJ3N1Y2Nlc3MnLCAxNDAwKTtcbiAgICB9XG5cbiAgICAvLyBQZXJzaXN0IGJlc3Qgc3RhdHNcbiAgICBjb25zdCB1cGRhdGVkOiBTYXZlUHJvZ3Jlc3MgPSB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnByb2dyZXNzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0V2F2ZTogTWF0aC5tYXgodGhpcy5wcm9ncmVzcy5iZXN0V2F2ZSwgdGhpcy53YXZlKSxcbiAgICAgIHVubG9ja2VkQmx1ZXByaW50czogTWF0aC5tYXgodGhpcy5wcm9ncmVzcy51bmxvY2tlZEJsdWVwcmludHMsIHRoaXMuYmx1ZXByaW50cyksXG4gICAgfTtcbiAgICB0aGlzLnByb2dyZXNzID0gdXBkYXRlZDtcbiAgICBzYXZlUHJvZ3Jlc3ModXBkYXRlZCk7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJHYW1lT3ZlcigpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5jbGVhckFjdGl2ZVJpZGVycygpO1xuICAgIHRoaXMuaHVkLnNldFZpcEJhbm5lcihmYWxzZSk7XG4gICAgY29uc3QgdXBkYXRlZDogU2F2ZVByb2dyZXNzID0ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5wcm9ncmVzcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgYmVzdFdhdmU6IE1hdGgubWF4KHRoaXMucHJvZ3Jlc3MuYmVzdFdhdmUsIHRoaXMud2F2ZSksXG4gICAgICB1bmxvY2tlZEJsdWVwcmludHM6IE1hdGgubWF4KHRoaXMucHJvZ3Jlc3MudW5sb2NrZWRCbHVlcHJpbnRzLCB0aGlzLmJsdWVwcmludHMpLFxuICAgIH07XG4gICAgdGhpcy5wcm9ncmVzcyA9IHVwZGF0ZWQ7XG4gICAgc2F2ZVByb2dyZXNzKHVwZGF0ZWQpO1xuICAgIHRoaXMuaHVkLnNob3dHYW1lT3Zlcih0aGlzLnNjb3JlLCB1cGRhdGVkLmhpZ2hTY29yZSwgdGhpcy5ibHVlcHJpbnRzLCB0aGlzLndhdmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFzZXJCZWFtKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sYXNlckdmeCkgcmV0dXJuO1xuICAgIHRoaXMubGFzZXJHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IGNvbG9yID1cbiAgICAgIHRoaXMubGFzZXJDb2xvck1vZGUgPT09ICdlcnJvcidcbiAgICAgICAgPyAweGY0M2Y1ZVxuICAgICAgICA6IHRoaXMubGFzZXJDb2xvck1vZGUgPT09ICdsb2NrZWQnXG4gICAgICAgICAgPyAweDEwYjk4MVxuICAgICAgICAgIDogMHgyMmQzZWU7XG4gICAgY29uc3QgcHVsc2UgPSAwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMubGFzZXJQdWxzZSk7XG5cbiAgICAvLyBCZWFtIGZyb20gZW5naW5lZXIncyBjYWxpYnJhdG9yIHRvb2wgdG8gdHVybnN0aWxlIGVtaXR0ZXJcbiAgICBjb25zdCBzdGFydFggPSB0aGlzLmVuZ2luZWVyWCAtIDI0ICogdGhpcy53b3JsZFNjYWxlO1xuICAgIGNvbnN0IHN0YXJ0WSA9IHRoaXMuZ3JvdW5kWSAtIDc4ICogdGhpcy53b3JsZFNjYWxlO1xuICAgIGNvbnN0IGVuZFggPSB0aGlzLmdhdGVYICsgMzQgKiB0aGlzLndvcmxkU2NhbGU7XG4gICAgY29uc3QgZW5kWSA9IHRoaXMuZ3JvdW5kWSAtIDg2ICogdGhpcy53b3JsZFNjYWxlO1xuXG4gICAgdGhpcy5sYXNlckdmeC5saW5lU3R5bGUoOCAqIHRoaXMud29ybGRTY2FsZSwgY29sb3IsIDAuMjUgKiBwdWxzZSk7XG4gICAgdGhpcy5sYXNlckdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmxhc2VyR2Z4Lm1vdmVUbyhzdGFydFgsIHN0YXJ0WSk7XG4gICAgdGhpcy5sYXNlckdmeC5saW5lVG8oZW5kWCwgZW5kWSk7XG4gICAgdGhpcy5sYXNlckdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICB0aGlzLmxhc2VyR2Z4LmxpbmVTdHlsZSgzICogdGhpcy53b3JsZFNjYWxlLCBjb2xvciwgMC45KTtcbiAgICB0aGlzLmxhc2VyR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMubGFzZXJHZngubW92ZVRvKHN0YXJ0WCwgc3RhcnRZKTtcbiAgICB0aGlzLmxhc2VyR2Z4LmxpbmVUbyhlbmRYLCBlbmRZKTtcbiAgICB0aGlzLmxhc2VyR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIFZlcnRpY2FsIGxhc2VyIHNjYW4gY3VydGFpbiBpbnNpZGUgdGhlIHR1cm5zdGlsZSBhcmNoXG4gICAgY29uc3QgZ2F0ZVRvcCA9IHRoaXMuZ3JvdW5kWSAtIDEyNSAqIHRoaXMud29ybGRTY2FsZTtcbiAgICBjb25zdCBnYXRlQm90ID0gdGhpcy5ncm91bmRZIC0gOCAqIHRoaXMud29ybGRTY2FsZTtcbiAgICB0aGlzLmxhc2VyR2Z4LmxpbmVTdHlsZSg2ICogdGhpcy53b3JsZFNjYWxlLCBjb2xvciwgMC4yMiAqIHB1bHNlKTtcbiAgICB0aGlzLmxhc2VyR2Z4LmJlZ2luUGF0aCgpO1xuICAgIHRoaXMubGFzZXJHZngubW92ZVRvKHRoaXMuZ2F0ZVgsIGdhdGVUb3ApO1xuICAgIHRoaXMubGFzZXJHZngubGluZVRvKHRoaXMuZ2F0ZVgsIGdhdGVCb3QpO1xuICAgIHRoaXMubGFzZXJHZnguc3Ryb2tlUGF0aCgpO1xuXG4gICAgdGhpcy5sYXNlckdmeC5saW5lU3R5bGUoMi41ICogdGhpcy53b3JsZFNjYWxlLCBjb2xvciwgMC44NSk7XG4gICAgdGhpcy5sYXNlckdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmxhc2VyR2Z4Lm1vdmVUbyh0aGlzLmdhdGVYLCBnYXRlVG9wKTtcbiAgICB0aGlzLmxhc2VyR2Z4LmxpbmVUbyh0aGlzLmdhdGVYLCBnYXRlQm90KTtcbiAgICB0aGlzLmxhc2VyR2Z4LnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Db25mZXR0aSh4OiBudW1iZXIsIHk6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFsweGZiYmYyNCwgMHgyMmQzZWUsIDB4ZjQzZjVlLCAweDEwYjk4MSwgMHhhODU1ZjcsIDB4ZmZmZmZmXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC1NYXRoLlBJICogMC45LCAtTWF0aC5QSSAqIDAuMSk7XG4gICAgICBjb25zdCBzcGVlZCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxMzAsIDMxMCk7XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5hZGRcbiAgICAgICAgLnJlY3RhbmdsZSh4LCB5LCBQaGFzZXIuTWF0aC5CZXR3ZWVuKDYsIDExKSwgUGhhc2VyLk1hdGguQmV0d2Vlbig1LCA5KSwgY29sb3JzW2kgJSBjb2xvcnMubGVuZ3RoXSlcbiAgICAgICAgLnNldERlcHRoKDIyKTtcbiAgICAgIHRoaXMuY29uZmV0dGkucHVzaCh7XG4gICAgICAgIHJlY3QsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNjAsXG4gICAgICAgIHJvdFNwZWVkOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTgsIDgpLFxuICAgICAgICBsaWZlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC43NSwgMS4zNSksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUNvbmZldHRpKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5jb25mZXR0aS5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuY29uZmV0dGlbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBwLnZ5ICs9IDQ4MCAqIGR0O1xuICAgICAgcC5yZWN0LnggKz0gcC52eCAqIGR0O1xuICAgICAgcC5yZWN0LnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC5yZWN0LnJvdGF0aW9uICs9IHAucm90U3BlZWQgKiBkdDtcbiAgICAgIHAucmVjdC5zZXRBbHBoYShNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBwLmxpZmUgKiAyKSkpO1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHAucmVjdC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuY29uZmV0dGkuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ1RleHQoeDogbnVtYmVyLCB5OiBudW1iZXIsIG1zZzogc3RyaW5nLCBjb2xvckhleDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KHgsIHksIG1zZywge1xuICAgICAgICBmb250RmFtaWx5OiAnTGlsaXRhT25lLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6IGAke01hdGgucm91bmQoMjIgKiB0aGlzLndvcmxkU2NhbGUpfXB4YCxcbiAgICAgICAgY29sb3I6IGNvbG9ySGV4LFxuICAgICAgICBzdHJva2U6ICcjMGMyNDQ0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjQpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSA0OCAqIHRoaXMud29ybGRTY2FsZSxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDEwNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jSHVkKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5odWQpIHJldHVybjtcbiAgICB0aGlzLmh1ZC5zeW5jU3RhdGUodGhpcy5nZXRTbmFwc2hvdCgpLCB0aGlzLmN1cnJlbnRSdWxlKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnByb2dyZXNzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIHdhdmU6IHRoaXMud2F2ZSxcbiAgICAgIGJsdWVwcmludHM6IHRoaXMuYmx1ZXByaW50cyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBnYXRlOiB7IC4uLnRoaXMuZ2F0ZSB9LFxuICAgICAgdGFyZ2V0OiB7XG4gICAgICAgIGJvdW5kYXJ5OiB0aGlzLmN1cnJlbnRSdWxlLmJvdW5kYXJ5LFxuICAgICAgICBjaXJjbGU6IHRoaXMuY3VycmVudFJ1bGUuZXhwZWN0ZWRDaXJjbGUsXG4gICAgICAgIHJheTogdGhpcy5jdXJyZW50UnVsZS5leHBlY3RlZFJheSxcbiAgICAgICAgb3BlcmF0b3I6IHRoaXMuY3VycmVudFJ1bGUub3BlcmF0b3IsXG4gICAgICAgIHJ1bGVUZXh0OiBgJHt0aGlzLmN1cnJlbnRSdWxlLnBocmFzZVByZWZpeH0gJHt0aGlzLmN1cnJlbnRSdWxlLmJvdW5kYXJ5fSAke3RoaXMuY3VycmVudFJ1bGUudW5pdH1gLFxuICAgICAgfSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZW5naW5lZXJYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmdyb3VuZFkpLFxuICAgICAgfSxcbiAgICAgIGFjdGl2ZVJpZGVyczogdGhpcy5hY3RpdmVSaWRlcnMubGVuZ3RoLFxuICAgIH07XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFNGWF9UUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9wYXJrX3RoZW1lLm1wMycsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL2NsaWNrLndhdicsXG4gIHRvZ2dsZTogJ2Fzc2V0cy9hdWRpby90b2dnbGUud2F2JyxcbiAgbGFzZXJfbG9jazogJ2Fzc2V0cy9hdWRpby9sYXNlcl9sb2NrLndhdicsXG4gIGRpbmc6ICdhc3NldHMvYXVkaW8vZGluZy53YXYnLFxuICBjb25mZXR0aTogJ2Fzc2V0cy9hdWRpby9jb25mZXR0aS53YXYnLFxuICBidXp6ZXI6ICdhc3NldHMvYXVkaW8vYnV6emVyLndhdicsXG4gIHZpcF9zaXJlbjogJ2Fzc2V0cy9hdWRpby92aXBfc2lyZW4ud2F2JyxcbiAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3VubG9jay53YXYnLFxuICB0dXJuYXdheTogJ2Fzc2V0cy9hdWRpby90dXJuYXdheS53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFBhcmtBdWRpbyB7XG4gIHByaXZhdGUgbWFuYWdlcjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGluaXRTdGFydGVkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBwcml2YXRlIGJnbVJlcXVlc3RlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1hbmFnZXIgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2luZXF1YWxpdHlfZ2F0ZWtlZXBlcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5pbml0U3RhcnRlZCkgcmV0dXJuO1xuICAgIHRoaXMuaW5pdFN0YXJ0ZWQgPSB0cnVlO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCByZXMgPSBhd2FpdCB0aGlzLm1hbmFnZXIubG9hZChTRlhfVFJBQ0tTKTtcbiAgICAgIGZvciAoY29uc3QgayBvZiByZXMubG9hZGVkKSB7XG4gICAgICAgIHRoaXMubG9hZGVkS2V5cy5hZGQoayk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5iZ21SZXF1ZXN0ZWQgJiYgIXRoaXMuYmdtU3RhcnRlZCAmJiB0aGlzLmxvYWRlZEtleXMuaGFzKCdiZ20nKSkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1hbmFnZXIucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGlmIGF1ZGlvIGZhaWxzIGluIGhlYWRsZXNzL3Jlc3RyaWN0ZWQgY29udGV4dHNcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmJnbVJlcXVlc3RlZCA9IHRydWU7XG4gICAgdHJ5IHtcbiAgICAgIHRoaXMubWFuYWdlci51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5iZ21TdGFydGVkICYmIHRoaXMubG9hZGVkS2V5cy5oYXMoJ2JnbScpKSB7XG4gICAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICAgIHRoaXMubWFuYWdlci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgYXV0b3BsYXkgZXJyb3JzIHByaW9yIHRvIGdlc3R1cmVcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleToga2V5b2YgdHlwZW9mIFNGWF9UUkFDS1MsIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubG9hZGVkS2V5cy5oYXMoa2V5KSkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICB0aGlzLm1hbmFnZXIucGxheVNmeChrZXksIG9wdHMpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGlmIGNvbnRleHQgbG9ja2VkXG4gICAgfVxuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tYW5hZ2VyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWFuYWdlci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IENpcmNsZVR5cGUsIEluZXF1YWxpdHlPcCwgUmF5RGlyLCBSaWRlQXR0cmFjdGlvbiwgUmlkZXJTcGVjLCBXYXZlUnVsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQVRUUkFDVElPTlM6IFJpZGVBdHRyYWN0aW9uW10gPSBbXG4gIHtcbiAgICBpZDogJ2NvYXN0ZXInLFxuICAgIG5hbWU6ICdUdXJibyBMb29wIENvYXN0ZXInLFxuICAgIGljb25GcmFtZTogMCxcbiAgICB1bmxvY2tBdFdhdmU6IDIsXG4gICAgdGFnbGluZTogJ1RyaXBsZS1sb29wIGJsdWVwcmludCB1bmxvY2tlZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdmZXJyaXMnLFxuICAgIG5hbWU6ICdTa3lsaW5lIEZlcnJpcyBXaGVlbCcsXG4gICAgaWNvbkZyYW1lOiAxLFxuICAgIHVubG9ja0F0V2F2ZTogNCxcbiAgICB0YWdsaW5lOiAnUGFub3JhbWljIGdvbmRvbGEgYmx1ZXByaW50IHVubG9ja2VkIScsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2Ryb3AnLFxuICAgIG5hbWU6ICdHcmF2aXR5IERyb3AgVG93ZXInLFxuICAgIGljb25GcmFtZTogMixcbiAgICB1bmxvY2tBdFdhdmU6IDYsXG4gICAgdGFnbGluZTogJ0ZyZWVmYWxsIHRvd2VyIGJsdWVwcmludCB1bmxvY2tlZCEnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdidW1wZXInLFxuICAgIG5hbWU6ICdWb2x0IEJ1bXBlciBBcmVuYScsXG4gICAgaWNvbkZyYW1lOiAzLFxuICAgIHVubG9ja0F0V2F2ZTogOCxcbiAgICB0YWdsaW5lOiAnRWxlY3RyaWMgYnVtcGVyIGFyZW5hIHVubG9ja2VkIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVJbmVxdWFsaXR5KHZhbHVlOiBudW1iZXIsIGJvdW5kYXJ5OiBudW1iZXIsIGNpcmNsZTogQ2lyY2xlVHlwZSwgcmF5OiBSYXlEaXIpOiBib29sZWFuIHtcbiAgaWYgKHJheSA9PT0gJ3JpZ2h0Jykge1xuICAgIHJldHVybiBjaXJjbGUgPT09ICdjbG9zZWQnID8gdmFsdWUgPj0gYm91bmRhcnkgOiB2YWx1ZSA+IGJvdW5kYXJ5O1xuICB9XG4gIHJldHVybiBjaXJjbGUgPT09ICdjbG9zZWQnID8gdmFsdWUgPD0gYm91bmRhcnkgOiB2YWx1ZSA8IGJvdW5kYXJ5O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gb3BlcmF0b3JUb1BhcnRzKG9wOiBJbmVxdWFsaXR5T3ApOiB7IGNpcmNsZTogQ2lyY2xlVHlwZTsgcmF5OiBSYXlEaXIgfSB7XG4gIHN3aXRjaCAob3ApIHtcbiAgICBjYXNlICc+PSc6XG4gICAgICByZXR1cm4geyBjaXJjbGU6ICdjbG9zZWQnLCByYXk6ICdyaWdodCcgfTtcbiAgICBjYXNlICc+JzpcbiAgICAgIHJldHVybiB7IGNpcmNsZTogJ29wZW4nLCByYXk6ICdyaWdodCcgfTtcbiAgICBjYXNlICc8PSc6XG4gICAgICByZXR1cm4geyBjaXJjbGU6ICdjbG9zZWQnLCByYXk6ICdsZWZ0JyB9O1xuICAgIGNhc2UgJzwnOlxuICAgICAgcmV0dXJuIHsgY2lyY2xlOiAnb3BlbicsIHJheTogJ2xlZnQnIH07XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHBhcnRzVG9TeW1ib2woY2lyY2xlOiBDaXJjbGVUeXBlLCByYXk6IFJheURpcik6IHN0cmluZyB7XG4gIGlmIChyYXkgPT09ICdyaWdodCcpIHJldHVybiBjaXJjbGUgPT09ICdjbG9zZWQnID8gJ1x1MjI2NScgOiAnPic7XG4gIHJldHVybiBjaXJjbGUgPT09ICdjbG9zZWQnID8gJ1x1MjI2NCcgOiAnPCc7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBkaWFnbm9zZUdhdGVFcnJvcihcbiAgcnVsZTogV2F2ZVJ1bGUsXG4gIGFjdHVhbDogeyBib3VuZGFyeTogbnVtYmVyOyBjaXJjbGU6IENpcmNsZVR5cGU7IHJheTogUmF5RGlyIH0sXG4gIHRyaWdnZXJSaWRlclZhbHVlPzogbnVtYmVyXG4pOiBzdHJpbmcge1xuICBjb25zdCBwaHJhc2UgPSBgXCIke3J1bGUucGhyYXNlUHJlZml4fSAke3J1bGUuYm91bmRhcnl9ICR7cnVsZS51bml0fVwiYDtcbiAgaWYgKGFjdHVhbC5ib3VuZGFyeSAhPT0gcnVsZS5ib3VuZGFyeSkge1xuICAgIHJldHVybiBgQm91bmRhcnkgc2V0IHRvICR7YWN0dWFsLmJvdW5kYXJ5fSAke3J1bGUudW5pdH0sIGJ1dCAke3BocmFzZX0gc3RhcnRzIGF0ICR7cnVsZS5ib3VuZGFyeX0gJHtydWxlLnVuaXR9IWA7XG4gIH1cbiAgaWYgKGFjdHVhbC5yYXkgIT09IHJ1bGUuZXhwZWN0ZWRSYXkpIHtcbiAgICBjb25zdCBkaXJMYWJlbCA9IHJ1bGUuZXhwZWN0ZWRSYXkgPT09ICdyaWdodCcgPyAnUklHSFQgKFx1MjVCNiknIDogJ0xFRlQgKFx1MjVDMCknO1xuICAgIHJldHVybiBgUmF5IGFpbWVkIHRoZSB3cm9uZyB3YXkhICR7cGhyYXNlfSBhY2NlcHRzIHZhbHVlcyB0byB0aGUgJHtkaXJMYWJlbH0uYDtcbiAgfVxuICBpZiAoYWN0dWFsLmNpcmNsZSAhPT0gcnVsZS5leHBlY3RlZENpcmNsZSkge1xuICAgIGNvbnN0IHZhbFN0ciA9IGAke3RyaWdnZXJSaWRlclZhbHVlID8/IHJ1bGUuYm91bmRhcnl9ICR7cnVsZS51bml0fWA7XG4gICAgaWYgKHJ1bGUuZXhwZWN0ZWRDaXJjbGUgPT09ICdjbG9zZWQnKSB7XG4gICAgICByZXR1cm4gYCR7dmFsU3RyfSBJUyBhbGxvd2VkIGZvciAke3BocmFzZX0gXHUyMDE0IG5lZWRzIGEgQ0xPU0VEIGNpcmNsZSAoXHUyNUNGKSFgO1xuICAgIH1cbiAgICByZXR1cm4gYCR7dmFsU3RyfSBpcyBOT1QgYWxsb3dlZCBmb3IgJHtwaHJhc2V9IFx1MjAxNCBuZWVkcyBhbiBPUEVOIGNpcmNsZSAoXHUyNUNCKSFgO1xuICB9XG4gIHJldHVybiBgQ2hlY2sgdGhlIGJvdW5kYXJ5IGNpcmNsZSBhbmQgcmF5IGZvciAke3BocmFzZX0uYDtcbn1cblxuaW50ZXJmYWNlIFJhd1dhdmVUZW1wbGF0ZSB7XG4gIHJpZGVJbmRleDogbnVtYmVyO1xuICBtZXRyaWNOYW1lOiAnSGVpZ2h0JyB8ICdXZWlnaHQnO1xuICB2YXJpYWJsZTogJ2gnIHwgJ3cnO1xuICB1bml0OiAnY20nIHwgJ2tnJztcbiAgcGhyYXNlUHJlZml4OiBzdHJpbmc7XG4gIGJvdW5kYXJ5OiBudW1iZXI7XG4gIG9wZXJhdG9yOiBJbmVxdWFsaXR5T3A7XG4gIG1pblRpY2s6IG51bWJlcjtcbiAgbWF4VGljazogbnVtYmVyO1xuICB0aWNrU3RlcDogbnVtYmVyO1xuICByaWRlclZhbHVlczogbnVtYmVyW107XG4gIGhhc1ZpcFJ1c2g6IGJvb2xlYW47XG4gIHR1dG9yaWFsSGludD86IHN0cmluZztcbn1cblxuY29uc3QgSEFORENSQUZURURfV0FWRVM6IFJhd1dhdmVUZW1wbGF0ZVtdID0gW1xuICB7XG4gICAgcmlkZUluZGV4OiAwLFxuICAgIG1ldHJpY05hbWU6ICdIZWlnaHQnLFxuICAgIHZhcmlhYmxlOiAnaCcsXG4gICAgdW5pdDogJ2NtJyxcbiAgICBwaHJhc2VQcmVmaXg6ICdBdCBsZWFzdCcsXG4gICAgYm91bmRhcnk6IDEyMCxcbiAgICBvcGVyYXRvcjogJz49JyxcbiAgICBtaW5UaWNrOiAxMDAsXG4gICAgbWF4VGljazogMTQwLFxuICAgIHRpY2tTdGVwOiA1LFxuICAgIHJpZGVyVmFsdWVzOiBbMTEwLCAxMjAsIDEzNV0sXG4gICAgaGFzVmlwUnVzaDogZmFsc2UsXG4gICAgdHV0b3JpYWxIaW50OiAnVGFwIDEyMCBvbiB0aGUgbGluZSBcdTIwMjIgUGljayBDTE9TRUQgKFx1MjVDRikgXHUyMDIyIEFpbSBSQVkgUklHSFQgKFx1MjVCNikgXHUyMDIyIFByZXNzIExPQ0sgR0FURSEnLFxuICB9LFxuICB7XG4gICAgcmlkZUluZGV4OiAzLFxuICAgIG1ldHJpY05hbWU6ICdXZWlnaHQnLFxuICAgIHZhcmlhYmxlOiAndycsXG4gICAgdW5pdDogJ2tnJyxcbiAgICBwaHJhc2VQcmVmaXg6ICdVbmRlcicsXG4gICAgYm91bmRhcnk6IDUwLFxuICAgIG9wZXJhdG9yOiAnPCcsXG4gICAgbWluVGljazogMzAsXG4gICAgbWF4VGljazogNzAsXG4gICAgdGlja1N0ZXA6IDUsXG4gICAgcmlkZXJWYWx1ZXM6IFs0MiwgNTAsIDU4XSxcbiAgICBoYXNWaXBSdXNoOiBmYWxzZSxcbiAgICB0dXRvcmlhbEhpbnQ6ICdcIlVuZGVyIDUwIGtnXCIgZXhjbHVkZXMgNTAgXHUyMDE0IHVzZSBhbiBPUEVOIGNpcmNsZSAoXHUyNUNCKSBhbmQgYWltIExFRlQgKFx1MjVDMCkhJyxcbiAgfSxcbiAge1xuICAgIHJpZGVJbmRleDogMSxcbiAgICBtZXRyaWNOYW1lOiAnSGVpZ2h0JyxcbiAgICB2YXJpYWJsZTogJ2gnLFxuICAgIHVuaXQ6ICdjbScsXG4gICAgcGhyYXNlUHJlZml4OiAnT3ZlcicsXG4gICAgYm91bmRhcnk6IDExNSxcbiAgICBvcGVyYXRvcjogJz4nLFxuICAgIG1pblRpY2s6IDk1LFxuICAgIG1heFRpY2s6IDEzNSxcbiAgICB0aWNrU3RlcDogNSxcbiAgICByaWRlclZhbHVlczogWzExNSwgMTI4LCAxMDVdLFxuICAgIGhhc1ZpcFJ1c2g6IHRydWUsXG4gIH0sXG4gIHtcbiAgICByaWRlSW5kZXg6IDIsXG4gICAgbWV0cmljTmFtZTogJ0hlaWdodCcsXG4gICAgdmFyaWFibGU6ICdoJyxcbiAgICB1bml0OiAnY20nLFxuICAgIHBocmFzZVByZWZpeDogJ05vIG1vcmUgdGhhbicsXG4gICAgYm91bmRhcnk6IDE0MCxcbiAgICBvcGVyYXRvcjogJzw9JyxcbiAgICBtaW5UaWNrOiAxMjAsXG4gICAgbWF4VGljazogMTYwLFxuICAgIHRpY2tTdGVwOiA1LFxuICAgIHJpZGVyVmFsdWVzOiBbMTMwLCAxNDAsIDE1Ml0sXG4gICAgaGFzVmlwUnVzaDogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICByaWRlSW5kZXg6IDAsXG4gICAgbWV0cmljTmFtZTogJ1dlaWdodCcsXG4gICAgdmFyaWFibGU6ICd3JyxcbiAgICB1bml0OiAna2cnLFxuICAgIHBocmFzZVByZWZpeDogJ0F0IG1vc3QnLFxuICAgIGJvdW5kYXJ5OiA4MCxcbiAgICBvcGVyYXRvcjogJzw9JyxcbiAgICBtaW5UaWNrOiA2MCxcbiAgICBtYXhUaWNrOiAxMDAsXG4gICAgdGlja1N0ZXA6IDUsXG4gICAgcmlkZXJWYWx1ZXM6IFs3MiwgODAsIDkyXSxcbiAgICBoYXNWaXBSdXNoOiB0cnVlLFxuICB9LFxuICB7XG4gICAgcmlkZUluZGV4OiAyLFxuICAgIG1ldHJpY05hbWU6ICdIZWlnaHQnLFxuICAgIHZhcmlhYmxlOiAnaCcsXG4gICAgdW5pdDogJ2NtJyxcbiAgICBwaHJhc2VQcmVmaXg6ICdHcmVhdGVyIHRoYW4nLFxuICAgIGJvdW5kYXJ5OiAxMjUsXG4gICAgb3BlcmF0b3I6ICc+JyxcbiAgICBtaW5UaWNrOiAxMDUsXG4gICAgbWF4VGljazogMTQ1LFxuICAgIHRpY2tTdGVwOiA1LFxuICAgIHJpZGVyVmFsdWVzOiBbMTIwLCAxMjUsIDEzOF0sXG4gICAgaGFzVmlwUnVzaDogZmFsc2UsXG4gIH0sXG4gIHtcbiAgICByaWRlSW5kZXg6IDEsXG4gICAgbWV0cmljTmFtZTogJ1dlaWdodCcsXG4gICAgdmFyaWFibGU6ICd3JyxcbiAgICB1bml0OiAna2cnLFxuICAgIHBocmFzZVByZWZpeDogJ01pbmltdW0nLFxuICAgIGJvdW5kYXJ5OiA0NSxcbiAgICBvcGVyYXRvcjogJz49JyxcbiAgICBtaW5UaWNrOiAyNSxcbiAgICBtYXhUaWNrOiA2NSxcbiAgICB0aWNrU3RlcDogNSxcbiAgICByaWRlclZhbHVlczogWzM4LCA0NSwgNTZdLFxuICAgIGhhc1ZpcFJ1c2g6IHRydWUsXG4gIH0sXG4gIHtcbiAgICByaWRlSW5kZXg6IDMsXG4gICAgbWV0cmljTmFtZTogJ0hlaWdodCcsXG4gICAgdmFyaWFibGU6ICdoJyxcbiAgICB1bml0OiAnY20nLFxuICAgIHBocmFzZVByZWZpeDogJ0xlc3MgdGhhbicsXG4gICAgYm91bmRhcnk6IDEzMCxcbiAgICBvcGVyYXRvcjogJzwnLFxuICAgIG1pblRpY2s6IDExMCxcbiAgICBtYXhUaWNrOiAxNTAsXG4gICAgdGlja1N0ZXA6IDUsXG4gICAgcmlkZXJWYWx1ZXM6IFsxMTgsIDEzMCwgMTQyXSxcbiAgICBoYXNWaXBSdXNoOiB0cnVlLFxuICB9LFxuXTtcblxuY29uc3QgUEhSQVNFU19CWV9PUDogUmVjb3JkPEluZXF1YWxpdHlPcCwgeyBoZWlnaHQ6IHN0cmluZ1tdOyB3ZWlnaHQ6IHN0cmluZ1tdIH0+ID0ge1xuICAnPj0nOiB7XG4gICAgaGVpZ2h0OiBbJ0F0IGxlYXN0JywgJ01pbmltdW0nLCAnTm8gbGVzcyB0aGFuJ10sXG4gICAgd2VpZ2h0OiBbJ0F0IGxlYXN0JywgJ01pbmltdW0nLCAnTm8gbGVzcyB0aGFuJ10sXG4gIH0sXG4gICc+Jzoge1xuICAgIGhlaWdodDogWydPdmVyJywgJ0dyZWF0ZXIgdGhhbicsICdUYWxsZXIgdGhhbiddLFxuICAgIHdlaWdodDogWydPdmVyJywgJ0dyZWF0ZXIgdGhhbicsICdNb3JlIHRoYW4nXSxcbiAgfSxcbiAgJzw9Jzoge1xuICAgIGhlaWdodDogWydBdCBtb3N0JywgJ05vIG1vcmUgdGhhbicsICdNYXhpbXVtJ10sXG4gICAgd2VpZ2h0OiBbJ0F0IG1vc3QnLCAnTm8gbW9yZSB0aGFuJywgJ01heGltdW0nXSxcbiAgfSxcbiAgJzwnOiB7XG4gICAgaGVpZ2h0OiBbJ1VuZGVyJywgJ0xlc3MgdGhhbicsICdTaG9ydGVyIHRoYW4nXSxcbiAgICB3ZWlnaHQ6IFsnVW5kZXInLCAnTGVzcyB0aGFuJywgJ0JlbG93J10sXG4gIH0sXG59O1xuXG5mdW5jdGlvbiBidWlsZFJpZGVyU3BlY3ModmFsdWVzOiBudW1iZXJbXSwgbWV0cmljOiAnSGVpZ2h0JyB8ICdXZWlnaHQnLCBoYXNWaXBSdXNoOiBib29sZWFuKTogUmlkZXJTcGVjW10ge1xuICByZXR1cm4gdmFsdWVzLm1hcCgodmFsLCBpZHgpID0+IHtcbiAgICBjb25zdCBpc1ZpcCA9IGhhc1ZpcFJ1c2ggJiYgaWR4ID09PSAwO1xuICAgIGNvbnN0IGtpbmQ6IFJpZGVyU3BlY1sna2luZCddID0gaXNWaXBcbiAgICAgID8gJ3ZpcCdcbiAgICAgIDogbWV0cmljID09PSAnSGVpZ2h0J1xuICAgICAgICA/IHZhbCA8IDEyNVxuICAgICAgICAgID8gJ2tpZCdcbiAgICAgICAgICA6ICdhZHVsdCdcbiAgICAgICAgOiB2YWwgPCA1MFxuICAgICAgICAgID8gJ2tpZCdcbiAgICAgICAgICA6ICdhZHVsdCc7XG4gICAgcmV0dXJuIHsgdmFsdWU6IHZhbCwga2luZCwgaXNWaXAgfTtcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRXYXZlUnVsZSh3YXZlTnVtYmVyOiBudW1iZXIpOiBXYXZlUnVsZSB7XG4gIGlmICh3YXZlTnVtYmVyIDw9IEhBTkRDUkFGVEVEX1dBVkVTLmxlbmd0aCkge1xuICAgIGNvbnN0IHQgPSBIQU5EQ1JBRlRFRF9XQVZFU1t3YXZlTnVtYmVyIC0gMV07XG4gICAgY29uc3QgcGFydHMgPSBvcGVyYXRvclRvUGFydHModC5vcGVyYXRvcik7XG4gICAgcmV0dXJuIHtcbiAgICAgIHdhdmVOdW1iZXIsXG4gICAgICByaWRlSW5kZXg6IHQucmlkZUluZGV4LFxuICAgICAgbWV0cmljTmFtZTogdC5tZXRyaWNOYW1lLFxuICAgICAgdmFyaWFibGU6IHQudmFyaWFibGUsXG4gICAgICB1bml0OiB0LnVuaXQsXG4gICAgICBwaHJhc2VQcmVmaXg6IHQucGhyYXNlUHJlZml4LFxuICAgICAgYm91bmRhcnk6IHQuYm91bmRhcnksXG4gICAgICBvcGVyYXRvcjogdC5vcGVyYXRvcixcbiAgICAgIGV4cGVjdGVkQ2lyY2xlOiBwYXJ0cy5jaXJjbGUsXG4gICAgICBleHBlY3RlZFJheTogcGFydHMucmF5LFxuICAgICAgbWluVGljazogdC5taW5UaWNrLFxuICAgICAgbWF4VGljazogdC5tYXhUaWNrLFxuICAgICAgdGlja1N0ZXA6IHQudGlja1N0ZXAsXG4gICAgICByaWRlcnM6IGJ1aWxkUmlkZXJTcGVjcyh0LnJpZGVyVmFsdWVzLCB0Lm1ldHJpY05hbWUsIHQuaGFzVmlwUnVzaCksXG4gICAgICBoYXNWaXBSdXNoOiB0Lmhhc1ZpcFJ1c2gsXG4gICAgICB0dXRvcmlhbEhpbnQ6IHQudHV0b3JpYWxIaW50LFxuICAgIH07XG4gIH1cblxuICAvLyBFbmRsZXNzIHByb2NlZHVyYWwgd2F2ZXMgYmV5b25kIHdhdmUgOCAoZGV0ZXJtaW5pc3RpYyBwZXIgd2F2ZU51bWJlcilcbiAgY29uc3Qgb3BzOiBJbmVxdWFsaXR5T3BbXSA9IFsnPj0nLCAnPCcsICc+JywgJzw9J107XG4gIGNvbnN0IG9wID0gb3BzWyh3YXZlTnVtYmVyICogMyArIDEpICUgb3BzLmxlbmd0aF07XG4gIGNvbnN0IGlzSGVpZ2h0ID0gd2F2ZU51bWJlciAlIDIgPT09IDE7XG4gIGNvbnN0IHRpY2tTdGVwID0gNTtcbiAgY29uc3QgYmFzZUJvdW5kYXJ5ID0gaXNIZWlnaHRcbiAgICA/IDEwNSArICgod2F2ZU51bWJlciAqIDcpICUgOCkgKiA1XG4gICAgOiA0MCArICgod2F2ZU51bWJlciAqIDUpICUgOSkgKiA1O1xuICBjb25zdCBtaW5UaWNrID0gYmFzZUJvdW5kYXJ5IC0gMjA7XG4gIGNvbnN0IG1heFRpY2sgPSBiYXNlQm91bmRhcnkgKyAyMDtcbiAgY29uc3QgcGhyYXNlcyA9IFBIUkFTRVNfQllfT1Bbb3BdW2lzSGVpZ2h0ID8gJ2hlaWdodCcgOiAnd2VpZ2h0J107XG4gIGNvbnN0IHBocmFzZVByZWZpeCA9IHBocmFzZXNbd2F2ZU51bWJlciAlIHBocmFzZXMubGVuZ3RoXTtcbiAgY29uc3QgcGFydHMgPSBvcGVyYXRvclRvUGFydHMob3ApO1xuICBjb25zdCBoYXNWaXBSdXNoID0gd2F2ZU51bWJlciAlIDIgPT09IDA7XG5cbiAgY29uc3QgcmlkZXJWYWx1ZXMgPSBbXG4gICAgYmFzZUJvdW5kYXJ5LFxuICAgIGJhc2VCb3VuZGFyeSAtIDEyLFxuICAgIGJhc2VCb3VuZGFyeSArIDExLFxuICBdO1xuICAvLyBSb3RhdGUgb3JkZXIgc28gYm91bmRhcnkgcmlkZXIgaXNuJ3QgYWx3YXlzIGZpcnN0XG4gIGNvbnN0IHJvdCA9IHdhdmVOdW1iZXIgJSAzO1xuICBjb25zdCByb3RhdGVkID0gWy4uLnJpZGVyVmFsdWVzLnNsaWNlKHJvdCksIC4uLnJpZGVyVmFsdWVzLnNsaWNlKDAsIHJvdCldO1xuXG4gIHJldHVybiB7XG4gICAgd2F2ZU51bWJlcixcbiAgICByaWRlSW5kZXg6ICh3YXZlTnVtYmVyIC0gMSkgJSBBVFRSQUNUSU9OUy5sZW5ndGgsXG4gICAgbWV0cmljTmFtZTogaXNIZWlnaHQgPyAnSGVpZ2h0JyA6ICdXZWlnaHQnLFxuICAgIHZhcmlhYmxlOiBpc0hlaWdodCA/ICdoJyA6ICd3JyxcbiAgICB1bml0OiBpc0hlaWdodCA/ICdjbScgOiAna2cnLFxuICAgIHBocmFzZVByZWZpeCxcbiAgICBib3VuZGFyeTogYmFzZUJvdW5kYXJ5LFxuICAgIG9wZXJhdG9yOiBvcCxcbiAgICBleHBlY3RlZENpcmNsZTogcGFydHMuY2lyY2xlLFxuICAgIGV4cGVjdGVkUmF5OiBwYXJ0cy5yYXksXG4gICAgbWluVGljayxcbiAgICBtYXhUaWNrLFxuICAgIHRpY2tTdGVwLFxuICAgIHJpZGVyczogYnVpbGRSaWRlclNwZWNzKHJvdGF0ZWQsIGlzSGVpZ2h0ID8gJ0hlaWdodCcgOiAnV2VpZ2h0JywgaGFzVmlwUnVzaCksXG4gICAgaGFzVmlwUnVzaCxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBBVFRSQUNUSU9OUywgcGFydHNUb1N5bWJvbCB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHsgQ2lyY2xlVHlwZSwgR2FtZVN0YXRlU25hcHNob3QsIFJheURpciwgV2F2ZVJ1bGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBIdWRDYWxsYmFja3Mge1xuICBvblN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvblJlc3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uU2V0Qm91bmRhcnk6ICh2YWw6IG51bWJlcikgPT4gdm9pZDtcbiAgb25Ub2dnbGVDaXJjbGU6ICgpID0+IHZvaWQ7XG4gIG9uVG9nZ2xlUmF5OiAoKSA9PiB2b2lkO1xuICBvbkxvY2tHYXRlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBQYXJrSHVkIHtcbiAgcHJpdmF0ZSBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgZ2FtZW92ZXJPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWVvdmVyLW92ZXJsYXknKSE7XG5cbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkNpcmNsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2lyY2xlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQ2lyY2xlSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2lyY2xlLWljb24nKSE7XG4gIHByaXZhdGUgYnRuQ2lyY2xlTGFiZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNpcmNsZS1sYWJlbCcpITtcbiAgcHJpdmF0ZSBidG5SYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blJheUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yYXktbGFiZWwnKSE7XG4gIHByaXZhdGUgYnRuTG9jayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbG9jaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgaHVkV2F2ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtd2F2ZScpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkTGl2ZXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWxpdmVzJykhO1xuICBwcml2YXRlIGh1ZEJsdWVwcmludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJsdWVwcmludHMnKSE7XG5cbiAgcHJpdmF0ZSBydWxlUmlkZVNwcml0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxlLXJpZGUtc3ByaXRlJykhO1xuICBwcml2YXRlIHJ1bGVSaWRlTmFtZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdydWxlLXJpZGUtbmFtZScpITtcbiAgcHJpdmF0ZSBydWxlUHJvbXB0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3J1bGUtcHJvbXB0JykhO1xuICBwcml2YXRlIGV4cHJCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdleHByLWJhZGdlJykhO1xuICBwcml2YXRlIGNvbnNvbGVEZWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbnNvbGUtZGVjaycpITtcblxuICBwcml2YXRlIGJhbm5lclR1dG9yaWFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhbm5lci10dXRvcmlhbCcpITtcbiAgcHJpdmF0ZSBiYW5uZXJWaXAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmFubmVyLXZpcCcpITtcbiAgcHJpdmF0ZSBiYW5uZXJGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5uZXItZmVlZGJhY2snKSE7XG4gIHByaXZhdGUgYmFubmVyVW5sb2NrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2Jhbm5lci11bmxvY2snKSE7XG5cbiAgcHJpdmF0ZSBvdmVyS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXIta2lja2VyJykhO1xuICBwcml2YXRlIG92ZXJUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyLXRpdGxlJykhO1xuICBwcml2YXRlIG92ZXJEZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ292ZXItZGVzYycpITtcbiAgcHJpdmF0ZSBvdmVyU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Zlci1zY29yZScpITtcbiAgcHJpdmF0ZSBvdmVyQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvdmVyLWJlc3QnKSE7XG4gIHByaXZhdGUgb3ZlckJsdWVwcmludHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3Zlci1ibHVlcHJpbnRzJykhO1xuXG4gIHByaXZhdGUgbmxXcmFwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ251bWJlcmxpbmUtd3JhcCcpITtcbiAgcHJpdmF0ZSBubFN2ZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdudW1iZXJsaW5lLXN2ZycpIGFzIHVua25vd24gYXMgU1ZHU1ZHRWxlbWVudDtcblxuICBwcml2YXRlIGRyYWdnaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgY3VycmVudFJ1bGU6IFdhdmVSdWxlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmVlZGJhY2tUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdW5sb2NrVGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuXG4gIGNvbnN0cnVjdG9yKHByaXZhdGUgY2I6IEh1ZENhbGxiYWNrcykge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uU3RhcnQoKSk7XG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblJlc3RhcnQoKSk7XG4gICAgdGhpcy5idG5DaXJjbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uVG9nZ2xlQ2lyY2xlKCkpO1xuICAgIHRoaXMuYnRuUmF5LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5jYi5vblRvZ2dsZVJheSgpKTtcbiAgICB0aGlzLmJ0bkxvY2suYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uTG9ja0dhdGUoKSk7XG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNiLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlSWNvbihtdXRlZCk7XG4gICAgfSk7XG5cbiAgICAvLyBQb2ludGVyIHNjcnViYmluZyBvbiB0aGUgaW50ZXJhY3RpdmUgbnVtYmVyIGxpbmVcbiAgICBjb25zdCBoYW5kbGVQb2ludGVyID0gKGNsaWVudFg6IG51bWJlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmN1cnJlbnRSdWxlKSByZXR1cm47XG4gICAgICBjb25zdCByZWN0ID0gdGhpcy5ubFdyYXAuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICBpZiAocmVjdC53aWR0aCA8PSAwKSByZXR1cm47XG4gICAgICBjb25zdCBwYWRGcmFjID0gNDQgLyA4ODA7XG4gICAgICBjb25zdCB1c2FibGVMZWZ0ID0gcmVjdC5sZWZ0ICsgcmVjdC53aWR0aCAqIHBhZEZyYWM7XG4gICAgICBjb25zdCB1c2FibGVXaWR0aCA9IHJlY3Qud2lkdGggKiAoMSAtIDIgKiBwYWRGcmFjKTtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAoY2xpZW50WCAtIHVzYWJsZUxlZnQpIC8gdXNhYmxlV2lkdGgpKTtcbiAgICAgIGNvbnN0IHsgbWluVGljaywgbWF4VGljaywgdGlja1N0ZXAgfSA9IHRoaXMuY3VycmVudFJ1bGU7XG4gICAgICBjb25zdCByYXcgPSBtaW5UaWNrICsgdCAqIChtYXhUaWNrIC0gbWluVGljayk7XG4gICAgICBjb25zdCBzbmFwcGVkID0gTWF0aC5yb3VuZChyYXcgLyB0aWNrU3RlcCkgKiB0aWNrU3RlcDtcbiAgICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heChtaW5UaWNrLCBNYXRoLm1pbihtYXhUaWNrLCBzbmFwcGVkKSk7XG4gICAgICB0aGlzLmNiLm9uU2V0Qm91bmRhcnkoY2xhbXBlZCk7XG4gICAgfTtcblxuICAgIHRoaXMubmxXcmFwLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIHRoaXMuZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5ubFdyYXAuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgICAgaGFuZGxlUG9pbnRlcihlLmNsaWVudFgpO1xuICAgIH0pO1xuICAgIHRoaXMubmxXcmFwLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgKGUpID0+IHtcbiAgICAgIGlmICghdGhpcy5kcmFnZ2luZykgcmV0dXJuO1xuICAgICAgaGFuZGxlUG9pbnRlcihlLmNsaWVudFgpO1xuICAgIH0pO1xuICAgIGNvbnN0IGVuZERyYWcgPSAoKSA9PiB7XG4gICAgICB0aGlzLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgfTtcbiAgICB0aGlzLm5sV3JhcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBlbmREcmFnKTtcbiAgICB0aGlzLm5sV3JhcC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyY2FuY2VsJywgZW5kRHJhZyk7XG4gIH1cblxuICBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBTSElGVCEnO1xuICB9XG5cbiAgc2V0TXV0ZUljb24obXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gIH1cblxuICBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5nYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHNob3dQbGF5aW5nKCk6IHZvaWQge1xuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93R2FtZU92ZXIoc2NvcmU6IG51bWJlciwgaGlnaFNjb3JlOiBudW1iZXIsIGJsdWVwcmludHM6IG51bWJlciwgd2F2ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IHdvbkFsbCA9IGJsdWVwcmludHMgPj0gQVRUUkFDVElPTlMubGVuZ3RoO1xuICAgIHRoaXMub3ZlcktpY2tlci50ZXh0Q29udGVudCA9IHdvbkFsbCA/ICdNYXN0ZXIgUGFyayBJbnNwZWN0b3IhJyA6IGBSZWFjaGVkIFdhdmUgJHt3YXZlfWA7XG4gICAgdGhpcy5vdmVyVGl0bGUudGV4dENvbnRlbnQgPSB3b25BbGwgPyAnQUxMIEJMVUVQUklOVFMgVU5MT0NLRUQhJyA6ICdTQUZFVFkgU0hJRlQgQ09NUExFVEUhJztcbiAgICB0aGlzLm92ZXJEZXNjLnRleHRDb250ZW50ID0gd29uQWxsXG4gICAgICA/ICdJbmNyZWRpYmxlIGluZXF1YWxpdHkgbWFzdGVyeSEgRXZlcnkgd2lsZCBhdHRyYWN0aW9uIGlzIG9wZW4gYW5kIHNhZmUgZm9yIHJpZGVycyEnXG4gICAgICA6ICdOaWNlIHdvcmsgY2FsaWJyYXRpbmcgdGhlIGxhc2VyIHR1cm5zdGlsZXMuIFJlYWR5IGZvciBhbm90aGVyIHNoaWZ0Pyc7XG4gICAgdGhpcy5vdmVyU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc2NvcmUpO1xuICAgIHRoaXMub3ZlckJlc3QudGV4dENvbnRlbnQgPSBTdHJpbmcoTWF0aC5tYXgoc2NvcmUsIGhpZ2hTY29yZSkpO1xuICAgIHRoaXMub3ZlckJsdWVwcmludHMudGV4dENvbnRlbnQgPSBgJHtibHVlcHJpbnRzfS8ke0FUVFJBQ1RJT05TLmxlbmd0aH1gO1xuICB9XG5cbiAgc2hvd0ZlZWRiYWNrKG1lc3NhZ2U6IHN0cmluZywga2luZDogJ2Vycm9yJyB8ICdzdWNjZXNzJywgZHVyYXRpb25NcyA9IDI2MDApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuZmVlZGJhY2tUaW1lcik7XG4gICAgdGhpcy5iYW5uZXJGZWVkYmFjay50ZXh0Q29udGVudCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5iYW5uZXJGZWVkYmFjay5jbGFzc05hbWUgPSBgYmFubmVyLXBpbGwgdmlzaWJsZSAke2tpbmQgPT09ICdlcnJvcicgPyAnYmFubmVyLWVycm9yJyA6ICdiYW5uZXItc3VjY2Vzcyd9YDtcbiAgICBpZiAoa2luZCA9PT0gJ2Vycm9yJykge1xuICAgICAgdGhpcy5jb25zb2xlRGVjay5jbGFzc0xpc3QuYWRkKCdlcnJvci1mbGFzaCcpO1xuICAgICAgd2luZG93LnNldFRpbWVvdXQoKCkgPT4gdGhpcy5jb25zb2xlRGVjay5jbGFzc0xpc3QucmVtb3ZlKCdlcnJvci1mbGFzaCcpLCA0NTApO1xuICAgIH1cbiAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmJhbm5lckZlZWRiYWNrLmNsYXNzTmFtZSA9ICdiYW5uZXItcGlsbCc7XG4gICAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSBudWxsO1xuICAgIH0sIGR1cmF0aW9uTXMpO1xuICB9XG5cbiAgY2xlYXJGZWVkYmFjaygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuZmVlZGJhY2tUaW1lcik7XG4gICAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLmJhbm5lckZlZWRiYWNrLmNsYXNzTmFtZSA9ICdiYW5uZXItcGlsbCc7XG4gIH1cblxuICBzaG93VW5sb2NrQmFubmVyKHJpZGVOYW1lOiBzdHJpbmcsIHRhZ2xpbmU6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnVubG9ja1RpbWVyICE9PSBudWxsKSB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudW5sb2NrVGltZXIpO1xuICAgIHRoaXMuYmFubmVyVW5sb2NrLnRleHRDb250ZW50ID0gYFx1MjYwNSBORVcgQVRUUkFDVElPTjogJHtyaWRlTmFtZX0gXHUyMDE0ICR7dGFnbGluZX1gO1xuICAgIHRoaXMuYmFubmVyVW5sb2NrLmNsYXNzTmFtZSA9ICdiYW5uZXItcGlsbCB2aXNpYmxlIGJhbm5lci11bmxvY2snO1xuICAgIHRoaXMudW5sb2NrVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmJhbm5lclVubG9jay5jbGFzc05hbWUgPSAnYmFubmVyLXBpbGwnO1xuICAgICAgdGhpcy51bmxvY2tUaW1lciA9IG51bGw7XG4gICAgfSwgMzQwMCk7XG4gIH1cblxuICBzZXRWaXBCYW5uZXIodmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYmFubmVyVmlwLmNsYXNzTGlzdC50b2dnbGUoJ3Zpc2libGUnLCB2aXNpYmxlKTtcbiAgfVxuXG4gIHN5bmNTdGF0ZShzdGF0ZTogR2FtZVN0YXRlU25hcHNob3QsIHJ1bGU6IFdhdmVSdWxlKTogdm9pZCB7XG4gICAgdGhpcy5jdXJyZW50UnVsZSA9IHJ1bGU7XG5cbiAgICB0aGlzLmh1ZFdhdmUudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUud2F2ZSk7XG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5odWRMaXZlcy50ZXh0Q29udGVudCA9ICdcdTI3NjRcdUZFMEYnLnJlcGVhdChNYXRoLm1heCgwLCBzdGF0ZS5saXZlcykpICsgJ1x1RDgzRFx1RERBNCcucmVwZWF0KE1hdGgubWF4KDAsIDMgLSBzdGF0ZS5saXZlcykpO1xuICAgIHRoaXMuaHVkQmx1ZXByaW50cy50ZXh0Q29udGVudCA9IGAke3N0YXRlLmJsdWVwcmludHN9LyR7QVRUUkFDVElPTlMubGVuZ3RofWA7XG5cbiAgICBjb25zdCByaWRlID0gQVRUUkFDVElPTlNbcnVsZS5yaWRlSW5kZXggJSBBVFRSQUNUSU9OUy5sZW5ndGhdO1xuICAgIGNvbnN0IGlzQ29tcGFjdCA9IHdpbmRvdy5pbm5lckhlaWdodCA8PSA0NjA7XG4gICAgY29uc3QgaWNvblcgPSBpc0NvbXBhY3QgPyA1NiA6IDc2O1xuICAgIHRoaXMucnVsZVJpZGVTcHJpdGUuc3R5bGUudHJhbnNmb3JtID0gYHRyYW5zbGF0ZVgoLSR7cmlkZS5pY29uRnJhbWUgKiBpY29uV31weClgO1xuICAgIHRoaXMucnVsZVJpZGVOYW1lLnRleHRDb250ZW50ID0gYCR7cmlkZS5uYW1lLnRvVXBwZXJDYXNlKCl9IFx1MjAyMiAke3J1bGUubWV0cmljTmFtZS50b1VwcGVyQ2FzZSgpfSBSVUxFYDtcbiAgICB0aGlzLnJ1bGVQcm9tcHQuaW5uZXJIVE1MID0gYCR7cnVsZS5waHJhc2VQcmVmaXh9IDxzcGFuIGNsYXNzPVwiaGlnaGxpZ2h0XCI+JHtydWxlLmJvdW5kYXJ5fSAke3J1bGUudW5pdH08L3NwYW4+YDtcblxuICAgIC8vIFR1dG9yaWFsIGhpbnRcbiAgICBpZiAocnVsZS50dXRvcmlhbEhpbnQgJiYgc3RhdGUucGhhc2UgPT09ICdjb25maWd1cmluZycpIHtcbiAgICAgIHRoaXMuYmFubmVyVHV0b3JpYWwudGV4dENvbnRlbnQgPSBydWxlLnR1dG9yaWFsSGludDtcbiAgICAgIHRoaXMuYmFubmVyVHV0b3JpYWwuY2xhc3NMaXN0LmFkZCgndmlzaWJsZScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmJhbm5lclR1dG9yaWFsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgICB9XG5cbiAgICAvLyBFeHByZXNzaW9uIHByZXZpZXcgJiBjb250cm9sIHN0YXRlc1xuICAgIGNvbnN0IHN5bSA9IHBhcnRzVG9TeW1ib2woc3RhdGUuZ2F0ZS5jaXJjbGUsIHN0YXRlLmdhdGUucmF5KTtcbiAgICB0aGlzLmV4cHJCYWRnZS50ZXh0Q29udGVudCA9IGAke3J1bGUudmFyaWFibGV9ICR7c3ltfSAke3N0YXRlLmdhdGUuYm91bmRhcnl9YDtcblxuICAgIGNvbnN0IGlzQ2xvc2VkID0gc3RhdGUuZ2F0ZS5jaXJjbGUgPT09ICdjbG9zZWQnO1xuICAgIHRoaXMuYnRuQ2lyY2xlSWNvbi5jbGFzc05hbWUgPSBgY2lyY2xlLWljb24gJHtpc0Nsb3NlZCA/ICdjbG9zZWQnIDogJ29wZW4nfWA7XG4gICAgdGhpcy5idG5DaXJjbGVMYWJlbC50ZXh0Q29udGVudCA9IGlzQ2xvc2VkID8gJ0NMT1NFRCAoXHUyMjY0IC8gXHUyMjY1KScgOiAnT1BFTiAoPCAvID4pJztcbiAgICB0aGlzLmJ0bkNpcmNsZS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpc0Nsb3NlZCk7XG5cbiAgICBjb25zdCBpc1JpZ2h0ID0gc3RhdGUuZ2F0ZS5yYXkgPT09ICdyaWdodCc7XG4gICAgdGhpcy5idG5SYXlMYWJlbC50ZXh0Q29udGVudCA9IGlzUmlnaHQgPyAnUkFZIFJJR0hUIFx1MjVCNicgOiAnXHUyNUMwIFJBWSBMRUZUJztcbiAgICB0aGlzLmJ0blJheS5jbGFzc0xpc3QudG9nZ2xlKCdhY3RpdmUnLCBpc1JpZ2h0KTtcblxuICAgIGNvbnN0IGVkaXRhYmxlID0gc3RhdGUucGhhc2UgPT09ICdjb25maWd1cmluZycgJiYgIXN0YXRlLmdhdGUubG9ja2VkO1xuICAgIHRoaXMuYnRuQ2lyY2xlLmRpc2FibGVkID0gIWVkaXRhYmxlO1xuICAgIHRoaXMuYnRuUmF5LmRpc2FibGVkID0gIWVkaXRhYmxlO1xuICAgIHRoaXMuYnRuTG9jay5kaXNhYmxlZCA9ICFlZGl0YWJsZTtcbiAgICB0aGlzLmJ0bkxvY2sudGV4dENvbnRlbnQgPSBzdGF0ZS5nYXRlLmxvY2tlZCA/ICdHQVRFIExPQ0tFRCBcdTI3MTMnIDogJ0xPQ0sgR0FURSc7XG4gICAgdGhpcy5jb25zb2xlRGVjay5jbGFzc0xpc3QudG9nZ2xlKCdsb2NrZWQnLCBzdGF0ZS5nYXRlLmxvY2tlZCk7XG5cbiAgICB0aGlzLnJlbmRlck51bWJlckxpbmUocnVsZSwgc3RhdGUuZ2F0ZS5ib3VuZGFyeSwgc3RhdGUuZ2F0ZS5jaXJjbGUsIHN0YXRlLmdhdGUucmF5LCBzdGF0ZS5nYXRlLmxvY2tlZCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlck51bWJlckxpbmUoXG4gICAgcnVsZTogV2F2ZVJ1bGUsXG4gICAgYm91bmRhcnk6IG51bWJlcixcbiAgICBjaXJjbGU6IENpcmNsZVR5cGUsXG4gICAgcmF5OiBSYXlEaXIsXG4gICAgbG9ja2VkOiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IFcgPSA4ODA7XG4gICAgY29uc3QgcGFkWCA9IDQ0O1xuICAgIGNvbnN0IHkgPSAzMDtcbiAgICBjb25zdCB1c2FibGUgPSBXIC0gcGFkWCAqIDI7XG4gICAgY29uc3QgeyBtaW5UaWNrLCBtYXhUaWNrLCB0aWNrU3RlcCB9ID0gcnVsZTtcbiAgICBjb25zdCBzcGFuID0gTWF0aC5tYXgoMSwgbWF4VGljayAtIG1pblRpY2spO1xuICAgIGNvbnN0IHZhbFRvWCA9ICh2OiBudW1iZXIpID0+IHBhZFggKyAoKHYgLSBtaW5UaWNrKSAvIHNwYW4pICogdXNhYmxlO1xuICAgIGNvbnN0IGJ4ID0gdmFsVG9YKGJvdW5kYXJ5KTtcblxuICAgIGNvbnN0IHJheUNvbG9yID0gbG9ja2VkID8gJyMxMGI5ODEnIDogJyMyMmQzZWUnO1xuICAgIGNvbnN0IHJheUdsb3cgPSBsb2NrZWQgPyAncmdiYSgxNiwgMTg1LCAxMjksIDAuNDUpJyA6ICdyZ2JhKDM0LCAyMTEsIDIzOCwgMC40NSknO1xuXG4gICAgbGV0IHRpY2tzU3ZnID0gJyc7XG4gICAgZm9yIChsZXQgdiA9IG1pblRpY2s7IHYgPD0gbWF4VGljazsgdiArPSB0aWNrU3RlcCkge1xuICAgICAgY29uc3QgdHggPSB2YWxUb1godik7XG4gICAgICBjb25zdCBpc1NlbGVjdGVkID0gdiA9PT0gYm91bmRhcnk7XG4gICAgICB0aWNrc1N2ZyArPSBgXG4gICAgICAgIDxsaW5lIHgxPVwiJHt0eH1cIiB5MT1cIiR7eSAtIDl9XCIgeDI9XCIke3R4fVwiIHkyPVwiJHt5ICsgOX1cIiBzdHJva2U9XCIke2lzU2VsZWN0ZWQgPyAnI2ZkZTA0NycgOiAnIzdkZDNmYyd9XCIgc3Ryb2tlLXdpZHRoPVwiJHtpc1NlbGVjdGVkID8gMyA6IDJ9XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICAgIDx0ZXh0IHg9XCIke3R4fVwiIHk9XCIke3kgKyAyOX1cIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZpbGw9XCIke2lzU2VsZWN0ZWQgPyAnI2ZkZTA0NycgOiAnI2UwZjJmZSd9XCIgZm9udC1mYW1pbHk9XCJWYXJlbGFSb3VuZCwgc2Fucy1zZXJpZlwiIGZvbnQtc2l6ZT1cIiR7aXNTZWxlY3RlZCA/IDE3IDogMTV9XCIgZm9udC13ZWlnaHQ9XCI3MDBcIj4ke3Z9PC90ZXh0PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICAvLyBSYXkgbGluZSAmIGFycm93IHRpcFxuICAgIGNvbnN0IHJheVN0YXJ0WCA9IGJ4O1xuICAgIGNvbnN0IHJheUVuZFggPSByYXkgPT09ICdyaWdodCcgPyBXIC0gMTQgOiAxNDtcbiAgICBjb25zdCBhcnJvd1B0cyA9XG4gICAgICByYXkgPT09ICdyaWdodCdcbiAgICAgICAgPyBgJHtXIC0gOH0sJHt5fSAke1cgLSAyNH0sJHt5IC0gMTB9ICR7VyAtIDI0fSwke3kgKyAxMH1gXG4gICAgICAgIDogYDgsJHt5fSAyNCwke3kgLSAxMH0gMjQsJHt5ICsgMTB9YDtcblxuICAgIGNvbnN0IGNpcmNsZUZpbGwgPSBjaXJjbGUgPT09ICdjbG9zZWQnID8gcmF5Q29sb3IgOiAnIzBjMjQ0NCc7XG5cbiAgICB0aGlzLm5sU3ZnLmlubmVySFRNTCA9IGBcbiAgICAgIDwhLS0gQmFzZSBibHVlcHJpbnQgYXhpcyAtLT5cbiAgICAgIDxsaW5lIHgxPVwiMjBcIiB5MT1cIiR7eX1cIiB4Mj1cIiR7VyAtIDIwfVwiIHkyPVwiJHt5fVwiIHN0cm9rZT1cIiMzOGJkZjhcIiBzdHJva2Utb3BhY2l0eT1cIjAuNDVcIiBzdHJva2Utd2lkdGg9XCI1XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIC8+XG4gICAgICA8cG9seWdvbiBwb2ludHM9XCIxMCwke3l9IDIyLCR7eSAtIDZ9IDIyLCR7eSArIDZ9XCIgZmlsbD1cIiMzOGJkZjhcIiBmaWxsLW9wYWNpdHk9XCIwLjU1XCIgLz5cbiAgICAgIDxwb2x5Z29uIHBvaW50cz1cIiR7VyAtIDEwfSwke3l9ICR7VyAtIDIyfSwke3kgLSA2fSAke1cgLSAyMn0sJHt5ICsgNn1cIiBmaWxsPVwiIzM4YmRmOFwiIGZpbGwtb3BhY2l0eT1cIjAuNTVcIiAvPlxuXG4gICAgICA8IS0tIEdsb3dpbmcgTGFzZXIgQWNjZXB0YW5jZSBSYXkgLS0+XG4gICAgICA8bGluZSB4MT1cIiR7cmF5U3RhcnRYfVwiIHkxPVwiJHt5fVwiIHgyPVwiJHtyYXlFbmRYfVwiIHkyPVwiJHt5fVwiIHN0cm9rZT1cIiR7cmF5R2xvd31cIiBzdHJva2Utd2lkdGg9XCIxOFwiIHN0cm9rZS1saW5lY2FwPVwicm91bmRcIiAvPlxuICAgICAgPGxpbmUgeDE9XCIke3JheVN0YXJ0WH1cIiB5MT1cIiR7eX1cIiB4Mj1cIiR7cmF5RW5kWH1cIiB5Mj1cIiR7eX1cIiBzdHJva2U9XCIke3JheUNvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjdcIiBzdHJva2UtbGluZWNhcD1cInJvdW5kXCIgLz5cbiAgICAgIDxwb2x5Z29uIHBvaW50cz1cIiR7YXJyb3dQdHN9XCIgZmlsbD1cIiR7cmF5Q29sb3J9XCIgLz5cblxuICAgICAgPCEtLSBUaWNrcyAmIGxhYmVscyAtLT5cbiAgICAgICR7dGlja3NTdmd9XG5cbiAgICAgIDwhLS0gQm91bmRhcnkgUmluZyAoT3BlbiB2cyBDbG9zZWQpIC0tPlxuICAgICAgPGNpcmNsZSBjeD1cIiR7Ynh9XCIgY3k9XCIke3l9XCIgcj1cIjE0XCIgZmlsbD1cIiR7Y2lyY2xlRmlsbH1cIiBzdHJva2U9XCIjZmVmMDhhXCIgc3Ryb2tlLXdpZHRoPVwiNC41XCIgLz5cbiAgICAgICR7Y2lyY2xlID09PSAnb3BlbicgPyBgPGNpcmNsZSBjeD1cIiR7Ynh9XCIgY3k9XCIke3l9XCIgcj1cIjlcIiBmaWxsPVwiIzBjMjQ0NFwiIHN0cm9rZT1cIiR7cmF5Q29sb3J9XCIgc3Ryb2tlLXdpZHRoPVwiMi41XCIgLz5gIDogJyd9XG4gICAgYDtcbiAgfVxufVxuIiwgImltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgdHlwZSB7IFNhdmVQcm9ncmVzcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdpbmVxdWFsaXR5X2dhdGVrZWVwZXJfcHJvZ3Jlc3MnO1xuXG5leHBvcnQgY29uc3QgREVGQVVMVF9QUk9HUkVTUzogU2F2ZVByb2dyZXNzID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RXYXZlOiAxLFxuICB1bmxvY2tlZEJsdWVwcmludHM6IDAsXG59O1xuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFByb2dyZXNzKCk6IFByb21pc2U8U2F2ZVByb2dyZXNzPiB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZVByb2dyZXNzPj4oU1RPUkFHRV9LRVksIERFRkFVTFRfUFJPR1JFU1MpO1xuICAgIGlmICghcmF3IHx8IHR5cGVvZiByYXcgIT09ICdvYmplY3QnKSByZXR1cm4geyAuLi5ERUZBVUxUX1BST0dSRVNTIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuaGlnaFNjb3JlKSA/IE1hdGgubWF4KDAsIE51bWJlcihyYXcuaGlnaFNjb3JlKSkgOiAwLFxuICAgICAgYmVzdFdhdmU6IE51bWJlci5pc0Zpbml0ZShyYXcuYmVzdFdhdmUpID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhdy5iZXN0V2F2ZSkpIDogMSxcbiAgICAgIHVubG9ja2VkQmx1ZXByaW50czogTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZEJsdWVwcmludHMpXG4gICAgICAgID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oNCwgTnVtYmVyKHJhdy51bmxvY2tlZEJsdWVwcmludHMpKSlcbiAgICAgICAgOiAwLFxuICAgIH07XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiB7IC4uLkRFRkFVTFRfUFJPR1JFU1MgfTtcbiAgfVxufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVByb2dyZXNzKG5leHQ6IFNhdmVQcm9ncmVzcyk6IFByb21pc2U8dm9pZD4ge1xuICB0cnkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgbmV4dCk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIE5vbi1mYXRhbCBpbiByZXN0cmljdGVkIHByZXZpZXdzXG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFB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QUssTUFBTSxLQUFLLE9BQU87QUFBQSxRQUM1QjtBQUFBLFFBQ0EsY0FBYyxLQUFLLGFBQWE7QUFBQSxNQUNsQztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUQxMkJBLGlCQUFlLE9BQXNCO0FBRW5DLFFBQUksU0FBUyxTQUFTLFNBQVMsTUFBTSxPQUFPO0FBQzFDLFVBQUk7QUFDRixjQUFNLFFBQVEsS0FBSztBQUFBLFVBQ2pCLFNBQVMsTUFBTTtBQUFBLFVBQ2YsSUFBSSxRQUFRLENBQUMsWUFBWSxPQUFPLFdBQVcsU0FBUyxJQUFJLENBQUM7QUFBQSxRQUMzRCxDQUFDO0FBQUEsTUFDSCxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxVQUFNLFlBQVksSUFBSSxVQUFVO0FBRWhDLFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsU0FBUztBQUFBLElBQ25CLENBQUM7QUFHRCxTQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDdkQsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxVQUFVLFlBQVk7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixvQkFBVSxlQUFlLEVBQUU7QUFBQSxRQUM3QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxXQUFXO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxXQUFXO0FBQUEsTUFDL0I7QUFBQSxNQUNBLFFBQVEsVUFBa0IsUUFBb0IsS0FBYTtBQUN6RCxrQkFBVSxjQUFjLFVBQVUsUUFBUSxHQUFHO0FBQUEsTUFDL0M7QUFBQSxNQUNBLFdBQVc7QUFDVCxrQkFBVSxTQUFTO0FBQUEsTUFDckI7QUFBQSxNQUNBLFlBQVk7QUFDVixrQkFBVSxVQUFVO0FBQUEsTUFDdEI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAicGFydHMiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
