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

  // ../tmp/pf-build-phaser-shim-dmzhqt/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-dmzhqt/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser3 = __toESM(require_phaser_global_shim());

  // src/scenes/BootScene.ts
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

  // src/audio/soundManager.ts
  var SoundManager = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.42,
        sfxVolume: 0.72,
        muteStorageKey: "zero_pair_sub_muted",
        defaultSfxMinGapMs: 55
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_deep_sea.mp3",
        sonar: "assets/audio/sfx_sonar.wav",
        bubble: "assets/audio/sfx_bubble.wav",
        waypoint: "assets/audio/sfx_waypoint.wav",
        zeropair: "assets/audio/sfx_zeropair.wav",
        treasure: "assets/audio/sfx_treasure.wav",
        plume: "assets/audio/sfx_plume.wav",
        hull_hit: "assets/audio/sfx_hull_hit.wav",
        shield_hit: "assets/audio/sfx_shield_hit.wav",
        ui_click: "assets/audio/sfx_ui_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.42, fadeMs: 900 });
      }
    }
    play(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var soundManager = new SoundManager();

  // src/scenes/BootScene.ts
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("bg_ocean", "assets/backgrounds/ocean_sky_backdrop.png");
      this.load.image("bg_canyon", "assets/backgrounds/canyon_parallax.png");
      this.load.image("submarine", "assets/sprites/submarine.png");
      this.load.image("beacon_peak", "assets/sprites/beacon_peak.png");
      this.load.image("beacon_vent", "assets/sprites/beacon_vent.png");
      this.load.image("treasure", "assets/sprites/treasure.png");
      this.load.image("debris", "assets/sprites/debris.png");
      void soundManager.preload();
    }
    create() {
      if (!this.textures.exists("fx_particle")) {
        const tex = this.textures.createCanvas("fx_particle", 32, 32);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
          grad.addColorStop(0, "rgba(255, 255, 255, 1)");
          grad.addColorStop(0.45, "rgba(140, 245, 255, 0.8)");
          grad.addColorStop(1, "rgba(0, 180, 220, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          tex.refresh();
        }
      }
      this.scene.start("GameScene");
    }
  };

  // src/scenes/GameScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/math/missions.ts
  var TOTAL_MISSIONS = 10;
  function formatElevation(n) {
    if (n > 0) return `+${n}m`;
    if (n < 0) return `\u2212${Math.abs(n)}m`;
    return "0m";
  }
  function shuffle(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function pickInt(min, max, exclude = []) {
    for (let tries = 0; tries < 40; tries++) {
      const val = min + Math.floor(Math.random() * (max - min + 1));
      if (!exclude.includes(val)) return val;
    }
    return min;
  }
  function buildExpeditionMissions() {
    const sequence = [
      "zero-pair",
      "abs-exact",
      "abs-compare",
      "zero-pair",
      "abs-distance",
      "abs-compare",
      "zero-pair",
      "abs-distance",
      "abs-exact",
      "abs-distance"
    ];
    return sequence.map((kind, idx) => createMission(idx + 1, kind));
  }
  function createMission(id, kind) {
    if (kind === "zero-pair") {
      const mag = pickInt(8, 22);
      const startPositive = id % 2 === 1;
      const first = startPositive ? mag : -mag;
      const opposite = -first;
      const wrongMag = opposite > 0 ? pickInt(4, 24, [mag, Math.abs(mag - 2), Math.abs(mag + 2)]) : -pickInt(4, 24, [mag, Math.abs(mag - 2), Math.abs(mag + 2)]);
      const rawChoices = [
        { elevation: opposite, label: formatElevation(opposite), isCorrect: true },
        { elevation: first, label: formatElevation(first), isCorrect: false },
        { elevation: wrongMag, label: formatElevation(wrongMag), isCorrect: false }
      ];
      const separated = enforceElevationSpacing(rawChoices);
      return {
        id,
        kind,
        prompt: `ZERO-PAIR: Survey ${formatElevation(first)}, then match its opposite!`,
        subPrompt: `Equidistant from 0m on the opposite side`,
        explanation: `Opposite of ${formatElevation(first)} is ${formatElevation(opposite)} (both ${mag}m from 0m)`,
        firstElevation: first,
        targetElevation: opposite,
        referenceElevations: [first],
        choices: separated
      };
    }
    if (kind === "abs-exact") {
      const dist = pickInt(10, 22);
      const wantBelow = Math.random() < 0.65;
      const correctElev = wantBelow ? -dist : dist;
      const sideWord = wantBelow ? "BELOW" : "ABOVE";
      const wrongDist = pickInt(4, 24, [dist, dist - 2, dist - 1, dist + 1, dist + 2]);
      const wrongSameSide = wantBelow ? -wrongDist : wrongDist;
      const wrongOtherSide = -correctElev;
      const choices2 = enforceElevationSpacing([
        { elevation: correctElev, label: formatElevation(correctElev), isCorrect: true },
        { elevation: wrongOtherSide, label: formatElevation(wrongOtherSide), isCorrect: false },
        { elevation: wrongSameSide, label: formatElevation(wrongSameSide), isCorrect: false }
      ]);
      return {
        id,
        kind,
        prompt: `SONAR GATE: Navigate to |depth| = ${dist}m (${sideWord} sea level)`,
        subPrompt: `Absolute value = distance from 0m`,
        explanation: `|${formatElevation(correctElev)}| = ${dist}m ${sideWord.toLowerCase()} 0m!`,
        targetElevation: correctElev,
        referenceElevations: [0],
        choices: choices2
      };
    }
    if (kind === "abs-compare") {
      const askFarthest = id % 2 === 1;
      if (askFarthest) {
        const deepNeg = -pickInt(18, 25);
        const midPos = pickInt(10, 16);
        const shallowNeg = -pickInt(4, 9);
        const choices2 = enforceElevationSpacing([
          { elevation: deepNeg, label: formatElevation(deepNeg), isCorrect: true },
          { elevation: midPos, label: formatElevation(midPos), isCorrect: false },
          { elevation: shallowNeg, label: formatElevation(shallowNeg), isCorrect: false }
        ]);
        return {
          id,
          kind,
          prompt: `SONAR GATE: Enter the elevation FARTHEST from 0m!`,
          subPrompt: `Compare |depth| \u2014 largest absolute value wins`,
          explanation: `|${formatElevation(deepNeg)}| = ${Math.abs(deepNeg)}m is farthest from 0m!`,
          targetElevation: deepNeg,
          referenceElevations: [0],
          choices: choices2
        };
      } else {
        const closeNeg = -pickInt(4, 8);
        const midPos = pickInt(12, 20);
        const deepNeg = -pickInt(18, 25);
        const choices2 = enforceElevationSpacing([
          { elevation: closeNeg, label: formatElevation(closeNeg), isCorrect: true },
          { elevation: midPos, label: formatElevation(midPos), isCorrect: false },
          { elevation: deepNeg, label: formatElevation(deepNeg), isCorrect: false }
        ]);
        return {
          id,
          kind,
          prompt: `SONAR GATE: Enter the elevation CLOSEST to 0m!`,
          subPrompt: `Compare |depth| \u2014 smallest absolute value wins`,
          explanation: `|${formatElevation(closeNeg)}| = ${Math.abs(closeNeg)}m is closest to 0m!`,
          targetElevation: closeNeg,
          referenceElevations: [0],
          choices: choices2
        };
      }
    }
    const crossZero = Math.random() < 0.72;
    let a;
    let b;
    if (crossZero) {
      a = -pickInt(6, 18);
      b = pickInt(4, 16);
    } else {
      a = -pickInt(16, 26);
      b = -pickInt(4, 12);
    }
    const trueDist = Math.abs(a - b);
    const wrongSub = crossZero ? Math.max(2, Math.abs(Math.abs(a) - Math.abs(b))) : Math.abs(a) + Math.abs(b);
    const wrongOther = trueDist + (Math.random() < 0.5 ? 4 : -4);
    const safeWrongOther = wrongOther === wrongSub || wrongOther <= 0 ? trueDist + 6 : wrongOther;
    const slots = shuffle([18, 0, -18]);
    const choices = [
      { elevation: slots[0], label: `${trueDist}m`, isCorrect: true },
      { elevation: slots[1], label: `${wrongSub}m`, isCorrect: false },
      { elevation: slots[2], label: `${safeWrongOther}m`, isCorrect: false }
    ];
    return {
      id,
      kind,
      prompt: `SONAR DISTANCE: From ${formatElevation(a)} to ${formatElevation(b)} = ?`,
      subPrompt: `Fly through the gate with the exact vertical distance`,
      explanation: `Distance from ${formatElevation(a)} to ${formatElevation(b)} is ${trueDist}m!`,
      referenceElevations: [a, b],
      choices
    };
  }
  function enforceElevationSpacing(choices) {
    const result = choices.map((c) => ({ ...c }));
    const correct = result.find((c) => c.isCorrect);
    const others = result.filter((c) => !c.isCorrect);
    for (let i = 0; i < others.length; i++) {
      const o = others[i];
      if (Math.abs(o.elevation - correct.elevation) < 8) {
        o.elevation = correct.elevation > 0 ? Math.max(-24, correct.elevation - 14) : Math.min(24, correct.elevation + 14);
        o.label = formatElevation(o.elevation);
      }
    }
    if (others.length === 2 && Math.abs(others[0].elevation - others[1].elevation) < 8) {
      const candidate = others[1].elevation > 0 ? others[1].elevation - 12 : others[1].elevation + 12;
      if (Math.abs(candidate - correct.elevation) >= 7) {
        others[1].elevation = Math.max(-24, Math.min(24, candidate));
        others[1].label = formatElevation(others[1].elevation);
      }
    }
    return result;
  }

  // src/ui/overlay.ts
  var UiOverlay = class {
    modalTitle;
    modalHowto;
    modalEnd;
    hudControls;
    btnStart;
    btnHowto;
    btnHowtoClose;
    btnRestart;
    btnMenu;
    btnMute;
    btnHelpHud;
    btnSonar;
    sonarSub;
    titleBest;
    titleControlsHint;
    endBadge;
    endHeading;
    endSubtitle;
    statScore;
    statStreak;
    statMissions;
    endBest;
    howtoOpenedDuringPlay = false;
    callbacks;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.modalTitle = document.getElementById("modal-title");
      this.modalHowto = document.getElementById("modal-howto");
      this.modalEnd = document.getElementById("modal-end");
      this.hudControls = document.getElementById("hud-controls");
      this.btnStart = document.getElementById("btn-start");
      this.btnHowto = document.getElementById("btn-howto");
      this.btnHowtoClose = document.getElementById("btn-howto-close");
      this.btnRestart = document.getElementById("btn-restart");
      this.btnMenu = document.getElementById("btn-menu");
      this.btnMute = document.getElementById("btn-mute");
      this.btnHelpHud = document.getElementById("btn-help-hud");
      this.btnSonar = document.getElementById("btn-sonar");
      this.sonarSub = document.getElementById("sonar-sub");
      this.titleBest = document.getElementById("title-best");
      this.titleControlsHint = document.getElementById("title-controls-hint");
      this.endBadge = document.getElementById("end-badge");
      this.endHeading = document.getElementById("end-heading");
      this.endSubtitle = document.getElementById("end-subtitle");
      this.statScore = document.getElementById("stat-score");
      this.statStreak = document.getElementById("stat-streak");
      this.statMissions = document.getElementById("stat-missions");
      this.endBest = document.getElementById("end-best");
      this.updateControlHint();
      this.syncMuteLabel();
      this.bindEvents();
    }
    updateControlHint() {
      const isCoarse = window.matchMedia?.("(pointer: coarse)").matches;
      if (isCoarse) {
        this.titleControlsHint.textContent = "Drag up/down to steer depth \u2022 Tap SONAR to pulse";
      } else {
        this.titleControlsHint.textContent = "W/S or \u2191/\u2193 Buoyancy \u2022 A/D Speed \u2022 SPACE Sonar Ping";
      }
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        soundManager.unlockAndStartBgm();
        soundManager.play("ui_click");
        this.hideAllModals();
        this.hudControls.classList.remove("hidden");
        this.callbacks.onStart();
      });
      this.btnHowto.addEventListener("click", () => {
        soundManager.unlockAndStartBgm();
        soundManager.play("ui_click");
        this.howtoOpenedDuringPlay = false;
        this.modalTitle.classList.add("hidden");
        this.modalHowto.classList.remove("hidden");
      });
      this.btnHelpHud.addEventListener("click", (e) => {
        e.stopPropagation();
        soundManager.unlockAndStartBgm();
        soundManager.play("ui_click");
        this.howtoOpenedDuringPlay = true;
        this.modalHowto.classList.remove("hidden");
        this.callbacks.onPauseChange(true);
      });
      this.btnHowtoClose.addEventListener("click", () => {
        soundManager.play("ui_click");
        this.modalHowto.classList.add("hidden");
        if (this.howtoOpenedDuringPlay) {
          this.callbacks.onPauseChange(false);
        } else {
          this.modalTitle.classList.remove("hidden");
        }
      });
      this.btnRestart.addEventListener("click", () => {
        soundManager.unlockAndStartBgm();
        soundManager.play("ui_click");
        this.hideAllModals();
        this.hudControls.classList.remove("hidden");
        this.callbacks.onRestart();
      });
      this.btnMenu.addEventListener("click", () => {
        soundManager.play("ui_click");
        this.hideAllModals();
        this.hudControls.classList.add("hidden");
        this.modalTitle.classList.remove("hidden");
        this.callbacks.onMainMenu();
      });
      this.btnMute.addEventListener("click", (e) => {
        e.stopPropagation();
        soundManager.unlockAndStartBgm();
        soundManager.toggleMute();
        this.syncMuteLabel();
      });
      const fireSonar = (e) => {
        e.stopPropagation();
        e.preventDefault();
        soundManager.unlockAndStartBgm();
        this.callbacks.onSonar();
      };
      this.btnSonar.addEventListener("pointerdown", fireSonar);
    }
    syncMuteLabel() {
      const muted = soundManager.isMuted();
      this.btnMute.textContent = muted ? "OFF" : "SFX";
      this.btnMute.style.opacity = muted ? "0.6" : "1";
    }
    setReady(highScore) {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "LAUNCH SUB";
      this.titleBest.textContent = `BEST EXPEDITION: ${highScore.toLocaleString()} PTS`;
    }
    showTitle(highScore) {
      this.hideAllModals();
      this.hudControls.classList.add("hidden");
      this.titleBest.textContent = `BEST EXPEDITION: ${highScore.toLocaleString()} PTS`;
      this.modalTitle.classList.remove("hidden");
    }
    showPlaying() {
      this.hideAllModals();
      this.hudControls.classList.remove("hidden");
    }
    showEnd(opts) {
      this.hideAllModals();
      this.hudControls.classList.add("hidden");
      if (opts.victory) {
        this.endBadge.textContent = "Expedition Complete";
        this.endHeading.textContent = "SECTOR SURVEYED!";
        this.endSubtitle.textContent = "Outstanding navigation across positive peaks and abyssal vents.";
      } else {
        this.endBadge.textContent = "Hull Breached";
        this.endHeading.textContent = "SURFACING FOR REPAIRS";
        this.endSubtitle.textContent = "Watch negative magnitudes on the depth gauge and use Sonar Ping to clear boulders!";
      }
      this.statScore.textContent = opts.score.toLocaleString();
      this.statStreak.textContent = `${opts.bestStreak}x`;
      this.statMissions.textContent = `${opts.missionsDone}/${opts.totalMissions}`;
      this.endBest.textContent = `HIGH SCORE: ${opts.highScore.toLocaleString()} PTS`;
      this.modalEnd.classList.remove("hidden");
    }
    updateSonarButton(cooldown) {
      if (cooldown <= 0.05) {
        this.btnSonar.classList.remove("cooling");
        this.sonarSub.textContent = "READY";
      } else {
        this.btnSonar.classList.add("cooling");
        this.sonarSub.textContent = `${cooldown.toFixed(1)}s`;
      }
    }
    hideAllModals() {
      this.modalTitle.classList.add("hidden");
      this.modalHowto.classList.add("hidden");
      this.modalEnd.classList.add("hidden");
    }
  };

  // src/scenes/GameScene.ts
  var MIN_ELEV = -30;
  var MAX_ELEV = 30;
  var SONAR_COOLDOWN_SEC = 5;
  var MAX_LIVES = 3;
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestStreak: 0,
    missionsCompletedTotal: 0
  };
  var GameScene = class extends import_phaser2.default.Scene {
    overlay;
    saveData = { ...DEFAULT_SAVE };
    unsubscribeAutoSave = null;
    // Layout dimensions (updated on create + resize)
    viewW = 1280;
    viewH = 720;
    playTopY = 96;
    playBottomY = 696;
    playLeftX = 94;
    gaugeX = 48;
    subX = 280;
    // Background layers
    bgOcean;
    bgCanyon;
    worldOverlayGfx;
    surfaceLabel;
    // Submarine
    subSprite;
    subShieldGfx;
    subElevation = 0;
    // in meters (-30 to +30)
    subVelElev = 0;
    // meters per second
    subInvulnTimer = 0;
    subSpeedMult = 1;
    prevAboveWater = false;
    // Input
    cursors;
    keyW;
    keyS;
    keyA;
    keyD;
    keySpace;
    pointerActive = false;
    pointerTargetElev = 0;
    touchGuideGfx;
    // Game state
    screenState = "title";
    isPaused = false;
    score = 0;
    lives = MAX_LIVES;
    shieldActive = true;
    streak = 0;
    bestStreak = 0;
    streakTowardShield = 0;
    sonarCooldown = 0;
    elapsedTime = 0;
    scrollSpeed = 165;
    // px/sec
    // Missions
    missions = [];
    missionIndex = 0;
    currentMission = null;
    zeroPairLocked = false;
    missionSpawnTimer = 0;
    // Active world entities
    beacons = [];
    gateColumn = null;
    obstacles = [];
    treasures = [];
    plumes = [];
    sonarWaves = [];
    fxGfx;
    ambientTimer = 0;
    bubbleTimer = 0;
    plumeSoundTimer = 0;
    // Canvas HUD (Depth Gauge + Top Bar + Mission Banner)
    hudGfx;
    hudPointerGfx;
    gaugeTicks = [];
    subDepthLabel;
    hudScoreText;
    hudHullText;
    hudShieldText;
    hudMissionCountText;
    missionBannerText;
    missionSubText;
    feedbackText;
    feedbackTimer = 0;
    mirrorHighlightTimer = 0;
    mirrorElevA = 0;
    mirrorElevB = 0;
    boundResizeHandler;
    constructor() {
      super({ key: "GameScene" });
    }
    create() {
      this.screenState = "title";
      this.isPaused = false;
      this.beacons = [];
      this.gateColumn = null;
      this.obstacles = [];
      this.treasures = [];
      this.plumes = [];
      this.sonarWaves = [];
      this.gaugeTicks = [];
      this.subElevation = 0;
      this.subVelElev = 0;
      this.pointerActive = false;
      this.pointerTargetElev = 0;
      this.elapsedTime = 0;
      this.viewW = this.scale.width || window.innerWidth;
      this.viewH = this.scale.height || window.innerHeight;
      this.bgOcean = this.add.tileSprite(0, 0, this.viewW, this.viewH, "bg_ocean").setOrigin(0, 0).setDepth(0);
      this.bgCanyon = this.add.tileSprite(0, 0, this.viewW, this.viewH, "bg_canyon").setOrigin(0, 0).setDepth(1).setAlpha(0.88);
      this.worldOverlayGfx = this.add.graphics().setDepth(2);
      this.surfaceLabel = this.add.text(0, 0, "0m SEA LEVEL", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "12px",
        fontStyle: "bold",
        color: "#a5f3fc",
        stroke: "#021324",
        strokeThickness: 3
      }).setOrigin(1, 1).setDepth(3).setAlpha(0.85);
      this.fxGfx = this.add.graphics().setDepth(12);
      this.touchGuideGfx = this.add.graphics().setDepth(11);
      this.subSprite = this.add.image(this.subX, this.elevToY(0), "submarine").setOrigin(268 / 512, 168 / 256).setDepth(10);
      this.subShieldGfx = this.add.graphics().setDepth(11);
      this.hudGfx = this.add.graphics().setDepth(20);
      this.hudPointerGfx = this.add.graphics().setDepth(23);
      this.createHudTexts();
      if (this.input.keyboard) {
        this.cursors = this.input.keyboard.createCursorKeys();
        this.keyW = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.W);
        this.keyS = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.S);
        this.keyA = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.A);
        this.keyD = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.D);
        this.keySpace = this.input.keyboard.addKey(import_phaser2.default.Input.Keyboard.KeyCodes.SPACE);
        this.keySpace.on("down", () => {
          if (this.screenState === "playing" && !this.isPaused) {
            soundManager.unlockAndStartBgm();
            this.triggerSonar();
          }
        });
      }
      this.input.on("pointerdown", (ptr) => {
        if (this.screenState !== "playing" || this.isPaused) return;
        soundManager.unlockAndStartBgm();
        this.pointerActive = true;
        this.pointerTargetElev = this.yToElev(ptr.y);
      });
      this.input.on("pointermove", (ptr) => {
        if (!this.pointerActive || this.screenState !== "playing" || this.isPaused) return;
        this.pointerTargetElev = this.yToElev(ptr.y);
      });
      this.input.on("pointerup", () => {
        this.pointerActive = false;
      });
      this.layoutScene(this.viewW, this.viewH);
      this.boundResizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResizeHandler);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.boundResizeHandler);
        if (this.unsubscribeAutoSave) {
          this.unsubscribeAutoSave();
          this.unsubscribeAutoSave = null;
        }
      });
      this.overlay = new UiOverlay({
        onStart: () => this.startNewRun(),
        onRestart: () => this.startNewRun(),
        onMainMenu: () => this.returnToTitle(),
        onSonar: () => this.triggerSonar(),
        onPauseChange: (paused) => {
          this.isPaused = paused;
        }
      });
      void this.hydrateSave();
      this.registerWindowGame();
    }
    async hydrateSave() {
      try {
        const loaded = await loadState("zero_pair_sub_save", DEFAULT_SAVE);
        if (loaded && typeof loaded === "object") {
          this.saveData = {
            schemaVersion: 1,
            highScore: Number.isFinite(loaded.highScore) ? loaded.highScore : 0,
            bestStreak: Number.isFinite(loaded.bestStreak) ? loaded.bestStreak : 0,
            missionsCompletedTotal: Number.isFinite(loaded.missionsCompletedTotal) ? loaded.missionsCompletedTotal : 0
          };
        }
      } catch {
        this.saveData = { ...DEFAULT_SAVE };
      }
      this.overlay.setReady(this.saveData.highScore);
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          zero_pair_sub_save: {
            ...this.saveData,
            highScore: Math.max(this.saveData.highScore, this.score),
            bestStreak: Math.max(this.saveData.bestStreak, this.bestStreak)
          }
        }),
        { intervalMs: 12e3 }
      );
    }
    persistProgress() {
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      this.saveData.bestStreak = Math.max(this.saveData.bestStreak, this.bestStreak);
      void saveState("zero_pair_sub_save", this.saveData);
    }
    createHudTexts() {
      for (let e = MAX_ELEV; e >= MIN_ELEV; e -= 5) {
        const txt = this.add.text(0, 0, e === 0 ? "0m" : e > 0 ? `+${e}` : `\u2212${Math.abs(e)}`, {
          fontFamily: '"Space Mono", monospace',
          fontSize: e === 0 ? "13px" : "11px",
          fontStyle: "bold",
          color: e === 0 ? "#67e8f9" : e > 0 ? "#6ee7b7" : "#93c5fd",
          stroke: "#021222",
          strokeThickness: 3
        }).setOrigin(1, 0.5).setDepth(22);
        txt.setData("elev", e);
        this.gaugeTicks.push(txt);
      }
      this.subDepthLabel = this.add.text(0, 0, "0m", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#031522"
      }).setOrigin(0.5, 0.5).setDepth(24);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0  |  STREAK 0x", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "14px",
        fontStyle: "bold",
        color: "#e6fbff",
        stroke: "#031222",
        strokeThickness: 3
      }).setOrigin(0, 0.5).setDepth(22);
      this.hudHullText = this.add.text(0, 0, "HULL \u25CF\u25CF\u25CF", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "14px",
        fontStyle: "bold",
        color: "#34d399",
        stroke: "#031222",
        strokeThickness: 3
      }).setOrigin(0, 0.5).setDepth(22);
      this.hudShieldText = this.add.text(0, 0, "SHIELD READY", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#fde68a",
        stroke: "#031222",
        strokeThickness: 3
      }).setOrigin(0, 0.5).setDepth(22);
      this.hudMissionCountText = this.add.text(0, 0, "MISSION 1/10", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        fontStyle: "bold",
        color: "#7dd3fc",
        stroke: "#031222",
        strokeThickness: 3
      }).setOrigin(1, 0.5).setDepth(22);
      this.missionBannerText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#021120",
        strokeThickness: 4,
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(23);
      this.missionSubText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "13px",
        color: "#a5f3fc",
        stroke: "#021120",
        strokeThickness: 3,
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(23);
      this.feedbackText = this.add.text(0, 0, "", {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: "18px",
        fontStyle: "bold",
        color: "#6ee7b7",
        stroke: "#021120",
        strokeThickness: 4,
        align: "center"
      }).setOrigin(0.5, 0.5).setDepth(25).setAlpha(0);
    }
    layoutScene(w, h) {
      this.viewW = Math.max(320, w);
      this.viewH = Math.max(240, h);
      const compact = this.viewH < 460 || this.viewW < 760;
      this.playTopY = compact ? 86 : 114;
      this.playBottomY = this.viewH - (compact ? 18 : 26);
      this.gaugeX = compact ? 46 : 58;
      this.playLeftX = this.gaugeX + (compact ? 26 : 34);
      this.subX = Math.max(this.playLeftX + 76, this.viewW * 0.24);
      const centerY = this.elevToY(0);
      this.bgOcean.setPosition(0, 0).setSize(this.viewW, this.viewH);
      const oceanScale = Math.max(this.viewH / 1024, this.viewW / 2048);
      this.bgOcean.setTileScale(oceanScale, oceanScale);
      this.bgOcean.tilePositionY = 512 - centerY / oceanScale;
      this.bgCanyon.setPosition(0, 0).setSize(this.viewW, this.viewH);
      const canyonScale = Math.max(this.viewH / 1024, 0.55);
      this.bgCanyon.setTileScale(canyonScale, canyonScale);
      this.bgCanyon.tilePositionY = 1024 - this.viewH / canyonScale;
      const playH = this.playBottomY - this.playTopY;
      const targetSubBodyH = import_phaser2.default.Math.Clamp(playH * 0.088, 34, 54);
      const subScale = targetSubBodyH / 110;
      this.subSprite.setScale(subScale);
      this.subSprite.setPosition(this.subX, this.elevToY(this.subElevation));
      this.surfaceLabel.setPosition(this.viewW - 18, centerY - 5);
      const topRowY = compact ? 18 : 24;
      const leftSafeX = compact ? 64 : 74;
      const rightSafeX = this.viewW - 134;
      this.hudScoreText.setFontSize(compact ? 12 : 14).setPosition(leftSafeX, topRowY);
      this.hudHullText.setFontSize(compact ? 12 : 14).setPosition(leftSafeX + (compact ? 185 : 230), topRowY);
      this.hudShieldText.setFontSize(compact ? 11 : 13).setPosition(leftSafeX + (compact ? 290 : 355), topRowY);
      this.hudMissionCountText.setFontSize(compact ? 12 : 13).setPosition(rightSafeX, topRowY);
      const bannerCenterX = (this.playLeftX + (this.viewW - 126)) * 0.5;
      this.missionBannerText.setFontSize(compact ? 14 : 18).setPosition(bannerCenterX, compact ? 47 : 62);
      this.missionSubText.setFontSize(compact ? 11 : 13).setPosition(bannerCenterX, compact ? 66 : 86);
      this.feedbackText.setFontSize(compact ? 14 : 18).setPosition(bannerCenterX, this.viewH - (compact ? 28 : 42));
      for (const tick of this.gaugeTicks) {
        const elev = tick.getData("elev");
        tick.setPosition(this.gaugeX - 8, this.elevToY(elev));
      }
    }
    elevToY(elev) {
      const t = (MAX_ELEV - elev) / (MAX_ELEV - MIN_ELEV);
      return this.playTopY + t * (this.playBottomY - this.playTopY);
    }
    yToElev(y) {
      const t = import_phaser2.default.Math.Clamp((y - this.playTopY) / Math.max(1, this.playBottomY - this.playTopY), 0, 1);
      return MAX_ELEV - t * (MAX_ELEV - MIN_ELEV);
    }
    startNewRun() {
      this.clearWorldEntities();
      this.screenState = "playing";
      this.isPaused = false;
      this.score = 0;
      this.lives = MAX_LIVES;
      this.shieldActive = true;
      this.streak = 0;
      this.bestStreak = 0;
      this.streakTowardShield = 0;
      this.sonarCooldown = 0;
      this.subElevation = 0;
      this.subVelElev = 0;
      this.subInvulnTimer = 0;
      this.subSpeedMult = 1;
      this.feedbackTimer = 0;
      this.mirrorHighlightTimer = 0;
      this.missions = buildExpeditionMissions();
      this.missionIndex = 0;
      this.currentMission = null;
      this.zeroPairLocked = false;
      this.missionSpawnTimer = 0.6;
      this.overlay.showPlaying();
      this.overlay.updateSonarButton(0);
      this.advanceToNextMission();
    }
    returnToTitle() {
      this.clearWorldEntities();
      this.screenState = "title";
      this.isPaused = false;
      this.currentMission = null;
      this.missionBannerText.setText("");
      this.missionSubText.setText("");
      this.overlay.showTitle(this.saveData.highScore);
    }
    clearWorldEntities() {
      for (const b of this.beacons) {
        b.sprite.destroy();
        b.badgeBg.destroy();
        b.badgeText.destroy();
        b.ring.destroy();
      }
      this.beacons = [];
      if (this.gateColumn) {
        this.gateColumn.graphics.destroy();
        for (const c of this.gateColumn.choices) {
          c.badgeText.destroy();
          c.markerSprite.destroy();
        }
        this.gateColumn = null;
      }
      for (const o of this.obstacles) o.sprite.destroy();
      this.obstacles = [];
      for (const t of this.treasures) {
        t.sprite.destroy();
        t.cloakRing.destroy();
        t.labelText.destroy();
      }
      this.treasures = [];
      for (const p of this.plumes) {
        p.graphics.destroy();
        p.label.destroy();
      }
      this.plumes = [];
      this.sonarWaves = [];
    }
    advanceToNextMission() {
      if (this.missionIndex >= this.missions.length) {
        this.endRun(true);
        return;
      }
      this.currentMission = this.missions[this.missionIndex];
      this.zeroPairLocked = false;
      this.missionBannerText.setText(this.currentMission.prompt);
      this.missionSubText.setText(this.currentMission.subPrompt);
      this.missionSpawnTimer = 1.1;
      this.spawnThermalPlume(this.viewW + 220);
      if (this.missionIndex % 2 === 0) {
        this.spawnCloakedTreasure(this.viewW + 170);
      } else {
        this.spawnObstacle(this.viewW + 160);
      }
    }
    spawnMissionEncounter() {
      if (!this.currentMission) return;
      const m = this.currentMission;
      if (m.kind === "zero-pair" && !this.zeroPairLocked && m.firstElevation !== void 0) {
        this.spawnBeacon(this.viewW + 120, m.firstElevation, formatElevation(m.firstElevation), true, true);
        return;
      }
      this.spawnGateColumn(this.viewW + 160, m);
    }
    spawnBeacon(x, elevation, label, isPrimary, isCorrect) {
      const texKey = elevation >= 0 ? "beacon_peak" : "beacon_vent";
      const y = this.elevToY(elevation);
      const sprite = this.add.image(x, y, texKey).setDepth(8).setScale(0.24);
      const ring = this.add.graphics().setDepth(7);
      const badgeBg = this.add.graphics().setDepth(13);
      const badgeText = this.add.text(x, y - 34, label, {
        fontFamily: '"Space Mono", monospace',
        fontSize: "15px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#021222",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5).setDepth(14);
      this.beacons.push({
        sprite,
        badgeBg,
        badgeText,
        ring,
        x,
        elevation,
        isPrimary,
        isCorrect,
        label,
        resolved: false
      });
    }
    spawnGateColumn(x, mission) {
      const graphics = this.add.graphics().setDepth(7);
      const choices = mission.choices.map((c) => {
        const y = this.elevToY(c.elevation);
        const texKey = c.elevation >= 0 ? "beacon_peak" : "beacon_vent";
        const markerSprite = this.add.image(x, y, texKey).setDepth(8).setScale(0.2);
        const badgeText = this.add.text(x, y - 30, c.label, {
          fontFamily: '"Space Mono", monospace',
          fontSize: "16px",
          fontStyle: "bold",
          color: "#ffffff",
          stroke: "#021324",
          strokeThickness: 4
        }).setOrigin(0.5, 0.5).setDepth(14);
        return {
          ...c,
          badgeText,
          markerSprite
        };
      });
      this.gateColumn = {
        x,
        mission,
        resolved: false,
        choices,
        graphics
      };
    }
    spawnObstacle(x) {
      const elev = import_phaser2.default.Math.Between(-24, 18);
      const safeElev = Math.abs(elev) < 3 ? -8 : elev;
      const sprite = this.add.image(x, this.elevToY(safeElev), "debris").setDepth(9).setScale(0.2);
      this.obstacles.push({
        sprite,
        x,
        elevation: safeElev,
        radius: 23,
        rotSpeed: import_phaser2.default.Math.FloatBetween(-0.7, 0.7),
        destroyed: false
      });
    }
    spawnCloakedTreasure(x) {
      const elev = import_phaser2.default.Math.Between(-24, -6);
      const y = this.elevToY(elev);
      const sprite = this.add.image(x, y, "treasure").setDepth(9).setScale(0.2).setAlpha(0.18);
      const cloakRing = this.add.graphics().setDepth(8);
      const labelText = this.add.text(x, y - 28, "SONAR?", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "11px",
        fontStyle: "bold",
        color: "#67e8f9",
        stroke: "#021222",
        strokeThickness: 3
      }).setOrigin(0.5, 0.5).setDepth(13);
      this.treasures.push({
        sprite,
        cloakRing,
        labelText,
        x,
        elevation: elev,
        revealed: false,
        collected: false
      });
    }
    spawnThermalPlume(x) {
      const topElevation = import_phaser2.default.Math.Between(-6, -2);
      const graphics = this.add.graphics().setDepth(6);
      const label = this.add.text(x, this.playBottomY - 12, "\u25B2 PLUME", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "10px",
        fontStyle: "bold",
        color: "#fdba74",
        stroke: "#021222",
        strokeThickness: 3
      }).setOrigin(0.5, 1).setDepth(7);
      this.plumes.push({
        x,
        width: 68,
        topElevation,
        phase: Math.random() * Math.PI * 2,
        graphics,
        label
      });
    }
    triggerSonar() {
      if (this.screenState !== "playing" || this.isPaused) return;
      if (this.sonarCooldown > 0.05) return;
      this.sonarCooldown = SONAR_COOLDOWN_SEC;
      this.overlay.updateSonarButton(this.sonarCooldown);
      soundManager.play("sonar", { volume: 0.85 });
      this.sonarWaves.push({
        x: this.subSprite.x,
        y: this.subSprite.y,
        radius: 24,
        maxRadius: Math.max(360, this.viewW * 0.42),
        alpha: 0.95
      });
      if (navigator.vibrate) {
        try {
          navigator.vibrate(18);
        } catch {
        }
      }
    }
    showFeedback(text, color) {
      this.feedbackText.setText(text).setColor(color).setAlpha(1);
      this.feedbackTimer = 2.6;
    }
    absorbOrDamageHull(reason) {
      if (this.subInvulnTimer > 0) return;
      this.subInvulnTimer = 1.4;
      this.streak = 0;
      this.streakTowardShield = 0;
      if (this.shieldActive) {
        this.shieldActive = false;
        soundManager.play("shield_hit", { volume: 0.85 });
        this.cameras.main.shake(180, 6e-3);
        this.showFeedback(`REINFORCED HULL ABSORBED HIT! ${reason}`, "#fde68a");
      } else {
        this.lives = Math.max(0, this.lives - 1);
        soundManager.play("hull_hit", { volume: 0.9 });
        this.cameras.main.shake(260, 0.011);
        this.subSprite.setTint(16733542).setTintMode(import_phaser2.default.TintModes.FILL);
        this.time.delayedCall(180, () => {
          if (this.subSprite && this.subSprite.active) {
            this.subSprite.clearTint().setTintMode(import_phaser2.default.TintModes.MULTIPLY);
          }
        });
        this.showFeedback(`HULL IMPACT! ${reason}`, "#fca5a5");
        if (this.lives <= 0) {
          this.endRun(false);
        }
      }
      if (navigator.vibrate) {
        try {
          navigator.vibrate(30);
        } catch {
        }
      }
    }
    endRun(victory) {
      this.screenState = victory ? "victory" : "gameover";
      this.saveData.missionsCompletedTotal += this.missionIndex;
      this.persistProgress();
      this.overlay.showEnd({
        victory,
        score: this.score,
        highScore: this.saveData.highScore,
        bestStreak: this.bestStreak,
        missionsDone: this.missionIndex,
        totalMissions: TOTAL_MISSIONS
      });
    }
    update(_time, deltaMs) {
      const dt = Math.min(deltaMs / 1e3, 0.05);
      if (!this.isPaused) {
        this.stepSimulation(dt);
      }
    }
    stepSimulation(dt) {
      this.elapsedTime += dt;
      const activeSpeed = this.screenState === "playing" ? this.scrollSpeed * this.subSpeedMult : 65;
      this.bgOcean.tilePositionX += activeSpeed * 0.24 * dt;
      this.bgCanyon.tilePositionX += activeSpeed * 0.62 * dt;
      if (this.screenState !== "playing") {
        this.subElevation = Math.sin(this.elapsedTime * 1.1) * 5.5;
        this.subSprite.setPosition(this.subX, this.elevToY(this.subElevation));
        this.subSprite.setRotation(Math.cos(this.elapsedTime * 1.1) * 0.06);
        this.drawWorldOverlay();
        this.drawSubShield();
        this.drawHud();
        return;
      }
      let elevInput = 0;
      let speedInput = 0;
      if (this.cursors?.up?.isDown || this.keyW?.isDown) elevInput += 1;
      if (this.cursors?.down?.isDown || this.keyS?.isDown) elevInput -= 1;
      if (this.cursors?.right?.isDown || this.keyD?.isDown) speedInput += 1;
      if (this.cursors?.left?.isDown || this.keyA?.isDown) speedInput -= 1;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const pad of pads) {
        if (!pad) continue;
        const axisY = pad.axes[1] ?? 0;
        const axisX = pad.axes[0] ?? 0;
        if (Math.abs(axisY) > 0.18) elevInput -= axisY;
        if (pad.buttons[12]?.pressed) elevInput += 1;
        if (pad.buttons[13]?.pressed) elevInput -= 1;
        if (Math.abs(axisX) > 0.18) speedInput += axisX;
        if (pad.buttons[0]?.pressed || pad.buttons[2]?.pressed || pad.buttons[5]?.pressed) {
          this.triggerSonar();
        }
        break;
      }
      if (this.pointerActive) {
        const diff = this.pointerTargetElev - this.subElevation;
        elevInput = import_phaser2.default.Math.Clamp(diff * 0.28, -1.25, 1.25);
      }
      const buoyancyAccel = 46;
      const drag = 3.2;
      this.subVelElev += elevInput * buoyancyAccel * dt;
      this.subVelElev -= this.subVelElev * drag * dt;
      let inPlume = false;
      for (const p of this.plumes) {
        const withinX = Math.abs(this.subSprite.x - p.x) < p.width * 0.55;
        const withinElev = this.subElevation <= p.topElevation + 2;
        if (withinX && withinElev) {
          inPlume = true;
          this.subVelElev += 36 * dt;
        }
      }
      if (inPlume) {
        this.plumeSoundTimer -= dt;
        if (this.plumeSoundTimer <= 0) {
          soundManager.play("plume", { volume: 0.48, minGapMs: 320 });
          this.plumeSoundTimer = 0.45;
        }
      }
      this.subElevation += this.subVelElev * dt;
      if (this.subElevation > MAX_ELEV) {
        this.subElevation = MAX_ELEV;
        this.subVelElev = Math.min(0, this.subVelElev);
      } else if (this.subElevation < MIN_ELEV) {
        this.subElevation = MIN_ELEV;
        this.subVelElev = Math.max(0, this.subVelElev);
      }
      const targetSpeedMult = import_phaser2.default.Math.Clamp(1 + speedInput * 0.38, 0.68, 1.42);
      this.subSpeedMult = import_phaser2.default.Math.Linear(this.subSpeedMult, targetSpeedMult, Math.min(1, dt * 6));
      const subY = this.elevToY(this.subElevation);
      this.subSprite.setPosition(this.subX, subY);
      const targetRot = import_phaser2.default.Math.Clamp(-this.subVelElev * 0.018, -0.28, 0.28);
      this.subSprite.setRotation(import_phaser2.default.Math.Linear(this.subSprite.rotation, targetRot, Math.min(1, dt * 10)));
      const aboveWater = this.subElevation > 0;
      if (aboveWater !== this.prevAboveWater) {
        soundManager.play("bubble", { volume: 0.55, jitter: 0.12 });
        this.prevAboveWater = aboveWater;
      }
      if (Math.abs(elevInput) > 0.25 && this.subElevation < 0) {
        this.bubbleTimer -= dt;
        if (this.bubbleTimer <= 0) {
          soundManager.play("bubble", { volume: 0.22, rate: 0.9 + Math.random() * 0.25, minGapMs: 260 });
          this.bubbleTimer = 0.34;
        }
      }
      if (this.subInvulnTimer > 0) {
        this.subInvulnTimer = Math.max(0, this.subInvulnTimer - dt);
        this.subSprite.setAlpha(Math.sin(this.elapsedTime * 28) > 0 ? 1 : 0.45);
      } else {
        this.subSprite.setAlpha(1);
      }
      if (this.sonarCooldown > 0) {
        this.sonarCooldown = Math.max(0, this.sonarCooldown - dt);
        this.overlay.updateSonarButton(this.sonarCooldown);
      }
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
        if (this.feedbackTimer < 0.5) {
          this.feedbackText.setAlpha(this.feedbackTimer * 2);
        }
      }
      if (this.mirrorHighlightTimer > 0) {
        this.mirrorHighlightTimer = Math.max(0, this.mirrorHighlightTimer - dt);
      }
      if (this.currentMission && !this.gateColumn && this.beacons.length === 0) {
        this.missionSpawnTimer -= dt;
        if (this.missionSpawnTimer <= 0) {
          this.spawnMissionEncounter();
        }
      }
      this.ambientTimer -= dt;
      if (this.ambientTimer <= 0) {
        this.ambientTimer = 3.8;
        if (this.obstacles.length < 2) {
          this.spawnObstacle(this.viewW + 100);
        }
      }
      this.updateBeacons(activeSpeed, dt);
      this.updateGateColumn(activeSpeed, dt);
      this.updateObstacles(activeSpeed, dt);
      this.updateTreasures(activeSpeed, dt);
      this.updatePlumes(activeSpeed, dt);
      this.updateSonarWaves(dt);
      this.drawWorldOverlay();
      this.drawSubShield();
      this.drawTouchGuide();
      this.drawHud();
    }
    updateBeacons(speed, dt) {
      for (let i = this.beacons.length - 1; i >= 0; i--) {
        const b = this.beacons[i];
        b.x -= speed * dt;
        const y = this.elevToY(b.elevation);
        const bob = Math.sin(this.elapsedTime * 3 + i) * 4;
        b.sprite.setPosition(b.x, y + bob);
        b.badgeText.setPosition(b.x, y + bob - 38);
        b.ring.clear();
        const pulse = 26 + Math.sin(this.elapsedTime * 5) * 4;
        b.ring.lineStyle(2.5, b.elevation >= 0 ? 3462041 : 3718648, 0.8);
        b.ring.strokeCircle(b.x, y + bob, pulse);
        b.badgeBg.clear();
        b.badgeBg.fillStyle(202795, 0.88);
        b.badgeBg.lineStyle(1.5, b.elevation >= 0 ? 3462041 : 3718648, 0.9);
        b.badgeBg.fillRoundedRect(b.x - 32, y + bob - 50, 64, 24, 6);
        b.badgeBg.strokeRoundedRect(b.x - 32, y + bob - 50, 64, 24, 6);
        if (!b.resolved) {
          const dist = import_phaser2.default.Math.Distance.Between(this.subSprite.x, this.subSprite.y, b.x, y);
          if (dist < 54) {
            b.resolved = true;
            this.onPrimaryBeaconSurveyed(b.elevation, true);
          } else if (b.x < this.subSprite.x - 65) {
            b.resolved = true;
            this.onPrimaryBeaconSurveyed(b.elevation, false);
          }
        }
        if (b.x < -90 || b.resolved && b.x < this.subSprite.x - 10) {
          b.sprite.destroy();
          b.badgeBg.destroy();
          b.badgeText.destroy();
          b.ring.destroy();
          this.beacons.splice(i, 1);
        }
      }
    }
    onPrimaryBeaconSurveyed(elev, directHit) {
      this.zeroPairLocked = true;
      soundManager.play("waypoint", { volume: 0.8 });
      if (directHit) {
        this.score += 100;
        this.showFeedback(`WAYPOINT ${formatElevation(elev)} SURVEYED (+100)! Now match its opposite!`, "#67e8f9");
      } else {
        this.score += 25;
        this.showFeedback(`REMOTE SCAN ${formatElevation(elev)} (+25)! Now fly to its opposite!`, "#7dd3fc");
      }
      if (this.currentMission) {
        this.missionBannerText.setText(`ZERO-PAIR LOCKED: Match the opposite of ${formatElevation(elev)}!`);
        this.missionSubText.setText(`Same distance (${Math.abs(elev)}m) on the opposite side of 0m`);
      }
      this.missionSpawnTimer = 0.7;
    }
    updateGateColumn(speed, dt) {
      const g = this.gateColumn;
      if (!g) return;
      g.x -= speed * dt;
      g.graphics.clear();
      const playH = this.playBottomY - this.playTopY;
      const gateHalfH = Math.max(28, playH * 0.088);
      g.graphics.lineStyle(2, 2282478, 0.35);
      g.graphics.lineBetween(g.x, this.playTopY, g.x, this.playBottomY);
      for (const c of g.choices) {
        const cy = this.elevToY(c.elevation);
        c.markerSprite.setPosition(g.x, cy);
        c.badgeText.setPosition(g.x, cy - gateHalfH - 12);
        const portalColor = g.resolved ? c.isCorrect ? 3462041 : 16281969 : 3718648;
        g.graphics.fillStyle(portalColor, 0.15);
        g.graphics.fillRoundedRect(g.x - 24, cy - gateHalfH, 48, gateHalfH * 2, 12);
        g.graphics.lineStyle(2.5, portalColor, 0.9);
        g.graphics.strokeRoundedRect(g.x - 24, cy - gateHalfH, 48, gateHalfH * 2, 12);
        g.graphics.fillStyle(202795, 0.92);
        g.graphics.lineStyle(1.5, portalColor, 0.95);
        g.graphics.fillRoundedRect(g.x - 36, cy - gateHalfH - 25, 72, 26, 7);
        g.graphics.strokeRoundedRect(g.x - 36, cy - gateHalfH - 25, 72, 26, 7);
      }
      if (!g.resolved && g.x <= this.subSprite.x + 12) {
        g.resolved = true;
        let bestChoice = g.choices[0];
        let bestDist = Infinity;
        for (const c of g.choices) {
          const dy = Math.abs(this.subSprite.y - this.elevToY(c.elevation));
          if (dy < bestDist) {
            bestDist = dy;
            bestChoice = c;
          }
        }
        const aligned = bestDist <= gateHalfH + 22;
        if (aligned && bestChoice.isCorrect) {
          this.streak += 1;
          this.bestStreak = Math.max(this.bestStreak, this.streak);
          this.streakTowardShield += 1;
          const pts = 250 + (this.streak - 1) * 50;
          this.score += pts;
          if (g.mission.kind === "zero-pair" && g.mission.firstElevation !== void 0) {
            this.sonarCooldown = 0;
            this.overlay.updateSonarButton(0);
            this.mirrorElevA = g.mission.firstElevation;
            this.mirrorElevB = -g.mission.firstElevation;
            this.mirrorHighlightTimer = 2.6;
            soundManager.play("zeropair", { volume: 0.9 });
            this.showFeedback(`ZERO-PAIR +${pts}! ${g.mission.explanation} \u2022 SONAR CHARGED!`, "#6ee7b7");
          } else {
            soundManager.play("waypoint", { volume: 0.9 });
            this.showFeedback(`SAFE PASSAGE +${pts}! ${g.mission.explanation}`, "#6ee7b7");
          }
          if (!this.shieldActive && this.streakTowardShield >= 2) {
            this.shieldActive = true;
            this.streakTowardShield = 0;
          }
          this.persistProgress();
        } else {
          this.absorbOrDamageHull(g.mission.explanation);
        }
        this.missionIndex += 1;
      }
      if (g.x < -120) {
        g.graphics.destroy();
        for (const c of g.choices) {
          c.badgeText.destroy();
          c.markerSprite.destroy();
        }
        this.gateColumn = null;
        if (this.screenState === "playing") {
          this.advanceToNextMission();
        }
      }
    }
    updateObstacles(speed, dt) {
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        o.x -= speed * 1.08 * dt;
        const y = this.elevToY(o.elevation);
        o.sprite.setPosition(o.x, y);
        o.sprite.rotation += o.rotSpeed * dt;
        if (!o.destroyed) {
          const dist = import_phaser2.default.Math.Distance.Between(this.subSprite.x, this.subSprite.y, o.x, y);
          if (dist < o.radius + 26) {
            o.destroyed = true;
            this.absorbOrDamageHull("Use Sonar Ping to clear boulders!");
          }
        }
        if (o.destroyed || o.x < -80) {
          o.sprite.destroy();
          this.obstacles.splice(i, 1);
        }
      }
    }
    updateTreasures(speed, dt) {
      for (let i = this.treasures.length - 1; i >= 0; i--) {
        const t = this.treasures[i];
        t.x -= speed * 0.92 * dt;
        const y = this.elevToY(t.elevation) + Math.sin(this.elapsedTime * 3.5 + i) * 5;
        t.sprite.setPosition(t.x, y);
        t.labelText.setPosition(t.x, y - 30);
        t.cloakRing.clear();
        if (!t.revealed) {
          const r = 18 + Math.sin(this.elapsedTime * 6) * 5;
          t.cloakRing.lineStyle(2, 3718648, 0.55);
          t.cloakRing.strokeCircle(t.x, y, r);
        } else {
          t.cloakRing.lineStyle(2.5, 16498468, 0.85);
          t.cloakRing.strokeCircle(t.x, y, 26 + Math.sin(this.elapsedTime * 7) * 3);
        }
        if (t.revealed && !t.collected) {
          const dist = import_phaser2.default.Math.Distance.Between(this.subSprite.x, this.subSprite.y, t.x, y);
          if (dist < 48) {
            t.collected = true;
            this.score += 200;
            if (!this.shieldActive) {
              this.shieldActive = true;
              this.showFeedback("DEEP-SEA RELIC +200 \u2022 REINFORCED HULL RECHARGED!", "#fde68a");
            } else {
              this.showFeedback("DEEP-SEA RELIC DISCOVERED +200!", "#fde68a");
            }
            soundManager.play("treasure", { volume: 0.85 });
            this.persistProgress();
          }
        }
        if (t.collected || t.x < -90) {
          t.sprite.destroy();
          t.cloakRing.destroy();
          t.labelText.destroy();
          this.treasures.splice(i, 1);
        }
      }
    }
    updatePlumes(speed, dt) {
      for (let i = this.plumes.length - 1; i >= 0; i--) {
        const p = this.plumes[i];
        p.x -= speed * 0.85 * dt;
        p.phase += dt * 4.5;
        const topY = this.elevToY(p.topElevation);
        const botY = this.playBottomY;
        p.label.setPosition(p.x, botY - 8);
        p.graphics.clear();
        p.graphics.fillStyle(16347926, 0.14);
        p.graphics.fillRect(p.x - p.width * 0.45, topY, p.width * 0.9, botY - topY);
        p.graphics.lineStyle(2, 16628340, 0.45);
        p.graphics.lineBetween(p.x - p.width * 0.42, topY, p.x - p.width * 0.42, botY);
        p.graphics.lineBetween(p.x + p.width * 0.42, topY, p.x + p.width * 0.42, botY);
        for (let b = 0; b < 6; b++) {
          const prog = (p.phase * 0.32 + b / 6) % 1;
          const by = botY - prog * (botY - topY);
          const bx = p.x + Math.sin(p.phase + b * 2.1) * (p.width * 0.28);
          p.graphics.fillStyle(16639626, 0.65 * (1 - prog * 0.5));
          p.graphics.fillCircle(bx, by, 3 + (1 - prog) * 3.5);
        }
        if (p.x < -100) {
          p.graphics.destroy();
          p.label.destroy();
          this.plumes.splice(i, 1);
        }
      }
    }
    updateSonarWaves(dt) {
      this.fxGfx.clear();
      for (let i = this.sonarWaves.length - 1; i >= 0; i--) {
        const w = this.sonarWaves[i];
        w.radius += 520 * dt;
        w.alpha = Math.max(0, 1 - w.radius / w.maxRadius);
        this.fxGfx.lineStyle(4, 2282478, w.alpha * 0.95);
        this.fxGfx.strokeCircle(w.x, w.y, w.radius);
        this.fxGfx.lineStyle(2, 7268279, w.alpha * 0.6);
        this.fxGfx.strokeCircle(w.x, w.y, Math.max(4, w.radius - 14));
        for (const o of this.obstacles) {
          if (o.destroyed) continue;
          const dist = import_phaser2.default.Math.Distance.Between(w.x, w.y, o.x, o.sprite.y);
          if (dist <= w.radius + o.radius) {
            o.destroyed = true;
            this.score += 50;
            this.showFeedback("SONAR CLEARED BOULDER +50!", "#67e8f9");
          }
        }
        for (const t of this.treasures) {
          if (t.revealed || t.collected) continue;
          const dist = import_phaser2.default.Math.Distance.Between(w.x, w.y, t.x, t.sprite.y);
          if (dist <= w.radius + 32) {
            t.revealed = true;
            t.sprite.setAlpha(1);
            t.labelText.setText("+200 RELIC").setColor("#fde68a");
            soundManager.play("treasure", { volume: 0.65, rate: 1.15 });
          }
        }
        if (w.radius >= w.maxRadius) {
          this.sonarWaves.splice(i, 1);
        }
      }
    }
    drawWorldOverlay() {
      const g = this.worldOverlayGfx;
      g.clear();
      for (const e of [20, 10, -10, -20]) {
        const y = this.elevToY(e);
        g.lineStyle(1, e > 0 ? 3462041 : 3718648, 0.14);
        g.lineBetween(this.playLeftX, y, this.viewW, y);
      }
      const zeroY = this.elevToY(0);
      g.lineStyle(3, 6809849, 0.85);
      g.beginPath();
      const step = 28;
      for (let x = this.playLeftX; x <= this.viewW + step; x += step) {
        const waveY = zeroY + Math.sin(x * 0.02 + this.elapsedTime * 3.2) * 3;
        if (x === this.playLeftX) g.moveTo(x, waveY);
        else g.lineTo(x, waveY);
      }
      g.strokePath();
      g.fillStyle(138035, 0.18);
      g.fillRect(this.playLeftX, zeroY, this.viewW - this.playLeftX, this.playBottomY - zeroY + 30);
    }
    drawSubShield() {
      const g = this.subShieldGfx;
      g.clear();
      if (!this.shieldActive) return;
      const pulse = 0.42 + Math.sin(this.elapsedTime * 4) * 0.15;
      g.lineStyle(2.5, 16639626, pulse);
      g.strokeEllipse(this.subSprite.x, this.subSprite.y, 114, 62);
      g.lineStyle(1.5, 6809849, pulse * 0.75);
      g.strokeEllipse(this.subSprite.x, this.subSprite.y, 122, 68);
    }
    drawTouchGuide() {
      const g = this.touchGuideGfx;
      g.clear();
      if (!this.pointerActive || this.screenState !== "playing") return;
      const ty = this.elevToY(this.pointerTargetElev);
      g.lineStyle(1.5, 6809849, 0.55);
      g.lineBetween(this.playLeftX, ty, this.subSprite.x - 40, ty);
      g.fillStyle(6809849, 0.75);
      g.fillCircle(this.subSprite.x - 40, ty, 4);
    }
    drawHud() {
      const g = this.hudGfx;
      g.clear();
      const compact = this.viewH < 460 || this.viewW < 760;
      const panelLeft = 8;
      const panelW = this.playLeftX - 12;
      g.fillStyle(202281, 0.84);
      g.lineStyle(1.5, 2282478, 0.5);
      g.fillRoundedRect(panelLeft, this.playTopY - 12, panelW, this.playBottomY - this.playTopY + 24, 12);
      g.strokeRoundedRect(panelLeft, this.playTopY - 12, panelW, this.playBottomY - this.playTopY + 24, 12);
      g.lineStyle(2, 3718648, 0.7);
      g.lineBetween(this.gaugeX, this.playTopY, this.gaugeX, this.playBottomY);
      for (let e = MIN_ELEV; e <= MAX_ELEV; e += 2) {
        const y = this.elevToY(e);
        const isMajor = e % 5 === 0;
        const isZero = e === 0;
        g.lineStyle(isZero ? 3 : isMajor ? 2 : 1, isZero ? 6809849 : e > 0 ? 3462041 : 6333946, isZero ? 1 : 0.7);
        g.lineBetween(this.gaugeX - (isZero ? 6 : isMajor ? 5 : 3), y, this.gaugeX + (isZero ? 14 : isMajor ? 8 : 4), y);
      }
      if (this.currentMission && this.screenState === "playing") {
        const refs = this.currentMission.referenceElevations;
        if (refs.length === 2) {
          const yA = this.elevToY(refs[0]);
          const yB = this.elevToY(refs[1]);
          g.lineStyle(4, 16498468, 0.85);
          g.lineBetween(this.gaugeX + 10, yA, this.gaugeX + 10, yB);
          g.fillStyle(16498468, 1);
          g.fillCircle(this.gaugeX + 10, yA, 5);
          g.fillCircle(this.gaugeX + 10, yB, 5);
        } else if (refs.length === 1 && refs[0] !== 0) {
          const yRef = this.elevToY(refs[0]);
          g.fillStyle(3462041, 1);
          g.fillCircle(this.gaugeX + 8, yRef, 5);
          g.lineStyle(2, 3462041, 0.65);
          g.lineBetween(this.gaugeX + 8, yRef, this.gaugeX + 8, this.elevToY(0));
        }
      }
      if (this.mirrorHighlightTimer > 0) {
        const yA = this.elevToY(this.mirrorElevA);
        const yB = this.elevToY(this.mirrorElevB);
        g.lineStyle(4, 7268279, Math.min(1, this.mirrorHighlightTimer));
        g.lineBetween(this.gaugeX + 12, yA, this.gaugeX + 12, yB);
        g.fillStyle(7268279, 1);
        g.fillCircle(this.gaugeX + 12, yA, 6);
        g.fillCircle(this.gaugeX + 12, yB, 6);
      }
      this.hudPointerGfx.clear();
      const subElevRounded = Math.round(this.subElevation);
      const subY = this.elevToY(this.subElevation);
      this.hudPointerGfx.fillStyle(2282478, 0.98);
      this.hudPointerGfx.lineStyle(1.5, 15531775, 0.9);
      this.hudPointerGfx.fillRoundedRect(panelLeft + 4, subY - 12, panelW - 8, 24, 6);
      this.hudPointerGfx.strokeRoundedRect(panelLeft + 4, subY - 12, panelW - 8, 24, 6);
      this.subDepthLabel.setPosition(panelLeft + panelW * 0.5, subY).setText(formatElevation(subElevRounded));
      const showHud = this.screenState === "playing";
      this.hudScoreText.setVisible(showHud);
      this.hudHullText.setVisible(showHud);
      this.hudShieldText.setVisible(showHud);
      this.hudMissionCountText.setVisible(showHud);
      this.missionBannerText.setVisible(showHud);
      this.missionSubText.setVisible(showHud);
      if (showHud) {
        const topPlateLeft = compact ? 58 : 66;
        const topPlateW = this.viewW - topPlateLeft - 122;
        g.fillStyle(202281, 0.82);
        g.lineStyle(1.5, 2282478, 0.45);
        g.fillRoundedRect(topPlateLeft, 6, Math.max(180, topPlateW), compact ? 26 : 34, 10);
        g.strokeRoundedRect(topPlateLeft, 6, Math.max(180, topPlateW), compact ? 26 : 34, 10);
        if (this.missionBannerText.text) {
          const availW = this.viewW - this.playLeftX - 138;
          const bannerW = Math.min(availW, 600);
          const bannerX = (this.playLeftX + (this.viewW - 126)) * 0.5 - bannerW * 0.5;
          const bannerY = compact ? 36 : 46;
          const bannerH = compact ? 42 : 54;
          g.fillStyle(269622, 0.88);
          g.lineStyle(1.5, 3718648, 0.72);
          g.fillRoundedRect(bannerX, bannerY, bannerW, bannerH, 10);
          g.strokeRoundedRect(bannerX, bannerY, bannerW, bannerH, 10);
        }
        this.hudScoreText.setText(`SCORE ${this.score}  |  STREAK ${this.streak}x`);
        const hearts = "\u25CF".repeat(this.lives) + "\u25CB".repeat(Math.max(0, MAX_LIVES - this.lives));
        this.hudHullText.setText(`HULL ${hearts}`).setColor(this.lives <= 1 ? "#f87171" : "#34d399");
        this.hudShieldText.setText(this.shieldActive ? "SHIELD READY" : "SHIELD DOWN").setColor(this.shieldActive ? "#fde68a" : "#94a3b8");
        this.hudMissionCountText.setText(`MISSION ${Math.min(this.missionIndex + 1, TOTAL_MISSIONS)}/${TOTAL_MISSIONS}`);
      }
    }
    getStateSnapshot() {
      return {
        screen: this.screenState,
        score: this.score,
        highScore: Math.max(this.saveData.highScore, this.score),
        lives: this.lives,
        shieldActive: this.shieldActive,
        streak: this.streak,
        bestStreak: this.bestStreak,
        missionIndex: this.missionIndex,
        totalMissions: TOTAL_MISSIONS,
        missionKind: this.currentMission?.kind ?? null,
        missionPrompt: this.currentMission?.prompt ?? "",
        sonarCooldown: Number(this.sonarCooldown.toFixed(2)),
        player: {
          x: Math.round(this.subSprite?.x ?? this.subX),
          y: Math.round(this.subSprite?.y ?? this.elevToY(0)),
          elevation: Math.round(this.subElevation),
          vy: Number(this.subVelElev.toFixed(2))
        }
      };
    }
    registerWindowGame() {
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
          scene.isPaused = true;
        },
        resume() {
          scene.isPaused = false;
        },
        startGame() {
          scene.startNewRun();
        },
        triggerSonar() {
          scene.triggerSonar();
        }
      };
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
  async function boot() {
    try {
      if (document.fonts && document.fonts.ready) {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1200))
        ]);
      }
    } catch {
    }
    const config = {
      type: import_phaser3.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#041322",
      scale: {
        mode: import_phaser3.default.Scale.RESIZE,
        autoCenter: import_phaser3.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: (game) => {
          enableTileSpriteHardwareRepeat(game);
          const canvas = game.canvas;
          if (canvas) {
            canvas.addEventListener("webglcontextlost", (e) => {
              e.preventDefault();
            });
          }
        }
      },
      scene: [BootScene, GameScene]
    };
    new import_phaser3.default.Game(config);
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWRtemhxdC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9vdFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmRNYW5hZ2VyLnRzIiwgIi4uL3NyYy9zY2VuZXMvR2FtZVNjZW5lLnRzIiwgIi4uL3NyYy9tYXRoL21pc3Npb25zLnRzIiwgIi4uL3NyYy91aS9vdmVybGF5LnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJvb3RTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Jvb3RTY2VuZSc7XG5pbXBvcnQgeyBHYW1lU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9HYW1lU2NlbmUnO1xuXG4vKipcbiAqIFBoYXNlciA0IFRpbGVTcHJpdGUgaGFyZHdhcmUtcmVwZWF0IHBhdGNoIHRvIHByZXZlbnQgMS0ycHggVVYgbWlwbWFwIHNlYW1zXG4gKiB3aGVuIHRyaWxpbmVhciBtaXBtYXBwaW5nIChMSU5FQVJfTUlQTUFQX0xJTkVBUikgaXMgZW5hYmxlZC5cbiAqL1xuZnVuY3Rpb24gZW5hYmxlVGlsZVNwcml0ZUhhcmR3YXJlUmVwZWF0KGdhbWU6IFBoYXNlci5HYW1lKTogdm9pZCB7XG4gIGNvbnN0IG5vZGVzID0gKGdhbWUucmVuZGVyZXIgYXMgYW55KT8ucmVuZGVyTm9kZXM7XG4gIGNvbnN0IHN1Ym1pdHRlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1N1Ym1pdHRlclRpbGVTcHJpdGUnKTtcbiAgY29uc3QgdGV4dHVyZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdUZXh0dXJlclRpbGVTcHJpdGUnKTtcbiAgaWYgKCFzdWJtaXR0ZXIgfHwgIXRleHR1cmVyIHx8IHRleHR1cmVyLl9od1JlcGVhdFBhdGNoZWQpIHJldHVybjtcbiAgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCA9IHRydWU7XG4gIGNvbnN0IG9yaWdSdW4gPSB0ZXh0dXJlci5ydW47XG4gIHRleHR1cmVyLnJ1biA9IGZ1bmN0aW9uICh0aGlzOiBhbnksIGN0eDogYW55LCBnbzogYW55LCBlbDogYW55KSB7XG4gICAgb3JpZ1J1bi5jYWxsKHRoaXMsIGN0eCwgZ28sIGVsKTtcbiAgICBjb25zdCBmID0gdGhpcy5mcmFtZTtcbiAgICBjb25zdCBnbFRleCA9IGY/LnNvdXJjZT8uZ2xUZXh0dXJlO1xuICAgIGNvbnN0IGh3UmVwZWF0ID1cbiAgICAgICFnby5pc0Nyb3BwZWQgJiZcbiAgICAgIGdsVGV4Py53cmFwUyA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZ2xUZXg/LndyYXBUID09PSBQaGFzZXIuVGV4dHVyZXMuV3JhcE1vZGUuUkVQRUFUICYmXG4gICAgICBmLnUwID09PSAwICYmXG4gICAgICBmLnYwID09PSAxICYmXG4gICAgICBmLnUxID09PSAxICYmXG4gICAgICBmLnYxID09PSAwO1xuICAgIHN1Ym1pdHRlci5fcmVuZGVyT3B0aW9ucy53cmFwRnJhbWUgPSAhaHdSZXBlYXQ7XG4gICAgaWYgKGh3UmVwZWF0KSB7XG4gICAgICBjb25zdCBxID0gdGhpcy51dk1hdHJpeC5xdWFkO1xuICAgICAgcVsxXSA9IDEgLSBxWzFdO1xuICAgICAgcVszXSA9IDEgLSBxWzNdO1xuICAgICAgcVs1XSA9IDEgLSBxWzVdO1xuICAgICAgcVs3XSA9IDEgLSBxWzddO1xuICAgIH1cbiAgfTtcbn1cblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgdHJ5IHtcbiAgICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICAgIGRvY3VtZW50LmZvbnRzLnJlYWR5LFxuICAgICAgICBuZXcgUHJvbWlzZSgocmVzb2x2ZSkgPT4gc2V0VGltZW91dChyZXNvbHZlLCAxMjAwKSksXG4gICAgICBdKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIHByb2NlZWQgd2l0aCBmYWxsYmFjayBmb250cyBpZiBmb250IGxvYWRpbmcgZmFpbHNcbiAgfVxuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNDEzMjInLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgY2FsbGJhY2tzOiB7XG4gICAgICBwb3N0Qm9vdDogKGdhbWU6IFBoYXNlci5HYW1lKSA9PiB7XG4gICAgICAgIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lKTtcbiAgICAgICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgICAgIGlmIChjYW52YXMpIHtcbiAgICAgICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgfSxcbiAgICBzY2VuZTogW0Jvb3RTY2VuZSwgR2FtZVNjZW5lXSxcbiAgfTtcblxuICBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgc291bmRNYW5hZ2VyIH0gZnJvbSAnLi4vYXVkaW8vc291bmRNYW5hZ2VyJztcblxuZXhwb3J0IGNsYXNzIEJvb3RTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQm9vdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZ19vY2VhbicsICdhc3NldHMvYmFja2dyb3VuZHMvb2NlYW5fc2t5X2JhY2tkcm9wLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmdfY2FueW9uJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9jYW55b25fcGFyYWxsYXgucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdWJtYXJpbmUnLCAnYXNzZXRzL3Nwcml0ZXMvc3VibWFyaW5lLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmVhY29uX3BlYWsnLCAnYXNzZXRzL3Nwcml0ZXMvYmVhY29uX3BlYWsucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiZWFjb25fdmVudCcsICdhc3NldHMvc3ByaXRlcy9iZWFjb25fdmVudC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3RyZWFzdXJlJywgJ2Fzc2V0cy9zcHJpdGVzL3RyZWFzdXJlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZGVicmlzJywgJ2Fzc2V0cy9zcHJpdGVzL2RlYnJpcy5wbmcnKTtcblxuICAgIC8vIFN0YXJ0IHByZWxvYWRpbmcgYXVkaW8gaW4gcGFyYWxsZWxcbiAgICB2b2lkIHNvdW5kTWFuYWdlci5wcmVsb2FkKCk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gR2VuZXJhdGUgY3Jpc3Agc29mdCByYWRpYWwgZ2xvdyBwYXJ0aWNsZSB0ZXh0dXJlIG9uY2UgKHBlcnNpc3RzIGFjcm9zcyByZXN0YXJ0cylcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdmeF9wYXJ0aWNsZScpKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnZnhfcGFydGljbGUnLCAzMiwgMzIpO1xuICAgICAgaWYgKHRleCkge1xuICAgICAgICBjb25zdCBjdHggPSB0ZXguZ2V0Q29udGV4dCgpO1xuICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDE2LCAxNiwgMiwgMTYsIDE2LCAxNSk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwgMjU1LCAyNTUsIDEpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNDUsICdyZ2JhKDE0MCwgMjQ1LCAyNTUsIDAuOCknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMCwgMTgwLCAyMjAsIDApJyk7XG4gICAgICAgIGN0eC5maWxsU3R5bGUgPSBncmFkO1xuICAgICAgICBjdHguZmlsbFJlY3QoMCwgMCwgMzIsIDMyKTtcbiAgICAgICAgdGV4LnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnNjZW5lLnN0YXJ0KCdHYW1lU2NlbmUnKTtcbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAnc29uYXInXG4gIHwgJ2J1YmJsZSdcbiAgfCAnd2F5cG9pbnQnXG4gIHwgJ3plcm9wYWlyJ1xuICB8ICd0cmVhc3VyZSdcbiAgfCAncGx1bWUnXG4gIHwgJ2h1bGxfaGl0J1xuICB8ICdzaGllbGRfaGl0J1xuICB8ICd1aV9jbGljayc7XG5cbmNsYXNzIFNvdW5kTWFuYWdlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC40MixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnemVyb19wYWlyX3N1Yl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDU1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fZGVlcF9zZWEubXAzJyxcbiAgICAgIHNvbmFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9zb25hci53YXYnLFxuICAgICAgYnViYmxlOiAnYXNzZXRzL2F1ZGlvL3NmeF9idWJibGUud2F2JyxcbiAgICAgIHdheXBvaW50OiAnYXNzZXRzL2F1ZGlvL3NmeF93YXlwb2ludC53YXYnLFxuICAgICAgemVyb3BhaXI6ICdhc3NldHMvYXVkaW8vc2Z4X3plcm9wYWlyLndhdicsXG4gICAgICB0cmVhc3VyZTogJ2Fzc2V0cy9hdWRpby9zZnhfdHJlYXN1cmUud2F2JyxcbiAgICAgIHBsdW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9wbHVtZS53YXYnLFxuICAgICAgaHVsbF9oaXQ6ICdhc3NldHMvYXVkaW8vc2Z4X2h1bGxfaGl0LndhdicsXG4gICAgICBzaGllbGRfaGl0OiAnYXNzZXRzL2F1ZGlvL3NmeF9zaGllbGRfaGl0LndhdicsXG4gICAgICB1aV9jbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdWlfY2xpY2sud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjQyLCBmYWRlTXM6IDkwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwbGF5KGtleTogU2Z4S2V5LCBvcHRzPzogeyB2b2x1bWU/OiBudW1iZXI7IHJhdGU/OiBudW1iZXI7IGppdHRlcj86IG51bWJlcjsgbWluR2FwTXM/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBzb3VuZE1hbmFnZXIgPSBuZXcgU291bmRNYW5hZ2VyKCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIEdhdGVDaG9pY2UsXG4gIE1hdGhNaXNzaW9uLFxuICBTYXZlRGF0YSxcbiAgU2NyZWVuU3RhdGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxufSBmcm9tICcuLi90eXBlcyc7XG5pbXBvcnQgeyBidWlsZEV4cGVkaXRpb25NaXNzaW9ucywgZm9ybWF0RWxldmF0aW9uLCBUT1RBTF9NSVNTSU9OUyB9IGZyb20gJy4uL21hdGgvbWlzc2lvbnMnO1xuaW1wb3J0IHsgc291bmRNYW5hZ2VyIH0gZnJvbSAnLi4vYXVkaW8vc291bmRNYW5hZ2VyJztcbmltcG9ydCB7IFVpT3ZlcmxheSB9IGZyb20gJy4uL3VpL292ZXJsYXknO1xuXG5jb25zdCBNSU5fRUxFViA9IC0zMDtcbmNvbnN0IE1BWF9FTEVWID0gMzA7XG5jb25zdCBTT05BUl9DT09MRE9XTl9TRUMgPSA1LjA7XG5jb25zdCBNQVhfTElWRVMgPSAzO1xuXG5jb25zdCBERUZBVUxUX1NBVkU6IFNhdmVEYXRhID0ge1xuICBzY2hlbWFWZXJzaW9uOiAxLFxuICBoaWdoU2NvcmU6IDAsXG4gIGJlc3RTdHJlYWs6IDAsXG4gIG1pc3Npb25zQ29tcGxldGVkVG90YWw6IDAsXG59O1xuXG5pbnRlcmZhY2UgQWN0aXZlQmVhY29uIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGJhZGdlQmc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgYmFkZ2VUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcmluZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICB4OiBudW1iZXI7XG4gIGVsZXZhdGlvbjogbnVtYmVyO1xuICBpc1ByaW1hcnk6IGJvb2xlYW47XG4gIGlzQ29ycmVjdDogYm9vbGVhbjtcbiAgbGFiZWw6IHN0cmluZztcbiAgcmVzb2x2ZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBBY3RpdmVHYXRlQ29sdW1uIHtcbiAgeDogbnVtYmVyO1xuICBtaXNzaW9uOiBNYXRoTWlzc2lvbjtcbiAgcmVzb2x2ZWQ6IGJvb2xlYW47XG4gIGNob2ljZXM6IEFycmF5PEdhdGVDaG9pY2UgJiB7XG4gICAgYmFkZ2VUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgICBtYXJrZXJTcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgfT47XG4gIGdyYXBoaWNzOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG59XG5cbmludGVyZmFjZSBBY3RpdmVPYnN0YWNsZSB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICB4OiBudW1iZXI7XG4gIGVsZXZhdGlvbjogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgcm90U3BlZWQ6IG51bWJlcjtcbiAgZGVzdHJveWVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQWN0aXZlVHJlYXN1cmUge1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgY2xvYWtSaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIGxhYmVsVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHg6IG51bWJlcjtcbiAgZWxldmF0aW9uOiBudW1iZXI7XG4gIHJldmVhbGVkOiBib29sZWFuO1xuICBjb2xsZWN0ZWQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBBY3RpdmVQbHVtZSB7XG4gIHg6IG51bWJlcjtcbiAgd2lkdGg6IG51bWJlcjtcbiAgdG9wRWxldmF0aW9uOiBudW1iZXI7IC8vIHJpc2VzIGZyb20gLTMwIHVwIHRvIHRvcEVsZXZhdGlvblxuICBwaGFzZTogbnVtYmVyO1xuICBncmFwaGljczogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG59XG5cbmludGVyZmFjZSBTb25hcldhdmUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgcmFkaXVzOiBudW1iZXI7XG4gIG1heFJhZGl1czogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBvdmVybGF5ITogVWlPdmVybGF5O1xuICBwcml2YXRlIHNhdmVEYXRhOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gTGF5b3V0IGRpbWVuc2lvbnMgKHVwZGF0ZWQgb24gY3JlYXRlICsgcmVzaXplKVxuICBwcml2YXRlIHZpZXdXID0gMTI4MDtcbiAgcHJpdmF0ZSB2aWV3SCA9IDcyMDtcbiAgcHJpdmF0ZSBwbGF5VG9wWSA9IDk2O1xuICBwcml2YXRlIHBsYXlCb3R0b21ZID0gNjk2O1xuICBwcml2YXRlIHBsYXlMZWZ0WCA9IDk0O1xuICBwcml2YXRlIGdhdWdlWCA9IDQ4O1xuICBwcml2YXRlIHN1YlggPSAyODA7XG5cbiAgLy8gQmFja2dyb3VuZCBsYXllcnNcbiAgcHJpdmF0ZSBiZ09jZWFuITogUGhhc2VyLkdhbWVPYmplY3RzLlRpbGVTcHJpdGU7XG4gIHByaXZhdGUgYmdDYW55b24hOiBQaGFzZXIuR2FtZU9iamVjdHMuVGlsZVNwcml0ZTtcbiAgcHJpdmF0ZSB3b3JsZE92ZXJsYXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3VyZmFjZUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gU3VibWFyaW5lXG4gIHByaXZhdGUgc3ViU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHN1YlNoaWVsZEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzdWJFbGV2YXRpb24gPSAwOyAvLyBpbiBtZXRlcnMgKC0zMCB0byArMzApXG4gIHByaXZhdGUgc3ViVmVsRWxldiA9IDA7ICAgLy8gbWV0ZXJzIHBlciBzZWNvbmRcbiAgcHJpdmF0ZSBzdWJJbnZ1bG5UaW1lciA9IDA7XG4gIHByaXZhdGUgc3ViU3BlZWRNdWx0ID0gMS4wO1xuICBwcml2YXRlIHByZXZBYm92ZVdhdGVyID0gZmFsc2U7XG5cbiAgLy8gSW5wdXRcbiAgcHJpdmF0ZSBjdXJzb3JzITogUGhhc2VyLlR5cGVzLklucHV0LktleWJvYXJkLkN1cnNvcktleXM7XG4gIHByaXZhdGUga2V5VyE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5UyE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5QSE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5RCE6IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5U3BhY2UhOiBQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5O1xuICBwcml2YXRlIHBvaW50ZXJBY3RpdmUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBwb2ludGVyVGFyZ2V0RWxldiA9IDA7XG4gIHByaXZhdGUgdG91Y2hHdWlkZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuU3RhdGU6IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBsaXZlcyA9IE1BWF9MSVZFUztcbiAgcHJpdmF0ZSBzaGllbGRBY3RpdmUgPSB0cnVlO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgYmVzdFN0cmVhayA9IDA7XG4gIHByaXZhdGUgc3RyZWFrVG93YXJkU2hpZWxkID0gMDtcbiAgcHJpdmF0ZSBzb25hckNvb2xkb3duID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkVGltZSA9IDA7XG4gIHByaXZhdGUgc2Nyb2xsU3BlZWQgPSAxNjU7IC8vIHB4L3NlY1xuXG4gIC8vIE1pc3Npb25zXG4gIHByaXZhdGUgbWlzc2lvbnM6IE1hdGhNaXNzaW9uW10gPSBbXTtcbiAgcHJpdmF0ZSBtaXNzaW9uSW5kZXggPSAwO1xuICBwcml2YXRlIGN1cnJlbnRNaXNzaW9uOiBNYXRoTWlzc2lvbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHplcm9QYWlyTG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbWlzc2lvblNwYXduVGltZXIgPSAwO1xuXG4gIC8vIEFjdGl2ZSB3b3JsZCBlbnRpdGllc1xuICBwcml2YXRlIGJlYWNvbnM6IEFjdGl2ZUJlYWNvbltdID0gW107XG4gIHByaXZhdGUgZ2F0ZUNvbHVtbjogQWN0aXZlR2F0ZUNvbHVtbiB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIG9ic3RhY2xlczogQWN0aXZlT2JzdGFjbGVbXSA9IFtdO1xuICBwcml2YXRlIHRyZWFzdXJlczogQWN0aXZlVHJlYXN1cmVbXSA9IFtdO1xuICBwcml2YXRlIHBsdW1lczogQWN0aXZlUGx1bWVbXSA9IFtdO1xuICBwcml2YXRlIHNvbmFyV2F2ZXM6IFNvbmFyV2F2ZVtdID0gW107XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYW1iaWVudFRpbWVyID0gMDtcbiAgcHJpdmF0ZSBidWJibGVUaW1lciA9IDA7XG4gIHByaXZhdGUgcGx1bWVTb3VuZFRpbWVyID0gMDtcblxuICAvLyBDYW52YXMgSFVEIChEZXB0aCBHYXVnZSArIFRvcCBCYXIgKyBNaXNzaW9uIEJhbm5lcilcbiAgcHJpdmF0ZSBodWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaHVkUG9pbnRlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBnYXVnZVRpY2tzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgc3ViRGVwdGhMYWJlbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFNjb3JlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZEh1bGxUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU2hpZWxkVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZE1pc3Npb25Db3VudFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBtaXNzaW9uQmFubmVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIG1pc3Npb25TdWJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZmVlZGJhY2tUaW1lciA9IDA7XG4gIHByaXZhdGUgbWlycm9ySGlnaGxpZ2h0VGltZXIgPSAwO1xuICBwcml2YXRlIG1pcnJvckVsZXZBID0gMDtcbiAgcHJpdmF0ZSBtaXJyb3JFbGV2QiA9IDA7XG5cbiAgcHJpdmF0ZSBib3VuZFJlc2l6ZUhhbmRsZXIhOiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdHYW1lU2NlbmUnIH0pO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIFJlc2V0IHBlci1ydW4gc3RhdGUgY2xlYW5seVxuICAgIHRoaXMuc2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICAgIHRoaXMuaXNQYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLmJlYWNvbnMgPSBbXTtcbiAgICB0aGlzLmdhdGVDb2x1bW4gPSBudWxsO1xuICAgIHRoaXMub2JzdGFjbGVzID0gW107XG4gICAgdGhpcy50cmVhc3VyZXMgPSBbXTtcbiAgICB0aGlzLnBsdW1lcyA9IFtdO1xuICAgIHRoaXMuc29uYXJXYXZlcyA9IFtdO1xuICAgIHRoaXMuZ2F1Z2VUaWNrcyA9IFtdO1xuICAgIHRoaXMuc3ViRWxldmF0aW9uID0gMDtcbiAgICB0aGlzLnN1YlZlbEVsZXYgPSAwO1xuICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMucG9pbnRlclRhcmdldEVsZXYgPSAwO1xuICAgIHRoaXMuZWxhcHNlZFRpbWUgPSAwO1xuXG4gICAgdGhpcy52aWV3VyA9IHRoaXMuc2NhbGUud2lkdGggfHwgd2luZG93LmlubmVyV2lkdGg7XG4gICAgdGhpcy52aWV3SCA9IHRoaXMuc2NhbGUuaGVpZ2h0IHx8IHdpbmRvdy5pbm5lckhlaWdodDtcblxuICAgIC8vIDEuIEJhY2tncm91bmQgcGFyYWxsYXggbGF5ZXJzXG4gICAgdGhpcy5iZ09jZWFuID0gdGhpcy5hZGQudGlsZVNwcml0ZSgwLCAwLCB0aGlzLnZpZXdXLCB0aGlzLnZpZXdILCAnYmdfb2NlYW4nKS5zZXRPcmlnaW4oMCwgMCkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5iZ0NhbnlvbiA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgdGhpcy52aWV3VywgdGhpcy52aWV3SCwgJ2JnX2NhbnlvbicpLnNldE9yaWdpbigwLCAwKS5zZXREZXB0aCgxKS5zZXRBbHBoYSgwLjg4KTtcblxuICAgIC8vIDIuIFdvcmxkIGdyaWRsaW5lcywgMG0gc2VhIGxldmVsIHdhdmUsIGFuZCBhdG1vc3BoZXJpYyBvdmVybGF5c1xuICAgIHRoaXMud29ybGRPdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLnN1cmZhY2VMYWJlbCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJzBtIFNFQSBMRVZFTCcsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2E1ZjNmYycsXG4gICAgICBzdHJva2U6ICcjMDIxMzI0JyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICB9KS5zZXRPcmlnaW4oMSwgMSkuc2V0RGVwdGgoMykuc2V0QWxwaGEoMC44NSk7XG5cbiAgICAvLyAzLiBGWCBsYXllciAoc29uYXIgd2F2ZXMsIHBhcnRpY2xlcywgc3BsYXNoKVxuICAgIHRoaXMuZnhHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEyKTtcbiAgICB0aGlzLnRvdWNoR3VpZGVHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDExKTtcblxuICAgIC8vIDQuIFN1Ym1hcmluZSAmIFJlaW5mb3JjZWQgSHVsbCBTaGllbGQgYXVyYSAob3JpZ2luIGNlbnRlcmVkIG9uIGNvcmUgaHVsbCBib2R5IGluIDUxMngyNTYgdGV4dHVyZSlcbiAgICB0aGlzLnN1YlNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHRoaXMuc3ViWCwgdGhpcy5lbGV2VG9ZKDApLCAnc3VibWFyaW5lJylcbiAgICAgIC5zZXRPcmlnaW4oMjY4IC8gNTEyLCAxNjggLyAyNTYpXG4gICAgICAuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMuc3ViU2hpZWxkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMSk7XG5cbiAgICAvLyA1LiBDYW52YXMgSFVEIChWZXJ0aWNhbCBOdW1iZXItTGluZSBEZXB0aCBHYXVnZSArIFRvcCBUZWxlbWV0cnkgKyBNaXNzaW9uIEJhbm5lcilcbiAgICB0aGlzLmh1ZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuICAgIHRoaXMuaHVkUG9pbnRlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjMpO1xuICAgIHRoaXMuY3JlYXRlSHVkVGV4dHMoKTtcblxuICAgIC8vIDYuIEtleWJvYXJkICYgUG9pbnRlciBJbnB1dFxuICAgIGlmICh0aGlzLmlucHV0LmtleWJvYXJkKSB7XG4gICAgICB0aGlzLmN1cnNvcnMgPSB0aGlzLmlucHV0LmtleWJvYXJkLmNyZWF0ZUN1cnNvcktleXMoKTtcbiAgICAgIHRoaXMua2V5VyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5XKTtcbiAgICAgIHRoaXMua2V5UyA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5TKTtcbiAgICAgIHRoaXMua2V5QSA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5BKTtcbiAgICAgIHRoaXMua2V5RCA9IHRoaXMuaW5wdXQua2V5Ym9hcmQuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKTtcbiAgICAgIHRoaXMua2V5U3BhY2UgPSB0aGlzLmlucHV0LmtleWJvYXJkLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICAgICAgdGhpcy5rZXlTcGFjZS5vbignZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc1BhdXNlZCkge1xuICAgICAgICAgIHNvdW5kTWFuYWdlci51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMudHJpZ2dlclNvbmFyKCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHB0cjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgfHwgdGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgICAgc291bmRNYW5hZ2VyLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnBvaW50ZXJBY3RpdmUgPSB0cnVlO1xuICAgICAgdGhpcy5wb2ludGVyVGFyZ2V0RWxldiA9IHRoaXMueVRvRWxldihwdHIueSk7XG4gICAgfSk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocHRyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLnBvaW50ZXJBY3RpdmUgfHwgdGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNQYXVzZWQpIHJldHVybjtcbiAgICAgIHRoaXMucG9pbnRlclRhcmdldEVsZXYgPSB0aGlzLnlUb0VsZXYocHRyLnkpO1xuICAgIH0pO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsICgpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlckFjdGl2ZSA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gNy4gTGF5b3V0IGluaXRpYWxseSAmIGxpc3RlbiBmb3IgcmVzaXplXG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICB0aGlzLmJvdW5kUmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemVIYW5kbGVyKTtcbiAgICAgIGlmICh0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUpIHtcbiAgICAgICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlKCk7XG4gICAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IG51bGw7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyA4LiBXaXJlIEhUTUwgT3ZlcmxheVxuICAgIHRoaXMub3ZlcmxheSA9IG5ldyBVaU92ZXJsYXkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydE5ld1J1bigpLFxuICAgICAgb25SZXN0YXJ0OiAoKSA9PiB0aGlzLnN0YXJ0TmV3UnVuKCksXG4gICAgICBvbk1haW5NZW51OiAoKSA9PiB0aGlzLnJldHVyblRvVGl0bGUoKSxcbiAgICAgIG9uU29uYXI6ICgpID0+IHRoaXMudHJpZ2dlclNvbmFyKCksXG4gICAgICBvblBhdXNlQ2hhbmdlOiAocGF1c2VkKSA9PiB7XG4gICAgICAgIHRoaXMuaXNQYXVzZWQgPSBwYXVzZWQ7XG4gICAgICB9LFxuICAgIH0pO1xuXG4gICAgLy8gOS4gSHlkcmF0ZSBzYXZlZCBoaWdoIHNjb3JlXG4gICAgdm9pZCB0aGlzLmh5ZHJhdGVTYXZlKCk7XG5cbiAgICAvLyAxMC4gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlXG4gICAgdGhpcy5yZWdpc3RlcldpbmRvd0dhbWUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGxvYWRlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ3plcm9fcGFpcl9zdWJfc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gICAgICBpZiAobG9hZGVkICYmIHR5cGVvZiBsb2FkZWQgPT09ICdvYmplY3QnKSB7XG4gICAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShsb2FkZWQuaGlnaFNjb3JlKSA/IGxvYWRlZC5oaWdoU2NvcmUhIDogMCxcbiAgICAgICAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLmJlc3RTdHJlYWspID8gbG9hZGVkLmJlc3RTdHJlYWshIDogMCxcbiAgICAgICAgICBtaXNzaW9uc0NvbXBsZXRlZFRvdGFsOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkLm1pc3Npb25zQ29tcGxldGVkVG90YWwpXG4gICAgICAgICAgICA/IGxvYWRlZC5taXNzaW9uc0NvbXBsZXRlZFRvdGFsIVxuICAgICAgICAgICAgOiAwLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gICAgfVxuICAgIHRoaXMub3ZlcmxheS5zZXRSZWFkeSh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSk7XG5cbiAgICB0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUgPSByZWdpc3RlckF1dG9TYXZlKFxuICAgICAgKCkgPT4gKHtcbiAgICAgICAgemVyb19wYWlyX3N1Yl9zYXZlOiB7XG4gICAgICAgICAgLi4udGhpcy5zYXZlRGF0YSxcbiAgICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlLCB0aGlzLnNjb3JlKSxcbiAgICAgICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmJlc3RTdHJlYWssIHRoaXMuYmVzdFN0cmVhayksXG4gICAgICAgIH0sXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfSxcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBwZXJzaXN0UHJvZ3Jlc3MoKTogdm9pZCB7XG4gICAgdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSwgdGhpcy5zY29yZSk7XG4gICAgdGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrLCB0aGlzLmJlc3RTdHJlYWspO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCd6ZXJvX3BhaXJfc3ViX3NhdmUnLCB0aGlzLnNhdmVEYXRhKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlSHVkVGV4dHMoKTogdm9pZCB7XG4gICAgLy8gVmVydGljYWwgbnVtYmVyLWxpbmUgdGljayBsYWJlbHMgKCszMCBkb3duIHRvIC0zMCBldmVyeSA1bSlcbiAgICBmb3IgKGxldCBlID0gTUFYX0VMRVY7IGUgPj0gTUlOX0VMRVY7IGUgLT0gNSkge1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCBlID09PSAwID8gJzBtJyA6IGUgPiAwID8gYCske2V9YCA6IGBcdTIyMTIke01hdGguYWJzKGUpfWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogZSA9PT0gMCA/ICcxM3B4JyA6ICcxMXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBlID09PSAwID8gJyM2N2U4ZjknIDogZSA+IDAgPyAnIzZlZTdiNycgOiAnIzkzYzVmZCcsXG4gICAgICAgIHN0cm9rZTogJyMwMjEyMjInLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICB9KS5zZXRPcmlnaW4oMSwgMC41KS5zZXREZXB0aCgyMik7XG4gICAgICB0eHQuc2V0RGF0YSgnZWxldicsIGUpO1xuICAgICAgdGhpcy5nYXVnZVRpY2tzLnB1c2godHh0KTtcbiAgICB9XG5cbiAgICAvLyBMaXZlIHN1Ym1hcmluZSBlbGV2YXRpb24gcmVhZG91dCBiYWRnZSBvbiB0aGUgZGVwdGggZ2F1Z2VcbiAgICB0aGlzLnN1YkRlcHRoTGFiZWwgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICcwbScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIlNwYWNlIE1vbm9cIiwgbW9ub3NwYWNlJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnIzAzMTUyMicsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgyNCk7XG5cbiAgICAvLyBUb3AgdGVsZW1ldHJ5IHN0cmlwXG4gICAgdGhpcy5odWRTY29yZVRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdTQ09SRSAwICB8ICBTVFJFQUsgMHgnLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNlNmZiZmYnLFxuICAgICAgc3Ryb2tlOiAnIzAzMTIyMicsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfSkuc2V0T3JpZ2luKDAsIDAuNSkuc2V0RGVwdGgoMjIpO1xuXG4gICAgdGhpcy5odWRIdWxsVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ0hVTEwgXHUyNUNGXHUyNUNGXHUyNUNGJywge1xuICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgIHN0cm9rZTogJyMwMzEyMjInLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgIH0pLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDIyKTtcblxuICAgIHRoaXMuaHVkU2hpZWxkVGV4dCA9IHRoaXMuYWRkLnRleHQoMCwgMCwgJ1NISUVMRCBSRUFEWScsIHtcbiAgICAgIGZvbnRGYW1pbHk6ICdcIkNoYWtyYSBQZXRjaFwiLCBzYW5zLXNlcmlmJyxcbiAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgIGNvbG9yOiAnI2ZkZTY4YScsXG4gICAgICBzdHJva2U6ICcjMDMxMjIyJyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICB9KS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCgyMik7XG5cbiAgICB0aGlzLmh1ZE1pc3Npb25Db3VudFRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICdNSVNTSU9OIDEvMTAnLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyM3ZGQzZmMnLFxuICAgICAgc3Ryb2tlOiAnIzAzMTIyMicsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfSkuc2V0T3JpZ2luKDEsIDAuNSkuc2V0RGVwdGgoMjIpO1xuXG4gICAgLy8gQ2VudGVyIE1pc3Npb24gUHJvbXB0IEJhbm5lclxuICAgIHRoaXMubWlzc2lvbkJhbm5lclRleHQgPSB0aGlzLmFkZC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJDaGFrcmEgUGV0Y2hcIiwgc2Fucy1zZXJpZicsXG4gICAgICBmb250U2l6ZTogJzE4cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgc3Ryb2tlOiAnIzAyMTEyMCcsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgyMyk7XG5cbiAgICB0aGlzLm1pc3Npb25TdWJUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnJywge1xuICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgIGNvbG9yOiAnI2E1ZjNmYycsXG4gICAgICBzdHJva2U6ICcjMDIxMTIwJyxcbiAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDIzKTtcblxuICAgIC8vIEZsb2F0aW5nIE1hdGggRmVlZGJhY2sgQmFubmVyIChjZW50ZXItYm90dG9tKVxuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gdGhpcy5hZGQudGV4dCgwLCAwLCAnJywge1xuICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgY29sb3I6ICcjNmVlN2I3JyxcbiAgICAgIHN0cm9rZTogJyMwMjExMjAnLFxuICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMjUpLnNldEFscGhhKDApO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMudmlld1cgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGgpO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMudmlld0ggPCA0NjAgfHwgdGhpcy52aWV3VyA8IDc2MDtcbiAgICB0aGlzLnBsYXlUb3BZID0gY29tcGFjdCA/IDg2IDogMTE0O1xuICAgIHRoaXMucGxheUJvdHRvbVkgPSB0aGlzLnZpZXdIIC0gKGNvbXBhY3QgPyAxOCA6IDI2KTtcbiAgICB0aGlzLmdhdWdlWCA9IGNvbXBhY3QgPyA0NiA6IDU4O1xuICAgIHRoaXMucGxheUxlZnRYID0gdGhpcy5nYXVnZVggKyAoY29tcGFjdCA/IDI2IDogMzQpO1xuICAgIHRoaXMuc3ViWCA9IE1hdGgubWF4KHRoaXMucGxheUxlZnRYICsgNzYsIHRoaXMudmlld1cgKiAwLjI0KTtcblxuICAgIC8vIFNjYWxlIGJhY2tncm91bmRzIHNtb290aGx5IHRvIGZpbGwgdmlld3BvcnQgd2l0aCAwbSBob3Jpem9uIGFsaWduZWQgdG8gcGxheWZpZWxkIGNlbnRlclxuICAgIGNvbnN0IGNlbnRlclkgPSB0aGlzLmVsZXZUb1koMCk7XG4gICAgdGhpcy5iZ09jZWFuLnNldFBvc2l0aW9uKDAsIDApLnNldFNpemUodGhpcy52aWV3VywgdGhpcy52aWV3SCk7XG4gICAgY29uc3Qgb2NlYW5TY2FsZSA9IE1hdGgubWF4KHRoaXMudmlld0ggLyAxMDI0LCB0aGlzLnZpZXdXIC8gMjA0OCk7XG4gICAgdGhpcy5iZ09jZWFuLnNldFRpbGVTY2FsZShvY2VhblNjYWxlLCBvY2VhblNjYWxlKTtcbiAgICAvLyBBbGlnbiBvY2VhbiBob3Jpem9uIChjZW50ZXIgb2YgMTAyNHB4IGltYWdlKSB3aXRoIGNlbnRlcllcbiAgICB0aGlzLmJnT2NlYW4udGlsZVBvc2l0aW9uWSA9IDUxMiAtIGNlbnRlclkgLyBvY2VhblNjYWxlO1xuXG4gICAgdGhpcy5iZ0Nhbnlvbi5zZXRQb3NpdGlvbigwLCAwKS5zZXRTaXplKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgIGNvbnN0IGNhbnlvblNjYWxlID0gTWF0aC5tYXgodGhpcy52aWV3SCAvIDEwMjQsIDAuNTUpO1xuICAgIHRoaXMuYmdDYW55b24uc2V0VGlsZVNjYWxlKGNhbnlvblNjYWxlLCBjYW55b25TY2FsZSk7XG4gICAgdGhpcy5iZ0Nhbnlvbi50aWxlUG9zaXRpb25ZID0gMTAyNCAtIHRoaXMudmlld0ggLyBjYW55b25TY2FsZTtcblxuICAgIC8vIFNjYWxlIHN1Ym1hcmluZSBwcm9wb3J0aW9uYWxseSB0byBwbGF5ZmllbGQgaGVpZ2h0XG4gICAgY29uc3QgcGxheUggPSB0aGlzLnBsYXlCb3R0b21ZIC0gdGhpcy5wbGF5VG9wWTtcbiAgICAvLyBCYXNlIHN1Ym1hcmluZSBib2R5IGlzIDExMHB4IHRhbGwgaW5zaWRlIDUxMngyNTYgdGV4dHVyZVxuICAgIGNvbnN0IHRhcmdldFN1YkJvZHlIID0gUGhhc2VyLk1hdGguQ2xhbXAocGxheUggKiAwLjA4OCwgMzQsIDU0KTtcbiAgICBjb25zdCBzdWJTY2FsZSA9IHRhcmdldFN1YkJvZHlIIC8gMTEwO1xuICAgIHRoaXMuc3ViU3ByaXRlLnNldFNjYWxlKHN1YlNjYWxlKTtcbiAgICB0aGlzLnN1YlNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnN1YlgsIHRoaXMuZWxldlRvWSh0aGlzLnN1YkVsZXZhdGlvbikpO1xuXG4gICAgdGhpcy5zdXJmYWNlTGFiZWwuc2V0UG9zaXRpb24odGhpcy52aWV3VyAtIDE4LCBjZW50ZXJZIC0gNSk7XG5cbiAgICAvLyBQb3NpdGlvbiBIVUQgdGV4dHMgY2xlYW5seSBjbGVhciBvZiB0b3AtbGVmdCBob3N0IFBsYXkgbWVudSAoeCA+PSA2NikgYW5kIHRvcC1yaWdodCBidXR0b25zICh4IDw9IHZpZXdXIC0gMTI4KVxuICAgIGNvbnN0IHRvcFJvd1kgPSBjb21wYWN0ID8gMTggOiAyNDtcbiAgICBjb25zdCBsZWZ0U2FmZVggPSBjb21wYWN0ID8gNjQgOiA3NDtcbiAgICBjb25zdCByaWdodFNhZmVYID0gdGhpcy52aWV3VyAtIDEzNDtcblxuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMiA6IDE0KS5zZXRQb3NpdGlvbihsZWZ0U2FmZVgsIHRvcFJvd1kpO1xuICAgIHRoaXMuaHVkSHVsbFRleHQuc2V0Rm9udFNpemUoY29tcGFjdCA/IDEyIDogMTQpLnNldFBvc2l0aW9uKGxlZnRTYWZlWCArIChjb21wYWN0ID8gMTg1IDogMjMwKSwgdG9wUm93WSk7XG4gICAgdGhpcy5odWRTaGllbGRUZXh0LnNldEZvbnRTaXplKGNvbXBhY3QgPyAxMSA6IDEzKS5zZXRQb3NpdGlvbihsZWZ0U2FmZVggKyAoY29tcGFjdCA/IDI5MCA6IDM1NSksIHRvcFJvd1kpO1xuICAgIHRoaXMuaHVkTWlzc2lvbkNvdW50VGV4dC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTIgOiAxMykuc2V0UG9zaXRpb24ocmlnaHRTYWZlWCwgdG9wUm93WSk7XG5cbiAgICAvLyBNaXNzaW9uIGJhbm5lciBjZW50ZXJlZCBjbGVhbmx5IGJldHdlZW4gZGVwdGggZ2F1Z2UgYW5kIHRvcC1yaWdodCBTRlgvPyBidXR0b25zXG4gICAgY29uc3QgYmFubmVyQ2VudGVyWCA9ICh0aGlzLnBsYXlMZWZ0WCArICh0aGlzLnZpZXdXIC0gMTI2KSkgKiAwLjU7XG4gICAgdGhpcy5taXNzaW9uQmFubmVyVGV4dFxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAxNCA6IDE4KVxuICAgICAgLnNldFBvc2l0aW9uKGJhbm5lckNlbnRlclgsIGNvbXBhY3QgPyA0NyA6IDYyKTtcbiAgICB0aGlzLm1pc3Npb25TdWJUZXh0XG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/IDExIDogMTMpXG4gICAgICAuc2V0UG9zaXRpb24oYmFubmVyQ2VudGVyWCwgY29tcGFjdCA/IDY2IDogODYpO1xuXG4gICAgdGhpcy5mZWVkYmFja1RleHRcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gMTQgOiAxOClcbiAgICAgIC5zZXRQb3NpdGlvbihiYW5uZXJDZW50ZXJYLCB0aGlzLnZpZXdIIC0gKGNvbXBhY3QgPyAyOCA6IDQyKSk7XG5cbiAgICAvLyBQb3NpdGlvbiB2ZXJ0aWNhbCBkZXB0aCBnYXVnZSB0aWNrIGxhYmVsc1xuICAgIGZvciAoY29uc3QgdGljayBvZiB0aGlzLmdhdWdlVGlja3MpIHtcbiAgICAgIGNvbnN0IGVsZXYgPSB0aWNrLmdldERhdGEoJ2VsZXYnKSBhcyBudW1iZXI7XG4gICAgICB0aWNrLnNldFBvc2l0aW9uKHRoaXMuZ2F1Z2VYIC0gOCwgdGhpcy5lbGV2VG9ZKGVsZXYpKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVsZXZUb1koZWxldjogbnVtYmVyKTogbnVtYmVyIHtcbiAgICBjb25zdCB0ID0gKE1BWF9FTEVWIC0gZWxldikgLyAoTUFYX0VMRVYgLSBNSU5fRUxFVik7XG4gICAgcmV0dXJuIHRoaXMucGxheVRvcFkgKyB0ICogKHRoaXMucGxheUJvdHRvbVkgLSB0aGlzLnBsYXlUb3BZKTtcbiAgfVxuXG4gIHByaXZhdGUgeVRvRWxldih5OiBudW1iZXIpOiBudW1iZXIge1xuICAgIGNvbnN0IHQgPSBQaGFzZXIuTWF0aC5DbGFtcCgoeSAtIHRoaXMucGxheVRvcFkpIC8gTWF0aC5tYXgoMSwgdGhpcy5wbGF5Qm90dG9tWSAtIHRoaXMucGxheVRvcFkpLCAwLCAxKTtcbiAgICByZXR1cm4gTUFYX0VMRVYgLSB0ICogKE1BWF9FTEVWIC0gTUlOX0VMRVYpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0TmV3UnVuKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJXb3JsZEVudGl0aWVzKCk7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmlzUGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IE1BWF9MSVZFUztcbiAgICB0aGlzLnNoaWVsZEFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5zdHJlYWtUb3dhcmRTaGllbGQgPSAwO1xuICAgIHRoaXMuc29uYXJDb29sZG93biA9IDA7XG4gICAgdGhpcy5zdWJFbGV2YXRpb24gPSAwO1xuICAgIHRoaXMuc3ViVmVsRWxldiA9IDA7XG4gICAgdGhpcy5zdWJJbnZ1bG5UaW1lciA9IDA7XG4gICAgdGhpcy5zdWJTcGVlZE11bHQgPSAxLjA7XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMDtcbiAgICB0aGlzLm1pcnJvckhpZ2hsaWdodFRpbWVyID0gMDtcblxuICAgIHRoaXMubWlzc2lvbnMgPSBidWlsZEV4cGVkaXRpb25NaXNzaW9ucygpO1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gMDtcbiAgICB0aGlzLmN1cnJlbnRNaXNzaW9uID0gbnVsbDtcbiAgICB0aGlzLnplcm9QYWlyTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5taXNzaW9uU3Bhd25UaW1lciA9IDAuNjtcblxuICAgIHRoaXMub3ZlcmxheS5zaG93UGxheWluZygpO1xuICAgIHRoaXMub3ZlcmxheS51cGRhdGVTb25hckJ1dHRvbigwKTtcbiAgICB0aGlzLmFkdmFuY2VUb05leHRNaXNzaW9uKCk7XG4gIH1cblxuICBwcml2YXRlIHJldHVyblRvVGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhcldvcmxkRW50aXRpZXMoKTtcbiAgICB0aGlzLnNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgICB0aGlzLmlzUGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5jdXJyZW50TWlzc2lvbiA9IG51bGw7XG4gICAgdGhpcy5taXNzaW9uQmFubmVyVGV4dC5zZXRUZXh0KCcnKTtcbiAgICB0aGlzLm1pc3Npb25TdWJUZXh0LnNldFRleHQoJycpO1xuICAgIHRoaXMub3ZlcmxheS5zaG93VGl0bGUodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhcldvcmxkRW50aXRpZXMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBiIG9mIHRoaXMuYmVhY29ucykge1xuICAgICAgYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgYi5iYWRnZUJnLmRlc3Ryb3koKTtcbiAgICAgIGIuYmFkZ2VUZXh0LmRlc3Ryb3koKTtcbiAgICAgIGIucmluZy5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYmVhY29ucyA9IFtdO1xuXG4gICAgaWYgKHRoaXMuZ2F0ZUNvbHVtbikge1xuICAgICAgdGhpcy5nYXRlQ29sdW1uLmdyYXBoaWNzLmRlc3Ryb3koKTtcbiAgICAgIGZvciAoY29uc3QgYyBvZiB0aGlzLmdhdGVDb2x1bW4uY2hvaWNlcykge1xuICAgICAgICBjLmJhZGdlVGV4dC5kZXN0cm95KCk7XG4gICAgICAgIGMubWFya2VyU3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ2F0ZUNvbHVtbiA9IG51bGw7XG4gICAgfVxuXG4gICAgZm9yIChjb25zdCBvIG9mIHRoaXMub2JzdGFjbGVzKSBvLnNwcml0ZS5kZXN0cm95KCk7XG4gICAgdGhpcy5vYnN0YWNsZXMgPSBbXTtcblxuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRyZWFzdXJlcykge1xuICAgICAgdC5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgdC5jbG9ha1JpbmcuZGVzdHJveSgpO1xuICAgICAgdC5sYWJlbFRleHQuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnRyZWFzdXJlcyA9IFtdO1xuXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGx1bWVzKSB7XG4gICAgICBwLmdyYXBoaWNzLmRlc3Ryb3koKTtcbiAgICAgIHAubGFiZWwuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnBsdW1lcyA9IFtdO1xuXG4gICAgdGhpcy5zb25hcldhdmVzID0gW107XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUb05leHRNaXNzaW9uKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCA+PSB0aGlzLm1pc3Npb25zLmxlbmd0aCkge1xuICAgICAgdGhpcy5lbmRSdW4odHJ1ZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMuY3VycmVudE1pc3Npb24gPSB0aGlzLm1pc3Npb25zW3RoaXMubWlzc2lvbkluZGV4XTtcbiAgICB0aGlzLnplcm9QYWlyTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5taXNzaW9uQmFubmVyVGV4dC5zZXRUZXh0KHRoaXMuY3VycmVudE1pc3Npb24ucHJvbXB0KTtcbiAgICB0aGlzLm1pc3Npb25TdWJUZXh0LnNldFRleHQodGhpcy5jdXJyZW50TWlzc2lvbi5zdWJQcm9tcHQpO1xuICAgIHRoaXMubWlzc2lvblNwYXduVGltZXIgPSAxLjE7XG5cbiAgICAvLyBTcGF3biBhbiBhbWJpZW50IHRoZXJtYWwgcGx1bWUgKyBvYnN0YWNsZSBvciBoaWRkZW4gdHJlYXN1cmUgYWhlYWQgc28gdGhlIG9jZWFuIGZlZWxzIGFsaXZlXG4gICAgdGhpcy5zcGF3blRoZXJtYWxQbHVtZSh0aGlzLnZpZXdXICsgMjIwKTtcbiAgICBpZiAodGhpcy5taXNzaW9uSW5kZXggJSAyID09PSAwKSB7XG4gICAgICB0aGlzLnNwYXduQ2xvYWtlZFRyZWFzdXJlKHRoaXMudmlld1cgKyAxNzApO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNwYXduT2JzdGFjbGUodGhpcy52aWV3VyArIDE2MCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk1pc3Npb25FbmNvdW50ZXIoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRNaXNzaW9uKSByZXR1cm47XG4gICAgY29uc3QgbSA9IHRoaXMuY3VycmVudE1pc3Npb247XG5cbiAgICBpZiAobS5raW5kID09PSAnemVyby1wYWlyJyAmJiAhdGhpcy56ZXJvUGFpckxvY2tlZCAmJiBtLmZpcnN0RWxldmF0aW9uICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIC8vIFBoYXNlIDE6IFNwYXduIHRoZSBwcmltYXJ5IGJlYWNvbiB0byBzdXJ2ZXlcbiAgICAgIHRoaXMuc3Bhd25CZWFjb24odGhpcy52aWV3VyArIDEyMCwgbS5maXJzdEVsZXZhdGlvbiwgZm9ybWF0RWxldmF0aW9uKG0uZmlyc3RFbGV2YXRpb24pLCB0cnVlLCB0cnVlKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBTcGF3biB0aGUgMy1jaG9pY2UgQ2FueW9uIFNvbmFyIEdhdGUgKG9yIDMgb3Bwb3NpdGUtcGFpciBjYW5kaWRhdGUgYmVhY29ucylcbiAgICB0aGlzLnNwYXduR2F0ZUNvbHVtbih0aGlzLnZpZXdXICsgMTYwLCBtKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CZWFjb24oXG4gICAgeDogbnVtYmVyLFxuICAgIGVsZXZhdGlvbjogbnVtYmVyLFxuICAgIGxhYmVsOiBzdHJpbmcsXG4gICAgaXNQcmltYXJ5OiBib29sZWFuLFxuICAgIGlzQ29ycmVjdDogYm9vbGVhbixcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgdGV4S2V5ID0gZWxldmF0aW9uID49IDAgPyAnYmVhY29uX3BlYWsnIDogJ2JlYWNvbl92ZW50JztcbiAgICBjb25zdCB5ID0gdGhpcy5lbGV2VG9ZKGVsZXZhdGlvbik7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgdGV4S2V5KS5zZXREZXB0aCg4KS5zZXRTY2FsZSgwLjI0KTtcbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg3KTtcbiAgICBjb25zdCBiYWRnZUJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxMyk7XG4gICAgY29uc3QgYmFkZ2VUZXh0ID0gdGhpcy5hZGQudGV4dCh4LCB5IC0gMzQsIGxhYmVsLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgc3Ryb2tlOiAnIzAyMTIyMicsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxNCk7XG5cbiAgICB0aGlzLmJlYWNvbnMucHVzaCh7XG4gICAgICBzcHJpdGUsXG4gICAgICBiYWRnZUJnLFxuICAgICAgYmFkZ2VUZXh0LFxuICAgICAgcmluZyxcbiAgICAgIHgsXG4gICAgICBlbGV2YXRpb24sXG4gICAgICBpc1ByaW1hcnksXG4gICAgICBpc0NvcnJlY3QsXG4gICAgICBsYWJlbCxcbiAgICAgIHJlc29sdmVkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25HYXRlQ29sdW1uKHg6IG51bWJlciwgbWlzc2lvbjogTWF0aE1pc3Npb24pOiB2b2lkIHtcbiAgICBjb25zdCBncmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNyk7XG4gICAgY29uc3QgY2hvaWNlcyA9IG1pc3Npb24uY2hvaWNlcy5tYXAoKGMpID0+IHtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmVsZXZUb1koYy5lbGV2YXRpb24pO1xuICAgICAgY29uc3QgdGV4S2V5ID0gYy5lbGV2YXRpb24gPj0gMCA/ICdiZWFjb25fcGVhaycgOiAnYmVhY29uX3ZlbnQnO1xuICAgICAgY29uc3QgbWFya2VyU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwgdGV4S2V5KS5zZXREZXB0aCg4KS5zZXRTY2FsZSgwLjIpO1xuICAgICAgY29uc3QgYmFkZ2VUZXh0ID0gdGhpcy5hZGQudGV4dCh4LCB5IC0gMzAsIGMubGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE2cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgc3Ryb2tlOiAnIzAyMTMyNCcsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTQpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgLi4uYyxcbiAgICAgICAgYmFkZ2VUZXh0LFxuICAgICAgICBtYXJrZXJTcHJpdGUsXG4gICAgICB9O1xuICAgIH0pO1xuXG4gICAgdGhpcy5nYXRlQ29sdW1uID0ge1xuICAgICAgeCxcbiAgICAgIG1pc3Npb24sXG4gICAgICByZXNvbHZlZDogZmFsc2UsXG4gICAgICBjaG9pY2VzLFxuICAgICAgZ3JhcGhpY3MsXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25PYnN0YWNsZSh4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBlbGV2ID0gUGhhc2VyLk1hdGguQmV0d2VlbigtMjQsIDE4KTtcbiAgICAvLyBBdm9pZCBzcGF3bmluZyByaWdodCBvbiAwbVxuICAgIGNvbnN0IHNhZmVFbGV2ID0gTWF0aC5hYnMoZWxldikgPCAzID8gLTggOiBlbGV2O1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHRoaXMuZWxldlRvWShzYWZlRWxldiksICdkZWJyaXMnKS5zZXREZXB0aCg5KS5zZXRTY2FsZSgwLjIpO1xuICAgIHRoaXMub2JzdGFjbGVzLnB1c2goe1xuICAgICAgc3ByaXRlLFxuICAgICAgeCxcbiAgICAgIGVsZXZhdGlvbjogc2FmZUVsZXYsXG4gICAgICByYWRpdXM6IDIzLFxuICAgICAgcm90U3BlZWQ6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMC43LCAwLjcpLFxuICAgICAgZGVzdHJveWVkOiBmYWxzZSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25DbG9ha2VkVHJlYXN1cmUoeDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZWxldiA9IFBoYXNlci5NYXRoLkJldHdlZW4oLTI0LCAtNik7XG4gICAgY29uc3QgeSA9IHRoaXMuZWxldlRvWShlbGV2KTtcbiAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAndHJlYXN1cmUnKS5zZXREZXB0aCg5KS5zZXRTY2FsZSgwLjIpLnNldEFscGhhKDAuMTgpO1xuICAgIGNvbnN0IGNsb2FrUmluZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG4gICAgY29uc3QgbGFiZWxUZXh0ID0gdGhpcy5hZGQudGV4dCh4LCB5IC0gMjgsICdTT05BUj8nLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzExcHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyM2N2U4ZjknLFxuICAgICAgc3Ryb2tlOiAnIzAyMTIyMicsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMyk7XG5cbiAgICB0aGlzLnRyZWFzdXJlcy5wdXNoKHtcbiAgICAgIHNwcml0ZSxcbiAgICAgIGNsb2FrUmluZyxcbiAgICAgIGxhYmVsVGV4dCxcbiAgICAgIHgsXG4gICAgICBlbGV2YXRpb246IGVsZXYsXG4gICAgICByZXZlYWxlZDogZmFsc2UsXG4gICAgICBjb2xsZWN0ZWQ6IGZhbHNlLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blRoZXJtYWxQbHVtZSh4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCB0b3BFbGV2YXRpb24gPSBQaGFzZXIuTWF0aC5CZXR3ZWVuKC02LCAtMik7XG4gICAgY29uc3QgZ3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDYpO1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGQudGV4dCh4LCB0aGlzLnBsYXlCb3R0b21ZIC0gMTIsICdcdTI1QjIgUExVTUUnLCB7XG4gICAgICBmb250RmFtaWx5OiAnXCJTcGFjZSBNb25vXCIsIG1vbm9zcGFjZScsXG4gICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyNmZGJhNzQnLFxuICAgICAgc3Ryb2tlOiAnIzAyMTIyMicsXG4gICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgfSkuc2V0T3JpZ2luKDAuNSwgMSkuc2V0RGVwdGgoNyk7XG5cbiAgICB0aGlzLnBsdW1lcy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB3aWR0aDogNjgsXG4gICAgICB0b3BFbGV2YXRpb24sXG4gICAgICBwaGFzZTogTWF0aC5yYW5kb20oKSAqIE1hdGguUEkgKiAyLFxuICAgICAgZ3JhcGhpY3MsXG4gICAgICBsYWJlbCxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB0cmlnZ2VyU29uYXIoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzUGF1c2VkKSByZXR1cm47XG4gICAgaWYgKHRoaXMuc29uYXJDb29sZG93biA+IDAuMDUpIHJldHVybjtcblxuICAgIHRoaXMuc29uYXJDb29sZG93biA9IFNPTkFSX0NPT0xET1dOX1NFQztcbiAgICB0aGlzLm92ZXJsYXkudXBkYXRlU29uYXJCdXR0b24odGhpcy5zb25hckNvb2xkb3duKTtcbiAgICBzb3VuZE1hbmFnZXIucGxheSgnc29uYXInLCB7IHZvbHVtZTogMC44NSB9KTtcblxuICAgIHRoaXMuc29uYXJXYXZlcy5wdXNoKHtcbiAgICAgIHg6IHRoaXMuc3ViU3ByaXRlLngsXG4gICAgICB5OiB0aGlzLnN1YlNwcml0ZS55LFxuICAgICAgcmFkaXVzOiAyNCxcbiAgICAgIG1heFJhZGl1czogTWF0aC5tYXgoMzYwLCB0aGlzLnZpZXdXICogMC40MiksXG4gICAgICBhbHBoYTogMC45NSxcbiAgICB9KTtcblxuICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgdHJ5IHtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIC8vIGlnbm9yZVxuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0ZlZWRiYWNrKHRleHQ6IHN0cmluZywgY29sb3I6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0LnNldFRleHQodGV4dCkuc2V0Q29sb3IoY29sb3IpLnNldEFscGhhKDEpO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IDIuNjtcbiAgfVxuXG4gIHByaXZhdGUgYWJzb3JiT3JEYW1hZ2VIdWxsKHJlYXNvbjogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3ViSW52dWxuVGltZXIgPiAwKSByZXR1cm47XG4gICAgdGhpcy5zdWJJbnZ1bG5UaW1lciA9IDEuNDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zdHJlYWtUb3dhcmRTaGllbGQgPSAwO1xuXG4gICAgaWYgKHRoaXMuc2hpZWxkQWN0aXZlKSB7XG4gICAgICB0aGlzLnNoaWVsZEFjdGl2ZSA9IGZhbHNlO1xuICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3NoaWVsZF9oaXQnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDE4MCwgMC4wMDYpO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soYFJFSU5GT1JDRUQgSFVMTCBBQlNPUkJFRCBISVQhICR7cmVhc29ufWAsICcjZmRlNjhhJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubGl2ZXMgPSBNYXRoLm1heCgwLCB0aGlzLmxpdmVzIC0gMSk7XG4gICAgICBzb3VuZE1hbmFnZXIucGxheSgnaHVsbF9oaXQnLCB7IHZvbHVtZTogMC45IH0pO1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjYwLCAwLjAxMSk7XG4gICAgICB0aGlzLnN1YlNwcml0ZS5zZXRUaW50KDB4ZmY1NTY2KS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLkZJTEwpO1xuICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDE4MCwgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zdWJTcHJpdGUgJiYgdGhpcy5zdWJTcHJpdGUuYWN0aXZlKSB7XG4gICAgICAgICAgdGhpcy5zdWJTcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soYEhVTEwgSU1QQUNUISAke3JlYXNvbn1gLCAnI2ZjYTVhNScpO1xuXG4gICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgIHRoaXMuZW5kUnVuKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIG5hdmlnYXRvci52aWJyYXRlKDMwKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICAvLyBpZ25vcmVcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVuZFJ1bih2aWN0b3J5OiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9IHZpY3RvcnkgPyAndmljdG9yeScgOiAnZ2FtZW92ZXInO1xuICAgIHRoaXMuc2F2ZURhdGEubWlzc2lvbnNDb21wbGV0ZWRUb3RhbCArPSB0aGlzLm1pc3Npb25JbmRleDtcbiAgICB0aGlzLnBlcnNpc3RQcm9ncmVzcygpO1xuICAgIHRoaXMub3ZlcmxheS5zaG93RW5kKHtcbiAgICAgIHZpY3RvcnksXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBtaXNzaW9uc0RvbmU6IHRoaXMubWlzc2lvbkluZGV4LFxuICAgICAgdG90YWxNaXNzaW9uczogVE9UQUxfTUlTU0lPTlMsXG4gICAgfSk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGFNczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHQgPSBNYXRoLm1pbihkZWx0YU1zIC8gMTAwMCwgMC4wNSk7XG4gICAgaWYgKCF0aGlzLmlzUGF1c2VkKSB7XG4gICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZWxhcHNlZFRpbWUgKz0gZHQ7XG5cbiAgICAvLyBTY3JvbGwgcGFyYWxsYXggb2NlYW4gJiBjYW55b25zXG4gICAgY29uc3QgYWN0aXZlU3BlZWQgPSB0aGlzLnNjcmVlblN0YXRlID09PSAncGxheWluZycgPyB0aGlzLnNjcm9sbFNwZWVkICogdGhpcy5zdWJTcGVlZE11bHQgOiA2NTtcbiAgICB0aGlzLmJnT2NlYW4udGlsZVBvc2l0aW9uWCArPSBhY3RpdmVTcGVlZCAqIDAuMjQgKiBkdDtcbiAgICB0aGlzLmJnQ2FueW9uLnRpbGVQb3NpdGlvblggKz0gYWN0aXZlU3BlZWQgKiAwLjYyICogZHQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnKSB7XG4gICAgICAvLyBHZW50bGUgbGl2aW5nIGF0dHJhY3QtbW9kZSBib2JiaW5nIGFyb3VuZCAwbSBzZWEgbGV2ZWxcbiAgICAgIHRoaXMuc3ViRWxldmF0aW9uID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDEuMSkgKiA1LjU7XG4gICAgICB0aGlzLnN1YlNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLnN1YlgsIHRoaXMuZWxldlRvWSh0aGlzLnN1YkVsZXZhdGlvbikpO1xuICAgICAgdGhpcy5zdWJTcHJpdGUuc2V0Um90YXRpb24oTWF0aC5jb3ModGhpcy5lbGFwc2VkVGltZSAqIDEuMSkgKiAwLjA2KTtcbiAgICAgIHRoaXMuZHJhd1dvcmxkT3ZlcmxheSgpO1xuICAgICAgdGhpcy5kcmF3U3ViU2hpZWxkKCk7XG4gICAgICB0aGlzLmRyYXdIdWQoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyAxLiBSZWFkIERlcHRoLUJ1b3lhbmN5IENvbnRyb2xzIChLZXlib2FyZCArIFRvdWNoL1BvaW50ZXIgKyBIYXJkd2FyZSBHYW1lcGFkKVxuICAgIGxldCBlbGV2SW5wdXQgPSAwO1xuICAgIGxldCBzcGVlZElucHV0ID0gMDtcblxuICAgIGlmICh0aGlzLmN1cnNvcnM/LnVwPy5pc0Rvd24gfHwgdGhpcy5rZXlXPy5pc0Rvd24pIGVsZXZJbnB1dCArPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnM/LmRvd24/LmlzRG93biB8fCB0aGlzLmtleVM/LmlzRG93bikgZWxldklucHV0IC09IDE7XG4gICAgaWYgKHRoaXMuY3Vyc29ycz8ucmlnaHQ/LmlzRG93biB8fCB0aGlzLmtleUQ/LmlzRG93bikgc3BlZWRJbnB1dCArPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnM/LmxlZnQ/LmlzRG93biB8fCB0aGlzLmtleUE/LmlzRG93bikgc3BlZWRJbnB1dCAtPSAxO1xuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgZm9yIChjb25zdCBwYWQgb2YgcGFkcykge1xuICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgY29uc3QgYXhpc1kgPSBwYWQuYXhlc1sxXSA/PyAwO1xuICAgICAgY29uc3QgYXhpc1ggPSBwYWQuYXhlc1swXSA/PyAwO1xuICAgICAgaWYgKE1hdGguYWJzKGF4aXNZKSA+IDAuMTgpIGVsZXZJbnB1dCAtPSBheGlzWTtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1sxMl0/LnByZXNzZWQpIGVsZXZJbnB1dCArPSAxO1xuICAgICAgaWYgKHBhZC5idXR0b25zWzEzXT8ucHJlc3NlZCkgZWxldklucHV0IC09IDE7XG4gICAgICBpZiAoTWF0aC5hYnMoYXhpc1gpID4gMC4xOCkgc3BlZWRJbnB1dCArPSBheGlzWDtcbiAgICAgIGlmIChwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1syXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1s1XT8ucHJlc3NlZCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJTb25hcigpO1xuICAgICAgfVxuICAgICAgYnJlYWs7XG4gICAgfVxuXG4gICAgLy8gRGlyZWN0IHRvdWNoL3BvaW50ZXIgdmVydGljYWwgc3RlZXJpbmdcbiAgICBpZiAodGhpcy5wb2ludGVyQWN0aXZlKSB7XG4gICAgICBjb25zdCBkaWZmID0gdGhpcy5wb2ludGVyVGFyZ2V0RWxldiAtIHRoaXMuc3ViRWxldmF0aW9uO1xuICAgICAgZWxldklucHV0ID0gUGhhc2VyLk1hdGguQ2xhbXAoZGlmZiAqIDAuMjgsIC0xLjI1LCAxLjI1KTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGggYnVveWFuY3kgcGh5c2ljcyAobWV0ZXJzL3NlYylcbiAgICBjb25zdCBidW95YW5jeUFjY2VsID0gNDY7XG4gICAgY29uc3QgZHJhZyA9IDMuMjtcbiAgICB0aGlzLnN1YlZlbEVsZXYgKz0gZWxldklucHV0ICogYnVveWFuY3lBY2NlbCAqIGR0O1xuICAgIHRoaXMuc3ViVmVsRWxldiAtPSB0aGlzLnN1YlZlbEVsZXYgKiBkcmFnICogZHQ7XG5cbiAgICAvLyBUaGVybWFsIFBsdW1lIHVwd2FyZCBwdXNoIVxuICAgIGxldCBpblBsdW1lID0gZmFsc2U7XG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGx1bWVzKSB7XG4gICAgICBjb25zdCB3aXRoaW5YID0gTWF0aC5hYnModGhpcy5zdWJTcHJpdGUueCAtIHAueCkgPCBwLndpZHRoICogMC41NTtcbiAgICAgIGNvbnN0IHdpdGhpbkVsZXYgPSB0aGlzLnN1YkVsZXZhdGlvbiA8PSBwLnRvcEVsZXZhdGlvbiArIDI7XG4gICAgICBpZiAod2l0aGluWCAmJiB3aXRoaW5FbGV2KSB7XG4gICAgICAgIGluUGx1bWUgPSB0cnVlO1xuICAgICAgICB0aGlzLnN1YlZlbEVsZXYgKz0gMzYgKiBkdDsgLy8gc3Ryb25nIHVwd2FyZCBzdXBlcmhlYXRlZCBwdXNoIVxuICAgICAgfVxuICAgIH1cbiAgICBpZiAoaW5QbHVtZSkge1xuICAgICAgdGhpcy5wbHVtZVNvdW5kVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5wbHVtZVNvdW5kVGltZXIgPD0gMCkge1xuICAgICAgICBzb3VuZE1hbmFnZXIucGxheSgncGx1bWUnLCB7IHZvbHVtZTogMC40OCwgbWluR2FwTXM6IDMyMCB9KTtcbiAgICAgICAgdGhpcy5wbHVtZVNvdW5kVGltZXIgPSAwLjQ1O1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3ViRWxldmF0aW9uICs9IHRoaXMuc3ViVmVsRWxldiAqIGR0O1xuICAgIGlmICh0aGlzLnN1YkVsZXZhdGlvbiA+IE1BWF9FTEVWKSB7XG4gICAgICB0aGlzLnN1YkVsZXZhdGlvbiA9IE1BWF9FTEVWO1xuICAgICAgdGhpcy5zdWJWZWxFbGV2ID0gTWF0aC5taW4oMCwgdGhpcy5zdWJWZWxFbGV2KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc3ViRWxldmF0aW9uIDwgTUlOX0VMRVYpIHtcbiAgICAgIHRoaXMuc3ViRWxldmF0aW9uID0gTUlOX0VMRVY7XG4gICAgICB0aGlzLnN1YlZlbEVsZXYgPSBNYXRoLm1heCgwLCB0aGlzLnN1YlZlbEVsZXYpO1xuICAgIH1cblxuICAgIC8vIFNwZWVkIGFkanVzdG1lbnQgKEEvRCBvciBMZWZ0L1JpZ2h0KVxuICAgIGNvbnN0IHRhcmdldFNwZWVkTXVsdCA9IFBoYXNlci5NYXRoLkNsYW1wKDEuMCArIHNwZWVkSW5wdXQgKiAwLjM4LCAwLjY4LCAxLjQyKTtcbiAgICB0aGlzLnN1YlNwZWVkTXVsdCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnN1YlNwZWVkTXVsdCwgdGFyZ2V0U3BlZWRNdWx0LCBNYXRoLm1pbigxLCBkdCAqIDYpKTtcblxuICAgIC8vIFVwZGF0ZSBzdWJtYXJpbmUgc3ByaXRlIHRyYW5zZm9ybVxuICAgIGNvbnN0IHN1YlkgPSB0aGlzLmVsZXZUb1kodGhpcy5zdWJFbGV2YXRpb24pO1xuICAgIHRoaXMuc3ViU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuc3ViWCwgc3ViWSk7XG4gICAgY29uc3QgdGFyZ2V0Um90ID0gUGhhc2VyLk1hdGguQ2xhbXAoLXRoaXMuc3ViVmVsRWxldiAqIDAuMDE4LCAtMC4yOCwgMC4yOCk7XG4gICAgdGhpcy5zdWJTcHJpdGUuc2V0Um90YXRpb24oUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuc3ViU3ByaXRlLnJvdGF0aW9uLCB0YXJnZXRSb3QsIE1hdGgubWluKDEsIGR0ICogMTApKSk7XG5cbiAgICAvLyBXYXRlcmxpbmUgYnJlYWNoIGJ1YmJsZSBTRlhcbiAgICBjb25zdCBhYm92ZVdhdGVyID0gdGhpcy5zdWJFbGV2YXRpb24gPiAwO1xuICAgIGlmIChhYm92ZVdhdGVyICE9PSB0aGlzLnByZXZBYm92ZVdhdGVyKSB7XG4gICAgICBzb3VuZE1hbmFnZXIucGxheSgnYnViYmxlJywgeyB2b2x1bWU6IDAuNTUsIGppdHRlcjogMC4xMiB9KTtcbiAgICAgIHRoaXMucHJldkFib3ZlV2F0ZXIgPSBhYm92ZVdhdGVyO1xuICAgIH1cblxuICAgIC8vIFN1YnRsZSBidW95YW5jeSBidWJibGUgU0ZYIHdoZW4gYWN0aXZlbHkgY2xpbWJpbmcvZGl2aW5nIHVuZGVyd2F0ZXJcbiAgICBpZiAoTWF0aC5hYnMoZWxldklucHV0KSA+IDAuMjUgJiYgdGhpcy5zdWJFbGV2YXRpb24gPCAwKSB7XG4gICAgICB0aGlzLmJ1YmJsZVRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMuYnViYmxlVGltZXIgPD0gMCkge1xuICAgICAgICBzb3VuZE1hbmFnZXIucGxheSgnYnViYmxlJywgeyB2b2x1bWU6IDAuMjIsIHJhdGU6IDAuOSArIE1hdGgucmFuZG9tKCkgKiAwLjI1LCBtaW5HYXBNczogMjYwIH0pO1xuICAgICAgICB0aGlzLmJ1YmJsZVRpbWVyID0gMC4zNDtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDb29sZG93bnMgJiB0aW1lcnNcbiAgICBpZiAodGhpcy5zdWJJbnZ1bG5UaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3ViSW52dWxuVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnN1YkludnVsblRpbWVyIC0gZHQpO1xuICAgICAgdGhpcy5zdWJTcHJpdGUuc2V0QWxwaGEoTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDI4KSA+IDAgPyAxIDogMC40NSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3ViU3ByaXRlLnNldEFscGhhKDEpO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNvbmFyQ29vbGRvd24gPiAwKSB7XG4gICAgICB0aGlzLnNvbmFyQ29vbGRvd24gPSBNYXRoLm1heCgwLCB0aGlzLnNvbmFyQ29vbGRvd24gLSBkdCk7XG4gICAgICB0aGlzLm92ZXJsYXkudXBkYXRlU29uYXJCdXR0b24odGhpcy5zb25hckNvb2xkb3duKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5mZWVkYmFja1RpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA8IDAuNSkge1xuICAgICAgICB0aGlzLmZlZWRiYWNrVGV4dC5zZXRBbHBoYSh0aGlzLmZlZWRiYWNrVGltZXIgKiAyKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAodGhpcy5taXJyb3JIaWdobGlnaHRUaW1lciA+IDApIHtcbiAgICAgIHRoaXMubWlycm9ySGlnaGxpZ2h0VGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLm1pcnJvckhpZ2hsaWdodFRpbWVyIC0gZHQpO1xuICAgIH1cblxuICAgIC8vIDIuIE1pc3Npb24gRW5jb3VudGVyIFNwYXduZXJcbiAgICBpZiAodGhpcy5jdXJyZW50TWlzc2lvbiAmJiAhdGhpcy5nYXRlQ29sdW1uICYmIHRoaXMuYmVhY29ucy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMubWlzc2lvblNwYXduVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy5taXNzaW9uU3Bhd25UaW1lciA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3Bhd25NaXNzaW9uRW5jb3VudGVyKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQW1iaWVudCBoYXphcmRzIHNwYXduZXJcbiAgICB0aGlzLmFtYmllbnRUaW1lciAtPSBkdDtcbiAgICBpZiAodGhpcy5hbWJpZW50VGltZXIgPD0gMCkge1xuICAgICAgdGhpcy5hbWJpZW50VGltZXIgPSAzLjg7XG4gICAgICBpZiAodGhpcy5vYnN0YWNsZXMubGVuZ3RoIDwgMikge1xuICAgICAgICB0aGlzLnNwYXduT2JzdGFjbGUodGhpcy52aWV3VyArIDEwMCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gMy4gVXBkYXRlIEVudGl0aWVzXG4gICAgdGhpcy51cGRhdGVCZWFjb25zKGFjdGl2ZVNwZWVkLCBkdCk7XG4gICAgdGhpcy51cGRhdGVHYXRlQ29sdW1uKGFjdGl2ZVNwZWVkLCBkdCk7XG4gICAgdGhpcy51cGRhdGVPYnN0YWNsZXMoYWN0aXZlU3BlZWQsIGR0KTtcbiAgICB0aGlzLnVwZGF0ZVRyZWFzdXJlcyhhY3RpdmVTcGVlZCwgZHQpO1xuICAgIHRoaXMudXBkYXRlUGx1bWVzKGFjdGl2ZVNwZWVkLCBkdCk7XG4gICAgdGhpcy51cGRhdGVTb25hcldhdmVzKGR0KTtcblxuICAgIC8vIDQuIFJlbmRlciBjcmlzcCBjYW52YXMgbGF5ZXJzXG4gICAgdGhpcy5kcmF3V29ybGRPdmVybGF5KCk7XG4gICAgdGhpcy5kcmF3U3ViU2hpZWxkKCk7XG4gICAgdGhpcy5kcmF3VG91Y2hHdWlkZSgpO1xuICAgIHRoaXMuZHJhd0h1ZCgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVCZWFjb25zKHNwZWVkOiBudW1iZXIsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy5iZWFjb25zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBiID0gdGhpcy5iZWFjb25zW2ldO1xuICAgICAgYi54IC09IHNwZWVkICogZHQ7XG4gICAgICBjb25zdCB5ID0gdGhpcy5lbGV2VG9ZKGIuZWxldmF0aW9uKTtcbiAgICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiAzICsgaSkgKiA0O1xuICAgICAgYi5zcHJpdGUuc2V0UG9zaXRpb24oYi54LCB5ICsgYm9iKTtcbiAgICAgIGIuYmFkZ2VUZXh0LnNldFBvc2l0aW9uKGIueCwgeSArIGJvYiAtIDM4KTtcblxuICAgICAgLy8gRHJhdyBsdW1pbm91cyBiZWFjb24gaGFsbyAmIGJhZGdlIGJhY2tpbmdcbiAgICAgIGIucmluZy5jbGVhcigpO1xuICAgICAgY29uc3QgcHVsc2UgPSAyNiArIE1hdGguc2luKHRoaXMuZWxhcHNlZFRpbWUgKiA1KSAqIDQ7XG4gICAgICBiLnJpbmcubGluZVN0eWxlKDIuNSwgYi5lbGV2YXRpb24gPj0gMCA/IDB4MzRkMzk5IDogMHgzOGJkZjgsIDAuOCk7XG4gICAgICBiLnJpbmcuc3Ryb2tlQ2lyY2xlKGIueCwgeSArIGJvYiwgcHVsc2UpO1xuXG4gICAgICBiLmJhZGdlQmcuY2xlYXIoKTtcbiAgICAgIGIuYmFkZ2VCZy5maWxsU3R5bGUoMHgwMzE4MmIsIDAuODgpO1xuICAgICAgYi5iYWRnZUJnLmxpbmVTdHlsZSgxLjUsIGIuZWxldmF0aW9uID49IDAgPyAweDM0ZDM5OSA6IDB4MzhiZGY4LCAwLjkpO1xuICAgICAgYi5iYWRnZUJnLmZpbGxSb3VuZGVkUmVjdChiLnggLSAzMiwgeSArIGJvYiAtIDUwLCA2NCwgMjQsIDYpO1xuICAgICAgYi5iYWRnZUJnLnN0cm9rZVJvdW5kZWRSZWN0KGIueCAtIDMyLCB5ICsgYm9iIC0gNTAsIDY0LCAyNCwgNik7XG5cbiAgICAgIC8vIENoZWNrIHN1cnZleSBjb250YWN0XG4gICAgICBpZiAoIWIucmVzb2x2ZWQpIHtcbiAgICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odGhpcy5zdWJTcHJpdGUueCwgdGhpcy5zdWJTcHJpdGUueSwgYi54LCB5KTtcbiAgICAgICAgaWYgKGRpc3QgPCA1NCkge1xuICAgICAgICAgIGIucmVzb2x2ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMub25QcmltYXJ5QmVhY29uU3VydmV5ZWQoYi5lbGV2YXRpb24sIHRydWUpO1xuICAgICAgICB9IGVsc2UgaWYgKGIueCA8IHRoaXMuc3ViU3ByaXRlLnggLSA2NSkge1xuICAgICAgICAgIC8vIFBhc3NlZCBieSAtPiByZW1vdGUgc29uYXIgc2NhbiBzbyBaZXJvLVBhaXIgcGhhc2UgMiBzdGlsbCBsYXVuY2hlcyBzbW9vdGhseVxuICAgICAgICAgIGIucmVzb2x2ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMub25QcmltYXJ5QmVhY29uU3VydmV5ZWQoYi5lbGV2YXRpb24sIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoYi54IDwgLTkwIHx8IChiLnJlc29sdmVkICYmIGIueCA8IHRoaXMuc3ViU3ByaXRlLnggLSAxMCkpIHtcbiAgICAgICAgYi5zcHJpdGUuZGVzdHJveSgpO1xuICAgICAgICBiLmJhZGdlQmcuZGVzdHJveSgpO1xuICAgICAgICBiLmJhZGdlVGV4dC5kZXN0cm95KCk7XG4gICAgICAgIGIucmluZy5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMuYmVhY29ucy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblByaW1hcnlCZWFjb25TdXJ2ZXllZChlbGV2OiBudW1iZXIsIGRpcmVjdEhpdDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuemVyb1BhaXJMb2NrZWQgPSB0cnVlO1xuICAgIHNvdW5kTWFuYWdlci5wbGF5KCd3YXlwb2ludCcsIHsgdm9sdW1lOiAwLjggfSk7XG4gICAgaWYgKGRpcmVjdEhpdCkge1xuICAgICAgdGhpcy5zY29yZSArPSAxMDA7XG4gICAgICB0aGlzLnNob3dGZWVkYmFjayhgV0FZUE9JTlQgJHtmb3JtYXRFbGV2YXRpb24oZWxldil9IFNVUlZFWUVEICgrMTAwKSEgTm93IG1hdGNoIGl0cyBvcHBvc2l0ZSFgLCAnIzY3ZThmOScpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjb3JlICs9IDI1O1xuICAgICAgdGhpcy5zaG93RmVlZGJhY2soYFJFTU9URSBTQ0FOICR7Zm9ybWF0RWxldmF0aW9uKGVsZXYpfSAoKzI1KSEgTm93IGZseSB0byBpdHMgb3Bwb3NpdGUhYCwgJyM3ZGQzZmMnKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3VycmVudE1pc3Npb24pIHtcbiAgICAgIHRoaXMubWlzc2lvbkJhbm5lclRleHQuc2V0VGV4dChgWkVSTy1QQUlSIExPQ0tFRDogTWF0Y2ggdGhlIG9wcG9zaXRlIG9mICR7Zm9ybWF0RWxldmF0aW9uKGVsZXYpfSFgKTtcbiAgICAgIHRoaXMubWlzc2lvblN1YlRleHQuc2V0VGV4dChgU2FtZSBkaXN0YW5jZSAoJHtNYXRoLmFicyhlbGV2KX1tKSBvbiB0aGUgb3Bwb3NpdGUgc2lkZSBvZiAwbWApO1xuICAgIH1cbiAgICB0aGlzLm1pc3Npb25TcGF3blRpbWVyID0gMC43O1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVHYXRlQ29sdW1uKHNwZWVkOiBudW1iZXIsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5nYXRlQ29sdW1uO1xuICAgIGlmICghZykgcmV0dXJuO1xuXG4gICAgZy54IC09IHNwZWVkICogZHQ7XG4gICAgZy5ncmFwaGljcy5jbGVhcigpO1xuXG4gICAgY29uc3QgcGxheUggPSB0aGlzLnBsYXlCb3R0b21ZIC0gdGhpcy5wbGF5VG9wWTtcbiAgICBjb25zdCBnYXRlSGFsZkggPSBNYXRoLm1heCgyOCwgcGxheUggKiAwLjA4OCk7XG5cbiAgICAvLyBEcmF3IHZlcnRpY2FsIHRyYW5zbHVjZW50IHNvbmFyIGN1cnRhaW4gbGluZVxuICAgIGcuZ3JhcGhpY3MubGluZVN0eWxlKDIsIDB4MjJkM2VlLCAwLjM1KTtcbiAgICBnLmdyYXBoaWNzLmxpbmVCZXR3ZWVuKGcueCwgdGhpcy5wbGF5VG9wWSwgZy54LCB0aGlzLnBsYXlCb3R0b21ZKTtcblxuICAgIC8vIERyYXcgZWFjaCBvZiB0aGUgMyBwYXNzYWdlIHBvcnRhbHNcbiAgICBmb3IgKGNvbnN0IGMgb2YgZy5jaG9pY2VzKSB7XG4gICAgICBjb25zdCBjeSA9IHRoaXMuZWxldlRvWShjLmVsZXZhdGlvbik7XG4gICAgICBjLm1hcmtlclNwcml0ZS5zZXRQb3NpdGlvbihnLngsIGN5KTtcbiAgICAgIGMuYmFkZ2VUZXh0LnNldFBvc2l0aW9uKGcueCwgY3kgLSBnYXRlSGFsZkggLSAxMik7XG5cbiAgICAgIGNvbnN0IHBvcnRhbENvbG9yID0gZy5yZXNvbHZlZFxuICAgICAgICA/IGMuaXNDb3JyZWN0XG4gICAgICAgICAgPyAweDM0ZDM5OVxuICAgICAgICAgIDogMHhmODcxNzFcbiAgICAgICAgOiAweDM4YmRmODtcblxuICAgICAgLy8gR2xvd2luZyBwb3J0YWwgYXJjaFxuICAgICAgZy5ncmFwaGljcy5maWxsU3R5bGUocG9ydGFsQ29sb3IsIDAuMTUpO1xuICAgICAgZy5ncmFwaGljcy5maWxsUm91bmRlZFJlY3QoZy54IC0gMjQsIGN5IC0gZ2F0ZUhhbGZILCA0OCwgZ2F0ZUhhbGZIICogMiwgMTIpO1xuICAgICAgZy5ncmFwaGljcy5saW5lU3R5bGUoMi41LCBwb3J0YWxDb2xvciwgMC45KTtcbiAgICAgIGcuZ3JhcGhpY3Muc3Ryb2tlUm91bmRlZFJlY3QoZy54IC0gMjQsIGN5IC0gZ2F0ZUhhbGZILCA0OCwgZ2F0ZUhhbGZIICogMiwgMTIpO1xuXG4gICAgICAvLyBCYWRnZSBwaWxsIGJhY2tpbmdcbiAgICAgIGcuZ3JhcGhpY3MuZmlsbFN0eWxlKDB4MDMxODJiLCAwLjkyKTtcbiAgICAgIGcuZ3JhcGhpY3MubGluZVN0eWxlKDEuNSwgcG9ydGFsQ29sb3IsIDAuOTUpO1xuICAgICAgZy5ncmFwaGljcy5maWxsUm91bmRlZFJlY3QoZy54IC0gMzYsIGN5IC0gZ2F0ZUhhbGZIIC0gMjUsIDcyLCAyNiwgNyk7XG4gICAgICBnLmdyYXBoaWNzLnN0cm9rZVJvdW5kZWRSZWN0KGcueCAtIDM2LCBjeSAtIGdhdGVIYWxmSCAtIDI1LCA3MiwgMjYsIDcpO1xuICAgIH1cblxuICAgIC8vIEV2YWx1YXRlIGdhdGUgY3Jvc3NpbmdcbiAgICBpZiAoIWcucmVzb2x2ZWQgJiYgZy54IDw9IHRoaXMuc3ViU3ByaXRlLnggKyAxMikge1xuICAgICAgZy5yZXNvbHZlZCA9IHRydWU7XG4gICAgICBsZXQgYmVzdENob2ljZSA9IGcuY2hvaWNlc1swXTtcbiAgICAgIGxldCBiZXN0RGlzdCA9IEluZmluaXR5O1xuICAgICAgZm9yIChjb25zdCBjIG9mIGcuY2hvaWNlcykge1xuICAgICAgICBjb25zdCBkeSA9IE1hdGguYWJzKHRoaXMuc3ViU3ByaXRlLnkgLSB0aGlzLmVsZXZUb1koYy5lbGV2YXRpb24pKTtcbiAgICAgICAgaWYgKGR5IDwgYmVzdERpc3QpIHtcbiAgICAgICAgICBiZXN0RGlzdCA9IGR5O1xuICAgICAgICAgIGJlc3RDaG9pY2UgPSBjO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IGFsaWduZWQgPSBiZXN0RGlzdCA8PSBnYXRlSGFsZkggKyAyMjtcbiAgICAgIGlmIChhbGlnbmVkICYmIGJlc3RDaG9pY2UuaXNDb3JyZWN0KSB7XG4gICAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuICAgICAgICB0aGlzLnN0cmVha1Rvd2FyZFNoaWVsZCArPSAxO1xuICAgICAgICBjb25zdCBwdHMgPSAyNTAgKyAodGhpcy5zdHJlYWsgLSAxKSAqIDUwO1xuICAgICAgICB0aGlzLnNjb3JlICs9IHB0cztcblxuICAgICAgICBpZiAoZy5taXNzaW9uLmtpbmQgPT09ICd6ZXJvLXBhaXInICYmIGcubWlzc2lvbi5maXJzdEVsZXZhdGlvbiAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgLy8gWmVyby1QYWlyIGJvbnVzOiBpbnN0YW50bHkgcmVjaGFyZ2UgU29uYXIgUGluZyArIG1pcnJvciBhcmMgaGlnaGxpZ2h0IVxuICAgICAgICAgIHRoaXMuc29uYXJDb29sZG93biA9IDA7XG4gICAgICAgICAgdGhpcy5vdmVybGF5LnVwZGF0ZVNvbmFyQnV0dG9uKDApO1xuICAgICAgICAgIHRoaXMubWlycm9yRWxldkEgPSBnLm1pc3Npb24uZmlyc3RFbGV2YXRpb247XG4gICAgICAgICAgdGhpcy5taXJyb3JFbGV2QiA9IC1nLm1pc3Npb24uZmlyc3RFbGV2YXRpb247XG4gICAgICAgICAgdGhpcy5taXJyb3JIaWdobGlnaHRUaW1lciA9IDIuNjtcbiAgICAgICAgICBzb3VuZE1hbmFnZXIucGxheSgnemVyb3BhaXInLCB7IHZvbHVtZTogMC45IH0pO1xuICAgICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKGBaRVJPLVBBSVIgKyR7cHRzfSEgJHtnLm1pc3Npb24uZXhwbGFuYXRpb259IFx1MjAyMiBTT05BUiBDSEFSR0VEIWAsICcjNmVlN2I3Jyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3dheXBvaW50JywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgICAgICAgICB0aGlzLnNob3dGZWVkYmFjayhgU0FGRSBQQVNTQUdFICske3B0c30hICR7Zy5taXNzaW9uLmV4cGxhbmF0aW9ufWAsICcjNmVlN2I3Jyk7XG4gICAgICAgIH1cblxuICAgICAgICAvLyBSZWNoYXJnZSBSZWluZm9yY2VkIEh1bGwgU2hpZWxkIGV2ZXJ5IDIgY29uc2VjdXRpdmUgYWNjdXJhdGUgc3VydmV5c1xuICAgICAgICBpZiAoIXRoaXMuc2hpZWxkQWN0aXZlICYmIHRoaXMuc3RyZWFrVG93YXJkU2hpZWxkID49IDIpIHtcbiAgICAgICAgICB0aGlzLnNoaWVsZEFjdGl2ZSA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zdHJlYWtUb3dhcmRTaGllbGQgPSAwO1xuICAgICAgICB9XG5cbiAgICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYWJzb3JiT3JEYW1hZ2VIdWxsKGcubWlzc2lvbi5leHBsYW5hdGlvbik7XG4gICAgICB9XG5cbiAgICAgIHRoaXMubWlzc2lvbkluZGV4ICs9IDE7XG4gICAgfVxuXG4gICAgaWYgKGcueCA8IC0xMjApIHtcbiAgICAgIGcuZ3JhcGhpY3MuZGVzdHJveSgpO1xuICAgICAgZm9yIChjb25zdCBjIG9mIGcuY2hvaWNlcykge1xuICAgICAgICBjLmJhZGdlVGV4dC5kZXN0cm95KCk7XG4gICAgICAgIGMubWFya2VyU3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZ2F0ZUNvbHVtbiA9IG51bGw7XG4gICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuYWR2YW5jZVRvTmV4dE1pc3Npb24oKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZU9ic3RhY2xlcyhzcGVlZDogbnVtYmVyLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMub2JzdGFjbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBvID0gdGhpcy5vYnN0YWNsZXNbaV07XG4gICAgICBvLnggLT0gc3BlZWQgKiAxLjA4ICogZHQ7XG4gICAgICBjb25zdCB5ID0gdGhpcy5lbGV2VG9ZKG8uZWxldmF0aW9uKTtcbiAgICAgIG8uc3ByaXRlLnNldFBvc2l0aW9uKG8ueCwgeSk7XG4gICAgICBvLnNwcml0ZS5yb3RhdGlvbiArPSBvLnJvdFNwZWVkICogZHQ7XG5cbiAgICAgIGlmICghby5kZXN0cm95ZWQpIHtcbiAgICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4odGhpcy5zdWJTcHJpdGUueCwgdGhpcy5zdWJTcHJpdGUueSwgby54LCB5KTtcbiAgICAgICAgaWYgKGRpc3QgPCBvLnJhZGl1cyArIDI2KSB7XG4gICAgICAgICAgby5kZXN0cm95ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuYWJzb3JiT3JEYW1hZ2VIdWxsKCdVc2UgU29uYXIgUGluZyB0byBjbGVhciBib3VsZGVycyEnKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoby5kZXN0cm95ZWQgfHwgby54IDwgLTgwKSB7XG4gICAgICAgIG8uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5vYnN0YWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlVHJlYXN1cmVzKHNwZWVkOiBudW1iZXIsIGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gdGhpcy50cmVhc3VyZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLnRyZWFzdXJlc1tpXTtcbiAgICAgIHQueCAtPSBzcGVlZCAqIDAuOTIgKiBkdDtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmVsZXZUb1kodC5lbGV2YXRpb24pICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDMuNSArIGkpICogNTtcbiAgICAgIHQuc3ByaXRlLnNldFBvc2l0aW9uKHQueCwgeSk7XG4gICAgICB0LmxhYmVsVGV4dC5zZXRQb3NpdGlvbih0LngsIHkgLSAzMCk7XG5cbiAgICAgIHQuY2xvYWtSaW5nLmNsZWFyKCk7XG4gICAgICBpZiAoIXQucmV2ZWFsZWQpIHtcbiAgICAgICAgY29uc3QgciA9IDE4ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDYpICogNTtcbiAgICAgICAgdC5jbG9ha1JpbmcubGluZVN0eWxlKDIsIDB4MzhiZGY4LCAwLjU1KTtcbiAgICAgICAgdC5jbG9ha1Jpbmcuc3Ryb2tlQ2lyY2xlKHQueCwgeSwgcik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0LmNsb2FrUmluZy5saW5lU3R5bGUoMi41LCAweGZiYmYyNCwgMC44NSk7XG4gICAgICAgIHQuY2xvYWtSaW5nLnN0cm9rZUNpcmNsZSh0LngsIHksIDI2ICsgTWF0aC5zaW4odGhpcy5lbGFwc2VkVGltZSAqIDcpICogMyk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0LnJldmVhbGVkICYmICF0LmNvbGxlY3RlZCkge1xuICAgICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRGlzdGFuY2UuQmV0d2Vlbih0aGlzLnN1YlNwcml0ZS54LCB0aGlzLnN1YlNwcml0ZS55LCB0LngsIHkpO1xuICAgICAgICBpZiAoZGlzdCA8IDQ4KSB7XG4gICAgICAgICAgdC5jb2xsZWN0ZWQgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuc2NvcmUgKz0gMjAwO1xuICAgICAgICAgIGlmICghdGhpcy5zaGllbGRBY3RpdmUpIHtcbiAgICAgICAgICAgIHRoaXMuc2hpZWxkQWN0aXZlID0gdHJ1ZTtcbiAgICAgICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKCdERUVQLVNFQSBSRUxJQyArMjAwIFx1MjAyMiBSRUlORk9SQ0VEIEhVTEwgUkVDSEFSR0VEIScsICcjZmRlNjhhJyk7XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIHRoaXMuc2hvd0ZlZWRiYWNrKCdERUVQLVNFQSBSRUxJQyBESVNDT1ZFUkVEICsyMDAhJywgJyNmZGU2OGEnKTtcbiAgICAgICAgICB9XG4gICAgICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3RyZWFzdXJlJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICAgICAgdGhpcy5wZXJzaXN0UHJvZ3Jlc3MoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodC5jb2xsZWN0ZWQgfHwgdC54IDwgLTkwKSB7XG4gICAgICAgIHQuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdC5jbG9ha1JpbmcuZGVzdHJveSgpO1xuICAgICAgICB0LmxhYmVsVGV4dC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMudHJlYXN1cmVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBsdW1lcyhzcGVlZDogbnVtYmVyLCBkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGx1bWVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wbHVtZXNbaV07XG4gICAgICBwLnggLT0gc3BlZWQgKiAwLjg1ICogZHQ7XG4gICAgICBwLnBoYXNlICs9IGR0ICogNC41O1xuXG4gICAgICBjb25zdCB0b3BZID0gdGhpcy5lbGV2VG9ZKHAudG9wRWxldmF0aW9uKTtcbiAgICAgIGNvbnN0IGJvdFkgPSB0aGlzLnBsYXlCb3R0b21ZO1xuICAgICAgcC5sYWJlbC5zZXRQb3NpdGlvbihwLngsIGJvdFkgLSA4KTtcblxuICAgICAgcC5ncmFwaGljcy5jbGVhcigpO1xuICAgICAgLy8gUmlzaW5nIHRoZXJtYWwgc2hpbW1lciBjb2x1bW5cbiAgICAgIHAuZ3JhcGhpY3MuZmlsbFN0eWxlKDB4Zjk3MzE2LCAwLjE0KTtcbiAgICAgIHAuZ3JhcGhpY3MuZmlsbFJlY3QocC54IC0gcC53aWR0aCAqIDAuNDUsIHRvcFksIHAud2lkdGggKiAwLjksIGJvdFkgLSB0b3BZKTtcbiAgICAgIHAuZ3JhcGhpY3MubGluZVN0eWxlKDIsIDB4ZmRiYTc0LCAwLjQ1KTtcbiAgICAgIHAuZ3JhcGhpY3MubGluZUJldHdlZW4ocC54IC0gcC53aWR0aCAqIDAuNDIsIHRvcFksIHAueCAtIHAud2lkdGggKiAwLjQyLCBib3RZKTtcbiAgICAgIHAuZ3JhcGhpY3MubGluZUJldHdlZW4ocC54ICsgcC53aWR0aCAqIDAuNDIsIHRvcFksIHAueCArIHAud2lkdGggKiAwLjQyLCBib3RZKTtcblxuICAgICAgLy8gQW5pbWF0ZWQgcmlzaW5nIGJ1YmJsZXMgaW5zaWRlIHBsdW1lXG4gICAgICBmb3IgKGxldCBiID0gMDsgYiA8IDY7IGIrKykge1xuICAgICAgICBjb25zdCBwcm9nID0gKChwLnBoYXNlICogMC4zMiArIGIgLyA2KSAlIDEpO1xuICAgICAgICBjb25zdCBieSA9IGJvdFkgLSBwcm9nICogKGJvdFkgLSB0b3BZKTtcbiAgICAgICAgY29uc3QgYnggPSBwLnggKyBNYXRoLnNpbihwLnBoYXNlICsgYiAqIDIuMSkgKiAocC53aWR0aCAqIDAuMjgpO1xuICAgICAgICBwLmdyYXBoaWNzLmZpbGxTdHlsZSgweGZkZTY4YSwgMC42NSAqICgxIC0gcHJvZyAqIDAuNSkpO1xuICAgICAgICBwLmdyYXBoaWNzLmZpbGxDaXJjbGUoYngsIGJ5LCAzICsgKDEgLSBwcm9nKSAqIDMuNSk7XG4gICAgICB9XG5cbiAgICAgIGlmIChwLnggPCAtMTAwKSB7XG4gICAgICAgIHAuZ3JhcGhpY3MuZGVzdHJveSgpO1xuICAgICAgICBwLmxhYmVsLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5wbHVtZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlU29uYXJXYXZlcyhkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5meEdmeC5jbGVhcigpO1xuXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuc29uYXJXYXZlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgdyA9IHRoaXMuc29uYXJXYXZlc1tpXTtcbiAgICAgIHcucmFkaXVzICs9IDUyMCAqIGR0O1xuICAgICAgdy5hbHBoYSA9IE1hdGgubWF4KDAsIDEgLSB3LnJhZGl1cyAvIHcubWF4UmFkaXVzKTtcblxuICAgICAgLy8gRHJhdyBsdW1pbm91cyBleHBhbmRpbmcgZHVhbCBzb25hciByaW5nc1xuICAgICAgdGhpcy5meEdmeC5saW5lU3R5bGUoNCwgMHgyMmQzZWUsIHcuYWxwaGEgKiAwLjk1KTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKHcueCwgdy55LCB3LnJhZGl1cyk7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgyLCAweDZlZTdiNywgdy5hbHBoYSAqIDAuNik7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZSh3LngsIHcueSwgTWF0aC5tYXgoNCwgdy5yYWRpdXMgLSAxNCkpO1xuXG4gICAgICAvLyBDbGVhciBuZWFyYnkgYm91bGRlcnMhXG4gICAgICBmb3IgKGNvbnN0IG8gb2YgdGhpcy5vYnN0YWNsZXMpIHtcbiAgICAgICAgaWYgKG8uZGVzdHJveWVkKSBjb250aW51ZTtcbiAgICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ody54LCB3LnksIG8ueCwgby5zcHJpdGUueSk7XG4gICAgICAgIGlmIChkaXN0IDw9IHcucmFkaXVzICsgby5yYWRpdXMpIHtcbiAgICAgICAgICBvLmRlc3Ryb3llZCA9IHRydWU7XG4gICAgICAgICAgdGhpcy5zY29yZSArPSA1MDtcbiAgICAgICAgICB0aGlzLnNob3dGZWVkYmFjaygnU09OQVIgQ0xFQVJFRCBCT1VMREVSICs1MCEnLCAnIzY3ZThmOScpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIC8vIERlY2xvYWsgaGlkZGVuIGRlZXAtc2VhIHRyZWFzdXJlcyFcbiAgICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLnRyZWFzdXJlcykge1xuICAgICAgICBpZiAodC5yZXZlYWxlZCB8fCB0LmNvbGxlY3RlZCkgY29udGludWU7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHcueCwgdy55LCB0LngsIHQuc3ByaXRlLnkpO1xuICAgICAgICBpZiAoZGlzdCA8PSB3LnJhZGl1cyArIDMyKSB7XG4gICAgICAgICAgdC5yZXZlYWxlZCA9IHRydWU7XG4gICAgICAgICAgdC5zcHJpdGUuc2V0QWxwaGEoMSk7XG4gICAgICAgICAgdC5sYWJlbFRleHQuc2V0VGV4dCgnKzIwMCBSRUxJQycpLnNldENvbG9yKCcjZmRlNjhhJyk7XG4gICAgICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3RyZWFzdXJlJywgeyB2b2x1bWU6IDAuNjUsIHJhdGU6IDEuMTUgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKHcucmFkaXVzID49IHcubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMuc29uYXJXYXZlcy5zcGxpY2UoaSwgMSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3V29ybGRPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLndvcmxkT3ZlcmxheUdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBTdWJ0bGUgaG9yaXpvbnRhbCBpbnRlZ2VyIGdyaWRsaW5lcyBldmVyeSAxMG1cbiAgICBmb3IgKGNvbnN0IGUgb2YgWzIwLCAxMCwgLTEwLCAtMjBdKSB7XG4gICAgICBjb25zdCB5ID0gdGhpcy5lbGV2VG9ZKGUpO1xuICAgICAgZy5saW5lU3R5bGUoMSwgZSA+IDAgPyAweDM0ZDM5OSA6IDB4MzhiZGY4LCAwLjE0KTtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5wbGF5TGVmdFgsIHksIHRoaXMudmlld1csIHkpO1xuICAgIH1cblxuICAgIC8vIEFuaW1hdGVkIGx1bWlub3VzIDBtIFNlYSBMZXZlbCBIb3Jpem9uIFdhdmVcbiAgICBjb25zdCB6ZXJvWSA9IHRoaXMuZWxldlRvWSgwKTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweDY3ZThmOSwgMC44NSk7XG4gICAgZy5iZWdpblBhdGgoKTtcbiAgICBjb25zdCBzdGVwID0gMjg7XG4gICAgZm9yIChsZXQgeCA9IHRoaXMucGxheUxlZnRYOyB4IDw9IHRoaXMudmlld1cgKyBzdGVwOyB4ICs9IHN0ZXApIHtcbiAgICAgIGNvbnN0IHdhdmVZID0gemVyb1kgKyBNYXRoLnNpbih4ICogMC4wMiArIHRoaXMuZWxhcHNlZFRpbWUgKiAzLjIpICogMztcbiAgICAgIGlmICh4ID09PSB0aGlzLnBsYXlMZWZ0WCkgZy5tb3ZlVG8oeCwgd2F2ZVkpO1xuICAgICAgZWxzZSBnLmxpbmVUbyh4LCB3YXZlWSk7XG4gICAgfVxuICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgLy8gU3VidGxlIGRlZXAtd2F0ZXIgdGludCBiZWxvdyAwbVxuICAgIGcuZmlsbFN0eWxlKDB4MDIxYjMzLCAwLjE4KTtcbiAgICBnLmZpbGxSZWN0KHRoaXMucGxheUxlZnRYLCB6ZXJvWSwgdGhpcy52aWV3VyAtIHRoaXMucGxheUxlZnRYLCB0aGlzLnBsYXlCb3R0b21ZIC0gemVyb1kgKyAzMCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdTdWJTaGllbGQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuc3ViU2hpZWxkR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAoIXRoaXMuc2hpZWxkQWN0aXZlKSByZXR1cm47XG5cbiAgICBjb25zdCBwdWxzZSA9IDAuNDIgKyBNYXRoLnNpbih0aGlzLmVsYXBzZWRUaW1lICogNCkgKiAwLjE1O1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZGU2OGEsIHB1bHNlKTtcbiAgICBnLnN0cm9rZUVsbGlwc2UodGhpcy5zdWJTcHJpdGUueCwgdGhpcy5zdWJTcHJpdGUueSwgMTE0LCA2Mik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDY3ZThmOSwgcHVsc2UgKiAwLjc1KTtcbiAgICBnLnN0cm9rZUVsbGlwc2UodGhpcy5zdWJTcHJpdGUueCwgdGhpcy5zdWJTcHJpdGUueSwgMTIyLCA2OCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdUb3VjaEd1aWRlKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLnRvdWNoR3VpZGVHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGlmICghdGhpcy5wb2ludGVyQWN0aXZlIHx8IHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgdHkgPSB0aGlzLmVsZXZUb1kodGhpcy5wb2ludGVyVGFyZ2V0RWxldik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDY3ZThmOSwgMC41NSk7XG4gICAgZy5saW5lQmV0d2Vlbih0aGlzLnBsYXlMZWZ0WCwgdHksIHRoaXMuc3ViU3ByaXRlLnggLSA0MCwgdHkpO1xuICAgIGcuZmlsbFN0eWxlKDB4NjdlOGY5LCAwLjc1KTtcbiAgICBnLmZpbGxDaXJjbGUodGhpcy5zdWJTcHJpdGUueCAtIDQwLCB0eSwgNCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdIdWQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuaHVkR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB0aGlzLnZpZXdIIDwgNDYwIHx8IHRoaXMudmlld1cgPCA3NjA7XG5cbiAgICAvLyAxLiBWZXJ0aWNhbCBOdW1iZXItTGluZSBEZXB0aCBHYXVnZSBCYWNraW5nIFBsYXRlXG4gICAgY29uc3QgcGFuZWxMZWZ0ID0gODtcbiAgICBjb25zdCBwYW5lbFcgPSB0aGlzLnBsYXlMZWZ0WCAtIDEyO1xuICAgIGcuZmlsbFN0eWxlKDB4MDMxNjI5LCAwLjg0KTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MjJkM2VlLCAwLjUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KHBhbmVsTGVmdCwgdGhpcy5wbGF5VG9wWSAtIDEyLCBwYW5lbFcsIHRoaXMucGxheUJvdHRvbVkgLSB0aGlzLnBsYXlUb3BZICsgMjQsIDEyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHBhbmVsTGVmdCwgdGhpcy5wbGF5VG9wWSAtIDEyLCBwYW5lbFcsIHRoaXMucGxheUJvdHRvbVkgLSB0aGlzLnBsYXlUb3BZICsgMjQsIDEyKTtcblxuICAgIC8vIFZlcnRpY2FsIHNwaW5lXG4gICAgZy5saW5lU3R5bGUoMiwgMHgzOGJkZjgsIDAuNyk7XG4gICAgZy5saW5lQmV0d2Vlbih0aGlzLmdhdWdlWCwgdGhpcy5wbGF5VG9wWSwgdGhpcy5nYXVnZVgsIHRoaXMucGxheUJvdHRvbVkpO1xuXG4gICAgLy8gTWlub3IgdGlja3MgZXZlcnkgMm0sIG1ham9yIHRpY2tzIGV2ZXJ5IDVtXG4gICAgZm9yIChsZXQgZSA9IE1JTl9FTEVWOyBlIDw9IE1BWF9FTEVWOyBlICs9IDIpIHtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmVsZXZUb1koZSk7XG4gICAgICBjb25zdCBpc01ham9yID0gZSAlIDUgPT09IDA7XG4gICAgICBjb25zdCBpc1plcm8gPSBlID09PSAwO1xuICAgICAgZy5saW5lU3R5bGUoaXNaZXJvID8gMyA6IGlzTWFqb3IgPyAyIDogMSwgaXNaZXJvID8gMHg2N2U4ZjkgOiBlID4gMCA/IDB4MzRkMzk5IDogMHg2MGE1ZmEsIGlzWmVybyA/IDEgOiAwLjcpO1xuICAgICAgZy5saW5lQmV0d2Vlbih0aGlzLmdhdWdlWCAtIChpc1plcm8gPyA2IDogaXNNYWpvciA/IDUgOiAzKSwgeSwgdGhpcy5nYXVnZVggKyAoaXNaZXJvID8gMTQgOiBpc01ham9yID8gOCA6IDQpLCB5KTtcbiAgICB9XG5cbiAgICAvLyBIaWdobGlnaHQgbWlzc2lvbiByZWZlcmVuY2UgZWxldmF0aW9ucyAoZS5nLiBaZXJvLVBhaXIgbG9ja2VkIHBvaW50IG9yIERpc3RhbmNlIHNwYW4pXG4gICAgaWYgKHRoaXMuY3VycmVudE1pc3Npb24gJiYgdGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCByZWZzID0gdGhpcy5jdXJyZW50TWlzc2lvbi5yZWZlcmVuY2VFbGV2YXRpb25zO1xuICAgICAgaWYgKHJlZnMubGVuZ3RoID09PSAyKSB7XG4gICAgICAgIGNvbnN0IHlBID0gdGhpcy5lbGV2VG9ZKHJlZnNbMF0pO1xuICAgICAgICBjb25zdCB5QiA9IHRoaXMuZWxldlRvWShyZWZzWzFdKTtcbiAgICAgICAgZy5saW5lU3R5bGUoNCwgMHhmYmJmMjQsIDAuODUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuZ2F1Z2VYICsgMTAsIHlBLCB0aGlzLmdhdWdlWCArIDEwLCB5Qik7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4ZmJiZjI0LCAxKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHRoaXMuZ2F1Z2VYICsgMTAsIHlBLCA1KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHRoaXMuZ2F1Z2VYICsgMTAsIHlCLCA1KTtcbiAgICAgIH0gZWxzZSBpZiAocmVmcy5sZW5ndGggPT09IDEgJiYgcmVmc1swXSAhPT0gMCkge1xuICAgICAgICBjb25zdCB5UmVmID0gdGhpcy5lbGV2VG9ZKHJlZnNbMF0pO1xuICAgICAgICBnLmZpbGxTdHlsZSgweDM0ZDM5OSwgMSk7XG4gICAgICAgIGcuZmlsbENpcmNsZSh0aGlzLmdhdWdlWCArIDgsIHlSZWYsIDUpO1xuICAgICAgICAvLyBNaXJyb3IgZGFzaGVkIGhpbnQgdG8gMG1cbiAgICAgICAgZy5saW5lU3R5bGUoMiwgMHgzNGQzOTksIDAuNjUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuZ2F1Z2VYICsgOCwgeVJlZiwgdGhpcy5nYXVnZVggKyA4LCB0aGlzLmVsZXZUb1koMCkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFplcm8tUGFpciBDZWxlYnJhdGlvbiBNaXJyb3IgQXJjIG9uIERlcHRoIEdhdWdlXG4gICAgaWYgKHRoaXMubWlycm9ySGlnaGxpZ2h0VGltZXIgPiAwKSB7XG4gICAgICBjb25zdCB5QSA9IHRoaXMuZWxldlRvWSh0aGlzLm1pcnJvckVsZXZBKTtcbiAgICAgIGNvbnN0IHlCID0gdGhpcy5lbGV2VG9ZKHRoaXMubWlycm9yRWxldkIpO1xuICAgICAgZy5saW5lU3R5bGUoNCwgMHg2ZWU3YjcsIE1hdGgubWluKDEsIHRoaXMubWlycm9ySGlnaGxpZ2h0VGltZXIpKTtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5nYXVnZVggKyAxMiwgeUEsIHRoaXMuZ2F1Z2VYICsgMTIsIHlCKTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4NmVlN2I3LCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZSh0aGlzLmdhdWdlWCArIDEyLCB5QSwgNik7XG4gICAgICBnLmZpbGxDaXJjbGUodGhpcy5nYXVnZVggKyAxMiwgeUIsIDYpO1xuICAgIH1cblxuICAgIC8vIExpdmUgU3VibWFyaW5lIEVsZXZhdGlvbiBQb2ludGVyIG9uIERlcHRoIEdhdWdlIChkcmF3biBhYm92ZSB0aWNrIGxhYmVscylcbiAgICB0aGlzLmh1ZFBvaW50ZXJHZnguY2xlYXIoKTtcbiAgICBjb25zdCBzdWJFbGV2Um91bmRlZCA9IE1hdGgucm91bmQodGhpcy5zdWJFbGV2YXRpb24pO1xuICAgIGNvbnN0IHN1YlkgPSB0aGlzLmVsZXZUb1kodGhpcy5zdWJFbGV2YXRpb24pO1xuICAgIHRoaXMuaHVkUG9pbnRlckdmeC5maWxsU3R5bGUoMHgyMmQzZWUsIDAuOTgpO1xuICAgIHRoaXMuaHVkUG9pbnRlckdmeC5saW5lU3R5bGUoMS41LCAweGVjZmVmZiwgMC45KTtcbiAgICB0aGlzLmh1ZFBvaW50ZXJHZnguZmlsbFJvdW5kZWRSZWN0KHBhbmVsTGVmdCArIDQsIHN1YlkgLSAxMiwgcGFuZWxXIC0gOCwgMjQsIDYpO1xuICAgIHRoaXMuaHVkUG9pbnRlckdmeC5zdHJva2VSb3VuZGVkUmVjdChwYW5lbExlZnQgKyA0LCBzdWJZIC0gMTIsIHBhbmVsVyAtIDgsIDI0LCA2KTtcbiAgICB0aGlzLnN1YkRlcHRoTGFiZWwuc2V0UG9zaXRpb24ocGFuZWxMZWZ0ICsgcGFuZWxXICogMC41LCBzdWJZKS5zZXRUZXh0KGZvcm1hdEVsZXZhdGlvbihzdWJFbGV2Um91bmRlZCkpO1xuXG4gICAgLy8gMi4gVG9wIFRlbGVtZXRyeSBQbGF0ZSAob25seSBkdXJpbmcgcGxheWluZylcbiAgICBjb25zdCBzaG93SHVkID0gdGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFZpc2libGUoc2hvd0h1ZCk7XG4gICAgdGhpcy5odWRIdWxsVGV4dC5zZXRWaXNpYmxlKHNob3dIdWQpO1xuICAgIHRoaXMuaHVkU2hpZWxkVGV4dC5zZXRWaXNpYmxlKHNob3dIdWQpO1xuICAgIHRoaXMuaHVkTWlzc2lvbkNvdW50VGV4dC5zZXRWaXNpYmxlKHNob3dIdWQpO1xuICAgIHRoaXMubWlzc2lvbkJhbm5lclRleHQuc2V0VmlzaWJsZShzaG93SHVkKTtcbiAgICB0aGlzLm1pc3Npb25TdWJUZXh0LnNldFZpc2libGUoc2hvd0h1ZCk7XG5cbiAgICBpZiAoc2hvd0h1ZCkge1xuICAgICAgY29uc3QgdG9wUGxhdGVMZWZ0ID0gY29tcGFjdCA/IDU4IDogNjY7XG4gICAgICBjb25zdCB0b3BQbGF0ZVcgPSB0aGlzLnZpZXdXIC0gdG9wUGxhdGVMZWZ0IC0gMTIyO1xuICAgICAgZy5maWxsU3R5bGUoMHgwMzE2MjksIDAuODIpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC40NSk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdCh0b3BQbGF0ZUxlZnQsIDYsIE1hdGgubWF4KDE4MCwgdG9wUGxhdGVXKSwgY29tcGFjdCA/IDI2IDogMzQsIDEwKTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodG9wUGxhdGVMZWZ0LCA2LCBNYXRoLm1heCgxODAsIHRvcFBsYXRlVyksIGNvbXBhY3QgPyAyNiA6IDM0LCAxMCk7XG5cbiAgICAgIC8vIE1pc3Npb24gUHJvbXB0IFBsYXRlXG4gICAgICBpZiAodGhpcy5taXNzaW9uQmFubmVyVGV4dC50ZXh0KSB7XG4gICAgICAgIGNvbnN0IGF2YWlsVyA9IHRoaXMudmlld1cgLSB0aGlzLnBsYXlMZWZ0WCAtIDEzODtcbiAgICAgICAgY29uc3QgYmFubmVyVyA9IE1hdGgubWluKGF2YWlsVywgNjAwKTtcbiAgICAgICAgY29uc3QgYmFubmVyWCA9ICh0aGlzLnBsYXlMZWZ0WCArICh0aGlzLnZpZXdXIC0gMTI2KSkgKiAwLjUgLSBiYW5uZXJXICogMC41O1xuICAgICAgICBjb25zdCBiYW5uZXJZID0gY29tcGFjdCA/IDM2IDogNDY7XG4gICAgICAgIGNvbnN0IGJhbm5lckggPSBjb21wYWN0ID8gNDIgOiA1NDtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgwNDFkMzYsIDAuODgpO1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MzhiZGY4LCAwLjcyKTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoYmFubmVyWCwgYmFubmVyWSwgYmFubmVyVywgYmFubmVySCwgMTApO1xuICAgICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGJhbm5lclgsIGJhbm5lclksIGJhbm5lclcsIGJhbm5lckgsIDEwKTtcbiAgICAgIH1cblxuICAgICAgLy8gU3luYyB0ZWxlbWV0cnkgY29weVxuICAgICAgdGhpcy5odWRTY29yZVRleHQuc2V0VGV4dChgU0NPUkUgJHt0aGlzLnNjb3JlfSAgfCAgU1RSRUFLICR7dGhpcy5zdHJlYWt9eGApO1xuICAgICAgY29uc3QgaGVhcnRzID0gJ1x1MjVDRicucmVwZWF0KHRoaXMubGl2ZXMpICsgJ1x1MjVDQicucmVwZWF0KE1hdGgubWF4KDAsIE1BWF9MSVZFUyAtIHRoaXMubGl2ZXMpKTtcbiAgICAgIHRoaXMuaHVkSHVsbFRleHQuc2V0VGV4dChgSFVMTCAke2hlYXJ0c31gKS5zZXRDb2xvcih0aGlzLmxpdmVzIDw9IDEgPyAnI2Y4NzE3MScgOiAnIzM0ZDM5OScpO1xuICAgICAgdGhpcy5odWRTaGllbGRUZXh0XG4gICAgICAgIC5zZXRUZXh0KHRoaXMuc2hpZWxkQWN0aXZlID8gJ1NISUVMRCBSRUFEWScgOiAnU0hJRUxEIERPV04nKVxuICAgICAgICAuc2V0Q29sb3IodGhpcy5zaGllbGRBY3RpdmUgPyAnI2ZkZTY4YScgOiAnIzk0YTNiOCcpO1xuICAgICAgdGhpcy5odWRNaXNzaW9uQ291bnRUZXh0LnNldFRleHQoYE1JU1NJT04gJHtNYXRoLm1pbih0aGlzLm1pc3Npb25JbmRleCArIDEsIFRPVEFMX01JU1NJT05TKX0vJHtUT1RBTF9NSVNTSU9OU31gKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuU3RhdGUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgbGl2ZXM6IHRoaXMubGl2ZXMsXG4gICAgICBzaGllbGRBY3RpdmU6IHRoaXMuc2hpZWxkQWN0aXZlLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIG1pc3Npb25JbmRleDogdGhpcy5taXNzaW9uSW5kZXgsXG4gICAgICB0b3RhbE1pc3Npb25zOiBUT1RBTF9NSVNTSU9OUyxcbiAgICAgIG1pc3Npb25LaW5kOiB0aGlzLmN1cnJlbnRNaXNzaW9uPy5raW5kID8/IG51bGwsXG4gICAgICBtaXNzaW9uUHJvbXB0OiB0aGlzLmN1cnJlbnRNaXNzaW9uPy5wcm9tcHQgPz8gJycsXG4gICAgICBzb25hckNvb2xkb3duOiBOdW1iZXIodGhpcy5zb25hckNvb2xkb3duLnRvRml4ZWQoMikpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5zdWJTcHJpdGU/LnggPz8gdGhpcy5zdWJYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLnN1YlNwcml0ZT8ueSA/PyB0aGlzLmVsZXZUb1koMCkpLFxuICAgICAgICBlbGV2YXRpb246IE1hdGgucm91bmQodGhpcy5zdWJFbGV2YXRpb24pLFxuICAgICAgICB2eTogTnVtYmVyKHRoaXMuc3ViVmVsRWxldi50b0ZpeGVkKDIpKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVnaXN0ZXJXaW5kb3dHYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IHNjZW5lID0gdGhpcztcbiAgICB3aW5kb3cuZ2FtZSA9IHtcbiAgICAgIGdldCBzdGF0ZSgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgICAgIHJldHVybiBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICAgIH1cbiAgICAgIH0sXG4gICAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgICAgc2NlbmUuaXNQYXVzZWQgPSB0cnVlO1xuICAgICAgfSxcbiAgICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgICAgc2NlbmUuaXNQYXVzZWQgPSBmYWxzZTtcbiAgICAgIH0sXG4gICAgICBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgICAgIHNjZW5lLnN0YXJ0TmV3UnVuKCk7XG4gICAgICB9LFxuICAgICAgdHJpZ2dlclNvbmFyKCk6IHZvaWQge1xuICAgICAgICBzY2VuZS50cmlnZ2VyU29uYXIoKTtcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7IEdhdGVDaG9pY2UsIE1hdGhNaXNzaW9uIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgVE9UQUxfTUlTU0lPTlMgPSAxMDtcblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEVsZXZhdGlvbihuOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAobiA+IDApIHJldHVybiBgKyR7bn1tYDtcbiAgaWYgKG4gPCAwKSByZXR1cm4gYFx1MjIxMiR7TWF0aC5hYnMobil9bWA7XG4gIHJldHVybiAnMG0nO1xufVxuXG5mdW5jdGlvbiBzaHVmZmxlPFQ+KGFycjogVFtdKTogVFtdIHtcbiAgY29uc3Qgb3V0ID0gWy4uLmFycl07XG4gIGZvciAobGV0IGkgPSBvdXQubGVuZ3RoIC0gMTsgaSA+IDA7IGktLSkge1xuICAgIGNvbnN0IGogPSBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAoaSArIDEpKTtcbiAgICBbb3V0W2ldLCBvdXRbal1dID0gW291dFtqXSwgb3V0W2ldXTtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuXG5mdW5jdGlvbiBwaWNrSW50KG1pbjogbnVtYmVyLCBtYXg6IG51bWJlciwgZXhjbHVkZTogbnVtYmVyW10gPSBbXSk6IG51bWJlciB7XG4gIGZvciAobGV0IHRyaWVzID0gMDsgdHJpZXMgPCA0MDsgdHJpZXMrKykge1xuICAgIGNvbnN0IHZhbCA9IG1pbiArIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChtYXggLSBtaW4gKyAxKSk7XG4gICAgaWYgKCFleGNsdWRlLmluY2x1ZGVzKHZhbCkpIHJldHVybiB2YWw7XG4gIH1cbiAgcmV0dXJuIG1pbjtcbn1cblxuLyoqXG4gKiBHZW5lcmF0ZXMgYSBiYWxhbmNlZCAxMC1taXNzaW9uIEdyYWRlIDYgZXhwZWRpdGlvbiBjb3ZlcmluZzpcbiAqIDEuIFplcm8tUGFpciBPcHBvc2l0ZSBFbGV2YXRpb25zICgrbiA8LT4gLW4pXG4gKiAyLiBBYnNvbHV0ZS1WYWx1ZSBEaXN0YW5jZSBmcm9tIDBtICh8ZGVwdGh8ID0gaylcbiAqIDMuIENvbXBhcmluZyBBYnNvbHV0ZSBWYWx1ZXMgKGZhcnRoZXN0L2Nsb3Nlc3QgdG8gMG0sIHRhcmdldGluZyB0aGUgbmVnYXRpdmUtbWFnbml0dWRlIHRyYXApXG4gKiA0LiBBYnNvbHV0ZS1WYWx1ZSBEaXN0YW5jZSBCZXR3ZWVuIFR3byBEZXB0aHMgKHxhIC0gYnwpXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBidWlsZEV4cGVkaXRpb25NaXNzaW9ucygpOiBNYXRoTWlzc2lvbltdIHtcbiAgY29uc3Qgc2VxdWVuY2U6IEFycmF5PE1hdGhNaXNzaW9uWydraW5kJ10+ID0gW1xuICAgICd6ZXJvLXBhaXInLFxuICAgICdhYnMtZXhhY3QnLFxuICAgICdhYnMtY29tcGFyZScsXG4gICAgJ3plcm8tcGFpcicsXG4gICAgJ2Ficy1kaXN0YW5jZScsXG4gICAgJ2Ficy1jb21wYXJlJyxcbiAgICAnemVyby1wYWlyJyxcbiAgICAnYWJzLWRpc3RhbmNlJyxcbiAgICAnYWJzLWV4YWN0JyxcbiAgICAnYWJzLWRpc3RhbmNlJyxcbiAgXTtcblxuICByZXR1cm4gc2VxdWVuY2UubWFwKChraW5kLCBpZHgpID0+IGNyZWF0ZU1pc3Npb24oaWR4ICsgMSwga2luZCkpO1xufVxuXG5mdW5jdGlvbiBjcmVhdGVNaXNzaW9uKGlkOiBudW1iZXIsIGtpbmQ6IE1hdGhNaXNzaW9uWydraW5kJ10pOiBNYXRoTWlzc2lvbiB7XG4gIGlmIChraW5kID09PSAnemVyby1wYWlyJykge1xuICAgIGNvbnN0IG1hZyA9IHBpY2tJbnQoOCwgMjIpO1xuICAgIGNvbnN0IHN0YXJ0UG9zaXRpdmUgPSBpZCAlIDIgPT09IDE7XG4gICAgY29uc3QgZmlyc3QgPSBzdGFydFBvc2l0aXZlID8gbWFnIDogLW1hZztcbiAgICBjb25zdCBvcHBvc2l0ZSA9IC1maXJzdDtcblxuICAgIC8vIERpc3RyYWN0b3JzOiBzYW1lLXNpZ24gdHJhcCwgYW5kIGEgd3JvbmcgbWFnbml0dWRlIG9uIHRoZSB0YXJnZXQgc2lkZVxuICAgIGNvbnN0IHdyb25nTWFnID0gb3Bwb3NpdGUgPiAwXG4gICAgICA/IHBpY2tJbnQoNCwgMjQsIFttYWcsIE1hdGguYWJzKG1hZyAtIDIpLCBNYXRoLmFicyhtYWcgKyAyKV0pXG4gICAgICA6IC1waWNrSW50KDQsIDI0LCBbbWFnLCBNYXRoLmFicyhtYWcgLSAyKSwgTWF0aC5hYnMobWFnICsgMildKTtcblxuICAgIGNvbnN0IHJhd0Nob2ljZXM6IEdhdGVDaG9pY2VbXSA9IFtcbiAgICAgIHsgZWxldmF0aW9uOiBvcHBvc2l0ZSwgbGFiZWw6IGZvcm1hdEVsZXZhdGlvbihvcHBvc2l0ZSksIGlzQ29ycmVjdDogdHJ1ZSB9LFxuICAgICAgeyBlbGV2YXRpb246IGZpcnN0LCBsYWJlbDogZm9ybWF0RWxldmF0aW9uKGZpcnN0KSwgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgeyBlbGV2YXRpb246IHdyb25nTWFnLCBsYWJlbDogZm9ybWF0RWxldmF0aW9uKHdyb25nTWFnKSwgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgIF07XG4gICAgLy8gRW5zdXJlIHZlcnRpY2FsIHNlcGFyYXRpb24gYmV0d2VlbiB0aGUgMyBjaG9pY2VzICg+PSA4bSBhcGFydClcbiAgICBjb25zdCBzZXBhcmF0ZWQgPSBlbmZvcmNlRWxldmF0aW9uU3BhY2luZyhyYXdDaG9pY2VzKTtcblxuICAgIHJldHVybiB7XG4gICAgICBpZCxcbiAgICAgIGtpbmQsXG4gICAgICBwcm9tcHQ6IGBaRVJPLVBBSVI6IFN1cnZleSAke2Zvcm1hdEVsZXZhdGlvbihmaXJzdCl9LCB0aGVuIG1hdGNoIGl0cyBvcHBvc2l0ZSFgLFxuICAgICAgc3ViUHJvbXB0OiBgRXF1aWRpc3RhbnQgZnJvbSAwbSBvbiB0aGUgb3Bwb3NpdGUgc2lkZWAsXG4gICAgICBleHBsYW5hdGlvbjogYE9wcG9zaXRlIG9mICR7Zm9ybWF0RWxldmF0aW9uKGZpcnN0KX0gaXMgJHtmb3JtYXRFbGV2YXRpb24ob3Bwb3NpdGUpfSAoYm90aCAke21hZ31tIGZyb20gMG0pYCxcbiAgICAgIGZpcnN0RWxldmF0aW9uOiBmaXJzdCxcbiAgICAgIHRhcmdldEVsZXZhdGlvbjogb3Bwb3NpdGUsXG4gICAgICByZWZlcmVuY2VFbGV2YXRpb25zOiBbZmlyc3RdLFxuICAgICAgY2hvaWNlczogc2VwYXJhdGVkLFxuICAgIH07XG4gIH1cblxuICBpZiAoa2luZCA9PT0gJ2Ficy1leGFjdCcpIHtcbiAgICBjb25zdCBkaXN0ID0gcGlja0ludCgxMCwgMjIpO1xuICAgIGNvbnN0IHdhbnRCZWxvdyA9IE1hdGgucmFuZG9tKCkgPCAwLjY1O1xuICAgIGNvbnN0IGNvcnJlY3RFbGV2ID0gd2FudEJlbG93ID8gLWRpc3QgOiBkaXN0O1xuICAgIGNvbnN0IHNpZGVXb3JkID0gd2FudEJlbG93ID8gJ0JFTE9XJyA6ICdBQk9WRSc7XG5cbiAgICAvLyBEaXN0cmFjdG9yczogb3Bwb3NpdGUgc2lnbiAod3Jvbmcgc2lkZSkgYW5kIHdyb25nIGRpc3RhbmNlIG9uIHJpZ2h0IHNpZGVcbiAgICBjb25zdCB3cm9uZ0Rpc3QgPSBwaWNrSW50KDQsIDI0LCBbZGlzdCwgZGlzdCAtIDIsIGRpc3QgLSAxLCBkaXN0ICsgMSwgZGlzdCArIDJdKTtcbiAgICBjb25zdCB3cm9uZ1NhbWVTaWRlID0gd2FudEJlbG93ID8gLXdyb25nRGlzdCA6IHdyb25nRGlzdDtcbiAgICBjb25zdCB3cm9uZ090aGVyU2lkZSA9IC1jb3JyZWN0RWxldjtcblxuICAgIGNvbnN0IGNob2ljZXMgPSBlbmZvcmNlRWxldmF0aW9uU3BhY2luZyhbXG4gICAgICB7IGVsZXZhdGlvbjogY29ycmVjdEVsZXYsIGxhYmVsOiBmb3JtYXRFbGV2YXRpb24oY29ycmVjdEVsZXYpLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgIHsgZWxldmF0aW9uOiB3cm9uZ090aGVyU2lkZSwgbGFiZWw6IGZvcm1hdEVsZXZhdGlvbih3cm9uZ090aGVyU2lkZSksIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICAgIHsgZWxldmF0aW9uOiB3cm9uZ1NhbWVTaWRlLCBsYWJlbDogZm9ybWF0RWxldmF0aW9uKHdyb25nU2FtZVNpZGUpLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgXSk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgaWQsXG4gICAgICBraW5kLFxuICAgICAgcHJvbXB0OiBgU09OQVIgR0FURTogTmF2aWdhdGUgdG8gfGRlcHRofCA9ICR7ZGlzdH1tICgke3NpZGVXb3JkfSBzZWEgbGV2ZWwpYCxcbiAgICAgIHN1YlByb21wdDogYEFic29sdXRlIHZhbHVlID0gZGlzdGFuY2UgZnJvbSAwbWAsXG4gICAgICBleHBsYW5hdGlvbjogYHwke2Zvcm1hdEVsZXZhdGlvbihjb3JyZWN0RWxldil9fCA9ICR7ZGlzdH1tICR7c2lkZVdvcmQudG9Mb3dlckNhc2UoKX0gMG0hYCxcbiAgICAgIHRhcmdldEVsZXZhdGlvbjogY29ycmVjdEVsZXYsXG4gICAgICByZWZlcmVuY2VFbGV2YXRpb25zOiBbMF0sXG4gICAgICBjaG9pY2VzLFxuICAgIH07XG4gIH1cblxuICBpZiAoa2luZCA9PT0gJ2Ficy1jb21wYXJlJykge1xuICAgIGNvbnN0IGFza0ZhcnRoZXN0ID0gaWQgJSAyID09PSAxO1xuICAgIGlmIChhc2tGYXJ0aGVzdCkge1xuICAgICAgLy8gQ2xhc3NpYyBHcmFkZSA2IHRyYXA6IG5lZ2F0aXZlIGRlcHRoIGhhcyBsYXJnZXIgYWJzb2x1dGUgdmFsdWUgdGhhbiBwb3NpdGl2ZSBlbGV2YXRpb25cbiAgICAgIGNvbnN0IGRlZXBOZWcgPSAtcGlja0ludCgxOCwgMjUpO1xuICAgICAgY29uc3QgbWlkUG9zID0gcGlja0ludCgxMCwgMTYpO1xuICAgICAgY29uc3Qgc2hhbGxvd05lZyA9IC1waWNrSW50KDQsIDkpO1xuXG4gICAgICBjb25zdCBjaG9pY2VzID0gZW5mb3JjZUVsZXZhdGlvblNwYWNpbmcoW1xuICAgICAgICB7IGVsZXZhdGlvbjogZGVlcE5lZywgbGFiZWw6IGZvcm1hdEVsZXZhdGlvbihkZWVwTmVnKSwgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgICAgIHsgZWxldmF0aW9uOiBtaWRQb3MsIGxhYmVsOiBmb3JtYXRFbGV2YXRpb24obWlkUG9zKSwgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgICB7IGVsZXZhdGlvbjogc2hhbGxvd05lZywgbGFiZWw6IGZvcm1hdEVsZXZhdGlvbihzaGFsbG93TmVnKSwgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICAgICAgXSk7XG5cbiAgICAgIHJldHVybiB7XG4gICAgICAgIGlkLFxuICAgICAgICBraW5kLFxuICAgICAgICBwcm9tcHQ6IGBTT05BUiBHQVRFOiBFbnRlciB0aGUgZWxldmF0aW9uIEZBUlRIRVNUIGZyb20gMG0hYCxcbiAgICAgICAgc3ViUHJvbXB0OiBgQ29tcGFyZSB8ZGVwdGh8IFx1MjAxNCBsYXJnZXN0IGFic29sdXRlIHZhbHVlIHdpbnNgLFxuICAgICAgICBleHBsYW5hdGlvbjogYHwke2Zvcm1hdEVsZXZhdGlvbihkZWVwTmVnKX18ID0gJHtNYXRoLmFicyhkZWVwTmVnKX1tIGlzIGZhcnRoZXN0IGZyb20gMG0hYCxcbiAgICAgICAgdGFyZ2V0RWxldmF0aW9uOiBkZWVwTmVnLFxuICAgICAgICByZWZlcmVuY2VFbGV2YXRpb25zOiBbMF0sXG4gICAgICAgIGNob2ljZXMsXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBDbG9zZXN0IHRvIDBtOiBzbWFsbCBuZWdhdGl2ZSB2cyBsYXJnZXIgcG9zaXRpdmUgdnMgZGVlcCBuZWdhdGl2ZVxuICAgICAgY29uc3QgY2xvc2VOZWcgPSAtcGlja0ludCg0LCA4KTtcbiAgICAgIGNvbnN0IG1pZFBvcyA9IHBpY2tJbnQoMTIsIDIwKTtcbiAgICAgIGNvbnN0IGRlZXBOZWcgPSAtcGlja0ludCgxOCwgMjUpO1xuXG4gICAgICBjb25zdCBjaG9pY2VzID0gZW5mb3JjZUVsZXZhdGlvblNwYWNpbmcoW1xuICAgICAgICB7IGVsZXZhdGlvbjogY2xvc2VOZWcsIGxhYmVsOiBmb3JtYXRFbGV2YXRpb24oY2xvc2VOZWcpLCBpc0NvcnJlY3Q6IHRydWUgfSxcbiAgICAgICAgeyBlbGV2YXRpb246IG1pZFBvcywgbGFiZWw6IGZvcm1hdEVsZXZhdGlvbihtaWRQb3MpLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICAgIHsgZWxldmF0aW9uOiBkZWVwTmVnLCBsYWJlbDogZm9ybWF0RWxldmF0aW9uKGRlZXBOZWcpLCBpc0NvcnJlY3Q6IGZhbHNlIH0sXG4gICAgICBdKTtcblxuICAgICAgcmV0dXJuIHtcbiAgICAgICAgaWQsXG4gICAgICAgIGtpbmQsXG4gICAgICAgIHByb21wdDogYFNPTkFSIEdBVEU6IEVudGVyIHRoZSBlbGV2YXRpb24gQ0xPU0VTVCB0byAwbSFgLFxuICAgICAgICBzdWJQcm9tcHQ6IGBDb21wYXJlIHxkZXB0aHwgXHUyMDE0IHNtYWxsZXN0IGFic29sdXRlIHZhbHVlIHdpbnNgLFxuICAgICAgICBleHBsYW5hdGlvbjogYHwke2Zvcm1hdEVsZXZhdGlvbihjbG9zZU5lZyl9fCA9ICR7TWF0aC5hYnMoY2xvc2VOZWcpfW0gaXMgY2xvc2VzdCB0byAwbSFgLFxuICAgICAgICB0YXJnZXRFbGV2YXRpb246IGNsb3NlTmVnLFxuICAgICAgICByZWZlcmVuY2VFbGV2YXRpb25zOiBbMF0sXG4gICAgICAgIGNob2ljZXMsXG4gICAgICB9O1xuICAgIH1cbiAgfVxuXG4gIC8vIGtpbmQgPT09ICdhYnMtZGlzdGFuY2UnOiBEaXN0YW5jZSBiZXR3ZWVuIHR3byBkZXB0aHMgYWNyb3NzIDBtIChvciBzYW1lIHNpZGUpXG4gIGNvbnN0IGNyb3NzWmVybyA9IE1hdGgucmFuZG9tKCkgPCAwLjcyO1xuICBsZXQgYTogbnVtYmVyO1xuICBsZXQgYjogbnVtYmVyO1xuICBpZiAoY3Jvc3NaZXJvKSB7XG4gICAgYSA9IC1waWNrSW50KDYsIDE4KTtcbiAgICBiID0gcGlja0ludCg0LCAxNik7XG4gIH0gZWxzZSB7XG4gICAgYSA9IC1waWNrSW50KDE2LCAyNik7XG4gICAgYiA9IC1waWNrSW50KDQsIDEyKTtcbiAgfVxuICBjb25zdCB0cnVlRGlzdCA9IE1hdGguYWJzKGEgLSBiKTtcbiAgLy8gQ2xhc3NpYyBHcmFkZSA2IGRpc3RyYWN0b3I6IHN1YnRyYWN0aW5nIG1hZ25pdHVkZXMgaW5zdGVhZCBvZiBhZGRpbmcgYWNyb3NzIDBtIVxuICBjb25zdCB3cm9uZ1N1YiA9IGNyb3NzWmVyb1xuICAgID8gTWF0aC5tYXgoMiwgTWF0aC5hYnMoTWF0aC5hYnMoYSkgLSBNYXRoLmFicyhiKSkpXG4gICAgOiBNYXRoLmFicyhhKSArIE1hdGguYWJzKGIpO1xuICBjb25zdCB3cm9uZ090aGVyID0gdHJ1ZURpc3QgKyAoTWF0aC5yYW5kb20oKSA8IDAuNSA/IDQgOiAtNCk7XG4gIGNvbnN0IHNhZmVXcm9uZ090aGVyID0gd3JvbmdPdGhlciA9PT0gd3JvbmdTdWIgfHwgd3JvbmdPdGhlciA8PSAwID8gdHJ1ZURpc3QgKyA2IDogd3JvbmdPdGhlcjtcblxuICAvLyBQbGFjZSB0aGUgMyBkaXN0YW5jZS1sYWJlbGVkIGdhdGVzIGF0IDMgd2VsbC1zcGFjZWQgdmVydGljYWwgc2xvdHNcbiAgY29uc3Qgc2xvdHMgPSBzaHVmZmxlKFsxOCwgMCwgLTE4XSk7XG4gIGNvbnN0IGNob2ljZXM6IEdhdGVDaG9pY2VbXSA9IFtcbiAgICB7IGVsZXZhdGlvbjogc2xvdHNbMF0sIGxhYmVsOiBgJHt0cnVlRGlzdH1tYCwgaXNDb3JyZWN0OiB0cnVlIH0sXG4gICAgeyBlbGV2YXRpb246IHNsb3RzWzFdLCBsYWJlbDogYCR7d3JvbmdTdWJ9bWAsIGlzQ29ycmVjdDogZmFsc2UgfSxcbiAgICB7IGVsZXZhdGlvbjogc2xvdHNbMl0sIGxhYmVsOiBgJHtzYWZlV3JvbmdPdGhlcn1tYCwgaXNDb3JyZWN0OiBmYWxzZSB9LFxuICBdO1xuXG4gIHJldHVybiB7XG4gICAgaWQsXG4gICAga2luZCxcbiAgICBwcm9tcHQ6IGBTT05BUiBESVNUQU5DRTogRnJvbSAke2Zvcm1hdEVsZXZhdGlvbihhKX0gdG8gJHtmb3JtYXRFbGV2YXRpb24oYil9ID0gP2AsXG4gICAgc3ViUHJvbXB0OiBgRmx5IHRocm91Z2ggdGhlIGdhdGUgd2l0aCB0aGUgZXhhY3QgdmVydGljYWwgZGlzdGFuY2VgLFxuICAgIGV4cGxhbmF0aW9uOiBgRGlzdGFuY2UgZnJvbSAke2Zvcm1hdEVsZXZhdGlvbihhKX0gdG8gJHtmb3JtYXRFbGV2YXRpb24oYil9IGlzICR7dHJ1ZURpc3R9bSFgLFxuICAgIHJlZmVyZW5jZUVsZXZhdGlvbnM6IFthLCBiXSxcbiAgICBjaG9pY2VzLFxuICB9O1xufVxuXG4vKipcbiAqIEVuc3VyZXMgY2hvaWNlcyBkb24ndCB2aXN1YWxseSBvdmVybGFwIG9uIHRoZSB2ZXJ0aWNhbCBlbGV2YXRpb24gYXhpcy5cbiAqIEtlZXBzIHRoZSBjb3JyZWN0IGNob2ljZSBhdCBpdHMgZXhhY3QgbWF0aGVtYXRpY2FsIGVsZXZhdGlvbiBhbmQgbnVkZ2VzIGRpc3RyYWN0b3JzIGlmIG5lZWRlZC5cbiAqL1xuZnVuY3Rpb24gZW5mb3JjZUVsZXZhdGlvblNwYWNpbmcoY2hvaWNlczogR2F0ZUNob2ljZVtdKTogR2F0ZUNob2ljZVtdIHtcbiAgY29uc3QgcmVzdWx0ID0gY2hvaWNlcy5tYXAoKGMpID0+ICh7IC4uLmMgfSkpO1xuICBjb25zdCBjb3JyZWN0ID0gcmVzdWx0LmZpbmQoKGMpID0+IGMuaXNDb3JyZWN0KSE7XG4gIGNvbnN0IG90aGVycyA9IHJlc3VsdC5maWx0ZXIoKGMpID0+ICFjLmlzQ29ycmVjdCk7XG5cbiAgZm9yIChsZXQgaSA9IDA7IGkgPCBvdGhlcnMubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBvID0gb3RoZXJzW2ldO1xuICAgIGlmIChNYXRoLmFicyhvLmVsZXZhdGlvbiAtIGNvcnJlY3QuZWxldmF0aW9uKSA8IDgpIHtcbiAgICAgIG8uZWxldmF0aW9uID0gY29ycmVjdC5lbGV2YXRpb24gPiAwID8gTWF0aC5tYXgoLTI0LCBjb3JyZWN0LmVsZXZhdGlvbiAtIDE0KSA6IE1hdGgubWluKDI0LCBjb3JyZWN0LmVsZXZhdGlvbiArIDE0KTtcbiAgICAgIG8ubGFiZWwgPSBmb3JtYXRFbGV2YXRpb24oby5lbGV2YXRpb24pO1xuICAgIH1cbiAgfVxuICBpZiAob3RoZXJzLmxlbmd0aCA9PT0gMiAmJiBNYXRoLmFicyhvdGhlcnNbMF0uZWxldmF0aW9uIC0gb3RoZXJzWzFdLmVsZXZhdGlvbikgPCA4KSB7XG4gICAgY29uc3QgY2FuZGlkYXRlID0gb3RoZXJzWzFdLmVsZXZhdGlvbiA+IDAgPyBvdGhlcnNbMV0uZWxldmF0aW9uIC0gMTIgOiBvdGhlcnNbMV0uZWxldmF0aW9uICsgMTI7XG4gICAgaWYgKE1hdGguYWJzKGNhbmRpZGF0ZSAtIGNvcnJlY3QuZWxldmF0aW9uKSA+PSA3KSB7XG4gICAgICBvdGhlcnNbMV0uZWxldmF0aW9uID0gTWF0aC5tYXgoLTI0LCBNYXRoLm1pbigyNCwgY2FuZGlkYXRlKSk7XG4gICAgICBvdGhlcnNbMV0ubGFiZWwgPSBmb3JtYXRFbGV2YXRpb24ob3RoZXJzWzFdLmVsZXZhdGlvbik7XG4gICAgfVxuICB9XG4gIHJldHVybiByZXN1bHQ7XG59XG4iLCAiaW1wb3J0IHsgc291bmRNYW5hZ2VyIH0gZnJvbSAnLi4vYXVkaW8vc291bmRNYW5hZ2VyJztcblxuZXhwb3J0IGludGVyZmFjZSBPdmVybGF5Q2FsbGJhY2tzIHtcbiAgb25TdGFydDogKCkgPT4gdm9pZDtcbiAgb25SZXN0YXJ0OiAoKSA9PiB2b2lkO1xuICBvbk1haW5NZW51OiAoKSA9PiB2b2lkO1xuICBvblNvbmFyOiAoKSA9PiB2b2lkO1xuICBvblBhdXNlQ2hhbmdlOiAocGF1c2VkOiBib29sZWFuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgVWlPdmVybGF5IHtcbiAgcHJpdmF0ZSBtb2RhbFRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEhvd3RvOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RhbEVuZDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkQ29udHJvbHM6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgYnRuU3RhcnQ6IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkhvd3RvOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Ib3d0b0Nsb3NlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5SZXN0YXJ0OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NZW51OiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5NdXRlOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5IZWxwSHVkOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5Tb25hcjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgc29uYXJTdWI6IEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgdGl0bGVCZXN0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUNvbnRyb2xzSGludDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kQmFkZ2U6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZEhlYWRpbmc6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVuZFN1YnRpdGxlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0U2NvcmU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRTdHJlYWs6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN0YXRNaXNzaW9uczogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZW5kQmVzdDogSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBob3d0b09wZW5lZER1cmluZ1BsYXkgPSBmYWxzZTtcbiAgcHJpdmF0ZSBjYWxsYmFja3M6IE92ZXJsYXlDYWxsYmFja3M7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBPdmVybGF5Q2FsbGJhY2tzKSB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG5cbiAgICB0aGlzLm1vZGFsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtdGl0bGUnKSE7XG4gICAgdGhpcy5tb2RhbEhvd3RvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGFsLWhvd3RvJykhO1xuICAgIHRoaXMubW9kYWxFbmQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbW9kYWwtZW5kJykhO1xuICAgIHRoaXMuaHVkQ29udHJvbHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbnRyb2xzJykhO1xuXG4gICAgdGhpcy5idG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkhvd3RvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1ob3d0bycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuYnRuSG93dG9DbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taG93dG8tY2xvc2UnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0blJlc3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk1lbnUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW1lbnUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLmJ0bkhlbHBIdWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAtaHVkJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gICAgdGhpcy5idG5Tb25hciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc29uYXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnNvbmFyU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NvbmFyLXN1YicpITtcblxuICAgIHRoaXMudGl0bGVCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLWJlc3QnKSE7XG4gICAgdGhpcy50aXRsZUNvbnRyb2xzSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1jb250cm9scy1oaW50JykhO1xuICAgIHRoaXMuZW5kQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLWJhZGdlJykhO1xuICAgIHRoaXMuZW5kSGVhZGluZyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtaGVhZGluZycpITtcbiAgICB0aGlzLmVuZFN1YnRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1zdWJ0aXRsZScpITtcbiAgICB0aGlzLnN0YXRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXNjb3JlJykhO1xuICAgIHRoaXMuc3RhdFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LXN0cmVhaycpITtcbiAgICB0aGlzLnN0YXRNaXNzaW9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LW1pc3Npb25zJykhO1xuICAgIHRoaXMuZW5kQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtYmVzdCcpITtcblxuICAgIHRoaXMudXBkYXRlQ29udHJvbEhpbnQoKTtcbiAgICB0aGlzLnN5bmNNdXRlTGFiZWwoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ29udHJvbEhpbnQoKTogdm9pZCB7XG4gICAgY29uc3QgaXNDb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgaWYgKGlzQ29hcnNlKSB7XG4gICAgICB0aGlzLnRpdGxlQ29udHJvbHNIaW50LnRleHRDb250ZW50ID0gJ0RyYWcgdXAvZG93biB0byBzdGVlciBkZXB0aCBcdTIwMjIgVGFwIFNPTkFSIHRvIHB1bHNlJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZUNvbnRyb2xzSGludC50ZXh0Q29udGVudCA9ICdXL1Mgb3IgXHUyMTkxL1x1MjE5MyBCdW95YW5jeSBcdTIwMjIgQS9EIFNwZWVkIFx1MjAyMiBTUEFDRSBTb25hciBQaW5nJztcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJpbmRFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHNvdW5kTWFuYWdlci51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLmhpZGVBbGxNb2RhbHMoKTtcbiAgICAgIHRoaXMuaHVkQ29udHJvbHMuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkhvd3RvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmRNYW5hZ2VyLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzb3VuZE1hbmFnZXIucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuaG93dG9PcGVuZWREdXJpbmdQbGF5ID0gZmFsc2U7XG4gICAgICB0aGlzLm1vZGFsVGl0bGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLm1vZGFsSG93dG8uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkhlbHBIdWQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgZS5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICAgIHNvdW5kTWFuYWdlci51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLmhvd3RvT3BlbmVkRHVyaW5nUGxheSA9IHRydWU7XG4gICAgICB0aGlzLm1vZGFsSG93dG8uY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblBhdXNlQ2hhbmdlKHRydWUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5Ib3d0b0Nsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgc291bmRNYW5hZ2VyLnBsYXkoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLm1vZGFsSG93dG8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICBpZiAodGhpcy5ob3d0b09wZW5lZER1cmluZ1BsYXkpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3Mub25QYXVzZUNoYW5nZShmYWxzZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLm1vZGFsVGl0bGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZE1hbmFnZXIudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNvdW5kTWFuYWdlci5wbGF5KCd1aV9jbGljaycpO1xuICAgICAgdGhpcy5oaWRlQWxsTW9kYWxzKCk7XG4gICAgICB0aGlzLmh1ZENvbnRyb2xzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5jYWxsYmFja3Mub25SZXN0YXJ0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk1lbnUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBzb3VuZE1hbmFnZXIucGxheSgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuaGlkZUFsbE1vZGFscygpO1xuICAgICAgdGhpcy5odWRDb250cm9scy5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uTWFpbk1lbnUoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsIChlKSA9PiB7XG4gICAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgICAgc291bmRNYW5hZ2VyLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBzb3VuZE1hbmFnZXIudG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zeW5jTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCBmaXJlU29uYXIgPSAoZTogRXZlbnQpID0+IHtcbiAgICAgIGUuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBzb3VuZE1hbmFnZXIudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU29uYXIoKTtcbiAgICB9O1xuICAgIHRoaXMuYnRuU29uYXIuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBmaXJlU29uYXIpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gc291bmRNYW5hZ2VyLmlzTXV0ZWQoKTtcbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdPRkYnIDogJ1NGWCc7XG4gICAgdGhpcy5idG5NdXRlLnN0eWxlLm9wYWNpdHkgPSBtdXRlZCA/ICcwLjYnIDogJzEnO1xuICB9XG5cbiAgc2V0UmVhZHkoaGlnaFNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdMQVVOQ0ggU1VCJztcbiAgICB0aGlzLnRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCRVNUIEVYUEVESVRJT046ICR7aGlnaFNjb3JlLnRvTG9jYWxlU3RyaW5nKCl9IFBUU2A7XG4gIH1cblxuICBzaG93VGl0bGUoaGlnaFNjb3JlOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmhpZGVBbGxNb2RhbHMoKTtcbiAgICB0aGlzLmh1ZENvbnRyb2xzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMudGl0bGVCZXN0LnRleHRDb250ZW50ID0gYEJFU1QgRVhQRURJVElPTjogJHtoaWdoU2NvcmUudG9Mb2NhbGVTdHJpbmcoKX0gUFRTYDtcbiAgICB0aGlzLm1vZGFsVGl0bGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBzaG93UGxheWluZygpOiB2b2lkIHtcbiAgICB0aGlzLmhpZGVBbGxNb2RhbHMoKTtcbiAgICB0aGlzLmh1ZENvbnRyb2xzLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgc2hvd0VuZChvcHRzOiB7XG4gICAgdmljdG9yeTogYm9vbGVhbjtcbiAgICBzY29yZTogbnVtYmVyO1xuICAgIGhpZ2hTY29yZTogbnVtYmVyO1xuICAgIGJlc3RTdHJlYWs6IG51bWJlcjtcbiAgICBtaXNzaW9uc0RvbmU6IG51bWJlcjtcbiAgICB0b3RhbE1pc3Npb25zOiBudW1iZXI7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmhpZGVBbGxNb2RhbHMoKTtcbiAgICB0aGlzLmh1ZENvbnRyb2xzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuXG4gICAgaWYgKG9wdHMudmljdG9yeSkge1xuICAgICAgdGhpcy5lbmRCYWRnZS50ZXh0Q29udGVudCA9ICdFeHBlZGl0aW9uIENvbXBsZXRlJztcbiAgICAgIHRoaXMuZW5kSGVhZGluZy50ZXh0Q29udGVudCA9ICdTRUNUT1IgU1VSVkVZRUQhJztcbiAgICAgIHRoaXMuZW5kU3VidGl0bGUudGV4dENvbnRlbnQgPSAnT3V0c3RhbmRpbmcgbmF2aWdhdGlvbiBhY3Jvc3MgcG9zaXRpdmUgcGVha3MgYW5kIGFieXNzYWwgdmVudHMuJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbmRCYWRnZS50ZXh0Q29udGVudCA9ICdIdWxsIEJyZWFjaGVkJztcbiAgICAgIHRoaXMuZW5kSGVhZGluZy50ZXh0Q29udGVudCA9ICdTVVJGQUNJTkcgRk9SIFJFUEFJUlMnO1xuICAgICAgdGhpcy5lbmRTdWJ0aXRsZS50ZXh0Q29udGVudCA9ICdXYXRjaCBuZWdhdGl2ZSBtYWduaXR1ZGVzIG9uIHRoZSBkZXB0aCBnYXVnZSBhbmQgdXNlIFNvbmFyIFBpbmcgdG8gY2xlYXIgYm91bGRlcnMhJztcbiAgICB9XG5cbiAgICB0aGlzLnN0YXRTY29yZS50ZXh0Q29udGVudCA9IG9wdHMuc2NvcmUudG9Mb2NhbGVTdHJpbmcoKTtcbiAgICB0aGlzLnN0YXRTdHJlYWsudGV4dENvbnRlbnQgPSBgJHtvcHRzLmJlc3RTdHJlYWt9eGA7XG4gICAgdGhpcy5zdGF0TWlzc2lvbnMudGV4dENvbnRlbnQgPSBgJHtvcHRzLm1pc3Npb25zRG9uZX0vJHtvcHRzLnRvdGFsTWlzc2lvbnN9YDtcbiAgICB0aGlzLmVuZEJlc3QudGV4dENvbnRlbnQgPSBgSElHSCBTQ09SRTogJHtvcHRzLmhpZ2hTY29yZS50b0xvY2FsZVN0cmluZygpfSBQVFNgO1xuICAgIHRoaXMubW9kYWxFbmQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICB1cGRhdGVTb25hckJ1dHRvbihjb29sZG93bjogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKGNvb2xkb3duIDw9IDAuMDUpIHtcbiAgICAgIHRoaXMuYnRuU29uYXIuY2xhc3NMaXN0LnJlbW92ZSgnY29vbGluZycpO1xuICAgICAgdGhpcy5zb25hclN1Yi50ZXh0Q29udGVudCA9ICdSRUFEWSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYnRuU29uYXIuY2xhc3NMaXN0LmFkZCgnY29vbGluZycpO1xuICAgICAgdGhpcy5zb25hclN1Yi50ZXh0Q29udGVudCA9IGAke2Nvb2xkb3duLnRvRml4ZWQoMSl9c2A7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoaWRlQWxsTW9kYWxzKCk6IHZvaWQge1xuICAgIHRoaXMubW9kYWxUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm1vZGFsSG93dG8uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5tb2RhbEVuZC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFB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UUFBUSxLQUFLO0FBQUEsVUFDakIsU0FBUyxNQUFNO0FBQUEsVUFDZixJQUFJLFFBQVEsQ0FBQyxZQUFZLFdBQVcsU0FBUyxJQUFJLENBQUM7QUFBQSxRQUNwRCxDQUFDO0FBQUEsTUFDSDtBQUFBLElBQ0YsUUFBUTtBQUFBLElBRVI7QUFFQSxVQUFNLFNBQXVDO0FBQUEsTUFDM0MsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLFdBQVc7QUFBQSxRQUNULFVBQVUsQ0FBQyxTQUFzQjtBQUMvQix5Q0FBK0IsSUFBSTtBQUNuQyxnQkFBTSxTQUFTLEtBQUs7QUFDcEIsY0FBSSxRQUFRO0FBQ1YsbUJBQU8saUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDakQsZ0JBQUUsZUFBZTtBQUFBLFlBQ25CLENBQUM7QUFBQSxVQUNIO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLE9BQU8sQ0FBQyxXQUFXLFNBQVM7QUFBQSxJQUM5QjtBQUVBLFFBQUksZUFBQUEsUUFBTyxLQUFLLE1BQU07QUFBQSxFQUN4QjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiaW1wb3J0X3BoYXNlciIsICJjaG9pY2VzIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
