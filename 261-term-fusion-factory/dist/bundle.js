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

  // ../tmp/pf-build-phaser-shim-iyeLpf/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-iyeLpf/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/FactoryScene.ts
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

  // src/algebra.ts
  var TERM_ORDER = ["x2", "x", "y", "const"];
  var TERM_META = {
    x2: {
      type: "x2",
      name: "x\xB2 Plate",
      shortName: "x\xB2",
      textureKey: "tile_x2",
      accentHex: 58836,
      accentCss: "#00e5d4",
      displayW: 94,
      displayH: 94,
      radius: 52
    },
    x: {
      type: "x",
      name: "x Rod",
      shortName: "x",
      textureKey: "tile_x",
      accentHex: 16757548,
      accentCss: "#ffb32c",
      displayW: 132,
      displayH: 48,
      radius: 54
    },
    y: {
      type: "y",
      name: "y Hex",
      shortName: "y",
      textureKey: "tile_y",
      accentHex: 13657855,
      accentCss: "#d066ff",
      displayW: 84,
      displayH: 94,
      radius: 50
    },
    const: {
      type: "const",
      name: "Unit Cube",
      shortName: "1",
      textureKey: "tile_const",
      accentHex: 16739914,
      accentCss: "#ff6e4a",
      displayW: 68,
      displayH: 68,
      radius: 40
    }
  };
  function formatTerm(type, coeff) {
    if (coeff === 0) return "0";
    if (type === "const") return `${coeff}`;
    const symbol = type === "x2" ? "x\xB2" : type;
    if (coeff === 1) return symbol;
    if (coeff === -1) return `-${symbol}`;
    return `${coeff}${symbol}`;
  }
  function formatExpression(terms, preserveOrder = false) {
    const filtered = terms.filter((t) => t.coeff !== 0);
    if (filtered.length === 0) return "0";
    const ordered = preserveOrder ? filtered : [...filtered].sort((a, b) => TERM_ORDER.indexOf(a.type) - TERM_ORDER.indexOf(b.type));
    return ordered.map((term, idx) => {
      const absCoeff = Math.abs(term.coeff);
      const positiveText = formatTerm(term.type, absCoeff);
      if (idx === 0) {
        return term.coeff < 0 ? `-${positiveText}` : positiveText;
      }
      return term.coeff < 0 ? ` - ${positiveText}` : ` + ${positiveText}`;
    }).join("");
  }
  function computeTargetTerms(terms) {
    const totals = { x2: 0, x: 0, y: 0, const: 0 };
    for (const t of terms) {
      totals[t.type] += t.coeff;
    }
    const result = [];
    for (const type of TERM_ORDER) {
      if (totals[type] !== 0) {
        result.push({ type, coeff: totals[type] });
      }
    }
    return result;
  }
  function countRemainingMerges(terms) {
    const counts = { x2: 0, x: 0, y: 0, const: 0 };
    for (const t of terms) {
      counts[t.type] += 1;
    }
    let merges = 0;
    for (const type of TERM_ORDER) {
      if (counts[type] > 1) {
        merges += counts[type] - 1;
      }
    }
    return merges;
  }
  function isFullySimplified(terms) {
    return countRemainingMerges(terms) === 0;
  }
  function getUnlikeReason(a, b) {
    const pair = /* @__PURE__ */ new Set([a, b]);
    if (pair.has("x2") && pair.has("x")) {
      return "x\xB2 plates and x rods have different exponents!";
    }
    if (pair.has("x") && pair.has("y")) {
      return "x rods and y hexes are different variables!";
    }
    if (pair.has("x2") && pair.has("y")) {
      return "x\xB2 plates and y hexes are different variables!";
    }
    if (pair.has("const")) {
      const other = a === "const" ? b : a;
      return `Unit cubes (constants) cannot fuse with ${TERM_META[other].shortName} terms!`;
    }
    return "Only matching shapes with the same variable and power can fuse!";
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
  var FactoryAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.78,
        muteStorageKey: "term_fusion_factory_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_factory.mp3",
        merge: "assets/audio/sfx_merge.wav",
        cancel: "assets/audio/sfx_cancel.wav",
        divert: "assets/audio/sfx_divert.wav",
        jam: "assets/audio/sfx_jam.wav",
        pickup: "assets/audio/sfx_pickup.wav",
        ui: "assets/audio/sfx_ui.wav",
        clear: "assets/audio/sfx_clear.wav"
      });
    }
    unlockAndStartBgm() {
      void this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 400 });
      }
    }
    play(key, rate = 1) {
      void this.mgr.unlock();
      this.mgr.playSfx(key, {
        volume: key === "jam" ? 0.85 : key === "merge" || key === "clear" ? 0.82 : 0.68,
        rate,
        jitter: key === "merge" ? 0.04 : 0.02
      });
    }
    toggleMute() {
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var factoryAudio = new FactoryAudio();

  // src/conveyor.ts
  var VIRTUAL_W = 1280;
  var VIRTUAL_H = 720;
  var COMPACTOR_ZONE = {
    x: 792,
    y: 382,
    w: 288,
    h: 118
  };
  function buildSegment(id, points, nextTrack, endGateId) {
    const lengths = [0];
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      total += Math.hypot(dx, dy);
      lengths.push(total);
    }
    return { id, points, lengths, totalLength: total, endGateId, nextTrack };
  }
  var TRACKS = {
    intake: buildSegment(
      "intake",
      [
        { x: 112, y: 382 },
        { x: 332, y: 382 }
      ],
      "upper",
      "gate1"
    ),
    upper: buildSegment(
      "upper",
      [
        { x: 332, y: 382 },
        { x: 404, y: 238 },
        { x: 564, y: 238 }
      ],
      "returnUpper",
      "gate2"
    ),
    lower: buildSegment(
      "lower",
      [
        { x: 332, y: 382 },
        { x: 404, y: 526 },
        { x: 564, y: 526 }
      ],
      "returnLower",
      "gate3"
    ),
    centerFromUpper: buildSegment(
      "centerFromUpper",
      [
        { x: 564, y: 238 },
        { x: 634, y: 382 }
      ],
      "center"
    ),
    centerFromLower: buildSegment(
      "centerFromLower",
      [
        { x: 564, y: 526 },
        { x: 634, y: 382 }
      ],
      "center"
    ),
    center: buildSegment(
      "center",
      [
        { x: 634, y: 382 },
        { x: 964, y: 382 },
        { x: 1148, y: 382 },
        { x: 1148, y: 238 },
        { x: 1148, y: 176 },
        { x: 112, y: 176 },
        { x: 112, y: 382 }
      ],
      "intake"
    ),
    returnUpper: buildSegment(
      "returnUpper",
      [
        { x: 564, y: 238 },
        { x: 1148, y: 238 },
        { x: 1148, y: 176 },
        { x: 112, y: 176 },
        { x: 112, y: 382 }
      ],
      "intake"
    ),
    returnLower: buildSegment(
      "returnLower",
      [
        { x: 564, y: 526 },
        { x: 1148, y: 526 },
        { x: 1148, y: 586 },
        { x: 112, y: 586 },
        { x: 112, y: 382 }
      ],
      "intake"
    )
  };
  function createInitialGates(activeCount) {
    return [
      {
        id: "gate1",
        label: "G1",
        x: 332,
        y: 382,
        enabled: activeCount >= 1,
        flipped: false,
        defaultTarget: "upper",
        altTarget: "lower"
      },
      {
        id: "gate2",
        label: "G2",
        x: 564,
        y: 238,
        enabled: activeCount >= 2,
        flipped: false,
        defaultTarget: "returnUpper",
        altTarget: "centerFromUpper"
      },
      {
        id: "gate3",
        label: "G3",
        x: 564,
        y: 526,
        enabled: activeCount >= 3,
        flipped: false,
        defaultTarget: "returnLower",
        altTarget: "centerFromLower"
      }
    ];
  }
  function sampleTrack(trackId, dist) {
    const seg = TRACKS[trackId];
    const clamped = Math.max(0, Math.min(dist, seg.totalLength));
    for (let i = 1; i < seg.points.length; i++) {
      if (clamped <= seg.lengths[i] || i === seg.points.length - 1) {
        const prevLen = seg.lengths[i - 1];
        const segLen = Math.max(1e-3, seg.lengths[i] - prevLen);
        const t = (clamped - prevLen) / segLen;
        const p0 = seg.points[i - 1];
        const p1 = seg.points[i];
        return {
          x: p0.x + (p1.x - p0.x) * t,
          y: p0.y + (p1.y - p0.y) * t,
          angle: Math.atan2(p1.y - p0.y, p1.x - p0.x)
        };
      }
    }
    const last = seg.points[seg.points.length - 1];
    return { x: last.x, y: last.y, angle: 0 };
  }
  function findNearestTrackPoint(x, y) {
    let bestTrack = "center";
    let bestDist = 0;
    let bestDistSq = Number.POSITIVE_INFINITY;
    const trackIds = ["intake", "upper", "lower", "center", "returnUpper", "returnLower"];
    for (const tid of trackIds) {
      const seg = TRACKS[tid];
      const maxSegIdx = tid === "returnUpper" || tid === "returnLower" ? 2 : tid === "center" ? 3 : seg.points.length;
      for (let i = 1; i < maxSegIdx; i++) {
        const a = seg.points[i - 1];
        const b = seg.points[i];
        const abx = b.x - a.x;
        const aby = b.y - a.y;
        const abLenSq = abx * abx + aby * aby;
        if (abLenSq < 1) continue;
        const t = Math.max(0, Math.min(1, ((x - a.x) * abx + (y - a.y) * aby) / abLenSq));
        const px = a.x + abx * t;
        const py = a.y + aby * t;
        const dSq = (x - px) * (x - px) + (y - py) * (y - py);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestTrack = tid;
          bestDist = seg.lengths[i - 1] + Math.sqrt(abLenSq) * t;
        }
      }
    }
    return { track: bestTrack, dist: bestDist, distanceSq: bestDistSq };
  }
  function isInCompactorZone(x, y) {
    return x >= COMPACTOR_ZONE.x - COMPACTOR_ZONE.w * 0.5 && x <= COMPACTOR_ZONE.x + COMPACTOR_ZONE.w * 0.5 && y >= COMPACTOR_ZONE.y - COMPACTOR_ZONE.h * 0.5 && y <= COMPACTOR_ZONE.y + COMPACTOR_ZONE.h * 0.5;
  }

  // src/levels.ts
  var SHIFTS = [
    {
      id: 1,
      title: "Shift 1: Basic Sorting",
      subtitle: "Combine x rods together and unit cubes together",
      terms: [
        { type: "x", coeff: 2 },
        { type: "const", coeff: 3 },
        { type: "x", coeff: 4 },
        { type: "const", coeff: 1 }
      ],
      speed: 44,
      activeGates: 1,
      hint: "Drag matching shapes together! Keep x rods and unit cubes separate."
    },
    {
      id: 2,
      title: "Shift 2: Dual Variables",
      subtitle: "Separate amber x rods from violet y hexes",
      terms: [
        { type: "x", coeff: 3 },
        { type: "y", coeff: 2 },
        { type: "x", coeff: 1 },
        { type: "y", coeff: 4 },
        { type: "x", coeff: 2 }
      ],
      speed: 50,
      activeGates: 2,
      hint: "Click diverter gates to split tracks, then fuse x with x and y with y."
    },
    {
      id: 3,
      title: "Shift 3: Power Plates",
      subtitle: "x\xB2 plates cannot fuse with x rods!",
      terms: [
        { type: "x2", coeff: 1 },
        { type: "x", coeff: 3 },
        { type: "x2", coeff: 2 },
        { type: "const", coeff: 5 },
        { type: "x", coeff: 1 },
        { type: "const", coeff: 2 }
      ],
      speed: 54,
      activeGates: 2,
      hint: "Teal x\xB2 plates only fuse with other x\xB2 plates \u2014 never with x rods."
    },
    {
      id: 4,
      title: "Shift 4: Negative Flow",
      subtitle: "Add positive and negative coefficients carefully",
      terms: [
        { type: "x", coeff: 5 },
        { type: "x", coeff: -2 },
        { type: "const", coeff: 6 },
        { type: "const", coeff: -4 },
        { type: "y", coeff: 3 },
        { type: "y", coeff: -1 }
      ],
      speed: 58,
      activeGates: 2,
      hint: "Combining a positive and negative like term subtracts! (e.g. 5x + -2x = 3x)"
    },
    {
      id: 5,
      title: "Shift 5: Zero Cancellation",
      subtitle: "Opposites cancel out completely to 0!",
      terms: [
        { type: "x2", coeff: 4 },
        { type: "x2", coeff: -4 },
        { type: "x", coeff: 3 },
        { type: "y", coeff: 5 },
        { type: "x", coeff: -2 },
        { type: "y", coeff: -5 },
        { type: "const", coeff: 7 }
      ],
      speed: 62,
      activeGates: 3,
      hint: "Opposite like terms (like 4x\xB2 and -4x\xB2) cancel out to 0 and vanish!"
    },
    {
      id: 6,
      title: "Shift 6: Master Compactor",
      subtitle: "Full factory mix \u2014 simplify all four term types",
      terms: [
        { type: "x2", coeff: 2 },
        { type: "x", coeff: 4 },
        { type: "y", coeff: -3 },
        { type: "x2", coeff: 1 },
        { type: "x", coeff: -1 },
        { type: "y", coeff: 5 },
        { type: "const", coeff: -6 },
        { type: "const", coeff: 2 },
        { type: "x2", coeff: -1 }
      ],
      speed: 68,
      activeGates: 3,
      hint: "Route matching shapes into the center Compactor Zone for +50 bonus!"
    }
  ];
  function generateEndlessShift(shiftNumber) {
    const types = ["x2", "x", "y", "const"];
    const terms = [];
    let seed = shiftNumber * 2654435761;
    const rand = () => {
      seed = (seed ^ seed << 13) >>> 0;
      seed = (seed ^ seed >>> 17) >>> 0;
      seed = (seed ^ seed << 5) >>> 0;
      return seed % 1e4 / 1e4;
    };
    for (const type of types) {
      const count = 2 + (rand() > 0.55 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        let coeff = Math.floor(rand() * 6) + 1;
        if (rand() < 0.35) coeff = -coeff;
        terms.push({ type, coeff });
      }
    }
    for (let i = terms.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [terms[i], terms[j]] = [terms[j], terms[i]];
    }
    return {
      id: shiftNumber,
      title: `Overtime Shift ${shiftNumber}`,
      subtitle: "Endless recycling line \u2014 simplify all like terms",
      terms,
      speed: Math.min(84, 66 + (shiftNumber - 6) * 3),
      activeGates: 3,
      hint: "Fuse matching terms in the Compactor Zone for bonus points!"
    };
  }

  // src/scenes/FactoryScene.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    highestShift: 1
  };
  var SPRITE_SCALES = {
    x2: 0.36,
    x: 0.37,
    y: 0.31,
    const: 0.27
  };
  var FactoryScene = class extends import_phaser.default.Scene {
    // Layout
    bg;
    stage;
    stageScale = 1;
    stageX = 0;
    stageY = 0;
    // World layers inside stage
    trackGfx;
    beltTreadGfx;
    compactorGfx;
    compactorLabel;
    gateLayer;
    tileLayer;
    fxGfx;
    floatingLayer;
    hudLayer;
    overlayLayer;
    // HUD elements
    shiftBadgeText;
    shiftSubText;
    sourceExprText;
    floorExprText;
    scoreText;
    streakText;
    muteBtnText;
    hintText;
    // Jam banner elements
    jamBanner;
    jamReasonText;
    jamBarFill;
    // Magnetic preview pill
    previewPill;
    previewBg;
    previewText;
    // Runtime state
    screen = "title";
    paused = false;
    currentShiftIndex = 0;
    activeShift = SHIFTS[0];
    score = 0;
    shiftScore = 0;
    highScore = 0;
    highestShift = 1;
    streak = 0;
    jams = 0;
    jamTimer = 0;
    jamDuration = 1.8;
    beltOffset = 0;
    compactorPulse = 0;
    nextTileId = 1;
    shiftClearPending = false;
    tiles = [];
    gates = [];
    particles = [];
    draggedTile = null;
    dragOffsetX = 0;
    dragOffsetY = 0;
    hoverTargetTile = null;
    hoverIsMatch = false;
    pointerStageX = VIRTUAL_W * 0.5;
    pointerStageY = VIRTUAL_H * 0.5;
    unsubscribeAutoSave = null;
    resizeHandler = null;
    constructor() {
      super("FactoryScene");
    }
    preload() {
      this.load.image("factory_floor", "assets/backgrounds/factory_floor.png");
      this.load.image("tile_x2", "assets/sprites/tile_x2.png");
      this.load.image("tile_x", "assets/sprites/tile_x.png");
      this.load.image("tile_y", "assets/sprites/tile_y.png");
      this.load.image("tile_const", "assets/sprites/tile_const.png");
      this.load.image("diverter_gate", "assets/sprites/diverter_gate.png");
    }
    create() {
      this.screen = "title";
      this.paused = false;
      this.currentShiftIndex = 0;
      this.activeShift = SHIFTS[0];
      this.score = 0;
      this.shiftScore = 0;
      this.streak = 0;
      this.jams = 0;
      this.jamTimer = 0;
      this.beltOffset = 0;
      this.nextTileId = 1;
      this.shiftClearPending = false;
      this.tiles = [];
      this.gates = [];
      this.particles = [];
      this.draggedTile = null;
      this.hoverTargetTile = null;
      void factoryAudio.preload();
      void this.hydrateSave();
      this.bg = this.add.image(0, 0, "factory_floor").setOrigin(0.5);
      this.stage = this.add.container(0, 0);
      this.trackGfx = this.add.graphics();
      this.beltTreadGfx = this.add.graphics();
      this.compactorGfx = this.add.graphics();
      this.compactorLabel = this.add.text(COMPACTOR_ZONE.x, COMPACTOR_ZONE.y - COMPACTOR_ZONE.h * 0.5 - 12, "MAGNETIC COMPACTOR  (+50 BONUS)", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#6bf7c8",
        backgroundColor: "#0e1821e6",
        padding: { x: 8, y: 2 },
        letterSpacing: 1
      }).setOrigin(0.5);
      this.gateLayer = this.add.container(0, 0);
      this.tileLayer = this.add.container(0, 0);
      this.fxGfx = this.add.graphics();
      this.floatingLayer = this.add.container(0, 0);
      this.hudLayer = this.add.container(0, 0);
      this.overlayLayer = this.add.container(0, 0);
      this.stage.add([
        this.trackGfx,
        this.beltTreadGfx,
        this.compactorGfx,
        this.compactorLabel,
        this.gateLayer,
        this.tileLayer,
        this.fxGfx,
        this.floatingLayer,
        this.hudLayer,
        this.overlayLayer
      ]);
      this.drawStaticTracks();
      this.drawCompactorPad(false, false);
      this.buildHud();
      this.buildJamBanner();
      this.buildPreviewPill();
      this.bindInputEvents();
      this.setupDemoFloor();
      this.showTitleOverlay();
      this.applyLayout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.registerWindowHandle();
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = null;
        }
        if (this.unsubscribeAutoSave) {
          this.unsubscribeAutoSave();
          this.unsubscribeAutoSave = null;
        }
      });
    }
    async hydrateSave() {
      try {
        const raw = await loadState("term_fusion_save", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.highScore = Number.isFinite(raw.highScore) ? raw.highScore : 0;
          this.highestShift = Number.isFinite(raw.highestShift) ? Math.max(1, raw.highestShift) : 1;
        }
        this.unsubscribeAutoSave = registerAutoSave(
          () => ({
            term_fusion_save: {
              schemaVersion: 1,
              highScore: Math.max(this.highScore, this.score),
              highestShift: Math.max(this.highestShift, this.currentShiftIndex + 1)
            }
          }),
          { intervalMs: 12e3 }
        );
      } catch {
      }
    }
    persistProgress() {
      this.highScore = Math.max(this.highScore, this.score);
      this.highestShift = Math.max(this.highestShift, this.currentShiftIndex + 1);
      void saveState("term_fusion_save", {
        schemaVersion: 1,
        highScore: this.highScore,
        highestShift: this.highestShift
      });
    }
    applyLayout(width, height) {
      if (!this.bg || !this.stage) return;
      const safeW = Math.max(320, width);
      const safeH = Math.max(240, height);
      const bgScale = Math.max(safeW / 2048, safeH / 1024);
      this.bg.setPosition(safeW * 0.5, safeH * 0.5).setScale(bgScale);
      this.stageScale = Math.min(safeW / VIRTUAL_W, safeH / VIRTUAL_H);
      this.stageX = (safeW - VIRTUAL_W * this.stageScale) * 0.5;
      this.stageY = (safeH - VIRTUAL_H * this.stageScale) * 0.5;
      this.stage.setPosition(this.stageX, this.stageY).setScale(this.stageScale);
    }
    toStagePoint(screenX, screenY) {
      return {
        x: (screenX - this.stageX) / this.stageScale,
        y: (screenY - this.stageY) / this.stageScale
      };
    }
    drawStaticTracks() {
      const g = this.trackGfx;
      g.clear();
      const drawPath = (pts, width, color, alpha = 1) => {
        g.lineStyle(width, color, alpha);
        g.beginPath();
        g.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          g.lineTo(pts[i].x, pts[i].y);
        }
        g.strokePath();
      };
      const allSegments = Object.values(TRACKS);
      for (const seg of allSegments) {
        drawPath(seg.points, 66, 1054238, 0.95);
      }
      for (const seg of allSegments) {
        drawPath(seg.points, 60, 4938862, 0.95);
      }
      for (const seg of allSegments) {
        drawPath(seg.points, 48, 1778735, 1);
      }
      for (const seg of allSegments) {
        drawPath(seg.points, 2, 2965330, 0.9);
      }
      g.fillStyle(2635333, 1);
      g.lineStyle(3, 7045785, 1);
      g.fillRoundedRect(64, 344, 52, 76, 8);
      g.strokeRoundedRect(64, 344, 52, 76, 8);
      g.fillStyle(58836, 0.85);
      g.fillTriangle(82, 366, 102, 382, 82, 398);
    }
    drawBeltTreads() {
      const g = this.beltTreadGfx;
      g.clear();
      const jammed = this.jamTimer > 0;
      const chevronColor = jammed ? 16730982 : 3887977;
      const spacing = 34;
      for (const seg of Object.values(TRACKS)) {
        const offset = (this.beltOffset % spacing + spacing) % spacing;
        for (let d = offset; d < seg.totalLength - 8; d += spacing) {
          const pt = sampleTrack(seg.id, d);
          const cos = Math.cos(pt.angle);
          const sin = Math.sin(pt.angle);
          const nx = -sin;
          const ny = cos;
          const tipX = pt.x + cos * 6;
          const tipY = pt.y + sin * 6;
          const leftX = pt.x - cos * 4 + nx * 13;
          const leftY = pt.y - sin * 4 + ny * 13;
          const rightX = pt.x - cos * 4 - nx * 13;
          const rightY = pt.y - sin * 4 - ny * 13;
          g.lineStyle(2.5, chevronColor, jammed ? 0.55 : 0.72);
          g.beginPath();
          g.moveTo(leftX, leftY);
          g.lineTo(tipX, tipY);
          g.lineTo(rightX, rightY);
          g.strokePath();
        }
      }
    }
    drawCompactorPad(highlightGreen, highlightRed) {
      const g = this.compactorGfx;
      g.clear();
      const { x, y, w, h } = COMPACTOR_ZONE;
      const left = x - w * 0.5;
      const top = y - h * 0.5;
      const borderColor = highlightRed ? 16726876 : highlightGreen ? 3731325 : 2279592;
      const fillColor = highlightRed ? 4002333 : highlightGreen ? 1063724 : 1124142;
      const pulseAlpha = highlightRed || highlightGreen ? 0.45 : 0.16 + Math.sin(this.compactorPulse * 3) * 0.06;
      g.fillStyle(fillColor, 0.78);
      g.fillRoundedRect(left, top, w, h, 14);
      g.lineStyle(2, borderColor, pulseAlpha);
      g.strokeRoundedRect(left + 8, top + 8, w - 16, h - 16, 10);
      g.lineStyle(3, borderColor, highlightRed || highlightGreen ? 0.95 : 0.65);
      g.strokeRoundedRect(left, top, w, h, 14);
      const cornerLen = 18;
      g.lineStyle(4, borderColor, 0.95);
      g.beginPath();
      g.moveTo(left, top + cornerLen);
      g.lineTo(left, top);
      g.lineTo(left + cornerLen, top);
      g.moveTo(left + w - cornerLen, top);
      g.lineTo(left + w, top);
      g.lineTo(left + w, top + cornerLen);
      g.moveTo(left, top + h - cornerLen);
      g.lineTo(left, top + h);
      g.lineTo(left + cornerLen, top + h);
      g.moveTo(left + w - cornerLen, top + h);
      g.lineTo(left + w, top + h);
      g.lineTo(left + w, top + h - cornerLen);
      g.strokePath();
    }
    buildHud() {
      this.hudLayer.removeAll(true);
      const topBar = this.add.graphics();
      topBar.fillStyle(988703, 0.94);
      topBar.fillRect(0, 0, VIRTUAL_W, 108);
      topBar.lineStyle(2, 3492448, 1);
      topBar.lineBetween(0, 108, VIRTUAL_W, 108);
      topBar.fillStyle(1450544, 1);
      topBar.lineStyle(2, 2967651, 1);
      topBar.fillRoundedRect(306, 12, 626, 84, 10);
      topBar.strokeRoundedRect(306, 12, 626, 84, 10);
      this.hudLayer.add(topBar);
      this.shiftBadgeText = this.add.text(26, 18, "SHIFT 1 / 6", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "24px",
        fontStyle: "bold",
        color: "#00e5d4"
      });
      this.shiftSubText = this.add.text(26, 52, "Basic Sorting", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#b8cbe0",
        wordWrap: { width: 266 }
      });
      this.sourceExprText = this.add.text(619, 34, "SIMPLIFY:  2x + 3 + 4x + 1", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "23px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5);
      this.floorExprText = this.add.text(619, 72, "FLOOR: 2x + 3 + 4x + 1   \u2022   MERGES LEFT: 2", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#7de8b8"
      }).setOrigin(0.5);
      this.scoreText = this.add.text(1118, 28, "SCORE: 0", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#ffb32c"
      }).setOrigin(1, 0.5);
      this.streakText = this.add.text(1118, 66, "STREAK: \xD70", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#9ec4e6"
      }).setOrigin(1, 0.5);
      const resetBtn = this.createIconButton(1162, 54, "\u21BA", "Reset Shift", () => {
        if (this.screen === "playing") {
          factoryAudio.play("ui");
          this.startShift(this.currentShiftIndex);
        }
      });
      const muteBtn = this.createIconButton(1222, 54, factoryAudio.isMuted() ? "OFF" : "SFX", "Toggle Audio", () => {
        const muted = factoryAudio.toggleMute();
        this.muteBtnText.setText(muted ? "OFF" : "SFX");
        this.muteBtnText.setColor(muted ? "#ff6b81" : "#5affad");
        if (!muted) factoryAudio.play("ui");
      });
      this.muteBtnText = muteBtn.getAt(1);
      this.muteBtnText.setFontSize("14px");
      this.muteBtnText.setColor(factoryAudio.isMuted() ? "#ff6b81" : "#5affad");
      const botBar = this.add.graphics();
      botBar.fillStyle(988703, 0.94);
      botBar.fillRect(0, 646, VIRTUAL_W, 74);
      botBar.lineStyle(2, 3492448, 1);
      botBar.lineBetween(0, 646, VIRTUAL_W, 646);
      this.hudLayer.add(botBar);
      const legendItems = [
        { type: "x2", x: 46, textOffset: 26, label: "x\xB2 Plate" },
        { type: "x", x: 186, textOffset: 40, label: "x Rod" },
        { type: "y", x: 320, textOffset: 26, label: "y Hex" },
        { type: "const", x: 444, textOffset: 24, label: "Unit Cube" }
      ];
      for (const item of legendItems) {
        const meta = TERM_META[item.type];
        const icon = this.add.image(item.x, 683, meta.textureKey).setScale(SPRITE_SCALES[item.type] * 0.42);
        const txt = this.add.text(item.x + item.textOffset, 683, item.label, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: meta.accentCss
        }).setOrigin(0, 0.5);
        this.hudLayer.add([icon, txt]);
      }
      const isCoarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;
      const defaultHint = isCoarse ? "Drag matching tiles to fuse \u2022 Tap gates G1\u2013G3 to switch tracks" : "Drag matching tiles to fuse \u2022 Click gates G1\u2013G3 to switch tracks";
      this.hintText = this.add.text(1254, 683, defaultHint, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        color: "#c7d9ec"
      }).setOrigin(1, 0.5);
      this.hudLayer.add([
        this.shiftBadgeText,
        this.shiftSubText,
        this.sourceExprText,
        this.floorExprText,
        this.scoreText,
        this.streakText,
        resetBtn,
        muteBtn,
        this.hintText
      ]);
    }
    createIconButton(x, y, iconText, _ariaLabel, onClick) {
      const c = this.add.container(x, y);
      const bg = this.add.graphics();
      const drawBg = (hover) => {
        bg.clear();
        bg.fillStyle(hover ? 2768726 : 1780024, 1);
        bg.lineStyle(2, hover ? 58836 : 4941184, 1);
        bg.fillRoundedRect(-24, -24, 48, 48, 8);
        bg.strokeRoundedRect(-24, -24, 48, 48, 8);
      };
      drawBg(false);
      const txt = this.add.text(0, 0, iconText, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#e8f4ff"
      }).setOrigin(0.5);
      c.add([bg, txt]);
      c.setSize(48, 48);
      c.setInteractive({ useHandCursor: true });
      c.on("pointerover", () => drawBg(true));
      c.on("pointerout", () => drawBg(false));
      c.on("pointerdown", () => {
        factoryAudio.unlockAndStartBgm();
        onClick();
      });
      return c;
    }
    buildJamBanner() {
      this.jamBanner = this.add.container(VIRTUAL_W * 0.5, 142);
      this.jamBanner.setVisible(false);
      const bg = this.add.graphics();
      bg.fillStyle(4853016, 0.96);
      bg.lineStyle(3, 16726876, 1);
      bg.fillRoundedRect(-310, -28, 620, 62, 10);
      bg.strokeRoundedRect(-310, -28, 620, 62, 10);
      const title = this.add.text(0, -11, "\u26A0 COMPACTOR JAM \u2014 STRUCTURAL MISMATCH!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ff6b81"
      }).setOrigin(0.5);
      this.jamReasonText = this.add.text(0, 10, "Unlike shapes cannot fuse!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "14px",
        color: "#ffd6dd"
      }).setOrigin(0.5);
      const barBg = this.add.graphics();
      barBg.fillStyle(2361101, 1);
      barBg.fillRoundedRect(-280, 22, 560, 7, 3);
      this.jamBarFill = this.add.graphics();
      this.jamBanner.add([bg, title, this.jamReasonText, barBg, this.jamBarFill]);
      this.hudLayer.add(this.jamBanner);
    }
    buildPreviewPill() {
      this.previewPill = this.add.container(0, 0);
      this.previewPill.setVisible(false);
      this.previewBg = this.add.graphics();
      this.previewText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#ffffff"
      }).setOrigin(0.5);
      this.previewPill.add([this.previewBg, this.previewText]);
      this.floatingLayer.add(this.previewPill);
    }
    bindInputEvents() {
      this.input.on("pointermove", (pointer) => {
        const pt = this.toStagePoint(pointer.x, pointer.y);
        this.pointerStageX = pt.x;
        this.pointerStageY = pt.y;
        if (this.draggedTile && this.screen === "playing" && this.jamTimer <= 0) {
          this.draggedTile.x = import_phaser.default.Math.Clamp(pt.x + this.dragOffsetX, 74, VIRTUAL_W - 74);
          this.draggedTile.y = import_phaser.default.Math.Clamp(pt.y + this.dragOffsetY, 136, 616);
          this.draggedTile.container.setPosition(this.draggedTile.x, this.draggedTile.y);
          this.updateDragHoverTarget();
        }
      });
      this.input.on("pointerup", () => {
        if (this.draggedTile) {
          this.releaseDraggedTile();
        }
      });
      this.input.keyboard?.on("keydown-SPACE", () => {
        if (this.screen === "title") {
          factoryAudio.unlockAndStartBgm();
          factoryAudio.play("ui");
          this.startShift(0);
        } else if (this.screen === "shift_clear") {
          factoryAudio.play("ui");
          this.advanceToNextShift();
        }
      });
      this.input.keyboard?.on("keydown-ENTER", () => {
        if (this.screen === "title") {
          factoryAudio.unlockAndStartBgm();
          factoryAudio.play("ui");
          this.startShift(0);
        } else if (this.screen === "shift_clear") {
          factoryAudio.play("ui");
          this.advanceToNextShift();
        }
      });
    }
    setupDemoFloor() {
      this.clearFloorEntities();
      this.buildGates(2);
      const demoTerms = [
        { type: "x2", coeff: 2 },
        { type: "x", coeff: 3 },
        { type: "y", coeff: -2 },
        { type: "const", coeff: 5 },
        { type: "x", coeff: 4 }
      ];
      this.spawnShiftTiles(demoTerms);
    }
    clearFloorEntities() {
      for (const t of this.tiles) {
        t.container.destroy();
      }
      this.tiles = [];
      this.gateLayer.removeAll(true);
      this.gates = [];
      this.draggedTile = null;
      this.hoverTargetTile = null;
      this.previewPill.setVisible(false);
      this.fxGfx.clear();
    }
    buildGates(activeCount) {
      this.gateLayer.removeAll(true);
      this.gates = [];
      const gateStates = createInitialGates(activeCount);
      for (const gs of gateStates) {
        const container = this.add.container(gs.x, gs.y);
        const hub = this.add.image(0, 0, "diverter_gate").setScale(0.26);
        const arrowGfx = this.add.graphics();
        const badge = this.add.text(0, 40, gs.enabled ? gs.label : `${gs.label} OFF`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: gs.enabled ? "#ffd84d" : "#6f8194",
          backgroundColor: "#0e151ee0",
          padding: { x: 5, y: 2 }
        }).setOrigin(0.5);
        container.add([arrowGfx, hub, badge]);
        this.gateLayer.add(container);
        const gv = { state: gs, container, hub, arrowGfx, badge };
        this.gates.push(gv);
        if (gs.enabled) {
          container.setSize(76, 76);
          container.setInteractive({ useHandCursor: true });
          container.on("pointerdown", () => {
            if (this.screen !== "playing" || this.jamTimer > 0) return;
            factoryAudio.unlockAndStartBgm();
            this.toggleGate(gs.id);
          });
        } else {
          hub.setAlpha(0.35);
        }
        this.renderGateArrow(gv);
      }
    }
    renderGateArrow(gv) {
      const g = gv.arrowGfx;
      g.clear();
      if (!gv.state.enabled) return;
      const { id, flipped } = gv.state;
      let angle = 0;
      if (id === "gate1") {
        angle = flipped ? 0.65 : -0.65;
      } else if (id === "gate2") {
        angle = flipped ? 1.05 : 0;
      } else {
        angle = flipped ? -1.05 : 0;
      }
      const color = flipped ? 58836 : 16767053;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const startX = cos * 24;
      const startY = sin * 24;
      const tipX = cos * 50;
      const tipY = sin * 50;
      const nx = -sin;
      const ny = cos;
      g.lineStyle(5, color, 0.95);
      g.lineBetween(startX, startY, tipX - cos * 8, tipY - sin * 8);
      g.fillStyle(color, 1);
      g.fillTriangle(
        tipX,
        tipY,
        tipX - cos * 14 + nx * 9,
        tipY - sin * 14 + ny * 9,
        tipX - cos * 14 - nx * 9,
        tipY - sin * 14 - ny * 9
      );
    }
    toggleGate(gateId) {
      const gv = this.gates.find((g) => g.state.id === gateId);
      if (!gv || !gv.state.enabled) return false;
      gv.state.flipped = !gv.state.flipped;
      factoryAudio.play("divert");
      this.tweens.add({
        targets: gv.hub,
        angle: gv.state.flipped ? 45 : 0,
        duration: 160,
        ease: "Back.easeOut"
      });
      this.renderGateArrow(gv);
      return true;
    }
    spawnShiftTiles(terms) {
      const placements = [
        { track: "upper", dist: 140 },
        { track: "lower", dist: 140 },
        { track: "returnUpper", dist: 110 },
        { track: "returnLower", dist: 110 },
        { track: "intake", dist: 90 },
        { track: "returnUpper", dist: 310 },
        { track: "returnLower", dist: 310 },
        { track: "center", dist: 140 },
        { track: "returnUpper", dist: 480 },
        { track: "returnLower", dist: 480 }
      ];
      terms.forEach((spec, idx) => {
        const slot = placements[idx % placements.length];
        const dist = Math.min(slot.dist + Math.floor(idx / placements.length) * 85, TRACKS[slot.track].totalLength - 20);
        this.createTile(spec.type, spec.coeff, slot.track, dist);
      });
    }
    createTile(type, coeff, track, dist) {
      const meta = TERM_META[type];
      const pos = sampleTrack(track, dist);
      const container = this.add.container(pos.x, pos.y);
      const shadow = this.add.graphics();
      shadow.fillStyle(0, 0.42);
      shadow.fillRoundedRect(-meta.displayW * 0.46 + 4, -meta.displayH * 0.46 + 6, meta.displayW * 0.92, meta.displayH * 0.92, 12);
      const glow = this.add.graphics();
      const sprite = this.add.image(0, 0, meta.textureKey).setScale(SPRITE_SCALES[type]);
      const labelText = formatTerm(type, coeff);
      const label = this.add.text(0, 0, labelText, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: type === "const" ? "26px" : "28px",
        fontStyle: "bold",
        color: coeff < 0 ? "#ffe08a" : "#ffffff",
        stroke: "#0a0f14",
        strokeThickness: 5
      }).setOrigin(0.5);
      container.add([shadow, glow, sprite, label]);
      this.tileLayer.add(container);
      const hitW = Math.max(meta.displayW + 14, 72);
      const hitH = Math.max(meta.displayH + 14, 72);
      container.setSize(hitW, hitH);
      container.setInteractive({ useHandCursor: true });
      const entity = {
        id: this.nextTileId++,
        type,
        coeff,
        track,
        dist,
        x: pos.x,
        y: pos.y,
        dragging: false,
        container,
        shadow,
        glow,
        sprite,
        label
      };
      container.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.jamTimer > 0 || this.shiftClearPending) return;
        factoryAudio.unlockAndStartBgm();
        this.startDraggingTile(entity, pointer);
      });
      this.tiles.push(entity);
      return entity;
    }
    startDraggingTile(tile, pointer) {
      if (this.draggedTile) return;
      const pt = this.toStagePoint(pointer.x, pointer.y);
      this.draggedTile = tile;
      tile.dragging = true;
      this.dragOffsetX = tile.x - pt.x;
      this.dragOffsetY = tile.y - pt.y;
      this.tileLayer.bringToTop(tile.container);
      factoryAudio.play("pickup");
      this.tweens.add({
        targets: tile.container,
        scaleX: 1.09,
        scaleY: 1.09,
        duration: 110,
        ease: "Quad.easeOut"
      });
      this.updateDragHoverTarget();
    }
    updateDragHoverTarget() {
      if (!this.draggedTile) return;
      let closest = null;
      let closestDist = 116;
      for (const other of this.tiles) {
        if (other === this.draggedTile) continue;
        const d = Math.hypot(other.x - this.draggedTile.x, other.y - this.draggedTile.y);
        if (d < closestDist) {
          closestDist = d;
          closest = other;
        }
      }
      this.hoverTargetTile = closest;
      this.hoverIsMatch = closest !== null && closest.type === this.draggedTile.type;
      for (const t of this.tiles) {
        t.glow.clear();
        if (t === this.draggedTile || t === this.hoverTargetTile) {
          if (this.hoverTargetTile) {
            this.drawTileGlow(t, this.hoverIsMatch ? 3731325 : 16726876);
          } else if (t === this.draggedTile) {
            this.drawTileGlow(t, TERM_META[t.type].accentHex, 0.45);
          }
        }
      }
      if (this.hoverTargetTile) {
        const a = this.draggedTile;
        const b = this.hoverTargetTile;
        let text = "";
        if (this.hoverIsMatch) {
          const sum = a.coeff + b.coeff;
          const resultLabel = sum === 0 ? "0 (CANCEL!)" : formatTerm(a.type, sum);
          text = `${formatTerm(a.type, a.coeff)} + ${formatTerm(b.type, b.coeff)}  \u2192  ${resultLabel}`;
        } else {
          text = `\u26A0 UNLIKE TERMS \u2014 WILL JAM!`;
        }
        this.previewText.setText(text);
        this.previewText.setColor(this.hoverIsMatch ? "#8affbe" : "#ff8a9e");
        const padW = Math.max(150, this.previewText.width + 26);
        this.previewBg.clear();
        this.previewBg.fillStyle(this.hoverIsMatch ? 731933 : 3869718, 0.94);
        this.previewBg.lineStyle(2, this.hoverIsMatch ? 3731325 : 16726876, 1);
        this.previewBg.fillRoundedRect(-padW * 0.5, -18, padW, 36, 8);
        this.previewBg.strokeRoundedRect(-padW * 0.5, -18, padW, 36, 8);
        const midX = import_phaser.default.Math.Clamp((a.x + b.x) * 0.5, 130, VIRTUAL_W - 130);
        const midY = import_phaser.default.Math.Clamp(Math.min(a.y, b.y) - 66, 136, 580);
        this.previewPill.setPosition(midX, midY).setVisible(true);
      } else {
        this.previewPill.setVisible(false);
      }
    }
    drawTileGlow(tile, color, alpha = 0.85) {
      const meta = TERM_META[tile.type];
      const g = tile.glow;
      g.clear();
      g.lineStyle(12, color, alpha * 0.28);
      g.strokeRoundedRect(-meta.displayW * 0.52, -meta.displayH * 0.52, meta.displayW * 1.04, meta.displayH * 1.04, 16);
      g.lineStyle(4, color, alpha);
      g.strokeRoundedRect(-meta.displayW * 0.5, -meta.displayH * 0.5, meta.displayW, meta.displayH, 14);
    }
    releaseDraggedTile() {
      const dragged = this.draggedTile;
      if (!dragged) return;
      dragged.dragging = false;
      this.draggedTile = null;
      this.previewPill.setVisible(false);
      for (const t of this.tiles) {
        t.glow.clear();
      }
      const target = this.hoverTargetTile;
      this.hoverTargetTile = null;
      if (target && this.tiles.includes(target)) {
        const dist = Math.hypot(dragged.x - target.x, dragged.y - target.y);
        const threshold = dragged.type === target.type ? 112 : 92;
        if (dist <= threshold) {
          this.executeMergeAttempt(dragged, target);
          return;
        }
      }
      this.snapTileToTrack(dragged);
    }
    snapTileToTrack(tile) {
      const nearest = findNearestTrackPoint(tile.x, tile.y);
      tile.track = nearest.track;
      tile.dist = nearest.dist;
      const pt = sampleTrack(tile.track, tile.dist);
      tile.x = pt.x;
      tile.y = pt.y;
      this.tweens.add({
        targets: tile.container,
        x: pt.x,
        y: pt.y,
        scaleX: 1,
        scaleY: 1,
        duration: 160,
        ease: "Back.easeOut"
      });
    }
    attemptMergeById(tileIdA, tileIdB) {
      if (this.screen !== "playing" || this.jamTimer > 0) return "invalid";
      const a = this.tiles.find((t) => t.id === tileIdA);
      const b = this.tiles.find((t) => t.id === tileIdB);
      if (!a || !b || a === b) return "invalid";
      return this.executeMergeAttempt(a, b);
    }
    executeMergeAttempt(a, b) {
      if (a.type !== b.type) {
        this.triggerCompactorJam(a, b);
        return "jammed";
      }
      const sum = a.coeff + b.coeff;
      const inCompactor = isInCompactorZone(b.x, b.y) || isInCompactorZone(a.x, a.y);
      this.streak += 1;
      const basePts = sum === 0 ? 150 : 100;
      const compactorBonus = inCompactor ? 50 : 0;
      const streakBonus = Math.min(100, (this.streak - 1) * 20);
      const earned = basePts + compactorBonus + streakBonus;
      this.score += earned;
      this.shiftScore += earned;
      const fxX = b.x;
      const fxY = b.y;
      const meta = TERM_META[a.type];
      const idxA = this.tiles.indexOf(a);
      if (idxA !== -1) this.tiles.splice(idxA, 1);
      a.container.destroy();
      if (sum === 0) {
        const idxB = this.tiles.indexOf(b);
        if (idxB !== -1) this.tiles.splice(idxB, 1);
        b.container.destroy();
        factoryAudio.play("cancel");
        this.spawnParticles(fxX, fxY, 62932, 24);
        this.spawnParticles(fxX, fxY, 16777215, 12);
        this.spawnFloatingCallout(fxX, fxY - 12, `0 \u2014 CANCELED!  +${earned}`, "#72ffdf");
        this.vibrate(20);
        this.updateHud();
        this.checkShiftComplete();
        return "canceled";
      }
      b.coeff = sum;
      b.label.setText(formatTerm(b.type, sum));
      b.label.setColor(sum < 0 ? "#ffe08a" : "#ffffff");
      this.tweens.add({
        targets: b.container,
        scaleX: 1.24,
        scaleY: 1.24,
        duration: 120,
        yoyo: true,
        ease: "Back.easeOut"
      });
      factoryAudio.play("merge", 1 + Math.min(0.25, (this.streak - 1) * 0.04));
      this.spawnParticles(fxX, fxY, 3731325, 18);
      this.spawnParticles(fxX, fxY, meta.accentHex, 12);
      const callout = inCompactor ? `${formatTerm(b.type, sum)}!  +${earned} (COMPACTOR!)` : `${formatTerm(b.type, sum)}!  +${earned}`;
      this.spawnFloatingCallout(fxX, fxY - 26, callout, "#7dffb2");
      this.vibrate(15);
      this.updateHud();
      this.checkShiftComplete();
      return "merged";
    }
    triggerCompactorJam(a, b) {
      this.jams += 1;
      this.streak = 0;
      this.jamTimer = this.jamDuration;
      factoryAudio.play("jam");
      this.cameras.main.shake(260, 9e-3);
      this.vibrate([35, 30, 35]);
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      this.spawnParticles(midX, midY, 16726876, 22);
      this.spawnParticles(midX, midY, 16757548, 10);
      this.spawnFloatingCallout(midX, midY - 24, "JAMMED! UNLIKE TERMS", "#ff6b81");
      for (const t of [a, b]) {
        t.sprite.setTint(16726876).setTintMode(import_phaser.default.TintModes.FILL);
        this.time.delayedCall(260, () => {
          if (t.sprite && t.sprite.active) {
            t.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
          }
        });
      }
      a.x = import_phaser.default.Math.Clamp(a.x + (a.x < b.x ? -68 : 68), 96, VIRTUAL_W - 96);
      a.y = import_phaser.default.Math.Clamp(a.y + (a.y < b.y ? -44 : 44), 160, 590);
      this.snapTileToTrack(a);
      this.jamReasonText.setText(getUnlikeReason(a.type, b.type));
      this.jamBanner.setVisible(true);
      this.updateHud();
    }
    checkShiftComplete() {
      const remaining = this.tiles.map((t) => ({ type: t.type, coeff: t.coeff }));
      if (isFullySimplified(remaining) && !this.shiftClearPending) {
        this.shiftClearPending = true;
        factoryAudio.play("clear");
        this.persistProgress();
        this.time.delayedCall(550, () => {
          if (this.screen !== "playing") return;
          this.shiftClearPending = false;
          if (this.currentShiftIndex >= SHIFTS.length - 1) {
            this.screen = "victory";
            this.showVictoryOverlay();
          } else {
            this.screen = "shift_clear";
            this.showShiftClearOverlay();
          }
        });
      }
    }
    spawnParticles(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.5;
        const speed = 70 + Math.random() * 190;
        const life = 0.35 + Math.random() * 0.32;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life,
          maxLife: life,
          size: 3 + Math.random() * 4.5,
          color
        });
      }
    }
    spawnFloatingCallout(x, y, text, color) {
      const label = this.add.text(x, y, text, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "21px",
        fontStyle: "bold",
        color,
        stroke: "#090e14",
        strokeThickness: 5
      }).setOrigin(0.5);
      this.floatingLayer.add(label);
      this.tweens.add({
        targets: label,
        y: y - 54,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    vibrate(pattern) {
      try {
        navigator.vibrate?.(pattern);
      } catch {
      }
    }
    startShift(shiftIndex = 0) {
      this.overlayLayer.removeAll(true);
      this.jamBanner.setVisible(false);
      this.currentShiftIndex = Math.max(0, shiftIndex);
      this.activeShift = this.currentShiftIndex < SHIFTS.length ? SHIFTS[this.currentShiftIndex] : generateEndlessShift(this.currentShiftIndex + 1);
      this.screen = "playing";
      this.shiftScore = 0;
      this.jams = 0;
      this.jamTimer = 0;
      this.shiftClearPending = false;
      this.clearFloorEntities();
      this.buildGates(this.activeShift.activeGates);
      this.spawnShiftTiles(this.activeShift.terms);
      this.updateHud();
    }
    advanceToNextShift() {
      this.startShift(this.currentShiftIndex + 1);
    }
    updateHud() {
      const shiftLabel = this.currentShiftIndex < SHIFTS.length ? `SHIFT ${this.activeShift.id} / ${SHIFTS.length}` : `OVERTIME SHIFT ${this.activeShift.id}`;
      this.shiftBadgeText.setText(shiftLabel);
      this.shiftSubText.setText(this.activeShift.subtitle);
      const srcExpr = formatExpression(this.activeShift.terms, true);
      this.sourceExprText.setText(`SIMPLIFY:  ${srcExpr}`);
      const currentTerms = this.tiles.map((t) => ({ type: t.type, coeff: t.coeff }));
      const curExpr = formatExpression(currentTerms, false);
      const mergesLeft = countRemainingMerges(currentTerms);
      this.floorExprText.setText(
        mergesLeft === 0 ? `SIMPLIFIED:  ${curExpr}   \u2713` : `FLOOR: ${curExpr}   \u2022   MERGES LEFT: ${mergesLeft}`
      );
      this.floorExprText.setColor(mergesLeft === 0 ? "#5affad" : "#7de8b8");
      this.scoreText.setText(`SCORE: ${this.score}`);
      this.streakText.setText(`STREAK: \xD7${this.streak}`);
      this.hintText.setText(this.activeShift.hint);
    }
    showTitleOverlay() {
      this.overlayLayer.removeAll(true);
      const scrim = this.add.rectangle(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W, VIRTUAL_H, 461842, 0.56);
      scrim.setInteractive();
      const card = this.add.container(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5 + 10);
      const panel = this.add.graphics();
      panel.fillStyle(1120804, 0.95);
      panel.lineStyle(3, 58836, 0.9);
      panel.fillRoundedRect(-370, -215, 740, 430, 16);
      panel.strokeRoundedRect(-370, -215, 740, 430, 16);
      panel.fillStyle(58836, 0.14);
      panel.fillRoundedRect(-366, -211, 732, 86, { tl: 13, tr: 13, bl: 0, br: 0 });
      const title = this.add.text(0, -166, "TERM FUSION FACTORY", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "46px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#06151c",
        strokeThickness: 6
      }).setOrigin(0.5);
      const sub = this.add.text(0, -118, "GRADE 6 MATH  \u2022  COMBINING LIKE TERMS & EQUIVALENT EXPRESSIONS", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#00e5d4",
        letterSpacing: 1
      }).setOrigin(0.5);
      const types = [
        { type: "x2", x: -246, sample: "2x\xB2", desc: "x\xB2 Plate" },
        { type: "x", x: -82, sample: "3x", desc: "x Rod" },
        { type: "y", x: 82, sample: "4y", desc: "y Hex" },
        { type: "const", x: 246, sample: "5", desc: "Unit Cube" }
      ];
      const legendNodes = [];
      for (const item of types) {
        const meta = TERM_META[item.type];
        const box = this.add.graphics();
        box.fillStyle(1582388, 0.95);
        box.lineStyle(2, meta.accentHex, 0.65);
        box.fillRoundedRect(item.x - 72, -84, 144, 114, 10);
        box.strokeRoundedRect(item.x - 72, -84, 144, 114, 10);
        const spr = this.add.image(item.x, -42, meta.textureKey).setScale(SPRITE_SCALES[item.type] * 0.62);
        const val = this.add.text(item.x, -42, item.sample, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "18px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#0a0f14",
          strokeThickness: 4
        }).setOrigin(0.5);
        const lbl = this.add.text(item.x, 12, item.desc, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: meta.accentCss
        }).setOrigin(0.5);
        legendNodes.push(box, spr, val, lbl);
      }
      const rules = this.add.text(
        0,
        66,
        "Drag matching tile shapes together to add their coefficients.\nFlip diverter gates to route tracks \u2014 fusing unlike shapes jams the compactor!",
        {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "17px",
          color: "#d4e4f5",
          align: "center",
          lineSpacing: 6
        }
      ).setOrigin(0.5);
      const startBtn = this.createPrimaryButton(0, 152, 260, 58, "START SHIFT", 51623, () => {
        factoryAudio.unlockAndStartBgm();
        factoryAudio.play("ui");
        this.startShift(0);
      });
      card.add([panel, title, sub, ...legendNodes, rules, startBtn]);
      this.overlayLayer.add([scrim, card]);
    }
    showShiftClearOverlay() {
      this.overlayLayer.removeAll(true);
      const scrim = this.add.rectangle(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W, VIRTUAL_H, 461842, 0.62);
      scrim.setInteractive();
      const card = this.add.container(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5 + 10);
      const panel = this.add.graphics();
      panel.fillStyle(1121318, 0.97);
      panel.lineStyle(3, 3731325, 1);
      panel.fillRoundedRect(-340, -195, 680, 390, 16);
      panel.strokeRoundedRect(-340, -195, 680, 390, 16);
      const stars = this.jams === 0 ? "\u2605\u2605\u2605" : this.jams === 1 ? "\u2605\u2605\u2606" : "\u2605\u2606\u2606";
      const effLabel = this.jams === 0 ? "PERFECT EFFICIENCY!" : `${this.jams} COMPACTOR JAM${this.jams > 1 ? "S" : ""}`;
      const heading = this.add.text(0, -148, `SHIFT ${this.activeShift.id} COMPLETE!`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "36px",
        fontStyle: "bold",
        color: "#5affad"
      }).setOrigin(0.5);
      const starText = this.add.text(0, -98, `${stars}   ${effLabel}`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ffd84d"
      }).setOrigin(0.5);
      const eqBox = this.add.graphics();
      eqBox.fillStyle(1517366, 1);
      eqBox.lineStyle(2, 3731325, 0.55);
      eqBox.fillRoundedRect(-296, -64, 592, 114, 10);
      eqBox.strokeRoundedRect(-296, -64, 592, 114, 10);
      const srcExpr = formatExpression(this.activeShift.terms, true);
      const tgtExpr = formatExpression(computeTargetTerms(this.activeShift.terms), false);
      const eqLabel = this.add.text(0, -40, "EQUIVALENT SIMPLIFIED EXPRESSION", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "13px",
        fontStyle: "bold",
        color: "#88b2d4",
        letterSpacing: 1
      }).setOrigin(0.5);
      const eqText = this.add.text(0, 6, `${srcExpr}   =   ${tgtExpr}`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "25px",
        fontStyle: "bold",
        color: "#ffffff",
        wordWrap: { width: 560 },
        align: "center"
      }).setOrigin(0.5);
      const scoreLine = this.add.text(0, 76, `SHIFT SCORE: +${this.shiftScore}    \u2022    TOTAL SCORE: ${this.score}`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffb32c"
      }).setOrigin(0.5);
      const nextBtn = this.createPrimaryButton(0, 140, 250, 56, "NEXT SHIFT \u2192", 51623, () => {
        factoryAudio.play("ui");
        this.advanceToNextShift();
      });
      card.add([panel, heading, starText, eqBox, eqLabel, eqText, scoreLine, nextBtn]);
      this.overlayLayer.add([scrim, card]);
    }
    showVictoryOverlay() {
      this.overlayLayer.removeAll(true);
      const scrim = this.add.rectangle(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5, VIRTUAL_W, VIRTUAL_H, 461842, 0.68);
      scrim.setInteractive();
      const card = this.add.container(VIRTUAL_W * 0.5, VIRTUAL_H * 0.5 + 10);
      const panel = this.add.graphics();
      panel.fillStyle(1121318, 0.97);
      panel.lineStyle(3, 16757548, 1);
      panel.fillRoundedRect(-350, -195, 700, 390, 16);
      panel.strokeRoundedRect(-350, -195, 700, 390, 16);
      const heading = this.add.text(0, -138, "FACTORY SHIFT MASTERED!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "38px",
        fontStyle: "bold",
        color: "#ffd84d"
      }).setOrigin(0.5);
      const sub = this.add.text(0, -84, "You simplified every algebra line cleanly across all shifts!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "18px",
        color: "#d4e6f7"
      }).setOrigin(0.5);
      const srcExpr = formatExpression(this.activeShift.terms, true);
      const tgtExpr = formatExpression(computeTargetTerms(this.activeShift.terms), false);
      const eqText = this.add.text(0, -24, `Final Line:  ${srcExpr}  =  ${tgtExpr}`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#5affad",
        wordWrap: { width: 620 },
        align: "center"
      }).setOrigin(0.5);
      const scoreSummary = this.add.text(0, 44, `TOTAL SCORE: ${this.score}   \u2022   HIGH SCORE: ${Math.max(this.highScore, this.score)}`, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "22px",
        fontStyle: "bold",
        color: "#ffb32c"
      }).setOrigin(0.5);
      const overtimeBtn = this.createPrimaryButton(-136, 132, 236, 56, "OVERTIME SHIFT", 51623, () => {
        factoryAudio.play("ui");
        this.advanceToNextShift();
      });
      const replayBtn = this.createPrimaryButton(136, 132, 236, 56, "REPLAY SHIFT 1", 3894949, () => {
        factoryAudio.play("ui");
        this.score = 0;
        this.streak = 0;
        this.startShift(0);
      });
      card.add([panel, heading, sub, eqText, scoreSummary, overtimeBtn, replayBtn]);
      this.overlayLayer.add([scrim, card]);
    }
    createPrimaryButton(x, y, w, h, label, color, onClick) {
      const c = this.add.container(x, y);
      const bg = this.add.graphics();
      const draw = (hover) => {
        bg.clear();
        bg.fillStyle(color, hover ? 1 : 0.88);
        bg.lineStyle(2, 16777215, hover ? 0.95 : 0.5);
        bg.fillRoundedRect(-w * 0.5, -h * 0.5, w, h, 10);
        bg.strokeRoundedRect(-w * 0.5, -h * 0.5, w, h, 10);
      };
      draw(false);
      const txt = this.add.text(0, 0, label, {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "21px",
        fontStyle: "bold",
        color: "#07141a"
      }).setOrigin(0.5);
      c.add([bg, txt]);
      c.setSize(w, h);
      c.setInteractive({ useHandCursor: true });
      c.on("pointerover", () => draw(true));
      c.on("pointerout", () => draw(false));
      c.on("pointerdown", () => onClick());
      return c;
    }
    stepSimulation(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(0.05, Math.max(0, dt));
      this.compactorPulse += clampedDt;
      if (this.jamTimer > 0) {
        this.jamTimer = Math.max(0, this.jamTimer - clampedDt);
        const frac = this.jamTimer / this.jamDuration;
        this.jamBarFill.clear();
        this.jamBarFill.fillStyle(16730982, 1);
        this.jamBarFill.fillRoundedRect(-280, 22, 560 * frac, 7, 3);
        if (this.jamTimer <= 0) {
          this.jamBanner.setVisible(false);
        }
      }
      const speed = this.screen === "title" ? 38 : this.activeShift.speed;
      if (this.jamTimer <= 0) {
        this.beltOffset += speed * clampedDt;
      }
      if (this.jamTimer <= 0) {
        for (const tile of this.tiles) {
          if (tile.dragging) continue;
          const localSpeed = isInCompactorZone(tile.x, tile.y) ? speed * 0.62 : speed;
          tile.dist += localSpeed * clampedDt;
          const seg = TRACKS[tile.track];
          if (tile.dist >= seg.totalLength) {
            const overflow = tile.dist - seg.totalLength;
            let nextTrack = seg.nextTrack;
            if (seg.endGateId) {
              const gv = this.gates.find((g) => g.state.id === seg.endGateId);
              if (gv && gv.state.enabled) {
                nextTrack = gv.state.flipped ? gv.state.altTarget : gv.state.defaultTarget;
              }
            }
            tile.track = nextTrack;
            tile.dist = overflow;
          }
          const pos = sampleTrack(tile.track, tile.dist);
          tile.x = pos.x;
          tile.y = pos.y;
          tile.container.setPosition(tile.x, tile.y);
        }
        for (let i = 0; i < this.tiles.length; i++) {
          const a = this.tiles[i];
          if (a.dragging) continue;
          for (let j = i + 1; j < this.tiles.length; j++) {
            const b = this.tiles[j];
            if (b.dragging || a.track !== b.track) continue;
            const diff = b.dist - a.dist;
            const minSep = 112;
            if (Math.abs(diff) < minSep) {
              const push = (minSep - Math.abs(diff)) * 0.14;
              if (diff >= 0) {
                b.dist += push;
              } else {
                a.dist += push;
              }
            }
          }
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= clampedDt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vx *= 0.94;
        p.vy *= 0.94;
      }
      this.drawBeltTreads();
      const hoveringInCompactor = this.draggedTile !== null && this.hoverTargetTile !== null && (isInCompactorZone(this.draggedTile.x, this.draggedTile.y) || isInCompactorZone(this.hoverTargetTile.x, this.hoverTargetTile.y));
      this.drawCompactorPad(
        hoveringInCompactor && this.hoverIsMatch,
        this.jamTimer > 0 || hoveringInCompactor && !this.hoverIsMatch
      );
      this.renderFxLayer();
    }
    renderFxLayer() {
      const g = this.fxGfx;
      g.clear();
      if (this.draggedTile && this.hoverTargetTile) {
        const a = this.draggedTile;
        const b = this.hoverTargetTile;
        const color = this.hoverIsMatch ? 3731325 : 16726876;
        g.lineStyle(5, color, 0.85);
        g.lineBetween(a.x, a.y, b.x, b.y);
        g.lineStyle(12, color, 0.22);
        g.lineBetween(a.x, a.y, b.x, b.y);
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        g.fillStyle(p.color, alpha);
        g.fillCircle(p.x, p.y, p.size * alpha);
      }
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    getStateSnapshot() {
      const currentTerms = this.tiles.map((t) => ({ type: t.type, coeff: t.coeff }));
      return {
        screen: this.screen,
        score: this.score,
        highScore: Math.max(this.highScore, this.score),
        lives: Math.max(0, 3 - this.jams),
        shift: this.activeShift.id,
        totalShifts: SHIFTS.length,
        streak: this.streak,
        jams: this.jams,
        jammed: this.jamTimer > 0,
        mergesLeft: countRemainingMerges(currentTerms),
        sourceExpression: formatExpression(this.activeShift.terms, true),
        currentExpression: formatExpression(currentTerms, false),
        targetExpression: formatExpression(computeTargetTerms(this.activeShift.terms), false),
        tiles: this.tiles.map((t) => ({
          id: t.id,
          type: t.type,
          coeff: t.coeff,
          label: formatTerm(t.type, t.coeff),
          x: Math.round(t.x),
          y: Math.round(t.y),
          track: t.track
        })),
        gates: this.gates.map((gv) => ({
          id: gv.state.id,
          flipped: gv.state.flipped,
          enabled: gv.state.enabled
        })),
        player: {
          x: Math.round(this.pointerStageX),
          y: Math.round(this.pointerStageY),
          draggingTileId: this.draggedTile ? this.draggedTile.id : null
        }
      };
    }
    registerWindowHandle() {
      const scene = this;
      window.game = {
        get state() {
          return scene.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.round(seconds * 60));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            scene.stepSimulation(dt);
          }
        },
        pause() {
          scene.paused = true;
        },
        resume() {
          scene.paused = false;
        },
        startShift(shiftIndex = 0) {
          scene.startShift(shiftIndex);
        },
        toggleGate(gateId) {
          return scene.toggleGate(gateId);
        },
        attemptMerge(tileIdA, tileIdB) {
          return scene.attemptMergeById(tileIdA, tileIdB);
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    const parent = document.getElementById("game-container") ?? document.body;
    const config = {
      type: import_phaser2.default.AUTO,
      parent,
      backgroundColor: "#141a22",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth || 1280,
        height: window.innerHeight || 720
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        roundPixels: false
      },
      scene: [FactoryScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWl5ZUxwZi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvRmFjdG9yeVNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vc3JjL2FsZ2VicmEudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2NvbnZleW9yLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgRmFjdG9yeVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRmFjdG9yeVNjZW5lJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gRW5zdXJlIG9mZmxpbmUgQ2hha3JhUGV0Y2ggQGZvbnQtZmFjZSBmb250cyBhcmUgcmVhZHkgYmVmb3JlIFBoYXNlciByZW5kZXJzIHRleHRcbiAgdHJ5IHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gUHJvY2VlZCBpZiBGb250IExvYWRpbmcgQVBJIGlzIHVuYXZhaWxhYmxlXG4gIH1cblxuICBjb25zdCBwYXJlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZS1jb250YWluZXInKSA/PyBkb2N1bWVudC5ib2R5O1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzE0MWEyMicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGggfHwgMTI4MCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0IHx8IDcyMCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcm91bmRQaXhlbHM6IGZhbHNlLFxuICAgIH0sXG4gICAgc2NlbmU6IFtGYWN0b3J5U2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHtcbiAgVEVSTV9NRVRBLFxuICBjb21wdXRlVGFyZ2V0VGVybXMsXG4gIGNvdW50UmVtYWluaW5nTWVyZ2VzLFxuICBmb3JtYXRFeHByZXNzaW9uLFxuICBmb3JtYXRUZXJtLFxuICBnZXRVbmxpa2VSZWFzb24sXG4gIGlzRnVsbHlTaW1wbGlmaWVkLFxufSBmcm9tICcuLi9hbGdlYnJhJztcbmltcG9ydCB7IGZhY3RvcnlBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIENPTVBBQ1RPUl9aT05FLFxuICBUUkFDS1MsXG4gIFZJUlRVQUxfSCxcbiAgVklSVFVBTF9XLFxuICBjcmVhdGVJbml0aWFsR2F0ZXMsXG4gIGZpbmROZWFyZXN0VHJhY2tQb2ludCxcbiAgaXNJbkNvbXBhY3RvclpvbmUsXG4gIHNhbXBsZVRyYWNrLFxufSBmcm9tICcuLi9jb252ZXlvcic7XG5pbXBvcnQgeyBTSElGVFMsIGdlbmVyYXRlRW5kbGVzc1NoaWZ0IH0gZnJvbSAnLi4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHtcbiAgRGl2ZXJ0ZXJHYXRlU3RhdGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIFNoaWZ0Q29uZmlnLFxuICBUZXJtU3BlYyxcbiAgVGVybVR5cGUsXG4gIFRyYWNrSWQsXG59IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBoaWdoZXN0U2hpZnQ6IDEsXG59O1xuXG5jb25zdCBTUFJJVEVfU0NBTEVTOiBSZWNvcmQ8VGVybVR5cGUsIG51bWJlcj4gPSB7XG4gIHgyOiAwLjM2LFxuICB4OiAwLjM3LFxuICB5OiAwLjMxLFxuICBjb25zdDogMC4yNyxcbn07XG5cbmludGVyZmFjZSBUaWxlRW50aXR5IHtcbiAgaWQ6IG51bWJlcjtcbiAgdHlwZTogVGVybVR5cGU7XG4gIGNvZWZmOiBudW1iZXI7XG4gIHRyYWNrOiBUcmFja0lkO1xuICBkaXN0OiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBkcmFnZ2luZzogYm9vbGVhbjtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzaGFkb3c6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgZ2xvdzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgbGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5pbnRlcmZhY2UgR2F0ZVZpc3VhbCB7XG4gIHN0YXRlOiBEaXZlcnRlckdhdGVTdGF0ZTtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBodWI6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgYXJyb3dHZng6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYmFkZ2U6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xufVxuXG5pbnRlcmZhY2UgUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEZhY3RvcnlTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIC8vIExheW91dFxuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN0YWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBzdGFnZVNjYWxlID0gMTtcbiAgcHJpdmF0ZSBzdGFnZVggPSAwO1xuICBwcml2YXRlIHN0YWdlWSA9IDA7XG5cbiAgLy8gV29ybGQgbGF5ZXJzIGluc2lkZSBzdGFnZVxuICBwcml2YXRlIHRyYWNrR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJlbHRUcmVhZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjb21wYWN0b3JHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY29tcGFjdG9yTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBnYXRlTGF5ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHRpbGVMYXllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZmxvYXRpbmdMYXllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgaHVkTGF5ZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIG92ZXJsYXlMYXllciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG5cbiAgLy8gSFVEIGVsZW1lbnRzXG4gIHByaXZhdGUgc2hpZnRCYWRnZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzaGlmdFN1YlRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzb3VyY2VFeHByVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGZsb29yRXhwclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzY29yZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBzdHJlYWtUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgbXV0ZUJ0blRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBoaW50VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIEphbSBiYW5uZXIgZWxlbWVudHNcbiAgcHJpdmF0ZSBqYW1CYW5uZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGphbVJlYXNvblRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBqYW1CYXJGaWxsITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIE1hZ25ldGljIHByZXZpZXcgcGlsbFxuICBwcml2YXRlIHByZXZpZXdQaWxsITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBwcmV2aWV3QmchOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcHJldmlld1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcblxuICAvLyBSdW50aW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgY3VycmVudFNoaWZ0SW5kZXggPSAwO1xuICBwcml2YXRlIGFjdGl2ZVNoaWZ0OiBTaGlmdENvbmZpZyA9IFNISUZUU1swXTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc2hpZnRTY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBoaWdoZXN0U2hpZnQgPSAxO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgamFtcyA9IDA7XG4gIHByaXZhdGUgamFtVGltZXIgPSAwO1xuICBwcml2YXRlIGphbUR1cmF0aW9uID0gMS44O1xuICBwcml2YXRlIGJlbHRPZmZzZXQgPSAwO1xuICBwcml2YXRlIGNvbXBhY3RvclB1bHNlID0gMDtcbiAgcHJpdmF0ZSBuZXh0VGlsZUlkID0gMTtcbiAgcHJpdmF0ZSBzaGlmdENsZWFyUGVuZGluZyA9IGZhbHNlO1xuXG4gIHByaXZhdGUgdGlsZXM6IFRpbGVFbnRpdHlbXSA9IFtdO1xuICBwcml2YXRlIGdhdGVzOiBHYXRlVmlzdWFsW10gPSBbXTtcbiAgcHJpdmF0ZSBwYXJ0aWNsZXM6IFBhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBkcmFnZ2VkVGlsZTogVGlsZUVudGl0eSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdPZmZzZXRYID0gMDtcbiAgcHJpdmF0ZSBkcmFnT2Zmc2V0WSA9IDA7XG4gIHByaXZhdGUgaG92ZXJUYXJnZXRUaWxlOiBUaWxlRW50aXR5IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaG92ZXJJc01hdGNoID0gZmFsc2U7XG4gIHByaXZhdGUgcG9pbnRlclN0YWdlWCA9IFZJUlRVQUxfVyAqIDAuNTtcbiAgcHJpdmF0ZSBwb2ludGVyU3RhZ2VZID0gVklSVFVBTF9IICogMC41O1xuXG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcjogKChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcignRmFjdG9yeVNjZW5lJyk7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZmFjdG9yeV9mbG9vcicsICdhc3NldHMvYmFja2dyb3VuZHMvZmFjdG9yeV9mbG9vci5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RpbGVfeDInLCAnYXNzZXRzL3Nwcml0ZXMvdGlsZV94Mi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RpbGVfeCcsICdhc3NldHMvc3ByaXRlcy90aWxlX3gucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0aWxlX3knLCAnYXNzZXRzL3Nwcml0ZXMvdGlsZV95LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGlsZV9jb25zdCcsICdhc3NldHMvc3ByaXRlcy90aWxlX2NvbnN0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGl2ZXJ0ZXJfZ2F0ZScsICdhc3NldHMvc3ByaXRlcy9kaXZlcnRlcl9nYXRlLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHNpbmdsZXRvbiBzY2VuZSBzdGF0ZSBjbGVhbmx5XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jdXJyZW50U2hpZnRJbmRleCA9IDA7XG4gICAgdGhpcy5hY3RpdmVTaGlmdCA9IFNISUZUU1swXTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnNoaWZ0U2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmphbXMgPSAwO1xuICAgIHRoaXMuamFtVGltZXIgPSAwO1xuICAgIHRoaXMuYmVsdE9mZnNldCA9IDA7XG4gICAgdGhpcy5uZXh0VGlsZUlkID0gMTtcbiAgICB0aGlzLnNoaWZ0Q2xlYXJQZW5kaW5nID0gZmFsc2U7XG4gICAgdGhpcy50aWxlcyA9IFtdO1xuICAgIHRoaXMuZ2F0ZXMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcyA9IFtdO1xuICAgIHRoaXMuZHJhZ2dlZFRpbGUgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJUYXJnZXRUaWxlID0gbnVsbDtcblxuICAgIC8vIFByZWxvYWQgYXVkaW8gYnVmZmVyc1xuICAgIHZvaWQgZmFjdG9yeUF1ZGlvLnByZWxvYWQoKTtcblxuICAgIC8vIEh5ZHJhdGUgc2F2ZWQgcmVjb3Jkc1xuICAgIHZvaWQgdGhpcy5oeWRyYXRlU2F2ZSgpO1xuXG4gICAgLy8gRnVsbC1ibGVlZCBmYWN0b3J5IGZsb29yIGJhY2tncm91bmRcbiAgICB0aGlzLmJnID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2ZhY3RvcnlfZmxvb3InKS5zZXRPcmlnaW4oMC41KTtcblxuICAgIC8vIFZpcnR1YWwgMTI4MHg3MjAgc3RhZ2UgY29udGFpbmVyXG4gICAgdGhpcy5zdGFnZSA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcblxuICAgIHRoaXMudHJhY2tHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuYmVsdFRyZWFkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLmNvbXBhY3RvckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgdGhpcy5jb21wYWN0b3JMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dChDT01QQUNUT1JfWk9ORS54LCBDT01QQUNUT1JfWk9ORS55IC0gQ09NUEFDVE9SX1pPTkUuaCAqIDAuNSAtIDEyLCAnTUFHTkVUSUMgQ09NUEFDVE9SICAoKzUwIEJPTlVTKScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzZiZjdjOCcsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwZTE4MjFlNicsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogOCwgeTogMiB9LFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiAxLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuZ2F0ZUxheWVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMudGlsZUxheWVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRoaXMuZmxvYXRpbmdMYXllciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLmh1ZExheWVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuICAgIHRoaXMub3ZlcmxheUxheWVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApO1xuXG4gICAgdGhpcy5zdGFnZS5hZGQoW1xuICAgICAgdGhpcy50cmFja0dmeCxcbiAgICAgIHRoaXMuYmVsdFRyZWFkR2Z4LFxuICAgICAgdGhpcy5jb21wYWN0b3JHZngsXG4gICAgICB0aGlzLmNvbXBhY3RvckxhYmVsLFxuICAgICAgdGhpcy5nYXRlTGF5ZXIsXG4gICAgICB0aGlzLnRpbGVMYXllcixcbiAgICAgIHRoaXMuZnhHZngsXG4gICAgICB0aGlzLmZsb2F0aW5nTGF5ZXIsXG4gICAgICB0aGlzLmh1ZExheWVyLFxuICAgICAgdGhpcy5vdmVybGF5TGF5ZXIsXG4gICAgXSk7XG5cbiAgICB0aGlzLmRyYXdTdGF0aWNUcmFja3MoKTtcbiAgICB0aGlzLmRyYXdDb21wYWN0b3JQYWQoZmFsc2UsIGZhbHNlKTtcbiAgICB0aGlzLmJ1aWxkSHVkKCk7XG4gICAgdGhpcy5idWlsZEphbUJhbm5lcigpO1xuICAgIHRoaXMuYnVpbGRQcmV2aWV3UGlsbCgpO1xuICAgIHRoaXMuYmluZElucHV0RXZlbnRzKCk7XG5cbiAgICAvLyBEZW1vIHRpbGVzIGdsaWRpbmcgb24gdGhlIGxpdmUgZmFjdG9yeSBmbG9vciBiZWhpbmQgdGhlIHRpdGxlIHNjcmVlblxuICAgIHRoaXMuc2V0dXBEZW1vRmxvb3IoKTtcbiAgICB0aGlzLnNob3dUaXRsZU92ZXJsYXkoKTtcblxuICAgIC8vIEluaXRpYWwgbGF5b3V0ICYgcmVzaXplIGxpc3RlbmVyXG4gICAgdGhpcy5hcHBseUxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcblxuICAgIC8vIFJlZ2lzdGVyIHdpbmRvdy5nYW1lIGRldGVybWluaXN0aWMgdGVzdCBoYW5kbGVcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG5cbiAgICAvLyBDbGVhbiB1cCBsaXN0ZW5lcnMgb24gc2h1dGRvd25cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnJlc2l6ZUhhbmRsZXIpIHtcbiAgICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgICAgIHRoaXMucmVzaXplSGFuZGxlciA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKSB7XG4gICAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSgpO1xuICAgICAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSBudWxsO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhc3luYyBoeWRyYXRlU2F2ZSgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVEYXRhPigndGVybV9mdXNpb25fc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAocmF3ICYmIHR5cGVvZiByYXcgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gcmF3LmhpZ2hTY29yZSA6IDA7XG4gICAgICAgIHRoaXMuaGlnaGVzdFNoaWZ0ID0gTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0U2hpZnQpID8gTWF0aC5tYXgoMSwgcmF3LmhpZ2hlc3RTaGlmdCkgOiAxO1xuICAgICAgfVxuICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICAgKCkgPT4gKHtcbiAgICAgICAgICB0ZXJtX2Z1c2lvbl9zYXZlOiB7XG4gICAgICAgICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICAgICAgICBoaWdoZXN0U2hpZnQ6IE1hdGgubWF4KHRoaXMuaGlnaGVzdFNoaWZ0LCB0aGlzLmN1cnJlbnRTaGlmdEluZGV4ICsgMSksXG4gICAgICAgICAgfSxcbiAgICAgICAgfSksXG4gICAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICAgKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGxiYWNrIHRvIGluLW1lbW9yeSBkZWZhdWx0c1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgcGVyc2lzdFByb2dyZXNzKCk6IHZvaWQge1xuICAgIHRoaXMuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuaGlnaGVzdFNoaWZ0ID0gTWF0aC5tYXgodGhpcy5oaWdoZXN0U2hpZnQsIHRoaXMuY3VycmVudFNoaWZ0SW5kZXggKyAxKTtcbiAgICB2b2lkIHNhdmVTdGF0ZTxTYXZlRGF0YT4oJ3Rlcm1fZnVzaW9uX3NhdmUnLCB7XG4gICAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIGhpZ2hlc3RTaGlmdDogdGhpcy5oaWdoZXN0U2hpZnQsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmJnIHx8ICF0aGlzLnN0YWdlKSByZXR1cm47XG4gICAgY29uc3Qgc2FmZVcgPSBNYXRoLm1heCgzMjAsIHdpZHRoKTtcbiAgICBjb25zdCBzYWZlSCA9IE1hdGgubWF4KDI0MCwgaGVpZ2h0KTtcblxuICAgIC8vIENvdmVyIGZ1bGwgdmlld3BvcnQgd2l0aCBmYWN0b3J5X2Zsb29yICgyMDQ4eDEwMjQpXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHNhZmVXIC8gMjA0OCwgc2FmZUggLyAxMDI0KTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHNhZmVXICogMC41LCBzYWZlSCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG5cbiAgICAvLyBGaXQgMTI4MHg3MjAgdmlydHVhbCBzdGFnZSBjbGVhbmx5IGluc2lkZSB2aWV3cG9ydFxuICAgIHRoaXMuc3RhZ2VTY2FsZSA9IE1hdGgubWluKHNhZmVXIC8gVklSVFVBTF9XLCBzYWZlSCAvIFZJUlRVQUxfSCk7XG4gICAgdGhpcy5zdGFnZVggPSAoc2FmZVcgLSBWSVJUVUFMX1cgKiB0aGlzLnN0YWdlU2NhbGUpICogMC41O1xuICAgIHRoaXMuc3RhZ2VZID0gKHNhZmVIIC0gVklSVFVBTF9IICogdGhpcy5zdGFnZVNjYWxlKSAqIDAuNTtcbiAgICB0aGlzLnN0YWdlLnNldFBvc2l0aW9uKHRoaXMuc3RhZ2VYLCB0aGlzLnN0YWdlWSkuc2V0U2NhbGUodGhpcy5zdGFnZVNjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgdG9TdGFnZVBvaW50KHNjcmVlblg6IG51bWJlciwgc2NyZWVuWTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogKHNjcmVlblggLSB0aGlzLnN0YWdlWCkgLyB0aGlzLnN0YWdlU2NhbGUsXG4gICAgICB5OiAoc2NyZWVuWSAtIHRoaXMuc3RhZ2VZKSAvIHRoaXMuc3RhZ2VTY2FsZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3RhdGljVHJhY2tzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnRyYWNrR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGRyYXdQYXRoID0gKHB0czogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9Piwgd2lkdGg6IG51bWJlciwgY29sb3I6IG51bWJlciwgYWxwaGEgPSAxKSA9PiB7XG4gICAgICBnLmxpbmVTdHlsZSh3aWR0aCwgY29sb3IsIGFscGhhKTtcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyhwdHNbMF0ueCwgcHRzWzBdLnkpO1xuICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwdHMubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgZy5saW5lVG8ocHRzW2ldLngsIHB0c1tpXS55KTtcbiAgICAgIH1cbiAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgIH07XG5cbiAgICBjb25zdCBhbGxTZWdtZW50cyA9IE9iamVjdC52YWx1ZXMoVFJBQ0tTKTtcblxuICAgIC8vIE91dGVyIG1ldGFsbGljIHJhaWwgaG91c2luZ1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIGFsbFNlZ21lbnRzKSB7XG4gICAgICBkcmF3UGF0aChzZWcucG9pbnRzLCA2NiwgMHgxMDE2MWUsIDAuOTUpO1xuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBhbGxTZWdtZW50cykge1xuICAgICAgZHJhd1BhdGgoc2VnLnBvaW50cywgNjAsIDB4NGI1YzZlLCAwLjk1KTtcbiAgICB9XG4gICAgLy8gSW5uZXIgZGFyayBjb252ZXlvciBiZWx0IHN1cmZhY2VcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBhbGxTZWdtZW50cykge1xuICAgICAgZHJhd1BhdGgoc2VnLnBvaW50cywgNDgsIDB4MWIyNDJmLCAxKTtcbiAgICB9XG4gICAgLy8gU3VidGxlIGNlbnRlciBndWlkZSByYWlsIGxpbmVcbiAgICBmb3IgKGNvbnN0IHNlZyBvZiBhbGxTZWdtZW50cykge1xuICAgICAgZHJhd1BhdGgoc2VnLnBvaW50cywgMiwgMHgyZDNmNTIsIDAuOSk7XG4gICAgfVxuXG4gICAgLy8gSW50YWtlIGNodXRlIG1hcmtlciBvbiBmYXIgbGVmdFxuICAgIGcuZmlsbFN0eWxlKDB4MjgzNjQ1LCAxKTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweDZiODI5OSwgMSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoNjQsIDM0NCwgNTIsIDc2LCA4KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KDY0LCAzNDQsIDUyLCA3NiwgOCk7XG4gICAgZy5maWxsU3R5bGUoMHgwMGU1ZDQsIDAuODUpO1xuICAgIGcuZmlsbFRyaWFuZ2xlKDgyLCAzNjYsIDEwMiwgMzgyLCA4MiwgMzk4KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JlbHRUcmVhZHMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuYmVsdFRyZWFkR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGphbW1lZCA9IHRoaXMuamFtVGltZXIgPiAwO1xuICAgIGNvbnN0IGNoZXZyb25Db2xvciA9IGphbW1lZCA/IDB4ZmY0YjY2IDogMHgzYjUzNjk7XG4gICAgY29uc3Qgc3BhY2luZyA9IDM0O1xuXG4gICAgZm9yIChjb25zdCBzZWcgb2YgT2JqZWN0LnZhbHVlcyhUUkFDS1MpKSB7XG4gICAgICBjb25zdCBvZmZzZXQgPSAoKHRoaXMuYmVsdE9mZnNldCAlIHNwYWNpbmcpICsgc3BhY2luZykgJSBzcGFjaW5nO1xuICAgICAgZm9yIChsZXQgZCA9IG9mZnNldDsgZCA8IHNlZy50b3RhbExlbmd0aCAtIDg7IGQgKz0gc3BhY2luZykge1xuICAgICAgICBjb25zdCBwdCA9IHNhbXBsZVRyYWNrKHNlZy5pZCwgZCk7XG4gICAgICAgIGNvbnN0IGNvcyA9IE1hdGguY29zKHB0LmFuZ2xlKTtcbiAgICAgICAgY29uc3Qgc2luID0gTWF0aC5zaW4ocHQuYW5nbGUpO1xuICAgICAgICBjb25zdCBueCA9IC1zaW47XG4gICAgICAgIGNvbnN0IG55ID0gY29zO1xuXG4gICAgICAgIC8vIENoZXZyb24gcG9pbnRpbmcgYWxvbmcgY29udmV5b3IgZGlyZWN0aW9uXG4gICAgICAgIGNvbnN0IHRpcFggPSBwdC54ICsgY29zICogNjtcbiAgICAgICAgY29uc3QgdGlwWSA9IHB0LnkgKyBzaW4gKiA2O1xuICAgICAgICBjb25zdCBsZWZ0WCA9IHB0LnggLSBjb3MgKiA0ICsgbnggKiAxMztcbiAgICAgICAgY29uc3QgbGVmdFkgPSBwdC55IC0gc2luICogNCArIG55ICogMTM7XG4gICAgICAgIGNvbnN0IHJpZ2h0WCA9IHB0LnggLSBjb3MgKiA0IC0gbnggKiAxMztcbiAgICAgICAgY29uc3QgcmlnaHRZID0gcHQueSAtIHNpbiAqIDQgLSBueSAqIDEzO1xuXG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgY2hldnJvbkNvbG9yLCBqYW1tZWQgPyAwLjU1IDogMC43Mik7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKGxlZnRYLCBsZWZ0WSk7XG4gICAgICAgIGcubGluZVRvKHRpcFgsIHRpcFkpO1xuICAgICAgICBnLmxpbmVUbyhyaWdodFgsIHJpZ2h0WSk7XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0NvbXBhY3RvclBhZChoaWdobGlnaHRHcmVlbjogYm9vbGVhbiwgaGlnaGxpZ2h0UmVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuY29tcGFjdG9yR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgeCwgeSwgdywgaCB9ID0gQ09NUEFDVE9SX1pPTkU7XG4gICAgY29uc3QgbGVmdCA9IHggLSB3ICogMC41O1xuICAgIGNvbnN0IHRvcCA9IHkgLSBoICogMC41O1xuXG4gICAgY29uc3QgYm9yZGVyQ29sb3IgPSBoaWdobGlnaHRSZWQgPyAweGZmM2I1YyA6IGhpZ2hsaWdodEdyZWVuID8gMHgzOGVmN2QgOiAweDIyYzhhODtcbiAgICBjb25zdCBmaWxsQ29sb3IgPSBoaWdobGlnaHRSZWQgPyAweDNkMTIxZCA6IGhpZ2hsaWdodEdyZWVuID8gMHgxMDNiMmMgOiAweDExMjcyZTtcbiAgICBjb25zdCBwdWxzZUFscGhhID0gaGlnaGxpZ2h0UmVkIHx8IGhpZ2hsaWdodEdyZWVuID8gMC40NSA6IDAuMTYgKyBNYXRoLnNpbih0aGlzLmNvbXBhY3RvclB1bHNlICogMykgKiAwLjA2O1xuXG4gICAgZy5maWxsU3R5bGUoZmlsbENvbG9yLCAwLjc4KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChsZWZ0LCB0b3AsIHcsIGgsIDE0KTtcblxuICAgIC8vIElubmVyIG1hZ25ldGljIGluZHVjdGlvbiByaW5nc1xuICAgIGcubGluZVN0eWxlKDIsIGJvcmRlckNvbG9yLCBwdWxzZUFscGhhKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnQgKyA4LCB0b3AgKyA4LCB3IC0gMTYsIGggLSAxNiwgMTApO1xuXG4gICAgLy8gT3V0ZXIgZnJhbWVcbiAgICBnLmxpbmVTdHlsZSgzLCBib3JkZXJDb2xvciwgaGlnaGxpZ2h0UmVkIHx8IGhpZ2hsaWdodEdyZWVuID8gMC45NSA6IDAuNjUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobGVmdCwgdG9wLCB3LCBoLCAxNCk7XG5cbiAgICAvLyBDb3JuZXIgbWFnbmV0aWMgY29pbCBicmFja2V0c1xuICAgIGNvbnN0IGNvcm5lckxlbiA9IDE4O1xuICAgIGcubGluZVN0eWxlKDQsIGJvcmRlckNvbG9yLCAwLjk1KTtcbiAgICAvLyBUb3AtbGVmdFxuICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgZy5tb3ZlVG8obGVmdCwgdG9wICsgY29ybmVyTGVuKTtcbiAgICBnLmxpbmVUbyhsZWZ0LCB0b3ApO1xuICAgIGcubGluZVRvKGxlZnQgKyBjb3JuZXJMZW4sIHRvcCk7XG4gICAgLy8gVG9wLXJpZ2h0XG4gICAgZy5tb3ZlVG8obGVmdCArIHcgLSBjb3JuZXJMZW4sIHRvcCk7XG4gICAgZy5saW5lVG8obGVmdCArIHcsIHRvcCk7XG4gICAgZy5saW5lVG8obGVmdCArIHcsIHRvcCArIGNvcm5lckxlbik7XG4gICAgLy8gQm90dG9tLWxlZnRcbiAgICBnLm1vdmVUbyhsZWZ0LCB0b3AgKyBoIC0gY29ybmVyTGVuKTtcbiAgICBnLmxpbmVUbyhsZWZ0LCB0b3AgKyBoKTtcbiAgICBnLmxpbmVUbyhsZWZ0ICsgY29ybmVyTGVuLCB0b3AgKyBoKTtcbiAgICAvLyBCb3R0b20tcmlnaHRcbiAgICBnLm1vdmVUbyhsZWZ0ICsgdyAtIGNvcm5lckxlbiwgdG9wICsgaCk7XG4gICAgZy5saW5lVG8obGVmdCArIHcsIHRvcCArIGgpO1xuICAgIGcubGluZVRvKGxlZnQgKyB3LCB0b3AgKyBoIC0gY29ybmVyTGVuKTtcbiAgICBnLnN0cm9rZVBhdGgoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5odWRMYXllci5yZW1vdmVBbGwodHJ1ZSk7XG5cbiAgICAvLyBUb3AgaW5kdXN0cmlhbCBoZWFkZXIgcGxhdGUgKHk6IDAuLjEwOClcbiAgICBjb25zdCB0b3BCYXIgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHRvcEJhci5maWxsU3R5bGUoMHgwZjE2MWYsIDAuOTQpO1xuICAgIHRvcEJhci5maWxsUmVjdCgwLCAwLCBWSVJUVUFMX1csIDEwOCk7XG4gICAgdG9wQmFyLmxpbmVTdHlsZSgyLCAweDM1NGE2MCwgMSk7XG4gICAgdG9wQmFyLmxpbmVCZXR3ZWVuKDAsIDEwOCwgVklSVFVBTF9XLCAxMDgpO1xuXG4gICAgLy8gQ2VudGVyIGV4cHJlc3Npb24gZGlzcGxheSByZWNlc3NlZCBwbGF0ZVxuICAgIHRvcEJhci5maWxsU3R5bGUoMHgxNjIyMzAsIDEpO1xuICAgIHRvcEJhci5saW5lU3R5bGUoMiwgMHgyZDQ4NjMsIDEpO1xuICAgIHRvcEJhci5maWxsUm91bmRlZFJlY3QoMzA2LCAxMiwgNjI2LCA4NCwgMTApO1xuICAgIHRvcEJhci5zdHJva2VSb3VuZGVkUmVjdCgzMDYsIDEyLCA2MjYsIDg0LCAxMCk7XG5cbiAgICB0aGlzLmh1ZExheWVyLmFkZCh0b3BCYXIpO1xuXG4gICAgLy8gTGVmdDogU2hpZnQgdGl0bGUgJiBzdWJ0aXRsZVxuICAgIHRoaXMuc2hpZnRCYWRnZVRleHQgPSB0aGlzLmFkZC50ZXh0KDI2LCAxOCwgJ1NISUZUIDEgLyA2Jywge1xuICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMjRweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzAwZTVkNCcsXG4gICAgfSk7XG4gICAgdGhpcy5zaGlmdFN1YlRleHQgPSB0aGlzLmFkZC50ZXh0KDI2LCA1MiwgJ0Jhc2ljIFNvcnRpbmcnLCB7XG4gICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgIGNvbG9yOiAnI2I4Y2JlMCcsXG4gICAgICB3b3JkV3JhcDogeyB3aWR0aDogMjY2IH0sXG4gICAgfSk7XG5cbiAgICAvLyBDZW50ZXI6IFNvdXJjZSBleHByZXNzaW9uICYgbGl2ZSBmbG9vciBwcm9ncmVzc1xuICAgIHRoaXMuc291cmNlRXhwclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoNjE5LCAzNCwgJ1NJTVBMSUZZOiAgMnggKyAzICsgNHggKyAxJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIzcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLmZsb29yRXhwclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoNjE5LCA3MiwgJ0ZMT09SOiAyeCArIDMgKyA0eCArIDEgICBcdTIwMjIgICBNRVJHRVMgTEVGVDogMicsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzdkZThiOCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gUmlnaHQ6IFNjb3JlICYgU3RyZWFrXG4gICAgdGhpcy5zY29yZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMTExOCwgMjgsICdTQ09SRTogMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmYjMyYycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigxLCAwLjUpO1xuXG4gICAgdGhpcy5zdHJlYWtUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDExMTgsIDY2LCAnU1RSRUFLOiBcdTAwRDcwJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOWVjNGU2JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDAuNSk7XG5cbiAgICAvLyBSZXNldCBTaGlmdCBidXR0b24gKDQ4eDQ4KVxuICAgIGNvbnN0IHJlc2V0QnRuID0gdGhpcy5jcmVhdGVJY29uQnV0dG9uKDExNjIsIDU0LCAnXHUyMUJBJywgJ1Jlc2V0IFNoaWZ0JywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgZmFjdG9yeUF1ZGlvLnBsYXkoJ3VpJyk7XG4gICAgICAgIHRoaXMuc3RhcnRTaGlmdCh0aGlzLmN1cnJlbnRTaGlmdEluZGV4KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIE11dGUgVG9nZ2xlIGJ1dHRvbiAoNDh4NDgpXG4gICAgY29uc3QgbXV0ZUJ0biA9IHRoaXMuY3JlYXRlSWNvbkJ1dHRvbigxMjIyLCA1NCwgZmFjdG9yeUF1ZGlvLmlzTXV0ZWQoKSA/ICdPRkYnIDogJ1NGWCcsICdUb2dnbGUgQXVkaW8nLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IGZhY3RvcnlBdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLm11dGVCdG5UZXh0LnNldFRleHQobXV0ZWQgPyAnT0ZGJyA6ICdTRlgnKTtcbiAgICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0Q29sb3IobXV0ZWQgPyAnI2ZmNmI4MScgOiAnIzVhZmZhZCcpO1xuICAgICAgaWYgKCFtdXRlZCkgZmFjdG9yeUF1ZGlvLnBsYXkoJ3VpJyk7XG4gICAgfSk7XG4gICAgdGhpcy5tdXRlQnRuVGV4dCA9IG11dGVCdG4uZ2V0QXQoMSkgYXMgUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gICAgdGhpcy5tdXRlQnRuVGV4dC5zZXRGb250U2l6ZSgnMTRweCcpO1xuICAgIHRoaXMubXV0ZUJ0blRleHQuc2V0Q29sb3IoZmFjdG9yeUF1ZGlvLmlzTXV0ZWQoKSA/ICcjZmY2YjgxJyA6ICcjNWFmZmFkJyk7XG5cbiAgICAvLyBCb3R0b20gTGVnZW5kICYgQ29udHJvbHMgYmFyICh5OiA2NDQuLjcyMClcbiAgICBjb25zdCBib3RCYXIgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGJvdEJhci5maWxsU3R5bGUoMHgwZjE2MWYsIDAuOTQpO1xuICAgIGJvdEJhci5maWxsUmVjdCgwLCA2NDYsIFZJUlRVQUxfVywgNzQpO1xuICAgIGJvdEJhci5saW5lU3R5bGUoMiwgMHgzNTRhNjAsIDEpO1xuICAgIGJvdEJhci5saW5lQmV0d2VlbigwLCA2NDYsIFZJUlRVQUxfVywgNjQ2KTtcbiAgICB0aGlzLmh1ZExheWVyLmFkZChib3RCYXIpO1xuXG4gICAgLy8gNC10aWxlIHZpc3VhbCBsZWdlbmQgb24gYm90dG9tIGxlZnRcbiAgICBjb25zdCBsZWdlbmRJdGVtczogQXJyYXk8eyB0eXBlOiBUZXJtVHlwZTsgeDogbnVtYmVyOyB0ZXh0T2Zmc2V0OiBudW1iZXI7IGxhYmVsOiBzdHJpbmcgfT4gPSBbXG4gICAgICB7IHR5cGU6ICd4MicsIHg6IDQ2LCB0ZXh0T2Zmc2V0OiAyNiwgbGFiZWw6ICd4XHUwMEIyIFBsYXRlJyB9LFxuICAgICAgeyB0eXBlOiAneCcsIHg6IDE4NiwgdGV4dE9mZnNldDogNDAsIGxhYmVsOiAneCBSb2QnIH0sXG4gICAgICB7IHR5cGU6ICd5JywgeDogMzIwLCB0ZXh0T2Zmc2V0OiAyNiwgbGFiZWw6ICd5IEhleCcgfSxcbiAgICAgIHsgdHlwZTogJ2NvbnN0JywgeDogNDQ0LCB0ZXh0T2Zmc2V0OiAyNCwgbGFiZWw6ICdVbml0IEN1YmUnIH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgbGVnZW5kSXRlbXMpIHtcbiAgICAgIGNvbnN0IG1ldGEgPSBURVJNX01FVEFbaXRlbS50eXBlXTtcbiAgICAgIGNvbnN0IGljb24gPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2UoaXRlbS54LCA2ODMsIG1ldGEudGV4dHVyZUtleSlcbiAgICAgICAgLnNldFNjYWxlKFNQUklURV9TQ0FMRVNbaXRlbS50eXBlXSAqIDAuNDIpO1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoaXRlbS54ICsgaXRlbS50ZXh0T2Zmc2V0LCA2ODMsIGl0ZW0ubGFiZWwsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTVweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6IG1ldGEuYWNjZW50Q3NzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAsIDAuNSk7XG4gICAgICB0aGlzLmh1ZExheWVyLmFkZChbaWNvbiwgdHh0XSk7XG4gICAgfVxuXG4gICAgLy8gRHluYW1pYyBoaW50IC8gY29udHJvbCBwcm9tcHQgb24gYm90dG9tIHJpZ2h0XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJiB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgY29uc3QgZGVmYXVsdEhpbnQgPSBpc0NvYXJzZVxuICAgICAgPyAnRHJhZyBtYXRjaGluZyB0aWxlcyB0byBmdXNlIFx1MjAyMiBUYXAgZ2F0ZXMgRzFcdTIwMTNHMyB0byBzd2l0Y2ggdHJhY2tzJ1xuICAgICAgOiAnRHJhZyBtYXRjaGluZyB0aWxlcyB0byBmdXNlIFx1MjAyMiBDbGljayBnYXRlcyBHMVx1MjAxM0czIHRvIHN3aXRjaCB0cmFja3MnO1xuICAgIHRoaXMuaGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMTI1NCwgNjgzLCBkZWZhdWx0SGludCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyNjN2Q5ZWMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMSwgMC41KTtcblxuICAgIHRoaXMuaHVkTGF5ZXIuYWRkKFtcbiAgICAgIHRoaXMuc2hpZnRCYWRnZVRleHQsXG4gICAgICB0aGlzLnNoaWZ0U3ViVGV4dCxcbiAgICAgIHRoaXMuc291cmNlRXhwclRleHQsXG4gICAgICB0aGlzLmZsb29yRXhwclRleHQsXG4gICAgICB0aGlzLnNjb3JlVGV4dCxcbiAgICAgIHRoaXMuc3RyZWFrVGV4dCxcbiAgICAgIHJlc2V0QnRuLFxuICAgICAgbXV0ZUJ0bixcbiAgICAgIHRoaXMuaGludFRleHQsXG4gICAgXSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUljb25CdXR0b24oXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBpY29uVGV4dDogc3RyaW5nLFxuICAgIF9hcmlhTGFiZWw6IHN0cmluZyxcbiAgICBvbkNsaWNrOiAoKSA9PiB2b2lkXG4gICk6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIge1xuICAgIGNvbnN0IGMgPSB0aGlzLmFkZC5jb250YWluZXIoeCwgeSk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGRyYXdCZyA9IChob3ZlcjogYm9vbGVhbikgPT4ge1xuICAgICAgYmcuY2xlYXIoKTtcbiAgICAgIGJnLmZpbGxTdHlsZShob3ZlciA/IDB4MmEzZjU2IDogMHgxYjI5MzgsIDEpO1xuICAgICAgYmcubGluZVN0eWxlKDIsIGhvdmVyID8gMHgwMGU1ZDQgOiAweDRiNjU4MCwgMSk7XG4gICAgICBiZy5maWxsUm91bmRlZFJlY3QoLTI0LCAtMjQsIDQ4LCA0OCwgOCk7XG4gICAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtMjQsIC0yNCwgNDgsIDQ4LCA4KTtcbiAgICB9O1xuICAgIGRyYXdCZyhmYWxzZSk7XG4gICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIGljb25UZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlOGY0ZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGMuYWRkKFtiZywgdHh0XSk7XG4gICAgYy5zZXRTaXplKDQ4LCA0OCk7XG4gICAgYy5zZXRJbnRlcmFjdGl2ZSh7IHVzZUhhbmRDdXJzb3I6IHRydWUgfSk7XG4gICAgYy5vbigncG9pbnRlcm92ZXInLCAoKSA9PiBkcmF3QmcodHJ1ZSkpO1xuICAgIGMub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiBkcmF3QmcoZmFsc2UpKTtcbiAgICBjLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgIGZhY3RvcnlBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgb25DbGljaygpO1xuICAgIH0pO1xuICAgIHJldHVybiBjO1xuICB9XG5cbiAgcHJpdmF0ZSBidWlsZEphbUJhbm5lcigpOiB2b2lkIHtcbiAgICB0aGlzLmphbUJhbm5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihWSVJUVUFMX1cgKiAwLjUsIDE0Mik7XG4gICAgdGhpcy5qYW1CYW5uZXIuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICBjb25zdCBiZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgYmcuZmlsbFN0eWxlKDB4NGEwZDE4LCAwLjk2KTtcbiAgICBiZy5saW5lU3R5bGUoMywgMHhmZjNiNWMsIDEpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCgtMzEwLCAtMjgsIDYyMCwgNjIsIDEwKTtcbiAgICBiZy5zdHJva2VSb3VuZGVkUmVjdCgtMzEwLCAtMjgsIDYyMCwgNjIsIDEwKTtcblxuICAgIGNvbnN0IHRpdGxlID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC0xMSwgJ1x1MjZBMCBDT01QQUNUT1IgSkFNIFx1MjAxNCBTVFJVQ1RVUkFMIE1JU01BVENIIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmNmI4MScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5qYW1SZWFzb25UZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDEwLCAnVW5saWtlIHNoYXBlcyBjYW5ub3QgZnVzZSEnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDZkZCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgYmFyQmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGJhckJnLmZpbGxTdHlsZSgweDI0MDcwZCwgMSk7XG4gICAgYmFyQmcuZmlsbFJvdW5kZWRSZWN0KC0yODAsIDIyLCA1NjAsIDcsIDMpO1xuXG4gICAgdGhpcy5qYW1CYXJGaWxsID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIHRoaXMuamFtQmFubmVyLmFkZChbYmcsIHRpdGxlLCB0aGlzLmphbVJlYXNvblRleHQsIGJhckJnLCB0aGlzLmphbUJhckZpbGxdKTtcbiAgICB0aGlzLmh1ZExheWVyLmFkZCh0aGlzLmphbUJhbm5lcik7XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkUHJldmlld1BpbGwoKTogdm9pZCB7XG4gICAgdGhpcy5wcmV2aWV3UGlsbCA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKTtcbiAgICB0aGlzLnByZXZpZXdQaWxsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMucHJldmlld0JnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICB0aGlzLnByZXZpZXdUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTdweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICB0aGlzLnByZXZpZXdQaWxsLmFkZChbdGhpcy5wcmV2aWV3QmcsIHRoaXMucHJldmlld1RleHRdKTtcbiAgICB0aGlzLmZsb2F0aW5nTGF5ZXIuYWRkKHRoaXMucHJldmlld1BpbGwpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kSW5wdXRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy50b1N0YWdlUG9pbnQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgdGhpcy5wb2ludGVyU3RhZ2VYID0gcHQueDtcbiAgICAgIHRoaXMucG9pbnRlclN0YWdlWSA9IHB0Lnk7XG5cbiAgICAgIGlmICh0aGlzLmRyYWdnZWRUaWxlICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5qYW1UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuZHJhZ2dlZFRpbGUueCA9IFBoYXNlci5NYXRoLkNsYW1wKHB0LnggKyB0aGlzLmRyYWdPZmZzZXRYLCA3NCwgVklSVFVBTF9XIC0gNzQpO1xuICAgICAgICB0aGlzLmRyYWdnZWRUaWxlLnkgPSBQaGFzZXIuTWF0aC5DbGFtcChwdC55ICsgdGhpcy5kcmFnT2Zmc2V0WSwgMTM2LCA2MTYpO1xuICAgICAgICB0aGlzLmRyYWdnZWRUaWxlLmNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLmRyYWdnZWRUaWxlLngsIHRoaXMuZHJhZ2dlZFRpbGUueSk7XG4gICAgICAgIHRoaXMudXBkYXRlRHJhZ0hvdmVyVGFyZ2V0KCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnZ2VkVGlsZSkge1xuICAgICAgICB0aGlzLnJlbGVhc2VEcmFnZ2VkVGlsZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tU1BBQ0UnLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgZmFjdG9yeUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoMCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnc2hpZnRfY2xlYXInKSB7XG4gICAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRTaGlmdCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24tRU5URVInLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgICAgZmFjdG9yeUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgICB0aGlzLnN0YXJ0U2hpZnQoMCk7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuID09PSAnc2hpZnRfY2xlYXInKSB7XG4gICAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgICB0aGlzLmFkdmFuY2VUb05leHRTaGlmdCgpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cERlbW9GbG9vcigpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyRmxvb3JFbnRpdGllcygpO1xuICAgIHRoaXMuYnVpbGRHYXRlcygyKTtcbiAgICBjb25zdCBkZW1vVGVybXM6IFRlcm1TcGVjW10gPSBbXG4gICAgICB7IHR5cGU6ICd4MicsIGNvZWZmOiAyIH0sXG4gICAgICB7IHR5cGU6ICd4JywgY29lZmY6IDMgfSxcbiAgICAgIHsgdHlwZTogJ3knLCBjb2VmZjogLTIgfSxcbiAgICAgIHsgdHlwZTogJ2NvbnN0JywgY29lZmY6IDUgfSxcbiAgICAgIHsgdHlwZTogJ3gnLCBjb2VmZjogNCB9LFxuICAgIF07XG4gICAgdGhpcy5zcGF3blNoaWZ0VGlsZXMoZGVtb1Rlcm1zKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJGbG9vckVudGl0aWVzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRpbGVzKSB7XG4gICAgICB0LmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMudGlsZXMgPSBbXTtcbiAgICB0aGlzLmdhdGVMYXllci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgdGhpcy5nYXRlcyA9IFtdO1xuICAgIHRoaXMuZHJhZ2dlZFRpbGUgPSBudWxsO1xuICAgIHRoaXMuaG92ZXJUYXJnZXRUaWxlID0gbnVsbDtcbiAgICB0aGlzLnByZXZpZXdQaWxsLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgYnVpbGRHYXRlcyhhY3RpdmVDb3VudDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5nYXRlTGF5ZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMuZ2F0ZXMgPSBbXTtcbiAgICBjb25zdCBnYXRlU3RhdGVzID0gY3JlYXRlSW5pdGlhbEdhdGVzKGFjdGl2ZUNvdW50KTtcblxuICAgIGZvciAoY29uc3QgZ3Mgb2YgZ2F0ZVN0YXRlcykge1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKGdzLngsIGdzLnkpO1xuICAgICAgY29uc3QgaHViID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2RpdmVydGVyX2dhdGUnKS5zZXRTY2FsZSgwLjI2KTtcbiAgICAgIGNvbnN0IGFycm93R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IGJhZGdlID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgNDAsIGdzLmVuYWJsZWQgPyBncy5sYWJlbCA6IGAke2dzLmxhYmVsfSBPRkZgLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiBncy5lbmFibGVkID8gJyNmZmQ4NGQnIDogJyM2ZjgxOTQnLFxuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyMwZTE1MWVlMCcsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA1LCB5OiAyIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29udGFpbmVyLmFkZChbYXJyb3dHZngsIGh1YiwgYmFkZ2VdKTtcbiAgICAgIHRoaXMuZ2F0ZUxheWVyLmFkZChjb250YWluZXIpO1xuXG4gICAgICBjb25zdCBndjogR2F0ZVZpc3VhbCA9IHsgc3RhdGU6IGdzLCBjb250YWluZXIsIGh1YiwgYXJyb3dHZngsIGJhZGdlIH07XG4gICAgICB0aGlzLmdhdGVzLnB1c2goZ3YpO1xuXG4gICAgICBpZiAoZ3MuZW5hYmxlZCkge1xuICAgICAgICBjb250YWluZXIuc2V0U2l6ZSg3NiwgNzYpO1xuICAgICAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKCkgPT4ge1xuICAgICAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuamFtVGltZXIgPiAwKSByZXR1cm47XG4gICAgICAgICAgZmFjdG9yeUF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgICAgdGhpcy50b2dnbGVHYXRlKGdzLmlkKTtcbiAgICAgICAgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBodWIuc2V0QWxwaGEoMC4zNSk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlckdhdGVBcnJvdyhndik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJHYXRlQXJyb3coZ3Y6IEdhdGVWaXN1YWwpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gZ3YuYXJyb3dHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghZ3Yuc3RhdGUuZW5hYmxlZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgeyBpZCwgZmxpcHBlZCB9ID0gZ3Yuc3RhdGU7XG4gICAgbGV0IGFuZ2xlID0gMDtcbiAgICBpZiAoaWQgPT09ICdnYXRlMScpIHtcbiAgICAgIGFuZ2xlID0gZmxpcHBlZCA/IDAuNjUgOiAtMC42NTtcbiAgICB9IGVsc2UgaWYgKGlkID09PSAnZ2F0ZTInKSB7XG4gICAgICBhbmdsZSA9IGZsaXBwZWQgPyAxLjA1IDogMDtcbiAgICB9IGVsc2Uge1xuICAgICAgYW5nbGUgPSBmbGlwcGVkID8gLTEuMDUgOiAwO1xuICAgIH1cblxuICAgIGNvbnN0IGNvbG9yID0gZmxpcHBlZCA/IDB4MDBlNWQ0IDogMHhmZmQ4NGQ7XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3MoYW5nbGUpO1xuICAgIGNvbnN0IHNpbiA9IE1hdGguc2luKGFuZ2xlKTtcbiAgICBjb25zdCBzdGFydFggPSBjb3MgKiAyNDtcbiAgICBjb25zdCBzdGFydFkgPSBzaW4gKiAyNDtcbiAgICBjb25zdCB0aXBYID0gY29zICogNTA7XG4gICAgY29uc3QgdGlwWSA9IHNpbiAqIDUwO1xuICAgIGNvbnN0IG54ID0gLXNpbjtcbiAgICBjb25zdCBueSA9IGNvcztcblxuICAgIGcubGluZVN0eWxlKDUsIGNvbG9yLCAwLjk1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHN0YXJ0WCwgc3RhcnRZLCB0aXBYIC0gY29zICogOCwgdGlwWSAtIHNpbiAqIDgpO1xuICAgIGcuZmlsbFN0eWxlKGNvbG9yLCAxKTtcbiAgICBnLmZpbGxUcmlhbmdsZShcbiAgICAgIHRpcFgsXG4gICAgICB0aXBZLFxuICAgICAgdGlwWCAtIGNvcyAqIDE0ICsgbnggKiA5LFxuICAgICAgdGlwWSAtIHNpbiAqIDE0ICsgbnkgKiA5LFxuICAgICAgdGlwWCAtIGNvcyAqIDE0IC0gbnggKiA5LFxuICAgICAgdGlwWSAtIHNpbiAqIDE0IC0gbnkgKiA5XG4gICAgKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVHYXRlKGdhdGVJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgY29uc3QgZ3YgPSB0aGlzLmdhdGVzLmZpbmQoKGcpID0+IGcuc3RhdGUuaWQgPT09IGdhdGVJZCk7XG4gICAgaWYgKCFndiB8fCAhZ3Yuc3RhdGUuZW5hYmxlZCkgcmV0dXJuIGZhbHNlO1xuICAgIGd2LnN0YXRlLmZsaXBwZWQgPSAhZ3Yuc3RhdGUuZmxpcHBlZDtcbiAgICBmYWN0b3J5QXVkaW8ucGxheSgnZGl2ZXJ0Jyk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogZ3YuaHViLFxuICAgICAgYW5nbGU6IGd2LnN0YXRlLmZsaXBwZWQgPyA0NSA6IDAsXG4gICAgICBkdXJhdGlvbjogMTYwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG4gICAgdGhpcy5yZW5kZXJHYXRlQXJyb3coZ3YpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blNoaWZ0VGlsZXModGVybXM6IFRlcm1TcGVjW10pOiB2b2lkIHtcbiAgICBjb25zdCBwbGFjZW1lbnRzOiBBcnJheTx7IHRyYWNrOiBUcmFja0lkOyBkaXN0OiBudW1iZXIgfT4gPSBbXG4gICAgICB7IHRyYWNrOiAndXBwZXInLCBkaXN0OiAxNDAgfSxcbiAgICAgIHsgdHJhY2s6ICdsb3dlcicsIGRpc3Q6IDE0MCB9LFxuICAgICAgeyB0cmFjazogJ3JldHVyblVwcGVyJywgZGlzdDogMTEwIH0sXG4gICAgICB7IHRyYWNrOiAncmV0dXJuTG93ZXInLCBkaXN0OiAxMTAgfSxcbiAgICAgIHsgdHJhY2s6ICdpbnRha2UnLCBkaXN0OiA5MCB9LFxuICAgICAgeyB0cmFjazogJ3JldHVyblVwcGVyJywgZGlzdDogMzEwIH0sXG4gICAgICB7IHRyYWNrOiAncmV0dXJuTG93ZXInLCBkaXN0OiAzMTAgfSxcbiAgICAgIHsgdHJhY2s6ICdjZW50ZXInLCBkaXN0OiAxNDAgfSxcbiAgICAgIHsgdHJhY2s6ICdyZXR1cm5VcHBlcicsIGRpc3Q6IDQ4MCB9LFxuICAgICAgeyB0cmFjazogJ3JldHVybkxvd2VyJywgZGlzdDogNDgwIH0sXG4gICAgXTtcblxuICAgIHRlcm1zLmZvckVhY2goKHNwZWMsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgc2xvdCA9IHBsYWNlbWVudHNbaWR4ICUgcGxhY2VtZW50cy5sZW5ndGhdO1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGgubWluKHNsb3QuZGlzdCArIE1hdGguZmxvb3IoaWR4IC8gcGxhY2VtZW50cy5sZW5ndGgpICogODUsIFRSQUNLU1tzbG90LnRyYWNrXS50b3RhbExlbmd0aCAtIDIwKTtcbiAgICAgIHRoaXMuY3JlYXRlVGlsZShzcGVjLnR5cGUsIHNwZWMuY29lZmYsIHNsb3QudHJhY2ssIGRpc3QpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVUaWxlKHR5cGU6IFRlcm1UeXBlLCBjb2VmZjogbnVtYmVyLCB0cmFjazogVHJhY2tJZCwgZGlzdDogbnVtYmVyKTogVGlsZUVudGl0eSB7XG4gICAgY29uc3QgbWV0YSA9IFRFUk1fTUVUQVt0eXBlXTtcbiAgICBjb25zdCBwb3MgPSBzYW1wbGVUcmFjayh0cmFjaywgZGlzdCk7XG5cbiAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIocG9zLngsIHBvcy55KTtcbiAgICBjb25zdCBzaGFkb3cgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHNoYWRvdy5maWxsU3R5bGUoMHgwMDAwMDAsIDAuNDIpO1xuICAgIHNoYWRvdy5maWxsUm91bmRlZFJlY3QoLW1ldGEuZGlzcGxheVcgKiAwLjQ2ICsgNCwgLW1ldGEuZGlzcGxheUggKiAwLjQ2ICsgNiwgbWV0YS5kaXNwbGF5VyAqIDAuOTIsIG1ldGEuZGlzcGxheUggKiAwLjkyLCAxMik7XG5cbiAgICBjb25zdCBnbG93ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIG1ldGEudGV4dHVyZUtleSkuc2V0U2NhbGUoU1BSSVRFX1NDQUxFU1t0eXBlXSk7XG4gICAgY29uc3QgbGFiZWxUZXh0ID0gZm9ybWF0VGVybSh0eXBlLCBjb2VmZik7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgbGFiZWxUZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiB0eXBlID09PSAnY29uc3QnID8gJzI2cHgnIDogJzI4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IGNvZWZmIDwgMCA/ICcjZmZlMDhhJyA6ICcjZmZmZmZmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzBhMGYxNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb250YWluZXIuYWRkKFtzaGFkb3csIGdsb3csIHNwcml0ZSwgbGFiZWxdKTtcbiAgICB0aGlzLnRpbGVMYXllci5hZGQoY29udGFpbmVyKTtcblxuICAgIGNvbnN0IGhpdFcgPSBNYXRoLm1heChtZXRhLmRpc3BsYXlXICsgMTQsIDcyKTtcbiAgICBjb25zdCBoaXRIID0gTWF0aC5tYXgobWV0YS5kaXNwbGF5SCArIDE0LCA3Mik7XG4gICAgY29udGFpbmVyLnNldFNpemUoaGl0VywgaGl0SCk7XG4gICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcblxuICAgIGNvbnN0IGVudGl0eTogVGlsZUVudGl0eSA9IHtcbiAgICAgIGlkOiB0aGlzLm5leHRUaWxlSWQrKyxcbiAgICAgIHR5cGUsXG4gICAgICBjb2VmZixcbiAgICAgIHRyYWNrLFxuICAgICAgZGlzdCxcbiAgICAgIHg6IHBvcy54LFxuICAgICAgeTogcG9zLnksXG4gICAgICBkcmFnZ2luZzogZmFsc2UsXG4gICAgICBjb250YWluZXIsXG4gICAgICBzaGFkb3csXG4gICAgICBnbG93LFxuICAgICAgc3ByaXRlLFxuICAgICAgbGFiZWwsXG4gICAgfTtcblxuICAgIGNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuamFtVGltZXIgPiAwIHx8IHRoaXMuc2hpZnRDbGVhclBlbmRpbmcpIHJldHVybjtcbiAgICAgIGZhY3RvcnlBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5zdGFydERyYWdnaW5nVGlsZShlbnRpdHksIHBvaW50ZXIpO1xuICAgIH0pO1xuXG4gICAgdGhpcy50aWxlcy5wdXNoKGVudGl0eSk7XG4gICAgcmV0dXJuIGVudGl0eTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnREcmFnZ2luZ1RpbGUodGlsZTogVGlsZUVudGl0eSwgcG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5kcmFnZ2VkVGlsZSkgcmV0dXJuO1xuICAgIGNvbnN0IHB0ID0gdGhpcy50b1N0YWdlUG9pbnQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIHRoaXMuZHJhZ2dlZFRpbGUgPSB0aWxlO1xuICAgIHRpbGUuZHJhZ2dpbmcgPSB0cnVlO1xuICAgIHRoaXMuZHJhZ09mZnNldFggPSB0aWxlLnggLSBwdC54O1xuICAgIHRoaXMuZHJhZ09mZnNldFkgPSB0aWxlLnkgLSBwdC55O1xuICAgIHRoaXMudGlsZUxheWVyLmJyaW5nVG9Ub3AodGlsZS5jb250YWluZXIpO1xuXG4gICAgZmFjdG9yeUF1ZGlvLnBsYXkoJ3BpY2t1cCcpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aWxlLmNvbnRhaW5lcixcbiAgICAgIHNjYWxlWDogMS4wOSxcbiAgICAgIHNjYWxlWTogMS4wOSxcbiAgICAgIGR1cmF0aW9uOiAxMTAsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICB9KTtcbiAgICB0aGlzLnVwZGF0ZURyYWdIb3ZlclRhcmdldCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVEcmFnSG92ZXJUYXJnZXQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnZWRUaWxlKSByZXR1cm47XG5cbiAgICBsZXQgY2xvc2VzdDogVGlsZUVudGl0eSB8IG51bGwgPSBudWxsO1xuICAgIGxldCBjbG9zZXN0RGlzdCA9IDExNjtcblxuICAgIGZvciAoY29uc3Qgb3RoZXIgb2YgdGhpcy50aWxlcykge1xuICAgICAgaWYgKG90aGVyID09PSB0aGlzLmRyYWdnZWRUaWxlKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGQgPSBNYXRoLmh5cG90KG90aGVyLnggLSB0aGlzLmRyYWdnZWRUaWxlLngsIG90aGVyLnkgLSB0aGlzLmRyYWdnZWRUaWxlLnkpO1xuICAgICAgaWYgKGQgPCBjbG9zZXN0RGlzdCkge1xuICAgICAgICBjbG9zZXN0RGlzdCA9IGQ7XG4gICAgICAgIGNsb3Nlc3QgPSBvdGhlcjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmhvdmVyVGFyZ2V0VGlsZSA9IGNsb3Nlc3Q7XG4gICAgdGhpcy5ob3ZlcklzTWF0Y2ggPSBjbG9zZXN0ICE9PSBudWxsICYmIGNsb3Nlc3QudHlwZSA9PT0gdGhpcy5kcmFnZ2VkVGlsZS50eXBlO1xuXG4gICAgLy8gVXBkYXRlIGdsb3dzIG9uIGFsbCB0aWxlc1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRpbGVzKSB7XG4gICAgICB0Lmdsb3cuY2xlYXIoKTtcbiAgICAgIGlmICh0ID09PSB0aGlzLmRyYWdnZWRUaWxlIHx8IHQgPT09IHRoaXMuaG92ZXJUYXJnZXRUaWxlKSB7XG4gICAgICAgIGlmICh0aGlzLmhvdmVyVGFyZ2V0VGlsZSkge1xuICAgICAgICAgIHRoaXMuZHJhd1RpbGVHbG93KHQsIHRoaXMuaG92ZXJJc01hdGNoID8gMHgzOGVmN2QgOiAweGZmM2I1Yyk7XG4gICAgICAgIH0gZWxzZSBpZiAodCA9PT0gdGhpcy5kcmFnZ2VkVGlsZSkge1xuICAgICAgICAgIHRoaXMuZHJhd1RpbGVHbG93KHQsIFRFUk1fTUVUQVt0LnR5cGVdLmFjY2VudEhleCwgMC40NSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgbWFnbmV0aWMgcHJldmlldyBwaWxsXG4gICAgaWYgKHRoaXMuaG92ZXJUYXJnZXRUaWxlKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5kcmFnZ2VkVGlsZTtcbiAgICAgIGNvbnN0IGIgPSB0aGlzLmhvdmVyVGFyZ2V0VGlsZTtcbiAgICAgIGxldCB0ZXh0ID0gJyc7XG4gICAgICBpZiAodGhpcy5ob3ZlcklzTWF0Y2gpIHtcbiAgICAgICAgY29uc3Qgc3VtID0gYS5jb2VmZiArIGIuY29lZmY7XG4gICAgICAgIGNvbnN0IHJlc3VsdExhYmVsID0gc3VtID09PSAwID8gJzAgKENBTkNFTCEpJyA6IGZvcm1hdFRlcm0oYS50eXBlLCBzdW0pO1xuICAgICAgICB0ZXh0ID0gYCR7Zm9ybWF0VGVybShhLnR5cGUsIGEuY29lZmYpfSArICR7Zm9ybWF0VGVybShiLnR5cGUsIGIuY29lZmYpfSAgXHUyMTkyICAke3Jlc3VsdExhYmVsfWA7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0ZXh0ID0gYFx1MjZBMCBVTkxJS0UgVEVSTVMgXHUyMDE0IFdJTEwgSkFNIWA7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucHJldmlld1RleHQuc2V0VGV4dCh0ZXh0KTtcbiAgICAgIHRoaXMucHJldmlld1RleHQuc2V0Q29sb3IodGhpcy5ob3ZlcklzTWF0Y2ggPyAnIzhhZmZiZScgOiAnI2ZmOGE5ZScpO1xuICAgICAgY29uc3QgcGFkVyA9IE1hdGgubWF4KDE1MCwgdGhpcy5wcmV2aWV3VGV4dC53aWR0aCArIDI2KTtcbiAgICAgIHRoaXMucHJldmlld0JnLmNsZWFyKCk7XG4gICAgICB0aGlzLnByZXZpZXdCZy5maWxsU3R5bGUodGhpcy5ob3ZlcklzTWF0Y2ggPyAweDBiMmIxZCA6IDB4M2IwYzE2LCAwLjk0KTtcbiAgICAgIHRoaXMucHJldmlld0JnLmxpbmVTdHlsZSgyLCB0aGlzLmhvdmVySXNNYXRjaCA/IDB4MzhlZjdkIDogMHhmZjNiNWMsIDEpO1xuICAgICAgdGhpcy5wcmV2aWV3QmcuZmlsbFJvdW5kZWRSZWN0KC1wYWRXICogMC41LCAtMTgsIHBhZFcsIDM2LCA4KTtcbiAgICAgIHRoaXMucHJldmlld0JnLnN0cm9rZVJvdW5kZWRSZWN0KC1wYWRXICogMC41LCAtMTgsIHBhZFcsIDM2LCA4KTtcblxuICAgICAgY29uc3QgbWlkWCA9IFBoYXNlci5NYXRoLkNsYW1wKChhLnggKyBiLngpICogMC41LCAxMzAsIFZJUlRVQUxfVyAtIDEzMCk7XG4gICAgICBjb25zdCBtaWRZID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4oYS55LCBiLnkpIC0gNjYsIDEzNiwgNTgwKTtcbiAgICAgIHRoaXMucHJldmlld1BpbGwuc2V0UG9zaXRpb24obWlkWCwgbWlkWSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wcmV2aWV3UGlsbC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdUaWxlR2xvdyh0aWxlOiBUaWxlRW50aXR5LCBjb2xvcjogbnVtYmVyLCBhbHBoYSA9IDAuODUpOiB2b2lkIHtcbiAgICBjb25zdCBtZXRhID0gVEVSTV9NRVRBW3RpbGUudHlwZV07XG4gICAgY29uc3QgZyA9IHRpbGUuZ2xvdztcbiAgICBnLmNsZWFyKCk7XG4gICAgLy8gU29mdCBvdXRlciBoYWxvXG4gICAgZy5saW5lU3R5bGUoMTIsIGNvbG9yLCBhbHBoYSAqIDAuMjgpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLW1ldGEuZGlzcGxheVcgKiAwLjUyLCAtbWV0YS5kaXNwbGF5SCAqIDAuNTIsIG1ldGEuZGlzcGxheVcgKiAxLjA0LCBtZXRhLmRpc3BsYXlIICogMS4wNCwgMTYpO1xuICAgIC8vIENyaXNwIGlubmVyIHJpbmdcbiAgICBnLmxpbmVTdHlsZSg0LCBjb2xvciwgYWxwaGEpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLW1ldGEuZGlzcGxheVcgKiAwLjUsIC1tZXRhLmRpc3BsYXlIICogMC41LCBtZXRhLmRpc3BsYXlXLCBtZXRhLmRpc3BsYXlILCAxNCk7XG4gIH1cblxuICBwcml2YXRlIHJlbGVhc2VEcmFnZ2VkVGlsZSgpOiB2b2lkIHtcbiAgICBjb25zdCBkcmFnZ2VkID0gdGhpcy5kcmFnZ2VkVGlsZTtcbiAgICBpZiAoIWRyYWdnZWQpIHJldHVybjtcbiAgICBkcmFnZ2VkLmRyYWdnaW5nID0gZmFsc2U7XG4gICAgdGhpcy5kcmFnZ2VkVGlsZSA9IG51bGw7XG4gICAgdGhpcy5wcmV2aWV3UGlsbC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIENsZWFyIGFsbCBnbG93c1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRpbGVzKSB7XG4gICAgICB0Lmdsb3cuY2xlYXIoKTtcbiAgICB9XG5cbiAgICBjb25zdCB0YXJnZXQgPSB0aGlzLmhvdmVyVGFyZ2V0VGlsZTtcbiAgICB0aGlzLmhvdmVyVGFyZ2V0VGlsZSA9IG51bGw7XG5cbiAgICBpZiAodGFyZ2V0ICYmIHRoaXMudGlsZXMuaW5jbHVkZXModGFyZ2V0KSkge1xuICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHJhZ2dlZC54IC0gdGFyZ2V0LngsIGRyYWdnZWQueSAtIHRhcmdldC55KTtcbiAgICAgIGNvbnN0IHRocmVzaG9sZCA9IGRyYWdnZWQudHlwZSA9PT0gdGFyZ2V0LnR5cGUgPyAxMTIgOiA5MjtcbiAgICAgIGlmIChkaXN0IDw9IHRocmVzaG9sZCkge1xuICAgICAgICB0aGlzLmV4ZWN1dGVNZXJnZUF0dGVtcHQoZHJhZ2dlZCwgdGFyZ2V0KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFNuYXAgZ2VudGx5IGJhY2sgdG8gbmVhcmVzdCBjb252ZXlvciB0cmFja1xuICAgIHRoaXMuc25hcFRpbGVUb1RyYWNrKGRyYWdnZWQpO1xuICB9XG5cbiAgcHJpdmF0ZSBzbmFwVGlsZVRvVHJhY2sodGlsZTogVGlsZUVudGl0eSk6IHZvaWQge1xuICAgIGNvbnN0IG5lYXJlc3QgPSBmaW5kTmVhcmVzdFRyYWNrUG9pbnQodGlsZS54LCB0aWxlLnkpO1xuICAgIHRpbGUudHJhY2sgPSBuZWFyZXN0LnRyYWNrO1xuICAgIHRpbGUuZGlzdCA9IG5lYXJlc3QuZGlzdDtcbiAgICBjb25zdCBwdCA9IHNhbXBsZVRyYWNrKHRpbGUudHJhY2ssIHRpbGUuZGlzdCk7XG4gICAgdGlsZS54ID0gcHQueDtcbiAgICB0aWxlLnkgPSBwdC55O1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRpbGUuY29udGFpbmVyLFxuICAgICAgeDogcHQueCxcbiAgICAgIHk6IHB0LnksXG4gICAgICBzY2FsZVg6IDEsXG4gICAgICBzY2FsZVk6IDEsXG4gICAgICBkdXJhdGlvbjogMTYwLFxuICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXR0ZW1wdE1lcmdlQnlJZCh0aWxlSWRBOiBudW1iZXIsIHRpbGVJZEI6IG51bWJlcik6ICdtZXJnZWQnIHwgJ2NhbmNlbGVkJyB8ICdqYW1tZWQnIHwgJ2ludmFsaWQnIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmphbVRpbWVyID4gMCkgcmV0dXJuICdpbnZhbGlkJztcbiAgICBjb25zdCBhID0gdGhpcy50aWxlcy5maW5kKCh0KSA9PiB0LmlkID09PSB0aWxlSWRBKTtcbiAgICBjb25zdCBiID0gdGhpcy50aWxlcy5maW5kKCh0KSA9PiB0LmlkID09PSB0aWxlSWRCKTtcbiAgICBpZiAoIWEgfHwgIWIgfHwgYSA9PT0gYikgcmV0dXJuICdpbnZhbGlkJztcbiAgICByZXR1cm4gdGhpcy5leGVjdXRlTWVyZ2VBdHRlbXB0KGEsIGIpO1xuICB9XG5cbiAgcHJpdmF0ZSBleGVjdXRlTWVyZ2VBdHRlbXB0KGE6IFRpbGVFbnRpdHksIGI6IFRpbGVFbnRpdHkpOiAnbWVyZ2VkJyB8ICdjYW5jZWxlZCcgfCAnamFtbWVkJyB7XG4gICAgaWYgKGEudHlwZSAhPT0gYi50eXBlKSB7XG4gICAgICB0aGlzLnRyaWdnZXJDb21wYWN0b3JKYW0oYSwgYik7XG4gICAgICByZXR1cm4gJ2phbW1lZCc7XG4gICAgfVxuXG4gICAgLy8gVmFsaWQgTGlrZS1UZXJtIEZ1c2lvbiFcbiAgICBjb25zdCBzdW0gPSBhLmNvZWZmICsgYi5jb2VmZjtcbiAgICBjb25zdCBpbkNvbXBhY3RvciA9IGlzSW5Db21wYWN0b3Jab25lKGIueCwgYi55KSB8fCBpc0luQ29tcGFjdG9yWm9uZShhLngsIGEueSk7XG4gICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICBjb25zdCBiYXNlUHRzID0gc3VtID09PSAwID8gMTUwIDogMTAwO1xuICAgIGNvbnN0IGNvbXBhY3RvckJvbnVzID0gaW5Db21wYWN0b3IgPyA1MCA6IDA7XG4gICAgY29uc3Qgc3RyZWFrQm9udXMgPSBNYXRoLm1pbigxMDAsICh0aGlzLnN0cmVhayAtIDEpICogMjApO1xuICAgIGNvbnN0IGVhcm5lZCA9IGJhc2VQdHMgKyBjb21wYWN0b3JCb251cyArIHN0cmVha0JvbnVzO1xuXG4gICAgdGhpcy5zY29yZSArPSBlYXJuZWQ7XG4gICAgdGhpcy5zaGlmdFNjb3JlICs9IGVhcm5lZDtcblxuICAgIGNvbnN0IGZ4WCA9IGIueDtcbiAgICBjb25zdCBmeFkgPSBiLnk7XG4gICAgY29uc3QgbWV0YSA9IFRFUk1fTUVUQVthLnR5cGVdO1xuXG4gICAgLy8gRGVzdHJveSB0aWxlIEFcbiAgICBjb25zdCBpZHhBID0gdGhpcy50aWxlcy5pbmRleE9mKGEpO1xuICAgIGlmIChpZHhBICE9PSAtMSkgdGhpcy50aWxlcy5zcGxpY2UoaWR4QSwgMSk7XG4gICAgYS5jb250YWluZXIuZGVzdHJveSgpO1xuXG4gICAgaWYgKHN1bSA9PT0gMCkge1xuICAgICAgLy8gWmVybyBjYW5jZWxsYXRpb24hIERlc3Ryb3kgdGlsZSBCIGFzIHdlbGxcbiAgICAgIGNvbnN0IGlkeEIgPSB0aGlzLnRpbGVzLmluZGV4T2YoYik7XG4gICAgICBpZiAoaWR4QiAhPT0gLTEpIHRoaXMudGlsZXMuc3BsaWNlKGlkeEIsIDEpO1xuICAgICAgYi5jb250YWluZXIuZGVzdHJveSgpO1xuXG4gICAgICBmYWN0b3J5QXVkaW8ucGxheSgnY2FuY2VsJyk7XG4gICAgICB0aGlzLnNwYXduUGFydGljbGVzKGZ4WCwgZnhZLCAweDAwZjVkNCwgMjQpO1xuICAgICAgdGhpcy5zcGF3blBhcnRpY2xlcyhmeFgsIGZ4WSwgMHhmZmZmZmYsIDEyKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ0NhbGxvdXQoZnhYLCBmeFkgLSAxMiwgYDAgXHUyMDE0IENBTkNFTEVEISAgKyR7ZWFybmVkfWAsICcjNzJmZmRmJyk7XG4gICAgICB0aGlzLnZpYnJhdGUoMjApO1xuICAgICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICAgIHRoaXMuY2hlY2tTaGlmdENvbXBsZXRlKCk7XG4gICAgICByZXR1cm4gJ2NhbmNlbGVkJztcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgdGlsZSBCIHdpdGggY29tYmluZWQgY29lZmZpY2llbnRcbiAgICBiLmNvZWZmID0gc3VtO1xuICAgIGIubGFiZWwuc2V0VGV4dChmb3JtYXRUZXJtKGIudHlwZSwgc3VtKSk7XG4gICAgYi5sYWJlbC5zZXRDb2xvcihzdW0gPCAwID8gJyNmZmUwOGEnIDogJyNmZmZmZmYnKTtcblxuICAgIC8vIFNhdGlzZnlpbmcgcG9wIHR3ZWVuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGIuY29udGFpbmVyLFxuICAgICAgc2NhbGVYOiAxLjI0LFxuICAgICAgc2NhbGVZOiAxLjI0LFxuICAgICAgZHVyYXRpb246IDEyMCxcbiAgICAgIHlveW86IHRydWUsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcblxuICAgIGZhY3RvcnlBdWRpby5wbGF5KCdtZXJnZScsIDEgKyBNYXRoLm1pbigwLjI1LCAodGhpcy5zdHJlYWsgLSAxKSAqIDAuMDQpKTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKGZ4WCwgZnhZLCAweDM4ZWY3ZCwgMTgpO1xuICAgIHRoaXMuc3Bhd25QYXJ0aWNsZXMoZnhYLCBmeFksIG1ldGEuYWNjZW50SGV4LCAxMik7XG5cbiAgICBjb25zdCBjYWxsb3V0ID0gaW5Db21wYWN0b3JcbiAgICAgID8gYCR7Zm9ybWF0VGVybShiLnR5cGUsIHN1bSl9ISAgKyR7ZWFybmVkfSAoQ09NUEFDVE9SISlgXG4gICAgICA6IGAke2Zvcm1hdFRlcm0oYi50eXBlLCBzdW0pfSEgICske2Vhcm5lZH1gO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ0NhbGxvdXQoZnhYLCBmeFkgLSAyNiwgY2FsbG91dCwgJyM3ZGZmYjInKTtcbiAgICB0aGlzLnZpYnJhdGUoMTUpO1xuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgICB0aGlzLmNoZWNrU2hpZnRDb21wbGV0ZSgpO1xuICAgIHJldHVybiAnbWVyZ2VkJztcbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckNvbXBhY3RvckphbShhOiBUaWxlRW50aXR5LCBiOiBUaWxlRW50aXR5KTogdm9pZCB7XG4gICAgdGhpcy5qYW1zICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuamFtVGltZXIgPSB0aGlzLmphbUR1cmF0aW9uO1xuXG4gICAgZmFjdG9yeUF1ZGlvLnBsYXkoJ2phbScpO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDI2MCwgMC4wMDkpO1xuICAgIHRoaXMudmlicmF0ZShbMzUsIDMwLCAzNV0pO1xuXG4gICAgY29uc3QgbWlkWCA9IChhLnggKyBiLngpICogMC41O1xuICAgIGNvbnN0IG1pZFkgPSAoYS55ICsgYi55KSAqIDAuNTtcbiAgICB0aGlzLnNwYXduUGFydGljbGVzKG1pZFgsIG1pZFksIDB4ZmYzYjVjLCAyMik7XG4gICAgdGhpcy5zcGF3blBhcnRpY2xlcyhtaWRYLCBtaWRZLCAweGZmYjMyYywgMTApO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ0NhbGxvdXQobWlkWCwgbWlkWSAtIDI0LCAnSkFNTUVEISBVTkxJS0UgVEVSTVMnLCAnI2ZmNmI4MScpO1xuXG4gICAgLy8gRmxhc2ggcmVkIHRpbnQgb24gYm90aCB0aWxlcyBicmllZmx5IChQaGFzZXIgNCBGSUxMIHRpbnQgbW9kZSlcbiAgICBmb3IgKGNvbnN0IHQgb2YgW2EsIGJdKSB7XG4gICAgICB0LnNwcml0ZS5zZXRUaW50KDB4ZmYzYjVjKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDI2MCwgKCkgPT4ge1xuICAgICAgICBpZiAodC5zcHJpdGUgJiYgdC5zcHJpdGUuYWN0aXZlKSB7XG4gICAgICAgICAgdC5zcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIC8vIEJvdW5jZSBkcmFnZ2VkIHRpbGUgc2FmZWx5IGF3YXlcbiAgICBhLnggPSBQaGFzZXIuTWF0aC5DbGFtcChhLnggKyAoYS54IDwgYi54ID8gLTY4IDogNjgpLCA5NiwgVklSVFVBTF9XIC0gOTYpO1xuICAgIGEueSA9IFBoYXNlci5NYXRoLkNsYW1wKGEueSArIChhLnkgPCBiLnkgPyAtNDQgOiA0NCksIDE2MCwgNTkwKTtcbiAgICB0aGlzLnNuYXBUaWxlVG9UcmFjayhhKTtcblxuICAgIC8vIFNob3cgc3RydWN0dXJhbCB3YXJuaW5nIGJhbm5lclxuICAgIHRoaXMuamFtUmVhc29uVGV4dC5zZXRUZXh0KGdldFVubGlrZVJlYXNvbihhLnR5cGUsIGIudHlwZSkpO1xuICAgIHRoaXMuamFtQmFubmVyLnNldFZpc2libGUodHJ1ZSk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2hlY2tTaGlmdENvbXBsZXRlKCk6IHZvaWQge1xuICAgIGNvbnN0IHJlbWFpbmluZzogVGVybVNwZWNbXSA9IHRoaXMudGlsZXMubWFwKCh0KSA9PiAoeyB0eXBlOiB0LnR5cGUsIGNvZWZmOiB0LmNvZWZmIH0pKTtcbiAgICBpZiAoaXNGdWxseVNpbXBsaWZpZWQocmVtYWluaW5nKSAmJiAhdGhpcy5zaGlmdENsZWFyUGVuZGluZykge1xuICAgICAgdGhpcy5zaGlmdENsZWFyUGVuZGluZyA9IHRydWU7XG4gICAgICBmYWN0b3J5QXVkaW8ucGxheSgnY2xlYXInKTtcbiAgICAgIHRoaXMucGVyc2lzdFByb2dyZXNzKCk7XG5cbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg1NTAsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICAgICAgdGhpcy5zaGlmdENsZWFyUGVuZGluZyA9IGZhbHNlO1xuICAgICAgICBpZiAodGhpcy5jdXJyZW50U2hpZnRJbmRleCA+PSBTSElGVFMubGVuZ3RoIC0gMSkge1xuICAgICAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgICAgIHRoaXMuc2hvd1ZpY3RvcnlPdmVybGF5KCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5zY3JlZW4gPSAnc2hpZnRfY2xlYXInO1xuICAgICAgICAgIHRoaXMuc2hvd1NoaWZ0Q2xlYXJPdmVybGF5KCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25QYXJ0aWNsZXMoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZ2xlID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTkwO1xuICAgICAgY29uc3QgbGlmZSA9IDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC4zMjtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgbGlmZSxcbiAgICAgICAgbWF4TGlmZTogbGlmZSxcbiAgICAgICAgc2l6ZTogMyArIE1hdGgucmFuZG9tKCkgKiA0LjUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nQ2FsbG91dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIxcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3IsXG4gICAgICAgIHN0cm9rZTogJyMwOTBlMTQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuZmxvYXRpbmdMYXllci5hZGQobGFiZWwpO1xuXG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IGxhYmVsLFxuICAgICAgeTogeSAtIDU0LFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gbGFiZWwuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB2aWJyYXRlKHBhdHRlcm46IG51bWJlciB8IG51bWJlcltdKTogdm9pZCB7XG4gICAgdHJ5IHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4ocGF0dGVybik7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBJZ25vcmUgb24gdW5zdXBwb3J0ZWQgYnJvd3NlcnNcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RhcnRTaGlmdChzaGlmdEluZGV4ID0gMCk6IHZvaWQge1xuICAgIHRoaXMub3ZlcmxheUxheWVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLmphbUJhbm5lci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmN1cnJlbnRTaGlmdEluZGV4ID0gTWF0aC5tYXgoMCwgc2hpZnRJbmRleCk7XG4gICAgdGhpcy5hY3RpdmVTaGlmdCA9XG4gICAgICB0aGlzLmN1cnJlbnRTaGlmdEluZGV4IDwgU0hJRlRTLmxlbmd0aFxuICAgICAgICA/IFNISUZUU1t0aGlzLmN1cnJlbnRTaGlmdEluZGV4XVxuICAgICAgICA6IGdlbmVyYXRlRW5kbGVzc1NoaWZ0KHRoaXMuY3VycmVudFNoaWZ0SW5kZXggKyAxKTtcblxuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2hpZnRTY29yZSA9IDA7XG4gICAgdGhpcy5qYW1zID0gMDtcbiAgICB0aGlzLmphbVRpbWVyID0gMDtcbiAgICB0aGlzLnNoaWZ0Q2xlYXJQZW5kaW5nID0gZmFsc2U7XG5cbiAgICB0aGlzLmNsZWFyRmxvb3JFbnRpdGllcygpO1xuICAgIHRoaXMuYnVpbGRHYXRlcyh0aGlzLmFjdGl2ZVNoaWZ0LmFjdGl2ZUdhdGVzKTtcbiAgICB0aGlzLnNwYXduU2hpZnRUaWxlcyh0aGlzLmFjdGl2ZVNoaWZ0LnRlcm1zKTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlVG9OZXh0U2hpZnQoKTogdm9pZCB7XG4gICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuY3VycmVudFNoaWZ0SW5kZXggKyAxKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSHVkKCk6IHZvaWQge1xuICAgIGNvbnN0IHNoaWZ0TGFiZWwgPVxuICAgICAgdGhpcy5jdXJyZW50U2hpZnRJbmRleCA8IFNISUZUUy5sZW5ndGhcbiAgICAgICAgPyBgU0hJRlQgJHt0aGlzLmFjdGl2ZVNoaWZ0LmlkfSAvICR7U0hJRlRTLmxlbmd0aH1gXG4gICAgICAgIDogYE9WRVJUSU1FIFNISUZUICR7dGhpcy5hY3RpdmVTaGlmdC5pZH1gO1xuICAgIHRoaXMuc2hpZnRCYWRnZVRleHQuc2V0VGV4dChzaGlmdExhYmVsKTtcbiAgICB0aGlzLnNoaWZ0U3ViVGV4dC5zZXRUZXh0KHRoaXMuYWN0aXZlU2hpZnQuc3VidGl0bGUpO1xuXG4gICAgY29uc3Qgc3JjRXhwciA9IGZvcm1hdEV4cHJlc3Npb24odGhpcy5hY3RpdmVTaGlmdC50ZXJtcywgdHJ1ZSk7XG4gICAgdGhpcy5zb3VyY2VFeHByVGV4dC5zZXRUZXh0KGBTSU1QTElGWTogICR7c3JjRXhwcn1gKTtcblxuICAgIGNvbnN0IGN1cnJlbnRUZXJtczogVGVybVNwZWNbXSA9IHRoaXMudGlsZXMubWFwKCh0KSA9PiAoeyB0eXBlOiB0LnR5cGUsIGNvZWZmOiB0LmNvZWZmIH0pKTtcbiAgICBjb25zdCBjdXJFeHByID0gZm9ybWF0RXhwcmVzc2lvbihjdXJyZW50VGVybXMsIGZhbHNlKTtcbiAgICBjb25zdCBtZXJnZXNMZWZ0ID0gY291bnRSZW1haW5pbmdNZXJnZXMoY3VycmVudFRlcm1zKTtcbiAgICB0aGlzLmZsb29yRXhwclRleHQuc2V0VGV4dChcbiAgICAgIG1lcmdlc0xlZnQgPT09IDBcbiAgICAgICAgPyBgU0lNUExJRklFRDogICR7Y3VyRXhwcn0gICBcdTI3MTNgXG4gICAgICAgIDogYEZMT09SOiAke2N1ckV4cHJ9ICAgXHUyMDIyICAgTUVSR0VTIExFRlQ6ICR7bWVyZ2VzTGVmdH1gXG4gICAgKTtcbiAgICB0aGlzLmZsb29yRXhwclRleHQuc2V0Q29sb3IobWVyZ2VzTGVmdCA9PT0gMCA/ICcjNWFmZmFkJyA6ICcjN2RlOGI4Jyk7XG5cbiAgICB0aGlzLnNjb3JlVGV4dC5zZXRUZXh0KGBTQ09SRTogJHt0aGlzLnNjb3JlfWApO1xuICAgIHRoaXMuc3RyZWFrVGV4dC5zZXRUZXh0KGBTVFJFQUs6IFx1MDBENyR7dGhpcy5zdHJlYWt9YCk7XG4gICAgdGhpcy5oaW50VGV4dC5zZXRUZXh0KHRoaXMuYWN0aXZlU2hpZnQuaGludCk7XG4gIH1cblxuICBwcml2YXRlIHNob3dUaXRsZU92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5vdmVybGF5TGF5ZXIucmVtb3ZlQWxsKHRydWUpO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgc2NyaW0gc28gdGhlIGxpdmUgZmFjdG9yeSBjb252ZXlvcnMgcmVtYWluIHZpc2libGUgYmVoaW5kIGl0XG4gICAgY29uc3Qgc2NyaW0gPSB0aGlzLmFkZC5yZWN0YW5nbGUoVklSVFVBTF9XICogMC41LCBWSVJUVUFMX0ggKiAwLjUsIFZJUlRVQUxfVywgVklSVFVBTF9ILCAweDA3MGMxMiwgMC41Nik7XG4gICAgc2NyaW0uc2V0SW50ZXJhY3RpdmUoKTsgLy8gUHJldmVudCBjbGlja3MgZmFsbGluZyB0aHJvdWdoIHRvIGRlbW8gdGlsZXNcblxuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmFkZC5jb250YWluZXIoVklSVFVBTF9XICogMC41LCBWSVJUVUFMX0ggKiAwLjUgKyAxMCk7XG4gICAgY29uc3QgcGFuZWwgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHBhbmVsLmZpbGxTdHlsZSgweDExMWEyNCwgMC45NSk7XG4gICAgcGFuZWwubGluZVN0eWxlKDMsIDB4MDBlNWQ0LCAwLjkpO1xuICAgIHBhbmVsLmZpbGxSb3VuZGVkUmVjdCgtMzcwLCAtMjE1LCA3NDAsIDQzMCwgMTYpO1xuICAgIHBhbmVsLnN0cm9rZVJvdW5kZWRSZWN0KC0zNzAsIC0yMTUsIDc0MCwgNDMwLCAxNik7XG5cbiAgICAvLyBTdWJ0bGUgdG9wIGluZHVzdHJpYWwgc3RyaXBlXG4gICAgcGFuZWwuZmlsbFN0eWxlKDB4MDBlNWQ0LCAwLjE0KTtcbiAgICBwYW5lbC5maWxsUm91bmRlZFJlY3QoLTM2NiwgLTIxMSwgNzMyLCA4NiwgeyB0bDogMTMsIHRyOiAxMywgYmw6IDAsIGJyOiAwIH0pO1xuXG4gICAgY29uc3QgdGl0bGUgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTE2NiwgJ1RFUk0gRlVTSU9OIEZBQ1RPUlknLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnNDZweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICBzdHJva2U6ICcjMDYxNTFjJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA2LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IHN1YiA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTE4LCAnR1JBREUgNiBNQVRIICBcdTIwMjIgIENPTUJJTklORyBMSUtFIFRFUk1TICYgRVFVSVZBTEVOVCBFWFBSRVNTSU9OUycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzAwZTVkNCcsXG4gICAgICAgIGxldHRlclNwYWNpbmc6IDEsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgLy8gNC10aWxlIHF1aWNrIHZpc3VhbCBsZWdlbmQgaW5zaWRlIGNhcmRcbiAgICBjb25zdCB0eXBlczogQXJyYXk8eyB0eXBlOiBUZXJtVHlwZTsgeDogbnVtYmVyOyBzYW1wbGU6IHN0cmluZzsgZGVzYzogc3RyaW5nIH0+ID0gW1xuICAgICAgeyB0eXBlOiAneDInLCB4OiAtMjQ2LCBzYW1wbGU6ICcyeFx1MDBCMicsIGRlc2M6ICd4XHUwMEIyIFBsYXRlJyB9LFxuICAgICAgeyB0eXBlOiAneCcsIHg6IC04Miwgc2FtcGxlOiAnM3gnLCBkZXNjOiAneCBSb2QnIH0sXG4gICAgICB7IHR5cGU6ICd5JywgeDogODIsIHNhbXBsZTogJzR5JywgZGVzYzogJ3kgSGV4JyB9LFxuICAgICAgeyB0eXBlOiAnY29uc3QnLCB4OiAyNDYsIHNhbXBsZTogJzUnLCBkZXNjOiAnVW5pdCBDdWJlJyB9LFxuICAgIF07XG4gICAgY29uc3QgbGVnZW5kTm9kZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5HYW1lT2JqZWN0W10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IGl0ZW0gb2YgdHlwZXMpIHtcbiAgICAgIGNvbnN0IG1ldGEgPSBURVJNX01FVEFbaXRlbS50eXBlXTtcbiAgICAgIGNvbnN0IGJveCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBib3guZmlsbFN0eWxlKDB4MTgyNTM0LCAwLjk1KTtcbiAgICAgIGJveC5saW5lU3R5bGUoMiwgbWV0YS5hY2NlbnRIZXgsIDAuNjUpO1xuICAgICAgYm94LmZpbGxSb3VuZGVkUmVjdChpdGVtLnggLSA3MiwgLTg0LCAxNDQsIDExNCwgMTApO1xuICAgICAgYm94LnN0cm9rZVJvdW5kZWRSZWN0KGl0ZW0ueCAtIDcyLCAtODQsIDE0NCwgMTE0LCAxMCk7XG5cbiAgICAgIGNvbnN0IHNwciA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShpdGVtLngsIC00MiwgbWV0YS50ZXh0dXJlS2V5KVxuICAgICAgICAuc2V0U2NhbGUoU1BSSVRFX1NDQUxFU1tpdGVtLnR5cGVdICogMC42Mik7XG4gICAgICBjb25zdCB2YWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dChpdGVtLngsIC00MiwgaXRlbS5zYW1wbGUsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMThweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgICBzdHJva2U6ICcjMGEwZjE0JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgIGNvbnN0IGxibCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KGl0ZW0ueCwgMTIsIGl0ZW0uZGVzYywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogbWV0YS5hY2NlbnRDc3MsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcbiAgICAgIGxlZ2VuZE5vZGVzLnB1c2goYm94LCBzcHIsIHZhbCwgbGJsKTtcbiAgICB9XG5cbiAgICBjb25zdCBydWxlcyA9IHRoaXMuYWRkXG4gICAgICAudGV4dChcbiAgICAgICAgMCxcbiAgICAgICAgNjYsXG4gICAgICAgICdEcmFnIG1hdGNoaW5nIHRpbGUgc2hhcGVzIHRvZ2V0aGVyIHRvIGFkZCB0aGVpciBjb2VmZmljaWVudHMuXFxuRmxpcCBkaXZlcnRlciBnYXRlcyB0byByb3V0ZSB0cmFja3MgXHUyMDE0IGZ1c2luZyB1bmxpa2Ugc2hhcGVzIGphbXMgdGhlIGNvbXBhY3RvciEnLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2Q0ZTRmNScsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICAgIGxpbmVTcGFjaW5nOiA2LFxuICAgICAgICB9XG4gICAgICApXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMuY3JlYXRlUHJpbWFyeUJ1dHRvbigwLCAxNTIsIDI2MCwgNTgsICdTVEFSVCBTSElGVCcsIDB4MDBjOWE3LCAoKSA9PiB7XG4gICAgICBmYWN0b3J5QXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5zdGFydFNoaWZ0KDApO1xuICAgIH0pO1xuXG4gICAgY2FyZC5hZGQoW3BhbmVsLCB0aXRsZSwgc3ViLCAuLi5sZWdlbmROb2RlcywgcnVsZXMsIHN0YXJ0QnRuXSk7XG4gICAgdGhpcy5vdmVybGF5TGF5ZXIuYWRkKFtzY3JpbSwgY2FyZF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93U2hpZnRDbGVhck92ZXJsYXkoKTogdm9pZCB7XG4gICAgdGhpcy5vdmVybGF5TGF5ZXIucmVtb3ZlQWxsKHRydWUpO1xuXG4gICAgY29uc3Qgc2NyaW0gPSB0aGlzLmFkZC5yZWN0YW5nbGUoVklSVFVBTF9XICogMC41LCBWSVJUVUFMX0ggKiAwLjUsIFZJUlRVQUxfVywgVklSVFVBTF9ILCAweDA3MGMxMiwgMC42Mik7XG4gICAgc2NyaW0uc2V0SW50ZXJhY3RpdmUoKTtcblxuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmFkZC5jb250YWluZXIoVklSVFVBTF9XICogMC41LCBWSVJUVUFMX0ggKiAwLjUgKyAxMCk7XG4gICAgY29uc3QgcGFuZWwgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIHBhbmVsLmZpbGxTdHlsZSgweDExMWMyNiwgMC45Nyk7XG4gICAgcGFuZWwubGluZVN0eWxlKDMsIDB4MzhlZjdkLCAxKTtcbiAgICBwYW5lbC5maWxsUm91bmRlZFJlY3QoLTM0MCwgLTE5NSwgNjgwLCAzOTAsIDE2KTtcbiAgICBwYW5lbC5zdHJva2VSb3VuZGVkUmVjdCgtMzQwLCAtMTk1LCA2ODAsIDM5MCwgMTYpO1xuXG4gICAgY29uc3Qgc3RhcnMgPSB0aGlzLmphbXMgPT09IDAgPyAnXHUyNjA1XHUyNjA1XHUyNjA1JyA6IHRoaXMuamFtcyA9PT0gMSA/ICdcdTI2MDVcdTI2MDVcdTI2MDYnIDogJ1x1MjYwNVx1MjYwNlx1MjYwNic7XG4gICAgY29uc3QgZWZmTGFiZWwgPSB0aGlzLmphbXMgPT09IDAgPyAnUEVSRkVDVCBFRkZJQ0lFTkNZIScgOiBgJHt0aGlzLmphbXN9IENPTVBBQ1RPUiBKQU0ke3RoaXMuamFtcyA+IDEgPyAnUycgOiAnJ31gO1xuXG4gICAgY29uc3QgaGVhZGluZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAtMTQ4LCBgU0hJRlQgJHt0aGlzLmFjdGl2ZVNoaWZ0LmlkfSBDT01QTEVURSFgLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMzZweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM1YWZmYWQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IHN0YXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC05OCwgYCR7c3RhcnN9ICAgJHtlZmZMYWJlbH1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjBweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmQ4NGQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIC8vIEVxdWF0aW9uIHByb29mIGJveFxuICAgIGNvbnN0IGVxQm94ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBlcUJveC5maWxsU3R5bGUoMHgxNzI3MzYsIDEpO1xuICAgIGVxQm94LmxpbmVTdHlsZSgyLCAweDM4ZWY3ZCwgMC41NSk7XG4gICAgZXFCb3guZmlsbFJvdW5kZWRSZWN0KC0yOTYsIC02NCwgNTkyLCAxMTQsIDEwKTtcbiAgICBlcUJveC5zdHJva2VSb3VuZGVkUmVjdCgtMjk2LCAtNjQsIDU5MiwgMTE0LCAxMCk7XG5cbiAgICBjb25zdCBzcmNFeHByID0gZm9ybWF0RXhwcmVzc2lvbih0aGlzLmFjdGl2ZVNoaWZ0LnRlcm1zLCB0cnVlKTtcbiAgICBjb25zdCB0Z3RFeHByID0gZm9ybWF0RXhwcmVzc2lvbihjb21wdXRlVGFyZ2V0VGVybXModGhpcy5hY3RpdmVTaGlmdC50ZXJtcyksIGZhbHNlKTtcblxuICAgIGNvbnN0IGVxTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTQwLCAnRVFVSVZBTEVOVCBTSU1QTElGSUVEIEVYUFJFU1NJT04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyM4OGIyZDQnLFxuICAgICAgICBsZXR0ZXJTcGFjaW5nOiAxLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IGVxVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCA2LCBgJHtzcmNFeHByfSAgID0gICAke3RndEV4cHJ9YCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzI1cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDU2MCB9LFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3Qgc2NvcmVMaW5lID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDc2LCBgU0hJRlQgU0NPUkU6ICske3RoaXMuc2hpZnRTY29yZX0gICAgXHUyMDIyICAgIFRPVEFMIFNDT1JFOiAke3RoaXMuc2NvcmV9YCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZiMzJjJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBuZXh0QnRuID0gdGhpcy5jcmVhdGVQcmltYXJ5QnV0dG9uKDAsIDE0MCwgMjUwLCA1NiwgJ05FWFQgU0hJRlQgXHUyMTkyJywgMHgwMGM5YTcsICgpID0+IHtcbiAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIGNhcmQuYWRkKFtwYW5lbCwgaGVhZGluZywgc3RhclRleHQsIGVxQm94LCBlcUxhYmVsLCBlcVRleHQsIHNjb3JlTGluZSwgbmV4dEJ0bl0pO1xuICAgIHRoaXMub3ZlcmxheUxheWVyLmFkZChbc2NyaW0sIGNhcmRdKTtcbiAgfVxuXG4gIHByaXZhdGUgc2hvd1ZpY3RvcnlPdmVybGF5KCk6IHZvaWQge1xuICAgIHRoaXMub3ZlcmxheUxheWVyLnJlbW92ZUFsbCh0cnVlKTtcblxuICAgIGNvbnN0IHNjcmltID0gdGhpcy5hZGQucmVjdGFuZ2xlKFZJUlRVQUxfVyAqIDAuNSwgVklSVFVBTF9IICogMC41LCBWSVJUVUFMX1csIFZJUlRVQUxfSCwgMHgwNzBjMTIsIDAuNjgpO1xuICAgIHNjcmltLnNldEludGVyYWN0aXZlKCk7XG5cbiAgICBjb25zdCBjYXJkID0gdGhpcy5hZGQuY29udGFpbmVyKFZJUlRVQUxfVyAqIDAuNSwgVklSVFVBTF9IICogMC41ICsgMTApO1xuICAgIGNvbnN0IHBhbmVsID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBwYW5lbC5maWxsU3R5bGUoMHgxMTFjMjYsIDAuOTcpO1xuICAgIHBhbmVsLmxpbmVTdHlsZSgzLCAweGZmYjMyYywgMSk7XG4gICAgcGFuZWwuZmlsbFJvdW5kZWRSZWN0KC0zNTAsIC0xOTUsIDcwMCwgMzkwLCAxNik7XG4gICAgcGFuZWwuc3Ryb2tlUm91bmRlZFJlY3QoLTM1MCwgLTE5NSwgNzAwLCAzOTAsIDE2KTtcblxuICAgIGNvbnN0IGhlYWRpbmcgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTEzOCwgJ0ZBQ1RPUlkgU0hJRlQgTUFTVEVSRUQhJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzM4cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZkODRkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBzdWIgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTg0LCAnWW91IHNpbXBsaWZpZWQgZXZlcnkgYWxnZWJyYSBsaW5lIGNsZWFubHkgYWNyb3NzIGFsbCBzaGlmdHMhJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgICBjb2xvcjogJyNkNGU2ZjcnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IHNyY0V4cHIgPSBmb3JtYXRFeHByZXNzaW9uKHRoaXMuYWN0aXZlU2hpZnQudGVybXMsIHRydWUpO1xuICAgIGNvbnN0IHRndEV4cHIgPSBmb3JtYXRFeHByZXNzaW9uKGNvbXB1dGVUYXJnZXRUZXJtcyh0aGlzLmFjdGl2ZVNoaWZ0LnRlcm1zKSwgZmFsc2UpO1xuXG4gICAgY29uc3QgZXFUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC0yNCwgYEZpbmFsIExpbmU6ICAke3NyY0V4cHJ9ICA9ICAke3RndEV4cHJ9YCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNWFmZmFkJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDYyMCB9LFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3Qgc2NvcmVTdW1tYXJ5ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDQ0LCBgVE9UQUwgU0NPUkU6ICR7dGhpcy5zY29yZX0gICBcdTIwMjIgICBISUdIIFNDT1JFOiAke01hdGgubWF4KHRoaXMuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKX1gLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmIzMmMnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIGNvbnN0IG92ZXJ0aW1lQnRuID0gdGhpcy5jcmVhdGVQcmltYXJ5QnV0dG9uKC0xMzYsIDEzMiwgMjM2LCA1NiwgJ09WRVJUSU1FIFNISUZUJywgMHgwMGM5YTcsICgpID0+IHtcbiAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5hZHZhbmNlVG9OZXh0U2hpZnQoKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IHJlcGxheUJ0biA9IHRoaXMuY3JlYXRlUHJpbWFyeUJ1dHRvbigxMzYsIDEzMiwgMjM2LCA1NiwgJ1JFUExBWSBTSElGVCAxJywgMHgzYjZlYTUsICgpID0+IHtcbiAgICAgIGZhY3RvcnlBdWRpby5wbGF5KCd1aScpO1xuICAgICAgdGhpcy5zY29yZSA9IDA7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoMCk7XG4gICAgfSk7XG5cbiAgICBjYXJkLmFkZChbcGFuZWwsIGhlYWRpbmcsIHN1YiwgZXFUZXh0LCBzY29yZVN1bW1hcnksIG92ZXJ0aW1lQnRuLCByZXBsYXlCdG5dKTtcbiAgICB0aGlzLm92ZXJsYXlMYXllci5hZGQoW3NjcmltLCBjYXJkXSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZVByaW1hcnlCdXR0b24oXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB3OiBudW1iZXIsXG4gICAgaDogbnVtYmVyLFxuICAgIGxhYmVsOiBzdHJpbmcsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBvbkNsaWNrOiAoKSA9PiB2b2lkXG4gICk6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIge1xuICAgIGNvbnN0IGMgPSB0aGlzLmFkZC5jb250YWluZXIoeCwgeSk7XG4gICAgY29uc3QgYmcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgIGNvbnN0IGRyYXcgPSAoaG92ZXI6IGJvb2xlYW4pID0+IHtcbiAgICAgIGJnLmNsZWFyKCk7XG4gICAgICBiZy5maWxsU3R5bGUoY29sb3IsIGhvdmVyID8gMSA6IDAuODgpO1xuICAgICAgYmcubGluZVN0eWxlKDIsIDB4ZmZmZmZmLCBob3ZlciA/IDAuOTUgOiAwLjUpO1xuICAgICAgYmcuZmlsbFJvdW5kZWRSZWN0KC13ICogMC41LCAtaCAqIDAuNSwgdywgaCwgMTApO1xuICAgICAgYmcuc3Ryb2tlUm91bmRlZFJlY3QoLXcgKiAwLjUsIC1oICogMC41LCB3LCBoLCAxMCk7XG4gICAgfTtcbiAgICBkcmF3KGZhbHNlKTtcblxuICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCBsYWJlbCwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzIxcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjMDcxNDFhJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjLmFkZChbYmcsIHR4dF0pO1xuICAgIGMuc2V0U2l6ZSh3LCBoKTtcbiAgICBjLnNldEludGVyYWN0aXZlKHsgdXNlSGFuZEN1cnNvcjogdHJ1ZSB9KTtcbiAgICBjLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IGRyYXcodHJ1ZSkpO1xuICAgIGMub24oJ3BvaW50ZXJvdXQnLCAoKSA9PiBkcmF3KGZhbHNlKSk7XG4gICAgYy5vbigncG9pbnRlcmRvd24nLCAoKSA9PiBvbkNsaWNrKCkpO1xuICAgIHJldHVybiBjO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkRHQgPSBNYXRoLm1pbigwLjA1LCBNYXRoLm1heCgwLCBkdCkpO1xuXG4gICAgdGhpcy5jb21wYWN0b3JQdWxzZSArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBVcGRhdGUgamFtIHRpbWVyXG4gICAgaWYgKHRoaXMuamFtVGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmphbVRpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5qYW1UaW1lciAtIGNsYW1wZWREdCk7XG4gICAgICBjb25zdCBmcmFjID0gdGhpcy5qYW1UaW1lciAvIHRoaXMuamFtRHVyYXRpb247XG4gICAgICB0aGlzLmphbUJhckZpbGwuY2xlYXIoKTtcbiAgICAgIHRoaXMuamFtQmFyRmlsbC5maWxsU3R5bGUoMHhmZjRiNjYsIDEpO1xuICAgICAgdGhpcy5qYW1CYXJGaWxsLmZpbGxSb3VuZGVkUmVjdCgtMjgwLCAyMiwgNTYwICogZnJhYywgNywgMyk7XG4gICAgICBpZiAodGhpcy5qYW1UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuamFtQmFubmVyLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEFkdmFuY2UgY29udmV5b3IgYmVsdHMgd2hlbiBub3QgamFtbWVkXG4gICAgY29uc3Qgc3BlZWQgPSB0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyA/IDM4IDogdGhpcy5hY3RpdmVTaGlmdC5zcGVlZDtcbiAgICBpZiAodGhpcy5qYW1UaW1lciA8PSAwKSB7XG4gICAgICB0aGlzLmJlbHRPZmZzZXQgKz0gc3BlZWQgKiBjbGFtcGVkRHQ7XG4gICAgfVxuXG4gICAgLy8gQWR2YW5jZSB0aWxlcyBhbG9uZyB0cmFja3NcbiAgICBpZiAodGhpcy5qYW1UaW1lciA8PSAwKSB7XG4gICAgICBmb3IgKGNvbnN0IHRpbGUgb2YgdGhpcy50aWxlcykge1xuICAgICAgICBpZiAodGlsZS5kcmFnZ2luZykgY29udGludWU7XG4gICAgICAgIC8vIEdlbnRseSBzbG93IGRvd24gaW5zaWRlIG1hZ25ldGljIGNvbXBhY3RvciB6b25lIHNvIHNvcnRpbmcgaXMgY29tZm9ydGFibGVcbiAgICAgICAgY29uc3QgbG9jYWxTcGVlZCA9IGlzSW5Db21wYWN0b3Jab25lKHRpbGUueCwgdGlsZS55KSA/IHNwZWVkICogMC42MiA6IHNwZWVkO1xuICAgICAgICB0aWxlLmRpc3QgKz0gbG9jYWxTcGVlZCAqIGNsYW1wZWREdDtcblxuICAgICAgICBjb25zdCBzZWcgPSBUUkFDS1NbdGlsZS50cmFja107XG4gICAgICAgIGlmICh0aWxlLmRpc3QgPj0gc2VnLnRvdGFsTGVuZ3RoKSB7XG4gICAgICAgICAgY29uc3Qgb3ZlcmZsb3cgPSB0aWxlLmRpc3QgLSBzZWcudG90YWxMZW5ndGg7XG4gICAgICAgICAgbGV0IG5leHRUcmFjazogVHJhY2tJZCA9IHNlZy5uZXh0VHJhY2s7XG4gICAgICAgICAgaWYgKHNlZy5lbmRHYXRlSWQpIHtcbiAgICAgICAgICAgIGNvbnN0IGd2ID0gdGhpcy5nYXRlcy5maW5kKChnKSA9PiBnLnN0YXRlLmlkID09PSBzZWcuZW5kR2F0ZUlkKTtcbiAgICAgICAgICAgIGlmIChndiAmJiBndi5zdGF0ZS5lbmFibGVkKSB7XG4gICAgICAgICAgICAgIG5leHRUcmFjayA9IGd2LnN0YXRlLmZsaXBwZWQgPyBndi5zdGF0ZS5hbHRUYXJnZXQgOiBndi5zdGF0ZS5kZWZhdWx0VGFyZ2V0O1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgICB0aWxlLnRyYWNrID0gbmV4dFRyYWNrO1xuICAgICAgICAgIHRpbGUuZGlzdCA9IG92ZXJmbG93O1xuICAgICAgICB9XG5cbiAgICAgICAgY29uc3QgcG9zID0gc2FtcGxlVHJhY2sodGlsZS50cmFjaywgdGlsZS5kaXN0KTtcbiAgICAgICAgdGlsZS54ID0gcG9zLng7XG4gICAgICAgIHRpbGUueSA9IHBvcy55O1xuICAgICAgICB0aWxlLmNvbnRhaW5lci5zZXRQb3NpdGlvbih0aWxlLngsIHRpbGUueSk7XG4gICAgICB9XG5cbiAgICAgIC8vIFNvZnQgYW50aS1vdmVybGFwIHNwYWNpbmcgb24gdGhlIHNhbWUgdHJhY2sgc28gdGlsZXMgcmVtYWluIGNyaXNwIGFuZCByZWFkYWJsZVxuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB0aGlzLnRpbGVzLmxlbmd0aDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGEgPSB0aGlzLnRpbGVzW2ldO1xuICAgICAgICBpZiAoYS5kcmFnZ2luZykgY29udGludWU7XG4gICAgICAgIGZvciAobGV0IGogPSBpICsgMTsgaiA8IHRoaXMudGlsZXMubGVuZ3RoOyBqKyspIHtcbiAgICAgICAgICBjb25zdCBiID0gdGhpcy50aWxlc1tqXTtcbiAgICAgICAgICBpZiAoYi5kcmFnZ2luZyB8fCBhLnRyYWNrICE9PSBiLnRyYWNrKSBjb250aW51ZTtcbiAgICAgICAgICBjb25zdCBkaWZmID0gYi5kaXN0IC0gYS5kaXN0O1xuICAgICAgICAgIGNvbnN0IG1pblNlcCA9IDExMjtcbiAgICAgICAgICBpZiAoTWF0aC5hYnMoZGlmZikgPCBtaW5TZXApIHtcbiAgICAgICAgICAgIGNvbnN0IHB1c2ggPSAobWluU2VwIC0gTWF0aC5hYnMoZGlmZikpICogMC4xNDtcbiAgICAgICAgICAgIGlmIChkaWZmID49IDApIHtcbiAgICAgICAgICAgICAgYi5kaXN0ICs9IHB1c2g7XG4gICAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgICBhLmRpc3QgKz0gcHVzaDtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gY2xhbXBlZER0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBwLnggKz0gcC52eCAqIGNsYW1wZWREdDtcbiAgICAgIHAueSArPSBwLnZ5ICogY2xhbXBlZER0O1xuICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgcC52eSAqPSAwLjk0O1xuICAgIH1cblxuICAgIC8vIFJlZHJhdyBkeW5hbWljIGdyYXBoaWNzXG4gICAgdGhpcy5kcmF3QmVsdFRyZWFkcygpO1xuICAgIGNvbnN0IGhvdmVyaW5nSW5Db21wYWN0b3IgPVxuICAgICAgdGhpcy5kcmFnZ2VkVGlsZSAhPT0gbnVsbCAmJlxuICAgICAgdGhpcy5ob3ZlclRhcmdldFRpbGUgIT09IG51bGwgJiZcbiAgICAgIChpc0luQ29tcGFjdG9yWm9uZSh0aGlzLmRyYWdnZWRUaWxlLngsIHRoaXMuZHJhZ2dlZFRpbGUueSkgfHxcbiAgICAgICAgaXNJbkNvbXBhY3RvclpvbmUodGhpcy5ob3ZlclRhcmdldFRpbGUueCwgdGhpcy5ob3ZlclRhcmdldFRpbGUueSkpO1xuICAgIHRoaXMuZHJhd0NvbXBhY3RvclBhZChcbiAgICAgIGhvdmVyaW5nSW5Db21wYWN0b3IgJiYgdGhpcy5ob3ZlcklzTWF0Y2gsXG4gICAgICB0aGlzLmphbVRpbWVyID4gMCB8fCAoaG92ZXJpbmdJbkNvbXBhY3RvciAmJiAhdGhpcy5ob3ZlcklzTWF0Y2gpXG4gICAgKTtcbiAgICB0aGlzLnJlbmRlckZ4TGF5ZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyRnhMYXllcigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5meEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBNYWduZXRpYyB0ZXRoZXIgYXJjIGJldHdlZW4gZHJhZ2dlZCB0aWxlIGFuZCBob3ZlciB0YXJnZXRcbiAgICBpZiAodGhpcy5kcmFnZ2VkVGlsZSAmJiB0aGlzLmhvdmVyVGFyZ2V0VGlsZSkge1xuICAgICAgY29uc3QgYSA9IHRoaXMuZHJhZ2dlZFRpbGU7XG4gICAgICBjb25zdCBiID0gdGhpcy5ob3ZlclRhcmdldFRpbGU7XG4gICAgICBjb25zdCBjb2xvciA9IHRoaXMuaG92ZXJJc01hdGNoID8gMHgzOGVmN2QgOiAweGZmM2I1YztcbiAgICAgIGcubGluZVN0eWxlKDUsIGNvbG9yLCAwLjg1KTtcbiAgICAgIGcubGluZUJldHdlZW4oYS54LCBhLnksIGIueCwgYi55KTtcbiAgICAgIGcubGluZVN0eWxlKDEyLCBjb2xvciwgMC4yMik7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGEueCwgYS55LCBiLngsIGIueSk7XG4gICAgfVxuXG4gICAgLy8gUGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBnLmZpbGxTdHlsZShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGFscGhhKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZGVsdGEgLyAxMDAwKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBjdXJyZW50VGVybXM6IFRlcm1TcGVjW10gPSB0aGlzLnRpbGVzLm1hcCgodCkgPT4gKHsgdHlwZTogdC50eXBlLCBjb2VmZjogdC5jb2VmZiB9KSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDAsIDMgLSB0aGlzLmphbXMpLFxuICAgICAgc2hpZnQ6IHRoaXMuYWN0aXZlU2hpZnQuaWQsXG4gICAgICB0b3RhbFNoaWZ0czogU0hJRlRTLmxlbmd0aCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBqYW1zOiB0aGlzLmphbXMsXG4gICAgICBqYW1tZWQ6IHRoaXMuamFtVGltZXIgPiAwLFxuICAgICAgbWVyZ2VzTGVmdDogY291bnRSZW1haW5pbmdNZXJnZXMoY3VycmVudFRlcm1zKSxcbiAgICAgIHNvdXJjZUV4cHJlc3Npb246IGZvcm1hdEV4cHJlc3Npb24odGhpcy5hY3RpdmVTaGlmdC50ZXJtcywgdHJ1ZSksXG4gICAgICBjdXJyZW50RXhwcmVzc2lvbjogZm9ybWF0RXhwcmVzc2lvbihjdXJyZW50VGVybXMsIGZhbHNlKSxcbiAgICAgIHRhcmdldEV4cHJlc3Npb246IGZvcm1hdEV4cHJlc3Npb24oY29tcHV0ZVRhcmdldFRlcm1zKHRoaXMuYWN0aXZlU2hpZnQudGVybXMpLCBmYWxzZSksXG4gICAgICB0aWxlczogdGhpcy50aWxlcy5tYXAoKHQpID0+ICh7XG4gICAgICAgIGlkOiB0LmlkLFxuICAgICAgICB0eXBlOiB0LnR5cGUsXG4gICAgICAgIGNvZWZmOiB0LmNvZWZmLFxuICAgICAgICBsYWJlbDogZm9ybWF0VGVybSh0LnR5cGUsIHQuY29lZmYpLFxuICAgICAgICB4OiBNYXRoLnJvdW5kKHQueCksXG4gICAgICAgIHk6IE1hdGgucm91bmQodC55KSxcbiAgICAgICAgdHJhY2s6IHQudHJhY2ssXG4gICAgICB9KSksXG4gICAgICBnYXRlczogdGhpcy5nYXRlcy5tYXAoKGd2KSA9PiAoe1xuICAgICAgICBpZDogZ3Yuc3RhdGUuaWQsXG4gICAgICAgIGZsaXBwZWQ6IGd2LnN0YXRlLmZsaXBwZWQsXG4gICAgICAgIGVuYWJsZWQ6IGd2LnN0YXRlLmVuYWJsZWQsXG4gICAgICB9KSksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJTdGFnZVgpLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMucG9pbnRlclN0YWdlWSksXG4gICAgICAgIGRyYWdnaW5nVGlsZUlkOiB0aGlzLmRyYWdnZWRUaWxlID8gdGhpcy5kcmFnZ2VkVGlsZS5pZCA6IG51bGwsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjZW5lID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2NlbmUucGF1c2VkID0gdHJ1ZTtcbiAgICAgIH0sXG4gICAgICByZXN1bWUoKTogdm9pZCB7XG4gICAgICAgIHNjZW5lLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U2hpZnQoc2hpZnRJbmRleCA9IDApOiB2b2lkIHtcbiAgICAgICAgc2NlbmUuc3RhcnRTaGlmdChzaGlmdEluZGV4KTtcbiAgICAgIH0sXG4gICAgICB0b2dnbGVHYXRlKGdhdGVJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgICAgIHJldHVybiBzY2VuZS50b2dnbGVHYXRlKGdhdGVJZCk7XG4gICAgICB9LFxuICAgICAgYXR0ZW1wdE1lcmdlKHRpbGVJZEE6IG51bWJlciwgdGlsZUlkQjogbnVtYmVyKSB7XG4gICAgICAgIHJldHVybiBzY2VuZS5hdHRlbXB0TWVyZ2VCeUlkKHRpbGVJZEEsIHRpbGVJZEIpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBUZXJtU3BlYywgVGVybVR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFRFUk1fT1JERVI6IFRlcm1UeXBlW10gPSBbJ3gyJywgJ3gnLCAneScsICdjb25zdCddO1xuXG5leHBvcnQgaW50ZXJmYWNlIFRlcm1WaXN1YWxNZXRhIHtcbiAgdHlwZTogVGVybVR5cGU7XG4gIG5hbWU6IHN0cmluZztcbiAgc2hvcnROYW1lOiBzdHJpbmc7XG4gIHRleHR1cmVLZXk6IHN0cmluZztcbiAgYWNjZW50SGV4OiBudW1iZXI7XG4gIGFjY2VudENzczogc3RyaW5nO1xuICAvKiogVGFyZ2V0IGRpc3BsYXkgd2lkdGgvaGVpZ2h0IGluIDEyODB4NzIwIHZpcnR1YWwgcGl4ZWxzICovXG4gIGRpc3BsYXlXOiBudW1iZXI7XG4gIGRpc3BsYXlIOiBudW1iZXI7XG4gIC8qKiBIaXQgcmFkaXVzIGZvciBtYWduZXRpYyBwcm94aW1pdHkgKi9cbiAgcmFkaXVzOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjb25zdCBURVJNX01FVEE6IFJlY29yZDxUZXJtVHlwZSwgVGVybVZpc3VhbE1ldGE+ID0ge1xuICB4Mjoge1xuICAgIHR5cGU6ICd4MicsXG4gICAgbmFtZTogJ3hcdTAwQjIgUGxhdGUnLFxuICAgIHNob3J0TmFtZTogJ3hcdTAwQjInLFxuICAgIHRleHR1cmVLZXk6ICd0aWxlX3gyJyxcbiAgICBhY2NlbnRIZXg6IDB4MDBlNWQ0LFxuICAgIGFjY2VudENzczogJyMwMGU1ZDQnLFxuICAgIGRpc3BsYXlXOiA5NCxcbiAgICBkaXNwbGF5SDogOTQsXG4gICAgcmFkaXVzOiA1MixcbiAgfSxcbiAgeDoge1xuICAgIHR5cGU6ICd4JyxcbiAgICBuYW1lOiAneCBSb2QnLFxuICAgIHNob3J0TmFtZTogJ3gnLFxuICAgIHRleHR1cmVLZXk6ICd0aWxlX3gnLFxuICAgIGFjY2VudEhleDogMHhmZmIzMmMsXG4gICAgYWNjZW50Q3NzOiAnI2ZmYjMyYycsXG4gICAgZGlzcGxheVc6IDEzMixcbiAgICBkaXNwbGF5SDogNDgsXG4gICAgcmFkaXVzOiA1NCxcbiAgfSxcbiAgeToge1xuICAgIHR5cGU6ICd5JyxcbiAgICBuYW1lOiAneSBIZXgnLFxuICAgIHNob3J0TmFtZTogJ3knLFxuICAgIHRleHR1cmVLZXk6ICd0aWxlX3knLFxuICAgIGFjY2VudEhleDogMHhkMDY2ZmYsXG4gICAgYWNjZW50Q3NzOiAnI2QwNjZmZicsXG4gICAgZGlzcGxheVc6IDg0LFxuICAgIGRpc3BsYXlIOiA5NCxcbiAgICByYWRpdXM6IDUwLFxuICB9LFxuICBjb25zdDoge1xuICAgIHR5cGU6ICdjb25zdCcsXG4gICAgbmFtZTogJ1VuaXQgQ3ViZScsXG4gICAgc2hvcnROYW1lOiAnMScsXG4gICAgdGV4dHVyZUtleTogJ3RpbGVfY29uc3QnLFxuICAgIGFjY2VudEhleDogMHhmZjZlNGEsXG4gICAgYWNjZW50Q3NzOiAnI2ZmNmU0YScsXG4gICAgZGlzcGxheVc6IDY4LFxuICAgIGRpc3BsYXlIOiA2OCxcbiAgICByYWRpdXM6IDQwLFxuICB9LFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFRlcm0odHlwZTogVGVybVR5cGUsIGNvZWZmOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoY29lZmYgPT09IDApIHJldHVybiAnMCc7XG4gIGlmICh0eXBlID09PSAnY29uc3QnKSByZXR1cm4gYCR7Y29lZmZ9YDtcbiAgY29uc3Qgc3ltYm9sID0gdHlwZSA9PT0gJ3gyJyA/ICd4XHUwMEIyJyA6IHR5cGU7XG4gIGlmIChjb2VmZiA9PT0gMSkgcmV0dXJuIHN5bWJvbDtcbiAgaWYgKGNvZWZmID09PSAtMSkgcmV0dXJuIGAtJHtzeW1ib2x9YDtcbiAgcmV0dXJuIGAke2NvZWZmfSR7c3ltYm9sfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRFeHByZXNzaW9uKHRlcm1zOiBUZXJtU3BlY1tdLCBwcmVzZXJ2ZU9yZGVyID0gZmFsc2UpOiBzdHJpbmcge1xuICBjb25zdCBmaWx0ZXJlZCA9IHRlcm1zLmZpbHRlcigodCkgPT4gdC5jb2VmZiAhPT0gMCk7XG4gIGlmIChmaWx0ZXJlZC5sZW5ndGggPT09IDApIHJldHVybiAnMCc7XG5cbiAgY29uc3Qgb3JkZXJlZCA9IHByZXNlcnZlT3JkZXJcbiAgICA/IGZpbHRlcmVkXG4gICAgOiBbLi4uZmlsdGVyZWRdLnNvcnQoKGEsIGIpID0+IFRFUk1fT1JERVIuaW5kZXhPZihhLnR5cGUpIC0gVEVSTV9PUkRFUi5pbmRleE9mKGIudHlwZSkpO1xuXG4gIHJldHVybiBvcmRlcmVkXG4gICAgLm1hcCgodGVybSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBhYnNDb2VmZiA9IE1hdGguYWJzKHRlcm0uY29lZmYpO1xuICAgICAgY29uc3QgcG9zaXRpdmVUZXh0ID0gZm9ybWF0VGVybSh0ZXJtLnR5cGUsIGFic0NvZWZmKTtcbiAgICAgIGlmIChpZHggPT09IDApIHtcbiAgICAgICAgcmV0dXJuIHRlcm0uY29lZmYgPCAwID8gYC0ke3Bvc2l0aXZlVGV4dH1gIDogcG9zaXRpdmVUZXh0O1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRlcm0uY29lZmYgPCAwID8gYCAtICR7cG9zaXRpdmVUZXh0fWAgOiBgICsgJHtwb3NpdGl2ZVRleHR9YDtcbiAgICB9KVxuICAgIC5qb2luKCcnKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNvbXB1dGVUYXJnZXRUZXJtcyh0ZXJtczogVGVybVNwZWNbXSk6IFRlcm1TcGVjW10ge1xuICBjb25zdCB0b3RhbHM6IFJlY29yZDxUZXJtVHlwZSwgbnVtYmVyPiA9IHsgeDI6IDAsIHg6IDAsIHk6IDAsIGNvbnN0OiAwIH07XG4gIGZvciAoY29uc3QgdCBvZiB0ZXJtcykge1xuICAgIHRvdGFsc1t0LnR5cGVdICs9IHQuY29lZmY7XG4gIH1cbiAgY29uc3QgcmVzdWx0OiBUZXJtU3BlY1tdID0gW107XG4gIGZvciAoY29uc3QgdHlwZSBvZiBURVJNX09SREVSKSB7XG4gICAgaWYgKHRvdGFsc1t0eXBlXSAhPT0gMCkge1xuICAgICAgcmVzdWx0LnB1c2goeyB0eXBlLCBjb2VmZjogdG90YWxzW3R5cGVdIH0pO1xuICAgIH1cbiAgfVxuICByZXR1cm4gcmVzdWx0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY291bnRSZW1haW5pbmdNZXJnZXModGVybXM6IFRlcm1TcGVjW10pOiBudW1iZXIge1xuICBjb25zdCBjb3VudHM6IFJlY29yZDxUZXJtVHlwZSwgbnVtYmVyPiA9IHsgeDI6IDAsIHg6IDAsIHk6IDAsIGNvbnN0OiAwIH07XG4gIGZvciAoY29uc3QgdCBvZiB0ZXJtcykge1xuICAgIGNvdW50c1t0LnR5cGVdICs9IDE7XG4gIH1cbiAgbGV0IG1lcmdlcyA9IDA7XG4gIGZvciAoY29uc3QgdHlwZSBvZiBURVJNX09SREVSKSB7XG4gICAgaWYgKGNvdW50c1t0eXBlXSA+IDEpIHtcbiAgICAgIG1lcmdlcyArPSBjb3VudHNbdHlwZV0gLSAxO1xuICAgIH1cbiAgfVxuICByZXR1cm4gbWVyZ2VzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNGdWxseVNpbXBsaWZpZWQodGVybXM6IFRlcm1TcGVjW10pOiBib29sZWFuIHtcbiAgcmV0dXJuIGNvdW50UmVtYWluaW5nTWVyZ2VzKHRlcm1zKSA9PT0gMDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFVubGlrZVJlYXNvbihhOiBUZXJtVHlwZSwgYjogVGVybVR5cGUpOiBzdHJpbmcge1xuICBjb25zdCBwYWlyID0gbmV3IFNldDxUZXJtVHlwZT4oW2EsIGJdKTtcbiAgaWYgKHBhaXIuaGFzKCd4MicpICYmIHBhaXIuaGFzKCd4JykpIHtcbiAgICByZXR1cm4gJ3hcdTAwQjIgcGxhdGVzIGFuZCB4IHJvZHMgaGF2ZSBkaWZmZXJlbnQgZXhwb25lbnRzISc7XG4gIH1cbiAgaWYgKHBhaXIuaGFzKCd4JykgJiYgcGFpci5oYXMoJ3knKSkge1xuICAgIHJldHVybiAneCByb2RzIGFuZCB5IGhleGVzIGFyZSBkaWZmZXJlbnQgdmFyaWFibGVzISc7XG4gIH1cbiAgaWYgKHBhaXIuaGFzKCd4MicpICYmIHBhaXIuaGFzKCd5JykpIHtcbiAgICByZXR1cm4gJ3hcdTAwQjIgcGxhdGVzIGFuZCB5IGhleGVzIGFyZSBkaWZmZXJlbnQgdmFyaWFibGVzISc7XG4gIH1cbiAgaWYgKHBhaXIuaGFzKCdjb25zdCcpKSB7XG4gICAgY29uc3Qgb3RoZXIgPSBhID09PSAnY29uc3QnID8gYiA6IGE7XG4gICAgcmV0dXJuIGBVbml0IGN1YmVzIChjb25zdGFudHMpIGNhbm5vdCBmdXNlIHdpdGggJHtURVJNX01FVEFbb3RoZXJdLnNob3J0TmFtZX0gdGVybXMhYDtcbiAgfVxuICByZXR1cm4gJ09ubHkgbWF0Y2hpbmcgc2hhcGVzIHdpdGggdGhlIHNhbWUgdmFyaWFibGUgYW5kIHBvd2VyIGNhbiBmdXNlISc7XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPSAnbWVyZ2UnIHwgJ2NhbmNlbCcgfCAnZGl2ZXJ0JyB8ICdqYW0nIHwgJ3BpY2t1cCcgfCAndWknIHwgJ2NsZWFyJztcblxuY2xhc3MgRmFjdG9yeUF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzgsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3Rlcm1fZnVzaW9uX2ZhY3RvcnlfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0MCxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9mYWN0b3J5Lm1wMycsXG4gICAgICBtZXJnZTogJ2Fzc2V0cy9hdWRpby9zZnhfbWVyZ2Uud2F2JyxcbiAgICAgIGNhbmNlbDogJ2Fzc2V0cy9hdWRpby9zZnhfY2FuY2VsLndhdicsXG4gICAgICBkaXZlcnQ6ICdhc3NldHMvYXVkaW8vc2Z4X2RpdmVydC53YXYnLFxuICAgICAgamFtOiAnYXNzZXRzL2F1ZGlvL3NmeF9qYW0ud2F2JyxcbiAgICAgIHBpY2t1cDogJ2Fzc2V0cy9hdWRpby9zZnhfcGlja3VwLndhdicsXG4gICAgICB1aTogJ2Fzc2V0cy9hdWRpby9zZnhfdWkud2F2JyxcbiAgICAgIGNsZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGVhci53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDQwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCByYXRlID0gMS4wKTogdm9pZCB7XG4gICAgdm9pZCB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwge1xuICAgICAgdm9sdW1lOiBrZXkgPT09ICdqYW0nID8gMC44NSA6IGtleSA9PT0gJ21lcmdlJyB8fCBrZXkgPT09ICdjbGVhcicgPyAwLjgyIDogMC42OCxcbiAgICAgIHJhdGUsXG4gICAgICBqaXR0ZXI6IGtleSA9PT0gJ21lcmdlJyA/IDAuMDQgOiAwLjAyLFxuICAgIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgICBpZiAoIW11dGVkICYmICF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB9XG4gICAgcmV0dXJuIG11dGVkO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBmYWN0b3J5QXVkaW8gPSBuZXcgRmFjdG9yeUF1ZGlvKCk7XG4iLCAiaW1wb3J0IHR5cGUgeyBEaXZlcnRlckdhdGVTdGF0ZSwgVHJhY2tJZCB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFBvaW50IHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG59XG5cbmV4cG9ydCBpbnRlcmZhY2UgVHJhY2tTZWdtZW50IHtcbiAgaWQ6IFRyYWNrSWQ7XG4gIHBvaW50czogUG9pbnRbXTtcbiAgbGVuZ3RoczogbnVtYmVyW107XG4gIHRvdGFsTGVuZ3RoOiBudW1iZXI7XG4gIC8qKiBHYXRlIGF0IHRoZSBlbmQgb2YgdGhpcyBzZWdtZW50LCBpZiBhbnkgKi9cbiAgZW5kR2F0ZUlkPzogc3RyaW5nO1xuICAvKiogTmV4dCB0cmFjayBpZiBubyBnYXRlIG9yIGdhdGUgZGlzYWJsZWQgKi9cbiAgbmV4dFRyYWNrOiBUcmFja0lkO1xufVxuXG5leHBvcnQgY29uc3QgVklSVFVBTF9XID0gMTI4MDtcbmV4cG9ydCBjb25zdCBWSVJUVUFMX0ggPSA3MjA7XG5cbi8qKiBNYWduZXRpYyBDb21wYWN0b3IgRnVzaW9uIFpvbmUgYm91bmRzICh2aXJ0dWFsIGNvb3JkaW5hdGVzKSAqL1xuZXhwb3J0IGNvbnN0IENPTVBBQ1RPUl9aT05FID0ge1xuICB4OiA3OTIsXG4gIHk6IDM4MixcbiAgdzogMjg4LFxuICBoOiAxMTgsXG59O1xuXG5mdW5jdGlvbiBidWlsZFNlZ21lbnQoXG4gIGlkOiBUcmFja0lkLFxuICBwb2ludHM6IFBvaW50W10sXG4gIG5leHRUcmFjazogVHJhY2tJZCxcbiAgZW5kR2F0ZUlkPzogc3RyaW5nXG4pOiBUcmFja1NlZ21lbnQge1xuICBjb25zdCBsZW5ndGhzOiBudW1iZXJbXSA9IFswXTtcbiAgbGV0IHRvdGFsID0gMDtcbiAgZm9yIChsZXQgaSA9IDE7IGkgPCBwb2ludHMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBkeCA9IHBvaW50c1tpXS54IC0gcG9pbnRzW2kgLSAxXS54O1xuICAgIGNvbnN0IGR5ID0gcG9pbnRzW2ldLnkgLSBwb2ludHNbaSAtIDFdLnk7XG4gICAgdG90YWwgKz0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgIGxlbmd0aHMucHVzaCh0b3RhbCk7XG4gIH1cbiAgcmV0dXJuIHsgaWQsIHBvaW50cywgbGVuZ3RocywgdG90YWxMZW5ndGg6IHRvdGFsLCBlbmRHYXRlSWQsIG5leHRUcmFjayB9O1xufVxuXG4vKipcbiAqIENsb3NlZC1sb29wIG11bHRpLXRyYWNrIGNvbnZleW9yIGxheW91dCBpbnNpZGUgMTI4MHg3MjAgdmlydHVhbCBzdGFnZS5cbiAqIFRvcCBIVUQgc2l0cyBpbiB5OiAwLi4xMDg7IEJvdHRvbSBsZWdlbmQgYmFyIHNpdHMgaW4geTogNjQ2Li43MjAuXG4gKiBDb252ZXlvciB0cmFja3MgY2xlYW5seSBvY2N1cHkgeDogMTEyLi4xMTQ4LCB5OiAxNzYuLjU4Ni5cbiAqL1xuZXhwb3J0IGNvbnN0IFRSQUNLUzogUmVjb3JkPFRyYWNrSWQsIFRyYWNrU2VnbWVudD4gPSB7XG4gIGludGFrZTogYnVpbGRTZWdtZW50KFxuICAgICdpbnRha2UnLFxuICAgIFtcbiAgICAgIHsgeDogMTEyLCB5OiAzODIgfSxcbiAgICAgIHsgeDogMzMyLCB5OiAzODIgfSxcbiAgICBdLFxuICAgICd1cHBlcicsXG4gICAgJ2dhdGUxJ1xuICApLFxuICB1cHBlcjogYnVpbGRTZWdtZW50KFxuICAgICd1cHBlcicsXG4gICAgW1xuICAgICAgeyB4OiAzMzIsIHk6IDM4MiB9LFxuICAgICAgeyB4OiA0MDQsIHk6IDIzOCB9LFxuICAgICAgeyB4OiA1NjQsIHk6IDIzOCB9LFxuICAgIF0sXG4gICAgJ3JldHVyblVwcGVyJyxcbiAgICAnZ2F0ZTInXG4gICksXG4gIGxvd2VyOiBidWlsZFNlZ21lbnQoXG4gICAgJ2xvd2VyJyxcbiAgICBbXG4gICAgICB7IHg6IDMzMiwgeTogMzgyIH0sXG4gICAgICB7IHg6IDQwNCwgeTogNTI2IH0sXG4gICAgICB7IHg6IDU2NCwgeTogNTI2IH0sXG4gICAgXSxcbiAgICAncmV0dXJuTG93ZXInLFxuICAgICdnYXRlMydcbiAgKSxcbiAgY2VudGVyRnJvbVVwcGVyOiBidWlsZFNlZ21lbnQoXG4gICAgJ2NlbnRlckZyb21VcHBlcicsXG4gICAgW1xuICAgICAgeyB4OiA1NjQsIHk6IDIzOCB9LFxuICAgICAgeyB4OiA2MzQsIHk6IDM4MiB9LFxuICAgIF0sXG4gICAgJ2NlbnRlcidcbiAgKSxcbiAgY2VudGVyRnJvbUxvd2VyOiBidWlsZFNlZ21lbnQoXG4gICAgJ2NlbnRlckZyb21Mb3dlcicsXG4gICAgW1xuICAgICAgeyB4OiA1NjQsIHk6IDUyNiB9LFxuICAgICAgeyB4OiA2MzQsIHk6IDM4MiB9LFxuICAgIF0sXG4gICAgJ2NlbnRlcidcbiAgKSxcbiAgY2VudGVyOiBidWlsZFNlZ21lbnQoXG4gICAgJ2NlbnRlcicsXG4gICAgW1xuICAgICAgeyB4OiA2MzQsIHk6IDM4MiB9LFxuICAgICAgeyB4OiA5NjQsIHk6IDM4MiB9LFxuICAgICAgeyB4OiAxMTQ4LCB5OiAzODIgfSxcbiAgICAgIHsgeDogMTE0OCwgeTogMjM4IH0sXG4gICAgICB7IHg6IDExNDgsIHk6IDE3NiB9LFxuICAgICAgeyB4OiAxMTIsIHk6IDE3NiB9LFxuICAgICAgeyB4OiAxMTIsIHk6IDM4MiB9LFxuICAgIF0sXG4gICAgJ2ludGFrZSdcbiAgKSxcbiAgcmV0dXJuVXBwZXI6IGJ1aWxkU2VnbWVudChcbiAgICAncmV0dXJuVXBwZXInLFxuICAgIFtcbiAgICAgIHsgeDogNTY0LCB5OiAyMzggfSxcbiAgICAgIHsgeDogMTE0OCwgeTogMjM4IH0sXG4gICAgICB7IHg6IDExNDgsIHk6IDE3NiB9LFxuICAgICAgeyB4OiAxMTIsIHk6IDE3NiB9LFxuICAgICAgeyB4OiAxMTIsIHk6IDM4MiB9LFxuICAgIF0sXG4gICAgJ2ludGFrZSdcbiAgKSxcbiAgcmV0dXJuTG93ZXI6IGJ1aWxkU2VnbWVudChcbiAgICAncmV0dXJuTG93ZXInLFxuICAgIFtcbiAgICAgIHsgeDogNTY0LCB5OiA1MjYgfSxcbiAgICAgIHsgeDogMTE0OCwgeTogNTI2IH0sXG4gICAgICB7IHg6IDExNDgsIHk6IDU4NiB9LFxuICAgICAgeyB4OiAxMTIsIHk6IDU4NiB9LFxuICAgICAgeyB4OiAxMTIsIHk6IDM4MiB9LFxuICAgIF0sXG4gICAgJ2ludGFrZSdcbiAgKSxcbn07XG5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVJbml0aWFsR2F0ZXMoYWN0aXZlQ291bnQ6IG51bWJlcik6IERpdmVydGVyR2F0ZVN0YXRlW10ge1xuICByZXR1cm4gW1xuICAgIHtcbiAgICAgIGlkOiAnZ2F0ZTEnLFxuICAgICAgbGFiZWw6ICdHMScsXG4gICAgICB4OiAzMzIsXG4gICAgICB5OiAzODIsXG4gICAgICBlbmFibGVkOiBhY3RpdmVDb3VudCA+PSAxLFxuICAgICAgZmxpcHBlZDogZmFsc2UsXG4gICAgICBkZWZhdWx0VGFyZ2V0OiAndXBwZXInLFxuICAgICAgYWx0VGFyZ2V0OiAnbG93ZXInLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdnYXRlMicsXG4gICAgICBsYWJlbDogJ0cyJyxcbiAgICAgIHg6IDU2NCxcbiAgICAgIHk6IDIzOCxcbiAgICAgIGVuYWJsZWQ6IGFjdGl2ZUNvdW50ID49IDIsXG4gICAgICBmbGlwcGVkOiBmYWxzZSxcbiAgICAgIGRlZmF1bHRUYXJnZXQ6ICdyZXR1cm5VcHBlcicsXG4gICAgICBhbHRUYXJnZXQ6ICdjZW50ZXJGcm9tVXBwZXInLFxuICAgIH0sXG4gICAge1xuICAgICAgaWQ6ICdnYXRlMycsXG4gICAgICBsYWJlbDogJ0czJyxcbiAgICAgIHg6IDU2NCxcbiAgICAgIHk6IDUyNixcbiAgICAgIGVuYWJsZWQ6IGFjdGl2ZUNvdW50ID49IDMsXG4gICAgICBmbGlwcGVkOiBmYWxzZSxcbiAgICAgIGRlZmF1bHRUYXJnZXQ6ICdyZXR1cm5Mb3dlcicsXG4gICAgICBhbHRUYXJnZXQ6ICdjZW50ZXJGcm9tTG93ZXInLFxuICAgIH0sXG4gIF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBzYW1wbGVUcmFjayh0cmFja0lkOiBUcmFja0lkLCBkaXN0OiBudW1iZXIpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBhbmdsZTogbnVtYmVyIH0ge1xuICBjb25zdCBzZWcgPSBUUkFDS1NbdHJhY2tJZF07XG4gIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbihkaXN0LCBzZWcudG90YWxMZW5ndGgpKTtcbiAgZm9yIChsZXQgaSA9IDE7IGkgPCBzZWcucG9pbnRzLmxlbmd0aDsgaSsrKSB7XG4gICAgaWYgKGNsYW1wZWQgPD0gc2VnLmxlbmd0aHNbaV0gfHwgaSA9PT0gc2VnLnBvaW50cy5sZW5ndGggLSAxKSB7XG4gICAgICBjb25zdCBwcmV2TGVuID0gc2VnLmxlbmd0aHNbaSAtIDFdO1xuICAgICAgY29uc3Qgc2VnTGVuID0gTWF0aC5tYXgoMC4wMDEsIHNlZy5sZW5ndGhzW2ldIC0gcHJldkxlbik7XG4gICAgICBjb25zdCB0ID0gKGNsYW1wZWQgLSBwcmV2TGVuKSAvIHNlZ0xlbjtcbiAgICAgIGNvbnN0IHAwID0gc2VnLnBvaW50c1tpIC0gMV07XG4gICAgICBjb25zdCBwMSA9IHNlZy5wb2ludHNbaV07XG4gICAgICByZXR1cm4ge1xuICAgICAgICB4OiBwMC54ICsgKHAxLnggLSBwMC54KSAqIHQsXG4gICAgICAgIHk6IHAwLnkgKyAocDEueSAtIHAwLnkpICogdCxcbiAgICAgICAgYW5nbGU6IE1hdGguYXRhbjIocDEueSAtIHAwLnksIHAxLnggLSBwMC54KSxcbiAgICAgIH07XG4gICAgfVxuICB9XG4gIGNvbnN0IGxhc3QgPSBzZWcucG9pbnRzW3NlZy5wb2ludHMubGVuZ3RoIC0gMV07XG4gIHJldHVybiB7IHg6IGxhc3QueCwgeTogbGFzdC55LCBhbmdsZTogMCB9O1xufVxuXG4vKiogRmluZCB0aGUgY2xvc2VzdCBwb2ludCBvbiBhbnkgY29udmV5b3IgdHJhY2sgc28gZHJvcHBlZCB0aWxlcyBzbmFwIHNtb290aGx5IGJhY2sgb250byBhIGJlbHQgKi9cbmV4cG9ydCBmdW5jdGlvbiBmaW5kTmVhcmVzdFRyYWNrUG9pbnQoeDogbnVtYmVyLCB5OiBudW1iZXIpOiB7IHRyYWNrOiBUcmFja0lkOyBkaXN0OiBudW1iZXI7IGRpc3RhbmNlU3E6IG51bWJlciB9IHtcbiAgbGV0IGJlc3RUcmFjazogVHJhY2tJZCA9ICdjZW50ZXInO1xuICBsZXQgYmVzdERpc3QgPSAwO1xuICBsZXQgYmVzdERpc3RTcSA9IE51bWJlci5QT1NJVElWRV9JTkZJTklUWTtcblxuICBjb25zdCB0cmFja0lkczogVHJhY2tJZFtdID0gWydpbnRha2UnLCAndXBwZXInLCAnbG93ZXInLCAnY2VudGVyJywgJ3JldHVyblVwcGVyJywgJ3JldHVybkxvd2VyJ107XG4gIGZvciAoY29uc3QgdGlkIG9mIHRyYWNrSWRzKSB7XG4gICAgY29uc3Qgc2VnID0gVFJBQ0tTW3RpZF07XG4gICAgLy8gT25seSBzbmFwIHRvIHRoZSBtYWluIGZvcndhcmQgcGFydHMgb2YgcmV0dXJuIHRyYWNrcyBvciBhY3RpdmUgbGFuZXNcbiAgICBjb25zdCBtYXhTZWdJZHggPSB0aWQgPT09ICdyZXR1cm5VcHBlcicgfHwgdGlkID09PSAncmV0dXJuTG93ZXInID8gMiA6IHRpZCA9PT0gJ2NlbnRlcicgPyAzIDogc2VnLnBvaW50cy5sZW5ndGg7XG4gICAgZm9yIChsZXQgaSA9IDE7IGkgPCBtYXhTZWdJZHg7IGkrKykge1xuICAgICAgY29uc3QgYSA9IHNlZy5wb2ludHNbaSAtIDFdO1xuICAgICAgY29uc3QgYiA9IHNlZy5wb2ludHNbaV07XG4gICAgICBjb25zdCBhYnggPSBiLnggLSBhLng7XG4gICAgICBjb25zdCBhYnkgPSBiLnkgLSBhLnk7XG4gICAgICBjb25zdCBhYkxlblNxID0gYWJ4ICogYWJ4ICsgYWJ5ICogYWJ5O1xuICAgICAgaWYgKGFiTGVuU3EgPCAxKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCAoKHggLSBhLngpICogYWJ4ICsgKHkgLSBhLnkpICogYWJ5KSAvIGFiTGVuU3EpKTtcbiAgICAgIGNvbnN0IHB4ID0gYS54ICsgYWJ4ICogdDtcbiAgICAgIGNvbnN0IHB5ID0gYS55ICsgYWJ5ICogdDtcbiAgICAgIGNvbnN0IGRTcSA9ICh4IC0gcHgpICogKHggLSBweCkgKyAoeSAtIHB5KSAqICh5IC0gcHkpO1xuICAgICAgaWYgKGRTcSA8IGJlc3REaXN0U3EpIHtcbiAgICAgICAgYmVzdERpc3RTcSA9IGRTcTtcbiAgICAgICAgYmVzdFRyYWNrID0gdGlkO1xuICAgICAgICBiZXN0RGlzdCA9IHNlZy5sZW5ndGhzW2kgLSAxXSArIE1hdGguc3FydChhYkxlblNxKSAqIHQ7XG4gICAgICB9XG4gICAgfVxuICB9XG4gIHJldHVybiB7IHRyYWNrOiBiZXN0VHJhY2ssIGRpc3Q6IGJlc3REaXN0LCBkaXN0YW5jZVNxOiBiZXN0RGlzdFNxIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpc0luQ29tcGFjdG9yWm9uZSh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICByZXR1cm4gKFxuICAgIHggPj0gQ09NUEFDVE9SX1pPTkUueCAtIENPTVBBQ1RPUl9aT05FLncgKiAwLjUgJiZcbiAgICB4IDw9IENPTVBBQ1RPUl9aT05FLnggKyBDT01QQUNUT1JfWk9ORS53ICogMC41ICYmXG4gICAgeSA+PSBDT01QQUNUT1JfWk9ORS55IC0gQ09NUEFDVE9SX1pPTkUuaCAqIDAuNSAmJlxuICAgIHkgPD0gQ09NUEFDVE9SX1pPTkUueSArIENPTVBBQ1RPUl9aT05FLmggKiAwLjVcbiAgKTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IFNoaWZ0Q29uZmlnLCBUZXJtU3BlYywgVGVybVR5cGUgfSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNISUZUUzogU2hpZnRDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIHRpdGxlOiAnU2hpZnQgMTogQmFzaWMgU29ydGluZycsXG4gICAgc3VidGl0bGU6ICdDb21iaW5lIHggcm9kcyB0b2dldGhlciBhbmQgdW5pdCBjdWJlcyB0b2dldGhlcicsXG4gICAgdGVybXM6IFtcbiAgICAgIHsgdHlwZTogJ3gnLCBjb2VmZjogMiB9LFxuICAgICAgeyB0eXBlOiAnY29uc3QnLCBjb2VmZjogMyB9LFxuICAgICAgeyB0eXBlOiAneCcsIGNvZWZmOiA0IH0sXG4gICAgICB7IHR5cGU6ICdjb25zdCcsIGNvZWZmOiAxIH0sXG4gICAgXSxcbiAgICBzcGVlZDogNDQsXG4gICAgYWN0aXZlR2F0ZXM6IDEsXG4gICAgaGludDogJ0RyYWcgbWF0Y2hpbmcgc2hhcGVzIHRvZ2V0aGVyISBLZWVwIHggcm9kcyBhbmQgdW5pdCBjdWJlcyBzZXBhcmF0ZS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgdGl0bGU6ICdTaGlmdCAyOiBEdWFsIFZhcmlhYmxlcycsXG4gICAgc3VidGl0bGU6ICdTZXBhcmF0ZSBhbWJlciB4IHJvZHMgZnJvbSB2aW9sZXQgeSBoZXhlcycsXG4gICAgdGVybXM6IFtcbiAgICAgIHsgdHlwZTogJ3gnLCBjb2VmZjogMyB9LFxuICAgICAgeyB0eXBlOiAneScsIGNvZWZmOiAyIH0sXG4gICAgICB7IHR5cGU6ICd4JywgY29lZmY6IDEgfSxcbiAgICAgIHsgdHlwZTogJ3knLCBjb2VmZjogNCB9LFxuICAgICAgeyB0eXBlOiAneCcsIGNvZWZmOiAyIH0sXG4gICAgXSxcbiAgICBzcGVlZDogNTAsXG4gICAgYWN0aXZlR2F0ZXM6IDIsXG4gICAgaGludDogJ0NsaWNrIGRpdmVydGVyIGdhdGVzIHRvIHNwbGl0IHRyYWNrcywgdGhlbiBmdXNlIHggd2l0aCB4IGFuZCB5IHdpdGggeS4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgdGl0bGU6ICdTaGlmdCAzOiBQb3dlciBQbGF0ZXMnLFxuICAgIHN1YnRpdGxlOiAneFx1MDBCMiBwbGF0ZXMgY2Fubm90IGZ1c2Ugd2l0aCB4IHJvZHMhJyxcbiAgICB0ZXJtczogW1xuICAgICAgeyB0eXBlOiAneDInLCBjb2VmZjogMSB9LFxuICAgICAgeyB0eXBlOiAneCcsIGNvZWZmOiAzIH0sXG4gICAgICB7IHR5cGU6ICd4MicsIGNvZWZmOiAyIH0sXG4gICAgICB7IHR5cGU6ICdjb25zdCcsIGNvZWZmOiA1IH0sXG4gICAgICB7IHR5cGU6ICd4JywgY29lZmY6IDEgfSxcbiAgICAgIHsgdHlwZTogJ2NvbnN0JywgY29lZmY6IDIgfSxcbiAgICBdLFxuICAgIHNwZWVkOiA1NCxcbiAgICBhY3RpdmVHYXRlczogMixcbiAgICBoaW50OiAnVGVhbCB4XHUwMEIyIHBsYXRlcyBvbmx5IGZ1c2Ugd2l0aCBvdGhlciB4XHUwMEIyIHBsYXRlcyBcdTIwMTQgbmV2ZXIgd2l0aCB4IHJvZHMuJyxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIHRpdGxlOiAnU2hpZnQgNDogTmVnYXRpdmUgRmxvdycsXG4gICAgc3VidGl0bGU6ICdBZGQgcG9zaXRpdmUgYW5kIG5lZ2F0aXZlIGNvZWZmaWNpZW50cyBjYXJlZnVsbHknLFxuICAgIHRlcm1zOiBbXG4gICAgICB7IHR5cGU6ICd4JywgY29lZmY6IDUgfSxcbiAgICAgIHsgdHlwZTogJ3gnLCBjb2VmZjogLTIgfSxcbiAgICAgIHsgdHlwZTogJ2NvbnN0JywgY29lZmY6IDYgfSxcbiAgICAgIHsgdHlwZTogJ2NvbnN0JywgY29lZmY6IC00IH0sXG4gICAgICB7IHR5cGU6ICd5JywgY29lZmY6IDMgfSxcbiAgICAgIHsgdHlwZTogJ3knLCBjb2VmZjogLTEgfSxcbiAgICBdLFxuICAgIHNwZWVkOiA1OCxcbiAgICBhY3RpdmVHYXRlczogMixcbiAgICBoaW50OiAnQ29tYmluaW5nIGEgcG9zaXRpdmUgYW5kIG5lZ2F0aXZlIGxpa2UgdGVybSBzdWJ0cmFjdHMhIChlLmcuIDV4ICsgLTJ4ID0gM3gpJyxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIHRpdGxlOiAnU2hpZnQgNTogWmVybyBDYW5jZWxsYXRpb24nLFxuICAgIHN1YnRpdGxlOiAnT3Bwb3NpdGVzIGNhbmNlbCBvdXQgY29tcGxldGVseSB0byAwIScsXG4gICAgdGVybXM6IFtcbiAgICAgIHsgdHlwZTogJ3gyJywgY29lZmY6IDQgfSxcbiAgICAgIHsgdHlwZTogJ3gyJywgY29lZmY6IC00IH0sXG4gICAgICB7IHR5cGU6ICd4JywgY29lZmY6IDMgfSxcbiAgICAgIHsgdHlwZTogJ3knLCBjb2VmZjogNSB9LFxuICAgICAgeyB0eXBlOiAneCcsIGNvZWZmOiAtMiB9LFxuICAgICAgeyB0eXBlOiAneScsIGNvZWZmOiAtNSB9LFxuICAgICAgeyB0eXBlOiAnY29uc3QnLCBjb2VmZjogNyB9LFxuICAgIF0sXG4gICAgc3BlZWQ6IDYyLFxuICAgIGFjdGl2ZUdhdGVzOiAzLFxuICAgIGhpbnQ6ICdPcHBvc2l0ZSBsaWtlIHRlcm1zIChsaWtlIDR4XHUwMEIyIGFuZCAtNHhcdTAwQjIpIGNhbmNlbCBvdXQgdG8gMCBhbmQgdmFuaXNoIScsXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICB0aXRsZTogJ1NoaWZ0IDY6IE1hc3RlciBDb21wYWN0b3InLFxuICAgIHN1YnRpdGxlOiAnRnVsbCBmYWN0b3J5IG1peCBcdTIwMTQgc2ltcGxpZnkgYWxsIGZvdXIgdGVybSB0eXBlcycsXG4gICAgdGVybXM6IFtcbiAgICAgIHsgdHlwZTogJ3gyJywgY29lZmY6IDIgfSxcbiAgICAgIHsgdHlwZTogJ3gnLCBjb2VmZjogNCB9LFxuICAgICAgeyB0eXBlOiAneScsIGNvZWZmOiAtMyB9LFxuICAgICAgeyB0eXBlOiAneDInLCBjb2VmZjogMSB9LFxuICAgICAgeyB0eXBlOiAneCcsIGNvZWZmOiAtMSB9LFxuICAgICAgeyB0eXBlOiAneScsIGNvZWZmOiA1IH0sXG4gICAgICB7IHR5cGU6ICdjb25zdCcsIGNvZWZmOiAtNiB9LFxuICAgICAgeyB0eXBlOiAnY29uc3QnLCBjb2VmZjogMiB9LFxuICAgICAgeyB0eXBlOiAneDInLCBjb2VmZjogLTEgfSxcbiAgICBdLFxuICAgIHNwZWVkOiA2OCxcbiAgICBhY3RpdmVHYXRlczogMyxcbiAgICBoaW50OiAnUm91dGUgbWF0Y2hpbmcgc2hhcGVzIGludG8gdGhlIGNlbnRlciBDb21wYWN0b3IgWm9uZSBmb3IgKzUwIGJvbnVzIScsXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gZ2VuZXJhdGVFbmRsZXNzU2hpZnQoc2hpZnROdW1iZXI6IG51bWJlcik6IFNoaWZ0Q29uZmlnIHtcbiAgY29uc3QgdHlwZXM6IFRlcm1UeXBlW10gPSBbJ3gyJywgJ3gnLCAneScsICdjb25zdCddO1xuICBjb25zdCB0ZXJtczogVGVybVNwZWNbXSA9IFtdO1xuICAvLyBTZWVkZWQgcHNldWRvLXJhbmRvbSBiYXNlZCBvbiBzaGlmdE51bWJlciBmb3IgcmVwcm9kdWNpYmlsaXR5XG4gIGxldCBzZWVkID0gc2hpZnROdW1iZXIgKiAyNjU0NDM1NzYxO1xuICBjb25zdCByYW5kID0gKCk6IG51bWJlciA9PiB7XG4gICAgc2VlZCA9IChzZWVkIF4gKHNlZWQgPDwgMTMpKSA+Pj4gMDtcbiAgICBzZWVkID0gKHNlZWQgXiAoc2VlZCA+Pj4gMTcpKSA+Pj4gMDtcbiAgICBzZWVkID0gKHNlZWQgXiAoc2VlZCA8PCA1KSkgPj4+IDA7XG4gICAgcmV0dXJuIChzZWVkICUgMTAwMDApIC8gMTAwMDA7XG4gIH07XG5cbiAgZm9yIChjb25zdCB0eXBlIG9mIHR5cGVzKSB7XG4gICAgY29uc3QgY291bnQgPSAyICsgKHJhbmQoKSA+IDAuNTUgPyAxIDogMCk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBsZXQgY29lZmYgPSBNYXRoLmZsb29yKHJhbmQoKSAqIDYpICsgMTtcbiAgICAgIGlmIChyYW5kKCkgPCAwLjM1KSBjb2VmZiA9IC1jb2VmZjtcbiAgICAgIHRlcm1zLnB1c2goeyB0eXBlLCBjb2VmZiB9KTtcbiAgICB9XG4gIH1cblxuICAvLyBEZXRlcm1pbmlzdGljIHNodWZmbGVcbiAgZm9yIChsZXQgaSA9IHRlcm1zLmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICBjb25zdCBqID0gTWF0aC5mbG9vcihyYW5kKCkgKiAoaSArIDEpKTtcbiAgICBbdGVybXNbaV0sIHRlcm1zW2pdXSA9IFt0ZXJtc1tqXSwgdGVybXNbaV1dO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogc2hpZnROdW1iZXIsXG4gICAgdGl0bGU6IGBPdmVydGltZSBTaGlmdCAke3NoaWZ0TnVtYmVyfWAsXG4gICAgc3VidGl0bGU6ICdFbmRsZXNzIHJlY3ljbGluZyBsaW5lIFx1MjAxNCBzaW1wbGlmeSBhbGwgbGlrZSB0ZXJtcycsXG4gICAgdGVybXMsXG4gICAgc3BlZWQ6IE1hdGgubWluKDg0LCA2NiArIChzaGlmdE51bWJlciAtIDYpICogMyksXG4gICAgYWN0aXZlR2F0ZXM6IDMsXG4gICAgaGludDogJ0Z1c2UgbWF0Y2hpbmcgdGVybXMgaW4gdGhlIENvbXBhY3RvciBab25lIGZvciBib251cyBwb2ludHMhJyxcbiAgfTtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMsR0FBRyx1QkFBdUI7QUFFMUIsY0FBUSxRQUFRLEVBQ2IsS0FBSyxFQUFFLEVBQ1A7QUFBQSxRQUNDLENBQUMsVUFBVTtBQUNULHVCQUFhLEtBQUs7QUFDbEIsY0FBSSxDQUFDLFNBQVM7QUFDWixzQkFBVTtBQUNWLG9CQUFRLEtBQUs7QUFBQSxVQUNmO0FBQUEsUUFDRjtBQUFBLFFBQ0EsQ0FBQyxRQUFRO0FBQ1AsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1YsbUJBQU8sR0FBRztBQUFBLFVBQ1o7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLElBQ0osQ0FBQztBQUFBLEVBQ0g7QUFFQSxXQUFTLGlCQUFvQixLQUFhLGNBQW9CO0FBQzVELFFBQUk7QUFDRixZQUFNLE1BQU0sV0FBVyxjQUFjLFFBQVEsR0FBRztBQUNoRCxVQUFJLFFBQVEsUUFBUSxRQUFRLE9BQVcsUUFBTztBQUM5QyxhQUFPLEtBQUssTUFBTSxHQUFHO0FBQUEsSUFDdkIsUUFBUTtBQUNOLGFBQU87QUFBQSxJQUNUO0FBQUEsRUFDRjtBQUVBLFdBQVMsa0JBQWtCLEtBQWEsT0FBc0I7QUFDNUQsUUFBSTtBQUNGLFVBQUksVUFBVSxRQUFXO0FBQ3ZCLG1CQUFXLGNBQWMsV0FBVyxHQUFHO0FBQ3ZDO0FBQUEsTUFDRjtBQUNBLFlBQU0sYUFBYSxLQUFLLFVBQVUsS0FBSztBQUN2QyxVQUFJLGVBQWUsUUFBVztBQUM1QixtQkFBVyxjQUFjLFFBQVEsS0FBSyxVQUFVO0FBQUEsTUFDbEQ7QUFBQSxJQUNGLFFBQVE7QUFBQSxJQUVSO0FBQUEsRUFDRjtBQU1BLGlCQUFzQixVQUFhLEtBQWEsY0FBNkI7QUFDM0UsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsY0FBTSxRQUFRLE1BQU07QUFBQSxVQUFnQjtBQUFBLFVBQVMsTUFDM0MsUUFBUSxJQUFPLEtBQUssWUFBWTtBQUFBLFFBQ2xDO0FBQ0EsZUFBTyxVQUFVLFFBQVEsVUFBVSxTQUFZLGVBQWU7QUFBQSxNQUNoRSxRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFDQSxXQUFPLGlCQUFpQixLQUFLLFlBQVk7QUFBQSxFQUMzQztBQU1BLGlCQUFzQixVQUFhLEtBQWEsT0FBc0I7QUFDcEUsVUFBTSxVQUFVLGNBQWMsR0FBRztBQUNqQyxRQUFJLFNBQVMsS0FBSztBQUNoQixVQUFJO0FBQ0YsZUFBTyxNQUFNLGdCQUFnQixTQUFTLE1BQU0sUUFBUSxJQUFJLEtBQUssS0FBSyxDQUFDO0FBQUEsTUFDckUsUUFBUTtBQUFBLE1BRVI7QUFBQSxJQUNGO0FBQ0Esc0JBQWtCLEtBQUssS0FBSztBQUM1QixXQUFPO0FBQUEsRUFDVDtBQW9CQSxXQUFTLDZCQUNQLE1BQ0EsU0FDTTtBQUNOLFFBQUksU0FBUyxVQUFhLFNBQVMsS0FBTTtBQUN6QyxRQUFJLFFBQVEsS0FBSztBQUNmLHdCQUFrQixRQUFRLEtBQUssSUFBSTtBQUFBLElBQ3JDLFdBQVcsT0FBTyxTQUFTLFlBQVksQ0FBQyxNQUFNLFFBQVEsSUFBSSxHQUFHO0FBQzNELGlCQUFXLENBQUMsR0FBRyxDQUFDLEtBQUssT0FBTyxRQUFRLElBQStCLEdBQUc7QUFDcEUsWUFBSSxNQUFNLE9BQVcsbUJBQWtCLEdBQUcsQ0FBQztBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxpQkFBZSxzQkFDYixNQUNBLFNBQ2U7QUFDZixRQUFJLFNBQVMsVUFBYSxTQUFTLEtBQU07QUFDekMsUUFBSSxRQUFRLEtBQUs7QUFDZixZQUFNLFVBQVUsUUFBUSxLQUFLLElBQUk7QUFBQSxJQUNuQyxXQUFXLE9BQU8sU0FBUyxZQUFZLENBQUMsTUFBTSxRQUFRLElBQUksR0FBRztBQUMzRCxZQUFNLFFBQVE7QUFBQSxRQUNaLE9BQU8sUUFBUSxJQUErQixFQUMzQyxPQUFPLENBQUMsQ0FBQyxFQUFFLENBQUMsTUFBTSxNQUFNLE1BQVMsRUFDakMsSUFBSSxDQUFDLENBQUMsR0FBRyxDQUFDLE1BQU0sVUFBVSxHQUFHLENBQUMsQ0FBQztBQUFBLE1BQ3BDO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFPTyxXQUFTLGlCQUNkLFVBQ0EsVUFBMkIsQ0FBQyxHQUNoQjtBQUNaLFVBQU0sVUFBVSxjQUFjLEdBQUc7QUFDakMsUUFBSSxTQUFTLGNBQWMsQ0FBQyxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDekQsYUFBTyxRQUFRLFdBQVcsT0FBTyxXQUFXO0FBQzFDLGNBQU0sT0FBTyxNQUFNLFNBQVMsTUFBTTtBQUNsQyxZQUFJLGlCQUFpQixJQUFJLE9BQU8sR0FBRztBQUNqQyxnQkFBTSxzQkFBc0IsTUFBTSxPQUFPO0FBQ3pDLGlCQUFPO0FBQUEsUUFDVDtBQUlBLHFDQUE2QixNQUFNLE9BQU87QUFDMUMsZUFBTztBQUFBLE1BQ1QsR0FBRyxPQUFPO0FBQUEsSUFDWjtBQUVBLFFBQUksV0FBVztBQUNmLFVBQU0sTUFBTSxPQUFPLFdBQW1CO0FBQ3BDLFVBQUksU0FBVTtBQUNkLFVBQUk7QUFDRixjQUFNLE9BQU8sTUFBTSxTQUFTLE1BQU07QUFDbEMsY0FBTSxzQkFBc0IsTUFBTSxPQUFPO0FBQUEsTUFDM0MsU0FBUyxPQUFPO0FBQ2QsZ0JBQVEsTUFBTSx3QkFBd0IsS0FBSztBQUFBLE1BQzdDO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLGVBQWUsRUFBQyxRQUFRLE1BQU0sT0FBTTtBQUMxQyxVQUFNLE1BQU8sV0FBcUM7QUFDbEQsVUFBTSxNQUFPLFdBQWlDO0FBQzlDLFNBQUs7QUFBQSxNQUNIO0FBQUEsTUFDQSxNQUFNO0FBQ0osWUFBSSxLQUFLLG9CQUFvQixTQUFVLE1BQUssSUFBSSxrQkFBa0I7QUFBQSxNQUNwRTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQ0EsU0FBSyxpQkFBaUIsWUFBWSxNQUFNLEtBQUssSUFBSSxVQUFVLEdBQUcsWUFBWTtBQUUxRSxVQUFNLGNBQWMsUUFBUSxjQUFjO0FBQzFDLFFBQUksUUFBK0M7QUFDbkQsUUFBSSxPQUFPLFNBQVMsV0FBVyxLQUFLLGNBQWMsR0FBRztBQUNuRCxZQUFNLFlBQVksS0FBSyxJQUFJLEtBQU0sV0FBVztBQUM1QyxjQUFRLFlBQVksTUFBTSxLQUFLLElBQUksVUFBVSxHQUFHLFNBQVM7QUFBQSxJQUMzRDtBQUVBLFdBQU8sTUFBTTtBQUNYLGlCQUFXO0FBQ1gsWUFBTSxNQUFNO0FBQ1osVUFBSSxVQUFVLEtBQU0sZUFBYyxLQUFLO0FBQUEsSUFDekM7QUFBQSxFQUNGOzs7QUNyUk8sTUFBTSxhQUF5QixDQUFDLE1BQU0sS0FBSyxLQUFLLE9BQU87QUFnQnZELE1BQU0sWUFBOEM7QUFBQSxJQUN6RCxJQUFJO0FBQUEsTUFDRixNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsSUFDVjtBQUFBLElBQ0EsR0FBRztBQUFBLE1BQ0QsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsWUFBWTtBQUFBLE1BQ1osV0FBVztBQUFBLE1BQ1gsV0FBVztBQUFBLE1BQ1gsVUFBVTtBQUFBLE1BQ1YsVUFBVTtBQUFBLE1BQ1YsUUFBUTtBQUFBLElBQ1Y7QUFBQSxJQUNBLEdBQUc7QUFBQSxNQUNELE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFdBQVc7QUFBQSxNQUNYLFlBQVk7QUFBQSxNQUNaLFdBQVc7QUFBQSxNQUNYLFdBQVc7QUFBQSxNQUNYLFVBQVU7QUFBQSxNQUNWLFVBQVU7QUFBQSxNQUNWLFFBQVE7QUFBQSxJQUNWO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTCxNQUFNO0FBQUEsTUFDTixNQUFNO0FBQUEsTUFDTixXQUFXO0FBQUEsTUFDWCxZQUFZO0FBQUEsTUFDWixXQUFXO0FBQUEsTUFDWCxXQUFXO0FBQUEsTUFDWCxVQUFVO0FBQUEsTUFDVixVQUFVO0FBQUEsTUFDVixRQUFRO0FBQUEsSUFDVjtBQUFBLEVBQ0Y7QUFFTyxXQUFTLFdBQVcsTUFBZ0IsT0FBdUI7QUFDaEUsUUFBSSxVQUFVLEVBQUcsUUFBTztBQUN4QixRQUFJLFNBQVMsUUFBUyxRQUFPLEdBQUcsS0FBSztBQUNyQyxVQUFNLFNBQVMsU0FBUyxPQUFPLFVBQU87QUFDdEMsUUFBSSxVQUFVLEVBQUcsUUFBTztBQUN4QixRQUFJLFVBQVUsR0FBSSxRQUFPLElBQUksTUFBTTtBQUNuQyxXQUFPLEdBQUcsS0FBSyxHQUFHLE1BQU07QUFBQSxFQUMxQjtBQUVPLFdBQVMsaUJBQWlCLE9BQW1CLGdCQUFnQixPQUFlO0FBQ2pGLFVBQU0sV0FBVyxNQUFNLE9BQU8sQ0FBQyxNQUFNLEVBQUUsVUFBVSxDQUFDO0FBQ2xELFFBQUksU0FBUyxXQUFXLEVBQUcsUUFBTztBQUVsQyxVQUFNLFVBQVUsZ0JBQ1osV0FDQSxDQUFDLEdBQUcsUUFBUSxFQUFFLEtBQUssQ0FBQyxHQUFHLE1BQU0sV0FBVyxRQUFRLEVBQUUsSUFBSSxJQUFJLFdBQVcsUUFBUSxFQUFFLElBQUksQ0FBQztBQUV4RixXQUFPLFFBQ0osSUFBSSxDQUFDLE1BQU0sUUFBUTtBQUNsQixZQUFNLFdBQVcsS0FBSyxJQUFJLEtBQUssS0FBSztBQUNwQyxZQUFNLGVBQWUsV0FBVyxLQUFLLE1BQU0sUUFBUTtBQUNuRCxVQUFJLFFBQVEsR0FBRztBQUNiLGVBQU8sS0FBSyxRQUFRLElBQUksSUFBSSxZQUFZLEtBQUs7QUFBQSxNQUMvQztBQUNBLGFBQU8sS0FBSyxRQUFRLElBQUksTUFBTSxZQUFZLEtBQUssTUFBTSxZQUFZO0FBQUEsSUFDbkUsQ0FBQyxFQUNBLEtBQUssRUFBRTtBQUFBLEVBQ1o7QUFFTyxXQUFTLG1CQUFtQixPQUErQjtBQUNoRSxVQUFNLFNBQW1DLEVBQUUsSUFBSSxHQUFHLEdBQUcsR0FBRyxHQUFHLEdBQUcsT0FBTyxFQUFFO0FBQ3ZFLGVBQVcsS0FBSyxPQUFPO0FBQ3JCLGFBQU8sRUFBRSxJQUFJLEtBQUssRUFBRTtBQUFBLElBQ3RCO0FBQ0EsVUFBTSxTQUFxQixDQUFDO0FBQzVCLGVBQVcsUUFBUSxZQUFZO0FBQzdCLFVBQUksT0FBTyxJQUFJLE1BQU0sR0FBRztBQUN0QixlQUFPLEtBQUssRUFBRSxNQUFNLE9BQU8sT0FBTyxJQUFJLEVBQUUsQ0FBQztBQUFBLE1BQzNDO0FBQUEsSUFDRjtBQUNBLFdBQU87QUFBQSxFQUNUO0FBRU8sV0FBUyxxQkFBcUIsT0FBMkI7QUFDOUQsVUFBTSxTQUFtQyxFQUFFLElBQUksR0FBRyxHQUFHLEdBQUcsR0FBRyxHQUFHLE9BQU8sRUFBRTtBQUN2RSxlQUFXLEtBQUssT0FBTztBQUNyQixhQUFPLEVBQUUsSUFBSSxLQUFLO0FBQUEsSUFDcEI7QUFDQSxRQUFJLFNBQVM7QUFDYixlQUFXLFFBQVEsWUFBWTtBQUM3QixVQUFJLE9BQU8sSUFBSSxJQUFJLEdBQUc7QUFDcEIsa0JBQVUsT0FBTyxJQUFJLElBQUk7QUFBQSxNQUMzQjtBQUFBLElBQ0Y7QUFDQSxXQUFPO0FBQUEsRUFDVDtBQUVPLFdBQVMsa0JBQWtCLE9BQTRCO0FBQzVELFdBQU8scUJBQXFCLEtBQUssTUFBTTtBQUFBLEVBQ3pDO0FBRU8sV0FBUyxnQkFBZ0IsR0FBYSxHQUFxQjtBQUNoRSxVQUFNLE9BQU8sb0JBQUksSUFBYyxDQUFDLEdBQUcsQ0FBQyxDQUFDO0FBQ3JDLFFBQUksS0FBSyxJQUFJLElBQUksS0FBSyxLQUFLLElBQUksR0FBRyxHQUFHO0FBQ25DLGFBQU87QUFBQSxJQUNUO0FBQ0EsUUFBSSxLQUFLLElBQUksR0FBRyxLQUFLLEtBQUssSUFBSSxHQUFHLEdBQUc7QUFDbEMsYUFBTztBQUFBLElBQ1Q7QUFDQSxRQUFJLEtBQUssSUFBSSxJQUFJLEtBQUssS0FBSyxJQUFJLEdBQUcsR0FBRztBQUNuQyxhQUFPO0FBQUEsSUFDVDtBQUNBLFFBQUksS0FBSyxJQUFJLE9BQU8sR0FBRztBQUNyQixZQUFNLFFBQVEsTUFBTSxVQUFVLElBQUk7QUFDbEMsYUFBTywyQ0FBMkMsVUFBVSxLQUFLLEVBQUUsU0FBUztBQUFBLElBQzlFO0FBQ0EsV0FBTztBQUFBLEVBQ1Q7OztBQzlEQSxXQUFTLFFBQVEsR0FBbUI7QUFDbEMsV0FBTyxPQUFPLFNBQVMsQ0FBQyxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxHQUFHLENBQUMsQ0FBQyxJQUFJO0FBQUEsRUFDNUQ7QUFFQSxpQkFBZSxjQUFjLEtBQXNDO0FBQ2pFLFVBQU0sTUFBTSxNQUFNLFVBQTBCLEtBQUssSUFBSTtBQUNyRCxXQUFPLE9BQU8sUUFBUSxZQUFZLE1BQU07QUFBQSxFQUMxQztBQUVBLFdBQVMsZUFBZSxLQUFhLE9BQXNCO0FBQ3pELFNBQUssVUFBVSxLQUFLLEtBQUs7QUFBQSxFQUMzQjtBQUdPLFdBQVMsWUFBWSxVQUF3QixDQUFDLEdBQWlCO0FBQ3BFLFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksWUFBWSxRQUFRLFFBQVEsYUFBYSxHQUFHO0FBQ2hELFFBQUksUUFBUSxRQUFRLFFBQVEsU0FBUyxLQUFLO0FBQzFDLFVBQU0saUJBQWlCLFFBQVE7QUFDL0IsVUFBTSxxQkFBcUIsS0FBSyxJQUFJLEdBQUcsUUFBUSxzQkFBc0IsRUFBRTtBQUN2RSxVQUFNLE1BQU0sUUFBUSxRQUFRLE1BQU0sWUFBWSxJQUFJO0FBRWxELFFBQUksTUFBMkI7QUFDL0IsUUFBSSxhQUE4QjtBQUNsQyxRQUFJLFVBQTJCO0FBQy9CLFFBQUksVUFBMkI7QUFDL0IsUUFBSSxXQUFXO0FBQ2YsUUFBSSxvQkFBb0I7QUFFeEIsVUFBTSxXQUFXLG9CQUFJLElBQXlCO0FBQzlDLFVBQU0sVUFBVSxvQkFBSSxJQUF5QjtBQUM3QyxVQUFNLGVBQWUsb0JBQUksSUFBMkI7QUFDcEQsVUFBTSxpQkFBaUIsb0JBQUksSUFBWTtBQUN2QyxVQUFNLGlCQUFpQixvQkFBSSxJQUF5QztBQUNwRSxVQUFNLFlBQVksb0JBQUksSUFBb0I7QUFFMUMsUUFBSSxhQUlPO0FBQ1gsUUFBSSxhQUF5RDtBQUM3RCxRQUFJLGdCQUErQjtBQUNuQyxRQUFJLGdCQUFnQjtBQUVwQixRQUFJLGdCQUFnQjtBQUNsQixXQUFLLGNBQWMsY0FBYyxFQUFFLEtBQUssQ0FBQyxVQUFVO0FBQ2pELFlBQUksQ0FBQyxZQUFZLENBQUMscUJBQXFCLFVBQVUsTUFBTTtBQUNyRCxrQkFBUTtBQUNSLG9CQUFVO0FBQUEsUUFDWjtBQUFBLE1BQ0YsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFlBQWtCO0FBQ3pCLFVBQUksV0FBWSxZQUFXLEtBQUssUUFBUSxRQUFRLElBQUk7QUFDcEQsVUFBSSxRQUFTLFNBQVEsS0FBSyxRQUFRO0FBQ2xDLFVBQUksUUFBUyxTQUFRLEtBQUssUUFBUTtBQUFBLElBQ3BDO0FBRUEsYUFBUyxnQkFBcUM7QUFDNUMsVUFBSSxTQUFVLFFBQU87QUFDckIsVUFBSSxJQUFLLFFBQU87QUFDaEIsWUFBTSxPQUNKLFFBQVEsa0JBQ1AsTUFBTTtBQUNMLGNBQU0sV0FDSixXQUFXLGdCQUNWLFdBQ0U7QUFDTCxZQUFJLENBQUMsU0FBVSxPQUFNLElBQUksTUFBTSwwQkFBMEI7QUFDekQsZUFBTyxJQUFJLFNBQVM7QUFBQSxNQUN0QjtBQUNGLFVBQUk7QUFDRixjQUFNLEtBQUs7QUFDWCxxQkFBYSxJQUFJLFdBQVc7QUFDNUIsa0JBQVUsSUFBSSxXQUFXO0FBQ3pCLGtCQUFVLElBQUksV0FBVztBQUN6QixnQkFBUSxRQUFRLFVBQVU7QUFDMUIsZ0JBQVEsUUFBUSxVQUFVO0FBQzFCLG1CQUFXLFFBQVEsSUFBSSxXQUFXO0FBQ2xDLGtCQUFVO0FBQ1YsZUFBTztBQUFBLE1BQ1QsUUFBUTtBQUNOLGNBQU07QUFDTixlQUFPO0FBQUEsTUFDVDtBQUFBLElBQ0Y7QUFFQSxtQkFBZSxXQUFXLEtBQWdEO0FBQ3hFLFVBQUk7QUFFRixjQUFNLE1BQU0sTUFBTSxNQUFNLE9BQU8sR0FBRyxDQUFDO0FBQ25DLFlBQUksQ0FBQyxJQUFJLEdBQUksUUFBTztBQUNwQixlQUFPLE1BQU0sSUFBSSxZQUFZO0FBQUEsTUFDL0IsUUFBUTtBQUNOLGVBQU87QUFBQSxNQUNUO0FBQUEsSUFDRjtBQUVBLG1CQUFlLGNBQWMsVUFBK0M7QUFDMUUsVUFBSSxTQUFVLFFBQU87QUFDckIsWUFBTSxTQUFTLFFBQVEsSUFBSSxRQUFRO0FBQ25DLFVBQUksT0FBUSxRQUFPO0FBQ25CLFlBQU0sV0FBVyxlQUFlLElBQUksUUFBUTtBQUM1QyxVQUFJLFNBQVUsUUFBTztBQUVyQixZQUFNLFFBQVEsWUFBWTtBQUN4QixZQUFJO0FBQ0YsZ0JBQU0sY0FBYyxhQUFhLElBQUksUUFBUTtBQUM3QyxjQUFJLGFBQWE7QUFDZixrQkFBTTtBQUNOLGdCQUFJLFNBQVUsUUFBTztBQUNyQixrQkFBTSxZQUFZLFFBQVEsSUFBSSxRQUFRO0FBQ3RDLGdCQUFJLFVBQVcsUUFBTztBQUFBLFVBQ3hCO0FBQ0EsZ0JBQU0sV0FBVyxjQUFjO0FBQy9CLGNBQUksQ0FBQyxTQUFVLFFBQU87QUFDdEIsY0FBSSxRQUFRLFNBQVMsSUFBSSxRQUFRO0FBQ2pDLGNBQUksQ0FBQyxPQUFPO0FBQ1YsZ0JBQUksZUFBZSxJQUFJLFFBQVEsRUFBRyxRQUFPO0FBQ3pDLGtCQUFNLFVBQVUsTUFBTSxXQUFXLFFBQVE7QUFDekMsZ0JBQUksQ0FBQyxXQUFXLFNBQVUsUUFBTztBQUNqQyxvQkFBUTtBQUFBLFVBQ1Y7QUFFQSxnQkFBTSxNQUFNLE1BQU0sU0FBUyxnQkFBZ0IsTUFBTSxNQUFNLENBQUMsQ0FBQztBQUN6RCxjQUFJLFNBQVUsUUFBTztBQUNyQixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsa0JBQVEsSUFBSSxVQUFVLEdBQUc7QUFDekIsaUJBQU87QUFBQSxRQUNULFFBQVE7QUFDTixtQkFBUyxPQUFPLFFBQVE7QUFDeEIsaUJBQU87QUFBQSxRQUNULFVBQUU7QUFDQSx5QkFBZSxPQUFPLFFBQVE7QUFBQSxRQUNoQztBQUFBLE1BQ0YsR0FBRztBQUNILHFCQUFlLElBQUksVUFBVSxJQUFJO0FBQ2pDLGFBQU87QUFBQSxJQUNUO0FBRUEsYUFBUyxRQUFRLFNBQVMsR0FBUztBQUNqQztBQUNBLG1CQUFhO0FBQ2Isc0JBQWdCO0FBQ2hCLFVBQUksQ0FBQyxXQUFZO0FBQ2pCLFlBQU0sU0FBUztBQUNmLG1CQUFhO0FBQ2IsVUFBSTtBQUNGLFlBQUksU0FBUyxLQUFLLE9BQU8sT0FBTyxLQUFLLEtBQUsseUJBQXlCO0FBQ2pFLGdCQUFNLElBQUksSUFBSTtBQUNkLGlCQUFPLEtBQUssS0FBSyx3QkFBd0IsQ0FBQztBQUMxQyxpQkFBTyxLQUFLLEtBQUssaUJBQWlCLE9BQU8sS0FBSyxLQUFLLE9BQU8sQ0FBQztBQUMzRCxpQkFBTyxLQUFLLEtBQUssd0JBQXdCLEdBQUcsSUFBSSxTQUFTLEdBQUk7QUFDN0QsaUJBQU8sT0FBTyxLQUFLLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDdEMsT0FBTztBQUNMLGlCQUFPLE9BQU8sS0FBSztBQUFBLFFBQ3JCO0FBQUEsTUFDRixRQUFRO0FBQUEsTUFFUjtBQUFBLElBQ0Y7QUFFQSxhQUFTLFlBQVksS0FBYSxNQUFzQixLQUFtQjtBQUN6RSxzQkFBZ0I7QUFDaEIsV0FBSyxjQUFjLEdBQUcsRUFBRSxLQUFLLENBQUMsV0FBVztBQUN2QyxZQUFJLFFBQVEsaUJBQWlCLGtCQUFrQixLQUFLO0FBQ2xELDBCQUFnQjtBQUFBLFFBQ2xCO0FBQ0EsWUFBSSxZQUFZLFFBQVEsaUJBQWlCLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxTQUFTO0FBQ3BFO0FBQUEsUUFDRjtBQUNBLFlBQUksSUFBSSxVQUFVLGFBQWE7QUFDN0IsdUJBQWEsRUFBQyxLQUFLLEtBQUk7QUFDdkI7QUFBQSxRQUNGO0FBQ0EsY0FBTSxTQUFTLElBQUksbUJBQW1CO0FBQ3RDLGNBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsY0FBTSxZQUFZLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsZUFBTyxTQUFTO0FBQ2hCLGVBQU8sT0FBTyxLQUFLLFFBQVE7QUFDM0IsZUFBTyxRQUFRLElBQUk7QUFDbkIsYUFBSyxRQUFRLE9BQU87QUFDcEIsY0FBTSxTQUFTLEtBQUssSUFBSSxHQUFHLEtBQUssVUFBVSxDQUFDO0FBQzNDLFlBQUksU0FBUyxLQUFLLEtBQUssS0FBSyx5QkFBeUI7QUFDbkQsZ0JBQU0sSUFBSSxJQUFJO0FBQ2QsZUFBSyxLQUFLLGlCQUFpQixHQUFHLENBQUM7QUFDL0IsZUFBSyxLQUFLLHdCQUF3QixXQUFXLElBQUksU0FBUyxHQUFJO0FBQUEsUUFDaEUsT0FBTztBQUNMLGVBQUssS0FBSyxRQUFRO0FBQUEsUUFDcEI7QUFDQSxlQUFPLFVBQVUsTUFBTTtBQUNyQixjQUFJLFlBQVksV0FBVyxRQUFRO0FBQ2pDLHlCQUFhO0FBQUEsVUFDZjtBQUFBLFFBQ0Y7QUFDQSxlQUFPLE1BQU07QUFDYixxQkFBYSxFQUFDLEtBQUssUUFBUSxLQUFJO0FBQUEsTUFDakMsQ0FBQztBQUFBLElBQ0g7QUFFQSxhQUFTLFFBQVEsVUFBa0IsT0FBdUIsQ0FBQyxHQUFTO0FBQ2xFLFVBQUksU0FBVTtBQUNkLFVBQUksWUFBWSxRQUFRLFlBQVksa0JBQWtCLFNBQVU7QUFDaEUsY0FBUSxLQUFLLFVBQVUsQ0FBQztBQUN4QixZQUFNLE1BQU0sRUFBRTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxhQUFhO0FBQy9DLHFCQUFhLEVBQUMsS0FBSyxVQUFVLEtBQUk7QUFDakM7QUFBQSxNQUNGO0FBQ0Esa0JBQVksVUFBVSxNQUFNLEdBQUc7QUFBQSxJQUNqQztBQUVBLG1CQUFlLFNBQXdCO0FBQ3JDLFVBQUksU0FBVTtBQUNkLFlBQU0sV0FBVyxjQUFjO0FBQy9CLFVBQUksQ0FBQyxTQUFVO0FBQ2YsVUFBSSxTQUFTLFVBQVUsYUFBYTtBQUNsQyxZQUFJO0FBQ0YsZ0JBQU0sU0FBUyxPQUFPO0FBQUEsUUFDeEIsUUFBUTtBQUNOO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFDQSxVQUFJLFNBQVMsVUFBVSxXQUFXO0FBQ2hDLGNBQU0sTUFBTTtBQUNaLFlBQUksY0FBYyxDQUFDLFVBQVU7QUFDM0IsZ0JBQU0sRUFBQyxLQUFLLEtBQUksSUFBSTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZLEtBQUssTUFBTSxhQUFhO0FBQUEsUUFDdEM7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUVBLFVBQU0sUUFBUSxJQUFJLGdCQUFnQjtBQUNsQyxVQUFNLE1BQU8sV0FBaUM7QUFDOUMsUUFBSSxLQUFLLGtCQUFrQjtBQUN6QixZQUFNLFlBQVksTUFBTTtBQUN0QixhQUFLLE9BQU87QUFBQSxNQUNkO0FBQ0EsVUFBSSxpQkFBaUIsZUFBZSxXQUFXLEVBQUMsUUFBUSxNQUFNLE9BQU0sQ0FBQztBQUNyRSxVQUFJLGlCQUFpQixXQUFXLFdBQVcsRUFBQyxRQUFRLE1BQU0sT0FBTSxDQUFDO0FBQUEsSUFDbkU7QUFFQSxXQUFPO0FBQUEsTUFDTCxJQUFJLFVBQVU7QUFDWixlQUFPO0FBQUEsTUFDVDtBQUFBLE1BQ0EsSUFBSSxVQUFVO0FBQ1osZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLElBQUksVUFBVTtBQUNaLGVBQU87QUFBQSxNQUNUO0FBQUEsTUFDQTtBQUFBLE1BQ0EsTUFBTSxLQUFLLFFBQVE7QUFDakIsWUFBSSxTQUFVLFFBQU8sRUFBQyxRQUFRLENBQUMsR0FBRyxRQUFRLE9BQU8sS0FBSyxNQUFNLEVBQUM7QUFDN0QsY0FBTSxTQUFtQixDQUFDO0FBQzFCLGNBQU0sU0FBbUIsQ0FBQztBQUMxQixjQUFNLFFBQVE7QUFBQSxVQUNaLE9BQU8sUUFBUSxNQUFNLEVBQUUsSUFBSSxDQUFDLENBQUMsS0FBSyxHQUFHLE1BQU07QUFDekMsMkJBQWUsSUFBSSxHQUFHO0FBQ3RCLGtCQUFNLFFBQVEsWUFBWTtBQUN4QixvQkFBTSxRQUFRLE1BQU0sV0FBVyxHQUFHO0FBQ2xDLGtCQUFJLENBQUMsU0FBUyxVQUFVO0FBQ3RCLHVCQUFPLEtBQUssR0FBRztBQUNmO0FBQUEsY0FDRjtBQUNBLGtCQUFJLEtBQUs7QUFDUCxvQkFBSTtBQUNGLHdCQUFNLE1BQU0sTUFBTSxJQUFJLGdCQUFnQixNQUFNLE1BQU0sQ0FBQyxDQUFDO0FBQ3BELHNCQUFJLFVBQVU7QUFDWiwyQkFBTyxLQUFLLEdBQUc7QUFDZjtBQUFBLGtCQUNGO0FBQ0EsMEJBQVEsSUFBSSxLQUFLLEdBQUc7QUFDcEIseUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRixRQUFRO0FBQ04seUJBQU8sS0FBSyxHQUFHO0FBQ2Y7QUFBQSxnQkFDRjtBQUFBLGNBQ0Y7QUFDQSx1QkFBUyxJQUFJLEtBQUssS0FBSztBQUN2QixxQkFBTyxLQUFLLEdBQUc7QUFBQSxZQUNqQixHQUFHO0FBQ0gsa0JBQU0sVUFBVSxLQUFLLFFBQVEsTUFBTTtBQUNqQyxrQkFBSSxhQUFhLElBQUksR0FBRyxNQUFNLFNBQVM7QUFDckMsNkJBQWEsT0FBTyxHQUFHO0FBQUEsY0FDekI7QUFBQSxZQUNGLENBQUM7QUFDRCx5QkFBYSxJQUFJLEtBQUssT0FBTztBQUM3QixtQkFBTztBQUFBLFVBQ1QsQ0FBQztBQUFBLFFBQ0g7QUFDQSxlQUFPLEVBQUMsUUFBUSxPQUFNO0FBQUEsTUFDeEI7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0EsUUFBUSxVQUFVLE9BQU8sQ0FBQyxHQUFHO0FBQzNCLFlBQUksWUFBWSxNQUFPO0FBQ3ZCLGNBQU0sV0FBVyxjQUFjO0FBQy9CLFlBQUksQ0FBQyxZQUFZLFNBQVMsVUFBVSxlQUFlLENBQUMsUUFBUztBQUM3RCxjQUFNLFNBQVMsS0FBSyxZQUFZO0FBQ2hDLGNBQU0sSUFBSSxJQUFJO0FBQ2QsY0FBTSxPQUFPLFVBQVUsSUFBSSxRQUFRO0FBQ25DLFlBQUksU0FBUyxLQUFLLFNBQVMsVUFBYSxJQUFJLE9BQU8sT0FBUTtBQUMzRCxrQkFBVSxJQUFJLFVBQVUsQ0FBQztBQUV6QixhQUFLLGNBQWMsUUFBUSxFQUFFLEtBQUssQ0FBQyxXQUFXO0FBQzVDLGNBQUksWUFBWSxTQUFTLENBQUMsVUFBVSxDQUFDLE9BQU8sQ0FBQyxRQUFTO0FBQ3RELGdCQUFNLFNBQVMsSUFBSSxtQkFBbUI7QUFDdEMsZ0JBQU0sT0FBTyxJQUFJLFdBQVc7QUFDNUIsaUJBQU8sU0FBUztBQUNoQixnQkFBTSxXQUFXLEtBQUssUUFBUTtBQUM5QixnQkFBTSxTQUFTLEtBQUssVUFBVTtBQUM5QixjQUFJLE9BQU8sY0FBYztBQUN2QixtQkFBTyxhQUFhLFFBQ2xCLFNBQVMsSUFDTCxLQUFLLElBQUksTUFBTSxZQUFZLEtBQUssT0FBTyxJQUFJLElBQUksS0FBSyxNQUFNLElBQzFEO0FBQUEsVUFDUjtBQUNBLGVBQUssS0FBSyxRQUFRLFFBQVEsS0FBSyxVQUFVLENBQUM7QUFDMUMsaUJBQU8sUUFBUSxJQUFJO0FBQ25CLGVBQUssUUFBUSxPQUFPO0FBQ3BCLGlCQUFPLE1BQU07QUFBQSxRQUNmLENBQUM7QUFBQSxNQUNIO0FBQUEsTUFDQSxTQUFTLE1BQU07QUFDYiw0QkFBb0I7QUFDcEIsZ0JBQVEsUUFBUSxJQUFJO0FBQ3BCLGtCQUFVO0FBQ1YsWUFBSSxlQUFnQixnQkFBZSxnQkFBZ0IsS0FBSztBQUFBLE1BQzFEO0FBQUEsTUFDQSxhQUFhO0FBQ1gsNEJBQW9CO0FBQ3BCLGdCQUFRLENBQUM7QUFDVCxrQkFBVTtBQUNWLFlBQUksZUFBZ0IsZ0JBQWUsZ0JBQWdCLEtBQUs7QUFDeEQsZUFBTztBQUFBLE1BQ1Q7QUFBQSxNQUNBLFNBQVMsTUFBTTtBQUFBLE1BQ2YsYUFBYSxRQUFRO0FBQ25CLG9CQUFZLFFBQVEsTUFBTTtBQUMxQixrQkFBVTtBQUFBLE1BQ1o7QUFBQSxNQUNBLGFBQWEsUUFBUTtBQUNuQixvQkFBWSxRQUFRLE1BQU07QUFDMUIsa0JBQVU7QUFBQSxNQUNaO0FBQUEsTUFDQSxVQUFVO0FBQ1IsbUJBQVc7QUFDWCxnQkFBUTtBQUNSLGNBQU0sTUFBTTtBQUNaLGNBQU0sVUFBVTtBQUNoQixjQUFNO0FBQ04scUJBQWE7QUFDYixrQkFBVTtBQUNWLGtCQUFVO0FBQ1YsYUFBSyxTQUFTLFFBQVEsRUFBRSxNQUFNLE1BQU07QUFBQSxRQUFDLENBQUM7QUFBQSxNQUN4QztBQUFBLElBQ0Y7QUFBQSxFQUNGOzs7QUN4YkEsTUFBTSxlQUFOLE1BQW1CO0FBQUEsSUFDVDtBQUFBLElBQ0EsU0FBUztBQUFBLElBQ1QsYUFBYTtBQUFBLElBRXJCLGNBQWM7QUFDWixXQUFLLE1BQU0sWUFBWTtBQUFBLFFBQ3JCLFdBQVc7QUFBQSxRQUNYLFdBQVc7QUFBQSxRQUNYLGdCQUFnQjtBQUFBLFFBQ2hCLG9CQUFvQjtBQUFBLE1BQ3RCLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxNQUFNLFVBQXlCO0FBQzdCLFVBQUksS0FBSyxPQUFRO0FBQ2pCLFdBQUssU0FBUztBQUNkLFlBQU0sS0FBSyxJQUFJLEtBQUs7QUFBQSxRQUNsQixLQUFLO0FBQUEsUUFDTCxPQUFPO0FBQUEsUUFDUCxRQUFRO0FBQUEsUUFDUixRQUFRO0FBQUEsUUFDUixLQUFLO0FBQUEsUUFDTCxRQUFRO0FBQUEsUUFDUixJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsTUFDVCxDQUFDO0FBQUEsSUFDSDtBQUFBLElBRUEsb0JBQTBCO0FBQ3hCLFdBQUssS0FBSyxJQUFJLE9BQU87QUFDckIsVUFBSSxDQUFDLEtBQUssWUFBWTtBQUNwQixhQUFLLGFBQWE7QUFDbEIsYUFBSyxJQUFJLFFBQVEsT0FBTyxFQUFFLE1BQU0sTUFBTSxRQUFRLE1BQU0sUUFBUSxJQUFJLENBQUM7QUFBQSxNQUNuRTtBQUFBLElBQ0Y7QUFBQSxJQUVBLEtBQUssS0FBYSxPQUFPLEdBQVc7QUFDbEMsV0FBSyxLQUFLLElBQUksT0FBTztBQUNyQixXQUFLLElBQUksUUFBUSxLQUFLO0FBQUEsUUFDcEIsUUFBUSxRQUFRLFFBQVEsT0FBTyxRQUFRLFdBQVcsUUFBUSxVQUFVLE9BQU87QUFBQSxRQUMzRTtBQUFBLFFBQ0EsUUFBUSxRQUFRLFVBQVUsT0FBTztBQUFBLE1BQ25DLENBQUM7QUFBQSxJQUNIO0FBQUEsSUFFQSxhQUFzQjtBQUNwQixZQUFNLFFBQVEsS0FBSyxJQUFJLFdBQVc7QUFDbEMsVUFBSSxDQUFDLFNBQVMsQ0FBQyxLQUFLLFlBQVk7QUFDOUIsYUFBSyxrQkFBa0I7QUFBQSxNQUN6QjtBQUNBLGFBQU87QUFBQSxJQUNUO0FBQUEsSUFFQSxVQUFtQjtBQUNqQixhQUFPLEtBQUssSUFBSSxRQUFRO0FBQUEsSUFDMUI7QUFBQSxFQUNGO0FBRU8sTUFBTSxlQUFlLElBQUksYUFBYTs7O0FDN0N0QyxNQUFNLFlBQVk7QUFDbEIsTUFBTSxZQUFZO0FBR2xCLE1BQU0saUJBQWlCO0FBQUEsSUFDNUIsR0FBRztBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsR0FBRztBQUFBLElBQ0gsR0FBRztBQUFBLEVBQ0w7QUFFQSxXQUFTLGFBQ1AsSUFDQSxRQUNBLFdBQ0EsV0FDYztBQUNkLFVBQU0sVUFBb0IsQ0FBQyxDQUFDO0FBQzVCLFFBQUksUUFBUTtBQUNaLGFBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxRQUFRLEtBQUs7QUFDdEMsWUFBTSxLQUFLLE9BQU8sQ0FBQyxFQUFFLElBQUksT0FBTyxJQUFJLENBQUMsRUFBRTtBQUN2QyxZQUFNLEtBQUssT0FBTyxDQUFDLEVBQUUsSUFBSSxPQUFPLElBQUksQ0FBQyxFQUFFO0FBQ3ZDLGVBQVMsS0FBSyxNQUFNLElBQUksRUFBRTtBQUMxQixjQUFRLEtBQUssS0FBSztBQUFBLElBQ3BCO0FBQ0EsV0FBTyxFQUFFLElBQUksUUFBUSxTQUFTLGFBQWEsT0FBTyxXQUFXLFVBQVU7QUFBQSxFQUN6RTtBQU9PLE1BQU0sU0FBd0M7QUFBQSxJQUNuRCxRQUFRO0FBQUEsTUFDTjtBQUFBLE1BQ0E7QUFBQSxRQUNFLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLE1BQ25CO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0E7QUFBQSxRQUNFLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLE1BQ25CO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsSUFDQSxPQUFPO0FBQUEsTUFDTDtBQUFBLE1BQ0E7QUFBQSxRQUNFLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLE1BQ25CO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsSUFDQSxpQkFBaUI7QUFBQSxNQUNmO0FBQUEsTUFDQTtBQUFBLFFBQ0UsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsUUFDakIsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsTUFDbkI7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLElBQ0EsaUJBQWlCO0FBQUEsTUFDZjtBQUFBLE1BQ0E7QUFBQSxRQUNFLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLE1BQ25CO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQSxJQUNBLFFBQVE7QUFBQSxNQUNOO0FBQUEsTUFDQTtBQUFBLFFBQ0UsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsUUFDakIsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsUUFDakIsRUFBRSxHQUFHLE1BQU0sR0FBRyxJQUFJO0FBQUEsUUFDbEIsRUFBRSxHQUFHLE1BQU0sR0FBRyxJQUFJO0FBQUEsUUFDbEIsRUFBRSxHQUFHLE1BQU0sR0FBRyxJQUFJO0FBQUEsUUFDbEIsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsUUFDakIsRUFBRSxHQUFHLEtBQUssR0FBRyxJQUFJO0FBQUEsTUFDbkI7QUFBQSxNQUNBO0FBQUEsSUFDRjtBQUFBLElBQ0EsYUFBYTtBQUFBLE1BQ1g7QUFBQSxNQUNBO0FBQUEsUUFDRSxFQUFFLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFBQSxRQUNqQixFQUFFLEdBQUcsTUFBTSxHQUFHLElBQUk7QUFBQSxRQUNsQixFQUFFLEdBQUcsTUFBTSxHQUFHLElBQUk7QUFBQSxRQUNsQixFQUFFLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFBQSxRQUNqQixFQUFFLEdBQUcsS0FBSyxHQUFHLElBQUk7QUFBQSxNQUNuQjtBQUFBLE1BQ0E7QUFBQSxJQUNGO0FBQUEsSUFDQSxhQUFhO0FBQUEsTUFDWDtBQUFBLE1BQ0E7QUFBQSxRQUNFLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxNQUFNLEdBQUcsSUFBSTtBQUFBLFFBQ2xCLEVBQUUsR0FBRyxNQUFNLEdBQUcsSUFBSTtBQUFBLFFBQ2xCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLFFBQ2pCLEVBQUUsR0FBRyxLQUFLLEdBQUcsSUFBSTtBQUFBLE1BQ25CO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRU8sV0FBUyxtQkFBbUIsYUFBMEM7QUFDM0UsV0FBTztBQUFBLE1BQ0w7QUFBQSxRQUNFLElBQUk7QUFBQSxRQUNKLE9BQU87QUFBQSxRQUNQLEdBQUc7QUFBQSxRQUNILEdBQUc7QUFBQSxRQUNILFNBQVMsZUFBZTtBQUFBLFFBQ3hCLFNBQVM7QUFBQSxRQUNULGVBQWU7QUFBQSxRQUNmLFdBQVc7QUFBQSxNQUNiO0FBQUEsTUFDQTtBQUFBLFFBQ0UsSUFBSTtBQUFBLFFBQ0osT0FBTztBQUFBLFFBQ1AsR0FBRztBQUFBLFFBQ0gsR0FBRztBQUFBLFFBQ0gsU0FBUyxlQUFlO0FBQUEsUUFDeEIsU0FBUztBQUFBLFFBQ1QsZUFBZTtBQUFBLFFBQ2YsV0FBVztBQUFBLE1BQ2I7QUFBQSxNQUNBO0FBQUEsUUFDRSxJQUFJO0FBQUEsUUFDSixPQUFPO0FBQUEsUUFDUCxHQUFHO0FBQUEsUUFDSCxHQUFHO0FBQUEsUUFDSCxTQUFTLGVBQWU7QUFBQSxRQUN4QixTQUFTO0FBQUEsUUFDVCxlQUFlO0FBQUEsUUFDZixXQUFXO0FBQUEsTUFDYjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRU8sV0FBUyxZQUFZLFNBQWtCLE1BQXVEO0FBQ25HLFVBQU0sTUFBTSxPQUFPLE9BQU87QUFDMUIsVUFBTSxVQUFVLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxNQUFNLElBQUksV0FBVyxDQUFDO0FBQzNELGFBQVMsSUFBSSxHQUFHLElBQUksSUFBSSxPQUFPLFFBQVEsS0FBSztBQUMxQyxVQUFJLFdBQVcsSUFBSSxRQUFRLENBQUMsS0FBSyxNQUFNLElBQUksT0FBTyxTQUFTLEdBQUc7QUFDNUQsY0FBTSxVQUFVLElBQUksUUFBUSxJQUFJLENBQUM7QUFDakMsY0FBTSxTQUFTLEtBQUssSUFBSSxNQUFPLElBQUksUUFBUSxDQUFDLElBQUksT0FBTztBQUN2RCxjQUFNLEtBQUssVUFBVSxXQUFXO0FBQ2hDLGNBQU0sS0FBSyxJQUFJLE9BQU8sSUFBSSxDQUFDO0FBQzNCLGNBQU0sS0FBSyxJQUFJLE9BQU8sQ0FBQztBQUN2QixlQUFPO0FBQUEsVUFDTCxHQUFHLEdBQUcsS0FBSyxHQUFHLElBQUksR0FBRyxLQUFLO0FBQUEsVUFDMUIsR0FBRyxHQUFHLEtBQUssR0FBRyxJQUFJLEdBQUcsS0FBSztBQUFBLFVBQzFCLE9BQU8sS0FBSyxNQUFNLEdBQUcsSUFBSSxHQUFHLEdBQUcsR0FBRyxJQUFJLEdBQUcsQ0FBQztBQUFBLFFBQzVDO0FBQUEsTUFDRjtBQUFBLElBQ0Y7QUFDQSxVQUFNLE9BQU8sSUFBSSxPQUFPLElBQUksT0FBTyxTQUFTLENBQUM7QUFDN0MsV0FBTyxFQUFFLEdBQUcsS0FBSyxHQUFHLEdBQUcsS0FBSyxHQUFHLE9BQU8sRUFBRTtBQUFBLEVBQzFDO0FBR08sV0FBUyxzQkFBc0IsR0FBVyxHQUFpRTtBQUNoSCxRQUFJLFlBQXFCO0FBQ3pCLFFBQUksV0FBVztBQUNmLFFBQUksYUFBYSxPQUFPO0FBRXhCLFVBQU0sV0FBc0IsQ0FBQyxVQUFVLFNBQVMsU0FBUyxVQUFVLGVBQWUsYUFBYTtBQUMvRixlQUFXLE9BQU8sVUFBVTtBQUMxQixZQUFNLE1BQU0sT0FBTyxHQUFHO0FBRXRCLFlBQU0sWUFBWSxRQUFRLGlCQUFpQixRQUFRLGdCQUFnQixJQUFJLFFBQVEsV0FBVyxJQUFJLElBQUksT0FBTztBQUN6RyxlQUFTLElBQUksR0FBRyxJQUFJLFdBQVcsS0FBSztBQUNsQyxjQUFNLElBQUksSUFBSSxPQUFPLElBQUksQ0FBQztBQUMxQixjQUFNLElBQUksSUFBSSxPQUFPLENBQUM7QUFDdEIsY0FBTSxNQUFNLEVBQUUsSUFBSSxFQUFFO0FBQ3BCLGNBQU0sTUFBTSxFQUFFLElBQUksRUFBRTtBQUNwQixjQUFNLFVBQVUsTUFBTSxNQUFNLE1BQU07QUFDbEMsWUFBSSxVQUFVLEVBQUc7QUFDakIsY0FBTSxJQUFJLEtBQUssSUFBSSxHQUFHLEtBQUssSUFBSSxLQUFLLElBQUksRUFBRSxLQUFLLE9BQU8sSUFBSSxFQUFFLEtBQUssT0FBTyxPQUFPLENBQUM7QUFDaEYsY0FBTSxLQUFLLEVBQUUsSUFBSSxNQUFNO0FBQ3ZCLGNBQU0sS0FBSyxFQUFFLElBQUksTUFBTTtBQUN2QixjQUFNLE9BQU8sSUFBSSxPQUFPLElBQUksT0FBTyxJQUFJLE9BQU8sSUFBSTtBQUNsRCxZQUFJLE1BQU0sWUFBWTtBQUNwQix1QkFBYTtBQUNiLHNCQUFZO0FBQ1oscUJBQVcsSUFBSSxRQUFRLElBQUksQ0FBQyxJQUFJLEtBQUssS0FBSyxPQUFPLElBQUk7QUFBQSxRQUN2RDtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQ0EsV0FBTyxFQUFFLE9BQU8sV0FBVyxNQUFNLFVBQVUsWUFBWSxXQUFXO0FBQUEsRUFDcEU7QUFFTyxXQUFTLGtCQUFrQixHQUFXLEdBQW9CO0FBQy9ELFdBQ0UsS0FBSyxlQUFlLElBQUksZUFBZSxJQUFJLE9BQzNDLEtBQUssZUFBZSxJQUFJLGVBQWUsSUFBSSxPQUMzQyxLQUFLLGVBQWUsSUFBSSxlQUFlLElBQUksT0FDM0MsS0FBSyxlQUFlLElBQUksZUFBZSxJQUFJO0FBQUEsRUFFL0M7OztBQ25PTyxNQUFNLFNBQXdCO0FBQUEsSUFDbkM7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLE9BQU87QUFBQSxRQUNMLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRTtBQUFBLFFBQzFCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRTtBQUFBLE1BQzVCO0FBQUEsTUFDQSxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLE9BQU87QUFBQSxRQUNMLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLE1BQ3hCO0FBQUEsTUFDQSxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLE9BQU87QUFBQSxRQUNMLEVBQUUsTUFBTSxNQUFNLE9BQU8sRUFBRTtBQUFBLFFBQ3ZCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxNQUFNLE9BQU8sRUFBRTtBQUFBLFFBQ3ZCLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRTtBQUFBLFFBQzFCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRTtBQUFBLE1BQzVCO0FBQUEsTUFDQSxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLE9BQU87QUFBQSxRQUNMLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sR0FBRztBQUFBLFFBQ3ZCLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRTtBQUFBLFFBQzFCLEVBQUUsTUFBTSxTQUFTLE9BQU8sR0FBRztBQUFBLFFBQzNCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sR0FBRztBQUFBLE1BQ3pCO0FBQUEsTUFDQSxPQUFPO0FBQUEsTUFDUCxhQUFhO0FBQUEsTUFDYixNQUFNO0FBQUEsSUFDUjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLFVBQVU7QUFBQSxNQUNWLE9BQU87QUFBQSxRQUNMLEVBQUUsTUFBTSxNQUFNLE9BQU8sRUFBRTtBQUFBLFFBQ3ZCLEVBQUUsTUFBTSxNQUFNLE9BQU8sR0FBRztBQUFBLFFBQ3hCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sRUFBRTtBQUFBLFFBQ3RCLEVBQUUsTUFBTSxLQUFLLE9BQU8sR0FBRztBQUFBLFFBQ3ZCLEVBQUUsTUFBTSxLQUFLLE9BQU8sR0FBRztBQUFBLFFBQ3ZCLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRTtBQUFBLE1BQzVCO0FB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O0FBRXJFLFVBQU0sU0FBdUM7QUFBQSxNQUMzQyxNQUFNLGVBQUFDLFFBQU87QUFBQSxNQUNiO0FBQUEsTUFDQSxpQkFBaUI7QUFBQSxNQUNqQixPQUFPO0FBQUEsUUFDTCxNQUFNLGVBQUFBLFFBQU8sTUFBTTtBQUFBLFFBQ25CLE9BQU8sT0FBTyxjQUFjO0FBQUEsUUFDNUIsUUFBUSxPQUFPLGVBQWU7QUFBQSxNQUNoQztBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLFFBQ2QsYUFBYTtBQUFBLE1BQ2Y7QUFBQSxNQUNBLE9BQU8sQ0FBQyxZQUFZO0FBQUEsSUFDdEI7QUFFQSxVQUFNLE9BQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTtBQUduQyxTQUFLLE9BQU8sS0FBSyxTQUFTLE1BQU07QUFDOUIsWUFBTSxTQUFTLEtBQUs7QUFDcEIsVUFBSSxRQUFRO0FBQ1YsZUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUNqRCxZQUFFLGVBQWU7QUFBQSxRQUNuQixDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0g7QUFFQSxPQUFLLEtBQUs7IiwKICAibmFtZXMiOiBbImltcG9ydF9waGFzZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
