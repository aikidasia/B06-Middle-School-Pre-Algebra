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

  // ../tmp/pf-build-phaser-shim-vXi4hr/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-vXi4hr/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/wetland_bgm.mp3",
    drone_move: "assets/audio/drone_move.wav",
    quadrat_scan: "assets/audio/quadrat_scan.wav",
    frog_count: "assets/audio/frog_count.wav",
    bias_alert: "assets/audio/bias_alert.wav",
    dot_pop: "assets/audio/dot_pop.wav",
    grant_chime: "assets/audio/grant_chime.wav",
    ui_click: "assets/audio/ui_click.wav"
  };
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.68,
        muteStorageKey: "wetland_quadrat_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, fadeMs: 600 });
      }
    }
    playDroneMove() {
      this.audio.unlock();
      this.audio.playSfx("drone_move", { volume: 0.55, jitter: 0.08, minGapMs: 90 });
    }
    playQuadratScan() {
      this.audio.unlock();
      this.audio.playSfx("quadrat_scan", { volume: 0.72, jitter: 0.04 });
    }
    playFrogCount() {
      this.audio.unlock();
      this.audio.playSfx("frog_count", { volume: 0.75, jitter: 0.1 });
    }
    playBiasAlert() {
      this.audio.unlock();
      this.audio.playSfx("bias_alert", { volume: 0.8 });
    }
    playDotPop() {
      this.audio.unlock();
      this.audio.playSfx("dot_pop", { volume: 0.6, jitter: 0.12, minGapMs: 40 });
    }
    playGrantChime() {
      this.audio.unlock();
      this.audio.playSfx("grant_chime", { volume: 0.8 });
    }
    playClick() {
      this.audio.unlock();
      this.audio.playSfx("ui_click", { volume: 0.55, jitter: 0.05 });
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
    dispose() {
      this.audio.dispose();
    }
  };

  // src/data/rounds.ts
  var GRID_SIZE = 8;
  var COL_LABELS = ["A", "B", "C", "D", "E", "F", "G", "H"];
  var ROUND_CONFIGS = [
    {
      roundNumber: 1,
      missionTitle: "Mission 1: North Marsh vs. South Marsh",
      baseSampleTarget: 5,
      reserveA: {
        name: "North Marsh",
        subtitle: "Cool Sedge Basin \xB7 64 Quadrats",
        targetMean: 4.1,
        spread: 1.5,
        biasBoost: 5,
        shorelineRows: [7]
      },
      reserveB: {
        name: "South Marsh",
        subtitle: "Sunlit Lily Basin \xB7 64 Quadrats",
        targetMean: 7.4,
        spread: 1.6,
        biasBoost: 5,
        shorelineRows: [7]
      },
      questionType: "higher_center"
    },
    {
      roundNumber: 2,
      missionTitle: "Mission 2: Cypress Bayou vs. Lily Fen",
      baseSampleTarget: 5,
      reserveA: {
        name: "Cypress Bayou",
        subtitle: "Sheltered Canal \xB7 64 Quadrats",
        targetMean: 5.5,
        spread: 0.85,
        biasBoost: 5,
        shorelineRows: [7]
      },
      reserveB: {
        name: "Lily Fen",
        subtitle: "Patchy Floodplain \xB7 64 Quadrats",
        targetMean: 5.6,
        spread: 3.3,
        biasBoost: 6,
        shorelineRows: [7]
      },
      questionType: "lower_spread"
    },
    {
      roundNumber: 3,
      missionTitle: "Mission 3: Emerald Slough vs. Heron Delta",
      baseSampleTarget: 6,
      reserveA: {
        name: "Emerald Slough",
        subtitle: "Shallow Peat Marsh \xB7 64 Quadrats",
        targetMean: 3.6,
        spread: 1.3,
        biasBoost: 6,
        shorelineRows: [7]
      },
      reserveB: {
        name: "Heron Delta",
        subtitle: "Deep River Delta \xB7 64 Quadrats",
        targetMean: 6.9,
        spread: 1.6,
        biasBoost: 5,
        shorelineRows: [7]
      },
      questionType: "conservation_grant"
    }
  ];
  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clampInt(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }
  function generateReserve(id, cfg, seed) {
    const rand = mulberry32(seed);
    const cells = [];
    let interiorSum = 0;
    let interiorCount = 0;
    const sideTrapLeftRow = 5 + Math.floor(rand() * 2);
    const sideTrapRightRow = 5 + Math.floor(rand() * 2);
    for (let row = 0; row < GRID_SIZE; row++) {
      const rowArr = [];
      for (let col = 0; col < GRID_SIZE; col++) {
        const isBottomShore = cfg.shorelineRows.includes(row);
        const isSidePier = col === 0 && row === sideTrapLeftRow || col === GRID_SIZE - 1 && row === sideTrapRightRow;
        const isBiasTrap = isBottomShore || isSidePier;
        const isDeepInterior = row <= 1;
        let terrain;
        if (isBiasTrap) {
          terrain = "shoreline_bias";
        } else {
          const r = rand();
          if (r < 0.36) terrain = "lilypad";
          else if (r < 0.66) terrain = "cattail";
          else terrain = "water";
        }
        const u1 = rand();
        const u2 = rand();
        const centered = u1 + u2 - 1;
        let frogCount;
        if (isBiasTrap) {
          frogCount = clampInt(cfg.targetMean + cfg.biasBoost + centered * 1.8, 7, 15);
        } else {
          const wideFactor = cfg.spread > 2.5 ? (rand() < 0.5 ? -1 : 1) * (0.45 + rand() * 0.65) : centered;
          frogCount = clampInt(cfg.targetMean + wideFactor * cfg.spread * 1.45, 1, 11);
          interiorSum += frogCount;
          interiorCount += 1;
        }
        rowArr.push({
          col,
          row,
          coordLabel: `${COL_LABELS[col]}${row + 1}`,
          terrain,
          frogCount,
          isBiasTrap,
          sampled: false,
          isDeepInterior
        });
      }
      cells.push(rowArr);
    }
    const trueMean = interiorCount > 0 ? interiorSum / interiorCount : cfg.targetMean;
    const truePopulation = Math.round(trueMean * GRID_SIZE * GRID_SIZE);
    return {
      id,
      name: cfg.name,
      subtitle: cfg.subtitle,
      accentColor: id === "A" ? "#34d399" : "#38bdf8",
      gridSize: GRID_SIZE,
      totalQuadrats: GRID_SIZE * GRID_SIZE,
      cells,
      truePopulation,
      trueMean: Number(trueMean.toFixed(2)),
      samples: [],
      estimatedPopulation: null,
      scalingAccuracyPct: 0
    };
  }
  function medianOfSorted(sorted) {
    const n = sorted.length;
    if (n === 0) return 0;
    const mid = Math.floor(n / 2);
    return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  }
  function computeSampleStats(samples) {
    if (samples.length === 0) {
      return {
        count: 0,
        sum: 0,
        mean: 0,
        median: 0,
        min: 0,
        max: 0,
        range: 0,
        q1: 0,
        q3: 0,
        iqr: 0,
        biasCount: 0
      };
    }
    const vals = samples.map((s) => s.frogCount).sort((a, b) => a - b);
    const sum = vals.reduce((acc, v) => acc + v, 0);
    const mean = sum / vals.length;
    const median = medianOfSorted(vals);
    const mid = Math.floor(vals.length / 2);
    const lower = vals.slice(0, mid);
    const upper = vals.length % 2 === 1 ? vals.slice(mid + 1) : vals.slice(mid);
    const q1 = lower.length > 0 ? medianOfSorted(lower) : vals[0];
    const q3 = upper.length > 0 ? medianOfSorted(upper) : vals[vals.length - 1];
    const min = vals[0];
    const max = vals[vals.length - 1];
    const biasCount = samples.filter((s) => s.isBiasTrap).length;
    return {
      count: vals.length,
      sum,
      mean: Number(mean.toFixed(2)),
      median: Number(median.toFixed(1)),
      min,
      max,
      range: max - min,
      q1: Number(q1.toFixed(1)),
      q3: Number(q3.toFixed(1)),
      iqr: Number((q3 - q1).toFixed(1)),
      biasCount
    };
  }
  function buildConservationQuestion(round, reserveA, reserveB) {
    const statsA = computeSampleStats(reserveA.samples);
    const statsB = computeSampleStats(reserveB.samples);
    if (round.questionType === "lower_spread") {
      const spreadDiff = Math.abs(statsA.range - statsB.range);
      let correctId2 = "similar";
      let reason2 = "";
      if (spreadDiff <= 1 && Math.abs(statsA.iqr - statsB.iqr) <= 0.5) {
        correctId2 = "similar";
        reason2 = `Both reserves show nearly identical spread (${reserveA.name} range ${statsA.range}, ${reserveB.name} range ${statsB.range}).`;
      } else if (statsA.range < statsB.range || statsA.range === statsB.range && statsA.iqr <= statsB.iqr) {
        correctId2 = "A";
        reason2 = `${reserveA.name} has a tighter cluster on the dot plot (Range ${statsA.range}, IQR ${statsA.iqr}) compared to ${reserveB.name} (Range ${statsB.range}, IQR ${statsB.iqr}).`;
      } else {
        correctId2 = "B";
        reason2 = `${reserveB.name} has a tighter cluster on the dot plot (Range ${statsB.range}, IQR ${statsB.iqr}) compared to ${reserveA.name} (Range ${statsA.range}, IQR ${statsA.iqr}).`;
      }
      return {
        focusLabel: "Comparing Spread (Range & IQR)",
        prompt: `Look at the spread of both dot plots. Which reserve has MORE CONSISTENT (less spread-out) frog counts across quadrats?`,
        choices: [
          { id: "A", label: `${reserveA.name} (tighter cluster)` },
          { id: "B", label: `${reserveB.name} (tighter cluster)` },
          { id: "similar", label: "Both have nearly identical spread" }
        ],
        correctChoiceId: correctId2,
        explanation: reason2
      };
    }
    if (round.questionType === "conservation_grant") {
      const diff = statsB.mean - statsA.mean;
      let correctId2 = "split";
      let reason2 = "";
      if (Math.abs(diff) < 0.7) {
        correctId2 = "split";
        reason2 = `Both reserves have very close sample centers (${reserveA.name} mean ${statsA.mean} vs. ${reserveB.name} mean ${statsB.mean}), so splitting the grant is evidence-backed.`;
      } else if (diff > 0) {
        correctId2 = "B";
        reason2 = `${reserveB.name} has a higher center (Mean ${statsB.mean}, Median ${statsB.median}) than ${reserveA.name} (Mean ${statsA.mean}, Median ${statsA.median}), supporting a larger frog population.`;
      } else {
        correctId2 = "A";
        reason2 = `${reserveA.name} has a higher center (Mean ${statsA.mean}, Median ${statsA.median}) than ${reserveB.name} (Mean ${statsB.mean}, Median ${statsB.median}), supporting a larger frog population.`;
      }
      return {
        focusLabel: "Evidence-Backed Conservation Call",
        prompt: `Based on the center and overlap of the two dot plots, which reserve supports a larger frog population and should receive the primary habitat protection grant?`,
        choices: [
          { id: "A", label: `Award primary grant to ${reserveA.name}` },
          { id: "B", label: `Award primary grant to ${reserveB.name}` },
          { id: "split", label: "Split grant equally (centers overlap closely)" }
        ],
        correctChoiceId: correctId2,
        explanation: reason2
      };
    }
    const centerDiff = statsB.mean - statsA.mean;
    let correctId = "similar";
    let reason = "";
    if (Math.abs(centerDiff) < 0.6) {
      correctId = "similar";
      reason = `Their dot-plot centers are very close (${reserveA.name} mean ${statsA.mean} vs. ${reserveB.name} mean ${statsB.mean}).`;
    } else if (centerDiff > 0) {
      correctId = "B";
      reason = `${reserveB.name} sits farther right on the number line (Mean ${statsB.mean}, Median ${statsB.median}) than ${reserveA.name} (Mean ${statsA.mean}, Median ${statsA.median}).`;
    } else {
      correctId = "A";
      reason = `${reserveA.name} sits farther right on the number line (Mean ${statsA.mean}, Median ${statsA.median}) than ${reserveB.name} (Mean ${statsB.mean}, Median ${statsB.median}).`;
    }
    return {
      focusLabel: "Comparing Center (Mean & Median)",
      prompt: `Compare the centers of the two dot plots. Which reserve has a HIGHER typical frog density per quadrat?`,
      choices: [
        { id: "A", label: `${reserveA.name} (higher center)` },
        { id: "B", label: `${reserveB.name} (higher center)` },
        { id: "similar", label: "Both have nearly the same typical density" }
      ],
      correctChoiceId: correctId,
      explanation: reason
    };
  }

  // src/scenes/WetlandScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var WetlandScene = class extends import_phaser.default.Scene {
    audio;
    cb;
    waterBg;
    mapContainer;
    gridFrameGfx;
    rangeRingGfx;
    cursorGfx;
    scanBeamGfx;
    droneShadow;
    droneSprite;
    floatingGroup;
    fireflies = [];
    cellVisuals = [];
    axisLabels = [];
    reserve = null;
    upgrades = { droneRangeLevel: 1, biasDetector: false, wideScan: false };
    isTitleMode = true;
    isSamplingActive = false;
    isScanning = false;
    selectedCol = 3;
    selectedRow = 4;
    tileSize = 56;
    gridOriginX = 0;
    gridOriginY = 0;
    droneX = 0;
    droneY = 0;
    droneTargetX = 0;
    droneTargetY = 0;
    elapsed = 0;
    patrolTimer = 0;
    resizeHandler;
    constructor() {
      super({ key: "WetlandScene" });
    }
    configure(audio, callbacks) {
      this.audio = audio;
      this.cb = callbacks;
    }
    preload() {
      this.load.image("wetland_backdrop", "assets/backgrounds/wetland_backdrop.png");
      this.load.image("drone", "assets/sprites/drone.png");
      this.load.image("frog", "assets/sprites/frog.png");
      this.load.image("lilypad_tile", "assets/sprites/lilypad_tile.png");
      this.load.image("cattail_tile", "assets/sprites/cattail_tile.png");
      this.load.image("boardwalk_dock", "assets/sprites/boardwalk_dock.png");
    }
    create() {
      const { width, height } = this.scale;
      this.cellVisuals = [];
      this.axisLabels = [];
      this.isScanning = false;
      this.waterBg = this.add.tileSprite(0, 0, width, height, "wetland_backdrop").setOrigin(0, 0);
      this.waterBg.setDepth(0);
      this.mapContainer = this.add.container(0, 0).setDepth(5);
      this.gridFrameGfx = this.add.graphics().setDepth(4);
      this.rangeRingGfx = this.add.graphics().setDepth(6);
      this.cursorGfx = this.add.graphics().setDepth(14);
      this.scanBeamGfx = this.add.graphics().setDepth(16);
      this.floatingGroup = this.add.container(0, 0).setDepth(22);
      this.droneShadow = this.add.ellipse(width / 2, height / 2 + 12, 42, 24, 267286, 0.42).setDepth(17);
      this.droneSprite = this.add.image(width / 2, height / 2, "drone").setDepth(18);
      this.droneX = width / 2;
      this.droneY = height / 2;
      this.droneTargetX = this.droneX;
      this.droneTargetY = this.droneY;
      this.fireflies = [];
      for (let i = 0; i < 16; i++) {
        const dot = this.add.circle(
          import_phaser.default.Math.Between(0, width),
          import_phaser.default.Math.Between(0, height),
          import_phaser.default.Math.FloatBetween(1.8, 3.4),
          i % 2 === 0 ? 11006928 : 16639626,
          0.45
        ).setDepth(20);
        this.fireflies.push({
          dot,
          speedX: import_phaser.default.Math.FloatBetween(-14, 14),
          speedY: import_phaser.default.Math.FloatBetween(-10, 10),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.setupInput();
      this.resizeHandler = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
      });
      this.handleResize(width, height);
      this.cb?.onReady?.();
    }
    setupInput() {
      this.input.on("pointerdown", (pointer) => {
        if (!this.isSamplingActive || !this.reserve || this.isScanning) return;
        const cell = this.pixelToCell(pointer.x, pointer.y);
        if (!cell) return;
        this.audio?.unlockAndStartBgm();
        if (!this.isCellReachable(cell.row)) {
          this.audio?.playBiasAlert();
          this.cb?.onOutOfRangeAttempt(cell);
          return;
        }
        this.moveSelectionTo(cell.col, cell.row, true);
        if (!cell.sampled) {
          this.dropQuadratAtSelection();
        }
      });
      this.input.keyboard?.on("keydown", (event) => {
        if (!this.isSamplingActive || !this.reserve || this.isScanning) return;
        const key = event.key.toLowerCase();
        if (key === "arrowup" || key === "w") {
          this.moveSelectionBy(0, -1);
        } else if (key === "arrowdown" || key === "s") {
          this.moveSelectionBy(0, 1);
        } else if (key === "arrowleft" || key === "a") {
          this.moveSelectionBy(-1, 0);
        } else if (key === "arrowright" || key === "d") {
          this.moveSelectionBy(1, 0);
        } else if (key === " " || key === "enter") {
          event.preventDefault();
          this.dropQuadratAtSelection();
        } else if (key === "r") {
          this.pickRandomUnbiasedCell(true);
        }
      });
    }
    setMode(titleMode, samplingActive) {
      this.isTitleMode = titleMode;
      this.isSamplingActive = samplingActive;
      if (!samplingActive) {
        this.cursorGfx.clear();
      } else {
        this.drawCursor();
      }
    }
    setUpgrades(upgrades) {
      this.upgrades = { ...upgrades };
      this.refreshReachabilityAndBiasVisuals();
    }
    loadReserve(reserve, upgrades) {
      this.reserve = reserve;
      this.upgrades = { ...upgrades };
      this.isScanning = false;
      this.selectedCol = 3;
      this.selectedRow = 4;
      this.rebuildGridDisplay();
      this.layoutGrid();
      const center = this.cellToPixel(this.selectedCol, this.selectedRow);
      this.droneX = center.x;
      this.droneY = this.gridOriginY + GRID_SIZE * this.tileSize + 18;
      this.droneTargetX = center.x;
      this.droneTargetY = center.y;
      const currentCell = this.reserve.cells[this.selectedRow][this.selectedCol];
      this.cb?.onSelectionChanged(currentCell, this.isCellReachable(currentCell.row));
    }
    isCellReachable(row) {
      if (this.upgrades.droneRangeLevel >= 2) return true;
      return row >= 2;
    }
    getSelectedCell() {
      if (!this.reserve) return null;
      return this.reserve.cells[this.selectedRow]?.[this.selectedCol] ?? null;
    }
    moveSelectionBy(dc, dr) {
      const nc = import_phaser.default.Math.Clamp(this.selectedCol + dc, 0, GRID_SIZE - 1);
      const nr = import_phaser.default.Math.Clamp(this.selectedRow + dr, 0, GRID_SIZE - 1);
      if (nc === this.selectedCol && nr === this.selectedRow) return;
      this.moveSelectionTo(nc, nr, true);
    }
    moveSelectionTo(col, row, playSfx) {
      if (!this.reserve) return;
      this.selectedCol = col;
      this.selectedRow = row;
      const pos = this.cellToPixel(col, row);
      this.droneTargetX = pos.x;
      this.droneTargetY = pos.y;
      if (playSfx) {
        this.audio?.playDroneMove();
      }
      this.drawCursor();
      const cell = this.reserve.cells[row][col];
      this.cb?.onSelectionChanged(cell, this.isCellReachable(row));
    }
    pickRandomUnbiasedCell(autoDrop) {
      if (!this.reserve || this.isScanning) return null;
      const candidates = [];
      for (let r = 0; r < GRID_SIZE; r++) {
        if (!this.isCellReachable(r)) continue;
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = this.reserve.cells[r][c];
          if (!cell.sampled && !cell.isBiasTrap) {
            candidates.push(cell);
          }
        }
      }
      if (candidates.length === 0) return null;
      const chosen = candidates[Math.floor(Math.random() * candidates.length)];
      this.moveSelectionTo(chosen.col, chosen.row, true);
      if (autoDrop) {
        this.dropQuadratAtSelection();
      }
      return chosen;
    }
    dropQuadratAtSelection() {
      if (!this.reserve || !this.isSamplingActive || this.isScanning) return false;
      const cell = this.reserve.cells[this.selectedRow][this.selectedCol];
      if (cell.sampled) return false;
      if (!this.isCellReachable(cell.row)) {
        this.audio?.playBiasAlert();
        this.cb?.onOutOfRangeAttempt(cell);
        return false;
      }
      this.isScanning = true;
      const pos = this.cellToPixel(cell.col, cell.row);
      this.droneTargetX = pos.x;
      this.droneTargetY = pos.y;
      this.audio?.playQuadratScan();
      const scanDuration = this.upgrades.wideScan ? 240 : 380;
      const half = this.tileSize * 0.44;
      const color = cell.isBiasTrap ? 16498468 : 3462041;
      const scanObj = { progress: 0 };
      this.tweens.add({
        targets: scanObj,
        progress: 1,
        duration: scanDuration,
        ease: "Sine.easeOut",
        onUpdate: () => {
          this.scanBeamGfx.clear();
          const p = scanObj.progress;
          this.scanBeamGfx.lineStyle(3, color, 1 - p * 0.4);
          this.scanBeamGfx.strokeRoundedRect(
            pos.x - half * (0.4 + 0.6 * p),
            pos.y - half * (0.4 + 0.6 * p),
            half * 2 * (0.4 + 0.6 * p),
            half * 2 * (0.4 + 0.6 * p),
            6
          );
          const sweepY = pos.y - half + p * half * 2;
          this.scanBeamGfx.lineStyle(2, 16777215, 0.75);
          this.scanBeamGfx.lineBetween(pos.x - half, sweepY, pos.x + half, sweepY);
        },
        onComplete: () => {
          this.scanBeamGfx.clear();
          this.completeCellSample(cell);
        }
      });
      return true;
    }
    completeCellSample(cell) {
      cell.sampled = true;
      this.isScanning = false;
      const vis = this.cellVisuals[cell.row]?.[cell.col];
      const pos = this.cellToPixel(cell.col, cell.row);
      if (vis) {
        vis.quadratFrame.clear();
        const color = cell.isBiasTrap ? 16498468 : 3462041;
        const half = this.tileSize * 0.45;
        vis.quadratFrame.fillStyle(color, cell.isBiasTrap ? 0.24 : 0.16);
        vis.quadratFrame.fillRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
        vis.quadratFrame.lineStyle(2.5, color, 0.95);
        vis.quadratFrame.strokeRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
        const frogScale = this.tileSize * 0.48 / 256;
        vis.frogIcon = this.add.image(pos.x - this.tileSize * 0.14, pos.y + this.tileSize * 0.04, "frog").setScale(frogScale * 0.2).setDepth(11);
        this.mapContainer.add(vis.frogIcon);
        this.tweens.add({
          targets: vis.frogIcon,
          scale: frogScale,
          duration: 240,
          ease: "Back.easeOut"
        });
        vis.countBadge = this.add.text(pos.x + this.tileSize * 0.16, pos.y - this.tileSize * 0.04, `${cell.frogCount}`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: `${Math.max(15, Math.round(this.tileSize * 0.34))}px`,
          color: cell.isBiasTrap ? "#fef08a" : "#ecfdf5",
          stroke: "#041f1c",
          strokeThickness: 4
        }).setOrigin(0.5).setDepth(12);
        this.mapContainer.add(vis.countBadge);
      }
      if (cell.isBiasTrap) {
        this.audio?.playBiasAlert();
        this.spawnFloatingText(pos.x, pos.y - 10, `BIAS TRAP! ${cell.frogCount} frogs`, "#fde68a");
      } else {
        this.audio?.playFrogCount();
        this.spawnFloatingText(pos.x, pos.y - 10, `+${cell.frogCount} frogs`, "#6ee7b7");
      }
      this.cb?.onCellSampled(cell);
    }
    spawnFloatingText(x, y, label, color) {
      const txt = this.add.text(x, y, label, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color,
        stroke: "#04191b",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.floatingGroup.add(txt);
      this.tweens.add({
        targets: txt,
        y: y - 34,
        alpha: 0,
        duration: 1050,
        ease: "Cubic.easeOut",
        onComplete: () => txt.destroy()
      });
    }
    rebuildGridDisplay() {
      this.mapContainer.removeAll(true);
      this.cellVisuals = [];
      this.axisLabels = [];
      if (!this.reserve) return;
      for (let r = 0; r < GRID_SIZE; r++) {
        const rowVis = [];
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = this.reserve.cells[r][c];
          const baseColor = cell.isBiasTrap ? 3878685 : (r + c) % 2 === 0 ? 998208 : 1262922;
          const bgRect = this.add.rectangle(0, 0, 50, 50, baseColor, cell.isBiasTrap ? 0.56 : 0.42);
          bgRect.setStrokeStyle(1, 6220500, 0.22);
          this.mapContainer.add(bgRect);
          let propSprite;
          if (cell.terrain === "lilypad") {
            propSprite = this.add.image(0, 0, "lilypad_tile").setAlpha(0.92);
            propSprite.setAngle((r * 37 + c * 73) % 4 * 90);
            this.mapContainer.add(propSprite);
          } else if (cell.terrain === "cattail") {
            propSprite = this.add.image(0, 0, "cattail_tile").setAlpha(0.92);
            this.mapContainer.add(propSprite);
          } else if (cell.terrain === "shoreline_bias") {
            propSprite = this.add.image(0, 0, "boardwalk_dock").setAlpha(0.96);
            if (r < GRID_SIZE - 1) {
              propSprite.setAngle(90);
            }
            this.mapContainer.add(propSprite);
          }
          const biasGlow = this.add.rectangle(0, 0, 50, 50, 16498468, 0);
          biasGlow.setStrokeStyle(2, 16498468, 0);
          this.mapContainer.add(biasGlow);
          const lockTint = this.add.rectangle(0, 0, 50, 50, 267031, 0);
          this.mapContainer.add(lockTint);
          const quadratFrame = this.add.graphics();
          this.mapContainer.add(quadratFrame);
          rowVis.push({ bgRect, propSprite, quadratFrame, biasGlow, lockTint });
        }
        this.cellVisuals.push(rowVis);
      }
      for (let c = 0; c < GRID_SIZE; c++) {
        const lbl = this.add.text(0, 0, COL_LABELS[c], {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          color: "#a7f3d0",
          stroke: "#041a1d",
          strokeThickness: 3
        }).setOrigin(0.5);
        this.mapContainer.add(lbl);
        this.axisLabels.push(lbl);
      }
      for (let r = 0; r < GRID_SIZE; r++) {
        const lbl = this.add.text(0, 0, `${r + 1}`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          color: "#a7f3d0",
          stroke: "#041a1d",
          strokeThickness: 3
        }).setOrigin(0.5);
        this.mapContainer.add(lbl);
        this.axisLabels.push(lbl);
      }
      this.refreshReachabilityAndBiasVisuals();
    }
    refreshReachabilityAndBiasVisuals() {
      if (!this.reserve) return;
      for (let r = 0; r < GRID_SIZE; r++) {
        const reachable = this.isCellReachable(r);
        for (let c = 0; c < GRID_SIZE; c++) {
          const cell = this.reserve.cells[r][c];
          const vis = this.cellVisuals[r]?.[c];
          if (!vis) continue;
          vis.lockTint.setFillStyle(267031, reachable ? 0 : 0.44);
          if (cell.isBiasTrap && this.upgrades.biasDetector) {
            vis.biasGlow.setFillStyle(16498468, 0.14);
            vis.biasGlow.setStrokeStyle(2, 16498468, 0.72);
          } else if (cell.isBiasTrap) {
            vis.biasGlow.setFillStyle(16498468, 0.04);
            vis.biasGlow.setStrokeStyle(1, 16498468, 0.25);
          } else {
            vis.biasGlow.setFillStyle(16498468, 0);
            vis.biasGlow.setStrokeStyle(0, 16498468, 0);
          }
        }
      }
    }
    handleResize(width, height) {
      if (this.waterBg) {
        this.waterBg.setSize(width, height);
      }
      this.layoutGrid();
    }
    layoutGrid() {
      const { width, height } = this.scale;
      const topSafe = height < 520 ? 58 : 78;
      const bottomSafe = height < 520 ? 64 : 84;
      const sideSafe = 34;
      const availW = Math.max(220, width - sideSafe * 2);
      const availH = Math.max(220, height - topSafe - bottomSafe);
      this.tileSize = Math.floor(Math.min(availW, availH) / GRID_SIZE);
      const gridPx = this.tileSize * GRID_SIZE;
      this.gridOriginX = Math.floor((width - gridPx) / 2);
      this.gridOriginY = Math.floor(topSafe + (availH - gridPx) / 2);
      this.gridFrameGfx.clear();
      this.gridFrameGfx.fillStyle(400159, 0.62);
      this.gridFrameGfx.fillRoundedRect(
        this.gridOriginX - 24,
        this.gridOriginY - 22,
        gridPx + 48,
        gridPx + 40,
        14
      );
      this.gridFrameGfx.lineStyle(2, this.reserve?.id === "B" ? 3718648 : 3462041, 0.55);
      this.gridFrameGfx.strokeRoundedRect(
        this.gridOriginX - 24,
        this.gridOriginY - 22,
        gridPx + 48,
        gridPx + 40,
        14
      );
      this.rangeRingGfx.clear();
      if (this.reserve && this.upgrades.droneRangeLevel < 2) {
        const dividerY = this.gridOriginY + this.tileSize * 2;
        this.rangeRingGfx.lineStyle(2, 16498468, 0.72);
        this.rangeRingGfx.lineBetween(this.gridOriginX, dividerY, this.gridOriginX + gridPx, dividerY);
      }
      if (this.reserve && this.cellVisuals.length === GRID_SIZE) {
        for (let r = 0; r < GRID_SIZE; r++) {
          for (let c = 0; c < GRID_SIZE; c++) {
            const vis = this.cellVisuals[r][c];
            const cell = this.reserve.cells[r][c];
            const pos = this.cellToPixel(c, r);
            vis.bgRect.setPosition(pos.x, pos.y).setSize(this.tileSize - 2, this.tileSize - 2);
            vis.biasGlow.setPosition(pos.x, pos.y).setSize(this.tileSize - 4, this.tileSize - 4);
            vis.lockTint.setPosition(pos.x, pos.y).setSize(this.tileSize - 2, this.tileSize - 2);
            if (vis.propSprite) {
              const propRatio = cell.terrain === "shoreline_bias" ? 0.88 : 0.72;
              vis.propSprite.setPosition(pos.x, pos.y).setScale(this.tileSize * propRatio / 256);
            }
            if (cell.sampled) {
              vis.quadratFrame.clear();
              const color = cell.isBiasTrap ? 16498468 : 3462041;
              const half = this.tileSize * 0.45;
              vis.quadratFrame.fillStyle(color, cell.isBiasTrap ? 0.24 : 0.16);
              vis.quadratFrame.fillRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
              vis.quadratFrame.lineStyle(2.5, color, 0.95);
              vis.quadratFrame.strokeRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 5);
            }
            if (vis.frogIcon) {
              vis.frogIcon.setPosition(pos.x - this.tileSize * 0.14, pos.y + this.tileSize * 0.04).setScale(this.tileSize * 0.48 / 256);
            }
            if (vis.countBadge) {
              vis.countBadge.setPosition(pos.x + this.tileSize * 0.16, pos.y - this.tileSize * 0.04).setFontSize(Math.max(15, Math.round(this.tileSize * 0.34)));
            }
          }
        }
        for (let c = 0; c < GRID_SIZE; c++) {
          const lbl = this.axisLabels[c];
          if (lbl) {
            lbl.setPosition(this.gridOriginX + (c + 0.5) * this.tileSize, this.gridOriginY - 11);
          }
        }
        for (let r = 0; r < GRID_SIZE; r++) {
          const lbl = this.axisLabels[GRID_SIZE + r];
          if (lbl) {
            lbl.setPosition(this.gridOriginX - 13, this.gridOriginY + (r + 0.5) * this.tileSize);
          }
        }
      }
      const droneScale = Math.max(0.16, this.tileSize * 0.86 / 256);
      this.droneSprite.setScale(droneScale);
      this.droneShadow.setDisplaySize(this.tileSize * 0.72, this.tileSize * 0.38);
      const target = this.cellToPixel(this.selectedCol, this.selectedRow);
      this.droneTargetX = target.x;
      this.droneTargetY = target.y;
      if (!this.isTitleMode) {
        this.droneX = target.x;
        this.droneY = target.y;
      }
      this.drawCursor();
    }
    drawCursor() {
      this.cursorGfx.clear();
      if (!this.isSamplingActive || !this.reserve) return;
      const pos = this.cellToPixel(this.selectedCol, this.selectedRow);
      const cell = this.reserve.cells[this.selectedRow][this.selectedCol];
      const half = this.tileSize * 0.48;
      const color = !this.isCellReachable(cell.row) ? 16478597 : cell.isBiasTrap && this.upgrades.biasDetector ? 16498468 : 7268279;
      this.cursorGfx.lineStyle(3, color, 0.95);
      this.cursorGfx.strokeRoundedRect(pos.x - half, pos.y - half, half * 2, half * 2, 7);
    }
    cellToPixel(col, row) {
      return {
        x: this.gridOriginX + (col + 0.5) * this.tileSize,
        y: this.gridOriginY + (row + 0.5) * this.tileSize
      };
    }
    pixelToCell(x, y) {
      if (!this.reserve) return null;
      const col = Math.floor((x - this.gridOriginX) / this.tileSize);
      const row = Math.floor((y - this.gridOriginY) / this.tileSize);
      if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;
      return this.reserve.cells[row][col];
    }
    stepSim(dtSec) {
      this.elapsed += dtSec;
      if (this.waterBg) {
        this.waterBg.tilePositionX += dtSec * 5;
        this.waterBg.tilePositionY += dtSec * 3;
      }
      if (this.isTitleMode && this.reserve) {
        this.patrolTimer += dtSec;
        if (this.patrolTimer > 2.1) {
          this.patrolTimer = 0;
          const c = import_phaser.default.Math.Between(1, GRID_SIZE - 2);
          const r = import_phaser.default.Math.Between(2, GRID_SIZE - 2);
          const pos = this.cellToPixel(c, r);
          this.droneTargetX = pos.x;
          this.droneTargetY = pos.y;
        }
      }
      const speed = this.upgrades.droneRangeLevel >= 3 ? 13 : 8.5;
      const lerp = Math.min(1, dtSec * speed);
      this.droneX += (this.droneTargetX - this.droneX) * lerp;
      this.droneY += (this.droneTargetY - this.droneY) * lerp;
      const bob = Math.sin(this.elapsed * 4.5) * 3.5;
      this.droneSprite.setPosition(this.droneX, this.droneY + bob);
      this.droneSprite.setRotation(Math.sin(this.elapsed * 2.2) * 0.04);
      this.droneShadow.setPosition(this.droneX + 4, this.droneY + this.tileSize * 0.24);
      const { width, height } = this.scale;
      for (const f of this.fireflies) {
        f.dot.x += f.speedX * dtSec;
        f.dot.y += f.speedY * dtSec;
        f.dot.alpha = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(this.elapsed * 2.4 + f.phase));
        if (f.dot.x < 0) f.dot.x = width;
        if (f.dot.x > width) f.dot.x = 0;
        if (f.dot.y < 0) f.dot.y = height;
        if (f.dot.y > height) f.dot.y = 0;
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      this.stepSim(dtSec);
    }
  };

  // src/ui/OverlayUI.ts
  var OverlayUI = class {
    audio;
    cb;
    titleScreen;
    hudTop;
    hudBottom;
    hudToast;
    modalRoot;
    hudRound;
    hudReserve;
    hudQuadrats;
    hudBias;
    hudGrants;
    btnMute;
    btnHelp;
    btnStart;
    btnRandomize;
    btnDrop;
    dockCoord;
    dockHint;
    toastTimer = null;
    isTouch = false;
    constructor(audio, callbacks) {
      this.audio = audio;
      this.cb = callbacks;
      this.isTouch = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      this.titleScreen = document.getElementById("title-screen");
      this.hudTop = document.getElementById("hud-top");
      this.hudBottom = document.getElementById("hud-bottom");
      this.hudToast = document.getElementById("hud-toast");
      this.modalRoot = document.getElementById("modal-root");
      this.hudRound = document.getElementById("hud-round");
      this.hudReserve = document.getElementById("hud-reserve");
      this.hudQuadrats = document.getElementById("hud-quadrats");
      this.hudBias = document.getElementById("hud-bias");
      this.hudGrants = document.getElementById("hud-grants");
      this.btnMute = document.getElementById("btn-mute");
      this.btnHelp = document.getElementById("btn-help");
      this.btnStart = document.getElementById("btn-start-game");
      this.btnRandomize = document.getElementById("btn-randomize");
      this.btnDrop = document.getElementById("btn-drop");
      this.dockCoord = document.getElementById("dock-coord");
      this.dockHint = document.getElementById("dock-hint");
      this.bindStaticControls();
      this.updateMuteLabel();
    }
    bindStaticControls() {
      this.btnStart.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.playClick();
        this.cb.onStartGame();
      });
      this.btnRandomize.addEventListener("click", () => {
        this.audio.playClick();
        this.cb.onRandomizeCoord();
      });
      this.btnDrop.addEventListener("click", () => {
        this.audio.playClick();
        this.cb.onDropQuadrat();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.btnHelp.addEventListener("click", () => {
        this.audio.playClick();
        this.showHelpModal();
      });
    }
    updateMuteLabel() {
      this.btnMute.textContent = this.audio.isMuted() ? "SFX Off" : "SFX On";
    }
    showTitle() {
      this.titleScreen.classList.remove("hidden");
      this.hudTop.classList.add("hidden");
      this.hudBottom.classList.add("hidden");
      this.hideModal();
    }
    showGameplayHud(showDock) {
      this.titleScreen.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      if (showDock) {
        this.hudBottom.classList.remove("hidden");
      } else {
        this.hudBottom.classList.add("hidden");
      }
    }
    updateHud(snapshot, reserveName, cellDesc, canDrop) {
      this.hudRound.textContent = `${snapshot.roundNumber} / ${snapshot.totalRounds}`;
      this.hudReserve.textContent = reserveName;
      this.hudReserve.className = `hud-val ${snapshot.activeReserve === "A" ? "emerald" : "teal"}`;
      this.hudQuadrats.textContent = `${snapshot.samplesCollected} / ${snapshot.sampleTarget}`;
      if (snapshot.biasTrapsHit === 0) {
        this.hudBias.textContent = "0 Clean";
        this.hudBias.className = "hud-val emerald";
      } else {
        this.hudBias.textContent = `${snapshot.biasTrapsHit} Skewed`;
        this.hudBias.className = "hud-val amber";
      }
      this.hudGrants.textContent = `$${snapshot.grants}`;
      this.dockCoord.textContent = `Drone at ${snapshot.player.coord} \xB7 ${cellDesc}`;
      this.dockHint.textContent = this.isTouch ? "Tap any reachable interior marsh tile to sample, or tap Randomize Coord." : "Click a tile or use WASD/Arrows + Space to drop a quadrat (R = Randomize). Avoid shoreline docks!";
      this.btnDrop.disabled = !canDrop;
    }
    showToast(message, variant = "info", durationMs = 2600) {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
      }
      this.hudToast.textContent = message;
      this.hudToast.className = variant === "warn" ? "warn" : "";
      this.hudToast.classList.remove("hidden");
      this.toastTimer = window.setTimeout(() => {
        this.hudToast.classList.add("hidden");
        this.toastTimer = null;
      }, durationMs);
    }
    hideModal() {
      this.modalRoot.classList.add("hidden");
      this.modalRoot.innerHTML = "";
    }
    showScalingModal(reserve) {
      const stats = computeSampleStats(reserve.samples);
      const scaledEstimate = Math.round(stats.mean * reserve.totalQuadrats);
      const defaultSlider = Math.max(60, Math.min(800, Math.round(scaledEstimate / 10) * 10));
      const chipsHtml = reserve.samples.map(
        (s) => `<div class="sample-chip ${s.isBiasTrap ? "biased" : ""}">
            <strong>${s.coordLabel}</strong>: ${s.frogCount} frogs${s.isBiasTrap ? " (BIAS)" : ""}
          </div>`
      ).join("");
      this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Step 2 \xB7 Proportional Population Scaling</div>
            <h2 class="modal-title">${reserve.name} \u2014 Estimate Total Frogs</h2>
          </div>
        </div>

        <div class="sample-chips">${chipsHtml}</div>

        <div class="formula-box">
          <div>
            <div class="hud-label">Sample Mean (Frogs / Quadrat)</div>
            <div class="formula-eq">${stats.sum} frogs \xF7 ${stats.count} quadrats = <span style="color:var(--emerald-bright)">${stats.mean}</span></div>
          </div>
          <div>
            <div class="hud-label">Scale Up To Whole Reserve</div>
            <div class="formula-eq">${stats.mean} \xD7 ${reserve.totalQuadrats} quadrats \u2248 ?</div>
          </div>
        </div>

        <div class="slider-panel" id="scaling-input-panel">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
            <span style="font-size:14px; color:var(--cream);">Set your total frog population estimate for <strong>${reserve.name}</strong>:</span>
            <div style="display:flex; gap:6px;">
              <button class="btn btn-secondary btn-small" id="btn-step-minus">-20</button>
              <button class="btn btn-secondary btn-small" id="btn-step-plus">+20</button>
            </div>
          </div>
          <div class="slider-row">
            <input type="range" id="scale-slider" min="60" max="800" step="5" value="${defaultSlider}" />
            <input type="number" id="scale-number" class="num-input" min="60" max="960" value="${defaultSlider}" />
          </div>
        </div>

        <div id="scaling-feedback" class="hidden"></div>

        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-submit-scale">Lock In Estimate</button>
          <button class="btn btn-amber hidden" id="btn-continue-scale">Continue \u2192</button>
        </div>
      </div>
    `;
      this.modalRoot.classList.remove("hidden");
      const slider = document.getElementById("scale-slider");
      const numInput = document.getElementById("scale-number");
      const btnMinus = document.getElementById("btn-step-minus");
      const btnPlus = document.getElementById("btn-step-plus");
      const btnSubmit = document.getElementById("btn-submit-scale");
      const btnContinue = document.getElementById("btn-continue-scale");
      const syncValue = (val) => {
        const clamped = Math.max(60, Math.min(960, Math.round(val)));
        slider.value = String(Math.min(800, clamped));
        numInput.value = String(clamped);
      };
      slider.addEventListener("input", () => syncValue(Number(slider.value)));
      numInput.addEventListener("input", () => syncValue(Number(numInput.value) || 60));
      btnMinus.addEventListener("click", () => {
        this.audio.playClick();
        syncValue(Number(numInput.value) - 20);
      });
      btnPlus.addEventListener("click", () => {
        this.audio.playClick();
        syncValue(Number(numInput.value) + 20);
      });
      btnSubmit.addEventListener("click", () => {
        const estimate = Number(numInput.value) || scaledEstimate;
        this.cb.onSubmitScaling(reserve.id, estimate);
        const errPct = Math.round(Math.abs(estimate - reserve.truePopulation) / Math.max(1, reserve.truePopulation) * 100);
        const accuracyPct = Math.max(0, 100 - errPct);
        const isGood = accuracyPct >= 82;
        const fb = document.getElementById("scaling-feedback");
        fb.className = `feedback-box ${isGood ? "" : "warn"}`;
        fb.innerHTML = `
        <strong>Estimate Locked: ${estimate} frogs</strong> \xB7 <strong>True Reserve Population: ${reserve.truePopulation} frogs</strong>
        <br/>
        Formula check: <code>${stats.mean} \xD7 ${reserve.totalQuadrats} = ${scaledEstimate}</code> \xB7 Accuracy: <strong>${accuracyPct}%</strong>
        ${stats.biasCount > 0 ? `<br/><span style="color:#fde68a;">Convenience-Bias Note: ${stats.biasCount} shoreline dock sample(s) inflated your sample mean above the true interior mean (${reserve.trueMean}).</span>` : `<br/><span style="color:#a7f3d0;">Clean random sample! Unbiased interior quadrats gave a reliable population estimate.</span>`}
      `;
        slider.disabled = true;
        numInput.disabled = true;
        btnMinus.disabled = true;
        btnPlus.disabled = true;
        btnSubmit.classList.add("hidden");
        btnContinue.classList.remove("hidden");
        btnContinue.textContent = reserve.id === "A" ? "Survey Reserve B \u2192" : "Compare Dot Plots \u2192";
      });
      btnContinue.addEventListener("click", () => {
        this.audio.playClick();
        this.cb.onContinueAfterScaling(reserve.id);
      });
    }
    showDotPlotModal(reserveA, reserveB, question) {
      const statsA = computeSampleStats(reserveA.samples);
      const statsB = computeSampleStats(reserveB.samples);
      const maxVal = Math.max(12, statsA.max + 1, statsB.max + 1);
      const svgHtml = this.buildDotPlotSvg(reserveA, reserveB, statsA, statsB, maxVal);
      const choicesHtml = question.choices.map(
        (c) => `<button class="choice-btn" data-choice="${c.id}">${c.label}</button>`
      ).join("");
      this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Step 3 \xB7 ${question.focusLabel}</div>
            <h2 class="modal-title">Reserve Dot Plot Comparison</h2>
          </div>
        </div>

        <div class="dotplot-wrap">
          <div class="dotplot-legend">
            <div style="display:flex; gap:12px; flex-wrap:wrap;">
              <span class="legend-item"><span class="legend-dot" style="background:#34d399;"></span>${reserveA.name}</span>
              <span class="legend-item"><span class="legend-dot" style="background:#38bdf8;"></span>${reserveB.name}</span>
            </div>
            <div style="display:flex; gap:12px; flex-wrap:wrap; font-size:12px;">
              <span>\u2506 Dashed = Mean</span>
              <span>\u25C6 Diamond = Median</span>
              <span>\u2501 Bar = IQR Spread</span>
            </div>
          </div>
          ${svgHtml}
        </div>

        <div class="stats-grid">
          <div class="stat-card" style="border-color: rgba(52, 211, 153, 0.45);">
            <h4 style="color:#6ee7b7;">${reserveA.name}</h4>
            <div class="stat-metrics">
              <span>Mean: <strong>${statsA.mean}</strong></span>
              <span>Median: <strong>${statsA.median}</strong></span>
              <span>Range: <strong>${statsA.range}</strong></span>
              <span>IQR: <strong>${statsA.iqr}</strong></span>
            </div>
          </div>
          <div class="stat-card" style="border-color: rgba(56, 189, 248, 0.45);">
            <h4 style="color:#7dd3fc;">${reserveB.name}</h4>
            <div class="stat-metrics">
              <span>Mean: <strong>${statsB.mean}</strong></span>
              <span>Median: <strong>${statsB.median}</strong></span>
              <span>Range: <strong>${statsB.range}</strong></span>
              <span>IQR: <strong>${statsB.iqr}</strong></span>
            </div>
          </div>
        </div>

        <div class="question-box">
          <p class="question-prompt">${question.prompt}</p>
          <div class="choice-list" id="conservation-choices">${choicesHtml}</div>
        </div>

        <div id="dotplot-feedback" class="hidden"></div>

        <div class="modal-footer">
          <button class="btn btn-primary hidden" id="btn-dotplot-next">View Field Grants &amp; Upgrades \u2192</button>
        </div>
      </div>
    `;
      this.modalRoot.classList.remove("hidden");
      const buttons = Array.from(
        this.modalRoot.querySelectorAll("#conservation-choices .choice-btn")
      );
      const feedbackEl = document.getElementById("dotplot-feedback");
      const btnNext = document.getElementById("btn-dotplot-next");
      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          const chosenId = btn.dataset.choice;
          const isCorrect = chosenId === question.correctChoiceId;
          this.cb.onAnswerConservation(chosenId);
          buttons.forEach((b) => {
            b.disabled = true;
            if (b.dataset.choice === question.correctChoiceId) {
              b.classList.add("correct");
            } else if (b === btn && !isCorrect) {
              b.classList.add("wrong");
            }
          });
          feedbackEl.className = `feedback-box ${isCorrect ? "" : "warn"}`;
          feedbackEl.innerHTML = `
          <strong>${isCorrect ? "Evidence-Backed Call! +$120 Grant Bonus" : "Review the Dot Plots:"}</strong>
          <br/>${question.explanation}
        `;
          btnNext.classList.remove("hidden");
        });
      });
      btnNext.addEventListener("click", () => {
        this.audio.playClick();
        this.cb.onContinueAfterDotPlot();
      });
    }
    buildDotPlotSvg(reserveA, reserveB, statsA, statsB, maxVal) {
      const W = 640;
      const H = 200;
      const padL = 34;
      const padR = 24;
      const plotW = W - padL - padR;
      const xOf = (val) => padL + val / maxVal * plotW;
      const axisY_A = 74;
      const axisY_B = 160;
      const renderDots = (samples, baseY, color) => {
        const counts = /* @__PURE__ */ new Map();
        return samples.map((s) => {
          const stack = counts.get(s.frogCount) ?? 0;
          counts.set(s.frogCount, stack + 1);
          const cx = xOf(s.frogCount);
          const cy = baseY - 12 - stack * 15;
          const stroke = s.isBiasTrap ? "#fbbf24" : "#04211b";
          const sw = s.isBiasTrap ? 2.5 : 1.5;
          return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.2" fill="${color}" stroke="${stroke}" stroke-width="${sw}" />`;
        }).join("");
      };
      const renderMarkers = (stats, baseY, color) => {
        const meanX = xOf(stats.mean);
        const medX = xOf(stats.median);
        const q1X = xOf(stats.q1);
        const q3X = xOf(stats.q3);
        return `
        <line x1="${q1X.toFixed(1)}" y1="${baseY + 8}" x2="${q3X.toFixed(1)}" y2="${baseY + 8}" stroke="${color}" stroke-width="4" stroke-linecap="round" opacity="0.85" />
        <line x1="${meanX.toFixed(1)}" y1="${baseY - 56}" x2="${meanX.toFixed(1)}" y2="${baseY + 4}" stroke="${color}" stroke-width="2" stroke-dasharray="4 3" />
        <polygon points="${medX.toFixed(1)},${baseY - 5} ${(medX + 5).toFixed(1)},${baseY} ${medX.toFixed(1)},${baseY + 5} ${(medX - 5).toFixed(1)},${baseY}" fill="#fef08a" stroke="#04211b" stroke-width="1" />
      `;
      };
      let ticks = "";
      for (let v = 0; v <= maxVal; v++) {
        const x = xOf(v).toFixed(1);
        ticks += `
        <line x1="${x}" y1="${axisY_A}" x2="${x}" y2="${axisY_A + 4}" stroke="#4b7b82" stroke-width="1" />
        <line x1="${x}" y1="${axisY_B}" x2="${x}" y2="${axisY_B + 5}" stroke="#649aa2" stroke-width="1" />
        <text x="${x}" y="${axisY_B + 22}" fill="#a7c9c3" font-size="11" text-anchor="middle" font-family="VarelaRound, sans-serif">${v}</text>
      `;
      }
      return `
      <svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block; max-height:205px;">
        <text x="${padL}" y="16" fill="#6ee7b7" font-size="12" font-weight="bold" font-family="ChakraPetch, sans-serif">${reserveA.name.toUpperCase()}</text>
        <line x1="${padL}" y1="${axisY_A}" x2="${W - padR}" y2="${axisY_A}" stroke="#356168" stroke-width="1.5" />
        ${renderMarkers(statsA, axisY_A, "#34d399")}
        ${renderDots(reserveA.samples, axisY_A, "#34d399")}

        <text x="${padL}" y="102" fill="#7dd3fc" font-size="12" font-weight="bold" font-family="ChakraPetch, sans-serif">${reserveB.name.toUpperCase()}</text>
        <line x1="${padL}" y1="${axisY_B}" x2="${W - padR}" y2="${axisY_B}" stroke="#356168" stroke-width="1.5" />
        ${renderMarkers(statsB, axisY_B, "#38bdf8")}
        ${renderDots(reserveB.samples, axisY_B, "#38bdf8")}

        ${ticks}
        <text x="${W / 2}" y="${H - 3}" fill="#8bb4ae" font-size="11" text-anchor="middle" font-family="VarelaRound, sans-serif">Frogs per Quadrat</text>
      </svg>
    `;
    }
    showRoundSummaryModal(breakdown, totalGrants, upgrades, isFinalRound) {
      const rangeCost = upgrades.droneRangeLevel === 1 ? 140 : 200;
      const rangeMaxed = upgrades.droneRangeLevel >= 3;
      const biasCost = 130;
      const wideCost = 180;
      this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Mission ${breakdown.roundNumber} Complete</div>
            <h2 class="modal-title">Field Grants &amp; Drone Upgrades</h2>
          </div>
          <div class="hud-pill" style="padding:6px 12px;">
            <div>
              <span class="hud-label">Available Grants</span>
              <span class="hud-val amber">$${totalGrants}</span>
            </div>
          </div>
        </div>

        <div class="stats-grid">
          <div class="stat-card">
            <h4 style="color:var(--emerald-bright);">Survey Accuracy</h4>
            <div style="font-size:13px; color:#d1fae5; line-height:1.5;">
              Reserve A Scaling: <strong>+${breakdown.scalingScoreA} pts</strong><br/>
              Reserve B Scaling: <strong>+${breakdown.scalingScoreB} pts</strong><br/>
              Conservation Call: <strong>${breakdown.conservationCorrect ? `+${breakdown.conservationBonus} pts` : "0 pts"}</strong>
            </div>
          </div>
          <div class="stat-card">
            <h4 style="color:var(--amber);">Grant Payout</h4>
            <div style="font-size:13px; color:#fef3c7; line-height:1.5;">
              Bias Penalty: <strong>-${breakdown.biasPenalty} pts</strong><br/>
              Mission Score: <strong>${breakdown.totalRoundScore} pts</strong><br/>
              Field Grants Earned: <strong style="color:var(--amber);">+$${breakdown.grantsEarned}</strong>
            </div>
          </div>
        </div>

        ${!isFinalRound ? `
          <div class="upgrade-grid">
            <div class="upgrade-card">
              <div>
                <div class="upgrade-title">Extended Drone Range (Lv ${upgrades.droneRangeLevel}/3)</div>
                <div class="upgrade-desc">Unlock deep interior Rows 1\u20132 and boost drone flight speed across the marsh.</div>
              </div>
              <button class="btn btn-secondary btn-small" id="buy-range" ${rangeMaxed || totalGrants < rangeCost ? "disabled" : ""}>
                ${rangeMaxed ? "Maxed Out" : `Upgrade \xB7 $${rangeCost}`}
              </button>
            </div>

            <div class="upgrade-card">
              <div>
                <div class="upgrade-title">Bias Detector Ping</div>
                <div class="upgrade-desc">Highlights convenience-bias shoreline traps with an amber warning pulse before sampling.</div>
              </div>
              <button class="btn btn-secondary btn-small" id="buy-bias" ${upgrades.biasDetector || totalGrants < biasCost ? "disabled" : ""}>
                ${upgrades.biasDetector ? "Installed" : `Install \xB7 $${biasCost}`}
              </button>
            </div>

            <div class="upgrade-card">
              <div>
                <div class="upgrade-title">Wide-Scan Stabilizer</div>
                <div class="upgrade-desc">Adds +1 bonus quadrat sample per reserve (larger sample = higher accuracy) &amp; faster scans.</div>
              </div>
              <button class="btn btn-secondary btn-small" id="buy-wide" ${upgrades.wideScan || totalGrants < wideCost ? "disabled" : ""}>
                ${upgrades.wideScan ? "Installed" : `Install \xB7 $${wideCost}`}
              </button>
            </div>
          </div>
        ` : ""}

        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-next-round">
            ${isFinalRound ? "View Final Expedition Report \u2192" : `Launch Mission ${breakdown.roundNumber + 1} \u2192`}
          </button>
        </div>
      </div>
    `;
      this.modalRoot.classList.remove("hidden");
      document.getElementById("buy-range")?.addEventListener("click", () => this.cb.onBuyUpgrade("range"));
      document.getElementById("buy-bias")?.addEventListener("click", () => this.cb.onBuyUpgrade("bias"));
      document.getElementById("buy-wide")?.addEventListener("click", () => this.cb.onBuyUpgrade("wide"));
      document.getElementById("btn-next-round")?.addEventListener("click", () => {
        this.audio.playClick();
        this.cb.onNextRound();
      });
    }
    showGameOverModal(totalScore, bestScore, totalGrants, totalBias) {
      const rank = totalScore >= 2100 ? "Lead Wetland Ecologist" : totalScore >= 1450 ? "Senior Field Biologist" : "Junior Marsh Surveyor";
      this.modalRoot.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div class="title-badge">Expedition Complete</div>
        <h2 class="modal-title" style="font-size:30px; margin-bottom:8px;">${rank}</h2>
        <p style="color:var(--muted); margin:0 0 16px;">
          You completed all 3 wetland surveys using unbiased random sampling, proportional scaling, and dot-plot analysis.
        </p>

        <div class="stats-grid" style="text-align:left;">
          <div class="stat-card">
            <h4 style="color:var(--emerald-bright);">Expedition Score</h4>
            <div style="font-size:24px; font-family:var(--font-display);">${totalScore} pts</div>
            <div style="font-size:12px; color:var(--muted);">Best Record: ${bestScore} pts</div>
          </div>
          <div class="stat-card">
            <h4 style="color:var(--amber);">Field Record</h4>
            <div style="font-size:14px; color:#fef3c7; line-height:1.5;">
              Remaining Grants: <strong>$${totalGrants}</strong><br/>
              Total Bias Traps Hit: <strong>${totalBias}</strong>
            </div>
          </div>
        </div>

        <div class="modal-footer" style="justify-content:center;">
          <button class="btn btn-primary" id="btn-restart-expedition">Start New Expedition</button>
        </div>
      </div>
    `;
      this.modalRoot.classList.remove("hidden");
      document.getElementById("btn-restart-expedition")?.addEventListener("click", () => {
        this.audio.playClick();
        this.cb.onRestartGame();
      });
    }
    showHelpModal() {
      if (!this.modalRoot.classList.contains("hidden")) return;
      this.modalRoot.innerHTML = `
      <div class="modal-card">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Ecologist Field Guide</div>
            <h2 class="modal-title">How to Run an Unbiased Survey</h2>
          </div>
        </div>
        <div style="font-size:14px; line-height:1.55; color:#d1fae5; margin-bottom:16px;">
          <p><strong>1. Avoid Convenience Bias:</strong> Wooden shoreline boardwalks are easy to reach, but frogs cluster near the docks. Sampling boardwalk tiles inflates your mean and hurts accuracy.</p>
          <p><strong>2. Random Interior Quadrats:</strong> Tap interior marsh cells (or press <strong>Randomize Coord</strong> / <strong>R</strong>) to gather an unbiased random sample across the 8\xD78 grid.</p>
          <p><strong>3. Scale Up:</strong> Multiply your sample mean by <strong>64 total quadrats</strong> to estimate the full reserve frog population.</p>
          <p><strong>4. Compare Dot Plots:</strong> Use <strong>Center</strong> (Mean/Median) and <strong>Spread</strong> (Range/IQR) to make evidence-backed conservation calls and earn Drone Upgrade Grants.</p>
        </div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="btn-close-help">Back to Survey</button>
        </div>
      </div>
    `;
      this.modalRoot.classList.remove("hidden");
      document.getElementById("btn-close-help")?.addEventListener("click", () => {
        this.audio.playClick();
        this.hideModal();
      });
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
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
  var WetlandSurveyController = class {
    audio;
    scene;
    ui;
    phaserGame;
    screen = "title";
    phase = "title";
    score = 0;
    bestScore = 0;
    grants = 0;
    roundIdx = 0;
    totalBiasAllRounds = 0;
    runSeedBase = 202607;
    upgrades = {
      droneRangeLevel: 1,
      biasDetector: false,
      wideScan: false
    };
    reserveA;
    reserveB;
    currentQuestion = null;
    conservationCorrect = false;
    lastBreakdown = null;
    constructor() {
      this.audio = new AudioController();
      this.scene = new WetlandScene();
      this.scene.configure(this.audio, {
        onReady: () => {
          const previewCfg = ROUND_CONFIGS[0];
          this.reserveA = generateReserve("A", previewCfg.reserveA, this.runSeedBase + 11);
          this.reserveB = generateReserve("B", previewCfg.reserveB, this.runSeedBase + 29);
          this.scene.loadReserve(this.reserveA, this.upgrades);
          this.scene.setMode(true, false);
          this.ui.showTitle();
        },
        onCellSampled: (cell) => this.handleCellSampled(cell),
        onSelectionChanged: (cell, reachable) => this.handleSelectionChanged(cell, reachable),
        onOutOfRangeAttempt: (cell) => {
          this.ui.showToast(
            `Row ${cell.row + 1} is beyond Lv 1 Drone Range! Earn Field Grants to upgrade Extended Range.`,
            "warn",
            2800
          );
        }
      });
      this.ui = new OverlayUI(this.audio, {
        onStartGame: () => this.startNewGame(),
        onRandomizeCoord: () => this.handleRandomizeCoord(),
        onDropQuadrat: () => {
          this.scene.dropQuadratAtSelection();
        },
        onSubmitScaling: (reserveId, estimate) => this.handleSubmitScaling(reserveId, estimate),
        onContinueAfterScaling: (reserveId) => this.handleContinueAfterScaling(reserveId),
        onAnswerConservation: (choiceId) => this.handleAnswerConservation(choiceId),
        onContinueAfterDotPlot: () => this.handleContinueAfterDotPlot(),
        onBuyUpgrade: (upgrade) => this.handleBuyUpgrade(upgrade),
        onNextRound: () => this.handleNextRound(),
        onRestartGame: () => this.startNewGame()
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "phaser-host",
        backgroundColor: "#0b2226",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          width: window.innerWidth,
          height: window.innerHeight
        },
        render: {
          mipmapFilter: "LINEAR_MIPMAP_LINEAR",
          antialias: true
        },
        callbacks: {
          postBoot: (game) => {
            enableTileSpriteHardwareRepeat(game);
            game.canvas?.addEventListener("webglcontextlost", (e) => e.preventDefault());
          }
        },
        scene: [this.scene]
      });
      this.audio.preload();
      this.hydrateBestScore();
      this.registerGameHandle();
    }
    async hydrateBestScore() {
      const saved = await loadState("wetland_quadrat_save", { bestScore: 0 });
      this.bestScore = saved.bestScore ?? 0;
    }
    getSampleTarget() {
      const cfg = ROUND_CONFIGS[this.roundIdx] ?? ROUND_CONFIGS[0];
      return cfg.baseSampleTarget + (this.upgrades.wideScan ? 1 : 0);
    }
    getActiveReserve() {
      return this.phase === "sampling_b" || this.phase === "scaling_b" ? this.reserveB : this.reserveA;
    }
    startNewGame() {
      this.screen = "playing";
      this.score = 0;
      this.grants = 0;
      this.roundIdx = 0;
      this.totalBiasAllRounds = 0;
      this.runSeedBase = 202607 + Math.floor(Math.random() * 900);
      this.upgrades = {
        droneRangeLevel: 1,
        biasDetector: false,
        wideScan: false
      };
      this.ui.hideModal();
      this.startRound(0);
    }
    startRound(idx) {
      this.roundIdx = idx;
      const cfg = ROUND_CONFIGS[idx];
      this.reserveA = generateReserve("A", cfg.reserveA, this.runSeedBase + idx * 101 + 17);
      this.reserveB = generateReserve("B", cfg.reserveB, this.runSeedBase + idx * 101 + 53);
      this.conservationCorrect = false;
      this.currentQuestion = null;
      this.phase = "sampling_a";
      this.scene.loadReserve(this.reserveA, this.upgrades);
      this.scene.setMode(false, true);
      this.ui.showGameplayHud(true);
      this.syncHud();
      this.ui.showToast(`${cfg.missionTitle} \u2014 Sample ${this.getSampleTarget()} quadrats in ${this.reserveA.name}!`, "info", 3e3);
    }
    handleRandomizeCoord() {
      if (this.phase !== "sampling_a" && this.phase !== "sampling_b") return;
      const cell = this.scene.pickRandomUnbiasedCell(false);
      if (cell) {
        this.ui.showToast(`Random unbiased coordinate rolled: ${cell.coordLabel} \u2014 press Drop Quadrat!`, "info", 2e3);
      }
    }
    handleCellSampled(cell) {
      const reserve = this.getActiveReserve();
      reserve.samples.push({
        col: cell.col,
        row: cell.row,
        coordLabel: cell.coordLabel,
        frogCount: cell.frogCount,
        isBiasTrap: cell.isBiasTrap
      });
      if (cell.isBiasTrap) {
        this.totalBiasAllRounds += 1;
        this.ui.showToast(
          `Convenience-Bias Trap at ${cell.coordLabel}! Shoreline docks crowd frogs (${cell.frogCount}) and skew your sample.`,
          "warn",
          3200
        );
      }
      this.syncHud();
      if (reserve.samples.length >= this.getSampleTarget()) {
        this.scene.setMode(false, false);
        this.ui.showGameplayHud(false);
        if (this.phase === "sampling_a") {
          this.phase = "scaling_a";
        } else {
          this.phase = "scaling_b";
        }
        window.setTimeout(() => {
          this.ui.showScalingModal(reserve);
        }, 420);
      }
    }
    handleSelectionChanged(cell, reachable) {
      this.syncHud(cell, reachable);
    }
    handleSubmitScaling(reserveId, estimate) {
      const reserve = reserveId === "A" ? this.reserveA : this.reserveB;
      reserve.estimatedPopulation = estimate;
      const errPct = Math.round(
        Math.abs(estimate - reserve.truePopulation) / Math.max(1, reserve.truePopulation) * 100
      );
      reserve.scalingAccuracyPct = Math.max(0, 100 - errPct);
      if (reserve.scalingAccuracyPct >= 82) {
        this.audio.playGrantChime();
      } else {
        this.audio.playDotPop();
      }
    }
    handleContinueAfterScaling(reserveId) {
      this.ui.hideModal();
      if (reserveId === "A") {
        this.phase = "sampling_b";
        this.scene.loadReserve(this.reserveB, this.upgrades);
        this.scene.setMode(false, true);
        this.ui.showGameplayHud(true);
        this.syncHud();
        this.ui.showToast(
          `Now surveying ${this.reserveB.name}! Collect ${this.getSampleTarget()} unbiased quadrats.`,
          "info",
          2800
        );
      } else {
        this.phase = "dotplot_compare";
        this.audio.playDotPop();
        const cfg = ROUND_CONFIGS[this.roundIdx];
        this.currentQuestion = buildConservationQuestion(cfg, this.reserveA, this.reserveB);
        this.ui.showDotPlotModal(this.reserveA, this.reserveB, this.currentQuestion);
      }
    }
    handleAnswerConservation(choiceId) {
      if (!this.currentQuestion) return;
      this.conservationCorrect = choiceId === this.currentQuestion.correctChoiceId;
      if (this.conservationCorrect) {
        this.audio.playGrantChime();
      } else {
        this.audio.playBiasAlert();
      }
    }
    handleContinueAfterDotPlot() {
      const scalingScoreA = Math.round(this.reserveA.scalingAccuracyPct * 3);
      const scalingScoreB = Math.round(this.reserveB.scalingAccuracyPct * 3);
      const roundBiasHits = this.reserveA.samples.filter((s) => s.isBiasTrap).length + this.reserveB.samples.filter((s) => s.isBiasTrap).length;
      const biasPenalty = roundBiasHits * 55;
      const conservationBonus = this.conservationCorrect ? 250 : 0;
      const totalRoundScore = Math.max(60, scalingScoreA + scalingScoreB + conservationBonus - biasPenalty);
      const grantsEarned = Math.round((scalingScoreA + scalingScoreB) * 0.28) + (this.conservationCorrect ? 120 : 25) - roundBiasHits * 20;
      const clampedGrants = Math.max(40, grantsEarned);
      this.score += totalRoundScore;
      this.grants += clampedGrants;
      this.lastBreakdown = {
        roundNumber: this.roundIdx + 1,
        scalingScoreA,
        scalingScoreB,
        biasPenalty,
        conservationBonus,
        totalRoundScore,
        grantsEarned: clampedGrants,
        conservationCorrect: this.conservationCorrect
      };
      this.phase = "round_summary";
      this.syncHud();
      this.audio.playGrantChime();
      const isFinal = this.roundIdx >= ROUND_CONFIGS.length - 1;
      this.ui.showRoundSummaryModal(this.lastBreakdown, this.grants, this.upgrades, isFinal);
    }
    handleBuyUpgrade(upgrade) {
      if (!this.lastBreakdown) return;
      if (upgrade === "range") {
        const cost = this.upgrades.droneRangeLevel === 1 ? 140 : 200;
        if (this.upgrades.droneRangeLevel < 3 && this.grants >= cost) {
          this.grants -= cost;
          this.upgrades.droneRangeLevel += 1;
          this.audio.playGrantChime();
        }
      } else if (upgrade === "bias") {
        if (!this.upgrades.biasDetector && this.grants >= 130) {
          this.grants -= 130;
          this.upgrades.biasDetector = true;
          this.audio.playGrantChime();
        }
      } else if (upgrade === "wide") {
        if (!this.upgrades.wideScan && this.grants >= 180) {
          this.grants -= 180;
          this.upgrades.wideScan = true;
          this.audio.playGrantChime();
        }
      }
      this.scene.setUpgrades(this.upgrades);
      this.syncHud();
      const isFinal = this.roundIdx >= ROUND_CONFIGS.length - 1;
      this.ui.showRoundSummaryModal(this.lastBreakdown, this.grants, this.upgrades, isFinal);
    }
    handleNextRound() {
      this.ui.hideModal();
      if (this.roundIdx < ROUND_CONFIGS.length - 1) {
        this.startRound(this.roundIdx + 1);
      } else {
        this.screen = "gameover";
        this.phase = "gameover";
        if (this.score > this.bestScore) {
          this.bestScore = this.score;
          saveState("wetland_quadrat_save", { bestScore: this.bestScore });
        }
        this.audio.playGrantChime();
        this.ui.showGameOverModal(this.score, this.bestScore, this.grants, this.totalBiasAllRounds);
      }
    }
    syncHud(selectedCell, reachable) {
      const reserve = this.getActiveReserve();
      const cell = selectedCell ?? this.scene.getSelectedCell();
      const isReach = reachable ?? (cell ? this.scene.isCellReachable(cell.row) : true);
      let cellDesc = "Interior Marsh";
      if (cell) {
        if (!isReach) cellDesc = "Out of Drone Range (Upgrade Needed)";
        else if (cell.sampled) cellDesc = `Already Sampled (${cell.frogCount} frogs)`;
        else if (cell.isBiasTrap && this.upgrades.biasDetector) cellDesc = "WARNING: Shoreline Bias Trap!";
        else if (cell.isBiasTrap) cellDesc = "Shoreline Boardwalk Edge";
        else cellDesc = cell.terrain === "lilypad" ? "Lily Pad Basin" : cell.terrain === "cattail" ? "Cattail Marsh" : "Open Marsh Water";
      }
      const canDrop = Boolean(
        cell && !cell.sampled && isReach && (this.phase === "sampling_a" || this.phase === "sampling_b")
      );
      this.ui.updateHud(this.getStateSnapshot(), reserve?.name ?? "North Marsh", cellDesc, canDrop);
    }
    getStateSnapshot() {
      const reserve = this.getActiveReserve();
      const cell = this.scene.getSelectedCell();
      const biasCount = reserve ? reserve.samples.filter((s) => s.isBiasTrap).length : 0;
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        lives: 3,
        grants: this.grants,
        roundNumber: this.roundIdx + 1,
        totalRounds: ROUND_CONFIGS.length,
        activeReserve: reserve?.id ?? "A",
        samplesCollected: reserve?.samples.length ?? 0,
        sampleTarget: this.getSampleTarget(),
        biasTrapsHit: biasCount,
        player: {
          col: cell?.col ?? 3,
          row: cell?.row ?? 4,
          coord: cell?.coordLabel ?? "D5"
        },
        upgrades: { ...this.upgrades }
      };
    }
    registerGameHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          for (let i = 0; i < steps; i++) {
            self.scene.stepSim(1 / 60);
          }
        },
        pause() {
          self.phaserGame.scene.pause("WetlandScene");
        },
        resume() {
          self.phaserGame.scene.resume("WetlandScene");
        },
        startNewGame() {
          self.startNewGame();
        },
        randomizeAndDrop() {
          self.scene.pickRandomUnbiasedCell(true);
        }
      };
    }
  };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    new WetlandSurveyController();
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXZYaTRoci9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2RhdGEvcm91bmRzLnRzIiwgIi4uL3NyYy9zY2VuZXMvV2V0bGFuZFNjZW5lLnRzIiwgIi4uL3NyYy91aS9PdmVybGF5VUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IEF1ZGlvQ29udHJvbGxlciB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHtcbiAgYnVpbGRDb25zZXJ2YXRpb25RdWVzdGlvbixcbiAgZ2VuZXJhdGVSZXNlcnZlLFxuICBST1VORF9DT05GSUdTLFxufSBmcm9tICcuL2RhdGEvcm91bmRzJztcbmltcG9ydCB7IFdldGxhbmRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1dldGxhbmRTY2VuZSc7XG5pbXBvcnQgdHlwZSB7XG4gIENvbnNlcnZhdGlvblF1ZXN0aW9uLFxuICBHYW1lUGhhc2UsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBHcmlkQ2VsbCxcbiAgUmVzZXJ2ZURhdGEsXG4gIFJvdW5kU2NvcmVCcmVha2Rvd24sXG4gIFNjcmVlblN0YXRlLFxuICBVcGdyYWRlU3RhdGUsXG59IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgT3ZlcmxheVVJIH0gZnJvbSAnLi91aS9PdmVybGF5VUknO1xuXG5mdW5jdGlvbiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQoZ2FtZTogUGhhc2VyLkdhbWUpOiB2b2lkIHtcbiAgY29uc3Qgbm9kZXMgPSAoZ2FtZS5yZW5kZXJlciBhcyBhbnkpPy5yZW5kZXJOb2RlcztcbiAgY29uc3Qgc3VibWl0dGVyID0gbm9kZXM/LmdldE5vZGU/LignU3VibWl0dGVyVGlsZVNwcml0ZScpO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKHRoaXM6IGFueSwgY3R4OiBhbnksIGdvOiBhbnksIGVsOiBhbnkpIHtcbiAgICBvcmlnUnVuLmNhbGwodGhpcywgY3R4LCBnbywgZWwpO1xuICAgIGNvbnN0IGYgPSB0aGlzLmZyYW1lO1xuICAgIGNvbnN0IGdsVGV4ID0gZj8uc291cmNlPy5nbFRleHR1cmU7XG4gICAgY29uc3QgaHdSZXBlYXQgPVxuICAgICAgIWdvLmlzQ3JvcHBlZCAmJlxuICAgICAgZ2xUZXg/LndyYXBTID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBnbFRleD8ud3JhcFQgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGYudTAgPT09IDAgJiZcbiAgICAgIGYudjAgPT09IDEgJiZcbiAgICAgIGYudTEgPT09IDEgJiZcbiAgICAgIGYudjEgPT09IDA7XG4gICAgc3VibWl0dGVyLl9yZW5kZXJPcHRpb25zLndyYXBGcmFtZSA9ICFod1JlcGVhdDtcbiAgICBpZiAoaHdSZXBlYXQpIHtcbiAgICAgIGNvbnN0IHEgPSB0aGlzLnV2TWF0cml4LnF1YWQ7XG4gICAgICBxWzFdID0gMSAtIHFbMV07XG4gICAgICBxWzNdID0gMSAtIHFbM107XG4gICAgICBxWzVdID0gMSAtIHFbNV07XG4gICAgICBxWzddID0gMSAtIHFbN107XG4gICAgfVxuICB9O1xufVxuXG5jbGFzcyBXZXRsYW5kU3VydmV5Q29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSBzY2VuZTogV2V0bGFuZFNjZW5lO1xuICBwcml2YXRlIHVpOiBPdmVybGF5VUk7XG4gIHByaXZhdGUgcGhhc2VyR2FtZTogUGhhc2VyLkdhbWU7XG5cbiAgcHJpdmF0ZSBzY3JlZW46IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogR2FtZVBoYXNlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgYmVzdFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBncmFudHMgPSAwO1xuICBwcml2YXRlIHJvdW5kSWR4ID0gMDtcbiAgcHJpdmF0ZSB0b3RhbEJpYXNBbGxSb3VuZHMgPSAwO1xuICBwcml2YXRlIHJ1blNlZWRCYXNlID0gMjAyNjA3O1xuXG4gIHByaXZhdGUgdXBncmFkZXM6IFVwZ3JhZGVTdGF0ZSA9IHtcbiAgICBkcm9uZVJhbmdlTGV2ZWw6IDEsXG4gICAgYmlhc0RldGVjdG9yOiBmYWxzZSxcbiAgICB3aWRlU2NhbjogZmFsc2UsXG4gIH07XG5cbiAgcHJpdmF0ZSByZXNlcnZlQSE6IFJlc2VydmVEYXRhO1xuICBwcml2YXRlIHJlc2VydmVCITogUmVzZXJ2ZURhdGE7XG4gIHByaXZhdGUgY3VycmVudFF1ZXN0aW9uOiBDb25zZXJ2YXRpb25RdWVzdGlvbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGNvbnNlcnZhdGlvbkNvcnJlY3QgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0QnJlYWtkb3duOiBSb3VuZFNjb3JlQnJlYWtkb3duIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IG5ldyBBdWRpb0NvbnRyb2xsZXIoKTtcbiAgICB0aGlzLnNjZW5lID0gbmV3IFdldGxhbmRTY2VuZSgpO1xuXG4gICAgdGhpcy5zY2VuZS5jb25maWd1cmUodGhpcy5hdWRpbywge1xuICAgICAgb25SZWFkeTogKCkgPT4ge1xuICAgICAgICBjb25zdCBwcmV2aWV3Q2ZnID0gUk9VTkRfQ09ORklHU1swXTtcbiAgICAgICAgdGhpcy5yZXNlcnZlQSA9IGdlbmVyYXRlUmVzZXJ2ZSgnQScsIHByZXZpZXdDZmcucmVzZXJ2ZUEsIHRoaXMucnVuU2VlZEJhc2UgKyAxMSk7XG4gICAgICAgIHRoaXMucmVzZXJ2ZUIgPSBnZW5lcmF0ZVJlc2VydmUoJ0InLCBwcmV2aWV3Q2ZnLnJlc2VydmVCLCB0aGlzLnJ1blNlZWRCYXNlICsgMjkpO1xuICAgICAgICB0aGlzLnNjZW5lLmxvYWRSZXNlcnZlKHRoaXMucmVzZXJ2ZUEsIHRoaXMudXBncmFkZXMpO1xuICAgICAgICB0aGlzLnNjZW5lLnNldE1vZGUodHJ1ZSwgZmFsc2UpO1xuICAgICAgICB0aGlzLnVpLnNob3dUaXRsZSgpO1xuICAgICAgfSxcbiAgICAgIG9uQ2VsbFNhbXBsZWQ6IChjZWxsKSA9PiB0aGlzLmhhbmRsZUNlbGxTYW1wbGVkKGNlbGwpLFxuICAgICAgb25TZWxlY3Rpb25DaGFuZ2VkOiAoY2VsbCwgcmVhY2hhYmxlKSA9PiB0aGlzLmhhbmRsZVNlbGVjdGlvbkNoYW5nZWQoY2VsbCwgcmVhY2hhYmxlKSxcbiAgICAgIG9uT3V0T2ZSYW5nZUF0dGVtcHQ6IChjZWxsKSA9PiB7XG4gICAgICAgIHRoaXMudWkuc2hvd1RvYXN0KFxuICAgICAgICAgIGBSb3cgJHtjZWxsLnJvdyArIDF9IGlzIGJleW9uZCBMdiAxIERyb25lIFJhbmdlISBFYXJuIEZpZWxkIEdyYW50cyB0byB1cGdyYWRlIEV4dGVuZGVkIFJhbmdlLmAsXG4gICAgICAgICAgJ3dhcm4nLFxuICAgICAgICAgIDI4MDAsXG4gICAgICAgICk7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgdGhpcy51aSA9IG5ldyBPdmVybGF5VUkodGhpcy5hdWRpbywge1xuICAgICAgb25TdGFydEdhbWU6ICgpID0+IHRoaXMuc3RhcnROZXdHYW1lKCksXG4gICAgICBvblJhbmRvbWl6ZUNvb3JkOiAoKSA9PiB0aGlzLmhhbmRsZVJhbmRvbWl6ZUNvb3JkKCksXG4gICAgICBvbkRyb3BRdWFkcmF0OiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NlbmUuZHJvcFF1YWRyYXRBdFNlbGVjdGlvbigpO1xuICAgICAgfSxcbiAgICAgIG9uU3VibWl0U2NhbGluZzogKHJlc2VydmVJZCwgZXN0aW1hdGUpID0+IHRoaXMuaGFuZGxlU3VibWl0U2NhbGluZyhyZXNlcnZlSWQsIGVzdGltYXRlKSxcbiAgICAgIG9uQ29udGludWVBZnRlclNjYWxpbmc6IChyZXNlcnZlSWQpID0+IHRoaXMuaGFuZGxlQ29udGludWVBZnRlclNjYWxpbmcocmVzZXJ2ZUlkKSxcbiAgICAgIG9uQW5zd2VyQ29uc2VydmF0aW9uOiAoY2hvaWNlSWQpID0+IHRoaXMuaGFuZGxlQW5zd2VyQ29uc2VydmF0aW9uKGNob2ljZUlkKSxcbiAgICAgIG9uQ29udGludWVBZnRlckRvdFBsb3Q6ICgpID0+IHRoaXMuaGFuZGxlQ29udGludWVBZnRlckRvdFBsb3QoKSxcbiAgICAgIG9uQnV5VXBncmFkZTogKHVwZ3JhZGUpID0+IHRoaXMuaGFuZGxlQnV5VXBncmFkZSh1cGdyYWRlKSxcbiAgICAgIG9uTmV4dFJvdW5kOiAoKSA9PiB0aGlzLmhhbmRsZU5leHRSb3VuZCgpLFxuICAgICAgb25SZXN0YXJ0R2FtZTogKCkgPT4gdGhpcy5zdGFydE5ld0dhbWUoKSxcbiAgICB9KTtcblxuICAgIHRoaXMucGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICAgIHBhcmVudDogJ3BoYXNlci1ob3N0JyxcbiAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjIyMjYnLFxuICAgICAgc2NhbGU6IHtcbiAgICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICAgIH0sXG4gICAgICByZW5kZXI6IHtcbiAgICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICB9LFxuICAgICAgY2FsbGJhY2tzOiB7XG4gICAgICAgIHBvc3RCb290OiAoZ2FtZSkgPT4ge1xuICAgICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lKTtcbiAgICAgICAgICBnYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiBlLnByZXZlbnREZWZhdWx0KCkpO1xuICAgICAgICB9LFxuICAgICAgfSxcbiAgICAgIHNjZW5lOiBbdGhpcy5zY2VuZV0sXG4gICAgfSk7XG5cbiAgICB0aGlzLmF1ZGlvLnByZWxvYWQoKTtcbiAgICB0aGlzLmh5ZHJhdGVCZXN0U2NvcmUoKTtcbiAgICB0aGlzLnJlZ2lzdGVyR2FtZUhhbmRsZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlQmVzdFNjb3JlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPHsgYmVzdFNjb3JlOiBudW1iZXIgfT4oJ3dldGxhbmRfcXVhZHJhdF9zYXZlJywgeyBiZXN0U2NvcmU6IDAgfSk7XG4gICAgdGhpcy5iZXN0U2NvcmUgPSBzYXZlZC5iZXN0U2NvcmUgPz8gMDtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0U2FtcGxlVGFyZ2V0KCk6IG51bWJlciB7XG4gICAgY29uc3QgY2ZnID0gUk9VTkRfQ09ORklHU1t0aGlzLnJvdW5kSWR4XSA/PyBST1VORF9DT05GSUdTWzBdO1xuICAgIHJldHVybiBjZmcuYmFzZVNhbXBsZVRhcmdldCArICh0aGlzLnVwZ3JhZGVzLndpZGVTY2FuID8gMSA6IDApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRBY3RpdmVSZXNlcnZlKCk6IFJlc2VydmVEYXRhIHtcbiAgICByZXR1cm4gdGhpcy5waGFzZSA9PT0gJ3NhbXBsaW5nX2InIHx8IHRoaXMucGhhc2UgPT09ICdzY2FsaW5nX2InID8gdGhpcy5yZXNlcnZlQiA6IHRoaXMucmVzZXJ2ZUE7XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuZ3JhbnRzID0gMDtcbiAgICB0aGlzLnJvdW5kSWR4ID0gMDtcbiAgICB0aGlzLnRvdGFsQmlhc0FsbFJvdW5kcyA9IDA7XG4gICAgdGhpcy5ydW5TZWVkQmFzZSA9IDIwMjYwNyArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIDkwMCk7XG4gICAgdGhpcy51cGdyYWRlcyA9IHtcbiAgICAgIGRyb25lUmFuZ2VMZXZlbDogMSxcbiAgICAgIGJpYXNEZXRlY3RvcjogZmFsc2UsXG4gICAgICB3aWRlU2NhbjogZmFsc2UsXG4gICAgfTtcblxuICAgIHRoaXMudWkuaGlkZU1vZGFsKCk7XG4gICAgdGhpcy5zdGFydFJvdW5kKDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFJvdW5kKGlkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yb3VuZElkeCA9IGlkeDtcbiAgICBjb25zdCBjZmcgPSBST1VORF9DT05GSUdTW2lkeF07XG4gICAgdGhpcy5yZXNlcnZlQSA9IGdlbmVyYXRlUmVzZXJ2ZSgnQScsIGNmZy5yZXNlcnZlQSwgdGhpcy5ydW5TZWVkQmFzZSArIGlkeCAqIDEwMSArIDE3KTtcbiAgICB0aGlzLnJlc2VydmVCID0gZ2VuZXJhdGVSZXNlcnZlKCdCJywgY2ZnLnJlc2VydmVCLCB0aGlzLnJ1blNlZWRCYXNlICsgaWR4ICogMTAxICsgNTMpO1xuICAgIHRoaXMuY29uc2VydmF0aW9uQ29ycmVjdCA9IGZhbHNlO1xuICAgIHRoaXMuY3VycmVudFF1ZXN0aW9uID0gbnVsbDtcblxuICAgIHRoaXMucGhhc2UgPSAnc2FtcGxpbmdfYSc7XG4gICAgdGhpcy5zY2VuZS5sb2FkUmVzZXJ2ZSh0aGlzLnJlc2VydmVBLCB0aGlzLnVwZ3JhZGVzKTtcbiAgICB0aGlzLnNjZW5lLnNldE1vZGUoZmFsc2UsIHRydWUpO1xuICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5SHVkKHRydWUpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIHRoaXMudWkuc2hvd1RvYXN0KGAke2NmZy5taXNzaW9uVGl0bGV9IFx1MjAxNCBTYW1wbGUgJHt0aGlzLmdldFNhbXBsZVRhcmdldCgpfSBxdWFkcmF0cyBpbiAke3RoaXMucmVzZXJ2ZUEubmFtZX0hYCwgJ2luZm8nLCAzMDAwKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmFuZG9taXplQ29vcmQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdzYW1wbGluZ19hJyAmJiB0aGlzLnBoYXNlICE9PSAnc2FtcGxpbmdfYicpIHJldHVybjtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5zY2VuZS5waWNrUmFuZG9tVW5iaWFzZWRDZWxsKGZhbHNlKTtcbiAgICBpZiAoY2VsbCkge1xuICAgICAgdGhpcy51aS5zaG93VG9hc3QoYFJhbmRvbSB1bmJpYXNlZCBjb29yZGluYXRlIHJvbGxlZDogJHtjZWxsLmNvb3JkTGFiZWx9IFx1MjAxNCBwcmVzcyBEcm9wIFF1YWRyYXQhYCwgJ2luZm8nLCAyMDAwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNlbGxTYW1wbGVkKGNlbGw6IEdyaWRDZWxsKTogdm9pZCB7XG4gICAgY29uc3QgcmVzZXJ2ZSA9IHRoaXMuZ2V0QWN0aXZlUmVzZXJ2ZSgpO1xuICAgIHJlc2VydmUuc2FtcGxlcy5wdXNoKHtcbiAgICAgIGNvbDogY2VsbC5jb2wsXG4gICAgICByb3c6IGNlbGwucm93LFxuICAgICAgY29vcmRMYWJlbDogY2VsbC5jb29yZExhYmVsLFxuICAgICAgZnJvZ0NvdW50OiBjZWxsLmZyb2dDb3VudCxcbiAgICAgIGlzQmlhc1RyYXA6IGNlbGwuaXNCaWFzVHJhcCxcbiAgICB9KTtcblxuICAgIGlmIChjZWxsLmlzQmlhc1RyYXApIHtcbiAgICAgIHRoaXMudG90YWxCaWFzQWxsUm91bmRzICs9IDE7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgYENvbnZlbmllbmNlLUJpYXMgVHJhcCBhdCAke2NlbGwuY29vcmRMYWJlbH0hIFNob3JlbGluZSBkb2NrcyBjcm93ZCBmcm9ncyAoJHtjZWxsLmZyb2dDb3VudH0pIGFuZCBza2V3IHlvdXIgc2FtcGxlLmAsXG4gICAgICAgICd3YXJuJyxcbiAgICAgICAgMzIwMCxcbiAgICAgICk7XG4gICAgfVxuXG4gICAgdGhpcy5zeW5jSHVkKCk7XG5cbiAgICBpZiAocmVzZXJ2ZS5zYW1wbGVzLmxlbmd0aCA+PSB0aGlzLmdldFNhbXBsZVRhcmdldCgpKSB7XG4gICAgICB0aGlzLnNjZW5lLnNldE1vZGUoZmFsc2UsIGZhbHNlKTtcbiAgICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5SHVkKGZhbHNlKTtcblxuICAgICAgaWYgKHRoaXMucGhhc2UgPT09ICdzYW1wbGluZ19hJykge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ3NjYWxpbmdfYSc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ3NjYWxpbmdfYic7XG4gICAgICB9XG5cbiAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdGhpcy51aS5zaG93U2NhbGluZ01vZGFsKHJlc2VydmUpO1xuICAgICAgfSwgNDIwKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVNlbGVjdGlvbkNoYW5nZWQoY2VsbDogR3JpZENlbGwsIHJlYWNoYWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuc3luY0h1ZChjZWxsLCByZWFjaGFibGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdWJtaXRTY2FsaW5nKHJlc2VydmVJZDogJ0EnIHwgJ0InLCBlc3RpbWF0ZTogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmVzZXJ2ZSA9IHJlc2VydmVJZCA9PT0gJ0EnID8gdGhpcy5yZXNlcnZlQSA6IHRoaXMucmVzZXJ2ZUI7XG4gICAgcmVzZXJ2ZS5lc3RpbWF0ZWRQb3B1bGF0aW9uID0gZXN0aW1hdGU7XG4gICAgY29uc3QgZXJyUGN0ID0gTWF0aC5yb3VuZChcbiAgICAgIChNYXRoLmFicyhlc3RpbWF0ZSAtIHJlc2VydmUudHJ1ZVBvcHVsYXRpb24pIC8gTWF0aC5tYXgoMSwgcmVzZXJ2ZS50cnVlUG9wdWxhdGlvbikpICogMTAwLFxuICAgICk7XG4gICAgcmVzZXJ2ZS5zY2FsaW5nQWNjdXJhY3lQY3QgPSBNYXRoLm1heCgwLCAxMDAgLSBlcnJQY3QpO1xuICAgIGlmIChyZXNlcnZlLnNjYWxpbmdBY2N1cmFjeVBjdCA+PSA4Mikge1xuICAgICAgdGhpcy5hdWRpby5wbGF5R3JhbnRDaGltZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlEb3RQb3AoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUNvbnRpbnVlQWZ0ZXJTY2FsaW5nKHJlc2VydmVJZDogJ0EnIHwgJ0InKTogdm9pZCB7XG4gICAgdGhpcy51aS5oaWRlTW9kYWwoKTtcbiAgICBpZiAocmVzZXJ2ZUlkID09PSAnQScpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnc2FtcGxpbmdfYic7XG4gICAgICB0aGlzLnNjZW5lLmxvYWRSZXNlcnZlKHRoaXMucmVzZXJ2ZUIsIHRoaXMudXBncmFkZXMpO1xuICAgICAgdGhpcy5zY2VuZS5zZXRNb2RlKGZhbHNlLCB0cnVlKTtcbiAgICAgIHRoaXMudWkuc2hvd0dhbWVwbGF5SHVkKHRydWUpO1xuICAgICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgICB0aGlzLnVpLnNob3dUb2FzdChcbiAgICAgICAgYE5vdyBzdXJ2ZXlpbmcgJHt0aGlzLnJlc2VydmVCLm5hbWV9ISBDb2xsZWN0ICR7dGhpcy5nZXRTYW1wbGVUYXJnZXQoKX0gdW5iaWFzZWQgcXVhZHJhdHMuYCxcbiAgICAgICAgJ2luZm8nLFxuICAgICAgICAyODAwLFxuICAgICAgKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5waGFzZSA9ICdkb3RwbG90X2NvbXBhcmUnO1xuICAgICAgdGhpcy5hdWRpby5wbGF5RG90UG9wKCk7XG4gICAgICBjb25zdCBjZmcgPSBST1VORF9DT05GSUdTW3RoaXMucm91bmRJZHhdO1xuICAgICAgdGhpcy5jdXJyZW50UXVlc3Rpb24gPSBidWlsZENvbnNlcnZhdGlvblF1ZXN0aW9uKGNmZywgdGhpcy5yZXNlcnZlQSwgdGhpcy5yZXNlcnZlQik7XG4gICAgICB0aGlzLnVpLnNob3dEb3RQbG90TW9kYWwodGhpcy5yZXNlcnZlQSwgdGhpcy5yZXNlcnZlQiwgdGhpcy5jdXJyZW50UXVlc3Rpb24pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQW5zd2VyQ29uc2VydmF0aW9uKGNob2ljZUlkOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFF1ZXN0aW9uKSByZXR1cm47XG4gICAgdGhpcy5jb25zZXJ2YXRpb25Db3JyZWN0ID0gY2hvaWNlSWQgPT09IHRoaXMuY3VycmVudFF1ZXN0aW9uLmNvcnJlY3RDaG9pY2VJZDtcbiAgICBpZiAodGhpcy5jb25zZXJ2YXRpb25Db3JyZWN0KSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHcmFudENoaW1lKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJpYXNBbGVydCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQ29udGludWVBZnRlckRvdFBsb3QoKTogdm9pZCB7XG4gICAgY29uc3Qgc2NhbGluZ1Njb3JlQSA9IE1hdGgucm91bmQodGhpcy5yZXNlcnZlQS5zY2FsaW5nQWNjdXJhY3lQY3QgKiAzKTtcbiAgICBjb25zdCBzY2FsaW5nU2NvcmVCID0gTWF0aC5yb3VuZCh0aGlzLnJlc2VydmVCLnNjYWxpbmdBY2N1cmFjeVBjdCAqIDMpO1xuICAgIGNvbnN0IHJvdW5kQmlhc0hpdHMgPVxuICAgICAgdGhpcy5yZXNlcnZlQS5zYW1wbGVzLmZpbHRlcigocykgPT4gcy5pc0JpYXNUcmFwKS5sZW5ndGggK1xuICAgICAgdGhpcy5yZXNlcnZlQi5zYW1wbGVzLmZpbHRlcigocykgPT4gcy5pc0JpYXNUcmFwKS5sZW5ndGg7XG4gICAgY29uc3QgYmlhc1BlbmFsdHkgPSByb3VuZEJpYXNIaXRzICogNTU7XG4gICAgY29uc3QgY29uc2VydmF0aW9uQm9udXMgPSB0aGlzLmNvbnNlcnZhdGlvbkNvcnJlY3QgPyAyNTAgOiAwO1xuICAgIGNvbnN0IHRvdGFsUm91bmRTY29yZSA9IE1hdGgubWF4KDYwLCBzY2FsaW5nU2NvcmVBICsgc2NhbGluZ1Njb3JlQiArIGNvbnNlcnZhdGlvbkJvbnVzIC0gYmlhc1BlbmFsdHkpO1xuXG4gICAgY29uc3QgZ3JhbnRzRWFybmVkID1cbiAgICAgIE1hdGgucm91bmQoKHNjYWxpbmdTY29yZUEgKyBzY2FsaW5nU2NvcmVCKSAqIDAuMjgpICtcbiAgICAgICh0aGlzLmNvbnNlcnZhdGlvbkNvcnJlY3QgPyAxMjAgOiAyNSkgLVxuICAgICAgcm91bmRCaWFzSGl0cyAqIDIwO1xuICAgIGNvbnN0IGNsYW1wZWRHcmFudHMgPSBNYXRoLm1heCg0MCwgZ3JhbnRzRWFybmVkKTtcblxuICAgIHRoaXMuc2NvcmUgKz0gdG90YWxSb3VuZFNjb3JlO1xuICAgIHRoaXMuZ3JhbnRzICs9IGNsYW1wZWRHcmFudHM7XG5cbiAgICB0aGlzLmxhc3RCcmVha2Rvd24gPSB7XG4gICAgICByb3VuZE51bWJlcjogdGhpcy5yb3VuZElkeCArIDEsXG4gICAgICBzY2FsaW5nU2NvcmVBLFxuICAgICAgc2NhbGluZ1Njb3JlQixcbiAgICAgIGJpYXNQZW5hbHR5LFxuICAgICAgY29uc2VydmF0aW9uQm9udXMsXG4gICAgICB0b3RhbFJvdW5kU2NvcmUsXG4gICAgICBncmFudHNFYXJuZWQ6IGNsYW1wZWRHcmFudHMsXG4gICAgICBjb25zZXJ2YXRpb25Db3JyZWN0OiB0aGlzLmNvbnNlcnZhdGlvbkNvcnJlY3QsXG4gICAgfTtcblxuICAgIHRoaXMucGhhc2UgPSAncm91bmRfc3VtbWFyeSc7XG4gICAgdGhpcy5zeW5jSHVkKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5R3JhbnRDaGltZSgpO1xuXG4gICAgY29uc3QgaXNGaW5hbCA9IHRoaXMucm91bmRJZHggPj0gUk9VTkRfQ09ORklHUy5sZW5ndGggLSAxO1xuICAgIHRoaXMudWkuc2hvd1JvdW5kU3VtbWFyeU1vZGFsKHRoaXMubGFzdEJyZWFrZG93biwgdGhpcy5ncmFudHMsIHRoaXMudXBncmFkZXMsIGlzRmluYWwpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVCdXlVcGdyYWRlKHVwZ3JhZGU6ICdyYW5nZScgfCAnYmlhcycgfCAnd2lkZScpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMubGFzdEJyZWFrZG93bikgcmV0dXJuO1xuICAgIGlmICh1cGdyYWRlID09PSAncmFuZ2UnKSB7XG4gICAgICBjb25zdCBjb3N0ID0gdGhpcy51cGdyYWRlcy5kcm9uZVJhbmdlTGV2ZWwgPT09IDEgPyAxNDAgOiAyMDA7XG4gICAgICBpZiAodGhpcy51cGdyYWRlcy5kcm9uZVJhbmdlTGV2ZWwgPCAzICYmIHRoaXMuZ3JhbnRzID49IGNvc3QpIHtcbiAgICAgICAgdGhpcy5ncmFudHMgLT0gY29zdDtcbiAgICAgICAgdGhpcy51cGdyYWRlcy5kcm9uZVJhbmdlTGV2ZWwgKz0gMTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5R3JhbnRDaGltZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodXBncmFkZSA9PT0gJ2JpYXMnKSB7XG4gICAgICBpZiAoIXRoaXMudXBncmFkZXMuYmlhc0RldGVjdG9yICYmIHRoaXMuZ3JhbnRzID49IDEzMCkge1xuICAgICAgICB0aGlzLmdyYW50cyAtPSAxMzA7XG4gICAgICAgIHRoaXMudXBncmFkZXMuYmlhc0RldGVjdG9yID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5R3JhbnRDaGltZSgpO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodXBncmFkZSA9PT0gJ3dpZGUnKSB7XG4gICAgICBpZiAoIXRoaXMudXBncmFkZXMud2lkZVNjYW4gJiYgdGhpcy5ncmFudHMgPj0gMTgwKSB7XG4gICAgICAgIHRoaXMuZ3JhbnRzIC09IDE4MDtcbiAgICAgICAgdGhpcy51cGdyYWRlcy53aWRlU2NhbiA9IHRydWU7XG4gICAgICAgIHRoaXMuYXVkaW8ucGxheUdyYW50Q2hpbWUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lLnNldFVwZ3JhZGVzKHRoaXMudXBncmFkZXMpO1xuICAgIHRoaXMuc3luY0h1ZCgpO1xuICAgIGNvbnN0IGlzRmluYWwgPSB0aGlzLnJvdW5kSWR4ID49IFJPVU5EX0NPTkZJR1MubGVuZ3RoIC0gMTtcbiAgICB0aGlzLnVpLnNob3dSb3VuZFN1bW1hcnlNb2RhbCh0aGlzLmxhc3RCcmVha2Rvd24sIHRoaXMuZ3JhbnRzLCB0aGlzLnVwZ3JhZGVzLCBpc0ZpbmFsKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTmV4dFJvdW5kKCk6IHZvaWQge1xuICAgIHRoaXMudWkuaGlkZU1vZGFsKCk7XG4gICAgaWYgKHRoaXMucm91bmRJZHggPCBST1VORF9DT05GSUdTLmxlbmd0aCAtIDEpIHtcbiAgICAgIHRoaXMuc3RhcnRSb3VuZCh0aGlzLnJvdW5kSWR4ICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICAgIHRoaXMucGhhc2UgPSAnZ2FtZW92ZXInO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmJlc3RTY29yZSkge1xuICAgICAgICB0aGlzLmJlc3RTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICAgIHNhdmVTdGF0ZSgnd2V0bGFuZF9xdWFkcmF0X3NhdmUnLCB7IGJlc3RTY29yZTogdGhpcy5iZXN0U2NvcmUgfSk7XG4gICAgICB9XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlHcmFudENoaW1lKCk7XG4gICAgICB0aGlzLnVpLnNob3dHYW1lT3Zlck1vZGFsKHRoaXMuc2NvcmUsIHRoaXMuYmVzdFNjb3JlLCB0aGlzLmdyYW50cywgdGhpcy50b3RhbEJpYXNBbGxSb3VuZHMpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3luY0h1ZChzZWxlY3RlZENlbGw/OiBHcmlkQ2VsbCB8IG51bGwsIHJlYWNoYWJsZT86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCByZXNlcnZlID0gdGhpcy5nZXRBY3RpdmVSZXNlcnZlKCk7XG4gICAgY29uc3QgY2VsbCA9IHNlbGVjdGVkQ2VsbCA/PyB0aGlzLnNjZW5lLmdldFNlbGVjdGVkQ2VsbCgpO1xuICAgIGNvbnN0IGlzUmVhY2ggPSByZWFjaGFibGUgPz8gKGNlbGwgPyB0aGlzLnNjZW5lLmlzQ2VsbFJlYWNoYWJsZShjZWxsLnJvdykgOiB0cnVlKTtcblxuICAgIGxldCBjZWxsRGVzYyA9ICdJbnRlcmlvciBNYXJzaCc7XG4gICAgaWYgKGNlbGwpIHtcbiAgICAgIGlmICghaXNSZWFjaCkgY2VsbERlc2MgPSAnT3V0IG9mIERyb25lIFJhbmdlIChVcGdyYWRlIE5lZWRlZCknO1xuICAgICAgZWxzZSBpZiAoY2VsbC5zYW1wbGVkKSBjZWxsRGVzYyA9IGBBbHJlYWR5IFNhbXBsZWQgKCR7Y2VsbC5mcm9nQ291bnR9IGZyb2dzKWA7XG4gICAgICBlbHNlIGlmIChjZWxsLmlzQmlhc1RyYXAgJiYgdGhpcy51cGdyYWRlcy5iaWFzRGV0ZWN0b3IpIGNlbGxEZXNjID0gJ1dBUk5JTkc6IFNob3JlbGluZSBCaWFzIFRyYXAhJztcbiAgICAgIGVsc2UgaWYgKGNlbGwuaXNCaWFzVHJhcCkgY2VsbERlc2MgPSAnU2hvcmVsaW5lIEJvYXJkd2FsayBFZGdlJztcbiAgICAgIGVsc2UgY2VsbERlc2MgPSBjZWxsLnRlcnJhaW4gPT09ICdsaWx5cGFkJyA/ICdMaWx5IFBhZCBCYXNpbicgOiBjZWxsLnRlcnJhaW4gPT09ICdjYXR0YWlsJyA/ICdDYXR0YWlsIE1hcnNoJyA6ICdPcGVuIE1hcnNoIFdhdGVyJztcbiAgICB9XG5cbiAgICBjb25zdCBjYW5Ecm9wID0gQm9vbGVhbihcbiAgICAgIGNlbGwgJiZcbiAgICAgICAgIWNlbGwuc2FtcGxlZCAmJlxuICAgICAgICBpc1JlYWNoICYmXG4gICAgICAgICh0aGlzLnBoYXNlID09PSAnc2FtcGxpbmdfYScgfHwgdGhpcy5waGFzZSA9PT0gJ3NhbXBsaW5nX2InKSxcbiAgICApO1xuXG4gICAgdGhpcy51aS51cGRhdGVIdWQodGhpcy5nZXRTdGF0ZVNuYXBzaG90KCksIHJlc2VydmU/Lm5hbWUgPz8gJ05vcnRoIE1hcnNoJywgY2VsbERlc2MsIGNhbkRyb3ApO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCByZXNlcnZlID0gdGhpcy5nZXRBY3RpdmVSZXNlcnZlKCk7XG4gICAgY29uc3QgY2VsbCA9IHRoaXMuc2NlbmUuZ2V0U2VsZWN0ZWRDZWxsKCk7XG4gICAgY29uc3QgYmlhc0NvdW50ID0gcmVzZXJ2ZSA/IHJlc2VydmUuc2FtcGxlcy5maWx0ZXIoKHMpID0+IHMuaXNCaWFzVHJhcCkubGVuZ3RoIDogMDtcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiAzLFxuICAgICAgZ3JhbnRzOiB0aGlzLmdyYW50cyxcbiAgICAgIHJvdW5kTnVtYmVyOiB0aGlzLnJvdW5kSWR4ICsgMSxcbiAgICAgIHRvdGFsUm91bmRzOiBST1VORF9DT05GSUdTLmxlbmd0aCxcbiAgICAgIGFjdGl2ZVJlc2VydmU6IHJlc2VydmU/LmlkID8/ICdBJyxcbiAgICAgIHNhbXBsZXNDb2xsZWN0ZWQ6IHJlc2VydmU/LnNhbXBsZXMubGVuZ3RoID8/IDAsXG4gICAgICBzYW1wbGVUYXJnZXQ6IHRoaXMuZ2V0U2FtcGxlVGFyZ2V0KCksXG4gICAgICBiaWFzVHJhcHNIaXQ6IGJpYXNDb3VudCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjb2w6IGNlbGw/LmNvbCA/PyAzLFxuICAgICAgICByb3c6IGNlbGw/LnJvdyA/PyA0LFxuICAgICAgICBjb29yZDogY2VsbD8uY29vcmRMYWJlbCA/PyAnRDUnLFxuICAgICAgfSxcbiAgICAgIHVwZ3JhZGVzOiB7IC4uLnRoaXMudXBncmFkZXMgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSByZWdpc3RlckdhbWVIYW5kbGUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2VsZiA9IHRoaXM7XG4gICAgd2luZG93LmdhbWUgPSB7XG4gICAgICBnZXQgc3RhdGUoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICAgIHNlbGYuc2NlbmUuc3RlcFNpbSgxIC8gNjApO1xuICAgICAgICB9XG4gICAgICB9LFxuICAgICAgcGF1c2UoKTogdm9pZCB7XG4gICAgICAgIHNlbGYucGhhc2VyR2FtZS5zY2VuZS5wYXVzZSgnV2V0bGFuZFNjZW5lJyk7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCk6IHZvaWQge1xuICAgICAgICBzZWxmLnBoYXNlckdhbWUuc2NlbmUucmVzdW1lKCdXZXRsYW5kU2NlbmUnKTtcbiAgICAgIH0sXG4gICAgICBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgICAgIHNlbGYuc3RhcnROZXdHYW1lKCk7XG4gICAgICB9LFxuICAgICAgcmFuZG9taXplQW5kRHJvcCgpOiB2b2lkIHtcbiAgICAgICAgc2VsZi5zY2VuZS5waWNrUmFuZG9tVW5iaWFzZWRDZWxsKHRydWUpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrIGlmIGZvbnRzIEFQSSB1bmF2YWlsYWJsZVxuICB9XG4gIG5ldyBXZXRsYW5kU3VydmV5Q29udHJvbGxlcigpO1xufVxuXG5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby93ZXRsYW5kX2JnbS5tcDMnLFxuICBkcm9uZV9tb3ZlOiAnYXNzZXRzL2F1ZGlvL2Ryb25lX21vdmUud2F2JyxcbiAgcXVhZHJhdF9zY2FuOiAnYXNzZXRzL2F1ZGlvL3F1YWRyYXRfc2Nhbi53YXYnLFxuICBmcm9nX2NvdW50OiAnYXNzZXRzL2F1ZGlvL2Zyb2dfY291bnQud2F2JyxcbiAgYmlhc19hbGVydDogJ2Fzc2V0cy9hdWRpby9iaWFzX2FsZXJ0LndhdicsXG4gIGRvdF9wb3A6ICdhc3NldHMvYXVkaW8vZG90X3BvcC53YXYnLFxuICBncmFudF9jaGltZTogJ2Fzc2V0cy9hdWRpby9ncmFudF9jaGltZS53YXYnLFxuICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby91aV9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIEF1ZGlvQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC42OCxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnd2V0bGFuZF9xdWFkcmF0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCBmYWRlTXM6IDYwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheURyb25lTW92ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZHJvbmVfbW92ZScsIHsgdm9sdW1lOiAwLjU1LCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiA5MCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UXVhZHJhdFNjYW4oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3F1YWRyYXRfc2NhbicsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUZyb2dDb3VudCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZnJvZ19jb3VudCcsIHsgdm9sdW1lOiAwLjc1LCBqaXR0ZXI6IDAuMSB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Qmlhc0FsZXJ0KCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdiaWFzX2FsZXJ0JywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5RG90UG9wKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdkb3RfcG9wJywgeyB2b2x1bWU6IDAuNiwgaml0dGVyOiAwLjEyLCBtaW5HYXBNczogNDAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUdyYW50Q2hpbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2dyYW50X2NoaW1lJywgeyB2b2x1bWU6IDAuOCB9KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4wNSB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gbXV0ZWQ7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLmRpc3Bvc2UoKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHtcbiAgQ29uc2VydmF0aW9uUXVlc3Rpb24sXG4gIEdyaWRDZWxsLFxuICBSZXNlcnZlRGF0YSxcbiAgUm91bmRDb25maWcsXG4gIFNhbXBsZVJlY29yZCxcbiAgU2FtcGxlU3RhdHMsXG4gIFRpbGVUZXJyYWluLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX1NJWkUgPSA4O1xuZXhwb3J0IGNvbnN0IENPTF9MQUJFTFMgPSBbJ0EnLCAnQicsICdDJywgJ0QnLCAnRScsICdGJywgJ0cnLCAnSCddO1xuXG5leHBvcnQgY29uc3QgUk9VTkRfQ09ORklHUzogUm91bmRDb25maWdbXSA9IFtcbiAge1xuICAgIHJvdW5kTnVtYmVyOiAxLFxuICAgIG1pc3Npb25UaXRsZTogJ01pc3Npb24gMTogTm9ydGggTWFyc2ggdnMuIFNvdXRoIE1hcnNoJyxcbiAgICBiYXNlU2FtcGxlVGFyZ2V0OiA1LFxuICAgIHJlc2VydmVBOiB7XG4gICAgICBuYW1lOiAnTm9ydGggTWFyc2gnLFxuICAgICAgc3VidGl0bGU6ICdDb29sIFNlZGdlIEJhc2luIFx1MDBCNyA2NCBRdWFkcmF0cycsXG4gICAgICB0YXJnZXRNZWFuOiA0LjEsXG4gICAgICBzcHJlYWQ6IDEuNSxcbiAgICAgIGJpYXNCb29zdDogNSxcbiAgICAgIHNob3JlbGluZVJvd3M6IFs3XSxcbiAgICB9LFxuICAgIHJlc2VydmVCOiB7XG4gICAgICBuYW1lOiAnU291dGggTWFyc2gnLFxuICAgICAgc3VidGl0bGU6ICdTdW5saXQgTGlseSBCYXNpbiBcdTAwQjcgNjQgUXVhZHJhdHMnLFxuICAgICAgdGFyZ2V0TWVhbjogNy40LFxuICAgICAgc3ByZWFkOiAxLjYsXG4gICAgICBiaWFzQm9vc3Q6IDUsXG4gICAgICBzaG9yZWxpbmVSb3dzOiBbN10sXG4gICAgfSxcbiAgICBxdWVzdGlvblR5cGU6ICdoaWdoZXJfY2VudGVyJyxcbiAgfSxcbiAge1xuICAgIHJvdW5kTnVtYmVyOiAyLFxuICAgIG1pc3Npb25UaXRsZTogJ01pc3Npb24gMjogQ3lwcmVzcyBCYXlvdSB2cy4gTGlseSBGZW4nLFxuICAgIGJhc2VTYW1wbGVUYXJnZXQ6IDUsXG4gICAgcmVzZXJ2ZUE6IHtcbiAgICAgIG5hbWU6ICdDeXByZXNzIEJheW91JyxcbiAgICAgIHN1YnRpdGxlOiAnU2hlbHRlcmVkIENhbmFsIFx1MDBCNyA2NCBRdWFkcmF0cycsXG4gICAgICB0YXJnZXRNZWFuOiA1LjUsXG4gICAgICBzcHJlYWQ6IDAuODUsXG4gICAgICBiaWFzQm9vc3Q6IDUsXG4gICAgICBzaG9yZWxpbmVSb3dzOiBbN10sXG4gICAgfSxcbiAgICByZXNlcnZlQjoge1xuICAgICAgbmFtZTogJ0xpbHkgRmVuJyxcbiAgICAgIHN1YnRpdGxlOiAnUGF0Y2h5IEZsb29kcGxhaW4gXHUwMEI3IDY0IFF1YWRyYXRzJyxcbiAgICAgIHRhcmdldE1lYW46IDUuNixcbiAgICAgIHNwcmVhZDogMy4zLFxuICAgICAgYmlhc0Jvb3N0OiA2LFxuICAgICAgc2hvcmVsaW5lUm93czogWzddLFxuICAgIH0sXG4gICAgcXVlc3Rpb25UeXBlOiAnbG93ZXJfc3ByZWFkJyxcbiAgfSxcbiAge1xuICAgIHJvdW5kTnVtYmVyOiAzLFxuICAgIG1pc3Npb25UaXRsZTogJ01pc3Npb24gMzogRW1lcmFsZCBTbG91Z2ggdnMuIEhlcm9uIERlbHRhJyxcbiAgICBiYXNlU2FtcGxlVGFyZ2V0OiA2LFxuICAgIHJlc2VydmVBOiB7XG4gICAgICBuYW1lOiAnRW1lcmFsZCBTbG91Z2gnLFxuICAgICAgc3VidGl0bGU6ICdTaGFsbG93IFBlYXQgTWFyc2ggXHUwMEI3IDY0IFF1YWRyYXRzJyxcbiAgICAgIHRhcmdldE1lYW46IDMuNixcbiAgICAgIHNwcmVhZDogMS4zLFxuICAgICAgYmlhc0Jvb3N0OiA2LFxuICAgICAgc2hvcmVsaW5lUm93czogWzddLFxuICAgIH0sXG4gICAgcmVzZXJ2ZUI6IHtcbiAgICAgIG5hbWU6ICdIZXJvbiBEZWx0YScsXG4gICAgICBzdWJ0aXRsZTogJ0RlZXAgUml2ZXIgRGVsdGEgXHUwMEI3IDY0IFF1YWRyYXRzJyxcbiAgICAgIHRhcmdldE1lYW46IDYuOSxcbiAgICAgIHNwcmVhZDogMS42LFxuICAgICAgYmlhc0Jvb3N0OiA1LFxuICAgICAgc2hvcmVsaW5lUm93czogWzddLFxuICAgIH0sXG4gICAgcXVlc3Rpb25UeXBlOiAnY29uc2VydmF0aW9uX2dyYW50JyxcbiAgfSxcbl07XG5cbi8vIFNpbXBsZSBkZXRlcm1pbmlzdGljLWZyaWVuZGx5IFBSTkcgc28gZWFjaCByZXNlcnZlIGhhcyBjbGVhbiwgcmVwcm9kdWNpYmxlIGVjb2xvZ3lcbmZ1bmN0aW9uIG11bGJlcnJ5MzIoc2VlZDogbnVtYmVyKTogKCkgPT4gbnVtYmVyIHtcbiAgbGV0IGEgPSBzZWVkID4+PiAwO1xuICByZXR1cm4gKCkgPT4ge1xuICAgIGEgfD0gMDtcbiAgICBhID0gKGEgKyAweDZkMmI3OWY1KSB8IDA7XG4gICAgbGV0IHQgPSBNYXRoLmltdWwoYSBeIChhID4+PiAxNSksIDEgfCBhKTtcbiAgICB0ID0gKHQgKyBNYXRoLmltdWwodCBeICh0ID4+PiA3KSwgNjEgfCB0KSkgXiB0O1xuICAgIHJldHVybiAoKHQgXiAodCA+Pj4gMTQpKSA+Pj4gMCkgLyA0Mjk0OTY3Mjk2O1xuICB9O1xufVxuXG5mdW5jdGlvbiBjbGFtcEludCh2YWw6IG51bWJlciwgbWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCBNYXRoLnJvdW5kKHZhbCkpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlUmVzZXJ2ZShcbiAgaWQ6ICdBJyB8ICdCJyxcbiAgY2ZnOiBSb3VuZENvbmZpZ1sncmVzZXJ2ZUEnXSxcbiAgc2VlZDogbnVtYmVyLFxuKTogUmVzZXJ2ZURhdGEge1xuICBjb25zdCByYW5kID0gbXVsYmVycnkzMihzZWVkKTtcbiAgY29uc3QgY2VsbHM6IEdyaWRDZWxsW11bXSA9IFtdO1xuICBsZXQgaW50ZXJpb3JTdW0gPSAwO1xuICBsZXQgaW50ZXJpb3JDb3VudCA9IDA7XG5cbiAgLy8gRGVjaWRlIGEgY291cGxlIG9mIHNpZGUtZWRnZSBib2FyZHdhbGsgcGllcnMgb24gY29sIDAgb3IgY29sIDcgaW4gcm93IDUtNiBmb3IgdmFyaWV0eVxuICBjb25zdCBzaWRlVHJhcExlZnRSb3cgPSA1ICsgTWF0aC5mbG9vcihyYW5kKCkgKiAyKTtcbiAgY29uc3Qgc2lkZVRyYXBSaWdodFJvdyA9IDUgKyBNYXRoLmZsb29yKHJhbmQoKSAqIDIpO1xuXG4gIGZvciAobGV0IHJvdyA9IDA7IHJvdyA8IEdSSURfU0laRTsgcm93KyspIHtcbiAgICBjb25zdCByb3dBcnI6IEdyaWRDZWxsW10gPSBbXTtcbiAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCBHUklEX1NJWkU7IGNvbCsrKSB7XG4gICAgICBjb25zdCBpc0JvdHRvbVNob3JlID0gY2ZnLnNob3JlbGluZVJvd3MuaW5jbHVkZXMocm93KTtcbiAgICAgIGNvbnN0IGlzU2lkZVBpZXIgPVxuICAgICAgICAoY29sID09PSAwICYmIHJvdyA9PT0gc2lkZVRyYXBMZWZ0Um93KSB8fFxuICAgICAgICAoY29sID09PSBHUklEX1NJWkUgLSAxICYmIHJvdyA9PT0gc2lkZVRyYXBSaWdodFJvdyk7XG4gICAgICBjb25zdCBpc0JpYXNUcmFwID0gaXNCb3R0b21TaG9yZSB8fCBpc1NpZGVQaWVyO1xuICAgICAgY29uc3QgaXNEZWVwSW50ZXJpb3IgPSByb3cgPD0gMTtcblxuICAgICAgbGV0IHRlcnJhaW46IFRpbGVUZXJyYWluO1xuICAgICAgaWYgKGlzQmlhc1RyYXApIHtcbiAgICAgICAgdGVycmFpbiA9ICdzaG9yZWxpbmVfYmlhcyc7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCByID0gcmFuZCgpO1xuICAgICAgICBpZiAociA8IDAuMzYpIHRlcnJhaW4gPSAnbGlseXBhZCc7XG4gICAgICAgIGVsc2UgaWYgKHIgPCAwLjY2KSB0ZXJyYWluID0gJ2NhdHRhaWwnO1xuICAgICAgICBlbHNlIHRlcnJhaW4gPSAnd2F0ZXInO1xuICAgICAgfVxuXG4gICAgICAvLyBHZW5lcmF0ZSBmcm9nIGNvdW50OiBpbnRlcmlvciB1c2VzIHRhcmdldE1lYW4gXHUwMEIxIHNwcmVhZDsgYmlhcyB0cmFwcyBpbmZsYXRlIGNvdW50IVxuICAgICAgY29uc3QgdTEgPSByYW5kKCk7XG4gICAgICBjb25zdCB1MiA9IHJhbmQoKTtcbiAgICAgIGNvbnN0IGNlbnRlcmVkID0gKHUxICsgdTIgLSAxKTsgLy8gdHJpYW5ndWxhciBkaXN0cmlidXRpb24gaW4gWy0xLCAxXVxuICAgICAgbGV0IGZyb2dDb3VudDogbnVtYmVyO1xuICAgICAgaWYgKGlzQmlhc1RyYXApIHtcbiAgICAgICAgZnJvZ0NvdW50ID0gY2xhbXBJbnQoY2ZnLnRhcmdldE1lYW4gKyBjZmcuYmlhc0Jvb3N0ICsgY2VudGVyZWQgKiAxLjgsIDcsIDE1KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIEZvciBoaWdoLXNwcmVhZCByZXNlcnZlcyAoTGlseSBGZW4pLCBiaW1vZGFsIC8gd2lkZXIgc3ByZWFkIG1ha2VzIElRUiBjbGVhcmx5IGxhcmdlclxuICAgICAgICBjb25zdCB3aWRlRmFjdG9yID0gY2ZnLnNwcmVhZCA+IDIuNSA/IChyYW5kKCkgPCAwLjUgPyAtMSA6IDEpICogKDAuNDUgKyByYW5kKCkgKiAwLjY1KSA6IGNlbnRlcmVkO1xuICAgICAgICBmcm9nQ291bnQgPSBjbGFtcEludChjZmcudGFyZ2V0TWVhbiArIHdpZGVGYWN0b3IgKiBjZmcuc3ByZWFkICogMS40NSwgMSwgMTEpO1xuICAgICAgICBpbnRlcmlvclN1bSArPSBmcm9nQ291bnQ7XG4gICAgICAgIGludGVyaW9yQ291bnQgKz0gMTtcbiAgICAgIH1cblxuICAgICAgcm93QXJyLnB1c2goe1xuICAgICAgICBjb2wsXG4gICAgICAgIHJvdyxcbiAgICAgICAgY29vcmRMYWJlbDogYCR7Q09MX0xBQkVMU1tjb2xdfSR7cm93ICsgMX1gLFxuICAgICAgICB0ZXJyYWluLFxuICAgICAgICBmcm9nQ291bnQsXG4gICAgICAgIGlzQmlhc1RyYXAsXG4gICAgICAgIHNhbXBsZWQ6IGZhbHNlLFxuICAgICAgICBpc0RlZXBJbnRlcmlvcixcbiAgICAgIH0pO1xuICAgIH1cbiAgICBjZWxscy5wdXNoKHJvd0Fycik7XG4gIH1cblxuICAvLyBUcnVlIHJlc2VydmUgcG9wdWxhdGlvbiBpcyBiYXNlZCBvbiB0aGUgdW5iaWFzZWQgaW50ZXJpb3IgZWNvbG9neSBzY2FsZWQgdG8gYWxsIDY0IHF1YWRyYXRzXG4gIGNvbnN0IHRydWVNZWFuID0gaW50ZXJpb3JDb3VudCA+IDAgPyBpbnRlcmlvclN1bSAvIGludGVyaW9yQ291bnQgOiBjZmcudGFyZ2V0TWVhbjtcbiAgY29uc3QgdHJ1ZVBvcHVsYXRpb24gPSBNYXRoLnJvdW5kKHRydWVNZWFuICogR1JJRF9TSVpFICogR1JJRF9TSVpFKTtcblxuICByZXR1cm4ge1xuICAgIGlkLFxuICAgIG5hbWU6IGNmZy5uYW1lLFxuICAgIHN1YnRpdGxlOiBjZmcuc3VidGl0bGUsXG4gICAgYWNjZW50Q29sb3I6IGlkID09PSAnQScgPyAnIzM0ZDM5OScgOiAnIzM4YmRmOCcsXG4gICAgZ3JpZFNpemU6IEdSSURfU0laRSxcbiAgICB0b3RhbFF1YWRyYXRzOiBHUklEX1NJWkUgKiBHUklEX1NJWkUsXG4gICAgY2VsbHMsXG4gICAgdHJ1ZVBvcHVsYXRpb24sXG4gICAgdHJ1ZU1lYW46IE51bWJlcih0cnVlTWVhbi50b0ZpeGVkKDIpKSxcbiAgICBzYW1wbGVzOiBbXSxcbiAgICBlc3RpbWF0ZWRQb3B1bGF0aW9uOiBudWxsLFxuICAgIHNjYWxpbmdBY2N1cmFjeVBjdDogMCxcbiAgfTtcbn1cblxuZnVuY3Rpb24gbWVkaWFuT2ZTb3J0ZWQoc29ydGVkOiBudW1iZXJbXSk6IG51bWJlciB7XG4gIGNvbnN0IG4gPSBzb3J0ZWQubGVuZ3RoO1xuICBpZiAobiA9PT0gMCkgcmV0dXJuIDA7XG4gIGNvbnN0IG1pZCA9IE1hdGguZmxvb3IobiAvIDIpO1xuICByZXR1cm4gbiAlIDIgPT09IDEgPyBzb3J0ZWRbbWlkXSA6IChzb3J0ZWRbbWlkIC0gMV0gKyBzb3J0ZWRbbWlkXSkgLyAyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVNhbXBsZVN0YXRzKHNhbXBsZXM6IFNhbXBsZVJlY29yZFtdKTogU2FtcGxlU3RhdHMge1xuICBpZiAoc2FtcGxlcy5sZW5ndGggPT09IDApIHtcbiAgICByZXR1cm4ge1xuICAgICAgY291bnQ6IDAsXG4gICAgICBzdW06IDAsXG4gICAgICBtZWFuOiAwLFxuICAgICAgbWVkaWFuOiAwLFxuICAgICAgbWluOiAwLFxuICAgICAgbWF4OiAwLFxuICAgICAgcmFuZ2U6IDAsXG4gICAgICBxMTogMCxcbiAgICAgIHEzOiAwLFxuICAgICAgaXFyOiAwLFxuICAgICAgYmlhc0NvdW50OiAwLFxuICAgIH07XG4gIH1cbiAgY29uc3QgdmFscyA9IHNhbXBsZXMubWFwKChzKSA9PiBzLmZyb2dDb3VudCkuc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICBjb25zdCBzdW0gPSB2YWxzLnJlZHVjZSgoYWNjLCB2KSA9PiBhY2MgKyB2LCAwKTtcbiAgY29uc3QgbWVhbiA9IHN1bSAvIHZhbHMubGVuZ3RoO1xuICBjb25zdCBtZWRpYW4gPSBtZWRpYW5PZlNvcnRlZCh2YWxzKTtcbiAgY29uc3QgbWlkID0gTWF0aC5mbG9vcih2YWxzLmxlbmd0aCAvIDIpO1xuICBjb25zdCBsb3dlciA9IHZhbHMuc2xpY2UoMCwgbWlkKTtcbiAgY29uc3QgdXBwZXIgPSB2YWxzLmxlbmd0aCAlIDIgPT09IDEgPyB2YWxzLnNsaWNlKG1pZCArIDEpIDogdmFscy5zbGljZShtaWQpO1xuICBjb25zdCBxMSA9IGxvd2VyLmxlbmd0aCA+IDAgPyBtZWRpYW5PZlNvcnRlZChsb3dlcikgOiB2YWxzWzBdO1xuICBjb25zdCBxMyA9IHVwcGVyLmxlbmd0aCA+IDAgPyBtZWRpYW5PZlNvcnRlZCh1cHBlcikgOiB2YWxzW3ZhbHMubGVuZ3RoIC0gMV07XG4gIGNvbnN0IG1pbiA9IHZhbHNbMF07XG4gIGNvbnN0IG1heCA9IHZhbHNbdmFscy5sZW5ndGggLSAxXTtcbiAgY29uc3QgYmlhc0NvdW50ID0gc2FtcGxlcy5maWx0ZXIoKHMpID0+IHMuaXNCaWFzVHJhcCkubGVuZ3RoO1xuXG4gIHJldHVybiB7XG4gICAgY291bnQ6IHZhbHMubGVuZ3RoLFxuICAgIHN1bSxcbiAgICBtZWFuOiBOdW1iZXIobWVhbi50b0ZpeGVkKDIpKSxcbiAgICBtZWRpYW46IE51bWJlcihtZWRpYW4udG9GaXhlZCgxKSksXG4gICAgbWluLFxuICAgIG1heCxcbiAgICByYW5nZTogbWF4IC0gbWluLFxuICAgIHExOiBOdW1iZXIocTEudG9GaXhlZCgxKSksXG4gICAgcTM6IE51bWJlcihxMy50b0ZpeGVkKDEpKSxcbiAgICBpcXI6IE51bWJlcigocTMgLSBxMSkudG9GaXhlZCgxKSksXG4gICAgYmlhc0NvdW50LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRDb25zZXJ2YXRpb25RdWVzdGlvbihcbiAgcm91bmQ6IFJvdW5kQ29uZmlnLFxuICByZXNlcnZlQTogUmVzZXJ2ZURhdGEsXG4gIHJlc2VydmVCOiBSZXNlcnZlRGF0YSxcbik6IENvbnNlcnZhdGlvblF1ZXN0aW9uIHtcbiAgY29uc3Qgc3RhdHNBID0gY29tcHV0ZVNhbXBsZVN0YXRzKHJlc2VydmVBLnNhbXBsZXMpO1xuICBjb25zdCBzdGF0c0IgPSBjb21wdXRlU2FtcGxlU3RhdHMocmVzZXJ2ZUIuc2FtcGxlcyk7XG5cbiAgaWYgKHJvdW5kLnF1ZXN0aW9uVHlwZSA9PT0gJ2xvd2VyX3NwcmVhZCcpIHtcbiAgICBjb25zdCBzcHJlYWREaWZmID0gTWF0aC5hYnMoc3RhdHNBLnJhbmdlIC0gc3RhdHNCLnJhbmdlKTtcbiAgICBsZXQgY29ycmVjdElkID0gJ3NpbWlsYXInO1xuICAgIGxldCByZWFzb24gPSAnJztcbiAgICBpZiAoc3ByZWFkRGlmZiA8PSAxICYmIE1hdGguYWJzKHN0YXRzQS5pcXIgLSBzdGF0c0IuaXFyKSA8PSAwLjUpIHtcbiAgICAgIGNvcnJlY3RJZCA9ICdzaW1pbGFyJztcbiAgICAgIHJlYXNvbiA9IGBCb3RoIHJlc2VydmVzIHNob3cgbmVhcmx5IGlkZW50aWNhbCBzcHJlYWQgKCR7cmVzZXJ2ZUEubmFtZX0gcmFuZ2UgJHtzdGF0c0EucmFuZ2V9LCAke3Jlc2VydmVCLm5hbWV9IHJhbmdlICR7c3RhdHNCLnJhbmdlfSkuYDtcbiAgICB9IGVsc2UgaWYgKHN0YXRzQS5yYW5nZSA8IHN0YXRzQi5yYW5nZSB8fCAoc3RhdHNBLnJhbmdlID09PSBzdGF0c0IucmFuZ2UgJiYgc3RhdHNBLmlxciA8PSBzdGF0c0IuaXFyKSkge1xuICAgICAgY29ycmVjdElkID0gJ0EnO1xuICAgICAgcmVhc29uID0gYCR7cmVzZXJ2ZUEubmFtZX0gaGFzIGEgdGlnaHRlciBjbHVzdGVyIG9uIHRoZSBkb3QgcGxvdCAoUmFuZ2UgJHtzdGF0c0EucmFuZ2V9LCBJUVIgJHtzdGF0c0EuaXFyfSkgY29tcGFyZWQgdG8gJHtyZXNlcnZlQi5uYW1lfSAoUmFuZ2UgJHtzdGF0c0IucmFuZ2V9LCBJUVIgJHtzdGF0c0IuaXFyfSkuYDtcbiAgICB9IGVsc2Uge1xuICAgICAgY29ycmVjdElkID0gJ0InO1xuICAgICAgcmVhc29uID0gYCR7cmVzZXJ2ZUIubmFtZX0gaGFzIGEgdGlnaHRlciBjbHVzdGVyIG9uIHRoZSBkb3QgcGxvdCAoUmFuZ2UgJHtzdGF0c0IucmFuZ2V9LCBJUVIgJHtzdGF0c0IuaXFyfSkgY29tcGFyZWQgdG8gJHtyZXNlcnZlQS5uYW1lfSAoUmFuZ2UgJHtzdGF0c0EucmFuZ2V9LCBJUVIgJHtzdGF0c0EuaXFyfSkuYDtcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgZm9jdXNMYWJlbDogJ0NvbXBhcmluZyBTcHJlYWQgKFJhbmdlICYgSVFSKScsXG4gICAgICBwcm9tcHQ6IGBMb29rIGF0IHRoZSBzcHJlYWQgb2YgYm90aCBkb3QgcGxvdHMuIFdoaWNoIHJlc2VydmUgaGFzIE1PUkUgQ09OU0lTVEVOVCAobGVzcyBzcHJlYWQtb3V0KSBmcm9nIGNvdW50cyBhY3Jvc3MgcXVhZHJhdHM/YCxcbiAgICAgIGNob2ljZXM6IFtcbiAgICAgICAgeyBpZDogJ0EnLCBsYWJlbDogYCR7cmVzZXJ2ZUEubmFtZX0gKHRpZ2h0ZXIgY2x1c3RlcilgIH0sXG4gICAgICAgIHsgaWQ6ICdCJywgbGFiZWw6IGAke3Jlc2VydmVCLm5hbWV9ICh0aWdodGVyIGNsdXN0ZXIpYCB9LFxuICAgICAgICB7IGlkOiAnc2ltaWxhcicsIGxhYmVsOiAnQm90aCBoYXZlIG5lYXJseSBpZGVudGljYWwgc3ByZWFkJyB9LFxuICAgICAgXSxcbiAgICAgIGNvcnJlY3RDaG9pY2VJZDogY29ycmVjdElkLFxuICAgICAgZXhwbGFuYXRpb246IHJlYXNvbixcbiAgICB9O1xuICB9XG5cbiAgaWYgKHJvdW5kLnF1ZXN0aW9uVHlwZSA9PT0gJ2NvbnNlcnZhdGlvbl9ncmFudCcpIHtcbiAgICBjb25zdCBkaWZmID0gc3RhdHNCLm1lYW4gLSBzdGF0c0EubWVhbjtcbiAgICBsZXQgY29ycmVjdElkID0gJ3NwbGl0JztcbiAgICBsZXQgcmVhc29uID0gJyc7XG4gICAgaWYgKE1hdGguYWJzKGRpZmYpIDwgMC43KSB7XG4gICAgICBjb3JyZWN0SWQgPSAnc3BsaXQnO1xuICAgICAgcmVhc29uID0gYEJvdGggcmVzZXJ2ZXMgaGF2ZSB2ZXJ5IGNsb3NlIHNhbXBsZSBjZW50ZXJzICgke3Jlc2VydmVBLm5hbWV9IG1lYW4gJHtzdGF0c0EubWVhbn0gdnMuICR7cmVzZXJ2ZUIubmFtZX0gbWVhbiAke3N0YXRzQi5tZWFufSksIHNvIHNwbGl0dGluZyB0aGUgZ3JhbnQgaXMgZXZpZGVuY2UtYmFja2VkLmA7XG4gICAgfSBlbHNlIGlmIChkaWZmID4gMCkge1xuICAgICAgY29ycmVjdElkID0gJ0InO1xuICAgICAgcmVhc29uID0gYCR7cmVzZXJ2ZUIubmFtZX0gaGFzIGEgaGlnaGVyIGNlbnRlciAoTWVhbiAke3N0YXRzQi5tZWFufSwgTWVkaWFuICR7c3RhdHNCLm1lZGlhbn0pIHRoYW4gJHtyZXNlcnZlQS5uYW1lfSAoTWVhbiAke3N0YXRzQS5tZWFufSwgTWVkaWFuICR7c3RhdHNBLm1lZGlhbn0pLCBzdXBwb3J0aW5nIGEgbGFyZ2VyIGZyb2cgcG9wdWxhdGlvbi5gO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb3JyZWN0SWQgPSAnQSc7XG4gICAgICByZWFzb24gPSBgJHtyZXNlcnZlQS5uYW1lfSBoYXMgYSBoaWdoZXIgY2VudGVyIChNZWFuICR7c3RhdHNBLm1lYW59LCBNZWRpYW4gJHtzdGF0c0EubWVkaWFufSkgdGhhbiAke3Jlc2VydmVCLm5hbWV9IChNZWFuICR7c3RhdHNCLm1lYW59LCBNZWRpYW4gJHtzdGF0c0IubWVkaWFufSksIHN1cHBvcnRpbmcgYSBsYXJnZXIgZnJvZyBwb3B1bGF0aW9uLmA7XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGZvY3VzTGFiZWw6ICdFdmlkZW5jZS1CYWNrZWQgQ29uc2VydmF0aW9uIENhbGwnLFxuICAgICAgcHJvbXB0OiBgQmFzZWQgb24gdGhlIGNlbnRlciBhbmQgb3ZlcmxhcCBvZiB0aGUgdHdvIGRvdCBwbG90cywgd2hpY2ggcmVzZXJ2ZSBzdXBwb3J0cyBhIGxhcmdlciBmcm9nIHBvcHVsYXRpb24gYW5kIHNob3VsZCByZWNlaXZlIHRoZSBwcmltYXJ5IGhhYml0YXQgcHJvdGVjdGlvbiBncmFudD9gLFxuICAgICAgY2hvaWNlczogW1xuICAgICAgICB7IGlkOiAnQScsIGxhYmVsOiBgQXdhcmQgcHJpbWFyeSBncmFudCB0byAke3Jlc2VydmVBLm5hbWV9YCB9LFxuICAgICAgICB7IGlkOiAnQicsIGxhYmVsOiBgQXdhcmQgcHJpbWFyeSBncmFudCB0byAke3Jlc2VydmVCLm5hbWV9YCB9LFxuICAgICAgICB7IGlkOiAnc3BsaXQnLCBsYWJlbDogJ1NwbGl0IGdyYW50IGVxdWFsbHkgKGNlbnRlcnMgb3ZlcmxhcCBjbG9zZWx5KScgfSxcbiAgICAgIF0sXG4gICAgICBjb3JyZWN0Q2hvaWNlSWQ6IGNvcnJlY3RJZCxcbiAgICAgIGV4cGxhbmF0aW9uOiByZWFzb24sXG4gICAgfTtcbiAgfVxuXG4gIC8vIERlZmF1bHQ6IGhpZ2hlcl9jZW50ZXJcbiAgY29uc3QgY2VudGVyRGlmZiA9IHN0YXRzQi5tZWFuIC0gc3RhdHNBLm1lYW47XG4gIGxldCBjb3JyZWN0SWQgPSAnc2ltaWxhcic7XG4gIGxldCByZWFzb24gPSAnJztcbiAgaWYgKE1hdGguYWJzKGNlbnRlckRpZmYpIDwgMC42KSB7XG4gICAgY29ycmVjdElkID0gJ3NpbWlsYXInO1xuICAgIHJlYXNvbiA9IGBUaGVpciBkb3QtcGxvdCBjZW50ZXJzIGFyZSB2ZXJ5IGNsb3NlICgke3Jlc2VydmVBLm5hbWV9IG1lYW4gJHtzdGF0c0EubWVhbn0gdnMuICR7cmVzZXJ2ZUIubmFtZX0gbWVhbiAke3N0YXRzQi5tZWFufSkuYDtcbiAgfSBlbHNlIGlmIChjZW50ZXJEaWZmID4gMCkge1xuICAgIGNvcnJlY3RJZCA9ICdCJztcbiAgICByZWFzb24gPSBgJHtyZXNlcnZlQi5uYW1lfSBzaXRzIGZhcnRoZXIgcmlnaHQgb24gdGhlIG51bWJlciBsaW5lIChNZWFuICR7c3RhdHNCLm1lYW59LCBNZWRpYW4gJHtzdGF0c0IubWVkaWFufSkgdGhhbiAke3Jlc2VydmVBLm5hbWV9IChNZWFuICR7c3RhdHNBLm1lYW59LCBNZWRpYW4gJHtzdGF0c0EubWVkaWFufSkuYDtcbiAgfSBlbHNlIHtcbiAgICBjb3JyZWN0SWQgPSAnQSc7XG4gICAgcmVhc29uID0gYCR7cmVzZXJ2ZUEubmFtZX0gc2l0cyBmYXJ0aGVyIHJpZ2h0IG9uIHRoZSBudW1iZXIgbGluZSAoTWVhbiAke3N0YXRzQS5tZWFufSwgTWVkaWFuICR7c3RhdHNBLm1lZGlhbn0pIHRoYW4gJHtyZXNlcnZlQi5uYW1lfSAoTWVhbiAke3N0YXRzQi5tZWFufSwgTWVkaWFuICR7c3RhdHNCLm1lZGlhbn0pLmA7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGZvY3VzTGFiZWw6ICdDb21wYXJpbmcgQ2VudGVyIChNZWFuICYgTWVkaWFuKScsXG4gICAgcHJvbXB0OiBgQ29tcGFyZSB0aGUgY2VudGVycyBvZiB0aGUgdHdvIGRvdCBwbG90cy4gV2hpY2ggcmVzZXJ2ZSBoYXMgYSBISUdIRVIgdHlwaWNhbCBmcm9nIGRlbnNpdHkgcGVyIHF1YWRyYXQ/YCxcbiAgICBjaG9pY2VzOiBbXG4gICAgICB7IGlkOiAnQScsIGxhYmVsOiBgJHtyZXNlcnZlQS5uYW1lfSAoaGlnaGVyIGNlbnRlcilgIH0sXG4gICAgICB7IGlkOiAnQicsIGxhYmVsOiBgJHtyZXNlcnZlQi5uYW1lfSAoaGlnaGVyIGNlbnRlcilgIH0sXG4gICAgICB7IGlkOiAnc2ltaWxhcicsIGxhYmVsOiAnQm90aCBoYXZlIG5lYXJseSB0aGUgc2FtZSB0eXBpY2FsIGRlbnNpdHknIH0sXG4gICAgXSxcbiAgICBjb3JyZWN0Q2hvaWNlSWQ6IGNvcnJlY3RJZCxcbiAgICBleHBsYW5hdGlvbjogcmVhc29uLFxuICB9O1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgQ09MX0xBQkVMUywgR1JJRF9TSVpFIH0gZnJvbSAnLi4vZGF0YS9yb3VuZHMnO1xuaW1wb3J0IHR5cGUgeyBHcmlkQ2VsbCwgUmVzZXJ2ZURhdGEsIFVwZ3JhZGVTdGF0ZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTY2VuZUNhbGxiYWNrcyB7XG4gIG9uUmVhZHk/OiAoKSA9PiB2b2lkO1xuICBvbkNlbGxTYW1wbGVkOiAoY2VsbDogR3JpZENlbGwpID0+IHZvaWQ7XG4gIG9uU2VsZWN0aW9uQ2hhbmdlZDogKGNlbGw6IEdyaWRDZWxsLCByZWFjaGFibGU6IGJvb2xlYW4pID0+IHZvaWQ7XG4gIG9uT3V0T2ZSYW5nZUF0dGVtcHQ6IChjZWxsOiBHcmlkQ2VsbCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIENlbGxWaXN1YWwge1xuICBiZ1JlY3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG4gIHByb3BTcHJpdGU/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHF1YWRyYXRGcmFtZTogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBiaWFzR2xvdzogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgZnJvZ0ljb24/OiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGNvdW50QmFkZ2U/OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgbG9ja1RpbnQ6IFBoYXNlci5HYW1lT2JqZWN0cy5SZWN0YW5nbGU7XG59XG5cbmV4cG9ydCBjbGFzcyBXZXRsYW5kU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIGNiITogU2NlbmVDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB3YXRlckJnITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgbWFwQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBncmlkRnJhbWVHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcmFuZ2VSaW5nR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGN1cnNvckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzY2FuQmVhbUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkcm9uZVNoYWRvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5FbGxpcHNlO1xuICBwcml2YXRlIGRyb25lU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZsb2F0aW5nR3JvdXAhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGZpcmVmbGllczogeyBkb3Q6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7IHNwZWVkWDogbnVtYmVyOyBzcGVlZFk6IG51bWJlcjsgcGhhc2U6IG51bWJlciB9W10gPSBbXTtcblxuICBwcml2YXRlIGNlbGxWaXN1YWxzOiBDZWxsVmlzdWFsW11bXSA9IFtdO1xuICBwcml2YXRlIGF4aXNMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICBwcml2YXRlIHJlc2VydmU6IFJlc2VydmVEYXRhIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdXBncmFkZXM6IFVwZ3JhZGVTdGF0ZSA9IHsgZHJvbmVSYW5nZUxldmVsOiAxLCBiaWFzRGV0ZWN0b3I6IGZhbHNlLCB3aWRlU2NhbjogZmFsc2UgfTtcbiAgcHJpdmF0ZSBpc1RpdGxlTW9kZSA9IHRydWU7XG4gIHByaXZhdGUgaXNTYW1wbGluZ0FjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGlzU2Nhbm5pbmcgPSBmYWxzZTtcblxuICBwcml2YXRlIHNlbGVjdGVkQ29sID0gMztcbiAgcHJpdmF0ZSBzZWxlY3RlZFJvdyA9IDQ7XG4gIHByaXZhdGUgdGlsZVNpemUgPSA1NjtcbiAgcHJpdmF0ZSBncmlkT3JpZ2luWCA9IDA7XG4gIHByaXZhdGUgZ3JpZE9yaWdpblkgPSAwO1xuICBwcml2YXRlIGRyb25lWCA9IDA7XG4gIHByaXZhdGUgZHJvbmVZID0gMDtcbiAgcHJpdmF0ZSBkcm9uZVRhcmdldFggPSAwO1xuICBwcml2YXRlIGRyb25lVGFyZ2V0WSA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG4gIHByaXZhdGUgcGF0cm9sVGltZXIgPSAwO1xuXG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dldGxhbmRTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgY29uZmlndXJlKGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXIsIGNhbGxiYWNrczogU2NlbmVDYWxsYmFja3MpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gICAgdGhpcy5jYiA9IGNhbGxiYWNrcztcbiAgfVxuXG4gIHB1YmxpYyBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd2V0bGFuZF9iYWNrZHJvcCcsICdhc3NldHMvYmFja2dyb3VuZHMvd2V0bGFuZF9iYWNrZHJvcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2Ryb25lJywgJ2Fzc2V0cy9zcHJpdGVzL2Ryb25lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZnJvZycsICdhc3NldHMvc3ByaXRlcy9mcm9nLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGlseXBhZF90aWxlJywgJ2Fzc2V0cy9zcHJpdGVzL2xpbHlwYWRfdGlsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NhdHRhaWxfdGlsZScsICdhc3NldHMvc3ByaXRlcy9jYXR0YWlsX3RpbGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdib2FyZHdhbGtfZG9jaycsICdhc3NldHMvc3ByaXRlcy9ib2FyZHdhbGtfZG9jay5wbmcnKTtcbiAgfVxuXG4gIHB1YmxpYyBjcmVhdGUoKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnNjYWxlO1xuXG4gICAgLy8gUmVzZXQgcGVyLXJ1biBkaXNwbGF5IG9iamVjdCByZWZlcmVuY2VzIGZvciBjbGVhbiBzY2VuZS5yZXN0YXJ0KClcbiAgICB0aGlzLmNlbGxWaXN1YWxzID0gW107XG4gICAgdGhpcy5heGlzTGFiZWxzID0gW107XG4gICAgdGhpcy5pc1NjYW5uaW5nID0gZmFsc2U7XG5cbiAgICB0aGlzLndhdGVyQmcgPSB0aGlzLmFkZC50aWxlU3ByaXRlKDAsIDAsIHdpZHRoLCBoZWlnaHQsICd3ZXRsYW5kX2JhY2tkcm9wJykuc2V0T3JpZ2luKDAsIDApO1xuICAgIHRoaXMud2F0ZXJCZy5zZXREZXB0aCgwKTtcblxuICAgIHRoaXMubWFwQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDUpO1xuICAgIHRoaXMuZ3JpZEZyYW1lR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLnJhbmdlUmluZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5jdXJzb3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE0KTtcbiAgICB0aGlzLnNjYW5CZWFtR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNik7XG4gICAgdGhpcy5mbG9hdGluZ0dyb3VwID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDIyKTtcblxuICAgIHRoaXMuZHJvbmVTaGFkb3cgPSB0aGlzLmFkZC5lbGxpcHNlKHdpZHRoIC8gMiwgaGVpZ2h0IC8gMiArIDEyLCA0MiwgMjQsIDB4MDQxNDE2LCAwLjQyKS5zZXREZXB0aCgxNyk7XG4gICAgdGhpcy5kcm9uZVNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHdpZHRoIC8gMiwgaGVpZ2h0IC8gMiwgJ2Ryb25lJykuc2V0RGVwdGgoMTgpO1xuICAgIHRoaXMuZHJvbmVYID0gd2lkdGggLyAyO1xuICAgIHRoaXMuZHJvbmVZID0gaGVpZ2h0IC8gMjtcbiAgICB0aGlzLmRyb25lVGFyZ2V0WCA9IHRoaXMuZHJvbmVYO1xuICAgIHRoaXMuZHJvbmVUYXJnZXRZID0gdGhpcy5kcm9uZVk7XG5cbiAgICAvLyBBbWJpZW50IHN1bmxpdCB3ZXRsYW5kIGRyYWdvbmZsaWVzL2ZpcmVmbGllc1xuICAgIHRoaXMuZmlyZWZsaWVzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAxNjsgaSsrKSB7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgd2lkdGgpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oMCwgaGVpZ2h0KSxcbiAgICAgICAgICBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMS44LCAzLjQpLFxuICAgICAgICAgIGkgJSAyID09PSAwID8gMHhhN2YzZDAgOiAweGZkZTY4YSxcbiAgICAgICAgICAwLjQ1LFxuICAgICAgICApXG4gICAgICAgIC5zZXREZXB0aCgyMCk7XG4gICAgICB0aGlzLmZpcmVmbGllcy5wdXNoKHtcbiAgICAgICAgZG90LFxuICAgICAgICBzcGVlZFg6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMTQsIDE0KSxcbiAgICAgICAgc3BlZWRZOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTEwLCAxMCksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5zZXR1cElucHV0KCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlUmVzaXplKGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmhhbmRsZVJlc2l6ZSh3aWR0aCwgaGVpZ2h0KTtcbiAgICB0aGlzLmNiPy5vblJlYWR5Py4oKTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0dXBJbnB1dCgpOiB2b2lkIHtcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzU2FtcGxpbmdBY3RpdmUgfHwgIXRoaXMucmVzZXJ2ZSB8fCB0aGlzLmlzU2Nhbm5pbmcpIHJldHVybjtcbiAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnBpeGVsVG9DZWxsKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmICghY2VsbCkgcmV0dXJuO1xuXG4gICAgICB0aGlzLmF1ZGlvPy51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgICBpZiAoIXRoaXMuaXNDZWxsUmVhY2hhYmxlKGNlbGwucm93KSkge1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5Qmlhc0FsZXJ0KCk7XG4gICAgICAgIHRoaXMuY2I/Lm9uT3V0T2ZSYW5nZUF0dGVtcHQoY2VsbCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5tb3ZlU2VsZWN0aW9uVG8oY2VsbC5jb2wsIGNlbGwucm93LCB0cnVlKTtcbiAgICAgIGlmICghY2VsbC5zYW1wbGVkKSB7XG4gICAgICAgIHRoaXMuZHJvcFF1YWRyYXRBdFNlbGVjdGlvbigpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24nLCAoZXZlbnQ6IEtleWJvYXJkRXZlbnQpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc1NhbXBsaW5nQWN0aXZlIHx8ICF0aGlzLnJlc2VydmUgfHwgdGhpcy5pc1NjYW5uaW5nKSByZXR1cm47XG4gICAgICBjb25zdCBrZXkgPSBldmVudC5rZXkudG9Mb3dlckNhc2UoKTtcbiAgICAgIGlmIChrZXkgPT09ICdhcnJvd3VwJyB8fCBrZXkgPT09ICd3Jykge1xuICAgICAgICB0aGlzLm1vdmVTZWxlY3Rpb25CeSgwLCAtMSk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2Fycm93ZG93bicgfHwga2V5ID09PSAncycpIHtcbiAgICAgICAgdGhpcy5tb3ZlU2VsZWN0aW9uQnkoMCwgMSk7XG4gICAgICB9IGVsc2UgaWYgKGtleSA9PT0gJ2Fycm93bGVmdCcgfHwga2V5ID09PSAnYScpIHtcbiAgICAgICAgdGhpcy5tb3ZlU2VsZWN0aW9uQnkoLTEsIDApO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdhcnJvd3JpZ2h0JyB8fCBrZXkgPT09ICdkJykge1xuICAgICAgICB0aGlzLm1vdmVTZWxlY3Rpb25CeSgxLCAwKTtcbiAgICAgIH0gZWxzZSBpZiAoa2V5ID09PSAnICcgfHwga2V5ID09PSAnZW50ZXInKSB7XG4gICAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuZHJvcFF1YWRyYXRBdFNlbGVjdGlvbigpO1xuICAgICAgfSBlbHNlIGlmIChrZXkgPT09ICdyJykge1xuICAgICAgICB0aGlzLnBpY2tSYW5kb21VbmJpYXNlZENlbGwodHJ1ZSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0TW9kZSh0aXRsZU1vZGU6IGJvb2xlYW4sIHNhbXBsaW5nQWN0aXZlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5pc1RpdGxlTW9kZSA9IHRpdGxlTW9kZTtcbiAgICB0aGlzLmlzU2FtcGxpbmdBY3RpdmUgPSBzYW1wbGluZ0FjdGl2ZTtcbiAgICBpZiAoIXNhbXBsaW5nQWN0aXZlKSB7XG4gICAgICB0aGlzLmN1cnNvckdmeC5jbGVhcigpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmRyYXdDdXJzb3IoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0VXBncmFkZXModXBncmFkZXM6IFVwZ3JhZGVTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMudXBncmFkZXMgPSB7IC4uLnVwZ3JhZGVzIH07XG4gICAgdGhpcy5yZWZyZXNoUmVhY2hhYmlsaXR5QW5kQmlhc1Zpc3VhbHMoKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkUmVzZXJ2ZShyZXNlcnZlOiBSZXNlcnZlRGF0YSwgdXBncmFkZXM6IFVwZ3JhZGVTdGF0ZSk6IHZvaWQge1xuICAgIHRoaXMucmVzZXJ2ZSA9IHJlc2VydmU7XG4gICAgdGhpcy51cGdyYWRlcyA9IHsgLi4udXBncmFkZXMgfTtcbiAgICB0aGlzLmlzU2Nhbm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkQ29sID0gMztcbiAgICB0aGlzLnNlbGVjdGVkUm93ID0gNDtcblxuICAgIHRoaXMucmVidWlsZEdyaWREaXNwbGF5KCk7XG4gICAgdGhpcy5sYXlvdXRHcmlkKCk7XG5cbiAgICBjb25zdCBjZW50ZXIgPSB0aGlzLmNlbGxUb1BpeGVsKHRoaXMuc2VsZWN0ZWRDb2wsIHRoaXMuc2VsZWN0ZWRSb3cpO1xuICAgIHRoaXMuZHJvbmVYID0gY2VudGVyLng7XG4gICAgdGhpcy5kcm9uZVkgPSB0aGlzLmdyaWRPcmlnaW5ZICsgR1JJRF9TSVpFICogdGhpcy50aWxlU2l6ZSArIDE4O1xuICAgIHRoaXMuZHJvbmVUYXJnZXRYID0gY2VudGVyLng7XG4gICAgdGhpcy5kcm9uZVRhcmdldFkgPSBjZW50ZXIueTtcblxuICAgIGNvbnN0IGN1cnJlbnRDZWxsID0gdGhpcy5yZXNlcnZlLmNlbGxzW3RoaXMuc2VsZWN0ZWRSb3ddW3RoaXMuc2VsZWN0ZWRDb2xdO1xuICAgIHRoaXMuY2I/Lm9uU2VsZWN0aW9uQ2hhbmdlZChjdXJyZW50Q2VsbCwgdGhpcy5pc0NlbGxSZWFjaGFibGUoY3VycmVudENlbGwucm93KSk7XG4gIH1cblxuICBwdWJsaWMgaXNDZWxsUmVhY2hhYmxlKHJvdzogbnVtYmVyKTogYm9vbGVhbiB7XG4gICAgLy8gTHYgMSBkcm9uZSByZWFjaGVzIHJvd3MgMi4uNyAoNDggdGlsZXMgaW5jbHVkaW5nIDM4IHVuYmlhc2VkIGludGVyaW9yIHRpbGVzKVxuICAgIC8vIEx2IDIrIGRyb25lIHJlYWNoZXMgYWxsIHJvd3MgMC4uNyAoNjQgdGlsZXMpXG4gICAgaWYgKHRoaXMudXBncmFkZXMuZHJvbmVSYW5nZUxldmVsID49IDIpIHJldHVybiB0cnVlO1xuICAgIHJldHVybiByb3cgPj0gMjtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTZWxlY3RlZENlbGwoKTogR3JpZENlbGwgfCBudWxsIHtcbiAgICBpZiAoIXRoaXMucmVzZXJ2ZSkgcmV0dXJuIG51bGw7XG4gICAgcmV0dXJuIHRoaXMucmVzZXJ2ZS5jZWxsc1t0aGlzLnNlbGVjdGVkUm93XT8uW3RoaXMuc2VsZWN0ZWRDb2xdID8/IG51bGw7XG4gIH1cblxuICBwdWJsaWMgbW92ZVNlbGVjdGlvbkJ5KGRjOiBudW1iZXIsIGRyOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBuYyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuc2VsZWN0ZWRDb2wgKyBkYywgMCwgR1JJRF9TSVpFIC0gMSk7XG4gICAgY29uc3QgbnIgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnNlbGVjdGVkUm93ICsgZHIsIDAsIEdSSURfU0laRSAtIDEpO1xuICAgIGlmIChuYyA9PT0gdGhpcy5zZWxlY3RlZENvbCAmJiBuciA9PT0gdGhpcy5zZWxlY3RlZFJvdykgcmV0dXJuO1xuICAgIHRoaXMubW92ZVNlbGVjdGlvblRvKG5jLCBuciwgdHJ1ZSk7XG4gIH1cblxuICBwdWJsaWMgbW92ZVNlbGVjdGlvblRvKGNvbDogbnVtYmVyLCByb3c6IG51bWJlciwgcGxheVNmeDogYm9vbGVhbik6IHZvaWQge1xuICAgIGlmICghdGhpcy5yZXNlcnZlKSByZXR1cm47XG4gICAgdGhpcy5zZWxlY3RlZENvbCA9IGNvbDtcbiAgICB0aGlzLnNlbGVjdGVkUm93ID0gcm93O1xuICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwoY29sLCByb3cpO1xuICAgIHRoaXMuZHJvbmVUYXJnZXRYID0gcG9zLng7XG4gICAgdGhpcy5kcm9uZVRhcmdldFkgPSBwb3MueTtcbiAgICBpZiAocGxheVNmeCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheURyb25lTW92ZSgpO1xuICAgIH1cbiAgICB0aGlzLmRyYXdDdXJzb3IoKTtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5yZXNlcnZlLmNlbGxzW3Jvd11bY29sXTtcbiAgICB0aGlzLmNiPy5vblNlbGVjdGlvbkNoYW5nZWQoY2VsbCwgdGhpcy5pc0NlbGxSZWFjaGFibGUocm93KSk7XG4gIH1cblxuICBwdWJsaWMgcGlja1JhbmRvbVVuYmlhc2VkQ2VsbChhdXRvRHJvcDogYm9vbGVhbik6IEdyaWRDZWxsIHwgbnVsbCB7XG4gICAgaWYgKCF0aGlzLnJlc2VydmUgfHwgdGhpcy5pc1NjYW5uaW5nKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYW5kaWRhdGVzOiBHcmlkQ2VsbFtdID0gW107XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1NJWkU7IHIrKykge1xuICAgICAgaWYgKCF0aGlzLmlzQ2VsbFJlYWNoYWJsZShyKSkgY29udGludWU7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfU0laRTsgYysrKSB7XG4gICAgICAgIGNvbnN0IGNlbGwgPSB0aGlzLnJlc2VydmUuY2VsbHNbcl1bY107XG4gICAgICAgIGlmICghY2VsbC5zYW1wbGVkICYmICFjZWxsLmlzQmlhc1RyYXApIHtcbiAgICAgICAgICBjYW5kaWRhdGVzLnB1c2goY2VsbCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGNhbmRpZGF0ZXMubGVuZ3RoID09PSAwKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjaG9zZW4gPSBjYW5kaWRhdGVzW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGNhbmRpZGF0ZXMubGVuZ3RoKV07XG4gICAgdGhpcy5tb3ZlU2VsZWN0aW9uVG8oY2hvc2VuLmNvbCwgY2hvc2VuLnJvdywgdHJ1ZSk7XG4gICAgaWYgKGF1dG9Ecm9wKSB7XG4gICAgICB0aGlzLmRyb3BRdWFkcmF0QXRTZWxlY3Rpb24oKTtcbiAgICB9XG4gICAgcmV0dXJuIGNob3NlbjtcbiAgfVxuXG4gIHB1YmxpYyBkcm9wUXVhZHJhdEF0U2VsZWN0aW9uKCk6IGJvb2xlYW4ge1xuICAgIGlmICghdGhpcy5yZXNlcnZlIHx8ICF0aGlzLmlzU2FtcGxpbmdBY3RpdmUgfHwgdGhpcy5pc1NjYW5uaW5nKSByZXR1cm4gZmFsc2U7XG4gICAgY29uc3QgY2VsbCA9IHRoaXMucmVzZXJ2ZS5jZWxsc1t0aGlzLnNlbGVjdGVkUm93XVt0aGlzLnNlbGVjdGVkQ29sXTtcbiAgICBpZiAoY2VsbC5zYW1wbGVkKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKCF0aGlzLmlzQ2VsbFJlYWNoYWJsZShjZWxsLnJvdykpIHtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlCaWFzQWxlcnQoKTtcbiAgICAgIHRoaXMuY2I/Lm9uT3V0T2ZSYW5nZUF0dGVtcHQoY2VsbCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgdGhpcy5pc1NjYW5uaW5nID0gdHJ1ZTtcbiAgICBjb25zdCBwb3MgPSB0aGlzLmNlbGxUb1BpeGVsKGNlbGwuY29sLCBjZWxsLnJvdyk7XG4gICAgdGhpcy5kcm9uZVRhcmdldFggPSBwb3MueDtcbiAgICB0aGlzLmRyb25lVGFyZ2V0WSA9IHBvcy55O1xuXG4gICAgdGhpcy5hdWRpbz8ucGxheVF1YWRyYXRTY2FuKCk7XG5cbiAgICBjb25zdCBzY2FuRHVyYXRpb24gPSB0aGlzLnVwZ3JhZGVzLndpZGVTY2FuID8gMjQwIDogMzgwO1xuICAgIGNvbnN0IGhhbGYgPSB0aGlzLnRpbGVTaXplICogMC40NDtcbiAgICBjb25zdCBjb2xvciA9IGNlbGwuaXNCaWFzVHJhcCA/IDB4ZmJiZjI0IDogMHgzNGQzOTk7XG5cbiAgICAvLyBBbmltYXRlZCBzY2FuIHJpbmcgLyBsYXNlciBzd2VlcFxuICAgIGNvbnN0IHNjYW5PYmogPSB7IHByb2dyZXNzOiAwIH07XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHNjYW5PYmosXG4gICAgICBwcm9ncmVzczogMSxcbiAgICAgIGR1cmF0aW9uOiBzY2FuRHVyYXRpb24sXG4gICAgICBlYXNlOiAnU2luZS5lYXNlT3V0JyxcbiAgICAgIG9uVXBkYXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2NhbkJlYW1HZnguY2xlYXIoKTtcbiAgICAgICAgY29uc3QgcCA9IHNjYW5PYmoucHJvZ3Jlc3M7XG4gICAgICAgIHRoaXMuc2NhbkJlYW1HZngubGluZVN0eWxlKDMsIGNvbG9yLCAxIC0gcCAqIDAuNCk7XG4gICAgICAgIHRoaXMuc2NhbkJlYW1HZnguc3Ryb2tlUm91bmRlZFJlY3QoXG4gICAgICAgICAgcG9zLnggLSBoYWxmICogKDAuNCArIDAuNiAqIHApLFxuICAgICAgICAgIHBvcy55IC0gaGFsZiAqICgwLjQgKyAwLjYgKiBwKSxcbiAgICAgICAgICBoYWxmICogMiAqICgwLjQgKyAwLjYgKiBwKSxcbiAgICAgICAgICBoYWxmICogMiAqICgwLjQgKyAwLjYgKiBwKSxcbiAgICAgICAgICA2LFxuICAgICAgICApO1xuICAgICAgICBjb25zdCBzd2VlcFkgPSBwb3MueSAtIGhhbGYgKyBwICogaGFsZiAqIDI7XG4gICAgICAgIHRoaXMuc2NhbkJlYW1HZngubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCAwLjc1KTtcbiAgICAgICAgdGhpcy5zY2FuQmVhbUdmeC5saW5lQmV0d2Vlbihwb3MueCAtIGhhbGYsIHN3ZWVwWSwgcG9zLnggKyBoYWxmLCBzd2VlcFkpO1xuICAgICAgfSxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5zY2FuQmVhbUdmeC5jbGVhcigpO1xuICAgICAgICB0aGlzLmNvbXBsZXRlQ2VsbFNhbXBsZShjZWxsKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICByZXR1cm4gdHJ1ZTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcGxldGVDZWxsU2FtcGxlKGNlbGw6IEdyaWRDZWxsKTogdm9pZCB7XG4gICAgY2VsbC5zYW1wbGVkID0gdHJ1ZTtcbiAgICB0aGlzLmlzU2Nhbm5pbmcgPSBmYWxzZTtcblxuICAgIGNvbnN0IHZpcyA9IHRoaXMuY2VsbFZpc3VhbHNbY2VsbC5yb3ddPy5bY2VsbC5jb2xdO1xuICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwoY2VsbC5jb2wsIGNlbGwucm93KTtcblxuICAgIGlmICh2aXMpIHtcbiAgICAgIHZpcy5xdWFkcmF0RnJhbWUuY2xlYXIoKTtcbiAgICAgIGNvbnN0IGNvbG9yID0gY2VsbC5pc0JpYXNUcmFwID8gMHhmYmJmMjQgOiAweDM0ZDM5OTtcbiAgICAgIGNvbnN0IGhhbGYgPSB0aGlzLnRpbGVTaXplICogMC40NTtcbiAgICAgIHZpcy5xdWFkcmF0RnJhbWUuZmlsbFN0eWxlKGNvbG9yLCBjZWxsLmlzQmlhc1RyYXAgPyAwLjI0IDogMC4xNik7XG4gICAgICB2aXMucXVhZHJhdEZyYW1lLmZpbGxSb3VuZGVkUmVjdChwb3MueCAtIGhhbGYsIHBvcy55IC0gaGFsZiwgaGFsZiAqIDIsIGhhbGYgKiAyLCA1KTtcbiAgICAgIHZpcy5xdWFkcmF0RnJhbWUubGluZVN0eWxlKDIuNSwgY29sb3IsIDAuOTUpO1xuICAgICAgdmlzLnF1YWRyYXRGcmFtZS5zdHJva2VSb3VuZGVkUmVjdChwb3MueCAtIGhhbGYsIHBvcy55IC0gaGFsZiwgaGFsZiAqIDIsIGhhbGYgKiAyLCA1KTtcblxuICAgICAgLy8gUmV2ZWFsIGZyb2cgaWNvbiArIGNvdW50IGJhZGdlXG4gICAgICBjb25zdCBmcm9nU2NhbGUgPSAodGhpcy50aWxlU2l6ZSAqIDAuNDgpIC8gMjU2O1xuICAgICAgdmlzLmZyb2dJY29uID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHBvcy54IC0gdGhpcy50aWxlU2l6ZSAqIDAuMTQsIHBvcy55ICsgdGhpcy50aWxlU2l6ZSAqIDAuMDQsICdmcm9nJylcbiAgICAgICAgLnNldFNjYWxlKGZyb2dTY2FsZSAqIDAuMilcbiAgICAgICAgLnNldERlcHRoKDExKTtcbiAgICAgIHRoaXMubWFwQ29udGFpbmVyLmFkZCh2aXMuZnJvZ0ljb24pO1xuXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB2aXMuZnJvZ0ljb24sXG4gICAgICAgIHNjYWxlOiBmcm9nU2NhbGUsXG4gICAgICAgIGR1cmF0aW9uOiAyNDAsXG4gICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgfSk7XG5cbiAgICAgIHZpcy5jb3VudEJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQocG9zLnggKyB0aGlzLnRpbGVTaXplICogMC4xNiwgcG9zLnkgLSB0aGlzLnRpbGVTaXplICogMC4wNCwgYCR7Y2VsbC5mcm9nQ291bnR9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDE1LCBNYXRoLnJvdW5kKHRoaXMudGlsZVNpemUgKiAwLjM0KSl9cHhgLFxuICAgICAgICAgIGNvbG9yOiBjZWxsLmlzQmlhc1RyYXAgPyAnI2ZlZjA4YScgOiAnI2VjZmRmNScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA0MWYxYycsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldERlcHRoKDEyKTtcbiAgICAgIHRoaXMubWFwQ29udGFpbmVyLmFkZCh2aXMuY291bnRCYWRnZSk7XG4gICAgfVxuXG4gICAgaWYgKGNlbGwuaXNCaWFzVHJhcCkge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUJpYXNBbGVydCgpO1xuICAgICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dChwb3MueCwgcG9zLnkgLSAxMCwgYEJJQVMgVFJBUCEgJHtjZWxsLmZyb2dDb3VudH0gZnJvZ3NgLCAnI2ZkZTY4YScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5RnJvZ0NvdW50KCk7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KHBvcy54LCBwb3MueSAtIDEwLCBgKyR7Y2VsbC5mcm9nQ291bnR9IGZyb2dzYCwgJyM2ZWU3YjcnKTtcbiAgICB9XG5cbiAgICB0aGlzLmNiPy5vbkNlbGxTYW1wbGVkKGNlbGwpO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgbGFiZWw6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcixcbiAgICAgICAgc3Ryb2tlOiAnIzA0MTkxYicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5mbG9hdGluZ0dyb3VwLmFkZCh0eHQpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHR4dCxcbiAgICAgIHk6IHkgLSAzNCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDEwNTAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB0eHQuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkR3JpZERpc3BsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5tYXBDb250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMuY2VsbFZpc3VhbHMgPSBbXTtcbiAgICB0aGlzLmF4aXNMYWJlbHMgPSBbXTtcblxuICAgIGlmICghdGhpcy5yZXNlcnZlKSByZXR1cm47XG5cbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfU0laRTsgcisrKSB7XG4gICAgICBjb25zdCByb3dWaXM6IENlbGxWaXN1YWxbXSA9IFtdO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5yZXNlcnZlLmNlbGxzW3JdW2NdO1xuICAgICAgICBjb25zdCBiYXNlQ29sb3IgPSBjZWxsLmlzQmlhc1RyYXBcbiAgICAgICAgICA/IDB4M2IyZjFkXG4gICAgICAgICAgOiAociArIGMpICUgMiA9PT0gMFxuICAgICAgICAgICAgPyAweDBmM2I0MFxuICAgICAgICAgICAgOiAweDEzNDU0YTtcblxuICAgICAgICBjb25zdCBiZ1JlY3QgPSB0aGlzLmFkZC5yZWN0YW5nbGUoMCwgMCwgNTAsIDUwLCBiYXNlQ29sb3IsIGNlbGwuaXNCaWFzVHJhcCA/IDAuNTYgOiAwLjQyKTtcbiAgICAgICAgYmdSZWN0LnNldFN0cm9rZVN0eWxlKDEsIDB4NWVlYWQ0LCAwLjIyKTtcbiAgICAgICAgdGhpcy5tYXBDb250YWluZXIuYWRkKGJnUmVjdCk7XG5cbiAgICAgICAgbGV0IHByb3BTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKGNlbGwudGVycmFpbiA9PT0gJ2xpbHlwYWQnKSB7XG4gICAgICAgICAgcHJvcFNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsaWx5cGFkX3RpbGUnKS5zZXRBbHBoYSgwLjkyKTtcbiAgICAgICAgICBwcm9wU3ByaXRlLnNldEFuZ2xlKCgociAqIDM3ICsgYyAqIDczKSAlIDQpICogOTApO1xuICAgICAgICAgIHRoaXMubWFwQ29udGFpbmVyLmFkZChwcm9wU3ByaXRlKTtcbiAgICAgICAgfSBlbHNlIGlmIChjZWxsLnRlcnJhaW4gPT09ICdjYXR0YWlsJykge1xuICAgICAgICAgIHByb3BTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY2F0dGFpbF90aWxlJykuc2V0QWxwaGEoMC45Mik7XG4gICAgICAgICAgdGhpcy5tYXBDb250YWluZXIuYWRkKHByb3BTcHJpdGUpO1xuICAgICAgICB9IGVsc2UgaWYgKGNlbGwudGVycmFpbiA9PT0gJ3Nob3JlbGluZV9iaWFzJykge1xuICAgICAgICAgIHByb3BTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYm9hcmR3YWxrX2RvY2snKS5zZXRBbHBoYSgwLjk2KTtcbiAgICAgICAgICBpZiAociA8IEdSSURfU0laRSAtIDEpIHtcbiAgICAgICAgICAgIHByb3BTcHJpdGUuc2V0QW5nbGUoOTApO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLm1hcENvbnRhaW5lci5hZGQocHJvcFNwcml0ZSk7XG4gICAgICAgIH1cblxuICAgICAgICBjb25zdCBiaWFzR2xvdyA9IHRoaXMuYWRkLnJlY3RhbmdsZSgwLCAwLCA1MCwgNTAsIDB4ZmJiZjI0LCAwKTtcbiAgICAgICAgYmlhc0dsb3cuc2V0U3Ryb2tlU3R5bGUoMiwgMHhmYmJmMjQsIDApO1xuICAgICAgICB0aGlzLm1hcENvbnRhaW5lci5hZGQoYmlhc0dsb3cpO1xuXG4gICAgICAgIGNvbnN0IGxvY2tUaW50ID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDAsIDUwLCA1MCwgMHgwNDEzMTcsIDApO1xuICAgICAgICB0aGlzLm1hcENvbnRhaW5lci5hZGQobG9ja1RpbnQpO1xuXG4gICAgICAgIGNvbnN0IHF1YWRyYXRGcmFtZSA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICAgIHRoaXMubWFwQ29udGFpbmVyLmFkZChxdWFkcmF0RnJhbWUpO1xuXG4gICAgICAgIHJvd1Zpcy5wdXNoKHsgYmdSZWN0LCBwcm9wU3ByaXRlLCBxdWFkcmF0RnJhbWUsIGJpYXNHbG93LCBsb2NrVGludCB9KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2VsbFZpc3VhbHMucHVzaChyb3dWaXMpO1xuICAgIH1cblxuICAgIC8vIENvbHVtbiAmIHJvdyBheGlzIGxhYmVsc1xuICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIENPTF9MQUJFTFNbY10sIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgICAgY29sb3I6ICcjYTdmM2QwJyxcbiAgICAgICAgICBzdHJva2U6ICcjMDQxYTFkJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgIHRoaXMubWFwQ29udGFpbmVyLmFkZChsYmwpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2gobGJsKTtcbiAgICB9XG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBHUklEX1NJWkU7IHIrKykge1xuICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgYCR7ciArIDF9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBjb2xvcjogJyNhN2YzZDAnLFxuICAgICAgICAgIHN0cm9rZTogJyMwNDFhMWQnLFxuICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgICAgdGhpcy5tYXBDb250YWluZXIuYWRkKGxibCk7XG4gICAgICB0aGlzLmF4aXNMYWJlbHMucHVzaChsYmwpO1xuICAgIH1cblxuICAgIHRoaXMucmVmcmVzaFJlYWNoYWJpbGl0eUFuZEJpYXNWaXN1YWxzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hSZWFjaGFiaWxpdHlBbmRCaWFzVmlzdWFscygpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucmVzZXJ2ZSkgcmV0dXJuO1xuICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgIGNvbnN0IHJlYWNoYWJsZSA9IHRoaXMuaXNDZWxsUmVhY2hhYmxlKHIpO1xuICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICBjb25zdCBjZWxsID0gdGhpcy5yZXNlcnZlLmNlbGxzW3JdW2NdO1xuICAgICAgICBjb25zdCB2aXMgPSB0aGlzLmNlbGxWaXN1YWxzW3JdPy5bY107XG4gICAgICAgIGlmICghdmlzKSBjb250aW51ZTtcblxuICAgICAgICB2aXMubG9ja1RpbnQuc2V0RmlsbFN0eWxlKDB4MDQxMzE3LCByZWFjaGFibGUgPyAwIDogMC40NCk7XG5cbiAgICAgICAgaWYgKGNlbGwuaXNCaWFzVHJhcCAmJiB0aGlzLnVwZ3JhZGVzLmJpYXNEZXRlY3Rvcikge1xuICAgICAgICAgIHZpcy5iaWFzR2xvdy5zZXRGaWxsU3R5bGUoMHhmYmJmMjQsIDAuMTQpO1xuICAgICAgICAgIHZpcy5iaWFzR2xvdy5zZXRTdHJva2VTdHlsZSgyLCAweGZiYmYyNCwgMC43Mik7XG4gICAgICAgIH0gZWxzZSBpZiAoY2VsbC5pc0JpYXNUcmFwKSB7XG4gICAgICAgICAgdmlzLmJpYXNHbG93LnNldEZpbGxTdHlsZSgweGZiYmYyNCwgMC4wNCk7XG4gICAgICAgICAgdmlzLmJpYXNHbG93LnNldFN0cm9rZVN0eWxlKDEsIDB4ZmJiZjI0LCAwLjI1KTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB2aXMuYmlhc0dsb3cuc2V0RmlsbFN0eWxlKDB4ZmJiZjI0LCAwKTtcbiAgICAgICAgICB2aXMuYmlhc0dsb3cuc2V0U3Ryb2tlU3R5bGUoMCwgMHhmYmJmMjQsIDApO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy53YXRlckJnKSB7XG4gICAgICB0aGlzLndhdGVyQmcuc2V0U2l6ZSh3aWR0aCwgaGVpZ2h0KTtcbiAgICB9XG4gICAgdGhpcy5sYXlvdXRHcmlkKCk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dEdyaWQoKTogdm9pZCB7XG4gICAgY29uc3QgeyB3aWR0aCwgaGVpZ2h0IH0gPSB0aGlzLnNjYWxlO1xuICAgIGNvbnN0IHRvcFNhZmUgPSBoZWlnaHQgPCA1MjAgPyA1OCA6IDc4O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSBoZWlnaHQgPCA1MjAgPyA2NCA6IDg0O1xuICAgIGNvbnN0IHNpZGVTYWZlID0gMzQ7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMjAsIHdpZHRoIC0gc2lkZVNhZmUgKiAyKTtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMjAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICB0aGlzLnRpbGVTaXplID0gTWF0aC5mbG9vcihNYXRoLm1pbihhdmFpbFcsIGF2YWlsSCkgLyBHUklEX1NJWkUpO1xuXG4gICAgY29uc3QgZ3JpZFB4ID0gdGhpcy50aWxlU2l6ZSAqIEdSSURfU0laRTtcbiAgICB0aGlzLmdyaWRPcmlnaW5YID0gTWF0aC5mbG9vcigod2lkdGggLSBncmlkUHgpIC8gMik7XG4gICAgdGhpcy5ncmlkT3JpZ2luWSA9IE1hdGguZmxvb3IodG9wU2FmZSArIChhdmFpbEggLSBncmlkUHgpIC8gMik7XG5cbiAgICAvLyBPdXRlciBjYXJ0b2dyYXBoaWMgZnJhbWVcbiAgICB0aGlzLmdyaWRGcmFtZUdmeC5jbGVhcigpO1xuICAgIHRoaXMuZ3JpZEZyYW1lR2Z4LmZpbGxTdHlsZSgweDA2MWIxZiwgMC42Mik7XG4gICAgdGhpcy5ncmlkRnJhbWVHZnguZmlsbFJvdW5kZWRSZWN0KFxuICAgICAgdGhpcy5ncmlkT3JpZ2luWCAtIDI0LFxuICAgICAgdGhpcy5ncmlkT3JpZ2luWSAtIDIyLFxuICAgICAgZ3JpZFB4ICsgNDgsXG4gICAgICBncmlkUHggKyA0MCxcbiAgICAgIDE0LFxuICAgICk7XG4gICAgdGhpcy5ncmlkRnJhbWVHZngubGluZVN0eWxlKDIsIHRoaXMucmVzZXJ2ZT8uaWQgPT09ICdCJyA/IDB4MzhiZGY4IDogMHgzNGQzOTksIDAuNTUpO1xuICAgIHRoaXMuZ3JpZEZyYW1lR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgdGhpcy5ncmlkT3JpZ2luWCAtIDI0LFxuICAgICAgdGhpcy5ncmlkT3JpZ2luWSAtIDIyLFxuICAgICAgZ3JpZFB4ICsgNDgsXG4gICAgICBncmlkUHggKyA0MCxcbiAgICAgIDE0LFxuICAgICk7XG5cbiAgICAvLyBSYW5nZSBib3VuZGFyeSBpbmRpY2F0b3Igd2hlbiBMdiAxIChyb3dzIDAtMSBsb2NrZWQpXG4gICAgdGhpcy5yYW5nZVJpbmdHZnguY2xlYXIoKTtcbiAgICBpZiAodGhpcy5yZXNlcnZlICYmIHRoaXMudXBncmFkZXMuZHJvbmVSYW5nZUxldmVsIDwgMikge1xuICAgICAgY29uc3QgZGl2aWRlclkgPSB0aGlzLmdyaWRPcmlnaW5ZICsgdGhpcy50aWxlU2l6ZSAqIDI7XG4gICAgICB0aGlzLnJhbmdlUmluZ0dmeC5saW5lU3R5bGUoMiwgMHhmYmJmMjQsIDAuNzIpO1xuICAgICAgdGhpcy5yYW5nZVJpbmdHZngubGluZUJldHdlZW4odGhpcy5ncmlkT3JpZ2luWCwgZGl2aWRlclksIHRoaXMuZ3JpZE9yaWdpblggKyBncmlkUHgsIGRpdmlkZXJZKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5yZXNlcnZlICYmIHRoaXMuY2VsbFZpc3VhbHMubGVuZ3RoID09PSBHUklEX1NJWkUpIHtcbiAgICAgIGZvciAobGV0IHIgPSAwOyByIDwgR1JJRF9TSVpFOyByKyspIHtcbiAgICAgICAgZm9yIChsZXQgYyA9IDA7IGMgPCBHUklEX1NJWkU7IGMrKykge1xuICAgICAgICAgIGNvbnN0IHZpcyA9IHRoaXMuY2VsbFZpc3VhbHNbcl1bY107XG4gICAgICAgICAgY29uc3QgY2VsbCA9IHRoaXMucmVzZXJ2ZS5jZWxsc1tyXVtjXTtcbiAgICAgICAgICBjb25zdCBwb3MgPSB0aGlzLmNlbGxUb1BpeGVsKGMsIHIpO1xuXG4gICAgICAgICAgdmlzLmJnUmVjdC5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpLnNldFNpemUodGhpcy50aWxlU2l6ZSAtIDIsIHRoaXMudGlsZVNpemUgLSAyKTtcbiAgICAgICAgICB2aXMuYmlhc0dsb3cuc2V0UG9zaXRpb24ocG9zLngsIHBvcy55KS5zZXRTaXplKHRoaXMudGlsZVNpemUgLSA0LCB0aGlzLnRpbGVTaXplIC0gNCk7XG4gICAgICAgICAgdmlzLmxvY2tUaW50LnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSkuc2V0U2l6ZSh0aGlzLnRpbGVTaXplIC0gMiwgdGhpcy50aWxlU2l6ZSAtIDIpO1xuXG4gICAgICAgICAgaWYgKHZpcy5wcm9wU3ByaXRlKSB7XG4gICAgICAgICAgICBjb25zdCBwcm9wUmF0aW8gPSBjZWxsLnRlcnJhaW4gPT09ICdzaG9yZWxpbmVfYmlhcycgPyAwLjg4IDogMC43MjtcbiAgICAgICAgICAgIHZpcy5wcm9wU3ByaXRlLnNldFBvc2l0aW9uKHBvcy54LCBwb3MueSkuc2V0U2NhbGUoKHRoaXMudGlsZVNpemUgKiBwcm9wUmF0aW8pIC8gMjU2KTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBpZiAoY2VsbC5zYW1wbGVkKSB7XG4gICAgICAgICAgICB2aXMucXVhZHJhdEZyYW1lLmNsZWFyKCk7XG4gICAgICAgICAgICBjb25zdCBjb2xvciA9IGNlbGwuaXNCaWFzVHJhcCA/IDB4ZmJiZjI0IDogMHgzNGQzOTk7XG4gICAgICAgICAgICBjb25zdCBoYWxmID0gdGhpcy50aWxlU2l6ZSAqIDAuNDU7XG4gICAgICAgICAgICB2aXMucXVhZHJhdEZyYW1lLmZpbGxTdHlsZShjb2xvciwgY2VsbC5pc0JpYXNUcmFwID8gMC4yNCA6IDAuMTYpO1xuICAgICAgICAgICAgdmlzLnF1YWRyYXRGcmFtZS5maWxsUm91bmRlZFJlY3QocG9zLnggLSBoYWxmLCBwb3MueSAtIGhhbGYsIGhhbGYgKiAyLCBoYWxmICogMiwgNSk7XG4gICAgICAgICAgICB2aXMucXVhZHJhdEZyYW1lLmxpbmVTdHlsZSgyLjUsIGNvbG9yLCAwLjk1KTtcbiAgICAgICAgICAgIHZpcy5xdWFkcmF0RnJhbWUuc3Ryb2tlUm91bmRlZFJlY3QocG9zLnggLSBoYWxmLCBwb3MueSAtIGhhbGYsIGhhbGYgKiAyLCBoYWxmICogMiwgNSk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgaWYgKHZpcy5mcm9nSWNvbikge1xuICAgICAgICAgICAgdmlzLmZyb2dJY29uXG4gICAgICAgICAgICAgIC5zZXRQb3NpdGlvbihwb3MueCAtIHRoaXMudGlsZVNpemUgKiAwLjE0LCBwb3MueSArIHRoaXMudGlsZVNpemUgKiAwLjA0KVxuICAgICAgICAgICAgICAuc2V0U2NhbGUoKHRoaXMudGlsZVNpemUgKiAwLjQ4KSAvIDI1Nik7XG4gICAgICAgICAgfVxuICAgICAgICAgIGlmICh2aXMuY291bnRCYWRnZSkge1xuICAgICAgICAgICAgdmlzLmNvdW50QmFkZ2VcbiAgICAgICAgICAgICAgLnNldFBvc2l0aW9uKHBvcy54ICsgdGhpcy50aWxlU2l6ZSAqIDAuMTYsIHBvcy55IC0gdGhpcy50aWxlU2l6ZSAqIDAuMDQpXG4gICAgICAgICAgICAgIC5zZXRGb250U2l6ZShNYXRoLm1heCgxNSwgTWF0aC5yb3VuZCh0aGlzLnRpbGVTaXplICogMC4zNCkpKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gUG9zaXRpb24gYXhpcyBsYWJlbHNcbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgR1JJRF9TSVpFOyBjKyspIHtcbiAgICAgICAgY29uc3QgbGJsID0gdGhpcy5heGlzTGFiZWxzW2NdO1xuICAgICAgICBpZiAobGJsKSB7XG4gICAgICAgICAgbGJsLnNldFBvc2l0aW9uKHRoaXMuZ3JpZE9yaWdpblggKyAoYyArIDAuNSkgKiB0aGlzLnRpbGVTaXplLCB0aGlzLmdyaWRPcmlnaW5ZIC0gMTEpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfU0laRTsgcisrKSB7XG4gICAgICAgIGNvbnN0IGxibCA9IHRoaXMuYXhpc0xhYmVsc1tHUklEX1NJWkUgKyByXTtcbiAgICAgICAgaWYgKGxibCkge1xuICAgICAgICAgIGxibC5zZXRQb3NpdGlvbih0aGlzLmdyaWRPcmlnaW5YIC0gMTMsIHRoaXMuZ3JpZE9yaWdpblkgKyAociArIDAuNSkgKiB0aGlzLnRpbGVTaXplKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IGRyb25lU2NhbGUgPSBNYXRoLm1heCgwLjE2LCAodGhpcy50aWxlU2l6ZSAqIDAuODYpIC8gMjU2KTtcbiAgICB0aGlzLmRyb25lU3ByaXRlLnNldFNjYWxlKGRyb25lU2NhbGUpO1xuICAgIHRoaXMuZHJvbmVTaGFkb3cuc2V0RGlzcGxheVNpemUodGhpcy50aWxlU2l6ZSAqIDAuNzIsIHRoaXMudGlsZVNpemUgKiAwLjM4KTtcblxuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuY2VsbFRvUGl4ZWwodGhpcy5zZWxlY3RlZENvbCwgdGhpcy5zZWxlY3RlZFJvdyk7XG4gICAgdGhpcy5kcm9uZVRhcmdldFggPSB0YXJnZXQueDtcbiAgICB0aGlzLmRyb25lVGFyZ2V0WSA9IHRhcmdldC55O1xuICAgIGlmICghdGhpcy5pc1RpdGxlTW9kZSkge1xuICAgICAgdGhpcy5kcm9uZVggPSB0YXJnZXQueDtcbiAgICAgIHRoaXMuZHJvbmVZID0gdGFyZ2V0Lnk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3Q3Vyc29yKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDdXJzb3IoKTogdm9pZCB7XG4gICAgdGhpcy5jdXJzb3JHZnguY2xlYXIoKTtcbiAgICBpZiAoIXRoaXMuaXNTYW1wbGluZ0FjdGl2ZSB8fCAhdGhpcy5yZXNlcnZlKSByZXR1cm47XG4gICAgY29uc3QgcG9zID0gdGhpcy5jZWxsVG9QaXhlbCh0aGlzLnNlbGVjdGVkQ29sLCB0aGlzLnNlbGVjdGVkUm93KTtcbiAgICBjb25zdCBjZWxsID0gdGhpcy5yZXNlcnZlLmNlbGxzW3RoaXMuc2VsZWN0ZWRSb3ddW3RoaXMuc2VsZWN0ZWRDb2xdO1xuICAgIGNvbnN0IGhhbGYgPSB0aGlzLnRpbGVTaXplICogMC40ODtcbiAgICBjb25zdCBjb2xvciA9ICF0aGlzLmlzQ2VsbFJlYWNoYWJsZShjZWxsLnJvdylcbiAgICAgID8gMHhmYjcxODVcbiAgICAgIDogY2VsbC5pc0JpYXNUcmFwICYmIHRoaXMudXBncmFkZXMuYmlhc0RldGVjdG9yXG4gICAgICAgID8gMHhmYmJmMjRcbiAgICAgICAgOiAweDZlZTdiNztcblxuICAgIHRoaXMuY3Vyc29yR2Z4LmxpbmVTdHlsZSgzLCBjb2xvciwgMC45NSk7XG4gICAgdGhpcy5jdXJzb3JHZnguc3Ryb2tlUm91bmRlZFJlY3QocG9zLnggLSBoYWxmLCBwb3MueSAtIGhhbGYsIGhhbGYgKiAyLCBoYWxmICogMiwgNyk7XG4gIH1cblxuICBwcml2YXRlIGNlbGxUb1BpeGVsKGNvbDogbnVtYmVyLCByb3c6IG51bWJlcik6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHg6IHRoaXMuZ3JpZE9yaWdpblggKyAoY29sICsgMC41KSAqIHRoaXMudGlsZVNpemUsXG4gICAgICB5OiB0aGlzLmdyaWRPcmlnaW5ZICsgKHJvdyArIDAuNSkgKiB0aGlzLnRpbGVTaXplLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHBpeGVsVG9DZWxsKHg6IG51bWJlciwgeTogbnVtYmVyKTogR3JpZENlbGwgfCBudWxsIHtcbiAgICBpZiAoIXRoaXMucmVzZXJ2ZSkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY29sID0gTWF0aC5mbG9vcigoeCAtIHRoaXMuZ3JpZE9yaWdpblgpIC8gdGhpcy50aWxlU2l6ZSk7XG4gICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcigoeSAtIHRoaXMuZ3JpZE9yaWdpblkpIC8gdGhpcy50aWxlU2l6ZSk7XG4gICAgaWYgKGNvbCA8IDAgfHwgY29sID49IEdSSURfU0laRSB8fCByb3cgPCAwIHx8IHJvdyA+PSBHUklEX1NJWkUpIHJldHVybiBudWxsO1xuICAgIHJldHVybiB0aGlzLnJlc2VydmUuY2VsbHNbcm93XVtjb2xdO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW0oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZCArPSBkdFNlYztcblxuICAgIC8vIEdlbnRsZSBtYXJzaCB3YXRlciBkcmlmdFxuICAgIGlmICh0aGlzLndhdGVyQmcpIHtcbiAgICAgIHRoaXMud2F0ZXJCZy50aWxlUG9zaXRpb25YICs9IGR0U2VjICogNTtcbiAgICAgIHRoaXMud2F0ZXJCZy50aWxlUG9zaXRpb25ZICs9IGR0U2VjICogMztcbiAgICB9XG5cbiAgICAvLyBBdXRvbm9tb3VzIHBhdHJvbCBvbiB0aXRsZSBzY3JlZW4gc28gdGhlIGxpdmUgd29ybGQgZmVlbHMgdmlicmFudFxuICAgIGlmICh0aGlzLmlzVGl0bGVNb2RlICYmIHRoaXMucmVzZXJ2ZSkge1xuICAgICAgdGhpcy5wYXRyb2xUaW1lciArPSBkdFNlYztcbiAgICAgIGlmICh0aGlzLnBhdHJvbFRpbWVyID4gMi4xKSB7XG4gICAgICAgIHRoaXMucGF0cm9sVGltZXIgPSAwO1xuICAgICAgICBjb25zdCBjID0gUGhhc2VyLk1hdGguQmV0d2VlbigxLCBHUklEX1NJWkUgLSAyKTtcbiAgICAgICAgY29uc3QgciA9IFBoYXNlci5NYXRoLkJldHdlZW4oMiwgR1JJRF9TSVpFIC0gMik7XG4gICAgICAgIGNvbnN0IHBvcyA9IHRoaXMuY2VsbFRvUGl4ZWwoYywgcik7XG4gICAgICAgIHRoaXMuZHJvbmVUYXJnZXRYID0gcG9zLng7XG4gICAgICAgIHRoaXMuZHJvbmVUYXJnZXRZID0gcG9zLnk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU21vb3RoIGRyb25lIGludGVycG9sYXRpb25cbiAgICBjb25zdCBzcGVlZCA9IHRoaXMudXBncmFkZXMuZHJvbmVSYW5nZUxldmVsID49IDMgPyAxMyA6IDguNTtcbiAgICBjb25zdCBsZXJwID0gTWF0aC5taW4oMSwgZHRTZWMgKiBzcGVlZCk7XG4gICAgdGhpcy5kcm9uZVggKz0gKHRoaXMuZHJvbmVUYXJnZXRYIC0gdGhpcy5kcm9uZVgpICogbGVycDtcbiAgICB0aGlzLmRyb25lWSArPSAodGhpcy5kcm9uZVRhcmdldFkgLSB0aGlzLmRyb25lWSkgKiBsZXJwO1xuXG4gICAgY29uc3QgYm9iID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkICogNC41KSAqIDMuNTtcbiAgICB0aGlzLmRyb25lU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuZHJvbmVYLCB0aGlzLmRyb25lWSArIGJvYik7XG4gICAgdGhpcy5kcm9uZVNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyLjIpICogMC4wNCk7XG4gICAgdGhpcy5kcm9uZVNoYWRvdy5zZXRQb3NpdGlvbih0aGlzLmRyb25lWCArIDQsIHRoaXMuZHJvbmVZICsgdGhpcy50aWxlU2l6ZSAqIDAuMjQpO1xuXG4gICAgLy8gQW1iaWVudCB3ZXRsYW5kIGZpcmVmbGllc1xuICAgIGNvbnN0IHsgd2lkdGgsIGhlaWdodCB9ID0gdGhpcy5zY2FsZTtcbiAgICBmb3IgKGNvbnN0IGYgb2YgdGhpcy5maXJlZmxpZXMpIHtcbiAgICAgIGYuZG90LnggKz0gZi5zcGVlZFggKiBkdFNlYztcbiAgICAgIGYuZG90LnkgKz0gZi5zcGVlZFkgKiBkdFNlYztcbiAgICAgIGYuZG90LmFscGhhID0gMC4yNSArIDAuMzUgKiAoMC41ICsgMC41ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi40ICsgZi5waGFzZSkpO1xuICAgICAgaWYgKGYuZG90LnggPCAwKSBmLmRvdC54ID0gd2lkdGg7XG4gICAgICBpZiAoZi5kb3QueCA+IHdpZHRoKSBmLmRvdC54ID0gMDtcbiAgICAgIGlmIChmLmRvdC55IDwgMCkgZi5kb3QueSA9IGhlaWdodDtcbiAgICAgIGlmIChmLmRvdC55ID4gaGVpZ2h0KSBmLmRvdC55ID0gMDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdFNlYyA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltKGR0U2VjKTtcbiAgfVxufVxuIiwgImltcG9ydCB0eXBlIHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi4vYXVkaW8nO1xuaW1wb3J0IHsgY29tcHV0ZVNhbXBsZVN0YXRzIH0gZnJvbSAnLi4vZGF0YS9yb3VuZHMnO1xuaW1wb3J0IHR5cGUge1xuICBDb25zZXJ2YXRpb25RdWVzdGlvbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFJlc2VydmVEYXRhLFxuICBSb3VuZFNjb3JlQnJlYWtkb3duLFxuICBVcGdyYWRlU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBPdmVybGF5Q2FsbGJhY2tzIHtcbiAgb25TdGFydEdhbWU6ICgpID0+IHZvaWQ7XG4gIG9uUmFuZG9taXplQ29vcmQ6ICgpID0+IHZvaWQ7XG4gIG9uRHJvcFF1YWRyYXQ6ICgpID0+IHZvaWQ7XG4gIG9uU3VibWl0U2NhbGluZzogKHJlc2VydmVJZDogJ0EnIHwgJ0InLCBlc3RpbWF0ZTogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkNvbnRpbnVlQWZ0ZXJTY2FsaW5nOiAocmVzZXJ2ZUlkOiAnQScgfCAnQicpID0+IHZvaWQ7XG4gIG9uQW5zd2VyQ29uc2VydmF0aW9uOiAoY2hvaWNlSWQ6IHN0cmluZykgPT4gdm9pZDtcbiAgb25Db250aW51ZUFmdGVyRG90UGxvdDogKCkgPT4gdm9pZDtcbiAgb25CdXlVcGdyYWRlOiAodXBncmFkZTogJ3JhbmdlJyB8ICdiaWFzJyB8ICd3aWRlJykgPT4gdm9pZDtcbiAgb25OZXh0Um91bmQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVzdGFydEdhbWU6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBPdmVybGF5VUkge1xuICBwcml2YXRlIGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXI7XG4gIHByaXZhdGUgY2I6IE92ZXJsYXlDYWxsYmFja3M7XG5cbiAgcHJpdmF0ZSB0aXRsZVNjcmVlbjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVG9wOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCb3R0b206IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRvYXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbFJvb3Q6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgaHVkUm91bmQ6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFJlc2VydmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFF1YWRyYXRzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRCaWFzOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRHcmFudHM6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ0bk11dGU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkhlbHA6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SYW5kb21pemU6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkRyb3A6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGRvY2tDb29yZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZG9ja0hpbnQ6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdG9hc3RUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaXNUb3VjaCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXIsIGNhbGxiYWNrczogT3ZlcmxheUNhbGxiYWNrcykge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmNiID0gY2FsbGJhY2tzO1xuICAgIHRoaXMuaXNUb3VjaCA9IHR5cGVvZiB3aW5kb3cgIT09ICd1bmRlZmluZWQnICYmIHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcblxuICAgIHRoaXMudGl0bGVTY3JlZW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtc2NyZWVuJykhO1xuICAgIHRoaXMuaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gICAgdGhpcy5odWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgICB0aGlzLmh1ZFRvYXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b2FzdCcpITtcbiAgICB0aGlzLm1vZGFsUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtb2RhbC1yb290JykhO1xuXG4gICAgdGhpcy5odWRSb3VuZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcm91bmQnKSE7XG4gICAgdGhpcy5odWRSZXNlcnZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yZXNlcnZlJykhO1xuICAgIHRoaXMuaHVkUXVhZHJhdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXF1YWRyYXRzJykhO1xuICAgIHRoaXMuaHVkQmlhcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYmlhcycpITtcbiAgICB0aGlzLmh1ZEdyYW50cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtZ3JhbnRzJykhO1xuICAgIHRoaXMuYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuSGVscCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0LWdhbWUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blJhbmRvbWl6ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmFuZG9taXplJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Ecm9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1kcm9wJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5kb2NrQ29vcmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZG9jay1jb29yZCcpITtcbiAgICB0aGlzLmRvY2tIaW50ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvY2staGludCcpITtcblxuICAgIHRoaXMuYmluZFN0YXRpY0NvbnRyb2xzKCk7XG4gICAgdGhpcy51cGRhdGVNdXRlTGFiZWwoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFN0YXRpY0NvbnRyb2xzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SYW5kb21pemUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vblJhbmRvbWl6ZUNvb3JkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkRyb3AuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vbkRyb3BRdWFkcmF0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkhlbHAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5zaG93SGVscE1vZGFsKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU11dGVMYWJlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdTRlggT2ZmJyA6ICdTRlggT24nO1xuICB9XG5cbiAgcHVibGljIHNob3dUaXRsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnRpdGxlU2NyZWVuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaGlkZU1vZGFsKCk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0dhbWVwbGF5SHVkKHNob3dEb2NrOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZVNjcmVlbi5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICBpZiAoc2hvd0RvY2spIHtcbiAgICAgIHRoaXMuaHVkQm90dG9tLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlSHVkKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCwgcmVzZXJ2ZU5hbWU6IHN0cmluZywgY2VsbERlc2M6IHN0cmluZywgY2FuRHJvcDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaHVkUm91bmQudGV4dENvbnRlbnQgPSBgJHtzbmFwc2hvdC5yb3VuZE51bWJlcn0gLyAke3NuYXBzaG90LnRvdGFsUm91bmRzfWA7XG4gICAgdGhpcy5odWRSZXNlcnZlLnRleHRDb250ZW50ID0gcmVzZXJ2ZU5hbWU7XG4gICAgdGhpcy5odWRSZXNlcnZlLmNsYXNzTmFtZSA9IGBodWQtdmFsICR7c25hcHNob3QuYWN0aXZlUmVzZXJ2ZSA9PT0gJ0EnID8gJ2VtZXJhbGQnIDogJ3RlYWwnfWA7XG4gICAgdGhpcy5odWRRdWFkcmF0cy50ZXh0Q29udGVudCA9IGAke3NuYXBzaG90LnNhbXBsZXNDb2xsZWN0ZWR9IC8gJHtzbmFwc2hvdC5zYW1wbGVUYXJnZXR9YDtcblxuICAgIGlmIChzbmFwc2hvdC5iaWFzVHJhcHNIaXQgPT09IDApIHtcbiAgICAgIHRoaXMuaHVkQmlhcy50ZXh0Q29udGVudCA9ICcwIENsZWFuJztcbiAgICAgIHRoaXMuaHVkQmlhcy5jbGFzc05hbWUgPSAnaHVkLXZhbCBlbWVyYWxkJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5odWRCaWFzLnRleHRDb250ZW50ID0gYCR7c25hcHNob3QuYmlhc1RyYXBzSGl0fSBTa2V3ZWRgO1xuICAgICAgdGhpcy5odWRCaWFzLmNsYXNzTmFtZSA9ICdodWQtdmFsIGFtYmVyJztcbiAgICB9XG5cbiAgICB0aGlzLmh1ZEdyYW50cy50ZXh0Q29udGVudCA9IGAkJHtzbmFwc2hvdC5ncmFudHN9YDtcbiAgICB0aGlzLmRvY2tDb29yZC50ZXh0Q29udGVudCA9IGBEcm9uZSBhdCAke3NuYXBzaG90LnBsYXllci5jb29yZH0gXHUwMEI3ICR7Y2VsbERlc2N9YDtcbiAgICB0aGlzLmRvY2tIaW50LnRleHRDb250ZW50ID0gdGhpcy5pc1RvdWNoXG4gICAgICA/ICdUYXAgYW55IHJlYWNoYWJsZSBpbnRlcmlvciBtYXJzaCB0aWxlIHRvIHNhbXBsZSwgb3IgdGFwIFJhbmRvbWl6ZSBDb29yZC4nXG4gICAgICA6ICdDbGljayBhIHRpbGUgb3IgdXNlIFdBU0QvQXJyb3dzICsgU3BhY2UgdG8gZHJvcCBhIHF1YWRyYXQgKFIgPSBSYW5kb21pemUpLiBBdm9pZCBzaG9yZWxpbmUgZG9ja3MhJztcbiAgICB0aGlzLmJ0bkRyb3AuZGlzYWJsZWQgPSAhY2FuRHJvcDtcbiAgfVxuXG4gIHB1YmxpYyBzaG93VG9hc3QobWVzc2FnZTogc3RyaW5nLCB2YXJpYW50OiAnaW5mbycgfCAnd2FybicgPSAnaW5mbycsIGR1cmF0aW9uTXMgPSAyNjAwKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgIH1cbiAgICB0aGlzLmh1ZFRvYXN0LnRleHRDb250ZW50ID0gbWVzc2FnZTtcbiAgICB0aGlzLmh1ZFRvYXN0LmNsYXNzTmFtZSA9IHZhcmlhbnQgPT09ICd3YXJuJyA/ICd3YXJuJyA6ICcnO1xuICAgIHRoaXMuaHVkVG9hc3QuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLmh1ZFRvYXN0LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIHB1YmxpYyBoaWRlTW9kYWwoKTogdm9pZCB7XG4gICAgdGhpcy5tb2RhbFJvb3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbFJvb3QuaW5uZXJIVE1MID0gJyc7XG4gIH1cblxuICBwdWJsaWMgc2hvd1NjYWxpbmdNb2RhbChyZXNlcnZlOiBSZXNlcnZlRGF0YSk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXRzID0gY29tcHV0ZVNhbXBsZVN0YXRzKHJlc2VydmUuc2FtcGxlcyk7XG4gICAgY29uc3Qgc2NhbGVkRXN0aW1hdGUgPSBNYXRoLnJvdW5kKHN0YXRzLm1lYW4gKiByZXNlcnZlLnRvdGFsUXVhZHJhdHMpO1xuICAgIGNvbnN0IGRlZmF1bHRTbGlkZXIgPSBNYXRoLm1heCg2MCwgTWF0aC5taW4oODAwLCBNYXRoLnJvdW5kKHNjYWxlZEVzdGltYXRlIC8gMTApICogMTApKTtcblxuICAgIGNvbnN0IGNoaXBzSHRtbCA9IHJlc2VydmUuc2FtcGxlc1xuICAgICAgLm1hcChcbiAgICAgICAgKHMpID0+XG4gICAgICAgICAgYDxkaXYgY2xhc3M9XCJzYW1wbGUtY2hpcCAke3MuaXNCaWFzVHJhcCA/ICdiaWFzZWQnIDogJyd9XCI+XG4gICAgICAgICAgICA8c3Ryb25nPiR7cy5jb29yZExhYmVsfTwvc3Ryb25nPjogJHtzLmZyb2dDb3VudH0gZnJvZ3Mke3MuaXNCaWFzVHJhcCA/ICcgKEJJQVMpJyA6ICcnfVxuICAgICAgICAgIDwvZGl2PmAsXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICB0aGlzLm1vZGFsUm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtaGVhZGVyXCI+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1raWNrZXJcIj5TdGVwIDIgXHUwMEI3IFByb3BvcnRpb25hbCBQb3B1bGF0aW9uIFNjYWxpbmc8L2Rpdj5cbiAgICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+JHtyZXNlcnZlLm5hbWV9IFx1MjAxNCBFc3RpbWF0ZSBUb3RhbCBGcm9nczwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzYW1wbGUtY2hpcHNcIj4ke2NoaXBzSHRtbH08L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiZm9ybXVsYS1ib3hcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1sYWJlbFwiPlNhbXBsZSBNZWFuIChGcm9ncyAvIFF1YWRyYXQpPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZm9ybXVsYS1lcVwiPiR7c3RhdHMuc3VtfSBmcm9ncyBcdTAwRjcgJHtzdGF0cy5jb3VudH0gcXVhZHJhdHMgPSA8c3BhbiBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQtYnJpZ2h0KVwiPiR7c3RhdHMubWVhbn08L3NwYW4+PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtbGFiZWxcIj5TY2FsZSBVcCBUbyBXaG9sZSBSZXNlcnZlPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZm9ybXVsYS1lcVwiPiR7c3RhdHMubWVhbn0gXHUwMEQ3ICR7cmVzZXJ2ZS50b3RhbFF1YWRyYXRzfSBxdWFkcmF0cyBcdTIyNDggPzwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLXBhbmVsXCIgaWQ9XCJzY2FsaW5nLWlucHV0LXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDsganVzdGlmeS1jb250ZW50OnNwYWNlLWJldHdlZW47IGFsaWduLWl0ZW1zOmNlbnRlcjsgZmxleC13cmFwOndyYXA7IGdhcDo4cHg7XCI+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxNHB4OyBjb2xvcjp2YXIoLS1jcmVhbSk7XCI+U2V0IHlvdXIgdG90YWwgZnJvZyBwb3B1bGF0aW9uIGVzdGltYXRlIGZvciA8c3Ryb25nPiR7cmVzZXJ2ZS5uYW1lfTwvc3Ryb25nPjo8L3NwYW4+XG4gICAgICAgICAgICA8ZGl2IHN0eWxlPVwiZGlzcGxheTpmbGV4OyBnYXA6NnB4O1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnkgYnRuLXNtYWxsXCIgaWQ9XCJidG4tc3RlcC1taW51c1wiPi0yMDwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnkgYnRuLXNtYWxsXCIgaWQ9XCJidG4tc3RlcC1wbHVzXCI+KzIwPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic2xpZGVyLXJvd1wiPlxuICAgICAgICAgICAgPGlucHV0IHR5cGU9XCJyYW5nZVwiIGlkPVwic2NhbGUtc2xpZGVyXCIgbWluPVwiNjBcIiBtYXg9XCI4MDBcIiBzdGVwPVwiNVwiIHZhbHVlPVwiJHtkZWZhdWx0U2xpZGVyfVwiIC8+XG4gICAgICAgICAgICA8aW5wdXQgdHlwZT1cIm51bWJlclwiIGlkPVwic2NhbGUtbnVtYmVyXCIgY2xhc3M9XCJudW0taW5wdXRcIiBtaW49XCI2MFwiIG1heD1cIjk2MFwiIHZhbHVlPVwiJHtkZWZhdWx0U2xpZGVyfVwiIC8+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgaWQ9XCJzY2FsaW5nLWZlZWRiYWNrXCIgY2xhc3M9XCJoaWRkZW5cIj48L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXN1Ym1pdC1zY2FsZVwiPkxvY2sgSW4gRXN0aW1hdGU8L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1hbWJlciBoaWRkZW5cIiBpZD1cImJ0bi1jb250aW51ZS1zY2FsZVwiPkNvbnRpbnVlIFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG5cbiAgICB0aGlzLm1vZGFsUm9vdC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGNvbnN0IHNsaWRlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzY2FsZS1zbGlkZXInKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICAgIGNvbnN0IG51bUlucHV0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYWxlLW51bWJlcicpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gICAgY29uc3QgYnRuTWludXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0ZXAtbWludXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBidG5QbHVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zdGVwLXBsdXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICBjb25zdCBidG5TdWJtaXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN1Ym1pdC1zY2FsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIGNvbnN0IGJ0bkNvbnRpbnVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jb250aW51ZS1zY2FsZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgY29uc3Qgc3luY1ZhbHVlID0gKHZhbDogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoNjAsIE1hdGgubWluKDk2MCwgTWF0aC5yb3VuZCh2YWwpKSk7XG4gICAgICBzbGlkZXIudmFsdWUgPSBTdHJpbmcoTWF0aC5taW4oODAwLCBjbGFtcGVkKSk7XG4gICAgICBudW1JbnB1dC52YWx1ZSA9IFN0cmluZyhjbGFtcGVkKTtcbiAgICB9O1xuXG4gICAgc2xpZGVyLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4gc3luY1ZhbHVlKE51bWJlcihzbGlkZXIudmFsdWUpKSk7XG4gICAgbnVtSW5wdXQuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiBzeW5jVmFsdWUoTnVtYmVyKG51bUlucHV0LnZhbHVlKSB8fCA2MCkpO1xuICAgIGJ0bk1pbnVzLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHN5bmNWYWx1ZShOdW1iZXIobnVtSW5wdXQudmFsdWUpIC0gMjApO1xuICAgIH0pO1xuICAgIGJ0blBsdXMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgc3luY1ZhbHVlKE51bWJlcihudW1JbnB1dC52YWx1ZSkgKyAyMCk7XG4gICAgfSk7XG5cbiAgICBidG5TdWJtaXQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBlc3RpbWF0ZSA9IE51bWJlcihudW1JbnB1dC52YWx1ZSkgfHwgc2NhbGVkRXN0aW1hdGU7XG4gICAgICB0aGlzLmNiLm9uU3VibWl0U2NhbGluZyhyZXNlcnZlLmlkLCBlc3RpbWF0ZSk7XG5cbiAgICAgIGNvbnN0IGVyclBjdCA9IE1hdGgucm91bmQoKE1hdGguYWJzKGVzdGltYXRlIC0gcmVzZXJ2ZS50cnVlUG9wdWxhdGlvbikgLyBNYXRoLm1heCgxLCByZXNlcnZlLnRydWVQb3B1bGF0aW9uKSkgKiAxMDApO1xuICAgICAgY29uc3QgYWNjdXJhY3lQY3QgPSBNYXRoLm1heCgwLCAxMDAgLSBlcnJQY3QpO1xuICAgICAgY29uc3QgaXNHb29kID0gYWNjdXJhY3lQY3QgPj0gODI7XG5cbiAgICAgIGNvbnN0IGZiID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NjYWxpbmctZmVlZGJhY2snKSE7XG4gICAgICBmYi5jbGFzc05hbWUgPSBgZmVlZGJhY2stYm94ICR7aXNHb29kID8gJycgOiAnd2Fybid9YDtcbiAgICAgIGZiLmlubmVySFRNTCA9IGBcbiAgICAgICAgPHN0cm9uZz5Fc3RpbWF0ZSBMb2NrZWQ6ICR7ZXN0aW1hdGV9IGZyb2dzPC9zdHJvbmc+IFx1MDBCNyA8c3Ryb25nPlRydWUgUmVzZXJ2ZSBQb3B1bGF0aW9uOiAke3Jlc2VydmUudHJ1ZVBvcHVsYXRpb259IGZyb2dzPC9zdHJvbmc+XG4gICAgICAgIDxici8+XG4gICAgICAgIEZvcm11bGEgY2hlY2s6IDxjb2RlPiR7c3RhdHMubWVhbn0gXHUwMEQ3ICR7cmVzZXJ2ZS50b3RhbFF1YWRyYXRzfSA9ICR7c2NhbGVkRXN0aW1hdGV9PC9jb2RlPiBcdTAwQjcgQWNjdXJhY3k6IDxzdHJvbmc+JHthY2N1cmFjeVBjdH0lPC9zdHJvbmc+XG4gICAgICAgICR7XG4gICAgICAgICAgc3RhdHMuYmlhc0NvdW50ID4gMFxuICAgICAgICAgICAgPyBgPGJyLz48c3BhbiBzdHlsZT1cImNvbG9yOiNmZGU2OGE7XCI+Q29udmVuaWVuY2UtQmlhcyBOb3RlOiAke3N0YXRzLmJpYXNDb3VudH0gc2hvcmVsaW5lIGRvY2sgc2FtcGxlKHMpIGluZmxhdGVkIHlvdXIgc2FtcGxlIG1lYW4gYWJvdmUgdGhlIHRydWUgaW50ZXJpb3IgbWVhbiAoJHtyZXNlcnZlLnRydWVNZWFufSkuPC9zcGFuPmBcbiAgICAgICAgICAgIDogYDxici8+PHNwYW4gc3R5bGU9XCJjb2xvcjojYTdmM2QwO1wiPkNsZWFuIHJhbmRvbSBzYW1wbGUhIFVuYmlhc2VkIGludGVyaW9yIHF1YWRyYXRzIGdhdmUgYSByZWxpYWJsZSBwb3B1bGF0aW9uIGVzdGltYXRlLjwvc3Bhbj5gXG4gICAgICAgIH1cbiAgICAgIGA7XG5cbiAgICAgIHNsaWRlci5kaXNhYmxlZCA9IHRydWU7XG4gICAgICBudW1JbnB1dC5kaXNhYmxlZCA9IHRydWU7XG4gICAgICBidG5NaW51cy5kaXNhYmxlZCA9IHRydWU7XG4gICAgICBidG5QbHVzLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIGJ0blN1Ym1pdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGJ0bkNvbnRpbnVlLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgYnRuQ29udGludWUudGV4dENvbnRlbnQgPSByZXNlcnZlLmlkID09PSAnQScgPyAnU3VydmV5IFJlc2VydmUgQiBcdTIxOTInIDogJ0NvbXBhcmUgRG90IFBsb3RzIFx1MjE5Mic7XG4gICAgfSk7XG5cbiAgICBidG5Db250aW51ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uQ29udGludWVBZnRlclNjYWxpbmcocmVzZXJ2ZS5pZCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0RvdFBsb3RNb2RhbChcbiAgICByZXNlcnZlQTogUmVzZXJ2ZURhdGEsXG4gICAgcmVzZXJ2ZUI6IFJlc2VydmVEYXRhLFxuICAgIHF1ZXN0aW9uOiBDb25zZXJ2YXRpb25RdWVzdGlvbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3Qgc3RhdHNBID0gY29tcHV0ZVNhbXBsZVN0YXRzKHJlc2VydmVBLnNhbXBsZXMpO1xuICAgIGNvbnN0IHN0YXRzQiA9IGNvbXB1dGVTYW1wbGVTdGF0cyhyZXNlcnZlQi5zYW1wbGVzKTtcbiAgICBjb25zdCBtYXhWYWwgPSBNYXRoLm1heCgxMiwgc3RhdHNBLm1heCArIDEsIHN0YXRzQi5tYXggKyAxKTtcbiAgICBjb25zdCBzdmdIdG1sID0gdGhpcy5idWlsZERvdFBsb3RTdmcocmVzZXJ2ZUEsIHJlc2VydmVCLCBzdGF0c0EsIHN0YXRzQiwgbWF4VmFsKTtcblxuICAgIGNvbnN0IGNob2ljZXNIdG1sID0gcXVlc3Rpb24uY2hvaWNlc1xuICAgICAgLm1hcChcbiAgICAgICAgKGMpID0+IGA8YnV0dG9uIGNsYXNzPVwiY2hvaWNlLWJ0blwiIGRhdGEtY2hvaWNlPVwiJHtjLmlkfVwiPiR7Yy5sYWJlbH08L2J1dHRvbj5gLFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgdGhpcy5tb2RhbFJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWhlYWRlclwiPlxuICAgICAgICAgIDxkaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwta2lja2VyXCI+U3RlcCAzIFx1MDBCNyAke3F1ZXN0aW9uLmZvY3VzTGFiZWx9PC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPlJlc2VydmUgRG90IFBsb3QgQ29tcGFyaXNvbjwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJkb3RwbG90LXdyYXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZG90cGxvdC1sZWdlbmRcIj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGdhcDoxMnB4OyBmbGV4LXdyYXA6d3JhcDtcIj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsZWdlbmQtaXRlbVwiPjxzcGFuIGNsYXNzPVwibGVnZW5kLWRvdFwiIHN0eWxlPVwiYmFja2dyb3VuZDojMzRkMzk5O1wiPjwvc3Bhbj4ke3Jlc2VydmVBLm5hbWV9PC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImxlZ2VuZC1pdGVtXCI+PHNwYW4gY2xhc3M9XCJsZWdlbmQtZG90XCIgc3R5bGU9XCJiYWNrZ3JvdW5kOiMzOGJkZjg7XCI+PC9zcGFuPiR7cmVzZXJ2ZUIubmFtZX08L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJkaXNwbGF5OmZsZXg7IGdhcDoxMnB4OyBmbGV4LXdyYXA6d3JhcDsgZm9udC1zaXplOjEycHg7XCI+XG4gICAgICAgICAgICAgIDxzcGFuPlx1MjUwNiBEYXNoZWQgPSBNZWFuPC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5cdTI1QzYgRGlhbW9uZCA9IE1lZGlhbjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4+XHUyNTAxIEJhciA9IElRUiBTcHJlYWQ8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke3N2Z0h0bWx9XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0cy1ncmlkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtY2FyZFwiIHN0eWxlPVwiYm9yZGVyLWNvbG9yOiByZ2JhKDUyLCAyMTEsIDE1MywgMC40NSk7XCI+XG4gICAgICAgICAgICA8aDQgc3R5bGU9XCJjb2xvcjojNmVlN2I3O1wiPiR7cmVzZXJ2ZUEubmFtZX08L2g0PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtbWV0cmljc1wiPlxuICAgICAgICAgICAgICA8c3Bhbj5NZWFuOiA8c3Ryb25nPiR7c3RhdHNBLm1lYW59PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5NZWRpYW46IDxzdHJvbmc+JHtzdGF0c0EubWVkaWFufTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4+UmFuZ2U6IDxzdHJvbmc+JHtzdGF0c0EucmFuZ2V9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5JUVI6IDxzdHJvbmc+JHtzdGF0c0EuaXFyfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNhcmRcIiBzdHlsZT1cImJvcmRlci1jb2xvcjogcmdiYSg1NiwgMTg5LCAyNDgsIDAuNDUpO1wiPlxuICAgICAgICAgICAgPGg0IHN0eWxlPVwiY29sb3I6IzdkZDNmYztcIj4ke3Jlc2VydmVCLm5hbWV9PC9oND5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LW1ldHJpY3NcIj5cbiAgICAgICAgICAgICAgPHNwYW4+TWVhbjogPHN0cm9uZz4ke3N0YXRzQi5tZWFufTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4+TWVkaWFuOiA8c3Ryb25nPiR7c3RhdHNCLm1lZGlhbn08L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuPlJhbmdlOiA8c3Ryb25nPiR7c3RhdHNCLnJhbmdlfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4+SVFSOiA8c3Ryb25nPiR7c3RhdHNCLmlxcn08L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInF1ZXN0aW9uLWJveFwiPlxuICAgICAgICAgIDxwIGNsYXNzPVwicXVlc3Rpb24tcHJvbXB0XCI+JHtxdWVzdGlvbi5wcm9tcHR9PC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaG9pY2UtbGlzdFwiIGlkPVwiY29uc2VydmF0aW9uLWNob2ljZXNcIj4ke2Nob2ljZXNIdG1sfTwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGlkPVwiZG90cGxvdC1mZWVkYmFja1wiIGNsYXNzPVwiaGlkZGVuXCI+PC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnkgaGlkZGVuXCIgaWQ9XCJidG4tZG90cGxvdC1uZXh0XCI+VmlldyBGaWVsZCBHcmFudHMgJmFtcDsgVXBncmFkZXMgXHUyMTkyPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgY29uc3QgYnV0dG9ucyA9IEFycmF5LmZyb20oXG4gICAgICB0aGlzLm1vZGFsUm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignI2NvbnNlcnZhdGlvbi1jaG9pY2VzIC5jaG9pY2UtYnRuJyksXG4gICAgKTtcbiAgICBjb25zdCBmZWVkYmFja0VsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2RvdHBsb3QtZmVlZGJhY2snKSE7XG4gICAgY29uc3QgYnRuTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tZG90cGxvdC1uZXh0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICBidXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjaG9zZW5JZCA9IGJ0bi5kYXRhc2V0LmNob2ljZSE7XG4gICAgICAgIGNvbnN0IGlzQ29ycmVjdCA9IGNob3NlbklkID09PSBxdWVzdGlvbi5jb3JyZWN0Q2hvaWNlSWQ7XG4gICAgICAgIHRoaXMuY2Iub25BbnN3ZXJDb25zZXJ2YXRpb24oY2hvc2VuSWQpO1xuXG4gICAgICAgIGJ1dHRvbnMuZm9yRWFjaCgoYikgPT4ge1xuICAgICAgICAgIGIuZGlzYWJsZWQgPSB0cnVlO1xuICAgICAgICAgIGlmIChiLmRhdGFzZXQuY2hvaWNlID09PSBxdWVzdGlvbi5jb3JyZWN0Q2hvaWNlSWQpIHtcbiAgICAgICAgICAgIGIuY2xhc3NMaXN0LmFkZCgnY29ycmVjdCcpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoYiA9PT0gYnRuICYmICFpc0NvcnJlY3QpIHtcbiAgICAgICAgICAgIGIuY2xhc3NMaXN0LmFkZCgnd3JvbmcnKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0pO1xuXG4gICAgICAgIGZlZWRiYWNrRWwuY2xhc3NOYW1lID0gYGZlZWRiYWNrLWJveCAke2lzQ29ycmVjdCA/ICcnIDogJ3dhcm4nfWA7XG4gICAgICAgIGZlZWRiYWNrRWwuaW5uZXJIVE1MID0gYFxuICAgICAgICAgIDxzdHJvbmc+JHtpc0NvcnJlY3QgPyAnRXZpZGVuY2UtQmFja2VkIENhbGwhICskMTIwIEdyYW50IEJvbnVzJyA6ICdSZXZpZXcgdGhlIERvdCBQbG90czonfTwvc3Ryb25nPlxuICAgICAgICAgIDxici8+JHtxdWVzdGlvbi5leHBsYW5hdGlvbn1cbiAgICAgICAgYDtcbiAgICAgICAgYnRuTmV4dC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgYnRuTmV4dC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmNiLm9uQ29udGludWVBZnRlckRvdFBsb3QoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGREb3RQbG90U3ZnKFxuICAgIHJlc2VydmVBOiBSZXNlcnZlRGF0YSxcbiAgICByZXNlcnZlQjogUmVzZXJ2ZURhdGEsXG4gICAgc3RhdHNBOiBSZXR1cm5UeXBlPHR5cGVvZiBjb21wdXRlU2FtcGxlU3RhdHM+LFxuICAgIHN0YXRzQjogUmV0dXJuVHlwZTx0eXBlb2YgY29tcHV0ZVNhbXBsZVN0YXRzPixcbiAgICBtYXhWYWw6IG51bWJlcixcbiAgKTogc3RyaW5nIHtcbiAgICBjb25zdCBXID0gNjQwO1xuICAgIGNvbnN0IEggPSAyMDA7XG4gICAgY29uc3QgcGFkTCA9IDM0O1xuICAgIGNvbnN0IHBhZFIgPSAyNDtcbiAgICBjb25zdCBwbG90VyA9IFcgLSBwYWRMIC0gcGFkUjtcbiAgICBjb25zdCB4T2YgPSAodmFsOiBudW1iZXIpID0+IHBhZEwgKyAodmFsIC8gbWF4VmFsKSAqIHBsb3RXO1xuXG4gICAgY29uc3QgYXhpc1lfQSA9IDc0O1xuICAgIGNvbnN0IGF4aXNZX0IgPSAxNjA7XG5cbiAgICBjb25zdCByZW5kZXJEb3RzID0gKHNhbXBsZXM6IFJlc2VydmVEYXRhWydzYW1wbGVzJ10sIGJhc2VZOiBudW1iZXIsIGNvbG9yOiBzdHJpbmcpID0+IHtcbiAgICAgIGNvbnN0IGNvdW50cyA9IG5ldyBNYXA8bnVtYmVyLCBudW1iZXI+KCk7XG4gICAgICByZXR1cm4gc2FtcGxlc1xuICAgICAgICAubWFwKChzKSA9PiB7XG4gICAgICAgICAgY29uc3Qgc3RhY2sgPSBjb3VudHMuZ2V0KHMuZnJvZ0NvdW50KSA/PyAwO1xuICAgICAgICAgIGNvdW50cy5zZXQocy5mcm9nQ291bnQsIHN0YWNrICsgMSk7XG4gICAgICAgICAgY29uc3QgY3ggPSB4T2Yocy5mcm9nQ291bnQpO1xuICAgICAgICAgIGNvbnN0IGN5ID0gYmFzZVkgLSAxMiAtIHN0YWNrICogMTU7XG4gICAgICAgICAgY29uc3Qgc3Ryb2tlID0gcy5pc0JpYXNUcmFwID8gJyNmYmJmMjQnIDogJyMwNDIxMWInO1xuICAgICAgICAgIGNvbnN0IHN3ID0gcy5pc0JpYXNUcmFwID8gMi41IDogMS41O1xuICAgICAgICAgIHJldHVybiBgPGNpcmNsZSBjeD1cIiR7Y3gudG9GaXhlZCgxKX1cIiBjeT1cIiR7Y3kudG9GaXhlZCgxKX1cIiByPVwiNi4yXCIgZmlsbD1cIiR7Y29sb3J9XCIgc3Ryb2tlPVwiJHtzdHJva2V9XCIgc3Ryb2tlLXdpZHRoPVwiJHtzd31cIiAvPmA7XG4gICAgICAgIH0pXG4gICAgICAgIC5qb2luKCcnKTtcbiAgICB9O1xuXG4gICAgY29uc3QgcmVuZGVyTWFya2VycyA9IChcbiAgICAgIHN0YXRzOiBSZXR1cm5UeXBlPHR5cGVvZiBjb21wdXRlU2FtcGxlU3RhdHM+LFxuICAgICAgYmFzZVk6IG51bWJlcixcbiAgICAgIGNvbG9yOiBzdHJpbmcsXG4gICAgKSA9PiB7XG4gICAgICBjb25zdCBtZWFuWCA9IHhPZihzdGF0cy5tZWFuKTtcbiAgICAgIGNvbnN0IG1lZFggPSB4T2Yoc3RhdHMubWVkaWFuKTtcbiAgICAgIGNvbnN0IHExWCA9IHhPZihzdGF0cy5xMSk7XG4gICAgICBjb25zdCBxM1ggPSB4T2Yoc3RhdHMucTMpO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgPGxpbmUgeDE9XCIke3ExWC50b0ZpeGVkKDEpfVwiIHkxPVwiJHtiYXNlWSArIDh9XCIgeDI9XCIke3EzWC50b0ZpeGVkKDEpfVwiIHkyPVwiJHtiYXNlWSArIDh9XCIgc3Ryb2tlPVwiJHtjb2xvcn1cIiBzdHJva2Utd2lkdGg9XCI0XCIgc3Ryb2tlLWxpbmVjYXA9XCJyb3VuZFwiIG9wYWNpdHk9XCIwLjg1XCIgLz5cbiAgICAgICAgPGxpbmUgeDE9XCIke21lYW5YLnRvRml4ZWQoMSl9XCIgeTE9XCIke2Jhc2VZIC0gNTZ9XCIgeDI9XCIke21lYW5YLnRvRml4ZWQoMSl9XCIgeTI9XCIke2Jhc2VZICsgNH1cIiBzdHJva2U9XCIke2NvbG9yfVwiIHN0cm9rZS13aWR0aD1cIjJcIiBzdHJva2UtZGFzaGFycmF5PVwiNCAzXCIgLz5cbiAgICAgICAgPHBvbHlnb24gcG9pbnRzPVwiJHttZWRYLnRvRml4ZWQoMSl9LCR7YmFzZVkgLSA1fSAkeyhtZWRYICsgNSkudG9GaXhlZCgxKX0sJHtiYXNlWX0gJHttZWRYLnRvRml4ZWQoMSl9LCR7YmFzZVkgKyA1fSAkeyhtZWRYIC0gNSkudG9GaXhlZCgxKX0sJHtiYXNlWX1cIiBmaWxsPVwiI2ZlZjA4YVwiIHN0cm9rZT1cIiMwNDIxMWJcIiBzdHJva2Utd2lkdGg9XCIxXCIgLz5cbiAgICAgIGA7XG4gICAgfTtcblxuICAgIGxldCB0aWNrcyA9ICcnO1xuICAgIGZvciAobGV0IHYgPSAwOyB2IDw9IG1heFZhbDsgdisrKSB7XG4gICAgICBjb25zdCB4ID0geE9mKHYpLnRvRml4ZWQoMSk7XG4gICAgICB0aWNrcyArPSBgXG4gICAgICAgIDxsaW5lIHgxPVwiJHt4fVwiIHkxPVwiJHtheGlzWV9BfVwiIHgyPVwiJHt4fVwiIHkyPVwiJHtheGlzWV9BICsgNH1cIiBzdHJva2U9XCIjNGI3YjgyXCIgc3Ryb2tlLXdpZHRoPVwiMVwiIC8+XG4gICAgICAgIDxsaW5lIHgxPVwiJHt4fVwiIHkxPVwiJHtheGlzWV9CfVwiIHgyPVwiJHt4fVwiIHkyPVwiJHtheGlzWV9CICsgNX1cIiBzdHJva2U9XCIjNjQ5YWEyXCIgc3Ryb2tlLXdpZHRoPVwiMVwiIC8+XG4gICAgICAgIDx0ZXh0IHg9XCIke3h9XCIgeT1cIiR7YXhpc1lfQiArIDIyfVwiIGZpbGw9XCIjYTdjOWMzXCIgZm9udC1zaXplPVwiMTFcIiB0ZXh0LWFuY2hvcj1cIm1pZGRsZVwiIGZvbnQtZmFtaWx5PVwiVmFyZWxhUm91bmQsIHNhbnMtc2VyaWZcIj4ke3Z9PC90ZXh0PlxuICAgICAgYDtcbiAgICB9XG5cbiAgICByZXR1cm4gYFxuICAgICAgPHN2ZyB2aWV3Qm94PVwiMCAwICR7V30gJHtIfVwiIHdpZHRoPVwiMTAwJVwiIHN0eWxlPVwiZGlzcGxheTpibG9jazsgbWF4LWhlaWdodDoyMDVweDtcIj5cbiAgICAgICAgPHRleHQgeD1cIiR7cGFkTH1cIiB5PVwiMTZcIiBmaWxsPVwiIzZlZTdiN1wiIGZvbnQtc2l6ZT1cIjEyXCIgZm9udC13ZWlnaHQ9XCJib2xkXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiPiR7cmVzZXJ2ZUEubmFtZS50b1VwcGVyQ2FzZSgpfTwvdGV4dD5cbiAgICAgICAgPGxpbmUgeDE9XCIke3BhZEx9XCIgeTE9XCIke2F4aXNZX0F9XCIgeDI9XCIke1cgLSBwYWRSfVwiIHkyPVwiJHtheGlzWV9BfVwiIHN0cm9rZT1cIiMzNTYxNjhcIiBzdHJva2Utd2lkdGg9XCIxLjVcIiAvPlxuICAgICAgICAke3JlbmRlck1hcmtlcnMoc3RhdHNBLCBheGlzWV9BLCAnIzM0ZDM5OScpfVxuICAgICAgICAke3JlbmRlckRvdHMocmVzZXJ2ZUEuc2FtcGxlcywgYXhpc1lfQSwgJyMzNGQzOTknKX1cblxuICAgICAgICA8dGV4dCB4PVwiJHtwYWRMfVwiIHk9XCIxMDJcIiBmaWxsPVwiIzdkZDNmY1wiIGZvbnQtc2l6ZT1cIjEyXCIgZm9udC13ZWlnaHQ9XCJib2xkXCIgZm9udC1mYW1pbHk9XCJDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZlwiPiR7cmVzZXJ2ZUIubmFtZS50b1VwcGVyQ2FzZSgpfTwvdGV4dD5cbiAgICAgICAgPGxpbmUgeDE9XCIke3BhZEx9XCIgeTE9XCIke2F4aXNZX0J9XCIgeDI9XCIke1cgLSBwYWRSfVwiIHkyPVwiJHtheGlzWV9CfVwiIHN0cm9rZT1cIiMzNTYxNjhcIiBzdHJva2Utd2lkdGg9XCIxLjVcIiAvPlxuICAgICAgICAke3JlbmRlck1hcmtlcnMoc3RhdHNCLCBheGlzWV9CLCAnIzM4YmRmOCcpfVxuICAgICAgICAke3JlbmRlckRvdHMocmVzZXJ2ZUIuc2FtcGxlcywgYXhpc1lfQiwgJyMzOGJkZjgnKX1cblxuICAgICAgICAke3RpY2tzfVxuICAgICAgICA8dGV4dCB4PVwiJHtXIC8gMn1cIiB5PVwiJHtIIC0gM31cIiBmaWxsPVwiIzhiYjRhZVwiIGZvbnQtc2l6ZT1cIjExXCIgdGV4dC1hbmNob3I9XCJtaWRkbGVcIiBmb250LWZhbWlseT1cIlZhcmVsYVJvdW5kLCBzYW5zLXNlcmlmXCI+RnJvZ3MgcGVyIFF1YWRyYXQ8L3RleHQ+XG4gICAgICA8L3N2Zz5cbiAgICBgO1xuICB9XG5cbiAgcHVibGljIHNob3dSb3VuZFN1bW1hcnlNb2RhbChcbiAgICBicmVha2Rvd246IFJvdW5kU2NvcmVCcmVha2Rvd24sXG4gICAgdG90YWxHcmFudHM6IG51bWJlcixcbiAgICB1cGdyYWRlczogVXBncmFkZVN0YXRlLFxuICAgIGlzRmluYWxSb3VuZDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgcmFuZ2VDb3N0ID0gdXBncmFkZXMuZHJvbmVSYW5nZUxldmVsID09PSAxID8gMTQwIDogMjAwO1xuICAgIGNvbnN0IHJhbmdlTWF4ZWQgPSB1cGdyYWRlcy5kcm9uZVJhbmdlTGV2ZWwgPj0gMztcbiAgICBjb25zdCBiaWFzQ29zdCA9IDEzMDtcbiAgICBjb25zdCB3aWRlQ29zdCA9IDE4MDtcblxuICAgIHRoaXMubW9kYWxSb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPk1pc3Npb24gJHticmVha2Rvd24ucm91bmROdW1iZXJ9IENvbXBsZXRlPC9kaXY+XG4gICAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPkZpZWxkIEdyYW50cyAmYW1wOyBEcm9uZSBVcGdyYWRlczwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCIgc3R5bGU9XCJwYWRkaW5nOjZweCAxMnB4O1wiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5BdmFpbGFibGUgR3JhbnRzPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWwgYW1iZXJcIj4kJHt0b3RhbEdyYW50c308L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInN0YXRzLWdyaWRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jYXJkXCI+XG4gICAgICAgICAgICA8aDQgc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkLWJyaWdodCk7XCI+U3VydmV5IEFjY3VyYWN5PC9oND5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTNweDsgY29sb3I6I2QxZmFlNTsgbGluZS1oZWlnaHQ6MS41O1wiPlxuICAgICAgICAgICAgICBSZXNlcnZlIEEgU2NhbGluZzogPHN0cm9uZz4rJHticmVha2Rvd24uc2NhbGluZ1Njb3JlQX0gcHRzPC9zdHJvbmc+PGJyLz5cbiAgICAgICAgICAgICAgUmVzZXJ2ZSBCIFNjYWxpbmc6IDxzdHJvbmc+KyR7YnJlYWtkb3duLnNjYWxpbmdTY29yZUJ9IHB0czwvc3Ryb25nPjxici8+XG4gICAgICAgICAgICAgIENvbnNlcnZhdGlvbiBDYWxsOiA8c3Ryb25nPiR7YnJlYWtkb3duLmNvbnNlcnZhdGlvbkNvcnJlY3QgPyBgKyR7YnJlYWtkb3duLmNvbnNlcnZhdGlvbkJvbnVzfSBwdHNgIDogJzAgcHRzJ308L3N0cm9uZz5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNhcmRcIj5cbiAgICAgICAgICAgIDxoNCBzdHlsZT1cImNvbG9yOnZhcigtLWFtYmVyKTtcIj5HcmFudCBQYXlvdXQ8L2g0PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4OyBjb2xvcjojZmVmM2M3OyBsaW5lLWhlaWdodDoxLjU7XCI+XG4gICAgICAgICAgICAgIEJpYXMgUGVuYWx0eTogPHN0cm9uZz4tJHticmVha2Rvd24uYmlhc1BlbmFsdHl9IHB0czwvc3Ryb25nPjxici8+XG4gICAgICAgICAgICAgIE1pc3Npb24gU2NvcmU6IDxzdHJvbmc+JHticmVha2Rvd24udG90YWxSb3VuZFNjb3JlfSBwdHM8L3N0cm9uZz48YnIvPlxuICAgICAgICAgICAgICBGaWVsZCBHcmFudHMgRWFybmVkOiA8c3Ryb25nIHN0eWxlPVwiY29sb3I6dmFyKC0tYW1iZXIpO1wiPiskJHticmVha2Rvd24uZ3JhbnRzRWFybmVkfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgICR7XG4gICAgICAgICAgIWlzRmluYWxSb3VuZFxuICAgICAgICAgICAgPyBgXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtZ3JpZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLXRpdGxlXCI+RXh0ZW5kZWQgRHJvbmUgUmFuZ2UgKEx2ICR7dXBncmFkZXMuZHJvbmVSYW5nZUxldmVsfS8zKTwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWRlc2NcIj5VbmxvY2sgZGVlcCBpbnRlcmlvciBSb3dzIDFcdTIwMTMyIGFuZCBib29zdCBkcm9uZSBmbGlnaHQgc3BlZWQgYWNyb3NzIHRoZSBtYXJzaC48L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXNlY29uZGFyeSBidG4tc21hbGxcIiBpZD1cImJ1eS1yYW5nZVwiICR7cmFuZ2VNYXhlZCB8fCB0b3RhbEdyYW50cyA8IHJhbmdlQ29zdCA/ICdkaXNhYmxlZCcgOiAnJ30+XG4gICAgICAgICAgICAgICAgJHtyYW5nZU1heGVkID8gJ01heGVkIE91dCcgOiBgVXBncmFkZSBcdTAwQjcgJCR7cmFuZ2VDb3N0fWB9XG4gICAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWNhcmRcIj5cbiAgICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS10aXRsZVwiPkJpYXMgRGV0ZWN0b3IgUGluZzwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLWRlc2NcIj5IaWdobGlnaHRzIGNvbnZlbmllbmNlLWJpYXMgc2hvcmVsaW5lIHRyYXBzIHdpdGggYW4gYW1iZXIgd2FybmluZyBwdWxzZSBiZWZvcmUgc2FtcGxpbmcuPC9kaXY+XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuIGJ0bi1zZWNvbmRhcnkgYnRuLXNtYWxsXCIgaWQ9XCJidXktYmlhc1wiICR7dXBncmFkZXMuYmlhc0RldGVjdG9yIHx8IHRvdGFsR3JhbnRzIDwgYmlhc0Nvc3QgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgICR7dXBncmFkZXMuYmlhc0RldGVjdG9yID8gJ0luc3RhbGxlZCcgOiBgSW5zdGFsbCBcdTAwQjcgJCR7Ymlhc0Nvc3R9YH1cbiAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInVwZ3JhZGUtY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ1cGdyYWRlLXRpdGxlXCI+V2lkZS1TY2FuIFN0YWJpbGl6ZXI8L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidXBncmFkZS1kZXNjXCI+QWRkcyArMSBib251cyBxdWFkcmF0IHNhbXBsZSBwZXIgcmVzZXJ2ZSAobGFyZ2VyIHNhbXBsZSA9IGhpZ2hlciBhY2N1cmFjeSkgJmFtcDsgZmFzdGVyIHNjYW5zLjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tc2Vjb25kYXJ5IGJ0bi1zbWFsbFwiIGlkPVwiYnV5LXdpZGVcIiAke3VwZ3JhZGVzLndpZGVTY2FuIHx8IHRvdGFsR3JhbnRzIDwgd2lkZUNvc3QgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgICAgICR7dXBncmFkZXMud2lkZVNjYW4gPyAnSW5zdGFsbGVkJyA6IGBJbnN0YWxsIFx1MDBCNyAkJHt3aWRlQ29zdH1gfVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICAgICAgICA6ICcnXG4gICAgICAgIH1cblxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtZm9vdGVyXCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLW5leHQtcm91bmRcIj5cbiAgICAgICAgICAgICR7aXNGaW5hbFJvdW5kID8gJ1ZpZXcgRmluYWwgRXhwZWRpdGlvbiBSZXBvcnQgXHUyMTkyJyA6IGBMYXVuY2ggTWlzc2lvbiAke2JyZWFrZG93bi5yb3VuZE51bWJlciArIDF9IFx1MjE5MmB9XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J1eS1yYW5nZScpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2Iub25CdXlVcGdyYWRlKCdyYW5nZScpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnV5LWJpYXMnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQnV5VXBncmFkZSgnYmlhcycpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnV5LXdpZGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmNiLm9uQnV5VXBncmFkZSgnd2lkZScpKTtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5leHQtcm91bmQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlDbGljaygpO1xuICAgICAgdGhpcy5jYi5vbk5leHRSb3VuZCgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dHYW1lT3Zlck1vZGFsKHRvdGFsU2NvcmU6IG51bWJlciwgYmVzdFNjb3JlOiBudW1iZXIsIHRvdGFsR3JhbnRzOiBudW1iZXIsIHRvdGFsQmlhczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcmFuayA9XG4gICAgICB0b3RhbFNjb3JlID49IDIxMDBcbiAgICAgICAgPyAnTGVhZCBXZXRsYW5kIEVjb2xvZ2lzdCdcbiAgICAgICAgOiB0b3RhbFNjb3JlID49IDE0NTBcbiAgICAgICAgICA/ICdTZW5pb3IgRmllbGQgQmlvbG9naXN0J1xuICAgICAgICAgIDogJ0p1bmlvciBNYXJzaCBTdXJ2ZXlvcic7XG5cbiAgICB0aGlzLm1vZGFsUm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiIHN0eWxlPVwidGV4dC1hbGlnbjpjZW50ZXI7XCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1iYWRnZVwiPkV4cGVkaXRpb24gQ29tcGxldGU8L2Rpdj5cbiAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIiBzdHlsZT1cImZvbnQtc2l6ZTozMHB4OyBtYXJnaW4tYm90dG9tOjhweDtcIj4ke3Jhbmt9PC9oMj5cbiAgICAgICAgPHAgc3R5bGU9XCJjb2xvcjp2YXIoLS1tdXRlZCk7IG1hcmdpbjowIDAgMTZweDtcIj5cbiAgICAgICAgICBZb3UgY29tcGxldGVkIGFsbCAzIHdldGxhbmQgc3VydmV5cyB1c2luZyB1bmJpYXNlZCByYW5kb20gc2FtcGxpbmcsIHByb3BvcnRpb25hbCBzY2FsaW5nLCBhbmQgZG90LXBsb3QgYW5hbHlzaXMuXG4gICAgICAgIDwvcD5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdHMtZ3JpZFwiIHN0eWxlPVwidGV4dC1hbGlnbjpsZWZ0O1wiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWNhcmRcIj5cbiAgICAgICAgICAgIDxoNCBzdHlsZT1cImNvbG9yOnZhcigtLWVtZXJhbGQtYnJpZ2h0KTtcIj5FeHBlZGl0aW9uIFNjb3JlPC9oND5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MjRweDsgZm9udC1mYW1pbHk6dmFyKC0tZm9udC1kaXNwbGF5KTtcIj4ke3RvdGFsU2NvcmV9IHB0czwvZGl2PlxuICAgICAgICAgICAgPGRpdiBzdHlsZT1cImZvbnQtc2l6ZToxMnB4OyBjb2xvcjp2YXIoLS1tdXRlZCk7XCI+QmVzdCBSZWNvcmQ6ICR7YmVzdFNjb3JlfSBwdHM8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1jYXJkXCI+XG4gICAgICAgICAgICA8aDQgc3R5bGU9XCJjb2xvcjp2YXIoLS1hbWJlcik7XCI+RmllbGQgUmVjb3JkPC9oND5cbiAgICAgICAgICAgIDxkaXYgc3R5bGU9XCJmb250LXNpemU6MTRweDsgY29sb3I6I2ZlZjNjNzsgbGluZS1oZWlnaHQ6MS41O1wiPlxuICAgICAgICAgICAgICBSZW1haW5pbmcgR3JhbnRzOiA8c3Ryb25nPiQke3RvdGFsR3JhbnRzfTwvc3Ryb25nPjxici8+XG4gICAgICAgICAgICAgIFRvdGFsIEJpYXMgVHJhcHMgSGl0OiA8c3Ryb25nPiR7dG90YWxCaWFzfTwvc3Ryb25nPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1mb290ZXJcIiBzdHlsZT1cImp1c3RpZnktY29udGVudDpjZW50ZXI7XCI+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0biBidG4tcHJpbWFyeVwiIGlkPVwiYnRuLXJlc3RhcnQtZXhwZWRpdGlvblwiPlN0YXJ0IE5ldyBFeHBlZGl0aW9uPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcblxuICAgIHRoaXMubW9kYWxSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydC1leHBlZGl0aW9uJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuY2Iub25SZXN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHNob3dIZWxwTW9kYWwoKTogdm9pZCB7XG4gICAgLy8gT25seSBvcGVuIGhlbHAgaWYgbm8gb3RoZXIgZ2FtZXBsYXkgbW9kYWwgaXMgYmxvY2tpbmdcbiAgICBpZiAoIXRoaXMubW9kYWxSb290LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHJldHVybjtcblxuICAgIHRoaXMubW9kYWxSb290LmlubmVySFRNTCA9IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1oZWFkZXJcIj5cbiAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWtpY2tlclwiPkVjb2xvZ2lzdCBGaWVsZCBHdWlkZTwvZGl2PlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5Ib3cgdG8gUnVuIGFuIFVuYmlhc2VkIFN1cnZleTwvaDI+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IHN0eWxlPVwiZm9udC1zaXplOjE0cHg7IGxpbmUtaGVpZ2h0OjEuNTU7IGNvbG9yOiNkMWZhZTU7IG1hcmdpbi1ib3R0b206MTZweDtcIj5cbiAgICAgICAgICA8cD48c3Ryb25nPjEuIEF2b2lkIENvbnZlbmllbmNlIEJpYXM6PC9zdHJvbmc+IFdvb2RlbiBzaG9yZWxpbmUgYm9hcmR3YWxrcyBhcmUgZWFzeSB0byByZWFjaCwgYnV0IGZyb2dzIGNsdXN0ZXIgbmVhciB0aGUgZG9ja3MuIFNhbXBsaW5nIGJvYXJkd2FsayB0aWxlcyBpbmZsYXRlcyB5b3VyIG1lYW4gYW5kIGh1cnRzIGFjY3VyYWN5LjwvcD5cbiAgICAgICAgICA8cD48c3Ryb25nPjIuIFJhbmRvbSBJbnRlcmlvciBRdWFkcmF0czo8L3N0cm9uZz4gVGFwIGludGVyaW9yIG1hcnNoIGNlbGxzIChvciBwcmVzcyA8c3Ryb25nPlJhbmRvbWl6ZSBDb29yZDwvc3Ryb25nPiAvIDxzdHJvbmc+Ujwvc3Ryb25nPikgdG8gZ2F0aGVyIGFuIHVuYmlhc2VkIHJhbmRvbSBzYW1wbGUgYWNyb3NzIHRoZSA4XHUwMEQ3OCBncmlkLjwvcD5cbiAgICAgICAgICA8cD48c3Ryb25nPjMuIFNjYWxlIFVwOjwvc3Ryb25nPiBNdWx0aXBseSB5b3VyIHNhbXBsZSBtZWFuIGJ5IDxzdHJvbmc+NjQgdG90YWwgcXVhZHJhdHM8L3N0cm9uZz4gdG8gZXN0aW1hdGUgdGhlIGZ1bGwgcmVzZXJ2ZSBmcm9nIHBvcHVsYXRpb24uPC9wPlxuICAgICAgICAgIDxwPjxzdHJvbmc+NC4gQ29tcGFyZSBEb3QgUGxvdHM6PC9zdHJvbmc+IFVzZSA8c3Ryb25nPkNlbnRlcjwvc3Ryb25nPiAoTWVhbi9NZWRpYW4pIGFuZCA8c3Ryb25nPlNwcmVhZDwvc3Ryb25nPiAoUmFuZ2UvSVFSKSB0byBtYWtlIGV2aWRlbmNlLWJhY2tlZCBjb25zZXJ2YXRpb24gY2FsbHMgYW5kIGVhcm4gRHJvbmUgVXBncmFkZSBHcmFudHMuPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWZvb3RlclwiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4gYnRuLXByaW1hcnlcIiBpZD1cImJ0bi1jbG9zZS1oZWxwXCI+QmFjayB0byBTdXJ2ZXk8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICAgIHRoaXMubW9kYWxSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtaGVscCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLmhpZGVNb2RhbCgpO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QixNQUFBQSxpQkFBbUI7OztBQzREbkIsTUFBTSwwQkFBMEI7QUFHaEMsTUFBTSxtQkFBbUIsb0JBQUksUUFBMkI7QUFFeEQsV0FBUyxnQkFBOEM7QUFDckQsV0FBUSxXQUErQztBQUFBLEVBQ3pEO0FBRUEsV0FBUyxnQkFDUCxTQUNBLElBQ1k7QUFDWixRQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxhQUFPLFFBQVEsT0FBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxJQUMzRDtBQUNBLFdBQU8sSUFBSSxRQUFXLENBQUMsU0FBUyxXQUFXO0FBQ3pDLFVBQUksVUFBVTtBQUNkLFlBQU0sUUFBUSxXQUFXLE1BQU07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T0FBTyxLQUFLO0FBQUEsUUFDWixPQUFPLEtBQUs7QUFBQSxRQUNaLE9BQU87QUFBQSxRQUNQLFFBQVEsS0FBSztBQUFBLFFBQ2IsYUFBYSxLQUFLLFdBQVc7QUFBQSxRQUM3QixhQUFhLGNBQWM7QUFBQSxRQUMzQixlQUFlLFNBQVMsTUFBTTtBQUFBLFFBQzlCLGtCQUFrQixTQUFTLFFBQVEsVUFBVTtBQUFBLFFBQzdDLGNBQWMsS0FBSyxnQkFBZ0I7QUFBQSxRQUNuQyxjQUFjO0FBQUEsUUFDZCxRQUFRO0FBQUEsVUFDTixLQUFLLE1BQU0sT0FBTztBQUFBLFVBQ2xCLEtBQUssTUFBTSxPQUFPO0FBQUEsVUFDbEIsT0FBTyxNQUFNLGNBQWM7QUFBQSxRQUM3QjtBQUFBLFFBQ0EsVUFBVSxFQUFFLEdBQUcsS0FBSyxTQUFTO0FBQUEsTUFDL0I7QUFBQSxJQUNGO0FBQUEsSUFFUSxxQkFBMkI7QUFDakMsWUFBTSxPQUFPO0FBQ2IsYUFBTyxPQUFPO0FBQUEsUUFDWixJQUFJLFFBQTJCO0FBQzdCLGlCQUFPLEtBQUssaUJBQWlCO0FBQUEsUUFDL0I7QUFBQSxRQUNBLElBQUksU0FBdUI7QUFDekIsZ0JBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsbUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGlCQUFLLE1BQU0sUUFBUSxJQUFJLEVBQUU7QUFBQSxVQUMzQjtBQUFBLFFBQ0Y7QUFBQSxRQUNBLFFBQWM7QUFDWixlQUFLLFdBQVcsTUFBTSxNQUFNLGNBQWM7QUFBQSxRQUM1QztBQUFBLFFBQ0EsU0FBZTtBQUNiLGVBQUssV0FBVyxNQUFNLE9BQU8sY0FBYztBQUFBLFFBQzdDO0FBQUEsUUFDQSxlQUFxQjtBQUNuQixlQUFLLGFBQWE7QUFBQSxRQUNwQjtBQUFBLFFBQ0EsbUJBQXlCO0FBQ3ZCLGVBQUssTUFBTSx1QkFBdUIsSUFBSTtBQUFBLFFBQ3hDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsaUJBQWUsT0FBc0I7QUFDbkMsUUFBSTtBQUNGLFlBQU0sU0FBUyxNQUFNO0FBQUEsSUFDdkIsUUFBUTtBQUFBLElBRVI7QUFDQSxRQUFJLHdCQUF3QjtBQUFBLEVBQzlCO0FBRUEsT0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJjb3JyZWN0SWQiLCAicmVhc29uIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
