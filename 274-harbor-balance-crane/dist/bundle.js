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

  // ../tmp/pf-build-phaser-shim-F8XDo5/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-F8XDo5/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // src/scenes/HarborScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/equations.ts
  var SHIP_WAVES = [
    {
      id: "bulk",
      name: "Bulk Carrier",
      subtitle: "Standard & grouped two-step cargo loads",
      spriteKey: "ship_bulk",
      equationsCount: 3
    },
    {
      id: "speed",
      name: "Speed Barge",
      subtitle: "Beat the harbor clock for speed bonus!",
      spriteKey: "ship_speed",
      equationsCount: 3,
      timeLimitSec: 60
    },
    {
      id: "mystery",
      name: "Mystery Hulk",
      subtitle: "Encrypted signs \u2014 read the colored ballast crates!",
      spriteKey: "ship_mystery",
      equationsCount: 3,
      encrypted: true
    }
  ];
  var nextEqId = 1;
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function pickFrom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function generateEquation(form, encrypted) {
    const p = pickFrom([2, 3, 4, 5]);
    let x = randInt(-6, 10);
    if (x === 0) x = 4;
    let q = randInt(-9, 9);
    let guard = 0;
    while (guard < 40 && (q === 0 || form === "px_plus_q" && Math.abs(q) % p === 0)) {
      q = randInt(-9, 9);
      guard++;
    }
    if (q === 0) q = p === 2 ? 3 : 2;
    const r = form === "px_plus_q" ? p * x + q : p * (x + q);
    return {
      id: nextEqId++,
      form,
      p,
      q,
      r,
      initialP: p,
      initialQ: q,
      initialR: r,
      solutionX: x,
      step: 0,
      encryptedSign: encrypted,
      signRevealed: !encrypted,
      tilted: false,
      tiltDir: 0,
      cleanSolve: true
    };
  }
  function buildWaveEquations(wave) {
    const forms = [];
    for (let i = 0; i < wave.equationsCount; i++) {
      forms.push(i % 2 === 0 ? "p_group_x_plus_q" : "px_plus_q");
    }
    if (wave.id === "bulk") {
      forms[0] = "px_plus_q";
      forms[1] = "p_group_x_plus_q";
      forms[2] = "px_plus_q";
    }
    return forms.map((f) => generateEquation(f, Boolean(wave.encrypted)));
  }
  function formatEquation(eq) {
    if (eq.step === 2) {
      return `x = ${eq.r}`;
    }
    const absQ = Math.abs(eq.q);
    const signStr = eq.encryptedSign && !eq.signRevealed ? "?" : eq.q >= 0 ? "+" : "\u2212";
    if (eq.step === 0) {
      if (eq.form === "p_group_x_plus_q") {
        return `${eq.p}(x ${signStr} ${absQ}) = ${eq.r}`;
      }
      return `${eq.p}x ${signStr} ${absQ} = ${eq.r}`;
    }
    if (eq.p > 1) {
      return `${eq.p}x = ${eq.r}`;
    }
    return `x ${signStr} ${absQ} = ${eq.r}`;
  }
  function getOperationChoices(eq) {
    const absQ = Math.abs(eq.initialQ);
    const p = eq.initialP;
    return [
      { kind: "sub", value: absQ, label: `\u2212 ${absQ}`, category: "ballast" },
      { kind: "add", value: absQ, label: `+ ${absQ}`, category: "ballast" },
      { kind: "div", value: p, label: `\xF7 ${p}`, category: "factor" },
      { kind: "mul", value: p, label: `\xD7 ${p}`, category: "factor" }
    ];
  }
  function resetEquationState(eq) {
    return {
      ...eq,
      p: eq.initialP,
      q: eq.initialQ,
      r: eq.initialR,
      step: 0,
      signRevealed: !eq.encryptedSign,
      tilted: false,
      tiltDir: 0
    };
  }
  function applyOperation(eq, action, bothSides) {
    if (eq.step === 2) {
      return {
        ok: true,
        solved: true,
        tiltDir: 0,
        message: "Equation already solved!",
        nextState: eq
      };
    }
    if (!bothSides) {
      return {
        ok: false,
        solved: false,
        tiltDir: -1,
        message: "Dock tilted! Unbalanced move \u2014 apply the inverse operation to BOTH sides.",
        nextState: {
          ...eq,
          tilted: true,
          tiltDir: -1,
          cleanSolve: false
        }
      };
    }
    const absQ = Math.abs(eq.q);
    if (eq.step === 0) {
      if (eq.form === "px_plus_q") {
        const neededKind = eq.q > 0 ? "sub" : "add";
        if (action.kind === neededKind && action.value === absQ) {
          const nextR = eq.q > 0 ? eq.r - absQ : eq.r + absQ;
          const next = {
            ...eq,
            q: 0,
            r: nextR,
            step: 1,
            signRevealed: true,
            tilted: false,
            tiltDir: 0
          };
          return {
            ok: true,
            solved: false,
            tiltDir: 0,
            message: `Balanced! Peeled ${eq.q > 0 ? "+" : "\u2212"}${absQ} ballast from both sides.`,
            nextState: next
          };
        }
        if (action.kind === "div") {
          return {
            ok: false,
            solved: false,
            tiltDir: 1,
            message: `Dock tilted! Loose ballast (${eq.q > 0 ? "+" : "\u2212"}${absQ}) creates a fraction if you divide by ${eq.p} first. Peel ballast first!`,
            nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false }
          };
        }
        if (action.kind === "add" || action.kind === "sub") {
          return {
            ok: false,
            solved: false,
            tiltDir: -1,
            message: `Dock tilted! Wrong sign \u2014 use the opposite operation to cancel the ${eq.q > 0 ? "positive (orange)" : "negative (teal)"} ballast.`,
            nextState: { ...eq, tilted: true, tiltDir: -1, cleanSolve: false }
          };
        }
        return {
          ok: false,
          solved: false,
          tiltDir: 1,
          message: `Dock tilted! Multiplying makes the load heavier. Undo the loose ballast first.`,
          nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false }
        };
      } else {
        if (action.kind === "div" && action.value === eq.p) {
          const nextR = eq.r / eq.p;
          const next = {
            ...eq,
            p: 1,
            r: nextR,
            step: 1,
            tilted: false,
            tiltDir: 0
          };
          return {
            ok: true,
            solved: false,
            tiltDir: 0,
            message: `Balanced! Divided both sides by ${eq.p} to unstrap the outer group.`,
            nextState: next
          };
        }
        if (action.kind === "add" || action.kind === "sub") {
          return {
            ok: false,
            solved: false,
            tiltDir: 1,
            message: `Dock tilted! Outer strap (${eq.p}\xD7) locks the inner ballast \u2014 divide both sides by ${eq.p} first!`,
            nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false }
          };
        }
        return {
          ok: false,
          solved: false,
          tiltDir: -1,
          message: `Dock tilted! Multiplying increases the bundle. Divide both sides by ${eq.p} to unstrap it.`,
          nextState: { ...eq, tilted: true, tiltDir: -1, cleanSolve: false }
        };
      }
    }
    if (eq.p > 1) {
      if (action.kind === "div" && action.value === eq.p) {
        const nextR = eq.r / eq.p;
        const next = {
          ...eq,
          p: 1,
          r: nextR,
          step: 2,
          signRevealed: true,
          tilted: false,
          tiltDir: 0
        };
        return {
          ok: true,
          solved: true,
          tiltDir: 0,
          message: `Solved! x = ${nextR} \u2014 Locking cargo into dockyard!`,
          nextState: next
        };
      }
      return {
        ok: false,
        solved: false,
        tiltDir: 1,
        message: `Dock tilted! ${eq.p} mystery crates remain \u2014 divide both sides by ${eq.p} to isolate x.`,
        nextState: { ...eq, tilted: true, tiltDir: 1, cleanSolve: false }
      };
    } else {
      const neededKind = eq.q > 0 ? "sub" : "add";
      if (action.kind === neededKind && action.value === absQ) {
        const nextR = eq.q > 0 ? eq.r - absQ : eq.r + absQ;
        const next = {
          ...eq,
          q: 0,
          r: nextR,
          step: 2,
          signRevealed: true,
          tilted: false,
          tiltDir: 0
        };
        return {
          ok: true,
          solved: true,
          tiltDir: 0,
          message: `Solved! x = ${nextR} \u2014 Locking cargo into dockyard!`,
          nextState: next
        };
      }
      return {
        ok: false,
        solved: false,
        tiltDir: -1,
        message: `Dock tilted! Undo the remaining ${eq.q > 0 ? "positive (+)" : "negative (\u2212)"} ballast to isolate x.`,
        nextState: { ...eq, tilted: true, tiltDir: -1, cleanSolve: false }
      };
    }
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

  // src/audio.ts
  var AUDIO_TRACKS = {
    bgm: "assets/audio/harbor_bgm.mp3",
    click: "assets/audio/sfx_click.wav",
    crane_hum: "assets/audio/sfx_crane_hum.wav",
    clank: "assets/audio/sfx_clank.wav",
    balance_chime: "assets/audio/sfx_balance_chime.wav",
    tilt_buzz: "assets/audio/sfx_tilt_buzz.wav",
    cargo_lock: "assets/audio/sfx_cargo_lock.wav",
    ship_horn: "assets/audio/sfx_ship_horn.wav",
    reset: "assets/audio/sfx_reset.wav"
  };
  var HarborAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.65,
        muteStorageKey: "harbor_balance_crane_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      try {
        await this.mgr.load(AUDIO_TRACKS);
        this.loaded = true;
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        void this.preload().then(() => {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        });
      }
    }
    playSfx(key, volume = 1) {
      if (!this.loaded) return;
      this.mgr.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/ui.ts
  var HarborUI = class {
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    summaryOverlay = document.getElementById("summary-overlay");
    btnPlayAgain = document.getElementById("btn-play-again");
    hudTop = document.getElementById("hud-top");
    hudShip = document.getElementById("hud-ship");
    hudProgress = document.getElementById("hud-progress");
    hudTimerPill = document.getElementById("hud-timer-pill");
    hudTimer = document.getElementById("hud-timer");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    btnReset = document.getElementById("btn-reset");
    btnMute = document.getElementById("btn-mute");
    bannerWrap = document.getElementById("banner-wrap");
    eqBanner = document.getElementById("equation-banner");
    eqText = document.getElementById("equation-text");
    eqSub = document.getElementById("equation-sub");
    feedbackBanner = document.getElementById("feedback-banner");
    controlConsole = document.getElementById("control-console");
    modeToggle = document.getElementById("mode-toggle");
    modeLabel = document.getElementById("mode-label");
    modeSub = document.getElementById("mode-sub");
    opsRow = document.getElementById("ops-row");
    shipBanner = document.getElementById("ship-banner");
    shipBannerTitle = document.getElementById("ship-banner-title");
    shipBannerSub = document.getElementById("ship-banner-sub");
    sumBadge = document.getElementById("summary-badge");
    sumTitle = document.getElementById("summary-title");
    sumDesc = document.getElementById("summary-desc");
    sumScore = document.getElementById("sum-score");
    sumSolved = document.getElementById("sum-solved");
    sumStreak = document.getElementById("sum-streak");
    currentOps = [];
    handlers;
    shipBannerTimer = null;
    feedbackTimer = null;
    opsDisabled = false;
    ready = false;
    constructor(handlers) {
      this.handlers = handlers;
      this.btnStart.addEventListener("click", () => {
        if (!this.ready) return;
        this.handlers.onStart();
      });
      this.btnPlayAgain.addEventListener("click", () => {
        this.handlers.onPlayAgain();
      });
      this.btnReset.addEventListener("click", () => {
        this.handlers.onQuickReset();
      });
      this.modeToggle.addEventListener("click", () => {
        this.handlers.onToggleMode();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.handlers.onToggleMute();
        this.setMutedIcon(muted);
      });
      window.addEventListener("keydown", this.handleKeyDown);
    }
    handleKeyDown = (e) => {
      if (!this.titleOverlay.classList.contains("hidden")) {
        if (this.ready && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.handlers.onStart();
        }
        return;
      }
      if (!this.summaryOverlay.classList.contains("hidden")) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          this.handlers.onPlayAgain();
        }
        return;
      }
      if (e.key === "r" || e.key === "R") {
        this.handlers.onQuickReset();
        return;
      }
      if (e.key === "m" || e.key === "M") {
        const muted = this.handlers.onToggleMute();
        this.setMutedIcon(muted);
        return;
      }
      if (this.opsDisabled) return;
      const idx = parseInt(e.key, 10) - 1;
      if (idx >= 0 && idx < this.currentOps.length) {
        this.handlers.onSelectOp(this.currentOps[idx]);
      }
    };
    setReady() {
      this.ready = true;
      this.btnStart.disabled = false;
      this.btnStart.textContent = "LAUNCH CRANE";
    }
    setMutedIcon(muted) {
      this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
    }
    showTitle() {
      this.titleOverlay.classList.remove("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.hudTop.classList.add("hidden");
      this.bannerWrap.classList.add("hidden");
      this.controlConsole.classList.add("hidden");
      this.shipBanner.classList.add("hidden");
    }
    showPlaying() {
      this.titleOverlay.classList.add("hidden");
      this.summaryOverlay.classList.add("hidden");
      this.hudTop.classList.remove("hidden");
      this.bannerWrap.classList.remove("hidden");
      this.controlConsole.classList.remove("hidden");
    }
    showSummary(opts) {
      this.hudTop.classList.add("hidden");
      this.bannerWrap.classList.add("hidden");
      this.controlConsole.classList.add("hidden");
      this.shipBanner.classList.add("hidden");
      this.sumBadge.textContent = opts.won ? "PORT SHIFT COMPLETE" : "SHIFT TIMEOUT";
      this.sumTitle.innerHTML = opts.won ? "Harbor <span>Manifest Cleared!</span>" : "Speed Barge <span>Departed!</span>";
      this.sumDesc.textContent = opts.won ? "Every cargo ship was unpacked and counterbalanced with precision." : `You unpacked ${opts.solved} of ${opts.total} cargo containers before the barge timer expired.`;
      this.sumScore.textContent = String(opts.score);
      this.sumSolved.textContent = `${opts.solved}/${opts.total}`;
      this.sumStreak.textContent = String(opts.bestStreak);
      this.summaryOverlay.classList.remove("hidden");
    }
    updateHud(opts) {
      this.hudShip.textContent = `SHIP ${opts.shipIndex + 1}/${opts.shipTotal} \xB7 ${opts.wave.name}`;
      this.hudProgress.textContent = `${opts.eqIndex + 1}/${opts.wave.equationsCount}`;
      this.hudScore.textContent = String(opts.score);
      this.hudStreak.textContent = `${opts.streak}\xD7`;
      if (opts.timerSec !== null) {
        this.hudTimerPill.classList.remove("hidden");
        const secs = Math.max(0, Math.ceil(opts.timerSec));
        this.hudTimer.textContent = `${secs}s`;
        this.hudTimer.classList.toggle("danger", secs <= 12);
        this.hudTimer.classList.toggle("amber", secs > 12);
      } else {
        this.hudTimerPill.classList.add("hidden");
      }
    }
    updateMode(bothSides) {
      this.modeToggle.classList.toggle("one-side", !bothSides);
      this.modeLabel.textContent = bothSides ? "BOTH SIDES" : "LEFT ONLY";
      this.modeSub.textContent = bothSides ? "BALANCED" : "UNBALANCED!";
    }
    updateEquation(eq, opsDisabled) {
      this.opsDisabled = opsDisabled;
      this.eqText.textContent = formatEquation(eq);
      this.eqBanner.classList.toggle("tilted", eq.tilted);
      this.eqBanner.classList.toggle("solved", eq.step === 2);
      this.btnReset.classList.toggle("pulse", eq.tilted);
      if (eq.step === 2) {
        this.eqSub.textContent = "SOLVED! LOCKING CARGO INTO DOCKYARD";
      } else if (eq.encryptedSign && !eq.signRevealed) {
        this.eqSub.textContent = `STEP ${eq.step + 1} OF 2 \xB7 ENCRYPTED SIGN \u2014 CHECK CRATE COLOR (ORANGE + / TEAL \u2212)`;
      } else if (eq.step === 0) {
        this.eqSub.textContent = "STEP 1 OF 2 \xB7 PEEL OUTER LAYER FROM BOTH SIDES";
      } else {
        this.eqSub.textContent = "STEP 2 OF 2 \xB7 ISOLATE MYSTERY CRATE (x)";
      }
      this.currentOps = getOperationChoices(eq);
      this.opsRow.innerHTML = "";
      this.currentOps.forEach((op, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `op-btn ${op.category === "ballast" ? "ballast-op" : "factor-op"}`;
        btn.disabled = opsDisabled;
        btn.innerHTML = `<span>${op.label}</span><span class="op-key">[${idx + 1}]</span>`;
        btn.addEventListener("click", () => {
          if (!this.opsDisabled) {
            this.handlers.onSelectOp(op);
          }
        });
        this.opsRow.appendChild(btn);
      });
    }
    showFeedback(text, tone = "neutral") {
      this.feedbackBanner.textContent = text;
      this.feedbackBanner.classList.remove("ok", "warn");
      if (tone === "ok") this.feedbackBanner.classList.add("ok");
      if (tone === "warn") this.feedbackBanner.classList.add("warn");
      this.feedbackBanner.classList.add("visible");
      if (this.feedbackTimer !== null) {
        window.clearTimeout(this.feedbackTimer);
      }
      this.feedbackTimer = window.setTimeout(() => {
        this.feedbackBanner.classList.remove("visible");
      }, 3600);
    }
    showShipArrival(wave) {
      this.shipBannerTitle.textContent = `${wave.name.toUpperCase()} ARRIVING`;
      this.shipBannerSub.textContent = wave.subtitle;
      this.shipBanner.classList.remove("hidden");
      if (this.shipBannerTimer !== null) {
        window.clearTimeout(this.shipBannerTimer);
      }
      this.shipBannerTimer = window.setTimeout(() => {
        this.shipBanner.classList.add("hidden");
      }, 1500);
    }
    hideShipArrival() {
      this.shipBanner.classList.add("hidden");
      if (this.shipBannerTimer !== null) {
        window.clearTimeout(this.shipBannerTimer);
        this.shipBannerTimer = null;
      }
    }
    destroy() {
      window.removeEventListener("keydown", this.handleKeyDown);
    }
  };

  // src/scenes/HarborScene.ts
  var HarborScene = class extends import_phaser.default.Scene {
    audio;
    ui;
    // Game state
    screen = "title";
    score = 0;
    streak = 0;
    bestStreak = 0;
    solvedCount = 0;
    totalEquations = SHIP_WAVES.reduce((acc, w) => acc + w.equationsCount, 0);
    shipIndex = 0;
    eqIndex = 0;
    waveEquations = [];
    currentEq;
    bothSides = true;
    timerSec = null;
    inputLocked = false;
    elapsedSec = 0;
    // Layout
    m;
    // Visual layers
    bgImage;
    waterGfx;
    shipSprite;
    quayGfx;
    dockBayContainer;
    gantryRailGfx;
    craneSprite;
    cableGfx;
    fulcrumGfx;
    beamGfx;
    leftPlatformContainer;
    rightPlatformContainer;
    leftCargoContainer;
    rightCargoContainer;
    fxContainer;
    // Animated physics/crane params
    beamAngle = 0;
    targetBeamAngle = 0;
    craneTrolleyX = 0;
    craneTargetX = 0;
    craneCableDrop = 0;
    shipOffsetX = 0;
    lockedCratesCount = 0;
    constructor() {
      super({ key: "HarborScene" });
    }
    init() {
      this.screen = "title";
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.solvedCount = 0;
      this.shipIndex = 0;
      this.eqIndex = 0;
      this.bothSides = true;
      this.timerSec = null;
      this.inputLocked = false;
      this.beamAngle = 0;
      this.targetBeamAngle = 0;
      this.lockedCratesCount = 0;
      this.elapsedSec = 0;
    }
    preload() {
      this.load.image("harbor_bg", "assets/backgrounds/harbor_bg.png");
      this.load.image("gantry_crane", "assets/sprites/gantry_crane.png");
      this.load.image("mystery_crate", "assets/sprites/mystery_crate.png");
      this.load.image("ballast_pos", "assets/sprites/ballast_pos.png");
      this.load.image("ballast_neg", "assets/sprites/ballast_neg.png");
      this.load.image("ship_bulk", "assets/sprites/ship_bulk.png");
      this.load.image("ship_speed", "assets/sprites/ship_speed.png");
      this.load.image("ship_mystery", "assets/sprites/ship_mystery.png");
    }
    create() {
      this.audio = new HarborAudio();
      void this.audio.preload();
      this.bgImage = this.add.image(0, 0, "harbor_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.waterGfx = this.add.graphics().setDepth(1);
      this.shipSprite = this.add.image(0, 0, "ship_bulk").setOrigin(0.5, 0.85).setDepth(2);
      this.quayGfx = this.add.graphics().setDepth(3);
      this.dockBayContainer = this.add.container(0, 0).setDepth(4);
      this.gantryRailGfx = this.add.graphics().setDepth(5);
      this.cableGfx = this.add.graphics().setDepth(6);
      this.craneSprite = this.add.image(0, 0, "gantry_crane").setOrigin(0.5, 0.15).setDepth(7);
      this.fulcrumGfx = this.add.graphics().setDepth(8);
      this.beamGfx = this.add.graphics().setDepth(9);
      this.leftPlatformContainer = this.add.container(0, 0).setDepth(10);
      this.rightPlatformContainer = this.add.container(0, 0).setDepth(10);
      this.leftCargoContainer = this.add.container(0, 0).setDepth(11);
      this.rightCargoContainer = this.add.container(0, 0).setDepth(11);
      this.fxContainer = this.add.container(0, 0).setDepth(15);
      this.waveEquations = buildWaveEquations(SHIP_WAVES[0]);
      this.currentEq = this.waveEquations[0];
      this.ui = new HarborUI({
        onStart: () => this.startGame(),
        onPlayAgain: () => this.startGame(),
        onSelectOp: (op) => this.handleOperation(op),
        onQuickReset: () => this.quickReset(),
        onToggleMode: () => this.toggleMode(),
        onToggleMute: () => this.audio.toggleMute()
      });
      this.ui.setMutedIcon(this.audio.isMuted());
      this.applyLayout(this.scale.width, this.scale.height);
      this.craneTrolleyX = this.m.fulcrumX;
      this.craneTargetX = this.m.fulcrumX;
      this.rebuildPlatformsAndCargo();
      const onResize = (gameSize) => {
        this.applyLayout(gameSize.width, gameSize.height);
        this.rebuildPlatformsAndCargo();
      };
      this.scale.on("resize", onResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", onResize);
        this.ui.destroy();
        this.audio.dispose();
      });
      this.ui.showTitle();
      this.ui.setReady();
    }
    applyLayout(w, h) {
      const safeW = Math.max(320, w);
      const safeH = Math.max(320, h);
      const isShort = safeH < 480;
      const scale = import_phaser.default.Math.Clamp(Math.min(safeW / 1180, safeH / 660), 0.48, 1.15);
      const waterY = safeH * (isShort ? 0.65 : 0.64);
      const quayY = safeH * (isShort ? 0.77 : 0.78);
      const gantryY = safeH * (isShort ? 0.31 : 0.3);
      const fulcrumX = safeW * 0.43;
      const fulcrumY = quayY - (isShort ? 84 : 104) * scale;
      const beamHalfLen = Math.min(safeW * 0.195, 215 * scale);
      const hangerLen = (isShort ? 48 : 62) * scale;
      const platformW = Math.min(safeW * 0.3, 265 * scale);
      const bayX = Math.max(
        fulcrumX + beamHalfLen + platformW * 0.5 + 68 * scale,
        safeW - 88 * scale
      );
      const bayY = quayY - 12 * scale;
      this.m = {
        w: safeW,
        h: safeH,
        scale,
        waterY,
        quayY,
        gantryY,
        fulcrumX,
        fulcrumY,
        beamHalfLen,
        hangerLen,
        platformW,
        bayX,
        bayY
      };
      const bgScaleX = safeW / 2048;
      const bgScaleY = safeH / 1024;
      const bgScale = Math.max(bgScaleX, bgScaleY);
      this.bgImage.setPosition(safeW / 2, safeH / 2).setScale(bgScale);
      const shipScale = 0.58 * scale;
      this.shipSprite.setScale(shipScale);
      this.shipSprite.setPosition(safeW * 0.22 + this.shipOffsetX, waterY + 22 * scale);
      this.craneSprite.setScale(0.34 * scale);
      this.craneTrolleyX = import_phaser.default.Math.Clamp(
        this.craneTrolleyX || fulcrumX,
        fulcrumX - beamHalfLen - 40,
        Math.max(bayX, fulcrumX + beamHalfLen + 40)
      );
      this.craneSprite.setPosition(this.craneTrolleyX, gantryY - 6 * scale);
      this.drawStaticHarborStructures();
      this.rebuildDockBay();
    }
    drawStaticHarborStructures() {
      const { w, h, scale, quayY, gantryY, fulcrumX, fulcrumY } = this.m;
      this.quayGfx.clear();
      this.quayGfx.fillStyle(1780541, 1);
      this.quayGfx.fillRect(0, quayY, w, h - quayY);
      this.quayGfx.fillStyle(3558758, 1);
      this.quayGfx.fillRect(0, quayY, w, 16 * scale);
      this.quayGfx.fillStyle(16096779, 1);
      this.quayGfx.fillRect(0, quayY + 14 * scale, w, 6 * scale);
      this.quayGfx.fillStyle(1120295, 1);
      const stripeStep = 28 * scale;
      for (let x = 0; x < w + stripeStep; x += stripeStep) {
        this.quayGfx.fillRect(x, quayY + 14 * scale, stripeStep * 0.45, 6 * scale);
      }
      this.gantryRailGfx.clear();
      const beamH = 18 * scale;
      this.gantryRailGfx.fillStyle(1979208, 1);
      this.gantryRailGfx.fillRect(0, gantryY - beamH * 0.5, w, beamH);
      this.gantryRailGfx.fillStyle(16096779, 1);
      this.gantryRailGfx.fillRect(0, gantryY - beamH * 0.5, w, 4 * scale);
      this.gantryRailGfx.fillStyle(991024, 1);
      this.gantryRailGfx.fillRect(0, gantryY + beamH * 0.3, w, 4 * scale);
      this.gantryRailGfx.lineStyle(2 * scale, 3890042, 0.75);
      const trussW = 36 * scale;
      for (let x = 0; x < w; x += trussW) {
        this.gantryRailGfx.lineBetween(x, gantryY - beamH * 0.3, x + trussW * 0.5, gantryY + beamH * 0.3);
        this.gantryRailGfx.lineBetween(x + trussW * 0.5, gantryY + beamH * 0.3, x + trussW, gantryY - beamH * 0.3);
      }
      this.fulcrumGfx.clear();
      const baseW = 76 * scale;
      const topW = 34 * scale;
      this.fulcrumGfx.fillStyle(1979725, 1);
      this.fulcrumGfx.lineStyle(3 * scale, 727337, 1);
      this.fulcrumGfx.beginPath();
      this.fulcrumGfx.moveTo(fulcrumX - baseW / 2, quayY + 2);
      this.fulcrumGfx.lineTo(fulcrumX - topW / 2, fulcrumY);
      this.fulcrumGfx.lineTo(fulcrumX + topW / 2, fulcrumY);
      this.fulcrumGfx.lineTo(fulcrumX + baseW / 2, quayY + 2);
      this.fulcrumGfx.closePath();
      this.fulcrumGfx.fillPath();
      this.fulcrumGfx.strokePath();
      this.fulcrumGfx.lineStyle(2.5 * scale, 6588587, 0.7);
      this.fulcrumGfx.lineBetween(fulcrumX - baseW * 0.36, quayY - 8 * scale, fulcrumX + topW * 0.35, fulcrumY + 12 * scale);
      this.fulcrumGfx.lineBetween(fulcrumX + baseW * 0.36, quayY - 8 * scale, fulcrumX - topW * 0.35, fulcrumY + 12 * scale);
    }
    rebuildDockBay() {
      this.dockBayContainer.removeAll(true);
      const { bayX, bayY, scale } = this.m;
      const padGfx = this.add.graphics();
      const padW = 112 * scale;
      const padH = 14 * scale;
      padGfx.fillStyle(992570, 0.95);
      padGfx.lineStyle(2 * scale, 2282478, 0.85);
      padGfx.fillRoundedRect(bayX - padW / 2, bayY - padH / 2, padW, padH, 4 * scale);
      padGfx.strokeRoundedRect(bayX - padW / 2, bayY - padH / 2, padW, padH, 4 * scale);
      this.dockBayContainer.add(padGfx);
      const lbl = this.add.text(bayX, bayY + 14 * scale, `CARGO BAY (${this.lockedCratesCount})`, {
        fontFamily: "Chakra Petch",
        fontSize: `${Math.max(10, Math.round(12 * scale))}px`,
        fontStyle: "bold",
        color: "#9ec5e0"
      }).setOrigin(0.5, 0);
      this.dockBayContainer.add(lbl);
      const crateSize = 30 * scale;
      const visibleCount = Math.min(this.lockedCratesCount, 9);
      for (let i = 0; i < visibleCount; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const cx = bayX + (col - 1) * (crateSize + 3 * scale);
        const cy = bayY - padH / 2 - crateSize * 0.5 - row * (crateSize + 2 * scale);
        const crate = this.add.image(cx, cy, "mystery_crate").setDisplaySize(crateSize, crateSize);
        this.dockBayContainer.add(crate);
      }
    }
    getPlatformCenters() {
      const { fulcrumX, fulcrumY, beamHalfLen, hangerLen } = this.m;
      const rad = import_phaser.default.Math.DegToRad(this.beamAngle);
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const leftEndX = fulcrumX - beamHalfLen * cos;
      const leftEndY = fulcrumY - beamHalfLen * sin;
      const rightEndX = fulcrumX + beamHalfLen * cos;
      const rightEndY = fulcrumY + beamHalfLen * sin;
      return {
        leftX: leftEndX,
        leftY: leftEndY + hangerLen,
        rightX: rightEndX,
        rightY: rightEndY + hangerLen
      };
    }
    rebuildPlatformsAndCargo() {
      const { platformW, scale } = this.m;
      const plateH = 18 * scale;
      this.leftPlatformContainer.removeAll(true);
      this.rightPlatformContainer.removeAll(true);
      const makeDeck = (container, label, accent) => {
        const g = this.add.graphics();
        g.fillStyle(1452864, 1);
        g.lineStyle(2.5 * scale, 594719, 1);
        g.fillRoundedRect(-platformW / 2, 0, platformW, plateH, 5 * scale);
        g.strokeRoundedRect(-platformW / 2, 0, platformW, plateH, 5 * scale);
        g.fillStyle(accent, 1);
        g.fillRect(-platformW / 2 + 6 * scale, 2 * scale, platformW - 12 * scale, 4 * scale);
        container.add(g);
        const txt = this.add.text(0, plateH + 4 * scale, label, {
          fontFamily: "Chakra Petch",
          fontSize: `${Math.max(10, Math.round(12 * scale))}px`,
          fontStyle: "bold",
          color: "#cbd5e1",
          stroke: "#09131f",
          strokeThickness: 3
        }).setOrigin(0.5, 0);
        container.add(txt);
      };
      makeDeck(this.leftPlatformContainer, "LEFT SIDE", 2282478);
      makeDeck(this.rightPlatformContainer, "RIGHT SIDE", 16096779);
      this.rebuildCargoSprites();
      this.syncBeamAndPlatforms();
    }
    rebuildCargoSprites() {
      this.leftCargoContainer.removeAll(true);
      this.rightCargoContainer.removeAll(true);
      const eq = this.currentEq;
      if (!eq) return;
      const { scale, platformW } = this.m;
      const unitSize = Math.min(62 * scale, platformW * 0.25);
      if (eq.step === 2) {
        this.addMysteryCrate(this.leftCargoContainer, 0, -unitSize * 0.52, unitSize * 1.15, true);
      } else if (eq.form === "p_group_x_plus_q" && eq.p > 1) {
        const innerGap = 8 * scale;
        const boxW = unitSize * 2 + innerGap + 26 * scale;
        const boxH = unitSize + 28 * scale;
        const g = this.add.graphics();
        const layers = Math.min(eq.p - 1, 3);
        for (let i = layers; i >= 1; i--) {
          g.fillStyle(928322, 0.55);
          g.lineStyle(2 * scale, 2282478, 0.45);
          g.fillRoundedRect(
            -boxW / 2 + i * 6 * scale,
            -boxH - i * 5 * scale,
            boxW,
            boxH,
            8 * scale
          );
          g.strokeRoundedRect(
            -boxW / 2 + i * 6 * scale,
            -boxH - i * 5 * scale,
            boxW,
            boxH,
            8 * scale
          );
        }
        g.fillStyle(729656, 0.84);
        g.lineStyle(3.5 * scale, 2282478, 1);
        g.fillRoundedRect(-boxW / 2, -boxH, boxW, boxH, 8 * scale);
        g.strokeRoundedRect(-boxW / 2, -boxH, boxW, boxH, 8 * scale);
        g.lineStyle(3 * scale, 16498468, 0.9);
        g.lineBetween(-boxW / 2 + 4 * scale, -boxH + 4 * scale, -boxW / 2 + 16 * scale, -boxH + 4 * scale);
        g.lineBetween(boxW / 2 - 16 * scale, -boxH + 4 * scale, boxW / 2 - 4 * scale, -boxH + 4 * scale);
        this.leftCargoContainer.add(g);
        const badgeBg = this.add.graphics();
        const bw = 92 * scale;
        const bh = 22 * scale;
        badgeBg.fillStyle(561586, 1);
        badgeBg.lineStyle(2 * scale, 14744063, 1);
        badgeBg.fillRoundedRect(-bw / 2, -boxH - bh * 0.65, bw, bh, 6 * scale);
        badgeBg.strokeRoundedRect(-bw / 2, -boxH - bh * 0.65, bw, bh, 6 * scale);
        this.leftCargoContainer.add(badgeBg);
        const badgeTxt = this.add.text(0, -boxH - bh * 0.15, `${eq.p}\xD7 GROUP`, {
          fontFamily: "Space Mono",
          fontSize: `${Math.max(11, Math.round(13 * scale))}px`,
          fontStyle: "bold",
          color: "#ffffff"
        }).setOrigin(0.5, 0.5);
        this.leftCargoContainer.add(badgeTxt);
        const leftItemX = -(unitSize * 0.5 + innerGap * 0.5);
        const rightItemX = unitSize * 0.5 + innerGap * 0.5;
        const itemY = -unitSize * 0.5 - 10 * scale;
        this.addMysteryCrate(this.leftCargoContainer, leftItemX, itemY, unitSize, false);
        this.addBallastCrate(
          this.leftCargoContainer,
          rightItemX,
          itemY,
          unitSize,
          eq.q,
          eq.encryptedSign && !eq.signRevealed
        );
      } else {
        const hasBallast = eq.q !== 0;
        const xCount = eq.p;
        const crateSize = xCount >= 4 ? unitSize * 0.84 : unitSize;
        const xGroupW = xCount <= 3 ? xCount * (crateSize * 0.92) : 2 * crateSize;
        const gap = hasBallast ? 16 * scale : 0;
        const ballastW = hasBallast ? unitSize : 0;
        const totalW = xGroupW + gap + ballastW;
        const startX = -totalW / 2;
        if (xCount <= 3) {
          for (let i = 0; i < xCount; i++) {
            const cx = startX + crateSize * 0.46 + i * (crateSize * 0.92);
            this.addMysteryCrate(this.leftCargoContainer, cx, -crateSize * 0.5, crateSize, false);
          }
        } else {
          for (let i = 0; i < xCount; i++) {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const cx = startX + crateSize * 0.5 + col * (crateSize * 0.95);
            const cy = -crateSize * 0.5 - row * (crateSize * 0.92);
            this.addMysteryCrate(this.leftCargoContainer, cx, cy, crateSize, false);
          }
        }
        if (hasBallast) {
          const bx = startX + xGroupW + gap + ballastW * 0.5;
          this.addBallastCrate(
            this.leftCargoContainer,
            bx,
            -unitSize * 0.5,
            unitSize,
            eq.q,
            eq.encryptedSign && !eq.signRevealed
          );
        }
      }
      const isNeg = eq.r < 0;
      const key = isNeg ? "ballast_neg" : "ballast_pos";
      const stackCount = Math.min(3, Math.max(1, Math.ceil(Math.abs(eq.r) / 15)));
      const rSize = unitSize * 1.06;
      for (let i = 0; i < stackCount; i++) {
        const offset = (i - (stackCount - 1) / 2) * (rSize * 0.55);
        const sprite = this.add.image(offset, -rSize * 0.5, key).setDisplaySize(rSize, rSize);
        this.rightCargoContainer.add(sprite);
      }
      const plateW = Math.max(76 * scale, rSize * 1.15);
      const plateH = 34 * scale;
      const plateGfx = this.add.graphics();
      plateGfx.fillStyle(727337, 0.92);
      plateGfx.lineStyle(2.5 * scale, isNeg ? 3003583 : 16498468, 1);
      plateGfx.fillRoundedRect(-plateW / 2, -rSize * 0.5 - plateH / 2, plateW, plateH, 7 * scale);
      plateGfx.strokeRoundedRect(-plateW / 2, -rSize * 0.5 - plateH / 2, plateW, plateH, 7 * scale);
      this.rightCargoContainer.add(plateGfx);
      const rTxt = this.add.text(0, -rSize * 0.5, String(eq.r), {
        fontFamily: "Space Mono",
        fontSize: `${Math.max(15, Math.round(21 * scale))}px`,
        fontStyle: "bold",
        color: isNeg ? "#99f6e4" : "#fef3c7"
      }).setOrigin(0.5, 0.5);
      this.rightCargoContainer.add(rTxt);
    }
    addMysteryCrate(container, x, y, size, glow) {
      const sprite = this.add.image(x, y, "mystery_crate").setDisplaySize(size, size);
      container.add(sprite);
      const badge = this.add.text(x, y, "x", {
        fontFamily: "Space Mono",
        fontSize: `${Math.max(16, Math.round(size * 0.44))}px`,
        fontStyle: "bold",
        color: glow ? "#fde047" : "#e0f9ff",
        stroke: "#081b2e",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5);
      container.add(badge);
    }
    addBallastCrate(container, x, y, size, q, encrypted) {
      const isNeg = q < 0;
      const key = isNeg ? "ballast_neg" : "ballast_pos";
      const sprite = this.add.image(x, y, key).setDisplaySize(size, size);
      container.add(sprite);
      const sign = encrypted ? isNeg ? "\u2212" : "+" : isNeg ? "\u2212" : "+";
      const label = `${sign}${Math.abs(q)}`;
      const pillW = size * 0.82;
      const pillH = size * 0.42;
      const bg = this.add.graphics();
      bg.fillStyle(727337, 0.88);
      bg.lineStyle(2, isNeg ? 3003583 : 16498468, 1);
      bg.fillRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, 5);
      bg.strokeRoundedRect(x - pillW / 2, y - pillH / 2, pillW, pillH, 5);
      container.add(bg);
      const txt = this.add.text(x, y, label, {
        fontFamily: "Space Mono",
        fontSize: `${Math.max(13, Math.round(size * 0.3))}px`,
        fontStyle: "bold",
        color: isNeg ? "#99f6e4" : "#fef3c7"
      }).setOrigin(0.5, 0.5);
      container.add(txt);
    }
    syncBeamAndPlatforms() {
      const { fulcrumX, fulcrumY, beamHalfLen, gantryY, scale } = this.m;
      const rad = import_phaser.default.Math.DegToRad(this.beamAngle);
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const leftEndX = fulcrumX - beamHalfLen * cos;
      const leftEndY = fulcrumY - beamHalfLen * sin;
      const rightEndX = fulcrumX + beamHalfLen * cos;
      const rightEndY = fulcrumY + beamHalfLen * sin;
      const centers = this.getPlatformCenters();
      this.beamGfx.clear();
      this.beamGfx.lineStyle(3 * scale, 9741240, 0.95);
      this.beamGfx.lineBetween(leftEndX, leftEndY, centers.leftX - 42 * scale, centers.leftY + 2);
      this.beamGfx.lineBetween(leftEndX, leftEndY, centers.leftX + 42 * scale, centers.leftY + 2);
      this.beamGfx.lineBetween(rightEndX, rightEndY, centers.rightX - 42 * scale, centers.rightY + 2);
      this.beamGfx.lineBetween(rightEndX, rightEndY, centers.rightX + 42 * scale, centers.rightY + 2);
      this.beamGfx.lineStyle(12 * scale, 727337, 1);
      this.beamGfx.lineBetween(leftEndX, leftEndY, rightEndX, rightEndY);
      this.beamGfx.lineStyle(7 * scale, this.currentEq?.tilted ? 15680580 : 16096779, 1);
      this.beamGfx.lineBetween(leftEndX, leftEndY, rightEndX, rightEndY);
      this.beamGfx.fillStyle(1979725, 1);
      this.beamGfx.lineStyle(3 * scale, 727337, 1);
      this.beamGfx.fillCircle(fulcrumX, fulcrumY, 16 * scale);
      this.beamGfx.strokeCircle(fulcrumX, fulcrumY, 16 * scale);
      const ledColor = this.currentEq?.tilted ? 15680580 : this.currentEq?.step === 2 ? 1096065 : 2282478;
      this.beamGfx.fillStyle(ledColor, 1);
      this.beamGfx.fillCircle(fulcrumX, fulcrumY, 7 * scale);
      this.leftPlatformContainer.setPosition(centers.leftX, centers.leftY);
      this.rightPlatformContainer.setPosition(centers.rightX, centers.rightY);
      this.leftCargoContainer.setPosition(centers.leftX, centers.leftY);
      this.rightCargoContainer.setPosition(centers.rightX, centers.rightY);
      this.cableGfx.clear();
      const hookY = gantryY + 52 * scale + this.craneCableDrop;
      this.cableGfx.lineStyle(2.5 * scale, 14412542, 0.7);
      this.cableGfx.lineBetween(this.craneTrolleyX - 18 * scale, gantryY + 18 * scale, this.craneTrolleyX - 18 * scale, hookY);
      this.cableGfx.lineBetween(this.craneTrolleyX + 18 * scale, gantryY + 18 * scale, this.craneTrolleyX + 18 * scale, hookY);
    }
    startGame() {
      this.audio.unlockAndStartBgm();
      this.audio.playSfx("click");
      this.screen = "playing";
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.solvedCount = 0;
      this.shipIndex = 0;
      this.eqIndex = 0;
      this.bothSides = true;
      this.inputLocked = false;
      this.lockedCratesCount = 0;
      this.beamAngle = 0;
      this.targetBeamAngle = 0;
      this.ui.showPlaying();
      this.ui.updateMode(this.bothSides);
      this.rebuildDockBay();
      this.startShipWave(0);
    }
    startShipWave(index) {
      this.shipIndex = index;
      this.eqIndex = 0;
      const wave = SHIP_WAVES[index];
      this.waveEquations = buildWaveEquations(wave);
      this.timerSec = wave.timeLimitSec ?? null;
      this.shipSprite.setTexture(wave.spriteKey);
      this.shipOffsetX = -this.m.w * 0.45;
      this.tweens.add({
        targets: this,
        shipOffsetX: 0,
        duration: 1200,
        ease: "Cubic.easeOut"
      });
      this.audio.playSfx("ship_horn", 0.75);
      this.ui.showShipArrival(wave);
      this.time.delayedCall(1500, () => {
        this.ui.hideShipArrival();
      });
      this.loadEquation(0);
    }
    loadEquation(index) {
      this.eqIndex = index;
      this.currentEq = this.waveEquations[index];
      this.targetBeamAngle = 0;
      this.inputLocked = false;
      this.craneTargetX = this.m.fulcrumX;
      this.rebuildCargoSprites();
      this.syncUi();
    }
    syncUi() {
      const wave = SHIP_WAVES[this.shipIndex];
      this.ui.updateHud({
        shipIndex: this.shipIndex,
        shipTotal: SHIP_WAVES.length,
        wave,
        eqIndex: this.eqIndex,
        score: this.score,
        streak: this.streak,
        timerSec: this.timerSec
      });
      this.ui.updateEquation(this.currentEq, this.inputLocked);
    }
    toggleMode() {
      this.audio.playSfx("click");
      this.bothSides = !this.bothSides;
      this.ui.updateMode(this.bothSides);
      if (!this.bothSides) {
        this.ui.showFeedback("Warning: LEFT ONLY mode active \u2014 applying ops will tilt the dock!", "warn");
      } else {
        this.ui.showFeedback("BOTH SIDES mode active \u2014 balanced operations.", "ok");
      }
    }
    quickReset() {
      if (this.screen !== "playing" || this.inputLocked) return;
      this.audio.playSfx("reset");
      this.ui.hideShipArrival();
      this.currentEq = resetEquationState(this.currentEq);
      this.bothSides = true;
      this.targetBeamAngle = 0;
      this.craneTargetX = this.m.fulcrumX;
      this.ui.updateMode(true);
      this.rebuildCargoSprites();
      this.syncUi();
      this.ui.showFeedback("Quick Balance Reset! Platforms snapped level \u2014 zero penalty.", "ok");
    }
    handleOperation(action) {
      if (this.screen !== "playing" || this.inputLocked) return false;
      this.audio.unlockAndStartBgm();
      this.ui.hideShipArrival();
      const result = applyOperation(this.currentEq, action, this.bothSides);
      this.currentEq = result.nextState;
      if (!result.ok) {
        this.streak = 0;
        this.targetBeamAngle = result.tiltDir * 14;
        this.audio.playSfx("tilt_buzz", 0.8);
        this.cameras.main.shake(140, 45e-4);
        this.spawnSparks(this.m.fulcrumX, this.m.fulcrumY, 15680580, 10);
        this.ui.showFeedback(result.message, "warn");
        this.syncUi();
        return false;
      }
      this.targetBeamAngle = 0;
      this.audio.playSfx("crane_hum", 0.65);
      this.audio.playSfx("balance_chime", 0.8);
      const centers = this.getPlatformCenters();
      this.spawnFloatingLabel(centers.leftX, centers.leftY - 88 * this.m.scale, action.label, "#22d3ee");
      this.spawnFloatingLabel(centers.rightX, centers.rightY - 88 * this.m.scale, action.label, "#fbbf24");
      this.spawnSparks(centers.leftX, centers.leftY - 40 * this.m.scale, 2282478, 8);
      this.spawnSparks(centers.rightX, centers.rightY - 40 * this.m.scale, 16498468, 8);
      this.craneTargetX = centers.leftX;
      this.time.delayedCall(220, () => {
        if (this.screen === "playing") {
          this.craneTargetX = centers.rightX;
        }
      });
      this.rebuildCargoSprites();
      this.ui.showFeedback(result.message, "ok");
      if (result.solved) {
        this.onEquationSolved();
      } else {
        this.syncUi();
      }
      return true;
    }
    onEquationSolved() {
      this.inputLocked = true;
      this.solvedCount++;
      this.streak++;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      const basePts = 100;
      const cleanBonus = this.currentEq.cleanSolve ? 50 : 0;
      const streakBonus = Math.min(this.streak - 1, 5) * 25;
      const speedBonus = this.timerSec !== null ? Math.round(this.timerSec * 2) : 0;
      const earned = basePts + cleanBonus + streakBonus + speedBonus;
      this.score += earned;
      this.syncUi();
      this.animateCargoDrop(earned);
    }
    animateCargoDrop(earned) {
      const centers = this.getPlatformCenters();
      const { bayX, bayY, scale } = this.m;
      const flyingCrate = this.add.image(centers.leftX, centers.leftY - 36 * scale, "mystery_crate").setDisplaySize(54 * scale, 54 * scale).setDepth(14);
      this.craneTargetX = centers.leftX;
      this.audio.playSfx("clank", 0.75);
      this.tweens.add({
        targets: flyingCrate,
        y: this.m.gantryY + 72 * scale,
        duration: 280,
        ease: "Quad.easeOut",
        onComplete: () => {
          this.craneTargetX = bayX;
          this.tweens.add({
            targets: flyingCrate,
            x: bayX,
            duration: 420,
            ease: "Cubic.easeInOut",
            onComplete: () => {
              this.tweens.add({
                targets: flyingCrate,
                y: bayY - 24 * scale,
                scaleX: flyingCrate.scaleX * 0.65,
                scaleY: flyingCrate.scaleY * 0.65,
                duration: 240,
                ease: "Bounce.easeOut",
                onComplete: () => {
                  flyingCrate.destroy();
                  this.lockedCratesCount++;
                  this.rebuildDockBay();
                  this.audio.playSfx("cargo_lock", 0.85);
                  this.spawnSparks(bayX, bayY - 20 * scale, 16498468, 16);
                  this.spawnFloatingLabel(bayX, bayY - 62 * scale, `+${earned}`, "#fde047");
                  this.time.delayedCall(520, () => {
                    if (this.screen === "playing") {
                      this.advanceAfterSolve();
                    }
                  });
                }
              });
            }
          });
        }
      });
    }
    advanceAfterSolve() {
      const wave = SHIP_WAVES[this.shipIndex];
      if (this.eqIndex + 1 < wave.equationsCount) {
        this.loadEquation(this.eqIndex + 1);
        return;
      }
      if (this.shipIndex + 1 < SHIP_WAVES.length) {
        this.tweens.add({
          targets: this,
          shipOffsetX: this.m.w * 0.9,
          duration: 750,
          ease: "Cubic.easeIn",
          onComplete: () => {
            if (this.screen === "playing") {
              this.startShipWave(this.shipIndex + 1);
            }
          }
        });
      } else {
        this.finishGame(true);
      }
    }
    finishGame(won) {
      this.screen = "gameover";
      this.inputLocked = true;
      this.ui.showSummary({
        won,
        score: this.score,
        solved: this.solvedCount,
        total: this.totalEquations,
        bestStreak: this.bestStreak
      });
    }
    spawnFloatingLabel(x, y, text, color) {
      const lbl = this.add.text(x, y, text, {
        fontFamily: "Space Mono",
        fontSize: `${Math.max(16, Math.round(22 * this.m.scale))}px`,
        fontStyle: "bold",
        color,
        stroke: "#081524",
        strokeThickness: 5
      }).setOrigin(0.5, 0.5);
      this.fxContainer.add(lbl);
      this.tweens.add({
        targets: lbl,
        y: y - 44 * this.m.scale,
        alpha: 0,
        duration: 950,
        ease: "Cubic.easeOut",
        onComplete: () => lbl.destroy()
      });
    }
    spawnSparks(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const dot = this.add.circle(x, y, 3.5 * this.m.scale, color);
        this.fxContainer.add(dot);
        const angle = Math.random() * Math.PI * 2;
        const dist = (24 + Math.random() * 44) * this.m.scale;
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist,
          alpha: 0,
          scale: 0.2,
          duration: 420 + Math.random() * 240,
          ease: "Cubic.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    stepSimulation(dtSec) {
      this.elapsedSec += dtSec;
      const bobY = Math.sin(this.elapsedSec * 1.9) * 4 * this.m.scale;
      const bobRot = Math.sin(this.elapsedSec * 1.3) * 0.012;
      this.shipSprite.setPosition(
        this.m.w * 0.22 + this.shipOffsetX,
        this.m.waterY + 22 * this.m.scale + bobY
      );
      this.shipSprite.setRotation(bobRot);
      this.waterGfx.clear();
      this.waterGfx.fillStyle(14744063, 0.14);
      for (let i = 0; i < 6; i++) {
        const wy = this.m.waterY + (14 + i * 16) * this.m.scale;
        const wx = (this.elapsedSec * (18 + i * 4) + i * 220) % (this.m.w + 180) - 90;
        this.waterGfx.fillRoundedRect(wx, wy, (70 + i * 14) * this.m.scale, 3 * this.m.scale, 2);
      }
      const lerpRate = Math.min(1, dtSec * 8.5);
      this.beamAngle = import_phaser.default.Math.Linear(this.beamAngle, this.targetBeamAngle, lerpRate);
      this.craneTrolleyX = import_phaser.default.Math.Linear(this.craneTrolleyX, this.craneTargetX, Math.min(1, dtSec * 6.5));
      this.craneSprite.setPosition(this.craneTrolleyX, this.m.gantryY - 6 * this.m.scale);
      this.syncBeamAndPlatforms();
      if (this.screen === "playing" && !this.inputLocked && this.timerSec !== null) {
        this.timerSec = Math.max(0, this.timerSec - dtSec);
        this.ui.updateHud({
          shipIndex: this.shipIndex,
          shipTotal: SHIP_WAVES.length,
          wave: SHIP_WAVES[this.shipIndex],
          eqIndex: this.eqIndex,
          score: this.score,
          streak: this.streak,
          timerSec: this.timerSec
        });
        if (this.timerSec <= 0) {
          this.audio.playSfx("tilt_buzz", 0.9);
          this.finishGame(false);
        }
      }
    }
    update(_time, delta) {
      const dtSec = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dtSec);
    }
    applyOpFromApi(kind, value, bothSides) {
      if (typeof bothSides === "boolean") {
        this.bothSides = bothSides;
        this.ui.updateMode(this.bothSides);
      }
      const labelMap = {
        add: `+ ${value}`,
        sub: `\u2212 ${value}`,
        div: `\xF7 ${value}`,
        mul: `\xD7 ${value}`
      };
      return this.handleOperation({
        kind,
        value,
        label: labelMap[kind],
        category: kind === "add" || kind === "sub" ? "ballast" : "factor"
      });
    }
    getPublicState() {
      const wave = SHIP_WAVES[this.shipIndex] ?? SHIP_WAVES[0];
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        streak: this.streak,
        bestStreak: this.bestStreak,
        solvedCount: this.solvedCount,
        totalEquations: this.totalEquations,
        shipIndex: this.shipIndex,
        shipType: wave.id,
        equationIndex: this.eqIndex,
        equationText: this.currentEq ? formatEquation(this.currentEq) : "",
        equationStep: this.currentEq ? this.currentEq.step : 0,
        tilted: this.currentEq ? this.currentEq.tilted : false,
        bothSides: this.bothSides,
        timerSec: this.timerSec,
        player: {
          x: Math.round(this.craneTrolleyX),
          y: Math.round(this.m?.gantryY ?? 0),
          state: this.inputLocked ? "dropping" : this.currentEq?.tilted ? "tilted" : "ready"
        }
      };
    }
  };

  // src/main.ts
  async function boot() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const harborScene = new HarborScene();
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b1929",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [harborScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    window.game = {
      get state() {
        return harborScene.getPublicState();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          harborScene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("HarborScene");
      },
      resume() {
        game.scene.resume("HarborScene");
      },
      startGame() {
        harborScene.startGame();
      },
      applyOp(kind, value, bothSides) {
        return harborScene.applyOpFromApi(kind, value, bothSides);
      },
      quickReset() {
        harborScene.quickReset();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLUY4WERvNS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uL3NyYy9zY2VuZXMvSGFyYm9yU2NlbmUudHMiLCAiLi4vc3JjL2VxdWF0aW9ucy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy91aS50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBIYXJib3JTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0hhcmJvclNjZW5lJztcbmltcG9ydCB7IE9wZXJhdGlvbktpbmQgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBoYXJib3JTY2VuZSA9IG5ldyBIYXJib3JTY2VuZSgpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjE5MjknLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgYXV0b0NlbnRlcjogUGhhc2VyLlNjYWxlLk5PX0NFTlRFUixcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NlbmU6IFtoYXJib3JTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIFdlYkdMIGNvbnRleHQgbG9zcyBzYWZldHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIGdldCBzdGF0ZSgpIHtcbiAgICAgIHJldHVybiBoYXJib3JTY2VuZS5nZXRQdWJsaWNTdGF0ZSgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgaGFyYm9yU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdIYXJib3JTY2VuZScpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0hhcmJvclNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBoYXJib3JTY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIGFwcGx5T3Aoa2luZDogT3BlcmF0aW9uS2luZCwgdmFsdWU6IG51bWJlciwgYm90aFNpZGVzPzogYm9vbGVhbikge1xuICAgICAgcmV0dXJuIGhhcmJvclNjZW5lLmFwcGx5T3BGcm9tQXBpKGtpbmQsIHZhbHVlLCBib3RoU2lkZXMpO1xuICAgIH0sXG4gICAgcXVpY2tSZXNldCgpIHtcbiAgICAgIGhhcmJvclNjZW5lLnF1aWNrUmVzZXQoKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3QoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQge1xuICBFcXVhdGlvblN0YXRlLFxuICBHYW1lUHVibGljU3RhdGUsXG4gIE9wZXJhdGlvbkFjdGlvbixcbiAgT3BlcmF0aW9uS2luZCxcbiAgU2NyZWVuTW9kZSxcbiAgU2hpcFdhdmVDb25maWcsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIFNISVBfV0FWRVMsXG4gIGFwcGx5T3BlcmF0aW9uLFxuICBidWlsZFdhdmVFcXVhdGlvbnMsXG4gIGZvcm1hdEVxdWF0aW9uLFxuICByZXNldEVxdWF0aW9uU3RhdGUsXG59IGZyb20gJy4uL2VxdWF0aW9ucyc7XG5pbXBvcnQgeyBIYXJib3JBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IEhhcmJvclVJIH0gZnJvbSAnLi4vdWknO1xuXG5pbnRlcmZhY2UgTGF5b3V0TWV0cmljcyB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICBzY2FsZTogbnVtYmVyO1xuICB3YXRlclk6IG51bWJlcjtcbiAgcXVheVk6IG51bWJlcjtcbiAgZ2FudHJ5WTogbnVtYmVyO1xuICBmdWxjcnVtWDogbnVtYmVyO1xuICBmdWxjcnVtWTogbnVtYmVyO1xuICBiZWFtSGFsZkxlbjogbnVtYmVyO1xuICBoYW5nZXJMZW46IG51bWJlcjtcbiAgcGxhdGZvcm1XOiBudW1iZXI7XG4gIGJheVg6IG51bWJlcjtcbiAgYmF5WTogbnVtYmVyO1xufVxuXG5leHBvcnQgY2xhc3MgSGFyYm9yU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGF1ZGlvITogSGFyYm9yQXVkaW87XG4gIHByaXZhdGUgdWkhOiBIYXJib3JVSTtcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5Nb2RlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBzb2x2ZWRDb3VudCA9IDA7XG4gIHByaXZhdGUgdG90YWxFcXVhdGlvbnMgPSBTSElQX1dBVkVTLnJlZHVjZSgoYWNjLCB3KSA9PiBhY2MgKyB3LmVxdWF0aW9uc0NvdW50LCAwKTtcbiAgcHJpdmF0ZSBzaGlwSW5kZXggPSAwO1xuICBwcml2YXRlIGVxSW5kZXggPSAwO1xuICBwcml2YXRlIHdhdmVFcXVhdGlvbnM6IEVxdWF0aW9uU3RhdGVbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRFcSE6IEVxdWF0aW9uU3RhdGU7XG4gIHByaXZhdGUgYm90aFNpZGVzID0gdHJ1ZTtcbiAgcHJpdmF0ZSB0aW1lclNlYzogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgaW5wdXRMb2NrZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBlbGFwc2VkU2VjID0gMDtcblxuICAvLyBMYXlvdXRcbiAgcHJpdmF0ZSBtITogTGF5b3V0TWV0cmljcztcblxuICAvLyBWaXN1YWwgbGF5ZXJzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB3YXRlckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzaGlwU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHF1YXlHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZG9ja0JheUNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgZ2FudHJ5UmFpbEdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBjcmFuZVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjYWJsZUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmdWxjcnVtR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJlYW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgbGVmdFBsYXRmb3JtQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSByaWdodFBsYXRmb3JtQ29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBsZWZ0Q2FyZ29Db250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIHJpZ2h0Q2FyZ29Db250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGZ4Q29udGFpbmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcblxuICAvLyBBbmltYXRlZCBwaHlzaWNzL2NyYW5lIHBhcmFtc1xuICBwcml2YXRlIGJlYW1BbmdsZSA9IDA7XG4gIHByaXZhdGUgdGFyZ2V0QmVhbUFuZ2xlID0gMDtcbiAgcHJpdmF0ZSBjcmFuZVRyb2xsZXlYID0gMDtcbiAgcHJpdmF0ZSBjcmFuZVRhcmdldFggPSAwO1xuICBwcml2YXRlIGNyYW5lQ2FibGVEcm9wID0gMDtcbiAgcHJpdmF0ZSBzaGlwT2Zmc2V0WCA9IDA7XG4gIHByaXZhdGUgbG9ja2VkQ3JhdGVzQ291bnQgPSAwO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnSGFyYm9yU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmJlc3RTdHJlYWsgPSAwO1xuICAgIHRoaXMuc29sdmVkQ291bnQgPSAwO1xuICAgIHRoaXMuc2hpcEluZGV4ID0gMDtcbiAgICB0aGlzLmVxSW5kZXggPSAwO1xuICAgIHRoaXMuYm90aFNpZGVzID0gdHJ1ZTtcbiAgICB0aGlzLnRpbWVyU2VjID0gbnVsbDtcbiAgICB0aGlzLmlucHV0TG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5iZWFtQW5nbGUgPSAwO1xuICAgIHRoaXMudGFyZ2V0QmVhbUFuZ2xlID0gMDtcbiAgICB0aGlzLmxvY2tlZENyYXRlc0NvdW50ID0gMDtcbiAgICB0aGlzLmVsYXBzZWRTZWMgPSAwO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdoYXJib3JfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL2hhcmJvcl9iZy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dhbnRyeV9jcmFuZScsICdhc3NldHMvc3ByaXRlcy9nYW50cnlfY3JhbmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdteXN0ZXJ5X2NyYXRlJywgJ2Fzc2V0cy9zcHJpdGVzL215c3RlcnlfY3JhdGUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWxsYXN0X3BvcycsICdhc3NldHMvc3ByaXRlcy9iYWxsYXN0X3Bvcy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhbGxhc3RfbmVnJywgJ2Fzc2V0cy9zcHJpdGVzL2JhbGxhc3RfbmVnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hpcF9idWxrJywgJ2Fzc2V0cy9zcHJpdGVzL3NoaXBfYnVsay5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoaXBfc3BlZWQnLCAnYXNzZXRzL3Nwcml0ZXMvc2hpcF9zcGVlZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3NoaXBfbXlzdGVyeScsICdhc3NldHMvc3ByaXRlcy9zaGlwX215c3RlcnkucG5nJyk7XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBuZXcgSGFyYm9yQXVkaW8oKTtcbiAgICB2b2lkIHRoaXMuYXVkaW8ucHJlbG9hZCgpO1xuXG4gICAgLy8gQnVpbGQgdmlzdWFsIHNjZW5lIGxheWVycyBib3R0b20gdG8gdG9wXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2hhcmJvcl9iZycpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG4gICAgdGhpcy53YXRlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG5cbiAgICB0aGlzLnNoaXBTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzaGlwX2J1bGsnKVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuODUpXG4gICAgICAuc2V0RGVwdGgoMik7XG5cbiAgICB0aGlzLnF1YXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDMpO1xuICAgIHRoaXMuZG9ja0JheUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg0KTtcblxuICAgIHRoaXMuZ2FudHJ5UmFpbEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNSk7XG4gICAgdGhpcy5jYWJsZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5jcmFuZVNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMCwgMCwgJ2dhbnRyeV9jcmFuZScpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC4xNSlcbiAgICAgIC5zZXREZXB0aCg3KTtcblxuICAgIHRoaXMuZnVsY3J1bUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5iZWFtR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg5KTtcblxuICAgIHRoaXMubGVmdFBsYXRmb3JtQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEwKTtcbiAgICB0aGlzLnJpZ2h0UGxhdGZvcm1Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMubGVmdENhcmdvQ29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDExKTtcbiAgICB0aGlzLnJpZ2h0Q2FyZ29Db250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTEpO1xuICAgIHRoaXMuZnhDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTUpO1xuXG4gICAgLy8gUHJlcGFyZSBpbml0aWFsIHByZXZpZXcgZXF1YXRpb24gZm9yIGxpdmUgdGl0bGUgYmFja2dyb3VuZFxuICAgIHRoaXMud2F2ZUVxdWF0aW9ucyA9IGJ1aWxkV2F2ZUVxdWF0aW9ucyhTSElQX1dBVkVTWzBdKTtcbiAgICB0aGlzLmN1cnJlbnRFcSA9IHRoaXMud2F2ZUVxdWF0aW9uc1swXTtcblxuICAgIHRoaXMudWkgPSBuZXcgSGFyYm9yVUkoe1xuICAgICAgb25TdGFydDogKCkgPT4gdGhpcy5zdGFydEdhbWUoKSxcbiAgICAgIG9uUGxheUFnYWluOiAoKSA9PiB0aGlzLnN0YXJ0R2FtZSgpLFxuICAgICAgb25TZWxlY3RPcDogKG9wKSA9PiB0aGlzLmhhbmRsZU9wZXJhdGlvbihvcCksXG4gICAgICBvblF1aWNrUmVzZXQ6ICgpID0+IHRoaXMucXVpY2tSZXNldCgpLFxuICAgICAgb25Ub2dnbGVNb2RlOiAoKSA9PiB0aGlzLnRvZ2dsZU1vZGUoKSxcbiAgICAgIG9uVG9nZ2xlTXV0ZTogKCkgPT4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCksXG4gICAgfSk7XG4gICAgdGhpcy51aS5zZXRNdXRlZEljb24odGhpcy5hdWRpby5pc011dGVkKCkpO1xuXG4gICAgLy8gQ29tcHV0ZSBpbml0aWFsIGxheW91dFxuICAgIHRoaXMuYXBwbHlMYXlvdXQodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuY3JhbmVUcm9sbGV5WCA9IHRoaXMubS5mdWxjcnVtWDtcbiAgICB0aGlzLmNyYW5lVGFyZ2V0WCA9IHRoaXMubS5mdWxjcnVtWDtcbiAgICB0aGlzLnJlYnVpbGRQbGF0Zm9ybXNBbmRDYXJnbygpO1xuXG4gICAgLy8gU3Vic2NyaWJlIHRvIHJlc3BvbnNpdmUgcmVzaXplIHdpdGggY2xlYW51cFxuICAgIGNvbnN0IG9uUmVzaXplID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmFwcGx5TGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgICAgdGhpcy5yZWJ1aWxkUGxhdGZvcm1zQW5kQ2FyZ28oKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIG9uUmVzaXplKTtcbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCBvblJlc2l6ZSk7XG4gICAgICB0aGlzLnVpLmRlc3Ryb3koKTtcbiAgICAgIHRoaXMuYXVkaW8uZGlzcG9zZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy51aS5zaG93VGl0bGUoKTtcbiAgICB0aGlzLnVpLnNldFJlYWR5KCk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5TGF5b3V0KHc6IG51bWJlciwgaDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc2FmZVcgPSBNYXRoLm1heCgzMjAsIHcpO1xuICAgIGNvbnN0IHNhZmVIID0gTWF0aC5tYXgoMzIwLCBoKTtcbiAgICBjb25zdCBpc1Nob3J0ID0gc2FmZUggPCA0ODA7XG5cbiAgICAvLyBVbmlmb3JtIHNjYWxlIGZhY3RvciB0dW5lZCBmb3IgMTI4MHg3MjAgZGVza3RvcCAmIDg0NHgzOTAgbW9iaWxlIGxhbmRzY2FwZVxuICAgIGNvbnN0IHNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5taW4oc2FmZVcgLyAxMTgwLCBzYWZlSCAvIDY2MCksIDAuNDgsIDEuMTUpO1xuXG4gICAgY29uc3Qgd2F0ZXJZID0gc2FmZUggKiAoaXNTaG9ydCA/IDAuNjUgOiAwLjY0KTtcbiAgICBjb25zdCBxdWF5WSA9IHNhZmVIICogKGlzU2hvcnQgPyAwLjc3IDogMC43OCk7XG4gICAgY29uc3QgZ2FudHJ5WSA9IHNhZmVIICogKGlzU2hvcnQgPyAwLjMxIDogMC4zMCk7XG4gICAgY29uc3QgZnVsY3J1bVggPSBzYWZlVyAqIDAuNDM7XG4gICAgY29uc3QgZnVsY3J1bVkgPSBxdWF5WSAtIChpc1Nob3J0ID8gODQgOiAxMDQpICogc2NhbGU7XG4gICAgY29uc3QgYmVhbUhhbGZMZW4gPSBNYXRoLm1pbihzYWZlVyAqIDAuMTk1LCAyMTUgKiBzY2FsZSk7XG4gICAgY29uc3QgaGFuZ2VyTGVuID0gKGlzU2hvcnQgPyA0OCA6IDYyKSAqIHNjYWxlO1xuICAgIGNvbnN0IHBsYXRmb3JtVyA9IE1hdGgubWluKHNhZmVXICogMC4zMCwgMjY1ICogc2NhbGUpO1xuICAgIGNvbnN0IGJheVggPSBNYXRoLm1heChcbiAgICAgIGZ1bGNydW1YICsgYmVhbUhhbGZMZW4gKyBwbGF0Zm9ybVcgKiAwLjUgKyA2OCAqIHNjYWxlLFxuICAgICAgc2FmZVcgLSA4OCAqIHNjYWxlXG4gICAgKTtcbiAgICBjb25zdCBiYXlZID0gcXVheVkgLSAxMiAqIHNjYWxlO1xuXG4gICAgdGhpcy5tID0ge1xuICAgICAgdzogc2FmZVcsXG4gICAgICBoOiBzYWZlSCxcbiAgICAgIHNjYWxlLFxuICAgICAgd2F0ZXJZLFxuICAgICAgcXVheVksXG4gICAgICBnYW50cnlZLFxuICAgICAgZnVsY3J1bVgsXG4gICAgICBmdWxjcnVtWSxcbiAgICAgIGJlYW1IYWxmTGVuLFxuICAgICAgaGFuZ2VyTGVuLFxuICAgICAgcGxhdGZvcm1XLFxuICAgICAgYmF5WCxcbiAgICAgIGJheVksXG4gICAgfTtcblxuICAgIC8vIFNjYWxlIGJhY2tncm91bmQgdG8gY292ZXIgdmlld3BvcnRcbiAgICBjb25zdCBiZ1NjYWxlWCA9IHNhZmVXIC8gMjA0ODtcbiAgICBjb25zdCBiZ1NjYWxlWSA9IHNhZmVIIC8gMTAyNDtcbiAgICBjb25zdCBiZ1NjYWxlID0gTWF0aC5tYXgoYmdTY2FsZVgsIGJnU2NhbGVZKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24oc2FmZVcgLyAyLCBzYWZlSCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gc2hpcCBvbiBoYXJib3Igd2F0ZXJcbiAgICBjb25zdCBzaGlwU2NhbGUgPSAwLjU4ICogc2NhbGU7XG4gICAgdGhpcy5zaGlwU3ByaXRlLnNldFNjYWxlKHNoaXBTY2FsZSk7XG4gICAgdGhpcy5zaGlwU3ByaXRlLnNldFBvc2l0aW9uKHNhZmVXICogMC4yMiArIHRoaXMuc2hpcE9mZnNldFgsIHdhdGVyWSArIDIyICogc2NhbGUpO1xuXG4gICAgLy8gUG9zaXRpb24gZ2FudHJ5IGNyYW5lXG4gICAgdGhpcy5jcmFuZVNwcml0ZS5zZXRTY2FsZSgwLjM0ICogc2NhbGUpO1xuICAgIHRoaXMuY3JhbmVUcm9sbGV5WCA9IFBoYXNlci5NYXRoLkNsYW1wKFxuICAgICAgdGhpcy5jcmFuZVRyb2xsZXlYIHx8IGZ1bGNydW1YLFxuICAgICAgZnVsY3J1bVggLSBiZWFtSGFsZkxlbiAtIDQwLFxuICAgICAgTWF0aC5tYXgoYmF5WCwgZnVsY3J1bVggKyBiZWFtSGFsZkxlbiArIDQwKVxuICAgICk7XG4gICAgdGhpcy5jcmFuZVNwcml0ZS5zZXRQb3NpdGlvbih0aGlzLmNyYW5lVHJvbGxleVgsIGdhbnRyeVkgLSA2ICogc2NhbGUpO1xuXG4gICAgdGhpcy5kcmF3U3RhdGljSGFyYm9yU3RydWN0dXJlcygpO1xuICAgIHRoaXMucmVidWlsZERvY2tCYXkoKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd1N0YXRpY0hhcmJvclN0cnVjdHVyZXMoKTogdm9pZCB7XG4gICAgY29uc3QgeyB3LCBoLCBzY2FsZSwgcXVheVksIGdhbnRyeVksIGZ1bGNydW1YLCBmdWxjcnVtWSB9ID0gdGhpcy5tO1xuXG4gICAgLy8gQ29uY3JldGUgUXVheSAmIFNhZmV0eSBUcmltXG4gICAgdGhpcy5xdWF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5xdWF5R2Z4LmZpbGxTdHlsZSgweDFiMmIzZCwgMSk7XG4gICAgdGhpcy5xdWF5R2Z4LmZpbGxSZWN0KDAsIHF1YXlZLCB3LCBoIC0gcXVheVkpO1xuXG4gICAgLy8gUXVheSB0b3AgY29uY3JldGUgc2xhYlxuICAgIHRoaXMucXVheUdmeC5maWxsU3R5bGUoMHgzNjRkNjYsIDEpO1xuICAgIHRoaXMucXVheUdmeC5maWxsUmVjdCgwLCBxdWF5WSwgdywgMTYgKiBzY2FsZSk7XG5cbiAgICAvLyBIYXphcmQgc3RyaXBlIGJhbmQgYWxvbmcgcXVheSBlZGdlXG4gICAgdGhpcy5xdWF5R2Z4LmZpbGxTdHlsZSgweGY1OWUwYiwgMSk7XG4gICAgdGhpcy5xdWF5R2Z4LmZpbGxSZWN0KDAsIHF1YXlZICsgMTQgKiBzY2FsZSwgdywgNiAqIHNjYWxlKTtcbiAgICB0aGlzLnF1YXlHZnguZmlsbFN0eWxlKDB4MTExODI3LCAxKTtcbiAgICBjb25zdCBzdHJpcGVTdGVwID0gMjggKiBzY2FsZTtcbiAgICBmb3IgKGxldCB4ID0gMDsgeCA8IHcgKyBzdHJpcGVTdGVwOyB4ICs9IHN0cmlwZVN0ZXApIHtcbiAgICAgIHRoaXMucXVheUdmeC5maWxsUmVjdCh4LCBxdWF5WSArIDE0ICogc2NhbGUsIHN0cmlwZVN0ZXAgKiAwLjQ1LCA2ICogc2NhbGUpO1xuICAgIH1cblxuICAgIC8vIE92ZXJoZWFkIEdhbnRyeSBTdGVlbCBJLUJlYW0gUmFpbFxuICAgIHRoaXMuZ2FudHJ5UmFpbEdmeC5jbGVhcigpO1xuICAgIGNvbnN0IGJlYW1IID0gMTggKiBzY2FsZTtcbiAgICB0aGlzLmdhbnRyeVJhaWxHZnguZmlsbFN0eWxlKDB4MWUzMzQ4LCAxKTtcbiAgICB0aGlzLmdhbnRyeVJhaWxHZnguZmlsbFJlY3QoMCwgZ2FudHJ5WSAtIGJlYW1IICogMC41LCB3LCBiZWFtSCk7XG4gICAgdGhpcy5nYW50cnlSYWlsR2Z4LmZpbGxTdHlsZSgweGY1OWUwYiwgMSk7XG4gICAgdGhpcy5nYW50cnlSYWlsR2Z4LmZpbGxSZWN0KDAsIGdhbnRyeVkgLSBiZWFtSCAqIDAuNSwgdywgNCAqIHNjYWxlKTtcbiAgICB0aGlzLmdhbnRyeVJhaWxHZnguZmlsbFN0eWxlKDB4MGYxZjMwLCAxKTtcbiAgICB0aGlzLmdhbnRyeVJhaWxHZnguZmlsbFJlY3QoMCwgZ2FudHJ5WSArIGJlYW1IICogMC4zLCB3LCA0ICogc2NhbGUpO1xuXG4gICAgLy8gVHJ1c3MgZGlhZ29uYWwgc3RydXRzIGFsb25nIGdhbnRyeSByYWlsXG4gICAgdGhpcy5nYW50cnlSYWlsR2Z4LmxpbmVTdHlsZSgyICogc2NhbGUsIDB4M2I1YjdhLCAwLjc1KTtcbiAgICBjb25zdCB0cnVzc1cgPSAzNiAqIHNjYWxlO1xuICAgIGZvciAobGV0IHggPSAwOyB4IDwgdzsgeCArPSB0cnVzc1cpIHtcbiAgICAgIHRoaXMuZ2FudHJ5UmFpbEdmeC5saW5lQmV0d2Vlbih4LCBnYW50cnlZIC0gYmVhbUggKiAwLjMsIHggKyB0cnVzc1cgKiAwLjUsIGdhbnRyeVkgKyBiZWFtSCAqIDAuMyk7XG4gICAgICB0aGlzLmdhbnRyeVJhaWxHZngubGluZUJldHdlZW4oeCArIHRydXNzVyAqIDAuNSwgZ2FudHJ5WSArIGJlYW1IICogMC4zLCB4ICsgdHJ1c3NXLCBnYW50cnlZIC0gYmVhbUggKiAwLjMpO1xuICAgIH1cblxuICAgIC8vIENlbnRyYWwgRnVsY3J1bSBQZWRlc3RhbFxuICAgIHRoaXMuZnVsY3J1bUdmeC5jbGVhcigpO1xuICAgIGNvbnN0IGJhc2VXID0gNzYgKiBzY2FsZTtcbiAgICBjb25zdCB0b3BXID0gMzQgKiBzY2FsZTtcbiAgICB0aGlzLmZ1bGNydW1HZnguZmlsbFN0eWxlKDB4MWUzNTRkLCAxKTtcbiAgICB0aGlzLmZ1bGNydW1HZngubGluZVN0eWxlKDMgKiBzY2FsZSwgMHgwYjE5MjksIDEpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmZ1bGNydW1HZngubW92ZVRvKGZ1bGNydW1YIC0gYmFzZVcgLyAyLCBxdWF5WSArIDIpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5saW5lVG8oZnVsY3J1bVggLSB0b3BXIC8gMiwgZnVsY3J1bVkpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5saW5lVG8oZnVsY3J1bVggKyB0b3BXIC8gMiwgZnVsY3J1bVkpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5saW5lVG8oZnVsY3J1bVggKyBiYXNlVyAvIDIsIHF1YXlZICsgMik7XG4gICAgdGhpcy5mdWxjcnVtR2Z4LmNsb3NlUGF0aCgpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5maWxsUGF0aCgpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyBGdWxjcnVtIGNyb3NzLWJyYWNpbmdcbiAgICB0aGlzLmZ1bGNydW1HZngubGluZVN0eWxlKDIuNSAqIHNjYWxlLCAweDY0ODhhYiwgMC43KTtcbiAgICB0aGlzLmZ1bGNydW1HZngubGluZUJldHdlZW4oZnVsY3J1bVggLSBiYXNlVyAqIDAuMzYsIHF1YXlZIC0gOCAqIHNjYWxlLCBmdWxjcnVtWCArIHRvcFcgKiAwLjM1LCBmdWxjcnVtWSArIDEyICogc2NhbGUpO1xuICAgIHRoaXMuZnVsY3J1bUdmeC5saW5lQmV0d2VlbihmdWxjcnVtWCArIGJhc2VXICogMC4zNiwgcXVheVkgLSA4ICogc2NhbGUsIGZ1bGNydW1YIC0gdG9wVyAqIDAuMzUsIGZ1bGNydW1ZICsgMTIgKiBzY2FsZSk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGREb2NrQmF5KCk6IHZvaWQge1xuICAgIHRoaXMuZG9ja0JheUNvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG4gICAgY29uc3QgeyBiYXlYLCBiYXlZLCBzY2FsZSB9ID0gdGhpcy5tO1xuXG4gICAgLy8gRG9ja3lhcmQgQ2FyZ28gQmF5IHBhZFxuICAgIGNvbnN0IHBhZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgY29uc3QgcGFkVyA9IDExMiAqIHNjYWxlO1xuICAgIGNvbnN0IHBhZEggPSAxNCAqIHNjYWxlO1xuICAgIHBhZEdmeC5maWxsU3R5bGUoMHgwZjI1M2EsIDAuOTUpO1xuICAgIHBhZEdmeC5saW5lU3R5bGUoMiAqIHNjYWxlLCAweDIyZDNlZSwgMC44NSk7XG4gICAgcGFkR2Z4LmZpbGxSb3VuZGVkUmVjdChiYXlYIC0gcGFkVyAvIDIsIGJheVkgLSBwYWRIIC8gMiwgcGFkVywgcGFkSCwgNCAqIHNjYWxlKTtcbiAgICBwYWRHZnguc3Ryb2tlUm91bmRlZFJlY3QoYmF5WCAtIHBhZFcgLyAyLCBiYXlZIC0gcGFkSCAvIDIsIHBhZFcsIHBhZEgsIDQgKiBzY2FsZSk7XG4gICAgdGhpcy5kb2NrQmF5Q29udGFpbmVyLmFkZChwYWRHZngpO1xuXG4gICAgY29uc3QgbGJsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KGJheVgsIGJheVkgKyAxNCAqIHNjYWxlLCBgQ0FSR08gQkFZICgke3RoaXMubG9ja2VkQ3JhdGVzQ291bnR9KWAsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCcsXG4gICAgICAgIGZvbnRTaXplOiBgJHtNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCgxMiAqIHNjYWxlKSl9cHhgLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjOWVjNWUwJyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMCk7XG4gICAgdGhpcy5kb2NrQmF5Q29udGFpbmVyLmFkZChsYmwpO1xuXG4gICAgLy8gRHJhdyBzdGFja2VkIHNvbHZlZCBjcmF0ZXMgaW4gZG9jayBiYXkgKHVwIHRvIDYgdmlzaWJsZSlcbiAgICBjb25zdCBjcmF0ZVNpemUgPSAzMCAqIHNjYWxlO1xuICAgIGNvbnN0IHZpc2libGVDb3VudCA9IE1hdGgubWluKHRoaXMubG9ja2VkQ3JhdGVzQ291bnQsIDkpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdmlzaWJsZUNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGNvbCA9IGkgJSAzO1xuICAgICAgY29uc3Qgcm93ID0gTWF0aC5mbG9vcihpIC8gMyk7XG4gICAgICBjb25zdCBjeCA9IGJheVggKyAoY29sIC0gMSkgKiAoY3JhdGVTaXplICsgMyAqIHNjYWxlKTtcbiAgICAgIGNvbnN0IGN5ID0gYmF5WSAtIHBhZEggLyAyIC0gY3JhdGVTaXplICogMC41IC0gcm93ICogKGNyYXRlU2l6ZSArIDIgKiBzY2FsZSk7XG4gICAgICBjb25zdCBjcmF0ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5pbWFnZShjeCwgY3ksICdteXN0ZXJ5X2NyYXRlJylcbiAgICAgICAgLnNldERpc3BsYXlTaXplKGNyYXRlU2l6ZSwgY3JhdGVTaXplKTtcbiAgICAgIHRoaXMuZG9ja0JheUNvbnRhaW5lci5hZGQoY3JhdGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZ2V0UGxhdGZvcm1DZW50ZXJzKCk6IHsgbGVmdFg6IG51bWJlcjsgbGVmdFk6IG51bWJlcjsgcmlnaHRYOiBudW1iZXI7IHJpZ2h0WTogbnVtYmVyIH0ge1xuICAgIGNvbnN0IHsgZnVsY3J1bVgsIGZ1bGNydW1ZLCBiZWFtSGFsZkxlbiwgaGFuZ2VyTGVuIH0gPSB0aGlzLm07XG4gICAgY29uc3QgcmFkID0gUGhhc2VyLk1hdGguRGVnVG9SYWQodGhpcy5iZWFtQW5nbGUpO1xuICAgIGNvbnN0IGNvcyA9IE1hdGguY29zKHJhZCk7XG4gICAgY29uc3Qgc2luID0gTWF0aC5zaW4ocmFkKTtcblxuICAgIGNvbnN0IGxlZnRFbmRYID0gZnVsY3J1bVggLSBiZWFtSGFsZkxlbiAqIGNvcztcbiAgICBjb25zdCBsZWZ0RW5kWSA9IGZ1bGNydW1ZIC0gYmVhbUhhbGZMZW4gKiBzaW47XG4gICAgY29uc3QgcmlnaHRFbmRYID0gZnVsY3J1bVggKyBiZWFtSGFsZkxlbiAqIGNvcztcbiAgICBjb25zdCByaWdodEVuZFkgPSBmdWxjcnVtWSArIGJlYW1IYWxmTGVuICogc2luO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGxlZnRYOiBsZWZ0RW5kWCxcbiAgICAgIGxlZnRZOiBsZWZ0RW5kWSArIGhhbmdlckxlbixcbiAgICAgIHJpZ2h0WDogcmlnaHRFbmRYLFxuICAgICAgcmlnaHRZOiByaWdodEVuZFkgKyBoYW5nZXJMZW4sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgcmVidWlsZFBsYXRmb3Jtc0FuZENhcmdvKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgcGxhdGZvcm1XLCBzY2FsZSB9ID0gdGhpcy5tO1xuICAgIGNvbnN0IHBsYXRlSCA9IDE4ICogc2NhbGU7XG5cbiAgICAvLyBSZWJ1aWxkIExlZnQgJiBSaWdodCBQbGF0Zm9ybSBEZWNrc1xuICAgIHRoaXMubGVmdFBsYXRmb3JtQ29udGFpbmVyLnJlbW92ZUFsbCh0cnVlKTtcbiAgICB0aGlzLnJpZ2h0UGxhdGZvcm1Db250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuXG4gICAgY29uc3QgbWFrZURlY2sgPSAoY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyLCBsYWJlbDogc3RyaW5nLCBhY2NlbnQ6IG51bWJlcikgPT4ge1xuICAgICAgY29uc3QgZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBnLmZpbGxTdHlsZSgweDE2MmI0MCwgMSk7XG4gICAgICBnLmxpbmVTdHlsZSgyLjUgKiBzY2FsZSwgMHgwOTEzMWYsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoLXBsYXRmb3JtVyAvIDIsIDAsIHBsYXRmb3JtVywgcGxhdGVILCA1ICogc2NhbGUpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdCgtcGxhdGZvcm1XIC8gMiwgMCwgcGxhdGZvcm1XLCBwbGF0ZUgsIDUgKiBzY2FsZSk7XG4gICAgICBnLmZpbGxTdHlsZShhY2NlbnQsIDEpO1xuICAgICAgZy5maWxsUmVjdCgtcGxhdGZvcm1XIC8gMiArIDYgKiBzY2FsZSwgMiAqIHNjYWxlLCBwbGF0Zm9ybVcgLSAxMiAqIHNjYWxlLCA0ICogc2NhbGUpO1xuICAgICAgY29udGFpbmVyLmFkZChnKTtcblxuICAgICAgY29uc3QgdHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgcGxhdGVIICsgNCAqIHNjYWxlLCBsYWJlbCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gnLFxuICAgICAgICAgIGZvbnRTaXplOiBgJHtNYXRoLm1heCgxMCwgTWF0aC5yb3VuZCgxMiAqIHNjYWxlKSl9cHhgLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2NiZDVlMScsXG4gICAgICAgICAgc3Ryb2tlOiAnIzA5MTMxZicsXG4gICAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMCk7XG4gICAgICBjb250YWluZXIuYWRkKHR4dCk7XG4gICAgfTtcblxuICAgIG1ha2VEZWNrKHRoaXMubGVmdFBsYXRmb3JtQ29udGFpbmVyLCAnTEVGVCBTSURFJywgMHgyMmQzZWUpO1xuICAgIG1ha2VEZWNrKHRoaXMucmlnaHRQbGF0Zm9ybUNvbnRhaW5lciwgJ1JJR0hUIFNJREUnLCAweGY1OWUwYik7XG5cbiAgICB0aGlzLnJlYnVpbGRDYXJnb1Nwcml0ZXMoKTtcbiAgICB0aGlzLnN5bmNCZWFtQW5kUGxhdGZvcm1zKCk7XG4gIH1cblxuICBwcml2YXRlIHJlYnVpbGRDYXJnb1Nwcml0ZXMoKTogdm9pZCB7XG4gICAgdGhpcy5sZWZ0Q2FyZ29Db250YWluZXIucmVtb3ZlQWxsKHRydWUpO1xuICAgIHRoaXMucmlnaHRDYXJnb0NvbnRhaW5lci5yZW1vdmVBbGwodHJ1ZSk7XG5cbiAgICBjb25zdCBlcSA9IHRoaXMuY3VycmVudEVxO1xuICAgIGlmICghZXEpIHJldHVybjtcblxuICAgIGNvbnN0IHsgc2NhbGUsIHBsYXRmb3JtVyB9ID0gdGhpcy5tO1xuICAgIGNvbnN0IHVuaXRTaXplID0gTWF0aC5taW4oNjIgKiBzY2FsZSwgcGxhdGZvcm1XICogMC4yNSk7XG5cbiAgICAvLyAtLS0gTEVGVCBQTEFURk9STSBDQVJHTyAtLS1cbiAgICBpZiAoZXEuc3RlcCA9PT0gMikge1xuICAgICAgLy8gU29sdmVkOiBzaW5nbGUgZ2xvd2luZyBteXN0ZXJ5IGNyYXRlIHhcbiAgICAgIHRoaXMuYWRkTXlzdGVyeUNyYXRlKHRoaXMubGVmdENhcmdvQ29udGFpbmVyLCAwLCAtdW5pdFNpemUgKiAwLjUyLCB1bml0U2l6ZSAqIDEuMTUsIHRydWUpO1xuICAgIH0gZWxzZSBpZiAoZXEuZm9ybSA9PT0gJ3BfZ3JvdXBfeF9wbHVzX3EnICYmIGVxLnAgPiAxKSB7XG4gICAgICAvLyBHcm91cGVkIGNvbnRhaW5lciBwKHggKyBxKTogc3RlZWwgb3V0ZXIgaGFybmVzcyB3cmFwcGluZyB4ICsgYmFsbGFzdFxuICAgICAgY29uc3QgaW5uZXJHYXAgPSA4ICogc2NhbGU7XG4gICAgICBjb25zdCBib3hXID0gdW5pdFNpemUgKiAyICsgaW5uZXJHYXAgKyAyNiAqIHNjYWxlO1xuICAgICAgY29uc3QgYm94SCA9IHVuaXRTaXplICsgMjggKiBzY2FsZTtcblxuICAgICAgLy8gU3VidGxlIGRlcHRoIGVjaG8gYmVoaW5kIGhhcm5lc3MgdG8gc2hvdyBwIGJ1bmRsZXNcbiAgICAgIGNvbnN0IGcgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuICAgICAgY29uc3QgbGF5ZXJzID0gTWF0aC5taW4oZXEucCAtIDEsIDMpO1xuICAgICAgZm9yIChsZXQgaSA9IGxheWVyczsgaSA+PSAxOyBpLS0pIHtcbiAgICAgICAgZy5maWxsU3R5bGUoMHgwZTJhNDIsIDAuNTUpO1xuICAgICAgICBnLmxpbmVTdHlsZSgyICogc2NhbGUsIDB4MjJkM2VlLCAwLjQ1KTtcbiAgICAgICAgZy5maWxsUm91bmRlZFJlY3QoXG4gICAgICAgICAgLWJveFcgLyAyICsgaSAqIDYgKiBzY2FsZSxcbiAgICAgICAgICAtYm94SCAtIGkgKiA1ICogc2NhbGUsXG4gICAgICAgICAgYm94VyxcbiAgICAgICAgICBib3hILFxuICAgICAgICAgIDggKiBzY2FsZVxuICAgICAgICApO1xuICAgICAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgICAgIC1ib3hXIC8gMiArIGkgKiA2ICogc2NhbGUsXG4gICAgICAgICAgLWJveEggLSBpICogNSAqIHNjYWxlLFxuICAgICAgICAgIGJveFcsXG4gICAgICAgICAgYm94SCxcbiAgICAgICAgICA4ICogc2NhbGVcbiAgICAgICAgKTtcbiAgICAgIH1cblxuICAgICAgLy8gTWFpbiBvdXRlciBzdGVlbCBncm91cGluZyBoYXJuZXNzXG4gICAgICBnLmZpbGxTdHlsZSgweDBiMjIzOCwgMC44NCk7XG4gICAgICBnLmxpbmVTdHlsZSgzLjUgKiBzY2FsZSwgMHgyMmQzZWUsIDEpO1xuICAgICAgZy5maWxsUm91bmRlZFJlY3QoLWJveFcgLyAyLCAtYm94SCwgYm94VywgYm94SCwgOCAqIHNjYWxlKTtcbiAgICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QoLWJveFcgLyAyLCAtYm94SCwgYm94VywgYm94SCwgOCAqIHNjYWxlKTtcblxuICAgICAgLy8gRGlhZ29uYWwgY29ybmVyIHN0cmFwc1xuICAgICAgZy5saW5lU3R5bGUoMyAqIHNjYWxlLCAweGZiYmYyNCwgMC45KTtcbiAgICAgIGcubGluZUJldHdlZW4oLWJveFcgLyAyICsgNCAqIHNjYWxlLCAtYm94SCArIDQgKiBzY2FsZSwgLWJveFcgLyAyICsgMTYgKiBzY2FsZSwgLWJveEggKyA0ICogc2NhbGUpO1xuICAgICAgZy5saW5lQmV0d2Vlbihib3hXIC8gMiAtIDE2ICogc2NhbGUsIC1ib3hIICsgNCAqIHNjYWxlLCBib3hXIC8gMiAtIDQgKiBzY2FsZSwgLWJveEggKyA0ICogc2NhbGUpO1xuICAgICAgdGhpcy5sZWZ0Q2FyZ29Db250YWluZXIuYWRkKGcpO1xuXG4gICAgICAvLyBPdXRlciBtdWx0aXBsaWVyIGJhZGdlIChlLmcuIFwiM1x1MDBENyBHUk9VUFwiKVxuICAgICAgY29uc3QgYmFkZ2VCZyA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgICBjb25zdCBidyA9IDkyICogc2NhbGU7XG4gICAgICBjb25zdCBiaCA9IDIyICogc2NhbGU7XG4gICAgICBiYWRnZUJnLmZpbGxTdHlsZSgweDA4OTFiMiwgMSk7XG4gICAgICBiYWRnZUJnLmxpbmVTdHlsZSgyICogc2NhbGUsIDB4ZTBmOWZmLCAxKTtcbiAgICAgIGJhZGdlQmcuZmlsbFJvdW5kZWRSZWN0KC1idyAvIDIsIC1ib3hIIC0gYmggKiAwLjY1LCBidywgYmgsIDYgKiBzY2FsZSk7XG4gICAgICBiYWRnZUJnLnN0cm9rZVJvdW5kZWRSZWN0KC1idyAvIDIsIC1ib3hIIC0gYmggKiAwLjY1LCBidywgYmgsIDYgKiBzY2FsZSk7XG4gICAgICB0aGlzLmxlZnRDYXJnb0NvbnRhaW5lci5hZGQoYmFkZ2VCZyk7XG5cbiAgICAgIGNvbnN0IGJhZGdlVHh0ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoMCwgLWJveEggLSBiaCAqIDAuMTUsIGAke2VxLnB9XHUwMEQ3IEdST1VQYCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vJyxcbiAgICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoMTEsIE1hdGgucm91bmQoMTMgKiBzY2FsZSkpfXB4YCxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNmZmZmZmYnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICAgIHRoaXMubGVmdENhcmdvQ29udGFpbmVyLmFkZChiYWRnZVR4dCk7XG5cbiAgICAgIC8vIEluc2lkZSBoYXJuZXNzOiBteXN0ZXJ5IGNyYXRlIHggKyBiYWxsYXN0IGNyYXRlIHFcbiAgICAgIGNvbnN0IGxlZnRJdGVtWCA9IC0odW5pdFNpemUgKiAwLjUgKyBpbm5lckdhcCAqIDAuNSk7XG4gICAgICBjb25zdCByaWdodEl0ZW1YID0gdW5pdFNpemUgKiAwLjUgKyBpbm5lckdhcCAqIDAuNTtcbiAgICAgIGNvbnN0IGl0ZW1ZID0gLXVuaXRTaXplICogMC41IC0gMTAgKiBzY2FsZTtcblxuICAgICAgdGhpcy5hZGRNeXN0ZXJ5Q3JhdGUodGhpcy5sZWZ0Q2FyZ29Db250YWluZXIsIGxlZnRJdGVtWCwgaXRlbVksIHVuaXRTaXplLCBmYWxzZSk7XG4gICAgICB0aGlzLmFkZEJhbGxhc3RDcmF0ZShcbiAgICAgICAgdGhpcy5sZWZ0Q2FyZ29Db250YWluZXIsXG4gICAgICAgIHJpZ2h0SXRlbVgsXG4gICAgICAgIGl0ZW1ZLFxuICAgICAgICB1bml0U2l6ZSxcbiAgICAgICAgZXEucSxcbiAgICAgICAgZXEuZW5jcnlwdGVkU2lnbiAmJiAhZXEuc2lnblJldmVhbGVkXG4gICAgICApO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBVbmJ1bmRsZWQ6IHAgbXlzdGVyeSBjcmF0ZXMgKHgpICsgb3B0aW9uYWwgbG9vc2UgYmFsbGFzdCBxXG4gICAgICBjb25zdCBoYXNCYWxsYXN0ID0gZXEucSAhPT0gMDtcbiAgICAgIGNvbnN0IHhDb3VudCA9IGVxLnA7XG4gICAgICBjb25zdCBjcmF0ZVNpemUgPSB4Q291bnQgPj0gNCA/IHVuaXRTaXplICogMC44NCA6IHVuaXRTaXplO1xuICAgICAgY29uc3QgeEdyb3VwVyA9IHhDb3VudCA8PSAzID8geENvdW50ICogKGNyYXRlU2l6ZSAqIDAuOTIpIDogMiAqIGNyYXRlU2l6ZTtcbiAgICAgIGNvbnN0IGdhcCA9IGhhc0JhbGxhc3QgPyAxNiAqIHNjYWxlIDogMDtcbiAgICAgIGNvbnN0IGJhbGxhc3RXID0gaGFzQmFsbGFzdCA/IHVuaXRTaXplIDogMDtcbiAgICAgIGNvbnN0IHRvdGFsVyA9IHhHcm91cFcgKyBnYXAgKyBiYWxsYXN0VztcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IC10b3RhbFcgLyAyO1xuXG4gICAgICBpZiAoeENvdW50IDw9IDMpIHtcbiAgICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCB4Q291bnQ7IGkrKykge1xuICAgICAgICAgIGNvbnN0IGN4ID0gc3RhcnRYICsgY3JhdGVTaXplICogMC40NiArIGkgKiAoY3JhdGVTaXplICogMC45Mik7XG4gICAgICAgICAgdGhpcy5hZGRNeXN0ZXJ5Q3JhdGUodGhpcy5sZWZ0Q2FyZ29Db250YWluZXIsIGN4LCAtY3JhdGVTaXplICogMC41LCBjcmF0ZVNpemUsIGZhbHNlKTtcbiAgICAgICAgfVxuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gTmVhdCAyLWNvbHVtbiBzdGFjayBmb3IgNCBvciA1IG15c3RlcnkgY3JhdGVzXG4gICAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgeENvdW50OyBpKyspIHtcbiAgICAgICAgICBjb25zdCBjb2wgPSBpICUgMjtcbiAgICAgICAgICBjb25zdCByb3cgPSBNYXRoLmZsb29yKGkgLyAyKTtcbiAgICAgICAgICBjb25zdCBjeCA9IHN0YXJ0WCArIGNyYXRlU2l6ZSAqIDAuNSArIGNvbCAqIChjcmF0ZVNpemUgKiAwLjk1KTtcbiAgICAgICAgICBjb25zdCBjeSA9IC1jcmF0ZVNpemUgKiAwLjUgLSByb3cgKiAoY3JhdGVTaXplICogMC45Mik7XG4gICAgICAgICAgdGhpcy5hZGRNeXN0ZXJ5Q3JhdGUodGhpcy5sZWZ0Q2FyZ29Db250YWluZXIsIGN4LCBjeSwgY3JhdGVTaXplLCBmYWxzZSk7XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgaWYgKGhhc0JhbGxhc3QpIHtcbiAgICAgICAgY29uc3QgYnggPSBzdGFydFggKyB4R3JvdXBXICsgZ2FwICsgYmFsbGFzdFcgKiAwLjU7XG4gICAgICAgIHRoaXMuYWRkQmFsbGFzdENyYXRlKFxuICAgICAgICAgIHRoaXMubGVmdENhcmdvQ29udGFpbmVyLFxuICAgICAgICAgIGJ4LFxuICAgICAgICAgIC11bml0U2l6ZSAqIDAuNSxcbiAgICAgICAgICB1bml0U2l6ZSxcbiAgICAgICAgICBlcS5xLFxuICAgICAgICAgIGVxLmVuY3J5cHRlZFNpZ24gJiYgIWVxLnNpZ25SZXZlYWxlZFxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIC0tLSBSSUdIVCBQTEFURk9STSBDQVJHTyAoTnVtZXJpYyBWYWx1ZSByKSAtLS1cbiAgICBjb25zdCBpc05lZyA9IGVxLnIgPCAwO1xuICAgIGNvbnN0IGtleSA9IGlzTmVnID8gJ2JhbGxhc3RfbmVnJyA6ICdiYWxsYXN0X3Bvcyc7XG4gICAgY29uc3Qgc3RhY2tDb3VudCA9IE1hdGgubWluKDMsIE1hdGgubWF4KDEsIE1hdGguY2VpbChNYXRoLmFicyhlcS5yKSAvIDE1KSkpO1xuICAgIGNvbnN0IHJTaXplID0gdW5pdFNpemUgKiAxLjA2O1xuXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGFja0NvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IG9mZnNldCA9IChpIC0gKHN0YWNrQ291bnQgLSAxKSAvIDIpICogKHJTaXplICogMC41NSk7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgICAuaW1hZ2Uob2Zmc2V0LCAtclNpemUgKiAwLjUsIGtleSlcbiAgICAgICAgLnNldERpc3BsYXlTaXplKHJTaXplLCByU2l6ZSk7XG4gICAgICB0aGlzLnJpZ2h0Q2FyZ29Db250YWluZXIuYWRkKHNwcml0ZSk7XG4gICAgfVxuXG4gICAgLy8gQ3Jpc3AgaW5kdXN0cmlhbCBudW1lcmljIHJlYWRvdXQgcGxhdGUgY2VudGVyZWQgb3ZlciByaWdodCBjYXJnb1xuICAgIGNvbnN0IHBsYXRlVyA9IE1hdGgubWF4KDc2ICogc2NhbGUsIHJTaXplICogMS4xNSk7XG4gICAgY29uc3QgcGxhdGVIID0gMzQgKiBzY2FsZTtcbiAgICBjb25zdCBwbGF0ZUdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCk7XG4gICAgcGxhdGVHZnguZmlsbFN0eWxlKDB4MGIxOTI5LCAwLjkyKTtcbiAgICBwbGF0ZUdmeC5saW5lU3R5bGUoMi41ICogc2NhbGUsIGlzTmVnID8gMHgyZGQ0YmYgOiAweGZiYmYyNCwgMSk7XG4gICAgcGxhdGVHZnguZmlsbFJvdW5kZWRSZWN0KC1wbGF0ZVcgLyAyLCAtclNpemUgKiAwLjUgLSBwbGF0ZUggLyAyLCBwbGF0ZVcsIHBsYXRlSCwgNyAqIHNjYWxlKTtcbiAgICBwbGF0ZUdmeC5zdHJva2VSb3VuZGVkUmVjdCgtcGxhdGVXIC8gMiwgLXJTaXplICogMC41IC0gcGxhdGVIIC8gMiwgcGxhdGVXLCBwbGF0ZUgsIDcgKiBzY2FsZSk7XG4gICAgdGhpcy5yaWdodENhcmdvQ29udGFpbmVyLmFkZChwbGF0ZUdmeCk7XG5cbiAgICBjb25zdCByVHh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC1yU2l6ZSAqIDAuNSwgU3RyaW5nKGVxLnIpLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vJyxcbiAgICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDE1LCBNYXRoLnJvdW5kKDIxICogc2NhbGUpKX1weGAsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogaXNOZWcgPyAnIzk5ZjZlNCcgOiAnI2ZlZjNjNycsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgdGhpcy5yaWdodENhcmdvQ29udGFpbmVyLmFkZChyVHh0KTtcbiAgfVxuXG4gIHByaXZhdGUgYWRkTXlzdGVyeUNyYXRlKFxuICAgIGNvbnRhaW5lcjogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcixcbiAgICB4OiBudW1iZXIsXG4gICAgeTogbnVtYmVyLFxuICAgIHNpemU6IG51bWJlcixcbiAgICBnbG93OiBib29sZWFuXG4gICk6IHZvaWQge1xuICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKHgsIHksICdteXN0ZXJ5X2NyYXRlJykuc2V0RGlzcGxheVNpemUoc2l6ZSwgc2l6ZSk7XG4gICAgY29udGFpbmVyLmFkZChzcHJpdGUpO1xuXG4gICAgY29uc3QgYmFkZ2UgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgJ3gnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZSBNb25vJyxcbiAgICAgICAgZm9udFNpemU6IGAke01hdGgubWF4KDE2LCBNYXRoLnJvdW5kKHNpemUgKiAwLjQ0KSl9cHhgLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6IGdsb3cgPyAnI2ZkZTA0NycgOiAnI2UwZjlmZicsXG4gICAgICAgIHN0cm9rZTogJyMwODFiMmUnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSk7XG4gICAgY29udGFpbmVyLmFkZChiYWRnZSk7XG4gIH1cblxuICBwcml2YXRlIGFkZEJhbGxhc3RDcmF0ZShcbiAgICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXIsXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICBzaXplOiBudW1iZXIsXG4gICAgcTogbnVtYmVyLFxuICAgIGVuY3J5cHRlZDogYm9vbGVhblxuICApOiB2b2lkIHtcbiAgICBjb25zdCBpc05lZyA9IHEgPCAwO1xuICAgIGNvbnN0IGtleSA9IGlzTmVnID8gJ2JhbGxhc3RfbmVnJyA6ICdiYWxsYXN0X3Bvcyc7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoeCwgeSwga2V5KS5zZXREaXNwbGF5U2l6ZShzaXplLCBzaXplKTtcbiAgICBjb250YWluZXIuYWRkKHNwcml0ZSk7XG5cbiAgICBjb25zdCBzaWduID0gZW5jcnlwdGVkID8gKGlzTmVnID8gJ1x1MjIxMicgOiAnKycpIDogaXNOZWcgPyAnXHUyMjEyJyA6ICcrJztcbiAgICBjb25zdCBsYWJlbCA9IGAke3NpZ259JHtNYXRoLmFicyhxKX1gO1xuXG4gICAgY29uc3QgcGlsbFcgPSBzaXplICogMC44MjtcbiAgICBjb25zdCBwaWxsSCA9IHNpemUgKiAwLjQyO1xuICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICBiZy5maWxsU3R5bGUoMHgwYjE5MjksIDAuODgpO1xuICAgIGJnLmxpbmVTdHlsZSgyLCBpc05lZyA/IDB4MmRkNGJmIDogMHhmYmJmMjQsIDEpO1xuICAgIGJnLmZpbGxSb3VuZGVkUmVjdCh4IC0gcGlsbFcgLyAyLCB5IC0gcGlsbEggLyAyLCBwaWxsVywgcGlsbEgsIDUpO1xuICAgIGJnLnN0cm9rZVJvdW5kZWRSZWN0KHggLSBwaWxsVyAvIDIsIHkgLSBwaWxsSCAvIDIsIHBpbGxXLCBwaWxsSCwgNSk7XG4gICAgY29udGFpbmVyLmFkZChiZyk7XG5cbiAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgbGFiZWwsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8nLFxuICAgICAgICBmb250U2l6ZTogYCR7TWF0aC5tYXgoMTMsIE1hdGgucm91bmQoc2l6ZSAqIDAuMykpfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBpc05lZyA/ICcjOTlmNmU0JyA6ICcjZmVmM2M3JyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KTtcbiAgICBjb250YWluZXIuYWRkKHR4dCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNCZWFtQW5kUGxhdGZvcm1zKCk6IHZvaWQge1xuICAgIGNvbnN0IHsgZnVsY3J1bVgsIGZ1bGNydW1ZLCBiZWFtSGFsZkxlbiwgZ2FudHJ5WSwgc2NhbGUgfSA9IHRoaXMubTtcbiAgICBjb25zdCByYWQgPSBQaGFzZXIuTWF0aC5EZWdUb1JhZCh0aGlzLmJlYW1BbmdsZSk7XG4gICAgY29uc3QgY29zID0gTWF0aC5jb3MocmFkKTtcbiAgICBjb25zdCBzaW4gPSBNYXRoLnNpbihyYWQpO1xuXG4gICAgY29uc3QgbGVmdEVuZFggPSBmdWxjcnVtWCAtIGJlYW1IYWxmTGVuICogY29zO1xuICAgIGNvbnN0IGxlZnRFbmRZID0gZnVsY3J1bVkgLSBiZWFtSGFsZkxlbiAqIHNpbjtcbiAgICBjb25zdCByaWdodEVuZFggPSBmdWxjcnVtWCArIGJlYW1IYWxmTGVuICogY29zO1xuICAgIGNvbnN0IHJpZ2h0RW5kWSA9IGZ1bGNydW1ZICsgYmVhbUhhbGZMZW4gKiBzaW47XG5cbiAgICBjb25zdCBjZW50ZXJzID0gdGhpcy5nZXRQbGF0Zm9ybUNlbnRlcnMoKTtcblxuICAgIC8vIERyYXcgQmFsYW5jZSBCZWFtICYgU3RlZWwgSGFuZ2Vyc1xuICAgIHRoaXMuYmVhbUdmeC5jbGVhcigpO1xuXG4gICAgLy8gSGFuZ2VyIHN0ZWVsIGNhYmxlcyBmcm9tIGJlYW0gZW5kcyB0byBwbGF0Zm9ybXNcbiAgICB0aGlzLmJlYW1HZngubGluZVN0eWxlKDMgKiBzY2FsZSwgMHg5NGEzYjgsIDAuOTUpO1xuICAgIHRoaXMuYmVhbUdmeC5saW5lQmV0d2VlbihsZWZ0RW5kWCwgbGVmdEVuZFksIGNlbnRlcnMubGVmdFggLSA0MiAqIHNjYWxlLCBjZW50ZXJzLmxlZnRZICsgMik7XG4gICAgdGhpcy5iZWFtR2Z4LmxpbmVCZXR3ZWVuKGxlZnRFbmRYLCBsZWZ0RW5kWSwgY2VudGVycy5sZWZ0WCArIDQyICogc2NhbGUsIGNlbnRlcnMubGVmdFkgKyAyKTtcbiAgICB0aGlzLmJlYW1HZngubGluZUJldHdlZW4ocmlnaHRFbmRYLCByaWdodEVuZFksIGNlbnRlcnMucmlnaHRYIC0gNDIgKiBzY2FsZSwgY2VudGVycy5yaWdodFkgKyAyKTtcbiAgICB0aGlzLmJlYW1HZngubGluZUJldHdlZW4ocmlnaHRFbmRYLCByaWdodEVuZFksIGNlbnRlcnMucmlnaHRYICsgNDIgKiBzY2FsZSwgY2VudGVycy5yaWdodFkgKyAyKTtcblxuICAgIC8vIE1haW4gc3RlZWwgYmFsYW5jZSBiZWFtXG4gICAgdGhpcy5iZWFtR2Z4LmxpbmVTdHlsZSgxMiAqIHNjYWxlLCAweDBiMTkyOSwgMSk7XG4gICAgdGhpcy5iZWFtR2Z4LmxpbmVCZXR3ZWVuKGxlZnRFbmRYLCBsZWZ0RW5kWSwgcmlnaHRFbmRYLCByaWdodEVuZFkpO1xuICAgIHRoaXMuYmVhbUdmeC5saW5lU3R5bGUoNyAqIHNjYWxlLCB0aGlzLmN1cnJlbnRFcT8udGlsdGVkID8gMHhlZjQ0NDQgOiAweGY1OWUwYiwgMSk7XG4gICAgdGhpcy5iZWFtR2Z4LmxpbmVCZXR3ZWVuKGxlZnRFbmRYLCBsZWZ0RW5kWSwgcmlnaHRFbmRYLCByaWdodEVuZFkpO1xuXG4gICAgLy8gUGl2b3QgaHViICYgc3RhdHVzIExFRFxuICAgIHRoaXMuYmVhbUdmeC5maWxsU3R5bGUoMHgxZTM1NGQsIDEpO1xuICAgIHRoaXMuYmVhbUdmeC5saW5lU3R5bGUoMyAqIHNjYWxlLCAweDBiMTkyOSwgMSk7XG4gICAgdGhpcy5iZWFtR2Z4LmZpbGxDaXJjbGUoZnVsY3J1bVgsIGZ1bGNydW1ZLCAxNiAqIHNjYWxlKTtcbiAgICB0aGlzLmJlYW1HZnguc3Ryb2tlQ2lyY2xlKGZ1bGNydW1YLCBmdWxjcnVtWSwgMTYgKiBzY2FsZSk7XG5cbiAgICBjb25zdCBsZWRDb2xvciA9IHRoaXMuY3VycmVudEVxPy50aWx0ZWRcbiAgICAgID8gMHhlZjQ0NDRcbiAgICAgIDogdGhpcy5jdXJyZW50RXE/LnN0ZXAgPT09IDJcbiAgICAgICAgPyAweDEwYjk4MVxuICAgICAgICA6IDB4MjJkM2VlO1xuICAgIHRoaXMuYmVhbUdmeC5maWxsU3R5bGUobGVkQ29sb3IsIDEpO1xuICAgIHRoaXMuYmVhbUdmeC5maWxsQ2lyY2xlKGZ1bGNydW1YLCBmdWxjcnVtWSwgNyAqIHNjYWxlKTtcblxuICAgIC8vIFBvc2l0aW9uIHBsYXRmb3JtcyAmIGNhcmdvXG4gICAgdGhpcy5sZWZ0UGxhdGZvcm1Db250YWluZXIuc2V0UG9zaXRpb24oY2VudGVycy5sZWZ0WCwgY2VudGVycy5sZWZ0WSk7XG4gICAgdGhpcy5yaWdodFBsYXRmb3JtQ29udGFpbmVyLnNldFBvc2l0aW9uKGNlbnRlcnMucmlnaHRYLCBjZW50ZXJzLnJpZ2h0WSk7XG4gICAgdGhpcy5sZWZ0Q2FyZ29Db250YWluZXIuc2V0UG9zaXRpb24oY2VudGVycy5sZWZ0WCwgY2VudGVycy5sZWZ0WSk7XG4gICAgdGhpcy5yaWdodENhcmdvQ29udGFpbmVyLnNldFBvc2l0aW9uKGNlbnRlcnMucmlnaHRYLCBjZW50ZXJzLnJpZ2h0WSk7XG5cbiAgICAvLyBEcmF3IGdhbnRyeSBjcmFuZSBjYWJsZXNcbiAgICB0aGlzLmNhYmxlR2Z4LmNsZWFyKCk7XG4gICAgY29uc3QgaG9va1kgPSBnYW50cnlZICsgNTIgKiBzY2FsZSArIHRoaXMuY3JhbmVDYWJsZURyb3A7XG4gICAgdGhpcy5jYWJsZUdmeC5saW5lU3R5bGUoMi41ICogc2NhbGUsIDB4ZGJlYWZlLCAwLjcpO1xuICAgIHRoaXMuY2FibGVHZngubGluZUJldHdlZW4odGhpcy5jcmFuZVRyb2xsZXlYIC0gMTggKiBzY2FsZSwgZ2FudHJ5WSArIDE4ICogc2NhbGUsIHRoaXMuY3JhbmVUcm9sbGV5WCAtIDE4ICogc2NhbGUsIGhvb2tZKTtcbiAgICB0aGlzLmNhYmxlR2Z4LmxpbmVCZXR3ZWVuKHRoaXMuY3JhbmVUcm9sbGV5WCArIDE4ICogc2NhbGUsIGdhbnRyeVkgKyAxOCAqIHNjYWxlLCB0aGlzLmNyYW5lVHJvbGxleVggKyAxOCAqIHNjYWxlLCBob29rWSk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG5cbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gMDtcbiAgICB0aGlzLnNvbHZlZENvdW50ID0gMDtcbiAgICB0aGlzLnNoaXBJbmRleCA9IDA7XG4gICAgdGhpcy5lcUluZGV4ID0gMDtcbiAgICB0aGlzLmJvdGhTaWRlcyA9IHRydWU7XG4gICAgdGhpcy5pbnB1dExvY2tlZCA9IGZhbHNlO1xuICAgIHRoaXMubG9ja2VkQ3JhdGVzQ291bnQgPSAwO1xuICAgIHRoaXMuYmVhbUFuZ2xlID0gMDtcbiAgICB0aGlzLnRhcmdldEJlYW1BbmdsZSA9IDA7XG5cbiAgICB0aGlzLnVpLnNob3dQbGF5aW5nKCk7XG4gICAgdGhpcy51aS51cGRhdGVNb2RlKHRoaXMuYm90aFNpZGVzKTtcbiAgICB0aGlzLnJlYnVpbGREb2NrQmF5KCk7XG4gICAgdGhpcy5zdGFydFNoaXBXYXZlKDApO1xuICB9XG5cbiAgcHJpdmF0ZSBzdGFydFNoaXBXYXZlKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnNoaXBJbmRleCA9IGluZGV4O1xuICAgIHRoaXMuZXFJbmRleCA9IDA7XG4gICAgY29uc3Qgd2F2ZSA9IFNISVBfV0FWRVNbaW5kZXhdO1xuICAgIHRoaXMud2F2ZUVxdWF0aW9ucyA9IGJ1aWxkV2F2ZUVxdWF0aW9ucyh3YXZlKTtcbiAgICB0aGlzLnRpbWVyU2VjID0gd2F2ZS50aW1lTGltaXRTZWMgPz8gbnVsbDtcblxuICAgIC8vIFN3aXRjaCBzaGlwIHNwcml0ZSAmIGFuaW1hdGUgYXJyaXZhbCBmcm9tIGxlZnRcbiAgICB0aGlzLnNoaXBTcHJpdGUuc2V0VGV4dHVyZSh3YXZlLnNwcml0ZUtleSk7XG4gICAgdGhpcy5zaGlwT2Zmc2V0WCA9IC10aGlzLm0udyAqIDAuNDU7XG4gICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgIHRhcmdldHM6IHRoaXMsXG4gICAgICBzaGlwT2Zmc2V0WDogMCxcbiAgICAgIGR1cmF0aW9uOiAxMjAwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzaGlwX2hvcm4nLCAwLjc1KTtcbiAgICB0aGlzLnVpLnNob3dTaGlwQXJyaXZhbCh3YXZlKTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMTUwMCwgKCkgPT4ge1xuICAgICAgdGhpcy51aS5oaWRlU2hpcEFycml2YWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLmxvYWRFcXVhdGlvbigwKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZEVxdWF0aW9uKGluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVxSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLmN1cnJlbnRFcSA9IHRoaXMud2F2ZUVxdWF0aW9uc1tpbmRleF07XG4gICAgdGhpcy50YXJnZXRCZWFtQW5nbGUgPSAwO1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSBmYWxzZTtcbiAgICB0aGlzLmNyYW5lVGFyZ2V0WCA9IHRoaXMubS5mdWxjcnVtWDtcblxuICAgIHRoaXMucmVidWlsZENhcmdvU3ByaXRlcygpO1xuICAgIHRoaXMuc3luY1VpKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNVaSgpOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlID0gU0hJUF9XQVZFU1t0aGlzLnNoaXBJbmRleF07XG4gICAgdGhpcy51aS51cGRhdGVIdWQoe1xuICAgICAgc2hpcEluZGV4OiB0aGlzLnNoaXBJbmRleCxcbiAgICAgIHNoaXBUb3RhbDogU0hJUF9XQVZFUy5sZW5ndGgsXG4gICAgICB3YXZlLFxuICAgICAgZXFJbmRleDogdGhpcy5lcUluZGV4LFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgdGltZXJTZWM6IHRoaXMudGltZXJTZWMsXG4gICAgfSk7XG4gICAgdGhpcy51aS51cGRhdGVFcXVhdGlvbih0aGlzLmN1cnJlbnRFcSwgdGhpcy5pbnB1dExvY2tlZCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTW9kZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJyk7XG4gICAgdGhpcy5ib3RoU2lkZXMgPSAhdGhpcy5ib3RoU2lkZXM7XG4gICAgdGhpcy51aS51cGRhdGVNb2RlKHRoaXMuYm90aFNpZGVzKTtcbiAgICBpZiAoIXRoaXMuYm90aFNpZGVzKSB7XG4gICAgICB0aGlzLnVpLnNob3dGZWVkYmFjaygnV2FybmluZzogTEVGVCBPTkxZIG1vZGUgYWN0aXZlIFx1MjAxNCBhcHBseWluZyBvcHMgd2lsbCB0aWx0IHRoZSBkb2NrIScsICd3YXJuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKCdCT1RIIFNJREVTIG1vZGUgYWN0aXZlIFx1MjAxNCBiYWxhbmNlZCBvcGVyYXRpb25zLicsICdvaycpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBxdWlja1Jlc2V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaW5wdXRMb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Jlc2V0Jyk7XG4gICAgdGhpcy51aS5oaWRlU2hpcEFycml2YWwoKTtcbiAgICB0aGlzLmN1cnJlbnRFcSA9IHJlc2V0RXF1YXRpb25TdGF0ZSh0aGlzLmN1cnJlbnRFcSk7XG4gICAgdGhpcy5ib3RoU2lkZXMgPSB0cnVlO1xuICAgIHRoaXMudGFyZ2V0QmVhbUFuZ2xlID0gMDtcbiAgICB0aGlzLmNyYW5lVGFyZ2V0WCA9IHRoaXMubS5mdWxjcnVtWDtcblxuICAgIHRoaXMudWkudXBkYXRlTW9kZSh0cnVlKTtcbiAgICB0aGlzLnJlYnVpbGRDYXJnb1Nwcml0ZXMoKTtcbiAgICB0aGlzLnN5bmNVaSgpO1xuICAgIHRoaXMudWkuc2hvd0ZlZWRiYWNrKCdRdWljayBCYWxhbmNlIFJlc2V0ISBQbGF0Zm9ybXMgc25hcHBlZCBsZXZlbCBcdTIwMTQgemVybyBwZW5hbHR5LicsICdvaycpO1xuICB9XG5cbiAgcHVibGljIGhhbmRsZU9wZXJhdGlvbihhY3Rpb246IE9wZXJhdGlvbkFjdGlvbik6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaW5wdXRMb2NrZWQpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy51aS5oaWRlU2hpcEFycml2YWwoKTtcblxuICAgIGNvbnN0IHJlc3VsdCA9IGFwcGx5T3BlcmF0aW9uKHRoaXMuY3VycmVudEVxLCBhY3Rpb24sIHRoaXMuYm90aFNpZGVzKTtcbiAgICB0aGlzLmN1cnJlbnRFcSA9IHJlc3VsdC5uZXh0U3RhdGU7XG5cbiAgICBpZiAoIXJlc3VsdC5vaykge1xuICAgICAgLy8gVW5iYWxhbmNlZCAvIGludmFsaWQgbW92ZSAtPiB0aWx0IGRvY2shXG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLnRhcmdldEJlYW1BbmdsZSA9IHJlc3VsdC50aWx0RGlyICogMTQ7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3RpbHRfYnV6eicsIDAuOCk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxNDAsIDAuMDA0NSk7XG4gICAgICB0aGlzLnNwYXduU3BhcmtzKHRoaXMubS5mdWxjcnVtWCwgdGhpcy5tLmZ1bGNydW1ZLCAweGVmNDQ0NCwgMTApO1xuICAgICAgdGhpcy51aS5zaG93RmVlZGJhY2socmVzdWx0Lm1lc3NhZ2UsICd3YXJuJyk7XG4gICAgICB0aGlzLnN5bmNVaSgpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cblxuICAgIC8vIFZhbGlkIGJhbGFuY2VkIHBlZWwhXG4gICAgdGhpcy50YXJnZXRCZWFtQW5nbGUgPSAwO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY3JhbmVfaHVtJywgMC42NSk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdiYWxhbmNlX2NoaW1lJywgMC44KTtcblxuICAgIGNvbnN0IGNlbnRlcnMgPSB0aGlzLmdldFBsYXRmb3JtQ2VudGVycygpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ0xhYmVsKGNlbnRlcnMubGVmdFgsIGNlbnRlcnMubGVmdFkgLSA4OCAqIHRoaXMubS5zY2FsZSwgYWN0aW9uLmxhYmVsLCAnIzIyZDNlZScpO1xuICAgIHRoaXMuc3Bhd25GbG9hdGluZ0xhYmVsKGNlbnRlcnMucmlnaHRYLCBjZW50ZXJzLnJpZ2h0WSAtIDg4ICogdGhpcy5tLnNjYWxlLCBhY3Rpb24ubGFiZWwsICcjZmJiZjI0Jyk7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhjZW50ZXJzLmxlZnRYLCBjZW50ZXJzLmxlZnRZIC0gNDAgKiB0aGlzLm0uc2NhbGUsIDB4MjJkM2VlLCA4KTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKGNlbnRlcnMucmlnaHRYLCBjZW50ZXJzLnJpZ2h0WSAtIDQwICogdGhpcy5tLnNjYWxlLCAweGZiYmYyNCwgOCk7XG5cbiAgICAvLyBTd2VlcCBjcmFuZSBzbW9vdGhseSBhY3Jvc3MgdGhlIHNjYWxlXG4gICAgdGhpcy5jcmFuZVRhcmdldFggPSBjZW50ZXJzLmxlZnRYO1xuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgyMjAsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMuY3JhbmVUYXJnZXRYID0gY2VudGVycy5yaWdodFg7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLnJlYnVpbGRDYXJnb1Nwcml0ZXMoKTtcbiAgICB0aGlzLnVpLnNob3dGZWVkYmFjayhyZXN1bHQubWVzc2FnZSwgJ29rJyk7XG5cbiAgICBpZiAocmVzdWx0LnNvbHZlZCkge1xuICAgICAgdGhpcy5vbkVxdWF0aW9uU29sdmVkKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3luY1VpKCk7XG4gICAgfVxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHJpdmF0ZSBvbkVxdWF0aW9uU29sdmVkKCk6IHZvaWQge1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMuc29sdmVkQ291bnQrKztcbiAgICB0aGlzLnN0cmVhaysrO1xuICAgIGlmICh0aGlzLnN0cmVhayA+IHRoaXMuYmVzdFN0cmVhaykgdGhpcy5iZXN0U3RyZWFrID0gdGhpcy5zdHJlYWs7XG5cbiAgICBjb25zdCBiYXNlUHRzID0gMTAwO1xuICAgIGNvbnN0IGNsZWFuQm9udXMgPSB0aGlzLmN1cnJlbnRFcS5jbGVhblNvbHZlID8gNTAgOiAwO1xuICAgIGNvbnN0IHN0cmVha0JvbnVzID0gTWF0aC5taW4odGhpcy5zdHJlYWsgLSAxLCA1KSAqIDI1O1xuICAgIGNvbnN0IHNwZWVkQm9udXMgPSB0aGlzLnRpbWVyU2VjICE9PSBudWxsID8gTWF0aC5yb3VuZCh0aGlzLnRpbWVyU2VjICogMikgOiAwO1xuICAgIGNvbnN0IGVhcm5lZCA9IGJhc2VQdHMgKyBjbGVhbkJvbnVzICsgc3RyZWFrQm9udXMgKyBzcGVlZEJvbnVzO1xuICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuXG4gICAgdGhpcy5zeW5jVWkoKTtcbiAgICB0aGlzLmFuaW1hdGVDYXJnb0Ryb3AoZWFybmVkKTtcbiAgfVxuXG4gIHByaXZhdGUgYW5pbWF0ZUNhcmdvRHJvcChlYXJuZWQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGNlbnRlcnMgPSB0aGlzLmdldFBsYXRmb3JtQ2VudGVycygpO1xuICAgIGNvbnN0IHsgYmF5WCwgYmF5WSwgc2NhbGUgfSA9IHRoaXMubTtcblxuICAgIC8vIENyZWF0ZSBhIGZseWluZyBzb2x2ZWQgY3JhdGUgY2FycmllZCBieSB0aGUgY3JhbmUgdG8gdGhlIERvY2t5YXJkIENhcmdvIEJheVxuICAgIGNvbnN0IGZseWluZ0NyYXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZShjZW50ZXJzLmxlZnRYLCBjZW50ZXJzLmxlZnRZIC0gMzYgKiBzY2FsZSwgJ215c3RlcnlfY3JhdGUnKVxuICAgICAgLnNldERpc3BsYXlTaXplKDU0ICogc2NhbGUsIDU0ICogc2NhbGUpXG4gICAgICAuc2V0RGVwdGgoMTQpO1xuXG4gICAgdGhpcy5jcmFuZVRhcmdldFggPSBjZW50ZXJzLmxlZnRYO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnY2xhbmsnLCAwLjc1KTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBmbHlpbmdDcmF0ZSxcbiAgICAgIHk6IHRoaXMubS5nYW50cnlZICsgNzIgKiBzY2FsZSxcbiAgICAgIGR1cmF0aW9uOiAyODAsXG4gICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgdGhpcy5jcmFuZVRhcmdldFggPSBiYXlYO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGZseWluZ0NyYXRlLFxuICAgICAgICAgIHg6IGJheVgsXG4gICAgICAgICAgZHVyYXRpb246IDQyMCxcbiAgICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZUluT3V0JyxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgICAgICB0YXJnZXRzOiBmbHlpbmdDcmF0ZSxcbiAgICAgICAgICAgICAgeTogYmF5WSAtIDI0ICogc2NhbGUsXG4gICAgICAgICAgICAgIHNjYWxlWDogZmx5aW5nQ3JhdGUuc2NhbGVYICogMC42NSxcbiAgICAgICAgICAgICAgc2NhbGVZOiBmbHlpbmdDcmF0ZS5zY2FsZVkgKiAwLjY1LFxuICAgICAgICAgICAgICBkdXJhdGlvbjogMjQwLFxuICAgICAgICAgICAgICBlYXNlOiAnQm91bmNlLmVhc2VPdXQnLFxuICAgICAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgICAgICAgZmx5aW5nQ3JhdGUuZGVzdHJveSgpO1xuICAgICAgICAgICAgICAgIHRoaXMubG9ja2VkQ3JhdGVzQ291bnQrKztcbiAgICAgICAgICAgICAgICB0aGlzLnJlYnVpbGREb2NrQmF5KCk7XG4gICAgICAgICAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjYXJnb19sb2NrJywgMC44NSk7XG4gICAgICAgICAgICAgICAgdGhpcy5zcGF3blNwYXJrcyhiYXlYLCBiYXlZIC0gMjAgKiBzY2FsZSwgMHhmYmJmMjQsIDE2KTtcbiAgICAgICAgICAgICAgICB0aGlzLnNwYXduRmxvYXRpbmdMYWJlbChiYXlYLCBiYXlZIC0gNjIgKiBzY2FsZSwgYCske2Vhcm5lZH1gLCAnI2ZkZTA0NycpO1xuXG4gICAgICAgICAgICAgICAgdGhpcy50aW1lLmRlbGF5ZWRDYWxsKDUyMCwgKCkgPT4ge1xuICAgICAgICAgICAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICAgICAgICAgICAgdGhpcy5hZHZhbmNlQWZ0ZXJTb2x2ZSgpO1xuICAgICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIH0pO1xuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgfSk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBhZHZhbmNlQWZ0ZXJTb2x2ZSgpOiB2b2lkIHtcbiAgICBjb25zdCB3YXZlID0gU0hJUF9XQVZFU1t0aGlzLnNoaXBJbmRleF07XG4gICAgaWYgKHRoaXMuZXFJbmRleCArIDEgPCB3YXZlLmVxdWF0aW9uc0NvdW50KSB7XG4gICAgICB0aGlzLmxvYWRFcXVhdGlvbih0aGlzLmVxSW5kZXggKyAxKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDdXJyZW50IHNoaXAgY2xlYXJlZCEgU2FpbCBvZmYgYW5kIGJyaW5nIG5leHQgc2hpcCBvciBmaW5pc2ggc2hpZnRcbiAgICBpZiAodGhpcy5zaGlwSW5kZXggKyAxIDwgU0hJUF9XQVZFUy5sZW5ndGgpIHtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IHRoaXMsXG4gICAgICAgIHNoaXBPZmZzZXRYOiB0aGlzLm0udyAqIDAuOSxcbiAgICAgICAgZHVyYXRpb246IDc1MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICAgICAgdGhpcy5zdGFydFNoaXBXYXZlKHRoaXMuc2hpcEluZGV4ICsgMSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuZmluaXNoR2FtZSh0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaEdhbWUod29uOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgIHRoaXMuaW5wdXRMb2NrZWQgPSB0cnVlO1xuICAgIHRoaXMudWkuc2hvd1N1bW1hcnkoe1xuICAgICAgd29uLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBzb2x2ZWQ6IHRoaXMuc29sdmVkQ291bnQsXG4gICAgICB0b3RhbDogdGhpcy50b3RhbEVxdWF0aW9ucyxcbiAgICAgIGJlc3RTdHJlYWs6IHRoaXMuYmVzdFN0cmVhayxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25GbG9hdGluZ0xhYmVsKHg6IG51bWJlciwgeTogbnVtYmVyLCB0ZXh0OiBzdHJpbmcsIGNvbG9yOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBjb25zdCBsYmwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubycsXG4gICAgICAgIGZvbnRTaXplOiBgJHtNYXRoLm1heCgxNiwgTWF0aC5yb3VuZCgyMiAqIHRoaXMubS5zY2FsZSkpfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzdHJva2U6ICcjMDgxNTI0JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA1LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuICAgIHRoaXMuZnhDb250YWluZXIuYWRkKGxibCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogbGJsLFxuICAgICAgeTogeSAtIDQ0ICogdGhpcy5tLnNjYWxlLFxuICAgICAgYWxwaGE6IDAsXG4gICAgICBkdXJhdGlvbjogOTUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gbGJsLmRlc3Ryb3koKSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25TcGFya3MoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvbG9yOiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGRvdCA9IHRoaXMuYWRkLmNpcmNsZSh4LCB5LCAzLjUgKiB0aGlzLm0uc2NhbGUsIGNvbG9yKTtcbiAgICAgIHRoaXMuZnhDb250YWluZXIuYWRkKGRvdCk7XG4gICAgICBjb25zdCBhbmdsZSA9IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMjtcbiAgICAgIGNvbnN0IGRpc3QgPSAoMjQgKyBNYXRoLnJhbmRvbSgpICogNDQpICogdGhpcy5tLnNjYWxlO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogZG90LFxuICAgICAgICB4OiB4ICsgTWF0aC5jb3MoYW5nbGUpICogZGlzdCxcbiAgICAgICAgeTogeSArIE1hdGguc2luKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC4yLFxuICAgICAgICBkdXJhdGlvbjogNDIwICsgTWF0aC5yYW5kb20oKSAqIDI0MCxcbiAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBkb3QuZGVzdHJveSgpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gZHRTZWM7XG5cbiAgICAvLyBHZW50bGUgc2hpcCBib2JiaW5nIG9uIGhhcmJvciB3YXRlclxuICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAxLjkpICogNCAqIHRoaXMubS5zY2FsZTtcbiAgICBjb25zdCBib2JSb3QgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiAxLjMpICogMC4wMTI7XG4gICAgdGhpcy5zaGlwU3ByaXRlLnNldFBvc2l0aW9uKFxuICAgICAgdGhpcy5tLncgKiAwLjIyICsgdGhpcy5zaGlwT2Zmc2V0WCxcbiAgICAgIHRoaXMubS53YXRlclkgKyAyMiAqIHRoaXMubS5zY2FsZSArIGJvYllcbiAgICApO1xuICAgIHRoaXMuc2hpcFNwcml0ZS5zZXRSb3RhdGlvbihib2JSb3QpO1xuXG4gICAgLy8gU3VidGxlIGFuaW1hdGVkIHdhdGVyIHNoaW1tZXIgYmFuZHNcbiAgICB0aGlzLndhdGVyR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy53YXRlckdmeC5maWxsU3R5bGUoMHhlMGY5ZmYsIDAuMTQpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNjsgaSsrKSB7XG4gICAgICBjb25zdCB3eSA9IHRoaXMubS53YXRlclkgKyAoMTQgKyBpICogMTYpICogdGhpcy5tLnNjYWxlO1xuICAgICAgY29uc3Qgd3ggPSAoKHRoaXMuZWxhcHNlZFNlYyAqICgxOCArIGkgKiA0KSArIGkgKiAyMjApICUgKHRoaXMubS53ICsgMTgwKSkgLSA5MDtcbiAgICAgIHRoaXMud2F0ZXJHZnguZmlsbFJvdW5kZWRSZWN0KHd4LCB3eSwgKDcwICsgaSAqIDE0KSAqIHRoaXMubS5zY2FsZSwgMyAqIHRoaXMubS5zY2FsZSwgMik7XG4gICAgfVxuXG4gICAgLy8gU21vb3RobHkgZWFzZSBiYWxhbmNlIGJlYW0gYW5nbGUgJiBnYW50cnkgdHJvbGxleVxuICAgIGNvbnN0IGxlcnBSYXRlID0gTWF0aC5taW4oMSwgZHRTZWMgKiA4LjUpO1xuICAgIHRoaXMuYmVhbUFuZ2xlID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuYmVhbUFuZ2xlLCB0aGlzLnRhcmdldEJlYW1BbmdsZSwgbGVycFJhdGUpO1xuICAgIHRoaXMuY3JhbmVUcm9sbGV5WCA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLmNyYW5lVHJvbGxleVgsIHRoaXMuY3JhbmVUYXJnZXRYLCBNYXRoLm1pbigxLCBkdFNlYyAqIDYuNSkpO1xuICAgIHRoaXMuY3JhbmVTcHJpdGUuc2V0UG9zaXRpb24odGhpcy5jcmFuZVRyb2xsZXlYLCB0aGlzLm0uZ2FudHJ5WSAtIDYgKiB0aGlzLm0uc2NhbGUpO1xuICAgIHRoaXMuc3luY0JlYW1BbmRQbGF0Zm9ybXMoKTtcblxuICAgIC8vIFNwZWVkIEJhcmdlIHRpbWVyIGNvdW50ZG93blxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLmlucHV0TG9ja2VkICYmIHRoaXMudGltZXJTZWMgIT09IG51bGwpIHtcbiAgICAgIHRoaXMudGltZXJTZWMgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVyU2VjIC0gZHRTZWMpO1xuICAgICAgdGhpcy51aS51cGRhdGVIdWQoe1xuICAgICAgICBzaGlwSW5kZXg6IHRoaXMuc2hpcEluZGV4LFxuICAgICAgICBzaGlwVG90YWw6IFNISVBfV0FWRVMubGVuZ3RoLFxuICAgICAgICB3YXZlOiBTSElQX1dBVkVTW3RoaXMuc2hpcEluZGV4XSxcbiAgICAgICAgZXFJbmRleDogdGhpcy5lcUluZGV4LFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgICAgdGltZXJTZWM6IHRoaXMudGltZXJTZWMsXG4gICAgICB9KTtcbiAgICAgIGlmICh0aGlzLnRpbWVyU2VjIDw9IDApIHtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5U2Z4KCd0aWx0X2J1enonLCAwLjkpO1xuICAgICAgICB0aGlzLmZpbmlzaEdhbWUoZmFsc2UpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0U2VjID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0U2VjKTtcbiAgfVxuXG4gIHB1YmxpYyBhcHBseU9wRnJvbUFwaShraW5kOiBPcGVyYXRpb25LaW5kLCB2YWx1ZTogbnVtYmVyLCBib3RoU2lkZXM/OiBib29sZWFuKTogYm9vbGVhbiB7XG4gICAgaWYgKHR5cGVvZiBib3RoU2lkZXMgPT09ICdib29sZWFuJykge1xuICAgICAgdGhpcy5ib3RoU2lkZXMgPSBib3RoU2lkZXM7XG4gICAgICB0aGlzLnVpLnVwZGF0ZU1vZGUodGhpcy5ib3RoU2lkZXMpO1xuICAgIH1cbiAgICBjb25zdCBsYWJlbE1hcDogUmVjb3JkPE9wZXJhdGlvbktpbmQsIHN0cmluZz4gPSB7XG4gICAgICBhZGQ6IGArICR7dmFsdWV9YCxcbiAgICAgIHN1YjogYFx1MjIxMiAke3ZhbHVlfWAsXG4gICAgICBkaXY6IGBcdTAwRjcgJHt2YWx1ZX1gLFxuICAgICAgbXVsOiBgXHUwMEQ3ICR7dmFsdWV9YCxcbiAgICB9O1xuICAgIHJldHVybiB0aGlzLmhhbmRsZU9wZXJhdGlvbih7XG4gICAgICBraW5kLFxuICAgICAgdmFsdWUsXG4gICAgICBsYWJlbDogbGFiZWxNYXBba2luZF0sXG4gICAgICBjYXRlZ29yeToga2luZCA9PT0gJ2FkZCcgfHwga2luZCA9PT0gJ3N1YicgPyAnYmFsbGFzdCcgOiAnZmFjdG9yJyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQdWJsaWNTdGF0ZSgpOiBHYW1lUHVibGljU3RhdGUge1xuICAgIGNvbnN0IHdhdmUgPSBTSElQX1dBVkVTW3RoaXMuc2hpcEluZGV4XSA/PyBTSElQX1dBVkVTWzBdO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBzb2x2ZWRDb3VudDogdGhpcy5zb2x2ZWRDb3VudCxcbiAgICAgIHRvdGFsRXF1YXRpb25zOiB0aGlzLnRvdGFsRXF1YXRpb25zLFxuICAgICAgc2hpcEluZGV4OiB0aGlzLnNoaXBJbmRleCxcbiAgICAgIHNoaXBUeXBlOiB3YXZlLmlkLFxuICAgICAgZXF1YXRpb25JbmRleDogdGhpcy5lcUluZGV4LFxuICAgICAgZXF1YXRpb25UZXh0OiB0aGlzLmN1cnJlbnRFcSA/IGZvcm1hdEVxdWF0aW9uKHRoaXMuY3VycmVudEVxKSA6ICcnLFxuICAgICAgZXF1YXRpb25TdGVwOiB0aGlzLmN1cnJlbnRFcSA/IHRoaXMuY3VycmVudEVxLnN0ZXAgOiAwLFxuICAgICAgdGlsdGVkOiB0aGlzLmN1cnJlbnRFcSA/IHRoaXMuY3VycmVudEVxLnRpbHRlZCA6IGZhbHNlLFxuICAgICAgYm90aFNpZGVzOiB0aGlzLmJvdGhTaWRlcyxcbiAgICAgIHRpbWVyU2VjOiB0aGlzLnRpbWVyU2VjLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IE1hdGgucm91bmQodGhpcy5jcmFuZVRyb2xsZXlYKSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLm0/LmdhbnRyeVkgPz8gMCksXG4gICAgICAgIHN0YXRlOiB0aGlzLmlucHV0TG9ja2VkID8gJ2Ryb3BwaW5nJyA6IHRoaXMuY3VycmVudEVxPy50aWx0ZWQgPyAndGlsdGVkJyA6ICdyZWFkeScsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgeyBFcXVhdGlvbkZvcm0sIEVxdWF0aW9uU3RhdGUsIE9wZXJhdGlvbkFjdGlvbiwgT3BlcmF0aW9uUmVzdWx0LCBTaGlwV2F2ZUNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgU0hJUF9XQVZFUzogU2hpcFdhdmVDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAnYnVsaycsXG4gICAgbmFtZTogJ0J1bGsgQ2FycmllcicsXG4gICAgc3VidGl0bGU6ICdTdGFuZGFyZCAmIGdyb3VwZWQgdHdvLXN0ZXAgY2FyZ28gbG9hZHMnLFxuICAgIHNwcml0ZUtleTogJ3NoaXBfYnVsaycsXG4gICAgZXF1YXRpb25zQ291bnQ6IDMsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwZWVkJyxcbiAgICBuYW1lOiAnU3BlZWQgQmFyZ2UnLFxuICAgIHN1YnRpdGxlOiAnQmVhdCB0aGUgaGFyYm9yIGNsb2NrIGZvciBzcGVlZCBib251cyEnLFxuICAgIHNwcml0ZUtleTogJ3NoaXBfc3BlZWQnLFxuICAgIGVxdWF0aW9uc0NvdW50OiAzLFxuICAgIHRpbWVMaW1pdFNlYzogNjAsXG4gIH0sXG4gIHtcbiAgICBpZDogJ215c3RlcnknLFxuICAgIG5hbWU6ICdNeXN0ZXJ5IEh1bGsnLFxuICAgIHN1YnRpdGxlOiAnRW5jcnlwdGVkIHNpZ25zIFx1MjAxNCByZWFkIHRoZSBjb2xvcmVkIGJhbGxhc3QgY3JhdGVzIScsXG4gICAgc3ByaXRlS2V5OiAnc2hpcF9teXN0ZXJ5JyxcbiAgICBlcXVhdGlvbnNDb3VudDogMyxcbiAgICBlbmNyeXB0ZWQ6IHRydWUsXG4gIH0sXG5dO1xuXG5sZXQgbmV4dEVxSWQgPSAxO1xuXG5mdW5jdGlvbiByYW5kSW50KG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAobWF4IC0gbWluICsgMSkpICsgbWluO1xufVxuXG5mdW5jdGlvbiBwaWNrRnJvbTxUPihhcnI6IHJlYWRvbmx5IFRbXSk6IFQge1xuICByZXR1cm4gYXJyW01hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIGFyci5sZW5ndGgpXTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlRXF1YXRpb24oZm9ybTogRXF1YXRpb25Gb3JtLCBlbmNyeXB0ZWQ6IGJvb2xlYW4pOiBFcXVhdGlvblN0YXRlIHtcbiAgY29uc3QgcCA9IHBpY2tGcm9tKFsyLCAzLCA0LCA1XSk7XG4gIC8vIFBpY2sgYSBjbGVhbiBub24temVybyBpbnRlZ2VyIHggaW4gWy02LCAxMF1cbiAgbGV0IHggPSByYW5kSW50KC02LCAxMCk7XG4gIGlmICh4ID09PSAwKSB4ID0gNDtcblxuICAvLyBQaWNrIGEgbm9uLXplcm8gYmFsbGFzdCBxIGluIFstOSwgOV1cbiAgLy8gRm9yIHB4ICsgcSA9IHIsIGVuc3VyZSBxIGlzIE5PVCBkaXZpc2libGUgYnkgcCBzbyBkaXZpZGluZyBmaXJzdCBjcmVhdGVzIGFuIHVnbHkgZnJhY3Rpb25cbiAgbGV0IHEgPSByYW5kSW50KC05LCA5KTtcbiAgbGV0IGd1YXJkID0gMDtcbiAgd2hpbGUgKFxuICAgIGd1YXJkIDwgNDAgJiZcbiAgICAocSA9PT0gMCB8fCAoZm9ybSA9PT0gJ3B4X3BsdXNfcScgJiYgTWF0aC5hYnMocSkgJSBwID09PSAwKSlcbiAgKSB7XG4gICAgcSA9IHJhbmRJbnQoLTksIDkpO1xuICAgIGd1YXJkKys7XG4gIH1cbiAgaWYgKHEgPT09IDApIHEgPSBwID09PSAyID8gMyA6IDI7XG5cbiAgY29uc3QgciA9IGZvcm0gPT09ICdweF9wbHVzX3EnID8gcCAqIHggKyBxIDogcCAqICh4ICsgcSk7XG5cbiAgcmV0dXJuIHtcbiAgICBpZDogbmV4dEVxSWQrKyxcbiAgICBmb3JtLFxuICAgIHAsXG4gICAgcSxcbiAgICByLFxuICAgIGluaXRpYWxQOiBwLFxuICAgIGluaXRpYWxROiBxLFxuICAgIGluaXRpYWxSOiByLFxuICAgIHNvbHV0aW9uWDogeCxcbiAgICBzdGVwOiAwLFxuICAgIGVuY3J5cHRlZFNpZ246IGVuY3J5cHRlZCxcbiAgICBzaWduUmV2ZWFsZWQ6ICFlbmNyeXB0ZWQsXG4gICAgdGlsdGVkOiBmYWxzZSxcbiAgICB0aWx0RGlyOiAwLFxuICAgIGNsZWFuU29sdmU6IHRydWUsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFdhdmVFcXVhdGlvbnMod2F2ZTogU2hpcFdhdmVDb25maWcpOiBFcXVhdGlvblN0YXRlW10ge1xuICBjb25zdCBmb3JtczogRXF1YXRpb25Gb3JtW10gPSBbXTtcbiAgZm9yIChsZXQgaSA9IDA7IGkgPCB3YXZlLmVxdWF0aW9uc0NvdW50OyBpKyspIHtcbiAgICBmb3Jtcy5wdXNoKGkgJSAyID09PSAwID8gJ3BfZ3JvdXBfeF9wbHVzX3EnIDogJ3B4X3BsdXNfcScpO1xuICB9XG4gIC8vIEFsdGVybmF0ZSBzdGFydGluZyBmb3JtIGFjcm9zcyB3YXZlcyBmb3IgdmFyaWV0eVxuICBpZiAod2F2ZS5pZCA9PT0gJ2J1bGsnKSB7XG4gICAgZm9ybXNbMF0gPSAncHhfcGx1c19xJztcbiAgICBmb3Jtc1sxXSA9ICdwX2dyb3VwX3hfcGx1c19xJztcbiAgICBmb3Jtc1syXSA9ICdweF9wbHVzX3EnO1xuICB9XG4gIHJldHVybiBmb3Jtcy5tYXAoKGYpID0+IGdlbmVyYXRlRXF1YXRpb24oZiwgQm9vbGVhbih3YXZlLmVuY3J5cHRlZCkpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEVxdWF0aW9uKGVxOiBFcXVhdGlvblN0YXRlKTogc3RyaW5nIHtcbiAgaWYgKGVxLnN0ZXAgPT09IDIpIHtcbiAgICByZXR1cm4gYHggPSAke2VxLnJ9YDtcbiAgfVxuXG4gIGNvbnN0IGFic1EgPSBNYXRoLmFicyhlcS5xKTtcbiAgY29uc3Qgc2lnblN0ciA9IGVxLmVuY3J5cHRlZFNpZ24gJiYgIWVxLnNpZ25SZXZlYWxlZCA/ICc/JyA6IGVxLnEgPj0gMCA/ICcrJyA6ICdcdTIyMTInO1xuXG4gIGlmIChlcS5zdGVwID09PSAwKSB7XG4gICAgaWYgKGVxLmZvcm0gPT09ICdwX2dyb3VwX3hfcGx1c19xJykge1xuICAgICAgcmV0dXJuIGAke2VxLnB9KHggJHtzaWduU3RyfSAke2Fic1F9KSA9ICR7ZXEucn1gO1xuICAgIH1cbiAgICByZXR1cm4gYCR7ZXEucH14ICR7c2lnblN0cn0gJHthYnNRfSA9ICR7ZXEucn1gO1xuICB9XG5cbiAgLy8gc3RlcCA9PT0gMVxuICBpZiAoZXEucCA+IDEpIHtcbiAgICByZXR1cm4gYCR7ZXEucH14ID0gJHtlcS5yfWA7XG4gIH1cbiAgcmV0dXJuIGB4ICR7c2lnblN0cn0gJHthYnNRfSA9ICR7ZXEucn1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0T3BlcmF0aW9uQ2hvaWNlcyhlcTogRXF1YXRpb25TdGF0ZSk6IE9wZXJhdGlvbkFjdGlvbltdIHtcbiAgY29uc3QgYWJzUSA9IE1hdGguYWJzKGVxLmluaXRpYWxRKTtcbiAgY29uc3QgcCA9IGVxLmluaXRpYWxQO1xuICByZXR1cm4gW1xuICAgIHsga2luZDogJ3N1YicsIHZhbHVlOiBhYnNRLCBsYWJlbDogYFx1MjIxMiAke2Fic1F9YCwgY2F0ZWdvcnk6ICdiYWxsYXN0JyB9LFxuICAgIHsga2luZDogJ2FkZCcsIHZhbHVlOiBhYnNRLCBsYWJlbDogYCsgJHthYnNRfWAsIGNhdGVnb3J5OiAnYmFsbGFzdCcgfSxcbiAgICB7IGtpbmQ6ICdkaXYnLCB2YWx1ZTogcCwgbGFiZWw6IGBcdTAwRjcgJHtwfWAsIGNhdGVnb3J5OiAnZmFjdG9yJyB9LFxuICAgIHsga2luZDogJ211bCcsIHZhbHVlOiBwLCBsYWJlbDogYFx1MDBENyAke3B9YCwgY2F0ZWdvcnk6ICdmYWN0b3InIH0sXG4gIF07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByZXNldEVxdWF0aW9uU3RhdGUoZXE6IEVxdWF0aW9uU3RhdGUpOiBFcXVhdGlvblN0YXRlIHtcbiAgcmV0dXJuIHtcbiAgICAuLi5lcSxcbiAgICBwOiBlcS5pbml0aWFsUCxcbiAgICBxOiBlcS5pbml0aWFsUSxcbiAgICByOiBlcS5pbml0aWFsUixcbiAgICBzdGVwOiAwLFxuICAgIHNpZ25SZXZlYWxlZDogIWVxLmVuY3J5cHRlZFNpZ24sXG4gICAgdGlsdGVkOiBmYWxzZSxcbiAgICB0aWx0RGlyOiAwLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYXBwbHlPcGVyYXRpb24oXG4gIGVxOiBFcXVhdGlvblN0YXRlLFxuICBhY3Rpb246IE9wZXJhdGlvbkFjdGlvbixcbiAgYm90aFNpZGVzOiBib29sZWFuXG4pOiBPcGVyYXRpb25SZXN1bHQge1xuICBpZiAoZXEuc3RlcCA9PT0gMikge1xuICAgIHJldHVybiB7XG4gICAgICBvazogdHJ1ZSxcbiAgICAgIHNvbHZlZDogdHJ1ZSxcbiAgICAgIHRpbHREaXI6IDAsXG4gICAgICBtZXNzYWdlOiAnRXF1YXRpb24gYWxyZWFkeSBzb2x2ZWQhJyxcbiAgICAgIG5leHRTdGF0ZTogZXEsXG4gICAgfTtcbiAgfVxuXG4gIGlmICghYm90aFNpZGVzKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIG9rOiBmYWxzZSxcbiAgICAgIHNvbHZlZDogZmFsc2UsXG4gICAgICB0aWx0RGlyOiAtMSxcbiAgICAgIG1lc3NhZ2U6ICdEb2NrIHRpbHRlZCEgVW5iYWxhbmNlZCBtb3ZlIFx1MjAxNCBhcHBseSB0aGUgaW52ZXJzZSBvcGVyYXRpb24gdG8gQk9USCBzaWRlcy4nLFxuICAgICAgbmV4dFN0YXRlOiB7XG4gICAgICAgIC4uLmVxLFxuICAgICAgICB0aWx0ZWQ6IHRydWUsXG4gICAgICAgIHRpbHREaXI6IC0xLFxuICAgICAgICBjbGVhblNvbHZlOiBmYWxzZSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIGNvbnN0IGFic1EgPSBNYXRoLmFicyhlcS5xKTtcblxuICAvLyBTVEVQIDA6IFR3byBvcGVyYXRpb25zIHJlbWFpbmluZ1xuICBpZiAoZXEuc3RlcCA9PT0gMCkge1xuICAgIGlmIChlcS5mb3JtID09PSAncHhfcGx1c19xJykge1xuICAgICAgLy8gTXVzdCBwZWVsIGNvbnN0YW50IGJhbGxhc3QgcSBmaXJzdCFcbiAgICAgIGNvbnN0IG5lZWRlZEtpbmQ6IE9wZXJhdGlvbkFjdGlvblsna2luZCddID0gZXEucSA+IDAgPyAnc3ViJyA6ICdhZGQnO1xuICAgICAgaWYgKGFjdGlvbi5raW5kID09PSBuZWVkZWRLaW5kICYmIGFjdGlvbi52YWx1ZSA9PT0gYWJzUSkge1xuICAgICAgICBjb25zdCBuZXh0UiA9IGVxLnEgPiAwID8gZXEuciAtIGFic1EgOiBlcS5yICsgYWJzUTtcbiAgICAgICAgY29uc3QgbmV4dDogRXF1YXRpb25TdGF0ZSA9IHtcbiAgICAgICAgICAuLi5lcSxcbiAgICAgICAgICBxOiAwLFxuICAgICAgICAgIHI6IG5leHRSLFxuICAgICAgICAgIHN0ZXA6IDEsXG4gICAgICAgICAgc2lnblJldmVhbGVkOiB0cnVlLFxuICAgICAgICAgIHRpbHRlZDogZmFsc2UsXG4gICAgICAgICAgdGlsdERpcjogMCxcbiAgICAgICAgfTtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBvazogdHJ1ZSxcbiAgICAgICAgICBzb2x2ZWQ6IGZhbHNlLFxuICAgICAgICAgIHRpbHREaXI6IDAsXG4gICAgICAgICAgbWVzc2FnZTogYEJhbGFuY2VkISBQZWVsZWQgJHtlcS5xID4gMCA/ICcrJyA6ICdcdTIyMTInfSR7YWJzUX0gYmFsbGFzdCBmcm9tIGJvdGggc2lkZXMuYCxcbiAgICAgICAgICBuZXh0U3RhdGU6IG5leHQsXG4gICAgICAgIH07XG4gICAgICB9XG5cbiAgICAgIGlmIChhY3Rpb24ua2luZCA9PT0gJ2RpdicpIHtcbiAgICAgICAgcmV0dXJuIHtcbiAgICAgICAgICBvazogZmFsc2UsXG4gICAgICAgICAgc29sdmVkOiBmYWxzZSxcbiAgICAgICAgICB0aWx0RGlyOiAxLFxuICAgICAgICAgIG1lc3NhZ2U6IGBEb2NrIHRpbHRlZCEgTG9vc2UgYmFsbGFzdCAoJHtlcS5xID4gMCA/ICcrJyA6ICdcdTIyMTInfSR7YWJzUX0pIGNyZWF0ZXMgYSBmcmFjdGlvbiBpZiB5b3UgZGl2aWRlIGJ5ICR7ZXEucH0gZmlyc3QuIFBlZWwgYmFsbGFzdCBmaXJzdCFgLFxuICAgICAgICAgIG5leHRTdGF0ZTogeyAuLi5lcSwgdGlsdGVkOiB0cnVlLCB0aWx0RGlyOiAxLCBjbGVhblNvbHZlOiBmYWxzZSB9LFxuICAgICAgICB9O1xuICAgICAgfVxuXG4gICAgICBpZiAoYWN0aW9uLmtpbmQgPT09ICdhZGQnIHx8IGFjdGlvbi5raW5kID09PSAnc3ViJykge1xuICAgICAgICByZXR1cm4ge1xuICAgICAgICAgIG9rOiBmYWxzZSxcbiAgICAgICAgICBzb2x2ZWQ6IGZhbHNlLFxuICAgICAgICAgIHRpbHREaXI6IC0xLFxuICAgICAgICAgIG1lc3NhZ2U6IGBEb2NrIHRpbHRlZCEgV3Jvbmcgc2lnbiBcdTIwMTQgdXNlIHRoZSBvcHBvc2l0ZSBvcGVyYXRpb24gdG8gY2FuY2VsIHRoZSAke2VxLnEgPiAwID8gJ3Bvc2l0aXZlIChvcmFuZ2UpJyA6ICduZWdhdGl2ZSAodGVhbCknfSBiYWxsYXN0LmAsXG4gICAgICAgICAgbmV4dFN0YXRlOiB7IC4uLmVxLCB0aWx0ZWQ6IHRydWUsIHRpbHREaXI6IC0xLCBjbGVhblNvbHZlOiBmYWxzZSB9LFxuICAgICAgICB9O1xuICAgICAgfVxuXG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogZmFsc2UsXG4gICAgICAgIHNvbHZlZDogZmFsc2UsXG4gICAgICAgIHRpbHREaXI6IDEsXG4gICAgICAgIG1lc3NhZ2U6IGBEb2NrIHRpbHRlZCEgTXVsdGlwbHlpbmcgbWFrZXMgdGhlIGxvYWQgaGVhdmllci4gVW5kbyB0aGUgbG9vc2UgYmFsbGFzdCBmaXJzdC5gLFxuICAgICAgICBuZXh0U3RhdGU6IHsgLi4uZXEsIHRpbHRlZDogdHJ1ZSwgdGlsdERpcjogMSwgY2xlYW5Tb2x2ZTogZmFsc2UgfSxcbiAgICAgIH07XG4gICAgfSBlbHNlIHtcbiAgICAgIC8vIGZvcm0gPT09ICdwX2dyb3VwX3hfcGx1c19xJzogTXVzdCBkaXZpZGUgb3V0ZXIgZ3JvdXBpbmcgZmFjdG9yIHAgZmlyc3QhXG4gICAgICBpZiAoYWN0aW9uLmtpbmQgPT09ICdkaXYnICYmIGFjdGlvbi52YWx1ZSA9PT0gZXEucCkge1xuICAgICAgICBjb25zdCBuZXh0UiA9IGVxLnIgLyBlcS5wO1xuICAgICAgICBjb25zdCBuZXh0OiBFcXVhdGlvblN0YXRlID0ge1xuICAgICAgICAgIC4uLmVxLFxuICAgICAgICAgIHA6IDEsXG4gICAgICAgICAgcjogbmV4dFIsXG4gICAgICAgICAgc3RlcDogMSxcbiAgICAgICAgICB0aWx0ZWQ6IGZhbHNlLFxuICAgICAgICAgIHRpbHREaXI6IDAsXG4gICAgICAgIH07XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgb2s6IHRydWUsXG4gICAgICAgICAgc29sdmVkOiBmYWxzZSxcbiAgICAgICAgICB0aWx0RGlyOiAwLFxuICAgICAgICAgIG1lc3NhZ2U6IGBCYWxhbmNlZCEgRGl2aWRlZCBib3RoIHNpZGVzIGJ5ICR7ZXEucH0gdG8gdW5zdHJhcCB0aGUgb3V0ZXIgZ3JvdXAuYCxcbiAgICAgICAgICBuZXh0U3RhdGU6IG5leHQsXG4gICAgICAgIH07XG4gICAgICB9XG5cbiAgICAgIGlmIChhY3Rpb24ua2luZCA9PT0gJ2FkZCcgfHwgYWN0aW9uLmtpbmQgPT09ICdzdWInKSB7XG4gICAgICAgIHJldHVybiB7XG4gICAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICAgIHNvbHZlZDogZmFsc2UsXG4gICAgICAgICAgdGlsdERpcjogMSxcbiAgICAgICAgICBtZXNzYWdlOiBgRG9jayB0aWx0ZWQhIE91dGVyIHN0cmFwICgke2VxLnB9XHUwMEQ3KSBsb2NrcyB0aGUgaW5uZXIgYmFsbGFzdCBcdTIwMTQgZGl2aWRlIGJvdGggc2lkZXMgYnkgJHtlcS5wfSBmaXJzdCFgLFxuICAgICAgICAgIG5leHRTdGF0ZTogeyAuLi5lcSwgdGlsdGVkOiB0cnVlLCB0aWx0RGlyOiAxLCBjbGVhblNvbHZlOiBmYWxzZSB9LFxuICAgICAgICB9O1xuICAgICAgfVxuXG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogZmFsc2UsXG4gICAgICAgIHNvbHZlZDogZmFsc2UsXG4gICAgICAgIHRpbHREaXI6IC0xLFxuICAgICAgICBtZXNzYWdlOiBgRG9jayB0aWx0ZWQhIE11bHRpcGx5aW5nIGluY3JlYXNlcyB0aGUgYnVuZGxlLiBEaXZpZGUgYm90aCBzaWRlcyBieSAke2VxLnB9IHRvIHVuc3RyYXAgaXQuYCxcbiAgICAgICAgbmV4dFN0YXRlOiB7IC4uLmVxLCB0aWx0ZWQ6IHRydWUsIHRpbHREaXI6IC0xLCBjbGVhblNvbHZlOiBmYWxzZSB9LFxuICAgICAgfTtcbiAgICB9XG4gIH1cblxuICAvLyBTVEVQIDE6IE9uZSBvcGVyYXRpb24gcmVtYWluaW5nXG4gIGlmIChlcS5wID4gMSkge1xuICAgIC8vIFJlbWFpbmluZyBmb3JtOiBwKnggPSByXG4gICAgaWYgKGFjdGlvbi5raW5kID09PSAnZGl2JyAmJiBhY3Rpb24udmFsdWUgPT09IGVxLnApIHtcbiAgICAgIGNvbnN0IG5leHRSID0gZXEuciAvIGVxLnA7XG4gICAgICBjb25zdCBuZXh0OiBFcXVhdGlvblN0YXRlID0ge1xuICAgICAgICAuLi5lcSxcbiAgICAgICAgcDogMSxcbiAgICAgICAgcjogbmV4dFIsXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIHNpZ25SZXZlYWxlZDogdHJ1ZSxcbiAgICAgICAgdGlsdGVkOiBmYWxzZSxcbiAgICAgICAgdGlsdERpcjogMCxcbiAgICAgIH07XG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogdHJ1ZSxcbiAgICAgICAgc29sdmVkOiB0cnVlLFxuICAgICAgICB0aWx0RGlyOiAwLFxuICAgICAgICBtZXNzYWdlOiBgU29sdmVkISB4ID0gJHtuZXh0Un0gXHUyMDE0IExvY2tpbmcgY2FyZ28gaW50byBkb2NreWFyZCFgLFxuICAgICAgICBuZXh0U3RhdGU6IG5leHQsXG4gICAgICB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgb2s6IGZhbHNlLFxuICAgICAgc29sdmVkOiBmYWxzZSxcbiAgICAgIHRpbHREaXI6IDEsXG4gICAgICBtZXNzYWdlOiBgRG9jayB0aWx0ZWQhICR7ZXEucH0gbXlzdGVyeSBjcmF0ZXMgcmVtYWluIFx1MjAxNCBkaXZpZGUgYm90aCBzaWRlcyBieSAke2VxLnB9IHRvIGlzb2xhdGUgeC5gLFxuICAgICAgbmV4dFN0YXRlOiB7IC4uLmVxLCB0aWx0ZWQ6IHRydWUsIHRpbHREaXI6IDEsIGNsZWFuU29sdmU6IGZhbHNlIH0sXG4gICAgfTtcbiAgfSBlbHNlIHtcbiAgICAvLyBSZW1haW5pbmcgZm9ybTogeCArIHEgPSByXG4gICAgY29uc3QgbmVlZGVkS2luZDogT3BlcmF0aW9uQWN0aW9uWydraW5kJ10gPSBlcS5xID4gMCA/ICdzdWInIDogJ2FkZCc7XG4gICAgaWYgKGFjdGlvbi5raW5kID09PSBuZWVkZWRLaW5kICYmIGFjdGlvbi52YWx1ZSA9PT0gYWJzUSkge1xuICAgICAgY29uc3QgbmV4dFIgPSBlcS5xID4gMCA/IGVxLnIgLSBhYnNRIDogZXEuciArIGFic1E7XG4gICAgICBjb25zdCBuZXh0OiBFcXVhdGlvblN0YXRlID0ge1xuICAgICAgICAuLi5lcSxcbiAgICAgICAgcTogMCxcbiAgICAgICAgcjogbmV4dFIsXG4gICAgICAgIHN0ZXA6IDIsXG4gICAgICAgIHNpZ25SZXZlYWxlZDogdHJ1ZSxcbiAgICAgICAgdGlsdGVkOiBmYWxzZSxcbiAgICAgICAgdGlsdERpcjogMCxcbiAgICAgIH07XG4gICAgICByZXR1cm4ge1xuICAgICAgICBvazogdHJ1ZSxcbiAgICAgICAgc29sdmVkOiB0cnVlLFxuICAgICAgICB0aWx0RGlyOiAwLFxuICAgICAgICBtZXNzYWdlOiBgU29sdmVkISB4ID0gJHtuZXh0Un0gXHUyMDE0IExvY2tpbmcgY2FyZ28gaW50byBkb2NreWFyZCFgLFxuICAgICAgICBuZXh0U3RhdGU6IG5leHQsXG4gICAgICB9O1xuICAgIH1cbiAgICByZXR1cm4ge1xuICAgICAgb2s6IGZhbHNlLFxuICAgICAgc29sdmVkOiBmYWxzZSxcbiAgICAgIHRpbHREaXI6IC0xLFxuICAgICAgbWVzc2FnZTogYERvY2sgdGlsdGVkISBVbmRvIHRoZSByZW1haW5pbmcgJHtlcS5xID4gMCA/ICdwb3NpdGl2ZSAoKyknIDogJ25lZ2F0aXZlIChcdTIyMTIpJ30gYmFsbGFzdCB0byBpc29sYXRlIHguYCxcbiAgICAgIG5leHRTdGF0ZTogeyAuLi5lcSwgdGlsdGVkOiB0cnVlLCB0aWx0RGlyOiAtMSwgY2xlYW5Tb2x2ZTogZmFsc2UgfSxcbiAgICB9O1xuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjbGljaydcbiAgfCAnY3JhbmVfaHVtJ1xuICB8ICdjbGFuaydcbiAgfCAnYmFsYW5jZV9jaGltZSdcbiAgfCAndGlsdF9idXp6J1xuICB8ICdjYXJnb19sb2NrJ1xuICB8ICdzaGlwX2hvcm4nXG4gIHwgJ3Jlc2V0JztcblxuY29uc3QgQVVESU9fVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vaGFyYm9yX2JnbS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgY3JhbmVfaHVtOiAnYXNzZXRzL2F1ZGlvL3NmeF9jcmFuZV9odW0ud2F2JyxcbiAgY2xhbms6ICdhc3NldHMvYXVkaW8vc2Z4X2NsYW5rLndhdicsXG4gIGJhbGFuY2VfY2hpbWU6ICdhc3NldHMvYXVkaW8vc2Z4X2JhbGFuY2VfY2hpbWUud2F2JyxcbiAgdGlsdF9idXp6OiAnYXNzZXRzL2F1ZGlvL3NmeF90aWx0X2J1enoud2F2JyxcbiAgY2FyZ29fbG9jazogJ2Fzc2V0cy9hdWRpby9zZnhfY2FyZ29fbG9jay53YXYnLFxuICBzaGlwX2hvcm46ICdhc3NldHMvYXVkaW8vc2Z4X3NoaXBfaG9ybi53YXYnLFxuICByZXNldDogJ2Fzc2V0cy9hdWRpby9zZnhfcmVzZXQud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBIYXJib3JBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdoYXJib3JfYmFsYW5jZV9jcmFuZV9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQwLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGFzeW5jIHByZWxvYWQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoQVVESU9fVFJBQ0tTKTtcbiAgICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEF1ZGlvIGRlY29kZSBjYW4gZmFpbCBpbiBoZWFkbGVzcy9uby1hdWRpbyBlbnZpcm9ubWVudHM7IGZhaWwgc2lsZW50bHlcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB2b2lkIHRoaXMucHJlbG9hZCgpLnRoZW4oKCkgPT4ge1xuICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheVNmeChrZXk6IFNmeEtleSwgdm9sdW1lID0gMS4wKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCB7IHZvbHVtZSwgaml0dGVyOiAwLjA0IH0pO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cblxuICBwdWJsaWMgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5tZ3IuaXNNdXRlZCgpO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgRXF1YXRpb25TdGF0ZSwgT3BlcmF0aW9uQWN0aW9uLCBTaGlwV2F2ZUNvbmZpZyB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgZm9ybWF0RXF1YXRpb24sIGdldE9wZXJhdGlvbkNob2ljZXMgfSBmcm9tICcuL2VxdWF0aW9ucyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgVUlIYW5kbGVycyB7XG4gIG9uU3RhcnQ6ICgpID0+IHZvaWQ7XG4gIG9uUGxheUFnYWluOiAoKSA9PiB2b2lkO1xuICBvblNlbGVjdE9wOiAoYWN0aW9uOiBPcGVyYXRpb25BY3Rpb24pID0+IHZvaWQ7XG4gIG9uUXVpY2tSZXNldDogKCkgPT4gdm9pZDtcbiAgb25Ub2dnbGVNb2RlOiAoKSA9PiB2b2lkO1xuICBvblRvZ2dsZU11dGU6ICgpID0+IGJvb2xlYW47XG59XG5cbmV4cG9ydCBjbGFzcyBIYXJib3JVSSB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1tYXJ5T3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW1tYXJ5LW92ZXJsYXknKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5QbGF5QWdhaW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXBsYXktYWdhaW4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGh1ZFRvcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdG9wJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkU2hpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2hpcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFByb2dyZXNzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1wcm9ncmVzcycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRpbWVyUGlsbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtdGltZXItcGlsbCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFRpbWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aW1lcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuUmVzZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlc2V0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgYmFubmVyV3JhcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdiYW5uZXItd3JhcCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVxQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxdWF0aW9uLWJhbm5lcicpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGVxVGV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcXVhdGlvbi10ZXh0JykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZXFTdWIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZXF1YXRpb24tc3ViJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgZmVlZGJhY2tCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stYmFubmVyJykgYXMgSFRNTEVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb250cm9sQ29uc29sZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdjb250cm9sLWNvbnNvbGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RlVG9nZ2xlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtdG9nZ2xlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgbW9kZUxhYmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtbGFiZWwnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtb2RlU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ21vZGUtc3ViJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb3BzUm93ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ29wcy1yb3cnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIHNoaXBCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpcC1iYW5uZXInKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzaGlwQmFubmVyVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc2hpcC1iYW5uZXItdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzaGlwQmFubmVyU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3NoaXAtYmFubmVyLXN1YicpIGFzIEhUTUxFbGVtZW50O1xuXG4gIHByaXZhdGUgc3VtQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VtbWFyeS1iYWRnZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktdGl0bGUnKSBhcyBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdW1EZXNjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bW1hcnktZGVzYycpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zY29yZScpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHN1bVNvbHZlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdW0tc29sdmVkJykgYXMgSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgc3VtU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1bS1zdHJlYWsnKSBhcyBIVE1MRWxlbWVudDtcblxuICBwcml2YXRlIGN1cnJlbnRPcHM6IE9wZXJhdGlvbkFjdGlvbltdID0gW107XG4gIHByaXZhdGUgaGFuZGxlcnM6IFVJSGFuZGxlcnM7XG4gIHByaXZhdGUgc2hpcEJhbm5lclRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBmZWVkYmFja1RpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBvcHNEaXNhYmxlZCA9IGZhbHNlO1xuICBwcml2YXRlIHJlYWR5ID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoaGFuZGxlcnM6IFVJSGFuZGxlcnMpIHtcbiAgICB0aGlzLmhhbmRsZXJzID0gaGFuZGxlcnM7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKCF0aGlzLnJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uU3RhcnQoKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuUGxheUFnYWluLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVycy5vblBsYXlBZ2FpbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXNldC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25RdWlja1Jlc2V0KCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLm1vZGVUb2dnbGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTW9kZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmhhbmRsZXJzLm9uVG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5zZXRNdXRlZEljb24obXV0ZWQpO1xuICAgIH0pO1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmhhbmRsZUtleURvd24pO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVLZXlEb3duID0gKGU6IEtleWJvYXJkRXZlbnQpOiB2b2lkID0+IHtcbiAgICBpZiAoIXRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIGlmICh0aGlzLnJlYWR5ICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMub25TdGFydCgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICghdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuY29udGFpbnMoJ2hpZGRlbicpKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuaGFuZGxlcnMub25QbGF5QWdhaW4oKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICB0aGlzLmhhbmRsZXJzLm9uUXVpY2tSZXNldCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgIGNvbnN0IG11dGVkID0gdGhpcy5oYW5kbGVycy5vblRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuc2V0TXV0ZWRJY29uKG11dGVkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5vcHNEaXNhYmxlZCkgcmV0dXJuO1xuXG4gICAgY29uc3QgaWR4ID0gcGFyc2VJbnQoZS5rZXksIDEwKSAtIDE7XG4gICAgaWYgKGlkeCA+PSAwICYmIGlkeCA8IHRoaXMuY3VycmVudE9wcy5sZW5ndGgpIHtcbiAgICAgIHRoaXMuaGFuZGxlcnMub25TZWxlY3RPcCh0aGlzLmN1cnJlbnRPcHNbaWR4XSk7XG4gICAgfVxuICB9O1xuXG4gIHB1YmxpYyBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLnJlYWR5ID0gdHJ1ZTtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdMQVVOQ0ggQ1JBTkUnO1xuICB9XG5cbiAgcHVibGljIHNldE11dGVkSWNvbihtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgfVxuXG4gIHB1YmxpYyBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJhbm5lcldyYXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb250cm9sQ29uc29sZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNoaXBCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gIH1cblxuICBwdWJsaWMgc2hvd1BsYXlpbmcoKTogdm9pZCB7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdW1tYXJ5T3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJhbm5lcldyYXAuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb250cm9sQ29uc29sZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHB1YmxpYyBzaG93U3VtbWFyeShvcHRzOiB7XG4gICAgd29uOiBib29sZWFuO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgc29sdmVkOiBudW1iZXI7XG4gICAgdG90YWw6IG51bWJlcjtcbiAgICBiZXN0U3RyZWFrOiBudW1iZXI7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFRvcC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmJhbm5lcldyYXAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5jb250cm9sQ29uc29sZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnNoaXBCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICB0aGlzLnN1bUJhZGdlLnRleHRDb250ZW50ID0gb3B0cy53b24gPyAnUE9SVCBTSElGVCBDT01QTEVURScgOiAnU0hJRlQgVElNRU9VVCc7XG4gICAgdGhpcy5zdW1UaXRsZS5pbm5lckhUTUwgPSBvcHRzLndvblxuICAgICAgPyAnSGFyYm9yIDxzcGFuPk1hbmlmZXN0IENsZWFyZWQhPC9zcGFuPidcbiAgICAgIDogJ1NwZWVkIEJhcmdlIDxzcGFuPkRlcGFydGVkITwvc3Bhbj4nO1xuICAgIHRoaXMuc3VtRGVzYy50ZXh0Q29udGVudCA9IG9wdHMud29uXG4gICAgICA/ICdFdmVyeSBjYXJnbyBzaGlwIHdhcyB1bnBhY2tlZCBhbmQgY291bnRlcmJhbGFuY2VkIHdpdGggcHJlY2lzaW9uLidcbiAgICAgIDogYFlvdSB1bnBhY2tlZCAke29wdHMuc29sdmVkfSBvZiAke29wdHMudG90YWx9IGNhcmdvIGNvbnRhaW5lcnMgYmVmb3JlIHRoZSBiYXJnZSB0aW1lciBleHBpcmVkLmA7XG5cbiAgICB0aGlzLnN1bVNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKG9wdHMuc2NvcmUpO1xuICAgIHRoaXMuc3VtU29sdmVkLnRleHRDb250ZW50ID0gYCR7b3B0cy5zb2x2ZWR9LyR7b3B0cy50b3RhbH1gO1xuICAgIHRoaXMuc3VtU3RyZWFrLnRleHRDb250ZW50ID0gU3RyaW5nKG9wdHMuYmVzdFN0cmVhayk7XG5cbiAgICB0aGlzLnN1bW1hcnlPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICB9XG5cbiAgcHVibGljIHVwZGF0ZUh1ZChvcHRzOiB7XG4gICAgc2hpcEluZGV4OiBudW1iZXI7XG4gICAgc2hpcFRvdGFsOiBudW1iZXI7XG4gICAgd2F2ZTogU2hpcFdhdmVDb25maWc7XG4gICAgZXFJbmRleDogbnVtYmVyO1xuICAgIHNjb3JlOiBudW1iZXI7XG4gICAgc3RyZWFrOiBudW1iZXI7XG4gICAgdGltZXJTZWM6IG51bWJlciB8IG51bGw7XG4gIH0pOiB2b2lkIHtcbiAgICB0aGlzLmh1ZFNoaXAudGV4dENvbnRlbnQgPSBgU0hJUCAke29wdHMuc2hpcEluZGV4ICsgMX0vJHtvcHRzLnNoaXBUb3RhbH0gXHUwMEI3ICR7b3B0cy53YXZlLm5hbWV9YDtcbiAgICB0aGlzLmh1ZFByb2dyZXNzLnRleHRDb250ZW50ID0gYCR7b3B0cy5lcUluZGV4ICsgMX0vJHtvcHRzLndhdmUuZXF1YXRpb25zQ291bnR9YDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKG9wdHMuc2NvcmUpO1xuICAgIHRoaXMuaHVkU3RyZWFrLnRleHRDb250ZW50ID0gYCR7b3B0cy5zdHJlYWt9XHUwMEQ3YDtcblxuICAgIGlmIChvcHRzLnRpbWVyU2VjICE9PSBudWxsKSB7XG4gICAgICB0aGlzLmh1ZFRpbWVyUGlsbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIGNvbnN0IHNlY3MgPSBNYXRoLm1heCgwLCBNYXRoLmNlaWwob3B0cy50aW1lclNlYykpO1xuICAgICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IGAke3NlY3N9c2A7XG4gICAgICB0aGlzLmh1ZFRpbWVyLmNsYXNzTGlzdC50b2dnbGUoJ2RhbmdlcicsIHNlY3MgPD0gMTIpO1xuICAgICAgdGhpcy5odWRUaW1lci5jbGFzc0xpc3QudG9nZ2xlKCdhbWJlcicsIHNlY3MgPiAxMik7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkVGltZXJQaWxsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVNb2RlKGJvdGhTaWRlczogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMubW9kZVRvZ2dsZS5jbGFzc0xpc3QudG9nZ2xlKCdvbmUtc2lkZScsICFib3RoU2lkZXMpO1xuICAgIHRoaXMubW9kZUxhYmVsLnRleHRDb250ZW50ID0gYm90aFNpZGVzID8gJ0JPVEggU0lERVMnIDogJ0xFRlQgT05MWSc7XG4gICAgdGhpcy5tb2RlU3ViLnRleHRDb250ZW50ID0gYm90aFNpZGVzID8gJ0JBTEFOQ0VEJyA6ICdVTkJBTEFOQ0VEISc7XG4gIH1cblxuICBwdWJsaWMgdXBkYXRlRXF1YXRpb24oZXE6IEVxdWF0aW9uU3RhdGUsIG9wc0Rpc2FibGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5vcHNEaXNhYmxlZCA9IG9wc0Rpc2FibGVkO1xuICAgIHRoaXMuZXFUZXh0LnRleHRDb250ZW50ID0gZm9ybWF0RXF1YXRpb24oZXEpO1xuXG4gICAgdGhpcy5lcUJhbm5lci5jbGFzc0xpc3QudG9nZ2xlKCd0aWx0ZWQnLCBlcS50aWx0ZWQpO1xuICAgIHRoaXMuZXFCYW5uZXIuY2xhc3NMaXN0LnRvZ2dsZSgnc29sdmVkJywgZXEuc3RlcCA9PT0gMik7XG4gICAgdGhpcy5idG5SZXNldC5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzZScsIGVxLnRpbHRlZCk7XG5cbiAgICBpZiAoZXEuc3RlcCA9PT0gMikge1xuICAgICAgdGhpcy5lcVN1Yi50ZXh0Q29udGVudCA9ICdTT0xWRUQhIExPQ0tJTkcgQ0FSR08gSU5UTyBET0NLWUFSRCc7XG4gICAgfSBlbHNlIGlmIChlcS5lbmNyeXB0ZWRTaWduICYmICFlcS5zaWduUmV2ZWFsZWQpIHtcbiAgICAgIHRoaXMuZXFTdWIudGV4dENvbnRlbnQgPSBgU1RFUCAke2VxLnN0ZXAgKyAxfSBPRiAyIFx1MDBCNyBFTkNSWVBURUQgU0lHTiBcdTIwMTQgQ0hFQ0sgQ1JBVEUgQ09MT1IgKE9SQU5HRSArIC8gVEVBTCBcdTIyMTIpYDtcbiAgICB9IGVsc2UgaWYgKGVxLnN0ZXAgPT09IDApIHtcbiAgICAgIHRoaXMuZXFTdWIudGV4dENvbnRlbnQgPSAnU1RFUCAxIE9GIDIgXHUwMEI3IFBFRUwgT1VURVIgTEFZRVIgRlJPTSBCT1RIIFNJREVTJztcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lcVN1Yi50ZXh0Q29udGVudCA9ICdTVEVQIDIgT0YgMiBcdTAwQjcgSVNPTEFURSBNWVNURVJZIENSQVRFICh4KSc7XG4gICAgfVxuXG4gICAgdGhpcy5jdXJyZW50T3BzID0gZ2V0T3BlcmF0aW9uQ2hvaWNlcyhlcSk7XG4gICAgdGhpcy5vcHNSb3cuaW5uZXJIVE1MID0gJyc7XG5cbiAgICB0aGlzLmN1cnJlbnRPcHMuZm9yRWFjaCgob3AsIGlkeCkgPT4ge1xuICAgICAgY29uc3QgYnRuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnYnV0dG9uJyk7XG4gICAgICBidG4udHlwZSA9ICdidXR0b24nO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBvcC1idG4gJHtvcC5jYXRlZ29yeSA9PT0gJ2JhbGxhc3QnID8gJ2JhbGxhc3Qtb3AnIDogJ2ZhY3Rvci1vcCd9YDtcbiAgICAgIGJ0bi5kaXNhYmxlZCA9IG9wc0Rpc2FibGVkO1xuICAgICAgYnRuLmlubmVySFRNTCA9IGA8c3Bhbj4ke29wLmxhYmVsfTwvc3Bhbj48c3BhbiBjbGFzcz1cIm9wLWtleVwiPlske2lkeCArIDF9XTwvc3Bhbj5gO1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBpZiAoIXRoaXMub3BzRGlzYWJsZWQpIHtcbiAgICAgICAgICB0aGlzLmhhbmRsZXJzLm9uU2VsZWN0T3Aob3ApO1xuICAgICAgICB9XG4gICAgICB9KTtcbiAgICAgIHRoaXMub3BzUm93LmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgc2hvd0ZlZWRiYWNrKHRleHQ6IHN0cmluZywgdG9uZTogJ29rJyB8ICd3YXJuJyB8ICduZXV0cmFsJyA9ICduZXV0cmFsJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIudGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnb2snLCAnd2FybicpO1xuICAgIGlmICh0b25lID09PSAnb2snKSB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ29rJyk7XG4gICAgaWYgKHRvbmUgPT09ICd3YXJuJykgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCd3YXJuJyk7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCd2aXNpYmxlJyk7XG5cbiAgICBpZiAodGhpcy5mZWVkYmFja1RpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuZmVlZGJhY2tUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuZmVlZGJhY2tUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgndmlzaWJsZScpO1xuICAgIH0sIDM2MDApO1xuICB9XG5cbiAgcHVibGljIHNob3dTaGlwQXJyaXZhbCh3YXZlOiBTaGlwV2F2ZUNvbmZpZyk6IHZvaWQge1xuICAgIHRoaXMuc2hpcEJhbm5lclRpdGxlLnRleHRDb250ZW50ID0gYCR7d2F2ZS5uYW1lLnRvVXBwZXJDYXNlKCl9IEFSUklWSU5HYDtcbiAgICB0aGlzLnNoaXBCYW5uZXJTdWIudGV4dENvbnRlbnQgPSB3YXZlLnN1YnRpdGxlO1xuICAgIHRoaXMuc2hpcEJhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGlmICh0aGlzLnNoaXBCYW5uZXJUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLnNoaXBCYW5uZXJUaW1lcik7XG4gICAgfVxuICAgIHRoaXMuc2hpcEJhbm5lclRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdGhpcy5zaGlwQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0sIDE1MDApO1xuICB9XG5cbiAgcHVibGljIGhpZGVTaGlwQXJyaXZhbCgpOiB2b2lkIHtcbiAgICB0aGlzLnNoaXBCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgaWYgKHRoaXMuc2hpcEJhbm5lclRpbWVyICE9PSBudWxsKSB7XG4gICAgICB3aW5kb3cuY2xlYXJUaW1lb3V0KHRoaXMuc2hpcEJhbm5lclRpbWVyKTtcbiAgICAgIHRoaXMuc2hpcEJhbm5lclRpbWVyID0gbnVsbDtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgZGVzdHJveSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMuaGFuZGxlS2V5RG93bik7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCLE1BQUFBLGlCQUFtQjs7O0FDQW5CLHNCQUFtQjs7O0FDRVosTUFBTSxhQUErQjtBQUFBLElBQzFDO0FBQUEsTUFDRSxJQUFJO0FBQUEsTUFDSixNQUFNO0FBQUEsTUFDTixVQUFVO0FBQUEsTUFDVixXQUFXO0FBQUEsTUFDWCxnQkFBZ0I7QUFBQSxJQUNsQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLGdCQUFnQjtBQUFBLE1BQ2hCLGNBQWM7QUFBQSxJQUNoQjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE1BQU07QUFBQSxNQUNOLFVBQVU7QUFBQSxNQUNWLFdBQVc7QUFBQSxNQUNYLGdCQUFnQjtBQUFBLE1BQ2hCLFdBQVc7QUFBQSxJQUNiO0FBQUEsRUFDRjtBQUVBLE1BQUksV0FBVztBQUVmLFdBQVMsUUFBUSxLQUFhLEtBQXFCO0FBQ2pELFdBQU8sS0FBSyxNQUFNLEtBQUssT0FBTyxLQUFLLE1BQU0sTUFBTSxFQUFFLElBQUk7QUFBQSxFQUN2RDtBQUVBLFdBQVMsU0FBWSxLQUFzQjtBQUN6QyxXQUFPLElBQUksS0FBSyxNQUFNLEtBQUssT0FBTyxJQUFJLElBQUksTUFBTSxDQUFDO0FBQUEsRUFDbkQ7QUFFTyxXQUFTLGlCQUFpQixNQUFvQixXQUFtQztBQUN0RixVQUFNLElBQUksU0FBUyxDQUFDLEdBQUcsR0FBRyxHQUFHLENBQUMsQ0FBQztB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
