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

  // ../tmp/pf-build-phaser-shim-tUtehl/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-tUtehl/phaser-global-shim.cjs"(exports, module) {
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

  // src/loomScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  function hexToInt(hex) {
    return parseInt(hex.replace("#", ""), 16);
  }
  var LoomScene = class extends import_phaser.default.Scene {
    bgImage;
    loomFrame;
    shuttle;
    spoolLeft;
    spoolRight;
    warpGraphics;
    tapestryGraphics;
    fxGraphics;
    labelText;
    // Loom bed geometry in screen coordinates
    loomX = 900;
    loomY = 380;
    loomScale = 0.85;
    bedX = 780;
    bedY = 260;
    bedW = 240;
    bedH = 220;
    // Weaving state
    mode = "demo";
    weaveProgress = 0;
    // 0..1
    weaveElapsed = 0;
    weaveDuration = 1.45;
    activePalette = {
      primary: "#a83c2b",
      secondary: "#e4b34c",
      accent: "#28456c",
      trim: "#f4d98c"
    };
    activeMotif = "diamond";
    failStyle = "inverted";
    onWeaveComplete;
    onShuttlePass;
    lastShuttlePassIndex = -1;
    shakeTimer = 0;
    // Particles
    sparks = [];
    dust = [];
    resizeHandler;
    isSceneReady = false;
    constructor() {
      super({ key: "LoomScene" });
    }
    setShuttleCallback(cb) {
      this.onShuttlePass = cb;
    }
    preload() {
      this.load.image("workbench_bg", "assets/backgrounds/workbench_bg.png");
      this.load.image("loom_frame", "assets/sprites/loom_frame.png");
      this.load.image("shuttle", "assets/sprites/shuttle.png");
      this.load.image("thread_spool", "assets/sprites/thread_spool.png");
    }
    create() {
      this.isSceneReady = true;
      this.sparks = [];
      this.dust = [];
      this.weaveProgress = 0;
      this.weaveElapsed = 0;
      this.lastShuttlePassIndex = -1;
      this.shakeTimer = 0;
      this.bgImage = this.add.image(0, 0, "workbench_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.spoolLeft = this.add.image(0, 0, "thread_spool").setDepth(2).setAlpha(0.95);
      this.spoolRight = this.add.image(0, 0, "thread_spool").setDepth(2).setAlpha(0.95).setTint(12768496);
      this.warpGraphics = this.add.graphics().setDepth(3);
      this.tapestryGraphics = this.add.graphics().setDepth(4);
      this.loomFrame = this.add.image(0, 0, "loom_frame").setOrigin(0.5, 0.5).setDepth(6);
      this.shuttle = this.add.image(0, 0, "shuttle").setOrigin(0.5, 0.5).setDepth(7);
      this.fxGraphics = this.add.graphics().setDepth(9);
      this.labelText = this.add.text(0, 0, "JACQUARD LOOM BED", {
        fontFamily: "Spectral, Georgia, serif",
        fontSize: "14px",
        color: "#f2d07b",
        stroke: "#2a1910",
        strokeThickness: 4
      }).setOrigin(0.5, 0.5).setDepth(8);
      for (let i = 0; i < 24; i++) {
        this.dust.push({
          x: Math.random() * this.scale.width,
          y: Math.random() * this.scale.height,
          vx: (Math.random() - 0.5) * 14,
          vy: -5 - Math.random() * 10,
          alpha: 0.12 + Math.random() * 0.22,
          radius: 1.2 + Math.random() * 1.8
        });
      }
      this.layout(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.events.once("shutdown", () => {
        this.isSceneReady = false;
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.drawWarpThreads();
      this.events.emit("loom-ready");
    }
    layout(width, height) {
      if (!this.isSceneReady) return;
      const bgTex = this.textures.get("workbench_bg").getSourceImage();
      const bgW = bgTex ? bgTex.width : 2048;
      const bgH = bgTex ? bgTex.height : 1024;
      const coverScale = Math.max(width / bgW, height / bgH);
      this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(coverScale);
      const leftDeskW = Math.min(width <= 920 ? 440 : 510, width * (width <= 920 ? 0.53 : 0.49));
      const rightAreaX = leftDeskW + 14;
      const rightAreaW = Math.max(220, width - rightAreaX - 14);
      const topSafe = width <= 920 || height <= 540 ? 52 : 66;
      const bottomSafe = 26;
      const availH = Math.max(200, height - topSafe - bottomSafe);
      this.loomX = rightAreaX + rightAreaW * 0.5;
      this.loomY = topSafe + availH * 0.48;
      const maxLoomDim = Math.min(rightAreaW * 0.88, availH * 0.86, 480);
      this.loomScale = Math.max(0.36, maxLoomDim / 512);
      this.loomFrame.setPosition(this.loomX, this.loomY).setScale(this.loomScale);
      this.bedW = 292 * this.loomScale;
      this.bedH = 264 * this.loomScale;
      this.bedX = this.loomX - this.bedW * 0.5;
      this.bedY = this.loomY - this.bedH * 0.5;
      this.shuttle.setScale(this.loomScale * 0.42);
      this.updateShuttleRestingPosition();
      const spoolScale = this.loomScale * 0.28;
      this.spoolLeft.setPosition(this.loomX - 245 * this.loomScale, this.loomY + 210 * this.loomScale).setScale(spoolScale).setVisible(rightAreaW > 300);
      this.spoolRight.setPosition(this.loomX + 245 * this.loomScale, this.loomY + 210 * this.loomScale).setScale(spoolScale).setVisible(rightAreaW > 300);
      this.labelText.setPosition(this.loomX, this.loomY - 268 * this.loomScale).setFontSize(Math.max(11, Math.round(14 * this.loomScale + 2))).setVisible(height > 430);
      this.drawWarpThreads();
      this.redrawTapestry();
    }
    updateShuttleRestingPosition() {
      if (!this.isSceneReady || !this.shuttle) return;
      if (this.mode === "idle" || this.mode === "complete_success" || this.mode === "complete_fail") {
        this.shuttle.setPosition(
          this.bedX + this.bedW * 0.5,
          this.bedY + this.bedH + 22 * this.loomScale
        );
        this.shuttle.setRotation(0);
      }
    }
    setOrderPreview(palette, motif) {
      this.activePalette = palette;
      this.activeMotif = motif;
      this.mode = "idle";
      this.weaveProgress = 0;
      this.weaveElapsed = 0;
      if (!this.isSceneReady) return;
      this.drawWarpThreads();
      this.redrawTapestry();
      this.updateShuttleRestingPosition();
    }
    startWeave(req) {
      this.activePalette = req.palette;
      this.activeMotif = req.motif;
      this.failStyle = req.failStyle || "inverted";
      this.onWeaveComplete = req.onComplete;
      this.mode = req.success ? "weaving_success" : "weaving_fail";
      this.weaveProgress = 0;
      this.weaveElapsed = 0;
      this.weaveDuration = req.success ? 1.55 : 1.25;
      this.lastShuttlePassIndex = -1;
      this.shakeTimer = 0;
      if (!this.isSceneReady) return;
      this.drawWarpThreads();
      this.redrawTapestry();
    }
    startRecycle(onDone) {
      if (this.mode !== "complete_fail" && this.mode !== "weaving_fail") {
        onDone?.();
        return;
      }
      this.mode = "recycling";
      this.weaveElapsed = 0;
      this.weaveDuration = 0.65;
      this.onWeaveComplete = onDone;
      const cols = [
        hexToInt(this.activePalette.primary),
        hexToInt(this.activePalette.secondary),
        hexToInt(this.activePalette.accent)
      ];
      for (let i = 0; i < 28; i++) {
        this.sparks.push({
          x: this.bedX + Math.random() * this.bedW,
          y: this.bedY + Math.random() * this.bedH * Math.max(0.3, this.weaveProgress),
          vx: (Math.random() - 0.5) * 140,
          vy: -50 - Math.random() * 110,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color: cols[i % cols.length],
          size: 3 + Math.random() * 3
        });
      }
    }
    stepSimulation(dtSec) {
      if (!this.isSceneReady) return;
      const dt = Math.min(0.05, Math.max(0, dtSec));
      const w = this.scale.width;
      const h = this.scale.height;
      for (const d of this.dust) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        if (d.y < -10) {
          d.y = h + 10;
          d.x = Math.random() * w;
        }
        if (d.x < -10) d.x = w + 10;
        if (d.x > w + 10) d.x = -10;
      }
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        const amp = 5 * this.loomScale * (this.shakeTimer / 0.35);
        this.loomFrame.setPosition(
          this.loomX + (Math.random() - 0.5) * amp * 2,
          this.loomY + (Math.random() - 0.5) * amp * 2
        );
      } else {
        this.loomFrame.setPosition(this.loomX, this.loomY);
      }
      if (this.mode === "demo") {
        this.weaveElapsed += dt;
        const cycle = this.weaveElapsed % 4.5 / 4.5;
        this.weaveProgress = Math.min(1, cycle * 1.25);
        const pass = this.weaveProgress * 8;
        const dir = Math.floor(pass) % 2 === 0 ? 1 : -1;
        const frac = pass - Math.floor(pass);
        const sx = dir === 1 ? this.bedX + frac * this.bedW : this.bedX + (1 - frac) * this.bedW;
        const sy = this.bedY + this.weaveProgress * this.bedH;
        this.shuttle.setPosition(sx, sy).setRotation(0);
        this.redrawTapestry();
      } else if (this.mode === "weaving_success" || this.mode === "weaving_fail") {
        this.weaveElapsed += dt;
        const t = Math.min(1, this.weaveElapsed / this.weaveDuration);
        this.weaveProgress = t;
        const totalPasses = this.mode === "weaving_success" ? 8 : 6;
        const passFloat = t * totalPasses;
        const passIdx = Math.floor(passFloat);
        if (passIdx !== this.lastShuttlePassIndex && passIdx < totalPasses) {
          this.lastShuttlePassIndex = passIdx;
          this.onShuttlePass?.();
        }
        const frac = passFloat - passIdx;
        const dir = passIdx % 2 === 0 ? 1 : -1;
        const sx = dir === 1 ? this.bedX + frac * this.bedW : this.bedX + (1 - frac) * this.bedW;
        const jitter = this.mode === "weaving_fail" && t > 0.45 ? (Math.random() - 0.5) * 14 : 0;
        const sy = this.bedY + t * this.bedH + jitter;
        this.shuttle.setPosition(sx, sy).setRotation(this.mode === "weaving_fail" && t > 0.5 ? (Math.random() - 0.5) * 0.45 : 0);
        if (Math.random() < 0.35) {
          this.sparks.push({
            x: sx,
            y: sy,
            vx: (Math.random() - 0.5) * 50,
            vy: -20 - Math.random() * 45,
            life: 0,
            maxLife: 0.35 + Math.random() * 0.25,
            color: this.mode === "weaving_fail" && t > 0.5 ? 16739146 : hexToInt(this.activePalette.trim),
            size: 2 + Math.random() * 2.5
          });
        }
        this.redrawTapestry();
        if (t >= 1) {
          if (this.mode === "weaving_success") {
            this.mode = "complete_success";
            this.spawnSuccessCelebration();
          } else {
            this.mode = "complete_fail";
            this.shakeTimer = 0.35;
            this.spawnFailSparks();
          }
          this.updateShuttleRestingPosition();
          const cb = this.onWeaveComplete;
          this.onWeaveComplete = void 0;
          cb?.();
        }
      } else if (this.mode === "recycling") {
        this.weaveElapsed += dt;
        const t = Math.min(1, this.weaveElapsed / this.weaveDuration);
        this.weaveProgress = Math.max(0, 1 - t);
        this.redrawTapestry();
        if (t >= 1) {
          this.mode = "idle";
          this.weaveProgress = 0;
          this.redrawTapestry();
          const cb = this.onWeaveComplete;
          this.onWeaveComplete = void 0;
          cb?.();
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 120 * dt;
      }
      this.drawFx();
    }
    update(_time, delta) {
      this.stepSimulation(delta / 1e3);
    }
    spawnSuccessCelebration() {
      const colors = [
        15913083,
        16773569,
        hexToInt(this.activePalette.primary),
        hexToInt(this.activePalette.secondary)
      ];
      for (let i = 0; i < 42; i++) {
        const angle = Math.PI * 2 * i / 42 + (Math.random() - 0.5) * 0.25;
        const speed = 70 + Math.random() * 140;
        this.sparks.push({
          x: this.loomX + (Math.random() - 0.5) * this.bedW * 0.6,
          y: this.loomY + (Math.random() - 0.5) * this.bedH * 0.4,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.45,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 3.5
        });
      }
    }
    spawnFailSparks() {
      for (let i = 0; i < 26; i++) {
        this.sparks.push({
          x: this.bedX + Math.random() * this.bedW,
          y: this.bedY + this.bedH * (0.35 + Math.random() * 0.5),
          vx: (Math.random() - 0.5) * 180,
          vy: -40 - Math.random() * 110,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.3,
          color: i % 2 === 0 ? 16739146 : 16761182,
          size: 2.5 + Math.random() * 3
        });
      }
    }
    drawWarpThreads() {
      const g = this.warpGraphics;
      g.clear();
      g.fillStyle(2036492, 0.72);
      g.fillRect(this.bedX - 4, this.bedY - 4, this.bedW + 8, this.bedH + 8);
      const strands = 18;
      g.lineStyle(Math.max(1, 1.5 * this.loomScale), 15260092, 0.55);
      for (let i = 0; i <= strands; i++) {
        const x = this.bedX + this.bedW * i / strands;
        g.beginPath();
        g.moveTo(x, this.bedY - 6);
        g.lineTo(x, this.bedY + this.bedH + 6);
        g.strokePath();
      }
    }
    redrawTapestry() {
      const g = this.tapestryGraphics;
      g.clear();
      if (this.weaveProgress <= 0.01) return;
      const isFail = this.mode === "weaving_fail" || this.mode === "complete_fail" || this.mode === "recycling" && this.failStyle !== void 0;
      const actuallyFlawed = this.mode === "weaving_fail" || this.mode === "complete_fail" || this.mode === "recycling";
      const rows = 26;
      const cols = 18;
      const activeRows = Math.max(1, Math.floor(rows * this.weaveProgress));
      const cellH = this.bedH / rows;
      const baseCellW = this.bedW / cols;
      const cPrimary = hexToInt(this.activePalette.primary);
      const cSecondary = hexToInt(this.activePalette.secondary);
      const cAccent = hexToInt(this.activePalette.accent);
      const cTrim = hexToInt(this.activePalette.trim);
      for (let r = 0; r < activeRows; r++) {
        const y = this.bedY + r * cellH;
        let rowOffsetX = 0;
        let rowWidthScale = 1;
        if (actuallyFlawed && isFail) {
          if (this.failStyle === "inverted") {
            const skew = r / rows * 0.42;
            rowWidthScale = 1 - skew * 0.65;
            rowOffsetX = Math.sin(r * 0.65) * 14 * this.loomScale + skew * 32 * this.loomScale;
          } else if (this.failStyle === "tangled") {
            rowWidthScale = 0.72 + Math.sin(r * 1.4) * 0.25;
            rowOffsetX = Math.cos(r * 1.9) * 20 * this.loomScale;
          } else {
            rowWidthScale = r > rows * 0.55 ? 0.55 : 0.85;
            rowOffsetX = (r % 2 === 0 ? -1 : 1) * 7 * this.loomScale;
          }
        }
        const rowW = this.bedW * rowWidthScale;
        const startX = this.bedX + (this.bedW - rowW) * 0.5 + rowOffsetX;
        const cellW = rowW / cols;
        for (let c = 0; c < cols; c++) {
          const x = startX + c * cellW;
          let color = this.sampleMotifColor(
            r,
            c,
            rows,
            cols,
            cPrimary,
            cSecondary,
            cAccent,
            cTrim
          );
          if (actuallyFlawed && (r + c * 3) % 7 === 0) {
            color = 3875865;
          }
          g.fillStyle(color, 0.96);
          g.fillRect(x, y, cellW + 0.6, cellH + 0.6);
          if ((r + c) % 2 === 0) {
            g.fillStyle(16777215, 0.08);
            g.fillRect(x + 1, y + 1, Math.max(1, cellW - 2), Math.max(1, cellH * 0.45));
          } else {
            g.fillStyle(0, 0.1);
            g.fillRect(x, y + cellH * 0.55, cellW, Math.max(1, cellH * 0.45));
          }
        }
        if (actuallyFlawed && r % 3 === 0) {
          g.lineStyle(Math.max(1.2, 2 * this.loomScale), cSecondary, 0.85);
          g.beginPath();
          g.moveTo(startX, y + cellH * 0.5);
          g.lineTo(startX - 10 * this.loomScale, y + cellH * 1.4);
          g.moveTo(startX + rowW, y + cellH * 0.5);
          g.lineTo(startX + rowW + 12 * this.loomScale, y - cellH * 0.6);
          g.strokePath();
        }
      }
      if (this.mode === "complete_success") {
        g.lineStyle(Math.max(2, 3 * this.loomScale), cTrim, 0.95);
        g.strokeRect(this.bedX + 1, this.bedY + 1, this.bedW - 2, this.bedH - 2);
      }
      void baseCellW;
    }
    sampleMotifColor(r, c, rows, cols, primary, secondary, accent, trim) {
      if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1) return trim;
      if (r === 1 || r === rows - 2 || c === 1 || c === cols - 2) return accent;
      const cr = (rows - 1) * 0.5;
      const cc = (cols - 1) * 0.5;
      const dr = Math.abs(r - cr);
      const dc = Math.abs(c - cc);
      switch (this.activeMotif) {
        case "diamond": {
          const d = dr / (rows * 0.36) + dc / (cols * 0.36);
          if (d < 0.42) return trim;
          if (d < 0.78) return secondary;
          if (d < 1.05) return accent;
          return primary;
        }
        case "chevron": {
          const band = Math.floor((r + dc) / 2.2) % 3;
          return band === 0 ? secondary : band === 1 ? primary : accent;
        }
        case "medallion": {
          const dist = Math.hypot(dr / 1.15, dc);
          if (dist < 2.2) return trim;
          if (dist < 4.4) return secondary;
          if (dist < 6.2) return accent;
          return primary;
        }
        case "lattice": {
          if ((r + c) % 4 === 0 || (r - c + 24) % 4 === 0) return secondary;
          if ((r + c) % 2 === 0) return primary;
          return accent;
        }
        case "stripes": {
          const b = r % 5;
          if (b === 0) return trim;
          if (b === 2) return secondary;
          if (b === 3) return accent;
          return primary;
        }
        case "star": {
          const cross = dr < 1.5 || dc < 1.5 || Math.abs(dr - dc) < 1.3;
          const dist = Math.hypot(dr, dc);
          if (dist < 2.1) return trim;
          if (cross && dist < 7.2) return secondary;
          if (dist < 8.4) return accent;
          return primary;
        }
      }
    }
    drawFx() {
      const g = this.fxGraphics;
      g.clear();
      for (const d of this.dust) {
        g.fillStyle(16245946, d.alpha);
        g.fillCircle(d.x, d.y, d.radius);
      }
      for (const p of this.sparks) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        g.fillStyle(p.color, alpha);
        g.fillCircle(p.x, p.y, p.size * (0.4 + 0.6 * alpha));
      }
    }
  };

  // src/expression.ts
  function normalizeOp(v) {
    if (v === "+") return "+";
    if (v === "-" || v === "\u2212") return "-";
    if (v === "*" || v === "\xD7" || v === "\xB7") return "*";
    if (v === "/" || v === "\xF7") return "/";
    return null;
  }
  function tokenize(tiles) {
    const raw = [];
    for (const t of tiles) {
      if (t.kind === "num") {
        const n = Number(t.value);
        if (!Number.isFinite(n)) return null;
        raw.push({ type: "num", val: n });
      } else if (t.kind === "var") {
        raw.push({ type: "var", name: t.value });
      } else if (t.kind === "paren") {
        if (t.value === "(") raw.push({ type: "lparen" });
        else if (t.value === ")") raw.push({ type: "rparen" });
        else return null;
      } else if (t.kind === "op") {
        const op = normalizeOp(t.value);
        if (!op) return null;
        raw.push({ type: "op", op });
      }
    }
    const out = [];
    for (let i = 0; i < raw.length; i++) {
      const curr = raw[i];
      if (out.length > 0) {
        const prev = out[out.length - 1];
        const prevIsValue = prev.type === "num" || prev.type === "var" || prev.type === "rparen";
        const currStartsValue = curr.type === "var" || curr.type === "lparen" || curr.type === "num" && prev.type !== "num";
        if (prevIsValue && currStartsValue) {
          out.push({ type: "op", op: "*" });
        }
      }
      out.push(curr);
    }
    return out;
  }
  function parseBlueprint(tiles) {
    if (tiles.length === 0) {
      return { ok: false, error: "Add tiles to the blueprint strip.", hasVariable: false };
    }
    const tokens = tokenize(tiles);
    if (!tokens) {
      return { ok: false, error: "Unrecognized tile in blueprint.", hasVariable: false };
    }
    const hasVariable = tokens.some((tk) => tk.type === "var");
    let pos = 0;
    function peek() {
      return tokens[pos];
    }
    function consume() {
      return tokens[pos++];
    }
    function parseAddSub() {
      let left = parseMulDiv();
      while (true) {
        const tk = peek();
        if (tk && tk.type === "op" && (tk.op === "+" || tk.op === "-")) {
          consume();
          const right = parseMulDiv();
          const l = left;
          const op = tk.op;
          left = op === "+" ? (v) => l(v) + right(v) : (v) => l(v) - right(v);
        } else {
          break;
        }
      }
      return left;
    }
    function parseMulDiv() {
      let left = parseUnary();
      while (true) {
        const tk = peek();
        if (tk && tk.type === "op" && (tk.op === "*" || tk.op === "/")) {
          consume();
          const right = parseUnary();
          const l = left;
          const op = tk.op;
          left = op === "*" ? (v) => l(v) * right(v) : (v) => {
            const denom = right(v);
            return denom === 0 ? NaN : l(v) / denom;
          };
        } else {
          break;
        }
      }
      return left;
    }
    function parseUnary() {
      const tk = peek();
      if (tk && tk.type === "op" && tk.op === "-") {
        consume();
        const inner = parseUnary();
        return (v) => -inner(v);
      }
      return parsePrimary();
    }
    function parsePrimary() {
      const tk = peek();
      if (!tk) {
        throw new Error("Expression ends unexpectedly.");
      }
      if (tk.type === "num") {
        consume();
        return () => tk.val;
      }
      if (tk.type === "var") {
        consume();
        return (v) => v;
      }
      if (tk.type === "lparen") {
        consume();
        const inner = parseAddSub();
        const next = peek();
        if (!next || next.type !== "rparen") {
          throw new Error('Missing closing parenthesis ")".');
        }
        consume();
        return inner;
      }
      throw new Error("Unexpected operator placement.");
    }
    try {
      const fn = parseAddSub();
      if (pos < tokens.length) {
        return {
          ok: false,
          error: "Extra tile or unmatched parenthesis at the end.",
          hasVariable
        };
      }
      return { ok: true, hasVariable, evaluate: fn };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Invalid expression.",
        hasVariable
      };
    }
  }
  function formatBlueprint(tiles, substitutedValue) {
    if (tiles.length === 0) return "";
    return tiles.map((t) => {
      if (t.kind === "var" && substitutedValue !== void 0) {
        return `[${substitutedValue}]`;
      }
      return t.label;
    }).join(" ");
  }
  function areExpressionsEquivalent(fnA, fnB) {
    const probes = [1, 2.5, 4.7, 9, 13.3];
    for (const x of probes) {
      const a = fnA(x);
      const b = fnB(x);
      if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
      if (Math.abs(a - b) > 1e-6) return false;
    }
    return true;
  }
  function checkLoomSubmission(order, tiles, plugged, submittedAnswer) {
    const parsed = parseBlueprint(tiles);
    if (!parsed.ok || !parsed.evaluate) {
      return {
        success: false,
        expressionCorrect: false,
        valueCorrect: false,
        failStyle: "tangled",
        title: "Blueprint Jammed!",
        message: parsed.error || "The blueprint strip could not be read by the loom."
      };
    }
    if (!parsed.hasVariable) {
      return {
        success: false,
        expressionCorrect: false,
        valueCorrect: false,
        failStyle: "short",
        title: "Missing Variable Tile",
        message: `Include the variable tile "${order.variable}" in your blueprint expression.`
      };
    }
    if (!plugged) {
      return {
        success: false,
        expressionCorrect: false,
        valueCorrect: false,
        failStyle: "short",
        title: "Variable Not Substituted",
        message: `Plug ${order.variable} = ${order.varValue} into the variable slot before weaving.`
      };
    }
    const exprMatches = areExpressionsEquivalent(parsed.evaluate, order.expectedFn);
    const playerExprValue = parsed.evaluate(order.varValue);
    const valueMatchesTarget = Number.isFinite(submittedAnswer) && Math.abs(submittedAnswer - order.targetValue) < 1e-6;
    if (exprMatches && valueMatchesTarget) {
      return {
        success: true,
        expressionCorrect: true,
        valueCorrect: true,
        failStyle: "short",
        title: "Masterpiece Woven!",
        message: `Exact match: ${order.canonicalExpr} = ${order.targetValue} when ${order.variable} = ${order.varValue}.`,
        playerEval: playerExprValue
      };
    }
    if (exprMatches && !valueMatchesTarget) {
      return {
        success: false,
        expressionCorrect: true,
        valueCorrect: false,
        failStyle: "short",
        title: "Mis-Sized Tapestry!",
        message: `Your blueprint expression is right, but check your arithmetic when ${order.variable} = ${order.varValue}. You entered ${submittedAnswer}.`,
        playerEval: playerExprValue
      };
    }
    if (order.invertedTrapFn && areExpressionsEquivalent(parsed.evaluate, order.invertedTrapFn)) {
      return {
        success: false,
        expressionCorrect: false,
        valueCorrect: false,
        failStyle: "inverted",
        title: "Inverted Pattern Woven!",
        message: order.trapHint || "The order of operations or subtraction was reversed, weaving a lopsided tapestry!",
        playerEval: playerExprValue
      };
    }
    return {
      success: false,
      expressionCorrect: false,
      valueCorrect: false,
      failStyle: "tangled",
      title: "Loom Check Failed!",
      message: `That blueprint gives ${Math.round(playerExprValue * 100) / 100} for ${order.variable} = ${order.varValue}, which doesn't match the customer's phrase. ${order.hint}`,
      playerEval: playerExprValue
    };
  }

  // src/orders.ts
  function makeTiles(specs) {
    return specs.map(([val, kind], idx) => ({
      id: `t_${idx}_${val}`,
      label: val,
      value: val,
      kind
    }));
  }
  var PALETTES = [
    { primary: "#a83c2b", secondary: "#e4b34c", accent: "#28456c", trim: "#f4d98c" },
    { primary: "#26466d", secondary: "#d99e3b", accent: "#9e3e2f", trim: "#f2d894" },
    { primary: "#2d634a", secondary: "#e3b554", accent: "#8f3b2e", trim: "#f0dc9e" },
    { primary: "#7a3548", secondary: "#e2b963", accent: "#2e5c55", trim: "#f5df9c" },
    { primary: "#3d4c7a", secondary: "#d97a41", accent: "#e8c468", trim: "#f7e1a0" },
    { primary: "#8c4e27", secondary: "#356657", accent: "#e3b349", trim: "#f4d78b" }
  ];
  var MOTIFS = [
    "diamond",
    "chevron",
    "medallion",
    "lattice",
    "stripes",
    "star"
  ];
  var CURATED_ORDERS = [
    {
      id: 1,
      customer: "Guildmaster Clara",
      title: "Crimson Runner",
      phrase: "3 more than twice the width w",
      variable: "w",
      varValue: 4,
      canonicalExpr: "2 \xD7 w + 3",
      expectedFn: (w) => 2 * w + 3,
      targetValue: 11,
      tiles: makeTiles([
        ["w", "var"],
        ["2", "num"],
        ["3", "num"],
        ["+", "op"],
        ["-", "op"],
        ["\xD7", "op"]
      ]),
      hint: '"Twice the width w" is 2 \xD7 w. "3 more than" means add 3.',
      palette: PALETTES[0],
      motif: "diamond",
      rewardCoins: 40,
      threadCost: 10
    },
    {
      id: 2,
      customer: "Navigator Owen",
      title: "Indigo Banner",
      phrase: "5 less than the length L",
      variable: "L",
      varValue: 12,
      canonicalExpr: "L - 5",
      expectedFn: (L) => L - 5,
      targetValue: 7,
      tiles: makeTiles([
        ["L", "var"],
        ["5", "num"],
        ["+", "op"],
        ["-", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (L) => 5 - L,
      trapHint: 'Watch subtraction order! "5 less than L" starts with L and subtracts 5: L - 5 (not 5 - L).',
      hint: "Start with the length L, then take away 5.",
      palette: PALETTES[1],
      motif: "chevron",
      rewardCoins: 45,
      threadCost: 10
    },
    {
      id: 3,
      customer: "Botanist Mina",
      title: "Sage Sash",
      phrase: "10 minus 3 times y",
      variable: "y",
      varValue: 2,
      canonicalExpr: "10 - 3 \xD7 y",
      expectedFn: (y) => 10 - 3 * y,
      targetValue: 4,
      tiles: makeTiles([
        ["y", "var"],
        ["10", "num"],
        ["3", "num"],
        ["+", "op"],
        ["-", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (y) => 3 * y - 10,
      trapHint: '"10 minus 3 times y" keeps the order: start at 10, then subtract 3 \xD7 y.',
      hint: "Write 10 first, then subtract the product 3 \xD7 y.",
      palette: PALETTES[2],
      motif: "stripes",
      rewardCoins: 50,
      threadCost: 12
    },
    {
      id: 4,
      customer: "Clockmaker Hugo",
      title: "Ochre Medallion",
      phrase: "twice the sum of x and 4",
      variable: "x",
      varValue: 5,
      canonicalExpr: "2 \xD7 ( x + 4 )",
      expectedFn: (x) => 2 * (x + 4),
      targetValue: 18,
      tiles: makeTiles([
        ["x", "var"],
        ["2", "num"],
        ["4", "num"],
        ["+", "op"],
        ["\xD7", "op"],
        ["(", "paren"],
        [")", "paren"]
      ]),
      invertedTrapFn: (x) => 2 * x + 4,
      trapHint: 'Use parentheses! "Twice the sum of x and 4" multiplies the whole sum: 2 \xD7 ( x + 4 ).',
      hint: "Group ( x + 4 ) inside parentheses so the entire sum is multiplied by 2.",
      palette: PALETTES[3],
      motif: "medallion",
      rewardCoins: 55,
      threadCost: 12
    },
    {
      id: 5,
      customer: "Archivist Petra",
      title: "Starlight Curtain",
      phrase: "half of height h plus 6",
      variable: "h",
      varValue: 8,
      canonicalExpr: "h \xF7 2 + 6",
      expectedFn: (h) => h / 2 + 6,
      targetValue: 10,
      tiles: makeTiles([
        ["h", "var"],
        ["2", "num"],
        ["6", "num"],
        ["+", "op"],
        ["\xF7", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (h) => 2 / h + 6,
      trapHint: '"Half of h" means divide h by 2 (h \xF7 2), not 2 \xF7 h.',
      hint: "Divide height h by 2, then add 6.",
      palette: PALETTES[4],
      motif: "star",
      rewardCoins: 55,
      threadCost: 12
    },
    {
      id: 6,
      customer: "Tailor Bram",
      title: "Amber Tapestry",
      phrase: "4 times the band b, decreased by 7",
      variable: "b",
      varValue: 5,
      canonicalExpr: "4 \xD7 b - 7",
      expectedFn: (b) => 4 * b - 7,
      targetValue: 13,
      tiles: makeTiles([
        ["b", "var"],
        ["4", "num"],
        ["7", "num"],
        ["+", "op"],
        ["-", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (b) => 7 - 4 * b,
      trapHint: '"Decreased by 7" subtracts 7 from 4 \xD7 b.',
      hint: "Multiply 4 and b first, then subtract 7.",
      palette: PALETTES[5],
      motif: "lattice",
      rewardCoins: 60,
      threadCost: 14
    },
    {
      id: 7,
      customer: "Captain Rhea",
      title: "Harbor Pennant",
      phrase: "8 subtracted from 3 times n",
      variable: "n",
      varValue: 6,
      canonicalExpr: "3 \xD7 n - 8",
      expectedFn: (n) => 3 * n - 8,
      targetValue: 10,
      tiles: makeTiles([
        ["n", "var"],
        ["3", "num"],
        ["8", "num"],
        ["-", "op"],
        ["+", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (n) => 8 - 3 * n,
      trapHint: '"8 subtracted from 3 times n" reverses the word order: start with 3 \xD7 n, then subtract 8!',
      hint: 'Whatever comes after "from" goes first: 3 \xD7 n - 8.',
      palette: PALETTES[1],
      motif: "diamond",
      rewardCoins: 65,
      threadCost: 14
    },
    {
      id: 8,
      customer: "Apothecary Lin",
      title: "Herbarium Cloth",
      phrase: "the quotient of p and 3, plus 9",
      variable: "p",
      varValue: 15,
      canonicalExpr: "p \xF7 3 + 9",
      expectedFn: (p) => p / 3 + 9,
      targetValue: 14,
      tiles: makeTiles([
        ["p", "var"],
        ["3", "num"],
        ["9", "num"],
        ["+", "op"],
        ["\xF7", "op"],
        ["-", "op"]
      ]),
      invertedTrapFn: (p) => 3 / p + 9,
      trapHint: '"The quotient of p and 3" divides the first number by the second: p \xF7 3.',
      hint: "Quotient means division in order: p \xF7 3, then add 9.",
      palette: PALETTES[2],
      motif: "medallion",
      rewardCoins: 65,
      threadCost: 14
    },
    {
      id: 9,
      customer: "Mason Dario",
      title: "Terracotta Throw",
      phrase: "3 times the difference of t and 2",
      variable: "t",
      varValue: 9,
      canonicalExpr: "3 \xD7 ( t - 2 )",
      expectedFn: (t) => 3 * (t - 2),
      targetValue: 21,
      tiles: makeTiles([
        ["t", "var"],
        ["3", "num"],
        ["2", "num"],
        ["-", "op"],
        ["\xD7", "op"],
        ["(", "paren"],
        [")", "paren"]
      ]),
      invertedTrapFn: (t) => 3 * t - 2,
      trapHint: "Wrap the difference in parentheses so 3 multiplies the entire result: 3 \xD7 ( t - 2 ).",
      hint: "Find the difference ( t - 2 ) first inside parentheses, then multiply by 3.",
      palette: PALETTES[0],
      motif: "chevron",
      rewardCoins: 70,
      threadCost: 15
    },
    {
      id: 10,
      customer: "Lanternist Vera",
      title: "Twilight Drape",
      phrase: "20 reduced by 4 times r",
      variable: "r",
      varValue: 3,
      canonicalExpr: "20 - 4 \xD7 r",
      expectedFn: (r) => 20 - 4 * r,
      targetValue: 8,
      tiles: makeTiles([
        ["r", "var"],
        ["20", "num"],
        ["4", "num"],
        ["-", "op"],
        ["+", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (r) => 4 * r - 20,
      trapHint: '"20 reduced by 4 times r" starts at 20 and subtracts 4 \xD7 r.',
      hint: "Start with 20, then subtract 4 \xD7 r.",
      palette: PALETTES[4],
      motif: "star",
      rewardCoins: 70,
      threadCost: 15
    },
    {
      id: 11,
      customer: "Baker Otto",
      title: "Harvest Tablecloth",
      phrase: "the sum of 5 times m and 12",
      variable: "m",
      varValue: 4,
      canonicalExpr: "5 \xD7 m + 12",
      expectedFn: (m) => 5 * m + 12,
      targetValue: 32,
      tiles: makeTiles([
        ["m", "var"],
        ["5", "num"],
        ["12", "num"],
        ["+", "op"],
        ["\xD7", "op"],
        ["-", "op"]
      ]),
      hint: "Multiply 5 by m, then add 12.",
      palette: PALETTES[5],
      motif: "lattice",
      rewardCoins: 75,
      threadCost: 15
    },
    {
      id: 12,
      customer: "Stargazer Cora",
      title: "Celestial Weaver",
      phrase: "the quantity s plus 6, divided by 2",
      variable: "s",
      varValue: 10,
      canonicalExpr: "( s + 6 ) \xF7 2",
      expectedFn: (s) => (s + 6) / 2,
      targetValue: 8,
      tiles: makeTiles([
        ["s", "var"],
        ["6", "num"],
        ["2", "num"],
        ["+", "op"],
        ["\xF7", "op"],
        ["(", "paren"],
        [")", "paren"]
      ]),
      invertedTrapFn: (s) => s + 6 / 2,
      trapHint: '"The quantity s plus 6" needs parentheses so the entire sum is divided by 2: ( s + 6 ) \xF7 2.',
      hint: "Put ( s + 6 ) in parentheses, then divide by 2.",
      palette: PALETTES[3],
      motif: "medallion",
      rewardCoins: 80,
      threadCost: 16
    },
    {
      id: 13,
      customer: "Violinist Theo",
      title: "Velvet Mantle",
      phrase: "9 more than a third of k",
      variable: "k",
      varValue: 18,
      canonicalExpr: "k \xF7 3 + 9",
      expectedFn: (k) => k / 3 + 9,
      targetValue: 15,
      tiles: makeTiles([
        ["k", "var"],
        ["3", "num"],
        ["9", "num"],
        ["+", "op"],
        ["\xF7", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (k) => 3 * k + 9,
      trapHint: '"A third of k" means k \xF7 3, not 3 \xD7 k.',
      hint: "Divide k by 3 for a third of k, then add 9.",
      palette: PALETTES[0],
      motif: "stripes",
      rewardCoins: 85,
      threadCost: 16
    },
    {
      id: 14,
      customer: "Master Guild Council",
      title: "Grand Royal Tapestry",
      phrase: "4 times the sum of d and 3, minus 5",
      variable: "d",
      varValue: 4,
      canonicalExpr: "4 \xD7 ( d + 3 ) - 5",
      expectedFn: (d) => 4 * (d + 3) - 5,
      targetValue: 23,
      tiles: makeTiles([
        ["d", "var"],
        ["4", "num"],
        ["3", "num"],
        ["5", "num"],
        ["+", "op"],
        ["-", "op"],
        ["\xD7", "op"],
        ["(", "paren"],
        [")", "paren"]
      ]),
      invertedTrapFn: (d) => 4 * d + 3 - 5,
      trapHint: "Use parentheses around ( d + 3 ) so 4 multiplies the whole sum before subtracting 5.",
      hint: "First group ( d + 3 ), multiply by 4, then subtract 5.",
      palette: PALETTES[1],
      motif: "star",
      rewardCoins: 100,
      threadCost: 18
    }
  ];
  var ENDLESS_CUSTOMERS = [
    "Merchant Nadia",
    "Weaver Tomas",
    "Scholar Evelyn",
    "Cartographer Leo",
    "Painter Sabine",
    "Jeweler Malik"
  ];
  var ENDLESS_TITLES = [
    "Gilded Runner",
    "Solstice Banner",
    "Loomwright Shawl",
    "Saffron Crest",
    "Indigo Mantle",
    "Emerald Lattice"
  ];
  var ENDLESS_VARS = ["w", "x", "y", "n", "h", "p", "k"];
  function generateEndlessOrder(index) {
    const seed = index * 37 + 13;
    const pick = (arr, offset = 0) => arr[(seed + offset) % arr.length];
    const v = pick(ENDLESS_VARS, 1);
    const template = index % 5;
    const palette = pick(PALETTES, 2);
    const motif = pick(MOTIFS, 3);
    const customer = pick(ENDLESS_CUSTOMERS, 4);
    const title = pick(ENDLESS_TITLES, 5);
    if (template === 0) {
      const a2 = 2 + index % 4;
      const b = 3 + index * 3 % 7;
      const val2 = 2 + index % 6;
      return {
        id: index + 1,
        customer,
        title,
        phrase: `${b} more than ${a2} times ${v}`,
        variable: v,
        varValue: val2,
        canonicalExpr: `${a2} \xD7 ${v} + ${b}`,
        expectedFn: (x) => a2 * x + b,
        targetValue: a2 * val2 + b,
        tiles: makeTiles([
          [v, "var"],
          [String(a2), "num"],
          [String(b), "num"],
          ["+", "op"],
          ["-", "op"],
          ["\xD7", "op"]
        ]),
        hint: `Multiply ${a2} by ${v}, then add ${b}.`,
        palette,
        motif,
        rewardCoins: 75,
        threadCost: 15
      };
    }
    if (template === 1) {
      const a2 = 2 + index % 3;
      const b = 4 + index * 2 % 6;
      const val2 = 4 + index % 5;
      return {
        id: index + 1,
        customer,
        title,
        phrase: `${b} less than ${a2} times ${v}`,
        variable: v,
        varValue: val2,
        canonicalExpr: `${a2} \xD7 ${v} - ${b}`,
        expectedFn: (x) => a2 * x - b,
        targetValue: a2 * val2 - b,
        tiles: makeTiles([
          [v, "var"],
          [String(a2), "num"],
          [String(b), "num"],
          ["-", "op"],
          ["+", "op"],
          ["\xD7", "op"]
        ]),
        invertedTrapFn: (x) => b - a2 * x,
        trapHint: `"${b} less than ${a2} times ${v}" subtracts ${b} from ${a2} \xD7 ${v}.`,
        hint: `Start with ${a2} \xD7 ${v}, then subtract ${b}.`,
        palette,
        motif,
        rewardCoins: 80,
        threadCost: 15
      };
    }
    if (template === 2) {
      const a2 = 2 + index % 3;
      const b = 2 + index % 5;
      const val2 = 3 + index % 6;
      return {
        id: index + 1,
        customer,
        title,
        phrase: `${a2} times the sum of ${v} and ${b}`,
        variable: v,
        varValue: val2,
        canonicalExpr: `${a2} \xD7 ( ${v} + ${b} )`,
        expectedFn: (x) => a2 * (x + b),
        targetValue: a2 * (val2 + b),
        tiles: makeTiles([
          [v, "var"],
          [String(a2), "num"],
          [String(b), "num"],
          ["+", "op"],
          ["\xD7", "op"],
          ["(", "paren"],
          [")", "paren"]
        ]),
        invertedTrapFn: (x) => a2 * x + b,
        trapHint: `Group ( ${v} + ${b} ) in parentheses before multiplying by ${a2}.`,
        hint: `Use parentheses around ${v} + ${b}, then multiply by ${a2}.`,
        palette,
        motif,
        rewardCoins: 85,
        threadCost: 16
      };
    }
    if (template === 3) {
      const d = 2 + index % 3;
      const b = 3 + index % 7;
      const val2 = d * (2 + index % 5);
      return {
        id: index + 1,
        customer,
        title,
        phrase: `the quotient of ${v} and ${d}, plus ${b}`,
        variable: v,
        varValue: val2,
        canonicalExpr: `${v} \xF7 ${d} + ${b}`,
        expectedFn: (x) => x / d + b,
        targetValue: val2 / d + b,
        tiles: makeTiles([
          [v, "var"],
          [String(d), "num"],
          [String(b), "num"],
          ["+", "op"],
          ["\xF7", "op"],
          ["\xD7", "op"]
        ]),
        hint: `Divide ${v} by ${d}, then add ${b}.`,
        palette,
        motif,
        rewardCoins: 85,
        threadCost: 16
      };
    }
    const start = 24 + index % 4 * 4;
    const a = 2 + index % 3;
    const val = 2 + index % 4;
    return {
      id: index + 1,
      customer,
      title,
      phrase: `${start} minus ${a} times ${v}`,
      variable: v,
      varValue: val,
      canonicalExpr: `${start} - ${a} \xD7 ${v}`,
      expectedFn: (x) => start - a * x,
      targetValue: start - a * val,
      tiles: makeTiles([
        [v, "var"],
        [String(start), "num"],
        [String(a), "num"],
        ["-", "op"],
        ["+", "op"],
        ["\xD7", "op"]
      ]),
      invertedTrapFn: (x) => a * x - start,
      trapHint: `Keep the order: start with ${start} and subtract ${a} \xD7 ${v}.`,
      hint: `Start at ${start}, then subtract ${a} \xD7 ${v}.`,
      palette,
      motif,
      rewardCoins: 80,
      threadCost: 15
    };
  }
  function getOrderAt(index) {
    if (index < CURATED_ORDERS.length) {
      return CURATED_ORDERS[index];
    }
    return generateEndlessOrder(index);
  }

  // src/workshopUI.ts
  var WorkshopUI = class {
    scene;
    audio;
    onSave;
    // Game progression state
    screen = "title";
    orderIndex = 0;
    coins = 0;
    thread = 100;
    streak = 0;
    bestStreak = 0;
    completedCount = 0;
    // Active order interaction state
    currentOrder;
    placedTiles = [];
    plugged = false;
    isBusy = false;
    awaitingRecycle = false;
    awaitingNext = false;
    // DOM references
    elTitleOverlay = document.getElementById("title-overlay");
    elHelpOverlay = document.getElementById("help-overlay");
    elHudOrder = document.getElementById("hud-order");
    elHudScore = document.getElementById("hud-score");
    elHudThread = document.getElementById("hud-thread");
    elHudStreak = document.getElementById("hud-streak");
    elBtnMute = document.getElementById("btn-mute");
    elBtnHelp = document.getElementById("btn-help");
    elBtnHelpClose = document.getElementById("btn-help-close");
    elBtnStart = document.getElementById("btn-start");
    elCustomer = document.getElementById("order-customer");
    elTitle = document.getElementById("order-title");
    elSwatch1 = document.getElementById("swatch-1");
    elSwatch2 = document.getElementById("swatch-2");
    elPhrase = document.getElementById("order-phrase");
    elGivenBadge = document.getElementById("given-badge");
    elBtnHint = document.getElementById("btn-hint");
    elHintBox = document.getElementById("hint-box");
    elRail = document.getElementById("blueprint-rail");
    elTray = document.getElementById("tile-tray");
    elBtnUndo = document.getElementById("btn-undo");
    elBtnClear = document.getElementById("btn-clear");
    elBtnPlug = document.getElementById("btn-plug");
    elEvalExprText = document.getElementById("eval-expr-text");
    elEvalStatus = document.getElementById("eval-status");
    elAnswerInput = document.getElementById("answer-input");
    elChoicesRow = document.getElementById("choices-row");
    elBtnWeave = document.getElementById("btn-weave");
    elFeedback = document.getElementById("loom-feedback");
    elFeedbackTitle = document.getElementById("feedback-title");
    elFeedbackBody = document.getElementById("feedback-body");
    elFeedbackActions = document.getElementById("feedback-actions");
    elDragGhost = document.getElementById("drag-ghost");
    // Dragging state
    dragTile = null;
    dragPlug = false;
    dragMoved = false;
    dragStartX = 0;
    dragStartY = 0;
    constructor(scene, audio, initialSave, onSave) {
      this.scene = scene;
      this.audio = audio;
      this.onSave = onSave;
      this.orderIndex = initialSave.orderIndex;
      this.coins = initialSave.coins;
      this.thread = initialSave.thread;
      this.streak = initialSave.streak;
      this.bestStreak = initialSave.bestStreak;
      this.completedCount = initialSave.completedCount;
      this.currentOrder = getOrderAt(this.orderIndex);
      this.bindEvents();
      this.updateMuteLabel();
      this.loadOrder(this.orderIndex, false);
    }
    getRuntimeState() {
      return {
        screen: this.screen,
        score: this.coins,
        lives: Math.max(1, Math.floor(this.thread / 10)),
        orderIndex: this.orderIndex,
        orderTitle: this.currentOrder.title,
        streak: this.streak,
        thread: this.thread,
        plugged: this.plugged,
        blueprint: formatBlueprint(this.placedTiles),
        loomMode: this.scene.mode,
        player: {
          coins: this.coins,
          thread: this.thread,
          streak: this.streak,
          completedCount: this.completedCount
        }
      };
    }
    getSaveSnapshot() {
      return {
        schemaVersion: 1,
        orderIndex: this.orderIndex,
        coins: this.coins,
        thread: this.thread,
        streak: this.streak,
        bestStreak: this.bestStreak,
        completedCount: this.completedCount
      };
    }
    startGame() {
      this.audio.unlock();
      this.audio.playBgm();
      this.audio.playSfx("ui_click");
      this.screen = "playing";
      this.elTitleOverlay.classList.add("hidden");
      document.getElementById("ui-root")?.classList.remove("ui-hidden");
      this.scene.setOrderPreview(this.currentOrder.palette, this.currentOrder.motif);
    }
    bindEvents() {
      this.elBtnStart.addEventListener("click", () => this.startGame());
      this.elBtnHelp.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playSfx("ui_click");
        this.elHelpOverlay.classList.remove("hidden");
      });
      this.elBtnHelpClose.addEventListener("click", () => {
        this.audio.playSfx("ui_click");
        this.elHelpOverlay.classList.add("hidden");
      });
      this.elBtnMute.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.elBtnHint.addEventListener("click", () => {
        this.audio.unlock();
        this.audio.playSfx("ui_click");
        const showing = this.elHintBox.style.display !== "none";
        this.elHintBox.style.display = showing ? "none" : "block";
        this.elBtnHint.textContent = showing ? "Show Hint" : "Hide Hint";
      });
      this.elBtnUndo.addEventListener("click", () => {
        if (this.isBusy || this.placedTiles.length === 0) return;
        this.audio.unlock();
        this.audio.playSfx("tile_remove");
        this.placedTiles.pop();
        this.onBlueprintChanged();
      });
      this.elBtnClear.addEventListener("click", () => {
        if (this.isBusy || this.placedTiles.length === 0) return;
        this.audio.unlock();
        this.audio.playSfx("tile_remove");
        this.placedTiles = [];
        this.plugged = false;
        this.onBlueprintChanged();
      });
      this.elBtnPlug.addEventListener("pointerdown", (e) => {
        if (this.isBusy) return;
        this.audio.unlock();
        this.dragPlug = true;
        this.dragTile = null;
        this.dragMoved = false;
        this.dragStartX = e.clientX;
        this.dragStartY = e.clientY;
      });
      this.elAnswerInput.addEventListener("input", () => {
        this.syncChoiceSelection();
        this.updateWeaveButton();
      });
      this.elAnswerInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !this.elBtnWeave.disabled) {
          this.triggerWeave();
        }
      });
      this.elBtnWeave.addEventListener("click", () => this.triggerWeave());
      window.addEventListener("pointermove", (e) => this.handlePointerMove(e));
      window.addEventListener("pointerup", (e) => this.handlePointerUp(e));
    }
    updateMuteLabel() {
      this.elBtnMute.textContent = this.audio.isMuted() ? "Sound: Off" : "Sound: On";
    }
    loadOrder(index, resetScene = true) {
      this.orderIndex = index;
      this.currentOrder = getOrderAt(index);
      this.placedTiles = [];
      this.plugged = false;
      this.isBusy = false;
      this.awaitingRecycle = false;
      this.awaitingNext = false;
      this.elAnswerInput.value = "";
      this.elHintBox.style.display = "none";
      this.elHintBox.textContent = this.currentOrder.hint;
      this.elBtnHint.textContent = "Show Hint";
      this.hideFeedback();
      this.elCustomer.textContent = this.currentOrder.customer;
      this.elTitle.textContent = this.currentOrder.title;
      this.elSwatch1.style.background = this.currentOrder.palette.primary;
      this.elSwatch2.style.background = this.currentOrder.palette.secondary;
      this.elPhrase.innerHTML = `"${this.highlightVariable(
        this.currentOrder.phrase,
        this.currentOrder.variable
      )}"`;
      this.elGivenBadge.innerHTML = `Given: <strong>${this.currentOrder.variable} = ${this.currentOrder.varValue}</strong>`;
      this.renderTileTray();
      this.renderBlueprintRail();
      this.renderChoices();
      this.updateEvalPanel();
      this.updateHud();
      if (resetScene && this.screen === "playing") {
        this.scene.setOrderPreview(this.currentOrder.palette, this.currentOrder.motif);
      }
    }
    highlightVariable(phrase, variable) {
      const escaped = variable.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\b${escaped}\\b`, "g");
      return phrase.replace(regex, `<span class="var-highlight">${variable}</span>`);
    }
    updateHud() {
      const orderLabel = this.orderIndex < CURATED_ORDERS.length ? `${this.orderIndex + 1} / ${CURATED_ORDERS.length}` : `Endless #${this.orderIndex + 1}`;
      this.elHudOrder.innerHTML = `Order <strong>${orderLabel}</strong>`;
      this.elHudScore.innerHTML = `Coins <strong>${this.coins}</strong>`;
      this.elHudThread.innerHTML = `Thread <strong>${this.thread}</strong>`;
      this.elHudStreak.innerHTML = `Streak <strong>${this.streak}</strong>`;
      this.elHudStreak.classList.toggle("streak-hot", this.streak >= 2);
    }
    renderTileTray() {
      this.elTray.innerHTML = "";
      for (const tile of this.currentOrder.tiles) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `brass-tile kind-${tile.kind}`;
        btn.textContent = tile.label;
        btn.setAttribute("aria-label", `Tile ${tile.label}`);
        btn.addEventListener("pointerdown", (e) => {
          if (this.isBusy) return;
          this.audio.unlock();
          this.audio.playSfx("tile_pickup");
          this.dragTile = tile;
          this.dragPlug = false;
          this.dragMoved = false;
          this.dragStartX = e.clientX;
          this.dragStartY = e.clientY;
        });
        this.elTray.appendChild(btn);
      }
    }
    handlePointerMove(e) {
      if (!this.dragTile && !this.dragPlug) return;
      const dist = Math.hypot(e.clientX - this.dragStartX, e.clientY - this.dragStartY);
      if (!this.dragMoved && dist > 8) {
        this.dragMoved = true;
        this.elDragGhost.style.display = "block";
        if (this.dragTile) {
          this.elDragGhost.className = `brass-tile kind-${this.dragTile.kind}`;
          this.elDragGhost.textContent = this.dragTile.label;
        } else if (this.dragPlug) {
          this.elDragGhost.className = "plug-tile-btn";
          this.elDragGhost.textContent = `${this.currentOrder.variable} = ${this.currentOrder.varValue}`;
        }
      }
      if (this.dragMoved) {
        this.elDragGhost.style.left = `${e.clientX}px`;
        this.elDragGhost.style.top = `${e.clientY}px`;
        const overRail = this.isPointOverElement(e.clientX, e.clientY, this.elRail);
        this.elRail.classList.toggle("drag-over", overRail);
      }
    }
    handlePointerUp(e) {
      if (!this.dragTile && !this.dragPlug) return;
      const tile = this.dragTile;
      const wasPlug = this.dragPlug;
      const moved = this.dragMoved;
      this.dragTile = null;
      this.dragPlug = false;
      this.dragMoved = false;
      this.elDragGhost.style.display = "none";
      this.elRail.classList.remove("drag-over");
      if (tile) {
        if (!moved || this.isPointOverElement(e.clientX, e.clientY, this.elRail)) {
          this.addTileToRail(tile);
        }
      } else if (wasPlug) {
        if (!moved || this.isPointOverElement(e.clientX, e.clientY, this.elRail)) {
          this.togglePlugValue();
        }
      }
    }
    isPointOverElement(x, y, el) {
      const r = el.getBoundingClientRect();
      return x >= r.left - 16 && x <= r.right + 16 && y >= r.top - 16 && y <= r.bottom + 16;
    }
    addTileToRail(tile) {
      if (this.placedTiles.length >= 13) return;
      this.audio.playSfx("tile_snap");
      this.placedTiles.push({ ...tile, id: `${tile.id}_${Date.now()}_${Math.random()}` });
      this.onBlueprintChanged();
    }
    removeTileFromRail(index) {
      if (this.isBusy) return;
      this.audio.playSfx("tile_remove");
      this.placedTiles.splice(index, 1);
      this.onBlueprintChanged();
    }
    togglePlugValue() {
      const hasVar = this.placedTiles.some((t) => t.kind === "var");
      if (!hasVar) {
        this.audio.playSfx("tile_remove");
        this.elEvalStatus.textContent = `Place "${this.currentOrder.variable}" on the strip first!`;
        return;
      }
      this.plugged = !this.plugged;
      this.audio.playSfx("tile_snap");
      this.renderBlueprintRail();
      this.updateEvalPanel();
    }
    onBlueprintChanged() {
      if (this.awaitingRecycle) {
      }
      const hasVar = this.placedTiles.some((t) => t.kind === "var");
      if (!hasVar) this.plugged = false;
      this.renderBlueprintRail();
      this.renderChoices();
      this.updateEvalPanel();
    }
    renderBlueprintRail() {
      this.elRail.innerHTML = "";
      if (this.placedTiles.length === 0) {
        const ph = document.createElement("span");
        ph.className = "rail-placeholder";
        ph.textContent = "Click or drag brass tiles here to build the expression...";
        this.elRail.appendChild(ph);
        return;
      }
      this.placedTiles.forEach((tile, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `brass-tile kind-${tile.kind}`;
        btn.textContent = tile.label;
        btn.title = "Click to remove tile";
        if (tile.kind === "var" && this.plugged) {
          btn.classList.add("plugged");
          const badge = document.createElement("span");
          badge.className = "sub-badge";
          badge.textContent = String(this.currentOrder.varValue);
          btn.appendChild(badge);
        }
        btn.addEventListener("click", () => this.removeTileFromRail(idx));
        this.elRail.appendChild(btn);
      });
    }
    renderChoices() {
      const candidates = /* @__PURE__ */ new Set();
      candidates.add(this.currentOrder.targetValue);
      const parsed = parseBlueprint(this.placedTiles);
      if (parsed.ok && parsed.evaluate) {
        const v = parsed.evaluate(this.currentOrder.varValue);
        if (Number.isFinite(v) && Number.isInteger(v)) {
          candidates.add(v);
        }
      }
      if (this.currentOrder.invertedTrapFn) {
        const trapVal = this.currentOrder.invertedTrapFn(this.currentOrder.varValue);
        if (Number.isFinite(trapVal) && Number.isInteger(trapVal)) {
          candidates.add(trapVal);
        }
      }
      const offsets = [2, -2, 3, -3, 4, 1, -1, 5];
      for (const off of offsets) {
        if (candidates.size >= 4) break;
        const cand = this.currentOrder.targetValue + off;
        if (cand >= 0 || this.currentOrder.targetValue < 0) {
          candidates.add(cand);
        }
      }
      const sorted = Array.from(candidates).slice(0, 4).sort((a, b) => a - b);
      this.elChoicesRow.innerHTML = '<span class="choices-label">Quick pick:</span>';
      for (const val of sorted) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "choice-chip";
        chip.textContent = String(val);
        chip.dataset.val = String(val);
        chip.addEventListener("click", () => {
          if (this.isBusy) return;
          this.audio.unlock();
          this.audio.playSfx("ui_click");
          this.elAnswerInput.value = String(val);
          this.syncChoiceSelection();
          this.updateWeaveButton();
        });
        this.elChoicesRow.appendChild(chip);
      }
      this.syncChoiceSelection();
    }
    syncChoiceSelection() {
      const val = this.elAnswerInput.value.trim();
      const chips = this.elChoicesRow.querySelectorAll(".choice-chip");
      chips.forEach((c) => {
        c.classList.toggle("selected", val !== "" && c.dataset.val === val);
      });
    }
    updateEvalPanel() {
      const v = this.currentOrder.variable;
      const num = this.currentOrder.varValue;
      this.elBtnPlug.textContent = this.plugged ? `Plugged ${v} = ${num} \u2713` : `Plug ${v} = ${num}`;
      this.elBtnPlug.classList.toggle("done", this.plugged);
      if (this.placedTiles.length === 0) {
        this.elEvalExprText.textContent = "Build strip first";
        this.elEvalStatus.textContent = "Step 1: Place expression tiles";
      } else if (!this.plugged) {
        this.elEvalExprText.textContent = `${formatBlueprint(this.placedTiles)} =`;
        this.elEvalStatus.textContent = `Click or drag "Plug ${v} = ${num}"`;
      } else {
        this.elEvalExprText.textContent = `${formatBlueprint(this.placedTiles, num)} =`;
        this.elEvalStatus.textContent = "Enter result & press Weave!";
      }
      this.updateWeaveButton();
    }
    updateWeaveButton() {
      const hasAnswer = this.elAnswerInput.value.trim() !== "" && Number.isFinite(Number(this.elAnswerInput.value));
      const canWeave = !this.isBusy && !this.awaitingRecycle && !this.awaitingNext && this.placedTiles.length > 0 && this.plugged && hasAnswer;
      this.elBtnWeave.disabled = !canWeave;
    }
    triggerWeave() {
      if (this.elBtnWeave.disabled || this.isBusy) return;
      this.audio.unlock();
      this.audio.playSfx("ui_click");
      const submitted = Number(this.elAnswerInput.value.trim());
      const result = checkLoomSubmission(
        this.currentOrder,
        this.placedTiles,
        this.plugged,
        submitted
      );
      this.thread = Math.max(0, this.thread - this.currentOrder.threadCost);
      this.updateHud();
      this.isBusy = true;
      this.elBtnWeave.disabled = true;
      this.hideFeedback();
      this.scene.startWeave({
        success: result.success,
        palette: this.currentOrder.palette,
        motif: this.currentOrder.motif,
        failStyle: result.failStyle,
        onComplete: () => {
          this.isBusy = false;
          if (result.success) {
            this.handleWeaveSuccess(result.title, result.message);
          } else {
            this.handleWeaveFailure(result.title, result.message);
          }
        }
      });
    }
    handleWeaveSuccess(title, message) {
      this.audio.playSfx("weave_success");
      this.streak += 1;
      this.bestStreak = Math.max(this.bestStreak, this.streak);
      this.completedCount += 1;
      const streakBonus = this.streak > 1 ? (this.streak - 1) * 15 : 0;
      const earnedCoins = this.currentOrder.rewardCoins + streakBonus;
      this.coins += earnedCoins;
      this.thread = Math.min(120, this.thread + this.currentOrder.threadCost + 10);
      this.awaitingNext = true;
      this.updateHud();
      this.onSave(this.getSaveSnapshot());
      const bonusText = streakBonus > 0 ? ` (+${streakBonus} streak bonus!)` : "";
      this.showFeedback(
        "success",
        title,
        `${message} Earned +${earnedCoins} coins${bonusText}`,
        [
          {
            label: "Next Order \u2192",
            variant: "primary",
            onClick: () => {
              this.audio.playSfx("ui_click");
              this.loadOrder(this.orderIndex + 1, true);
              this.onSave(this.getSaveSnapshot());
            }
          }
        ]
      );
    }
    handleWeaveFailure(title, message) {
      this.audio.playSfx("weave_fail");
      this.streak = 0;
      this.awaitingRecycle = true;
      this.updateHud();
      this.onSave(this.getSaveSnapshot());
      const refund = Math.max(6, Math.round(this.currentOrder.threadCost * 0.6));
      this.showFeedback("error", title, message, [
        {
          label: `Recycle Tapestry (+${refund} Thread)`,
          variant: "recycle",
          onClick: () => {
            this.audio.playSfx("recycle_rustle");
            this.isBusy = true;
            this.hideFeedback();
            this.scene.startRecycle(() => {
              this.isBusy = false;
              this.awaitingRecycle = false;
              this.thread = Math.min(120, this.thread + refund);
              if (this.thread < this.currentOrder.threadCost) {
                this.thread = this.currentOrder.threadCost + 10;
              }
              this.updateHud();
              this.updateWeaveButton();
              this.onSave(this.getSaveSnapshot());
            });
          }
        },
        {
          label: "Skip Order",
          variant: "secondary",
          onClick: () => {
            this.audio.playSfx("ui_click");
            this.thread = Math.max(this.thread, 40);
            this.loadOrder(this.orderIndex + 1, true);
            this.onSave(this.getSaveSnapshot());
          }
        }
      ]);
    }
    showFeedback(kind, title, body, actions) {
      this.elFeedback.className = `loom-feedback visible ${kind}`;
      this.elFeedbackTitle.textContent = title;
      this.elFeedbackBody.textContent = body;
      this.elFeedbackActions.innerHTML = "";
      for (const act of actions) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `action-btn ${act.variant}`;
        btn.textContent = act.label;
        btn.addEventListener("click", act.onClick);
        this.elFeedbackActions.appendChild(btn);
      }
    }
    hideFeedback() {
      this.elFeedback.className = "loom-feedback";
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    orderIndex: 0,
    coins: 0,
    thread: 100,
    streak: 0,
    bestStreak: 0,
    completedCount: 0
  };
  function sanitizeSave(raw) {
    if (!raw || typeof raw !== "object") return { ...DEFAULT_SAVE };
    return {
      schemaVersion: 1,
      orderIndex: Number.isFinite(raw.orderIndex) && raw.orderIndex >= 0 ? Math.floor(raw.orderIndex) : 0,
      coins: Number.isFinite(raw.coins) && raw.coins >= 0 ? Math.floor(raw.coins) : 0,
      thread: Number.isFinite(raw.thread) && raw.thread > 0 ? Math.min(120, Math.floor(raw.thread)) : 100,
      streak: Number.isFinite(raw.streak) && raw.streak >= 0 ? Math.floor(raw.streak) : 0,
      bestStreak: Number.isFinite(raw.bestStreak) && raw.bestStreak >= 0 ? Math.floor(raw.bestStreak) : 0,
      completedCount: Number.isFinite(raw.completedCount) && raw.completedCount >= 0 ? Math.floor(raw.completedCount) : 0
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      try {
        await Promise.race([
          document.fonts.ready,
          new Promise((resolve) => setTimeout(resolve, 1200))
        ]);
      } catch {
      }
    }
    const audioMgr = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: "variable_loom_muted"
    });
    audioMgr.load({
      bgm: "assets/audio/workshop_bgm.mp3",
      tile_pickup: "assets/audio/tile_pickup.wav",
      tile_snap: "assets/audio/tile_snap.wav",
      tile_remove: "assets/audio/tile_remove.wav",
      shuttle_whoosh: "assets/audio/shuttle_whoosh.wav",
      weave_success: "assets/audio/weave_success.wav",
      weave_fail: "assets/audio/weave_fail.wav",
      recycle_rustle: "assets/audio/recycle_rustle.wav",
      ui_click: "assets/audio/ui_click.wav"
    }).catch(() => {
    });
    let bgmStarted = false;
    const workshopAudio = {
      unlock() {
        audioMgr.unlock();
      },
      playBgm() {
        if (bgmStarted) return;
        bgmStarted = true;
        audioMgr.playBgm("bgm", { loop: true, volume: 0.3, fadeMs: 600 });
      },
      playSfx(key) {
        audioMgr.playSfx(key, { jitter: 0.04, minGapMs: 45 });
      },
      toggleMute() {
        return audioMgr.toggleMute();
      },
      isMuted() {
        return audioMgr.isMuted();
      }
    };
    const savedRaw = await loadState("variable_loom_save", DEFAULT_SAVE);
    const initialSave = sanitizeSave(savedRaw);
    const loomScene = new LoomScene();
    loomScene.setShuttleCallback(() => {
      workshopAudio.playSfx("shuttle_whoosh");
    });
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#2a1910",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [loomScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    const ui = new WorkshopUI(loomScene, workshopAudio, initialSave, (data) => {
      saveState("variable_loom_save", data).catch(() => {
      });
    });
    registerAutoSave(() => ui.getSaveSnapshot(), {
      intervalMs: 12e3,
      key: "variable_loom_save"
    });
    window.game = {
      get state() {
        return ui.getRuntimeState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          loomScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("LoomScene");
      },
      resume() {
        game.scene.resume("LoomScene");
      },
      startGame() {
        ui.startGame();
      }
    };
  }
  boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXRVdGVobC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvbG9vbVNjZW5lLnRzIiwgIi4uL3NyYy9leHByZXNzaW9uLnRzIiwgIi4uL3NyYy9vcmRlcnMudHMiLCAiLi4vc3JjL3dvcmtzaG9wVUkudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgY3JlYXRlQXVkaW8gfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBMb29tU2NlbmUgfSBmcm9tICcuL2xvb21TY2VuZSc7XG5pbXBvcnQgeyBTYXZlRGF0YSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgV29ya3Nob3BBdWRpbywgV29ya3Nob3BVSSB9IGZyb20gJy4vd29ya3Nob3BVSSc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIG9yZGVySW5kZXg6IDAsXG4gIGNvaW5zOiAwLFxuICB0aHJlYWQ6IDEwMCxcbiAgc3RyZWFrOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxuICBjb21wbGV0ZWRDb3VudDogMCxcbn07XG5cbmZ1bmN0aW9uIHNhbml0aXplU2F2ZShyYXc6IFBhcnRpYWw8U2F2ZURhdGE+IHwgbnVsbCk6IFNhdmVEYXRhIHtcbiAgaWYgKCFyYXcgfHwgdHlwZW9mIHJhdyAhPT0gJ29iamVjdCcpIHJldHVybiB7IC4uLkRFRkFVTFRfU0FWRSB9O1xuICByZXR1cm4ge1xuICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgb3JkZXJJbmRleDpcbiAgICAgIE51bWJlci5pc0Zpbml0ZShyYXcub3JkZXJJbmRleCkgJiYgKHJhdy5vcmRlckluZGV4IGFzIG51bWJlcikgPj0gMFxuICAgICAgICA/IE1hdGguZmxvb3IocmF3Lm9yZGVySW5kZXggYXMgbnVtYmVyKVxuICAgICAgICA6IDAsXG4gICAgY29pbnM6IE51bWJlci5pc0Zpbml0ZShyYXcuY29pbnMpICYmIChyYXcuY29pbnMgYXMgbnVtYmVyKSA+PSAwID8gTWF0aC5mbG9vcihyYXcuY29pbnMgYXMgbnVtYmVyKSA6IDAsXG4gICAgdGhyZWFkOlxuICAgICAgTnVtYmVyLmlzRmluaXRlKHJhdy50aHJlYWQpICYmIChyYXcudGhyZWFkIGFzIG51bWJlcikgPiAwXG4gICAgICAgID8gTWF0aC5taW4oMTIwLCBNYXRoLmZsb29yKHJhdy50aHJlYWQgYXMgbnVtYmVyKSlcbiAgICAgICAgOiAxMDAsXG4gICAgc3RyZWFrOlxuICAgICAgTnVtYmVyLmlzRmluaXRlKHJhdy5zdHJlYWspICYmIChyYXcuc3RyZWFrIGFzIG51bWJlcikgPj0gMCA/IE1hdGguZmxvb3IocmF3LnN0cmVhayBhcyBudW1iZXIpIDogMCxcbiAgICBiZXN0U3RyZWFrOlxuICAgICAgTnVtYmVyLmlzRmluaXRlKHJhdy5iZXN0U3RyZWFrKSAmJiAocmF3LmJlc3RTdHJlYWsgYXMgbnVtYmVyKSA+PSAwXG4gICAgICAgID8gTWF0aC5mbG9vcihyYXcuYmVzdFN0cmVhayBhcyBudW1iZXIpXG4gICAgICAgIDogMCxcbiAgICBjb21wbGV0ZWRDb3VudDpcbiAgICAgIE51bWJlci5pc0Zpbml0ZShyYXcuY29tcGxldGVkQ291bnQpICYmIChyYXcuY29tcGxldGVkQ291bnQgYXMgbnVtYmVyKSA+PSAwXG4gICAgICAgID8gTWF0aC5mbG9vcihyYXcuY29tcGxldGVkQ291bnQgYXMgbnVtYmVyKVxuICAgICAgICA6IDAsXG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgUHJvbWlzZS5yYWNlKFtcbiAgICAgICAgZG9jdW1lbnQuZm9udHMucmVhZHksXG4gICAgICAgIG5ldyBQcm9taXNlKChyZXNvbHZlKSA9PiBzZXRUaW1lb3V0KHJlc29sdmUsIDEyMDApKSxcbiAgICAgIF0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGZvbnQgcmVhZGluZXNzIHRpbWVvdXRcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpb01nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICBiZ21Wb2x1bWU6IDAuMzIsXG4gICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgIG11dGVTdG9yYWdlS2V5OiAndmFyaWFibGVfbG9vbV9tdXRlZCcsXG4gIH0pO1xuXG4gIC8vIExvYWQgYXVkaW8gYXNzZXRzIGluIGJhY2tncm91bmRcbiAgYXVkaW9NZ3JcbiAgICAubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vd29ya3Nob3BfYmdtLm1wMycsXG4gICAgICB0aWxlX3BpY2t1cDogJ2Fzc2V0cy9hdWRpby90aWxlX3BpY2t1cC53YXYnLFxuICAgICAgdGlsZV9zbmFwOiAnYXNzZXRzL2F1ZGlvL3RpbGVfc25hcC53YXYnLFxuICAgICAgdGlsZV9yZW1vdmU6ICdhc3NldHMvYXVkaW8vdGlsZV9yZW1vdmUud2F2JyxcbiAgICAgIHNodXR0bGVfd2hvb3NoOiAnYXNzZXRzL2F1ZGlvL3NodXR0bGVfd2hvb3NoLndhdicsXG4gICAgICB3ZWF2ZV9zdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3dlYXZlX3N1Y2Nlc3Mud2F2JyxcbiAgICAgIHdlYXZlX2ZhaWw6ICdhc3NldHMvYXVkaW8vd2VhdmVfZmFpbC53YXYnLFxuICAgICAgcmVjeWNsZV9ydXN0bGU6ICdhc3NldHMvYXVkaW8vcmVjeWNsZV9ydXN0bGUud2F2JyxcbiAgICAgIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3VpX2NsaWNrLndhdicsXG4gICAgfSlcbiAgICAuY2F0Y2goKCkgPT4ge1xuICAgICAgLy8gTm9uLWZhdGFsIGlmIGF1ZGlvIGZhaWxzIGluIGhlYWRsZXNzIGVudmlyb25tZW50c1xuICAgIH0pO1xuXG4gIGxldCBiZ21TdGFydGVkID0gZmFsc2U7XG4gIGNvbnN0IHdvcmtzaG9wQXVkaW86IFdvcmtzaG9wQXVkaW8gPSB7XG4gICAgdW5sb2NrKCkge1xuICAgICAgYXVkaW9NZ3IudW5sb2NrKCk7XG4gICAgfSxcbiAgICBwbGF5QmdtKCkge1xuICAgICAgaWYgKGJnbVN0YXJ0ZWQpIHJldHVybjtcbiAgICAgIGJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgYXVkaW9NZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMywgZmFkZU1zOiA2MDAgfSk7XG4gICAgfSxcbiAgICBwbGF5U2Z4KGtleTogc3RyaW5nKSB7XG4gICAgICBhdWRpb01nci5wbGF5U2Z4KGtleSwgeyBqaXR0ZXI6IDAuMDQsIG1pbkdhcE1zOiA0NSB9KTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICByZXR1cm4gYXVkaW9NZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIH0sXG4gICAgaXNNdXRlZCgpIHtcbiAgICAgIHJldHVybiBhdWRpb01nci5pc011dGVkKCk7XG4gICAgfSxcbiAgfTtcblxuICBjb25zdCBzYXZlZFJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxTYXZlRGF0YT4oJ3ZhcmlhYmxlX2xvb21fc2F2ZScsIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IGluaXRpYWxTYXZlID0gc2FuaXRpemVTYXZlKHNhdmVkUmF3KTtcblxuICBjb25zdCBsb29tU2NlbmUgPSBuZXcgTG9vbVNjZW5lKCk7XG4gIGxvb21TY2VuZS5zZXRTaHV0dGxlQ2FsbGJhY2soKCkgPT4ge1xuICAgIHdvcmtzaG9wQXVkaW8ucGxheVNmeCgnc2h1dHRsZV93aG9vc2gnKTtcbiAgfSk7XG5cbiAgY29uc3QgY29uZmlnOiBQaGFzZXIuVHlwZXMuQ29yZS5HYW1lQ29uZmlnID0ge1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzJhMTkxMCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogJzEwMCUnLFxuICAgICAgaGVpZ2h0OiAnMTAwJScsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbbG9vbVNjZW5lXSxcbiAgfTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKGNvbmZpZyk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIGNvbnN0IHVpID0gbmV3IFdvcmtzaG9wVUkobG9vbVNjZW5lLCB3b3Jrc2hvcEF1ZGlvLCBpbml0aWFsU2F2ZSwgKGRhdGEpID0+IHtcbiAgICBzYXZlU3RhdGUoJ3ZhcmlhYmxlX2xvb21fc2F2ZScsIGRhdGEpLmNhdGNoKCgpID0+IHt9KTtcbiAgfSk7XG5cbiAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiB1aS5nZXRTYXZlU25hcHNob3QoKSwge1xuICAgIGludGVydmFsTXM6IDEyMDAwLFxuICAgIGtleTogJ3ZhcmlhYmxlX2xvb21fc2F2ZScsXG4gIH0pO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHVpLmdldFJ1bnRpbWVTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgbG9vbVNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICB9LFxuICAgIHBhdXNlKCkge1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnTG9vbVNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnTG9vbVNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICB1aS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICB9O1xufVxuXG5ib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IExvb21TdGF0ZU1vZGUsIFRhcGVzdHJ5TW90aWYsIFRhcGVzdHJ5UGFsZXR0ZSwgV2VhdmVSZXF1ZXN0IH0gZnJvbSAnLi90eXBlcyc7XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBzaXplOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBEdXN0TW90ZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbn1cblxuZnVuY3Rpb24gaGV4VG9JbnQoaGV4OiBzdHJpbmcpOiBudW1iZXIge1xuICByZXR1cm4gcGFyc2VJbnQoaGV4LnJlcGxhY2UoJyMnLCAnJyksIDE2KTtcbn1cblxuZXhwb3J0IGNsYXNzIExvb21TY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsb29tRnJhbWUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc2h1dHRsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzcG9vbExlZnQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgc3Bvb2xSaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3YXJwR3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdGFwZXN0cnlHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmeEdyYXBoaWNzITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGxhYmVsVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuXG4gIC8vIExvb20gYmVkIGdlb21ldHJ5IGluIHNjcmVlbiBjb29yZGluYXRlc1xuICBwcml2YXRlIGxvb21YID0gOTAwO1xuICBwcml2YXRlIGxvb21ZID0gMzgwO1xuICBwcml2YXRlIGxvb21TY2FsZSA9IDAuODU7XG4gIHByaXZhdGUgYmVkWCA9IDc4MDtcbiAgcHJpdmF0ZSBiZWRZID0gMjYwO1xuICBwcml2YXRlIGJlZFcgPSAyNDA7XG4gIHByaXZhdGUgYmVkSCA9IDIyMDtcblxuICAvLyBXZWF2aW5nIHN0YXRlXG4gIHB1YmxpYyBtb2RlOiBMb29tU3RhdGVNb2RlID0gJ2RlbW8nO1xuICBwcml2YXRlIHdlYXZlUHJvZ3Jlc3MgPSAwOyAvLyAwLi4xXG4gIHByaXZhdGUgd2VhdmVFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSB3ZWF2ZUR1cmF0aW9uID0gMS40NTtcbiAgcHJpdmF0ZSBhY3RpdmVQYWxldHRlOiBUYXBlc3RyeVBhbGV0dGUgPSB7XG4gICAgcHJpbWFyeTogJyNhODNjMmInLFxuICAgIHNlY29uZGFyeTogJyNlNGIzNGMnLFxuICAgIGFjY2VudDogJyMyODQ1NmMnLFxuICAgIHRyaW06ICcjZjRkOThjJyxcbiAgfTtcbiAgcHJpdmF0ZSBhY3RpdmVNb3RpZjogVGFwZXN0cnlNb3RpZiA9ICdkaWFtb25kJztcbiAgcHJpdmF0ZSBmYWlsU3R5bGU6ICdpbnZlcnRlZCcgfCAndGFuZ2xlZCcgfCAnc2hvcnQnID0gJ2ludmVydGVkJztcbiAgcHJpdmF0ZSBvbldlYXZlQ29tcGxldGU/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uU2h1dHRsZVBhc3M/OiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIGxhc3RTaHV0dGxlUGFzc0luZGV4ID0gLTE7XG4gIHByaXZhdGUgc2hha2VUaW1lciA9IDA7XG5cbiAgLy8gUGFydGljbGVzXG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBkdXN0OiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgcmVzaXplSGFuZGxlcj86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBpc1NjZW5lUmVhZHkgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0xvb21TY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0U2h1dHRsZUNhbGxiYWNrKGNiOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5vblNodXR0bGVQYXNzID0gY2I7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnd29ya2JlbmNoX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy93b3JrYmVuY2hfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdsb29tX2ZyYW1lJywgJ2Fzc2V0cy9zcHJpdGVzL2xvb21fZnJhbWUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzaHV0dGxlJywgJ2Fzc2V0cy9zcHJpdGVzL3NodXR0bGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0aHJlYWRfc3Bvb2wnLCAnYXNzZXRzL3Nwcml0ZXMvdGhyZWFkX3Nwb29sLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuaXNTY2VuZVJlYWR5ID0gdHJ1ZTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMuZHVzdCA9IFtdO1xuICAgIHRoaXMud2VhdmVQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy53ZWF2ZUVsYXBzZWQgPSAwO1xuICAgIHRoaXMubGFzdFNodXR0bGVQYXNzSW5kZXggPSAtMTtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwO1xuXG4gICAgLy8gMS4gV29vZCB3b3JrYmVuY2ggYmFja2Ryb3BcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd29ya2JlbmNoX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcblxuICAgIC8vIDIuIERlY29yYXRpdmUgdGhyZWFkIHNwb29scyByZXN0aW5nIG5lYXIgdGhlIGxvb21cbiAgICB0aGlzLnNwb29sTGVmdCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICd0aHJlYWRfc3Bvb2wnKS5zZXREZXB0aCgyKS5zZXRBbHBoYSgwLjk1KTtcbiAgICB0aGlzLnNwb29sUmlnaHQgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICd0aHJlYWRfc3Bvb2wnKVxuICAgICAgLnNldERlcHRoKDIpXG4gICAgICAuc2V0QWxwaGEoMC45NSlcbiAgICAgIC5zZXRUaW50KDB4YzJkNGYwKTtcblxuICAgIC8vIDMuIFdhcnAgdGhyZWFkcyAmIHByb2NlZHVyYWwgd292ZW4gdGFwZXN0cnkgKGJlaGluZCB0aGUgaG9sbG93IGxvb20gZnJhbWUhKVxuICAgIHRoaXMud2FycEdyYXBoaWNzID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLnRhcGVzdHJ5R3JhcGhpY3MgPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDQpO1xuXG4gICAgLy8gNC4gT3JuYXRlIGJyYXNzIGphY3F1YXJkIGxvb20gZnJhbWVcbiAgICB0aGlzLmxvb21GcmFtZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsb29tX2ZyYW1lJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg2KTtcblxuICAgIC8vIDUuIEFuaW1hdGVkIHdvb2RlbiAmIGJyYXNzIHNodXR0bGUgZ2xpZGluZyBhY3Jvc3MgYWN0aXZlIHdlZnQgcm93XG4gICAgdGhpcy5zaHV0dGxlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NodXR0bGUnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDcpO1xuXG4gICAgLy8gNi4gU3BhcmsgLyB1bnJhdmVsIC8gZHVzdCBGWCBsYXllclxuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOSk7XG5cbiAgICAvLyA3LiBTdWJ0bGUgZGllZ2V0aWMgYnJhc3MgbmFtZXBsYXRlIGFib3ZlIGxvb21cbiAgICB0aGlzLmxhYmVsVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnSkFDUVVBUkQgTE9PTSBCRUQnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGVjdHJhbCwgR2VvcmdpYSwgc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE0cHgnLFxuICAgICAgICBjb2xvcjogJyNmMmQwN2InLFxuICAgICAgICBzdHJva2U6ICcjMmExOTEwJyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoOCk7XG5cbiAgICAvLyBTZWVkIHdhcm0gYW1iaWVudCBkdXN0IG1vdGVzXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNDsgaSsrKSB7XG4gICAgICB0aGlzLmR1c3QucHVzaCh7XG4gICAgICAgIHg6IE1hdGgucmFuZG9tKCkgKiB0aGlzLnNjYWxlLndpZHRoLFxuICAgICAgICB5OiBNYXRoLnJhbmRvbSgpICogdGhpcy5zY2FsZS5oZWlnaHQsXG4gICAgICAgIHZ4OiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCxcbiAgICAgICAgdnk6IC01IC0gTWF0aC5yYW5kb20oKSAqIDEwLFxuICAgICAgICBhbHBoYTogMC4xMiArIE1hdGgucmFuZG9tKCkgKiAwLjIyLFxuICAgICAgICByYWRpdXM6IDEuMiArIE1hdGgucmFuZG9tKCkgKiAxLjgsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuaXNTY2VuZVJlYWR5ID0gZmFsc2U7XG4gICAgICBpZiAodGhpcy5yZXNpemVIYW5kbGVyKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLnJlc2l6ZUhhbmRsZXIpO1xuICAgICAgICB0aGlzLnJlc2l6ZUhhbmRsZXIgPSB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmRyYXdXYXJwVGhyZWFkcygpO1xuICAgIHRoaXMuZXZlbnRzLmVtaXQoJ2xvb20tcmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0KHdpZHRoOiBudW1iZXIsIGhlaWdodDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmlzU2NlbmVSZWFkeSkgcmV0dXJuO1xuICAgIC8vIENvdmVyIHdvcmtiZW5jaCBiYWNrZ3JvdW5kIGNsZWFubHlcbiAgICBjb25zdCBiZ1RleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCd3b3JrYmVuY2hfYmcnKS5nZXRTb3VyY2VJbWFnZSgpO1xuICAgIGNvbnN0IGJnVyA9IGJnVGV4ID8gYmdUZXgud2lkdGggOiAyMDQ4O1xuICAgIGNvbnN0IGJnSCA9IGJnVGV4ID8gYmdUZXguaGVpZ2h0IDogMTAyNDtcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgod2lkdGggLyBiZ1csIGhlaWdodCAvIGJnSCk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldFBvc2l0aW9uKHdpZHRoICogMC41LCBoZWlnaHQgKiAwLjUpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gbG9vbSBpbiB0aGUgcmlnaHQgaGFsZiwgY2xlYXIgb2YgdG9wIEhVRCBiYXIgYW5kIGJvdHRvbSBmZWVkYmFjayBiYW5uZXJcbiAgICBjb25zdCBsZWZ0RGVza1cgPSBNYXRoLm1pbih3aWR0aCA8PSA5MjAgPyA0NDAgOiA1MTAsIHdpZHRoICogKHdpZHRoIDw9IDkyMCA/IDAuNTMgOiAwLjQ5KSk7XG4gICAgY29uc3QgcmlnaHRBcmVhWCA9IGxlZnREZXNrVyArIDE0O1xuICAgIGNvbnN0IHJpZ2h0QXJlYVcgPSBNYXRoLm1heCgyMjAsIHdpZHRoIC0gcmlnaHRBcmVhWCAtIDE0KTtcbiAgICBjb25zdCB0b3BTYWZlID0gd2lkdGggPD0gOTIwIHx8IGhlaWdodCA8PSA1NDAgPyA1MiA6IDY2O1xuICAgIGNvbnN0IGJvdHRvbVNhZmUgPSAyNjtcbiAgICBjb25zdCBhdmFpbEggPSBNYXRoLm1heCgyMDAsIGhlaWdodCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcblxuICAgIHRoaXMubG9vbVggPSByaWdodEFyZWFYICsgcmlnaHRBcmVhVyAqIDAuNTtcbiAgICB0aGlzLmxvb21ZID0gdG9wU2FmZSArIGF2YWlsSCAqIDAuNDg7XG5cbiAgICBjb25zdCBtYXhMb29tRGltID0gTWF0aC5taW4ocmlnaHRBcmVhVyAqIDAuODgsIGF2YWlsSCAqIDAuODYsIDQ4MCk7XG4gICAgdGhpcy5sb29tU2NhbGUgPSBNYXRoLm1heCgwLjM2LCBtYXhMb29tRGltIC8gNTEyKTtcbiAgICB0aGlzLmxvb21GcmFtZS5zZXRQb3NpdGlvbih0aGlzLmxvb21YLCB0aGlzLmxvb21ZKS5zZXRTY2FsZSh0aGlzLmxvb21TY2FsZSk7XG5cbiAgICAvLyBJbm5lciBob2xsb3cgcmVjdGFuZ2xlIG9mIGxvb21fZnJhbWUucG5nICg1MTJ4NTEyKTogfng6IDEwOC4uNDA0LCB5OiAxMjIuLjM5MFxuICAgIHRoaXMuYmVkVyA9IDI5MiAqIHRoaXMubG9vbVNjYWxlO1xuICAgIHRoaXMuYmVkSCA9IDI2NCAqIHRoaXMubG9vbVNjYWxlO1xuICAgIHRoaXMuYmVkWCA9IHRoaXMubG9vbVggLSB0aGlzLmJlZFcgKiAwLjU7XG4gICAgdGhpcy5iZWRZID0gdGhpcy5sb29tWSAtIHRoaXMuYmVkSCAqIDAuNTtcblxuICAgIC8vIFNodXR0bGUgc2NhbGUgbWF0Y2hlZCB0byBsb29tIHdpZHRoXG4gICAgdGhpcy5zaHV0dGxlLnNldFNjYWxlKHRoaXMubG9vbVNjYWxlICogMC40Mik7XG4gICAgdGhpcy51cGRhdGVTaHV0dGxlUmVzdGluZ1Bvc2l0aW9uKCk7XG5cbiAgICAvLyBEZWNvcmF0aXZlIHNwb29scyBmbGFua2luZyBsb3dlciBjb3JuZXJzIG9mIHRoZSBsb29tXG4gICAgY29uc3Qgc3Bvb2xTY2FsZSA9IHRoaXMubG9vbVNjYWxlICogMC4yODtcbiAgICB0aGlzLnNwb29sTGVmdFxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMubG9vbVggLSAyNDUgKiB0aGlzLmxvb21TY2FsZSwgdGhpcy5sb29tWSArIDIxMCAqIHRoaXMubG9vbVNjYWxlKVxuICAgICAgLnNldFNjYWxlKHNwb29sU2NhbGUpXG4gICAgICAuc2V0VmlzaWJsZShyaWdodEFyZWFXID4gMzAwKTtcbiAgICB0aGlzLnNwb29sUmlnaHRcbiAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmxvb21YICsgMjQ1ICogdGhpcy5sb29tU2NhbGUsIHRoaXMubG9vbVkgKyAyMTAgKiB0aGlzLmxvb21TY2FsZSlcbiAgICAgIC5zZXRTY2FsZShzcG9vbFNjYWxlKVxuICAgICAgLnNldFZpc2libGUocmlnaHRBcmVhVyA+IDMwMCk7XG5cbiAgICB0aGlzLmxhYmVsVGV4dFxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMubG9vbVgsIHRoaXMubG9vbVkgLSAyNjggKiB0aGlzLmxvb21TY2FsZSlcbiAgICAgIC5zZXRGb250U2l6ZShNYXRoLm1heCgxMSwgTWF0aC5yb3VuZCgxNCAqIHRoaXMubG9vbVNjYWxlICsgMikpKVxuICAgICAgLnNldFZpc2libGUoaGVpZ2h0ID4gNDMwKTtcblxuICAgIHRoaXMuZHJhd1dhcnBUaHJlYWRzKCk7XG4gICAgdGhpcy5yZWRyYXdUYXBlc3RyeSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTaHV0dGxlUmVzdGluZ1Bvc2l0aW9uKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc1NjZW5lUmVhZHkgfHwgIXRoaXMuc2h1dHRsZSkgcmV0dXJuO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdpZGxlJyB8fCB0aGlzLm1vZGUgPT09ICdjb21wbGV0ZV9zdWNjZXNzJyB8fCB0aGlzLm1vZGUgPT09ICdjb21wbGV0ZV9mYWlsJykge1xuICAgICAgdGhpcy5zaHV0dGxlLnNldFBvc2l0aW9uKFxuICAgICAgICB0aGlzLmJlZFggKyB0aGlzLmJlZFcgKiAwLjUsXG4gICAgICAgIHRoaXMuYmVkWSArIHRoaXMuYmVkSCArIDIyICogdGhpcy5sb29tU2NhbGVcbiAgICAgICk7XG4gICAgICB0aGlzLnNodXR0bGUuc2V0Um90YXRpb24oMCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHNldE9yZGVyUHJldmlldyhwYWxldHRlOiBUYXBlc3RyeVBhbGV0dGUsIG1vdGlmOiBUYXBlc3RyeU1vdGlmKTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVQYWxldHRlID0gcGFsZXR0ZTtcbiAgICB0aGlzLmFjdGl2ZU1vdGlmID0gbW90aWY7XG4gICAgdGhpcy5tb2RlID0gJ2lkbGUnO1xuICAgIHRoaXMud2VhdmVQcm9ncmVzcyA9IDA7XG4gICAgdGhpcy53ZWF2ZUVsYXBzZWQgPSAwO1xuICAgIGlmICghdGhpcy5pc1NjZW5lUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLmRyYXdXYXJwVGhyZWFkcygpO1xuICAgIHRoaXMucmVkcmF3VGFwZXN0cnkoKTtcbiAgICB0aGlzLnVwZGF0ZVNodXR0bGVSZXN0aW5nUG9zaXRpb24oKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFdlYXZlKHJlcTogV2VhdmVSZXF1ZXN0KTogdm9pZCB7XG4gICAgdGhpcy5hY3RpdmVQYWxldHRlID0gcmVxLnBhbGV0dGU7XG4gICAgdGhpcy5hY3RpdmVNb3RpZiA9IHJlcS5tb3RpZjtcbiAgICB0aGlzLmZhaWxTdHlsZSA9IHJlcS5mYWlsU3R5bGUgfHwgJ2ludmVydGVkJztcbiAgICB0aGlzLm9uV2VhdmVDb21wbGV0ZSA9IHJlcS5vbkNvbXBsZXRlO1xuICAgIHRoaXMubW9kZSA9IHJlcS5zdWNjZXNzID8gJ3dlYXZpbmdfc3VjY2VzcycgOiAnd2VhdmluZ19mYWlsJztcbiAgICB0aGlzLndlYXZlUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMud2VhdmVFbGFwc2VkID0gMDtcbiAgICB0aGlzLndlYXZlRHVyYXRpb24gPSByZXEuc3VjY2VzcyA/IDEuNTUgOiAxLjI1O1xuICAgIHRoaXMubGFzdFNodXR0bGVQYXNzSW5kZXggPSAtMTtcbiAgICB0aGlzLnNoYWtlVGltZXIgPSAwO1xuICAgIGlmICghdGhpcy5pc1NjZW5lUmVhZHkpIHJldHVybjtcbiAgICB0aGlzLmRyYXdXYXJwVGhyZWFkcygpO1xuICAgIHRoaXMucmVkcmF3VGFwZXN0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFJlY3ljbGUob25Eb25lPzogKCkgPT4gdm9pZCk6IHZvaWQge1xuICAgIGlmICh0aGlzLm1vZGUgIT09ICdjb21wbGV0ZV9mYWlsJyAmJiB0aGlzLm1vZGUgIT09ICd3ZWF2aW5nX2ZhaWwnKSB7XG4gICAgICBvbkRvbmU/LigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICB0aGlzLm1vZGUgPSAncmVjeWNsaW5nJztcbiAgICB0aGlzLndlYXZlRWxhcHNlZCA9IDA7XG4gICAgdGhpcy53ZWF2ZUR1cmF0aW9uID0gMC42NTtcbiAgICB0aGlzLm9uV2VhdmVDb21wbGV0ZSA9IG9uRG9uZTtcbiAgICAvLyBCdXJzdCBjb2xvcmVkIHlhcm4gc3BhcmtzXG4gICAgY29uc3QgY29scyA9IFtcbiAgICAgIGhleFRvSW50KHRoaXMuYWN0aXZlUGFsZXR0ZS5wcmltYXJ5KSxcbiAgICAgIGhleFRvSW50KHRoaXMuYWN0aXZlUGFsZXR0ZS5zZWNvbmRhcnkpLFxuICAgICAgaGV4VG9JbnQodGhpcy5hY3RpdmVQYWxldHRlLmFjY2VudCksXG4gICAgXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDI4OyBpKyspIHtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiB0aGlzLmJlZFggKyBNYXRoLnJhbmRvbSgpICogdGhpcy5iZWRXLFxuICAgICAgICB5OiB0aGlzLmJlZFkgKyBNYXRoLnJhbmRvbSgpICogdGhpcy5iZWRIICogTWF0aC5tYXgoMC4zLCB0aGlzLndlYXZlUHJvZ3Jlc3MpLFxuICAgICAgICB2eDogKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMTQwLFxuICAgICAgICB2eTogLTUwIC0gTWF0aC5yYW5kb20oKSAqIDExMCxcbiAgICAgICAgbGlmZTogMCxcbiAgICAgICAgbWF4TGlmZTogMC40NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1LFxuICAgICAgICBjb2xvcjogY29sc1tpICUgY29scy5sZW5ndGhdLFxuICAgICAgICBzaXplOiAzICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5pc1NjZW5lUmVhZHkpIHJldHVybjtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMDUsIE1hdGgubWF4KDAsIGR0U2VjKSk7XG5cbiAgICAvLyBBbWJpZW50IHdvcmtzaG9wIGR1c3RcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChjb25zdCBkIG9mIHRoaXMuZHVzdCkge1xuICAgICAgZC54ICs9IGQudnggKiBkdDtcbiAgICAgIGQueSArPSBkLnZ5ICogZHQ7XG4gICAgICBpZiAoZC55IDwgLTEwKSB7XG4gICAgICAgIGQueSA9IGggKyAxMDtcbiAgICAgICAgZC54ID0gTWF0aC5yYW5kb20oKSAqIHc7XG4gICAgICB9XG4gICAgICBpZiAoZC54IDwgLTEwKSBkLnggPSB3ICsgMTA7XG4gICAgICBpZiAoZC54ID4gdyArIDEwKSBkLnggPSAtMTA7XG4gICAgfVxuXG4gICAgLy8gTG9vbSBmcmFtZSBzdWJ0bGUgdmlicmF0aW9uIGR1cmluZyB3ZWF2aW5nIC8gamFtXG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcbiAgICAgIGNvbnN0IGFtcCA9IDUgKiB0aGlzLmxvb21TY2FsZSAqICh0aGlzLnNoYWtlVGltZXIgLyAwLjM1KTtcbiAgICAgIHRoaXMubG9vbUZyYW1lLnNldFBvc2l0aW9uKFxuICAgICAgICB0aGlzLmxvb21YICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogYW1wICogMixcbiAgICAgICAgdGhpcy5sb29tWSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIGFtcCAqIDJcbiAgICAgICk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubG9vbUZyYW1lLnNldFBvc2l0aW9uKHRoaXMubG9vbVgsIHRoaXMubG9vbVkpO1xuICAgIH1cblxuICAgIC8vIE1vZGUgdXBkYXRlc1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdkZW1vJykge1xuICAgICAgdGhpcy53ZWF2ZUVsYXBzZWQgKz0gZHQ7XG4gICAgICBjb25zdCBjeWNsZSA9ICh0aGlzLndlYXZlRWxhcHNlZCAlIDQuNSkgLyA0LjU7XG4gICAgICB0aGlzLndlYXZlUHJvZ3Jlc3MgPSBNYXRoLm1pbigxLCBjeWNsZSAqIDEuMjUpO1xuICAgICAgY29uc3QgcGFzcyA9IHRoaXMud2VhdmVQcm9ncmVzcyAqIDg7XG4gICAgICBjb25zdCBkaXIgPSBNYXRoLmZsb29yKHBhc3MpICUgMiA9PT0gMCA/IDEgOiAtMTtcbiAgICAgIGNvbnN0IGZyYWMgPSBwYXNzIC0gTWF0aC5mbG9vcihwYXNzKTtcbiAgICAgIGNvbnN0IHN4ID0gZGlyID09PSAxID8gdGhpcy5iZWRYICsgZnJhYyAqIHRoaXMuYmVkVyA6IHRoaXMuYmVkWCArICgxIC0gZnJhYykgKiB0aGlzLmJlZFc7XG4gICAgICBjb25zdCBzeSA9IHRoaXMuYmVkWSArIHRoaXMud2VhdmVQcm9ncmVzcyAqIHRoaXMuYmVkSDtcbiAgICAgIHRoaXMuc2h1dHRsZS5zZXRQb3NpdGlvbihzeCwgc3kpLnNldFJvdGF0aW9uKDApO1xuICAgICAgdGhpcy5yZWRyYXdUYXBlc3RyeSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAnd2VhdmluZ19zdWNjZXNzJyB8fCB0aGlzLm1vZGUgPT09ICd3ZWF2aW5nX2ZhaWwnKSB7XG4gICAgICB0aGlzLndlYXZlRWxhcHNlZCArPSBkdDtcbiAgICAgIGNvbnN0IHQgPSBNYXRoLm1pbigxLCB0aGlzLndlYXZlRWxhcHNlZCAvIHRoaXMud2VhdmVEdXJhdGlvbik7XG4gICAgICB0aGlzLndlYXZlUHJvZ3Jlc3MgPSB0O1xuXG4gICAgICBjb25zdCB0b3RhbFBhc3NlcyA9IHRoaXMubW9kZSA9PT0gJ3dlYXZpbmdfc3VjY2VzcycgPyA4IDogNjtcbiAgICAgIGNvbnN0IHBhc3NGbG9hdCA9IHQgKiB0b3RhbFBhc3NlcztcbiAgICAgIGNvbnN0IHBhc3NJZHggPSBNYXRoLmZsb29yKHBhc3NGbG9hdCk7XG4gICAgICBpZiAocGFzc0lkeCAhPT0gdGhpcy5sYXN0U2h1dHRsZVBhc3NJbmRleCAmJiBwYXNzSWR4IDwgdG90YWxQYXNzZXMpIHtcbiAgICAgICAgdGhpcy5sYXN0U2h1dHRsZVBhc3NJbmRleCA9IHBhc3NJZHg7XG4gICAgICAgIHRoaXMub25TaHV0dGxlUGFzcz8uKCk7XG4gICAgICB9XG4gICAgICBjb25zdCBmcmFjID0gcGFzc0Zsb2F0IC0gcGFzc0lkeDtcbiAgICAgIGNvbnN0IGRpciA9IHBhc3NJZHggJSAyID09PSAwID8gMSA6IC0xO1xuICAgICAgY29uc3Qgc3ggPSBkaXIgPT09IDEgPyB0aGlzLmJlZFggKyBmcmFjICogdGhpcy5iZWRXIDogdGhpcy5iZWRYICsgKDEgLSBmcmFjKSAqIHRoaXMuYmVkVztcbiAgICAgIGNvbnN0IGppdHRlciA9IHRoaXMubW9kZSA9PT0gJ3dlYXZpbmdfZmFpbCcgJiYgdCA+IDAuNDUgPyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxNCA6IDA7XG4gICAgICBjb25zdCBzeSA9IHRoaXMuYmVkWSArIHQgKiB0aGlzLmJlZEggKyBqaXR0ZXI7XG4gICAgICB0aGlzLnNodXR0bGVcbiAgICAgICAgLnNldFBvc2l0aW9uKHN4LCBzeSlcbiAgICAgICAgLnNldFJvdGF0aW9uKHRoaXMubW9kZSA9PT0gJ3dlYXZpbmdfZmFpbCcgJiYgdCA+IDAuNSA/IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDAuNDUgOiAwKTtcblxuICAgICAgLy8gR2VudGxlIHRocmVhZCBzcGFya2xlIGR1cmluZyB3ZWF2aW5nXG4gICAgICBpZiAoTWF0aC5yYW5kb20oKSA8IDAuMzUpIHtcbiAgICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgICAgeDogc3gsXG4gICAgICAgICAgeTogc3ksXG4gICAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDUwLFxuICAgICAgICAgIHZ5OiAtMjAgLSBNYXRoLnJhbmRvbSgpICogNDUsXG4gICAgICAgICAgbGlmZTogMCxcbiAgICAgICAgICBtYXhMaWZlOiAwLjM1ICsgTWF0aC5yYW5kb20oKSAqIDAuMjUsXG4gICAgICAgICAgY29sb3I6XG4gICAgICAgICAgICB0aGlzLm1vZGUgPT09ICd3ZWF2aW5nX2ZhaWwnICYmIHQgPiAwLjVcbiAgICAgICAgICAgICAgPyAweGZmNmI0YVxuICAgICAgICAgICAgICA6IGhleFRvSW50KHRoaXMuYWN0aXZlUGFsZXR0ZS50cmltKSxcbiAgICAgICAgICBzaXplOiAyICsgTWF0aC5yYW5kb20oKSAqIDIuNSxcbiAgICAgICAgfSk7XG4gICAgICB9XG5cbiAgICAgIHRoaXMucmVkcmF3VGFwZXN0cnkoKTtcblxuICAgICAgaWYgKHQgPj0gMSkge1xuICAgICAgICBpZiAodGhpcy5tb2RlID09PSAnd2VhdmluZ19zdWNjZXNzJykge1xuICAgICAgICAgIHRoaXMubW9kZSA9ICdjb21wbGV0ZV9zdWNjZXNzJztcbiAgICAgICAgICB0aGlzLnNwYXduU3VjY2Vzc0NlbGVicmF0aW9uKCk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgdGhpcy5tb2RlID0gJ2NvbXBsZXRlX2ZhaWwnO1xuICAgICAgICAgIHRoaXMuc2hha2VUaW1lciA9IDAuMzU7XG4gICAgICAgICAgdGhpcy5zcGF3bkZhaWxTcGFya3MoKTtcbiAgICAgICAgfVxuICAgICAgICB0aGlzLnVwZGF0ZVNodXR0bGVSZXN0aW5nUG9zaXRpb24oKTtcbiAgICAgICAgY29uc3QgY2IgPSB0aGlzLm9uV2VhdmVDb21wbGV0ZTtcbiAgICAgICAgdGhpcy5vbldlYXZlQ29tcGxldGUgPSB1bmRlZmluZWQ7XG4gICAgICAgIGNiPy4oKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ3JlY3ljbGluZycpIHtcbiAgICAgIHRoaXMud2VhdmVFbGFwc2VkICs9IGR0O1xuICAgICAgY29uc3QgdCA9IE1hdGgubWluKDEsIHRoaXMud2VhdmVFbGFwc2VkIC8gdGhpcy53ZWF2ZUR1cmF0aW9uKTtcbiAgICAgIHRoaXMud2VhdmVQcm9ncmVzcyA9IE1hdGgubWF4KDAsIDEgLSB0KTtcbiAgICAgIHRoaXMucmVkcmF3VGFwZXN0cnkoKTtcbiAgICAgIGlmICh0ID49IDEpIHtcbiAgICAgICAgdGhpcy5tb2RlID0gJ2lkbGUnO1xuICAgICAgICB0aGlzLndlYXZlUHJvZ3Jlc3MgPSAwO1xuICAgICAgICB0aGlzLnJlZHJhd1RhcGVzdHJ5KCk7XG4gICAgICAgIGNvbnN0IGNiID0gdGhpcy5vbldlYXZlQ29tcGxldGU7XG4gICAgICAgIHRoaXMub25XZWF2ZUNvbXBsZXRlID0gdW5kZWZpbmVkO1xuICAgICAgICBjYj8uKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcC5saWZlICs9IGR0O1xuICAgICAgaWYgKHAubGlmZSA+PSBwLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICBwLnkgKz0gcC52eSAqIGR0O1xuICAgICAgcC52eSArPSAxMjAgKiBkdDtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdGeCgpO1xuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3VjY2Vzc0NlbGVicmF0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IGNvbG9ycyA9IFtcbiAgICAgIDB4ZjJkMDdiLFxuICAgICAgMHhmZmYxYzEsXG4gICAgICBoZXhUb0ludCh0aGlzLmFjdGl2ZVBhbGV0dGUucHJpbWFyeSksXG4gICAgICBoZXhUb0ludCh0aGlzLmFjdGl2ZVBhbGV0dGUuc2Vjb25kYXJ5KSxcbiAgICBdO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDI7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIDQyICsgKE1hdGgucmFuZG9tKCkgLSAwLjUpICogMC4yNTtcbiAgICAgIGNvbnN0IHNwZWVkID0gNzAgKyBNYXRoLnJhbmRvbSgpICogMTQwO1xuICAgICAgdGhpcy5zcGFya3MucHVzaCh7XG4gICAgICAgIHg6IHRoaXMubG9vbVggKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB0aGlzLmJlZFcgKiAwLjYsXG4gICAgICAgIHk6IHRoaXMubG9vbVkgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiB0aGlzLmJlZEggKiAwLjQsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkIC0gNjAsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNjUgKyBNYXRoLnJhbmRvbSgpICogMC40NSxcbiAgICAgICAgY29sb3I6IGNvbG9yc1tpICUgY29sb3JzLmxlbmd0aF0sXG4gICAgICAgIHNpemU6IDMgKyBNYXRoLnJhbmRvbSgpICogMy41LFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZhaWxTcGFya3MoKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyNjsgaSsrKSB7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeDogdGhpcy5iZWRYICsgTWF0aC5yYW5kb20oKSAqIHRoaXMuYmVkVyxcbiAgICAgICAgeTogdGhpcy5iZWRZICsgdGhpcy5iZWRIICogKDAuMzUgKyBNYXRoLnJhbmRvbSgpICogMC41KSxcbiAgICAgICAgdng6IChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE4MCxcbiAgICAgICAgdnk6IC00MCAtIE1hdGgucmFuZG9tKCkgKiAxMTAsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IDAuNDUgKyBNYXRoLnJhbmRvbSgpICogMC4zLFxuICAgICAgICBjb2xvcjogaSAlIDIgPT09IDAgPyAweGZmNmI0YSA6IDB4ZmZjMTVlLFxuICAgICAgICBzaXplOiAyLjUgKyBNYXRoLnJhbmRvbSgpICogMyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1dhcnBUaHJlYWRzKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLndhcnBHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG4gICAgLy8gU3VidGxlIGRhcmsgYmFja2luZyBpbnNpZGUgdGhlIGxvb20gYmVkIHNvIHRocmVhZHMgcG9wXG4gICAgZy5maWxsU3R5bGUoMHgxZjEzMGMsIDAuNzIpO1xuICAgIGcuZmlsbFJlY3QodGhpcy5iZWRYIC0gNCwgdGhpcy5iZWRZIC0gNCwgdGhpcy5iZWRXICsgOCwgdGhpcy5iZWRIICsgOCk7XG5cbiAgICBjb25zdCBzdHJhbmRzID0gMTg7XG4gICAgZy5saW5lU3R5bGUoTWF0aC5tYXgoMSwgMS41ICogdGhpcy5sb29tU2NhbGUpLCAweGU4ZDliYywgMC41NSk7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gc3RyYW5kczsgaSsrKSB7XG4gICAgICBjb25zdCB4ID0gdGhpcy5iZWRYICsgKHRoaXMuYmVkVyAqIGkpIC8gc3RyYW5kcztcbiAgICAgIGcuYmVnaW5QYXRoKCk7XG4gICAgICBnLm1vdmVUbyh4LCB0aGlzLmJlZFkgLSA2KTtcbiAgICAgIGcubGluZVRvKHgsIHRoaXMuYmVkWSArIHRoaXMuYmVkSCArIDYpO1xuICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdUYXBlc3RyeSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy50YXBlc3RyeUdyYXBoaWNzO1xuICAgIGcuY2xlYXIoKTtcbiAgICBpZiAodGhpcy53ZWF2ZVByb2dyZXNzIDw9IDAuMDEpIHJldHVybjtcblxuICAgIGNvbnN0IGlzRmFpbCA9XG4gICAgICB0aGlzLm1vZGUgPT09ICd3ZWF2aW5nX2ZhaWwnIHx8XG4gICAgICB0aGlzLm1vZGUgPT09ICdjb21wbGV0ZV9mYWlsJyB8fFxuICAgICAgKHRoaXMubW9kZSA9PT0gJ3JlY3ljbGluZycgJiYgdGhpcy5mYWlsU3R5bGUgIT09IHVuZGVmaW5lZCk7XG4gICAgY29uc3QgYWN0dWFsbHlGbGF3ZWQgPVxuICAgICAgdGhpcy5tb2RlID09PSAnd2VhdmluZ19mYWlsJyB8fCB0aGlzLm1vZGUgPT09ICdjb21wbGV0ZV9mYWlsJyB8fCB0aGlzLm1vZGUgPT09ICdyZWN5Y2xpbmcnO1xuXG4gICAgY29uc3Qgcm93cyA9IDI2O1xuICAgIGNvbnN0IGNvbHMgPSAxODtcbiAgICBjb25zdCBhY3RpdmVSb3dzID0gTWF0aC5tYXgoMSwgTWF0aC5mbG9vcihyb3dzICogdGhpcy53ZWF2ZVByb2dyZXNzKSk7XG4gICAgY29uc3QgY2VsbEggPSB0aGlzLmJlZEggLyByb3dzO1xuICAgIGNvbnN0IGJhc2VDZWxsVyA9IHRoaXMuYmVkVyAvIGNvbHM7XG5cbiAgICBjb25zdCBjUHJpbWFyeSA9IGhleFRvSW50KHRoaXMuYWN0aXZlUGFsZXR0ZS5wcmltYXJ5KTtcbiAgICBjb25zdCBjU2Vjb25kYXJ5ID0gaGV4VG9JbnQodGhpcy5hY3RpdmVQYWxldHRlLnNlY29uZGFyeSk7XG4gICAgY29uc3QgY0FjY2VudCA9IGhleFRvSW50KHRoaXMuYWN0aXZlUGFsZXR0ZS5hY2NlbnQpO1xuICAgIGNvbnN0IGNUcmltID0gaGV4VG9JbnQodGhpcy5hY3RpdmVQYWxldHRlLnRyaW0pO1xuXG4gICAgZm9yIChsZXQgciA9IDA7IHIgPCBhY3RpdmVSb3dzOyByKyspIHtcbiAgICAgIGNvbnN0IHkgPSB0aGlzLmJlZFkgKyByICogY2VsbEg7XG4gICAgICBsZXQgcm93T2Zmc2V0WCA9IDA7XG4gICAgICBsZXQgcm93V2lkdGhTY2FsZSA9IDE7XG5cbiAgICAgIGlmIChhY3R1YWxseUZsYXdlZCAmJiBpc0ZhaWwpIHtcbiAgICAgICAgaWYgKHRoaXMuZmFpbFN0eWxlID09PSAnaW52ZXJ0ZWQnKSB7XG4gICAgICAgICAgLy8gVmlzaWJseSBsb3BzaWRlZCAvIHNrZXdlZCB0cmFwZXpvaWQgd2VhdmVcbiAgICAgICAgICBjb25zdCBza2V3ID0gKHIgLyByb3dzKSAqIDAuNDI7XG4gICAgICAgICAgcm93V2lkdGhTY2FsZSA9IDEgLSBza2V3ICogMC42NTtcbiAgICAgICAgICByb3dPZmZzZXRYID0gTWF0aC5zaW4ociAqIDAuNjUpICogMTQgKiB0aGlzLmxvb21TY2FsZSArIHNrZXcgKiAzMiAqIHRoaXMubG9vbVNjYWxlO1xuICAgICAgICB9IGVsc2UgaWYgKHRoaXMuZmFpbFN0eWxlID09PSAndGFuZ2xlZCcpIHtcbiAgICAgICAgICByb3dXaWR0aFNjYWxlID0gMC43MiArIE1hdGguc2luKHIgKiAxLjQpICogMC4yNTtcbiAgICAgICAgICByb3dPZmZzZXRYID0gTWF0aC5jb3MociAqIDEuOSkgKiAyMCAqIHRoaXMubG9vbVNjYWxlO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIC8vIFNob3J0IC8gdW5ldmVuIHdpZHRoXG4gICAgICAgICAgcm93V2lkdGhTY2FsZSA9IHIgPiByb3dzICogMC41NSA/IDAuNTUgOiAwLjg1O1xuICAgICAgICAgIHJvd09mZnNldFggPSAociAlIDIgPT09IDAgPyAtMSA6IDEpICogNyAqIHRoaXMubG9vbVNjYWxlO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGNvbnN0IHJvd1cgPSB0aGlzLmJlZFcgKiByb3dXaWR0aFNjYWxlO1xuICAgICAgY29uc3Qgc3RhcnRYID0gdGhpcy5iZWRYICsgKHRoaXMuYmVkVyAtIHJvd1cpICogMC41ICsgcm93T2Zmc2V0WDtcbiAgICAgIGNvbnN0IGNlbGxXID0gcm93VyAvIGNvbHM7XG5cbiAgICAgIGZvciAobGV0IGMgPSAwOyBjIDwgY29sczsgYysrKSB7XG4gICAgICAgIGNvbnN0IHggPSBzdGFydFggKyBjICogY2VsbFc7XG4gICAgICAgIGxldCBjb2xvciA9IHRoaXMuc2FtcGxlTW90aWZDb2xvcihcbiAgICAgICAgICByLFxuICAgICAgICAgIGMsXG4gICAgICAgICAgcm93cyxcbiAgICAgICAgICBjb2xzLFxuICAgICAgICAgIGNQcmltYXJ5LFxuICAgICAgICAgIGNTZWNvbmRhcnksXG4gICAgICAgICAgY0FjY2VudCxcbiAgICAgICAgICBjVHJpbVxuICAgICAgICApO1xuICAgICAgICBpZiAoYWN0dWFsbHlGbGF3ZWQgJiYgKHIgKyBjICogMykgJSA3ID09PSAwKSB7XG4gICAgICAgICAgY29sb3IgPSAweDNiMjQxOTsgLy8gc25hZ2dlZCBnYXBcbiAgICAgICAgfVxuICAgICAgICBnLmZpbGxTdHlsZShjb2xvciwgMC45Nik7XG4gICAgICAgIGcuZmlsbFJlY3QoeCwgeSwgY2VsbFcgKyAwLjYsIGNlbGxIICsgMC42KTtcblxuICAgICAgICAvLyBTdWJ0bGUgd292ZW4gb3Zlci11bmRlciBzdGl0Y2ggaGlnaGxpZ2h0XG4gICAgICAgIGlmICgociArIGMpICUgMiA9PT0gMCkge1xuICAgICAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjA4KTtcbiAgICAgICAgICBnLmZpbGxSZWN0KHggKyAxLCB5ICsgMSwgTWF0aC5tYXgoMSwgY2VsbFcgLSAyKSwgTWF0aC5tYXgoMSwgY2VsbEggKiAwLjQ1KSk7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgZy5maWxsU3R5bGUoMHgwMDAwMDAsIDAuMSk7XG4gICAgICAgICAgZy5maWxsUmVjdCh4LCB5ICsgY2VsbEggKiAwLjU1LCBjZWxsVywgTWF0aC5tYXgoMSwgY2VsbEggKiAwLjQ1KSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gRHJhdyB0YW5nbGVkIGxvb3NlIGxvb3BzIG9uIGZhaWx1cmVcbiAgICAgIGlmIChhY3R1YWxseUZsYXdlZCAmJiByICUgMyA9PT0gMCkge1xuICAgICAgICBnLmxpbmVTdHlsZShNYXRoLm1heCgxLjIsIDIgKiB0aGlzLmxvb21TY2FsZSksIGNTZWNvbmRhcnksIDAuODUpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyhzdGFydFgsIHkgKyBjZWxsSCAqIDAuNSk7XG4gICAgICAgIGcubGluZVRvKHN0YXJ0WCAtIDEwICogdGhpcy5sb29tU2NhbGUsIHkgKyBjZWxsSCAqIDEuNCk7XG4gICAgICAgIGcubW92ZVRvKHN0YXJ0WCArIHJvd1csIHkgKyBjZWxsSCAqIDAuNSk7XG4gICAgICAgIGcubGluZVRvKHN0YXJ0WCArIHJvd1cgKyAxMiAqIHRoaXMubG9vbVNjYWxlLCB5IC0gY2VsbEggKiAwLjYpO1xuICAgICAgICBnLnN0cm9rZVBhdGgoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBDcmlzcCBnb2xkIGJvcmRlciBvbiBjb21wbGV0ZWQgc3VjY2VzcyB0YXBlc3RyeVxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdjb21wbGV0ZV9zdWNjZXNzJykge1xuICAgICAgZy5saW5lU3R5bGUoTWF0aC5tYXgoMiwgMyAqIHRoaXMubG9vbVNjYWxlKSwgY1RyaW0sIDAuOTUpO1xuICAgICAgZy5zdHJva2VSZWN0KHRoaXMuYmVkWCArIDEsIHRoaXMuYmVkWSArIDEsIHRoaXMuYmVkVyAtIDIsIHRoaXMuYmVkSCAtIDIpO1xuICAgIH1cblxuICAgIC8vIFN1cHByZXNzIHVudXNlZCB2YXJpYWJsZSB3YXJuaW5nIGZvciBiYXNlQ2VsbFdcbiAgICB2b2lkIGJhc2VDZWxsVztcbiAgfVxuXG4gIHByaXZhdGUgc2FtcGxlTW90aWZDb2xvcihcbiAgICByOiBudW1iZXIsXG4gICAgYzogbnVtYmVyLFxuICAgIHJvd3M6IG51bWJlcixcbiAgICBjb2xzOiBudW1iZXIsXG4gICAgcHJpbWFyeTogbnVtYmVyLFxuICAgIHNlY29uZGFyeTogbnVtYmVyLFxuICAgIGFjY2VudDogbnVtYmVyLFxuICAgIHRyaW06IG51bWJlclxuICApOiBudW1iZXIge1xuICAgIC8vIEJvcmRlciB0cmltXG4gICAgaWYgKHIgPT09IDAgfHwgciA9PT0gcm93cyAtIDEgfHwgYyA9PT0gMCB8fCBjID09PSBjb2xzIC0gMSkgcmV0dXJuIHRyaW07XG4gICAgaWYgKHIgPT09IDEgfHwgciA9PT0gcm93cyAtIDIgfHwgYyA9PT0gMSB8fCBjID09PSBjb2xzIC0gMikgcmV0dXJuIGFjY2VudDtcblxuICAgIGNvbnN0IGNyID0gKHJvd3MgLSAxKSAqIDAuNTtcbiAgICBjb25zdCBjYyA9IChjb2xzIC0gMSkgKiAwLjU7XG4gICAgY29uc3QgZHIgPSBNYXRoLmFicyhyIC0gY3IpO1xuICAgIGNvbnN0IGRjID0gTWF0aC5hYnMoYyAtIGNjKTtcblxuICAgIHN3aXRjaCAodGhpcy5hY3RpdmVNb3RpZikge1xuICAgICAgY2FzZSAnZGlhbW9uZCc6IHtcbiAgICAgICAgY29uc3QgZCA9IGRyIC8gKHJvd3MgKiAwLjM2KSArIGRjIC8gKGNvbHMgKiAwLjM2KTtcbiAgICAgICAgaWYgKGQgPCAwLjQyKSByZXR1cm4gdHJpbTtcbiAgICAgICAgaWYgKGQgPCAwLjc4KSByZXR1cm4gc2Vjb25kYXJ5O1xuICAgICAgICBpZiAoZCA8IDEuMDUpIHJldHVybiBhY2NlbnQ7XG4gICAgICAgIHJldHVybiBwcmltYXJ5O1xuICAgICAgfVxuICAgICAgY2FzZSAnY2hldnJvbic6IHtcbiAgICAgICAgY29uc3QgYmFuZCA9IE1hdGguZmxvb3IoKHIgKyBkYykgLyAyLjIpICUgMztcbiAgICAgICAgcmV0dXJuIGJhbmQgPT09IDAgPyBzZWNvbmRhcnkgOiBiYW5kID09PSAxID8gcHJpbWFyeSA6IGFjY2VudDtcbiAgICAgIH1cbiAgICAgIGNhc2UgJ21lZGFsbGlvbic6IHtcbiAgICAgICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZHIgLyAxLjE1LCBkYyk7XG4gICAgICAgIGlmIChkaXN0IDwgMi4yKSByZXR1cm4gdHJpbTtcbiAgICAgICAgaWYgKGRpc3QgPCA0LjQpIHJldHVybiBzZWNvbmRhcnk7XG4gICAgICAgIGlmIChkaXN0IDwgNi4yKSByZXR1cm4gYWNjZW50O1xuICAgICAgICByZXR1cm4gcHJpbWFyeTtcbiAgICAgIH1cbiAgICAgIGNhc2UgJ2xhdHRpY2UnOiB7XG4gICAgICAgIGlmICgociArIGMpICUgNCA9PT0gMCB8fCAociAtIGMgKyAyNCkgJSA0ID09PSAwKSByZXR1cm4gc2Vjb25kYXJ5O1xuICAgICAgICBpZiAoKHIgKyBjKSAlIDIgPT09IDApIHJldHVybiBwcmltYXJ5O1xuICAgICAgICByZXR1cm4gYWNjZW50O1xuICAgICAgfVxuICAgICAgY2FzZSAnc3RyaXBlcyc6IHtcbiAgICAgICAgY29uc3QgYiA9IHIgJSA1O1xuICAgICAgICBpZiAoYiA9PT0gMCkgcmV0dXJuIHRyaW07XG4gICAgICAgIGlmIChiID09PSAyKSByZXR1cm4gc2Vjb25kYXJ5O1xuICAgICAgICBpZiAoYiA9PT0gMykgcmV0dXJuIGFjY2VudDtcbiAgICAgICAgcmV0dXJuIHByaW1hcnk7XG4gICAgICB9XG4gICAgICBjYXNlICdzdGFyJzoge1xuICAgICAgICBjb25zdCBjcm9zcyA9IGRyIDwgMS41IHx8IGRjIDwgMS41IHx8IE1hdGguYWJzKGRyIC0gZGMpIDwgMS4zO1xuICAgICAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChkciwgZGMpO1xuICAgICAgICBpZiAoZGlzdCA8IDIuMSkgcmV0dXJuIHRyaW07XG4gICAgICAgIGlmIChjcm9zcyAmJiBkaXN0IDwgNy4yKSByZXR1cm4gc2Vjb25kYXJ5O1xuICAgICAgICBpZiAoZGlzdCA8IDguNCkgcmV0dXJuIGFjY2VudDtcbiAgICAgICAgcmV0dXJuIHByaW1hcnk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RngoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuZnhHcmFwaGljcztcbiAgICBnLmNsZWFyKCk7XG5cbiAgICAvLyBBbWJpZW50IGR1c3QgbW90ZXNcbiAgICBmb3IgKGNvbnN0IGQgb2YgdGhpcy5kdXN0KSB7XG4gICAgICBnLmZpbGxTdHlsZSgweGY3ZTRiYSwgZC5hbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUoZC54LCBkLnksIGQucmFkaXVzKTtcbiAgICB9XG5cbiAgICAvLyBBY3RpdmUgd2VhdmUvY2VsZWJyYXRpb24vcmVjeWNsZSBzcGFya3NcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5zcGFya3MpIHtcbiAgICAgIGNvbnN0IGFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHAubGlmZSAvIHAubWF4TGlmZSk7XG4gICAgICBnLmZpbGxTdHlsZShwLmNvbG9yLCBhbHBoYSk7XG4gICAgICBnLmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqICgwLjQgKyAwLjYgKiBhbHBoYSkpO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCB7IExvb21PcmRlciwgVGlsZVNwZWMgfSBmcm9tICcuL3R5cGVzJztcblxudHlwZSBUb2tlbiA9XG4gIHwgeyB0eXBlOiAnbnVtJzsgdmFsOiBudW1iZXIgfVxuICB8IHsgdHlwZTogJ3Zhcic7IG5hbWU6IHN0cmluZyB9XG4gIHwgeyB0eXBlOiAnb3AnOyBvcDogJysnIHwgJy0nIHwgJyonIHwgJy8nIH1cbiAgfCB7IHR5cGU6ICdscGFyZW4nIH1cbiAgfCB7IHR5cGU6ICdycGFyZW4nIH07XG5cbmV4cG9ydCBpbnRlcmZhY2UgUGFyc2VSZXN1bHQge1xuICBvazogYm9vbGVhbjtcbiAgZXJyb3I/OiBzdHJpbmc7XG4gIGhhc1ZhcmlhYmxlOiBib29sZWFuO1xuICBldmFsdWF0ZT86ICh2YXJWYWw6IG51bWJlcikgPT4gbnVtYmVyO1xufVxuXG5mdW5jdGlvbiBub3JtYWxpemVPcCh2OiBzdHJpbmcpOiAnKycgfCAnLScgfCAnKicgfCAnLycgfCBudWxsIHtcbiAgaWYgKHYgPT09ICcrJykgcmV0dXJuICcrJztcbiAgaWYgKHYgPT09ICctJyB8fCB2ID09PSAnXHUyMjEyJykgcmV0dXJuICctJztcbiAgaWYgKHYgPT09ICcqJyB8fCB2ID09PSAnXHUwMEQ3JyB8fCB2ID09PSAnXHUwMEI3JykgcmV0dXJuICcqJztcbiAgaWYgKHYgPT09ICcvJyB8fCB2ID09PSAnXHUwMEY3JykgcmV0dXJuICcvJztcbiAgcmV0dXJuIG51bGw7XG59XG5cbmZ1bmN0aW9uIHRva2VuaXplKHRpbGVzOiBUaWxlU3BlY1tdKTogVG9rZW5bXSB8IG51bGwge1xuICBjb25zdCByYXc6IFRva2VuW10gPSBbXTtcbiAgZm9yIChjb25zdCB0IG9mIHRpbGVzKSB7XG4gICAgaWYgKHQua2luZCA9PT0gJ251bScpIHtcbiAgICAgIGNvbnN0IG4gPSBOdW1iZXIodC52YWx1ZSk7XG4gICAgICBpZiAoIU51bWJlci5pc0Zpbml0ZShuKSkgcmV0dXJuIG51bGw7XG4gICAgICByYXcucHVzaCh7IHR5cGU6ICdudW0nLCB2YWw6IG4gfSk7XG4gICAgfSBlbHNlIGlmICh0LmtpbmQgPT09ICd2YXInKSB7XG4gICAgICByYXcucHVzaCh7IHR5cGU6ICd2YXInLCBuYW1lOiB0LnZhbHVlIH0pO1xuICAgIH0gZWxzZSBpZiAodC5raW5kID09PSAncGFyZW4nKSB7XG4gICAgICBpZiAodC52YWx1ZSA9PT0gJygnKSByYXcucHVzaCh7IHR5cGU6ICdscGFyZW4nIH0pO1xuICAgICAgZWxzZSBpZiAodC52YWx1ZSA9PT0gJyknKSByYXcucHVzaCh7IHR5cGU6ICdycGFyZW4nIH0pO1xuICAgICAgZWxzZSByZXR1cm4gbnVsbDtcbiAgICB9IGVsc2UgaWYgKHQua2luZCA9PT0gJ29wJykge1xuICAgICAgY29uc3Qgb3AgPSBub3JtYWxpemVPcCh0LnZhbHVlKTtcbiAgICAgIGlmICghb3ApIHJldHVybiBudWxsO1xuICAgICAgcmF3LnB1c2goeyB0eXBlOiAnb3AnLCBvcCB9KTtcbiAgICB9XG4gIH1cblxuICAvLyBJbnNlcnQgaW1wbGljaXQgbXVsdGlwbGljYXRpb24gZm9yIGludHVpdGl2ZSBhbGdlYnJhaWMgbm90YXRpb24gbGlrZSBcIjIgd1wiLCBcIjIgKCB4ICsgNCApXCIsIFwiKCB4ICsgMSApIDNcIlxuICBjb25zdCBvdXQ6IFRva2VuW10gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCByYXcubGVuZ3RoOyBpKyspIHtcbiAgICBjb25zdCBjdXJyID0gcmF3W2ldO1xuICAgIGlmIChvdXQubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgcHJldiA9IG91dFtvdXQubGVuZ3RoIC0gMV07XG4gICAgICBjb25zdCBwcmV2SXNWYWx1ZSA9XG4gICAgICAgIHByZXYudHlwZSA9PT0gJ251bScgfHwgcHJldi50eXBlID09PSAndmFyJyB8fCBwcmV2LnR5cGUgPT09ICdycGFyZW4nO1xuICAgICAgY29uc3QgY3VyclN0YXJ0c1ZhbHVlID1cbiAgICAgICAgY3Vyci50eXBlID09PSAndmFyJyB8fCBjdXJyLnR5cGUgPT09ICdscGFyZW4nIHx8IChjdXJyLnR5cGUgPT09ICdudW0nICYmIHByZXYudHlwZSAhPT0gJ251bScpO1xuICAgICAgaWYgKHByZXZJc1ZhbHVlICYmIGN1cnJTdGFydHNWYWx1ZSkge1xuICAgICAgICBvdXQucHVzaCh7IHR5cGU6ICdvcCcsIG9wOiAnKicgfSk7XG4gICAgICB9XG4gICAgfVxuICAgIG91dC5wdXNoKGN1cnIpO1xuICB9XG4gIHJldHVybiBvdXQ7XG59XG5cbnR5cGUgRXhwckZuID0gKHY6IG51bWJlcikgPT4gbnVtYmVyO1xuXG5leHBvcnQgZnVuY3Rpb24gcGFyc2VCbHVlcHJpbnQodGlsZXM6IFRpbGVTcGVjW10pOiBQYXJzZVJlc3VsdCB7XG4gIGlmICh0aWxlcy5sZW5ndGggPT09IDApIHtcbiAgICByZXR1cm4geyBvazogZmFsc2UsIGVycm9yOiAnQWRkIHRpbGVzIHRvIHRoZSBibHVlcHJpbnQgc3RyaXAuJywgaGFzVmFyaWFibGU6IGZhbHNlIH07XG4gIH1cblxuICBjb25zdCB0b2tlbnMgPSB0b2tlbml6ZSh0aWxlcyk7XG4gIGlmICghdG9rZW5zKSB7XG4gICAgcmV0dXJuIHsgb2s6IGZhbHNlLCBlcnJvcjogJ1VucmVjb2duaXplZCB0aWxlIGluIGJsdWVwcmludC4nLCBoYXNWYXJpYWJsZTogZmFsc2UgfTtcbiAgfVxuXG4gIGNvbnN0IGhhc1ZhcmlhYmxlID0gdG9rZW5zLnNvbWUoKHRrKSA9PiB0ay50eXBlID09PSAndmFyJyk7XG4gIGxldCBwb3MgPSAwO1xuXG4gIGZ1bmN0aW9uIHBlZWsoKTogVG9rZW4gfCB1bmRlZmluZWQge1xuICAgIHJldHVybiB0b2tlbnMhW3Bvc107XG4gIH1cblxuICBmdW5jdGlvbiBjb25zdW1lKCk6IFRva2VuIHtcbiAgICByZXR1cm4gdG9rZW5zIVtwb3MrK107XG4gIH1cblxuICBmdW5jdGlvbiBwYXJzZUFkZFN1YigpOiBFeHByRm4ge1xuICAgIGxldCBsZWZ0ID0gcGFyc2VNdWxEaXYoKTtcbiAgICB3aGlsZSAodHJ1ZSkge1xuICAgICAgY29uc3QgdGsgPSBwZWVrKCk7XG4gICAgICBpZiAodGsgJiYgdGsudHlwZSA9PT0gJ29wJyAmJiAodGsub3AgPT09ICcrJyB8fCB0ay5vcCA9PT0gJy0nKSkge1xuICAgICAgICBjb25zdW1lKCk7XG4gICAgICAgIGNvbnN0IHJpZ2h0ID0gcGFyc2VNdWxEaXYoKTtcbiAgICAgICAgY29uc3QgbCA9IGxlZnQ7XG4gICAgICAgIGNvbnN0IG9wID0gdGsub3A7XG4gICAgICAgIGxlZnQgPSBvcCA9PT0gJysnID8gKHYpID0+IGwodikgKyByaWdodCh2KSA6ICh2KSA9PiBsKHYpIC0gcmlnaHQodik7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIGxlZnQ7XG4gIH1cblxuICBmdW5jdGlvbiBwYXJzZU11bERpdigpOiBFeHByRm4ge1xuICAgIGxldCBsZWZ0ID0gcGFyc2VVbmFyeSgpO1xuICAgIHdoaWxlICh0cnVlKSB7XG4gICAgICBjb25zdCB0ayA9IHBlZWsoKTtcbiAgICAgIGlmICh0ayAmJiB0ay50eXBlID09PSAnb3AnICYmICh0ay5vcCA9PT0gJyonIHx8IHRrLm9wID09PSAnLycpKSB7XG4gICAgICAgIGNvbnN1bWUoKTtcbiAgICAgICAgY29uc3QgcmlnaHQgPSBwYXJzZVVuYXJ5KCk7XG4gICAgICAgIGNvbnN0IGwgPSBsZWZ0O1xuICAgICAgICBjb25zdCBvcCA9IHRrLm9wO1xuICAgICAgICBsZWZ0ID1cbiAgICAgICAgICBvcCA9PT0gJyonXG4gICAgICAgICAgICA/ICh2KSA9PiBsKHYpICogcmlnaHQodilcbiAgICAgICAgICAgIDogKHYpID0+IHtcbiAgICAgICAgICAgICAgICBjb25zdCBkZW5vbSA9IHJpZ2h0KHYpO1xuICAgICAgICAgICAgICAgIHJldHVybiBkZW5vbSA9PT0gMCA/IE5hTiA6IGwodikgLyBkZW5vbTtcbiAgICAgICAgICAgICAgfTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGJyZWFrO1xuICAgICAgfVxuICAgIH1cbiAgICByZXR1cm4gbGVmdDtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBhcnNlVW5hcnkoKTogRXhwckZuIHtcbiAgICBjb25zdCB0ayA9IHBlZWsoKTtcbiAgICBpZiAodGsgJiYgdGsudHlwZSA9PT0gJ29wJyAmJiB0ay5vcCA9PT0gJy0nKSB7XG4gICAgICBjb25zdW1lKCk7XG4gICAgICBjb25zdCBpbm5lciA9IHBhcnNlVW5hcnkoKTtcbiAgICAgIHJldHVybiAodikgPT4gLWlubmVyKHYpO1xuICAgIH1cbiAgICByZXR1cm4gcGFyc2VQcmltYXJ5KCk7XG4gIH1cblxuICBmdW5jdGlvbiBwYXJzZVByaW1hcnkoKTogRXhwckZuIHtcbiAgICBjb25zdCB0ayA9IHBlZWsoKTtcbiAgICBpZiAoIXRrKSB7XG4gICAgICB0aHJvdyBuZXcgRXJyb3IoJ0V4cHJlc3Npb24gZW5kcyB1bmV4cGVjdGVkbHkuJyk7XG4gICAgfVxuICAgIGlmICh0ay50eXBlID09PSAnbnVtJykge1xuICAgICAgY29uc3VtZSgpO1xuICAgICAgcmV0dXJuICgpID0+IHRrLnZhbDtcbiAgICB9XG4gICAgaWYgKHRrLnR5cGUgPT09ICd2YXInKSB7XG4gICAgICBjb25zdW1lKCk7XG4gICAgICByZXR1cm4gKHYpID0+IHY7XG4gICAgfVxuICAgIGlmICh0ay50eXBlID09PSAnbHBhcmVuJykge1xuICAgICAgY29uc3VtZSgpO1xuICAgICAgY29uc3QgaW5uZXIgPSBwYXJzZUFkZFN1YigpO1xuICAgICAgY29uc3QgbmV4dCA9IHBlZWsoKTtcbiAgICAgIGlmICghbmV4dCB8fCBuZXh0LnR5cGUgIT09ICdycGFyZW4nKSB7XG4gICAgICAgIHRocm93IG5ldyBFcnJvcignTWlzc2luZyBjbG9zaW5nIHBhcmVudGhlc2lzIFwiKVwiLicpO1xuICAgICAgfVxuICAgICAgY29uc3VtZSgpO1xuICAgICAgcmV0dXJuIGlubmVyO1xuICAgIH1cbiAgICB0aHJvdyBuZXcgRXJyb3IoJ1VuZXhwZWN0ZWQgb3BlcmF0b3IgcGxhY2VtZW50LicpO1xuICB9XG5cbiAgdHJ5IHtcbiAgICBjb25zdCBmbiA9IHBhcnNlQWRkU3ViKCk7XG4gICAgaWYgKHBvcyA8IHRva2Vucy5sZW5ndGgpIHtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgZXJyb3I6ICdFeHRyYSB0aWxlIG9yIHVubWF0Y2hlZCBwYXJlbnRoZXNpcyBhdCB0aGUgZW5kLicsXG4gICAgICAgIGhhc1ZhcmlhYmxlLFxuICAgICAgfTtcbiAgICB9XG4gICAgcmV0dXJuIHsgb2s6IHRydWUsIGhhc1ZhcmlhYmxlLCBldmFsdWF0ZTogZm4gfTtcbiAgfSBjYXRjaCAoZXJyKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG9rOiBmYWxzZSxcbiAgICAgIGVycm9yOiBlcnIgaW5zdGFuY2VvZiBFcnJvciA/IGVyci5tZXNzYWdlIDogJ0ludmFsaWQgZXhwcmVzc2lvbi4nLFxuICAgICAgaGFzVmFyaWFibGUsXG4gICAgfTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0Qmx1ZXByaW50KHRpbGVzOiBUaWxlU3BlY1tdLCBzdWJzdGl0dXRlZFZhbHVlPzogbnVtYmVyKTogc3RyaW5nIHtcbiAgaWYgKHRpbGVzLmxlbmd0aCA9PT0gMCkgcmV0dXJuICcnO1xuICByZXR1cm4gdGlsZXNcbiAgICAubWFwKCh0KSA9PiB7XG4gICAgICBpZiAodC5raW5kID09PSAndmFyJyAmJiBzdWJzdGl0dXRlZFZhbHVlICE9PSB1bmRlZmluZWQpIHtcbiAgICAgICAgcmV0dXJuIGBbJHtzdWJzdGl0dXRlZFZhbHVlfV1gO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHQubGFiZWw7XG4gICAgfSlcbiAgICAuam9pbignICcpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYXJlRXhwcmVzc2lvbnNFcXVpdmFsZW50KGZuQTogRXhwckZuLCBmbkI6IEV4cHJGbik6IGJvb2xlYW4ge1xuICBjb25zdCBwcm9iZXMgPSBbMSwgMi41LCA0LjcsIDksIDEzLjNdO1xuICBmb3IgKGNvbnN0IHggb2YgcHJvYmVzKSB7XG4gICAgY29uc3QgYSA9IGZuQSh4KTtcbiAgICBjb25zdCBiID0gZm5CKHgpO1xuICAgIGlmICghTnVtYmVyLmlzRmluaXRlKGEpIHx8ICFOdW1iZXIuaXNGaW5pdGUoYikpIHJldHVybiBmYWxzZTtcbiAgICBpZiAoTWF0aC5hYnMoYSAtIGIpID4gMWUtNikgcmV0dXJuIGZhbHNlO1xuICB9XG4gIHJldHVybiB0cnVlO1xufVxuXG5leHBvcnQgaW50ZXJmYWNlIExvb21FdmFsdWF0aW9uUmVzdWx0IHtcbiAgc3VjY2VzczogYm9vbGVhbjtcbiAgZXhwcmVzc2lvbkNvcnJlY3Q6IGJvb2xlYW47XG4gIHZhbHVlQ29ycmVjdDogYm9vbGVhbjtcbiAgZmFpbFN0eWxlOiAnaW52ZXJ0ZWQnIHwgJ3RhbmdsZWQnIHwgJ3Nob3J0JztcbiAgdGl0bGU6IHN0cmluZztcbiAgbWVzc2FnZTogc3RyaW5nO1xuICBwbGF5ZXJFdmFsPzogbnVtYmVyO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2hlY2tMb29tU3VibWlzc2lvbihcbiAgb3JkZXI6IExvb21PcmRlcixcbiAgdGlsZXM6IFRpbGVTcGVjW10sXG4gIHBsdWdnZWQ6IGJvb2xlYW4sXG4gIHN1Ym1pdHRlZEFuc3dlcjogbnVtYmVyXG4pOiBMb29tRXZhbHVhdGlvblJlc3VsdCB7XG4gIGNvbnN0IHBhcnNlZCA9IHBhcnNlQmx1ZXByaW50KHRpbGVzKTtcbiAgaWYgKCFwYXJzZWQub2sgfHwgIXBhcnNlZC5ldmFsdWF0ZSkge1xuICAgIHJldHVybiB7XG4gICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgIGV4cHJlc3Npb25Db3JyZWN0OiBmYWxzZSxcbiAgICAgIHZhbHVlQ29ycmVjdDogZmFsc2UsXG4gICAgICBmYWlsU3R5bGU6ICd0YW5nbGVkJyxcbiAgICAgIHRpdGxlOiAnQmx1ZXByaW50IEphbW1lZCEnLFxuICAgICAgbWVzc2FnZTogcGFyc2VkLmVycm9yIHx8ICdUaGUgYmx1ZXByaW50IHN0cmlwIGNvdWxkIG5vdCBiZSByZWFkIGJ5IHRoZSBsb29tLicsXG4gICAgfTtcbiAgfVxuXG4gIGlmICghcGFyc2VkLmhhc1ZhcmlhYmxlKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgZXhwcmVzc2lvbkNvcnJlY3Q6IGZhbHNlLFxuICAgICAgdmFsdWVDb3JyZWN0OiBmYWxzZSxcbiAgICAgIGZhaWxTdHlsZTogJ3Nob3J0JyxcbiAgICAgIHRpdGxlOiAnTWlzc2luZyBWYXJpYWJsZSBUaWxlJyxcbiAgICAgIG1lc3NhZ2U6IGBJbmNsdWRlIHRoZSB2YXJpYWJsZSB0aWxlIFwiJHtvcmRlci52YXJpYWJsZX1cIiBpbiB5b3VyIGJsdWVwcmludCBleHByZXNzaW9uLmAsXG4gICAgfTtcbiAgfVxuXG4gIGlmICghcGx1Z2dlZCkge1xuICAgIHJldHVybiB7XG4gICAgICBzdWNjZXNzOiBmYWxzZSxcbiAgICAgIGV4cHJlc3Npb25Db3JyZWN0OiBmYWxzZSxcbiAgICAgIHZhbHVlQ29ycmVjdDogZmFsc2UsXG4gICAgICBmYWlsU3R5bGU6ICdzaG9ydCcsXG4gICAgICB0aXRsZTogJ1ZhcmlhYmxlIE5vdCBTdWJzdGl0dXRlZCcsXG4gICAgICBtZXNzYWdlOiBgUGx1ZyAke29yZGVyLnZhcmlhYmxlfSA9ICR7b3JkZXIudmFyVmFsdWV9IGludG8gdGhlIHZhcmlhYmxlIHNsb3QgYmVmb3JlIHdlYXZpbmcuYCxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgZXhwck1hdGNoZXMgPSBhcmVFeHByZXNzaW9uc0VxdWl2YWxlbnQocGFyc2VkLmV2YWx1YXRlLCBvcmRlci5leHBlY3RlZEZuKTtcbiAgY29uc3QgcGxheWVyRXhwclZhbHVlID0gcGFyc2VkLmV2YWx1YXRlKG9yZGVyLnZhclZhbHVlKTtcbiAgY29uc3QgdmFsdWVNYXRjaGVzVGFyZ2V0ID1cbiAgICBOdW1iZXIuaXNGaW5pdGUoc3VibWl0dGVkQW5zd2VyKSAmJiBNYXRoLmFicyhzdWJtaXR0ZWRBbnN3ZXIgLSBvcmRlci50YXJnZXRWYWx1ZSkgPCAxZS02O1xuXG4gIGlmIChleHByTWF0Y2hlcyAmJiB2YWx1ZU1hdGNoZXNUYXJnZXQpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc3VjY2VzczogdHJ1ZSxcbiAgICAgIGV4cHJlc3Npb25Db3JyZWN0OiB0cnVlLFxuICAgICAgdmFsdWVDb3JyZWN0OiB0cnVlLFxuICAgICAgZmFpbFN0eWxlOiAnc2hvcnQnLFxuICAgICAgdGl0bGU6ICdNYXN0ZXJwaWVjZSBXb3ZlbiEnLFxuICAgICAgbWVzc2FnZTogYEV4YWN0IG1hdGNoOiAke29yZGVyLmNhbm9uaWNhbEV4cHJ9ID0gJHtvcmRlci50YXJnZXRWYWx1ZX0gd2hlbiAke29yZGVyLnZhcmlhYmxlfSA9ICR7b3JkZXIudmFyVmFsdWV9LmAsXG4gICAgICBwbGF5ZXJFdmFsOiBwbGF5ZXJFeHByVmFsdWUsXG4gICAgfTtcbiAgfVxuXG4gIC8vIEV4cHJlc3Npb24gcmlnaHQsIGFyaXRobWV0aWMgd3JvbmdcbiAgaWYgKGV4cHJNYXRjaGVzICYmICF2YWx1ZU1hdGNoZXNUYXJnZXQpIHtcbiAgICByZXR1cm4ge1xuICAgICAgc3VjY2VzczogZmFsc2UsXG4gICAgICBleHByZXNzaW9uQ29ycmVjdDogdHJ1ZSxcbiAgICAgIHZhbHVlQ29ycmVjdDogZmFsc2UsXG4gICAgICBmYWlsU3R5bGU6ICdzaG9ydCcsXG4gICAgICB0aXRsZTogJ01pcy1TaXplZCBUYXBlc3RyeSEnLFxuICAgICAgbWVzc2FnZTogYFlvdXIgYmx1ZXByaW50IGV4cHJlc3Npb24gaXMgcmlnaHQsIGJ1dCBjaGVjayB5b3VyIGFyaXRobWV0aWMgd2hlbiAke29yZGVyLnZhcmlhYmxlfSA9ICR7b3JkZXIudmFyVmFsdWV9LiBZb3UgZW50ZXJlZCAke3N1Ym1pdHRlZEFuc3dlcn0uYCxcbiAgICAgIHBsYXllckV2YWw6IHBsYXllckV4cHJWYWx1ZSxcbiAgICB9O1xuICB9XG5cbiAgLy8gQ2hlY2sgZm9yIGtub3duIGludmVydGVkIC8gcGFyZW50aGVzZXMgdHJhcFxuICBpZiAob3JkZXIuaW52ZXJ0ZWRUcmFwRm4gJiYgYXJlRXhwcmVzc2lvbnNFcXVpdmFsZW50KHBhcnNlZC5ldmFsdWF0ZSwgb3JkZXIuaW52ZXJ0ZWRUcmFwRm4pKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgICAgZXhwcmVzc2lvbkNvcnJlY3Q6IGZhbHNlLFxuICAgICAgdmFsdWVDb3JyZWN0OiBmYWxzZSxcbiAgICAgIGZhaWxTdHlsZTogJ2ludmVydGVkJyxcbiAgICAgIHRpdGxlOiAnSW52ZXJ0ZWQgUGF0dGVybiBXb3ZlbiEnLFxuICAgICAgbWVzc2FnZTpcbiAgICAgICAgb3JkZXIudHJhcEhpbnQgfHxcbiAgICAgICAgJ1RoZSBvcmRlciBvZiBvcGVyYXRpb25zIG9yIHN1YnRyYWN0aW9uIHdhcyByZXZlcnNlZCwgd2VhdmluZyBhIGxvcHNpZGVkIHRhcGVzdHJ5IScsXG4gICAgICBwbGF5ZXJFdmFsOiBwbGF5ZXJFeHByVmFsdWUsXG4gICAgfTtcbiAgfVxuXG4gIC8vIEdlbmVyaWMgZXhwcmVzc2lvbiBtaXNtYXRjaFxuICByZXR1cm4ge1xuICAgIHN1Y2Nlc3M6IGZhbHNlLFxuICAgIGV4cHJlc3Npb25Db3JyZWN0OiBmYWxzZSxcbiAgICB2YWx1ZUNvcnJlY3Q6IGZhbHNlLFxuICAgIGZhaWxTdHlsZTogJ3RhbmdsZWQnLFxuICAgIHRpdGxlOiAnTG9vbSBDaGVjayBGYWlsZWQhJyxcbiAgICBtZXNzYWdlOiBgVGhhdCBibHVlcHJpbnQgZ2l2ZXMgJHtNYXRoLnJvdW5kKHBsYXllckV4cHJWYWx1ZSAqIDEwMCkgLyAxMDB9IGZvciAke29yZGVyLnZhcmlhYmxlfSA9ICR7b3JkZXIudmFyVmFsdWV9LCB3aGljaCBkb2Vzbid0IG1hdGNoIHRoZSBjdXN0b21lcidzIHBocmFzZS4gJHtvcmRlci5oaW50fWAsXG4gICAgcGxheWVyRXZhbDogcGxheWVyRXhwclZhbHVlLFxuICB9O1xufVxuIiwgImltcG9ydCB7IExvb21PcmRlciwgVGFwZXN0cnlNb3RpZiwgVGFwZXN0cnlQYWxldHRlLCBUaWxlS2luZCwgVGlsZVNwZWMgfSBmcm9tICcuL3R5cGVzJztcblxuZnVuY3Rpb24gbWFrZVRpbGVzKHNwZWNzOiBBcnJheTxbc3RyaW5nLCBUaWxlS2luZF0+KTogVGlsZVNwZWNbXSB7XG4gIHJldHVybiBzcGVjcy5tYXAoKFt2YWwsIGtpbmRdLCBpZHgpID0+ICh7XG4gICAgaWQ6IGB0XyR7aWR4fV8ke3ZhbH1gLFxuICAgIGxhYmVsOiB2YWwsXG4gICAgdmFsdWU6IHZhbCxcbiAgICBraW5kLFxuICB9KSk7XG59XG5cbmNvbnN0IFBBTEVUVEVTOiBUYXBlc3RyeVBhbGV0dGVbXSA9IFtcbiAgeyBwcmltYXJ5OiAnI2E4M2MyYicsIHNlY29uZGFyeTogJyNlNGIzNGMnLCBhY2NlbnQ6ICcjMjg0NTZjJywgdHJpbTogJyNmNGQ5OGMnIH0sXG4gIHsgcHJpbWFyeTogJyMyNjQ2NmQnLCBzZWNvbmRhcnk6ICcjZDk5ZTNiJywgYWNjZW50OiAnIzllM2UyZicsIHRyaW06ICcjZjJkODk0JyB9LFxuICB7IHByaW1hcnk6ICcjMmQ2MzRhJywgc2Vjb25kYXJ5OiAnI2UzYjU1NCcsIGFjY2VudDogJyM4ZjNiMmUnLCB0cmltOiAnI2YwZGM5ZScgfSxcbiAgeyBwcmltYXJ5OiAnIzdhMzU0OCcsIHNlY29uZGFyeTogJyNlMmI5NjMnLCBhY2NlbnQ6ICcjMmU1YzU1JywgdHJpbTogJyNmNWRmOWMnIH0sXG4gIHsgcHJpbWFyeTogJyMzZDRjN2EnLCBzZWNvbmRhcnk6ICcjZDk3YTQxJywgYWNjZW50OiAnI2U4YzQ2OCcsIHRyaW06ICcjZjdlMWEwJyB9LFxuICB7IHByaW1hcnk6ICcjOGM0ZTI3Jywgc2Vjb25kYXJ5OiAnIzM1NjY1NycsIGFjY2VudDogJyNlM2IzNDknLCB0cmltOiAnI2Y0ZDc4YicgfSxcbl07XG5cbmNvbnN0IE1PVElGUzogVGFwZXN0cnlNb3RpZltdID0gW1xuICAnZGlhbW9uZCcsXG4gICdjaGV2cm9uJyxcbiAgJ21lZGFsbGlvbicsXG4gICdsYXR0aWNlJyxcbiAgJ3N0cmlwZXMnLFxuICAnc3RhcicsXG5dO1xuXG5leHBvcnQgY29uc3QgQ1VSQVRFRF9PUkRFUlM6IExvb21PcmRlcltdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgY3VzdG9tZXI6ICdHdWlsZG1hc3RlciBDbGFyYScsXG4gICAgdGl0bGU6ICdDcmltc29uIFJ1bm5lcicsXG4gICAgcGhyYXNlOiAnMyBtb3JlIHRoYW4gdHdpY2UgdGhlIHdpZHRoIHcnLFxuICAgIHZhcmlhYmxlOiAndycsXG4gICAgdmFyVmFsdWU6IDQsXG4gICAgY2Fub25pY2FsRXhwcjogJzIgXHUwMEQ3IHcgKyAzJyxcbiAgICBleHBlY3RlZEZuOiAodykgPT4gMiAqIHcgKyAzLFxuICAgIHRhcmdldFZhbHVlOiAxMSxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsndycsICd2YXInXSxcbiAgICAgIFsnMicsICdudW0nXSxcbiAgICAgIFsnMycsICdudW0nXSxcbiAgICAgIFsnKycsICdvcCddLFxuICAgICAgWyctJywgJ29wJ10sXG4gICAgICBbJ1x1MDBENycsICdvcCddLFxuICAgIF0pLFxuICAgIGhpbnQ6ICdcIlR3aWNlIHRoZSB3aWR0aCB3XCIgaXMgMiBcdTAwRDcgdy4gXCIzIG1vcmUgdGhhblwiIG1lYW5zIGFkZCAzLicsXG4gICAgcGFsZXR0ZTogUEFMRVRURVNbMF0sXG4gICAgbW90aWY6ICdkaWFtb25kJyxcbiAgICByZXdhcmRDb2luczogNDAsXG4gICAgdGhyZWFkQ29zdDogMTAsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBjdXN0b21lcjogJ05hdmlnYXRvciBPd2VuJyxcbiAgICB0aXRsZTogJ0luZGlnbyBCYW5uZXInLFxuICAgIHBocmFzZTogJzUgbGVzcyB0aGFuIHRoZSBsZW5ndGggTCcsXG4gICAgdmFyaWFibGU6ICdMJyxcbiAgICB2YXJWYWx1ZTogMTIsXG4gICAgY2Fub25pY2FsRXhwcjogJ0wgLSA1JyxcbiAgICBleHBlY3RlZEZuOiAoTCkgPT4gTCAtIDUsXG4gICAgdGFyZ2V0VmFsdWU6IDcsXG4gICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICBbJ0wnLCAndmFyJ10sXG4gICAgICBbJzUnLCAnbnVtJ10sXG4gICAgICBbJysnLCAnb3AnXSxcbiAgICAgIFsnLScsICdvcCddLFxuICAgICAgWydcdTAwRDcnLCAnb3AnXSxcbiAgICBdKSxcbiAgICBpbnZlcnRlZFRyYXBGbjogKEwpID0+IDUgLSBMLFxuICAgIHRyYXBIaW50OlxuICAgICAgJ1dhdGNoIHN1YnRyYWN0aW9uIG9yZGVyISBcIjUgbGVzcyB0aGFuIExcIiBzdGFydHMgd2l0aCBMIGFuZCBzdWJ0cmFjdHMgNTogTCAtIDUgKG5vdCA1IC0gTCkuJyxcbiAgICBoaW50OiAnU3RhcnQgd2l0aCB0aGUgbGVuZ3RoIEwsIHRoZW4gdGFrZSBhd2F5IDUuJyxcbiAgICBwYWxldHRlOiBQQUxFVFRFU1sxXSxcbiAgICBtb3RpZjogJ2NoZXZyb24nLFxuICAgIHJld2FyZENvaW5zOiA0NSxcbiAgICB0aHJlYWRDb3N0OiAxMCxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIGN1c3RvbWVyOiAnQm90YW5pc3QgTWluYScsXG4gICAgdGl0bGU6ICdTYWdlIFNhc2gnLFxuICAgIHBocmFzZTogJzEwIG1pbnVzIDMgdGltZXMgeScsXG4gICAgdmFyaWFibGU6ICd5JyxcbiAgICB2YXJWYWx1ZTogMixcbiAgICBjYW5vbmljYWxFeHByOiAnMTAgLSAzIFx1MDBENyB5JyxcbiAgICBleHBlY3RlZEZuOiAoeSkgPT4gMTAgLSAzICogeSxcbiAgICB0YXJnZXRWYWx1ZTogNCxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsneScsICd2YXInXSxcbiAgICAgIFsnMTAnLCAnbnVtJ10sXG4gICAgICBbJzMnLCAnbnVtJ10sXG4gICAgICBbJysnLCAnb3AnXSxcbiAgICAgIFsnLScsICdvcCddLFxuICAgICAgWydcdTAwRDcnLCAnb3AnXSxcbiAgICBdKSxcbiAgICBpbnZlcnRlZFRyYXBGbjogKHkpID0+IDMgKiB5IC0gMTAsXG4gICAgdHJhcEhpbnQ6ICdcIjEwIG1pbnVzIDMgdGltZXMgeVwiIGtlZXBzIHRoZSBvcmRlcjogc3RhcnQgYXQgMTAsIHRoZW4gc3VidHJhY3QgMyBcdTAwRDcgeS4nLFxuICAgIGhpbnQ6ICdXcml0ZSAxMCBmaXJzdCwgdGhlbiBzdWJ0cmFjdCB0aGUgcHJvZHVjdCAzIFx1MDBENyB5LicsXG4gICAgcGFsZXR0ZTogUEFMRVRURVNbMl0sXG4gICAgbW90aWY6ICdzdHJpcGVzJyxcbiAgICByZXdhcmRDb2luczogNTAsXG4gICAgdGhyZWFkQ29zdDogMTIsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBjdXN0b21lcjogJ0Nsb2NrbWFrZXIgSHVnbycsXG4gICAgdGl0bGU6ICdPY2hyZSBNZWRhbGxpb24nLFxuICAgIHBocmFzZTogJ3R3aWNlIHRoZSBzdW0gb2YgeCBhbmQgNCcsXG4gICAgdmFyaWFibGU6ICd4JyxcbiAgICB2YXJWYWx1ZTogNSxcbiAgICBjYW5vbmljYWxFeHByOiAnMiBcdTAwRDcgKCB4ICsgNCApJyxcbiAgICBleHBlY3RlZEZuOiAoeCkgPT4gMiAqICh4ICsgNCksXG4gICAgdGFyZ2V0VmFsdWU6IDE4LFxuICAgIHRpbGVzOiBtYWtlVGlsZXMoW1xuICAgICAgWyd4JywgJ3ZhciddLFxuICAgICAgWycyJywgJ251bSddLFxuICAgICAgWyc0JywgJ251bSddLFxuICAgICAgWycrJywgJ29wJ10sXG4gICAgICBbJ1x1MDBENycsICdvcCddLFxuICAgICAgWycoJywgJ3BhcmVuJ10sXG4gICAgICBbJyknLCAncGFyZW4nXSxcbiAgICBdKSxcbiAgICBpbnZlcnRlZFRyYXBGbjogKHgpID0+IDIgKiB4ICsgNCxcbiAgICB0cmFwSGludDpcbiAgICAgICdVc2UgcGFyZW50aGVzZXMhIFwiVHdpY2UgdGhlIHN1bSBvZiB4IGFuZCA0XCIgbXVsdGlwbGllcyB0aGUgd2hvbGUgc3VtOiAyIFx1MDBENyAoIHggKyA0ICkuJyxcbiAgICBoaW50OiAnR3JvdXAgKCB4ICsgNCApIGluc2lkZSBwYXJlbnRoZXNlcyBzbyB0aGUgZW50aXJlIHN1bSBpcyBtdWx0aXBsaWVkIGJ5IDIuJyxcbiAgICBwYWxldHRlOiBQQUxFVFRFU1szXSxcbiAgICBtb3RpZjogJ21lZGFsbGlvbicsXG4gICAgcmV3YXJkQ29pbnM6IDU1LFxuICAgIHRocmVhZENvc3Q6IDEyLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgY3VzdG9tZXI6ICdBcmNoaXZpc3QgUGV0cmEnLFxuICAgIHRpdGxlOiAnU3RhcmxpZ2h0IEN1cnRhaW4nLFxuICAgIHBocmFzZTogJ2hhbGYgb2YgaGVpZ2h0IGggcGx1cyA2JyxcbiAgICB2YXJpYWJsZTogJ2gnLFxuICAgIHZhclZhbHVlOiA4LFxuICAgIGNhbm9uaWNhbEV4cHI6ICdoIFx1MDBGNyAyICsgNicsXG4gICAgZXhwZWN0ZWRGbjogKGgpID0+IGggLyAyICsgNixcbiAgICB0YXJnZXRWYWx1ZTogMTAsXG4gICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICBbJ2gnLCAndmFyJ10sXG4gICAgICBbJzInLCAnbnVtJ10sXG4gICAgICBbJzYnLCAnbnVtJ10sXG4gICAgICBbJysnLCAnb3AnXSxcbiAgICAgIFsnXHUwMEY3JywgJ29wJ10sXG4gICAgICBbJ1x1MDBENycsICdvcCddLFxuICAgIF0pLFxuICAgIGludmVydGVkVHJhcEZuOiAoaCkgPT4gMiAvIGggKyA2LFxuICAgIHRyYXBIaW50OiAnXCJIYWxmIG9mIGhcIiBtZWFucyBkaXZpZGUgaCBieSAyIChoIFx1MDBGNyAyKSwgbm90IDIgXHUwMEY3IGguJyxcbiAgICBoaW50OiAnRGl2aWRlIGhlaWdodCBoIGJ5IDIsIHRoZW4gYWRkIDYuJyxcbiAgICBwYWxldHRlOiBQQUxFVFRFU1s0XSxcbiAgICBtb3RpZjogJ3N0YXInLFxuICAgIHJld2FyZENvaW5zOiA1NSxcbiAgICB0aHJlYWRDb3N0OiAxMixcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIGN1c3RvbWVyOiAnVGFpbG9yIEJyYW0nLFxuICAgIHRpdGxlOiAnQW1iZXIgVGFwZXN0cnknLFxuICAgIHBocmFzZTogJzQgdGltZXMgdGhlIGJhbmQgYiwgZGVjcmVhc2VkIGJ5IDcnLFxuICAgIHZhcmlhYmxlOiAnYicsXG4gICAgdmFyVmFsdWU6IDUsXG4gICAgY2Fub25pY2FsRXhwcjogJzQgXHUwMEQ3IGIgLSA3JyxcbiAgICBleHBlY3RlZEZuOiAoYikgPT4gNCAqIGIgLSA3LFxuICAgIHRhcmdldFZhbHVlOiAxMyxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsnYicsICd2YXInXSxcbiAgICAgIFsnNCcsICdudW0nXSxcbiAgICAgIFsnNycsICdudW0nXSxcbiAgICAgIFsnKycsICdvcCddLFxuICAgICAgWyctJywgJ29wJ10sXG4gICAgICBbJ1x1MDBENycsICdvcCddLFxuICAgIF0pLFxuICAgIGludmVydGVkVHJhcEZuOiAoYikgPT4gNyAtIDQgKiBiLFxuICAgIHRyYXBIaW50OiAnXCJEZWNyZWFzZWQgYnkgN1wiIHN1YnRyYWN0cyA3IGZyb20gNCBcdTAwRDcgYi4nLFxuICAgIGhpbnQ6ICdNdWx0aXBseSA0IGFuZCBiIGZpcnN0LCB0aGVuIHN1YnRyYWN0IDcuJyxcbiAgICBwYWxldHRlOiBQQUxFVFRFU1s1XSxcbiAgICBtb3RpZjogJ2xhdHRpY2UnLFxuICAgIHJld2FyZENvaW5zOiA2MCxcbiAgICB0aHJlYWRDb3N0OiAxNCxcbiAgfSxcbiAge1xuICAgIGlkOiA3LFxuICAgIGN1c3RvbWVyOiAnQ2FwdGFpbiBSaGVhJyxcbiAgICB0aXRsZTogJ0hhcmJvciBQZW5uYW50JyxcbiAgICBwaHJhc2U6ICc4IHN1YnRyYWN0ZWQgZnJvbSAzIHRpbWVzIG4nLFxuICAgIHZhcmlhYmxlOiAnbicsXG4gICAgdmFyVmFsdWU6IDYsXG4gICAgY2Fub25pY2FsRXhwcjogJzMgXHUwMEQ3IG4gLSA4JyxcbiAgICBleHBlY3RlZEZuOiAobikgPT4gMyAqIG4gLSA4LFxuICAgIHRhcmdldFZhbHVlOiAxMCxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsnbicsICd2YXInXSxcbiAgICAgIFsnMycsICdudW0nXSxcbiAgICAgIFsnOCcsICdudW0nXSxcbiAgICAgIFsnLScsICdvcCddLFxuICAgICAgWycrJywgJ29wJ10sXG4gICAgICBbJ1x1MDBENycsICdvcCddLFxuICAgIF0pLFxuICAgIGludmVydGVkVHJhcEZuOiAobikgPT4gOCAtIDMgKiBuLFxuICAgIHRyYXBIaW50OlxuICAgICAgJ1wiOCBzdWJ0cmFjdGVkIGZyb20gMyB0aW1lcyBuXCIgcmV2ZXJzZXMgdGhlIHdvcmQgb3JkZXI6IHN0YXJ0IHdpdGggMyBcdTAwRDcgbiwgdGhlbiBzdWJ0cmFjdCA4IScsXG4gICAgaGludDogJ1doYXRldmVyIGNvbWVzIGFmdGVyIFwiZnJvbVwiIGdvZXMgZmlyc3Q6IDMgXHUwMEQ3IG4gLSA4LicsXG4gICAgcGFsZXR0ZTogUEFMRVRURVNbMV0sXG4gICAgbW90aWY6ICdkaWFtb25kJyxcbiAgICByZXdhcmRDb2luczogNjUsXG4gICAgdGhyZWFkQ29zdDogMTQsXG4gIH0sXG4gIHtcbiAgICBpZDogOCxcbiAgICBjdXN0b21lcjogJ0Fwb3RoZWNhcnkgTGluJyxcbiAgICB0aXRsZTogJ0hlcmJhcml1bSBDbG90aCcsXG4gICAgcGhyYXNlOiAndGhlIHF1b3RpZW50IG9mIHAgYW5kIDMsIHBsdXMgOScsXG4gICAgdmFyaWFibGU6ICdwJyxcbiAgICB2YXJWYWx1ZTogMTUsXG4gICAgY2Fub25pY2FsRXhwcjogJ3AgXHUwMEY3IDMgKyA5JyxcbiAgICBleHBlY3RlZEZuOiAocCkgPT4gcCAvIDMgKyA5LFxuICAgIHRhcmdldFZhbHVlOiAxNCxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsncCcsICd2YXInXSxcbiAgICAgIFsnMycsICdudW0nXSxcbiAgICAgIFsnOScsICdudW0nXSxcbiAgICAgIFsnKycsICdvcCddLFxuICAgICAgWydcdTAwRjcnLCAnb3AnXSxcbiAgICAgIFsnLScsICdvcCddLFxuICAgIF0pLFxuICAgIGludmVydGVkVHJhcEZuOiAocCkgPT4gMyAvIHAgKyA5LFxuICAgIHRyYXBIaW50OiAnXCJUaGUgcXVvdGllbnQgb2YgcCBhbmQgM1wiIGRpdmlkZXMgdGhlIGZpcnN0IG51bWJlciBieSB0aGUgc2Vjb25kOiBwIFx1MDBGNyAzLicsXG4gICAgaGludDogJ1F1b3RpZW50IG1lYW5zIGRpdmlzaW9uIGluIG9yZGVyOiBwIFx1MDBGNyAzLCB0aGVuIGFkZCA5LicsXG4gICAgcGFsZXR0ZTogUEFMRVRURVNbMl0sXG4gICAgbW90aWY6ICdtZWRhbGxpb24nLFxuICAgIHJld2FyZENvaW5zOiA2NSxcbiAgICB0aHJlYWRDb3N0OiAxNCxcbiAgfSxcbiAge1xuICAgIGlkOiA5LFxuICAgIGN1c3RvbWVyOiAnTWFzb24gRGFyaW8nLFxuICAgIHRpdGxlOiAnVGVycmFjb3R0YSBUaHJvdycsXG4gICAgcGhyYXNlOiAnMyB0aW1lcyB0aGUgZGlmZmVyZW5jZSBvZiB0IGFuZCAyJyxcbiAgICB2YXJpYWJsZTogJ3QnLFxuICAgIHZhclZhbHVlOiA5LFxuICAgIGNhbm9uaWNhbEV4cHI6ICczIFx1MDBENyAoIHQgLSAyICknLFxuICAgIGV4cGVjdGVkRm46ICh0KSA9PiAzICogKHQgLSAyKSxcbiAgICB0YXJnZXRWYWx1ZTogMjEsXG4gICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICBbJ3QnLCAndmFyJ10sXG4gICAgICBbJzMnLCAnbnVtJ10sXG4gICAgICBbJzInLCAnbnVtJ10sXG4gICAgICBbJy0nLCAnb3AnXSxcbiAgICAgIFsnXHUwMEQ3JywgJ29wJ10sXG4gICAgICBbJygnLCAncGFyZW4nXSxcbiAgICAgIFsnKScsICdwYXJlbiddLFxuICAgIF0pLFxuICAgIGludmVydGVkVHJhcEZuOiAodCkgPT4gMyAqIHQgLSAyLFxuICAgIHRyYXBIaW50OlxuICAgICAgJ1dyYXAgdGhlIGRpZmZlcmVuY2UgaW4gcGFyZW50aGVzZXMgc28gMyBtdWx0aXBsaWVzIHRoZSBlbnRpcmUgcmVzdWx0OiAzIFx1MDBENyAoIHQgLSAyICkuJyxcbiAgICBoaW50OiAnRmluZCB0aGUgZGlmZmVyZW5jZSAoIHQgLSAyICkgZmlyc3QgaW5zaWRlIHBhcmVudGhlc2VzLCB0aGVuIG11bHRpcGx5IGJ5IDMuJyxcbiAgICBwYWxldHRlOiBQQUxFVFRFU1swXSxcbiAgICBtb3RpZjogJ2NoZXZyb24nLFxuICAgIHJld2FyZENvaW5zOiA3MCxcbiAgICB0aHJlYWRDb3N0OiAxNSxcbiAgfSxcbiAge1xuICAgIGlkOiAxMCxcbiAgICBjdXN0b21lcjogJ0xhbnRlcm5pc3QgVmVyYScsXG4gICAgdGl0bGU6ICdUd2lsaWdodCBEcmFwZScsXG4gICAgcGhyYXNlOiAnMjAgcmVkdWNlZCBieSA0IHRpbWVzIHInLFxuICAgIHZhcmlhYmxlOiAncicsXG4gICAgdmFyVmFsdWU6IDMsXG4gICAgY2Fub25pY2FsRXhwcjogJzIwIC0gNCBcdTAwRDcgcicsXG4gICAgZXhwZWN0ZWRGbjogKHIpID0+IDIwIC0gNCAqIHIsXG4gICAgdGFyZ2V0VmFsdWU6IDgsXG4gICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICBbJ3InLCAndmFyJ10sXG4gICAgICBbJzIwJywgJ251bSddLFxuICAgICAgWyc0JywgJ251bSddLFxuICAgICAgWyctJywgJ29wJ10sXG4gICAgICBbJysnLCAnb3AnXSxcbiAgICAgIFsnXHUwMEQ3JywgJ29wJ10sXG4gICAgXSksXG4gICAgaW52ZXJ0ZWRUcmFwRm46IChyKSA9PiA0ICogciAtIDIwLFxuICAgIHRyYXBIaW50OiAnXCIyMCByZWR1Y2VkIGJ5IDQgdGltZXMgclwiIHN0YXJ0cyBhdCAyMCBhbmQgc3VidHJhY3RzIDQgXHUwMEQ3IHIuJyxcbiAgICBoaW50OiAnU3RhcnQgd2l0aCAyMCwgdGhlbiBzdWJ0cmFjdCA0IFx1MDBENyByLicsXG4gICAgcGFsZXR0ZTogUEFMRVRURVNbNF0sXG4gICAgbW90aWY6ICdzdGFyJyxcbiAgICByZXdhcmRDb2luczogNzAsXG4gICAgdGhyZWFkQ29zdDogMTUsXG4gIH0sXG4gIHtcbiAgICBpZDogMTEsXG4gICAgY3VzdG9tZXI6ICdCYWtlciBPdHRvJyxcbiAgICB0aXRsZTogJ0hhcnZlc3QgVGFibGVjbG90aCcsXG4gICAgcGhyYXNlOiAndGhlIHN1bSBvZiA1IHRpbWVzIG0gYW5kIDEyJyxcbiAgICB2YXJpYWJsZTogJ20nLFxuICAgIHZhclZhbHVlOiA0LFxuICAgIGNhbm9uaWNhbEV4cHI6ICc1IFx1MDBENyBtICsgMTInLFxuICAgIGV4cGVjdGVkRm46IChtKSA9PiA1ICogbSArIDEyLFxuICAgIHRhcmdldFZhbHVlOiAzMixcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsnbScsICd2YXInXSxcbiAgICAgIFsnNScsICdudW0nXSxcbiAgICAgIFsnMTInLCAnbnVtJ10sXG4gICAgICBbJysnLCAnb3AnXSxcbiAgICAgIFsnXHUwMEQ3JywgJ29wJ10sXG4gICAgICBbJy0nLCAnb3AnXSxcbiAgICBdKSxcbiAgICBoaW50OiAnTXVsdGlwbHkgNSBieSBtLCB0aGVuIGFkZCAxMi4nLFxuICAgIHBhbGV0dGU6IFBBTEVUVEVTWzVdLFxuICAgIG1vdGlmOiAnbGF0dGljZScsXG4gICAgcmV3YXJkQ29pbnM6IDc1LFxuICAgIHRocmVhZENvc3Q6IDE1LFxuICB9LFxuICB7XG4gICAgaWQ6IDEyLFxuICAgIGN1c3RvbWVyOiAnU3RhcmdhemVyIENvcmEnLFxuICAgIHRpdGxlOiAnQ2VsZXN0aWFsIFdlYXZlcicsXG4gICAgcGhyYXNlOiAndGhlIHF1YW50aXR5IHMgcGx1cyA2LCBkaXZpZGVkIGJ5IDInLFxuICAgIHZhcmlhYmxlOiAncycsXG4gICAgdmFyVmFsdWU6IDEwLFxuICAgIGNhbm9uaWNhbEV4cHI6ICcoIHMgKyA2ICkgXHUwMEY3IDInLFxuICAgIGV4cGVjdGVkRm46IChzKSA9PiAocyArIDYpIC8gMixcbiAgICB0YXJnZXRWYWx1ZTogOCxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsncycsICd2YXInXSxcbiAgICAgIFsnNicsICdudW0nXSxcbiAgICAgIFsnMicsICdudW0nXSxcbiAgICAgIFsnKycsICdvcCddLFxuICAgICAgWydcdTAwRjcnLCAnb3AnXSxcbiAgICAgIFsnKCcsICdwYXJlbiddLFxuICAgICAgWycpJywgJ3BhcmVuJ10sXG4gICAgXSksXG4gICAgaW52ZXJ0ZWRUcmFwRm46IChzKSA9PiBzICsgNiAvIDIsXG4gICAgdHJhcEhpbnQ6XG4gICAgICAnXCJUaGUgcXVhbnRpdHkgcyBwbHVzIDZcIiBuZWVkcyBwYXJlbnRoZXNlcyBzbyB0aGUgZW50aXJlIHN1bSBpcyBkaXZpZGVkIGJ5IDI6ICggcyArIDYgKSBcdTAwRjcgMi4nLFxuICAgIGhpbnQ6ICdQdXQgKCBzICsgNiApIGluIHBhcmVudGhlc2VzLCB0aGVuIGRpdmlkZSBieSAyLicsXG4gICAgcGFsZXR0ZTogUEFMRVRURVNbM10sXG4gICAgbW90aWY6ICdtZWRhbGxpb24nLFxuICAgIHJld2FyZENvaW5zOiA4MCxcbiAgICB0aHJlYWRDb3N0OiAxNixcbiAgfSxcbiAge1xuICAgIGlkOiAxMyxcbiAgICBjdXN0b21lcjogJ1Zpb2xpbmlzdCBUaGVvJyxcbiAgICB0aXRsZTogJ1ZlbHZldCBNYW50bGUnLFxuICAgIHBocmFzZTogJzkgbW9yZSB0aGFuIGEgdGhpcmQgb2YgaycsXG4gICAgdmFyaWFibGU6ICdrJyxcbiAgICB2YXJWYWx1ZTogMTgsXG4gICAgY2Fub25pY2FsRXhwcjogJ2sgXHUwMEY3IDMgKyA5JyxcbiAgICBleHBlY3RlZEZuOiAoaykgPT4gayAvIDMgKyA5LFxuICAgIHRhcmdldFZhbHVlOiAxNSxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsnaycsICd2YXInXSxcbiAgICAgIFsnMycsICdudW0nXSxcbiAgICAgIFsnOScsICdudW0nXSxcbiAgICAgIFsnKycsICdvcCddLFxuICAgICAgWydcdTAwRjcnLCAnb3AnXSxcbiAgICAgIFsnXHUwMEQ3JywgJ29wJ10sXG4gICAgXSksXG4gICAgaW52ZXJ0ZWRUcmFwRm46IChrKSA9PiAzICogayArIDksXG4gICAgdHJhcEhpbnQ6ICdcIkEgdGhpcmQgb2Yga1wiIG1lYW5zIGsgXHUwMEY3IDMsIG5vdCAzIFx1MDBENyBrLicsXG4gICAgaGludDogJ0RpdmlkZSBrIGJ5IDMgZm9yIGEgdGhpcmQgb2YgaywgdGhlbiBhZGQgOS4nLFxuICAgIHBhbGV0dGU6IFBBTEVUVEVTWzBdLFxuICAgIG1vdGlmOiAnc3RyaXBlcycsXG4gICAgcmV3YXJkQ29pbnM6IDg1LFxuICAgIHRocmVhZENvc3Q6IDE2LFxuICB9LFxuICB7XG4gICAgaWQ6IDE0LFxuICAgIGN1c3RvbWVyOiAnTWFzdGVyIEd1aWxkIENvdW5jaWwnLFxuICAgIHRpdGxlOiAnR3JhbmQgUm95YWwgVGFwZXN0cnknLFxuICAgIHBocmFzZTogJzQgdGltZXMgdGhlIHN1bSBvZiBkIGFuZCAzLCBtaW51cyA1JyxcbiAgICB2YXJpYWJsZTogJ2QnLFxuICAgIHZhclZhbHVlOiA0LFxuICAgIGNhbm9uaWNhbEV4cHI6ICc0IFx1MDBENyAoIGQgKyAzICkgLSA1JyxcbiAgICBleHBlY3RlZEZuOiAoZCkgPT4gNCAqIChkICsgMykgLSA1LFxuICAgIHRhcmdldFZhbHVlOiAyMyxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFsnZCcsICd2YXInXSxcbiAgICAgIFsnNCcsICdudW0nXSxcbiAgICAgIFsnMycsICdudW0nXSxcbiAgICAgIFsnNScsICdudW0nXSxcbiAgICAgIFsnKycsICdvcCddLFxuICAgICAgWyctJywgJ29wJ10sXG4gICAgICBbJ1x1MDBENycsICdvcCddLFxuICAgICAgWycoJywgJ3BhcmVuJ10sXG4gICAgICBbJyknLCAncGFyZW4nXSxcbiAgICBdKSxcbiAgICBpbnZlcnRlZFRyYXBGbjogKGQpID0+IDQgKiBkICsgMyAtIDUsXG4gICAgdHJhcEhpbnQ6XG4gICAgICAnVXNlIHBhcmVudGhlc2VzIGFyb3VuZCAoIGQgKyAzICkgc28gNCBtdWx0aXBsaWVzIHRoZSB3aG9sZSBzdW0gYmVmb3JlIHN1YnRyYWN0aW5nIDUuJyxcbiAgICBoaW50OiAnRmlyc3QgZ3JvdXAgKCBkICsgMyApLCBtdWx0aXBseSBieSA0LCB0aGVuIHN1YnRyYWN0IDUuJyxcbiAgICBwYWxldHRlOiBQQUxFVFRFU1sxXSxcbiAgICBtb3RpZjogJ3N0YXInLFxuICAgIHJld2FyZENvaW5zOiAxMDAsXG4gICAgdGhyZWFkQ29zdDogMTgsXG4gIH0sXG5dO1xuXG5jb25zdCBFTkRMRVNTX0NVU1RPTUVSUyA9IFtcbiAgJ01lcmNoYW50IE5hZGlhJyxcbiAgJ1dlYXZlciBUb21hcycsXG4gICdTY2hvbGFyIEV2ZWx5bicsXG4gICdDYXJ0b2dyYXBoZXIgTGVvJyxcbiAgJ1BhaW50ZXIgU2FiaW5lJyxcbiAgJ0pld2VsZXIgTWFsaWsnLFxuXTtcblxuY29uc3QgRU5ETEVTU19USVRMRVMgPSBbXG4gICdHaWxkZWQgUnVubmVyJyxcbiAgJ1NvbHN0aWNlIEJhbm5lcicsXG4gICdMb29td3JpZ2h0IFNoYXdsJyxcbiAgJ1NhZmZyb24gQ3Jlc3QnLFxuICAnSW5kaWdvIE1hbnRsZScsXG4gICdFbWVyYWxkIExhdHRpY2UnLFxuXTtcblxuY29uc3QgRU5ETEVTU19WQVJTID0gWyd3JywgJ3gnLCAneScsICduJywgJ2gnLCAncCcsICdrJ107XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZUVuZGxlc3NPcmRlcihpbmRleDogbnVtYmVyKTogTG9vbU9yZGVyIHtcbiAgY29uc3Qgc2VlZCA9IGluZGV4ICogMzcgKyAxMztcbiAgY29uc3QgcGljayA9IDxULD4oYXJyOiBUW10sIG9mZnNldCA9IDApOiBUID0+IGFyclsoc2VlZCArIG9mZnNldCkgJSBhcnIubGVuZ3RoXTtcbiAgY29uc3QgdiA9IHBpY2soRU5ETEVTU19WQVJTLCAxKTtcbiAgY29uc3QgdGVtcGxhdGUgPSBpbmRleCAlIDU7XG4gIGNvbnN0IHBhbGV0dGUgPSBwaWNrKFBBTEVUVEVTLCAyKTtcbiAgY29uc3QgbW90aWYgPSBwaWNrKE1PVElGUywgMyk7XG4gIGNvbnN0IGN1c3RvbWVyID0gcGljayhFTkRMRVNTX0NVU1RPTUVSUywgNCk7XG4gIGNvbnN0IHRpdGxlID0gcGljayhFTkRMRVNTX1RJVExFUywgNSk7XG5cbiAgaWYgKHRlbXBsYXRlID09PSAwKSB7XG4gICAgY29uc3QgYSA9IDIgKyAoaW5kZXggJSA0KTtcbiAgICBjb25zdCBiID0gMyArICgoaW5kZXggKiAzKSAlIDcpO1xuICAgIGNvbnN0IHZhbCA9IDIgKyAoaW5kZXggJSA2KTtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IGluZGV4ICsgMSxcbiAgICAgIGN1c3RvbWVyLFxuICAgICAgdGl0bGUsXG4gICAgICBwaHJhc2U6IGAke2J9IG1vcmUgdGhhbiAke2F9IHRpbWVzICR7dn1gLFxuICAgICAgdmFyaWFibGU6IHYsXG4gICAgICB2YXJWYWx1ZTogdmFsLFxuICAgICAgY2Fub25pY2FsRXhwcjogYCR7YX0gXHUwMEQ3ICR7dn0gKyAke2J9YCxcbiAgICAgIGV4cGVjdGVkRm46ICh4KSA9PiBhICogeCArIGIsXG4gICAgICB0YXJnZXRWYWx1ZTogYSAqIHZhbCArIGIsXG4gICAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgICAgW3YsICd2YXInXSxcbiAgICAgICAgW1N0cmluZyhhKSwgJ251bSddLFxuICAgICAgICBbU3RyaW5nKGIpLCAnbnVtJ10sXG4gICAgICAgIFsnKycsICdvcCddLFxuICAgICAgICBbJy0nLCAnb3AnXSxcbiAgICAgICAgWydcdTAwRDcnLCAnb3AnXSxcbiAgICAgIF0pLFxuICAgICAgaGludDogYE11bHRpcGx5ICR7YX0gYnkgJHt2fSwgdGhlbiBhZGQgJHtifS5gLFxuICAgICAgcGFsZXR0ZSxcbiAgICAgIG1vdGlmLFxuICAgICAgcmV3YXJkQ29pbnM6IDc1LFxuICAgICAgdGhyZWFkQ29zdDogMTUsXG4gICAgfTtcbiAgfVxuXG4gIGlmICh0ZW1wbGF0ZSA9PT0gMSkge1xuICAgIGNvbnN0IGEgPSAyICsgKGluZGV4ICUgMyk7XG4gICAgY29uc3QgYiA9IDQgKyAoKGluZGV4ICogMikgJSA2KTtcbiAgICBjb25zdCB2YWwgPSA0ICsgKGluZGV4ICUgNSk7XG4gICAgcmV0dXJuIHtcbiAgICAgIGlkOiBpbmRleCArIDEsXG4gICAgICBjdXN0b21lcixcbiAgICAgIHRpdGxlLFxuICAgICAgcGhyYXNlOiBgJHtifSBsZXNzIHRoYW4gJHthfSB0aW1lcyAke3Z9YCxcbiAgICAgIHZhcmlhYmxlOiB2LFxuICAgICAgdmFyVmFsdWU6IHZhbCxcbiAgICAgIGNhbm9uaWNhbEV4cHI6IGAke2F9IFx1MDBENyAke3Z9IC0gJHtifWAsXG4gICAgICBleHBlY3RlZEZuOiAoeCkgPT4gYSAqIHggLSBiLFxuICAgICAgdGFyZ2V0VmFsdWU6IGEgKiB2YWwgLSBiLFxuICAgICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICAgIFt2LCAndmFyJ10sXG4gICAgICAgIFtTdHJpbmcoYSksICdudW0nXSxcbiAgICAgICAgW1N0cmluZyhiKSwgJ251bSddLFxuICAgICAgICBbJy0nLCAnb3AnXSxcbiAgICAgICAgWycrJywgJ29wJ10sXG4gICAgICAgIFsnXHUwMEQ3JywgJ29wJ10sXG4gICAgICBdKSxcbiAgICAgIGludmVydGVkVHJhcEZuOiAoeCkgPT4gYiAtIGEgKiB4LFxuICAgICAgdHJhcEhpbnQ6IGBcIiR7Yn0gbGVzcyB0aGFuICR7YX0gdGltZXMgJHt2fVwiIHN1YnRyYWN0cyAke2J9IGZyb20gJHthfSBcdTAwRDcgJHt2fS5gLFxuICAgICAgaGludDogYFN0YXJ0IHdpdGggJHthfSBcdTAwRDcgJHt2fSwgdGhlbiBzdWJ0cmFjdCAke2J9LmAsXG4gICAgICBwYWxldHRlLFxuICAgICAgbW90aWYsXG4gICAgICByZXdhcmRDb2luczogODAsXG4gICAgICB0aHJlYWRDb3N0OiAxNSxcbiAgICB9O1xuICB9XG5cbiAgaWYgKHRlbXBsYXRlID09PSAyKSB7XG4gICAgY29uc3QgYSA9IDIgKyAoaW5kZXggJSAzKTtcbiAgICBjb25zdCBiID0gMiArIChpbmRleCAlIDUpO1xuICAgIGNvbnN0IHZhbCA9IDMgKyAoaW5kZXggJSA2KTtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IGluZGV4ICsgMSxcbiAgICAgIGN1c3RvbWVyLFxuICAgICAgdGl0bGUsXG4gICAgICBwaHJhc2U6IGAke2F9IHRpbWVzIHRoZSBzdW0gb2YgJHt2fSBhbmQgJHtifWAsXG4gICAgICB2YXJpYWJsZTogdixcbiAgICAgIHZhclZhbHVlOiB2YWwsXG4gICAgICBjYW5vbmljYWxFeHByOiBgJHthfSBcdTAwRDcgKCAke3Z9ICsgJHtifSApYCxcbiAgICAgIGV4cGVjdGVkRm46ICh4KSA9PiBhICogKHggKyBiKSxcbiAgICAgIHRhcmdldFZhbHVlOiBhICogKHZhbCArIGIpLFxuICAgICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICAgIFt2LCAndmFyJ10sXG4gICAgICAgIFtTdHJpbmcoYSksICdudW0nXSxcbiAgICAgICAgW1N0cmluZyhiKSwgJ251bSddLFxuICAgICAgICBbJysnLCAnb3AnXSxcbiAgICAgICAgWydcdTAwRDcnLCAnb3AnXSxcbiAgICAgICAgWycoJywgJ3BhcmVuJ10sXG4gICAgICAgIFsnKScsICdwYXJlbiddLFxuICAgICAgXSksXG4gICAgICBpbnZlcnRlZFRyYXBGbjogKHgpID0+IGEgKiB4ICsgYixcbiAgICAgIHRyYXBIaW50OiBgR3JvdXAgKCAke3Z9ICsgJHtifSApIGluIHBhcmVudGhlc2VzIGJlZm9yZSBtdWx0aXBseWluZyBieSAke2F9LmAsXG4gICAgICBoaW50OiBgVXNlIHBhcmVudGhlc2VzIGFyb3VuZCAke3Z9ICsgJHtifSwgdGhlbiBtdWx0aXBseSBieSAke2F9LmAsXG4gICAgICBwYWxldHRlLFxuICAgICAgbW90aWYsXG4gICAgICByZXdhcmRDb2luczogODUsXG4gICAgICB0aHJlYWRDb3N0OiAxNixcbiAgICB9O1xuICB9XG5cbiAgaWYgKHRlbXBsYXRlID09PSAzKSB7XG4gICAgY29uc3QgZCA9IDIgKyAoaW5kZXggJSAzKTtcbiAgICBjb25zdCBiID0gMyArIChpbmRleCAlIDcpO1xuICAgIGNvbnN0IHZhbCA9IGQgKiAoMiArIChpbmRleCAlIDUpKTtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IGluZGV4ICsgMSxcbiAgICAgIGN1c3RvbWVyLFxuICAgICAgdGl0bGUsXG4gICAgICBwaHJhc2U6IGB0aGUgcXVvdGllbnQgb2YgJHt2fSBhbmQgJHtkfSwgcGx1cyAke2J9YCxcbiAgICAgIHZhcmlhYmxlOiB2LFxuICAgICAgdmFyVmFsdWU6IHZhbCxcbiAgICAgIGNhbm9uaWNhbEV4cHI6IGAke3Z9IFx1MDBGNyAke2R9ICsgJHtifWAsXG4gICAgICBleHBlY3RlZEZuOiAoeCkgPT4geCAvIGQgKyBiLFxuICAgICAgdGFyZ2V0VmFsdWU6IHZhbCAvIGQgKyBiLFxuICAgICAgdGlsZXM6IG1ha2VUaWxlcyhbXG4gICAgICAgIFt2LCAndmFyJ10sXG4gICAgICAgIFtTdHJpbmcoZCksICdudW0nXSxcbiAgICAgICAgW1N0cmluZyhiKSwgJ251bSddLFxuICAgICAgICBbJysnLCAnb3AnXSxcbiAgICAgICAgWydcdTAwRjcnLCAnb3AnXSxcbiAgICAgICAgWydcdTAwRDcnLCAnb3AnXSxcbiAgICAgIF0pLFxuICAgICAgaGludDogYERpdmlkZSAke3Z9IGJ5ICR7ZH0sIHRoZW4gYWRkICR7Yn0uYCxcbiAgICAgIHBhbGV0dGUsXG4gICAgICBtb3RpZixcbiAgICAgIHJld2FyZENvaW5zOiA4NSxcbiAgICAgIHRocmVhZENvc3Q6IDE2LFxuICAgIH07XG4gIH1cblxuICBjb25zdCBzdGFydCA9IDI0ICsgKGluZGV4ICUgNCkgKiA0O1xuICBjb25zdCBhID0gMiArIChpbmRleCAlIDMpO1xuICBjb25zdCB2YWwgPSAyICsgKGluZGV4ICUgNCk7XG4gIHJldHVybiB7XG4gICAgaWQ6IGluZGV4ICsgMSxcbiAgICBjdXN0b21lcixcbiAgICB0aXRsZSxcbiAgICBwaHJhc2U6IGAke3N0YXJ0fSBtaW51cyAke2F9IHRpbWVzICR7dn1gLFxuICAgIHZhcmlhYmxlOiB2LFxuICAgIHZhclZhbHVlOiB2YWwsXG4gICAgY2Fub25pY2FsRXhwcjogYCR7c3RhcnR9IC0gJHthfSBcdTAwRDcgJHt2fWAsXG4gICAgZXhwZWN0ZWRGbjogKHgpID0+IHN0YXJ0IC0gYSAqIHgsXG4gICAgdGFyZ2V0VmFsdWU6IHN0YXJ0IC0gYSAqIHZhbCxcbiAgICB0aWxlczogbWFrZVRpbGVzKFtcbiAgICAgIFt2LCAndmFyJ10sXG4gICAgICBbU3RyaW5nKHN0YXJ0KSwgJ251bSddLFxuICAgICAgW1N0cmluZyhhKSwgJ251bSddLFxuICAgICAgWyctJywgJ29wJ10sXG4gICAgICBbJysnLCAnb3AnXSxcbiAgICAgIFsnXHUwMEQ3JywgJ29wJ10sXG4gICAgXSksXG4gICAgaW52ZXJ0ZWRUcmFwRm46ICh4KSA9PiBhICogeCAtIHN0YXJ0LFxuICAgIHRyYXBIaW50OiBgS2VlcCB0aGUgb3JkZXI6IHN0YXJ0IHdpdGggJHtzdGFydH0gYW5kIHN1YnRyYWN0ICR7YX0gXHUwMEQ3ICR7dn0uYCxcbiAgICBoaW50OiBgU3RhcnQgYXQgJHtzdGFydH0sIHRoZW4gc3VidHJhY3QgJHthfSBcdTAwRDcgJHt2fS5gLFxuICAgIHBhbGV0dGUsXG4gICAgbW90aWYsXG4gICAgcmV3YXJkQ29pbnM6IDgwLFxuICAgIHRocmVhZENvc3Q6IDE1LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0T3JkZXJBdChpbmRleDogbnVtYmVyKTogTG9vbU9yZGVyIHtcbiAgaWYgKGluZGV4IDwgQ1VSQVRFRF9PUkRFUlMubGVuZ3RoKSB7XG4gICAgcmV0dXJuIENVUkFURURfT1JERVJTW2luZGV4XTtcbiAgfVxuICByZXR1cm4gZ2VuZXJhdGVFbmRsZXNzT3JkZXIoaW5kZXgpO1xufVxuIiwgImltcG9ydCB7IGNoZWNrTG9vbVN1Ym1pc3Npb24sIGZvcm1hdEJsdWVwcmludCwgcGFyc2VCbHVlcHJpbnQgfSBmcm9tICcuL2V4cHJlc3Npb24nO1xuaW1wb3J0IHsgTG9vbVNjZW5lIH0gZnJvbSAnLi9sb29tU2NlbmUnO1xuaW1wb3J0IHsgQ1VSQVRFRF9PUkRFUlMsIGdldE9yZGVyQXQgfSBmcm9tICcuL29yZGVycyc7XG5pbXBvcnQgeyBHYW1lUnVudGltZVN0YXRlLCBMb29tT3JkZXIsIFNhdmVEYXRhLCBUaWxlU3BlYyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgaW50ZXJmYWNlIFdvcmtzaG9wQXVkaW8ge1xuICB1bmxvY2soKTogdm9pZDtcbiAgcGxheUJnbSgpOiB2b2lkO1xuICBwbGF5U2Z4KGtleTogc3RyaW5nKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBXb3Jrc2hvcFVJIHtcbiAgcHJpdmF0ZSBzY2VuZTogTG9vbVNjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBXb3Jrc2hvcEF1ZGlvO1xuICBwcml2YXRlIG9uU2F2ZTogKGRhdGE6IFNhdmVEYXRhKSA9PiB2b2lkO1xuXG4gIC8vIEdhbWUgcHJvZ3Jlc3Npb24gc3RhdGVcbiAgcHVibGljIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwdWJsaWMgb3JkZXJJbmRleCA9IDA7XG4gIHB1YmxpYyBjb2lucyA9IDA7XG4gIHB1YmxpYyB0aHJlYWQgPSAxMDA7XG4gIHB1YmxpYyBzdHJlYWsgPSAwO1xuICBwdWJsaWMgYmVzdFN0cmVhayA9IDA7XG4gIHB1YmxpYyBjb21wbGV0ZWRDb3VudCA9IDA7XG5cbiAgLy8gQWN0aXZlIG9yZGVyIGludGVyYWN0aW9uIHN0YXRlXG4gIHByaXZhdGUgY3VycmVudE9yZGVyOiBMb29tT3JkZXI7XG4gIHByaXZhdGUgcGxhY2VkVGlsZXM6IFRpbGVTcGVjW10gPSBbXTtcbiAgcHJpdmF0ZSBwbHVnZ2VkID0gZmFsc2U7XG4gIHByaXZhdGUgaXNCdXN5ID0gZmFsc2U7XG4gIHByaXZhdGUgYXdhaXRpbmdSZWN5Y2xlID0gZmFsc2U7XG4gIHByaXZhdGUgYXdhaXRpbmdOZXh0ID0gZmFsc2U7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBlbFRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBwcml2YXRlIGVsSGVscE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1vdmVybGF5JykhO1xuICBwcml2YXRlIGVsSHVkT3JkZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW9yZGVyJykhO1xuICBwcml2YXRlIGVsSHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGVsSHVkVGhyZWFkID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aHJlYWQnKSE7XG4gIHByaXZhdGUgZWxIdWRTdHJlYWsgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN0cmVhaycpITtcbiAgcHJpdmF0ZSBlbEJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEJ0bkhlbHBDbG9zZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGVscC1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbEN1c3RvbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29yZGVyLWN1c3RvbWVyJykhO1xuICBwcml2YXRlIGVsVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnb3JkZXItdGl0bGUnKSE7XG4gIHByaXZhdGUgZWxTd2F0Y2gxID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N3YXRjaC0xJykhO1xuICBwcml2YXRlIGVsU3dhdGNoMiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzd2F0Y2gtMicpITtcbiAgcHJpdmF0ZSBlbFBocmFzZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdvcmRlci1waHJhc2UnKSE7XG4gIHByaXZhdGUgZWxHaXZlbkJhZGdlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dpdmVuLWJhZGdlJykhO1xuICBwcml2YXRlIGVsQnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsSGludEJveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdoaW50LWJveCcpITtcblxuICBwcml2YXRlIGVsUmFpbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdibHVlcHJpbnQtcmFpbCcpITtcbiAgcHJpdmF0ZSBlbFRyYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGlsZS10cmF5JykhO1xuICBwcml2YXRlIGVsQnRuVW5kbyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tdW5kbycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGVsQnRuQ2xlYXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWNsZWFyJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBlbEJ0blBsdWcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsdWcnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBlbEV2YWxFeHByVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdldmFsLWV4cHItdGV4dCcpITtcbiAgcHJpdmF0ZSBlbEV2YWxTdGF0dXMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXZhbC1zdGF0dXMnKSE7XG4gIHByaXZhdGUgZWxBbnN3ZXJJbnB1dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhbnN3ZXItaW5wdXQnKSBhcyBIVE1MSW5wdXRFbGVtZW50O1xuICBwcml2YXRlIGVsQ2hvaWNlc1JvdyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjaG9pY2VzLXJvdycpITtcbiAgcHJpdmF0ZSBlbEJ0bldlYXZlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13ZWF2ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZWxGZWVkYmFjayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdsb29tLWZlZWRiYWNrJykhO1xuICBwcml2YXRlIGVsRmVlZGJhY2tUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10aXRsZScpITtcbiAgcHJpdmF0ZSBlbEZlZWRiYWNrQm9keSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1ib2R5JykhO1xuICBwcml2YXRlIGVsRmVlZGJhY2tBY3Rpb25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWFjdGlvbnMnKSE7XG4gIHByaXZhdGUgZWxEcmFnR2hvc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZHJhZy1naG9zdCcpITtcblxuICAvLyBEcmFnZ2luZyBzdGF0ZVxuICBwcml2YXRlIGRyYWdUaWxlOiBUaWxlU3BlYyB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdQbHVnID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WCA9IDA7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0WSA9IDA7XG5cbiAgY29uc3RydWN0b3IoXG4gICAgc2NlbmU6IExvb21TY2VuZSxcbiAgICBhdWRpbzogV29ya3Nob3BBdWRpbyxcbiAgICBpbml0aWFsU2F2ZTogU2F2ZURhdGEsXG4gICAgb25TYXZlOiAoZGF0YTogU2F2ZURhdGEpID0+IHZvaWRcbiAgKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLm9uU2F2ZSA9IG9uU2F2ZTtcblxuICAgIHRoaXMub3JkZXJJbmRleCA9IGluaXRpYWxTYXZlLm9yZGVySW5kZXg7XG4gICAgdGhpcy5jb2lucyA9IGluaXRpYWxTYXZlLmNvaW5zO1xuICAgIHRoaXMudGhyZWFkID0gaW5pdGlhbFNhdmUudGhyZWFkO1xuICAgIHRoaXMuc3RyZWFrID0gaW5pdGlhbFNhdmUuc3RyZWFrO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IGluaXRpYWxTYXZlLmJlc3RTdHJlYWs7XG4gICAgdGhpcy5jb21wbGV0ZWRDb3VudCA9IGluaXRpYWxTYXZlLmNvbXBsZXRlZENvdW50O1xuXG4gICAgdGhpcy5jdXJyZW50T3JkZXIgPSBnZXRPcmRlckF0KHRoaXMub3JkZXJJbmRleCk7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIHRoaXMubG9hZE9yZGVyKHRoaXMub3JkZXJJbmRleCwgZmFsc2UpO1xuICB9XG5cbiAgcHVibGljIGdldFJ1bnRpbWVTdGF0ZSgpOiBHYW1lUnVudGltZVN0YXRlIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLmNvaW5zLFxuICAgICAgbGl2ZXM6IE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy50aHJlYWQgLyAxMCkpLFxuICAgICAgb3JkZXJJbmRleDogdGhpcy5vcmRlckluZGV4LFxuICAgICAgb3JkZXJUaXRsZTogdGhpcy5jdXJyZW50T3JkZXIudGl0bGUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgdGhyZWFkOiB0aGlzLnRocmVhZCxcbiAgICAgIHBsdWdnZWQ6IHRoaXMucGx1Z2dlZCxcbiAgICAgIGJsdWVwcmludDogZm9ybWF0Qmx1ZXByaW50KHRoaXMucGxhY2VkVGlsZXMpLFxuICAgICAgbG9vbU1vZGU6IHRoaXMuc2NlbmUubW9kZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBjb2luczogdGhpcy5jb2lucyxcbiAgICAgICAgdGhyZWFkOiB0aGlzLnRocmVhZCxcbiAgICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgICAgY29tcGxldGVkQ291bnQ6IHRoaXMuY29tcGxldGVkQ291bnQsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwdWJsaWMgZ2V0U2F2ZVNuYXBzaG90KCk6IFNhdmVEYXRhIHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIG9yZGVySW5kZXg6IHRoaXMub3JkZXJJbmRleCxcbiAgICAgIGNvaW5zOiB0aGlzLmNvaW5zLFxuICAgICAgdGhyZWFkOiB0aGlzLnRocmVhZCxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBjb21wbGV0ZWRDb3VudDogdGhpcy5jb21wbGV0ZWRDb3VudCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheUJnbSgpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmVsVGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk/LmNsYXNzTGlzdC5yZW1vdmUoJ3VpLWhpZGRlbicpO1xuICAgIHRoaXMuc2NlbmUuc2V0T3JkZXJQcmV2aWV3KHRoaXMuY3VycmVudE9yZGVyLnBhbGV0dGUsIHRoaXMuY3VycmVudE9yZGVyLm1vdGlmKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLmVsQnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpKTtcblxuICAgIHRoaXMuZWxCdG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgIHRoaXMuZWxIZWxwT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5IZWxwQ2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICB0aGlzLmVsSGVscE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICBjb25zdCBzaG93aW5nID0gdGhpcy5lbEhpbnRCb3guc3R5bGUuZGlzcGxheSAhPT0gJ25vbmUnO1xuICAgICAgdGhpcy5lbEhpbnRCb3guc3R5bGUuZGlzcGxheSA9IHNob3dpbmcgPyAnbm9uZScgOiAnYmxvY2snO1xuICAgICAgdGhpcy5lbEJ0bkhpbnQudGV4dENvbnRlbnQgPSBzaG93aW5nID8gJ1Nob3cgSGludCcgOiAnSGlkZSBIaW50JztcbiAgICB9KTtcblxuICAgIHRoaXMuZWxCdG5VbmRvLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuaXNCdXN5IHx8IHRoaXMucGxhY2VkVGlsZXMubGVuZ3RoID09PSAwKSByZXR1cm47XG4gICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWxlX3JlbW92ZScpO1xuICAgICAgdGhpcy5wbGFjZWRUaWxlcy5wb3AoKTtcbiAgICAgIHRoaXMub25CbHVlcHJpbnRDaGFuZ2VkKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQnRuQ2xlYXIuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5pc0J1c3kgfHwgdGhpcy5wbGFjZWRUaWxlcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpbGVfcmVtb3ZlJyk7XG4gICAgICB0aGlzLnBsYWNlZFRpbGVzID0gW107XG4gICAgICB0aGlzLnBsdWdnZWQgPSBmYWxzZTtcbiAgICAgIHRoaXMub25CbHVlcHJpbnRDaGFuZ2VkKCk7XG4gICAgfSk7XG5cbiAgICAvLyBQbHVnIHZhbHVlIGJ1dHRvbiBzdXBwb3J0cyBib3RoIGNsaWNrIGFuZCBkcmFnIG9udG8gcmFpbFxuICAgIHRoaXMuZWxCdG5QbHVnLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgKGUpID0+IHtcbiAgICAgIGlmICh0aGlzLmlzQnVzeSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgIHRoaXMuZHJhZ1BsdWcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnVGlsZSA9IG51bGw7XG4gICAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5kcmFnU3RhcnRYID0gZS5jbGllbnRYO1xuICAgICAgdGhpcy5kcmFnU3RhcnRZID0gZS5jbGllbnRZO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbEFuc3dlcklucHV0LmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5zeW5jQ2hvaWNlU2VsZWN0aW9uKCk7XG4gICAgICB0aGlzLnVwZGF0ZVdlYXZlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmVsQW5zd2VySW5wdXQuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgJiYgIXRoaXMuZWxCdG5XZWF2ZS5kaXNhYmxlZCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJXZWF2ZSgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbEJ0bldlYXZlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy50cmlnZ2VyV2VhdmUoKSk7XG5cbiAgICAvLyBHbG9iYWwgcG9pbnRlciBtb3ZlL3VwIGZvciBzbW9vdGggZHJhZy1hbmQtZHJvcFxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHRoaXMuaGFuZGxlUG9pbnRlclVwKGUpKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIHRoaXMuZWxCdG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnU291bmQ6IE9mZicgOiAnU291bmQ6IE9uJztcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE9yZGVyKGluZGV4OiBudW1iZXIsIHJlc2V0U2NlbmUgPSB0cnVlKTogdm9pZCB7XG4gICAgdGhpcy5vcmRlckluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5jdXJyZW50T3JkZXIgPSBnZXRPcmRlckF0KGluZGV4KTtcbiAgICB0aGlzLnBsYWNlZFRpbGVzID0gW107XG4gICAgdGhpcy5wbHVnZ2VkID0gZmFsc2U7XG4gICAgdGhpcy5pc0J1c3kgPSBmYWxzZTtcbiAgICB0aGlzLmF3YWl0aW5nUmVjeWNsZSA9IGZhbHNlO1xuICAgIHRoaXMuYXdhaXRpbmdOZXh0ID0gZmFsc2U7XG5cbiAgICB0aGlzLmVsQW5zd2VySW5wdXQudmFsdWUgPSAnJztcbiAgICB0aGlzLmVsSGludEJveC5zdHlsZS5kaXNwbGF5ID0gJ25vbmUnO1xuICAgIHRoaXMuZWxIaW50Qm94LnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50T3JkZXIuaGludDtcbiAgICB0aGlzLmVsQnRuSGludC50ZXh0Q29udGVudCA9ICdTaG93IEhpbnQnO1xuICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG5cbiAgICAvLyBPcmRlciBjYXJkXG4gICAgdGhpcy5lbEN1c3RvbWVyLnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50T3JkZXIuY3VzdG9tZXI7XG4gICAgdGhpcy5lbFRpdGxlLnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50T3JkZXIudGl0bGU7XG4gICAgdGhpcy5lbFN3YXRjaDEuc3R5bGUuYmFja2dyb3VuZCA9IHRoaXMuY3VycmVudE9yZGVyLnBhbGV0dGUucHJpbWFyeTtcbiAgICB0aGlzLmVsU3dhdGNoMi5zdHlsZS5iYWNrZ3JvdW5kID0gdGhpcy5jdXJyZW50T3JkZXIucGFsZXR0ZS5zZWNvbmRhcnk7XG4gICAgdGhpcy5lbFBocmFzZS5pbm5lckhUTUwgPSBgXCIke3RoaXMuaGlnaGxpZ2h0VmFyaWFibGUoXG4gICAgICB0aGlzLmN1cnJlbnRPcmRlci5waHJhc2UsXG4gICAgICB0aGlzLmN1cnJlbnRPcmRlci52YXJpYWJsZVxuICAgICl9XCJgO1xuICAgIHRoaXMuZWxHaXZlbkJhZGdlLmlubmVySFRNTCA9IGBHaXZlbjogPHN0cm9uZz4ke3RoaXMuY3VycmVudE9yZGVyLnZhcmlhYmxlfSA9ICR7dGhpcy5jdXJyZW50T3JkZXIudmFyVmFsdWV9PC9zdHJvbmc+YDtcblxuICAgIHRoaXMucmVuZGVyVGlsZVRyYXkoKTtcbiAgICB0aGlzLnJlbmRlckJsdWVwcmludFJhaWwoKTtcbiAgICB0aGlzLnJlbmRlckNob2ljZXMoKTtcbiAgICB0aGlzLnVwZGF0ZUV2YWxQYW5lbCgpO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG5cbiAgICBpZiAocmVzZXRTY2VuZSAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLnNjZW5lLnNldE9yZGVyUHJldmlldyh0aGlzLmN1cnJlbnRPcmRlci5wYWxldHRlLCB0aGlzLmN1cnJlbnRPcmRlci5tb3RpZik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoaWdobGlnaHRWYXJpYWJsZShwaHJhc2U6IHN0cmluZywgdmFyaWFibGU6IHN0cmluZyk6IHN0cmluZyB7XG4gICAgY29uc3QgZXNjYXBlZCA9IHZhcmlhYmxlLnJlcGxhY2UoL1suKis/XiR7fSgpfFtcXF1cXFxcXS9nLCAnXFxcXCQmJyk7XG4gICAgY29uc3QgcmVnZXggPSBuZXcgUmVnRXhwKGBcXFxcYiR7ZXNjYXBlZH1cXFxcYmAsICdnJyk7XG4gICAgcmV0dXJuIHBocmFzZS5yZXBsYWNlKHJlZ2V4LCBgPHNwYW4gY2xhc3M9XCJ2YXItaGlnaGxpZ2h0XCI+JHt2YXJpYWJsZX08L3NwYW4+YCk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUh1ZCgpOiB2b2lkIHtcbiAgICBjb25zdCBvcmRlckxhYmVsID1cbiAgICAgIHRoaXMub3JkZXJJbmRleCA8IENVUkFURURfT1JERVJTLmxlbmd0aFxuICAgICAgICA/IGAke3RoaXMub3JkZXJJbmRleCArIDF9IC8gJHtDVVJBVEVEX09SREVSUy5sZW5ndGh9YFxuICAgICAgICA6IGBFbmRsZXNzICMke3RoaXMub3JkZXJJbmRleCArIDF9YDtcbiAgICB0aGlzLmVsSHVkT3JkZXIuaW5uZXJIVE1MID0gYE9yZGVyIDxzdHJvbmc+JHtvcmRlckxhYmVsfTwvc3Ryb25nPmA7XG4gICAgdGhpcy5lbEh1ZFNjb3JlLmlubmVySFRNTCA9IGBDb2lucyA8c3Ryb25nPiR7dGhpcy5jb2luc308L3N0cm9uZz5gO1xuICAgIHRoaXMuZWxIdWRUaHJlYWQuaW5uZXJIVE1MID0gYFRocmVhZCA8c3Ryb25nPiR7dGhpcy50aHJlYWR9PC9zdHJvbmc+YDtcbiAgICB0aGlzLmVsSHVkU3RyZWFrLmlubmVySFRNTCA9IGBTdHJlYWsgPHN0cm9uZz4ke3RoaXMuc3RyZWFrfTwvc3Ryb25nPmA7XG4gICAgdGhpcy5lbEh1ZFN0cmVhay5jbGFzc0xpc3QudG9nZ2xlKCdzdHJlYWstaG90JywgdGhpcy5zdHJlYWsgPj0gMik7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclRpbGVUcmF5KCk6IHZvaWQge1xuICAgIHRoaXMuZWxUcmF5LmlubmVySFRNTCA9ICcnO1xuICAgIGZvciAoY29uc3QgdGlsZSBvZiB0aGlzLmN1cnJlbnRPcmRlci50aWxlcykge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBicmFzcy10aWxlIGtpbmQtJHt0aWxlLmtpbmR9YDtcbiAgICAgIGJ0bi50ZXh0Q29udGVudCA9IHRpbGUubGFiZWw7XG4gICAgICBidG4uc2V0QXR0cmlidXRlKCdhcmlhLWxhYmVsJywgYFRpbGUgJHt0aWxlLmxhYmVsfWApO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICBpZiAodGhpcy5pc0J1c3kpIHJldHVybjtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWxlX3BpY2t1cCcpO1xuICAgICAgICB0aGlzLmRyYWdUaWxlID0gdGlsZTtcbiAgICAgICAgdGhpcy5kcmFnUGx1ZyA9IGZhbHNlO1xuICAgICAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgICAgICB0aGlzLmRyYWdTdGFydFggPSBlLmNsaWVudFg7XG4gICAgICAgIHRoaXMuZHJhZ1N0YXJ0WSA9IGUuY2xpZW50WTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmVsVHJheS5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdUaWxlICYmICF0aGlzLmRyYWdQbHVnKSByZXR1cm47XG4gICAgY29uc3QgZGlzdCA9IE1hdGguaHlwb3QoZS5jbGllbnRYIC0gdGhpcy5kcmFnU3RhcnRYLCBlLmNsaWVudFkgLSB0aGlzLmRyYWdTdGFydFkpO1xuICAgIGlmICghdGhpcy5kcmFnTW92ZWQgJiYgZGlzdCA+IDgpIHtcbiAgICAgIHRoaXMuZHJhZ01vdmVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuZWxEcmFnR2hvc3Quc3R5bGUuZGlzcGxheSA9ICdibG9jayc7XG4gICAgICBpZiAodGhpcy5kcmFnVGlsZSkge1xuICAgICAgICB0aGlzLmVsRHJhZ0dob3N0LmNsYXNzTmFtZSA9IGBicmFzcy10aWxlIGtpbmQtJHt0aGlzLmRyYWdUaWxlLmtpbmR9YDtcbiAgICAgICAgdGhpcy5lbERyYWdHaG9zdC50ZXh0Q29udGVudCA9IHRoaXMuZHJhZ1RpbGUubGFiZWw7XG4gICAgICB9IGVsc2UgaWYgKHRoaXMuZHJhZ1BsdWcpIHtcbiAgICAgICAgdGhpcy5lbERyYWdHaG9zdC5jbGFzc05hbWUgPSAncGx1Zy10aWxlLWJ0bic7XG4gICAgICAgIHRoaXMuZWxEcmFnR2hvc3QudGV4dENvbnRlbnQgPSBgJHt0aGlzLmN1cnJlbnRPcmRlci52YXJpYWJsZX0gPSAke3RoaXMuY3VycmVudE9yZGVyLnZhclZhbHVlfWA7XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZHJhZ01vdmVkKSB7XG4gICAgICB0aGlzLmVsRHJhZ0dob3N0LnN0eWxlLmxlZnQgPSBgJHtlLmNsaWVudFh9cHhgO1xuICAgICAgdGhpcy5lbERyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHtlLmNsaWVudFl9cHhgO1xuICAgICAgY29uc3Qgb3ZlclJhaWwgPSB0aGlzLmlzUG9pbnRPdmVyRWxlbWVudChlLmNsaWVudFgsIGUuY2xpZW50WSwgdGhpcy5lbFJhaWwpO1xuICAgICAgdGhpcy5lbFJhaWwuY2xhc3NMaXN0LnRvZ2dsZSgnZHJhZy1vdmVyJywgb3ZlclJhaWwpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlclVwKGU6IFBvaW50ZXJFdmVudCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5kcmFnVGlsZSAmJiAhdGhpcy5kcmFnUGx1ZykgcmV0dXJuO1xuXG4gICAgY29uc3QgdGlsZSA9IHRoaXMuZHJhZ1RpbGU7XG4gICAgY29uc3Qgd2FzUGx1ZyA9IHRoaXMuZHJhZ1BsdWc7XG4gICAgY29uc3QgbW92ZWQgPSB0aGlzLmRyYWdNb3ZlZDtcblxuICAgIHRoaXMuZHJhZ1RpbGUgPSBudWxsO1xuICAgIHRoaXMuZHJhZ1BsdWcgPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdNb3ZlZCA9IGZhbHNlO1xuICAgIHRoaXMuZWxEcmFnR2hvc3Quc3R5bGUuZGlzcGxheSA9ICdub25lJztcbiAgICB0aGlzLmVsUmFpbC5jbGFzc0xpc3QucmVtb3ZlKCdkcmFnLW92ZXInKTtcblxuICAgIGlmICh0aWxlKSB7XG4gICAgICAvLyBDbGljay10by1wbGFjZSBPUiBkcm9wcGVkIG9udG8gcmFpbFxuICAgICAgaWYgKCFtb3ZlZCB8fCB0aGlzLmlzUG9pbnRPdmVyRWxlbWVudChlLmNsaWVudFgsIGUuY2xpZW50WSwgdGhpcy5lbFJhaWwpKSB7XG4gICAgICAgIHRoaXMuYWRkVGlsZVRvUmFpbCh0aWxlKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHdhc1BsdWcpIHtcbiAgICAgIGlmICghbW92ZWQgfHwgdGhpcy5pc1BvaW50T3ZlckVsZW1lbnQoZS5jbGllbnRYLCBlLmNsaWVudFksIHRoaXMuZWxSYWlsKSkge1xuICAgICAgICB0aGlzLnRvZ2dsZVBsdWdWYWx1ZSgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaXNQb2ludE92ZXJFbGVtZW50KHg6IG51bWJlciwgeTogbnVtYmVyLCBlbDogSFRNTEVsZW1lbnQpOiBib29sZWFuIHtcbiAgICBjb25zdCByID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgcmV0dXJuIHggPj0gci5sZWZ0IC0gMTYgJiYgeCA8PSByLnJpZ2h0ICsgMTYgJiYgeSA+PSByLnRvcCAtIDE2ICYmIHkgPD0gci5ib3R0b20gKyAxNjtcbiAgfVxuXG4gIHByaXZhdGUgYWRkVGlsZVRvUmFpbCh0aWxlOiBUaWxlU3BlYyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBsYWNlZFRpbGVzLmxlbmd0aCA+PSAxMykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndGlsZV9zbmFwJyk7XG4gICAgdGhpcy5wbGFjZWRUaWxlcy5wdXNoKHsgLi4udGlsZSwgaWQ6IGAke3RpbGUuaWR9XyR7RGF0ZS5ub3coKX1fJHtNYXRoLnJhbmRvbSgpfWAgfSk7XG4gICAgdGhpcy5vbkJsdWVwcmludENoYW5nZWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVtb3ZlVGlsZUZyb21SYWlsKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc0J1c3kpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpbGVfcmVtb3ZlJyk7XG4gICAgdGhpcy5wbGFjZWRUaWxlcy5zcGxpY2UoaW5kZXgsIDEpO1xuICAgIHRoaXMub25CbHVlcHJpbnRDaGFuZ2VkKCk7XG4gIH1cblxuICBwcml2YXRlIHRvZ2dsZVBsdWdWYWx1ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBoYXNWYXIgPSB0aGlzLnBsYWNlZFRpbGVzLnNvbWUoKHQpID0+IHQua2luZCA9PT0gJ3ZhcicpO1xuICAgIGlmICghaGFzVmFyKSB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpbGVfcmVtb3ZlJyk7XG4gICAgICB0aGlzLmVsRXZhbFN0YXR1cy50ZXh0Q29udGVudCA9IGBQbGFjZSBcIiR7dGhpcy5jdXJyZW50T3JkZXIudmFyaWFibGV9XCIgb24gdGhlIHN0cmlwIGZpcnN0IWA7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHRoaXMucGx1Z2dlZCA9ICF0aGlzLnBsdWdnZWQ7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWxlX3NuYXAnKTtcbiAgICB0aGlzLnJlbmRlckJsdWVwcmludFJhaWwoKTtcbiAgICB0aGlzLnVwZGF0ZUV2YWxQYW5lbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBvbkJsdWVwcmludENoYW5nZWQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYXdhaXRpbmdSZWN5Y2xlKSB7XG4gICAgICAvLyBQbGF5ZXIgY2FuIG9ubHkgZWRpdCBhZnRlciByZWN5Y2xpbmcgb3IgaWYgdGhleSBoYXZlbid0IHdvdmVuIHlldFxuICAgIH1cbiAgICBjb25zdCBoYXNWYXIgPSB0aGlzLnBsYWNlZFRpbGVzLnNvbWUoKHQpID0+IHQua2luZCA9PT0gJ3ZhcicpO1xuICAgIGlmICghaGFzVmFyKSB0aGlzLnBsdWdnZWQgPSBmYWxzZTtcbiAgICB0aGlzLnJlbmRlckJsdWVwcmludFJhaWwoKTtcbiAgICB0aGlzLnJlbmRlckNob2ljZXMoKTtcbiAgICB0aGlzLnVwZGF0ZUV2YWxQYW5lbCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJCbHVlcHJpbnRSYWlsKCk6IHZvaWQge1xuICAgIHRoaXMuZWxSYWlsLmlubmVySFRNTCA9ICcnO1xuICAgIGlmICh0aGlzLnBsYWNlZFRpbGVzLmxlbmd0aCA9PT0gMCkge1xuICAgICAgY29uc3QgcGggPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBwaC5jbGFzc05hbWUgPSAncmFpbC1wbGFjZWhvbGRlcic7XG4gICAgICBwaC50ZXh0Q29udGVudCA9ICdDbGljayBvciBkcmFnIGJyYXNzIHRpbGVzIGhlcmUgdG8gYnVpbGQgdGhlIGV4cHJlc3Npb24uLi4nO1xuICAgICAgdGhpcy5lbFJhaWwuYXBwZW5kQ2hpbGQocGgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMucGxhY2VkVGlsZXMuZm9yRWFjaCgodGlsZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGJyYXNzLXRpbGUga2luZC0ke3RpbGUua2luZH1gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gdGlsZS5sYWJlbDtcbiAgICAgIGJ0bi50aXRsZSA9ICdDbGljayB0byByZW1vdmUgdGlsZSc7XG4gICAgICBpZiAodGlsZS5raW5kID09PSAndmFyJyAmJiB0aGlzLnBsdWdnZWQpIHtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ3BsdWdnZWQnKTtcbiAgICAgICAgY29uc3QgYmFkZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICAgIGJhZGdlLmNsYXNzTmFtZSA9ICdzdWItYmFkZ2UnO1xuICAgICAgICBiYWRnZS50ZXh0Q29udGVudCA9IFN0cmluZyh0aGlzLmN1cnJlbnRPcmRlci52YXJWYWx1ZSk7XG4gICAgICAgIGJ0bi5hcHBlbmRDaGlsZChiYWRnZSk7XG4gICAgICB9XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnJlbW92ZVRpbGVGcm9tUmFpbChpZHgpKTtcbiAgICAgIHRoaXMuZWxSYWlsLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckNob2ljZXMoKTogdm9pZCB7XG4gICAgLy8gQnVpbGQgNCBjbGVhbiBxdWljay1waWNrIGFuc3dlciBjaG9pY2VzIGFyb3VuZCB0aGUgdGFyZ2V0ICYgcGxheWVyJ3MgZXZhbHVhdGVkIHZhbHVlXG4gICAgY29uc3QgY2FuZGlkYXRlcyA9IG5ldyBTZXQ8bnVtYmVyPigpO1xuICAgIGNhbmRpZGF0ZXMuYWRkKHRoaXMuY3VycmVudE9yZGVyLnRhcmdldFZhbHVlKTtcblxuICAgIGNvbnN0IHBhcnNlZCA9IHBhcnNlQmx1ZXByaW50KHRoaXMucGxhY2VkVGlsZXMpO1xuICAgIGlmIChwYXJzZWQub2sgJiYgcGFyc2VkLmV2YWx1YXRlKSB7XG4gICAgICBjb25zdCB2ID0gcGFyc2VkLmV2YWx1YXRlKHRoaXMuY3VycmVudE9yZGVyLnZhclZhbHVlKTtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUodikgJiYgTnVtYmVyLmlzSW50ZWdlcih2KSkge1xuICAgICAgICBjYW5kaWRhdGVzLmFkZCh2KTtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKHRoaXMuY3VycmVudE9yZGVyLmludmVydGVkVHJhcEZuKSB7XG4gICAgICBjb25zdCB0cmFwVmFsID0gdGhpcy5jdXJyZW50T3JkZXIuaW52ZXJ0ZWRUcmFwRm4odGhpcy5jdXJyZW50T3JkZXIudmFyVmFsdWUpO1xuICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZSh0cmFwVmFsKSAmJiBOdW1iZXIuaXNJbnRlZ2VyKHRyYXBWYWwpKSB7XG4gICAgICAgIGNhbmRpZGF0ZXMuYWRkKHRyYXBWYWwpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IG9mZnNldHMgPSBbMiwgLTIsIDMsIC0zLCA0LCAxLCAtMSwgNV07XG4gICAgZm9yIChjb25zdCBvZmYgb2Ygb2Zmc2V0cykge1xuICAgICAgaWYgKGNhbmRpZGF0ZXMuc2l6ZSA+PSA0KSBicmVhaztcbiAgICAgIGNvbnN0IGNhbmQgPSB0aGlzLmN1cnJlbnRPcmRlci50YXJnZXRWYWx1ZSArIG9mZjtcbiAgICAgIGlmIChjYW5kID49IDAgfHwgdGhpcy5jdXJyZW50T3JkZXIudGFyZ2V0VmFsdWUgPCAwKSB7XG4gICAgICAgIGNhbmRpZGF0ZXMuYWRkKGNhbmQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIGNvbnN0IHNvcnRlZCA9IEFycmF5LmZyb20oY2FuZGlkYXRlcykuc2xpY2UoMCwgNCkuc29ydCgoYSwgYikgPT4gYSAtIGIpO1xuXG4gICAgdGhpcy5lbENob2ljZXNSb3cuaW5uZXJIVE1MID0gJzxzcGFuIGNsYXNzPVwiY2hvaWNlcy1sYWJlbFwiPlF1aWNrIHBpY2s6PC9zcGFuPic7XG4gICAgZm9yIChjb25zdCB2YWwgb2Ygc29ydGVkKSB7XG4gICAgICBjb25zdCBjaGlwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBjaGlwLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgIGNoaXAuY2xhc3NOYW1lID0gJ2Nob2ljZS1jaGlwJztcbiAgICAgIGNoaXAudGV4dENvbnRlbnQgPSBTdHJpbmcodmFsKTtcbiAgICAgIGNoaXAuZGF0YXNldC52YWwgPSBTdHJpbmcodmFsKTtcbiAgICAgIGNoaXAuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmlzQnVzeSkgcmV0dXJuO1xuICAgICAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3VpX2NsaWNrJyk7XG4gICAgICAgIHRoaXMuZWxBbnN3ZXJJbnB1dC52YWx1ZSA9IFN0cmluZyh2YWwpO1xuICAgICAgICB0aGlzLnN5bmNDaG9pY2VTZWxlY3Rpb24oKTtcbiAgICAgICAgdGhpcy51cGRhdGVXZWF2ZUJ1dHRvbigpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmVsQ2hvaWNlc1Jvdy5hcHBlbmRDaGlsZChjaGlwKTtcbiAgICB9XG4gICAgdGhpcy5zeW5jQ2hvaWNlU2VsZWN0aW9uKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNDaG9pY2VTZWxlY3Rpb24oKTogdm9pZCB7XG4gICAgY29uc3QgdmFsID0gdGhpcy5lbEFuc3dlcklucHV0LnZhbHVlLnRyaW0oKTtcbiAgICBjb25zdCBjaGlwcyA9IHRoaXMuZWxDaG9pY2VzUm93LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcuY2hvaWNlLWNoaXAnKTtcbiAgICBjaGlwcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgICBjLmNsYXNzTGlzdC50b2dnbGUoJ3NlbGVjdGVkJywgdmFsICE9PSAnJyAmJiBjLmRhdGFzZXQudmFsID09PSB2YWwpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVFdmFsUGFuZWwoKTogdm9pZCB7XG4gICAgY29uc3QgdiA9IHRoaXMuY3VycmVudE9yZGVyLnZhcmlhYmxlO1xuICAgIGNvbnN0IG51bSA9IHRoaXMuY3VycmVudE9yZGVyLnZhclZhbHVlO1xuICAgIHRoaXMuZWxCdG5QbHVnLnRleHRDb250ZW50ID0gdGhpcy5wbHVnZ2VkID8gYFBsdWdnZWQgJHt2fSA9ICR7bnVtfSBcdTI3MTNgIDogYFBsdWcgJHt2fSA9ICR7bnVtfWA7XG4gICAgdGhpcy5lbEJ0blBsdWcuY2xhc3NMaXN0LnRvZ2dsZSgnZG9uZScsIHRoaXMucGx1Z2dlZCk7XG5cbiAgICBpZiAodGhpcy5wbGFjZWRUaWxlcy5sZW5ndGggPT09IDApIHtcbiAgICAgIHRoaXMuZWxFdmFsRXhwclRleHQudGV4dENvbnRlbnQgPSAnQnVpbGQgc3RyaXAgZmlyc3QnO1xuICAgICAgdGhpcy5lbEV2YWxTdGF0dXMudGV4dENvbnRlbnQgPSAnU3RlcCAxOiBQbGFjZSBleHByZXNzaW9uIHRpbGVzJztcbiAgICB9IGVsc2UgaWYgKCF0aGlzLnBsdWdnZWQpIHtcbiAgICAgIHRoaXMuZWxFdmFsRXhwclRleHQudGV4dENvbnRlbnQgPSBgJHtmb3JtYXRCbHVlcHJpbnQodGhpcy5wbGFjZWRUaWxlcyl9ID1gO1xuICAgICAgdGhpcy5lbEV2YWxTdGF0dXMudGV4dENvbnRlbnQgPSBgQ2xpY2sgb3IgZHJhZyBcIlBsdWcgJHt2fSA9ICR7bnVtfVwiYDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lbEV2YWxFeHByVGV4dC50ZXh0Q29udGVudCA9IGAke2Zvcm1hdEJsdWVwcmludCh0aGlzLnBsYWNlZFRpbGVzLCBudW0pfSA9YDtcbiAgICAgIHRoaXMuZWxFdmFsU3RhdHVzLnRleHRDb250ZW50ID0gJ0VudGVyIHJlc3VsdCAmIHByZXNzIFdlYXZlISc7XG4gICAgfVxuXG4gICAgdGhpcy51cGRhdGVXZWF2ZUJ1dHRvbigpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVXZWF2ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBoYXNBbnN3ZXIgPSB0aGlzLmVsQW5zd2VySW5wdXQudmFsdWUudHJpbSgpICE9PSAnJyAmJiBOdW1iZXIuaXNGaW5pdGUoTnVtYmVyKHRoaXMuZWxBbnN3ZXJJbnB1dC52YWx1ZSkpO1xuICAgIGNvbnN0IGNhbldlYXZlID1cbiAgICAgICF0aGlzLmlzQnVzeSAmJlxuICAgICAgIXRoaXMuYXdhaXRpbmdSZWN5Y2xlICYmXG4gICAgICAhdGhpcy5hd2FpdGluZ05leHQgJiZcbiAgICAgIHRoaXMucGxhY2VkVGlsZXMubGVuZ3RoID4gMCAmJlxuICAgICAgdGhpcy5wbHVnZ2VkICYmXG4gICAgICBoYXNBbnN3ZXI7XG4gICAgdGhpcy5lbEJ0bldlYXZlLmRpc2FibGVkID0gIWNhbldlYXZlO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyV2VhdmUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuZWxCdG5XZWF2ZS5kaXNhYmxlZCB8fCB0aGlzLmlzQnVzeSkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuXG4gICAgY29uc3Qgc3VibWl0dGVkID0gTnVtYmVyKHRoaXMuZWxBbnN3ZXJJbnB1dC52YWx1ZS50cmltKCkpO1xuICAgIGNvbnN0IHJlc3VsdCA9IGNoZWNrTG9vbVN1Ym1pc3Npb24oXG4gICAgICB0aGlzLmN1cnJlbnRPcmRlcixcbiAgICAgIHRoaXMucGxhY2VkVGlsZXMsXG4gICAgICB0aGlzLnBsdWdnZWQsXG4gICAgICBzdWJtaXR0ZWRcbiAgICApO1xuXG4gICAgLy8gU3BlbmQgdGhyZWFkIGZvciB0aGlzIHdlYXZlIGF0dGVtcHRcbiAgICB0aGlzLnRocmVhZCA9IE1hdGgubWF4KDAsIHRoaXMudGhyZWFkIC0gdGhpcy5jdXJyZW50T3JkZXIudGhyZWFkQ29zdCk7XG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIHRoaXMuaXNCdXN5ID0gdHJ1ZTtcbiAgICB0aGlzLmVsQnRuV2VhdmUuZGlzYWJsZWQgPSB0cnVlO1xuICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG5cbiAgICB0aGlzLnNjZW5lLnN0YXJ0V2VhdmUoe1xuICAgICAgc3VjY2VzczogcmVzdWx0LnN1Y2Nlc3MsXG4gICAgICBwYWxldHRlOiB0aGlzLmN1cnJlbnRPcmRlci5wYWxldHRlLFxuICAgICAgbW90aWY6IHRoaXMuY3VycmVudE9yZGVyLm1vdGlmLFxuICAgICAgZmFpbFN0eWxlOiByZXN1bHQuZmFpbFN0eWxlLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLmlzQnVzeSA9IGZhbHNlO1xuICAgICAgICBpZiAocmVzdWx0LnN1Y2Nlc3MpIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVdlYXZlU3VjY2VzcyhyZXN1bHQudGl0bGUsIHJlc3VsdC5tZXNzYWdlKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZVdlYXZlRmFpbHVyZShyZXN1bHQudGl0bGUsIHJlc3VsdC5tZXNzYWdlKTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlV2VhdmVTdWNjZXNzKHRpdGxlOiBzdHJpbmcsIG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd2VhdmVfc3VjY2VzcycpO1xuICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gTWF0aC5tYXgodGhpcy5iZXN0U3RyZWFrLCB0aGlzLnN0cmVhayk7XG4gICAgdGhpcy5jb21wbGV0ZWRDb3VudCArPSAxO1xuICAgIGNvbnN0IHN0cmVha0JvbnVzID0gdGhpcy5zdHJlYWsgPiAxID8gKHRoaXMuc3RyZWFrIC0gMSkgKiAxNSA6IDA7XG4gICAgY29uc3QgZWFybmVkQ29pbnMgPSB0aGlzLmN1cnJlbnRPcmRlci5yZXdhcmRDb2lucyArIHN0cmVha0JvbnVzO1xuICAgIHRoaXMuY29pbnMgKz0gZWFybmVkQ29pbnM7XG4gICAgLy8gUmVwbGVuaXNoIHRocmVhZCBzdXBwbHkgb24gc3VjY2Vzc2Z1bCBvcmRlciBkZWxpdmVyeVxuICAgIHRoaXMudGhyZWFkID0gTWF0aC5taW4oMTIwLCB0aGlzLnRocmVhZCArIHRoaXMuY3VycmVudE9yZGVyLnRocmVhZENvc3QgKyAxMCk7XG4gICAgdGhpcy5hd2FpdGluZ05leHQgPSB0cnVlO1xuICAgIHRoaXMudXBkYXRlSHVkKCk7XG4gICAgdGhpcy5vblNhdmUodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG5cbiAgICBjb25zdCBib251c1RleHQgPSBzdHJlYWtCb251cyA+IDAgPyBgICgrJHtzdHJlYWtCb251c30gc3RyZWFrIGJvbnVzISlgIDogJyc7XG4gICAgdGhpcy5zaG93RmVlZGJhY2soXG4gICAgICAnc3VjY2VzcycsXG4gICAgICB0aXRsZSxcbiAgICAgIGAke21lc3NhZ2V9IEVhcm5lZCArJHtlYXJuZWRDb2luc30gY29pbnMke2JvbnVzVGV4dH1gLFxuICAgICAgW1xuICAgICAgICB7XG4gICAgICAgICAgbGFiZWw6ICdOZXh0IE9yZGVyIFx1MjE5MicsXG4gICAgICAgICAgdmFyaWFudDogJ3ByaW1hcnknLFxuICAgICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgICAgICAgIHRoaXMubG9hZE9yZGVyKHRoaXMub3JkZXJJbmRleCArIDEsIHRydWUpO1xuICAgICAgICAgICAgdGhpcy5vblNhdmUodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgIF1cbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVXZWF2ZUZhaWx1cmUodGl0bGU6IHN0cmluZywgbWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd3ZWF2ZV9mYWlsJyk7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYXdhaXRpbmdSZWN5Y2xlID0gdHJ1ZTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMub25TYXZlKHRoaXMuZ2V0U2F2ZVNuYXBzaG90KCkpO1xuXG4gICAgY29uc3QgcmVmdW5kID0gTWF0aC5tYXgoNiwgTWF0aC5yb3VuZCh0aGlzLmN1cnJlbnRPcmRlci50aHJlYWRDb3N0ICogMC42KSk7XG4gICAgdGhpcy5zaG93RmVlZGJhY2soJ2Vycm9yJywgdGl0bGUsIG1lc3NhZ2UsIFtcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6IGBSZWN5Y2xlIFRhcGVzdHJ5ICgrJHtyZWZ1bmR9IFRocmVhZClgLFxuICAgICAgICB2YXJpYW50OiAncmVjeWNsZScsXG4gICAgICAgIG9uQ2xpY2s6ICgpID0+IHtcbiAgICAgICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3JlY3ljbGVfcnVzdGxlJyk7XG4gICAgICAgICAgdGhpcy5pc0J1c3kgPSB0cnVlO1xuICAgICAgICAgIHRoaXMuaGlkZUZlZWRiYWNrKCk7XG4gICAgICAgICAgdGhpcy5zY2VuZS5zdGFydFJlY3ljbGUoKCkgPT4ge1xuICAgICAgICAgICAgdGhpcy5pc0J1c3kgPSBmYWxzZTtcbiAgICAgICAgICAgIHRoaXMuYXdhaXRpbmdSZWN5Y2xlID0gZmFsc2U7XG4gICAgICAgICAgICB0aGlzLnRocmVhZCA9IE1hdGgubWluKDEyMCwgdGhpcy50aHJlYWQgKyByZWZ1bmQpO1xuICAgICAgICAgICAgaWYgKHRoaXMudGhyZWFkIDwgdGhpcy5jdXJyZW50T3JkZXIudGhyZWFkQ29zdCkge1xuICAgICAgICAgICAgICB0aGlzLnRocmVhZCA9IHRoaXMuY3VycmVudE9yZGVyLnRocmVhZENvc3QgKyAxMDsgLy8gV29ya3Nob3AgcmVzZXJ2ZSBzYWZldHkgbmV0XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgICAgICAgICAgdGhpcy51cGRhdGVXZWF2ZUJ1dHRvbigpO1xuICAgICAgICAgICAgdGhpcy5vblNhdmUodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG4gICAgICAgICAgfSk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ1NraXAgT3JkZXInLFxuICAgICAgICB2YXJpYW50OiAnc2Vjb25kYXJ5JyxcbiAgICAgICAgb25DbGljazogKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICAgICAgICB0aGlzLnRocmVhZCA9IE1hdGgubWF4KHRoaXMudGhyZWFkLCA0MCk7XG4gICAgICAgICAgdGhpcy5sb2FkT3JkZXIodGhpcy5vcmRlckluZGV4ICsgMSwgdHJ1ZSk7XG4gICAgICAgICAgdGhpcy5vblNhdmUodGhpcy5nZXRTYXZlU25hcHNob3QoKSk7XG4gICAgICAgIH0sXG4gICAgICB9LFxuICAgIF0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93RmVlZGJhY2soXG4gICAga2luZDogJ3N1Y2Nlc3MnIHwgJ2Vycm9yJyxcbiAgICB0aXRsZTogc3RyaW5nLFxuICAgIGJvZHk6IHN0cmluZyxcbiAgICBhY3Rpb25zOiBBcnJheTx7IGxhYmVsOiBzdHJpbmc7IHZhcmlhbnQ6ICdwcmltYXJ5JyB8ICdyZWN5Y2xlJyB8ICdzZWNvbmRhcnknOyBvbkNsaWNrOiAoKSA9PiB2b2lkIH0+XG4gICk6IHZvaWQge1xuICAgIHRoaXMuZWxGZWVkYmFjay5jbGFzc05hbWUgPSBgbG9vbS1mZWVkYmFjayB2aXNpYmxlICR7a2luZH1gO1xuICAgIHRoaXMuZWxGZWVkYmFja1RpdGxlLnRleHRDb250ZW50ID0gdGl0bGU7XG4gICAgdGhpcy5lbEZlZWRiYWNrQm9keS50ZXh0Q29udGVudCA9IGJvZHk7XG4gICAgdGhpcy5lbEZlZWRiYWNrQWN0aW9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGNvbnN0IGFjdCBvZiBhY3Rpb25zKSB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGFjdGlvbi1idG4gJHthY3QudmFyaWFudH1gO1xuICAgICAgYnRuLnRleHRDb250ZW50ID0gYWN0LmxhYmVsO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgYWN0Lm9uQ2xpY2spO1xuICAgICAgdGhpcy5lbEZlZWRiYWNrQWN0aW9ucy5hcHBlbmRDaGlsZChidG4pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGlkZUZlZWRiYWNrKCk6IHZvaWQge1xuICAgIHRoaXMuZWxGZWVkYmFjay5jbGFzc05hbWUgPSAnbG9vbS1mZWVkYmFjayc7XG4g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
