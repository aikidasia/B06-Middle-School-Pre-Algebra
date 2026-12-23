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

  // ../tmp/pf-build-phaser-shim-Pghb8f/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-Pghb8f/phaser-global-shim.cjs"(exports, module) {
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
    bgm: "assets/audio/boutique_bgm.mp3",
    card_snap: "assets/audio/card_snap.wav",
    flipper_click: "assets/audio/flipper_click.wav",
    register_kaching: "assets/audio/register_kaching.wav",
    receipt_print: "assets/audio/receipt_print.wav",
    customer_happy: "assets/audio/customer_happy.wav",
    customer_upset: "assets/audio/customer_upset.wav",
    warning_bell: "assets/audio/warning_bell.wav",
    day_complete: "assets/audio/day_complete.wav"
  };
  var BoutiqueAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.36,
        sfxVolume: 0.72,
        muteStorageKey: "mdb_muted",
        defaultSfxMinGapMs: 40
      });
    }
    async initOnGesture() {
      try {
        await this.mgr.unlock();
        if (!this.loaded) {
          this.loaded = true;
          await this.mgr.load(TRACKS);
        }
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm("bgm", { loop: true, volume: 0.36, fadeMs: 450 });
        }
      } catch {
      }
    }
    playSfx(key, opts) {
      if (!this.loaded) return;
      try {
        this.mgr.playSfx(key, {
          volume: opts?.volume ?? 0.78,
          jitter: opts?.jitter ?? 0.04
        });
      } catch {
      }
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
    dispose() {
      this.mgr.dispose();
    }
  };
  var boutiqueAudio = new BoutiqueAudio();

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/orders.ts
  var DAYS = [
    {
      day: 1,
      title: "Grand Opening",
      subtitle: "Single-Step Markups & Discounts",
      orders: [
        {
          id: "d1-o1",
          day: 1,
          customerIndex: 0,
          customerName: "Clara",
          itemIndex: 0,
          itemName: "Leather Satchel",
          baseCents: 5e3,
          wholesaleCents: 3400,
          steps: [
            { label: "+20% Markup", percent: 20, multiplier: 1.2, kind: "markup" }
          ],
          distractors: [0.2, 0.8, 1.02, 1.25, 0.9],
          mathInsight: "A +20% markup means paying 100% + 20% = 120%, which is \xD7 1.20."
        },
        {
          id: "d1-o2",
          day: 1,
          customerIndex: 1,
          customerName: "Arthur",
          itemIndex: 2,
          itemName: "Silk Scarf",
          baseCents: 4e3,
          wholesaleCents: 2e3,
          steps: [
            { label: "-25% Flash Sale", percent: -25, multiplier: 0.75, kind: "discount" }
          ],
          distractors: [0.25, 1.25, 0.85, 0.8, 0.7],
          mathInsight: "A -25% discount leaves 100% - 25% = 75% of the price, so multiply by \xD7 0.75."
        },
        {
          id: "d1-o3",
          day: 1,
          customerIndex: 2,
          customerName: "Mateo",
          itemIndex: 3,
          itemName: "Ceramic Teapot",
          baseCents: 6e3,
          wholesaleCents: 4e3,
          steps: [
            { label: "+15% Markup", percent: 15, multiplier: 1.15, kind: "markup" }
          ],
          distractors: [0.15, 0.85, 1.5, 1.05, 1.2],
          mathInsight: "A +15% markup adds 15 hundredths: 1 + 0.15 = \xD7 1.15."
        },
        {
          id: "d1-o4",
          day: 1,
          customerIndex: 3,
          customerName: "Eleanor",
          itemIndex: 4,
          itemName: "Velvet Hat",
          baseCents: 8e3,
          wholesaleCents: 4200,
          steps: [
            { label: "-30% Seasonal Off", percent: -30, multiplier: 0.7, kind: "discount" }
          ],
          distractors: [0.3, 1.3, 0.8, 0.75, 0.6],
          mathInsight: "Taking 30% off means keeping 70% of the base price (\xD7 0.70)."
        }
      ]
    },
    {
      day: 2,
      title: "Boutique Rush",
      subtitle: "Chained Markups, Discounts, Tax & Tip",
      orders: [
        {
          id: "d2-o1",
          day: 2,
          customerIndex: 1,
          customerName: "Arthur",
          itemIndex: 1,
          itemName: "Brass Pocket Watch",
          baseCents: 5e3,
          wholesaleCents: 3400,
          steps: [
            { label: "+20% Markup", percent: 20, multiplier: 1.2, kind: "markup" },
            { label: "-20% Discount", percent: -20, multiplier: 0.8, kind: "discount" }
          ],
          distractors: [1, 0.2, 1.02, 0.9],
          mathInsight: "Notice! +20% then -20% gives \xD7 1.20 \xD7 0.80 = \xD7 0.96 ($48.00), NOT back to $50.00!"
        },
        {
          id: "d2-o2",
          day: 2,
          customerIndex: 0,
          customerName: "Clara",
          itemIndex: 7,
          itemName: "Artisan Perfume",
          baseCents: 6e3,
          wholesaleCents: 3200,
          steps: [
            { label: "-25% Sale", percent: -25, multiplier: 0.75, kind: "discount" },
            { label: "+8% Sales Tax", percent: 8, multiplier: 1.08, kind: "tax" }
          ],
          distractors: [1.8, 0.25, 0.92, 1.25],
          mathInsight: "+8% sales tax is \xD7 1.08 (not \xD7 1.80!). Chained: $60 \xD7 0.75 \xD7 1.08 = $48.60."
        },
        {
          id: "d2-o3",
          day: 2,
          customerIndex: 3,
          customerName: "Eleanor",
          itemIndex: 5,
          itemName: "Brass Lantern",
          baseCents: 8e3,
          wholesaleCents: 5e3,
          steps: [
            { label: "+25% Markup", percent: 25, multiplier: 1.25, kind: "markup" },
            { label: "-20% Coupon", percent: -20, multiplier: 0.8, kind: "discount" }
          ],
          distractors: [0.75, 1.2, 1.05, 0.2],
          mathInsight: "Fun fact: +25% (\xD7 1.25) followed by -20% (\xD7 0.80) equals \xD7 1.00 \u2014 right back to $80.00!"
        },
        {
          id: "d2-o4",
          day: 2,
          customerIndex: 2,
          customerName: "Mateo",
          itemIndex: 6,
          itemName: "Wool Coat",
          baseCents: 1e4,
          wholesaleCents: 6200,
          steps: [
            { label: "-15% Member Off", percent: -15, multiplier: 0.85, kind: "discount" },
            { label: "+10% Sales Tax", percent: 10, multiplier: 1.1, kind: "tax" }
          ],
          distractors: [0.15, 0.95, 1.01, 0.9],
          mathInsight: "Sequential changes multiply: \xD7 0.85 \xD7 1.10 = \xD7 0.935 ($93.50), not -5% ($95.00)."
        },
        {
          id: "d2-o5",
          day: 2,
          customerIndex: 0,
          customerName: "Clara",
          itemIndex: 0,
          itemName: "Leather Satchel",
          baseCents: 4e3,
          wholesaleCents: 2400,
          steps: [
            { label: "+25% Gift Wrap", percent: 25, multiplier: 1.25, kind: "markup" },
            { label: "+15% Service Tip", percent: 15, multiplier: 1.15, kind: "tip" }
          ],
          distractors: [1.4, 0.85, 0.75, 1.05],
          mathInsight: "Tip applies to the new subtotal: $40 \xD7 1.25 = $50, then $50 \xD7 1.15 = $57.50 (not +40% = $56)."
        }
      ]
    },
    {
      day: 3,
      title: "Clearance Madness!",
      subtitle: "Stacked Coupons, Tax & Tight Margins",
      orders: [
        {
          id: "d3-o1",
          day: 3,
          customerIndex: 3,
          customerName: "Eleanor",
          itemIndex: 4,
          itemName: "Velvet Hat",
          baseCents: 8e3,
          wholesaleCents: 4200,
          clearanceEvent: true,
          steps: [
            { label: "-25% Clearance", percent: -25, multiplier: 0.75, kind: "discount" },
            { label: "-20% Extra Coupon", percent: -20, multiplier: 0.8, kind: "discount" },
            { label: "+8% Sales Tax", percent: 8, multiplier: 1.08, kind: "tax" }
          ],
          distractors: [0.55, 1.8, 0.45],
          mathInsight: "Stacked coupons multiply! -25% then -20% is \xD7 0.75 \xD7 0.80 = \xD7 0.60 (40% off, NOT 45% off!)."
        },
        {
          id: "d3-o2",
          day: 3,
          customerIndex: 2,
          customerName: "Mateo",
          itemIndex: 6,
          itemName: "Wool Coat",
          baseCents: 1e4,
          wholesaleCents: 6e3,
          clearanceEvent: true,
          steps: [
            { label: "+20% Boutique Markup", percent: 20, multiplier: 1.2, kind: "markup" },
            { label: "-25% Flash Sale", percent: -25, multiplier: 0.75, kind: "discount" },
            { label: "+5% Local Tax", percent: 5, multiplier: 1.05, kind: "tax" }
          ],
          distractors: [1.5, 0.25, 1],
          mathInsight: "+5% tax is \xD7 1.05 (not \xD7 1.50). Full chain: $100 \xD7 1.20 \xD7 0.75 \xD7 1.05 = $94.50."
        },
        {
          id: "d3-o3",
          day: 3,
          customerIndex: 1,
          customerName: "Arthur",
          itemIndex: 1,
          itemName: "Brass Pocket Watch",
          baseCents: 12e3,
          wholesaleCents: 6800,
          clearanceEvent: true,
          steps: [
            { label: "-30% Clearance", percent: -30, multiplier: 0.7, kind: "discount" },
            { label: "-10% VIP Coupon", percent: -10, multiplier: 0.9, kind: "discount" },
            { label: "+10% Sales Tax", percent: 10, multiplier: 1.1, kind: "tax" }
          ],
          distractors: [0.6, 0.3, 1],
          mathInsight: "-10% then +10% does not cancel out! \xD7 0.70 \xD7 0.90 \xD7 1.10 = \xD7 0.693 \u2192 $83.16."
        },
        {
          id: "d3-o4",
          day: 3,
          customerIndex: 0,
          customerName: "Clara",
          itemIndex: 3,
          itemName: "Ceramic Teapot",
          baseCents: 5e3,
          wholesaleCents: 2600,
          clearanceEvent: true,
          steps: [
            { label: "-20% Clearance", percent: -20, multiplier: 0.8, kind: "discount" },
            { label: "-20% Doorbuster", percent: -20, multiplier: 0.8, kind: "discount" },
            { label: "+15% Gift Tip", percent: 15, multiplier: 1.15, kind: "tip" }
          ],
          distractors: [0.6, 0.4, 1.05],
          mathInsight: "Two -20% coupons multiply to \xD7 0.64 (36% off, not 40% off). Then \xD7 1.15 = $36.80!"
        },
        {
          id: "d3-o5",
          day: 3,
          customerIndex: 3,
          customerName: "Eleanor",
          itemIndex: 7,
          itemName: "Artisan Perfume",
          baseCents: 8e3,
          wholesaleCents: 4600,
          clearanceEvent: true,
          steps: [
            { label: "+25% Limited Ed.", percent: 25, multiplier: 1.25, kind: "markup" },
            { label: "-20% Flash Sale", percent: -20, multiplier: 0.8, kind: "discount" },
            { label: "+8% Sales Tax", percent: 8, multiplier: 1.08, kind: "tax" }
          ],
          distractors: [1.13, 0.75, 1.8],
          mathInsight: "\xD7 1.25 \xD7 0.80 = \xD7 1.00, leaving $80.00 before tax \u2014 then \xD7 1.08 gives $86.40!"
        }
      ]
    }
  ];
  function formatCents(cents) {
    const neg = cents < 0;
    const abs = Math.abs(Math.round(cents));
    const dollars = Math.floor(abs / 100);
    const rem = abs % 100;
    return `${neg ? "-" : ""}$${dollars}.${rem.toString().padStart(2, "0")}`;
  }
  function formatMultiplier(m) {
    return `\xD7 ${m.toFixed(2)}`;
  }
  function computeExpectedCents(order) {
    let val = order.baseCents;
    for (const step of order.steps) {
      val = val * step.multiplier;
    }
    return Math.round(val);
  }
  function seededShuffle(arr, seedStr) {
    const out = [...arr];
    let seed = 0;
    for (let i = 0; i < seedStr.length; i++) {
      seed = seed * 31 + seedStr.charCodeAt(i) >>> 0;
    }
    for (let i = out.length - 1; i > 0; i--) {
      seed = seed * 1664525 + 1013904223 >>> 0;
      const j = seed % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }
  function buildMultiplierDeck(order) {
    const raw = [
      ...order.steps.map((s) => s.multiplier),
      ...order.distractors
    ].slice(0, 6);
    const shuffled = seededShuffle(raw, order.id);
    return shuffled.map((m, idx) => {
      const pct = Math.round((m - 1) * 100);
      const hint = pct === 0 ? "no change" : pct > 0 ? `+${pct}%` : `${pct}%`;
      return {
        id: `${order.id}-c${idx}`,
        multiplier: m,
        label: formatMultiplier(m),
        hint,
        used: false
      };
    });
  }

  // src/engine/gameStore.ts
  var STARTING_FUNDS_CENTS = 12e3;
  var WARNING_FUNDS_CENTS = 6500;
  var MAX_LIVES = 3;
  var DEFAULT_RECORDS = {
    highScore: 0,
    bestStreak: 0,
    daysCleared: 0
  };
  var GameStore = class extends eventemitter3_default {
    screen = "title";
    dayIndex = 0;
    // 0..DAYS.length-1
    orderIndex = 0;
    fundsCents = STARTING_FUNDS_CENTS;
    lives = MAX_LIVES;
    score = 0;
    streak = 0;
    bestStreak = 0;
    correctCount = 0;
    totalAttempted = 0;
    dayCorrect = 0;
    dayProfitCents = 0;
    records = { ...DEFAULT_RECORDS };
    deck = [];
    selectedCardIds = [];
    flipperCents = 0;
    feedback = null;
    nudgeMessage = null;
    prevWarning = false;
    unsubscribeAutoSave = null;
    constructor() {
      super();
      this.loadOrder(0, 0);
    }
    async hydrateRecords() {
      try {
        const saved = await loadState("mdb_records", DEFAULT_RECORDS);
        this.records = {
          highScore: Number.isFinite(saved?.highScore) ? Number(saved.highScore) : 0,
          bestStreak: Number.isFinite(saved?.bestStreak) ? Number(saved.bestStreak) : 0,
          daysCleared: Number.isFinite(saved?.daysCleared) ? Number(saved.daysCleared) : 0
        };
        this.emit("change");
      } catch {
      }
      if (!this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave = registerAutoSave(
          () => ({ mdb_records: this.records }),
          { intervalMs: 15e3 }
        );
      }
    }
    persistRecords() {
      this.records = {
        highScore: Math.max(this.records.highScore, this.score),
        bestStreak: Math.max(this.records.bestStreak, this.bestStreak),
        daysCleared: Math.max(this.records.daysCleared, this.dayIndex)
      };
      void saveState("mdb_records", this.records).catch(() => {
      });
    }
    get currentDay() {
      return DAYS[Math.min(this.dayIndex, DAYS.length - 1)];
    }
    get currentOrder() {
      const orders = this.currentDay.orders;
      return orders[Math.min(this.orderIndex, orders.length - 1)];
    }
    get selectedCards() {
      return this.selectedCardIds.map((id) => this.deck.find((c) => c.id === id)).filter((c) => Boolean(c));
    }
    get expectedCents() {
      return computeExpectedCents(this.currentOrder);
    }
    get warningActive() {
      const order = this.currentOrder;
      const lowFunds = this.fundsCents <= WARNING_FUNDS_CENTS;
      const tapeMarginLow = this.selectedCards.length === order.steps.length && this.computeTapeCents() < order.wholesaleCents;
      return this.screen === "playing" && (lowFunds || tapeMarginLow);
    }
    computeTapeLines() {
      const order = this.currentOrder;
      const lines = [{ label: "BASE PRICE", cents: order.baseCents }];
      let running = order.baseCents;
      for (const card of this.selectedCards) {
        running = running * card.multiplier;
        lines.push({
          label: `CHAIN ${formatMultiplier(card.multiplier)}`,
          multiplierLabel: card.label,
          cents: Math.round(running)
        });
      }
      return lines;
    }
    computeTapeCents() {
      const lines = this.computeTapeLines();
      return lines[lines.length - 1].cents;
    }
    checkWarningTransition() {
      const now = this.warningActive;
      if (now && !this.prevWarning) {
        boutiqueAudio.playSfx("warning_bell", { volume: 0.7 });
      }
      if (now !== this.prevWarning) {
        this.prevWarning = now;
        this.emit("warningChanged", now);
      }
    }
    startNewGame() {
      void boutiqueAudio.initOnGesture();
      this.dayIndex = 0;
      this.orderIndex = 0;
      this.fundsCents = STARTING_FUNDS_CENTS;
      this.lives = MAX_LIVES;
      this.score = 0;
      this.streak = 0;
      this.bestStreak = 0;
      this.correctCount = 0;
      this.totalAttempted = 0;
      this.dayCorrect = 0;
      this.dayProfitCents = 0;
      this.feedback = null;
      this.nudgeMessage = null;
      this.prevWarning = false;
      this.screen = "playing";
      this.loadOrder(0, 0);
      boutiqueAudio.playSfx("register_kaching", { volume: 0.65 });
      this.emit("screenChanged", this.screen);
      this.emit("change");
    }
    loadOrder(dayIdx, ordIdx) {
      this.dayIndex = dayIdx;
      this.orderIndex = ordIdx;
      const order = this.currentOrder;
      this.deck = buildMultiplierDeck(order);
      this.selectedCardIds = [];
      this.flipperCents = order.baseCents;
      this.feedback = null;
      this.nudgeMessage = null;
      this.checkWarningTransition();
      this.emit("orderChanged", order);
      this.emit("change");
    }
    selectCardById(cardId) {
      if (this.screen !== "playing" || this.feedback) return false;
      const order = this.currentOrder;
      if (this.selectedCardIds.length >= order.steps.length) return false;
      const card = this.deck.find((c) => c.id === cardId && !c.used);
      if (!card) return false;
      card.used = true;
      this.selectedCardIds.push(card.id);
      this.nudgeMessage = null;
      boutiqueAudio.playSfx("card_snap");
      if (this.selectedCardIds.length === order.steps.length) {
        boutiqueAudio.playSfx("receipt_print", { volume: 0.55 });
      }
      this.checkWarningTransition();
      this.emit("change");
      return true;
    }
    selectCardByMultiplier(multiplier) {
      const card = this.deck.find(
        (c) => !c.used && Math.abs(c.multiplier - multiplier) < 5e-4
      );
      if (!card) return false;
      return this.selectCardById(card.id);
    }
    removeSlot(slotIndex) {
      if (this.screen !== "playing" || this.feedback) return;
      if (slotIndex < 0 || slotIndex >= this.selectedCardIds.length) return;
      const [removedId] = this.selectedCardIds.splice(slotIndex, 1);
      const card = this.deck.find((c) => c.id === removedId);
      if (card) card.used = false;
      this.nudgeMessage = null;
      boutiqueAudio.playSfx("flipper_click", { volume: 0.65 });
      this.checkWarningTransition();
      this.emit("change");
    }
    clearChain() {
      if (this.screen !== "playing" || this.feedback) return;
      for (const c of this.deck) c.used = false;
      this.selectedCardIds = [];
      this.nudgeMessage = null;
      boutiqueAudio.playSfx("flipper_click", { volume: 0.6 });
      this.checkWarningTransition();
      this.emit("change");
    }
    adjustFlipperDigit(placeCents, delta) {
      if (this.screen !== "playing" || this.feedback) return;
      const next = Math.max(0, Math.min(99999, this.flipperCents + placeCents * delta));
      if (next !== this.flipperCents) {
        this.flipperCents = next;
        this.nudgeMessage = null;
        boutiqueAudio.playSfx("flipper_click", { volume: 0.55 });
        this.emit("change");
      }
    }
    setFlipperCents(cents) {
      if (this.screen !== "playing" || this.feedback) return;
      const clamped = Math.max(0, Math.min(99999, Math.round(cents)));
      this.flipperCents = clamped;
      this.nudgeMessage = null;
      boutiqueAudio.playSfx("flipper_click", { volume: 0.55 });
      this.emit("change");
    }
    syncFlipperToTape() {
      if (this.screen !== "playing" || this.feedback) return;
      const tape = this.computeTapeCents();
      this.flipperCents = tape;
      this.nudgeMessage = null;
      boutiqueAudio.playSfx("flipper_click", { volume: 0.72 });
      this.emit("change");
    }
    multipliersMatchOrder() {
      const order = this.currentOrder;
      if (this.selectedCards.length !== order.steps.length) return false;
      const required = order.steps.map((s) => Math.round(s.multiplier * 100)).sort((a, b) => a - b);
      const chosen = this.selectedCards.map((c) => Math.round(c.multiplier * 100)).sort((a, b) => a - b);
      return required.every((val, i) => val === chosen[i]);
    }
    ringUp() {
      if (this.screen !== "playing" || this.feedback) return;
      const order = this.currentOrder;
      if (this.selectedCards.length < order.steps.length) {
        const remaining = order.steps.length - this.selectedCards.length;
        this.nudgeMessage = `Place ${remaining} more multiplier card${remaining > 1 ? "s" : ""} onto the price-tag chain!`;
        boutiqueAudio.playSfx("flipper_click", { volume: 0.65 });
        this.emit("change");
        return;
      }
      const expected = this.expectedCents;
      const multOk = this.multipliersMatchOrder();
      const priceOk = this.flipperCents === expected;
      if (multOk && !priceOk && this.flipperCents === order.baseCents && expected !== order.baseCents) {
        this.nudgeMessage = `Now flip the brass price tag to ${formatCents(expected)} (or tap Match Tape) and Ring Up!`;
        boutiqueAudio.playSfx("flipper_click", { volume: 0.7 });
        this.emit("change");
        return;
      }
      this.totalAttempted += 1;
      const expectedChainText = `${formatCents(order.baseCents)} ${order.steps.map((s) => formatMultiplier(s.multiplier)).join(" ")} = ${formatCents(expected)}`;
      if (multOk && priceOk) {
        this.correctCount += 1;
        this.dayCorrect += 1;
        this.streak += 1;
        this.bestStreak = Math.max(this.bestStreak, this.streak);
        const baseMargin = Math.max(1200, expected - order.wholesaleCents);
        const streakBonus = this.streak > 1 ? (this.streak - 1) * 500 : 0;
        const profitGain = baseMargin + streakBonus;
        this.fundsCents += profitGain;
        this.dayProfitCents += profitGain;
        this.score += Math.round(profitGain / 10) + 50 * order.steps.length;
        this.feedback = {
          ok: true,
          title: this.streak >= 3 ? `Exact Checkout! (${this.streak}\xD7 Streak!)` : "Exact Checkout!",
          detail: `${order.customerName} is delighted! Store profit +${formatCents(profitGain)}`,
          mathBreakdown: expectedChainText,
          insight: order.mathInsight,
          profitDeltaCents: profitGain,
          expectedCents: expected,
          enteredCents: this.flipperCents
        };
        boutiqueAudio.playSfx("register_kaching");
        boutiqueAudio.playSfx("customer_happy", { volume: 0.72 });
        this.persistRecords();
      } else {
        this.streak = 0;
        this.lives = Math.max(0, this.lives - 1);
        const penalty = order.clearanceEvent ? 4e3 : 3e3;
        this.fundsCents = Math.max(0, this.fundsCents - penalty);
        this.dayProfitCents -= penalty;
        const reason = !multOk ? `Wrong multiplier card chain (${this.selectedCards.map((c) => c.label).join(" ")}).` : `Register price ${formatCents(this.flipperCents)} did not match ${formatCents(expected)}.`;
        this.feedback = {
          ok: false,
          title: order.clearanceEvent ? "Margin Bleed & Upset Customer!" : "Miscalculated Price!",
          detail: `${reason} Store lost ${formatCents(penalty)} & 1 reputation star.`,
          mathBreakdown: `Exact math: ${expectedChainText}`,
          insight: order.mathInsight,
          profitDeltaCents: -penalty,
          expectedCents: expected,
          enteredCents: this.flipperCents
        };
        boutiqueAudio.playSfx("customer_upset");
        if (this.fundsCents <= WARNING_FUNDS_CENTS) {
          boutiqueAudio.playSfx("warning_bell", { volume: 0.85 });
        }
      }
      this.checkWarningTransition();
      this.emit("checkoutResult", this.feedback);
      this.emit("change");
    }
    advanceAfterFeedback() {
      if (this.screen !== "playing" || !this.feedback) return;
      if (this.lives <= 0 || this.fundsCents <= 0) {
        this.feedback = null;
        this.screen = "gameover";
        this.persistRecords();
        this.emit("screenChanged", this.screen);
        this.emit("change");
        return;
      }
      const nextOrd = this.orderIndex + 1;
      if (nextOrd < this.currentDay.orders.length) {
        this.loadOrder(this.dayIndex, nextOrd);
        return;
      }
      this.feedback = null;
      boutiqueAudio.playSfx("day_complete");
      if (this.dayIndex + 1 >= DAYS.length) {
        this.records.daysCleared = Math.max(this.records.daysCleared, DAYS.length);
        this.screen = "victory";
        this.persistRecords();
      } else {
        this.records.daysCleared = Math.max(this.records.daysCleared, this.dayIndex + 1);
        this.screen = "day_summary";
        this.persistRecords();
      }
      this.emit("screenChanged", this.screen);
      this.emit("change");
    }
    startNextDay() {
      if (this.screen !== "day_summary") return;
      const nextDay = Math.min(DAYS.length - 1, this.dayIndex + 1);
      this.dayCorrect = 0;
      this.dayProfitCents = 0;
      this.screen = "playing";
      this.loadOrder(nextDay, 0);
      boutiqueAudio.playSfx("register_kaching", { volume: 0.6 });
      this.emit("screenChanged", this.screen);
      this.emit("change");
    }
    getSnapshot() {
      return {
        screen: this.screen,
        day: this.dayIndex + 1,
        totalDays: DAYS.length,
        dayTitle: this.currentDay.title,
        orderIndex: this.orderIndex,
        ordersInDay: this.currentDay.orders.length,
        score: this.score,
        lives: this.lives,
        maxLives: MAX_LIVES,
        fundsCents: this.fundsCents,
        warningActive: this.warningActive,
        streak: this.streak,
        bestStreak: this.bestStreak,
        correctCount: this.correctCount,
        totalAttempted: this.totalAttempted,
        highScore: Math.max(this.records.highScore, this.score),
        flipperCents: this.flipperCents,
        tapeCents: this.computeTapeCents(),
        expectedCents: this.expectedCents,
        selectedMultipliers: this.selectedCards.map((c) => c.multiplier),
        awaitingNext: Boolean(this.feedback),
        player: {
          x: 0,
          y: 0,
          funds: this.fundsCents / 100,
          reputation: this.lives
        }
      };
    }
  };
  var gameStore = new GameStore();

  // src/scenes/BoutiqueScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var BoutiqueScene = class extends import_phaser.default.Scene {
    bg;
    customerSprite;
    itemSprite;
    itemPedestal;
    registerSprite;
    shopkeeperSprite;
    warningGlow;
    dustMotes = [];
    simTime = 0;
    customerBaseY = 0;
    itemBaseY = 0;
    onResizeBound;
    onOrderBound;
    onCheckoutBound;
    onScreenBound;
    onWarningBound;
    constructor() {
      super({ key: "BoutiqueScene" });
    }
    preload() {
      if (!this.textures.exists("boutique_bg")) {
        this.load.image("boutique_bg", "assets/backgrounds/boutique_bg.png");
      }
      if (!this.textures.exists("shopkeeper")) {
        this.load.image("shopkeeper", "assets/sprites/shopkeeper.png");
      }
      if (!this.textures.exists("brass_register")) {
        this.load.image("brass_register", "assets/sprites/brass_register.png");
      }
      if (!this.textures.exists("customers")) {
        this.load.spritesheet("customers", "assets/sprites/customers_sheet_4x1.png", {
          frameWidth: 512,
          frameHeight: 512
        });
      }
      if (!this.textures.exists("items")) {
        this.load.spritesheet("items", "assets/sprites/items_sheet_4x2.png", {
          frameWidth: 512,
          frameHeight: 512
        });
      }
    }
    create() {
      this.simTime = 0;
      this.dustMotes = [];
      this.bg = this.add.image(0, 0, "boutique_bg").setOrigin(0.5, 0.5).setDepth(0);
      for (let i = 0; i < 18; i++) {
        const mote = this.add.circle(
          import_phaser.default.Math.Between(40, Math.max(100, this.scale.width - 40)),
          import_phaser.default.Math.Between(30, Math.max(80, Math.floor(this.scale.height * 0.65))),
          import_phaser.default.Math.FloatBetween(1.5, 3.6),
          16770723,
          0.35
        ).setDepth(2);
        this.dustMotes.push({
          sprite: mote,
          vx: import_phaser.default.Math.FloatBetween(-6, 8),
          vy: import_phaser.default.Math.FloatBetween(-4, 4),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.18, 0.45),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.customerSprite = this.add.sprite(0, 0, "customers", gameStore.currentOrder.customerIndex).setOrigin(0.5, 1).setDepth(4);
      this.shopkeeperSprite = this.add.image(0, 0, "shopkeeper").setOrigin(0.5, 1).setDepth(5);
      this.itemPedestal = this.add.ellipse(0, 0, 120, 26, 2757642, 0.42).setDepth(5);
      this.itemSprite = this.add.sprite(0, 0, "items", gameStore.currentOrder.itemIndex).setOrigin(0.5, 0.85).setDepth(6);
      this.warningGlow = this.add.ellipse(0, 0, 220, 200, 15680580, 0).setDepth(4);
      this.registerSprite = this.add.image(0, 0, "brass_register").setOrigin(0.5, 1).setDepth(6);
      this.layoutScene(this.scale.width, this.scale.height);
      this.syncVisibilityForScreen(gameStore.screen);
      this.onResizeBound = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.onResizeBound);
      this.onOrderBound = (order) => {
        this.presentOrder(order);
      };
      gameStore.on("orderChanged", this.onOrderBound);
      this.onCheckoutBound = (fb) => {
        this.playCheckoutReaction(fb.ok);
      };
      gameStore.on("checkoutResult", this.onCheckoutBound);
      this.onScreenBound = (screen) => {
        this.syncVisibilityForScreen(screen);
      };
      gameStore.on("screenChanged", this.onScreenBound);
      this.onWarningBound = () => {
      };
      gameStore.on("warningChanged", this.onWarningBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) this.scale.off("resize", this.onResizeBound);
        if (this.onOrderBound) gameStore.off("orderChanged", this.onOrderBound);
        if (this.onCheckoutBound) gameStore.off("checkoutResult", this.onCheckoutBound);
        if (this.onScreenBound) gameStore.off("screenChanged", this.onScreenBound);
        if (this.onWarningBound) gameStore.off("warningChanged", this.onWarningBound);
      });
    }
    layoutScene(w, h) {
      const coverScale = Math.max(w / 2048, h / 1024);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
      const compact = h < 500 || w < 900;
      const isTitle = gameStore.screen === "title";
      const counterY = isTitle ? h * 0.8 : compact ? h * 0.535 : h * 0.725;
      const charScale = import_phaser.default.Math.Clamp(h * (compact ? 0.36 : 0.42) / 512, 0.24, 0.74);
      const itemScale = import_phaser.default.Math.Clamp(h * (compact ? 0.25 : 0.29) / 512, 0.18, 0.52);
      const regScale = import_phaser.default.Math.Clamp(h * (compact ? 0.34 : 0.39) / 512, 0.22, 0.66);
      this.customerBaseY = counterY + 14 * charScale;
      this.customerSprite.setPosition(w * (compact ? 0.48 : 0.45), this.customerBaseY).setScale(charScale);
      this.shopkeeperSprite.setPosition(w * 0.23, counterY + 16 * charScale).setScale(charScale * 1.04);
      this.itemBaseY = counterY - 2;
      const itemX = w * (compact ? 0.63 : 0.6);
      this.itemPedestal.setPosition(itemX, this.itemBaseY - 4).setDisplaySize(230 * itemScale, 42 * itemScale);
      this.itemSprite.setPosition(itemX, this.itemBaseY).setScale(itemScale);
      const regX = w * (compact ? 0.83 : 0.81);
      const regY = counterY + 12 * regScale;
      this.registerSprite.setPosition(regX, regY).setScale(regScale);
      this.warningGlow.setPosition(regX, regY - 190 * regScale).setDisplaySize(360 * regScale, 320 * regScale);
    }
    syncVisibilityForScreen(screen) {
      const isTitle = screen === "title";
      this.shopkeeperSprite.setVisible(isTitle);
      this.customerSprite.setVisible(!isTitle);
      this.itemSprite.setVisible(!isTitle);
      this.itemPedestal.setVisible(!isTitle);
      this.layoutScene(this.scale.width, this.scale.height);
    }
    presentOrder(order) {
      if (!this.customerSprite || !this.itemSprite) return;
      this.customerSprite.setFrame(order.customerIndex % 4);
      this.itemSprite.setFrame(order.itemIndex % 8);
      this.tweens.killTweensOf(this.customerSprite);
      this.tweens.killTweensOf(this.itemSprite);
      this.customerSprite.setAlpha(0.2);
      this.customerSprite.setY(this.customerBaseY + 18);
      this.tweens.add({
        targets: this.customerSprite,
        alpha: 1,
        y: this.customerBaseY,
        duration: 280,
        ease: "Back.easeOut"
      });
      const targetScale = this.itemSprite.scaleX;
      this.itemSprite.setScale(targetScale * 0.72);
      this.tweens.add({
        targets: this.itemSprite,
        scaleX: targetScale,
        scaleY: targetScale,
        duration: 300,
        ease: "Back.easeOut"
      });
    }
    playCheckoutReaction(ok) {
      if (!this.customerSprite || !this.registerSprite) return;
      if (ok) {
        this.tweens.add({
          targets: this.customerSprite,
          y: this.customerBaseY - 16,
          duration: 140,
          yoyo: true,
          repeat: 1,
          ease: "Quad.easeOut"
        });
        const regScale = this.registerSprite.scaleX;
        this.tweens.add({
          targets: this.registerSprite,
          scaleX: regScale * 1.07,
          scaleY: regScale * 1.07,
          duration: 110,
          yoyo: true,
          ease: "Quad.easeOut"
        });
        this.spawnGoldBurst(this.registerSprite.x, this.registerSprite.y - 90, 14);
      } else {
        const baseX = this.customerSprite.x;
        this.tweens.add({
          targets: this.customerSprite,
          x: baseX - 10,
          duration: 55,
          yoyo: true,
          repeat: 3,
          onComplete: () => this.customerSprite.setX(baseX)
        });
        this.customerSprite.setTint(16751001);
        this.time.delayedCall(340, () => {
          if (this.customerSprite?.active) this.customerSprite.clearTint();
        });
      }
    }
    spawnGoldBurst(x, y, count) {
      for (let i = 0; i < count; i++) {
        const coin = this.add.circle(x, y, import_phaser.default.Math.Between(4, 7), i % 2 === 0 ? 15780461 : 14000962, 1).setStrokeStyle(1.5, 8147729).setDepth(12);
        const angle = import_phaser.default.Math.FloatBetween(-Math.PI * 0.92, -Math.PI * 0.08);
        const dist = import_phaser.default.Math.FloatBetween(55, 130);
        this.tweens.add({
          targets: coin,
          x: x + Math.cos(angle) * dist,
          y: y + Math.sin(angle) * dist - 10,
          alpha: 0,
          scale: 0.4,
          duration: import_phaser.default.Math.Between(480, 760),
          ease: "Cubic.easeOut",
          onComplete: () => coin.destroy()
        });
      }
    }
    stepSimulation(dtSeconds) {
      this.simTime += dtSeconds;
      if (this.itemSprite?.visible) {
        this.itemSprite.y = this.itemBaseY + Math.sin(this.simTime * 2.4) * 3.5;
      }
      const w = this.scale.width;
      const h = this.scale.height * 0.68;
      for (const m of this.dustMotes) {
        m.sprite.x += m.vx * dtSeconds;
        m.sprite.y += m.vy * dtSeconds;
        m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.simTime * 2 + m.phase));
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
        if (m.sprite.y < -10) m.sprite.y = h;
        if (m.sprite.y > h + 10) m.sprite.y = 10;
      }
      if (this.warningGlow) {
        if (gameStore.warningActive) {
          this.warningGlow.setAlpha(0.24 + 0.18 * Math.sin(this.simTime * 7.5));
        } else {
          this.warningGlow.setAlpha(0);
        }
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta, 100) / 1e3;
      this.stepSimulation(dt);
    }
  };

  // src/ui/BoutiqueHUD.ts
  var DIGIT_PLACES = [
    { label: "$100", cents: 1e4 },
    { label: "$10", cents: 1e3 },
    { label: "$1", cents: 100 },
    { label: "10\xA2", cents: 10 },
    { label: "1\xA2", cents: 1 }
  ];
  var BoutiqueHUD = class {
    root;
    onKeyDownBound;
    keyBuffer = "";
    keyBufferTimer = null;
    constructor(root) {
      this.root = root;
      this.onKeyDownBound = (e) => this.handleKeyDown(e);
      window.addEventListener("keydown", this.onKeyDownBound);
      gameStore.on("change", () => this.render());
      this.render();
    }
    getFlipperDigits(cents) {
      const clamped = Math.max(0, Math.min(99999, Math.round(cents)));
      return [
        Math.floor(clamped / 1e4) % 10,
        Math.floor(clamped / 1e3) % 10,
        Math.floor(clamped / 100) % 10,
        Math.floor(clamped / 10) % 10,
        clamped % 10
      ];
    }
    handleKeyDown(e) {
      if (gameStore.screen === "title") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          gameStore.startNewGame();
        }
        return;
      }
      if (gameStore.screen === "day_summary") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          gameStore.startNextDay();
        }
        return;
      }
      if (gameStore.screen === "victory" || gameStore.screen === "gameover") {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          gameStore.startNewGame();
        }
        return;
      }
      if (gameStore.screen !== "playing") return;
      if (gameStore.feedback) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          gameStore.advanceAfterFeedback();
        }
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        gameStore.ringUp();
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        if (gameStore.selectedCardIds.length > 0) {
          gameStore.removeSlot(gameStore.selectedCardIds.length - 1);
        }
        return;
      }
      if (e.key.toLowerCase() === "m") {
        boutiqueAudio.toggleMute();
        this.render();
        return;
      }
      if (/^[0-9.]$/.test(e.key)) {
        this.keyBuffer += e.key;
        if (this.keyBufferTimer !== null) window.clearTimeout(this.keyBufferTimer);
        this.keyBufferTimer = window.setTimeout(() => {
          this.keyBuffer = "";
        }, 1500);
        const parsed = Number.parseFloat(this.keyBuffer);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed < 1e3) {
          gameStore.setFlipperCents(Math.round(parsed * 100));
        }
      }
    }
    render() {
      const snap = gameStore.getSnapshot();
      const muted = boutiqueAudio.isMuted();
      if (snap.screen === "title") {
        this.root.innerHTML = `
        <div class="hud-top">
          <div class="hud-pill day-pill">
            <span class="day-name">Grade 7 Retail Math</span>
          </div>
          <div class="hud-group">
            ${snap.highScore > 0 ? `<div class="hud-pill"><span class="label">Best</span><span class="val">${snap.highScore}</span></div>` : ""}
            <button class="icon-btn interactive" data-action="mute" aria-label="Toggle Sound">${muted ? "SFX: OFF" : "SFX: ON"}</button>
          </div>
        </div>
        <div class="overlay-backdrop">
          <div class="boutique-card title-card">
            <div class="card-kicker">Boutique Street \xB7 Percent Simulator</div>
            <h1 class="card-title">Markup &amp; Discount Bazaar</h1>
            <p class="card-subtitle">
              Chain exact percent-change multiplier cards onto brass price tags, watch the live receipt tape, and dial the register before Clearance Madness drains your margins!
            </p>
            <div class="how-pills">
              <div class="how-pill"><strong>1. Chain Cards</strong>+20% \u2192 \xD7 1.20<br>-20% \u2192 \xD7 0.80</div>
              <div class="how-pill"><strong>2. Read Tape</strong>See why +20% then -20% is \xD7 0.96!</div>
              <div class="how-pill"><strong>3. Ring Up!</strong>Set brass flippers &amp; protect profit.</div>
            </div>
            <button class="btn-primary interactive" data-action="start">OPEN SHOP</button>
          </div>
        </div>
      `;
        this.bindEvents();
        return;
      }
      const order = gameStore.currentOrder;
      const tapeLines = gameStore.computeTapeLines();
      const tapeCents = gameStore.computeTapeCents();
      const estProfit = tapeCents - order.wholesaleCents;
      const digits = this.getFlipperDigits(snap.flipperCents);
      const starsHtml = Array.from(
        { length: snap.maxLives },
        (_, i) => `<span class="${i < snap.lives ? "" : "lost"}">\u2605</span>`
      ).join("");
      const rulesHtml = order.steps.map((step, i) => {
        const cls = step.kind === "discount" ? "decrease" : step.kind === "markup" ? "increase" : "tax";
        const filled = i < gameStore.selectedCardIds.length;
        return `
          <div class="rule-pill ${cls}">
            <span><span class="rule-step-num">${i + 1}.</span> ${step.label}</span>
            <span class="rule-badge">${filled ? "\u2713" : "Step " + (i + 1)}</span>
          </div>
        `;
      }).join("");
      const chainSlotsHtml = order.steps.map((_, i) => {
        const card = gameStore.selectedCards[i];
        return `
          <span class="chain-arrow">\u2192</span>
          <button class="chain-slot interactive ${card ? "filled" : ""}" data-action="remove-slot" data-slot="${i}" title="${card ? "Tap to remove" : "Pick a multiplier card below"}">
            ${card ? card.label : `Slot ${i + 1}`}
          </button>
        `;
      }).join("");
      const cardsHtml = gameStore.deck.map(
        (card) => `
          <button class="mult-card interactive" data-action="pick-card" data-card-id="${card.id}" ${card.used ? "disabled" : ""}>
            <span>${card.label}</span>
          </button>
        `
      ).join("");
      const tapeHtml = tapeLines.map(
        (line, idx) => `
          <div class="receipt-line ${idx > 0 ? "step" : ""}">
            <span>${line.label}</span>
            <span>${formatCents(line.cents)}</span>
          </div>
        `
      ).join("");
      const flippersHtml = DIGIT_PLACES.map((place, idx) => {
        const dot = idx === 3 ? `<span class="flipper-dot">.</span>` : "";
        return `
        ${dot}
        <div class="digit-col">
          <button class="flip-step-btn interactive" data-action="flip" data-place="${place.cents}" data-delta="1" aria-label="Increase ${place.label}">\u25B2</button>
          <div class="digit-drum">${digits[idx]}</div>
          <button class="flip-step-btn interactive" data-action="flip" data-place="${place.cents}" data-delta="-1" aria-label="Decrease ${place.label}">\u25BC</button>
        </div>
      `;
      }).join("");
      const warningHtml = snap.warningActive ? `
        <div class="warning-notice">
          <div class="wn-title">\u26A0 FINANCIAL WARNING NOTICE</div>
          <div class="wn-body">
            ${snap.fundsCents <= 6500 ? `Store funds critically low (${formatCents(snap.fundsCents)})! Exact checkouts required to avoid bankruptcy.` : `Current receipt (${formatCents(tapeCents)}) is below wholesale cost (${formatCents(order.wholesaleCents)})! Check your multipliers.`}
          </div>
        </div>
      ` : "";
      const clearanceHtml = order.clearanceEvent ? `<div class="clearance-banner">\u26A1 CLEARANCE MADNESS \xB7 STACKED COUPONS</div>` : "";
      const feedbackModalHtml = gameStore.feedback ? `
        <div class="overlay-backdrop">
          <div class="feedback-card ${gameStore.feedback.ok ? "ok" : "err"}">
            <h2 class="fb-title ${gameStore.feedback.ok ? "ok" : "err"}">${gameStore.feedback.title}</h2>
            <p class="card-subtitle" style="margin-bottom:6px">${gameStore.feedback.detail}</p>
            <div class="fb-math">${gameStore.feedback.mathBreakdown}</div>
            <div class="fb-insight"><strong>Math Tip:</strong> ${gameStore.feedback.insight}</div>
            <button class="btn-primary emerald interactive" data-action="next-customer">
              ${snap.lives <= 0 || snap.fundsCents <= 0 ? "View Ledger \u2192" : "Next Customer \u2192"}
            </button>
          </div>
        </div>
      ` : "";
      const summaryModalHtml = snap.screen === "day_summary" ? `
          <div class="overlay-backdrop">
            <div class="boutique-card">
              <div class="card-kicker">Shift Complete \xB7 Day ${snap.day} of ${snap.totalDays}</div>
              <h2 class="card-title">${snap.dayTitle} Cleared!</h2>
              <p class="card-subtitle">Your brass register balanced cleanly. Ready for tomorrow's pricing rush?</p>
              <div class="summary-stats">
                <div class="stat-box"><div class="s-lbl">Store Funds</div><div class="s-val">${formatCents(snap.fundsCents)}</div></div>
                <div class="stat-box"><div class="s-lbl">Day Accuracy</div><div class="s-val">${gameStore.dayCorrect}/${snap.ordersInDay}</div></div>
                <div class="stat-box"><div class="s-lbl">Score</div><div class="s-val">${snap.score}</div></div>
                <div class="stat-box"><div class="s-lbl">Best Streak</div><div class="s-val">${snap.bestStreak}\xD7</div></div>
              </div>
              <button class="btn-primary interactive" data-action="next-day">Start Day ${snap.day + 1} \u2192</button>
            </div>
          </div>
        ` : "";
      const endModalHtml = snap.screen === "victory" || snap.screen === "gameover" ? `
          <div class="overlay-backdrop">
            <div class="boutique-card">
              <div class="card-kicker">${snap.screen === "victory" ? "Bazaar Master \xB7 All 3 Days Complete" : snap.fundsCents <= 0 ? "Bankruptcy Notice" : "Shop Closed"}</div>
              <h2 class="card-title">${snap.screen === "victory" ? "Boutique Grand Success!" : "Register Out of Balance"}</h2>
              <p class="card-subtitle">
                ${snap.screen === "victory" ? "You mastered markups, stacked clearance discounts, sales tax, and tips with exact multiplicative factors!" : snap.fundsCents <= 0 ? "Store funds dropped to $0.00 during the pricing rush. Review the multiplier rules and reopen!" : "Shop reputation reached zero after too many miscalculated tags. Reopen and ace every checkout!"}
              </p>
              <div class="summary-stats">
                <div class="stat-box"><div class="s-lbl">Final Score</div><div class="s-val">${snap.score}</div></div>
                <div class="stat-box"><div class="s-lbl">High Score</div><div class="s-val">${snap.highScore}</div></div>
                <div class="stat-box"><div class="s-lbl">Exact Orders</div><div class="s-val">${snap.correctCount}/${snap.totalAttempted}</div></div>
                <div class="stat-box"><div class="s-lbl">Store Funds</div><div class="s-val">${formatCents(snap.fundsCents)}</div></div>
              </div>
              <button class="btn-primary interactive" data-action="restart">Play Again</button>
            </div>
          </div>
        ` : "";
      this.root.innerHTML = `
      <div class="hud-top">
        <div class="hud-group">
          <div class="hud-pill day-pill">
            <span class="day-name">Day ${snap.day}/${snap.totalDays} \xB7 ${snap.dayTitle}</span>
          </div>
          <div class="hud-pill">
            <span class="label">Order</span>
            <span class="val">${snap.orderIndex + 1}/${snap.ordersInDay}</span>
          </div>
        </div>
        <div class="hud-group">
          <div class="hud-pill ${snap.fundsCents <= 6500 ? "danger-pulse" : ""}">
            <span class="label">Funds</span>
            <span class="val">${formatCents(snap.fundsCents)}</span>
          </div>
          <div class="hud-pill">
            <span class="label">Rep</span>
            <span class="stars-wrap">${starsHtml}</span>
          </div>
          <div class="hud-pill">
            <span class="label">Score</span>
            <span class="val">${snap.score}</span>
          </div>
          ${snap.streak >= 2 ? `<div class="hud-pill"><span class="label">Streak</span><span class="val">${snap.streak}\xD7</span></div>` : ""}
          <button class="icon-btn interactive" data-action="mute" aria-label="Toggle Sound">${muted ? "MUTED" : "SFX"}</button>
        </div>
      </div>

      <div class="stage-band">
        <div class="order-ticket interactive">
          ${clearanceHtml}
          <div class="ticket-header">
            <div>
              <div class="ticket-item-name">${order.itemName}</div>
              <div class="ticket-customer">Customer: ${order.customerName}</div>
            </div>
            <div class="ticket-prices">
              <div class="ticket-base">${formatCents(order.baseCents)}</div>
              <div class="ticket-cost">Cost ${formatCents(order.wholesaleCents)}</div>
            </div>
          </div>
          <div class="rule-list">${rulesHtml}</div>
          ${gameStore.nudgeMessage ? `<div style="margin-top:6px;font-size:12px;color:#b82929;font-weight:700;">${gameStore.nudgeMessage}</div>` : ""}
        </div>
        <div>${warningHtml}</div>
      </div>

      <div class="counter-dock interactive">
        <div class="dock-panel">
          <div class="panel-title">
            <span>1. Price-Tag Multiplier Chain</span>
            <button class="mini-link-btn interactive" data-action="clear-chain">Clear</button>
          </div>
          <div class="chain-row">
            <span class="base-chip">${formatCents(order.baseCents)}</span>
            ${chainSlotsHtml}
          </div>
          <div class="cards-grid">${cardsHtml}</div>
        </div>

        <div class="dock-panel">
          <div class="panel-title">
            <span>2. Clean Receipt Tape</span>
            <span style="font-family:SpaceMono,monospace;font-size:11px;">Live Math</span>
          </div>
          <div class="receipt-tape">
            <div class="receipt-lines">
              ${tapeHtml}
              ${gameStore.selectedCardIds.length < order.steps.length ? `<div class="receipt-line muted"><span>Select ${order.steps.length - gameStore.selectedCardIds.length} more card${order.steps.length - gameStore.selectedCardIds.length > 1 ? "s" : ""}...</span><span></span></div>` : ""}
            </div>
            <div>
              <div class="receipt-divider"></div>
              <div class="receipt-total">
                <span>TAPE TOTAL</span>
                <span>${formatCents(tapeCents)}</span>
              </div>
              <div class="receipt-margin ${estProfit >= 0 ? "good" : "bad"}">
                <span>Est. Margin</span>
                <span>${estProfit >= 0 ? "+" : ""}${formatCents(estProfit)}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="dock-panel">
          <div class="panel-title">
            <span>3. Brass Price-Tag Flippers</span>
            <span style="font-family:SpaceMono,monospace;font-size:11px;">${formatCents(snap.flipperCents)}</span>
          </div>
          <div class="flipper-box">
            <span class="flipper-dollar">$</span>
            ${flippersHtml}
          </div>
          <div class="register-actions">
            <button class="btn-sync interactive" data-action="sync-tape">Match Tape</button>
            <button class="btn-ringup interactive" data-action="ring-up">Ring Up!</button>
          </div>
        </div>
      </div>

      ${feedbackModalHtml}
      ${summaryModalHtml}
      ${endModalHtml}
    `;
      this.bindEvents();
    }
    bindEvents() {
      const startBtn = this.root.querySelector('[data-action="start"]');
      if (startBtn) {
        startBtn.addEventListener("click", () => gameStore.startNewGame());
      }
      const restartBtn = this.root.querySelector('[data-action="restart"]');
      if (restartBtn) {
        restartBtn.addEventListener("click", () => gameStore.startNewGame());
      }
      const nextDayBtn = this.root.querySelector('[data-action="next-day"]');
      if (nextDayBtn) {
        nextDayBtn.addEventListener("click", () => gameStore.startNextDay());
      }
      const nextCustomerBtn = this.root.querySelector('[data-action="next-customer"]');
      if (nextCustomerBtn) {
        nextCustomerBtn.addEventListener("click", () => gameStore.advanceAfterFeedback());
      }
      const muteBtn = this.root.querySelector('[data-action="mute"]');
      if (muteBtn) {
        muteBtn.addEventListener("click", () => {
          void boutiqueAudio.initOnGesture();
          boutiqueAudio.toggleMute();
          this.render();
        });
      }
      const clearBtn = this.root.querySelector('[data-action="clear-chain"]');
      if (clearBtn) {
        clearBtn.addEventListener("click", () => gameStore.clearChain());
      }
      const syncBtn = this.root.querySelector('[data-action="sync-tape"]');
      if (syncBtn) {
        syncBtn.addEventListener("click", () => gameStore.syncFlipperToTape());
      }
      const ringBtn = this.root.querySelector('[data-action="ring-up"]');
      if (ringBtn) {
        ringBtn.addEventListener("click", () => gameStore.ringUp());
      }
      this.root.querySelectorAll('[data-action="pick-card"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.cardId;
          if (id) gameStore.selectCardById(id);
        });
      });
      this.root.querySelectorAll('[data-action="remove-slot"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const slot = Number(btn.dataset.slot);
          if (Number.isFinite(slot)) gameStore.removeSlot(slot);
        });
      });
      this.root.querySelectorAll('[data-action="flip"]').forEach((btn) => {
        btn.addEventListener("click", () => {
          const place = Number(btn.dataset.place);
          const delta = Number(btn.dataset.delta);
          if (Number.isFinite(place) && Number.isFinite(delta)) {
            gameStore.adjustFlipperDigit(place, delta);
          }
        });
      });
    }
    destroy() {
      window.removeEventListener("keydown", this.onKeyDownBound);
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
    await gameStore.hydrateRecords();
    const container = document.getElementById("game-container");
    const uiRoot = document.getElementById("ui-root");
    if (!container || !uiRoot) return;
    const scene = new BoutiqueScene();
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: container,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#2b150d",
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      scene: [scene]
    });
    phaserGame.events.once("ready", () => {
      const canvas = phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
    });
    const unlockOnce = () => {
      void boutiqueAudio.initOnGesture();
      window.removeEventListener("pointerdown", unlockOnce);
      window.removeEventListener("keydown", unlockOnce);
    };
    window.addEventListener("pointerdown", unlockOnce, { passive: true });
    window.addEventListener("keydown", unlockOnce, { passive: true });
    new BoutiqueHUD(uiRoot);
    let prevButtons = [];
    const pollGamepad = () => {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      const pad = pads && pads[0];
      if (pad) {
        const aPressed = Boolean(pad.buttons[0]?.pressed);
        const bPressed = Boolean(pad.buttons[1]?.pressed);
        const xPressed = Boolean(pad.buttons[2]?.pressed);
        if (aPressed && !prevButtons[0]) {
          if (gameStore.screen === "title" || gameStore.screen === "victory" || gameStore.screen === "gameover") {
            gameStore.startNewGame();
          } else if (gameStore.screen === "day_summary") {
            gameStore.startNextDay();
          } else if (gameStore.feedback) {
            gameStore.advanceAfterFeedback();
          } else {
            gameStore.ringUp();
          }
        }
        if (xPressed && !prevButtons[2] && gameStore.screen === "playing" && !gameStore.feedback) {
          gameStore.syncFlipperToTape();
        }
        if (bPressed && !prevButtons[1] && gameStore.screen === "playing" && !gameStore.feedback) {
          gameStore.clearChain();
        }
        prevButtons = [aPressed, bPressed, xPressed];
      }
      requestAnimationFrame(pollGamepad);
    };
    requestAnimationFrame(pollGamepad);
    window.game = {
      get state() {
        return gameStore.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        const activeScene = phaserGame.scene.getScene("BoutiqueScene");
        for (let i = 0; i < steps; i++) {
          activeScene?.stepSimulation(dt);
        }
      },
      pause() {
        phaserGame.loop.sleep();
      },
      resume() {
        phaserGame.loop.wake();
      },
      startGame() {
        gameStore.startNewGame();
      },
      selectCard(multiplier) {
        return gameStore.selectCardByMultiplier(multiplier);
      },
      syncFlipper() {
        gameStore.syncFlipperToTape();
      },
      ringUp() {
        gameStore.ringUp();
      },
      nextCustomer() {
        gameStore.advanceAfterFeedback();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVBnaGI4Zi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2RhdGEvb3JkZXJzLnRzIiwgIi4uL3NyYy9lbmdpbmUvZ2FtZVN0b3JlLnRzIiwgIi4uL3NyYy9zY2VuZXMvQm91dGlxdWVTY2VuZS50cyIsICIuLi9zcmMvdWkvQm91dGlxdWVIVUQudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IGJvdXRpcXVlQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdhbWVTdG9yZSB9IGZyb20gJy4vZW5naW5lL2dhbWVTdG9yZSc7XG5pbXBvcnQgeyBCb3V0aXF1ZVNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvQm91dGlxdWVTY2VuZSc7XG5pbXBvcnQgeyBCb3V0aXF1ZUhVRCB9IGZyb20gJy4vdWkvQm91dGlxdWVIVUQnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBjdXJhdGVkIG9mZmxpbmUgT0ZMIGZvbnRzIGJlZm9yZSByZW5kZXJpbmdcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5O1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGZvbnQgbG9hZCByZWplY3Rpb25zXG4gICAgfVxuICB9XG5cbiAgYXdhaXQgZ2FtZVN0b3JlLmh5ZHJhdGVSZWNvcmRzKCk7XG5cbiAgY29uc3QgY29udGFpbmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtY29udGFpbmVyJyk7XG4gIGNvbnN0IHVpUm9vdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd1aS1yb290Jyk7XG4gIGlmICghY29udGFpbmVyIHx8ICF1aVJvb3QpIHJldHVybjtcblxuICBjb25zdCBzY2VuZSA9IG5ldyBCb3V0aXF1ZVNjZW5lKCk7XG5cbiAgY29uc3QgcGhhc2VyR2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiBjb250YWluZXIsXG4gICAgd2lkdGg6IHdpbmRvdy5pbm5lcldpZHRoLFxuICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIGJhY2tncm91bmRDb2xvcjogJyMyYjE1MGQnLFxuICAgIHJlbmRlcjoge1xuICAgICAgYW50aWFsaWFzOiB0cnVlLFxuICAgICAgbWlwbWFwRmlsdGVyOiAnTElORUFSX01JUE1BUF9MSU5FQVInLFxuICAgIH0sXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgc2NlbmU6IFtzY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmV2ZW50cy5vbmNlKCdyZWFkeScsICgpID0+IHtcbiAgICBjb25zdCBjYW52YXMgPSBwaGFzZXJHYW1lLmNhbnZhcztcbiAgICBpZiAoY2FudmFzKSB7XG4gICAgICBjYW52YXMuYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gVW5sb2NrIGF1ZGlvIGNsZWFubHkgb24gZmlyc3QgdXNlciBnZXN0dXJlIGFueXdoZXJlXG4gIGNvbnN0IHVubG9ja09uY2UgPSAoKSA9PiB7XG4gICAgdm9pZCBib3V0aXF1ZUF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB1bmxvY2tPbmNlKTtcbiAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIHVubG9ja09uY2UpO1xuICB9O1xuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCB1bmxvY2tPbmNlLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdW5sb2NrT25jZSwgeyBwYXNzaXZlOiB0cnVlIH0pO1xuXG4gIC8vIE1vdW50IGRpZWdldGljIEJvdXRpcXVlIEhVRFxuICBuZXcgQm91dGlxdWVIVUQodWlSb290KTtcblxuICAvLyBCYXNpYyBoYXJkd2FyZSBnYW1lcGFkIHBvbGxpbmcgZm9yIFN0YXJ0IC8gUmluZyBVcCAvIE5leHRcbiAgbGV0IHByZXZCdXR0b25zOiBib29sZWFuW10gPSBbXTtcbiAgY29uc3QgcG9sbEdhbWVwYWQgPSAoKSA9PiB7XG4gICAgY29uc3QgcGFkcyA9IG5hdmlnYXRvci5nZXRHYW1lcGFkcyA/IG5hdmlnYXRvci5nZXRHYW1lcGFkcygpIDogW107XG4gICAgY29uc3QgcGFkID0gcGFkcyAmJiBwYWRzWzBdO1xuICAgIGlmIChwYWQpIHtcbiAgICAgIGNvbnN0IGFQcmVzc2VkID0gQm9vbGVhbihwYWQuYnV0dG9uc1swXT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBiUHJlc3NlZCA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbMV0/LnByZXNzZWQpO1xuICAgICAgY29uc3QgeFByZXNzZWQgPSBCb29sZWFuKHBhZC5idXR0b25zWzJdPy5wcmVzc2VkKTtcbiAgICAgIGlmIChhUHJlc3NlZCAmJiAhcHJldkJ1dHRvbnNbMF0pIHtcbiAgICAgICAgaWYgKGdhbWVTdG9yZS5zY3JlZW4gPT09ICd0aXRsZScgfHwgZ2FtZVN0b3JlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IGdhbWVTdG9yZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgICAgICBnYW1lU3RvcmUuc3RhcnROZXdHYW1lKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZ2FtZVN0b3JlLnNjcmVlbiA9PT0gJ2RheV9zdW1tYXJ5Jykge1xuICAgICAgICAgIGdhbWVTdG9yZS5zdGFydE5leHREYXkoKTtcbiAgICAgICAgfSBlbHNlIGlmIChnYW1lU3RvcmUuZmVlZGJhY2spIHtcbiAgICAgICAgICBnYW1lU3RvcmUuYWR2YW5jZUFmdGVyRmVlZGJhY2soKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBnYW1lU3RvcmUucmluZ1VwKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICAgIGlmICh4UHJlc3NlZCAmJiAhcHJldkJ1dHRvbnNbMl0gJiYgZ2FtZVN0b3JlLnNjcmVlbiA9PT0gJ3BsYXlpbmcnICYmICFnYW1lU3RvcmUuZmVlZGJhY2spIHtcbiAgICAgICAgZ2FtZVN0b3JlLnN5bmNGbGlwcGVyVG9UYXBlKCk7XG4gICAgICB9XG4gICAgICBpZiAoYlByZXNzZWQgJiYgIXByZXZCdXR0b25zWzFdICYmIGdhbWVTdG9yZS5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhZ2FtZVN0b3JlLmZlZWRiYWNrKSB7XG4gICAgICAgIGdhbWVTdG9yZS5jbGVhckNoYWluKCk7XG4gICAgICB9XG4gICAgICBwcmV2QnV0dG9ucyA9IFthUHJlc3NlZCwgYlByZXNzZWQsIHhQcmVzc2VkXTtcbiAgICB9XG4gICAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHBvbGxHYW1lcGFkKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGluc3BlY3Rpb24gJiBwbGF5dGVzdGluZ1xuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gZ2FtZVN0b3JlLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGNvbnN0IGFjdGl2ZVNjZW5lID0gcGhhc2VyR2FtZS5zY2VuZS5nZXRTY2VuZSgnQm91dGlxdWVTY2VuZScpIGFzIEJvdXRpcXVlU2NlbmUgfCBudWxsO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBzdGVwczsgaSsrKSB7XG4gICAgICAgIGFjdGl2ZVNjZW5lPy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICB9XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIHBoYXNlckdhbWUubG9vcC5zbGVlcCgpO1xuICAgIH0sXG4gICAgcmVzdW1lKCkge1xuICAgICAgcGhhc2VyR2FtZS5sb29wLndha2UoKTtcbiAgICB9LFxuICAgIHN0YXJ0R2FtZSgpIHtcbiAgICAgIGdhbWVTdG9yZS5zdGFydE5ld0dhbWUoKTtcbiAgICB9LFxuICAgIHNlbGVjdENhcmQobXVsdGlwbGllcjogbnVtYmVyKSB7XG4gICAgICByZXR1cm4gZ2FtZVN0b3JlLnNlbGVjdENhcmRCeU11bHRpcGxpZXIobXVsdGlwbGllcik7XG4gICAgfSxcbiAgICBzeW5jRmxpcHBlcigpIHtcbiAgICAgIGdhbWVTdG9yZS5zeW5jRmxpcHBlclRvVGFwZSgpO1xuICAgIH0sXG4gICAgcmluZ1VwKCkge1xuICAgICAgZ2FtZVN0b3JlLnJpbmdVcCgpO1xuICAgIH0sXG4gICAgbmV4dEN1c3RvbWVyKCkge1xuICAgICAgZ2FtZVN0b3JlLmFkdmFuY2VBZnRlckZlZWRiYWNrKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdjYXJkX3NuYXAnXG4gIHwgJ2ZsaXBwZXJfY2xpY2snXG4gIHwgJ3JlZ2lzdGVyX2thY2hpbmcnXG4gIHwgJ3JlY2VpcHRfcHJpbnQnXG4gIHwgJ2N1c3RvbWVyX2hhcHB5J1xuICB8ICdjdXN0b21lcl91cHNldCdcbiAgfCAnd2FybmluZ19iZWxsJ1xuICB8ICdkYXlfY29tcGxldGUnO1xuXG5jb25zdCBUUkFDS1M6IFJlY29yZDxzdHJpbmcsIHN0cmluZz4gPSB7XG4gIGJnbTogJ2Fzc2V0cy9hdWRpby9ib3V0aXF1ZV9iZ20ubXAzJyxcbiAgY2FyZF9zbmFwOiAnYXNzZXRzL2F1ZGlvL2NhcmRfc25hcC53YXYnLFxuICBmbGlwcGVyX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL2ZsaXBwZXJfY2xpY2sud2F2JyxcbiAgcmVnaXN0ZXJfa2FjaGluZzogJ2Fzc2V0cy9hdWRpby9yZWdpc3Rlcl9rYWNoaW5nLndhdicsXG4gIHJlY2VpcHRfcHJpbnQ6ICdhc3NldHMvYXVkaW8vcmVjZWlwdF9wcmludC53YXYnLFxuICBjdXN0b21lcl9oYXBweTogJ2Fzc2V0cy9hdWRpby9jdXN0b21lcl9oYXBweS53YXYnLFxuICBjdXN0b21lcl91cHNldDogJ2Fzc2V0cy9hdWRpby9jdXN0b21lcl91cHNldC53YXYnLFxuICB3YXJuaW5nX2JlbGw6ICdhc3NldHMvYXVkaW8vd2FybmluZ19iZWxsLndhdicsXG4gIGRheV9jb21wbGV0ZTogJ2Fzc2V0cy9hdWRpby9kYXlfY29tcGxldGUud2F2Jyxcbn07XG5cbmNsYXNzIEJvdXRpcXVlQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnbWRiX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDAsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0T25HZXN0dXJlKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCB0aGlzLm1nci51bmxvY2soKTtcbiAgICAgIGlmICghdGhpcy5sb2FkZWQpIHtcbiAgICAgICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgICAgICBhd2FpdCB0aGlzLm1nci5sb2FkKFRSQUNLUyk7XG4gICAgICB9XG4gICAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgICB0aGlzLm1nci5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNiwgZmFkZU1zOiA0NTAgfSk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTYWZlIGZhbGxiYWNrIGluIGhlYWRsZXNzL3Jlc3RyaWN0ZWQgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgcGxheVNmeChrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIGlmICghdGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgdGhpcy5tZ3IucGxheVNmeChrZXksIHtcbiAgICAgICAgdm9sdW1lOiBvcHRzPy52b2x1bWUgPz8gMC43OCxcbiAgICAgICAgaml0dGVyOiBvcHRzPy5qaXR0ZXIgPz8gMC4wNCxcbiAgICAgIH0pO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIGF1ZGlvIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLnRvZ2dsZU11dGUoKTtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxuXG4gIGRpc3Bvc2UoKTogdm9pZCB7XG4gICAgdGhpcy5tZ3IuZGlzcG9zZSgpO1xuICB9XG59XG5cbmV4cG9ydCBjb25zdCBib3V0aXF1ZUF1ZGlvID0gbmV3IEJvdXRpcXVlQXVkaW8oKTtcbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBEYXlDb25maWcsIE11bHRpcGxpZXJDYXJkLCBPcmRlclNwZWMgfSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBDVVNUT01FUl9OQU1FUyA9IFtcbiAgJ0NsYXJhJyxcbiAgJ0FydGh1cicsXG4gICdNYXRlbycsXG4gICdFbGVhbm9yJyxcbl0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjb25zdCBEQVlTOiBEYXlDb25maWdbXSA9IFtcbiAge1xuICAgIGRheTogMSxcbiAgICB0aXRsZTogJ0dyYW5kIE9wZW5pbmcnLFxuICAgIHN1YnRpdGxlOiAnU2luZ2xlLVN0ZXAgTWFya3VwcyAmIERpc2NvdW50cycsXG4gICAgb3JkZXJzOiBbXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDEtbzEnLFxuICAgICAgICBkYXk6IDEsXG4gICAgICAgIGN1c3RvbWVySW5kZXg6IDAsXG4gICAgICAgIGN1c3RvbWVyTmFtZTogJ0NsYXJhJyxcbiAgICAgICAgaXRlbUluZGV4OiAwLFxuICAgICAgICBpdGVtTmFtZTogJ0xlYXRoZXIgU2F0Y2hlbCcsXG4gICAgICAgIGJhc2VDZW50czogNTAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDM0MDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJysyMCUgTWFya3VwJywgcGVyY2VudDogMjAsIG11bHRpcGxpZXI6IDEuMjAsIGtpbmQ6ICdtYXJrdXAnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpc3RyYWN0b3JzOiBbMC4yMCwgMC44MCwgMS4wMiwgMS4yNSwgMC45MF0sXG4gICAgICAgIG1hdGhJbnNpZ2h0OiAnQSArMjAlIG1hcmt1cCBtZWFucyBwYXlpbmcgMTAwJSArIDIwJSA9IDEyMCUsIHdoaWNoIGlzIFx1MDBENyAxLjIwLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QxLW8yJyxcbiAgICAgICAgZGF5OiAxLFxuICAgICAgICBjdXN0b21lckluZGV4OiAxLFxuICAgICAgICBjdXN0b21lck5hbWU6ICdBcnRodXInLFxuICAgICAgICBpdGVtSW5kZXg6IDIsXG4gICAgICAgIGl0ZW1OYW1lOiAnU2lsayBTY2FyZicsXG4gICAgICAgIGJhc2VDZW50czogNDAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDIwMDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJy0yNSUgRmxhc2ggU2FsZScsIHBlcmNlbnQ6IC0yNSwgbXVsdGlwbGllcjogMC43NSwga2luZDogJ2Rpc2NvdW50JyB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXN0cmFjdG9yczogWzAuMjUsIDEuMjUsIDAuODUsIDAuODAsIDAuNzBdLFxuICAgICAgICBtYXRoSW5zaWdodDogJ0EgLTI1JSBkaXNjb3VudCBsZWF2ZXMgMTAwJSAtIDI1JSA9IDc1JSBvZiB0aGUgcHJpY2UsIHNvIG11bHRpcGx5IGJ5IFx1MDBENyAwLjc1LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QxLW8zJyxcbiAgICAgICAgZGF5OiAxLFxuICAgICAgICBjdXN0b21lckluZGV4OiAyLFxuICAgICAgICBjdXN0b21lck5hbWU6ICdNYXRlbycsXG4gICAgICAgIGl0ZW1JbmRleDogMyxcbiAgICAgICAgaXRlbU5hbWU6ICdDZXJhbWljIFRlYXBvdCcsXG4gICAgICAgIGJhc2VDZW50czogNjAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDQwMDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJysxNSUgTWFya3VwJywgcGVyY2VudDogMTUsIG11bHRpcGxpZXI6IDEuMTUsIGtpbmQ6ICdtYXJrdXAnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpc3RyYWN0b3JzOiBbMC4xNSwgMC44NSwgMS41MCwgMS4wNSwgMS4yMF0sXG4gICAgICAgIG1hdGhJbnNpZ2h0OiAnQSArMTUlIG1hcmt1cCBhZGRzIDE1IGh1bmRyZWR0aHM6IDEgKyAwLjE1ID0gXHUwMEQ3IDEuMTUuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDEtbzQnLFxuICAgICAgICBkYXk6IDEsXG4gICAgICAgIGN1c3RvbWVySW5kZXg6IDMsXG4gICAgICAgIGN1c3RvbWVyTmFtZTogJ0VsZWFub3InLFxuICAgICAgICBpdGVtSW5kZXg6IDQsXG4gICAgICAgIGl0ZW1OYW1lOiAnVmVsdmV0IEhhdCcsXG4gICAgICAgIGJhc2VDZW50czogODAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDQyMDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJy0zMCUgU2Vhc29uYWwgT2ZmJywgcGVyY2VudDogLTMwLCBtdWx0aXBsaWVyOiAwLjcwLCBraW5kOiAnZGlzY291bnQnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpc3RyYWN0b3JzOiBbMC4zMCwgMS4zMCwgMC44MCwgMC43NSwgMC42MF0sXG4gICAgICAgIG1hdGhJbnNpZ2h0OiAnVGFraW5nIDMwJSBvZmYgbWVhbnMga2VlcGluZyA3MCUgb2YgdGhlIGJhc2UgcHJpY2UgKFx1MDBENyAwLjcwKS4nLFxuICAgICAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgZGF5OiAyLFxuICAgIHRpdGxlOiAnQm91dGlxdWUgUnVzaCcsXG4gICAgc3VidGl0bGU6ICdDaGFpbmVkIE1hcmt1cHMsIERpc2NvdW50cywgVGF4ICYgVGlwJyxcbiAgICBvcmRlcnM6IFtcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMi1vMScsXG4gICAgICAgIGRheTogMixcbiAgICAgICAgY3VzdG9tZXJJbmRleDogMSxcbiAgICAgICAgY3VzdG9tZXJOYW1lOiAnQXJ0aHVyJyxcbiAgICAgICAgaXRlbUluZGV4OiAxLFxuICAgICAgICBpdGVtTmFtZTogJ0JyYXNzIFBvY2tldCBXYXRjaCcsXG4gICAgICAgIGJhc2VDZW50czogNTAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDM0MDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJysyMCUgTWFya3VwJywgcGVyY2VudDogMjAsIG11bHRpcGxpZXI6IDEuMjAsIGtpbmQ6ICdtYXJrdXAnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJy0yMCUgRGlzY291bnQnLCBwZXJjZW50OiAtMjAsIG11bHRpcGxpZXI6IDAuODAsIGtpbmQ6ICdkaXNjb3VudCcgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlzdHJhY3RvcnM6IFsxLjAwLCAwLjIwLCAxLjAyLCAwLjkwXSxcbiAgICAgICAgbWF0aEluc2lnaHQ6ICdOb3RpY2UhICsyMCUgdGhlbiAtMjAlIGdpdmVzIFx1MDBENyAxLjIwIFx1MDBENyAwLjgwID0gXHUwMEQ3IDAuOTYgKCQ0OC4wMCksIE5PVCBiYWNrIHRvICQ1MC4wMCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMi1vMicsXG4gICAgICAgIGRheTogMixcbiAgICAgICAgY3VzdG9tZXJJbmRleDogMCxcbiAgICAgICAgY3VzdG9tZXJOYW1lOiAnQ2xhcmEnLFxuICAgICAgICBpdGVtSW5kZXg6IDcsXG4gICAgICAgIGl0ZW1OYW1lOiAnQXJ0aXNhbiBQZXJmdW1lJyxcbiAgICAgICAgYmFzZUNlbnRzOiA2MDAwLFxuICAgICAgICB3aG9sZXNhbGVDZW50czogMzIwMCxcbiAgICAgICAgc3RlcHM6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnLTI1JSBTYWxlJywgcGVyY2VudDogLTI1LCBtdWx0aXBsaWVyOiAwLjc1LCBraW5kOiAnZGlzY291bnQnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJys4JSBTYWxlcyBUYXgnLCBwZXJjZW50OiA4LCBtdWx0aXBsaWVyOiAxLjA4LCBraW5kOiAndGF4JyB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXN0cmFjdG9yczogWzEuODAsIDAuMjUsIDAuOTIsIDEuMjVdLFxuICAgICAgICBtYXRoSW5zaWdodDogJys4JSBzYWxlcyB0YXggaXMgXHUwMEQ3IDEuMDggKG5vdCBcdTAwRDcgMS44MCEpLiBDaGFpbmVkOiAkNjAgXHUwMEQ3IDAuNzUgXHUwMEQ3IDEuMDggPSAkNDguNjAuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDItbzMnLFxuICAgICAgICBkYXk6IDIsXG4gICAgICAgIGN1c3RvbWVySW5kZXg6IDMsXG4gICAgICAgIGN1c3RvbWVyTmFtZTogJ0VsZWFub3InLFxuICAgICAgICBpdGVtSW5kZXg6IDUsXG4gICAgICAgIGl0ZW1OYW1lOiAnQnJhc3MgTGFudGVybicsXG4gICAgICAgIGJhc2VDZW50czogODAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDUwMDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJysyNSUgTWFya3VwJywgcGVyY2VudDogMjUsIG11bHRpcGxpZXI6IDEuMjUsIGtpbmQ6ICdtYXJrdXAnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJy0yMCUgQ291cG9uJywgcGVyY2VudDogLTIwLCBtdWx0aXBsaWVyOiAwLjgwLCBraW5kOiAnZGlzY291bnQnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpc3RyYWN0b3JzOiBbMC43NSwgMS4yMCwgMS4wNSwgMC4yMF0sXG4gICAgICAgIG1hdGhJbnNpZ2h0OiAnRnVuIGZhY3Q6ICsyNSUgKFx1MDBENyAxLjI1KSBmb2xsb3dlZCBieSAtMjAlIChcdTAwRDcgMC44MCkgZXF1YWxzIFx1MDBENyAxLjAwIFx1MjAxNCByaWdodCBiYWNrIHRvICQ4MC4wMCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMi1vNCcsXG4gICAgICAgIGRheTogMixcbiAgICAgICAgY3VzdG9tZXJJbmRleDogMixcbiAgICAgICAgY3VzdG9tZXJOYW1lOiAnTWF0ZW8nLFxuICAgICAgICBpdGVtSW5kZXg6IDYsXG4gICAgICAgIGl0ZW1OYW1lOiAnV29vbCBDb2F0JyxcbiAgICAgICAgYmFzZUNlbnRzOiAxMDAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDYyMDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJy0xNSUgTWVtYmVyIE9mZicsIHBlcmNlbnQ6IC0xNSwgbXVsdGlwbGllcjogMC44NSwga2luZDogJ2Rpc2NvdW50JyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICcrMTAlIFNhbGVzIFRheCcsIHBlcmNlbnQ6IDEwLCBtdWx0aXBsaWVyOiAxLjEwLCBraW5kOiAndGF4JyB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXN0cmFjdG9yczogWzAuMTUsIDAuOTUsIDEuMDEsIDAuOTBdLFxuICAgICAgICBtYXRoSW5zaWdodDogJ1NlcXVlbnRpYWwgY2hhbmdlcyBtdWx0aXBseTogXHUwMEQ3IDAuODUgXHUwMEQ3IDEuMTAgPSBcdTAwRDcgMC45MzUgKCQ5My41MCksIG5vdCAtNSUgKCQ5NS4wMCkuJyxcbiAgICAgIH0sXG4gICAgICB7XG4gICAgICAgIGlkOiAnZDItbzUnLFxuICAgICAgICBkYXk6IDIsXG4gICAgICAgIGN1c3RvbWVySW5kZXg6IDAsXG4gICAgICAgIGN1c3RvbWVyTmFtZTogJ0NsYXJhJyxcbiAgICAgICAgaXRlbUluZGV4OiAwLFxuICAgICAgICBpdGVtTmFtZTogJ0xlYXRoZXIgU2F0Y2hlbCcsXG4gICAgICAgIGJhc2VDZW50czogNDAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDI0MDAsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJysyNSUgR2lmdCBXcmFwJywgcGVyY2VudDogMjUsIG11bHRpcGxpZXI6IDEuMjUsIGtpbmQ6ICdtYXJrdXAnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJysxNSUgU2VydmljZSBUaXAnLCBwZXJjZW50OiAxNSwgbXVsdGlwbGllcjogMS4xNSwga2luZDogJ3RpcCcgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlzdHJhY3RvcnM6IFsxLjQwLCAwLjg1LCAwLjc1LCAxLjA1XSxcbiAgICAgICAgbWF0aEluc2lnaHQ6ICdUaXAgYXBwbGllcyB0byB0aGUgbmV3IHN1YnRvdGFsOiAkNDAgXHUwMEQ3IDEuMjUgPSAkNTAsIHRoZW4gJDUwIFx1MDBENyAxLjE1ID0gJDU3LjUwIChub3QgKzQwJSA9ICQ1NikuJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGRheTogMyxcbiAgICB0aXRsZTogJ0NsZWFyYW5jZSBNYWRuZXNzIScsXG4gICAgc3VidGl0bGU6ICdTdGFja2VkIENvdXBvbnMsIFRheCAmIFRpZ2h0IE1hcmdpbnMnLFxuICAgIG9yZGVyczogW1xuICAgICAge1xuICAgICAgICBpZDogJ2QzLW8xJyxcbiAgICAgICAgZGF5OiAzLFxuICAgICAgICBjdXN0b21lckluZGV4OiAzLFxuICAgICAgICBjdXN0b21lck5hbWU6ICdFbGVhbm9yJyxcbiAgICAgICAgaXRlbUluZGV4OiA0LFxuICAgICAgICBpdGVtTmFtZTogJ1ZlbHZldCBIYXQnLFxuICAgICAgICBiYXNlQ2VudHM6IDgwMDAsXG4gICAgICAgIHdob2xlc2FsZUNlbnRzOiA0MjAwLFxuICAgICAgICBjbGVhcmFuY2VFdmVudDogdHJ1ZSxcbiAgICAgICAgc3RlcHM6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnLTI1JSBDbGVhcmFuY2UnLCBwZXJjZW50OiAtMjUsIG11bHRpcGxpZXI6IDAuNzUsIGtpbmQ6ICdkaXNjb3VudCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnLTIwJSBFeHRyYSBDb3Vwb24nLCBwZXJjZW50OiAtMjAsIG11bHRpcGxpZXI6IDAuODAsIGtpbmQ6ICdkaXNjb3VudCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnKzglIFNhbGVzIFRheCcsIHBlcmNlbnQ6IDgsIG11bHRpcGxpZXI6IDEuMDgsIGtpbmQ6ICd0YXgnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpc3RyYWN0b3JzOiBbMC41NSwgMS44MCwgMC40NV0sXG4gICAgICAgIG1hdGhJbnNpZ2h0OiAnU3RhY2tlZCBjb3Vwb25zIG11bHRpcGx5ISAtMjUlIHRoZW4gLTIwJSBpcyBcdTAwRDcgMC43NSBcdTAwRDcgMC44MCA9IFx1MDBENyAwLjYwICg0MCUgb2ZmLCBOT1QgNDUlIG9mZiEpLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QzLW8yJyxcbiAgICAgICAgZGF5OiAzLFxuICAgICAgICBjdXN0b21lckluZGV4OiAyLFxuICAgICAgICBjdXN0b21lck5hbWU6ICdNYXRlbycsXG4gICAgICAgIGl0ZW1JbmRleDogNixcbiAgICAgICAgaXRlbU5hbWU6ICdXb29sIENvYXQnLFxuICAgICAgICBiYXNlQ2VudHM6IDEwMDAwLFxuICAgICAgICB3aG9sZXNhbGVDZW50czogNjAwMCxcbiAgICAgICAgY2xlYXJhbmNlRXZlbnQ6IHRydWUsXG4gICAgICAgIHN0ZXBzOiBbXG4gICAgICAgICAgeyBsYWJlbDogJysyMCUgQm91dGlxdWUgTWFya3VwJywgcGVyY2VudDogMjAsIG11bHRpcGxpZXI6IDEuMjAsIGtpbmQ6ICdtYXJrdXAnIH0sXG4gICAgICAgICAgeyBsYWJlbDogJy0yNSUgRmxhc2ggU2FsZScsIHBlcmNlbnQ6IC0yNSwgbXVsdGlwbGllcjogMC43NSwga2luZDogJ2Rpc2NvdW50JyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICcrNSUgTG9jYWwgVGF4JywgcGVyY2VudDogNSwgbXVsdGlwbGllcjogMS4wNSwga2luZDogJ3RheCcgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlzdHJhY3RvcnM6IFsxLjUwLCAwLjI1LCAxLjAwXSxcbiAgICAgICAgbWF0aEluc2lnaHQ6ICcrNSUgdGF4IGlzIFx1MDBENyAxLjA1IChub3QgXHUwMEQ3IDEuNTApLiBGdWxsIGNoYWluOiAkMTAwIFx1MDBENyAxLjIwIFx1MDBENyAwLjc1IFx1MDBENyAxLjA1ID0gJDk0LjUwLicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QzLW8zJyxcbiAgICAgICAgZGF5OiAzLFxuICAgICAgICBjdXN0b21lckluZGV4OiAxLFxuICAgICAgICBjdXN0b21lck5hbWU6ICdBcnRodXInLFxuICAgICAgICBpdGVtSW5kZXg6IDEsXG4gICAgICAgIGl0ZW1OYW1lOiAnQnJhc3MgUG9ja2V0IFdhdGNoJyxcbiAgICAgICAgYmFzZUNlbnRzOiAxMjAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDY4MDAsXG4gICAgICAgIGNsZWFyYW5jZUV2ZW50OiB0cnVlLFxuICAgICAgICBzdGVwczogW1xuICAgICAgICAgIHsgbGFiZWw6ICctMzAlIENsZWFyYW5jZScsIHBlcmNlbnQ6IC0zMCwgbXVsdGlwbGllcjogMC43MCwga2luZDogJ2Rpc2NvdW50JyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICctMTAlIFZJUCBDb3Vwb24nLCBwZXJjZW50OiAtMTAsIG11bHRpcGxpZXI6IDAuOTAsIGtpbmQ6ICdkaXNjb3VudCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnKzEwJSBTYWxlcyBUYXgnLCBwZXJjZW50OiAxMCwgbXVsdGlwbGllcjogMS4xMCwga2luZDogJ3RheCcgfSxcbiAgICAgICAgXSxcbiAgICAgICAgZGlzdHJhY3RvcnM6IFswLjYwLCAwLjMwLCAxLjAwXSxcbiAgICAgICAgbWF0aEluc2lnaHQ6ICctMTAlIHRoZW4gKzEwJSBkb2VzIG5vdCBjYW5jZWwgb3V0ISBcdTAwRDcgMC43MCBcdTAwRDcgMC45MCBcdTAwRDcgMS4xMCA9IFx1MDBENyAwLjY5MyBcdTIxOTIgJDgzLjE2LicsXG4gICAgICB9LFxuICAgICAge1xuICAgICAgICBpZDogJ2QzLW80JyxcbiAgICAgICAgZGF5OiAzLFxuICAgICAgICBjdXN0b21lckluZGV4OiAwLFxuICAgICAgICBjdXN0b21lck5hbWU6ICdDbGFyYScsXG4gICAgICAgIGl0ZW1JbmRleDogMyxcbiAgICAgICAgaXRlbU5hbWU6ICdDZXJhbWljIFRlYXBvdCcsXG4gICAgICAgIGJhc2VDZW50czogNTAwMCxcbiAgICAgICAgd2hvbGVzYWxlQ2VudHM6IDI2MDAsXG4gICAgICAgIGNsZWFyYW5jZUV2ZW50OiB0cnVlLFxuICAgICAgICBzdGVwczogW1xuICAgICAgICAgIHsgbGFiZWw6ICctMjAlIENsZWFyYW5jZScsIHBlcmNlbnQ6IC0yMCwgbXVsdGlwbGllcjogMC44MCwga2luZDogJ2Rpc2NvdW50JyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICctMjAlIERvb3JidXN0ZXInLCBwZXJjZW50OiAtMjAsIG11bHRpcGxpZXI6IDAuODAsIGtpbmQ6ICdkaXNjb3VudCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnKzE1JSBHaWZ0IFRpcCcsIHBlcmNlbnQ6IDE1LCBtdWx0aXBsaWVyOiAxLjE1LCBraW5kOiAndGlwJyB9LFxuICAgICAgICBdLFxuICAgICAgICBkaXN0cmFjdG9yczogWzAuNjAsIDAuNDAsIDEuMDVdLFxuICAgICAgICBtYXRoSW5zaWdodDogJ1R3byAtMjAlIGNvdXBvbnMgbXVsdGlwbHkgdG8gXHUwMEQ3IDAuNjQgKDM2JSBvZmYsIG5vdCA0MCUgb2ZmKS4gVGhlbiBcdTAwRDcgMS4xNSA9ICQzNi44MCEnLFxuICAgICAgfSxcbiAgICAgIHtcbiAgICAgICAgaWQ6ICdkMy1vNScsXG4gICAgICAgIGRheTogMyxcbiAgICAgICAgY3VzdG9tZXJJbmRleDogMyxcbiAgICAgICAgY3VzdG9tZXJOYW1lOiAnRWxlYW5vcicsXG4gICAgICAgIGl0ZW1JbmRleDogNyxcbiAgICAgICAgaXRlbU5hbWU6ICdBcnRpc2FuIFBlcmZ1bWUnLFxuICAgICAgICBiYXNlQ2VudHM6IDgwMDAsXG4gICAgICAgIHdob2xlc2FsZUNlbnRzOiA0NjAwLFxuICAgICAgICBjbGVhcmFuY2VFdmVudDogdHJ1ZSxcbiAgICAgICAgc3RlcHM6IFtcbiAgICAgICAgICB7IGxhYmVsOiAnKzI1JSBMaW1pdGVkIEVkLicsIHBlcmNlbnQ6IDI1LCBtdWx0aXBsaWVyOiAxLjI1LCBraW5kOiAnbWFya3VwJyB9LFxuICAgICAgICAgIHsgbGFiZWw6ICctMjAlIEZsYXNoIFNhbGUnLCBwZXJjZW50OiAtMjAsIG11bHRpcGxpZXI6IDAuODAsIGtpbmQ6ICdkaXNjb3VudCcgfSxcbiAgICAgICAgICB7IGxhYmVsOiAnKzglIFNhbGVzIFRheCcsIHBlcmNlbnQ6IDgsIG11bHRpcGxpZXI6IDEuMDgsIGtpbmQ6ICd0YXgnIH0sXG4gICAgICAgIF0sXG4gICAgICAgIGRpc3RyYWN0b3JzOiBbMS4xMywgMC43NSwgMS44MF0sXG4gICAgICAgIG1hdGhJbnNpZ2h0OiAnXHUwMEQ3IDEuMjUgXHUwMEQ3IDAuODAgPSBcdTAwRDcgMS4wMCwgbGVhdmluZyAkODAuMDAgYmVmb3JlIHRheCBcdTIwMTQgdGhlbiBcdTAwRDcgMS4wOCBnaXZlcyAkODYuNDAhJyxcbiAgICAgIH0sXG4gICAgXSxcbiAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDZW50cyhjZW50czogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3QgbmVnID0gY2VudHMgPCAwO1xuICBjb25zdCBhYnMgPSBNYXRoLmFicyhNYXRoLnJvdW5kKGNlbnRzKSk7XG4gIGNvbnN0IGRvbGxhcnMgPSBNYXRoLmZsb29yKGFicyAvIDEwMCk7XG4gIGNvbnN0IHJlbSA9IGFicyAlIDEwMDtcbiAgcmV0dXJuIGAke25lZyA/ICctJyA6ICcnfSQke2RvbGxhcnN9LiR7cmVtLnRvU3RyaW5nKCkucGFkU3RhcnQoMiwgJzAnKX1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0TXVsdGlwbGllcihtOiBudW1iZXIpOiBzdHJpbmcge1xuICByZXR1cm4gYFx1MDBENyAke20udG9GaXhlZCgyKX1gO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29tcHV0ZUV4cGVjdGVkQ2VudHMob3JkZXI6IE9yZGVyU3BlYyk6IG51bWJlciB7XG4gIGxldCB2YWwgPSBvcmRlci5iYXNlQ2VudHM7XG4gIGZvciAoY29uc3Qgc3RlcCBvZiBvcmRlci5zdGVwcykge1xuICAgIHZhbCA9IHZhbCAqIHN0ZXAubXVsdGlwbGllcjtcbiAgfVxuICByZXR1cm4gTWF0aC5yb3VuZCh2YWwpO1xufVxuXG4vKiogRGV0ZXJtaW5pc3RpYyBzZWVkZWQgc2h1ZmZsZSBzbyBjYXJkIHBvc2l0aW9ucyBmZWVsIHZhcmllZCB5ZXQgcmVwcm9kdWNpYmxlICovXG5mdW5jdGlvbiBzZWVkZWRTaHVmZmxlPFQ+KGFycjogVFtdLCBzZWVkU3RyOiBzdHJpbmcpOiBUW10ge1xuICBjb25zdCBvdXQgPSBbLi4uYXJyXTtcbiAgbGV0IHNlZWQgPSAwO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHNlZWRTdHIubGVuZ3RoOyBpKyspIHtcbiAgICBzZWVkID0gKHNlZWQgKiAzMSArIHNlZWRTdHIuY2hhckNvZGVBdChpKSkgPj4+IDA7XG4gIH1cbiAgZm9yIChsZXQgaSA9IG91dC5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgc2VlZCA9IChzZWVkICogMTY2NDUyNSArIDEwMTM5MDQyMjMpID4+PiAwO1xuICAgIGNvbnN0IGogPSBzZWVkICUgKGkgKyAxKTtcbiAgICBbb3V0W2ldLCBvdXRbal1dID0gW291dFtqXSwgb3V0W2ldXTtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gYnVpbGRNdWx0aXBsaWVyRGVjayhvcmRlcjogT3JkZXJTcGVjKTogTXVsdGlwbGllckNhcmRbXSB7XG4gIGNvbnN0IHJhdzogbnVtYmVyW10gPSBbXG4gICAgLi4ub3JkZXIuc3RlcHMubWFwKChzKSA9PiBzLm11bHRpcGxpZXIpLFxuICAgIC4uLm9yZGVyLmRpc3RyYWN0b3JzLFxuICBdLnNsaWNlKDAsIDYpO1xuXG4gIGNvbnN0IHNodWZmbGVkID0gc2VlZGVkU2h1ZmZsZShyYXcsIG9yZGVyLmlkKTtcbiAgcmV0dXJuIHNodWZmbGVkLm1hcCgobSwgaWR4KSA9PiB7XG4gICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZCgobSAtIDEpICogMTAwKTtcbiAgICBjb25zdCBoaW50ID0gcGN0ID09PSAwID8gJ25vIGNoYW5nZScgOiBwY3QgPiAwID8gYCske3BjdH0lYCA6IGAke3BjdH0lYDtcbiAgICByZXR1cm4ge1xuICAgICAgaWQ6IGAke29yZGVyLmlkfS1jJHtpZHh9YCxcbiAgICAgIG11bHRpcGxpZXI6IG0sXG4gICAgICBsYWJlbDogZm9ybWF0TXVsdGlwbGllcihtKSxcbiAgICAgIGhpbnQsXG4gICAgICB1c2VkOiBmYWxzZSxcbiAgICB9O1xuICB9KTtcbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7XG4gIERBWVMsXG4gIGJ1aWxkTXVsdGlwbGllckRlY2ssXG4gIGNvbXB1dGVFeHBlY3RlZENlbnRzLFxuICBmb3JtYXRDZW50cyxcbiAgZm9ybWF0TXVsdGlwbGllcixcbn0gZnJvbSAnLi4vZGF0YS9vcmRlcnMnO1xuaW1wb3J0IHtcbiAgQ2hlY2tvdXRGZWVkYmFjayxcbiAgRGF5Q29uZmlnLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgTXVsdGlwbGllckNhcmQsXG4gIE9yZGVyU3BlYyxcbiAgUGVyc2lzdGVkUmVjb3JkcyxcbiAgVGFwZUxpbmUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7IGJvdXRpcXVlQXVkaW8gfSBmcm9tICcuLi9hdWRpbyc7XG5cbmNvbnN0IFNUQVJUSU5HX0ZVTkRTX0NFTlRTID0gMTIwMDA7IC8vICQxMjAuMDBcbmNvbnN0IFdBUk5JTkdfRlVORFNfQ0VOVFMgPSA2NTAwOyAvLyAkNjUuMDAgdHJpZ2dlcnMgYnJhc3MgcmVnaXN0ZXIgd2FybmluZyBub3RpY2VcbmNvbnN0IE1BWF9MSVZFUyA9IDM7XG5cbmNvbnN0IERFRkFVTFRfUkVDT1JEUzogUGVyc2lzdGVkUmVjb3JkcyA9IHtcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxuICBkYXlzQ2xlYXJlZDogMCxcbn07XG5cbmV4cG9ydCBpbnRlcmZhY2UgU3RvcmVFdmVudHMge1xuICBjaGFuZ2U6ICgpID0+IHZvaWQ7XG4gIG9yZGVyQ2hhbmdlZDogKG9yZGVyOiBPcmRlclNwZWMpID0+IHZvaWQ7XG4gIGNoZWNrb3V0UmVzdWx0OiAoZmVlZGJhY2s6IENoZWNrb3V0RmVlZGJhY2spID0+IHZvaWQ7XG4gIHdhcm5pbmdDaGFuZ2VkOiAoYWN0aXZlOiBib29sZWFuKSA9PiB2b2lkO1xuICBzY3JlZW5DaGFuZ2VkOiAoc2NyZWVuOiBHYW1lU2NyZWVuKSA9PiB2b2lkO1xufVxuXG5leHBvcnQgY2xhc3MgR2FtZVN0b3JlIGV4dGVuZHMgRXZlbnRFbWl0dGVyPFN0b3JlRXZlbnRzPiB7XG4gIHNjcmVlbjogR2FtZVNjcmVlbiA9ICd0aXRsZSc7XG4gIGRheUluZGV4ID0gMDsgLy8gMC4uREFZUy5sZW5ndGgtMVxuICBvcmRlckluZGV4ID0gMDtcbiAgZnVuZHNDZW50cyA9IFNUQVJUSU5HX0ZVTkRTX0NFTlRTO1xuICBsaXZlcyA9IE1BWF9MSVZFUztcbiAgc2NvcmUgPSAwO1xuICBzdHJlYWsgPSAwO1xuICBiZXN0U3RyZWFrID0gMDtcbiAgY29ycmVjdENvdW50ID0gMDtcbiAgdG90YWxBdHRlbXB0ZWQgPSAwO1xuICBkYXlDb3JyZWN0ID0gMDtcbiAgZGF5UHJvZml0Q2VudHMgPSAwO1xuXG4gIHJlY29yZHM6IFBlcnNpc3RlZFJlY29yZHMgPSB7IC4uLkRFRkFVTFRfUkVDT1JEUyB9O1xuICBkZWNrOiBNdWx0aXBsaWVyQ2FyZFtdID0gW107XG4gIHNlbGVjdGVkQ2FyZElkczogc3RyaW5nW10gPSBbXTtcbiAgZmxpcHBlckNlbnRzID0gMDtcbiAgZmVlZGJhY2s6IENoZWNrb3V0RmVlZGJhY2sgfCBudWxsID0gbnVsbDtcbiAgbnVkZ2VNZXNzYWdlOiBzdHJpbmcgfCBudWxsID0gbnVsbDtcblxuICBwcml2YXRlIHByZXZXYXJuaW5nID0gZmFsc2U7XG4gIHByaXZhdGUgdW5zdWJzY3JpYmVBdXRvU2F2ZTogKCgpID0+IHZvaWQpIHwgbnVsbCA9IG51bGw7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoKTtcbiAgICB0aGlzLmxvYWRPcmRlcigwLCAwKTtcbiAgfVxuXG4gIGFzeW5jIGh5ZHJhdGVSZWNvcmRzKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBzYXZlZCA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFBlcnNpc3RlZFJlY29yZHM+PignbWRiX3JlY29yZHMnLCBERUZBVUxUX1JFQ09SRFMpO1xuICAgICAgdGhpcy5yZWNvcmRzID0ge1xuICAgICAgICBoaWdoU2NvcmU6IE51bWJlci5pc0Zpbml0ZShzYXZlZD8uaGlnaFNjb3JlKSA/IE51bWJlcihzYXZlZC5oaWdoU2NvcmUpIDogMCxcbiAgICAgICAgYmVzdFN0cmVhazogTnVtYmVyLmlzRmluaXRlKHNhdmVkPy5iZXN0U3RyZWFrKSA/IE51bWJlcihzYXZlZC5iZXN0U3RyZWFrKSA6IDAsXG4gICAgICAgIGRheXNDbGVhcmVkOiBOdW1iZXIuaXNGaW5pdGUoc2F2ZWQ/LmRheXNDbGVhcmVkKSA/IE51bWJlcihzYXZlZC5kYXlzQ2xlYXJlZCkgOiAwLFxuICAgICAgfTtcbiAgICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTYWZlIGZhbGxiYWNrXG4gICAgfVxuXG4gICAgaWYgKCF0aGlzLnVuc3Vic2NyaWJlQXV0b1NhdmUpIHtcbiAgICAgIHRoaXMudW5zdWJzY3JpYmVBdXRvU2F2ZSA9IHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgICAgICgpID0+ICh7IG1kYl9yZWNvcmRzOiB0aGlzLnJlY29yZHMgfSksXG4gICAgICAgIHsgaW50ZXJ2YWxNczogMTUwMDAgfVxuICAgICAgKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBlcnNpc3RSZWNvcmRzKCk6IHZvaWQge1xuICAgIHRoaXMucmVjb3JkcyA9IHtcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgodGhpcy5yZWNvcmRzLmhpZ2hTY29yZSwgdGhpcy5zY29yZSksXG4gICAgICBiZXN0U3RyZWFrOiBNYXRoLm1heCh0aGlzLnJlY29yZHMuYmVzdFN0cmVhaywgdGhpcy5iZXN0U3RyZWFrKSxcbiAgICAgIGRheXNDbGVhcmVkOiBNYXRoLm1heCh0aGlzLnJlY29yZHMuZGF5c0NsZWFyZWQsIHRoaXMuZGF5SW5kZXgpLFxuICAgIH07XG4gICAgdm9pZCBzYXZlU3RhdGUoJ21kYl9yZWNvcmRzJywgdGhpcy5yZWNvcmRzKS5jYXRjaCgoKSA9PiB7fSk7XG4gIH1cblxuICBnZXQgY3VycmVudERheSgpOiBEYXlDb25maWcge1xuICAgIHJldHVybiBEQVlTW01hdGgubWluKHRoaXMuZGF5SW5kZXgsIERBWVMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgZ2V0IGN1cnJlbnRPcmRlcigpOiBPcmRlclNwZWMge1xuICAgIGNvbnN0IG9yZGVycyA9IHRoaXMuY3VycmVudERheS5vcmRlcnM7XG4gICAgcmV0dXJuIG9yZGVyc1tNYXRoLm1pbih0aGlzLm9yZGVySW5kZXgsIG9yZGVycy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBnZXQgc2VsZWN0ZWRDYXJkcygpOiBNdWx0aXBsaWVyQ2FyZFtdIHtcbiAgICByZXR1cm4gdGhpcy5zZWxlY3RlZENhcmRJZHNcbiAgICAgIC5tYXAoKGlkKSA9PiB0aGlzLmRlY2suZmluZCgoYykgPT4gYy5pZCA9PT0gaWQpKVxuICAgICAgLmZpbHRlcigoYyk6IGMgaXMgTXVsdGlwbGllckNhcmQgPT4gQm9vbGVhbihjKSk7XG4gIH1cblxuICBnZXQgZXhwZWN0ZWRDZW50cygpOiBudW1iZXIge1xuICAgIHJldHVybiBjb21wdXRlRXhwZWN0ZWRDZW50cyh0aGlzLmN1cnJlbnRPcmRlcik7XG4gIH1cblxuICBnZXQgd2FybmluZ0FjdGl2ZSgpOiBib29sZWFuIHtcbiAgICBjb25zdCBvcmRlciA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGNvbnN0IGxvd0Z1bmRzID0gdGhpcy5mdW5kc0NlbnRzIDw9IFdBUk5JTkdfRlVORFNfQ0VOVFM7XG4gICAgY29uc3QgdGFwZU1hcmdpbkxvdyA9XG4gICAgICB0aGlzLnNlbGVjdGVkQ2FyZHMubGVuZ3RoID09PSBvcmRlci5zdGVwcy5sZW5ndGggJiZcbiAgICAgIHRoaXMuY29tcHV0ZVRhcGVDZW50cygpIDwgb3JkZXIud2hvbGVzYWxlQ2VudHM7XG4gICAgcmV0dXJuIHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgKGxvd0Z1bmRzIHx8IHRhcGVNYXJnaW5Mb3cpO1xuICB9XG5cbiAgY29tcHV0ZVRhcGVMaW5lcygpOiBUYXBlTGluZVtdIHtcbiAgICBjb25zdCBvcmRlciA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGNvbnN0IGxpbmVzOiBUYXBlTGluZVtdID0gW3sgbGFiZWw6ICdCQVNFIFBSSUNFJywgY2VudHM6IG9yZGVyLmJhc2VDZW50cyB9XTtcbiAgICBsZXQgcnVubmluZyA9IG9yZGVyLmJhc2VDZW50cztcbiAgICBmb3IgKGNvbnN0IGNhcmQgb2YgdGhpcy5zZWxlY3RlZENhcmRzKSB7XG4gICAgICBydW5uaW5nID0gcnVubmluZyAqIGNhcmQubXVsdGlwbGllcjtcbiAgICAgIGxpbmVzLnB1c2goe1xuICAgICAgICBsYWJlbDogYENIQUlOICR7Zm9ybWF0TXVsdGlwbGllcihjYXJkLm11bHRpcGxpZXIpfWAsXG4gICAgICAgIG11bHRpcGxpZXJMYWJlbDogY2FyZC5sYWJlbCxcbiAgICAgICAgY2VudHM6IE1hdGgucm91bmQocnVubmluZyksXG4gICAgICB9KTtcbiAgICB9XG4gICAgcmV0dXJuIGxpbmVzO1xuICB9XG5cbiAgY29tcHV0ZVRhcGVDZW50cygpOiBudW1iZXIge1xuICAgIGNvbnN0IGxpbmVzID0gdGhpcy5jb21wdXRlVGFwZUxpbmVzKCk7XG4gICAgcmV0dXJuIGxpbmVzW2xpbmVzLmxlbmd0aCAtIDFdLmNlbnRzO1xuICB9XG5cbiAgcHJpdmF0ZSBjaGVja1dhcm5pbmdUcmFuc2l0aW9uKCk6IHZvaWQge1xuICAgIGNvbnN0IG5vdyA9IHRoaXMud2FybmluZ0FjdGl2ZTtcbiAgICBpZiAobm93ICYmICF0aGlzLnByZXZXYXJuaW5nKSB7XG4gICAgICBib3V0aXF1ZUF1ZGlvLnBsYXlTZngoJ3dhcm5pbmdfYmVsbCcsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgfVxuICAgIGlmIChub3cgIT09IHRoaXMucHJldldhcm5pbmcpIHtcbiAgICAgIHRoaXMucHJldldhcm5pbmcgPSBub3c7XG4gICAgICB0aGlzLmVtaXQoJ3dhcm5pbmdDaGFuZ2VkJywgbm93KTtcbiAgICB9XG4gIH1cblxuICBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgdm9pZCBib3V0aXF1ZUF1ZGlvLmluaXRPbkdlc3R1cmUoKTtcbiAgICB0aGlzLmRheUluZGV4ID0gMDtcbiAgICB0aGlzLm9yZGVySW5kZXggPSAwO1xuICAgIHRoaXMuZnVuZHNDZW50cyA9IFNUQVJUSU5HX0ZVTkRTX0NFTlRTO1xuICAgIHRoaXMubGl2ZXMgPSBNQVhfTElWRVM7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuYmVzdFN0cmVhayA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMudG90YWxBdHRlbXB0ZWQgPSAwO1xuICAgIHRoaXMuZGF5Q29ycmVjdCA9IDA7XG4gICAgdGhpcy5kYXlQcm9maXRDZW50cyA9IDA7XG4gICAgdGhpcy5mZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5udWRnZU1lc3NhZ2UgPSBudWxsO1xuICAgIHRoaXMucHJldldhcm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLmxvYWRPcmRlcigwLCAwKTtcbiAgICBib3V0aXF1ZUF1ZGlvLnBsYXlTZngoJ3JlZ2lzdGVyX2thY2hpbmcnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICB0aGlzLmVtaXQoJ3NjcmVlbkNoYW5nZWQnLCB0aGlzLnNjcmVlbik7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE9yZGVyKGRheUlkeDogbnVtYmVyLCBvcmRJZHg6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuZGF5SW5kZXggPSBkYXlJZHg7XG4gICAgdGhpcy5vcmRlckluZGV4ID0gb3JkSWR4O1xuICAgIGNvbnN0IG9yZGVyID0gdGhpcy5jdXJyZW50T3JkZXI7XG4gICAgdGhpcy5kZWNrID0gYnVpbGRNdWx0aXBsaWVyRGVjayhvcmRlcik7XG4gICAgdGhpcy5zZWxlY3RlZENhcmRJZHMgPSBbXTtcbiAgICB0aGlzLmZsaXBwZXJDZW50cyA9IG9yZGVyLmJhc2VDZW50cztcbiAgICB0aGlzLmZlZWRiYWNrID0gbnVsbDtcbiAgICB0aGlzLm51ZGdlTWVzc2FnZSA9IG51bGw7XG4gICAgdGhpcy5jaGVja1dhcm5pbmdUcmFuc2l0aW9uKCk7XG4gICAgdGhpcy5lbWl0KCdvcmRlckNoYW5nZWQnLCBvcmRlcik7XG4gICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgfVxuXG4gIHNlbGVjdENhcmRCeUlkKGNhcmRJZDogc3RyaW5nKTogYm9vbGVhbiB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mZWVkYmFjaykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG9yZGVyID0gdGhpcy5jdXJyZW50T3JkZXI7XG4gICAgaWYgKHRoaXMuc2VsZWN0ZWRDYXJkSWRzLmxlbmd0aCA+PSBvcmRlci5zdGVwcy5sZW5ndGgpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5kZWNrLmZpbmQoKGMpID0+IGMuaWQgPT09IGNhcmRJZCAmJiAhYy51c2VkKTtcbiAgICBpZiAoIWNhcmQpIHJldHVybiBmYWxzZTtcblxuICAgIGNhcmQudXNlZCA9IHRydWU7XG4gICAgdGhpcy5zZWxlY3RlZENhcmRJZHMucHVzaChjYXJkLmlkKTtcbiAgICB0aGlzLm51ZGdlTWVzc2FnZSA9IG51bGw7XG4gICAgYm91dGlxdWVBdWRpby5wbGF5U2Z4KCdjYXJkX3NuYXAnKTtcbiAgICBpZiAodGhpcy5zZWxlY3RlZENhcmRJZHMubGVuZ3RoID09PSBvcmRlci5zdGVwcy5sZW5ndGgpIHtcbiAgICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgncmVjZWlwdF9wcmludCcsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgIH1cbiAgICB0aGlzLmNoZWNrV2FybmluZ1RyYW5zaXRpb24oKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgc2VsZWN0Q2FyZEJ5TXVsdGlwbGllcihtdWx0aXBsaWVyOiBudW1iZXIpOiBib29sZWFuIHtcbiAgICBjb25zdCBjYXJkID0gdGhpcy5kZWNrLmZpbmQoXG4gICAgICAoYykgPT4gIWMudXNlZCAmJiBNYXRoLmFicyhjLm11bHRpcGxpZXIgLSBtdWx0aXBsaWVyKSA8IDAuMDAwNVxuICAgICk7XG4gICAgaWYgKCFjYXJkKSByZXR1cm4gZmFsc2U7XG4gICAgcmV0dXJuIHRoaXMuc2VsZWN0Q2FyZEJ5SWQoY2FyZC5pZCk7XG4gIH1cblxuICByZW1vdmVTbG90KHNsb3RJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mZWVkYmFjaykgcmV0dXJuO1xuICAgIGlmIChzbG90SW5kZXggPCAwIHx8IHNsb3RJbmRleCA+PSB0aGlzLnNlbGVjdGVkQ2FyZElkcy5sZW5ndGgpIHJldHVybjtcbiAgICBjb25zdCBbcmVtb3ZlZElkXSA9IHRoaXMuc2VsZWN0ZWRDYXJkSWRzLnNwbGljZShzbG90SW5kZXgsIDEpO1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLmRlY2suZmluZCgoYykgPT4gYy5pZCA9PT0gcmVtb3ZlZElkKTtcbiAgICBpZiAoY2FyZCkgY2FyZC51c2VkID0gZmFsc2U7XG4gICAgdGhpcy5udWRnZU1lc3NhZ2UgPSBudWxsO1xuICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgnZmxpcHBlcl9jbGljaycsIHsgdm9sdW1lOiAwLjY1IH0pO1xuICAgIHRoaXMuY2hlY2tXYXJuaW5nVHJhbnNpdGlvbigpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBjbGVhckNoYWluKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuZmVlZGJhY2spIHJldHVybjtcbiAgICBmb3IgKGNvbnN0IGMgb2YgdGhpcy5kZWNrKSBjLnVzZWQgPSBmYWxzZTtcbiAgICB0aGlzLnNlbGVjdGVkQ2FyZElkcyA9IFtdO1xuICAgIHRoaXMubnVkZ2VNZXNzYWdlID0gbnVsbDtcbiAgICBib3V0aXF1ZUF1ZGlvLnBsYXlTZngoJ2ZsaXBwZXJfY2xpY2snLCB7IHZvbHVtZTogMC42IH0pO1xuICAgIHRoaXMuY2hlY2tXYXJuaW5nVHJhbnNpdGlvbigpO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBhZGp1c3RGbGlwcGVyRGlnaXQocGxhY2VDZW50czogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mZWVkYmFjaykgcmV0dXJuO1xuICAgIGNvbnN0IG5leHQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig5OTk5OSwgdGhpcy5mbGlwcGVyQ2VudHMgKyBwbGFjZUNlbnRzICogZGVsdGEpKTtcbiAgICBpZiAobmV4dCAhPT0gdGhpcy5mbGlwcGVyQ2VudHMpIHtcbiAgICAgIHRoaXMuZmxpcHBlckNlbnRzID0gbmV4dDtcbiAgICAgIHRoaXMubnVkZ2VNZXNzYWdlID0gbnVsbDtcbiAgICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgnZmxpcHBlcl9jbGljaycsIHsgdm9sdW1lOiAwLjU1IH0pO1xuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgICB9XG4gIH1cblxuICBzZXRGbGlwcGVyQ2VudHMoY2VudHM6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMuZmVlZGJhY2spIHJldHVybjtcbiAgICBjb25zdCBjbGFtcGVkID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oOTk5OTksIE1hdGgucm91bmQoY2VudHMpKSk7XG4gICAgdGhpcy5mbGlwcGVyQ2VudHMgPSBjbGFtcGVkO1xuICAgIHRoaXMubnVkZ2VNZXNzYWdlID0gbnVsbDtcbiAgICBib3V0aXF1ZUF1ZGlvLnBsYXlTZngoJ2ZsaXBwZXJfY2xpY2snLCB7IHZvbHVtZTogMC41NSB9KTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgc3luY0ZsaXBwZXJUb1RhcGUoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5mZWVkYmFjaykgcmV0dXJuO1xuICAgIGNvbnN0IHRhcGUgPSB0aGlzLmNvbXB1dGVUYXBlQ2VudHMoKTtcbiAgICB0aGlzLmZsaXBwZXJDZW50cyA9IHRhcGU7XG4gICAgdGhpcy5udWRnZU1lc3NhZ2UgPSBudWxsO1xuICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgnZmxpcHBlcl9jbGljaycsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBwcml2YXRlIG11bHRpcGxpZXJzTWF0Y2hPcmRlcigpOiBib29sZWFuIHtcbiAgICBjb25zdCBvcmRlciA9IHRoaXMuY3VycmVudE9yZGVyO1xuICAgIGlmICh0aGlzLnNlbGVjdGVkQ2FyZHMubGVuZ3RoICE9PSBvcmRlci5zdGVwcy5sZW5ndGgpIHJldHVybiBmYWxzZTtcbiAgICBjb25zdCByZXF1aXJlZCA9IG9yZGVyLnN0ZXBzLm1hcCgocykgPT4gTWF0aC5yb3VuZChzLm11bHRpcGxpZXIgKiAxMDApKS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgY29uc3QgY2hvc2VuID0gdGhpcy5zZWxlY3RlZENhcmRzLm1hcCgoYykgPT4gTWF0aC5yb3VuZChjLm11bHRpcGxpZXIgKiAxMDApKS5zb3J0KChhLCBiKSA9PiBhIC0gYik7XG4gICAgcmV0dXJuIHJlcXVpcmVkLmV2ZXJ5KCh2YWwsIGkpID0+IHZhbCA9PT0gY2hvc2VuW2ldKTtcbiAgfVxuXG4gIHJpbmdVcCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLmZlZWRiYWNrKSByZXR1cm47XG4gICAgY29uc3Qgb3JkZXIgPSB0aGlzLmN1cnJlbnRPcmRlcjtcblxuICAgIC8vIFJlcXVpcmUgYWxsIGNoYWluIHNsb3RzIHRvIGJlIGZpbGxlZCBiZWZvcmUgcmluZ2luZyB1cFxuICAgIGlmICh0aGlzLnNlbGVjdGVkQ2FyZHMubGVuZ3RoIDwgb3JkZXIuc3RlcHMubGVuZ3RoKSB7XG4gICAgICBjb25zdCByZW1haW5pbmcgPSBvcmRlci5zdGVwcy5sZW5ndGggLSB0aGlzLnNlbGVjdGVkQ2FyZHMubGVuZ3RoO1xuICAgICAgdGhpcy5udWRnZU1lc3NhZ2UgPSBgUGxhY2UgJHtyZW1haW5pbmd9IG1vcmUgbXVsdGlwbGllciBjYXJkJHtyZW1haW5pbmcgPiAxID8gJ3MnIDogJyd9IG9udG8gdGhlIHByaWNlLXRhZyBjaGFpbiFgO1xuICAgICAgYm91dGlxdWVBdWRpby5wbGF5U2Z4KCdmbGlwcGVyX2NsaWNrJywgeyB2b2x1bWU6IDAuNjUgfSk7XG4gICAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGV4cGVjdGVkID0gdGhpcy5leHBlY3RlZENlbnRzO1xuICAgIGNvbnN0IG11bHRPayA9IHRoaXMubXVsdGlwbGllcnNNYXRjaE9yZGVyKCk7XG4gICAgY29uc3QgcHJpY2VPayA9IHRoaXMuZmxpcHBlckNlbnRzID09PSBleHBlY3RlZDtcblxuICAgIC8vIEhlbHBmdWwgbnVkZ2UgaWYgbXVsdGlwbGllcnMgYXJlIGV4YWN0IGJ1dCBwbGF5ZXIgaGFzbid0IGZsaXBwZWQgdGhlIGJyYXNzIHByaWNlIHRhZyBmcm9tIGJhc2UgeWV0XG4gICAgaWYgKG11bHRPayAmJiAhcHJpY2VPayAmJiB0aGlzLmZsaXBwZXJDZW50cyA9PT0gb3JkZXIuYmFzZUNlbnRzICYmIGV4cGVjdGVkICE9PSBvcmRlci5iYXNlQ2VudHMpIHtcbiAgICAgIHRoaXMubnVkZ2VNZXNzYWdlID0gYE5vdyBmbGlwIHRoZSBicmFzcyBwcmljZSB0YWcgdG8gJHtmb3JtYXRDZW50cyhleHBlY3RlZCl9IChvciB0YXAgTWF0Y2ggVGFwZSkgYW5kIFJpbmcgVXAhYDtcbiAgICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgnZmxpcHBlcl9jbGljaycsIHsgdm9sdW1lOiAwLjcgfSk7XG4gICAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMudG90YWxBdHRlbXB0ZWQgKz0gMTtcbiAgICBjb25zdCBleHBlY3RlZENoYWluVGV4dCA9IGAke2Zvcm1hdENlbnRzKG9yZGVyLmJhc2VDZW50cyl9ICR7b3JkZXIuc3RlcHNcbiAgICAgIC5tYXAoKHMpID0+IGZvcm1hdE11bHRpcGxpZXIocy5tdWx0aXBsaWVyKSlcbiAgICAgIC5qb2luKCcgJyl9ID0gJHtmb3JtYXRDZW50cyhleHBlY3RlZCl9YDtcblxuICAgIGlmIChtdWx0T2sgJiYgcHJpY2VPaykge1xuICAgICAgdGhpcy5jb3JyZWN0Q291bnQgKz0gMTtcbiAgICAgIHRoaXMuZGF5Q29ycmVjdCArPSAxO1xuICAgICAgdGhpcy5zdHJlYWsgKz0gMTtcbiAgICAgIHRoaXMuYmVzdFN0cmVhayA9IE1hdGgubWF4KHRoaXMuYmVzdFN0cmVhaywgdGhpcy5zdHJlYWspO1xuXG4gICAgICBjb25zdCBiYXNlTWFyZ2luID0gTWF0aC5tYXgoMTIwMCwgZXhwZWN0ZWQgLSBvcmRlci53aG9sZXNhbGVDZW50cyk7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IHRoaXMuc3RyZWFrID4gMSA/ICh0aGlzLnN0cmVhayAtIDEpICogNTAwIDogMDtcbiAgICAgIGNvbnN0IHByb2ZpdEdhaW4gPSBiYXNlTWFyZ2luICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLmZ1bmRzQ2VudHMgKz0gcHJvZml0R2FpbjtcbiAgICAgIHRoaXMuZGF5UHJvZml0Q2VudHMgKz0gcHJvZml0R2FpbjtcbiAgICAgIHRoaXMuc2NvcmUgKz0gTWF0aC5yb3VuZChwcm9maXRHYWluIC8gMTApICsgNTAgKiBvcmRlci5zdGVwcy5sZW5ndGg7XG5cbiAgICAgIHRoaXMuZmVlZGJhY2sgPSB7XG4gICAgICAgIG9rOiB0cnVlLFxuICAgICAgICB0aXRsZTogdGhpcy5zdHJlYWsgPj0gMyA/IGBFeGFjdCBDaGVja291dCEgKCR7dGhpcy5zdHJlYWt9XHUwMEQ3IFN0cmVhayEpYCA6ICdFeGFjdCBDaGVja291dCEnLFxuICAgICAgICBkZXRhaWw6IGAke29yZGVyLmN1c3RvbWVyTmFtZX0gaXMgZGVsaWdodGVkISBTdG9yZSBwcm9maXQgKyR7Zm9ybWF0Q2VudHMocHJvZml0R2Fpbil9YCxcbiAgICAgICAgbWF0aEJyZWFrZG93bjogZXhwZWN0ZWRDaGFpblRleHQsXG4gICAgICAgIGluc2lnaHQ6IG9yZGVyLm1hdGhJbnNpZ2h0LFxuICAgICAgICBwcm9maXREZWx0YUNlbnRzOiBwcm9maXRHYWluLFxuICAgICAgICBleHBlY3RlZENlbnRzOiBleHBlY3RlZCxcbiAgICAgICAgZW50ZXJlZENlbnRzOiB0aGlzLmZsaXBwZXJDZW50cyxcbiAgICAgIH07XG5cbiAgICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgncmVnaXN0ZXJfa2FjaGluZycpO1xuICAgICAgYm91dGlxdWVBdWRpby5wbGF5U2Z4KCdjdXN0b21lcl9oYXBweScsIHsgdm9sdW1lOiAwLjcyIH0pO1xuICAgICAgdGhpcy5wZXJzaXN0UmVjb3JkcygpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgICAgY29uc3QgcGVuYWx0eSA9IG9yZGVyLmNsZWFyYW5jZUV2ZW50ID8gNDAwMCA6IDMwMDA7XG4gICAgICB0aGlzLmZ1bmRzQ2VudHMgPSBNYXRoLm1heCgwLCB0aGlzLmZ1bmRzQ2VudHMgLSBwZW5hbHR5KTtcbiAgICAgIHRoaXMuZGF5UHJvZml0Q2VudHMgLT0gcGVuYWx0eTtcblxuICAgICAgY29uc3QgcmVhc29uID0gIW11bHRPa1xuICAgICAgICA/IGBXcm9uZyBtdWx0aXBsaWVyIGNhcmQgY2hhaW4gKCR7dGhpcy5zZWxlY3RlZENhcmRzLm1hcCgoYykgPT4gYy5sYWJlbCkuam9pbignICcpfSkuYFxuICAgICAgICA6IGBSZWdpc3RlciBwcmljZSAke2Zvcm1hdENlbnRzKHRoaXMuZmxpcHBlckNlbnRzKX0gZGlkIG5vdCBtYXRjaCAke2Zvcm1hdENlbnRzKGV4cGVjdGVkKX0uYDtcblxuICAgICAgdGhpcy5mZWVkYmFjayA9IHtcbiAgICAgICAgb2s6IGZhbHNlLFxuICAgICAgICB0aXRsZTogb3JkZXIuY2xlYXJhbmNlRXZlbnQgPyAnTWFyZ2luIEJsZWVkICYgVXBzZXQgQ3VzdG9tZXIhJyA6ICdNaXNjYWxjdWxhdGVkIFByaWNlIScsXG4gICAgICAgIGRldGFpbDogYCR7cmVhc29ufSBTdG9yZSBsb3N0ICR7Zm9ybWF0Q2VudHMocGVuYWx0eSl9ICYgMSByZXB1dGF0aW9uIHN0YXIuYCxcbiAgICAgICAgbWF0aEJyZWFrZG93bjogYEV4YWN0IG1hdGg6ICR7ZXhwZWN0ZWRDaGFpblRleHR9YCxcbiAgICAgICAgaW5zaWdodDogb3JkZXIubWF0aEluc2lnaHQsXG4gICAgICAgIHByb2ZpdERlbHRhQ2VudHM6IC1wZW5hbHR5LFxuICAgICAgICBleHBlY3RlZENlbnRzOiBleHBlY3RlZCxcbiAgICAgICAgZW50ZXJlZENlbnRzOiB0aGlzLmZsaXBwZXJDZW50cyxcbiAgICAgIH07XG5cbiAgICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgnY3VzdG9tZXJfdXBzZXQnKTtcbiAgICAgIGlmICh0aGlzLmZ1bmRzQ2VudHMgPD0gV0FSTklOR19GVU5EU19DRU5UUykge1xuICAgICAgICBib3V0aXF1ZUF1ZGlvLnBsYXlTZngoJ3dhcm5pbmdfYmVsbCcsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuY2hlY2tXYXJuaW5nVHJhbnNpdGlvbigpO1xuICAgIHRoaXMuZW1pdCgnY2hlY2tvdXRSZXN1bHQnLCB0aGlzLmZlZWRiYWNrKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgYWR2YW5jZUFmdGVyRmVlZGJhY2soKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuZmVlZGJhY2spIHJldHVybjtcblxuICAgIGlmICh0aGlzLmxpdmVzIDw9IDAgfHwgdGhpcy5mdW5kc0NlbnRzIDw9IDApIHtcbiAgICAgIHRoaXMuZmVlZGJhY2sgPSBudWxsO1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5wZXJzaXN0UmVjb3JkcygpO1xuICAgICAgdGhpcy5lbWl0KCdzY3JlZW5DaGFuZ2VkJywgdGhpcy5zY3JlZW4pO1xuICAgICAgdGhpcy5lbWl0KCdjaGFuZ2UnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0T3JkID0gdGhpcy5vcmRlckluZGV4ICsgMTtcbiAgICBpZiAobmV4dE9yZCA8IHRoaXMuY3VycmVudERheS5vcmRlcnMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRPcmRlcih0aGlzLmRheUluZGV4LCBuZXh0T3JkKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBDb21wbGV0ZWQgYWxsIG9yZGVycyBpbiB0aGlzIGRheSFcbiAgICB0aGlzLmZlZWRiYWNrID0gbnVsbDtcbiAgICBib3V0aXF1ZUF1ZGlvLnBsYXlTZngoJ2RheV9jb21wbGV0ZScpO1xuICAgIGlmICh0aGlzLmRheUluZGV4ICsgMSA+PSBEQVlTLmxlbmd0aCkge1xuICAgICAgdGhpcy5yZWNvcmRzLmRheXNDbGVhcmVkID0gTWF0aC5tYXgodGhpcy5yZWNvcmRzLmRheXNDbGVhcmVkLCBEQVlTLmxlbmd0aCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIHRoaXMucGVyc2lzdFJlY29yZHMoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5yZWNvcmRzLmRheXNDbGVhcmVkID0gTWF0aC5tYXgodGhpcy5yZWNvcmRzLmRheXNDbGVhcmVkLCB0aGlzLmRheUluZGV4ICsgMSk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdkYXlfc3VtbWFyeSc7XG4gICAgICB0aGlzLnBlcnNpc3RSZWNvcmRzKCk7XG4gICAgfVxuICAgIHRoaXMuZW1pdCgnc2NyZWVuQ2hhbmdlZCcsIHRoaXMuc2NyZWVuKTtcbiAgICB0aGlzLmVtaXQoJ2NoYW5nZScpO1xuICB9XG5cbiAgc3RhcnROZXh0RGF5KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ2RheV9zdW1tYXJ5JykgcmV0dXJuO1xuICAgIGNvbnN0IG5leHREYXkgPSBNYXRoLm1pbihEQVlTLmxlbmd0aCAtIDEsIHRoaXMuZGF5SW5kZXggKyAxKTtcbiAgICB0aGlzLmRheUNvcnJlY3QgPSAwO1xuICAgIHRoaXMuZGF5UHJvZml0Q2VudHMgPSAwO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubG9hZE9yZGVyKG5leHREYXksIDApO1xuICAgIGJvdXRpcXVlQXVkaW8ucGxheVNmeCgncmVnaXN0ZXJfa2FjaGluZycsIHsgdm9sdW1lOiAwLjYgfSk7XG4gICAgdGhpcy5lbWl0KCdzY3JlZW5DaGFuZ2VkJywgdGhpcy5zY3JlZW4pO1xuICAgIHRoaXMuZW1pdCgnY2hhbmdlJyk7XG4gIH1cblxuICBnZXRTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBkYXk6IHRoaXMuZGF5SW5kZXggKyAxLFxuICAgICAgdG90YWxEYXlzOiBEQVlTLmxlbmd0aCxcbiAgICAgIGRheVRpdGxlOiB0aGlzLmN1cnJlbnREYXkudGl0bGUsXG4gICAgICBvcmRlckluZGV4OiB0aGlzLm9yZGVySW5kZXgsXG4gICAgICBvcmRlcnNJbkRheTogdGhpcy5jdXJyZW50RGF5Lm9yZGVycy5sZW5ndGgsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgbWF4TGl2ZXM6IE1BWF9MSVZFUyxcbiAgICAgIGZ1bmRzQ2VudHM6IHRoaXMuZnVuZHNDZW50cyxcbiAgICAgIHdhcm5pbmdBY3RpdmU6IHRoaXMud2FybmluZ0FjdGl2ZSxcbiAgICAgIHN0cmVhazogdGhpcy5zdHJlYWssXG4gICAgICBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWssXG4gICAgICBjb3JyZWN0Q291bnQ6IHRoaXMuY29ycmVjdENvdW50LFxuICAgICAgdG90YWxBdHRlbXB0ZWQ6IHRoaXMudG90YWxBdHRlbXB0ZWQsXG4gICAgICBoaWdoU2NvcmU6IE1hdGgubWF4KHRoaXMucmVjb3Jkcy5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpLFxuICAgICAgZmxpcHBlckNlbnRzOiB0aGlzLmZsaXBwZXJDZW50cyxcbiAgICAgIHRhcGVDZW50czogdGhpcy5jb21wdXRlVGFwZUNlbnRzKCksXG4gICAgICBleHBlY3RlZENlbnRzOiB0aGlzLmV4cGVjdGVkQ2VudHMsXG4gICAgICBzZWxlY3RlZE11bHRpcGxpZXJzOiB0aGlzLnNlbGVjdGVkQ2FyZHMubWFwKChjKSA9PiBjLm11bHRpcGxpZXIpLFxuICAgICAgYXdhaXRpbmdOZXh0OiBCb29sZWFuKHRoaXMuZmVlZGJhY2spLFxuICAgICAgcGxheWVyOiB7XG4gICAgICAgIHg6IDAsXG4gICAgICAgIHk6IDAsXG4gICAgICAgIGZ1bmRzOiB0aGlzLmZ1bmRzQ2VudHMgLyAxMDAsXG4gICAgICAgIHJlcHV0YXRpb246IHRoaXMubGl2ZXMsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVTdG9yZSA9IG5ldyBHYW1lU3RvcmUoKTtcbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBnYW1lU3RvcmUgfSBmcm9tICcuLi9lbmdpbmUvZ2FtZVN0b3JlJztcbmltcG9ydCB7IENoZWNrb3V0RmVlZGJhY2ssIEdhbWVTY3JlZW4sIE9yZGVyU3BlYyB9IGZyb20gJy4uL3R5cGVzJztcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIEJvdXRpcXVlU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGN1c3RvbWVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBpdGVtU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLlNwcml0ZTtcbiAgcHJpdmF0ZSBpdGVtUGVkZXN0YWwhOiBQaGFzZXIuR2FtZU9iamVjdHMuRWxsaXBzZTtcbiAgcHJpdmF0ZSByZWdpc3RlclNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzaG9wa2VlcGVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHdhcm5pbmdHbG93ITogUGhhc2VyLkdhbWVPYmplY3RzLkVsbGlwc2U7XG4gIHByaXZhdGUgZHVzdE1vdGVzOiBEdXN0TW90ZVtdID0gW107XG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgY3VzdG9tZXJCYXNlWSA9IDA7XG4gIHByaXZhdGUgaXRlbUJhc2VZID0gMDtcblxuICBwcml2YXRlIG9uUmVzaXplQm91bmQ/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25PcmRlckJvdW5kPzogKG9yZGVyOiBPcmRlclNwZWMpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25DaGVja291dEJvdW5kPzogKGZiOiBDaGVja291dEZlZWRiYWNrKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uU2NyZWVuQm91bmQ/OiAoc2NyZWVuOiBHYW1lU2NyZWVuKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uV2FybmluZ0JvdW5kPzogKGFjdGl2ZTogYm9vbGVhbikgPT4gdm9pZDtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICBzdXBlcih7IGtleTogJ0JvdXRpcXVlU2NlbmUnIH0pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMudGV4dHVyZXMuZXhpc3RzKCdib3V0aXF1ZV9iZycpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JvdXRpcXVlX2JnJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9ib3V0aXF1ZV9iZy5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnc2hvcGtlZXBlcicpKSB7XG4gICAgICB0aGlzLmxvYWQuaW1hZ2UoJ3Nob3BrZWVwZXInLCAnYXNzZXRzL3Nwcml0ZXMvc2hvcGtlZXBlci5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnYnJhc3NfcmVnaXN0ZXInKSkge1xuICAgICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc19yZWdpc3RlcicsICdhc3NldHMvc3ByaXRlcy9icmFzc19yZWdpc3Rlci5wbmcnKTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnY3VzdG9tZXJzJykpIHtcbiAgICAgIHRoaXMubG9hZC5zcHJpdGVzaGVldCgnY3VzdG9tZXJzJywgJ2Fzc2V0cy9zcHJpdGVzL2N1c3RvbWVyc19zaGVldF80eDEucG5nJywge1xuICAgICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICAgIGZyYW1lSGVpZ2h0OiA1MTIsXG4gICAgICB9KTtcbiAgICB9XG4gICAgaWYgKCF0aGlzLnRleHR1cmVzLmV4aXN0cygnaXRlbXMnKSkge1xuICAgICAgdGhpcy5sb2FkLnNwcml0ZXNoZWV0KCdpdGVtcycsICdhc3NldHMvc3ByaXRlcy9pdGVtc19zaGVldF80eDIucG5nJywge1xuICAgICAgICBmcmFtZVdpZHRoOiA1MTIsXG4gICAgICAgIGZyYW1lSGVpZ2h0OiA1MTIsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5zaW1UaW1lID0gMDtcbiAgICB0aGlzLmR1c3RNb3RlcyA9IFtdO1xuXG4gICAgLy8gQmFja2dyb3VuZFxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYm91dGlxdWVfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gU3VidGxlIHdhcm0gc3VubGl0IGR1c3QgbW90ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE4OyBpKyspIHtcbiAgICAgIGNvbnN0IG1vdGUgPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKFxuICAgICAgICAgIFBoYXNlci5NYXRoLkJldHdlZW4oNDAsIE1hdGgubWF4KDEwMCwgdGhpcy5zY2FsZS53aWR0aCAtIDQwKSksXG4gICAgICAgICAgUGhhc2VyLk1hdGguQmV0d2VlbigzMCwgTWF0aC5tYXgoODAsIE1hdGguZmxvb3IodGhpcy5zY2FsZS5oZWlnaHQgKiAwLjY1KSkpLFxuICAgICAgICAgIFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxLjUsIDMuNiksXG4gICAgICAgICAgMHhmZmU2YTMsXG4gICAgICAgICAgMC4zNVxuICAgICAgICApXG4gICAgICAgIC5zZXREZXB0aCgyKTtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IG1vdGUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTYsIDgpLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC00LCA0KSxcbiAgICAgICAgYmFzZUFscGhhOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4xOCwgMC40NSksXG4gICAgICAgIHBoYXNlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMCwgTWF0aC5QSSAqIDIpLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ3VzdG9tZXIgc3RhbmRpbmcgYXQgY2VudGVyLWxlZnQgb2YgY291bnRlclxuICAgIHRoaXMuY3VzdG9tZXJTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLnNwcml0ZSgwLCAwLCAnY3VzdG9tZXJzJywgZ2FtZVN0b3JlLmN1cnJlbnRPcmRlci5jdXN0b21lckluZGV4KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyBTaG9wa2VlcGVyIHNob3duIHdhcm1seSBvbiB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLnNob3BrZWVwZXJTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdzaG9wa2VlcGVyJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDUpO1xuXG4gICAgLy8gVmVsdmV0L3NoYWRvdyBwZWRlc3RhbCBmb3IgYm91dGlxdWUgaXRlbVxuICAgIHRoaXMuaXRlbVBlZGVzdGFsID0gdGhpcy5hZGRcbiAgICAgIC5lbGxpcHNlKDAsIDAsIDEyMCwgMjYsIDB4MmExNDBhLCAwLjQyKVxuICAgICAgLnNldERlcHRoKDUpO1xuXG4gICAgLy8gRmVhdHVyZWQgYm91dGlxdWUgaXRlbSBvbiBjb3VudGVyXG4gICAgdGhpcy5pdGVtU3ByaXRlID0gdGhpcy5hZGRcbiAgICAgIC5zcHJpdGUoMCwgMCwgJ2l0ZW1zJywgZ2FtZVN0b3JlLmN1cnJlbnRPcmRlci5pdGVtSW5kZXgpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC44NSlcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIC8vIFJlZCB3YXJuaW5nIGF1cmEgYmVoaW5kIGNhc2ggcmVnaXN0ZXJcbiAgICB0aGlzLndhcm5pbmdHbG93ID0gdGhpcy5hZGRcbiAgICAgIC5lbGxpcHNlKDAsIDAsIDIyMCwgMjAwLCAweGVmNDQ0NCwgMClcbiAgICAgIC5zZXREZXB0aCg0KTtcblxuICAgIC8vIE9ybmF0ZSBicmFzcyBjYXNoIHJlZ2lzdGVyIG9uIHJpZ2h0IHNpZGUgb2YgY291bnRlclxuICAgIHRoaXMucmVnaXN0ZXJTcHJpdGUgPSB0aGlzLmFkZFxuICAgICAgLmltYWdlKDAsIDAsICdicmFzc19yZWdpc3RlcicpXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCg2KTtcblxuICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuICAgIHRoaXMuc3luY1Zpc2liaWxpdHlGb3JTY3JlZW4oZ2FtZVN0b3JlLnNjcmVlbik7XG5cbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5vbk9yZGVyQm91bmQgPSAob3JkZXI6IE9yZGVyU3BlYykgPT4ge1xuICAgICAgdGhpcy5wcmVzZW50T3JkZXIob3JkZXIpO1xuICAgIH07XG4gICAgZ2FtZVN0b3JlLm9uKCdvcmRlckNoYW5nZWQnLCB0aGlzLm9uT3JkZXJCb3VuZCk7XG5cbiAgICB0aGlzLm9uQ2hlY2tvdXRCb3VuZCA9IChmYjogQ2hlY2tvdXRGZWVkYmFjaykgPT4ge1xuICAgICAgdGhpcy5wbGF5Q2hlY2tvdXRSZWFjdGlvbihmYi5vayk7XG4gICAgfTtcbiAgICBnYW1lU3RvcmUub24oJ2NoZWNrb3V0UmVzdWx0JywgdGhpcy5vbkNoZWNrb3V0Qm91bmQpO1xuXG4gICAgdGhpcy5vblNjcmVlbkJvdW5kID0gKHNjcmVlbjogR2FtZVNjcmVlbikgPT4ge1xuICAgICAgdGhpcy5zeW5jVmlzaWJpbGl0eUZvclNjcmVlbihzY3JlZW4pO1xuICAgIH07XG4gICAgZ2FtZVN0b3JlLm9uKCdzY3JlZW5DaGFuZ2VkJywgdGhpcy5vblNjcmVlbkJvdW5kKTtcblxuICAgIHRoaXMub25XYXJuaW5nQm91bmQgPSAoKSA9PiB7XG4gICAgICAvLyBIYW5kbGVkIHNtb290aGx5IGluIHVwZGF0ZSgpXG4gICAgfTtcbiAgICBnYW1lU3RvcmUub24oJ3dhcm5pbmdDaGFuZ2VkJywgdGhpcy5vbldhcm5pbmdCb3VuZCk7XG5cbiAgICB0aGlzLmV2ZW50cy5vbmNlKCdzaHV0ZG93bicsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLm9uUmVzaXplQm91bmQpIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgaWYgKHRoaXMub25PcmRlckJvdW5kKSBnYW1lU3RvcmUub2ZmKCdvcmRlckNoYW5nZWQnLCB0aGlzLm9uT3JkZXJCb3VuZCk7XG4gICAgICBpZiAodGhpcy5vbkNoZWNrb3V0Qm91bmQpIGdhbWVTdG9yZS5vZmYoJ2NoZWNrb3V0UmVzdWx0JywgdGhpcy5vbkNoZWNrb3V0Qm91bmQpO1xuICAgICAgaWYgKHRoaXMub25TY3JlZW5Cb3VuZCkgZ2FtZVN0b3JlLm9mZignc2NyZWVuQ2hhbmdlZCcsIHRoaXMub25TY3JlZW5Cb3VuZCk7XG4gICAgICBpZiAodGhpcy5vbldhcm5pbmdCb3VuZCkgZ2FtZVN0b3JlLm9mZignd2FybmluZ0NoYW5nZWQnLCB0aGlzLm9uV2FybmluZ0JvdW5kKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgbGF5b3V0U2NlbmUodzogbnVtYmVyLCBoOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgY29uc3QgY29tcGFjdCA9IGggPCA1MDAgfHwgdyA8IDkwMDtcbiAgICBjb25zdCBpc1RpdGxlID0gZ2FtZVN0b3JlLnNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICAvLyBTZWF0IGNoYXJhY3RlcnMgJiBwcm9wcyBkaXJlY3RseSBvbiB0aGUgbWFob2dhbnkgY291bnRlciAodGl0bGUpIG9yIGNvdW50ZXIgZG9jayByaW0gKHBsYXlpbmcpXG4gICAgY29uc3QgY291bnRlclkgPSBpc1RpdGxlXG4gICAgICA/IGggKiAwLjgwXG4gICAgICA6IGNvbXBhY3RcbiAgICAgICAgPyBoICogMC41MzVcbiAgICAgICAgOiBoICogMC43MjU7XG5cbiAgICBjb25zdCBjaGFyU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgoaCAqIChjb21wYWN0ID8gMC4zNiA6IDAuNDIpKSAvIDUxMiwgMC4yNCwgMC43NCk7XG4gICAgY29uc3QgaXRlbVNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoKGggKiAoY29tcGFjdCA/IDAuMjUgOiAwLjI5KSkgLyA1MTIsIDAuMTgsIDAuNTIpO1xuICAgIGNvbnN0IHJlZ1NjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAoKGggKiAoY29tcGFjdCA/IDAuMzQgOiAwLjM5KSkgLyA1MTIsIDAuMjIsIDAuNjYpO1xuXG4gICAgLy8gUG9zaXRpb24gQ3VzdG9tZXIgY2VudGVyLWlzaCAobGVhdmluZyBsZWZ0IHNpZGUgb3BlbiBmb3IgT3JkZXIgVGlja2V0KVxuICAgIHRoaXMuY3VzdG9tZXJCYXNlWSA9IGNvdW50ZXJZICsgMTQgKiBjaGFyU2NhbGU7XG4gICAgdGhpcy5jdXN0b21lclNwcml0ZVxuICAgICAgLnNldFBvc2l0aW9uKHcgKiAoY29tcGFjdCA/IDAuNDggOiAwLjQ1KSwgdGhpcy5jdXN0b21lckJhc2VZKVxuICAgICAgLnNldFNjYWxlKGNoYXJTY2FsZSk7XG5cbiAgICAvLyBTaG9wa2VlcGVyIHN0YW5kcyB3ZWxjb21pbmdseSBiZWhpbmQgdGhlIG1haG9nYW55IGNvdW50ZXIgb24gdGl0bGUgc2NyZWVuXG4gICAgdGhpcy5zaG9wa2VlcGVyU3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24odyAqIDAuMjMsIGNvdW50ZXJZICsgMTYgKiBjaGFyU2NhbGUpXG4gICAgICAuc2V0U2NhbGUoY2hhclNjYWxlICogMS4wNCk7XG5cbiAgICAvLyBGZWF0dXJlZCBpdGVtIHNpdHMgb24gdGhlIGNvdW50ZXIgYmV0d2VlbiBjdXN0b21lciBhbmQgcmVnaXN0ZXJcbiAgICB0aGlzLml0ZW1CYXNlWSA9IGNvdW50ZXJZIC0gMjtcbiAgICBjb25zdCBpdGVtWCA9IHcgKiAoY29tcGFjdCA/IDAuNjMgOiAwLjYwKTtcbiAgICB0aGlzLml0ZW1QZWRlc3RhbFxuICAgICAgLnNldFBvc2l0aW9uKGl0ZW1YLCB0aGlzLml0ZW1CYXNlWSAtIDQpXG4gICAgICAuc2V0RGlzcGxheVNpemUoMjMwICogaXRlbVNjYWxlLCA0MiAqIGl0ZW1TY2FsZSk7XG4gICAgdGhpcy5pdGVtU3ByaXRlXG4gICAgICAuc2V0UG9zaXRpb24oaXRlbVgsIHRoaXMuaXRlbUJhc2VZKVxuICAgICAgLnNldFNjYWxlKGl0ZW1TY2FsZSk7XG5cbiAgICAvLyBCcmFzcyBjYXNoIHJlZ2lzdGVyIHNpdHMgZmlybWx5IG9uIHRoZSByaWdodCBzaWRlIG9mIHRoZSBjb3VudGVyXG4gICAgY29uc3QgcmVnWCA9IHcgKiAoY29tcGFjdCA/IDAuODMgOiAwLjgxKTtcbiAgICBjb25zdCByZWdZID0gY291bnRlclkgKyAxMiAqIHJlZ1NjYWxlO1xuICAgIHRoaXMucmVnaXN0ZXJTcHJpdGUuc2V0UG9zaXRpb24ocmVnWCwgcmVnWSkuc2V0U2NhbGUocmVnU2NhbGUpO1xuICAgIHRoaXMud2FybmluZ0dsb3dcbiAgICAgIC5zZXRQb3NpdGlvbihyZWdYLCByZWdZIC0gMTkwICogcmVnU2NhbGUpXG4gICAgICAuc2V0RGlzcGxheVNpemUoMzYwICogcmVnU2NhbGUsIDMyMCAqIHJlZ1NjYWxlKTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY1Zpc2liaWxpdHlGb3JTY3JlZW4oc2NyZWVuOiBHYW1lU2NyZWVuKTogdm9pZCB7XG4gICAgY29uc3QgaXNUaXRsZSA9IHNjcmVlbiA9PT0gJ3RpdGxlJztcbiAgICB0aGlzLnNob3BrZWVwZXJTcHJpdGUuc2V0VmlzaWJsZShpc1RpdGxlKTtcbiAgICB0aGlzLmN1c3RvbWVyU3ByaXRlLnNldFZpc2libGUoIWlzVGl0bGUpO1xuICAgIHRoaXMuaXRlbVNwcml0ZS5zZXRWaXNpYmxlKCFpc1RpdGxlKTtcbiAgICB0aGlzLml0ZW1QZWRlc3RhbC5zZXRWaXNpYmxlKCFpc1RpdGxlKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgfVxuXG4gIHByaXZhdGUgcHJlc2VudE9yZGVyKG9yZGVyOiBPcmRlclNwZWMpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VzdG9tZXJTcHJpdGUgfHwgIXRoaXMuaXRlbVNwcml0ZSkgcmV0dXJuO1xuICAgIHRoaXMuY3VzdG9tZXJTcHJpdGUuc2V0RnJhbWUob3JkZXIuY3VzdG9tZXJJbmRleCAlIDQpO1xuICAgIHRoaXMuaXRlbVNwcml0ZS5zZXRGcmFtZShvcmRlci5pdGVtSW5kZXggJSA4KTtcblxuICAgIC8vIEdlbnRsZSBib3VuY2UtaW4gZW50cmFuY2VcbiAgICB0aGlzLnR3ZWVucy5raWxsVHdlZW5zT2YodGhpcy5jdXN0b21lclNwcml0ZSk7XG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuaXRlbVNwcml0ZSk7XG5cbiAgICB0aGlzLmN1c3RvbWVyU3ByaXRlLnNldEFscGhhKDAuMik7XG4gICAgdGhpcy5jdXN0b21lclNwcml0ZS5zZXRZKHRoaXMuY3VzdG9tZXJCYXNlWSArIDE4KTtcbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5jdXN0b21lclNwcml0ZSxcbiAgICAgIGFscGhhOiAxLFxuICAgICAgeTogdGhpcy5jdXN0b21lckJhc2VZLFxuICAgICAgZHVyYXRpb246IDI4MCxcbiAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgIH0pO1xuXG4gICAgY29uc3QgdGFyZ2V0U2NhbGUgPSB0aGlzLml0ZW1TcHJpdGUuc2NhbGVYO1xuICAgIHRoaXMuaXRlbVNwcml0ZS5zZXRTY2FsZSh0YXJnZXRTY2FsZSAqIDAuNzIpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiB0aGlzLml0ZW1TcHJpdGUsXG4gICAgICBzY2FsZVg6IHRhcmdldFNjYWxlLFxuICAgICAgc2NhbGVZOiB0YXJnZXRTY2FsZSxcbiAgICAgIGR1cmF0aW9uOiAzMDAsXG4gICAgICBlYXNlOiAnQmFjay5lYXNlT3V0JyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheUNoZWNrb3V0UmVhY3Rpb24ob2s6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuY3VzdG9tZXJTcHJpdGUgfHwgIXRoaXMucmVnaXN0ZXJTcHJpdGUpIHJldHVybjtcblxuICAgIGlmIChvaykge1xuICAgICAgLy8gQ3VzdG9tZXIgaGFwcHkgaG9wXG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmN1c3RvbWVyU3ByaXRlLFxuICAgICAgICB5OiB0aGlzLmN1c3RvbWVyQmFzZVkgLSAxNixcbiAgICAgICAgZHVyYXRpb246IDE0MCxcbiAgICAgICAgeW95bzogdHJ1ZSxcbiAgICAgICAgcmVwZWF0OiAxLFxuICAgICAgICBlYXNlOiAnUXVhZC5lYXNlT3V0JyxcbiAgICAgIH0pO1xuXG4gICAgICAvLyBSZWdpc3RlciBjZWxlYnJhdG9yeSBwb3BcbiAgICAgIGNvbnN0IHJlZ1NjYWxlID0gdGhpcy5yZWdpc3RlclNwcml0ZS5zY2FsZVg7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLnJlZ2lzdGVyU3ByaXRlLFxuICAgICAgICBzY2FsZVg6IHJlZ1NjYWxlICogMS4wNyxcbiAgICAgICAgc2NhbGVZOiByZWdTY2FsZSAqIDEuMDcsXG4gICAgICAgIGR1cmF0aW9uOiAxMTAsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIGVhc2U6ICdRdWFkLmVhc2VPdXQnLFxuICAgICAgfSk7XG5cbiAgICAgIC8vIEdvbGQgY29pbiBidXJzdCBhcm91bmQgcmVnaXN0ZXIgJiBpdGVtXG4gICAgICB0aGlzLnNwYXduR29sZEJ1cnN0KHRoaXMucmVnaXN0ZXJTcHJpdGUueCwgdGhpcy5yZWdpc3RlclNwcml0ZS55IC0gOTAsIDE0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gVXBzZXQgaG9yaXpvbnRhbCBzaGFrZVxuICAgICAgY29uc3QgYmFzZVggPSB0aGlzLmN1c3RvbWVyU3ByaXRlLng7XG4gICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICB0YXJnZXRzOiB0aGlzLmN1c3RvbWVyU3ByaXRlLFxuICAgICAgICB4OiBiYXNlWCAtIDEwLFxuICAgICAgICBkdXJhdGlvbjogNTUsXG4gICAgICAgIHlveW86IHRydWUsXG4gICAgICAgIHJlcGVhdDogMyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gdGhpcy5jdXN0b21lclNwcml0ZS5zZXRYKGJhc2VYKSxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5jdXN0b21lclNwcml0ZS5zZXRUaW50KDB4ZmY5OTk5KTtcbiAgICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgzNDAsICgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuY3VzdG9tZXJTcHJpdGU/LmFjdGl2ZSkgdGhpcy5jdXN0b21lclNwcml0ZS5jbGVhclRpbnQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Hb2xkQnVyc3QoeDogbnVtYmVyLCB5OiBudW1iZXIsIGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IGNvdW50OyBpKyspIHtcbiAgICAgIGNvbnN0IGNvaW4gPSB0aGlzLmFkZFxuICAgICAgICAuY2lyY2xlKHgsIHksIFBoYXNlci5NYXRoLkJldHdlZW4oNCwgNyksIGkgJSAyID09PSAwID8gMHhmMGNhNmQgOiAweGQ1YTM0MiwgMSlcbiAgICAgICAgLnNldFN0cm9rZVN0eWxlKDEuNSwgMHg3YzUzMTEpXG4gICAgICAgIC5zZXREZXB0aCgxMik7XG4gICAgICBjb25zdCBhbmdsZSA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtTWF0aC5QSSAqIDAuOTIsIC1NYXRoLlBJICogMC4wOCk7XG4gICAgICBjb25zdCBkaXN0ID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDU1LCAxMzApO1xuICAgICAgdGhpcy50d2VlbnMuYWRkKHtcbiAgICAgICAgdGFyZ2V0czogY29pbixcbiAgICAgICAgeDogeCArIE1hdGguY29zKGFuZ2xlKSAqIGRpc3QsXG4gICAgICAgIHk6IHkgKyBNYXRoLnNpbihhbmdsZSkgKiBkaXN0IC0gMTAsXG4gICAgICAgIGFscGhhOiAwLFxuICAgICAgICBzY2FsZTogMC40LFxuICAgICAgICBkdXJhdGlvbjogUGhhc2VyLk1hdGguQmV0d2Vlbig0ODAsIDc2MCksXG4gICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgb25Db21wbGV0ZTogKCkgPT4gY29pbi5kZXN0cm95KCksXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBzdGVwU2ltdWxhdGlvbihkdFNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuc2ltVGltZSArPSBkdFNlY29uZHM7XG5cbiAgICAvLyBHZW50bGUgaXRlbSBmbG9hdFxuICAgIGlmICh0aGlzLml0ZW1TcHJpdGU/LnZpc2libGUpIHtcbiAgICAgIHRoaXMuaXRlbVNwcml0ZS55ID0gdGhpcy5pdGVtQmFzZVkgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjQpICogMy41O1xuICAgIH1cblxuICAgIC8vIFN1bmxpdCBkdXN0IG1vdGVzIGRyaWZ0XG4gICAgY29uc3QgdyA9IHRoaXMuc2NhbGUud2lkdGg7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0ICogMC42ODtcbiAgICBmb3IgKGNvbnN0IG0gb2YgdGhpcy5kdXN0TW90ZXMpIHtcbiAgICAgIG0uc3ByaXRlLnggKz0gbS52eCAqIGR0U2Vjb25kcztcbiAgICAgIG0uc3ByaXRlLnkgKz0gbS52eSAqIGR0U2Vjb25kcztcbiAgICAgIG0uc3ByaXRlLmFscGhhID0gbS5iYXNlQWxwaGEgKiAoMC42NSArIDAuMzUgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjAgKyBtLnBoYXNlKSk7XG4gICAgICBpZiAobS5zcHJpdGUueCA8IC0xMCkgbS5zcHJpdGUueCA9IHcgKyAxMDtcbiAgICAgIGlmIChtLnNwcml0ZS54ID4gdyArIDEwKSBtLnNwcml0ZS54ID0gLTEwO1xuICAgICAgaWYgKG0uc3ByaXRlLnkgPCAtMTApIG0uc3ByaXRlLnkgPSBoO1xuICAgICAgaWYgKG0uc3ByaXRlLnkgPiBoICsgMTApIG0uc3ByaXRlLnkgPSAxMDtcbiAgICB9XG5cbiAgICAvLyBQdWxzaW5nIGZpbmFuY2lhbCB3YXJuaW5nIGF1cmEgb24gY2FzaCByZWdpc3RlclxuICAgIGlmICh0aGlzLndhcm5pbmdHbG93KSB7XG4gICAgICBpZiAoZ2FtZVN0b3JlLndhcm5pbmdBY3RpdmUpIHtcbiAgICAgICAgdGhpcy53YXJuaW5nR2xvdy5zZXRBbHBoYSgwLjI0ICsgMC4xOCAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDcuNSkpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy53YXJuaW5nR2xvdy5zZXRBbHBoYSgwKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEsIDEwMCkgLyAxMDAwO1xuICAgIHRoaXMuc3RlcFNpbXVsYXRpb24oZHQpO1xuICB9XG59XG4iLCAiaW1wb3J0IHsgYm91dGlxdWVBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IGZvcm1hdENlbnRzIH0gZnJvbSAnLi4vZGF0YS9vcmRlcnMnO1xuaW1wb3J0IHsgZ2FtZVN0b3JlIH0gZnJvbSAnLi4vZW5naW5lL2dhbWVTdG9yZSc7XG5cbmNvbnN0IERJR0lUX1BMQUNFUyA9IFtcbiAgeyBsYWJlbDogJyQxMDAnLCBjZW50czogMTAwMDAgfSxcbiAgeyBsYWJlbDogJyQxMCcsIGNlbnRzOiAxMDAwIH0sXG4gIHsgbGFiZWw6ICckMScsIGNlbnRzOiAxMDAgfSxcbiAgeyBsYWJlbDogJzEwXHUwMEEyJywgY2VudHM6IDEwIH0sXG4gIHsgbGFiZWw6ICcxXHUwMEEyJywgY2VudHM6IDEgfSxcbl0gYXMgY29uc3Q7XG5cbmV4cG9ydCBjbGFzcyBCb3V0aXF1ZUhVRCB7XG4gIHByaXZhdGUgcm9vdDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgb25LZXlEb3duQm91bmQ6IChlOiBLZXlib2FyZEV2ZW50KSA9PiB2b2lkO1xuICBwcml2YXRlIGtleUJ1ZmZlciA9ICcnO1xuICBwcml2YXRlIGtleUJ1ZmZlclRpbWVyOiBudW1iZXIgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCkge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5vbktleURvd25Cb3VuZCA9IChlOiBLZXlib2FyZEV2ZW50KSA9PiB0aGlzLmhhbmRsZUtleURvd24oZSk7XG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCB0aGlzLm9uS2V5RG93bkJvdW5kKTtcblxuICAgIGdhbWVTdG9yZS5vbignY2hhbmdlJywgKCkgPT4gdGhpcy5yZW5kZXIoKSk7XG4gICAgdGhpcy5yZW5kZXIoKTtcbiAgfVxuXG4gIHByaXZhdGUgZ2V0RmxpcHBlckRpZ2l0cyhjZW50czogbnVtYmVyKTogbnVtYmVyW10ge1xuICAgIGNvbnN0IGNsYW1wZWQgPSBNYXRoLm1heCgwLCBNYXRoLm1pbig5OTk5OSwgTWF0aC5yb3VuZChjZW50cykpKTtcbiAgICByZXR1cm4gW1xuICAgICAgTWF0aC5mbG9vcihjbGFtcGVkIC8gMTAwMDApICUgMTAsXG4gICAgICBNYXRoLmZsb29yKGNsYW1wZWQgLyAxMDAwKSAlIDEwLFxuICAgICAgTWF0aC5mbG9vcihjbGFtcGVkIC8gMTAwKSAlIDEwLFxuICAgICAgTWF0aC5mbG9vcihjbGFtcGVkIC8gMTApICUgMTAsXG4gICAgICBjbGFtcGVkICUgMTAsXG4gICAgXTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2V5RG93bihlOiBLZXlib2FyZEV2ZW50KTogdm9pZCB7XG4gICAgaWYgKGdhbWVTdG9yZS5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZ2FtZVN0b3JlLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChnYW1lU3RvcmUuc2NyZWVuID09PSAnZGF5X3N1bW1hcnknKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIGdhbWVTdG9yZS5zdGFydE5leHREYXkoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAoZ2FtZVN0b3JlLnNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IGdhbWVTdG9yZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZ2FtZVN0b3JlLnN0YXJ0TmV3R2FtZSgpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChnYW1lU3RvcmUuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmIChnYW1lU3RvcmUuZmVlZGJhY2spIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgZ2FtZVN0b3JlLmFkdmFuY2VBZnRlckZlZWRiYWNrKCk7XG4gICAgICB9XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBnYW1lU3RvcmUucmluZ1VwKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKGUua2V5ID09PSAnQmFja3NwYWNlJykge1xuICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgaWYgKGdhbWVTdG9yZS5zZWxlY3RlZENhcmRJZHMubGVuZ3RoID4gMCkge1xuICAgICAgICBnYW1lU3RvcmUucmVtb3ZlU2xvdChnYW1lU3RvcmUuc2VsZWN0ZWRDYXJkSWRzLmxlbmd0aCAtIDEpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnbScpIHtcbiAgICAgIGJvdXRpcXVlQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEaXJlY3QgbnVtZXJpYyB0eXBpbmcgb250byBicmFzcyBwcmljZS10YWcgZmxpcHBlcnMgKGUuZy4sIHR5cGluZyBcIjQ4LjAwXCIgb3IgXCI0ODAwXCIpXG4gICAgaWYgKC9eWzAtOS5dJC8udGVzdChlLmtleSkpIHtcbiAgICAgIHRoaXMua2V5QnVmZmVyICs9IGUua2V5O1xuICAgICAgaWYgKHRoaXMua2V5QnVmZmVyVGltZXIgIT09IG51bGwpIHdpbmRvdy5jbGVhclRpbWVvdXQodGhpcy5rZXlCdWZmZXJUaW1lcik7XG4gICAgICB0aGlzLmtleUJ1ZmZlclRpbWVyID0gd2luZG93LnNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICB0aGlzLmtleUJ1ZmZlciA9ICcnO1xuICAgICAgfSwgMTUwMCk7XG5cbiAgICAgIGNvbnN0IHBhcnNlZCA9IE51bWJlci5wYXJzZUZsb2F0KHRoaXMua2V5QnVmZmVyKTtcbiAgICAgIGlmIChOdW1iZXIuaXNGaW5pdGUocGFyc2VkKSAmJiBwYXJzZWQgPj0gMCAmJiBwYXJzZWQgPCAxMDAwKSB7XG4gICAgICAgIGdhbWVTdG9yZS5zZXRGbGlwcGVyQ2VudHMoTWF0aC5yb3VuZChwYXJzZWQgKiAxMDApKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZW5kZXIoKTogdm9pZCB7XG4gICAgY29uc3Qgc25hcCA9IGdhbWVTdG9yZS5nZXRTbmFwc2hvdCgpO1xuICAgIGNvbnN0IG11dGVkID0gYm91dGlxdWVBdWRpby5pc011dGVkKCk7XG5cbiAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtdG9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsIGRheS1waWxsXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRheS1uYW1lXCI+R3JhZGUgNyBSZXRhaWwgTWF0aDwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgICAke3NuYXAuaGlnaFNjb3JlID4gMCA/IGA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj48c3BhbiBjbGFzcz1cImxhYmVsXCI+QmVzdDwvc3Bhbj48c3BhbiBjbGFzcz1cInZhbFwiPiR7c25hcC5oaWdoU2NvcmV9PC9zcGFuPjwvZGl2PmAgOiAnJ31cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0biBpbnRlcmFjdGl2ZVwiIGRhdGEtYWN0aW9uPVwibXV0ZVwiIGFyaWEtbGFiZWw9XCJUb2dnbGUgU291bmRcIj4ke211dGVkID8gJ1NGWDogT0ZGJyA6ICdTRlg6IE9OJ308L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJvdmVybGF5LWJhY2tkcm9wXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImJvdXRpcXVlLWNhcmQgdGl0bGUtY2FyZFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQta2lja2VyXCI+Qm91dGlxdWUgU3RyZWV0IFx1MDBCNyBQZXJjZW50IFNpbXVsYXRvcjwvZGl2PlxuICAgICAgICAgICAgPGgxIGNsYXNzPVwiY2FyZC10aXRsZVwiPk1hcmt1cCAmYW1wOyBEaXNjb3VudCBCYXphYXI8L2gxPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJjYXJkLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICAgIENoYWluIGV4YWN0IHBlcmNlbnQtY2hhbmdlIG11bHRpcGxpZXIgY2FyZHMgb250byBicmFzcyBwcmljZSB0YWdzLCB3YXRjaCB0aGUgbGl2ZSByZWNlaXB0IHRhcGUsIGFuZCBkaWFsIHRoZSByZWdpc3RlciBiZWZvcmUgQ2xlYXJhbmNlIE1hZG5lc3MgZHJhaW5zIHlvdXIgbWFyZ2lucyFcbiAgICAgICAgICAgIDwvcD5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJob3ctcGlsbHNcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhvdy1waWxsXCI+PHN0cm9uZz4xLiBDaGFpbiBDYXJkczwvc3Ryb25nPisyMCUgXHUyMTkyIFx1MDBENyAxLjIwPGJyPi0yMCUgXHUyMTkyIFx1MDBENyAwLjgwPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJob3ctcGlsbFwiPjxzdHJvbmc+Mi4gUmVhZCBUYXBlPC9zdHJvbmc+U2VlIHdoeSArMjAlIHRoZW4gLTIwJSBpcyBcdTAwRDcgMC45NiE8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImhvdy1waWxsXCI+PHN0cm9uZz4zLiBSaW5nIFVwITwvc3Ryb25nPlNldCBicmFzcyBmbGlwcGVycyAmYW1wOyBwcm90ZWN0IHByb2ZpdC48L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5IGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJzdGFydFwiPk9QRU4gU0hPUDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGA7XG4gICAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBjb25zdCBvcmRlciA9IGdhbWVTdG9yZS5jdXJyZW50T3JkZXI7XG4gICAgY29uc3QgdGFwZUxpbmVzID0gZ2FtZVN0b3JlLmNvbXB1dGVUYXBlTGluZXMoKTtcbiAgICBjb25zdCB0YXBlQ2VudHMgPSBnYW1lU3RvcmUuY29tcHV0ZVRhcGVDZW50cygpO1xuICAgIGNvbnN0IGVzdFByb2ZpdCA9IHRhcGVDZW50cyAtIG9yZGVyLndob2xlc2FsZUNlbnRzO1xuICAgIGNvbnN0IGRpZ2l0cyA9IHRoaXMuZ2V0RmxpcHBlckRpZ2l0cyhzbmFwLmZsaXBwZXJDZW50cyk7XG5cbiAgICBjb25zdCBzdGFyc0h0bWwgPSBBcnJheS5mcm9tKHsgbGVuZ3RoOiBzbmFwLm1heExpdmVzIH0sIChfLCBpKSA9PlxuICAgICAgYDxzcGFuIGNsYXNzPVwiJHtpIDwgc25hcC5saXZlcyA/ICcnIDogJ2xvc3QnfVwiPlx1MjYwNTwvc3Bhbj5gXG4gICAgKS5qb2luKCcnKTtcblxuICAgIGNvbnN0IHJ1bGVzSHRtbCA9IG9yZGVyLnN0ZXBzXG4gICAgICAubWFwKChzdGVwLCBpKSA9PiB7XG4gICAgICAgIGNvbnN0IGNscyA9XG4gICAgICAgICAgc3RlcC5raW5kID09PSAnZGlzY291bnQnXG4gICAgICAgICAgICA/ICdkZWNyZWFzZSdcbiAgICAgICAgICAgIDogc3RlcC5raW5kID09PSAnbWFya3VwJ1xuICAgICAgICAgICAgICA/ICdpbmNyZWFzZSdcbiAgICAgICAgICAgICAgOiAndGF4JztcbiAgICAgICAgY29uc3QgZmlsbGVkID0gaSA8IGdhbWVTdG9yZS5zZWxlY3RlZENhcmRJZHMubGVuZ3RoO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJydWxlLXBpbGwgJHtjbHN9XCI+XG4gICAgICAgICAgICA8c3Bhbj48c3BhbiBjbGFzcz1cInJ1bGUtc3RlcC1udW1cIj4ke2kgKyAxfS48L3NwYW4+ICR7c3RlcC5sYWJlbH08L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInJ1bGUtYmFkZ2VcIj4ke2ZpbGxlZCA/ICdcdTI3MTMnIDogJ1N0ZXAgJyArIChpICsgMSl9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKTtcblxuICAgIGNvbnN0IGNoYWluU2xvdHNIdG1sID0gb3JkZXIuc3RlcHNcbiAgICAgIC5tYXAoKF8sIGkpID0+IHtcbiAgICAgICAgY29uc3QgY2FyZCA9IGdhbWVTdG9yZS5zZWxlY3RlZENhcmRzW2ldO1xuICAgICAgICByZXR1cm4gYFxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiY2hhaW4tYXJyb3dcIj5cdTIxOTI8L3NwYW4+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImNoYWluLXNsb3QgaW50ZXJhY3RpdmUgJHtjYXJkID8gJ2ZpbGxlZCcgOiAnJ31cIiBkYXRhLWFjdGlvbj1cInJlbW92ZS1zbG90XCIgZGF0YS1zbG90PVwiJHtpfVwiIHRpdGxlPVwiJHtjYXJkID8gJ1RhcCB0byByZW1vdmUnIDogJ1BpY2sgYSBtdWx0aXBsaWVyIGNhcmQgYmVsb3cnfVwiPlxuICAgICAgICAgICAgJHtjYXJkID8gY2FyZC5sYWJlbCA6IGBTbG90ICR7aSArIDF9YH1cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYDtcbiAgICAgIH0pXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBjYXJkc0h0bWwgPSBnYW1lU3RvcmUuZGVja1xuICAgICAgLm1hcChcbiAgICAgICAgKGNhcmQpID0+IGBcbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwibXVsdC1jYXJkIGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJwaWNrLWNhcmRcIiBkYXRhLWNhcmQtaWQ9XCIke2NhcmQuaWR9XCIgJHtjYXJkLnVzZWQgPyAnZGlzYWJsZWQnIDogJyd9PlxuICAgICAgICAgICAgPHNwYW4+JHtjYXJkLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgYFxuICAgICAgKVxuICAgICAgLmpvaW4oJycpO1xuXG4gICAgY29uc3QgdGFwZUh0bWwgPSB0YXBlTGluZXNcbiAgICAgIC5tYXAoXG4gICAgICAgIChsaW5lLCBpZHgpID0+IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVjZWlwdC1saW5lICR7aWR4ID4gMCA/ICdzdGVwJyA6ICcnfVwiPlxuICAgICAgICAgICAgPHNwYW4+JHtsaW5lLmxhYmVsfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPiR7Zm9ybWF0Q2VudHMobGluZS5jZW50cyl9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgXG4gICAgICApXG4gICAgICAuam9pbignJyk7XG5cbiAgICBjb25zdCBmbGlwcGVyc0h0bWwgPSBESUdJVF9QTEFDRVMubWFwKChwbGFjZSwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBkb3QgPSBpZHggPT09IDMgPyBgPHNwYW4gY2xhc3M9XCJmbGlwcGVyLWRvdFwiPi48L3NwYW4+YCA6ICcnO1xuICAgICAgcmV0dXJuIGBcbiAgICAgICAgJHtkb3R9XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkaWdpdC1jb2xcIj5cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiZmxpcC1zdGVwLWJ0biBpbnRlcmFjdGl2ZVwiIGRhdGEtYWN0aW9uPVwiZmxpcFwiIGRhdGEtcGxhY2U9XCIke3BsYWNlLmNlbnRzfVwiIGRhdGEtZGVsdGE9XCIxXCIgYXJpYS1sYWJlbD1cIkluY3JlYXNlICR7cGxhY2UubGFiZWx9XCI+XHUyNUIyPC9idXR0b24+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRpZ2l0LWRydW1cIj4ke2RpZ2l0c1tpZHhdfTwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJmbGlwLXN0ZXAtYnRuIGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJmbGlwXCIgZGF0YS1wbGFjZT1cIiR7cGxhY2UuY2VudHN9XCIgZGF0YS1kZWx0YT1cIi0xXCIgYXJpYS1sYWJlbD1cIkRlY3JlYXNlICR7cGxhY2UubGFiZWx9XCI+XHUyNUJDPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICB9KS5qb2luKCcnKTtcblxuICAgIGNvbnN0IHdhcm5pbmdIdG1sID0gc25hcC53YXJuaW5nQWN0aXZlXG4gICAgICA/IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cIndhcm5pbmctbm90aWNlXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInduLXRpdGxlXCI+XHUyNkEwIEZJTkFOQ0lBTCBXQVJOSU5HIE5PVElDRTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJ3bi1ib2R5XCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBzbmFwLmZ1bmRzQ2VudHMgPD0gNjUwMFxuICAgICAgICAgICAgICAgID8gYFN0b3JlIGZ1bmRzIGNyaXRpY2FsbHkgbG93ICgke2Zvcm1hdENlbnRzKHNuYXAuZnVuZHNDZW50cyl9KSEgRXhhY3QgY2hlY2tvdXRzIHJlcXVpcmVkIHRvIGF2b2lkIGJhbmtydXB0Y3kuYFxuICAgICAgICAgICAgICAgIDogYEN1cnJlbnQgcmVjZWlwdCAoJHtmb3JtYXRDZW50cyh0YXBlQ2VudHMpfSkgaXMgYmVsb3cgd2hvbGVzYWxlIGNvc3QgKCR7Zm9ybWF0Q2VudHMob3JkZXIud2hvbGVzYWxlQ2VudHMpfSkhIENoZWNrIHlvdXIgbXVsdGlwbGllcnMuYFxuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIGBcbiAgICAgIDogJyc7XG5cbiAgICBjb25zdCBjbGVhcmFuY2VIdG1sID0gb3JkZXIuY2xlYXJhbmNlRXZlbnRcbiAgICAgID8gYDxkaXYgY2xhc3M9XCJjbGVhcmFuY2UtYmFubmVyXCI+XHUyNkExIENMRUFSQU5DRSBNQURORVNTIFx1MDBCNyBTVEFDS0VEIENPVVBPTlM8L2Rpdj5gXG4gICAgICA6ICcnO1xuXG4gICAgY29uc3QgZmVlZGJhY2tNb2RhbEh0bWwgPSBnYW1lU3RvcmUuZmVlZGJhY2tcbiAgICAgID8gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwib3ZlcmxheS1iYWNrZHJvcFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJmZWVkYmFjay1jYXJkICR7Z2FtZVN0b3JlLmZlZWRiYWNrLm9rID8gJ29rJyA6ICdlcnInfVwiPlxuICAgICAgICAgICAgPGgyIGNsYXNzPVwiZmItdGl0bGUgJHtnYW1lU3RvcmUuZmVlZGJhY2sub2sgPyAnb2snIDogJ2Vycid9XCI+JHtnYW1lU3RvcmUuZmVlZGJhY2sudGl0bGV9PC9oMj5cbiAgICAgICAgICAgIDxwIGNsYXNzPVwiY2FyZC1zdWJ0aXRsZVwiIHN0eWxlPVwibWFyZ2luLWJvdHRvbTo2cHhcIj4ke2dhbWVTdG9yZS5mZWVkYmFjay5kZXRhaWx9PC9wPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZiLW1hdGhcIj4ke2dhbWVTdG9yZS5mZWVkYmFjay5tYXRoQnJlYWtkb3dufTwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImZiLWluc2lnaHRcIj48c3Ryb25nPk1hdGggVGlwOjwvc3Ryb25nPiAke2dhbWVTdG9yZS5mZWVkYmFjay5pbnNpZ2h0fTwvZGl2PlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5IGVtZXJhbGQgaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cIm5leHQtY3VzdG9tZXJcIj5cbiAgICAgICAgICAgICAgJHtzbmFwLmxpdmVzIDw9IDAgfHwgc25hcC5mdW5kc0NlbnRzIDw9IDAgPyAnVmlldyBMZWRnZXIgXHUyMTkyJyA6ICdOZXh0IEN1c3RvbWVyIFx1MjE5Mid9XG4gICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgXG4gICAgICA6ICcnO1xuXG4gICAgY29uc3Qgc3VtbWFyeU1vZGFsSHRtbCA9XG4gICAgICBzbmFwLnNjcmVlbiA9PT0gJ2RheV9zdW1tYXJ5J1xuICAgICAgICA/IGBcbiAgICAgICAgICA8ZGl2IGNsYXNzPVwib3ZlcmxheS1iYWNrZHJvcFwiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImJvdXRpcXVlLWNhcmRcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cImNhcmQta2lja2VyXCI+U2hpZnQgQ29tcGxldGUgXHUwMEI3IERheSAke3NuYXAuZGF5fSBvZiAke3NuYXAudG90YWxEYXlzfTwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJjYXJkLXRpdGxlXCI+JHtzbmFwLmRheVRpdGxlfSBDbGVhcmVkITwvaDI+XG4gICAgICAgICAgICAgIDxwIGNsYXNzPVwiY2FyZC1zdWJ0aXRsZVwiPllvdXIgYnJhc3MgcmVnaXN0ZXIgYmFsYW5jZWQgY2xlYW5seS4gUmVhZHkgZm9yIHRvbW9ycm93J3MgcHJpY2luZyBydXNoPzwvcD5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN1bW1hcnktc3RhdHNcIj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwicy1sYmxcIj5TdG9yZSBGdW5kczwvZGl2PjxkaXYgY2xhc3M9XCJzLXZhbFwiPiR7Zm9ybWF0Q2VudHMoc25hcC5mdW5kc0NlbnRzKX08L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RhdC1ib3hcIj48ZGl2IGNsYXNzPVwicy1sYmxcIj5EYXkgQWNjdXJhY3k8L2Rpdj48ZGl2IGNsYXNzPVwicy12YWxcIj4ke2dhbWVTdG9yZS5kYXlDb3JyZWN0fS8ke3NuYXAub3JkZXJzSW5EYXl9PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInMtbGJsXCI+U2NvcmU8L2Rpdj48ZGl2IGNsYXNzPVwicy12YWxcIj4ke3NuYXAuc2NvcmV9PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInMtbGJsXCI+QmVzdCBTdHJlYWs8L2Rpdj48ZGl2IGNsYXNzPVwicy12YWxcIj4ke3NuYXAuYmVzdFN0cmVha31cdTAwRDc8L2Rpdj48L2Rpdj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcHJpbWFyeSBpbnRlcmFjdGl2ZVwiIGRhdGEtYWN0aW9uPVwibmV4dC1kYXlcIj5TdGFydCBEYXkgJHtzbmFwLmRheSArIDF9IFx1MjE5MjwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGBcbiAgICAgICAgOiAnJztcblxuICAgIGNvbnN0IGVuZE1vZGFsSHRtbCA9XG4gICAgICBzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknIHx8IHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInXG4gICAgICAgID8gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJvdmVybGF5LWJhY2tkcm9wXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiYm91dGlxdWUtY2FyZFwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2FyZC1raWNrZXJcIj4ke3NuYXAuc2NyZWVuID09PSAndmljdG9yeScgPyAnQmF6YWFyIE1hc3RlciBcdTAwQjcgQWxsIDMgRGF5cyBDb21wbGV0ZScgOiBzbmFwLmZ1bmRzQ2VudHMgPD0gMCA/ICdCYW5rcnVwdGN5IE5vdGljZScgOiAnU2hvcCBDbG9zZWQnfTwvZGl2PlxuICAgICAgICAgICAgICA8aDIgY2xhc3M9XCJjYXJkLXRpdGxlXCI+JHtzbmFwLnNjcmVlbiA9PT0gJ3ZpY3RvcnknID8gJ0JvdXRpcXVlIEdyYW5kIFN1Y2Nlc3MhJyA6ICdSZWdpc3RlciBPdXQgb2YgQmFsYW5jZSd9PC9oMj5cbiAgICAgICAgICAgICAgPHAgY2xhc3M9XCJjYXJkLXN1YnRpdGxlXCI+XG4gICAgICAgICAgICAgICAgJHtcbiAgICAgICAgICAgICAgICAgIHNuYXAuc2NyZWVuID09PSAndmljdG9yeSdcbiAgICAgICAgICAgICAgICAgICAgPyAnWW91IG1hc3RlcmVkIG1hcmt1cHMsIHN0YWNrZWQgY2xlYXJhbmNlIGRpc2NvdW50cywgc2FsZXMgdGF4LCBhbmQgdGlwcyB3aXRoIGV4YWN0IG11bHRpcGxpY2F0aXZlIGZhY3RvcnMhJ1xuICAgICAgICAgICAgICAgICAgICA6IHNuYXAuZnVuZHNDZW50cyA8PSAwXG4gICAgICAgICAgICAgICAgICAgICAgPyAnU3RvcmUgZnVuZHMgZHJvcHBlZCB0byAkMC4wMCBkdXJpbmcgdGhlIHByaWNpbmcgcnVzaC4gUmV2aWV3IHRoZSBtdWx0aXBsaWVyIHJ1bGVzIGFuZCByZW9wZW4hJ1xuICAgICAgICAgICAgICAgICAgICAgIDogJ1Nob3AgcmVwdXRhdGlvbiByZWFjaGVkIHplcm8gYWZ0ZXIgdG9vIG1hbnkgbWlzY2FsY3VsYXRlZCB0YWdzLiBSZW9wZW4gYW5kIGFjZSBldmVyeSBjaGVja291dCEnXG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdW1tYXJ5LXN0YXRzXCI+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInMtbGJsXCI+RmluYWwgU2NvcmU8L2Rpdj48ZGl2IGNsYXNzPVwicy12YWxcIj4ke3NuYXAuc2NvcmV9PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInMtbGJsXCI+SGlnaCBTY29yZTwvZGl2PjxkaXYgY2xhc3M9XCJzLXZhbFwiPiR7c25hcC5oaWdoU2NvcmV9PC9kaXY+PC9kaXY+XG4gICAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXQtYm94XCI+PGRpdiBjbGFzcz1cInMtbGJsXCI+RXhhY3QgT3JkZXJzPC9kaXY+PGRpdiBjbGFzcz1cInMtdmFsXCI+JHtzbmFwLmNvcnJlY3RDb3VudH0vJHtzbmFwLnRvdGFsQXR0ZW1wdGVkfTwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGF0LWJveFwiPjxkaXYgY2xhc3M9XCJzLWxibFwiPlN0b3JlIEZ1bmRzPC9kaXY+PGRpdiBjbGFzcz1cInMtdmFsXCI+JHtmb3JtYXRDZW50cyhzbmFwLmZ1bmRzQ2VudHMpfTwvZGl2PjwvZGl2PlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJ0bi1wcmltYXJ5IGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJyZXN0YXJ0XCI+UGxheSBBZ2FpbjwvYnV0dG9uPlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIGBcbiAgICAgICAgOiAnJztcblxuICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICA8ZGl2IGNsYXNzPVwiaHVkLXRvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsIGRheS1waWxsXCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImRheS1uYW1lXCI+RGF5ICR7c25hcC5kYXl9LyR7c25hcC50b3RhbERheXN9IFx1MDBCNyAke3NuYXAuZGF5VGl0bGV9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPk9yZGVyPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2YWxcIj4ke3NuYXAub3JkZXJJbmRleCArIDF9LyR7c25hcC5vcmRlcnNJbkRheX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLWdyb3VwXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsICR7c25hcC5mdW5kc0NlbnRzIDw9IDY1MDAgPyAnZGFuZ2VyLXB1bHNlJyA6ICcnfVwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPkZ1bmRzPC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJ2YWxcIj4ke2Zvcm1hdENlbnRzKHNuYXAuZnVuZHNDZW50cyl9PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJsYWJlbFwiPlJlcDwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwic3RhcnMtd3JhcFwiPiR7c3RhcnNIdG1sfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGxcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwibGFiZWxcIj5TY29yZTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwidmFsXCI+JHtzbmFwLnNjb3JlfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke3NuYXAuc3RyZWFrID49IDIgPyBgPGRpdiBjbGFzcz1cImh1ZC1waWxsXCI+PHNwYW4gY2xhc3M9XCJsYWJlbFwiPlN0cmVhazwvc3Bhbj48c3BhbiBjbGFzcz1cInZhbFwiPiR7c25hcC5zdHJlYWt9XHUwMEQ3PC9zcGFuPjwvZGl2PmAgOiAnJ31cbiAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiaWNvbi1idG4gaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cIm11dGVcIiBhcmlhLWxhYmVsPVwiVG9nZ2xlIFNvdW5kXCI+JHttdXRlZCA/ICdNVVRFRCcgOiAnU0ZYJ308L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgPGRpdiBjbGFzcz1cInN0YWdlLWJhbmRcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cIm9yZGVyLXRpY2tldCBpbnRlcmFjdGl2ZVwiPlxuICAgICAgICAgICR7Y2xlYXJhbmNlSHRtbH1cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGlja2V0LWhlYWRlclwiPlxuICAgICAgICAgICAgPGRpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpY2tldC1pdGVtLW5hbWVcIj4ke29yZGVyLml0ZW1OYW1lfTwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGlja2V0LWN1c3RvbWVyXCI+Q3VzdG9tZXI6ICR7b3JkZXIuY3VzdG9tZXJOYW1lfTwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGlja2V0LXByaWNlc1wiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGlja2V0LWJhc2VcIj4ke2Zvcm1hdENlbnRzKG9yZGVyLmJhc2VDZW50cyl9PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aWNrZXQtY29zdFwiPkNvc3QgJHtmb3JtYXRDZW50cyhvcmRlci53aG9sZXNhbGVDZW50cyl9PC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicnVsZS1saXN0XCI+JHtydWxlc0h0bWx9PC9kaXY+XG4gICAgICAgICAgJHtnYW1lU3RvcmUubnVkZ2VNZXNzYWdlID8gYDxkaXYgc3R5bGU9XCJtYXJnaW4tdG9wOjZweDtmb250LXNpemU6MTJweDtjb2xvcjojYjgyOTI5O2ZvbnQtd2VpZ2h0OjcwMDtcIj4ke2dhbWVTdG9yZS5udWRnZU1lc3NhZ2V9PC9kaXY+YCA6ICcnfVxuICAgICAgICA8L2Rpdj5cbiAgICAgICAgPGRpdj4ke3dhcm5pbmdIdG1sfTwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb3VudGVyLWRvY2sgaW50ZXJhY3RpdmVcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvY2stcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtdGl0bGVcIj5cbiAgICAgICAgICAgIDxzcGFuPjEuIFByaWNlLVRhZyBNdWx0aXBsaWVyIENoYWluPC9zcGFuPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cIm1pbmktbGluay1idG4gaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cImNsZWFyLWNoYWluXCI+Q2xlYXI8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiY2hhaW4tcm93XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImJhc2UtY2hpcFwiPiR7Zm9ybWF0Q2VudHMob3JkZXIuYmFzZUNlbnRzKX08L3NwYW4+XG4gICAgICAgICAgICAke2NoYWluU2xvdHNIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjYXJkcy1ncmlkXCI+JHtjYXJkc0h0bWx9PC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJkb2NrLXBhbmVsXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInBhbmVsLXRpdGxlXCI+XG4gICAgICAgICAgICA8c3Bhbj4yLiBDbGVhbiBSZWNlaXB0IFRhcGU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBzdHlsZT1cImZvbnQtZmFtaWx5OlNwYWNlTW9ubyxtb25vc3BhY2U7Zm9udC1zaXplOjExcHg7XCI+TGl2ZSBNYXRoPC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWNlaXB0LXRhcGVcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWNlaXB0LWxpbmVzXCI+XG4gICAgICAgICAgICAgICR7dGFwZUh0bWx9XG4gICAgICAgICAgICAgICR7XG4gICAgICAgICAgICAgICAgZ2FtZVN0b3JlLnNlbGVjdGVkQ2FyZElkcy5sZW5ndGggPCBvcmRlci5zdGVwcy5sZW5ndGhcbiAgICAgICAgICAgICAgICAgID8gYDxkaXYgY2xhc3M9XCJyZWNlaXB0LWxpbmUgbXV0ZWRcIj48c3Bhbj5TZWxlY3QgJHtvcmRlci5zdGVwcy5sZW5ndGggLSBnYW1lU3RvcmUuc2VsZWN0ZWRDYXJkSWRzLmxlbmd0aH0gbW9yZSBjYXJkJHtvcmRlci5zdGVwcy5sZW5ndGggLSBnYW1lU3RvcmUuc2VsZWN0ZWRDYXJkSWRzLmxlbmd0aCA+IDEgPyAncycgOiAnJ30uLi48L3NwYW4+PHNwYW4+PC9zcGFuPjwvZGl2PmBcbiAgICAgICAgICAgICAgICAgIDogJydcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8ZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwicmVjZWlwdC1kaXZpZGVyXCI+PC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWNlaXB0LXRvdGFsXCI+XG4gICAgICAgICAgICAgICAgPHNwYW4+VEFQRSBUT1RBTDwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3Bhbj4ke2Zvcm1hdENlbnRzKHRhcGVDZW50cyl9PC9zcGFuPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInJlY2VpcHQtbWFyZ2luICR7ZXN0UHJvZml0ID49IDAgPyAnZ29vZCcgOiAnYmFkJ31cIj5cbiAgICAgICAgICAgICAgICA8c3Bhbj5Fc3QuIE1hcmdpbjwvc3Bhbj5cbiAgICAgICAgICAgICAgICA8c3Bhbj4ke2VzdFByb2ZpdCA+PSAwID8gJysnIDogJyd9JHtmb3JtYXRDZW50cyhlc3RQcm9maXQpfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRvY2stcGFuZWxcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFuZWwtdGl0bGVcIj5cbiAgICAgICAgICAgIDxzcGFuPjMuIEJyYXNzIFByaWNlLVRhZyBGbGlwcGVyczwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIHN0eWxlPVwiZm9udC1mYW1pbHk6U3BhY2VNb25vLG1vbm9zcGFjZTtmb250LXNpemU6MTFweDtcIj4ke2Zvcm1hdENlbnRzKHNuYXAuZmxpcHBlckNlbnRzKX08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImZsaXBwZXItYm94XCI+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cImZsaXBwZXItZG9sbGFyXCI+JDwvc3Bhbj5cbiAgICAgICAgICAgICR7ZmxpcHBlcnNIdG1sfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJyZWdpc3Rlci1hY3Rpb25zXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnRuLXN5bmMgaW50ZXJhY3RpdmVcIiBkYXRhLWFjdGlvbj1cInN5bmMtdGFwZVwiPk1hdGNoIFRhcGU8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJidG4tcmluZ3VwIGludGVyYWN0aXZlXCIgZGF0YS1hY3Rpb249XCJyaW5nLXVwXCI+UmluZyBVcCE8L2J1dHRvbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cblxuICAgICAgJHtmZWVkYmFja01vZGFsSHRtbH1cbiAgICAgICR7c3VtbWFyeU1vZGFsSHRtbH1cbiAgICAgICR7ZW5kTW9kYWxIdG1sfVxuICAgIGA7XG5cbiAgICB0aGlzLmJpbmRFdmVudHMoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEV2ZW50cygpOiB2b2lkIHtcbiAgICBjb25zdCBzdGFydEJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJzdGFydFwiXScpO1xuICAgIGlmIChzdGFydEJ0bikge1xuICAgICAgc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lU3RvcmUuc3RhcnROZXdHYW1lKCkpO1xuICAgIH1cblxuICAgIGNvbnN0IHJlc3RhcnRCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwicmVzdGFydFwiXScpO1xuICAgIGlmIChyZXN0YXJ0QnRuKSB7XG4gICAgICByZXN0YXJ0QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZ2FtZVN0b3JlLnN0YXJ0TmV3R2FtZSgpKTtcbiAgICB9XG5cbiAgICBjb25zdCBuZXh0RGF5QnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFjdGlvbj1cIm5leHQtZGF5XCJdJyk7XG4gICAgaWYgKG5leHREYXlCdG4pIHtcbiAgICAgIG5leHREYXlCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lU3RvcmUuc3RhcnROZXh0RGF5KCkpO1xuICAgIH1cblxuICAgIGNvbnN0IG5leHRDdXN0b21lckJ0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJuZXh0LWN1c3RvbWVyXCJdJyk7XG4gICAgaWYgKG5leHRDdXN0b21lckJ0bikge1xuICAgICAgbmV4dEN1c3RvbWVyQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZ2FtZVN0b3JlLmFkdmFuY2VBZnRlckZlZWRiYWNrKCkpO1xuICAgIH1cblxuICAgIGNvbnN0IG11dGVCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwibXV0ZVwiXScpO1xuICAgIGlmIChtdXRlQnRuKSB7XG4gICAgICBtdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICB2b2lkIGJvdXRpcXVlQXVkaW8uaW5pdE9uR2VzdHVyZSgpO1xuICAgICAgICBib3V0aXF1ZUF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIGNvbnN0IGNsZWFyQnRuID0gdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFjdGlvbj1cImNsZWFyLWNoYWluXCJdJyk7XG4gICAgaWYgKGNsZWFyQnRuKSB7XG4gICAgICBjbGVhckJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGdhbWVTdG9yZS5jbGVhckNoYWluKCkpO1xuICAgIH1cblxuICAgIGNvbnN0IHN5bmNCdG4gPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignW2RhdGEtYWN0aW9uPVwic3luYy10YXBlXCJdJyk7XG4gICAgaWYgKHN5bmNCdG4pIHtcbiAgICAgIHN5bmNCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lU3RvcmUuc3luY0ZsaXBwZXJUb1RhcGUoKSk7XG4gICAgfVxuXG4gICAgY29uc3QgcmluZ0J0biA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY3Rpb249XCJyaW5nLXVwXCJdJyk7XG4gICAgaWYgKHJpbmdCdG4pIHtcbiAgICAgIHJpbmdCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiBnYW1lU3RvcmUucmluZ1VwKCkpO1xuICAgIH1cblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtYWN0aW9uPVwicGljay1jYXJkXCJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGlkID0gYnRuLmRhdGFzZXQuY2FyZElkO1xuICAgICAgICBpZiAoaWQpIGdhbWVTdG9yZS5zZWxlY3RDYXJkQnlJZChpZCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtYWN0aW9uPVwicmVtb3ZlLXNsb3RcIl0nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgc2xvdCA9IE51bWJlcihidG4uZGF0YXNldC5zbG90KTtcbiAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShzbG90KSkgZ2FtZVN0b3JlLnJlbW92ZVNsb3Qoc2xvdCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtYWN0aW9uPVwiZmxpcFwiXScpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICBjb25zdCBwbGFjZSA9IE51bWJlcihidG4uZGF0YXNldC5wbGFjZSk7XG4gICAgICAgIGNvbnN0IGRlbHRhID0gTnVtYmVyKGJ0bi5kYXRhc2V0LmRlbHRhKTtcbiAgICAgICAgaWYgKE51bWJlci5pc0Zpbml0ZShwbGFjZSkgJiYgTnVtYmVyLmlzRmluaXRlKGRlbHRhKSkge1xuICAgICAgICAgIGdhbWVTdG9yZS5hZGp1c3RGbGlwcGVyRGlnaXQocGxhY2UsIGRlbHRhKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG4gIH1cblxuICBkZXN0cm95KCk6IHZvaWQge1xuICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdrZXlkb3duJywgdGhpcy5vbktleURvd25Cb3VuZCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixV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LENBQUMsR0FBRztBQUMvQixjQUFJLFVBQVUsV0FBVyxXQUFXLFVBQVUsV0FBVyxhQUFhLFVBQVUsV0FBVyxZQUFZO0FBQ3JHLHNCQUFVLGFBQWE7QUFBQSxVQUN6QixXQUFXLFVBQVUsV0FBVyxlQUFlO0FBQzdDLHNCQUFVLGFBQWE7QUFBQSxVQUN6QixXQUFXLFVBQVUsVUFBVTtBQUM3QixzQkFBVSxxQkFBcUI7QUFBQSxVQUNqQyxPQUFPO0FBQ0wsc0JBQVUsT0FBTztBQUFBLFVBQ25CO0FBQUEsUUFDRjtBQUNBLFlBQUksWUFBWSxDQUFDLFlBQVksQ0FBQyxLQUFLLFVBQVUsV0FBVyxhQUFhLENBQUMsVUFBVSxVQUFVO0FBQ3hGLG9CQUFVLGtCQUFrQjtBQUFBLFFBQzlCO0FBQ0EsWUFBSSxZQUFZLENBQUMsWUFBWSxDQUFDLEtBQUssVUFBVSxXQUFXLGFBQWEsQ0FBQyxVQUFVLFVBQVU7QUFDeEYsb0JBQVUsV0FBVztBQUFBLFFBQ3ZCO0FBQ0Esc0JBQWMsQ0FBQyxVQUFVLFVBQVUsUUFBUTtBQUFBLE1BQzdDO0FBQ0EsNEJBQXNCLFdBQVc7QUFBQSxJQUNuQztBQUNBLDBCQUFzQixXQUFXO0FBR2pDLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxVQUFVLFlBQVk7QUFBQSxNQUMvQjtBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGNBQU0sY0FBYyxXQUFXLE1BQU0sU0FBUyxlQUFlO0FBQzdELGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5Qix1QkFBYSxlQUFlLEVBQUU7QUFBQSxRQUNoQztBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixtQkFBVyxLQUFLLE1BQU07QUFBQSxNQUN4QjtBQUFBLE1BQ0EsU0FBUztBQUNQLG1CQUFXLEtBQUssS0FBSztBQUFBLE1BQ3ZCO0FBQUEsTUFDQSxZQUFZO0FBQ1Ysa0JBQVUsYUFBYTtBQUFBLE1BQ3pCO0FBQUEsTUFDQSxXQUFXLFlBQW9CO0FBQzdCLGVBQU8sVUFBVSx1QkFBdUIsVUFBVTtBQUFBLE1BQ3BEO0FBQUEsTUFDQSxjQUFjO0FBQ1osa0JBQVUsa0JBQWtCO0FBQUEsTUFDOUI7QUFBQSxNQUNBLFNBQVM7QUFDUCxrQkFBVSxPQUFPO0FBQUEsTUFDbkI7QUFBQSxNQUNBLGVBQWU7QUFDYixrQkFBVSxxQkFBcUI7QUFBQSxNQUNqQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
