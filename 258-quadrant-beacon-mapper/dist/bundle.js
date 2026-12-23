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

  // ../tmp/pf-build-phaser-shim-gY9uDO/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-gY9uDO/phaser-global-shim.cjs"(exports, module) {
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
  var SoundController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "quadrant_beacon_mapper_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/celestial_bgm.mp3",
        plot: "assets/audio/sfx_plot.wav",
        reflect: "assets/audio/sfx_reflect.wav",
        constellation: "assets/audio/sfx_constellation.wav",
        comet_appear: "assets/audio/sfx_comet_appear.wav",
        comet_catch: "assets/audio/sfx_comet_catch.wav",
        error: "assets/audio/sfx_error.wav",
        phase_clear: "assets/audio/sfx_phase_clear.wav",
        click: "assets/audio/sfx_click.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      this.audio.unlock();
      this.audio.playSfx(key, { rate, jitter: 0.03 });
    }
    toggleMute() {
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };
  var sound = new SoundController();

  // src/hud.ts
  var PHASE_NAMES = {
    1: "PHASE 1/3 \xB7 ORDERED PAIRS",
    2: "PHASE 2/3 \xB7 AXIS REFLECTIONS",
    3: "PHASE 3/3 \xB7 GRID DISTANCES"
  };
  var HudController = class {
    hudTop = document.getElementById("hud-top");
    hudBottom = document.getElementById("hud-bottom");
    titleOverlay = document.getElementById("title-overlay");
    summaryOverlay = document.getElementById("summary-overlay");
    phaseEl = document.getElementById("hud-phase");
    missionEl = document.getElementById("hud-mission");
    scoreEl = document.getElementById("hud-score");
    streakEl = document.getElementById("hud-streak");
    shieldFillEl = document.getElementById("hud-shield-fill");
    shieldValEl = document.getElementById("hud-shield-val");
    muteBtn = document.getElementById("btn-mute");
    ribbonEl = document.getElementById("mission-ribbon");
    tagEl = document.getElementById("mission-tag");
    promptEl = document.getElementById("mission-prompt");
    cursorEl = document.getElementById("cursor-readout");
    cometWrapEl = document.getElementById("comet-timer-wrap");
    cometFillEl = document.getElementById("comet-timer-fill");
    toastEl = document.getElementById("feedback-toast");
    choicesEl = document.getElementById("distance-choices");
    titleRecordEl = document.getElementById("title-record");
    titleBestScoreEl = document.getElementById("title-best-score");
    titleBestAccEl = document.getElementById("title-best-acc");
    startBtn = document.getElementById("btn-start");
    replayBtn = document.getElementById("btn-replay");
    summaryTitleEl = document.getElementById("summary-title");
    summaryStarsEl = document.getElementById("summary-stars");
    summaryDescEl = document.getElementById("summary-desc");
    statFinalScoreEl = document.getElementById("stat-final-score");
    statAccuracyEl = document.getElementById("stat-accuracy");
    statBestStreakEl = document.getElementById("stat-best-streak");
    statCometsEl = document.getElementById("stat-comets");
    summaryBestScoreEl = document.getElementById("summary-best-score");
    callbacks;
    toastTimer = null;
    ready = false;
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.startBtn.disabled = true;
      this.startBtn.addEventListener("click", () => {
        if (!this.ready) return;
        this.callbacks.onStart();
      });
      this.replayBtn.addEventListener("click", () => {
        if (!this.ready) return;
        this.callbacks.onReplay();
      });
      this.muteBtn.addEventListener("click", () => {
        const muted = this.callbacks.onToggleMute();
        this.setMutedUI(muted);
      });
    }
    setReady() {
      this.ready = true;
      this.startBtn.disabled = false;
    }
    setMutedUI(muted) {
      this.muteBtn.textContent = muted ? "MUTED" : "SFX ON";
    }
    setRecords(records) {
      if (records.highScore > 0) {
        this.titleRecordEl.classList.remove("hidden");
        this.titleBestScoreEl.textContent = String(records.highScore);
        this.titleBestAccEl.textContent = `${records.bestAccuracy}%`;
      } else {
        this.titleRecordEl.classList.add("hidden");
      }
      this.summaryBestScoreEl.textContent = String(records.highScore);
    }
    setScreen(screen) {
      if (screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.summaryOverlay.classList.add("hidden");
        this.hudTop.classList.add("hidden");
        this.hudBottom.classList.add("hidden");
      } else if (screen === "playing") {
        this.titleOverlay.classList.add("hidden");
        this.summaryOverlay.classList.add("hidden");
        this.hudTop.classList.remove("hidden");
        this.hudBottom.classList.remove("hidden");
      } else {
        this.titleOverlay.classList.add("hidden");
        this.summaryOverlay.classList.remove("hidden");
        this.hudTop.classList.add("hidden");
        this.hudBottom.classList.add("hidden");
      }
    }
    updateStats(stats, phase) {
      this.phaseEl.textContent = PHASE_NAMES[phase];
      const shownMission = Math.min(stats.missionIndex + 1, stats.totalMissions);
      this.missionEl.textContent = `MISSION ${shownMission}/${stats.totalMissions}`;
      this.scoreEl.textContent = String(stats.score);
      const mult = Math.min(4, 1 + Math.floor(stats.streak / 2));
      this.streakEl.textContent = stats.streak > 0 ? `${stats.streak} (x${mult})` : "0";
      this.shieldFillEl.style.width = `${stats.shield}%`;
      this.shieldFillEl.classList.toggle("low", stats.shield <= 30);
      this.shieldValEl.textContent = `${stats.shield}%`;
    }
    updateMission(mission) {
      const isComet = mission.kind === "comet";
      this.ribbonEl.classList.toggle("comet-mode", isComet);
      this.tagEl.classList.toggle("comet", isComet);
      this.tagEl.textContent = mission.tag;
      this.promptEl.innerHTML = mission.promptHtml;
      if (isComet) {
        this.cometWrapEl.classList.remove("hidden");
        this.cometFillEl.style.width = "100%";
      } else {
        this.cometWrapEl.classList.add("hidden");
      }
      if (mission.kind === "distance_measure" && mission.choices) {
        this.choicesEl.innerHTML = "";
        mission.choices.forEach((val, idx) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "choice-btn";
          btn.textContent = `${val} ${val === 1 ? "unit" : "units"}`;
          btn.dataset.choice = String(val);
          btn.setAttribute("aria-label", `${val} units (key ${idx + 1})`);
          btn.addEventListener("click", () => this.callbacks.onSelectDistance(val));
          this.choicesEl.appendChild(btn);
        });
        this.choicesEl.classList.remove("hidden");
      } else {
        this.choicesEl.classList.add("hidden");
        this.choicesEl.innerHTML = "";
      }
    }
    updateCometTimer(fraction) {
      const pct = Math.max(0, Math.min(100, fraction * 100));
      this.cometFillEl.style.width = `${pct.toFixed(1)}%`;
    }
    updateCursor(pt) {
      if (!pt) {
        this.cursorEl.textContent = "(\u2014, \u2014)";
        return;
      }
      this.cursorEl.textContent = `(${pt.x}, ${pt.y})`;
    }
    showFeedback(message, tone, durationMs = 2600) {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      this.toastEl.textContent = message;
      this.toastEl.className = `visible ${tone}`;
      this.toastTimer = window.setTimeout(() => {
        this.toastEl.classList.remove("visible");
        this.toastTimer = null;
      }, durationMs);
    }
    clearFeedback() {
      if (this.toastTimer !== null) {
        window.clearTimeout(this.toastTimer);
        this.toastTimer = null;
      }
      this.toastEl.classList.remove("visible");
    }
    showSummary(stats, records) {
      const acc = stats.attempts > 0 ? Math.round(stats.correct / stats.attempts * 100) : 100;
      this.summaryTitleEl.textContent = stats.victory ? "SURVEY COMPLETE" : "SHIELDS DEPLETED";
      const stars = !stats.victory ? 1 : acc >= 90 ? 3 : acc >= 70 ? 2 : 1;
      this.summaryStarsEl.textContent = "\u2605".repeat(stars) + "\u2606".repeat(3 - stars);
      this.summaryDescEl.textContent = stats.victory ? "All four quadrants mapped, mirror shields aligned, and distances verified!" : "Observatory shields dropped to zero \u2014 recalibrate signs and launch a new survey.";
      this.statFinalScoreEl.textContent = String(stats.score);
      this.statAccuracyEl.textContent = `${acc}%`;
      this.statBestStreakEl.textContent = String(stats.bestStreak);
      this.statCometsEl.textContent = `${stats.cometsCaught}/${stats.cometsTotal}`;
      this.summaryBestScoreEl.textContent = String(records.highScore);
      this.setScreen("gameover");
    }
    getSafeInsets() {
      const topRect = this.hudTop.classList.contains("hidden") ? { bottom: 0 } : this.hudTop.getBoundingClientRect();
      const bottomRect = this.hudBottom.classList.contains("hidden") ? { height: 0 } : this.hudBottom.getBoundingClientRect();
      const top = Math.max(topRect.bottom + 12, window.innerHeight < 500 ? 84 : 122);
      const bottom = Math.max(bottomRect.height + 16, window.innerHeight < 500 ? 66 : 96);
      return { top, bottom };
    }
  };

  // src/scenes/StarChartScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/missions.ts
  var GRID_MIN = -8;
  var GRID_MAX = 8;
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function shuffle(arr) {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function fmtCoord(p) {
    return `(${p.x}, ${p.y})`;
  }
  function quadrantOf(p) {
    if (p.x > 0 && p.y > 0) return "Quadrant I (+, +)";
    if (p.x < 0 && p.y > 0) return "Quadrant II (-, +)";
    if (p.x < 0 && p.y < 0) return "Quadrant III (-, -)";
    if (p.x > 0 && p.y < 0) return "Quadrant IV (+, -)";
    if (p.x === 0 && p.y === 0) return "the Origin (0, 0)";
    return p.x === 0 ? "the y-axis" : "the x-axis";
  }
  function pointKey(p) {
    return `${p.x},${p.y}`;
  }
  function pickQuadrantPoint(quadrant, used, maxAbs = 7) {
    for (let tries = 0; tries < 80; tries++) {
      const ax = randInt(2, maxAbs);
      const ay = randInt(2, maxAbs);
      let x = ax;
      let y = ay;
      if (quadrant === 2) x = -ax;
      if (quadrant === 3) {
        x = -ax;
        y = -ay;
      }
      if (quadrant === 4) y = -ay;
      if (ax === ay && tries < 40) continue;
      const p = { x, y };
      if (!used.has(pointKey(p))) {
        used.add(pointKey(p));
        return p;
      }
    }
    const fallback = {
      1: { x: 4, y: 3 },
      2: { x: -5, y: 2 },
      3: { x: -3, y: -6 },
      4: { x: 6, y: -4 }
    };
    return fallback[quadrant];
  }
  function buildCampaignMissions() {
    const missions = [];
    const used = /* @__PURE__ */ new Set();
    const qOrder = shuffle([1, 2, 3, 4]);
    qOrder.forEach((q, idx) => {
      const target = pickQuadrantPoint(q, used, 7);
      const coord = fmtCoord(target);
      missions.push({
        id: `p1_${idx + 1}`,
        phase: 1,
        kind: "plot",
        target,
        tag: "PLOT",
        promptText: `Plot star beacon at ${coord}`,
        promptHtml: `Plot star beacon at <span class="coord-hi">${coord}</span>`
      });
    });
    const reflSpecs = shuffle([
      { q: 1, axis: "y" },
      { q: 2, axis: "x" },
      { q: 3, axis: "y" },
      { q: 4, axis: "x" }
    ]);
    const usedPhase2 = /* @__PURE__ */ new Set();
    reflSpecs.forEach((spec, idx) => {
      const anchor = pickQuadrantPoint(spec.q, usedPhase2, 7);
      const target = spec.axis === "x" ? { x: anchor.x, y: -anchor.y } : { x: -anchor.x, y: anchor.y };
      usedPhase2.add(pointKey(target));
      const anchorStr = fmtCoord(anchor);
      const axisLabel = spec.axis === "x" ? "x-axis" : "y-axis";
      missions.push({
        id: `p2_${idx + 1}`,
        phase: 2,
        kind: "reflect",
        anchor,
        target,
        axis: spec.axis,
        tag: "MIRROR",
        promptText: `Reflect ${anchorStr} across the ${axisLabel} to deploy Mirror Shield`,
        promptHtml: `Reflect <span class="coord-hi">${anchorStr}</span> across the <span class="axis-hi">${axisLabel}</span> to deploy Mirror Shield`
      });
    });
    missions.push(buildDistancePlotMission("p3_1", true));
    missions.push(buildDistanceMeasureMission("p3_2", true));
    missions.push(buildDistancePlotMission("p3_3", false));
    missions.push(buildDistanceMeasureMission("p3_4", false));
    return missions;
  }
  function buildDistancePlotMission(id, horizontal) {
    const dir = horizontal ? Math.random() < 0.5 ? "left" : "right" : Math.random() < 0.5 ? "up" : "down";
    let anchor;
    let dist;
    let target;
    if (dir === "left") {
      const ax = randInt(1, 5);
      const ay = randInt(-6, 6) || 3;
      dist = randInt(ax + 2, Math.min(ax + 6, 10));
      anchor = { x: ax, y: ay };
      target = { x: ax - dist, y: ay };
    } else if (dir === "right") {
      const ax = randInt(-5, -1);
      const ay = randInt(-6, 6) || -3;
      dist = randInt(-ax + 2, Math.min(-ax + 6, 10));
      anchor = { x: ax, y: ay };
      target = { x: ax + dist, y: ay };
    } else if (dir === "up") {
      const ax = randInt(-6, 6) || -4;
      const ay = randInt(-5, -1);
      dist = randInt(-ay + 2, Math.min(-ay + 6, 10));
      anchor = { x: ax, y: ay };
      target = { x: ax, y: ay + dist };
    } else {
      const ax = randInt(-6, 6) || 4;
      const ay = randInt(1, 5);
      dist = randInt(ay + 2, Math.min(ay + 6, 10));
      anchor = { x: ax, y: ay };
      target = { x: ax, y: ay - dist };
    }
    target.x = Math.max(GRID_MIN + 1, Math.min(GRID_MAX - 1, target.x));
    target.y = Math.max(GRID_MIN + 1, Math.min(GRID_MAX - 1, target.y));
    dist = Math.abs(target.x - anchor.x) + Math.abs(target.y - anchor.y);
    const dirUpper = dir.toUpperCase();
    const anchorStr = fmtCoord(anchor);
    return {
      id,
      phase: 3,
      kind: "distance_plot",
      anchor,
      target,
      direction: dir,
      distance: dist,
      tag: "RANGE",
      promptText: `Plot a beacon ${dist} units ${dirUpper} of ${anchorStr}`,
      promptHtml: `Plot a beacon <span class="coord-hi">${dist} units ${dirUpper}</span> of <span class="coord-hi">${anchorStr}</span>`
    };
  }
  function buildDistanceMeasureMission(id, horizontal) {
    let a;
    let b;
    let dist;
    let commonDistractor;
    if (horizontal) {
      const y = randInt(-6, 6) || 4;
      const x1 = -randInt(2, 6);
      const x2 = randInt(2, 6);
      a = { x: x1, y };
      b = { x: x2, y };
      dist = Math.abs(x2 - x1);
      commonDistractor = Math.max(1, Math.abs(Math.abs(x2) - Math.abs(x1)));
    } else {
      const x = randInt(-6, 6) || -3;
      const y1 = -randInt(2, 6);
      const y2 = randInt(2, 6);
      a = { x, y: y1 };
      b = { x, y: y2 };
      dist = Math.abs(y2 - y1);
      commonDistractor = Math.max(1, Math.abs(Math.abs(y2) - Math.abs(y1)));
    }
    const choiceSet = /* @__PURE__ */ new Set([dist]);
    if (commonDistractor !== dist && commonDistractor > 0) {
      choiceSet.add(commonDistractor);
    }
    const offsets = shuffle([-2, -1, 1, 2, 3, -3]);
    for (const off of offsets) {
      if (choiceSet.size >= 4) break;
      const cand = dist + off;
      if (cand >= 1 && cand <= 16) {
        choiceSet.add(cand);
      }
    }
    const choices = Array.from(choiceSet).sort((u, v) => u - v);
    return {
      id,
      phase: 3,
      kind: "distance_measure",
      anchor: a,
      secondBeacon: b,
      distance: dist,
      choices,
      tag: "MEASURE",
      promptText: `What is the distance between ${fmtCoord(a)} and ${fmtCoord(b)}?`,
      promptHtml: `Distance between <span class="coord-hi">${fmtCoord(a)}</span> and <span class="coord-hi">${fmtCoord(b)}</span>?`
    };
  }
  function buildCometMission(cometIndex, avoid) {
    const used = new Set(avoid.map(pointKey));
    const q = cometIndex % 4 + 1;
    const target = pickQuadrantPoint(q, used, 7);
    const coord = fmtCoord(target);
    return {
      id: `comet_${cometIndex + 1}`,
      phase: 1,
      kind: "comet",
      target,
      timeLimit: 12,
      tag: "COMET FLYBY",
      promptText: `COMET FLYBY! Plot ${coord} before it vanishes!`,
      promptHtml: `COMET FLYBY! Intercept at <span class="coord-hi">${coord}</span> before it vanishes!`
    };
  }
  function analyzePlotMistake(mission, clicked) {
    const target = mission.target;
    if (!target) return "Check your coordinates and try again!";
    if (mission.kind === "reflect" && mission.anchor && mission.axis) {
      const a = mission.anchor;
      if (mission.axis === "y") {
        if (clicked.x === a.x && clicked.y === -a.y) {
          return "Check your sign! Reflecting across the y-axis flips x -> (-x, y), not y.";
        }
        if (clicked.x === -a.x && clicked.y === -a.y) {
          return "Careful! Reflecting across the y-axis flips only x \u2014 keep y the same.";
        }
        if (clicked.x === a.x && clicked.y === a.y) {
          return `That's the original beacon! Mirror it to the opposite side of the y-axis.`;
        }
      } else {
        if (clicked.x === -a.x && clicked.y === a.y) {
          return "Check your sign! Reflecting across the x-axis flips y -> (x, -y), not x.";
        }
        if (clicked.x === -a.x && clicked.y === -a.y) {
          return "Careful! Reflecting across the x-axis flips only y \u2014 keep x the same.";
        }
        if (clicked.x === a.x && clicked.y === a.y) {
          return `That's the original beacon! Mirror it to the opposite side of the x-axis.`;
        }
      }
    }
    if (clicked.x === target.y && clicked.y === target.x && target.x !== target.y) {
      return `Watch the order! (x, y) means horizontal x = ${target.x} first, then vertical y = ${target.y}.`;
    }
    if (mission.kind === "distance_plot" && mission.anchor && mission.direction && mission.distance) {
      const a = mission.anchor;
      if (mission.direction === "left" || mission.direction === "right") {
        if (clicked.y !== a.y) {
          return `Stay aligned horizontally on y = ${a.y}, then move ${mission.distance} units ${mission.direction}.`;
        }
        return `Count ${mission.distance} grid steps ${mission.direction} from x = ${a.x} (remember to count across 0!).`;
      } else {
        if (clicked.x !== a.x) {
          return `Stay aligned vertically on x = ${a.x}, then move ${mission.distance} units ${mission.direction}.`;
        }
        return `Count ${mission.distance} grid steps ${mission.direction} from y = ${a.y} (remember to count across 0!).`;
      }
    }
    if (Math.abs(clicked.x) === Math.abs(target.x) && Math.abs(clicked.y) === Math.abs(target.y)) {
      if (clicked.x !== target.x && clicked.y === target.y) {
        return `Close! Your y-value is right, but check the sign of x (${target.x < 0 ? "negative is left" : "positive is right"}).`;
      }
      if (clicked.y !== target.y && clicked.x === target.x) {
        return `Close! Your x-value is right, but check the sign of y (${target.y < 0 ? "negative is down" : "positive is up"}).`;
      }
      return `Check both signs! Target ${fmtCoord(target)} lies in ${quadrantOf(target)}.`;
    }
    if (mission.kind === "reflect" && mission.axis) {
      const rule = mission.axis === "y" ? "flip x, keep y" : "keep x, flip y";
      return `Shield node misplaced at ${fmtCoord(clicked)}! For the ${mission.axis}-axis, ${rule}.`;
    }
    return `Node missed at ${fmtCoord(clicked)} \u2014 aim for ${quadrantOf(target)}.`;
  }

  // src/scenes/StarChartScene.ts
  var StarChartScene = class extends import_phaser.default.Scene {
    hud;
    records = { highScore: 0, bestAccuracy: 0 };
    onSaveRecords;
    screen = "title";
    paused = false;
    layout = { left: 100, top: 100, size: 480, step: 30, cx: 340, cy: 340 };
    // Display objects
    bgImage;
    gridGfx;
    fxGfx;
    surveyCraft;
    cometSprite;
    tickTexts = [];
    quadrantTexts = [];
    axisLabels = [];
    reticleTag;
    rulerLabels = [];
    // Campaign state
    missions = [];
    activeMission = null;
    pendingCometAfterIndices = /* @__PURE__ */ new Set([2, 6, 10]);
    // After mission 3, 7, 11
    triggeredComets = /* @__PURE__ */ new Set();
    cometTimeLeft = 0;
    cometTotalTime = 12;
    cometProgress = 0;
    cometStart = { x: 0, y: 0 };
    cometEnd = { x: 0, y: 0 };
    stats = this.freshStats();
    placedNodes = [];
    lines = [];
    particles = [];
    errorSparks = [];
    // Craft & cursor
    hoverGrid = { x: 0, y: 0 };
    craftGrid = { x: 0, y: 0 };
    craftPos = { x: 0, y: 0 };
    craftTargetPos = { x: 0, y: 0 };
    craftAngle = 0;
    titleOrbitAngle = 0;
    elapsed = 0;
    transitionTimer = 0;
    pendingAdvance = null;
    // Touch & Gamepad
    touchActive = false;
    gamepadCooldown = 0;
    prevGamepadA = false;
    constructor() {
      super({ key: "StarChartScene" });
    }
    configure(hud, records, onSaveRecords) {
      this.hud = hud;
      this.records = { ...records };
      this.onSaveRecords = onSaveRecords;
    }
    freshStats() {
      return {
        score: 0,
        streak: 0,
        bestStreak: 0,
        shield: 100,
        attempts: 0,
        correct: 0,
        cometsCaught: 0,
        cometsTotal: 3,
        missionIndex: 0,
        totalMissions: 12,
        victory: false
      };
    }
    preload() {
      this.load.image("star_chart_bg", "assets/backgrounds/star_chart_bg.png");
      this.load.image("survey_craft", "assets/sprites/survey_craft.png");
      this.load.image("beacon_node", "assets/sprites/beacon_node.png");
      this.load.image("shield_node", "assets/sprites/shield_node.png");
      this.load.image("comet_head", "assets/sprites/comet_head.png");
    }
    create() {
      this.screen = "title";
      this.paused = false;
      this.placedNodes = [];
      this.lines = [];
      this.particles = [];
      this.errorSparks = [];
      this.tickTexts = [];
      this.quadrantTexts = [];
      this.axisLabels = [];
      this.rulerLabels = [];
      this.activeMission = null;
      this.pendingAdvance = null;
      this.transitionTimer = 0;
      this.bgImage = this.add.image(0, 0, "star_chart_bg").setOrigin(0.5).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.fxGfx = this.add.graphics().setDepth(6);
      const qLabels = [
        "Q I\n(+, +)",
        "Q II\n(-, +)",
        "Q III\n(-, -)",
        "Q IV\n(+, -)"
      ];
      this.quadrantTexts = qLabels.map(
        (txt) => this.add.text(0, 0, txt, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "20px",
          color: "#F4C95D",
          align: "center"
        }).setOrigin(0.5).setAlpha(0.16).setDepth(3)
      );
      for (let v = GRID_MIN; v <= GRID_MAX; v++) {
        if (v === 0) continue;
        const tx = this.add.text(0, 0, String(v), {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#E7D49A"
        }).setOrigin(0.5, 0).setDepth(4);
        tx.setData("axis", "x");
        tx.setData("val", v);
        this.tickTexts.push(tx);
        const ty = this.add.text(0, 0, String(v), {
          fontFamily: "SpaceMono, monospace",
          fontSize: "12px",
          color: "#E7D49A"
        }).setOrigin(1, 0.5).setDepth(4);
        ty.setData("axis", "y");
        ty.setData("val", v);
        this.tickTexts.push(ty);
      }
      const xLabel = this.add.text(0, 0, "x", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "16px",
        color: "#F4C95D"
      }).setOrigin(0.5).setDepth(5);
      const yLabel = this.add.text(0, 0, "y", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "16px",
        color: "#F4C95D"
      }).setOrigin(0.5).setDepth(5);
      this.axisLabels = [xLabel, yLabel];
      this.reticleTag = this.add.text(0, 0, "(0, 0)", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#0B132B",
        backgroundColor: "#5CE1E6",
        padding: { left: 6, right: 6, top: 2, bottom: 2 }
      }).setOrigin(0.5).setDepth(15).setVisible(false);
      this.surveyCraft = this.add.image(0, 0, "survey_craft").setOrigin(0.5).setDepth(12);
      this.cometSprite = this.add.image(0, 0, "comet_head").setOrigin(0.5).setDepth(11).setVisible(false);
      this.input.on("pointermove", this.handlePointerMove, this);
      this.input.on("pointerdown", this.handlePointerDown, this);
      this.input.on("pointerup", this.handlePointerUp, this);
      this.input.keyboard?.on("keydown", this.handleKeyDown, this);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
        this.input.off("pointermove", this.handlePointerMove, this);
        this.input.off("pointerdown", this.handlePointerDown, this);
        this.input.off("pointerup", this.handlePointerUp, this);
        this.input.keyboard?.off("keydown", this.handleKeyDown, this);
      });
      this.computeAndApplyLayout(this.scale.width, this.scale.height);
      this.craftPos = this.gridToWorld({ x: 3, y: 2 });
      this.craftTargetPos = { ...this.craftPos };
      this.surveyCraft.setPosition(this.craftPos.x, this.craftPos.y);
      if (this.hud) {
        this.hud.setRecords(this.records);
        this.hud.setMutedUI(sound.isMuted());
        this.hud.setScreen("title");
        this.hud.setReady();
      }
    }
    handleResize(gameSize) {
      this.computeAndApplyLayout(gameSize.width, gameSize.height);
    }
    computeAndApplyLayout(w, h) {
      if (this.bgImage) {
        const scaleX = w / this.bgImage.width;
        const scaleY = h / this.bgImage.height;
        const bgScale = Math.max(scaleX, scaleY);
        this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      }
      const insets = this.hud ? this.hud.getSafeInsets() : { top: 104, bottom: 64 };
      const padX = Math.max(20, Math.round(w * 0.04));
      const availW = Math.max(220, w - padX * 2);
      const availH = Math.max(220, h - insets.top - insets.bottom);
      const rawSize = Math.min(availW, availH, 680);
      const cells = GRID_MAX - GRID_MIN;
      const step = Math.max(12, Math.floor(rawSize / cells));
      const size = step * cells;
      const left = Math.round((w - size) / 2);
      const top = Math.round(insets.top + (availH - size) / 2);
      this.layout = {
        left,
        top,
        size,
        step,
        cx: left + size / 2,
        cy: top + size / 2
      };
      this.redrawStaticGrid();
      this.repositionEntities();
    }
    gridToWorld(p) {
      return {
        x: this.layout.cx + p.x * this.layout.step,
        y: this.layout.cy - p.y * this.layout.step
      };
    }
    worldToGrid(wx, wy) {
      const pad = this.layout.step * 0.65;
      if (wx < this.layout.left - pad || wx > this.layout.left + this.layout.size + pad || wy < this.layout.top - pad || wy > this.layout.top + this.layout.size + pad) {
        return null;
      }
      const gx = Math.round((wx - this.layout.cx) / this.layout.step);
      const gy = Math.round((this.layout.cy - wy) / this.layout.step);
      if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) {
        return null;
      }
      return { x: gx, y: gy };
    }
    redrawStaticGrid() {
      const g = this.gridGfx;
      g.clear();
      const { left, top, size, step, cx, cy } = this.layout;
      const margin = Math.max(14, Math.round(step * 0.55));
      g.fillStyle(725803, 0.84);
      g.fillRoundedRect(left - margin, top - margin, size + margin * 2, size + margin * 2, 12);
      g.lineStyle(2, 16042333, 0.55);
      g.strokeRoundedRect(left - margin, top - margin, size + margin * 2, size + margin * 2, 12);
      g.lineStyle(1, 6087142, 0.2);
      g.strokeRoundedRect(left - 2, top - 2, size + 4, size + 4, 4);
      for (let v = GRID_MIN; v <= GRID_MAX; v++) {
        if (v === 0) continue;
        const isMajor = v % 4 === 0;
        g.lineStyle(isMajor ? 1.5 : 1, isMajor ? 2902917 : 1715540, isMajor ? 0.85 : 0.72);
        const vx = cx + v * step;
        const vy = cy - v * step;
        g.lineBetween(vx, top, vx, top + size);
        g.lineBetween(left, vy, left + size, vy);
      }
      g.lineStyle(5, 16042333, 0.16);
      g.lineBetween(left - 6, cy, left + size + 6, cy);
      g.lineBetween(cx, top - 6, cx, top + size + 6);
      g.lineStyle(2.4, 16042333, 0.96);
      g.lineBetween(left - 6, cy, left + size + 6, cy);
      g.lineBetween(cx, top - 6, cx, top + size + 6);
      const ah = Math.max(5, Math.min(8, step * 0.24));
      g.fillStyle(16042333, 0.96);
      g.fillTriangle(left + size + 9, cy, left + size + 2, cy - ah * 0.65, left + size + 2, cy + ah * 0.65);
      g.fillTriangle(left - 9, cy, left - 2, cy - ah * 0.65, left - 2, cy + ah * 0.65);
      g.fillTriangle(cx, top - 9, cx - ah * 0.65, top - 2, cx + ah * 0.65, top - 2);
      g.fillTriangle(cx, top + size + 9, cx - ah * 0.65, top + size + 2, cx + ah * 0.65, top + size + 2);
      const showAllTicks = step >= 26;
      const tickFontSize = step >= 30 ? "12px" : step >= 22 ? "11px" : "10px";
      for (const t of this.tickTexts) {
        const axis = t.getData("axis");
        const val = t.getData("val");
        const visible = showAllTicks || val % 2 === 0;
        t.setVisible(visible);
        t.setFontSize(tickFontSize);
        if (axis === "x") {
          const px = cx + val * step;
          g.lineStyle(1.5, 16042333, 0.85);
          g.lineBetween(px, cy - 3, px, cy + 3);
          t.setPosition(px, cy + 5);
        } else {
          const py = cy - val * step;
          g.lineStyle(1.5, 16042333, 0.85);
          g.lineBetween(cx - 3, py, cx + 3, py);
          t.setPosition(cx - 6, py);
        }
      }
      const qOff = size * 0.25;
      const qFontSize = step >= 28 ? "22px" : "15px";
      const qCoords = [
        { x: cx + qOff, y: cy - qOff },
        { x: cx - qOff, y: cy - qOff },
        { x: cx - qOff, y: cy + qOff },
        { x: cx + qOff, y: cy + qOff }
      ];
      this.quadrantTexts.forEach((qt, idx) => {
        qt.setFontSize(qFontSize);
        qt.setPosition(qCoords[idx].x, qCoords[idx].y);
      });
      this.axisLabels[0].setPosition(left + size - 4, cy - 16);
      this.axisLabels[1].setPosition(cx + 15, top + 4);
    }
    repositionEntities() {
      const nodeScale = Math.max(0.11, Math.min(0.2, this.layout.step * 1.15 / 256));
      const craftScale = Math.max(0.14, Math.min(0.24, this.layout.step * 1.45 / 256));
      this.surveyCraft.setScale(craftScale);
      this.cometSprite.setScale(craftScale * 0.95);
      for (const node of this.placedNodes) {
        const p = this.gridToWorld(node.grid);
        node.sprite.setPosition(p.x, p.y).setScale(nodeScale);
        node.label.setPosition(p.x, p.y - this.layout.step * 0.65);
      }
      if (this.screen === "playing") {
        const p = this.gridToWorld(this.craftGrid);
        this.craftTargetPos = p;
        this.craftPos = { ...p };
        this.surveyCraft.setPosition(p.x, p.y);
      }
      this.rebuildRulerLabels();
    }
    // =========================================================
    // GAME FLOW
    // =========================================================
    startSurvey() {
      sound.unlockAndStartBgm();
      sound.play("click");
      this.clearBoard();
      this.stats = this.freshStats();
      this.missions = buildCampaignMissions();
      this.triggeredComets.clear();
      this.pendingAdvance = null;
      this.transitionTimer = 0;
      this.screen = "playing";
      this.cometSprite.setVisible(false);
      this.craftGrid = { x: 0, y: 0 };
      this.craftPos = this.gridToWorld(this.craftGrid);
      this.craftTargetPos = { ...this.craftPos };
      this.surveyCraft.setPosition(this.craftPos.x, this.craftPos.y);
      this.hud.setScreen("playing");
      this.hud.clearFeedback();
      this.computeAndApplyLayout(this.scale.width, this.scale.height);
      this.loadCoreMission(0);
    }
    clearBoard() {
      for (const n of this.placedNodes) {
        n.sprite.destroy();
        n.label.destroy();
      }
      this.placedNodes = [];
      this.lines = [];
      this.errorSparks = [];
      this.clearRulerLabels();
    }
    clearRulerLabels() {
      for (const t of this.rulerLabels) t.destroy();
      this.rulerLabels = [];
    }
    rebuildRulerLabels() {
      this.clearRulerLabels();
      for (const seg of this.lines) {
        if (seg.style === "ruler" && seg.unitLabel) {
          const pa = this.gridToWorld(seg.a);
          const pb = this.gridToWorld(seg.b);
          const mx = (pa.x + pb.x) / 2;
          const my = (pa.y + pb.y) / 2 - 14;
          const lbl = this.add.text(mx, my, seg.unitLabel, {
            fontFamily: "SpaceMono, monospace",
            fontSize: "13px",
            color: "#0B132B",
            backgroundColor: "#F4C95D",
            padding: { left: 6, right: 6, top: 2, bottom: 2 }
          }).setOrigin(0.5).setDepth(13);
          this.rulerLabels.push(lbl);
        }
      }
    }
    loadCoreMission(index) {
      if (index >= this.missions.length) {
        this.finishSurvey(true);
        return;
      }
      const prevPhase = this.activeMission ? this.activeMission.phase : 0;
      const mission = this.missions[index];
      this.stats.missionIndex = index;
      this.activeMission = mission;
      this.cometSprite.setVisible(false);
      if (prevPhase !== 0 && prevPhase !== mission.phase) {
        this.clearBoard();
        sound.play("phase_clear");
        const phaseIntro = mission.phase === 2 ? "Phase 2 Unlocked: Reflect beacons across axes to deploy Mirror Shields!" : "Phase 3 Unlocked: Measure & plot horizontal/vertical grid distances!";
        this.hud.showFeedback(phaseIntro, "comet", 3e3);
      } else if (mission.phase === 3) {
        this.clearBoard();
      }
      if (mission.anchor) {
        this.addBoardNode(mission.anchor, "anchor", true);
      }
      if (mission.secondBeacon) {
        this.addBoardNode(mission.secondBeacon, "beacon", true);
      }
      this.hud.updateStats(this.stats, mission.phase);
      this.hud.updateMission(mission);
    }
    startCometFlyby(afterMissionIdx) {
      this.triggeredComets.add(afterMissionIdx);
      const cometNum = this.triggeredComets.size - 1;
      const avoid = this.placedNodes.map((n) => n.grid);
      const cometMission = buildCometMission(cometNum, avoid);
      this.activeMission = cometMission;
      this.cometTotalTime = cometMission.timeLimit ?? 12;
      this.cometTimeLeft = this.cometTotalTime;
      this.cometProgress = 0;
      const { left, top, size } = this.layout;
      const flip = cometNum % 2 === 0;
      this.cometStart = { x: flip ? left - 40 : left + size + 40, y: top + size * (0.2 + 0.15 * cometNum) };
      this.cometEnd = { x: flip ? left + size + 40 : left - 40, y: top + size * (0.75 - 0.12 * cometNum) };
      const angle = Math.atan2(this.cometEnd.y - this.cometStart.y, this.cometEnd.x - this.cometStart.x);
      this.cometSprite.setPosition(this.cometStart.x, this.cometStart.y).setRotation(angle).setVisible(true);
      sound.play("comet_appear");
      this.hud.updateMission(cometMission);
      this.hud.showFeedback("Comet Flyby detected! Plot its coordinates before it vanishes!", "comet", 2600);
    }
    addBoardNode(grid, kind, pop = true) {
      const existing = this.placedNodes.find((n) => n.grid.x === grid.x && n.grid.y === grid.y);
      if (existing) return existing;
      const pos = this.gridToWorld(grid);
      const tex = kind === "shield" ? "shield_node" : "beacon_node";
      const targetScale = Math.max(0.11, Math.min(0.2, this.layout.step * 1.15 / 256));
      const sprite = this.add.image(pos.x, pos.y, tex).setOrigin(0.5).setDepth(9);
      if (pop) {
        sprite.setScale(0.01);
        this.tweens.add({
          targets: sprite,
          scale: targetScale,
          duration: 280,
          ease: "Back.easeOut"
        });
      } else {
        sprite.setScale(targetScale);
      }
      const labelColor = kind === "shield" ? "#5CE1E6" : "#F4C95D";
      const label = this.add.text(pos.x, pos.y - this.layout.step * 0.65, fmtCoord(grid), {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: labelColor,
        backgroundColor: "rgba(11, 19, 43, 0.82)",
        padding: { left: 4, right: 4, top: 1, bottom: 1 }
      }).setOrigin(0.5).setDepth(10);
      const node = { grid: { ...grid }, kind, sprite, label };
      this.placedNodes.push(node);
      return node;
    }
    spawnBurst(worldX, worldY, color, count = 18) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.35;
        const spd = 45 + Math.random() * 115;
        this.particles.push({
          x: worldX,
          y: worldY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.55 + Math.random() * 0.3,
          maxLife: 0.85,
          color,
          radius: 2 + Math.random() * 2.8
        });
      }
    }
    scheduleAdvance(delaySec, fn) {
      this.transitionTimer = delaySec;
      this.pendingAdvance = fn;
    }
    // =========================================================
    // PLAYER ACTIONS (PLOT & DISTANCE ANSWER)
    // =========================================================
    plotCoord(x, y) {
      if (this.screen !== "playing" || !this.activeMission || this.pendingAdvance) return false;
      if (this.activeMission.kind === "distance_measure") {
        this.hud.showFeedback("Select the distance in units from the buttons below!", "comet", 1800);
        return false;
      }
      sound.unlockAndStartBgm();
      const clicked = { x, y };
      const mission = this.activeMission;
      const target = mission.target;
      if (!target) return false;
      this.stats.attempts++;
      if (clicked.x === target.x && clicked.y === target.y) {
        this.stats.correct++;
        this.stats.streak++;
        if (this.stats.streak > this.stats.bestStreak) {
          this.stats.bestStreak = this.stats.streak;
        }
        const mult = Math.min(4, 1 + Math.floor((this.stats.streak - 1) / 2));
        this.craftGrid = { ...target };
        this.craftTargetPos = this.gridToWorld(target);
        const worldPt = this.gridToWorld(target);
        if (mission.kind === "comet") {
          const bonus = 250 * mult;
          this.stats.score += bonus;
          this.stats.cometsCaught++;
          this.stats.shield = Math.min(100, this.stats.shield + 15);
          this.cometSprite.setVisible(false);
          this.spawnBurst(worldPt.x, worldPt.y, 6087142, 28);
          this.spawnBurst(worldPt.x, worldPt.y, 16042333, 18);
          sound.play("comet_catch");
          navigator.vibrate?.(20);
          this.hud.showFeedback(`Comet intercepted at ${fmtCoord(target)}! +${bonus} pts & +15% Shield!`, "comet", 2200);
          this.hud.updateStats(this.stats, this.missions[this.stats.missionIndex]?.phase ?? 1);
          const nextIdx = this.stats.missionIndex + 1;
          this.scheduleAdvance(1, () => this.loadCoreMission(nextIdx));
          return true;
        }
        const pts = 100 * mult;
        this.stats.score += pts;
        if (mission.kind === "plot") {
          const prevBeacons = this.placedNodes.filter((n) => n.kind === "beacon");
          this.addBoardNode(target, "beacon", true);
          if (prevBeacons.length > 0) {
            this.lines.push({
              a: prevBeacons[prevBeacons.length - 1].grid,
              b: target,
              style: "constellation"
            });
            sound.play("constellation");
          } else {
            sound.play("plot");
          }
          if (prevBeacons.length === 3) {
            this.lines.push({
              a: target,
              b: prevBeacons[0].grid,
              style: "constellation"
            });
          }
          this.spawnBurst(worldPt.x, worldPt.y, 16042333, 20);
          this.hud.showFeedback(`Star beacon mapped at ${fmtCoord(target)}! +${pts} pts`, "success", 1900);
        } else if (mission.kind === "reflect" && mission.anchor) {
          this.addBoardNode(target, "shield", true);
          this.lines.push({
            a: mission.anchor,
            b: target,
            style: "mirror"
          });
          this.stats.shield = Math.min(100, this.stats.shield + 10);
          sound.play("reflect");
          this.spawnBurst(worldPt.x, worldPt.y, 6087142, 24);
          this.hud.showFeedback(
            `Mirror Shield deployed at ${fmtCoord(target)} across the ${mission.axis}-axis! +${pts} pts`,
            "success",
            2100
          );
        } else if (mission.kind === "distance_plot" && mission.anchor && mission.distance) {
          this.addBoardNode(target, "beacon", true);
          this.lines.push({
            a: mission.anchor,
            b: target,
            style: "ruler",
            unitLabel: `${mission.distance} units`
          });
          this.rebuildRulerLabels();
          sound.play("constellation");
          this.spawnBurst(worldPt.x, worldPt.y, 16042333, 22);
          this.hud.showFeedback(
            `Beacon plotted ${mission.distance} units ${mission.direction} at ${fmtCoord(target)}! +${pts} pts`,
            "success",
            2100
          );
        }
        navigator.vibrate?.(12);
        this.hud.updateStats(this.stats, mission.phase);
        const currentIdx = this.stats.missionIndex;
        if (this.pendingCometAfterIndices.has(currentIdx) && !this.triggeredComets.has(currentIdx)) {
          this.scheduleAdvance(1.05, () => this.startCometFlyby(currentIdx));
        } else {
          this.scheduleAdvance(0.95, () => this.loadCoreMission(currentIdx + 1));
        }
        return true;
      } else {
        this.stats.streak = 0;
        this.stats.shield = Math.max(0, this.stats.shield - 10);
        const worldPt = this.gridToWorld(clicked);
        this.spawnBurst(worldPt.x, worldPt.y, 16739179, 12);
        this.errorSparks.push({
          grid: clicked,
          life: 1.4,
          maxLife: 1.4,
          label: fmtCoord(clicked)
        });
        sound.play("error");
        const hint = analyzePlotMistake(mission, clicked);
        this.hud.showFeedback(hint, "error", 3400);
        this.hud.updateStats(this.stats, mission.phase);
        if (this.stats.shield <= 0) {
          this.finishSurvey(false);
        }
        return false;
      }
    }
    answerDistance(val) {
      if (this.screen !== "playing" || !this.activeMission || this.pendingAdvance) return false;
      const mission = this.activeMission;
      if (mission.kind !== "distance_measure" || mission.distance === void 0) return false;
      sound.unlockAndStartBgm();
      this.stats.attempts++;
      if (val === mission.distance) {
        this.stats.correct++;
        this.stats.streak++;
        if (this.stats.streak > this.stats.bestStreak) {
          this.stats.bestStreak = this.stats.streak;
        }
        const mult = Math.min(4, 1 + Math.floor((this.stats.streak - 1) / 2));
        const pts = 120 * mult;
        this.stats.score += pts;
        if (mission.anchor && mission.secondBeacon) {
          this.lines.push({
            a: mission.anchor,
            b: mission.secondBeacon,
            style: "ruler",
            unitLabel: `${mission.distance} units`
          });
          this.rebuildRulerLabels();
          const pa = this.gridToWorld(mission.anchor);
          const pb = this.gridToWorld(mission.secondBeacon);
          this.spawnBurst((pa.x + pb.x) / 2, (pa.y + pb.y) / 2, 16042333, 22);
        }
        sound.play("constellation");
        navigator.vibrate?.(12);
        this.hud.showFeedback(`Exact measurement: ${mission.distance} units! +${pts} pts`, "success", 2e3);
        this.hud.updateStats(this.stats, mission.phase);
        const currentIdx = this.stats.missionIndex;
        if (this.pendingCometAfterIndices.has(currentIdx) && !this.triggeredComets.has(currentIdx)) {
          this.scheduleAdvance(1.05, () => this.startCometFlyby(currentIdx));
        } else {
          this.scheduleAdvance(1, () => this.loadCoreMission(currentIdx + 1));
        }
        return true;
      } else {
        this.stats.streak = 0;
        this.stats.shield = Math.max(0, this.stats.shield - 10);
        sound.play("error");
        const hint = mission.anchor && mission.secondBeacon ? `Not ${val}! Count the grid steps across the axis between ${fmtCoord(mission.anchor)} and ${fmtCoord(mission.secondBeacon)}.` : `Not ${val} \u2014 check the difference between the aligned coordinates!`;
        this.hud.showFeedback(hint, "error", 3200);
        this.hud.updateStats(this.stats, mission.phase);
        if (this.stats.shield <= 0) {
          this.finishSurvey(false);
        }
        return false;
      }
    }
    finishSurvey(victory) {
      this.screen = "gameover";
      this.stats.victory = victory;
      this.pendingAdvance = null;
      this.cometSprite.setVisible(false);
      this.reticleTag.setVisible(false);
      const acc = this.stats.attempts > 0 ? Math.round(this.stats.correct / this.stats.attempts * 100) : 100;
      const updated = {
        highScore: Math.max(this.records.highScore, this.stats.score),
        bestAccuracy: Math.max(this.records.bestAccuracy, acc)
      };
      this.records = updated;
      this.onSaveRecords?.(updated);
      if (victory) {
        sound.play("phase_clear");
      } else {
        sound.play("error");
      }
      this.hud.showSummary(this.stats, this.records);
    }
    // =========================================================
    // INPUT HANDLERS (MOUSE, TOUCH, KEYBOARD, GAMEPAD)
    // =========================================================
    handlePointerMove(pointer) {
      if (this.screen !== "playing") return;
      const pt = this.worldToGrid(pointer.x, pointer.y);
      if (pt) {
        this.hoverGrid = pt;
        this.hud.updateCursor(pt);
      }
    }
    handlePointerDown(pointer) {
      if (this.screen !== "playing") return;
      sound.unlockAndStartBgm();
      const pt = this.worldToGrid(pointer.x, pointer.y);
      if (!pt) return;
      this.hoverGrid = pt;
      this.hud.updateCursor(pt);
      if (pointer.wasTouch) {
        this.touchActive = true;
      } else {
        this.plotCoord(pt.x, pt.y);
      }
    }
    handlePointerUp(pointer) {
      if (this.screen !== "playing" || !this.touchActive) return;
      this.touchActive = false;
      const pt = this.worldToGrid(pointer.x, pointer.y) ?? this.hoverGrid;
      if (pt) {
        this.plotCoord(pt.x, pt.y);
      }
    }
    handleKeyDown(event) {
      if (event.key === "m" || event.key === "M") {
        const muted = sound.toggleMute();
        this.hud.setMutedUI(muted);
        return;
      }
      if (this.screen === "title" && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        this.startSurvey();
        return;
      }
      if (this.screen === "gameover" && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        this.startSurvey();
        return;
      }
      if (this.screen !== "playing") return;
      if (this.activeMission?.kind === "distance_measure" && this.activeMission.choices) {
        const idx = parseInt(event.key, 10) - 1;
        if (idx >= 0 && idx < this.activeMission.choices.length) {
          this.answerDistance(this.activeMission.choices[idx]);
          return;
        }
      }
      const cur = this.hoverGrid ?? { x: 0, y: 0 };
      let moved = false;
      if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
        cur.x = Math.max(GRID_MIN, cur.x - 1);
        moved = true;
      } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
        cur.x = Math.min(GRID_MAX, cur.x + 1);
        moved = true;
      } else if (event.key === "ArrowUp" || event.key === "w" || event.key === "W") {
        cur.y = Math.min(GRID_MAX, cur.y + 1);
        moved = true;
      } else if (event.key === "ArrowDown" || event.key === "s" || event.key === "S") {
        cur.y = Math.max(GRID_MIN, cur.y - 1);
        moved = true;
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        this.plotCoord(cur.x, cur.y);
        return;
      }
      if (moved) {
        event.preventDefault();
        this.hoverGrid = { ...cur };
        this.hud.updateCursor(this.hoverGrid);
      }
    }
    pollGamepad(dt) {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads[0];
      if (!pad) return;
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
      const aPressed = Boolean(pad.buttons[0]?.pressed);
      const aJustPressed = aPressed && !this.prevGamepadA;
      this.prevGamepadA = aPressed;
      if (this.screen !== "playing") {
        if (aJustPressed) this.startSurvey();
        return;
      }
      if (this.gamepadCooldown <= 0) {
        const ax = pad.axes[0] ?? 0;
        const ay = pad.axes[1] ?? 0;
        const dx = pad.buttons[15]?.pressed || ax > 0.5 ? 1 : pad.buttons[14]?.pressed || ax < -0.5 ? -1 : 0;
        const dy = pad.buttons[12]?.pressed || ay < -0.5 ? 1 : pad.buttons[13]?.pressed || ay > 0.5 ? -1 : 0;
        if (dx !== 0 || dy !== 0) {
          const cur = this.hoverGrid ?? { x: 0, y: 0 };
          this.hoverGrid = {
            x: Math.max(GRID_MIN, Math.min(GRID_MAX, cur.x + dx)),
            y: Math.max(GRID_MIN, Math.min(GRID_MAX, cur.y + dy))
          };
          this.hud.updateCursor(this.hoverGrid);
          this.gamepadCooldown = 0.14;
        }
      }
      if (aJustPressed && this.hoverGrid) {
        this.plotCoord(this.hoverGrid.x, this.hoverGrid.y);
      }
    }
    // =========================================================
    // UPDATE & DETERMINISTIC SIMULATION
    // =========================================================
    update(_time, delta) {
      if (this.paused) return;
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
    }
    stepSimulation(dt) {
      this.elapsed += dt;
      this.pollGamepad(dt);
      if (this.pendingAdvance) {
        this.transitionTimer -= dt;
        if (this.transitionTimer <= 0) {
          const fn = this.pendingAdvance;
          this.pendingAdvance = null;
          fn();
        }
      }
      if (this.screen === "title") {
        this.titleOrbitAngle += dt * 0.48;
        const r = this.layout.size * 0.3;
        const nx = this.layout.cx + Math.cos(this.titleOrbitAngle) * r;
        const ny = this.layout.cy + Math.sin(this.titleOrbitAngle) * r;
        this.craftAngle = this.titleOrbitAngle + Math.PI;
        this.craftPos = { x: nx, y: ny };
        this.surveyCraft.setPosition(nx, ny).setRotation(this.craftAngle);
      } else {
        const dx = this.craftTargetPos.x - this.craftPos.x;
        const dy = this.craftTargetPos.y - this.craftPos.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1.5) {
          const speed = Math.max(240, dist * 5.2);
          const step = Math.min(dist, speed * dt);
          this.craftPos.x += dx / dist * step;
          this.craftPos.y += dy / dist * step;
          const targetAng = Math.atan2(dy, dx) + Math.PI / 2;
          this.craftAngle = import_phaser.default.Math.Angle.RotateTo(this.craftAngle, targetAng, dt * 8);
        }
        this.surveyCraft.setPosition(this.craftPos.x, this.craftPos.y).setRotation(this.craftAngle);
      }
      if (this.screen === "playing" && this.activeMission?.kind === "comet" && !this.pendingAdvance) {
        this.cometTimeLeft = Math.max(0, this.cometTimeLeft - dt);
        this.cometProgress = 1 - this.cometTimeLeft / Math.max(1e-3, this.cometTotalTime);
        const cx = import_phaser.default.Math.Linear(this.cometStart.x, this.cometEnd.x, this.cometProgress);
        const cy = import_phaser.default.Math.Linear(this.cometStart.y, this.cometEnd.y, this.cometProgress);
        this.cometSprite.setPosition(cx, cy);
        this.hud.updateCometTimer(this.cometTimeLeft / this.cometTotalTime);
        if (this.cometTimeLeft <= 0) {
          this.cometSprite.setVisible(false);
          this.hud.showFeedback("The comet streaked past the sector! Returning to survey.", "error", 2200);
          const nextIdx = this.stats.missionIndex + 1;
          this.scheduleAdvance(1, () => this.loadCoreMission(nextIdx));
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.particles.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }
      for (let i = this.errorSparks.length - 1; i >= 0; i--) {
        const s = this.errorSparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          this.errorSparks.splice(i, 1);
        }
      }
      this.renderDynamicOverlay();
    }
    renderDynamicOverlay() {
      const g = this.fxGfx;
      g.clear();
      const { left, top, size, cx, cy, step } = this.layout;
      const pulse = 0.55 + 0.45 * Math.sin(this.elapsed * 4.2);
      if (this.screen === "playing" && this.activeMission?.kind === "reflect" && this.activeMission.axis) {
        g.lineStyle(8, 6087142, 0.16 + 0.14 * pulse);
        if (this.activeMission.axis === "x") {
          g.lineBetween(left - 6, cy, left + size + 6, cy);
        } else {
          g.lineBetween(cx, top - 6, cx, top + size + 6);
        }
        g.lineStyle(2.5, 6087142, 0.72 + 0.25 * pulse);
        if (this.activeMission.axis === "x") {
          g.lineBetween(left - 6, cy, left + size + 6, cy);
        } else {
          g.lineBetween(cx, top - 6, cx, top + size + 6);
        }
      }
      if (this.screen === "playing" && this.activeMission?.anchor) {
        const pa = this.gridToWorld(this.activeMission.anchor);
        g.lineStyle(2.2, 16042333, 0.45 + 0.45 * pulse);
        g.strokeCircle(pa.x, pa.y, step * (0.58 + 0.12 * pulse));
      }
      if (this.screen === "playing" && this.activeMission?.secondBeacon) {
        const pb = this.gridToWorld(this.activeMission.secondBeacon);
        g.lineStyle(2.2, 6087142, 0.45 + 0.45 * pulse);
        g.strokeCircle(pb.x, pb.y, step * (0.58 + 0.12 * pulse));
      }
      for (const seg of this.lines) {
        const pa = this.gridToWorld(seg.a);
        const pb = this.gridToWorld(seg.b);
        if (seg.style === "constellation") {
          g.lineStyle(6, 16042333, 0.18);
          g.lineBetween(pa.x, pa.y, pb.x, pb.y);
          g.lineStyle(2.2, 16770191, 0.92);
          g.lineBetween(pa.x, pa.y, pb.x, pb.y);
        } else if (seg.style === "mirror") {
          g.lineStyle(5, 6087142, 0.18);
          g.lineBetween(pa.x, pa.y, pb.x, pb.y);
          this.drawDashedLine(g, pa.x, pa.y, pb.x, pb.y, 6087142, 0.9, 8, 6);
        } else if (seg.style === "ruler") {
          g.lineStyle(5, 16042333, 0.2);
          g.lineBetween(pa.x, pa.y, pb.x, pb.y);
          g.lineStyle(2.4, 16042333, 0.95);
          g.lineBetween(pa.x, pa.y, pb.x, pb.y);
        }
      }
      if (this.cometSprite.visible) {
        const tx = this.cometSprite.x;
        const ty = this.cometSprite.y;
        const tailX = import_phaser.default.Math.Linear(this.cometStart.x, tx, 0.72);
        const tailY = import_phaser.default.Math.Linear(this.cometStart.y, ty, 0.72);
        g.lineStyle(6, 6087142, 0.22);
        g.lineBetween(tailX, tailY, tx, ty);
        g.lineStyle(2, 16771235, 0.7);
        g.lineBetween(tailX, tailY, tx, ty);
      }
      for (const s of this.errorSparks) {
        const p = this.gridToWorld(s.grid);
        const alpha = Math.max(0, s.life / s.maxLife);
        const rad = step * (0.35 + (1 - alpha) * 0.45);
        g.lineStyle(2.5, 16739179, alpha);
        g.strokeCircle(p.x, p.y, rad);
        g.lineBetween(p.x - 6, p.y - 6, p.x + 6, p.y + 6);
        g.lineBetween(p.x + 6, p.y - 6, p.x - 6, p.y + 6);
      }
      for (const p of this.particles) {
        const alpha = Math.max(0, p.life / p.maxLife);
        g.fillStyle(p.color, alpha);
        g.fillCircle(p.x, p.y, p.radius * alpha);
      }
      if (this.screen === "playing" && this.hoverGrid && this.activeMission?.kind !== "distance_measure") {
        const rp = this.gridToWorld(this.hoverGrid);
        const r = Math.max(9, step * 0.36);
        this.drawDashedLine(g, rp.x, rp.y, rp.x, cy, 6087142, 0.32, 4, 4);
        this.drawDashedLine(g, rp.x, rp.y, cx, rp.y, 6087142, 0.32, 4, 4);
        g.lineStyle(2, 6087142, 0.95);
        g.strokeCircle(rp.x, rp.y, r);
        g.lineBetween(rp.x - r - 5, rp.y, rp.x - r + 3, rp.y);
        g.lineBetween(rp.x + r - 3, rp.y, rp.x + r + 5, rp.y);
        g.lineBetween(rp.x, rp.y - r - 5, rp.x, rp.y - r + 3);
        g.lineBetween(rp.x, rp.y + r - 3, rp.x, rp.y + r + 5);
        g.fillStyle(16042333, 0.95);
        g.fillCircle(rp.x, rp.y, 3);
        const tagX = this.hoverGrid.x > 5 ? rp.x - 38 : rp.x + 38;
        const tagY = this.hoverGrid.y > 6 ? rp.y + 24 : rp.y - 24;
        this.reticleTag.setText(fmtCoord(this.hoverGrid)).setPosition(tagX, tagY).setVisible(true);
      } else {
        this.reticleTag.setVisible(false);
      }
    }
    drawDashedLine(g, x1, y1, x2, y2, color, alpha, dashLen, gapLen) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      if (dist < 1) return;
      const ux = (x2 - x1) / dist;
      const uy = (y2 - y1) / dist;
      g.lineStyle(1.6, color, alpha);
      let d = 0;
      while (d < dist) {
        const segEnd = Math.min(dist, d + dashLen);
        g.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * segEnd, y1 + uy * segEnd);
        d += dashLen + gapLen;
      }
    }
    // =========================================================
    // PUBLIC DEBUG / PLAYTEST API
    // =========================================================
    setPaused(val) {
      this.paused = val;
    }
    getStateSnapshot() {
      const acc = this.stats.attempts > 0 ? Math.round(this.stats.correct / this.stats.attempts * 100) : 100;
      return {
        screen: this.screen,
        score: this.stats.score,
        lives: Math.ceil(this.stats.shield / 20),
        shield: this.stats.shield,
        streak: this.stats.streak,
        phase: this.activeMission?.phase ?? 1,
        missionIndex: this.stats.missionIndex,
        totalMissions: this.stats.totalMissions,
        activeMissionKind: this.activeMission?.kind ?? null,
        activePrompt: this.activeMission?.promptText ?? "",
        target: this.activeMission?.target ? { ...this.activeMission.target } : null,
        distanceAnswer: this.activeMission?.kind === "distance_measure" ? this.activeMission.distance ?? null : null,
        player: { x: Math.round(this.craftPos.x), y: Math.round(this.craftPos.y) },
        cometActive: this.activeMission?.kind === "comet",
        cometTimeLeft: Number(this.cometTimeLeft.toFixed(2)),
        accuracy: acc
      };
    }
  };

  // src/main.ts
  var STORAGE_KEY = "quadrant_beacon_mapper_records";
  var DEFAULT_RECORDS = { highScore: 0, bestAccuracy: 0 };
  async function boot() {
    try {
      await document.fonts.ready;
    } catch {
    }
    void sound.preload();
    let records = { ...DEFAULT_RECORDS };
    const scene = new StarChartScene();
    const hud = new HudController({
      onStart: () => scene.startSurvey(),
      onReplay: () => scene.startSurvey(),
      onToggleMute: () => sound.toggleMute(),
      onSelectDistance: (val) => {
        scene.answerDistance(val);
      }
    });
    scene.configure(hud, records, (updated) => {
      records = updated;
      hud.setRecords(records);
      void saveState(STORAGE_KEY, records);
    });
    void loadState(STORAGE_KEY, DEFAULT_RECORDS).then((rawSaved) => {
      records = {
        highScore: Math.max(records.highScore, Number.isFinite(rawSaved?.highScore) ? Number(rawSaved.highScore) : 0),
        bestAccuracy: Math.max(records.bestAccuracy, Number.isFinite(rawSaved?.bestAccuracy) ? Number(rawSaved.bestAccuracy) : 0)
      };
      scene.configure(hud, records, (updated) => {
        records = updated;
        hud.setRecords(records);
        void saveState(STORAGE_KEY, records);
      });
      hud.setRecords(records);
    });
    registerAutoSave(() => ({ [STORAGE_KEY]: records }), { intervalMs: 15e3 });
    const container = document.getElementById("game-container");
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0B132B",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [scene]
    });
    game.events.once("ready", () => {
      game.canvas?.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    });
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
        scene.setPaused(true);
      },
      resume() {
        scene.setPaused(false);
      },
      startSurvey() {
        scene.startSurvey();
      },
      plotCoord(x, y) {
        return scene.plotCoord(x, y);
      },
      answerDistance(val) {
        return scene.answerDistance(val);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWdZOXVETy9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL1N0YXJDaGFydFNjZW5lLnRzIiwgIi4uL3NyYy9taXNzaW9ucy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgc291bmQgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL2h1ZCc7XG5pbXBvcnQgeyBTdGFyQ2hhcnRTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1N0YXJDaGFydFNjZW5lJztcbmltcG9ydCB0eXBlIHsgU2F2ZWRSZWNvcmRzIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IFNUT1JBR0VfS0VZID0gJ3F1YWRyYW50X2JlYWNvbl9tYXBwZXJfcmVjb3Jkcyc7XG5jb25zdCBERUZBVUxUX1JFQ09SRFM6IFNhdmVkUmVjb3JkcyA9IHsgaGlnaFNjb3JlOiAwLCBiZXN0QWNjdXJhY3k6IDAgfTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3IgbG9jYWwgQGZvbnQtZmFjZSBmb250cyBzbyBDYW52YXMvV2ViR0wgbGFiZWxzIHJlbmRlciBjbGVhbmx5XG4gIHRyeSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIEZhbGxiYWNrIGdyYWNlZnVsbHkgaWYgZm9udHMgQVBJIGlzIHVuYXZhaWxhYmxlXG4gIH1cblxuICAvLyBLaWNrIG9mZiBhdWRpbyBhc3NldCBwcmVsb2FkaW5nICh1bmxvY2tzIG9uIGZpcnN0IHVzZXIgZ2VzdHVyZSlcbiAgdm9pZCBzb3VuZC5wcmVsb2FkKCk7XG5cbiAgbGV0IHJlY29yZHM6IFNhdmVkUmVjb3JkcyA9IHsgLi4uREVGQVVMVF9SRUNPUkRTIH07XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgU3RhckNoYXJ0U2NlbmUoKTtcblxuICBjb25zdCBodWQgPSBuZXcgSHVkQ29udHJvbGxlcih7XG4gICAgb25TdGFydDogKCkgPT4gc2NlbmUuc3RhcnRTdXJ2ZXkoKSxcbiAgICBvblJlcGxheTogKCkgPT4gc2NlbmUuc3RhcnRTdXJ2ZXkoKSxcbiAgICBvblRvZ2dsZU11dGU6ICgpID0+IHNvdW5kLnRvZ2dsZU11dGUoKSxcbiAgICBvblNlbGVjdERpc3RhbmNlOiAodmFsKSA9PiB7XG4gICAgICBzY2VuZS5hbnN3ZXJEaXN0YW5jZSh2YWwpO1xuICAgIH0sXG4gIH0pO1xuXG4gIHNjZW5lLmNvbmZpZ3VyZShodWQsIHJlY29yZHMsICh1cGRhdGVkKSA9PiB7XG4gICAgcmVjb3JkcyA9IHVwZGF0ZWQ7XG4gICAgaHVkLnNldFJlY29yZHMocmVjb3Jkcyk7XG4gICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHJlY29yZHMpO1xuICB9KTtcblxuICAvLyBIeWRyYXRlIHNhdmVkIHJlY29yZHMgYXN5bmNocm9ub3VzbHkgc28gYm9vdCBuZXZlciBzdGFsbHMgb24gaG9zdCBJUENcbiAgdm9pZCBsb2FkU3RhdGU8UGFydGlhbDxTYXZlZFJlY29yZHM+PihTVE9SQUdFX0tFWSwgREVGQVVMVF9SRUNPUkRTKS50aGVuKChyYXdTYXZlZCkgPT4ge1xuICAgIHJlY29yZHMgPSB7XG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHJlY29yZHMuaGlnaFNjb3JlLCBOdW1iZXIuaXNGaW5pdGUocmF3U2F2ZWQ/LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3U2F2ZWQuaGlnaFNjb3JlKSA6IDApLFxuICAgICAgYmVzdEFjY3VyYWN5OiBNYXRoLm1heChyZWNvcmRzLmJlc3RBY2N1cmFjeSwgTnVtYmVyLmlzRmluaXRlKHJhd1NhdmVkPy5iZXN0QWNjdXJhY3kpID8gTnVtYmVyKHJhd1NhdmVkLmJlc3RBY2N1cmFjeSkgOiAwKSxcbiAgICB9O1xuICAgIHNjZW5lLmNvbmZpZ3VyZShodWQsIHJlY29yZHMsICh1cGRhdGVkKSA9PiB7XG4gICAgICByZWNvcmRzID0gdXBkYXRlZDtcbiAgICAgIGh1ZC5zZXRSZWNvcmRzKHJlY29yZHMpO1xuICAgICAgdm9pZCBzYXZlU3RhdGUoU1RPUkFHRV9LRVksIHJlY29yZHMpO1xuICAgIH0pO1xuICAgIGh1ZC5zZXRSZWNvcmRzKHJlY29yZHMpO1xuICB9KTtcblxuICByZWdpc3RlckF1dG9TYXZlKCgpID0+ICh7IFtTVE9SQUdFX0tFWV06IHJlY29yZHMgfSksIHsgaW50ZXJ2YWxNczogMTUwMDAgfSk7XG5cbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJykhO1xuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGNvbnRhaW5lcixcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzBCMTMyQicsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICB9KTtcbiAgfSk7XG5cbiAgLy8gRXhwb3NlIGRldGVybWluaXN0aWMgd2luZG93LmdhbWUgaGFuZGxlIGZvciBhdXRvbWF0ZWQgcGxheXRlc3RzXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBzY2VuZS5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBzdGFydFN1cnZleSgpIHtcbiAgICAgIHNjZW5lLnN0YXJ0U3VydmV5KCk7XG4gICAgfSxcbiAgICBwbG90Q29vcmQoeDogbnVtYmVyLCB5OiBudW1iZXIpIHtcbiAgICAgIHJldHVybiBzY2VuZS5wbG90Q29vcmQoeCwgeSk7XG4gICAgfSxcbiAgICBhbnN3ZXJEaXN0YW5jZSh2YWw6IG51bWJlcikge1xuICAgICAgcmV0dXJuIHNjZW5lLmFuc3dlckRpc3RhbmNlKHZhbCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdwbG90J1xuICB8ICdyZWZsZWN0J1xuICB8ICdjb25zdGVsbGF0aW9uJ1xuICB8ICdjb21ldF9hcHBlYXInXG4gIHwgJ2NvbWV0X2NhdGNoJ1xuICB8ICdlcnJvcidcbiAgfCAncGhhc2VfY2xlYXInXG4gIHwgJ2NsaWNrJztcblxuY2xhc3MgU291bmRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM2LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdxdWFkcmFudF9iZWFjb25fbWFwcGVyX211dGUnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMuYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vY2VsZXN0aWFsX2JnbS5tcDMnLFxuICAgICAgcGxvdDogJ2Fzc2V0cy9hdWRpby9zZnhfcGxvdC53YXYnLFxuICAgICAgcmVmbGVjdDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVmbGVjdC53YXYnLFxuICAgICAgY29uc3RlbGxhdGlvbjogJ2Fzc2V0cy9hdWRpby9zZnhfY29uc3RlbGxhdGlvbi53YXYnLFxuICAgICAgY29tZXRfYXBwZWFyOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21ldF9hcHBlYXIud2F2JyxcbiAgICAgIGNvbWV0X2NhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9jb21ldF9jYXRjaC53YXYnLFxuICAgICAgZXJyb3I6ICdhc3NldHMvYXVkaW8vc2Z4X2Vycm9yLndhdicsXG4gICAgICBwaGFzZV9jbGVhcjogJ2Fzc2V0cy9hdWRpby9zZnhfcGhhc2VfY2xlYXIud2F2JyxcbiAgICAgIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzYsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIHJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIHsgcmF0ZSwgaml0dGVyOiAwLjAzIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBzb3VuZCA9IG5ldyBTb3VuZENvbnRyb2xsZXIoKTtcbiIsICJpbXBvcnQgdHlwZSB7IEdhbWVTY3JlZW4sIEdyaWRQb2ludCwgTWlzc2lvbiwgU2F2ZWRSZWNvcmRzLCBTdXJ2ZXlTdGF0cyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIEh1ZENhbGxiYWNrcyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUmVwbGF5OiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG4gIG9uU2VsZWN0RGlzdGFuY2U6ICh2YWw6IG51bWJlcikgPT4gdm9pZDtcbn1cblxuY29uc3QgUEhBU0VfTkFNRVM6IFJlY29yZDwxIHwgMiB8IDMsIHN0cmluZz4gPSB7XG4gIDE6ICdQSEFTRSAxLzMgXHUwMEI3IE9SREVSRUQgUEFJUlMnLFxuICAyOiAnUEhBU0UgMi8zIFx1MDBCNyBBWElTIFJFRkxFQ1RJT05TJyxcbiAgMzogJ1BIQVNFIDMvMyBcdTAwQjcgR1JJRCBESVNUQU5DRVMnLFxufTtcblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykhO1xuICBwcml2YXRlIGh1ZEJvdHRvbSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtYm90dG9tJykhO1xuICBwcml2YXRlIHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIHN1bW1hcnlPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktb3ZlcmxheScpITtcblxuICBwcml2YXRlIHBoYXNlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXBoYXNlJykhO1xuICBwcml2YXRlIG1pc3Npb25FbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbWlzc2lvbicpITtcbiAgcHJpdmF0ZSBzY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgcHJpdmF0ZSBzdHJlYWtFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICBwcml2YXRlIHNoaWVsZEZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpZWxkLWZpbGwnKSE7XG4gIHByaXZhdGUgc2hpZWxkVmFsRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNoaWVsZC12YWwnKSE7XG4gIHByaXZhdGUgbXV0ZUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmliYm9uRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1yaWJib24nKSE7XG4gIHByaXZhdGUgdGFnRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi10YWcnKSE7XG4gIHByaXZhdGUgcHJvbXB0RWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbWlzc2lvbi1wcm9tcHQnKSE7XG4gIHByaXZhdGUgY3Vyc29yRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY3Vyc29yLXJlYWRvdXQnKSE7XG4gIHByaXZhdGUgY29tZXRXcmFwRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tZXQtdGltZXItd3JhcCcpITtcbiAgcHJpdmF0ZSBjb21ldEZpbGxFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb21ldC10aW1lci1maWxsJykhO1xuXG4gIHByaXZhdGUgdG9hc3RFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10b2FzdCcpITtcbiAgcHJpdmF0ZSBjaG9pY2VzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZGlzdGFuY2UtY2hvaWNlcycpITtcblxuICBwcml2YXRlIHRpdGxlUmVjb3JkRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtcmVjb3JkJykhO1xuICBwcml2YXRlIHRpdGxlQmVzdFNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdC1zY29yZScpITtcbiAgcHJpdmF0ZSB0aXRsZUJlc3RBY2NFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1iZXN0LWFjYycpITtcbiAgcHJpdmF0ZSBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZXBsYXlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtbWFyeVRpdGxlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS10aXRsZScpITtcbiAgcHJpdmF0ZSBzdW1tYXJ5U3RhcnNFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LXN0YXJzJykhO1xuICBwcml2YXRlIHN1bW1hcnlEZXNjRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1kZXNjJykhO1xuICBwcml2YXRlIHN0YXRGaW5hbFNjb3JlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1maW5hbC1zY29yZScpITtcbiAgcHJpdmF0ZSBzdGF0QWNjdXJhY3lFbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWFjY3VyYWN5JykhO1xuICBwcml2YXRlIHN0YXRCZXN0U3RyZWFrRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1iZXN0LXN0cmVhaycpITtcbiAgcHJpdmF0ZSBzdGF0Q29tZXRzRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1jb21ldHMnKSE7XG4gIHByaXZhdGUgc3VtbWFyeUJlc3RTY29yZUVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktYmVzdC1zY29yZScpITtcblxuICBwcml2YXRlIGNhbGxiYWNrczogSHVkQ2FsbGJhY2tzO1xuICBwcml2YXRlIHRvYXN0VGltZXI6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoY2FsbGJhY2tzOiBIdWRDYWxsYmFja3MpIHtcbiAgICB0aGlzLmNhbGxiYWNrcyA9IGNhbGxiYWNrcztcbiAgICB0aGlzLnN0YXJ0QnRuLmRpc2FibGVkID0gdHJ1ZTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAoIXRoaXMucmVhZHkpIHJldHVybjtcbiAgICAgIHRoaXMuY2FsbGJhY2tzLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMucmVwbGF5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLmNhbGxiYWNrcy5vblJlcGxheSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmNhbGxiYWNrcy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZWRVSShtdXRlZCk7XG4gICAgfSk7XG4gIH1cblxuICBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlYWR5ID0gdHJ1ZTtcbiAgICB0aGlzLnN0YXJ0QnRuLmRpc2FibGVkID0gZmFsc2U7XG4gIH1cblxuICBzZXRNdXRlZFVJKG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5tdXRlQnRuLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTic7XG4gIH1cblxuICBzZXRSZWNvcmRzKHJlY29yZHM6IFNhdmVkUmVjb3Jkcyk6IHZvaWQge1xuICAgIGlmIChyZWNvcmRzLmhpZ2hTY29yZSA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmRFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudGl0bGVCZXN0U2NvcmVFbC50ZXh0Q29udGVudCA9IFN0cmluZyhyZWNvcmRzLmhpZ2hTY29yZSk7XG4gICAgICB0aGlzLnRpdGxlQmVzdEFjY0VsLnRleHRDb250ZW50ID0gYCR7cmVjb3Jkcy5iZXN0QWNjdXJhY3l9JWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVSZWNvcmRFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gICAgdGhpcy5zdW1tYXJ5QmVzdFNjb3JlRWwudGV4dENvbnRlbnQgPSBTdHJpbmcocmVjb3Jkcy5oaWdoU2NvcmUpO1xuICB9XG5cbiAgc2V0U2NyZWVuKHNjcmVlbjogR2FtZVNjcmVlbik6IHZvaWQge1xuICAgIGlmIChzY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSBlbHNlIGlmIChzY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmh1ZEJvdHRvbS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGVTdGF0cyhzdGF0czogU3VydmV5U3RhdHMsIHBoYXNlOiAxIHwgMiB8IDMpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlRWwudGV4dENvbnRlbnQgPSBQSEFTRV9OQU1FU1twaGFzZV07XG4gICAgY29uc3Qgc2hvd25NaXNzaW9uID0gTWF0aC5taW4oc3RhdHMubWlzc2lvbkluZGV4ICsgMSwgc3RhdHMudG90YWxNaXNzaW9ucyk7XG4gICAgdGhpcy5taXNzaW9uRWwudGV4dENvbnRlbnQgPSBgTUlTU0lPTiAke3Nob3duTWlzc2lvbn0vJHtzdGF0cy50b3RhbE1pc3Npb25zfWA7XG4gICAgdGhpcy5zY29yZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLnNjb3JlKTtcbiAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNCwgMSArIE1hdGguZmxvb3Ioc3RhdHMuc3RyZWFrIC8gMikpO1xuICAgIHRoaXMuc3RyZWFrRWwudGV4dENvbnRlbnQgPSBzdGF0cy5zdHJlYWsgPiAwID8gYCR7c3RhdHMuc3RyZWFrfSAoeCR7bXVsdH0pYCA6ICcwJztcbiAgICB0aGlzLnNoaWVsZEZpbGxFbC5zdHlsZS53aWR0aCA9IGAke3N0YXRzLnNoaWVsZH0lYDtcbiAgICB0aGlzLnNoaWVsZEZpbGxFbC5jbGFzc0xpc3QudG9nZ2xlKCdsb3cnLCBzdGF0cy5zaGllbGQgPD0gMzApO1xuICAgIHRoaXMuc2hpZWxkVmFsRWwudGV4dENvbnRlbnQgPSBgJHtzdGF0cy5zaGllbGR9JWA7XG4gIH1cblxuICB1cGRhdGVNaXNzaW9uKG1pc3Npb246IE1pc3Npb24pOiB2b2lkIHtcbiAgICBjb25zdCBpc0NvbWV0ID0gbWlzc2lvbi5raW5kID09PSAnY29tZXQnO1xuICAgIHRoaXMucmliYm9uRWwuY2xhc3NMaXN0LnRvZ2dsZSgnY29tZXQtbW9kZScsIGlzQ29tZXQpO1xuICAgIHRoaXMudGFnRWwuY2xhc3NMaXN0LnRvZ2dsZSgnY29tZXQnLCBpc0NvbWV0KTtcbiAgICB0aGlzLnRhZ0VsLnRleHRDb250ZW50ID0gbWlzc2lvbi50YWc7XG4gICAgdGhpcy5wcm9tcHRFbC5pbm5lckhUTUwgPSBtaXNzaW9uLnByb21wdEh0bWw7XG5cbiAgICBpZiAoaXNDb21ldCkge1xuICAgICAgdGhpcy5jb21ldFdyYXBFbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY29tZXRGaWxsRWwuc3R5bGUud2lkdGggPSAnMTAwJSc7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29tZXRXcmFwRWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgaWYgKG1pc3Npb24ua2luZCA9PT0gJ2Rpc3RhbmNlX21lYXN1cmUnICYmIG1pc3Npb24uY2hvaWNlcykge1xuICAgICAgdGhpcy5jaG9pY2VzRWwuaW5uZXJIVE1MID0gJyc7XG4gICAgICBtaXNzaW9uLmNob2ljZXMuZm9yRWFjaCgodmFsLCBpZHgpID0+IHtcbiAgICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICAgIGJ0bi5jbGFzc05hbWUgPSAnY2hvaWNlLWJ0bic7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9IGAke3ZhbH0gJHt2YWwgPT09IDEgPyAndW5pdCcgOiAndW5pdHMnfWA7XG4gICAgICAgIGJ0bi5kYXRhc2V0LmNob2ljZSA9IFN0cmluZyh2YWwpO1xuICAgICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYCR7dmFsfSB1bml0cyAoa2V5ICR7aWR4ICsgMX0pYCk7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuY2FsbGJhY2tzLm9uU2VsZWN0RGlzdGFuY2UodmFsKSk7XG4gICAgICAgIHRoaXMuY2hvaWNlc0VsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgICB9KTtcbiAgICAgIHRoaXMuY2hvaWNlc0VsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNob2ljZXNFbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuY2hvaWNlc0VsLmlubmVySFRNTCA9ICcnO1xuICAgIH1cbiAgfVxuXG4gIHVwZGF0ZUNvbWV0VGltZXIoZnJhY3Rpb246IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgZnJhY3Rpb24gKiAxMDApKTtcbiAgICB0aGlzLmNvbWV0RmlsbEVsLnN0eWxlLndpZHRoID0gYCR7cGN0LnRvRml4ZWQoMSl9JWA7XG4gIH1cblxuICB1cGRhdGVDdXJzb3IocHQ6IEdyaWRQb2ludCB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIXB0KSB7XG4gICAgICB0aGlzLmN1cnNvckVsLnRleHRDb250ZW50ID0gJyhcdTIwMTQsIFx1MjAxNCknO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLmN1cnNvckVsLnRleHRDb250ZW50ID0gYCgke3B0Lnh9LCAke3B0Lnl9KWA7XG4gIH1cblxuICBzaG93RmVlZGJhY2sobWVzc2FnZTogc3RyaW5nLCB0b25lOiAnc3VjY2VzcycgfCAnZXJyb3InIHwgJ2NvbWV0JywgZHVyYXRpb25NcyA9IDI2MDApOiB2b2lkIHtcbiAgICBpZiAodGhpcy50b2FzdFRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMudG9hc3RUaW1lcik7XG4gICAgICB0aGlzLnRvYXN0VGltZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLnRvYXN0RWwudGV4dENvbnRlbnQgPSBtZXNzYWdlO1xuICAgIHRoaXMudG9hc3RFbC5jbGFzc05hbWUgPSBgdmlzaWJsZSAke3RvbmV9YDtcbiAgICB0aGlzLnRvYXN0VGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICB0aGlzLnRvYXN0RWwuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9LCBkdXJhdGlvbk1zKTtcbiAgfVxuXG4gIGNsZWFyRmVlZGJhY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudG9hc3RUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnRvYXN0VGltZXIpO1xuICAgICAgdGhpcy50b2FzdFRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy50b2FzdEVsLmNsYXNzTGlzdC5yZW1vdmUoJ3Zpc2libGUnKTtcbiAgfVxuXG4gIHNob3dTdW1tYXJ5KHN0YXRzOiBTdXJ2ZXlTdGF0cywgcmVjb3JkczogU2F2ZWRSZWNvcmRzKTogdm9pZCB7XG4gICAgY29uc3QgYWNjID0gc3RhdHMuYXR0ZW1wdHMgPiAwID8gTWF0aC5yb3VuZCgoc3RhdHMuY29ycmVjdCAvIHN0YXRzLmF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG4gICAgdGhpcy5zdW1tYXJ5VGl0bGVFbC50ZXh0Q29udGVudCA9IHN0YXRzLnZpY3RvcnkgPyAnU1VSVkVZIENPTVBMRVRFJyA6ICdTSElFTERTIERFUExFVEVEJztcbiAgICBjb25zdCBzdGFycyA9ICFzdGF0cy52aWN0b3J5ID8gMSA6IGFjYyA+PSA5MCA/IDMgOiBhY2MgPj0gNzAgPyAyIDogMTtcbiAgICB0aGlzLnN1bW1hcnlTdGFyc0VsLnRleHRDb250ZW50ID0gJ1x1MjYwNScucmVwZWF0KHN0YXJzKSArICdcdTI2MDYnLnJlcGVhdCgzIC0gc3RhcnMpO1xuICAgIHRoaXMuc3VtbWFyeURlc2NFbC50ZXh0Q29udGVudCA9IHN0YXRzLnZpY3RvcnlcbiAgICAgID8gJ0FsbCBmb3VyIHF1YWRyYW50cyBtYXBwZWQsIG1pcnJvciBzaGllbGRzIGFsaWduZWQsIGFuZCBkaXN0YW5jZXMgdmVyaWZpZWQhJ1xuICAgICAgOiAnT2JzZXJ2YXRvcnkgc2hpZWxkcyBkcm9wcGVkIHRvIHplcm8gXHUyMDE0IHJlY2FsaWJyYXRlIHNpZ25zIGFuZCBsYXVuY2ggYSBuZXcgc3VydmV5Lic7XG4gICAgdGhpcy5zdGF0RmluYWxTY29yZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRzLnNjb3JlKTtcbiAgICB0aGlzLnN0YXRBY2N1cmFjeUVsLnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHRoaXMuc3RhdEJlc3RTdHJlYWtFbC50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0cy5iZXN0U3RyZWFrKTtcbiAgICB0aGlzLnN0YXRDb21ldHNFbC50ZXh0Q29udGVudCA9IGAke3N0YXRzLmNvbWV0c0NhdWdodH0vJHtzdGF0cy5jb21ldHNUb3RhbH1gO1xuICAgIHRoaXMuc3VtbWFyeUJlc3RTY29yZUVsLnRleHRDb250ZW50ID0gU3RyaW5nKHJlY29yZHMuaGlnaFNjb3JlKTtcbiAgICB0aGlzLnNldFNjcmVlbignZ2FtZW92ZXInKTtcbiAgfVxuXG4gIGdldFNhZmVJbnNldHMoKTogeyB0b3A6IG51bWJlcjsgYm90dG9tOiBudW1iZXIgfSB7XG4gICAgY29uc3QgdG9wUmVjdCA9IHRoaXMuaHVkVG9wLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJylcbiAgICAgID8geyBib3R0b206IDAgfVxuICAgICAgOiB0aGlzLmh1ZFRvcC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICBjb25zdCBib3R0b21SZWN0ID0gdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKVxuICAgICAgPyB7IGhlaWdodDogMCB9XG4gICAgICA6IHRoaXMuaHVkQm90dG9tLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgIGNvbnN0IHRvcCA9IE1hdGgubWF4KHRvcFJlY3QuYm90dG9tICsgMTIsIHdpbmRvdy5pbm5lckhlaWdodCA8IDUwMCA/IDg0IDogMTIyKTtcbiAgICBjb25zdCBib3R0b20gPSBNYXRoLm1heChib3R0b21SZWN0LmhlaWdodCArIDE2LCB3aW5kb3cuaW5uZXJIZWlnaHQgPCA1MDAgPyA2NiA6IDk2KTtcbiAgICByZXR1cm4geyB0b3AsIGJvdHRvbSB9O1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHtcbiAgR1JJRF9NQVgsXG4gIEdSSURfTUlOLFxuICBhbmFseXplUGxvdE1pc3Rha2UsXG4gIGJ1aWxkQ2FtcGFpZ25NaXNzaW9ucyxcbiAgYnVpbGRDb21ldE1pc3Npb24sXG4gIGZtdENvb3JkLFxufSBmcm9tICcuLi9taXNzaW9ucyc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgSHVkQ29udHJvbGxlciB9IGZyb20gJy4uL2h1ZCc7XG5pbXBvcnQgdHlwZSB7XG4gIEdhbWVTY3JlZW4sXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBHcmlkUG9pbnQsXG4gIE1pc3Npb24sXG4gIFNhdmVkUmVjb3JkcyxcbiAgU3VydmV5U3RhdHMsXG59IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIEdyaWRMYXlvdXQge1xuICBsZWZ0OiBudW1iZXI7XG4gIHRvcDogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG4gIHN0ZXA6IG51bWJlcjtcbiAgY3g6IG51bWJlcjtcbiAgY3k6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBsYWNlZE5vZGUge1xuICBncmlkOiBHcmlkUG9pbnQ7XG4gIGtpbmQ6ICdiZWFjb24nIHwgJ3NoaWVsZCcgfCAnYW5jaG9yJztcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuaW50ZXJmYWNlIEJ1cnN0UGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHJhZGl1czogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgRXJyb3JTcGFyayB7XG4gIGdyaWQ6IEdyaWRQb2ludDtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGxhYmVsOiBzdHJpbmc7XG59XG5cbmludGVyZmFjZSBMaW5lU2VnbWVudCB7XG4gIGE6IEdyaWRQb2ludDtcbiAgYjogR3JpZFBvaW50O1xuICBzdHlsZTogJ2NvbnN0ZWxsYXRpb24nIHwgJ21pcnJvcicgfCAncnVsZXInO1xuICB1bml0TGFiZWw/OiBzdHJpbmc7XG59XG5cbmV4cG9ydCBjbGFzcyBTdGFyQ2hhcnRTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgaHVkITogSHVkQ29udHJvbGxlcjtcbiAgcHJpdmF0ZSByZWNvcmRzOiBTYXZlZFJlY29yZHMgPSB7IGhpZ2hTY29yZTogMCwgYmVzdEFjY3VyYWN5OiAwIH07XG4gIHByaXZhdGUgb25TYXZlUmVjb3Jkcz86IChyZWM6IFNhdmVkUmVjb3JkcykgPT4gdm9pZDtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbGF5b3V0OiBHcmlkTGF5b3V0ID0geyBsZWZ0OiAxMDAsIHRvcDogMTAwLCBzaXplOiA0ODAsIHN0ZXA6IDMwLCBjeDogMzQwLCBjeTogMzQwIH07XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN1cnZleUNyYWZ0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNvbWV0U3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIHByaXZhdGUgdGlja1RleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgcXVhZHJhbnRUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGF4aXNMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcbiAgcHJpdmF0ZSByZXRpY2xlVGFnITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcnVsZXJMYWJlbHM6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0W10gPSBbXTtcblxuICAvLyBDYW1wYWlnbiBzdGF0ZVxuICBwcml2YXRlIG1pc3Npb25zOiBNaXNzaW9uW10gPSBbXTtcbiAgcHJpdmF0ZSBhY3RpdmVNaXNzaW9uOiBNaXNzaW9uIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGVuZGluZ0NvbWV0QWZ0ZXJJbmRpY2VzID0gbmV3IFNldDxudW1iZXI+KFsyLCA2LCAxMF0pOyAvLyBBZnRlciBtaXNzaW9uIDMsIDcsIDExXG4gIHByaXZhdGUgdHJpZ2dlcmVkQ29tZXRzID0gbmV3IFNldDxudW1iZXI+KCk7XG4gIHByaXZhdGUgY29tZXRUaW1lTGVmdCA9IDA7XG4gIHByaXZhdGUgY29tZXRUb3RhbFRpbWUgPSAxMjtcbiAgcHJpdmF0ZSBjb21ldFByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBjb21ldFN0YXJ0ID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgY29tZXRFbmQgPSB7IHg6IDAsIHk6IDAgfTtcblxuICBwcml2YXRlIHN0YXRzOiBTdXJ2ZXlTdGF0cyA9IHRoaXMuZnJlc2hTdGF0cygpO1xuICBwcml2YXRlIHBsYWNlZE5vZGVzOiBQbGFjZWROb2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBsaW5lczogTGluZVNlZ21lbnRbXSA9IFtdO1xuICBwcml2YXRlIHBhcnRpY2xlczogQnVyc3RQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgZXJyb3JTcGFya3M6IEVycm9yU3BhcmtbXSA9IFtdO1xuXG4gIC8vIENyYWZ0ICYgY3Vyc29yXG4gIHByaXZhdGUgaG92ZXJHcmlkOiBHcmlkUG9pbnQgfCBudWxsID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgY3JhZnRHcmlkOiBHcmlkUG9pbnQgPSB7IHg6IDAsIHk6IDAgfTtcbiAgcHJpdmF0ZSBjcmFmdFBvcyA9IHsgeDogMCwgeTogMCB9O1xuICBwcml2YXRlIGNyYWZ0VGFyZ2V0UG9zID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgY3JhZnRBbmdsZSA9IDA7XG4gIHByaXZhdGUgdGl0bGVPcmJpdEFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSB0cmFuc2l0aW9uVGltZXIgPSAwO1xuICBwcml2YXRlIHBlbmRpbmdBZHZhbmNlOiAoKCkgPT4gdm9pZCkgfCBudWxsID0gbnVsbDtcblxuICAvLyBUb3VjaCAmIEdhbWVwYWRcbiAgcHJpdmF0ZSB0b3VjaEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGdhbWVwYWRDb29sZG93biA9IDA7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRBID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdTdGFyQ2hhcnRTY2VuZScgfSk7XG4gIH1cblxuICBjb25maWd1cmUoaHVkOiBIdWRDb250cm9sbGVyLCByZWNvcmRzOiBTYXZlZFJlY29yZHMsIG9uU2F2ZVJlY29yZHM6IChyZWM6IFNhdmVkUmVjb3JkcykgPT4gdm9pZCk6IHZvaWQge1xuICAgIHRoaXMuaHVkID0gaHVkO1xuICAgIHRoaXMucmVjb3JkcyA9IHsgLi4ucmVjb3JkcyB9O1xuICAgIHRoaXMub25TYXZlUmVjb3JkcyA9IG9uU2F2ZVJlY29yZHM7XG4gIH1cblxuICBwcml2YXRlIGZyZXNoU3RhdHMoKTogU3VydmV5U3RhdHMge1xuICAgIHJldHVybiB7XG4gICAgICBzY29yZTogMCxcbiAgICAgIHN0cmVhazogMCxcbiAgICAgIGJlc3RTdHJlYWs6IDAsXG4gICAgICBzaGllbGQ6IDEwMCxcbiAgICAgIGF0dGVtcHRzOiAwLFxuICAgICAgY29ycmVjdDogMCxcbiAgICAgIGNvbWV0c0NhdWdodDogMCxcbiAgICAgIGNvbWV0c1RvdGFsOiAzLFxuICAgICAgbWlzc2lvbkluZGV4OiAwLFxuICAgICAgdG90YWxNaXNzaW9uczogMTIsXG4gICAgICB2aWN0b3J5OiBmYWxzZSxcbiAgICB9O1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3N0YXJfY2hhcnRfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL3N0YXJfY2hhcnRfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdXJ2ZXlfY3JhZnQnLCAnYXNzZXRzL3Nwcml0ZXMvc3VydmV5X2NyYWZ0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmVhY29uX25vZGUnLCAnYXNzZXRzL3Nwcml0ZXMvYmVhY29uX25vZGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzaGllbGRfbm9kZScsICdhc3NldHMvc3ByaXRlcy9zaGllbGRfbm9kZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2NvbWV0X2hlYWQnLCAnYXNzZXRzL3Nwcml0ZXMvY29tZXRfaGVhZC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGNvbGxlY3Rpb25zIGNsZWFubHlcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG4gICAgdGhpcy5wYXVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnBsYWNlZE5vZGVzID0gW107XG4gICAgdGhpcy5saW5lcyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5lcnJvclNwYXJrcyA9IFtdO1xuICAgIHRoaXMudGlja1RleHRzID0gW107XG4gICAgdGhpcy5xdWFkcmFudFRleHRzID0gW107XG4gICAgdGhpcy5heGlzTGFiZWxzID0gW107XG4gICAgdGhpcy5ydWxlckxhYmVscyA9IFtdO1xuICAgIHRoaXMuYWN0aXZlTWlzc2lvbiA9IG51bGw7XG4gICAgdGhpcy5wZW5kaW5nQWR2YW5jZSA9IG51bGw7XG4gICAgdGhpcy50cmFuc2l0aW9uVGltZXIgPSAwO1xuXG4gICAgLy8gQmFja2dyb3VuZCBpbWFnZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGFyX2NoYXJ0X2JnJykuc2V0T3JpZ2luKDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBTdGF0aWMgZ3JpZCBncmFwaGljcyAmIGR5bmFtaWMgb3ZlcmxheSBncmFwaGljc1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG5cbiAgICAvLyBDcmVhdGUgcXVhZHJhbnQgd2F0ZXJtYXJrc1xuICAgIGNvbnN0IHFMYWJlbHMgPSBbXG4gICAgICAnUSBJXFxuKCssICspJyxcbiAgICAgICdRIElJXFxuKC0sICspJyxcbiAgICAgICdRIElJSVxcbigtLCAtKScsXG4gICAgICAnUSBJVlxcbigrLCAtKScsXG4gICAgXTtcbiAgICB0aGlzLnF1YWRyYW50VGV4dHMgPSBxTGFiZWxzLm1hcCgodHh0KSA9PlxuICAgICAgdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgMCwgdHh0LCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzIwcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI0Y0Qzk1RCcsXG4gICAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgICAgLnNldEFscGhhKDAuMTYpXG4gICAgICAgIC5zZXREZXB0aCgzKVxuICAgICk7XG5cbiAgICAvLyBBeGlzIHRpY2sgbGFiZWxzICgtOC4uKzgpXG4gICAgZm9yIChsZXQgdiA9IEdSSURfTUlOOyB2IDw9IEdSSURfTUFYOyB2KyspIHtcbiAgICAgIGlmICh2ID09PSAwKSBjb250aW51ZTtcbiAgICAgIC8vIFgtYXhpcyB0aWNrXG4gICAgICBjb25zdCB0eCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsIFN0cmluZyh2KSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogJyNFN0Q0OUEnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDQpO1xuICAgICAgdHguc2V0RGF0YSgnYXhpcycsICd4Jyk7XG4gICAgICB0eC5zZXREYXRhKCd2YWwnLCB2KTtcbiAgICAgIHRoaXMudGlja1RleHRzLnB1c2godHgpO1xuXG4gICAgICAvLyBZLWF4aXMgdGlja1xuICAgICAgY29uc3QgdHkgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBTdHJpbmcodiksIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6ICcjRTdENDlBJyxcbiAgICAgICAgfSlcbiAgICAgICAgLnNldE9yaWdpbigxLCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCg0KTtcbiAgICAgIHR5LnNldERhdGEoJ2F4aXMnLCAneScpO1xuICAgICAgdHkuc2V0RGF0YSgndmFsJywgdik7XG4gICAgICB0aGlzLnRpY2tUZXh0cy5wdXNoKHR5KTtcbiAgICB9XG5cbiAgICAvLyBBeGlzIGVuZCBsYWJlbHMgKCd4JyBhbmQgJ3knKVxuICAgIGNvbnN0IHhMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAneCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjRjRDOTVEJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCg1KTtcbiAgICBjb25zdCB5TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ3knLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgIGNvbG9yOiAnI0Y0Qzk1RCcsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5heGlzTGFiZWxzID0gW3hMYWJlbCwgeUxhYmVsXTtcblxuICAgIC8vIFJldGljbGUgZmxvYXRpbmcgY29vcmRpbmF0ZSBsYWJlbFxuICAgIHRoaXMucmV0aWNsZVRhZyA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnKDAsIDApJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyMwQjEzMkInLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjNUNFMUU2JyxcbiAgICAgICAgcGFkZGluZzogeyBsZWZ0OiA2LCByaWdodDogNiwgdG9wOiAyLCBib3R0b206IDIgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIFN1cnZleSBDcmFmdCBzcHJpdGVcbiAgICB0aGlzLnN1cnZleUNyYWZ0ID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnc3VydmV5X2NyYWZ0JylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIC8vIENvbWV0IHNwcml0ZSAoaGlkZGVuIHVudGlsIENvbWV0IEZseWJ5KVxuICAgIHRoaXMuY29tZXRTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdjb21ldF9oZWFkJylcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDExKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gUG9pbnRlciBsaXN0ZW5lcnNcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUsIHRoaXMpO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93biwgdGhpcyk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXAsIHRoaXMpO1xuXG4gICAgLy8gS2V5Ym9hcmQgbGlzdGVuZXJzXG4gICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub24oJ2tleWRvd24nLCB0aGlzLmhhbmRsZUtleURvd24sIHRoaXMpO1xuXG4gICAgLy8gUmVzaXplIGhhbmRsaW5nXG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQub2ZmKCdwb2ludGVybW92ZScsIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUsIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5vZmYoJ3BvaW50ZXJkb3duJywgdGhpcy5oYW5kbGVQb2ludGVyRG93biwgdGhpcyk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXAsIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5rZXlib2FyZD8ub2ZmKCdrZXlkb3duJywgdGhpcy5oYW5kbGVLZXlEb3duLCB0aGlzKTtcbiAgICB9KTtcblxuICAgIC8vIEluaXRpYWwgbGF5b3V0ICYgZGVjb3JhdGl2ZSB0aXRsZSBjb25zdGVsbGF0aW9uXG4gICAgdGhpcy5jb21wdXRlQW5kQXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuY3JhZnRQb3MgPSB0aGlzLmdyaWRUb1dvcmxkKHsgeDogMywgeTogMiB9KTtcbiAgICB0aGlzLmNyYWZ0VGFyZ2V0UG9zID0geyAuLi50aGlzLmNyYWZ0UG9zIH07XG4gICAgdGhpcy5zdXJ2ZXlDcmFmdC5zZXRQb3NpdGlvbih0aGlzLmNyYWZ0UG9zLngsIHRoaXMuY3JhZnRQb3MueSk7XG5cbiAgICBpZiAodGhpcy5odWQpIHtcbiAgICAgIHRoaXMuaHVkLnNldFJlY29yZHModGhpcy5yZWNvcmRzKTtcbiAgICAgIHRoaXMuaHVkLnNldE11dGVkVUkoc291bmQuaXNNdXRlZCgpKTtcbiAgICAgIHRoaXMuaHVkLnNldFNjcmVlbigndGl0bGUnKTtcbiAgICAgIHRoaXMuaHVkLnNldFJlYWR5KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpOiB2b2lkIHtcbiAgICB0aGlzLmNvbXB1dGVBbmRBcHBseUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUFuZEFwcGx5TGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQmFja2dyb3VuZCBjb3ZlciBmaXRcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCBzY2FsZVggPSB3IC8gdGhpcy5iZ0ltYWdlLndpZHRoO1xuICAgICAgY29uc3Qgc2NhbGVZID0gaCAvIHRoaXMuYmdJbWFnZS5oZWlnaHQ7XG4gICAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpO1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgLyAyLCBoIC8gMikuc2V0U2NhbGUoYmdTY2FsZSk7XG4gICAgfVxuXG4gICAgY29uc3QgaW5zZXRzID0gdGhpcy5odWQgPyB0aGlzLmh1ZC5nZXRTYWZlSW5zZXRzKCkgOiB7IHRvcDogMTA0LCBib3R0b206IDY0IH07XG4gICAgY29uc3QgcGFkWCA9IE1hdGgubWF4KDIwLCBNYXRoLnJvdW5kKHcgKiAwLjA0KSk7XG4gICAgY29uc3QgYXZhaWxXID0gTWF0aC5tYXgoMjIwLCB3IC0gcGFkWCAqIDIpO1xuICAgIGNvbnN0IGF2YWlsSCA9IE1hdGgubWF4KDIyMCwgaCAtIGluc2V0cy50b3AgLSBpbnNldHMuYm90dG9tKTtcbiAgICBjb25zdCByYXdTaXplID0gTWF0aC5taW4oYXZhaWxXLCBhdmFpbEgsIDY4MCk7XG4gICAgY29uc3QgY2VsbHMgPSBHUklEX01BWCAtIEdSSURfTUlOOyAvLyAxNlxuICAgIGNvbnN0IHN0ZXAgPSBNYXRoLm1heCgxMiwgTWF0aC5mbG9vcihyYXdTaXplIC8gY2VsbHMpKTtcbiAgICBjb25zdCBzaXplID0gc3RlcCAqIGNlbGxzO1xuICAgIGNvbnN0IGxlZnQgPSBNYXRoLnJvdW5kKCh3IC0gc2l6ZSkgLyAyKTtcbiAgICBjb25zdCB0b3AgPSBNYXRoLnJvdW5kKGluc2V0cy50b3AgKyAoYXZhaWxIIC0gc2l6ZSkgLyAyKTtcblxuICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgbGVmdCxcbiAgICAgIHRvcCxcbiAgICAgIHNpemUsXG4gICAgICBzdGVwLFxuICAgICAgY3g6IGxlZnQgKyBzaXplIC8gMixcbiAgICAgIGN5OiB0b3AgKyBzaXplIC8gMixcbiAgICB9O1xuXG4gICAgdGhpcy5yZWRyYXdTdGF0aWNHcmlkKCk7XG4gICAgdGhpcy5yZXBvc2l0aW9uRW50aXRpZXMoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ3JpZFRvV29ybGQocDogR3JpZFBvaW50KTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5sYXlvdXQuY3ggKyBwLnggKiB0aGlzLmxheW91dC5zdGVwLFxuICAgICAgeTogdGhpcy5sYXlvdXQuY3kgLSBwLnkgKiB0aGlzLmxheW91dC5zdGVwLFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIHdvcmxkVG9HcmlkKHd4OiBudW1iZXIsIHd5OiBudW1iZXIpOiBHcmlkUG9pbnQgfCBudWxsIHtcbiAgICBjb25zdCBwYWQgPSB0aGlzLmxheW91dC5zdGVwICogMC42NTtcbiAgICBpZiAoXG4gICAgICB3eCA8IHRoaXMubGF5b3V0LmxlZnQgLSBwYWQgfHxcbiAgICAgIHd4ID4gdGhpcy5sYXlvdXQubGVmdCArIHRoaXMubGF5b3V0LnNpemUgKyBwYWQgfHxcbiAgICAgIHd5IDwgdGhpcy5sYXlvdXQudG9wIC0gcGFkIHx8XG4gICAgICB3eSA+IHRoaXMubGF5b3V0LnRvcCArIHRoaXMubGF5b3V0LnNpemUgKyBwYWRcbiAgICApIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICBjb25zdCBneCA9IE1hdGgucm91bmQoKHd4IC0gdGhpcy5sYXlvdXQuY3gpIC8gdGhpcy5sYXlvdXQuc3RlcCk7XG4gICAgY29uc3QgZ3kgPSBNYXRoLnJvdW5kKCh0aGlzLmxheW91dC5jeSAtIHd5KSAvIHRoaXMubGF5b3V0LnN0ZXApO1xuICAgIGlmIChneCA8IEdSSURfTUlOIHx8IGd4ID4gR1JJRF9NQVggfHwgZ3kgPCBHUklEX01JTiB8fCBneSA+IEdSSURfTUFYKSB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gICAgcmV0dXJuIHsgeDogZ3gsIHk6IGd5IH07XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd1N0YXRpY0dyaWQoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZ3JpZEdmeDtcbiAgICBnLmNsZWFyKCk7XG5cbiAgICBjb25zdCB7IGxlZnQsIHRvcCwgc2l6ZSwgc3RlcCwgY3gsIGN5IH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBtYXJnaW4gPSBNYXRoLm1heCgxNCwgTWF0aC5yb3VuZChzdGVwICogMC41NSkpO1xuXG4gICAgLy8gRGVlcC1uYXZ5IHRyYW5zbHVjZW50IGNoYXJ0IHBsYXRlXG4gICAgZy5maWxsU3R5bGUoMHgwYjEzMmIsIDAuODQpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxlZnQgLSBtYXJnaW4sIHRvcCAtIG1hcmdpbiwgc2l6ZSArIG1hcmdpbiAqIDIsIHNpemUgKyBtYXJnaW4gKiAyLCAxMik7XG5cbiAgICAvLyBTdWJ0bGUgZG91YmxlIGFudGlxdWUtZ29sZCBmcmFtZVxuICAgIGcubGluZVN0eWxlKDIsIDB4ZjRjOTVkLCAwLjU1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGxlZnQgLSBtYXJnaW4sIHRvcCAtIG1hcmdpbiwgc2l6ZSArIG1hcmdpbiAqIDIsIHNpemUgKyBtYXJnaW4gKiAyLCAxMik7XG4gICAgZy5saW5lU3R5bGUoMSwgMHg1Y2UxZTYsIDAuMik7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChsZWZ0IC0gMiwgdG9wIC0gMiwgc2l6ZSArIDQsIHNpemUgKyA0LCA0KTtcblxuICAgIC8vIE1pbm9yICYgbWFqb3IgZ3JpZCBsaW5lc1xuICAgIGZvciAobGV0IHYgPSBHUklEX01JTjsgdiA8PSBHUklEX01BWDsgdisrKSB7XG4gICAgICBpZiAodiA9PT0gMCkgY29udGludWU7XG4gICAgICBjb25zdCBpc01ham9yID0gdiAlIDQgPT09IDA7XG4gICAgICBnLmxpbmVTdHlsZShpc01ham9yID8gMS41IDogMSwgaXNNYWpvciA/IDB4MmM0Yjg1IDogMHgxYTJkNTQsIGlzTWFqb3IgPyAwLjg1IDogMC43Mik7XG4gICAgICBjb25zdCB2eCA9IGN4ICsgdiAqIHN0ZXA7XG4gICAgICBjb25zdCB2eSA9IGN5IC0gdiAqIHN0ZXA7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHZ4LCB0b3AsIHZ4LCB0b3AgKyBzaXplKTtcbiAgICAgIGcubGluZUJldHdlZW4obGVmdCwgdnksIGxlZnQgKyBzaXplLCB2eSk7XG4gICAgfVxuXG4gICAgLy8gR29sZCB4LWF4aXMgYW5kIHktYXhpcyB3aXRoIHN1YnRsZSBnbG93XG4gICAgZy5saW5lU3R5bGUoNSwgMHhmNGM5NWQsIDAuMTYpO1xuICAgIGcubGluZUJldHdlZW4obGVmdCAtIDYsIGN5LCBsZWZ0ICsgc2l6ZSArIDYsIGN5KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGN4LCB0b3AgLSA2LCBjeCwgdG9wICsgc2l6ZSArIDYpO1xuXG4gICAgZy5saW5lU3R5bGUoMi40LCAweGY0Yzk1ZCwgMC45Nik7XG4gICAgZy5saW5lQmV0d2VlbihsZWZ0IC0gNiwgY3ksIGxlZnQgKyBzaXplICsgNiwgY3kpO1xuICAgIGcubGluZUJldHdlZW4oY3gsIHRvcCAtIDYsIGN4LCB0b3AgKyBzaXplICsgNik7XG5cbiAgICAvLyBBeGlzIGFycm93aGVhZHNcbiAgICBjb25zdCBhaCA9IE1hdGgubWF4KDUsIE1hdGgubWluKDgsIHN0ZXAgKiAwLjI0KSk7XG4gICAgZy5maWxsU3R5bGUoMHhmNGM5NWQsIDAuOTYpO1xuICAgIC8vIFJpZ2h0ICgreClcbiAgICBnLmZpbGxUcmlhbmdsZShsZWZ0ICsgc2l6ZSArIDksIGN5LCBsZWZ0ICsgc2l6ZSArIDIsIGN5IC0gYWggKiAwLjY1LCBsZWZ0ICsgc2l6ZSArIDIsIGN5ICsgYWggKiAwLjY1KTtcbiAgICAvLyBMZWZ0ICgteClcbiAgICBnLmZpbGxUcmlhbmdsZShsZWZ0IC0gOSwgY3ksIGxlZnQgLSAyLCBjeSAtIGFoICogMC42NSwgbGVmdCAtIDIsIGN5ICsgYWggKiAwLjY1KTtcbiAgICAvLyBUb3AgKCt5KVxuICAgIGcuZmlsbFRyaWFuZ2xlKGN4LCB0b3AgLSA5LCBjeCAtIGFoICogMC42NSwgdG9wIC0gMiwgY3ggKyBhaCAqIDAuNjUsIHRvcCAtIDIpO1xuICAgIC8vIEJvdHRvbSAoLXkpXG4gICAgZy5maWxsVHJpYW5nbGUoY3gsIHRvcCArIHNpemUgKyA5LCBjeCAtIGFoICogMC42NSwgdG9wICsgc2l6ZSArIDIsIGN4ICsgYWggKiAwLjY1LCB0b3AgKyBzaXplICsgMik7XG5cbiAgICAvLyBUaWNrIG1hcmtzICYgbGFiZWwgcG9zaXRpb25zXG4gICAgY29uc3Qgc2hvd0FsbFRpY2tzID0gc3RlcCA+PSAyNjtcbiAgICBjb25zdCB0aWNrRm9udFNpemUgPSBzdGVwID49IDMwID8gJzEycHgnIDogc3RlcCA+PSAyMiA/ICcxMXB4JyA6ICcxMHB4JztcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy50aWNrVGV4dHMpIHtcbiAgICAgIGNvbnN0IGF4aXMgPSB0LmdldERhdGEoJ2F4aXMnKSBhcyAneCcgfCAneSc7XG4gICAgICBjb25zdCB2YWwgPSB0LmdldERhdGEoJ3ZhbCcpIGFzIG51bWJlcjtcbiAgICAgIGNvbnN0IHZpc2libGUgPSBzaG93QWxsVGlja3MgfHwgdmFsICUgMiA9PT0gMDtcbiAgICAgIHQuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICAgIHQuc2V0Rm9udFNpemUodGlja0ZvbnRTaXplKTtcbiAgICAgIGlmIChheGlzID09PSAneCcpIHtcbiAgICAgICAgY29uc3QgcHggPSBjeCArIHZhbCAqIHN0ZXA7XG4gICAgICAgIGcubGluZVN0eWxlKDEuNSwgMHhmNGM5NWQsIDAuODUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHB4LCBjeSAtIDMsIHB4LCBjeSArIDMpO1xuICAgICAgICB0LnNldFBvc2l0aW9uKHB4LCBjeSArIDUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcHkgPSBjeSAtIHZhbCAqIHN0ZXA7XG4gICAgICAgIGcubGluZVN0eWxlKDEuNSwgMHhmNGM5NWQsIDAuODUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGN4IC0gMywgcHksIGN4ICsgMywgcHkpO1xuICAgICAgICB0LnNldFBvc2l0aW9uKGN4IC0gNiwgcHkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFF1YWRyYW50IHdhdGVybWFya3NcbiAgICBjb25zdCBxT2ZmID0gc2l6ZSAqIDAuMjU7XG4gICAgY29uc3QgcUZvbnRTaXplID0gc3RlcCA+PSAyOCA/ICcyMnB4JyA6ICcxNXB4JztcbiAgICBjb25zdCBxQ29vcmRzID0gW1xuICAgICAgeyB4OiBjeCArIHFPZmYsIHk6IGN5IC0gcU9mZiB9LFxuICAgICAgeyB4OiBjeCAtIHFPZmYsIHk6IGN5IC0gcU9mZiB9LFxuICAgICAgeyB4OiBjeCAtIHFPZmYsIHk6IGN5ICsgcU9mZiB9LFxuICAgICAgeyB4OiBjeCArIHFPZmYsIHk6IGN5ICsgcU9mZiB9LFxuICAgIF07XG4gICAgdGhpcy5xdWFkcmFudFRleHRzLmZvckVhY2goKHF0LCBpZHgpID0+IHtcbiAgICAgIHF0LnNldEZvbnRTaXplKHFGb250U2l6ZSk7XG4gICAgICBxdC5zZXRQb3NpdGlvbihxQ29vcmRzW2lkeF0ueCwgcUNvb3Jkc1tpZHhdLnkpO1xuICAgIH0pO1xuXG4gICAgLy8gQXhpcyB4IC8geSBsYWJlbHMgcG9zaXRpb25lZCBjbGVhbmx5IGluc2lkZSB0aGUgY2hhcnQgZnJhbWVcbiAgICB0aGlzLmF4aXNMYWJlbHNbMF0uc2V0UG9zaXRpb24obGVmdCArIHNpemUgLSA0LCBjeSAtIDE2KTtcbiAgICB0aGlzLmF4aXNMYWJlbHNbMV0uc2V0UG9zaXRpb24oY3ggKyAxNSwgdG9wICsgNCk7XG4gIH1cblxuICBwcml2YXRlIHJlcG9zaXRpb25FbnRpdGllcygpOiB2b2lkIHtcbiAgICBjb25zdCBub2RlU2NhbGUgPSBNYXRoLm1heCgwLjExLCBNYXRoLm1pbigwLjIsICh0aGlzLmxheW91dC5zdGVwICogMS4xNSkgLyAyNTYpKTtcbiAgICBjb25zdCBjcmFmdFNjYWxlID0gTWF0aC5tYXgoMC4xNCwgTWF0aC5taW4oMC4yNCwgKHRoaXMubGF5b3V0LnN0ZXAgKiAxLjQ1KSAvIDI1NikpO1xuICAgIHRoaXMuc3VydmV5Q3JhZnQuc2V0U2NhbGUoY3JhZnRTY2FsZSk7XG4gICAgdGhpcy5jb21ldFNwcml0ZS5zZXRTY2FsZShjcmFmdFNjYWxlICogMC45NSk7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5wbGFjZWROb2Rlcykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvV29ybGQobm9kZS5ncmlkKTtcbiAgICAgIG5vZGUuc3ByaXRlLnNldFBvc2l0aW9uKHAueCwgcC55KS5zZXRTY2FsZShub2RlU2NhbGUpO1xuICAgICAgbm9kZS5sYWJlbC5zZXRQb3NpdGlvbihwLngsIHAueSAtIHRoaXMubGF5b3V0LnN0ZXAgKiAwLjY1KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvV29ybGQodGhpcy5jcmFmdEdyaWQpO1xuICAgICAgdGhpcy5jcmFmdFRhcmdldFBvcyA9IHA7XG4gICAgICB0aGlzLmNyYWZ0UG9zID0geyAuLi5wIH07XG4gICAgICB0aGlzLnN1cnZleUNyYWZ0LnNldFBvc2l0aW9uKHAueCwgcC55KTtcbiAgICB9XG5cbiAgICAvLyBSZXBvc2l0aW9uIHJ1bGVyIHVuaXQgbGFiZWxzXG4gICAgdGhpcy5yZWJ1aWxkUnVsZXJMYWJlbHMoKTtcbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBHQU1FIEZMT1dcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgc3RhcnRTdXJ2ZXkoKTogdm9pZCB7XG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBzb3VuZC5wbGF5KCdjbGljaycpO1xuXG4gICAgdGhpcy5jbGVhckJvYXJkKCk7XG4gICAgdGhpcy5zdGF0cyA9IHRoaXMuZnJlc2hTdGF0cygpO1xuICAgIHRoaXMubWlzc2lvbnMgPSBidWlsZENhbXBhaWduTWlzc2lvbnMoKTtcbiAgICB0aGlzLnRyaWdnZXJlZENvbWV0cy5jbGVhcigpO1xuICAgIHRoaXMucGVuZGluZ0FkdmFuY2UgPSBudWxsO1xuICAgIHRoaXMudHJhbnNpdGlvblRpbWVyID0gMDtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmNvbWV0U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuY3JhZnRHcmlkID0geyB4OiAwLCB5OiAwIH07XG4gICAgdGhpcy5jcmFmdFBvcyA9IHRoaXMuZ3JpZFRvV29ybGQodGhpcy5jcmFmdEdyaWQpO1xuICAgIHRoaXMuY3JhZnRUYXJnZXRQb3MgPSB7IC4uLnRoaXMuY3JhZnRQb3MgfTtcbiAgICB0aGlzLnN1cnZleUNyYWZ0LnNldFBvc2l0aW9uKHRoaXMuY3JhZnRQb3MueCwgdGhpcy5jcmFmdFBvcy55KTtcblxuICAgIHRoaXMuaHVkLnNldFNjcmVlbigncGxheWluZycpO1xuICAgIHRoaXMuaHVkLmNsZWFyRmVlZGJhY2soKTtcbiAgICAvLyBSZWNvbXB1dGUgbGF5b3V0IG5vdyB0aGF0IEhVRCBpcyB2aXNpYmxlXG4gICAgdGhpcy5jb21wdXRlQW5kQXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5sb2FkQ29yZU1pc3Npb24oMCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyQm9hcmQoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBuIG9mIHRoaXMucGxhY2VkTm9kZXMpIHtcbiAgICAgIG4uc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgIG4ubGFiZWwuZGVzdHJveSgpO1xuICAgIH1cbiAgICB0aGlzLnBsYWNlZE5vZGVzID0gW107XG4gICAgdGhpcy5saW5lcyA9IFtdO1xuICAgIHRoaXMuZXJyb3JTcGFya3MgPSBbXTtcbiAgICB0aGlzLmNsZWFyUnVsZXJMYWJlbHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY2xlYXJSdWxlckxhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IHQgb2YgdGhpcy5ydWxlckxhYmVscykgdC5kZXN0cm95KCk7XG4gICAgdGhpcy5ydWxlckxhYmVscyA9IFtdO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkUnVsZXJMYWJlbHMoKTogdm9pZCB7XG4gICAgdGhpcy5jbGVhclJ1bGVyTGFiZWxzKCk7XG4gICAgZm9yIChjb25zdCBzZWcgb2YgdGhpcy5saW5lcykge1xuICAgICAgaWYgKHNlZy5zdHlsZSA9PT0gJ3J1bGVyJyAmJiBzZWcudW5pdExhYmVsKSB7XG4gICAgICAgIGNvbnN0IHBhID0gdGhpcy5ncmlkVG9Xb3JsZChzZWcuYSk7XG4gICAgICAgIGNvbnN0IHBiID0gdGhpcy5ncmlkVG9Xb3JsZChzZWcuYik7XG4gICAgICAgIGNvbnN0IG14ID0gKHBhLnggKyBwYi54KSAvIDI7XG4gICAgICAgIGNvbnN0IG15ID0gKHBhLnkgKyBwYi55KSAvIDIgLSAxNDtcbiAgICAgICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChteCwgbXksIHNlZy51bml0TGFiZWwsIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICAgICAgY29sb3I6ICcjMEIxMzJCJyxcbiAgICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogJyNGNEM5NUQnLFxuICAgICAgICAgICAgcGFkZGluZzogeyBsZWZ0OiA2LCByaWdodDogNiwgdG9wOiAyLCBib3R0b206IDIgfSxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgxMyk7XG4gICAgICAgIHRoaXMucnVsZXJMYWJlbHMucHVzaChsYmwpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbG9hZENvcmVNaXNzaW9uKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoaW5kZXggPj0gdGhpcy5taXNzaW9ucy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuZmluaXNoU3VydmV5KHRydWUpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHByZXZQaGFzZSA9IHRoaXMuYWN0aXZlTWlzc2lvbiA/IHRoaXMuYWN0aXZlTWlzc2lvbi5waGFzZSA6IDA7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMubWlzc2lvbnNbaW5kZXhdO1xuICAgIHRoaXMuc3RhdHMubWlzc2lvbkluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5hY3RpdmVNaXNzaW9uID0gbWlzc2lvbjtcbiAgICB0aGlzLmNvbWV0U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gQ2xlYXIgYm9hcmQgY2xlYW5seSBiZXR3ZWVuIHBoYXNlcyBzbyBlYWNoIHBoYXNlJ3MgY29uc3RlbGxhdGlvbnMvc2hpZWxkcy9ydWxlcnMgc2hpbmVcbiAgICBpZiAocHJldlBoYXNlICE9PSAwICYmIHByZXZQaGFzZSAhPT0gbWlzc2lvbi5waGFzZSkge1xuICAgICAgdGhpcy5jbGVhckJvYXJkKCk7XG4gICAgICBzb3VuZC5wbGF5KCdwaGFzZV9jbGVhcicpO1xuICAgICAgY29uc3QgcGhhc2VJbnRybyA9XG4gICAgICAgIG1pc3Npb24ucGhhc2UgPT09IDJcbiAgICAgICAgICA/ICdQaGFzZSAyIFVubG9ja2VkOiBSZWZsZWN0IGJlYWNvbnMgYWNyb3NzIGF4ZXMgdG8gZGVwbG95IE1pcnJvciBTaGllbGRzISdcbiAgICAgICAgICA6ICdQaGFzZSAzIFVubG9ja2VkOiBNZWFzdXJlICYgcGxvdCBob3Jpem9udGFsL3ZlcnRpY2FsIGdyaWQgZGlzdGFuY2VzISc7XG4gICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2socGhhc2VJbnRybywgJ2NvbWV0JywgMzAwMCk7XG4gICAgfSBlbHNlIGlmIChtaXNzaW9uLnBoYXNlID09PSAzKSB7XG4gICAgICAvLyBQaGFzZSAzIHNob3dzIGEgY2xlYW4gcGFpciBvZiBhbGlnbmVkIGJlYWNvbnMgcGVyIG1pc3Npb25cbiAgICAgIHRoaXMuY2xlYXJCb2FyZCgpO1xuICAgIH1cblxuICAgIC8vIFBsYWNlIHByZS1leGlzdGluZyBhbmNob3IgYmVhY29ucyBmb3IgcmVmbGVjdGlvbiAmIGRpc3RhbmNlIG1pc3Npb25zXG4gICAgaWYgKG1pc3Npb24uYW5jaG9yKSB7XG4gICAgICB0aGlzLmFkZEJvYXJkTm9kZShtaXNzaW9uLmFuY2hvciwgJ2FuY2hvcicsIHRydWUpO1xuICAgIH1cbiAgICBpZiAobWlzc2lvbi5zZWNvbmRCZWFjb24pIHtcbiAgICAgIHRoaXMuYWRkQm9hcmROb2RlKG1pc3Npb24uc2Vjb25kQmVhY29uLCAnYmVhY29uJywgdHJ1ZSk7XG4gICAgfVxuXG4gICAgdGhpcy5odWQudXBkYXRlU3RhdHModGhpcy5zdGF0cywgbWlzc2lvbi5waGFzZSk7XG4gICAgdGhpcy5odWQudXBkYXRlTWlzc2lvbihtaXNzaW9uKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RhcnRDb21ldEZseWJ5KGFmdGVyTWlzc2lvbklkeDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy50cmlnZ2VyZWRDb21ldHMuYWRkKGFmdGVyTWlzc2lvbklkeCk7XG4gICAgY29uc3QgY29tZXROdW0gPSB0aGlzLnRyaWdnZXJlZENvbWV0cy5zaXplIC0gMTtcbiAgICBjb25zdCBhdm9pZCA9IHRoaXMucGxhY2VkTm9kZXMubWFwKChuKSA9PiBuLmdyaWQpO1xuICAgIGNvbnN0IGNvbWV0TWlzc2lvbiA9IGJ1aWxkQ29tZXRNaXNzaW9uKGNvbWV0TnVtLCBhdm9pZCk7XG4gICAgdGhpcy5hY3RpdmVNaXNzaW9uID0gY29tZXRNaXNzaW9uO1xuICAgIHRoaXMuY29tZXRUb3RhbFRpbWUgPSBjb21ldE1pc3Npb24udGltZUxpbWl0ID8/IDEyO1xuICAgIHRoaXMuY29tZXRUaW1lTGVmdCA9IHRoaXMuY29tZXRUb3RhbFRpbWU7XG4gICAgdGhpcy5jb21ldFByb2dyZXNzID0gMDtcblxuICAgIC8vIERyYW1hdGljIGRpYWdvbmFsIHN0cmVhayBhY3Jvc3MgdGhlIGNoYXJ0XG4gICAgY29uc3QgeyBsZWZ0LCB0b3AsIHNpemUgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGZsaXAgPSBjb21ldE51bSAlIDIgPT09IDA7XG4gICAgdGhpcy5jb21ldFN0YXJ0ID0geyB4OiBmbGlwID8gbGVmdCAtIDQwIDogbGVmdCArIHNpemUgKyA0MCwgeTogdG9wICsgc2l6ZSAqICgwLjIgKyAwLjE1ICogY29tZXROdW0pIH07XG4gICAgdGhpcy5jb21ldEVuZCA9IHsgeDogZmxpcCA/IGxlZnQgKyBzaXplICsgNDAgOiBsZWZ0IC0gNDAsIHk6IHRvcCArIHNpemUgKiAoMC43NSAtIDAuMTIgKiBjb21ldE51bSkgfTtcbiAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIodGhpcy5jb21ldEVuZC55IC0gdGhpcy5jb21ldFN0YXJ0LnksIHRoaXMuY29tZXRFbmQueCAtIHRoaXMuY29tZXRTdGFydC54KTtcbiAgICB0aGlzLmNvbWV0U3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24odGhpcy5jb21ldFN0YXJ0LngsIHRoaXMuY29tZXRTdGFydC55KVxuICAgICAgLnNldFJvdGF0aW9uKGFuZ2xlKVxuICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG5cbiAgICBzb3VuZC5wbGF5KCdjb21ldF9hcHBlYXInKTtcbiAgICB0aGlzLmh1ZC51cGRhdGVNaXNzaW9uKGNvbWV0TWlzc2lvbik7XG4gICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKCdDb21ldCBGbHlieSBkZXRlY3RlZCEgUGxvdCBpdHMgY29vcmRpbmF0ZXMgYmVmb3JlIGl0IHZhbmlzaGVzIScsICdjb21ldCcsIDI2MDApO1xuICB9XG5cbiAgcHJpdmF0ZSBhZGRCb2FyZE5vZGUoZ3JpZDogR3JpZFBvaW50LCBraW5kOiAnYmVhY29uJyB8ICdzaGllbGQnIHwgJ2FuY2hvcicsIHBvcCA9IHRydWUpOiBQbGFjZWROb2RlIHtcbiAgICBjb25zdCBleGlzdGluZyA9IHRoaXMucGxhY2VkTm9kZXMuZmluZCgobikgPT4gbi5ncmlkLnggPT09IGdyaWQueCAmJiBuLmdyaWQueSA9PT0gZ3JpZC55KTtcbiAgICBpZiAoZXhpc3RpbmcpIHJldHVybiBleGlzdGluZztcblxuICAgIGNvbnN0IHBvcyA9IHRoaXMuZ3JpZFRvV29ybGQoZ3JpZCk7XG4gICAgY29uc3QgdGV4ID0ga2luZCA9PT0gJ3NoaWVsZCcgPyAnc2hpZWxkX25vZGUnIDogJ2JlYWNvbl9ub2RlJztcbiAgICBjb25zdCB0YXJnZXRTY2FsZSA9IE1hdGgubWF4KDAuMTEsIE1hdGgubWluKDAuMiwgKHRoaXMubGF5b3V0LnN0ZXAgKiAxLjE1KSAvIDI1NikpO1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHBvcy54LCBwb3MueSwgdGV4KS5zZXRPcmlnaW4oMC41KS5zZXREZXB0aCg5KTtcbiAgICBpZiAocG9wKSB7XG4gICAgICBzcHJpdGUuc2V0U2NhbGUoMC4wMSk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBzcHJpdGUsXG4gICAgICAgIHNjYWxlOiB0YXJnZXRTY2FsZSxcbiAgICAgICAgZHVyYXRpb246IDI4MCxcbiAgICAgICAgZWFzZTogJ0JhY2suZWFzZU91dCcsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgc3ByaXRlLnNldFNjYWxlKHRhcmdldFNjYWxlKTtcbiAgICB9XG5cbiAgICBjb25zdCBsYWJlbENvbG9yID0ga2luZCA9PT0gJ3NoaWVsZCcgPyAnIzVDRTFFNicgOiAnI0Y0Qzk1RCc7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQocG9zLngsIHBvcy55IC0gdGhpcy5sYXlvdXQuc3RlcCAqIDAuNjUsIGZtdENvb3JkKGdyaWQpLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGNvbG9yOiBsYWJlbENvbG9yLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDExLCAxOSwgNDMsIDAuODIpJyxcbiAgICAgICAgcGFkZGluZzogeyBsZWZ0OiA0LCByaWdodDogNCwgdG9wOiAxLCBib3R0b206IDEgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgxMCk7XG5cbiAgICBjb25zdCBub2RlOiBQbGFjZWROb2RlID0geyBncmlkOiB7IC4uLmdyaWQgfSwga2luZCwgc3ByaXRlLCBsYWJlbCB9O1xuICAgIHRoaXMucGxhY2VkTm9kZXMucHVzaChub2RlKTtcbiAgICByZXR1cm4gbm9kZTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh3b3JsZFg6IG51bWJlciwgd29ybGRZOiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50ID0gMTgpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjM1O1xuICAgICAgY29uc3Qgc3BkID0gNDUgKyBNYXRoLnJhbmRvbSgpICogMTE1O1xuICAgICAgdGhpcy5wYXJ0aWNsZXMucHVzaCh7XG4gICAgICAgIHg6IHdvcmxkWCxcbiAgICAgICAgeTogd29ybGRZLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC4zLFxuICAgICAgICBtYXhMaWZlOiAwLjg1LFxuICAgICAgICBjb2xvcixcbiAgICAgICAgcmFkaXVzOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuOCxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2NoZWR1bGVBZHZhbmNlKGRlbGF5U2VjOiBudW1iZXIsIGZuOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy50cmFuc2l0aW9uVGltZXIgPSBkZWxheVNlYztcbiAgICB0aGlzLnBlbmRpbmdBZHZhbmNlID0gZm47XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gUExBWUVSIEFDVElPTlMgKFBMT1QgJiBESVNUQU5DRSBBTlNXRVIpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG4gIHBsb3RDb29yZCh4OiBudW1iZXIsIHk6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmFjdGl2ZU1pc3Npb24gfHwgdGhpcy5wZW5kaW5nQWR2YW5jZSkgcmV0dXJuIGZhbHNlO1xuICAgIGlmICh0aGlzLmFjdGl2ZU1pc3Npb24ua2luZCA9PT0gJ2Rpc3RhbmNlX21lYXN1cmUnKSB7XG4gICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soJ1NlbGVjdCB0aGUgZGlzdGFuY2UgaW4gdW5pdHMgZnJvbSB0aGUgYnV0dG9ucyBiZWxvdyEnLCAnY29tZXQnLCAxODAwKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IGNsaWNrZWQ6IEdyaWRQb2ludCA9IHsgeCwgeSB9O1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmFjdGl2ZU1pc3Npb247XG4gICAgY29uc3QgdGFyZ2V0ID0gbWlzc2lvbi50YXJnZXQ7XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybiBmYWxzZTtcblxuICAgIHRoaXMuc3RhdHMuYXR0ZW1wdHMrKztcblxuICAgIGlmIChjbGlja2VkLnggPT09IHRhcmdldC54ICYmIGNsaWNrZWQueSA9PT0gdGFyZ2V0LnkpIHtcbiAgICAgIC8vIENPUlJFQ1QhXG4gICAgICB0aGlzLnN0YXRzLmNvcnJlY3QrKztcbiAgICAgIHRoaXMuc3RhdHMuc3RyZWFrKys7XG4gICAgICBpZiAodGhpcy5zdGF0cy5zdHJlYWsgPiB0aGlzLnN0YXRzLmJlc3RTdHJlYWspIHtcbiAgICAgICAgdGhpcy5zdGF0cy5iZXN0U3RyZWFrID0gdGhpcy5zdGF0cy5zdHJlYWs7XG4gICAgICB9XG4gICAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNCwgMSArIE1hdGguZmxvb3IoKHRoaXMuc3RhdHMuc3RyZWFrIC0gMSkgLyAyKSk7XG5cbiAgICAgIC8vIE1vdmUgc3VydmV5IGNyYWZ0IHRvd2FyZCBwbG90dGVkIHBvaW50XG4gICAgICB0aGlzLmNyYWZ0R3JpZCA9IHsgLi4udGFyZ2V0IH07XG4gICAgICB0aGlzLmNyYWZ0VGFyZ2V0UG9zID0gdGhpcy5ncmlkVG9Xb3JsZCh0YXJnZXQpO1xuXG4gICAgICBjb25zdCB3b3JsZFB0ID0gdGhpcy5ncmlkVG9Xb3JsZCh0YXJnZXQpO1xuXG4gICAgICBpZiAobWlzc2lvbi5raW5kID09PSAnY29tZXQnKSB7XG4gICAgICAgIGNvbnN0IGJvbnVzID0gMjUwICogbXVsdDtcbiAgICAgICAgdGhpcy5zdGF0cy5zY29yZSArPSBib251cztcbiAgICAgICAgdGhpcy5zdGF0cy5jb21ldHNDYXVnaHQrKztcbiAgICAgICAgdGhpcy5zdGF0cy5zaGllbGQgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdHMuc2hpZWxkICsgMTUpO1xuICAgICAgICB0aGlzLmNvbWV0U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3Qod29ybGRQdC54LCB3b3JsZFB0LnksIDB4NWNlMWU2LCAyOCk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh3b3JsZFB0LngsIHdvcmxkUHQueSwgMHhmNGM5NWQsIDE4KTtcbiAgICAgICAgc291bmQucGxheSgnY29tZXRfY2F0Y2gnKTtcbiAgICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigyMCk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhgQ29tZXQgaW50ZXJjZXB0ZWQgYXQgJHtmbXRDb29yZCh0YXJnZXQpfSEgKyR7Ym9udXN9IHB0cyAmICsxNSUgU2hpZWxkIWAsICdjb21ldCcsIDIyMDApO1xuICAgICAgICB0aGlzLmh1ZC51cGRhdGVTdGF0cyh0aGlzLnN0YXRzLCB0aGlzLm1pc3Npb25zW3RoaXMuc3RhdHMubWlzc2lvbkluZGV4XT8ucGhhc2UgPz8gMSk7XG4gICAgICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLnN0YXRzLm1pc3Npb25JbmRleCArIDE7XG4gICAgICAgIHRoaXMuc2NoZWR1bGVBZHZhbmNlKDEuMCwgKCkgPT4gdGhpcy5sb2FkQ29yZU1pc3Npb24obmV4dElkeCkpO1xuICAgICAgICByZXR1cm4gdHJ1ZTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgcHRzID0gMTAwICogbXVsdDtcbiAgICAgIHRoaXMuc3RhdHMuc2NvcmUgKz0gcHRzO1xuXG4gICAgICBpZiAobWlzc2lvbi5raW5kID09PSAncGxvdCcpIHtcbiAgICAgICAgY29uc3QgcHJldkJlYWNvbnMgPSB0aGlzLnBsYWNlZE5vZGVzLmZpbHRlcigobikgPT4gbi5raW5kID09PSAnYmVhY29uJyk7XG4gICAgICAgIHRoaXMuYWRkQm9hcmROb2RlKHRhcmdldCwgJ2JlYWNvbicsIHRydWUpO1xuICAgICAgICBpZiAocHJldkJlYWNvbnMubGVuZ3RoID4gMCkge1xuICAgICAgICAgIHRoaXMubGluZXMucHVzaCh7XG4gICAgICAgICAgICBhOiBwcmV2QmVhY29uc1twcmV2QmVhY29ucy5sZW5ndGggLSAxXS5ncmlkLFxuICAgICAgICAgICAgYjogdGFyZ2V0LFxuICAgICAgICAgICAgc3R5bGU6ICdjb25zdGVsbGF0aW9uJyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBzb3VuZC5wbGF5KCdjb25zdGVsbGF0aW9uJyk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc291bmQucGxheSgncGxvdCcpO1xuICAgICAgICB9XG4gICAgICAgIC8vIENsb3NlIGNvbnN0ZWxsYXRpb24gbG9vcCBvbiB0aGUgNHRoIGJlYWNvbiFcbiAgICAgICAgaWYgKHByZXZCZWFjb25zLmxlbmd0aCA9PT0gMykge1xuICAgICAgICAgIHRoaXMubGluZXMucHVzaCh7XG4gICAgICAgICAgICBhOiB0YXJnZXQsXG4gICAgICAgICAgICBiOiBwcmV2QmVhY29uc1swXS5ncmlkLFxuICAgICAgICAgICAgc3R5bGU6ICdjb25zdGVsbGF0aW9uJyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnNwYXduQnVyc3Qod29ybGRQdC54LCB3b3JsZFB0LnksIDB4ZjRjOTVkLCAyMCk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhgU3RhciBiZWFjb24gbWFwcGVkIGF0ICR7Zm10Q29vcmQodGFyZ2V0KX0hICske3B0c30gcHRzYCwgJ3N1Y2Nlc3MnLCAxOTAwKTtcbiAgICAgIH0gZWxzZSBpZiAobWlzc2lvbi5raW5kID09PSAncmVmbGVjdCcgJiYgbWlzc2lvbi5hbmNob3IpIHtcbiAgICAgICAgdGhpcy5hZGRCb2FyZE5vZGUodGFyZ2V0LCAnc2hpZWxkJywgdHJ1ZSk7XG4gICAgICAgIHRoaXMubGluZXMucHVzaCh7XG4gICAgICAgICAgYTogbWlzc2lvbi5hbmNob3IsXG4gICAgICAgICAgYjogdGFyZ2V0LFxuICAgICAgICAgIHN0eWxlOiAnbWlycm9yJyxcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMuc3RhdHMuc2hpZWxkID0gTWF0aC5taW4oMTAwLCB0aGlzLnN0YXRzLnNoaWVsZCArIDEwKTtcbiAgICAgICAgc291bmQucGxheSgncmVmbGVjdCcpO1xuICAgICAgICB0aGlzLnNwYXduQnVyc3Qod29ybGRQdC54LCB3b3JsZFB0LnksIDB4NWNlMWU2LCAyNCk7XG4gICAgICAgIHRoaXMuaHVkLnNob3dGZWVkYmFjayhcbiAgICAgICAgICBgTWlycm9yIFNoaWVsZCBkZXBsb3llZCBhdCAke2ZtdENvb3JkKHRhcmdldCl9IGFjcm9zcyB0aGUgJHttaXNzaW9uLmF4aXN9LWF4aXMhICske3B0c30gcHRzYCxcbiAgICAgICAgICAnc3VjY2VzcycsXG4gICAgICAgICAgMjEwMFxuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmIChtaXNzaW9uLmtpbmQgPT09ICdkaXN0YW5jZV9wbG90JyAmJiBtaXNzaW9uLmFuY2hvciAmJiBtaXNzaW9uLmRpc3RhbmNlKSB7XG4gICAgICAgIHRoaXMuYWRkQm9hcmROb2RlKHRhcmdldCwgJ2JlYWNvbicsIHRydWUpO1xuICAgICAgICB0aGlzLmxpbmVzLnB1c2goe1xuICAgICAgICAgIGE6IG1pc3Npb24uYW5jaG9yLFxuICAgICAgICAgIGI6IHRhcmdldCxcbiAgICAgICAgICBzdHlsZTogJ3J1bGVyJyxcbiAgICAgICAgICB1bml0TGFiZWw6IGAke21pc3Npb24uZGlzdGFuY2V9IHVuaXRzYCxcbiAgICAgICAgfSk7XG4gICAgICAgIHRoaXMucmVidWlsZFJ1bGVyTGFiZWxzKCk7XG4gICAgICAgIHNvdW5kLnBsYXkoJ2NvbnN0ZWxsYXRpb24nKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KHdvcmxkUHQueCwgd29ybGRQdC55LCAweGY0Yzk1ZCwgMjIpO1xuICAgICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soXG4gICAgICAgICAgYEJlYWNvbiBwbG90dGVkICR7bWlzc2lvbi5kaXN0YW5jZX0gdW5pdHMgJHttaXNzaW9uLmRpcmVjdGlvbn0gYXQgJHtmbXRDb29yZCh0YXJnZXQpfSEgKyR7cHRzfSBwdHNgLFxuICAgICAgICAgICdzdWNjZXNzJyxcbiAgICAgICAgICAyMTAwXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTIpO1xuICAgICAgdGhpcy5odWQudXBkYXRlU3RhdHModGhpcy5zdGF0cywgbWlzc2lvbi5waGFzZSk7XG5cbiAgICAgIGNvbnN0IGN1cnJlbnRJZHggPSB0aGlzLnN0YXRzLm1pc3Npb25JbmRleDtcbiAgICAgIGlmICh0aGlzLnBlbmRpbmdDb21ldEFmdGVySW5kaWNlcy5oYXMoY3VycmVudElkeCkgJiYgIXRoaXMudHJpZ2dlcmVkQ29tZXRzLmhhcyhjdXJyZW50SWR4KSkge1xuICAgICAgICB0aGlzLnNjaGVkdWxlQWR2YW5jZSgxLjA1LCAoKSA9PiB0aGlzLnN0YXJ0Q29tZXRGbHlieShjdXJyZW50SWR4KSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNjaGVkdWxlQWR2YW5jZSgwLjk1LCAoKSA9PiB0aGlzLmxvYWRDb3JlTWlzc2lvbihjdXJyZW50SWR4ICsgMSkpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIElOQ09SUkVDVCFcbiAgICAgIHRoaXMuc3RhdHMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuc3RhdHMuc2hpZWxkID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0cy5zaGllbGQgLSAxMCk7XG4gICAgICBjb25zdCB3b3JsZFB0ID0gdGhpcy5ncmlkVG9Xb3JsZChjbGlja2VkKTtcbiAgICAgIHRoaXMuc3Bhd25CdXJzdCh3b3JsZFB0LngsIHdvcmxkUHQueSwgMHhmZjZiNmIsIDEyKTtcbiAgICAgIHRoaXMuZXJyb3JTcGFya3MucHVzaCh7XG4gICAgICAgIGdyaWQ6IGNsaWNrZWQsXG4gICAgICAgIGxpZmU6IDEuNCxcbiAgICAgICAgbWF4TGlmZTogMS40LFxuICAgICAgICBsYWJlbDogZm10Q29vcmQoY2xpY2tlZCksXG4gICAgICB9KTtcbiAgICAgIHNvdW5kLnBsYXkoJ2Vycm9yJyk7XG4gICAgICBjb25zdCBoaW50ID0gYW5hbHl6ZVBsb3RNaXN0YWtlKG1pc3Npb24sIGNsaWNrZWQpO1xuICAgICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKGhpbnQsICdlcnJvcicsIDM0MDApO1xuICAgICAgdGhpcy5odWQudXBkYXRlU3RhdHModGhpcy5zdGF0cywgbWlzc2lvbi5waGFzZSk7XG5cbiAgICAgIGlmICh0aGlzLnN0YXRzLnNoaWVsZCA8PSAwKSB7XG4gICAgICAgIHRoaXMuZmluaXNoU3VydmV5KGZhbHNlKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG4gIH1cblxuICBhbnN3ZXJEaXN0YW5jZSh2YWw6IG51bWJlcik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmFjdGl2ZU1pc3Npb24gfHwgdGhpcy5wZW5kaW5nQWR2YW5jZSkgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG1pc3Npb24gPSB0aGlzLmFjdGl2ZU1pc3Npb247XG4gICAgaWYgKG1pc3Npb24ua2luZCAhPT0gJ2Rpc3RhbmNlX21lYXN1cmUnIHx8IG1pc3Npb24uZGlzdGFuY2UgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGZhbHNlO1xuXG4gICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnN0YXRzLmF0dGVtcHRzKys7XG5cbiAgICBpZiAodmFsID09PSBtaXNzaW9uLmRpc3RhbmNlKSB7XG4gICAgICB0aGlzLnN0YXRzLmNvcnJlY3QrKztcbiAgICAgIHRoaXMuc3RhdHMuc3RyZWFrKys7XG4gICAgICBpZiAodGhpcy5zdGF0cy5zdHJlYWsgPiB0aGlzLnN0YXRzLmJlc3RTdHJlYWspIHtcbiAgICAgICAgdGhpcy5zdGF0cy5iZXN0U3RyZWFrID0gdGhpcy5zdGF0cy5zdHJlYWs7XG4gICAgICB9XG4gICAgICBjb25zdCBtdWx0ID0gTWF0aC5taW4oNCwgMSArIE1hdGguZmxvb3IoKHRoaXMuc3RhdHMuc3RyZWFrIC0gMSkgLyAyKSk7XG4gICAgICBjb25zdCBwdHMgPSAxMjAgKiBtdWx0O1xuICAgICAgdGhpcy5zdGF0cy5zY29yZSArPSBwdHM7XG5cbiAgICAgIGlmIChtaXNzaW9uLmFuY2hvciAmJiBtaXNzaW9uLnNlY29uZEJlYWNvbikge1xuICAgICAgICB0aGlzLmxpbmVzLnB1c2goe1xuICAgICAgICAgIGE6IG1pc3Npb24uYW5jaG9yLFxuICAgICAgICAgIGI6IG1pc3Npb24uc2Vjb25kQmVhY29uLFxuICAgICAgICAgIHN0eWxlOiAncnVsZXInLFxuICAgICAgICAgIHVuaXRMYWJlbDogYCR7bWlzc2lvbi5kaXN0YW5jZX0gdW5pdHNgLFxuICAgICAgICB9KTtcbiAgICAgICAgdGhpcy5yZWJ1aWxkUnVsZXJMYWJlbHMoKTtcbiAgICAgICAgY29uc3QgcGEgPSB0aGlzLmdyaWRUb1dvcmxkKG1pc3Npb24uYW5jaG9yKTtcbiAgICAgICAgY29uc3QgcGIgPSB0aGlzLmdyaWRUb1dvcmxkKG1pc3Npb24uc2Vjb25kQmVhY29uKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1cnN0KChwYS54ICsgcGIueCkgLyAyLCAocGEueSArIHBiLnkpIC8gMiwgMHhmNGM5NWQsIDIyKTtcbiAgICAgIH1cblxuICAgICAgc291bmQucGxheSgnY29uc3RlbGxhdGlvbicpO1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGU/LigxMik7XG4gICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soYEV4YWN0IG1lYXN1cmVtZW50OiAke21pc3Npb24uZGlzdGFuY2V9IHVuaXRzISArJHtwdHN9IHB0c2AsICdzdWNjZXNzJywgMjAwMCk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVTdGF0cyh0aGlzLnN0YXRzLCBtaXNzaW9uLnBoYXNlKTtcblxuICAgICAgY29uc3QgY3VycmVudElkeCA9IHRoaXMuc3RhdHMubWlzc2lvbkluZGV4O1xuICAgICAgaWYgKHRoaXMucGVuZGluZ0NvbWV0QWZ0ZXJJbmRpY2VzLmhhcyhjdXJyZW50SWR4KSAmJiAhdGhpcy50cmlnZ2VyZWRDb21ldHMuaGFzKGN1cnJlbnRJZHgpKSB7XG4gICAgICAgIHRoaXMuc2NoZWR1bGVBZHZhbmNlKDEuMDUsICgpID0+IHRoaXMuc3RhcnRDb21ldEZseWJ5KGN1cnJlbnRJZHgpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2NoZWR1bGVBZHZhbmNlKDEuMCwgKCkgPT4gdGhpcy5sb2FkQ29yZU1pc3Npb24oY3VycmVudElkeCArIDEpKTtcbiAgICAgIH1cbiAgICAgIHJldHVybiB0cnVlO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0YXRzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnN0YXRzLnNoaWVsZCA9IE1hdGgubWF4KDAsIHRoaXMuc3RhdHMuc2hpZWxkIC0gMTApO1xuICAgICAgc291bmQucGxheSgnZXJyb3InKTtcbiAgICAgIGNvbnN0IGhpbnQgPVxuICAgICAgICBtaXNzaW9uLmFuY2hvciAmJiBtaXNzaW9uLnNlY29uZEJlYWNvblxuICAgICAgICAgID8gYE5vdCAke3ZhbH0hIENvdW50IHRoZSBncmlkIHN0ZXBzIGFjcm9zcyB0aGUgYXhpcyBiZXR3ZWVuICR7Zm10Q29vcmQobWlzc2lvbi5hbmNob3IpfSBhbmQgJHtmbXRDb29yZChtaXNzaW9uLnNlY29uZEJlYWNvbil9LmBcbiAgICAgICAgICA6IGBOb3QgJHt2YWx9IFx1MjAxNCBjaGVjayB0aGUgZGlmZmVyZW5jZSBiZXR3ZWVuIHRoZSBhbGlnbmVkIGNvb3JkaW5hdGVzIWA7XG4gICAgICB0aGlzLmh1ZC5zaG93RmVlZGJhY2soaGludCwgJ2Vycm9yJywgMzIwMCk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVTdGF0cyh0aGlzLnN0YXRzLCBtaXNzaW9uLnBoYXNlKTtcblxuICAgICAgaWYgKHRoaXMuc3RhdHMuc2hpZWxkIDw9IDApIHtcbiAgICAgICAgdGhpcy5maW5pc2hTdXJ2ZXkoZmFsc2UpO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluaXNoU3VydmV5KHZpY3Rvcnk6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgdGhpcy5zdGF0cy52aWN0b3J5ID0gdmljdG9yeTtcbiAgICB0aGlzLnBlbmRpbmdBZHZhbmNlID0gbnVsbDtcbiAgICB0aGlzLmNvbWV0U3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMucmV0aWNsZVRhZy5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIGNvbnN0IGFjYyA9IHRoaXMuc3RhdHMuYXR0ZW1wdHMgPiAwID8gTWF0aC5yb3VuZCgodGhpcy5zdGF0cy5jb3JyZWN0IC8gdGhpcy5zdGF0cy5hdHRlbXB0cykgKiAxMDApIDogMTAwO1xuICAgIGNvbnN0IHVwZGF0ZWQ6IFNhdmVkUmVjb3JkcyA9IHtcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSwgdGhpcy5zdGF0cy5zY29yZSksXG4gICAgICBiZXN0QWNjdXJhY3k6IE1hdGgubWF4KHRoaXMucmVjb3Jkcy5iZXN0QWNjdXJhY3ksIGFjYyksXG4gICAgfTtcbiAgICB0aGlzLnJlY29yZHMgPSB1cGRhdGVkO1xuICAgIHRoaXMub25TYXZlUmVjb3Jkcz8uKHVwZGF0ZWQpO1xuXG4gICAgaWYgKHZpY3RvcnkpIHtcbiAgICAgIHNvdW5kLnBsYXkoJ3BoYXNlX2NsZWFyJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHNvdW5kLnBsYXkoJ2Vycm9yJyk7XG4gICAgfVxuICAgIHRoaXMuaHVkLnNob3dTdW1tYXJ5KHRoaXMuc3RhdHMsIHRoaXMucmVjb3Jkcyk7XG4gIH1cblxuICAvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT1cbiAgLy8gSU5QVVQgSEFORExFUlMgKE1PVVNFLCBUT1VDSCwgS0VZQk9BUkQsIEdBTUVQQUQpXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IHB0ID0gdGhpcy53b3JsZFRvR3JpZChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgaWYgKHB0KSB7XG4gICAgICB0aGlzLmhvdmVyR3JpZCA9IHB0O1xuICAgICAgdGhpcy5odWQudXBkYXRlQ3Vyc29yKHB0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IHB0ID0gdGhpcy53b3JsZFRvR3JpZChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgaWYgKCFwdCkgcmV0dXJuO1xuICAgIHRoaXMuaG92ZXJHcmlkID0gcHQ7XG4gICAgdGhpcy5odWQudXBkYXRlQ3Vyc29yKHB0KTtcblxuICAgIGlmIChwb2ludGVyLndhc1RvdWNoKSB7XG4gICAgICB0aGlzLnRvdWNoQWN0aXZlID0gdHJ1ZTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5wbG90Q29vcmQocHQueCwgcHQueSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyVXAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy50b3VjaEFjdGl2ZSkgcmV0dXJuO1xuICAgIHRoaXMudG91Y2hBY3RpdmUgPSBmYWxzZTtcbiAgICBjb25zdCBwdCA9IHRoaXMud29ybGRUb0dyaWQocG9pbnRlci54LCBwb2ludGVyLnkpID8/IHRoaXMuaG92ZXJHcmlkO1xuICAgIGlmIChwdCkge1xuICAgICAgdGhpcy5wbG90Q29vcmQocHQueCwgcHQueSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duKGV2ZW50OiBLZXlib2FyZEV2ZW50KTogdm9pZCB7XG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJ20nIHx8IGV2ZW50LmtleSA9PT0gJ00nKSB7XG4gICAgICBjb25zdCBtdXRlZCA9IHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuaHVkLnNldE11dGVkVUkobXV0ZWQpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZXZlbnQua2V5ID09PSAnRW50ZXInIHx8IGV2ZW50LmtleSA9PT0gJyAnKSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc3RhcnRTdXJ2ZXkoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChldmVudC5rZXkgPT09ICdFbnRlcicgfHwgZXZlbnQua2V5ID09PSAnICcpKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zdGFydFN1cnZleSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAvLyAxLTQgaG90a2V5cyBmb3IgZGlzdGFuY2UgY2hvaWNlc1xuICAgIGlmICh0aGlzLmFjdGl2ZU1pc3Npb24/LmtpbmQgPT09ICdkaXN0YW5jZV9tZWFzdXJlJyAmJiB0aGlzLmFjdGl2ZU1pc3Npb24uY2hvaWNlcykge1xuICAgICAgY29uc3QgaWR4ID0gcGFyc2VJbnQoZXZlbnQua2V5LCAxMCkgLSAxO1xuICAgICAgaWYgKGlkeCA+PSAwICYmIGlkeCA8IHRoaXMuYWN0aXZlTWlzc2lvbi5jaG9pY2VzLmxlbmd0aCkge1xuICAgICAgICB0aGlzLmFuc3dlckRpc3RhbmNlKHRoaXMuYWN0aXZlTWlzc2lvbi5jaG9pY2VzW2lkeF0pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgY3VyID0gdGhpcy5ob3ZlckdyaWQgPz8geyB4OiAwLCB5OiAwIH07XG4gICAgbGV0IG1vdmVkID0gZmFsc2U7XG4gICAgaWYgKGV2ZW50LmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZXZlbnQua2V5ID09PSAnYScgfHwgZXZlbnQua2V5ID09PSAnQScpIHtcbiAgICAgIGN1ci54ID0gTWF0aC5tYXgoR1JJRF9NSU4sIGN1ci54IC0gMSk7XG4gICAgICBtb3ZlZCA9IHRydWU7XG4gICAgfSBlbHNlIGlmIChldmVudC5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBldmVudC5rZXkgPT09ICdkJyB8fCBldmVudC5rZXkgPT09ICdEJykge1xuICAgICAgY3VyLnggPSBNYXRoLm1pbihHUklEX01BWCwgY3VyLnggKyAxKTtcbiAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGV2ZW50LmtleSA9PT0gJ0Fycm93VXAnIHx8IGV2ZW50LmtleSA9PT0gJ3cnIHx8IGV2ZW50LmtleSA9PT0gJ1cnKSB7XG4gICAgICBjdXIueSA9IE1hdGgubWluKEdSSURfTUFYLCBjdXIueSArIDEpO1xuICAgICAgbW92ZWQgPSB0cnVlO1xuICAgIH0gZWxzZSBpZiAoZXZlbnQua2V5ID09PSAnQXJyb3dEb3duJyB8fCBldmVudC5rZXkgPT09ICdzJyB8fCBldmVudC5rZXkgPT09ICdTJykge1xuICAgICAgY3VyLnkgPSBNYXRoLm1heChHUklEX01JTiwgY3VyLnkgLSAxKTtcbiAgICAgIG1vdmVkID0gdHJ1ZTtcbiAgICB9IGVsc2UgaWYgKGV2ZW50LmtleSA9PT0gJ0VudGVyJyB8fCBldmVudC5rZXkgPT09ICcgJykge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMucGxvdENvb3JkKGN1ci54LCBjdXIueSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG1vdmVkKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5ob3ZlckdyaWQgPSB7IC4uLmN1ciB9O1xuICAgICAgdGhpcy5odWQudXBkYXRlQ3Vyc29yKHRoaXMuaG92ZXJHcmlkKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBwYWRzID0gbmF2aWdhdG9yLmdldEdhbWVwYWRzPy4oKTtcbiAgICBpZiAoIXBhZHMpIHJldHVybjtcbiAgICBjb25zdCBwYWQgPSBwYWRzWzBdO1xuICAgIGlmICghcGFkKSByZXR1cm47XG5cbiAgICB0aGlzLmdhbWVwYWRDb29sZG93biA9IE1hdGgubWF4KDAsIHRoaXMuZ2FtZXBhZENvb2xkb3duIC0gZHQpO1xuICAgIGNvbnN0IGFQcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgY29uc3QgYUp1c3RQcmVzc2VkID0gYVByZXNzZWQgJiYgIXRoaXMucHJldkdhbWVwYWRBO1xuICAgIHRoaXMucHJldkdhbWVwYWRBID0gYVByZXNzZWQ7XG5cbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykge1xuICAgICAgaWYgKGFKdXN0UHJlc3NlZCkgdGhpcy5zdGFydFN1cnZleSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmdhbWVwYWRDb29sZG93biA8PSAwKSB7XG4gICAgICBjb25zdCBheCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgICBjb25zdCBheSA9IHBhZC5heGVzWzFdID8/IDA7XG4gICAgICBjb25zdCBkeCA9IChwYWQuYnV0dG9uc1sxNV0/LnByZXNzZWQgfHwgYXggPiAwLjUpID8gMSA6IChwYWQuYnV0dG9uc1sxNF0/LnByZXNzZWQgfHwgYXggPCAtMC41KSA/IC0xIDogMDtcbiAgICAgIGNvbnN0IGR5ID0gKHBhZC5idXR0b25zWzEyXT8ucHJlc3NlZCB8fCBheSA8IC0wLjUpID8gMSA6IChwYWQuYnV0dG9uc1sxM10/LnByZXNzZWQgfHwgYXkgPiAwLjUpID8gLTEgOiAwO1xuICAgICAgaWYgKGR4ICE9PSAwIHx8IGR5ICE9PSAwKSB7XG4gICAgICAgIGNvbnN0IGN1ciA9IHRoaXMuaG92ZXJHcmlkID8/IHsgeDogMCwgeTogMCB9O1xuICAgICAgICB0aGlzLmhvdmVyR3JpZCA9IHtcbiAgICAgICAgICB4OiBNYXRoLm1heChHUklEX01JTiwgTWF0aC5taW4oR1JJRF9NQVgsIGN1ci54ICsgZHgpKSxcbiAgICAgICAgICB5OiBNYXRoLm1heChHUklEX01JTiwgTWF0aC5taW4oR1JJRF9NQVgsIGN1ci55ICsgZHkpKSxcbiAgICAgICAgfTtcbiAgICAgICAgdGhpcy5odWQudXBkYXRlQ3Vyc29yKHRoaXMuaG92ZXJHcmlkKTtcbiAgICAgICAgdGhpcy5nYW1lcGFkQ29vbGRvd24gPSAwLjE0O1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChhSnVzdFByZXNzZWQgJiYgdGhpcy5ob3ZlckdyaWQpIHtcbiAgICAgIHRoaXMucGxvdENvb3JkKHRoaXMuaG92ZXJHcmlkLngsIHRoaXMuaG92ZXJHcmlkLnkpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBVUERBVEUgJiBERVRFUk1JTklTVElDIFNJTVVMQVRJT05cbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIGRlbHRhIC8gMTAwMCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5lbGFwc2VkICs9IGR0O1xuICAgIHRoaXMucG9sbEdhbWVwYWQoZHQpO1xuXG4gICAgLy8gRGVsYXllZCBtaXNzaW9uIHRyYW5zaXRpb25cbiAgICBpZiAodGhpcy5wZW5kaW5nQWR2YW5jZSkge1xuICAgICAgdGhpcy50cmFuc2l0aW9uVGltZXIgLT0gZHQ7XG4gICAgICBpZiAodGhpcy50cmFuc2l0aW9uVGltZXIgPD0gMCkge1xuICAgICAgICBjb25zdCBmbiA9IHRoaXMucGVuZGluZ0FkdmFuY2U7XG4gICAgICAgIHRoaXMucGVuZGluZ0FkdmFuY2UgPSBudWxsO1xuICAgICAgICBmbigpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFN1cnZleSBDcmFmdCBtb3Rpb25cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPcmJpdEFuZ2xlICs9IGR0ICogMC40ODtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLmxheW91dC5zaXplICogMC4zO1xuICAgICAgY29uc3QgbnggPSB0aGlzLmxheW91dC5jeCArIE1hdGguY29zKHRoaXMudGl0bGVPcmJpdEFuZ2xlKSAqIHI7XG4gICAgICBjb25zdCBueSA9IHRoaXMubGF5b3V0LmN5ICsgTWF0aC5zaW4odGhpcy50aXRsZU9yYml0QW5nbGUpICogcjtcbiAgICAgIHRoaXMuY3JhZnRBbmdsZSA9IHRoaXMudGl0bGVPcmJpdEFuZ2xlICsgTWF0aC5QSTtcbiAgICAgIHRoaXMuY3JhZnRQb3MgPSB7IHg6IG54LCB5OiBueSB9O1xuICAgICAgdGhpcy5zdXJ2ZXlDcmFmdC5zZXRQb3NpdGlvbihueCwgbnkpLnNldFJvdGF0aW9uKHRoaXMuY3JhZnRBbmdsZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGR4ID0gdGhpcy5jcmFmdFRhcmdldFBvcy54IC0gdGhpcy5jcmFmdFBvcy54O1xuICAgICAgY29uc3QgZHkgPSB0aGlzLmNyYWZ0VGFyZ2V0UG9zLnkgLSB0aGlzLmNyYWZ0UG9zLnk7XG4gICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkeCwgZHkpO1xuICAgICAgaWYgKGRpc3QgPiAxLjUpIHtcbiAgICAgICAgY29uc3Qgc3BlZWQgPSBNYXRoLm1heCgyNDAsIGRpc3QgKiA1LjIpO1xuICAgICAgICBjb25zdCBzdGVwID0gTWF0aC5taW4oZGlzdCwgc3BlZWQgKiBkdCk7XG4gICAgICAgIHRoaXMuY3JhZnRQb3MueCArPSAoZHggLyBkaXN0KSAqIHN0ZXA7XG4gICAgICAgIHRoaXMuY3JhZnRQb3MueSArPSAoZHkgLyBkaXN0KSAqIHN0ZXA7XG4gICAgICAgIGNvbnN0IHRhcmdldEFuZyA9IE1hdGguYXRhbjIoZHksIGR4KSArIE1hdGguUEkgLyAyO1xuICAgICAgICB0aGlzLmNyYWZ0QW5nbGUgPSBQaGFzZXIuTWF0aC5BbmdsZS5Sb3RhdGVUbyh0aGlzLmNyYWZ0QW5nbGUsIHRhcmdldEFuZywgZHQgKiA4KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuc3VydmV5Q3JhZnQuc2V0UG9zaXRpb24odGhpcy5jcmFmdFBvcy54LCB0aGlzLmNyYWZ0UG9zLnkpLnNldFJvdGF0aW9uKHRoaXMuY3JhZnRBbmdsZSk7XG4gICAgfVxuXG4gICAgLy8gQ29tZXQgRmx5YnkgY291bnRkb3duICYgbW90aW9uXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5hY3RpdmVNaXNzaW9uPy5raW5kID09PSAnY29tZXQnICYmICF0aGlzLnBlbmRpbmdBZHZhbmNlKSB7XG4gICAgICB0aGlzLmNvbWV0VGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLmNvbWV0VGltZUxlZnQgLSBkdCk7XG4gICAgICB0aGlzLmNvbWV0UHJvZ3Jlc3MgPSAxIC0gdGhpcy5jb21ldFRpbWVMZWZ0IC8gTWF0aC5tYXgoMC4wMDEsIHRoaXMuY29tZXRUb3RhbFRpbWUpO1xuICAgICAgY29uc3QgY3ggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5jb21ldFN0YXJ0LngsIHRoaXMuY29tZXRFbmQueCwgdGhpcy5jb21ldFByb2dyZXNzKTtcbiAgICAgIGNvbnN0IGN5ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuY29tZXRTdGFydC55LCB0aGlzLmNvbWV0RW5kLnksIHRoaXMuY29tZXRQcm9ncmVzcyk7XG4gICAgICB0aGlzLmNvbWV0U3ByaXRlLnNldFBvc2l0aW9uKGN4LCBjeSk7XG4gICAgICB0aGlzLmh1ZC51cGRhdGVDb21ldFRpbWVyKHRoaXMuY29tZXRUaW1lTGVmdCAvIHRoaXMuY29tZXRUb3RhbFRpbWUpO1xuXG4gICAgICBpZiAodGhpcy5jb21ldFRpbWVMZWZ0IDw9IDApIHtcbiAgICAgICAgdGhpcy5jb21ldFNwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgdGhpcy5odWQuc2hvd0ZlZWRiYWNrKCdUaGUgY29tZXQgc3RyZWFrZWQgcGFzdCB0aGUgc2VjdG9yISBSZXR1cm5pbmcgdG8gc3VydmV5LicsICdlcnJvcicsIDIyMDApO1xuICAgICAgICBjb25zdCBuZXh0SWR4ID0gdGhpcy5zdGF0cy5taXNzaW9uSW5kZXggKyAxO1xuICAgICAgICB0aGlzLnNjaGVkdWxlQWR2YW5jZSgxLjAsICgpID0+IHRoaXMubG9hZENvcmVNaXNzaW9uKG5leHRJZHgpKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgLT0gZHQ7XG4gICAgICBpZiAocC5saWZlIDw9IDApIHtcbiAgICAgICAgdGhpcy5wYXJ0aWNsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgcC54ICs9IHAudnggKiBkdDtcbiAgICAgICAgcC55ICs9IHAudnkgKiBkdDtcbiAgICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGVycm9yIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmVycm9yU3BhcmtzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBzID0gdGhpcy5lcnJvclNwYXJrc1tpXTtcbiAgICAgIHMubGlmZSAtPSBkdDtcbiAgICAgIGlmIChzLmxpZmUgPD0gMCkge1xuICAgICAgICB0aGlzLmVycm9yU3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckR5bmFtaWNPdmVybGF5KCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckR5bmFtaWNPdmVybGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgbGVmdCwgdG9wLCBzaXplLCBjeCwgY3ksIHN0ZXAgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA0LjIpO1xuXG4gICAgLy8gMS4gSGlnaGxpZ2h0IG1pcnJvciByZWZsZWN0aW9uIGF4aXMgaW4gUGhhc2UgMlxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuYWN0aXZlTWlzc2lvbj8ua2luZCA9PT0gJ3JlZmxlY3QnICYmIHRoaXMuYWN0aXZlTWlzc2lvbi5heGlzKSB7XG4gICAgICBnLmxpbmVTdHlsZSg4LCAweDVjZTFlNiwgMC4xNiArIDAuMTQgKiBwdWxzZSk7XG4gICAgICBpZiAodGhpcy5hY3RpdmVNaXNzaW9uLmF4aXMgPT09ICd4Jykge1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGxlZnQgLSA2LCBjeSwgbGVmdCArIHNpemUgKyA2LCBjeSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGN4LCB0b3AgLSA2LCBjeCwgdG9wICsgc2l6ZSArIDYpO1xuICAgICAgfVxuICAgICAgZy5saW5lU3R5bGUoMi41LCAweDVjZTFlNiwgMC43MiArIDAuMjUgKiBwdWxzZSk7XG4gICAgICBpZiAodGhpcy5hY3RpdmVNaXNzaW9uLmF4aXMgPT09ICd4Jykge1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGxlZnQgLSA2LCBjeSwgbGVmdCArIHNpemUgKyA2LCBjeSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKGN4LCB0b3AgLSA2LCBjeCwgdG9wICsgc2l6ZSArIDYpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDIuIEhpZ2hsaWdodCBhY3RpdmUgYW5jaG9yIGJlYWNvbiByaW5nIChmb3IgcmVmbGVjdCAmIGRpc3RhbmNlIG1pc3Npb25zKVxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuYWN0aXZlTWlzc2lvbj8uYW5jaG9yKSB7XG4gICAgICBjb25zdCBwYSA9IHRoaXMuZ3JpZFRvV29ybGQodGhpcy5hY3RpdmVNaXNzaW9uLmFuY2hvcik7XG4gICAgICBnLmxpbmVTdHlsZSgyLjIsIDB4ZjRjOTVkLCAwLjQ1ICsgMC40NSAqIHB1bHNlKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHBhLngsIHBhLnksIHN0ZXAgKiAoMC41OCArIDAuMTIgKiBwdWxzZSkpO1xuICAgIH1cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLmFjdGl2ZU1pc3Npb24/LnNlY29uZEJlYWNvbikge1xuICAgICAgY29uc3QgcGIgPSB0aGlzLmdyaWRUb1dvcmxkKHRoaXMuYWN0aXZlTWlzc2lvbi5zZWNvbmRCZWFjb24pO1xuICAgICAgZy5saW5lU3R5bGUoMi4yLCAweDVjZTFlNiwgMC40NSArIDAuNDUgKiBwdWxzZSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShwYi54LCBwYi55LCBzdGVwICogKDAuNTggKyAwLjEyICogcHVsc2UpKTtcbiAgICB9XG5cbiAgICAvLyAzLiBEcmF3IGNvbnN0ZWxsYXRpb24gbGluZXMsIG1pcnJvciBiZWFtcywgYW5kIGRpc3RhbmNlIHJ1bGVyc1xuICAgIGZvciAoY29uc3Qgc2VnIG9mIHRoaXMubGluZXMpIHtcbiAgICAgIGNvbnN0IHBhID0gdGhpcy5ncmlkVG9Xb3JsZChzZWcuYSk7XG4gICAgICBjb25zdCBwYiA9IHRoaXMuZ3JpZFRvV29ybGQoc2VnLmIpO1xuICAgICAgaWYgKHNlZy5zdHlsZSA9PT0gJ2NvbnN0ZWxsYXRpb24nKSB7XG4gICAgICAgIGcubGluZVN0eWxlKDYsIDB4ZjRjOTVkLCAwLjE4KTtcbiAgICAgICAgZy5saW5lQmV0d2VlbihwYS54LCBwYS55LCBwYi54LCBwYi55KTtcbiAgICAgICAgZy5saW5lU3R5bGUoMi4yLCAweGZmZTQ4ZiwgMC45Mik7XG4gICAgICAgIGcubGluZUJldHdlZW4ocGEueCwgcGEueSwgcGIueCwgcGIueSk7XG4gICAgICB9IGVsc2UgaWYgKHNlZy5zdHlsZSA9PT0gJ21pcnJvcicpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoNSwgMHg1Y2UxZTYsIDAuMTgpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHBhLngsIHBhLnksIHBiLngsIHBiLnkpO1xuICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKGcsIHBhLngsIHBhLnksIHBiLngsIHBiLnksIDB4NWNlMWU2LCAwLjksIDgsIDYpO1xuICAgICAgfSBlbHNlIGlmIChzZWcuc3R5bGUgPT09ICdydWxlcicpIHtcbiAgICAgICAgZy5saW5lU3R5bGUoNSwgMHhmNGM5NWQsIDAuMik7XG4gICAgICAgIGcubGluZUJldHdlZW4ocGEueCwgcGEueSwgcGIueCwgcGIueSk7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNCwgMHhmNGM5NWQsIDAuOTUpO1xuICAgICAgICBnLmxpbmVCZXR3ZWVuKHBhLngsIHBhLnksIHBiLngsIHBiLnkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIENvbWV0IHN0YXJkdXN0IHRyYWlsXG4gICAgaWYgKHRoaXMuY29tZXRTcHJpdGUudmlzaWJsZSkge1xuICAgICAgY29uc3QgdHggPSB0aGlzLmNvbWV0U3ByaXRlLng7XG4gICAgICBjb25zdCB0eSA9IHRoaXMuY29tZXRTcHJpdGUueTtcbiAgICAgIGNvbnN0IHRhaWxYID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuY29tZXRTdGFydC54LCB0eCwgMC43Mik7XG4gICAgICBjb25zdCB0YWlsWSA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmNvbWV0U3RhcnQueSwgdHksIDAuNzIpO1xuICAgICAgZy5saW5lU3R5bGUoNiwgMHg1Y2UxZTYsIDAuMjIpO1xuICAgICAgZy5saW5lQmV0d2Vlbih0YWlsWCwgdGFpbFksIHR4LCB0eSk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCAweGZmZThhMywgMC43KTtcbiAgICAgIGcubGluZUJldHdlZW4odGFpbFgsIHRhaWxZLCB0eCwgdHkpO1xuICAgIH1cblxuICAgIC8vIDUuIE1pc3BsYWNlZCBub2RlIGVycm9yIHNwYXJrc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLmVycm9yU3BhcmtzKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9Xb3JsZChzLmdyaWQpO1xuICAgICAgY29uc3QgYWxwaGEgPSBNYXRoLm1heCgwLCBzLmxpZmUgLyBzLm1heExpZmUpO1xuICAgICAgY29uc3QgcmFkID0gc3RlcCAqICgwLjM1ICsgKDEgLSBhbHBoYSkgKiAwLjQ1KTtcbiAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmZjZiNmIsIGFscGhhKTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCByYWQpO1xuICAgICAgZy5saW5lQmV0d2VlbihwLnggLSA2LCBwLnkgLSA2LCBwLnggKyA2LCBwLnkgKyA2KTtcbiAgICAgIGcubGluZUJldHdlZW4ocC54ICsgNiwgcC55IC0gNiwgcC54IC0gNiwgcC55ICsgNik7XG4gICAgfVxuXG4gICAgLy8gNi4gQnVyc3QgcGFydGljbGVzXG4gICAgZm9yIChjb25zdCBwIG9mIHRoaXMucGFydGljbGVzKSB7XG4gICAgICBjb25zdCBhbHBoYSA9IE1hdGgubWF4KDAsIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBnLmZpbGxTdHlsZShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAucmFkaXVzICogYWxwaGEpO1xuICAgIH1cblxuICAgIC8vIDcuIEludGVyYWN0aXZlIGhvdmVyIC8ga2V5Ym9hcmQgcmV0aWNsZVxuICAgIGlmIChcbiAgICAgIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiZcbiAgICAgIHRoaXMuaG92ZXJHcmlkICYmXG4gICAgICB0aGlzLmFjdGl2ZU1pc3Npb24/LmtpbmQgIT09ICdkaXN0YW5jZV9tZWFzdXJlJ1xuICAgICkge1xuICAgICAgY29uc3QgcnAgPSB0aGlzLmdyaWRUb1dvcmxkKHRoaXMuaG92ZXJHcmlkKTtcbiAgICAgIGNvbnN0IHIgPSBNYXRoLm1heCg5LCBzdGVwICogMC4zNik7XG5cbiAgICAgIC8vIEd1aWRlIGhhaXJsaW5lcyBiYWNrIHRvIHggYW5kIHkgYXhlcyBzbyBHcmFkZSA2IGxlYXJuZXJzIHJlYWQgY29vcmRpbmF0ZXMgZWZmb3J0bGVzc2x5IVxuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBycC54LCBycC55LCBycC54LCBjeSwgMHg1Y2UxZTYsIDAuMzIsIDQsIDQpO1xuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZShnLCBycC54LCBycC55LCBjeCwgcnAueSwgMHg1Y2UxZTYsIDAuMzIsIDQsIDQpO1xuXG4gICAgICBnLmxpbmVTdHlsZSgyLCAweDVjZTFlNiwgMC45NSk7XG4gICAgICBnLnN0cm9rZUNpcmNsZShycC54LCBycC55LCByKTtcbiAgICAgIGcubGluZUJldHdlZW4ocnAueCAtIHIgLSA1LCBycC55LCBycC54IC0gciArIDMsIHJwLnkpO1xuICAgICAgZy5saW5lQmV0d2VlbihycC54ICsgciAtIDMsIHJwLnksIHJwLnggKyByICsgNSwgcnAueSk7XG4gICAgICBnLmxpbmVCZXR3ZWVuKHJwLngsIHJwLnkgLSByIC0gNSwgcnAueCwgcnAueSAtIHIgKyAzKTtcbiAgICAgIGcubGluZUJldHdlZW4ocnAueCwgcnAueSArIHIgLSAzLCBycC54LCBycC55ICsgciArIDUpO1xuICAgICAgZy5maWxsU3R5bGUoMHhmNGM5NWQsIDAuOTUpO1xuICAgICAgZy5maWxsQ2lyY2xlKHJwLngsIHJwLnksIDMpO1xuXG4gICAgICAvLyBQb3NpdGlvbiBjb29yZGluYXRlIHBpbGwgdGFnIGNsZWFubHkgaW5zaWRlIGdyaWQgYm91bmRzXG4gICAgICBjb25zdCB0YWdYID0gdGhpcy5ob3ZlckdyaWQueCA+IDUgPyBycC54IC0gMzggOiBycC54ICsgMzg7XG4gICAgICBjb25zdCB0YWdZID0gdGhpcy5ob3ZlckdyaWQueSA+IDYgPyBycC55ICsgMjQgOiBycC55IC0gMjQ7XG4gICAgICB0aGlzLnJldGljbGVUYWcuc2V0VGV4dChmbXRDb29yZCh0aGlzLmhvdmVyR3JpZCkpLnNldFBvc2l0aW9uKHRhZ1gsIHRhZ1kpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmV0aWNsZVRhZy5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdEYXNoZWRMaW5lKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgeDI6IG51bWJlcixcbiAgICB5MjogbnVtYmVyLFxuICAgIGNvbG9yOiBudW1iZXIsXG4gICAgYWxwaGE6IG51bWJlcixcbiAgICBkYXNoTGVuOiBudW1iZXIsXG4gICAgZ2FwTGVuOiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoeDIgLSB4MSwgeTIgLSB5MSk7XG4gICAgaWYgKGRpc3QgPCAxKSByZXR1cm47XG4gICAgY29uc3QgdXggPSAoeDIgLSB4MSkgLyBkaXN0O1xuICAgIGNvbnN0IHV5ID0gKHkyIC0geTEpIC8gZGlzdDtcbiAgICBnLmxpbmVTdHlsZSgxLjYsIGNvbG9yLCBhbHBoYSk7XG4gICAgbGV0IGQgPSAwO1xuICAgIHdoaWxlIChkIDwgZGlzdCkge1xuICAgICAgY29uc3Qgc2VnRW5kID0gTWF0aC5taW4oZGlzdCwgZCArIGRhc2hMZW4pO1xuICAgICAgZy5saW5lQmV0d2Vlbih4MSArIHV4ICogZCwgeTEgKyB1eSAqIGQsIHgxICsgdXggKiBzZWdFbmQsIHkxICsgdXkgKiBzZWdFbmQpO1xuICAgICAgZCArPSBkYXNoTGVuICsgZ2FwTGVuO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PVxuICAvLyBQVUJMSUMgREVCVUcgLyBQTEFZVEVTVCBBUElcbiAgLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09XG5cbiAgc2V0UGF1c2VkKHZhbDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMucGF1c2VkID0gdmFsO1xuICB9XG5cbiAgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgYWNjID0gdGhpcy5zdGF0cy5hdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLnN0YXRzLmNvcnJlY3QgLyB0aGlzLnN0YXRzLmF0dGVtcHRzKSAqIDEwMCkgOiAxMDA7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBzY29yZTogdGhpcy5zdGF0cy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLmNlaWwodGhpcy5zdGF0cy5zaGllbGQgLyAyMCksXG4gICAgICBzaGllbGQ6IHRoaXMuc3RhdHMuc2hpZWxkLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0YXRzLnN0cmVhayxcbiAgICAgIHBoYXNlOiB0aGlzLmFjdGl2ZU1pc3Npb24/LnBoYXNlID8/IDEsXG4gICAgICBtaXNzaW9uSW5kZXg6IHRoaXMuc3RhdHMubWlzc2lvbkluZGV4LFxuICAgICAgdG90YWxNaXNzaW9uczogdGhpcy5zdGF0cy50b3RhbE1pc3Npb25zLFxuICAgICAgYWN0aXZlTWlzc2lvbktpbmQ6IHRoaXMuYWN0aXZlTWlzc2lvbj8ua2luZCA/PyBudWxsLFxuICAgICAgYWN0aXZlUHJvbXB0OiB0aGlzLmFjdGl2ZU1pc3Npb24/LnByb21wdFRleHQgPz8gJycsXG4gICAgICB0YXJnZXQ6IHRoaXMuYWN0aXZlTWlzc2lvbj8udGFyZ2V0ID8geyAuLi50aGlzLmFjdGl2ZU1pc3Npb24udGFyZ2V0IH0gOiBudWxsLFxuICAgICAgZGlzdGFuY2VBbnN3ZXI6XG4gICAgICAgIHRoaXMuYWN0aXZlTWlzc2lvbj8ua2luZCA9PT0gJ2Rpc3RhbmNlX21lYXN1cmUnID8gKHRoaXMuYWN0aXZlTWlzc2lvbi5kaXN0YW5jZSA/PyBudWxsKSA6IG51bGwsXG4gICAgICBwbGF5ZXI6IHsgeDogTWF0aC5yb3VuZCh0aGlzLmNyYWZ0UG9zLngpLCB5OiBNYXRoLnJvdW5kKHRoaXMuY3JhZnRQb3MueSkgfSxcbiAgICAgIGNvbWV0QWN0aXZlOiB0aGlzLmFjdGl2ZU1pc3Npb24/LmtpbmQgPT09ICdjb21ldCcsXG4gICAgICBjb21ldFRpbWVMZWZ0OiBOdW1iZXIodGhpcy5jb21ldFRpbWVMZWZ0LnRvRml4ZWQoMikpLFxuICAgICAgYWNjdXJhY3k6IGFjYyxcbiAgICB9O1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDYXJkaW5hbERpciwgR3JpZFBvaW50LCBNaXNzaW9uLCBSZWZsZWN0aW9uQXhpcyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgR1JJRF9NSU4gPSAtODtcbmV4cG9ydCBjb25zdCBHUklEX01BWCA9IDg7XG5cbmZ1bmN0aW9uIHJhbmRJbnQobWluOiBudW1iZXIsIG1heDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChtYXggLSBtaW4gKyAxKSkgKyBtaW47XG59XG5cbmZ1bmN0aW9uIHNodWZmbGU8VD4oYXJyOiBUW10pOiBUW10ge1xuICBjb25zdCBvdXQgPSBbLi4uYXJyXTtcbiAgZm9yIChsZXQgaSA9IG91dC5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgY29uc3QgaiA9IE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIChpICsgMSkpO1xuICAgIFtvdXRbaV0sIG91dFtqXV0gPSBbb3V0W2pdLCBvdXRbaV1dO1xuICB9XG4gIHJldHVybiBvdXQ7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmbXRDb29yZChwOiBHcmlkUG9pbnQpOiBzdHJpbmcge1xuICByZXR1cm4gYCgke3AueH0sICR7cC55fSlgO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcXVhZHJhbnRPZihwOiBHcmlkUG9pbnQpOiBzdHJpbmcge1xuICBpZiAocC54ID4gMCAmJiBwLnkgPiAwKSByZXR1cm4gJ1F1YWRyYW50IEkgKCssICspJztcbiAgaWYgKHAueCA8IDAgJiYgcC55ID4gMCkgcmV0dXJuICdRdWFkcmFudCBJSSAoLSwgKyknO1xuICBpZiAocC54IDwgMCAmJiBwLnkgPCAwKSByZXR1cm4gJ1F1YWRyYW50IElJSSAoLSwgLSknO1xuICBpZiAocC54ID4gMCAmJiBwLnkgPCAwKSByZXR1cm4gJ1F1YWRyYW50IElWICgrLCAtKSc7XG4gIGlmIChwLnggPT09IDAgJiYgcC55ID09PSAwKSByZXR1cm4gJ3RoZSBPcmlnaW4gKDAsIDApJztcbiAgcmV0dXJuIHAueCA9PT0gMCA/ICd0aGUgeS1heGlzJyA6ICd0aGUgeC1heGlzJztcbn1cblxuZnVuY3Rpb24gcG9pbnRLZXkocDogR3JpZFBvaW50KTogc3RyaW5nIHtcbiAgcmV0dXJuIGAke3AueH0sJHtwLnl9YDtcbn1cblxuZnVuY3Rpb24gcGlja1F1YWRyYW50UG9pbnQocXVhZHJhbnQ6IDEgfCAyIHwgMyB8IDQsIHVzZWQ6IFNldDxzdHJpbmc+LCBtYXhBYnMgPSA3KTogR3JpZFBvaW50IHtcbiAgZm9yIChsZXQgdHJpZXMgPSAwOyB0cmllcyA8IDgwOyB0cmllcysrKSB7XG4gICAgY29uc3QgYXggPSByYW5kSW50KDIsIG1heEFicyk7XG4gICAgY29uc3QgYXkgPSByYW5kSW50KDIsIG1heEFicyk7XG4gICAgbGV0IHggPSBheDtcbiAgICBsZXQgeSA9IGF5O1xuICAgIGlmIChxdWFkcmFudCA9PT0gMikgeCA9IC1heDtcbiAgICBpZiAocXVhZHJhbnQgPT09IDMpIHsgeCA9IC1heDsgeSA9IC1heTsgfVxuICAgIGlmIChxdWFkcmFudCA9PT0gNCkgeSA9IC1heTtcbiAgICBpZiAoYXggPT09IGF5ICYmIHRyaWVzIDwgNDApIGNvbnRpbnVlOyAvLyBQcmVmZXIgbm9uLWRpYWdvbmFsIHBvaW50cyBzbyB4L3kgc3dhcHMgYXJlIGRpc3Rpbmd1aXNoYWJsZVxuICAgIGNvbnN0IHAgPSB7IHgsIHkgfTtcbiAgICBpZiAoIXVzZWQuaGFzKHBvaW50S2V5KHApKSkge1xuICAgICAgdXNlZC5hZGQocG9pbnRLZXkocCkpO1xuICAgICAgcmV0dXJuIHA7XG4gICAgfVxuICB9XG4gIGNvbnN0IGZhbGxiYWNrOiBSZWNvcmQ8MSB8IDIgfCAzIHwgNCwgR3JpZFBvaW50PiA9IHtcbiAgICAxOiB7IHg6IDQsIHk6IDMgfSxcbiAgICAyOiB7IHg6IC01LCB5OiAyIH0sXG4gICAgMzogeyB4OiAtMywgeTogLTYgfSxcbiAgICA0OiB7IHg6IDYsIHk6IC00IH0sXG4gIH07XG4gIHJldHVybiBmYWxsYmFja1txdWFkcmFudF07XG59XG5cbi8qKlxuICogQnVpbGRzIGEgY29tcGxldGUgMTItbWlzc2lvbiBHcmFkZSA2IHN1cnZleSBjYW1wYWlnbjpcbiAqIC0gUGhhc2UgMSAoTWlzc2lvbnMgMS00KTogUGxvdCBzaWduZWQgb3JkZXJlZCBwYWlycyBhY3Jvc3MgUXVhZHJhbnRzIEktSVZcbiAqIC0gUGhhc2UgMiAoTWlzc2lvbnMgNS04KTogUmVmbGVjdCBiZWFjb25zIGFjcm9zcyB4LWF4aXMgYW5kIHktYXhpc1xuICogLSBQaGFzZSAzIChNaXNzaW9ucyA5LTEyKTogUGxvdCBhdCBob3Jpem9udGFsL3ZlcnRpY2FsIGRpc3RhbmNlICYgTWVhc3VyZSBkaXN0YW5jZSBiZXR3ZWVuIGFsaWduZWQgYmVhY29uc1xuICovXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRDYW1wYWlnbk1pc3Npb25zKCk6IE1pc3Npb25bXSB7XG4gIGNvbnN0IG1pc3Npb25zOiBNaXNzaW9uW10gPSBbXTtcbiAgY29uc3QgdXNlZCA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuXG4gIC8vID09PSBQSEFTRSAxOiBPcmRlcmVkIFBhaXJzIGFjcm9zcyBhbGwgNCBRdWFkcmFudHMgPT09XG4gIGNvbnN0IHFPcmRlciA9IHNodWZmbGU8MSB8IDIgfCAzIHwgND4oWzEsIDIsIDMsIDRdKTtcbiAgcU9yZGVyLmZvckVhY2goKHEsIGlkeCkgPT4ge1xuICAgIGNvbnN0IHRhcmdldCA9IHBpY2tRdWFkcmFudFBvaW50KHEsIHVzZWQsIDcpO1xuICAgIGNvbnN0IGNvb3JkID0gZm10Q29vcmQodGFyZ2V0KTtcbiAgICBtaXNzaW9ucy5wdXNoKHtcbiAgICAgIGlkOiBgcDFfJHtpZHggKyAxfWAsXG4gICAgICBwaGFzZTogMSxcbiAgICAgIGtpbmQ6ICdwbG90JyxcbiAgICAgIHRhcmdldCxcbiAgICAgIHRhZzogJ1BMT1QnLFxuICAgICAgcHJvbXB0VGV4dDogYFBsb3Qgc3RhciBiZWFjb24gYXQgJHtjb29yZH1gLFxuICAgICAgcHJvbXB0SHRtbDogYFBsb3Qgc3RhciBiZWFjb24gYXQgPHNwYW4gY2xhc3M9XCJjb29yZC1oaVwiPiR7Y29vcmR9PC9zcGFuPmAsXG4gICAgfSk7XG4gIH0pO1xuXG4gIC8vID09PSBQSEFTRSAyOiBBeGlzIFJlZmxlY3Rpb25zIChNaXJyb3IgRGVmZW5zZSBTaGllbGRzKSA9PT1cbiAgY29uc3QgcmVmbFNwZWNzOiBBcnJheTx7IHE6IDEgfCAyIHwgMyB8IDQ7IGF4aXM6IFJlZmxlY3Rpb25BeGlzIH0+ID0gc2h1ZmZsZShbXG4gICAgeyBxOiAxIGFzIGNvbnN0LCBheGlzOiAneScgYXMgY29uc3QgfSxcbiAgICB7IHE6IDIgYXMgY29uc3QsIGF4aXM6ICd4JyBhcyBjb25zdCB9LFxuICAgIHsgcTogMyBhcyBjb25zdCwgYXhpczogJ3knIGFzIGNvbnN0IH0sXG4gICAgeyBxOiA0IGFzIGNvbnN0LCBheGlzOiAneCcgYXMgY29uc3QgfSxcbiAgXSk7XG4gIGNvbnN0IHVzZWRQaGFzZTIgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgcmVmbFNwZWNzLmZvckVhY2goKHNwZWMsIGlkeCkgPT4ge1xuICAgIGNvbnN0IGFuY2hvciA9IHBpY2tRdWFkcmFudFBvaW50KHNwZWMucSwgdXNlZFBoYXNlMiwgNyk7XG4gICAgY29uc3QgdGFyZ2V0OiBHcmlkUG9pbnQgPVxuICAgICAgc3BlYy5heGlzID09PSAneCdcbiAgICAgICAgPyB7IHg6IGFuY2hvci54LCB5OiAtYW5jaG9yLnkgfVxuICAgICAgICA6IHsgeDogLWFuY2hvci54LCB5OiBhbmNob3IueSB9O1xuICAgIHVzZWRQaGFzZTIuYWRkKHBvaW50S2V5KHRhcmdldCkpO1xuICAgIGNvbnN0IGFuY2hvclN0ciA9IGZtdENvb3JkKGFuY2hvcik7XG4gICAgY29uc3QgYXhpc0xhYmVsID0gc3BlYy5heGlzID09PSAneCcgPyAneC1heGlzJyA6ICd5LWF4aXMnO1xuICAgIG1pc3Npb25zLnB1c2goe1xuICAgICAgaWQ6IGBwMl8ke2lkeCArIDF9YCxcbiAgICAgIHBoYXNlOiAyLFxuICAgICAga2luZDogJ3JlZmxlY3QnLFxuICAgICAgYW5jaG9yLFxuICAgICAgdGFyZ2V0LFxuICAgICAgYXhpczogc3BlYy5heGlzLFxuICAgICAgdGFnOiAnTUlSUk9SJyxcbiAgICAgIHByb21wdFRleHQ6IGBSZWZsZWN0ICR7YW5jaG9yU3RyfSBhY3Jvc3MgdGhlICR7YXhpc0xhYmVsfSB0byBkZXBsb3kgTWlycm9yIFNoaWVsZGAsXG4gICAgICBwcm9tcHRIdG1sOiBgUmVmbGVjdCA8c3BhbiBjbGFzcz1cImNvb3JkLWhpXCI+JHthbmNob3JTdHJ9PC9zcGFuPiBhY3Jvc3MgdGhlIDxzcGFuIGNsYXNzPVwiYXhpcy1oaVwiPiR7YXhpc0xhYmVsfTwvc3Bhbj4gdG8gZGVwbG95IE1pcnJvciBTaGllbGRgLFxuICAgIH0pO1xuICB9KTtcblxuICAvLyA9PT0gUEhBU0UgMzogSG9yaXpvbnRhbCAmIFZlcnRpY2FsIEdyaWQgRGlzdGFuY2VzID09PVxuICAvLyBNaXNzaW9uIDk6IGRpc3RhbmNlX3Bsb3QgKGhvcml6b250YWwgY3Jvc3NpbmcgeS1heGlzKVxuICBtaXNzaW9ucy5wdXNoKGJ1aWxkRGlzdGFuY2VQbG90TWlzc2lvbigncDNfMScsIHRydWUpKTtcbiAgLy8gTWlzc2lvbiAxMDogZGlzdGFuY2VfbWVhc3VyZSAoaG9yaXpvbnRhbCBhY3Jvc3MgeS1heGlzKVxuICBtaXNzaW9ucy5wdXNoKGJ1aWxkRGlzdGFuY2VNZWFzdXJlTWlzc2lvbigncDNfMicsIHRydWUpKTtcbiAgLy8gTWlzc2lvbiAxMTogZGlzdGFuY2VfcGxvdCAodmVydGljYWwgY3Jvc3NpbmcgeC1heGlzKVxuICBtaXNzaW9ucy5wdXNoKGJ1aWxkRGlzdGFuY2VQbG90TWlzc2lvbigncDNfMycsIGZhbHNlKSk7XG4gIC8vIE1pc3Npb24gMTI6IGRpc3RhbmNlX21lYXN1cmUgKHZlcnRpY2FsIGFjcm9zcyB4LWF4aXMpXG4gIG1pc3Npb25zLnB1c2goYnVpbGREaXN0YW5jZU1lYXN1cmVNaXNzaW9uKCdwM180JywgZmFsc2UpKTtcblxuICByZXR1cm4gbWlzc2lvbnM7XG59XG5cbmZ1bmN0aW9uIGJ1aWxkRGlzdGFuY2VQbG90TWlzc2lvbihpZDogc3RyaW5nLCBob3Jpem9udGFsOiBib29sZWFuKTogTWlzc2lvbiB7XG4gIGNvbnN0IGRpcjogQ2FyZGluYWxEaXIgPSBob3Jpem9udGFsXG4gICAgPyBNYXRoLnJhbmRvbSgpIDwgMC41ID8gJ2xlZnQnIDogJ3JpZ2h0J1xuICAgIDogTWF0aC5yYW5kb20oKSA8IDAuNSA/ICd1cCcgOiAnZG93bic7XG5cbiAgbGV0IGFuY2hvcjogR3JpZFBvaW50O1xuICBsZXQgZGlzdDogbnVtYmVyO1xuICBsZXQgdGFyZ2V0OiBHcmlkUG9pbnQ7XG5cbiAgaWYgKGRpciA9PT0gJ2xlZnQnKSB7XG4gICAgY29uc3QgYXggPSByYW5kSW50KDEsIDUpO1xuICAgIGNvbnN0IGF5ID0gcmFuZEludCgtNiwgNikgfHwgMztcbiAgICBkaXN0ID0gcmFuZEludChheCArIDIsIE1hdGgubWluKGF4ICsgNiwgMTApKTtcbiAgICBhbmNob3IgPSB7IHg6IGF4LCB5OiBheSB9O1xuICAgIHRhcmdldCA9IHsgeDogYXggLSBkaXN0LCB5OiBheSB9O1xuICB9IGVsc2UgaWYgKGRpciA9PT0gJ3JpZ2h0Jykge1xuICAgIGNvbnN0IGF4ID0gcmFuZEludCgtNSwgLTEpO1xuICAgIGNvbnN0IGF5ID0gcmFuZEludCgtNiwgNikgfHwgLTM7XG4gICAgZGlzdCA9IHJhbmRJbnQoLWF4ICsgMiwgTWF0aC5taW4oLWF4ICsgNiwgMTApKTtcbiAgICBhbmNob3IgPSB7IHg6IGF4LCB5OiBheSB9O1xuICAgIHRhcmdldCA9IHsgeDogYXggKyBkaXN0LCB5OiBheSB9O1xuICB9IGVsc2UgaWYgKGRpciA9PT0gJ3VwJykge1xuICAgIGNvbnN0IGF4ID0gcmFuZEludCgtNiwgNikgfHwgLTQ7XG4gICAgY29uc3QgYXkgPSByYW5kSW50KC01LCAtMSk7XG4gICAgZGlzdCA9IHJhbmRJbnQoLWF5ICsgMiwgTWF0aC5taW4oLWF5ICsgNiwgMTApKTtcbiAgICBhbmNob3IgPSB7IHg6IGF4LCB5OiBheSB9O1xuICAgIHRhcmdldCA9IHsgeDogYXgsIHk6IGF5ICsgZGlzdCB9O1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IGF4ID0gcmFuZEludCgtNiwgNikgfHwgNDtcbiAgICBjb25zdCBheSA9IHJhbmRJbnQoMSwgNSk7XG4gICAgZGlzdCA9IHJhbmRJbnQoYXkgKyAyLCBNYXRoLm1pbihheSArIDYsIDEwKSk7XG4gICAgYW5jaG9yID0geyB4OiBheCwgeTogYXkgfTtcbiAgICB0YXJnZXQgPSB7IHg6IGF4LCB5OiBheSAtIGRpc3QgfTtcbiAgfVxuXG4gIC8vIENsYW1wIHNhZmVndWFyZFxuICB0YXJnZXQueCA9IE1hdGgubWF4KEdSSURfTUlOICsgMSwgTWF0aC5taW4oR1JJRF9NQVggLSAxLCB0YXJnZXQueCkpO1xuICB0YXJnZXQueSA9IE1hdGgubWF4KEdSSURfTUlOICsgMSwgTWF0aC5taW4oR1JJRF9NQVggLSAxLCB0YXJnZXQueSkpO1xuICBkaXN0ID0gTWF0aC5hYnModGFyZ2V0LnggLSBhbmNob3IueCkgKyBNYXRoLmFicyh0YXJnZXQueSAtIGFuY2hvci55KTtcblxuICBjb25zdCBkaXJVcHBlciA9IGRpci50b1VwcGVyQ2FzZSgpO1xuICBjb25zdCBhbmNob3JTdHIgPSBmbXRDb29yZChhbmNob3IpO1xuICByZXR1cm4ge1xuICAgIGlkLFxuICAgIHBoYXNlOiAzLFxuICAgIGtpbmQ6ICdkaXN0YW5jZV9wbG90JyxcbiAgICBhbmNob3IsXG4gICAgdGFyZ2V0LFxuICAgIGRpcmVjdGlvbjogZGlyLFxuICAgIGRpc3RhbmNlOiBkaXN0LFxuICAgIHRhZzogJ1JBTkdFJyxcbiAgICBwcm9tcHRUZXh0OiBgUGxvdCBhIGJlYWNvbiAke2Rpc3R9IHVuaXRzICR7ZGlyVXBwZXJ9IG9mICR7YW5jaG9yU3RyfWAsXG4gICAgcHJvbXB0SHRtbDogYFBsb3QgYSBiZWFjb24gPHNwYW4gY2xhc3M9XCJjb29yZC1oaVwiPiR7ZGlzdH0gdW5pdHMgJHtkaXJVcHBlcn08L3NwYW4+IG9mIDxzcGFuIGNsYXNzPVwiY29vcmQtaGlcIj4ke2FuY2hvclN0cn08L3NwYW4+YCxcbiAgfTtcbn1cblxuZnVuY3Rpb24gYnVpbGREaXN0YW5jZU1lYXN1cmVNaXNzaW9uKGlkOiBzdHJpbmcsIGhvcml6b250YWw6IGJvb2xlYW4pOiBNaXNzaW9uIHtcbiAgbGV0IGE6IEdyaWRQb2ludDtcbiAgbGV0IGI6IEdyaWRQb2ludDtcbiAgbGV0IGRpc3Q6IG51bWJlcjtcbiAgbGV0IGNvbW1vbkRpc3RyYWN0b3I6IG51bWJlcjtcblxuICBpZiAoaG9yaXpvbnRhbCkge1xuICAgIGNvbnN0IHkgPSByYW5kSW50KC02LCA2KSB8fCA0O1xuICAgIGNvbnN0IHgxID0gLXJhbmRJbnQoMiwgNik7XG4gICAgY29uc3QgeDIgPSByYW5kSW50KDIsIDYpO1xuICAgIGEgPSB7IHg6IHgxLCB5IH07XG4gICAgYiA9IHsgeDogeDIsIHkgfTtcbiAgICBkaXN0ID0gTWF0aC5hYnMoeDIgLSB4MSk7XG4gICAgY29tbW9uRGlzdHJhY3RvciA9IE1hdGgubWF4KDEsIE1hdGguYWJzKE1hdGguYWJzKHgyKSAtIE1hdGguYWJzKHgxKSkpO1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IHggPSByYW5kSW50KC02LCA2KSB8fCAtMztcbiAgICBjb25zdCB5MSA9IC1yYW5kSW50KDIsIDYpO1xuICAgIGNvbnN0IHkyID0gcmFuZEludCgyLCA2KTtcbiAgICBhID0geyB4LCB5OiB5MSB9O1xuICAgIGIgPSB7IHgsIHk6IHkyIH07XG4gICAgZGlzdCA9IE1hdGguYWJzKHkyIC0geTEpO1xuICAgIGNvbW1vbkRpc3RyYWN0b3IgPSBNYXRoLm1heCgxLCBNYXRoLmFicyhNYXRoLmFicyh5MikgLSBNYXRoLmFicyh5MSkpKTtcbiAgfVxuXG4gIGNvbnN0IGNob2ljZVNldCA9IG5ldyBTZXQ8bnVtYmVyPihbZGlzdF0pO1xuICBpZiAoY29tbW9uRGlzdHJhY3RvciAhPT0gZGlzdCAmJiBjb21tb25EaXN0cmFjdG9yID4gMCkge1xuICAgIGNob2ljZVNldC5hZGQoY29tbW9uRGlzdHJhY3Rvcik7XG4gIH1cbiAgY29uc3Qgb2Zmc2V0cyA9IHNodWZmbGUoWy0yLCAtMSwgMSwgMiwgMywgLTNdKTtcbiAgZm9yIChjb25zdCBvZmYgb2Ygb2Zmc2V0cykge1xuICAgIGlmIChjaG9pY2VTZXQuc2l6ZSA+PSA0KSBicmVhaztcbiAgICBjb25zdCBjYW5kID0gZGlzdCArIG9mZjtcbiAgICBpZiAoY2FuZCA+PSAxICYmIGNhbmQgPD0gMTYpIHtcbiAgICAgIGNob2ljZVNldC5hZGQoY2FuZCk7XG4gICAgfVxuICB9XG4gIGNvbnN0IGNob2ljZXMgPSBBcnJheS5mcm9tKGNob2ljZVNldCkuc29ydCgodSwgdikgPT4gdSAtIHYpO1xuXG4gIHJldHVybiB7XG4gICAgaWQsXG4gICAgcGhhc2U6IDMsXG4gICAga2luZDogJ2Rpc3RhbmNlX21lYXN1cmUnLFxuICAgIGFuY2hvcjogYSxcbiAgICBzZWNvbmRCZWFjb246IGIsXG4gICAgZGlzdGFuY2U6IGRpc3QsXG4gICAgY2hvaWNlcyxcbiAgICB0YWc6ICdNRUFTVVJFJyxcbiAgICBwcm9tcHRUZXh0OiBgV2hhdCBpcyB0aGUgZGlzdGFuY2UgYmV0d2VlbiAke2ZtdENvb3JkKGEpfSBhbmQgJHtmbXRDb29yZChiKX0/YCxcbiAgICBwcm9tcHRIdG1sOiBgRGlzdGFuY2UgYmV0d2VlbiA8c3BhbiBjbGFzcz1cImNvb3JkLWhpXCI+JHtmbXRDb29yZChhKX08L3NwYW4+IGFuZCA8c3BhbiBjbGFzcz1cImNvb3JkLWhpXCI+JHtmbXRDb29yZChiKX08L3NwYW4+P2AsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZENvbWV0TWlzc2lvbihjb21ldEluZGV4OiBudW1iZXIsIGF2b2lkOiBHcmlkUG9pbnRbXSk6IE1pc3Npb24ge1xuICBjb25zdCB1c2VkID0gbmV3IFNldChhdm9pZC5tYXAocG9pbnRLZXkpKTtcbiAgY29uc3QgcSA9ICgoY29tZXRJbmRleCAlIDQpICsgMSkgYXMgMSB8IDIgfCAzIHwgNDtcbiAgY29uc3QgdGFyZ2V0ID0gcGlja1F1YWRyYW50UG9pbnQocSwgdXNlZCwgNyk7XG4gIGNvbnN0IGNvb3JkID0gZm10Q29vcmQodGFyZ2V0KTtcbiAgcmV0dXJuIHtcbiAgICBpZDogYGNvbWV0XyR7Y29tZXRJbmRleCArIDF9YCxcbiAgICBwaGFzZTogMSxcbiAgICBraW5kOiAnY29tZXQnLFxuICAgIHRhcmdldCxcbiAgICB0aW1lTGltaXQ6IDEyLFxuICAgIHRhZzogJ0NPTUVUIEZMWUJZJyxcbiAgICBwcm9tcHRUZXh0OiBgQ09NRVQgRkxZQlkhIFBsb3QgJHtjb29yZH0gYmVmb3JlIGl0IHZhbmlzaGVzIWAsXG4gICAgcHJvbXB0SHRtbDogYENPTUVUIEZMWUJZISBJbnRlcmNlcHQgYXQgPHNwYW4gY2xhc3M9XCJjb29yZC1oaVwiPiR7Y29vcmR9PC9zcGFuPiBiZWZvcmUgaXQgdmFuaXNoZXMhYCxcbiAgfTtcbn1cblxuLyoqXG4gKiBHZW5lcmF0ZXMgZnJpZW5kbHksIG1hdGhlbWF0aWNhbGx5IGFjY3VyYXRlIEdyYWRlIDYgZmVlZGJhY2sgd2hlbiBhIHBsYXllciBwbG90cyBhbiBpbmNvcnJlY3QgcG9pbnQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhbmFseXplUGxvdE1pc3Rha2UobWlzc2lvbjogTWlzc2lvbiwgY2xpY2tlZDogR3JpZFBvaW50KTogc3RyaW5nIHtcbiAgY29uc3QgdGFyZ2V0ID0gbWlzc2lvbi50YXJnZXQ7XG4gIGlmICghdGFyZ2V0KSByZXR1cm4gJ0NoZWNrIHlvdXIgY29vcmRpbmF0ZXMgYW5kIHRyeSBhZ2FpbiEnO1xuXG4gIC8vIDEuIFJlZmxlY3Rpb24tc3BlY2lmaWMgc2lnbi1mbGlwIGRpYWdub3N0aWNzXG4gIGlmIChtaXNzaW9uLmtpbmQgPT09ICdyZWZsZWN0JyAmJiBtaXNzaW9uLmFuY2hvciAmJiBtaXNzaW9uLmF4aXMpIHtcbiAgICBjb25zdCBhID0gbWlzc2lvbi5hbmNob3I7XG4gICAgaWYgKG1pc3Npb24uYXhpcyA9PT0gJ3knKSB7XG4gICAgICBpZiAoY2xpY2tlZC54ID09PSBhLnggJiYgY2xpY2tlZC55ID09PSAtYS55KSB7XG4gICAgICAgIHJldHVybiAnQ2hlY2sgeW91ciBzaWduISBSZWZsZWN0aW5nIGFjcm9zcyB0aGUgeS1heGlzIGZsaXBzIHggLT4gKC14LCB5KSwgbm90IHkuJztcbiAgICAgIH1cbiAgICAgIGlmIChjbGlja2VkLnggPT09IC1hLnggJiYgY2xpY2tlZC55ID09PSAtYS55KSB7XG4gICAgICAgIHJldHVybiAnQ2FyZWZ1bCEgUmVmbGVjdGluZyBhY3Jvc3MgdGhlIHktYXhpcyBmbGlwcyBvbmx5IHggXHUyMDE0IGtlZXAgeSB0aGUgc2FtZS4nO1xuICAgICAgfVxuICAgICAgaWYgKGNsaWNrZWQueCA9PT0gYS54ICYmIGNsaWNrZWQueSA9PT0gYS55KSB7XG4gICAgICAgIHJldHVybiBgVGhhdCdzIHRoZSBvcmlnaW5hbCBiZWFjb24hIE1pcnJvciBpdCB0byB0aGUgb3Bwb3NpdGUgc2lkZSBvZiB0aGUgeS1heGlzLmA7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChjbGlja2VkLnggPT09IC1hLnggJiYgY2xpY2tlZC55ID09PSBhLnkpIHtcbiAgICAgICAgcmV0dXJuICdDaGVjayB5b3VyIHNpZ24hIFJlZmxlY3RpbmcgYWNyb3NzIHRoZSB4LWF4aXMgZmxpcHMgeSAtPiAoeCwgLXkpLCBub3QgeC4nO1xuICAgICAgfVxuICAgICAgaWYgKGNsaWNrZWQueCA9PT0gLWEueCAmJiBjbGlja2VkLnkgPT09IC1hLnkpIHtcbiAgICAgICAgcmV0dXJuICdDYXJlZnVsISBSZWZsZWN0aW5nIGFjcm9zcyB0aGUgeC1heGlzIGZsaXBzIG9ubHkgeSBcdTIwMTQga2VlcCB4IHRoZSBzYW1lLic7XG4gICAgICB9XG4gICAgICBpZiAoY2xpY2tlZC54ID09PSBhLnggJiYgY2xpY2tlZC55ID09PSBhLnkpIHtcbiAgICAgICAgcmV0dXJuIGBUaGF0J3MgdGhlIG9yaWdpbmFsIGJlYWNvbiEgTWlycm9yIGl0IHRvIHRoZSBvcHBvc2l0ZSBzaWRlIG9mIHRoZSB4LWF4aXMuYDtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICAvLyAyLiBTd2FwcGVkIHggYW5kIHkgY29vcmRpbmF0ZXNcbiAgaWYgKGNsaWNrZWQueCA9PT0gdGFyZ2V0LnkgJiYgY2xpY2tlZC55ID09PSB0YXJnZXQueCAmJiB0YXJnZXQueCAhPT0gdGFyZ2V0LnkpIHtcbiAgICByZXR1cm4gYFdhdGNoIHRoZSBvcmRlciEgKHgsIHkpIG1lYW5zIGhvcml6b250YWwgeCA9ICR7dGFyZ2V0Lnh9IGZpcnN0LCB0aGVuIHZlcnRpY2FsIHkgPSAke3RhcmdldC55fS5gO1xuICB9XG5cbiAgLy8gMy4gRGlzdGFuY2UtcGxvdCBkaXJlY3Rpb24gbWlzdGFrZVxuICBpZiAobWlzc2lvbi5raW5kID09PSAnZGlzdGFuY2VfcGxvdCcgJiYgbWlzc2lvbi5hbmNob3IgJiYgbWlzc2lvbi5kaXJlY3Rpb24gJiYgbWlzc2lvbi5kaXN0YW5jZSkge1xuICAgIGNvbnN0IGEgPSBtaXNzaW9uLmFuY2hvcjtcbiAgICBpZiAobWlzc2lvbi5kaXJlY3Rpb24gPT09ICdsZWZ0JyB8fCBtaXNzaW9uLmRpcmVjdGlvbiA9PT0gJ3JpZ2h0Jykge1xuICAgICAgaWYgKGNsaWNrZWQueSAhPT0gYS55KSB7XG4gICAgICAgIHJldHVybiBgU3RheSBhbGlnbmVkIGhvcml6b250YWxseSBvbiB5ID0gJHthLnl9LCB0aGVuIG1vdmUgJHttaXNzaW9uLmRpc3RhbmNlfSB1bml0cyAke21pc3Npb24uZGlyZWN0aW9ufS5gO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGBDb3VudCAke21pc3Npb24uZGlzdGFuY2V9IGdyaWQgc3RlcHMgJHttaXNzaW9uLmRpcmVjdGlvbn0gZnJvbSB4ID0gJHthLnh9IChyZW1lbWJlciB0byBjb3VudCBhY3Jvc3MgMCEpLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGlmIChjbGlja2VkLnggIT09IGEueCkge1xuICAgICAgICByZXR1cm4gYFN0YXkgYWxpZ25lZCB2ZXJ0aWNhbGx5IG9uIHggPSAke2EueH0sIHRoZW4gbW92ZSAke21pc3Npb24uZGlzdGFuY2V9IHVuaXRzICR7bWlzc2lvbi5kaXJlY3Rpb259LmA7XG4gICAgICB9XG4gICAgICByZXR1cm4gYENvdW50ICR7bWlzc2lvbi5kaXN0YW5jZX0gZ3JpZCBzdGVwcyAke21pc3Npb24uZGlyZWN0aW9ufSBmcm9tIHkgPSAke2EueX0gKHJlbWVtYmVyIHRvIGNvdW50IGFjcm9zcyAwISkuYDtcbiAgICB9XG4gIH1cblxuICAvLyA0LiBSaWdodCBtYWduaXR1ZGUsIHdyb25nIHNpZ25cbiAgaWYgKE1hdGguYWJzKGNsaWNrZWQueCkgPT09IE1hdGguYWJzKHRhcmdldC54KSAmJiBNYXRoLmFicyhjbGlja2VkLnkpID09PSBNYXRoLmFicyh0YXJnZXQueSkpIHtcbiAgICBpZiAoY2xpY2tlZC54ICE9PSB0YXJnZXQueCAmJiBjbGlja2VkLnkgPT09IHRhcmdldC55KSB7XG4gICAgICByZXR1cm4gYENsb3NlISBZb3VyIHktdmFsdWUgaXMgcmlnaHQsIGJ1dCBjaGVjayB0aGUgc2lnbiBvZiB4ICgke3RhcmdldC54IDwgMCA/ICduZWdhdGl2ZSBpcyBsZWZ0JyA6ICdwb3NpdGl2ZSBpcyByaWdodCd9KS5gO1xuICAgIH1cbiAgICBpZiAoY2xpY2tlZC55ICE9PSB0YXJnZXQueSAmJiBjbGlja2VkLnggPT09IHRhcmdldC54KSB7XG4gICAgICByZXR1cm4gYENsb3NlISBZb3VyIHgtdmFsdWUgaXMgcmlnaHQsIGJ1dCBjaGVjayB0aGUgc2lnbiBvZiB5ICgke3RhcmdldC55IDwgMCA/ICduZWdhdGl2ZSBpcyBkb3duJyA6ICdwb3NpdGl2ZSBpcyB1cCd9KS5gO1xuICAgIH1cbiAgICByZXR1cm4gYENoZWNrIGJvdGggc2lnbnMhIFRhcmdldCAke2ZtdENvb3JkKHRhcmdldCl9IGxpZXMgaW4gJHtxdWFkcmFudE9mKHRhcmdldCl9LmA7XG4gIH1cblxuICAvLyA1LiBHZW5lcmFsIHF1YWRyYW50IGd1aWRhbmNlXG4gIGlmIChtaXNzaW9uLmtpbmQgPT09ICdyZWZsZWN0JyAmJiBtaXNzaW9uLmF4aXMpIHtcbiAgICBjb25zdCBydWxlID0gbWlzc2lvbi5heGlzID09PSAneScgPyAnZmxpcCB4LCBrZWVwIHknIDogJ2tlZXAgeCwgZmxpcCB5JztcbiAgICByZXR1cm4gYFNoaWVsZCBub2RlIG1pc3BsYWNlZCBhdCAke2ZtdENvb3JkKGNsaWNrZWQpfSEgRm9yIHRoZSAke21pc3Npb24uYXhpc30tYXhpcywgJHtydWxlfS5gO1xuICB9XG5cbiAgcmV0dXJuIGBOb2RlIG1pc3NlZCBhdCAke2ZtdENvb3JkKGNsaWNrZWQpfSBcdTIwMTQgYWltIGZvciAke3F1YWRyYW50T2YodGFyZ2V0KX0uYDtcbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFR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Q0FBQyxXQUFXLEdBQUcsUUFBUSxJQUFJLEVBQUUsWUFBWSxLQUFNLENBQUM7QUFFMUUsVUFBTSxZQUFZLFNBQVMsZUFBZSxnQkFBZ0I7QUFDMUQsVUFBTSxPQUFPLElBQUksZUFBQUMsUUFBTyxLQUFLO0FBQUEsTUFDM0IsTUFBTSxlQUFBQSxRQUFPO0FBQUEsTUFDYixRQUFRO0FBQUEsTUFDUixPQUFPLE9BQU87QUFBQSxNQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2YsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixZQUFZLGVBQUFBLFFBQU8sTUFBTTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFdBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUN2RCxVQUFFLGVBQWU7QUFBQSxNQUNuQixDQUFDO0FBQUEsSUFDSCxDQUFDO0FBR0QsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLE1BQU0saUJBQWlCO0FBQUEsTUFDaEM7QUFBQSxNQUNBLElBQUksU0FBaUI7QUFDbkIsY0FBTSxRQUFRLEtBQUssSUFBSSxHQUFHLEtBQUssTUFBTSxVQUFVLEVBQUUsQ0FBQztBQUNsRCxjQUFNLEtBQUssVUFBVTtBQUNyQixpQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsZ0JBQU0sZUFBZSxFQUFFO0FBQUEsUUFDekI7QUFBQSxNQUNGO0FBQUEsTUFDQSxRQUFRO0FBQ04sY0FBTSxVQUFVLElBQUk7QUFBQSxNQUN0QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGNBQU0sVUFBVSxLQUFLO0FBQUEsTUFDdkI7QUFBQSxNQUNBLGNBQWM7QUFDWixjQUFNLFlBQVk7QUFBQSxNQUNwQjtBQUFBLE1BQ0EsVUFBVSxHQUFXLEdBQVc7QUFDOUIsZUFBTyxNQUFNLFVBQVUsR0FBRyxDQUFDO0FBQUEsTUFDN0I7QUFBQSxNQUNBLGVBQWUsS0FBYTtBQUMxQixlQUFPLE1BQU0sZUFBZSxHQUFHO0FBQUEsTUFDakM7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssS0FBSzsiLAogICJuYW1lcyI6IFsiaW1wb3J0X3BoYXNlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
