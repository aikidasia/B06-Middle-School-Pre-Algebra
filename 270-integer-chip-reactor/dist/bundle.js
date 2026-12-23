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

  // ../tmp/pf-build-phaser-shim-jR4EFM/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-jR4EFM/phaser-global-shim.cjs"(exports, module) {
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
  var TRACKS = {
    bgm: "assets/audio/bgm_reactor.mp3",
    place_pos: "assets/audio/sfx_place_pos.wav",
    place_neg: "assets/audio/sfx_place_neg.wav",
    zero_pair: "assets/audio/sfx_zero_pair.wav",
    annihilate: "assets/audio/sfx_annihilate.wav",
    extract: "assets/audio/sfx_extract.wav",
    stabilize: "assets/audio/sfx_stabilize.wav",
    warning: "assets/audio/sfx_warning.wav",
    click: "assets/audio/sfx_click.wav"
  };
  var ReactorAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.28,
        sfxVolume: 0.65,
        muteStorageKey: "integer_chip_reactor_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.28, fadeMs: 600 });
      }
    }
    play(key, rate = 1) {
      this.mgr.unlock();
      this.mgr.playSfx(key, { volume: 0.72, rate, jitter: 0.04 });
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
    dispose() {
      this.mgr.dispose();
    }
  };

  // src/levels.ts
  function gcd(a, b) {
    let x = Math.abs(a);
    let y = Math.abs(b);
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x || 1;
  }
  function formatUnits(units, unit, showPlus = true) {
    if (units === 0) return "0";
    const sign = units > 0 ? showPlus ? "+" : "" : "\u2212";
    const absNum = Math.abs(units * unit.num);
    const den = unit.den;
    if (unit.format === "int") {
      return `${sign}${absNum / den}`;
    }
    if (unit.format === "dec") {
      const val = absNum / den;
      const str = Number(val.toFixed(4)).toString();
      return `${sign}${str}`;
    }
    const g = gcd(absNum, den);
    const sNum = absNum / g;
    const sDen = den / g;
    if (sDen === 1) {
      return `${sign}${sNum}`;
    }
    return `${sign}${sNum}/${sDen}`;
  }
  function formatUnitLabel(unit) {
    if (unit.format === "int") return `${unit.num}`;
    if (unit.format === "dec") return Number((unit.num / unit.den).toFixed(4)).toString();
    const g = gcd(unit.num, unit.den);
    return `${unit.num / g}/${unit.den / g}`;
  }
  function formatChipText(sign, unit) {
    const s = sign > 0 ? "+" : "\u2212";
    return `${s}${formatUnitLabel(unit)}`;
  }
  var U_INT = { num: 1, den: 1, format: "int" };
  var U_HALF_DEC = { num: 1, den: 2, format: "dec" };
  var U_QTR_DEC = { num: 1, den: 4, format: "dec" };
  var U_QTR_FRAC = { num: 1, den: 4, format: "frac" };
  var LEVELS = [
    {
      id: 1,
      sectorName: "Sector 01",
      category: "Integer Addition",
      expression: "3 + (\u22122)",
      unit: U_INT,
      startUnits: 3,
      op: "add",
      operandUnits: -2,
      targetUnits: 1,
      prompt: "Add 2 negative (\u22121) ions, annihilate opposite pairs, then predict & Stabilize.",
      hint: 'Click "Add \u22121" twice, press "Annihilate Pairs" (or drag + and \u2212 together), set Net Charge to +1, and click Stabilize.',
      takeaway: "2 positive and 2 negative ions canceled as zero-pairs, leaving +1 net charge."
    },
    {
      id: 2,
      sectorName: "Sector 02",
      category: "Integer Addition",
      expression: "\u22124 + 1",
      unit: U_INT,
      startUnits: -4,
      op: "add",
      operandUnits: 1,
      targetUnits: -3,
      prompt: "Add 1 positive (+1) ion, cancel the zero-pair, and stabilize the net charge.",
      hint: "Start with 4 negative ions. Add 1 positive (+1) ion, cancel 1 zero-pair, and predict \u22123.",
      takeaway: "Adding +1 cancels one negative ion, moving \u22124 up to \u22123."
    },
    {
      id: 3,
      sectorName: "Sector 03",
      category: "Integer Subtraction",
      expression: "\u22123 \u2212 (\u22121)",
      unit: U_INT,
      startUnits: -3,
      op: "sub",
      operandUnits: -1,
      targetUnits: -2,
      prompt: "Extract 1 negative (\u22121) ion using Extract Mode or by dragging it to the right port.",
      hint: 'Toggle "Extract Mode" (or drag a \u22121 ion into the right Extraction Port) to remove 1 negative ion. Predict \u22122.',
      takeaway: "Pulling out a negative ion makes the chamber less negative: \u22123 \u2212 (\u22121) = \u22122."
    },
    {
      id: 4,
      sectorName: "Sector 04",
      category: "Zero-Pair Lab",
      expression: "2 \u2212 (\u22123)",
      unit: U_INT,
      startUnits: 2,
      op: "sub",
      operandUnits: -3,
      targetUnits: 5,
      prompt: "Need to remove 3 (\u22121) ions, but none are here! Spawn 3 Zero-Pairs (\xB1), then extract the 3 (\u22121) ions.",
      hint: 'Click "Zero-Pair (\xB1)" 3 times (net charge stays +2). Then extract all 3 negative (\u22121) ions. Count the +1 ions left: +5!',
      takeaway: "Removing 3 negatives from zero-pairs left 3 extra positives behind: 2 \u2212 (\u22123) = 2 + 3 = +5!",
      highlightZeroPair: true
    },
    {
      id: 5,
      sectorName: "Sector 05",
      category: "Zero-Pair Lab",
      expression: "\u22122 \u2212 3",
      unit: U_INT,
      startUnits: -2,
      op: "sub",
      operandUnits: 3,
      targetUnits: -5,
      prompt: "Subtract 3 positive (+1) ions. Spawn Zero-Pairs (\xB1) so you have (+1) ions to extract!",
      hint: "Spawn 3 Zero-Pairs (\xB1), then extract the 3 positive (+1) ions. You are left with 5 negative ions (\u22125).",
      takeaway: "Subtracting +3 is the same as adding \u22123: \u22122 \u2212 3 = \u22125.",
      highlightZeroPair: true
    },
    {
      id: 6,
      sectorName: "Sector 06",
      category: "Decimal Addition",
      expression: "\u22121.5 + 2.5",
      unit: U_HALF_DEC,
      startUnits: -3,
      op: "add",
      operandUnits: 5,
      targetUnits: 2,
      prompt: "Each chip is 0.5. Add +2.5 (five +0.5 ions), cancel zero-pairs, and predict the net charge.",
      hint: "Add five (+0.5) ions, annihilate the 3 zero-pairs, and two (+0.5) ions remain = +1.",
      takeaway: "Three 0.5 zero-pairs canceled out, leaving two +0.5 ions = +1."
    },
    {
      id: 7,
      sectorName: "Sector 07",
      category: "Decimal Subtraction",
      expression: "1.5 \u2212 (\u22120.5)",
      unit: U_HALF_DEC,
      startUnits: 3,
      op: "sub",
      operandUnits: -1,
      targetUnits: 4,
      prompt: "Subtract \u22120.5! Spawn a Zero-Pair (\xB1) of 0.5 chips, then extract the (\u22120.5) ion.",
      hint: 'Click "Zero-Pair (\xB1)" once, extract the \u22120.5 ion, and four +0.5 ions remain = +2.',
      takeaway: "Subtracting \u22120.5 increases the charge by +0.5: 1.5 \u2212 (\u22120.5) = +2.",
      highlightZeroPair: true
    },
    {
      id: 8,
      sectorName: "Sector 08",
      category: "Decimal Mastery",
      expression: "\u22120.5 \u2212 (\u22121.25)",
      unit: U_QTR_DEC,
      startUnits: -2,
      op: "sub",
      operandUnits: -5,
      targetUnits: 3,
      prompt: "Each chip is 0.25. Remove 5 (\u22120.25) ions\u2014spawn 3 Zero-Pairs (\xB1) to supply the extra negatives!",
      hint: "You already have 2 (\u22120.25) ions. Spawn 3 Zero-Pairs (\xB1) to get 5 total (\u22120.25) ions, then extract all 5 negatives. Remaining: +0.75.",
      takeaway: "Extracting 5 negative quarters left 3 positive quarters behind: \u22120.5 \u2212 (\u22121.25) = +0.75.",
      highlightZeroPair: true
    },
    {
      id: 9,
      sectorName: "Sector 09",
      category: "Fraction Addition",
      expression: "1/2 + (\u22123/4)",
      unit: U_QTR_FRAC,
      startUnits: 2,
      op: "add",
      operandUnits: -3,
      targetUnits: -1,
      prompt: "Chamber holds 1/2 (two +1/4 ions). Add \u22123/4 (three \u22121/4 ions) and annihilate pairs.",
      hint: "Add three (\u22121/4) ions, annihilate 2 zero-pairs, and one (\u22121/4) ion remains: \u22121/4.",
      takeaway: "2/4 + (\u22123/4) leaves one negative quarter: \u22121/4."
    },
    {
      id: 10,
      sectorName: "Sector 10",
      category: "Fraction Mastery",
      expression: "\u22121/4 \u2212 (\u22123/4)",
      unit: U_QTR_FRAC,
      startUnits: -1,
      op: "sub",
      operandUnits: -3,
      targetUnits: 2,
      prompt: "Final Sector! Remove three (\u22121/4) ions by spawning 2 Zero-Pairs (\xB1) and extracting all negatives.",
      hint: "Spawn 2 Zero-Pairs (\xB1), extract all 3 (\u22121/4) ions, and two (+1/4) ions remain = +1/2!",
      takeaway: "\u22121/4 \u2212 (\u22123/4) = \u22121/4 + 3/4 = +2/4 = +1/2. Reactor fully stabilized!",
      highlightZeroPair: true
    }
  ];

  // src/hud.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    unlockedLevel: 0,
    currentLevel: 0,
    score: 0,
    highScore: 0
  };
  function el(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`Missing HUD element #${id}`);
    return node;
  }
  var HudController = class {
    scene;
    audio;
    save = { ...DEFAULT_SAVE };
    unsubscribeAutoSave;
    // DOM references
    hudRoot = el("hud-root");
    overlayTitle = el("overlay-title");
    overlayComplete = el("overlay-complete");
    overlayHelp = el("overlay-help");
    overlayVictory = el("overlay-victory");
    sectorNum = el("hud-sector-num");
    sectorCat = el("hud-sector-cat");
    exprText = el("hud-expression");
    unitPill = el("hud-unit-pill");
    scoreVal = el("hud-score");
    streakVal = el("hud-streak");
    statusStrip = el("hud-status");
    lblAddPos = el("lbl-add-pos");
    lblAddNeg = el("lbl-add-neg");
    btnZeroPair = el("btn-zero-pair");
    btnExtractMode = el("btn-extract-mode");
    predictVal = el("hud-predict-val");
    telPos = el("tel-pos");
    telNeg = el("tel-neg");
    telTip = el("tel-tip");
    btnStart = el("btn-start");
    btnContinue = el("btn-continue");
    btnMute = el("btn-mute");
    completeEq = el("complete-equation");
    completeTakeaway = el("complete-takeaway");
    helpLevelHint = el("help-level-hint");
    victoryStats = el("victory-stats");
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.bindButtons();
      this.bindSceneEvents();
      this.bindKeyboard();
      this.updatePointerCopy();
      void this.hydrateSave();
    }
    async hydrateSave() {
      const raw = await loadState("save_slot_1", DEFAULT_SAVE);
      if (raw && typeof raw === "object") {
        const unlocked = Number.isFinite(raw.unlockedLevel) ? Math.max(0, Math.min(LEVELS.length - 1, raw.unlockedLevel)) : 0;
        const cur = Number.isFinite(raw.currentLevel) ? Math.max(0, Math.min(LEVELS.length - 1, raw.currentLevel)) : 0;
        this.save = {
          schemaVersion: 1,
          unlockedLevel: unlocked,
          currentLevel: cur,
          score: Number.isFinite(raw.score) ? raw.score : 0,
          highScore: Number.isFinite(raw.highScore) ? raw.highScore : 0
        };
      }
      if (this.save.currentLevel > 0) {
        this.btnContinue.textContent = `Continue Sector ${this.save.currentLevel + 1}`;
        this.btnContinue.classList.remove("hidden");
      }
      this.unsubscribeAutoSave = registerAutoSave(
        () => ({
          save_slot_1: this.save,
          high_score: this.save.highScore
        }),
        { intervalMs: 12e3 }
      );
    }
    updatePointerCopy() {
      const isTouch = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
      this.telTip.textContent = isTouch ? "Tip: Drag opposite ions together to cancel, or tap Extract Mode to pull ions out." : "Tip: Drag opposite ions together to cancel, or drag to the right port to extract.";
    }
    bindButtons() {
      this.btnStart.addEventListener("click", () => {
        this.startAt(0);
      });
      this.btnContinue.addEventListener("click", () => {
        this.startAt(this.save.currentLevel);
      });
      el("btn-add-pos").addEventListener("click", () => {
        this.scene.addIon(1);
      });
      el("btn-add-neg").addEventListener("click", () => {
        this.scene.addIon(-1);
      });
      this.btnZeroPair.addEventListener("click", () => {
        this.scene.spawnZeroPair();
      });
      el("btn-annihilate").addEventListener("click", () => {
        this.scene.annihilateAllPairs();
      });
      this.btnExtractMode.addEventListener("click", () => {
        this.scene.toggleExtractMode();
      });
      el("btn-pred-down").addEventListener("click", () => {
        this.scene.adjustPrediction(-1);
      });
      el("btn-pred-up").addEventListener("click", () => {
        this.scene.adjustPrediction(1);
      });
      el("btn-stabilize").addEventListener("click", () => {
        this.scene.attemptStabilize();
      });
      el("btn-reset").addEventListener("click", () => {
        this.scene.resetLevel();
      });
      el("btn-hint").addEventListener("click", () => {
        this.audio.play("click");
        const lvl = this.scene.getCurrentLevel();
        this.helpLevelHint.textContent = `Sector ${lvl.id} Hint: ${lvl.hint}`;
        this.overlayHelp.classList.remove("hidden");
      });
      el("btn-close-help").addEventListener("click", () => {
        this.audio.play("click");
        this.overlayHelp.classList.add("hidden");
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
      });
      el("btn-next-level").addEventListener("click", () => {
        this.overlayComplete.classList.add("hidden");
        this.scene.nextLevel();
      });
      el("btn-play-again").addEventListener("click", () => {
        this.overlayVictory.classList.add("hidden");
        this.startAt(0);
      });
    }
    startAt(levelIdx) {
      this.overlayTitle.classList.add("hidden");
      this.overlayComplete.classList.add("hidden");
      this.overlayVictory.classList.add("hidden");
      this.overlayHelp.classList.add("hidden");
      this.hudRoot.classList.remove("hidden");
      this.scene.startShift(levelIdx);
    }
    bindSceneEvents() {
      this.scene.bus.on("level-loaded", (lvl, idx) => {
        this.sectorNum.textContent = `SECTOR ${idx + 1}/${LEVELS.length}`;
        this.sectorCat.textContent = lvl.category;
        this.exprText.textContent = lvl.expression;
        const uLbl = formatUnitLabel(lvl.unit);
        this.unitPill.textContent = `1 chip = ${uLbl}`;
        this.lblAddPos.textContent = `Add +${uLbl}`;
        this.lblAddNeg.textContent = `Add \u2212${uLbl}`;
        this.btnZeroPair.classList.toggle("pulse-hint", Boolean(lvl.highlightZeroPair));
      });
      this.scene.bus.on("status", (msg, tone) => {
        this.statusStrip.textContent = msg;
        this.statusStrip.classList.remove("warn", "ok");
        if (tone === "warn") this.statusStrip.classList.add("warn");
        else if (tone === "ok") this.statusStrip.classList.add("ok");
      });
      this.scene.bus.on("telemetry", (t) => {
        const lvl = this.scene.getCurrentLevel();
        this.scoreVal.textContent = String(t.score);
        this.streakVal.textContent = String(t.streak);
        this.telPos.textContent = `${t.posCount} (+)`;
        this.telNeg.textContent = `${t.negCount} (\u2212)`;
        this.predictVal.textContent = formatUnits(t.predictedUnits, lvl.unit, true);
        this.predictVal.classList.remove("pos", "neg");
        if (t.predictedUnits > 0) this.predictVal.classList.add("pos");
        else if (t.predictedUnits < 0) this.predictVal.classList.add("neg");
        const isExtract = t.mode === "extract";
        this.btnExtractMode.classList.toggle("active", isExtract);
        this.btnExtractMode.textContent = isExtract ? "\u26A1 Extract: ON" : "\u26A1 Extract: OFF";
        this.btnMute.textContent = this.audio.isMuted() ? "\u{1F507}" : "\u{1F50A}";
      });
      this.scene.bus.on("level-complete", (lvl, t) => {
        this.completeEq.textContent = `${lvl.expression} = ${formatUnits(lvl.targetUnits, lvl.unit, true)}`;
        this.completeTakeaway.textContent = lvl.takeaway;
        const nextBtn = el("btn-next-level");
        nextBtn.textContent = t.levelIndex + 1 < LEVELS.length ? "Next Sector \u2192" : "View Summary \u2192";
        this.overlayComplete.classList.remove("hidden");
        const nextIdx = Math.min(LEVELS.length - 1, t.levelIndex + 1);
        this.save = {
          schemaVersion: 1,
          unlockedLevel: Math.max(this.save.unlockedLevel, nextIdx),
          currentLevel: nextIdx,
          score: t.score,
          highScore: Math.max(this.save.highScore, t.score)
        };
        void saveState("save_slot_1", this.save);
      });
      this.scene.bus.on("victory", (t) => {
        const acc = t.attempts > 0 ? Math.round(t.correctCount / t.attempts * 100) : 100;
        this.victoryStats.textContent = `Final Score: ${t.score}  \xB7  Accuracy: ${acc}%`;
        this.hudRoot.classList.add("hidden");
        this.overlayVictory.classList.remove("hidden");
        this.save = {
          ...this.save,
          currentLevel: 0,
          highScore: Math.max(this.save.highScore, t.score)
        };
        void saveState("save_slot_1", this.save);
      });
    }
    bindKeyboard() {
      window.addEventListener("keydown", (e) => {
        if (this.scene.getScreen() === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.startAt(0);
          }
          return;
        }
        if (!this.overlayHelp.classList.contains("hidden")) {
          if (e.key === "Escape") this.overlayHelp.classList.add("hidden");
          return;
        }
        if (this.scene.getScreen() === "level_complete") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.overlayComplete.classList.add("hidden");
            this.scene.nextLevel();
          }
          return;
        }
        if (this.scene.getScreen() !== "playing") return;
        switch (e.key) {
          case "+":
          case "=":
            this.scene.addIon(1);
            break;
          case "-":
          case "_":
            this.scene.addIon(-1);
            break;
          case "z":
          case "Z":
            this.scene.spawnZeroPair();
            break;
          case "a":
          case "A":
            this.scene.annihilateAllPairs();
            break;
          case "e":
          case "E":
            this.scene.toggleExtractMode();
            break;
          case "ArrowUp":
          case "ArrowRight":
            e.preventDefault();
            this.scene.adjustPrediction(1);
            break;
          case "ArrowDown":
          case "ArrowLeft":
            e.preventDefault();
            this.scene.adjustPrediction(-1);
            break;
          case "Enter":
            e.preventDefault();
            this.scene.attemptStabilize();
            break;
          case "r":
          case "R":
            this.scene.resetLevel();
            break;
          case "m":
          case "M": {
            const muted = this.audio.toggleMute();
            this.btnMute.textContent = muted ? "\u{1F507}" : "\u{1F50A}";
            break;
          }
        }
      });
    }
    dispose() {
      this.unsubscribeAutoSave?.();
    }
  };

  // src/scenes/ReactorScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/scenes/ReactorScene.ts
  var GRID_COLS = 5;
  var GRID_ROWS = 4;
  var MAX_SLOTS = GRID_COLS * GRID_ROWS;
  var ReactorScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    // Game progression & telemetry
    screen = "title";
    levelIndex = 0;
    score = 0;
    streak = 0;
    attempts = 0;
    correctCount = 0;
    predictedUnits = 0;
    mode = "pair";
    extractedPos = 0;
    extractedNeg = 0;
    zeroPairsSpawned = 0;
    pairsAnnihilated = 0;
    // Display objects
    bg;
    chamberGlow;
    ringGfx;
    gridGfx;
    beamGfx;
    warningFlash;
    extractPort;
    extractPortLabel;
    tweezers;
    // Geometry computed by layoutScene
    cx = 640;
    cy = 360;
    ringRadius = 200;
    cellSize = 64;
    slotPositions = [];
    portX = 900;
    portY = 360;
    portRadius = 46;
    // Entities
    ions = [];
    nextIonId = 1;
    selectedIonId = null;
    draggedIon = null;
    ambientOrbs = [];
    // Animation timers
    simTime = 0;
    ringPulse = 0;
    ringStateColor = 2287103;
    warningAlpha = 0;
    stabilizeLockTimer = 0;
    pointerX = 640;
    pointerY = 360;
    pointerInside = false;
    isCoarsePointer = false;
    boundResize;
    constructor() {
      super({ key: "ReactorScene" });
    }
    setAudio(audio) {
      this.audio = audio;
    }
    preload() {
      this.load.image("lab_chamber", "assets/backgrounds/lab_chamber.png");
      this.load.image("ion_positive", "assets/sprites/ion_positive.png");
      this.load.image("ion_negative", "assets/sprites/ion_negative.png");
      this.load.image("tweezers", "assets/sprites/tweezers.png");
      this.load.image("extraction_port", "assets/sprites/extraction_port.png");
    }
    init() {
      this.screen = "title";
      this.levelIndex = 0;
      this.score = 0;
      this.streak = 0;
      this.attempts = 0;
      this.correctCount = 0;
      this.predictedUnits = 0;
      this.mode = "pair";
      this.extractedPos = 0;
      this.extractedNeg = 0;
      this.zeroPairsSpawned = 0;
      this.pairsAnnihilated = 0;
      this.ions = [];
      this.ambientOrbs = [];
      this.selectedIonId = null;
      this.draggedIon = null;
      this.simTime = 0;
      this.ringPulse = 0;
      this.warningAlpha = 0;
      this.stabilizeLockTimer = 0;
      this.isCoarsePointer = typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;
    }
    create() {
      if (!this.textures.exists("spark_dot")) {
        const c = this.textures.createCanvas("spark_dot", 32, 32);
        if (c) {
          const ctx = c.getContext();
          const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 16);
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(0.4, "rgba(255,255,255,0.65)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, 32, 32);
          c.refresh();
        }
      }
      this.bg = this.add.image(0, 0, "lab_chamber").setOrigin(0.5).setDepth(0);
      this.chamberGlow = this.add.circle(0, 0, 180, 728112, 0.55).setDepth(1);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.ringGfx = this.add.graphics().setDepth(3);
      this.beamGfx = this.add.graphics().setDepth(14);
      this.extractPort = this.add.image(0, 0, "extraction_port").setOrigin(0.5).setDepth(5).setAlpha(0.95);
      this.extractPortLabel = this.add.text(0, 0, "EXTRACT", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "12px",
        fontStyle: "bold",
        color: "#b8e8ff",
        stroke: "#060c16",
        strokeThickness: 3
      }).setOrigin(0.5).setDepth(6);
      this.tweezers = this.add.image(0, 0, "tweezers").setOrigin(0.14, 0.14).setDepth(25).setAlpha(this.isCoarsePointer ? 0 : 0.85);
      this.warningFlash = this.add.rectangle(0, 0, this.scale.width, this.scale.height, 16722762, 0).setOrigin(0).setDepth(30);
      this.spawnAmbientOrbs();
      this.input.on("pointermove", (p) => {
        this.pointerX = p.x;
        this.pointerY = p.y;
        this.pointerInside = true;
        if (this.draggedIon && !this.draggedIon.busy) {
          this.draggedIon.container.setPosition(p.x, p.y);
        }
      });
      this.input.on("pointerup", () => {
        if (this.draggedIon) {
          this.finishDrag(this.draggedIon);
        }
      });
      this.input.on("gameout", () => {
        this.pointerInside = false;
      });
      this.layoutScene(this.scale.width, this.scale.height);
      this.boundResize = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundResize);
      this.events.once("shutdown", () => {
        if (this.boundResize) {
          this.scale.off("resize", this.boundResize);
        }
        this.clearIons();
      });
      this.emitTelemetry();
      this.bus.emit("ready");
    }
    spawnAmbientOrbs() {
      const configs = [
        { key: "ion_positive", angle: 0.2, radiusFrac: 0.56, speed: 0.45 },
        { key: "ion_negative", angle: 1.7, radiusFrac: 0.62, speed: -0.38 },
        { key: "ion_positive", angle: 3.1, radiusFrac: 0.42, speed: 0.52 },
        { key: "ion_negative", angle: 4.5, radiusFrac: 0.58, speed: -0.44 },
        { key: "ion_positive", angle: 5.4, radiusFrac: 0.34, speed: 0.32 }
      ];
      for (const cfg of configs) {
        const sprite = this.add.image(this.cx, this.cy, cfg.key).setDepth(8).setAlpha(0.85);
        this.ambientOrbs.push({ sprite, angle: cfg.angle, radiusFrac: cfg.radiusFrac, speed: cfg.speed });
      }
    }
    layoutScene(w, h) {
      if (!this.bg) return;
      const bgScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(bgScale);
      this.warningFlash.setSize(w, h);
      const compact = w < 960 || h < 540;
      const dockW = compact ? 158 : 192;
      const topSpace = compact ? 86 : 114;
      const bottomSpace = h < 410 ? 12 : compact ? 38 : 54;
      const availW = Math.max(220, w - dockW * 2 - 24);
      const availH = Math.max(180, h - topSpace - bottomSpace);
      this.ringRadius = Math.max(88, Math.min(availW * 0.39, availH * 0.45, 225));
      this.portRadius = Math.max(28, Math.min(this.ringRadius * 0.25, 48));
      this.cx = w * 0.5 - this.portRadius * 0.55;
      this.cy = topSpace + availH * 0.5;
      this.chamberGlow.setPosition(this.cx, this.cy).setRadius(this.ringRadius * 0.96);
      this.portX = this.cx + this.ringRadius + this.portRadius * 0.85;
      this.portY = this.cy;
      const maxPortX = w - dockW - this.portRadius - 10;
      if (this.portX > maxPortX) {
        const shift = this.portX - maxPortX;
        this.portX -= shift;
        this.cx -= shift * 0.45;
        this.chamberGlow.setPosition(this.cx, this.cy);
      }
      const portScale = this.portRadius * 2.15 / 256;
      this.extractPort.setPosition(this.portX, this.portY).setScale(portScale);
      this.extractPortLabel.setPosition(this.portX, this.portY + this.portRadius + 13).setFontSize(compact ? "11px" : "12px");
      const showPort = this.screen !== "title";
      this.extractPort.setVisible(showPort);
      this.extractPortLabel.setVisible(showPort);
      const gridW = this.ringRadius * 1.44;
      const gridH = this.ringRadius * 1.15;
      this.cellSize = Math.min(gridW / GRID_COLS, gridH / GRID_ROWS);
      const startX = this.cx - (GRID_COLS - 1) * this.cellSize / 2;
      const startY = this.cy - (GRID_ROWS - 1) * this.cellSize / 2;
      this.slotPositions = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          this.slotPositions.push({
            x: startX + c * this.cellSize,
            y: startY + r * this.cellSize
          });
        }
      }
      const twScale = Math.max(0.24, Math.min(0.42, this.cellSize * 1.2 / 256));
      this.tweezers.setScale(twScale);
      const ionScale = this.cellSize * 0.86 / 256;
      const labelSize = Math.max(12, Math.round(this.cellSize * 0.3));
      for (const ion of this.ions) {
        const pos = this.slotPositions[ion.slotIndex];
        if (pos) {
          ion.baseX = pos.x;
          ion.baseY = pos.y;
          if (!ion.dragging && !ion.busy) {
            ion.container.setPosition(pos.x, pos.y);
          }
        }
        ion.sprite.setScale(ionScale);
        ion.ring.setRadius(this.cellSize * 0.45);
        ion.label.setFontSize(`${labelSize}px`);
      }
      const ambScale = this.ringRadius * 0.24 / 256;
      for (const orb of this.ambientOrbs) {
        orb.sprite.setScale(ambScale);
      }
      this.drawGridSockets();
    }
    drawGridSockets() {
      this.gridGfx.clear();
      if (this.screen === "title") return;
      const r = this.cellSize * 0.38;
      for (const pos of this.slotPositions) {
        this.gridGfx.fillStyle(595496, 0.52);
        this.gridGfx.fillCircle(pos.x, pos.y, r);
        this.gridGfx.lineStyle(1.5, 3897512, 0.28);
        this.gridGfx.strokeCircle(pos.x, pos.y, r);
      }
    }
    // ===== Public Gameplay API =====
    getCurrentLevel() {
      return LEVELS[Math.max(0, Math.min(this.levelIndex, LEVELS.length - 1))];
    }
    getScreen() {
      return this.screen;
    }
    startShift(startIdx = 0) {
      this.audio?.unlockAndStartBgm();
      this.levelIndex = Math.max(0, Math.min(startIdx, LEVELS.length - 1));
      if (startIdx === 0) {
        this.score = 0;
        this.streak = 0;
        this.attempts = 0;
        this.correctCount = 0;
      }
      this.setAmbientVisible(false);
      this.loadLevel(this.levelIndex);
    }
    loadLevel(idx) {
      this.levelIndex = Math.max(0, Math.min(idx, LEVELS.length - 1));
      this.screen = "playing";
      this.mode = "pair";
      this.predictedUnits = 0;
      this.extractedPos = 0;
      this.extractedNeg = 0;
      this.zeroPairsSpawned = 0;
      this.pairsAnnihilated = 0;
      this.selectedIonId = null;
      this.draggedIon = null;
      this.stabilizeLockTimer = 0;
      this.clearIons();
      this.extractPort.setVisible(true);
      this.extractPortLabel.setVisible(true);
      this.drawGridSockets();
      const lvl = this.getCurrentLevel();
      const count = Math.abs(lvl.startUnits);
      const sign = lvl.startUnits >= 0 ? 1 : -1;
      for (let i = 0; i < count; i++) {
        this.createIon(sign, true);
      }
      this.bus.emit("level-loaded", lvl, this.levelIndex);
      this.bus.emit("status", lvl.prompt, "info");
      this.emitTelemetry();
    }
    resetLevel() {
      if (this.screen !== "playing") return;
      this.audio?.play("click");
      this.loadLevel(this.levelIndex);
    }
    nextLevel() {
      this.audio?.play("click");
      if (this.levelIndex + 1 < LEVELS.length) {
        this.loadLevel(this.levelIndex + 1);
      } else {
        this.screen = "victory";
        this.setAmbientVisible(true);
        this.clearIons();
        this.drawGridSockets();
        this.extractPort.setVisible(false);
        this.extractPortLabel.setVisible(false);
        this.emitTelemetry();
        this.bus.emit("victory", this.getTelemetry());
      }
    }
    setMode(mode) {
      if (this.screen !== "playing") return;
      this.mode = mode;
      this.selectedIonId = null;
      this.updateSelectionRings();
      this.audio?.play("click");
      if (mode === "extract") {
        this.bus.emit("status", "Extract Mode ON: Tap any ion to pull it out with magnetic tweezers.", "info");
      } else {
        this.bus.emit("status", "Pair Mode ON: Drag or tap opposite (+)/(\u2212) ions to annihilate zero-pairs.", "info");
      }
      this.emitTelemetry();
    }
    toggleExtractMode() {
      this.setMode(this.mode === "extract" ? "pair" : "extract");
    }
    adjustPrediction(delta) {
      if (this.screen !== "playing") return;
      this.predictedUnits = Math.max(-16, Math.min(16, this.predictedUnits + delta));
      this.audio?.play("click", delta > 0 ? 1.08 : 0.92);
      this.emitTelemetry();
    }
    setPrediction(units) {
      this.predictedUnits = Math.max(-16, Math.min(16, Math.round(units)));
      this.emitTelemetry();
    }
    addIon(sign) {
      if (this.screen !== "playing") return false;
      if (this.findFreeSlot() === -1) {
        this.triggerWarning("Chamber full! Annihilate zero-pairs or extract ions first.");
        return false;
      }
      this.createIon(sign, false);
      this.audio?.play(sign > 0 ? "place_pos" : "place_neg");
      this.ringPulse = 0.5;
      this.emitTelemetry();
      return true;
    }
    spawnZeroPair() {
      if (this.screen !== "playing") return false;
      const freeSlots = this.getFreeSlots();
      if (freeSlots.length < 2) {
        this.triggerWarning("Need 2 open chamber slots to spawn a Zero-Pair!");
        return false;
      }
      let sA = freeSlots[0];
      let sB = freeSlots[1];
      for (let i = 0; i < freeSlots.length - 1; i++) {
        const a = freeSlots[i];
        const b = freeSlots[i + 1];
        if (b === a + 1 && Math.floor(a / GRID_COLS) === Math.floor(b / GRID_COLS)) {
          sA = a;
          sB = b;
          break;
        }
      }
      const posIon = this.createIon(1, false, sA);
      const negIon = this.createIon(-1, false, sB);
      this.zeroPairsSpawned++;
      this.audio?.play("zero_pair");
      this.ringPulse = 0.65;
      if (posIon && negIon) {
        const line = this.add.line(0, 0, posIon.baseX, posIon.baseY, negIon.baseX, negIon.baseY, 13677567, 0.85).setOrigin(0).setLineWidth(3).setDepth(12);
        this.tweens.add({
          targets: line,
          alpha: 0,
          duration: 520,
          onComplete: () => line.destroy()
        });
      }
      const lvl = this.getCurrentLevel();
      this.bus.emit(
        "status",
        `Zero-Pair (\xB1${formatUnits(1, lvl.unit, false)}) added! Net charge unchanged \u2014 ready to extract or cancel.`,
        "info"
      );
      this.emitTelemetry();
      return true;
    }
    annihilateAllPairs() {
      if (this.screen !== "playing") return 0;
      const posIons = this.ions.filter((i) => i.sign === 1 && !i.busy);
      const negIons = this.ions.filter((i) => i.sign === -1 && !i.busy);
      const pairCount = Math.min(posIons.length, negIons.length);
      if (pairCount === 0) {
        this.bus.emit("status", "No opposite (+)/(\u2212) zero-pairs available to annihilate.", "info");
        return 0;
      }
      for (let k = 0; k < pairCount; k++) {
        const a = posIons[k];
        const b = negIons[k];
        a.busy = true;
        b.busy = true;
        this.time.delayedCall(k * 110, () => {
          this.performAnnihilation(a, b);
        });
      }
      return pairCount;
    }
    attemptStabilize() {
      if (this.screen !== "playing") return false;
      this.attempts++;
      const lvl = this.getCurrentLevel();
      const activeIons = this.ions.filter((i) => !i.busy);
      const posCount = activeIons.filter((i) => i.sign === 1).length;
      const negCount = activeIons.filter((i) => i.sign === -1).length;
      const netUnits = posCount - negCount;
      if (netUnits !== lvl.targetUnits) {
        this.streak = 0;
        const curStr = formatUnits(netUnits, lvl.unit, true);
        if (lvl.op === "sub" && lvl.operandUnits < 0 && this.extractedNeg < Math.abs(lvl.operandUnits)) {
          this.triggerWarning(
            `Containment unstable (chamber is ${curStr}). To subtract ${formatUnits(lvl.operandUnits, lvl.unit, false)}, spawn Zero-Pairs (\xB1) and extract ${Math.abs(lvl.operandUnits)} negative ions!`
          );
        } else if (lvl.op === "sub" && lvl.operandUnits > 0 && this.extractedPos < lvl.operandUnits) {
          this.triggerWarning(
            `Containment unstable (chamber is ${curStr}). Spawn Zero-Pairs (\xB1) and extract ${lvl.operandUnits} positive ions!`
          );
        } else {
          this.triggerWarning(
            `Containment unstable! Chamber charge is ${curStr}, which doesn't match ${lvl.expression}.`
          );
        }
        this.emitTelemetry();
        return false;
      }
      if (this.predictedUnits !== lvl.targetUnits) {
        this.streak = 0;
        this.triggerWarning(
          `Chamber ions are balanced, but your predicted Net Charge (${formatUnits(this.predictedUnits, lvl.unit, true)}) is off! Count the remaining ions.`
        );
        this.emitTelemetry();
        return false;
      }
      const leftoverPairs = Math.min(posCount, negCount);
      if (leftoverPairs > 0) {
        this.annihilateAllPairs();
      }
      this.correctCount++;
      this.streak++;
      const bonus = 100 + Math.min(this.streak * 20, 100);
      this.score += bonus;
      this.screen = "level_complete";
      this.stabilizeLockTimer = 1.4;
      this.ringStateColor = 3076772;
      this.ringPulse = 1;
      this.audio?.play("stabilize");
      this.spawnBurst(this.cx, this.cy, 3076772, 24);
      this.bus.emit(
        "status",
        `Containment locked! ${lvl.expression} = ${formatUnits(lvl.targetUnits, lvl.unit, true)}`,
        "ok"
      );
      this.emitTelemetry();
      const delayMs = leftoverPairs > 0 ? Math.min(550, leftoverPairs * 120 + 200) : 450;
      this.time.delayedCall(delayMs, () => {
        if (this.screen === "level_complete") {
          this.bus.emit("level-complete", lvl, this.getTelemetry());
        }
      });
      return true;
    }
    getTelemetry() {
      const active = this.ions.filter((i) => !i.busy);
      const posCount = active.filter((i) => i.sign === 1).length;
      const negCount = active.filter((i) => i.sign === -1).length;
      return {
        screen: this.screen,
        levelIndex: this.levelIndex,
        levelCount: LEVELS.length,
        score: this.score,
        streak: this.streak,
        attempts: this.attempts,
        correctCount: this.correctCount,
        posCount,
        negCount,
        netUnits: posCount - negCount,
        predictedUnits: this.predictedUnits,
        mode: this.mode,
        extractedPos: this.extractedPos,
        extractedNeg: this.extractedNeg,
        zeroPairsSpawned: this.zeroPairsSpawned,
        pairsAnnihilated: this.pairsAnnihilated
      };
    }
    getPlayerSnapshot() {
      return { x: Math.round(this.pointerX), y: Math.round(this.pointerY), mode: this.mode };
    }
    simStep(seconds) {
      const steps = Math.max(1, Math.round(seconds * 60));
      const dt = seconds * 1e3 / steps;
      for (let i = 0; i < steps; i++) {
        this.update(this.simTime * 1e3, dt);
      }
    }
    // ===== Internal Ion Logic =====
    getFreeSlots() {
      const used = new Set(this.ions.map((i) => i.slotIndex));
      const preferredOrder = [7, 12, 6, 8, 11, 13, 2, 17, 5, 9, 10, 14, 1, 3, 16, 18, 0, 4, 15, 19];
      const result = [];
      for (const s of preferredOrder) {
        if (!used.has(s) && s < MAX_SLOTS) result.push(s);
      }
      return result;
    }
    findFreeSlot() {
      const free = this.getFreeSlots();
      return free.length > 0 ? free[0] : -1;
    }
    createIon(sign, instant, forcedSlot) {
      const slotIndex = forcedSlot !== void 0 ? forcedSlot : this.findFreeSlot();
      if (slotIndex < 0 || !this.slotPositions[slotIndex]) return null;
      const pos = this.slotPositions[slotIndex];
      const lvl = this.getCurrentLevel();
      const ionScale = this.cellSize * 0.86 / 256;
      const labelSize = Math.max(12, Math.round(this.cellSize * 0.3));
      const container = this.add.container(pos.x, pos.y).setDepth(10);
      const ring = this.add.circle(0, 0, this.cellSize * 0.45, 16777215, 0).setStrokeStyle(3, sign > 0 ? 16765562 : 8319999, 0);
      const sprite = this.add.image(0, 0, sign > 0 ? "ion_positive" : "ion_negative").setScale(ionScale);
      const label = this.add.text(0, 0, formatChipText(sign, lvl.unit), {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: `${labelSize}px`,
        fontStyle: "bold",
        color: "#ffffff",
        stroke: "#060d18",
        strokeThickness: 5
      }).setOrigin(0.5);
      container.add([ring, sprite, label]);
      const hitR = Math.max(24, this.cellSize * 0.48);
      container.setInteractive(new import_phaser.default.Geom.Circle(0, 0, hitR), import_phaser.default.Geom.Circle.Contains);
      const ion = {
        id: this.nextIonId++,
        sign,
        slotIndex,
        container,
        sprite,
        label,
        ring,
        baseX: pos.x,
        baseY: pos.y,
        bobPhase: Math.random() * Math.PI * 2,
        dragging: false,
        busy: false
      };
      container.on("pointerdown", (p) => {
        if (this.screen !== "playing" || ion.busy) return;
        this.audio?.unlockAndStartBgm();
        if (this.mode === "extract") {
          this.extractIon(ion);
          return;
        }
        if (this.selectedIonId !== null && this.selectedIonId !== ion.id) {
          const other = this.ions.find((x) => x.id === this.selectedIonId && !x.busy);
          if (other && other.sign !== ion.sign) {
            this.selectedIonId = null;
            this.updateSelectionRings();
            this.performAnnihilation(other, ion);
            return;
          }
        }
        this.draggedIon = ion;
        ion.dragging = true;
        ion.container.setDepth(20);
        this.tweens.add({ targets: ion.container, scale: 1.12, duration: 90 });
        this.pointerX = p.x;
        this.pointerY = p.y;
      });
      container.on("pointerover", () => {
        if (!ion.dragging && !ion.busy && this.screen === "playing") {
          ion.ring.setStrokeStyle(2.5, this.mode === "extract" ? 16734834 : 16777215, 0.75);
        }
      });
      container.on("pointerout", () => {
        if (!ion.dragging && !ion.busy) {
          this.updateSelectionRings();
        }
      });
      this.ions.push(ion);
      if (!instant) {
        container.setScale(0.25);
        container.setAlpha(0.4);
        this.tweens.add({
          targets: container,
          scale: 1,
          alpha: 1,
          duration: 210,
          ease: "Back.easeOut"
        });
      }
      return ion;
    }
    finishDrag(ion) {
      this.draggedIon = null;
      ion.dragging = false;
      ion.container.setDepth(10);
      this.tweens.add({ targets: ion.container, scale: 1, duration: 110 });
      if (ion.busy) return;
      const dxPort = ion.container.x - this.portX;
      const dyPort = ion.container.y - this.portY;
      const distPort = Math.hypot(dxPort, dyPort);
      if (distPort < this.portRadius * 1.65) {
        this.extractIon(ion);
        return;
      }
      let closestOpp = null;
      let closestDist = this.cellSize * 0.92;
      for (const other of this.ions) {
        if (other.id === ion.id || other.busy || other.sign === ion.sign) continue;
        const d = Math.hypot(ion.container.x - other.container.x, ion.container.y - other.container.y);
        if (d < closestDist) {
          closestDist = d;
          closestOpp = other;
        }
      }
      if (closestOpp) {
        this.selectedIonId = null;
        this.updateSelectionRings();
        this.performAnnihilation(ion, closestOpp);
        return;
      }
      const movedDist = Math.hypot(ion.container.x - ion.baseX, ion.container.y - ion.baseY);
      if (movedDist < 12) {
        this.selectedIonId = this.selectedIonId === ion.id ? null : ion.id;
        this.updateSelectionRings();
        this.audio?.play("click", 1.15);
      }
      this.tweens.add({
        targets: ion.container,
        x: ion.baseX,
        y: ion.baseY,
        duration: 160,
        ease: "Cubic.easeOut"
      });
    }
    updateSelectionRings() {
      for (const ion of this.ions) {
        if (ion.id === this.selectedIonId) {
          ion.ring.setStrokeStyle(3.5, 16777215, 0.95);
        } else {
          ion.ring.setStrokeStyle(2, ion.sign > 0 ? 16765562 : 8319999, 0);
        }
      }
    }
    performAnnihilation(a, b) {
      a.busy = true;
      b.busy = true;
      const mx = (a.container.x + b.container.x) * 0.5;
      const my = (a.container.y + b.container.y) * 0.5;
      this.tweens.add({
        targets: [a.container, b.container],
        x: mx,
        y: my,
        scale: 0.35,
        alpha: 0.2,
        duration: 170,
        ease: "Cubic.easeIn",
        onComplete: () => {
          this.removeIonNode(a);
          this.removeIonNode(b);
          this.pairsAnnihilated++;
          this.audio?.play("annihilate");
          this.ringPulse = 0.8;
          const flash = this.add.image(mx, my, "spark_dot").setTint(15268863).setBlendMode(import_phaser.default.BlendModes.ADD).setScale(this.cellSize * 1.4 / 32).setAlpha(0.92).setDepth(18);
          this.tweens.add({
            targets: flash,
            scale: this.cellSize * 3.1 / 32,
            alpha: 0,
            duration: 340,
            ease: "Cubic.easeOut",
            onComplete: () => flash.destroy()
          });
          const shock = this.add.circle(mx, my, this.cellSize * 0.35, 16777215, 0).setStrokeStyle(3, 10417919, 0.85).setDepth(18);
          this.tweens.add({
            targets: shock,
            scale: 2.3,
            alpha: 0,
            duration: 320,
            ease: "Cubic.easeOut",
            onComplete: () => shock.destroy()
          });
          const zeroPop = this.add.text(mx, my, "0", {
            fontFamily: "ChakraPetch, sans-serif",
            fontSize: "22px",
            fontStyle: "bold",
            color: "#e8fbff",
            stroke: "#0a1829",
            strokeThickness: 4
          }).setOrigin(0.5).setDepth(19);
          this.tweens.add({
            targets: zeroPop,
            y: my - 34,
            alpha: 0,
            duration: 540,
            ease: "Cubic.easeOut",
            onComplete: () => zeroPop.destroy()
          });
          this.spawnBurst(mx, my, 16765286, 8);
          this.spawnBurst(mx, my, 2287103, 8);
          this.emitTelemetry();
        }
      });
    }
    extractIon(ion) {
      if (ion.busy) return;
      ion.busy = true;
      if (this.selectedIonId === ion.id) this.selectedIonId = null;
      this.audio?.play("extract");
      const sign = ion.sign;
      this.tweens.add({
        targets: ion.container,
        x: this.portX,
        y: this.portY,
        scale: 0.18,
        alpha: 0,
        duration: 240,
        ease: "Cubic.easeIn",
        onComplete: () => {
          this.removeIonNode(ion);
          if (sign > 0) this.extractedPos++;
          else this.extractedNeg++;
          this.spawnBurst(this.portX, this.portY, sign > 0 ? 16758832 : 2287103, 10);
          this.emitTelemetry();
        }
      });
    }
    removeIonNode(ion) {
      const idx = this.ions.indexOf(ion);
      if (idx !== -1) this.ions.splice(idx, 1);
      if (ion.container && ion.container.active) {
        ion.container.destroy();
      }
    }
    clearIons() {
      for (const ion of this.ions) {
        if (ion.container && ion.container.active) {
          ion.container.destroy();
        }
      }
      this.ions = [];
      this.selectedIonId = null;
      this.draggedIon = null;
    }
    setAmbientVisible(visible) {
      for (const orb of this.ambientOrbs) {
        orb.sprite.setVisible(visible);
      }
    }
    triggerWarning(message) {
      this.audio?.play("warning");
      this.warningAlpha = 0.42;
      this.ringStateColor = 16726872;
      this.ringPulse = 1;
      this.cameras.main.shake(220, 7e-3);
      this.bus.emit("status", message, "warn");
    }
    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + Math.random() * 0.4;
        const dist = 28 + Math.random() * 44;
        const dot = this.add.image(x, y, "spark_dot").setTint(color).setScale(0.35 + Math.random() * 0.35).setDepth(18);
        this.tweens.add({
          targets: dot,
          x: x + Math.cos(ang) * dist,
          y: y + Math.sin(ang) * dist,
          alpha: 0,
          scale: 0.05,
          duration: 340 + Math.random() * 180,
          ease: "Cubic.easeOut",
          onComplete: () => dot.destroy()
        });
      }
    }
    emitTelemetry() {
      this.bus.emit("telemetry", this.getTelemetry());
    }
    // ===== Frame Update =====
    update(_time, delta) {
      const dt = Math.min(delta, 50) / 1e3;
      this.simTime += dt;
      if (this.ringPulse > 0) {
        this.ringPulse = Math.max(0, this.ringPulse - dt * 1.8);
      }
      if (this.warningAlpha > 0) {
        this.warningAlpha = Math.max(0, this.warningAlpha - dt * 1.1);
        this.warningFlash.setFillStyle(16722762, this.warningAlpha);
      } else if (this.warningFlash.fillAlpha !== 0) {
        this.warningFlash.setFillStyle(16722762, 0);
      }
      if (this.stabilizeLockTimer > 0) {
        this.stabilizeLockTimer = Math.max(0, this.stabilizeLockTimer - dt);
      }
      if (this.screen === "title" || this.screen === "victory") {
        for (const orb of this.ambientOrbs) {
          orb.angle += orb.speed * dt;
          const r = this.ringRadius * orb.radiusFrac;
          orb.sprite.setPosition(
            this.cx + Math.cos(orb.angle) * r,
            this.cy + Math.sin(orb.angle) * r
          );
        }
      }
      for (const ion of this.ions) {
        if (!ion.dragging && !ion.busy) {
          const bobY = Math.sin(this.simTime * 2.4 + ion.bobPhase) * 2.2;
          ion.container.y = ion.baseY + bobY;
        }
      }
      if (this.extractPort.visible) {
        this.extractPort.rotation += dt * (this.mode === "extract" ? 1.4 : 0.35);
      }
      if (!this.isCoarsePointer && this.screen === "playing" && this.pointerInside) {
        const distFromChamber = Math.hypot(this.pointerX - this.cx, this.pointerY - this.cy);
        const nearChamber = distFromChamber < this.ringRadius + this.portRadius * 2.4;
        this.tweezers.setAlpha(nearChamber ? 0.88 : 0);
        if (nearChamber) {
          this.tweezers.setPosition(this.pointerX + 4, this.pointerY + 4);
          const targetRot = this.draggedIon ? -0.18 : this.mode === "extract" ? 0.14 : 0;
          this.tweezers.rotation = import_phaser.default.Math.Linear(this.tweezers.rotation, targetRot, 0.2);
        }
      } else {
        this.tweezers.setAlpha(0);
      }
      this.drawContainmentRing();
      this.drawDragBeam();
    }
    drawContainmentRing() {
      this.ringGfx.clear();
      let color = 5425407;
      if (this.warningAlpha > 0.02) {
        color = 16726872;
      } else if (this.stabilizeLockTimer > 0 || this.screen === "level_complete") {
        color = 3076772;
      } else if (this.screen === "playing") {
        const net = this.ions.reduce((acc, i) => i.busy ? acc : acc + i.sign, 0);
        if (net > 0) color = 16758832;
        else if (net < 0) color = 2287103;
        else color = 14084351;
      }
      this.ringStateColor = color;
      const pulseWidth = 3 + this.ringPulse * 4 + Math.sin(this.simTime * 3) * 0.6;
      const outerAlpha = 0.25 + this.ringPulse * 0.4;
      this.ringGfx.lineStyle(pulseWidth + 8, color, outerAlpha * 0.45);
      this.ringGfx.strokeCircle(this.cx, this.cy, this.ringRadius);
      this.ringGfx.lineStyle(pulseWidth, color, 0.88);
      this.ringGfx.strokeCircle(this.cx, this.cy, this.ringRadius);
      const segCount = 6;
      const segSpan = Math.PI * 2 / segCount;
      const rot = this.simTime * 0.35;
      this.ringGfx.lineStyle(2.5, color, 0.55);
      for (let i = 0; i < segCount; i++) {
        const a0 = rot + i * segSpan;
        this.ringGfx.beginPath();
        this.ringGfx.arc(this.cx, this.cy, this.ringRadius + 9, a0, a0 + segSpan * 0.52, false);
        this.ringGfx.strokePath();
      }
      if (this.extractPort.visible) {
        const highlightPort = this.mode === "extract" || this.draggedIon !== null && Math.hypot(this.draggedIon.container.x - this.portX, this.draggedIon.container.y - this.portY) < this.portRadius * 1.9;
        if (highlightPort) {
          this.ringGfx.lineStyle(3.5, this.mode === "extract" ? 16732004 : 8319999, 0.85);
          this.ringGfx.strokeCircle(this.portX, this.portY, this.portRadius + 5);
        }
      }
    }
    drawDragBeam() {
      this.beamGfx.clear();
      if (!this.draggedIon || this.draggedIon.busy) return;
      let closestOpp = null;
      let closestDist = this.cellSize * 1.05;
      for (const other of this.ions) {
        if (other.id === this.draggedIon.id || other.busy || other.sign === this.draggedIon.sign) continue;
        const d = Math.hypot(
          this.draggedIon.container.x - other.container.x,
          this.draggedIon.container.y - other.container.y
        );
        if (d < closestDist) {
          closestDist = d;
          closestOpp = other;
        }
      }
      if (closestOpp) {
        this.beamGfx.lineStyle(3, 16777215, 0.85);
        this.beamGfx.lineBetween(
          this.draggedIon.container.x,
          this.draggedIon.container.y,
          closestOpp.container.x,
          closestOpp.container.y
        );
      }
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    const audio = new ReactorAudio();
    void audio.init();
    const scene = new ReactorScene();
    scene.setAudio(audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      backgroundColor: "#070d17",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR",
        powerPreference: "high-performance"
      },
      scene: [scene]
    });
    game.events.once(import_phaser2.default.Core.Events.READY, () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const hud = new HudController(scene, audio);
    const handle = {
      get state() {
        const t = scene.getTelemetry();
        const lvl = scene.getCurrentLevel();
        const mappedScreen = t.screen === "victory" ? "gameover" : t.screen === "level_complete" ? "playing" : t.screen;
        return {
          screen: mappedScreen,
          score: t.score,
          lives: 3,
          levelIndex: t.levelIndex,
          levelCount: t.levelCount,
          netUnits: t.netUnits,
          targetUnits: lvl.targetUnits,
          predictedUnits: t.predictedUnits,
          ionCount: t.posCount + t.negCount,
          player: scene.getPlayerSnapshot()
        };
      },
      sim(seconds) {
        scene.simStep(seconds);
      },
      pause() {
        game.scene.pause("ReactorScene");
      },
      resume() {
        game.scene.resume("ReactorScene");
      },
      startShift(levelIdx = 0) {
        hud.startAt(levelIdx);
      },
      addIon(sign) {
        scene.addIon(sign);
      },
      spawnZeroPair() {
        scene.spawnZeroPair();
      },
      annihilateAllPairs() {
        scene.annihilateAllPairs();
      },
      setMode(mode) {
        scene.setMode(mode);
      },
      setPrediction(units) {
        scene.setPrediction(units);
      },
      attemptStabilize() {
        return scene.attemptStabilize();
      },
      nextLevel() {
        scene.nextLevel();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWpSNEVGTS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uL3NyYy9sZXZlbHMudHMiLCAiLi4vc3JjL2h1ZC50cyIsICIuLi9zcmMvc2NlbmVzL1JlYWN0b3JTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBSZWFjdG9yQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IEh1ZENvbnRyb2xsZXIgfSBmcm9tICcuL2h1ZCc7XG5pbXBvcnQgeyBSZWFjdG9yU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9SZWFjdG9yU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBHYW1lSGFuZGxlIH0gZnJvbSAnLi90eXBlcyc7XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3RzdHJhcCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgLy8gV2FpdCBmb3Igb2ZmbGluZSBAZm9udC1mYWNlIENoYWtyYVBldGNoIGZvbnRzIGJlZm9yZSByZW5kZXJpbmcgY2FudmFzIHRleHRcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gUHJvY2VlZCBldmVuIGlmIGZvbnQgcmVhZGluZXNzIHJlamVjdHNcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBSZWFjdG9yQXVkaW8oKTtcbiAgdm9pZCBhdWRpby5pbml0KCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgUmVhY3RvclNjZW5lKCk7XG4gIHNjZW5lLnNldEF1ZGlvKGF1ZGlvKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLWNvbnRhaW5lcicsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA3MGQxNycsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGgsXG4gICAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICB9LFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgICAgcG93ZXJQcmVmZXJlbmNlOiAnaGlnaC1wZXJmb3JtYW5jZScsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuZXZlbnRzLm9uY2UoUGhhc2VyLkNvcmUuRXZlbnRzLlJFQURZLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZSkgPT4ge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xuXG4gIGNvbnN0IGh1ZCA9IG5ldyBIdWRDb250cm9sbGVyKHNjZW5lLCBhdWRpbyk7XG5cbiAgLy8gUmVnaXN0ZXIgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgaW5zcGVjdGlvblxuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgY29uc3QgdCA9IHNjZW5lLmdldFRlbGVtZXRyeSgpO1xuICAgICAgY29uc3QgbHZsID0gc2NlbmUuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgICBjb25zdCBtYXBwZWRTY3JlZW4gPSB0LnNjcmVlbiA9PT0gJ3ZpY3RvcnknID8gJ2dhbWVvdmVyJyA6IHQuc2NyZWVuID09PSAnbGV2ZWxfY29tcGxldGUnID8gJ3BsYXlpbmcnIDogdC5zY3JlZW47XG4gICAgICByZXR1cm4ge1xuICAgICAgICBzY3JlZW46IG1hcHBlZFNjcmVlbiBhcyBHYW1lSGFuZGxlWydzdGF0ZSddWydzY3JlZW4nXSxcbiAgICAgICAgc2NvcmU6IHQuc2NvcmUsXG4gICAgICAgIGxpdmVzOiAzLFxuICAgICAgICBsZXZlbEluZGV4OiB0LmxldmVsSW5kZXgsXG4gICAgICAgIGxldmVsQ291bnQ6IHQubGV2ZWxDb3VudCxcbiAgICAgICAgbmV0VW5pdHM6IHQubmV0VW5pdHMsXG4gICAgICAgIHRhcmdldFVuaXRzOiBsdmwudGFyZ2V0VW5pdHMsXG4gICAgICAgIHByZWRpY3RlZFVuaXRzOiB0LnByZWRpY3RlZFVuaXRzLFxuICAgICAgICBpb25Db3VudDogdC5wb3NDb3VudCArIHQubmVnQ291bnQsXG4gICAgICAgIHBsYXllcjogc2NlbmUuZ2V0UGxheWVyU25hcHNob3QoKSxcbiAgICAgIH07XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5zaW1TdGVwKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdSZWFjdG9yU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdSZWFjdG9yU2NlbmUnKTtcbiAgICB9LFxuICAgIHN0YXJ0U2hpZnQobGV2ZWxJZHggPSAwKSB7XG4gICAgICBodWQuc3RhcnRBdChsZXZlbElkeCk7XG4gICAgfSxcbiAgICBhZGRJb24oc2lnbjogMSB8IC0xKSB7XG4gICAgICBzY2VuZS5hZGRJb24oc2lnbik7XG4gICAgfSxcbiAgICBzcGF3blplcm9QYWlyKCkge1xuICAgICAgc2NlbmUuc3Bhd25aZXJvUGFpcigpO1xuICAgIH0sXG4gICAgYW5uaWhpbGF0ZUFsbFBhaXJzKCkge1xuICAgICAgc2NlbmUuYW5uaWhpbGF0ZUFsbFBhaXJzKCk7XG4gICAgfSxcbiAgICBzZXRNb2RlKG1vZGUpIHtcbiAgICAgIHNjZW5lLnNldE1vZGUobW9kZSk7XG4gICAgfSxcbiAgICBzZXRQcmVkaWN0aW9uKHVuaXRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNldFByZWRpY3Rpb24odW5pdHMpO1xuICAgIH0sXG4gICAgYXR0ZW1wdFN0YWJpbGl6ZSgpIHtcbiAgICAgIHJldHVybiBzY2VuZS5hdHRlbXB0U3RhYmlsaXplKCk7XG4gICAgfSxcbiAgICBuZXh0TGV2ZWwoKSB7XG4gICAgICBzY2VuZS5uZXh0TGV2ZWwoKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGxhY2VfcG9zJ1xuICB8ICdwbGFjZV9uZWcnXG4gIHwgJ3plcm9fcGFpcidcbiAgfCAnYW5uaWhpbGF0ZSdcbiAgfCAnZXh0cmFjdCdcbiAgfCAnc3RhYmlsaXplJ1xuICB8ICd3YXJuaW5nJ1xuICB8ICdjbGljayc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9yZWFjdG9yLm1wMycsXG4gIHBsYWNlX3BvczogJ2Fzc2V0cy9hdWRpby9zZnhfcGxhY2VfcG9zLndhdicsXG4gIHBsYWNlX25lZzogJ2Fzc2V0cy9hdWRpby9zZnhfcGxhY2VfbmVnLndhdicsXG4gIHplcm9fcGFpcjogJ2Fzc2V0cy9hdWRpby9zZnhfemVyb19wYWlyLndhdicsXG4gIGFubmloaWxhdGU6ICdhc3NldHMvYXVkaW8vc2Z4X2FubmloaWxhdGUud2F2JyxcbiAgZXh0cmFjdDogJ2Fzc2V0cy9hdWRpby9zZnhfZXh0cmFjdC53YXYnLFxuICBzdGFiaWxpemU6ICdhc3NldHMvYXVkaW8vc2Z4X3N0YWJpbGl6ZS53YXYnLFxuICB3YXJuaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF93YXJuaW5nLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxufTtcblxuZXhwb3J0IGNsYXNzIFJlYWN0b3JBdWRpbyB7XG4gIHByaXZhdGUgbWdyOiBBdWRpb01hbmFnZXI7XG4gIHByaXZhdGUgbG9hZGVkID0gZmFsc2U7XG4gIHByaXZhdGUgYmdtU3RhcnRlZCA9IGZhbHNlO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHRoaXMubWdyID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjI4LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjY1LFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdpbnRlZ2VyX2NoaXBfcmVhY3Rvcl9tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDM1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgaWYgKCF0aGlzLmJnbVN0YXJ0ZWQpIHtcbiAgICAgIHRoaXMuYmdtU3RhcnRlZCA9IHRydWU7XG4gICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4yOCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgcmF0ZSA9IDEpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgeyB2b2x1bWU6IDAuNzIsIHJhdGUsIGppdHRlcjogMC4wNCB9KTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBMZXZlbENvbmZpZywgUmF0aW9uYWxVbml0IH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoYSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoYik7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHk7XG4gICAgeSA9IHggJSB5O1xuICAgIHggPSB0O1xuICB9XG4gIHJldHVybiB4IHx8IDE7XG59XG5cbi8qKlxuICogRm9ybWF0IGFuIGludGVnZXIgY291bnQgb2YgcmF0aW9uYWwgdW5pdHMgKGUuZy4sIDMgdW5pdHMgb2YgMS80IC0+IFwiKzMvNFwiIG9yIFwiMC43NVwiKVxuICovXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0VW5pdHModW5pdHM6IG51bWJlciwgdW5pdDogUmF0aW9uYWxVbml0LCBzaG93UGx1cyA9IHRydWUpOiBzdHJpbmcge1xuICBpZiAodW5pdHMgPT09IDApIHJldHVybiAnMCc7XG4gIGNvbnN0IHNpZ24gPSB1bml0cyA+IDAgPyAoc2hvd1BsdXMgPyAnKycgOiAnJykgOiAnXHUyMjEyJztcbiAgY29uc3QgYWJzTnVtID0gTWF0aC5hYnModW5pdHMgKiB1bml0Lm51bSk7XG4gIGNvbnN0IGRlbiA9IHVuaXQuZGVuO1xuXG4gIGlmICh1bml0LmZvcm1hdCA9PT0gJ2ludCcpIHtcbiAgICByZXR1cm4gYCR7c2lnbn0ke2Fic051bSAvIGRlbn1gO1xuICB9XG5cbiAgaWYgKHVuaXQuZm9ybWF0ID09PSAnZGVjJykge1xuICAgIGNvbnN0IHZhbCA9IGFic051bSAvIGRlbjtcbiAgICAvLyBDbGVhbiBkZWNpbWFsIHJlcHJlc2VudGF0aW9uIHdpdGhvdXQgdHJhaWxpbmcgemVyb2VzXG4gICAgY29uc3Qgc3RyID0gTnVtYmVyKHZhbC50b0ZpeGVkKDQpKS50b1N0cmluZygpO1xuICAgIHJldHVybiBgJHtzaWdufSR7c3RyfWA7XG4gIH1cblxuICAvLyBGcmFjdGlvbiBmb3JtYXQgKHNpbXBsaWZpZWQpXG4gIGNvbnN0IGcgPSBnY2QoYWJzTnVtLCBkZW4pO1xuICBjb25zdCBzTnVtID0gYWJzTnVtIC8gZztcbiAgY29uc3Qgc0RlbiA9IGRlbiAvIGc7XG4gIGlmIChzRGVuID09PSAxKSB7XG4gICAgcmV0dXJuIGAke3NpZ259JHtzTnVtfWA7XG4gIH1cbiAgcmV0dXJuIGAke3NpZ259JHtzTnVtfS8ke3NEZW59YDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdFVuaXRMYWJlbCh1bml0OiBSYXRpb25hbFVuaXQpOiBzdHJpbmcge1xuICBpZiAodW5pdC5mb3JtYXQgPT09ICdpbnQnKSByZXR1cm4gYCR7dW5pdC5udW19YDtcbiAgaWYgKHVuaXQuZm9ybWF0ID09PSAnZGVjJykgcmV0dXJuIE51bWJlcigodW5pdC5udW0gLyB1bml0LmRlbikudG9GaXhlZCg0KSkudG9TdHJpbmcoKTtcbiAgY29uc3QgZyA9IGdjZCh1bml0Lm51bSwgdW5pdC5kZW4pO1xuICByZXR1cm4gYCR7dW5pdC5udW0gLyBnfS8ke3VuaXQuZGVuIC8gZ31gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0Q2hpcFRleHQoc2lnbjogMSB8IC0xLCB1bml0OiBSYXRpb25hbFVuaXQpOiBzdHJpbmcge1xuICBjb25zdCBzID0gc2lnbiA+IDAgPyAnKycgOiAnXHUyMjEyJztcbiAgcmV0dXJuIGAke3N9JHtmb3JtYXRVbml0TGFiZWwodW5pdCl9YDtcbn1cblxuY29uc3QgVV9JTlQ6IFJhdGlvbmFsVW5pdCA9IHsgbnVtOiAxLCBkZW46IDEsIGZvcm1hdDogJ2ludCcgfTtcbmNvbnN0IFVfSEFMRl9ERUM6IFJhdGlvbmFsVW5pdCA9IHsgbnVtOiAxLCBkZW46IDIsIGZvcm1hdDogJ2RlYycgfTtcbmNvbnN0IFVfUVRSX0RFQzogUmF0aW9uYWxVbml0ID0geyBudW06IDEsIGRlbjogNCwgZm9ybWF0OiAnZGVjJyB9O1xuY29uc3QgVV9RVFJfRlJBQzogUmF0aW9uYWxVbml0ID0geyBudW06IDEsIGRlbjogNCwgZm9ybWF0OiAnZnJhYycgfTtcblxuZXhwb3J0IGNvbnN0IExFVkVMUzogTGV2ZWxDb25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIHNlY3Rvck5hbWU6ICdTZWN0b3IgMDEnLFxuICAgIGNhdGVnb3J5OiAnSW50ZWdlciBBZGRpdGlvbicsXG4gICAgZXhwcmVzc2lvbjogJzMgKyAoXHUyMjEyMiknLFxuICAgIHVuaXQ6IFVfSU5ULFxuICAgIHN0YXJ0VW5pdHM6IDMsXG4gICAgb3A6ICdhZGQnLFxuICAgIG9wZXJhbmRVbml0czogLTIsXG4gICAgdGFyZ2V0VW5pdHM6IDEsXG4gICAgcHJvbXB0OiAnQWRkIDIgbmVnYXRpdmUgKFx1MjIxMjEpIGlvbnMsIGFubmloaWxhdGUgb3Bwb3NpdGUgcGFpcnMsIHRoZW4gcHJlZGljdCAmIFN0YWJpbGl6ZS4nLFxuICAgIGhpbnQ6ICdDbGljayBcIkFkZCBcdTIyMTIxXCIgdHdpY2UsIHByZXNzIFwiQW5uaWhpbGF0ZSBQYWlyc1wiIChvciBkcmFnICsgYW5kIFx1MjIxMiB0b2dldGhlciksIHNldCBOZXQgQ2hhcmdlIHRvICsxLCBhbmQgY2xpY2sgU3RhYmlsaXplLicsXG4gICAgdGFrZWF3YXk6ICcyIHBvc2l0aXZlIGFuZCAyIG5lZ2F0aXZlIGlvbnMgY2FuY2VsZWQgYXMgemVyby1wYWlycywgbGVhdmluZyArMSBuZXQgY2hhcmdlLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBzZWN0b3JOYW1lOiAnU2VjdG9yIDAyJyxcbiAgICBjYXRlZ29yeTogJ0ludGVnZXIgQWRkaXRpb24nLFxuICAgIGV4cHJlc3Npb246ICdcdTIyMTI0ICsgMScsXG4gICAgdW5pdDogVV9JTlQsXG4gICAgc3RhcnRVbml0czogLTQsXG4gICAgb3A6ICdhZGQnLFxuICAgIG9wZXJhbmRVbml0czogMSxcbiAgICB0YXJnZXRVbml0czogLTMsXG4gICAgcHJvbXB0OiAnQWRkIDEgcG9zaXRpdmUgKCsxKSBpb24sIGNhbmNlbCB0aGUgemVyby1wYWlyLCBhbmQgc3RhYmlsaXplIHRoZSBuZXQgY2hhcmdlLicsXG4gICAgaGludDogJ1N0YXJ0IHdpdGggNCBuZWdhdGl2ZSBpb25zLiBBZGQgMSBwb3NpdGl2ZSAoKzEpIGlvbiwgY2FuY2VsIDEgemVyby1wYWlyLCBhbmQgcHJlZGljdCBcdTIyMTIzLicsXG4gICAgdGFrZWF3YXk6ICdBZGRpbmcgKzEgY2FuY2VscyBvbmUgbmVnYXRpdmUgaW9uLCBtb3ZpbmcgXHUyMjEyNCB1cCB0byBcdTIyMTIzLicsXG4gIH0sXG4gIHtcbiAgICBpZDogMyxcbiAgICBzZWN0b3JOYW1lOiAnU2VjdG9yIDAzJyxcbiAgICBjYXRlZ29yeTogJ0ludGVnZXIgU3VidHJhY3Rpb24nLFxuICAgIGV4cHJlc3Npb246ICdcdTIyMTIzIFx1MjIxMiAoXHUyMjEyMSknLFxuICAgIHVuaXQ6IFVfSU5ULFxuICAgIHN0YXJ0VW5pdHM6IC0zLFxuICAgIG9wOiAnc3ViJyxcbiAgICBvcGVyYW5kVW5pdHM6IC0xLFxuICAgIHRhcmdldFVuaXRzOiAtMixcbiAgICBwcm9tcHQ6ICdFeHRyYWN0IDEgbmVnYXRpdmUgKFx1MjIxMjEpIGlvbiB1c2luZyBFeHRyYWN0IE1vZGUgb3IgYnkgZHJhZ2dpbmcgaXQgdG8gdGhlIHJpZ2h0IHBvcnQuJyxcbiAgICBoaW50OiAnVG9nZ2xlIFwiRXh0cmFjdCBNb2RlXCIgKG9yIGRyYWcgYSBcdTIyMTIxIGlvbiBpbnRvIHRoZSByaWdodCBFeHRyYWN0aW9uIFBvcnQpIHRvIHJlbW92ZSAxIG5lZ2F0aXZlIGlvbi4gUHJlZGljdCBcdTIyMTIyLicsXG4gICAgdGFrZWF3YXk6ICdQdWxsaW5nIG91dCBhIG5lZ2F0aXZlIGlvbiBtYWtlcyB0aGUgY2hhbWJlciBsZXNzIG5lZ2F0aXZlOiBcdTIyMTIzIFx1MjIxMiAoXHUyMjEyMSkgPSBcdTIyMTIyLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNCxcbiAgICBzZWN0b3JOYW1lOiAnU2VjdG9yIDA0JyxcbiAgICBjYXRlZ29yeTogJ1plcm8tUGFpciBMYWInLFxuICAgIGV4cHJlc3Npb246ICcyIFx1MjIxMiAoXHUyMjEyMyknLFxuICAgIHVuaXQ6IFVfSU5ULFxuICAgIHN0YXJ0VW5pdHM6IDIsXG4gICAgb3A6ICdzdWInLFxuICAgIG9wZXJhbmRVbml0czogLTMsXG4gICAgdGFyZ2V0VW5pdHM6IDUsXG4gICAgcHJvbXB0OiAnTmVlZCB0byByZW1vdmUgMyAoXHUyMjEyMSkgaW9ucywgYnV0IG5vbmUgYXJlIGhlcmUhIFNwYXduIDMgWmVyby1QYWlycyAoXHUwMEIxKSwgdGhlbiBleHRyYWN0IHRoZSAzIChcdTIyMTIxKSBpb25zLicsXG4gICAgaGludDogJ0NsaWNrIFwiWmVyby1QYWlyIChcdTAwQjEpXCIgMyB0aW1lcyAobmV0IGNoYXJnZSBzdGF5cyArMikuIFRoZW4gZXh0cmFjdCBhbGwgMyBuZWdhdGl2ZSAoXHUyMjEyMSkgaW9ucy4gQ291bnQgdGhlICsxIGlvbnMgbGVmdDogKzUhJyxcbiAgICB0YWtlYXdheTogJ1JlbW92aW5nIDMgbmVnYXRpdmVzIGZyb20gemVyby1wYWlycyBsZWZ0IDMgZXh0cmEgcG9zaXRpdmVzIGJlaGluZDogMiBcdTIyMTIgKFx1MjIxMjMpID0gMiArIDMgPSArNSEnLFxuICAgIGhpZ2hsaWdodFplcm9QYWlyOiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6IDUsXG4gICAgc2VjdG9yTmFtZTogJ1NlY3RvciAwNScsXG4gICAgY2F0ZWdvcnk6ICdaZXJvLVBhaXIgTGFiJyxcbiAgICBleHByZXNzaW9uOiAnXHUyMjEyMiBcdTIyMTIgMycsXG4gICAgdW5pdDogVV9JTlQsXG4gICAgc3RhcnRVbml0czogLTIsXG4gICAgb3A6ICdzdWInLFxuICAgIG9wZXJhbmRVbml0czogMyxcbiAgICB0YXJnZXRVbml0czogLTUsXG4gICAgcHJvbXB0OiAnU3VidHJhY3QgMyBwb3NpdGl2ZSAoKzEpIGlvbnMuIFNwYXduIFplcm8tUGFpcnMgKFx1MDBCMSkgc28geW91IGhhdmUgKCsxKSBpb25zIHRvIGV4dHJhY3QhJyxcbiAgICBoaW50OiAnU3Bhd24gMyBaZXJvLVBhaXJzIChcdTAwQjEpLCB0aGVuIGV4dHJhY3QgdGhlIDMgcG9zaXRpdmUgKCsxKSBpb25zLiBZb3UgYXJlIGxlZnQgd2l0aCA1IG5lZ2F0aXZlIGlvbnMgKFx1MjIxMjUpLicsXG4gICAgdGFrZWF3YXk6ICdTdWJ0cmFjdGluZyArMyBpcyB0aGUgc2FtZSBhcyBhZGRpbmcgXHUyMjEyMzogXHUyMjEyMiBcdTIyMTIgMyA9IFx1MjIxMjUuJyxcbiAgICBoaWdobGlnaHRaZXJvUGFpcjogdHJ1ZSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHNlY3Rvck5hbWU6ICdTZWN0b3IgMDYnLFxuICAgIGNhdGVnb3J5OiAnRGVjaW1hbCBBZGRpdGlvbicsXG4gICAgZXhwcmVzc2lvbjogJ1x1MjIxMjEuNSArIDIuNScsXG4gICAgdW5pdDogVV9IQUxGX0RFQyxcbiAgICBzdGFydFVuaXRzOiAtMyxcbiAgICBvcDogJ2FkZCcsXG4gICAgb3BlcmFuZFVuaXRzOiA1LFxuICAgIHRhcmdldFVuaXRzOiAyLFxuICAgIHByb21wdDogJ0VhY2ggY2hpcCBpcyAwLjUuIEFkZCArMi41IChmaXZlICswLjUgaW9ucyksIGNhbmNlbCB6ZXJvLXBhaXJzLCBhbmQgcHJlZGljdCB0aGUgbmV0IGNoYXJnZS4nLFxuICAgIGhpbnQ6ICdBZGQgZml2ZSAoKzAuNSkgaW9ucywgYW5uaWhpbGF0ZSB0aGUgMyB6ZXJvLXBhaXJzLCBhbmQgdHdvICgrMC41KSBpb25zIHJlbWFpbiA9ICsxLicsXG4gICAgdGFrZWF3YXk6ICdUaHJlZSAwLjUgemVyby1wYWlycyBjYW5jZWxlZCBvdXQsIGxlYXZpbmcgdHdvICswLjUgaW9ucyA9ICsxLicsXG4gIH0sXG4gIHtcbiAgICBpZDogNyxcbiAgICBzZWN0b3JOYW1lOiAnU2VjdG9yIDA3JyxcbiAgICBjYXRlZ29yeTogJ0RlY2ltYWwgU3VidHJhY3Rpb24nLFxuICAgIGV4cHJlc3Npb246ICcxLjUgXHUyMjEyIChcdTIyMTIwLjUpJyxcbiAgICB1bml0OiBVX0hBTEZfREVDLFxuICAgIHN0YXJ0VW5pdHM6IDMsXG4gICAgb3A6ICdzdWInLFxuICAgIG9wZXJhbmRVbml0czogLTEsXG4gICAgdGFyZ2V0VW5pdHM6IDQsXG4gICAgcHJvbXB0OiAnU3VidHJhY3QgXHUyMjEyMC41ISBTcGF3biBhIFplcm8tUGFpciAoXHUwMEIxKSBvZiAwLjUgY2hpcHMsIHRoZW4gZXh0cmFjdCB0aGUgKFx1MjIxMjAuNSkgaW9uLicsXG4gICAgaGludDogJ0NsaWNrIFwiWmVyby1QYWlyIChcdTAwQjEpXCIgb25jZSwgZXh0cmFjdCB0aGUgXHUyMjEyMC41IGlvbiwgYW5kIGZvdXIgKzAuNSBpb25zIHJlbWFpbiA9ICsyLicsXG4gICAgdGFrZWF3YXk6ICdTdWJ0cmFjdGluZyBcdTIyMTIwLjUgaW5jcmVhc2VzIHRoZSBjaGFyZ2UgYnkgKzAuNTogMS41IFx1MjIxMiAoXHUyMjEyMC41KSA9ICsyLicsXG4gICAgaGlnaGxpZ2h0WmVyb1BhaXI6IHRydWUsXG4gIH0sXG4gIHtcbiAgICBpZDogOCxcbiAgICBzZWN0b3JOYW1lOiAnU2VjdG9yIDA4JyxcbiAgICBjYXRlZ29yeTogJ0RlY2ltYWwgTWFzdGVyeScsXG4gICAgZXhwcmVzc2lvbjogJ1x1MjIxMjAuNSBcdTIyMTIgKFx1MjIxMjEuMjUpJyxcbiAgICB1bml0OiBVX1FUUl9ERUMsXG4gICAgc3RhcnRVbml0czogLTIsXG4gICAgb3A6ICdzdWInLFxuICAgIG9wZXJhbmRVbml0czogLTUsXG4gICAgdGFyZ2V0VW5pdHM6IDMsXG4gICAgcHJvbXB0OiAnRWFjaCBjaGlwIGlzIDAuMjUuIFJlbW92ZSA1IChcdTIyMTIwLjI1KSBpb25zXHUyMDE0c3Bhd24gMyBaZXJvLVBhaXJzIChcdTAwQjEpIHRvIHN1cHBseSB0aGUgZXh0cmEgbmVnYXRpdmVzIScsXG4gICAgaGludDogJ1lvdSBhbHJlYWR5IGhhdmUgMiAoXHUyMjEyMC4yNSkgaW9ucy4gU3Bhd24gMyBaZXJvLVBhaXJzIChcdTAwQjEpIHRvIGdldCA1IHRvdGFsIChcdTIyMTIwLjI1KSBpb25zLCB0aGVuIGV4dHJhY3QgYWxsIDUgbmVnYXRpdmVzLiBSZW1haW5pbmc6ICswLjc1LicsXG4gICAgdGFrZWF3YXk6ICdFeHRyYWN0aW5nIDUgbmVnYXRpdmUgcXVhcnRlcnMgbGVmdCAzIHBvc2l0aXZlIHF1YXJ0ZXJzIGJlaGluZDogXHUyMjEyMC41IFx1MjIxMiAoXHUyMjEyMS4yNSkgPSArMC43NS4nLFxuICAgIGhpZ2hsaWdodFplcm9QYWlyOiB0cnVlLFxuICB9LFxuICB7XG4gICAgaWQ6IDksXG4gICAgc2VjdG9yTmFtZTogJ1NlY3RvciAwOScsXG4gICAgY2F0ZWdvcnk6ICdGcmFjdGlvbiBBZGRpdGlvbicsXG4gICAgZXhwcmVzc2lvbjogJzEvMiArIChcdTIyMTIzLzQpJyxcbiAgICB1bml0OiBVX1FUUl9GUkFDLFxuICAgIHN0YXJ0VW5pdHM6IDIsXG4gICAgb3A6ICdhZGQnLFxuICAgIG9wZXJhbmRVbml0czogLTMsXG4gICAgdGFyZ2V0VW5pdHM6IC0xLFxuICAgIHByb21wdDogJ0NoYW1iZXIgaG9sZHMgMS8yICh0d28gKzEvNCBpb25zKS4gQWRkIFx1MjIxMjMvNCAodGhyZWUgXHUyMjEyMS80IGlvbnMpIGFuZCBhbm5paGlsYXRlIHBhaXJzLicsXG4gICAgaGludDogJ0FkZCB0aHJlZSAoXHUyMjEyMS80KSBpb25zLCBhbm5paGlsYXRlIDIgemVyby1wYWlycywgYW5kIG9uZSAoXHUyMjEyMS80KSBpb24gcmVtYWluczogXHUyMjEyMS80LicsXG4gICAgdGFrZWF3YXk6ICcyLzQgKyAoXHUyMjEyMy80KSBsZWF2ZXMgb25lIG5lZ2F0aXZlIHF1YXJ0ZXI6IFx1MjIxMjEvNC4nLFxuICB9LFxuICB7XG4gICAgaWQ6IDEwLFxuICAgIHNlY3Rvck5hbWU6ICdTZWN0b3IgMTAnLFxuICAgIGNhdGVnb3J5OiAnRnJhY3Rpb24gTWFzdGVyeScsXG4gICAgZXhwcmVzc2lvbjogJ1x1MjIxMjEvNCBcdTIyMTIgKFx1MjIxMjMvNCknLFxuICAgIHVuaXQ6IFVfUVRSX0ZSQUMsXG4gICAgc3RhcnRVbml0czogLTEsXG4gICAgb3A6ICdzdWInLFxuICAgIG9wZXJhbmRVbml0czogLTMsXG4gICAgdGFyZ2V0VW5pdHM6IDIsXG4gICAgcHJvbXB0OiAnRmluYWwgU2VjdG9yISBSZW1vdmUgdGhyZWUgKFx1MjIxMjEvNCkgaW9ucyBieSBzcGF3bmluZyAyIFplcm8tUGFpcnMgKFx1MDBCMSkgYW5kIGV4dHJhY3RpbmcgYWxsIG5lZ2F0aXZlcy4nLFxuICAgIGhpbnQ6ICdTcGF3biAyIFplcm8tUGFpcnMgKFx1MDBCMSksIGV4dHJhY3QgYWxsIDMgKFx1MjIxMjEvNCkgaW9ucywgYW5kIHR3byAoKzEvNCkgaW9ucyByZW1haW4gPSArMS8yIScsXG4gICAgdGFrZWF3YXk6ICdcdTIyMTIxLzQgXHUyMjEyIChcdTIyMTIzLzQpID0gXHUyMjEyMS80ICsgMy80ID0gKzIvNCA9ICsxLzIuIFJlYWN0b3IgZnVsbHkgc3RhYmlsaXplZCEnLFxuICAgIGhpZ2hsaWdodFplcm9QYWlyOiB0cnVlLFxuICB9LFxuXTtcbiIsICJpbXBvcnQgeyBsb2FkU3RhdGUsIHNhdmVTdGF0ZSwgcmVnaXN0ZXJBdXRvU2F2ZSB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuaW1wb3J0IHsgTEVWRUxTLCBmb3JtYXRVbml0TGFiZWwsIGZvcm1hdFVuaXRzIH0gZnJvbSAnLi9sZXZlbHMnO1xuaW1wb3J0IHR5cGUgeyBSZWFjdG9yQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgUmVhY3RvclNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvUmVhY3RvclNjZW5lJztcbmltcG9ydCB0eXBlIHsgTGV2ZWxDb25maWcsIFJlYWN0b3JUZWxlbWV0cnksIFNhdmVEYXRhIH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIHVubG9ja2VkTGV2ZWw6IDAsXG4gIGN1cnJlbnRMZXZlbDogMCxcbiAgc2NvcmU6IDAsXG4gIGhpZ2hTY29yZTogMCxcbn07XG5cbmZ1bmN0aW9uIGVsPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQge1xuICBjb25zdCBub2RlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoaWQpO1xuICBpZiAoIW5vZGUpIHRocm93IG5ldyBFcnJvcihgTWlzc2luZyBIVUQgZWxlbWVudCAjJHtpZH1gKTtcbiAgcmV0dXJuIG5vZGUgYXMgVDtcbn1cblxuZXhwb3J0IGNsYXNzIEh1ZENvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBSZWFjdG9yU2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IFJlYWN0b3JBdWRpbztcbiAgcHJpdmF0ZSBzYXZlOiBTYXZlRGF0YSA9IHsgLi4uREVGQVVMVF9TQVZFIH07XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZT86ICgpID0+IHZvaWQ7XG5cbiAgLy8gRE9NIHJlZmVyZW5jZXNcbiAgcHJpdmF0ZSBodWRSb290ID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdodWQtcm9vdCcpO1xuICBwcml2YXRlIG92ZXJsYXlUaXRsZSA9IGVsPEhUTUxEaXZFbGVtZW50Pignb3ZlcmxheS10aXRsZScpO1xuICBwcml2YXRlIG92ZXJsYXlDb21wbGV0ZSA9IGVsPEhUTUxEaXZFbGVtZW50Pignb3ZlcmxheS1jb21wbGV0ZScpO1xuICBwcml2YXRlIG92ZXJsYXlIZWxwID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdvdmVybGF5LWhlbHAnKTtcbiAgcHJpdmF0ZSBvdmVybGF5VmljdG9yeSA9IGVsPEhUTUxEaXZFbGVtZW50Pignb3ZlcmxheS12aWN0b3J5Jyk7XG5cbiAgcHJpdmF0ZSBzZWN0b3JOdW0gPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdodWQtc2VjdG9yLW51bScpO1xuICBwcml2YXRlIHNlY3RvckNhdCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2h1ZC1zZWN0b3ItY2F0Jyk7XG4gIHByaXZhdGUgZXhwclRleHQgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdodWQtZXhwcmVzc2lvbicpO1xuICBwcml2YXRlIHVuaXRQaWxsID0gZWw8SFRNTFNwYW5FbGVtZW50PignaHVkLXVuaXQtcGlsbCcpO1xuICBwcml2YXRlIHNjb3JlVmFsID0gZWw8SFRNTFNwYW5FbGVtZW50PignaHVkLXNjb3JlJyk7XG4gIHByaXZhdGUgc3RyZWFrVmFsID0gZWw8SFRNTFNwYW5FbGVtZW50PignaHVkLXN0cmVhaycpO1xuICBwcml2YXRlIHN0YXR1c1N0cmlwID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdodWQtc3RhdHVzJyk7XG5cbiAgcHJpdmF0ZSBsYmxBZGRQb3MgPSBlbDxIVE1MU3BhbkVsZW1lbnQ+KCdsYmwtYWRkLXBvcycpO1xuICBwcml2YXRlIGxibEFkZE5lZyA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ2xibC1hZGQtbmVnJyk7XG4gIHByaXZhdGUgYnRuWmVyb1BhaXIgPSBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi16ZXJvLXBhaXInKTtcbiAgcHJpdmF0ZSBidG5FeHRyYWN0TW9kZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWV4dHJhY3QtbW9kZScpO1xuICBwcml2YXRlIHByZWRpY3RWYWwgPSBlbDxIVE1MRGl2RWxlbWVudD4oJ2h1ZC1wcmVkaWN0LXZhbCcpO1xuICBwcml2YXRlIHRlbFBvcyA9IGVsPEhUTUxFbGVtZW50PigndGVsLXBvcycpO1xuICBwcml2YXRlIHRlbE5lZyA9IGVsPEhUTUxFbGVtZW50PigndGVsLW5lZycpO1xuICBwcml2YXRlIHRlbFRpcCA9IGVsPEhUTUxTcGFuRWxlbWVudD4oJ3RlbC10aXAnKTtcblxuICBwcml2YXRlIGJ0blN0YXJ0ID0gZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQnKTtcbiAgcHJpdmF0ZSBidG5Db250aW51ZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNvbnRpbnVlJyk7XG4gIHByaXZhdGUgYnRuTXV0ZSA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW11dGUnKTtcbiAgcHJpdmF0ZSBjb21wbGV0ZUVxID0gZWw8SFRNTERpdkVsZW1lbnQ+KCdjb21wbGV0ZS1lcXVhdGlvbicpO1xuICBwcml2YXRlIGNvbXBsZXRlVGFrZWF3YXkgPSBlbDxIVE1MUGFyYWdyYXBoRWxlbWVudD4oJ2NvbXBsZXRlLXRha2Vhd2F5Jyk7XG4gIHByaXZhdGUgaGVscExldmVsSGludCA9IGVsPEhUTUxQYXJhZ3JhcGhFbGVtZW50PignaGVscC1sZXZlbC1oaW50Jyk7XG4gIHByaXZhdGUgdmljdG9yeVN0YXRzID0gZWw8SFRNTFBhcmFncmFwaEVsZW1lbnQ+KCd2aWN0b3J5LXN0YXRzJyk7XG5cbiAgY29uc3RydWN0b3Ioc2NlbmU6IFJlYWN0b3JTY2VuZSwgYXVkaW86IFJlYWN0b3JBdWRpbykge1xuICAgIHRoaXMuc2NlbmUgPSBzY2VuZTtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG5cbiAgICB0aGlzLmJpbmRCdXR0b25zKCk7XG4gICAgdGhpcy5iaW5kU2NlbmVFdmVudHMoKTtcbiAgICB0aGlzLmJpbmRLZXlib2FyZCgpO1xuICAgIHRoaXMudXBkYXRlUG9pbnRlckNvcHkoKTtcbiAgICB2b2lkIHRoaXMuaHlkcmF0ZVNhdmUoKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgY29uc3QgcmF3ID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+Pignc2F2ZV9zbG90XzEnLCBERUZBVUxUX1NBVkUpO1xuICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgIGNvbnN0IHVubG9ja2VkID0gTnVtYmVyLmlzRmluaXRlKHJhdy51bmxvY2tlZExldmVsKSA/IE1hdGgubWF4KDAsIE1hdGgubWluKExFVkVMUy5sZW5ndGggLSAxLCByYXcudW5sb2NrZWRMZXZlbCEpKSA6IDA7XG4gICAgICBjb25zdCBjdXIgPSBOdW1iZXIuaXNGaW5pdGUocmF3LmN1cnJlbnRMZXZlbCkgPyBNYXRoLm1heCgwLCBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgcmF3LmN1cnJlbnRMZXZlbCEpKSA6IDA7XG4gICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIHVubG9ja2VkTGV2ZWw6IHVubG9ja2VkLFxuICAgICAgICBjdXJyZW50TGV2ZWw6IGN1cixcbiAgICAgICAgc2NvcmU6IE51bWJlci5pc0Zpbml0ZShyYXcuc2NvcmUpID8gcmF3LnNjb3JlISA6IDAsXG4gICAgICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoU2NvcmUpID8gcmF3LmhpZ2hTY29yZSEgOiAwLFxuICAgICAgfTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5zYXZlLmN1cnJlbnRMZXZlbCA+IDApIHtcbiAgICAgIHRoaXMuYnRuQ29udGludWUudGV4dENvbnRlbnQgPSBgQ29udGludWUgU2VjdG9yICR7dGhpcy5zYXZlLmN1cnJlbnRMZXZlbCArIDF9YDtcbiAgICAgIHRoaXMuYnRuQ29udGludWUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgfVxuXG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlID0gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgICAgICgpID0+ICh7XG4gICAgICAgIHNhdmVfc2xvdF8xOiB0aGlzLnNhdmUsXG4gICAgICAgIGhpZ2hfc2NvcmU6IHRoaXMuc2F2ZS5oaWdoU2NvcmUsXG4gICAgICB9KSxcbiAgICAgIHsgaW50ZXJ2YWxNczogMTIwMDAgfVxuICAgICk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVBvaW50ZXJDb3B5KCk6IHZvaWQge1xuICAgIGNvbnN0IGlzVG91Y2ggPVxuICAgICAgdHlwZW9mIHdpbmRvdyAhPT0gJ3VuZGVmaW5lZCcgJiZcbiAgICAgIHR5cGVvZiB3aW5kb3cubWF0Y2hNZWRpYSA9PT0gJ2Z1bmN0aW9uJyAmJlxuICAgICAgd2luZG93Lm1hdGNoTWVkaWEoJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcztcbiAgICB0aGlzLnRlbFRpcC50ZXh0Q29udGVudCA9IGlzVG91Y2hcbiAgICAgID8gJ1RpcDogRHJhZyBvcHBvc2l0ZSBpb25zIHRvZ2V0aGVyIHRvIGNhbmNlbCwgb3IgdGFwIEV4dHJhY3QgTW9kZSB0byBwdWxsIGlvbnMgb3V0LidcbiAgICAgIDogJ1RpcDogRHJhZyBvcHBvc2l0ZSBpb25zIHRvZ2V0aGVyIHRvIGNhbmNlbCwgb3IgZHJhZyB0byB0aGUgcmlnaHQgcG9ydCB0byBleHRyYWN0Lic7XG4gIH1cblxuICBwcml2YXRlIGJpbmRCdXR0b25zKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnN0YXJ0QXQoMCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bkNvbnRpbnVlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zdGFydEF0KHRoaXMuc2F2ZS5jdXJyZW50TGV2ZWwpO1xuICAgIH0pO1xuXG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tYWRkLXBvcycpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5hZGRJb24oMSk7XG4gICAgfSk7XG5cbiAgICBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1hZGQtbmVnJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLmFkZElvbigtMSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blplcm9QYWlyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5zcGF3blplcm9QYWlyKCk7XG4gICAgfSk7XG5cbiAgICBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1hbm5paGlsYXRlJykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLmFubmloaWxhdGVBbGxQYWlycygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5FeHRyYWN0TW9kZS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUudG9nZ2xlRXh0cmFjdE1vZGUoKTtcbiAgICB9KTtcblxuICAgIGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXByZWQtZG93bicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5hZGp1c3RQcmVkaWN0aW9uKC0xKTtcbiAgICB9KTtcblxuICAgIGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXByZWQtdXAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuYWRqdXN0UHJlZGljdGlvbigxKTtcbiAgICB9KTtcblxuICAgIGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXN0YWJpbGl6ZScpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5hdHRlbXB0U3RhYmlsaXplKCk7XG4gICAgfSk7XG5cbiAgICBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1yZXNldCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2VuZS5yZXNldExldmVsKCk7XG4gICAgfSk7XG5cbiAgICBlbDxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1oaW50JykuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnBsYXkoJ2NsaWNrJyk7XG4gICAgICBjb25zdCBsdmwgPSB0aGlzLnNjZW5lLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgICAgdGhpcy5oZWxwTGV2ZWxIaW50LnRleHRDb250ZW50ID0gYFNlY3RvciAke2x2bC5pZH0gSGludDogJHtsdmwuaGludH1gO1xuICAgICAgdGhpcy5vdmVybGF5SGVscC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICB9KTtcblxuICAgIGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWNsb3NlLWhlbHAnKS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8ucGxheSgnY2xpY2snKTtcbiAgICAgIHRoaXMub3ZlcmxheUhlbHAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gbXV0ZWQgPyAnXHVEODNEXHVERDA3JyA6ICdcdUQ4M0RcdUREMEEnO1xuICAgIH0pO1xuXG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbmV4dC1sZXZlbCcpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vdmVybGF5Q29tcGxldGUuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLm5leHRMZXZlbCgpO1xuICAgIH0pO1xuXG4gICAgZWw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tcGxheS1hZ2FpbicpLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5vdmVybGF5VmljdG9yeS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhcnRBdCgwKTtcbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEF0KGxldmVsSWR4OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLm92ZXJsYXlUaXRsZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlDb21wbGV0ZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLm92ZXJsYXlWaWN0b3J5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMub3ZlcmxheUhlbHAuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5odWRSb290LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuc2NlbmUuc3RhcnRTaGlmdChsZXZlbElkeCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRTY2VuZUV2ZW50cygpOiB2b2lkIHtcbiAgICB0aGlzLnNjZW5lLmJ1cy5vbignbGV2ZWwtbG9hZGVkJywgKGx2bDogTGV2ZWxDb25maWcsIGlkeDogbnVtYmVyKSA9PiB7XG4gICAgICB0aGlzLnNlY3Rvck51bS50ZXh0Q29udGVudCA9IGBTRUNUT1IgJHtpZHggKyAxfS8ke0xFVkVMUy5sZW5ndGh9YDtcbiAgICAgIHRoaXMuc2VjdG9yQ2F0LnRleHRDb250ZW50ID0gbHZsLmNhdGVnb3J5O1xuICAgICAgdGhpcy5leHByVGV4dC50ZXh0Q29udGVudCA9IGx2bC5leHByZXNzaW9uO1xuICAgICAgY29uc3QgdUxibCA9IGZvcm1hdFVuaXRMYWJlbChsdmwudW5pdCk7XG4gICAgICB0aGlzLnVuaXRQaWxsLnRleHRDb250ZW50ID0gYDEgY2hpcCA9ICR7dUxibH1gO1xuICAgICAgdGhpcy5sYmxBZGRQb3MudGV4dENvbnRlbnQgPSBgQWRkICske3VMYmx9YDtcbiAgICAgIHRoaXMubGJsQWRkTmVnLnRleHRDb250ZW50ID0gYEFkZCBcdTIyMTIke3VMYmx9YDtcbiAgICAgIHRoaXMuYnRuWmVyb1BhaXIuY2xhc3NMaXN0LnRvZ2dsZSgncHVsc2UtaGludCcsIEJvb2xlYW4obHZsLmhpZ2hsaWdodFplcm9QYWlyKSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbignc3RhdHVzJywgKG1zZzogc3RyaW5nLCB0b25lOiAnaW5mbycgfCAnd2FybicgfCAnb2snKSA9PiB7XG4gICAgICB0aGlzLnN0YXR1c1N0cmlwLnRleHRDb250ZW50ID0gbXNnO1xuICAgICAgdGhpcy5zdGF0dXNTdHJpcC5jbGFzc0xpc3QucmVtb3ZlKCd3YXJuJywgJ29rJyk7XG4gICAgICBpZiAodG9uZSA9PT0gJ3dhcm4nKSB0aGlzLnN0YXR1c1N0cmlwLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICAgIGVsc2UgaWYgKHRvbmUgPT09ICdvaycpIHRoaXMuc3RhdHVzU3RyaXAuY2xhc3NMaXN0LmFkZCgnb2snKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCd0ZWxlbWV0cnknLCAodDogUmVhY3RvclRlbGVtZXRyeSkgPT4ge1xuICAgICAgY29uc3QgbHZsID0gdGhpcy5zY2VuZS5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICAgIHRoaXMuc2NvcmVWYWwudGV4dENvbnRlbnQgPSBTdHJpbmcodC5zY29yZSk7XG4gICAgICB0aGlzLnN0cmVha1ZhbC50ZXh0Q29udGVudCA9IFN0cmluZyh0LnN0cmVhayk7XG4gICAgICB0aGlzLnRlbFBvcy50ZXh0Q29udGVudCA9IGAke3QucG9zQ291bnR9ICgrKWA7XG4gICAgICB0aGlzLnRlbE5lZy50ZXh0Q29udGVudCA9IGAke3QubmVnQ291bnR9IChcdTIyMTIpYDtcblxuICAgICAgLy8gUHJlZGljdGlvbiByZWFkb3V0XG4gICAgICB0aGlzLnByZWRpY3RWYWwudGV4dENvbnRlbnQgPSBmb3JtYXRVbml0cyh0LnByZWRpY3RlZFVuaXRzLCBsdmwudW5pdCwgdHJ1ZSk7XG4gICAgICB0aGlzLnByZWRpY3RWYWwuY2xhc3NMaXN0LnJlbW92ZSgncG9zJywgJ25lZycpO1xuICAgICAgaWYgKHQucHJlZGljdGVkVW5pdHMgPiAwKSB0aGlzLnByZWRpY3RWYWwuY2xhc3NMaXN0LmFkZCgncG9zJyk7XG4gICAgICBlbHNlIGlmICh0LnByZWRpY3RlZFVuaXRzIDwgMCkgdGhpcy5wcmVkaWN0VmFsLmNsYXNzTGlzdC5hZGQoJ25lZycpO1xuXG4gICAgICAvLyBFeHRyYWN0IG1vZGUgdG9nZ2xlIHZpc3VhbFxuICAgICAgY29uc3QgaXNFeHRyYWN0ID0gdC5tb2RlID09PSAnZXh0cmFjdCc7XG4gICAgICB0aGlzLmJ0bkV4dHJhY3RNb2RlLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIGlzRXh0cmFjdCk7XG4gICAgICB0aGlzLmJ0bkV4dHJhY3RNb2RlLnRleHRDb250ZW50ID0gaXNFeHRyYWN0ID8gJ1x1MjZBMSBFeHRyYWN0OiBPTicgOiAnXHUyNkExIEV4dHJhY3Q6IE9GRic7XG5cbiAgICAgIC8vIFN5bmMgbXV0ZSBpY29uXG4gICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSB0aGlzLmF1ZGlvLmlzTXV0ZWQoKSA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSc7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbignbGV2ZWwtY29tcGxldGUnLCAobHZsOiBMZXZlbENvbmZpZywgdDogUmVhY3RvclRlbGVtZXRyeSkgPT4ge1xuICAgICAgdGhpcy5jb21wbGV0ZUVxLnRleHRDb250ZW50ID0gYCR7bHZsLmV4cHJlc3Npb259ID0gJHtmb3JtYXRVbml0cyhsdmwudGFyZ2V0VW5pdHMsIGx2bC51bml0LCB0cnVlKX1gO1xuICAgICAgdGhpcy5jb21wbGV0ZVRha2Vhd2F5LnRleHRDb250ZW50ID0gbHZsLnRha2Vhd2F5O1xuICAgICAgY29uc3QgbmV4dEJ0biA9IGVsPEhUTUxCdXR0b25FbGVtZW50PignYnRuLW5leHQtbGV2ZWwnKTtcbiAgICAgIG5leHRCdG4udGV4dENvbnRlbnQgPSB0LmxldmVsSW5kZXggKyAxIDwgTEVWRUxTLmxlbmd0aCA/ICdOZXh0IFNlY3RvciBcdTIxOTInIDogJ1ZpZXcgU3VtbWFyeSBcdTIxOTInO1xuICAgICAgdGhpcy5vdmVybGF5Q29tcGxldGUuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICAgIGNvbnN0IG5leHRJZHggPSBNYXRoLm1pbihMRVZFTFMubGVuZ3RoIC0gMSwgdC5sZXZlbEluZGV4ICsgMSk7XG4gICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgIHNjaGVtYVZlcnNpb246IDEsXG4gICAgICAgIHVubG9ja2VkTGV2ZWw6IE1hdGgubWF4KHRoaXMuc2F2ZS51bmxvY2tlZExldmVsLCBuZXh0SWR4KSxcbiAgICAgICAgY3VycmVudExldmVsOiBuZXh0SWR4LFxuICAgICAgICBzY29yZTogdC5zY29yZSxcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heCh0aGlzLnNhdmUuaGlnaFNjb3JlLCB0LnNjb3JlKSxcbiAgICAgIH07XG4gICAgICB2b2lkIHNhdmVTdGF0ZSgnc2F2ZV9zbG90XzEnLCB0aGlzLnNhdmUpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ3ZpY3RvcnknLCAodDogUmVhY3RvclRlbGVtZXRyeSkgPT4ge1xuICAgICAgY29uc3QgYWNjID0gdC5hdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKCh0LmNvcnJlY3RDb3VudCAvIHQuYXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcbiAgICAgIHRoaXMudmljdG9yeVN0YXRzLnRleHRDb250ZW50ID0gYEZpbmFsIFNjb3JlOiAke3Quc2NvcmV9ICBcdTAwQjcgIEFjY3VyYWN5OiAke2FjY30lYDtcbiAgICAgIHRoaXMuaHVkUm9vdC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMub3ZlcmxheVZpY3RvcnkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNhdmUgPSB7XG4gICAgICAgIC4uLnRoaXMuc2F2ZSxcbiAgICAgICAgY3VycmVudExldmVsOiAwLFxuICAgICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMuc2F2ZS5oaWdoU2NvcmUsIHQuc2NvcmUpLFxuICAgICAgfTtcbiAgICAgIHZvaWQgc2F2ZVN0YXRlKCdzYXZlX3Nsb3RfMScsIHRoaXMuc2F2ZSk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRLZXlib2FyZCgpOiB2b2lkIHtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlOiBLZXlib2FyZEV2ZW50KSA9PiB7XG4gICAgICBpZiAodGhpcy5zY2VuZS5nZXRTY3JlZW4oKSA9PT0gJ3RpdGxlJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnN0YXJ0QXQoMCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMub3ZlcmxheUhlbHAuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB0aGlzLm92ZXJsYXlIZWxwLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLnNjZW5lLmdldFNjcmVlbigpID09PSAnbGV2ZWxfY29tcGxldGUnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMub3ZlcmxheUNvbXBsZXRlLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgICAgIHRoaXMuc2NlbmUubmV4dExldmVsKCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5zY2VuZS5nZXRTY3JlZW4oKSAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIHN3aXRjaCAoZS5rZXkpIHtcbiAgICAgICAgY2FzZSAnKyc6XG4gICAgICAgIGNhc2UgJz0nOlxuICAgICAgICAgIHRoaXMuc2NlbmUuYWRkSW9uKDEpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICctJzpcbiAgICAgICAgY2FzZSAnXyc6XG4gICAgICAgICAgdGhpcy5zY2VuZS5hZGRJb24oLTEpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd6JzpcbiAgICAgICAgY2FzZSAnWic6XG4gICAgICAgICAgdGhpcy5zY2VuZS5zcGF3blplcm9QYWlyKCk7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2EnOlxuICAgICAgICBjYXNlICdBJzpcbiAgICAgICAgICB0aGlzLnNjZW5lLmFubmloaWxhdGVBbGxQYWlycygpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdlJzpcbiAgICAgICAgY2FzZSAnRSc6XG4gICAgICAgICAgdGhpcy5zY2VuZS50b2dnbGVFeHRyYWN0TW9kZSgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdBcnJvd1VwJzpcbiAgICAgICAgY2FzZSAnQXJyb3dSaWdodCc6XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuYWRqdXN0UHJlZGljdGlvbigxKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnQXJyb3dEb3duJzpcbiAgICAgICAgY2FzZSAnQXJyb3dMZWZ0JzpcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5zY2VuZS5hZGp1c3RQcmVkaWN0aW9uKC0xKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnRW50ZXInOlxuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLmF0dGVtcHRTdGFiaWxpemUoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAncic6XG4gICAgICAgIGNhc2UgJ1InOlxuICAgICAgICAgIHRoaXMuc2NlbmUucmVzZXRMZXZlbCgpO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICdtJzpcbiAgICAgICAgY2FzZSAnTSc6IHtcbiAgICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ1x1RDgzRFx1REQwNycgOiAnXHVEODNEXHVERDBBJztcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgcHVibGljIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy51bnN1YnNjcmliZUF1dG9TYXZlPy4oKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBMRVZFTFMsIGZvcm1hdENoaXBUZXh0LCBmb3JtYXRVbml0cyB9IGZyb20gJy4uL2xldmVscyc7XG5pbXBvcnQgdHlwZSB7IFJlYWN0b3JBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB0eXBlIHsgR2FtZVNjcmVlbiwgSW50ZXJhY3Rpb25Nb2RlLCBMZXZlbENvbmZpZywgUmVhY3RvclRlbGVtZXRyeSB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIElvbk5vZGUge1xuICBpZDogbnVtYmVyO1xuICBzaWduOiAxIHwgLTE7XG4gIHNsb3RJbmRleDogbnVtYmVyO1xuICBjb250YWluZXI6IFBoYXNlci5HYW1lT2JqZWN0cy5Db250YWluZXI7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBsYWJlbDogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHJpbmc6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIGJhc2VYOiBudW1iZXI7XG4gIGJhc2VZOiBudW1iZXI7XG4gIGJvYlBoYXNlOiBudW1iZXI7XG4gIGRyYWdnaW5nOiBib29sZWFuO1xuICBidXN5OiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgQW1iaWVudE9yYiB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBhbmdsZTogbnVtYmVyO1xuICByYWRpdXNGcmFjOiBudW1iZXI7XG4gIHNwZWVkOiBudW1iZXI7XG59XG5cbmNvbnN0IEdSSURfQ09MUyA9IDU7XG5jb25zdCBHUklEX1JPV1MgPSA0O1xuY29uc3QgTUFYX1NMT1RTID0gR1JJRF9DT0xTICogR1JJRF9ST1dTO1xuXG5leHBvcnQgY2xhc3MgUmVhY3RvclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHJlYWRvbmx5IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcbiAgcHJpdmF0ZSBhdWRpbyE6IFJlYWN0b3JBdWRpbztcblxuICAvLyBHYW1lIHByb2dyZXNzaW9uICYgdGVsZW1ldHJ5XG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBsZXZlbEluZGV4ID0gMDtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBhdHRlbXB0cyA9IDA7XG4gIHByaXZhdGUgY29ycmVjdENvdW50ID0gMDtcbiAgcHJpdmF0ZSBwcmVkaWN0ZWRVbml0cyA9IDA7XG4gIHByaXZhdGUgbW9kZTogSW50ZXJhY3Rpb25Nb2RlID0gJ3BhaXInO1xuICBwcml2YXRlIGV4dHJhY3RlZFBvcyA9IDA7XG4gIHByaXZhdGUgZXh0cmFjdGVkTmVnID0gMDtcbiAgcHJpdmF0ZSB6ZXJvUGFpcnNTcGF3bmVkID0gMDtcbiAgcHJpdmF0ZSBwYWlyc0FubmloaWxhdGVkID0gMDtcblxuICAvLyBEaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjaGFtYmVyR2xvdyE6IFBoYXNlci5HYW1lT2JqZWN0cy5BcmM7XG4gIHByaXZhdGUgcmluZ0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBncmlkR2Z4ITogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBwcml2YXRlIGJlYW1HZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgd2FybmluZ0ZsYXNoITogUGhhc2VyLkdhbWVPYmplY3RzLlJlY3RhbmdsZTtcbiAgcHJpdmF0ZSBleHRyYWN0UG9ydCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBleHRyYWN0UG9ydExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgdHdlZXplcnMhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG5cbiAgLy8gR2VvbWV0cnkgY29tcHV0ZWQgYnkgbGF5b3V0U2NlbmVcbiAgcHJpdmF0ZSBjeCA9IDY0MDtcbiAgcHJpdmF0ZSBjeSA9IDM2MDtcbiAgcHJpdmF0ZSByaW5nUmFkaXVzID0gMjAwO1xuICBwcml2YXRlIGNlbGxTaXplID0gNjQ7XG4gIHByaXZhdGUgc2xvdFBvc2l0aW9uczogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9W10gPSBbXTtcbiAgcHJpdmF0ZSBwb3J0WCA9IDkwMDtcbiAgcHJpdmF0ZSBwb3J0WSA9IDM2MDtcbiAgcHJpdmF0ZSBwb3J0UmFkaXVzID0gNDY7XG5cbiAgLy8gRW50aXRpZXNcbiAgcHJpdmF0ZSBpb25zOiBJb25Ob2RlW10gPSBbXTtcbiAgcHJpdmF0ZSBuZXh0SW9uSWQgPSAxO1xuICBwcml2YXRlIHNlbGVjdGVkSW9uSWQ6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGRyYWdnZWRJb246IElvbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgcHJpdmF0ZSBhbWJpZW50T3JiczogQW1iaWVudE9yYltdID0gW107XG5cbiAgLy8gQW5pbWF0aW9uIHRpbWVyc1xuICBwcml2YXRlIHNpbVRpbWUgPSAwO1xuICBwcml2YXRlIHJpbmdQdWxzZSA9IDA7XG4gIHByaXZhdGUgcmluZ1N0YXRlQ29sb3IgPSAweDIyZTVmZjtcbiAgcHJpdmF0ZSB3YXJuaW5nQWxwaGEgPSAwO1xuICBwcml2YXRlIHN0YWJpbGl6ZUxvY2tUaW1lciA9IDA7XG4gIHByaXZhdGUgcG9pbnRlclggPSA2NDA7XG4gIHByaXZhdGUgcG9pbnRlclkgPSAzNjA7XG4gIHByaXZhdGUgcG9pbnRlckluc2lkZSA9IGZhbHNlO1xuICBwcml2YXRlIGlzQ29hcnNlUG9pbnRlciA9IGZhbHNlO1xuXG4gIHByaXZhdGUgYm91bmRSZXNpemU/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdSZWFjdG9yU2NlbmUnIH0pO1xuICB9XG5cbiAgcHVibGljIHNldEF1ZGlvKGF1ZGlvOiBSZWFjdG9yQXVkaW8pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvID0gYXVkaW87XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnbGFiX2NoYW1iZXInLCAnYXNzZXRzL2JhY2tncm91bmRzL2xhYl9jaGFtYmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnaW9uX3Bvc2l0aXZlJywgJ2Fzc2V0cy9zcHJpdGVzL2lvbl9wb3NpdGl2ZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2lvbl9uZWdhdGl2ZScsICdhc3NldHMvc3ByaXRlcy9pb25fbmVnYXRpdmUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd0d2VlemVycycsICdhc3NldHMvc3ByaXRlcy90d2VlemVycy5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2V4dHJhY3Rpb25fcG9ydCcsICdhc3NldHMvc3ByaXRlcy9leHRyYWN0aW9uX3BvcnQucG5nJyk7XG4gIH1cblxuICBpbml0KCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3RpdGxlJztcbiAgICB0aGlzLmxldmVsSW5kZXggPSAwO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmF0dGVtcHRzID0gMDtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCA9IDA7XG4gICAgdGhpcy5wcmVkaWN0ZWRVbml0cyA9IDA7XG4gICAgdGhpcy5tb2RlID0gJ3BhaXInO1xuICAgIHRoaXMuZXh0cmFjdGVkUG9zID0gMDtcbiAgICB0aGlzLmV4dHJhY3RlZE5lZyA9IDA7XG4gICAgdGhpcy56ZXJvUGFpcnNTcGF3bmVkID0gMDtcbiAgICB0aGlzLnBhaXJzQW5uaWhpbGF0ZWQgPSAwO1xuICAgIHRoaXMuaW9ucyA9IFtdO1xuICAgIHRoaXMuYW1iaWVudE9yYnMgPSBbXTtcbiAgICB0aGlzLnNlbGVjdGVkSW9uSWQgPSBudWxsO1xuICAgIHRoaXMuZHJhZ2dlZElvbiA9IG51bGw7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLnJpbmdQdWxzZSA9IDA7XG4gICAgdGhpcy53YXJuaW5nQWxwaGEgPSAwO1xuICAgIHRoaXMuc3RhYmlsaXplTG9ja1RpbWVyID0gMDtcbiAgICB0aGlzLmlzQ29hcnNlUG9pbnRlciA9XG4gICAgICB0eXBlb2Ygd2luZG93ICE9PSAndW5kZWZpbmVkJyAmJlxuICAgICAgdHlwZW9mIHdpbmRvdy5tYXRjaE1lZGlhID09PSAnZnVuY3Rpb24nICYmXG4gICAgICB3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIC8vIENyZWF0ZSByZXVzYWJsZSBzb2Z0IGdsb3cgcGFydGljbGUgdGV4dHVyZSBvbmNlXG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc3BhcmtfZG90JykpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLnRleHR1cmVzLmNyZWF0ZUNhbnZhcygnc3BhcmtfZG90JywgMzIsIDMyKTtcbiAgICAgIGlmIChjKSB7XG4gICAgICAgIGNvbnN0IGN0eCA9IGMuZ2V0Q29udGV4dCgpO1xuICAgICAgICBjb25zdCBncmFkID0gY3R4LmNyZWF0ZVJhZGlhbEdyYWRpZW50KDE2LCAxNiwgMSwgMTYsIDE2LCAxNik7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAsICdyZ2JhKDI1NSwyNTUsMjU1LDEpJyk7XG4gICAgICAgIGdyYWQuYWRkQ29sb3JTdG9wKDAuNCwgJ3JnYmEoMjU1LDI1NSwyNTUsMC42NSknKTtcbiAgICAgICAgZ3JhZC5hZGRDb2xvclN0b3AoMSwgJ3JnYmEoMjU1LDI1NSwyNTUsMCknKTtcbiAgICAgICAgY3R4LmZpbGxTdHlsZSA9IGdyYWQ7XG4gICAgICAgIGN0eC5maWxsUmVjdCgwLCAwLCAzMiwgMzIpO1xuICAgICAgICBjLnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBCYWNrZ3JvdW5kIGxhYiBkZWNrXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdsYWJfY2hhbWJlcicpLnNldE9yaWdpbigwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIGludGVyaW9yIGdsb3cgYmVoaW5kIGdyaWRcbiAgICB0aGlzLmNoYW1iZXJHbG93ID0gdGhpcy5hZGQuY2lyY2xlKDAsIDAsIDE4MCwgMHgwYjFjMzAsIDAuNTUpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gR3JpZCBzb2NrZXRzICYgYW5pbWF0ZWQgY29udGFpbm1lbnQgcmluZ1xuICAgIHRoaXMuZ3JpZEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5yaW5nR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgzKTtcbiAgICB0aGlzLmJlYW1HZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDE0KTtcblxuICAgIC8vIEV4dHJhY3Rpb24gUG9ydFxuICAgIHRoaXMuZXh0cmFjdFBvcnQgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdleHRyYWN0aW9uX3BvcnQnKVxuICAgICAgLnNldE9yaWdpbigwLjUpXG4gICAgICAuc2V0RGVwdGgoNSlcbiAgICAgIC5zZXRBbHBoYSgwLjk1KTtcbiAgICB0aGlzLmV4dHJhY3RQb3J0TGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJ0VYVFJBQ1QnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdDaGFrcmFQZXRjaCwgc2Fucy1zZXJpZicsXG4gICAgICAgIGZvbnRTaXplOiAnMTJweCcsXG4gICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICBjb2xvcjogJyNiOGU4ZmYnLFxuICAgICAgICBzdHJva2U6ICcjMDYwYzE2JyxcbiAgICAgICAgc3Ryb2tlVGhpY2tuZXNzOiAzLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgLnNldERlcHRoKDYpO1xuXG4gICAgLy8gTWFnbmV0aWMgaW9uIHR3ZWV6ZXJzIGluZGljYXRvciAoc3VidGxlIGN1cnNvciBmb2xsb3dlciBvbiBmaW5lIHBvaW50ZXJzKVxuICAgIHRoaXMudHdlZXplcnMgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICd0d2VlemVycycpXG4gICAgICAuc2V0T3JpZ2luKDAuMTQsIDAuMTQpXG4gICAgICAuc2V0RGVwdGgoMjUpXG4gICAgICAuc2V0QWxwaGEodGhpcy5pc0NvYXJzZVBvaW50ZXIgPyAwIDogMC44NSk7XG5cbiAgICAvLyBDb250YWlubWVudCB3YXJuaW5nIHJlZCBnbGFzcyBmbGFzaCBvdmVybGF5XG4gICAgdGhpcy53YXJuaW5nRmxhc2ggPSB0aGlzLmFkZFxuICAgICAgLnJlY3RhbmdsZSgwLCAwLCB0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCwgMHhmZjJiNGEsIDApXG4gICAgICAuc2V0T3JpZ2luKDApXG4gICAgICAuc2V0RGVwdGgoMzApO1xuXG4gICAgLy8gQW1iaWVudCBmbG9hdGluZyBpb25zIGZvciB0aGUgbGl2ZSBUaXRsZSBzY3JlZW5cbiAgICB0aGlzLnNwYXduQW1iaWVudE9yYnMoKTtcblxuICAgIC8vIElucHV0IGhhbmRsZXJzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocDogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIHRoaXMucG9pbnRlclggPSBwLng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcC55O1xuICAgICAgdGhpcy5wb2ludGVySW5zaWRlID0gdHJ1ZTtcbiAgICAgIGlmICh0aGlzLmRyYWdnZWRJb24gJiYgIXRoaXMuZHJhZ2dlZElvbi5idXN5KSB7XG4gICAgICAgIHRoaXMuZHJhZ2dlZElvbi5jb250YWluZXIuc2V0UG9zaXRpb24ocC54LCBwLnkpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ2dlZElvbikge1xuICAgICAgICB0aGlzLmZpbmlzaERyYWcodGhpcy5kcmFnZ2VkSW9uKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ2dhbWVvdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBvaW50ZXJJbnNpZGUgPSBmYWxzZTtcbiAgICB9KTtcblxuICAgIC8vIFJlc3BvbnNpdmUgbGF5b3V0XG4gICAgdGhpcy5sYXlvdXRTY2VuZSh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG4gICAgdGhpcy5ib3VuZFJlc2l6ZSA9IChnYW1lU2l6ZTogUGhhc2VyLlN0cnVjdHMuU2l6ZSkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5ib3VuZFJlc2l6ZSkge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG4gICAgICB9XG4gICAgICB0aGlzLmNsZWFySW9ucygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgdGhpcy5idXMuZW1pdCgncmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25BbWJpZW50T3JicygpOiB2b2lkIHtcbiAgICBjb25zdCBjb25maWdzID0gW1xuICAgICAgeyBrZXk6ICdpb25fcG9zaXRpdmUnLCBhbmdsZTogMC4yLCByYWRpdXNGcmFjOiAwLjU2LCBzcGVlZDogMC40NSB9LFxuICAgICAgeyBrZXk6ICdpb25fbmVnYXRpdmUnLCBhbmdsZTogMS43LCByYWRpdXNGcmFjOiAwLjYyLCBzcGVlZDogLTAuMzggfSxcbiAgICAgIHsga2V5OiAnaW9uX3Bvc2l0aXZlJywgYW5nbGU6IDMuMSwgcmFkaXVzRnJhYzogMC40Miwgc3BlZWQ6IDAuNTIgfSxcbiAgICAgIHsga2V5OiAnaW9uX25lZ2F0aXZlJywgYW5nbGU6IDQuNSwgcmFkaXVzRnJhYzogMC41OCwgc3BlZWQ6IC0wLjQ0IH0sXG4gICAgICB7IGtleTogJ2lvbl9wb3NpdGl2ZScsIGFuZ2xlOiA1LjQsIHJhZGl1c0ZyYWM6IDAuMzQsIHNwZWVkOiAwLjMyIH0sXG4gICAgXTtcbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBjb25maWdzKSB7XG4gICAgICBjb25zdCBzcHJpdGUgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLmN4LCB0aGlzLmN5LCBjZmcua2V5KS5zZXREZXB0aCg4KS5zZXRBbHBoYSgwLjg1KTtcbiAgICAgIHRoaXMuYW1iaWVudE9yYnMucHVzaCh7IHNwcml0ZSwgYW5nbGU6IGNmZy5hbmdsZSwgcmFkaXVzRnJhYzogY2ZnLnJhZGl1c0ZyYWMsIHNwZWVkOiBjZmcuc3BlZWQgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh3IC8gMjA0OCwgaCAvIDEwMjQpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoYmdTY2FsZSk7XG4gICAgdGhpcy53YXJuaW5nRmxhc2guc2V0U2l6ZSh3LCBoKTtcblxuICAgIGNvbnN0IGNvbXBhY3QgPSB3IDwgOTYwIHx8IGggPCA1NDA7XG4gICAgY29uc3QgZG9ja1cgPSBjb21wYWN0ID8gMTU4IDogMTkyO1xuICAgIGNvbnN0IHRvcFNwYWNlID0gY29tcGFjdCA/IDg2IDogMTE0O1xuICAgIGNvbnN0IGJvdHRvbVNwYWNlID0gaCA8IDQxMCA/IDEyIDogY29tcGFjdCA/IDM4IDogNTQ7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgyMjAsIHcgLSBkb2NrVyAqIDIgLSAyNCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCBoIC0gdG9wU3BhY2UgLSBib3R0b21TcGFjZSk7XG5cbiAgICAvLyBMZWF2ZSByb29tIG9uIHRoZSByaWdodCBzaWRlIG9mIHRoZSBjaGFtYmVyIGZvciB0aGUgRXh0cmFjdGlvbiBQb3J0XG4gICAgdGhpcy5yaW5nUmFkaXVzID0gTWF0aC5tYXgoODgsIE1hdGgubWluKGF2YWlsVyAqIDAuMzksIGF2YWlsSCAqIDAuNDUsIDIyNSkpO1xuICAgIHRoaXMucG9ydFJhZGl1cyA9IE1hdGgubWF4KDI4LCBNYXRoLm1pbih0aGlzLnJpbmdSYWRpdXMgKiAwLjI1LCA0OCkpO1xuXG4gICAgLy8gU2xpZ2h0IGxlZnQgc2hpZnQgc28gY2hhbWJlciArIHJpZ2h0IGV4dHJhY3Rpb24gcG9ydCBhcmUgb3B0aWNhbGx5IGNlbnRlcmVkIGJldHdlZW4gZG9ja3NcbiAgICB0aGlzLmN4ID0gdyAqIDAuNSAtIHRoaXMucG9ydFJhZGl1cyAqIDAuNTU7XG4gICAgdGhpcy5jeSA9IHRvcFNwYWNlICsgYXZhaWxIICogMC41O1xuXG4gICAgdGhpcy5jaGFtYmVyR2xvdy5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KS5zZXRSYWRpdXModGhpcy5yaW5nUmFkaXVzICogMC45Nik7XG5cbiAgICAvLyBQb3NpdGlvbiBFeHRyYWN0aW9uIFBvcnQgb24gdGhlIHJpZ2h0IHJpbSBvZiB0aGUgY29udGFpbm1lbnQgY2hhbWJlclxuICAgIHRoaXMucG9ydFggPSB0aGlzLmN4ICsgdGhpcy5yaW5nUmFkaXVzICsgdGhpcy5wb3J0UmFkaXVzICogMC44NTtcbiAgICB0aGlzLnBvcnRZID0gdGhpcy5jeTtcbiAgICAvLyBDbGFtcCBzbyBpdCBuZXZlciBvdmVybGFwcyB0aGUgcmlnaHQgSFVEIGRvY2tcbiAgICBjb25zdCBtYXhQb3J0WCA9IHcgLSBkb2NrVyAtIHRoaXMucG9ydFJhZGl1cyAtIDEwO1xuICAgIGlmICh0aGlzLnBvcnRYID4gbWF4UG9ydFgpIHtcbiAgICAgIGNvbnN0IHNoaWZ0ID0gdGhpcy5wb3J0WCAtIG1heFBvcnRYO1xuICAgICAgdGhpcy5wb3J0WCAtPSBzaGlmdDtcbiAgICAgIHRoaXMuY3ggLT0gc2hpZnQgKiAwLjQ1O1xuICAgICAgdGhpcy5jaGFtYmVyR2xvdy5zZXRQb3NpdGlvbih0aGlzLmN4LCB0aGlzLmN5KTtcbiAgICB9XG5cbiAgICBjb25zdCBwb3J0U2NhbGUgPSAodGhpcy5wb3J0UmFkaXVzICogMi4xNSkgLyAyNTY7XG4gICAgdGhpcy5leHRyYWN0UG9ydC5zZXRQb3NpdGlvbih0aGlzLnBvcnRYLCB0aGlzLnBvcnRZKS5zZXRTY2FsZShwb3J0U2NhbGUpO1xuICAgIHRoaXMuZXh0cmFjdFBvcnRMYWJlbFxuICAgICAgLnNldFBvc2l0aW9uKHRoaXMucG9ydFgsIHRoaXMucG9ydFkgKyB0aGlzLnBvcnRSYWRpdXMgKyAxMylcbiAgICAgIC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzExcHgnIDogJzEycHgnKTtcblxuICAgIGNvbnN0IHNob3dQb3J0ID0gdGhpcy5zY3JlZW4gIT09ICd0aXRsZSc7XG4gICAgdGhpcy5leHRyYWN0UG9ydC5zZXRWaXNpYmxlKHNob3dQb3J0KTtcbiAgICB0aGlzLmV4dHJhY3RQb3J0TGFiZWwuc2V0VmlzaWJsZShzaG93UG9ydCk7XG5cbiAgICAvLyBDb21wdXRlIDV4NCBncmlkIGNlbGwgcG9zaXRpb25zIGluc2NyaWJlZCBjb21mb3J0YWJseSBpbnNpZGUgdGhlIGNpcmN1bGFyIGNoYW1iZXJcbiAgICBjb25zdCBncmlkVyA9IHRoaXMucmluZ1JhZGl1cyAqIDEuNDQ7XG4gICAgY29uc3QgZ3JpZEggPSB0aGlzLnJpbmdSYWRpdXMgKiAxLjE1O1xuICAgIHRoaXMuY2VsbFNpemUgPSBNYXRoLm1pbihncmlkVyAvIEdSSURfQ09MUywgZ3JpZEggLyBHUklEX1JPV1MpO1xuXG4gICAgY29uc3Qgc3RhcnRYID0gdGhpcy5jeCAtICgoR1JJRF9DT0xTIC0gMSkgKiB0aGlzLmNlbGxTaXplKSAvIDI7XG4gICAgY29uc3Qgc3RhcnRZID0gdGhpcy5jeSAtICgoR1JJRF9ST1dTIC0gMSkgKiB0aGlzLmNlbGxTaXplKSAvIDI7XG5cbiAgICB0aGlzLnNsb3RQb3NpdGlvbnMgPSBbXTtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IEdSSURfUk9XUzsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjID0gMDsgYyA8IEdSSURfQ09MUzsgYysrKSB7XG4gICAgICAgIHRoaXMuc2xvdFBvc2l0aW9ucy5wdXNoKHtcbiAgICAgICAgICB4OiBzdGFydFggKyBjICogdGhpcy5jZWxsU2l6ZSxcbiAgICAgICAgICB5OiBzdGFydFkgKyByICogdGhpcy5jZWxsU2l6ZSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gUmVzY2FsZSB0d2VlemVyc1xuICAgIGNvbnN0IHR3U2NhbGUgPSBNYXRoLm1heCgwLjI0LCBNYXRoLm1pbigwLjQyLCAodGhpcy5jZWxsU2l6ZSAqIDEuMikgLyAyNTYpKTtcbiAgICB0aGlzLnR3ZWV6ZXJzLnNldFNjYWxlKHR3U2NhbGUpO1xuXG4gICAgLy8gUmVwb3NpdGlvbiBleGlzdGluZyBpb25zIHRvIHRoZWlyIHVwZGF0ZWQgc2xvdCBjb29yZGluYXRlc1xuICAgIGNvbnN0IGlvblNjYWxlID0gKHRoaXMuY2VsbFNpemUgKiAwLjg2KSAvIDI1NjtcbiAgICBjb25zdCBsYWJlbFNpemUgPSBNYXRoLm1heCgxMiwgTWF0aC5yb3VuZCh0aGlzLmNlbGxTaXplICogMC4zKSk7XG4gICAgZm9yIChjb25zdCBpb24gb2YgdGhpcy5pb25zKSB7XG4gICAgICBjb25zdCBwb3MgPSB0aGlzLnNsb3RQb3NpdGlvbnNbaW9uLnNsb3RJbmRleF07XG4gICAgICBpZiAocG9zKSB7XG4gICAgICAgIGlvbi5iYXNlWCA9IHBvcy54O1xuICAgICAgICBpb24uYmFzZVkgPSBwb3MueTtcbiAgICAgICAgaWYgKCFpb24uZHJhZ2dpbmcgJiYgIWlvbi5idXN5KSB7XG4gICAgICAgICAgaW9uLmNvbnRhaW5lci5zZXRQb3NpdGlvbihwb3MueCwgcG9zLnkpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICBpb24uc3ByaXRlLnNldFNjYWxlKGlvblNjYWxlKTtcbiAgICAgIGlvbi5yaW5nLnNldFJhZGl1cyh0aGlzLmNlbGxTaXplICogMC40NSk7XG4gICAgICBpb24ubGFiZWwuc2V0Rm9udFNpemUoYCR7bGFiZWxTaXplfXB4YCk7XG4gICAgfVxuXG4gICAgLy8gUmVzY2FsZSBhbWJpZW50IG9yYnNcbiAgICBjb25zdCBhbWJTY2FsZSA9ICh0aGlzLnJpbmdSYWRpdXMgKiAwLjI0KSAvIDI1NjtcbiAgICBmb3IgKGNvbnN0IG9yYiBvZiB0aGlzLmFtYmllbnRPcmJzKSB7XG4gICAgICBvcmIuc3ByaXRlLnNldFNjYWxlKGFtYlNjYWxlKTtcbiAgICB9XG5cbiAgICB0aGlzLmRyYXdHcmlkU29ja2V0cygpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3R3JpZFNvY2tldHMoKTogdm9pZCB7XG4gICAgdGhpcy5ncmlkR2Z4LmNsZWFyKCk7XG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSByZXR1cm47XG5cbiAgICBjb25zdCByID0gdGhpcy5jZWxsU2l6ZSAqIDAuMzg7XG4gICAgZm9yIChjb25zdCBwb3Mgb2YgdGhpcy5zbG90UG9zaXRpb25zKSB7XG4gICAgICB0aGlzLmdyaWRHZnguZmlsbFN0eWxlKDB4MDkxNjI4LCAwLjUyKTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5maWxsQ2lyY2xlKHBvcy54LCBwb3MueSwgcik7XG4gICAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEuNSwgMHgzYjc4YTgsIDAuMjgpO1xuICAgICAgdGhpcy5ncmlkR2Z4LnN0cm9rZUNpcmNsZShwb3MueCwgcG9zLnksIHIpO1xuICAgIH1cbiAgfVxuXG4gIC8vID09PT09IFB1YmxpYyBHYW1lcGxheSBBUEkgPT09PT1cblxuICBwdWJsaWMgZ2V0Q3VycmVudExldmVsKCk6IExldmVsQ29uZmlnIHtcbiAgICByZXR1cm4gTEVWRUxTW01hdGgubWF4KDAsIE1hdGgubWluKHRoaXMubGV2ZWxJbmRleCwgTEVWRUxTLmxlbmd0aCAtIDEpKV07XG4gIH1cblxuICBwdWJsaWMgZ2V0U2NyZWVuKCk6IEdhbWVTY3JlZW4ge1xuICAgIHJldHVybiB0aGlzLnNjcmVlbjtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydFNoaWZ0KHN0YXJ0SWR4ID0gMCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oc3RhcnRJZHgsIExFVkVMUy5sZW5ndGggLSAxKSk7XG4gICAgaWYgKHN0YXJ0SWR4ID09PSAwKSB7XG4gICAgICB0aGlzLnNjb3JlID0gMDtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIHRoaXMuYXR0ZW1wdHMgPSAwO1xuICAgICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIH1cbiAgICB0aGlzLnNldEFtYmllbnRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXgpO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMubGV2ZWxJbmRleCA9IE1hdGgubWF4KDAsIE1hdGgubWluKGlkeCwgTEVWRUxTLmxlbmd0aCAtIDEpKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLm1vZGUgPSAncGFpcic7XG4gICAgdGhpcy5wcmVkaWN0ZWRVbml0cyA9IDA7XG4gICAgdGhpcy5leHRyYWN0ZWRQb3MgPSAwO1xuICAgIHRoaXMuZXh0cmFjdGVkTmVnID0gMDtcbiAgICB0aGlzLnplcm9QYWlyc1NwYXduZWQgPSAwO1xuICAgIHRoaXMucGFpcnNBbm5paGlsYXRlZCA9IDA7XG4gICAgdGhpcy5zZWxlY3RlZElvbklkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnZWRJb24gPSBudWxsO1xuICAgIHRoaXMuc3RhYmlsaXplTG9ja1RpbWVyID0gMDtcblxuICAgIHRoaXMuY2xlYXJJb25zKCk7XG4gICAgdGhpcy5leHRyYWN0UG9ydC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMuZXh0cmFjdFBvcnRMYWJlbC5zZXRWaXNpYmxlKHRydWUpO1xuICAgIHRoaXMuZHJhd0dyaWRTb2NrZXRzKCk7XG5cbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIGNvbnN0IGNvdW50ID0gTWF0aC5hYnMobHZsLnN0YXJ0VW5pdHMpO1xuICAgIGNvbnN0IHNpZ246IDEgfCAtMSA9IGx2bC5zdGFydFVuaXRzID49IDAgPyAxIDogLTE7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICB0aGlzLmNyZWF0ZUlvbihzaWduLCB0cnVlKTtcbiAgICB9XG5cbiAgICB0aGlzLmJ1cy5lbWl0KCdsZXZlbC1sb2FkZWQnLCBsdmwsIHRoaXMubGV2ZWxJbmRleCk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdHVzJywgbHZsLnByb21wdCwgJ2luZm8nKTtcbiAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldExldmVsKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXgpO1xuICB9XG5cbiAgcHVibGljIG5leHRMZXZlbCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdjbGljaycpO1xuICAgIGlmICh0aGlzLmxldmVsSW5kZXggKyAxIDwgTEVWRUxTLmxlbmd0aCkge1xuICAgICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4ICsgMSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc2NyZWVuID0gJ3ZpY3RvcnknO1xuICAgICAgdGhpcy5zZXRBbWJpZW50VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMuY2xlYXJJb25zKCk7XG4gICAgICB0aGlzLmRyYXdHcmlkU29ja2V0cygpO1xuICAgICAgdGhpcy5leHRyYWN0UG9ydC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuZXh0cmFjdFBvcnRMYWJlbC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICAgICAgdGhpcy5idXMuZW1pdCgndmljdG9yeScsIHRoaXMuZ2V0VGVsZW1ldHJ5KCkpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBzZXRNb2RlKG1vZGU6IEludGVyYWN0aW9uTW9kZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5tb2RlID0gbW9kZTtcbiAgICB0aGlzLnNlbGVjdGVkSW9uSWQgPSBudWxsO1xuICAgIHRoaXMudXBkYXRlU2VsZWN0aW9uUmluZ3MoKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdjbGljaycpO1xuICAgIGlmIChtb2RlID09PSAnZXh0cmFjdCcpIHtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXR1cycsICdFeHRyYWN0IE1vZGUgT046IFRhcCBhbnkgaW9uIHRvIHB1bGwgaXQgb3V0IHdpdGggbWFnbmV0aWMgdHdlZXplcnMuJywgJ2luZm8nKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5idXMuZW1pdCgnc3RhdHVzJywgJ1BhaXIgTW9kZSBPTjogRHJhZyBvciB0YXAgb3Bwb3NpdGUgKCspLyhcdTIyMTIpIGlvbnMgdG8gYW5uaWhpbGF0ZSB6ZXJvLXBhaXJzLicsICdpbmZvJyk7XG4gICAgfVxuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuICB9XG5cbiAgcHVibGljIHRvZ2dsZUV4dHJhY3RNb2RlKCk6IHZvaWQge1xuICAgIHRoaXMuc2V0TW9kZSh0aGlzLm1vZGUgPT09ICdleHRyYWN0JyA/ICdwYWlyJyA6ICdleHRyYWN0Jyk7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0UHJlZGljdGlvbihkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcbiAgICB0aGlzLnByZWRpY3RlZFVuaXRzID0gTWF0aC5tYXgoLTE2LCBNYXRoLm1pbigxNiwgdGhpcy5wcmVkaWN0ZWRVbml0cyArIGRlbHRhKSk7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snLCBkZWx0YSA+IDAgPyAxLjA4IDogMC45Mik7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwdWJsaWMgc2V0UHJlZGljdGlvbih1bml0czogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5wcmVkaWN0ZWRVbml0cyA9IE1hdGgubWF4KC0xNiwgTWF0aC5taW4oMTYsIE1hdGgucm91bmQodW5pdHMpKSk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gIH1cblxuICBwdWJsaWMgYWRkSW9uKHNpZ246IDEgfCAtMSk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm4gZmFsc2U7XG4gICAgaWYgKHRoaXMuZmluZEZyZWVTbG90KCkgPT09IC0xKSB7XG4gICAgICB0aGlzLnRyaWdnZXJXYXJuaW5nKCdDaGFtYmVyIGZ1bGwhIEFubmloaWxhdGUgemVyby1wYWlycyBvciBleHRyYWN0IGlvbnMgZmlyc3QuJyk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMuY3JlYXRlSW9uKHNpZ24sIGZhbHNlKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KHNpZ24gPiAwID8gJ3BsYWNlX3BvcycgOiAncGxhY2VfbmVnJyk7XG4gICAgdGhpcy5yaW5nUHVsc2UgPSAwLjU7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgc3Bhd25aZXJvUGFpcigpOiBib29sZWFuIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IGZyZWVTbG90cyA9IHRoaXMuZ2V0RnJlZVNsb3RzKCk7XG4gICAgaWYgKGZyZWVTbG90cy5sZW5ndGggPCAyKSB7XG4gICAgICB0aGlzLnRyaWdnZXJXYXJuaW5nKCdOZWVkIDIgb3BlbiBjaGFtYmVyIHNsb3RzIHRvIHNwYXduIGEgWmVyby1QYWlyIScpO1xuICAgICAgcmV0dXJuIGZhbHNlO1xuICAgIH1cbiAgICAvLyBQcmVmZXIgdHdvIGFkamFjZW50IGhvcml6b250YWwgc2xvdHMgaWYgYXZhaWxhYmxlXG4gICAgbGV0IHNBID0gZnJlZVNsb3RzWzBdO1xuICAgIGxldCBzQiA9IGZyZWVTbG90c1sxXTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGZyZWVTbG90cy5sZW5ndGggLSAxOyBpKyspIHtcbiAgICAgIGNvbnN0IGEgPSBmcmVlU2xvdHNbaV07XG4gICAgICBjb25zdCBiID0gZnJlZVNsb3RzW2kgKyAxXTtcbiAgICAgIGlmIChiID09PSBhICsgMSAmJiBNYXRoLmZsb29yKGEgLyBHUklEX0NPTFMpID09PSBNYXRoLmZsb29yKGIgLyBHUklEX0NPTFMpKSB7XG4gICAgICAgIHNBID0gYTtcbiAgICAgICAgc0IgPSBiO1xuICAgICAgICBicmVhaztcbiAgICAgIH1cbiAgICB9XG5cbiAgICBjb25zdCBwb3NJb24gPSB0aGlzLmNyZWF0ZUlvbigxLCBmYWxzZSwgc0EpO1xuICAgIGNvbnN0IG5lZ0lvbiA9IHRoaXMuY3JlYXRlSW9uKC0xLCBmYWxzZSwgc0IpO1xuICAgIHRoaXMuemVyb1BhaXJzU3Bhd25lZCsrO1xuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ3plcm9fcGFpcicpO1xuICAgIHRoaXMucmluZ1B1bHNlID0gMC42NTtcblxuICAgIC8vIEJyaWVmIG5ldXRyYWwgdGV0aGVyIGZsYXNoIGJldHdlZW4gdGhlIHNwYXduZWQgcGFpclxuICAgIGlmIChwb3NJb24gJiYgbmVnSW9uKSB7XG4gICAgICBjb25zdCBsaW5lID0gdGhpcy5hZGRcbiAgICAgICAgLmxpbmUoMCwgMCwgcG9zSW9uLmJhc2VYLCBwb3NJb24uYmFzZVksIG5lZ0lvbi5iYXNlWCwgbmVnSW9uLmJhc2VZLCAweGQwYjNmZiwgMC44NSlcbiAgICAgICAgLnNldE9yaWdpbigwKVxuICAgICAgICAuc2V0TGluZVdpZHRoKDMpXG4gICAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBsaW5lLFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb246IDUyMCxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gbGluZS5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMuYnVzLmVtaXQoXG4gICAgICAnc3RhdHVzJyxcbiAgICAgIGBaZXJvLVBhaXIgKFx1MDBCMSR7Zm9ybWF0VW5pdHMoMSwgbHZsLnVuaXQsIGZhbHNlKX0pIGFkZGVkISBOZXQgY2hhcmdlIHVuY2hhbmdlZCBcdTIwMTQgcmVhZHkgdG8gZXh0cmFjdCBvciBjYW5jZWwuYCxcbiAgICAgICdpbmZvJ1xuICAgICk7XG4gICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgcmV0dXJuIHRydWU7XG4gIH1cblxuICBwdWJsaWMgYW5uaWhpbGF0ZUFsbFBhaXJzKCk6IG51bWJlciB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiAwO1xuICAgIGNvbnN0IHBvc0lvbnMgPSB0aGlzLmlvbnMuZmlsdGVyKChpKSA9PiBpLnNpZ24gPT09IDEgJiYgIWkuYnVzeSk7XG4gICAgY29uc3QgbmVnSW9ucyA9IHRoaXMuaW9ucy5maWx0ZXIoKGkpID0+IGkuc2lnbiA9PT0gLTEgJiYgIWkuYnVzeSk7XG4gICAgY29uc3QgcGFpckNvdW50ID0gTWF0aC5taW4ocG9zSW9ucy5sZW5ndGgsIG5lZ0lvbnMubGVuZ3RoKTtcbiAgICBpZiAocGFpckNvdW50ID09PSAwKSB7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0dXMnLCAnTm8gb3Bwb3NpdGUgKCspLyhcdTIyMTIpIHplcm8tcGFpcnMgYXZhaWxhYmxlIHRvIGFubmloaWxhdGUuJywgJ2luZm8nKTtcbiAgICAgIHJldHVybiAwO1xuICAgIH1cblxuICAgIGZvciAobGV0IGsgPSAwOyBrIDwgcGFpckNvdW50OyBrKyspIHtcbiAgICAgIGNvbnN0IGEgPSBwb3NJb25zW2tdO1xuICAgICAgY29uc3QgYiA9IG5lZ0lvbnNba107XG4gICAgICBhLmJ1c3kgPSB0cnVlO1xuICAgICAgYi5idXN5ID0gdHJ1ZTtcbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbChrICogMTEwLCAoKSA9PiB7XG4gICAgICAgIHRoaXMucGVyZm9ybUFubmloaWxhdGlvbihhLCBiKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgICByZXR1cm4gcGFpckNvdW50O1xuICB9XG5cbiAgcHVibGljIGF0dGVtcHRTdGFiaWxpemUoKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybiBmYWxzZTtcbiAgICB0aGlzLmF0dGVtcHRzKys7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCBhY3RpdmVJb25zID0gdGhpcy5pb25zLmZpbHRlcigoaSkgPT4gIWkuYnVzeSk7XG4gICAgY29uc3QgcG9zQ291bnQgPSBhY3RpdmVJb25zLmZpbHRlcigoaSkgPT4gaS5zaWduID09PSAxKS5sZW5ndGg7XG4gICAgY29uc3QgbmVnQ291bnQgPSBhY3RpdmVJb25zLmZpbHRlcigoaSkgPT4gaS5zaWduID09PSAtMSkubGVuZ3RoO1xuICAgIGNvbnN0IG5ldFVuaXRzID0gcG9zQ291bnQgLSBuZWdDb3VudDtcblxuICAgIC8vIDEuIENoZWNrIHBoeXNpY2FsIGNoYW1iZXIgY2hhcmdlIGZpcnN0XG4gICAgaWYgKG5ldFVuaXRzICE9PSBsdmwudGFyZ2V0VW5pdHMpIHtcbiAgICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICAgIGNvbnN0IGN1clN0ciA9IGZvcm1hdFVuaXRzKG5ldFVuaXRzLCBsdmwudW5pdCwgdHJ1ZSk7XG4gICAgICBpZiAobHZsLm9wID09PSAnc3ViJyAmJiBsdmwub3BlcmFuZFVuaXRzIDwgMCAmJiB0aGlzLmV4dHJhY3RlZE5lZyA8IE1hdGguYWJzKGx2bC5vcGVyYW5kVW5pdHMpKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlcldhcm5pbmcoXG4gICAgICAgICAgYENvbnRhaW5tZW50IHVuc3RhYmxlIChjaGFtYmVyIGlzICR7Y3VyU3RyfSkuIFRvIHN1YnRyYWN0ICR7Zm9ybWF0VW5pdHMobHZsLm9wZXJhbmRVbml0cywgbHZsLnVuaXQsIGZhbHNlKX0sIHNwYXduIFplcm8tUGFpcnMgKFx1MDBCMSkgYW5kIGV4dHJhY3QgJHtNYXRoLmFicyhsdmwub3BlcmFuZFVuaXRzKX0gbmVnYXRpdmUgaW9ucyFgXG4gICAgICAgICk7XG4gICAgICB9IGVsc2UgaWYgKGx2bC5vcCA9PT0gJ3N1YicgJiYgbHZsLm9wZXJhbmRVbml0cyA+IDAgJiYgdGhpcy5leHRyYWN0ZWRQb3MgPCBsdmwub3BlcmFuZFVuaXRzKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlcldhcm5pbmcoXG4gICAgICAgICAgYENvbnRhaW5tZW50IHVuc3RhYmxlIChjaGFtYmVyIGlzICR7Y3VyU3RyfSkuIFNwYXduIFplcm8tUGFpcnMgKFx1MDBCMSkgYW5kIGV4dHJhY3QgJHtsdmwub3BlcmFuZFVuaXRzfSBwb3NpdGl2ZSBpb25zIWBcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHJpZ2dlcldhcm5pbmcoXG4gICAgICAgICAgYENvbnRhaW5tZW50IHVuc3RhYmxlISBDaGFtYmVyIGNoYXJnZSBpcyAke2N1clN0cn0sIHdoaWNoIGRvZXNuJ3QgbWF0Y2ggJHtsdmwuZXhwcmVzc2lvbn0uYFxuICAgICAgICApO1xuICAgICAgfVxuICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgICByZXR1cm4gZmFsc2U7XG4gICAgfVxuXG4gICAgLy8gMi4gQ2hlY2sgbmV0LWNoYXJnZSBwcmVkaWN0aW9uXG4gICAgaWYgKHRoaXMucHJlZGljdGVkVW5pdHMgIT09IGx2bC50YXJnZXRVbml0cykge1xuICAgICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgICAgdGhpcy50cmlnZ2VyV2FybmluZyhcbiAgICAgICAgYENoYW1iZXIgaW9ucyBhcmUgYmFsYW5jZWQsIGJ1dCB5b3VyIHByZWRpY3RlZCBOZXQgQ2hhcmdlICgke2Zvcm1hdFVuaXRzKHRoaXMucHJlZGljdGVkVW5pdHMsIGx2bC51bml0LCB0cnVlKX0pIGlzIG9mZiEgQ291bnQgdGhlIHJlbWFpbmluZyBpb25zLmBcbiAgICAgICk7XG4gICAgICB0aGlzLmVtaXRUZWxlbWV0cnkoKTtcbiAgICAgIHJldHVybiBmYWxzZTtcbiAgICB9XG5cbiAgICAvLyAzLiBTdWNjZXNzISBBdXRvLWFubmloaWxhdGUgYW55IGxlZnRvdmVyIHplcm8tcGFpcnMgY2xlYW5seSwgdGhlbiBsb2NrIGluIHJpbmdcbiAgICBjb25zdCBsZWZ0b3ZlclBhaXJzID0gTWF0aC5taW4ocG9zQ291bnQsIG5lZ0NvdW50KTtcbiAgICBpZiAobGVmdG92ZXJQYWlycyA+IDApIHtcbiAgICAgIHRoaXMuYW5uaWhpbGF0ZUFsbFBhaXJzKCk7XG4gICAgfVxuXG4gICAgdGhpcy5jb3JyZWN0Q291bnQrKztcbiAgICB0aGlzLnN0cmVhaysrO1xuICAgIGNvbnN0IGJvbnVzID0gMTAwICsgTWF0aC5taW4odGhpcy5zdHJlYWsgKiAyMCwgMTAwKTtcbiAgICB0aGlzLnNjb3JlICs9IGJvbnVzO1xuICAgIHRoaXMuc2NyZWVuID0gJ2xldmVsX2NvbXBsZXRlJztcbiAgICB0aGlzLnN0YWJpbGl6ZUxvY2tUaW1lciA9IDEuNDtcbiAgICB0aGlzLnJpbmdTdGF0ZUNvbG9yID0gMHgyZWYyYTQ7XG4gICAgdGhpcy5yaW5nUHVsc2UgPSAxLjA7XG5cbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdzdGFiaWxpemUnKTtcbiAgICB0aGlzLnNwYXduQnVyc3QodGhpcy5jeCwgdGhpcy5jeSwgMHgyZWYyYTQsIDI0KTtcbiAgICB0aGlzLmJ1cy5lbWl0KFxuICAgICAgJ3N0YXR1cycsXG4gICAgICBgQ29udGFpbm1lbnQgbG9ja2VkISAke2x2bC5leHByZXNzaW9ufSA9ICR7Zm9ybWF0VW5pdHMobHZsLnRhcmdldFVuaXRzLCBsdmwudW5pdCwgdHJ1ZSl9YCxcbiAgICAgICdvaydcbiAgICApO1xuICAgIHRoaXMuZW1pdFRlbGVtZXRyeSgpO1xuXG4gICAgY29uc3QgZGVsYXlNcyA9IGxlZnRvdmVyUGFpcnMgPiAwID8gTWF0aC5taW4oNTUwLCBsZWZ0b3ZlclBhaXJzICogMTIwICsgMjAwKSA6IDQ1MDtcbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoZGVsYXlNcywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAnbGV2ZWxfY29tcGxldGUnKSB7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ2xldmVsLWNvbXBsZXRlJywgbHZsLCB0aGlzLmdldFRlbGVtZXRyeSgpKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIGdldFRlbGVtZXRyeSgpOiBSZWFjdG9yVGVsZW1ldHJ5IHtcbiAgICBjb25zdCBhY3RpdmUgPSB0aGlzLmlvbnMuZmlsdGVyKChpKSA9PiAhaS5idXN5KTtcbiAgICBjb25zdCBwb3NDb3VudCA9IGFjdGl2ZS5maWx0ZXIoKGkpID0+IGkuc2lnbiA9PT0gMSkubGVuZ3RoO1xuICAgIGNvbnN0IG5lZ0NvdW50ID0gYWN0aXZlLmZpbHRlcigoaSkgPT4gaS5zaWduID09PSAtMSkubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgbGV2ZWxJbmRleDogdGhpcy5sZXZlbEluZGV4LFxuICAgICAgbGV2ZWxDb3VudDogTEVWRUxTLmxlbmd0aCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzLFxuICAgICAgY29ycmVjdENvdW50OiB0aGlzLmNvcnJlY3RDb3VudCxcbiAgICAgIHBvc0NvdW50LFxuICAgICAgbmVnQ291bnQsXG4gICAgICBuZXRVbml0czogcG9zQ291bnQgLSBuZWdDb3VudCxcbiAgICAgIHByZWRpY3RlZFVuaXRzOiB0aGlzLnByZWRpY3RlZFVuaXRzLFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgZXh0cmFjdGVkUG9zOiB0aGlzLmV4dHJhY3RlZFBvcyxcbiAgICAgIGV4dHJhY3RlZE5lZzogdGhpcy5leHRyYWN0ZWROZWcsXG4gICAgICB6ZXJvUGFpcnNTcGF3bmVkOiB0aGlzLnplcm9QYWlyc1NwYXduZWQsXG4gICAgICBwYWlyc0FubmloaWxhdGVkOiB0aGlzLnBhaXJzQW5uaWhpbGF0ZWQsXG4gICAgfTtcbiAgfVxuXG4gIHB1YmxpYyBnZXRQbGF5ZXJTbmFwc2hvdCgpOiB7IHg6IG51bWJlcjsgeTogbnVtYmVyOyBtb2RlOiBJbnRlcmFjdGlvbk1vZGUgfSB7XG4gICAgcmV0dXJuIHsgeDogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJYKSwgeTogTWF0aC5yb3VuZCh0aGlzLnBvaW50ZXJZKSwgbW9kZTogdGhpcy5tb2RlIH07XG4gIH1cblxuICBwdWJsaWMgc2ltU3RlcChzZWNvbmRzOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgY29uc3QgZHQgPSAoc2Vjb25kcyAqIDEwMDApIC8gc3RlcHM7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICB0aGlzLnVwZGF0ZSh0aGlzLnNpbVRpbWUgKiAxMDAwLCBkdCk7XG4gICAgfVxuICB9XG5cbiAgLy8gPT09PT0gSW50ZXJuYWwgSW9uIExvZ2ljID09PT09XG5cbiAgcHJpdmF0ZSBnZXRGcmVlU2xvdHMoKTogbnVtYmVyW10ge1xuICAgIGNvbnN0IHVzZWQgPSBuZXcgU2V0KHRoaXMuaW9ucy5tYXAoKGkpID0+IGkuc2xvdEluZGV4KSk7XG4gICAgLy8gUHJlZmVyIGNlbnRlci1vdXR3YXJkIHNsb3Qgb3JkZXIgc28gaW9ucyBsb29rIGJhbGFuY2VkIGluIHRoZSBjaXJjdWxhciBjaGFtYmVyXG4gICAgY29uc3QgcHJlZmVycmVkT3JkZXIgPSBbNywgMTIsIDYsIDgsIDExLCAxMywgMiwgMTcsIDUsIDksIDEwLCAxNCwgMSwgMywgMTYsIDE4LCAwLCA0LCAxNSwgMTldO1xuICAgIGNvbnN0IHJlc3VsdDogbnVtYmVyW10gPSBbXTtcbiAgICBmb3IgKGNvbnN0IHMgb2YgcHJlZmVycmVkT3JkZXIpIHtcbiAgICAgIGlmICghdXNlZC5oYXMocykgJiYgcyA8IE1BWF9TTE9UUykgcmVzdWx0LnB1c2gocyk7XG4gICAgfVxuICAgIHJldHVybiByZXN1bHQ7XG4gIH1cblxuICBwcml2YXRlIGZpbmRGcmVlU2xvdCgpOiBudW1iZXIge1xuICAgIGNvbnN0IGZyZWUgPSB0aGlzLmdldEZyZWVTbG90cygpO1xuICAgIHJldHVybiBmcmVlLmxlbmd0aCA+IDAgPyBmcmVlWzBdIDogLTE7XG4gIH1cblxuICBwcml2YXRlIGNyZWF0ZUlvbihzaWduOiAxIHwgLTEsIGluc3RhbnQ6IGJvb2xlYW4sIGZvcmNlZFNsb3Q/OiBudW1iZXIpOiBJb25Ob2RlIHwgbnVsbCB7XG4gICAgY29uc3Qgc2xvdEluZGV4ID0gZm9yY2VkU2xvdCAhPT0gdW5kZWZpbmVkID8gZm9yY2VkU2xvdCA6IHRoaXMuZmluZEZyZWVTbG90KCk7XG4gICAgaWYgKHNsb3RJbmRleCA8IDAgfHwgIXRoaXMuc2xvdFBvc2l0aW9uc1tzbG90SW5kZXhdKSByZXR1cm4gbnVsbDtcblxuICAgIGNvbnN0IHBvcyA9IHRoaXMuc2xvdFBvc2l0aW9uc1tzbG90SW5kZXhdO1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgY29uc3QgaW9uU2NhbGUgPSAodGhpcy5jZWxsU2l6ZSAqIDAuODYpIC8gMjU2O1xuICAgIGNvbnN0IGxhYmVsU2l6ZSA9IE1hdGgubWF4KDEyLCBNYXRoLnJvdW5kKHRoaXMuY2VsbFNpemUgKiAwLjMpKTtcblxuICAgIGNvbnN0IGNvbnRhaW5lciA9IHRoaXMuYWRkLmNvbnRhaW5lcihwb3MueCwgcG9zLnkpLnNldERlcHRoKDEwKTtcbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGRcbiAgICAgIC5jaXJjbGUoMCwgMCwgdGhpcy5jZWxsU2l6ZSAqIDAuNDUsIDB4ZmZmZmZmLCAwKVxuICAgICAgLnNldFN0cm9rZVN0eWxlKDMsIHNpZ24gPiAwID8gMHhmZmQyN2EgOiAweDdlZjNmZiwgMCk7XG4gICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5pbWFnZSgwLCAwLCBzaWduID4gMCA/ICdpb25fcG9zaXRpdmUnIDogJ2lvbl9uZWdhdGl2ZScpXG4gICAgICAuc2V0U2NhbGUoaW9uU2NhbGUpO1xuICAgIGNvbnN0IGxhYmVsID0gdGhpcy5hZGRcbiAgICAgIC50ZXh0KDAsIDAsIGZvcm1hdENoaXBUZXh0KHNpZ24sIGx2bC51bml0KSwge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogYCR7bGFiZWxTaXplfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZmZmZicsXG4gICAgICAgIHN0cm9rZTogJyMwNjBkMTgnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDUsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUpO1xuXG4gICAgY29udGFpbmVyLmFkZChbcmluZywgc3ByaXRlLCBsYWJlbF0pO1xuICAgIGNvbnN0IGhpdFIgPSBNYXRoLm1heCgyNCwgdGhpcy5jZWxsU2l6ZSAqIDAuNDgpO1xuICAgIGNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZShuZXcgUGhhc2VyLkdlb20uQ2lyY2xlKDAsIDAsIGhpdFIpLCBQaGFzZXIuR2VvbS5DaXJjbGUuQ29udGFpbnMpO1xuXG4gICAgY29uc3QgaW9uOiBJb25Ob2RlID0ge1xuICAgICAgaWQ6IHRoaXMubmV4dElvbklkKyssXG4gICAgICBzaWduLFxuICAgICAgc2xvdEluZGV4LFxuICAgICAgY29udGFpbmVyLFxuICAgICAgc3ByaXRlLFxuICAgICAgbGFiZWwsXG4gICAgICByaW5nLFxuICAgICAgYmFzZVg6IHBvcy54LFxuICAgICAgYmFzZVk6IHBvcy55LFxuICAgICAgYm9iUGhhc2U6IE1hdGgucmFuZG9tKCkgKiBNYXRoLlBJICogMixcbiAgICAgIGRyYWdnaW5nOiBmYWxzZSxcbiAgICAgIGJ1c3k6IGZhbHNlLFxuICAgIH07XG5cbiAgICBjb250YWluZXIub24oJ3BvaW50ZXJkb3duJywgKHA6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCBpb24uYnVzeSkgcmV0dXJuO1xuICAgICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcblxuICAgICAgLy8gSW4gRXh0cmFjdCBNb2RlLCBpbW1lZGlhdGUgdGFwIGV4dHJhY3RzIHRoZSBpb24gY2xlYW5seVxuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2V4dHJhY3QnKSB7XG4gICAgICAgIHRoaXMuZXh0cmFjdElvbihpb24pO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGlmIGFuIG9wcG9zaXRlIGlvbiB3YXMgYWxyZWFkeSBzZWxlY3RlZCBmb3IgY2xpY2stdG8tYW5uaWhpbGF0ZVxuICAgICAgaWYgKHRoaXMuc2VsZWN0ZWRJb25JZCAhPT0gbnVsbCAmJiB0aGlzLnNlbGVjdGVkSW9uSWQgIT09IGlvbi5pZCkge1xuICAgICAgICBjb25zdCBvdGhlciA9IHRoaXMuaW9ucy5maW5kKCh4KSA9PiB4LmlkID09PSB0aGlzLnNlbGVjdGVkSW9uSWQgJiYgIXguYnVzeSk7XG4gICAgICAgIGlmIChvdGhlciAmJiBvdGhlci5zaWduICE9PSBpb24uc2lnbikge1xuICAgICAgICAgIHRoaXMuc2VsZWN0ZWRJb25JZCA9IG51bGw7XG4gICAgICAgICAgdGhpcy51cGRhdGVTZWxlY3Rpb25SaW5ncygpO1xuICAgICAgICAgIHRoaXMucGVyZm9ybUFubmloaWxhdGlvbihvdGhlciwgaW9uKTtcbiAgICAgICAgICByZXR1cm47XG4gICAgICAgIH1cbiAgICAgIH1cblxuICAgICAgLy8gQmVnaW4gZHJhZyAvIHNlbGVjdFxuICAgICAgdGhpcy5kcmFnZ2VkSW9uID0gaW9uO1xuICAgICAgaW9uLmRyYWdnaW5nID0gdHJ1ZTtcbiAgICAgIGlvbi5jb250YWluZXIuc2V0RGVwdGgoMjApO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHsgdGFyZ2V0czogaW9uLmNvbnRhaW5lciwgc2NhbGU6IDEuMTIsIGR1cmF0aW9uOiA5MCB9KTtcbiAgICAgIHRoaXMucG9pbnRlclggPSBwLng7XG4gICAgICB0aGlzLnBvaW50ZXJZID0gcC55O1xuICAgIH0pO1xuXG4gICAgY29udGFpbmVyLm9uKCdwb2ludGVyb3ZlcicsICgpID0+IHtcbiAgICAgIGlmICghaW9uLmRyYWdnaW5nICYmICFpb24uYnVzeSAmJiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSB7XG4gICAgICAgIGlvbi5yaW5nLnNldFN0cm9rZVN0eWxlKDIuNSwgdGhpcy5tb2RlID09PSAnZXh0cmFjdCcgPyAweGZmNWE3MiA6IDB4ZmZmZmZmLCAwLjc1KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIGNvbnRhaW5lci5vbigncG9pbnRlcm91dCcsICgpID0+IHtcbiAgICAgIGlmICghaW9uLmRyYWdnaW5nICYmICFpb24uYnVzeSkge1xuICAgICAgICB0aGlzLnVwZGF0ZVNlbGVjdGlvblJpbmdzKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmlvbnMucHVzaChpb24pO1xuXG4gICAgaWYgKCFpbnN0YW50KSB7XG4gICAgICBjb250YWluZXIuc2V0U2NhbGUoMC4yNSk7XG4gICAgICBjb250YWluZXIuc2V0QWxwaGEoMC40KTtcbiAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgIHRhcmdldHM6IGNvbnRhaW5lcixcbiAgICAgICAgc2NhbGU6IDEsXG4gICAgICAgIGFscGhhOiAxLFxuICAgICAgICBkdXJhdGlvbjogMjEwLFxuICAgICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHJldHVybiBpb247XG4gIH1cblxuICBwcml2YXRlIGZpbmlzaERyYWcoaW9uOiBJb25Ob2RlKTogdm9pZCB7XG4gICAgdGhpcy5kcmFnZ2VkSW9uID0gbnVsbDtcbiAgICBpb24uZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICBpb24uY29udGFpbmVyLnNldERlcHRoKDEwKTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoeyB0YXJnZXRzOiBpb24uY29udGFpbmVyLCBzY2FsZTogMSwgZHVyYXRpb246IDExMCB9KTtcblxuICAgIGlmIChpb24uYnVzeSkgcmV0dXJuO1xuXG4gICAgY29uc3QgZHhQb3J0ID0gaW9uLmNvbnRhaW5lci54IC0gdGhpcy5wb3J0WDtcbiAgICBjb25zdCBkeVBvcnQgPSBpb24uY29udGFpbmVyLnkgLSB0aGlzLnBvcnRZO1xuICAgIGNvbnN0IGRpc3RQb3J0ID0gTWF0aC5oeXBvdChkeFBvcnQsIGR5UG9ydCk7XG4gICAgaWYgKGRpc3RQb3J0IDwgdGhpcy5wb3J0UmFkaXVzICogMS42NSkge1xuICAgICAgdGhpcy5leHRyYWN0SW9uKGlvbik7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gQ2hlY2sgcHJveGltaXR5IHRvIGFuIG9wcG9zaXRlIGlvbiBmb3IgZHJhZy10by1hbm5paGlsYXRlXG4gICAgbGV0IGNsb3Nlc3RPcHA6IElvbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgY2xvc2VzdERpc3QgPSB0aGlzLmNlbGxTaXplICogMC45MjtcbiAgICBmb3IgKGNvbnN0IG90aGVyIG9mIHRoaXMuaW9ucykge1xuICAgICAgaWYgKG90aGVyLmlkID09PSBpb24uaWQgfHwgb3RoZXIuYnVzeSB8fCBvdGhlci5zaWduID09PSBpb24uc2lnbikgY29udGludWU7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChpb24uY29udGFpbmVyLnggLSBvdGhlci5jb250YWluZXIueCwgaW9uLmNvbnRhaW5lci55IC0gb3RoZXIuY29udGFpbmVyLnkpO1xuICAgICAgaWYgKGQgPCBjbG9zZXN0RGlzdCkge1xuICAgICAgICBjbG9zZXN0RGlzdCA9IGQ7XG4gICAgICAgIGNsb3Nlc3RPcHAgPSBvdGhlcjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2xvc2VzdE9wcCkge1xuICAgICAgdGhpcy5zZWxlY3RlZElvbklkID0gbnVsbDtcbiAgICAgIHRoaXMudXBkYXRlU2VsZWN0aW9uUmluZ3MoKTtcbiAgICAgIHRoaXMucGVyZm9ybUFubmloaWxhdGlvbihpb24sIGNsb3Nlc3RPcHApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIENoZWNrIGlmIGl0IHdhcyBhIHNob3J0IHRhcCAodG9nZ2xlIHNlbGVjdGlvbiBmb3IgdGFwLXRvLXBhaXIpXG4gICAgY29uc3QgbW92ZWREaXN0ID0gTWF0aC5oeXBvdChpb24uY29udGFpbmVyLnggLSBpb24uYmFzZVgsIGlvbi5jb250YWluZXIueSAtIGlvbi5iYXNlWSk7XG4gICAgaWYgKG1vdmVkRGlzdCA8IDEyKSB7XG4gICAgICB0aGlzLnNlbGVjdGVkSW9uSWQgPSB0aGlzLnNlbGVjdGVkSW9uSWQgPT09IGlvbi5pZCA/IG51bGwgOiBpb24uaWQ7XG4gICAgICB0aGlzLnVwZGF0ZVNlbGVjdGlvblJpbmdzKCk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdjbGljaycsIDEuMTUpO1xuICAgIH1cblxuICAgIC8vIFNuYXAgYmFjayBjbGVhbmx5IHRvIGl0cyBtYWduZXRpYyBncmlkIHNsb3RcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogaW9uLmNvbnRhaW5lcixcbiAgICAgIHg6IGlvbi5iYXNlWCxcbiAgICAgIHk6IGlvbi5iYXNlWSxcbiAgICAgIGR1cmF0aW9uOiAxNjAsXG4gICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHVwZGF0ZVNlbGVjdGlvblJpbmdzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgaW9uIG9mIHRoaXMuaW9ucykge1xuICAgICAgaWYgKGlvbi5pZCA9PT0gdGhpcy5zZWxlY3RlZElvbklkKSB7XG4gICAgICAgIGlvbi5yaW5nLnNldFN0cm9rZVN0eWxlKDMuNSwgMHhmZmZmZmYsIDAuOTUpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaW9uLnJpbmcuc2V0U3Ryb2tlU3R5bGUoMiwgaW9uLnNpZ24gPiAwID8gMHhmZmQyN2EgOiAweDdlZjNmZiwgMCk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwZXJmb3JtQW5uaWhpbGF0aW9uKGE6IElvbk5vZGUsIGI6IElvbk5vZGUpOiB2b2lkIHtcbiAgICBhLmJ1c3kgPSB0cnVlO1xuICAgIGIuYnVzeSA9IHRydWU7XG4gICAgY29uc3QgbXggPSAoYS5jb250YWluZXIueCArIGIuY29udGFpbmVyLngpICogMC41O1xuICAgIGNvbnN0IG15ID0gKGEuY29udGFpbmVyLnkgKyBiLmNvbnRhaW5lci55KSAqIDAuNTtcblxuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBbYS5jb250YWluZXIsIGIuY29udGFpbmVyXSxcbiAgICAgIHg6IG14LFxuICAgICAgeTogbXksXG4gICAgICBzY2FsZTogMC4zNSxcbiAgICAgIGFscGhhOiAwLjIsXG4gICAgICBkdXJhdGlvbjogMTcwLFxuICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbicsXG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIHRoaXMucmVtb3ZlSW9uTm9kZShhKTtcbiAgICAgICAgdGhpcy5yZW1vdmVJb25Ob2RlKGIpO1xuICAgICAgICB0aGlzLnBhaXJzQW5uaWhpbGF0ZWQrKztcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheSgnYW5uaWhpbGF0ZScpO1xuICAgICAgICB0aGlzLnJpbmdQdWxzZSA9IDAuODtcblxuICAgICAgICAvLyBTb2Z0IGdsb3dpbmcgYW5uaWhpbGF0aW9uIHBsYXNtYSBmbGFzaCAmIGV4cGFuZGluZyBzaG9ja3dhdmVcbiAgICAgICAgY29uc3QgZmxhc2ggPSB0aGlzLmFkZFxuICAgICAgICAgIC5pbWFnZShteCwgbXksICdzcGFya19kb3QnKVxuICAgICAgICAgIC5zZXRUaW50KDB4ZThmYmZmKVxuICAgICAgICAgIC5zZXRCbGVuZE1vZGUoUGhhc2VyLkJsZW5kTW9kZXMuQUREKVxuICAgICAgICAgIC5zZXRTY2FsZSgodGhpcy5jZWxsU2l6ZSAqIDEuNCkgLyAzMilcbiAgICAgICAgICAuc2V0QWxwaGEoMC45MilcbiAgICAgICAgICAuc2V0RGVwdGgoMTgpO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGZsYXNoLFxuICAgICAgICAgIHNjYWxlOiAodGhpcy5jZWxsU2l6ZSAqIDMuMSkgLyAzMixcbiAgICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgICBkdXJhdGlvbjogMzQwLFxuICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBmbGFzaC5kZXN0cm95KCksXG4gICAgICAgIH0pO1xuXG4gICAgICAgIGNvbnN0IHNob2NrID0gdGhpcy5hZGRcbiAgICAgICAgICAuY2lyY2xlKG14LCBteSwgdGhpcy5jZWxsU2l6ZSAqIDAuMzUsIDB4ZmZmZmZmLCAwKVxuICAgICAgICAgIC5zZXRTdHJva2VTdHlsZSgzLCAweDllZjZmZiwgMC44NSlcbiAgICAgICAgICAuc2V0RGVwdGgoMTgpO1xuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IHNob2NrLFxuICAgICAgICAgIHNjYWxlOiAyLjMsXG4gICAgICAgICAgYWxwaGE6IDAsXG4gICAgICAgICAgZHVyYXRpb246IDMyMCxcbiAgICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gc2hvY2suZGVzdHJveSgpLFxuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCB6ZXJvUG9wID0gdGhpcy5hZGRcbiAgICAgICAgICAudGV4dChteCwgbXksICcwJywge1xuICAgICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICAgIGZvbnRTaXplOiAnMjJweCcsXG4gICAgICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgICAgIGNvbG9yOiAnI2U4ZmJmZicsXG4gICAgICAgICAgICBzdHJva2U6ICcjMGExODI5JyxcbiAgICAgICAgICAgIHN0cm9rZVRoaWNrbmVzczogNCxcbiAgICAgICAgICB9KVxuICAgICAgICAgIC5zZXRPcmlnaW4oMC41KVxuICAgICAgICAgIC5zZXREZXB0aCgxOSk7XG4gICAgICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICAgICAgdGFyZ2V0czogemVyb1BvcCxcbiAgICAgICAgICB5OiBteSAtIDM0LFxuICAgICAgICAgIGFscGhhOiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiA1NDAsXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VPdXQnLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHplcm9Qb3AuZGVzdHJveSgpLFxuICAgICAgICB9KTtcblxuICAgICAgICB0aGlzLnNwYXduQnVyc3QobXgsIG15LCAweGZmZDE2NiwgOCk7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdChteCwgbXksIDB4MjJlNWZmLCA4KTtcbiAgICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBleHRyYWN0SW9uKGlvbjogSW9uTm9kZSk6IHZvaWQge1xuICAgIGlmIChpb24uYnVzeSkgcmV0dXJuO1xuICAgIGlvbi5idXN5ID0gdHJ1ZTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZElvbklkID09PSBpb24uaWQpIHRoaXMuc2VsZWN0ZWRJb25JZCA9IG51bGw7XG5cbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdleHRyYWN0Jyk7XG4gICAgY29uc3Qgc2lnbiA9IGlvbi5zaWduO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiBpb24uY29udGFpbmVyLFxuICAgICAgeDogdGhpcy5wb3J0WCxcbiAgICAgIHk6IHRoaXMucG9ydFksXG4gICAgICBzY2FsZTogMC4xOCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDI0MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICB0aGlzLnJlbW92ZUlvbk5vZGUoaW9uKTtcbiAgICAgICAgaWYgKHNpZ24gPiAwKSB0aGlzLmV4dHJhY3RlZFBvcysrO1xuICAgICAgICBlbHNlIHRoaXMuZXh0cmFjdGVkTmVnKys7XG4gICAgICAgIHRoaXMuc3Bhd25CdXJzdCh0aGlzLnBvcnRYLCB0aGlzLnBvcnRZLCBzaWduID4gMCA/IDB4ZmZiODMwIDogMHgyMmU1ZmYsIDEwKTtcbiAgICAgICAgdGhpcy5lbWl0VGVsZW1ldHJ5KCk7XG4gICAgICB9LFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSByZW1vdmVJb25Ob2RlKGlvbjogSW9uTm9kZSk6IHZvaWQge1xuICAgIGNvbnN0IGlkeCA9IHRoaXMuaW9ucy5pbmRleE9mKGlvbik7XG4gICAgaWYgKGlkeCAhPT0gLTEpIHRoaXMuaW9ucy5zcGxpY2UoaWR4LCAxKTtcbiAgICBpZiAoaW9uLmNvbnRhaW5lciAmJiBpb24uY29udGFpbmVyLmFjdGl2ZSkge1xuICAgICAgaW9uLmNvbnRhaW5lci5kZXN0cm95KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBjbGVhcklvbnMoKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBpb24gb2YgdGhpcy5pb25zKSB7XG4gICAgICBpZiAoaW9uLmNvbnRhaW5lciAmJiBpb24uY29udGFpbmVyLmFjdGl2ZSkge1xuICAgICAgICBpb24uY29udGFpbmVyLmRlc3Ryb3koKTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5pb25zID0gW107XG4gICAgdGhpcy5zZWxlY3RlZElvbklkID0gbnVsbDtcbiAgICB0aGlzLmRyYWdnZWRJb24gPSBudWxsO1xuICB9XG5cbiAgcHJpdmF0ZSBzZXRBbWJpZW50VmlzaWJsZSh2aXNpYmxlOiBib29sZWFuKTogdm9pZCB7XG4gICAgZm9yIChjb25zdCBvcmIgb2YgdGhpcy5hbWJpZW50T3Jicykge1xuICAgICAgb3JiLnNwcml0ZS5zZXRWaXNpYmxlKHZpc2libGUpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdHJpZ2dlcldhcm5pbmcobWVzc2FnZTogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnd2FybmluZycpO1xuICAgIHRoaXMud2FybmluZ0FscGhhID0gMC40MjtcbiAgICB0aGlzLnJpbmdTdGF0ZUNvbG9yID0gMHhmZjNiNTg7XG4gICAgdGhpcy5yaW5nUHVsc2UgPSAxLjA7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNyk7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdHVzJywgbWVzc2FnZSwgJ3dhcm4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdXJzdCh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nID0gKE1hdGguUEkgKiAyICogaSkgLyBjb3VudCArIE1hdGgucmFuZG9tKCkgKiAwLjQ7XG4gICAgICBjb25zdCBkaXN0ID0gMjggKyBNYXRoLnJhbmRvbSgpICogNDQ7XG4gICAgICBjb25zdCBkb3QgPSB0aGlzLmFkZC5pbWFnZSh4LCB5LCAnc3BhcmtfZG90Jykuc2V0VGludChjb2xvcikuc2V0U2NhbGUoMC4zNSArIE1hdGgucmFuZG9tKCkgKiAwLjM1KS5zZXREZXB0aCgxOCk7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiBkb3QsXG4gICAgICAgIHg6IHggKyBNYXRoLmNvcyhhbmcpICogZGlzdCxcbiAgICAgICAgeTogeSArIE1hdGguc2luKGFuZykgKiBkaXN0LFxuICAgICAgICBhbHBoYTogMCxcbiAgICAgICAgc2NhbGU6IDAuMDUsXG4gICAgICAgIGR1cmF0aW9uOiAzNDAgKyBNYXRoLnJhbmRvbSgpICogMTgwLFxuICAgICAgICBlYXNlOiAnQ3ViaWMuZWFzZU91dCcsXG4gICAgICAgIG9uQ29tcGxldGU6ICgpID0+IGRvdC5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGVtaXRUZWxlbWV0cnkoKTogdm9pZCB7XG4gICAgdGhpcy5idXMuZW1pdCgndGVsZW1ldHJ5JywgdGhpcy5nZXRUZWxlbWV0cnkoKSk7XG4gIH1cblxuICAvLyA9PT09PSBGcmFtZSBVcGRhdGUgPT09PT1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEsIDUwKSAvIDEwMDA7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuXG4gICAgaWYgKHRoaXMucmluZ1B1bHNlID4gMCkge1xuICAgICAgdGhpcy5yaW5nUHVsc2UgPSBNYXRoLm1heCgwLCB0aGlzLnJpbmdQdWxzZSAtIGR0ICogMS44KTtcbiAgICB9XG4gICAgaWYgKHRoaXMud2FybmluZ0FscGhhID4gMCkge1xuICAgICAgdGhpcy53YXJuaW5nQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLndhcm5pbmdBbHBoYSAtIGR0ICogMS4xKTtcbiAgICAgIHRoaXMud2FybmluZ0ZsYXNoLnNldEZpbGxTdHlsZSgweGZmMmI0YSwgdGhpcy53YXJuaW5nQWxwaGEpO1xuICAgIH0gZWxzZSBpZiAodGhpcy53YXJuaW5nRmxhc2guZmlsbEFscGhhICE9PSAwKSB7XG4gICAgICB0aGlzLndhcm5pbmdGbGFzaC5zZXRGaWxsU3R5bGUoMHhmZjJiNGEsIDApO1xuICAgIH1cblxuICAgIGlmICh0aGlzLnN0YWJpbGl6ZUxvY2tUaW1lciA+IDApIHtcbiAgICAgIHRoaXMuc3RhYmlsaXplTG9ja1RpbWVyID0gTWF0aC5tYXgoMCwgdGhpcy5zdGFiaWxpemVMb2NrVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgLy8gQW1iaWVudCBmbG9hdGluZyBvcmJzIG9uIFRpdGxlIC8gVmljdG9yeSBzY3JlZW5zXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnIHx8IHRoaXMuc2NyZWVuID09PSAndmljdG9yeScpIHtcbiAgICAgIGZvciAoY29uc3Qgb3JiIG9mIHRoaXMuYW1iaWVudE9yYnMpIHtcbiAgICAgICAgb3JiLmFuZ2xlICs9IG9yYi5zcGVlZCAqIGR0O1xuICAgICAgICBjb25zdCByID0gdGhpcy5yaW5nUmFkaXVzICogb3JiLnJhZGl1c0ZyYWM7XG4gICAgICAgIG9yYi5zcHJpdGUuc2V0UG9zaXRpb24oXG4gICAgICAgICAgdGhpcy5jeCArIE1hdGguY29zKG9yYi5hbmdsZSkgKiByLFxuICAgICAgICAgIHRoaXMuY3kgKyBNYXRoLnNpbihvcmIuYW5nbGUpICogclxuICAgICAgICApO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEdlbnRsZSBtYWduZXRpYyBmbG9hdCBvbiBhY3RpdmUgaW9uc1xuICAgIGZvciAoY29uc3QgaW9uIG9mIHRoaXMuaW9ucykge1xuICAgICAgaWYgKCFpb24uZHJhZ2dpbmcgJiYgIWlvbi5idXN5KSB7XG4gICAgICAgIGNvbnN0IGJvYlkgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjQgKyBpb24uYm9iUGhhc2UpICogMi4yO1xuICAgICAgICBpb24uY29udGFpbmVyLnkgPSBpb24uYmFzZVkgKyBib2JZO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJvdGF0ZSBFeHRyYWN0aW9uIFBvcnQgaXJpcyBzbG93bHlcbiAgICBpZiAodGhpcy5leHRyYWN0UG9ydC52aXNpYmxlKSB7XG4gICAgICB0aGlzLmV4dHJhY3RQb3J0LnJvdGF0aW9uICs9IGR0ICogKHRoaXMubW9kZSA9PT0gJ2V4dHJhY3QnID8gMS40IDogMC4zNSk7XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIG1hZ25ldGljIHR3ZWV6ZXJzIHZpc3VhbFxuICAgIGlmICghdGhpcy5pc0NvYXJzZVBvaW50ZXIgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnBvaW50ZXJJbnNpZGUpIHtcbiAgICAgIGNvbnN0IGRpc3RGcm9tQ2hhbWJlciA9IE1hdGguaHlwb3QodGhpcy5wb2ludGVyWCAtIHRoaXMuY3gsIHRoaXMucG9pbnRlclkgLSB0aGlzLmN5KTtcbiAgICAgIGNvbnN0IG5lYXJDaGFtYmVyID0gZGlzdEZyb21DaGFtYmVyIDwgdGhpcy5yaW5nUmFkaXVzICsgdGhpcy5wb3J0UmFkaXVzICogMi40O1xuICAgICAgdGhpcy50d2VlemVycy5zZXRBbHBoYShuZWFyQ2hhbWJlciA/IDAuODggOiAwKTtcbiAgICAgIGlmIChuZWFyQ2hhbWJlcikge1xuICAgICAgICB0aGlzLnR3ZWV6ZXJzLnNldFBvc2l0aW9uKHRoaXMucG9pbnRlclggKyA0LCB0aGlzLnBvaW50ZXJZICsgNCk7XG4gICAgICAgIGNvbnN0IHRhcmdldFJvdCA9IHRoaXMuZHJhZ2dlZElvbiA/IC0wLjE4IDogdGhpcy5tb2RlID09PSAnZXh0cmFjdCcgPyAwLjE0IDogMDtcbiAgICAgICAgdGhpcy50d2VlemVycy5yb3RhdGlvbiA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnR3ZWV6ZXJzLnJvdGF0aW9uLCB0YXJnZXRSb3QsIDAuMik7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMudHdlZXplcnMuc2V0QWxwaGEoMCk7XG4gICAgfVxuXG4gICAgLy8gRHJhdyBkeW5hbWljIGNvbnRhaW5tZW50IHJpbmcgJiBtYWduZXRpYyBkcmFnIHRldGhlclxuICAgIHRoaXMuZHJhd0NvbnRhaW5tZW50UmluZygpO1xuICAgIHRoaXMuZHJhd0RyYWdCZWFtKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdDb250YWlubWVudFJpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5yaW5nR2Z4LmNsZWFyKCk7XG5cbiAgICAvLyBEZXRlcm1pbmUgcmluZyB0aW50IGZyb20gbmV0IGNoYXJnZSAodW5sZXNzIHdhcm5pbmcgb3Igc3RhYmlsaXplZClcbiAgICBsZXQgY29sb3IgPSAweDUyYzhmZjtcbiAgICBpZiAodGhpcy53YXJuaW5nQWxwaGEgPiAwLjAyKSB7XG4gICAgICBjb2xvciA9IDB4ZmYzYjU4O1xuICAgIH0gZWxzZSBpZiAodGhpcy5zdGFiaWxpemVMb2NrVGltZXIgPiAwIHx8IHRoaXMuc2NyZWVuID09PSAnbGV2ZWxfY29tcGxldGUnKSB7XG4gICAgICBjb2xvciA9IDB4MmVmMmE0O1xuICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgbmV0ID0gdGhpcy5pb25zLnJlZHVjZSgoYWNjLCBpKSA9PiAoaS5idXN5ID8gYWNjIDogYWNjICsgaS5zaWduKSwgMCk7XG4gICAgICBpZiAobmV0ID4gMCkgY29sb3IgPSAweGZmYjgzMDtcbiAgICAgIGVsc2UgaWYgKG5ldCA8IDApIGNvbG9yID0gMHgyMmU1ZmY7XG4gICAgICBlbHNlIGNvbG9yID0gMHhkNmU4ZmY7XG4gICAgfVxuICAgIHRoaXMucmluZ1N0YXRlQ29sb3IgPSBjb2xvcjtcblxuICAgIGNvbnN0IHB1bHNlV2lkdGggPSAzICsgdGhpcy5yaW5nUHVsc2UgKiA0ICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMykgKiAwLjY7XG4gICAgY29uc3Qgb3V0ZXJBbHBoYSA9IDAuMjUgKyB0aGlzLnJpbmdQdWxzZSAqIDAuNDtcblxuICAgIC8vIE91dGVyIHNvZnQgaGFsb1xuICAgIHRoaXMucmluZ0dmeC5saW5lU3R5bGUocHVsc2VXaWR0aCArIDgsIGNvbG9yLCBvdXRlckFscGhhICogMC40NSk7XG4gICAgdGhpcy5yaW5nR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCB0aGlzLnJpbmdSYWRpdXMpO1xuXG4gICAgLy8gQ3Jpc3AgbWFpbiBjb250YWlubWVudCByaW5nXG4gICAgdGhpcy5yaW5nR2Z4LmxpbmVTdHlsZShwdWxzZVdpZHRoLCBjb2xvciwgMC44OCk7XG4gICAgdGhpcy5yaW5nR2Z4LnN0cm9rZUNpcmNsZSh0aGlzLmN4LCB0aGlzLmN5LCB0aGlzLnJpbmdSYWRpdXMpO1xuXG4gICAgLy8gUm90YXRpbmcgc2VnbWVudGVkIGVuZXJneSBhcmNzXG4gICAgY29uc3Qgc2VnQ291bnQgPSA2O1xuICAgIGNvbnN0IHNlZ1NwYW4gPSAoTWF0aC5QSSAqIDIpIC8gc2VnQ291bnQ7XG4gICAgY29uc3Qgcm90ID0gdGhpcy5zaW1UaW1lICogMC4zNTtcbiAgICB0aGlzLnJpbmdHZngubGluZVN0eWxlKDIuNSwgY29sb3IsIDAuNTUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc2VnQ291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYTAgPSByb3QgKyBpICogc2VnU3BhbjtcbiAgICAgIHRoaXMucmluZ0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMucmluZ0dmeC5hcmModGhpcy5jeCwgdGhpcy5jeSwgdGhpcy5yaW5nUmFkaXVzICsgOSwgYTAsIGEwICsgc2VnU3BhbiAqIDAuNTIsIGZhbHNlKTtcbiAgICAgIHRoaXMucmluZ0dmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gSGlnaGxpZ2h0IEV4dHJhY3Rpb24gUG9ydCByaW0gd2hlbiBkcmFnZ2luZyBhbiBpb24gbmVhciBpdCBvciBpbiBFeHRyYWN0IE1vZGVcbiAgICBpZiAodGhpcy5leHRyYWN0UG9ydC52aXNpYmxlKSB7XG4gICAgICBjb25zdCBoaWdobGlnaHRQb3J0ID1cbiAgICAgICAgdGhpcy5tb2RlID09PSAnZXh0cmFjdCcgfHxcbiAgICAgICAgKHRoaXMuZHJhZ2dlZElvbiAhPT0gbnVsbCAmJlxuICAgICAgICAgIE1hdGguaHlwb3QodGhpcy5kcmFnZ2VkSW9uLmNvbnRhaW5lci54IC0gdGhpcy5wb3J0WCwgdGhpcy5kcmFnZ2VkSW9uLmNvbnRhaW5lci55IC0gdGhpcy5wb3J0WSkgPFxuICAgICAgICAgICAgdGhpcy5wb3J0UmFkaXVzICogMS45KTtcbiAgICAgIGlmIChoaWdobGlnaHRQb3J0KSB7XG4gICAgICAgIHRoaXMucmluZ0dmeC5saW5lU3R5bGUoMy41LCB0aGlzLm1vZGUgPT09ICdleHRyYWN0JyA/IDB4ZmY0ZjY0IDogMHg3ZWYzZmYsIDAuODUpO1xuICAgICAgICB0aGlzLnJpbmdHZnguc3Ryb2tlQ2lyY2xlKHRoaXMucG9ydFgsIHRoaXMucG9ydFksIHRoaXMucG9ydFJhZGl1cyArIDUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0RyYWdCZWFtKCk6IHZvaWQge1xuICAgIHRoaXMuYmVhbUdmeC5jbGVhcigpO1xuICAgIGlmICghdGhpcy5kcmFnZ2VkSW9uIHx8IHRoaXMuZHJhZ2dlZElvbi5idXN5KSByZXR1cm47XG5cbiAgICAvLyBTaG93IG1hZ25ldGljIGF0dHJhY3Rpb24gYXJjIHRvIG5lYXJlc3Qgb3Bwb3NpdGUgaW9uXG4gICAgbGV0IGNsb3Nlc3RPcHA6IElvbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgICBsZXQgY2xvc2VzdERpc3QgPSB0aGlzLmNlbGxTaXplICogMS4wNTtcbiAgICBmb3IgKGNvbnN0IG90aGVyIG9mIHRoaXMuaW9ucykge1xuICAgICAgaWYgKG90aGVyLmlkID09PSB0aGlzLmRyYWdnZWRJb24uaWQgfHwgb3RoZXIuYnVzeSB8fCBvdGhlci5zaWduID09PSB0aGlzLmRyYWdnZWRJb24uc2lnbikgY29udGludWU7XG4gICAgICBjb25zdCBkID0gTWF0aC5oeXBvdChcbiAgICAgICAgdGhpcy5kcmFnZ2VkSW9uLmNvbnRhaW5lci54IC0gb3RoZXIuY29udGFpbmVyLngsXG4gICAgICAgIHRoaXMuZHJhZ2dlZElvbi5jb250YWluZXIueSAtIG90aGVyLmNvbnRhaW5lci55XG4gICAgICApO1xuICAgICAgaWYgKGQgPCBjbG9zZXN0RGlzdCkge1xuICAgICAgICBjbG9zZXN0RGlzdCA9IGQ7XG4gICAgICAgIGNsb3Nlc3RPcHAgPSBvdGhlcjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICBpZiAoY2xvc2VzdE9wcCkge1xuICAgICAgdGhpcy5iZWFtR2Z4LmxpbmVTdHlsZSgzLCAweGZmZmZmZiwgMC44NSk7XG4gICAgICB0aGlzLmJlYW1HZngubGluZUJldHdlZW4oXG4gICAgICAgIHRoaXMuZHJhZ2dlZElvbi5jb250YWluZXIueCxcbiAgICAgICAgdGhpcy5kcmFnZ2VkSW9uLmNvbnRhaW5lci55LFxuICAgICAgICBjbG9zZXN0T3BwLmNvbnRhaW5lci54LFxuICAgICAgICBjbG9zZXN0T3BwLmNvbnRhaW5lci55XG4gICAgICApO1xuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMsWUFBSSxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUcsU0FBUSxRQUFRLEdBQUcsSUFBSSxVQUFVLFFBQVE7QUFBQSxpQkFDM0QsQ0FBQyxRQUFRLFFBQVEsR0FBRyxFQUFFLEdBQUksU0FBUSxRQUFRLEdBQUcsRUFBRSxLQUFLLFFBQVE7QUFBQSxZQUNoRSxTQUFRLFFBQVEsR0FBRyxJQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsR0FBRyxRQUFRO0FBRTNELGVBQU87QUFBQSxNQUNUO0FBU0EsZUFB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a0JBQWtCO0FBQUEsUUFDbEM7QUFBQSxNQUNGO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sUUFBUSxPQUFPO0FBQUEsTUFDdkI7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxjQUFjO0FBQUEsTUFDakM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxjQUFjO0FBQUEsTUFDbEM7QUFBQSxNQUNBLFdBQVcsV0FBVyxHQUFHO0FBQ3ZCLFlBQUksUUFBUSxRQUFRO0FBQUEsTUFDdEI7QUFBQSxNQUNBLE9BQU8sTUFBYztBQUNuQixjQUFNLE9BQU8sSUFBSTtBQUFBLE1BQ25CO0FBQUEsTUFDQSxnQkFBZ0I7QUFDZCxjQUFNLGNBQWM7QUFBQSxNQUN0QjtBQUFBLE1BQ0EscUJBQXFCO0FBQ25CLGNBQU0sbUJBQW1CO0FBQUEsTUFDM0I7QUFBQSxNQUNBLFFBQVEsTUFBTTtBQUNaLGNBQU0sUUFBUSxJQUFJO0FBQUEsTUFDcEI7QUFBQSxNQUNBLGNBQWMsT0FBZTtBQUMzQixjQUFNLGNBQWMsS0FBSztBQUFBLE1BQzNCO0FBQUEsTUFDQSxtQkFBbUI7QUFDakIsZUFBTyxNQUFNLGlCQUFpQjtBQUFBLE1BQ2hDO0FBQUEsTUFDQSxZQUFZO0FBQ1YsY0FBTSxVQUFVO0FBQUEsTUFDbEI7QUFBQSxJQUNGO0FBRUEsV0FBTyxPQUFPO0FBQUEsRUFDaEI7QUFFQSxPQUFLLFVBQVU7IiwKICAibmFtZXMiOiBbIkV2ZW50RW1pdHRlciIsICJpbXBvcnRfcGhhc2VyIiwgIkV2ZW50RW1pdHRlciIsICJQaGFzZXIiLCAiUGhhc2VyIl0KfQo=
