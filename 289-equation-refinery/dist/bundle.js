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

  // ../tmp/pf-build-phaser-shim-4m7Fjm/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-4m7Fjm/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.js
  var require_eventemitter3 = __commonJS({
    "../home/sandbox/node_modules/eventemitter3/index.js"(exports, module) {
      "use strict";
      var has = Object.prototype.hasOwnProperty;
      var prefix = "~";
      function Events() {
      }
      if (Object.create) {
        Events.prototype = /* @__PURE__ */ Object.create(null);
        if (!new Events().__proto__) prefix = false;
      }
      function EE(fn, context, once) {
        this.fn = fn;
        this.context = context;
        this.once = once || false;
      }
      function addListener(emitter, event, fn, context, once) {
        if (typeof fn !== "function") {
          throw new TypeError("The listener must be a function");
        }
        var listener = new EE(fn, context || emitter, once), evt = prefix ? prefix + event : event;
        if (!emitter._events[evt]) emitter._events[evt] = listener, emitter._eventsCount++;
        else if (!emitter._events[evt].fn) emitter._events[evt].push(listener);
        else emitter._events[evt] = [emitter._events[evt], listener];
        return emitter;
      }
      function clearEvent(emitter, evt) {
        if (--emitter._eventsCount === 0) emitter._events = new Events();
        else delete emitter._events[evt];
      }
      function EventEmitter2() {
        this._events = new Events();
        this._eventsCount = 0;
      }
      EventEmitter2.prototype.eventNames = function eventNames() {
        var names = [], events, name;
        if (this._eventsCount === 0) return names;
        for (name in events = this._events) {
          if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
        }
        if (Object.getOwnPropertySymbols) {
          return names.concat(Object.getOwnPropertySymbols(events));
        }
        return names;
      };
      EventEmitter2.prototype.listeners = function listeners(event) {
        var evt = prefix ? prefix + event : event, handlers = this._events[evt];
        if (!handlers) return [];
        if (handlers.fn) return [handlers.fn];
        for (var i = 0, l = handlers.length, ee = new Array(l); i < l; i++) {
          ee[i] = handlers[i].fn;
        }
        return ee;
      };
      EventEmitter2.prototype.listenerCount = function listenerCount(event) {
        var evt = prefix ? prefix + event : event, listeners = this._events[evt];
        if (!listeners) return 0;
        if (listeners.fn) return 1;
        return listeners.length;
      };
      EventEmitter2.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return false;
        var listeners = this._events[evt], len = arguments.length, args, i;
        if (listeners.fn) {
          if (listeners.once) this.removeListener(event, listeners.fn, void 0, true);
          switch (len) {
            case 1:
              return listeners.fn.call(listeners.context), true;
            case 2:
              return listeners.fn.call(listeners.context, a1), true;
            case 3:
              return listeners.fn.call(listeners.context, a1, a2), true;
            case 4:
              return listeners.fn.call(listeners.context, a1, a2, a3), true;
            case 5:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
            case 6:
              return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
          }
          for (i = 1, args = new Array(len - 1); i < len; i++) {
            args[i - 1] = arguments[i];
          }
          listeners.fn.apply(listeners.context, args);
        } else {
          var length = listeners.length, j;
          for (i = 0; i < length; i++) {
            if (listeners[i].once) this.removeListener(event, listeners[i].fn, void 0, true);
            switch (len) {
              case 1:
                listeners[i].fn.call(listeners[i].context);
                break;
              case 2:
                listeners[i].fn.call(listeners[i].context, a1);
                break;
              case 3:
                listeners[i].fn.call(listeners[i].context, a1, a2);
                break;
              case 4:
                listeners[i].fn.call(listeners[i].context, a1, a2, a3);
                break;
              default:
                if (!args) for (j = 1, args = new Array(len - 1); j < len; j++) {
                  args[j - 1] = arguments[j];
                }
                listeners[i].fn.apply(listeners[i].context, args);
            }
          }
        }
        return true;
      };
      EventEmitter2.prototype.on = function on(event, fn, context) {
        return addListener(this, event, fn, context, false);
      };
      EventEmitter2.prototype.once = function once(event, fn, context) {
        return addListener(this, event, fn, context, true);
      };
      EventEmitter2.prototype.removeListener = function removeListener(event, fn, context, once) {
        var evt = prefix ? prefix + event : event;
        if (!this._events[evt]) return this;
        if (!fn) {
          clearEvent(this, evt);
          return this;
        }
        var listeners = this._events[evt];
        if (listeners.fn) {
          if (listeners.fn === fn && (!once || listeners.once) && (!context || listeners.context === context)) {
            clearEvent(this, evt);
          }
        } else {
          for (var i = 0, events = [], length = listeners.length; i < length; i++) {
            if (listeners[i].fn !== fn || once && !listeners[i].once || context && listeners[i].context !== context) {
              events.push(listeners[i]);
            }
          }
          if (events.length) this._events[evt] = events.length === 1 ? events[0] : events;
          else clearEvent(this, evt);
        }
        return this;
      };
      EventEmitter2.prototype.removeAllListeners = function removeAllListeners(event) {
        var evt;
        if (event) {
          evt = prefix ? prefix + event : event;
          if (this._events[evt]) clearEvent(this, evt);
        } else {
          this._events = new Events();
          this._eventsCount = 0;
        }
        return this;
      };
      EventEmitter2.prototype.off = EventEmitter2.prototype.removeListener;
      EventEmitter2.prototype.addListener = EventEmitter2.prototype.on;
      EventEmitter2.prefixed = prefix;
      EventEmitter2.EventEmitter = EventEmitter2;
      if ("undefined" !== typeof module) {
        module.exports = EventEmitter2;
      }
    }
  });

  // src/main.ts
  var import_phaser2 = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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
    unlocked = false;
    loaded = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "eq_refinery_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/lab_bgm.mp3",
        distribute: "assets/audio/sfx_distribute.wav",
        combine: "assets/audio/sfx_combine.wav",
        valve: "assets/audio/sfx_valve.wav",
        success: "assets/audio/sfx_success.wav",
        error: "assets/audio/sfx_error.wav",
        pipe_click: "assets/audio/sfx_pipe_click.wav",
        vent_clear: "assets/audio/sfx_vent_clear.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.unlocked) {
        this.unlocked = true;
        void this.preload().then(() => {
          this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
        });
      } else {
        this.mgr.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 300 });
      }
    }
    play(key, volume = 0.85) {
      if (!this.unlocked) return;
      this.mgr.playSfx(key, { volume, jitter: 0.04 });
    }
    toggleMute() {
      this.mgr.toggleMute();
      return this.mgr.isMuted();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };

  // src/scenes/LabScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var LabScene = class extends import_phaser.default.Scene {
    bus;
    bg;
    leftChamber;
    rightChamber;
    leftValve;
    rightValve;
    leftLamp;
    rightLamp;
    leftGlow;
    rightGlow;
    conduitGfx;
    bubbles = [];
    pressure = 0;
    alarmPhase = 0;
    valveSpinVel = 0;
    puzzleActive = false;
    onDistribute = () => this.burstChambers(12616956, 16);
    onCombine = () => this.burstChambers(2282478, 14);
    onValve = () => {
      this.valveSpinVel = 10.5;
      this.burstChambers(3718648, 18);
    };
    onRouteSuccess = () => {
      this.valveSpinVel = 14;
      this.burstChambers(3462041, 28);
    };
    onRouteError = () => {
      this.cameras.main.shake(260, 8e-3);
      this.burstChambers(15680580, 24);
    };
    onPressureChange = (p) => {
      this.pressure = import_phaser.default.Math.Clamp(p, 0, 100);
    };
    onPuzzleState = (active) => {
      this.puzzleActive = active;
    };
    onResizeBound = (gameSize) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    constructor() {
      super({ key: "LabScene" });
    }
    setBus(bus) {
      this.bus = bus;
    }
    preload() {
      this.load.image("lab_bg", "assets/backgrounds/lab_bg.png");
      this.load.image("glass_chamber", "assets/sprites/glass_chamber.png");
      this.load.image("valve_wheel", "assets/sprites/valve_wheel.png");
      this.load.image("warning_lamp", "assets/sprites/warning_lamp.png");
    }
    create() {
      this.pressure = 0;
      this.alarmPhase = 0;
      this.valveSpinVel = 0;
      this.puzzleActive = false;
      this.bubbles = [];
      this.bg = this.add.image(0, 0, "lab_bg").setOrigin(0.5);
      this.conduitGfx = this.add.graphics();
      this.leftChamber = this.add.image(0, 0, "glass_chamber").setOrigin(0.5).setAlpha(0.72);
      this.rightChamber = this.add.image(0, 0, "glass_chamber").setOrigin(0.5).setAlpha(0.72);
      this.leftValve = this.add.image(0, 0, "valve_wheel").setOrigin(0.5);
      this.rightValve = this.add.image(0, 0, "valve_wheel").setOrigin(0.5);
      this.leftGlow = this.add.circle(0, 0, 95, 15680580, 0).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.rightGlow = this.add.circle(0, 0, 95, 15680580, 0).setBlendMode(import_phaser.default.BlendModes.ADD);
      this.leftLamp = this.add.image(0, 0, "warning_lamp").setOrigin(0.5, 0.15);
      this.rightLamp = this.add.image(0, 0, "warning_lamp").setOrigin(0.5, 0.15);
      for (let i = 0; i < 18; i++) {
        const side = i < 9 ? "left" : "right";
        const color = side === "left" ? 2282478 : 16498468;
        const r = import_phaser.default.Math.Between(3, 7);
        const baseAlpha = import_phaser.default.Math.FloatBetween(0.25, 0.65);
        const gfx = this.add.circle(0, 0, r, color, baseAlpha).setBlendMode(import_phaser.default.BlendModes.ADD);
        this.bubbles.push({
          gfx,
          side,
          relX: import_phaser.default.Math.FloatBetween(-0.28, 0.28),
          relY: import_phaser.default.Math.FloatBetween(-0.34, 0.34),
          speed: import_phaser.default.Math.FloatBetween(0.14, 0.32),
          baseAlpha
        });
      }
      this.layoutScene(this.scale.width, this.scale.height);
      this.scale.on("resize", this.onResizeBound);
      if (this.bus) {
        this.bus.on("fx:distribute", this.onDistribute);
        this.bus.on("fx:combine", this.onCombine);
        this.bus.on("fx:valve", this.onValve);
        this.bus.on("fx:route-success", this.onRouteSuccess);
        this.bus.on("fx:route-error", this.onRouteError);
        this.bus.on("state:pressure", this.onPressureChange);
        this.bus.on("state:puzzle", this.onPuzzleState);
        this.bus.emit("scene:ready");
      }
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.onResizeBound);
        if (this.bus) {
          this.bus.off("fx:distribute", this.onDistribute);
          this.bus.off("fx:combine", this.onCombine);
          this.bus.off("fx:valve", this.onValve);
          this.bus.off("fx:route-success", this.onRouteSuccess);
          this.bus.off("fx:route-error", this.onRouteError);
          this.bus.off("state:pressure", this.onPressureChange);
          this.bus.off("state:puzzle", this.onPuzzleState);
        }
      });
    }
    layoutScene(w, h) {
      if (!this.bg) return;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      const chamberY = h * 0.44;
      const chamberOffsetX = Math.min(w * 0.26, 295);
      const chamberScale = import_phaser.default.Math.Clamp(h * 0.56 / 512, 0.42, 0.92);
      this.leftChamber.setPosition(w * 0.5 - chamberOffsetX, chamberY).setScale(chamberScale);
      this.rightChamber.setPosition(w * 0.5 + chamberOffsetX, chamberY).setScale(chamberScale);
      const valveScale = import_phaser.default.Math.Clamp(h * 0.16 / 256, 0.24, 0.46);
      const valveY = chamberY + chamberScale * 175;
      this.leftValve.setPosition(w * 0.5 - chamberOffsetX * 0.48, valveY).setScale(valveScale);
      this.rightValve.setPosition(w * 0.5 + chamberOffsetX * 0.48, valveY).setScale(valveScale);
      const lampScale = import_phaser.default.Math.Clamp(h * 0.15 / 256, 0.24, 0.44);
      const lampXInset = Math.max(48, w * 0.08);
      const lampY = Math.max(8, h * 0.02);
      this.leftLamp.setPosition(lampXInset, lampY).setScale(lampScale);
      this.rightLamp.setPosition(w - lampXInset, lampY).setScale(lampScale);
      this.leftGlow.setPosition(lampXInset, lampY + 52 * lampScale * 2.2).setScale(lampScale * 2.4);
      this.rightGlow.setPosition(w - lampXInset, lampY + 52 * lampScale * 2.2).setScale(lampScale * 2.4);
      this.conduitGfx.clear();
      const pipeY = chamberY;
      this.conduitGfx.lineStyle(10, 1454412, 0.85);
      this.conduitGfx.lineBetween(this.leftChamber.x, pipeY, this.rightChamber.x, pipeY);
      this.conduitGfx.lineStyle(3, 3718648, 0.55);
      this.conduitGfx.lineBetween(this.leftChamber.x, pipeY, this.rightChamber.x, pipeY);
      this.conduitGfx.lineStyle(8, 1976635, 0.9);
      this.conduitGfx.lineBetween(this.leftChamber.x, valveY, this.rightChamber.x, valveY);
      this.conduitGfx.lineStyle(2, 16096779, 0.5);
      this.conduitGfx.lineBetween(this.leftChamber.x, valveY, this.rightChamber.x, valveY);
    }
    burstChambers(color, count) {
      const origins = [
        { x: this.leftChamber.x, y: this.leftChamber.y },
        { x: this.rightChamber.x, y: this.rightChamber.y }
      ];
      for (const o of origins) {
        for (let i = 0; i < count / 2; i++) {
          const angle = import_phaser.default.Math.FloatBetween(0, Math.PI * 2);
          const dist = import_phaser.default.Math.FloatBetween(36, 115);
          const p = this.add.circle(o.x, o.y, import_phaser.default.Math.Between(3, 6), color, 0.9).setBlendMode(import_phaser.default.BlendModes.ADD);
          this.tweens.add({
            targets: p,
            x: o.x + Math.cos(angle) * dist,
            y: o.y + Math.sin(angle) * dist,
            alpha: 0,
            scale: 0.2,
            duration: import_phaser.default.Math.Between(320, 560),
            ease: "Cubic.easeOut",
            onComplete: () => p.destroy()
          });
        }
      }
    }
    stepSimulation(dtSec) {
      if (this.valveSpinVel > 0.05) {
        this.leftValve.rotation += this.valveSpinVel * dtSec;
        this.rightValve.rotation -= this.valveSpinVel * dtSec;
        this.valveSpinVel *= Math.pow(0.08, dtSec);
      } else {
        this.leftValve.rotation += 0.12 * dtSec;
        this.rightValve.rotation -= 0.12 * dtSec;
      }
      for (const b of this.bubbles) {
        const ch = b.side === "left" ? this.leftChamber : this.rightChamber;
        b.relY -= b.speed * dtSec;
        if (b.relY < -0.34) {
          b.relY = 0.34;
          b.relX = import_phaser.default.Math.FloatBetween(-0.24, 0.24);
        }
        const dw = ch.displayWidth;
        const dh = ch.displayHeight;
        b.gfx.setPosition(
          ch.x + b.relX * dw + Math.sin(this.alarmPhase * 2 + b.relY * 12) * 3,
          ch.y + b.relY * dh
        );
        b.gfx.setAlpha(b.baseAlpha * (0.7 + 0.3 * Math.sin(this.alarmPhase * 3 + b.relX * 10)));
      }
      const speed = this.puzzleActive ? 11 : 2.5 + this.pressure / 100 * 7;
      this.alarmPhase += dtSec * speed;
      const pulse = 0.5 + 0.5 * Math.sin(this.alarmPhase);
      if (this.pressure >= 25 || this.puzzleActive) {
        const intensity = this.puzzleActive ? 0.92 : import_phaser.default.Math.Clamp((this.pressure - 15) / 85, 0.2, 0.85);
        const glowAlpha = intensity * (0.22 + 0.62 * pulse);
        this.leftGlow.setAlpha(glowAlpha);
        this.rightGlow.setAlpha(glowAlpha);
        const redTint = pulse > 0.45 ? 16726843 : 16751001;
        this.leftLamp.setTint(redTint);
        this.rightLamp.setTint(redTint);
      } else {
        this.leftGlow.setAlpha(0);
        this.rightGlow.setAlpha(0);
        this.leftLamp.clearTint();
        this.rightLamp.clearTint();
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta, 50) / 1e3;
      this.stepSimulation(dt);
    }
  };

  // src/math/equations.ts
  var _uid = 1;
  function nextId(prefix = "n") {
    return `${prefix}_${_uid++}`;
  }
  function cloneEquation(eq) {
    return {
      left: eq.left.map((n) => ({ ...n })),
      right: eq.right.map((n) => ({ ...n }))
    };
  }
  function buildEquationFromSpec(spec) {
    return {
      left: spec.initial.left.map((n) => ({ ...n, id: nextId("L") })),
      right: spec.initial.right.map((n) => ({ ...n, id: nextId("R") }))
    };
  }
  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }
  function formatFraction(num, den) {
    if (den < 0) {
      num = -num;
      den = -den;
    }
    const g = gcd(num, den);
    const rn = num / g;
    const rd = den / g;
    if (rd === 1) return `${rn}`;
    return `${rn}/${rd}`;
  }
  function computeSideTotals(nodes) {
    let x = 0;
    let c = 0;
    for (const n of nodes) {
      if (n.kind === "var") {
        x += n.coeff;
      } else if (n.kind === "const") {
        c += n.value;
      } else {
        x += n.coeff * n.xCoeff;
        c += n.coeff * n.constant;
      }
    }
    return { x, c };
  }
  function hasCombinableLikeTerms(nodes) {
    let varCount = 0;
    let constCount = 0;
    for (const n of nodes) {
      if (n.kind === "var") varCount++;
      else if (n.kind === "const") constCount++;
    }
    return varCount >= 2 || constCount >= 2;
  }
  function normalizeZeroSide(nodes, side) {
    const cleaned = nodes.filter((n) => {
      if (n.kind === "var") return n.coeff !== 0;
      if (n.kind === "const") return n.value !== 0;
      return n.coeff !== 0;
    });
    if (cleaned.length === 0) {
      return [{ kind: "const", id: nextId(side === "left" ? "L" : "R"), value: 0 }];
    }
    return cleaned;
  }
  function evaluateEquation(eq) {
    const leftTot = computeSideTotals(eq.left);
    const rightTot = computeSideTotals(eq.right);
    const netX = leftTot.x - rightTot.x;
    const netC = rightTot.c - leftTot.c;
    let solutionType;
    let uniqueValue = null;
    let uniqueLabel = null;
    if (netX !== 0) {
      solutionType = "unique";
      uniqueValue = netC / netX;
      uniqueLabel = formatFraction(netC, netX);
    } else if (netC === 0) {
      solutionType = "infinite";
    } else {
      solutionType = "none";
    }
    const hasGroups = eq.left.some((n) => n.kind === "group") || eq.right.some((n) => n.kind === "group");
    const canCombineLeft = hasCombinableLikeTerms(eq.left);
    const canCombineRight = hasCombinableLikeTerms(eq.right);
    const leftOnlyX = !hasGroups && eq.left.length === 1 && eq.left[0].kind === "var" && eq.left[0].coeff === 1 && eq.right.length === 1 && eq.right[0].kind === "const";
    const rightOnlyX = !hasGroups && eq.right.length === 1 && eq.right[0].kind === "var" && eq.right[0].coeff === 1 && eq.left.length === 1 && eq.left[0].kind === "const";
    const isSolvedUnique = leftOnlyX || rightOnlyX;
    const noVarsRemaining = !hasGroups && !eq.left.some((n) => n.kind === "var") && !eq.right.some((n) => n.kind === "var") && !canCombineLeft && !canCombineRight;
    const isCancelledContradiction = noVarsRemaining && leftTot.c !== rightTot.c;
    const isCancelledIdentity = noVarsRemaining && leftTot.c === rightTot.c;
    let divideFactor = null;
    if (!hasGroups && !canCombineLeft && !canCombineRight) {
      if (eq.left.length === 1 && eq.left[0].kind === "var" && eq.left[0].coeff !== 1 && eq.left[0].coeff !== 0 && eq.right.length === 1 && eq.right[0].kind === "const") {
        divideFactor = eq.left[0].coeff;
      } else if (eq.right.length === 1 && eq.right[0].kind === "var" && eq.right[0].coeff !== 1 && eq.right[0].coeff !== 0 && eq.left.length === 1 && eq.left[0].kind === "const") {
        divideFactor = eq.right[0].coeff;
      }
    }
    return {
      solutionType,
      uniqueValue,
      uniqueLabel,
      hasGroups,
      canCombineLeft,
      canCombineRight,
      isSolvedUnique,
      isCancelledContradiction,
      isCancelledIdentity,
      divideFactor,
      leftX: leftTot.x,
      leftC: leftTot.c,
      rightX: rightTot.x,
      rightC: rightTot.c
    };
  }
  function distributeGroup(eq, side, nodeId) {
    const next = cloneEquation(eq);
    const arr = next[side];
    const idx = arr.findIndex((n) => n.id === nodeId && n.kind === "group");
    if (idx === -1) return null;
    const g = arr[idx];
    if (g.kind !== "group") return null;
    const varCoeff = g.coeff * g.xCoeff;
    const constVal = g.coeff * g.constant;
    const replacement = [];
    if (varCoeff !== 0) {
      replacement.push({ kind: "var", id: nextId(side === "left" ? "L" : "R"), coeff: varCoeff });
    }
    if (constVal !== 0 || replacement.length === 0) {
      replacement.push({ kind: "const", id: nextId(side === "left" ? "L" : "R"), value: constVal });
    }
    arr.splice(idx, 1, ...replacement);
    next[side] = normalizeZeroSide(arr, side);
    const expandedText = `${formatNode(g, true)} \u2192 ${formatSide(replacement)}`;
    return { next, expandedText };
  }
  function distributeNextGroup(eq) {
    for (const side of ["left", "right"]) {
      const g = eq[side].find((n) => n.kind === "group");
      if (g) {
        const res = distributeGroup(eq, side, g.id);
        if (res) return { ...res, side };
      }
    }
    return null;
  }
  function combineTwoNodes(eq, side, idA, idB) {
    if (idA === idB) return null;
    const next = cloneEquation(eq);
    const arr = next[side];
    const idxA = arr.findIndex((n) => n.id === idA);
    const idxB = arr.findIndex((n) => n.id === idB);
    if (idxA === -1 || idxB === -1) return null;
    const a = arr[idxA];
    const b = arr[idxB];
    if (a.kind === "group" || b.kind === "group" || a.kind !== b.kind) return null;
    const firstIdx = Math.min(idxA, idxB);
    const secondIdx = Math.max(idxA, idxB);
    let summary = "";
    if (a.kind === "var" && b.kind === "var") {
      const sum = a.coeff + b.coeff;
      summary = `${formatNode(a, true)} ${formatNode(b, false)} \u2192 ${sum === 0 ? "0" : formatVar(sum, true)}`;
      arr.splice(secondIdx, 1);
      if (sum === 0) {
        arr.splice(firstIdx, 1);
      } else {
        arr[firstIdx] = { kind: "var", id: nextId(side === "left" ? "L" : "R"), coeff: sum };
      }
    } else if (a.kind === "const" && b.kind === "const") {
      const sum = a.value + b.value;
      summary = `${formatNode(a, true)} ${formatNode(b, false)} \u2192 ${sum}`;
      arr.splice(secondIdx, 1);
      if (sum === 0) {
        arr.splice(firstIdx, 1);
      } else {
        arr[firstIdx] = { kind: "const", id: nextId(side === "left" ? "L" : "R"), value: sum };
      }
    }
    next[side] = normalizeZeroSide(arr, side);
    return { next, summary };
  }
  function combineAllLikeTerms(eq) {
    const next = cloneEquation(eq);
    let changed = false;
    for (const side of ["left", "right"]) {
      const arr = next[side];
      if (!hasCombinableLikeTerms(arr)) continue;
      changed = true;
      const groups = arr.filter((n) => n.kind === "group");
      let varSum = 0;
      let hasVar = false;
      let constSum = 0;
      let hasConst = false;
      for (const n of arr) {
        if (n.kind === "var") {
          varSum += n.coeff;
          hasVar = true;
        } else if (n.kind === "const") {
          constSum += n.value;
          hasConst = true;
        }
      }
      const rebuilt = [...groups];
      if (hasVar && varSum !== 0) {
        rebuilt.push({ kind: "var", id: nextId(side === "left" ? "L" : "R"), coeff: varSum });
      }
      if (hasConst && constSum !== 0) {
        rebuilt.push({ kind: "const", id: nextId(side === "left" ? "L" : "R"), value: constSum });
      }
      next[side] = normalizeZeroSide(rebuilt, side);
    }
    if (!changed) return null;
    return { next, summary: "Combined like terms across chambers" };
  }
  function addVarToSide(nodes, delta, side) {
    const arr = nodes.map((n) => ({ ...n }));
    const existingIdx = arr.findIndex((n) => n.kind === "var");
    if (existingIdx !== -1 && arr[existingIdx].kind === "var") {
      const updated = arr[existingIdx].coeff + delta;
      if (updated === 0) {
        arr.splice(existingIdx, 1);
      } else {
        arr[existingIdx] = { kind: "var", id: nextId(side === "left" ? "L" : "R"), coeff: updated };
      }
    } else if (delta !== 0) {
      arr.unshift({ kind: "var", id: nextId(side === "left" ? "L" : "R"), coeff: delta });
    }
    return normalizeZeroSide(arr, side);
  }
  function addConstToSide(nodes, delta, side) {
    const arr = nodes.map((n) => ({ ...n }));
    const existingIdx = arr.findIndex((n) => n.kind === "const");
    if (existingIdx !== -1 && arr[existingIdx].kind === "const") {
      const updated = arr[existingIdx].value + delta;
      if (updated === 0) {
        arr.splice(existingIdx, 1);
      } else {
        arr[existingIdx] = { kind: "const", id: nextId(side === "left" ? "L" : "R"), value: updated };
      }
    } else if (delta !== 0) {
      arr.push({ kind: "const", id: nextId(side === "left" ? "L" : "R"), value: delta });
    }
    return normalizeZeroSide(arr, side);
  }
  function applyBalanceOp(eq, op) {
    const next = cloneEquation(eq);
    if (op.kind === "addVar") {
      next.left = addVarToSide(next.left, op.coeff, "left");
      next.right = addVarToSide(next.right, op.coeff, "right");
      return { next, summary: `Applied ${op.label} to both chambers` };
    }
    if (op.kind === "addConst") {
      next.left = addConstToSide(next.left, op.value, "left");
      next.right = addConstToSide(next.right, op.value, "right");
      return { next, summary: `Applied ${op.label} to both chambers` };
    }
    if (op.kind === "divide") {
      if (op.divisor === 0) return null;
      for (const side of ["left", "right"]) {
        for (const n of next[side]) {
          if (n.kind === "group") return null;
          if (n.kind === "var" && n.coeff % op.divisor !== 0) return null;
          if (n.kind === "const" && n.value % op.divisor !== 0) return null;
        }
      }
      for (const side of ["left", "right"]) {
        next[side] = next[side].map((n) => {
          if (n.kind === "var") {
            return { kind: "var", id: nextId(side === "left" ? "L" : "R"), coeff: n.coeff / op.divisor };
          }
          if (n.kind === "const") {
            return { kind: "const", id: nextId(side === "left" ? "L" : "R"), value: n.value / op.divisor };
          }
          return n;
        });
        next[side] = normalizeZeroSide(next[side], side);
      }
      return { next, summary: `Divided both chambers by ${op.divisor}` };
    }
    return null;
  }
  function getSmartValves(eq) {
    const ev = evaluateEquation(eq);
    if (ev.hasGroups) return [];
    const ops = [];
    const seen = /* @__PURE__ */ new Set();
    const pushOp = (op) => {
      const key = op.kind === "addVar" ? `v:${op.coeff}` : op.kind === "addConst" ? `c:${op.value}` : `d:${op.divisor}`;
      if (seen.has(key)) return;
      seen.add(key);
      ops.push(op);
    };
    if (ev.divideFactor !== null && ev.divideFactor !== 1) {
      pushOp({ kind: "divide", divisor: ev.divideFactor, label: `\xF7 ${ev.divideFactor}` });
    }
    const varCoeffs = [];
    for (const n of [...eq.left, ...eq.right]) {
      if (n.kind === "var" && n.coeff !== 0) varCoeffs.push(n.coeff);
    }
    for (const c of varCoeffs) {
      const inv = -c;
      pushOp({
        kind: "addVar",
        coeff: inv,
        label: `${inv > 0 ? "+" : "\u2212"}${Math.abs(inv) === 1 ? "" : Math.abs(inv)}x`
      });
    }
    const constVals = [];
    for (const n of [...eq.left, ...eq.right]) {
      if (n.kind === "const" && n.value !== 0) constVals.push(n.value);
    }
    for (const v of constVals) {
      const inv = -v;
      pushOp({
        kind: "addConst",
        value: inv,
        label: `${inv > 0 ? "+" : "\u2212"}${Math.abs(inv)}`
      });
    }
    if (!ev.isSolvedUnique && !ev.isCancelledContradiction && !ev.isCancelledIdentity && ops.length < 5) {
      if (varCoeffs.length > 0) {
        const d = varCoeffs[0];
        pushOp({
          kind: "addVar",
          coeff: d,
          label: `${d > 0 ? "+" : "\u2212"}${Math.abs(d) === 1 ? "" : Math.abs(d)}x`
        });
      } else if (constVals.length > 0) {
        const d = constVals[0];
        pushOp({
          kind: "addConst",
          value: d,
          label: `${d > 0 ? "+" : "\u2212"}${Math.abs(d)}`
        });
      }
    }
    return ops.slice(0, 6);
  }
  function formatVar(coeff, isFirst) {
    const abs = Math.abs(coeff);
    const mag = abs === 1 ? "x" : `${abs}x`;
    if (isFirst) return coeff < 0 ? `\u2212${mag}` : mag;
    return coeff < 0 ? `\u2212 ${mag}` : `+ ${mag}`;
  }
  function formatConst(val, isFirst) {
    const abs = Math.abs(val);
    if (isFirst) return val < 0 ? `\u2212${abs}` : `${abs}`;
    return val < 0 ? `\u2212 ${abs}` : `+ ${abs}`;
  }
  function formatNode(node, isFirst) {
    if (node.kind === "var") return formatVar(node.coeff, isFirst);
    if (node.kind === "const") return formatConst(node.value, isFirst);
    const innerX = formatVar(node.xCoeff, true);
    const innerC = node.constant === 0 ? "" : ` ${formatConst(node.constant, false)}`;
    const inner = `(${innerX}${innerC})`;
    const abs = Math.abs(node.coeff);
    const coefStr = abs === 1 ? "" : `${abs}`;
    if (isFirst) {
      return node.coeff < 0 ? `\u2212${coefStr}${inner}` : `${coefStr}${inner}`;
    }
    return node.coeff < 0 ? `\u2212 ${coefStr}${inner}` : `+ ${coefStr}${inner}`;
  }
  function formatSide(nodes) {
    if (nodes.length === 0) return "0";
    return nodes.map((n, i) => formatNode(n, i === 0)).join(" ");
  }
  function formatEquation(eq) {
    return `${formatSide(eq.left)} = ${formatSide(eq.right)}`;
  }
  var LEVELS = [
    {
      id: 1,
      title: "Dual-Chamber Calibration",
      tier: "CALIBRATION",
      hint: "Use a Dual-Chamber Valve (\u2212x) to clear x from the right side, then isolate x.",
      initial: {
        left: [{ kind: "var", coeff: 2 }, { kind: "const", value: 4 }],
        right: [{ kind: "var", coeff: 1 }, { kind: "const", value: 9 }]
      }
    },
    {
      id: 2,
      title: "Parenthesis Expansion",
      tier: "DISTRIBUTION",
      hint: "Tap the purple group 3(x + 2) to distribute it before balancing the chambers.",
      initial: {
        left: [{ kind: "group", coeff: 3, xCoeff: 1, constant: 2 }],
        right: [{ kind: "var", coeff: 2 }, { kind: "const", value: 10 }]
      }
    },
    {
      id: 3,
      title: "Harmonic Identity Loop",
      tier: "IDENTITY TEST",
      hint: "Distribute both sides, combine like terms, and clear 3x to see what remains!",
      initial: {
        left: [{ kind: "group", coeff: 2, xCoeff: 1, constant: 3 }, { kind: "var", coeff: 1 }],
        right: [{ kind: "group", coeff: 3, xCoeff: 1, constant: 2 }]
      }
    },
    {
      id: 4,
      title: "Negative Constant Valve",
      tier: "MULTI-STEP",
      hint: "Expand 4(x \u2212 1), clear 2x from both chambers, add 4, then divide by 2.",
      initial: {
        left: [{ kind: "group", coeff: 4, xCoeff: 1, constant: -1 }],
        right: [{ kind: "var", coeff: 2 }, { kind: "const", value: 6 }]
      }
    },
    {
      id: 5,
      title: "Contradiction Purge",
      tier: "NO-SOLUTION VENT",
      hint: "Expand, combine like terms, then clear 5x from both sides to reveal a contradiction.",
      initial: {
        left: [{ kind: "group", coeff: 3, xCoeff: 2, constant: 1 }, { kind: "var", coeff: -1 }],
        right: [{ kind: "var", coeff: 5 }, { kind: "const", value: 8 }]
      }
    },
    {
      id: 6,
      title: "Twin-Side Synthesis",
      tier: "COMBINE & SOLVE",
      hint: "Distribute on the right, then combine like terms in both chambers.",
      initial: {
        left: [{ kind: "var", coeff: 5 }, { kind: "const", value: -3 }, { kind: "var", coeff: 2 }],
        right: [{ kind: "group", coeff: 4, xCoeff: 1, constant: 3 }, { kind: "const", value: -3 }]
      }
    },
    {
      id: 7,
      title: "Sub-Zero Resonance",
      tier: "IDENTITY TEST",
      hint: "Expand 2(3x \u2212 4), combine constants, and cancel the variable terms.",
      initial: {
        left: [{ kind: "group", coeff: 2, xCoeff: 3, constant: -4 }, { kind: "const", value: 5 }],
        right: [{ kind: "var", coeff: 6 }, { kind: "const", value: -3 }]
      }
    },
    {
      id: 8,
      title: "Dual-Pod Contradiction",
      tier: "NO-SOLUTION VENT",
      hint: "Distribute both containment pods, combine like terms, then clear 2x.",
      initial: {
        left: [{ kind: "group", coeff: 4, xCoeff: 1, constant: 2 }, { kind: "var", coeff: -2 }],
        right: [{ kind: "group", coeff: 2, xCoeff: 1, constant: -3 }]
      }
    },
    {
      id: 9,
      title: "High-Yield Refinery",
      tier: "MULTI-STEP",
      hint: "Distribute both sides, combine all like terms, and isolate x cleanly.",
      initial: {
        left: [{ kind: "group", coeff: 3, xCoeff: 1, constant: -2 }, { kind: "var", coeff: 4 }],
        right: [{ kind: "group", coeff: 2, xCoeff: 2, constant: 3 }, { kind: "const", value: 3 }]
      }
    },
    {
      id: 10,
      title: "Mirror Equilibrium",
      tier: "IDENTITY TEST",
      hint: "Watch the signs closely when expanding and combining both chambers!",
      initial: {
        left: [{ kind: "group", coeff: 5, xCoeff: 1, constant: -1 }, { kind: "var", coeff: -2 }],
        right: [{ kind: "group", coeff: 3, xCoeff: 1, constant: 2 }, { kind: "const", value: -11 }]
      }
    },
    {
      id: 11,
      title: "Overpressure Fault",
      tier: "NO-SOLUTION VENT",
      hint: "Expand both pods and test whether the remaining constants agree.",
      initial: {
        left: [{ kind: "group", coeff: 2, xCoeff: 4, constant: -3 }, { kind: "var", coeff: -3 }],
        right: [{ kind: "group", coeff: 5, xCoeff: 1, constant: 1 }, { kind: "const", value: 2 }]
      }
    },
    {
      id: 12,
      title: "Master Reactor Stabilization",
      tier: "FINAL SHIFT",
      hint: "Distribute both chambers, simplify constants, balance x, and divide to stabilize!",
      initial: {
        left: [{ kind: "group", coeff: 4, xCoeff: 2, constant: -3 }, { kind: "const", value: 6 }],
        right: [{ kind: "group", coeff: 2, xCoeff: 1, constant: 9 }]
      }
    }
  ];
  function generateEndlessLevel(shiftNumber) {
    const mode = shiftNumber % 3;
    const a = 2 + shiftNumber % 3;
    const b = 1 + shiftNumber * 2 % 3;
    const c = shiftNumber * 3 % 5 - 2 || 2;
    if (mode === 0) {
      const xSol = shiftNumber * 5 % 9 - 3 || 4;
      const totalLeftX = a * b;
      const d = totalLeftX - 2;
      const totalLeftC = a * c;
      const e = totalLeftX * xSol + totalLeftC - d * xSol;
      return {
        id: shiftNumber,
        title: `Endless Reactor #${shiftNumber}`,
        tier: "ENDLESS SHIFT",
        hint: "Distribute, balance variables and constants, then classify the system.",
        initial: {
          left: [{ kind: "group", coeff: a, xCoeff: b, constant: c }],
          right: [{ kind: "var", coeff: d }, { kind: "const", value: e }]
        }
      };
    }
    if (mode === 1) {
      const diff = shiftNumber % 4 + 3;
      return {
        id: shiftNumber,
        title: `Endless Reactor #${shiftNumber}`,
        tier: "ENDLESS SHIFT",
        hint: "Expand, combine like terms, and clear the variable to inspect the result.",
        initial: {
          left: [{ kind: "group", coeff: a, xCoeff: 1, constant: c }, { kind: "var", coeff: b }],
          right: [{ kind: "var", coeff: a + b }, { kind: "const", value: a * c + diff }]
        }
      };
    }
    return {
      id: shiftNumber,
      title: `Endless Reactor #${shiftNumber}`,
      tier: "ENDLESS SHIFT",
      hint: "Expand, combine like terms, and clear the variable to inspect the result.",
      initial: {
        left: [{ kind: "group", coeff: a, xCoeff: 1, constant: c }, { kind: "var", coeff: b }],
        right: [{ kind: "var", coeff: a + b }, { kind: "const", value: a * c }]
      }
    };
  }

  // src/ui/LabUI.ts
  var PIPE_SYMBOLS = [
    { glyph: "\u2B21", name: "HEX", color: "#22d3ee" },
    { glyph: "\u25C6", name: "DIAMOND", color: "#fbbf24" },
    { glyph: "\u2699", name: "GEAR", color: "#34d399" },
    { glyph: "\u25B2", name: "DELTA", color: "#c084fc" }
  ];
  var LabUI = class {
    root;
    vignette;
    bus;
    audio;
    state;
    currentSpec;
    eq;
    history = [];
    selectedTerm = null;
    feedbackText = "";
    feedbackTone = "neutral";
    showHelp = false;
    isCoarsePointer = false;
    flashTimer = null;
    flashMode = "";
    constructor(root, vignette, bus, audio) {
      this.root = root;
      this.vignette = vignette;
      this.bus = bus;
      this.audio = audio;
      this.isCoarsePointer = window.matchMedia?.("(pointer: coarse)").matches ?? false;
      this.currentSpec = LEVELS[0];
      this.eq = buildEquationFromSpec(this.currentSpec);
      const ev = evaluateEquation(this.eq);
      this.state = {
        screen: "title",
        score: 0,
        lives: 3,
        maxLives: 3,
        levelIndex: 0,
        totalLevels: LEVELS.length,
        streak: 0,
        bestStreak: 0,
        pressure: 0,
        stepsTaken: 0,
        endless: false,
        muted: this.audio.isMuted(),
        player: {
          x: 0,
          y: 0,
          equation: formatEquation(this.eq),
          solutionType: ev.solutionType
        },
        puzzle: {
          active: false,
          targets: [0, 1, 2],
          reels: [1, 2, 3],
          locked: [false, false, false],
          timeLeft: 12,
          maxTime: 12,
          spinTimer: 0,
          spinInterval: 0.42
        }
      };
      window.addEventListener("keydown", this.handleKeyDown);
      this.render();
    }
    dispose() {
      window.removeEventListener("keydown", this.handleKeyDown);
    }
    handleKeyDown = (e) => {
      if (this.state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.startShift(false);
        return;
      }
      if (this.state.screen === "puzzle") {
        if (e.key === "1") this.tapPipeReel(0);
        else if (e.key === "2") this.tapPipeReel(1);
        else if (e.key === "3") this.tapPipeReel(2);
        return;
      }
      if (this.state.screen !== "playing") return;
      const k = e.key.toLowerCase();
      if (k === "d") this.handleDistributeNext();
      else if (k === "c") this.handleCombineAll();
      else if (k === "z") this.handleUndo();
      else if (k === "r") this.handleResetEquation();
    };
    startShift(endless = false) {
      this.audio.unlockAndStartBgm();
      this.audio.play("valve", 0.75);
      this.state.screen = "playing";
      this.state.score = 0;
      this.state.lives = this.state.maxLives;
      this.state.levelIndex = 0;
      this.state.streak = 0;
      this.state.pressure = 0;
      this.state.endless = endless;
      this.showHelp = false;
      this.loadLevel(0);
      this.bus.emit("state:pressure", 0);
      this.bus.emit("state:puzzle", false);
      this.render();
    }
    loadLevel(index) {
      this.state.levelIndex = index;
      this.currentSpec = this.state.endless ? generateEndlessLevel(index + 1) : LEVELS[index] ?? generateEndlessLevel(index + 1);
      this.eq = buildEquationFromSpec(this.currentSpec);
      this.history = [];
      this.selectedTerm = null;
      this.state.stepsTaken = 0;
      this.setFeedback(this.currentSpec.hint, "neutral");
      this.syncPlayerState();
    }
    syncPlayerState() {
      const ev = evaluateEquation(this.eq);
      this.state.player.equation = formatEquation(this.eq);
      this.state.player.solutionType = ev.solutionType;
    }
    setFeedback(text, tone) {
      this.feedbackText = text;
      this.feedbackTone = tone;
    }
    triggerChamberFlash(mode) {
      this.flashMode = mode;
      if (this.flashTimer !== null) window.clearTimeout(this.flashTimer);
      this.flashTimer = window.setTimeout(() => {
        this.flashMode = "";
        this.render();
      }, 340);
    }
    pushHistory() {
      this.history.push(cloneEquation(this.eq));
      if (this.history.length > 25) this.history.shift();
    }
    handleTermClick(side, id) {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const node = this.eq[side].find((n) => n.id === id);
      if (!node) return;
      if (node.kind === "group") {
        const res = distributeGroup(this.eq, side, id);
        if (res) {
          this.pushHistory();
          this.eq = res.next;
          this.selectedTerm = null;
          this.state.stepsTaken++;
          this.syncPlayerState();
          this.audio.play("distribute");
          this.bus.emit("fx:distribute");
          this.setFeedback(`Distributed: ${res.expandedText}`, "good");
          this.render();
        }
        return;
      }
      if (!this.selectedTerm) {
        this.selectedTerm = { side, id };
        this.audio.play("pipe_click", 0.55);
        const actionVerb = this.isCoarsePointer ? "Tap" : "Click";
        this.setFeedback(`${actionVerb} another matching term in the ${side} chamber to combine.`, "neutral");
        this.render();
        return;
      }
      if (this.selectedTerm.side === side && this.selectedTerm.id === id) {
        this.selectedTerm = null;
        this.render();
        return;
      }
      if (this.selectedTerm.side === side) {
        const res = combineTwoNodes(this.eq, side, this.selectedTerm.id, id);
        if (res) {
          this.pushHistory();
          this.eq = res.next;
          this.selectedTerm = null;
          this.state.stepsTaken++;
          this.syncPlayerState();
          this.audio.play("combine");
          this.bus.emit("fx:combine");
          this.setFeedback(`Combined: ${res.summary}`, "good");
          this.render();
          return;
        } else {
          this.selectedTerm = { side, id };
          this.setFeedback("Only like terms (variable + variable, or constant + constant) can combine!", "warn");
          this.render();
          return;
        }
      }
      this.selectedTerm = { side, id };
      this.audio.play("pipe_click", 0.5);
      this.render();
    }
    handleDistributeNext() {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const res = distributeNextGroup(this.eq);
      if (!res) return;
      this.pushHistory();
      this.eq = res.next;
      this.selectedTerm = null;
      this.state.stepsTaken++;
      this.syncPlayerState();
      this.audio.play("distribute");
      this.bus.emit("fx:distribute");
      this.setFeedback(`Distributed: ${res.expandedText}`, "good");
      this.render();
    }
    handleCombineAll() {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const res = combineAllLikeTerms(this.eq);
      if (!res) return;
      this.pushHistory();
      this.eq = res.next;
      this.selectedTerm = null;
      this.state.stepsTaken++;
      this.syncPlayerState();
      this.audio.play("combine");
      this.bus.emit("fx:combine");
      this.setFeedback(res.summary, "good");
      this.render();
    }
    handleBalanceValve(op) {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const res = applyBalanceOp(this.eq, op);
      if (!res) {
        this.setFeedback("Cannot divide evenly \u2014 clear constants or combine terms first!", "warn");
        this.audio.play("error", 0.5);
        this.render();
        return;
      }
      this.pushHistory();
      this.eq = res.next;
      this.selectedTerm = null;
      this.state.stepsTaken++;
      this.syncPlayerState();
      this.audio.play("valve");
      this.bus.emit("fx:valve");
      this.setFeedback(res.summary, "good");
      this.render();
    }
    handleUndo() {
      if (this.state.screen !== "playing" || this.history.length === 0) return;
      this.audio.unlockAndStartBgm();
      const prev = this.history.pop();
      if (prev) {
        this.eq = prev;
        this.selectedTerm = null;
        this.syncPlayerState();
        this.audio.play("pipe_click", 0.65);
        this.setFeedback("Reverted previous step.", "neutral");
        this.render();
      }
    }
    handleResetEquation() {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      this.eq = buildEquationFromSpec(this.currentSpec);
      this.history = [];
      this.selectedTerm = null;
      this.syncPlayerState();
      this.audio.play("valve", 0.6);
      this.setFeedback("Chambers reset to initial equation.", "neutral");
      this.render();
    }
    handleRoute(choice) {
      if (this.state.screen !== "playing") return;
      this.audio.unlockAndStartBgm();
      const ev = evaluateEquation(this.eq);
      if (choice === ev.solutionType) {
        if (choice === "unique" && !ev.isSolvedUnique) {
          this.setFeedback("Almost! Isolate x on one side (x = value) before routing to Unique Solution.", "warn");
          this.audio.play("pipe_click", 0.65);
          this.render();
          return;
        }
        if (choice === "none" && !ev.isCancelledContradiction) {
          this.setFeedback("Cancel the variables from both sides first to verify the false statement (e.g. 4 = 9).", "warn");
          this.audio.play("pipe_click", 0.65);
          this.render();
          return;
        }
        if (choice === "infinite" && !ev.isCancelledIdentity) {
          this.setFeedback("Cancel the variables from both sides first to verify the true identity (e.g. 5 = 5).", "warn");
          this.audio.play("pipe_click", 0.65);
          this.render();
          return;
        }
        this.state.streak++;
        this.state.bestStreak = Math.max(this.state.bestStreak, this.state.streak);
        const bonus = 150 + this.state.streak * 25;
        this.state.score += bonus;
        this.state.pressure = Math.max(0, this.state.pressure - 20);
        this.bus.emit("state:pressure", this.state.pressure);
        this.bus.emit("fx:route-success");
        this.audio.play("success");
        this.triggerChamberFlash("flash-good");
        const label = choice === "unique" ? `Unique Solution (x = ${ev.uniqueLabel})` : choice === "none" ? "No Solution (Contradiction Vented)" : "Infinite Solutions (Identity Looped)";
        this.setFeedback(`STABILIZED! ${label}  +${bonus} pts`, "good");
        const nextIdx = this.state.levelIndex + 1;
        if (!this.state.endless && nextIdx >= LEVELS.length) {
          this.state.screen = "victory";
          this.render();
          return;
        }
        this.loadLevel(nextIdx);
        this.setFeedback(`STABILIZED! ${label} (+${bonus}) \u2014 Shift ${nextIdx + 1} loaded.`, "good");
        this.render();
        return;
      }
      this.state.streak = 0;
      this.state.pressure = Math.min(100, this.state.pressure + 45);
      this.bus.emit("state:pressure", this.state.pressure);
      this.bus.emit("fx:route-error");
      this.audio.play("error");
      this.triggerChamberFlash("flash-bad");
      this.startPipePuzzle();
    }
    startPipePuzzle() {
      const targets = [
        Math.floor(Math.random() * PIPE_SYMBOLS.length),
        Math.floor(Math.random() * PIPE_SYMBOLS.length),
        Math.floor(Math.random() * PIPE_SYMBOLS.length)
      ];
      const reels = targets.map((t) => (t + 2) % PIPE_SYMBOLS.length);
      this.state.screen = "puzzle";
      this.state.puzzle = {
        active: true,
        targets,
        reels,
        locked: [false, false, false],
        timeLeft: 12,
        maxTime: 12,
        spinTimer: 0,
        spinInterval: 0.44
      };
      this.bus.emit("state:puzzle", true);
      this.setFeedback("MISROUTE DETECTED! Match the 3 spinning pipe symbols to vent pressure!", "error");
      this.render();
    }
    tapPipeReel(col) {
      if (this.state.screen !== "puzzle" || !this.state.puzzle.active) return;
      if (this.state.puzzle.locked[col]) return;
      this.audio.unlockAndStartBgm();
      const matched = this.state.puzzle.reels[col] === this.state.puzzle.targets[col];
      if (matched) {
        this.state.puzzle.locked[col] = true;
        this.audio.play("pipe_click", 0.9);
        if (this.state.puzzle.locked.every(Boolean)) {
          this.state.puzzle.active = false;
          this.state.screen = "playing";
          this.state.pressure = Math.max(10, this.state.pressure - 35);
          this.bus.emit("state:pressure", this.state.pressure);
          this.bus.emit("state:puzzle", false);
          this.audio.play("vent_clear");
          this.setFeedback("PRESSURE VENTED! Re-examine the chambers before routing.", "good");
        }
        this.render();
      } else {
        this.audio.play("error", 0.55);
        const el = this.root.querySelector(`[data-reel="${col}"]`);
        if (el) {
          el.classList.add("miss");
          window.setTimeout(() => el.classList.remove("miss"), 220);
        }
      }
    }
    tick(dtSec) {
      const alarming = this.state.pressure >= 40 || this.state.screen === "puzzle";
      this.vignette.classList.toggle("pulsing", alarming);
      if (this.state.screen !== "puzzle" || !this.state.puzzle.active) return;
      const p = this.state.puzzle;
      p.timeLeft = Math.max(0, p.timeLeft - dtSec);
      p.spinTimer += dtSec;
      let spun = false;
      while (p.spinTimer >= p.spinInterval) {
        p.spinTimer -= p.spinInterval;
        for (let i = 0; i < 3; i++) {
          if (!p.locked[i]) {
            p.reels[i] = (p.reels[i] + 1) % PIPE_SYMBOLS.length;
            spun = true;
          }
        }
      }
      if (p.timeLeft <= 0) {
        p.active = false;
        this.state.lives = Math.max(0, this.state.lives - 1);
        this.state.pressure = Math.min(100, this.state.pressure + 15);
        this.bus.emit("state:pressure", this.state.pressure);
        this.bus.emit("state:puzzle", false);
        this.audio.play("error");
        if (this.state.lives <= 0) {
          this.state.screen = "gameover";
        } else {
          this.state.screen = "playing";
          this.setFeedback("VENT FAILED! Chamber integrity damaged (\u22121). Check both sides carefully.", "error");
        }
        this.render();
        return;
      }
      const fill = this.root.querySelector(".vent-timer-fill");
      if (fill) {
        fill.style.width = `${p.timeLeft / p.maxTime * 100}%`;
      }
      const timerTxt = this.root.querySelector(".vent-timer-text");
      if (timerTxt) {
        timerTxt.textContent = `${p.timeLeft.toFixed(1)}s`;
      }
      if (spun) {
        for (let i = 0; i < 3; i++) {
          const glyphEl = this.root.querySelector(`[data-reel-glyph="${i}"]`);
          if (glyphEl && !p.locked[i]) {
            const sym = PIPE_SYMBOLS[p.reels[i]];
            glyphEl.textContent = sym.glyph;
            glyphEl.style.color = sym.color;
          }
        }
      }
    }
    render() {
      const ev = evaluateEquation(this.eq);
      const valves = getSmartValves(this.eq);
      const shiftLabel = this.state.endless ? `ENDLESS #${this.state.levelIndex + 1}` : `SHIFT ${this.state.levelIndex + 1} / ${this.state.totalLevels}`;
      const renderTerms = (side) => {
        const nodes = this.eq[side];
        return nodes.map((n, idx) => {
          const isSelected = this.selectedTerm?.side === side && this.selectedTerm.id === n.id;
          const label = formatNode(n, idx === 0);
          return `<button type="button" class="term-chip ${n.kind} ${isSelected ? "selected" : ""}" data-side="${side}" data-id="${n.id}">${label}</button>`;
        }).join("");
      };
      const uniqueSub = ev.isSolvedUnique ? `x = ${ev.uniqueLabel}` : "Isolate x = ?";
      const noneSub = ev.isCancelledContradiction ? `${ev.leftC} \u2260 ${ev.rightC} (False)` : "False (e.g. 4 = 9)";
      const infSub = ev.isCancelledIdentity ? `${ev.leftC} = ${ev.rightC} (True)` : "Identity (e.g. 5 = 5)";
      const livesHtml = Array.from(
        { length: this.state.maxLives },
        (_, i) => `<span class="life-cell ${i >= this.state.lives ? "lost" : ""}" title="Chamber Integrity"></span>`
      ).join("");
      const valveButtonsHtml = valves.length > 0 ? valves.map((v, i) => {
        const cls = v.kind === "divide" ? "div-valve" : v.kind === "addConst" ? "const-valve" : "";
        return `<button type="button" class="lab-btn valve ${cls}" data-valve-idx="${i}">${v.label} BOTH</button>`;
      }).join("") : `<span style="font-size:13px;color:var(--text-dim);">Distribute parentheses first to unlock Dual-Chamber Valves.</span>`;
      const p = this.state.puzzle;
      const puzzleModalHtml = this.state.screen === "puzzle" ? `
      <div class="full-modal" id="puzzle-modal">
        <div class="modal-card danger-card">
          <div class="title-kicker" style="color:#fecaca;border-color:#ef4444;background:rgba(239,68,68,0.2);">CRITICAL PRESSURE OVERLOAD</div>
          <h2 style="margin:0;font-size:24px;letter-spacing:0.04em;color:#fff;">MATCH PIPE SYMBOLS TO VENT</h2>
          <div style="width:100%;display:flex;align-items:center;gap:10px;">
            <div class="vent-timer-track"><div class="vent-timer-fill" style="width:${p.timeLeft / p.maxTime * 100}%"></div></div>
            <span class="vent-timer-text" style="font-family:'SpaceMono',monospace;font-size:15px;color:#fecaca;min-width:46px;">${p.timeLeft.toFixed(1)}s</span>
          </div>
          <div class="pipe-grid">
            ${[0, 1, 2].map(
        (i) => `
              <div class="pipe-col">
                <div class="pipe-target-label">TARGET ${i + 1}</div>
                <div class="pipe-target" style="color:${PIPE_SYMBOLS[p.targets[i]].color};">${PIPE_SYMBOLS[p.targets[i]].glyph}</div>
                <button type="button" class="pipe-reel ${p.locked[i] ? "locked" : ""}" data-reel="${i}">
                  <span data-reel-glyph="${i}" style="color:${PIPE_SYMBOLS[p.reels[i]].color};">${PIPE_SYMBOLS[p.reels[i]].glyph}</span>
                  <span class="pipe-reel-key">${p.locked[i] ? "LOCKED" : this.isCoarsePointer ? "TAP" : `KEY ${i + 1}`}</span>
                </button>
              </div>`
      ).join("")}
          </div>
          <p class="modal-desc" style="font-size:13px;">${this.isCoarsePointer ? "Tap each spinning pipe" : "Click each spinning pipe (or press 1, 2, 3)"} when it matches the target symbol above it!</p>
        </div>
      </div>` : "";
      const titleModalHtml = this.state.screen === "title" ? `
      <div class="full-modal" id="title-modal">
        <div class="modal-card">
          <div class="title-kicker">GRADE 8 ALGEBRA CONTROL ROOM</div>
          <h1 class="game-title">EQUATION REFINERY</h1>
          <p class="modal-desc">
            Stabilize twin glowing glass chambers by distributing parentheses, combining like terms, and clearing variables with synchronized dual-chamber valves.
          </p>
          <div class="pill-legend">
            <div class="legend-item" style="border-color:rgba(52,211,153,0.5);">
              <strong style="color:var(--emerald);">x = 5</strong>
              Unique Solution
            </div>
            <div class="legend-item" style="border-color:rgba(248,113,113,0.5);">
              <strong style="color:var(--danger);">4 = 9</strong>
              No Solution Vent
            </div>
            <div class="legend-item" style="border-color:rgba(192,132,252,0.5);">
              <strong style="color:var(--violet);">5 = 5</strong>
              Infinite Loop
            </div>
          </div>
          <button type="button" class="primary-cta" id="btn-start-shift">START SHIFT</button>
        </div>
      </div>` : "";
      const endModalHtml = this.state.screen === "gameover" || this.state.screen === "victory" ? `
      <div class="full-modal" id="end-modal">
        <div class="modal-card ${this.state.screen === "gameover" ? "danger-card" : ""}">
          <div class="title-kicker">${this.state.screen === "victory" ? "REFINERY CERTIFIED" : "CONTAINMENT BREACH"}</div>
          <h2 class="game-title" style="font-size:34px;">${this.state.screen === "victory" ? "ALL 12 SHIFTS STABILIZED!" : "PRESSURE OVERLOAD"}</h2>
          <p class="modal-desc">
            Final Score: <strong style="color:var(--cyan);font-family:'SpaceMono',monospace;">${this.state.score}</strong>
            &nbsp;\u2022&nbsp;
            Best Streak: <strong style="color:var(--amber);font-family:'SpaceMono',monospace;">${this.state.bestStreak}</strong>
          </p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;">
            <button type="button" class="primary-cta" id="btn-restart-shift">PLAY AGAIN</button>
            ${this.state.screen === "victory" ? `<button type="button" class="lab-btn cyan" id="btn-endless-shift" style="min-height:52px;padding:12px 20px;font-size:16px;">ENDLESS MODE</button>` : ""}
          </div>
        </div>
      </div>` : "";
      const helpModalHtml = this.showHelp ? `
      <div class="full-modal" id="help-modal">
        <div class="modal-card">
          <div class="title-kicker">TECHNICIAN MANUAL</div>
          <h2 style="margin:0;font-size:24px;">HOW TO STABILIZE EQUATIONS</h2>
          <p class="modal-desc" style="text-align:left;">
            <strong>1. Distribute:</strong> Tap any purple group like <code>2(x + 3)</code> (or click Distribute) to expand it.<br/>
            <strong>2. Combine Like Terms:</strong> Tap two cyan <code>x</code> terms or two amber constants in the same chamber (or click Combine).<br/>
            <strong>3. Dual-Chamber Valves:</strong> Add, subtract, or divide both chambers simultaneously to isolate <code>x</code> or cancel variables.<br/>
            <strong>4. Classify &amp; Route:</strong> Send <code>x = k</code> to Unique Solution, false statements (<code>4 = 9</code>) to No-Solution Vent, and true identities (<code>5 = 5</code>) to Infinite Loop!
          </p>
          <button type="button" class="primary-cta" id="btn-close-help">RESUME SHIFT</button>
        </div>
      </div>` : "";
      const showGameplayUi = this.state.screen === "playing" && !this.showHelp;
      this.root.innerHTML = showGameplayUi ? `
      <div class="hud-bar interactive">
        <div class="hud-group">
          <div class="hud-stat">
            <span class="hud-label">${this.currentSpec.tier}</span>
            <span class="hud-value cyan">${shiftLabel}</span>
          </div>
          <div class="hud-stat">
            <span class="hud-label">SCORE</span>
            <span class="hud-value">${this.state.score}</span>
          </div>
          <div class="hud-stat">
            <span class="hud-label">STREAK</span>
            <span class="hud-value amber">${this.state.streak}\xD7</span>
          </div>
        </div>

        <div class="hud-group">
          <div class="pressure-box">
            <div class="pressure-header">
              <span>PRESSURE</span>
              <span style="color:${this.state.pressure >= 50 ? "var(--danger)" : "var(--emerald)"};">${Math.round(this.state.pressure)}%</span>
            </div>
            <div class="pressure-track">
              <div class="pressure-fill" style="width:${this.state.pressure}%"></div>
            </div>
          </div>
          <div class="hud-stat">
            <span class="hud-label">INTEGRITY</span>
            <div class="lives-row">${livesHtml}</div>
          </div>
          <button type="button" class="icon-btn" id="btn-mute" title="Toggle Audio">${this.state.muted ? "\u{1F507}" : "\u{1F50A}"}</button>
          <button type="button" class="icon-btn" id="btn-help" title="How to Play">?</button>
        </div>
      </div>

      <div class="stage-wrap">
        <div class="chambers-row">
          <div class="chamber-panel left interactive ${this.flashMode}">
            <div class="chamber-header">
              <span><span class="dot"></span>LEFT CHAMBER</span>
              <span>CYAN = x &nbsp;|&nbsp; AMBER = CONST</span>
            </div>
            <div class="terms-container">${renderTerms("left")}</div>
          </div>

          <div class="equals-core">=</div>

          <div class="chamber-panel right interactive ${this.flashMode}">
            <div class="chamber-header">
              <span><span class="dot"></span>RIGHT CHAMBER</span>
              <span>BALANCE CORE</span>
            </div>
            <div class="terms-container">${renderTerms("right")}</div>
          </div>
        </div>

        <div class="feedback-banner ${this.feedbackTone}">${this.feedbackText}</div>
      </div>

      <div class="control-deck interactive">
        <div class="deck-row">
          <span class="row-tag">SIMPLIFY</span>
          <div class="btn-strip">
            <button type="button" class="lab-btn violet" id="btn-distribute" ${!ev.hasGroups ? "disabled" : ""}>Distribute ( )</button>
            <button type="button" class="lab-btn cyan" id="btn-combine" ${!ev.canCombineLeft && !ev.canCombineRight ? "disabled" : ""}>Combine Like Terms</button>
            <button type="button" class="lab-btn" id="btn-undo" ${this.history.length === 0 ? "disabled" : ""}>Undo</button>
            <button type="button" class="lab-btn" id="btn-reset">Reset</button>
          </div>
        </div>

        <div class="deck-row">
          <span class="row-tag">DUAL VALVES</span>
          <div class="btn-strip">${valveButtonsHtml}</div>
        </div>

        <div class="route-row">
          <button type="button" class="route-btn unique ${ev.isSolvedUnique ? "ready" : ""}" data-route="unique">
            <span>UNIQUE SOLUTION</span>
            <small>${uniqueSub}</small>
          </button>
          <button type="button" class="route-btn none ${ev.isCancelledContradiction ? "ready" : ""}" data-route="none">
            <span>NO SOLUTION VENT</span>
            <small>${noneSub}</small>
          </button>
          <button type="button" class="route-btn infinite ${ev.isCancelledIdentity ? "ready" : ""}" data-route="infinite">
            <span>INFINITE LOOP</span>
            <small>${infSub}</small>
          </button>
        </div>
      </div>
    ` : `
      ${titleModalHtml}
      ${puzzleModalHtml}
      ${endModalHtml}
      ${helpModalHtml}
    `;
      this.root.querySelector("#btn-start-shift")?.addEventListener("click", () => this.startShift(false));
      this.root.querySelector("#btn-restart-shift")?.addEventListener("click", () => this.startShift(false));
      this.root.querySelector("#btn-endless-shift")?.addEventListener("click", () => this.startShift(true));
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.state.muted = this.audio.toggleMute();
        this.render();
      });
      this.root.querySelector("#btn-help")?.addEventListener("click", () => {
        this.showHelp = true;
        this.render();
      });
      this.root.querySelector("#btn-close-help")?.addEventListener("click", () => {
        this.showHelp = false;
        this.render();
      });
      this.root.querySelector("#btn-distribute")?.addEventListener("click", () => this.handleDistributeNext());
      this.root.querySelector("#btn-combine")?.addEventListener("click", () => this.handleCombineAll());
      this.root.querySelector("#btn-undo")?.addEventListener("click", () => this.handleUndo());
      this.root.querySelector("#btn-reset")?.addEventListener("click", () => this.handleResetEquation());
      this.root.querySelectorAll(".term-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const side = btn.dataset.side;
          const id = btn.dataset.id ?? "";
          this.handleTermClick(side, id);
        });
      });
      this.root.querySelectorAll("[data-valve-idx]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.valveIdx);
          const op = valves[idx];
          if (op) this.handleBalanceValve(op);
        });
      });
      this.root.querySelectorAll("[data-route]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const route = btn.dataset.route;
          this.handleRoute(route);
        });
      });
      this.root.querySelectorAll("[data-reel]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const col = Number(btn.dataset.reel);
          this.tapPipeReel(col);
        });
      });
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }
    const bus = new eventemitter3_default();
    const audio = new LabAudio();
    const scene = new LabScene();
    scene.setBus(bus);
    const uiRoot = document.getElementById("ui-overlay");
    const vignette = document.getElementById("alarm-vignette");
    const ui = new LabUI(uiRoot, vignette, bus, audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "phaser-container",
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
      scene: [scene]
    });
    game.events.once("ready", () => {
      game.canvas?.addEventListener("webglcontextlost", (ev) => {
        ev.preventDefault();
      });
    });
    let paused = false;
    let lastTs = performance.now();
    const tickUiLoop = (ts) => {
      const dt = Math.min((ts - lastTs) / 1e3, 0.05);
      lastTs = ts;
      if (!paused) {
        ui.tick(dt);
      }
      requestAnimationFrame(tickUiLoop);
    };
    requestAnimationFrame(tickUiLoop);
    window.game = {
      get state() {
        return ui.state;
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          ui.tick(dt);
          if (scene.scene?.isActive()) {
            scene.stepSimulation(dt);
          }
        }
      },
      pause() {
        paused = true;
        game.scene.pause("LabScene");
      },
      resume() {
        paused = false;
        game.scene.resume("LabScene");
      },
      startShift() {
        ui.startShift(false);
      },
      triggerPuzzleForTest() {
        ui.startPipePuzzle();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLTRtN0ZqbS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiLCAiLi4vc3JjL3NjZW5lcy9MYWJTY2VuZS50cyIsICIuLi9zcmMvbWF0aC9lcXVhdGlvbnMudHMiLCAiLi4vc3JjL3VpL0xhYlVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgTGFiQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IExhYlNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvTGFiU2NlbmUnO1xuaW1wb3J0IHsgTGFiVUkgfSBmcm9tICcuL3VpL0xhYlVJJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZG9jdW1lbnQuZm9udHM/LnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICBjb25zdCBidXMgPSBuZXcgRXZlbnRFbWl0dGVyKCk7XG4gIGNvbnN0IGF1ZGlvID0gbmV3IExhYkF1ZGlvKCk7XG4gIGNvbnN0IHNjZW5lID0gbmV3IExhYlNjZW5lKCk7XG4gIHNjZW5lLnNldEJ1cyhidXMpO1xuXG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1vdmVybGF5JykgYXMgSFRNTEVsZW1lbnQ7XG4gIGNvbnN0IHZpZ25ldHRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2FsYXJtLXZpZ25ldHRlJykgYXMgSFRNTEVsZW1lbnQ7XG4gIGNvbnN0IHVpID0gbmV3IExhYlVJKHVpUm9vdCwgdmlnbmV0dGUsIGJ1cywgYXVkaW8pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ3BoYXNlci1jb250YWluZXInLFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwNzBkMTYnLFxuICAgIHNjYWxlOiB7XG4gICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgICAgaGVpZ2h0OiB3aW5kb3cuaW5uZXJIZWlnaHQsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgIGV2LnByZXZlbnREZWZhdWx0KCk7XG4gICAgfSk7XG4gIH0pO1xuXG4gIGxldCBwYXVzZWQgPSBmYWxzZTtcbiAgbGV0IGxhc3RUcyA9IHBlcmZvcm1hbmNlLm5vdygpO1xuXG4gIGNvbnN0IHRpY2tVaUxvb3AgPSAodHM6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKHRzIC0gbGFzdFRzKSAvIDEwMDAsIDAuMDUpO1xuICAgIGxhc3RUcyA9IHRzO1xuICAgIGlmICghcGF1c2VkKSB7XG4gICAgICB1aS50aWNrKGR0KTtcbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2tVaUxvb3ApO1xuICB9O1xuICByZXF1ZXN0QW5pbWF0aW9uRnJhbWUodGlja1VpTG9vcCk7XG5cbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHVpLnN0YXRlO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgdWkudGljayhkdCk7XG4gICAgICAgIGlmIChzY2VuZS5zY2VuZT8uaXNBY3RpdmUoKSkge1xuICAgICAgICAgIHNjZW5lLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBwYXVzZWQgPSB0cnVlO1xuICAgICAgZ2FtZS5zY2VuZS5wYXVzZSgnTGFiU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHBhdXNlZCA9IGZhbHNlO1xuICAgICAgZ2FtZS5zY2VuZS5yZXN1bWUoJ0xhYlNjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydFNoaWZ0KCkge1xuICAgICAgdWkuc3RhcnRTaGlmdChmYWxzZSk7XG4gICAgfSxcbiAgICB0cmlnZ2VyUHV6emxlRm9yVGVzdCgpIHtcbiAgICAgIHVpLnN0YXJ0UGlwZVB1enpsZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgY2xhc3MgTGFiQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIHVubG9ja2VkID0gZmFsc2U7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5tZ3IgPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzQsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ2VxX3JlZmluZXJ5X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vbGFiX2JnbS5tcDMnLFxuICAgICAgZGlzdHJpYnV0ZTogJ2Fzc2V0cy9hdWRpby9zZnhfZGlzdHJpYnV0ZS53YXYnLFxuICAgICAgY29tYmluZTogJ2Fzc2V0cy9hdWRpby9zZnhfY29tYmluZS53YXYnLFxuICAgICAgdmFsdmU6ICdhc3NldHMvYXVkaW8vc2Z4X3ZhbHZlLndhdicsXG4gICAgICBzdWNjZXNzOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdWNjZXNzLndhdicsXG4gICAgICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgICAgIHBpcGVfY2xpY2s6ICdhc3NldHMvYXVkaW8vc2Z4X3BpcGVfY2xpY2sud2F2JyxcbiAgICAgIHZlbnRfY2xlYXI6ICdhc3NldHMvYXVkaW8vc2Z4X3ZlbnRfY2xlYXIud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMudW5sb2NrZWQpIHtcbiAgICAgIHRoaXMudW5sb2NrZWQgPSB0cnVlO1xuICAgICAgdm9pZCB0aGlzLnByZWxvYWQoKS50aGVuKCgpID0+IHtcbiAgICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgICAgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbScsIHsgbG9vcDogdHJ1ZSwgdm9sdW1lOiAwLjM0LCBmYWRlTXM6IDMwMCB9KTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcGxheShrZXk6ICdkaXN0cmlidXRlJyB8ICdjb21iaW5lJyB8ICd2YWx2ZScgfCAnc3VjY2VzcycgfCAnZXJyb3InIHwgJ3BpcGVfY2xpY2snIHwgJ3ZlbnRfY2xlYXInLCB2b2x1bWUgPSAwLjg1KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLnVubG9ja2VkKSByZXR1cm47XG4gICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHsgdm9sdW1lLCBqaXR0ZXI6IDAuMDQgfSk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIHB1YmxpYyBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgdHlwZSBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5cbmludGVyZmFjZSBCdWJibGUge1xuICBnZng6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHNpZGU6ICdsZWZ0JyB8ICdyaWdodCc7XG4gIHJlbFg6IG51bWJlcjtcbiAgcmVsWTogbnVtYmVyO1xuICBzcGVlZDogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIExhYlNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBidXMhOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgbGVmdENoYW1iZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcmlnaHRDaGFtYmVyITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxlZnRWYWx2ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSByaWdodFZhbHZlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGxlZnRMYW1wITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHJpZ2h0TGFtcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBsZWZ0R2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgcmlnaHRHbG93ITogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgcHJpdmF0ZSBjb25kdWl0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJ1YmJsZXM6IEJ1YmJsZVtdID0gW107XG4gIHByaXZhdGUgcHJlc3N1cmUgPSAwO1xuICBwcml2YXRlIGFsYXJtUGhhc2UgPSAwO1xuICBwcml2YXRlIHZhbHZlU3BpblZlbCA9IDA7XG4gIHByaXZhdGUgcHV6emxlQWN0aXZlID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBvbkRpc3RyaWJ1dGUgPSAoKSA9PiB0aGlzLmJ1cnN0Q2hhbWJlcnMoMHhjMDg0ZmMsIDE2KTtcbiAgcHJpdmF0ZSBvbkNvbWJpbmUgPSAoKSA9PiB0aGlzLmJ1cnN0Q2hhbWJlcnMoMHgyMmQzZWUsIDE0KTtcbiAgcHJpdmF0ZSBvblZhbHZlID0gKCkgPT4ge1xuICAgIHRoaXMudmFsdmVTcGluVmVsID0gMTAuNTtcbiAgICB0aGlzLmJ1cnN0Q2hhbWJlcnMoMHgzOGJkZjgsIDE4KTtcbiAgfTtcbiAgcHJpdmF0ZSBvblJvdXRlU3VjY2VzcyA9ICgpID0+IHtcbiAgICB0aGlzLnZhbHZlU3BpblZlbCA9IDE0O1xuICAgIHRoaXMuYnVyc3RDaGFtYmVycygweDM0ZDM5OSwgMjgpO1xuICB9O1xuICBwcml2YXRlIG9uUm91dGVFcnJvciA9ICgpID0+IHtcbiAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyNjAsIDAuMDA4KTtcbiAgICB0aGlzLmJ1cnN0Q2hhbWJlcnMoMHhlZjQ0NDQsIDI0KTtcbiAgfTtcbiAgcHJpdmF0ZSBvblByZXNzdXJlQ2hhbmdlID0gKHA6IG51bWJlcikgPT4ge1xuICAgIHRoaXMucHJlc3N1cmUgPSBQaGFzZXIuTWF0aC5DbGFtcChwLCAwLCAxMDApO1xuICB9O1xuICBwcml2YXRlIG9uUHV6emxlU3RhdGUgPSAoYWN0aXZlOiBib29sZWFuKSA9PiB7XG4gICAgdGhpcy5wdXp6bGVBY3RpdmUgPSBhY3RpdmU7XG4gIH07XG4gIHByaXZhdGUgb25SZXNpemVCb3VuZCA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gIH07XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdMYWJTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QnVzKGJ1czogRXZlbnRFbWl0dGVyKTogdm9pZCB7XG4gICAgdGhpcy5idXMgPSBidXM7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9sYWJfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdnbGFzc19jaGFtYmVyJywgJ2Fzc2V0cy9zcHJpdGVzL2dsYXNzX2NoYW1iZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YWx2ZV93aGVlbCcsICdhc3NldHMvc3ByaXRlcy92YWx2ZV93aGVlbC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ3dhcm5pbmdfbGFtcCcsICdhc3NldHMvc3ByaXRlcy93YXJuaW5nX2xhbXAucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5wcmVzc3VyZSA9IDA7XG4gICAgdGhpcy5hbGFybVBoYXNlID0gMDtcbiAgICB0aGlzLnZhbHZlU3BpblZlbCA9IDA7XG4gICAgdGhpcy5wdXp6bGVBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLmJ1YmJsZXMgPSBbXTtcblxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnbGFiX2JnJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5jb25kdWl0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcblxuICAgIHRoaXMubGVmdENoYW1iZXIgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnZ2xhc3NfY2hhbWJlcicpLnNldE9yaWdpbigwLjUpLnNldEFscGhhKDAuNzIpO1xuICAgIHRoaXMucmlnaHRDaGFtYmVyID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2dsYXNzX2NoYW1iZXInKS5zZXRPcmlnaW4oMC41KS5zZXRBbHBoYSgwLjcyKTtcblxuICAgIHRoaXMubGVmdFZhbHZlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZhbHZlX3doZWVsJykuc2V0T3JpZ2luKDAuNSk7XG4gICAgdGhpcy5yaWdodFZhbHZlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZhbHZlX3doZWVsJykuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLmxlZnRHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUoMCwgMCwgOTUsIDB4ZWY0NDQ0LCAwLjApXG4gICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG4gICAgdGhpcy5yaWdodEdsb3cgPSB0aGlzLmFkZFxuICAgICAgLmNpcmNsZSgwLCAwLCA5NSwgMHhlZjQ0NDQsIDAuMClcbiAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcblxuICAgIHRoaXMubGVmdExhbXAgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd2FybmluZ19sYW1wJykuc2V0T3JpZ2luKDAuNSwgMC4xNSk7XG4gICAgdGhpcy5yaWdodExhbXAgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnd2FybmluZ19sYW1wJykuc2V0T3JpZ2luKDAuNSwgMC4xNSk7XG5cbiAgICAvLyBBbWJpZW50IGJ1YmJsZXMgaW5zaWRlIGJvdGggZ2xhc3MgY2hhbWJlcnNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IHNpZGU6ICdsZWZ0JyB8ICdyaWdodCcgPSBpIDwgOSA/ICdsZWZ0JyA6ICdyaWdodCc7XG4gICAgICBjb25zdCBjb2xvciA9IHNpZGUgPT09ICdsZWZ0JyA/IDB4MjJkM2VlIDogMHhmYmJmMjQ7XG4gICAgICBjb25zdCByID0gUGhhc2VyLk1hdGguQmV0d2VlbigzLCA3KTtcbiAgICAgIGNvbnN0IGJhc2VBbHBoYSA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI1LCAwLjY1KTtcbiAgICAgIGNvbnN0IGdmeCA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCByLCBjb2xvciwgYmFzZUFscGhhKS5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKTtcbiAgICAgIHRoaXMuYnViYmxlcy5wdXNoKHtcbiAgICAgICAgZ2Z4LFxuICAgICAgICBzaWRlLFxuICAgICAgICByZWxYOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTAuMjgsIDAuMjgpLFxuICAgICAgICByZWxZOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTAuMzQsIDAuMzQpLFxuICAgICAgICBzcGVlZDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAuMTQsIDAuMzIpLFxuICAgICAgICBiYXNlQWxwaGEsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgaWYgKHRoaXMuYnVzKSB7XG4gICAgICB0aGlzLmJ1cy5vbignZng6ZGlzdHJpYnV0ZScsIHRoaXMub25EaXN0cmlidXRlKTtcbiAgICAgIHRoaXMuYnVzLm9uKCdmeDpjb21iaW5lJywgdGhpcy5vbkNvbWJpbmUpO1xuICAgICAgdGhpcy5idXMub24oJ2Z4OnZhbHZlJywgdGhpcy5vblZhbHZlKTtcbiAgICAgIHRoaXMuYnVzLm9uKCdmeDpyb3V0ZS1zdWNjZXNzJywgdGhpcy5vblJvdXRlU3VjY2Vzcyk7XG4gICAgICB0aGlzLmJ1cy5vbignZng6cm91dGUtZXJyb3InLCB0aGlzLm9uUm91dGVFcnJvcik7XG4gICAgICB0aGlzLmJ1cy5vbignc3RhdGU6cHJlc3N1cmUnLCB0aGlzLm9uUHJlc3N1cmVDaGFuZ2UpO1xuICAgICAgdGhpcy5idXMub24oJ3N0YXRlOnB1enpsZScsIHRoaXMub25QdXp6bGVTdGF0ZSk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZTpyZWFkeScpO1xuICAgIH1cblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgICBpZiAodGhpcy5idXMpIHtcbiAgICAgICAgdGhpcy5idXMub2ZmKCdmeDpkaXN0cmlidXRlJywgdGhpcy5vbkRpc3RyaWJ1dGUpO1xuICAgICAgICB0aGlzLmJ1cy5vZmYoJ2Z4OmNvbWJpbmUnLCB0aGlzLm9uQ29tYmluZSk7XG4gICAgICAgIHRoaXMuYnVzLm9mZignZng6dmFsdmUnLCB0aGlzLm9uVmFsdmUpO1xuICAgICAgICB0aGlzLmJ1cy5vZmYoJ2Z4OnJvdXRlLXN1Y2Nlc3MnLCB0aGlzLm9uUm91dGVTdWNjZXNzKTtcbiAgICAgICAgdGhpcy5idXMub2ZmKCdmeDpyb3V0ZS1lcnJvcicsIHRoaXMub25Sb3V0ZUVycm9yKTtcbiAgICAgICAgdGhpcy5idXMub2ZmKCdzdGF0ZTpwcmVzc3VyZScsIHRoaXMub25QcmVzc3VyZUNoYW5nZSk7XG4gICAgICAgIHRoaXMuYnVzLm9mZignc3RhdGU6cHV6emxlJywgdGhpcy5vblB1enpsZVN0YXRlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuYmcpIHJldHVybjtcblxuICAgIC8vIENvdmVyIHZpZXdwb3J0IHdpdGggbGFiX2JnXG4gICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyAyMDQ4LCBoIC8gMTAyNCk7XG4gICAgdGhpcy5iZy5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KS5zZXRTY2FsZShiZ1NjYWxlKTtcblxuICAgIGNvbnN0IGNoYW1iZXJZID0gaCAqIDAuNDQ7XG4gICAgY29uc3QgY2hhbWJlck9mZnNldFggPSBNYXRoLm1pbih3ICogMC4yNiwgMjk1KTtcbiAgICBjb25zdCBjaGFtYmVyU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgoaCAqIDAuNTYpIC8gNTEyLCAwLjQyLCAwLjkyKTtcblxuICAgIHRoaXMubGVmdENoYW1iZXIuc2V0UG9zaXRpb24odyAqIDAuNSAtIGNoYW1iZXJPZmZzZXRYLCBjaGFtYmVyWSkuc2V0U2NhbGUoY2hhbWJlclNjYWxlKTtcbiAgICB0aGlzLnJpZ2h0Q2hhbWJlci5zZXRQb3NpdGlvbih3ICogMC41ICsgY2hhbWJlck9mZnNldFgsIGNoYW1iZXJZKS5zZXRTY2FsZShjaGFtYmVyU2NhbGUpO1xuXG4gICAgY29uc3QgdmFsdmVTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChoICogMC4xNikgLyAyNTYsIDAuMjQsIDAuNDYpO1xuICAgIGNvbnN0IHZhbHZlWSA9IGNoYW1iZXJZICsgY2hhbWJlclNjYWxlICogMTc1O1xuICAgIHRoaXMubGVmdFZhbHZlLnNldFBvc2l0aW9uKHcgKiAwLjUgLSBjaGFtYmVyT2Zmc2V0WCAqIDAuNDgsIHZhbHZlWSkuc2V0U2NhbGUodmFsdmVTY2FsZSk7XG4gICAgdGhpcy5yaWdodFZhbHZlLnNldFBvc2l0aW9uKHcgKiAwLjUgKyBjaGFtYmVyT2Zmc2V0WCAqIDAuNDgsIHZhbHZlWSkuc2V0U2NhbGUodmFsdmVTY2FsZSk7XG5cbiAgICBjb25zdCBsYW1wU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgoaCAqIDAuMTUpIC8gMjU2LCAwLjI0LCAwLjQ0KTtcbiAgICBjb25zdCBsYW1wWEluc2V0ID0gTWF0aC5tYXgoNDgsIHcgKiAwLjA4KTtcbiAgICBjb25zdCBsYW1wWSA9IE1hdGgubWF4KDgsIGggKiAwLjAyKTtcbiAgICB0aGlzLmxlZnRMYW1wLnNldFBvc2l0aW9uKGxhbXBYSW5zZXQsIGxhbXBZKS5zZXRTY2FsZShsYW1wU2NhbGUpO1xuICAgIHRoaXMucmlnaHRMYW1wLnNldFBvc2l0aW9uKHcgLSBsYW1wWEluc2V0LCBsYW1wWSkuc2V0U2NhbGUobGFtcFNjYWxlKTtcblxuICAgIHRoaXMubGVmdEdsb3cuc2V0UG9zaXRpb24obGFtcFhJbnNldCwgbGFtcFkgKyA1MiAqIGxhbXBTY2FsZSAqIDIuMikuc2V0U2NhbGUobGFtcFNjYWxlICogMi40KTtcbiAgICB0aGlzLnJpZ2h0R2xvdy5zZXRQb3NpdGlvbih3IC0gbGFtcFhJbnNldCwgbGFtcFkgKyA1MiAqIGxhbXBTY2FsZSAqIDIuMikuc2V0U2NhbGUobGFtcFNjYWxlICogMi40KTtcblxuICAgIC8vIERyYXcgc3luY2hyb25pemVkIGNvbm5lY3RpbmcgY29uZHVpdHMgYmV0d2VlbiBjaGFtYmVycyAmIHZhbHZlc1xuICAgIHRoaXMuY29uZHVpdEdmeC5jbGVhcigpO1xuICAgIGNvbnN0IHBpcGVZID0gY2hhbWJlclk7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgxMCwgMHgxNjMxNGMsIDAuODUpO1xuICAgIHRoaXMuY29uZHVpdEdmeC5saW5lQmV0d2Vlbih0aGlzLmxlZnRDaGFtYmVyLngsIHBpcGVZLCB0aGlzLnJpZ2h0Q2hhbWJlci54LCBwaXBlWSk7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgzLCAweDM4YmRmOCwgMC41NSk7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVCZXR3ZWVuKHRoaXMubGVmdENoYW1iZXIueCwgcGlwZVksIHRoaXMucmlnaHRDaGFtYmVyLngsIHBpcGVZKTtcblxuICAgIC8vIExvd2VyIHZhbHZlIGJyaWRnZSBwaXBlXG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSg4LCAweDFlMjkzYiwgMC45KTtcbiAgICB0aGlzLmNvbmR1aXRHZngubGluZUJldHdlZW4odGhpcy5sZWZ0Q2hhbWJlci54LCB2YWx2ZVksIHRoaXMucmlnaHRDaGFtYmVyLngsIHZhbHZlWSk7XG4gICAgdGhpcy5jb25kdWl0R2Z4LmxpbmVTdHlsZSgyLCAweGY1OWUwYiwgMC41KTtcbiAgICB0aGlzLmNvbmR1aXRHZngubGluZUJldHdlZW4odGhpcy5sZWZ0Q2hhbWJlci54LCB2YWx2ZVksIHRoaXMucmlnaHRDaGFtYmVyLngsIHZhbHZlWSk7XG4gIH1cblxuICBwcml2YXRlIGJ1cnN0Q2hhbWJlcnMoY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IG9yaWdpbnMgPSBbXG4gICAgICB7IHg6IHRoaXMubGVmdENoYW1iZXIueCwgeTogdGhpcy5sZWZ0Q2hhbWJlci55IH0sXG4gICAgICB7IHg6IHRoaXMucmlnaHRDaGFtYmVyLngsIHk6IHRoaXMucmlnaHRDaGFtYmVyLnkgfSxcbiAgICBdO1xuICAgIGZvciAoY29uc3QgbyBvZiBvcmlnaW5zKSB7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50IC8gMjsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGFuZ2xlID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDAsIE1hdGguUEkgKiAyKTtcbiAgICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigzNiwgMTE1KTtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuYWRkXG4gICAgICAgICAgLmNpcmNsZShvLngsIG8ueSwgUGhhc2VyLk1hdGguQmV0d2VlbigzLCA2KSwgY29sb3IsIDAuOSlcbiAgICAgICAgICAuc2V0QmxlbmRNb2RlKFBoYXNlci5CbGVuZE1vZGVzLkFERCk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogcCxcbiAgICAgICAgICB4OiBvLnggKyBNYXRoLmNvcyhhbmdsZSkgKiBkaXN0LFxuICAgICAgICAgIHk6IG8ueSArIE1hdGguc2luKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgc2NhbGU6IDAuMixcbiAgICAgICAgICBkdXJhdGlvbjogUGhhc2VyLk1hdGguQmV0d2VlbigzMjAsIDU2MCksXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHAuZGVzdHJveSgpLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHRTZWM6IG51bWJlcik6IHZvaWQge1xuICAgIC8vIFNwaW4gc3luY2hyb25pemVkIHZhbHZlIHdoZWVsc1xuICAgIGlmICh0aGlzLnZhbHZlU3BpblZlbCA+IDAuMDUpIHtcbiAgICAgIHRoaXMubGVmdFZhbHZlLnJvdGF0aW9uICs9IHRoaXMudmFsdmVTcGluVmVsICogZHRTZWM7XG4gICAgICB0aGlzLnJpZ2h0VmFsdmUucm90YXRpb24gLT0gdGhpcy52YWx2ZVNwaW5WZWwgKiBkdFNlYztcbiAgICAgIHRoaXMudmFsdmVTcGluVmVsICo9IE1hdGgucG93KDAuMDgsIGR0U2VjKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5sZWZ0VmFsdmUucm90YXRpb24gKz0gMC4xMiAqIGR0U2VjO1xuICAgICAgdGhpcy5yaWdodFZhbHZlLnJvdGF0aW9uIC09IDAuMTIgKiBkdFNlYztcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgcmlzaW5nIGNoZW1pY2FsIGJ1YmJsZXMgaW5zaWRlIHR3aW4gY2hhbWJlcnNcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5idWJibGVzKSB7XG4gICAgICBjb25zdCBjaCA9IGIuc2lkZSA9PT0gJ2xlZnQnID8gdGhpcy5sZWZ0Q2hhbWJlciA6IHRoaXMucmlnaHRDaGFtYmVyO1xuICAgICAgYi5yZWxZIC09IGIuc3BlZWQgKiBkdFNlYztcbiAgICAgIGlmIChiLnJlbFkgPCAtMC4zNCkge1xuICAgICAgICBiLnJlbFkgPSAwLjM0O1xuICAgICAgICBiLnJlbFggPSBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTAuMjQsIDAuMjQpO1xuICAgICAgfVxuICAgICAgY29uc3QgZHcgPSBjaC5kaXNwbGF5V2lkdGg7XG4gICAgICBjb25zdCBkaCA9IGNoLmRpc3BsYXlIZWlnaHQ7XG4gICAgICBiLmdmeC5zZXRQb3NpdGlvbihcbiAgICAgICAgY2gueCArIGIucmVsWCAqIGR3ICsgTWF0aC5zaW4odGhpcy5hbGFybVBoYXNlICogMiArIGIucmVsWSAqIDEyKSAqIDMsXG4gICAgICAgIGNoLnkgKyBiLnJlbFkgKiBkaFxuICAgICAgKTtcbiAgICAgIGIuZ2Z4LnNldEFscGhhKGIuYmFzZUFscGhhICogKDAuNyArIDAuMyAqIE1hdGguc2luKHRoaXMuYWxhcm1QaGFzZSAqIDMgKyBiLnJlbFggKiAxMCkpKTtcbiAgICB9XG5cbiAgICAvLyBXYXJuaW5nIGxhbXBzIHB1bHNlIGJyaWdodCByZWQgYXMgcHJlc3N1cmUgaW5jcmVhc2VzXG4gICAgY29uc3Qgc3BlZWQgPSB0aGlzLnB1enpsZUFjdGl2ZSA/IDExLjAgOiAyLjUgKyAodGhpcy5wcmVzc3VyZSAvIDEwMCkgKiA3LjA7XG4gICAgdGhpcy5hbGFybVBoYXNlICs9IGR0U2VjICogc3BlZWQ7XG4gICAgY29uc3QgcHVsc2UgPSAwLjUgKyAwLjUgKiBNYXRoLnNpbih0aGlzLmFsYXJtUGhhc2UpO1xuXG4gICAgaWYgKHRoaXMucHJlc3N1cmUgPj0gMjUgfHwgdGhpcy5wdXp6bGVBY3RpdmUpIHtcbiAgICAgIGNvbnN0IGludGVuc2l0eSA9IHRoaXMucHV6emxlQWN0aXZlID8gMC45MiA6IFBoYXNlci5NYXRoLkNsYW1wKCh0aGlzLnByZXNzdXJlIC0gMTUpIC8gODUsIDAuMiwgMC44NSk7XG4gICAgICBjb25zdCBnbG93QWxwaGEgPSBpbnRlbnNpdHkgKiAoMC4yMiArIDAuNjIgKiBwdWxzZSk7XG4gICAgICB0aGlzLmxlZnRHbG93LnNldEFscGhhKGdsb3dBbHBoYSk7XG4gICAgICB0aGlzLnJpZ2h0R2xvdy5zZXRBbHBoYShnbG93QWxwaGEpO1xuICAgICAgY29uc3QgcmVkVGludCA9IHB1bHNlID4gMC40NSA/IDB4ZmYzYjNiIDogMHhmZjk5OTk7XG4gICAgICB0aGlzLmxlZnRMYW1wLnNldFRpbnQocmVkVGludCk7XG4gICAgICB0aGlzLnJpZ2h0TGFtcC5zZXRUaW50KHJlZFRpbnQpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLmxlZnRHbG93LnNldEFscGhhKDApO1xuICAgICAgdGhpcy5yaWdodEdsb3cuc2V0QWxwaGEoMCk7XG4gICAgICB0aGlzLmxlZnRMYW1wLmNsZWFyVGludCgpO1xuICAgICAgdGhpcy5yaWdodExhbXAuY2xlYXJUaW50KCk7XG4gICAgfVxuICB9XG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhLCA1MCkgLyAxMDAwO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBCYWxhbmNlT3AsIEVxdWF0aW9uRXZhbCwgRXF1YXRpb25TdGF0ZSwgRXhwck5vZGUsIExldmVsU3BlYywgU2lkZSwgU29sdXRpb25UeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5sZXQgX3VpZCA9IDE7XG5mdW5jdGlvbiBuZXh0SWQocHJlZml4ID0gJ24nKTogc3RyaW5nIHtcbiAgcmV0dXJuIGAke3ByZWZpeH1fJHtfdWlkKyt9YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNsb25lRXF1YXRpb24oZXE6IEVxdWF0aW9uU3RhdGUpOiBFcXVhdGlvblN0YXRlIHtcbiAgcmV0dXJuIHtcbiAgICBsZWZ0OiBlcS5sZWZ0Lm1hcCgobikgPT4gKHsgLi4ubiB9KSksXG4gICAgcmlnaHQ6IGVxLnJpZ2h0Lm1hcCgobikgPT4gKHsgLi4ubiB9KSksXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZEVxdWF0aW9uRnJvbVNwZWMoc3BlYzogTGV2ZWxTcGVjKTogRXF1YXRpb25TdGF0ZSB7XG4gIHJldHVybiB7XG4gICAgbGVmdDogc3BlYy5pbml0aWFsLmxlZnQubWFwKChuKSA9PiAoeyAuLi5uLCBpZDogbmV4dElkKCdMJykgfSBhcyBFeHByTm9kZSkpLFxuICAgIHJpZ2h0OiBzcGVjLmluaXRpYWwucmlnaHQubWFwKChuKSA9PiAoeyAuLi5uLCBpZDogbmV4dElkKCdSJykgfSBhcyBFeHByTm9kZSkpLFxuICB9O1xufVxuXG5mdW5jdGlvbiBnY2QoYTogbnVtYmVyLCBiOiBudW1iZXIpOiBudW1iZXIge1xuICBsZXQgeCA9IE1hdGguYWJzKGEpO1xuICBsZXQgeSA9IE1hdGguYWJzKGIpO1xuICB3aGlsZSAoeSAhPT0gMCkge1xuICAgIGNvbnN0IHQgPSB4ICUgeTtcbiAgICB4ID0geTtcbiAgICB5ID0gdDtcbiAgfVxuICByZXR1cm4geCB8fCAxO1xufVxuXG5mdW5jdGlvbiBmb3JtYXRGcmFjdGlvbihudW06IG51bWJlciwgZGVuOiBudW1iZXIpOiBzdHJpbmcge1xuICBpZiAoZGVuIDwgMCkge1xuICAgIG51bSA9IC1udW07XG4gICAgZGVuID0gLWRlbjtcbiAgfVxuICBjb25zdCBnID0gZ2NkKG51bSwgZGVuKTtcbiAgY29uc3Qgcm4gPSBudW0gLyBnO1xuICBjb25zdCByZCA9IGRlbiAvIGc7XG4gIGlmIChyZCA9PT0gMSkgcmV0dXJuIGAke3JufWA7XG4gIHJldHVybiBgJHtybn0vJHtyZH1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZVNpZGVUb3RhbHMobm9kZXM6IEV4cHJOb2RlW10pOiB7IHg6IG51bWJlcjsgYzogbnVtYmVyIH0ge1xuICBsZXQgeCA9IDA7XG4gIGxldCBjID0gMDtcbiAgZm9yIChjb25zdCBuIG9mIG5vZGVzKSB7XG4gICAgaWYgKG4ua2luZCA9PT0gJ3ZhcicpIHtcbiAgICAgIHggKz0gbi5jb2VmZjtcbiAgICB9IGVsc2UgaWYgKG4ua2luZCA9PT0gJ2NvbnN0Jykge1xuICAgICAgYyArPSBuLnZhbHVlO1xuICAgIH0gZWxzZSB7XG4gICAgICB4ICs9IG4uY29lZmYgKiBuLnhDb2VmZjtcbiAgICAgIGMgKz0gbi5jb2VmZiAqIG4uY29uc3RhbnQ7XG4gICAgfVxuICB9XG4gIHJldHVybiB7IHgsIGMgfTtcbn1cblxuZnVuY3Rpb24gaGFzQ29tYmluYWJsZUxpa2VUZXJtcyhub2RlczogRXhwck5vZGVbXSk6IGJvb2xlYW4ge1xuICBsZXQgdmFyQ291bnQgPSAwO1xuICBsZXQgY29uc3RDb3VudCA9IDA7XG4gIGZvciAoY29uc3QgbiBvZiBub2Rlcykge1xuICAgIGlmIChuLmtpbmQgPT09ICd2YXInKSB2YXJDb3VudCsrO1xuICAgIGVsc2UgaWYgKG4ua2luZCA9PT0gJ2NvbnN0JykgY29uc3RDb3VudCsrO1xuICB9XG4gIHJldHVybiB2YXJDb3VudCA+PSAyIHx8IGNvbnN0Q291bnQgPj0gMjtcbn1cblxuZnVuY3Rpb24gbm9ybWFsaXplWmVyb1NpZGUobm9kZXM6IEV4cHJOb2RlW10sIHNpZGU6IFNpZGUpOiBFeHByTm9kZVtdIHtcbiAgY29uc3QgY2xlYW5lZCA9IG5vZGVzLmZpbHRlcigobikgPT4ge1xuICAgIGlmIChuLmtpbmQgPT09ICd2YXInKSByZXR1cm4gbi5jb2VmZiAhPT0gMDtcbiAgICBpZiAobi5raW5kID09PSAnY29uc3QnKSByZXR1cm4gbi52YWx1ZSAhPT0gMDtcbiAgICByZXR1cm4gbi5jb2VmZiAhPT0gMDtcbiAgfSk7XG4gIGlmIChjbGVhbmVkLmxlbmd0aCA9PT0gMCkge1xuICAgIHJldHVybiBbeyBraW5kOiAnY29uc3QnLCBpZDogbmV4dElkKHNpZGUgPT09ICdsZWZ0JyA/ICdMJyA6ICdSJyksIHZhbHVlOiAwIH1dO1xuICB9XG4gIHJldHVybiBjbGVhbmVkO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVFcXVhdGlvbihlcTogRXF1YXRpb25TdGF0ZSk6IEVxdWF0aW9uRXZhbCB7XG4gIGNvbnN0IGxlZnRUb3QgPSBjb21wdXRlU2lkZVRvdGFscyhlcS5sZWZ0KTtcbiAgY29uc3QgcmlnaHRUb3QgPSBjb21wdXRlU2lkZVRvdGFscyhlcS5yaWdodCk7XG4gIGNvbnN0IG5ldFggPSBsZWZ0VG90LnggLSByaWdodFRvdC54O1xuICBjb25zdCBuZXRDID0gcmlnaHRUb3QuYyAtIGxlZnRUb3QuYztcblxuICBsZXQgc29sdXRpb25UeXBlOiBTb2x1dGlvblR5cGU7XG4gIGxldCB1bmlxdWVWYWx1ZTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIGxldCB1bmlxdWVMYWJlbDogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG5cbiAgaWYgKG5ldFggIT09IDApIHtcbiAgICBzb2x1dGlvblR5cGUgPSAndW5pcXVlJztcbiAgICB1bmlxdWVWYWx1ZSA9IG5ldEMgLyBuZXRYO1xuICAgIHVuaXF1ZUxhYmVsID0gZm9ybWF0RnJhY3Rpb24obmV0QywgbmV0WCk7XG4gIH0gZWxzZSBpZiAobmV0QyA9PT0gMCkge1xuICAgIHNvbHV0aW9uVHlwZSA9ICdpbmZpbml0ZSc7XG4gIH0gZWxzZSB7XG4gICAgc29sdXRpb25UeXBlID0gJ25vbmUnO1xuICB9XG5cbiAgY29uc3QgaGFzR3JvdXBzID0gZXEubGVmdC5zb21lKChuKSA9PiBuLmtpbmQgPT09ICdncm91cCcpIHx8IGVxLnJpZ2h0LnNvbWUoKG4pID0+IG4ua2luZCA9PT0gJ2dyb3VwJyk7XG4gIGNvbnN0IGNhbkNvbWJpbmVMZWZ0ID0gaGFzQ29tYmluYWJsZUxpa2VUZXJtcyhlcS5sZWZ0KTtcbiAgY29uc3QgY2FuQ29tYmluZVJpZ2h0ID0gaGFzQ29tYmluYWJsZUxpa2VUZXJtcyhlcS5yaWdodCk7XG5cbiAgY29uc3QgbGVmdE9ubHlYID1cbiAgICAhaGFzR3JvdXBzICYmXG4gICAgZXEubGVmdC5sZW5ndGggPT09IDEgJiZcbiAgICBlcS5sZWZ0WzBdLmtpbmQgPT09ICd2YXInICYmXG4gICAgZXEubGVmdFswXS5jb2VmZiA9PT0gMSAmJlxuICAgIGVxLnJpZ2h0Lmxlbmd0aCA9PT0gMSAmJlxuICAgIGVxLnJpZ2h0WzBdLmtpbmQgPT09ICdjb25zdCc7XG5cbiAgY29uc3QgcmlnaHRPbmx5WCA9XG4gICAgIWhhc0dyb3VwcyAmJlxuICAgIGVxLnJpZ2h0Lmxlbmd0aCA9PT0gMSAmJlxuICAgIGVxLnJpZ2h0WzBdLmtpbmQgPT09ICd2YXInICYmXG4gICAgZXEucmlnaHRbMF0uY29lZmYgPT09IDEgJiZcbiAgICBlcS5sZWZ0Lmxlbmd0aCA9PT0gMSAmJlxuICAgIGVxLmxlZnRbMF0ua2luZCA9PT0gJ2NvbnN0JztcblxuICBjb25zdCBpc1NvbHZlZFVuaXF1ZSA9IGxlZnRPbmx5WCB8fCByaWdodE9ubHlYO1xuXG4gIGNvbnN0IG5vVmFyc1JlbWFpbmluZyA9XG4gICAgIWhhc0dyb3VwcyAmJlxuICAgICFlcS5sZWZ0LnNvbWUoKG4pID0+IG4ua2luZCA9PT0gJ3ZhcicpICYmXG4gICAgIWVxLnJpZ2h0LnNvbWUoKG4pID0+IG4ua2luZCA9PT0gJ3ZhcicpICYmXG4gICAgIWNhbkNvbWJpbmVMZWZ0ICYmXG4gICAgIWNhbkNvbWJpbmVSaWdodDtcblxuICBjb25zdCBpc0NhbmNlbGxlZENvbnRyYWRpY3Rpb24gPSBub1ZhcnNSZW1haW5pbmcgJiYgbGVmdFRvdC5jICE9PSByaWdodFRvdC5jO1xuICBjb25zdCBpc0NhbmNlbGxlZElkZW50aXR5ID0gbm9WYXJzUmVtYWluaW5nICYmIGxlZnRUb3QuYyA9PT0gcmlnaHRUb3QuYztcblxuICAvLyBEZXRlY3QgYXggPSBiIG9yIGIgPSBheCByZWFkeSBmb3IgZGl2aXNpb25cbiAgbGV0IGRpdmlkZUZhY3RvcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIGlmICghaGFzR3JvdXBzICYmICFjYW5Db21iaW5lTGVmdCAmJiAhY2FuQ29tYmluZVJpZ2h0KSB7XG4gICAgaWYgKFxuICAgICAgZXEubGVmdC5sZW5ndGggPT09IDEgJiZcbiAgICAgIGVxLmxlZnRbMF0ua2luZCA9PT0gJ3ZhcicgJiZcbiAgICAgIGVxLmxlZnRbMF0uY29lZmYgIT09IDEgJiZcbiAgICAgIGVxLmxlZnRbMF0uY29lZmYgIT09IDAgJiZcbiAgICAgIGVxLnJpZ2h0Lmxlbmd0aCA9PT0gMSAmJlxuICAgICAgZXEucmlnaHRbMF0ua2luZCA9PT0gJ2NvbnN0J1xuICAgICkge1xuICAgICAgZGl2aWRlRmFjdG9yID0gZXEubGVmdFswXS5jb2VmZjtcbiAgICB9IGVsc2UgaWYgKFxuICAgICAgZXEucmlnaHQubGVuZ3RoID09PSAxICYmXG4gICAgICBlcS5yaWdodFswXS5raW5kID09PSAndmFyJyAmJlxuICAgICAgZXEucmlnaHRbMF0uY29lZmYgIT09IDEgJiZcbiAgICAgIGVxLnJpZ2h0WzBdLmNvZWZmICE9PSAwICYmXG4gICAgICBlcS5sZWZ0Lmxlbmd0aCA9PT0gMSAmJlxuICAgICAgZXEubGVmdFswXS5raW5kID09PSAnY29uc3QnXG4gICAgKSB7XG4gICAgICBkaXZpZGVGYWN0b3IgPSBlcS5yaWdodFswXS5jb2VmZjtcbiAgICB9XG4gIH1cblxuICByZXR1cm4ge1xuICAgIHNvbHV0aW9uVHlwZSxcbiAgICB1bmlxdWVWYWx1ZSxcbiAgICB1bmlxdWVMYWJlbCxcbiAgICBoYXNHcm91cHMsXG4gICAgY2FuQ29tYmluZUxlZnQsXG4gICAgY2FuQ29tYmluZVJpZ2h0LFxuICAgIGlzU29sdmVkVW5pcXVlLFxuICAgIGlzQ2FuY2VsbGVkQ29udHJhZGljdGlvbixcbiAgICBpc0NhbmNlbGxlZElkZW50aXR5LFxuICAgIGRpdmlkZUZhY3RvcixcbiAgICBsZWZ0WDogbGVmdFRvdC54LFxuICAgIGxlZnRDOiBsZWZ0VG90LmMsXG4gICAgcmlnaHRYOiByaWdodFRvdC54LFxuICAgIHJpZ2h0QzogcmlnaHRUb3QuYyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRpc3RyaWJ1dGVHcm91cChcbiAgZXE6IEVxdWF0aW9uU3RhdGUsXG4gIHNpZGU6IFNpZGUsXG4gIG5vZGVJZDogc3RyaW5nXG4pOiB7IG5leHQ6IEVxdWF0aW9uU3RhdGU7IGV4cGFuZGVkVGV4dDogc3RyaW5nIH0gfCBudWxsIHtcbiAgY29uc3QgbmV4dCA9IGNsb25lRXF1YXRpb24oZXEpO1xuICBjb25zdCBhcnIgPSBuZXh0W3NpZGVdO1xuICBjb25zdCBpZHggPSBhcnIuZmluZEluZGV4KChuKSA9PiBuLmlkID09PSBub2RlSWQgJiYgbi5raW5kID09PSAnZ3JvdXAnKTtcbiAgaWYgKGlkeCA9PT0gLTEpIHJldHVybiBudWxsO1xuXG4gIGNvbnN0IGcgPSBhcnJbaWR4XTtcbiAgaWYgKGcua2luZCAhPT0gJ2dyb3VwJykgcmV0dXJuIG51bGw7XG5cbiAgY29uc3QgdmFyQ29lZmYgPSBnLmNvZWZmICogZy54Q29lZmY7XG4gIGNvbnN0IGNvbnN0VmFsID0gZy5jb2VmZiAqIGcuY29uc3RhbnQ7XG4gIGNvbnN0IHJlcGxhY2VtZW50OiBFeHByTm9kZVtdID0gW107XG4gIGlmICh2YXJDb2VmZiAhPT0gMCkge1xuICAgIHJlcGxhY2VtZW50LnB1c2goeyBraW5kOiAndmFyJywgaWQ6IG5leHRJZChzaWRlID09PSAnbGVmdCcgPyAnTCcgOiAnUicpLCBjb2VmZjogdmFyQ29lZmYgfSk7XG4gIH1cbiAgaWYgKGNvbnN0VmFsICE9PSAwIHx8IHJlcGxhY2VtZW50Lmxlbmd0aCA9PT0gMCkge1xuICAgIHJlcGxhY2VtZW50LnB1c2goeyBraW5kOiAnY29uc3QnLCBpZDogbmV4dElkKHNpZGUgPT09ICdsZWZ0JyA/ICdMJyA6ICdSJyksIHZhbHVlOiBjb25zdFZhbCB9KTtcbiAgfVxuICBhcnIuc3BsaWNlKGlkeCwgMSwgLi4ucmVwbGFjZW1lbnQpO1xuICBuZXh0W3NpZGVdID0gbm9ybWFsaXplWmVyb1NpZGUoYXJyLCBzaWRlKTtcblxuICBjb25zdCBleHBhbmRlZFRleHQgPSBgJHtmb3JtYXROb2RlKGcsIHRydWUpfSBcdTIxOTIgJHtmb3JtYXRTaWRlKHJlcGxhY2VtZW50KX1gO1xuICByZXR1cm4geyBuZXh0LCBleHBhbmRlZFRleHQgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGRpc3RyaWJ1dGVOZXh0R3JvdXAoXG4gIGVxOiBFcXVhdGlvblN0YXRlXG4pOiB7IG5leHQ6IEVxdWF0aW9uU3RhdGU7IHNpZGU6IFNpZGU7IGV4cGFuZGVkVGV4dDogc3RyaW5nIH0gfCBudWxsIHtcbiAgZm9yIChjb25zdCBzaWRlIG9mIFsnbGVmdCcsICdyaWdodCddIGFzIFNpZGVbXSkge1xuICAgIGNvbnN0IGcgPSBlcVtzaWRlXS5maW5kKChuKSA9PiBuLmtpbmQgPT09ICdncm91cCcpO1xuICAgIGlmIChnKSB7XG4gICAgICBjb25zdCByZXMgPSBkaXN0cmlidXRlR3JvdXAoZXEsIHNpZGUsIGcuaWQpO1xuICAgICAgaWYgKHJlcykgcmV0dXJuIHsgLi4ucmVzLCBzaWRlIH07XG4gICAgfVxuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tYmluZVR3b05vZGVzKFxuICBlcTogRXF1YXRpb25TdGF0ZSxcbiAgc2lkZTogU2lkZSxcbiAgaWRBOiBzdHJpbmcsXG4gIGlkQjogc3RyaW5nXG4pOiB7IG5leHQ6IEVxdWF0aW9uU3RhdGU7IHN1bW1hcnk6IHN0cmluZyB9IHwgbnVsbCB7XG4gIGlmIChpZEEgPT09IGlkQikgcmV0dXJuIG51bGw7XG4gIGNvbnN0IG5leHQgPSBjbG9uZUVxdWF0aW9uKGVxKTtcbiAgY29uc3QgYXJyID0gbmV4dFtzaWRlXTtcbiAgY29uc3QgaWR4QSA9IGFyci5maW5kSW5kZXgoKG4pID0+IG4uaWQgPT09IGlkQSk7XG4gIGNvbnN0IGlkeEIgPSBhcnIuZmluZEluZGV4KChuKSA9PiBuLmlkID09PSBpZEIpO1xuICBpZiAoaWR4QSA9PT0gLTEgfHwgaWR4QiA9PT0gLTEpIHJldHVybiBudWxsO1xuXG4gIGNvbnN0IGEgPSBhcnJbaWR4QV07XG4gIGNvbnN0IGIgPSBhcnJbaWR4Ql07XG4gIGlmIChhLmtpbmQgPT09ICdncm91cCcgfHwgYi5raW5kID09PSAnZ3JvdXAnIHx8IGEua2luZCAhPT0gYi5raW5kKSByZXR1cm4gbnVsbDtcblxuICBjb25zdCBmaXJzdElkeCA9IE1hdGgubWluKGlkeEEsIGlkeEIpO1xuICBjb25zdCBzZWNvbmRJZHggPSBNYXRoLm1heChpZHhBLCBpZHhCKTtcblxuICBsZXQgc3VtbWFyeSA9ICcnO1xuICBpZiAoYS5raW5kID09PSAndmFyJyAmJiBiLmtpbmQgPT09ICd2YXInKSB7XG4gICAgY29uc3Qgc3VtID0gYS5jb2VmZiArIGIuY29lZmY7XG4gICAgc3VtbWFyeSA9IGAke2Zvcm1hdE5vZGUoYSwgdHJ1ZSl9ICR7Zm9ybWF0Tm9kZShiLCBmYWxzZSl9IFx1MjE5MiAke3N1bSA9PT0gMCA/ICcwJyA6IGZvcm1hdFZhcihzdW0sIHRydWUpfWA7XG4gICAgYXJyLnNwbGljZShzZWNvbmRJZHgsIDEpO1xuICAgIGlmIChzdW0gPT09IDApIHtcbiAgICAgIGFyci5zcGxpY2UoZmlyc3RJZHgsIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICBhcnJbZmlyc3RJZHhdID0geyBraW5kOiAndmFyJywgaWQ6IG5leHRJZChzaWRlID09PSAnbGVmdCcgPyAnTCcgOiAnUicpLCBjb2VmZjogc3VtIH07XG4gICAgfVxuICB9IGVsc2UgaWYgKGEua2luZCA9PT0gJ2NvbnN0JyAmJiBiLmtpbmQgPT09ICdjb25zdCcpIHtcbiAgICBjb25zdCBzdW0gPSBhLnZhbHVlICsgYi52YWx1ZTtcbiAgICBzdW1tYXJ5ID0gYCR7Zm9ybWF0Tm9kZShhLCB0cnVlKX0gJHtmb3JtYXROb2RlKGIsIGZhbHNlKX0gXHUyMTkyICR7c3VtfWA7XG4gICAgYXJyLnNwbGljZShzZWNvbmRJZHgsIDEpO1xuICAgIGlmIChzdW0gPT09IDApIHtcbiAgICAgIGFyci5zcGxpY2UoZmlyc3RJZHgsIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICBhcnJbZmlyc3RJZHhdID0geyBraW5kOiAnY29uc3QnLCBpZDogbmV4dElkKHNpZGUgPT09ICdsZWZ0JyA/ICdMJyA6ICdSJyksIHZhbHVlOiBzdW0gfTtcbiAgICB9XG4gIH1cblxuICBuZXh0W3NpZGVdID0gbm9ybWFsaXplWmVyb1NpZGUoYXJyLCBzaWRlKTtcbiAgcmV0dXJuIHsgbmV4dCwgc3VtbWFyeSB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tYmluZUFsbExpa2VUZXJtcyhlcTogRXF1YXRpb25TdGF0ZSk6IHsgbmV4dDogRXF1YXRpb25TdGF0ZTsgc3VtbWFyeTogc3RyaW5nIH0gfCBudWxsIHtcbiAgY29uc3QgbmV4dCA9IGNsb25lRXF1YXRpb24oZXEpO1xuICBsZXQgY2hhbmdlZCA9IGZhbHNlO1xuXG4gIGZvciAoY29uc3Qgc2lkZSBvZiBbJ2xlZnQnLCAncmlnaHQnXSBhcyBTaWRlW10pIHtcbiAgICBjb25zdCBhcnIgPSBuZXh0W3NpZGVdO1xuICAgIGlmICghaGFzQ29tYmluYWJsZUxpa2VUZXJtcyhhcnIpKSBjb250aW51ZTtcbiAgICBjaGFuZ2VkID0gdHJ1ZTtcbiAgICBjb25zdCBncm91cHMgPSBhcnIuZmlsdGVyKChuKSA9PiBuLmtpbmQgPT09ICdncm91cCcpO1xuICAgIGxldCB2YXJTdW0gPSAwO1xuICAgIGxldCBoYXNWYXIgPSBmYWxzZTtcbiAgICBsZXQgY29uc3RTdW0gPSAwO1xuICAgIGxldCBoYXNDb25zdCA9IGZhbHNlO1xuXG4gICAgZm9yIChjb25zdCBuIG9mIGFycikge1xuICAgICAgaWYgKG4ua2luZCA9PT0gJ3ZhcicpIHtcbiAgICAgICAgdmFyU3VtICs9IG4uY29lZmY7XG4gICAgICAgIGhhc1ZhciA9IHRydWU7XG4gICAgICB9IGVsc2UgaWYgKG4ua2luZCA9PT0gJ2NvbnN0Jykge1xuICAgICAgICBjb25zdFN1bSArPSBuLnZhbHVlO1xuICAgICAgICBoYXNDb25zdCA9IHRydWU7XG4gICAgICB9XG4gICAgfVxuXG4gICAgY29uc3QgcmVidWlsdDogRXhwck5vZGVbXSA9IFsuLi5ncm91cHNdO1xuICAgIGlmIChoYXNWYXIgJiYgdmFyU3VtICE9PSAwKSB7XG4gICAgICByZWJ1aWx0LnB1c2goeyBraW5kOiAndmFyJywgaWQ6IG5leHRJZChzaWRlID09PSAnbGVmdCcgPyAnTCcgOiAnUicpLCBjb2VmZjogdmFyU3VtIH0pO1xuICAgIH1cbiAgICBpZiAoaGFzQ29uc3QgJiYgY29uc3RTdW0gIT09IDApIHtcbiAgICAgIHJlYnVpbHQucHVzaCh7IGtpbmQ6ICdjb25zdCcsIGlkOiBuZXh0SWQoc2lkZSA9PT0gJ2xlZnQnID8gJ0wnIDogJ1InKSwgdmFsdWU6IGNvbnN0U3VtIH0pO1xuICAgIH1cbiAgICBuZXh0W3NpZGVdID0gbm9ybWFsaXplWmVyb1NpZGUocmVidWlsdCwgc2lkZSk7XG4gIH1cblxuICBpZiAoIWNoYW5nZWQpIHJldHVybiBudWxsO1xuICByZXR1cm4geyBuZXh0LCBzdW1tYXJ5OiAnQ29tYmluZWQgbGlrZSB0ZXJtcyBhY3Jvc3MgY2hhbWJlcnMnIH07XG59XG5cbmZ1bmN0aW9uIGFkZFZhclRvU2lkZShub2RlczogRXhwck5vZGVbXSwgZGVsdGE6IG51bWJlciwgc2lkZTogU2lkZSk6IEV4cHJOb2RlW10ge1xuICBjb25zdCBhcnIgPSBub2Rlcy5tYXAoKG4pID0+ICh7IC4uLm4gfSkpO1xuICBjb25zdCBleGlzdGluZ0lkeCA9IGFyci5maW5kSW5kZXgoKG4pID0+IG4ua2luZCA9PT0gJ3ZhcicpO1xuICBpZiAoZXhpc3RpbmdJZHggIT09IC0xICYmIGFycltleGlzdGluZ0lkeF0ua2luZCA9PT0gJ3ZhcicpIHtcbiAgICBjb25zdCB1cGRhdGVkID0gYXJyW2V4aXN0aW5nSWR4XS5jb2VmZiArIGRlbHRhO1xuICAgIGlmICh1cGRhdGVkID09PSAwKSB7XG4gICAgICBhcnIuc3BsaWNlKGV4aXN0aW5nSWR4LCAxKTtcbiAgICB9IGVsc2Uge1xuICAgICAgYXJyW2V4aXN0aW5nSWR4XSA9IHsga2luZDogJ3ZhcicsIGlkOiBuZXh0SWQoc2lkZSA9PT0gJ2xlZnQnID8gJ0wnIDogJ1InKSwgY29lZmY6IHVwZGF0ZWQgfTtcbiAgICB9XG4gIH0gZWxzZSBpZiAoZGVsdGEgIT09IDApIHtcbiAgICBhcnIudW5zaGlmdCh7IGtpbmQ6ICd2YXInLCBpZDogbmV4dElkKHNpZGUgPT09ICdsZWZ0JyA/ICdMJyA6ICdSJyksIGNvZWZmOiBkZWx0YSB9KTtcbiAgfVxuICByZXR1cm4gbm9ybWFsaXplWmVyb1NpZGUoYXJyLCBzaWRlKTtcbn1cblxuZnVuY3Rpb24gYWRkQ29uc3RUb1NpZGUobm9kZXM6IEV4cHJOb2RlW10sIGRlbHRhOiBudW1iZXIsIHNpZGU6IFNpZGUpOiBFeHByTm9kZVtdIHtcbiAgY29uc3QgYXJyID0gbm9kZXMubWFwKChuKSA9PiAoeyAuLi5uIH0pKTtcbiAgY29uc3QgZXhpc3RpbmdJZHggPSBhcnIuZmluZEluZGV4KChuKSA9PiBuLmtpbmQgPT09ICdjb25zdCcpO1xuICBpZiAoZXhpc3RpbmdJZHggIT09IC0xICYmIGFycltleGlzdGluZ0lkeF0ua2luZCA9PT0gJ2NvbnN0Jykge1xuICAgIGNvbnN0IHVwZGF0ZWQgPSBhcnJbZXhpc3RpbmdJZHhdLnZhbHVlICsgZGVsdGE7XG4gICAgaWYgKHVwZGF0ZWQgPT09IDApIHtcbiAgICAgIGFyci5zcGxpY2UoZXhpc3RpbmdJZHgsIDEpO1xuICAgIH0gZWxzZSB7XG4gICAgICBhcnJbZXhpc3RpbmdJZHhdID0geyBraW5kOiAnY29uc3QnLCBpZDogbmV4dElkKHNpZGUgPT09ICdsZWZ0JyA/ICdMJyA6ICdSJyksIHZhbHVlOiB1cGRhdGVkIH07XG4gICAgfVxuICB9IGVsc2UgaWYgKGRlbHRhICE9PSAwKSB7XG4gICAgYXJyLnB1c2goeyBraW5kOiAnY29uc3QnLCBpZDogbmV4dElkKHNpZGUgPT09ICdsZWZ0JyA/ICdMJyA6ICdSJyksIHZhbHVlOiBkZWx0YSB9KTtcbiAgfVxuICByZXR1cm4gbm9ybWFsaXplWmVyb1NpZGUoYXJyLCBzaWRlKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFwcGx5QmFsYW5jZU9wKFxuICBlcTogRXF1YXRpb25TdGF0ZSxcbiAgb3A6IEJhbGFuY2VPcFxuKTogeyBuZXh0OiBFcXVhdGlvblN0YXRlOyBzdW1tYXJ5OiBzdHJpbmcgfSB8IG51bGwge1xuICBjb25zdCBuZXh0ID0gY2xvbmVFcXVhdGlvbihlcSk7XG5cbiAgaWYgKG9wLmtpbmQgPT09ICdhZGRWYXInKSB7XG4gICAgbmV4dC5sZWZ0ID0gYWRkVmFyVG9TaWRlKG5leHQubGVmdCwgb3AuY29lZmYsICdsZWZ0Jyk7XG4gICAgbmV4dC5yaWdodCA9IGFkZFZhclRvU2lkZShuZXh0LnJpZ2h0LCBvcC5jb2VmZiwgJ3JpZ2h0Jyk7XG4gICAgcmV0dXJuIHsgbmV4dCwgc3VtbWFyeTogYEFwcGxpZWQgJHtvcC5sYWJlbH0gdG8gYm90aCBjaGFtYmVyc2AgfTtcbiAgfVxuXG4gIGlmIChvcC5raW5kID09PSAnYWRkQ29uc3QnKSB7XG4gICAgbmV4dC5sZWZ0ID0gYWRkQ29uc3RUb1NpZGUobmV4dC5sZWZ0LCBvcC52YWx1ZSwgJ2xlZnQnKTtcbiAgICBuZXh0LnJpZ2h0ID0gYWRkQ29uc3RUb1NpZGUobmV4dC5yaWdodCwgb3AudmFsdWUsICdyaWdodCcpO1xuICAgIHJldHVybiB7IG5leHQsIHN1bW1hcnk6IGBBcHBsaWVkICR7b3AubGFiZWx9IHRvIGJvdGggY2hhbWJlcnNgIH07XG4gIH1cblxuICBpZiAob3Aua2luZCA9PT0gJ2RpdmlkZScpIHtcbiAgICBpZiAob3AuZGl2aXNvciA9PT0gMCkgcmV0dXJuIG51bGw7XG4gICAgLy8gQ2hlY2sgZGl2aXNpYmlsaXR5IGZvciBjbGVhbiBpbnRlZ2Vyc1xuICAgIGZvciAoY29uc3Qgc2lkZSBvZiBbJ2xlZnQnLCAncmlnaHQnXSBhcyBTaWRlW10pIHtcbiAgICAgIGZvciAoY29uc3QgbiBvZiBuZXh0W3NpZGVdKSB7XG4gICAgICAgIGlmIChuLmtpbmQgPT09ICdncm91cCcpIHJldHVybiBudWxsO1xuICAgICAgICBpZiAobi5raW5kID09PSAndmFyJyAmJiBuLmNvZWZmICUgb3AuZGl2aXNvciAhPT0gMCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGlmIChuLmtpbmQgPT09ICdjb25zdCcgJiYgbi52YWx1ZSAlIG9wLmRpdmlzb3IgIT09IDApIHJldHVybiBudWxsO1xuICAgICAgfVxuICAgIH1cbiAgICBmb3IgKGNvbnN0IHNpZGUgb2YgWydsZWZ0JywgJ3JpZ2h0J10gYXMgU2lkZVtdKSB7XG4gICAgICBuZXh0W3NpZGVdID0gbmV4dFtzaWRlXS5tYXAoKG4pID0+IHtcbiAgICAgICAgaWYgKG4ua2luZCA9PT0gJ3ZhcicpIHtcbiAgICAgICAgICByZXR1cm4geyBraW5kOiAndmFyJywgaWQ6IG5leHRJZChzaWRlID09PSAnbGVmdCcgPyAnTCcgOiAnUicpLCBjb2VmZjogbi5jb2VmZiAvIG9wLmRpdmlzb3IgfTtcbiAgICAgICAgfVxuICAgICAgICBpZiAobi5raW5kID09PSAnY29uc3QnKSB7XG4gICAgICAgICAgcmV0dXJuIHsga2luZDogJ2NvbnN0JywgaWQ6IG5leHRJZChzaWRlID09PSAnbGVmdCcgPyAnTCcgOiAnUicpLCB2YWx1ZTogbi52YWx1ZSAvIG9wLmRpdmlzb3IgfTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm4gbjtcbiAgICAgIH0pO1xuICAgICAgbmV4dFtzaWRlXSA9IG5vcm1hbGl6ZVplcm9TaWRlKG5leHRbc2lkZV0sIHNpZGUpO1xuICAgIH1cbiAgICByZXR1cm4geyBuZXh0LCBzdW1tYXJ5OiBgRGl2aWRlZCBib3RoIGNoYW1iZXJzIGJ5ICR7b3AuZGl2aXNvcn1gIH07XG4gIH1cblxuICByZXR1cm4gbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldFNtYXJ0VmFsdmVzKGVxOiBFcXVhdGlvblN0YXRlKTogQmFsYW5jZU9wW10ge1xuICBjb25zdCBldiA9IGV2YWx1YXRlRXF1YXRpb24oZXEpO1xuICBpZiAoZXYuaGFzR3JvdXBzKSByZXR1cm4gW107XG5cbiAgY29uc3Qgb3BzOiBCYWxhbmNlT3BbXSA9IFtdO1xuICBjb25zdCBzZWVuID0gbmV3IFNldDxzdHJpbmc+KCk7XG5cbiAgY29uc3QgcHVzaE9wID0gKG9wOiBCYWxhbmNlT3ApID0+IHtcbiAgICBjb25zdCBrZXkgPSBvcC5raW5kID09PSAnYWRkVmFyJyA/IGB2OiR7b3AuY29lZmZ9YCA6IG9wLmtpbmQgPT09ICdhZGRDb25zdCcgPyBgYzoke29wLnZhbHVlfWAgOiBgZDoke29wLmRpdmlzb3J9YDtcbiAgICBpZiAoc2Vlbi5oYXMoa2V5KSkgcmV0dXJuO1xuICAgIHNlZW4uYWRkKGtleSk7XG4gICAgb3BzLnB1c2gob3ApO1xuICB9O1xuXG4gIC8vIElmIHJlYWR5IHRvIGRpdmlkZSAoYXggPSBiKSwgcHJpb3JpdGl6ZSBkaXZpZGUgYnkgYSAoYW5kIGEgZGlzdHJhY3RvciBzaWduIGlmIG5lZWRlZClcbiAgaWYgKGV2LmRpdmlkZUZhY3RvciAhPT0gbnVsbCAmJiBldi5kaXZpZGVGYWN0b3IgIT09IDEpIHtcbiAgICBwdXNoT3AoeyBraW5kOiAnZGl2aWRlJywgZGl2aXNvcjogZXYuZGl2aWRlRmFjdG9yLCBsYWJlbDogYFx1MDBGNyAke2V2LmRpdmlkZUZhY3Rvcn1gIH0pO1xuICB9XG5cbiAgLy8gVmFyaWFibGUtY2xlYXJpbmcgaW52ZXJzZSB2YWx2ZXMgZnJvbSBib3RoIHNpZGVzXG4gIGNvbnN0IHZhckNvZWZmczogbnVtYmVyW10gPSBbXTtcbiAgZm9yIChjb25zdCBuIG9mIFsuLi5lcS5sZWZ0LCAuLi5lcS5yaWdodF0pIHtcbiAgICBpZiAobi5raW5kID09PSAndmFyJyAmJiBuLmNvZWZmICE9PSAwKSB2YXJDb2VmZnMucHVzaChuLmNvZWZmKTtcbiAgfVxuICBmb3IgKGNvbnN0IGMgb2YgdmFyQ29lZmZzKSB7XG4gICAgY29uc3QgaW52ID0gLWM7XG4gICAgcHVzaE9wKHtcbiAgICAgIGtpbmQ6ICdhZGRWYXInLFxuICAgICAgY29lZmY6IGludixcbiAgICAgIGxhYmVsOiBgJHtpbnYgPiAwID8gJysnIDogJ1x1MjIxMid9JHtNYXRoLmFicyhpbnYpID09PSAxID8gJycgOiBNYXRoLmFicyhpbnYpfXhgLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gQ29uc3RhbnQtY2xlYXJpbmcgaW52ZXJzZSB2YWx2ZXMgZnJvbSBib3RoIHNpZGVzXG4gIGNvbnN0IGNvbnN0VmFsczogbnVtYmVyW10gPSBbXTtcbiAgZm9yIChjb25zdCBuIG9mIFsuLi5lcS5sZWZ0LCAuLi5lcS5yaWdodF0pIHtcbiAgICBpZiAobi5raW5kID09PSAnY29uc3QnICYmIG4udmFsdWUgIT09IDApIGNvbnN0VmFscy5wdXNoKG4udmFsdWUpO1xuICB9XG4gIGZvciAoY29uc3QgdiBvZiBjb25zdFZhbHMpIHtcbiAgICBjb25zdCBpbnYgPSAtdjtcbiAgICBwdXNoT3Aoe1xuICAgICAga2luZDogJ2FkZENvbnN0JyxcbiAgICAgIHZhbHVlOiBpbnYsXG4gICAgICBsYWJlbDogYCR7aW52ID4gMCA/ICcrJyA6ICdcdTIyMTInfSR7TWF0aC5hYnMoaW52KX1gLFxuICAgIH0pO1xuICB9XG5cbiAgLy8gQWRkIG9uZSBwbGF1c2libGUgb3Bwb3NpdGUtc2lnbiBkaXN0cmFjdG9yIGlmIHdlIGhhdmUgcm9vbSBhbmQgZXF1YXRpb24gaXNuJ3Qgc29sdmVkIHlldFxuICBpZiAoIWV2LmlzU29sdmVkVW5pcXVlICYmICFldi5pc0NhbmNlbGxlZENvbnRyYWRpY3Rpb24gJiYgIWV2LmlzQ2FuY2VsbGVkSWRlbnRpdHkgJiYgb3BzLmxlbmd0aCA8IDUpIHtcbiAgICBpZiAodmFyQ29lZmZzLmxlbmd0aCA+IDApIHtcbiAgICAgIGNvbnN0IGQgPSB2YXJDb2VmZnNbMF07XG4gICAgICBwdXNoT3Aoe1xuICAgICAgICBraW5kOiAnYWRkVmFyJyxcbiAgICAgICAgY29lZmY6IGQsXG4gICAgICAgIGxhYmVsOiBgJHtkID4gMCA/ICcrJyA6ICdcdTIyMTInfSR7TWF0aC5hYnMoZCkgPT09IDEgPyAnJyA6IE1hdGguYWJzKGQpfXhgLFxuICAgICAgfSk7XG4gICAgfSBlbHNlIGlmIChjb25zdFZhbHMubGVuZ3RoID4gMCkge1xuICAgICAgY29uc3QgZCA9IGNvbnN0VmFsc1swXTtcbiAgICAgIHB1c2hPcCh7XG4gICAgICAgIGtpbmQ6ICdhZGRDb25zdCcsXG4gICAgICAgIHZhbHVlOiBkLFxuICAgICAgICBsYWJlbDogYCR7ZCA+IDAgPyAnKycgOiAnXHUyMjEyJ30ke01hdGguYWJzKGQpfWAsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICByZXR1cm4gb3BzLnNsaWNlKDAsIDYpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0VmFyKGNvZWZmOiBudW1iZXIsIGlzRmlyc3Q6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBjb25zdCBhYnMgPSBNYXRoLmFicyhjb2VmZik7XG4gIGNvbnN0IG1hZyA9IGFicyA9PT0gMSA/ICd4JyA6IGAke2Fic314YDtcbiAgaWYgKGlzRmlyc3QpIHJldHVybiBjb2VmZiA8IDAgPyBgXHUyMjEyJHttYWd9YCA6IG1hZztcbiAgcmV0dXJuIGNvZWZmIDwgMCA/IGBcdTIyMTIgJHttYWd9YCA6IGArICR7bWFnfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDb25zdCh2YWw6IG51bWJlciwgaXNGaXJzdDogYm9vbGVhbik6IHN0cmluZyB7XG4gIGNvbnN0IGFicyA9IE1hdGguYWJzKHZhbCk7XG4gIGlmIChpc0ZpcnN0KSByZXR1cm4gdmFsIDwgMCA/IGBcdTIyMTIke2Fic31gIDogYCR7YWJzfWA7XG4gIHJldHVybiB2YWwgPCAwID8gYFx1MjIxMiAke2Fic31gIDogYCsgJHthYnN9YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE5vZGUobm9kZTogRXhwck5vZGUsIGlzRmlyc3Q6IGJvb2xlYW4pOiBzdHJpbmcge1xuICBpZiAobm9kZS5raW5kID09PSAndmFyJykgcmV0dXJuIGZvcm1hdFZhcihub2RlLmNvZWZmLCBpc0ZpcnN0KTtcbiAgaWYgKG5vZGUua2luZCA9PT0gJ2NvbnN0JykgcmV0dXJuIGZvcm1hdENvbnN0KG5vZGUudmFsdWUsIGlzRmlyc3QpO1xuXG4gIGNvbnN0IGlubmVyWCA9IGZvcm1hdFZhcihub2RlLnhDb2VmZiwgdHJ1ZSk7XG4gIGNvbnN0IGlubmVyQyA9IG5vZGUuY29uc3RhbnQgPT09IDAgPyAnJyA6IGAgJHtmb3JtYXRDb25zdChub2RlLmNvbnN0YW50LCBmYWxzZSl9YDtcbiAgY29uc3QgaW5uZXIgPSBgKCR7aW5uZXJYfSR7aW5uZXJDfSlgO1xuICBjb25zdCBhYnMgPSBNYXRoLmFicyhub2RlLmNvZWZmKTtcbiAgY29uc3QgY29lZlN0ciA9IGFicyA9PT0gMSA/ICcnIDogYCR7YWJzfWA7XG4gIGlmIChpc0ZpcnN0KSB7XG4gICAgcmV0dXJuIG5vZGUuY29lZmYgPCAwID8gYFx1MjIxMiR7Y29lZlN0cn0ke2lubmVyfWAgOiBgJHtjb2VmU3RyfSR7aW5uZXJ9YDtcbiAgfVxuICByZXR1cm4gbm9kZS5jb2VmZiA8IDAgPyBgXHUyMjEyICR7Y29lZlN0cn0ke2lubmVyfWAgOiBgKyAke2NvZWZTdHJ9JHtpbm5lcn1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U2lkZShub2RlczogRXhwck5vZGVbXSk6IHN0cmluZyB7XG4gIGlmIChub2Rlcy5sZW5ndGggPT09IDApIHJldHVybiAnMCc7XG4gIHJldHVybiBub2Rlcy5tYXAoKG4sIGkpID0+IGZvcm1hdE5vZGUobiwgaSA9PT0gMCkpLmpvaW4oJyAnKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdEVxdWF0aW9uKGVxOiBFcXVhdGlvblN0YXRlKTogc3RyaW5nIHtcbiAgcmV0dXJuIGAke2Zvcm1hdFNpZGUoZXEubGVmdCl9ID0gJHtmb3JtYXRTaWRlKGVxLnJpZ2h0KX1gO1xufVxuXG4vLyBDdXJhdGVkIEdyYWRlIDggTXVsdGktU3RlcCBMaW5lYXIgRXF1YXRpb24gUHJvZ3Jlc3Npb24gKDEyIFNoaWZ0cylcbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsU3BlY1tdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgdGl0bGU6ICdEdWFsLUNoYW1iZXIgQ2FsaWJyYXRpb24nLFxuICAgIHRpZXI6ICdDQUxJQlJBVElPTicsXG4gICAgaGludDogJ1VzZSBhIER1YWwtQ2hhbWJlciBWYWx2ZSAoXHUyMjEyeCkgdG8gY2xlYXIgeCBmcm9tIHRoZSByaWdodCBzaWRlLCB0aGVuIGlzb2xhdGUgeC4nLFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGxlZnQ6IFt7IGtpbmQ6ICd2YXInLCBjb2VmZjogMiB9LCB7IGtpbmQ6ICdjb25zdCcsIHZhbHVlOiA0IH1dLFxuICAgICAgcmlnaHQ6IFt7IGtpbmQ6ICd2YXInLCBjb2VmZjogMSB9LCB7IGtpbmQ6ICdjb25zdCcsIHZhbHVlOiA5IH1dLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICB0aXRsZTogJ1BhcmVudGhlc2lzIEV4cGFuc2lvbicsXG4gICAgdGllcjogJ0RJU1RSSUJVVElPTicsXG4gICAgaGludDogJ1RhcCB0aGUgcHVycGxlIGdyb3VwIDMoeCArIDIpIHRvIGRpc3RyaWJ1dGUgaXQgYmVmb3JlIGJhbGFuY2luZyB0aGUgY2hhbWJlcnMuJyxcbiAgICBpbml0aWFsOiB7XG4gICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogMywgeENvZWZmOiAxLCBjb25zdGFudDogMiB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAndmFyJywgY29lZmY6IDIgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogMTAgfV0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIHRpdGxlOiAnSGFybW9uaWMgSWRlbnRpdHkgTG9vcCcsXG4gICAgdGllcjogJ0lERU5USVRZIFRFU1QnLFxuICAgIGhpbnQ6ICdEaXN0cmlidXRlIGJvdGggc2lkZXMsIGNvbWJpbmUgbGlrZSB0ZXJtcywgYW5kIGNsZWFyIDN4IHRvIHNlZSB3aGF0IHJlbWFpbnMhJyxcbiAgICBpbml0aWFsOiB7XG4gICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogMiwgeENvZWZmOiAxLCBjb25zdGFudDogMyB9LCB7IGtpbmQ6ICd2YXInLCBjb2VmZjogMSB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogMywgeENvZWZmOiAxLCBjb25zdGFudDogMiB9XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgdGl0bGU6ICdOZWdhdGl2ZSBDb25zdGFudCBWYWx2ZScsXG4gICAgdGllcjogJ01VTFRJLVNURVAnLFxuICAgIGhpbnQ6ICdFeHBhbmQgNCh4IFx1MjIxMiAxKSwgY2xlYXIgMnggZnJvbSBib3RoIGNoYW1iZXJzLCBhZGQgNCwgdGhlbiBkaXZpZGUgYnkgMi4nLFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGxlZnQ6IFt7IGtpbmQ6ICdncm91cCcsIGNvZWZmOiA0LCB4Q29lZmY6IDEsIGNvbnN0YW50OiAtMSB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAndmFyJywgY29lZmY6IDIgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogNiB9XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgdGl0bGU6ICdDb250cmFkaWN0aW9uIFB1cmdlJyxcbiAgICB0aWVyOiAnTk8tU09MVVRJT04gVkVOVCcsXG4gICAgaGludDogJ0V4cGFuZCwgY29tYmluZSBsaWtlIHRlcm1zLCB0aGVuIGNsZWFyIDV4IGZyb20gYm90aCBzaWRlcyB0byByZXZlYWwgYSBjb250cmFkaWN0aW9uLicsXG4gICAgaW5pdGlhbDoge1xuICAgICAgbGVmdDogW3sga2luZDogJ2dyb3VwJywgY29lZmY6IDMsIHhDb2VmZjogMiwgY29uc3RhbnQ6IDEgfSwgeyBraW5kOiAndmFyJywgY29lZmY6IC0xIH1dLFxuICAgICAgcmlnaHQ6IFt7IGtpbmQ6ICd2YXInLCBjb2VmZjogNSB9LCB7IGtpbmQ6ICdjb25zdCcsIHZhbHVlOiA4IH1dLFxuICAgIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICB0aXRsZTogJ1R3aW4tU2lkZSBTeW50aGVzaXMnLFxuICAgIHRpZXI6ICdDT01CSU5FICYgU09MVkUnLFxuICAgIGhpbnQ6ICdEaXN0cmlidXRlIG9uIHRoZSByaWdodCwgdGhlbiBjb21iaW5lIGxpa2UgdGVybXMgaW4gYm90aCBjaGFtYmVycy4nLFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGxlZnQ6IFt7IGtpbmQ6ICd2YXInLCBjb2VmZjogNSB9LCB7IGtpbmQ6ICdjb25zdCcsIHZhbHVlOiAtMyB9LCB7IGtpbmQ6ICd2YXInLCBjb2VmZjogMiB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogNCwgeENvZWZmOiAxLCBjb25zdGFudDogMyB9LCB7IGtpbmQ6ICdjb25zdCcsIHZhbHVlOiAtMyB9XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDcsXG4gICAgdGl0bGU6ICdTdWItWmVybyBSZXNvbmFuY2UnLFxuICAgIHRpZXI6ICdJREVOVElUWSBURVNUJyxcbiAgICBoaW50OiAnRXhwYW5kIDIoM3ggXHUyMjEyIDQpLCBjb21iaW5lIGNvbnN0YW50cywgYW5kIGNhbmNlbCB0aGUgdmFyaWFibGUgdGVybXMuJyxcbiAgICBpbml0aWFsOiB7XG4gICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogMiwgeENvZWZmOiAzLCBjb25zdGFudDogLTQgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogNSB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAndmFyJywgY29lZmY6IDYgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogLTMgfV0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiA4LFxuICAgIHRpdGxlOiAnRHVhbC1Qb2QgQ29udHJhZGljdGlvbicsXG4gICAgdGllcjogJ05PLVNPTFVUSU9OIFZFTlQnLFxuICAgIGhpbnQ6ICdEaXN0cmlidXRlIGJvdGggY29udGFpbm1lbnQgcG9kcywgY29tYmluZSBsaWtlIHRlcm1zLCB0aGVuIGNsZWFyIDJ4LicsXG4gICAgaW5pdGlhbDoge1xuICAgICAgbGVmdDogW3sga2luZDogJ2dyb3VwJywgY29lZmY6IDQsIHhDb2VmZjogMSwgY29uc3RhbnQ6IDIgfSwgeyBraW5kOiAndmFyJywgY29lZmY6IC0yIH1dLFxuICAgICAgcmlnaHQ6IFt7IGtpbmQ6ICdncm91cCcsIGNvZWZmOiAyLCB4Q29lZmY6IDEsIGNvbnN0YW50OiAtMyB9XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDksXG4gICAgdGl0bGU6ICdIaWdoLVlpZWxkIFJlZmluZXJ5JyxcbiAgICB0aWVyOiAnTVVMVEktU1RFUCcsXG4gICAgaGludDogJ0Rpc3RyaWJ1dGUgYm90aCBzaWRlcywgY29tYmluZSBhbGwgbGlrZSB0ZXJtcywgYW5kIGlzb2xhdGUgeCBjbGVhbmx5LicsXG4gICAgaW5pdGlhbDoge1xuICAgICAgbGVmdDogW3sga2luZDogJ2dyb3VwJywgY29lZmY6IDMsIHhDb2VmZjogMSwgY29uc3RhbnQ6IC0yIH0sIHsga2luZDogJ3ZhcicsIGNvZWZmOiA0IH1dLFxuICAgICAgcmlnaHQ6IFt7IGtpbmQ6ICdncm91cCcsIGNvZWZmOiAyLCB4Q29lZmY6IDIsIGNvbnN0YW50OiAzIH0sIHsga2luZDogJ2NvbnN0JywgdmFsdWU6IDMgfV0sXG4gICAgfSxcbiAgfSxcbiAge1xuICAgIGlkOiAxMCxcbiAgICB0aXRsZTogJ01pcnJvciBFcXVpbGlicml1bScsXG4gICAgdGllcjogJ0lERU5USVRZIFRFU1QnLFxuICAgIGhpbnQ6ICdXYXRjaCB0aGUgc2lnbnMgY2xvc2VseSB3aGVuIGV4cGFuZGluZyBhbmQgY29tYmluaW5nIGJvdGggY2hhbWJlcnMhJyxcbiAgICBpbml0aWFsOiB7XG4gICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogNSwgeENvZWZmOiAxLCBjb25zdGFudDogLTEgfSwgeyBraW5kOiAndmFyJywgY29lZmY6IC0yIH1dLFxuICAgICAgcmlnaHQ6IFt7IGtpbmQ6ICdncm91cCcsIGNvZWZmOiAzLCB4Q29lZmY6IDEsIGNvbnN0YW50OiAyIH0sIHsga2luZDogJ2NvbnN0JywgdmFsdWU6IC0xMSB9XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDExLFxuICAgIHRpdGxlOiAnT3ZlcnByZXNzdXJlIEZhdWx0JyxcbiAgICB0aWVyOiAnTk8tU09MVVRJT04gVkVOVCcsXG4gICAgaGludDogJ0V4cGFuZCBib3RoIHBvZHMgYW5kIHRlc3Qgd2hldGhlciB0aGUgcmVtYWluaW5nIGNvbnN0YW50cyBhZ3JlZS4nLFxuICAgIGluaXRpYWw6IHtcbiAgICAgIGxlZnQ6IFt7IGtpbmQ6ICdncm91cCcsIGNvZWZmOiAyLCB4Q29lZmY6IDQsIGNvbnN0YW50OiAtMyB9LCB7IGtpbmQ6ICd2YXInLCBjb2VmZjogLTMgfV0sXG4gICAgICByaWdodDogW3sga2luZDogJ2dyb3VwJywgY29lZmY6IDUsIHhDb2VmZjogMSwgY29uc3RhbnQ6IDEgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogMiB9XSxcbiAgICB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDEyLFxuICAgIHRpdGxlOiAnTWFzdGVyIFJlYWN0b3IgU3RhYmlsaXphdGlvbicsXG4gICAgdGllcjogJ0ZJTkFMIFNISUZUJyxcbiAgICBoaW50OiAnRGlzdHJpYnV0ZSBib3RoIGNoYW1iZXJzLCBzaW1wbGlmeSBjb25zdGFudHMsIGJhbGFuY2UgeCwgYW5kIGRpdmlkZSB0byBzdGFiaWxpemUhJyxcbiAgICBpbml0aWFsOiB7XG4gICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogNCwgeENvZWZmOiAyLCBjb25zdGFudDogLTMgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogNiB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogMiwgeENvZWZmOiAxLCBjb25zdGFudDogOSB9XSxcbiAgICB9LFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdlbmVyYXRlRW5kbGVzc0xldmVsKHNoaWZ0TnVtYmVyOiBudW1iZXIpOiBMZXZlbFNwZWMge1xuICBjb25zdCBtb2RlID0gc2hpZnROdW1iZXIgJSAzOyAvLyAwOiB1bmlxdWUsIDE6IG5vbmUsIDI6IGluZmluaXRlXG4gIGNvbnN0IGEgPSAyICsgKHNoaWZ0TnVtYmVyICUgMyk7IC8vIDIuLjRcbiAgY29uc3QgYiA9IDEgKyAoKHNoaWZ0TnVtYmVyICogMikgJSAzKTsgLy8gMS4uM1xuICBjb25zdCBjID0gKChzaGlmdE51bWJlciAqIDMpICUgNSkgLSAyIHx8IDI7IC8vIG5vbi16ZXJvIC0yLi4zXG5cbiAgaWYgKG1vZGUgPT09IDApIHtcbiAgICAvLyBVbmlxdWU6IGEoYnggKyBjKSA9IGR4ICsgZSB3aXRoIGludGVnZXIgc29sdXRpb24geFNvbFxuICAgIGNvbnN0IHhTb2wgPSAoKHNoaWZ0TnVtYmVyICogNSkgJSA5KSAtIDMgfHwgNDtcbiAgICBjb25zdCB0b3RhbExlZnRYID0gYSAqIGI7XG4gICAgY29uc3QgZCA9IHRvdGFsTGVmdFggLSAyOyAvLyBuZXQgeCA9IDIgc28gXHUwMEY3MiBpcyBhbHdheXMgY2xlYW4hXG4gICAgY29uc3QgdG90YWxMZWZ0QyA9IGEgKiBjO1xuICAgIGNvbnN0IGUgPSB0b3RhbExlZnRYICogeFNvbCArIHRvdGFsTGVmdEMgLSBkICogeFNvbDtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IHNoaWZ0TnVtYmVyLFxuICAgICAgdGl0bGU6IGBFbmRsZXNzIFJlYWN0b3IgIyR7c2hpZnROdW1iZXJ9YCxcbiAgICAgIHRpZXI6ICdFTkRMRVNTIFNISUZUJyxcbiAgICAgIGhpbnQ6ICdEaXN0cmlidXRlLCBiYWxhbmNlIHZhcmlhYmxlcyBhbmQgY29uc3RhbnRzLCB0aGVuIGNsYXNzaWZ5IHRoZSBzeXN0ZW0uJyxcbiAgICAgIGluaXRpYWw6IHtcbiAgICAgICAgbGVmdDogW3sga2luZDogJ2dyb3VwJywgY29lZmY6IGEsIHhDb2VmZjogYiwgY29uc3RhbnQ6IGMgfV0sXG4gICAgICAgIHJpZ2h0OiBbeyBraW5kOiAndmFyJywgY29lZmY6IGQgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogZSB9XSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIGlmIChtb2RlID09PSAxKSB7XG4gICAgLy8gTm8gc29sdXRpb246IGEoeCArIGMpICsgYnggPSAoYStiKXggKyAoYSpjICsgZGlmZilcbiAgICBjb25zdCBkaWZmID0gKHNoaWZ0TnVtYmVyICUgNCkgKyAzO1xuICAgIHJldHVybiB7XG4gICAgICBpZDogc2hpZnROdW1iZXIsXG4gICAgICB0aXRsZTogYEVuZGxlc3MgUmVhY3RvciAjJHtzaGlmdE51bWJlcn1gLFxuICAgICAgdGllcjogJ0VORExFU1MgU0hJRlQnLFxuICAgICAgaGludDogJ0V4cGFuZCwgY29tYmluZSBsaWtlIHRlcm1zLCBhbmQgY2xlYXIgdGhlIHZhcmlhYmxlIHRvIGluc3BlY3QgdGhlIHJlc3VsdC4nLFxuICAgICAgaW5pdGlhbDoge1xuICAgICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogYSwgeENvZWZmOiAxLCBjb25zdGFudDogYyB9LCB7IGtpbmQ6ICd2YXInLCBjb2VmZjogYiB9XSxcbiAgICAgICAgcmlnaHQ6IFt7IGtpbmQ6ICd2YXInLCBjb2VmZjogYSArIGIgfSwgeyBraW5kOiAnY29uc3QnLCB2YWx1ZTogYSAqIGMgKyBkaWZmIH1dLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgLy8gSW5maW5pdGUgc29sdXRpb25zOiBhKHggKyBjKSArIGJ4ID0gKGErYil4ICsgYSpjXG4gIHJldHVybiB7XG4gICAgaWQ6IHNoaWZ0TnVtYmVyLFxuICAgIHRpdGxlOiBgRW5kbGVzcyBSZWFjdG9yICMke3NoaWZ0TnVtYmVyfWAsXG4gICAgdGllcjogJ0VORExFU1MgU0hJRlQnLFxuICAgIGhpbnQ6ICdFeHBhbmQsIGNvbWJpbmUgbGlrZSB0ZXJtcywgYW5kIGNsZWFyIHRoZSB2YXJpYWJsZSB0byBpbnNwZWN0IHRoZSByZXN1bHQuJyxcbiAgICBpbml0aWFsOiB7XG4gICAgICBsZWZ0OiBbeyBraW5kOiAnZ3JvdXAnLCBjb2VmZjogYSwgeENvZWZmOiAxLCBjb25zdGFudDogYyB9LCB7IGtpbmQ6ICd2YXInLCBjb2VmZjogYiB9XSxcbiAgICAgIHJpZ2h0OiBbeyBraW5kOiAndmFyJywgY29lZmY6IGEgKyBiIH0sIHsga2luZDogJ2NvbnN0JywgdmFsdWU6IGEgKiBjIH1dLFxuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHR5cGUgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHR5cGUgeyBMYWJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7XG4gIExFVkVMUyxcbiAgYXBwbHlCYWxhbmNlT3AsXG4gIGJ1aWxkRXF1YXRpb25Gcm9tU3BlYyxcbiAgY2xvbmVFcXVhdGlvbixcbiAgY29tYmluZUFsbExpa2VUZXJtcyxcbiAgY29tYmluZVR3b05vZGVzLFxuICBkaXN0cmlidXRlR3JvdXAsXG4gIGRpc3RyaWJ1dGVOZXh0R3JvdXAsXG4gIGV2YWx1YXRlRXF1YXRpb24sXG4gIGZvcm1hdEVxdWF0aW9uLFxuICBmb3JtYXROb2RlLFxuICBnZW5lcmF0ZUVuZGxlc3NMZXZlbCxcbiAgZ2V0U21hcnRWYWx2ZXMsXG59IGZyb20gJy4uL21hdGgvZXF1YXRpb25zJztcbmltcG9ydCB0eXBlIHtcbiAgQmFsYW5jZU9wLFxuICBFcXVhdGlvblN0YXRlLFxuICBHYW1lUnVudGltZVN0YXRlLFxuICBMZXZlbFNwZWMsXG4gIFNpZGUsXG4gIFNvbHV0aW9uVHlwZSxcbn0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBQSVBFX1NZTUJPTFMgPSBbXG4gIHsgZ2x5cGg6ICdcdTJCMjEnLCBuYW1lOiAnSEVYJywgY29sb3I6ICcjMjJkM2VlJyB9LFxuICB7IGdseXBoOiAnXHUyNUM2JywgbmFtZTogJ0RJQU1PTkQnLCBjb2xvcjogJyNmYmJmMjQnIH0sXG4gIHsgZ2x5cGg6ICdcdTI2OTknLCBuYW1lOiAnR0VBUicsIGNvbG9yOiAnIzM0ZDM5OScgfSxcbiAgeyBnbHlwaDogJ1x1MjVCMicsIG5hbWU6ICdERUxUQScsIGNvbG9yOiAnI2MwODRmYycgfSxcbl07XG5cbmV4cG9ydCBjbGFzcyBMYWJVSSB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgdmlnbmV0dGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGJ1czogRXZlbnRFbWl0dGVyO1xuICBwcml2YXRlIGF1ZGlvOiBMYWJBdWRpbztcblxuICBwdWJsaWMgc3RhdGU6IEdhbWVSdW50aW1lU3RhdGU7XG4gIHByaXZhdGUgY3VycmVudFNwZWM6IExldmVsU3BlYztcbiAgcHJpdmF0ZSBlcTogRXF1YXRpb25TdGF0ZTtcbiAgcHJpdmF0ZSBoaXN0b3J5OiBFcXVhdGlvblN0YXRlW10gPSBbXTtcbiAgcHJpdmF0ZSBzZWxlY3RlZFRlcm06IHsgc2lkZTogU2lkZTsgaWQ6IHN0cmluZyB9IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmVlZGJhY2tUZXh0ID0gJyc7XG4gIHByaXZhdGUgZmVlZGJhY2tUb25lOiAnbmV1dHJhbCcgfCAnZ29vZCcgfCAnd2FybicgfCAnZXJyb3InID0gJ25ldXRyYWwnO1xuICBwcml2YXRlIHNob3dIZWxwID0gZmFsc2U7XG4gIHByaXZhdGUgaXNDb2Fyc2VQb2ludGVyID0gZmFsc2U7XG4gIHByaXZhdGUgZmxhc2hUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmxhc2hNb2RlOiAnJyB8ICdmbGFzaC1nb29kJyB8ICdmbGFzaC1iYWQnID0gJyc7XG5cbiAgY29uc3RydWN0b3Iocm9vdDogSFRNTEVsZW1lbnQsIHZpZ25ldHRlOiBIVE1MRWxlbWVudCwgYnVzOiBFdmVudEVtaXR0ZXIsIGF1ZGlvOiBMYWJBdWRpbykge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy52aWduZXR0ZSA9IHZpZ25ldHRlO1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcblxuICAgIHRoaXMuY3VycmVudFNwZWMgPSBMRVZFTFNbMF07XG4gICAgdGhpcy5lcSA9IGJ1aWxkRXF1YXRpb25Gcm9tU3BlYyh0aGlzLmN1cnJlbnRTcGVjKTtcblxuICAgIGNvbnN0IGV2ID0gZXZhbHVhdGVFcXVhdGlvbih0aGlzLmVxKTtcbiAgICB0aGlzLnN0YXRlID0ge1xuICAgICAgc2NyZWVuOiAndGl0bGUnLFxuICAgICAgc2NvcmU6IDAsXG4gICAgICBsaXZlczogMyxcbiAgICAgIG1heExpdmVzOiAzLFxuICAgICAgbGV2ZWxJbmRleDogMCxcbiAgICAgIHRvdGFsTGV2ZWxzOiBMRVZFTFMubGVuZ3RoLFxuICAgICAgc3RyZWFrOiAwLFxuICAgICAgYmVzdFN0cmVhazogMCxcbiAgICAgIHByZXNzdXJlOiAwLFxuICAgICAgc3RlcHNUYWtlbjogMCxcbiAgICAgIGVuZGxlc3M6IGZhbHNlLFxuICAgICAgbXV0ZWQ6IHRoaXMuYXVkaW8uaXNNdXRlZCgpLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIGVxdWF0aW9uOiBmb3JtYXRFcXVhdGlvbih0aGlzLmVxKSxcbiAgICAgICAgc29sdXRpb25UeXBlOiBldi5zb2x1dGlvblR5cGUsXG4gICAgICB9LFxuICAgICAgcHV6emxlOiB7XG4gICAgICAgIGFjdGl2ZTogZmFsc2UsXG4gICAgICAgIHRhcmdldHM6IFswLCAxLCAyXSxcbiAgICAgICAgcmVlbHM6IFsxLCAyLCAzXSxcbiAgICAgICAgbG9ja2VkOiBbZmFsc2UsIGZhbHNlLCBmYWxzZV0sXG4gICAgICAgIHRpbWVMZWZ0OiAxMixcbiAgICAgICAgbWF4VGltZTogMTIsXG4gICAgICAgIHNwaW5UaW1lcjogMCxcbiAgICAgICAgc3BpbkludGVydmFsOiAwLjQyLFxuICAgICAgfSxcbiAgICB9O1xuXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLmhhbmRsZUtleURvd24pO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwdWJsaWMgZGlzcG9zZSgpOiB2b2lkIHtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHRoaXMuaGFuZGxlS2V5RG93bik7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUtleURvd24gPSAoZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQgPT4ge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdChmYWxzZSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuID09PSAncHV6emxlJykge1xuICAgICAgaWYgKGUua2V5ID09PSAnMScpIHRoaXMudGFwUGlwZVJlZWwoMCk7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJzInKSB0aGlzLnRhcFBpcGVSZWVsKDEpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJykgdGhpcy50YXBQaXBlUmVlbCgyKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgY29uc3QgayA9IGUua2V5LnRvTG93ZXJDYXNlKCk7XG4gICAgaWYgKGsgPT09ICdkJykgdGhpcy5oYW5kbGVEaXN0cmlidXRlTmV4dCgpO1xuICAgIGVsc2UgaWYgKGsgPT09ICdjJykgdGhpcy5oYW5kbGVDb21iaW5lQWxsKCk7XG4gICAgZWxzZSBpZiAoayA9PT0gJ3onKSB0aGlzLmhhbmRsZVVuZG8oKTtcbiAgICBlbHNlIGlmIChrID09PSAncicpIHRoaXMuaGFuZGxlUmVzZXRFcXVhdGlvbigpO1xuICB9O1xuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KGVuZGxlc3MgPSBmYWxzZSk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3ZhbHZlJywgMC43NSk7XG5cbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnN0YXRlLnNjb3JlID0gMDtcbiAgICB0aGlzLnN0YXRlLmxpdmVzID0gdGhpcy5zdGF0ZS5tYXhMaXZlcztcbiAgICB0aGlzLnN0YXRlLmxldmVsSW5kZXggPSAwO1xuICAgIHRoaXMuc3RhdGUuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN0YXRlLnByZXNzdXJlID0gMDtcbiAgICB0aGlzLnN0YXRlLmVuZGxlc3MgPSBlbmRsZXNzO1xuICAgIHRoaXMuc2hvd0hlbHAgPSBmYWxzZTtcblxuICAgIHRoaXMubG9hZExldmVsKDApO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlOnByZXNzdXJlJywgMCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGU6cHV6emxlJywgZmFsc2UpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWRMZXZlbChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGF0ZS5sZXZlbEluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5jdXJyZW50U3BlYyA9IHRoaXMuc3RhdGUuZW5kbGVzc1xuICAgICAgPyBnZW5lcmF0ZUVuZGxlc3NMZXZlbChpbmRleCArIDEpXG4gICAgICA6IExFVkVMU1tpbmRleF0gPz8gZ2VuZXJhdGVFbmRsZXNzTGV2ZWwoaW5kZXggKyAxKTtcbiAgICB0aGlzLmVxID0gYnVpbGRFcXVhdGlvbkZyb21TcGVjKHRoaXMuY3VycmVudFNwZWMpO1xuICAgIHRoaXMuaGlzdG9yeSA9IFtdO1xuICAgIHRoaXMuc2VsZWN0ZWRUZXJtID0gbnVsbDtcbiAgICB0aGlzLnN0YXRlLnN0ZXBzVGFrZW4gPSAwO1xuICAgIHRoaXMuc2V0RmVlZGJhY2sodGhpcy5jdXJyZW50U3BlYy5oaW50LCAnbmV1dHJhbCcpO1xuICAgIHRoaXMuc3luY1BsYXllclN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHN5bmNQbGF5ZXJTdGF0ZSgpOiB2b2lkIHtcbiAgICBjb25zdCBldiA9IGV2YWx1YXRlRXF1YXRpb24odGhpcy5lcSk7XG4gICAgdGhpcy5zdGF0ZS5wbGF5ZXIuZXF1YXRpb24gPSBmb3JtYXRFcXVhdGlvbih0aGlzLmVxKTtcbiAgICB0aGlzLnN0YXRlLnBsYXllci5zb2x1dGlvblR5cGUgPSBldi5zb2x1dGlvblR5cGU7XG4gIH1cblxuICBwcml2YXRlIHNldEZlZWRiYWNrKHRleHQ6IHN0cmluZywgdG9uZTogJ25ldXRyYWwnIHwgJ2dvb2QnIHwgJ3dhcm4nIHwgJ2Vycm9yJyk6IHZvaWQge1xuICAgIHRoaXMuZmVlZGJhY2tUZXh0ID0gdGV4dDtcbiAgICB0aGlzLmZlZWRiYWNrVG9uZSA9IHRvbmU7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJDaGFtYmVyRmxhc2gobW9kZTogJ2ZsYXNoLWdvb2QnIHwgJ2ZsYXNoLWJhZCcpOiB2b2lkIHtcbiAgICB0aGlzLmZsYXNoTW9kZSA9IG1vZGU7XG4gICAgaWYgKHRoaXMuZmxhc2hUaW1lciAhPT0gbnVsbCkgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmZsYXNoVGltZXIpO1xuICAgIHRoaXMuZmxhc2hUaW1lciA9IHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIHRoaXMuZmxhc2hNb2RlID0gJyc7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0sIDM0MCk7XG4gIH1cblxuICBwcml2YXRlIHB1c2hIaXN0b3J5KCk6IHZvaWQge1xuICAgIHRoaXMuaGlzdG9yeS5wdXNoKGNsb25lRXF1YXRpb24odGhpcy5lcSkpO1xuICAgIGlmICh0aGlzLmhpc3RvcnkubGVuZ3RoID4gMjUpIHRoaXMuaGlzdG9yeS5zaGlmdCgpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVUZXJtQ2xpY2soc2lkZTogU2lkZSwgaWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3Qgbm9kZSA9IHRoaXMuZXFbc2lkZV0uZmluZCgobikgPT4gbi5pZCA9PT0gaWQpO1xuICAgIGlmICghbm9kZSkgcmV0dXJuO1xuXG4gICAgLy8gQ2xpY2tpbmcgYSBwYXJlbnRoZXNpemVkIGdyb3VwIGltbWVkaWF0ZWx5IGRpc3RyaWJ1dGVzIGl0IVxuICAgIGlmIChub2RlLmtpbmQgPT09ICdncm91cCcpIHtcbiAgICAgIGNvbnN0IHJlcyA9IGRpc3RyaWJ1dGVHcm91cCh0aGlzLmVxLCBzaWRlLCBpZCk7XG4gICAgICBpZiAocmVzKSB7XG4gICAgICAgIHRoaXMucHVzaEhpc3RvcnkoKTtcbiAgICAgICAgdGhpcy5lcSA9IHJlcy5uZXh0O1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGVybSA9IG51bGw7XG4gICAgICAgIHRoaXMuc3RhdGUuc3RlcHNUYWtlbisrO1xuICAgICAgICB0aGlzLnN5bmNQbGF5ZXJTdGF0ZSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Rpc3RyaWJ1dGUnKTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnZng6ZGlzdHJpYnV0ZScpO1xuICAgICAgICB0aGlzLnNldEZlZWRiYWNrKGBEaXN0cmlidXRlZDogJHtyZXMuZXhwYW5kZWRUZXh0fWAsICdnb29kJyk7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gT3RoZXJ3aXNlIHNlbGVjdCBmb3IgY29tYmluaW5nIHR3byBsaWtlIHRlcm1zIG9uIHRoZSBzYW1lIHNpZGVcbiAgICBpZiAoIXRoaXMuc2VsZWN0ZWRUZXJtKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkVGVybSA9IHsgc2lkZSwgaWQgfTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgncGlwZV9jbGljaycsIDAuNTUpO1xuICAgICAgY29uc3QgYWN0aW9uVmVyYiA9IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RhcCcgOiAnQ2xpY2snO1xuICAgICAgdGhpcy5zZXRGZWVkYmFjayhgJHthY3Rpb25WZXJifSBhbm90aGVyIG1hdGNoaW5nIHRlcm0gaW4gdGhlICR7c2lkZX0gY2hhbWJlciB0byBjb21iaW5lLmAsICduZXV0cmFsJyk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnNlbGVjdGVkVGVybS5zaWRlID09PSBzaWRlICYmIHRoaXMuc2VsZWN0ZWRUZXJtLmlkID09PSBpZCkge1xuICAgICAgdGhpcy5zZWxlY3RlZFRlcm0gPSBudWxsO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zZWxlY3RlZFRlcm0uc2lkZSA9PT0gc2lkZSkge1xuICAgICAgY29uc3QgcmVzID0gY29tYmluZVR3b05vZGVzKHRoaXMuZXEsIHNpZGUsIHRoaXMuc2VsZWN0ZWRUZXJtLmlkLCBpZCk7XG4gICAgICBpZiAocmVzKSB7XG4gICAgICAgIHRoaXMucHVzaEhpc3RvcnkoKTtcbiAgICAgICAgdGhpcy5lcSA9IHJlcy5uZXh0O1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGVybSA9IG51bGw7XG4gICAgICAgIHRoaXMuc3RhdGUuc3RlcHNUYWtlbisrO1xuICAgICAgICB0aGlzLnN5bmNQbGF5ZXJTdGF0ZSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NvbWJpbmUnKTtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgnZng6Y29tYmluZScpO1xuICAgICAgICB0aGlzLnNldEZlZWRiYWNrKGBDb21iaW5lZDogJHtyZXMuc3VtbWFyeX1gLCAnZ29vZCcpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnNlbGVjdGVkVGVybSA9IHsgc2lkZSwgaWQgfTtcbiAgICAgICAgdGhpcy5zZXRGZWVkYmFjaygnT25seSBsaWtlIHRlcm1zICh2YXJpYWJsZSArIHZhcmlhYmxlLCBvciBjb25zdGFudCArIGNvbnN0YW50KSBjYW4gY29tYmluZSEnLCAnd2FybicpO1xuICAgICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQ2xpY2tlZCBhIHRlcm0gb24gdGhlIG90aGVyIHNpZGU6IHN3aXRjaCBzZWxlY3Rpb25cbiAgICB0aGlzLnNlbGVjdGVkVGVybSA9IHsgc2lkZSwgaWQgfTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpcGVfY2xpY2snLCAwLjUpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZURpc3RyaWJ1dGVOZXh0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IHJlcyA9IGRpc3RyaWJ1dGVOZXh0R3JvdXAodGhpcy5lcSk7XG4gICAgaWYgKCFyZXMpIHJldHVybjtcblxuICAgIHRoaXMucHVzaEhpc3RvcnkoKTtcbiAgICB0aGlzLmVxID0gcmVzLm5leHQ7XG4gICAgdGhpcy5zZWxlY3RlZFRlcm0gPSBudWxsO1xuICAgIHRoaXMuc3RhdGUuc3RlcHNUYWtlbisrO1xuICAgIHRoaXMuc3luY1BsYXllclN0YXRlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdkaXN0cmlidXRlJyk7XG4gICAgdGhpcy5idXMuZW1pdCgnZng6ZGlzdHJpYnV0ZScpO1xuICAgIHRoaXMuc2V0RmVlZGJhY2soYERpc3RyaWJ1dGVkOiAke3Jlcy5leHBhbmRlZFRleHR9YCwgJ2dvb2QnKTtcbiAgICB0aGlzLnJlbmRlcigpO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVDb21iaW5lQWxsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIGNvbnN0IHJlcyA9IGNvbWJpbmVBbGxMaWtlVGVybXModGhpcy5lcSk7XG4gICAgaWYgKCFyZXMpIHJldHVybjtcblxuICAgIHRoaXMucHVzaEhpc3RvcnkoKTtcbiAgICB0aGlzLmVxID0gcmVzLm5leHQ7XG4gICAgdGhpcy5zZWxlY3RlZFRlcm0gPSBudWxsO1xuICAgIHRoaXMuc3RhdGUuc3RlcHNUYWtlbisrO1xuICAgIHRoaXMuc3luY1BsYXllclN0YXRlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCdjb21iaW5lJyk7XG4gICAgdGhpcy5idXMuZW1pdCgnZng6Y29tYmluZScpO1xuICAgIHRoaXMuc2V0RmVlZGJhY2socmVzLnN1bW1hcnksICdnb29kJyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlQmFsYW5jZVZhbHZlKG9wOiBCYWxhbmNlT3ApOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgIGNvbnN0IHJlcyA9IGFwcGx5QmFsYW5jZU9wKHRoaXMuZXEsIG9wKTtcbiAgICBpZiAoIXJlcykge1xuICAgICAgdGhpcy5zZXRGZWVkYmFjaygnQ2Fubm90IGRpdmlkZSBldmVubHkgXHUyMDE0IGNsZWFyIGNvbnN0YW50cyBvciBjb21iaW5lIHRlcm1zIGZpcnN0IScsICd3YXJuJyk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJywgMC41KTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5wdXNoSGlzdG9yeSgpO1xuICAgIHRoaXMuZXEgPSByZXMubmV4dDtcbiAgICB0aGlzLnNlbGVjdGVkVGVybSA9IG51bGw7XG4gICAgdGhpcy5zdGF0ZS5zdGVwc1Rha2VuKys7XG4gICAgdGhpcy5zeW5jUGxheWVyU3RhdGUoKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXkoJ3ZhbHZlJyk7XG4gICAgdGhpcy5idXMuZW1pdCgnZng6dmFsdmUnKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrKHJlcy5zdW1tYXJ5LCAnZ29vZCcpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVVuZG8oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5oaXN0b3J5Lmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBwcmV2ID0gdGhpcy5oaXN0b3J5LnBvcCgpO1xuICAgIGlmIChwcmV2KSB7XG4gICAgICB0aGlzLmVxID0gcHJldjtcbiAgICAgIHRoaXMuc2VsZWN0ZWRUZXJtID0gbnVsbDtcbiAgICAgIHRoaXMuc3luY1BsYXllclN0YXRlKCk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpcGVfY2xpY2snLCAwLjY1KTtcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soJ1JldmVydGVkIHByZXZpb3VzIHN0ZXAuJywgJ25ldXRyYWwnKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNldEVxdWF0aW9uKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnN0YXRlLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHRoaXMuZXEgPSBidWlsZEVxdWF0aW9uRnJvbVNwZWModGhpcy5jdXJyZW50U3BlYyk7XG4gICAgdGhpcy5oaXN0b3J5ID0gW107XG4gICAgdGhpcy5zZWxlY3RlZFRlcm0gPSBudWxsO1xuICAgIHRoaXMuc3luY1BsYXllclN0YXRlKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5KCd2YWx2ZScsIDAuNik7XG4gICAgdGhpcy5zZXRGZWVkYmFjaygnQ2hhbWJlcnMgcmVzZXQgdG8gaW5pdGlhbCBlcXVhdGlvbi4nLCAnbmV1dHJhbCcpO1xuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVJvdXRlKGNob2ljZTogU29sdXRpb25UeXBlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBjb25zdCBldiA9IGV2YWx1YXRlRXF1YXRpb24odGhpcy5lcSk7XG5cbiAgICAvLyBDaGVjayBpZiB0aGUgcGxheWVyIHBpY2tlZCB0aGUgcmlnaHQgY2xhc3NpZmljYXRpb24gY2F0ZWdvcnlcbiAgICBpZiAoY2hvaWNlID09PSBldi5zb2x1dGlvblR5cGUpIHtcbiAgICAgIC8vIEVuc3VyZSB0aGV5IGFjdHVhbGx5IHNpbXBsaWZpZWQgdG8gdmVyaWZ5IGl0IVxuICAgICAgaWYgKGNob2ljZSA9PT0gJ3VuaXF1ZScgJiYgIWV2LmlzU29sdmVkVW5pcXVlKSB7XG4gICAgICAgIHRoaXMuc2V0RmVlZGJhY2soJ0FsbW9zdCEgSXNvbGF0ZSB4IG9uIG9uZSBzaWRlICh4ID0gdmFsdWUpIGJlZm9yZSByb3V0aW5nIHRvIFVuaXF1ZSBTb2x1dGlvbi4nLCAnd2FybicpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpcGVfY2xpY2snLCAwLjY1KTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGNob2ljZSA9PT0gJ25vbmUnICYmICFldi5pc0NhbmNlbGxlZENvbnRyYWRpY3Rpb24pIHtcbiAgICAgICAgdGhpcy5zZXRGZWVkYmFjaygnQ2FuY2VsIHRoZSB2YXJpYWJsZXMgZnJvbSBib3RoIHNpZGVzIGZpcnN0IHRvIHZlcmlmeSB0aGUgZmFsc2Ugc3RhdGVtZW50IChlLmcuIDQgPSA5KS4nLCAnd2FybicpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpcGVfY2xpY2snLCAwLjY1KTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGNob2ljZSA9PT0gJ2luZmluaXRlJyAmJiAhZXYuaXNDYW5jZWxsZWRJZGVudGl0eSkge1xuICAgICAgICB0aGlzLnNldEZlZWRiYWNrKCdDYW5jZWwgdGhlIHZhcmlhYmxlcyBmcm9tIGJvdGggc2lkZXMgZmlyc3QgdG8gdmVyaWZ5IHRoZSB0cnVlIGlkZW50aXR5IChlLmcuIDUgPSA1KS4nLCAnd2FybicpO1xuICAgICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpcGVfY2xpY2snLCAwLjY1KTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICAvLyBWYWxpZCBzdGFiaWxpemVkIHJvdXRlIVxuICAgICAgdGhpcy5zdGF0ZS5zdHJlYWsrKztcbiAgICAgIHRoaXMuc3RhdGUuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuc3RhdGUuYmVzdFN0cmVhaywgdGhpcy5zdGF0ZS5zdHJlYWspO1xuICAgICAgY29uc3QgYm9udXMgPSAxNTAgKyB0aGlzLnN0YXRlLnN0cmVhayAqIDI1O1xuICAgICAgdGhpcy5zdGF0ZS5zY29yZSArPSBib251cztcbiAgICAgIHRoaXMuc3RhdGUucHJlc3N1cmUgPSBNYXRoLm1heCgwLCB0aGlzLnN0YXRlLnByZXNzdXJlIC0gMjApO1xuICAgICAgdGhpcy5idXMuZW1pdCgnc3RhdGU6cHJlc3N1cmUnLCB0aGlzLnN0YXRlLnByZXNzdXJlKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ2Z4OnJvdXRlLXN1Y2Nlc3MnKTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnc3VjY2VzcycpO1xuICAgICAgdGhpcy50cmlnZ2VyQ2hhbWJlckZsYXNoKCdmbGFzaC1nb29kJyk7XG5cbiAgICAgIGNvbnN0IGxhYmVsID1cbiAgICAgICAgY2hvaWNlID09PSAndW5pcXVlJ1xuICAgICAgICAgID8gYFVuaXF1ZSBTb2x1dGlvbiAoeCA9ICR7ZXYudW5pcXVlTGFiZWx9KWBcbiAgICAgICAgICA6IGNob2ljZSA9PT0gJ25vbmUnXG4gICAgICAgICAgICA/ICdObyBTb2x1dGlvbiAoQ29udHJhZGljdGlvbiBWZW50ZWQpJ1xuICAgICAgICAgICAgOiAnSW5maW5pdGUgU29sdXRpb25zIChJZGVudGl0eSBMb29wZWQpJztcbiAgICAgIHRoaXMuc2V0RmVlZGJhY2soYFNUQUJJTElaRUQhICR7bGFiZWx9ICArJHtib251c30gcHRzYCwgJ2dvb2QnKTtcblxuICAgICAgY29uc3QgbmV4dElkeCA9IHRoaXMuc3RhdGUubGV2ZWxJbmRleCArIDE7XG4gICAgICBpZiAoIXRoaXMuc3RhdGUuZW5kbGVzcyAmJiBuZXh0SWR4ID49IExFVkVMUy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdGhpcy5sb2FkTGV2ZWwobmV4dElkeCk7XG4gICAgICB0aGlzLnNldEZlZWRiYWNrKGBTVEFCSUxJWkVEISAke2xhYmVsfSAoKyR7Ym9udXN9KSBcdTIwMTQgU2hpZnQgJHtuZXh0SWR4ICsgMX0gbG9hZGVkLmAsICdnb29kJyk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIE1JU1JPVVRFISBQcmVzc3VyZSBzcGlrZXMgYW5kIHRyaWdnZXJzIHRoZSBQaXBlLU1hdGNoaW5nIFByZXNzdXJlLVZlbnQgTWluaS1QdXp6bGUhXG4gICAgdGhpcy5zdGF0ZS5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdGUucHJlc3N1cmUgPSBNYXRoLm1pbigxMDAsIHRoaXMuc3RhdGUucHJlc3N1cmUgKyA0NSk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGU6cHJlc3N1cmUnLCB0aGlzLnN0YXRlLnByZXNzdXJlKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdmeDpyb3V0ZS1lcnJvcicpO1xuICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InKTtcbiAgICB0aGlzLnRyaWdnZXJDaGFtYmVyRmxhc2goJ2ZsYXNoLWJhZCcpO1xuICAgIHRoaXMuc3RhcnRQaXBlUHV6emxlKCk7XG4gIH1cblxuICBwdWJsaWMgc3RhcnRQaXBlUHV6emxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHRhcmdldHMgPSBbXG4gICAgICBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBQSVBFX1NZTUJPTFMubGVuZ3RoKSxcbiAgICAgIE1hdGguZmxvb3IoTWF0aC5yYW5kb20oKSAqIFBJUEVfU1lNQk9MUy5sZW5ndGgpLFxuICAgICAgTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogUElQRV9TWU1CT0xTLmxlbmd0aCksXG4gICAgXTtcbiAgICBjb25zdCByZWVscyA9IHRhcmdldHMubWFwKCh0KSA9PiAodCArIDIpICUgUElQRV9TWU1CT0xTLmxlbmd0aCk7XG5cbiAgICB0aGlzLnN0YXRlLnNjcmVlbiA9ICdwdXp6bGUnO1xuICAgIHRoaXMuc3RhdGUucHV6emxlID0ge1xuICAgICAgYWN0aXZlOiB0cnVlLFxuICAgICAgdGFyZ2V0cyxcbiAgICAgIHJlZWxzLFxuICAgICAgbG9ja2VkOiBbZmFsc2UsIGZhbHNlLCBmYWxzZV0sXG4gICAgICB0aW1lTGVmdDogMTIuMCxcbiAgICAgIG1heFRpbWU6IDEyLjAsXG4gICAgICBzcGluVGltZXI6IDAsXG4gICAgICBzcGluSW50ZXJ2YWw6IDAuNDQsXG4gICAgfTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZTpwdXp6bGUnLCB0cnVlKTtcbiAgICB0aGlzLnNldEZlZWRiYWNrKCdNSVNST1VURSBERVRFQ1RFRCEgTWF0Y2ggdGhlIDMgc3Bpbm5pbmcgcGlwZSBzeW1ib2xzIHRvIHZlbnQgcHJlc3N1cmUhJywgJ2Vycm9yJyk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgdGFwUGlwZVJlZWwoY29sOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zdGF0ZS5zY3JlZW4gIT09ICdwdXp6bGUnIHx8ICF0aGlzLnN0YXRlLnB1enpsZS5hY3RpdmUpIHJldHVybjtcbiAgICBpZiAodGhpcy5zdGF0ZS5wdXp6bGUubG9ja2VkW2NvbF0pIHJldHVybjtcblxuICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBjb25zdCBtYXRjaGVkID0gdGhpcy5zdGF0ZS5wdXp6bGUucmVlbHNbY29sXSA9PT0gdGhpcy5zdGF0ZS5wdXp6bGUudGFyZ2V0c1tjb2xdO1xuICAgIGlmIChtYXRjaGVkKSB7XG4gICAgICB0aGlzLnN0YXRlLnB1enpsZS5sb2NrZWRbY29sXSA9IHRydWU7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ3BpcGVfY2xpY2snLCAwLjkpO1xuICAgICAgaWYgKHRoaXMuc3RhdGUucHV6emxlLmxvY2tlZC5ldmVyeShCb29sZWFuKSkge1xuICAgICAgICAvLyBWZW50IHN1Y2NlZWRlZCFcbiAgICAgICAgdGhpcy5zdGF0ZS5wdXp6bGUuYWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgICAgICB0aGlzLnN0YXRlLnByZXNzdXJlID0gTWF0aC5tYXgoMTAsIHRoaXMuc3RhdGUucHJlc3N1cmUgLSAzNSk7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlOnByZXNzdXJlJywgdGhpcy5zdGF0ZS5wcmVzc3VyZSk7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlOnB1enpsZScsIGZhbHNlKTtcbiAgICAgICAgdGhpcy5hdWRpby5wbGF5KCd2ZW50X2NsZWFyJyk7XG4gICAgICAgIHRoaXMuc2V0RmVlZGJhY2soJ1BSRVNTVVJFIFZFTlRFRCEgUmUtZXhhbWluZSB0aGUgY2hhbWJlcnMgYmVmb3JlIHJvdXRpbmcuJywgJ2dvb2QnKTtcbiAgICAgIH1cbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnZXJyb3InLCAwLjU1KTtcbiAgICAgIGNvbnN0IGVsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoYFtkYXRhLXJlZWw9XCIke2NvbH1cIl1gKTtcbiAgICAgIGlmIChlbCkge1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdtaXNzJyk7XG4gICAgICAgIHdpbmRvdy5zZXRUaW1lb3V0KCgpID0+IGVsLmNsYXNzTGlzdC5yZW1vdmUoJ21pc3MnKSwgMjIwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgdGljayhkdFNlYzogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gVXBkYXRlIGVtZXJnZW5jeSB2aWduZXR0ZVxuICAgIGNvbnN0IGFsYXJtaW5nID0gdGhpcy5zdGF0ZS5wcmVzc3VyZSA+PSA0MCB8fCB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3B1enpsZSc7XG4gICAgdGhpcy52aWduZXR0ZS5jbGFzc0xpc3QudG9nZ2xlKCdwdWxzaW5nJywgYWxhcm1pbmcpO1xuXG4gICAgaWYgKHRoaXMuc3RhdGUuc2NyZWVuICE9PSAncHV6emxlJyB8fCAhdGhpcy5zdGF0ZS5wdXp6bGUuYWN0aXZlKSByZXR1cm47XG5cbiAgICBjb25zdCBwID0gdGhpcy5zdGF0ZS5wdXp6bGU7XG4gICAgcC50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHAudGltZUxlZnQgLSBkdFNlYyk7XG4gICAgcC5zcGluVGltZXIgKz0gZHRTZWM7XG5cbiAgICBsZXQgc3B1biA9IGZhbHNlO1xuICAgIHdoaWxlIChwLnNwaW5UaW1lciA+PSBwLnNwaW5JbnRlcnZhbCkge1xuICAgICAgcC5zcGluVGltZXIgLT0gcC5zcGluSW50ZXJ2YWw7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgICBpZiAoIXAubG9ja2VkW2ldKSB7XG4gICAgICAgICAgcC5yZWVsc1tpXSA9IChwLnJlZWxzW2ldICsgMSkgJSBQSVBFX1NZTUJPTFMubGVuZ3RoO1xuICAgICAgICAgIHNwdW4gPSB0cnVlO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgaWYgKHAudGltZUxlZnQgPD0gMCkge1xuICAgICAgLy8gRmFpbGVkIHRvIHZlbnQgaW4gdGltZSFcbiAgICAgIHAuYWN0aXZlID0gZmFsc2U7XG4gICAgICB0aGlzLnN0YXRlLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5zdGF0ZS5saXZlcyAtIDEpO1xuICAgICAgdGhpcy5zdGF0ZS5wcmVzc3VyZSA9IE1hdGgubWluKDEwMCwgdGhpcy5zdGF0ZS5wcmVzc3VyZSArIDE1KTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlOnByZXNzdXJlJywgdGhpcy5zdGF0ZS5wcmVzc3VyZSk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZTpwdXp6bGUnLCBmYWxzZSk7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2Vycm9yJyk7XG5cbiAgICAgIGlmICh0aGlzLnN0YXRlLmxpdmVzIDw9IDApIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgICAgIHRoaXMuc2V0RmVlZGJhY2soJ1ZFTlQgRkFJTEVEISBDaGFtYmVyIGludGVncml0eSBkYW1hZ2VkIChcdTIyMTIxKS4gQ2hlY2sgYm90aCBzaWRlcyBjYXJlZnVsbHkuJywgJ2Vycm9yJyk7XG4gICAgICB9XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIExpZ2h0d2VpZ2h0IERPTSB1cGRhdGUgZm9yIHRpbWVyIGJhciBhbmQgc3Bpbm5pbmcgcmVlbHNcbiAgICBjb25zdCBmaWxsID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcudmVudC10aW1lci1maWxsJyk7XG4gICAgaWYgKGZpbGwpIHtcbiAgICAgIGZpbGwuc3R5bGUud2lkdGggPSBgJHsocC50aW1lTGVmdCAvIHAubWF4VGltZSkgKiAxMDB9JWA7XG4gICAgfVxuICAgIGNvbnN0IHRpbWVyVHh0ID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3I8SFRNTEVsZW1lbnQ+KCcudmVudC10aW1lci10ZXh0Jyk7XG4gICAgaWYgKHRpbWVyVHh0KSB7XG4gICAgICB0aW1lclR4dC50ZXh0Q29udGVudCA9IGAke3AudGltZUxlZnQudG9GaXhlZCgxKX1zYDtcbiAgICB9XG4gICAgaWYgKHNwdW4pIHtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMzsgaSsrKSB7XG4gICAgICAgIGNvbnN0IGdseXBoRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcjxIVE1MRWxlbWVudD4oYFtkYXRhLXJlZWwtZ2x5cGg9XCIke2l9XCJdYCk7XG4gICAgICAgIGlmIChnbHlwaEVsICYmICFwLmxvY2tlZFtpXSkge1xuICAgICAgICAgIGNvbnN0IHN5bSA9IFBJUEVfU1lNQk9MU1twLnJlZWxzW2ldXTtcbiAgICAgICAgICBnbHlwaEVsLnRleHRDb250ZW50ID0gc3ltLmdseXBoO1xuICAgICAgICAgIGdseXBoRWwuc3R5bGUuY29sb3IgPSBzeW0uY29sb3I7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGV2ID0gZXZhbHVhdGVFcXVhdGlvbih0aGlzLmVxKTtcbiAgICBjb25zdCB2YWx2ZXMgPSBnZXRTbWFydFZhbHZlcyh0aGlzLmVxKTtcbiAgICBjb25zdCBzaGlmdExhYmVsID0gdGhpcy5zdGF0ZS5lbmRsZXNzXG4gICAgICA/IGBFTkRMRVNTICMke3RoaXMuc3RhdGUubGV2ZWxJbmRleCArIDF9YFxuICAgICAgOiBgU0hJRlQgJHt0aGlzLnN0YXRlLmxldmVsSW5kZXggKyAxfSAvICR7dGhpcy5zdGF0ZS50b3RhbExldmVsc31gO1xuXG4gICAgY29uc3QgcmVuZGVyVGVybXMgPSAoc2lkZTogU2lkZSkgPT4ge1xuICAgICAgY29uc3Qgbm9kZXMgPSB0aGlzLmVxW3NpZGVdO1xuICAgICAgcmV0dXJuIG5vZGVzXG4gICAgICAgIC5tYXAoKG4sIGlkeCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGlzU2VsZWN0ZWQgPSB0aGlzLnNlbGVjdGVkVGVybT8uc2lkZSA9PT0gc2lkZSAmJiB0aGlzLnNlbGVjdGVkVGVybS5pZCA9PT0gbi5pZDtcbiAgICAgICAgICBjb25zdCBsYWJlbCA9IGZvcm1hdE5vZGUobiwgaWR4ID09PSAwKTtcbiAgICAgICAgICByZXR1cm4gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwidGVybS1jaGlwICR7bi5raW5kfSAke2lzU2VsZWN0ZWQgPyAnc2VsZWN0ZWQnIDogJyd9XCIgZGF0YS1zaWRlPVwiJHtzaWRlfVwiIGRhdGEtaWQ9XCIke24uaWR9XCI+JHtsYWJlbH08L2J1dHRvbj5gO1xuICAgICAgICB9KVxuICAgICAgICAuam9pbignJyk7XG4gICAgfTtcblxuICAgIGNvbnN0IHVuaXF1ZVN1YiA9IGV2LmlzU29sdmVkVW5pcXVlID8gYHggPSAke2V2LnVuaXF1ZUxhYmVsfWAgOiAnSXNvbGF0ZSB4ID0gPyc7XG4gICAgY29uc3Qgbm9uZVN1YiA9IGV2LmlzQ2FuY2VsbGVkQ29udHJhZGljdGlvbiA/IGAke2V2LmxlZnRDfSBcdTIyNjAgJHtldi5yaWdodEN9IChGYWxzZSlgIDogJ0ZhbHNlIChlLmcuIDQgPSA5KSc7XG4gICAgY29uc3QgaW5mU3ViID0gZXYuaXNDYW5jZWxsZWRJZGVudGl0eSA/IGAke2V2LmxlZnRDfSA9ICR7ZXYucmlnaHRDfSAoVHJ1ZSlgIDogJ0lkZW50aXR5IChlLmcuIDUgPSA1KSc7XG5cbiAgICBjb25zdCBsaXZlc0h0bWwgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiB0aGlzLnN0YXRlLm1heExpdmVzIH0sIChfLCBpKSA9PlxuICAgICAgYDxzcGFuIGNsYXNzPVwibGlmZS1jZWxsICR7aSA+PSB0aGlzLnN0YXRlLmxpdmVzID8gJ2xvc3QnIDogJyd9XCIgdGl0bGU9XCJDaGFtYmVyIEludGVncml0eVwiPjwvc3Bhbj5gXG4gICAgKS5qb2luKCcnKTtcblxuICAgIGNvbnN0IHZhbHZlQnV0dG9uc0h0bWwgPVxuICAgICAgdmFsdmVzLmxlbmd0aCA+IDBcbiAgICAgICAgPyB2YWx2ZXNcbiAgICAgICAgICAgIC5tYXAoKHYsIGkpID0+IHtcbiAgICAgICAgICAgICAgY29uc3QgY2xzID0gdi5raW5kID09PSAnZGl2aWRlJyA/ICdkaXYtdmFsdmUnIDogdi5raW5kID09PSAnYWRkQ29uc3QnID8gJ2NvbnN0LXZhbHZlJyA6ICcnO1xuICAgICAgICAgICAgICByZXR1cm4gYDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibGFiLWJ0biB2YWx2ZSAke2Nsc31cIiBkYXRhLXZhbHZlLWlkeD1cIiR7aX1cIj4ke3YubGFiZWx9IEJPVEg8L2J1dHRvbj5gO1xuICAgICAgICAgICAgfSlcbiAgICAgICAgICAgIC5qb2luKCcnKVxuICAgICAgICA6IGA8c3BhbiBzdHlsZT1cImZvbnQtc2l6ZToxM3B4O2NvbG9yOnZhcigtLXRleHQtZGltKTtcIj5EaXN0cmlidXRlIHBhcmVudGhlc2VzIGZpcnN0IHRvIHVubG9jayBEdWFsLUNoYW1iZXIgVmFsdmVzLjwvc3Bhbj5gO1xuXG4gICAgY29uc3QgcCA9IHRoaXMuc3RhdGUucHV6emxlO1xuICAgIGNvbnN0IHB1enpsZU1vZGFsSHRtbCA9XG4gICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3B1enpsZSdcbiAgICAgICAgPyBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZnVsbC1tb2RhbFwiIGlkPVwicHV6emxlLW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkIGRhbmdlci1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWtpY2tlclwiIHN0eWxlPVwiY29sb3I6I2ZlY2FjYTtib3JkZXItY29sb3I6I2VmNDQ0NDtiYWNrZ3JvdW5kOnJnYmEoMjM5LDY4LDY4LDAuMik7XCI+Q1JJVElDQUwgUFJFU1NVUkUgT1ZFUkxPQUQ8L2Rpdj5cbiAgICAgICAgICA8aDIgc3R5bGU9XCJtYXJnaW46MDtmb250LXNpemU6MjRweDtsZXR0ZXItc3BhY2luZzowLjA0ZW07Y29sb3I6I2ZmZjtcIj5NQVRDSCBQSVBFIFNZTUJPTFMgVE8gVkVOVDwvaDI+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cIndpZHRoOjEwMCU7ZGlzcGxheTpmbGV4O2FsaWduLWl0ZW1zOmNlbnRlcjtnYXA6MTBweDtcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ2ZW50LXRpbWVyLXRyYWNrXCI+PGRpdiBjbGFzcz1cInZlbnQtdGltZXItZmlsbFwiIHN0eWxlPVwid2lkdGg6JHsocC50aW1lTGVmdCAvIHAubWF4VGltZSkgKiAxMDB9JVwiPjwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2ZW50LXRpbWVyLXRleHRcIiBzdHlsZT1cImZvbnQtZmFtaWx5OidTcGFjZU1vbm8nLG1vbm9zcGFjZTtmb250LXNpemU6MTVweDtjb2xvcjojZmVjYWNhO21pbi13aWR0aDo0NnB4O1wiPiR7cC50aW1lTGVmdC50b0ZpeGVkKDEpfXM8L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBpcGUtZ3JpZFwiPlxuICAgICAgICAgICAgJHtbMCwgMSwgMl1cbiAgICAgICAgICAgICAgLm1hcChcbiAgICAgICAgICAgICAgICAoaSkgPT4gYFxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlwZS1jb2xcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlwZS10YXJnZXQtbGFiZWxcIj5UQVJHRVQgJHtpICsgMX08L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicGlwZS10YXJnZXRcIiBzdHlsZT1cImNvbG9yOiR7UElQRV9TWU1CT0xTW3AudGFyZ2V0c1tpXV0uY29sb3J9O1wiPiR7UElQRV9TWU1CT0xTW3AudGFyZ2V0c1tpXV0uZ2x5cGh9PC9kaXY+XG4gICAgICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwaXBlLXJlZWwgJHtwLmxvY2tlZFtpXSA/ICdsb2NrZWQnIDogJyd9XCIgZGF0YS1yZWVsPVwiJHtpfVwiPlxuICAgICAgICAgICAgICAgICAgPHNwYW4gZGF0YS1yZWVsLWdseXBoPVwiJHtpfVwiIHN0eWxlPVwiY29sb3I6JHtQSVBFX1NZTUJPTFNbcC5yZWVsc1tpXV0uY29sb3J9O1wiPiR7UElQRV9TWU1CT0xTW3AucmVlbHNbaV1dLmdseXBofTwvc3Bhbj5cbiAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlwZS1yZWVsLWtleVwiPiR7cC5sb2NrZWRbaV0gPyAnTE9DS0VEJyA6IHRoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RBUCcgOiBgS0VZICR7aSArIDF9YH08L3NwYW4+XG4gICAgICAgICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgICAgIDwvZGl2PmBcbiAgICAgICAgICAgICAgKVxuICAgICAgICAgICAgICAuam9pbignJyl9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1kZXNjXCIgc3R5bGU9XCJmb250LXNpemU6MTNweDtcIj4ke3RoaXMuaXNDb2Fyc2VQb2ludGVyID8gJ1RhcCBlYWNoIHNwaW5uaW5nIHBpcGUnIDogJ0NsaWNrIGVhY2ggc3Bpbm5pbmcgcGlwZSAob3IgcHJlc3MgMSwgMiwgMyknfSB3aGVuIGl0IG1hdGNoZXMgdGhlIHRhcmdldCBzeW1ib2wgYWJvdmUgaXQhPC9wPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PmBcbiAgICAgICAgOiAnJztcblxuICAgIGNvbnN0IHRpdGxlTW9kYWxIdG1sID1cbiAgICAgIHRoaXMuc3RhdGUuc2NyZWVuID09PSAndGl0bGUnXG4gICAgICAgID8gYFxuICAgICAgPGRpdiBjbGFzcz1cImZ1bGwtbW9kYWxcIiBpZD1cInRpdGxlLW1vZGFsXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWtpY2tlclwiPkdSQURFIDggQUxHRUJSQSBDT05UUk9MIFJPT008L2Rpdj5cbiAgICAgICAgICA8aDEgY2xhc3M9XCJnYW1lLXRpdGxlXCI+RVFVQVRJT04gUkVGSU5FUlk8L2gxPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtZGVzY1wiPlxuICAgICAgICAgICAgU3RhYmlsaXplIHR3aW4gZ2xvd2luZyBnbGFzcyBjaGFtYmVycyBieSBkaXN0cmlidXRpbmcgcGFyZW50aGVzZXMsIGNvbWJpbmluZyBsaWtlIHRlcm1zLCBhbmQgY2xlYXJpbmcgdmFyaWFibGVzIHdpdGggc3luY2hyb25pemVkIGR1YWwtY2hhbWJlciB2YWx2ZXMuXG4gICAgICAgICAgPC9wPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJwaWxsLWxlZ2VuZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1pdGVtXCIgc3R5bGU9XCJib3JkZXItY29sb3I6cmdiYSg1MiwyMTEsMTUzLDAuNSk7XCI+XG4gICAgICAgICAgICAgIDxzdHJvbmcgc3R5bGU9XCJjb2xvcjp2YXIoLS1lbWVyYWxkKTtcIj54ID0gNTwvc3Ryb25nPlxuICAgICAgICAgICAgICBVbmlxdWUgU29sdXRpb25cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImxlZ2VuZC1pdGVtXCIgc3R5bGU9XCJib3JkZXItY29sb3I6cmdiYSgyNDgsMTEzLDExMywwLjUpO1wiPlxuICAgICAgICAgICAgICA8c3Ryb25nIHN0eWxlPVwiY29sb3I6dmFyKC0tZGFuZ2VyKTtcIj40ID0gOTwvc3Ryb25nPlxuICAgICAgICAgICAgICBObyBTb2x1dGlvbiBWZW50XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsZWdlbmQtaXRlbVwiIHN0eWxlPVwiYm9yZGVyLWNvbG9yOnJnYmEoMTkyLDEzMiwyNTIsMC41KTtcIj5cbiAgICAgICAgICAgICAgPHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLXZpb2xldCk7XCI+NSA9IDU8L3N0cm9uZz5cbiAgICAgICAgICAgICAgSW5maW5pdGUgTG9vcFxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIGlkPVwiYnRuLXN0YXJ0LXNoaWZ0XCI+U1RBUlQgU0hJRlQ8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5gXG4gICAgICAgIDogJyc7XG5cbiAgICBjb25zdCBlbmRNb2RhbEh0bWwgPVxuICAgICAgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgdGhpcy5zdGF0ZS5zY3JlZW4gPT09ICd2aWN0b3J5J1xuICAgICAgICA/IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJmdWxsLW1vZGFsXCIgaWQ9XCJlbmQtbW9kYWxcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm1vZGFsLWNhcmQgJHt0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ2dhbWVvdmVyJyA/ICdkYW5nZXItY2FyZCcgOiAnJ31cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUta2lja2VyXCI+JHt0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknID8gJ1JFRklORVJZIENFUlRJRklFRCcgOiAnQ09OVEFJTk1FTlQgQlJFQUNIJ308L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJnYW1lLXRpdGxlXCIgc3R5bGU9XCJmb250LXNpemU6MzRweDtcIj4ke3RoaXMuc3RhdGUuc2NyZWVuID09PSAndmljdG9yeScgPyAnQUxMIDEyIFNISUZUUyBTVEFCSUxJWkVEIScgOiAnUFJFU1NVUkUgT1ZFUkxPQUQnfTwvaDI+XG4gICAgICAgICAgPHAgY2xhc3M9XCJtb2RhbC1kZXNjXCI+XG4gICAgICAgICAgICBGaW5hbCBTY29yZTogPHN0cm9uZyBzdHlsZT1cImNvbG9yOnZhcigtLWN5YW4pO2ZvbnQtZmFtaWx5OidTcGFjZU1vbm8nLG1vbm9zcGFjZTtcIj4ke3RoaXMuc3RhdGUuc2NvcmV9PC9zdHJvbmc+XG4gICAgICAgICAgICAmbmJzcDtcdTIwMjImbmJzcDtcbiAgICAgICAgICAgIEJlc3QgU3RyZWFrOiA8c3Ryb25nIHN0eWxlPVwiY29sb3I6dmFyKC0tYW1iZXIpO2ZvbnQtZmFtaWx5OidTcGFjZU1vbm8nLG1vbm9zcGFjZTtcIj4ke3RoaXMuc3RhdGUuYmVzdFN0cmVha308L3N0cm9uZz5cbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGRpdiBzdHlsZT1cImRpc3BsYXk6ZmxleDtnYXA6MTBweDtmbGV4LXdyYXA6d3JhcDtqdXN0aWZ5LWNvbnRlbnQ6Y2VudGVyO1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIGlkPVwiYnRuLXJlc3RhcnQtc2hpZnRcIj5QTEFZIEFHQUlOPC9idXR0b24+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknXG4gICAgICAgICAgICAgICAgPyBgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJsYWItYnRuIGN5YW5cIiBpZD1cImJ0bi1lbmRsZXNzLXNoaWZ0XCIgc3R5bGU9XCJtaW4taGVpZ2h0OjUycHg7cGFkZGluZzoxMnB4IDIwcHg7Zm9udC1zaXplOjE2cHg7XCI+RU5ETEVTUyBNT0RFPC9idXR0b24+YFxuICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgIH1cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5gXG4gICAgICAgIDogJyc7XG5cbiAgICBjb25zdCBoZWxwTW9kYWxIdG1sID0gdGhpcy5zaG93SGVscFxuICAgICAgPyBgXG4gICAgICA8ZGl2IGNsYXNzPVwiZnVsbC1tb2RhbFwiIGlkPVwiaGVscC1tb2RhbFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtY2FyZFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aXRsZS1raWNrZXJcIj5URUNITklDSUFOIE1BTlVBTDwvZGl2PlxuICAgICAgICAgIDxoMiBzdHlsZT1cIm1hcmdpbjowO2ZvbnQtc2l6ZToyNHB4O1wiPkhPVyBUTyBTVEFCSUxJWkUgRVFVQVRJT05TPC9oMj5cbiAgICAgICAgICA8cCBjbGFzcz1cIm1vZGFsLWRlc2NcIiBzdHlsZT1cInRleHQtYWxpZ246bGVmdDtcIj5cbiAgICAgICAgICAgIDxzdHJvbmc+MS4gRGlzdHJpYnV0ZTo8L3N0cm9uZz4gVGFwIGFueSBwdXJwbGUgZ3JvdXAgbGlrZSA8Y29kZT4yKHggKyAzKTwvY29kZT4gKG9yIGNsaWNrIERpc3RyaWJ1dGUpIHRvIGV4cGFuZCBpdC48YnIvPlxuICAgICAgICAgICAgPHN0cm9uZz4yLiBDb21iaW5lIExpa2UgVGVybXM6PC9zdHJvbmc+IFRhcCB0d28gY3lhbiA8Y29kZT54PC9jb2RlPiB0ZXJtcyBvciB0d28gYW1iZXIgY29uc3RhbnRzIGluIHRoZSBzYW1lIGNoYW1iZXIgKG9yIGNsaWNrIENvbWJpbmUpLjxici8+XG4gICAgICAgICAgICA8c3Ryb25nPjMuIER1YWwtQ2hhbWJlciBWYWx2ZXM6PC9zdHJvbmc+IEFkZCwgc3VidHJhY3QsIG9yIGRpdmlkZSBib3RoIGNoYW1iZXJzIHNpbXVsdGFuZW91c2x5IHRvIGlzb2xhdGUgPGNvZGU+eDwvY29kZT4gb3IgY2FuY2VsIHZhcmlhYmxlcy48YnIvPlxuICAgICAgICAgICAgPHN0cm9uZz40LiBDbGFzc2lmeSAmYW1wOyBSb3V0ZTo8L3N0cm9uZz4gU2VuZCA8Y29kZT54ID0gazwvY29kZT4gdG8gVW5pcXVlIFNvbHV0aW9uLCBmYWxzZSBzdGF0ZW1lbnRzICg8Y29kZT40ID0gOTwvY29kZT4pIHRvIE5vLVNvbHV0aW9uIFZlbnQsIGFuZCB0cnVlIGlkZW50aXRpZXMgKDxjb2RlPjUgPSA1PC9jb2RlPikgdG8gSW5maW5pdGUgTG9vcCFcbiAgICAgICAgICA8L3A+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJwcmltYXJ5LWN0YVwiIGlkPVwiYnRuLWNsb3NlLWhlbHBcIj5SRVNVTUUgU0hJRlQ8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5gXG4gICAgICA6ICcnO1xuXG4gICAgY29uc3Qgc2hvd0dhbWVwbGF5VWkgPSB0aGlzLnN0YXRlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICF0aGlzLnNob3dIZWxwO1xuXG4gICAgdGhpcy5yb290LmlubmVySFRNTCA9IHNob3dHYW1lcGxheVVpXG4gICAgICA/IGBcbiAgICAgIDxkaXYgY2xhc3M9XCJodWQtYmFyIGludGVyYWN0aXZlXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtZ3JvdXBcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXN0YXRcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiaHVkLWxhYmVsXCI+JHt0aGlzLmN1cnJlbnRTcGVjLnRpZXJ9PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdmFsdWUgY3lhblwiPiR7c2hpZnRMYWJlbH08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPlNDT1JFPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtdmFsdWVcIj4ke3RoaXMuc3RhdGUuc2NvcmV9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtc3RhdFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJodWQtbGFiZWxcIj5TVFJFQUs8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC12YWx1ZSBhbWJlclwiPiR7dGhpcy5zdGF0ZS5zdHJlYWt9XHUwMEQ3PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cblxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInByZXNzdXJlLWJveFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInByZXNzdXJlLWhlYWRlclwiPlxuICAgICAgICAgICAgICA8c3Bhbj5QUkVTU1VSRTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gc3R5bGU9XCJjb2xvcjoke3RoaXMuc3RhdGUucHJlc3N1cmUgPj0gNTAgPyAndmFyKC0tZGFuZ2VyKScgOiAndmFyKC0tZW1lcmFsZCknfTtcIj4ke01hdGgucm91bmQodGhpcy5zdGF0ZS5wcmVzc3VyZSl9JTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInByZXNzdXJlLXRyYWNrXCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJwcmVzc3VyZS1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3RoaXMuc3RhdGUucHJlc3N1cmV9JVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1zdGF0XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImh1ZC1sYWJlbFwiPklOVEVHUklUWTwvc3Bhbj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJsaXZlcy1yb3dcIj4ke2xpdmVzSHRtbH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4tbXV0ZVwiIHRpdGxlPVwiVG9nZ2xlIEF1ZGlvXCI+JHt0aGlzLnN0YXRlLm11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJ308L2J1dHRvbj5cbiAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4taGVscFwiIHRpdGxlPVwiSG93IHRvIFBsYXlcIj4/PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJzdGFnZS13cmFwXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJjaGFtYmVycy1yb3dcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbWJlci1wYW5lbCBsZWZ0IGludGVyYWN0aXZlICR7dGhpcy5mbGFzaE1vZGV9XCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbWJlci1oZWFkZXJcIj5cbiAgICAgICAgICAgICAgPHNwYW4+PHNwYW4gY2xhc3M9XCJkb3RcIj48L3NwYW4+TEVGVCBDSEFNQkVSPC9zcGFuPlxuICAgICAgICAgICAgICA8c3Bhbj5DWUFOID0geCAmbmJzcDt8Jm5ic3A7IEFNQkVSID0gQ09OU1Q8L3NwYW4+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0ZXJtcy1jb250YWluZXJcIj4ke3JlbmRlclRlcm1zKCdsZWZ0Jyl9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXF1YWxzLWNvcmVcIj49PC9kaXY+XG5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhbWJlci1wYW5lbCByaWdodCBpbnRlcmFjdGl2ZSAke3RoaXMuZmxhc2hNb2RlfVwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNoYW1iZXItaGVhZGVyXCI+XG4gICAgICAgICAgICAgIDxzcGFuPjxzcGFuIGNsYXNzPVwiZG90XCI+PC9zcGFuPlJJR0hUIENIQU1CRVI8L3NwYW4+XG4gICAgICAgICAgICAgIDxzcGFuPkJBTEFOQ0UgQ09SRTwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRlcm1zLWNvbnRhaW5lclwiPiR7cmVuZGVyVGVybXMoJ3JpZ2h0Jyl9PC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1iYW5uZXIgJHt0aGlzLmZlZWRiYWNrVG9uZX1cIj4ke3RoaXMuZmVlZGJhY2tUZXh0fTwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb250cm9sLWRlY2sgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlY2stcm93XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJyb3ctdGFnXCI+U0lNUExJRlk8L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1zdHJpcFwiPlxuICAgICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJsYWItYnRuIHZpb2xldFwiIGlkPVwiYnRuLWRpc3RyaWJ1dGVcIiAkeyFldi5oYXNHcm91cHMgPyAnZGlzYWJsZWQnIDogJyd9PkRpc3RyaWJ1dGUgKCApPC9idXR0b24+XG4gICAgICAgICAgICA8YnV0dG9uIHR5cGU9XCJidXR0b25cIiBjbGFzcz1cImxhYi1idG4gY3lhblwiIGlkPVwiYnRuLWNvbWJpbmVcIiAkeyFldi5jYW5Db21iaW5lTGVmdCAmJiAhZXYuY2FuQ29tYmluZVJpZ2h0ID8gJ2Rpc2FibGVkJyA6ICcnfT5Db21iaW5lIExpa2UgVGVybXM8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibGFiLWJ0blwiIGlkPVwiYnRuLXVuZG9cIiAke3RoaXMuaGlzdG9yeS5sZW5ndGggPT09IDAgPyAnZGlzYWJsZWQnIDogJyd9PlVuZG88L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwibGFiLWJ0blwiIGlkPVwiYnRuLXJlc2V0XCI+UmVzZXQ8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlY2stcm93XCI+XG4gICAgICAgICAgPHNwYW4gY2xhc3M9XCJyb3ctdGFnXCI+RFVBTCBWQUxWRVM8L3NwYW4+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJ0bi1zdHJpcFwiPiR7dmFsdmVCdXR0b25zSHRtbH08L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cInJvdXRlLXJvd1wiPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicm91dGUtYnRuIHVuaXF1ZSAke2V2LmlzU29sdmVkVW5pcXVlID8gJ3JlYWR5JyA6ICcnfVwiIGRhdGEtcm91dGU9XCJ1bmlxdWVcIj5cbiAgICAgICAgICAgIDxzcGFuPlVOSVFVRSBTT0xVVElPTjwvc3Bhbj5cbiAgICAgICAgICAgIDxzbWFsbD4ke3VuaXF1ZVN1Yn08L3NtYWxsPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gdHlwZT1cImJ1dHRvblwiIGNsYXNzPVwicm91dGUtYnRuIG5vbmUgJHtldi5pc0NhbmNlbGxlZENvbnRyYWRpY3Rpb24gPyAncmVhZHknIDogJyd9XCIgZGF0YS1yb3V0ZT1cIm5vbmVcIj5cbiAgICAgICAgICAgIDxzcGFuPk5PIFNPTFVUSU9OIFZFTlQ8L3NwYW4+XG4gICAgICAgICAgICA8c21hbGw+JHtub25lU3VifTwvc21hbGw+XG4gICAgICAgICAgPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiB0eXBlPVwiYnV0dG9uXCIgY2xhc3M9XCJyb3V0ZS1idG4gaW5maW5pdGUgJHtldi5pc0NhbmNlbGxlZElkZW50aXR5ID8gJ3JlYWR5JyA6ICcnfVwiIGRhdGEtcm91dGU9XCJpbmZpbml0ZVwiPlxuICAgICAgICAgICAgPHNwYW4+SU5GSU5JVEUgTE9PUDwvc3Bhbj5cbiAgICAgICAgICAgIDxzbWFsbD4ke2luZlN1Yn08L3NtYWxsPlxuICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGBcbiAgICAgIDogYFxuICAgICAgJHt0aXRsZU1vZGFsSHRtbH1cbiAgICAgICR7cHV6emxlTW9kYWxIdG1sfVxuICAgICAgJHtlbmRNb2RhbEh0bWx9XG4gICAgICAke2hlbHBNb2RhbEh0bWx9XG4gICAgYDtcblxuICAgIC8vIEJpbmQgZXZlbnQgbGlzdGVuZXJzIGNsZWFubHlcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdGFydC1zaGlmdCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc3RhcnRTaGlmdChmYWxzZSkpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJlc3RhcnQtc2hpZnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnN0YXJ0U2hpZnQoZmFsc2UpKTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1lbmRsZXNzLXNoaWZ0Jyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zdGFydFNoaWZ0KHRydWUpKTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLnN0YXRlLm11dGVkID0gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnJlbmRlcigpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWhlbHAnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNob3dIZWxwID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tY2xvc2UtaGVscCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2hvd0hlbHAgPSBmYWxzZTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1kaXN0cmlidXRlJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVEaXN0cmlidXRlTmV4dCgpKTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1jb21iaW5lJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5oYW5kbGVDb21iaW5lQWxsKCkpO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXVuZG8nKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVVuZG8oKSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcmVzZXQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmhhbmRsZVJlc2V0RXF1YXRpb24oKSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy50ZXJtLWNoaXAnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgc2lkZSA9IGJ0bi5kYXRhc2V0LnNpZGUgYXMgU2lkZTtcbiAgICAgICAgY29uc3QgaWQgPSBidG4uZGF0YXNldC5pZCA/PyAnJztcbiAgICAgICAgdGhpcy5oYW5kbGVUZXJtQ2xpY2soc2lkZSwgaWQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLXZhbHZlLWlkeF0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3QgaWR4ID0gTnVtYmVyKGJ0bi5kYXRhc2V0LnZhbHZlSWR4KTtcbiAgICAgICAgY29uc3Qgb3AgPSB2YWx2ZXNbaWR4XTtcbiAgICAgICAgaWYgKG9wKSB0aGlzLmhhbmRsZUJhbGFuY2VWYWx2ZShvcCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtcm91dGVdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHJvdXRlID0gYnRuLmRhdGFzZXQucm91dGUgYXMgU29sdXRpb25UeXBlO1xuICAgICAgICB0aGlzLmhhbmRsZVJvdXRlKHJvdXRlKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1yZWVsXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBjb2wgPSBOdW1iZXIoYnRuLmRhdGFzZXQucmVlbCk7XG4gICAgICAgIHRoaXMudGFwUGlwZVJlZWwoY29sKTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FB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QUNQLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxRQUNQLE1BQU0sQ0FBQyxFQUFFLE1BQU0sU0FBUyxPQUFPLEdBQUcsUUFBUSxHQUFHLFVBQVUsRUFBRSxDQUFDO0FBQUEsUUFDMUQsT0FBTyxDQUFDLEVBQUUsTUFBTSxPQUFPLE9BQU8sRUFBRSxHQUFHLEVBQUUsTUFBTSxTQUFTLE9BQU8sR0FBRyxDQUFDO0FBQUEsTUFDakU7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLFFBQ1AsTUFBTSxDQUFDLEVBQUUsTUFBTSxTQUFTLE9BQU8sR0FBRyxRQUFRLEdBQUcsVUFBVSxFQUFFLEdBQUcsRUFBRSxNQUFNLE9BQU8sT0FBTyxFQUFFLENBQUM7QUFBQSxRQUNyRixPQUFPLENBQUMsRUFBRSxNQUFNLFNBQVMsT0FBTyxHQUFHLFFBQVEsR0FBRyxVQUFVLEVBQUUsQ0FBQztBQUFBLE1BQzdEO0FBQUEsSUFDRjtBQUFBLElBQ0E7QUFBQSxNQUNFLElBQUk7QUFBQSxNQUNKLE9BQU87QUFBQSxNQUNQLE1BQU07QUFBQSxNQUNOLE1BQU07QUFBQSxNQUNOLFNBQVM7QUFBQSxRQUNQLE1BQU0sQ0FBQyxFQUFFLE1BQU0sU0FBUyxPQUFPLEdBQUcsUUFBUSxHQUFHLFVBQVUsR0FBRyxDQUFDO0FBQUEsUUFDM0QsT0FBTyxDQUFDLEVBQUUsTUFBTSxPQUFPLE9BQU8sRUFBRSxHQUFHLEVBQUUsTUFBTSxTQUFTLE9BQU8sRUFBRSxDQUFDO0FBQUEsTUFDaEU7QUFBQSxJQUNGO0FBQUEsSUFDQTtBQUFBLE1BQ0UsSUFBSTtBQUFBLE1BQ0osT0FBTztBQUFBLE1BQ1AsTUFBTTtBQUFBLE1BQ04sTUFBTTtBQUFBLE1BQ04sU0FBUztBQUFBLFFBQ1AsTUFBTSxDQUFDLEVBQUUsTUFBTSxTQUFTLE9BQU8sR0FBRyxRQUFRLEdBQUcsVUFBVSxFQUFFLEdBQUcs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QU07QUFBQSxRQUNuQixPQUFPLE9BQU87QUFBQSxRQUNkLFFBQVEsT0FBTztBQUFBLE1BQ2pCO0FBQUEsTUFDQSxRQUFRO0FBQUEsUUFDTixXQUFXO0FBQUEsUUFDWCxjQUFjO0FBQUEsTUFDaEI7QUFBQSxNQUNBLE9BQU8sQ0FBQyxLQUFLO0FBQUEsSUFDZixDQUFDO0FBR0QsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFdBQUssUUFBUSxpQkFBaUIsb0JBQW9CLENBQUMsT0FBTztBQUN4RCxXQUFHLGVBQWU7QUFBQSxNQUNwQixDQUFDO0FBQUEsSUFDSCxDQUFDO0FBRUQsUUFBSSxTQUFTO0FBQ2IsUUFBSSxTQUFTLFlBQVksSUFBSTtBQUU3QixVQUFNLGFBQWEsQ0FBQyxPQUFlO0FBQ2pDLFlBQU0sS0FBSyxLQUFLLEtBQUssS0FBSyxVQUFVLEtBQU0sSUFBSTtBQUM5QyxlQUFTO0FBQ1QsVUFBSSxDQUFDLFFBQVE7QUFDWCxXQUFHLEtBQUssRUFBRTtBQUFBLE1BQ1o7QUFDQSw0QkFBc0IsVUFBVTtBQUFBLElBQ2xDO0FBQ0EsMEJBQXNCLFVBQVU7QUFFaEMsV0FBTyxPQUFPO0FBQUEsTUFDWixJQUFJLFFBQVE7QUFDVixlQUFPLEdBQUc7QUFBQSxNQUNaO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxLQUFLLElBQUksR0FBRyxLQUFLLE1BQU0sVUFBVSxFQUFFLENBQUM7QUFDbEQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLGFBQUcsS0FBSyxFQUFFO0FBQ1YsY0FBSSxNQUFNLE9BQU8sU0FBUyxHQUFHO0FBQzNCLGtCQUFNLGVBQWUsRUFBRTtBQUFBLFVBQ3pCO0FBQUEsUUFDRjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixpQkFBUztBQUNULGFBQUssTUFBTSxNQUFNLFVBQVU7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsU0FBUztBQUNQLGlCQUFTO0FBQ1QsYUFBSyxNQUFNLE9BQU8sVUFBVTtBQUFBLE1BQzlCO0FBQUEsTUFDQSxhQUFhO0FBQ1gsV0FBRyxXQUFXLEtBQUs7QUFBQSxNQUNyQjtBQUFBLE1BQ0EsdUJBQXVCO0FBQ3JCLFdBQUcsZ0JBQWdCO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
