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

  // ../tmp/pf-build-phaser-shim-TuWvra/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-TuWvra/phaser-global-shim.cjs"(exports, module) {
      module.exports = globalThis.Phaser;
    }
  });

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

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

  // src/audio/soundBank.ts
  var SoundBank = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "quantum_exponent_engine_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load({
        bgm: "assets/audio/bgm_clockwork.mp3",
        gear_clink: "assets/audio/sfx_gear_clink.wav",
        rule_success: "assets/audio/sfx_rule_success.wav",
        equation_solve: "assets/audio/sfx_equation_solve.wav",
        overload_steam: "assets/audio/sfx_overload_steam.wav",
        surge_chime: "assets/audio/sfx_surge_chime.wav",
        spark_zap: "assets/audio/sfx_spark_zap.wav",
        ui_click: "assets/audio/sfx_ui_click.wav",
        gear_install: "assets/audio/sfx_gear_install.wav"
      });
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 450 });
      }
    }
    play(key, opts) {
      this.audio.unlock();
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      const next = this.audio.toggleMute();
      return next;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/EngineScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // src/data/parts.ts
  var RULE_GEARS = [
    {
      id: "merger",
      name: "MERGER",
      lawName: "Product Rule",
      formula: "x\u1D43 \xB7 x\u1D47 \u2192 x\u1D43\u207A\u1D47",
      keyNum: 1,
      colorHex: "#38f2ff",
      colorInt: 3732223,
      spriteKey: "gear_merger",
      spritePath: "assets/sprites/gear_merger.png"
    },
    {
      id: "splitter",
      name: "SPLITTER",
      lawName: "Quotient Rule",
      formula: "x\u1D43 \xF7 x\u1D47 \u2192 x\u1D43\u207B\u1D47",
      keyNum: 2,
      colorHex: "#ffae34",
      colorInt: 16756276,
      spriteKey: "gear_splitter",
      spritePath: "assets/sprites/gear_splitter.png"
    },
    {
      id: "power",
      name: "POWER",
      lawName: "Power of a Power",
      formula: "(x\u1D43)\u1D47 \u2192 x\u1D43\xB7\u1D47",
      keyNum: 3,
      colorHex: "#ff4fd8",
      colorInt: 16732120,
      spriteKey: "gear_power",
      spritePath: "assets/sprites/gear_power.png"
    },
    {
      id: "inverter",
      name: "INVERTER",
      lawName: "Negative Exponent",
      formula: "x\u207B\u1D43 \u2194 1/x\u1D43",
      keyNum: 4,
      colorHex: "#34f59a",
      colorInt: 3470746,
      spriteKey: "gear_inverter",
      spritePath: "assets/sprites/gear_inverter.png"
    },
    {
      id: "zero",
      name: "ZERO",
      lawName: "Zero Exponent",
      formula: "x\u2070 \u2192 1",
      keyNum: 5,
      colorHex: "#c58cff",
      colorInt: 12946687,
      spriteKey: "gear_zero",
      spritePath: "assets/sprites/gear_zero.png"
    }
  ];
  var RULE_BY_ID = RULE_GEARS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {}
  );
  var CUSTOM_GEAR_PARTS = [
    {
      id: "overclock_cap",
      name: "Overclock Capacitor",
      effect: "Amplifies equation completion score by +25%.",
      bonusTag: "+25% SCORE",
      colorHex: "#38f2ff",
      colorInt: 3732223
    },
    {
      id: "pressure_damper",
      name: "Pressure Damper",
      effect: "Absorbs overload shockwaves so gears do not shuffle.",
      bonusTag: "NO SHUFFLE",
      colorHex: "#34f59a",
      colorInt: 3470746
    },
    {
      id: "quantum_coil",
      name: "Quantum Spark Coil",
      effect: "Grants +1 bonus Quantum Spark on every Energy Surge.",
      bonusTag: "+1 SPARK",
      colorHex: "#ff4fd8",
      colorInt: 16732120
    },
    {
      id: "chrono_flywheel",
      name: "Chrono Flywheel",
      effect: "Extends the clockwork rhythm bonus timer by +6 seconds.",
      bonusTag: "+6s RHYTHM",
      colorHex: "#ffae34",
      colorInt: 16756276
    },
    {
      id: "harmonic_resonator",
      name: "Harmonic Resonator",
      effect: "Extends Energy Surge duration by +1 extra solved equation.",
      bonusTag: "+1 SURGE EQ",
      colorHex: "#c58cff",
      colorInt: 12946687
    }
  ];

  // src/math/exponentEngine.ts
  var SUPERSCRIPTS = {
    "-": "\u207B",
    "0": "\u2070",
    "1": "\xB9",
    "2": "\xB2",
    "3": "\xB3",
    "4": "\u2074",
    "5": "\u2075",
    "6": "\u2076",
    "7": "\u2077",
    "8": "\u2078",
    "9": "\u2079"
  };
  function toSuperscript(n) {
    return String(n).split("").map((ch) => SUPERSCRIPTS[ch] ?? ch).join("");
  }
  function formatExpr(node, parentPrecedence = 0) {
    switch (node.kind) {
      case "one":
        return "1";
      case "pow":
        return node.exp === 1 ? node.base : `${node.base}${toSuperscript(node.exp)}`;
      case "recip": {
        const innerStr = node.inner.kind === "mul" || node.inner.kind === "div" ? `(${formatExpr(node.inner, 0)})` : formatExpr(node.inner, 2);
        return `1 / ${innerStr}`;
      }
      case "nested": {
        const innerStr = formatExpr(node.inner, 0);
        return `(${innerStr})${toSuperscript(node.exp)}`;
      }
      case "mul": {
        const s = `${formatExpr(node.left, 1)} \xB7 ${formatExpr(node.right, 1)}`;
        return parentPrecedence > 1 ? `(${s})` : s;
      }
      case "div": {
        const numStr = node.num.kind === "mul" || node.num.kind === "div" ? `(${formatExpr(node.num, 0)})` : formatExpr(node.num, 1);
        const denStr = node.den.kind === "mul" || node.den.kind === "div" ? `(${formatExpr(node.den, 0)})` : formatExpr(node.den, 2);
        const s = `${numStr} \xF7 ${denStr}`;
        return parentPrecedence > 1 ? `(${s})` : s;
      }
    }
  }
  function exprEquals(a, b) {
    if (a.kind !== b.kind) return false;
    switch (a.kind) {
      case "one":
        return true;
      case "pow":
        return b.kind === "pow" && a.base === b.base && a.exp === b.exp;
      case "recip":
        return b.kind === "recip" && exprEquals(a.inner, b.inner);
      case "nested":
        return b.kind === "nested" && a.exp === b.exp && exprEquals(a.inner, b.inner);
      case "mul":
        return b.kind === "mul" && exprEquals(a.left, b.left) && exprEquals(a.right, b.right);
      case "div":
        return b.kind === "div" && exprEquals(a.num, b.num) && exprEquals(a.den, b.den);
    }
  }
  function evaluateNetExponent(node) {
    switch (node.kind) {
      case "one":
        return 0;
      case "pow":
        return node.exp;
      case "recip":
        return -evaluateNetExponent(node.inner);
      case "nested":
        return evaluateNetExponent(node.inner) * node.exp;
      case "mul":
        return evaluateNetExponent(node.left) + evaluateNetExponent(node.right);
      case "div":
        return evaluateNetExponent(node.num) - evaluateNetExponent(node.den);
    }
  }
  function canonicalTarget(base, netExp) {
    if (netExp === 0) return { kind: "one" };
    if (netExp < 0) return { kind: "recip", inner: { kind: "pow", base, exp: -netExp } };
    return { kind: "pow", base, exp: netExp };
  }
  function tryPower(node) {
    if (node.kind === "nested") {
      if (node.inner.kind === "pow") {
        const a = node.inner.exp;
        const b = node.exp;
        const prod = a * b;
        const next = { kind: "pow", base: node.inner.base, exp: prod };
        return {
          next,
          math: `(${formatExpr(node.inner)})${toSuperscript(b)} \u2192 ${a} \xD7 ${b} = ${prod} \u2192 ${formatExpr(next)}`
        };
      }
      const innerRes = tryPower(node.inner);
      if (innerRes) {
        return { next: { kind: "nested", inner: innerRes.next, exp: node.exp }, math: innerRes.math };
      }
    }
    if (node.kind === "mul") {
      const l = tryPower(node.left);
      if (l) return { next: { kind: "mul", left: l.next, right: node.right }, math: l.math };
      const r = tryPower(node.right);
      if (r) return { next: { kind: "mul", left: node.left, right: r.next }, math: r.math };
    }
    if (node.kind === "div") {
      const n = tryPower(node.num);
      if (n) return { next: { kind: "div", num: n.next, den: node.den }, math: n.math };
      const d = tryPower(node.den);
      if (d) return { next: { kind: "div", num: node.num, den: d.next }, math: d.math };
    }
    if (node.kind === "recip") {
      const inner = tryPower(node.inner);
      if (inner) return { next: { kind: "recip", inner: inner.next }, math: inner.math };
    }
    return null;
  }
  function tryMerger(node) {
    if (node.kind === "mul") {
      if (node.left.kind === "pow" && node.right.kind === "pow" && node.left.base === node.right.base) {
        const a = node.left.exp;
        const b = node.right.exp;
        const sum = a + b;
        const next = { kind: "pow", base: node.left.base, exp: sum };
        return {
          next,
          math: `${formatExpr(node.left)} \xB7 ${formatExpr(node.right)} \u2192 ${a} + (${b}) = ${sum} \u2192 ${formatExpr(next)}`
        };
      }
      if (node.left.kind === "one") {
        return { next: node.right, math: `1 \xB7 ${formatExpr(node.right)} \u2192 ${formatExpr(node.right)}` };
      }
      if (node.right.kind === "one") {
        return { next: node.left, math: `${formatExpr(node.left)} \xB7 1 \u2192 ${formatExpr(node.left)}` };
      }
      const l = tryMerger(node.left);
      if (l) return { next: { kind: "mul", left: l.next, right: node.right }, math: l.math };
      const r = tryMerger(node.right);
      if (r) return { next: { kind: "mul", left: node.left, right: r.next }, math: r.math };
    }
    if (node.kind === "nested") {
      const inner = tryMerger(node.inner);
      if (inner) return { next: { kind: "nested", inner: inner.next, exp: node.exp }, math: inner.math };
    }
    if (node.kind === "div") {
      const n = tryMerger(node.num);
      if (n) return { next: { kind: "div", num: n.next, den: node.den }, math: n.math };
      const d = tryMerger(node.den);
      if (d) return { next: { kind: "div", num: node.num, den: d.next }, math: d.math };
    }
    if (node.kind === "recip") {
      const inner = tryMerger(node.inner);
      if (inner) return { next: { kind: "recip", inner: inner.next }, math: inner.math };
    }
    return null;
  }
  function trySplitter(node) {
    if (node.kind === "div") {
      if (node.num.kind === "pow" && node.den.kind === "pow" && node.num.base === node.den.base) {
        const a = node.num.exp;
        const b = node.den.exp;
        const diff = a - b;
        const next = { kind: "pow", base: node.num.base, exp: diff };
        const bDisp = b < 0 ? `(${b})` : `${b}`;
        return {
          next,
          math: `${formatExpr(node.num)} \xF7 ${formatExpr(node.den)} \u2192 ${a} \u2212 ${bDisp} = ${diff} \u2192 ${formatExpr(next)}`
        };
      }
      if (node.den.kind === "one") {
        return { next: node.num, math: `${formatExpr(node.num)} \xF7 1 \u2192 ${formatExpr(node.num)}` };
      }
      const n = trySplitter(node.num);
      if (n) return { next: { kind: "div", num: n.next, den: node.den }, math: n.math };
      const d = trySplitter(node.den);
      if (d) return { next: { kind: "div", num: node.num, den: d.next }, math: d.math };
    }
    if (node.kind === "nested") {
      const inner = trySplitter(node.inner);
      if (inner) return { next: { kind: "nested", inner: inner.next, exp: node.exp }, math: inner.math };
    }
    if (node.kind === "mul") {
      const l = trySplitter(node.left);
      if (l) return { next: { kind: "mul", left: l.next, right: node.right }, math: l.math };
      const r = trySplitter(node.right);
      if (r) return { next: { kind: "mul", left: node.left, right: r.next }, math: r.math };
    }
    return null;
  }
  function tryInverter(node) {
    if (node.kind === "recip" && node.inner.kind === "pow" && node.inner.exp < 0) {
      const pos = -node.inner.exp;
      const next = { kind: "pow", base: node.inner.base, exp: pos };
      return {
        next,
        math: `1 / ${formatExpr(node.inner)} \u2192 flip across bar \u2192 ${formatExpr(next)}`
      };
    }
    if (node.kind === "pow" && node.exp < 0) {
      const pos = -node.exp;
      const next = { kind: "recip", inner: { kind: "pow", base: node.base, exp: pos } };
      return {
        next,
        math: `${formatExpr(node)} \u2192 flip across bar \u2192 ${formatExpr(next)}`
      };
    }
    if (node.kind === "div" && node.den.kind === "pow" && node.den.exp < 0) {
      const flipped = { kind: "pow", base: node.den.base, exp: -node.den.exp };
      const next = { kind: "mul", left: node.num, right: flipped };
      return {
        next,
        math: `\xF7 ${formatExpr(node.den)} \u2192 flip across bar \u2192 \xB7 ${formatExpr(flipped)}`
      };
    }
    return null;
  }
  function tryZero(node) {
    if (node.kind === "pow" && node.exp === 0) {
      return { next: { kind: "one" }, math: `${node.base}\u2070 \u2192 1 (Zero Exponent Law)` };
    }
    if (node.kind === "nested" && node.exp === 0) {
      return { next: { kind: "one" }, math: `(${formatExpr(node.inner)})\u2070 \u2192 1 (Zero Exponent Law)` };
    }
    if (node.kind === "mul") {
      const l = tryZero(node.left);
      if (l) return { next: { kind: "mul", left: l.next, right: node.right }, math: l.math };
      const r = tryZero(node.right);
      if (r) return { next: { kind: "mul", left: node.left, right: r.next }, math: r.math };
    }
    if (node.kind === "div") {
      const n = tryZero(node.num);
      if (n) return { next: { kind: "div", num: n.next, den: node.den }, math: n.math };
      const d = tryZero(node.den);
      if (d) return { next: { kind: "div", num: node.num, den: d.next }, math: d.math };
    }
    if (node.kind === "recip") {
      const inner = tryZero(node.inner);
      if (inner) return { next: { kind: "one" }, math: `1 / ${formatExpr(node.inner)} \u2192 1 / 1 = 1` };
    }
    return null;
  }
  function getValidRules(node) {
    const valid = [];
    if (tryPower(node)) valid.push("power");
    if (tryMerger(node)) valid.push("merger");
    if (trySplitter(node)) valid.push("splitter");
    if (tryInverter(node)) valid.push("inverter");
    if (tryZero(node)) valid.push("zero");
    return valid;
  }
  function repeatBase(base, count) {
    const abs = Math.abs(count);
    if (abs === 0) return "1";
    if (abs <= 5) {
      return Array.from({ length: abs }, () => base).join("\xB7");
    }
    return `${base}\xB7${base}\xB7\u2026\xB7${base} (${abs}\xD7)`;
  }
  function buildExpandedClue(node) {
    if (node.kind === "nested" && node.inner.kind === "pow") {
      const b = node.inner.base;
      const a = node.inner.exp;
      const c = node.exp;
      if (c === 0) {
        return `(${formatExpr(node.inner)})\u2070 = 1 (any nonzero expression raised to 0 equals 1).`;
      }
      if (a > 0 && c > 0 && c <= 4) {
        const group = `(${repeatBase(b, a)})`;
        const repeated = Array.from({ length: c }, () => group).join("\xB7");
        return `${formatExpr(node)} = ${repeated} = ${a * c} factors of ${b} = ${b}${toSuperscript(a * c)}`;
      }
      return `${formatExpr(node)} multiplies the exponents: ${a} \xD7 ${c} = ${a * c} \u2192 ${b}${toSuperscript(a * c)}`;
    }
    if (node.kind === "mul" && node.left.kind === "pow" && node.right.kind === "pow") {
      const b = node.left.base;
      const a = node.left.exp;
      const c = node.right.exp;
      if (a > 0 && c > 0) {
        return `${formatExpr(node)} = (${repeatBase(b, a)}) \xB7 (${repeatBase(b, c)}) = ${a + c} factors of ${b} = ${b}${toSuperscript(a + c)}`;
      }
      return `${formatExpr(node)} combines same-base factors: add exponents ${a} + (${c}) = ${a + c} \u2192 ${b}${toSuperscript(a + c)}`;
    }
    if (node.kind === "div" && node.num.kind === "pow" && node.den.kind === "pow") {
      const b = node.num.base;
      const a = node.num.exp;
      const c = node.den.exp;
      if (a > 0 && c > 0 && a >= c) {
        return `${formatExpr(node)} = (${repeatBase(b, a)}) / (${repeatBase(b, c)}) \u2192 cancel ${c} factors \u2192 ${b}${toSuperscript(a - c)}`;
      }
      return `${formatExpr(node)} subtracts denominator exponent: ${a} \u2212 (${c}) = ${a - c} \u2192 ${b}${toSuperscript(a - c)}`;
    }
    if (node.kind === "pow" && node.exp < 0) {
      const pos = -node.exp;
      return `${formatExpr(node)} = 1 / (${repeatBase(node.base, pos)}) = 1 / ${node.base}${toSuperscript(pos)}`;
    }
    if (node.kind === "recip" && node.inner.kind === "pow" && node.inner.exp < 0) {
      const pos = -node.inner.exp;
      return `${formatExpr(node)} flips negative power to numerator: ${node.inner.base}${toSuperscript(pos)} = ${repeatBase(node.inner.base, pos)}`;
    }
    if (node.kind === "pow" && node.exp === 0) {
      return `${node.base}\u2070 = ${node.base}\xB2 \xF7 ${node.base}\xB2 = (${node.base}\xB7${node.base}) / (${node.base}\xB7${node.base}) = 1`;
    }
    if (node.kind === "mul") return `Start with sub-term: ${buildExpandedClue(node.left.kind === "pow" ? node.right : node.left)}`;
    if (node.kind === "div") return `Start with sub-term: ${buildExpandedClue(node.num.kind === "pow" ? node.den : node.num)}`;
    if (node.kind === "nested") return `Simplify inside first: ${buildExpandedClue(node.inner)}`;
    return `Expression ${formatExpr(node)} is already in simplest form.`;
  }
  function applyRuleToExpr(node, rule) {
    let res = null;
    if (rule === "power") res = tryPower(node);
    else if (rule === "merger") res = tryMerger(node);
    else if (rule === "splitter") res = trySplitter(node);
    else if (rule === "inverter") res = tryInverter(node);
    else if (rule === "zero") res = tryZero(node);
    if (res) {
      return {
        valid: true,
        rule,
        nextExpr: res.next,
        stepMath: res.math
      };
    }
    const validRules = getValidRules(node);
    const recommended = validRules[0];
    const wrongSpec = RULE_BY_ID[rule];
    const recSpec = recommended ? RULE_BY_ID[recommended] : null;
    const mismatchHints = {
      merger: "Merger Gear adds exponents when multiplying two powers (x\u1D43 \xB7 x\u1D47).",
      splitter: "Splitter Gear subtracts exponents when dividing two powers (x\u1D43 \xF7 x\u1D47).",
      power: "Power Gear multiplies exponents on a nested power like (x\u1D43)\u1D47.",
      inverter: "Inverter Gear flips a negative exponent across the fraction bar (x\u207B\u1D43 \u2194 1/x\u1D43).",
      zero: "Zero Stabilizer turns a zero-exponent term (x\u2070) into 1."
    };
    return {
      valid: false,
      rule,
      recommendedRule: recommended,
      overloadTitle: `${wrongSpec.name} GEAR OVERLOAD!`,
      overloadReason: `${mismatchHints[rule]}${recSpec ? ` Try ${recSpec.name} (${recSpec.lawName}).` : ""}`,
      expandedCorrection: buildExpandedClue(node)
    };
  }
  var BASES = ["x", "y", "a", "m", "n", "2", "3", "5"];
  function pick(arr, idxSeed) {
    return arr[Math.abs(idxSeed) % arr.length];
  }
  function makeEquation(id, tier, base, initial) {
    const net = evaluateNetExponent(initial);
    const target = canonicalTarget(base, net);
    return {
      id,
      tier,
      base,
      initial,
      target,
      targetText: formatExpr(target)
    };
  }
  function generateEquation(solvedCount) {
    const handcrafted = [
      () => makeEquation("eq_0", 1, "x", { kind: "mul", left: { kind: "pow", base: "x", exp: 3 }, right: { kind: "pow", base: "x", exp: 4 } }),
      () => makeEquation("eq_1", 1, "x", { kind: "div", num: { kind: "pow", base: "x", exp: 7 }, den: { kind: "pow", base: "x", exp: 2 } }),
      () => makeEquation("eq_2", 1, "a", { kind: "nested", inner: { kind: "pow", base: "a", exp: 3 }, exp: 4 }),
      () => makeEquation("eq_3", 2, "x", { kind: "pow", base: "x", exp: -3 }),
      () => makeEquation("eq_4", 2, "m", { kind: "div", num: { kind: "pow", base: "m", exp: 5 }, den: { kind: "pow", base: "m", exp: 5 } }),
      () => makeEquation("eq_5", 3, "x", {
        kind: "div",
        num: { kind: "nested", inner: { kind: "pow", base: "x", exp: 3 }, exp: 4 },
        den: { kind: "pow", base: "x", exp: -2 }
      })
    ];
    if (solvedCount < handcrafted.length) {
      return handcrafted[solvedCount]();
    }
    const tier = solvedCount < 10 ? 2 : solvedCount < 16 ? 3 : 4;
    const seed = solvedCount * 37 + Math.floor(Math.random() * 997);
    const base = pick(BASES, seed);
    const r = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    if (tier === 2) {
      const pattern2 = solvedCount % 5;
      if (pattern2 === 0) {
        const a3 = r(2, 6);
        const b2 = -r(1, 5);
        return makeEquation(`eq_${solvedCount}`, 2, base, {
          kind: "mul",
          left: { kind: "pow", base, exp: a3 },
          right: { kind: "pow", base, exp: b2 }
        });
      }
      if (pattern2 === 1) {
        const a3 = r(2, 5);
        const b2 = -r(1, 4);
        return makeEquation(`eq_${solvedCount}`, 2, base, {
          kind: "div",
          num: { kind: "pow", base, exp: a3 },
          den: { kind: "pow", base, exp: b2 }
        });
      }
      if (pattern2 === 2) {
        const a3 = -r(2, 4);
        const b2 = r(2, 3);
        return makeEquation(`eq_${solvedCount}`, 2, base, {
          kind: "nested",
          inner: { kind: "pow", base, exp: a3 },
          exp: b2
        });
      }
      if (pattern2 === 3) {
        const a3 = -r(2, 6);
        return makeEquation(`eq_${solvedCount}`, 2, base, {
          kind: "recip",
          inner: { kind: "pow", base, exp: a3 }
        });
      }
      const a2 = r(2, 6);
      return makeEquation(`eq_${solvedCount}`, 2, base, {
        kind: "nested",
        inner: { kind: "pow", base, exp: a2 },
        exp: 0
      });
    }
    if (tier === 3) {
      const pattern2 = solvedCount % 4;
      if (pattern2 === 0) {
        const a3 = r(2, 4), b3 = r(2, 3), c3 = -r(1, 4);
        return makeEquation(`eq_${solvedCount}`, 3, base, {
          kind: "div",
          num: { kind: "nested", inner: { kind: "pow", base, exp: a3 }, exp: b3 },
          den: { kind: "pow", base, exp: c3 }
        });
      }
      if (pattern2 === 1) {
        const a3 = r(2, 4), b3 = r(2, 3), c3 = r(2, 5);
        return makeEquation(`eq_${solvedCount}`, 3, base, {
          kind: "mul",
          left: { kind: "nested", inner: { kind: "pow", base, exp: a3 }, exp: b3 },
          right: { kind: "pow", base, exp: c3 }
        });
      }
      if (pattern2 === 2) {
        const a3 = r(3, 6);
        return makeEquation(`eq_${solvedCount}`, 3, base, {
          kind: "mul",
          left: { kind: "pow", base, exp: a3 },
          right: { kind: "pow", base, exp: -a3 }
        });
      }
      const a2 = -r(2, 3), b2 = r(2, 3), c2 = r(2, 7);
      return makeEquation(`eq_${solvedCount}`, 3, base, {
        kind: "mul",
        left: { kind: "nested", inner: { kind: "pow", base, exp: a2 }, exp: b2 },
        right: { kind: "pow", base, exp: c2 }
      });
    }
    const pattern = solvedCount % 3;
    if (pattern === 0) {
      const a2 = r(2, 3), b2 = r(2, 3), c2 = r(2, 3), d = r(3, 7);
      return makeEquation(`eq_${solvedCount}`, 4, base, {
        kind: "div",
        num: {
          kind: "nested",
          inner: { kind: "mul", left: { kind: "pow", base, exp: a2 }, right: { kind: "pow", base, exp: b2 } },
          exp: c2
        },
        den: { kind: "pow", base, exp: d }
      });
    }
    if (pattern === 1) {
      const a2 = -r(2, 3), b2 = -r(2, 3), c2 = r(2, 5);
      return makeEquation(`eq_${solvedCount}`, 4, base, {
        kind: "div",
        num: { kind: "nested", inner: { kind: "pow", base, exp: a2 }, exp: b2 },
        den: { kind: "pow", base, exp: c2 }
      });
    }
    const a = r(3, 6), b = -r(1, 3), c = -(a - b);
    return makeEquation(`eq_${solvedCount}`, 4, base, {
      kind: "mul",
      left: { kind: "div", num: { kind: "pow", base, exp: a }, den: { kind: "pow", base, exp: b } },
      right: { kind: "pow", base, exp: c }
    });
  }

  // src/scenes/EngineScene.ts
  var EngineScene = class extends import_phaser.default.Scene {
    bus;
    soundBank;
    // Layout coordinates
    boardW = 1280;
    boardH = 720;
    emitterPos = { x: 200, y: 360 };
    corePos = { x: 1080, y: 360 };
    hubPos = { x: 640, y: 375 };
    gearSlots = [];
    // Visual objects
    bgImage;
    conduitGfx;
    fxGfx;
    surgeBorderGfx;
    gearNodes = /* @__PURE__ */ new Map();
    customSockets = [];
    // Input Emitter & Draggable Exponent Ring
    emitterContainer;
    emitterRingGfx;
    emitterExprText;
    dragRing;
    dragRingText;
    isDraggingRing = false;
    // Output Core
    coreContainer;
    coreSprite;
    coreTargetText;
    corePulse = 0;
    // Particles & Pulses
    pulses = [];
    particles = [];
    ambientTime = 0;
    sparkBeamRule = null;
    sparkBeamTimer = 0;
    // Game State
    screen = "title";
    score = 0;
    solved = 0;
    streak = 0;
    surgeCharge = 0;
    surgeActive = false;
    surgeRemainingEqs = 0;
    sparks = 3;
    overloads = 0;
    unlockedParts = [];
    installedParts = [];
    currentEq;
    currentExpr;
    rhythmDuration = 22;
    rhythmRemaining = 22;
    isTransitioningEq = false;
    isPaused = false;
    boundResize;
    constructor() {
      super({ key: "EngineScene" });
    }
    configure(bus, soundBank, saved) {
      this.bus = bus;
      this.soundBank = soundBank;
      if (saved?.unlockedParts) this.unlockedParts = [...saved.unlockedParts];
      if (saved?.installedParts) this.installedParts = [...saved.installedParts];
    }
    init() {
      this.isDraggingRing = false;
      this.isTransitioningEq = false;
      this.pulses = [];
      this.particles = [];
      this.gearNodes.clear();
      this.customSockets = [];
      this.sparkBeamRule = null;
      this.sparkBeamTimer = 0;
    }
    preload() {
      this.load.image("engine_board", "assets/backgrounds/engine_board.png");
      this.load.image("output_core", "assets/sprites/output_core.png");
      this.load.image("custom_gear", "assets/sprites/custom_gear.png");
      for (const gear of RULE_GEARS) {
        this.load.image(gear.spriteKey, gear.spritePath);
      }
    }
    create() {
      this.boardW = this.scale.width;
      this.boardH = this.scale.height;
      this.bgImage = this.add.image(this.boardW / 2, this.boardH / 2, "engine_board");
      this.bgImage.setDepth(0);
      this.surgeBorderGfx = this.add.graphics().setDepth(1);
      this.conduitGfx = this.add.graphics().setDepth(2);
      this.createCustomSockets();
      this.createOutputCore();
      this.createRuleGears();
      this.createInputEmitter();
      this.fxGfx = this.add.graphics().setDepth(20);
      this.computeLayout();
      this.loadNextEquation(0);
      this.boundResize = () => {
        this.boardW = this.scale.width;
        this.boardH = this.scale.height;
        this.computeLayout();
      };
      this.scale.on("resize", this.boundResize);
      this.input.on("pointermove", (pointer) => {
        if (!this.isDraggingRing) return;
        this.dragRing.setPosition(pointer.x, pointer.y);
        this.updateHoverFromPoint(pointer.x, pointer.y);
      });
      this.input.on("pointerup", (pointer) => {
        if (!this.isDraggingRing) return;
        this.isDraggingRing = false;
        this.dragRing.setVisible(false);
        const hitRule = this.findGearAtPoint(pointer.x, pointer.y);
        if (hitRule && this.screen === "playing") {
          this.applyRule(hitRule);
        }
      });
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
      });
      this.emitState();
      this.bus.emit("scene:ready");
    }
    createCustomSockets() {
      for (let i = 0; i < 3; i++) {
        const ring = this.add.circle(0, 0, 26, 725534, 0.82).setDepth(4);
        ring.setStrokeStyle(2, 13013821, 0.65);
        const gearSprite = this.add.image(0, 0, "custom_gear").setDepth(5).setVisible(false);
        gearSprite.setDisplaySize(54, 54);
        const label = this.add.text(0, 0, `BAY ${i + 1}`, {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#9eb3cc",
          stroke: "#08101a",
          strokeThickness: 3
        }).setOrigin(0.5).setDepth(6);
        ring.setInteractive({ useHandCursor: true });
        ring.on("pointerdown", () => {
          if (this.screen === "playing") {
            this.bus.emit("scene:openBay");
          }
        });
        this.customSockets.push({ index: i, x: 0, y: 0, ring, gearSprite, label });
      }
    }
    createOutputCore() {
      this.coreContainer = this.add.container(0, 0).setDepth(8);
      this.coreSprite = this.add.image(0, 0, "output_core");
      const tag = this.add.text(0, -68, "OUTPUT CORE", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#f0c975",
        stroke: "#070d16",
        strokeThickness: 4
      }).setOrigin(0.5);
      const backing = this.add.rectangle(0, 68, 120, 32, 660256, 0.92);
      backing.setStrokeStyle(1.5, 3470746, 0.85);
      this.coreTargetText = this.add.text(0, 68, "x\u2077", {
        fontFamily: "Space Mono, monospace",
        fontSize: "18px",
        fontStyle: "bold",
        color: "#34f59a"
      }).setOrigin(0.5);
      this.coreContainer.add([this.coreSprite, tag, backing, this.coreTargetText]);
    }
    createRuleGears() {
      RULE_GEARS.forEach((spec, idx) => {
        const container = this.add.container(0, 0).setDepth(10);
        const halo = this.add.circle(0, 0, 56, spec.colorInt, 0.12);
        halo.setStrokeStyle(2.5, spec.colorInt, 0.65);
        const sprite = this.add.image(0, 0, spec.spriteKey);
        const labelPlate = this.add.graphics();
        const nameText = this.add.text(0, 62, `[${spec.keyNum}] ${spec.name}`, {
          fontFamily: "Chakra Petch, sans-serif",
          fontSize: "13px",
          fontStyle: "bold",
          color: spec.colorHex,
          stroke: "#070d16",
          strokeThickness: 3
        }).setOrigin(0.5);
        const formulaText = this.add.text(0, 79, spec.formula, {
          fontFamily: "Space Mono, monospace",
          fontSize: "11px",
          fontStyle: "bold",
          color: "#e5f0ff"
        }).setOrigin(0.5);
        container.add([halo, sprite, labelPlate, nameText, formulaText]);
        const hitCircle = new import_phaser.default.Geom.Circle(0, 0, 60);
        container.setInteractive(hitCircle, import_phaser.default.Geom.Circle.Contains);
        if (container.input) container.input.cursor = "pointer";
        const node = {
          rule: spec.id,
          slotIndex: idx,
          container,
          sprite,
          halo,
          labelPlate,
          nameText,
          formulaText,
          baseScale: 0.42,
          spinSpeed: (idx % 2 === 0 ? 1 : -1) * 0.42,
          boostSpin: 0,
          isHovered: false,
          sparkHighlighted: false
        };
        container.on("pointerover", () => {
          node.isHovered = true;
        });
        container.on("pointerout", () => {
          node.isHovered = false;
        });
        container.on("pointerdown", () => {
          if (this.screen !== "playing" || this.isTransitioningEq) return;
          this.applyRule(spec.id);
        });
        this.gearNodes.set(spec.id, node);
      });
    }
    createInputEmitter() {
      this.emitterContainer = this.add.container(0, 0).setDepth(12);
      this.emitterRingGfx = this.add.graphics();
      const tag = this.add.text(0, -64, "EXPONENT STREAM", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "11px",
        fontStyle: "bold",
        color: "#38f2ff",
        stroke: "#070d16",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.emitterExprText = this.add.text(0, 0, "x\xB3 \xB7 x\u2074", {
        fontFamily: "Space Mono, monospace",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#08111c",
        strokeThickness: 4
      }).setOrigin(0.5);
      const dragHint = this.add.text(0, 62, "DRAG OR CLICK GEAR", {
        fontFamily: "Chakra Petch, sans-serif",
        fontSize: "10px",
        fontStyle: "bold",
        color: "#f0c975",
        stroke: "#070d16",
        strokeThickness: 3
      }).setOrigin(0.5);
      this.emitterContainer.add([this.emitterRingGfx, tag, this.emitterExprText, dragHint]);
      const hit = new import_phaser.default.Geom.Circle(0, 0, 56);
      this.emitterContainer.setInteractive(hit, import_phaser.default.Geom.Circle.Contains);
      if (this.emitterContainer.input) this.emitterContainer.input.cursor = "grab";
      this.emitterContainer.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.isTransitioningEq) return;
        this.isDraggingRing = true;
        this.dragRingText.setText(formatExpr(this.currentExpr));
        this.dragRing.setPosition(pointer.x, pointer.y).setVisible(true);
        this.soundBank.play("gear_clink", { volume: 0.5, rate: 1.2 });
      });
      this.dragRing = this.add.container(0, 0).setDepth(25).setVisible(false);
      const dragHalo = this.add.circle(0, 0, 44, 3732223, 0.2);
      dragHalo.setStrokeStyle(3, 3732223, 0.95);
      this.dragRingText = this.add.text(0, 0, "", {
        fontFamily: "Space Mono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#070d16",
        strokeThickness: 4
      }).setOrigin(0.5);
      this.dragRing.add([dragHalo, this.dragRingText]);
    }
    computeLayout() {
      const w = this.boardW;
      const h = this.boardH;
      const bgTex = this.textures.get("engine_board").getSourceImage();
      const scaleBg = Math.max(w / bgTex.width, h / bgTex.height);
      this.bgImage.setPosition(w / 2, h / 2).setScale(scaleBg);
      const compact = w < 900 || h < 500;
      const topSafe = compact ? 72 : 112;
      const bottomSafe = compact ? 68 : 82;
      const usableH = Math.max(180, h - topSafe - bottomSafe);
      const centerY = topSafe + usableH * 0.46;
      this.hubPos = { x: w * 0.5, y: centerY };
      this.emitterPos = { x: Math.max(76, w * 0.125), y: centerY };
      this.corePos = { x: Math.min(w - 76, w * 0.875), y: centerY };
      const rx = Math.min(w * 0.23, compact ? 185 : 265);
      const ry = Math.min(usableH * 0.34, compact ? 76 : 148);
      this.gearSlots = compact ? [
        { x: this.hubPos.x - rx * 0.92, y: this.hubPos.y - ry * 0.52 },
        { x: this.hubPos.x, y: this.hubPos.y - ry * 0.72 },
        { x: this.hubPos.x + rx * 0.92, y: this.hubPos.y - ry * 0.52 },
        { x: this.hubPos.x - rx * 0.54, y: this.hubPos.y + ry * 0.58 },
        { x: this.hubPos.x + rx * 0.54, y: this.hubPos.y + ry * 0.58 }
      ] : [
        { x: this.hubPos.x - rx * 0.88, y: this.hubPos.y - ry * 0.72 },
        { x: this.hubPos.x, y: this.hubPos.y - ry * 1.04 },
        { x: this.hubPos.x + rx * 0.88, y: this.hubPos.y - ry * 0.72 },
        { x: this.hubPos.x - rx * 0.54, y: this.hubPos.y + ry * 0.78 },
        { x: this.hubPos.x + rx * 0.54, y: this.hubPos.y + ry * 0.78 }
      ];
      const gearSize = compact ? Math.min(58, usableH * 0.24) : Math.min(112, usableH * 0.27);
      const gearScale = gearSize / 256;
      for (const node of this.gearNodes.values()) {
        const slot = this.gearSlots[node.slotIndex];
        node.baseScale = gearScale;
        node.container.setPosition(slot.x, slot.y);
        node.sprite.setScale(gearScale);
        node.halo.setRadius(gearSize * 0.52);
        const plateY = gearSize * 0.52 + (compact ? 4 : 8);
        const plateW = compact ? 104 : 138;
        const plateH = compact ? 27 : 36;
        node.labelPlate.clear();
        node.labelPlate.fillStyle(725792, 0.92);
        node.labelPlate.lineStyle(1.5, RULE_BY_ID[node.rule].colorInt, 0.75);
        node.labelPlate.fillRoundedRect(-plateW / 2, plateY, plateW, plateH, 7);
        node.labelPlate.strokeRoundedRect(-plateW / 2, plateY, plateW, plateH, 7);
        node.nameText.setPosition(0, plateY + (compact ? 8 : 11)).setFontSize(compact ? "10px" : "13px");
        node.formulaText.setPosition(0, plateY + (compact ? 19 : 26)).setFontSize(compact ? "9px" : "11px");
      }
      this.emitterContainer.setPosition(this.emitterPos.x, this.emitterPos.y);
      this.emitterContainer.setScale(compact ? 0.74 : 1);
      this.coreContainer.setPosition(this.corePos.x, this.corePos.y);
      const coreScale = (compact ? 74 : 118) / 256;
      this.coreSprite.setScale(coreScale);
      this.coreContainer.setScale(compact ? 0.78 : 1);
      const sockRadius = compact ? 18 : 26;
      const sockY = compact ? Math.min(h - bottomSafe - 24, centerY + ry * 0.96) : Math.min(h - bottomSafe - 24, centerY + ry * 0.95);
      const sockXs = [this.emitterPos.x - (compact ? 20 : 16), this.emitterPos.x + (compact ? 32 : 52), this.corePos.x];
      this.customSockets.forEach((sock, i) => {
        sock.x = i < 2 ? Math.max(36, sockXs[i]) : Math.min(w - 50, sockXs[i]);
        sock.y = sockY;
        sock.ring.setRadius(sockRadius).setPosition(sock.x, sock.y);
        sock.gearSprite.setDisplaySize(sockRadius * 2.05, sockRadius * 2.05).setPosition(sock.x, sock.y);
        sock.label.setPosition(sock.x, sock.y + sockRadius + 9).setFontSize(compact ? "9px" : "11px");
      });
      this.refreshCustomSockets();
    }
    refreshCustomSockets() {
      this.customSockets.forEach((sock, i) => {
        const partId = this.installedParts[i];
        if (partId) {
          const part = CUSTOM_GEAR_PARTS.find((p) => p.id === partId);
          sock.gearSprite.setVisible(true);
          sock.ring.setStrokeStyle(2, part?.colorInt ?? 3732223, 0.95);
          sock.label.setText(part?.bonusTag ?? "CUSTOM").setColor(part?.colorHex ?? "#38f2ff");
        } else {
          sock.gearSprite.setVisible(false);
          const ready = this.unlockedParts.length > this.installedParts.length;
          sock.ring.setStrokeStyle(2, ready ? 3470746 : 13013821, ready ? 0.95 : 0.45);
          sock.label.setText(ready ? "+ INSTALL" : `BAY ${i + 1}`).setColor(ready ? "#34f59a" : "#7c92ad");
        }
      });
    }
    startGame() {
      this.soundBank.unlockAndStartBgm();
      this.soundBank.play("surge_chime", { volume: 0.6 });
      this.screen = "playing";
      this.score = 0;
      this.solved = 0;
      this.streak = 0;
      this.surgeCharge = 0;
      this.surgeActive = false;
      this.surgeRemainingEqs = 0;
      this.sparks = 3;
      this.overloads = 0;
      this.loadNextEquation(0);
      this.emitState();
    }
    hasPart(partId) {
      return this.installedParts.includes(partId);
    }
    loadNextEquation(index) {
      this.currentEq = generateEquation(index);
      this.currentExpr = this.currentEq.initial;
      const baseTimer = this.surgeActive ? 16 : 24;
      this.rhythmDuration = baseTimer + (this.hasPart("chrono_flywheel") ? 6 : 0);
      this.rhythmRemaining = this.rhythmDuration;
      this.isTransitioningEq = false;
      this.sparkBeamRule = null;
      this.sparkBeamTimer = 0;
      this.clearSparkHighlights();
      this.emitterExprText.setText(formatExpr(this.currentExpr));
      this.coreTargetText.setText(this.currentEq.targetText);
      this.emitState();
    }
    applyRule(rule) {
      if (this.screen !== "playing" || this.isTransitioningEq) return;
      this.soundBank.unlockAndStartBgm();
      const gear = this.gearNodes.get(rule);
      if (!gear) return;
      const result = applyRuleToExpr(this.currentExpr, rule);
      const gx = gear.container.x;
      const gy = gear.container.y;
      if (result.valid && result.nextExpr) {
        gear.boostSpin = 7.5;
        this.sparkBeamRule = null;
        this.clearSparkHighlights();
        this.pulses.push({
          fromX: this.emitterPos.x,
          fromY: this.emitterPos.y,
          toX: gx,
          toY: gy,
          t: 0,
          speed: 3.8,
          color: RULE_BY_ID[rule].colorInt
        });
        this.spawnSparks(gx, gy, RULE_BY_ID[rule].colorInt, 18, false);
        this.spawnFloatingText(gx, gy - 44, result.stepMath ?? formatExpr(result.nextExpr), RULE_BY_ID[rule].colorHex);
        this.currentExpr = result.nextExpr;
        this.emitterExprText.setText(formatExpr(this.currentExpr));
        const isSolved = exprEquals(this.currentExpr, this.currentEq.target);
        if (isSolved) {
          this.handleEquationSolved(gx, gy, rule);
        } else {
          this.soundBank.play("rule_success", { rate: this.surgeActive ? 1.12 : 1 });
          this.score += this.surgeActive ? 40 : 20;
          this.emitState();
        }
      } else {
        this.handleOverload(gear, result);
      }
    }
    handleEquationSolved(fromX, fromY, rule) {
      this.isTransitioningEq = true;
      this.soundBank.play("equation_solve", { rate: this.surgeActive ? 1.1 : 1 });
      this.pulses.push({
        fromX,
        fromY,
        toX: this.corePos.x,
        toY: this.corePos.y,
        t: 0,
        speed: 2.8,
        color: 3470746
      });
      this.corePulse = 1;
      this.spawnSparks(this.corePos.x, this.corePos.y, 3470746, 28, false);
      const rhythmBonus = Math.round(this.rhythmRemaining / Math.max(1, this.rhythmDuration) * 60);
      const tierBonus = this.currentEq.tier * 35;
      let gained = (100 + tierBonus + rhythmBonus) * (this.surgeActive ? 2 : 1);
      if (this.hasPart("overclock_cap")) {
        gained = Math.round(gained * 1.25);
      }
      this.score += gained;
      this.solved += 1;
      this.streak += 1;
      this.spawnFloatingText(this.corePos.x, this.corePos.y - 54, `+${gained} STABILIZED!`, "#34f59a");
      if (this.surgeActive) {
        this.surgeRemainingEqs -= 1;
        if (this.surgeRemainingEqs <= 0) {
          this.surgeActive = false;
          this.surgeCharge = 0;
        }
      } else {
        this.surgeCharge += 1;
        if (this.surgeCharge >= 3) {
          this.triggerEnergySurge();
        }
      }
      this.emitState();
      this.time.delayedCall(680, () => {
        if (this.screen === "playing") {
          this.loadNextEquation(this.solved);
        }
      });
    }
    triggerEnergySurge() {
      this.surgeActive = true;
      this.surgeRemainingEqs = 3 + (this.hasPart("harmonic_resonator") ? 1 : 0);
      this.sparks += 1 + (this.hasPart("quantum_coil") ? 1 : 0);
      this.soundBank.play("surge_chime", { volume: 0.85 });
      const nextLocked = CUSTOM_GEAR_PARTS.find((p) => !this.unlockedParts.includes(p.id));
      let unlockMsg = "Clockwork rhythm accelerated \xB7 2\xD7 Score Multiplier active!";
      if (nextLocked) {
        this.unlockedParts.push(nextLocked.id);
        unlockMsg = `Unlocked "${nextLocked.name}" (${nextLocked.bonusTag})! Open Engine Bay to install.`;
        this.bus.emit("scene:saveParts", {
          unlockedParts: [...this.unlockedParts],
          installedParts: [...this.installedParts]
        });
      }
      this.refreshCustomSockets();
      this.bus.emit("scene:banner", {
        kind: "surge",
        title: "\u26A1 ENERGY SURGE ENGAGED!",
        body: unlockMsg,
        ttlMs: 5200
      });
    }
    handleOverload(gear, result) {
      this.overloads += 1;
      this.streak = 0;
      if (!this.surgeActive) {
        this.surgeCharge = Math.max(0, this.surgeCharge - 1);
      }
      this.soundBank.play("overload_steam", { volume: 0.85 });
      this.cameras.main.shake(220, 8e-3);
      gear.sprite.setTint(16726832).setTintMode(import_phaser.default.TintModes.FILL);
      this.time.delayedCall(340, () => {
        if (gear.sprite.scene) {
          gear.sprite.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
        }
      });
      this.spawnSparks(gear.container.x, gear.container.y, 14477301, 22, true);
      this.spawnSparks(gear.container.x, gear.container.y, 16734774, 12, false);
      this.bus.emit("scene:banner", {
        kind: "overload",
        title: result.overloadTitle ?? "GEAR OVERLOAD!",
        body: result.overloadReason ?? "Rule mismatch!",
        math: `Expanded Form: ${result.expandedCorrection ?? ""}`,
        ttlMs: 6500
      });
      if (!this.hasPart("pressure_damper")) {
        this.shuffleNearbyGears(gear.rule);
      } else {
        this.spawnFloatingText(gear.container.x, gear.container.y - 44, "DAMPER ABSORBED SHUFFLE", "#34f59a");
      }
      this.emitState();
    }
    shuffleNearbyGears(overloadedRule) {
      const allNodes = Array.from(this.gearNodes.values());
      const others = allNodes.filter((n) => n.rule !== overloadedRule);
      const a = others[Math.floor(Math.random() * others.length)];
      const target = this.gearNodes.get(overloadedRule);
      if (!a || !target) return;
      const tmpSlot = target.slotIndex;
      target.slotIndex = a.slotIndex;
      a.slotIndex = tmpSlot;
      for (const n of [target, a]) {
        const dest = this.gearSlots[n.slotIndex];
        this.tweens.add({
          targets: n.container,
          x: dest.x,
          y: dest.y,
          duration: 420,
          ease: "Back.easeOut"
        });
      }
    }
    useExpandedClue() {
      if (this.screen !== "playing") return;
      this.soundBank.play("ui_click");
      const clue = buildExpandedClue(this.currentExpr);
      this.bus.emit("scene:banner", {
        kind: "clue",
        title: "EXPANDED MULTIPLICATION CLUE:",
        body: "Break powers into repeated factors to see the rule:",
        math: clue,
        ttlMs: 7e3
      });
    }
    useBlueprintHint() {
      if (this.screen !== "playing") return;
      this.soundBank.play("ui_click", { rate: 0.9 });
      const valid = getValidRules(this.currentExpr);
      const rec = valid[0];
      if (!rec) return;
      this.score = Math.max(0, this.score - 25);
      const spec = RULE_BY_ID[rec];
      this.bus.emit("scene:banner", {
        kind: "hint",
        title: `BLUEPRINT HINT (-25 pts): Use ${spec.name} GEAR`,
        body: `${spec.lawName} applies to the active stream.`,
        math: `${spec.formula}`,
        ttlMs: 5500
      });
      this.emitState();
    }
    useQuantumSpark() {
      if (this.screen !== "playing" || this.sparks <= 0) return;
      const valid = getValidRules(this.currentExpr);
      const rec = valid[0];
      if (!rec) return;
      this.sparks -= 1;
      this.soundBank.play("spark_zap", { volume: 0.85 });
      this.clearSparkHighlights();
      const gear = this.gearNodes.get(rec);
      if (gear) {
        gear.sparkHighlighted = true;
        this.sparkBeamRule = rec;
        this.sparkBeamTimer = 4.5;
        this.spawnSparks(gear.container.x, gear.container.y, 3732223, 16, false);
      }
      this.emitState();
    }
    toggleCustomPart(partId) {
      if (!this.unlockedParts.includes(partId)) return;
      const idx = this.installedParts.indexOf(partId);
      if (idx >= 0) {
        this.installedParts.splice(idx, 1);
        this.soundBank.play("ui_click", { rate: 0.85 });
      } else if (this.installedParts.length < 3) {
        this.installedParts.push(partId);
        this.soundBank.play("gear_install", { volume: 0.85 });
      }
      this.refreshCustomSockets();
      this.bus.emit("scene:saveParts", {
        unlockedParts: [...this.unlockedParts],
        installedParts: [...this.installedParts]
      });
      this.emitState();
    }
    clearSparkHighlights() {
      for (const node of this.gearNodes.values()) {
        node.sparkHighlighted = false;
      }
    }
    findGearAtPoint(x, y) {
      for (const node of this.gearNodes.values()) {
        const dx = x - node.container.x;
        const dy = y - node.container.y;
        if (dx * dx + dy * dy <= 66 * 66) {
          return node.rule;
        }
      }
      return null;
    }
    updateHoverFromPoint(x, y) {
      for (const node of this.gearNodes.values()) {
        const dx = x - node.container.x;
        const dy = y - node.container.y;
        node.isHovered = dx * dx + dy * dy <= 66 * 66;
      }
    }
    spawnSparks(x, y, color, count, isSteam) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = isSteam ? 45 + Math.random() * 90 : 75 + Math.random() * 170;
        this.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0,
          maxLife: isSteam ? 0.55 + Math.random() * 0.35 : 0.35 + Math.random() * 0.3,
          radius: isSteam ? 6 + Math.random() * 10 : 2 + Math.random() * 3,
          color,
          isSteam
        });
      }
    }
    spawnFloatingText(x, y, text, colorHex) {
      const label = this.add.text(x, y, text, {
        fontFamily: "Space Mono, monospace",
        fontSize: "14px",
        fontStyle: "bold",
        color: colorHex,
        stroke: "#070d16",
        strokeThickness: 4
      }).setOrigin(0.5).setDepth(24);
      this.tweens.add({
        targets: label,
        y: y - 42,
        alpha: 0,
        duration: 1350,
        ease: "Cubic.easeOut",
        onComplete: () => label.destroy()
      });
    }
    stepSimulation(dtSec) {
      if (this.isPaused) return;
      this.ambientTime += dtSec;
      if (this.screen === "playing" && !this.isTransitioningEq) {
        this.rhythmRemaining = Math.max(0, this.rhythmRemaining - dtSec);
      }
      const surgeSpeed = this.surgeActive ? 2.15 : 1;
      for (const node of this.gearNodes.values()) {
        node.boostSpin = Math.max(0, node.boostSpin - dtSec * 8);
        const hoverBoost = node.isHovered ? 1.8 : 1;
        node.sprite.rotation += (node.spinSpeed * surgeSpeed * hoverBoost + Math.sign(node.spinSpeed) * node.boostSpin) * dtSec;
        const targetScale = node.baseScale * (node.isHovered || node.sparkHighlighted ? 1.09 : 1);
        node.sprite.setScale(import_phaser.default.Math.Linear(node.sprite.scaleX, targetScale, Math.min(1, dtSec * 12)));
        const haloAlpha = node.sparkHighlighted ? 0.45 + 0.3 * Math.sin(this.ambientTime * 12) : node.isHovered ? 0.28 : 0.1;
        node.halo.setFillStyle(RULE_BY_ID[node.rule].colorInt, haloAlpha);
      }
      this.coreSprite.rotation += (this.surgeActive ? 1.15 : 0.45) * dtSec;
      this.corePulse = Math.max(0, this.corePulse - dtSec * 2.2);
      this.customSockets.forEach((sock, i) => {
        if (sock.gearSprite.visible) {
          sock.gearSprite.rotation += (i % 2 === 0 ? 1 : -1) * (this.surgeActive ? 1.8 : 0.8) * dtSec;
        }
      });
      if (this.sparkBeamTimer > 0) {
        this.sparkBeamTimer = Math.max(0, this.sparkBeamTimer - dtSec);
        if (this.sparkBeamTimer === 0) {
          this.sparkBeamRule = null;
          this.clearSparkHighlights();
        }
      }
      for (let i = this.pulses.length - 1; i >= 0; i--) {
        const p = this.pulses[i];
        p.t += p.speed * dtSec;
        if (p.t >= 1) {
          this.pulses.splice(i, 1);
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life += dtSec;
        pt.x += pt.vx * dtSec;
        pt.y += pt.vy * dtSec;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        if (pt.life >= pt.maxLife) {
          this.particles.splice(i, 1);
        }
      }
      this.drawDynamicConduits();
      this.drawEmitterRing();
      this.drawFxLayer();
    }
    update(_time, delta) {
      const dt = Math.min(0.05, delta / 1e3);
      this.stepSimulation(dt);
      if (this.screen === "playing") {
        this.emitState();
      }
    }
    drawDynamicConduits() {
      const g = this.conduitGfx;
      g.clear();
      const pipeColor = this.surgeActive ? 16756276 : 2511469;
      const glowColor = this.surgeActive ? 3732223 : 3732223;
      const glowAlpha = this.surgeActive ? 0.55 + 0.25 * Math.sin(this.ambientTime * 6) : 0.22;
      g.lineStyle(8, 1055788, 0.95);
      g.lineBetween(this.emitterPos.x, this.emitterPos.y, this.corePos.x, this.corePos.y);
      g.lineStyle(3, pipeColor, 0.85);
      g.lineBetween(this.emitterPos.x, this.emitterPos.y, this.corePos.x, this.corePos.y);
      for (const node of this.gearNodes.values()) {
        const gx = node.container.x;
        const gy = node.container.y;
        const spec = RULE_BY_ID[node.rule];
        g.lineStyle(6, 923686, 0.9);
        g.lineBetween(this.hubPos.x, this.hubPos.y, gx, gy);
        g.lineStyle(2, spec.colorInt, node.isHovered || node.sparkHighlighted ? 0.9 : 0.35);
        g.lineBetween(this.hubPos.x, this.hubPos.y, gx, gy);
      }
      g.fillStyle(1253426, 1);
      g.fillCircle(this.hubPos.x, this.hubPos.y, 20);
      g.lineStyle(3, this.surgeActive ? 16756276 : 13013821, 0.95);
      g.strokeCircle(this.hubPos.x, this.hubPos.y, 20);
      g.fillStyle(glowColor, 0.45 + 0.3 * Math.sin(this.ambientTime * 4));
      g.fillCircle(this.hubPos.x, this.hubPos.y, 8);
      const flowSpeed = this.surgeActive ? 0.55 : 0.25;
      for (let i = 0; i < 4; i++) {
        const phase = (this.ambientTime * flowSpeed + i * 0.25) % 1;
        const px = import_phaser.default.Math.Linear(this.emitterPos.x, this.corePos.x, phase);
        const py = this.emitterPos.y;
        g.fillStyle(glowColor, glowAlpha);
        g.fillCircle(px, py, this.surgeActive ? 5 : 3.5);
      }
      this.surgeBorderGfx.clear();
      if (this.surgeActive) {
        const a = 0.35 + 0.25 * Math.sin(this.ambientTime * 7);
        this.surgeBorderGfx.lineStyle(6, 3732223, a);
        this.surgeBorderGfx.strokeRect(8, 8, this.boardW - 16, this.boardH - 16);
        this.surgeBorderGfx.lineStyle(2, 16756276, a + 0.2);
        this.surgeBorderGfx.strokeRect(14, 14, this.boardW - 28, this.boardH - 28);
      }
    }
    drawEmitterRing() {
      const g = this.emitterRingGfx;
      g.clear();
      const pulse = 1 + 0.06 * Math.sin(this.ambientTime * 5);
      g.fillStyle(726566, 0.92);
      g.fillCircle(0, 0, 48);
      g.lineStyle(3, 13013821, 0.9);
      g.strokeCircle(0, 0, 50);
      g.lineStyle(2.5, this.surgeActive ? 16756276 : 3732223, 0.85);
      g.strokeCircle(0, 0, 42 * pulse);
    }
    drawFxLayer() {
      const g = this.fxGfx;
      g.clear();
      if (this.sparkBeamRule) {
        const target = this.gearNodes.get(this.sparkBeamRule);
        if (target) {
          const x1 = this.emitterPos.x;
          const y1 = this.emitterPos.y;
          const x2 = target.container.x;
          const y2 = target.container.y;
          g.lineStyle(3, 3732223, 0.9);
          g.beginPath();
          g.moveTo(x1, y1);
          const segs = 7;
          for (let i = 1; i < segs; i++) {
            const t = i / segs;
            const jitter = Math.sin(this.ambientTime * 35 + i * 3.1) * 14;
            g.lineTo(import_phaser.default.Math.Linear(x1, x2, t), import_phaser.default.Math.Linear(y1, y2, t) + jitter);
          }
          g.lineTo(x2, y2);
          g.strokePath();
        }
      }
      for (const p of this.pulses) {
        const px = import_phaser.default.Math.Linear(p.fromX, p.toX, p.t);
        const py = import_phaser.default.Math.Linear(p.fromY, p.toY, p.t);
        g.fillStyle(p.color, 0.35);
        g.fillCircle(px, py, 18);
        g.fillStyle(16777215, 0.95);
        g.fillCircle(px, py, 7);
      }
      for (const pt of this.particles) {
        const ratio = 1 - pt.life / pt.maxLife;
        if (pt.isSteam) {
          g.fillStyle(pt.color, ratio * 0.45);
          g.fillCircle(pt.x, pt.y, pt.radius * (1.8 - ratio * 0.8));
        } else {
          g.fillStyle(pt.color, ratio);
          g.fillCircle(pt.x, pt.y, pt.radius * ratio);
        }
      }
    }
    setPaused(paused) {
      this.isPaused = paused;
    }
    getSnapshot() {
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        solved: this.solved,
        streak: this.streak,
        tier: this.currentEq?.tier ?? 1,
        surgeCharge: this.surgeCharge,
        surgeActive: this.surgeActive,
        surgeMultiplier: this.surgeActive ? 2 : 1,
        sparks: this.sparks,
        rhythmRemaining: Number(this.rhythmRemaining.toFixed(2)),
        rhythmDuration: this.rhythmDuration,
        currentExpr: this.currentExpr ? formatExpr(this.currentExpr) : "",
        targetExpr: this.currentEq?.targetText ?? "",
        validRules: this.currentExpr ? getValidRules(this.currentExpr) : [],
        unlockedParts: [...this.unlockedParts],
        installedParts: [...this.installedParts],
        muted: this.soundBank?.isMuted() ?? false,
        player: {
          x: Math.round(this.emitterPos.x),
          y: Math.round(this.emitterPos.y),
          overloads: this.overloads
        }
      };
    }
    emitState() {
      this.bus.emit("state:update", this.getSnapshot());
    }
  };

  // src/ui/hudController.ts
  var HudController = class {
    bus;
    hudLayer = document.getElementById("hud-layer");
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    hudScore = document.getElementById("hud-score");
    hudSolved = document.getElementById("hud-solved");
    hudSurgeBadge = document.getElementById("hud-surge-badge");
    surgePips = [
      document.getElementById("surge-pip-0"),
      document.getElementById("surge-pip-1"),
      document.getElementById("surge-pip-2")
    ];
    hudTier = document.getElementById("hud-tier");
    hudExpr = document.getElementById("hud-expr");
    hudTarget = document.getElementById("hud-target");
    hudRhythmBar = document.getElementById("hud-rhythm-bar");
    hudBanners = document.getElementById("hud-banners");
    hudSparks = document.getElementById("hud-sparks");
    hudPartsBadge = document.getElementById("hud-parts-badge");
    btnMute = document.getElementById("btn-mute");
    btnHelp = document.getElementById("btn-help");
    btnClue = document.getElementById("btn-clue");
    btnHint = document.getElementById("btn-hint");
    btnSpark = document.getElementById("btn-spark");
    btnBay = document.getElementById("btn-bay");
    controlHint = document.getElementById("control-hint");
    bayModal = document.getElementById("bay-modal");
    bayGrid = document.getElementById("bay-grid");
    btnBayClose = document.getElementById("btn-bay-close");
    helpModal = document.getElementById("help-modal");
    btnHelpClose = document.getElementById("btn-help-close");
    latestState = null;
    bannerTimer = null;
    constructor(bus) {
      this.bus = bus;
      this.updateDeviceHint();
      this.bindEvents();
    }
    updateDeviceHint() {
      const coarse = window.matchMedia?.("(pointer: coarse)").matches;
      this.controlHint.textContent = coarse ? "Tap a gear or drag the glowing ring onto it" : "Click a gear or drag the glowing ring \xB7 Keys 1\u20135";
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        if (this.btnStart.disabled) return;
        this.bus.emit("ui:start");
      });
      this.btnMute.addEventListener("click", () => this.bus.emit("ui:mute"));
      this.btnHelp.addEventListener("click", () => {
        this.bus.emit("ui:click");
        this.helpModal.classList.remove("hidden");
      });
      this.btnHelpClose.addEventListener("click", () => {
        this.bus.emit("ui:click");
        this.helpModal.classList.add("hidden");
      });
      this.btnClue.addEventListener("click", () => this.bus.emit("ui:clue"));
      this.btnHint.addEventListener("click", () => this.bus.emit("ui:hint"));
      this.btnSpark.addEventListener("click", () => this.bus.emit("ui:spark"));
      this.btnBay.addEventListener("click", () => {
        this.bus.emit("ui:click");
        this.renderBayModal();
        this.bayModal.classList.remove("hidden");
      });
      this.btnBayClose.addEventListener("click", () => {
        this.bus.emit("ui:click");
        this.bayModal.classList.add("hidden");
      });
      window.addEventListener("keydown", (e) => {
        if (!this.latestState) return;
        if (this.latestState.screen === "title") {
          if ((e.key === "Enter" || e.key === " ") && !this.btnStart.disabled) {
            e.preventDefault();
            this.bus.emit("ui:start");
          }
          return;
        }
        if (e.key === "Escape") {
          this.bayModal.classList.add("hidden");
          this.helpModal.classList.add("hidden");
          return;
        }
        if (!this.bayModal.classList.contains("hidden") || !this.helpModal.classList.contains("hidden")) {
          return;
        }
        if (e.key >= "1" && e.key <= "5") {
          const rules = ["merger", "splitter", "power", "inverter", "zero"];
          this.bus.emit("ui:rule", rules[Number(e.key) - 1]);
        } else if (e.key.toLowerCase() === "q") {
          this.bus.emit("ui:clue");
        } else if (e.key.toLowerCase() === "w") {
          this.bus.emit("ui:hint");
        } else if (e.key.toLowerCase() === "e") {
          this.bus.emit("ui:spark");
        } else if (e.key.toLowerCase() === "b") {
          this.bus.emit("ui:click");
          this.renderBayModal();
          this.bayModal.classList.remove("hidden");
        } else if (e.key.toLowerCase() === "m") {
          this.bus.emit("ui:mute");
        }
      });
    }
    setReady() {
      this.btnStart.disabled = false;
      this.btnStart.textContent = "ENGAGE ENGINE";
    }
    syncState(state) {
      this.latestState = state;
      if (state.screen === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.hudLayer.classList.add("hud-hidden");
      } else {
        this.titleOverlay.classList.add("hidden");
        this.hudLayer.classList.remove("hud-hidden");
      }
      this.hudScore.textContent = String(state.score);
      this.hudSolved.textContent = String(state.solved);
      this.hudTier.textContent = state.surgeActive ? `TIER ${state.tier} \xB7 SURGE ${state.surgeMultiplier}\xD7` : `TIER ${state.tier} CIRCUIT`;
      this.hudExpr.textContent = state.currentExpr;
      this.hudTarget.textContent = state.targetExpr;
      const ratio = state.rhythmDuration > 0 ? Math.max(0, Math.min(1, state.rhythmRemaining / state.rhythmDuration)) : 0;
      this.hudRhythmBar.style.width = `${(ratio * 100).toFixed(1)}%`;
      if (state.surgeActive) {
        this.hudSurgeBadge.textContent = `SURGE ${state.surgeMultiplier}\xD7`;
        this.hudSurgeBadge.classList.add("active");
      } else {
        this.hudSurgeBadge.textContent = `${state.surgeCharge}/3`;
        this.hudSurgeBadge.classList.remove("active");
      }
      this.surgePips.forEach((pip, idx) => {
        if (state.surgeActive || idx < state.surgeCharge) {
          pip.classList.add("filled");
        } else {
          pip.classList.remove("filled");
        }
      });
      this.hudSparks.textContent = String(state.sparks);
      this.btnSpark.disabled = state.sparks <= 0;
      this.hudPartsBadge.textContent = `${state.installedParts.length}/3`;
      const hasUninstalledUnlock = state.unlockedParts.length > state.installedParts.length && state.installedParts.length < 3;
      this.btnBay.classList.toggle("has-unlock", hasUninstalledUnlock);
      this.btnMute.textContent = state.muted ? "AUDIO: OFF" : "AUDIO: ON";
      if (!this.bayModal.classList.contains("hidden")) {
        this.renderBayModal();
      }
    }
    showBanner(spec) {
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
        this.bannerTimer = null;
      }
      this.hudBanners.innerHTML = "";
      const card = document.createElement("div");
      card.className = `banner-card ${spec.kind}`;
      const textWrap = document.createElement("div");
      const titleEl = document.createElement("strong");
      titleEl.textContent = `${spec.title} `;
      textWrap.appendChild(titleEl);
      const bodyEl = document.createElement("span");
      bodyEl.textContent = spec.body;
      textWrap.appendChild(bodyEl);
      if (spec.math) {
        const br = document.createElement("br");
        const mathEl = document.createElement("span");
        mathEl.className = "banner-math";
        mathEl.textContent = spec.math;
        textWrap.appendChild(br);
        textWrap.appendChild(mathEl);
      }
      const closeBtn = document.createElement("button");
      closeBtn.className = "banner-close";
      closeBtn.textContent = "\xD7";
      closeBtn.setAttribute("aria-label", "Close");
      closeBtn.addEventListener("click", () => {
        this.clearBanner();
      });
      card.appendChild(textWrap);
      card.appendChild(closeBtn);
      this.hudBanners.appendChild(card);
      if (spec.ttlMs && spec.ttlMs > 0) {
        this.bannerTimer = window.setTimeout(() => {
          this.clearBanner();
        }, spec.ttlMs);
      }
    }
    clearBanner() {
      if (this.bannerTimer !== null) {
        window.clearTimeout(this.bannerTimer);
        this.bannerTimer = null;
      }
      this.hudBanners.innerHTML = "";
    }
    renderBayModal() {
      const state = this.latestState;
      if (!state) return;
      this.bayGrid.innerHTML = "";
      for (const part of CUSTOM_GEAR_PARTS) {
        const unlocked = state.unlockedParts.includes(part.id);
        const installed = state.installedParts.includes(part.id);
        const card = document.createElement("div");
        card.className = `part-card${unlocked ? " unlocked" : ""}${installed ? " installed" : ""}`;
        const head = document.createElement("div");
        const h4 = document.createElement("h4");
        h4.textContent = `${part.name} \xB7 ${part.bonusTag}`;
        const p = document.createElement("p");
        p.textContent = part.effect;
        head.appendChild(h4);
        head.appendChild(p);
        const btn = document.createElement("button");
        btn.className = `part-action${installed ? " installed" : unlocked ? " install" : ""}`;
        if (!unlocked) {
          btn.textContent = "Locked (Trigger Energy Surge)";
          btn.disabled = true;
        } else if (installed) {
          btn.textContent = "Installed \xB7 Click to Remove";
          btn.addEventListener("click", () => this.bus.emit("ui:togglePart", part.id));
        } else if (state.installedParts.length >= 3) {
          btn.textContent = "Sockets Full (Remove 1 First)";
          btn.disabled = true;
        } else {
          btn.textContent = "Install into Engine Socket";
          btn.addEventListener("click", () => this.bus.emit("ui:togglePart", part.id));
        }
        card.appendChild(head);
        card.appendChild(btn);
        this.bayGrid.appendChild(card);
      }
    }
  };

  // src/main.ts
  var STORAGE_KEY = "quantum_exponent_engine_parts_v1";
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const bus = new eventemitter3_default();
    const soundBank = new SoundBank();
    const hud = new HudController(bus);
    const saved = await loadState(STORAGE_KEY, {
      unlockedParts: [],
      installedParts: []
    });
    void soundBank.preload();
    const engineScene = new EngineScene();
    engineScene.configure(bus, soundBank, saved);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#0b111b",
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: "100%",
        height: "100%"
      },
      scene: [engineScene]
    });
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    bus.on("scene:ready", () => {
      hud.setReady();
      hud.syncState(engineScene.getSnapshot());
    });
    bus.on("state:update", (snap) => {
      hud.syncState(snap);
      if (window.game) {
        window.game.state = snap;
      }
    });
    bus.on("scene:banner", (spec) => {
      hud.showBanner(spec);
    });
    bus.on("scene:openBay", () => {
      document.getElementById("btn-bay")?.click();
    });
    bus.on("scene:saveParts", (parts) => {
      void saveState(STORAGE_KEY, parts);
    });
    bus.on("ui:start", () => {
      engineScene.startGame();
    });
    bus.on("ui:rule", (rule) => {
      engineScene.applyRule(rule);
    });
    bus.on("ui:clue", () => {
      engineScene.useExpandedClue();
    });
    bus.on("ui:hint", () => {
      engineScene.useBlueprintHint();
    });
    bus.on("ui:spark", () => {
      engineScene.useQuantumSpark();
    });
    bus.on("ui:togglePart", (partId) => {
      engineScene.toggleCustomPart(partId);
    });
    bus.on("ui:mute", () => {
      soundBank.toggleMute();
      hud.syncState(engineScene.getSnapshot());
    });
    bus.on("ui:click", () => {
      soundBank.play("ui_click");
    });
    window.game = {
      state: engineScene.getSnapshot(),
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          engineScene.stepSimulation(dt);
        }
        const snap = engineScene.getSnapshot();
        this.state = snap;
        hud.syncState(snap);
      },
      pause() {
        engineScene.setPaused(true);
      },
      resume() {
        engineScene.setPaused(false);
      },
      applyRule(rule) {
        engineScene.applyRule(rule);
      },
      startGame() {
        engineScene.startGame();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4LmpzIiwgIi4uLy4uL3RtcC9wZi1idWlsZC1waGFzZXItc2hpbS1UdVd2cmEvcGhhc2VyLWdsb2JhbC1zaGltLmNqcyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9tYWluLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0udHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8vc291bmRCYW5rLnRzIiwgIi4uL3NyYy9zY2VuZXMvRW5naW5lU2NlbmUudHMiLCAiLi4vc3JjL2RhdGEvcGFydHMudHMiLCAiLi4vc3JjL21hdGgvZXhwb25lbnRFbmdpbmUudHMiLCAiLi4vc3JjL3VpL2h1ZENvbnRyb2xsZXIudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgU291bmRCYW5rIH0gZnJvbSAnLi9hdWRpby9zb3VuZEJhbmsnO1xuaW1wb3J0IHsgRW5naW5lU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9FbmdpbmVTY2VuZSc7XG5pbXBvcnQgdHlwZSB7IEdhbWVTdGF0ZVNuYXBzaG90LCBSdWxlVHlwZSB9IGZyb20gJy4vdHlwZXMnO1xuaW1wb3J0IHsgdHlwZSBCYW5uZXJTcGVjLCBIdWRDb250cm9sbGVyIH0gZnJvbSAnLi91aS9odWRDb250cm9sbGVyJztcblxuaW50ZXJmYWNlIFNhdmVkRW5naW5lUGFydHMge1xuICB1bmxvY2tlZFBhcnRzOiBzdHJpbmdbXTtcbiAgaW5zdGFsbGVkUGFydHM6IHN0cmluZ1tdO1xufVxuXG5jb25zdCBTVE9SQUdFX0tFWSA9ICdxdWFudHVtX2V4cG9uZW50X2VuZ2luZV9wYXJ0c192MSc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRvY3VtZW50LmZvbnRzPy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIGlnbm9yZSBmb250IGxvYWQgZXJyb3JzXG4gICAgfVxuICB9XG5cbiAgY29uc3QgYnVzID0gbmV3IEV2ZW50RW1pdHRlcigpO1xuICBjb25zdCBzb3VuZEJhbmsgPSBuZXcgU291bmRCYW5rKCk7XG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKGJ1cyk7XG4gIGNvbnN0IHNhdmVkID0gYXdhaXQgbG9hZFN0YXRlPFNhdmVkRW5naW5lUGFydHM+KFNUT1JBR0VfS0VZLCB7XG4gICAgdW5sb2NrZWRQYXJ0czogW10sXG4gICAgaW5zdGFsbGVkUGFydHM6IFtdLFxuICB9KTtcblxuICAvLyBQcmVsb2FkIGF1ZGlvIGluIGJhY2tncm91bmRcbiAgdm9pZCBzb3VuZEJhbmsucHJlbG9hZCgpO1xuXG4gIGNvbnN0IGVuZ2luZVNjZW5lID0gbmV3IEVuZ2luZVNjZW5lKCk7XG4gIGVuZ2luZVNjZW5lLmNvbmZpZ3VyZShidXMsIHNvdW5kQmFuaywgc2F2ZWQpO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtcm9vdCcsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMwYjExMWInLFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogJzEwMCUnLFxuICAgICAgaGVpZ2h0OiAnMTAwJScsXG4gICAgfSxcbiAgICBzY2VuZTogW2VuZ2luZVNjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoJ3JlYWR5JywgKCkgPT4ge1xuICAgIGNvbnN0IGNhbnZhcyA9IGdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuICB9KTtcblxuICAvLyBXaXJlIEhVRCA8LT4gU2NlbmUgZXZlbnRzXG4gIGJ1cy5vbignc2NlbmU6cmVhZHknLCAoKSA9PiB7XG4gICAgaHVkLnNldFJlYWR5KCk7XG4gICAgaHVkLnN5bmNTdGF0ZShlbmdpbmVTY2VuZS5nZXRTbmFwc2hvdCgpKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCdzdGF0ZTp1cGRhdGUnLCAoc25hcDogR2FtZVN0YXRlU25hcHNob3QpID0+IHtcbiAgICBodWQuc3luY1N0YXRlKHNuYXApO1xuICAgIGlmICh3aW5kb3cuZ2FtZSkge1xuICAgICAgd2luZG93LmdhbWUuc3RhdGUgPSBzbmFwO1xuICAgIH1cbiAgfSk7XG5cbiAgYnVzLm9uKCdzY2VuZTpiYW5uZXInLCAoc3BlYzogQmFubmVyU3BlYykgPT4ge1xuICAgIGh1ZC5zaG93QmFubmVyKHNwZWMpO1xuICB9KTtcblxuICBidXMub24oJ3NjZW5lOm9wZW5CYXknLCAoKSA9PiB7XG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1iYXknKT8uY2xpY2soKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCdzY2VuZTpzYXZlUGFydHMnLCAocGFydHM6IFNhdmVkRW5naW5lUGFydHMpID0+IHtcbiAgICB2b2lkIHNhdmVTdGF0ZShTVE9SQUdFX0tFWSwgcGFydHMpO1xuICB9KTtcblxuICBidXMub24oJ3VpOnN0YXJ0JywgKCkgPT4ge1xuICAgIGVuZ2luZVNjZW5lLnN0YXJ0R2FtZSgpO1xuICB9KTtcblxuICBidXMub24oJ3VpOnJ1bGUnLCAocnVsZTogUnVsZVR5cGUpID0+IHtcbiAgICBlbmdpbmVTY2VuZS5hcHBseVJ1bGUocnVsZSk7XG4gIH0pO1xuXG4gIGJ1cy5vbigndWk6Y2x1ZScsICgpID0+IHtcbiAgICBlbmdpbmVTY2VuZS51c2VFeHBhbmRlZENsdWUoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpoaW50JywgKCkgPT4ge1xuICAgIGVuZ2luZVNjZW5lLnVzZUJsdWVwcmludEhpbnQoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTpzcGFyaycsICgpID0+IHtcbiAgICBlbmdpbmVTY2VuZS51c2VRdWFudHVtU3BhcmsoKTtcbiAgfSk7XG5cbiAgYnVzLm9uKCd1aTp0b2dnbGVQYXJ0JywgKHBhcnRJZDogc3RyaW5nKSA9PiB7XG4gICAgZW5naW5lU2NlbmUudG9nZ2xlQ3VzdG9tUGFydChwYXJ0SWQpO1xuICB9KTtcblxuICBidXMub24oJ3VpOm11dGUnLCAoKSA9PiB7XG4gICAgc291bmRCYW5rLnRvZ2dsZU11dGUoKTtcbiAgICBodWQuc3luY1N0YXRlKGVuZ2luZVNjZW5lLmdldFNuYXBzaG90KCkpO1xuICB9KTtcblxuICBidXMub24oJ3VpOmNsaWNrJywgKCkgPT4ge1xuICAgIHNvdW5kQmFuay5wbGF5KCd1aV9jbGljaycpO1xuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nXG4gIHdpbmRvdy5nYW1lID0ge1xuICAgIHN0YXRlOiBlbmdpbmVTY2VuZS5nZXRTbmFwc2hvdCgpLFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAoMSAvIDYwKSkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgZW5naW5lU2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgICAgY29uc3Qgc25hcCA9IGVuZ2luZVNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgICB0aGlzLnN0YXRlID0gc25hcDtcbiAgICAgIGh1ZC5zeW5jU3RhdGUoc25hcCk7XG4gICAgfSxcbiAgICBwYXVzZSgpOiB2b2lkIHtcbiAgICAgIGVuZ2luZVNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpOiB2b2lkIHtcbiAgICAgIGVuZ2luZVNjZW5lLnNldFBhdXNlZChmYWxzZSk7XG4gICAgfSxcbiAgICBhcHBseVJ1bGUocnVsZTogUnVsZVR5cGUpOiB2b2lkIHtcbiAgICAgIGVuZ2luZVNjZW5lLmFwcGx5UnVsZShydWxlKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpOiB2b2lkIHtcbiAgICAgIGVuZ2luZVNjZW5lLnN0YXJ0R2FtZSgpO1xuICAgIH0sXG4gIH07XG59XG5cbnZvaWQgYm9vdHN0cmFwKCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdnZWFyX2NsaW5rJ1xuICB8ICdydWxlX3N1Y2Nlc3MnXG4gIHwgJ2VxdWF0aW9uX3NvbHZlJ1xuICB8ICdvdmVybG9hZF9zdGVhbSdcbiAgfCAnc3VyZ2VfY2hpbWUnXG4gIHwgJ3NwYXJrX3phcCdcbiAgfCAndWlfY2xpY2snXG4gIHwgJ2dlYXJfaW5zdGFsbCc7XG5cbmV4cG9ydCBjbGFzcyBTb3VuZEJhbmsge1xuICBwcml2YXRlIHJlYWRvbmx5IGF1ZGlvOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMuYXVkaW8gPSBjcmVhdGVBdWRpbyh7XG4gICAgICBiZ21Wb2x1bWU6IDAuMzYsXG4gICAgICBzZnhWb2x1bWU6IDAuNzIsXG4gICAgICBtdXRlU3RvcmFnZUtleTogJ3F1YW50dW1fZXhwb25lbnRfZW5naW5lX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBwdWJsaWMgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgIGJnbTogJ2Fzc2V0cy9hdWRpby9iZ21fY2xvY2t3b3JrLm1wMycsXG4gICAgICBnZWFyX2NsaW5rOiAnYXNzZXRzL2F1ZGlvL3NmeF9nZWFyX2NsaW5rLndhdicsXG4gICAgICBydWxlX3N1Y2Nlc3M6ICdhc3NldHMvYXVkaW8vc2Z4X3J1bGVfc3VjY2Vzcy53YXYnLFxuICAgICAgZXF1YXRpb25fc29sdmU6ICdhc3NldHMvYXVkaW8vc2Z4X2VxdWF0aW9uX3NvbHZlLndhdicsXG4gICAgICBvdmVybG9hZF9zdGVhbTogJ2Fzc2V0cy9hdWRpby9zZnhfb3ZlcmxvYWRfc3RlYW0ud2F2JyxcbiAgICAgIHN1cmdlX2NoaW1lOiAnYXNzZXRzL2F1ZGlvL3NmeF9zdXJnZV9jaGltZS53YXYnLFxuICAgICAgc3BhcmtfemFwOiAnYXNzZXRzL2F1ZGlvL3NmeF9zcGFya196YXAud2F2JyxcbiAgICAgIHVpX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF91aV9jbGljay53YXYnLFxuICAgICAgZ2Vhcl9pbnN0YWxsOiAnYXNzZXRzL2F1ZGlvL3NmeF9nZWFyX2luc3RhbGwud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA0NTAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeChrZXksIG9wdHMpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbmV4dCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBuZXh0O1xuICB9XG5cbiAgcHVibGljIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB0eXBlIHsgU291bmRCYW5rIH0gZnJvbSAnLi4vYXVkaW8vc291bmRCYW5rJztcbmltcG9ydCB7IENVU1RPTV9HRUFSX1BBUlRTLCBSVUxFX0JZX0lELCBSVUxFX0dFQVJTIH0gZnJvbSAnLi4vZGF0YS9wYXJ0cyc7XG5pbXBvcnQge1xuICBhcHBseVJ1bGVUb0V4cHIsXG4gIGJ1aWxkRXhwYW5kZWRDbHVlLFxuICBleHByRXF1YWxzLFxuICBmb3JtYXRFeHByLFxuICBnZW5lcmF0ZUVxdWF0aW9uLFxuICBnZXRWYWxpZFJ1bGVzLFxufSBmcm9tICcuLi9tYXRoL2V4cG9uZW50RW5naW5lJztcbmltcG9ydCB0eXBlIHsgRXF1YXRpb25TcGVjLCBFeHByTm9kZSwgR2FtZVN0YXRlU25hcHNob3QsIFJ1bGVUeXBlIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHR5cGUgeyBCYW5uZXJTcGVjIH0gZnJvbSAnLi4vdWkvaHVkQ29udHJvbGxlcic7XG5cbmludGVyZmFjZSBHZWFyTm9kZSB7XG4gIHJ1bGU6IFJ1bGVUeXBlO1xuICBzbG90SW5kZXg6IG51bWJlcjtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBzcHJpdGU6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgaGFsbzogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgbGFiZWxQbGF0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBuYW1lVGV4dDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIGZvcm11bGFUZXh0OiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIHNwaW5TcGVlZDogbnVtYmVyO1xuICBib29zdFNwaW46IG51bWJlcjtcbiAgaXNIb3ZlcmVkOiBib29sZWFuO1xuICBzcGFya0hpZ2hsaWdodGVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQ3VzdG9tU29ja2V0Tm9kZSB7XG4gIGluZGV4OiBudW1iZXI7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICByaW5nOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICBnZWFyU3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbn1cblxuaW50ZXJmYWNlIEVuZXJneVB1bHNlIHtcbiAgZnJvbVg6IG51bWJlcjtcbiAgZnJvbVk6IG51bWJlcjtcbiAgdG9YOiBudW1iZXI7XG4gIHRvWTogbnVtYmVyO1xuICB0OiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBTcGFya1BhcnRpY2xlIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHZ4OiBudW1iZXI7XG4gIHZ5OiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbiAgaXNTdGVhbTogYm9vbGVhbjtcbn1cblxuZXhwb3J0IGNsYXNzIEVuZ2luZVNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHJpdmF0ZSBidXMhOiBFdmVudEVtaXR0ZXI7XG4gIHByaXZhdGUgc291bmRCYW5rITogU291bmRCYW5rO1xuXG4gIC8vIExheW91dCBjb29yZGluYXRlc1xuICBwcml2YXRlIGJvYXJkVyA9IDEyODA7XG4gIHByaXZhdGUgYm9hcmRIID0gNzIwO1xuICBwcml2YXRlIGVtaXR0ZXJQb3MgPSB7IHg6IDIwMCwgeTogMzYwIH07XG4gIHByaXZhdGUgY29yZVBvcyA9IHsgeDogMTA4MCwgeTogMzYwIH07XG4gIHByaXZhdGUgaHViUG9zID0geyB4OiA2NDAsIHk6IDM3NSB9O1xuICBwcml2YXRlIGdlYXJTbG90czogQXJyYXk8eyB4OiBudW1iZXI7IHk6IG51bWJlciB9PiA9IFtdO1xuXG4gIC8vIFZpc3VhbCBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb25kdWl0R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGZ4R2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIHN1cmdlQm9yZGVyR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGdlYXJOb2RlcyA9IG5ldyBNYXA8UnVsZVR5cGUsIEdlYXJOb2RlPigpO1xuICBwcml2YXRlIGN1c3RvbVNvY2tldHM6IEN1c3RvbVNvY2tldE5vZGVbXSA9IFtdO1xuXG4gIC8vIElucHV0IEVtaXR0ZXIgJiBEcmFnZ2FibGUgRXhwb25lbnQgUmluZ1xuICBwcml2YXRlIGVtaXR0ZXJDb250YWluZXIhOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBwcml2YXRlIGVtaXR0ZXJSaW5nR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGVtaXR0ZXJFeHByVGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGRyYWdSaW5nITogUGhhc2VyLkdhbWVPYmplY3RzLkNvbnRhaW5lcjtcbiAgcHJpdmF0ZSBkcmFnUmluZ1RleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBpc0RyYWdnaW5nUmluZyA9IGZhbHNlO1xuXG4gIC8vIE91dHB1dCBDb3JlXG4gIHByaXZhdGUgY29yZUNvbnRhaW5lciE6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHByaXZhdGUgY29yZVNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb3JlVGFyZ2V0VGV4dCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIGNvcmVQdWxzZSA9IDA7XG5cbiAgLy8gUGFydGljbGVzICYgUHVsc2VzXG4gIHByaXZhdGUgcHVsc2VzOiBFbmVyZ3lQdWxzZVtdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcbiAgcHJpdmF0ZSBhbWJpZW50VGltZSA9IDA7XG4gIHByaXZhdGUgc3BhcmtCZWFtUnVsZTogUnVsZVR5cGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBzcGFya0JlYW1UaW1lciA9IDA7XG5cbiAgLy8gR2FtZSBTdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogJ3RpdGxlJyB8ICdwbGF5aW5nJyB8ICdnYW1lb3ZlcicgPSAndGl0bGUnO1xuICBwcml2YXRlIHNjb3JlID0gMDtcbiAgcHJpdmF0ZSBzb2x2ZWQgPSAwO1xuICBwcml2YXRlIHN0cmVhayA9IDA7XG4gIHByaXZhdGUgc3VyZ2VDaGFyZ2UgPSAwO1xuICBwcml2YXRlIHN1cmdlQWN0aXZlID0gZmFsc2U7XG4gIHByaXZhdGUgc3VyZ2VSZW1haW5pbmdFcXMgPSAwO1xuICBwcml2YXRlIHNwYXJrcyA9IDM7XG4gIHByaXZhdGUgb3ZlcmxvYWRzID0gMDtcbiAgcHJpdmF0ZSB1bmxvY2tlZFBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGluc3RhbGxlZFBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRFcSE6IEVxdWF0aW9uU3BlYztcbiAgcHJpdmF0ZSBjdXJyZW50RXhwciE6IEV4cHJOb2RlO1xuICBwcml2YXRlIHJoeXRobUR1cmF0aW9uID0gMjI7XG4gIHByaXZhdGUgcmh5dGhtUmVtYWluaW5nID0gMjI7XG4gIHByaXZhdGUgaXNUcmFuc2l0aW9uaW5nRXEgPSBmYWxzZTtcbiAgcHJpdmF0ZSBpc1BhdXNlZCA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYm91bmRSZXNpemU/OiAoKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRW5naW5lU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIGNvbmZpZ3VyZShidXM6IEV2ZW50RW1pdHRlciwgc291bmRCYW5rOiBTb3VuZEJhbmssIHNhdmVkPzogeyB1bmxvY2tlZFBhcnRzPzogc3RyaW5nW107IGluc3RhbGxlZFBhcnRzPzogc3RyaW5nW10gfSk6IHZvaWQge1xuICAgIHRoaXMuYnVzID0gYnVzO1xuICAgIHRoaXMuc291bmRCYW5rID0gc291bmRCYW5rO1xuICAgIGlmIChzYXZlZD8udW5sb2NrZWRQYXJ0cykgdGhpcy51bmxvY2tlZFBhcnRzID0gWy4uLnNhdmVkLnVubG9ja2VkUGFydHNdO1xuICAgIGlmIChzYXZlZD8uaW5zdGFsbGVkUGFydHMpIHRoaXMuaW5zdGFsbGVkUGFydHMgPSBbLi4uc2F2ZWQuaW5zdGFsbGVkUGFydHNdO1xuICB9XG5cbiAgcHVibGljIGluaXQoKTogdm9pZCB7XG4gICAgdGhpcy5pc0RyYWdnaW5nUmluZyA9IGZhbHNlO1xuICAgIHRoaXMuaXNUcmFuc2l0aW9uaW5nRXEgPSBmYWxzZTtcbiAgICB0aGlzLnB1bHNlcyA9IFtdO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5nZWFyTm9kZXMuY2xlYXIoKTtcbiAgICB0aGlzLmN1c3RvbVNvY2tldHMgPSBbXTtcbiAgICB0aGlzLnNwYXJrQmVhbVJ1bGUgPSBudWxsO1xuICAgIHRoaXMuc3BhcmtCZWFtVGltZXIgPSAwO1xuICB9XG5cbiAgcHVibGljIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdlbmdpbmVfYm9hcmQnLCAnYXNzZXRzL2JhY2tncm91bmRzL2VuZ2luZV9ib2FyZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ291dHB1dF9jb3JlJywgJ2Fzc2V0cy9zcHJpdGVzL291dHB1dF9jb3JlLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY3VzdG9tX2dlYXInLCAnYXNzZXRzL3Nwcml0ZXMvY3VzdG9tX2dlYXIucG5nJyk7XG4gICAgZm9yIChjb25zdCBnZWFyIG9mIFJVTEVfR0VBUlMpIHtcbiAgICAgIHRoaXMubG9hZC5pbWFnZShnZWFyLnNwcml0ZUtleSwgZ2Vhci5zcHJpdGVQYXRoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYm9hcmRXID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICB0aGlzLmJvYXJkSCA9IHRoaXMuc2NhbGUuaGVpZ2h0O1xuXG4gICAgLy8gQmFja2dyb3VuZFxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKHRoaXMuYm9hcmRXIC8gMiwgdGhpcy5ib2FyZEggLyAyLCAnZW5naW5lX2JvYXJkJyk7XG4gICAgdGhpcy5iZ0ltYWdlLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VyZ2UgYm9yZGVyIGdsb3cgJiBjb25kdWl0IGdyYXBoaWNzXG4gICAgdGhpcy5zdXJnZUJvcmRlckdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy5jb25kdWl0R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIENyZWF0ZSAzIEN1c3RvbSBFbmdpbmUgQmF5IHNvY2tldHNcbiAgICB0aGlzLmNyZWF0ZUN1c3RvbVNvY2tldHMoKTtcblxuICAgIC8vIENyZWF0ZSBPdXRwdXQgQ29yZVxuICAgIHRoaXMuY3JlYXRlT3V0cHV0Q29yZSgpO1xuXG4gICAgLy8gQ3JlYXRlIDUgSW50ZXJhY3RpdmUgUnVsZSBHZWFyc1xuICAgIHRoaXMuY3JlYXRlUnVsZUdlYXJzKCk7XG5cbiAgICAvLyBDcmVhdGUgSW5wdXQgRW1pdHRlciAmIERyYWdnYWJsZSBFeHBvbmVudCBSaW5nXG4gICAgdGhpcy5jcmVhdGVJbnB1dEVtaXR0ZXIoKTtcblxuICAgIC8vIFBhcnRpY2xlIC8gQmVhbSBGWCBsYXllciBvbiB0b3Agb2YgZ2VhcnNcbiAgICB0aGlzLmZ4R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMCk7XG5cbiAgICAvLyBDb21wdXRlIGluaXRpYWwgbGF5b3V0XG4gICAgdGhpcy5jb21wdXRlTGF5b3V0KCk7XG4gICAgdGhpcy5sb2FkTmV4dEVxdWF0aW9uKDApO1xuXG4gICAgLy8gUmVzaXplIGhhbmRsaW5nIHdpdGggY2xlYW4gdGVhcmRvd25cbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKCkgPT4ge1xuICAgICAgdGhpcy5ib2FyZFcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgICAgdGhpcy5ib2FyZEggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICAgIHRoaXMuY29tcHV0ZUxheW91dCgpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG5cbiAgICAvLyBQb2ludGVyIGRyYWcgaGFuZGxpbmcgZm9yIHRoZSBFeHBvbmVudCBSaW5nXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICghdGhpcy5pc0RyYWdnaW5nUmluZykgcmV0dXJuO1xuICAgICAgdGhpcy5kcmFnUmluZy5zZXRQb3NpdGlvbihwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICB0aGlzLnVwZGF0ZUhvdmVyRnJvbVBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKCF0aGlzLmlzRHJhZ2dpbmdSaW5nKSByZXR1cm47XG4gICAgICB0aGlzLmlzRHJhZ2dpbmdSaW5nID0gZmFsc2U7XG4gICAgICB0aGlzLmRyYWdSaW5nLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgY29uc3QgaGl0UnVsZSA9IHRoaXMuZmluZEdlYXJBdFBvaW50KHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChoaXRSdWxlICYmIHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgdGhpcy5hcHBseVJ1bGUoaGl0UnVsZSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmJvdW5kUmVzaXplKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLmJvdW5kUmVzaXplKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIE5vdGlmeSBtYWluICYgSFVEIHRoYXQgc2NlbmUgaXMgbGl2ZVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6cmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlQ3VzdG9tU29ja2V0cygpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgcmluZyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCAyNiwgMHgwYjEyMWUsIDAuODIpLnNldERlcHRoKDQpO1xuICAgICAgcmluZy5zZXRTdHJva2VTdHlsZSgyLCAweGM2OTMzZCwgMC42NSk7XG5cbiAgICAgIGNvbnN0IGdlYXJTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnY3VzdG9tX2dlYXInKS5zZXREZXB0aCg1KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIGdlYXJTcHJpdGUuc2V0RGlzcGxheVNpemUoNTQsIDU0KTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAwLCBgQkFZICR7aSArIDF9YCwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgICAgY29sb3I6ICcjOWViM2NjJyxcbiAgICAgICAgICBzdHJva2U6ICcjMDgxMDFhJyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAuc2V0RGVwdGgoNik7XG5cbiAgICAgIHJpbmcuc2V0SW50ZXJhY3RpdmUoeyB1c2VIYW5kQ3Vyc29yOiB0cnVlIH0pO1xuICAgICAgcmluZy5vbigncG9pbnRlcmRvd24nLCAoKSA9PiB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6b3BlbkJheScpO1xuICAgICAgICB9XG4gICAgICB9KTtcblxuICAgICAgdGhpcy5jdXN0b21Tb2NrZXRzLnB1c2goeyBpbmRleDogaSwgeDogMCwgeTogMCwgcmluZywgZ2VhclNwcml0ZSwgbGFiZWwgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjcmVhdGVPdXRwdXRDb3JlKCk6IHZvaWQge1xuICAgIHRoaXMuY29yZUNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCg4KTtcbiAgICB0aGlzLmNvcmVTcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnb3V0cHV0X2NvcmUnKTtcbiAgICBjb25zdCB0YWcgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgLTY4LCAnT1VUUFVUIENPUkUnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEycHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjBjOTc1JyxcbiAgICAgICAgc3Ryb2tlOiAnIzA3MGQxNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICBjb25zdCBiYWNraW5nID0gdGhpcy5hZGQucmVjdGFuZ2xlKDAsIDY4LCAxMjAsIDMyLCAweDBhMTMyMCwgMC45Mik7XG4gICAgYmFja2luZy5zZXRTdHJva2VTdHlsZSgxLjUsIDB4MzRmNTlhLCAwLjg1KTtcblxuICAgIHRoaXMuY29yZVRhcmdldFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgNjgsICd4XHUyMDc3Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxOHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnIzM0ZjU5YScsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgdGhpcy5jb3JlQ29udGFpbmVyLmFkZChbdGhpcy5jb3JlU3ByaXRlLCB0YWcsIGJhY2tpbmcsIHRoaXMuY29yZVRhcmdldFRleHRdKTtcbiAgfVxuXG4gIHByaXZhdGUgY3JlYXRlUnVsZUdlYXJzKCk6IHZvaWQge1xuICAgIFJVTEVfR0VBUlMuZm9yRWFjaCgoc3BlYywgaWR4KSA9PiB7XG4gICAgICBjb25zdCBjb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTApO1xuICAgICAgY29uc3QgaGFsbyA9IHRoaXMuYWRkLmNpcmNsZSgwLCAwLCA1Niwgc3BlYy5jb2xvckludCwgMC4xMik7XG4gICAgICBoYWxvLnNldFN0cm9rZVN0eWxlKDIuNSwgc3BlYy5jb2xvckludCwgMC42NSk7XG5cbiAgICAgIGNvbnN0IHNwcml0ZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsIHNwZWMuc3ByaXRlS2V5KTtcbiAgICAgIGNvbnN0IGxhYmVsUGxhdGUgPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgICBjb25zdCBuYW1lVGV4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDYyLCBgWyR7c3BlYy5rZXlOdW19XSAke3NwZWMubmFtZX1gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgICAgZm9udFNpemU6ICcxM3B4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogc3BlYy5jb2xvckhleCxcbiAgICAgICAgICBzdHJva2U6ICcjMDcwZDE2JyxcbiAgICAgICAgICBzdHJva2VUaGlja25lc3M6IDMsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgICAgY29uc3QgZm9ybXVsYVRleHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCA3OSwgc3BlYy5mb3JtdWxhLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlIE1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6ICcxMXB4JyxcbiAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICBjb2xvcjogJyNlNWYwZmYnLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICAgIGNvbnRhaW5lci5hZGQoW2hhbG8sIHNwcml0ZSwgbGFiZWxQbGF0ZSwgbmFtZVRleHQsIGZvcm11bGFUZXh0XSk7XG5cbiAgICAgIGNvbnN0IGhpdENpcmNsZSA9IG5ldyBQaGFzZXIuR2VvbS5DaXJjbGUoMCwgMCwgNjApO1xuICAgICAgY29udGFpbmVyLnNldEludGVyYWN0aXZlKGhpdENpcmNsZSwgUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zKTtcbiAgICAgIGlmIChjb250YWluZXIuaW5wdXQpIGNvbnRhaW5lci5pbnB1dC5jdXJzb3IgPSAncG9pbnRlcic7XG5cbiAgICAgIGNvbnN0IG5vZGU6IEdlYXJOb2RlID0ge1xuICAgICAgICBydWxlOiBzcGVjLmlkLFxuICAgICAgICBzbG90SW5kZXg6IGlkeCxcbiAgICAgICAgY29udGFpbmVyLFxuICAgICAgICBzcHJpdGUsXG4gICAgICAgIGhhbG8sXG4gICAgICAgIGxhYmVsUGxhdGUsXG4gICAgICAgIG5hbWVUZXh0LFxuICAgICAgICBmb3JtdWxhVGV4dCxcbiAgICAgICAgYmFzZVNjYWxlOiAwLjQyLFxuICAgICAgICBzcGluU3BlZWQ6IChpZHggJSAyID09PSAwID8gMSA6IC0xKSAqIDAuNDIsXG4gICAgICAgIGJvb3N0U3BpbjogMCxcbiAgICAgICAgaXNIb3ZlcmVkOiBmYWxzZSxcbiAgICAgICAgc3BhcmtIaWdobGlnaHRlZDogZmFsc2UsXG4gICAgICB9O1xuXG4gICAgICBjb250YWluZXIub24oJ3BvaW50ZXJvdmVyJywgKCkgPT4ge1xuICAgICAgICBub2RlLmlzSG92ZXJlZCA9IHRydWU7XG4gICAgICB9KTtcbiAgICAgIGNvbnRhaW5lci5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgICAgbm9kZS5pc0hvdmVyZWQgPSBmYWxzZTtcbiAgICAgIH0pO1xuICAgICAgY29udGFpbmVyLm9uKCdwb2ludGVyZG93bicsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5pc1RyYW5zaXRpb25pbmdFcSkgcmV0dXJuO1xuICAgICAgICB0aGlzLmFwcGx5UnVsZShzcGVjLmlkKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLmdlYXJOb2Rlcy5zZXQoc3BlYy5pZCwgbm9kZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUlucHV0RW1pdHRlcigpOiB2b2lkIHtcbiAgICB0aGlzLmVtaXR0ZXJDb250YWluZXIgPSB0aGlzLmFkZC5jb250YWluZXIoMCwgMCkuc2V0RGVwdGgoMTIpO1xuICAgIHRoaXMuZW1pdHRlclJpbmdHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpO1xuXG4gICAgY29uc3QgdGFnID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIC02NCwgJ0VYUE9ORU5UIFNUUkVBTScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYSBQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTFweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyMzOGYyZmYnLFxuICAgICAgICBzdHJva2U6ICcjMDcwZDE2JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiA0LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KTtcblxuICAgIHRoaXMuZW1pdHRlckV4cHJUZXh0ID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsICd4XHUwMEIzIFx1MDBCNyB4XHUyMDc0Jywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwODExMWMnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29uc3QgZHJhZ0hpbnQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgNjIsICdEUkFHIE9SIENMSUNLIEdFQVInLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmEgUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjZjBjOTc1JyxcbiAgICAgICAgc3Ryb2tlOiAnIzA3MGQxNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogMyxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSk7XG5cbiAgICB0aGlzLmVtaXR0ZXJDb250YWluZXIuYWRkKFt0aGlzLmVtaXR0ZXJSaW5nR2Z4LCB0YWcsIHRoaXMuZW1pdHRlckV4cHJUZXh0LCBkcmFnSGludF0pO1xuXG4gICAgY29uc3QgaGl0ID0gbmV3IFBoYXNlci5HZW9tLkNpcmNsZSgwLCAwLCA1Nik7XG4gICAgdGhpcy5lbWl0dGVyQ29udGFpbmVyLnNldEludGVyYWN0aXZlKGhpdCwgUGhhc2VyLkdlb20uQ2lyY2xlLkNvbnRhaW5zKTtcbiAgICBpZiAodGhpcy5lbWl0dGVyQ29udGFpbmVyLmlucHV0KSB0aGlzLmVtaXR0ZXJDb250YWluZXIuaW5wdXQuY3Vyc29yID0gJ2dyYWInO1xuICAgIHRoaXMuZW1pdHRlckNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNUcmFuc2l0aW9uaW5nRXEpIHJldHVybjtcbiAgICAgIHRoaXMuaXNEcmFnZ2luZ1JpbmcgPSB0cnVlO1xuICAgICAgdGhpcy5kcmFnUmluZ1RleHQuc2V0VGV4dChmb3JtYXRFeHByKHRoaXMuY3VycmVudEV4cHIpKTtcbiAgICAgIHRoaXMuZHJhZ1Jpbmcuc2V0UG9zaXRpb24ocG9pbnRlci54LCBwb2ludGVyLnkpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdnZWFyX2NsaW5rJywgeyB2b2x1bWU6IDAuNSwgcmF0ZTogMS4yIH0pO1xuICAgIH0pO1xuXG4gICAgLy8gRmxvYXRpbmcgZHJhZ2dlZCBFeHBvbmVudCBSaW5nXG4gICAgdGhpcy5kcmFnUmluZyA9IHRoaXMuYWRkLmNvbnRhaW5lcigwLCAwKS5zZXREZXB0aCgyNSkuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgY29uc3QgZHJhZ0hhbG8gPSB0aGlzLmFkZC5jaXJjbGUoMCwgMCwgNDQsIDB4MzhmMmZmLCAwLjIpO1xuICAgIGRyYWdIYWxvLnNldFN0cm9rZVN0eWxlKDMsIDB4MzhmMmZmLCAwLjk1KTtcbiAgICB0aGlzLmRyYWdSaW5nVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNzBkMTYnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuICAgIHRoaXMuZHJhZ1JpbmcuYWRkKFtkcmFnSGFsbywgdGhpcy5kcmFnUmluZ1RleHRdKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxheW91dCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5ib2FyZFc7XG4gICAgY29uc3QgaCA9IHRoaXMuYm9hcmRIO1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBjbGVhbmx5XG4gICAgY29uc3QgYmdUZXggPSB0aGlzLnRleHR1cmVzLmdldCgnZW5naW5lX2JvYXJkJykuZ2V0U291cmNlSW1hZ2UoKTtcbiAgICBjb25zdCBzY2FsZUJnID0gTWF0aC5tYXgodyAvIGJnVGV4LndpZHRoLCBoIC8gYmdUZXguaGVpZ2h0KTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0UG9zaXRpb24odyAvIDIsIGggLyAyKS5zZXRTY2FsZShzY2FsZUJnKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgOTAwIHx8IGggPCA1MDA7XG4gICAgY29uc3QgdG9wU2FmZSA9IGNvbXBhY3QgPyA3MiA6IDExMjtcbiAgICBjb25zdCBib3R0b21TYWZlID0gY29tcGFjdCA/IDY4IDogODI7XG4gICAgY29uc3QgdXNhYmxlSCA9IE1hdGgubWF4KDE4MCwgaCAtIHRvcFNhZmUgLSBib3R0b21TYWZlKTtcbiAgICBjb25zdCBjZW50ZXJZID0gdG9wU2FmZSArIHVzYWJsZUggKiAwLjQ2O1xuXG4gICAgdGhpcy5odWJQb3MgPSB7IHg6IHcgKiAwLjUsIHk6IGNlbnRlclkgfTtcbiAgICB0aGlzLmVtaXR0ZXJQb3MgPSB7IHg6IE1hdGgubWF4KDc2LCB3ICogMC4xMjUpLCB5OiBjZW50ZXJZIH07XG4gICAgdGhpcy5jb3JlUG9zID0geyB4OiBNYXRoLm1pbih3IC0gNzYsIHcgKiAwLjg3NSksIHk6IGNlbnRlclkgfTtcblxuICAgIC8vIDUgZ2VhciBzbG90cyBhcnJhbmdlZCBpbiBhIGJhbGFuY2VkIHNsZWVrIHBlbnRhZ29uLWFyYyBpbiB0aGUgY2VudGVyIGJheVxuICAgIGNvbnN0IHJ4ID0gTWF0aC5taW4odyAqIDAuMjMsIGNvbXBhY3QgPyAxODUgOiAyNjUpO1xuICAgIGNvbnN0IHJ5ID0gTWF0aC5taW4odXNhYmxlSCAqIDAuMzQsIGNvbXBhY3QgPyA3NiA6IDE0OCk7XG5cbiAgICAvLyAzIGdlYXJzIGFjcm9zcyB1cHBlciBhcmMsIDIgYWNyb3NzIGxvd2VyIGFyYyBmb3IgbWF4aW11bSBsZWdpYmlsaXR5ICYgemVybyBsYWJlbCBvdmVybGFwXG4gICAgdGhpcy5nZWFyU2xvdHMgPSBjb21wYWN0XG4gICAgICA/IFtcbiAgICAgICAgICB7IHg6IHRoaXMuaHViUG9zLnggLSByeCAqIDAuOTIsIHk6IHRoaXMuaHViUG9zLnkgLSByeSAqIDAuNTIgfSxcbiAgICAgICAgICB7IHg6IHRoaXMuaHViUG9zLngsIHk6IHRoaXMuaHViUG9zLnkgLSByeSAqIDAuNzIgfSxcbiAgICAgICAgICB7IHg6IHRoaXMuaHViUG9zLnggKyByeCAqIDAuOTIsIHk6IHRoaXMuaHViUG9zLnkgLSByeSAqIDAuNTIgfSxcbiAgICAgICAgICB7IHg6IHRoaXMuaHViUG9zLnggLSByeCAqIDAuNTQsIHk6IHRoaXMuaHViUG9zLnkgKyByeSAqIDAuNTggfSxcbiAgICAgICAgICB7IHg6IHRoaXMuaHViUG9zLnggKyByeCAqIDAuNTQsIHk6IHRoaXMuaHViUG9zLnkgKyByeSAqIDAuNTggfSxcbiAgICAgICAgXVxuICAgICAgOiBbXG4gICAgICAgICAgeyB4OiB0aGlzLmh1YlBvcy54IC0gcnggKiAwLjg4LCB5OiB0aGlzLmh1YlBvcy55IC0gcnkgKiAwLjcyIH0sXG4gICAgICAgICAgeyB4OiB0aGlzLmh1YlBvcy54LCB5OiB0aGlzLmh1YlBvcy55IC0gcnkgKiAxLjA0IH0sXG4gICAgICAgICAgeyB4OiB0aGlzLmh1YlBvcy54ICsgcnggKiAwLjg4LCB5OiB0aGlzLmh1YlBvcy55IC0gcnkgKiAwLjcyIH0sXG4gICAgICAgICAgeyB4OiB0aGlzLmh1YlBvcy54IC0gcnggKiAwLjU0LCB5OiB0aGlzLmh1YlBvcy55ICsgcnkgKiAwLjc4IH0sXG4gICAgICAgICAgeyB4OiB0aGlzLmh1YlBvcy54ICsgcnggKiAwLjU0LCB5OiB0aGlzLmh1YlBvcy55ICsgcnkgKiAwLjc4IH0sXG4gICAgICAgIF07XG5cbiAgICBjb25zdCBnZWFyU2l6ZSA9IGNvbXBhY3QgPyBNYXRoLm1pbig1OCwgdXNhYmxlSCAqIDAuMjQpIDogTWF0aC5taW4oMTEyLCB1c2FibGVIICogMC4yNyk7XG4gICAgY29uc3QgZ2VhclNjYWxlID0gZ2VhclNpemUgLyAyNTY7XG5cbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5nZWFyTm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IHNsb3QgPSB0aGlzLmdlYXJTbG90c1tub2RlLnNsb3RJbmRleF07XG4gICAgICBub2RlLmJhc2VTY2FsZSA9IGdlYXJTY2FsZTtcbiAgICAgIG5vZGUuY29udGFpbmVyLnNldFBvc2l0aW9uKHNsb3QueCwgc2xvdC55KTtcbiAgICAgIG5vZGUuc3ByaXRlLnNldFNjYWxlKGdlYXJTY2FsZSk7XG4gICAgICBub2RlLmhhbG8uc2V0UmFkaXVzKGdlYXJTaXplICogMC41Mik7XG5cbiAgICAgIGNvbnN0IHBsYXRlWSA9IGdlYXJTaXplICogMC41MiArIChjb21wYWN0ID8gNCA6IDgpO1xuICAgICAgY29uc3QgcGxhdGVXID0gY29tcGFjdCA/IDEwNCA6IDEzODtcbiAgICAgIGNvbnN0IHBsYXRlSCA9IGNvbXBhY3QgPyAyNyA6IDM2O1xuICAgICAgbm9kZS5sYWJlbFBsYXRlLmNsZWFyKCk7XG4gICAgICBub2RlLmxhYmVsUGxhdGUuZmlsbFN0eWxlKDB4MGIxMzIwLCAwLjkyKTtcbiAgICAgIG5vZGUubGFiZWxQbGF0ZS5saW5lU3R5bGUoMS41LCBSVUxFX0JZX0lEW25vZGUucnVsZV0uY29sb3JJbnQsIDAuNzUpO1xuICAgICAgbm9kZS5sYWJlbFBsYXRlLmZpbGxSb3VuZGVkUmVjdCgtcGxhdGVXIC8gMiwgcGxhdGVZLCBwbGF0ZVcsIHBsYXRlSCwgNyk7XG4gICAgICBub2RlLmxhYmVsUGxhdGUuc3Ryb2tlUm91bmRlZFJlY3QoLXBsYXRlVyAvIDIsIHBsYXRlWSwgcGxhdGVXLCBwbGF0ZUgsIDcpO1xuXG4gICAgICBub2RlLm5hbWVUZXh0LnNldFBvc2l0aW9uKDAsIHBsYXRlWSArIChjb21wYWN0ID8gOCA6IDExKSkuc2V0Rm9udFNpemUoY29tcGFjdCA/ICcxMHB4JyA6ICcxM3B4Jyk7XG4gICAgICBub2RlLmZvcm11bGFUZXh0LnNldFBvc2l0aW9uKDAsIHBsYXRlWSArIChjb21wYWN0ID8gMTkgOiAyNikpLnNldEZvbnRTaXplKGNvbXBhY3QgPyAnOXB4JyA6ICcxMXB4Jyk7XG4gICAgfVxuXG4gICAgLy8gRW1pdHRlciAmIENvcmUgcG9zaXRpb25pbmdcbiAgICB0aGlzLmVtaXR0ZXJDb250YWluZXIuc2V0UG9zaXRpb24odGhpcy5lbWl0dGVyUG9zLngsIHRoaXMuZW1pdHRlclBvcy55KTtcbiAgICB0aGlzLmVtaXR0ZXJDb250YWluZXIuc2V0U2NhbGUoY29tcGFjdCA/IDAuNzQgOiAxKTtcblxuICAgIHRoaXMuY29yZUNvbnRhaW5lci5zZXRQb3NpdGlvbih0aGlzLmNvcmVQb3MueCwgdGhpcy5jb3JlUG9zLnkpO1xuICAgIGNvbnN0IGNvcmVTY2FsZSA9IChjb21wYWN0ID8gNzQgOiAxMTgpIC8gMjU2O1xuICAgIHRoaXMuY29yZVNwcml0ZS5zZXRTY2FsZShjb3JlU2NhbGUpO1xuICAgIHRoaXMuY29yZUNvbnRhaW5lci5zZXRTY2FsZShjb21wYWN0ID8gMC43OCA6IDEpO1xuXG4gICAgLy8gUG9zaXRpb24gMyBDdXN0b20gRW5naW5lIEJheSBzb2NrZXRzIG5lYXRseSBiZWxvdyB0aGUgT3V0cHV0IENvcmUgLyBFbWl0dGVyIHNpZGVzXG4gICAgY29uc3Qgc29ja1JhZGl1cyA9IGNvbXBhY3QgPyAxOCA6IDI2O1xuICAgIGNvbnN0IHNvY2tZID0gY29tcGFjdCA/IE1hdGgubWluKGggLSBib3R0b21TYWZlIC0gMjQsIGNlbnRlclkgKyByeSAqIDAuOTYpIDogTWF0aC5taW4oaCAtIGJvdHRvbVNhZmUgLSAyNCwgY2VudGVyWSArIHJ5ICogMC45NSk7XG4gICAgY29uc3Qgc29ja1hzID0gW3RoaXMuZW1pdHRlclBvcy54IC0gKGNvbXBhY3QgPyAyMCA6IDE2KSwgdGhpcy5lbWl0dGVyUG9zLnggKyAoY29tcGFjdCA/IDMyIDogNTIpLCB0aGlzLmNvcmVQb3MueF07XG4gICAgdGhpcy5jdXN0b21Tb2NrZXRzLmZvckVhY2goKHNvY2ssIGkpID0+IHtcbiAgICAgIHNvY2sueCA9IGkgPCAyID8gTWF0aC5tYXgoMzYsIHNvY2tYc1tpXSkgOiBNYXRoLm1pbih3IC0gNTAsIHNvY2tYc1tpXSk7XG4gICAgICBzb2NrLnkgPSBzb2NrWTtcbiAgICAgIHNvY2sucmluZy5zZXRSYWRpdXMoc29ja1JhZGl1cykuc2V0UG9zaXRpb24oc29jay54LCBzb2NrLnkpO1xuICAgICAgc29jay5nZWFyU3ByaXRlLnNldERpc3BsYXlTaXplKHNvY2tSYWRpdXMgKiAyLjA1LCBzb2NrUmFkaXVzICogMi4wNSkuc2V0UG9zaXRpb24oc29jay54LCBzb2NrLnkpO1xuICAgICAgc29jay5sYWJlbC5zZXRQb3NpdGlvbihzb2NrLngsIHNvY2sueSArIHNvY2tSYWRpdXMgKyA5KS5zZXRGb250U2l6ZShjb21wYWN0ID8gJzlweCcgOiAnMTFweCcpO1xuICAgIH0pO1xuICAgIHRoaXMucmVmcmVzaEN1c3RvbVNvY2tldHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVmcmVzaEN1c3RvbVNvY2tldHMoKTogdm9pZCB7XG4gICAgdGhpcy5jdXN0b21Tb2NrZXRzLmZvckVhY2goKHNvY2ssIGkpID0+IHtcbiAgICAgIGNvbnN0IHBhcnRJZCA9IHRoaXMuaW5zdGFsbGVkUGFydHNbaV07XG4gICAgICBpZiAocGFydElkKSB7XG4gICAgICAgIGNvbnN0IHBhcnQgPSBDVVNUT01fR0VBUl9QQVJUUy5maW5kKChwKSA9PiBwLmlkID09PSBwYXJ0SWQpO1xuICAgICAgICBzb2NrLmdlYXJTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgc29jay5yaW5nLnNldFN0cm9rZVN0eWxlKDIsIHBhcnQ/LmNvbG9ySW50ID8/IDB4MzhmMmZmLCAwLjk1KTtcbiAgICAgICAgc29jay5sYWJlbC5zZXRUZXh0KHBhcnQ/LmJvbnVzVGFnID8/ICdDVVNUT00nKS5zZXRDb2xvcihwYXJ0Py5jb2xvckhleCA/PyAnIzM4ZjJmZicpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgc29jay5nZWFyU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICBjb25zdCByZWFkeSA9IHRoaXMudW5sb2NrZWRQYXJ0cy5sZW5ndGggPiB0aGlzLmluc3RhbGxlZFBhcnRzLmxlbmd0aDtcbiAgICAgICAgc29jay5yaW5nLnNldFN0cm9rZVN0eWxlKDIsIHJlYWR5ID8gMHgzNGY1OWEgOiAweGM2OTMzZCwgcmVhZHkgPyAwLjk1IDogMC40NSk7XG4gICAgICAgIHNvY2subGFiZWwuc2V0VGV4dChyZWFkeSA/ICcrIElOU1RBTEwnIDogYEJBWSAke2kgKyAxfWApLnNldENvbG9yKHJlYWR5ID8gJyMzNGY1OWEnIDogJyM3YzkyYWQnKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zb3VuZEJhbmsudW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdzdXJnZV9jaGltZScsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zb2x2ZWQgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnN1cmdlQ2hhcmdlID0gMDtcbiAgICB0aGlzLnN1cmdlQWN0aXZlID0gZmFsc2U7XG4gICAgdGhpcy5zdXJnZVJlbWFpbmluZ0VxcyA9IDA7XG4gICAgdGhpcy5zcGFya3MgPSAzO1xuICAgIHRoaXMub3ZlcmxvYWRzID0gMDtcbiAgICB0aGlzLmxvYWROZXh0RXF1YXRpb24oMCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFzUGFydChwYXJ0SWQ6IHN0cmluZyk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmluc3RhbGxlZFBhcnRzLmluY2x1ZGVzKHBhcnRJZCk7XG4gIH1cblxuICBwcml2YXRlIGxvYWROZXh0RXF1YXRpb24oaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuY3VycmVudEVxID0gZ2VuZXJhdGVFcXVhdGlvbihpbmRleCk7XG4gICAgdGhpcy5jdXJyZW50RXhwciA9IHRoaXMuY3VycmVudEVxLmluaXRpYWw7XG4gICAgY29uc3QgYmFzZVRpbWVyID0gdGhpcy5zdXJnZUFjdGl2ZSA/IDE2IDogMjQ7XG4gICAgdGhpcy5yaHl0aG1EdXJhdGlvbiA9IGJhc2VUaW1lciArICh0aGlzLmhhc1BhcnQoJ2Nocm9ub19mbHl3aGVlbCcpID8gNiA6IDApO1xuICAgIHRoaXMucmh5dGhtUmVtYWluaW5nID0gdGhpcy5yaHl0aG1EdXJhdGlvbjtcbiAgICB0aGlzLmlzVHJhbnNpdGlvbmluZ0VxID0gZmFsc2U7XG4gICAgdGhpcy5zcGFya0JlYW1SdWxlID0gbnVsbDtcbiAgICB0aGlzLnNwYXJrQmVhbVRpbWVyID0gMDtcbiAgICB0aGlzLmNsZWFyU3BhcmtIaWdobGlnaHRzKCk7XG5cbiAgICB0aGlzLmVtaXR0ZXJFeHByVGV4dC5zZXRUZXh0KGZvcm1hdEV4cHIodGhpcy5jdXJyZW50RXhwcikpO1xuICAgIHRoaXMuY29yZVRhcmdldFRleHQuc2V0VGV4dCh0aGlzLmN1cnJlbnRFcS50YXJnZXRUZXh0KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIGFwcGx5UnVsZShydWxlOiBSdWxlVHlwZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuaXNUcmFuc2l0aW9uaW5nRXEpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kQmFuay51bmxvY2tBbmRTdGFydEJnbSgpO1xuXG4gICAgY29uc3QgZ2VhciA9IHRoaXMuZ2Vhck5vZGVzLmdldChydWxlKTtcbiAgICBpZiAoIWdlYXIpIHJldHVybjtcblxuICAgIGNvbnN0IHJlc3VsdCA9IGFwcGx5UnVsZVRvRXhwcih0aGlzLmN1cnJlbnRFeHByLCBydWxlKTtcbiAgICBjb25zdCBneCA9IGdlYXIuY29udGFpbmVyLng7XG4gICAgY29uc3QgZ3kgPSBnZWFyLmNvbnRhaW5lci55O1xuXG4gICAgaWYgKHJlc3VsdC52YWxpZCAmJiByZXN1bHQubmV4dEV4cHIpIHtcbiAgICAgIC8vIENvcnJlY3QgcnVsZSFcbiAgICAgIGdlYXIuYm9vc3RTcGluID0gNy41O1xuICAgICAgdGhpcy5zcGFya0JlYW1SdWxlID0gbnVsbDtcbiAgICAgIHRoaXMuY2xlYXJTcGFya0hpZ2hsaWdodHMoKTtcblxuICAgICAgLy8gRmlyZSBnbG93aW5nIGVuZXJneSBwdWxzZSBmcm9tIGVtaXR0ZXIgdG8gZ2VhclxuICAgICAgdGhpcy5wdWxzZXMucHVzaCh7XG4gICAgICAgIGZyb21YOiB0aGlzLmVtaXR0ZXJQb3MueCxcbiAgICAgICAgZnJvbVk6IHRoaXMuZW1pdHRlclBvcy55LFxuICAgICAgICB0b1g6IGd4LFxuICAgICAgICB0b1k6IGd5LFxuICAgICAgICB0OiAwLFxuICAgICAgICBzcGVlZDogMy44LFxuICAgICAgICBjb2xvcjogUlVMRV9CWV9JRFtydWxlXS5jb2xvckludCxcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnNwYXduU3BhcmtzKGd4LCBneSwgUlVMRV9CWV9JRFtydWxlXS5jb2xvckludCwgMTgsIGZhbHNlKTtcbiAgICAgIHRoaXMuc3Bhd25GbG9hdGluZ1RleHQoZ3gsIGd5IC0gNDQsIHJlc3VsdC5zdGVwTWF0aCA/PyBmb3JtYXRFeHByKHJlc3VsdC5uZXh0RXhwciksIFJVTEVfQllfSURbcnVsZV0uY29sb3JIZXgpO1xuXG4gICAgICB0aGlzLmN1cnJlbnRFeHByID0gcmVzdWx0Lm5leHRFeHByO1xuICAgICAgdGhpcy5lbWl0dGVyRXhwclRleHQuc2V0VGV4dChmb3JtYXRFeHByKHRoaXMuY3VycmVudEV4cHIpKTtcblxuICAgICAgY29uc3QgaXNTb2x2ZWQgPSBleHByRXF1YWxzKHRoaXMuY3VycmVudEV4cHIsIHRoaXMuY3VycmVudEVxLnRhcmdldCk7XG4gICAgICBpZiAoaXNTb2x2ZWQpIHtcbiAgICAgICAgdGhpcy5oYW5kbGVFcXVhdGlvblNvbHZlZChneCwgZ3ksIHJ1bGUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zb3VuZEJhbmsucGxheSgncnVsZV9zdWNjZXNzJywgeyByYXRlOiB0aGlzLnN1cmdlQWN0aXZlID8gMS4xMiA6IDEuMCB9KTtcbiAgICAgICAgdGhpcy5zY29yZSArPSB0aGlzLnN1cmdlQWN0aXZlID8gNDAgOiAyMDtcbiAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gTWlzbWF0Y2hlZCBydWxlIC0+IE92ZXJsb2FkIVxuICAgICAgdGhpcy5oYW5kbGVPdmVybG9hZChnZWFyLCByZXN1bHQpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlRXF1YXRpb25Tb2x2ZWQoZnJvbVg6IG51bWJlciwgZnJvbVk6IG51bWJlciwgcnVsZTogUnVsZVR5cGUpOiB2b2lkIHtcbiAgICB0aGlzLmlzVHJhbnNpdGlvbmluZ0VxID0gdHJ1ZTtcbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdlcXVhdGlvbl9zb2x2ZScsIHsgcmF0ZTogdGhpcy5zdXJnZUFjdGl2ZSA/IDEuMSA6IDEuMCB9KTtcblxuICAgIC8vIEZpcmUgcHVsc2UgaW50byBPdXRwdXQgQ29yZVxuICAgIHRoaXMucHVsc2VzLnB1c2goe1xuICAgICAgZnJvbVgsXG4gICAgICBmcm9tWSxcbiAgICAgIHRvWDogdGhpcy5jb3JlUG9zLngsXG4gICAgICB0b1k6IHRoaXMuY29yZVBvcy55LFxuICAgICAgdDogMCxcbiAgICAgIHNwZWVkOiAyLjgsXG4gICAgICBjb2xvcjogMHgzNGY1OWEsXG4gICAgfSk7XG4gICAgdGhpcy5jb3JlUHVsc2UgPSAxLjA7XG4gICAgdGhpcy5zcGF3blNwYXJrcyh0aGlzLmNvcmVQb3MueCwgdGhpcy5jb3JlUG9zLnksIDB4MzRmNTlhLCAyOCwgZmFsc2UpO1xuXG4gICAgLy8gU2NvcmUgY2FsY3VsYXRpb25cbiAgICBjb25zdCByaHl0aG1Cb251cyA9IE1hdGgucm91bmQoKHRoaXMucmh5dGhtUmVtYWluaW5nIC8gTWF0aC5tYXgoMSwgdGhpcy5yaHl0aG1EdXJhdGlvbikpICogNjApO1xuICAgIGNvbnN0IHRpZXJCb251cyA9IHRoaXMuY3VycmVudEVxLnRpZXIgKiAzNTtcbiAgICBsZXQgZ2FpbmVkID0gKDEwMCArIHRpZXJCb251cyArIHJoeXRobUJvbnVzKSAqICh0aGlzLnN1cmdlQWN0aXZlID8gMiA6IDEpO1xuICAgIGlmICh0aGlzLmhhc1BhcnQoJ292ZXJjbG9ja19jYXAnKSkge1xuICAgICAgZ2FpbmVkID0gTWF0aC5yb3VuZChnYWluZWQgKiAxLjI1KTtcbiAgICB9XG4gICAgdGhpcy5zY29yZSArPSBnYWluZWQ7XG4gICAgdGhpcy5zb2x2ZWQgKz0gMTtcbiAgICB0aGlzLnN0cmVhayArPSAxO1xuXG4gICAgdGhpcy5zcGF3bkZsb2F0aW5nVGV4dCh0aGlzLmNvcmVQb3MueCwgdGhpcy5jb3JlUG9zLnkgLSA1NCwgYCske2dhaW5lZH0gU1RBQklMSVpFRCFgLCAnIzM0ZjU5YScpO1xuXG4gICAgLy8gU3VyZ2UgcHJvZ3Jlc3Npb25cbiAgICBpZiAodGhpcy5zdXJnZUFjdGl2ZSkge1xuICAgICAgdGhpcy5zdXJnZVJlbWFpbmluZ0VxcyAtPSAxO1xuICAgICAgaWYgKHRoaXMuc3VyZ2VSZW1haW5pbmdFcXMgPD0gMCkge1xuICAgICAgICB0aGlzLnN1cmdlQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuc3VyZ2VDaGFyZ2UgPSAwO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN1cmdlQ2hhcmdlICs9IDE7XG4gICAgICBpZiAodGhpcy5zdXJnZUNoYXJnZSA+PSAzKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckVuZXJneVN1cmdlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcblxuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCg2ODAsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIHRoaXMubG9hZE5leHRFcXVhdGlvbih0aGlzLnNvbHZlZCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJFbmVyZ3lTdXJnZSgpOiB2b2lkIHtcbiAgICB0aGlzLnN1cmdlQWN0aXZlID0gdHJ1ZTtcbiAgICB0aGlzLnN1cmdlUmVtYWluaW5nRXFzID0gMyArICh0aGlzLmhhc1BhcnQoJ2hhcm1vbmljX3Jlc29uYXRvcicpID8gMSA6IDApO1xuICAgIHRoaXMuc3BhcmtzICs9IDEgKyAodGhpcy5oYXNQYXJ0KCdxdWFudHVtX2NvaWwnKSA/IDEgOiAwKTtcbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdzdXJnZV9jaGltZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuXG4gICAgLy8gVW5sb2NrIG5leHQgY3VzdG9tIGdlYXIgcGFydCBpZiBhbnkgcmVtYWluXG4gICAgY29uc3QgbmV4dExvY2tlZCA9IENVU1RPTV9HRUFSX1BBUlRTLmZpbmQoKHApID0+ICF0aGlzLnVubG9ja2VkUGFydHMuaW5jbHVkZXMocC5pZCkpO1xuICAgIGxldCB1bmxvY2tNc2cgPSAnQ2xvY2t3b3JrIHJoeXRobSBhY2NlbGVyYXRlZCBcdTAwQjcgMlx1MDBENyBTY29yZSBNdWx0aXBsaWVyIGFjdGl2ZSEnO1xuICAgIGlmIChuZXh0TG9ja2VkKSB7XG4gICAgICB0aGlzLnVubG9ja2VkUGFydHMucHVzaChuZXh0TG9ja2VkLmlkKTtcbiAgICAgIHVubG9ja01zZyA9IGBVbmxvY2tlZCBcIiR7bmV4dExvY2tlZC5uYW1lfVwiICgke25leHRMb2NrZWQuYm9udXNUYWd9KSEgT3BlbiBFbmdpbmUgQmF5IHRvIGluc3RhbGwuYDtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3NjZW5lOnNhdmVQYXJ0cycsIHtcbiAgICAgICAgdW5sb2NrZWRQYXJ0czogWy4uLnRoaXMudW5sb2NrZWRQYXJ0c10sXG4gICAgICAgIGluc3RhbGxlZFBhcnRzOiBbLi4udGhpcy5pbnN0YWxsZWRQYXJ0c10sXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLnJlZnJlc2hDdXN0b21Tb2NrZXRzKCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6YmFubmVyJywge1xuICAgICAga2luZDogJ3N1cmdlJyxcbiAgICAgIHRpdGxlOiAnXHUyNkExIEVORVJHWSBTVVJHRSBFTkdBR0VEIScsXG4gICAgICBib2R5OiB1bmxvY2tNc2csXG4gICAgICB0dGxNczogNTIwMCxcbiAgICB9IHNhdGlzZmllcyBCYW5uZXJTcGVjKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlT3ZlcmxvYWQoZ2VhcjogR2Vhck5vZGUsIHJlc3VsdDogUmV0dXJuVHlwZTx0eXBlb2YgYXBwbHlSdWxlVG9FeHByPik6IHZvaWQge1xuICAgIHRoaXMub3ZlcmxvYWRzICs9IDE7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIGlmICghdGhpcy5zdXJnZUFjdGl2ZSkge1xuICAgICAgdGhpcy5zdXJnZUNoYXJnZSA9IE1hdGgubWF4KDAsIHRoaXMuc3VyZ2VDaGFyZ2UgLSAxKTtcbiAgICB9XG5cbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdvdmVybG9hZF9zdGVhbScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgIHRoaXMuY2FtZXJhcy5tYWluLnNoYWtlKDIyMCwgMC4wMDgpO1xuXG4gICAgLy8gUGhhc2VyIDQgc2FmZSBjcmltc29uIG92ZXJsb2FkIGZsYXNoXG4gICAgZ2Vhci5zcHJpdGUuc2V0VGludCgweGZmM2IzMCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5GSUxMKTtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoMzQwLCAoKSA9PiB7XG4gICAgICBpZiAoZ2Vhci5zcHJpdGUuc2NlbmUpIHtcbiAgICAgICAgZ2Vhci5zcHJpdGUuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICAvLyBTdGVhbSBwcmVzc3VyZSBidXJzdFxuICAgIHRoaXMuc3Bhd25TcGFya3MoZ2Vhci5jb250YWluZXIueCwgZ2Vhci5jb250YWluZXIueSwgMHhkY2U3ZjUsIDIyLCB0cnVlKTtcbiAgICB0aGlzLnNwYXduU3BhcmtzKGdlYXIuY29udGFpbmVyLngsIGdlYXIuY29udGFpbmVyLnksIDB4ZmY1YTM2LCAxMiwgZmFsc2UpO1xuXG4gICAgLy8gU2hvdyBlZHVjYXRpb25hbCBleHBhbmRlZC1mb3JtIGNvcnJlY3Rpb24gYmFubmVyXG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6YmFubmVyJywge1xuICAgICAga2luZDogJ292ZXJsb2FkJyxcbiAgICAgIHRpdGxlOiByZXN1bHQub3ZlcmxvYWRUaXRsZSA/PyAnR0VBUiBPVkVSTE9BRCEnLFxuICAgICAgYm9keTogcmVzdWx0Lm92ZXJsb2FkUmVhc29uID8/ICdSdWxlIG1pc21hdGNoIScsXG4gICAgICBtYXRoOiBgRXhwYW5kZWQgRm9ybTogJHtyZXN1bHQuZXhwYW5kZWRDb3JyZWN0aW9uID8/ICcnfWAsXG4gICAgICB0dGxNczogNjUwMCxcbiAgICB9IHNhdGlzZmllcyBCYW5uZXJTcGVjKTtcblxuICAgIC8vIFNodWZmbGUgbmVhcmJ5IGdlYXJzIHVubGVzcyBQcmVzc3VyZSBEYW1wZXIgY3VzdG9tIHBhcnQgaXMgaW5zdGFsbGVkXG4gICAgaWYgKCF0aGlzLmhhc1BhcnQoJ3ByZXNzdXJlX2RhbXBlcicpKSB7XG4gICAgICB0aGlzLnNodWZmbGVOZWFyYnlHZWFycyhnZWFyLnJ1bGUpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNwYXduRmxvYXRpbmdUZXh0KGdlYXIuY29udGFpbmVyLngsIGdlYXIuY29udGFpbmVyLnkgLSA0NCwgJ0RBTVBFUiBBQlNPUkJFRCBTSFVGRkxFJywgJyMzNGY1OWEnKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaHVmZmxlTmVhcmJ5R2VhcnMob3ZlcmxvYWRlZFJ1bGU6IFJ1bGVUeXBlKTogdm9pZCB7XG4gICAgY29uc3QgYWxsTm9kZXMgPSBBcnJheS5mcm9tKHRoaXMuZ2Vhck5vZGVzLnZhbHVlcygpKTtcbiAgICBjb25zdCBvdGhlcnMgPSBhbGxOb2Rlcy5maWx0ZXIoKG4pID0+IG4ucnVsZSAhPT0gb3ZlcmxvYWRlZFJ1bGUpO1xuICAgIGNvbnN0IGEgPSBvdGhlcnNbTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogb3RoZXJzLmxlbmd0aCldO1xuICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2Vhck5vZGVzLmdldChvdmVybG9hZGVkUnVsZSkhO1xuICAgIGlmICghYSB8fCAhdGFyZ2V0KSByZXR1cm47XG5cbiAgICBjb25zdCB0bXBTbG90ID0gdGFyZ2V0LnNsb3RJbmRleDtcbiAgICB0YXJnZXQuc2xvdEluZGV4ID0gYS5zbG90SW5kZXg7XG4gICAgYS5zbG90SW5kZXggPSB0bXBTbG90O1xuXG4gICAgZm9yIChjb25zdCBuIG9mIFt0YXJnZXQsIGFdKSB7XG4gICAgICBjb25zdCBkZXN0ID0gdGhpcy5nZWFyU2xvdHNbbi5zbG90SW5kZXhdO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogbi5jb250YWluZXIsXG4gICAgICAgIHg6IGRlc3QueCxcbiAgICAgICAgeTogZGVzdC55LFxuICAgICAgICBkdXJhdGlvbjogNDIwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyB1c2VFeHBhbmRlZENsdWUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCd1aV9jbGljaycpO1xuICAgIGNvbnN0IGNsdWUgPSBidWlsZEV4cGFuZGVkQ2x1ZSh0aGlzLmN1cnJlbnRFeHByKTtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzY2VuZTpiYW5uZXInLCB7XG4gICAgICBraW5kOiAnY2x1ZScsXG4gICAgICB0aXRsZTogJ0VYUEFOREVEIE1VTFRJUExJQ0FUSU9OIENMVUU6JyxcbiAgICAgIGJvZHk6ICdCcmVhayBwb3dlcnMgaW50byByZXBlYXRlZCBmYWN0b3JzIHRvIHNlZSB0aGUgcnVsZTonLFxuICAgICAgbWF0aDogY2x1ZSxcbiAgICAgIHR0bE1zOiA3MDAwLFxuICAgIH0gc2F0aXNmaWVzIEJhbm5lclNwZWMpO1xuICB9XG5cbiAgcHVibGljIHVzZUJsdWVwcmludEhpbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCd1aV9jbGljaycsIHsgcmF0ZTogMC45IH0pO1xuICAgIGNvbnN0IHZhbGlkID0gZ2V0VmFsaWRSdWxlcyh0aGlzLmN1cnJlbnRFeHByKTtcbiAgICBjb25zdCByZWMgPSB2YWxpZFswXTtcbiAgICBpZiAoIXJlYykgcmV0dXJuO1xuICAgIHRoaXMuc2NvcmUgPSBNYXRoLm1heCgwLCB0aGlzLnNjb3JlIC0gMjUpO1xuICAgIGNvbnN0IHNwZWMgPSBSVUxFX0JZX0lEW3JlY107XG4gICAgdGhpcy5idXMuZW1pdCgnc2NlbmU6YmFubmVyJywge1xuICAgICAga2luZDogJ2hpbnQnLFxuICAgICAgdGl0bGU6IGBCTFVFUFJJTlQgSElOVCAoLTI1IHB0cyk6IFVzZSAke3NwZWMubmFtZX0gR0VBUmAsXG4gICAgICBib2R5OiBgJHtzcGVjLmxhd05hbWV9IGFwcGxpZXMgdG8gdGhlIGFjdGl2ZSBzdHJlYW0uYCxcbiAgICAgIG1hdGg6IGAke3NwZWMuZm9ybXVsYX1gLFxuICAgICAgdHRsTXM6IDU1MDAsXG4gICAgfSBzYXRpc2ZpZXMgQmFubmVyU3BlYyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB1c2VRdWFudHVtU3BhcmsoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5zcGFya3MgPD0gMCkgcmV0dXJuO1xuICAgIGNvbnN0IHZhbGlkID0gZ2V0VmFsaWRSdWxlcyh0aGlzLmN1cnJlbnRFeHByKTtcbiAgICBjb25zdCByZWMgPSB2YWxpZFswXTtcbiAgICBpZiAoIXJlYykgcmV0dXJuO1xuXG4gICAgdGhpcy5zcGFya3MgLT0gMTtcbiAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdzcGFya196YXAnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB0aGlzLmNsZWFyU3BhcmtIaWdobGlnaHRzKCk7XG4gICAgY29uc3QgZ2VhciA9IHRoaXMuZ2Vhck5vZGVzLmdldChyZWMpO1xuICAgIGlmIChnZWFyKSB7XG4gICAgICBnZWFyLnNwYXJrSGlnaGxpZ2h0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5zcGFya0JlYW1SdWxlID0gcmVjO1xuICAgICAgdGhpcy5zcGFya0JlYW1UaW1lciA9IDQuNTtcbiAgICAgIHRoaXMuc3Bhd25TcGFya3MoZ2Vhci5jb250YWluZXIueCwgZ2Vhci5jb250YWluZXIueSwgMHgzOGYyZmYsIDE2LCBmYWxzZSk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgdG9nZ2xlQ3VzdG9tUGFydChwYXJ0SWQ6IHN0cmluZyk6IHZvaWQge1xuICAgIGlmICghdGhpcy51bmxvY2tlZFBhcnRzLmluY2x1ZGVzKHBhcnRJZCkpIHJldHVybjtcbiAgICBjb25zdCBpZHggPSB0aGlzLmluc3RhbGxlZFBhcnRzLmluZGV4T2YocGFydElkKTtcbiAgICBpZiAoaWR4ID49IDApIHtcbiAgICAgIHRoaXMuaW5zdGFsbGVkUGFydHMuc3BsaWNlKGlkeCwgMSk7XG4gICAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCd1aV9jbGljaycsIHsgcmF0ZTogMC44NSB9KTtcbiAgICB9IGVsc2UgaWYgKHRoaXMuaW5zdGFsbGVkUGFydHMubGVuZ3RoIDwgMykge1xuICAgICAgdGhpcy5pbnN0YWxsZWRQYXJ0cy5wdXNoKHBhcnRJZCk7XG4gICAgICB0aGlzLnNvdW5kQmFuay5wbGF5KCdnZWFyX2luc3RhbGwnLCB7IHZvbHVtZTogMC44NSB9KTtcbiAgICB9XG4gICAgdGhpcy5yZWZyZXNoQ3VzdG9tU29ja2V0cygpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3NjZW5lOnNhdmVQYXJ0cycsIHtcbiAgICAgIHVubG9ja2VkUGFydHM6IFsuLi50aGlzLnVubG9ja2VkUGFydHNdLFxuICAgICAgaW5zdGFsbGVkUGFydHM6IFsuLi50aGlzLmluc3RhbGxlZFBhcnRzXSxcbiAgICB9KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSBjbGVhclNwYXJrSGlnaGxpZ2h0cygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5nZWFyTm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIG5vZGUuc3BhcmtIaWdobGlnaHRlZCA9IGZhbHNlO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZmluZEdlYXJBdFBvaW50KHg6IG51bWJlciwgeTogbnVtYmVyKTogUnVsZVR5cGUgfCBudWxsIHtcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5nZWFyTm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGR4ID0geCAtIG5vZGUuY29udGFpbmVyLng7XG4gICAgICBjb25zdCBkeSA9IHkgLSBub2RlLmNvbnRhaW5lci55O1xuICAgICAgaWYgKGR4ICogZHggKyBkeSAqIGR5IDw9IDY2ICogNjYpIHtcbiAgICAgICAgcmV0dXJuIG5vZGUucnVsZTtcbiAgICAgIH1cbiAgICB9XG4gICAgcmV0dXJuIG51bGw7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZUhvdmVyRnJvbVBvaW50KHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuZ2Vhck5vZGVzLnZhbHVlcygpKSB7XG4gICAgICBjb25zdCBkeCA9IHggLSBub2RlLmNvbnRhaW5lci54O1xuICAgICAgY29uc3QgZHkgPSB5IC0gbm9kZS5jb250YWluZXIueTtcbiAgICAgIG5vZGUuaXNIb3ZlcmVkID0gZHggKiBkeCArIGR5ICogZHkgPD0gNjYgKiA2NjtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb2xvcjogbnVtYmVyLCBjb3VudDogbnVtYmVyLCBpc1N0ZWFtOiBib29sZWFuKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSBNYXRoLnJhbmRvbSgpICogTWF0aC5QSSAqIDI7XG4gICAgICBjb25zdCBzcGQgPSBpc1N0ZWFtID8gNDUgKyBNYXRoLnJhbmRvbSgpICogOTAgOiA3NSArIE1hdGgucmFuZG9tKCkgKiAxNzA7XG4gICAgICB0aGlzLnBhcnRpY2xlcy5wdXNoKHtcbiAgICAgICAgeCxcbiAgICAgICAgeSxcbiAgICAgICAgdng6IE1hdGguY29zKGFuZykgKiBzcGQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmcpICogc3BkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiBpc1N0ZWFtID8gMC41NSArIE1hdGgucmFuZG9tKCkgKiAwLjM1IDogMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjMsXG4gICAgICAgIHJhZGl1czogaXNTdGVhbSA/IDYgKyBNYXRoLnJhbmRvbSgpICogMTAgOiAyICsgTWF0aC5yYW5kb20oKSAqIDMsXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBpc1N0ZWFtLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkZsb2F0aW5nVGV4dCh4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvckhleDogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoeCwgeSwgdGV4dCwge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2UgTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgZm9udFNpemU6ICcxNHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiBjb2xvckhleCxcbiAgICAgICAgc3Ryb2tlOiAnIzA3MGQxNicsXG4gICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSlcbiAgICAgIC5zZXREZXB0aCgyNCk7XG5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogbGFiZWwsXG4gICAgICB5OiB5IC0gNDIsXG4gICAgICBhbHBoYTogMCxcbiAgICAgIGR1cmF0aW9uOiAxMzUwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4gbGFiZWwuZGVzdHJveSgpLFxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKGR0U2VjOiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5pc1BhdXNlZCkgcmV0dXJuO1xuICAgIHRoaXMuYW1iaWVudFRpbWUgKz0gZHRTZWM7XG5cbiAgICAvLyBSaHl0aG0gYm9udXMgdGltZXJcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5pc1RyYW5zaXRpb25pbmdFcSkge1xuICAgICAgdGhpcy5yaHl0aG1SZW1haW5pbmcgPSBNYXRoLm1heCgwLCB0aGlzLnJoeXRobVJlbWFpbmluZyAtIGR0U2VjKTtcbiAgICB9XG5cbiAgICAvLyBSb3RhdGUgZ2VhcnNcbiAgICBjb25zdCBzdXJnZVNwZWVkID0gdGhpcy5zdXJnZUFjdGl2ZSA/IDIuMTUgOiAxLjA7XG4gICAgZm9yIChjb25zdCBub2RlIG9mIHRoaXMuZ2Vhck5vZGVzLnZhbHVlcygpKSB7XG4gICAgICBub2RlLmJvb3N0U3BpbiA9IE1hdGgubWF4KDAsIG5vZGUuYm9vc3RTcGluIC0gZHRTZWMgKiA4KTtcbiAgICAgIGNvbnN0IGhvdmVyQm9vc3QgPSBub2RlLmlzSG92ZXJlZCA/IDEuOCA6IDEuMDtcbiAgICAgIG5vZGUuc3ByaXRlLnJvdGF0aW9uICs9IChub2RlLnNwaW5TcGVlZCAqIHN1cmdlU3BlZWQgKiBob3ZlckJvb3N0ICsgTWF0aC5zaWduKG5vZGUuc3BpblNwZWVkKSAqIG5vZGUuYm9vc3RTcGluKSAqIGR0U2VjO1xuXG4gICAgICBjb25zdCB0YXJnZXRTY2FsZSA9IG5vZGUuYmFzZVNjYWxlICogKG5vZGUuaXNIb3ZlcmVkIHx8IG5vZGUuc3BhcmtIaWdobGlnaHRlZCA/IDEuMDkgOiAxLjApO1xuICAgICAgbm9kZS5zcHJpdGUuc2V0U2NhbGUoUGhhc2VyLk1hdGguTGluZWFyKG5vZGUuc3ByaXRlLnNjYWxlWCwgdGFyZ2V0U2NhbGUsIE1hdGgubWluKDEsIGR0U2VjICogMTIpKSk7XG5cbiAgICAgIGNvbnN0IGhhbG9BbHBoYSA9IG5vZGUuc3BhcmtIaWdobGlnaHRlZFxuICAgICAgICA/IDAuNDUgKyAwLjMgKiBNYXRoLnNpbih0aGlzLmFtYmllbnRUaW1lICogMTIpXG4gICAgICAgIDogbm9kZS5pc0hvdmVyZWRcbiAgICAgICAgICA/IDAuMjhcbiAgICAgICAgICA6IDAuMTtcbiAgICAgIG5vZGUuaGFsby5zZXRGaWxsU3R5bGUoUlVMRV9CWV9JRFtub2RlLnJ1bGVdLmNvbG9ySW50LCBoYWxvQWxwaGEpO1xuICAgIH1cblxuICAgIC8vIFJvdGF0ZSBPdXRwdXQgQ29yZSAmIEN1c3RvbSBHZWFyc1xuICAgIHRoaXMuY29yZVNwcml0ZS5yb3RhdGlvbiArPSAodGhpcy5zdXJnZUFjdGl2ZSA/IDEuMTUgOiAwLjQ1KSAqIGR0U2VjO1xuICAgIHRoaXMuY29yZVB1bHNlID0gTWF0aC5tYXgoMCwgdGhpcy5jb3JlUHVsc2UgLSBkdFNlYyAqIDIuMik7XG4gICAgdGhpcy5jdXN0b21Tb2NrZXRzLmZvckVhY2goKHNvY2ssIGkpID0+IHtcbiAgICAgIGlmIChzb2NrLmdlYXJTcHJpdGUudmlzaWJsZSkge1xuICAgICAgICBzb2NrLmdlYXJTcHJpdGUucm90YXRpb24gKz0gKGkgJSAyID09PSAwID8gMSA6IC0xKSAqICh0aGlzLnN1cmdlQWN0aXZlID8gMS44IDogMC44KSAqIGR0U2VjO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gU3BhcmsgYmVhbSB0aW1lclxuICAgIGlmICh0aGlzLnNwYXJrQmVhbVRpbWVyID4gMCkge1xuICAgICAgdGhpcy5zcGFya0JlYW1UaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuc3BhcmtCZWFtVGltZXIgLSBkdFNlYyk7XG4gICAgICBpZiAodGhpcy5zcGFya0JlYW1UaW1lciA9PT0gMCkge1xuICAgICAgICB0aGlzLnNwYXJrQmVhbVJ1bGUgPSBudWxsO1xuICAgICAgICB0aGlzLmNsZWFyU3BhcmtIaWdobGlnaHRzKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGVuZXJneSBwdWxzZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wdWxzZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHAgPSB0aGlzLnB1bHNlc1tpXTtcbiAgICAgIHAudCArPSBwLnNwZWVkICogZHRTZWM7XG4gICAgICBpZiAocC50ID49IDEpIHtcbiAgICAgICAgdGhpcy5wdWxzZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwYXJ0aWNsZXNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5wYXJ0aWNsZXMubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHB0ID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwdC5saWZlICs9IGR0U2VjO1xuICAgICAgcHQueCArPSBwdC52eCAqIGR0U2VjO1xuICAgICAgcHQueSArPSBwdC52eSAqIGR0U2VjO1xuICAgICAgcHQudnggKj0gMC45NjtcbiAgICAgIHB0LnZ5ICo9IDAuOTY7XG4gICAgICBpZiAocHQubGlmZSA+PSBwdC5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLmRyYXdEeW5hbWljQ29uZHVpdHMoKTtcbiAgICB0aGlzLmRyYXdFbWl0dGVyUmluZygpO1xuICAgIHRoaXMuZHJhd0Z4TGF5ZXIoKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oMC4wNSwgZGVsdGEgLyAxMDAwKTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAvLyBLZWVwIEhVRCByaHl0aG0gYmFyIHNtb290aFxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0R5bmFtaWNDb25kdWl0cygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5jb25kdWl0R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIGNvbnN0IHBpcGVDb2xvciA9IHRoaXMuc3VyZ2VBY3RpdmUgPyAweGZmYWUzNCA6IDB4MjY1MjZkO1xuICAgIGNvbnN0IGdsb3dDb2xvciA9IHRoaXMuc3VyZ2VBY3RpdmUgPyAweDM4ZjJmZiA6IDB4MzhmMmZmO1xuICAgIGNvbnN0IGdsb3dBbHBoYSA9IHRoaXMuc3VyZ2VBY3RpdmUgPyAwLjU1ICsgMC4yNSAqIE1hdGguc2luKHRoaXMuYW1iaWVudFRpbWUgKiA2KSA6IDAuMjI7XG5cbiAgICAvLyBNYWluIGhvcml6b250YWwgY29uZHVpdCBzcGluZTogRW1pdHRlciAtPiBIdWIgLT4gT3V0cHV0IENvcmVcbiAgICBnLmxpbmVTdHlsZSg4LCAweDEwMWMyYywgMC45NSk7XG4gICAgZy5saW5lQmV0d2Vlbih0aGlzLmVtaXR0ZXJQb3MueCwgdGhpcy5lbWl0dGVyUG9zLnksIHRoaXMuY29yZVBvcy54LCB0aGlzLmNvcmVQb3MueSk7XG4gICAgZy5saW5lU3R5bGUoMywgcGlwZUNvbG9yLCAwLjg1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuZW1pdHRlclBvcy54LCB0aGlzLmVtaXR0ZXJQb3MueSwgdGhpcy5jb3JlUG9zLngsIHRoaXMuY29yZVBvcy55KTtcblxuICAgIC8vIEJyYW5jaCBjb25kdWl0cyBmcm9tIEh1YiB0byBlYWNoIG9mIHRoZSA1IFJ1bGUgR2VhcnNcbiAgICBmb3IgKGNvbnN0IG5vZGUgb2YgdGhpcy5nZWFyTm9kZXMudmFsdWVzKCkpIHtcbiAgICAgIGNvbnN0IGd4ID0gbm9kZS5jb250YWluZXIueDtcbiAgICAgIGNvbnN0IGd5ID0gbm9kZS5jb250YWluZXIueTtcbiAgICAgIGNvbnN0IHNwZWMgPSBSVUxFX0JZX0lEW25vZGUucnVsZV07XG4gICAgICBnLmxpbmVTdHlsZSg2LCAweDBlMTgyNiwgMC45KTtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5odWJQb3MueCwgdGhpcy5odWJQb3MueSwgZ3gsIGd5KTtcbiAgICAgIGcubGluZVN0eWxlKDIsIHNwZWMuY29sb3JJbnQsIG5vZGUuaXNIb3ZlcmVkIHx8IG5vZGUuc3BhcmtIaWdobGlnaHRlZCA/IDAuOSA6IDAuMzUpO1xuICAgICAgZy5saW5lQmV0d2Vlbih0aGlzLmh1YlBvcy54LCB0aGlzLmh1YlBvcy55LCBneCwgZ3kpO1xuICAgIH1cblxuICAgIC8vIENlbnRyYWwgYnJhc3MgY29uZHVpdCBodWIgbm9kZVxuICAgIGcuZmlsbFN0eWxlKDB4MTMyMDMyLCAxKTtcbiAgICBnLmZpbGxDaXJjbGUodGhpcy5odWJQb3MueCwgdGhpcy5odWJQb3MueSwgMjApO1xuICAgIGcubGluZVN0eWxlKDMsIHRoaXMuc3VyZ2VBY3RpdmUgPyAweGZmYWUzNCA6IDB4YzY5MzNkLCAwLjk1KTtcbiAgICBnLnN0cm9rZUNpcmNsZSh0aGlzLmh1YlBvcy54LCB0aGlzLmh1YlBvcy55LCAyMCk7XG4gICAgZy5maWxsU3R5bGUoZ2xvd0NvbG9yLCAwLjQ1ICsgMC4zICogTWF0aC5zaW4odGhpcy5hbWJpZW50VGltZSAqIDQpKTtcbiAgICBnLmZpbGxDaXJjbGUodGhpcy5odWJQb3MueCwgdGhpcy5odWJQb3MueSwgOCk7XG5cbiAgICAvLyBGbG93aW5nIGFtYmllbnQgZW5lcmd5IGJlYWRzIGFsb25nIHRoZSBtYWluIHNwaW5lXG4gICAgY29uc3QgZmxvd1NwZWVkID0gdGhpcy5zdXJnZUFjdGl2ZSA/IDAuNTUgOiAwLjI1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBwaGFzZSA9ICh0aGlzLmFtYmllbnRUaW1lICogZmxvd1NwZWVkICsgaSAqIDAuMjUpICUgMTtcbiAgICAgIGNvbnN0IHB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuZW1pdHRlclBvcy54LCB0aGlzLmNvcmVQb3MueCwgcGhhc2UpO1xuICAgICAgY29uc3QgcHkgPSB0aGlzLmVtaXR0ZXJQb3MueTtcbiAgICAgIGcuZmlsbFN0eWxlKGdsb3dDb2xvciwgZ2xvd0FscGhhKTtcbiAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIHRoaXMuc3VyZ2VBY3RpdmUgPyA1IDogMy41KTtcbiAgICB9XG5cbiAgICAvLyBTdXJnZSBib3JkZXIgaWxsdW1pbmF0aW9uXG4gICAgdGhpcy5zdXJnZUJvcmRlckdmeC5jbGVhcigpO1xuICAgIGlmICh0aGlzLnN1cmdlQWN0aXZlKSB7XG4gICAgICBjb25zdCBhID0gMC4zNSArIDAuMjUgKiBNYXRoLnNpbih0aGlzLmFtYmllbnRUaW1lICogNyk7XG4gICAgICB0aGlzLnN1cmdlQm9yZGVyR2Z4LmxpbmVTdHlsZSg2LCAweDM4ZjJmZiwgYSk7XG4gICAgICB0aGlzLnN1cmdlQm9yZGVyR2Z4LnN0cm9rZVJlY3QoOCwgOCwgdGhpcy5ib2FyZFcgLSAxNiwgdGhpcy5ib2FyZEggLSAxNik7XG4gICAgICB0aGlzLnN1cmdlQm9yZGVyR2Z4LmxpbmVTdHlsZSgyLCAweGZmYWUzNCwgYSArIDAuMik7XG4gICAgICB0aGlzLnN1cmdlQm9yZGVyR2Z4LnN0cm9rZVJlY3QoMTQsIDE0LCB0aGlzLmJvYXJkVyAtIDI4LCB0aGlzLmJvYXJkSCAtIDI4KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdFbWl0dGVyUmluZygpOiB2b2lkIHtcbiAgICBjb25zdCBnID0gdGhpcy5lbWl0dGVyUmluZ0dmeDtcbiAgICBnLmNsZWFyKCk7XG4gICAgY29uc3QgcHVsc2UgPSAxICsgMC4wNiAqIE1hdGguc2luKHRoaXMuYW1iaWVudFRpbWUgKiA1KTtcbiAgICBnLmZpbGxTdHlsZSgweDBiMTYyNiwgMC45Mik7XG4gICAgZy5maWxsQ2lyY2xlKDAsIDAsIDQ4KTtcbiAgICBnLmxpbmVTdHlsZSgzLCAweGM2OTMzZCwgMC45KTtcbiAgICBnLnN0cm9rZUNpcmNsZSgwLCAwLCA1MCk7XG4gICAgZy5saW5lU3R5bGUoMi41LCB0aGlzLnN1cmdlQWN0aXZlID8gMHhmZmFlMzQgOiAweDM4ZjJmZiwgMC44NSk7XG4gICAgZy5zdHJva2VDaXJjbGUoMCwgMCwgNDIgKiBwdWxzZSk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdGeExheWVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmZ4R2Z4O1xuICAgIGcuY2xlYXIoKTtcblxuICAgIC8vIFF1YW50dW0gU3BhcmsgbGlnaHRuaW5nIGFyY1xuICAgIGlmICh0aGlzLnNwYXJrQmVhbVJ1bGUpIHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZ2Vhck5vZGVzLmdldCh0aGlzLnNwYXJrQmVhbVJ1bGUpO1xuICAgICAgaWYgKHRhcmdldCkge1xuICAgICAgICBjb25zdCB4MSA9IHRoaXMuZW1pdHRlclBvcy54O1xuICAgICAgICBjb25zdCB5MSA9IHRoaXMuZW1pdHRlclBvcy55O1xuICAgICAgICBjb25zdCB4MiA9IHRhcmdldC5jb250YWluZXIueDtcbiAgICAgICAgY29uc3QgeTIgPSB0YXJnZXQuY29udGFpbmVyLnk7XG4gICAgICAgIGcubGluZVN0eWxlKDMsIDB4MzhmMmZmLCAwLjkpO1xuICAgICAgICBnLmJlZ2luUGF0aCgpO1xuICAgICAgICBnLm1vdmVUbyh4MSwgeTEpO1xuICAgICAgICBjb25zdCBzZWdzID0gNztcbiAgICAgICAgZm9yIChsZXQgaSA9IDE7IGkgPCBzZWdzOyBpKyspIHtcbiAgICAgICAgICBjb25zdCB0ID0gaSAvIHNlZ3M7XG4gICAgICAgICAgY29uc3Qgaml0dGVyID0gKE1hdGguc2luKHRoaXMuYW1iaWVudFRpbWUgKiAzNSArIGkgKiAzLjEpICogMTQpO1xuICAgICAgICAgIGcubGluZVRvKFBoYXNlci5NYXRoLkxpbmVhcih4MSwgeDIsIHQpLCBQaGFzZXIuTWF0aC5MaW5lYXIoeTEsIHkyLCB0KSArIGppdHRlcik7XG4gICAgICAgIH1cbiAgICAgICAgZy5saW5lVG8oeDIsIHkyKTtcbiAgICAgICAgZy5zdHJva2VQYXRoKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gQWN0aXZlIGVuZXJneSBwdWxzZXNcbiAgICBmb3IgKGNvbnN0IHAgb2YgdGhpcy5wdWxzZXMpIHtcbiAgICAgIGNvbnN0IHB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHAuZnJvbVgsIHAudG9YLCBwLnQpO1xuICAgICAgY29uc3QgcHkgPSBQaGFzZXIuTWF0aC5MaW5lYXIocC5mcm9tWSwgcC50b1ksIHAudCk7XG4gICAgICBnLmZpbGxTdHlsZShwLmNvbG9yLCAwLjM1KTtcbiAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIDE4KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmZmZmLCAwLjk1KTtcbiAgICAgIGcuZmlsbENpcmNsZShweCwgcHksIDcpO1xuICAgIH1cblxuICAgIC8vIFBhcnRpY2xlcyAoc3BhcmtzICYgc3RlYW0pXG4gICAgZm9yIChjb25zdCBwdCBvZiB0aGlzLnBhcnRpY2xlcykge1xuICAgICAgY29uc3QgcmF0aW8gPSAxIC0gcHQubGlmZSAvIHB0Lm1heExpZmU7XG4gICAgICBpZiAocHQuaXNTdGVhbSkge1xuICAgICAgICBnLmZpbGxTdHlsZShwdC5jb2xvciwgcmF0aW8gKiAwLjQ1KTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB0LngsIHB0LnksIHB0LnJhZGl1cyAqICgxLjggLSByYXRpbyAqIDAuOCkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZy5maWxsU3R5bGUocHQuY29sb3IsIHJhdGlvKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB0LngsIHB0LnksIHB0LnJhZGl1cyAqIHJhdGlvKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UGF1c2VkKHBhdXNlZDogYm9vbGVhbik6IHZvaWQge1xuICAgIHRoaXMuaXNQYXVzZWQgPSBwYXVzZWQ7XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgc2NvcmU6IHRoaXMuc2NvcmUsXG4gICAgICBsaXZlczogMyxcbiAgICAgIHNvbHZlZDogdGhpcy5zb2x2ZWQsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgdGllcjogdGhpcy5jdXJyZW50RXE/LnRpZXIgPz8gMSxcbiAgICAgIHN1cmdlQ2hhcmdlOiB0aGlzLnN1cmdlQ2hhcmdlLFxuICAgICAgc3VyZ2VBY3RpdmU6IHRoaXMuc3VyZ2VBY3RpdmUsXG4gICAgICBzdXJnZU11bHRpcGxpZXI6IHRoaXMuc3VyZ2VBY3RpdmUgPyAyIDogMSxcbiAgICAgIHNwYXJrczogdGhpcy5zcGFya3MsXG4gICAgICByaHl0aG1SZW1haW5pbmc6IE51bWJlcih0aGlzLnJoeXRobVJlbWFpbmluZy50b0ZpeGVkKDIpKSxcbiAgICAgIHJoeXRobUR1cmF0aW9uOiB0aGlzLnJoeXRobUR1cmF0aW9uLFxuICAgICAgY3VycmVudEV4cHI6IHRoaXMuY3VycmVudEV4cHIgPyBmb3JtYXRFeHByKHRoaXMuY3VycmVudEV4cHIpIDogJycsXG4gICAgICB0YXJnZXRFeHByOiB0aGlzLmN1cnJlbnRFcT8udGFyZ2V0VGV4dCA/PyAnJyxcbiAgICAgIHZhbGlkUnVsZXM6IHRoaXMuY3VycmVudEV4cHIgPyBnZXRWYWxpZFJ1bGVzKHRoaXMuY3VycmVudEV4cHIpIDogW10sXG4gICAgICB1bmxvY2tlZFBhcnRzOiBbLi4udGhpcy51bmxvY2tlZFBhcnRzXSxcbiAgICAgIGluc3RhbGxlZFBhcnRzOiBbLi4udGhpcy5pbnN0YWxsZWRQYXJ0c10sXG4gICAgICBtdXRlZDogdGhpcy5zb3VuZEJhbms/LmlzTXV0ZWQoKSA/PyBmYWxzZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuZW1pdHRlclBvcy54KSxcbiAgICAgICAgeTogTWF0aC5yb3VuZCh0aGlzLmVtaXR0ZXJQb3MueSksXG4gICAgICAgIG92ZXJsb2FkczogdGhpcy5vdmVybG9hZHMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZTp1cGRhdGUnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBDdXN0b21HZWFyUGFydCwgUnVsZUdlYXJTcGVjLCBSdWxlVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFJVTEVfR0VBUlM6IFJ1bGVHZWFyU3BlY1tdID0gW1xuICB7XG4gICAgaWQ6ICdtZXJnZXInLFxuICAgIG5hbWU6ICdNRVJHRVInLFxuICAgIGxhd05hbWU6ICdQcm9kdWN0IFJ1bGUnLFxuICAgIGZvcm11bGE6ICd4XHUxRDQzIFx1MDBCNyB4XHUxRDQ3IFx1MjE5MiB4XHUxRDQzXHUyMDdBXHUxRDQ3JyxcbiAgICBrZXlOdW06IDEsXG4gICAgY29sb3JIZXg6ICcjMzhmMmZmJyxcbiAgICBjb2xvckludDogMHgzOGYyZmYsXG4gICAgc3ByaXRlS2V5OiAnZ2Vhcl9tZXJnZXInLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9nZWFyX21lcmdlci5wbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGxpdHRlcicsXG4gICAgbmFtZTogJ1NQTElUVEVSJyxcbiAgICBsYXdOYW1lOiAnUXVvdGllbnQgUnVsZScsXG4gICAgZm9ybXVsYTogJ3hcdTFENDMgXHUwMEY3IHhcdTFENDcgXHUyMTkyIHhcdTFENDNcdTIwN0JcdTFENDcnLFxuICAgIGtleU51bTogMixcbiAgICBjb2xvckhleDogJyNmZmFlMzQnLFxuICAgIGNvbG9ySW50OiAweGZmYWUzNCxcbiAgICBzcHJpdGVLZXk6ICdnZWFyX3NwbGl0dGVyJyxcbiAgICBzcHJpdGVQYXRoOiAnYXNzZXRzL3Nwcml0ZXMvZ2Vhcl9zcGxpdHRlci5wbmcnLFxuICB9LFxuICB7XG4gICAgaWQ6ICdwb3dlcicsXG4gICAgbmFtZTogJ1BPV0VSJyxcbiAgICBsYXdOYW1lOiAnUG93ZXIgb2YgYSBQb3dlcicsXG4gICAgZm9ybXVsYTogJyh4XHUxRDQzKVx1MUQ0NyBcdTIxOTIgeFx1MUQ0M1x1MDBCN1x1MUQ0NycsXG4gICAga2V5TnVtOiAzLFxuICAgIGNvbG9ySGV4OiAnI2ZmNGZkOCcsXG4gICAgY29sb3JJbnQ6IDB4ZmY0ZmQ4LFxuICAgIHNwcml0ZUtleTogJ2dlYXJfcG93ZXInLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9nZWFyX3Bvd2VyLnBuZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ2ludmVydGVyJyxcbiAgICBuYW1lOiAnSU5WRVJURVInLFxuICAgIGxhd05hbWU6ICdOZWdhdGl2ZSBFeHBvbmVudCcsXG4gICAgZm9ybXVsYTogJ3hcdTIwN0JcdTFENDMgXHUyMTk0IDEveFx1MUQ0MycsXG4gICAga2V5TnVtOiA0LFxuICAgIGNvbG9ySGV4OiAnIzM0ZjU5YScsXG4gICAgY29sb3JJbnQ6IDB4MzRmNTlhLFxuICAgIHNwcml0ZUtleTogJ2dlYXJfaW52ZXJ0ZXInLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9nZWFyX2ludmVydGVyLnBuZycsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3plcm8nLFxuICAgIG5hbWU6ICdaRVJPJyxcbiAgICBsYXdOYW1lOiAnWmVybyBFeHBvbmVudCcsXG4gICAgZm9ybXVsYTogJ3hcdTIwNzAgXHUyMTkyIDEnLFxuICAgIGtleU51bTogNSxcbiAgICBjb2xvckhleDogJyNjNThjZmYnLFxuICAgIGNvbG9ySW50OiAweGM1OGNmZixcbiAgICBzcHJpdGVLZXk6ICdnZWFyX3plcm8nLFxuICAgIHNwcml0ZVBhdGg6ICdhc3NldHMvc3ByaXRlcy9nZWFyX3plcm8ucG5nJyxcbiAgfSxcbl07XG5cbmV4cG9ydCBjb25zdCBSVUxFX0JZX0lEOiBSZWNvcmQ8UnVsZVR5cGUsIFJ1bGVHZWFyU3BlYz4gPSBSVUxFX0dFQVJTLnJlZHVjZShcbiAgKGFjYywgaXRlbSkgPT4ge1xuICAgIGFjY1tpdGVtLmlkXSA9IGl0ZW07XG4gICAgcmV0dXJuIGFjYztcbiAgfSxcbiAge30gYXMgUmVjb3JkPFJ1bGVUeXBlLCBSdWxlR2VhclNwZWM+LFxuKTtcblxuZXhwb3J0IGNvbnN0IENVU1RPTV9HRUFSX1BBUlRTOiBDdXN0b21HZWFyUGFydFtdID0gW1xuICB7XG4gICAgaWQ6ICdvdmVyY2xvY2tfY2FwJyxcbiAgICBuYW1lOiAnT3ZlcmNsb2NrIENhcGFjaXRvcicsXG4gICAgZWZmZWN0OiAnQW1wbGlmaWVzIGVxdWF0aW9uIGNvbXBsZXRpb24gc2NvcmUgYnkgKzI1JS4nLFxuICAgIGJvbnVzVGFnOiAnKzI1JSBTQ09SRScsXG4gICAgY29sb3JIZXg6ICcjMzhmMmZmJyxcbiAgICBjb2xvckludDogMHgzOGYyZmYsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3ByZXNzdXJlX2RhbXBlcicsXG4gICAgbmFtZTogJ1ByZXNzdXJlIERhbXBlcicsXG4gICAgZWZmZWN0OiAnQWJzb3JicyBvdmVybG9hZCBzaG9ja3dhdmVzIHNvIGdlYXJzIGRvIG5vdCBzaHVmZmxlLicsXG4gICAgYm9udXNUYWc6ICdOTyBTSFVGRkxFJyxcbiAgICBjb2xvckhleDogJyMzNGY1OWEnLFxuICAgIGNvbG9ySW50OiAweDM0ZjU5YSxcbiAgfSxcbiAge1xuICAgIGlkOiAncXVhbnR1bV9jb2lsJyxcbiAgICBuYW1lOiAnUXVhbnR1bSBTcGFyayBDb2lsJyxcbiAgICBlZmZlY3Q6ICdHcmFudHMgKzEgYm9udXMgUXVhbnR1bSBTcGFyayBvbiBldmVyeSBFbmVyZ3kgU3VyZ2UuJyxcbiAgICBib251c1RhZzogJysxIFNQQVJLJyxcbiAgICBjb2xvckhleDogJyNmZjRmZDgnLFxuICAgIGNvbG9ySW50OiAweGZmNGZkOCxcbiAgfSxcbiAge1xuICAgIGlkOiAnY2hyb25vX2ZseXdoZWVsJyxcbiAgICBuYW1lOiAnQ2hyb25vIEZseXdoZWVsJyxcbiAgICBlZmZlY3Q6ICdFeHRlbmRzIHRoZSBjbG9ja3dvcmsgcmh5dGhtIGJvbnVzIHRpbWVyIGJ5ICs2IHNlY29uZHMuJyxcbiAgICBib251c1RhZzogJys2cyBSSFlUSE0nLFxuICAgIGNvbG9ySGV4OiAnI2ZmYWUzNCcsXG4gICAgY29sb3JJbnQ6IDB4ZmZhZTM0LFxuICB9LFxuICB7XG4gICAgaWQ6ICdoYXJtb25pY19yZXNvbmF0b3InLFxuICAgIG5hbWU6ICdIYXJtb25pYyBSZXNvbmF0b3InLFxuICAgIGVmZmVjdDogJ0V4dGVuZHMgRW5lcmd5IFN1cmdlIGR1cmF0aW9uIGJ5ICsxIGV4dHJhIHNvbHZlZCBlcXVhdGlvbi4nLFxuICAgIGJvbnVzVGFnOiAnKzEgU1VSR0UgRVEnLFxuICAgIGNvbG9ySGV4OiAnI2M1OGNmZicsXG4gICAgY29sb3JJbnQ6IDB4YzU4Y2ZmLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBSVUxFX0JZX0lEIH0gZnJvbSAnLi4vZGF0YS9wYXJ0cyc7XG5pbXBvcnQgdHlwZSB7IEVxdWF0aW9uU3BlYywgRXhwck5vZGUsIFJ1bGVTdGVwUmVzdWx0LCBSdWxlVHlwZSB9IGZyb20gJy4uL3R5cGVzJztcblxuY29uc3QgU1VQRVJTQ1JJUFRTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICAnLSc6ICdcdTIwN0InLFxuICAnMCc6ICdcdTIwNzAnLFxuICAnMSc6ICdcdTAwQjknLFxuICAnMic6ICdcdTAwQjInLFxuICAnMyc6ICdcdTAwQjMnLFxuICAnNCc6ICdcdTIwNzQnLFxuICAnNSc6ICdcdTIwNzUnLFxuICAnNic6ICdcdTIwNzYnLFxuICAnNyc6ICdcdTIwNzcnLFxuICAnOCc6ICdcdTIwNzgnLFxuICAnOSc6ICdcdTIwNzknLFxufTtcblxuZXhwb3J0IGZ1bmN0aW9uIHRvU3VwZXJzY3JpcHQobjogbnVtYmVyKTogc3RyaW5nIHtcbiAgcmV0dXJuIFN0cmluZyhuKVxuICAgIC5zcGxpdCgnJylcbiAgICAubWFwKChjaCkgPT4gU1VQRVJTQ1JJUFRTW2NoXSA/PyBjaClcbiAgICAuam9pbignJyk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRFeHByKG5vZGU6IEV4cHJOb2RlLCBwYXJlbnRQcmVjZWRlbmNlID0gMCk6IHN0cmluZyB7XG4gIHN3aXRjaCAobm9kZS5raW5kKSB7XG4gICAgY2FzZSAnb25lJzpcbiAgICAgIHJldHVybiAnMSc7XG4gICAgY2FzZSAncG93JzpcbiAgICAgIHJldHVybiBub2RlLmV4cCA9PT0gMSA/IG5vZGUuYmFzZSA6IGAke25vZGUuYmFzZX0ke3RvU3VwZXJzY3JpcHQobm9kZS5leHApfWA7XG4gICAgY2FzZSAncmVjaXAnOiB7XG4gICAgICBjb25zdCBpbm5lclN0ciA9XG4gICAgICAgIG5vZGUuaW5uZXIua2luZCA9PT0gJ211bCcgfHwgbm9kZS5pbm5lci5raW5kID09PSAnZGl2J1xuICAgICAgICAgID8gYCgke2Zvcm1hdEV4cHIobm9kZS5pbm5lciwgMCl9KWBcbiAgICAgICAgICA6IGZvcm1hdEV4cHIobm9kZS5pbm5lciwgMik7XG4gICAgICByZXR1cm4gYDEgLyAke2lubmVyU3RyfWA7XG4gICAgfVxuICAgIGNhc2UgJ25lc3RlZCc6IHtcbiAgICAgIGNvbnN0IGlubmVyU3RyID0gZm9ybWF0RXhwcihub2RlLmlubmVyLCAwKTtcbiAgICAgIHJldHVybiBgKCR7aW5uZXJTdHJ9KSR7dG9TdXBlcnNjcmlwdChub2RlLmV4cCl9YDtcbiAgICB9XG4gICAgY2FzZSAnbXVsJzoge1xuICAgICAgY29uc3QgcyA9IGAke2Zvcm1hdEV4cHIobm9kZS5sZWZ0LCAxKX0gXHUwMEI3ICR7Zm9ybWF0RXhwcihub2RlLnJpZ2h0LCAxKX1gO1xuICAgICAgcmV0dXJuIHBhcmVudFByZWNlZGVuY2UgPiAxID8gYCgke3N9KWAgOiBzO1xuICAgIH1cbiAgICBjYXNlICdkaXYnOiB7XG4gICAgICBjb25zdCBudW1TdHIgPSBub2RlLm51bS5raW5kID09PSAnbXVsJyB8fCBub2RlLm51bS5raW5kID09PSAnZGl2J1xuICAgICAgICA/IGAoJHtmb3JtYXRFeHByKG5vZGUubnVtLCAwKX0pYFxuICAgICAgICA6IGZvcm1hdEV4cHIobm9kZS5udW0sIDEpO1xuICAgICAgY29uc3QgZGVuU3RyID0gbm9kZS5kZW4ua2luZCA9PT0gJ211bCcgfHwgbm9kZS5kZW4ua2luZCA9PT0gJ2RpdidcbiAgICAgICAgPyBgKCR7Zm9ybWF0RXhwcihub2RlLmRlbiwgMCl9KWBcbiAgICAgICAgOiBmb3JtYXRFeHByKG5vZGUuZGVuLCAyKTtcbiAgICAgIGNvbnN0IHMgPSBgJHtudW1TdHJ9IFx1MDBGNyAke2RlblN0cn1gO1xuICAgICAgcmV0dXJuIHBhcmVudFByZWNlZGVuY2UgPiAxID8gYCgke3N9KWAgOiBzO1xuICAgIH1cbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZXhwckVxdWFscyhhOiBFeHByTm9kZSwgYjogRXhwck5vZGUpOiBib29sZWFuIHtcbiAgaWYgKGEua2luZCAhPT0gYi5raW5kKSByZXR1cm4gZmFsc2U7XG4gIHN3aXRjaCAoYS5raW5kKSB7XG4gICAgY2FzZSAnb25lJzpcbiAgICAgIHJldHVybiB0cnVlO1xuICAgIGNhc2UgJ3Bvdyc6XG4gICAgICByZXR1cm4gYi5raW5kID09PSAncG93JyAmJiBhLmJhc2UgPT09IGIuYmFzZSAmJiBhLmV4cCA9PT0gYi5leHA7XG4gICAgY2FzZSAncmVjaXAnOlxuICAgICAgcmV0dXJuIGIua2luZCA9PT0gJ3JlY2lwJyAmJiBleHByRXF1YWxzKGEuaW5uZXIsIGIuaW5uZXIpO1xuICAgIGNhc2UgJ25lc3RlZCc6XG4gICAgICByZXR1cm4gYi5raW5kID09PSAnbmVzdGVkJyAmJiBhLmV4cCA9PT0gYi5leHAgJiYgZXhwckVxdWFscyhhLmlubmVyLCBiLmlubmVyKTtcbiAgICBjYXNlICdtdWwnOlxuICAgICAgcmV0dXJuIGIua2luZCA9PT0gJ211bCcgJiYgZXhwckVxdWFscyhhLmxlZnQsIGIubGVmdCkgJiYgZXhwckVxdWFscyhhLnJpZ2h0LCBiLnJpZ2h0KTtcbiAgICBjYXNlICdkaXYnOlxuICAgICAgcmV0dXJuIGIua2luZCA9PT0gJ2RpdicgJiYgZXhwckVxdWFscyhhLm51bSwgYi5udW0pICYmIGV4cHJFcXVhbHMoYS5kZW4sIGIuZGVuKTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gZXZhbHVhdGVOZXRFeHBvbmVudChub2RlOiBFeHByTm9kZSk6IG51bWJlciB7XG4gIHN3aXRjaCAobm9kZS5raW5kKSB7XG4gICAgY2FzZSAnb25lJzpcbiAgICAgIHJldHVybiAwO1xuICAgIGNhc2UgJ3Bvdyc6XG4gICAgICByZXR1cm4gbm9kZS5leHA7XG4gICAgY2FzZSAncmVjaXAnOlxuICAgICAgcmV0dXJuIC1ldmFsdWF0ZU5ldEV4cG9uZW50KG5vZGUuaW5uZXIpO1xuICAgIGNhc2UgJ25lc3RlZCc6XG4gICAgICByZXR1cm4gZXZhbHVhdGVOZXRFeHBvbmVudChub2RlLmlubmVyKSAqIG5vZGUuZXhwO1xuICAgIGNhc2UgJ211bCc6XG4gICAgICByZXR1cm4gZXZhbHVhdGVOZXRFeHBvbmVudChub2RlLmxlZnQpICsgZXZhbHVhdGVOZXRFeHBvbmVudChub2RlLnJpZ2h0KTtcbiAgICBjYXNlICdkaXYnOlxuICAgICAgcmV0dXJuIGV2YWx1YXRlTmV0RXhwb25lbnQobm9kZS5udW0pIC0gZXZhbHVhdGVOZXRFeHBvbmVudChub2RlLmRlbik7XG4gIH1cbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGNhbm9uaWNhbFRhcmdldChiYXNlOiBzdHJpbmcsIG5ldEV4cDogbnVtYmVyKTogRXhwck5vZGUge1xuICBpZiAobmV0RXhwID09PSAwKSByZXR1cm4geyBraW5kOiAnb25lJyB9O1xuICBpZiAobmV0RXhwIDwgMCkgcmV0dXJuIHsga2luZDogJ3JlY2lwJywgaW5uZXI6IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogLW5ldEV4cCB9IH07XG4gIHJldHVybiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IG5ldEV4cCB9O1xufVxuXG5mdW5jdGlvbiB0cnlQb3dlcihub2RlOiBFeHByTm9kZSk6IHsgbmV4dDogRXhwck5vZGU7IG1hdGg6IHN0cmluZyB9IHwgbnVsbCB7XG4gIGlmIChub2RlLmtpbmQgPT09ICduZXN0ZWQnKSB7XG4gICAgaWYgKG5vZGUuaW5uZXIua2luZCA9PT0gJ3BvdycpIHtcbiAgICAgIGNvbnN0IGEgPSBub2RlLmlubmVyLmV4cDtcbiAgICAgIGNvbnN0IGIgPSBub2RlLmV4cDtcbiAgICAgIGNvbnN0IHByb2QgPSBhICogYjtcbiAgICAgIGNvbnN0IG5leHQ6IEV4cHJOb2RlID0geyBraW5kOiAncG93JywgYmFzZTogbm9kZS5pbm5lci5iYXNlLCBleHA6IHByb2QgfTtcbiAgICAgIHJldHVybiB7XG4gICAgICAgIG5leHQsXG4gICAgICAgIG1hdGg6IGAoJHtmb3JtYXRFeHByKG5vZGUuaW5uZXIpfSkke3RvU3VwZXJzY3JpcHQoYil9IFx1MjE5MiAke2F9IFx1MDBENyAke2J9ID0gJHtwcm9kfSBcdTIxOTIgJHtmb3JtYXRFeHByKG5leHQpfWAsXG4gICAgICB9O1xuICAgIH1cbiAgICBjb25zdCBpbm5lclJlcyA9IHRyeVBvd2VyKG5vZGUuaW5uZXIpO1xuICAgIGlmIChpbm5lclJlcykge1xuICAgICAgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnbmVzdGVkJywgaW5uZXI6IGlubmVyUmVzLm5leHQsIGV4cDogbm9kZS5leHAgfSwgbWF0aDogaW5uZXJSZXMubWF0aCB9O1xuICAgIH1cbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAnbXVsJykge1xuICAgIGNvbnN0IGwgPSB0cnlQb3dlcihub2RlLmxlZnQpO1xuICAgIGlmIChsKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdtdWwnLCBsZWZ0OiBsLm5leHQsIHJpZ2h0OiBub2RlLnJpZ2h0IH0sIG1hdGg6IGwubWF0aCB9O1xuICAgIGNvbnN0IHIgPSB0cnlQb3dlcihub2RlLnJpZ2h0KTtcbiAgICBpZiAocikgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnbXVsJywgbGVmdDogbm9kZS5sZWZ0LCByaWdodDogci5uZXh0IH0sIG1hdGg6IHIubWF0aCB9O1xuICB9XG4gIGlmIChub2RlLmtpbmQgPT09ICdkaXYnKSB7XG4gICAgY29uc3QgbiA9IHRyeVBvd2VyKG5vZGUubnVtKTtcbiAgICBpZiAobikgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnZGl2JywgbnVtOiBuLm5leHQsIGRlbjogbm9kZS5kZW4gfSwgbWF0aDogbi5tYXRoIH07XG4gICAgY29uc3QgZCA9IHRyeVBvd2VyKG5vZGUuZGVuKTtcbiAgICBpZiAoZCkgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnZGl2JywgbnVtOiBub2RlLm51bSwgZGVuOiBkLm5leHQgfSwgbWF0aDogZC5tYXRoIH07XG4gIH1cbiAgaWYgKG5vZGUua2luZCA9PT0gJ3JlY2lwJykge1xuICAgIGNvbnN0IGlubmVyID0gdHJ5UG93ZXIobm9kZS5pbm5lcik7XG4gICAgaWYgKGlubmVyKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdyZWNpcCcsIGlubmVyOiBpbm5lci5uZXh0IH0sIG1hdGg6IGlubmVyLm1hdGggfTtcbiAgfVxuICByZXR1cm4gbnVsbDtcbn1cblxuZnVuY3Rpb24gdHJ5TWVyZ2VyKG5vZGU6IEV4cHJOb2RlKTogeyBuZXh0OiBFeHByTm9kZTsgbWF0aDogc3RyaW5nIH0gfCBudWxsIHtcbiAgaWYgKG5vZGUua2luZCA9PT0gJ211bCcpIHtcbiAgICBpZiAobm9kZS5sZWZ0LmtpbmQgPT09ICdwb3cnICYmIG5vZGUucmlnaHQua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5sZWZ0LmJhc2UgPT09IG5vZGUucmlnaHQuYmFzZSkge1xuICAgICAgY29uc3QgYSA9IG5vZGUubGVmdC5leHA7XG4gICAgICBjb25zdCBiID0gbm9kZS5yaWdodC5leHA7XG4gICAgICBjb25zdCBzdW0gPSBhICsgYjtcbiAgICAgIGNvbnN0IG5leHQ6IEV4cHJOb2RlID0geyBraW5kOiAncG93JywgYmFzZTogbm9kZS5sZWZ0LmJhc2UsIGV4cDogc3VtIH07XG4gICAgICByZXR1cm4ge1xuICAgICAgICBuZXh0LFxuICAgICAgICBtYXRoOiBgJHtmb3JtYXRFeHByKG5vZGUubGVmdCl9IFx1MDBCNyAke2Zvcm1hdEV4cHIobm9kZS5yaWdodCl9IFx1MjE5MiAke2F9ICsgKCR7Yn0pID0gJHtzdW19IFx1MjE5MiAke2Zvcm1hdEV4cHIobmV4dCl9YCxcbiAgICAgIH07XG4gICAgfVxuICAgIGlmIChub2RlLmxlZnQua2luZCA9PT0gJ29uZScpIHtcbiAgICAgIHJldHVybiB7IG5leHQ6IG5vZGUucmlnaHQsIG1hdGg6IGAxIFx1MDBCNyAke2Zvcm1hdEV4cHIobm9kZS5yaWdodCl9IFx1MjE5MiAke2Zvcm1hdEV4cHIobm9kZS5yaWdodCl9YCB9O1xuICAgIH1cbiAgICBpZiAobm9kZS5yaWdodC5raW5kID09PSAnb25lJykge1xuICAgICAgcmV0dXJuIHsgbmV4dDogbm9kZS5sZWZ0LCBtYXRoOiBgJHtmb3JtYXRFeHByKG5vZGUubGVmdCl9IFx1MDBCNyAxIFx1MjE5MiAke2Zvcm1hdEV4cHIobm9kZS5sZWZ0KX1gIH07XG4gICAgfVxuICAgIGNvbnN0IGwgPSB0cnlNZXJnZXIobm9kZS5sZWZ0KTtcbiAgICBpZiAobCkgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnbXVsJywgbGVmdDogbC5uZXh0LCByaWdodDogbm9kZS5yaWdodCB9LCBtYXRoOiBsLm1hdGggfTtcbiAgICBjb25zdCByID0gdHJ5TWVyZ2VyKG5vZGUucmlnaHQpO1xuICAgIGlmIChyKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdtdWwnLCBsZWZ0OiBub2RlLmxlZnQsIHJpZ2h0OiByLm5leHQgfSwgbWF0aDogci5tYXRoIH07XG4gIH1cbiAgaWYgKG5vZGUua2luZCA9PT0gJ25lc3RlZCcpIHtcbiAgICBjb25zdCBpbm5lciA9IHRyeU1lcmdlcihub2RlLmlubmVyKTtcbiAgICBpZiAoaW5uZXIpIHJldHVybiB7IG5leHQ6IHsga2luZDogJ25lc3RlZCcsIGlubmVyOiBpbm5lci5uZXh0LCBleHA6IG5vZGUuZXhwIH0sIG1hdGg6IGlubmVyLm1hdGggfTtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAnZGl2Jykge1xuICAgIGNvbnN0IG4gPSB0cnlNZXJnZXIobm9kZS5udW0pO1xuICAgIGlmIChuKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdkaXYnLCBudW06IG4ubmV4dCwgZGVuOiBub2RlLmRlbiB9LCBtYXRoOiBuLm1hdGggfTtcbiAgICBjb25zdCBkID0gdHJ5TWVyZ2VyKG5vZGUuZGVuKTtcbiAgICBpZiAoZCkgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnZGl2JywgbnVtOiBub2RlLm51bSwgZGVuOiBkLm5leHQgfSwgbWF0aDogZC5tYXRoIH07XG4gIH1cbiAgaWYgKG5vZGUua2luZCA9PT0gJ3JlY2lwJykge1xuICAgIGNvbnN0IGlubmVyID0gdHJ5TWVyZ2VyKG5vZGUuaW5uZXIpO1xuICAgIGlmIChpbm5lcikgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAncmVjaXAnLCBpbm5lcjogaW5uZXIubmV4dCB9LCBtYXRoOiBpbm5lci5tYXRoIH07XG4gIH1cbiAgcmV0dXJuIG51bGw7XG59XG5cbmZ1bmN0aW9uIHRyeVNwbGl0dGVyKG5vZGU6IEV4cHJOb2RlKTogeyBuZXh0OiBFeHByTm9kZTsgbWF0aDogc3RyaW5nIH0gfCBudWxsIHtcbiAgaWYgKG5vZGUua2luZCA9PT0gJ2RpdicpIHtcbiAgICBpZiAobm9kZS5udW0ua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5kZW4ua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5udW0uYmFzZSA9PT0gbm9kZS5kZW4uYmFzZSkge1xuICAgICAgY29uc3QgYSA9IG5vZGUubnVtLmV4cDtcbiAgICAgIGNvbnN0IGIgPSBub2RlLmRlbi5leHA7XG4gICAgICBjb25zdCBkaWZmID0gYSAtIGI7XG4gICAgICBjb25zdCBuZXh0OiBFeHByTm9kZSA9IHsga2luZDogJ3BvdycsIGJhc2U6IG5vZGUubnVtLmJhc2UsIGV4cDogZGlmZiB9O1xuICAgICAgY29uc3QgYkRpc3AgPSBiIDwgMCA/IGAoJHtifSlgIDogYCR7Yn1gO1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbmV4dCxcbiAgICAgICAgbWF0aDogYCR7Zm9ybWF0RXhwcihub2RlLm51bSl9IFx1MDBGNyAke2Zvcm1hdEV4cHIobm9kZS5kZW4pfSBcdTIxOTIgJHthfSBcdTIyMTIgJHtiRGlzcH0gPSAke2RpZmZ9IFx1MjE5MiAke2Zvcm1hdEV4cHIobmV4dCl9YCxcbiAgICAgIH07XG4gICAgfVxuICAgIGlmIChub2RlLmRlbi5raW5kID09PSAnb25lJykge1xuICAgICAgcmV0dXJuIHsgbmV4dDogbm9kZS5udW0sIG1hdGg6IGAke2Zvcm1hdEV4cHIobm9kZS5udW0pfSBcdTAwRjcgMSBcdTIxOTIgJHtmb3JtYXRFeHByKG5vZGUubnVtKX1gIH07XG4gICAgfVxuICAgIGNvbnN0IG4gPSB0cnlTcGxpdHRlcihub2RlLm51bSk7XG4gICAgaWYgKG4pIHJldHVybiB7IG5leHQ6IHsga2luZDogJ2RpdicsIG51bTogbi5uZXh0LCBkZW46IG5vZGUuZGVuIH0sIG1hdGg6IG4ubWF0aCB9O1xuICAgIGNvbnN0IGQgPSB0cnlTcGxpdHRlcihub2RlLmRlbik7XG4gICAgaWYgKGQpIHJldHVybiB7IG5leHQ6IHsga2luZDogJ2RpdicsIG51bTogbm9kZS5udW0sIGRlbjogZC5uZXh0IH0sIG1hdGg6IGQubWF0aCB9O1xuICB9XG4gIGlmIChub2RlLmtpbmQgPT09ICduZXN0ZWQnKSB7XG4gICAgY29uc3QgaW5uZXIgPSB0cnlTcGxpdHRlcihub2RlLmlubmVyKTtcbiAgICBpZiAoaW5uZXIpIHJldHVybiB7IG5leHQ6IHsga2luZDogJ25lc3RlZCcsIGlubmVyOiBpbm5lci5uZXh0LCBleHA6IG5vZGUuZXhwIH0sIG1hdGg6IGlubmVyLm1hdGggfTtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAnbXVsJykge1xuICAgIGNvbnN0IGwgPSB0cnlTcGxpdHRlcihub2RlLmxlZnQpO1xuICAgIGlmIChsKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdtdWwnLCBsZWZ0OiBsLm5leHQsIHJpZ2h0OiBub2RlLnJpZ2h0IH0sIG1hdGg6IGwubWF0aCB9O1xuICAgIGNvbnN0IHIgPSB0cnlTcGxpdHRlcihub2RlLnJpZ2h0KTtcbiAgICBpZiAocikgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnbXVsJywgbGVmdDogbm9kZS5sZWZ0LCByaWdodDogci5uZXh0IH0sIG1hdGg6IHIubWF0aCB9O1xuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5mdW5jdGlvbiB0cnlJbnZlcnRlcihub2RlOiBFeHByTm9kZSk6IHsgbmV4dDogRXhwck5vZGU7IG1hdGg6IHN0cmluZyB9IHwgbnVsbCB7XG4gIC8vIDEgLyB4Xi1hIC0+IHheYVxuICBpZiAobm9kZS5raW5kID09PSAncmVjaXAnICYmIG5vZGUuaW5uZXIua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5pbm5lci5leHAgPCAwKSB7XG4gICAgY29uc3QgcG9zID0gLW5vZGUuaW5uZXIuZXhwO1xuICAgIGNvbnN0IG5leHQ6IEV4cHJOb2RlID0geyBraW5kOiAncG93JywgYmFzZTogbm9kZS5pbm5lci5iYXNlLCBleHA6IHBvcyB9O1xuICAgIHJldHVybiB7XG4gICAgICBuZXh0LFxuICAgICAgbWF0aDogYDEgLyAke2Zvcm1hdEV4cHIobm9kZS5pbm5lcil9IFx1MjE5MiBmbGlwIGFjcm9zcyBiYXIgXHUyMTkyICR7Zm9ybWF0RXhwcihuZXh0KX1gLFxuICAgIH07XG4gIH1cbiAgLy8gU3RhbmRhbG9uZSB4Xi1hIC0+IDEgLyB4XmFcbiAgaWYgKG5vZGUua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5leHAgPCAwKSB7XG4gICAgY29uc3QgcG9zID0gLW5vZGUuZXhwO1xuICAgIGNvbnN0IG5leHQ6IEV4cHJOb2RlID0geyBraW5kOiAncmVjaXAnLCBpbm5lcjogeyBraW5kOiAncG93JywgYmFzZTogbm9kZS5iYXNlLCBleHA6IHBvcyB9IH07XG4gICAgcmV0dXJuIHtcbiAgICAgIG5leHQsXG4gICAgICBtYXRoOiBgJHtmb3JtYXRFeHByKG5vZGUpfSBcdTIxOTIgZmxpcCBhY3Jvc3MgYmFyIFx1MjE5MiAke2Zvcm1hdEV4cHIobmV4dCl9YCxcbiAgICB9O1xuICB9XG4gIC8vIEEgXHUwMEY3IHheLWIgLT4gQSBcdTAwQjcgeF5iIChmbGlwIG5lZ2F0aXZlIGRlbm9taW5hdG9yIGFjcm9zcyBmcmFjdGlvbiBiYXIpXG4gIGlmIChub2RlLmtpbmQgPT09ICdkaXYnICYmIG5vZGUuZGVuLmtpbmQgPT09ICdwb3cnICYmIG5vZGUuZGVuLmV4cCA8IDApIHtcbiAgICBjb25zdCBmbGlwcGVkOiBFeHByTm9kZSA9IHsga2luZDogJ3BvdycsIGJhc2U6IG5vZGUuZGVuLmJhc2UsIGV4cDogLW5vZGUuZGVuLmV4cCB9O1xuICAgIGNvbnN0IG5leHQ6IEV4cHJOb2RlID0geyBraW5kOiAnbXVsJywgbGVmdDogbm9kZS5udW0sIHJpZ2h0OiBmbGlwcGVkIH07XG4gICAgcmV0dXJuIHtcbiAgICAgIG5leHQsXG4gICAgICBtYXRoOiBgXHUwMEY3ICR7Zm9ybWF0RXhwcihub2RlLmRlbil9IFx1MjE5MiBmbGlwIGFjcm9zcyBiYXIgXHUyMTkyIFx1MDBCNyAke2Zvcm1hdEV4cHIoZmxpcHBlZCl9YCxcbiAgICB9O1xuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5mdW5jdGlvbiB0cnlaZXJvKG5vZGU6IEV4cHJOb2RlKTogeyBuZXh0OiBFeHByTm9kZTsgbWF0aDogc3RyaW5nIH0gfCBudWxsIHtcbiAgaWYgKG5vZGUua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5leHAgPT09IDApIHtcbiAgICByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdvbmUnIH0sIG1hdGg6IGAke25vZGUuYmFzZX1cdTIwNzAgXHUyMTkyIDEgKFplcm8gRXhwb25lbnQgTGF3KWAgfTtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAnbmVzdGVkJyAmJiBub2RlLmV4cCA9PT0gMCkge1xuICAgIHJldHVybiB7IG5leHQ6IHsga2luZDogJ29uZScgfSwgbWF0aDogYCgke2Zvcm1hdEV4cHIobm9kZS5pbm5lcil9KVx1MjA3MCBcdTIxOTIgMSAoWmVybyBFeHBvbmVudCBMYXcpYCB9O1xuICB9XG4gIGlmIChub2RlLmtpbmQgPT09ICdtdWwnKSB7XG4gICAgY29uc3QgbCA9IHRyeVplcm8obm9kZS5sZWZ0KTtcbiAgICBpZiAobCkgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnbXVsJywgbGVmdDogbC5uZXh0LCByaWdodDogbm9kZS5yaWdodCB9LCBtYXRoOiBsLm1hdGggfTtcbiAgICBjb25zdCByID0gdHJ5WmVybyhub2RlLnJpZ2h0KTtcbiAgICBpZiAocikgcmV0dXJuIHsgbmV4dDogeyBraW5kOiAnbXVsJywgbGVmdDogbm9kZS5sZWZ0LCByaWdodDogci5uZXh0IH0sIG1hdGg6IHIubWF0aCB9O1xuICB9XG4gIGlmIChub2RlLmtpbmQgPT09ICdkaXYnKSB7XG4gICAgY29uc3QgbiA9IHRyeVplcm8obm9kZS5udW0pO1xuICAgIGlmIChuKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdkaXYnLCBudW06IG4ubmV4dCwgZGVuOiBub2RlLmRlbiB9LCBtYXRoOiBuLm1hdGggfTtcbiAgICBjb25zdCBkID0gdHJ5WmVybyhub2RlLmRlbik7XG4gICAgaWYgKGQpIHJldHVybiB7IG5leHQ6IHsga2luZDogJ2RpdicsIG51bTogbm9kZS5udW0sIGRlbjogZC5uZXh0IH0sIG1hdGg6IGQubWF0aCB9O1xuICB9XG4gIGlmIChub2RlLmtpbmQgPT09ICdyZWNpcCcpIHtcbiAgICBjb25zdCBpbm5lciA9IHRyeVplcm8obm9kZS5pbm5lcik7XG4gICAgaWYgKGlubmVyKSByZXR1cm4geyBuZXh0OiB7IGtpbmQ6ICdvbmUnIH0sIG1hdGg6IGAxIC8gJHtmb3JtYXRFeHByKG5vZGUuaW5uZXIpfSBcdTIxOTIgMSAvIDEgPSAxYCB9O1xuICB9XG4gIHJldHVybiBudWxsO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZ2V0VmFsaWRSdWxlcyhub2RlOiBFeHByTm9kZSk6IFJ1bGVUeXBlW10ge1xuICBjb25zdCB2YWxpZDogUnVsZVR5cGVbXSA9IFtdO1xuICBpZiAodHJ5UG93ZXIobm9kZSkpIHZhbGlkLnB1c2goJ3Bvd2VyJyk7XG4gIGlmICh0cnlNZXJnZXIobm9kZSkpIHZhbGlkLnB1c2goJ21lcmdlcicpO1xuICBpZiAodHJ5U3BsaXR0ZXIobm9kZSkpIHZhbGlkLnB1c2goJ3NwbGl0dGVyJyk7XG4gIGlmICh0cnlJbnZlcnRlcihub2RlKSkgdmFsaWQucHVzaCgnaW52ZXJ0ZXInKTtcbiAgaWYgKHRyeVplcm8obm9kZSkpIHZhbGlkLnB1c2goJ3plcm8nKTtcbiAgcmV0dXJuIHZhbGlkO1xufVxuXG5mdW5jdGlvbiByZXBlYXRCYXNlKGJhc2U6IHN0cmluZywgY291bnQ6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IGFicyA9IE1hdGguYWJzKGNvdW50KTtcbiAgaWYgKGFicyA9PT0gMCkgcmV0dXJuICcxJztcbiAgaWYgKGFicyA8PSA1KSB7XG4gICAgcmV0dXJuIEFycmF5LmZyb20oeyBsZW5ndGg6IGFicyB9LCAoKSA9PiBiYXNlKS5qb2luKCdcdTAwQjcnKTtcbiAgfVxuICByZXR1cm4gYCR7YmFzZX1cdTAwQjcke2Jhc2V9XHUwMEI3XHUyMDI2XHUwMEI3JHtiYXNlfSAoJHthYnN9XHUwMEQ3KWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZEV4cGFuZGVkQ2x1ZShub2RlOiBFeHByTm9kZSk6IHN0cmluZyB7XG4gIGlmIChub2RlLmtpbmQgPT09ICduZXN0ZWQnICYmIG5vZGUuaW5uZXIua2luZCA9PT0gJ3BvdycpIHtcbiAgICBjb25zdCBiID0gbm9kZS5pbm5lci5iYXNlO1xuICAgIGNvbnN0IGEgPSBub2RlLmlubmVyLmV4cDtcbiAgICBjb25zdCBjID0gbm9kZS5leHA7XG4gICAgaWYgKGMgPT09IDApIHtcbiAgICAgIHJldHVybiBgKCR7Zm9ybWF0RXhwcihub2RlLmlubmVyKX0pXHUyMDcwID0gMSAoYW55IG5vbnplcm8gZXhwcmVzc2lvbiByYWlzZWQgdG8gMCBlcXVhbHMgMSkuYDtcbiAgICB9XG4gICAgaWYgKGEgPiAwICYmIGMgPiAwICYmIGMgPD0gNCkge1xuICAgICAgY29uc3QgZ3JvdXAgPSBgKCR7cmVwZWF0QmFzZShiLCBhKX0pYDtcbiAgICAgIGNvbnN0IHJlcGVhdGVkID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogYyB9LCAoKSA9PiBncm91cCkuam9pbignXHUwMEI3Jyk7XG4gICAgICByZXR1cm4gYCR7Zm9ybWF0RXhwcihub2RlKX0gPSAke3JlcGVhdGVkfSA9ICR7YSAqIGN9IGZhY3RvcnMgb2YgJHtifSA9ICR7Yn0ke3RvU3VwZXJzY3JpcHQoYSAqIGMpfWA7XG4gICAgfVxuICAgIHJldHVybiBgJHtmb3JtYXRFeHByKG5vZGUpfSBtdWx0aXBsaWVzIHRoZSBleHBvbmVudHM6ICR7YX0gXHUwMEQ3ICR7Y30gPSAke2EgKiBjfSBcdTIxOTIgJHtifSR7dG9TdXBlcnNjcmlwdChhICogYyl9YDtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAnbXVsJyAmJiBub2RlLmxlZnQua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5yaWdodC5raW5kID09PSAncG93Jykge1xuICAgIGNvbnN0IGIgPSBub2RlLmxlZnQuYmFzZTtcbiAgICBjb25zdCBhID0gbm9kZS5sZWZ0LmV4cDtcbiAgICBjb25zdCBjID0gbm9kZS5yaWdodC5leHA7XG4gICAgaWYgKGEgPiAwICYmIGMgPiAwKSB7XG4gICAgICByZXR1cm4gYCR7Zm9ybWF0RXhwcihub2RlKX0gPSAoJHtyZXBlYXRCYXNlKGIsIGEpfSkgXHUwMEI3ICgke3JlcGVhdEJhc2UoYiwgYyl9KSA9ICR7YSArIGN9IGZhY3RvcnMgb2YgJHtifSA9ICR7Yn0ke3RvU3VwZXJzY3JpcHQoYSArIGMpfWA7XG4gICAgfVxuICAgIHJldHVybiBgJHtmb3JtYXRFeHByKG5vZGUpfSBjb21iaW5lcyBzYW1lLWJhc2UgZmFjdG9yczogYWRkIGV4cG9uZW50cyAke2F9ICsgKCR7Y30pID0gJHthICsgY30gXHUyMTkyICR7Yn0ke3RvU3VwZXJzY3JpcHQoYSArIGMpfWA7XG4gIH1cbiAgaWYgKG5vZGUua2luZCA9PT0gJ2RpdicgJiYgbm9kZS5udW0ua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5kZW4ua2luZCA9PT0gJ3BvdycpIHtcbiAgICBjb25zdCBiID0gbm9kZS5udW0uYmFzZTtcbiAgICBjb25zdCBhID0gbm9kZS5udW0uZXhwO1xuICAgIGNvbnN0IGMgPSBub2RlLmRlbi5leHA7XG4gICAgaWYgKGEgPiAwICYmIGMgPiAwICYmIGEgPj0gYykge1xuICAgICAgcmV0dXJuIGAke2Zvcm1hdEV4cHIobm9kZSl9ID0gKCR7cmVwZWF0QmFzZShiLCBhKX0pIC8gKCR7cmVwZWF0QmFzZShiLCBjKX0pIFx1MjE5MiBjYW5jZWwgJHtjfSBmYWN0b3JzIFx1MjE5MiAke2J9JHt0b1N1cGVyc2NyaXB0KGEgLSBjKX1gO1xuICAgIH1cbiAgICByZXR1cm4gYCR7Zm9ybWF0RXhwcihub2RlKX0gc3VidHJhY3RzIGRlbm9taW5hdG9yIGV4cG9uZW50OiAke2F9IFx1MjIxMiAoJHtjfSkgPSAke2EgLSBjfSBcdTIxOTIgJHtifSR7dG9TdXBlcnNjcmlwdChhIC0gYyl9YDtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAncG93JyAmJiBub2RlLmV4cCA8IDApIHtcbiAgICBjb25zdCBwb3MgPSAtbm9kZS5leHA7XG4gICAgcmV0dXJuIGAke2Zvcm1hdEV4cHIobm9kZSl9ID0gMSAvICgke3JlcGVhdEJhc2Uobm9kZS5iYXNlLCBwb3MpfSkgPSAxIC8gJHtub2RlLmJhc2V9JHt0b1N1cGVyc2NyaXB0KHBvcyl9YDtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAncmVjaXAnICYmIG5vZGUuaW5uZXIua2luZCA9PT0gJ3BvdycgJiYgbm9kZS5pbm5lci5leHAgPCAwKSB7XG4gICAgY29uc3QgcG9zID0gLW5vZGUuaW5uZXIuZXhwO1xuICAgIHJldHVybiBgJHtmb3JtYXRFeHByKG5vZGUpfSBmbGlwcyBuZWdhdGl2ZSBwb3dlciB0byBudW1lcmF0b3I6ICR7bm9kZS5pbm5lci5iYXNlfSR7dG9TdXBlcnNjcmlwdChwb3MpfSA9ICR7cmVwZWF0QmFzZShub2RlLmlubmVyLmJhc2UsIHBvcyl9YDtcbiAgfVxuICBpZiAobm9kZS5raW5kID09PSAncG93JyAmJiBub2RlLmV4cCA9PT0gMCkge1xuICAgIHJldHVybiBgJHtub2RlLmJhc2V9XHUyMDcwID0gJHtub2RlLmJhc2V9XHUwMEIyIFx1MDBGNyAke25vZGUuYmFzZX1cdTAwQjIgPSAoJHtub2RlLmJhc2V9XHUwMEI3JHtub2RlLmJhc2V9KSAvICgke25vZGUuYmFzZX1cdTAwQjcke25vZGUuYmFzZX0pID0gMWA7XG4gIH1cbiAgLy8gUmVjdXJzaXZlIGZhbGxiYWNrOiBleHBsYWluIHRoZSBmaXJzdCByZWR1Y2libGUgc3ViLWV4cHJlc3Npb25cbiAgaWYgKG5vZGUua2luZCA9PT0gJ211bCcpIHJldHVybiBgU3RhcnQgd2l0aCBzdWItdGVybTogJHtidWlsZEV4cGFuZGVkQ2x1ZShub2RlLmxlZnQua2luZCA9PT0gJ3BvdycgPyBub2RlLnJpZ2h0IDogbm9kZS5sZWZ0KX1gO1xuICBpZiAobm9kZS5raW5kID09PSAnZGl2JykgcmV0dXJuIGBTdGFydCB3aXRoIHN1Yi10ZXJtOiAke2J1aWxkRXhwYW5kZWRDbHVlKG5vZGUubnVtLmtpbmQgPT09ICdwb3cnID8gbm9kZS5kZW4gOiBub2RlLm51bSl9YDtcbiAgaWYgKG5vZGUua2luZCA9PT0gJ25lc3RlZCcpIHJldHVybiBgU2ltcGxpZnkgaW5zaWRlIGZpcnN0OiAke2J1aWxkRXhwYW5kZWRDbHVlKG5vZGUuaW5uZXIpfWA7XG4gIHJldHVybiBgRXhwcmVzc2lvbiAke2Zvcm1hdEV4cHIobm9kZSl9IGlzIGFscmVhZHkgaW4gc2ltcGxlc3QgZm9ybS5gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYXBwbHlSdWxlVG9FeHByKG5vZGU6IEV4cHJOb2RlLCBydWxlOiBSdWxlVHlwZSk6IFJ1bGVTdGVwUmVzdWx0IHtcbiAgbGV0IHJlczogeyBuZXh0OiBFeHByTm9kZTsgbWF0aDogc3RyaW5nIH0gfCBudWxsID0gbnVsbDtcbiAgaWYgKHJ1bGUgPT09ICdwb3dlcicpIHJlcyA9IHRyeVBvd2VyKG5vZGUpO1xuICBlbHNlIGlmIChydWxlID09PSAnbWVyZ2VyJykgcmVzID0gdHJ5TWVyZ2VyKG5vZGUpO1xuICBlbHNlIGlmIChydWxlID09PSAnc3BsaXR0ZXInKSByZXMgPSB0cnlTcGxpdHRlcihub2RlKTtcbiAgZWxzZSBpZiAocnVsZSA9PT0gJ2ludmVydGVyJykgcmVzID0gdHJ5SW52ZXJ0ZXIobm9kZSk7XG4gIGVsc2UgaWYgKHJ1bGUgPT09ICd6ZXJvJykgcmVzID0gdHJ5WmVybyhub2RlKTtcblxuICBpZiAocmVzKSB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHZhbGlkOiB0cnVlLFxuICAgICAgcnVsZSxcbiAgICAgIG5leHRFeHByOiByZXMubmV4dCxcbiAgICAgIHN0ZXBNYXRoOiByZXMubWF0aCxcbiAgICB9O1xuICB9XG5cbiAgY29uc3QgdmFsaWRSdWxlcyA9IGdldFZhbGlkUnVsZXMobm9kZSk7XG4gIGNvbnN0IHJlY29tbWVuZGVkID0gdmFsaWRSdWxlc1swXTtcbiAgY29uc3Qgd3JvbmdTcGVjID0gUlVMRV9CWV9JRFtydWxlXTtcbiAgY29uc3QgcmVjU3BlYyA9IHJlY29tbWVuZGVkID8gUlVMRV9CWV9JRFtyZWNvbW1lbmRlZF0gOiBudWxsO1xuXG4gIGNvbnN0IG1pc21hdGNoSGludHM6IFJlY29yZDxSdWxlVHlwZSwgc3RyaW5nPiA9IHtcbiAgICBtZXJnZXI6ICdNZXJnZXIgR2VhciBhZGRzIGV4cG9uZW50cyB3aGVuIG11bHRpcGx5aW5nIHR3byBwb3dlcnMgKHhcdTFENDMgXHUwMEI3IHhcdTFENDcpLicsXG4gICAgc3BsaXR0ZXI6ICdTcGxpdHRlciBHZWFyIHN1YnRyYWN0cyBleHBvbmVudHMgd2hlbiBkaXZpZGluZyB0d28gcG93ZXJzICh4XHUxRDQzIFx1MDBGNyB4XHUxRDQ3KS4nLFxuICAgIHBvd2VyOiAnUG93ZXIgR2VhciBtdWx0aXBsaWVzIGV4cG9uZW50cyBvbiBhIG5lc3RlZCBwb3dlciBsaWtlICh4XHUxRDQzKVx1MUQ0Ny4nLFxuICAgIGludmVydGVyOiAnSW52ZXJ0ZXIgR2VhciBmbGlwcyBhIG5lZ2F0aXZlIGV4cG9uZW50IGFjcm9zcyB0aGUgZnJhY3Rpb24gYmFyICh4XHUyMDdCXHUxRDQzIFx1MjE5NCAxL3hcdTFENDMpLicsXG4gICAgemVybzogJ1plcm8gU3RhYmlsaXplciB0dXJucyBhIHplcm8tZXhwb25lbnQgdGVybSAoeFx1MjA3MCkgaW50byAxLicsXG4gIH07XG5cbiAgcmV0dXJuIHtcbiAgICB2YWxpZDogZmFsc2UsXG4gICAgcnVsZSxcbiAgICByZWNvbW1lbmRlZFJ1bGU6IHJlY29tbWVuZGVkLFxuICAgIG92ZXJsb2FkVGl0bGU6IGAke3dyb25nU3BlYy5uYW1lfSBHRUFSIE9WRVJMT0FEIWAsXG4gICAgb3ZlcmxvYWRSZWFzb246IGAke21pc21hdGNoSGludHNbcnVsZV19JHtyZWNTcGVjID8gYCBUcnkgJHtyZWNTcGVjLm5hbWV9ICgke3JlY1NwZWMubGF3TmFtZX0pLmAgOiAnJ31gLFxuICAgIGV4cGFuZGVkQ29ycmVjdGlvbjogYnVpbGRFeHBhbmRlZENsdWUobm9kZSksXG4gIH07XG59XG5cbi8vIEN1cmF0ZWQgKyBwcm9jZWR1cmFsIEdyYWRlIDggY3VycmljdWx1bSBnZW5lcmF0b3JcbmNvbnN0IEJBU0VTID0gWyd4JywgJ3knLCAnYScsICdtJywgJ24nLCAnMicsICczJywgJzUnXTtcblxuZnVuY3Rpb24gcGljazxUPihhcnI6IFRbXSwgaWR4U2VlZDogbnVtYmVyKTogVCB7XG4gIHJldHVybiBhcnJbTWF0aC5hYnMoaWR4U2VlZCkgJSBhcnIubGVuZ3RoXTtcbn1cblxuZnVuY3Rpb24gbWFrZUVxdWF0aW9uKGlkOiBzdHJpbmcsIHRpZXI6IG51bWJlciwgYmFzZTogc3RyaW5nLCBpbml0aWFsOiBFeHByTm9kZSk6IEVxdWF0aW9uU3BlYyB7XG4gIGNvbnN0IG5ldCA9IGV2YWx1YXRlTmV0RXhwb25lbnQoaW5pdGlhbCk7XG4gIGNvbnN0IHRhcmdldCA9IGNhbm9uaWNhbFRhcmdldChiYXNlLCBuZXQpO1xuICByZXR1cm4ge1xuICAgIGlkLFxuICAgIHRpZXIsXG4gICAgYmFzZSxcbiAgICBpbml0aWFsLFxuICAgIHRhcmdldCxcbiAgICB0YXJnZXRUZXh0OiBmb3JtYXRFeHByKHRhcmdldCksXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZUVxdWF0aW9uKHNvbHZlZENvdW50OiBudW1iZXIpOiBFcXVhdGlvblNwZWMge1xuICAvLyBGaXJzdCA2IGVxdWF0aW9ucyBmb2xsb3cgYSBjbGVhbiBoYW5kY3JhZnRlZCBHcmFkZSA4IG9uYm9hcmRpbmcgYXJjXG4gIGNvbnN0IGhhbmRjcmFmdGVkOiBBcnJheTwoKSA9PiBFcXVhdGlvblNwZWM+ID0gW1xuICAgICgpID0+IG1ha2VFcXVhdGlvbignZXFfMCcsIDEsICd4JywgeyBraW5kOiAnbXVsJywgbGVmdDogeyBraW5kOiAncG93JywgYmFzZTogJ3gnLCBleHA6IDMgfSwgcmlnaHQ6IHsga2luZDogJ3BvdycsIGJhc2U6ICd4JywgZXhwOiA0IH0gfSksXG4gICAgKCkgPT4gbWFrZUVxdWF0aW9uKCdlcV8xJywgMSwgJ3gnLCB7IGtpbmQ6ICdkaXYnLCBudW06IHsga2luZDogJ3BvdycsIGJhc2U6ICd4JywgZXhwOiA3IH0sIGRlbjogeyBraW5kOiAncG93JywgYmFzZTogJ3gnLCBleHA6IDIgfSB9KSxcbiAgICAoKSA9PiBtYWtlRXF1YXRpb24oJ2VxXzInLCAxLCAnYScsIHsga2luZDogJ25lc3RlZCcsIGlubmVyOiB7IGtpbmQ6ICdwb3cnLCBiYXNlOiAnYScsIGV4cDogMyB9LCBleHA6IDQgfSksXG4gICAgKCkgPT4gbWFrZUVxdWF0aW9uKCdlcV8zJywgMiwgJ3gnLCB7IGtpbmQ6ICdwb3cnLCBiYXNlOiAneCcsIGV4cDogLTMgfSksXG4gICAgKCkgPT4gbWFrZUVxdWF0aW9uKCdlcV80JywgMiwgJ20nLCB7IGtpbmQ6ICdkaXYnLCBudW06IHsga2luZDogJ3BvdycsIGJhc2U6ICdtJywgZXhwOiA1IH0sIGRlbjogeyBraW5kOiAncG93JywgYmFzZTogJ20nLCBleHA6IDUgfSB9KSxcbiAgICAoKSA9PiBtYWtlRXF1YXRpb24oJ2VxXzUnLCAzLCAneCcsIHtcbiAgICAgIGtpbmQ6ICdkaXYnLFxuICAgICAgbnVtOiB7IGtpbmQ6ICduZXN0ZWQnLCBpbm5lcjogeyBraW5kOiAncG93JywgYmFzZTogJ3gnLCBleHA6IDMgfSwgZXhwOiA0IH0sXG4gICAgICBkZW46IHsga2luZDogJ3BvdycsIGJhc2U6ICd4JywgZXhwOiAtMiB9LFxuICAgIH0pLFxuICBdO1xuXG4gIGlmIChzb2x2ZWRDb3VudCA8IGhhbmRjcmFmdGVkLmxlbmd0aCkge1xuICAgIHJldHVybiBoYW5kY3JhZnRlZFtzb2x2ZWRDb3VudF0oKTtcbiAgfVxuXG4gIGNvbnN0IHRpZXIgPSBzb2x2ZWRDb3VudCA8IDEwID8gMiA6IHNvbHZlZENvdW50IDwgMTYgPyAzIDogNDtcbiAgY29uc3Qgc2VlZCA9IHNvbHZlZENvdW50ICogMzcgKyBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiA5OTcpO1xuICBjb25zdCBiYXNlID0gcGljayhCQVNFUywgc2VlZCk7XG4gIGNvbnN0IHIgPSAobWluOiBudW1iZXIsIG1heDogbnVtYmVyKSA9PiBtaW4gKyBNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiAobWF4IC0gbWluICsgMSkpO1xuXG4gIGlmICh0aWVyID09PSAyKSB7XG4gICAgY29uc3QgcGF0dGVybiA9IHNvbHZlZENvdW50ICUgNTtcbiAgICBpZiAocGF0dGVybiA9PT0gMCkge1xuICAgICAgY29uc3QgYSA9IHIoMiwgNik7XG4gICAgICBjb25zdCBiID0gLXIoMSwgNSk7XG4gICAgICByZXR1cm4gbWFrZUVxdWF0aW9uKGBlcV8ke3NvbHZlZENvdW50fWAsIDIsIGJhc2UsIHtcbiAgICAgICAga2luZDogJ211bCcsXG4gICAgICAgIGxlZnQ6IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYSB9LFxuICAgICAgICByaWdodDogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBiIH0sXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHBhdHRlcm4gPT09IDEpIHtcbiAgICAgIGNvbnN0IGEgPSByKDIsIDUpO1xuICAgICAgY29uc3QgYiA9IC1yKDEsIDQpO1xuICAgICAgcmV0dXJuIG1ha2VFcXVhdGlvbihgZXFfJHtzb2x2ZWRDb3VudH1gLCAyLCBiYXNlLCB7XG4gICAgICAgIGtpbmQ6ICdkaXYnLFxuICAgICAgICBudW06IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYSB9LFxuICAgICAgICBkZW46IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYiB9LFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmIChwYXR0ZXJuID09PSAyKSB7XG4gICAgICBjb25zdCBhID0gLXIoMiwgNCk7XG4gICAgICBjb25zdCBiID0gcigyLCAzKTtcbiAgICAgIHJldHVybiBtYWtlRXF1YXRpb24oYGVxXyR7c29sdmVkQ291bnR9YCwgMiwgYmFzZSwge1xuICAgICAgICBraW5kOiAnbmVzdGVkJyxcbiAgICAgICAgaW5uZXI6IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYSB9LFxuICAgICAgICBleHA6IGIsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKHBhdHRlcm4gPT09IDMpIHtcbiAgICAgIGNvbnN0IGEgPSAtcigyLCA2KTtcbiAgICAgIHJldHVybiBtYWtlRXF1YXRpb24oYGVxXyR7c29sdmVkQ291bnR9YCwgMiwgYmFzZSwge1xuICAgICAgICBraW5kOiAncmVjaXAnLFxuICAgICAgICBpbm5lcjogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBhIH0sXG4gICAgICB9KTtcbiAgICB9XG4gICAgY29uc3QgYSA9IHIoMiwgNik7XG4gICAgcmV0dXJuIG1ha2VFcXVhdGlvbihgZXFfJHtzb2x2ZWRDb3VudH1gLCAyLCBiYXNlLCB7XG4gICAgICBraW5kOiAnbmVzdGVkJyxcbiAgICAgIGlubmVyOiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IGEgfSxcbiAgICAgIGV4cDogMCxcbiAgICB9KTtcbiAgfVxuXG4gIGlmICh0aWVyID09PSAzKSB7XG4gICAgY29uc3QgcGF0dGVybiA9IHNvbHZlZENvdW50ICUgNDtcbiAgICBpZiAocGF0dGVybiA9PT0gMCkge1xuICAgICAgY29uc3QgYSA9IHIoMiwgNCksIGIgPSByKDIsIDMpLCBjID0gLXIoMSwgNCk7XG4gICAgICByZXR1cm4gbWFrZUVxdWF0aW9uKGBlcV8ke3NvbHZlZENvdW50fWAsIDMsIGJhc2UsIHtcbiAgICAgICAga2luZDogJ2RpdicsXG4gICAgICAgIG51bTogeyBraW5kOiAnbmVzdGVkJywgaW5uZXI6IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYSB9LCBleHA6IGIgfSxcbiAgICAgICAgZGVuOiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IGMgfSxcbiAgICAgIH0pO1xuICAgIH1cbiAgICBpZiAocGF0dGVybiA9PT0gMSkge1xuICAgICAgY29uc3QgYSA9IHIoMiwgNCksIGIgPSByKDIsIDMpLCBjID0gcigyLCA1KTtcbiAgICAgIHJldHVybiBtYWtlRXF1YXRpb24oYGVxXyR7c29sdmVkQ291bnR9YCwgMywgYmFzZSwge1xuICAgICAgICBraW5kOiAnbXVsJyxcbiAgICAgICAgbGVmdDogeyBraW5kOiAnbmVzdGVkJywgaW5uZXI6IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYSB9LCBleHA6IGIgfSxcbiAgICAgICAgcmlnaHQ6IHsga2luZDogJ3BvdycsIGJhc2UsIGV4cDogYyB9LFxuICAgICAgfSk7XG4gICAgfVxuICAgIGlmIChwYXR0ZXJuID09PSAyKSB7XG4gICAgICBjb25zdCBhID0gcigzLCA2KTtcbiAgICAgIHJldHVybiBtYWtlRXF1YXRpb24oYGVxXyR7c29sdmVkQ291bnR9YCwgMywgYmFzZSwge1xuICAgICAgICBraW5kOiAnbXVsJyxcbiAgICAgICAgbGVmdDogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBhIH0sXG4gICAgICAgIHJpZ2h0OiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IC1hIH0sXG4gICAgICB9KTtcbiAgICB9XG4gICAgY29uc3QgYSA9IC1yKDIsIDMpLCBiID0gcigyLCAzKSwgYyA9IHIoMiwgNyk7XG4gICAgcmV0dXJuIG1ha2VFcXVhdGlvbihgZXFfJHtzb2x2ZWRDb3VudH1gLCAzLCBiYXNlLCB7XG4gICAgICBraW5kOiAnbXVsJyxcbiAgICAgIGxlZnQ6IHsga2luZDogJ25lc3RlZCcsIGlubmVyOiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IGEgfSwgZXhwOiBiIH0sXG4gICAgICByaWdodDogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBjIH0sXG4gICAgfSk7XG4gIH1cblxuICAvLyBUaWVyIDQgTWFzdGVyIFF1YW50dW0gQ2lyY3VpdHNcbiAgY29uc3QgcGF0dGVybiA9IHNvbHZlZENvdW50ICUgMztcbiAgaWYgKHBhdHRlcm4gPT09IDApIHtcbiAgICBjb25zdCBhID0gcigyLCAzKSwgYiA9IHIoMiwgMyksIGMgPSByKDIsIDMpLCBkID0gcigzLCA3KTtcbiAgICByZXR1cm4gbWFrZUVxdWF0aW9uKGBlcV8ke3NvbHZlZENvdW50fWAsIDQsIGJhc2UsIHtcbiAgICAgIGtpbmQ6ICdkaXYnLFxuICAgICAgbnVtOiB7XG4gICAgICAgIGtpbmQ6ICduZXN0ZWQnLFxuICAgICAgICBpbm5lcjogeyBraW5kOiAnbXVsJywgbGVmdDogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBhIH0sIHJpZ2h0OiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IGIgfSB9LFxuICAgICAgICBleHA6IGMsXG4gICAgICB9LFxuICAgICAgZGVuOiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IGQgfSxcbiAgICB9KTtcbiAgfVxuICBpZiAocGF0dGVybiA9PT0gMSkge1xuICAgIGNvbnN0IGEgPSAtcigyLCAzKSwgYiA9IC1yKDIsIDMpLCBjID0gcigyLCA1KTtcbiAgICByZXR1cm4gbWFrZUVxdWF0aW9uKGBlcV8ke3NvbHZlZENvdW50fWAsIDQsIGJhc2UsIHtcbiAgICAgIGtpbmQ6ICdkaXYnLFxuICAgICAgbnVtOiB7IGtpbmQ6ICduZXN0ZWQnLCBpbm5lcjogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBhIH0sIGV4cDogYiB9LFxuICAgICAgZGVuOiB7IGtpbmQ6ICdwb3cnLCBiYXNlLCBleHA6IGMgfSxcbiAgICB9KTtcbiAgfVxuICBjb25zdCBhID0gcigzLCA2KSwgYiA9IC1yKDEsIDMpLCBjID0gLShhIC0gYik7XG4gIHJldHVybiBtYWtlRXF1YXRpb24oYGVxXyR7c29sdmVkQ291bnR9YCwgNCwgYmFzZSwge1xuICAgIGtpbmQ6ICdtdWwnLFxuICAgIGxlZnQ6IHsga2luZDogJ2RpdicsIG51bTogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBhIH0sIGRlbjogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBiIH0gfSxcbiAgICByaWdodDogeyBraW5kOiAncG93JywgYmFzZSwgZXhwOiBjIH0sXG4gIH0pO1xufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDVVNUT01fR0VBUl9QQVJUUyB9IGZyb20gJy4uL2RhdGEvcGFydHMnO1xuaW1wb3J0IHR5cGUgeyBHYW1lU3RhdGVTbmFwc2hvdCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBCYW5uZXJTcGVjIHtcbiAga2luZDogJ2NsdWUnIHwgJ2hpbnQnIHwgJ292ZXJsb2FkJyB8ICdzdXJnZSc7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIGJvZHk6IHN0cmluZztcbiAgbWF0aD86IHN0cmluZztcbiAgdHRsTXM/OiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBIdWRDb250cm9sbGVyIHtcbiAgcHJpdmF0ZSByZWFkb25seSBidXM6IEV2ZW50RW1pdHRlcjtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgdGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuU3RhcnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFNvbHZlZCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc29sdmVkJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZFN1cmdlQmFkZ2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXN1cmdlLWJhZGdlJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IHN1cmdlUGlwcyA9IFtcbiAgICBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3VyZ2UtcGlwLTAnKSEsXG4gICAgZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3N1cmdlLXBpcC0xJykhLFxuICAgIGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdXJnZS1waXAtMicpISxcbiAgXTtcbiAgcHJpdmF0ZSByZWFkb25seSBodWRUaWVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10aWVyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZEV4cHIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWV4cHInKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkVGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10YXJnZXQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkUmh5dGhtQmFyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1yaHl0aG0tYmFyJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGh1ZEJhbm5lcnMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJhbm5lcnMnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkU3BhcmtzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zcGFya3MnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgaHVkUGFydHNCYWRnZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcGFydHMtYmFkZ2UnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuTXV0ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbXV0ZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkhlbHAgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWhlbHAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSByZWFkb25seSBidG5DbHVlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1jbHVlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0blNwYXJrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1zcGFyaycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHJlYWRvbmx5IGJ0bkJheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYmF5JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgcmVhZG9ubHkgY29udHJvbEhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29udHJvbC1oaW50JykhO1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgYmF5TW9kYWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmF5LW1vZGFsJykhO1xuICBwcml2YXRlIHJlYWRvbmx5IGJheUdyaWQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYmF5LWdyaWQnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuQmF5Q2xvc2UgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWJheS1jbG9zZScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgcmVhZG9ubHkgaGVscE1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2hlbHAtbW9kYWwnKSE7XG4gIHByaXZhdGUgcmVhZG9ubHkgYnRuSGVscENsb3NlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwLWNsb3NlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBsYXRlc3RTdGF0ZTogR2FtZVN0YXRlU25hcHNob3QgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBiYW5uZXJUaW1lcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoYnVzOiBFdmVudEVtaXR0ZXIpIHtcbiAgICB0aGlzLmJ1cyA9IGJ1cztcbiAgICB0aGlzLnVwZGF0ZURldmljZUhpbnQoKTtcbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRGV2aWNlSGludCgpOiB2b2lkIHtcbiAgICBjb25zdCBjb2Fyc2UgPSB3aW5kb3cubWF0Y2hNZWRpYT8uKCcocG9pbnRlcjogY29hcnNlKScpLm1hdGNoZXM7XG4gICAgdGhpcy5jb250cm9sSGludC50ZXh0Q29udGVudCA9IGNvYXJzZVxuICAgICAgPyAnVGFwIGEgZ2VhciBvciBkcmFnIHRoZSBnbG93aW5nIHJpbmcgb250byBpdCdcbiAgICAgIDogJ0NsaWNrIGEgZ2VhciBvciBkcmFnIHRoZSBnbG93aW5nIHJpbmcgXHUwMEI3IEtleXMgMVx1MjAxMzUnO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5idG5TdGFydC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6c3RhcnQnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuYnRuTXV0ZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYnVzLmVtaXQoJ3VpOm11dGUnKSk7XG4gICAgdGhpcy5idG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6Y2xpY2snKTtcbiAgICAgIHRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuSGVscENsb3NlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5idXMuZW1pdCgndWk6Y2xpY2snKTtcbiAgICAgIHRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5DbHVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5idXMuZW1pdCgndWk6Y2x1ZScpKTtcbiAgICB0aGlzLmJ0bkhpbnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTpoaW50JykpO1xuICAgIHRoaXMuYnRuU3BhcmsuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTpzcGFyaycpKTtcbiAgICB0aGlzLmJ0bkJheS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOmNsaWNrJyk7XG4gICAgICB0aGlzLnJlbmRlckJheU1vZGFsKCk7XG4gICAgICB0aGlzLmJheU1vZGFsLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQmF5Q2xvc2UuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCd1aTpjbGljaycpO1xuICAgICAgdGhpcy5iYXlNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIC8vIEdsb2JhbCBrZXlib2FyZCBzaG9ydGN1dHNcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBpZiAoIXRoaXMubGF0ZXN0U3RhdGUpIHJldHVybjtcbiAgICAgIGlmICh0aGlzLmxhdGVzdFN0YXRlLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpICYmICF0aGlzLmJ0blN0YXJ0LmRpc2FibGVkKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnN0YXJ0Jyk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJykge1xuICAgICAgICB0aGlzLmJheU1vZGFsLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICB0aGlzLmhlbHBNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKCF0aGlzLmJheU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykgfHwgIXRoaXMuaGVscE1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGUua2V5ID49ICcxJyAmJiBlLmtleSA8PSAnNScpIHtcbiAgICAgICAgY29uc3QgcnVsZXMgPSBbJ21lcmdlcicsICdzcGxpdHRlcicsICdwb3dlcicsICdpbnZlcnRlcicsICd6ZXJvJ10gYXMgY29uc3Q7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOnJ1bGUnLCBydWxlc1tOdW1iZXIoZS5rZXkpIC0gMV0pO1xuICAgICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAncScpIHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6Y2x1ZScpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAndycpIHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6aGludCcpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZScpIHtcbiAgICAgICAgdGhpcy5idXMuZW1pdCgndWk6c3BhcmsnKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ2InKSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOmNsaWNrJyk7XG4gICAgICAgIHRoaXMucmVuZGVyQmF5TW9kYWwoKTtcbiAgICAgICAgdGhpcy5iYXlNb2RhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIH0gZWxzZSBpZiAoZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ20nKSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ3VpOm11dGUnKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzZXRSZWFkeSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFydC50ZXh0Q29udGVudCA9ICdFTkdBR0UgRU5HSU5FJztcbiAgfVxuXG4gIHB1YmxpYyBzeW5jU3RhdGUoc3RhdGU6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgdGhpcy5sYXRlc3RTdGF0ZSA9IHN0YXRlO1xuICAgIGlmIChzdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QuYWRkKCdodWQtaGlkZGVuJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5odWRMYXllci5jbGFzc0xpc3QucmVtb3ZlKCdodWQtaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy5odWRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzdGF0ZS5zY29yZSk7XG4gICAgdGhpcy5odWRTb2x2ZWQudGV4dENvbnRlbnQgPSBTdHJpbmcoc3RhdGUuc29sdmVkKTtcbiAgICB0aGlzLmh1ZFRpZXIudGV4dENvbnRlbnQgPSBzdGF0ZS5zdXJnZUFjdGl2ZVxuICAgICAgPyBgVElFUiAke3N0YXRlLnRpZXJ9IFx1MDBCNyBTVVJHRSAke3N0YXRlLnN1cmdlTXVsdGlwbGllcn1cdTAwRDdgXG4gICAgICA6IGBUSUVSICR7c3RhdGUudGllcn0gQ0lSQ1VJVGA7XG4gICAgdGhpcy5odWRFeHByLnRleHRDb250ZW50ID0gc3RhdGUuY3VycmVudEV4cHI7XG4gICAgdGhpcy5odWRUYXJnZXQudGV4dENvbnRlbnQgPSBzdGF0ZS50YXJnZXRFeHByO1xuXG4gICAgY29uc3QgcmF0aW8gPSBzdGF0ZS5yaHl0aG1EdXJhdGlvbiA+IDAgPyBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBzdGF0ZS5yaHl0aG1SZW1haW5pbmcgLyBzdGF0ZS5yaHl0aG1EdXJhdGlvbikpIDogMDtcbiAgICB0aGlzLmh1ZFJoeXRobUJhci5zdHlsZS53aWR0aCA9IGAkeyhyYXRpbyAqIDEwMCkudG9GaXhlZCgxKX0lYDtcblxuICAgIGlmIChzdGF0ZS5zdXJnZUFjdGl2ZSkge1xuICAgICAgdGhpcy5odWRTdXJnZUJhZGdlLnRleHRDb250ZW50ID0gYFNVUkdFICR7c3RhdGUuc3VyZ2VNdWx0aXBsaWVyfVx1MDBEN2A7XG4gICAgICB0aGlzLmh1ZFN1cmdlQmFkZ2UuY2xhc3NMaXN0LmFkZCgnYWN0aXZlJyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaHVkU3VyZ2VCYWRnZS50ZXh0Q29udGVudCA9IGAke3N0YXRlLnN1cmdlQ2hhcmdlfS8zYDtcbiAgICAgIHRoaXMuaHVkU3VyZ2VCYWRnZS5jbGFzc0xpc3QucmVtb3ZlKCdhY3RpdmUnKTtcbiAgICB9XG5cbiAgICB0aGlzLnN1cmdlUGlwcy5mb3JFYWNoKChwaXAsIGlkeCkgPT4ge1xuICAgICAgaWYgKHN0YXRlLnN1cmdlQWN0aXZlIHx8IGlkeCA8IHN0YXRlLnN1cmdlQ2hhcmdlKSB7XG4gICAgICAgIHBpcC5jbGFzc0xpc3QuYWRkKCdmaWxsZWQnKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHBpcC5jbGFzc0xpc3QucmVtb3ZlKCdmaWxsZWQnKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaHVkU3BhcmtzLnRleHRDb250ZW50ID0gU3RyaW5nKHN0YXRlLnNwYXJrcyk7XG4gICAgdGhpcy5idG5TcGFyay5kaXNhYmxlZCA9IHN0YXRlLnNwYXJrcyA8PSAwO1xuXG4gICAgdGhpcy5odWRQYXJ0c0JhZGdlLnRleHRDb250ZW50ID0gYCR7c3RhdGUuaW5zdGFsbGVkUGFydHMubGVuZ3RofS8zYDtcbiAgICBjb25zdCBoYXNVbmluc3RhbGxlZFVubG9jayA9XG4gICAgICBzdGF0ZS51bmxvY2tlZFBhcnRzLmxlbmd0aCA+IHN0YXRlLmluc3RhbGxlZFBhcnRzLmxlbmd0aCAmJiBzdGF0ZS5pbnN0YWxsZWRQYXJ0cy5sZW5ndGggPCAzO1xuICAgIHRoaXMuYnRuQmF5LmNsYXNzTGlzdC50b2dnbGUoJ2hhcy11bmxvY2snLCBoYXNVbmluc3RhbGxlZFVubG9jayk7XG5cbiAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBzdGF0ZS5tdXRlZCA/ICdBVURJTzogT0ZGJyA6ICdBVURJTzogT04nO1xuXG4gICAgaWYgKCF0aGlzLmJheU1vZGFsLmNsYXNzTGlzdC5jb250YWlucygnaGlkZGVuJykpIHtcbiAgICAgIHRoaXMucmVuZGVyQmF5TW9kYWwoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2hvd0Jhbm5lcihzcGVjOiBCYW5uZXJTcGVjKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYmFubmVyVGltZXIgIT09IG51bGwpIHtcbiAgICAgIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5iYW5uZXJUaW1lcik7XG4gICAgICB0aGlzLmJhbm5lclRpbWVyID0gbnVsbDtcbiAgICB9XG4gICAgdGhpcy5odWRCYW5uZXJzLmlubmVySFRNTCA9ICcnO1xuICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICBjYXJkLmNsYXNzTmFtZSA9IGBiYW5uZXItY2FyZCAke3NwZWMua2luZH1gO1xuICAgIGNvbnN0IHRleHRXcmFwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgY29uc3QgdGl0bGVFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3N0cm9uZycpO1xuICAgIHRpdGxlRWwudGV4dENvbnRlbnQgPSBgJHtzcGVjLnRpdGxlfSBgO1xuICAgIHRleHRXcmFwLmFwcGVuZENoaWxkKHRpdGxlRWwpO1xuICAgIGNvbnN0IGJvZHlFbCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICBib2R5RWwudGV4dENvbnRlbnQgPSBzcGVjLmJvZHk7XG4gICAgdGV4dFdyYXAuYXBwZW5kQ2hpbGQoYm9keUVsKTtcbiAgICBpZiAoc3BlYy5tYXRoKSB7XG4gICAgICBjb25zdCBiciA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2JyJyk7XG4gICAgICBjb25zdCBtYXRoRWwgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJyk7XG4gICAgICBtYXRoRWwuY2xhc3NOYW1lID0gJ2Jhbm5lci1tYXRoJztcbiAgICAgIG1hdGhFbC50ZXh0Q29udGVudCA9IHNwZWMubWF0aDtcbiAgICAgIHRleHRXcmFwLmFwcGVuZENoaWxkKGJyKTtcbiAgICAgIHRleHRXcmFwLmFwcGVuZENoaWxkKG1hdGhFbCk7XG4gICAgfVxuXG4gICAgY29uc3QgY2xvc2VCdG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICBjbG9zZUJ0bi5jbGFzc05hbWUgPSAnYmFubmVyLWNsb3NlJztcbiAgICBjbG9zZUJ0bi50ZXh0Q29udGVudCA9ICdcdTAwRDcnO1xuICAgIGNsb3NlQnRuLnNldEF0dHJpYnV0ZSgnYXJpYS1sYWJlbCcsICdDbG9zZScpO1xuICAgIGNsb3NlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jbGVhckJhbm5lcigpO1xuICAgIH0pO1xuXG4gICAgY2FyZC5hcHBlbmRDaGlsZCh0ZXh0V3JhcCk7XG4gICAgY2FyZC5hcHBlbmRDaGlsZChjbG9zZUJ0bik7XG4gICAgdGhpcy5odWRCYW5uZXJzLmFwcGVuZENoaWxkKGNhcmQpO1xuXG4gICAgaWYgKHNwZWMudHRsTXMgJiYgc3BlYy50dGxNcyA+IDApIHtcbiAgICAgIHRoaXMuYmFubmVyVGltZXIgPSB3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICAgIHRoaXMuY2xlYXJCYW5uZXIoKTtcbiAgICAgIH0sIHNwZWMudHRsTXMpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBjbGVhckJhbm5lcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5iYW5uZXJUaW1lciAhPT0gbnVsbCkge1xuICAgICAgd2luZG93LmNsZWFyVGltZW91dCh0aGlzLmJhbm5lclRpbWVyKTtcbiAgICAgIHRoaXMuYmFubmVyVGltZXIgPSBudWxsO1xuICAgIH1cbiAgICB0aGlzLmh1ZEJhbm5lcnMuaW5uZXJIVE1MID0gJyc7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckJheU1vZGFsKCk6IHZvaWQge1xuICAgIGNvbnN0IHN0YXRlID0gdGhpcy5sYXRlc3RTdGF0ZTtcbiAgICBpZiAoIXN0YXRlKSByZXR1cm47XG4gICAgdGhpcy5iYXlHcmlkLmlubmVySFRNTCA9ICcnO1xuXG4gICAgZm9yIChjb25zdCBwYXJ0IG9mIENVU1RPTV9HRUFSX1BBUlRTKSB7XG4gICAgICBjb25zdCB1bmxvY2tlZCA9IHN0YXRlLnVubG9ja2VkUGFydHMuaW5jbHVkZXMocGFydC5pZCk7XG4gICAgICBjb25zdCBpbnN0YWxsZWQgPSBzdGF0ZS5pbnN0YWxsZWRQYXJ0cy5pbmNsdWRlcyhwYXJ0LmlkKTtcbiAgICAgIGNvbnN0IGNhcmQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdkaXYnKTtcbiAgICAgIGNhcmQuY2xhc3NOYW1lID0gYHBhcnQtY2FyZCR7dW5sb2NrZWQgPyAnIHVubG9ja2VkJyA6ICcnfSR7aW5zdGFsbGVkID8gJyBpbnN0YWxsZWQnIDogJyd9YDtcblxuICAgICAgY29uc3QgaGVhZCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgICAgY29uc3QgaDQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdoNCcpO1xuICAgICAgaDQudGV4dENvbnRlbnQgPSBgJHtwYXJ0Lm5hbWV9IFx1MDBCNyAke3BhcnQuYm9udXNUYWd9YDtcbiAgICAgIGNvbnN0IHAgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdwJyk7XG4gICAgICBwLnRleHRDb250ZW50ID0gcGFydC5lZmZlY3Q7XG4gICAgICBoZWFkLmFwcGVuZENoaWxkKGg0KTtcbiAgICAgIGhlYWQuYXBwZW5kQ2hpbGQocCk7XG5cbiAgICAgIGNvbnN0IGJ0biA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2J1dHRvbicpO1xuICAgICAgYnRuLmNsYXNzTmFtZSA9IGBwYXJ0LWFjdGlvbiR7aW5zdGFsbGVkID8gJyBpbnN0YWxsZWQnIDogdW5sb2NrZWQgPyAnIGluc3RhbGwnIDogJyd9YDtcbiAgICAgIGlmICghdW5sb2NrZWQpIHtcbiAgICAgICAgYnRuLnRleHRDb250ZW50ID0gJ0xvY2tlZCAoVHJpZ2dlciBFbmVyZ3kgU3VyZ2UpJztcbiAgICAgICAgYnRuLmRpc2FibGVkID0gdHJ1ZTtcbiAgICAgIH0gZWxzZSBpZiAoaW5zdGFsbGVkKSB7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9ICdJbnN0YWxsZWQgXHUwMEI3IENsaWNrIHRvIFJlbW92ZSc7XG4gICAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuYnVzLmVtaXQoJ3VpOnRvZ2dsZVBhcnQnLCBwYXJ0LmlkKSk7XG4gICAgICB9IGVsc2UgaWYgKHN0YXRlLmluc3RhbGxlZFBhcnRzLmxlbmd0aCA+PSAzKSB7XG4gICAgICAgIGJ0bi50ZXh0Q29udGVudCA9ICdTb2NrZXRzIEZ1bGwgKFJlbW92ZSAxIEZpcnN0KSc7XG4gICAgICAgIGJ0bi5kaXNhYmxlZCA9IHRydWU7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBidG4udGV4dENvbnRlbnQgPSAnSW5zdGFsbCBpbnRvIEVuZ2luZSBTb2NrZXQnO1xuICAgICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLmJ1cy5lbWl0KCd1aTp0b2dnbGVQYXJ0JywgcGFydC5pZCkpO1xuICAgICAgfVxuXG4gICAgICBjYXJkLmFwcGVuZENoaWxkKGhlYWQpO1xuICAgICAgY2FyZC5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgdGhpcy5iYXlHcmlkLmFwcGVuZENoaWxkKGNhcmQpO1xuICAgIH1cbiAgfVxufVxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdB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LFdBQVcsTUFBTTtBQUN0QixnQkFBVSxXQUFXO0FBQ3JCLFVBQUksVUFBVSxZQUFZLFlBQVksQ0FBQztBQUFBLElBQ3pDLENBQUM7QUFFRCxRQUFJLEdBQUcsWUFBWSxNQUFNO0FBQ3ZCLGdCQUFVLEtBQUssVUFBVTtBQUFBLElBQzNCLENBQUM7QUFHRCxXQUFPLE9BQU87QUFBQSxNQUNaLE9BQU8sWUFBWSxZQUFZO0FBQUEsTUFDL0IsSUFBSSxTQUF1QjtBQUN6QixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFdBQVcsSUFBSSxHQUFHLENBQUM7QUFDdkQsY0FBTSxLQUFLLFVBQVU7QUFDckIsaUJBQVMsSUFBSSxHQUFHLElBQUksT0FBTyxLQUFLO0FBQzlCLHNCQUFZLGVBQWUsRUFBRTtBQUFBLFFBQy9CO0FBQ0EsY0FBTSxPQUFPLFlBQVksWUFBWTtBQUNyQyxhQUFLLFFBQVE7QUFDYixZQUFJLFVBQVUsSUFBSTtBQUFBLE1BQ3BCO0FBQUEsTUFDQSxRQUFjO0FBQ1osb0JBQVksVUFBVSxJQUFJO0FBQUEsTUFDNUI7QUFBQSxNQUNBLFNBQWU7QUFDYixvQkFBWSxVQUFVLEtBQUs7QUFBQSxNQUM3QjtBQUFBLE1BQ0EsVUFBVSxNQUFzQjtBQUM5QixvQkFBWSxVQUFVLElBQUk7QUFBQSxNQUM1QjtBQUFBLE1BQ0EsWUFBa0I7QUFDaEIsb0JBQVksVUFBVTtBQUFBLE1BQ3hCO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJwYXR0ZXJuIiwgImEiLCAiYiIsICJjIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
