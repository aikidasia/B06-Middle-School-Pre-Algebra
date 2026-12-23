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

  // ../tmp/pf-build-phaser-shim-ATSlZE/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-ATSlZE/phaser-global-shim.cjs"(exports, module) {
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
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "linear_blueprint_press_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/bgm_blueprint.mp3",
        clunk: "assets/audio/sfx_clunk.wav",
        chime: "assets/audio/sfx_chime.wav",
        steam: "assets/audio/sfx_steam.wav",
        tick: "assets/audio/sfx_tick.wav",
        snap: "assets/audio/sfx_snap.wav",
        flip: "assets/audio/sfx_flip.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var sound = new SoundController();

  // src/scenes/BootScene.ts
  var BootScene = class extends import_phaser.default.Scene {
    constructor() {
      super({ key: "BootScene" });
    }
    preload() {
      this.load.image("blueprint_workbench", "assets/backgrounds/blueprint_workbench.png");
      this.load.image("hydraulic_clamp", "assets/sprites/hydraulic_clamp.png");
      this.load.image("beam_segment", "assets/sprites/beam_segment.png");
      this.load.image("multiplier_puck", "assets/sprites/multiplier_puck.png");
      this.load.image("steam_nozzle", "assets/sprites/steam_nozzle.png");
    }
    create() {
      if (!this.textures.exists("steam_puff")) {
        const tex = this.textures.createCanvas("steam_puff", 64, 64);
        if (tex) {
          const ctx = tex.getContext();
          const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
          grad.addColorStop(0, "rgba(220, 250, 255, 0.95)");
          grad.addColorStop(0.4, "rgba(56, 217, 245, 0.55)");
          grad.addColorStop(0.75, "rgba(20, 140, 200, 0.18)");
          grad.addColorStop(1, "rgba(10, 40, 80, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 64, 64);
          tex.refresh();
        }
      }
      void sound.preload();
      const launch = () => {
        this.scene.start("WorkbenchScene");
      };
      if (document.fonts && document.fonts.load) {
        Promise.race([
          Promise.all([
            document.fonts.load("400 16px ChakraPetch"),
            document.fonts.load("700 24px ChakraPetch"),
            document.fonts.load("700 24px SpaceMono")
          ]).then(() => document.fonts.ready),
          new Promise((resolve) => setTimeout(resolve, 600))
        ]).then(launch);
      } else {
        launch();
      }
    }
  };

  // src/scenes/WorkbenchScene.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/math/rational.ts
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }
  function rat(n, d = 1) {
    if (d === 0) throw new Error("Division by zero in rat()");
    if (n === 0) return { n: 0, d: 1 };
    const sign = d < 0 ? -1 : 1;
    const nn = Math.round(n) * sign;
    const dd = Math.abs(Math.round(d));
    const g = gcd(nn, dd);
    return { n: nn / g, d: dd / g };
  }
  function ratMul(a, b) {
    return rat(a.n * b.n, a.d * b.d);
  }
  function ratDiv(a, b) {
    return rat(a.n * b.d, a.d * b.n);
  }
  function ratAbs(a) {
    return { n: Math.abs(a.n), d: a.d };
  }
  function ratEq(a, b) {
    return a.n === b.n && a.d === b.d;
  }
  function ratToNumber(a) {
    return a.n / a.d;
  }
  function ratIsInt(a) {
    return a.d === 1;
  }
  function ratSign(a) {
    return a.n < 0 ? -1 : 1;
  }
  function ratFormat(a) {
    const sign = a.n < 0 ? "\u2212" : "";
    const absN = Math.abs(a.n);
    if (a.d === 1) return `${sign}${absN}`;
    return `${sign}${absN}/${a.d}`;
  }
  function ratMagFormat(a) {
    const absN = Math.abs(a.n);
    if (a.d === 1) return `${absN}`;
    return `${absN}/${a.d}`;
  }
  function formatXTerm(coef, explicitPlus = false) {
    if (coef.n === 0) return "0";
    const sign = coef.n < 0 ? "\u2212" : explicitPlus ? "+" : "";
    const absN = Math.abs(coef.n);
    if (coef.d === 1) {
      if (absN === 1) return `${sign}x`;
      return `${sign}${absN}x`;
    }
    return `${sign}${absN}/${coef.d}x`;
  }
  function formatConstTerm(val, explicitPlus = false) {
    if (val.n === 0) return "0";
    const sign = val.n < 0 ? "\u2212" : explicitPlus ? "+" : "";
    return `${sign}${ratMagFormat(val)}`;
  }
  function formatLinearExpr(xCoef, cVal) {
    const xPart = formatXTerm(xCoef, false);
    if (cVal.n === 0) return xPart;
    const op = cVal.n < 0 ? " \u2212 " : " + ";
    return `${xPart}${op}${ratMagFormat(cVal)}`;
  }
  function formatFactoredExpr(mult, innerX, innerC) {
    return `${ratFormat(mult)}(${formatLinearExpr(innerX, innerC)})`;
  }
  function uniqueSortedMags(list) {
    const out = [];
    for (const item of list) {
      const m = ratAbs(item);
      if (m.n === 0) continue;
      if (!out.some((existing) => ratEq(existing, m))) {
        out.push(m);
      }
    }
    out.sort((a, b) => ratToNumber(a) - ratToNumber(b));
    return out;
  }

  // src/math/puzzles.ts
  function buildExpandPuzzle(orderNumber, multiplier, innerX, innerC) {
    const targetX = ratMul(multiplier, innerX);
    const targetC = ratMul(multiplier, innerC);
    const absTX = ratAbs(targetX);
    const absTC = ratAbs(targetC);
    const absIX = ratAbs(innerX);
    const absIC = ratAbs(innerC);
    const rawMags1 = [
      absTX,
      absIX,
      rat(Math.max(1, absTX.n + absTX.d), absTX.d),
      rat(Math.max(1, absTX.n - absTX.d), absTX.d),
      ratMul(absTX, rat(2, 1)),
      rat(absTX.n + 1, absTX.d),
      rat(Math.max(1, absTX.n + 2), absTX.d)
    ];
    const magOptions1 = uniqueSortedMags(rawMags1).slice(0, 6);
    if (!magOptions1.some((m) => ratEq(m, absTX))) {
      magOptions1.push(absTX);
      magOptions1.sort((a, b) => a.n / a.d - b.n / b.d);
    }
    const rawMags2 = [
      absTC,
      absIC,
      rat(Math.max(1, absTC.n + absTC.d), absTC.d),
      rat(Math.max(1, absTC.n - absTC.d), absTC.d),
      rat(absTC.n + 2, absTC.d),
      rat(Math.max(1, absTC.n + 3), absTC.d)
    ];
    const magOptions2 = uniqueSortedMags(rawMags2).slice(0, 6);
    if (!magOptions2.some((m) => ratEq(m, absTC))) {
      magOptions2.push(absTC);
      magOptions2.sort((a, b) => a.n / a.d - b.n / b.d);
    }
    const idx1 = Math.max(0, magOptions1.findIndex((m) => ratEq(m, absIX)));
    const idx2 = Math.max(0, magOptions2.findIndex((m) => ratEq(m, absIC)));
    let initSign1 = ratSign(innerX);
    let initMagIdx1 = idx1;
    if (ratEq(magOptions1[initMagIdx1], absTX) && initSign1 === ratSign(targetX)) {
      initMagIdx1 = (initMagIdx1 + 1) % magOptions1.length;
    }
    let initSign2 = ratSign(innerC);
    let initMagIdx2 = idx2;
    if (ratEq(magOptions2[initMagIdx2], absTC) && initSign2 === ratSign(targetC)) {
      initSign2 = initSign2 === 1 ? -1 : 1;
    }
    return {
      id: `exp_${orderNumber}`,
      type: "expand",
      orderNumber,
      label: formatFactoredExpr(multiplier, innerX, innerC),
      multiplier,
      innerX,
      innerC,
      targetX,
      targetC,
      magOptions1,
      magOptions2,
      initSign1,
      initMagIdx1,
      initSign2,
      initMagIdx2
    };
  }
  function buildFactorPuzzle(orderNumber, origX, origC, targetGcf, candidateMagnitudes, preferNegative = false) {
    const cands = uniqueSortedMags([rat(1, 1), targetGcf, ...candidateMagnitudes]);
    return {
      id: `fac_${orderNumber}`,
      type: "factor",
      orderNumber,
      label: formatLinearExpr(origX, origC),
      origX,
      origC,
      targetGcf: ratAbs(targetGcf),
      preferNegative,
      candidateMagnitudes: cands,
      initMagIdx: 0
      // Starts at 1 (uncompressed)
    };
  }
  var CURRICULUM = [
    // 1. Clean positive distribution warm-up
    { type: "expand", m: rat(3), ix: rat(2), ic: rat(4) },
    // 2. Classic negative multiplier with sign flip: -3(2x - 5) -> -6x + 15
    { type: "expand", m: rat(-3), ix: rat(2), ic: rat(-5) },
    // 3. Classic integer GCF factoring: 12x - 18 -> 6(2x - 3)
    { type: "factor", ox: rat(12), oc: rat(-18), gcf: rat(6), cands: [rat(2), rat(3), rat(6), rat(9)] },
    // 4. Negative times negative x-term: -4(-2x + 3) -> 8x - 12
    { type: "expand", m: rat(-4), ix: rat(-2), ic: rat(3) },
    // 5. Positive fractional multiplier: 1/2(4x - 6) -> 2x - 3
    { type: "expand", m: rat(1, 2), ix: rat(4), ic: rat(-6) },
    // 6. Negative leading term GCF: -8x + 12 -> -4(2x - 3) or 4(-2x + 3)
    { type: "factor", ox: rat(-8), oc: rat(12), gcf: rat(4), cands: [rat(2), rat(4), rat(6), rat(8)], preferNeg: true },
    // 7. Negative fractional multiplier: -2/3(6x + 9) -> -4x - 6
    { type: "expand", m: rat(-2, 3), ix: rat(6), ic: rat(9) },
    // 8. Fractional GCF extraction: 1/2 x - 3/2 -> 1/2(x - 3)
    { type: "factor", ox: rat(1, 2), oc: rat(-3, 2), gcf: rat(1, 2), cands: [rat(1, 2), rat(1), rat(3, 2), rat(3)] },
    // 9. Negative quarter fraction with double flip: -1/4(8x - 12) -> -2x + 3
    { type: "expand", m: rat(-1, 4), ix: rat(8), ic: rat(-12) },
    // 10. Mixed rational GCF: 3/2 x - 3 -> 3/2(x - 2)
    { type: "factor", ox: rat(3, 2), oc: rat(-3), gcf: rat(3, 2), cands: [rat(1, 2), rat(1), rat(3, 2), rat(3)] },
    // 11. Improper rational multiplier: -3/2(4x - 6) -> -6x + 9
    { type: "expand", m: rat(-3, 2), ix: rat(4), ic: rat(-6) },
    // 12. Larger integer GCF: 18x - 24 -> 6(3x - 4)
    { type: "factor", ox: rat(18), oc: rat(-24), gcf: rat(6), cands: [rat(2), rat(3), rat(6), rat(8), rat(12)] }
  ];
  function getPuzzleForOrder(orderNumber, mode) {
    const pool = mode === "mixed" ? CURRICULUM : CURRICULUM.filter((spec) => spec.type === mode);
    if (orderNumber <= pool.length) {
      const spec = pool[orderNumber - 1];
      if (spec.type === "expand") {
        return buildExpandPuzzle(orderNumber, spec.m, spec.ix, spec.ic);
      }
      return buildFactorPuzzle(orderNumber, spec.ox, spec.oc, spec.gcf, spec.cands, Boolean(spec.preferNeg));
    }
    const seed = orderNumber * 2654435761;
    const pick = (arr, offset) => arr[Math.abs(seed + offset * 97) % arr.length];
    const wantExpand = mode === "expand" ? true : mode === "factor" ? false : orderNumber % 2 === 1;
    if (wantExpand) {
      const mults = [
        rat(-3),
        rat(-4),
        rat(-5),
        rat(1, 2),
        rat(-1, 2),
        rat(2, 3),
        rat(-2, 3),
        rat(-3, 4),
        rat(3, 2)
      ];
      const m = mults[Math.abs(orderNumber * 7) % mults.length];
      const scale = m.d;
      const ix = rat(pick([1, 2, 3, -2, -3], 1) * scale);
      const ic = rat(pick([-3, -2, 2, 3, -4, 4], 2) * scale);
      return buildExpandPuzzle(orderNumber, m, ix, ic);
    } else {
      const gcfVal = pick([3, 4, 5, 6, 8], 3);
      let a = pick([2, 3, 4, 5], 4);
      let b = pick([-3, -5, 3, -7, 5], 5);
      while (gcd(a, b) !== 1) {
        b += b > 0 ? 1 : -1;
      }
      const leadNeg = orderNumber % 3 === 0 ? -1 : 1;
      const ox = rat(leadNeg * gcfVal * a);
      const oc = rat(gcfVal * b);
      const cands = [rat(2), rat(3), rat(gcfVal), rat(gcfVal * 2)];
      if (gcfVal % 2 === 0 && gcfVal > 2) cands.push(rat(gcfVal / 2));
      return buildFactorPuzzle(orderNumber, ox, oc, rat(gcfVal), cands, leadNeg < 0);
    }
  }
  function evaluateFactorAttempt(puzzle, extracted) {
    const innerX = ratDiv(puzzle.origX, extracted);
    const innerC = ratDiv(puzzle.origC, extracted);
    const absExt = ratAbs(extracted);
    if (ratEq(absExt, rat(1))) {
      return { valid: false, reason: "unit", innerX, innerC };
    }
    if (ratEq(absExt, puzzle.targetGcf)) {
      return { valid: true, reason: "ok", innerX, innerC };
    }
    if (ratIsInt(innerX) && ratIsInt(innerC)) {
      return { valid: false, reason: "not_gcf", innerX, innerC };
    }
    return { valid: false, reason: "not_divisible", innerX, innerC };
  }

  // src/scenes/WorkbenchScene.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestShipped: 0,
    bestStreak: 0
  };
  var WorkbenchScene = class extends import_phaser2.default.Scene {
    // Lifecycle & state
    screenState = "title";
    shiftMode = "mixed";
    saveData = { ...DEFAULT_SAVE };
    orderNumber = 1;
    score = 0;
    shipped = 0;
    streak = 0;
    maxStreak = 0;
    pressure = 0;
    // 0..100
    currentPuzzle = null;
    lockedTransition = false;
    hintDismissedExpand = false;
    hintDismissedFactor = false;
    // Expand mode interactive state
    puckProgress = 0;
    // 0..1 along multiplier rail
    term1Reached = false;
    term2Reached = false;
    sign1 = 1;
    magIdx1 = 0;
    sign2 = 1;
    magIdx2 = 0;
    activeCell = 1;
    signFlipFlash1 = 0;
    signFlipFlash2 = 0;
    // Factor mode interactive state
    factorIdx = 0;
    factorSign = 1;
    // Visual animation timers
    animTime = 0;
    clampOffset = 0;
    // >0 clamps open, <0 clamps slam inward
    beamSlideX = 0;
    crackAlpha = 0;
    shakeTimer = 0;
    successFlash = 0;
    feedbackText = "";
    feedbackColor = "#38e8ff";
    feedbackTimer = 0;
    draggingRail = false;
    // Layout geometry (updated in layout())
    vw = 1280;
    vh = 720;
    compact = false;
    railLeft = 240;
    railRight = 920;
    railY = 230;
    workbenchCenterX = 640;
    workbenchCenterY = 390;
    boxW = 540;
    boxH = 190;
    // Display objects
    bgImage;
    bgOverlayGfx;
    nozzles = [];
    beamSprite;
    clampLeft;
    clampRight;
    puckSprite;
    workbenchGfx;
    crackGfx;
    steamParticles = [];
    // Dynamic text layers
    uiTexts = /* @__PURE__ */ new Map();
    hudGfx;
    overlayGfx;
    hitRegions = [];
    // Event cleanup
    onResizeBound;
    onKeyDownBound;
    constructor() {
      super({ key: "WorkbenchScene" });
    }
    init() {
      this.screenState = "title";
      this.orderNumber = 1;
      this.score = 0;
      this.shipped = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.pressure = 0;
      this.currentPuzzle = null;
      this.puckProgress = 0;
      this.term1Reached = false;
      this.term2Reached = false;
      this.crackAlpha = 0;
      this.shakeTimer = 0;
      this.successFlash = 0;
      this.feedbackText = "";
      this.feedbackTimer = 0;
      this.lockedTransition = false;
      this.draggingRail = false;
      this.steamParticles = [];
      this.hitRegions = [];
      this.uiTexts.clear();
    }
    create() {
      this.vw = this.scale.width;
      this.vh = this.scale.height;
      this.bgImage = this.add.image(this.vw / 2, this.vh / 2, "blueprint_workbench").setDepth(0);
      this.bgOverlayGfx = this.add.graphics().setDepth(1);
      this.nozzles = [
        this.add.image(0, 0, "steam_nozzle").setDepth(18),
        this.add.image(0, 0, "steam_nozzle").setFlipX(true).setDepth(18),
        this.add.image(0, 0, "steam_nozzle").setFlipY(true).setDepth(18),
        this.add.image(0, 0, "steam_nozzle").setFlipX(true).setFlipY(true).setDepth(18)
      ];
      this.beamSprite = this.add.image(this.vw / 2, this.vh / 2, "beam_segment").setDepth(4);
      this.workbenchGfx = this.add.graphics().setDepth(6);
      this.crackGfx = this.add.graphics().setDepth(9);
      this.clampLeft = this.add.image(0, 0, "hydraulic_clamp").setDepth(8);
      this.clampRight = this.add.image(0, 0, "hydraulic_clamp").setFlipX(true).setDepth(8);
      this.puckSprite = this.add.image(0, 0, "multiplier_puck").setDepth(12);
      this.hudGfx = this.add.graphics().setDepth(14);
      this.overlayGfx = this.add.graphics().setDepth(24);
      loadState("linear_blueprint_press_save", DEFAULT_SAVE).then((loaded) => {
        this.saveData = {
          schemaVersion: 1,
          highScore: Number.isFinite(loaded?.highScore) ? loaded.highScore : 0,
          bestShipped: Number.isFinite(loaded?.bestShipped) ? loaded.bestShipped : 0,
          bestStreak: Number.isFinite(loaded?.bestStreak) ? loaded.bestStreak : 0
        };
        this.redrawAll();
      });
      this.input.on("pointerdown", (pointer) => {
        sound.unlockAndStartBgm();
        this.handlePointerDown(pointer.x, pointer.y);
      });
      this.input.on("pointermove", (pointer) => {
        if (this.draggingRail && pointer.isDown) {
          this.updateRailFromPointer(pointer.x);
        }
      });
      this.input.on("pointerup", () => {
        this.draggingRail = false;
      });
      this.onKeyDownBound = (ev) => this.handleKeyDown(ev);
      window.addEventListener("keydown", this.onKeyDownBound);
      this.onResizeBound = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onKeyDownBound) window.removeEventListener("keydown", this.onKeyDownBound);
      });
      this.layout(this.vw, this.vh);
      this.redrawAll();
    }
    // ---------------------------------------------------------------------------
    // Public API for window.game handle & deterministic simulation
    // ---------------------------------------------------------------------------
    getSnapshot() {
      const lives = Math.max(0, 3 - Math.floor((this.pressure + 1) / 34));
      return {
        screen: this.screenState,
        score: this.score,
        lives,
        pressure: Math.round(this.pressure),
        orderNumber: this.orderNumber,
        shipped: this.shipped,
        streak: this.streak,
        highScore: this.saveData.highScore,
        mode: this.shiftMode,
        puzzleType: this.currentPuzzle?.type ?? null,
        puzzleLabel: this.currentPuzzle?.label ?? "",
        player: {
          puckProgress: Math.round(this.puckProgress * 100) / 100,
          term1Reached: this.term1Reached,
          term2Reached: this.term2Reached,
          locked: this.lockedTransition
        }
      };
    }
    stepSimulation(dtSeconds) {
      const steps = Math.max(1, Math.round(dtSeconds * 60));
      const dt = dtSeconds / steps;
      for (let i = 0; i < steps; i++) {
        this.updateSimulation(dt);
      }
    }
    startShift(mode) {
      sound.unlockAndStartBgm();
      if (mode) this.shiftMode = mode;
      this.screenState = "playing";
      this.orderNumber = 1;
      this.score = 0;
      this.shipped = 0;
      this.streak = 0;
      this.maxStreak = 0;
      this.pressure = 0;
      this.lockedTransition = false;
      this.crackAlpha = 0;
      this.feedbackTimer = 0;
      this.feedbackText = "";
      this.loadOrder(1);
      sound.play("clunk", { volume: 0.55, rate: 1.1 });
      this.redrawAll();
    }
    solveCurrentForTest() {
      if (this.screenState !== "playing" || !this.currentPuzzle || this.lockedTransition) return;
      if (this.currentPuzzle.type === "expand") {
        const p = this.currentPuzzle;
        this.puckProgress = 1;
        this.term1Reached = true;
        this.term2Reached = true;
        this.sign1 = ratSign(p.targetX);
        this.magIdx1 = Math.max(0, p.magOptions1.findIndex((m) => ratEq(m, { n: Math.abs(p.targetX.n), d: p.targetX.d })));
        this.sign2 = ratSign(p.targetC);
        this.magIdx2 = Math.max(0, p.magOptions2.findIndex((m) => ratEq(m, { n: Math.abs(p.targetC.n), d: p.targetC.d })));
        this.submitPress();
      } else {
        const p = this.currentPuzzle;
        this.factorIdx = Math.max(0, p.candidateMagnitudes.findIndex((m) => ratEq(m, p.targetGcf)));
        this.factorSign = p.preferNegative ? -1 : 1;
        this.puckProgress = this.factorIdx / Math.max(1, p.candidateMagnitudes.length - 1);
        this.submitPress();
      }
    }
    // ---------------------------------------------------------------------------
    // Order loading & Puzzle Logic
    // ---------------------------------------------------------------------------
    loadOrder(num) {
      this.orderNumber = num;
      const puzzle = getPuzzleForOrder(num, this.shiftMode);
      this.currentPuzzle = puzzle;
      this.lockedTransition = false;
      this.clampOffset = 0;
      this.beamSlideX = 0;
      this.crackAlpha = 0;
      if (puzzle.type === "expand") {
        this.puckProgress = 0;
        this.term1Reached = false;
        this.term2Reached = false;
        this.sign1 = puzzle.initSign1;
        this.magIdx1 = puzzle.initMagIdx1;
        this.sign2 = puzzle.initSign2;
        this.magIdx2 = puzzle.initMagIdx2;
        this.activeCell = 1;
        this.signFlipFlash1 = 0;
        this.signFlipFlash2 = 0;
      } else {
        this.factorIdx = puzzle.initMagIdx;
        this.factorSign = 1;
        this.puckProgress = 0;
        this.term1Reached = true;
        this.term2Reached = true;
      }
    }
    getExpandSelectedTerms(p) {
      const m1 = p.magOptions1[this.magIdx1] ?? rat(1);
      const m2 = p.magOptions2[this.magIdx2] ?? rat(1);
      return {
        xVal: { n: this.sign1 * m1.n, d: m1.d },
        cVal: { n: this.sign2 * m2.n, d: m2.d }
      };
    }
    getFactorExtracted(p) {
      const mag = p.candidateMagnitudes[this.factorIdx] ?? rat(1);
      return { n: this.factorSign * mag.n, d: mag.d };
    }
    submitPress() {
      if (this.screenState !== "playing" || !this.currentPuzzle || this.lockedTransition) return;
      if (this.currentPuzzle.type === "expand") {
        const p = this.currentPuzzle;
        if (!this.term1Reached || !this.term2Reached) {
          const msg = !this.term1Reached ? "SLIDE MULTIPLIER PUCK ACROSS BOTH TERMS FIRST!" : "BEAM SNAPPED! FORGOT TO DISTRIBUTE TO TERM 2!";
          this.triggerError(msg);
          return;
        }
        const { xVal, cVal } = this.getExpandSelectedTerms(p);
        const okX = ratEq(xVal, p.targetX);
        const okC = ratEq(cVal, p.targetC);
        if (okX && okC) {
          this.triggerSuccess();
          return;
        }
        const magOkX = xVal.d === p.targetX.d && Math.abs(xVal.n) === Math.abs(p.targetX.n);
        const magOkC = cVal.d === p.targetC.d && Math.abs(cVal.n) === Math.abs(p.targetC.n);
        if (!okC && magOkC) {
          const sM = p.multiplier.n < 0 ? "(\u2212)" : "(+)";
          const sC = p.innerC.n < 0 ? "(\u2212)" : "(+)";
          const sRes = p.targetC.n < 0 ? "(\u2212)" : "(+)";
          this.triggerError(`SIGN FLIP ERROR ON TERM 2: ${sM} \xD7 ${sC} = ${sRes}`);
        } else if (!okX && magOkX) {
          const sM = p.multiplier.n < 0 ? "(\u2212)" : "(+)";
          const sX = p.innerX.n < 0 ? "(\u2212)" : "(+)";
          const sRes = p.targetX.n < 0 ? "(\u2212)" : "(+)";
          this.triggerError(`SIGN FLIP ERROR ON TERM 1: ${sM} \xD7 ${sX} = ${sRes}`);
        } else if (!okC && ratEq(cVal, p.innerC)) {
          this.triggerError("BEAM SNAPPED! MULTIPLY TERM 2 BY THE OUTER FACTOR!");
        } else if (!okX) {
          this.triggerError("TERM 1 CALIBRATION MISMATCH \u2014 CHECK RATIONAL PRODUCT");
        } else {
          this.triggerError("TERM 2 CALIBRATION MISMATCH \u2014 CHECK RATIONAL PRODUCT");
        }
      } else {
        const p = this.currentPuzzle;
        const ext = this.getFactorExtracted(p);
        const evalRes = evaluateFactorAttempt(p, ext);
        if (evalRes.valid) {
          this.triggerSuccess();
        } else if (evalRes.reason === "unit") {
          this.triggerError("SLIDE GCF EXTRACTOR TO PULL OUT A COMMON FACTOR!");
        } else if (evalRes.reason === "not_gcf") {
          this.triggerError("NOT FULLY FACTORED \u2014 PULL A LARGER GREATEST COMMON FACTOR!");
        } else {
          this.triggerError(`${ratFormat(ext)} DOES NOT DIVIDE BOTH TERMS CLEANLY!`);
        }
      }
    }
    triggerSuccess() {
      this.lockedTransition = true;
      this.shipped += 1;
      this.streak += 1;
      if (this.streak > this.maxStreak) this.maxStreak = this.streak;
      const streakBonus = Math.min(4, this.streak);
      const points = 100 * streakBonus;
      this.score += points;
      let extraNote = "";
      if (this.streak % 3 === 0 && this.pressure > 0) {
        this.pressure = Math.max(0, this.pressure - 20);
        extraNote = " \u2022 VENTED -20% PRESSURE";
        this.spawnSteamBurst(0.45);
      }
      if (this.score > this.saveData.highScore || this.shipped > this.saveData.bestShipped || this.maxStreak > this.saveData.bestStreak) {
        this.saveData = {
          schemaVersion: 1,
          highScore: Math.max(this.saveData.highScore, this.score),
          bestShipped: Math.max(this.saveData.bestShipped, this.shipped),
          bestStreak: Math.max(this.saveData.bestStreak, this.maxStreak)
        };
        void saveState("linear_blueprint_press_save", this.saveData);
      }
      this.successFlash = 1;
      this.clampOffset = -28;
      this.feedbackText = `BEAM LOCKED & SHIPPED!  +${points}${extraNote}`;
      this.feedbackColor = "#4ade80";
      this.feedbackTimer = 1.5;
      sound.play("clunk", { volume: 0.78 });
      this.time.delayedCall(120, () => {
        sound.play("chime", { volume: 0.65 });
      });
      if (this.currentPuzzle?.type === "expand") this.hintDismissedExpand = true;
      if (this.currentPuzzle?.type === "factor") this.hintDismissedFactor = true;
      this.time.delayedCall(950, () => {
        if (this.screenState === "playing") {
          this.loadOrder(this.orderNumber + 1);
          this.redrawAll();
        }
      });
    }
    triggerError(message) {
      this.streak = 0;
      this.pressure = Math.min(100, this.pressure + 34);
      this.crackAlpha = 1;
      this.shakeTimer = 0.36;
      this.feedbackText = message;
      this.feedbackColor = "#fb7185";
      this.feedbackTimer = 2.6;
      sound.play("snap", { volume: 0.72 });
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(25);
      }
      if (this.pressure >= 100) {
        this.lockedTransition = true;
        this.feedbackText = "PRESSURE OVERLOAD! EMERGENCY STEAM RELEASE!";
        this.feedbackColor = "#f43f5e";
        this.feedbackTimer = 2.2;
        sound.play("steam", { volume: 0.85 });
        this.spawnSteamBurst(1);
        this.time.delayedCall(1250, () => {
          if (this.screenState === "playing") {
            this.screenState = "gameover";
            this.lockedTransition = false;
            this.redrawAll();
          }
        });
      } else {
        this.spawnSteamBurst(0.32);
      }
    }
    spawnSteamBurst(intensity) {
      const countPerCorner = Math.round(18 * intensity);
      const corners = [
        { x: 38, y: 38, dx: 1, dy: 0.85 },
        { x: this.vw - 38, y: 38, dx: -1, dy: 0.85 },
        { x: 38, y: this.vh - 38, dx: 1, dy: -0.85 },
        { x: this.vw - 38, y: this.vh - 38, dx: -1, dy: -0.85 }
      ];
      for (const c of corners) {
        for (let i = 0; i < countPerCorner; i++) {
          const spread = (Math.random() - 0.5) * 0.75;
          const angle = Math.atan2(c.dy, c.dx) + spread;
          const speed = (170 + Math.random() * 290) * (0.6 + 0.5 * intensity);
          const sprite = this.add.image(c.x, c.y, "steam_puff").setDepth(21).setBlendMode(import_phaser2.default.BlendModes.ADD).setAlpha(0.85);
          const startScale = 0.4 + Math.random() * 0.5;
          sprite.setScale(startScale);
          this.steamParticles.push({
            sprite,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.65,
            startScale,
            endScale: startScale + 1.8 + Math.random() * 1.4
          });
        }
      }
    }
    // ---------------------------------------------------------------------------
    // Input Handling (Pointer + Keyboard)
    // ---------------------------------------------------------------------------
    handlePointerDown(x, y) {
      for (let i = this.hitRegions.length - 1; i >= 0; i--) {
        const r = this.hitRegions[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
          r.onClick();
          this.redrawAll();
          return;
        }
      }
      if (this.screenState === "playing" && !this.lockedTransition) {
        const railHitPadY = this.compact ? 34 : 44;
        if (x >= this.railLeft - 44 && x <= this.railRight + 44 && Math.abs(y - this.railY) <= railHitPadY) {
          this.draggingRail = true;
          this.updateRailFromPointer(x);
          this.redrawAll();
        }
      }
    }
    updateRailFromPointer(pointerX) {
      if (!this.currentPuzzle || this.lockedTransition) return;
      const t = import_phaser2.default.Math.Clamp(
        (pointerX - this.railLeft) / Math.max(1, this.railRight - this.railLeft),
        0,
        1
      );
      if (this.currentPuzzle.type === "expand") {
        const prev1 = this.term1Reached;
        const prev2 = this.term2Reached;
        this.puckProgress = t;
        if (t >= 0.42 && !this.term1Reached) {
          this.term1Reached = true;
          this.hintDismissedExpand = true;
          sound.play("tick", { volume: 0.5, rate: 1 });
          if (this.currentPuzzle.multiplier.n < 0) {
            this.signFlipFlash1 = 1;
            sound.play("flip", { volume: 0.45 });
          }
        }
        if (t >= 0.8 && !this.term2Reached) {
          this.term2Reached = true;
          this.activeCell = 2;
          sound.play("tick", { volume: 0.55, rate: 1.25 });
          if (this.currentPuzzle.multiplier.n < 0) {
            this.signFlipFlash2 = 1;
            sound.play("flip", { volume: 0.5 });
          }
        }
        if (prev1 !== this.term1Reached || prev2 !== this.term2Reached) {
          this.redrawAll();
        }
      } else {
        const count = this.currentPuzzle.candidateMagnitudes.length;
        const idx = Math.round(t * (count - 1));
        if (idx !== this.factorIdx) {
          this.factorIdx = idx;
          this.puckProgress = idx / Math.max(1, count - 1);
          this.hintDismissedFactor = true;
          sound.play("tick", { volume: 0.55, rate: 0.9 + idx * 0.12 });
          this.redrawAll();
        }
      }
    }
    handleKeyDown(ev) {
      if (ev.key === "m" || ev.key === "M") {
        sound.unlockAndStartBgm();
        sound.toggleMute();
        this.redrawAll();
        return;
      }
      if (this.screenState === "title") {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this.startShift();
        }
        return;
      }
      if (this.screenState === "gameover") {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          this.startShift();
        }
        return;
      }
      if (this.screenState !== "playing" || !this.currentPuzzle || this.lockedTransition) return;
      sound.unlockAndStartBgm();
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        this.submitPress();
        this.redrawAll();
        return;
      }
      if (this.currentPuzzle.type === "expand") {
        const p = this.currentPuzzle;
        if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
          ev.preventDefault();
          const nextT = this.puckProgress < 0.45 ? 0.5 : 1;
          this.updateRailFromPointer(this.railLeft + nextT * (this.railRight - this.railLeft));
          this.redrawAll();
        } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
          ev.preventDefault();
          const nextT = this.puckProgress > 0.7 ? 0.5 : 0;
          this.puckProgress = nextT;
          this.redrawAll();
        } else if (ev.key === "1") {
          this.activeCell = 1;
          this.redrawAll();
        } else if (ev.key === "2" || ev.key === "Tab") {
          ev.preventDefault();
          this.activeCell = this.activeCell === 1 ? 2 : 1;
          this.redrawAll();
        } else if (ev.key === "ArrowUp" || ev.key === "w" || ev.key === "W") {
          ev.preventDefault();
          this.stepExpandCell(this.activeCell, 1, p);
        } else if (ev.key === "ArrowDown" || ev.key === "s" || ev.key === "S") {
          ev.preventDefault();
          this.stepExpandCell(this.activeCell, -1, p);
        } else if (ev.key === "f" || ev.key === "F" || ev.key === "-") {
          this.flipExpandSign(this.activeCell);
        }
      } else {
        const p = this.currentPuzzle;
        const maxIdx = p.candidateMagnitudes.length - 1;
        if (ev.key === "ArrowRight" || ev.key === "d" || ev.key === "D") {
          ev.preventDefault();
          if (this.factorIdx < maxIdx) {
            this.factorIdx += 1;
            this.puckProgress = this.factorIdx / Math.max(1, maxIdx);
            this.hintDismissedFactor = true;
            sound.play("tick", { volume: 0.55, rate: 0.9 + this.factorIdx * 0.12 });
            this.redrawAll();
          }
        } else if (ev.key === "ArrowLeft" || ev.key === "a" || ev.key === "A") {
          ev.preventDefault();
          if (this.factorIdx > 0) {
            this.factorIdx -= 1;
            this.puckProgress = this.factorIdx / Math.max(1, maxIdx);
            sound.play("tick", { volume: 0.55, rate: 0.9 + this.factorIdx * 0.12 });
            this.redrawAll();
          }
        } else if (ev.key === "f" || ev.key === "F" || ev.key === "ArrowUp" || ev.key === "ArrowDown" || ev.key === "-") {
          ev.preventDefault();
          this.factorSign = this.factorSign === 1 ? -1 : 1;
          sound.play("flip", { volume: 0.55 });
          this.redrawAll();
        }
      }
    }
    stepExpandCell(cell, delta, p) {
      if (cell === 1 && !this.term1Reached) return;
      if (cell === 2 && !this.term2Reached) return;
      this.activeCell = cell;
      if (cell === 1) {
        const len = p.magOptions1.length;
        this.magIdx1 = import_phaser2.default.Math.Clamp(this.magIdx1 + delta, 0, len - 1);
      } else {
        const len = p.magOptions2.length;
        this.magIdx2 = import_phaser2.default.Math.Clamp(this.magIdx2 + delta, 0, len - 1);
      }
      sound.play("tick", { volume: 0.5, rate: delta > 0 ? 1.15 : 0.9 });
      this.redrawAll();
    }
    flipExpandSign(cell) {
      if (cell === 1 && !this.term1Reached) return;
      if (cell === 2 && !this.term2Reached) return;
      this.activeCell = cell;
      if (cell === 1) {
        this.sign1 = this.sign1 === 1 ? -1 : 1;
        this.signFlipFlash1 = 0.85;
      } else {
        this.sign2 = this.sign2 === 1 ? -1 : 1;
        this.signFlipFlash2 = 0.85;
      }
      sound.play("flip", { volume: 0.55 });
      this.redrawAll();
    }
    // ---------------------------------------------------------------------------
    // Responsive Layout
    // ---------------------------------------------------------------------------
    layout(w, h) {
      this.vw = Math.max(320, w);
      this.vh = Math.max(320, h);
      this.compact = this.vh < 500 || this.vw < 720;
      const bgScale = Math.max(this.vw / 2048, this.vh / 1024);
      this.bgImage.setPosition(this.vw / 2, this.vh / 2).setScale(bgScale);
      const nozzleScale = this.compact ? 0.24 : 0.34;
      const nOff = this.compact ? 26 : 38;
      this.nozzles[0].setPosition(nOff, nOff).setScale(nozzleScale);
      this.nozzles[1].setPosition(this.vw - nOff, nOff).setScale(nozzleScale);
      this.nozzles[2].setPosition(nOff, this.vh - nOff).setScale(nozzleScale);
      this.nozzles[3].setPosition(this.vw - nOff, this.vh - nOff).setScale(nozzleScale);
      this.workbenchCenterX = this.vw / 2;
      const topHudH = this.compact ? 44 : 58;
      const specH = this.compact ? 40 : 54;
      const bottomH = this.compact ? 54 : 68;
      const usableTop = topHudH + specH + (this.compact ? 12 : 22);
      const usableBot = this.vh - bottomH - (this.compact ? 10 : 18);
      const usableH = Math.max(150, usableBot - usableTop);
      this.boxW = Math.min(this.vw - (this.compact ? 170 : 280), this.compact ? 460 : 620);
      this.boxW = Math.max(260, this.boxW);
      this.boxH = Math.min(usableH * 0.62, this.compact ? 128 : 200);
      if (this.currentPuzzle?.type === "factor") {
        this.workbenchCenterY = usableTop + usableH * 0.38;
        this.railY = usableTop + usableH * 0.84;
        this.railLeft = this.workbenchCenterX - this.boxW * 0.42;
        this.railRight = this.workbenchCenterX + this.boxW * 0.28;
      } else {
        this.railY = usableTop + usableH * 0.16;
        this.workbenchCenterY = usableTop + usableH * 0.62;
        this.railLeft = this.workbenchCenterX - this.boxW * 0.56;
        this.railRight = this.workbenchCenterX + this.boxW * 0.25;
      }
      this.redrawAll();
    }
    // ---------------------------------------------------------------------------
    // Per-Frame Update
    // ---------------------------------------------------------------------------
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.updateSimulation(dt);
    }
    updateSimulation(dt) {
      this.animTime += dt;
      if (this.signFlipFlash1 > 0) this.signFlipFlash1 = Math.max(0, this.signFlipFlash1 - dt * 2.2);
      if (this.signFlipFlash2 > 0) this.signFlipFlash2 = Math.max(0, this.signFlipFlash2 - dt * 2.2);
      if (this.successFlash > 0) this.successFlash = Math.max(0, this.successFlash - dt * 1.8);
      if (this.shakeTimer > 0) this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.crackAlpha > 0 && !this.lockedTransition) {
        this.crackAlpha = Math.max(0, this.crackAlpha - dt * 0.45);
      }
      if (this.feedbackTimer > 0) {
        this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
        if (this.feedbackTimer === 0) this.feedbackText = "";
      }
      if (this.lockedTransition && this.pressure < 100) {
        this.clampOffset = import_phaser2.default.Math.Linear(this.clampOffset, -24, Math.min(1, dt * 14));
        if (this.successFlash < 0.55) {
          this.beamSlideX += dt * 900;
        }
      } else {
        const targetClamp = this.currentPuzzle?.type === "factor" ? -this.puckProgress * 22 : 0;
        this.clampOffset = import_phaser2.default.Math.Linear(this.clampOffset, targetClamp, Math.min(1, dt * 10));
        this.beamSlideX = import_phaser2.default.Math.Linear(this.beamSlideX, 0, Math.min(1, dt * 12));
      }
      for (let i = this.steamParticles.length - 1; i >= 0; i--) {
        const p = this.steamParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.sprite.destroy();
          this.steamParticles.splice(i, 1);
          continue;
        }
        const prog = p.life / p.maxLife;
        p.sprite.x += p.vx * dt * (1 - prog * 0.5);
        p.sprite.y += p.vy * dt * (1 - prog * 0.5);
        p.sprite.setScale(import_phaser2.default.Math.Linear(p.startScale, p.endScale, prog));
        p.sprite.setAlpha((1 - prog) * 0.78);
      }
      this.drawAnimatedEffects();
    }
    // ---------------------------------------------------------------------------
    // Text Pool Helper
    // ---------------------------------------------------------------------------
    getText(key, x, y, content, style, depth = 15, originX = 0.5, originY = 0.5) {
      let txt = this.uiTexts.get(key);
      if (!txt) {
        txt = this.add.text(x, y, content, style).setDepth(depth).setOrigin(originX, originY);
        this.uiTexts.set(key, txt);
      } else {
        txt.setPosition(x, y);
        txt.setText(content);
        txt.setStyle(style);
        txt.setDepth(depth);
        txt.setOrigin(originX, originY);
        txt.setVisible(true);
      }
      return txt;
    }
    hideAllTexts() {
      for (const txt of this.uiTexts.values()) {
        txt.setVisible(false);
      }
    }
    addHit(id, x, y, w, h, onClick) {
      this.hitRegions.push({ id, x, y, w, h, onClick });
    }
    // ---------------------------------------------------------------------------
    // Full UI & Workbench Render
    // ---------------------------------------------------------------------------
    redrawAll() {
      const topHudH = this.compact ? 44 : 58;
      const specH = this.compact ? 40 : 54;
      const bottomH = this.compact ? 54 : 68;
      const usableTop = topHudH + specH + (this.compact ? 12 : 22);
      const usableBot = this.vh - bottomH - (this.compact ? 10 : 18);
      const usableH = Math.max(150, usableBot - usableTop);
      if (this.currentPuzzle?.type === "factor") {
        this.workbenchCenterY = usableTop + usableH * 0.37;
        this.railY = usableTop + usableH * 0.84;
        this.railLeft = this.workbenchCenterX - this.boxW * 0.44;
        this.railRight = this.workbenchCenterX + this.boxW * 0.24;
      } else {
        this.railY = usableTop + usableH * 0.15;
        this.workbenchCenterY = usableTop + usableH * 0.62;
        this.railLeft = this.workbenchCenterX - this.boxW * 0.58;
        this.railRight = this.workbenchCenterX + this.boxW * 0.25;
      }
      this.hitRegions = [];
      this.hideAllTexts();
      this.workbenchGfx.clear();
      this.hudGfx.clear();
      this.overlayGfx.clear();
      this.positionHardware();
      if (this.screenState === "playing" && this.currentPuzzle) {
        this.puckSprite.setVisible(true);
        this.drawTopHud(topHudH);
        this.drawSpecBanner(topHudH, specH);
        if (this.currentPuzzle.type === "expand") {
          this.drawExpandWorkbench(this.currentPuzzle);
        } else {
          this.drawFactorWorkbench(this.currentPuzzle);
        }
        this.drawBottomActionBar(bottomH);
      } else if (this.screenState === "title") {
        this.puckSprite.setVisible(false);
        this.drawTitleOverlay();
      } else if (this.screenState === "gameover") {
        this.puckSprite.setVisible(false);
        this.drawTopHud(topHudH);
        this.drawGameOverOverlay();
      }
      this.drawAnimatedEffects();
    }
    positionHardware() {
      const shakeX = this.shakeTimer > 0 ? Math.sin(this.animTime * 70) * 6 * (this.shakeTimer / 0.36) : 0;
      const shakeY = this.shakeTimer > 0 ? Math.cos(this.animTime * 62) * 4 * (this.shakeTimer / 0.36) : 0;
      const cx = this.workbenchCenterX + shakeX;
      const cy = this.workbenchCenterY + shakeY;
      const beamScaleX = this.boxW * 1.04 / 512;
      const beamScaleY = Math.min(beamScaleX * 1.25, this.boxH * 0.95 / 140);
      this.beamSprite.setPosition(cx + this.beamSlideX, cy).setScale(beamScaleX, beamScaleY).setAlpha(this.screenState === "title" ? 0.55 : 0.88);
      const clampScale = this.boxH * 1.08 / 248;
      const halfW = this.boxW / 2 + (this.compact ? 22 : 34) + this.clampOffset;
      this.clampLeft.setPosition(cx - halfW, cy).setScale(clampScale);
      this.clampRight.setPosition(cx + halfW, cy).setScale(clampScale);
      const puckX = import_phaser2.default.Math.Linear(this.railLeft, this.railRight, this.puckProgress);
      const puckScale = this.compact ? 0.22 : 0.28;
      this.puckSprite.setPosition(puckX, this.railY).setScale(puckScale);
    }
    drawTopHud(topH) {
      const g = this.hudGfx;
      const padX = this.compact ? 64 : 88;
      g.fillStyle(398114, 0.88);
      g.fillRect(0, 0, this.vw, topH);
      g.lineStyle(1.5, 2282478, 0.45);
      g.lineBetween(0, topH, this.vw, topH);
      const orderStr = `ORDER #${String(this.orderNumber).padStart(2, "0")}`;
      const modeStr = this.currentPuzzle?.type === "factor" ? "COMPRESS GCF" : "UNFOLD SPEC";
      const modeCol = this.currentPuzzle?.type === "factor" ? 3718648 : 2282478;
      this.getText(
        "hud_order",
        padX,
        topH / 2,
        orderStr,
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "14px" : "17px",
          color: "#e0f2fe"
        },
        16,
        0,
        0.5
      );
      const pillX = padX + (this.compact ? 94 : 118);
      const pillW = this.compact ? 104 : 126;
      const pillH = this.compact ? 22 : 26;
      g.fillStyle(modeCol, 0.16);
      g.fillRoundedRect(pillX, topH / 2 - pillH / 2, pillW, pillH, 5);
      g.lineStyle(1.2, modeCol, 0.8);
      g.strokeRoundedRect(pillX, topH / 2 - pillH / 2, pillW, pillH, 5);
      this.getText(
        "hud_mode",
        pillX + pillW / 2,
        topH / 2,
        modeStr,
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "11px" : "13px",
          color: "#67e8f9"
        },
        16
      );
      const statsX = this.vw * 0.5;
      const statText = this.compact ? `SHIPPED ${this.shipped}  \u2022  SCORE ${this.score}` : `SHIPPED: ${this.shipped}   \u2022   SCORE: ${this.score}   \u2022   STREAK \xD7${Math.max(1, this.streak)}`;
      this.getText(
        "hud_stats",
        statsX,
        topH / 2,
        statText,
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "12px" : "15px",
          color: "#bae6fd"
        },
        16
      );
      const muteSize = this.compact ? 32 : 36;
      const muteX = this.vw - padX - muteSize;
      const muteY = topH / 2 - muteSize / 2;
      g.fillStyle(992573, 0.92);
      g.fillRoundedRect(muteX, muteY, muteSize, muteSize, 6);
      g.lineStyle(1.2, 3718648, 0.65);
      g.strokeRoundedRect(muteX, muteY, muteSize, muteSize, 6);
      this.getText(
        "hud_mute",
        muteX + muteSize / 2,
        topH / 2,
        sound.isMuted() ? "MUTE" : "SFX",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "10px" : "11px",
          color: sound.isMuted() ? "#fb7185" : "#67e8f9"
        },
        16
      );
      this.addHit("btn_mute", muteX - 6, muteY - 6, muteSize + 12, muteSize + 12, () => {
        sound.toggleMute();
      });
      const gaugeW = this.compact ? 96 : 138;
      const gaugeH = this.compact ? 14 : 18;
      const gaugeX = muteX - gaugeW - (this.compact ? 10 : 16);
      const gaugeY = topH / 2 - gaugeH / 2 + (this.compact ? 4 : 5);
      this.getText(
        "hud_press_lbl",
        gaugeX,
        gaugeY - (this.compact ? 9 : 11),
        `PRESSURE ${Math.round(this.pressure)}%`,
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "10px" : "11px",
          color: this.pressure >= 67 ? "#fb7185" : this.pressure >= 34 ? "#fbbf24" : "#7dd3fc"
        },
        16,
        0,
        0.5
      );
      g.fillStyle(596267, 1);
      g.fillRoundedRect(gaugeX, gaugeY, gaugeW, gaugeH, 4);
      const fillRatio = import_phaser2.default.Math.Clamp(this.pressure / 100, 0, 1);
      if (fillRatio > 0) {
        const pColor = this.pressure >= 67 ? 16007006 : this.pressure >= 34 ? 16096779 : 2282478;
        g.fillStyle(pColor, 0.92);
        g.fillRoundedRect(gaugeX + 2, gaugeY + 2, (gaugeW - 4) * fillRatio, gaugeH - 4, 3);
      }
      g.lineStyle(1.2, 3718648, 0.65);
      g.strokeRoundedRect(gaugeX, gaugeY, gaugeW, gaugeH, 4);
      g.lineStyle(1, 398114, 0.85);
      g.lineBetween(gaugeX + gaugeW / 3, gaugeY, gaugeX + gaugeW / 3, gaugeY + gaugeH);
      g.lineBetween(gaugeX + gaugeW * 2 / 3, gaugeY, gaugeX + gaugeW * 2 / 3, gaugeY + gaugeH);
    }
    drawSpecBanner(topH, specH) {
      if (!this.currentPuzzle) return;
      const g = this.workbenchGfx;
      const cy = topH + specH / 2 + (this.compact ? 6 : 10);
      const plateW = Math.min(this.vw - 120, this.compact ? 420 : 560);
      g.fillStyle(530732, 0.9);
      g.fillRoundedRect(this.vw / 2 - plateW / 2, cy - specH / 2, plateW, specH, 8);
      g.lineStyle(1.5, 2282478, 0.7);
      g.strokeRoundedRect(this.vw / 2 - plateW / 2, cy - specH / 2, plateW, specH, 8);
      const directive = this.currentPuzzle.type === "expand" ? "UNFOLD SPEC:" : "FACTOR GCF:";
      this.getText(
        "spec_dir",
        this.vw / 2 - plateW / 2 + 16,
        cy,
        directive,
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "12px" : "15px",
          color: "#7dd3fc"
        },
        16,
        0,
        0.5
      );
      this.getText(
        "spec_expr",
        this.vw / 2 + (this.compact ? 36 : 48),
        cy,
        this.currentPuzzle.label,
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "20px" : "28px",
          color: "#f0f9ff"
        },
        16
      );
    }
    drawExpandWorkbench(p) {
      const g = this.workbenchGfx;
      const cx = this.workbenchCenterX;
      const cy = this.workbenchCenterY;
      const halfW = this.boxW / 2;
      const halfH = this.boxH / 2;
      const cellW = this.boxW / 2;
      const cell1X = cx - cellW / 2;
      const cell2X = cx + cellW / 2;
      g.fillStyle(464165, 0.92);
      g.fillRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);
      g.lineStyle(1.5, 2282478, 0.55);
      g.strokeRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);
      const puckX = import_phaser2.default.Math.Linear(this.railLeft, this.railRight, this.puckProgress);
      g.fillStyle(2282478, 0.35);
      g.fillRoundedRect(this.railLeft - 14, this.railY - 5, Math.max(12, puckX - this.railLeft + 14), 10, 5);
      const notch1X = import_phaser2.default.Math.Linear(this.railLeft, this.railRight, 0.48);
      const notch2X = import_phaser2.default.Math.Linear(this.railLeft, this.railRight, 0.95);
      g.fillStyle(this.term1Reached ? 2282478 : 3359061, 1);
      g.fillCircle(notch1X, this.railY, 6);
      g.fillStyle(this.term2Reached ? 2282478 : 3359061, 1);
      g.fillCircle(notch2X, this.railY, 6);
      this.getText(
        "puck_val",
        puckX,
        this.railY,
        ratFormat(p.multiplier),
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "15px" : "19px",
          color: "#ffffff",
          stroke: "#041221",
          strokeThickness: 4
        },
        15
      );
      if (!this.term2Reached) {
        this.getText(
          "rail_cue",
          this.railRight + (this.compact ? 34 : 46),
          this.railY,
          "SLIDE \u2794",
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "11px" : "13px",
            color: "#38e8ff"
          },
          15,
          0,
          0.5
        );
      }
      const dockX = this.railLeft;
      const dockY = this.railY + 18;
      const boxTopY = cy - halfH;
      if (this.term1Reached) {
        this.drawNeonArc(g, dockX, dockY, cell1X, boxTopY + 4, 2282478, this.signFlipFlash1 > 0);
      }
      if (this.term2Reached) {
        this.drawNeonArc(g, dockX, dockY, cell2X, boxTopY + 4, 3718648, this.signFlipFlash2 > 0);
      }
      g.fillStyle(464165, 0.84);
      g.fillRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
      g.lineStyle(2, 2282478, 0.78);
      g.strokeRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
      g.lineStyle(1.5, 2282478, 0.45);
      g.lineBetween(cx, cy - halfH + 8, cx, cy + halfH - 8);
      const actLeft = this.activeCell === 1 ? cx - halfW + 4 : cx + 4;
      g.lineStyle(2, 6809849, 0.55);
      g.strokeRoundedRect(actLeft, cy - halfH + 4, cellW - 8, this.boxH - 8, 7);
      const { xVal, cVal } = this.getExpandSelectedTerms(p);
      this.drawExpandCell(1, cell1X, cy, cellW, this.boxH, p.multiplier, p.innerX, xVal, this.term1Reached, this.signFlipFlash1, p);
      this.drawExpandCell(2, cell2X, cy, cellW, this.boxH, p.multiplier, p.innerC, cVal, this.term2Reached, this.signFlipFlash2, p);
      if (!this.hintDismissedExpand && this.orderNumber === 1) {
        this.getText(
          "hint_banner",
          cx,
          cy + halfH + (this.compact ? 14 : 20),
          "DRAG PUCK ACROSS BOTH TERMS  \u2022  CALIBRATE SIGN & VALUE  \u2022  PRESS LOCK BEAM",
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "11px" : "13px",
            color: "#7dd3fc"
          },
          16
        );
      }
    }
    drawExpandCell(cellIdx, cellX, cy, cellW, boxH, mult, innerTerm, selectedVal, reached, flipFlash, p) {
      const g = this.workbenchGfx;
      const isX = cellIdx === 1;
      const innerLabel = isX ? formatXTerm(innerTerm) : formatConstTerm(innerTerm, true);
      const topY = cy - boxH / 2 + (this.compact ? 18 : 26);
      const multPrompt = reached ? `${ratFormat(mult)} \xB7 (${innerLabel})` : `TERM ${cellIdx}:  ${innerLabel}`;
      this.getText(
        `cell_top_${cellIdx}`,
        cellX,
        topY,
        multPrompt,
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "12px" : "15px",
          color: reached ? "#7dd3fc" : "#64748b"
        },
        16
      );
      if (reached && mult.n < 0) {
        const badgeColor = flipFlash > 0 ? "#fde047" : "#38bdf8";
        this.getText(
          `cell_flip_${cellIdx}`,
          cellX,
          topY + (this.compact ? 15 : 21),
          innerTerm.n < 0 ? "SIGN FLIP: (\u2212)\xD7(\u2212) = (+)" : "SIGN FLIP: (\u2212)\xD7(+) = (\u2212)",
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "10px" : "12px",
            color: badgeColor
          },
          16
        );
      }
      const outStr = reached ? isX ? formatXTerm(selectedVal, false) : formatConstTerm(selectedVal, true) : "\u2014 LOCKED \u2014";
      this.getText(
        `cell_val_${cellIdx}`,
        cellX,
        cy + (this.compact ? 2 : 4),
        outStr,
        {
          fontFamily: "SpaceMono",
          fontSize: reached ? this.compact ? "24px" : "34px" : this.compact ? "13px" : "16px",
          color: reached ? flipFlash > 0 ? "#fde047" : "#e0f2fe" : "#475569"
        },
        16
      );
      const btnY = cy + boxH / 2 - (this.compact ? 24 : 32);
      const btnH = this.compact ? 30 : 38;
      const btnW = this.compact ? 46 : 56;
      const gap = this.compact ? 8 : 12;
      const totalW = btnW * 3 + gap * 2;
      const startX = cellX - totalW / 2;
      const alpha = reached ? 1 : 0.3;
      const btns = [
        {
          label: "\xB1",
          key: `btn_sign_${cellIdx}`,
          col: 959977,
          fn: () => this.flipExpandSign(cellIdx)
        },
        {
          label: "\u25C0",
          key: `btn_dec_${cellIdx}`,
          col: 1981023,
          fn: () => this.stepExpandCell(cellIdx, -1, p)
        },
        {
          label: "\u25B6",
          key: `btn_inc_${cellIdx}`,
          col: 1981023,
          fn: () => this.stepExpandCell(cellIdx, 1, p)
        }
      ];
      btns.forEach((b, idx) => {
        const bx = startX + idx * (btnW + gap);
        const by = btnY - btnH / 2;
        g.fillStyle(b.col, reached ? 0.35 : 0.14);
        g.fillRoundedRect(bx, by, btnW, btnH, 6);
        g.lineStyle(1.4, 3718648, 0.8 * alpha);
        g.strokeRoundedRect(bx, by, btnW, btnH, 6);
        this.getText(
          b.key,
          bx + btnW / 2,
          btnY,
          b.label,
          {
            fontFamily: "SpaceMono",
            fontSize: this.compact ? "15px" : "18px",
            color: reached ? "#f0f9ff" : "#475569"
          },
          16
        );
        if (reached) {
          const pad = Math.max(0, (44 - btnH) / 2);
          this.addHit(b.key, bx, by - pad, btnW, btnH + pad * 2, b.fn);
        }
      });
    }
    drawFactorWorkbench(p) {
      const g = this.workbenchGfx;
      const cx = this.workbenchCenterX;
      const cy = this.workbenchCenterY;
      const halfW = this.boxW / 2;
      const halfH = this.boxH / 2;
      const extracted = this.getFactorExtracted(p);
      const evalRes = evaluateFactorAttempt(p, extracted);
      g.fillStyle(464165, 0.84);
      g.fillRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
      const borderColor = evalRes.valid ? 4906624 : evalRes.reason === "not_divisible" ? 16096779 : 2282478;
      g.lineStyle(2, borderColor, 0.85);
      g.strokeRoundedRect(cx - halfW, cy - halfH, this.boxW, this.boxH, 10);
      g.lineStyle(1.5, borderColor, 0.4);
      g.lineBetween(cx, cy - halfH + 8, cx, cy + halfH - 8);
      const gcfX = cx - halfW - (this.compact ? 98 : 146);
      const gcfW = this.compact ? 64 : 84;
      const gcfH = this.compact ? 54 : 70;
      g.fillStyle(532536, 0.94);
      g.fillRoundedRect(gcfX - gcfW / 2, cy - gcfH / 2, gcfW, gcfH, 8);
      g.lineStyle(2, borderColor, 0.9);
      g.strokeRoundedRect(gcfX - gcfW / 2, cy - gcfH / 2, gcfW, gcfH, 8);
      this.getText(
        "fac_gcf_lbl",
        gcfX,
        cy - gcfH / 2 + (this.compact ? 12 : 15),
        "GCF",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "10px" : "12px",
          color: "#7dd3fc"
        },
        16
      );
      this.getText(
        "fac_gcf_val",
        gcfX,
        cy + (this.compact ? 7 : 9),
        ratFormat(extracted),
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "20px" : "26px",
          color: evalRes.valid ? "#4ade80" : "#f0f9ff"
        },
        16
      );
      const cellW = this.boxW / 2;
      const cell1X = cx - cellW / 2;
      const cell2X = cx + cellW / 2;
      if (this.factorIdx > 0) {
        this.drawNeonArc(g, cell1X, cy - halfH + 4, gcfX, cy - gcfH / 2 - 2, borderColor, false);
        this.drawNeonArc(g, cell2X, cy - halfH + 4, gcfX, cy - gcfH / 2 - 2, borderColor, false);
      }
      const drawFactorCell = (idx, cellX, orig, inner, isX) => {
        const origStr = isX ? formatXTerm(orig) : formatConstTerm(orig, true);
        const innerStr = isX ? formatXTerm(inner) : formatConstTerm(inner, true);
        const cleanInt = inner.d === 1;
        this.getText(
          `fac_orig_${idx}`,
          cellX,
          cy - halfH + (this.compact ? 22 : 30),
          `${origStr}  \xF7  (${ratFormat(extracted)})`,
          {
            fontFamily: "SpaceMono",
            fontSize: this.compact ? "12px" : "15px",
            color: "#7dd3fc"
          },
          16
        );
        this.getText(
          `fac_res_${idx}`,
          cellX,
          cy + (this.compact ? 6 : 8),
          innerStr,
          {
            fontFamily: "SpaceMono",
            fontSize: this.compact ? "26px" : "36px",
            color: evalRes.valid ? "#86efac" : cleanInt ? "#e0f2fe" : "#fbbf24"
          },
          16
        );
        this.getText(
          `fac_stat_${idx}`,
          cellX,
          cy + halfH - (this.compact ? 16 : 22),
          cleanInt ? "CLEAN INTEGER STRUT" : "FRACTIONAL REMAINDER",
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "10px" : "12px",
            color: cleanInt ? "#38bdf8" : "#f59e0b"
          },
          16
        );
      };
      drawFactorCell(1, cell1X, p.origX, evalRes.innerX, true);
      drawFactorCell(2, cell2X, p.origC, evalRes.innerC, false);
      g.fillStyle(464165, 0.92);
      g.fillRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);
      g.lineStyle(1.5, 2282478, 0.55);
      g.strokeRoundedRect(this.railLeft - 22, this.railY - 12, this.railRight - this.railLeft + 44, 24, 12);
      const count = p.candidateMagnitudes.length;
      p.candidateMagnitudes.forEach((cand, idx) => {
        const t = idx / Math.max(1, count - 1);
        const nx = import_phaser2.default.Math.Linear(this.railLeft, this.railRight, t);
        const selected = idx === this.factorIdx;
        g.fillStyle(selected ? 2282478 : 3359061, 1);
        g.fillCircle(nx, this.railY, selected ? 7 : 5);
        const candLabel = `${this.factorSign < 0 ? "\u2212" : ""}${ratMagFormat(cand)}`;
        this.getText(
          `fac_notch_${idx}`,
          nx,
          this.railY + (this.compact ? 22 : 28),
          candLabel,
          {
            fontFamily: "SpaceMono",
            fontSize: this.compact ? "12px" : "14px",
            color: selected ? "#67e8f9" : "#94a3b8"
          },
          16
        );
        this.addHit(`fac_notch_${idx}`, nx - 24, this.railY - 22, 48, 56, () => {
          if (this.factorIdx !== idx) {
            this.factorIdx = idx;
            this.puckProgress = t;
            this.hintDismissedFactor = true;
            sound.play("tick", { volume: 0.55, rate: 0.9 + idx * 0.12 });
          }
        });
      });
      const puckX = import_phaser2.default.Math.Linear(this.railLeft, this.railRight, this.puckProgress);
      this.getText(
        "puck_val",
        puckX,
        this.railY,
        ratFormat(extracted),
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "14px" : "18px",
          color: "#ffffff",
          stroke: "#041221",
          strokeThickness: 4
        },
        15
      );
      const sBtnW = this.compact ? 84 : 104;
      const sBtnH = this.compact ? 36 : 42;
      const sBtnX = this.railRight + (this.compact ? 34 : 46);
      const sBtnY = this.railY - sBtnH / 2;
      g.fillStyle(959977, 0.28);
      g.fillRoundedRect(sBtnX, sBtnY, sBtnW, sBtnH, 7);
      g.lineStyle(1.5, 3718648, 0.85);
      g.strokeRoundedRect(sBtnX, sBtnY, sBtnW, sBtnH, 7);
      this.getText(
        "fac_sign_btn",
        sBtnX + sBtnW / 2,
        this.railY,
        `\xB1 SIGN (${this.factorSign < 0 ? "\u2212" : "+"})`,
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "11px" : "13px",
          color: "#e0f2fe"
        },
        16
      );
      this.addHit("fac_sign_btn", sBtnX, sBtnY - 4, sBtnW, sBtnH + 8, () => {
        this.factorSign = this.factorSign === 1 ? -1 : 1;
        sound.play("flip", { volume: 0.55 });
      });
      if (!this.hintDismissedFactor) {
        this.getText(
          "hint_banner",
          cx,
          this.railY - (this.compact ? 26 : 34),
          "SLIDE PUCK TO PULL OUT THE GREATEST COMMON FACTOR  \u2022  THEN COMPRESS & SHIP",
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "11px" : "13px",
            color: "#7dd3fc"
          },
          16
        );
      }
    }
    drawNeonArc(g, x0, y0, x1, y1, color, highlight) {
      const midX = (x0 + x1) / 2;
      const archY = Math.min(y0, y1) - (this.compact ? 22 : 34);
      const curve = new import_phaser2.default.Curves.QuadraticBezier(
        new import_phaser2.default.Math.Vector2(x0, y0),
        new import_phaser2.default.Math.Vector2(midX, archY),
        new import_phaser2.default.Math.Vector2(x1, y1)
      );
      const pts = curve.getPoints(20);
      g.lineStyle(highlight ? 8 : 6, highlight ? 16638023 : color, 0.24);
      g.strokePoints(pts, false);
      g.lineStyle(2.4, highlight ? 16707722 : 8246268, 0.95);
      g.strokePoints(pts, false);
      g.fillStyle(highlight ? 16638023 : 6809849, 1);
      g.fillCircle(x1, y1, 4.5);
    }
    drawBottomActionBar(bottomH) {
      if (!this.currentPuzzle) return;
      const g = this.hudGfx;
      const barY = this.vh - bottomH;
      const padX = this.compact ? 64 : 88;
      g.fillStyle(398114, 0.9);
      g.fillRect(0, barY, this.vw, bottomH);
      g.lineStyle(1.5, 2282478, 0.45);
      g.lineBetween(0, barY, this.vw, barY);
      let previewStr = "";
      if (this.currentPuzzle.type === "expand") {
        const { xVal, cVal } = this.getExpandSelectedTerms(this.currentPuzzle);
        const t1 = this.term1Reached ? formatXTerm(xVal, false) : "?x";
        const t2 = this.term2Reached ? cVal.n < 0 ? ` \u2212 ${ratMagFormat(cVal)}` : ` + ${ratMagFormat(cVal)}` : " + ?";
        previewStr = `RESULT:  ${t1}${t2}`;
      } else {
        const ext = this.getFactorExtracted(this.currentPuzzle);
        const evalRes = evaluateFactorAttempt(this.currentPuzzle, ext);
        previewStr = `PACKED:  ${formatFactoredExpr(ext, evalRes.innerX, evalRes.innerC)}`;
      }
      this.getText(
        "bottom_preview",
        padX,
        barY + bottomH / 2,
        previewStr,
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "16px" : "22px",
          color: "#e0f2fe"
        },
        16,
        0,
        0.5
      );
      const btnW = this.compact ? 156 : 210;
      const btnH = this.compact ? 38 : 46;
      const btnX = this.vw - padX - btnW;
      const btnY = barY + (bottomH - btnH) / 2;
      g.fillStyle(561586, 0.92);
      g.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
      g.lineStyle(2, 6809849, 1);
      g.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);
      const ctaLabel = this.currentPuzzle.type === "expand" ? "LOCK BEAM" : "COMPRESS & SHIP";
      this.getText(
        "btn_lock_lbl",
        btnX + btnW / 2,
        btnY + btnH / 2,
        ctaLabel,
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "14px" : "17px",
          color: "#ffffff"
        },
        16
      );
      this.addHit("btn_lock", btnX, btnY - 4, btnW, btnH + 8, () => {
        this.submitPress();
      });
    }
    // ---------------------------------------------------------------------------
    // Title & Game Over Overlays (Diegetic Dark-Blueprint CAD Framing)
    // ---------------------------------------------------------------------------
    drawTitleOverlay() {
      const g = this.overlayGfx;
      g.fillStyle(265496, 0.62);
      g.fillRect(0, 0, this.vw, this.vh);
      const cardW = Math.min(this.vw - 40, this.compact ? 480 : 600);
      const cardH = Math.min(this.vh - 36, this.compact ? 310 : 390);
      const cx = this.vw / 2;
      const cy = this.vh / 2;
      const left = cx - cardW / 2;
      const top = cy - cardH / 2;
      g.fillStyle(464165, 0.94);
      g.fillRoundedRect(left, top, cardW, cardH, 12);
      g.lineStyle(2, 2282478, 0.85);
      g.strokeRoundedRect(left, top, cardW, cardH, 12);
      g.lineStyle(3, 6809849, 1);
      const cl = 18;
      g.lineBetween(left, top + cl, left, top);
      g.lineBetween(left, top, left + cl, top);
      g.lineBetween(left + cardW - cl, top, left + cardW, top);
      g.lineBetween(left + cardW, top, left + cardW, top + cl);
      g.lineBetween(left, top + cardH - cl, left, top + cardH);
      g.lineBetween(left, top + cardH, left + cl, top + cardH);
      g.lineBetween(left + cardW - cl, top + cardH, left + cardW, top + cardH);
      g.lineBetween(left + cardW, top + cardH, left + cardW, top + cardH - cl);
      this.getText(
        "title_kicker",
        cx,
        top + (this.compact ? 32 : 44),
        "STRUCTURAL CAD FACTORY  \u2022  GRADE 7 MATH",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "11px" : "13px",
          color: "#38bdf8"
        },
        26
      );
      this.getText(
        "title_main",
        cx,
        top + (this.compact ? 68 : 92),
        "LINEAR BLUEPRINT PRESS",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "28px" : "40px",
          color: "#f0f9ff"
        },
        26
      );
      this.getText(
        "title_desc",
        cx,
        top + (this.compact ? 108 : 144),
        "Unfold factored beam specs with distributive arcs or pull the\nGreatest Common Factor to compress girders for shipping.",
        {
          fontFamily: "ChakraPetch",
          fontSize: this.compact ? "13px" : "16px",
          color: "#bae6fd",
          align: "center"
        },
        26
      );
      const modes = [
        { id: "mixed", label: "MIXED SHIFT" },
        { id: "expand", label: "EXPAND ONLY" },
        { id: "factor", label: "FACTOR ONLY" }
      ];
      const pillW = this.compact ? 124 : 152;
      const pillH = this.compact ? 34 : 38;
      const pillGap = 12;
      const rowW = pillW * 3 + pillGap * 2;
      const rowX = cx - rowW / 2;
      const pillY = top + (this.compact ? 148 : 196);
      modes.forEach((m, idx) => {
        const px = rowX + idx * (pillW + pillGap);
        const active = this.shiftMode === m.id;
        g.fillStyle(active ? 561586 : 992573, active ? 0.85 : 0.75);
        g.fillRoundedRect(px, pillY, pillW, pillH, 6);
        g.lineStyle(1.5, active ? 6809849 : 3359061, 1);
        g.strokeRoundedRect(px, pillY, pillW, pillH, 6);
        this.getText(
          `mode_${m.id}`,
          px + pillW / 2,
          pillY + pillH / 2,
          m.label,
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "12px" : "14px",
            color: active ? "#ffffff" : "#94a3b8"
          },
          26
        );
        this.addHit(`mode_${m.id}`, px, pillY - 4, pillW, pillH + 8, () => {
          this.shiftMode = m.id;
          sound.play("tick", { volume: 0.45 });
        });
      });
      if (this.saveData.highScore > 0) {
        this.getText(
          "title_record",
          cx,
          pillY + pillH + (this.compact ? 18 : 24),
          `BEST SHIFT: ${this.saveData.highScore} PTS  \u2022  ${this.saveData.bestShipped} BEAMS SHIPPED`,
          {
            fontFamily: "SpaceMono",
            fontSize: this.compact ? "11px" : "13px",
            color: "#67e8f9"
          },
          26
        );
      }
      const btnW = this.compact ? 220 : 260;
      const btnH = this.compact ? 46 : 54;
      const btnX = cx - btnW / 2;
      const btnY = top + cardH - btnH - (this.compact ? 22 : 30);
      g.fillStyle(440020, 0.95);
      g.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
      g.lineStyle(2, 10875900, 1);
      g.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);
      this.getText(
        "btn_start_lbl",
        cx,
        btnY + btnH / 2,
        "START SHIFT",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "18px" : "22px",
          color: "#041221"
        },
        26
      );
      this.addHit("btn_start", btnX, btnY, btnW, btnH, () => {
        this.startShift();
      });
    }
    drawGameOverOverlay() {
      const g = this.overlayGfx;
      g.fillStyle(265496, 0.78);
      g.fillRect(0, 0, this.vw, this.vh);
      const cardW = Math.min(this.vw - 40, this.compact ? 440 : 520);
      const cardH = Math.min(this.vh - 40, this.compact ? 270 : 340);
      const cx = this.vw / 2;
      const cy = this.vh / 2;
      const left = cx - cardW / 2;
      const top = cy - cardH / 2;
      g.fillStyle(595752, 0.96);
      g.fillRoundedRect(left, top, cardW, cardH, 12);
      g.lineStyle(2, 16007006, 0.9);
      g.strokeRoundedRect(left, top, cardW, cardH, 12);
      this.getText(
        "go_kicker",
        cx,
        top + (this.compact ? 30 : 40),
        "PRESSURE OVERLOAD  \u2022  STEAM VENTED",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "12px" : "14px",
          color: "#fb7185"
        },
        26
      );
      this.getText(
        "go_title",
        cx,
        top + (this.compact ? 64 : 84),
        "SHIFT COMPLETE",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "28px" : "38px",
          color: "#f0f9ff"
        },
        26
      );
      this.getText(
        "go_stats",
        cx,
        top + (this.compact ? 128 : 162),
        `BEAMS SHIPPED:  ${this.shipped}
FINAL SCORE:  ${this.score}
BEST SCORE:  ${this.saveData.highScore}   \u2022   MAX STREAK: \xD7${this.maxStreak}`,
        {
          fontFamily: "SpaceMono",
          fontSize: this.compact ? "14px" : "17px",
          color: "#bae6fd",
          align: "center",
          lineSpacing: 8
        },
        26
      );
      const btnW = this.compact ? 200 : 240;
      const btnH = this.compact ? 44 : 52;
      const btnX = cx - btnW / 2;
      const btnY = top + cardH - btnH - (this.compact ? 22 : 28);
      g.fillStyle(440020, 0.95);
      g.fillRoundedRect(btnX, btnY, btnW, btnH, 8);
      g.lineStyle(2, 10875900, 1);
      g.strokeRoundedRect(btnX, btnY, btnW, btnH, 8);
      this.getText(
        "go_restart_lbl",
        cx,
        btnY + btnH / 2,
        "NEW SHIFT",
        {
          fontFamily: "ChakraPetch",
          fontStyle: "bold",
          fontSize: this.compact ? "17px" : "20px",
          color: "#041221"
        },
        26
      );
      this.addHit("btn_restart", btnX, btnY, btnW, btnH, () => {
        this.startShift();
      });
    }
    // ---------------------------------------------------------------------------
    // Per-Frame Animated Overlay (Scanlines, Cracks, Feedback Banner, Hardware Motion)
    // ---------------------------------------------------------------------------
    drawAnimatedEffects() {
      this.positionHardware();
      this.bgOverlayGfx.clear();
      const scanY = this.animTime * 48 % (this.vh + 80) - 40;
      this.bgOverlayGfx.fillStyle(2282478, 0.045);
      this.bgOverlayGfx.fillRect(0, scanY, this.vw, 24);
      this.bgOverlayGfx.lineStyle(1, 2282478, 0.14);
      this.bgOverlayGfx.lineBetween(0, scanY + 12, this.vw, scanY + 12);
      if (this.successFlash > 0) {
        this.bgOverlayGfx.fillStyle(2282478, this.successFlash * 0.18);
        this.bgOverlayGfx.fillRect(0, 0, this.vw, this.vh);
      }
      this.crackGfx.clear();
      if (this.crackAlpha > 0) {
        const cx = this.workbenchCenterX;
        const cy = this.workbenchCenterY;
        this.crackGfx.lineStyle(3.5, 16007006, this.crackAlpha);
        const segs = [
          [cx - 8, cy - this.boxH * 0.42],
          [cx + 14, cy - this.boxH * 0.18],
          [cx - 12, cy + 4],
          [cx + 18, cy + this.boxH * 0.22],
          [cx - 4, cy + this.boxH * 0.44]
        ];
        for (let i = 0; i < segs.length - 1; i++) {
          this.crackGfx.lineBetween(segs[i][0], segs[i][1], segs[i + 1][0], segs[i + 1][1]);
        }
        this.crackGfx.lineStyle(1.5, 16638023, this.crackAlpha);
        this.crackGfx.lineBetween(cx + 14, cy - this.boxH * 0.18, cx + 48, cy - this.boxH * 0.26);
        this.crackGfx.lineBetween(cx - 12, cy + 4, cx - 44, cy + 16);
      }
      if (this.feedbackText && this.feedbackTimer > 0 && this.screenState === "playing") {
        const fbY = this.vh - (this.compact ? 70 : 88);
        const fbW = Math.min(this.vw - 48, Math.max(320, this.feedbackText.length * 10 + 36));
        const fbH = this.compact ? 26 : 32;
        this.crackGfx.fillStyle(398114, 0.94);
        this.crackGfx.fillRoundedRect(this.vw / 2 - fbW / 2, fbY - fbH / 2, fbW, fbH, 6);
        this.crackGfx.lineStyle(
          1.5,
          this.feedbackColor === "#4ade80" ? 4906624 : 16007006,
          0.95
        );
        this.crackGfx.strokeRoundedRect(this.vw / 2 - fbW / 2, fbY - fbH / 2, fbW, fbH, 6);
        this.getText(
          "feedback_banner",
          this.vw / 2,
          fbY,
          this.feedbackText,
          {
            fontFamily: "ChakraPetch",
            fontStyle: "bold",
            fontSize: this.compact ? "12px" : "14px",
            color: this.feedbackColor
          },
          17
        );
      } else {
        const fb = this.uiTexts.get("feedback_banner");
        if (fb) fb.setVisible(false);
      }
    }
  };

  // src/main.ts
  var config = {
    type: import_phaser3.default.AUTO,
    parent: "game-root",
    backgroundColor: "#06101c",
    scale: {
      mode: import_phaser3.default.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight
    },
    render: {
      antialias: true,
      mipmapFilter: "LINEAR_MIPMAP_LINEAR"
    },
    scene: [BootScene, WorkbenchScene]
  };
  var game = new import_phaser3.default.Game(config);
  game.events.once("ready", () => {
    const canvas = game.canvas;
    if (canvas) {
      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
      });
    }
  });
  function getWorkbench() {
    const scene = game.scene?.getScene("WorkbenchScene");
    return scene instanceof WorkbenchScene ? scene : null;
  }
  var DEFAULT_SNAPSHOT = {
    screen: "title",
    score: 0,
    lives: 3,
    pressure: 0,
    orderNumber: 1,
    shipped: 0,
    streak: 0,
    highScore: 0,
    mode: "mixed",
    puzzleType: null,
    puzzleLabel: "",
    player: {
      puckProgress: 0,
      term1Reached: false,
      term2Reached: false,
      locked: false
    }
  };
  window.game = {
    get state() {
      const wb = getWorkbench();
      return wb ? wb.getSnapshot() : DEFAULT_SNAPSHOT;
    },
    sim(seconds) {
      const wb = getWorkbench();
      if (wb) wb.stepSimulation(seconds);
    },
    pause() {
      game.loop?.sleep();
    },
    resume() {
      game.loop?.wake();
    },
    startShift(mode) {
      const wb = getWorkbench();
      if (wb) wb.startShift(mode);
    },
    solveCurrent() {
      const wb = getWorkbench();
      if (wb) wb.solveCurrentForTest();
    }
  };
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUFUU2xaRS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm9vdFNjZW5lLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9Xb3JrYmVuY2hTY2VuZS50cyIsICIuLi9zcmMvbWF0aC9yYXRpb25hbC50cyIsICIuLi9zcmMvbWF0aC9wdXp6bGVzLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IEJvb3RTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Jvb3RTY2VuZSc7XG5pbXBvcnQgeyBXb3JrYmVuY2hTY2VuZSB9IGZyb20gJy4vc2NlbmVzL1dvcmtiZW5jaFNjZW5lJztcbmltcG9ydCB0eXBlIHsgR2FtZVN0YXRlU25hcHNob3QsIFNoaWZ0TW9kZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5jb25zdCBjb25maWc6IFBoYXNlci5UeXBlcy5Db3JlLkdhbWVDb25maWcgPSB7XG4gIHR5cGU6IFBoYXNlci5BVVRPLFxuICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDYxMDFjJyxcbiAgc2NhbGU6IHtcbiAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgfSxcbiAgcmVuZGVyOiB7XG4gICAgYW50aWFsaWFzOiB0cnVlLFxuICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgfSxcbiAgc2NlbmU6IFtCb290U2NlbmUsIFdvcmtiZW5jaFNjZW5lXSxcbn07XG5cbmNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG5nYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gIGlmIChjYW52YXMpIHtcbiAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH1cbn0pO1xuXG5mdW5jdGlvbiBnZXRXb3JrYmVuY2goKTogV29ya2JlbmNoU2NlbmUgfCBudWxsIHtcbiAgY29uc3Qgc2NlbmUgPSBnYW1lLnNjZW5lPy5nZXRTY2VuZSgnV29ya2JlbmNoU2NlbmUnKTtcbiAgcmV0dXJuIHNjZW5lIGluc3RhbmNlb2YgV29ya2JlbmNoU2NlbmUgPyBzY2VuZSA6IG51bGw7XG59XG5cbmNvbnN0IERFRkFVTFRfU05BUFNIT1Q6IEdhbWVTdGF0ZVNuYXBzaG90ID0ge1xuICBzY3JlZW46ICd0aXRsZScsXG4gIHNjb3JlOiAwLFxuICBsaXZlczogMyxcbiAgcHJlc3N1cmU6IDAsXG4gIG9yZGVyTnVtYmVyOiAxLFxuICBzaGlwcGVkOiAwLFxuICBzdHJlYWs6IDAsXG4gIGhpZ2hTY29yZTogMCxcbiAgbW9kZTogJ21peGVkJyxcbiAgcHV6emxlVHlwZTogbnVsbCxcbiAgcHV6emxlTGFiZWw6ICcnLFxuICBwbGF5ZXI6IHtcbiAgICBwdWNrUHJvZ3Jlc3M6IDAsXG4gICAgdGVybTFSZWFjaGVkOiBmYWxzZSxcbiAgICB0ZXJtMlJlYWNoZWQ6IGZhbHNlLFxuICAgIGxvY2tlZDogZmFsc2UsXG4gIH0sXG59O1xuXG53aW5kb3cuZ2FtZSA9IHtcbiAgZ2V0IHN0YXRlKCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCB3YiA9IGdldFdvcmtiZW5jaCgpO1xuICAgIHJldHVybiB3YiA/IHdiLmdldFNuYXBzaG90KCkgOiBERUZBVUxUX1NOQVBTSE9UO1xuICB9LFxuICBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgd2IgPSBnZXRXb3JrYmVuY2goKTtcbiAgICBpZiAod2IpIHdiLnN0ZXBTaW11bGF0aW9uKHNlY29uZHMpO1xuICB9LFxuICBwYXVzZSgpOiB2b2lkIHtcbiAgICBnYW1lLmxvb3A/LnNsZWVwKCk7XG4gIH0sXG4gIHJlc3VtZSgpOiB2b2lkIHtcbiAgICBnYW1lLmxvb3A/Lndha2UoKTtcbiAgfSxcbiAgc3RhcnRTaGlmdChtb2RlPzogU2hpZnRNb2RlKTogdm9pZCB7XG4gICAgY29uc3Qgd2IgPSBnZXRXb3JrYmVuY2goKTtcbiAgICBpZiAod2IpIHdiLnN0YXJ0U2hpZnQobW9kZSk7XG4gIH0sXG4gIHNvbHZlQ3VycmVudCgpOiB2b2lkIHtcbiAgICBjb25zdCB3YiA9IGdldFdvcmtiZW5jaCgpO1xuICAgIGlmICh3Yikgd2Iuc29sdmVDdXJyZW50Rm9yVGVzdCgpO1xuICB9LFxufTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIEJvb3RTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnQm9vdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdibHVlcHJpbnRfd29ya2JlbmNoJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9ibHVlcHJpbnRfd29ya2JlbmNoLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaHlkcmF1bGljX2NsYW1wJywgJ2Fzc2V0cy9zcHJpdGVzL2h5ZHJhdWxpY19jbGFtcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JlYW1fc2VnbWVudCcsICdhc3NldHMvc3ByaXRlcy9iZWFtX3NlZ21lbnQucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdtdWx0aXBsaWVyX3B1Y2snLCAnYXNzZXRzL3Nwcml0ZXMvbXVsdGlwbGllcl9wdWNrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc3RlYW1fbm96emxlJywgJ2Fzc2V0cy9zcHJpdGVzL3N0ZWFtX25venpsZS5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBHZW5lcmF0ZSBzb2Z0IHJhZGlhbCBwYXJ0aWNsZSB0ZXh0dXJlIGZvciBob2xvZ3JhcGhpYyBzdGVhbSBidXJzdHMgJiBzcGFya3NcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdzdGVhbV9wdWZmJykpIHtcbiAgICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuY3JlYXRlQ2FudmFzKCdzdGVhbV9wdWZmJywgNjQsIDY0KTtcbiAgICAgIGlmICh0ZXgpIHtcbiAgICAgICAgY29uc3QgY3R4ID0gdGV4LmdldENvbnRleHQoKTtcbiAgICAgICAgY29uc3QgZ3JhZCA9IGN0eC5jcmVhdGVSYWRpYWxHcmFkaWVudCgzMiwgMzIsIDIsIDMyLCAzMiwgMzApO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLCAncmdiYSgyMjAsIDI1MCwgMjU1LCAwLjk1KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgwLjQsICdyZ2JhKDU2LCAyMTcsIDI0NSwgMC41NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMC43NSwgJ3JnYmEoMjAsIDE0MCwgMjAwLCAwLjE4KScpO1xuICAgICAgICBncmFkLmFkZENvbG9yU3RvcCgxLCAncmdiYSgxMCwgNDAsIDgwLCAwKScpO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gZ3JhZDtcbiAgICAgICAgY3R4LmZpbGxSZWN0KDAsIDAsIDY0LCA2NCk7XG4gICAgICAgIHRleC5yZWZyZXNoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3RhcnQgbG9hZGluZyBhdWRpbyBidWZmZXJzIGluIGJhY2tncm91bmQgKHVubG9ja2VkIG9uIGZpcnN0IHVzZXIgZ2VzdHVyZSlcbiAgICB2b2lkIHNvdW5kLnByZWxvYWQoKTtcblxuICAgIC8vIFdhaXQgYnJpZWZseSBmb3Igb2ZmbGluZSBAZm9udC1mYWNlIGZvbnRzIHNvIGNhbnZhcyB0ZXh0IHJlbmRlcnMgd2l0aCBDaGFrcmFQZXRjaCAmIFNwYWNlTW9ub1xuICAgIGNvbnN0IGxhdW5jaCA9ICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnQoJ1dvcmtiZW5jaFNjZW5lJyk7XG4gICAgfTtcblxuICAgIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5sb2FkKSB7XG4gICAgICBQcm9taXNlLnJhY2UoW1xuICAgICAgICBQcm9taXNlLmFsbChbXG4gICAgICAgICAgZG9jdW1lbnQuZm9udHMubG9hZCgnNDAwIDE2cHggQ2hha3JhUGV0Y2gnKSxcbiAgICAgICAgICBkb2N1bWVudC5mb250cy5sb2FkKCc3MDAgMjRweCBDaGFrcmFQZXRjaCcpLFxuICAgICAgICAgIGRvY3VtZW50LmZvbnRzLmxvYWQoJzcwMCAyNHB4IFNwYWNlTW9ubycpLFxuICAgICAgICBdKS50aGVuKCgpID0+IGRvY3VtZW50LmZvbnRzLnJlYWR5KSxcbiAgICAgICAgbmV3IFByb21pc2U8dm9pZD4oKHJlc29sdmUpID0+IHNldFRpbWVvdXQocmVzb2x2ZSwgNjAwKSksXG4gICAgICBdKS50aGVuKGxhdW5jaCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGxhdW5jaCgpO1xuICAgIH1cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID0gJ2NsdW5rJyB8ICdjaGltZScgfCAnc3RlYW0nIHwgJ3RpY2snIHwgJ3NuYXAnIHwgJ2ZsaXAnO1xuXG5jbGFzcyBTb3VuZENvbnRyb2xsZXIge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4yOCxcbiAgICAgIHNmeFZvbHVtZTogMC42NSxcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbGluZWFyX2JsdWVwcmludF9wcmVzc19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vYmdtX2JsdWVwcmludC5tcDMnLFxuICAgICAgY2x1bms6ICdhc3NldHMvYXVkaW8vc2Z4X2NsdW5rLndhdicsXG4gICAgICBjaGltZTogJ2Fzc2V0cy9hdWRpby9zZnhfY2hpbWUud2F2JyxcbiAgICAgIHN0ZWFtOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdGVhbS53YXYnLFxuICAgICAgdGljazogJ2Fzc2V0cy9hdWRpby9zZnhfdGljay53YXYnLFxuICAgICAgc25hcDogJ2Fzc2V0cy9hdWRpby9zZnhfc25hcC53YXYnLFxuICAgICAgZmxpcDogJ2Fzc2V0cy9hdWRpby9zZnhfZmxpcC53YXYnLFxuICAgIH0pO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHNvdW5kID0gbmV3IFNvdW5kQ29udHJvbGxlcigpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGxvYWRTdGF0ZSwgc2F2ZVN0YXRlIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5pbXBvcnQgeyBzb3VuZCB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IGV2YWx1YXRlRmFjdG9yQXR0ZW1wdCwgZ2V0UHV6emxlRm9yT3JkZXIgfSBmcm9tICcuLi9tYXRoL3B1enpsZXMnO1xuaW1wb3J0IHtcbiAgZm9ybWF0Q29uc3RUZXJtLFxuICBmb3JtYXRGYWN0b3JlZEV4cHIsXG4gIGZvcm1hdExpbmVhckV4cHIsXG4gIGZvcm1hdFhUZXJtLFxuICByYXQsXG4gIHJhdEVxLFxuICByYXRGb3JtYXQsXG4gIHJhdE1hZ0Zvcm1hdCxcbiAgcmF0TXVsLFxuICByYXRTaWduLFxufSBmcm9tICcuLi9tYXRoL3JhdGlvbmFsJztcbmltcG9ydCB0eXBlIHtcbiAgRXhwYW5kUHV6emxlLFxuICBGYWN0b3JQdXp6bGUsXG4gIEdhbWVTdGF0ZVNuYXBzaG90LFxuICBQdXp6bGUsXG4gIFJhdCxcbiAgU2F2ZURhdGEsXG4gIFNjcmVlblN0YXRlLFxuICBTaGlmdE1vZGUsXG59IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgREVGQVVMVF9TQVZFOiBTYXZlRGF0YSA9IHtcbiAgc2NoZW1hVmVyc2lvbjogMSxcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U2hpcHBlZDogMCxcbiAgYmVzdFN0cmVhazogMCxcbn07XG5cbmludGVyZmFjZSBTdGVhbVBhcnRpY2xlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBzdGFydFNjYWxlOiBudW1iZXI7XG4gIGVuZFNjYWxlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBIaXRSZWdpb24ge1xuICBpZDogc3RyaW5nO1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdzogbnVtYmVyO1xuICBoOiBudW1iZXI7XG4gIG9uQ2xpY2s6ICgpID0+IHZvaWQ7XG59XG5cbmV4cG9ydCBjbGFzcyBXb3JrYmVuY2hTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIC8vIExpZmVjeWNsZSAmIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuU3RhdGU6IFNjcmVlblN0YXRlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzaGlmdE1vZGU6IFNoaWZ0TW9kZSA9ICdtaXhlZCc7XG4gIHByaXZhdGUgc2F2ZURhdGE6IFNhdmVEYXRhID0geyAuLi5ERUZBVUxUX1NBVkUgfTtcblxuICBwcml2YXRlIG9yZGVyTnVtYmVyID0gMTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc2hpcHBlZCA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBtYXhTdHJlYWsgPSAwO1xuICBwcml2YXRlIHByZXNzdXJlID0gMDsgLy8gMC4uMTAwXG4gIHByaXZhdGUgY3VycmVudFB1enpsZTogUHV6emxlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgbG9ja2VkVHJhbnNpdGlvbiA9IGZhbHNlO1xuICBwcml2YXRlIGhpbnREaXNtaXNzZWRFeHBhbmQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBoaW50RGlzbWlzc2VkRmFjdG9yID0gZmFsc2U7XG5cbiAgLy8gRXhwYW5kIG1vZGUgaW50ZXJhY3RpdmUgc3RhdGVcbiAgcHJpdmF0ZSBwdWNrUHJvZ3Jlc3MgPSAwOyAvLyAwLi4xIGFsb25nIG11bHRpcGxpZXIgcmFpbFxuICBwcml2YXRlIHRlcm0xUmVhY2hlZCA9IGZhbHNlO1xuICBwcml2YXRlIHRlcm0yUmVhY2hlZCA9IGZhbHNlO1xuICBwcml2YXRlIHNpZ24xOiAxIHwgLTEgPSAxO1xuICBwcml2YXRlIG1hZ0lkeDEgPSAwO1xuICBwcml2YXRlIHNpZ24yOiAxIHwgLTEgPSAxO1xuICBwcml2YXRlIG1hZ0lkeDIgPSAwO1xuICBwcml2YXRlIGFjdGl2ZUNlbGw6IDEgfCAyID0gMTtcbiAgcHJpdmF0ZSBzaWduRmxpcEZsYXNoMSA9IDA7XG4gIHByaXZhdGUgc2lnbkZsaXBGbGFzaDIgPSAwO1xuXG4gIC8vIEZhY3RvciBtb2RlIGludGVyYWN0aXZlIHN0YXRlXG4gIHByaXZhdGUgZmFjdG9ySWR4ID0gMDtcbiAgcHJpdmF0ZSBmYWN0b3JTaWduOiAxIHwgLTEgPSAxO1xuXG4gIC8vIFZpc3VhbCBhbmltYXRpb24gdGltZXJzXG4gIHByaXZhdGUgYW5pbVRpbWUgPSAwO1xuICBwcml2YXRlIGNsYW1wT2Zmc2V0ID0gMDsgLy8gPjAgY2xhbXBzIG9wZW4sIDwwIGNsYW1wcyBzbGFtIGlud2FyZFxuICBwcml2YXRlIGJlYW1TbGlkZVggPSAwO1xuICBwcml2YXRlIGNyYWNrQWxwaGEgPSAwO1xuICBwcml2YXRlIHNoYWtlVGltZXIgPSAwO1xuICBwcml2YXRlIHN1Y2Nlc3NGbGFzaCA9IDA7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tDb2xvciA9ICcjMzhlOGZmJztcbiAgcHJpdmF0ZSBmZWVkYmFja1RpbWVyID0gMDtcbiAgcHJpdmF0ZSBkcmFnZ2luZ1JhaWwgPSBmYWxzZTtcblxuICAvLyBMYXlvdXQgZ2VvbWV0cnkgKHVwZGF0ZWQgaW4gbGF5b3V0KCkpXG4gIHByaXZhdGUgdncgPSAxMjgwO1xuICBwcml2YXRlIHZoID0gNzIwO1xuICBwcml2YXRlIGNvbXBhY3QgPSBmYWxzZTtcbiAgcHJpdmF0ZSByYWlsTGVmdCA9IDI0MDtcbiAgcHJpdmF0ZSByYWlsUmlnaHQgPSA5MjA7XG4gIHByaXZhdGUgcmFpbFkgPSAyMzA7XG4gIHByaXZhdGUgd29ya2JlbmNoQ2VudGVyWCA9IDY0MDtcbiAgcHJpdmF0ZSB3b3JrYmVuY2hDZW50ZXJZID0gMzkwO1xuICBwcml2YXRlIGJveFcgPSA1NDA7XG4gIHByaXZhdGUgYm94SCA9IDE5MDtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJnT3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBub3p6bGVzOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2VbXSA9IFtdO1xuICBwcml2YXRlIGJlYW1TcHJpdGUhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgY2xhbXBMZWZ0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGNsYW1wUmlnaHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcHVja1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3b3JrYmVuY2hHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgY3JhY2tHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgc3RlYW1QYXJ0aWNsZXM6IFN0ZWFtUGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIER5bmFtaWMgdGV4dCBsYXllcnNcbiAgcHJpdmF0ZSB1aVRleHRzOiBNYXA8c3RyaW5nLCBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dD4gPSBuZXcgTWFwKCk7XG4gIHByaXZhdGUgaHVkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIG92ZXJsYXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgaGl0UmVnaW9uczogSGl0UmVnaW9uW10gPSBbXTtcblxuICAvLyBFdmVudCBjbGVhbnVwXG4gIHByaXZhdGUgb25SZXNpemVCb3VuZD86IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbktleURvd25Cb3VuZD86IChldjogS2V5Ym9hcmRFdmVudCkgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ1dvcmtiZW5jaFNjZW5lJyB9KTtcbiAgfVxuXG4gIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gICAgdGhpcy5vcmRlck51bWJlciA9IDE7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zaGlwcGVkID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5tYXhTdHJlYWsgPSAwO1xuICAgIHRoaXMucHJlc3N1cmUgPSAwO1xuICAgIHRoaXMuY3VycmVudFB1enpsZSA9IG51bGw7XG4gICAgdGhpcy5wdWNrUHJvZ3Jlc3MgPSAwO1xuICAgIHRoaXMudGVybTFSZWFjaGVkID0gZmFsc2U7XG4gICAgdGhpcy50ZXJtMlJlYWNoZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNyYWNrQWxwaGEgPSAwO1xuICAgIHRoaXMuc2hha2VUaW1lciA9IDA7XG4gICAgdGhpcy5zdWNjZXNzRmxhc2ggPSAwO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJyc7XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMDtcbiAgICB0aGlzLmxvY2tlZFRyYW5zaXRpb24gPSBmYWxzZTtcbiAgICB0aGlzLmRyYWdnaW5nUmFpbCA9IGZhbHNlO1xuICAgIHRoaXMuc3RlYW1QYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmhpdFJlZ2lvbnMgPSBbXTtcbiAgICB0aGlzLnVpVGV4dHMuY2xlYXIoKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnZ3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICB0aGlzLnZoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICAvLyAxLiBCYWNrZ3JvdW5kIGJsdWVwcmludCB3b3JrYmVuY2hcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnZ3IC8gMiwgdGhpcy52aCAvIDIsICdibHVlcHJpbnRfd29ya2JlbmNoJykuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy5iZ092ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gMi4gRm91ciBjb3JuZXIgc3RlYW0gcHJlc3N1cmUgbm96emxlc1xuICAgIHRoaXMubm96emxlcyA9IFtcbiAgICAgIHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGVhbV9ub3p6bGUnKS5zZXREZXB0aCgxOCksXG4gICAgICB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnc3RlYW1fbm96emxlJykuc2V0RmxpcFgodHJ1ZSkuc2V0RGVwdGgoMTgpLFxuICAgICAgdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0ZWFtX25venpsZScpLnNldEZsaXBZKHRydWUpLnNldERlcHRoKDE4KSxcbiAgICAgIHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGVhbV9ub3p6bGUnKS5zZXRGbGlwWCh0cnVlKS5zZXRGbGlwWSh0cnVlKS5zZXREZXB0aCgxOCksXG4gICAgXTtcblxuICAgIC8vIDMuIENlbnRyYWwgQ0FEIFByZXNzIEhhcmR3YXJlIChiZWFtIHRydXNzLCBoeWRyYXVsaWMgY2xhbXBzLCBkcmFnZ2FibGUgcHVjaylcbiAgICB0aGlzLmJlYW1TcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLnZ3IC8gMiwgdGhpcy52aCAvIDIsICdiZWFtX3NlZ21lbnQnKS5zZXREZXB0aCg0KTtcbiAgICB0aGlzLndvcmtiZW5jaEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5jcmFja0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOSk7XG4gICAgdGhpcy5jbGFtcExlZnQgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnaHlkcmF1bGljX2NsYW1wJykuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5jbGFtcFJpZ2h0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2h5ZHJhdWxpY19jbGFtcCcpLnNldEZsaXBYKHRydWUpLnNldERlcHRoKDgpO1xuICAgIHRoaXMucHVja1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdtdWx0aXBsaWVyX3B1Y2snKS5zZXREZXB0aCgxMik7XG5cbiAgICAvLyA0LiBIVUQgJiBPdmVybGF5cyBncmFwaGljc1xuICAgIHRoaXMuaHVkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgxNCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyNCk7XG5cbiAgICAvLyBMb2FkIHNhdmVkIGhpZ2ggc2NvcmUgYXN5bmNocm9ub3VzbHlcbiAgICBsb2FkU3RhdGU8U2F2ZURhdGE+KCdsaW5lYXJfYmx1ZXByaW50X3ByZXNzX3NhdmUnLCBERUZBVUxUX1NBVkUpLnRoZW4oKGxvYWRlZCkgPT4ge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5oaWdoU2NvcmUpID8gbG9hZGVkLmhpZ2hTY29yZSA6IDAsXG4gICAgICAgIGJlc3RTaGlwcGVkOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0U2hpcHBlZCkgPyBsb2FkZWQuYmVzdFNoaXBwZWQgOiAwLFxuICAgICAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUobG9hZGVkPy5iZXN0U3RyZWFrKSA/IGxvYWRlZC5iZXN0U3RyZWFrIDogMCxcbiAgICAgIH07XG4gICAgICB0aGlzLnJlZHJhd0FsbCgpO1xuICAgIH0pO1xuXG4gICAgLy8gUG9pbnRlciBpbnRlcmFjdGlvblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJkb3duJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5oYW5kbGVQb2ludGVyRG93bihwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVybW92ZScsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdSYWlsICYmIHBvaW50ZXIuaXNEb3duKSB7XG4gICAgICAgIHRoaXMudXBkYXRlUmFpbEZyb21Qb2ludGVyKHBvaW50ZXIueCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVydXAnLCAoKSA9PiB7XG4gICAgICB0aGlzLmRyYWdnaW5nUmFpbCA9IGZhbHNlO1xuICAgIH0pO1xuXG4gICAgLy8gS2V5Ym9hcmQgaW50ZXJhY3Rpb25cbiAgICB0aGlzLm9uS2V5RG93bkJvdW5kID0gKGV2OiBLZXlib2FyZEV2ZW50KSA9PiB0aGlzLmhhbmRsZUtleURvd24oZXYpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd25Cb3VuZCk7XG5cbiAgICAvLyBSZXNwb25zaXZlIHJlc2l6ZVxuICAgIHRoaXMub25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXQoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5vblJlc2l6ZUJvdW5kKTtcbiAgICAgIGlmICh0aGlzLm9uS2V5RG93bkJvdW5kKSB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMub25LZXlEb3duQm91bmQpO1xuICAgIH0pO1xuXG4gICAgLy8gSW5pdGlhbCBsYXlvdXQgJiBkcmF3XG4gICAgdGhpcy5sYXlvdXQodGhpcy52dywgdGhpcy52aCk7XG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAvLyBQdWJsaWMgQVBJIGZvciB3aW5kb3cuZ2FtZSBoYW5kbGUgJiBkZXRlcm1pbmlzdGljIHNpbXVsYXRpb25cbiAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gIHB1YmxpYyBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgbGl2ZXMgPSBNYXRoLm1heCgwLCAzIC0gTWF0aC5mbG9vcigodGhpcy5wcmVzc3VyZSArIDEpIC8gMzQpKTtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlblN0YXRlLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlcyxcbiAgICAgIHByZXNzdXJlOiBNYXRoLnJvdW5kKHRoaXMucHJlc3N1cmUpLFxuICAgICAgb3JkZXJOdW1iZXI6IHRoaXMub3JkZXJOdW1iZXIsXG4gICAgICBzaGlwcGVkOiB0aGlzLnNoaXBwZWQsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgaGlnaFNjb3JlOiB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSxcbiAgICAgIG1vZGU6IHRoaXMuc2hpZnRNb2RlLFxuICAgICAgcHV6emxlVHlwZTogdGhpcy5jdXJyZW50UHV6emxlPy50eXBlID8/IG51bGwsXG4gICAgICBwdXp6bGVMYWJlbDogdGhpcy5jdXJyZW50UHV6emxlPy5sYWJlbCA/PyAnJyxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBwdWNrUHJvZ3Jlc3M6IE1hdGgucm91bmQodGhpcy5wdWNrUHJvZ3Jlc3MgKiAxMDApIC8gMTAwLFxuICAgICAgICB0ZXJtMVJlYWNoZWQ6IHRoaXMudGVybTFSZWFjaGVkLFxuICAgICAgICB0ZXJtMlJlYWNoZWQ6IHRoaXMudGVybTJSZWFjaGVkLFxuICAgICAgICBsb2NrZWQ6IHRoaXMubG9ja2VkVHJhbnNpdGlvbixcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwU2ltdWxhdGlvbihkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChkdFNlY29uZHMgKiA2MCkpO1xuICAgIGNvbnN0IGR0ID0gZHRTZWNvbmRzIC8gc3RlcHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnVwZGF0ZVNpbXVsYXRpb24oZHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KG1vZGU/OiBTaGlmdE1vZGUpOiB2b2lkIHtcbiAgICBzb3VuZC51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGlmIChtb2RlKSB0aGlzLnNoaWZ0TW9kZSA9IG1vZGU7XG4gICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm9yZGVyTnVtYmVyID0gMTtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnNoaXBwZWQgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLm1heFN0cmVhayA9IDA7XG4gICAgdGhpcy5wcmVzc3VyZSA9IDA7XG4gICAgdGhpcy5sb2NrZWRUcmFuc2l0aW9uID0gZmFsc2U7XG4gICAgdGhpcy5jcmFja0FscGhhID0gMDtcbiAgICB0aGlzLmZlZWRiYWNrVGltZXIgPSAwO1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gJyc7XG4gICAgdGhpcy5sb2FkT3JkZXIoMSk7XG4gICAgc291bmQucGxheSgnY2x1bmsnLCB7IHZvbHVtZTogMC41NSwgcmF0ZTogMS4xIH0pO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gIH1cblxuICBwdWJsaWMgc29sdmVDdXJyZW50Rm9yVGVzdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSAhPT0gJ3BsYXlpbmcnIHx8ICF0aGlzLmN1cnJlbnRQdXp6bGUgfHwgdGhpcy5sb2NrZWRUcmFuc2l0aW9uKSByZXR1cm47XG4gICAgaWYgKHRoaXMuY3VycmVudFB1enpsZS50eXBlID09PSAnZXhwYW5kJykge1xuICAgICAgY29uc3QgcCA9IHRoaXMuY3VycmVudFB1enpsZTtcbiAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gMTtcbiAgICAgIHRoaXMudGVybTFSZWFjaGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMudGVybTJSZWFjaGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuc2lnbjEgPSByYXRTaWduKHAudGFyZ2V0WCk7XG4gICAgICB0aGlzLm1hZ0lkeDEgPSBNYXRoLm1heCgwLCBwLm1hZ09wdGlvbnMxLmZpbmRJbmRleCgobSkgPT4gcmF0RXEobSwgeyBuOiBNYXRoLmFicyhwLnRhcmdldFgubiksIGQ6IHAudGFyZ2V0WC5kIH0pKSk7XG4gICAgICB0aGlzLnNpZ24yID0gcmF0U2lnbihwLnRhcmdldEMpO1xuICAgICAgdGhpcy5tYWdJZHgyID0gTWF0aC5tYXgoMCwgcC5tYWdPcHRpb25zMi5maW5kSW5kZXgoKG0pID0+IHJhdEVxKG0sIHsgbjogTWF0aC5hYnMocC50YXJnZXRDLm4pLCBkOiBwLnRhcmdldEMuZCB9KSkpO1xuICAgICAgdGhpcy5zdWJtaXRQcmVzcygpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5jdXJyZW50UHV6emxlO1xuICAgICAgdGhpcy5mYWN0b3JJZHggPSBNYXRoLm1heCgwLCBwLmNhbmRpZGF0ZU1hZ25pdHVkZXMuZmluZEluZGV4KChtKSA9PiByYXRFcShtLCBwLnRhcmdldEdjZikpKTtcbiAgICAgIHRoaXMuZmFjdG9yU2lnbiA9IHAucHJlZmVyTmVnYXRpdmUgPyAtMSA6IDE7XG4gICAgICB0aGlzLnB1Y2tQcm9ncmVzcyA9IHRoaXMuZmFjdG9ySWR4IC8gTWF0aC5tYXgoMSwgcC5jYW5kaWRhdGVNYWduaXR1ZGVzLmxlbmd0aCAtIDEpO1xuICAgICAgdGhpcy5zdWJtaXRQcmVzcygpO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAvLyBPcmRlciBsb2FkaW5nICYgUHV6emxlIExvZ2ljXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICBwcml2YXRlIGxvYWRPcmRlcihudW06IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMub3JkZXJOdW1iZXIgPSBudW07XG4gICAgY29uc3QgcHV6emxlID0gZ2V0UHV6emxlRm9yT3JkZXIobnVtLCB0aGlzLnNoaWZ0TW9kZSk7XG4gICAgdGhpcy5jdXJyZW50UHV6emxlID0gcHV6emxlO1xuICAgIHRoaXMubG9ja2VkVHJhbnNpdGlvbiA9IGZhbHNlO1xuICAgIHRoaXMuY2xhbXBPZmZzZXQgPSAwO1xuICAgIHRoaXMuYmVhbVNsaWRlWCA9IDA7XG4gICAgdGhpcy5jcmFja0FscGhhID0gMDtcblxuICAgIGlmIChwdXp6bGUudHlwZSA9PT0gJ2V4cGFuZCcpIHtcbiAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gMDtcbiAgICAgIHRoaXMudGVybTFSZWFjaGVkID0gZmFsc2U7XG4gICAgICB0aGlzLnRlcm0yUmVhY2hlZCA9IGZhbHNlO1xuICAgICAgdGhpcy5zaWduMSA9IHB1enpsZS5pbml0U2lnbjE7XG4gICAgICB0aGlzLm1hZ0lkeDEgPSBwdXp6bGUuaW5pdE1hZ0lkeDE7XG4gICAgICB0aGlzLnNpZ24yID0gcHV6emxlLmluaXRTaWduMjtcbiAgICAgIHRoaXMubWFnSWR4MiA9IHB1enpsZS5pbml0TWFnSWR4MjtcbiAgICAgIHRoaXMuYWN0aXZlQ2VsbCA9IDE7XG4gICAgICB0aGlzLnNpZ25GbGlwRmxhc2gxID0gMDtcbiAgICAgIHRoaXMuc2lnbkZsaXBGbGFzaDIgPSAwO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmZhY3RvcklkeCA9IHB1enpsZS5pbml0TWFnSWR4O1xuICAgICAgdGhpcy5mYWN0b3JTaWduID0gMTtcbiAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gMDtcbiAgICAgIHRoaXMudGVybTFSZWFjaGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMudGVybTJSZWFjaGVkID0gdHJ1ZTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGdldEV4cGFuZFNlbGVjdGVkVGVybXMocDogRXhwYW5kUHV6emxlKTogeyB4VmFsOiBSYXQ7IGNWYWw6IFJhdCB9IHtcbiAgICBjb25zdCBtMSA9IHAubWFnT3B0aW9uczFbdGhpcy5tYWdJZHgxXSA/PyByYXQoMSk7XG4gICAgY29uc3QgbTIgPSBwLm1hZ09wdGlvbnMyW3RoaXMubWFnSWR4Ml0gPz8gcmF0KDEpO1xuICAgIHJldHVybiB7XG4gICAgICB4VmFsOiB7IG46IHRoaXMuc2lnbjEgKiBtMS5uLCBkOiBtMS5kIH0sXG4gICAgICBjVmFsOiB7IG46IHRoaXMuc2lnbjIgKiBtMi5uLCBkOiBtMi5kIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RmFjdG9yRXh0cmFjdGVkKHA6IEZhY3RvclB1enpsZSk6IFJhdCB7XG4gICAgY29uc3QgbWFnID0gcC5jYW5kaWRhdGVNYWduaXR1ZGVzW3RoaXMuZmFjdG9ySWR4XSA/PyByYXQoMSk7XG4gICAgcmV0dXJuIHsgbjogdGhpcy5mYWN0b3JTaWduICogbWFnLm4sIGQ6IG1hZy5kIH07XG4gIH1cblxuICBwcml2YXRlIHN1Ym1pdFByZXNzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlblN0YXRlICE9PSAncGxheWluZycgfHwgIXRoaXMuY3VycmVudFB1enpsZSB8fCB0aGlzLmxvY2tlZFRyYW5zaXRpb24pIHJldHVybjtcblxuICAgIGlmICh0aGlzLmN1cnJlbnRQdXp6bGUudHlwZSA9PT0gJ2V4cGFuZCcpIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmN1cnJlbnRQdXp6bGU7XG4gICAgICAvLyBDaGVjayBpZiBwbGF5ZXIgZm9yZ290IHRvIGRpc3RyaWJ1dGUgdG8gVGVybSAxIG9yIFRlcm0gMiFcbiAgICAgIGlmICghdGhpcy50ZXJtMVJlYWNoZWQgfHwgIXRoaXMudGVybTJSZWFjaGVkKSB7XG4gICAgICAgIGNvbnN0IG1zZyA9ICF0aGlzLnRlcm0xUmVhY2hlZFxuICAgICAgICAgID8gJ1NMSURFIE1VTFRJUExJRVIgUFVDSyBBQ1JPU1MgQk9USCBURVJNUyBGSVJTVCEnXG4gICAgICAgICAgOiAnQkVBTSBTTkFQUEVEISBGT1JHT1QgVE8gRElTVFJJQlVURSBUTyBURVJNIDIhJztcbiAgICAgICAgdGhpcy50cmlnZ2VyRXJyb3IobXNnKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBjb25zdCB7IHhWYWwsIGNWYWwgfSA9IHRoaXMuZ2V0RXhwYW5kU2VsZWN0ZWRUZXJtcyhwKTtcbiAgICAgIGNvbnN0IG9rWCA9IHJhdEVxKHhWYWwsIHAudGFyZ2V0WCk7XG4gICAgICBjb25zdCBva0MgPSByYXRFcShjVmFsLCBwLnRhcmdldEMpO1xuXG4gICAgICBpZiAob2tYICYmIG9rQykge1xuICAgICAgICB0aGlzLnRyaWdnZXJTdWNjZXNzKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gU3BlY2lmaWMgcGVkYWdvZ2ljYWwgZXJyb3IgZGlhZ25vc3RpY3MhXG4gICAgICBjb25zdCBtYWdPa1ggPSB4VmFsLmQgPT09IHAudGFyZ2V0WC5kICYmIE1hdGguYWJzKHhWYWwubikgPT09IE1hdGguYWJzKHAudGFyZ2V0WC5uKTtcbiAgICAgIGNvbnN0IG1hZ09rQyA9IGNWYWwuZCA9PT0gcC50YXJnZXRDLmQgJiYgTWF0aC5hYnMoY1ZhbC5uKSA9PT0gTWF0aC5hYnMocC50YXJnZXRDLm4pO1xuXG4gICAgICBpZiAoIW9rQyAmJiBtYWdPa0MpIHtcbiAgICAgICAgY29uc3Qgc00gPSBwLm11bHRpcGxpZXIubiA8IDAgPyAnKFx1MjIxMiknIDogJygrKSc7XG4gICAgICAgIGNvbnN0IHNDID0gcC5pbm5lckMubiA8IDAgPyAnKFx1MjIxMiknIDogJygrKSc7XG4gICAgICAgIGNvbnN0IHNSZXMgPSBwLnRhcmdldEMubiA8IDAgPyAnKFx1MjIxMiknIDogJygrKSc7XG4gICAgICAgIHRoaXMudHJpZ2dlckVycm9yKGBTSUdOIEZMSVAgRVJST1IgT04gVEVSTSAyOiAke3NNfSBcdTAwRDcgJHtzQ30gPSAke3NSZXN9YCk7XG4gICAgICB9IGVsc2UgaWYgKCFva1ggJiYgbWFnT2tYKSB7XG4gICAgICAgIGNvbnN0IHNNID0gcC5tdWx0aXBsaWVyLm4gPCAwID8gJyhcdTIyMTIpJyA6ICcoKyknO1xuICAgICAgICBjb25zdCBzWCA9IHAuaW5uZXJYLm4gPCAwID8gJyhcdTIyMTIpJyA6ICcoKyknO1xuICAgICAgICBjb25zdCBzUmVzID0gcC50YXJnZXRYLm4gPCAwID8gJyhcdTIyMTIpJyA6ICcoKyknO1xuICAgICAgICB0aGlzLnRyaWdnZXJFcnJvcihgU0lHTiBGTElQIEVSUk9SIE9OIFRFUk0gMTogJHtzTX0gXHUwMEQ3ICR7c1h9ID0gJHtzUmVzfWApO1xuICAgICAgfSBlbHNlIGlmICghb2tDICYmIHJhdEVxKGNWYWwsIHAuaW5uZXJDKSkge1xuICAgICAgICB0aGlzLnRyaWdnZXJFcnJvcignQkVBTSBTTkFQUEVEISBNVUxUSVBMWSBURVJNIDIgQlkgVEhFIE9VVEVSIEZBQ1RPUiEnKTtcbiAgICAgIH0gZWxzZSBpZiAoIW9rWCkge1xuICAgICAgICB0aGlzLnRyaWdnZXJFcnJvcignVEVSTSAxIENBTElCUkFUSU9OIE1JU01BVENIIFx1MjAxNCBDSEVDSyBSQVRJT05BTCBQUk9EVUNUJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnRyaWdnZXJFcnJvcignVEVSTSAyIENBTElCUkFUSU9OIE1JU01BVENIIFx1MjAxNCBDSEVDSyBSQVRJT05BTCBQUk9EVUNUJyk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmN1cnJlbnRQdXp6bGU7XG4gICAgICBjb25zdCBleHQgPSB0aGlzLmdldEZhY3RvckV4dHJhY3RlZChwKTtcbiAgICAgIGNvbnN0IGV2YWxSZXMgPSBldmFsdWF0ZUZhY3RvckF0dGVtcHQocCwgZXh0KTtcblxuICAgICAgaWYgKGV2YWxSZXMudmFsaWQpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU3VjY2VzcygpO1xuICAgICAgfSBlbHNlIGlmIChldmFsUmVzLnJlYXNvbiA9PT0gJ3VuaXQnKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckVycm9yKCdTTElERSBHQ0YgRVhUUkFDVE9SIFRPIFBVTEwgT1VUIEEgQ09NTU9OIEZBQ1RPUiEnKTtcbiAgICAgIH0gZWxzZSBpZiAoZXZhbFJlcy5yZWFzb24gPT09ICdub3RfZ2NmJykge1xuICAgICAgICB0aGlzLnRyaWdnZXJFcnJvcignTk9UIEZVTExZIEZBQ1RPUkVEIFx1MjAxNCBQVUxMIEEgTEFSR0VSIEdSRUFURVNUIENPTU1PTiBGQUNUT1IhJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnRyaWdnZXJFcnJvcihgJHtyYXRGb3JtYXQoZXh0KX0gRE9FUyBOT1QgRElWSURFIEJPVEggVEVSTVMgQ0xFQU5MWSFgKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJTdWNjZXNzKCk6IHZvaWQge1xuICAgIHRoaXMubG9ja2VkVHJhbnNpdGlvbiA9IHRydWU7XG4gICAgdGhpcy5zaGlwcGVkICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICBpZiAodGhpcy5zdHJlYWsgPiB0aGlzLm1heFN0cmVhaykgdGhpcy5tYXhTdHJlYWsgPSB0aGlzLnN0cmVhaztcbiAgICBjb25zdCBzdHJlYWtCb251cyA9IE1hdGgubWluKDQsIHRoaXMuc3RyZWFrKTtcbiAgICBjb25zdCBwb2ludHMgPSAxMDAgKiBzdHJlYWtCb251cztcbiAgICB0aGlzLnNjb3JlICs9IHBvaW50cztcblxuICAgIC8vIFN0cmVhayBwcmVzc3VyZSByZWxpZWYgZXZlcnkgMyBjbGVhbiBsb2NrLWluc1xuICAgIGxldCBleHRyYU5vdGUgPSAnJztcbiAgICBpZiAodGhpcy5zdHJlYWsgJSAzID09PSAwICYmIHRoaXMucHJlc3N1cmUgPiAwKSB7XG4gICAgICB0aGlzLnByZXNzdXJlID0gTWF0aC5tYXgoMCwgdGhpcy5wcmVzc3VyZSAtIDIwKTtcbiAgICAgIGV4dHJhTm90ZSA9ICcgXHUyMDIyIFZFTlRFRCAtMjAlIFBSRVNTVVJFJztcbiAgICAgIHRoaXMuc3Bhd25TdGVhbUJ1cnN0KDAuNDUpO1xuICAgIH1cblxuICAgIC8vIFBlcnNpc3QgbGlmZXRpbWUgaGlnaCBzY29yZVxuICAgIGlmIChcbiAgICAgIHRoaXMuc2NvcmUgPiB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSB8fFxuICAgICAgdGhpcy5zaGlwcGVkID4gdGhpcy5zYXZlRGF0YS5iZXN0U2hpcHBlZCB8fFxuICAgICAgdGhpcy5tYXhTdHJlYWsgPiB0aGlzLnNhdmVEYXRhLmJlc3RTdHJlYWtcbiAgICApIHtcbiAgICAgIHRoaXMuc2F2ZURhdGEgPSB7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgICBiZXN0U2hpcHBlZDogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U2hpcHBlZCwgdGhpcy5zaGlwcGVkKSxcbiAgICAgICAgYmVzdFN0cmVhazogTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5iZXN0U3RyZWFrLCB0aGlzLm1heFN0cmVhayksXG4gICAgICB9O1xuICAgICAgdm9pZCBzYXZlU3RhdGUoJ2xpbmVhcl9ibHVlcHJpbnRfcHJlc3Nfc2F2ZScsIHRoaXMuc2F2ZURhdGEpO1xuICAgIH1cblxuICAgIHRoaXMuc3VjY2Vzc0ZsYXNoID0gMS4wO1xuICAgIHRoaXMuY2xhbXBPZmZzZXQgPSAtMjg7IC8vIENsYW1wcyBzbGFtIGlud2FyZCFcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IGBCRUFNIExPQ0tFRCAmIFNISVBQRUQhICArJHtwb2ludHN9JHtleHRyYU5vdGV9YDtcbiAgICB0aGlzLmZlZWRiYWNrQ29sb3IgPSAnIzRhZGU4MCc7XG4gICAgdGhpcy5mZWVkYmFja1RpbWVyID0gMS41O1xuXG4gICAgc291bmQucGxheSgnY2x1bmsnLCB7IHZvbHVtZTogMC43OCB9KTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTIwLCAoKSA9PiB7XG4gICAgICBzb3VuZC5wbGF5KCdjaGltZScsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIH0pO1xuXG4gICAgaWYgKHRoaXMuY3VycmVudFB1enpsZT8udHlwZSA9PT0gJ2V4cGFuZCcpIHRoaXMuaGludERpc21pc3NlZEV4cGFuZCA9IHRydWU7XG4gICAgaWYgKHRoaXMuY3VycmVudFB1enpsZT8udHlwZSA9PT0gJ2ZhY3RvcicpIHRoaXMuaGludERpc21pc3NlZEZhY3RvciA9IHRydWU7XG5cbiAgICAvLyBTbGlkZSBiZWFtIG9mZiBhbmQgbG9hZCBuZXh0IG9yZGVyXG4gICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDk1MCwgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLmxvYWRPcmRlcih0aGlzLm9yZGVyTnVtYmVyICsgMSk7XG4gICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJFcnJvcihtZXNzYWdlOiBzdHJpbmcpOiB2b2lkIHtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5wcmVzc3VyZSA9IE1hdGgubWluKDEwMCwgdGhpcy5wcmVzc3VyZSArIDM0KTtcbiAgICB0aGlzLmNyYWNrQWxwaGEgPSAxLjA7XG4gICAgdGhpcy5zaGFrZVRpbWVyID0gMC4zNjtcbiAgICB0aGlzLmZlZWRiYWNrVGV4dCA9IG1lc3NhZ2U7XG4gICAgdGhpcy5mZWVkYmFja0NvbG9yID0gJyNmYjcxODUnO1xuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IDIuNjtcblxuICAgIHNvdW5kLnBsYXkoJ3NuYXAnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgICBpZiAodHlwZW9mIG5hdmlnYXRvciAhPT0gJ3VuZGVmaW5lZCcgJiYgbmF2aWdhdG9yLnZpYnJhdGUpIHtcbiAgICAgIG5hdmlnYXRvci52aWJyYXRlKDI1KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5wcmVzc3VyZSA+PSAxMDApIHtcbiAgICAgIC8vIE1heCBwcmVzc3VyZSByZWFjaGVkIC0+IGhvbG9ncmFwaGljIHN0ZWFtIGJ1cnN0cyBoaXNzaW5nIGZyb20gYWxsIDQgY29ybmVycyFcbiAgICAgIHRoaXMubG9ja2VkVHJhbnNpdGlvbiA9IHRydWU7XG4gICAgICB0aGlzLmZlZWRiYWNrVGV4dCA9ICdQUkVTU1VSRSBPVkVSTE9BRCEgRU1FUkdFTkNZIFNURUFNIFJFTEVBU0UhJztcbiAgICAgIHRoaXMuZmVlZGJhY2tDb2xvciA9ICcjZjQzZjVlJztcbiAgICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IDIuMjtcbiAgICAgIHNvdW5kLnBsYXkoJ3N0ZWFtJywgeyB2b2x1bWU6IDAuODUgfSk7XG4gICAgICB0aGlzLnNwYXduU3RlYW1CdXJzdCgxLjApO1xuXG4gICAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTI1MCwgKCkgPT4ge1xuICAgICAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5zY3JlZW5TdGF0ZSA9ICdnYW1lb3Zlcic7XG4gICAgICAgICAgdGhpcy5sb2NrZWRUcmFuc2l0aW9uID0gZmFsc2U7XG4gICAgICAgICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIE1pbm9yIHdhcm5pbmcgaGlzc1xuICAgICAgdGhpcy5zcGF3blN0ZWFtQnVyc3QoMC4zMik7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blN0ZWFtQnVyc3QoaW50ZW5zaXR5OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb3VudFBlckNvcm5lciA9IE1hdGgucm91bmQoMTggKiBpbnRlbnNpdHkpO1xuICAgIGNvbnN0IGNvcm5lcnMgPSBbXG4gICAgICB7IHg6IDM4LCB5OiAzOCwgZHg6IDEsIGR5OiAwLjg1IH0sXG4gICAgICB7IHg6IHRoaXMudncgLSAzOCwgeTogMzgsIGR4OiAtMSwgZHk6IDAuODUgfSxcbiAgICAgIHsgeDogMzgsIHk6IHRoaXMudmggLSAzOCwgZHg6IDEsIGR5OiAtMC44NSB9LFxuICAgICAgeyB4OiB0aGlzLnZ3IC0gMzgsIHk6IHRoaXMudmggLSAzOCwgZHg6IC0xLCBkeTogLTAuODUgfSxcbiAgICBdO1xuXG4gICAgZm9yIChjb25zdCBjIG9mIGNvcm5lcnMpIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnRQZXJDb3JuZXI7IGkrKykge1xuICAgICAgICBjb25zdCBzcHJlYWQgPSAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjc1O1xuICAgICAgICBjb25zdCBhbmdsZSA9IE1hdGguYXRhbjIoYy5keSwgYy5keCkgKyBzcHJlYWQ7XG4gICAgICAgIGNvbnN0IHNwZWVkID0gKDE3MCArIE1hdGgucmFuZG9tKCkgKiAyOTApICogKDAuNiArIDAuNSAqIGludGVuc2l0eSk7XG4gICAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKGMueCwgYy55LCAnc3RlYW1fcHVmZicpXG4gICAgICAgICAgLnNldERlcHRoKDIxKVxuICAgICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgICAgIC5zZXRBbHBoYSgwLjg1KTtcbiAgICAgICAgY29uc3Qgc3RhcnRTY2FsZSA9IDAuNCArIE1hdGgucmFuZG9tKCkgKiAwLjU7XG4gICAgICAgIHNwcml0ZS5zZXRTY2FsZShzdGFydFNjYWxlKTtcbiAgICAgICAgdGhpcy5zdGVhbVBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgICBzcHJpdGUsXG4gICAgICAgICAgdng6IE1hdGguY29zKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC42NSxcbiAgICAgICAgICBzdGFydFNjYWxlLFxuICAgICAgICAgIGVuZFNjYWxlOiBzdGFydFNjYWxlICsgMS44ICsgTWF0aC5yYW5kb20oKSAqIDEuNCxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gIC8vIElucHV0IEhhbmRsaW5nIChQb2ludGVyICsgS2V5Ym9hcmQpXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duKHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gQ2hlY2sgaGl0IHJlZ2lvbnMgaW4gcmV2ZXJzZSBvcmRlciAodG9wbW9zdCBmaXJzdClcbiAgICBmb3IgKGxldCBpID0gdGhpcy5oaXRSZWdpb25zLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCByID0gdGhpcy5oaXRSZWdpb25zW2ldO1xuICAgICAgaWYgKHggPj0gci54ICYmIHggPD0gci54ICsgci53ICYmIHkgPj0gci55ICYmIHkgPD0gci55ICsgci5oKSB7XG4gICAgICAgIHIub25DbGljaygpO1xuICAgICAgICB0aGlzLnJlZHJhd0FsbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgcmFpbCBkcmFnIGluaXRpYXRpb24gZHVyaW5nIGdhbWVwbGF5XG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5sb2NrZWRUcmFuc2l0aW9uKSB7XG4gICAgICBjb25zdCByYWlsSGl0UGFkWSA9IHRoaXMuY29tcGFjdCA/IDM0IDogNDQ7XG4gICAgICBpZiAoXG4gICAgICAgIHggPj0gdGhpcy5yYWlsTGVmdCAtIDQ0ICYmXG4gICAgICAgIHggPD0gdGhpcy5yYWlsUmlnaHQgKyA0NCAmJlxuICAgICAgICBNYXRoLmFicyh5IC0gdGhpcy5yYWlsWSkgPD0gcmFpbEhpdFBhZFlcbiAgICAgICkge1xuICAgICAgICB0aGlzLmRyYWdnaW5nUmFpbCA9IHRydWU7XG4gICAgICAgIHRoaXMudXBkYXRlUmFpbEZyb21Qb2ludGVyKHgpO1xuICAgICAgICB0aGlzLnJlZHJhd0FsbCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlUmFpbEZyb21Qb2ludGVyKHBvaW50ZXJYOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFB1enpsZSB8fCB0aGlzLmxvY2tlZFRyYW5zaXRpb24pIHJldHVybjtcbiAgICBjb25zdCB0ID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAocG9pbnRlclggLSB0aGlzLnJhaWxMZWZ0KSAvIE1hdGgubWF4KDEsIHRoaXMucmFpbFJpZ2h0IC0gdGhpcy5yYWlsTGVmdCksXG4gICAgICAwLFxuICAgICAgMVxuICAgICk7XG5cbiAgICBpZiAodGhpcy5jdXJyZW50UHV6emxlLnR5cGUgPT09ICdleHBhbmQnKSB7XG4gICAgICBjb25zdCBwcmV2MSA9IHRoaXMudGVybTFSZWFjaGVkO1xuICAgICAgY29uc3QgcHJldjIgPSB0aGlzLnRlcm0yUmVhY2hlZDtcbiAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gdDtcbiAgICAgIGlmICh0ID49IDAuNDIgJiYgIXRoaXMudGVybTFSZWFjaGVkKSB7XG4gICAgICAgIHRoaXMudGVybTFSZWFjaGVkID0gdHJ1ZTtcbiAgICAgICAgdGhpcy5oaW50RGlzbWlzc2VkRXhwYW5kID0gdHJ1ZTtcbiAgICAgICAgc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjUsIHJhdGU6IDEuMCB9KTtcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudFB1enpsZS5tdWx0aXBsaWVyLm4gPCAwKSB7XG4gICAgICAgICAgdGhpcy5zaWduRmxpcEZsYXNoMSA9IDEuMDtcbiAgICAgICAgICBzb3VuZC5wbGF5KCdmbGlwJywgeyB2b2x1bWU6IDAuNDUgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh0ID49IDAuOCAmJiAhdGhpcy50ZXJtMlJlYWNoZWQpIHtcbiAgICAgICAgdGhpcy50ZXJtMlJlYWNoZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLmFjdGl2ZUNlbGwgPSAyO1xuICAgICAgICBzb3VuZC5wbGF5KCd0aWNrJywgeyB2b2x1bWU6IDAuNTUsIHJhdGU6IDEuMjUgfSk7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRQdXp6bGUubXVsdGlwbGllci5uIDwgMCkge1xuICAgICAgICAgIHRoaXMuc2lnbkZsaXBGbGFzaDIgPSAxLjA7XG4gICAgICAgICAgc291bmQucGxheSgnZmxpcCcsIHsgdm9sdW1lOiAwLjUgfSk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmIChwcmV2MSAhPT0gdGhpcy50ZXJtMVJlYWNoZWQgfHwgcHJldjIgIT09IHRoaXMudGVybTJSZWFjaGVkKSB7XG4gICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGNvdW50ID0gdGhpcy5jdXJyZW50UHV6emxlLmNhbmRpZGF0ZU1hZ25pdHVkZXMubGVuZ3RoO1xuICAgICAgY29uc3QgaWR4ID0gTWF0aC5yb3VuZCh0ICogKGNvdW50IC0gMSkpO1xuICAgICAgaWYgKGlkeCAhPT0gdGhpcy5mYWN0b3JJZHgpIHtcbiAgICAgICAgdGhpcy5mYWN0b3JJZHggPSBpZHg7XG4gICAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gaWR4IC8gTWF0aC5tYXgoMSwgY291bnQgLSAxKTtcbiAgICAgICAgdGhpcy5oaW50RGlzbWlzc2VkRmFjdG9yID0gdHJ1ZTtcbiAgICAgICAgc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjU1LCByYXRlOiAwLjkgKyBpZHggKiAwLjEyIH0pO1xuICAgICAgICB0aGlzLnJlZHJhd0FsbCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93bihldjogS2V5Ym9hcmRFdmVudCk6IHZvaWQge1xuICAgIGlmIChldi5rZXkgPT09ICdtJyB8fCBldi5rZXkgPT09ICdNJykge1xuICAgICAgc291bmQudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGlmIChldi5rZXkgPT09ICdFbnRlcicgfHwgZXYua2V5ID09PSAnICcpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc2NyZWVuU3RhdGUgIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5jdXJyZW50UHV6emxlIHx8IHRoaXMubG9ja2VkVHJhbnNpdGlvbikgcmV0dXJuO1xuICAgIHNvdW5kLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAoZXYua2V5ID09PSAnRW50ZXInIHx8IGV2LmtleSA9PT0gJyAnKSB7XG4gICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgdGhpcy5zdWJtaXRQcmVzcygpO1xuICAgICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5jdXJyZW50UHV6emxlLnR5cGUgPT09ICdleHBhbmQnKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5jdXJyZW50UHV6emxlO1xuICAgICAgaWYgKGV2LmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGV2LmtleSA9PT0gJ2QnIHx8IGV2LmtleSA9PT0gJ0QnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGNvbnN0IG5leHRUID0gdGhpcy5wdWNrUHJvZ3Jlc3MgPCAwLjQ1ID8gMC41IDogMS4wO1xuICAgICAgICB0aGlzLnVwZGF0ZVJhaWxGcm9tUG9pbnRlcih0aGlzLnJhaWxMZWZ0ICsgbmV4dFQgKiAodGhpcy5yYWlsUmlnaHQgLSB0aGlzLnJhaWxMZWZ0KSk7XG4gICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93TGVmdCcgfHwgZXYua2V5ID09PSAnYScgfHwgZXYua2V5ID09PSAnQScpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgY29uc3QgbmV4dFQgPSB0aGlzLnB1Y2tQcm9ncmVzcyA+IDAuNyA/IDAuNSA6IDA7XG4gICAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gbmV4dFQ7XG4gICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzEnKSB7XG4gICAgICAgIHRoaXMuYWN0aXZlQ2VsbCA9IDE7XG4gICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJzInIHx8IGV2LmtleSA9PT0gJ1RhYicpIHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5hY3RpdmVDZWxsID0gdGhpcy5hY3RpdmVDZWxsID09PSAxID8gMiA6IDE7XG4gICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB9IGVsc2UgaWYgKGV2LmtleSA9PT0gJ0Fycm93VXAnIHx8IGV2LmtleSA9PT0gJ3cnIHx8IGV2LmtleSA9PT0gJ1cnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc3RlcEV4cGFuZENlbGwodGhpcy5hY3RpdmVDZWxsLCAxLCBwKTtcbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnQXJyb3dEb3duJyB8fCBldi5rZXkgPT09ICdzJyB8fCBldi5rZXkgPT09ICdTJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnN0ZXBFeHBhbmRDZWxsKHRoaXMuYWN0aXZlQ2VsbCwgLTEsIHApO1xuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdmJyB8fCBldi5rZXkgPT09ICdGJyB8fCBldi5rZXkgPT09ICctJykge1xuICAgICAgICB0aGlzLmZsaXBFeHBhbmRTaWduKHRoaXMuYWN0aXZlQ2VsbCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLmN1cnJlbnRQdXp6bGU7XG4gICAgICBjb25zdCBtYXhJZHggPSBwLmNhbmRpZGF0ZU1hZ25pdHVkZXMubGVuZ3RoIC0gMTtcbiAgICAgIGlmIChldi5rZXkgPT09ICdBcnJvd1JpZ2h0JyB8fCBldi5rZXkgPT09ICdkJyB8fCBldi5rZXkgPT09ICdEJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBpZiAodGhpcy5mYWN0b3JJZHggPCBtYXhJZHgpIHtcbiAgICAgICAgICB0aGlzLmZhY3RvcklkeCArPSAxO1xuICAgICAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gdGhpcy5mYWN0b3JJZHggLyBNYXRoLm1heCgxLCBtYXhJZHgpO1xuICAgICAgICAgIHRoaXMuaGludERpc21pc3NlZEZhY3RvciA9IHRydWU7XG4gICAgICAgICAgc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjU1LCByYXRlOiAwLjkgKyB0aGlzLmZhY3RvcklkeCAqIDAuMTIgfSk7XG4gICAgICAgICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmIChldi5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGV2LmtleSA9PT0gJ2EnIHx8IGV2LmtleSA9PT0gJ0EnKSB7XG4gICAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGlmICh0aGlzLmZhY3RvcklkeCA+IDApIHtcbiAgICAgICAgICB0aGlzLmZhY3RvcklkeCAtPSAxO1xuICAgICAgICAgIHRoaXMucHVja1Byb2dyZXNzID0gdGhpcy5mYWN0b3JJZHggLyBNYXRoLm1heCgxLCBtYXhJZHgpO1xuICAgICAgICAgIHNvdW5kLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC41NSwgcmF0ZTogMC45ICsgdGhpcy5mYWN0b3JJZHggKiAwLjEyIH0pO1xuICAgICAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSBpZiAoZXYua2V5ID09PSAnZicgfHwgZXYua2V5ID09PSAnRicgfHwgZXYua2V5ID09PSAnQXJyb3dVcCcgfHwgZXYua2V5ID09PSAnQXJyb3dEb3duJyB8fCBldi5rZXkgPT09ICctJykge1xuICAgICAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmZhY3RvclNpZ24gPSB0aGlzLmZhY3RvclNpZ24gPT09IDEgPyAtMSA6IDE7XG4gICAgICAgIHNvdW5kLnBsYXkoJ2ZsaXAnLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICAgICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0ZXBFeHBhbmRDZWxsKGNlbGw6IDEgfCAyLCBkZWx0YTogbnVtYmVyLCBwOiBFeHBhbmRQdXp6bGUpOiB2b2lkIHtcbiAgICBpZiAoY2VsbCA9PT0gMSAmJiAhdGhpcy50ZXJtMVJlYWNoZWQpIHJldHVybjtcbiAgICBpZiAoY2VsbCA9PT0gMiAmJiAhdGhpcy50ZXJtMlJlYWNoZWQpIHJldHVybjtcbiAgICB0aGlzLmFjdGl2ZUNlbGwgPSBjZWxsO1xuICAgIGlmIChjZWxsID09PSAxKSB7XG4gICAgICBjb25zdCBsZW4gPSBwLm1hZ09wdGlvbnMxLmxlbmd0aDtcbiAgICAgIHRoaXMubWFnSWR4MSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMubWFnSWR4MSArIGRlbHRhLCAwLCBsZW4gLSAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgbGVuID0gcC5tYWdPcHRpb25zMi5sZW5ndGg7XG4gICAgICB0aGlzLm1hZ0lkeDIgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLm1hZ0lkeDIgKyBkZWx0YSwgMCwgbGVuIC0gMSk7XG4gICAgfVxuICAgIHNvdW5kLnBsYXkoJ3RpY2snLCB7IHZvbHVtZTogMC41LCByYXRlOiBkZWx0YSA+IDAgPyAxLjE1IDogMC45IH0pO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gIH1cblxuICBwcml2YXRlIGZsaXBFeHBhbmRTaWduKGNlbGw6IDEgfCAyKTogdm9pZCB7XG4gICAgaWYgKGNlbGwgPT09IDEgJiYgIXRoaXMudGVybTFSZWFjaGVkKSByZXR1cm47XG4gICAgaWYgKGNlbGwgPT09IDIgJiYgIXRoaXMudGVybTJSZWFjaGVkKSByZXR1cm47XG4gICAgdGhpcy5hY3RpdmVDZWxsID0gY2VsbDtcbiAgICBpZiAoY2VsbCA9PT0gMSkge1xuICAgICAgdGhpcy5zaWduMSA9IHRoaXMuc2lnbjEgPT09IDEgPyAtMSA6IDE7XG4gICAgICB0aGlzLnNpZ25GbGlwRmxhc2gxID0gMC44NTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5zaWduMiA9IHRoaXMuc2lnbjIgPT09IDEgPyAtMSA6IDE7XG4gICAgICB0aGlzLnNpZ25GbGlwRmxhc2gyID0gMC44NTtcbiAgICB9XG4gICAgc291bmQucGxheSgnZmxpcCcsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAgLy8gUmVzcG9uc2l2ZSBMYXlvdXRcbiAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gIHByaXZhdGUgbGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy52dyA9IE1hdGgubWF4KDMyMCwgdyk7XG4gICAgdGhpcy52aCA9IE1hdGgubWF4KDMyMCwgaCk7XG4gICAgdGhpcy5jb21wYWN0ID0gdGhpcy52aCA8IDUwMCB8fCB0aGlzLnZ3IDwgNzIwO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh0aGlzLnZ3IC8gMjA0OCwgdGhpcy52aCAvIDEwMjQpO1xuICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih0aGlzLnZ3IC8gMiwgdGhpcy52aCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gQ29ybmVyIHN0ZWFtIG5venpsZXNcbiAgICBjb25zdCBub3p6bGVTY2FsZSA9IHRoaXMuY29tcGFjdCA/IDAuMjQgOiAwLjM0O1xuICAgIGNvbnN0IG5PZmYgPSB0aGlzLmNvbXBhY3QgPyAyNiA6IDM4O1xuICAgIHRoaXMubm96emxlc1swXS5zZXRQb3NpdGlvbihuT2ZmLCBuT2ZmKS5zZXRTY2FsZShub3p6bGVTY2FsZSk7XG4gICAgdGhpcy5ub3p6bGVzWzFdLnNldFBvc2l0aW9uKHRoaXMudncgLSBuT2ZmLCBuT2ZmKS5zZXRTY2FsZShub3p6bGVTY2FsZSk7XG4gICAgdGhpcy5ub3p6bGVzWzJdLnNldFBvc2l0aW9uKG5PZmYsIHRoaXMudmggLSBuT2ZmKS5zZXRTY2FsZShub3p6bGVTY2FsZSk7XG4gICAgdGhpcy5ub3p6bGVzWzNdLnNldFBvc2l0aW9uKHRoaXMudncgLSBuT2ZmLCB0aGlzLnZoIC0gbk9mZikuc2V0U2NhbGUobm96emxlU2NhbGUpO1xuXG4gICAgLy8gV29ya2JlbmNoIGNlbnRyYWwgZ2VvbWV0cnlcbiAgICB0aGlzLndvcmtiZW5jaENlbnRlclggPSB0aGlzLnZ3IC8gMjtcbiAgICBjb25zdCB0b3BIdWRIID0gdGhpcy5jb21wYWN0ID8gNDQgOiA1ODtcbiAgICBjb25zdCBzcGVjSCA9IHRoaXMuY29tcGFjdCA/IDQwIDogNTQ7XG4gICAgY29uc3QgYm90dG9tSCA9IHRoaXMuY29tcGFjdCA/IDU0IDogNjg7XG4gICAgY29uc3QgdXNhYmxlVG9wID0gdG9wSHVkSCArIHNwZWNIICsgKHRoaXMuY29tcGFjdCA/IDEyIDogMjIpO1xuICAgIGNvbnN0IHVzYWJsZUJvdCA9IHRoaXMudmggLSBib3R0b21IIC0gKHRoaXMuY29tcGFjdCA/IDEwIDogMTgpO1xuICAgIGNvbnN0IHVzYWJsZUggPSBNYXRoLm1heCgxNTAsIHVzYWJsZUJvdCAtIHVzYWJsZVRvcCk7XG5cbiAgICB0aGlzLmJveFcgPSBNYXRoLm1pbih0aGlzLnZ3IC0gKHRoaXMuY29tcGFjdCA/IDE3MCA6IDI4MCksIHRoaXMuY29tcGFjdCA/IDQ2MCA6IDYyMCk7XG4gICAgdGhpcy5ib3hXID0gTWF0aC5tYXgoMjYwLCB0aGlzLmJveFcpO1xuICAgIHRoaXMuYm94SCA9IE1hdGgubWluKHVzYWJsZUggKiAwLjYyLCB0aGlzLmNvbXBhY3QgPyAxMjggOiAyMDApO1xuXG4gICAgaWYgKHRoaXMuY3VycmVudFB1enpsZT8udHlwZSA9PT0gJ2ZhY3RvcicpIHtcbiAgICAgIHRoaXMud29ya2JlbmNoQ2VudGVyWSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjM4O1xuICAgICAgdGhpcy5yYWlsWSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjg0O1xuICAgICAgdGhpcy5yYWlsTGVmdCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCAtIHRoaXMuYm94VyAqIDAuNDI7XG4gICAgICB0aGlzLnJhaWxSaWdodCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCArIHRoaXMuYm94VyAqIDAuMjg7XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIEV4cGFuZCBtb2RlOiByYWlsIHNpdHMgY2xlYW5seSBhYm92ZSB0aGUgYXJlYS1tb2RlbCBib3hcbiAgICAgIHRoaXMucmFpbFkgPSB1c2FibGVUb3AgKyB1c2FibGVIICogMC4xNjtcbiAgICAgIHRoaXMud29ya2JlbmNoQ2VudGVyWSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjYyO1xuICAgICAgdGhpcy5yYWlsTGVmdCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCAtIHRoaXMuYm94VyAqIDAuNTY7XG4gICAgICB0aGlzLnJhaWxSaWdodCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCArIHRoaXMuYm94VyAqIDAuMjU7XG4gICAgfVxuXG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAvLyBQZXItRnJhbWUgVXBkYXRlXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnVwZGF0ZVNpbXVsYXRpb24oZHQpO1xuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVTaW11bGF0aW9uKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmFuaW1UaW1lICs9IGR0O1xuXG4gICAgLy8gRGVjYXkgdHJhbnNpZW50IHZpc3VhbCBlZmZlY3RzXG4gICAgaWYgKHRoaXMuc2lnbkZsaXBGbGFzaDEgPiAwKSB0aGlzLnNpZ25GbGlwRmxhc2gxID0gTWF0aC5tYXgoMCwgdGhpcy5zaWduRmxpcEZsYXNoMSAtIGR0ICogMi4yKTtcbiAgICBpZiAodGhpcy5zaWduRmxpcEZsYXNoMiA+IDApIHRoaXMuc2lnbkZsaXBGbGFzaDIgPSBNYXRoLm1heCgwLCB0aGlzLnNpZ25GbGlwRmxhc2gyIC0gZHQgKiAyLjIpO1xuICAgIGlmICh0aGlzLnN1Y2Nlc3NGbGFzaCA+IDApIHRoaXMuc3VjY2Vzc0ZsYXNoID0gTWF0aC5tYXgoMCwgdGhpcy5zdWNjZXNzRmxhc2ggLSBkdCAqIDEuOCk7XG4gICAgaWYgKHRoaXMuc2hha2VUaW1lciA+IDApIHRoaXMuc2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc2hha2VUaW1lciAtIGR0KTtcbiAgICBpZiAodGhpcy5jcmFja0FscGhhID4gMCAmJiAhdGhpcy5sb2NrZWRUcmFuc2l0aW9uKSB7XG4gICAgICB0aGlzLmNyYWNrQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmNyYWNrQWxwaGEgLSBkdCAqIDAuNDUpO1xuICAgIH1cbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyID4gMCkge1xuICAgICAgdGhpcy5mZWVkYmFja1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5mZWVkYmFja1RpbWVyIC0gZHQpO1xuICAgICAgaWYgKHRoaXMuZmVlZGJhY2tUaW1lciA9PT0gMCkgdGhpcy5mZWVkYmFja1RleHQgPSAnJztcbiAgICB9XG5cbiAgICAvLyBDbGFtcCAmIGJlYW0gc21vb3RoIG1vdGlvblxuICAgIGlmICh0aGlzLmxvY2tlZFRyYW5zaXRpb24gJiYgdGhpcy5wcmVzc3VyZSA8IDEwMCkge1xuICAgICAgdGhpcy5jbGFtcE9mZnNldCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmNsYW1wT2Zmc2V0LCAtMjQsIE1hdGgubWluKDEsIGR0ICogMTQpKTtcbiAgICAgIGlmICh0aGlzLnN1Y2Nlc3NGbGFzaCA8IDAuNTUpIHtcbiAgICAgICAgdGhpcy5iZWFtU2xpZGVYICs9IGR0ICogOTAwO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCB0YXJnZXRDbGFtcCA9XG4gICAgICAgIHRoaXMuY3VycmVudFB1enpsZT8udHlwZSA9PT0gJ2ZhY3RvcicgPyAtdGhpcy5wdWNrUHJvZ3Jlc3MgKiAyMiA6IDA7XG4gICAgICB0aGlzLmNsYW1wT2Zmc2V0ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuY2xhbXBPZmZzZXQsIHRhcmdldENsYW1wLCBNYXRoLm1pbigxLCBkdCAqIDEwKSk7XG4gICAgICB0aGlzLmJlYW1TbGlkZVggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5iZWFtU2xpZGVYLCAwLCBNYXRoLm1pbigxLCBkdCAqIDEyKSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGhvbG9ncmFwaGljIHN0ZWFtIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnN0ZWFtUGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5zdGVhbVBhcnRpY2xlc1tpXTtcbiAgICAgIHAubGlmZSArPSBkdDtcbiAgICAgIGlmIChwLmxpZmUgPj0gcC5tYXhMaWZlKSB7XG4gICAgICAgIHAuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICAgICAgdGhpcy5zdGVhbVBhcnRpY2xlcy5zcGxpY2UoaSwgMSk7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgY29uc3QgcHJvZyA9IHAubGlmZSAvIHAubWF4TGlmZTtcbiAgICAgIHAuc3ByaXRlLnggKz0gcC52eCAqIGR0ICogKDEgLSBwcm9nICogMC41KTtcbiAgICAgIHAuc3ByaXRlLnkgKz0gcC52eSAqIGR0ICogKDEgLSBwcm9nICogMC41KTtcbiAgICAgIHAuc3ByaXRlLnNldFNjYWxlKFBoYXNlci5NYXRoLkxpbmVhcihwLnN0YXJ0U2NhbGUsIHAuZW5kU2NhbGUsIHByb2cpKTtcbiAgICAgIHAuc3ByaXRlLnNldEFscGhhKCgxIC0gcHJvZykgKiAwLjc4KTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdBbmltYXRlZEVmZmVjdHMoKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAvLyBUZXh0IFBvb2wgSGVscGVyXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICBwcml2YXRlIGdldFRleHQoXG4gICAga2V5OiBzdHJpbmcsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBjb250ZW50OiBzdHJpbmcsXG4gICAgc3R5bGU6IFBoYXNlci5UeXBlcy5HYW1lT2JqZWN0cy5UZXh0LlRleHRTdHlsZSxcbiAgICBkZXB0aCA9IDE1LFxuICAgIG9yaWdpblggPSAwLjUsXG4gICAgb3JpZ2luWSA9IDAuNVxuICApOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB7XG4gICAgbGV0IHR4dCA9IHRoaXMudWlUZXh0cy5nZXQoa2V5KTtcbiAgICBpZiAoIXR4dCkge1xuICAgICAgdHh0ID0gdGhpcy5hZGQudGV4dCh4LCB5LCBjb250ZW50LCBzdHlsZSkuc2V0RGVwdGgoZGVwdGgpLnNldE9yaWdpbihvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICAgIHRoaXMudWlUZXh0cy5zZXQoa2V5LCB0eHQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0eHQuc2V0UG9zaXRpb24oeCwgeSk7XG4gICAgICB0eHQuc2V0VGV4dChjb250ZW50KTtcbiAgICAgIHR4dC5zZXRTdHlsZShzdHlsZSk7XG4gICAgICB0eHQuc2V0RGVwdGgoZGVwdGgpO1xuICAgICAgdHh0LnNldE9yaWdpbihvcmlnaW5YLCBvcmlnaW5ZKTtcbiAgICAgIHR4dC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIH1cbiAgICByZXR1cm4gdHh0O1xuICB9XG5cbiAgcHJpdmF0ZSBoaWRlQWxsVGV4dHMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCB0eHQgb2YgdGhpcy51aVRleHRzLnZhbHVlcygpKSB7XG4gICAgICB0eHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGRIaXQoaWQ6IHN0cmluZywgeDogbnVtYmVyLCB5OiBudW1iZXIsIHc6IG51bWJlciwgaDogbnVtYmVyLCBvbkNsaWNrOiAoKSA9PiB2b2lkKTogdm9pZCB7XG4gICAgdGhpcy5oaXRSZWdpb25zLnB1c2goeyBpZCwgeCwgeSwgdywgaCwgb25DbGljayB9KTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAvLyBGdWxsIFVJICYgV29ya2JlbmNoIFJlbmRlclxuICAvLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbiAgcHJpdmF0ZSByZWRyYXdBbGwoKTogdm9pZCB7XG4gICAgLy8gUmUtc3luYyByYWlsWS93b3JrYmVuY2hDZW50ZXJZIGlmIHB1enpsZSB0eXBlIHN3aXRjaGVkXG4gICAgY29uc3QgdG9wSHVkSCA9IHRoaXMuY29tcGFjdCA/IDQ0IDogNTg7XG4gICAgY29uc3Qgc3BlY0ggPSB0aGlzLmNvbXBhY3QgPyA0MCA6IDU0O1xuICAgIGNvbnN0IGJvdHRvbUggPSB0aGlzLmNvbXBhY3QgPyA1NCA6IDY4O1xuICAgIGNvbnN0IHVzYWJsZVRvcCA9IHRvcEh1ZEggKyBzcGVjSCArICh0aGlzLmNvbXBhY3QgPyAxMiA6IDIyKTtcbiAgICBjb25zdCB1c2FibGVCb3QgPSB0aGlzLnZoIC0gYm90dG9tSCAtICh0aGlzLmNvbXBhY3QgPyAxMCA6IDE4KTtcbiAgICBjb25zdCB1c2FibGVIID0gTWF0aC5tYXgoMTUwLCB1c2FibGVCb3QgLSB1c2FibGVUb3ApO1xuXG4gICAgaWYgKHRoaXMuY3VycmVudFB1enpsZT8udHlwZSA9PT0gJ2ZhY3RvcicpIHtcbiAgICAgIHRoaXMud29ya2JlbmNoQ2VudGVyWSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjM3O1xuICAgICAgdGhpcy5yYWlsWSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjg0O1xuICAgICAgdGhpcy5yYWlsTGVmdCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCAtIHRoaXMuYm94VyAqIDAuNDQ7XG4gICAgICB0aGlzLnJhaWxSaWdodCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCArIHRoaXMuYm94VyAqIDAuMjQ7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucmFpbFkgPSB1c2FibGVUb3AgKyB1c2FibGVIICogMC4xNTtcbiAgICAgIHRoaXMud29ya2JlbmNoQ2VudGVyWSA9IHVzYWJsZVRvcCArIHVzYWJsZUggKiAwLjYyO1xuICAgICAgdGhpcy5yYWlsTGVmdCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCAtIHRoaXMuYm94VyAqIDAuNTg7XG4gICAgICB0aGlzLnJhaWxSaWdodCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWCArIHRoaXMuYm94VyAqIDAuMjU7XG4gICAgfVxuXG4gICAgdGhpcy5oaXRSZWdpb25zID0gW107XG4gICAgdGhpcy5oaWRlQWxsVGV4dHMoKTtcbiAgICB0aGlzLndvcmtiZW5jaEdmeC5jbGVhcigpO1xuICAgIHRoaXMuaHVkR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBQb3NpdGlvbiBsaXZlIHByZXNzIGhhcmR3YXJlICh2aXNpYmxlIGluIHRpdGxlIGJhY2tncm91bmQgJiBnYW1lcGxheSEpXG4gICAgdGhpcy5wb3NpdGlvbkhhcmR3YXJlKCk7XG5cbiAgICBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnICYmIHRoaXMuY3VycmVudFB1enpsZSkge1xuICAgICAgdGhpcy5wdWNrU3ByaXRlLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLmRyYXdUb3BIdWQodG9wSHVkSCk7XG4gICAgICB0aGlzLmRyYXdTcGVjQmFubmVyKHRvcEh1ZEgsIHNwZWNIKTtcbiAgICAgIGlmICh0aGlzLmN1cnJlbnRQdXp6bGUudHlwZSA9PT0gJ2V4cGFuZCcpIHtcbiAgICAgICAgdGhpcy5kcmF3RXhwYW5kV29ya2JlbmNoKHRoaXMuY3VycmVudFB1enpsZSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmRyYXdGYWN0b3JXb3JrYmVuY2godGhpcy5jdXJyZW50UHV6emxlKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZHJhd0JvdHRvbUFjdGlvbkJhcihib3R0b21IKTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuc2NyZWVuU3RhdGUgPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucHVja1Nwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuZHJhd1RpdGxlT3ZlcmxheSgpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ2dhbWVvdmVyJykge1xuICAgICAgdGhpcy5wdWNrU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5kcmF3VG9wSHVkKHRvcEh1ZEgpO1xuICAgICAgdGhpcy5kcmF3R2FtZU92ZXJPdmVybGF5KCk7XG4gICAgfVxuXG4gICAgdGhpcy5kcmF3QW5pbWF0ZWRFZmZlY3RzKCk7XG4gIH1cblxuICBwcml2YXRlIHBvc2l0aW9uSGFyZHdhcmUoKTogdm9pZCB7XG4gICAgY29uc3Qgc2hha2VYID0gdGhpcy5zaGFrZVRpbWVyID4gMCA/IE1hdGguc2luKHRoaXMuYW5pbVRpbWUgKiA3MCkgKiA2ICogKHRoaXMuc2hha2VUaW1lciAvIDAuMzYpIDogMDtcbiAgICBjb25zdCBzaGFrZVkgPSB0aGlzLnNoYWtlVGltZXIgPiAwID8gTWF0aC5jb3ModGhpcy5hbmltVGltZSAqIDYyKSAqIDQgKiAodGhpcy5zaGFrZVRpbWVyIC8gMC4zNikgOiAwO1xuICAgIGNvbnN0IGN4ID0gdGhpcy53b3JrYmVuY2hDZW50ZXJYICsgc2hha2VYO1xuICAgIGNvbnN0IGN5ID0gdGhpcy53b3JrYmVuY2hDZW50ZXJZICsgc2hha2VZO1xuXG4gICAgLy8gQmVhbSB0cnVzcyBiZWhpbmQgdGhlIGFyZWEtbW9kZWwgY2VsbHNcbiAgICBjb25zdCBiZWFtU2NhbGVYID0gKHRoaXMuYm94VyAqIDEuMDQpIC8gNTEyO1xuICAgIGNvbnN0IGJlYW1TY2FsZVkgPSBNYXRoLm1pbihiZWFtU2NhbGVYICogMS4yNSwgKHRoaXMuYm94SCAqIDAuOTUpIC8gMTQwKTtcbiAgICB0aGlzLmJlYW1TcHJpdGVcbiAgICAgIC5zZXRQb3NpdGlvbihjeCArIHRoaXMuYmVhbVNsaWRlWCwgY3kpXG4gICAgICAuc2V0U2NhbGUoYmVhbVNjYWxlWCwgYmVhbVNjYWxlWSlcbiAgICAgIC5zZXRBbHBoYSh0aGlzLnNjcmVlblN0YXRlID09PSAndGl0bGUnID8gMC41NSA6IDAuODgpO1xuXG4gICAgLy8gTWV0YWxsaWMgaHlkcmF1bGljIGNsYW1wIGJyYWNrZXRzIGZsYW5raW5nIHRoZSBib3hcbiAgICBjb25zdCBjbGFtcFNjYWxlID0gKHRoaXMuYm94SCAqIDEuMDgpIC8gMjQ4O1xuICAgIGNvbnN0IGhhbGZXID0gdGhpcy5ib3hXIC8gMiArICh0aGlzLmNvbXBhY3QgPyAyMiA6IDM0KSArIHRoaXMuY2xhbXBPZmZzZXQ7XG4gICAgdGhpcy5jbGFtcExlZnQuc2V0UG9zaXRpb24oY3ggLSBoYWxmVywgY3kpLnNldFNjYWxlKGNsYW1wU2NhbGUpO1xuICAgIHRoaXMuY2xhbXBSaWdodC5zZXRQb3NpdGlvbihjeCArIGhhbGZXLCBjeSkuc2V0U2NhbGUoY2xhbXBTY2FsZSk7XG5cbiAgICAvLyBNdWx0aXBsaWVyIC8gR0NGIHB1Y2sgb24gdGhlIHJhaWxcbiAgICBjb25zdCBwdWNrWCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnJhaWxMZWZ0LCB0aGlzLnJhaWxSaWdodCwgdGhpcy5wdWNrUHJvZ3Jlc3MpO1xuICAgIGNvbnN0IHB1Y2tTY2FsZSA9IHRoaXMuY29tcGFjdCA/IDAuMjIgOiAwLjI4O1xuICAgIHRoaXMucHVja1Nwcml0ZS5zZXRQb3NpdGlvbihwdWNrWCwgdGhpcy5yYWlsWSkuc2V0U2NhbGUocHVja1NjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1RvcEh1ZCh0b3BIOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5odWRHZng7XG4gICAgY29uc3QgcGFkWCA9IHRoaXMuY29tcGFjdCA/IDY0IDogODg7XG5cbiAgICAvLyBTbGVlayBkYXJrLW5hdnkgdHJhbnNsdWNlbnQgSFVEIHN0cmlwXG4gICAgZy5maWxsU3R5bGUoMHgwNjEzMjIsIDAuODgpO1xuICAgIGcuZmlsbFJlY3QoMCwgMCwgdGhpcy52dywgdG9wSCk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC40NSk7XG4gICAgZy5saW5lQmV0d2VlbigwLCB0b3BILCB0aGlzLnZ3LCB0b3BIKTtcblxuICAgIC8vIExlZnQ6IE9yZGVyIG51bWJlciArIE1vZGUgcGlsbFxuICAgIGNvbnN0IG9yZGVyU3RyID0gYE9SREVSICMke1N0cmluZyh0aGlzLm9yZGVyTnVtYmVyKS5wYWRTdGFydCgyLCAnMCcpfWA7XG4gICAgY29uc3QgbW9kZVN0ciA9XG4gICAgICB0aGlzLmN1cnJlbnRQdXp6bGU/LnR5cGUgPT09ICdmYWN0b3InID8gJ0NPTVBSRVNTIEdDRicgOiAnVU5GT0xEIFNQRUMnO1xuICAgIGNvbnN0IG1vZGVDb2wgPSB0aGlzLmN1cnJlbnRQdXp6bGU/LnR5cGUgPT09ICdmYWN0b3InID8gMHgzOGJkZjggOiAweDIyZDNlZTtcblxuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdodWRfb3JkZXInLFxuICAgICAgcGFkWCxcbiAgICAgIHRvcEggLyAyLFxuICAgICAgb3JkZXJTdHIsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzE0cHgnIDogJzE3cHgnLFxuICAgICAgICBjb2xvcjogJyNlMGYyZmUnLFxuICAgICAgfSxcbiAgICAgIDE2LFxuICAgICAgMCxcbiAgICAgIDAuNVxuICAgICk7XG5cbiAgICBjb25zdCBwaWxsWCA9IHBhZFggKyAodGhpcy5jb21wYWN0ID8gOTQgOiAxMTgpO1xuICAgIGNvbnN0IHBpbGxXID0gdGhpcy5jb21wYWN0ID8gMTA0IDogMTI2O1xuICAgIGNvbnN0IHBpbGxIID0gdGhpcy5jb21wYWN0ID8gMjIgOiAyNjtcbiAgICBnLmZpbGxTdHlsZShtb2RlQ29sLCAwLjE2KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChwaWxsWCwgdG9wSCAvIDIgLSBwaWxsSCAvIDIsIHBpbGxXLCBwaWxsSCwgNSk7XG4gICAgZy5saW5lU3R5bGUoMS4yLCBtb2RlQ29sLCAwLjgpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocGlsbFgsIHRvcEggLyAyIC0gcGlsbEggLyAyLCBwaWxsVywgcGlsbEgsIDUpO1xuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2h1ZF9tb2RlJyxcbiAgICAgIHBpbGxYICsgcGlsbFcgLyAyLFxuICAgICAgdG9wSCAvIDIsXG4gICAgICBtb2RlU3RyLFxuICAgICAge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxMXB4JyA6ICcxM3B4JyxcbiAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgIH0sXG4gICAgICAxNlxuICAgICk7XG5cbiAgICAvLyBDZW50ZXItUmlnaHQgU3RhdHM6IFNoaXBwZWQgJiBTY29yZVxuICAgIGNvbnN0IHN0YXRzWCA9IHRoaXMudncgKiAwLjU7XG4gICAgY29uc3Qgc3RhdFRleHQgPSB0aGlzLmNvbXBhY3RcbiAgICAgID8gYFNISVBQRUQgJHt0aGlzLnNoaXBwZWR9ICBcdTIwMjIgIFNDT1JFICR7dGhpcy5zY29yZX1gXG4gICAgICA6IGBTSElQUEVEOiAke3RoaXMuc2hpcHBlZH0gICBcdTIwMjIgICBTQ09SRTogJHt0aGlzLnNjb3JlfSAgIFx1MjAyMiAgIFNUUkVBSyBcdTAwRDcke01hdGgubWF4KDEsIHRoaXMuc3RyZWFrKX1gO1xuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdodWRfc3RhdHMnLFxuICAgICAgc3RhdHNYLFxuICAgICAgdG9wSCAvIDIsXG4gICAgICBzdGF0VGV4dCxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTJweCcgOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnI2JhZTZmZCcsXG4gICAgICB9LFxuICAgICAgMTZcbiAgICApO1xuXG4gICAgLy8gUmlnaHQ6IFByZXNzdXJlIEdhdWdlICsgTXV0ZSBCdXR0b25cbiAgICBjb25zdCBtdXRlU2l6ZSA9IHRoaXMuY29tcGFjdCA/IDMyIDogMzY7XG4gICAgY29uc3QgbXV0ZVggPSB0aGlzLnZ3IC0gcGFkWCAtIG11dGVTaXplO1xuICAgIGNvbnN0IG11dGVZID0gdG9wSCAvIDIgLSBtdXRlU2l6ZSAvIDI7XG5cbiAgICBnLmZpbGxTdHlsZSgweDBmMjUzZCwgMC45Mik7XG4gICAgZy5maWxsUm91bmRlZFJlY3QobXV0ZVgsIG11dGVZLCBtdXRlU2l6ZSwgbXV0ZVNpemUsIDYpO1xuICAgIGcubGluZVN0eWxlKDEuMiwgMHgzOGJkZjgsIDAuNjUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobXV0ZVgsIG11dGVZLCBtdXRlU2l6ZSwgbXV0ZVNpemUsIDYpO1xuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2h1ZF9tdXRlJyxcbiAgICAgIG11dGVYICsgbXV0ZVNpemUgLyAyLFxuICAgICAgdG9wSCAvIDIsXG4gICAgICBzb3VuZC5pc011dGVkKCkgPyAnTVVURScgOiAnU0ZYJyxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTBweCcgOiAnMTFweCcsXG4gICAgICAgIGNvbG9yOiBzb3VuZC5pc011dGVkKCkgPyAnI2ZiNzE4NScgOiAnIzY3ZThmOScsXG4gICAgICB9LFxuICAgICAgMTZcbiAgICApO1xuXG4gICAgdGhpcy5hZGRIaXQoJ2J0bl9tdXRlJywgbXV0ZVggLSA2LCBtdXRlWSAtIDYsIG11dGVTaXplICsgMTIsIG11dGVTaXplICsgMTIsICgpID0+IHtcbiAgICAgIHNvdW5kLnRvZ2dsZU11dGUoKTtcbiAgICB9KTtcblxuICAgIC8vIFByZXNzdXJlIEdhdWdlIHRvIGxlZnQgb2YgbXV0ZSBidXR0b25cbiAgICBjb25zdCBnYXVnZVcgPSB0aGlzLmNvbXBhY3QgPyA5NiA6IDEzODtcbiAgICBjb25zdCBnYXVnZUggPSB0aGlzLmNvbXBhY3QgPyAxNCA6IDE4O1xuICAgIGNvbnN0IGdhdWdlWCA9IG11dGVYIC0gZ2F1Z2VXIC0gKHRoaXMuY29tcGFjdCA/IDEwIDogMTYpO1xuICAgIGNvbnN0IGdhdWdlWSA9IHRvcEggLyAyIC0gZ2F1Z2VIIC8gMiArICh0aGlzLmNvbXBhY3QgPyA0IDogNSk7XG5cbiAgICB0aGlzLmdldFRleHQoXG4gICAgICAnaHVkX3ByZXNzX2xibCcsXG4gICAgICBnYXVnZVgsXG4gICAgICBnYXVnZVkgLSAodGhpcy5jb21wYWN0ID8gOSA6IDExKSxcbiAgICAgIGBQUkVTU1VSRSAke01hdGgucm91bmQodGhpcy5wcmVzc3VyZSl9JWAsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzEwcHgnIDogJzExcHgnLFxuICAgICAgICBjb2xvcjogdGhpcy5wcmVzc3VyZSA+PSA2NyA/ICcjZmI3MTg1JyA6IHRoaXMucHJlc3N1cmUgPj0gMzQgPyAnI2ZiYmYyNCcgOiAnIzdkZDNmYycsXG4gICAgICB9LFxuICAgICAgMTYsXG4gICAgICAwLFxuICAgICAgMC41XG4gICAgKTtcblxuICAgIGcuZmlsbFN0eWxlKDB4MDkxOTJiLCAxKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChnYXVnZVgsIGdhdWdlWSwgZ2F1Z2VXLCBnYXVnZUgsIDQpO1xuICAgIGNvbnN0IGZpbGxSYXRpbyA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucHJlc3N1cmUgLyAxMDAsIDAsIDEpO1xuICAgIGlmIChmaWxsUmF0aW8gPiAwKSB7XG4gICAgICBjb25zdCBwQ29sb3IgPSB0aGlzLnByZXNzdXJlID49IDY3ID8gMHhmNDNmNWUgOiB0aGlzLnByZXNzdXJlID49IDM0ID8gMHhmNTllMGIgOiAweDIyZDNlZTtcbiAgICAgIGcuZmlsbFN0eWxlKHBDb2xvciwgMC45Mik7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChnYXVnZVggKyAyLCBnYXVnZVkgKyAyLCAoZ2F1Z2VXIC0gNCkgKiBmaWxsUmF0aW8sIGdhdWdlSCAtIDQsIDMpO1xuICAgIH1cbiAgICBnLmxpbmVTdHlsZSgxLjIsIDB4MzhiZGY4LCAwLjY1KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGdhdWdlWCwgZ2F1Z2VZLCBnYXVnZVcsIGdhdWdlSCwgNCk7XG4gICAgLy8gMyBzZWdtZW50IGRpdmlkZXJzXG4gICAgZy5saW5lU3R5bGUoMSwgMHgwNjEzMjIsIDAuODUpO1xuICAgIGcubGluZUJldHdlZW4oZ2F1Z2VYICsgZ2F1Z2VXIC8gMywgZ2F1Z2VZLCBnYXVnZVggKyBnYXVnZVcgLyAzLCBnYXVnZVkgKyBnYXVnZUgpO1xuICAgIGcubGluZUJldHdlZW4oZ2F1Z2VYICsgKGdhdWdlVyAqIDIpIC8gMywgZ2F1Z2VZLCBnYXVnZVggKyAoZ2F1Z2VXICogMikgLyAzLCBnYXVnZVkgKyBnYXVnZUgpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3U3BlY0Jhbm5lcih0b3BIOiBudW1iZXIsIHNwZWNIOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VycmVudFB1enpsZSkgcmV0dXJuO1xuICAgIGNvbnN0IGcgPSB0aGlzLndvcmtiZW5jaEdmeDtcbiAgICBjb25zdCBjeSA9IHRvcEggKyBzcGVjSCAvIDIgKyAodGhpcy5jb21wYWN0ID8gNiA6IDEwKTtcbiAgICBjb25zdCBwbGF0ZVcgPSBNYXRoLm1pbih0aGlzLnZ3IC0gMTIwLCB0aGlzLmNvbXBhY3QgPyA0MjAgOiA1NjApO1xuXG4gICAgZy5maWxsU3R5bGUoMHgwODE5MmMsIDAuOSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy52dyAvIDIgLSBwbGF0ZVcgLyAyLCBjeSAtIHNwZWNIIC8gMiwgcGxhdGVXLCBzcGVjSCwgOCk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC43KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KHRoaXMudncgLyAyIC0gcGxhdGVXIC8gMiwgY3kgLSBzcGVjSCAvIDIsIHBsYXRlVywgc3BlY0gsIDgpO1xuXG4gICAgY29uc3QgZGlyZWN0aXZlID1cbiAgICAgIHRoaXMuY3VycmVudFB1enpsZS50eXBlID09PSAnZXhwYW5kJ1xuICAgICAgICA/ICdVTkZPTEQgU1BFQzonXG4gICAgICAgIDogJ0ZBQ1RPUiBHQ0Y6JztcbiAgICB0aGlzLmdldFRleHQoXG4gICAgICAnc3BlY19kaXInLFxuICAgICAgdGhpcy52dyAvIDIgLSBwbGF0ZVcgLyAyICsgMTYsXG4gICAgICBjeSxcbiAgICAgIGRpcmVjdGl2ZSxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTJweCcgOiAnMTVweCcsXG4gICAgICAgIGNvbG9yOiAnIzdkZDNmYycsXG4gICAgICB9LFxuICAgICAgMTYsXG4gICAgICAwLFxuICAgICAgMC41XG4gICAgKTtcblxuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdzcGVjX2V4cHInLFxuICAgICAgdGhpcy52dyAvIDIgKyAodGhpcy5jb21wYWN0ID8gMzYgOiA0OCksXG4gICAgICBjeSxcbiAgICAgIHRoaXMuY3VycmVudFB1enpsZS5sYWJlbCxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMjBweCcgOiAnMjhweCcsXG4gICAgICAgIGNvbG9yOiAnI2YwZjlmZicsXG4gICAgICB9LFxuICAgICAgMTZcbiAgICApO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RXhwYW5kV29ya2JlbmNoKHA6IEV4cGFuZFB1enpsZSk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLndvcmtiZW5jaEdmeDtcbiAgICBjb25zdCBjeCA9IHRoaXMud29ya2JlbmNoQ2VudGVyWDtcbiAgICBjb25zdCBjeSA9IHRoaXMud29ya2JlbmNoQ2VudGVyWTtcbiAgICBjb25zdCBoYWxmVyA9IHRoaXMuYm94VyAvIDI7XG4gICAgY29uc3QgaGFsZkggPSB0aGlzLmJveEggLyAyO1xuICAgIGNvbnN0IGNlbGxXID0gdGhpcy5ib3hXIC8gMjtcbiAgICBjb25zdCBjZWxsMVggPSBjeCAtIGNlbGxXIC8gMjtcbiAgICBjb25zdCBjZWxsMlggPSBjeCArIGNlbGxXIC8gMjtcblxuICAgIC8vIDEuIE11bHRpcGxpZXIgUmFpbCBUcmFja1xuICAgIGcuZmlsbFN0eWxlKDB4MDcxNTI1LCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh0aGlzLnJhaWxMZWZ0IC0gMjIsIHRoaXMucmFpbFkgLSAxMiwgdGhpcy5yYWlsUmlnaHQgLSB0aGlzLnJhaWxMZWZ0ICsgNDQsIDI0LCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC41NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLnJhaWxMZWZ0IC0gMjIsIHRoaXMucmFpbFkgLSAxMiwgdGhpcy5yYWlsUmlnaHQgLSB0aGlzLnJhaWxMZWZ0ICsgNDQsIDI0LCAxMik7XG5cbiAgICAvLyBBY3RpdmUgcHJvZ3Jlc3MgZ2xvdyBhbG9uZyByYWlsXG4gICAgY29uc3QgcHVja1ggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5yYWlsTGVmdCwgdGhpcy5yYWlsUmlnaHQsIHRoaXMucHVja1Byb2dyZXNzKTtcbiAgICBnLmZpbGxTdHlsZSgweDIyZDNlZSwgMC4zNSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QodGhpcy5yYWlsTGVmdCAtIDE0LCB0aGlzLnJhaWxZIC0gNSwgTWF0aC5tYXgoMTIsIHB1Y2tYIC0gdGhpcy5yYWlsTGVmdCArIDE0KSwgMTAsIDUpO1xuXG4gICAgLy8gUmFpbCB0YXJnZXQgbm90Y2hlcyBhYm92ZSBDZWxsIDEgYW5kIENlbGwgMlxuICAgIGNvbnN0IG5vdGNoMVggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5yYWlsTGVmdCwgdGhpcy5yYWlsUmlnaHQsIDAuNDgpO1xuICAgIGNvbnN0IG5vdGNoMlggPSBQaGFzZXIuTWF0aC5MaW5lYXIodGhpcy5yYWlsTGVmdCwgdGhpcy5yYWlsUmlnaHQsIDAuOTUpO1xuICAgIGcuZmlsbFN0eWxlKHRoaXMudGVybTFSZWFjaGVkID8gMHgyMmQzZWUgOiAweDMzNDE1NSwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKG5vdGNoMVgsIHRoaXMucmFpbFksIDYpO1xuICAgIGcuZmlsbFN0eWxlKHRoaXMudGVybTJSZWFjaGVkID8gMHgyMmQzZWUgOiAweDMzNDE1NSwgMSk7XG4gICAgZy5maWxsQ2lyY2xlKG5vdGNoMlgsIHRoaXMucmFpbFksIDYpO1xuXG4gICAgLy8gTXVsdGlwbGllciB2YWx1ZSBwcmludGVkIGNsZWFubHkgb3ZlciB0aGUgcHVja1xuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdwdWNrX3ZhbCcsXG4gICAgICBwdWNrWCxcbiAgICAgIHRoaXMucmFpbFksXG4gICAgICByYXRGb3JtYXQocC5tdWx0aXBsaWVyKSxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTVweCcgOiAnMTlweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNDEyMjEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9LFxuICAgICAgMTVcbiAgICApO1xuXG4gICAgLy8gUXVpY2stdGFwIHRhcmdldCBvbiByYWlsIHJpZ2h0IHNpZGUgZm9yIGVhc3kgY2xpY2stdG8tZGlzdHJpYnV0ZVxuICAgIGlmICghdGhpcy50ZXJtMlJlYWNoZWQpIHtcbiAgICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICAgJ3JhaWxfY3VlJyxcbiAgICAgICAgdGhpcy5yYWlsUmlnaHQgKyAodGhpcy5jb21wYWN0ID8gMzQgOiA0NiksXG4gICAgICAgIHRoaXMucmFpbFksXG4gICAgICAgICdTTElERSBcdTI3OTQnLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzExcHgnIDogJzEzcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzM4ZThmZicsXG4gICAgICAgIH0sXG4gICAgICAgIDE1LFxuICAgICAgICAwLFxuICAgICAgICAwLjVcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gMi4gQ3Jpc3AgTmVvbi1CbHVlIERpc3RyaWJ1dGl2ZSBBcmNzIGZyb20gTXVsdGlwbGllciBEb2NrIHRvIENlbGwgMSAmIENlbGwgMlxuICAgIGNvbnN0IGRvY2tYID0gdGhpcy5yYWlsTGVmdDtcbiAgICBjb25zdCBkb2NrWSA9IHRoaXMucmFpbFkgKyAxODtcbiAgICBjb25zdCBib3hUb3BZID0gY3kgLSBoYWxmSDtcblxuICAgIGlmICh0aGlzLnRlcm0xUmVhY2hlZCkge1xuICAgICAgdGhpcy5kcmF3TmVvbkFyYyhnLCBkb2NrWCwgZG9ja1ksIGNlbGwxWCwgYm94VG9wWSArIDQsIDB4MjJkM2VlLCB0aGlzLnNpZ25GbGlwRmxhc2gxID4gMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLnRlcm0yUmVhY2hlZCkge1xuICAgICAgdGhpcy5kcmF3TmVvbkFyYyhnLCBkb2NrWCwgZG9ja1ksIGNlbGwyWCwgYm94VG9wWSArIDQsIDB4MzhiZGY4LCB0aGlzLnNpZ25GbGlwRmxhc2gyID4gMCk7XG4gICAgfVxuXG4gICAgLy8gMy4gQXJlYS1Nb2RlbCAyLUNlbGwgQm94IEZyYW1lXG4gICAgZy5maWxsU3R5bGUoMHgwNzE1MjUsIDAuODQpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGN4IC0gaGFsZlcsIGN5IC0gaGFsZkgsIHRoaXMuYm94VywgdGhpcy5ib3hILCAxMCk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHgyMmQzZWUsIDAuNzgpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBoYWxmVywgY3kgLSBoYWxmSCwgdGhpcy5ib3hXLCB0aGlzLmJveEgsIDEwKTtcbiAgICAvLyBDZW50ZXIgZGl2aWRlclxuICAgIGcubGluZVN0eWxlKDEuNSwgMHgyMmQzZWUsIDAuNDUpO1xuICAgIGcubGluZUJldHdlZW4oY3gsIGN5IC0gaGFsZkggKyA4LCBjeCwgY3kgKyBoYWxmSCAtIDgpO1xuXG4gICAgLy8gSGlnaGxpZ2h0IGFjdGl2ZSBjZWxsIGJvcmRlclxuICAgIGNvbnN0IGFjdExlZnQgPSB0aGlzLmFjdGl2ZUNlbGwgPT09IDEgPyBjeCAtIGhhbGZXICsgNCA6IGN4ICsgNDtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDY3ZThmOSwgMC41NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChhY3RMZWZ0LCBjeSAtIGhhbGZIICsgNCwgY2VsbFcgLSA4LCB0aGlzLmJveEggLSA4LCA3KTtcblxuICAgIC8vIDQuIFJlbmRlciBUZXJtIDEgJiBUZXJtIDIgQ2VsbHNcbiAgICBjb25zdCB7IHhWYWwsIGNWYWwgfSA9IHRoaXMuZ2V0RXhwYW5kU2VsZWN0ZWRUZXJtcyhwKTtcbiAgICB0aGlzLmRyYXdFeHBhbmRDZWxsKDEsIGNlbGwxWCwgY3ksIGNlbGxXLCB0aGlzLmJveEgsIHAubXVsdGlwbGllciwgcC5pbm5lclgsIHhWYWwsIHRoaXMudGVybTFSZWFjaGVkLCB0aGlzLnNpZ25GbGlwRmxhc2gxLCBwKTtcbiAgICB0aGlzLmRyYXdFeHBhbmRDZWxsKDIsIGNlbGwyWCwgY3ksIGNlbGxXLCB0aGlzLmJveEgsIHAubXVsdGlwbGllciwgcC5pbm5lckMsIGNWYWwsIHRoaXMudGVybTJSZWFjaGVkLCB0aGlzLnNpZ25GbGlwRmxhc2gyLCBwKTtcblxuICAgIC8vIDUuIEZpcnN0LXB1enpsZSB1bm9idHJ1c2l2ZSB2aXN1YWwgY3VlXG4gICAgaWYgKCF0aGlzLmhpbnREaXNtaXNzZWRFeHBhbmQgJiYgdGhpcy5vcmRlck51bWJlciA9PT0gMSkge1xuICAgICAgdGhpcy5nZXRUZXh0KFxuICAgICAgICAnaGludF9iYW5uZXInLFxuICAgICAgICBjeCxcbiAgICAgICAgY3kgKyBoYWxmSCArICh0aGlzLmNvbXBhY3QgPyAxNCA6IDIwKSxcbiAgICAgICAgJ0RSQUcgUFVDSyBBQ1JPU1MgQk9USCBURVJNUyAgXHUyMDIyICBDQUxJQlJBVEUgU0lHTiAmIFZBTFVFICBcdTIwMjIgIFBSRVNTIExPQ0sgQkVBTScsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcsXG4gICAgICAgICAgY29sb3I6ICcjN2RkM2ZjJyxcbiAgICAgICAgfSxcbiAgICAgICAgMTZcbiAgICAgICk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3RXhwYW5kQ2VsbChcbiAgICBjZWxsSWR4OiAxIHwgMixcbiAgICBjZWxsWDogbnVtYmVyLFxuICAgIGN5OiBudW1iZXIsXG4gICAgY2VsbFc6IG51bWJlcixcbiAgICBib3hIOiBudW1iZXIsXG4gICAgbXVsdDogUmF0LFxuICAgIGlubmVyVGVybTogUmF0LFxuICAgIHNlbGVjdGVkVmFsOiBSYXQsXG4gICAgcmVhY2hlZDogYm9vbGVhbixcbiAgICBmbGlwRmxhc2g6IG51bWJlcixcbiAgICBwOiBFeHBhbmRQdXp6bGVcbiAgKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMud29ya2JlbmNoR2Z4O1xuICAgIGNvbnN0IGlzWCA9IGNlbGxJZHggPT09IDE7XG4gICAgY29uc3QgaW5uZXJMYWJlbCA9IGlzWCA/IGZvcm1hdFhUZXJtKGlubmVyVGVybSkgOiBmb3JtYXRDb25zdFRlcm0oaW5uZXJUZXJtLCB0cnVlKTtcbiAgICBjb25zdCB0b3BZID0gY3kgLSBib3hIIC8gMiArICh0aGlzLmNvbXBhY3QgPyAxOCA6IDI2KTtcblxuICAgIC8vIFRvcCBpbm5lciB0ZXJtIGhlYWRlclxuICAgIGNvbnN0IG11bHRQcm9tcHQgPSByZWFjaGVkXG4gICAgICA/IGAke3JhdEZvcm1hdChtdWx0KX0gXHUwMEI3ICgke2lubmVyTGFiZWx9KWBcbiAgICAgIDogYFRFUk0gJHtjZWxsSWR4fTogICR7aW5uZXJMYWJlbH1gO1xuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgIGBjZWxsX3RvcF8ke2NlbGxJZHh9YCxcbiAgICAgIGNlbGxYLFxuICAgICAgdG9wWSxcbiAgICAgIG11bHRQcm9tcHQsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzEycHgnIDogJzE1cHgnLFxuICAgICAgICBjb2xvcjogcmVhY2hlZCA/ICcjN2RkM2ZjJyA6ICcjNjQ3NDhiJyxcbiAgICAgIH0sXG4gICAgICAxNlxuICAgICk7XG5cbiAgICAvLyBTaWduIGZsaXAgY2FsbG91dCBiYWRnZSBpZiBvdXRlciBtdWx0aXBsaWVyIGlzIG5lZ2F0aXZlIGFuZCBjZWxsIHJlYWNoZWRcbiAgICBpZiAocmVhY2hlZCAmJiBtdWx0Lm4gPCAwKSB7XG4gICAgICBjb25zdCBiYWRnZUNvbG9yID0gZmxpcEZsYXNoID4gMCA/ICcjZmRlMDQ3JyA6ICcjMzhiZGY4JztcbiAgICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICAgYGNlbGxfZmxpcF8ke2NlbGxJZHh9YCxcbiAgICAgICAgY2VsbFgsXG4gICAgICAgIHRvcFkgKyAodGhpcy5jb21wYWN0ID8gMTUgOiAyMSksXG4gICAgICAgIGlubmVyVGVybS5uIDwgMCA/ICdTSUdOIEZMSVA6IChcdTIyMTIpXHUwMEQ3KFx1MjIxMikgPSAoKyknIDogJ1NJR04gRkxJUDogKFx1MjIxMilcdTAwRDcoKykgPSAoXHUyMjEyKScsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTBweCcgOiAnMTJweCcsXG4gICAgICAgICAgY29sb3I6IGJhZGdlQ29sb3IsXG4gICAgICAgIH0sXG4gICAgICAgIDE2XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIENlbnRlciBsaXZlIG91dHB1dCB2YWx1ZVxuICAgIGNvbnN0IG91dFN0ciA9IHJlYWNoZWRcbiAgICAgID8gaXNYXG4gICAgICAgID8gZm9ybWF0WFRlcm0oc2VsZWN0ZWRWYWwsIGZhbHNlKVxuICAgICAgICA6IGZvcm1hdENvbnN0VGVybShzZWxlY3RlZFZhbCwgdHJ1ZSlcbiAgICAgIDogJ1x1MjAxNCBMT0NLRUQgXHUyMDE0JztcblxuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgIGBjZWxsX3ZhbF8ke2NlbGxJZHh9YCxcbiAgICAgIGNlbGxYLFxuICAgICAgY3kgKyAodGhpcy5jb21wYWN0ID8gMiA6IDQpLFxuICAgICAgb3V0U3RyLFxuICAgICAge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6IHJlYWNoZWQgPyAodGhpcy5jb21wYWN0ID8gJzI0cHgnIDogJzM0cHgnKSA6IHRoaXMuY29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6IHJlYWNoZWQgPyAoZmxpcEZsYXNoID4gMCA/ICcjZmRlMDQ3JyA6ICcjZTBmMmZlJykgOiAnIzQ3NTU2OScsXG4gICAgICB9LFxuICAgICAgMTZcbiAgICApO1xuXG4gICAgLy8gQm90dG9tIHRhY3RpbGUgY2FsaWJyYXRpb24gYnV0dG9uczogWyBcdTAwQjEgXSAgWyBcdTI1QzAgXSAgWyBcdTI1QjYgXVxuICAgIGNvbnN0IGJ0blkgPSBjeSArIGJveEggLyAyIC0gKHRoaXMuY29tcGFjdCA/IDI0IDogMzIpO1xuICAgIGNvbnN0IGJ0bkggPSB0aGlzLmNvbXBhY3QgPyAzMCA6IDM4O1xuICAgIGNvbnN0IGJ0blcgPSB0aGlzLmNvbXBhY3QgPyA0NiA6IDU2O1xuICAgIGNvbnN0IGdhcCA9IHRoaXMuY29tcGFjdCA/IDggOiAxMjtcbiAgICBjb25zdCB0b3RhbFcgPSBidG5XICogMyArIGdhcCAqIDI7XG4gICAgY29uc3Qgc3RhcnRYID0gY2VsbFggLSB0b3RhbFcgLyAyO1xuXG4gICAgY29uc3QgYWxwaGEgPSByZWFjaGVkID8gMSA6IDAuMztcbiAgICBjb25zdCBidG5zOiBBcnJheTx7IGxhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nOyBjb2w6IG51bWJlcjsgZm46ICgpID0+IHZvaWQgfT4gPSBbXG4gICAgICB7XG4gICAgICAgIGxhYmVsOiAnXHUwMEIxJyxcbiAgICAgICAga2V5OiBgYnRuX3NpZ25fJHtjZWxsSWR4fWAsXG4gICAgICAgIGNvbDogMHgwZWE1ZTksXG4gICAgICAgIGZuOiAoKSA9PiB0aGlzLmZsaXBFeHBhbmRTaWduKGNlbGxJZHgpLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgbGFiZWw6ICdcdTI1QzAnLFxuICAgICAgICBrZXk6IGBidG5fZGVjXyR7Y2VsbElkeH1gLFxuICAgICAgICBjb2w6IDB4MWUzYTVmLFxuICAgICAgICBmbjogKCkgPT4gdGhpcy5zdGVwRXhwYW5kQ2VsbChjZWxsSWR4LCAtMSwgcCksXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBsYWJlbDogJ1x1MjVCNicsXG4gICAgICAgIGtleTogYGJ0bl9pbmNfJHtjZWxsSWR4fWAsXG4gICAgICAgIGNvbDogMHgxZTNhNWYsXG4gICAgICAgIGZuOiAoKSA9PiB0aGlzLnN0ZXBFeHBhbmRDZWxsKGNlbGxJZHgsIDEsIHApLFxuICAgICAgfSxcbiAgICBdO1xuXG4gICAgYnRucy5mb3JFYWNoKChiLCBpZHgpID0+IHtcbiAgICAgIGNvbnN0IGJ4ID0gc3RhcnRYICsgaWR4ICogKGJ0blcgKyBnYXApO1xuICAgICAgY29uc3QgYnkgPSBidG5ZIC0gYnRuSCAvIDI7XG4gICAgICBnLmZpbGxTdHlsZShiLmNvbCwgcmVhY2hlZCA/IDAuMzUgOiAwLjE0KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJ4LCBieSwgYnRuVywgYnRuSCwgNik7XG4gICAgICBnLmxpbmVTdHlsZSgxLjQsIDB4MzhiZGY4LCAwLjggKiBhbHBoYSk7XG4gICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGJ4LCBieSwgYnRuVywgYnRuSCwgNik7XG5cbiAgICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICAgYi5rZXksXG4gICAgICAgIGJ4ICsgYnRuVyAvIDIsXG4gICAgICAgIGJ0blksXG4gICAgICAgIGIubGFiZWwsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzE1cHgnIDogJzE4cHgnLFxuICAgICAgICAgIGNvbG9yOiByZWFjaGVkID8gJyNmMGY5ZmYnIDogJyM0NzU1NjknLFxuICAgICAgICB9LFxuICAgICAgICAxNlxuICAgICAgKTtcblxuICAgICAgaWYgKHJlYWNoZWQpIHtcbiAgICAgICAgLy8gR2VuZXJvdXMgNDRweCBtaW5pbXVtIHRhcCBoaXQgem9uZVxuICAgICAgICBjb25zdCBwYWQgPSBNYXRoLm1heCgwLCAoNDQgLSBidG5IKSAvIDIpO1xuICAgICAgICB0aGlzLmFkZEhpdChiLmtleSwgYngsIGJ5IC0gcGFkLCBidG5XLCBidG5IICsgcGFkICogMiwgYi5mbik7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGYWN0b3JXb3JrYmVuY2gocDogRmFjdG9yUHV6emxlKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMud29ya2JlbmNoR2Z4O1xuICAgIGNvbnN0IGN4ID0gdGhpcy53b3JrYmVuY2hDZW50ZXJYO1xuICAgIGNvbnN0IGN5ID0gdGhpcy53b3JrYmVuY2hDZW50ZXJZO1xuICAgIGNvbnN0IGhhbGZXID0gdGhpcy5ib3hXIC8gMjtcbiAgICBjb25zdCBoYWxmSCA9IHRoaXMuYm94SCAvIDI7XG4gICAgY29uc3QgZXh0cmFjdGVkID0gdGhpcy5nZXRGYWN0b3JFeHRyYWN0ZWQocCk7XG4gICAgY29uc3QgZXZhbFJlcyA9IGV2YWx1YXRlRmFjdG9yQXR0ZW1wdChwLCBleHRyYWN0ZWQpO1xuXG4gICAgLy8gMS4gQXJlYS1Nb2RlbCBCb3ggKENvbXByZXNzZWQgaW5zaWRlIG1ldGFsbGljIGNsYW1wcylcbiAgICBnLmZpbGxTdHlsZSgweDA3MTUyNSwgMC44NCk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoY3ggLSBoYWxmVywgY3kgLSBoYWxmSCwgdGhpcy5ib3hXLCB0aGlzLmJveEgsIDEwKTtcbiAgICBjb25zdCBib3JkZXJDb2xvciA9IGV2YWxSZXMudmFsaWRcbiAgICAgID8gMHg0YWRlODBcbiAgICAgIDogZXZhbFJlcy5yZWFzb24gPT09ICdub3RfZGl2aXNpYmxlJ1xuICAgICAgICA/IDB4ZjU5ZTBiXG4gICAgICAgIDogMHgyMmQzZWU7XG4gICAgZy5saW5lU3R5bGUoMiwgYm9yZGVyQ29sb3IsIDAuODUpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoY3ggLSBoYWxmVywgY3kgLSBoYWxmSCwgdGhpcy5ib3hXLCB0aGlzLmJveEgsIDEwKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIGJvcmRlckNvbG9yLCAwLjQpO1xuICAgIGcubGluZUJldHdlZW4oY3gsIGN5IC0gaGFsZkggKyA4LCBjeCwgY3kgKyBoYWxmSCAtIDgpO1xuXG4gICAgLy8gMi4gRXh0cmFjdGVkIEdDRiBob2xvZ3JhcGhpYyBiYWRnZSBjbGVhbmx5IHRvIHRoZSBsZWZ0IG9mIHRoZSBsZWZ0IGNsYW1wXG4gICAgY29uc3QgZ2NmWCA9IGN4IC0gaGFsZlcgLSAodGhpcy5jb21wYWN0ID8gOTggOiAxNDYpO1xuICAgIGNvbnN0IGdjZlcgPSB0aGlzLmNvbXBhY3QgPyA2NCA6IDg0O1xuICAgIGNvbnN0IGdjZkggPSB0aGlzLmNvbXBhY3QgPyA1NCA6IDcwO1xuICAgIGcuZmlsbFN0eWxlKDB4MDgyMDM4LCAwLjk0KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChnY2ZYIC0gZ2NmVyAvIDIsIGN5IC0gZ2NmSCAvIDIsIGdjZlcsIGdjZkgsIDgpO1xuICAgIGcubGluZVN0eWxlKDIsIGJvcmRlckNvbG9yLCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoZ2NmWCAtIGdjZlcgLyAyLCBjeSAtIGdjZkggLyAyLCBnY2ZXLCBnY2ZILCA4KTtcblxuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdmYWNfZ2NmX2xibCcsXG4gICAgICBnY2ZYLFxuICAgICAgY3kgLSBnY2ZIIC8gMiArICh0aGlzLmNvbXBhY3QgPyAxMiA6IDE1KSxcbiAgICAgICdHQ0YnLFxuICAgICAge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4JyxcbiAgICAgICAgY29sb3I6ICcjN2RkM2ZjJyxcbiAgICAgIH0sXG4gICAgICAxNlxuICAgICk7XG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2ZhY19nY2ZfdmFsJyxcbiAgICAgIGdjZlgsXG4gICAgICBjeSArICh0aGlzLmNvbXBhY3QgPyA3IDogOSksXG4gICAgICByYXRGb3JtYXQoZXh0cmFjdGVkKSxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMjBweCcgOiAnMjZweCcsXG4gICAgICAgIGNvbG9yOiBldmFsUmVzLnZhbGlkID8gJyM0YWRlODAnIDogJyNmMGY5ZmYnLFxuICAgICAgfSxcbiAgICAgIDE2XG4gICAgKTtcblxuICAgIC8vIEV4dHJhY3Rpb24gYXJjcyBwdWxsaW5nIGZyb20gQ2VsbCAxICYgQ2VsbCAyIGludG8gR0NGIGJhZGdlXG4gICAgY29uc3QgY2VsbFcgPSB0aGlzLmJveFcgLyAyO1xuICAgIGNvbnN0IGNlbGwxWCA9IGN4IC0gY2VsbFcgLyAyO1xuICAgIGNvbnN0IGNlbGwyWCA9IGN4ICsgY2VsbFcgLyAyO1xuICAgIGlmICh0aGlzLmZhY3RvcklkeCA+IDApIHtcbiAgICAgIHRoaXMuZHJhd05lb25BcmMoZywgY2VsbDFYLCBjeSAtIGhhbGZIICsgNCwgZ2NmWCwgY3kgLSBnY2ZIIC8gMiAtIDIsIGJvcmRlckNvbG9yLCBmYWxzZSk7XG4gICAgICB0aGlzLmRyYXdOZW9uQXJjKGcsIGNlbGwyWCwgY3kgLSBoYWxmSCArIDQsIGdjZlgsIGN5IC0gZ2NmSCAvIDIgLSAyLCBib3JkZXJDb2xvciwgZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIDMuIENlbGwgMSAmIENlbGwgMiBsaXZlIGRpdmlkZWQgdGVybXNcbiAgICBjb25zdCBkcmF3RmFjdG9yQ2VsbCA9IChpZHg6IDEgfCAyLCBjZWxsWDogbnVtYmVyLCBvcmlnOiBSYXQsIGlubmVyOiBSYXQsIGlzWDogYm9vbGVhbikgPT4ge1xuICAgICAgY29uc3Qgb3JpZ1N0ciA9IGlzWCA/IGZvcm1hdFhUZXJtKG9yaWcpIDogZm9ybWF0Q29uc3RUZXJtKG9yaWcsIHRydWUpO1xuICAgICAgY29uc3QgaW5uZXJTdHIgPSBpc1ggPyBmb3JtYXRYVGVybShpbm5lcikgOiBmb3JtYXRDb25zdFRlcm0oaW5uZXIsIHRydWUpO1xuICAgICAgY29uc3QgY2xlYW5JbnQgPSBpbm5lci5kID09PSAxO1xuXG4gICAgICB0aGlzLmdldFRleHQoXG4gICAgICAgIGBmYWNfb3JpZ18ke2lkeH1gLFxuICAgICAgICBjZWxsWCxcbiAgICAgICAgY3kgLSBoYWxmSCArICh0aGlzLmNvbXBhY3QgPyAyMiA6IDMwKSxcbiAgICAgICAgYCR7b3JpZ1N0cn0gIFx1MDBGNyAgKCR7cmF0Rm9ybWF0KGV4dHJhY3RlZCl9KWAsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzEycHgnIDogJzE1cHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzdkZDNmYycsXG4gICAgICAgIH0sXG4gICAgICAgIDE2XG4gICAgICApO1xuXG4gICAgICB0aGlzLmdldFRleHQoXG4gICAgICAgIGBmYWNfcmVzXyR7aWR4fWAsXG4gICAgICAgIGNlbGxYLFxuICAgICAgICBjeSArICh0aGlzLmNvbXBhY3QgPyA2IDogOCksXG4gICAgICAgIGlubmVyU3RyLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcyNnB4JyA6ICczNnB4JyxcbiAgICAgICAgICBjb2xvcjogZXZhbFJlcy52YWxpZCA/ICcjODZlZmFjJyA6IGNsZWFuSW50ID8gJyNlMGYyZmUnIDogJyNmYmJmMjQnLFxuICAgICAgICB9LFxuICAgICAgICAxNlxuICAgICAgKTtcblxuICAgICAgdGhpcy5nZXRUZXh0KFxuICAgICAgICBgZmFjX3N0YXRfJHtpZHh9YCxcbiAgICAgICAgY2VsbFgsXG4gICAgICAgIGN5ICsgaGFsZkggLSAodGhpcy5jb21wYWN0ID8gMTYgOiAyMiksXG4gICAgICAgIGNsZWFuSW50ID8gJ0NMRUFOIElOVEVHRVIgU1RSVVQnIDogJ0ZSQUNUSU9OQUwgUkVNQUlOREVSJyxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxMHB4JyA6ICcxMnB4JyxcbiAgICAgICAgICBjb2xvcjogY2xlYW5JbnQgPyAnIzM4YmRmOCcgOiAnI2Y1OWUwYicsXG4gICAgICAgIH0sXG4gICAgICAgIDE2XG4gICAgICApO1xuICAgIH07XG5cbiAgICBkcmF3RmFjdG9yQ2VsbCgxLCBjZWxsMVgsIHAub3JpZ1gsIGV2YWxSZXMuaW5uZXJYLCB0cnVlKTtcbiAgICBkcmF3RmFjdG9yQ2VsbCgyLCBjZWxsMlgsIHAub3JpZ0MsIGV2YWxSZXMuaW5uZXJDLCBmYWxzZSk7XG5cbiAgICAvLyA0LiBJbnRlcmFjdGl2ZSBHQ0YgRXh0cmFjdG9yIFNsaWRlciBSYWlsICsgU2lnbiBGbGlwIEJ1dHRvblxuICAgIGcuZmlsbFN0eWxlKDB4MDcxNTI1LCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdCh0aGlzLnJhaWxMZWZ0IC0gMjIsIHRoaXMucmFpbFkgLSAxMiwgdGhpcy5yYWlsUmlnaHQgLSB0aGlzLnJhaWxMZWZ0ICsgNDQsIDI0LCAxMik7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDIyZDNlZSwgMC41NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdCh0aGlzLnJhaWxMZWZ0IC0gMjIsIHRoaXMucmFpbFkgLSAxMiwgdGhpcy5yYWlsUmlnaHQgLSB0aGlzLnJhaWxMZWZ0ICsgNDQsIDI0LCAxMik7XG5cbiAgICBjb25zdCBjb3VudCA9IHAuY2FuZGlkYXRlTWFnbml0dWRlcy5sZW5ndGg7XG4gICAgcC5jYW5kaWRhdGVNYWduaXR1ZGVzLmZvckVhY2goKGNhbmQsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgdCA9IGlkeCAvIE1hdGgubWF4KDEsIGNvdW50IC0gMSk7XG4gICAgICBjb25zdCBueCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnJhaWxMZWZ0LCB0aGlzLnJhaWxSaWdodCwgdCk7XG4gICAgICBjb25zdCBzZWxlY3RlZCA9IGlkeCA9PT0gdGhpcy5mYWN0b3JJZHg7XG4gICAgICBnLmZpbGxTdHlsZShzZWxlY3RlZCA/IDB4MjJkM2VlIDogMHgzMzQxNTUsIDEpO1xuICAgICAgZy5maWxsQ2lyY2xlKG54LCB0aGlzLnJhaWxZLCBzZWxlY3RlZCA/IDcgOiA1KTtcblxuICAgICAgY29uc3QgY2FuZExhYmVsID0gYCR7dGhpcy5mYWN0b3JTaWduIDwgMCA/ICdcdTIyMTInIDogJyd9JHtyYXRNYWdGb3JtYXQoY2FuZCl9YDtcbiAgICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICAgYGZhY19ub3RjaF8ke2lkeH1gLFxuICAgICAgICBueCxcbiAgICAgICAgdGhpcy5yYWlsWSArICh0aGlzLmNvbXBhY3QgPyAyMiA6IDI4KSxcbiAgICAgICAgY2FuZExhYmVsLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxMnB4JyA6ICcxNHB4JyxcbiAgICAgICAgICBjb2xvcjogc2VsZWN0ZWQgPyAnIzY3ZThmOScgOiAnIzk0YTNiOCcsXG4gICAgICAgIH0sXG4gICAgICAgIDE2XG4gICAgICApO1xuXG4gICAgICAvLyBEaXJlY3QgdGFwIG9uIG5vdGNoXG4gICAgICB0aGlzLmFkZEhpdChgZmFjX25vdGNoXyR7aWR4fWAsIG54IC0gMjQsIHRoaXMucmFpbFkgLSAyMiwgNDgsIDU2LCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLmZhY3RvcklkeCAhPT0gaWR4KSB7XG4gICAgICAgICAgdGhpcy5mYWN0b3JJZHggPSBpZHg7XG4gICAgICAgICAgdGhpcy5wdWNrUHJvZ3Jlc3MgPSB0O1xuICAgICAgICAgIHRoaXMuaGludERpc21pc3NlZEZhY3RvciA9IHRydWU7XG4gICAgICAgICAgc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjU1LCByYXRlOiAwLjkgKyBpZHggKiAwLjEyIH0pO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIFB1Y2sgbGFiZWxcbiAgICBjb25zdCBwdWNrWCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnJhaWxMZWZ0LCB0aGlzLnJhaWxSaWdodCwgdGhpcy5wdWNrUHJvZ3Jlc3MpO1xuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdwdWNrX3ZhbCcsXG4gICAgICBwdWNrWCxcbiAgICAgIHRoaXMucmFpbFksXG4gICAgICByYXRGb3JtYXQoZXh0cmFjdGVkKSxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTRweCcgOiAnMThweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNDEyMjEnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9LFxuICAgICAgMTVcbiAgICApO1xuXG4gICAgLy8gU2lnbiBUb2dnbGUgYnV0dG9uIHRvIHRoZSByaWdodCBvZiB0aGUgR0NGIHJhaWxcbiAgICBjb25zdCBzQnRuVyA9IHRoaXMuY29tcGFjdCA/IDg0IDogMTA0O1xuICAgIGNvbnN0IHNCdG5IID0gdGhpcy5jb21wYWN0ID8gMzYgOiA0MjtcbiAgICBjb25zdCBzQnRuWCA9IHRoaXMucmFpbFJpZ2h0ICsgKHRoaXMuY29tcGFjdCA/IDM0IDogNDYpO1xuICAgIGNvbnN0IHNCdG5ZID0gdGhpcy5yYWlsWSAtIHNCdG5IIC8gMjtcblxuICAgIGcuZmlsbFN0eWxlKDB4MGVhNWU5LCAwLjI4KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChzQnRuWCwgc0J0blksIHNCdG5XLCBzQnRuSCwgNyk7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDM4YmRmOCwgMC44NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChzQnRuWCwgc0J0blksIHNCdG5XLCBzQnRuSCwgNyk7XG5cbiAgICB0aGlzLmdldFRleHQoXG4gICAgICAnZmFjX3NpZ25fYnRuJyxcbiAgICAgIHNCdG5YICsgc0J0blcgLyAyLFxuICAgICAgdGhpcy5yYWlsWSxcbiAgICAgIGBcdTAwQjEgU0lHTiAoJHt0aGlzLmZhY3RvclNpZ24gPCAwID8gJ1x1MjIxMicgOiAnKyd9KWAsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzExcHgnIDogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyNlMGYyZmUnLFxuICAgICAgfSxcbiAgICAgIDE2XG4gICAgKTtcbiAgICB0aGlzLmFkZEhpdCgnZmFjX3NpZ25fYnRuJywgc0J0blgsIHNCdG5ZIC0gNCwgc0J0blcsIHNCdG5IICsgOCwgKCkgPT4ge1xuICAgICAgdGhpcy5mYWN0b3JTaWduID0gdGhpcy5mYWN0b3JTaWduID09PSAxID8gLTEgOiAxO1xuICAgICAgc291bmQucGxheSgnZmxpcCcsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIH0pO1xuXG4gICAgLy8gRmlyc3QgZmFjdG9yIHB1enpsZSBjdWVcbiAgICBpZiAoIXRoaXMuaGludERpc21pc3NlZEZhY3Rvcikge1xuICAgICAgdGhpcy5nZXRUZXh0KFxuICAgICAgICAnaGludF9iYW5uZXInLFxuICAgICAgICBjeCxcbiAgICAgICAgdGhpcy5yYWlsWSAtICh0aGlzLmNvbXBhY3QgPyAyNiA6IDM0KSxcbiAgICAgICAgJ1NMSURFIFBVQ0sgVE8gUFVMTCBPVVQgVEhFIEdSRUFURVNUIENPTU1PTiBGQUNUT1IgIFx1MjAyMiAgVEhFTiBDT01QUkVTUyAmIFNISVAnLFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzExcHgnIDogJzEzcHgnLFxuICAgICAgICAgIGNvbG9yOiAnIzdkZDNmYycsXG4gICAgICAgIH0sXG4gICAgICAgIDE2XG4gICAgICApO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd05lb25BcmMoXG4gICAgZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHgwOiBudW1iZXIsXG4gICAgeTA6IG51bWJlcixcbiAgICB4MTogbnVtYmVyLFxuICAgIHkxOiBudW1iZXIsXG4gICAgY29sb3I6IG51bWJlcixcbiAgICBoaWdobGlnaHQ6IGJvb2xlYW5cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWlkWCA9ICh4MCArIHgxKSAvIDI7XG4gICAgY29uc3QgYXJjaFkgPSBNYXRoLm1pbih5MCwgeTEpIC0gKHRoaXMuY29tcGFjdCA/IDIyIDogMzQpO1xuICAgIGNvbnN0IGN1cnZlID0gbmV3IFBoYXNlci5DdXJ2ZXMuUXVhZHJhdGljQmV6aWVyKFxuICAgICAgbmV3IFBoYXNlci5NYXRoLlZlY3RvcjIoeDAsIHkwKSxcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKG1pZFgsIGFyY2hZKSxcbiAgICAgIG5ldyBQaGFzZXIuTWF0aC5WZWN0b3IyKHgxLCB5MSlcbiAgICApO1xuICAgIGNvbnN0IHB0cyA9IGN1cnZlLmdldFBvaW50cygyMCk7XG4gICAgLy8gT3V0ZXIgc29mdCBnbG93XG4gICAgZy5saW5lU3R5bGUoaGlnaGxpZ2h0ID8gOCA6IDYsIGhpZ2hsaWdodCA/IDB4ZmRlMDQ3IDogY29sb3IsIDAuMjQpO1xuICAgIGcuc3Ryb2tlUG9pbnRzKHB0cywgZmFsc2UpO1xuICAgIC8vIENyaXNwIGlubmVyIG5lb24gY29yZVxuICAgIGcubGluZVN0eWxlKDIuNCwgaGlnaGxpZ2h0ID8gMHhmZWYwOGEgOiAweDdkZDNmYywgMC45NSk7XG4gICAgZy5zdHJva2VQb2ludHMocHRzLCBmYWxzZSk7XG4gICAgLy8gVGFyZ2V0IHRlcm1pbmFsIGRvdFxuICAgIGcuZmlsbFN0eWxlKGhpZ2hsaWdodCA/IDB4ZmRlMDQ3IDogMHg2N2U4ZjksIDEpO1xuICAgIGcuZmlsbENpcmNsZSh4MSwgeTEsIDQuNSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdCb3R0b21BY3Rpb25CYXIoYm90dG9tSDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmN1cnJlbnRQdXp6bGUpIHJldHVybjtcbiAgICBjb25zdCBnID0gdGhpcy5odWRHZng7XG4gICAgY29uc3QgYmFyWSA9IHRoaXMudmggLSBib3R0b21IO1xuICAgIGNvbnN0IHBhZFggPSB0aGlzLmNvbXBhY3QgPyA2NCA6IDg4O1xuXG4gICAgZy5maWxsU3R5bGUoMHgwNjEzMjIsIDAuOSk7XG4gICAgZy5maWxsUmVjdCgwLCBiYXJZLCB0aGlzLnZ3LCBib3R0b21IKTtcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4MjJkM2VlLCAwLjQ1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKDAsIGJhclksIHRoaXMudncsIGJhclkpO1xuXG4gICAgLy8gTGl2ZSBleHByZXNzaW9uIHJlYWRvdXQgcGxhdGVcbiAgICBsZXQgcHJldmlld1N0ciA9ICcnO1xuICAgIGlmICh0aGlzLmN1cnJlbnRQdXp6bGUudHlwZSA9PT0gJ2V4cGFuZCcpIHtcbiAgICAgIGNvbnN0IHsgeFZhbCwgY1ZhbCB9ID0gdGhpcy5nZXRFeHBhbmRTZWxlY3RlZFRlcm1zKHRoaXMuY3VycmVudFB1enpsZSk7XG4gICAgICBjb25zdCB0MSA9IHRoaXMudGVybTFSZWFjaGVkID8gZm9ybWF0WFRlcm0oeFZhbCwgZmFsc2UpIDogJz94JztcbiAgICAgIGNvbnN0IHQyID0gdGhpcy50ZXJtMlJlYWNoZWRcbiAgICAgICAgPyBjVmFsLm4gPCAwXG4gICAgICAgICAgPyBgIFx1MjIxMiAke3JhdE1hZ0Zvcm1hdChjVmFsKX1gXG4gICAgICAgICAgOiBgICsgJHtyYXRNYWdGb3JtYXQoY1ZhbCl9YFxuICAgICAgICA6ICcgKyA/JztcbiAgICAgIHByZXZpZXdTdHIgPSBgUkVTVUxUOiAgJHt0MX0ke3QyfWA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGV4dCA9IHRoaXMuZ2V0RmFjdG9yRXh0cmFjdGVkKHRoaXMuY3VycmVudFB1enpsZSk7XG4gICAgICBjb25zdCBldmFsUmVzID0gZXZhbHVhdGVGYWN0b3JBdHRlbXB0KHRoaXMuY3VycmVudFB1enpsZSwgZXh0KTtcbiAgICAgIHByZXZpZXdTdHIgPSBgUEFDS0VEOiAgJHtmb3JtYXRGYWN0b3JlZEV4cHIoZXh0LCBldmFsUmVzLmlubmVyWCwgZXZhbFJlcy5pbm5lckMpfWA7XG4gICAgfVxuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2JvdHRvbV9wcmV2aWV3JyxcbiAgICAgIHBhZFgsXG4gICAgICBiYXJZICsgYm90dG9tSCAvIDIsXG4gICAgICBwcmV2aWV3U3RyLFxuICAgICAge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxNnB4JyA6ICcyMnB4JyxcbiAgICAgICAgY29sb3I6ICcjZTBmMmZlJyxcbiAgICAgIH0sXG4gICAgICAxNixcbiAgICAgIDAsXG4gICAgICAwLjVcbiAgICApO1xuXG4gICAgLy8gUHJpbWFyeSBIeWRyYXVsaWMgTG9jayAvIENvbXByZXNzIENUQSBidXR0b25cbiAgICBjb25zdCBidG5XID0gdGhpcy5jb21wYWN0ID8gMTU2IDogMjEwO1xuICAgIGNvbnN0IGJ0bkggPSB0aGlzLmNvbXBhY3QgPyAzOCA6IDQ2O1xuICAgIGNvbnN0IGJ0blggPSB0aGlzLnZ3IC0gcGFkWCAtIGJ0blc7XG4gICAgY29uc3QgYnRuWSA9IGJhclkgKyAoYm90dG9tSCAtIGJ0bkgpIC8gMjtcblxuICAgIGcuZmlsbFN0eWxlKDB4MDg5MWIyLCAwLjkyKTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChidG5YLCBidG5ZLCBidG5XLCBidG5ILCA4KTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDY3ZThmOSwgMSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChidG5YLCBidG5ZLCBidG5XLCBidG5ILCA4KTtcblxuICAgIGNvbnN0IGN0YUxhYmVsID0gdGhpcy5jdXJyZW50UHV6emxlLnR5cGUgPT09ICdleHBhbmQnID8gJ0xPQ0sgQkVBTScgOiAnQ09NUFJFU1MgJiBTSElQJztcbiAgICB0aGlzLmdldFRleHQoXG4gICAgICAnYnRuX2xvY2tfbGJsJyxcbiAgICAgIGJ0blggKyBidG5XIC8gMixcbiAgICAgIGJ0blkgKyBidG5IIC8gMixcbiAgICAgIGN0YUxhYmVsLFxuICAgICAge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxNHB4JyA6ICcxN3B4JyxcbiAgICAgICAgY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgIH0sXG4gICAgICAxNlxuICAgICk7XG5cbiAgICB0aGlzLmFkZEhpdCgnYnRuX2xvY2snLCBidG5YLCBidG5ZIC0gNCwgYnRuVywgYnRuSCArIDgsICgpID0+IHtcbiAgICAgIHRoaXMuc3VibWl0UHJlc3MoKTtcbiAgICB9KTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICAvLyBUaXRsZSAmIEdhbWUgT3ZlciBPdmVybGF5cyAoRGllZ2V0aWMgRGFyay1CbHVlcHJpbnQgQ0FEIEZyYW1pbmcpXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICBwcml2YXRlIGRyYXdUaXRsZU92ZXJsYXkoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMub3ZlcmxheUdmeDtcbiAgICAvLyBTdWJ0bGUgZGFyayB2aWduZXR0ZSBzbyBsaXZlIGFuaW1hdGVkIENBRCB3b3JrYmVuY2ggc2hpbmVzIHRocm91Z2hcbiAgICBnLmZpbGxTdHlsZSgweDA0MGQxOCwgMC42Mik7XG4gICAgZy5maWxsUmVjdCgwLCAwLCB0aGlzLnZ3LCB0aGlzLnZoKTtcblxuICAgIGNvbnN0IGNhcmRXID0gTWF0aC5taW4odGhpcy52dyAtIDQwLCB0aGlzLmNvbXBhY3QgPyA0ODAgOiA2MDApO1xuICAgIGNvbnN0IGNhcmRIID0gTWF0aC5taW4odGhpcy52aCAtIDM2LCB0aGlzLmNvbXBhY3QgPyAzMTAgOiAzOTApO1xuICAgIGNvbnN0IGN4ID0gdGhpcy52dyAvIDI7XG4gICAgY29uc3QgY3kgPSB0aGlzLnZoIC8gMjtcbiAgICBjb25zdCBsZWZ0ID0gY3ggLSBjYXJkVyAvIDI7XG4gICAgY29uc3QgdG9wID0gY3kgLSBjYXJkSCAvIDI7XG5cbiAgICBnLmZpbGxTdHlsZSgweDA3MTUyNSwgMC45NCk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QobGVmdCwgdG9wLCBjYXJkVywgY2FyZEgsIDEyKTtcbiAgICBnLmxpbmVTdHlsZSgyLCAweDIyZDNlZSwgMC44NSk7XG4gICAgZy5zdHJva2VSb3VuZGVkUmVjdChsZWZ0LCB0b3AsIGNhcmRXLCBjYXJkSCwgMTIpO1xuICAgIC8vIFRlY2huaWNhbCBjb3JuZXIgYWNjZW50IGJyYWNrZXRzXG4gICAgZy5saW5lU3R5bGUoMywgMHg2N2U4ZjksIDEpO1xuICAgIGNvbnN0IGNsID0gMTg7XG4gICAgZy5saW5lQmV0d2VlbihsZWZ0LCB0b3AgKyBjbCwgbGVmdCwgdG9wKTtcbiAgICBnLmxpbmVCZXR3ZWVuKGxlZnQsIHRvcCwgbGVmdCArIGNsLCB0b3ApO1xuICAgIGcubGluZUJldHdlZW4obGVmdCArIGNhcmRXIC0gY2wsIHRvcCwgbGVmdCArIGNhcmRXLCB0b3ApO1xuICAgIGcubGluZUJldHdlZW4obGVmdCArIGNhcmRXLCB0b3AsIGxlZnQgKyBjYXJkVywgdG9wICsgY2wpO1xuICAgIGcubGluZUJldHdlZW4obGVmdCwgdG9wICsgY2FyZEggLSBjbCwgbGVmdCwgdG9wICsgY2FyZEgpO1xuICAgIGcubGluZUJldHdlZW4obGVmdCwgdG9wICsgY2FyZEgsIGxlZnQgKyBjbCwgdG9wICsgY2FyZEgpO1xuICAgIGcubGluZUJldHdlZW4obGVmdCArIGNhcmRXIC0gY2wsIHRvcCArIGNhcmRILCBsZWZ0ICsgY2FyZFcsIHRvcCArIGNhcmRIKTtcbiAgICBnLmxpbmVCZXR3ZWVuKGxlZnQgKyBjYXJkVywgdG9wICsgY2FyZEgsIGxlZnQgKyBjYXJkVywgdG9wICsgY2FyZEggLSBjbCk7XG5cbiAgICB0aGlzLmdldFRleHQoXG4gICAgICAndGl0bGVfa2lja2VyJyxcbiAgICAgIGN4LFxuICAgICAgdG9wICsgKHRoaXMuY29tcGFjdCA/IDMyIDogNDQpLFxuICAgICAgJ1NUUlVDVFVSQUwgQ0FEIEZBQ1RPUlkgIFx1MjAyMiAgR1JBREUgNyBNQVRIJyxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnIzM4YmRmOCcsXG4gICAgICB9LFxuICAgICAgMjZcbiAgICApO1xuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ3RpdGxlX21haW4nLFxuICAgICAgY3gsXG4gICAgICB0b3AgKyAodGhpcy5jb21wYWN0ID8gNjggOiA5MiksXG4gICAgICAnTElORUFSIEJMVUVQUklOVCBQUkVTUycsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzI4cHgnIDogJzQwcHgnLFxuICAgICAgICBjb2xvcjogJyNmMGY5ZmYnLFxuICAgICAgfSxcbiAgICAgIDI2XG4gICAgKTtcblxuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICd0aXRsZV9kZXNjJyxcbiAgICAgIGN4LFxuICAgICAgdG9wICsgKHRoaXMuY29tcGFjdCA/IDEwOCA6IDE0NCksXG4gICAgICAnVW5mb2xkIGZhY3RvcmVkIGJlYW0gc3BlY3Mgd2l0aCBkaXN0cmlidXRpdmUgYXJjcyBvciBwdWxsIHRoZVxcbkdyZWF0ZXN0IENvbW1vbiBGYWN0b3IgdG8gY29tcHJlc3MgZ2lyZGVycyBmb3Igc2hpcHBpbmcuJyxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFNpemU6IHRoaXMuY29tcGFjdCA/ICcxM3B4JyA6ICcxNnB4JyxcbiAgICAgICAgY29sb3I6ICcjYmFlNmZkJyxcbiAgICAgICAgYWxpZ246ICdjZW50ZXInLFxuICAgICAgfSxcbiAgICAgIDI2XG4gICAgKTtcblxuICAgIC8vIE1vZGUgU2VsZWN0b3IgUGlsbHNcbiAgICBjb25zdCBtb2RlczogQXJyYXk8eyBpZDogU2hpZnRNb2RlOyBsYWJlbDogc3RyaW5nIH0+ID0gW1xuICAgICAgeyBpZDogJ21peGVkJywgbGFiZWw6ICdNSVhFRCBTSElGVCcgfSxcbiAgICAgIHsgaWQ6ICdleHBhbmQnLCBsYWJlbDogJ0VYUEFORCBPTkxZJyB9LFxuICAgICAgeyBpZDogJ2ZhY3RvcicsIGxhYmVsOiAnRkFDVE9SIE9OTFknIH0sXG4gICAgXTtcbiAgICBjb25zdCBwaWxsVyA9IHRoaXMuY29tcGFjdCA/IDEyNCA6IDE1MjtcbiAgICBjb25zdCBwaWxsSCA9IHRoaXMuY29tcGFjdCA/IDM0IDogMzg7XG4gICAgY29uc3QgcGlsbEdhcCA9IDEyO1xuICAgIGNvbnN0IHJvd1cgPSBwaWxsVyAqIDMgKyBwaWxsR2FwICogMjtcbiAgICBjb25zdCByb3dYID0gY3ggLSByb3dXIC8gMjtcbiAgICBjb25zdCBwaWxsWSA9IHRvcCArICh0aGlzLmNvbXBhY3QgPyAxNDggOiAxOTYpO1xuXG4gICAgbW9kZXMuZm9yRWFjaCgobSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBweCA9IHJvd1ggKyBpZHggKiAocGlsbFcgKyBwaWxsR2FwKTtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IHRoaXMuc2hpZnRNb2RlID09PSBtLmlkO1xuICAgICAgZy5maWxsU3R5bGUoYWN0aXZlID8gMHgwODkxYjIgOiAweDBmMjUzZCwgYWN0aXZlID8gMC44NSA6IDAuNzUpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QocHgsIHBpbGxZLCBwaWxsVywgcGlsbEgsIDYpO1xuICAgICAgZy5saW5lU3R5bGUoMS41LCBhY3RpdmUgPyAweDY3ZThmOSA6IDB4MzM0MTU1LCAxKTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QocHgsIHBpbGxZLCBwaWxsVywgcGlsbEgsIDYpO1xuXG4gICAgICB0aGlzLmdldFRleHQoXG4gICAgICAgIGBtb2RlXyR7bS5pZH1gLFxuICAgICAgICBweCArIHBpbGxXIC8gMixcbiAgICAgICAgcGlsbFkgKyBwaWxsSCAvIDIsXG4gICAgICAgIG0ubGFiZWwsXG4gICAgICAgIHtcbiAgICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgICAgY29sb3I6IGFjdGl2ZSA/ICcjZmZmZmZmJyA6ICcjOTRhM2I4JyxcbiAgICAgICAgfSxcbiAgICAgICAgMjZcbiAgICAgICk7XG5cbiAgICAgIHRoaXMuYWRkSGl0KGBtb2RlXyR7bS5pZH1gLCBweCwgcGlsbFkgLSA0LCBwaWxsVywgcGlsbEggKyA4LCAoKSA9PiB7XG4gICAgICAgIHRoaXMuc2hpZnRNb2RlID0gbS5pZDtcbiAgICAgICAgc291bmQucGxheSgndGljaycsIHsgdm9sdW1lOiAwLjQ1IH0pO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBCZXN0IHJlY29yZCB0ZWxlbWV0cnkgaWYgcGxheWVyIGhhcyBwbGF5ZWQgYmVmb3JlXG4gICAgaWYgKHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID4gMCkge1xuICAgICAgdGhpcy5nZXRUZXh0KFxuICAgICAgICAndGl0bGVfcmVjb3JkJyxcbiAgICAgICAgY3gsXG4gICAgICAgIHBpbGxZICsgcGlsbEggKyAodGhpcy5jb21wYWN0ID8gMTggOiAyNCksXG4gICAgICAgIGBCRVNUIFNISUZUOiAke3RoaXMuc2F2ZURhdGEuaGlnaFNjb3JlfSBQVFMgIFx1MjAyMiAgJHt0aGlzLnNhdmVEYXRhLmJlc3RTaGlwcGVkfSBCRUFNUyBTSElQUEVEYCxcbiAgICAgICAge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8nLFxuICAgICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTFweCcgOiAnMTNweCcsXG4gICAgICAgICAgY29sb3I6ICcjNjdlOGY5JyxcbiAgICAgICAgfSxcbiAgICAgICAgMjZcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gUHJpbWFyeSBTVEFSVCBTSElGVCBDVEFcbiAgICBjb25zdCBidG5XID0gdGhpcy5jb21wYWN0ID8gMjIwIDogMjYwO1xuICAgIGNvbnN0IGJ0bkggPSB0aGlzLmNvbXBhY3QgPyA0NiA6IDU0O1xuICAgIGNvbnN0IGJ0blggPSBjeCAtIGJ0blcgLyAyO1xuICAgIGNvbnN0IGJ0blkgPSB0b3AgKyBjYXJkSCAtIGJ0bkggLSAodGhpcy5jb21wYWN0ID8gMjIgOiAzMCk7XG5cbiAgICBnLmZpbGxTdHlsZSgweDA2YjZkNCwgMC45NSk7XG4gICAgZy5maWxsUm91bmRlZFJlY3QoYnRuWCwgYnRuWSwgYnRuVywgYnRuSCwgOCk7XG4gICAgZy5saW5lU3R5bGUoMiwgMHhhNWYzZmMsIDEpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoYnRuWCwgYnRuWSwgYnRuVywgYnRuSCwgOCk7XG5cbiAgICB0aGlzLmdldFRleHQoXG4gICAgICAnYnRuX3N0YXJ0X2xibCcsXG4gICAgICBjeCxcbiAgICAgIGJ0blkgKyBidG5IIC8gMixcbiAgICAgICdTVEFSVCBTSElGVCcsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzE4cHgnIDogJzIycHgnLFxuICAgICAgICBjb2xvcjogJyMwNDEyMjEnLFxuICAgICAgfSxcbiAgICAgIDI2XG4gICAgKTtcblxuICAgIHRoaXMuYWRkSGl0KCdidG5fc3RhcnQnLCBidG5YLCBidG5ZLCBidG5XLCBidG5ILCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0U2hpZnQoKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0dhbWVPdmVyT3ZlcmxheSgpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5vdmVybGF5R2Z4O1xuICAgIGcuZmlsbFN0eWxlKDB4MDQwZDE4LCAwLjc4KTtcbiAgICBnLmZpbGxSZWN0KDAsIDAsIHRoaXMudncsIHRoaXMudmgpO1xuXG4gICAgY29uc3QgY2FyZFcgPSBNYXRoLm1pbih0aGlzLnZ3IC0gNDAsIHRoaXMuY29tcGFjdCA/IDQ0MCA6IDUyMCk7XG4gICAgY29uc3QgY2FyZEggPSBNYXRoLm1pbih0aGlzLnZoIC0gNDAsIHRoaXMuY29tcGFjdCA/IDI3MCA6IDM0MCk7XG4gICAgY29uc3QgY3ggPSB0aGlzLnZ3IC8gMjtcbiAgICBjb25zdCBjeSA9IHRoaXMudmggLyAyO1xuICAgIGNvbnN0IGxlZnQgPSBjeCAtIGNhcmRXIC8gMjtcbiAgICBjb25zdCB0b3AgPSBjeSAtIGNhcmRIIC8gMjtcblxuICAgIGcuZmlsbFN0eWxlKDB4MDkxNzI4LCAwLjk2KTtcbiAgICBnLmZpbGxSb3VuZGVkUmVjdChsZWZ0LCB0b3AsIGNhcmRXLCBjYXJkSCwgMTIpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4ZjQzZjVlLCAwLjkpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobGVmdCwgdG9wLCBjYXJkVywgY2FyZEgsIDEyKTtcblxuICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICdnb19raWNrZXInLFxuICAgICAgY3gsXG4gICAgICB0b3AgKyAodGhpcy5jb21wYWN0ID8gMzAgOiA0MCksXG4gICAgICAnUFJFU1NVUkUgT1ZFUkxPQUQgIFx1MjAyMiAgU1RFQU0gVkVOVEVEJyxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTJweCcgOiAnMTRweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZiNzE4NScsXG4gICAgICB9LFxuICAgICAgMjZcbiAgICApO1xuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2dvX3RpdGxlJyxcbiAgICAgIGN4LFxuICAgICAgdG9wICsgKHRoaXMuY29tcGFjdCA/IDY0IDogODQpLFxuICAgICAgJ1NISUZUIENPTVBMRVRFJyxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMjhweCcgOiAnMzhweCcsXG4gICAgICAgIGNvbG9yOiAnI2YwZjlmZicsXG4gICAgICB9LFxuICAgICAgMjZcbiAgICApO1xuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2dvX3N0YXRzJyxcbiAgICAgIGN4LFxuICAgICAgdG9wICsgKHRoaXMuY29tcGFjdCA/IDEyOCA6IDE2MiksXG4gICAgICBgQkVBTVMgU0hJUFBFRDogICR7dGhpcy5zaGlwcGVkfVxcbkZJTkFMIFNDT1JFOiAgJHt0aGlzLnNjb3JlfVxcbkJFU1QgU0NPUkU6ICAke3RoaXMuc2F2ZURhdGEuaGlnaFNjb3JlfSAgIFx1MjAyMiAgIE1BWCBTVFJFQUs6IFx1MDBENyR7dGhpcy5tYXhTdHJlYWt9YCxcbiAgICAgIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiB0aGlzLmNvbXBhY3QgPyAnMTRweCcgOiAnMTdweCcsXG4gICAgICAgIGNvbG9yOiAnI2JhZTZmZCcsXG4gICAgICAgIGFsaWduOiAnY2VudGVyJyxcbiAgICAgICAgbGluZVNwYWNpbmc6IDgsXG4gICAgICB9LFxuICAgICAgMjZcbiAgICApO1xuXG4gICAgY29uc3QgYnRuVyA9IHRoaXMuY29tcGFjdCA/IDIwMCA6IDI0MDtcbiAgICBjb25zdCBidG5IID0gdGhpcy5jb21wYWN0ID8gNDQgOiA1MjtcbiAgICBjb25zdCBidG5YID0gY3ggLSBidG5XIC8gMjtcbiAgICBjb25zdCBidG5ZID0gdG9wICsgY2FyZEggLSBidG5IIC0gKHRoaXMuY29tcGFjdCA/IDIyIDogMjgpO1xuXG4gICAgZy5maWxsU3R5bGUoMHgwNmI2ZDQsIDAuOTUpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGJ0blgsIGJ0blksIGJ0blcsIGJ0bkgsIDgpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4YTVmM2ZjLCAxKTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGJ0blgsIGJ0blksIGJ0blcsIGJ0bkgsIDgpO1xuXG4gICAgdGhpcy5nZXRUZXh0KFxuICAgICAgJ2dvX3Jlc3RhcnRfbGJsJyxcbiAgICAgIGN4LFxuICAgICAgYnRuWSArIGJ0bkggLyAyLFxuICAgICAgJ05FVyBTSElGVCcsXG4gICAgICB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzE3cHgnIDogJzIwcHgnLFxuICAgICAgICBjb2xvcjogJyMwNDEyMjEnLFxuICAgICAgfSxcbiAgICAgIDI2XG4gICAgKTtcblxuICAgIHRoaXMuYWRkSGl0KCdidG5fcmVzdGFydCcsIGJ0blgsIGJ0blksIGJ0blcsIGJ0bkgsICgpID0+IHtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCgpO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4gIC8vIFBlci1GcmFtZSBBbmltYXRlZCBPdmVybGF5IChTY2FubGluZXMsIENyYWNrcywgRmVlZGJhY2sgQmFubmVyLCBIYXJkd2FyZSBNb3Rpb24pXG4gIC8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuICBwcml2YXRlIGRyYXdBbmltYXRlZEVmZmVjdHMoKTogdm9pZCB7XG4gICAgdGhpcy5wb3NpdGlvbkhhcmR3YXJlKCk7XG5cbiAgICAvLyBTdWJ0bGUgYW5pbWF0ZWQgYmx1ZXByaW50IHNjYW5saW5lXG4gICAgdGhpcy5iZ092ZXJsYXlHZnguY2xlYXIoKTtcbiAgICBjb25zdCBzY2FuWSA9ICgodGhpcy5hbmltVGltZSAqIDQ4KSAlICh0aGlzLnZoICsgODApKSAtIDQwO1xuICAgIHRoaXMuYmdPdmVybGF5R2Z4LmZpbGxTdHlsZSgweDIyZDNlZSwgMC4wNDUpO1xuICAgIHRoaXMuYmdPdmVybGF5R2Z4LmZpbGxSZWN0KDAsIHNjYW5ZLCB0aGlzLnZ3LCAyNCk7XG4gICAgdGhpcy5iZ092ZXJsYXlHZngubGluZVN0eWxlKDEsIDB4MjJkM2VlLCAwLjE0KTtcbiAgICB0aGlzLmJnT3ZlcmxheUdmeC5saW5lQmV0d2VlbigwLCBzY2FuWSArIDEyLCB0aGlzLnZ3LCBzY2FuWSArIDEyKTtcblxuICAgIC8vIFN1Y2Nlc3MgZmxhc2ggcHVsc2VcbiAgICBpZiAodGhpcy5zdWNjZXNzRmxhc2ggPiAwKSB7XG4gICAgICB0aGlzLmJnT3ZlcmxheUdmeC5maWxsU3R5bGUoMHgyMmQzZWUsIHRoaXMuc3VjY2Vzc0ZsYXNoICogMC4xOCk7XG4gICAgICB0aGlzLmJnT3ZlcmxheUdmeC5maWxsUmVjdCgwLCAwLCB0aGlzLnZ3LCB0aGlzLnZoKTtcbiAgICB9XG5cbiAgICAvLyBCZWFtIGNyYWNrIC8gc25hcCBmcmFjdHVyZSBsaW5lcyBvbiBlcnJvclxuICAgIHRoaXMuY3JhY2tHZnguY2xlYXIoKTtcbiAgICBpZiAodGhpcy5jcmFja0FscGhhID4gMCkge1xuICAgICAgY29uc3QgY3ggPSB0aGlzLndvcmtiZW5jaENlbnRlclg7XG4gICAgICBjb25zdCBjeSA9IHRoaXMud29ya2JlbmNoQ2VudGVyWTtcbiAgICAgIHRoaXMuY3JhY2tHZngubGluZVN0eWxlKDMuNSwgMHhmNDNmNWUsIHRoaXMuY3JhY2tBbHBoYSk7XG4gICAgICBjb25zdCBzZWdzID0gW1xuICAgICAgICBbY3ggLSA4LCBjeSAtIHRoaXMuYm94SCAqIDAuNDJdLFxuICAgICAgICBbY3ggKyAxNCwgY3kgLSB0aGlzLmJveEggKiAwLjE4XSxcbiAgICAgICAgW2N4IC0gMTIsIGN5ICsgNF0sXG4gICAgICAgIFtjeCArIDE4LCBjeSArIHRoaXMuYm94SCAqIDAuMjJdLFxuICAgICAgICBbY3ggLSA0LCBjeSArIHRoaXMuYm94SCAqIDAuNDRdLFxuICAgICAgXTtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2Vncy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgICAgdGhpcy5jcmFja0dmeC5saW5lQmV0d2VlbihzZWdzW2ldWzBdLCBzZWdzW2ldWzFdLCBzZWdzW2kgKyAxXVswXSwgc2Vnc1tpICsgMV1bMV0pO1xuICAgICAgfVxuICAgICAgdGhpcy5jcmFja0dmeC5saW5lU3R5bGUoMS41LCAweGZkZTA0NywgdGhpcy5jcmFja0FscGhhKTtcbiAgICAgIHRoaXMuY3JhY2tHZngubGluZUJldHdlZW4oY3ggKyAxNCwgY3kgLSB0aGlzLmJveEggKiAwLjE4LCBjeCArIDQ4LCBjeSAtIHRoaXMuYm94SCAqIDAuMjYpO1xuICAgICAgdGhpcy5jcmFja0dmeC5saW5lQmV0d2VlbihjeCAtIDEyLCBjeSArIDQsIGN4IC0gNDQsIGN5ICsgMTYpO1xuICAgIH1cblxuICAgIC8vIEZsb2F0aW5nIGRpYWdub3N0aWMgZmVlZGJhY2sgYmFubmVyXG4gICAgaWYgKHRoaXMuZmVlZGJhY2tUZXh0ICYmIHRoaXMuZmVlZGJhY2tUaW1lciA+IDAgJiYgdGhpcy5zY3JlZW5TdGF0ZSA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICBjb25zdCBmYlkgPSB0aGlzLnZoIC0gKHRoaXMuY29tcGFjdCA/IDcwIDogODgpO1xuICAgICAgY29uc3QgZmJXID0gTWF0aC5taW4odGhpcy52dyAtIDQ4LCBNYXRoLm1heCgzMjAsIHRoaXMuZmVlZGJhY2tUZXh0Lmxlbmd0aCAqIDEwICsgMzYpKTtcbiAgICAgIGNvbnN0IGZiSCA9IHRoaXMuY29tcGFjdCA/IDI2IDogMzI7XG4gICAgICB0aGlzLmNyYWNrR2Z4LmZpbGxTdHlsZSgweDA2MTMyMiwgMC45NCk7XG4gICAgICB0aGlzLmNyYWNrR2Z4LmZpbGxSb3VuZGVkUmVjdCh0aGlzLnZ3IC8gMiAtIGZiVyAvIDIsIGZiWSAtIGZiSCAvIDIsIGZiVywgZmJILCA2KTtcbiAgICAgIHRoaXMuY3JhY2tHZngubGluZVN0eWxlKFxuICAgICAgICAxLjUsXG4gICAgICAgIHRoaXMuZmVlZGJhY2tDb2xvciA9PT0gJyM0YWRlODAnID8gMHg0YWRlODAgOiAweGY0M2Y1ZSxcbiAgICAgICAgMC45NVxuICAgICAgKTtcbiAgICAgIHRoaXMuY3JhY2tHZnguc3Ryb2tlUm91bmRlZFJlY3QodGhpcy52dyAvIDIgLSBmYlcgLyAyLCBmYlkgLSBmYkggLyAyLCBmYlcsIGZiSCwgNik7XG5cbiAgICAgIHRoaXMuZ2V0VGV4dChcbiAgICAgICAgJ2ZlZWRiYWNrX2Jhbm5lcicsXG4gICAgICAgIHRoaXMudncgLyAyLFxuICAgICAgICBmYlksXG4gICAgICAgIHRoaXMuZmVlZGJhY2tUZXh0LFxuICAgICAgICB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoJyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBmb250U2l6ZTogdGhpcy5jb21wYWN0ID8gJzEycHgnIDogJzE0cHgnLFxuICAgICAgICAgIGNvbG9yOiB0aGlzLmZlZWRiYWNrQ29sb3IsXG4gICAgICAgIH0sXG4gICAgICAgIDE3XG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBmYiA9IHRoaXMudWlUZXh0cy5nZXQoJ2ZlZWRiYWNrX2Jhbm5lcicpO1xuICAgICAgaWYgKGZiKSBmYi5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgdHlwZSB7IFJhdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChhKSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoTWF0aC5yb3VuZChiKSk7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHggJSB5O1xuICAgIHggPSB5O1xuICAgIHkgPSB0O1xuICB9XG4gIHJldHVybiB4IHx8IDE7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBsY20oYTogbnVtYmVyLCBiOiBudW1iZXIpOiBudW1iZXIge1xuICBpZiAoYSA9PT0gMCB8fCBiID09PSAwKSByZXR1cm4gMDtcbiAgcmV0dXJuIE1hdGguYWJzKGEgKiBiKSAvIGdjZChhLCBiKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJhdChuOiBudW1iZXIsIGQgPSAxKTogUmF0IHtcbiAgaWYgKGQgPT09IDApIHRocm93IG5ldyBFcnJvcignRGl2aXNpb24gYnkgemVybyBpbiByYXQoKScpO1xuICBpZiAobiA9PT0gMCkgcmV0dXJuIHsgbjogMCwgZDogMSB9O1xuICBjb25zdCBzaWduID0gZCA8IDAgPyAtMSA6IDE7XG4gIGNvbnN0IG5uID0gTWF0aC5yb3VuZChuKSAqIHNpZ247XG4gIGNvbnN0IGRkID0gTWF0aC5hYnMoTWF0aC5yb3VuZChkKSk7XG4gIGNvbnN0IGcgPSBnY2Qobm4sIGRkKTtcbiAgcmV0dXJuIHsgbjogbm4gLyBnLCBkOiBkZCAvIGcgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJhdEFkZChhOiBSYXQsIGI6IFJhdCk6IFJhdCB7XG4gIHJldHVybiByYXQoYS5uICogYi5kICsgYi5uICogYS5kLCBhLmQgKiBiLmQpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0U3ViKGE6IFJhdCwgYjogUmF0KTogUmF0IHtcbiAgcmV0dXJuIHJhdChhLm4gKiBiLmQgLSBiLm4gKiBhLmQsIGEuZCAqIGIuZCk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByYXRNdWwoYTogUmF0LCBiOiBSYXQpOiBSYXQge1xuICByZXR1cm4gcmF0KGEubiAqIGIubiwgYS5kICogYi5kKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJhdERpdihhOiBSYXQsIGI6IFJhdCk6IFJhdCB7XG4gIHJldHVybiByYXQoYS5uICogYi5kLCBhLmQgKiBiLm4pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0TmVnKGE6IFJhdCk6IFJhdCB7XG4gIHJldHVybiB7IG46IC1hLm4sIGQ6IGEuZCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0QWJzKGE6IFJhdCk6IFJhdCB7XG4gIHJldHVybiB7IG46IE1hdGguYWJzKGEubiksIGQ6IGEuZCB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0RXEoYTogUmF0LCBiOiBSYXQpOiBib29sZWFuIHtcbiAgcmV0dXJuIGEubiA9PT0gYi5uICYmIGEuZCA9PT0gYi5kO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0VG9OdW1iZXIoYTogUmF0KTogbnVtYmVyIHtcbiAgcmV0dXJuIGEubiAvIGEuZDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIHJhdElzSW50KGE6IFJhdCk6IGJvb2xlYW4ge1xuICByZXR1cm4gYS5kID09PSAxO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gcmF0U2lnbihhOiBSYXQpOiAxIHwgLTEge1xuICByZXR1cm4gYS5uIDwgMCA/IC0xIDogMTtcbn1cblxuLyoqIEZvcm1hdCBhIHJhdGlvbmFsIG51bWJlciBjbGVhbmx5LCBlLmcuIFwiLTNcIiwgXCIxLzJcIiwgXCItMi8zXCIgKi9cbmV4cG9ydCBmdW5jdGlvbiByYXRGb3JtYXQoYTogUmF0KTogc3RyaW5nIHtcbiAgY29uc3Qgc2lnbiA9IGEubiA8IDAgPyAnXHUyMjEyJyA6ICcnO1xuICBjb25zdCBhYnNOID0gTWF0aC5hYnMoYS5uKTtcbiAgaWYgKGEuZCA9PT0gMSkgcmV0dXJuIGAke3NpZ259JHthYnNOfWA7XG4gIHJldHVybiBgJHtzaWdufSR7YWJzTn0vJHthLmR9YDtcbn1cblxuLyoqIEZvcm1hdCBhIHBvc2l0aXZlIHJhdGlvbmFsIG1hZ25pdHVkZSB3aXRob3V0IHNpZ24gKi9cbmV4cG9ydCBmdW5jdGlvbiByYXRNYWdGb3JtYXQoYTogUmF0KTogc3RyaW5nIHtcbiAgY29uc3QgYWJzTiA9IE1hdGguYWJzKGEubik7XG4gIGlmIChhLmQgPT09IDEpIHJldHVybiBgJHthYnNOfWA7XG4gIHJldHVybiBgJHthYnNOfS8ke2EuZH1gO1xufVxuXG4vKiogRm9ybWF0IGEgc2luZ2xlIHgtdGVybSAoc3RhbmRhbG9uZSwgZS5nLiBcIi02eFwiLCBcInhcIiwgXCIteFwiLCBcIjMvMiB4XCIpICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0WFRlcm0oY29lZjogUmF0LCBleHBsaWNpdFBsdXMgPSBmYWxzZSk6IHN0cmluZyB7XG4gIGlmIChjb2VmLm4gPT09IDApIHJldHVybiAnMCc7XG4gIGNvbnN0IHNpZ24gPSBjb2VmLm4gPCAwID8gJ1x1MjIxMicgOiBleHBsaWNpdFBsdXMgPyAnKycgOiAnJztcbiAgY29uc3QgYWJzTiA9IE1hdGguYWJzKGNvZWYubik7XG4gIGlmIChjb2VmLmQgPT09IDEpIHtcbiAgICBpZiAoYWJzTiA9PT0gMSkgcmV0dXJuIGAke3NpZ259eGA7XG4gICAgcmV0dXJuIGAke3NpZ259JHthYnNOfXhgO1xuICB9XG4gIHJldHVybiBgJHtzaWdufSR7YWJzTn0vJHtjb2VmLmR9eGA7XG59XG5cbi8qKiBGb3JtYXQgYSBjb25zdGFudCB0ZXJtIChzdGFuZGFsb25lLCBlLmcuIFwiLTE1XCIsIFwiKzE1XCIsIFwiMy8yXCIpICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0Q29uc3RUZXJtKHZhbDogUmF0LCBleHBsaWNpdFBsdXMgPSBmYWxzZSk6IHN0cmluZyB7XG4gIGlmICh2YWwubiA9PT0gMCkgcmV0dXJuICcwJztcbiAgY29uc3Qgc2lnbiA9IHZhbC5uIDwgMCA/ICdcdTIyMTInIDogZXhwbGljaXRQbHVzID8gJysnIDogJyc7XG4gIHJldHVybiBgJHtzaWdufSR7cmF0TWFnRm9ybWF0KHZhbCl9YDtcbn1cblxuLyoqIEZvcm1hdCBhIGZ1bGwgbGluZWFyIGV4cHJlc3Npb24gXCJheCArIGJcIiBvciBcImF4IFx1MjIxMiBiXCIgKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRMaW5lYXJFeHByKHhDb2VmOiBSYXQsIGNWYWw6IFJhdCk6IHN0cmluZyB7XG4gIGNvbnN0IHhQYXJ0ID0gZm9ybWF0WFRlcm0oeENvZWYsIGZhbHNlKTtcbiAgaWYgKGNWYWwubiA9PT0gMCkgcmV0dXJuIHhQYXJ0O1xuICBjb25zdCBvcCA9IGNWYWwubiA8IDAgPyAnIFx1MjIxMiAnIDogJyArICc7XG4gIHJldHVybiBgJHt4UGFydH0ke29wfSR7cmF0TWFnRm9ybWF0KGNWYWwpfWA7XG59XG5cbi8qKiBGb3JtYXQgYSBmYWN0b3JlZCBleHByZXNzaW9uIFwiYShieCArIGMpXCIgKi9cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRGYWN0b3JlZEV4cHIobXVsdDogUmF0LCBpbm5lclg6IFJhdCwgaW5uZXJDOiBSYXQpOiBzdHJpbmcge1xuICByZXR1cm4gYCR7cmF0Rm9ybWF0KG11bHQpfSgke2Zvcm1hdExpbmVhckV4cHIoaW5uZXJYLCBpbm5lckMpfSlgO1xufVxuXG4vKiogRGVkdXBsaWNhdGUgYW5kIHNvcnQgcG9zaXRpdmUgcmF0aW9uYWwgbWFnbml0dWRlcyBhc2NlbmRpbmcgKi9cbmV4cG9ydCBmdW5jdGlvbiB1bmlxdWVTb3J0ZWRNYWdzKGxpc3Q6IFJhdFtdKTogUmF0W10ge1xuICBjb25zdCBvdXQ6IFJhdFtdID0gW107XG4gIGZvciAoY29uc3QgaXRlbSBvZiBsaXN0KSB7XG4gICAgY29uc3QgbSA9IHJhdEFicyhpdGVtKTtcbiAgICBpZiAobS5uID09PSAwKSBjb250aW51ZTtcbiAgICBpZiAoIW91dC5zb21lKChleGlzdGluZykgPT4gcmF0RXEoZXhpc3RpbmcsIG0pKSkge1xuICAgICAgb3V0LnB1c2gobSk7XG4gICAgfVxuICB9XG4gIG91dC5zb3J0KChhLCBiKSA9PiByYXRUb051bWJlcihhKSAtIHJhdFRvTnVtYmVyKGIpKTtcbiAgcmV0dXJuIG91dDtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IEV4cGFuZFB1enpsZSwgRmFjdG9yUHV6emxlLCBQdXp6bGUsIFJhdCwgU2hpZnRNb2RlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHtcbiAgZm9ybWF0RmFjdG9yZWRFeHByLFxuICBmb3JtYXRMaW5lYXJFeHByLFxuICBnY2QsXG4gIHJhdCxcbiAgcmF0QWJzLFxuICByYXREaXYsXG4gIHJhdEVxLFxuICByYXRJc0ludCxcbiAgcmF0TXVsLFxuICByYXRTaWduLFxuICB1bmlxdWVTb3J0ZWRNYWdzLFxufSBmcm9tICcuL3JhdGlvbmFsJztcblxuZnVuY3Rpb24gYnVpbGRFeHBhbmRQdXp6bGUoXG4gIG9yZGVyTnVtYmVyOiBudW1iZXIsXG4gIG11bHRpcGxpZXI6IFJhdCxcbiAgaW5uZXJYOiBSYXQsXG4gIGlubmVyQzogUmF0XG4pOiBFeHBhbmRQdXp6bGUge1xuICBjb25zdCB0YXJnZXRYID0gcmF0TXVsKG11bHRpcGxpZXIsIGlubmVyWCk7XG4gIGNvbnN0IHRhcmdldEMgPSByYXRNdWwobXVsdGlwbGllciwgaW5uZXJDKTtcblxuICBjb25zdCBhYnNUWCA9IHJhdEFicyh0YXJnZXRYKTtcbiAgY29uc3QgYWJzVEMgPSByYXRBYnModGFyZ2V0Qyk7XG4gIGNvbnN0IGFic0lYID0gcmF0QWJzKGlubmVyWCk7XG4gIGNvbnN0IGFic0lDID0gcmF0QWJzKGlubmVyQyk7XG5cbiAgLy8gQnVpbGQgY2xlYW4sIHBlZGFnb2dpY2FsbHkgbWVhbmluZ2Z1bCBtYWduaXR1ZGUgb3B0aW9ucyBmb3IgVGVybSAxXG4gIGNvbnN0IHJhd01hZ3MxOiBSYXRbXSA9IFtcbiAgICBhYnNUWCxcbiAgICBhYnNJWCxcbiAgICByYXQoTWF0aC5tYXgoMSwgYWJzVFgubiArIGFic1RYLmQpLCBhYnNUWC5kKSxcbiAgICByYXQoTWF0aC5tYXgoMSwgYWJzVFgubiAtIGFic1RYLmQpLCBhYnNUWC5kKSxcbiAgICByYXRNdWwoYWJzVFgsIHJhdCgyLCAxKSksXG4gICAgcmF0KGFic1RYLm4gKyAxLCBhYnNUWC5kKSxcbiAgICByYXQoTWF0aC5tYXgoMSwgYWJzVFgubiArIDIpLCBhYnNUWC5kKSxcbiAgXTtcbiAgY29uc3QgbWFnT3B0aW9uczEgPSB1bmlxdWVTb3J0ZWRNYWdzKHJhd01hZ3MxKS5zbGljZSgwLCA2KTtcbiAgaWYgKCFtYWdPcHRpb25zMS5zb21lKChtKSA9PiByYXRFcShtLCBhYnNUWCkpKSB7XG4gICAgbWFnT3B0aW9uczEucHVzaChhYnNUWCk7XG4gICAgbWFnT3B0aW9uczEuc29ydCgoYSwgYikgPT4gYS5uIC8gYS5kIC0gYi5uIC8gYi5kKTtcbiAgfVxuXG4gIC8vIEJ1aWxkIG1hZ25pdHVkZSBvcHRpb25zIGZvciBUZXJtIDIgKGluY2x1ZGluZyB1bi1tdWx0aXBsaWVkIGlubmVyQyBhcyBjbGFzc2ljIGRpc3RyYWN0b3IpXG4gIGNvbnN0IHJhd01hZ3MyOiBSYXRbXSA9IFtcbiAgICBhYnNUQyxcbiAgICBhYnNJQyxcbiAgICByYXQoTWF0aC5tYXgoMSwgYWJzVEMubiArIGFic1RDLmQpLCBhYnNUQy5kKSxcbiAgICByYXQoTWF0aC5tYXgoMSwgYWJzVEMubiAtIGFic1RDLmQpLCBhYnNUQy5kKSxcbiAgICByYXQoYWJzVEMubiArIDIsIGFic1RDLmQpLFxuICAgIHJhdChNYXRoLm1heCgxLCBhYnNUQy5uICsgMyksIGFic1RDLmQpLFxuICBdO1xuICBjb25zdCBtYWdPcHRpb25zMiA9IHVuaXF1ZVNvcnRlZE1hZ3MocmF3TWFnczIpLnNsaWNlKDAsIDYpO1xuICBpZiAoIW1hZ09wdGlvbnMyLnNvbWUoKG0pID0+IHJhdEVxKG0sIGFic1RDKSkpIHtcbiAgICBtYWdPcHRpb25zMi5wdXNoKGFic1RDKTtcbiAgICBtYWdPcHRpb25zMi5zb3J0KChhLCBiKSA9PiBhLm4gLyBhLmQgLSBiLm4gLyBiLmQpO1xuICB9XG5cbiAgLy8gSW5pdGlhbCB1bmNhbGlicmF0ZWQgc3RhdGU6IHN0YXJ0cyBhdCBpbm5lciB0ZXJtIG1hZ25pdHVkZSAmIGlubmVyIHNpZ24gKHNvIHBsYXllciBhY3RpdmVseSBtdWx0aXBsaWVzICYgZmxpcHMgc2lnbnMhKVxuICBjb25zdCBpZHgxID0gTWF0aC5tYXgoMCwgbWFnT3B0aW9uczEuZmluZEluZGV4KChtKSA9PiByYXRFcShtLCBhYnNJWCkpKTtcbiAgY29uc3QgaWR4MiA9IE1hdGgubWF4KDAsIG1hZ09wdGlvbnMyLmZpbmRJbmRleCgobSkgPT4gcmF0RXEobSwgYWJzSUMpKSk7XG5cbiAgLy8gRW5zdXJlIGluaXRpYWwgc3RhdGUgaXMgbmV2ZXIgYWNjaWRlbnRhbGx5IGFscmVhZHkgc29sdmVkXG4gIGxldCBpbml0U2lnbjE6IDEgfCAtMSA9IHJhdFNpZ24oaW5uZXJYKTtcbiAgbGV0IGluaXRNYWdJZHgxID0gaWR4MTtcbiAgaWYgKHJhdEVxKG1hZ09wdGlvbnMxW2luaXRNYWdJZHgxXSwgYWJzVFgpICYmIGluaXRTaWduMSA9PT0gcmF0U2lnbih0YXJnZXRYKSkge1xuICAgIGluaXRNYWdJZHgxID0gKGluaXRNYWdJZHgxICsgMSkgJSBtYWdPcHRpb25zMS5sZW5ndGg7XG4gIH1cblxuICBsZXQgaW5pdFNpZ24yOiAxIHwgLTEgPSByYXRTaWduKGlubmVyQyk7XG4gIGxldCBpbml0TWFnSWR4MiA9IGlkeDI7XG4gIGlmIChyYXRFcShtYWdPcHRpb25zMltpbml0TWFnSWR4Ml0sIGFic1RDKSAmJiBpbml0U2lnbjIgPT09IHJhdFNpZ24odGFyZ2V0QykpIHtcbiAgICBpbml0U2lnbjIgPSBpbml0U2lnbjIgPT09IDEgPyAtMSA6IDE7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGlkOiBgZXhwXyR7b3JkZXJOdW1iZXJ9YCxcbiAgICB0eXBlOiAnZXhwYW5kJyxcbiAgICBvcmRlck51bWJlcixcbiAgICBsYWJlbDogZm9ybWF0RmFjdG9yZWRFeHByKG11bHRpcGxpZXIsIGlubmVyWCwgaW5uZXJDKSxcbiAgICBtdWx0aXBsaWVyLFxuICAgIGlubmVyWCxcbiAgICBpbm5lckMsXG4gICAgdGFyZ2V0WCxcbiAgICB0YXJnZXRDLFxuICAgIG1hZ09wdGlvbnMxLFxuICAgIG1hZ09wdGlvbnMyLFxuICAgIGluaXRTaWduMSxcbiAgICBpbml0TWFnSWR4MSxcbiAgICBpbml0U2lnbjIsXG4gICAgaW5pdE1hZ0lkeDIsXG4gIH07XG59XG5cbmZ1bmN0aW9uIGJ1aWxkRmFjdG9yUHV6emxlKFxuICBvcmRlck51bWJlcjogbnVtYmVyLFxuICBvcmlnWDogUmF0LFxuICBvcmlnQzogUmF0LFxuICB0YXJnZXRHY2Y6IFJhdCxcbiAgY2FuZGlkYXRlTWFnbml0dWRlczogUmF0W10sXG4gIHByZWZlck5lZ2F0aXZlID0gZmFsc2Vcbik6IEZhY3RvclB1enpsZSB7XG4gIGNvbnN0IGNhbmRzID0gdW5pcXVlU29ydGVkTWFncyhbcmF0KDEsIDEpLCB0YXJnZXRHY2YsIC4uLmNhbmRpZGF0ZU1hZ25pdHVkZXNdKTtcbiAgcmV0dXJuIHtcbiAgICBpZDogYGZhY18ke29yZGVyTnVtYmVyfWAsXG4gICAgdHlwZTogJ2ZhY3RvcicsXG4gICAgb3JkZXJOdW1iZXIsXG4gICAgbGFiZWw6IGZvcm1hdExpbmVhckV4cHIob3JpZ1gsIG9yaWdDKSxcbiAgICBvcmlnWCxcbiAgICBvcmlnQyxcbiAgICB0YXJnZXRHY2Y6IHJhdEFicyh0YXJnZXRHY2YpLFxuICAgIHByZWZlck5lZ2F0aXZlLFxuICAgIGNhbmRpZGF0ZU1hZ25pdHVkZXM6IGNhbmRzLFxuICAgIGluaXRNYWdJZHg6IDAsIC8vIFN0YXJ0cyBhdCAxICh1bmNvbXByZXNzZWQpXG4gIH07XG59XG5cbi8qKiBDdXJhdGVkIEdyYWRlIDcgTGluZWFyIEV4cHJlc3Npb25zIEN1cnJpY3VsdW0gKDEyIHByb2dyZXNzaXZlIG9yZGVycykgKi9cbmludGVyZmFjZSBSYXdFeHBhbmRTcGVjIHtcbiAgdHlwZTogJ2V4cGFuZCc7XG4gIG06IFJhdDtcbiAgaXg6IFJhdDtcbiAgaWM6IFJhdDtcbn1cblxuaW50ZXJmYWNlIFJhd0ZhY3RvclNwZWMge1xuICB0eXBlOiAnZmFjdG9yJztcbiAgb3g6IFJhdDtcbiAgb2M6IFJhdDtcbiAgZ2NmOiBSYXQ7XG4gIGNhbmRzOiBSYXRbXTtcbiAgcHJlZmVyTmVnPzogYm9vbGVhbjtcbn1cblxudHlwZSBSYXdTcGVjID0gUmF3RXhwYW5kU3BlYyB8IFJhd0ZhY3RvclNwZWM7XG5cbmNvbnN0IENVUlJJQ1VMVU06IFJhd1NwZWNbXSA9IFtcbiAgLy8gMS4gQ2xlYW4gcG9zaXRpdmUgZGlzdHJpYnV0aW9uIHdhcm0tdXBcbiAgeyB0eXBlOiAnZXhwYW5kJywgbTogcmF0KDMpLCBpeDogcmF0KDIpLCBpYzogcmF0KDQpIH0sXG4gIC8vIDIuIENsYXNzaWMgbmVnYXRpdmUgbXVsdGlwbGllciB3aXRoIHNpZ24gZmxpcDogLTMoMnggLSA1KSAtPiAtNnggKyAxNVxuICB7IHR5cGU6ICdleHBhbmQnLCBtOiByYXQoLTMpLCBpeDogcmF0KDIpLCBpYzogcmF0KC01KSB9LFxuICAvLyAzLiBDbGFzc2ljIGludGVnZXIgR0NGIGZhY3RvcmluZzogMTJ4IC0gMTggLT4gNigyeCAtIDMpXG4gIHsgdHlwZTogJ2ZhY3RvcicsIG94OiByYXQoMTIpLCBvYzogcmF0KC0xOCksIGdjZjogcmF0KDYpLCBjYW5kczogW3JhdCgyKSwgcmF0KDMpLCByYXQoNiksIHJhdCg5KV0gfSxcbiAgLy8gNC4gTmVnYXRpdmUgdGltZXMgbmVnYXRpdmUgeC10ZXJtOiAtNCgtMnggKyAzKSAtPiA4eCAtIDEyXG4gIHsgdHlwZTogJ2V4cGFuZCcsIG06IHJhdCgtNCksIGl4OiByYXQoLTIpLCBpYzogcmF0KDMpIH0sXG4gIC8vIDUuIFBvc2l0aXZlIGZyYWN0aW9uYWwgbXVsdGlwbGllcjogMS8yKDR4IC0gNikgLT4gMnggLSAzXG4gIHsgdHlwZTogJ2V4cGFuZCcsIG06IHJhdCgxLCAyKSwgaXg6IHJhdCg0KSwgaWM6IHJhdCgtNikgfSxcbiAgLy8gNi4gTmVnYXRpdmUgbGVhZGluZyB0ZXJtIEdDRjogLTh4ICsgMTIgLT4gLTQoMnggLSAzKSBvciA0KC0yeCArIDMpXG4gIHsgdHlwZTogJ2ZhY3RvcicsIG94OiByYXQoLTgpLCBvYzogcmF0KDEyKSwgZ2NmOiByYXQoNCksIGNhbmRzOiBbcmF0KDIpLCByYXQoNCksIHJhdCg2KSwgcmF0KDgpXSwgcHJlZmVyTmVnOiB0cnVlIH0sXG4gIC8vIDcuIE5lZ2F0aXZlIGZyYWN0aW9uYWwgbXVsdGlwbGllcjogLTIvMyg2eCArIDkpIC0+IC00eCAtIDZcbiAgeyB0eXBlOiAnZXhwYW5kJywgbTogcmF0KC0yLCAzKSwgaXg6IHJhdCg2KSwgaWM6IHJhdCg5KSB9LFxuICAvLyA4LiBGcmFjdGlvbmFsIEdDRiBleHRyYWN0aW9uOiAxLzIgeCAtIDMvMiAtPiAxLzIoeCAtIDMpXG4gIHsgdHlwZTogJ2ZhY3RvcicsIG94OiByYXQoMSwgMiksIG9jOiByYXQoLTMsIDIpLCBnY2Y6IHJhdCgxLCAyKSwgY2FuZHM6IFtyYXQoMSwgMiksIHJhdCgxKSwgcmF0KDMsIDIpLCByYXQoMyldIH0sXG4gIC8vIDkuIE5lZ2F0aXZlIHF1YXJ0ZXIgZnJhY3Rpb24gd2l0aCBkb3VibGUgZmxpcDogLTEvNCg4eCAtIDEyKSAtPiAtMnggKyAzXG4gIHsgdHlwZTogJ2V4cGFuZCcsIG06IHJhdCgtMSwgNCksIGl4OiByYXQoOCksIGljOiByYXQoLTEyKSB9LFxuICAvLyAxMC4gTWl4ZWQgcmF0aW9uYWwgR0NGOiAzLzIgeCAtIDMgLT4gMy8yKHggLSAyKVxuICB7IHR5cGU6ICdmYWN0b3InLCBveDogcmF0KDMsIDIpLCBvYzogcmF0KC0zKSwgZ2NmOiByYXQoMywgMiksIGNhbmRzOiBbcmF0KDEsIDIpLCByYXQoMSksIHJhdCgzLCAyKSwgcmF0KDMpXSB9LFxuICAvLyAxMS4gSW1wcm9wZXIgcmF0aW9uYWwgbXVsdGlwbGllcjogLTMvMig0eCAtIDYpIC0+IC02eCArIDlcbiAgeyB0eXBlOiAnZXhwYW5kJywgbTogcmF0KC0zLCAyKSwgaXg6IHJhdCg0KSwgaWM6IHJhdCgtNikgfSxcbiAgLy8gMTIuIExhcmdlciBpbnRlZ2VyIEdDRjogMTh4IC0gMjQgLT4gNigzeCAtIDQpXG4gIHsgdHlwZTogJ2ZhY3RvcicsIG94OiByYXQoMTgpLCBvYzogcmF0KC0yNCksIGdjZjogcmF0KDYpLCBjYW5kczogW3JhdCgyKSwgcmF0KDMpLCByYXQoNiksIHJhdCg4KSwgcmF0KDEyKV0gfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRQdXp6bGVGb3JPcmRlcihvcmRlck51bWJlcjogbnVtYmVyLCBtb2RlOiBTaGlmdE1vZGUpOiBQdXp6bGUge1xuICAvLyBGaWx0ZXIgY3VycmljdWx1bSBpZiBwbGF5ZXIgc2VsZWN0ZWQgZXhwYW5kLW9ubHkgb3IgZmFjdG9yLW9ubHlcbiAgY29uc3QgcG9vbCA9XG4gICAgbW9kZSA9PT0gJ21peGVkJ1xuICAgICAgPyBDVVJSSUNVTFVNXG4gICAgICA6IENVUlJJQ1VMVU0uZmlsdGVyKChzcGVjKSA9PiBzcGVjLnR5cGUgPT09IG1vZGUpO1xuXG4gIGlmIChvcmRlck51bWJlciA8PSBwb29sLmxlbmd0aCkge1xuICAgIGNvbnN0IHNwZWMgPSBwb29sW29yZGVyTnVtYmVyIC0gMV07XG4gICAgaWYgKHNwZWMudHlwZSA9PT0gJ2V4cGFuZCcpIHtcbiAgICAgIHJldHVybiBidWlsZEV4cGFuZFB1enpsZShvcmRlck51bWJlciwgc3BlYy5tLCBzcGVjLml4LCBzcGVjLmljKTtcbiAgICB9XG4gICAgcmV0dXJuIGJ1aWxkRmFjdG9yUHV6emxlKG9yZGVyTnVtYmVyLCBzcGVjLm94LCBzcGVjLm9jLCBzcGVjLmdjZiwgc3BlYy5jYW5kcywgQm9vbGVhbihzcGVjLnByZWZlck5lZykpO1xuICB9XG5cbiAgLy8gRGV0ZXJtaW5pc3RpYyBlbmRsZXNzIGdlbmVyYXRvciBmb3Igb3JkZXJzIGJleW9uZCBjdXJyaWN1bHVtXG4gIGNvbnN0IHNlZWQgPSBvcmRlck51bWJlciAqIDI2NTQ0MzU3NjE7XG4gIGNvbnN0IHBpY2sgPSAoYXJyOiBudW1iZXJbXSwgb2Zmc2V0OiBudW1iZXIpID0+IGFycltNYXRoLmFicyhzZWVkICsgb2Zmc2V0ICogOTcpICUgYXJyLmxlbmd0aF07XG4gIGNvbnN0IHdhbnRFeHBhbmQgPVxuICAgIG1vZGUgPT09ICdleHBhbmQnID8gdHJ1ZSA6IG1vZGUgPT09ICdmYWN0b3InID8gZmFsc2UgOiBvcmRlck51bWJlciAlIDIgPT09IDE7XG5cbiAgaWYgKHdhbnRFeHBhbmQpIHtcbiAgICBjb25zdCBtdWx0czogUmF0W10gPSBbXG4gICAgICByYXQoLTMpLCByYXQoLTQpLCByYXQoLTUpLCByYXQoMSwgMiksIHJhdCgtMSwgMiksIHJhdCgyLCAzKSwgcmF0KC0yLCAzKSwgcmF0KC0zLCA0KSwgcmF0KDMsIDIpLFxuICAgIF07XG4gICAgY29uc3QgbSA9IG11bHRzW01hdGguYWJzKG9yZGVyTnVtYmVyICogNykgJSBtdWx0cy5sZW5ndGhdO1xuICAgIGNvbnN0IHNjYWxlID0gbS5kO1xuICAgIGNvbnN0IGl4ID0gcmF0KHBpY2soWzEsIDIsIDMsIC0yLCAtM10sIDEpICogc2NhbGUpO1xuICAgIGNvbnN0IGljID0gcmF0KHBpY2soWy0zLCAtMiwgMiwgMywgLTQsIDRdLCAyKSAqIHNjYWxlKTtcbiAgICByZXR1cm4gYnVpbGRFeHBhbmRQdXp6bGUob3JkZXJOdW1iZXIsIG0sIGl4LCBpYyk7XG4gIH0gZWxzZSB7XG4gICAgY29uc3QgZ2NmVmFsID0gcGljayhbMywgNCwgNSwgNiwgOF0sIDMpO1xuICAgIGxldCBhID0gcGljayhbMiwgMywgNCwgNV0sIDQpO1xuICAgIGxldCBiID0gcGljayhbLTMsIC01LCAzLCAtNywgNV0sIDUpO1xuICAgIHdoaWxlIChnY2QoYSwgYikgIT09IDEpIHtcbiAgICAgIGIgKz0gYiA+IDAgPyAxIDogLTE7XG4gICAgfVxuICAgIGNvbnN0IGxlYWROZWcgPSBvcmRlck51bWJlciAlIDMgPT09IDAgPyAtMSA6IDE7XG4gICAgY29uc3Qgb3ggPSByYXQobGVhZE5lZyAqIGdjZlZhbCAqIGEpO1xuICAgIGNvbnN0IG9jID0gcmF0KGdjZlZhbCAqIGIpO1xuICAgIGNvbnN0IGNhbmRzOiBSYXRbXSA9IFtyYXQoMiksIHJhdCgzKSwgcmF0KGdjZlZhbCksIHJhdChnY2ZWYWwgKiAyKV07XG4gICAgaWYgKGdjZlZhbCAlIDIgPT09IDAgJiYgZ2NmVmFsID4gMikgY2FuZHMucHVzaChyYXQoZ2NmVmFsIC8gMikpO1xuICAgIHJldHVybiBidWlsZEZhY3RvclB1enpsZShvcmRlck51bWJlciwgb3gsIG9jLCByYXQoZ2NmVmFsKSwgY2FuZHMsIGxlYWROZWcgPCAwKTtcbiAgfVxufVxuXG4vKiogQ2hlY2sgd2hldGhlciBhIGNhbmRpZGF0ZSBleHRyYWN0ZWQgZmFjdG9yIGNsZWFubHkgZmFjdG9ycyBvcmlnWCAmIG9yaWdDIHRvIGludGVnZXJzIGFuZCBpcyBtYXhpbWFsICovXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVGYWN0b3JBdHRlbXB0KFxuICBwdXp6bGU6IEZhY3RvclB1enpsZSxcbiAgZXh0cmFjdGVkOiBSYXRcbik6IHtcbiAgdmFsaWQ6IGJvb2xlYW47XG4gIHJlYXNvbjogJ29rJyB8ICd1bml0JyB8ICdub3RfZGl2aXNpYmxlJyB8ICdub3RfZ2NmJztcbiAgaW5uZXJYOiBSYXQ7XG4gIGlubmVyQzogUmF0O1xufSB7XG4gIGNvbnN0IGlubmVyWCA9IHJhdERpdihwdXp6bGUub3JpZ1gsIGV4dHJhY3RlZCk7XG4gIGNvbnN0IGlubmVyQyA9IHJhdERpdihwdXp6bGUub3JpZ0MsIGV4dHJhY3RlZCk7XG4gIGNvbnN0IGFic0V4dCA9IHJhdEFicyhleHRyYWN0ZWQpO1xuXG4gIGlmIChyYXRFcShhYnNFeHQsIHJhdCgxKSkpIHtcbiAgICByZXR1cm4geyB2YWxpZDogZmFsc2UsIHJlYXNvbjogJ3VuaXQnLCBpbm5lclgsIGlubmVyQyB9O1xuICB9XG5cbiAgLy8gRXhhY3QgbWF0Y2ggdG8gdGFyZ2V0IEdDRiAoZWl0aGVyICtnY2Ygb3IgLWdjZiBpcyBtYXRoZW1hdGljYWxseSB2YWxpZCEpXG4gIGlmIChyYXRFcShhYnNFeHQsIHB1enpsZS50YXJnZXRHY2YpKSB7XG4gICAgcmV0dXJuIHsgdmFsaWQ6IHRydWUsIHJlYXNvbjogJ29rJywgaW5uZXJYLCBpbm5lckMgfTtcbiAgfVxuXG4gIC8vIENoZWNrIGlmIGl0IGRpdmlkZXMgY2xlYW5seSBpbnRvIGludGVnZXJzIChhIGNvbW1vbiBmYWN0b3IsIGp1c3Qgbm90IHRoZSBncmVhdGVzdClcbiAgaWYgKHJhdElzSW50KGlubmVyWCkgJiYgcmF0SXNJbnQoaW5uZXJDKSkge1xuICAgIHJldHVybiB7IHZhbGlkOiBmYWxzZSwgcmVhc29uOiAnbm90X2djZicsIGlubmVyWCwgaW5uZXJDIH07XG4gIH1cblxuICByZXR1cm4geyB2YWxpZDogZmFsc2UsIHJlYXNvbjogJ25vdF9kaXZpc2libGUnLCBpbm5lclgsIGlubmVyQyB9O1xufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUIsTUFBQUEsaUJBQW1COzs7QUNBbkIsc0JBQW1COzs7QUM0RG5CLE1BQU0sMEJBQTBCO0FBR2hDLE1BQU0sbUJBQW1CLG9CQUFJLFFBQTJCO0FBRXhELFdBQVMsZ0JBQThDO0FBQ3JELFdBQVEsV0FBK0M7QUFBQSxFQUN6RDtBQUVBLFdBQVMsZ0JBQ1AsU0FDQSxJQUNZO0FBQ1osUUFBSSxpQkFBaUIsSUFBSSxPQUFPLEdBQUc7QUFDakMsYUFBTyxRQUFRLE9BQU8sSUFBSSxNQUFNLHdCQUF3QixDQUFDO0FBQUEsSUFDM0Q7QUFDQSxXQUFPLElBQUksUUFBVyxDQUFDLFNBQVMsV0FBVztBQUN6QyxVQUFJLFVBQVU7QUFDZCxZQUFNLFFBQVEsV0FBVyxNQUFNO0FBQzdCLFlBQUksUUFBUztBQUNiLGtCQUFVO0FBQ1YseUJBQWlCLElBQUksT0FBTztBQUM1QixnQkFBUTtBQUFBLFVBQ047QUFBQSxRQUNGO0FBQ0EsZUFBTyxJQUFJLE1BQU0sd0JBQXdCLENBQUM7QUFBQSxNQUM1QyxHQUFHLHVCQUF1QjtBQUUxQixjQUFRLFFBQVEsRUFDYixLQUFLLEVBQUUsRUFDUDtBQUFBLFFBQ0MsQ0FBQyxVQUFVO0FBQ1QsdUJBQWEsS0FBSztBQUNsQixjQUFJLENBQUMsU0FBUztBQUNaLHNCQUFVO0FBQ1Ysb0JBQVEsS0FBSztBQUFBLFVBQ2Y7QUFBQSxRQUNGO0FBQUEsUUFDQSxDQUFDLFFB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SUFBSSxFQUFFLEVBQUU7QUFBQTtBQUFBLElBRXhELEVBQUUsTUFBTSxVQUFVLElBQUksSUFBSSxFQUFFLEdBQUcsSUFBSSxJQUFJLEVBQUUsR0FBRyxLQUFLLElBQUksQ0FBQyxHQUFHLE9BQU8sQ0FBQyxJQUFJLENBQUMsR0FBRyxJQUFJLENBQUMsR0FBRyxJQUFJLENBQUMsR0FBRyxJQUFJLENBQUMsQ0FBQyxHQUFHLFdBQVcsS0FBSztBQUFBO0FBQUEsSUFFbEgsRUFBRSxNQUFNLFVBQVUsR0FBRyxJQUFJLElBQUksQ0FBQyxHQUFHLElBQUksSUFBSSxDQUFDLEdBQUcsSUFBSSxJQUFJLENBQUMsRUFBRTtBQUFBO0FBQUEsSUFFeEQsRUFBRSxNQUFNLFVBQVUsSUFBSSxJQUFJLEdBQUcsQ0FBQyxHQUFHLElBQUksSUFBSSxJQUFJLENBQUMsR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLEdBQUcsT0FBTyxDQUFDLElBQUksR0FBRyxDQUFDLEdBQUcsSUFBSSxDQUFDLEdBQUcsSUFBSSxHQUFHLENBQUMsR0FBRyxJQUFJLENBQUMsQ0FBQyxFQUFFO0FBQUE7QUFBQSxJQUUvRyxFQUFFLE1BQU0sVUFBVSxHQUFHLElBQUksSUFBSSxDQUFDLEdBQUcsSUFBSSxJQUFJLENBQUMsR0FBRyxJQUFJLElBQUksR0FBRyxFQUFFO0FBQUE7QUFBQSxJQUUxRCxFQUFFLE1BQU0sVUFBVSxJQUFJLElBQUksR0FBRyxDQUFDLEdBQUcsSUFBSSxJQUFJLEVBQUUsR0FBRyxLQUFLLElBQUksR0FBRyxDQUFDLEdBQUcsT0FBTyxDQUFDLElBQUksR0FBRyxDQUFDLEdBQUcsSUFBSSxDQUFDLEdBQUcsSUFBSSxHQUFHLENBQUMsR0FBRyxJQUFJLENBQUMsQ0FBQyxFQUFFO0FBQUE7QUFBQSxJQUU1RyxFQUFFLE1BQU0sVUFBVSxHQUFHLElBQUksSUFBSSxDQUFDLEdBQUcsSUFBSSxJQUFJLENBQUMsR0FBRyxJQUFJLElBQUksRUFBRSxFQUFFO0FBQUE7QUFBQSxJQUV6RCxFQUFFLE1BQU0sVUFBVSxJQUFJLElBQUksRUFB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LFFBQVE7QUFBQSxJQUNSLGlCQUFpQjtBQUFBLElBQ2pCLE9BQU87QUFBQSxNQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsTUFDbkIsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxJQUNqQjtBQUFBLElBQ0EsUUFBUTtBQUFBLE1BQ04sV0FBVztBQUFBLE1BQ1gsY0FBYztBQUFBLElBQ2hCO0FBQUEsSUFDQSxPQUFPLENBQUMsV0FBVyxjQUFjO0FBQUEsRUFDbkM7QUFFQSxNQUFNLE9BQU8sSUFBSSxlQUFBQSxRQUFPLEtBQUssTUFBTTtBQUduQyxPQUFLLE9BQU8sS0FBSyxTQUFTLE1BQU07QUFDOUIsVUFBTSxTQUFTLEtBQUs7QUFDcEIsUUFBSSxRQUFRO0FBQ1YsYUFBTyxpQkFBaUIsb0JBQW9CLENBQUMsTUFBTTtBQUNqRCxVQUFFLGVBQWU7QUFBQSxNQUNuQixDQUFDO0FBQUEsSUFDSDtBQUFBLEVBQ0YsQ0FBQztBQUVELFdBQVMsZUFBc0M7QUFDN0MsVUFBTSxRQUFRLEtBQUssT0FBTyxTQUFTLGdCQUFnQjtBQUNuRCxXQUFPLGlCQUFpQixpQkFBaUIsUUFBUTtBQUFBLEVBQ25EO0FBRUEsTUFBTSxtQkFBc0M7QUFBQSxJQUMxQyxRQUFRO0FBQUEsSUFDUixPQUFPO0FBQUEsSUFDUCxPQUFPO0FBQUEsSUFDUCxVQUFVO0FBQUEsSUFDVixhQUFhO0FBQUEsSUFDYixTQUFTO0FBQUEsSUFDVCxRQUFRO0FBQUEsSUFDUixXQUFXO0FBQUEsSUFDWCxNQUFNO0FBQUEsSUFDTixZQUFZO0FBQUEsSUFDWixhQUFhO0FBQUEsSUFDYixRQUFRO0FBQUEsTUFDTixjQUFjO0FBQUEsTUFDZCxjQUFjO0FBQUEsTUFDZCxjQUFjO0FBQUEsTUFDZCxRQUFRO0FBQUEsSUFDVjtBQUFBLEVBQ0Y7QUFFQSxTQUFPLE9BQU87QUFBQSxJQUNaLElBQUksUUFBMkI7QUFDN0IsWUFBTSxLQUFLLGFBQWE7QUFDeEIsYUFBTyxLQUFLLEdBQUcsWUFBWSxJQUFJO0FBQUEsSUFDakM7QUFBQSxJQUNBLElBQUksU0FBdUI7QUFDekIsWUFBTSxLQUFLLGFBQWE7QUFDeEIsVUFBSSxHQUFJLElBQUcsZUFBZSxPQUFPO0FBQUEsSUFDbkM7QUFBQSxJQUNBLFFBQWM7QUFDWixXQUFLLE1BQU0sTUFBTTtBQUFBLElBQ25CO0FBQUEsSUFDQSxTQUFlO0FBQ2IsV0FBSyxNQUFNLEtBQUs7QUFBQSxJQUNsQjtBQUFBLElBQ0EsV0FBVyxNQUF3QjtBQUNqQyxZQUFNLEtBQUssYUFBYTtBQUN4QixVQUFJLEdBQUksSUFBRyxXQUFXLElBQUk7QUFBQSxJQUM1QjtBQUFBLElBQ0EsZUFBcUI7QUFDbkIsWUFBTSxLQUFLLGFBQWE7QUFDeEIsVUFBSSxHQUFJLElBQUcsb0JBQW9CO0FBQUEsSUFDakM7QUFBQSxFQUNGOyIsCiAgIm5hbWVzIjogWyJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJpbXBvcnRfcGhhc2VyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
