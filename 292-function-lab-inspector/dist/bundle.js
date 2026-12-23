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

  // ../tmp/pf-build-phaser-shim-zV5Shn/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-zV5Shn/phaser-global-shim.cjs"(exports, module) {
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
  var LabAudio = class {
    mgr;
    bgmLoaded = false;
    lastScanSoundMs = 0;
    lastAlertSoundMs = 0;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "function_lab_muted"
      });
    }
    async preload() {
      try {
        const res = await this.mgr.load({ bgm: "assets/audio/lab_bgm.mp3" });
        this.bgmLoaded = res.loaded.includes("bgm");
      } catch {
        this.bgmLoaded = false;
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (this.bgmLoaded) {
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 450 });
      }
    }
    toggleMute() {
      this.mgr.unlock();
      const next = this.mgr.toggleMute();
      if (!next && this.bgmLoaded) {
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 250 });
      }
      return next;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    getCtxAndOut() {
      if (this.mgr.isMuted()) return null;
      const ctx = this.mgr.context;
      const out = this.mgr.sfxGain;
      if (!ctx || !out || ctx.state !== "running") return null;
      return { ctx, out };
    }
    playScannerMove(isAlert) {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const nowMs = performance.now();
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      if (isAlert) {
        if (nowMs - this.lastAlertSoundMs < 220) return;
        this.lastAlertSoundMs = nowMs;
        const osc2 = ctx.createOscillator();
        const g2 = ctx.createGain();
        osc2.type = "triangle";
        osc2.frequency.setValueAtTime(880, t);
        osc2.frequency.exponentialRampToValueAtTime(1180, t + 0.08);
        g2.gain.setValueAtTime(1e-3, t);
        g2.gain.linearRampToValueAtTime(0.18, t + 0.015);
        g2.gain.exponentialRampToValueAtTime(1e-3, t + 0.13);
        osc2.connect(g2).connect(out);
        osc2.start(t);
        osc2.stop(t + 0.14);
        return;
      }
      if (nowMs - this.lastScanSoundMs < 95) return;
      this.lastScanSoundMs = nowMs;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240 + Math.random() * 55, t);
      osc.frequency.exponentialRampToValueAtTime(320, t + 0.06);
      g.gain.setValueAtTime(1e-3, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.01);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.075);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.08);
    }
    playStamp(isFunction) {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(isFunction ? 190 : 150, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.14);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = "square";
      click.frequency.setValueAtTime(isFunction ? 620 : 420, t);
      click.frequency.exponentialRampToValueAtTime(220, t + 0.035);
      cg.gain.setValueAtTime(0.12, t);
      cg.gain.exponentialRampToValueAtTime(1e-3, t + 0.04);
      click.connect(cg).connect(out);
      click.start(t);
      click.stop(t + 0.045);
    }
    playPass(streak) {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const semitoneBoost = Math.min(streak, 8) * 0.5;
      const mult = Math.pow(2, semitoneBoost / 12);
      const notes = [523.25 * mult, 659.25 * mult, 783.99 * mult];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        const start = t + idx * 0.055;
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(1e-3, start);
        g.gain.linearRampToValueAtTime(0.2, start + 0.015);
        g.gain.exponentialRampToValueAtTime(1e-3, start + 0.22);
        osc.connect(g).connect(out);
        osc.start(start);
        osc.stop(start + 0.24);
      });
    }
    playAlarm() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      for (let i = 0; i < 2; i++) {
        const start = t + i * 0.16;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220 - i * 35, start);
        osc.frequency.linearRampToValueAtTime(145 - i * 25, start + 0.13);
        g.gain.setValueAtTime(1e-3, start);
        g.gain.linearRampToValueAtTime(0.22, start + 0.015);
        g.gain.exponentialRampToValueAtTime(1e-3, start + 0.14);
        osc.connect(g).connect(out);
        osc.start(start);
        osc.stop(start + 0.15);
      }
    }
    playGlitch() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(940, t);
      osc.frequency.setValueAtTime(280, t + 0.03);
      osc.frequency.setValueAtTime(1260, t + 0.06);
      osc.frequency.setValueAtTime(410, t + 0.09);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.13);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.14);
    }
    playConveyor() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(110, t);
      osc.frequency.linearRampToValueAtTime(165, t + 0.18);
      osc.frequency.linearRampToValueAtTime(125, t + 0.3);
      g.gain.setValueAtTime(1e-3, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.05);
      g.gain.exponentialRampToValueAtTime(1e-3, t + 0.32);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.33);
    }
    playUpgrade() {
      const audio = this.getCtxAndOut();
      if (!audio) return;
      const { ctx, out } = audio;
      const t = ctx.currentTime;
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        const start = t + idx * 0.065;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(f, start);
        g.gain.setValueAtTime(1e-3, start);
        g.gain.linearRampToValueAtTime(0.22, start + 0.015);
        g.gain.exponentialRampToValueAtTime(1e-3, start + 0.25);
        osc.connect(g).connect(out);
        osc.start(start);
        osc.stop(start + 0.26);
      });
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/puzzleGenerator.ts
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function shuffle(arr) {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function makeSerial(id, mode) {
    const prefix = mode === "graph" ? "OSC" : mode === "mapping" ? "MAP" : "TBL";
    const suffix = String.fromCharCode(65 + id * 7 % 26);
    return `${prefix}-${String(id).padStart(2, "0")}${suffix}`;
  }
  function getGraphIntersections(graph, xVal) {
    const hits = [];
    if (graph.kind === "points") {
      const tol = 0.34;
      for (const pt of graph.points) {
        if (Math.abs(pt.x - xVal) <= tol) {
          hits.push({ x: pt.x, y: pt.y });
        }
      }
      return hits;
    }
    for (const poly of graph.polylines) {
      for (let i = 0; i < poly.length - 1; i++) {
        const a = poly[i];
        const b = poly[i + 1];
        const dx = b.x - a.x;
        if (Math.abs(dx) < 1e-4) {
          if (Math.abs(a.x - xVal) <= 0.14) {
            const yLow = Math.min(a.y, b.y);
            const yHigh = Math.max(a.y, b.y);
            hits.push({ x: xVal, y: yLow + (yHigh - yLow) * 0.25 });
            hits.push({ x: xVal, y: yLow + (yHigh - yLow) * 0.75 });
          }
          continue;
        }
        const minX = Math.min(a.x, b.x);
        const maxX = Math.max(a.x, b.x);
        if (xVal >= minX && xVal <= maxX) {
          const t = (xVal - a.x) / dx;
          if (t >= 0 && t <= 1) {
            const y = a.y + t * (b.y - a.y);
            if (!hits.some((h) => Math.abs(h.y - y) < 0.28)) {
              hits.push({ x: xVal, y });
            }
          }
        }
      }
    }
    return hits;
  }
  function generateGraphUnit(id, isFunction, difficulty) {
    const useCurve = difficulty >= 1 ? Math.random() < 0.56 : Math.random() < 0.45;
    if (!useCurve) {
      const xPool = shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4]);
      const yPool = [-3, -2, -1, 0, 1, 2, 3];
      const count = 5;
      if (isFunction) {
        const xs = xPool.slice(0, count).sort((a, b) => a - b);
        const sharedY = pick(yPool);
        const points = xs.map((x, idx) => ({
          x,
          y: idx === 1 || idx === 3 ? sharedY : pick(yPool)
        }));
        return {
          graph: {
            kind: "points",
            points,
            polylines: [],
            subtitle: "DISCRETE SIGNAL PLOT"
          },
          reason: "Every x-value has at most 1 plotted point \u2014 valid Function!"
        };
      } else {
        const conflictX = pick([-3, -2, -1, 0, 1, 2, 3]);
        const y1 = pick([-3, -2, -1]);
        const y2 = pick([1, 2, 3]);
        const otherXs = xPool.filter((x) => x !== conflictX).slice(0, count - 2);
        const points = [
          { x: conflictX, y: y1 },
          { x: conflictX, y: y2 },
          ...otherXs.map((x) => ({ x, y: pick(yPool) }))
        ];
        return {
          graph: {
            kind: "points",
            points,
            polylines: [],
            conflictX,
            subtitle: "DISCRETE SIGNAL PLOT"
          },
          reason: `Vertical line hit 2 points at x = ${conflictX}!`
        };
      }
    }
    if (isFunction) {
      const variant = randInt(0, 4);
      const poly = [];
      const steps = 64;
      if (variant === 0) {
        const m = pick([-0.65, -0.45, 0.45, 0.65]);
        const b = randInt(-1, 1);
        for (let i = 0; i <= steps; i++) {
          const x = -4.4 + 8.8 * i / steps;
          const y = m * x + b;
          if (Math.abs(y) <= 3.5) poly.push({ x, y });
        }
      } else if (variant === 1) {
        const sign = Math.random() < 0.5 ? 1 : -1;
        const shiftX = pick([-1, 0, 1]);
        const shiftY = sign > 0 ? -2.4 : 2.4;
        for (let i = 0; i <= steps; i++) {
          const x = -4.4 + 8.8 * i / steps;
          const y = sign * 0.26 * (x - shiftX) * (x - shiftX) + shiftY;
          if (Math.abs(y) <= 3.5) poly.push({ x, y });
        }
      } else if (variant === 2) {
        const amp = pick([1.8, 2.3]);
        const freq = pick([0.75, 0.95]);
        const phase = pick([0, 1.2]);
        for (let i = 0; i <= steps; i++) {
          const x = -4.4 + 8.8 * i / steps;
          poly.push({ x, y: amp * Math.sin(freq * x + phase) });
        }
      } else if (variant === 3) {
        const sign = Math.random() < 0.5 ? 1 : -1;
        const h = pick([-1, 0, 1]);
        const k = sign > 0 ? -2.2 : 2.2;
        for (let i = 0; i <= steps; i++) {
          const x = -4.4 + 8.8 * i / steps;
          const y = sign * 0.85 * Math.abs(x - h) + k;
          if (Math.abs(y) <= 3.5) poly.push({ x, y });
        }
      } else {
        const sign = Math.random() < 0.5 ? 1 : -1;
        for (let i = 0; i <= steps; i++) {
          const x = -4.2 + 8.4 * i / steps;
          const y = sign * (0.065 * x * x * x - 0.55 * x);
          if (Math.abs(y) <= 3.5) poly.push({ x, y });
        }
      }
      return {
        graph: {
          kind: "curve",
          points: [],
          polylines: [poly],
          subtitle: "CONTINUOUS WAVEFORM"
        },
        reason: "Every vertical line crosses the curve at most once \u2014 valid Function!"
      };
    } else {
      const variant = randInt(0, 3);
      const poly = [];
      const steps = 68;
      let conflictX = 0;
      if (variant === 0) {
        const openRight = Math.random() < 0.5;
        const shiftX = openRight ? -2.8 : 2.8;
        conflictX = openRight ? 0 : 0;
        for (let i = 0; i <= steps; i++) {
          const y = -3.1 + 6.2 * i / steps;
          const x = (openRight ? 0.52 : -0.52) * y * y + shiftX;
          if (Math.abs(x) <= 4.5) poly.push({ x, y });
        }
      } else if (variant === 1) {
        const cx = pick([-1, 0, 1]);
        const rx = pick([2.4, 2.8]);
        const ry = pick([2.2, 2.6]);
        conflictX = cx;
        for (let i = 0; i <= steps; i++) {
          const theta = Math.PI * 2 * i / steps;
          poly.push({ x: cx + rx * Math.cos(theta), y: ry * Math.sin(theta) });
        }
      } else if (variant === 2) {
        conflictX = 0;
        for (let i = 0; i <= steps; i++) {
          const y = -3.2 + 6.4 * i / steps;
          const x = 2.6 * Math.sin(1.25 * y);
          poly.push({ x, y });
        }
      } else {
        conflictX = pick([-2, -1, 1, 2]);
        poly.push({ x: conflictX, y: -3 }, { x: conflictX, y: 3 });
      }
      return {
        graph: {
          kind: "curve",
          points: [],
          polylines: [poly],
          conflictX,
          subtitle: "CONTINUOUS WAVEFORM"
        },
        reason: `Vertical line crosses the curve multiple times at x = ${conflictX}!`
      };
    }
  }
  function generateMappingUnit(isFunction) {
    const inputCount = randInt(3, 4);
    const outputCount = randInt(3, 4);
    const inputPool = shuffle([-4, -2, -1, 0, 1, 2, 3, 5, 6, 8]);
    const outputPool = shuffle([-5, -3, 0, 2, 4, 7, 9, 10, 12]);
    const inputs = inputPool.slice(0, inputCount).sort((a, b) => a - b);
    const outputs = outputPool.slice(0, outputCount).sort((a, b) => a - b);
    if (isFunction) {
      const wires = [];
      const targetOrder = shuffle(outputs.map((_, idx) => idx));
      for (let i = 0; i < inputCount; i++) {
        const toIdx = i < targetOrder.length ? targetOrder[i] : randInt(0, outputCount - 1);
        wires.push({ fromIdx: i, toIdx });
      }
      return {
        mapping: { inputs, outputs, wires },
        reason: "Every domain node fires exactly 1 output wire \u2014 valid Function!"
      };
    } else {
      const conflictInputIdx = randInt(0, inputCount - 1);
      const outIndices = shuffle(outputs.map((_, idx) => idx));
      const forkOut1 = outIndices[0];
      const forkOut2 = outIndices[1];
      const wires = [];
      for (let i = 0; i < inputCount; i++) {
        if (i === conflictInputIdx) {
          wires.push({ fromIdx: i, toIdx: forkOut1 });
          wires.push({ fromIdx: i, toIdx: forkOut2 });
        } else {
          wires.push({ fromIdx: i, toIdx: randInt(0, outputCount - 1) });
        }
      }
      return {
        mapping: { inputs, outputs, wires, conflictInputIdx },
        reason: `Input ${inputs[conflictInputIdx]} forked to two outputs (${outputs[forkOut1]} and ${outputs[forkOut2]})!`
      };
    }
  }
  function generateTableUnit(isFunction) {
    const rowCount = 5;
    const xPool = shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]);
    const yPool = [-6, -4, -2, -1, 0, 1, 3, 5, 7, 9];
    if (isFunction) {
      const xs = xPool.slice(0, rowCount);
      const repeatedY = pick(yPool);
      const rows = xs.map((x, idx) => ({
        x,
        y: idx === 1 || idx === 3 ? repeatedY : pick(yPool)
      }));
      return {
        table: { rows },
        reason: "Every input x appears once with a single output \u2014 valid Function!"
      };
    } else {
      const conflictX = xPool[0];
      const yChoices = shuffle(yPool);
      const y1 = yChoices[0];
      const y2 = yChoices[1];
      const others = xPool.slice(1, rowCount - 1).map((x) => ({ x, y: pick(yPool) }));
      const rawRows = [{ x: conflictX, y: y1 }, { x: conflictX, y: y2 }, ...others];
      const rows = shuffle(rawRows);
      const indices = [];
      rows.forEach((r, idx) => {
        if (r.x === conflictX) indices.push(idx);
      });
      return {
        table: {
          rows,
          conflictX,
          conflictRowIndices: [indices[0], indices[1]]
        },
        reason: `Input x = ${conflictX} mapped to two outputs (${y1} and ${y2})!`
      };
    }
  }
  var PuzzleGenerator = class {
    nextId = 1;
    lastMode = null;
    reset() {
      this.nextId = 1;
      this.lastMode = null;
    }
    nextUnit(streak) {
      const id = this.nextId++;
      let mode;
      if (id === 1) {
        mode = "graph";
      } else if (id === 2) {
        mode = "mapping";
      } else if (id === 3) {
        mode = "table";
      } else {
        const modes = ["graph", "mapping", "table"];
        const candidates = modes.filter((m) => m !== this.lastMode || Math.random() < 0.25);
        mode = pick(candidates);
      }
      this.lastMode = mode;
      const isFunction = Math.random() < 0.5;
      const difficulty = Math.floor(streak / 3);
      const glitchy = id >= 3 && Math.random() < Math.min(0.4, 0.22 + difficulty * 0.05);
      const timeLimit = Math.max(9.5, 16.5 - streak * 0.45);
      const serial = makeSerial(id, mode);
      if (mode === "graph") {
        const { graph, reason } = generateGraphUnit(id, isFunction, difficulty);
        return { id, serial, mode, isFunction, reason, glitchy, graph, timeLimit };
      } else if (mode === "mapping") {
        const { mapping, reason } = generateMappingUnit(isFunction);
        return { id, serial, mode, isFunction, reason, glitchy, mapping, timeLimit };
      } else {
        const { table, reason } = generateTableUnit(isFunction);
        return { id, serial, mode, isFunction, reason, glitchy, table, timeLimit };
      }
    }
  };

  // src/scenes/LabScene.ts
  var TIER_NAMES = [
    "Standard Bench",
    "Calibrated Optics",
    "Hyper-Precision Grid",
    "Master QA Lab"
  ];
  var LabScene = class extends import_phaser.default.Scene {
    callbacks;
    generator = new PuzzleGenerator();
    screen = "title";
    score = 0;
    lives = 3;
    streak = 0;
    bestStreak = 0;
    certifiedCount = 0;
    totalInspected = 0;
    tier = 0;
    isPaused = false;
    // Current unit & conveyor animation state
    currentUnit = null;
    unitPhase = "entering";
    unitSlideOffset = 0;
    // pixels offset from bay center
    unitTimer = 0;
    resolveTimer = 0;
    lastResultCorrect = true;
    lastStampedAsFunction = true;
    showConflictHighlight = false;
    // Scanner state
    scannerX = -3.2;
    // grid x in [-5, 5]
    scannerHits = [];
    pointerActiveOnScreen = false;
    hoveredNodeIdx = -1;
    hoveredRowIdx = -1;
    // Glitch & visual juice state
    elapsedSec = 0;
    conveyorScroll = 0;
    glitchPhaseTimer = 0;
    isGlitchingNow = false;
    glitchSoundPlayedForCycle = false;
    alarmFlashAlpha = 0;
    stampAnimProgress = 0;
    calloutText = "";
    calloutIsError = false;
    calloutTimer = 0;
    tierBannerText = "";
    tierBannerTimer = 0;
    sparks = [];
    scorePopups = [];
    // Input keys
    cursors;
    keyA;
    keyD;
    key1;
    key2;
    keyF;
    keyN;
    keySpace;
    keyM;
    prevGamepadButtons = { pass: false, reject: false };
    isCoarsePointer = false;
    // Phaser Display Objects
    layout;
    bgImage;
    bgVignette;
    workbenchGfx;
    inspectorSprite;
    chassisSprite;
    unitGfx;
    laserGfx;
    emitterSprite;
    overlayGfx;
    hudGfx;
    // Dynamic text pools
    unitTexts = [];
    hudScoreText;
    hudBestText;
    hudStreakText;
    hudTierText;
    hudMuteText;
    unitHeaderText;
    unitSubText;
    scannerReadoutText;
    stampText;
    calloutBannerText;
    tierUpText;
    hintText;
    passBtnLabel;
    passBtnKey;
    rejectBtnLabel;
    rejectBtnKey;
    popupTexts = [];
    resizeHandler;
    btnPassHovered = false;
    btnRejectHovered = false;
    constructor() {
      super({ key: "LabScene" });
    }
    configure(callbacks) {
      this.callbacks = callbacks;
    }
    preload() {
      this.load.image("lab_bg", "assets/backgrounds/lab_bg.png");
      this.load.image("inspector_bot", "assets/sprites/inspector_bot.png");
      this.load.image("controller_chassis", "assets/sprites/controller_chassis.png");
      this.load.image("scanner_emitter", "assets/sprites/scanner_emitter.png");
    }
    create() {
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
      this.resetRunState();
      this.screen = "title";
      this.bgImage = this.add.image(0, 0, "lab_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.bgVignette = this.add.graphics().setDepth(1);
      this.workbenchGfx = this.add.graphics().setDepth(2);
      this.inspectorSprite = this.add.image(0, 0, "inspector_bot").setOrigin(0.5, 1).setDepth(4);
      this.chassisSprite = this.add.image(0, 0, "controller_chassis").setOrigin(0.5, 0.5).setDepth(5);
      this.unitGfx = this.add.graphics().setDepth(6);
      this.unitHeaderText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#67e8f9",
        fontStyle: "bold"
      }).setDepth(7);
      this.unitSubText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#94a3b8"
      }).setOrigin(1, 0).setDepth(7);
      this.laserGfx = this.add.graphics().setDepth(10);
      this.emitterSprite = this.add.image(0, 0, "scanner_emitter").setOrigin(0.5, 0.15).setDepth(11);
      this.scannerReadoutText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#e0f2fe",
        backgroundColor: "#071526",
        padding: { x: 6, y: 2 }
      }).setOrigin(0.5, 1).setDepth(12).setVisible(false);
      this.overlayGfx = this.add.graphics().setDepth(15);
      this.stampText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "28px",
        fontStyle: "bold",
        color: "#34d399",
        align: "center",
        stroke: "#04111d",
        strokeThickness: 6
      }).setOrigin(0.5, 0.5).setDepth(16).setVisible(false);
      this.calloutBannerText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fef2f2",
        align: "center",
        wordWrap: { width: 520 }
      }).setOrigin(0.5, 0.5).setDepth(17).setVisible(false);
      this.tierUpText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        fontStyle: "bold",
        color: "#fbbf24",
        stroke: "#050d1a",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5).setDepth(17).setVisible(false);
      this.hudGfx = this.add.graphics().setDepth(20);
      this.hudScoreText = this.add.text(0, 0, "SCORE 0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#f0fdff"
      }).setOrigin(0, 0.5).setDepth(21);
      this.hudBestText = this.add.text(0, 0, "BEST 0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#7dd3fc"
      }).setOrigin(0, 0.5).setDepth(21);
      this.hudStreakText = this.add.text(0, 0, "STREAK 0 \xB7 x1", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#34d399"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.hudTierText = this.add.text(0, 0, "LVL 1 \xB7 STANDARD BENCH", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#fbbf24"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.hudMuteText = this.add.text(0, 0, "SFX ON", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#67e8f9"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.hintText = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "12px",
        color: "#93c5fd"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.passBtnLabel = this.add.text(0, 0, "\u2713 FUNCTION", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "19px",
        fontStyle: "bold",
        color: "#ecfdf5"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.passBtnKey = this.add.text(0, 0, "[1 / F]", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#6ee7b7"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.rejectBtnLabel = this.add.text(0, 0, "\u2715 NON-FUNCTION", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "19px",
        fontStyle: "bold",
        color: "#fff1f2"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.rejectBtnKey = this.add.text(0, 0, "[2 / N / SPACE]", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "11px",
        color: "#fda4af"
      }).setOrigin(0.5, 0.5).setDepth(21);
      this.popupTexts = [];
      for (let i = 0; i < 4; i++) {
        this.popupTexts.push(
          this.add.text(0, 0, "", {
            fontFamily: "SpaceMono, monospace",
            fontSize: "20px",
            fontStyle: "bold",
            color: "#34d399",
            stroke: "#04111d",
            strokeThickness: 5
          }).setOrigin(0.5, 0.5).setDepth(22).setVisible(false)
        );
      }
      this.setupInputs();
      this.layoutScene(this.scale.width, this.scale.height);
      this.currentUnit = this.generator.nextUnit(0);
      this.unitPhase = "active";
      this.unitSlideOffset = 0;
      this.rebuildUnitTextLabels();
      this.resizeHandler = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
        }
        this.clearUnitTextLabels();
      });
      this.callbacks?.onReady();
    }
    setupInputs() {
      const kb = this.input.keyboard;
      if (kb) {
        this.cursors = kb.createCursorKeys();
        this.keyA = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.A);
        this.keyD = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.D);
        this.key1 = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.ONE);
        this.key2 = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.TWO);
        this.keyF = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.F);
        this.keyN = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.N);
        this.keySpace = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.SPACE);
        this.keyM = kb.addKey(import_phaser.default.Input.Keyboard.KeyCodes.M);
        kb.on("keydown", (evt) => {
          if (evt.repeat) return;
          if (evt.code === "KeyM") {
            this.callbacks?.audio.toggleMute();
            return;
          }
          if (this.screen !== "playing" || this.isPaused) return;
          if (evt.code === "Digit1" || evt.code === "KeyF") {
            this.stampUnit(true);
          } else if (evt.code === "Digit2" || evt.code === "KeyN" || evt.code === "Space") {
            this.stampUnit(false);
          }
        });
      }
      this.input.on("pointerdown", (pointer) => {
        if (pointer.wasTouch) {
          this.isCoarsePointer = true;
        }
        this.callbacks?.audio.unlockAndStartBgm();
        if (this.hitRect(pointer.x, pointer.y, this.layout.muteBtnRect)) {
          this.callbacks?.audio.toggleMute();
          return;
        }
        if (this.screen !== "playing" || this.isPaused) return;
        if (this.hitRect(pointer.x, pointer.y, this.layout.btnPassRect)) {
          this.stampUnit(true);
          return;
        }
        if (this.hitRect(pointer.x, pointer.y, this.layout.btnRejectRect)) {
          this.stampUnit(false);
          return;
        }
        const sr = this.getActiveScreenRect();
        if (this.hitRect(pointer.x, pointer.y, sr)) {
          this.pointerActiveOnScreen = true;
          this.handleScreenPointer(pointer.x, pointer.y);
        }
      });
      this.input.on("pointermove", (pointer) => {
        this.btnPassHovered = this.hitRect(pointer.x, pointer.y, this.layout.btnPassRect);
        this.btnRejectHovered = this.hitRect(pointer.x, pointer.y, this.layout.btnRejectRect);
        if (this.screen !== "playing" || this.isPaused) return;
        const sr = this.getActiveScreenRect();
        const inside = this.hitRect(pointer.x, pointer.y, sr);
        if (inside || this.pointerActiveOnScreen && pointer.isDown) {
          this.handleScreenPointer(pointer.x, pointer.y);
        } else {
          this.hoveredNodeIdx = -1;
          this.hoveredRowIdx = -1;
        }
      });
      this.input.on("pointerup", () => {
        this.pointerActiveOnScreen = false;
      });
    }
    handleScreenPointer(px, py) {
      if (!this.currentUnit) return;
      const sr = this.getActiveScreenRect();
      const plotPadX = Math.max(24, sr.w * 0.085);
      const plotLeft = sr.x + plotPadX;
      const plotW = sr.w - plotPadX * 2;
      if (this.currentUnit.mode === "graph") {
        const norm = import_phaser.default.Math.Clamp((px - plotLeft) / Math.max(1, plotW), 0, 1);
        const nextX = -5 + norm * 10;
        if (Math.abs(nextX - this.scannerX) > 0.04) {
          this.scannerX = nextX;
          this.updateScannerIntersections(true);
        }
      } else if (this.currentUnit.mode === "mapping" && this.currentUnit.mapping) {
        const count = this.currentUnit.mapping.inputs.length;
        const contentTop = sr.y + sr.h * 0.24;
        const contentH = sr.h * 0.68;
        let best = -1;
        let bestDist = 42;
        for (let i = 0; i < count; i++) {
          const ny = contentTop + (i + 0.5) / count * contentH;
          const d = Math.abs(py - ny);
          if (d < bestDist) {
            bestDist = d;
            best = i;
          }
        }
        this.hoveredNodeIdx = best;
      } else if (this.currentUnit.mode === "table" && this.currentUnit.table) {
        const count = this.currentUnit.table.rows.length;
        const contentTop = sr.y + sr.h * 0.29;
        const contentH = sr.h * 0.64;
        const idx = Math.floor((py - contentTop) / Math.max(1, contentH) * count);
        this.hoveredRowIdx = idx >= 0 && idx < count ? idx : -1;
      }
    }
    hitRect(px, py, r) {
      return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
    }
    resetRunState() {
      this.score = 0;
      this.lives = 3;
      this.streak = 0;
      this.bestStreak = 0;
      this.certifiedCount = 0;
      this.totalInspected = 0;
      this.tier = 0;
      this.isPaused = false;
      this.scannerX = -3.4;
      this.scannerHits = [];
      this.hoveredNodeIdx = -1;
      this.hoveredRowIdx = -1;
      this.calloutTimer = 0;
      this.tierBannerTimer = 0;
      this.alarmFlashAlpha = 0;
      this.sparks = [];
      this.scorePopups = [];
      this.generator.reset();
    }
    startNewShift() {
      this.callbacks?.audio.unlockAndStartBgm();
      this.resetRunState();
      this.screen = "playing";
      this.stampText.setVisible(false);
      this.calloutBannerText.setVisible(false);
      this.tierUpText.setVisible(false);
      this.spawnNextUnit();
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    setScannerX(gridX) {
      this.scannerX = import_phaser.default.Math.Clamp(gridX, -5, 5);
      this.updateScannerIntersections(false);
    }
    getMultiplier() {
      if (this.streak >= 10) return 4;
      if (this.streak >= 6) return 3;
      if (this.streak >= 3) return 2;
      return 1;
    }
    computeTier(streak) {
      if (streak >= 10) return 3;
      if (streak >= 6) return 2;
      if (streak >= 3) return 1;
      return 0;
    }
    spawnNextUnit() {
      this.currentUnit = this.generator.nextUnit(this.streak);
      this.unitPhase = "entering";
      this.unitSlideOffset = Math.max(this.layout.w * 0.62, 420);
      this.unitTimer = this.currentUnit.timeLimit;
      this.resolveTimer = 0;
      this.showConflictHighlight = false;
      this.stampAnimProgress = 0;
      this.stampText.setVisible(false);
      this.scannerX = -3.6;
      this.hoveredNodeIdx = -1;
      this.hoveredRowIdx = -1;
      this.glitchPhaseTimer = 0;
      this.isGlitchingNow = this.currentUnit.glitchy;
      this.glitchSoundPlayedForCycle = false;
      this.rebuildUnitTextLabels();
      this.updateScannerIntersections(false);
      this.callbacks?.audio.playConveyor();
    }
    stampUnit(choiceIsFunction) {
      if (this.screen !== "playing" || this.isPaused || !this.currentUnit) return;
      if (this.unitPhase === "resolved") return;
      this.unitSlideOffset = 0;
      this.unitPhase = "resolved";
      this.lastStampedAsFunction = choiceIsFunction;
      this.stampAnimProgress = 0.01;
      this.totalInspected++;
      const correct = choiceIsFunction === this.currentUnit.isFunction;
      this.lastResultCorrect = correct;
      this.callbacks?.audio.playStamp(choiceIsFunction);
      const sr = this.getActiveScreenRect();
      const cx = sr.x + sr.w * 0.5;
      const cy = sr.y + sr.h * 0.52;
      if (correct) {
        this.streak++;
        if (this.streak > this.bestStreak) this.bestStreak = this.streak;
        this.certifiedCount++;
        const mult = this.getMultiplier();
        const speedBonus = Math.round(Math.max(0, this.unitTimer) * 5);
        const pts = (100 + speedBonus) * mult;
        this.score += pts;
        const prevTier = this.tier;
        this.tier = this.computeTier(this.streak);
        if (this.tier > prevTier) {
          this.tierBannerText = `WORKBENCH UPGRADED: ${TIER_NAMES[this.tier].toUpperCase()}!`;
          this.tierBannerTimer = 2.6;
          this.callbacks?.audio.playUpgrade();
        } else {
          this.callbacks?.audio.playPass(this.streak);
        }
        this.callbacks?.onScoreUpdate(this.score, this.streak);
        this.resolveTimer = 0.85;
        this.spawnSparks(cx, cy, choiceIsFunction ? 3462041 : 3718648, 16);
        this.spawnScorePopup(cx, cy - 26, `+${pts}${mult > 1 ? ` (x${mult})` : ""}`, "#34d399");
        if (navigator.vibrate) navigator.vibrate(14);
      } else {
        this.handleMistake(this.currentUnit.reason);
      }
    }
    handleMistake(reasonText) {
      this.lives = Math.max(0, this.lives - 1);
      this.streak = 0;
      this.tier = 0;
      this.showConflictHighlight = true;
      this.alarmFlashAlpha = 0.55;
      this.calloutText = reasonText;
      this.calloutIsError = true;
      this.calloutTimer = 3.2;
      this.resolveTimer = 1.95;
      if (this.currentUnit?.mode === "graph" && this.currentUnit.graph?.conflictX !== void 0) {
        this.scannerX = this.currentUnit.graph.conflictX;
        this.updateScannerIntersections(false);
      }
      this.callbacks?.audio.playAlarm();
      this.cameras.main.shake(220, 8e-3);
      if (navigator.vibrate) navigator.vibrate([30, 40, 30]);
      const sr = this.getActiveScreenRect();
      this.spawnSparks(sr.x + sr.w * 0.5, sr.y + sr.h * 0.5, 16007006, 24);
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 220;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75,
          color,
          size: 2.5 + Math.random() * 3
        });
      }
    }
    spawnScorePopup(x, y, text, color) {
      this.scorePopups.push({ x, y, vy: -52, text, color, life: 1 });
    }
    updateScannerIntersections(playAudio) {
      if (!this.currentUnit || this.currentUnit.mode !== "graph" || !this.currentUnit.graph) {
        this.scannerHits = [];
        return;
      }
      const prevCount = this.scannerHits.length;
      this.scannerHits = getGraphIntersections(this.currentUnit.graph, this.scannerX);
      if (playAudio) {
        const isAlert = this.scannerHits.length >= 2;
        if (isAlert && prevCount < 2) {
          this.callbacks?.audio.playScannerMove(true);
        } else {
          this.callbacks?.audio.playScannerMove(false);
        }
      }
    }
    clearUnitTextLabels() {
      for (const t of this.unitTexts) {
        t.destroy();
      }
      this.unitTexts = [];
    }
    rebuildUnitTextLabels() {
      this.clearUnitTextLabels();
      if (!this.currentUnit) return;
      const compact = this.layout?.compact ?? false;
      const labelFont = compact ? "12px" : "15px";
      const smallFont = compact ? "10px" : "12px";
      if (this.currentUnit.mode === "mapping" && this.currentUnit.mapping) {
        this.unitTexts.push(
          this.add.text(0, 0, "DOMAIN (x)", {
            fontFamily: "SpaceMono, monospace",
            fontSize: smallFont,
            fontStyle: "bold",
            color: "#67e8f9"
          }).setOrigin(0.5, 0.5).setDepth(8),
          this.add.text(0, 0, "RANGE (y)", {
            fontFamily: "SpaceMono, monospace",
            fontSize: smallFont,
            fontStyle: "bold",
            color: "#34d399"
          }).setOrigin(0.5, 0.5).setDepth(8)
        );
        for (const val of this.currentUnit.mapping.inputs) {
          this.unitTexts.push(
            this.add.text(0, 0, String(val), {
              fontFamily: "SpaceMono, monospace",
              fontSize: labelFont,
              fontStyle: "bold",
              color: "#f0fdff"
            }).setOrigin(0.5, 0.5).setDepth(9)
          );
        }
        for (const val of this.currentUnit.mapping.outputs) {
          this.unitTexts.push(
            this.add.text(0, 0, String(val), {
              fontFamily: "SpaceMono, monospace",
              fontSize: labelFont,
              fontStyle: "bold",
              color: "#f0fdff"
            }).setOrigin(0.5, 0.5).setDepth(9)
          );
        }
      } else if (this.currentUnit.mode === "table" && this.currentUnit.table) {
        this.unitTexts.push(
          this.add.text(0, 0, "INPUT (x)", {
            fontFamily: "SpaceMono, monospace",
            fontSize: smallFont,
            fontStyle: "bold",
            color: "#67e8f9"
          }).setOrigin(0.5, 0.5).setDepth(8),
          this.add.text(0, 0, "OUTPUT (y)", {
            fontFamily: "SpaceMono, monospace",
            fontSize: smallFont,
            fontStyle: "bold",
            color: "#34d399"
          }).setOrigin(0.5, 0.5).setDepth(8)
        );
        for (const row of this.currentUnit.table.rows) {
          this.unitTexts.push(
            this.add.text(0, 0, String(row.x), {
              fontFamily: "SpaceMono, monospace",
              fontSize: labelFont,
              fontStyle: "bold",
              color: "#e0f2fe"
            }).setOrigin(0.5, 0.5).setDepth(9),
            this.add.text(0, 0, String(row.y), {
              fontFamily: "SpaceMono, monospace",
              fontSize: labelFont,
              fontStyle: "bold",
              color: "#e0f2fe"
            }).setOrigin(0.5, 0.5).setDepth(9)
          );
        }
      } else if (this.currentUnit.mode === "graph") {
        this.unitTexts.push(
          this.add.text(0, 0, "x", {
            fontFamily: "SpaceMono, monospace",
            fontSize: smallFont,
            fontStyle: "bold",
            color: "#7dd3fc"
          }).setOrigin(1, 0.5).setDepth(8),
          this.add.text(0, 0, "y", {
            fontFamily: "SpaceMono, monospace",
            fontSize: smallFont,
            fontStyle: "bold",
            color: "#7dd3fc"
          }).setOrigin(0.5, 0).setDepth(8)
        );
      }
    }
    layoutScene(w, h) {
      const compact = h < 480 || w < 640;
      const topHudH = compact ? 44 : 56;
      const bottomBarH = compact ? 62 : 82;
      const midTop = topHudH + (compact ? 10 : 18);
      const midBottom = h - bottomBarH - (compact ? 6 : 12);
      const midH = Math.max(160, midBottom - midTop);
      const conveyorY = midBottom - (compact ? 16 : 24);
      const railSpace = compact ? 28 : 46;
      const availChassisH = Math.max(120, conveyorY - (midTop + railSpace));
      const maxScaleByH = availChassisH / 352;
      const maxScaleByW = w * (w > 860 ? 0.62 : 0.78) / 480;
      const chassisScale = import_phaser.default.Math.Clamp(Math.min(maxScaleByH, maxScaleByW), 0.52, 1.48);
      const hasInspectorRoom = w >= 660;
      const chassisX = hasInspectorRoom ? w * 0.56 : w * 0.5;
      const chassisY = conveyorY - 251 * chassisScale;
      const screenRect = {
        x: chassisX + (92 - 256) * chassisScale,
        y: chassisY + (225 - 256) * chassisScale,
        w: 327 * chassisScale,
        h: 210 * chassisScale
      };
      const railY = Math.max(midTop + 6, chassisY + (162 - 256) * chassisScale - (compact ? 18 : 30));
      const inspectorScale = import_phaser.default.Math.Clamp(midH * 0.68 / 380, 0.34, 0.84);
      const inspectorX = Math.max(54, chassisX - 245 * chassisScale - 64 * inspectorScale);
      const inspectorY = conveyorY + (compact ? 16 : 24);
      const btnGap = compact ? 12 : 22;
      const btnW = Math.min(compact ? 210 : 280, (w - 32 - btnGap) / 2);
      const btnH = compact ? 48 : 58;
      const btnY = h - bottomBarH + (bottomBarH - btnH) * 0.5;
      const totalBtnW = btnW * 2 + btnGap;
      const btnStartX = (w - totalBtnW) * 0.5;
      const muteW = compact ? 74 : 84;
      const muteH = compact ? 32 : 36;
      this.layout = {
        w,
        h,
        compact,
        topHudH,
        bottomBarH,
        conveyorY,
        chassisX,
        chassisY,
        chassisScale,
        screenRect,
        railY,
        inspectorX,
        inspectorY,
        inspectorScale,
        btnPassRect: { x: btnStartX, y: btnY, w: btnW, h: btnH },
        btnRejectRect: { x: btnStartX + btnW + btnGap, y: btnY, w: btnW, h: btnH },
        muteBtnRect: { x: w - muteW - 14, y: (topHudH - muteH) * 0.5 + 4, w: muteW, h: muteH }
      };
      const bgTex = this.textures.get("lab_bg").getSourceImage();
      const bgScale = Math.max(w / bgTex.width, h / bgTex.height);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.bgVignette.clear();
      this.bgVignette.fillStyle(264724, 0.42);
      this.bgVignette.fillRect(0, 0, w, h);
      this.inspectorSprite.setPosition(inspectorX, inspectorY).setScale(inspectorScale).setVisible(hasInspectorRoom);
      this.chassisSprite.setScale(chassisScale);
      this.emitterSprite.setScale(import_phaser.default.Math.Clamp(chassisScale * 0.24, 0.14, 0.34));
      const hudCenterY = topHudH * 0.5 + 3;
      this.hudScoreText.setPosition(18, compact ? hudCenterY - 7 : hudCenterY - 8).setFontSize(compact ? "14px" : "18px");
      this.hudBestText.setPosition(18, compact ? hudCenterY + 9 : hudCenterY + 11).setFontSize(compact ? "10px" : "12px");
      this.hudStreakText.setPosition(w * 0.5, compact ? hudCenterY - 7 : hudCenterY - 8).setFontSize(compact ? "13px" : "16px");
      this.hudTierText.setPosition(w * 0.5, compact ? hudCenterY + 9 : hudCenterY + 11).setFontSize(compact ? "10px" : "12px");
      this.hudMuteText.setPosition(
        this.layout.muteBtnRect.x + this.layout.muteBtnRect.w * 0.5,
        this.layout.muteBtnRect.y + this.layout.muteBtnRect.h * 0.5
      );
      const showKeys = !this.isCoarsePointer && !compact;
      this.passBtnLabel.setPosition(
        this.layout.btnPassRect.x + btnW * 0.5,
        this.layout.btnPassRect.y + btnH * (showKeys ? 0.38 : 0.5)
      ).setFontSize(compact ? "15px" : "19px");
      this.passBtnKey.setPosition(
        this.layout.btnPassRect.x + btnW * 0.5,
        this.layout.btnPassRect.y + btnH * 0.76
      ).setVisible(showKeys);
      this.rejectBtnLabel.setPosition(
        this.layout.btnRejectRect.x + btnW * 0.5,
        this.layout.btnRejectRect.y + btnH * (showKeys ? 0.38 : 0.5)
      ).setFontSize(compact ? "15px" : "19px");
      this.rejectBtnKey.setPosition(
        this.layout.btnRejectRect.x + btnW * 0.5,
        this.layout.btnRejectRect.y + btnH * 0.76
      ).setVisible(showKeys);
      this.hintText.setPosition(w * 0.5, btnY - (compact ? 7 : 10)).setFontSize(compact ? "10px" : "12px");
      this.calloutBannerText.setWordWrapWidth(Math.min(540, w - 48));
      if (this.currentUnit) {
        this.rebuildUnitTextLabels();
      }
    }
    getActiveScreenRect() {
      return {
        x: this.layout.screenRect.x + this.unitSlideOffset,
        y: this.layout.screenRect.y,
        w: this.layout.screenRect.w,
        h: this.layout.screenRect.h
      };
    }
    stepSimulation(dt) {
      const clampedDt = Math.min(Math.max(dt, 0), 0.1);
      this.elapsedSec += clampedDt;
      if (this.screen === "title") {
        this.conveyorScroll += clampedDt * 24;
        this.scannerX = Math.sin(this.elapsedSec * 1.1) * 3.8;
        this.updateScannerIntersections(false);
        this.renderFrame();
        return;
      }
      if (this.isPaused || this.screen === "gameover") {
        this.renderFrame();
        return;
      }
      const tierSpeed = 1 + this.tier * 0.22;
      const beltSpeed = this.unitPhase === "active" ? 18 * tierSpeed : 190 * tierSpeed;
      this.conveyorScroll += clampedDt * beltSpeed;
      this.pollContinuousControls(clampedDt);
      if (this.currentUnit) {
        if (this.unitPhase === "entering") {
          this.unitSlideOffset = Math.max(0, this.unitSlideOffset - clampedDt * 1250 * tierSpeed);
          if (this.unitSlideOffset <= 0.5) {
            this.unitSlideOffset = 0;
            this.unitPhase = "active";
          }
        } else if (this.unitPhase === "active") {
          this.unitTimer -= clampedDt;
          if (this.unitTimer <= 0) {
            this.unitTimer = 0;
            this.unitPhase = "resolved";
            this.lastResultCorrect = false;
            this.lastStampedAsFunction = false;
            this.totalInspected++;
            this.handleMistake(`Inspection timed out! ${this.currentUnit.reason}`);
          }
        } else if (this.unitPhase === "resolved") {
          this.stampAnimProgress = Math.min(1, this.stampAnimProgress + clampedDt * 6.5);
          this.resolveTimer -= clampedDt;
          if (this.resolveTimer <= 0.35 && this.lastResultCorrect) {
            this.unitSlideOffset -= clampedDt * 1350 * tierSpeed;
          } else if (this.resolveTimer <= 0.45 && !this.lastResultCorrect) {
            this.unitSlideOffset -= clampedDt * 1100;
          }
          if (this.resolveTimer <= 0) {
            if (this.lives <= 0) {
              this.triggerGameOver();
              return;
            }
            this.spawnNextUnit();
          }
        }
        if (this.currentUnit.glitchy && this.unitPhase === "active") {
          this.glitchPhaseTimer += clampedDt;
          const cycle = this.glitchPhaseTimer % 3.8;
          const activeGlitch = cycle < 0.85;
          if (activeGlitch && !this.glitchSoundPlayedForCycle) {
            this.glitchSoundPlayedForCycle = true;
            this.callbacks?.audio.playGlitch();
          } else if (!activeGlitch) {
            this.glitchSoundPlayedForCycle = false;
          }
          this.isGlitchingNow = activeGlitch;
        } else {
          this.isGlitchingNow = false;
        }
      }
      if (this.alarmFlashAlpha > 0) {
        this.alarmFlashAlpha = Math.max(0, this.alarmFlashAlpha - clampedDt * 1.6);
      }
      if (this.calloutTimer > 0) {
        this.calloutTimer = Math.max(0, this.calloutTimer - clampedDt);
      }
      if (this.tierBannerTimer > 0) {
        this.tierBannerTimer = Math.max(0, this.tierBannerTimer - clampedDt);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.x += p.vx * clampedDt;
        p.y += p.vy * clampedDt;
        p.vy += 380 * clampedDt;
        p.life -= clampedDt;
        if (p.life <= 0) this.sparks.splice(i, 1);
      }
      for (let i = this.scorePopups.length - 1; i >= 0; i--) {
        const pop = this.scorePopups[i];
        pop.y += pop.vy * clampedDt;
        pop.life -= clampedDt;
        if (pop.life <= 0) this.scorePopups.splice(i, 1);
      }
      this.renderFrame();
    }
    pollContinuousControls(dt) {
      let moveDir = 0;
      if (this.cursors?.left.isDown || this.keyA?.isDown) moveDir -= 1;
      if (this.cursors?.right.isDown || this.keyD?.isDown) moveDir += 1;
      const pads = navigator.getGamepads?.();
      if (pads) {
        for (const pad of pads) {
          if (!pad) continue;
          const axisX = pad.axes[0] ?? 0;
          if (Math.abs(axisX) > 0.25) moveDir += Math.sign(axisX);
          if (pad.buttons[14]?.pressed) moveDir -= 1;
          if (pad.buttons[15]?.pressed) moveDir += 1;
          const passDown = Boolean(pad.buttons[0]?.pressed || pad.buttons[2]?.pressed);
          const rejectDown = Boolean(pad.buttons[1]?.pressed || pad.buttons[3]?.pressed);
          if (passDown && !this.prevGamepadButtons.pass) this.stampUnit(true);
          if (rejectDown && !this.prevGamepadButtons.reject) this.stampUnit(false);
          this.prevGamepadButtons.pass = passDown;
          this.prevGamepadButtons.reject = rejectDown;
          break;
        }
      }
      if (moveDir !== 0) {
        const clampedDir = import_phaser.default.Math.Clamp(moveDir, -1, 1);
        this.scannerX = import_phaser.default.Math.Clamp(this.scannerX + clampedDir * 6.8 * dt, -5, 5);
        this.updateScannerIntersections(true);
      }
    }
    triggerGameOver() {
      this.screen = "gameover";
      const high = Math.max(this.callbacks?.getHighScore() ?? 0, this.score);
      this.callbacks?.onGameOver({
        score: this.score,
        highScore: high,
        certifiedCount: this.certifiedCount,
        totalInspected: this.totalInspected,
        bestStreak: this.bestStreak,
        tierName: TIER_NAMES[this.tier]
      });
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    renderFrame() {
      const L = this.layout;
      if (!L) return;
      this.drawWorkbench(L);
      const breathe = Math.sin(this.elapsedSec * 2.8) * 2.2;
      this.inspectorSprite.setY(L.inspectorY + breathe);
      this.chassisSprite.setPosition(L.chassisX + this.unitSlideOffset, L.chassisY);
      this.drawUnitScreen();
      this.drawLaserScanner();
      this.drawFeedbackOverlays();
      this.drawHudAndConsole();
    }
    drawWorkbench(L) {
      const g = this.workbenchGfx;
      g.clear();
      const accentColor = this.tier >= 3 ? 16498468 : this.tier >= 2 ? 3462041 : this.tier >= 1 ? 3718648 : 959977;
      const railLeft = L.screenRect.x - 24;
      const railW = L.screenRect.w + 48;
      g.fillStyle(1976635, 0.95);
      g.fillRoundedRect(railLeft, L.railY - 5, railW, 12, 4);
      g.lineStyle(2, accentColor, 0.75);
      g.strokeRoundedRect(railLeft, L.railY - 5, railW, 12, 4);
      g.fillStyle(3359061, 1);
      g.fillRect(railLeft + 10, L.topHudH, 8, Math.max(4, L.railY - L.topHudH - 4));
      g.fillRect(railLeft + railW - 18, L.topHudH, 8, Math.max(4, L.railY - L.topHudH - 4));
      if (this.tier >= 1) {
        g.fillStyle(accentColor, 0.16 + this.tier * 0.06);
        g.fillRect(railLeft + 18, L.railY + 7, railW - 36, 4);
      }
      const beltH = L.compact ? 22 : 30;
      const beltTop = L.conveyorY - 2;
      g.fillStyle(988970, 0.96);
      g.fillRect(0, beltTop, L.w, beltH);
      g.lineStyle(2, 3359061, 1);
      g.lineBetween(0, beltTop, L.w, beltTop);
      g.lineBetween(0, beltTop + beltH, L.w, beltTop + beltH);
      const step = 36;
      const offset = (this.conveyorScroll % step + step) % step;
      g.lineStyle(2, accentColor, 0.45);
      for (let x = -step; x < L.w + step; x += step) {
        const tx = x - offset;
        g.lineBetween(tx + 8, beltTop + 5, tx, beltTop + beltH * 0.5);
        g.lineBetween(tx, beltTop + beltH * 0.5, tx + 8, beltTop + beltH - 5);
      }
      const rollerY = beltTop + beltH + 6;
      g.fillStyle(1976635, 0.9);
      g.fillRect(0, beltTop + beltH, L.w, 14);
      for (let x = 28; x < L.w; x += 64) {
        g.fillStyle(4674921, 1);
        g.fillCircle(x, rollerY, 5);
        g.fillStyle(accentColor, 0.65);
        g.fillCircle(x, rollerY, 2);
      }
    }
    drawUnitScreen() {
      const g = this.unitGfx;
      g.clear();
      const unit = this.currentUnit;
      if (!unit) {
        this.unitHeaderText.setVisible(false);
        this.unitSubText.setVisible(false);
        return;
      }
      const sr = this.getActiveScreenRect();
      const compact = this.layout.compact;
      g.fillStyle(397343, 0.97);
      g.fillRoundedRect(sr.x + 2, sr.y + 2, sr.w - 4, sr.h - 4, 8);
      const borderCol = this.showConflictHighlight ? 16007006 : this.isGlitchingNow ? 15235577 : this.tier >= 2 ? 3462041 : 2282478;
      g.lineStyle(2, borderCol, 0.72);
      g.strokeRoundedRect(sr.x + 2, sr.y + 2, sr.w - 4, sr.h - 4, 8);
      const headerH = compact ? 20 : 26;
      g.fillStyle(794166, 0.95);
      g.fillRect(sr.x + 4, sr.y + 4, sr.w - 8, headerH);
      const modeTitle = compact ? unit.mode === "graph" ? "GRAPH" : unit.mode === "mapping" ? "MAPPING" : "TABLE" : unit.mode === "graph" ? "OSCILLOSCOPE \xB7 GRAPH" : unit.mode === "mapping" ? "CIRCUIT \xB7 MAPPING" : "DATA \xB7 ORDERED TABLE";
      this.unitHeaderText.setText(`${modeTitle}${unit.glitchy ? " [GLITCH]" : ""}`).setFontSize(compact ? "10px" : "12px").setColor(unit.glitchy && this.isGlitchingNow ? "#f0abfc" : "#67e8f9").setPosition(sr.x + 10, sr.y + (compact ? 6 : 9)).setVisible(true);
      this.unitSubText.setText(unit.serial).setFontSize(compact ? "10px" : "11px").setPosition(sr.x + sr.w - 10, sr.y + (compact ? 6 : 9)).setVisible(true);
      if (this.screen === "playing" && this.unitPhase === "active") {
        const ratio = import_phaser.default.Math.Clamp(this.unitTimer / Math.max(0.1, unit.timeLimit), 0, 1);
        const barW = sr.w - 16;
        const barY = sr.y + sr.h - 8;
        g.fillStyle(1976635, 0.9);
        g.fillRect(sr.x + 8, barY, barW, 4);
        const barCol = ratio < 0.25 ? 16007006 : ratio < 0.5 ? 16498468 : 2282478;
        g.fillStyle(barCol, 0.95);
        g.fillRect(sr.x + 8, barY, barW * ratio, 4);
      }
      const gx = this.isGlitchingNow ? (Math.random() - 0.5) * 6 : 0;
      const gy = this.isGlitchingNow ? (Math.random() - 0.5) * 4 : 0;
      if (unit.mode === "graph" && unit.graph) {
        this.drawGraphMode(g, sr, headerH, gx, gy);
      } else if (unit.mode === "mapping" && unit.mapping) {
        this.drawMappingMode(g, sr, headerH, gx, gy);
      } else if (unit.mode === "table" && unit.table) {
        this.drawTableMode(g, sr, headerH, gx, gy);
      }
      if (this.isGlitchingNow) {
        g.fillStyle(15235577, 0.16);
        for (let i = 0; i < 4; i++) {
          const sy = sr.y + headerH + Math.random() * (sr.h - headerH - 12);
          g.fillRect(sr.x + 6, sy, sr.w - 12, 2 + Math.random() * 3);
        }
      }
    }
    drawGraphMode(g, sr, headerH, gx, gy) {
      const graph = this.currentUnit.graph;
      const padX = Math.max(24, sr.w * 0.085);
      const padTop = headerH + 12;
      const padBottom = 18;
      const plotX = sr.x + padX;
      const plotY = sr.y + padTop;
      const plotW = sr.w - padX * 2;
      const plotH = sr.h - padTop - padBottom;
      const toPx = (xVal) => plotX + (xVal + 5) / 10 * plotW + gx;
      const toPy = (yVal) => plotY + (4 - yVal) / 8 * plotH + gy;
      const gridAlpha = this.tier >= 2 ? 0.3 : 0.2;
      g.lineStyle(1, 3718648, gridAlpha);
      for (let x = -5; x <= 5; x++) {
        const px = plotX + (x + 5) / 10 * plotW;
        g.lineBetween(px, plotY, px, plotY + plotH);
      }
      for (let y = -4; y <= 4; y++) {
        const py = plotY + (4 - y) / 8 * plotH;
        g.lineBetween(plotX, py, plotX + plotW, py);
      }
      const zeroX = plotX + plotW * 0.5;
      const zeroY = plotY + plotH * 0.5;
      g.lineStyle(2, 8246268, 0.72);
      g.lineBetween(plotX, zeroY, plotX + plotW, zeroY);
      g.lineBetween(zeroX, plotY, zeroX, plotY + plotH);
      if (this.unitTexts.length >= 2) {
        this.unitTexts[0].setPosition(plotX + plotW - 2, zeroY - 10).setVisible(true);
        this.unitTexts[1].setPosition(zeroX + 10, plotY + 2).setVisible(true);
      }
      if (graph.kind === "curve") {
        for (const poly of graph.polylines) {
          if (poly.length < 2) continue;
          g.lineStyle(6, 440020, 0.28);
          g.beginPath();
          g.moveTo(toPx(poly[0].x), toPy(poly[0].y));
          for (let i = 1; i < poly.length; i++) {
            g.lineTo(toPx(poly[i].x), toPy(poly[i].y));
          }
          g.strokePath();
          g.lineStyle(2.8, 3718648, 0.98);
          g.beginPath();
          g.moveTo(toPx(poly[0].x), toPy(poly[0].y));
          for (let i = 1; i < poly.length; i++) {
            g.lineTo(toPx(poly[i].x), toPy(poly[i].y));
          }
          g.strokePath();
        }
      } else {
        for (const pt of graph.points) {
          const px = toPx(pt.x);
          const py = toPy(pt.y);
          const isConflict = this.showConflictHighlight && graph.conflictX !== void 0 && Math.abs(pt.x - graph.conflictX) < 0.01;
          g.fillStyle(isConflict ? 16007006 : 2282478, 0.3);
          g.fillCircle(px, py, 10);
          g.fillStyle(isConflict ? 16478597 : 6809849, 1);
          g.fillCircle(px, py, 5.5);
          g.lineStyle(1.5, 16777215, 0.9);
          g.strokeCircle(px, py, 5.5);
        }
      }
    }
    drawMappingMode(g, sr, headerH, gx, gy) {
      const map = this.currentUnit.mapping;
      const leftX = sr.x + sr.w * 0.24;
      const rightX = sr.x + sr.w * 0.76;
      const topY = sr.y + headerH + sr.h * 0.14;
      const usableH = sr.h - headerH - sr.h * 0.22;
      const inPos = map.inputs.map((_, i) => ({
        x: leftX,
        y: topY + (i + 0.5) / map.inputs.length * usableH
      }));
      const outPos = map.outputs.map((_, i) => ({
        x: rightX,
        y: topY + (i + 0.5) / map.outputs.length * usableH
      }));
      if (this.unitTexts.length >= 2) {
        this.unitTexts[0].setPosition(leftX, sr.y + headerH + 13).setVisible(true);
        this.unitTexts[1].setPosition(rightX, sr.y + headerH + 13).setVisible(true);
      }
      const capW = Math.max(46, sr.w * 0.19);
      g.fillStyle(793651, 0.72);
      g.fillRoundedRect(leftX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
      g.fillRoundedRect(rightX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
      g.lineStyle(1.5, 3718648, 0.45);
      g.strokeRoundedRect(leftX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
      g.lineStyle(1.5, 3462041, 0.45);
      g.strokeRoundedRect(rightX - capW * 0.5, topY - 4, capW, usableH + 8, 12);
      const outCounts = new Array(map.inputs.length).fill(0);
      for (const w of map.wires) outCounts[w.fromIdx]++;
      for (const w of map.wires) {
        const a = inPos[w.fromIdx];
        const b = outPos[w.toIdx];
        const startX = a.x + capW * 0.48 + gx;
        const startY = a.y + gy;
        const endX = b.x - capW * 0.48 + gx;
        const endY = b.y + gy;
        const isHovered = this.hoveredNodeIdx === w.fromIdx;
        const isForked = outCounts[w.fromIdx] >= 2;
        const revealError = this.showConflictHighlight && isForked;
        const wireCol = revealError ? 16007006 : isHovered && isForked ? 16096779 : isHovered ? 6809849 : this.isGlitchingNow ? 15235577 : 2282478;
        const midX = (startX + endX) * 0.5;
        const curve = new import_phaser.default.Curves.CubicBezier(
          new import_phaser.default.Math.Vector2(startX, startY),
          new import_phaser.default.Math.Vector2(midX, startY),
          new import_phaser.default.Math.Vector2(midX, endY),
          new import_phaser.default.Math.Vector2(endX, endY)
        );
        g.lineStyle(revealError || isHovered ? 6 : 4, wireCol, 0.28);
        curve.draw(g, 20);
        g.lineStyle(revealError || isHovered ? 3 : 2.1, wireCol, 0.96);
        curve.draw(g, 20);
        g.fillStyle(wireCol, 1);
        g.fillTriangle(endX, endY, endX - 7, endY - 4, endX - 7, endY + 4);
      }
      const nodeR = this.layout.compact ? 12 : 16;
      let textIdx = 2;
      map.inputs.forEach((val, i) => {
        const p = inPos[i];
        const isConflict = this.showConflictHighlight && map.conflictInputIdx === i;
        const isHovered = this.hoveredNodeIdx === i;
        g.fillStyle(isConflict ? 8917815 : isHovered ? 947344 : 1452871, 1);
        g.fillCircle(p.x, p.y, nodeR);
        g.lineStyle(2, isConflict ? 16478597 : 3718648, 0.95);
        g.strokeCircle(p.x, p.y, nodeR);
        if (this.unitTexts[textIdx]) {
          const displayVal = this.isGlitchingNow && i === 1 ? "?" : String(val);
          this.unitTexts[textIdx].setText(displayVal).setPosition(p.x + gx * 0.5, p.y).setVisible(true);
        }
        textIdx++;
      });
      map.outputs.forEach((val, i) => {
        const p = outPos[i];
        g.fillStyle(1191996, 1);
        g.fillCircle(p.x, p.y, nodeR);
        g.lineStyle(2, 3462041, 0.95);
        g.strokeCircle(p.x, p.y, nodeR);
        if (this.unitTexts[textIdx]) {
          const displayVal = this.isGlitchingNow && i === 0 ? "#" : String(val);
          this.unitTexts[textIdx].setText(displayVal).setPosition(p.x + gx * 0.5, p.y).setVisible(true);
        }
        textIdx++;
      });
    }
    drawTableMode(g, sr, headerH, gx, _gy) {
      const table = this.currentUnit.table;
      const tblW = sr.w * 0.74;
      const tblX = sr.x + (sr.w - tblW) * 0.5;
      const tblTop = sr.y + headerH + 10;
      const tblH = sr.h - headerH - 22;
      const headRowH = tblH * 0.21;
      const bodyTop = tblTop + headRowH;
      const rowH = (tblH - headRowH) / table.rows.length;
      g.fillStyle(727600, 0.92);
      g.fillRoundedRect(tblX, tblTop, tblW, tblH, 8);
      g.lineStyle(1.8, 3718648, 0.65);
      g.strokeRoundedRect(tblX, tblTop, tblW, tblH, 8);
      g.fillStyle(1256269, 0.95);
      g.fillRect(tblX + 2, tblTop + 2, tblW - 4, headRowH - 2);
      g.lineStyle(1.5, 3718648, 0.5);
      g.lineBetween(tblX + tblW * 0.5, tblTop, tblX + tblW * 0.5, tblTop + tblH);
      g.lineBetween(tblX, bodyTop, tblX + tblW, bodyTop);
      if (this.unitTexts.length >= 2) {
        this.unitTexts[0].setPosition(tblX + tblW * 0.25, tblTop + headRowH * 0.5).setVisible(true);
        this.unitTexts[1].setPosition(tblX + tblW * 0.75, tblTop + headRowH * 0.5).setVisible(true);
      }
      let textIdx = 2;
      table.rows.forEach((row, i) => {
        const ry = bodyTop + i * rowH;
        const isConflict = this.showConflictHighlight && table.conflictRowIndices && (table.conflictRowIndices[0] === i || table.conflictRowIndices[1] === i);
        const isHovered = this.hoveredRowIdx === i;
        if (isConflict) {
          g.fillStyle(16007006, 0.34);
          g.fillRect(tblX + 2, ry + 1, tblW - 4, rowH - 2);
        } else if (isHovered) {
          g.fillStyle(2282478, 0.16);
          g.fillRect(tblX + 2, ry + 1, tblW - 4, rowH - 2);
        } else if (i % 2 === 1) {
          g.fillStyle(992320, 0.55);
          g.fillRect(tblX + 2, ry + 1, tblW - 4, rowH - 2);
        }
        if (i > 0) {
          g.lineStyle(1, 1981023, 0.7);
          g.lineBetween(tblX + 2, ry, tblX + tblW - 2, ry);
        }
        const xText = this.isGlitchingNow && i === 2 ? "ERR" : String(row.x);
        const yText = this.isGlitchingNow && i === 1 ? "??" : String(row.y);
        if (this.unitTexts[textIdx]) {
          this.unitTexts[textIdx].setText(xText).setColor(isConflict ? "#fda4af" : "#e0f2fe").setPosition(tblX + tblW * 0.25 + gx * 0.5, ry + rowH * 0.5).setVisible(true);
        }
        textIdx++;
        if (this.unitTexts[textIdx]) {
          this.unitTexts[textIdx].setText(yText).setColor(isConflict ? "#fda4af" : "#a7f3d0").setPosition(tblX + tblW * 0.75 + gx * 0.5, ry + rowH * 0.5).setVisible(true);
        }
        textIdx++;
      });
    }
    drawLaserScanner() {
      const g = this.laserGfx;
      g.clear();
      const L = this.layout;
      const unit = this.currentUnit;
      const isGraph = unit?.mode === "graph";
      const sr = this.getActiveScreenRect();
      const padX = Math.max(24, sr.w * 0.085);
      const plotX = sr.x + padX;
      const plotW = sr.w - padX * 2;
      const beamX = isGraph ? import_phaser.default.Math.Clamp(plotX + (this.scannerX + 5) / 10 * plotW, L.screenRect.x, L.screenRect.x + L.screenRect.w) : L.screenRect.x + L.screenRect.w * 0.5;
      this.emitterSprite.setPosition(beamX, L.railY - 4);
      if (!isGraph || Math.abs(this.unitSlideOffset) > 60) {
        this.scannerReadoutText.setVisible(false);
        return;
      }
      const headerH = L.compact ? 20 : 26;
      const plotTop = sr.y + headerH + 12;
      const plotBottom = sr.y + sr.h - 14;
      const plotH = plotBottom - plotTop;
      const multiHit = this.scannerHits.length >= 2;
      const pulse = 0.75 + 0.25 * Math.sin(this.elapsedSec * 14);
      const beamCol = multiHit ? 16007006 : 2282478;
      const emitterLensY = L.railY + this.emitterSprite.displayHeight * 0.72;
      g.lineStyle(multiHit ? 10 : 7, beamCol, 0.22 * pulse);
      g.lineBetween(beamX, emitterLensY, beamX, plotBottom);
      g.lineStyle(multiHit ? 3.5 : 2.2, multiHit ? 16622767 : 10875900, 0.95);
      g.lineBetween(beamX, emitterLensY, beamX, plotBottom);
      for (const hit of this.scannerHits) {
        const py = plotTop + (4 - hit.y) / 8 * plotH;
        if (multiHit) {
          const r = 11 + Math.sin(this.elapsedSec * 16) * 3;
          g.lineStyle(2.5, 16478597, 0.95);
          g.strokeCircle(beamX, py, r);
          g.fillStyle(16007006, 0.45);
          g.fillCircle(beamX, py, 6);
          g.fillStyle(16707722, 1);
          g.fillCircle(beamX, py, 3);
        } else {
          g.lineStyle(2, 3462041, 0.9);
          g.strokeCircle(beamX, py, 9);
          g.fillStyle(7268279, 1);
          g.fillCircle(beamX, py, 3.5);
        }
      }
      const xFormatted = (Math.round(this.scannerX * 10) / 10).toFixed(1);
      const hitLabel = multiHit ? `x=${xFormatted} \xB7 ${this.scannerHits.length} HITS!` : `x=${xFormatted} \xB7 ${this.scannerHits.length} HIT`;
      this.scannerReadoutText.setOrigin(0.5, 0.5).setText(hitLabel).setColor(multiHit ? "#fda4af" : "#a5f3fc").setPosition(sr.x + sr.w * 0.53, sr.y + 4 + headerH * 0.5).setVisible(this.screen === "playing");
    }
    drawFeedbackOverlays() {
      const g = this.overlayGfx;
      g.clear();
      const L = this.layout;
      if (this.alarmFlashAlpha > 0) {
        g.fillStyle(14753096, this.alarmFlashAlpha * 0.32);
        g.fillRect(0, 0, L.w, L.h);
        g.lineStyle(8, 16007006, this.alarmFlashAlpha);
        g.strokeRect(4, 4, L.w - 8, L.h - 8);
      }
      for (const p of this.sparks) {
        const a = import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1);
        g.fillStyle(p.color, a);
        g.fillCircle(p.x, p.y, p.size * a);
      }
      if (this.screen === "playing" && this.unitPhase === "resolved" && this.stampAnimProgress > 0) {
        const sr = this.getActiveScreenRect();
        const cx = sr.x + sr.w * 0.5;
        const cy = sr.y + sr.h * 0.54;
        const easeScale = import_phaser.default.Math.Clamp(1.8 - this.stampAnimProgress * 0.8, 1, 1.8);
        const isPassStamp = this.lastStampedAsFunction;
        const label = this.lastResultCorrect ? isPassStamp ? "CERTIFIED:\nFUNCTION" : "REJECTED:\nNON-FUNCTION" : "ALARM:\nWRONG STAMP!";
        const color = this.lastResultCorrect ? isPassStamp ? "#34d399" : "#38bdf8" : "#fb7185";
        this.stampText.setText(label).setColor(color).setFontSize(L.compact ? "20px" : "28px").setPosition(cx, cy).setAngle(isPassStamp ? -7 : 7).setScale(easeScale).setVisible(true);
      } else {
        this.stampText.setVisible(false);
      }
      if (this.calloutTimer > 0 && this.screen === "playing") {
        const bw = Math.min(560, L.w - 32);
        const bh = L.compact ? 34 : 40;
        const bx = (L.w - bw) * 0.5;
        const by = L.topHudH + 8;
        g.fillStyle(this.calloutIsError ? 4982041 : 413243, 0.94);
        g.fillRoundedRect(bx, by, bw, bh, 8);
        g.lineStyle(2, this.calloutIsError ? 16478597 : 3462041, 0.9);
        g.strokeRoundedRect(bx, by, bw, bh, 8);
        this.calloutBannerText.setText(this.calloutText).setFontSize(L.compact ? "12px" : "14px").setPosition(L.w * 0.5, by + bh * 0.5).setVisible(true);
      } else {
        this.calloutBannerText.setVisible(false);
      }
      if (this.tierBannerTimer > 0 && this.screen === "playing") {
        this.tierUpText.setText(this.tierBannerText).setPosition(L.w * 0.5, L.topHudH + (this.calloutTimer > 0 ? 58 : 24)).setAlpha(Math.min(1, this.tierBannerTimer * 1.5)).setVisible(true);
      } else {
        this.tierUpText.setVisible(false);
      }
      for (let i = 0; i < this.popupTexts.length; i++) {
        const txt = this.popupTexts[i];
        const pop = this.scorePopups[i];
        if (pop) {
          txt.setText(pop.text).setColor(pop.color).setPosition(pop.x, pop.y).setAlpha(import_phaser.default.Math.Clamp(pop.life * 1.4, 0, 1)).setVisible(true);
        } else {
          txt.setVisible(false);
        }
      }
    }
    drawHudAndConsole() {
      const g = this.hudGfx;
      g.clear();
      const L = this.layout;
      const visible = this.screen === "playing";
      this.hudScoreText.setVisible(visible);
      this.hudBestText.setVisible(visible);
      this.hudStreakText.setVisible(visible);
      this.hudTierText.setVisible(visible);
      this.hudMuteText.setVisible(visible);
      this.passBtnLabel.setVisible(visible);
      this.rejectBtnLabel.setVisible(visible);
      this.hintText.setVisible(visible);
      const showKeys = visible && !this.isCoarsePointer && !L.compact;
      this.passBtnKey.setVisible(showKeys);
      this.rejectBtnKey.setVisible(showKeys);
      if (!visible) return;
      g.fillStyle(462879, 0.9);
      g.fillRect(0, 0, L.w, L.topHudH);
      g.lineStyle(1.5, 2282478, 0.35);
      g.lineBetween(0, L.topHudH, L.w, L.topHudH);
      const high = Math.max(this.callbacks?.getHighScore() ?? 0, this.score);
      this.hudScoreText.setText(`SCORE ${this.score}`);
      this.hudBestText.setText(`BEST ${high}`);
      const mult = this.getMultiplier();
      this.hudStreakText.setText(`STREAK ${this.streak} \xB7 x${mult}`).setColor(mult >= 3 ? "#fbbf24" : mult >= 2 ? "#34d399" : "#67e8f9");
      this.hudTierText.setText(`LVL ${this.tier + 1} \xB7 ${TIER_NAMES[this.tier].toUpperCase()}`);
      const lifeSpacing = L.compact ? 24 : 30;
      const lifeStartX = L.muteBtnRect.x - 16 - lifeSpacing * 2.5;
      const lifeY = L.topHudH * 0.5 + 2;
      for (let i = 0; i < 3; i++) {
        const lx = lifeStartX + i * lifeSpacing;
        const alive = i < this.lives;
        g.fillStyle(alive ? 1096065 : 1976635, alive ? 0.95 : 0.7);
        g.fillRoundedRect(lx - 9, lifeY - 10, 18, 20, 5);
        g.lineStyle(2, alive ? 7268279 : 4674921, 1);
        g.strokeRoundedRect(lx - 9, lifeY - 10, 18, 20, 5);
        if (alive) {
          g.fillStyle(15531509, 1);
          g.fillCircle(lx, lifeY, 3.5);
        }
      }
      const muted = this.callbacks?.audio.isMuted() ?? false;
      g.fillStyle(muted ? 3348518 : 926781, 0.95);
      g.fillRoundedRect(L.muteBtnRect.x, L.muteBtnRect.y, L.muteBtnRect.w, L.muteBtnRect.h, 7);
      g.lineStyle(1.5, muted ? 16478597 : 3718648, 0.75);
      g.strokeRoundedRect(L.muteBtnRect.x, L.muteBtnRect.y, L.muteBtnRect.w, L.muteBtnRect.h, 7);
      this.hudMuteText.setText(muted ? "MUTED" : "SFX ON").setColor(muted ? "#fda4af" : "#67e8f9");
      g.fillStyle(462879, 0.92);
      g.fillRect(0, L.h - L.bottomBarH, L.w, L.bottomBarH);
      g.lineStyle(1.5, 2282478, 0.35);
      g.lineBetween(0, L.h - L.bottomBarH, L.w, L.h - L.bottomBarH);
      if (this.currentUnit?.mode === "graph") {
        this.hintText.setText(
          this.isCoarsePointer ? "Drag across oscilloscope to sweep Vertical Line Scanner" : "Sweep Mouse or A/D / \u2190/\u2192 across graph \xB7 Vertical Line Test"
        );
      } else if (this.currentUnit?.mode === "mapping") {
        this.hintText.setText("Check if any Domain (x) node fires 2+ wires to different outputs");
      } else {
        this.hintText.setText("Check if any Input (x) repeats with a different Output (y)");
      }
      const bp = L.btnPassRect;
      g.fillStyle(this.btnPassHovered ? 366185 : 292951, 0.96);
      g.fillRoundedRect(bp.x, bp.y, bp.w, bp.h, 10);
      g.lineStyle(2.5, 3462041, 0.95);
      g.strokeRoundedRect(bp.x, bp.y, bp.w, bp.h, 10);
      const br = L.btnRejectRect;
      g.fillStyle(this.btnRejectHovered ? 14753096 : 12456508, 0.96);
      g.fillRoundedRect(br.x, br.y, br.w, br.h, 10);
      g.lineStyle(2.5, 16478597, 0.95);
      g.strokeRoundedRect(br.x, br.y, br.w, br.h, 10);
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        highScore: Math.max(this.callbacks?.getHighScore() ?? 0, this.score),
        lives: this.lives,
        streak: this.streak,
        multiplier: this.getMultiplier(),
        tier: this.tier,
        certifiedCount: this.certifiedCount,
        unitMode: this.currentUnit?.mode ?? null,
        unitIsFunction: this.currentUnit?.isFunction ?? null,
        unitGlitchy: this.currentUnit?.glitchy ?? false,
        scannerX: Math.round(this.scannerX * 100) / 100,
        scannerHits: this.scannerHits.length,
        player: {
          x: Math.round(this.inspectorSprite?.x ?? 0),
          y: Math.round(this.inspectorSprite?.y ?? 0)
        }
      };
    }
  };

  // src/main.ts
  var DEFAULT_RECORDS = {
    highScore: 0,
    bestStreak: 0
  };
  async function boot() {
    if (document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 1200))
      ]);
    }
    const audio = new LabAudio();
    void audio.preload();
    const saved = await loadState("function_lab_records", DEFAULT_RECORDS);
    let highScore = Number.isFinite(saved?.highScore) ? saved.highScore : 0;
    let bestStreak = Number.isFinite(saved?.bestStreak) ? saved.bestStreak : 0;
    const titleOverlay = document.getElementById("title-overlay");
    const gameoverOverlay = document.getElementById("gameover-overlay");
    const startBtn = document.getElementById("start-btn");
    const restartBtn = document.getElementById("restart-btn");
    const controlsHint = document.getElementById("controls-hint");
    const isCoarse = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    if (isCoarse && controlsHint) {
      controlsHint.textContent = "Drag across graph to sweep scanner \xB7 Tap FUNCTION or NON-FUNCTION to stamp";
    }
    const labScene = new LabScene();
    const startShift = () => {
      titleOverlay.classList.add("hidden");
      gameoverOverlay.classList.add("hidden");
      labScene.startNewShift();
    };
    labScene.configure({
      audio,
      getHighScore: () => highScore,
      onScoreUpdate: (score, streak) => {
        let dirty = false;
        if (score > highScore) {
          highScore = score;
          dirty = true;
        }
        if (streak > bestStreak) {
          bestStreak = streak;
          dirty = true;
        }
        if (dirty) {
          void saveState("function_lab_records", { highScore, bestStreak });
        }
      },
      onGameOver: (summary) => {
        if (summary.score > highScore) highScore = summary.score;
        if (summary.bestStreak > bestStreak) bestStreak = summary.bestStreak;
        void saveState("function_lab_records", { highScore, bestStreak });
        const elScore = document.getElementById("stat-score");
        const elBest = document.getElementById("stat-best");
        const elUnits = document.getElementById("stat-units");
        const elStreak = document.getElementById("stat-streak");
        const elTier = document.getElementById("gameover-tier");
        if (elScore) elScore.textContent = String(summary.score);
        if (elBest) elBest.textContent = String(highScore);
        if (elUnits) elUnits.textContent = `${summary.certifiedCount} / ${summary.totalInspected}`;
        if (elStreak) elStreak.textContent = String(summary.bestStreak);
        if (elTier) elTier.textContent = `Workbench Tier Reached: ${summary.tierName}`;
        gameoverOverlay.classList.remove("hidden");
      },
      onReady: () => {
        startBtn.disabled = false;
      }
    });
    startBtn.addEventListener("click", () => startShift());
    restartBtn.addEventListener("click", () => startShift());
    window.addEventListener("keydown", (evt) => {
      if (evt.code !== "Enter" && evt.code !== "Space") return;
      const titleVisible = !titleOverlay.classList.contains("hidden");
      const overVisible = !gameoverOverlay.classList.contains("hidden");
      if (titleVisible && !startBtn.disabled) {
        evt.preventDefault();
        startShift();
      } else if (overVisible) {
        evt.preventDefault();
        startShift();
      }
    });
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      backgroundColor: "#070d16",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [labScene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      game.canvas?.addEventListener("webglcontextlost", (ev) => {
        ev.preventDefault();
      });
    });
    window.game = {
      get state() {
        return labScene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          labScene.stepSimulation(dt);
        }
      },
      pause() {
        labScene.setPaused(true);
      },
      resume() {
        labScene.setPaused(false);
      },
      startGame() {
        startShift();
      },
      stamp(choiceIsFunction) {
        labScene.stampUnit(choiceIsFunction);
      },
      setScannerX(gridX) {
        labScene.setScannerX(gridX);
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXpWNVNobi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvcHV6emxlR2VuZXJhdG9yLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMYWJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgTGFiU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9MYWJTY2VuZSc7XG5pbXBvcnQgeyBTYXZlUmVjb3JkcywgU2hpZnRTdW1tYXJ5IH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEUzogU2F2ZVJlY29yZHMgPSB7XG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdFN0cmVhazogMCxcbn07XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIC8vIFdhaXQgZm9yIG9mZmxpbmUgQ2hha3JhUGV0Y2ggJiBTcGFjZU1vbm8gZm9udHMgYmVmb3JlIGRyYXdpbmcgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIGF3YWl0IFByb21pc2UucmFjZShbXG4gICAgICBkb2N1bWVudC5mb250cy5yZWFkeSxcbiAgICAgIG5ldyBQcm9taXNlPHZvaWQ+KChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDEyMDApKSxcbiAgICBdKTtcbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVSZWNvcmRzPignZnVuY3Rpb25fbGFiX3JlY29yZHMnLCBERUZBVUxUX1JFQ09SRFMpO1xuICBsZXQgaGlnaFNjb3JlID0gTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5oaWdoU2NvcmUpID8gc2F2ZWQuaGlnaFNjb3JlIDogMDtcbiAgbGV0IGJlc3RTdHJlYWsgPSBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LmJlc3RTdHJlYWspID8gc2F2ZWQuYmVzdFN0cmVhayA6IDA7XG5cbiAgY29uc3QgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIGNvbnN0IGdhbWVvdmVyT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci1vdmVybGF5JykhO1xuICBjb25zdCBzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgcmVzdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZXN0YXJ0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBjb250cm9sc0hpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbHMtaGludCcpO1xuXG4gIGNvbnN0IGlzQ29hcnNlID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcyA/PyBmYWxzZTtcbiAgaWYgKGlzQ29hcnNlICYmIGNvbnRyb2xzSGludCkge1xuICAgIGNvbnRyb2xzSGludC50ZXh0Q29udGVudCA9ICdEcmFnIGFjcm9zcyBncmFwaCB0byBzd2VlcCBzY2FubmVyIFx1MDBCNyBUYXAgRlVOQ1RJT04gb3IgTk9OLUZVTkNUSU9OIHRvIHN0YW1wJztcbiAgfVxuXG4gIGNvbnN0IGxhYlNjZW5lID0gbmV3IExhYlNjZW5lKCk7XG5cbiAgY29uc3Qgc3RhcnRTaGlmdCA9ICgpID0+IHtcbiAgICB0aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGxhYlNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgfTtcblxuICBsYWJTY2VuZS5jb25maWd1cmUoe1xuICAgIGF1ZGlvLFxuICAgIGdldEhpZ2hTY29yZTogKCkgPT4gaGlnaFNjb3JlLFxuICAgIG9uU2NvcmVVcGRhdGU6IChzY29yZSwgc3RyZWFrKSA9PiB7XG4gICAgICBsZXQgZGlydHkgPSBmYWxzZTtcbiAgICAgIGlmIChzY29yZSA+IGhpZ2hTY29yZSkge1xuICAgICAgICBoaWdoU2NvcmUgPSBzY29yZTtcbiAgICAgICAgZGlydHkgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKHN0cmVhayA+IGJlc3RTdHJlYWspIHtcbiAgICAgICAgYmVzdFN0cmVhayA9IHN0cmVhaztcbiAgICAgICAgZGlydHkgPSB0cnVlO1xuICAgICAgfVxuICAgICAgaWYgKGRpcnR5KSB7XG4gICAgICAgIHZvaWQgc2F2ZVN0YXRlKCdmdW5jdGlvbl9sYWJfcmVjb3JkcycsIHsgaGlnaFNjb3JlLCBiZXN0U3RyZWFrIH0pO1xuICAgICAgfVxuICAgIH0sXG4gICAgb25HYW1lT3ZlcjogKHN1bW1hcnk6IFNoaWZ0U3VtbWFyeSkgPT4ge1xuICAgICAgaWYgKHN1bW1hcnkuc2NvcmUgPiBoaWdoU2NvcmUpIGhpZ2hTY29yZSA9IHN1bW1hcnkuc2NvcmU7XG4gICAgICBpZiAoc3VtbWFyeS5iZXN0U3RyZWFrID4gYmVzdFN0cmVhaykgYmVzdFN0cmVhayA9IHN1bW1hcnkuYmVzdFN0cmVhaztcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdmdW5jdGlvbl9sYWJfcmVjb3JkcycsIHsgaGlnaFNjb3JlLCBiZXN0U3RyZWFrIH0pO1xuXG4gICAgICBjb25zdCBlbFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N0YXQtc2NvcmUnKTtcbiAgICAgIGNvbnN0IGVsQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0LWJlc3QnKTtcbiAgICAgIGNvbnN0IGVsVW5pdHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC11bml0cycpO1xuICAgICAgY29uc3QgZWxTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdC1zdHJlYWsnKTtcbiAgICAgIGNvbnN0IGVsVGllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnYW1lb3Zlci10aWVyJyk7XG4gICAgICBpZiAoZWxTY29yZSkgZWxTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdW1tYXJ5LnNjb3JlKTtcbiAgICAgIGlmIChlbEJlc3QpIGVsQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhoaWdoU2NvcmUpO1xuICAgICAgaWYgKGVsVW5pdHMpIGVsVW5pdHMudGV4dENvbnRlbnQgPSBgJHtzdW1tYXJ5LmNlcnRpZmllZENvdW50fSAvICR7c3VtbWFyeS50b3RhbEluc3BlY3RlZH1gO1xuICAgICAgaWYgKGVsU3RyZWFrKSBlbFN0cmVhay50ZXh0Q29udGVudCA9IFN0cmluZyhzdW1tYXJ5LmJlc3RTdHJlYWspO1xuICAgICAgaWYgKGVsVGllcikgZWxUaWVyLnRleHRDb250ZW50ID0gYFdvcmtiZW5jaCBUaWVyIFJlYWNoZWQ6ICR7c3VtbWFyeS50aWVyTmFtZX1gO1xuXG4gICAgICBnYW1lb3Zlck92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfSxcbiAgICBvblJlYWR5OiAoKSA9PiB7XG4gICAgICBzdGFydEJ0bi5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIH0sXG4gIH0pO1xuXG4gIHN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gc3RhcnRTaGlmdCgpKTtcbiAgcmVzdGFydEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHN0YXJ0U2hpZnQoKSk7XG5cbiAgLy8gQWxsb3cgRW50ZXIgb3IgU3BhY2Ugb24gdGl0bGUvZ2FtZW92ZXIgc2NyZWVucyB0byBzdGFydCBpbW1lZGlhdGVseVxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChldnQpID0+IHtcbiAgICBpZiAoZXZ0LmNvZGUgIT09ICdFbnRlcicgJiYgZXZ0LmNvZGUgIT09ICdTcGFjZScpIHJldHVybjtcbiAgICBjb25zdCB0aXRsZVZpc2libGUgPSAhdGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgY29uc3Qgb3ZlclZpc2libGUgPSAhZ2FtZW92ZXJPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJyk7XG4gICAgaWYgKHRpdGxlVmlzaWJsZSAmJiAhc3RhcnRCdG4uZGlzYWJsZWQpIHtcbiAgICAgIGV2dC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc3RhcnRTaGlmdCgpO1xuICAgIH0gZWxzZSBpZiAob3ZlclZpc2libGUpIHtcbiAgICAgIGV2dC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgc3RhcnRTaGlmdCgpO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcwZDE2JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW2xhYlNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoUGhhc2VyLkNvcmUuRXZlbnRzLlJFQURZLCAoKSA9PiB7XG4gICAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH0pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgdGVzdGluZyAmIGRlYnVnZ2luZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gbGFiU2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgbGFiU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBsYWJTY2VuZS5zZXRQYXVzZWQodHJ1ZSk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBsYWJTY2VuZS5zZXRQYXVzZWQoZmFsc2UpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc3RhcnRTaGlmdCgpO1xuICAgIH0sXG4gICAgc3RhbXAoY2hvaWNlSXNGdW5jdGlvbjogYm9vbGVhbikge1xuICAgICAgbGFiU2NlbmUuc3RhbXBVbml0KGNob2ljZUlzRnVuY3Rpb24pO1xuICAgIH0sXG4gICAgc2V0U2Nhbm5lclgoZ3JpZFg6IG51bWJlcikge1xuICAgICAgbGFiU2NlbmUuc2V0U2Nhbm5lclgoZ3JpZFgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIExhYkF1ZGlvIHtcbiAgcHJpdmF0ZSBtZ3I6IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBiZ21Mb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBsYXN0U2NhblNvdW5kTXMgPSAwO1xuICBwcml2YXRlIGxhc3RBbGVydFNvdW5kTXMgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdmdW5jdGlvbl9sYWJfbXV0ZWQnLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IHRoaXMubWdyLmxvYWQoeyBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2JnbS5tcDMnIH0pO1xuICAgICAgdGhpcy5iZ21Mb2FkZWQgPSByZXMubG9hZGVkLmluY2x1ZGVzKCdiZ20nKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHRoaXMuYmdtTG9hZGVkID0gZmFsc2U7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICh0aGlzLmJnbUxvYWRlZCkge1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNDUwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGNvbnN0IG5leHQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFuZXh0ICYmIHRoaXMuYmdtTG9hZGVkKSB7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiAyNTAgfSk7XG4gICAgfVxuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0Q3R4QW5kT3V0KCk6IHsgY3R4OiBBdWRpb0NvbnRleHQ7IG91dDogR2Fpbk5vZGUgfSB8IG51bGwge1xuICAgIGlmICh0aGlzLm1nci5pc011dGVkKCkpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGN0eCA9IHRoaXMubWdyLmNvbnRleHQ7XG4gICAgY29uc3Qgb3V0ID0gdGhpcy5tZ3Iuc2Z4R2FpbjtcbiAgICBpZiAoIWN0eCB8fCAhb3V0IHx8IGN0eC5zdGF0ZSAhPT0gJ3J1bm5pbmcnKSByZXR1cm4gbnVsbDtcbiAgICByZXR1cm4geyBjdHgsIG91dCB9O1xuICB9XG5cbiAgcHVibGljIHBsYXlTY2FubmVyTW92ZShpc0FsZXJ0OiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCBub3dNcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBpZiAoaXNBbGVydCkge1xuICAgICAgaWYgKG5vd01zIC0gdGhpcy5sYXN0QWxlcnRTb3VuZE1zIDwgMjIwKSByZXR1cm47XG4gICAgICB0aGlzLmxhc3RBbGVydFNvdW5kTXMgPSBub3dNcztcbiAgICAgIC8vIENyaXNwIGR1YWwtdG9uZSBsYXNlciBjb2xsaXNpb24gcGluZ1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAndHJpYW5nbGUnO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg4ODAsIHQpO1xuICAgICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDExODAsIHQgKyAwLjA4KTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4xOCwgdCArIDAuMDE1KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4xMyk7XG4gICAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQodCk7XG4gICAgICBvc2Muc3RvcCh0ICsgMC4xNCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKG5vd01zIC0gdGhpcy5sYXN0U2NhblNvdW5kTXMgPCA5NSkgcmV0dXJuO1xuICAgIHRoaXMubGFzdFNjYW5Tb3VuZE1zID0gbm93TXM7XG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDI0MCArIE1hdGgucmFuZG9tKCkgKiA1NSwgdCk7XG4gICAgb3NjLmZyZXF1ZW5jeS5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDMyMCwgdCArIDAuMDYpO1xuICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgdCk7XG4gICAgZy5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMDYsIHQgKyAwLjAxKTtcbiAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgdCArIDAuMDc1KTtcbiAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KHQpO1xuICAgIG9zYy5zdG9wKHQgKyAwLjA4KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5U3RhbXAoaXNGdW5jdGlvbjogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIC8vIFBuZXVtYXRpYyB0aHVkXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICd0cmlhbmdsZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZShpc0Z1bmN0aW9uID8gMTkwIDogMTUwLCB0KTtcbiAgICBvc2MuZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoNDgsIHQgKyAwLjEyKTtcbiAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4zNSwgdCk7XG4gICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjE0KTtcbiAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KHQpO1xuICAgIG9zYy5zdG9wKHQgKyAwLjE1KTtcblxuICAgIC8vIE1lY2hhbmljYWwgbGF0Y2ggY2xpY2tcbiAgICBjb25zdCBjbGljayA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgY29uc3QgY2cgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIGNsaWNrLnR5cGUgPSAnc3F1YXJlJztcbiAgICBjbGljay5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoaXNGdW5jdGlvbiA/IDYyMCA6IDQyMCwgdCk7XG4gICAgY2xpY2suZnJlcXVlbmN5LmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMjIwLCB0ICsgMC4wMzUpO1xuICAgIGNnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMiwgdCk7XG4gICAgY2cuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4wNCk7XG4gICAgY2xpY2suY29ubmVjdChjZykuY29ubmVjdChvdXQpO1xuICAgIGNsaWNrLnN0YXJ0KHQpO1xuICAgIGNsaWNrLnN0b3AodCArIDAuMDQ1KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5UGFzcyhzdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICBjb25zdCBzZW1pdG9uZUJvb3N0ID0gTWF0aC5taW4oc3RyZWFrLCA4KSAqIDAuNTtcbiAgICBjb25zdCBtdWx0ID0gTWF0aC5wb3coMiwgc2VtaXRvbmVCb29zdCAvIDEyKTtcbiAgICBjb25zdCBub3RlcyA9IFs1MjMuMjUgKiBtdWx0LCA2NTkuMjUgKiBtdWx0LCA3ODMuOTkgKiBtdWx0XTtcblxuICAgIG5vdGVzLmZvckVhY2goKGZyZXEsIGlkeCkgPT4ge1xuICAgICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgb3NjLnR5cGUgPSAnc2luZSc7XG4gICAgICBjb25zdCBzdGFydCA9IHQgKyBpZHggKiAwLjA1NTtcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZnJlcSwgc3RhcnQpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yLCBzdGFydCArIDAuMDE1KTtcbiAgICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCArIDAuMjIpO1xuICAgICAgb3NjLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgICAgb3NjLnN0YXJ0KHN0YXJ0KTtcbiAgICAgIG9zYy5zdG9wKHN0YXJ0ICsgMC4yNCk7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgcGxheUFsYXJtKCk6IHZvaWQge1xuICAgIGNvbnN0IGF1ZGlvID0gdGhpcy5nZXRDdHhBbmRPdXQoKTtcbiAgICBpZiAoIWF1ZGlvKSByZXR1cm47XG4gICAgY29uc3QgeyBjdHgsIG91dCB9ID0gYXVkaW87XG4gICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjsgaSsrKSB7XG4gICAgICBjb25zdCBzdGFydCA9IHQgKyBpICogMC4xNjtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3Nhd3Rvb3RoJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjIwIC0gaSAqIDM1LCBzdGFydCk7XG4gICAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDE0NSAtIGkgKiAyNSwgc3RhcnQgKyAwLjEzKTtcbiAgICAgIGcuZ2Fpbi5zZXRWYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQpO1xuICAgICAgZy5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAuMjIsIHN0YXJ0ICsgMC4wMTUpO1xuICAgICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHN0YXJ0ICsgMC4xNCk7XG4gICAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgICBvc2Muc3RhcnQoc3RhcnQpO1xuICAgICAgb3NjLnN0b3Aoc3RhcnQgKyAwLjE1KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheUdsaXRjaCgpOiB2b2lkIHtcbiAgICBjb25zdCBhdWRpbyA9IHRoaXMuZ2V0Q3R4QW5kT3V0KCk7XG4gICAgaWYgKCFhdWRpbykgcmV0dXJuO1xuICAgIGNvbnN0IHsgY3R4LCBvdXQgfSA9IGF1ZGlvO1xuICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG5cbiAgICBjb25zdCBvc2MgPSBjdHguY3JlYXRlT3NjaWxsYXRvcigpO1xuICAgIGNvbnN0IGcgPSBjdHguY3JlYXRlR2FpbigpO1xuICAgIG9zYy50eXBlID0gJ3NxdWFyZSc7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg5NDAsIHQpO1xuICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoMjgwLCB0ICsgMC4wMyk7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSgxMjYwLCB0ICsgMC4wNik7XG4gICAgb3NjLmZyZXF1ZW5jeS5zZXRWYWx1ZUF0VGltZSg0MTAsIHQgKyAwLjA5KTtcbiAgICBnLmdhaW4uc2V0VmFsdWVBdFRpbWUoMC4xMSwgdCk7XG4gICAgZy5nYWluLmV4cG9uZW50aWFsUmFtcFRvVmFsdWVBdFRpbWUoMC4wMDEsIHQgKyAwLjEzKTtcbiAgICBvc2MuY29ubmVjdChnKS5jb25uZWN0KG91dCk7XG4gICAgb3NjLnN0YXJ0KHQpO1xuICAgIG9zYy5zdG9wKHQgKyAwLjE0KTtcbiAgfVxuXG4gIHB1YmxpYyBwbGF5Q29udmV5b3IoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuXG4gICAgY29uc3Qgb3NjID0gY3R4LmNyZWF0ZU9zY2lsbGF0b3IoKTtcbiAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICBvc2MudHlwZSA9ICdzaW5lJztcbiAgICBvc2MuZnJlcXVlbmN5LnNldFZhbHVlQXRUaW1lKDExMCwgdCk7XG4gICAgb3NjLmZyZXF1ZW5jeS5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgxNjUsIHQgKyAwLjE4KTtcbiAgICBvc2MuZnJlcXVlbmN5LmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDEyNSwgdCArIDAuMyk7XG4gICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCB0KTtcbiAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4wOCwgdCArIDAuMDUpO1xuICAgIGcuZ2Fpbi5leHBvbmVudGlhbFJhbXBUb1ZhbHVlQXRUaW1lKDAuMDAxLCB0ICsgMC4zMik7XG4gICAgb3NjLmNvbm5lY3QoZykuY29ubmVjdChvdXQpO1xuICAgIG9zYy5zdGFydCh0KTtcbiAgICBvc2Muc3RvcCh0ICsgMC4zMyk7XG4gIH1cblxuICBwdWJsaWMgcGxheVVwZ3JhZGUoKTogdm9pZCB7XG4gICAgY29uc3QgYXVkaW8gPSB0aGlzLmdldEN0eEFuZE91dCgpO1xuICAgIGlmICghYXVkaW8pIHJldHVybjtcbiAgICBjb25zdCB7IGN0eCwgb3V0IH0gPSBhdWRpbztcbiAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgIGNvbnN0IG5vdGVzID0gWzQ0MCwgNTU0LjM3LCA2NTkuMjUsIDg4MF07XG4gICAgbm90ZXMuZm9yRWFjaCgoZiwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBzdGFydCA9IHQgKyBpZHggKiAwLjA2NTtcbiAgICAgIGNvbnN0IG9zYyA9IGN0eC5jcmVhdGVPc2NpbGxhdG9yKCk7XG4gICAgICBjb25zdCBnID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIG9zYy50eXBlID0gJ3RyaWFuZ2xlJztcbiAgICAgIG9zYy5mcmVxdWVuY3kuc2V0VmFsdWVBdFRpbWUoZiwgc3RhcnQpO1xuICAgICAgZy5nYWluLnNldFZhbHVlQXRUaW1lKDAuMDAxLCBzdGFydCk7XG4gICAgICBnLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMC4yMiwgc3RhcnQgKyAwLjAxNSk7XG4gICAgICBnLmdhaW4uZXhwb25lbnRpYWxSYW1wVG9WYWx1ZUF0VGltZSgwLjAwMSwgc3RhcnQgKyAwLjI1KTtcbiAgICAgIG9zYy5jb25uZWN0KGcpLmNvbm5lY3Qob3V0KTtcbiAgICAgIG9zYy5zdGFydChzdGFydCk7XG4gICAgICBvc2Muc3RvcChzdGFydCArIDAuMjYpO1xuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5pbXBvcnQgeyBnZXRHcmFwaEludGVyc2VjdGlvbnMsIFB1enpsZUdlbmVyYXRvciB9IGZyb20gJy4uL3B1enpsZUdlbmVyYXRvcic7XG5pbXBvcnQge1xuICBDb250cm9sbGVyVW5pdCxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFBvaW50MkQsXG4gIFNoaWZ0U3VtbWFyeSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIExhYlNjZW5lQ2FsbGJhY2tzIHtcbiAgYXVkaW86IExhYkF1ZGlvO1xuICBnZXRIaWdoU2NvcmU6ICgpID0+IG51bWJlcjtcbiAgb25TY29yZVVwZGF0ZTogKHNjb3JlOiBudW1iZXIsIHN0cmVhazogbnVtYmVyKSA9PiB2b2lkO1xuICBvbkdhbWVPdmVyOiAoc3VtbWFyeTogU2hpZnRTdW1tYXJ5KSA9PiB2b2lkO1xuICBvblJlYWR5OiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgTGF5b3V0TWV0cmljcyB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBjb21wYWN0OiBib29sZWFuO1xuICB0b3BIdWRIOiBudW1iZXI7XG4gIGJvdHRvbUJhckg6IG51bWJlcjtcbiAgY29udmV5b3JZOiBudW1iZXI7XG4gIGNoYXNzaXNYOiBudW1iZXI7XG4gIGNoYXNzaXNZOiBudW1iZXI7XG4gIGNoYXNzaXNTY2FsZTogbnVtYmVyO1xuICBzY3JlZW5SZWN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9O1xuICByYWlsWTogbnVtYmVyO1xuICBpbnNwZWN0b3JYOiBudW1iZXI7XG4gIGluc3BlY3Rvclk6IG51bWJlcjtcbiAgaW5zcGVjdG9yU2NhbGU6IG51bWJlcjtcbiAgYnRuUGFzc1JlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG4gIGJ0blJlamVjdFJlY3Q6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH07XG4gIG11dGVCdG5SZWN0OiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9O1xufVxuXG5pbnRlcmZhY2UgU3BhcmtQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xufVxuXG5jb25zdCBUSUVSX05BTUVTID0gW1xuICAnU3RhbmRhcmQgQmVuY2gnLFxuICAnQ2FsaWJyYXRlZCBPcHRpY3MnLFxuICAnSHlwZXItUHJlY2lzaW9uIEdyaWQnLFxuICAnTWFzdGVyIFFBIExhYicsXG5dIGFzIGNvbnN0O1xuXG5leHBvcnQgY2xhc3MgTGFiU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGNhbGxiYWNrcyE6IExhYlNjZW5lQ2FsbGJhY2tzO1xuICBwcml2YXRlIGdlbmVyYXRvciA9IG5ldyBQdXp6bGVHZW5lcmF0b3IoKTtcblxuICBwcml2YXRlIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBzdHJlYWsgPSAwO1xuICBwcml2YXRlIGJlc3RTdHJlYWsgPSAwO1xuICBwcml2YXRlIGNlcnRpZmllZENvdW50ID0gMDtcbiAgcHJpdmF0ZSB0b3RhbEluc3BlY3RlZCA9IDA7XG4gIHByaXZhdGUgdGllciA9IDA7XG4gIHByaXZhdGUgaXNQYXVzZWQgPSBmYWxzZTtcblxuICAvLyBDdXJyZW50IHVuaXQgJiBjb252ZXlvciBhbmltYXRpb24gc3RhdGVcbiAgcHJpdmF0ZSBjdXJyZW50VW5pdDogQ29udHJvbGxlclVuaXQgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSB1bml0UGhhc2U6ICdlbnRlcmluZycgfCAnYWN0aXZlJyB8ICdyZXNvbHZlZCcgPSAnZW50ZXJpbmcnO1xuICBwcml2YXRlIHVuaXRTbGlkZU9mZnNldCA9IDA7IC8vIHBpeGVscyBvZmZzZXQgZnJvbSBiYXkgY2VudGVyXG4gIHByaXZhdGUgdW5pdFRpbWVyID0gMDtcbiAgcHJpdmF0ZSByZXNvbHZlVGltZXIgPSAwO1xuICBwcml2YXRlIGxhc3RSZXN1bHRDb3JyZWN0ID0gdHJ1ZTtcbiAgcHJpdmF0ZSBsYXN0U3RhbXBlZEFzRnVuY3Rpb24gPSB0cnVlO1xuICBwcml2YXRlIHNob3dDb25mbGljdEhpZ2hsaWdodCA9IGZhbHNlO1xuXG4gIC8vIFNjYW5uZXIgc3RhdGVcbiAgcHJpdmF0ZSBzY2FubmVyWCA9IC0zLjI7IC8vIGdyaWQgeCBpbiBbLTUsIDVdXG4gIHByaXZhdGUgc2Nhbm5lckhpdHM6IFBvaW50MkRbXSA9IFtdO1xuICBwcml2YXRlIHBvaW50ZXJBY3RpdmVPblNjcmVlbiA9IGZhbHNlO1xuICBwcml2YXRlIGhvdmVyZWROb2RlSWR4ID0gLTE7XG4gIHByaXZhdGUgaG92ZXJlZFJvd0lkeCA9IC0xO1xuXG4gIC8vIEdsaXRjaCAmIHZpc3VhbCBqdWljZSBzdGF0ZVxuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuICBwcml2YXRlIGNvbnZleW9yU2Nyb2xsID0gMDtcbiAgcHJpdmF0ZSBnbGl0Y2hQaGFzZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSBpc0dsaXRjaGluZ05vdyA9IGZhbHNlO1xuICBwcml2YXRlIGdsaXRjaFNvdW5kUGxheWVkRm9yQ3ljbGUgPSBmYWxzZTtcbiAgcHJpdmF0ZSBhbGFybUZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIHN0YW1wQW5pbVByb2dyZXNzID0gMDtcbiAgcHJpdmF0ZSBjYWxsb3V0VGV4dCA9ICcnO1xuICBwcml2YXRlIGNhbGxvdXRJc0Vycm9yID0gZmFsc2U7XG4gIHByaXZhdGUgY2FsbG91dFRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0aWVyQmFubmVyVGV4dCA9ICcnO1xuICBwcml2YXRlIHRpZXJCYW5uZXJUaW1lciA9IDA7XG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBzY29yZVBvcHVwczogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdnk6IG51bWJlcjsgdGV4dDogc3RyaW5nOyBjb2xvcjogc3RyaW5nOyBsaWZlOiBudW1iZXIgfVtdID0gW107XG5cbiAgLy8gSW5wdXQga2V5c1xuICBwcml2YXRlIGN1cnNvcnM/OiBQaGFzZXIuVHlwZXMuSW5wdXQuS2V5Ym9hcmQuQ3Vyc29yS2V5cztcbiAgcHJpdmF0ZSBrZXlBPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlEPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXkxPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXkyPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlGPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlOPzogUGhhc2VyLklucHV0LktleWJvYXJkLktleTtcbiAgcHJpdmF0ZSBrZXlTcGFjZT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUga2V5TT86IFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXk7XG4gIHByaXZhdGUgcHJldkdhbWVwYWRCdXR0b25zID0geyBwYXNzOiBmYWxzZSwgcmVqZWN0OiBmYWxzZSB9O1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIC8vIFBoYXNlciBEaXNwbGF5IE9iamVjdHNcbiAgcHJpdmF0ZSBsYXlvdXQhOiBMYXlvdXRNZXRyaWNzO1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYmdWaWduZXR0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSB3b3JrYmVuY2hHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaW5zcGVjdG9yU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNoYXNzaXNTcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdW5pdEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBsYXNlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBlbWl0dGVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIG92ZXJsYXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaHVkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuXG4gIC8vIER5bmFtaWMgdGV4dCBwb29sc1xuICBwcml2YXRlIHVuaXRUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGh1ZFNjb3JlVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZEJlc3RUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkU3RyZWFrVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGh1ZFRpZXJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaHVkTXV0ZVRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB1bml0SGVhZGVyVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHVuaXRTdWJUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc2Nhbm5lclJlYWRvdXRUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgc3RhbXBUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgY2FsbG91dEJhbm5lclRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSB0aWVyVXBUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgaGludFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBwYXNzQnRuTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBwYXNzQnRuS2V5ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgcmVqZWN0QnRuTGFiZWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSByZWplY3RCdG5LZXkhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBwb3B1cFRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG5cbiAgcHJpdmF0ZSByZXNpemVIYW5kbGVyPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuICBwcml2YXRlIGJ0blBhc3NIb3ZlcmVkID0gZmFsc2U7XG4gIHByaXZhdGUgYnRuUmVqZWN0SG92ZXJlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnTGFiU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShjYWxsYmFja3M6IExhYlNjZW5lQ2FsbGJhY2tzKTogdm9pZCB7XG4gICAgdGhpcy5jYWxsYmFja3MgPSBjYWxsYmFja3M7XG4gIH1cblxuICBwdWJsaWMgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2xhYl9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvbGFiX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaW5zcGVjdG9yX2JvdCcsICdhc3NldHMvc3ByaXRlcy9pbnNwZWN0b3JfYm90LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY29udHJvbGxlcl9jaGFzc2lzJywgJ2Fzc2V0cy9zcHJpdGVzL2NvbnRyb2xsZXJfY2hhc3Npcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NjYW5uZXJfZW1pdHRlcicsICdhc3NldHMvc3ByaXRlcy9zY2FubmVyX2VtaXR0ZXIucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcyA/PyBmYWxzZTtcbiAgICB0aGlzLnJlc2V0UnVuU3RhdGUoKTtcbiAgICB0aGlzLnNjcmVlbiA9ICd0aXRsZSc7XG5cbiAgICAvLyBCYWNrZ3JvdW5kXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2xhYl9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5iZ1ZpZ25ldHRlID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxKTtcbiAgICB0aGlzLndvcmtiZW5jaEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBJbnNwZWN0b3IgY2hhcmFjdGVyXG4gICAgdGhpcy5pbnNwZWN0b3JTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdpbnNwZWN0b3JfYm90JylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDQpO1xuXG4gICAgLy8gQ29udHJvbGxlciBjaGFzc2lzICYgZHluYW1pYyBkaXNwbGF5XG4gICAgdGhpcy5jaGFzc2lzU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCAnY29udHJvbGxlcl9jaGFzc2lzJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy51bml0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg2KTtcblxuICAgIC8vIFVuaXQgc2NyZWVuIGhlYWRlciB0ZXh0c1xuICAgIHRoaXMudW5pdEhlYWRlclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICB9KVxuICAgICAgLnNldERlcHRoKDcpO1xuICAgIHRoaXMudW5pdFN1YlRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjOTRhM2I4JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDEsIDApXG4gICAgICAuc2V0RGVwdGgoNyk7XG5cbiAgICAvLyBTY2FubmVyIGJlYW0gJiBlbWl0dGVyIGNhcnJpYWdlXG4gICAgdGhpcy5sYXNlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMuZW1pdHRlclNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ3NjYW5uZXJfZW1pdHRlcicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC4xNSlcbiAgICAgIC5zZXREZXB0aCgxMSk7XG4gICAgdGhpcy5zY2FubmVyUmVhZG91dFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjZTBmMmZlJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MTUyNicsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNiwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDEyKVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gU3RhbXAgJiBmZWVkYmFjayBvdmVybGF5c1xuICAgIHRoaXMub3ZlcmxheUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTUpO1xuICAgIHRoaXMuc3RhbXBUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMjhweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICBhbGlnbjogJ2NlbnRlcicsXG4gICAgICAgIHN0cm9rZTogJyMwNDExMWQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDYsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNilcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuY2FsbG91dEJhbm5lclRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZlZjJmMicsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgd29yZFdyYXA6IHsgd2lkdGg6IDUyMCB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMTcpXG4gICAgICAuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICB0aGlzLnRpZXJVcFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNXB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZiYmYyNCcsXG4gICAgICAgIHN0cm9rZTogJyMwNTBkMWEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNylcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIEhVRCAmIEJvdHRvbSBBY3Rpb24gQ29uc29sZVxuICAgIHRoaXMuaHVkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy5odWRTY29yZVRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NDT1JFIDAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTZweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmMGZkZmYnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMCwgMC41KVxuICAgICAgLnNldERlcHRoKDIxKTtcblxuICAgIHRoaXMuaHVkQmVzdFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0JFU1QgMCcsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjN2RkM2ZjJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICB0aGlzLmh1ZFN0cmVha1RleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1NUUkVBSyAwIFx1MDBCNyB4MScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzM0ZDM5OScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICB0aGlzLmh1ZFRpZXJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdMVkwgMSBcdTAwQjcgU1RBTkRBUkQgQkVOQ0gnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmYmJmMjQnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjEpO1xuXG4gICAgdGhpcy5odWRNdXRlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnU0ZYIE9OJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIxKTtcblxuICAgIHRoaXMuaGludFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjOTNjNWZkJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIxKTtcblxuICAgIHRoaXMucGFzc0J0bkxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdcdTI3MTMgRlVOQ1RJT04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTlweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNlY2ZkZjUnLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjEpO1xuICAgIHRoaXMucGFzc0J0bktleSA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnWzEgLyBGXScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgY29sb3I6ICcjNmVlN2I3JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDIxKTtcblxuICAgIHRoaXMucmVqZWN0QnRuTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ1x1MjcxNSBOT04tRlVOQ1RJT04nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTlweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNmZmYxZjInLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoMjEpO1xuICAgIHRoaXMucmVqZWN0QnRuS2V5ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICdbMiAvIE4gLyBTUEFDRV0nLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZkYTRhZicsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgyMSk7XG5cbiAgICAvLyBQcmUtYWxsb2NhdGUgc21hbGwgcG9wdXAgdGV4dCBwb29sXG4gICAgdGhpcy5wb3B1cFRleHRzID0gW107XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgIHRoaXMucG9wdXBUZXh0cy5wdXNoKFxuICAgICAgICB0aGlzLmFkZFxuICAgICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgICAgICAgIHN0cm9rZTogJyMwNDExMWQnLFxuICAgICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgICAgIH0pXG4gICAgICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgICAgICAuc2V0RGVwdGgoMjIpXG4gICAgICAgICAgLnNldFZpc2libGUoZmFsc2UpXG4gICAgICApO1xuICAgIH1cblxuICAgIHRoaXMuc2V0dXBJbnB1dHMoKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIExvYWQgYW4gaWRsZSBkZW1vIHVuaXQgYmVoaW5kIHRoZSB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLmN1cnJlbnRVbml0ID0gdGhpcy5nZW5lcmF0b3IubmV4dFVuaXQoMCk7XG4gICAgdGhpcy51bml0UGhhc2UgPSAnYWN0aXZlJztcbiAgICB0aGlzLnVuaXRTbGlkZU9mZnNldCA9IDA7XG4gICAgdGhpcy5yZWJ1aWxkVW5pdFRleHRMYWJlbHMoKTtcblxuICAgIHRoaXMucmVzaXplSGFuZGxlciA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhclVuaXRUZXh0TGFiZWxzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8ub25SZWFkeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXR1cElucHV0cygpOiB2b2lkIHtcbiAgICBjb25zdCBrYiA9IHRoaXMuaW5wdXQua2V5Ym9hcmQ7XG4gICAgaWYgKGtiKSB7XG4gICAgICB0aGlzLmN1cnNvcnMgPSBrYi5jcmVhdGVDdXJzb3JLZXlzKCk7XG4gICAgICB0aGlzLmtleUEgPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLkEpO1xuICAgICAgdGhpcy5rZXlEID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5EKTtcbiAgICAgIHRoaXMua2V5MSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuT05FKTtcbiAgICAgIHRoaXMua2V5MiA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuVFdPKTtcbiAgICAgIHRoaXMua2V5RiA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuRik7XG4gICAgICB0aGlzLmtleU4gPSBrYi5hZGRLZXkoUGhhc2VyLklucHV0LktleWJvYXJkLktleUNvZGVzLk4pO1xuICAgICAgdGhpcy5rZXlTcGFjZSA9IGtiLmFkZEtleShQaGFzZXIuSW5wdXQuS2V5Ym9hcmQuS2V5Q29kZXMuU1BBQ0UpO1xuICAgICAgdGhpcy5rZXlNID0ga2IuYWRkS2V5KFBoYXNlci5JbnB1dC5LZXlib2FyZC5LZXlDb2Rlcy5NKTtcblxuICAgICAga2Iub24oJ2tleWRvd24nLCAoZXZ0OiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICAgIGlmIChldnQucmVwZWF0KSByZXR1cm47XG4gICAgICAgIGlmIChldnQuY29kZSA9PT0gJ0tleU0nKSB7XG4gICAgICAgICAgdGhpcy5jYWxsYmFja3M/LmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgICAgICBpZiAoZXZ0LmNvZGUgPT09ICdEaWdpdDEnIHx8IGV2dC5jb2RlID09PSAnS2V5RicpIHtcbiAgICAgICAgICB0aGlzLnN0YW1wVW5pdCh0cnVlKTtcbiAgICAgICAgfSBlbHNlIGlmIChldnQuY29kZSA9PT0gJ0RpZ2l0MicgfHwgZXZ0LmNvZGUgPT09ICdLZXlOJyB8fCBldnQuY29kZSA9PT0gJ1NwYWNlJykge1xuICAgICAgICAgIHRoaXMuc3RhbXBVbml0KGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmIChwb2ludGVyLndhc1RvdWNoKSB7XG4gICAgICAgIHRoaXMuaXNDb2Fyc2VQb2ludGVyID0gdHJ1ZTtcbiAgICAgIH1cbiAgICAgIHRoaXMuY2FsbGJhY2tzPy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgICBpZiAodGhpcy5oaXRSZWN0KHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLmxheW91dC5tdXRlQnRuUmVjdCkpIHtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/LmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzUGF1c2VkKSByZXR1cm47XG5cbiAgICAgIGlmICh0aGlzLmhpdFJlY3QocG9pbnRlci54LCBwb2ludGVyLnksIHRoaXMubGF5b3V0LmJ0blBhc3NSZWN0KSkge1xuICAgICAgICB0aGlzLnN0YW1wVW5pdCh0cnVlKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMuaGl0UmVjdChwb2ludGVyLngsIHBvaW50ZXIueSwgdGhpcy5sYXlvdXQuYnRuUmVqZWN0UmVjdCkpIHtcbiAgICAgICAgdGhpcy5zdGFtcFVuaXQoZmFsc2UpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIHNjcmVlbiBpbnRlcmFjdGlvbiAoc2Nhbm5lciBzd2VlcCBvciBub2RlL3JvdyBoaWdobGlnaHQpXG4gICAgICBjb25zdCBzciA9IHRoaXMuZ2V0QWN0aXZlU2NyZWVuUmVjdCgpO1xuICAgICAgaWYgKHRoaXMuaGl0UmVjdChwb2ludGVyLngsIHBvaW50ZXIueSwgc3IpKSB7XG4gICAgICAgIHRoaXMucG9pbnRlckFjdGl2ZU9uU2NyZWVuID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5oYW5kbGVTY3JlZW5Qb2ludGVyKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICB0aGlzLmJ0blBhc3NIb3ZlcmVkID0gdGhpcy5oaXRSZWN0KHBvaW50ZXIueCwgcG9pbnRlci55LCB0aGlzLmxheW91dC5idG5QYXNzUmVjdCk7XG4gICAgICB0aGlzLmJ0blJlamVjdEhvdmVyZWQgPSB0aGlzLmhpdFJlY3QocG9pbnRlci54LCBwb2ludGVyLnksIHRoaXMubGF5b3V0LmJ0blJlamVjdFJlY3QpO1xuXG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzUGF1c2VkKSByZXR1cm47XG4gICAgICBjb25zdCBzciA9IHRoaXMuZ2V0QWN0aXZlU2NyZWVuUmVjdCgpO1xuICAgICAgY29uc3QgaW5zaWRlID0gdGhpcy5oaXRSZWN0KHBvaW50ZXIueCwgcG9pbnRlci55LCBzcik7XG4gICAgICBpZiAoaW5zaWRlIHx8ICh0aGlzLnBvaW50ZXJBY3RpdmVPblNjcmVlbiAmJiBwb2ludGVyLmlzRG93bikpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVTY3JlZW5Qb2ludGVyKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuaG92ZXJlZE5vZGVJZHggPSAtMTtcbiAgICAgICAgdGhpcy5ob3ZlcmVkUm93SWR4ID0gLTE7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJBY3RpdmVPblNjcmVlbiA9IGZhbHNlO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTY3JlZW5Qb2ludGVyKHB4OiBudW1iZXIsIHB5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFVuaXQpIHJldHVybjtcbiAgICBjb25zdCBzciA9IHRoaXMuZ2V0QWN0aXZlU2NyZWVuUmVjdCgpO1xuICAgIGNvbnN0IHBsb3RQYWRYID0gTWF0aC5tYXgoMjQsIHNyLncgKiAwLjA4NSk7XG4gICAgY29uc3QgcGxvdExlZnQgPSBzci54ICsgcGxvdFBhZFg7XG4gICAgY29uc3QgcGxvdFcgPSBzci53IC0gcGxvdFBhZFggKiAyO1xuXG4gICAgaWYgKHRoaXMuY3VycmVudFVuaXQubW9kZSA9PT0gJ2dyYXBoJykge1xuICAgICAgY29uc3Qgbm9ybSA9IFBoYXNlci5NYXRoLkNsYW1wKChweCAtIHBsb3RMZWZ0KSAvIE1hdGgubWF4KDEsIHBsb3RXKSwgMCwgMSk7XG4gICAgICBjb25zdCBuZXh0WCA9IC01ICsgbm9ybSAqIDEwO1xuICAgICAgaWYgKE1hdGguYWJzKG5leHRYIC0gdGhpcy5zY2FubmVyWCkgPiAwLjA0KSB7XG4gICAgICAgIHRoaXMuc2Nhbm5lclggPSBuZXh0WDtcbiAgICAgICAgdGhpcy51cGRhdGVTY2FubmVySW50ZXJzZWN0aW9ucyh0cnVlKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudFVuaXQubW9kZSA9PT0gJ21hcHBpbmcnICYmIHRoaXMuY3VycmVudFVuaXQubWFwcGluZykge1xuICAgICAgY29uc3QgY291bnQgPSB0aGlzLmN1cnJlbnRVbml0Lm1hcHBpbmcuaW5wdXRzLmxlbmd0aDtcbiAgICAgIGNvbnN0IGNvbnRlbnRUb3AgPSBzci55ICsgc3IuaCAqIDAuMjQ7XG4gICAgICBjb25zdCBjb250ZW50SCA9IHNyLmggKiAwLjY4O1xuICAgICAgbGV0IGJlc3QgPSAtMTtcbiAgICAgIGxldCBiZXN0RGlzdCA9IDQyO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICAgIGNvbnN0IG55ID0gY29udGVudFRvcCArICgoaSArIDAuNSkgLyBjb3VudCkgKiBjb250ZW50SDtcbiAgICAgICAgY29uc3QgZCA9IE1hdGguYWJzKHB5IC0gbnkpO1xuICAgICAgICBpZiAoZCA8IGJlc3REaXN0KSB7XG4gICAgICAgICAgYmVzdERpc3QgPSBkO1xuICAgICAgICAgIGJlc3QgPSBpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmhvdmVyZWROb2RlSWR4ID0gYmVzdDtcbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudFVuaXQubW9kZSA9PT0gJ3RhYmxlJyAmJiB0aGlzLmN1cnJlbnRVbml0LnRhYmxlKSB7XG4gICAgICBjb25zdCBjb3VudCA9IHRoaXMuY3VycmVudFVuaXQudGFibGUucm93cy5sZW5ndGg7XG4gICAgICBjb25zdCBjb250ZW50VG9wID0gc3IueSArIHNyLmggKiAwLjI5O1xuICAgICAgY29uc3QgY29udGVudEggPSBzci5oICogMC42NDtcbiAgICAgIGNvbnN0IGlkeCA9IE1hdGguZmxvb3IoKChweSAtIGNvbnRlbnRUb3ApIC8gTWF0aC5tYXgoMSwgY29udGVudEgpKSAqIGNvdW50KTtcbiAgICAgIHRoaXMuaG92ZXJlZFJvd0lkeCA9IGlkeCA+PSAwICYmIGlkeCA8IGNvdW50ID8gaWR4IDogLTE7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoaXRSZWN0KHB4OiBudW1iZXIsIHB5OiBudW1iZXIsIHI6IHsgeDogbnVtYmVyOyB5OiBudW1iZXI7IHc6IG51bWJlcjsgaDogbnVtYmVyIH0pOiBib29sZWFuIHtcbiAgICByZXR1cm4gcHggPj0gci54ICYmIHB4IDw9IHIueCArIHIudyAmJiBweSA+PSByLnkgJiYgcHkgPD0gci55ICsgci5oO1xuICB9XG5cbiAgcHJpdmF0ZSByZXNldFJ1blN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMubGl2ZXMgPSAzO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuY2VydGlmaWVkQ291bnQgPSAwO1xuICAgIHRoaXMudG90YWxJbnNwZWN0ZWQgPSAwO1xuICAgIHRoaXMudGllciA9IDA7XG4gICAgdGhpcy5pc1BhdXNlZCA9IGZhbHNlO1xuICAgIHRoaXMuc2Nhbm5lclggPSAtMy40O1xuICAgIHRoaXMuc2Nhbm5lckhpdHMgPSBbXTtcbiAgICB0aGlzLmhvdmVyZWROb2RlSWR4ID0gLTE7XG4gICAgdGhpcy5ob3ZlcmVkUm93SWR4ID0gLTE7XG4gICAgdGhpcy5jYWxsb3V0VGltZXIgPSAwO1xuICAgIHRoaXMudGllckJhbm5lclRpbWVyID0gMDtcbiAgICB0aGlzLmFsYXJtRmxhc2hBbHBoYSA9IDA7XG4gICAgdGhpcy5zcGFya3MgPSBbXTtcbiAgICB0aGlzLnNjb3JlUG9wdXBzID0gW107XG4gICAgdGhpcy5nZW5lcmF0b3IucmVzZXQoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydE5ld1NoaWZ0KCk6IHZvaWQge1xuICAgIHRoaXMuY2FsbGJhY2tzPy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMucmVzZXRSdW5TdGF0ZSgpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc3RhbXBUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuY2FsbG91dEJhbm5lclRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy50aWVyVXBUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuc3Bhd25OZXh0VW5pdCgpO1xuICB9XG5cbiAgcHVibGljIHNldFBhdXNlZChwYXVzZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmlzUGF1c2VkID0gcGF1c2VkO1xuICB9XG5cbiAgcHVibGljIHNldFNjYW5uZXJYKGdyaWRYOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNjYW5uZXJYID0gUGhhc2VyLk1hdGguQ2xhbXAoZ3JpZFgsIC01LCA1KTtcbiAgICB0aGlzLnVwZGF0ZVNjYW5uZXJJbnRlcnNlY3Rpb25zKGZhbHNlKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRNdWx0aXBsaWVyKCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDEwKSByZXR1cm4gNDtcbiAgICBpZiAodGhpcy5zdHJlYWsgPj0gNikgcmV0dXJuIDM7XG4gICAgaWYgKHRoaXMuc3RyZWFrID49IDMpIHJldHVybiAyO1xuICAgIHJldHVybiAxO1xuICB9XG5cbiAgcHJpdmF0ZSBjb21wdXRlVGllcihzdHJlYWs6IG51bWJlcik6IG51bWJlciB7XG4gICAgaWYgKHN0cmVhayA+PSAxMCkgcmV0dXJuIDM7XG4gICAgaWYgKHN0cmVhayA+PSA2KSByZXR1cm4gMjtcbiAgICBpZiAoc3RyZWFrID49IDMpIHJldHVybiAxO1xuICAgIHJldHVybiAwO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bk5leHRVbml0KCk6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudFVuaXQgPSB0aGlzLmdlbmVyYXRvci5uZXh0VW5pdCh0aGlzLnN0cmVhayk7XG4gICAgdGhpcy51bml0UGhhc2UgPSAnZW50ZXJpbmcnO1xuICAgIHRoaXMudW5pdFNsaWRlT2Zmc2V0ID0gTWF0aC5tYXgodGhpcy5sYXlvdXQudyAqIDAuNjIsIDQyMCk7XG4gICAgdGhpcy51bml0VGltZXIgPSB0aGlzLmN1cnJlbnRVbml0LnRpbWVMaW1pdDtcbiAgICB0aGlzLnJlc29sdmVUaW1lciA9IDA7XG4gICAgdGhpcy5zaG93Q29uZmxpY3RIaWdobGlnaHQgPSBmYWxzZTtcbiAgICB0aGlzLnN0YW1wQW5pbVByb2dyZXNzID0gMDtcbiAgICB0aGlzLnN0YW1wVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnNjYW5uZXJYID0gLTMuNjtcbiAgICB0aGlzLmhvdmVyZWROb2RlSWR4ID0gLTE7XG4gICAgdGhpcy5ob3ZlcmVkUm93SWR4ID0gLTE7XG4gICAgdGhpcy5nbGl0Y2hQaGFzZVRpbWVyID0gMDtcbiAgICB0aGlzLmlzR2xpdGNoaW5nTm93ID0gdGhpcy5jdXJyZW50VW5pdC5nbGl0Y2h5O1xuICAgIHRoaXMuZ2xpdGNoU291bmRQbGF5ZWRGb3JDeWNsZSA9IGZhbHNlO1xuXG4gICAgdGhpcy5yZWJ1aWxkVW5pdFRleHRMYWJlbHMoKTtcbiAgICB0aGlzLnVwZGF0ZVNjYW5uZXJJbnRlcnNlY3Rpb25zKGZhbHNlKTtcbiAgICB0aGlzLmNhbGxiYWNrcz8uYXVkaW8ucGxheUNvbnZleW9yKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhbXBVbml0KGNob2ljZUlzRnVuY3Rpb246IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmlzUGF1c2VkIHx8ICF0aGlzLmN1cnJlbnRVbml0KSByZXR1cm47XG4gICAgaWYgKHRoaXMudW5pdFBoYXNlID09PSAncmVzb2x2ZWQnKSByZXR1cm47XG5cbiAgICAvLyBBbGxvdyBzdGFtcGluZyBldmVuIGR1cmluZyB0aGUgbGFzdCBiaXQgb2YgZW50ZXJpbmcgc28gY29udHJvbHMgZmVlbCB1bHRyYS1zbmFwcHlcbiAgICB0aGlzLnVuaXRTbGlkZU9mZnNldCA9IDA7XG4gICAgdGhpcy51bml0UGhhc2UgPSAncmVzb2x2ZWQnO1xuICAgIHRoaXMubGFzdFN0YW1wZWRBc0Z1bmN0aW9uID0gY2hvaWNlSXNGdW5jdGlvbjtcbiAgICB0aGlzLnN0YW1wQW5pbVByb2dyZXNzID0gMC4wMTtcbiAgICB0aGlzLnRvdGFsSW5zcGVjdGVkKys7XG5cbiAgICBjb25zdCBjb3JyZWN0ID0gY2hvaWNlSXNGdW5jdGlvbiA9PT0gdGhpcy5jdXJyZW50VW5pdC5pc0Z1bmN0aW9uO1xuICAgIHRoaXMubGFzdFJlc3VsdENvcnJlY3QgPSBjb3JyZWN0O1xuXG4gICAgdGhpcy5jYWxsYmFja3M/LmF1ZGlvLnBsYXlTdGFtcChjaG9pY2VJc0Z1bmN0aW9uKTtcblxuICAgIGNvbnN0IHNyID0gdGhpcy5nZXRBY3RpdmVTY3JlZW5SZWN0KCk7XG4gICAgY29uc3QgY3ggPSBzci54ICsgc3IudyAqIDAuNTtcbiAgICBjb25zdCBjeSA9IHNyLnkgKyBzci5oICogMC41MjtcblxuICAgIGlmIChjb3JyZWN0KSB7XG4gICAgICB0aGlzLnN0cmVhaysrO1xuICAgICAgaWYgKHRoaXMuc3RyZWFrID4gdGhpcy5iZXN0U3RyZWFrKSB0aGlzLmJlc3RTdHJlYWsgPSB0aGlzLnN0cmVhaztcbiAgICAgIHRoaXMuY2VydGlmaWVkQ291bnQrKztcbiAgICAgIGNvbnN0IG11bHQgPSB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICAgIGNvbnN0IHNwZWVkQm9udXMgPSBNYXRoLnJvdW5kKE1hdGgubWF4KDAsIHRoaXMudW5pdFRpbWVyKSAqIDUpO1xuICAgICAgY29uc3QgcHRzID0gKDEwMCArIHNwZWVkQm9udXMpICogbXVsdDtcbiAgICAgIHRoaXMuc2NvcmUgKz0gcHRzO1xuXG4gICAgICBjb25zdCBwcmV2VGllciA9IHRoaXMudGllcjtcbiAgICAgIHRoaXMudGllciA9IHRoaXMuY29tcHV0ZVRpZXIodGhpcy5zdHJlYWspO1xuICAgICAgaWYgKHRoaXMudGllciA+IHByZXZUaWVyKSB7XG4gICAgICAgIHRoaXMudGllckJhbm5lclRleHQgPSBgV09SS0JFTkNIIFVQR1JBREVEOiAke1RJRVJfTkFNRVNbdGhpcy50aWVyXS50b1VwcGVyQ2FzZSgpfSFgO1xuICAgICAgICB0aGlzLnRpZXJCYW5uZXJUaW1lciA9IDIuNjtcbiAgICAgICAgdGhpcy5jYWxsYmFja3M/LmF1ZGlvLnBsYXlVcGdyYWRlKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8uYXVkaW8ucGxheVBhc3ModGhpcy5zdHJlYWspO1xuICAgICAgfVxuXG4gICAgICB0aGlzLmNhbGxiYWNrcz8ub25TY29yZVVwZGF0ZSh0aGlzLnNjb3JlLCB0aGlzLnN0cmVhayk7XG4gICAgICB0aGlzLnJlc29sdmVUaW1lciA9IDAuODU7XG4gICAgICB0aGlzLnNwYXduU3BhcmtzKGN4LCBjeSwgY2hvaWNlSXNGdW5jdGlvbiA/IDB4MzRkMzk5IDogMHgzOGJkZjgsIDE2KTtcbiAgICAgIHRoaXMuc3Bhd25TY29yZVBvcHVwKGN4LCBjeSAtIDI2LCBgKyR7cHRzfSR7bXVsdCA+IDEgPyBgICh4JHttdWx0fSlgIDogJyd9YCwgJyMzNGQzOTknKTtcbiAgICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoMTQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmhhbmRsZU1pc3Rha2UodGhpcy5jdXJyZW50VW5pdC5yZWFzb24pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlTWlzdGFrZShyZWFzb25UZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnRpZXIgPSAwO1xuICAgIHRoaXMuc2hvd0NvbmZsaWN0SGlnaGxpZ2h0ID0gdHJ1ZTtcbiAgICB0aGlzLmFsYXJtRmxhc2hBbHBoYSA9IDAuNTU7XG4gICAgdGhpcy5jYWxsb3V0VGV4dCA9IHJlYXNvblRleHQ7XG4gICAgdGhpcy5jYWxsb3V0SXNFcnJvciA9IHRydWU7XG4gICAgdGhpcy5jYWxsb3V0VGltZXIgPSAzLjI7XG4gICAgdGhpcy5yZXNvbHZlVGltZXIgPSAxLjk1O1xuXG4gICAgLy8gSWYgZ3JhcGggbm9uLWZ1bmN0aW9uLCBzbmFwIGxhc2VyIGRpcmVjdGx5IHRvIGNvbmZsaWN0WCBzbyBwbGF5ZXIgc2VlcyB0aGUgZXhhY3QgMiBoaXRzIVxuICAgIGlmICh0aGlzLmN1cnJlbnRVbml0Py5tb2RlID09PSAnZ3JhcGgnICYmIHRoaXMuY3VycmVudFVuaXQuZ3JhcGg/LmNvbmZsaWN0WCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICB0aGlzLnNjYW5uZXJYID0gdGhpcy5jdXJyZW50VW5pdC5ncmFwaC5jb25mbGljdFg7XG4gICAgICB0aGlzLnVwZGF0ZVNjYW5uZXJJbnRlcnNlY3Rpb25zKGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLmNhbGxiYWNrcz8uYXVkaW8ucGxheUFsYXJtKCk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwOCk7XG4gICAgaWYgKG5hdmlnYXRvci52aWJyYXRlKSBuYXZpZ2F0b3IudmlicmF0ZShbMzAsIDQwLCAzMF0pO1xuXG4gICAgY29uc3Qgc3IgPSB0aGlzLmdldEFjdGl2ZVNjcmVlblJlY3QoKTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKHNyLnggKyBzci53ICogMC41LCBzci55ICsgc3IuaCAqIDAuNSwgMHhmNDNmNWUsIDI0KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGFuZyA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IHNwZCA9IDcwICsgTWF0aC5yYW5kb20oKSAqIDIyMDtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQgLSA0MCxcbiAgICAgICAgbGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIG1heExpZmU6IDAuNzUsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TY29yZVBvcHVwKHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnNjb3JlUG9wdXBzLnB1c2goeyB4LCB5LCB2eTogLTUyLCB0ZXh0LCBjb2xvciwgbGlmZTogMS4wIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTY2FubmVySW50ZXJzZWN0aW9ucyhwbGF5QXVkaW86IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFVuaXQgfHwgdGhpcy5jdXJyZW50VW5pdC5tb2RlICE9PSAnZ3JhcGgnIHx8ICF0aGlzLmN1cnJlbnRVbml0LmdyYXBoKSB7XG4gICAgICB0aGlzLnNjYW5uZXJIaXRzID0gW107XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHByZXZDb3VudCA9IHRoaXMuc2Nhbm5lckhpdHMubGVuZ3RoO1xuICAgIHRoaXMuc2Nhbm5lckhpdHMgPSBnZXRHcmFwaEludGVyc2VjdGlvbnModGhpcy5jdXJyZW50VW5pdC5ncmFwaCwgdGhpcy5zY2FubmVyWCk7XG4gICAgaWYgKHBsYXlBdWRpbykge1xuICAgICAgY29uc3QgaXNBbGVydCA9IHRoaXMuc2Nhbm5lckhpdHMubGVuZ3RoID49IDI7XG4gICAgICBpZiAoaXNBbGVydCAmJiBwcmV2Q291bnQgPCAyKSB7XG4gICAgICAgIHRoaXMuY2FsbGJhY2tzPy5hdWRpby5wbGF5U2Nhbm5lck1vdmUodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmNhbGxiYWNrcz8uYXVkaW8ucGxheVNjYW5uZXJNb3ZlKGZhbHNlKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGNsZWFyVW5pdFRleHRMYWJlbHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB0IG9mIHRoaXMudW5pdFRleHRzKSB7XG4gICAgICB0LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy51bml0VGV4dHMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFVuaXRUZXh0TGFiZWxzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJVbml0VGV4dExhYmVscygpO1xuICAgIGlmICghdGhpcy5jdXJyZW50VW5pdCkgcmV0dXJuO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IHRoaXMubGF5b3V0Py5jb21wYWN0ID8/IGZhbHNlO1xuICAgIGNvbnN0IGxhYmVsRm9udCA9IGNvbXBhY3QgPyAnMTJweCcgOiAnMTVweCc7XG4gICAgY29uc3Qgc21hbGxGb250ID0gY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4JztcblxuICAgIGlmICh0aGlzLmN1cnJlbnRVbml0Lm1vZGUgPT09ICdtYXBwaW5nJyAmJiB0aGlzLmN1cnJlbnRVbml0Lm1hcHBpbmcpIHtcbiAgICAgIC8vIEhlYWRlciBsYWJlbHMgKyBub2RlIHZhbHVlIGxhYmVsc1xuICAgICAgdGhpcy51bml0VGV4dHMucHVzaChcbiAgICAgICAgdGhpcy5hZGQudGV4dCgwLCAwLCAnRE9NQUlOICh4KScsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBzbWFsbEZvbnQsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KSxcbiAgICAgICAgdGhpcy5hZGQudGV4dCgwLCAwLCAnUkFOR0UgKHkpJywge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6IHNtYWxsRm9udCxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyMzNGQzOTknLFxuICAgICAgICB9KS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDgpXG4gICAgICApO1xuICAgICAgZm9yIChjb25zdCB2YWwgb2YgdGhpcy5jdXJyZW50VW5pdC5tYXBwaW5nLmlucHV0cykge1xuICAgICAgICB0aGlzLnVuaXRUZXh0cy5wdXNoKFxuICAgICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgU3RyaW5nKHZhbCksIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogbGFiZWxGb250LFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyNmMGZkZmYnLFxuICAgICAgICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOSlcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgdmFsIG9mIHRoaXMuY3VycmVudFVuaXQubWFwcGluZy5vdXRwdXRzKSB7XG4gICAgICAgIHRoaXMudW5pdFRleHRzLnB1c2goXG4gICAgICAgICAgdGhpcy5hZGQudGV4dCgwLCAwLCBTdHJpbmcodmFsKSwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiBsYWJlbEZvbnQsXG4gICAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2YwZmRmZicsXG4gICAgICAgICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg5KVxuICAgICAgICApO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50VW5pdC5tb2RlID09PSAndGFibGUnICYmIHRoaXMuY3VycmVudFVuaXQudGFibGUpIHtcbiAgICAgIHRoaXMudW5pdFRleHRzLnB1c2goXG4gICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgJ0lOUFVUICh4KScsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBzbWFsbEZvbnQsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KSxcbiAgICAgICAgdGhpcy5hZGQudGV4dCgwLCAwLCAnT1VUUFVUICh5KScsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBzbWFsbEZvbnQsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjMzRkMzk5JyxcbiAgICAgICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg4KVxuICAgICAgKTtcbiAgICAgIGZvciAoY29uc3Qgcm93IG9mIHRoaXMuY3VycmVudFVuaXQudGFibGUucm93cykge1xuICAgICAgICB0aGlzLnVuaXRUZXh0cy5wdXNoKFxuICAgICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgU3RyaW5nKHJvdy54KSwge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiBsYWJlbEZvbnQsXG4gICAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2UwZjJmZScsXG4gICAgICAgICAgfSkuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg5KSxcbiAgICAgICAgICB0aGlzLmFkZC50ZXh0KDAsIDAsIFN0cmluZyhyb3cueSksIHtcbiAgICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgICBmb250U2l6ZTogbGFiZWxGb250LFxuICAgICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgICBjb2xvcjogJyNlMGYyZmUnLFxuICAgICAgICAgIH0pLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoOSlcbiAgICAgICAgKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuY3VycmVudFVuaXQubW9kZSA9PT0gJ2dyYXBoJykge1xuICAgICAgLy8gQXhpcyBsYWJlbHMgeCBhbmQgeVxuICAgICAgdGhpcy51bml0VGV4dHMucHVzaChcbiAgICAgICAgdGhpcy5hZGQudGV4dCgwLCAwLCAneCcsIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICAgIGZvbnRTaXplOiBzbWFsbEZvbnQsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjN2RkM2ZjJyxcbiAgICAgICAgfSkuc2V0T3JpZ2luKDEsIDAuNSkuc2V0RGVwdGgoOCksXG4gICAgICAgIHRoaXMuYWRkLnRleHQoMCwgMCwgJ3knLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogc21hbGxGb250LFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnIzdkZDNmYycsXG4gICAgICAgIH0pLnNldE9yaWdpbigwLjUsIDApLnNldERlcHRoKDgpXG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb21wYWN0ID0gaCA8IDQ4MCB8fCB3IDwgNjQwO1xuICAgIGNvbnN0IHRvcEh1ZEggPSBjb21wYWN0ID8gNDQgOiA1NjtcbiAgICBjb25zdCBib3R0b21CYXJIID0gY29tcGFjdCA/IDYyIDogODI7XG4gICAgY29uc3QgbWlkVG9wID0gdG9wSHVkSCArIChjb21wYWN0ID8gMTAgOiAxOCk7XG4gICAgY29uc3QgbWlkQm90dG9tID0gaCAtIGJvdHRvbUJhckggLSAoY29tcGFjdCA/IDYgOiAxMik7XG4gICAgY29uc3QgbWlkSCA9IE1hdGgubWF4KDE2MCwgbWlkQm90dG9tIC0gbWlkVG9wKTtcblxuICAgIGNvbnN0IGNvbnZleW9yWSA9IG1pZEJvdHRvbSAtIChjb21wYWN0ID8gMTYgOiAyNCk7XG4gICAgY29uc3QgcmFpbFNwYWNlID0gY29tcGFjdCA/IDI4IDogNDY7XG4gICAgY29uc3QgYXZhaWxDaGFzc2lzSCA9IE1hdGgubWF4KDEyMCwgY29udmV5b3JZIC0gKG1pZFRvcCArIHJhaWxTcGFjZSkpO1xuXG4gICAgLy8gY29udHJvbGxlcl9jaGFzc2lzLnBuZyBpcyA1MTJ4NTEyOyBvcGFxdWUgYm9keSBoZWlnaHQgaXMgMzQ1cHggKHkwPTE2Mi4uNTA3KSwgd2lkdGggNDYzcHhcbiAgICBjb25zdCBtYXhTY2FsZUJ5SCA9IGF2YWlsQ2hhc3Npc0ggLyAzNTI7XG4gICAgY29uc3QgbWF4U2NhbGVCeVcgPSAodyAqICh3ID4gODYwID8gMC42MiA6IDAuNzgpKSAvIDQ4MDtcbiAgICBjb25zdCBjaGFzc2lzU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLm1pbihtYXhTY2FsZUJ5SCwgbWF4U2NhbGVCeVcpLCAwLjUyLCAxLjQ4KTtcblxuICAgIGNvbnN0IGhhc0luc3BlY3RvclJvb20gPSB3ID49IDY2MDtcbiAgICBjb25zdCBjaGFzc2lzWCA9IGhhc0luc3BlY3RvclJvb20gPyB3ICogMC41NiA6IHcgKiAwLjU7XG4gICAgLy8gQm90dG9tIG9mIGNoYXNzaXMgc2l0cyBhdCBjaGFzc2lzWSArICg1MDcgLSAyNTYpICogY2hhc3Npc1NjYWxlID0gY29udmV5b3JZXG4gICAgY29uc3QgY2hhc3Npc1kgPSBjb252ZXlvclkgLSAyNTEgKiBjaGFzc2lzU2NhbGU7XG5cbiAgICAvLyBFeGFjdCBzY3JlZW4gYmV6ZWwgaW5zaWRlIDUxMng1MTIgdGV4dHVyZTogeDA9OTIsIHkwPTIyNSwgdz0zMjcsIGg9MjEwXG4gICAgY29uc3Qgc2NyZWVuUmVjdCA9IHtcbiAgICAgIHg6IGNoYXNzaXNYICsgKDkyIC0gMjU2KSAqIGNoYXNzaXNTY2FsZSxcbiAgICAgIHk6IGNoYXNzaXNZICsgKDIyNSAtIDI1NikgKiBjaGFzc2lzU2NhbGUsXG4gICAgICB3OiAzMjcgKiBjaGFzc2lzU2NhbGUsXG4gICAgICBoOiAyMTAgKiBjaGFzc2lzU2NhbGUsXG4gICAgfTtcblxuICAgIGNvbnN0IHJhaWxZID0gTWF0aC5tYXgobWlkVG9wICsgNiwgY2hhc3Npc1kgKyAoMTYyIC0gMjU2KSAqIGNoYXNzaXNTY2FsZSAtIChjb21wYWN0ID8gMTggOiAzMCkpO1xuXG4gICAgLy8gUUEgSW5zcGVjdG9yIG9uIHRoZSBsZWZ0XG4gICAgY29uc3QgaW5zcGVjdG9yU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgobWlkSCAqIDAuNjgpIC8gMzgwLCAwLjM0LCAwLjg0KTtcbiAgICBjb25zdCBpbnNwZWN0b3JYID0gTWF0aC5tYXgoNTQsIGNoYXNzaXNYIC0gMjQ1ICogY2hhc3Npc1NjYWxlIC0gNjQgKiBpbnNwZWN0b3JTY2FsZSk7XG4gICAgY29uc3QgaW5zcGVjdG9yWSA9IGNvbnZleW9yWSArIChjb21wYWN0ID8gMTYgOiAyNCk7XG5cbiAgICAvLyBCb3R0b20gc3RhbXAgYnV0dG9uc1xuICAgIGNvbnN0IGJ0bkdhcCA9IGNvbXBhY3QgPyAxMiA6IDIyO1xuICAgIGNvbnN0IGJ0blcgPSBNYXRoLm1pbihjb21wYWN0ID8gMjEwIDogMjgwLCAodyAtIDMyIC0gYnRuR2FwKSAvIDIpO1xuICAgIGNvbnN0IGJ0bkggPSBjb21wYWN0ID8gNDggOiA1ODtcbiAgICBjb25zdCBidG5ZID0gaCAtIGJvdHRvbUJhckggKyAoYm90dG9tQmFySCAtIGJ0bkgpICogMC41O1xuICAgIGNvbnN0IHRvdGFsQnRuVyA9IGJ0blcgKiAyICsgYnRuR2FwO1xuICAgIGNvbnN0IGJ0blN0YXJ0WCA9ICh3IC0gdG90YWxCdG5XKSAqIDAuNTtcblxuICAgIGNvbnN0IG11dGVXID0gY29tcGFjdCA/IDc0IDogODQ7XG4gICAgY29uc3QgbXV0ZUggPSBjb21wYWN0ID8gMzIgOiAzNjtcblxuICAgIHRoaXMubGF5b3V0ID0ge1xuICAgICAgdyxcbiAgICAgIGgsXG4gICAgICBjb21wYWN0LFxuICAgICAgdG9wSHVkSCxcbiAgICAgIGJvdHRvbUJhckgsXG4gICAgICBjb252ZXlvclksXG4gICAgICBjaGFzc2lzWCxcbiAgICAgIGNoYXNzaXNZLFxuICAgICAgY2hhc3Npc1NjYWxlLFxuICAgICAgc2NyZWVuUmVjdCxcbiAgICAgIHJhaWxZLFxuICAgICAgaW5zcGVjdG9yWCxcbiAgICAgIGluc3BlY3RvclksXG4gICAgICBpbnNwZWN0b3JTY2FsZSxcbiAgICAgIGJ0blBhc3NSZWN0OiB7IHg6IGJ0blN0YXJ0WCwgeTogYnRuWSwgdzogYnRuVywgaDogYnRuSCB9LFxuICAgICAgYnRuUmVqZWN0UmVjdDogeyB4OiBidG5TdGFydFggKyBidG5XICsgYnRuR2FwLCB5OiBidG5ZLCB3OiBidG5XLCBoOiBidG5IIH0sXG4gICAgICBtdXRlQnRuUmVjdDogeyB4OiB3IC0gbXV0ZVcgLSAxNCwgeTogKHRvcEh1ZEggLSBtdXRlSCkgKiAwLjUgKyA0LCB3OiBtdXRlVywgaDogbXV0ZUggfSxcbiAgICB9O1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnVGV4ID0gdGhpcy50ZXh0dXJlcy5nZXQoJ2xhYl9iZycpLmdldFNvdXJjZUltYWdlKCk7XG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyBiZ1RleC53aWR0aCwgaCAvIGJnVGV4LmhlaWdodCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gU3VidGxlIGRhcmsgdmlnbmV0dGUgZm9yIGNyaXNwIGZvcmVncm91bmQgY29udHJhc3RcbiAgICB0aGlzLmJnVmlnbmV0dGUuY2xlYXIoKTtcbiAgICB0aGlzLmJnVmlnbmV0dGUuZmlsbFN0eWxlKDB4MDQwYTE0LCAwLjQyKTtcbiAgICB0aGlzLmJnVmlnbmV0dGUuZmlsbFJlY3QoMCwgMCwgdywgaCk7XG5cbiAgICAvLyBJbnNwZWN0b3IgcGxhY2VtZW50XG4gICAgdGhpcy5pbnNwZWN0b3JTcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbihpbnNwZWN0b3JYLCBpbnNwZWN0b3JZKVxuICAgICAgLnNldFNjYWxlKGluc3BlY3RvclNjYWxlKVxuICAgICAgLnNldFZpc2libGUoaGFzSW5zcGVjdG9yUm9vbSk7XG5cbiAgICAvLyBDaGFzc2lzIGJhc2Ugc2NhbGVcbiAgICB0aGlzLmNoYXNzaXNTcHJpdGUuc2V0U2NhbGUoY2hhc3Npc1NjYWxlKTtcblxuICAgIC8vIEVtaXR0ZXIgc2NhbGVcbiAgICB0aGlzLmVtaXR0ZXJTcHJpdGUuc2V0U2NhbGUoUGhhc2VyLk1hdGguQ2xhbXAoY2hhc3Npc1NjYWxlICogMC4yNCwgMC4xNCwgMC4zNCkpO1xuXG4gICAgLy8gSFVEIHRleHQgcG9zaXRpb25zXG4gICAgY29uc3QgaHVkQ2VudGVyWSA9IHRvcEh1ZEggKiAwLjUgKyAzO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0XG4gICAgICAuc2V0UG9zaXRpb24oMTgsIGNvbXBhY3QgPyBodWRDZW50ZXJZIC0gNyA6IGh1ZENlbnRlclkgLSA4KVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTRweCcgOiAnMThweCcpO1xuICAgIHRoaXMuaHVkQmVzdFRleHRcbiAgICAgIC5zZXRQb3NpdGlvbigxOCwgY29tcGFjdCA/IGh1ZENlbnRlclkgKyA5IDogaHVkQ2VudGVyWSArIDExKVxuICAgICAgLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcpO1xuXG4gICAgdGhpcy5odWRTdHJlYWtUZXh0XG4gICAgICAuc2V0UG9zaXRpb24odyAqIDAuNSwgY29tcGFjdCA/IGh1ZENlbnRlclkgLSA3IDogaHVkQ2VudGVyWSAtIDgpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4Jyk7XG4gICAgdGhpcy5odWRUaWVyVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHcgKiAwLjUsIGNvbXBhY3QgPyBodWRDZW50ZXJZICsgOSA6IGh1ZENlbnRlclkgKyAxMSlcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEwcHgnIDogJzEycHgnKTtcblxuICAgIHRoaXMuaHVkTXV0ZVRleHQuc2V0UG9zaXRpb24oXG4gICAgICB0aGlzLmxheW91dC5tdXRlQnRuUmVjdC54ICsgdGhpcy5sYXlvdXQubXV0ZUJ0blJlY3QudyAqIDAuNSxcbiAgICAgIHRoaXMubGF5b3V0Lm11dGVCdG5SZWN0LnkgKyB0aGlzLmxheW91dC5tdXRlQnRuUmVjdC5oICogMC41XG4gICAgKTtcblxuICAgIC8vIEFjdGlvbiBidXR0b24gbGFiZWxzXG4gICAgY29uc3Qgc2hvd0tleXMgPSAhdGhpcy5pc0NvYXJzZVBvaW50ZXIgJiYgIWNvbXBhY3Q7XG4gICAgdGhpcy5wYXNzQnRuTGFiZWxcbiAgICAgIC5zZXRQb3NpdGlvbihcbiAgICAgICAgdGhpcy5sYXlvdXQuYnRuUGFzc1JlY3QueCArIGJ0blcgKiAwLjUsXG4gICAgICAgIHRoaXMubGF5b3V0LmJ0blBhc3NSZWN0LnkgKyBidG5IICogKHNob3dLZXlzID8gMC4zOCA6IDAuNSlcbiAgICAgIClcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzE1cHgnIDogJzE5cHgnKTtcbiAgICB0aGlzLnBhc3NCdG5LZXlcbiAgICAgIC5zZXRQb3NpdGlvbihcbiAgICAgICAgdGhpcy5sYXlvdXQuYnRuUGFzc1JlY3QueCArIGJ0blcgKiAwLjUsXG4gICAgICAgIHRoaXMubGF5b3V0LmJ0blBhc3NSZWN0LnkgKyBidG5IICogMC43NlxuICAgICAgKVxuICAgICAgLnNldFZpc2libGUoc2hvd0tleXMpO1xuXG4gICAgdGhpcy5yZWplY3RCdG5MYWJlbFxuICAgICAgLnNldFBvc2l0aW9uKFxuICAgICAgICB0aGlzLmxheW91dC5idG5SZWplY3RSZWN0LnggKyBidG5XICogMC41LFxuICAgICAgICB0aGlzLmxheW91dC5idG5SZWplY3RSZWN0LnkgKyBidG5IICogKHNob3dLZXlzID8gMC4zOCA6IDAuNSlcbiAgICAgIClcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzE1cHgnIDogJzE5cHgnKTtcbiAgICB0aGlzLnJlamVjdEJ0bktleVxuICAgICAgLnNldFBvc2l0aW9uKFxuICAgICAgICB0aGlzLmxheW91dC5idG5SZWplY3RSZWN0LnggKyBidG5XICogMC41LFxuICAgICAgICB0aGlzLmxheW91dC5idG5SZWplY3RSZWN0LnkgKyBidG5IICogMC43NlxuICAgICAgKVxuICAgICAgLnNldFZpc2libGUoc2hvd0tleXMpO1xuXG4gICAgdGhpcy5oaW50VGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHcgKiAwLjUsIGJ0blkgLSAoY29tcGFjdCA/IDcgOiAxMCkpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4Jyk7XG5cbiAgICB0aGlzLmNhbGxvdXRCYW5uZXJUZXh0LnNldFdvcmRXcmFwV2lkdGgoTWF0aC5taW4oNTQwLCB3IC0gNDgpKTtcblxuICAgIGlmICh0aGlzLmN1cnJlbnRVbml0KSB7XG4gICAgICB0aGlzLnJlYnVpbGRVbml0VGV4dExhYmVscygpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0QWN0aXZlU2NyZWVuUmVjdCgpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5sYXlvdXQuc2NyZWVuUmVjdC54ICsgdGhpcy51bml0U2xpZGVPZmZzZXQsXG4gICAgICB5OiB0aGlzLmxheW91dC5zY3JlZW5SZWN0LnksXG4gICAgICB3OiB0aGlzLmxheW91dC5zY3JlZW5SZWN0LncsXG4gICAgICBoOiB0aGlzLmxheW91dC5zY3JlZW5SZWN0LmgsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgY2xhbXBlZER0ID0gTWF0aC5taW4oTWF0aC5tYXgoZHQsIDApLCAwLjEpO1xuICAgIHRoaXMuZWxhcHNlZFNlYyArPSBjbGFtcGVkRHQ7XG5cbiAgICAvLyBHZW50bGUgaWRsZSBhbmltYXRpb24gb24gdGl0bGUgc2NyZWVuXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmNvbnZleW9yU2Nyb2xsICs9IGNsYW1wZWREdCAqIDI0O1xuICAgICAgdGhpcy5zY2FubmVyWCA9IE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDEuMSkgKiAzLjg7XG4gICAgICB0aGlzLnVwZGF0ZVNjYW5uZXJJbnRlcnNlY3Rpb25zKGZhbHNlKTtcbiAgICAgIHRoaXMucmVuZGVyRnJhbWUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5pc1BhdXNlZCB8fCB0aGlzLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5yZW5kZXJGcmFtZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENvbnZleW9yIHNwZWVkIHNjYWxlcyB3aXRoIHdvcmtiZW5jaCB0aWVyXG4gICAgY29uc3QgdGllclNwZWVkID0gMSArIHRoaXMudGllciAqIDAuMjI7XG4gICAgY29uc3QgYmVsdFNwZWVkID0gdGhpcy51bml0UGhhc2UgPT09ICdhY3RpdmUnID8gMTggKiB0aWVyU3BlZWQgOiAxOTAgKiB0aWVyU3BlZWQ7XG4gICAgdGhpcy5jb252ZXlvclNjcm9sbCArPSBjbGFtcGVkRHQgKiBiZWx0U3BlZWQ7XG5cbiAgICAvLyBLZXlib2FyZCAmIEdhbWVwYWQgc2Nhbm5lciBtb3ZlbWVudFxuICAgIHRoaXMucG9sbENvbnRpbnVvdXNDb250cm9scyhjbGFtcGVkRHQpO1xuXG4gICAgLy8gVXBkYXRlIHVuaXQgcGhhc2VcbiAgICBpZiAodGhpcy5jdXJyZW50VW5pdCkge1xuICAgICAgaWYgKHRoaXMudW5pdFBoYXNlID09PSAnZW50ZXJpbmcnKSB7XG4gICAgICAgIHRoaXMudW5pdFNsaWRlT2Zmc2V0ID0gTWF0aC5tYXgoMCwgdGhpcy51bml0U2xpZGVPZmZzZXQgLSBjbGFtcGVkRHQgKiAxMjUwICogdGllclNwZWVkKTtcbiAgICAgICAgaWYgKHRoaXMudW5pdFNsaWRlT2Zmc2V0IDw9IDAuNSkge1xuICAgICAgICAgIHRoaXMudW5pdFNsaWRlT2Zmc2V0ID0gMDtcbiAgICAgICAgICB0aGlzLnVuaXRQaGFzZSA9ICdhY3RpdmUnO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKHRoaXMudW5pdFBoYXNlID09PSAnYWN0aXZlJykge1xuICAgICAgICB0aGlzLnVuaXRUaW1lciAtPSBjbGFtcGVkRHQ7XG4gICAgICAgIGlmICh0aGlzLnVuaXRUaW1lciA8PSAwKSB7XG4gICAgICAgICAgdGhpcy51bml0VGltZXIgPSAwO1xuICAgICAgICAgIHRoaXMudW5pdFBoYXNlID0gJ3Jlc29sdmVkJztcbiAgICAgICAgICB0aGlzLmxhc3RSZXN1bHRDb3JyZWN0ID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5sYXN0U3RhbXBlZEFzRnVuY3Rpb24gPSBmYWxzZTtcbiAgICAgICAgICB0aGlzLnRvdGFsSW5zcGVjdGVkKys7XG4gICAgICAgICAgdGhpcy5oYW5kbGVNaXN0YWtlKGBJbnNwZWN0aW9uIHRpbWVkIG91dCEgJHt0aGlzLmN1cnJlbnRVbml0LnJlYXNvbn1gKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICh0aGlzLnVuaXRQaGFzZSA9PT0gJ3Jlc29sdmVkJykge1xuICAgICAgICB0aGlzLnN0YW1wQW5pbVByb2dyZXNzID0gTWF0aC5taW4oMSwgdGhpcy5zdGFtcEFuaW1Qcm9ncmVzcyArIGNsYW1wZWREdCAqIDYuNSk7XG4gICAgICAgIHRoaXMucmVzb2x2ZVRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgICAgaWYgKHRoaXMucmVzb2x2ZVRpbWVyIDw9IDAuMzUgJiYgdGhpcy5sYXN0UmVzdWx0Q29ycmVjdCkge1xuICAgICAgICAgIHRoaXMudW5pdFNsaWRlT2Zmc2V0IC09IGNsYW1wZWREdCAqIDEzNTAgKiB0aWVyU3BlZWQ7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5yZXNvbHZlVGltZXIgPD0gMC40NSAmJiAhdGhpcy5sYXN0UmVzdWx0Q29ycmVjdCkge1xuICAgICAgICAgIHRoaXMudW5pdFNsaWRlT2Zmc2V0IC09IGNsYW1wZWREdCAqIDExMDA7XG4gICAgICAgIH1cbiAgICAgICAgaWYgKHRoaXMucmVzb2x2ZVRpbWVyIDw9IDApIHtcbiAgICAgICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnRyaWdnZXJHYW1lT3ZlcigpO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cbiAgICAgICAgICB0aGlzLnNwYXduTmV4dFVuaXQoKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICAvLyBHbGl0Y2ggcHVsc2Ugc2NoZWR1bGluZ1xuICAgICAgaWYgKHRoaXMuY3VycmVudFVuaXQuZ2xpdGNoeSAmJiB0aGlzLnVuaXRQaGFzZSA9PT0gJ2FjdGl2ZScpIHtcbiAgICAgICAgdGhpcy5nbGl0Y2hQaGFzZVRpbWVyICs9IGNsYW1wZWREdDtcbiAgICAgICAgY29uc3QgY3ljbGUgPSB0aGlzLmdsaXRjaFBoYXNlVGltZXIgJSAzLjg7XG4gICAgICAgIGNvbnN0IGFjdGl2ZUdsaXRjaCA9IGN5Y2xlIDwgMC44NTtcbiAgICAgICAgaWYgKGFjdGl2ZUdsaXRjaCAmJiAhdGhpcy5nbGl0Y2hTb3VuZFBsYXllZEZvckN5Y2xlKSB7XG4gICAgICAgICAgdGhpcy5nbGl0Y2hTb3VuZFBsYXllZEZvckN5Y2xlID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLmNhbGxiYWNrcz8uYXVkaW8ucGxheUdsaXRjaCgpO1xuICAgICAgICB9IGVsc2UgaWYgKCFhY3RpdmVHbGl0Y2gpIHtcbiAgICAgICAgICB0aGlzLmdsaXRjaFNvdW5kUGxheWVkRm9yQ3ljbGUgPSBmYWxzZTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLmlzR2xpdGNoaW5nTm93ID0gYWN0aXZlR2xpdGNoO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5pc0dsaXRjaGluZ05vdyA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIERlY2F5IGZlZWRiYWNrIHRpbWVyc1xuICAgIGlmICh0aGlzLmFsYXJtRmxhc2hBbHBoYSA+IDApIHtcbiAgICAgIHRoaXMuYWxhcm1GbGFzaEFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5hbGFybUZsYXNoQWxwaGEgLSBjbGFtcGVkRHQgKiAxLjYpO1xuICAgIH1cbiAgICBpZiAodGhpcy5jYWxsb3V0VGltZXIgPiAwKSB7XG4gICAgICB0aGlzLmNhbGxvdXRUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuY2FsbG91dFRpbWVyIC0gY2xhbXBlZER0KTtcbiAgICB9XG4gICAgaWYgKHRoaXMudGllckJhbm5lclRpbWVyID4gMCkge1xuICAgICAgdGhpcy50aWVyQmFubmVyVGltZXIgPSBNYXRoLm1heCgwLCB0aGlzLnRpZXJCYW5uZXJUaW1lciAtIGNsYW1wZWREdCk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcC54ICs9IHAudnggKiBjbGFtcGVkRHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHAudnkgKz0gMzgwICogY2xhbXBlZER0O1xuICAgICAgcC5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChwLmxpZmUgPD0gMCkgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBzY29yZSBwb3B1cHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5zY29yZVBvcHVwcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcG9wID0gdGhpcy5zY29yZVBvcHVwc1tpXTtcbiAgICAgIHBvcC55ICs9IHBvcC52eSAqIGNsYW1wZWREdDtcbiAgICAgIHBvcC5saWZlIC09IGNsYW1wZWREdDtcbiAgICAgIGlmIChwb3AubGlmZSA8PSAwKSB0aGlzLnNjb3JlUG9wdXBzLnNwbGljZShpLCAxKTtcbiAgICB9XG5cbiAgICB0aGlzLnJlbmRlckZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIHBvbGxDb250aW51b3VzQ29udHJvbHMoZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGxldCBtb3ZlRGlyID0gMDtcbiAgICBpZiAodGhpcy5jdXJzb3JzPy5sZWZ0LmlzRG93biB8fCB0aGlzLmtleUE/LmlzRG93bikgbW92ZURpciAtPSAxO1xuICAgIGlmICh0aGlzLmN1cnNvcnM/LnJpZ2h0LmlzRG93biB8fCB0aGlzLmtleUQ/LmlzRG93bikgbW92ZURpciArPSAxO1xuXG4gICAgLy8gSGFyZHdhcmUgZ2FtZXBhZCBzdXBwb3J0XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcz8uKCk7XG4gICAgaWYgKHBhZHMpIHtcbiAgICAgIGZvciAoY29uc3QgcGFkIG9mIHBhZHMpIHtcbiAgICAgICAgaWYgKCFwYWQpIGNvbnRpbnVlO1xuICAgICAgICBjb25zdCBheGlzWCA9IHBhZC5heGVzWzBdID8/IDA7XG4gICAgICAgIGlmIChNYXRoLmFicyhheGlzWCkgPiAwLjI1KSBtb3ZlRGlyICs9IE1hdGguc2lnbihheGlzWCk7XG4gICAgICAgIGlmIChwYWQuYnV0dG9uc1sxNF0/LnByZXNzZWQpIG1vdmVEaXIgLT0gMTtcbiAgICAgICAgaWYgKHBhZC5idXR0b25zWzE1XT8ucHJlc3NlZCkgbW92ZURpciArPSAxO1xuICAgICAgICBjb25zdCBwYXNzRG93biA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMF0/LnByZXNzZWQgfHwgcGFkLmJ1dHRvbnNbMl0/LnByZXNzZWQpO1xuICAgICAgICBjb25zdCByZWplY3REb3duID0gQm9vbGVhbihwYWQuYnV0dG9uc1sxXT8ucHJlc3NlZCB8fCBwYWQuYnV0dG9uc1szXT8ucHJlc3NlZCk7XG4gICAgICAgIGlmIChwYXNzRG93biAmJiAhdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMucGFzcykgdGhpcy5zdGFtcFVuaXQodHJ1ZSk7XG4gICAgICAgIGlmIChyZWplY3REb3duICYmICF0aGlzLnByZXZHYW1lcGFkQnV0dG9ucy5yZWplY3QpIHRoaXMuc3RhbXBVbml0KGZhbHNlKTtcbiAgICAgICAgdGhpcy5wcmV2R2FtZXBhZEJ1dHRvbnMucGFzcyA9IHBhc3NEb3duO1xuICAgICAgICB0aGlzLnByZXZHYW1lcGFkQnV0dG9ucy5yZWplY3QgPSByZWplY3REb3duO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAobW92ZURpciAhPT0gMCkge1xuICAgICAgY29uc3QgY2xhbXBlZERpciA9IFBoYXNlci5NYXRoLkNsYW1wKG1vdmVEaXIsIC0xLCAxKTtcbiAgICAgIHRoaXMuc2Nhbm5lclggPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLnNjYW5uZXJYICsgY2xhbXBlZERpciAqIDYuOCAqIGR0LCAtNSwgNSk7XG4gICAgICB0aGlzLnVwZGF0ZVNjYW5uZXJJbnRlcnNlY3Rpb25zKHRydWUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlckdhbWVPdmVyKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ2dhbWVvdmVyJztcbiAgICBjb25zdCBoaWdoID0gTWF0aC5tYXgodGhpcy5jYWxsYmFja3M/LmdldEhpZ2hTY29yZSgpID8/IDAsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuY2FsbGJhY2tzPy5vbkdhbWVPdmVyKHtcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgaGlnaFNjb3JlOiBoaWdoLFxuICAgICAgY2VydGlmaWVkQ291bnQ6IHRoaXMuY2VydGlmaWVkQ291bnQsXG4gICAgICB0b3RhbEluc3BlY3RlZDogdGhpcy50b3RhbEluc3BlY3RlZCxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICAgIHRpZXJOYW1lOiBUSUVSX05BTUVTW3RoaXMudGllcl0sXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckZyYW1lKCk6IHZvaWQge1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBpZiAoIUwpIHJldHVybjtcblxuICAgIC8vIDEuIFdvcmtiZW5jaCwgY29udmV5b3IgYmVsdCwgb3ZlcmhlYWQgcmFpbCwgYW5kIHRpZXIgdXBncmFkZSBsaWdodHNcbiAgICB0aGlzLmRyYXdXb3JrYmVuY2goTCk7XG5cbiAgICAvLyAyLiBJbnNwZWN0b3Igc3VidGxlIGJyZWF0aGluZyAmIHBvc3R1cmVcbiAgICBjb25zdCBicmVhdGhlID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMi44KSAqIDIuMjtcbiAgICB0aGlzLmluc3BlY3RvclNwcml0ZS5zZXRZKEwuaW5zcGVjdG9yWSArIGJyZWF0aGUpO1xuXG4gICAgLy8gMy4gQ29udHJvbGxlciBjaGFzc2lzICYgaW5uZXIgc2NyZWVuIGNvbnRlbnRzXG4gICAgdGhpcy5jaGFzc2lzU3ByaXRlLnNldFBvc2l0aW9uKEwuY2hhc3Npc1ggKyB0aGlzLnVuaXRTbGlkZU9mZnNldCwgTC5jaGFzc2lzWSk7XG4gICAgdGhpcy5kcmF3VW5pdFNjcmVlbigpO1xuXG4gICAgLy8gNC4gT3ZlcmhlYWQgc2Nhbm5lciBlbWl0dGVyICYgZ2xvd2luZyB2ZXJ0aWNhbCBsYXNlciBiZWFtXG4gICAgdGhpcy5kcmF3TGFzZXJTY2FubmVyKCk7XG5cbiAgICAvLyA1LiBTdGFtcHMsIHNwYXJrcywgYWxhcm0gZmxhc2gsIGNhbGxvdXRzXG4gICAgdGhpcy5kcmF3RmVlZGJhY2tPdmVybGF5cygpO1xuXG4gICAgLy8gNi4gVG9wIEhVRCAmIEJvdHRvbSBBY3Rpb24gQ29uc29sZVxuICAgIHRoaXMuZHJhd0h1ZEFuZENvbnNvbGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dvcmtiZW5jaChMOiBMYXlvdXRNZXRyaWNzKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMud29ya2JlbmNoR2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IGFjY2VudENvbG9yID1cbiAgICAgIHRoaXMudGllciA+PSAzID8gMHhmYmJmMjQgOiB0aGlzLnRpZXIgPj0gMiA/IDB4MzRkMzk5IDogdGhpcy50aWVyID49IDEgPyAweDM4YmRmOCA6IDB4MGVhNWU5O1xuXG4gICAgLy8gT3ZlcmhlYWQgc2Nhbm5lciByYWlsIHRyYWNrXG4gICAgY29uc3QgcmFpbExlZnQgPSBMLnNjcmVlblJlY3QueCAtIDI0O1xuICAgIGNvbnN0IHJhaWxXID0gTC5zY3JlZW5SZWN0LncgKyA0ODtcbiAgICBnLmZpbGxTdHlsZSgweDFlMjkzYiwgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocmFpbExlZnQsIEwucmFpbFkgLSA1LCByYWlsVywgMTIsIDQpO1xuICAgIGcubGluZVN0eWxlKDIsIGFjY2VudENvbG9yLCAwLjc1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHJhaWxMZWZ0LCBMLnJhaWxZIC0gNSwgcmFpbFcsIDEyLCA0KTtcbiAgICAvLyBSYWlsIG1vdW50aW5nIHN0cnV0c1xuICAgIGcuZmlsbFN0eWxlKDB4MzM0MTU1LCAxKTtcbiAgICBnLmZpbGxSZWN0KHJhaWxMZWZ0ICsgMTAsIEwudG9wSHVkSCwgOCwgTWF0aC5tYXgoNCwgTC5yYWlsWSAtIEwudG9wSHVkSCAtIDQpKTtcbiAgICBnLmZpbGxSZWN0KHJhaWxMZWZ0ICsgcmFpbFcgLSAxOCwgTC50b3BIdWRILCA4LCBNYXRoLm1heCg0LCBMLnJhaWxZIC0gTC50b3BIdWRIIC0gNCkpO1xuXG4gICAgLy8gVGllciB1cGdyYWRlIGNlaWxpbmcgbGlnaHQgc3RyaXBcbiAgICBpZiAodGhpcy50aWVyID49IDEpIHtcbiAgICAgIGcuZmlsbFN0eWxlKGFjY2VudENvbG9yLCAwLjE2ICsgdGhpcy50aWVyICogMC4wNik7XG4gICAgICBnLmZpbGxSZWN0KHJhaWxMZWZ0ICsgMTgsIEwucmFpbFkgKyA3LCByYWlsVyAtIDM2LCA0KTtcbiAgICB9XG5cbiAgICAvLyBDb252ZXlvciBiZWx0IGJvZHlcbiAgICBjb25zdCBiZWx0SCA9IEwuY29tcGFjdCA/IDIyIDogMzA7XG4gICAgY29uc3QgYmVsdFRvcCA9IEwuY29udmV5b3JZIC0gMjtcbiAgICBnLmZpbGxTdHlsZSgweDBmMTcyYSwgMC45Nik7XG4gICAgZy5maWxsUmVjdCgwLCBiZWx0VG9wLCBMLncsIGJlbHRIKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDMzNDE1NSwgMSk7XG4gICAgZy5saW5lQmV0d2VlbigwLCBiZWx0VG9wLCBMLncsIGJlbHRUb3ApO1xuICAgIGcubGluZUJldHdlZW4oMCwgYmVsdFRvcCArIGJlbHRILCBMLncsIGJlbHRUb3AgKyBiZWx0SCk7XG5cbiAgICAvLyBBbmltYXRlZCBjb252ZXlvciBjaGV2cm9ucy90cmVhZHMgbW92aW5nIHJpZ2h0LXRvLWxlZnRcbiAgICBjb25zdCBzdGVwID0gMzY7XG4gICAgY29uc3Qgb2Zmc2V0ID0gKCh0aGlzLmNvbnZleW9yU2Nyb2xsICUgc3RlcCkgKyBzdGVwKSAlIHN0ZXA7XG4gICAgZy5saW5lU3R5bGUoMiwgYWNjZW50Q29sb3IsIDAuNDUpO1xuICAgIGZvciAobGV0IHggPSAtc3RlcDsgeCA8IEwudyArIHN0ZXA7IHggKz0gc3RlcCkge1xuICAgICAgY29uc3QgdHggPSB4IC0gb2Zmc2V0O1xuICAgICAgZy5saW5lQmV0d2Vlbih0eCArIDgsIGJlbHRUb3AgKyA1LCB0eCwgYmVsdFRvcCArIGJlbHRIICogMC41KTtcbiAgICAgIGcubGluZUJldHdlZW4odHgsIGJlbHRUb3AgKyBiZWx0SCAqIDAuNSwgdHggKyA4LCBiZWx0VG9wICsgYmVsdEggLSA1KTtcbiAgICB9XG5cbiAgICAvLyBDb252ZXlvciByb2xsZXJzIHVuZGVybmVhdGhcbiAgICBjb25zdCByb2xsZXJZID0gYmVsdFRvcCArIGJlbHRIICsgNjtcbiAgICBnLmZpbGxTdHlsZSgweDFlMjkzYiwgMC45KTtcbiAgICBnLmZpbGxSZWN0KDAsIGJlbHRUb3AgKyBiZWx0SCwgTC53LCAxNCk7XG4gICAgZm9yIChsZXQgeCA9IDI4OyB4IDwgTC53OyB4ICs9IDY0KSB7XG4gICAgICBnLmZpbGxTdHlsZSgweDQ3NTU2OSwgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUoeCwgcm9sbGVyWSwgNSk7XG4gICAgICBnLmZpbGxTdHlsZShhY2NlbnRDb2xvciwgMC42NSk7XG4gICAgICBnLmZpbGxDaXJjbGUoeCwgcm9sbGVyWSwgMik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VW5pdFNjcmVlbigpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy51bml0R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHVuaXQgPSB0aGlzLmN1cnJlbnRVbml0O1xuICAgIGlmICghdW5pdCkge1xuICAgICAgdGhpcy51bml0SGVhZGVyVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMudW5pdFN1YlRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc3IgPSB0aGlzLmdldEFjdGl2ZVNjcmVlblJlY3QoKTtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy5sYXlvdXQuY29tcGFjdDtcblxuICAgIC8vIERlZXAgZGFyayBvc2NpbGxvc2NvcGUgc2NyZWVuIGJhY2tpbmdcbiAgICBnLmZpbGxTdHlsZSgweDA2MTAxZiwgMC45Nyk7XG4gICAgZy5maWxsUm91bmRlZFJlY3Qoc3IueCArIDIsIHNyLnkgKyAyLCBzci53IC0gNCwgc3IuaCAtIDQsIDgpO1xuXG4gICAgLy8gU3VidGxlIHVwZ3JhZGVkIHNjYW5saW5lIGdyaWQgdGludCBmb3IgaGlnaGVyIHdvcmtiZW5jaCB0aWVyc1xuICAgIGNvbnN0IGJvcmRlckNvbCA9IHRoaXMuc2hvd0NvbmZsaWN0SGlnaGxpZ2h0XG4gICAgICA/IDB4ZjQzZjVlXG4gICAgICA6IHRoaXMuaXNHbGl0Y2hpbmdOb3dcbiAgICAgICAgPyAweGU4NzlmOVxuICAgICAgICA6IHRoaXMudGllciA+PSAyXG4gICAgICAgICAgPyAweDM0ZDM5OVxuICAgICAgICAgIDogMHgyMmQzZWU7XG4gICAgZy5saW5lU3R5bGUoMiwgYm9yZGVyQ29sLCAwLjcyKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHNyLnggKyAyLCBzci55ICsgMiwgc3IudyAtIDQsIHNyLmggLSA0LCA4KTtcblxuICAgIC8vIEhlYWRlciBzdHJpcCBpbnNpZGUgc2NyZWVuXG4gICAgY29uc3QgaGVhZGVySCA9IGNvbXBhY3QgPyAyMCA6IDI2O1xuICAgIGcuZmlsbFN0eWxlKDB4MGMxZTM2LCAwLjk1KTtcbiAgICBnLmZpbGxSZWN0KHNyLnggKyA0LCBzci55ICsgNCwgc3IudyAtIDgsIGhlYWRlckgpO1xuXG4gICAgY29uc3QgbW9kZVRpdGxlID0gY29tcGFjdFxuICAgICAgPyB1bml0Lm1vZGUgPT09ICdncmFwaCdcbiAgICAgICAgPyAnR1JBUEgnXG4gICAgICAgIDogdW5pdC5tb2RlID09PSAnbWFwcGluZydcbiAgICAgICAgICA/ICdNQVBQSU5HJ1xuICAgICAgICAgIDogJ1RBQkxFJ1xuICAgICAgOiB1bml0Lm1vZGUgPT09ICdncmFwaCdcbiAgICAgICAgPyAnT1NDSUxMT1NDT1BFIFx1MDBCNyBHUkFQSCdcbiAgICAgICAgOiB1bml0Lm1vZGUgPT09ICdtYXBwaW5nJ1xuICAgICAgICAgID8gJ0NJUkNVSVQgXHUwMEI3IE1BUFBJTkcnXG4gICAgICAgICAgOiAnREFUQSBcdTAwQjcgT1JERVJFRCBUQUJMRSc7XG5cbiAgICB0aGlzLnVuaXRIZWFkZXJUZXh0XG4gICAgICAuc2V0VGV4dChgJHttb2RlVGl0bGV9JHt1bml0LmdsaXRjaHkgPyAnIFtHTElUQ0hdJyA6ICcnfWApXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4JylcbiAgICAgIC5zZXRDb2xvcih1bml0LmdsaXRjaHkgJiYgdGhpcy5pc0dsaXRjaGluZ05vdyA/ICcjZjBhYmZjJyA6ICcjNjdlOGY5JylcbiAgICAgIC5zZXRQb3NpdGlvbihzci54ICsgMTAsIHNyLnkgKyAoY29tcGFjdCA/IDYgOiA5KSlcbiAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuXG4gICAgdGhpcy51bml0U3ViVGV4dFxuICAgICAgLnNldFRleHQodW5pdC5zZXJpYWwpXG4gICAgICAuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxMXB4JylcbiAgICAgIC5zZXRQb3NpdGlvbihzci54ICsgc3IudyAtIDEwLCBzci55ICsgKGNvbXBhY3QgPyA2IDogOSkpXG4gICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcblxuICAgIC8vIENvbnZleW9yIHRpbWUgYmFyIGFsb25nIGJvdHRvbSBvZiBzY3JlZW5cbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnVuaXRQaGFzZSA9PT0gJ2FjdGl2ZScpIHtcbiAgICAgIGNvbnN0IHJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy51bml0VGltZXIgLyBNYXRoLm1heCgwLjEsIHVuaXQudGltZUxpbWl0KSwgMCwgMSk7XG4gICAgICBjb25zdCBiYXJXID0gc3IudyAtIDE2O1xuICAgICAgY29uc3QgYmFyWSA9IHNyLnkgKyBzci5oIC0gODtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MWUyOTNiLCAwLjkpO1xuICAgICAgZy5maWxsUmVjdChzci54ICsgOCwgYmFyWSwgYmFyVywgNCk7XG4gICAgICBjb25zdCBiYXJDb2wgPSByYXRpbyA8IDAuMjUgPyAweGY0M2Y1ZSA6IHJhdGlvIDwgMC41ID8gMHhmYmJmMjQgOiAweDIyZDNlZTtcbiAgICAgIGcuZmlsbFN0eWxlKGJhckNvbCwgMC45NSk7XG4gICAgICBnLmZpbGxSZWN0KHNyLnggKyA4LCBiYXJZLCBiYXJXICogcmF0aW8sIDQpO1xuICAgIH1cblxuICAgIC8vIEdsaXRjaCBqaXR0ZXIgb2Zmc2V0XG4gICAgY29uc3QgZ3ggPSB0aGlzLmlzR2xpdGNoaW5nTm93ID8gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNiA6IDA7XG4gICAgY29uc3QgZ3kgPSB0aGlzLmlzR2xpdGNoaW5nTm93ID8gKE1hdGgucmFuZG9tKCkgLSAwLjUpICogNCA6IDA7XG5cbiAgICBpZiAodW5pdC5tb2RlID09PSAnZ3JhcGgnICYmIHVuaXQuZ3JhcGgpIHtcbiAgICAgIHRoaXMuZHJhd0dyYXBoTW9kZShnLCBzciwgaGVhZGVySCwgZ3gsIGd5KTtcbiAgICB9IGVsc2UgaWYgKHVuaXQubW9kZSA9PT0gJ21hcHBpbmcnICYmIHVuaXQubWFwcGluZykge1xuICAgICAgdGhpcy5kcmF3TWFwcGluZ01vZGUoZywgc3IsIGhlYWRlckgsIGd4LCBneSk7XG4gICAgfSBlbHNlIGlmICh1bml0Lm1vZGUgPT09ICd0YWJsZScgJiYgdW5pdC50YWJsZSkge1xuICAgICAgdGhpcy5kcmF3VGFibGVNb2RlKGcsIHNyLCBoZWFkZXJILCBneCwgZ3kpO1xuICAgIH1cblxuICAgIC8vIEdsaXRjaCBzdGF0aWMgc2NhbmxpbmVzIG92ZXJsYXlcbiAgICBpZiAodGhpcy5pc0dsaXRjaGluZ05vdykge1xuICAgICAgZy5maWxsU3R5bGUoMHhlODc5ZjksIDAuMTYpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0OyBpKyspIHtcbiAgICAgICAgY29uc3Qgc3kgPSBzci55ICsgaGVhZGVySCArIE1hdGgucmFuZG9tKCkgKiAoc3IuaCAtIGhlYWRlckggLSAxMik7XG4gICAgICAgIGcuZmlsbFJlY3Qoc3IueCArIDYsIHN5LCBzci53IC0gMTIsIDIgKyBNYXRoLnJhbmRvbSgpICogMyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R3JhcGhNb2RlKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBzcjogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSxcbiAgICBoZWFkZXJIOiBudW1iZXIsXG4gICAgZ3g6IG51bWJlcixcbiAgICBneTogbnVtYmVyXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IGdyYXBoID0gdGhpcy5jdXJyZW50VW5pdCEuZ3JhcGghO1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgyNCwgc3IudyAqIDAuMDg1KTtcbiAgICBjb25zdCBwYWRUb3AgPSBoZWFkZXJIICsgMTI7XG4gICAgY29uc3QgcGFkQm90dG9tID0gMTg7XG4gICAgY29uc3QgcGxvdFggPSBzci54ICsgcGFkWDtcbiAgICBjb25zdCBwbG90WSA9IHNyLnkgKyBwYWRUb3A7XG4gICAgY29uc3QgcGxvdFcgPSBzci53IC0gcGFkWCAqIDI7XG4gICAgY29uc3QgcGxvdEggPSBzci5oIC0gcGFkVG9wIC0gcGFkQm90dG9tO1xuXG4gICAgY29uc3QgdG9QeCA9ICh4VmFsOiBudW1iZXIpID0+IHBsb3RYICsgKCh4VmFsICsgNSkgLyAxMCkgKiBwbG90VyArIGd4O1xuICAgIGNvbnN0IHRvUHkgPSAoeVZhbDogbnVtYmVyKSA9PiBwbG90WSArICgoNCAtIHlWYWwpIC8gOCkgKiBwbG90SCArIGd5O1xuXG4gICAgLy8gR3JpZCBsaW5lc1xuICAgIGNvbnN0IGdyaWRBbHBoYSA9IHRoaXMudGllciA+PSAyID8gMC4zIDogMC4yO1xuICAgIGcubGluZVN0eWxlKDEsIDB4MzhiZGY4LCBncmlkQWxwaGEpO1xuICAgIGZvciAobGV0IHggPSAtNTsgeCA8PSA1OyB4KyspIHtcbiAgICAgIGNvbnN0IHB4ID0gcGxvdFggKyAoKHggKyA1KSAvIDEwKSAqIHBsb3RXO1xuICAgICAgZy5saW5lQmV0d2VlbihweCwgcGxvdFksIHB4LCBwbG90WSArIHBsb3RIKTtcbiAgICB9XG4gICAgZm9yIChsZXQgeSA9IC00OyB5IDw9IDQ7IHkrKykge1xuICAgICAgY29uc3QgcHkgPSBwbG90WSArICgoNCAtIHkpIC8gOCkgKiBwbG90SDtcbiAgICAgIGcubGluZUJldHdlZW4ocGxvdFgsIHB5LCBwbG90WCArIHBsb3RXLCBweSk7XG4gICAgfVxuXG4gICAgLy8gTWFqb3IgWCBhbmQgWSBheGVzXG4gICAgY29uc3QgemVyb1ggPSBwbG90WCArIHBsb3RXICogMC41O1xuICAgIGNvbnN0IHplcm9ZID0gcGxvdFkgKyBwbG90SCAqIDAuNTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDdkZDNmYywgMC43Mik7XG4gICAgZy5saW5lQmV0d2VlbihwbG90WCwgemVyb1ksIHBsb3RYICsgcGxvdFcsIHplcm9ZKTtcbiAgICBnLmxpbmVCZXR3ZWVuKHplcm9YLCBwbG90WSwgemVyb1gsIHBsb3RZICsgcGxvdEgpO1xuXG4gICAgLy8gUG9zaXRpb24geCAvIHkgYXhpcyB0ZXh0IGxhYmVsc1xuICAgIGlmICh0aGlzLnVuaXRUZXh0cy5sZW5ndGggPj0gMikge1xuICAgICAgdGhpcy51bml0VGV4dHNbMF0uc2V0UG9zaXRpb24ocGxvdFggKyBwbG90VyAtIDIsIHplcm9ZIC0gMTApLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnVuaXRUZXh0c1sxXS5zZXRQb3NpdGlvbih6ZXJvWCArIDEwLCBwbG90WSArIDIpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBjdXJ2ZSBvciBkaXNjcmV0ZSBwb2ludHNcbiAgICBpZiAoZ3JhcGgua2luZCA9PT0gJ2N1cnZlJykge1xuICAgICAgZm9yIChjb25zdCBwb2x5IG9mIGdyYXBoLnBvbHlsaW5lcykge1xuICAgICAgICBpZiAocG9seS5sZW5ndGggPCAyKSBjb250aW51ZTtcbiAgICAgICAgLy8gT3V0ZXIgZ2xvd1xuICAgICAgICBnLmxpbmVTdHlsZSg2LCAweDA2YjZkNCwgMC4yOCk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKHRvUHgocG9seVswXS54KSwgdG9QeShwb2x5WzBdLnkpKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwb2x5Lmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgZy5saW5lVG8odG9QeChwb2x5W2ldLngpLCB0b1B5KHBvbHlbaV0ueSkpO1xuICAgICAgICB9XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuXG4gICAgICAgIC8vIENyaXNwIGNvcmUgd2F2ZWZvcm1cbiAgICAgICAgZy5saW5lU3R5bGUoMi44LCAweDM4YmRmOCwgMC45OCk7XG4gICAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICAgIGcubW92ZVRvKHRvUHgocG9seVswXS54KSwgdG9QeShwb2x5WzBdLnkpKTtcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBwb2x5Lmxlbmd0aDsgaSsrKSB7XG4gICAgICAgICAgZy5saW5lVG8odG9QeChwb2x5W2ldLngpLCB0b1B5KHBvbHlbaV0ueSkpO1xuICAgICAgICB9XG4gICAgICAgIGcuc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBmb3IgKGNvbnN0IHB0IG9mIGdyYXBoLnBvaW50cykge1xuICAgICAgICBjb25zdCBweCA9IHRvUHgocHQueCk7XG4gICAgICAgIGNvbnN0IHB5ID0gdG9QeShwdC55KTtcbiAgICAgICAgY29uc3QgaXNDb25mbGljdCA9XG4gICAgICAgICAgdGhpcy5zaG93Q29uZmxpY3RIaWdobGlnaHQgJiZcbiAgICAgICAgICBncmFwaC5jb25mbGljdFggIT09IHVuZGVmaW5lZCAmJlxuICAgICAgICAgIE1hdGguYWJzKHB0LnggLSBncmFwaC5jb25mbGljdFgpIDwgMC4wMTtcbiAgICAgICAgZy5maWxsU3R5bGUoaXNDb25mbGljdCA/IDB4ZjQzZjVlIDogMHgyMmQzZWUsIDAuMyk7XG4gICAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIDEwKTtcbiAgICAgICAgZy5maWxsU3R5bGUoaXNDb25mbGljdCA/IDB4ZmI3MTg1IDogMHg2N2U4ZjksIDEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUocHgsIHB5LCA1LjUpO1xuICAgICAgICBnLmxpbmVTdHlsZSgxLjUsIDB4ZmZmZmZmLCAwLjkpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShweCwgcHksIDUuNSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TWFwcGluZ01vZGUoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHNyOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyB3OiBudW1iZXI7IGg6IG51bWJlciB9LFxuICAgIGhlYWRlckg6IG51bWJlcixcbiAgICBneDogbnVtYmVyLFxuICAgIGd5OiBudW1iZXJcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWFwID0gdGhpcy5jdXJyZW50VW5pdCEubWFwcGluZyE7XG4gICAgY29uc3QgbGVmdFggPSBzci54ICsgc3IudyAqIDAuMjQ7XG4gICAgY29uc3QgcmlnaHRYID0gc3IueCArIHNyLncgKiAwLjc2O1xuICAgIGNvbnN0IHRvcFkgPSBzci55ICsgaGVhZGVySCArIHNyLmggKiAwLjE0O1xuICAgIGNvbnN0IHVzYWJsZUggPSBzci5oIC0gaGVhZGVySCAtIHNyLmggKiAwLjIyO1xuXG4gICAgY29uc3QgaW5Qb3MgPSBtYXAuaW5wdXRzLm1hcCgoXywgaSkgPT4gKHtcbiAgICAgIHg6IGxlZnRYLFxuICAgICAgeTogdG9wWSArICgoaSArIDAuNSkgLyBtYXAuaW5wdXRzLmxlbmd0aCkgKiB1c2FibGVILFxuICAgIH0pKTtcbiAgICBjb25zdCBvdXRQb3MgPSBtYXAub3V0cHV0cy5tYXAoKF8sIGkpID0+ICh7XG4gICAgICB4OiByaWdodFgsXG4gICAgICB5OiB0b3BZICsgKChpICsgMC41KSAvIG1hcC5vdXRwdXRzLmxlbmd0aCkgKiB1c2FibGVILFxuICAgIH0pKTtcblxuICAgIC8vIERvbWFpbiAmIFJhbmdlIGhlYWRlciB0ZXh0c1xuICAgIGlmICh0aGlzLnVuaXRUZXh0cy5sZW5ndGggPj0gMikge1xuICAgICAgdGhpcy51bml0VGV4dHNbMF0uc2V0UG9zaXRpb24obGVmdFgsIHNyLnkgKyBoZWFkZXJIICsgMTMpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnVuaXRUZXh0c1sxXS5zZXRQb3NpdGlvbihyaWdodFgsIHNyLnkgKyBoZWFkZXJIICsgMTMpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfVxuXG4gICAgLy8gRG9tYWluICYgUmFuZ2UgY2Fwc3VsZSBlbmNsb3N1cmVzXG4gICAgY29uc3QgY2FwVyA9IE1hdGgubWF4KDQ2LCBzci53ICogMC4xOSk7XG4gICAgZy5maWxsU3R5bGUoMHgwYzFjMzMsIDAuNzIpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxlZnRYIC0gY2FwVyAqIDAuNSwgdG9wWSAtIDQsIGNhcFcsIHVzYWJsZUggKyA4LCAxMik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QocmlnaHRYIC0gY2FwVyAqIDAuNSwgdG9wWSAtIDQsIGNhcFcsIHVzYWJsZUggKyA4LCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDM4YmRmOCwgMC40NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChsZWZ0WCAtIGNhcFcgKiAwLjUsIHRvcFkgLSA0LCBjYXBXLCB1c2FibGVIICsgOCwgMTIpO1xuICAgIGcubGluZVN0eWxlKDEuNSwgMHgzNGQzOTksIDAuNDUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocmlnaHRYIC0gY2FwVyAqIDAuNSwgdG9wWSAtIDQsIGNhcFcsIHVzYWJsZUggKyA4LCAxMik7XG5cbiAgICAvLyBDb3VudCBvdXRnb2luZyB3aXJlcyBwZXIgaW5wdXQgbm9kZVxuICAgIGNvbnN0IG91dENvdW50cyA9IG5ldyBBcnJheTxudW1iZXI+KG1hcC5pbnB1dHMubGVuZ3RoKS5maWxsKDApO1xuICAgIGZvciAoY29uc3QgdyBvZiBtYXAud2lyZXMpIG91dENvdW50c1t3LmZyb21JZHhdKys7XG5cbiAgICAvLyBEcmF3IGdsb3dpbmcgY2lyY3VpdCB3aXJlc1xuICAgIGZvciAoY29uc3QgdyBvZiBtYXAud2lyZXMpIHtcbiAgICAgIGNvbnN0IGEgPSBpblBvc1t3LmZyb21JZHhdO1xuICAgICAgY29uc3QgYiA9IG91dFBvc1t3LnRvSWR4XTtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IGEueCArIGNhcFcgKiAwLjQ4ICsgZ3g7XG4gICAgICBjb25zdCBzdGFydFkgPSBhLnkgKyBneTtcbiAgICAgIGNvbnN0IGVuZFggPSBiLnggLSBjYXBXICogMC40OCArIGd4O1xuICAgICAgY29uc3QgZW5kWSA9IGIueSArIGd5O1xuXG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWROb2RlSWR4ID09PSB3LmZyb21JZHg7XG4gICAgICBjb25zdCBpc0ZvcmtlZCA9IG91dENvdW50c1t3LmZyb21JZHhdID49IDI7XG4gICAgICBjb25zdCByZXZlYWxFcnJvciA9IHRoaXMuc2hvd0NvbmZsaWN0SGlnaGxpZ2h0ICYmIGlzRm9ya2VkO1xuICAgICAgY29uc3Qgd2lyZUNvbCA9IHJldmVhbEVycm9yXG4gICAgICAgID8gMHhmNDNmNWVcbiAgICAgICAgOiBpc0hvdmVyZWQgJiYgaXNGb3JrZWRcbiAgICAgICAgICA/IDB4ZjU5ZTBiXG4gICAgICAgICAgOiBpc0hvdmVyZWRcbiAgICAgICAgICAgID8gMHg2N2U4ZjlcbiAgICAgICAgICAgIDogdGhpcy5pc0dsaXRjaGluZ05vd1xuICAgICAgICAgICAgICA/IDB4ZTg3OWY5XG4gICAgICAgICAgICAgIDogMHgyMmQzZWU7XG5cbiAgICAgIGNvbnN0IG1pZFggPSAoc3RhcnRYICsgZW5kWCkgKiAwLjU7XG4gICAgICBjb25zdCBjdXJ2ZSA9IG5ldyBQaGFzZXIuQ3VydmVzLkN1YmljQmV6aWVyKFxuICAgICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihzdGFydFgsIHN0YXJ0WSksXG4gICAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKG1pZFgsIHN0YXJ0WSksXG4gICAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKG1pZFgsIGVuZFkpLFxuICAgICAgICBuZXcgUGhhc2VyLk1hdGguVmVjdG9yMihlbmRYLCBlbmRZKVxuICAgICAgKTtcblxuICAgICAgLy8gR2xvdyBwYXNzXG4gICAgICBnLmxpbmVTdHlsZShyZXZlYWxFcnJvciB8fCBpc0hvdmVyZWQgPyA2IDogNCwgd2lyZUNvbCwgMC4yOCk7XG4gICAgICBjdXJ2ZS5kcmF3KGcsIDIwKTtcbiAgICAgIC8vIENvcmUgcGFzc1xuICAgICAgZy5saW5lU3R5bGUocmV2ZWFsRXJyb3IgfHwgaXNIb3ZlcmVkID8gMyA6IDIuMSwgd2lyZUNvbCwgMC45Nik7XG4gICAgICBjdXJ2ZS5kcmF3KGcsIDIwKTtcblxuICAgICAgLy8gQXJyb3doZWFkIGF0IGRlc3RpbmF0aW9uXG4gICAgICBnLmZpbGxTdHlsZSh3aXJlQ29sLCAxKTtcbiAgICAgIGcuZmlsbFRyaWFuZ2xlKGVuZFgsIGVuZFksIGVuZFggLSA3LCBlbmRZIC0gNCwgZW5kWCAtIDcsIGVuZFkgKyA0KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IG5vZGUgY2lyY2xlcyAmIHBvc2l0aW9uIGxhYmVsc1xuICAgIGNvbnN0IG5vZGVSID0gdGhpcy5sYXlvdXQuY29tcGFjdCA/IDEyIDogMTY7XG4gICAgbGV0IHRleHRJZHggPSAyO1xuICAgIG1hcC5pbnB1dHMuZm9yRWFjaCgodmFsLCBpKSA9PiB7XG4gICAgICBjb25zdCBwID0gaW5Qb3NbaV07XG4gICAgICBjb25zdCBpc0NvbmZsaWN0ID0gdGhpcy5zaG93Q29uZmxpY3RIaWdobGlnaHQgJiYgbWFwLmNvbmZsaWN0SW5wdXRJZHggPT09IGk7XG4gICAgICBjb25zdCBpc0hvdmVyZWQgPSB0aGlzLmhvdmVyZWROb2RlSWR4ID09PSBpO1xuICAgICAgZy5maWxsU3R5bGUoaXNDb25mbGljdCA/IDB4ODgxMzM3IDogaXNIb3ZlcmVkID8gMHgwZTc0OTAgOiAweDE2MmI0NywgMSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIG5vZGVSKTtcbiAgICAgIGcubGluZVN0eWxlKDIsIGlzQ29uZmxpY3QgPyAweGZiNzE4NSA6IDB4MzhiZGY4LCAwLjk1KTtcbiAgICAgIGcuc3Ryb2tlQ2lyY2xlKHAueCwgcC55LCBub2RlUik7XG5cbiAgICAgIGlmICh0aGlzLnVuaXRUZXh0c1t0ZXh0SWR4XSkge1xuICAgICAgICBjb25zdCBkaXNwbGF5VmFsID0gdGhpcy5pc0dsaXRjaGluZ05vdyAmJiBpID09PSAxID8gJz8nIDogU3RyaW5nKHZhbCk7XG4gICAgICAgIHRoaXMudW5pdFRleHRzW3RleHRJZHhdLnNldFRleHQoZGlzcGxheVZhbCkuc2V0UG9zaXRpb24ocC54ICsgZ3ggKiAwLjUsIHAueSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH1cbiAgICAgIHRleHRJZHgrKztcbiAgICB9KTtcblxuICAgIG1hcC5vdXRwdXRzLmZvckVhY2goKHZhbCwgaSkgPT4ge1xuICAgICAgY29uc3QgcCA9IG91dFBvc1tpXTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4MTIzMDNjLCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZShwLngsIHAueSwgbm9kZVIpO1xuICAgICAgZy5saW5lU3R5bGUoMiwgMHgzNGQzOTksIDAuOTUpO1xuICAgICAgZy5zdHJva2VDaXJjbGUocC54LCBwLnksIG5vZGVSKTtcblxuICAgICAgaWYgKHRoaXMudW5pdFRleHRzW3RleHRJZHhdKSB7XG4gICAgICAgIGNvbnN0IGRpc3BsYXlWYWwgPSB0aGlzLmlzR2xpdGNoaW5nTm93ICYmIGkgPT09IDAgPyAnIycgOiBTdHJpbmcodmFsKTtcbiAgICAgICAgdGhpcy51bml0VGV4dHNbdGV4dElkeF0uc2V0VGV4dChkaXNwbGF5VmFsKS5zZXRQb3NpdGlvbihwLnggKyBneCAqIDAuNSwgcC55KS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfVxuICAgICAgdGV4dElkeCsrO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VGFibGVNb2RlKFxuICAgIGc6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcyxcbiAgICBzcjogeyB4OiBudW1iZXI7IHk6IG51bWJlcjsgdzogbnVtYmVyOyBoOiBudW1iZXIgfSxcbiAgICBoZWFkZXJIOiBudW1iZXIsXG4gICAgZ3g6IG51bWJlcixcbiAgICBfZ3k6IG51bWJlclxuICApOiB2b2lkIHtcbiAgICBjb25zdCB0YWJsZSA9IHRoaXMuY3VycmVudFVuaXQhLnRhYmxlITtcbiAgICBjb25zdCB0YmxXID0gc3IudyAqIDAuNzQ7XG4gICAgY29uc3QgdGJsWCA9IHNyLnggKyAoc3IudyAtIHRibFcpICogMC41O1xuICAgIGNvbnN0IHRibFRvcCA9IHNyLnkgKyBoZWFkZXJIICsgMTA7XG4gICAgY29uc3QgdGJsSCA9IHNyLmggLSBoZWFkZXJIIC0gMjI7XG4gICAgY29uc3QgaGVhZFJvd0ggPSB0YmxIICogMC4yMTtcbiAgICBjb25zdCBib2R5VG9wID0gdGJsVG9wICsgaGVhZFJvd0g7XG4gICAgY29uc3Qgcm93SCA9ICh0YmxIIC0gaGVhZFJvd0gpIC8gdGFibGUucm93cy5sZW5ndGg7XG5cbiAgICAvLyBUYWJsZSBmcmFtZVxuICAgIGcuZmlsbFN0eWxlKDB4MGIxYTMwLCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh0YmxYLCB0YmxUb3AsIHRibFcsIHRibEgsIDgpO1xuICAgIGcubGluZVN0eWxlKDEuOCwgMHgzOGJkZjgsIDAuNjUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QodGJsWCwgdGJsVG9wLCB0YmxXLCB0YmxILCA4KTtcblxuICAgIC8vIEhlYWRlciByb3cgYmFja2dyb3VuZFxuICAgIGcuZmlsbFN0eWxlKDB4MTMyYjRkLCAwLjk1KTtcbiAgICBnLmZpbGxSZWN0KHRibFggKyAyLCB0YmxUb3AgKyAyLCB0YmxXIC0gNCwgaGVhZFJvd0ggLSAyKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MzhiZGY4LCAwLjUpO1xuICAgIGcubGluZUJldHdlZW4odGJsWCArIHRibFcgKiAwLjUsIHRibFRvcCwgdGJsWCArIHRibFcgKiAwLjUsIHRibFRvcCArIHRibEgpO1xuICAgIGcubGluZUJldHdlZW4odGJsWCwgYm9keVRvcCwgdGJsWCArIHRibFcsIGJvZHlUb3ApO1xuXG4gICAgLy8gQ29sdW1uIGhlYWRlcnNcbiAgICBpZiAodGhpcy51bml0VGV4dHMubGVuZ3RoID49IDIpIHtcbiAgICAgIHRoaXMudW5pdFRleHRzWzBdLnNldFBvc2l0aW9uKHRibFggKyB0YmxXICogMC4yNSwgdGJsVG9wICsgaGVhZFJvd0ggKiAwLjUpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnVuaXRUZXh0c1sxXS5zZXRQb3NpdGlvbih0YmxYICsgdGJsVyAqIDAuNzUsIHRibFRvcCArIGhlYWRSb3dIICogMC41KS5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cblxuICAgIGxldCB0ZXh0SWR4ID0gMjtcbiAgICB0YWJsZS5yb3dzLmZvckVhY2goKHJvdywgaSkgPT4ge1xuICAgICAgY29uc3QgcnkgPSBib2R5VG9wICsgaSAqIHJvd0g7XG4gICAgICBjb25zdCBpc0NvbmZsaWN0ID1cbiAgICAgICAgdGhpcy5zaG93Q29uZmxpY3RIaWdobGlnaHQgJiZcbiAgICAgICAgdGFibGUuY29uZmxpY3RSb3dJbmRpY2VzICYmXG4gICAgICAgICh0YWJsZS5jb25mbGljdFJvd0luZGljZXNbMF0gPT09IGkgfHwgdGFibGUuY29uZmxpY3RSb3dJbmRpY2VzWzFdID09PSBpKTtcbiAgICAgIGNvbnN0IGlzSG92ZXJlZCA9IHRoaXMuaG92ZXJlZFJvd0lkeCA9PT0gaTtcblxuICAgICAgaWYgKGlzQ29uZmxpY3QpIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhmNDNmNWUsIDAuMzQpO1xuICAgICAgICBnLmZpbGxSZWN0KHRibFggKyAyLCByeSArIDEsIHRibFcgLSA0LCByb3dIIC0gMik7XG4gICAgICB9IGVsc2UgaWYgKGlzSG92ZXJlZCkge1xuICAgICAgICBnLmZpbGxTdHlsZSgweDIyZDNlZSwgMC4xNik7XG4gICAgICAgIGcuZmlsbFJlY3QodGJsWCArIDIsIHJ5ICsgMSwgdGJsVyAtIDQsIHJvd0ggLSAyKTtcbiAgICAgIH0gZWxzZSBpZiAoaSAlIDIgPT09IDEpIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgwZjI0NDAsIDAuNTUpO1xuICAgICAgICBnLmZpbGxSZWN0KHRibFggKyAyLCByeSArIDEsIHRibFcgLSA0LCByb3dIIC0gMik7XG4gICAgICB9XG5cbiAgICAgIGlmIChpID4gMCkge1xuICAgICAgICBnLmxpbmVTdHlsZSgxLCAweDFlM2E1ZiwgMC43KTtcbiAgICAgICAgZy5saW5lQmV0d2Vlbih0YmxYICsgMiwgcnksIHRibFggKyB0YmxXIC0gMiwgcnkpO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB4VGV4dCA9IHRoaXMuaXNHbGl0Y2hpbmdOb3cgJiYgaSA9PT0gMiA/ICdFUlInIDogU3RyaW5nKHJvdy54KTtcbiAgICAgIGNvbnN0IHlUZXh0ID0gdGhpcy5pc0dsaXRjaGluZ05vdyAmJiBpID09PSAxID8gJz8/JyA6IFN0cmluZyhyb3cueSk7XG4gICAgICBpZiAodGhpcy51bml0VGV4dHNbdGV4dElkeF0pIHtcbiAgICAgICAgdGhpcy51bml0VGV4dHNbdGV4dElkeF1cbiAgICAgICAgICAuc2V0VGV4dCh4VGV4dClcbiAgICAgICAgICAuc2V0Q29sb3IoaXNDb25mbGljdCA/ICcjZmRhNGFmJyA6ICcjZTBmMmZlJylcbiAgICAgICAgICAuc2V0UG9zaXRpb24odGJsWCArIHRibFcgKiAwLjI1ICsgZ3ggKiAwLjUsIHJ5ICsgcm93SCAqIDAuNSlcbiAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIH1cbiAgICAgIHRleHRJZHgrKztcbiAgICAgIGlmICh0aGlzLnVuaXRUZXh0c1t0ZXh0SWR4XSkge1xuICAgICAgICB0aGlzLnVuaXRUZXh0c1t0ZXh0SWR4XVxuICAgICAgICAgIC5zZXRUZXh0KHlUZXh0KVxuICAgICAgICAgIC5zZXRDb2xvcihpc0NvbmZsaWN0ID8gJyNmZGE0YWYnIDogJyNhN2YzZDAnKVxuICAgICAgICAgIC5zZXRQb3NpdGlvbih0YmxYICsgdGJsVyAqIDAuNzUgKyBneCAqIDAuNSwgcnkgKyByb3dIICogMC41KVxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgfVxuICAgICAgdGV4dElkeCsrO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3TGFzZXJTY2FubmVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmxhc2VyR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBMID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgdW5pdCA9IHRoaXMuY3VycmVudFVuaXQ7XG4gICAgY29uc3QgaXNHcmFwaCA9IHVuaXQ/Lm1vZGUgPT09ICdncmFwaCc7XG5cbiAgICBjb25zdCBzciA9IHRoaXMuZ2V0QWN0aXZlU2NyZWVuUmVjdCgpO1xuICAgIGNvbnN0IHBhZFggPSBNYXRoLm1heCgyNCwgc3IudyAqIDAuMDg1KTtcbiAgICBjb25zdCBwbG90WCA9IHNyLnggKyBwYWRYO1xuICAgIGNvbnN0IHBsb3RXID0gc3IudyAtIHBhZFggKiAyO1xuICAgIGNvbnN0IGJlYW1YID0gaXNHcmFwaFxuICAgICAgPyBQaGFzZXIuTWF0aC5DbGFtcChwbG90WCArICgodGhpcy5zY2FubmVyWCArIDUpIC8gMTApICogcGxvdFcsIEwuc2NyZWVuUmVjdC54LCBMLnNjcmVlblJlY3QueCArIEwuc2NyZWVuUmVjdC53KVxuICAgICAgOiBMLnNjcmVlblJlY3QueCArIEwuc2NyZWVuUmVjdC53ICogMC41O1xuXG4gICAgLy8gUG9zaXRpb24gZW1pdHRlciBvbiBvdmVyaGVhZCByYWlsXG4gICAgdGhpcy5lbWl0dGVyU3ByaXRlLnNldFBvc2l0aW9uKGJlYW1YLCBMLnJhaWxZIC0gNCk7XG5cbiAgICBpZiAoIWlzR3JhcGggfHwgTWF0aC5hYnModGhpcy51bml0U2xpZGVPZmZzZXQpID4gNjApIHtcbiAgICAgIHRoaXMuc2Nhbm5lclJlYWRvdXRUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGhlYWRlckggPSBMLmNvbXBhY3QgPyAyMCA6IDI2O1xuICAgIGNvbnN0IHBsb3RUb3AgPSBzci55ICsgaGVhZGVySCArIDEyO1xuICAgIGNvbnN0IHBsb3RCb3R0b20gPSBzci55ICsgc3IuaCAtIDE0O1xuICAgIGNvbnN0IHBsb3RIID0gcGxvdEJvdHRvbSAtIHBsb3RUb3A7XG5cbiAgICBjb25zdCBtdWx0aUhpdCA9IHRoaXMuc2Nhbm5lckhpdHMubGVuZ3RoID49IDI7XG4gICAgY29uc3QgcHVsc2UgPSAwLjc1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDE0KTtcbiAgICBjb25zdCBiZWFtQ29sID0gbXVsdGlIaXQgPyAweGY0M2Y1ZSA6IDB4MjJkM2VlO1xuXG4gICAgLy8gVmVydGljYWwgbGFzZXIgYmVhbSBmcm9tIGVtaXR0ZXIgbGVucyBkb3duIHRocm91Z2ggdGhlIG9zY2lsbG9zY29wZVxuICAgIGNvbnN0IGVtaXR0ZXJMZW5zWSA9IEwucmFpbFkgKyB0aGlzLmVtaXR0ZXJTcHJpdGUuZGlzcGxheUhlaWdodCAqIDAuNzI7XG4gICAgZy5saW5lU3R5bGUobXVsdGlIaXQgPyAxMCA6IDcsIGJlYW1Db2wsIDAuMjIgKiBwdWxzZSk7XG4gICAgZy5saW5lQmV0d2VlbihiZWFtWCwgZW1pdHRlckxlbnNZLCBiZWFtWCwgcGxvdEJvdHRvbSk7XG4gICAgZy5saW5lU3R5bGUobXVsdGlIaXQgPyAzLjUgOiAyLjIsIG11bHRpSGl0ID8gMHhmZGE0YWYgOiAweGE1ZjNmYywgMC45NSk7XG4gICAgZy5saW5lQmV0d2VlbihiZWFtWCwgZW1pdHRlckxlbnNZLCBiZWFtWCwgcGxvdEJvdHRvbSk7XG5cbiAgICAvLyBEcmF3IGludGVyc2VjdGlvbiByZXRpY2xlcyBvbiBldmVyeSBoaXQgcG9pbnRcbiAgICBmb3IgKGNvbnN0IGhpdCBvZiB0aGlzLnNjYW5uZXJIaXRzKSB7XG4gICAgICBjb25zdCBweSA9IHBsb3RUb3AgKyAoKDQgLSBoaXQueSkgLyA4KSAqIHBsb3RIO1xuICAgICAgaWYgKG11bHRpSGl0KSB7XG4gICAgICAgIGNvbnN0IHIgPSAxMSArIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYyAqIDE2KSAqIDM7XG4gICAgICAgIGcubGluZVN0eWxlKDIuNSwgMHhmYjcxODUsIDAuOTUpO1xuICAgICAgICBnLnN0cm9rZUNpcmNsZShiZWFtWCwgcHksIHIpO1xuICAgICAgICBnLmZpbGxTdHlsZSgweGY0M2Y1ZSwgMC40NSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShiZWFtWCwgcHksIDYpO1xuICAgICAgICBnLmZpbGxTdHlsZSgweGZlZjA4YSwgMSk7XG4gICAgICAgIGcuZmlsbENpcmNsZShiZWFtWCwgcHksIDMpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZy5saW5lU3R5bGUoMiwgMHgzNGQzOTksIDAuOSk7XG4gICAgICAgIGcuc3Ryb2tlQ2lyY2xlKGJlYW1YLCBweSwgOSk7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4NmVlN2I3LCAxKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKGJlYW1YLCBweSwgMy41KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBSZWFkb3V0IHBpbGwgY2VudGVyZWQgY2xlYW5seSBpbiB0aGUgaGVhZGVyIGJhciAobmV2ZXIgb3ZlcmxhcHMgbW9kZSB0aXRsZSBvciBzZXJpYWwpXG4gICAgY29uc3QgeEZvcm1hdHRlZCA9IChNYXRoLnJvdW5kKHRoaXMuc2Nhbm5lclggKiAxMCkgLyAxMCkudG9GaXhlZCgxKTtcbiAgICBjb25zdCBoaXRMYWJlbCA9IG11bHRpSGl0XG4gICAgICA/IGB4PSR7eEZvcm1hdHRlZH0gXHUwMEI3ICR7dGhpcy5zY2FubmVySGl0cy5sZW5ndGh9IEhJVFMhYFxuICAgICAgOiBgeD0ke3hGb3JtYXR0ZWR9IFx1MDBCNyAke3RoaXMuc2Nhbm5lckhpdHMubGVuZ3RofSBISVRgO1xuICAgIHRoaXMuc2Nhbm5lclJlYWRvdXRUZXh0XG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldFRleHQoaGl0TGFiZWwpXG4gICAgICAuc2V0Q29sb3IobXVsdGlIaXQgPyAnI2ZkYTRhZicgOiAnI2E1ZjNmYycpXG4gICAgICAuc2V0UG9zaXRpb24oc3IueCArIHNyLncgKiAwLjUzLCBzci55ICsgNCArIGhlYWRlckggKiAwLjUpXG4gICAgICAuc2V0VmlzaWJsZSh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0ZlZWRiYWNrT3ZlcmxheXMoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMub3ZlcmxheUdmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgTCA9IHRoaXMubGF5b3V0O1xuXG4gICAgLy8gUmVkIGFsYXJtIGVkZ2UgZmxhc2hcbiAgICBpZiAodGhpcy5hbGFybUZsYXNoQWxwaGEgPiAwKSB7XG4gICAgICBnLmZpbGxTdHlsZSgweGUxMWQ0OCwgdGhpcy5hbGFybUZsYXNoQWxwaGEgKiAwLjMyKTtcbiAgICAgIGcuZmlsbFJlY3QoMCwgMCwgTC53LCBMLmgpO1xuICAgICAgZy5saW5lU3R5bGUoOCwgMHhmNDNmNWUsIHRoaXMuYWxhcm1GbGFzaEFscGhhKTtcbiAgICAgIGcuc3Ryb2tlUmVjdCg0LCA0LCBMLncgLSA4LCBMLmggLSA4KTtcbiAgICB9XG5cbiAgICAvLyBTcGFya3NcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGEgPSBQaGFzZXIuTWF0aC5DbGFtcChwLmxpZmUgLyBwLm1heExpZmUsIDAsIDEpO1xuICAgICAgZy5maWxsU3R5bGUocC5jb2xvciwgYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGEpO1xuICAgIH1cblxuICAgIC8vIEluayBzdGFtcCBvbiByZXNvbHZlZCB1bml0XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy51bml0UGhhc2UgPT09ICdyZXNvbHZlZCcgJiYgdGhpcy5zdGFtcEFuaW1Qcm9ncmVzcyA+IDApIHtcbiAgICAgIGNvbnN0IHNyID0gdGhpcy5nZXRBY3RpdmVTY3JlZW5SZWN0KCk7XG4gICAgICBjb25zdCBjeCA9IHNyLnggKyBzci53ICogMC41O1xuICAgICAgY29uc3QgY3kgPSBzci55ICsgc3IuaCAqIDAuNTQ7XG4gICAgICBjb25zdCBlYXNlU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgxLjggLSB0aGlzLnN0YW1wQW5pbVByb2dyZXNzICogMC44LCAxLCAxLjgpO1xuICAgICAgY29uc3QgaXNQYXNzU3RhbXAgPSB0aGlzLmxhc3RTdGFtcGVkQXNGdW5jdGlvbjtcbiAgICAgIGNvbnN0IGxhYmVsID0gdGhpcy5sYXN0UmVzdWx0Q29ycmVjdFxuICAgICAgICA/IGlzUGFzc1N0YW1wXG4gICAgICAgICAgPyAnQ0VSVElGSUVEOlxcbkZVTkNUSU9OJ1xuICAgICAgICAgIDogJ1JFSkVDVEVEOlxcbk5PTi1GVU5DVElPTidcbiAgICAgICAgOiAnQUxBUk06XFxuV1JPTkcgU1RBTVAhJztcbiAgICAgIGNvbnN0IGNvbG9yID0gdGhpcy5sYXN0UmVzdWx0Q29ycmVjdFxuICAgICAgICA/IGlzUGFzc1N0YW1wXG4gICAgICAgICAgPyAnIzM0ZDM5OSdcbiAgICAgICAgICA6ICcjMzhiZGY4J1xuICAgICAgICA6ICcjZmI3MTg1JztcblxuICAgICAgdGhpcy5zdGFtcFRleHRcbiAgICAgICAgLnNldFRleHQobGFiZWwpXG4gICAgICAgIC5zZXRDb2xvcihjb2xvcilcbiAgICAgICAgLnNldEZvbnRTaXplKEwuY29tcGFjdCA/ICcyMHB4JyA6ICcyOHB4JylcbiAgICAgICAgLnNldFBvc2l0aW9uKGN4LCBjeSlcbiAgICAgICAgLnNldEFuZ2xlKGlzUGFzc1N0YW1wID8gLTcgOiA3KVxuICAgICAgICAuc2V0U2NhbGUoZWFzZVNjYWxlKVxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zdGFtcFRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuXG4gICAgLy8gRWR1Y2F0aW9uYWwgbWljcm8tY2FsbG91dCBiYW5uZXIgYmVsb3cgdG9wIEhVRFxuICAgIGlmICh0aGlzLmNhbGxvdXRUaW1lciA+IDAgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgYncgPSBNYXRoLm1pbig1NjAsIEwudyAtIDMyKTtcbiAgICAgIGNvbnN0IGJoID0gTC5jb21wYWN0ID8gMzQgOiA0MDtcbiAgICAgIGNvbnN0IGJ4ID0gKEwudyAtIGJ3KSAqIDAuNTtcbiAgICAgIGNvbnN0IGJ5ID0gTC50b3BIdWRIICsgODtcbiAgICAgIGcuZmlsbFN0eWxlKHRoaXMuY2FsbG91dElzRXJyb3IgPyAweDRjMDUxOSA6IDB4MDY0ZTNiLCAwLjk0KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJ4LCBieSwgYncsIGJoLCA4KTtcbiAgICAgIGcubGluZVN0eWxlKDIsIHRoaXMuY2FsbG91dElzRXJyb3IgPyAweGZiNzE4NSA6IDB4MzRkMzk5LCAwLjkpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChieCwgYnksIGJ3LCBiaCwgOCk7XG4gICAgICB0aGlzLmNhbGxvdXRCYW5uZXJUZXh0XG4gICAgICAgIC5zZXRUZXh0KHRoaXMuY2FsbG91dFRleHQpXG4gICAgICAgIC5zZXRGb250U2l6ZShMLmNvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcpXG4gICAgICAgIC5zZXRQb3NpdGlvbihMLncgKiAwLjUsIGJ5ICsgYmggKiAwLjUpXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmNhbGxvdXRCYW5uZXJUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIFdvcmtiZW5jaCB0aWVyLXVwIGNlbGVicmF0aW9uIGJhbm5lclxuICAgIGlmICh0aGlzLnRpZXJCYW5uZXJUaW1lciA+IDAgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgdGhpcy50aWVyVXBUZXh0XG4gICAgICAgIC5zZXRUZXh0KHRoaXMudGllckJhbm5lclRleHQpXG4gICAgICAgIC5zZXRQb3NpdGlvbihMLncgKiAwLjUsIEwudG9wSHVkSCArICh0aGlzLmNhbGxvdXRUaW1lciA+IDAgPyA1OCA6IDI0KSlcbiAgICAgICAgLnNldEFscGhhKE1hdGgubWluKDEsIHRoaXMudGllckJhbm5lclRpbWVyICogMS41KSlcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGllclVwVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICAvLyBTY29yZSBwb3B1cHNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHRoaXMucG9wdXBUZXh0cy5sZW5ndGg7IGkrKykge1xuICAgICAgY29uc3QgdHh0ID0gdGhpcy5wb3B1cFRleHRzW2ldO1xuICAgICAgY29uc3QgcG9wID0gdGhpcy5zY29yZVBvcHVwc1tpXTtcbiAgICAgIGlmIChwb3ApIHtcbiAgICAgICAgdHh0XG4gICAgICAgICAgLnNldFRleHQocG9wLnRleHQpXG4gICAgICAgICAgLnNldENvbG9yKHBvcC5jb2xvcilcbiAgICAgICAgICAuc2V0UG9zaXRpb24ocG9wLngsIHBvcC55KVxuICAgICAgICAgIC5zZXRBbHBoYShQaGFzZXIuTWF0aC5DbGFtcChwb3AubGlmZSAqIDEuNCwgMCwgMSkpXG4gICAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0eHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3SHVkQW5kQ29uc29sZSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5odWRHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIGNvbnN0IEwgPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCB2aXNpYmxlID0gdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcblxuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgdGhpcy5odWRCZXN0VGV4dC5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIHRoaXMuaHVkU3RyZWFrVGV4dC5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIHRoaXMuaHVkVGllclRleHQuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICB0aGlzLmh1ZE11dGVUZXh0LnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgdGhpcy5wYXNzQnRuTGFiZWwuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICB0aGlzLnJlamVjdEJ0bkxhYmVsLnNldFZpc2libGUodmlzaWJsZSk7XG4gICAgdGhpcy5oaW50VGV4dC5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIGNvbnN0IHNob3dLZXlzID0gdmlzaWJsZSAmJiAhdGhpcy5pc0NvYXJzZVBvaW50ZXIgJiYgIUwuY29tcGFjdDtcbiAgICB0aGlzLnBhc3NCdG5LZXkuc2V0VmlzaWJsZShzaG93S2V5cyk7XG4gICAgdGhpcy5yZWplY3RCdG5LZXkuc2V0VmlzaWJsZShzaG93S2V5cyk7XG5cbiAgICBpZiAoIXZpc2libGUpIHJldHVybjtcblxuICAgIC8vIFRvcCBIVUQgYmFyIGJhY2tpbmdcbiAgICBnLmZpbGxTdHlsZSgweDA3MTAxZiwgMC45KTtcbiAgICBnLmZpbGxSZWN0KDAsIDAsIEwudywgTC50b3BIdWRIKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MjJkM2VlLCAwLjM1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKDAsIEwudG9wSHVkSCwgTC53LCBMLnRvcEh1ZEgpO1xuXG4gICAgLy8gVXBkYXRlIEhVRCBsYWJlbHNcbiAgICBjb25zdCBoaWdoID0gTWF0aC5tYXgodGhpcy5jYWxsYmFja3M/LmdldEhpZ2hTY29yZSgpID8/IDAsIHRoaXMuc2NvcmUpO1xuICAgIHRoaXMuaHVkU2NvcmVUZXh0LnNldFRleHQoYFNDT1JFICR7dGhpcy5zY29yZX1gKTtcbiAgICB0aGlzLmh1ZEJlc3RUZXh0LnNldFRleHQoYEJFU1QgJHtoaWdofWApO1xuICAgIGNvbnN0IG11bHQgPSB0aGlzLmdldE11bHRpcGxpZXIoKTtcbiAgICB0aGlzLmh1ZFN0cmVha1RleHRcbiAgICAgIC5zZXRUZXh0KGBTVFJFQUsgJHt0aGlzLnN0cmVha30gXHUwMEI3IHgke211bHR9YClcbiAgICAgIC5zZXRDb2xvcihtdWx0ID49IDMgPyAnI2ZiYmYyNCcgOiBtdWx0ID49IDIgPyAnIzM0ZDM5OScgOiAnIzY3ZThmOScpO1xuICAgIHRoaXMuaHVkVGllclRleHQuc2V0VGV4dChgTFZMICR7dGhpcy50aWVyICsgMX0gXHUwMEI3ICR7VElFUl9OQU1FU1t0aGlzLnRpZXJdLnRvVXBwZXJDYXNlKCl9YCk7XG5cbiAgICAvLyAzIFF1YWxpdHkgSW5zcGVjdGlvbiBMaXZlcyAoZ2xvd2luZyBoZXhhZ29uYWwgc2hpZWxkcykgbGVmdCBvZiBNdXRlIGJ1dHRvblxuICAgIGNvbnN0IGxpZmVTcGFjaW5nID0gTC5jb21wYWN0ID8gMjQgOiAzMDtcbiAgICBjb25zdCBsaWZlU3RhcnRYID0gTC5tdXRlQnRuUmVjdC54IC0gMTYgLSBsaWZlU3BhY2luZyAqIDIuNTtcbiAgICBjb25zdCBsaWZlWSA9IEwudG9wSHVkSCAqIDAuNSArIDI7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAzOyBpKyspIHtcbiAgICAgIGNvbnN0IGx4ID0gbGlmZVN0YXJ0WCArIGkgKiBsaWZlU3BhY2luZztcbiAgICAgIGNvbnN0IGFsaXZlID0gaSA8IHRoaXMubGl2ZXM7XG4gICAgICBnLmZpbGxTdHlsZShhbGl2ZSA/IDB4MTBiOTgxIDogMHgxZTI5M2IsIGFsaXZlID8gMC45NSA6IDAuNyk7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChseCAtIDksIGxpZmVZIC0gMTAsIDE4LCAyMCwgNSk7XG4gICAgICBnLmxpbmVTdHlsZSgyLCBhbGl2ZSA/IDB4NmVlN2I3IDogMHg0NzU1NjksIDEpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChseCAtIDksIGxpZmVZIC0gMTAsIDE4LCAyMCwgNSk7XG4gICAgICBpZiAoYWxpdmUpIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhlY2ZkZjUsIDEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUobHgsIGxpZmVZLCAzLjUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIE11dGUgdG9nZ2xlIGJ1dHRvblxuICAgIGNvbnN0IG11dGVkID0gdGhpcy5jYWxsYmFja3M/LmF1ZGlvLmlzTXV0ZWQoKSA/PyBmYWxzZTtcbiAgICBnLmZpbGxTdHlsZShtdXRlZCA/IDB4MzMxODI2IDogMHgwZTI0M2QsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KEwubXV0ZUJ0blJlY3QueCwgTC5tdXRlQnRuUmVjdC55LCBMLm11dGVCdG5SZWN0LncsIEwubXV0ZUJ0blJlY3QuaCwgNyk7XG4gICAgZy5saW5lU3R5bGUoMS41LCBtdXRlZCA/IDB4ZmI3MTg1IDogMHgzOGJkZjgsIDAuNzUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoTC5tdXRlQnRuUmVjdC54LCBMLm11dGVCdG5SZWN0LnksIEwubXV0ZUJ0blJlY3QudywgTC5tdXRlQnRuUmVjdC5oLCA3KTtcbiAgICB0aGlzLmh1ZE11dGVUZXh0LnNldFRleHQobXV0ZWQgPyAnTVVURUQnIDogJ1NGWCBPTicpLnNldENvbG9yKG11dGVkID8gJyNmZGE0YWYnIDogJyM2N2U4ZjknKTtcblxuICAgIC8vIEJvdHRvbSBhY3Rpb24gY29uc29sZSBiYWNraW5nXG4gICAgZy5maWxsU3R5bGUoMHgwNzEwMWYsIDAuOTIpO1xuICAgIGcuZmlsbFJlY3QoMCwgTC5oIC0gTC5ib3R0b21CYXJILCBMLncsIEwuYm90dG9tQmFySCk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC4zNSk7XG4gICAgZy5saW5lQmV0d2VlbigwLCBMLmggLSBMLmJvdHRvbUJhckgsIEwudywgTC5oIC0gTC5ib3R0b21CYXJIKTtcblxuICAgIC8vIENvbnRleHR1YWwgaGludCBhYm92ZSBidXR0b25zXG4gICAgaWYgKHRoaXMuY3VycmVudFVuaXQ/Lm1vZGUgPT09ICdncmFwaCcpIHtcbiAgICAgIHRoaXMuaGludFRleHQuc2V0VGV4dChcbiAgICAgICAgdGhpcy5pc0NvYXJzZVBvaW50ZXJcbiAgICAgICAgICA/ICdEcmFnIGFjcm9zcyBvc2NpbGxvc2NvcGUgdG8gc3dlZXAgVmVydGljYWwgTGluZSBTY2FubmVyJ1xuICAgICAgICAgIDogJ1N3ZWVwIE1vdXNlIG9yIEEvRCAvIFx1MjE5MC9cdTIxOTIgYWNyb3NzIGdyYXBoIFx1MDBCNyBWZXJ0aWNhbCBMaW5lIFRlc3QnXG4gICAgICApO1xuICAgIH0gZWxzZSBpZiAodGhpcy5jdXJyZW50VW5pdD8ubW9kZSA9PT0gJ21hcHBpbmcnKSB7XG4gICAgICB0aGlzLmhpbnRUZXh0LnNldFRleHQoJ0NoZWNrIGlmIGFueSBEb21haW4gKHgpIG5vZGUgZmlyZXMgMisgd2lyZXMgdG8gZGlmZmVyZW50IG91dHB1dHMnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5oaW50VGV4dC5zZXRUZXh0KCdDaGVjayBpZiBhbnkgSW5wdXQgKHgpIHJlcGVhdHMgd2l0aCBhIGRpZmZlcmVudCBPdXRwdXQgKHkpJyk7XG4gICAgfVxuXG4gICAgLy8gUEFTUyAoXCJGVU5DVElPTlwiKSBidXR0b25cbiAgICBjb25zdCBicCA9IEwuYnRuUGFzc1JlY3Q7XG4gICAgZy5maWxsU3R5bGUodGhpcy5idG5QYXNzSG92ZXJlZCA/IDB4MDU5NjY5IDogMHgwNDc4NTcsIDAuOTYpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJwLngsIGJwLnksIGJwLncsIGJwLmgsIDEwKTtcbiAgICBnLmxpbmVTdHlsZSgyLjUsIDB4MzRkMzk5LCAwLjk1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGJwLngsIGJwLnksIGJwLncsIGJwLmgsIDEwKTtcblxuICAgIC8vIFJFSkVDVCAoXCJOT04tRlVOQ1RJT05cIikgYnV0dG9uXG4gICAgY29uc3QgYnIgPSBMLmJ0blJlamVjdFJlY3Q7XG4gICAgZy5maWxsU3R5bGUodGhpcy5idG5SZWplY3RIb3ZlcmVkID8gMHhlMTFkNDggOiAweGJlMTIzYywgMC45Nik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoYnIueCwgYnIueSwgYnIudywgYnIuaCwgMTApO1xuICAgIGcubGluZVN0eWxlKDIuNSwgMHhmYjcxODUsIDAuOTUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoYnIueCwgYnIueSwgYnIudywgYnIuaCwgMTApO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuY2FsbGJhY2tzPy5nZXRIaWdoU2NvcmUoKSA/PyAwLCB0aGlzLnNjb3JlKSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIG11bHRpcGxpZXI6IHRoaXMuZ2V0TXVsdGlwbGllcigpLFxuICAgICAgdGllcjogdGhpcy50aWVyLFxuICAgICAgY2VydGlmaWVkQ291bnQ6IHRoaXMuY2VydGlmaWVkQ291bnQsXG4gICAgICB1bml0TW9kZTogdGhpcy5jdXJyZW50VW5pdD8ubW9kZSA/PyBudWxsLFxuICAgICAgdW5pdElzRnVuY3Rpb246IHRoaXMuY3VycmVudFVuaXQ/LmlzRnVuY3Rpb24gPz8gbnVsbCxcbiAgICAgIHVuaXRHbGl0Y2h5OiB0aGlzLmN1cnJlbnRVbml0Py5nbGl0Y2h5ID8/IGZhbHNlLFxuICAgICAgc2Nhbm5lclg6IE1hdGgucm91bmQodGhpcy5zY2FubmVyWCAqIDEwMCkgLyAxMDAsXG4gICAgICBzY2FubmVySGl0czogdGhpcy5zY2FubmVySGl0cy5sZW5ndGgsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmluc3BlY3RvclNwcml0ZT8ueCA/PyAwKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmluc3BlY3RvclNwcml0ZT8ueSA/PyAwKSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxufVxuIiwgImltcG9ydCB7XG4gIENvbnRyb2xsZXJVbml0LFxuICBHcmFwaERhdGEsXG4gIEluc3BlY3Rpb25Nb2RlLFxuICBNYXBwaW5nRGF0YSxcbiAgUG9pbnQyRCxcbiAgVGFibGVEYXRhLFxufSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gcmFuZEludChtaW46IG51bWJlciwgbWF4OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKG1heCAtIG1pbiArIDEpKSArIG1pbjtcbn1cblxuZnVuY3Rpb24gcGljazxUPihhcnI6IHJlYWRvbmx5IFRbXSk6IFQge1xuICByZXR1cm4gYXJyW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGFyci5sZW5ndGgpXTtcbn1cblxuZnVuY3Rpb24gc2h1ZmZsZTxUPihhcnI6IFRbXSk6IFRbXSB7XG4gIGNvbnN0IG91dCA9IGFyci5zbGljZSgpO1xuICBmb3IgKGxldCBpID0gb3V0Lmxlbmd0aCAtIDE7IGkgPiAwOyBpLS0pIHtcbiAgICBjb25zdCBqID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKGkgKyAxKSk7XG4gICAgW291dFtpXSwgb3V0W2pdXSA9IFtvdXRbal0sIG91dFtpXV07XG4gIH1cbiAgcmV0dXJuIG91dDtcbn1cblxuZnVuY3Rpb24gbWFrZVNlcmlhbChpZDogbnVtYmVyLCBtb2RlOiBJbnNwZWN0aW9uTW9kZSk6IHN0cmluZyB7XG4gIGNvbnN0IHByZWZpeCA9IG1vZGUgPT09ICdncmFwaCcgPyAnT1NDJyA6IG1vZGUgPT09ICdtYXBwaW5nJyA/ICdNQVAnIDogJ1RCTCc7XG4gIGNvbnN0IHN1ZmZpeCA9IFN0cmluZy5mcm9tQ2hhckNvZGUoNjUgKyAoKGlkICogNykgJSAyNikpO1xuICByZXR1cm4gYCR7cHJlZml4fS0ke1N0cmluZyhpZCkucGFkU3RhcnQoMiwgJzAnKX0ke3N1ZmZpeH1gO1xufVxuXG4vKipcbiAqIENvbXB1dGVzIGFsbCBpbnRlcnNlY3Rpb25zIG9mIGEgdmVydGljYWwgbGluZSB4ID0geFZhbCB3aXRoIGEgR3JhcGhEYXRhIG9iamVjdC5cbiAqIEdyaWQgYm91bmRzOiB4IGluIFstNSwgNV0sIHkgaW4gWy00LCA0XS5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGdldEdyYXBoSW50ZXJzZWN0aW9ucyhncmFwaDogR3JhcGhEYXRhLCB4VmFsOiBudW1iZXIpOiBQb2ludDJEW10ge1xuICBjb25zdCBoaXRzOiBQb2ludDJEW10gPSBbXTtcbiAgaWYgKGdyYXBoLmtpbmQgPT09ICdwb2ludHMnKSB7XG4gICAgY29uc3QgdG9sID0gMC4zNDtcbiAgICBmb3IgKGNvbnN0IHB0IG9mIGdyYXBoLnBvaW50cykge1xuICAgICAgaWYgKE1hdGguYWJzKHB0LnggLSB4VmFsKSA8PSB0b2wpIHtcbiAgICAgICAgaGl0cy5wdXNoKHsgeDogcHQueCwgeTogcHQueSB9KTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGhpdHM7XG4gIH1cblxuICAvLyBDb250aW51b3VzIGN1cnZlOiBpbnRlcnNlY3QgeCA9IHhWYWwgd2l0aCBlYWNoIHBvbHlsaW5lIHNlZ21lbnRcbiAgZm9yIChjb25zdCBwb2x5IG9mIGdyYXBoLnBvbHlsaW5lcykge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgcG9seS5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBwb2x5W2ldO1xuICAgICAgY29uc3QgYiA9IHBvbHlbaSArIDFdO1xuICAgICAgY29uc3QgZHggPSBiLnggLSBhLng7XG5cbiAgICAgIGlmIChNYXRoLmFicyhkeCkgPCAxZS00KSB7XG4gICAgICAgIC8vIE5lYXItdmVydGljYWwgc2VnbWVudFxuICAgICAgICBpZiAoTWF0aC5hYnMoYS54IC0geFZhbCkgPD0gMC4xNCkge1xuICAgICAgICAgIGNvbnN0IHlMb3cgPSBNYXRoLm1pbihhLnksIGIueSk7XG4gICAgICAgICAgY29uc3QgeUhpZ2ggPSBNYXRoLm1heChhLnksIGIueSk7XG4gICAgICAgICAgaGl0cy5wdXNoKHsgeDogeFZhbCwgeTogeUxvdyArICh5SGlnaCAtIHlMb3cpICogMC4yNSB9KTtcbiAgICAgICAgICBoaXRzLnB1c2goeyB4OiB4VmFsLCB5OiB5TG93ICsgKHlIaWdoIC0geUxvdykgKiAwLjc1IH0pO1xuICAgICAgICB9XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuXG4gICAgICBjb25zdCBtaW5YID0gTWF0aC5taW4oYS54LCBiLngpO1xuICAgICAgY29uc3QgbWF4WCA9IE1hdGgubWF4KGEueCwgYi54KTtcbiAgICAgIGlmICh4VmFsID49IG1pblggJiYgeFZhbCA8PSBtYXhYKSB7XG4gICAgICAgIGNvbnN0IHQgPSAoeFZhbCAtIGEueCkgLyBkeDtcbiAgICAgICAgaWYgKHQgPj0gMCAmJiB0IDw9IDEpIHtcbiAgICAgICAgICBjb25zdCB5ID0gYS55ICsgdCAqIChiLnkgLSBhLnkpO1xuICAgICAgICAgIC8vIEF2b2lkIGR1cGxpY2F0ZSBoaXRzIGF0IHNoYXJlZCBwb2x5bGluZSB2ZXJ0aWNlc1xuICAgICAgICAgIGlmICghaGl0cy5zb21lKChoKSA9PiBNYXRoLmFicyhoLnkgLSB5KSA8IDAuMjgpKSB7XG4gICAgICAgICAgICBoaXRzLnB1c2goeyB4OiB4VmFsLCB5IH0pO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfVxuICAgIH1cbiAgfVxuICByZXR1cm4gaGl0cztcbn1cblxuZnVuY3Rpb24gZ2VuZXJhdGVHcmFwaFVuaXQoaWQ6IG51bWJlciwgaXNGdW5jdGlvbjogYm9vbGVhbiwgZGlmZmljdWx0eTogbnVtYmVyKToge1xuICBncmFwaDogR3JhcGhEYXRhO1xuICByZWFzb246IHN0cmluZztcbn0ge1xuICBjb25zdCB1c2VDdXJ2ZSA9IGRpZmZpY3VsdHkgPj0gMSA/IE1hdGgucmFuZG9tKCkgPCAwLjU2IDogTWF0aC5yYW5kb20oKSA8IDAuNDU7XG5cbiAgaWYgKCF1c2VDdXJ2ZSkge1xuICAgIC8vIERpc2NyZXRlIHNjYXR0ZXIgcGxvdCBvbiBbLTQsIDRdIHggWy0zLCAzXVxuICAgIGNvbnN0IHhQb29sID0gc2h1ZmZsZShbLTQsIC0zLCAtMiwgLTEsIDAsIDEsIDIsIDMsIDRdKTtcbiAgICBjb25zdCB5UG9vbCA9IFstMywgLTIsIC0xLCAwLCAxLCAyLCAzXTtcbiAgICBjb25zdCBjb3VudCA9IDU7XG5cbiAgICBpZiAoaXNGdW5jdGlvbikge1xuICAgICAgY29uc3QgeHMgPSB4UG9vbC5zbGljZSgwLCBjb3VudCkuc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuICAgICAgLy8gT2NjYXNpb25hbGx5IHJlcGVhdCBhIHktdmFsdWUgdG8gcmVpbmZvcmNlIHRoYXQgcmVwZWF0ZWQgeSBpcyBzdGlsbCBhIGZ1bmN0aW9uXG4gICAgICBjb25zdCBzaGFyZWRZID0gcGljayh5UG9vbCk7XG4gICAgICBjb25zdCBwb2ludHM6IFBvaW50MkRbXSA9IHhzLm1hcCgoeCwgaWR4KSA9PiAoe1xuICAgICAgICB4LFxuICAgICAgICB5OiBpZHggPT09IDEgfHwgaWR4ID09PSAzID8gc2hhcmVkWSA6IHBpY2soeVBvb2wpLFxuICAgICAgfSkpO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgZ3JhcGg6IHtcbiAgICAgICAgICBraW5kOiAncG9pbnRzJyxcbiAgICAgICAgICBwb2ludHMsXG4gICAgICAgICAgcG9seWxpbmVzOiBbXSxcbiAgICAgICAgICBzdWJ0aXRsZTogJ0RJU0NSRVRFIFNJR05BTCBQTE9UJyxcbiAgICAgICAgfSxcbiAgICAgICAgcmVhc29uOiAnRXZlcnkgeC12YWx1ZSBoYXMgYXQgbW9zdCAxIHBsb3R0ZWQgcG9pbnQgXHUyMDE0IHZhbGlkIEZ1bmN0aW9uIScsXG4gICAgICB9O1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBjb25mbGljdFggPSBwaWNrKFstMywgLTIsIC0xLCAwLCAxLCAyLCAzXSk7XG4gICAgICBjb25zdCB5MSA9IHBpY2soWy0zLCAtMiwgLTFdKTtcbiAgICAgIGNvbnN0IHkyID0gcGljayhbMSwgMiwgM10pO1xuICAgICAgY29uc3Qgb3RoZXJYcyA9IHhQb29sLmZpbHRlcigoeCkgPT4geCAhPT0gY29uZmxpY3RYKS5zbGljZSgwLCBjb3VudCAtIDIpO1xuICAgICAgY29uc3QgcG9pbnRzOiBQb2ludDJEW10gPSBbXG4gICAgICAgIHsgeDogY29uZmxpY3RYLCB5OiB5MSB9LFxuICAgICAgICB7IHg6IGNvbmZsaWN0WCwgeTogeTIgfSxcbiAgICAgICAgLi4ub3RoZXJYcy5tYXAoKHgpID0+ICh7IHgsIHk6IHBpY2soeVBvb2wpIH0pKSxcbiAgICAgIF07XG4gICAgICByZXR1cm4ge1xuICAgICAgICBncmFwaDoge1xuICAgICAgICAgIGtpbmQ6ICdwb2ludHMnLFxuICAgICAgICAgIHBvaW50cyxcbiAgICAgICAgICBwb2x5bGluZXM6IFtdLFxuICAgICAgICAgIGNvbmZsaWN0WCxcbiAgICAgICAgICBzdWJ0aXRsZTogJ0RJU0NSRVRFIFNJR05BTCBQTE9UJyxcbiAgICAgICAgfSxcbiAgICAgICAgcmVhc29uOiBgVmVydGljYWwgbGluZSBoaXQgMiBwb2ludHMgYXQgeCA9ICR7Y29uZmxpY3RYfSFgLFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICAvLyBDb250aW51b3VzIGN1cnZlIG9uIFstNC42LCA0LjZdIHggWy0zLjQsIDMuNF1cbiAgaWYgKGlzRnVuY3Rpb24pIHtcbiAgICBjb25zdCB2YXJpYW50ID0gcmFuZEludCgwLCA0KTtcbiAgICBjb25zdCBwb2x5OiBQb2ludDJEW10gPSBbXTtcbiAgICBjb25zdCBzdGVwcyA9IDY0O1xuXG4gICAgaWYgKHZhcmlhbnQgPT09IDApIHtcbiAgICAgIC8vIExpbmVhclxuICAgICAgY29uc3QgbSA9IHBpY2soWy0wLjY1LCAtMC40NSwgMC40NSwgMC42NV0pO1xuICAgICAgY29uc3QgYiA9IHJhbmRJbnQoLTEsIDEpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB4ID0gLTQuNCArICg4LjggKiBpKSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCB5ID0gbSAqIHggKyBiO1xuICAgICAgICBpZiAoTWF0aC5hYnMoeSkgPD0gMy41KSBwb2x5LnB1c2goeyB4LCB5IH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodmFyaWFudCA9PT0gMSkge1xuICAgICAgLy8gVXByaWdodCBvciBpbnZlcnRlZCBwYXJhYm9sYVxuICAgICAgY29uc3Qgc2lnbiA9IE1hdGgucmFuZG9tKCkgPCAwLjUgPyAxIDogLTE7XG4gICAgICBjb25zdCBzaGlmdFggPSBwaWNrKFstMSwgMCwgMV0pO1xuICAgICAgY29uc3Qgc2hpZnRZID0gc2lnbiA+IDAgPyAtMi40IDogMi40O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB4ID0gLTQuNCArICg4LjggKiBpKSAvIHN0ZXBzO1xuICAgICAgICBjb25zdCB5ID0gc2lnbiAqIDAuMjYgKiAoeCAtIHNoaWZ0WCkgKiAoeCAtIHNoaWZ0WCkgKyBzaGlmdFk7XG4gICAgICAgIGlmIChNYXRoLmFicyh5KSA8PSAzLjUpIHBvbHkucHVzaCh7IHgsIHkgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh2YXJpYW50ID09PSAyKSB7XG4gICAgICAvLyBTaW5lIHdhdmVcbiAgICAgIGNvbnN0IGFtcCA9IHBpY2soWzEuOCwgMi4zXSk7XG4gICAgICBjb25zdCBmcmVxID0gcGljayhbMC43NSwgMC45NV0pO1xuICAgICAgY29uc3QgcGhhc2UgPSBwaWNrKFswLCAxLjJdKTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgeCA9IC00LjQgKyAoOC44ICogaSkgLyBzdGVwcztcbiAgICAgICAgcG9seS5wdXNoKHsgeCwgeTogYW1wICogTWF0aC5zaW4oZnJlcSAqIHggKyBwaGFzZSkgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIGlmICh2YXJpYW50ID09PSAzKSB7XG4gICAgICAvLyBBYnNvbHV0ZSB2YWx1ZSBWLXNoYXBlXG4gICAgICBjb25zdCBzaWduID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMTtcbiAgICAgIGNvbnN0IGggPSBwaWNrKFstMSwgMCwgMV0pO1xuICAgICAgY29uc3QgayA9IHNpZ24gPiAwID8gLTIuMiA6IDIuMjtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgeCA9IC00LjQgKyAoOC44ICogaSkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgeSA9IHNpZ24gKiAwLjg1ICogTWF0aC5hYnMoeCAtIGgpICsgaztcbiAgICAgICAgaWYgKE1hdGguYWJzKHkpIDw9IDMuNSkgcG9seS5wdXNoKHsgeCwgeSB9KTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gU21vb3RoIGN1YmljXG4gICAgICBjb25zdCBzaWduID0gTWF0aC5yYW5kb20oKSA8IDAuNSA/IDEgOiAtMTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgY29uc3QgeCA9IC00LjIgKyAoOC40ICogaSkgLyBzdGVwcztcbiAgICAgICAgY29uc3QgeSA9IHNpZ24gKiAoMC4wNjUgKiB4ICogeCAqIHggLSAwLjU1ICogeCk7XG4gICAgICAgIGlmIChNYXRoLmFicyh5KSA8PSAzLjUpIHBvbHkucHVzaCh7IHgsIHkgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIGdyYXBoOiB7XG4gICAgICAgIGtpbmQ6ICdjdXJ2ZScsXG4gICAgICAgIHBvaW50czogW10sXG4gICAgICAgIHBvbHlsaW5lczogW3BvbHldLFxuICAgICAgICBzdWJ0aXRsZTogJ0NPTlRJTlVPVVMgV0FWRUZPUk0nLFxuICAgICAgfSxcbiAgICAgIHJlYXNvbjogJ0V2ZXJ5IHZlcnRpY2FsIGxpbmUgY3Jvc3NlcyB0aGUgY3VydmUgYXQgbW9zdCBvbmNlIFx1MjAxNCB2YWxpZCBGdW5jdGlvbiEnLFxuICAgIH07XG4gIH0gZWxzZSB7XG4gICAgY29uc3QgdmFyaWFudCA9IHJhbmRJbnQoMCwgMyk7XG4gICAgY29uc3QgcG9seTogUG9pbnQyRFtdID0gW107XG4gICAgY29uc3Qgc3RlcHMgPSA2ODtcbiAgICBsZXQgY29uZmxpY3RYID0gMDtcblxuICAgIGlmICh2YXJpYW50ID09PSAwKSB7XG4gICAgICAvLyBTaWRld2F5cyBwYXJhYm9sYSB4ID0gc2lnbiAqIDAuNDIgKiB5XjIgKyBzaGlmdFhcbiAgICAgIGNvbnN0IG9wZW5SaWdodCA9IE1hdGgucmFuZG9tKCkgPCAwLjU7XG4gICAgICBjb25zdCBzaGlmdFggPSBvcGVuUmlnaHQgPyAtMi44IDogMi44O1xuICAgICAgY29uZmxpY3RYID0gb3BlblJpZ2h0ID8gMCA6IDA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHkgPSAtMy4xICsgKDYuMiAqIGkpIC8gc3RlcHM7XG4gICAgICAgIGNvbnN0IHggPSAob3BlblJpZ2h0ID8gMC41MiA6IC0wLjUyKSAqIHkgKiB5ICsgc2hpZnRYO1xuICAgICAgICBpZiAoTWF0aC5hYnMoeCkgPD0gNC41KSBwb2x5LnB1c2goeyB4LCB5IH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodmFyaWFudCA9PT0gMSkge1xuICAgICAgLy8gQ2lyY2xlIG9yIEVsbGlwc2VcbiAgICAgIGNvbnN0IGN4ID0gcGljayhbLTEsIDAsIDFdKTtcbiAgICAgIGNvbnN0IHJ4ID0gcGljayhbMi40LCAyLjhdKTtcbiAgICAgIGNvbnN0IHJ5ID0gcGljayhbMi4yLCAyLjZdKTtcbiAgICAgIGNvbmZsaWN0WCA9IGN4O1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RlcHM7IGkrKykge1xuICAgICAgICBjb25zdCB0aGV0YSA9IChNYXRoLlBJICogMiAqIGkpIC8gc3RlcHM7XG4gICAgICAgIHBvbHkucHVzaCh7IHg6IGN4ICsgcnggKiBNYXRoLmNvcyh0aGV0YSksIHk6IHJ5ICogTWF0aC5zaW4odGhldGEpIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAodmFyaWFudCA9PT0gMikge1xuICAgICAgLy8gSG9yaXpvbnRhbCBTLWN1cnZlICh4ID0gMi42IHNpbigxLjI1IHkpKSAtPiBjcm9zc2VzIHggPSAwIGF0IHkgPSAtMi41MSwgMCwgKzIuNTFcbiAgICAgIGNvbmZsaWN0WCA9IDA7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8PSBzdGVwczsgaSsrKSB7XG4gICAgICAgIGNvbnN0IHkgPSAtMy4yICsgKDYuNCAqIGkpIC8gc3RlcHM7XG4gICAgICAgIGNvbnN0IHggPSAyLjYgKiBNYXRoLnNpbigxLjI1ICogeSk7XG4gICAgICAgIHBvbHkucHVzaCh7IHgsIHkgfSk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIFZlcnRpY2FsIGxpbmUgc2VnbWVudFxuICAgICAgY29uZmxpY3RYID0gcGljayhbLTIsIC0xLCAxLCAyXSk7XG4gICAgICBwb2x5LnB1c2goeyB4OiBjb25mbGljdFgsIHk6IC0zLjAgfSwgeyB4OiBjb25mbGljdFgsIHk6IDMuMCB9KTtcbiAgICB9XG5cbiAgICByZXR1cm4ge1xuICAgICAgZ3JhcGg6IHtcbiAgICAgICAga2luZDogJ2N1cnZlJyxcbiAgICAgICAgcG9pbnRzOiBbXSxcbiAgICAgICAgcG9seWxpbmVzOiBbcG9seV0sXG4gICAgICAgIGNvbmZsaWN0WCxcbiAgICAgICAgc3VidGl0bGU6ICdDT05USU5VT1VTIFdBVkVGT1JNJyxcbiAgICAgIH0sXG4gICAgICByZWFzb246IGBWZXJ0aWNhbCBsaW5lIGNyb3NzZXMgdGhlIGN1cnZlIG11bHRpcGxlIHRpbWVzIGF0IHggPSAke2NvbmZsaWN0WH0hYCxcbiAgICB9O1xuICB9XG59XG5cbmZ1bmN0aW9uIGdlbmVyYXRlTWFwcGluZ1VuaXQoaXNGdW5jdGlvbjogYm9vbGVhbik6IHtcbiAgbWFwcGluZzogTWFwcGluZ0RhdGE7XG4gIHJlYXNvbjogc3RyaW5nO1xufSB7XG4gIGNvbnN0IGlucHV0Q291bnQgPSByYW5kSW50KDMsIDQpO1xuICBjb25zdCBvdXRwdXRDb3VudCA9IHJhbmRJbnQoMywgNCk7XG4gIGNvbnN0IGlucHV0UG9vbCA9IHNodWZmbGUoWy00LCAtMiwgLTEsIDAsIDEsIDIsIDMsIDUsIDYsIDhdKTtcbiAgY29uc3Qgb3V0cHV0UG9vbCA9IHNodWZmbGUoWy01LCAtMywgMCwgMiwgNCwgNywgOSwgMTAsIDEyXSk7XG4gIGNvbnN0IGlucHV0cyA9IGlucHV0UG9vbC5zbGljZSgwLCBpbnB1dENvdW50KS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gIGNvbnN0IG91dHB1dHMgPSBvdXRwdXRQb29sLnNsaWNlKDAsIG91dHB1dENvdW50KS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG5cbiAgaWYgKGlzRnVuY3Rpb24pIHtcbiAgICAvLyBFYWNoIGlucHV0IGZpcmVzIGV4YWN0bHkgMSB3aXJlIChjYW4gc2hhcmUgYW4gb3V0cHV0IFx1MjAxNCB2YWxpZCEpXG4gICAgY29uc3Qgd2lyZXM6IHsgZnJvbUlkeDogbnVtYmVyOyB0b0lkeDogbnVtYmVyIH1bXSA9IFtdO1xuICAgIGNvbnN0IHRhcmdldE9yZGVyID0gc2h1ZmZsZShvdXRwdXRzLm1hcCgoXywgaWR4KSA9PiBpZHgpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGlucHV0Q291bnQ7IGkrKykge1xuICAgICAgY29uc3QgdG9JZHggPVxuICAgICAgICBpIDwgdGFyZ2V0T3JkZXIubGVuZ3RoXG4gICAgICAgICAgPyB0YXJnZXRPcmRlcltpXVxuICAgICAgICAgIDogcmFuZEludCgwLCBvdXRwdXRDb3VudCAtIDEpO1xuICAgICAgd2lyZXMucHVzaCh7IGZyb21JZHg6IGksIHRvSWR4IH0pO1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgbWFwcGluZzogeyBpbnB1dHMsIG91dHB1dHMsIHdpcmVzIH0sXG4gICAgICByZWFzb246ICdFdmVyeSBkb21haW4gbm9kZSBmaXJlcyBleGFjdGx5IDEgb3V0cHV0IHdpcmUgXHUyMDE0IHZhbGlkIEZ1bmN0aW9uIScsXG4gICAgfTtcbiAgfSBlbHNlIHtcbiAgICAvLyBPbmUgaW5wdXQgZm9ya3MgdG8gMiBkaXN0aW5jdCBvdXRwdXRzIVxuICAgIGNvbnN0IGNvbmZsaWN0SW5wdXRJZHggPSByYW5kSW50KDAsIGlucHV0Q291bnQgLSAxKTtcbiAgICBjb25zdCBvdXRJbmRpY2VzID0gc2h1ZmZsZShvdXRwdXRzLm1hcCgoXywgaWR4KSA9PiBpZHgpKTtcbiAgICBjb25zdCBmb3JrT3V0MSA9IG91dEluZGljZXNbMF07XG4gICAgY29uc3QgZm9ya091dDIgPSBvdXRJbmRpY2VzWzFdO1xuICAgIGNvbnN0IHdpcmVzOiB7IGZyb21JZHg6IG51bWJlcjsgdG9JZHg6IG51bWJlciB9W10gPSBbXTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgaW5wdXRDb3VudDsgaSsrKSB7XG4gICAgICBpZiAoaSA9PT0gY29uZmxpY3RJbnB1dElkeCkge1xuICAgICAgICB3aXJlcy5wdXNoKHsgZnJvbUlkeDogaSwgdG9JZHg6IGZvcmtPdXQxIH0pO1xuICAgICAgICB3aXJlcy5wdXNoKHsgZnJvbUlkeDogaSwgdG9JZHg6IGZvcmtPdXQyIH0pO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgd2lyZXMucHVzaCh7IGZyb21JZHg6IGksIHRvSWR4OiByYW5kSW50KDAsIG91dHB1dENvdW50IC0gMSkgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgcmV0dXJuIHtcbiAgICAgIG1hcHBpbmc6IHsgaW5wdXRzLCBvdXRwdXRzLCB3aXJlcywgY29uZmxpY3RJbnB1dElkeCB9LFxuICAgICAgcmVhc29uOiBgSW5wdXQgJHtpbnB1dHNbY29uZmxpY3RJbnB1dElkeF19IGZvcmtlZCB0byB0d28gb3V0cHV0cyAoJHtvdXRwdXRzW2ZvcmtPdXQxXX0gYW5kICR7b3V0cHV0c1tmb3JrT3V0Ml19KSFgLFxuICAgIH07XG4gIH1cbn1cblxuZnVuY3Rpb24gZ2VuZXJhdGVUYWJsZVVuaXQoaXNGdW5jdGlvbjogYm9vbGVhbik6IHtcbiAgdGFibGU6IFRhYmxlRGF0YTtcbiAgcmVhc29uOiBzdHJpbmc7XG59IHtcbiAgY29uc3Qgcm93Q291bnQgPSA1O1xuICBjb25zdCB4UG9vbCA9IHNodWZmbGUoWy00LCAtMywgLTIsIC0xLCAwLCAxLCAyLCAzLCA0LCA1LCA2XSk7XG4gIGNvbnN0IHlQb29sID0gWy02LCAtNCwgLTIsIC0xLCAwLCAxLCAzLCA1LCA3LCA5XTtcblxuICBpZiAoaXNGdW5jdGlvbikge1xuICAgIGNvbnN0IHhzID0geFBvb2wuc2xpY2UoMCwgcm93Q291bnQpO1xuICAgIGNvbnN0IHJlcGVhdGVkWSA9IHBpY2soeVBvb2wpO1xuICAgIGNvbnN0IHJvd3MgPSB4cy5tYXAoKHgsIGlkeCkgPT4gKHtcbiAgICAgIHgsXG4gICAgICB5OiBpZHggPT09IDEgfHwgaWR4ID09PSAzID8gcmVwZWF0ZWRZIDogcGljayh5UG9vbCksXG4gICAgfSkpO1xuICAgIHJldHVybiB7XG4gICAgICB0YWJsZTogeyByb3dzIH0sXG4gICAgICByZWFzb246ICdFdmVyeSBpbnB1dCB4IGFwcGVhcnMgb25jZSB3aXRoIGEgc2luZ2xlIG91dHB1dCBcdTIwMTQgdmFsaWQgRnVuY3Rpb24hJyxcbiAgICB9O1xuICB9IGVsc2Uge1xuICAgIGNvbnN0IGNvbmZsaWN0WCA9IHhQb29sWzBdO1xuICAgIGNvbnN0IHlDaG9pY2VzID0gc2h1ZmZsZSh5UG9vbCk7XG4gICAgY29uc3QgeTEgPSB5Q2hvaWNlc1swXTtcbiAgICBjb25zdCB5MiA9IHlDaG9pY2VzWzFdO1xuICAgIGNvbnN0IG90aGVycyA9IHhQb29sLnNsaWNlKDEsIHJvd0NvdW50IC0gMSkubWFwKCh4KSA9PiAoeyB4LCB5OiBwaWNrKHlQb29sKSB9KSk7XG4gICAgY29uc3QgcmF3Um93cyA9IFt7IHg6IGNvbmZsaWN0WCwgeTogeTEgfSwgeyB4OiBjb25mbGljdFgsIHk6IHkyIH0sIC4uLm90aGVyc107XG4gICAgY29uc3Qgcm93cyA9IHNodWZmbGUocmF3Um93cyk7XG4gICAgY29uc3QgaW5kaWNlczogbnVtYmVyW10gPSBbXTtcbiAgICByb3dzLmZvckVhY2goKHIsIGlkeCkgPT4ge1xuICAgICAgaWYgKHIueCA9PT0gY29uZmxpY3RYKSBpbmRpY2VzLnB1c2goaWR4KTtcbiAgICB9KTtcbiAgICByZXR1cm4ge1xuICAgICAgdGFibGU6IHtcbiAgICAgICAgcm93cyxcbiAgICAgICAgY29uZmxpY3RYLFxuICAgICAgICBjb25mbGljdFJvd0luZGljZXM6IFtpbmRpY2VzWzBdLCBpbmRpY2VzWzFdXSxcbiAgICAgIH0sXG4gICAgICByZWFzb246IGBJbnB1dCB4ID0gJHtjb25mbGljdFh9IG1hcHBlZCB0byB0d28gb3V0cHV0cyAoJHt5MX0gYW5kICR7eTJ9KSFgLFxuICAgIH07XG4gIH1cbn1cblxuZXhwb3J0IGNsYXNzIFB1enpsZUdlbmVyYXRvciB7XG4gIHByaXZhdGUgbmV4dElkID0gMTtcbiAgcHJpdmF0ZSBsYXN0TW9kZTogSW5zcGVjdGlvbk1vZGUgfCBudWxsID0gbnVsbDtcblxuICBwdWJsaWMgcmVzZXQoKTogdm9pZCB7XG4gICAgdGhpcy5uZXh0SWQgPSAxO1xuICAgIHRoaXMubGFzdE1vZGUgPSBudWxsO1xuICB9XG5cbiAgcHVibGljIG5leHRVbml0KHN0cmVhazogbnVtYmVyKTogQ29udHJvbGxlclVuaXQge1xuICAgIGNvbnN0IGlkID0gdGhpcy5uZXh0SWQrKztcblxuICAgIC8vIEVuc3VyZSBmaXJzdCAzIHVuaXRzIGN5Y2xlIGNsZWFubHkgdGhyb3VnaCBhbGwgMyBtb2RlcyAoc3RhcnRpbmcgd2l0aCBncmFwaCBzbyB0aGUgc2Nhbm5lciBzaGluZXMgcmlnaHQgYXdheSEpXG4gICAgbGV0IG1vZGU6IEluc3BlY3Rpb25Nb2RlO1xuICAgIGlmIChpZCA9PT0gMSkge1xuICAgICAgbW9kZSA9ICdncmFwaCc7XG4gICAgfSBlbHNlIGlmIChpZCA9PT0gMikge1xuICAgICAgbW9kZSA9ICdtYXBwaW5nJztcbiAgICB9IGVsc2UgaWYgKGlkID09PSAzKSB7XG4gICAgICBtb2RlID0gJ3RhYmxlJztcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbW9kZXM6IEluc3BlY3Rpb25Nb2RlW10gPSBbJ2dyYXBoJywgJ21hcHBpbmcnLCAndGFibGUnXTtcbiAgICAgIGNvbnN0IGNhbmRpZGF0ZXMgPSBtb2Rlcy5maWx0ZXIoKG0pID0+IG0gIT09IHRoaXMubGFzdE1vZGUgfHwgTWF0aC5yYW5kb20oKSA8IDAuMjUpO1xuICAgICAgbW9kZSA9IHBpY2soY2FuZGlkYXRlcyk7XG4gICAgfVxuICAgIHRoaXMubGFzdE1vZGUgPSBtb2RlO1xuXG4gICAgY29uc3QgaXNGdW5jdGlvbiA9IE1hdGgucmFuZG9tKCkgPCAwLjU7XG4gICAgY29uc3QgZGlmZmljdWx0eSA9IE1hdGguZmxvb3Ioc3RyZWFrIC8gMyk7XG4gICAgY29uc3QgZ2xpdGNoeSA9IGlkID49IDMgJiYgTWF0aC5yYW5kb20oKSA8IE1hdGgubWluKDAuNCwgMC4yMiArIGRpZmZpY3VsdHkgKiAwLjA1KTtcbiAgICBjb25zdCB0aW1lTGltaXQgPSBNYXRoLm1heCg5LjUsIDE2LjUgLSBzdHJlYWsgKiAwLjQ1KTtcbiAgICBjb25zdCBzZXJpYWwgPSBtYWtlU2VyaWFsKGlkLCBtb2RlKTtcblxuICAgIGlmIChtb2RlID09PSAnZ3JhcGgnKSB7XG4gICAgICBjb25zdCB7IGdyYXBoLCByZWFzb24gfSA9IGdlbmVyYXRlR3JhcGhVbml0KGlkLCBpc0Z1bmN0aW9uLCBkaWZmaWN1bHR5KTtcbiAgICAgIHJldHVybiB7IGlkLCBzZXJpYWwsIG1vZGUsIGlzRnVuY3Rpb24sIHJlYXNvbiwgZ2xpdGNoeSwgZ3JhcGgsIHRpbWVMaW1pdCB9O1xuICAgIH0gZWxzZSBpZiAobW9kZSA9PT0gJ21hcHBpbmcnKSB7XG4gICAgICBjb25zdCB7IG1hcHBpbmcsIHJlYXNvbiB9ID0gZ2VuZXJhdGVNYXBwaW5nVW5pdChpc0Z1bmN0aW9uKTtcbiAgICAgIHJldHVybiB7IGlkLCBzZXJpYWwsIG1vZGUsIGlzRnVuY3Rpb24sIHJlYXNvbiwgZ2xpdGNoeSwgbWFwcGluZywgdGltZUxpbWl0IH07XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHsgdGFibGUsIHJlYXNvbiB9ID0gZ2VuZXJhdGVUYWJsZVVuaXQoaXNGdW5jdGlvbik7XG4gICAgICByZXR1cm4geyBpZCwgc2VyaWFsLCBtb2RlLCBpc0Z1bmN0aW9uLCByZWFzb24sIGdsaXRjaHksIHRhYmxlLCB0aW1lTGltaXQgfTtcbiAgICB9XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDNERuQixNQUFNLDBCQUEwQjtBQUdoQyxNQUFNLG1CQUFtQixvQkFBSSxRQUEyQjtBQUV4RCxXQUFTLGdCQUE4QztBQUNyRCxXQUFRLFdBQStDO0FBQUEsRUFDekQ7QUFFQSxXQUFTLGdCQUNQLFNBQ0EsSUFDWTtBQUNaLFFBQUksaUJBQWlCLElBQUksT0FBTyxHQUFHO0FBQ2pDLGFBQU8sUUFBUSxPQUFPLElBQUksTUFBTSx3QkFBd0IsQ0FBQztBQUFBLElBQzNEO0FBQ0EsV0FBTyxJQUFJLFFBQVcsQ0FBQyxTQUFTLFdBQVc7QUFDekMsVUFBSSxVQUFVO0FBQ2QsWUFBTSxRQUFRLFdBQVcsTUFBTTtBQUM3QixZQUFJLFFBQVM7QUFDYixrQkFBVTtBQUNWLHlCQUFpQixJQUFJLE9BQU87QUFDNUIsZ0JBQVE7QUFBQSxVQUNOO0FBQUEsUUFDRjtBQUNBLGVBQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsTUFDNUMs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O0FBQ25CLG1CQUFXO0FBQUEsTUFDYixXQUFXLGFBQWE7QUFDdEIsWUFBSSxlQUFlO0FBQ25CLG1CQUFXO0FBQUEsTUFDYjtBQUFBLElBQ0YsQ0FBQztBQUVELFVBQU0sT0FBTyxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQzNCLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsaUJBQWlCO0FBQUEsTUFDakIsT0FBTztBQUFBLFFBQ0wsTUFBTSxlQUFBQSxRQUFPLE1BQU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxRQUFRO0FBQUEsSUFDbEIsQ0FBQztBQUdELFNBQUssT0FBTyxLQUFLLGVBQUFBLFFBQU8sS0FBSyxPQUFPLE9BQU8sTUFBTTtBQUMvQyxXQUFLLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE9BQU87QUFDeEQsV0FBRyxlQUFlO0FBQUEsTUFDcEIsQ0FBQztBQUFBLElBQ0gsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxTQUFTLGlCQUFpQjtBQUFBLE1BQ25DO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLG1CQUFTLGVBQWUsRUFBRTtBQUFBLFFBQzVCO0FBQUEsTUFDRjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGlCQUFTLFVBQVUsSUFBSTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxTQUFTO0FBQ1AsaUJBQVMsVUFBVSxLQUFLO0FBQUEsTUFDMUI7QUFBQSxNQUNBLFlBQVk7QUFDVixtQkFBVztBQUFBLE1BQ2I7QUFBQSxNQUNBLE1BQU0sa0JBQTJCO0FBQy9CLGlCQUFTLFVBQVUsZ0JBQWdCO0FBQUEsTUFDckM7QUFBQSxNQUNBLFlBQVksT0FBZTtBQUN6QixpQkFBUyxZQUFZLEtBQUs7QUFBQSxNQUM1QjtBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIm9zYyIsICJnIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
