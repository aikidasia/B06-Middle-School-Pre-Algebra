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

  // ../tmp/pf-build-phaser-shim-l08X3D/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-l08X3D/phaser-global-shim.cjs"(exports, module) {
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
        const loaded2 = [];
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
                  loaded2.push(key);
                  return;
                } catch {
                  failed.push(key);
                  return;
                }
              }
              rawBytes.set(key, bytes);
              loaded2.push(key);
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
        return { loaded: loaded2, failed };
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
  var audio = createAudio({
    bgmVolume: 0.32,
    sfxVolume: 0.72,
    muteStorageKey: "twin_lock_cipher_vault_mute",
    defaultSfxMinGapMs: 45
  });
  var loaded = false;
  var unlocked = false;
  var VaultAudio = {
    async init() {
      if (loaded) return;
      loaded = true;
      await audio.load({
        bgm: "assets/audio/vault_bgm.mp3",
        click: "assets/audio/brass_click.wav",
        clunk: "assets/audio/gear_clunk.wav",
        zap: "assets/audio/spark_zap.wav",
        annihilate: "assets/audio/annihilate.wav",
        tumbler: "assets/audio/tumbler_lock.wav",
        unlock: "assets/audio/vault_unlock.wav",
        surge: "assets/audio/voltage_surge.wav"
      });
    },
    unlockAndStartBgm() {
      if (!unlocked) {
        unlocked = true;
        audio.unlock();
        audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    },
    playClick() {
      audio.playSfx("click", { volume: 0.55, jitter: 0.06 });
    },
    playClunk() {
      audio.playSfx("clunk", { volume: 0.7, jitter: 0.05 });
    },
    playZap() {
      audio.playSfx("zap", { volume: 0.78, jitter: 0.08 });
    },
    playAnnihilate() {
      audio.playSfx("annihilate", { volume: 0.85 });
    },
    playTumbler() {
      audio.playSfx("tumbler", { volume: 0.8 });
    },
    playUnlock() {
      audio.playSfx("unlock", { volume: 0.9 });
    },
    playSurge() {
      audio.playSfx("surge", { volume: 0.75 });
    },
    toggleMute() {
      audio.toggleMute();
      return audio.isMuted();
    },
    isMuted() {
      return audio.isMuted();
    }
  };

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

  // src/levels.ts
  var VAULT_LEVELS = [
    {
      id: 1,
      roman: "I",
      name: "THE VESTIBULE",
      subtitle: "Pre-isolated cipher \u2014 ideal for Substitution or simple Elimination",
      // y = 2x + 1  => -2x + 1y = 1
      eqA: { a: -2, b: 1, c: 1, preIsolated: "y" },
      // 3x + y = 11
      eqB: { a: 3, b: 1, c: 11 },
      solX: 2,
      solY: 5,
      timeLimit: 120,
      surgeInterval: 0,
      recommended: "substitution"
    },
    {
      id: 2,
      roman: "II",
      name: "BRASS MERIDIAN",
      subtitle: "Opposite y-coefficients aligned \u2014 watch for Voltage Surges",
      // 2x + y = 7
      eqA: { a: 2, b: 1, c: 7 },
      // 3x - y = 8
      eqB: { a: 3, b: -1, c: 8 },
      solX: 3,
      solY: 1,
      timeLimit: 115,
      surgeInterval: 22,
      recommended: "elimination"
    },
    {
      id: 3,
      roman: "III",
      name: "CLOCKWORK CISTERN",
      subtitle: "Scale a row or isolate x to break the inner lock",
      // x + 2y = 10
      eqA: { a: 1, b: 2, c: 10 },
      // 3x + 4y = 22
      eqB: { a: 3, b: 4, c: 22 },
      solX: 2,
      solY: 4,
      timeLimit: 110,
      surgeInterval: 20,
      recommended: "elimination"
    },
    {
      id: 4,
      roman: "IV",
      name: "GILDED DYNAMO",
      subtitle: "Negative coefficients & voltage surges test your precision",
      // 2x + 3y = 13
      eqA: { a: 2, b: 3, c: 13 },
      // 4x - y = 5
      eqB: { a: 4, b: -1, c: 5 },
      solX: 2,
      solY: 3,
      timeLimit: 110,
      surgeInterval: 18,
      recommended: "elimination"
    },
    {
      id: 5,
      roman: "V",
      name: "OBSIDIAN SANCTUM",
      subtitle: "Scale both rows to annihilate a variable cleanly",
      // 3x + 2y = 4
      eqA: { a: 3, b: 2, c: 4 },
      // 2x + 5y = -1
      eqB: { a: 2, b: 5, c: -1 },
      solX: 2,
      solY: -1,
      timeLimit: 115,
      surgeInterval: 18,
      recommended: "elimination"
    },
    {
      id: 6,
      roman: "VI",
      name: "THE MASTER CIPHER",
      subtitle: "Dual-row scaling under high-voltage vault pressure",
      // 4x - 3y = 17
      eqA: { a: 4, b: -3, c: 17 },
      // 3x + 2y = 0
      eqB: { a: 3, b: 2, c: 0 },
      solX: 2,
      solY: -3,
      timeLimit: 120,
      surgeInterval: 17,
      recommended: "elimination"
    }
  ];
  function gcd(a, b) {
    let x = Math.abs(Math.trunc(a));
    let y = Math.abs(Math.trunc(b));
    while (y !== 0) {
      const t = y;
      y = x % y;
      x = t;
    }
    return x;
  }
  function equationGcd(eq) {
    return gcd(gcd(eq.a, eq.b), eq.c);
  }
  function scaleEquation(eq, mult) {
    return {
      a: eq.a * mult,
      b: eq.b * mult,
      c: eq.c * mult,
      preIsolated: mult === 1 ? eq.preIsolated : void 0
    };
  }
  function formatTerm(coeff, variable, isFirst) {
    if (coeff === 0) return "";
    const abs = Math.abs(coeff);
    const coeffStr = abs === 1 ? "" : String(abs);
    if (isFirst) {
      return coeff < 0 ? `-${coeffStr}${variable}` : `${coeffStr}${variable}`;
    }
    return coeff < 0 ? ` - ${coeffStr}${variable}` : ` + ${coeffStr}${variable}`;
  }
  function formatExpression(coeffOther, otherVar, constant) {
    let out = "";
    if (coeffOther !== 0) {
      out += formatTerm(coeffOther, otherVar, true);
      if (constant > 0) out += ` + ${constant}`;
      else if (constant < 0) out += ` - ${Math.abs(constant)}`;
    } else {
      out = String(constant);
    }
    return out;
  }
  function formatStandardEq(eq) {
    let lhs = "";
    if (eq.a !== 0) {
      lhs += formatTerm(eq.a, "x", true);
    }
    if (eq.b !== 0) {
      lhs += formatTerm(eq.b, "y", lhs.length === 0);
    }
    if (lhs.length === 0) lhs = "0";
    return `${lhs} = ${eq.c}`;
  }
  function tryIsolateVariable(eq, sourceRow, variable) {
    const denom = variable === "x" ? eq.a : eq.b;
    if (denom === 0) return null;
    const otherCoeff = variable === "x" ? eq.b : eq.a;
    const otherVar = variable === "x" ? "y" : "x";
    if (-otherCoeff % denom !== 0 || eq.c % denom !== 0) {
      return null;
    }
    const coeffOther = -otherCoeff / denom;
    const constant = eq.c / denom;
    const exprText = formatExpression(coeffOther, otherVar, constant);
    return {
      sourceRow,
      variable,
      otherVar,
      coeffOther,
      constant,
      exprText
    };
  }
  function formatDisplayEq(eq, preferPreIsolated = false) {
    if (preferPreIsolated && eq.preIsolated) {
      const iso = tryIsolateVariable(eq, "A", eq.preIsolated);
      if (iso) return `${iso.variable} = ${iso.exprText}`;
    }
    return formatStandardEq(eq);
  }
  function evaluateElimination(eqA, multA, eqB, multB) {
    const sA = scaleEquation(eqA, multA);
    const sB = scaleEquation(eqB, multB);
    const sumA = sA.a + sB.a;
    const sumB = sA.b + sB.b;
    const sumC = sA.c + sB.c;
    if (sumA === 0 && sumB !== 0) {
      return {
        cancels: "x",
        reduced: {
          variable: "y",
          coeff: sumB,
          rhs: sumC,
          method: "elimination"
        }
      };
    }
    if (sumB === 0 && sumA !== 0) {
      return {
        cancels: "y",
        reduced: {
          variable: "x",
          coeff: sumA,
          rhs: sumC,
          method: "elimination"
        }
      };
    }
    return { cancels: null, reduced: null };
  }
  function applySubstitution(iso, targetEq) {
    const subCoeff = iso.variable === "x" ? targetEq.a : targetEq.b;
    const keepCoeff = iso.variable === "x" ? targetEq.b : targetEq.a;
    const keepVar = iso.otherVar;
    const totalVarCoeff = keepCoeff + subCoeff * iso.coeffOther;
    const constTerm = subCoeff * iso.constant;
    const finalRhs = targetEq.c - constTerm;
    const keepPart = formatTerm(keepCoeff, keepVar, true);
    let subPart = "";
    const absSub = Math.abs(subCoeff);
    const subCoeffStr = absSub === 1 ? "" : String(absSub);
    if (keepPart) {
      subPart = subCoeff < 0 ? ` - ${subCoeffStr}(${iso.exprText})` : ` + ${subCoeffStr}(${iso.exprText})`;
    } else {
      subPart = subCoeff < 0 ? `-${subCoeffStr}(${iso.exprText})` : `${subCoeffStr}(${iso.exprText})`;
    }
    const step1 = `${keepPart}${subPart} = ${targetEq.c}`;
    const step2Lhs = `${formatTerm(totalVarCoeff, keepVar, true)}${constTerm > 0 ? ` + ${constTerm}` : constTerm < 0 ? ` - ${Math.abs(constTerm)}` : ""}`;
    const step2 = constTerm !== 0 ? `${step2Lhs} = ${targetEq.c}` : `${formatTerm(totalVarCoeff, keepVar, true)} = ${finalRhs}`;
    return {
      variable: keepVar,
      coeff: totalVarCoeff,
      rhs: finalRhs,
      expansionSteps: constTerm !== 0 ? [step1, step2] : [step1],
      method: "substitution"
    };
  }
  function buildBackSubState(eqA, eqB, knownVar, knownVal) {
    const targetVar = knownVar === "x" ? "y" : "x";
    const coeffA = Math.abs(targetVar === "x" ? eqA.a : eqA.b);
    const coeffB = Math.abs(targetVar === "x" ? eqB.a : eqB.b);
    const useA = coeffA > 0 && (coeffB === 0 || coeffA <= coeffB);
    const eq = useA ? eqA : eqB;
    const sourceRow = useA ? "A" : "B";
    const knownCoeff = knownVar === "x" ? eq.a : eq.b;
    const targetCoeff = targetVar === "x" ? eq.a : eq.b;
    const product = knownCoeff * knownVal;
    const targetRhs = eq.c - product;
    let substitutedText = "";
    if (knownVar === "x") {
      const xPart = knownCoeff === 1 ? `(${knownVal})` : knownCoeff === -1 ? `-(${knownVal})` : `${knownCoeff}(${knownVal})`;
      const yPart = formatTerm(eq.b, "y", false);
      substitutedText = `${xPart}${yPart} = ${eq.c}`;
    } else {
      const xPart = formatTerm(eq.a, "x", true);
      const absB = Math.abs(eq.b);
      const bStr = absB === 1 ? "" : String(absB);
      const yPart = eq.b < 0 ? ` - ${bStr}(${knownVal})` : ` + ${bStr}(${knownVal})`;
      substitutedText = `${xPart}${yPart} = ${eq.c}`;
    }
    const targetTermFirst = formatTerm(targetCoeff, targetVar, true);
    const targetTermSecond = formatTerm(targetCoeff, targetVar, false);
    const simplifiedText = product === 0 ? `${targetTermFirst} = ${eq.c}` : knownVar === "x" ? `${product}${targetTermSecond} = ${eq.c}` : `${targetTermFirst} ${product < 0 ? `- ${Math.abs(product)}` : `+ ${product}`} = ${eq.c}`;
    return {
      sourceRow,
      knownVar,
      knownVal,
      targetVar,
      targetCoeff,
      targetRhs,
      substitutedText,
      simplifiedText
    };
  }
  function formatSingleVarEq(coeff, variable, rhs) {
    return `${formatTerm(coeff, variable, true)} = ${rhs}`;
  }

  // src/gameController.ts
  var CipherController = class {
    screen = "title";
    levelIndex = 0;
    score = 0;
    streak = 0;
    paused = false;
    timeLeft = 120;
    timeLimit = 120;
    strategy = "elimination";
    phase = "reduce";
    eqA = { a: -2, b: 1, c: 1, preIsolated: "y" };
    eqB = { a: 3, b: 1, c: 11 };
    multA = 1;
    multB = 1;
    isolated = null;
    reduced = null;
    backSub = null;
    solvedX = null;
    solvedY = null;
    statusMessage = "";
    statusKind = "info";
    inputBuffer = "";
    // Voltage surge state
    surgeTimer = 0;
    surgeWarning = false;
    surgeWarningTime = 0;
    surgeTargetRow = "A";
    surgeCount = 0;
    lastLevelBonus = 0;
    rngSeed = 1337;
    constructor() {
      this.loadLevel(0, false);
    }
    get currentLevel() {
      return VAULT_LEVELS[this.levelIndex] || VAULT_LEVELS[0];
    }
    nextRand() {
      this.rngSeed = this.rngSeed * 1664525 + 1013904223 >>> 0;
      return this.rngSeed / 4294967296;
    }
    startNewRun() {
      VaultAudio.unlockAndStartBgm();
      VaultAudio.playClunk();
      this.score = 0;
      this.streak = 0;
      this.paused = false;
      this.screen = "playing";
      this.loadLevel(0, true);
      gameEvents.emit("state:changed");
    }
    nextLevel() {
      VaultAudio.playClunk();
      if (this.levelIndex + 1 >= VAULT_LEVELS.length) {
        this.screen = "victory";
        gameEvents.emit("state:changed");
        return;
      }
      this.screen = "playing";
      this.loadLevel(this.levelIndex + 1, true);
      gameEvents.emit("state:changed");
    }
    retryLevel() {
      VaultAudio.unlockAndStartBgm();
      VaultAudio.playClunk();
      this.streak = 0;
      this.screen = "playing";
      this.loadLevel(this.levelIndex, true);
      gameEvents.emit("state:changed");
    }
    loadLevel(index, resetMessage) {
      this.levelIndex = Math.max(0, Math.min(index, VAULT_LEVELS.length - 1));
      const lvl = this.currentLevel;
      this.eqA = { ...lvl.eqA };
      this.eqB = { ...lvl.eqB };
      this.multA = 1;
      this.multB = 1;
      this.timeLimit = lvl.timeLimit;
      this.timeLeft = lvl.timeLimit;
      this.strategy = lvl.recommended;
      this.phase = "reduce";
      this.reduced = null;
      this.backSub = null;
      this.solvedX = null;
      this.solvedY = null;
      this.inputBuffer = "";
      this.surgeTimer = 0;
      this.surgeWarning = false;
      this.surgeWarningTime = 0;
      this.surgeCount = 0;
      this.lastLevelBonus = 0;
      if (this.eqA.preIsolated) {
        this.isolated = tryIsolateVariable(this.eqA, "A", this.eqA.preIsolated);
      } else if (this.eqB.preIsolated) {
        this.isolated = tryIsolateVariable(this.eqB, "B", this.eqB.preIsolated);
      } else {
        this.isolated = null;
      }
      if (resetMessage) {
        this.statusKind = "info";
        this.statusMessage = this.strategy === "substitution" ? "Drag or tap the isolated expression into the matching variable slot." : "Scale rows until x or y coefficients are exact opposites, then Add Rows.";
      }
    }
    setStrategy(mode) {
      if (this.screen !== "playing" || this.phase !== "reduce") return;
      if (this.strategy === mode) return;
      VaultAudio.playClick();
      this.strategy = mode;
      gameEvents.emit("vfx:gearSpin", mode === "elimination" ? 1 : -1);
      if (mode === "substitution" && !this.isolated) {
        if (this.eqA.preIsolated) {
          this.isolated = tryIsolateVariable(this.eqA, "A", this.eqA.preIsolated);
        } else if (this.eqB.preIsolated) {
          this.isolated = tryIsolateVariable(this.eqB, "B", this.eqB.preIsolated);
        }
      }
      this.statusKind = "info";
      this.statusMessage = mode === "substitution" ? "Isolate a variable (or use the badge) and place it into the other row." : "Choose multipliers so x or y coefficients cancel to 0, then Add Rows.";
      gameEvents.emit("state:changed");
    }
    setMultiplier(row, mult) {
      if (this.screen !== "playing" || this.phase !== "reduce" || this.strategy !== "elimination") {
        return;
      }
      if (mult === 0) return;
      VaultAudio.playClunk();
      if (row === "A") this.multA = mult;
      else this.multB = mult;
      gameEvents.emit("vfx:gearSpin", mult > 0 ? 1 : -1);
      const check = evaluateElimination(this.eqA, this.multA, this.eqB, this.multB);
      if (check.cancels) {
        this.statusKind = "success";
        this.statusMessage = `Opposite ${check.cancels}-terms aligned! Pull ADD ROWS to annihilate ${check.cancels}.`;
      } else {
        this.statusKind = "info";
        this.statusMessage = "Match opposite x- or y-coefficients across Row A and Row B.";
      }
      gameEvents.emit("state:changed");
    }
    simplifyRowByTwo(row) {
      if (this.screen !== "playing" || this.phase !== "reduce") return;
      const eq = row === "A" ? this.eqA : this.eqB;
      if (equationGcd(eq) % 2 !== 0) return;
      VaultAudio.playClunk();
      eq.a /= 2;
      eq.b /= 2;
      eq.c /= 2;
      if (this.isolated && this.isolated.sourceRow === row) {
        this.isolated = tryIsolateVariable(eq, row, this.isolated.variable);
      }
      gameEvents.emit("vfx:gearSpin", -1);
      this.statusKind = "info";
      this.statusMessage = `Row ${row} relieved (\xF72). Coefficients stabilized.`;
      gameEvents.emit("state:changed");
    }
    engageAddRows() {
      if (this.screen !== "playing" || this.phase !== "reduce" || this.strategy !== "elimination") {
        return;
      }
      const { cancels, reduced } = evaluateElimination(this.eqA, this.multA, this.eqB, this.multB);
      if (!cancels || !reduced) {
        this.applyPenalty(8, "Misaligned multipliers! Neither x nor y cancels to 0 (-8s).");
        return;
      }
      VaultAudio.playAnnihilate();
      this.reduced = reduced;
      this.phase = "solve_first";
      this.surgeWarning = false;
      this.inputBuffer = "";
      this.statusKind = "success";
      this.statusMessage = `${cancels.toUpperCase()}-TERMS ANNIHILATED! Solve for ${reduced.variable}.`;
      gameEvents.emit("vfx:annihilate", cancels);
      gameEvents.emit("state:changed");
    }
    isolateVariable(row, variable) {
      if (this.screen !== "playing" || this.phase !== "reduce" || this.strategy !== "substitution") {
        return;
      }
      const eq = row === "A" ? this.eqA : this.eqB;
      const iso = tryIsolateVariable(eq, row, variable);
      if (!iso) {
        this.applyPenalty(
          5,
          `Cannot cleanly isolate ${variable} in Row ${row} without fractions! Try another variable or Elimination (-5s).`
        );
        return;
      }
      VaultAudio.playClunk();
      this.isolated = iso;
      gameEvents.emit("vfx:gearSpin", 1);
      this.statusKind = "success";
      this.statusMessage = `Isolated ${iso.variable} = ${iso.exprText}. Drag or tap the badge into Row ${row === "A" ? "B" : "A"}'s ${iso.variable} slot!`;
      gameEvents.emit("state:changed");
    }
    performSubstitution(targetRow, targetVar) {
      if (this.screen !== "playing" || this.phase !== "reduce" || this.strategy !== "substitution") {
        return;
      }
      if (!this.isolated) {
        this.applyPenalty(4, "Isolate a variable first before substituting (-4s).");
        return;
      }
      if (targetRow === this.isolated.sourceRow) {
        this.applyPenalty(5, "Substitute into the OTHER equation row, not the same one (-5s).");
        return;
      }
      if (targetVar !== this.isolated.variable) {
        this.applyPenalty(
          6,
          `Slot mismatch! Place ${this.isolated.variable}'s expression into the ${this.isolated.variable} slot (-6s).`
        );
        return;
      }
      const targetEq = targetRow === "A" ? this.eqA : this.eqB;
      const reduced = applySubstitution(this.isolated, targetEq);
      VaultAudio.playAnnihilate();
      this.reduced = reduced;
      this.phase = "solve_first";
      this.surgeWarning = false;
      this.inputBuffer = "";
      this.statusKind = "success";
      this.statusMessage = `Substituted ${this.isolated.variable} = (${this.isolated.exprText})! Solve for ${reduced.variable}.`;
      gameEvents.emit("vfx:annihilate", this.isolated.variable);
      gameEvents.emit("state:changed");
    }
    pushKeypadChar(ch) {
      if (this.screen !== "playing" || this.phase !== "solve_first" && this.phase !== "back_sub") {
        return;
      }
      VaultAudio.playClick();
      if (ch === "BACK") {
        this.inputBuffer = this.inputBuffer.slice(0, -1);
      } else if (ch === "CLEAR") {
        this.inputBuffer = "";
      } else if (ch === "-") {
        if (this.inputBuffer.startsWith("-")) {
          this.inputBuffer = this.inputBuffer.slice(1);
        } else if (this.inputBuffer.length < 4) {
          this.inputBuffer = "-" + this.inputBuffer;
        }
      } else if (/^[0-9]$/.test(ch)) {
        if (this.inputBuffer.length < 4) {
          this.inputBuffer += ch;
        }
      }
      gameEvents.emit("state:changed");
    }
    submitAnswer() {
      if (this.screen !== "playing") return;
      if (this.phase !== "solve_first" && this.phase !== "back_sub") return;
      const trimmed = this.inputBuffer.trim();
      if (trimmed === "" || trimmed === "-") {
        this.applyPenalty(3, "Enter a number on the brass keypad first (-3s).");
        return;
      }
      const val = Number.parseInt(trimmed, 10);
      if (Number.isNaN(val)) return;
      const lvl = this.currentLevel;
      if (this.phase === "solve_first" && this.reduced) {
        const expected = this.reduced.variable === "x" ? lvl.solX : lvl.solY;
        if (val !== expected) {
          this.applyPenalty(6, `Incorrect value for ${this.reduced.variable}! Check the division (-6s).`);
          this.inputBuffer = "";
          return;
        }
        if (this.reduced.variable === "x") this.solvedX = val;
        else this.solvedY = val;
        VaultAudio.playTumbler();
        gameEvents.emit("vfx:tumblerLock");
        this.backSub = buildBackSubState(lvl.eqA, lvl.eqB, this.reduced.variable, val);
        this.phase = "back_sub";
        this.inputBuffer = "";
        this.statusKind = "success";
        this.statusMessage = `Tumbler locked: ${this.reduced.variable} = ${val}! Back-substitute to find ${this.backSub.targetVar}.`;
        gameEvents.emit("state:changed");
        return;
      }
      if (this.phase === "back_sub" && this.backSub) {
        const expected = this.backSub.targetVar === "x" ? lvl.solX : lvl.solY;
        if (val !== expected) {
          this.applyPenalty(6, `Incorrect value for ${this.backSub.targetVar}! Recheck back-substitution (-6s).`);
          this.inputBuffer = "";
          return;
        }
        if (this.backSub.targetVar === "x") this.solvedX = val;
        else this.solvedY = val;
        this.phase = "unlocked";
        this.streak += 1;
        const timeBonus = Math.round(this.timeLeft * 10);
        const streakBonus = this.streak * 150;
        const basePts = 500 + this.levelIndex * 150;
        this.lastLevelBonus = basePts + timeBonus + streakBonus;
        this.score += this.lastLevelBonus;
        VaultAudio.playUnlock();
        gameEvents.emit("vfx:vaultUnlock");
        if (this.levelIndex + 1 >= VAULT_LEVELS.length) {
          this.screen = "victory";
        } else {
          this.screen = "level_clear";
        }
        this.statusKind = "success";
        this.statusMessage = `VAULT CRACKED! Solution (${lvl.solX}, ${lvl.solY}) verified.`;
        gameEvents.emit("state:changed");
      }
    }
    triggerVoltageSurgeNow() {
      if (this.screen !== "playing" || this.phase !== "reduce") return;
      if (this.surgeWarning) return;
      this.surgeTargetRow = this.nextRand() < 0.5 ? "A" : "B";
      const targetEq = this.surgeTargetRow === "A" ? this.eqA : this.eqB;
      if (Math.max(Math.abs(targetEq.a), Math.abs(targetEq.b), Math.abs(targetEq.c)) > 24) {
        this.surgeTargetRow = this.surgeTargetRow === "A" ? "B" : "A";
      }
      this.surgeWarning = true;
      this.surgeWarningTime = 2;
      VaultAudio.playSurge();
      this.statusKind = "surge";
      this.statusMessage = `\u26A1 VOLTAGE SURGE DETECTED! Row ${this.surgeTargetRow} coefficients about to double!`;
      gameEvents.emit("vfx:surgeWarning", this.surgeTargetRow);
      gameEvents.emit("state:changed");
    }
    executeVoltageSurge() {
      const row = this.surgeTargetRow;
      const eq = row === "A" ? this.eqA : this.eqB;
      if (Math.max(Math.abs(eq.a), Math.abs(eq.b), Math.abs(eq.c)) <= 32) {
        eq.a *= 2;
        eq.b *= 2;
        eq.c *= 2;
        eq.preIsolated = void 0;
      }
      if (this.isolated && this.isolated.sourceRow === row) {
        this.isolated = tryIsolateVariable(eq, row, this.isolated.variable);
      }
      this.surgeWarning = false;
      this.surgeCount += 1;
      this.statusKind = "surge";
      this.statusMessage = `\u26A1 SURGE HIT! Row ${row} doubled (\xD72) \u2014 adapt multipliers or pull \xF72 valve!`;
      gameEvents.emit("vfx:surgeStrike", row);
      gameEvents.emit("state:changed");
    }
    applyPenalty(seconds, message) {
      VaultAudio.playZap();
      this.timeLeft = Math.max(0, this.timeLeft - seconds);
      this.streak = 0;
      this.statusKind = "error";
      this.statusMessage = message;
      gameEvents.emit("vfx:error", message);
      if (this.timeLeft <= 0) {
        this.screen = "gameover";
        this.statusMessage = "VAULT LOCKDOWN! Pressure gauge depleted.";
      }
      gameEvents.emit("state:changed");
    }
    step(dt) {
      if (this.paused || this.screen !== "playing") return;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        VaultAudio.playZap();
        this.screen = "gameover";
        this.statusKind = "error";
        this.statusMessage = "VAULT LOCKDOWN! Pressure gauge depleted.";
        gameEvents.emit("vfx:error");
        gameEvents.emit("state:changed");
        return;
      }
      const interval = this.currentLevel.surgeInterval;
      if (interval > 0 && this.phase === "reduce") {
        if (this.surgeWarning) {
          this.surgeWarningTime -= dt;
          if (this.surgeWarningTime <= 0) {
            this.executeVoltageSurge();
          }
        } else {
          this.surgeTimer += dt;
          if (this.surgeTimer >= interval) {
            this.surgeTimer = 0;
            this.triggerVoltageSurgeNow();
          }
        }
      }
    }
    getSnapshot() {
      const lvl = this.currentLevel;
      return {
        screen: this.screen,
        levelIndex: this.levelIndex,
        levelCount: VAULT_LEVELS.length,
        levelName: `${lvl.roman} \xB7 ${lvl.name}`,
        score: this.score,
        streak: this.streak,
        lives: this.timeLeft > 0 ? 1 : 0,
        timeLeft: Number(this.timeLeft.toFixed(2)),
        timeLimit: this.timeLimit,
        strategy: this.strategy,
        phase: this.phase,
        eqA: { ...this.eqA },
        eqB: { ...this.eqB },
        multA: this.multA,
        multB: this.multB,
        solvedX: this.solvedX,
        solvedY: this.solvedY,
        surgeWarning: this.surgeWarning,
        surgeCount: this.surgeCount,
        player: {
          x: this.solvedX ?? 0,
          y: this.solvedY ?? 0,
          phase: this.phase,
          strategy: this.strategy
        }
      };
    }
  };

  // src/scenes/VaultScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());
  var VaultScene = class extends import_phaser.default.Scene {
    bg;
    gearLeft;
    gearRight;
    gearTopLeft;
    gearTopRight;
    vaultLock;
    fxGraphics;
    vignetteGraphics;
    dustMotes = [];
    sparks = [];
    bolts = [];
    gearBoost = 0;
    gearBoostDir = 1;
    lockTargetAngle = 0;
    lockFlashAlpha = 0;
    surgeFlashAlpha = 0;
    elapsed = 0;
    onGearSpinBound;
    onErrorBound;
    onAnnihilateBound;
    onTumblerLockBound;
    onVaultUnlockBound;
    onSurgeWarningBound;
    onSurgeStrikeBound;
    onResizeBound;
    constructor() {
      super({ key: "VaultScene" });
    }
    preload() {
      this.load.image("vault_bg", "assets/backgrounds/vault_bg.png");
      this.load.image("brass_gear", "assets/sprites/brass_gear.png");
      this.load.image("vault_lock", "assets/sprites/vault_lock.png");
    }
    create() {
      this.dustMotes = [];
      this.sparks = [];
      this.bolts = [];
      this.gearBoost = 0;
      this.lockTargetAngle = 0;
      this.lockFlashAlpha = 0;
      this.surgeFlashAlpha = 0;
      this.elapsed = 0;
      this.bg = this.add.image(0, 0, "vault_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.gearLeft = this.add.image(0, 0, "brass_gear").setAlpha(0.52).setDepth(2);
      this.gearRight = this.add.image(0, 0, "brass_gear").setAlpha(0.52).setDepth(2);
      this.gearTopLeft = this.add.image(0, 0, "brass_gear").setAlpha(0.32).setDepth(1);
      this.gearTopRight = this.add.image(0, 0, "brass_gear").setAlpha(0.32).setDepth(1);
      this.vaultLock = this.add.image(0, 0, "vault_lock").setAlpha(0.36).setDepth(3);
      this.vignetteGraphics = this.add.graphics().setDepth(4);
      const w = this.scale.width;
      const h = this.scale.height;
      for (let i = 0; i < 28; i++) {
        const r = import_phaser.default.Math.FloatBetween(1.2, 3);
        const color = i % 4 === 0 ? 6023167 : 16041835;
        const mote = this.add.circle(import_phaser.default.Math.Between(0, w), import_phaser.default.Math.Between(0, h), r, color, 0.35).setDepth(5);
        this.dustMotes.push({
          sprite: mote,
          vx: import_phaser.default.Math.FloatBetween(-9, 9),
          vy: import_phaser.default.Math.FloatBetween(-14, -4),
          baseAlpha: import_phaser.default.Math.FloatBetween(0.15, 0.48),
          phase: import_phaser.default.Math.FloatBetween(0, Math.PI * 2)
        });
      }
      this.fxGraphics = this.add.graphics().setDepth(20);
      this.layoutScene(this.scale.width, this.scale.height);
      this.onGearSpinBound = (dir) => {
        this.gearBoost = Math.min(this.gearBoost + 2.4, 5);
        this.gearBoostDir = dir || 1;
      };
      this.onErrorBound = () => this.spawnErrorSparks();
      this.onAnnihilateBound = () => this.spawnAnnihilationBurst();
      this.onTumblerLockBound = () => {
        this.lockTargetAngle += 90;
        this.gearBoost = 3.2;
        this.spawnRingSparks(this.scale.width * 0.5, this.scale.height * 0.5, 16173415, 28);
      };
      this.onVaultUnlockBound = () => {
        this.lockTargetAngle += 270;
        this.lockFlashAlpha = 0.7;
        this.gearBoost = 6;
        this.spawnVaultUnlockFireworks();
      };
      this.onSurgeWarningBound = (row) => {
        this.surgeFlashAlpha = 0.28;
        this.spawnLightningRow(row, 3729663, 2);
      };
      this.onSurgeStrikeBound = (row) => {
        this.surgeFlashAlpha = 0.65;
        this.cameras.main.shake(260, 8e-3);
        this.spawnLightningRow(row, 8255999, 5);
        this.spawnRingSparks(
          this.scale.width * 0.5,
          this.scale.height * (row === "A" ? 0.36 : 0.56),
          6023167,
          36
        );
      };
      this.onResizeBound = (gameSize) => {
        this.layoutScene(gameSize.width, gameSize.height);
      };
      gameEvents.on("vfx:gearSpin", this.onGearSpinBound);
      gameEvents.on("vfx:error", this.onErrorBound);
      gameEvents.on("vfx:annihilate", this.onAnnihilateBound);
      gameEvents.on("vfx:tumblerLock", this.onTumblerLockBound);
      gameEvents.on("vfx:vaultUnlock", this.onVaultUnlockBound);
      gameEvents.on("vfx:surgeWarning", this.onSurgeWarningBound);
      gameEvents.on("vfx:surgeStrike", this.onSurgeStrikeBound);
      this.scale.on("resize", this.onResizeBound);
      this.events.once(import_phaser.default.Scenes.Events.SHUTDOWN, () => {
        gameEvents.off("vfx:gearSpin", this.onGearSpinBound);
        gameEvents.off("vfx:error", this.onErrorBound);
        gameEvents.off("vfx:annihilate", this.onAnnihilateBound);
        gameEvents.off("vfx:tumblerLock", this.onTumblerLockBound);
        gameEvents.off("vfx:vaultUnlock", this.onVaultUnlockBound);
        gameEvents.off("vfx:surgeWarning", this.onSurgeWarningBound);
        gameEvents.off("vfx:surgeStrike", this.onSurgeStrikeBound);
        this.scale.off("resize", this.onResizeBound);
      });
    }
    layoutScene(w, h) {
      if (!this.bg) return;
      const scaleX = w / this.bg.width;
      const scaleY = h / this.bg.height;
      const coverScale = Math.max(scaleX, scaleY);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
      const minDim = Math.min(w, h);
      const gearScale = import_phaser.default.Math.Clamp(minDim * 0.36 / 256, 0.45, 1.35);
      this.gearLeft.setPosition(w * 0.08, h * 0.62).setScale(gearScale);
      this.gearRight.setPosition(w * 0.92, h * 0.62).setScale(gearScale);
      this.gearTopLeft.setPosition(w * 0.14, h * 0.22).setScale(gearScale * 0.65);
      this.gearTopRight.setPosition(w * 0.86, h * 0.22).setScale(gearScale * 0.65);
      const lockScale = import_phaser.default.Math.Clamp(minDim * 0.82 / 512, 0.5, 1.55);
      this.vaultLock.setPosition(w * 0.5, h * 0.52).setScale(lockScale);
      this.vignetteGraphics.clear();
      this.vignetteGraphics.fillStyle(331796, 0.42);
      this.vignetteGraphics.fillRect(0, 0, w, h);
    }
    spawnErrorSparks() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.cameras.main.shake(220, 7e-3);
      const cx = w * 0.5;
      const cy = h * 0.48;
      for (let i = 0; i < 42; i++) {
        const angle = import_phaser.default.Math.FloatBetween(0, Math.PI * 2);
        const speed = import_phaser.default.Math.FloatBetween(110, 420);
        this.sparks.push({
          x: cx + import_phaser.default.Math.FloatBetween(-w * 0.22, w * 0.22),
          y: cy + import_phaser.default.Math.FloatBetween(-h * 0.12, h * 0.12),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 60,
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(0.28, 0.62),
          color: i % 3 === 0 ? 16730942 : 16757575,
          size: import_phaser.default.Math.FloatBetween(2, 4.5)
        });
      }
      this.spawnLightningRow("A", 16739133, 2);
    }
    spawnAnnihilationBurst() {
      const w = this.scale.width;
      const h = this.scale.height;
      const cx = w * 0.5;
      const cy = h * 0.46;
      this.cameras.main.shake(150, 4e-3);
      this.gearBoost = 4.5;
      this.lockTargetAngle += 45;
      this.spawnRingSparks(cx, cy, 5174527, 44);
      this.spawnRingSparks(cx, cy, 16307319, 28);
    }
    spawnVaultUnlockFireworks() {
      const w = this.scale.width;
      const h = this.scale.height;
      this.spawnRingSparks(w * 0.5, h * 0.5, 16373880, 70);
      this.spawnRingSparks(w * 0.35, h * 0.42, 6023167, 30);
      this.spawnRingSparks(w * 0.65, h * 0.42, 6023167, 30);
    }
    spawnRingSparks(cx, cy, color, count) {
      for (let i = 0; i < count; i++) {
        const angle = i / count * Math.PI * 2 + import_phaser.default.Math.FloatBetween(-0.15, 0.15);
        const speed = import_phaser.default.Math.FloatBetween(120, 460);
        this.sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(0.35, 0.85),
          color,
          size: import_phaser.default.Math.FloatBetween(2.2, 5.2)
        });
      }
    }
    spawnLightningRow(row, color, count) {
      const w = this.scale.width;
      const h = this.scale.height;
      const yBase = h * (row === "A" ? 0.37 : 0.55);
      const xStart = w * 0.16;
      const xEnd = w * 0.84;
      for (let b = 0; b < count; b++) {
        const pts = [];
        const segments = 12;
        for (let s = 0; s <= segments; s++) {
          const t = s / segments;
          const x = import_phaser.default.Math.Linear(xStart, xEnd, t);
          const jitter = s === 0 || s === segments ? 0 : import_phaser.default.Math.FloatBetween(-26, 26);
          pts.push({ x, y: yBase + jitter });
        }
        this.bolts.push({
          points: pts,
          life: 0,
          maxLife: import_phaser.default.Math.FloatBetween(0.24, 0.46),
          color
        });
      }
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.elapsed += dt;
      const baseSpeed = 0.22;
      const spin = (baseSpeed + this.gearBoost) * dt;
      this.gearLeft.rotation += spin * this.gearBoostDir;
      this.gearRight.rotation -= spin * this.gearBoostDir;
      this.gearTopLeft.rotation -= spin * 0.75 * this.gearBoostDir;
      this.gearTopRight.rotation += spin * 0.75 * this.gearBoostDir;
      this.gearBoost = Math.max(0, this.gearBoost - dt * 3.8);
      const targetRad = import_phaser.default.Math.DegToRad(this.lockTargetAngle);
      this.vaultLock.rotation = import_phaser.default.Math.Linear(this.vaultLock.rotation, targetRad, Math.min(1, dt * 4.5));
      const w = this.scale.width;
      const h = this.scale.height;
      for (const m of this.dustMotes) {
        m.sprite.x += m.vx * dt;
        m.sprite.y += m.vy * dt;
        if (m.sprite.y < -10) {
          m.sprite.y = h + 10;
          m.sprite.x = import_phaser.default.Math.Between(0, w);
        }
        if (m.sprite.x < -10) m.sprite.x = w + 10;
        if (m.sprite.x > w + 10) m.sprite.x = -10;
        m.sprite.alpha = m.baseAlpha * (0.65 + 0.35 * Math.sin(this.elapsed * 2.1 + m.phase));
      }
      this.fxGraphics.clear();
      if (this.surgeFlashAlpha > 5e-3) {
        this.fxGraphics.fillStyle(3729663, this.surgeFlashAlpha * 0.22);
        this.fxGraphics.fillRect(0, 0, w, h);
        this.surgeFlashAlpha = Math.max(0, this.surgeFlashAlpha - dt * 1.8);
      }
      if (this.lockFlashAlpha > 5e-3) {
        this.fxGraphics.fillStyle(16307319, this.lockFlashAlpha * 0.25);
        this.fxGraphics.fillRect(0, 0, w, h);
        this.lockFlashAlpha = Math.max(0, this.lockFlashAlpha - dt * 1.2);
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          this.sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 320 * dt;
        s.vx *= 0.97;
        const alpha = 1 - s.life / s.maxLife;
        this.fxGraphics.fillStyle(s.color, alpha);
        this.fxGraphics.fillCircle(s.x, s.y, s.size * alpha + 0.8);
        this.fxGraphics.lineStyle(Math.max(1, s.size * 0.55), s.color, alpha * 0.65);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(s.x, s.y);
        this.fxGraphics.lineTo(s.x - s.vx * 0.032, s.y - s.vy * 0.032);
        this.fxGraphics.strokePath();
      }
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const b = this.bolts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          this.bolts.splice(i, 1);
          continue;
        }
        const alpha = 1 - b.life / b.maxLife;
        this.fxGraphics.lineStyle(5, b.color, alpha * 0.35);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(b.points[0].x, b.points[0].y);
        for (let p = 1; p < b.points.length; p++) {
          this.fxGraphics.lineTo(b.points[p].x, b.points[p].y);
        }
        this.fxGraphics.strokePath();
        this.fxGraphics.lineStyle(2, 16777215, alpha * 0.9);
        this.fxGraphics.beginPath();
        this.fxGraphics.moveTo(b.points[0].x, b.points[0].y);
        for (let p = 1; p < b.points.length; p++) {
          this.fxGraphics.lineTo(b.points[p].x, b.points[p].y);
        }
        this.fxGraphics.strokePath();
      }
    }
  };

  // src/ui/CipherUI.ts
  var MULTIPLIERS = [-3, -2, -1, 1, 2, 3];
  var CipherUI = class {
    root;
    ctrl;
    showHelp = false;
    selectedBadgeActive = false;
    // Drag state for Substitution expression badge
    draggingExpr = false;
    dragGhost = null;
    // Cached timer DOM refs for smooth 60fps updates without full re-render
    timerTextEl = null;
    timerFillEl = null;
    panelEl = null;
    constructor(root, ctrl) {
      this.root = root;
      this.ctrl = ctrl;
      gameEvents.on("state:changed", () => this.render());
      gameEvents.on("vfx:error", () => this.flashPanel("panel-error-flash"));
      gameEvents.on("vfx:annihilate", () => this.flashPanel("panel-success-flash"));
      gameEvents.on("vfx:surgeStrike", () => this.flashPanel("panel-surge-flash"));
      window.addEventListener("keydown", (e) => this.handleKeyDown(e));
      window.addEventListener("pointermove", (e) => this.handlePointerMove(e));
      window.addEventListener("pointerup", (e) => this.handlePointerUp(e));
      this.render();
    }
    flashPanel(className) {
      if (!this.panelEl) return;
      this.panelEl.classList.remove("panel-error-flash", "panel-success-flash", "panel-surge-flash");
      void this.panelEl.offsetWidth;
      this.panelEl.classList.add(className);
    }
    updateTimerDisplay() {
      if (this.ctrl.screen !== "playing") return;
      if (this.timerTextEl) {
        const secs = Math.ceil(this.ctrl.timeLeft);
        const mins = Math.floor(secs / 60);
        const rem = secs % 60;
        this.timerTextEl.textContent = `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
        this.timerTextEl.classList.toggle("timer-low", secs <= 20);
      }
      if (this.timerFillEl) {
        const pct = Math.max(0, Math.min(100, this.ctrl.timeLeft / this.ctrl.timeLimit * 100));
        this.timerFillEl.style.width = `${pct.toFixed(1)}%`;
        this.timerFillEl.classList.toggle("timer-bar-low", pct <= 22);
      }
    }
    handleKeyDown(e) {
      if (this.showHelp) {
        if (e.key === "Escape") {
          this.showHelp = false;
          this.render();
        }
        return;
      }
      if (this.ctrl.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.ctrl.startNewRun();
        return;
      }
      if (this.ctrl.screen === "level_clear" && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        this.ctrl.nextLevel();
        return;
      }
      if (this.ctrl.screen !== "playing") return;
      if (this.ctrl.phase === "solve_first" || this.ctrl.phase === "back_sub") {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          this.ctrl.pushKeypadChar(e.key);
        } else if (e.key === "-") {
          e.preventDefault();
          this.ctrl.pushKeypadChar("-");
        } else if (e.key === "Backspace") {
          e.preventDefault();
          this.ctrl.pushKeypadChar("BACK");
        } else if (e.key === "Enter") {
          e.preventDefault();
          this.ctrl.submitAnswer();
        }
      } else if (this.ctrl.phase === "reduce" && this.ctrl.strategy === "elimination") {
        if (e.key === "Enter") {
          e.preventDefault();
          this.ctrl.engageAddRows();
        }
      }
    }
    handlePointerMove(e) {
      if (!this.draggingExpr || !this.dragGhost) return;
      this.dragGhost.style.left = `${e.clientX}px`;
      this.dragGhost.style.top = `${e.clientY}px`;
    }
    handlePointerUp(e) {
      if (!this.draggingExpr) return;
      this.draggingExpr = false;
      if (this.dragGhost) {
        this.dragGhost.remove();
        this.dragGhost = null;
      }
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const slot = el?.closest?.("[data-sub-slot]");
      if (slot) {
        const targetRow = slot.dataset.row;
        const targetVar = slot.dataset.var;
        this.selectedBadgeActive = false;
        this.ctrl.performSubstitution(targetRow, targetVar);
      }
    }
    startDraggingBadge(e, exprText) {
      e.preventDefault();
      VaultAudio.playClick();
      this.selectedBadgeActive = true;
      this.draggingExpr = true;
      const ghost = document.createElement("div");
      ghost.className = "expr-drag-ghost";
      ghost.textContent = `(${exprText})`;
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      document.body.appendChild(ghost);
      this.dragGhost = ghost;
    }
    renderEquationWithSlot(eq, row, targetVar) {
      const renderPart = (coeff, variable, isFirst) => {
        if (coeff === 0) return "";
        const abs = Math.abs(coeff);
        const signPrefix = isFirst ? coeff < 0 ? "-" : "" : coeff < 0 ? " - " : " + ";
        const coeffStr = abs === 1 ? "" : String(abs);
        if (targetVar === variable) {
          return `${signPrefix}${coeffStr}<button class="sub-var-slot" data-sub-slot="1" data-row="${row}" data-var="${variable}" title="Drop or click to substitute ${variable}">${variable}</button>`;
        }
        return `${signPrefix}${coeffStr}<span class="eq-var">${variable}</span>`;
      };
      const xPart = renderPart(eq.a, "x", true);
      const yPart = renderPart(eq.b, "y", eq.a === 0);
      return `${xPart}${yPart} <span class="eq-op">=</span> <span class="eq-const">${eq.c}</span>`;
    }
    renderScaledEquationHtml(eq, mult, cancelsVar) {
      const s = scaleEquation(eq, mult);
      const xTerm = formatTerm(s.a, "x", true);
      const yTerm = formatTerm(s.b, "y", s.a === 0);
      const xCls = cancelsVar === "x" ? "term-cancel-glow" : "term-x";
      const yCls = cancelsVar === "y" ? "term-cancel-glow" : "term-y";
      return `<span class="${xCls}">${xTerm}</span><span class="${yCls}">${yTerm}</span> <span class="eq-op">=</span> <span class="eq-const">${s.c}</span>`;
    }
    render() {
      const c = this.ctrl;
      const lvl = c.currentLevel;
      if (c.screen === "title") {
        this.root.innerHTML = `
        <div class="overlay-screen title-screen">
          <div class="deco-card title-card">
            <div class="deco-corner tl"></div>
            <div class="deco-corner tr"></div>
            <div class="deco-corner bl"></div>
            <div class="deco-corner br"></div>
            <div class="title-eyebrow">GRADE 8 ALGEBRA \xB7 MECHANICAL CIPHER</div>
            <h1 class="game-title">TWIN-LOCK<br/>CIPHER VAULT</h1>
            <p class="title-desc">
              Operate the dual-row brass cipher machine. Scale &amp; annihilate opposite variables via
              <strong>Elimination</strong>, or isolate &amp; slot expressions via <strong>Substitution</strong>
              to unlock each <code>(x, y)</code> vault pair.
            </p>
            <div class="title-actions">
              <button class="brass-btn primary-btn" id="btn-start">START CRACKING</button>
              <button class="brass-btn secondary-btn" id="btn-title-help">HOW TO PLAY</button>
            </div>
          </div>
          ${this.showHelp ? this.renderHelpModalHtml() : ""}
        </div>
      `;
        this.bindTitleEvents();
        return;
      }
      const secs = Math.ceil(c.timeLeft);
      const mins = Math.floor(secs / 60);
      const rem = secs % 60;
      const timerStr = `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
      const timerPct = Math.max(0, Math.min(100, c.timeLeft / c.timeLimit * 100));
      const isMuted = VaultAudio.isMuted();
      let consoleBodyHtml = "";
      if (c.phase === "reduce") {
        if (c.strategy === "elimination") {
          const elim = evaluateElimination(c.eqA, c.multA, c.eqB, c.multB);
          const canDivA = equationGcd(c.eqA) % 2 === 0;
          const canDivB = equationGcd(c.eqB) % 2 === 0;
          const surgeRowA = c.surgeWarning && c.surgeTargetRow === "A";
          const surgeRowB = c.surgeWarning && c.surgeTargetRow === "B";
          consoleBodyHtml = `
          <div class="cipher-rows">
            <div class="eq-bay ${surgeRowA ? "row-surge-alert" : ""}">
              <div class="eq-bay-header">
                <span class="row-tag">LOCK A</span>
                <span class="eq-orig">Base: ${formatDisplayEq(c.eqA, false)}</span>
                ${canDivA ? `<button class="mini-valve-btn" data-div2="A" title="Relieve voltage surge (\xF72)">\xF72</button>` : ""}
              </div>
              <div class="eq-nixie-readout">
                ${this.renderScaledEquationHtml(c.eqA, c.multA, elim.cancels)}
              </div>
              <div class="mult-rail" role="group" aria-label="Row A multiplier">
                <span class="rail-label">SCALE A:</span>
                ${MULTIPLIERS.map(
            (m) => `<button class="mult-btn ${c.multA === m ? "active" : ""}" data-mult-row="A" data-mult="${m}">${m === 1 ? "\xD71" : m > 0 ? `\xD7${m}` : `\xD7(${m})`}</button>`
          ).join("")}
              </div>
            </div>

            <div class="eq-bay ${surgeRowB ? "row-surge-alert" : ""}">
              <div class="eq-bay-header">
                <span class="row-tag">LOCK B</span>
                <span class="eq-orig">Base: ${formatDisplayEq(c.eqB, false)}</span>
                ${canDivB ? `<button class="mini-valve-btn" data-div2="B" title="Relieve voltage surge (\xF72)">\xF72</button>` : ""}
              </div>
              <div class="eq-nixie-readout">
                ${this.renderScaledEquationHtml(c.eqB, c.multB, elim.cancels)}
              </div>
              <div class="mult-rail" role="group" aria-label="Row B multiplier">
                <span class="rail-label">SCALE B:</span>
                ${MULTIPLIERS.map(
            (m) => `<button class="mult-btn ${c.multB === m ? "active" : ""}" data-mult-row="B" data-mult="${m}">${m === 1 ? "\xD71" : m > 0 ? `\xD7${m}` : `\xD7(${m})`}</button>`
          ).join("")}
              </div>
            </div>
          </div>

          <div class="action-bar">
            <button class="brass-btn lever-btn ${elim.cancels ? "lever-ready" : ""}" id="btn-add-rows">
              ${elim.cancels ? `\u26A1 ADD ROWS \u2014 ANNIHILATE ${elim.cancels.toUpperCase()}` : "ADD ROWS (MATCH OPPOSITES FIRST)"}
            </button>
          </div>
        `;
        } else {
          const iso = c.isolated;
          const canDivA = equationGcd(c.eqA) % 2 === 0;
          const canDivB = equationGcd(c.eqB) % 2 === 0;
          const surgeRowA = c.surgeWarning && c.surgeTargetRow === "A";
          const surgeRowB = c.surgeWarning && c.surgeTargetRow === "B";
          const renderSubRow = (row, eq, canDiv, surge) => {
            const isSource = iso && iso.sourceRow === row;
            const isTarget = iso && iso.sourceRow !== row;
            let eqContent = "";
            if (isSource && iso) {
              eqContent = `
              <span class="eq-var">${iso.variable}</span>
              <span class="eq-op">=</span>
              <button class="expr-badge ${this.selectedBadgeActive ? "badge-armed" : ""}" id="expr-badge-drag" title="Drag into the other row's ${iso.variable} slot, or click then tap the slot">
                ${iso.exprText}
              </button>
            `;
            } else if (isTarget && iso) {
              eqContent = this.renderEquationWithSlot(eq, row, iso.variable);
            } else {
              eqContent = this.renderEquationWithSlot(eq, row, null);
            }
            return `
            <div class="eq-bay ${surge ? "row-surge-alert" : ""} ${isTarget ? "row-drop-target" : ""}">
              <div class="eq-bay-header">
                <span class="row-tag">LOCK ${row}</span>
                <span class="eq-orig">${isSource ? "ISOLATED EXPRESSION \u2014 DRAG OR TAP" : isTarget && iso ? `DROP INTO [${iso.variable}] SLOT` : "Choose variable to isolate"}</span>
                ${canDiv ? `<button class="mini-valve-btn" data-div2="${row}" title="Relieve voltage surge (\xF72)">\xF72</button>` : ""}
              </div>
              <div class="eq-nixie-readout sub-readout">
                ${eqContent}
              </div>
              <div class="mult-rail">
                <span class="rail-label">ISOLATE:</span>
                <button class="mult-btn ${isSource && iso?.variable === "x" ? "active" : ""}" data-iso-row="${row}" data-iso-var="x">ISOLATE x</button>
                <button class="mult-btn ${isSource && iso?.variable === "y" ? "active" : ""}" data-iso-row="${row}" data-iso-var="y">ISOLATE y</button>
              </div>
            </div>
          `;
          };
          consoleBodyHtml = `
          <div class="cipher-rows">
            ${renderSubRow("A", c.eqA, canDivA, surgeRowA)}
            ${renderSubRow("B", c.eqB, canDivB, surgeRowB)}
          </div>
          <div class="sub-hint-strip">
            ${iso ? `Drag <strong>${iso.exprText}</strong> into Lock ${iso.sourceRow === "A" ? "B" : "A"}'s glowing <strong>${iso.variable}</strong> slot \u2014 or simply tap the glowing <strong>${iso.variable}</strong> slot.` : "Select ISOLATE x or ISOLATE y on a row with a clean unit coefficient (or switch to Elimination)."}
          </div>
        `;
        }
      } else if (c.phase === "solve_first" && c.reduced) {
        const targetVar = c.reduced.variable;
        const eqStr = formatSingleVarEq(c.reduced.coeff, targetVar, c.reduced.rhs);
        const stepsHtml = c.reduced.expansionSteps ? `<div class="step-trail">${c.reduced.expansionSteps.map((s) => `<span>${s}</span>`).join(" \u2192 ")}</div>` : `<div class="step-trail">Opposite terms cancelled to 0</div>`;
        consoleBodyHtml = `
        <div class="solve-bay">
          <div class="solve-equation-card">
            <div class="solve-tag">STEP 2 \xB7 SOLVE FOR ${targetVar.toUpperCase()}</div>
            ${stepsHtml}
            <div class="solve-nixie">${eqStr}</div>
          </div>
          ${this.renderKeypadHtml(targetVar, "LOCK TUMBLER")}
        </div>
      `;
      } else if (c.phase === "back_sub" && c.backSub) {
        const bs = c.backSub;
        consoleBodyHtml = `
        <div class="solve-bay">
          <div class="solve-equation-card">
            <div class="solve-tag">STEP 3 \xB7 BACK-SUBSTITUTE ${bs.knownVar} = ${bs.knownVal} INTO LOCK ${bs.sourceRow}</div>
            <div class="step-trail"><span>${bs.substitutedText}</span></div>
            <div class="solve-nixie">${bs.simplifiedText}</div>
          </div>
          ${this.renderKeypadHtml(bs.targetVar, "UNLOCK VAULT")}
        </div>
      `;
      }
      const modalOverlayHtml = c.screen === "level_clear" ? this.renderLevelClearHtml() : c.screen === "victory" ? this.renderVictoryHtml() : c.screen === "gameover" ? this.renderGameOverHtml() : "";
      this.root.innerHTML = `
      <div class="hud-bar">
        <div class="hud-left">
          <div class="hud-pill level-pill">
            <span class="pill-label">VAULT ${lvl.roman}/${c.getSnapshot().levelCount}</span>
            <span class="pill-val">${lvl.name}</span>
          </div>
          <div class="pair-lock-pill">
            <span class="pair-slot ${c.solvedX !== null ? "locked" : ""}">x=${c.solvedX !== null ? c.solvedX : "?"}</span>
            <span class="pair-slot ${c.solvedY !== null ? "locked" : ""}">y=${c.solvedY !== null ? c.solvedY : "?"}</span>
          </div>
        </div>

        <div class="hud-center">
          <div class="timer-gauge">
            <div class="timer-bar-track">
              <div class="timer-bar-fill ${timerPct <= 22 ? "timer-bar-low" : ""}" id="hud-timer-fill" style="width:${timerPct.toFixed(1)}%"></div>
            </div>
            <span class="timer-readout ${secs <= 20 ? "timer-low" : ""}" id="hud-timer-text">${timerStr}</span>
          </div>
        </div>

        <div class="hud-right">
          <div class="hud-pill score-pill">
            <span class="pill-label">SCORE</span>
            <span class="pill-val">${c.score}</span>
          </div>
          ${c.streak > 0 ? `<div class="streak-badge">\u2605 \xD7${c.streak}</div>` : ""}
          <button class="icon-btn" id="btn-mute" title="Toggle Audio">${isMuted ? "\u{1F507}" : "\u{1F50A}"}</button>
          <button class="icon-btn" id="btn-help" title="How to Play">?</button>
        </div>
      </div>

      <div class="console-wrapper">
        <div class="cipher-console" id="cipher-console-panel">
          <div class="deco-corner tl"></div>
          <div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div>
          <div class="deco-corner br"></div>

          <div class="console-top-strip">
            <div class="strategy-tabs" role="tablist">
              <button class="tab-btn ${c.strategy === "elimination" ? "active" : ""}" id="tab-elim" ${c.phase !== "reduce" ? "disabled" : ""}>ELIMINATION</button>
              <button class="tab-btn ${c.strategy === "substitution" ? "active" : ""}" id="tab-sub" ${c.phase !== "reduce" ? "disabled" : ""}>SUBSTITUTION</button>
            </div>
            <div class="phase-steps">
              <span class="phase-dot ${c.phase === "reduce" ? "current" : "done"}">1. REDUCE</span>
              <span class="phase-dot ${c.phase === "solve_first" ? "current" : c.phase === "back_sub" || c.phase === "unlocked" ? "done" : ""}">2. SOLVE</span>
              <span class="phase-dot ${c.phase === "back_sub" ? "current" : c.phase === "unlocked" ? "done" : ""}">3. UNLOCK</span>
            </div>
          </div>

          <div class="status-banner status-${c.statusKind}">
            ${c.surgeWarning ? "\u26A1 " : ""}${c.statusMessage}
          </div>

          ${consoleBodyHtml}
        </div>
      </div>

      ${modalOverlayHtml}
      ${this.showHelp ? this.renderHelpModalHtml() : ""}
    `;
      this.timerTextEl = this.root.querySelector("#hud-timer-text");
      this.timerFillEl = this.root.querySelector("#hud-timer-fill");
      this.panelEl = this.root.querySelector("#cipher-console-panel");
      this.bindPlayingEvents();
    }
    renderKeypadHtml(variable, submitLabel) {
      const valText = this.ctrl.inputBuffer === "" ? "?" : this.ctrl.inputBuffer;
      return `
      <div class="keypad-box">
        <div class="answer-display">
          <span class="ans-var">${variable} =</span>
          <span class="ans-val ${this.ctrl.inputBuffer === "" ? "placeholder" : ""}">${valText}</span>
        </div>
        <div class="keypad-grid">
          <button class="key-btn" data-key="1">1</button>
          <button class="key-btn" data-key="2">2</button>
          <button class="key-btn" data-key="3">3</button>
          <button class="key-btn" data-key="4">4</button>
          <button class="key-btn" data-key="5">5</button>
          <button class="key-btn" data-key="6">6</button>
          <button class="key-btn" data-key="7">7</button>
          <button class="key-btn" data-key="8">8</button>
          <button class="key-btn" data-key="9">9</button>
          <button class="key-btn key-sign" data-key="-">\xB1</button>
          <button class="key-btn" data-key="0">0</button>
          <button class="key-btn key-back" data-key="BACK">\u232B</button>
        </div>
        <button class="brass-btn primary-btn submit-btn" id="btn-submit-answer">${submitLabel}</button>
      </div>
    `;
    }
    renderLevelClearHtml() {
      const lvl = this.ctrl.currentLevel;
      return `
      <div class="overlay-screen modal-backdrop">
        <div class="deco-card modal-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <div class="title-eyebrow">VAULT ${lvl.roman} UNLOCKED</div>
          <h2 class="modal-title">${lvl.name} CRACKED</h2>
          <div class="solution-plaque">(x, y) = (${lvl.solX}, ${lvl.solY})</div>
          <div class="modal-stats">
            <span>Vault Bonus: <strong>+${this.ctrl.lastLevelBonus}</strong></span>
            <span>Total Score: <strong>${this.ctrl.score}</strong></span>
            <span>Streak: <strong>\xD7${this.ctrl.streak}</strong></span>
          </div>
          <button class="brass-btn primary-btn" id="btn-next-level">NEXT VAULT \u2192</button>
        </div>
      </div>
    `;
    }
    renderVictoryHtml() {
      const lvl = this.ctrl.currentLevel;
      return `
      <div class="overlay-screen modal-backdrop">
        <div class="deco-card modal-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <div class="title-eyebrow">ALL 6 CIPHER VAULTS BREACHED</div>
          <h2 class="modal-title">MASTER CRYPTANALYST</h2>
          <div class="solution-plaque">Final Lock: (${lvl.solX}, ${lvl.solY})</div>
          <div class="modal-stats">
            <span>Final Score: <strong>${this.ctrl.score}</strong></span>
            <span>Final Streak: <strong>\xD7${this.ctrl.streak}</strong></span>
          </div>
          <button class="brass-btn primary-btn" id="btn-play-again">PLAY AGAIN</button>
        </div>
      </div>
    `;
    }
    renderGameOverHtml() {
      const lvl = this.ctrl.currentLevel;
      return `
      <div class="overlay-screen modal-backdrop">
        <div class="deco-card modal-card error-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <div class="title-eyebrow">PRESSURE GAUGE DEPLETED</div>
          <h2 class="modal-title">VAULT LOCKDOWN</h2>
          <p class="modal-copy">Vault ${lvl.roman} (${lvl.name}) sealed before the pair was unlocked.</p>
          <div class="modal-actions">
            <button class="brass-btn primary-btn" id="btn-retry-level">RETRY VAULT</button>
            <button class="brass-btn secondary-btn" id="btn-restart-run">NEW RUN</button>
          </div>
        </div>
      </div>
    `;
    }
    renderHelpModalHtml() {
      return `
      <div class="overlay-screen modal-backdrop" id="help-backdrop">
        <div class="deco-card help-card">
          <div class="deco-corner tl"></div><div class="deco-corner tr"></div>
          <div class="deco-corner bl"></div><div class="deco-corner br"></div>
          <h2 class="modal-title">CRYPTANALYST MANUAL</h2>
          <ul class="help-list">
            <li><strong>ELIMINATION:</strong> Choose multipliers for Lock A &amp; Lock B until either the <em>x</em>-terms or <em>y</em>-terms are exact opposites (like <code>+2y</code> and <code>-2y</code>), then pull <strong>ADD ROWS</strong> to annihilate them to zero.</li>
            <li><strong>SUBSTITUTION:</strong> Isolate <em>x</em> or <em>y</em> on one row, then drag (or tap) the glowing expression badge into the matching variable slot in the other row.</li>
            <li><strong>BACK-SUBSTITUTION:</strong> Solve the single-variable equation using the keypad or keyboard, then plug that value back in to unlock the second variable!</li>
            <li><strong>VOLTAGE SURGES:</strong> Mid-puzzle surges randomly double one row's coefficients (\xD72). Adapt your multiplier or pull the <code>\xF72</code> relief valve! Wrong moves spark and drain time.</li>
          </ul>
          <button class="brass-btn primary-btn" id="btn-close-help">CLOSE MANUAL</button>
        </div>
      </div>
    `;
    }
    bindTitleEvents() {
      this.root.querySelector("#btn-start")?.addEventListener("click", () => {
        this.ctrl.startNewRun();
      });
      this.root.querySelector("#btn-title-help")?.addEventListener("click", () => {
        VaultAudio.unlockAndStartBgm();
        VaultAudio.playClick();
        this.showHelp = true;
        this.render();
      });
      this.bindHelpClose();
    }
    bindHelpClose() {
      this.root.querySelector("#btn-close-help")?.addEventListener("click", () => {
        VaultAudio.playClick();
        this.showHelp = false;
        this.render();
      });
    }
    bindPlayingEvents() {
      this.root.querySelector("#btn-mute")?.addEventListener("click", () => {
        VaultAudio.unlockAndStartBgm();
        VaultAudio.toggleMute();
        this.render();
      });
      this.root.querySelector("#btn-help")?.addEventListener("click", () => {
        VaultAudio.playClick();
        this.showHelp = true;
        this.render();
      });
      this.bindHelpClose();
      this.root.querySelector("#tab-elim")?.addEventListener("click", () => {
        this.ctrl.setStrategy("elimination");
      });
      this.root.querySelector("#tab-sub")?.addEventListener("click", () => {
        this.ctrl.setStrategy("substitution");
      });
      this.root.querySelectorAll("[data-mult-row]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const row = btn.dataset.multRow;
          const mult = Number(btn.dataset.mult);
          this.ctrl.setMultiplier(row, mult);
        });
      });
      this.root.querySelectorAll("[data-div2]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const row = btn.dataset.div2;
          this.ctrl.simplifyRowByTwo(row);
        });
      });
      this.root.querySelector("#btn-add-rows")?.addEventListener("click", () => {
        this.ctrl.engageAddRows();
      });
      this.root.querySelectorAll("[data-iso-row]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const row = btn.dataset.isoRow;
          const v = btn.dataset.isoVar;
          this.selectedBadgeActive = false;
          this.ctrl.isolateVariable(row, v);
        });
      });
      const badge = this.root.querySelector("#expr-badge-drag");
      if (badge && this.ctrl.isolated) {
        const exprText = this.ctrl.isolated.exprText;
        badge.addEventListener("pointerdown", (e) => {
          this.startDraggingBadge(e, exprText);
        });
      }
      this.root.querySelectorAll("[data-sub-slot]").forEach((slot) => {
        slot.addEventListener("click", () => {
          const row = slot.dataset.row;
          const v = slot.dataset.var;
          this.selectedBadgeActive = false;
          this.ctrl.performSubstitution(row, v);
        });
      });
      this.root.querySelectorAll("[data-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.key || "";
          this.ctrl.pushKeypadChar(key);
        });
      });
      this.root.querySelector("#btn-submit-answer")?.addEventListener("click", () => {
        this.ctrl.submitAnswer();
      });
      this.root.querySelector("#btn-next-level")?.addEventListener("click", () => {
        this.ctrl.nextLevel();
      });
      this.root.querySelector("#btn-play-again")?.addEventListener("click", () => {
        this.ctrl.startNewRun();
      });
      this.root.querySelector("#btn-retry-level")?.addEventListener("click", () => {
        this.ctrl.retryLevel();
      });
      this.root.querySelector("#btn-restart-run")?.addEventListener("click", () => {
        this.ctrl.startNewRun();
      });
    }
  };

  // src/main.ts
  async function bootstrap() {
    if (document.fonts?.ready) {
      try {
        await document.fonts.ready;
      } catch {
      }
    }
    void VaultAudio.init();
    const gameRoot = document.getElementById("game-root");
    const uiRoot = document.getElementById("ui-root");
    if (!gameRoot || !uiRoot) return;
    const controller = new CipherController();
    const ui = new CipherUI(uiRoot, controller);
    const phaserGame = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: gameRoot,
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#071419",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [VaultScene]
    });
    phaserGame.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    let lastTs = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - lastTs) / 1e3, 0.1);
      lastTs = now;
      controller.step(dt);
      ui.updateTimerDisplay();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.game = {
      get state() {
        return controller.getSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.ceil(seconds / 0.05));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          controller.step(dt);
        }
        ui.updateTimerDisplay();
      },
      pause() {
        controller.paused = true;
      },
      resume() {
        controller.paused = false;
      },
      startGame() {
        controller.startNewRun();
      },
      triggerSurge() {
        controller.triggerVoltageSurgeNow();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWwwOFgzRC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi9zcmMvbGV2ZWxzLnRzIiwgIi4uL3NyYy9nYW1lQ29udHJvbGxlci50cyIsICIuLi9zcmMvc2NlbmVzL1ZhdWx0U2NlbmUudHMiLCAiLi4vc3JjL3VpL0NpcGhlclVJLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBWYXVsdEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBDaXBoZXJDb250cm9sbGVyIH0gZnJvbSAnLi9nYW1lQ29udHJvbGxlcic7XG5pbXBvcnQgeyBWYXVsdFNjZW5lIH0gZnJvbSAnLi9zY2VuZXMvVmF1bHRTY2VuZSc7XG5pbXBvcnQgeyBDaXBoZXJVSSB9IGZyb20gJy4vdWkvQ2lwaGVyVUknO1xuXG5hc3luYyBmdW5jdGlvbiBib290c3RyYXAoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBQcm9jZWVkIGV2ZW4gaWYgZm9udCByZWFkaW5lc3MgcmVqZWN0c1xuICAgIH1cbiAgfVxuXG4gIC8vIEtpY2sgb2ZmIGF1ZGlvIGFzc2V0IHByZWxvYWRpbmcgaW4gYmFja2dyb3VuZFxuICB2b2lkIFZhdWx0QXVkaW8uaW5pdCgpO1xuXG4gIGNvbnN0IGdhbWVSb290ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dhbWUtcm9vdCcpO1xuICBjb25zdCB1aVJvb3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktcm9vdCcpO1xuICBpZiAoIWdhbWVSb290IHx8ICF1aVJvb3QpIHJldHVybjtcblxuICBjb25zdCBjb250cm9sbGVyID0gbmV3IENpcGhlckNvbnRyb2xsZXIoKTtcbiAgY29uc3QgdWkgPSBuZXcgQ2lwaGVyVUkodWlSb290LCBjb250cm9sbGVyKTtcblxuICBjb25zdCBwaGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6IGdhbWVSb290LFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDcxNDE5JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbVmF1bHRTY2VuZV0sXG4gIH0pO1xuXG4gIC8vIEhhbmRsZSBXZWJHTCBjb250ZXh0IGxvc3MgZ3JhY2VmdWxseVxuICBwaGFzZXJHYW1lLmNhbnZhcz8uYWRkRXZlbnRMaXN0ZW5lcignd2ViZ2xjb250ZXh0bG9zdCcsIChlKSA9PiB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBNYWluIHNpbXVsYXRpb24gdGlja2VyIGFsaWduZWQgdG8gckFGXG4gIGxldCBsYXN0VHMgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgY29uc3QgdGljayA9IChub3c6IG51bWJlcikgPT4ge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oKG5vdyAtIGxhc3RUcykgLyAxMDAwLCAwLjEpO1xuICAgIGxhc3RUcyA9IG5vdztcbiAgICBjb250cm9sbGVyLnN0ZXAoZHQpO1xuICAgIHVpLnVwZGF0ZVRpbWVyRGlzcGxheSgpO1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfTtcbiAgcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuXG4gIC8vIEV4cG9zZSBkZXRlcm1pbmlzdGljIHdpbmRvdy5nYW1lIGhhbmRsZSBmb3IgcGxheXRlc3RpbmcgJiBkZWJ1Z2dpbmdcbiAgd2luZG93LmdhbWUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIGNvbnRyb2xsZXIuZ2V0U25hcHNob3QoKTtcbiAgICB9LFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5jZWlsKHNlY29uZHMgLyAwLjA1KSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICBjb250cm9sbGVyLnN0ZXAoZHQpO1xuICAgICAgfVxuICAgICAgdWkudXBkYXRlVGltZXJEaXNwbGF5KCk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGNvbnRyb2xsZXIucGF1c2VkID0gdHJ1ZTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGNvbnRyb2xsZXIucGF1c2VkID0gZmFsc2U7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBjb250cm9sbGVyLnN0YXJ0TmV3UnVuKCk7XG4gICAgfSxcbiAgICB0cmlnZ2VyU3VyZ2UoKSB7XG4gICAgICBjb250cm9sbGVyLnRyaWdnZXJWb2x0YWdlU3VyZ2VOb3coKTtcbiAgICB9LFxuICB9O1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbyB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5jb25zdCBhdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgYmdtVm9sdW1lOiAwLjMyLFxuICBzZnhWb2x1bWU6IDAuNzIsXG4gIG11dGVTdG9yYWdlS2V5OiAndHdpbl9sb2NrX2NpcGhlcl92YXVsdF9tdXRlJyxcbiAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbn0pO1xuXG5sZXQgbG9hZGVkID0gZmFsc2U7XG5sZXQgdW5sb2NrZWQgPSBmYWxzZTtcblxuZXhwb3J0IGNvbnN0IFZhdWx0QXVkaW8gPSB7XG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGxvYWRlZCkgcmV0dXJuO1xuICAgIGxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgYXVkaW8ubG9hZCh7XG4gICAgICBiZ206ICdhc3NldHMvYXVkaW8vdmF1bHRfYmdtLm1wMycsXG4gICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9icmFzc19jbGljay53YXYnLFxuICAgICAgY2x1bms6ICdhc3NldHMvYXVkaW8vZ2Vhcl9jbHVuay53YXYnLFxuICAgICAgemFwOiAnYXNzZXRzL2F1ZGlvL3NwYXJrX3phcC53YXYnLFxuICAgICAgYW5uaWhpbGF0ZTogJ2Fzc2V0cy9hdWRpby9hbm5paGlsYXRlLndhdicsXG4gICAgICB0dW1ibGVyOiAnYXNzZXRzL2F1ZGlvL3R1bWJsZXJfbG9jay53YXYnLFxuICAgICAgdW5sb2NrOiAnYXNzZXRzL2F1ZGlvL3ZhdWx0X3VubG9jay53YXYnLFxuICAgICAgc3VyZ2U6ICdhc3NldHMvYXVkaW8vdm9sdGFnZV9zdXJnZS53YXYnLFxuICAgIH0pO1xuICB9LFxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIGlmICghdW5sb2NrZWQpIHtcbiAgICAgIHVubG9ja2VkID0gdHJ1ZTtcbiAgICAgIGF1ZGlvLnVubG9jaygpO1xuICAgICAgYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfSxcblxuICBwbGF5Q2xpY2soKTogdm9pZCB7XG4gICAgYXVkaW8ucGxheVNmeCgnY2xpY2snLCB7IHZvbHVtZTogMC41NSwgaml0dGVyOiAwLjA2IH0pO1xuICB9LFxuXG4gIHBsYXlDbHVuaygpOiB2b2lkIHtcbiAgICBhdWRpby5wbGF5U2Z4KCdjbHVuaycsIHsgdm9sdW1lOiAwLjcsIGppdHRlcjogMC4wNSB9KTtcbiAgfSxcblxuICBwbGF5WmFwKCk6IHZvaWQge1xuICAgIGF1ZGlvLnBsYXlTZngoJ3phcCcsIHsgdm9sdW1lOiAwLjc4LCBqaXR0ZXI6IDAuMDggfSk7XG4gIH0sXG5cbiAgcGxheUFubmloaWxhdGUoKTogdm9pZCB7XG4gICAgYXVkaW8ucGxheVNmeCgnYW5uaWhpbGF0ZScsIHsgdm9sdW1lOiAwLjg1IH0pO1xuICB9LFxuXG4gIHBsYXlUdW1ibGVyKCk6IHZvaWQge1xuICAgIGF1ZGlvLnBsYXlTZngoJ3R1bWJsZXInLCB7IHZvbHVtZTogMC44IH0pO1xuICB9LFxuXG4gIHBsYXlVbmxvY2soKTogdm9pZCB7XG4gICAgYXVkaW8ucGxheVNmeCgndW5sb2NrJywgeyB2b2x1bWU6IDAuOSB9KTtcbiAgfSxcblxuICBwbGF5U3VyZ2UoKTogdm9pZCB7XG4gICAgYXVkaW8ucGxheVNmeCgnc3VyZ2UnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgfSxcblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIGF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICByZXR1cm4gYXVkaW8uaXNNdXRlZCgpO1xuICB9LFxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIGF1ZGlvLmlzTXV0ZWQoKTtcbiAgfSxcbn07XG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICcuL2luZGV4LmpzJ1xuXG5leHBvcnQgeyBFdmVudEVtaXR0ZXIgfVxuZXhwb3J0IGRlZmF1bHQgRXZlbnRFbWl0dGVyXG4iLCAiaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcblxuZXhwb3J0IGludGVyZmFjZSBHYW1lRXZlbnRzIHtcbiAgJ3ZmeDpjbGljayc6ICgpID0+IHZvaWQ7XG4gICd2Zng6Z2VhclNwaW4nOiAoZGlyOiBudW1iZXIpID0+IHZvaWQ7XG4gICd2Zng6ZXJyb3InOiAobWVzc2FnZT86IHN0cmluZykgPT4gdm9pZDtcbiAgJ3ZmeDphbm5paGlsYXRlJzogKHZhcmlhYmxlOiAneCcgfCAneScpID0+IHZvaWQ7XG4gICd2Zng6dHVtYmxlckxvY2snOiAoKSA9PiB2b2lkO1xuICAndmZ4OnZhdWx0VW5sb2NrJzogKCkgPT4gdm9pZDtcbiAgJ3ZmeDpzdXJnZVdhcm5pbmcnOiAocm93OiAnQScgfCAnQicpID0+IHZvaWQ7XG4gICd2Zng6c3VyZ2VTdHJpa2UnOiAocm93OiAnQScgfCAnQicpID0+IHZvaWQ7XG4gICdzdGF0ZTpjaGFuZ2VkJzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVFdmVudHMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4iLCAiaW1wb3J0IHR5cGUge1xuICBCYWNrU3ViU3RhdGUsXG4gIElzb2xhdGVkRXhwcmVzc2lvbixcbiAgTGluZWFyRXF1YXRpb24sXG4gIFJlZHVjZWRFcXVhdGlvbixcbiAgVmFyaWFibGVOYW1lLFxuICBWYXVsdExldmVsLFxufSBmcm9tICcuL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFZBVUxUX0xFVkVMUzogVmF1bHRMZXZlbFtdID0gW1xuICB7XG4gICAgaWQ6IDEsXG4gICAgcm9tYW46ICdJJyxcbiAgICBuYW1lOiAnVEhFIFZFU1RJQlVMRScsXG4gICAgc3VidGl0bGU6ICdQcmUtaXNvbGF0ZWQgY2lwaGVyIFx1MjAxNCBpZGVhbCBmb3IgU3Vic3RpdHV0aW9uIG9yIHNpbXBsZSBFbGltaW5hdGlvbicsXG4gICAgLy8geSA9IDJ4ICsgMSAgPT4gLTJ4ICsgMXkgPSAxXG4gICAgZXFBOiB7IGE6IC0yLCBiOiAxLCBjOiAxLCBwcmVJc29sYXRlZDogJ3knIH0sXG4gICAgLy8gM3ggKyB5ID0gMTFcbiAgICBlcUI6IHsgYTogMywgYjogMSwgYzogMTEgfSxcbiAgICBzb2xYOiAyLFxuICAgIHNvbFk6IDUsXG4gICAgdGltZUxpbWl0OiAxMjAsXG4gICAgc3VyZ2VJbnRlcnZhbDogMCxcbiAgICByZWNvbW1lbmRlZDogJ3N1YnN0aXR1dGlvbicsXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICByb21hbjogJ0lJJyxcbiAgICBuYW1lOiAnQlJBU1MgTUVSSURJQU4nLFxuICAgIHN1YnRpdGxlOiAnT3Bwb3NpdGUgeS1jb2VmZmljaWVudHMgYWxpZ25lZCBcdTIwMTQgd2F0Y2ggZm9yIFZvbHRhZ2UgU3VyZ2VzJyxcbiAgICAvLyAyeCArIHkgPSA3XG4gICAgZXFBOiB7IGE6IDIsIGI6IDEsIGM6IDcgfSxcbiAgICAvLyAzeCAtIHkgPSA4XG4gICAgZXFCOiB7IGE6IDMsIGI6IC0xLCBjOiA4IH0sXG4gICAgc29sWDogMyxcbiAgICBzb2xZOiAxLFxuICAgIHRpbWVMaW1pdDogMTE1LFxuICAgIHN1cmdlSW50ZXJ2YWw6IDIyLFxuICAgIHJlY29tbWVuZGVkOiAnZWxpbWluYXRpb24nLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgcm9tYW46ICdJSUknLFxuICAgIG5hbWU6ICdDTE9DS1dPUksgQ0lTVEVSTicsXG4gICAgc3VidGl0bGU6ICdTY2FsZSBhIHJvdyBvciBpc29sYXRlIHggdG8gYnJlYWsgdGhlIGlubmVyIGxvY2snLFxuICAgIC8vIHggKyAyeSA9IDEwXG4gICAgZXFBOiB7IGE6IDEsIGI6IDIsIGM6IDEwIH0sXG4gICAgLy8gM3ggKyA0eSA9IDIyXG4gICAgZXFCOiB7IGE6IDMsIGI6IDQsIGM6IDIyIH0sXG4gICAgc29sWDogMixcbiAgICBzb2xZOiA0LFxuICAgIHRpbWVMaW1pdDogMTEwLFxuICAgIHN1cmdlSW50ZXJ2YWw6IDIwLFxuICAgIHJlY29tbWVuZGVkOiAnZWxpbWluYXRpb24nLFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgcm9tYW46ICdJVicsXG4gICAgbmFtZTogJ0dJTERFRCBEWU5BTU8nLFxuICAgIHN1YnRpdGxlOiAnTmVnYXRpdmUgY29lZmZpY2llbnRzICYgdm9sdGFnZSBzdXJnZXMgdGVzdCB5b3VyIHByZWNpc2lvbicsXG4gICAgLy8gMnggKyAzeSA9IDEzXG4gICAgZXFBOiB7IGE6IDIsIGI6IDMsIGM6IDEzIH0sXG4gICAgLy8gNHggLSB5ID0gNVxuICAgIGVxQjogeyBhOiA0LCBiOiAtMSwgYzogNSB9LFxuICAgIHNvbFg6IDIsXG4gICAgc29sWTogMyxcbiAgICB0aW1lTGltaXQ6IDExMCxcbiAgICBzdXJnZUludGVydmFsOiAxOCxcbiAgICByZWNvbW1lbmRlZDogJ2VsaW1pbmF0aW9uJyxcbiAgfSxcbiAge1xuICAgIGlkOiA1LFxuICAgIHJvbWFuOiAnVicsXG4gICAgbmFtZTogJ09CU0lESUFOIFNBTkNUVU0nLFxuICAgIHN1YnRpdGxlOiAnU2NhbGUgYm90aCByb3dzIHRvIGFubmloaWxhdGUgYSB2YXJpYWJsZSBjbGVhbmx5JyxcbiAgICAvLyAzeCArIDJ5ID0gNFxuICAgIGVxQTogeyBhOiAzLCBiOiAyLCBjOiA0IH0sXG4gICAgLy8gMnggKyA1eSA9IC0xXG4gICAgZXFCOiB7IGE6IDIsIGI6IDUsIGM6IC0xIH0sXG4gICAgc29sWDogMixcbiAgICBzb2xZOiAtMSxcbiAgICB0aW1lTGltaXQ6IDExNSxcbiAgICBzdXJnZUludGVydmFsOiAxOCxcbiAgICByZWNvbW1lbmRlZDogJ2VsaW1pbmF0aW9uJyxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIHJvbWFuOiAnVkknLFxuICAgIG5hbWU6ICdUSEUgTUFTVEVSIENJUEhFUicsXG4gICAgc3VidGl0bGU6ICdEdWFsLXJvdyBzY2FsaW5nIHVuZGVyIGhpZ2gtdm9sdGFnZSB2YXVsdCBwcmVzc3VyZScsXG4gICAgLy8gNHggLSAzeSA9IDE3XG4gICAgZXFBOiB7IGE6IDQsIGI6IC0zLCBjOiAxNyB9LFxuICAgIC8vIDN4ICsgMnkgPSAwXG4gICAgZXFCOiB7IGE6IDMsIGI6IDIsIGM6IDAgfSxcbiAgICBzb2xYOiAyLFxuICAgIHNvbFk6IC0zLFxuICAgIHRpbWVMaW1pdDogMTIwLFxuICAgIHN1cmdlSW50ZXJ2YWw6IDE3LFxuICAgIHJlY29tbWVuZGVkOiAnZWxpbWluYXRpb24nLFxuICB9LFxuXTtcblxuZXhwb3J0IGZ1bmN0aW9uIGdjZChhOiBudW1iZXIsIGI6IG51bWJlcik6IG51bWJlciB7XG4gIGxldCB4ID0gTWF0aC5hYnMoTWF0aC50cnVuYyhhKSk7XG4gIGxldCB5ID0gTWF0aC5hYnMoTWF0aC50cnVuYyhiKSk7XG4gIHdoaWxlICh5ICE9PSAwKSB7XG4gICAgY29uc3QgdCA9IHk7XG4gICAgeSA9IHggJSB5O1xuICAgIHggPSB0O1xuICB9XG4gIHJldHVybiB4O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZXF1YXRpb25HY2QoZXE6IExpbmVhckVxdWF0aW9uKTogbnVtYmVyIHtcbiAgcmV0dXJuIGdjZChnY2QoZXEuYSwgZXEuYiksIGVxLmMpO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gc2NhbGVFcXVhdGlvbihlcTogTGluZWFyRXF1YXRpb24sIG11bHQ6IG51bWJlcik6IExpbmVhckVxdWF0aW9uIHtcbiAgcmV0dXJuIHtcbiAgICBhOiBlcS5hICogbXVsdCxcbiAgICBiOiBlcS5iICogbXVsdCxcbiAgICBjOiBlcS5jICogbXVsdCxcbiAgICBwcmVJc29sYXRlZDogbXVsdCA9PT0gMSA/IGVxLnByZUlzb2xhdGVkIDogdW5kZWZpbmVkLFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0VGVybShjb2VmZjogbnVtYmVyLCB2YXJpYWJsZTogc3RyaW5nLCBpc0ZpcnN0OiBib29sZWFuKTogc3RyaW5nIHtcbiAgaWYgKGNvZWZmID09PSAwKSByZXR1cm4gJyc7XG4gIGNvbnN0IGFicyA9IE1hdGguYWJzKGNvZWZmKTtcbiAgY29uc3QgY29lZmZTdHIgPSBhYnMgPT09IDEgPyAnJyA6IFN0cmluZyhhYnMpO1xuICBpZiAoaXNGaXJzdCkge1xuICAgIHJldHVybiBjb2VmZiA8IDAgPyBgLSR7Y29lZmZTdHJ9JHt2YXJpYWJsZX1gIDogYCR7Y29lZmZTdHJ9JHt2YXJpYWJsZX1gO1xuICB9XG4gIHJldHVybiBjb2VmZiA8IDAgPyBgIC0gJHtjb2VmZlN0cn0ke3ZhcmlhYmxlfWAgOiBgICsgJHtjb2VmZlN0cn0ke3ZhcmlhYmxlfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRFeHByZXNzaW9uKGNvZWZmT3RoZXI6IG51bWJlciwgb3RoZXJWYXI6IFZhcmlhYmxlTmFtZSwgY29uc3RhbnQ6IG51bWJlcik6IHN0cmluZyB7XG4gIGxldCBvdXQgPSAnJztcbiAgaWYgKGNvZWZmT3RoZXIgIT09IDApIHtcbiAgICBvdXQgKz0gZm9ybWF0VGVybShjb2VmZk90aGVyLCBvdGhlclZhciwgdHJ1ZSk7XG4gICAgaWYgKGNvbnN0YW50ID4gMCkgb3V0ICs9IGAgKyAke2NvbnN0YW50fWA7XG4gICAgZWxzZSBpZiAoY29uc3RhbnQgPCAwKSBvdXQgKz0gYCAtICR7TWF0aC5hYnMoY29uc3RhbnQpfWA7XG4gIH0gZWxzZSB7XG4gICAgb3V0ID0gU3RyaW5nKGNvbnN0YW50KTtcbiAgfVxuICByZXR1cm4gb3V0O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZm9ybWF0U3RhbmRhcmRFcShlcTogTGluZWFyRXF1YXRpb24pOiBzdHJpbmcge1xuICBsZXQgbGhzID0gJyc7XG4gIGlmIChlcS5hICE9PSAwKSB7XG4gICAgbGhzICs9IGZvcm1hdFRlcm0oZXEuYSwgJ3gnLCB0cnVlKTtcbiAgfVxuICBpZiAoZXEuYiAhPT0gMCkge1xuICAgIGxocyArPSBmb3JtYXRUZXJtKGVxLmIsICd5JywgbGhzLmxlbmd0aCA9PT0gMCk7XG4gIH1cbiAgaWYgKGxocy5sZW5ndGggPT09IDApIGxocyA9ICcwJztcbiAgcmV0dXJuIGAke2xoc30gPSAke2VxLmN9YDtcbn1cblxuLyoqXG4gKiBDaGVja3MgaWYgYHZhcmlhYmxlYCBjYW4gYmUgY2xlYW5seSBpc29sYXRlZCBpbiBgZXFgIHdpdGggaW50ZWdlciBjb2VmZmljaWVudHMuXG4gKiBGcm9tIGEqeCArIGIqeSA9IGM6XG4gKiAgIHggPSAoLWIvYSkqeSArIChjL2EpXG4gKiAgIHkgPSAoLWEvYikqeCArIChjL2IpXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiB0cnlJc29sYXRlVmFyaWFibGUoXG4gIGVxOiBMaW5lYXJFcXVhdGlvbixcbiAgc291cmNlUm93OiAnQScgfCAnQicsXG4gIHZhcmlhYmxlOiBWYXJpYWJsZU5hbWVcbik6IElzb2xhdGVkRXhwcmVzc2lvbiB8IG51bGwge1xuICBjb25zdCBkZW5vbSA9IHZhcmlhYmxlID09PSAneCcgPyBlcS5hIDogZXEuYjtcbiAgaWYgKGRlbm9tID09PSAwKSByZXR1cm4gbnVsbDtcbiAgY29uc3Qgb3RoZXJDb2VmZiA9IHZhcmlhYmxlID09PSAneCcgPyBlcS5iIDogZXEuYTtcbiAgY29uc3Qgb3RoZXJWYXI6IFZhcmlhYmxlTmFtZSA9IHZhcmlhYmxlID09PSAneCcgPyAneScgOiAneCc7XG5cbiAgaWYgKCgtb3RoZXJDb2VmZikgJSBkZW5vbSAhPT0gMCB8fCBlcS5jICUgZGVub20gIT09IDApIHtcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuXG4gIGNvbnN0IGNvZWZmT3RoZXIgPSAoLW90aGVyQ29lZmYpIC8gZGVub207XG4gIGNvbnN0IGNvbnN0YW50ID0gZXEuYyAvIGRlbm9tO1xuICBjb25zdCBleHByVGV4dCA9IGZvcm1hdEV4cHJlc3Npb24oY29lZmZPdGhlciwgb3RoZXJWYXIsIGNvbnN0YW50KTtcbiAgcmV0dXJuIHtcbiAgICBzb3VyY2VSb3csXG4gICAgdmFyaWFibGUsXG4gICAgb3RoZXJWYXIsXG4gICAgY29lZmZPdGhlcixcbiAgICBjb25zdGFudCxcbiAgICBleHByVGV4dCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdERpc3BsYXlFcShlcTogTGluZWFyRXF1YXRpb24sIHByZWZlclByZUlzb2xhdGVkID0gZmFsc2UpOiBzdHJpbmcge1xuICBpZiAocHJlZmVyUHJlSXNvbGF0ZWQgJiYgZXEucHJlSXNvbGF0ZWQpIHtcbiAgICBjb25zdCBpc28gPSB0cnlJc29sYXRlVmFyaWFibGUoZXEsICdBJywgZXEucHJlSXNvbGF0ZWQpO1xuICAgIGlmIChpc28pIHJldHVybiBgJHtpc28udmFyaWFibGV9ID0gJHtpc28uZXhwclRleHR9YDtcbiAgfVxuICByZXR1cm4gZm9ybWF0U3RhbmRhcmRFcShlcSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUVsaW1pbmF0aW9uKFxuICBlcUE6IExpbmVhckVxdWF0aW9uLFxuICBtdWx0QTogbnVtYmVyLFxuICBlcUI6IExpbmVhckVxdWF0aW9uLFxuICBtdWx0QjogbnVtYmVyXG4pOiB7IGNhbmNlbHM6IFZhcmlhYmxlTmFtZSB8IG51bGw7IHJlZHVjZWQ6IFJlZHVjZWRFcXVhdGlvbiB8IG51bGwgfSB7XG4gIGNvbnN0IHNBID0gc2NhbGVFcXVhdGlvbihlcUEsIG11bHRBKTtcbiAgY29uc3Qgc0IgPSBzY2FsZUVxdWF0aW9uKGVxQiwgbXVsdEIpO1xuICBjb25zdCBzdW1BID0gc0EuYSArIHNCLmE7XG4gIGNvbnN0IHN1bUIgPSBzQS5iICsgc0IuYjtcbiAgY29uc3Qgc3VtQyA9IHNBLmMgKyBzQi5jO1xuXG4gIGlmIChzdW1BID09PSAwICYmIHN1bUIgIT09IDApIHtcbiAgICByZXR1cm4ge1xuICAgICAgY2FuY2VsczogJ3gnLFxuICAgICAgcmVkdWNlZDoge1xuICAgICAgICB2YXJpYWJsZTogJ3knLFxuICAgICAgICBjb2VmZjogc3VtQixcbiAgICAgICAgcmhzOiBzdW1DLFxuICAgICAgICBtZXRob2Q6ICdlbGltaW5hdGlvbicsXG4gICAgICB9LFxuICAgIH07XG4gIH1cbiAgaWYgKHN1bUIgPT09IDAgJiYgc3VtQSAhPT0gMCkge1xuICAgIHJldHVybiB7XG4gICAgICBjYW5jZWxzOiAneScsXG4gICAgICByZWR1Y2VkOiB7XG4gICAgICAgIHZhcmlhYmxlOiAneCcsXG4gICAgICAgIGNvZWZmOiBzdW1BLFxuICAgICAgICByaHM6IHN1bUMsXG4gICAgICAgIG1ldGhvZDogJ2VsaW1pbmF0aW9uJyxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuICByZXR1cm4geyBjYW5jZWxzOiBudWxsLCByZWR1Y2VkOiBudWxsIH07XG59XG5cbi8qKlxuICogU3Vic3RpdHV0ZXMgYGlzb2AgKGUuZy4geSA9IGNvZWZmT3RoZXIgKiB4ICsgY29uc3RhbnQpIGludG8gYHRhcmdldEVxYCAoYSp4ICsgYip5ID0gYykuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBhcHBseVN1YnN0aXR1dGlvbihcbiAgaXNvOiBJc29sYXRlZEV4cHJlc3Npb24sXG4gIHRhcmdldEVxOiBMaW5lYXJFcXVhdGlvblxuKTogUmVkdWNlZEVxdWF0aW9uIHtcbiAgY29uc3Qgc3ViQ29lZmYgPSBpc28udmFyaWFibGUgPT09ICd4JyA/IHRhcmdldEVxLmEgOiB0YXJnZXRFcS5iO1xuICBjb25zdCBrZWVwQ29lZmYgPSBpc28udmFyaWFibGUgPT09ICd4JyA/IHRhcmdldEVxLmIgOiB0YXJnZXRFcS5hO1xuICBjb25zdCBrZWVwVmFyID0gaXNvLm90aGVyVmFyO1xuXG4gIC8vIEV4cGFuZGVkOiBrZWVwQ29lZmYgKiBrZWVwVmFyICsgc3ViQ29lZmYgKiAoY29lZmZPdGhlciAqIGtlZXBWYXIgKyBjb25zdGFudCkgPSB0YXJnZXRFcS5jXG4gIGNvbnN0IHRvdGFsVmFyQ29lZmYgPSBrZWVwQ29lZmYgKyBzdWJDb2VmZiAqIGlzby5jb2VmZk90aGVyO1xuICBjb25zdCBjb25zdFRlcm0gPSBzdWJDb2VmZiAqIGlzby5jb25zdGFudDtcbiAgY29uc3QgZmluYWxSaHMgPSB0YXJnZXRFcS5jIC0gY29uc3RUZXJtO1xuXG4gIC8vIEJ1aWxkIHJlYWRhYmxlIGV4cGFuc2lvbiBzdGVwc1xuICBjb25zdCBrZWVwUGFydCA9IGZvcm1hdFRlcm0oa2VlcENvZWZmLCBrZWVwVmFyLCB0cnVlKTtcbiAgbGV0IHN1YlBhcnQgPSAnJztcbiAgY29uc3QgYWJzU3ViID0gTWF0aC5hYnMoc3ViQ29lZmYpO1xuICBjb25zdCBzdWJDb2VmZlN0ciA9IGFic1N1YiA9PT0gMSA/ICcnIDogU3RyaW5nKGFic1N1Yik7XG4gIGlmIChrZWVwUGFydCkge1xuICAgIHN1YlBhcnQgPSBzdWJDb2VmZiA8IDAgPyBgIC0gJHtzdWJDb2VmZlN0cn0oJHtpc28uZXhwclRleHR9KWAgOiBgICsgJHtzdWJDb2VmZlN0cn0oJHtpc28uZXhwclRleHR9KWA7XG4gIH0gZWxzZSB7XG4gICAgc3ViUGFydCA9IHN1YkNvZWZmIDwgMCA/IGAtJHtzdWJDb2VmZlN0cn0oJHtpc28uZXhwclRleHR9KWAgOiBgJHtzdWJDb2VmZlN0cn0oJHtpc28uZXhwclRleHR9KWA7XG4gIH1cblxuICBjb25zdCBzdGVwMSA9IGAke2tlZXBQYXJ0fSR7c3ViUGFydH0gPSAke3RhcmdldEVxLmN9YDtcbiAgY29uc3Qgc3RlcDJMaHMgPSBgJHtmb3JtYXRUZXJtKHRvdGFsVmFyQ29lZmYsIGtlZXBWYXIsIHRydWUpfSR7XG4gICAgY29uc3RUZXJtID4gMCA/IGAgKyAke2NvbnN0VGVybX1gIDogY29uc3RUZXJtIDwgMCA/IGAgLSAke01hdGguYWJzKGNvbnN0VGVybSl9YCA6ICcnXG4gIH1gO1xuICBjb25zdCBzdGVwMiA9IGNvbnN0VGVybSAhPT0gMCA/IGAke3N0ZXAyTGhzfSA9ICR7dGFyZ2V0RXEuY31gIDogYCR7Zm9ybWF0VGVybSh0b3RhbFZhckNvZWZmLCBrZWVwVmFyLCB0cnVlKX0gPSAke2ZpbmFsUmhzfWA7XG5cbiAgcmV0dXJuIHtcbiAgICB2YXJpYWJsZToga2VlcFZhcixcbiAgICBjb2VmZjogdG90YWxWYXJDb2VmZixcbiAgICByaHM6IGZpbmFsUmhzLFxuICAgIGV4cGFuc2lvblN0ZXBzOiBjb25zdFRlcm0gIT09IDAgPyBbc3RlcDEsIHN0ZXAyXSA6IFtzdGVwMV0sXG4gICAgbWV0aG9kOiAnc3Vic3RpdHV0aW9uJyxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGJ1aWxkQmFja1N1YlN0YXRlKFxuICBlcUE6IExpbmVhckVxdWF0aW9uLFxuICBlcUI6IExpbmVhckVxdWF0aW9uLFxuICBrbm93blZhcjogVmFyaWFibGVOYW1lLFxuICBrbm93blZhbDogbnVtYmVyXG4pOiBCYWNrU3ViU3RhdGUge1xuICBjb25zdCB0YXJnZXRWYXI6IFZhcmlhYmxlTmFtZSA9IGtub3duVmFyID09PSAneCcgPyAneScgOiAneCc7XG4gIC8vIFByZWZlciB0aGUgZXF1YXRpb24gd2hlcmUgdGhlIHRhcmdldCB2YXJpYWJsZSBoYXMgdGhlIHNtYWxsZXN0IHxjb2VmZnwgKGVzcGVjaWFsbHkgMSBvciAtMSlcbiAgY29uc3QgY29lZmZBID0gTWF0aC5hYnModGFyZ2V0VmFyID09PSAneCcgPyBlcUEuYSA6IGVxQS5iKTtcbiAgY29uc3QgY29lZmZCID0gTWF0aC5hYnModGFyZ2V0VmFyID09PSAneCcgPyBlcUIuYSA6IGVxQi5iKTtcbiAgY29uc3QgdXNlQSA9IGNvZWZmQSA+IDAgJiYgKGNvZWZmQiA9PT0gMCB8fCBjb2VmZkEgPD0gY29lZmZCKTtcbiAgY29uc3QgZXEgPSB1c2VBID8gZXFBIDogZXFCO1xuICBjb25zdCBzb3VyY2VSb3c6ICdBJyB8ICdCJyA9IHVzZUEgPyAnQScgOiAnQic7XG5cbiAgY29uc3Qga25vd25Db2VmZiA9IGtub3duVmFyID09PSAneCcgPyBlcS5hIDogZXEuYjtcbiAgY29uc3QgdGFyZ2V0Q29lZmYgPSB0YXJnZXRWYXIgPT09ICd4JyA/IGVxLmEgOiBlcS5iO1xuICBjb25zdCBwcm9kdWN0ID0ga25vd25Db2VmZiAqIGtub3duVmFsO1xuICBjb25zdCB0YXJnZXRSaHMgPSBlcS5jIC0gcHJvZHVjdDtcblxuICAvLyBGb3JtYXQgc3Vic3RpdHV0ZWRUZXh0IG5pY2VseVxuICBsZXQgc3Vic3RpdHV0ZWRUZXh0ID0gJyc7XG4gIGlmIChrbm93blZhciA9PT0gJ3gnKSB7XG4gICAgY29uc3QgeFBhcnQgPSBrbm93bkNvZWZmID09PSAxID8gYCgke2tub3duVmFsfSlgIDoga25vd25Db2VmZiA9PT0gLTEgPyBgLSgke2tub3duVmFsfSlgIDogYCR7a25vd25Db2VmZn0oJHtrbm93blZhbH0pYDtcbiAgICBjb25zdCB5UGFydCA9IGZvcm1hdFRlcm0oZXEuYiwgJ3knLCBmYWxzZSk7XG4gICAgc3Vic3RpdHV0ZWRUZXh0ID0gYCR7eFBhcnR9JHt5UGFydH0gPSAke2VxLmN9YDtcbiAgfSBlbHNlIHtcbiAgICBjb25zdCB4UGFydCA9IGZvcm1hdFRlcm0oZXEuYSwgJ3gnLCB0cnVlKTtcbiAgICBjb25zdCBhYnNCID0gTWF0aC5hYnMoZXEuYik7XG4gICAgY29uc3QgYlN0ciA9IGFic0IgPT09IDEgPyAnJyA6IFN0cmluZyhhYnNCKTtcbiAgICBjb25zdCB5UGFydCA9IGVxLmIgPCAwID8gYCAtICR7YlN0cn0oJHtrbm93blZhbH0pYCA6IGAgKyAke2JTdHJ9KCR7a25vd25WYWx9KWA7XG4gICAgc3Vic3RpdHV0ZWRUZXh0ID0gYCR7eFBhcnR9JHt5UGFydH0gPSAke2VxLmN9YDtcbiAgfVxuXG4gIGNvbnN0IHRhcmdldFRlcm1GaXJzdCA9IGZvcm1hdFRlcm0odGFyZ2V0Q29lZmYsIHRhcmdldFZhciwgdHJ1ZSk7XG4gIGNvbnN0IHRhcmdldFRlcm1TZWNvbmQgPSBmb3JtYXRUZXJtKHRhcmdldENvZWZmLCB0YXJnZXRWYXIsIGZhbHNlKTtcbiAgY29uc3Qgc2ltcGxpZmllZFRleHQgPVxuICAgIHByb2R1Y3QgPT09IDBcbiAgICAgID8gYCR7dGFyZ2V0VGVybUZpcnN0fSA9ICR7ZXEuY31gXG4gICAgICA6IGtub3duVmFyID09PSAneCdcbiAgICAgID8gYCR7cHJvZHVjdH0ke3RhcmdldFRlcm1TZWNvbmR9ID0gJHtlcS5jfWBcbiAgICAgIDogYCR7dGFyZ2V0VGVybUZpcnN0fSAke3Byb2R1Y3QgPCAwID8gYC0gJHtNYXRoLmFicyhwcm9kdWN0KX1gIDogYCsgJHtwcm9kdWN0fWB9ID0gJHtlcS5jfWA7XG5cbiAgcmV0dXJuIHtcbiAgICBzb3VyY2VSb3csXG4gICAga25vd25WYXIsXG4gICAga25vd25WYWwsXG4gICAgdGFyZ2V0VmFyLFxuICAgIHRhcmdldENvZWZmLFxuICAgIHRhcmdldFJocyxcbiAgICBzdWJzdGl0dXRlZFRleHQsXG4gICAgc2ltcGxpZmllZFRleHQsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRTaW5nbGVWYXJFcShjb2VmZjogbnVtYmVyLCB2YXJpYWJsZTogVmFyaWFibGVOYW1lLCByaHM6IG51bWJlcik6IHN0cmluZyB7XG4gIHJldHVybiBgJHtmb3JtYXRUZXJtKGNvZWZmLCB2YXJpYWJsZSwgdHJ1ZSl9ID0gJHtyaHN9YDtcbn1cbiIsICJpbXBvcnQgeyBWYXVsdEF1ZGlvIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi9ldmVudHMnO1xuaW1wb3J0IHtcbiAgVkFVTFRfTEVWRUxTLFxuICBhcHBseVN1YnN0aXR1dGlvbixcbiAgYnVpbGRCYWNrU3ViU3RhdGUsXG4gIGVxdWF0aW9uR2NkLFxuICBldmFsdWF0ZUVsaW1pbmF0aW9uLFxuICB0cnlJc29sYXRlVmFyaWFibGUsXG59IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB0eXBlIHtcbiAgQmFja1N1YlN0YXRlLFxuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgSXNvbGF0ZWRFeHByZXNzaW9uLFxuICBMaW5lYXJFcXVhdGlvbixcbiAgUHV6emxlUGhhc2UsXG4gIFJlZHVjZWRFcXVhdGlvbixcbiAgU3RyYXRlZ3lNb2RlLFxuICBWYXJpYWJsZU5hbWUsXG4gIFZhdWx0TGV2ZWwsXG59IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY2xhc3MgQ2lwaGVyQ29udHJvbGxlciB7XG4gIHB1YmxpYyBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwdWJsaWMgbGV2ZWxJbmRleCA9IDA7XG4gIHB1YmxpYyBzY29yZSA9IDA7XG4gIHB1YmxpYyBzdHJlYWsgPSAwO1xuICBwdWJsaWMgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHVibGljIHRpbWVMZWZ0ID0gMTIwO1xuICBwdWJsaWMgdGltZUxpbWl0ID0gMTIwO1xuICBwdWJsaWMgc3RyYXRlZ3k6IFN0cmF0ZWd5TW9kZSA9ICdlbGltaW5hdGlvbic7XG4gIHB1YmxpYyBwaGFzZTogUHV6emxlUGhhc2UgPSAncmVkdWNlJztcblxuICBwdWJsaWMgZXFBOiBMaW5lYXJFcXVhdGlvbiA9IHsgYTogLTIsIGI6IDEsIGM6IDEsIHByZUlzb2xhdGVkOiAneScgfTtcbiAgcHVibGljIGVxQjogTGluZWFyRXF1YXRpb24gPSB7IGE6IDMsIGI6IDEsIGM6IDExIH07XG4gIHB1YmxpYyBtdWx0QSA9IDE7XG4gIHB1YmxpYyBtdWx0QiA9IDE7XG5cbiAgcHVibGljIGlzb2xhdGVkOiBJc29sYXRlZEV4cHJlc3Npb24gfCBudWxsID0gbnVsbDtcbiAgcHVibGljIHJlZHVjZWQ6IFJlZHVjZWRFcXVhdGlvbiB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgYmFja1N1YjogQmFja1N1YlN0YXRlIHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIHNvbHZlZFg6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICBwdWJsaWMgc29sdmVkWTogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG5cbiAgcHVibGljIHN0YXR1c01lc3NhZ2UgPSAnJztcbiAgcHVibGljIHN0YXR1c0tpbmQ6ICdpbmZvJyB8ICdzdWNjZXNzJyB8ICdlcnJvcicgfCAnc3VyZ2UnID0gJ2luZm8nO1xuICBwdWJsaWMgaW5wdXRCdWZmZXIgPSAnJztcblxuICAvLyBWb2x0YWdlIHN1cmdlIHN0YXRlXG4gIHB1YmxpYyBzdXJnZVRpbWVyID0gMDtcbiAgcHVibGljIHN1cmdlV2FybmluZyA9IGZhbHNlO1xuICBwdWJsaWMgc3VyZ2VXYXJuaW5nVGltZSA9IDA7XG4gIHB1YmxpYyBzdXJnZVRhcmdldFJvdzogJ0EnIHwgJ0InID0gJ0EnO1xuICBwdWJsaWMgc3VyZ2VDb3VudCA9IDA7XG4gIHB1YmxpYyBsYXN0TGV2ZWxCb251cyA9IDA7XG5cbiAgcHJpdmF0ZSBybmdTZWVkID0gMTMzNztcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmxvYWRMZXZlbCgwLCBmYWxzZSk7XG4gIH1cblxuICBwdWJsaWMgZ2V0IGN1cnJlbnRMZXZlbCgpOiBWYXVsdExldmVsIHtcbiAgICByZXR1cm4gVkFVTFRfTEVWRUxTW3RoaXMubGV2ZWxJbmRleF0gfHwgVkFVTFRfTEVWRUxTWzBdO1xuICB9XG5cbiAgcHJpdmF0ZSBuZXh0UmFuZCgpOiBudW1iZXIge1xuICAgIHRoaXMucm5nU2VlZCA9ICh0aGlzLnJuZ1NlZWQgKiAxNjY0NTI1ICsgMTAxMzkwNDIyMykgPj4+IDA7XG4gICAgcmV0dXJuIHRoaXMucm5nU2VlZCAvIDQyOTQ5NjcyOTY7XG4gIH1cblxuICBwdWJsaWMgc3RhcnROZXdSdW4oKTogdm9pZCB7XG4gICAgVmF1bHRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIFZhdWx0QXVkaW8ucGxheUNsdW5rKCk7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMucGF1c2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkTGV2ZWwoMCwgdHJ1ZSk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgbmV4dExldmVsKCk6IHZvaWQge1xuICAgIFZhdWx0QXVkaW8ucGxheUNsdW5rKCk7XG4gICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPj0gVkFVTFRfTEVWRUxTLmxlbmd0aCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAndmljdG9yeSc7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4ICsgMSwgdHJ1ZSk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgcmV0cnlMZXZlbCgpOiB2b2lkIHtcbiAgICBWYXVsdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgVmF1bHRBdWRpby5wbGF5Q2x1bmsoKTtcbiAgICB0aGlzLnN0cmVhayA9IDA7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5sb2FkTGV2ZWwodGhpcy5sZXZlbEluZGV4LCB0cnVlKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2FkTGV2ZWwoaW5kZXg6IG51bWJlciwgcmVzZXRNZXNzYWdlOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gTWF0aC5tYXgoMCwgTWF0aC5taW4oaW5kZXgsIFZBVUxUX0xFVkVMUy5sZW5ndGggLSAxKSk7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdXJyZW50TGV2ZWw7XG5cbiAgICB0aGlzLmVxQSA9IHsgLi4ubHZsLmVxQSB9O1xuICAgIHRoaXMuZXFCID0geyAuLi5sdmwuZXFCIH07XG4gICAgdGhpcy5tdWx0QSA9IDE7XG4gICAgdGhpcy5tdWx0QiA9IDE7XG4gICAgdGhpcy50aW1lTGltaXQgPSBsdmwudGltZUxpbWl0O1xuICAgIHRoaXMudGltZUxlZnQgPSBsdmwudGltZUxpbWl0O1xuICAgIHRoaXMuc3RyYXRlZ3kgPSBsdmwucmVjb21tZW5kZWQ7XG4gICAgdGhpcy5waGFzZSA9ICdyZWR1Y2UnO1xuICAgIHRoaXMucmVkdWNlZCA9IG51bGw7XG4gICAgdGhpcy5iYWNrU3ViID0gbnVsbDtcbiAgICB0aGlzLnNvbHZlZFggPSBudWxsO1xuICAgIHRoaXMuc29sdmVkWSA9IG51bGw7XG4gICAgdGhpcy5pbnB1dEJ1ZmZlciA9ICcnO1xuICAgIHRoaXMuc3VyZ2VUaW1lciA9IDA7XG4gICAgdGhpcy5zdXJnZVdhcm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnN1cmdlV2FybmluZ1RpbWUgPSAwO1xuICAgIHRoaXMuc3VyZ2VDb3VudCA9IDA7XG4gICAgdGhpcy5sYXN0TGV2ZWxCb251cyA9IDA7XG5cbiAgICAvLyBBdXRvLXByZXBhcmUgcHJlLWlzb2xhdGVkIGV4cHJlc3Npb24gaWYgcHJlc2VudFxuICAgIGlmICh0aGlzLmVxQS5wcmVJc29sYXRlZCkge1xuICAgICAgdGhpcy5pc29sYXRlZCA9IHRyeUlzb2xhdGVWYXJpYWJsZSh0aGlzLmVxQSwgJ0EnLCB0aGlzLmVxQS5wcmVJc29sYXRlZCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLmVxQi5wcmVJc29sYXRlZCkge1xuICAgICAgdGhpcy5pc29sYXRlZCA9IHRyeUlzb2xhdGVWYXJpYWJsZSh0aGlzLmVxQiwgJ0InLCB0aGlzLmVxQi5wcmVJc29sYXRlZCk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuaXNvbGF0ZWQgPSBudWxsO1xuICAgIH1cblxuICAgIGlmIChyZXNldE1lc3NhZ2UpIHtcbiAgICAgIHRoaXMuc3RhdHVzS2luZCA9ICdpbmZvJztcbiAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9XG4gICAgICAgIHRoaXMuc3RyYXRlZ3kgPT09ICdzdWJzdGl0dXRpb24nXG4gICAgICAgICAgPyAnRHJhZyBvciB0YXAgdGhlIGlzb2xhdGVkIGV4cHJlc3Npb24gaW50byB0aGUgbWF0Y2hpbmcgdmFyaWFibGUgc2xvdC4nXG4gICAgICAgICAgOiAnU2NhbGUgcm93cyB1bnRpbCB4IG9yIHkgY29lZmZpY2llbnRzIGFyZSBleGFjdCBvcHBvc2l0ZXMsIHRoZW4gQWRkIFJvd3MuJztcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0U3RyYXRlZ3kobW9kZTogU3RyYXRlZ3lNb2RlKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3JlZHVjZScpIHJldHVybjtcbiAgICBpZiAodGhpcy5zdHJhdGVneSA9PT0gbW9kZSkgcmV0dXJuO1xuICAgIFZhdWx0QXVkaW8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5zdHJhdGVneSA9IG1vZGU7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCd2Zng6Z2VhclNwaW4nLCBtb2RlID09PSAnZWxpbWluYXRpb24nID8gMSA6IC0xKTtcblxuICAgIGlmIChtb2RlID09PSAnc3Vic3RpdHV0aW9uJyAmJiAhdGhpcy5pc29sYXRlZCkge1xuICAgICAgaWYgKHRoaXMuZXFBLnByZUlzb2xhdGVkKSB7XG4gICAgICAgIHRoaXMuaXNvbGF0ZWQgPSB0cnlJc29sYXRlVmFyaWFibGUodGhpcy5lcUEsICdBJywgdGhpcy5lcUEucHJlSXNvbGF0ZWQpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmVxQi5wcmVJc29sYXRlZCkge1xuICAgICAgICB0aGlzLmlzb2xhdGVkID0gdHJ5SXNvbGF0ZVZhcmlhYmxlKHRoaXMuZXFCLCAnQicsIHRoaXMuZXFCLnByZUlzb2xhdGVkKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnN0YXR1c0tpbmQgPSAnaW5mbyc7XG4gICAgdGhpcy5zdGF0dXNNZXNzYWdlID1cbiAgICAgIG1vZGUgPT09ICdzdWJzdGl0dXRpb24nXG4gICAgICAgID8gJ0lzb2xhdGUgYSB2YXJpYWJsZSAob3IgdXNlIHRoZSBiYWRnZSkgYW5kIHBsYWNlIGl0IGludG8gdGhlIG90aGVyIHJvdy4nXG4gICAgICAgIDogJ0Nob29zZSBtdWx0aXBsaWVycyBzbyB4IG9yIHkgY29lZmZpY2llbnRzIGNhbmNlbCB0byAwLCB0aGVuIEFkZCBSb3dzLic7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJyk7XG4gIH1cblxuICBwdWJsaWMgc2V0TXVsdGlwbGllcihyb3c6ICdBJyB8ICdCJywgbXVsdDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3JlZHVjZScgfHwgdGhpcy5zdHJhdGVneSAhPT0gJ2VsaW1pbmF0aW9uJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAobXVsdCA9PT0gMCkgcmV0dXJuO1xuICAgIFZhdWx0QXVkaW8ucGxheUNsdW5rKCk7XG4gICAgaWYgKHJvdyA9PT0gJ0EnKSB0aGlzLm11bHRBID0gbXVsdDtcbiAgICBlbHNlIHRoaXMubXVsdEIgPSBtdWx0O1xuICAgIGdhbWVFdmVudHMuZW1pdCgndmZ4OmdlYXJTcGluJywgbXVsdCA+IDAgPyAxIDogLTEpO1xuXG4gICAgY29uc3QgY2hlY2sgPSBldmFsdWF0ZUVsaW1pbmF0aW9uKHRoaXMuZXFBLCB0aGlzLm11bHRBLCB0aGlzLmVxQiwgdGhpcy5tdWx0Qik7XG4gICAgaWYgKGNoZWNrLmNhbmNlbHMpIHtcbiAgICAgIHRoaXMuc3RhdHVzS2luZCA9ICdzdWNjZXNzJztcbiAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBPcHBvc2l0ZSAke2NoZWNrLmNhbmNlbHN9LXRlcm1zIGFsaWduZWQhIFB1bGwgQUREIFJPV1MgdG8gYW5uaWhpbGF0ZSAke2NoZWNrLmNhbmNlbHN9LmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuc3RhdHVzS2luZCA9ICdpbmZvJztcbiAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9ICdNYXRjaCBvcHBvc2l0ZSB4LSBvciB5LWNvZWZmaWNpZW50cyBhY3Jvc3MgUm93IEEgYW5kIFJvdyBCLic7XG4gICAgfVxuICAgIGdhbWVFdmVudHMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHNpbXBsaWZ5Um93QnlUd28ocm93OiAnQScgfCAnQicpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAncmVkdWNlJykgcmV0dXJuO1xuICAgIGNvbnN0IGVxID0gcm93ID09PSAnQScgPyB0aGlzLmVxQSA6IHRoaXMuZXFCO1xuICAgIGlmIChlcXVhdGlvbkdjZChlcSkgJSAyICE9PSAwKSByZXR1cm47XG4gICAgVmF1bHRBdWRpby5wbGF5Q2x1bmsoKTtcbiAgICBlcS5hIC89IDI7XG4gICAgZXEuYiAvPSAyO1xuICAgIGVxLmMgLz0gMjtcbiAgICBpZiAodGhpcy5pc29sYXRlZCAmJiB0aGlzLmlzb2xhdGVkLnNvdXJjZVJvdyA9PT0gcm93KSB7XG4gICAgICB0aGlzLmlzb2xhdGVkID0gdHJ5SXNvbGF0ZVZhcmlhYmxlKGVxLCByb3csIHRoaXMuaXNvbGF0ZWQudmFyaWFibGUpO1xuICAgIH1cbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3ZmeDpnZWFyU3BpbicsIC0xKTtcbiAgICB0aGlzLnN0YXR1c0tpbmQgPSAnaW5mbyc7XG4gICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gYFJvdyAke3Jvd30gcmVsaWV2ZWQgKFx1MDBGNzIpLiBDb2VmZmljaWVudHMgc3RhYmlsaXplZC5gO1xuICAgIGdhbWVFdmVudHMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIGVuZ2FnZUFkZFJvd3MoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3JlZHVjZScgfHwgdGhpcy5zdHJhdGVneSAhPT0gJ2VsaW1pbmF0aW9uJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCB7IGNhbmNlbHMsIHJlZHVjZWQgfSA9IGV2YWx1YXRlRWxpbWluYXRpb24odGhpcy5lcUEsIHRoaXMubXVsdEEsIHRoaXMuZXFCLCB0aGlzLm11bHRCKTtcbiAgICBpZiAoIWNhbmNlbHMgfHwgIXJlZHVjZWQpIHtcbiAgICAgIHRoaXMuYXBwbHlQZW5hbHR5KDgsICdNaXNhbGlnbmVkIG11bHRpcGxpZXJzISBOZWl0aGVyIHggbm9yIHkgY2FuY2VscyB0byAwICgtOHMpLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIFZhdWx0QXVkaW8ucGxheUFubmloaWxhdGUoKTtcbiAgICB0aGlzLnJlZHVjZWQgPSByZWR1Y2VkO1xuICAgIHRoaXMucGhhc2UgPSAnc29sdmVfZmlyc3QnO1xuICAgIHRoaXMuc3VyZ2VXYXJuaW5nID0gZmFsc2U7XG4gICAgdGhpcy5pbnB1dEJ1ZmZlciA9ICcnO1xuICAgIHRoaXMuc3RhdHVzS2luZCA9ICdzdWNjZXNzJztcbiAgICB0aGlzLnN0YXR1c01lc3NhZ2UgPSBgJHtjYW5jZWxzLnRvVXBwZXJDYXNlKCl9LVRFUk1TIEFOTklISUxBVEVEISBTb2x2ZSBmb3IgJHtyZWR1Y2VkLnZhcmlhYmxlfS5gO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndmZ4OmFubmloaWxhdGUnLCBjYW5jZWxzKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBpc29sYXRlVmFyaWFibGUocm93OiAnQScgfCAnQicsIHZhcmlhYmxlOiBWYXJpYWJsZU5hbWUpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAncmVkdWNlJyB8fCB0aGlzLnN0cmF0ZWd5ICE9PSAnc3Vic3RpdHV0aW9uJykge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBlcSA9IHJvdyA9PT0gJ0EnID8gdGhpcy5lcUEgOiB0aGlzLmVxQjtcbiAgICBjb25zdCBpc28gPSB0cnlJc29sYXRlVmFyaWFibGUoZXEsIHJvdywgdmFyaWFibGUpO1xuICAgIGlmICghaXNvKSB7XG4gICAgICB0aGlzLmFwcGx5UGVuYWx0eShcbiAgICAgICAgNSxcbiAgICAgICAgYENhbm5vdCBjbGVhbmx5IGlzb2xhdGUgJHt2YXJpYWJsZX0gaW4gUm93ICR7cm93fSB3aXRob3V0IGZyYWN0aW9ucyEgVHJ5IGFub3RoZXIgdmFyaWFibGUgb3IgRWxpbWluYXRpb24gKC01cykuYFxuICAgICAgKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgVmF1bHRBdWRpby5wbGF5Q2x1bmsoKTtcbiAgICB0aGlzLmlzb2xhdGVkID0gaXNvO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndmZ4OmdlYXJTcGluJywgMSk7XG4gICAgdGhpcy5zdGF0dXNLaW5kID0gJ3N1Y2Nlc3MnO1xuICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBJc29sYXRlZCAke2lzby52YXJpYWJsZX0gPSAke2lzby5leHByVGV4dH0uIERyYWcgb3IgdGFwIHRoZSBiYWRnZSBpbnRvIFJvdyAke1xuICAgICAgcm93ID09PSAnQScgPyAnQicgOiAnQSdcbiAgICB9J3MgJHtpc28udmFyaWFibGV9IHNsb3QhYDtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBwZXJmb3JtU3Vic3RpdHV0aW9uKHRhcmdldFJvdzogJ0EnIHwgJ0InLCB0YXJnZXRWYXI6IFZhcmlhYmxlTmFtZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdyZWR1Y2UnIHx8IHRoaXMuc3RyYXRlZ3kgIT09ICdzdWJzdGl0dXRpb24nKSB7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGlmICghdGhpcy5pc29sYXRlZCkge1xuICAgICAgdGhpcy5hcHBseVBlbmFsdHkoNCwgJ0lzb2xhdGUgYSB2YXJpYWJsZSBmaXJzdCBiZWZvcmUgc3Vic3RpdHV0aW5nICgtNHMpLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0Um93ID09PSB0aGlzLmlzb2xhdGVkLnNvdXJjZVJvdykge1xuICAgICAgdGhpcy5hcHBseVBlbmFsdHkoNSwgJ1N1YnN0aXR1dGUgaW50byB0aGUgT1RIRVIgZXF1YXRpb24gcm93LCBub3QgdGhlIHNhbWUgb25lICgtNXMpLicpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGFyZ2V0VmFyICE9PSB0aGlzLmlzb2xhdGVkLnZhcmlhYmxlKSB7XG4gICAgICB0aGlzLmFwcGx5UGVuYWx0eShcbiAgICAgICAgNixcbiAgICAgICAgYFNsb3QgbWlzbWF0Y2ghIFBsYWNlICR7dGhpcy5pc29sYXRlZC52YXJpYWJsZX0ncyBleHByZXNzaW9uIGludG8gdGhlICR7dGhpcy5pc29sYXRlZC52YXJpYWJsZX0gc2xvdCAoLTZzKS5gXG4gICAgICApO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IHRhcmdldEVxID0gdGFyZ2V0Um93ID09PSAnQScgPyB0aGlzLmVxQSA6IHRoaXMuZXFCO1xuICAgIGNvbnN0IHJlZHVjZWQgPSBhcHBseVN1YnN0aXR1dGlvbih0aGlzLmlzb2xhdGVkLCB0YXJnZXRFcSk7XG4gICAgVmF1bHRBdWRpby5wbGF5QW5uaWhpbGF0ZSgpO1xuICAgIHRoaXMucmVkdWNlZCA9IHJlZHVjZWQ7XG4gICAgdGhpcy5waGFzZSA9ICdzb2x2ZV9maXJzdCc7XG4gICAgdGhpcy5zdXJnZVdhcm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLmlucHV0QnVmZmVyID0gJyc7XG4gICAgdGhpcy5zdGF0dXNLaW5kID0gJ3N1Y2Nlc3MnO1xuICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBTdWJzdGl0dXRlZCAke3RoaXMuaXNvbGF0ZWQudmFyaWFibGV9ID0gKCR7dGhpcy5pc29sYXRlZC5leHByVGV4dH0pISBTb2x2ZSBmb3IgJHtyZWR1Y2VkLnZhcmlhYmxlfS5gO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndmZ4OmFubmloaWxhdGUnLCB0aGlzLmlzb2xhdGVkLnZhcmlhYmxlKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBwdXNoS2V5cGFkQ2hhcihjaDogc3RyaW5nKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgKHRoaXMucGhhc2UgIT09ICdzb2x2ZV9maXJzdCcgJiYgdGhpcy5waGFzZSAhPT0gJ2JhY2tfc3ViJykpIHtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgVmF1bHRBdWRpby5wbGF5Q2xpY2soKTtcbiAgICBpZiAoY2ggPT09ICdCQUNLJykge1xuICAgICAgdGhpcy5pbnB1dEJ1ZmZlciA9IHRoaXMuaW5wdXRCdWZmZXIuc2xpY2UoMCwgLTEpO1xuICAgIH0gZWxzZSBpZiAoY2ggPT09ICdDTEVBUicpIHtcbiAgICAgIHRoaXMuaW5wdXRCdWZmZXIgPSAnJztcbiAgICB9IGVsc2UgaWYgKGNoID09PSAnLScpIHtcbiAgICAgIGlmICh0aGlzLmlucHV0QnVmZmVyLnN0YXJ0c1dpdGgoJy0nKSkge1xuICAgICAgICB0aGlzLmlucHV0QnVmZmVyID0gdGhpcy5pbnB1dEJ1ZmZlci5zbGljZSgxKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5pbnB1dEJ1ZmZlci5sZW5ndGggPCA0KSB7XG4gICAgICAgIHRoaXMuaW5wdXRCdWZmZXIgPSAnLScgKyB0aGlzLmlucHV0QnVmZmVyO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoL15bMC05XSQvLnRlc3QoY2gpKSB7XG4gICAgICBpZiAodGhpcy5pbnB1dEJ1ZmZlci5sZW5ndGggPCA0KSB7XG4gICAgICAgIHRoaXMuaW5wdXRCdWZmZXIgKz0gY2g7XG4gICAgICB9XG4gICAgfVxuICAgIGdhbWVFdmVudHMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdEFuc3dlcigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAnc29sdmVfZmlyc3QnICYmIHRoaXMucGhhc2UgIT09ICdiYWNrX3N1YicpIHJldHVybjtcblxuICAgIGNvbnN0IHRyaW1tZWQgPSB0aGlzLmlucHV0QnVmZmVyLnRyaW0oKTtcbiAgICBpZiAodHJpbW1lZCA9PT0gJycgfHwgdHJpbW1lZCA9PT0gJy0nKSB7XG4gICAgICB0aGlzLmFwcGx5UGVuYWx0eSgzLCAnRW50ZXIgYSBudW1iZXIgb24gdGhlIGJyYXNzIGtleXBhZCBmaXJzdCAoLTNzKS4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3QgdmFsID0gTnVtYmVyLnBhcnNlSW50KHRyaW1tZWQsIDEwKTtcbiAgICBpZiAoTnVtYmVyLmlzTmFOKHZhbCkpIHJldHVybjtcblxuICAgIGNvbnN0IGx2bCA9IHRoaXMuY3VycmVudExldmVsO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdzb2x2ZV9maXJzdCcgJiYgdGhpcy5yZWR1Y2VkKSB7XG4gICAgICBjb25zdCBleHBlY3RlZCA9IHRoaXMucmVkdWNlZC52YXJpYWJsZSA9PT0gJ3gnID8gbHZsLnNvbFggOiBsdmwuc29sWTtcbiAgICAgIGlmICh2YWwgIT09IGV4cGVjdGVkKSB7XG4gICAgICAgIHRoaXMuYXBwbHlQZW5hbHR5KDYsIGBJbmNvcnJlY3QgdmFsdWUgZm9yICR7dGhpcy5yZWR1Y2VkLnZhcmlhYmxlfSEgQ2hlY2sgdGhlIGRpdmlzaW9uICgtNnMpLmApO1xuICAgICAgICB0aGlzLmlucHV0QnVmZmVyID0gJyc7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgLy8gRmlyc3QgdmFyaWFibGUgc29sdmVkIVxuICAgICAgaWYgKHRoaXMucmVkdWNlZC52YXJpYWJsZSA9PT0gJ3gnKSB0aGlzLnNvbHZlZFggPSB2YWw7XG4gICAgICBlbHNlIHRoaXMuc29sdmVkWSA9IHZhbDtcblxuICAgICAgVmF1bHRBdWRpby5wbGF5VHVtYmxlcigpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd2Zng6dHVtYmxlckxvY2snKTtcblxuICAgICAgLy8gVXNlIG9yaWdpbmFsIGxldmVsIGVxdWF0aW9ucyAoY2xlYW5lc3QgbnVtYmVycykgZm9yIGJhY2stc3Vic3RpdHV0aW9uXG4gICAgICB0aGlzLmJhY2tTdWIgPSBidWlsZEJhY2tTdWJTdGF0ZShsdmwuZXFBLCBsdmwuZXFCLCB0aGlzLnJlZHVjZWQudmFyaWFibGUsIHZhbCk7XG4gICAgICB0aGlzLnBoYXNlID0gJ2JhY2tfc3ViJztcbiAgICAgIHRoaXMuaW5wdXRCdWZmZXIgPSAnJztcbiAgICAgIHRoaXMuc3RhdHVzS2luZCA9ICdzdWNjZXNzJztcbiAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBUdW1ibGVyIGxvY2tlZDogJHt0aGlzLnJlZHVjZWQudmFyaWFibGV9ID0gJHt2YWx9ISBCYWNrLXN1YnN0aXR1dGUgdG8gZmluZCAke3RoaXMuYmFja1N1Yi50YXJnZXRWYXJ9LmA7XG4gICAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2JhY2tfc3ViJyAmJiB0aGlzLmJhY2tTdWIpIHtcbiAgICAgIGNvbnN0IGV4cGVjdGVkID0gdGhpcy5iYWNrU3ViLnRhcmdldFZhciA9PT0gJ3gnID8gbHZsLnNvbFggOiBsdmwuc29sWTtcbiAgICAgIGlmICh2YWwgIT09IGV4cGVjdGVkKSB7XG4gICAgICAgIHRoaXMuYXBwbHlQZW5hbHR5KDYsIGBJbmNvcnJlY3QgdmFsdWUgZm9yICR7dGhpcy5iYWNrU3ViLnRhcmdldFZhcn0hIFJlY2hlY2sgYmFjay1zdWJzdGl0dXRpb24gKC02cykuYCk7XG4gICAgICAgIHRoaXMuaW5wdXRCdWZmZXIgPSAnJztcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5iYWNrU3ViLnRhcmdldFZhciA9PT0gJ3gnKSB0aGlzLnNvbHZlZFggPSB2YWw7XG4gICAgICBlbHNlIHRoaXMuc29sdmVkWSA9IHZhbDtcblxuICAgICAgLy8gVkFVTFQgVU5MT0NLRUQhXG4gICAgICB0aGlzLnBoYXNlID0gJ3VubG9ja2VkJztcbiAgICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgICBjb25zdCB0aW1lQm9udXMgPSBNYXRoLnJvdW5kKHRoaXMudGltZUxlZnQgKiAxMCk7XG4gICAgICBjb25zdCBzdHJlYWtCb251cyA9IHRoaXMuc3RyZWFrICogMTUwO1xuICAgICAgY29uc3QgYmFzZVB0cyA9IDUwMCArIHRoaXMubGV2ZWxJbmRleCAqIDE1MDtcbiAgICAgIHRoaXMubGFzdExldmVsQm9udXMgPSBiYXNlUHRzICsgdGltZUJvbnVzICsgc3RyZWFrQm9udXM7XG4gICAgICB0aGlzLnNjb3JlICs9IHRoaXMubGFzdExldmVsQm9udXM7XG5cbiAgICAgIFZhdWx0QXVkaW8ucGxheVVubG9jaygpO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd2Zng6dmF1bHRVbmxvY2snKTtcblxuICAgICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPj0gVkFVTFRfTEVWRUxTLmxlbmd0aCkge1xuICAgICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuc2NyZWVuID0gJ2xldmVsX2NsZWFyJztcbiAgICAgIH1cbiAgICAgIHRoaXMuc3RhdHVzS2luZCA9ICdzdWNjZXNzJztcbiAgICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBWQVVMVCBDUkFDS0VEISBTb2x1dGlvbiAoJHtsdmwuc29sWH0sICR7bHZsLnNvbFl9KSB2ZXJpZmllZC5gO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJyk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIHRyaWdnZXJWb2x0YWdlU3VyZ2VOb3coKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3JlZHVjZScpIHJldHVybjtcbiAgICBpZiAodGhpcy5zdXJnZVdhcm5pbmcpIHJldHVybjtcbiAgICB0aGlzLnN1cmdlVGFyZ2V0Um93ID0gdGhpcy5uZXh0UmFuZCgpIDwgMC41ID8gJ0EnIDogJ0InO1xuICAgIC8vIEF2b2lkIGV4Y2VlZGluZyBodWdlIGNvZWZmaWNpZW50cyAoPiAyNClcbiAgICBjb25zdCB0YXJnZXRFcSA9IHRoaXMuc3VyZ2VUYXJnZXRSb3cgPT09ICdBJyA/IHRoaXMuZXFBIDogdGhpcy5lcUI7XG4gICAgaWYgKE1hdGgubWF4KE1hdGguYWJzKHRhcmdldEVxLmEpLCBNYXRoLmFicyh0YXJnZXRFcS5iKSwgTWF0aC5hYnModGFyZ2V0RXEuYykpID4gMjQpIHtcbiAgICAgIHRoaXMuc3VyZ2VUYXJnZXRSb3cgPSB0aGlzLnN1cmdlVGFyZ2V0Um93ID09PSAnQScgPyAnQicgOiAnQSc7XG4gICAgfVxuICAgIHRoaXMuc3VyZ2VXYXJuaW5nID0gdHJ1ZTtcbiAgICB0aGlzLnN1cmdlV2FybmluZ1RpbWUgPSAyLjA7XG4gICAgVmF1bHRBdWRpby5wbGF5U3VyZ2UoKTtcbiAgICB0aGlzLnN0YXR1c0tpbmQgPSAnc3VyZ2UnO1xuICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBcdTI2QTEgVk9MVEFHRSBTVVJHRSBERVRFQ1RFRCEgUm93ICR7dGhpcy5zdXJnZVRhcmdldFJvd30gY29lZmZpY2llbnRzIGFib3V0IHRvIGRvdWJsZSFgO1xuICAgIGdhbWVFdmVudHMuZW1pdCgndmZ4OnN1cmdlV2FybmluZycsIHRoaXMuc3VyZ2VUYXJnZXRSb3cpO1xuICAgIGdhbWVFdmVudHMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcpO1xuICB9XG5cbiAgcHJpdmF0ZSBleGVjdXRlVm9sdGFnZVN1cmdlKCk6IHZvaWQge1xuICAgIGNvbnN0IHJvdyA9IHRoaXMuc3VyZ2VUYXJnZXRSb3c7XG4gICAgY29uc3QgZXEgPSByb3cgPT09ICdBJyA/IHRoaXMuZXFBIDogdGhpcy5lcUI7XG4gICAgLy8gRG91YmxlIG9ubHkgaWYgd2l0aGluIHNhZmUgaW50ZWdlciByYW5nZVxuICAgIGlmIChNYXRoLm1heChNYXRoLmFicyhlcS5hKSwgTWF0aC5hYnMoZXEuYiksIE1hdGguYWJzKGVxLmMpKSA8PSAzMikge1xuICAgICAgZXEuYSAqPSAyO1xuICAgICAgZXEuYiAqPSAyO1xuICAgICAgZXEuYyAqPSAyO1xuICAgICAgZXEucHJlSXNvbGF0ZWQgPSB1bmRlZmluZWQ7XG4gICAgfVxuICAgIGlmICh0aGlzLmlzb2xhdGVkICYmIHRoaXMuaXNvbGF0ZWQuc291cmNlUm93ID09PSByb3cpIHtcbiAgICAgIC8vIFJlLWV2YWx1YXRlIGlzb2xhdGlvbiAoc3RpbGwgdmFsaWQgYmVjYXVzZSBkaXZpZGluZyBieSAyKmRlbm9tIGNhbmNlbHMgdGhlIDIhKVxuICAgICAgdGhpcy5pc29sYXRlZCA9IHRyeUlzb2xhdGVWYXJpYWJsZShlcSwgcm93LCB0aGlzLmlzb2xhdGVkLnZhcmlhYmxlKTtcbiAgICB9XG4gICAgdGhpcy5zdXJnZVdhcm5pbmcgPSBmYWxzZTtcbiAgICB0aGlzLnN1cmdlQ291bnQgKz0gMTtcbiAgICB0aGlzLnN0YXR1c0tpbmQgPSAnc3VyZ2UnO1xuICAgIHRoaXMuc3RhdHVzTWVzc2FnZSA9IGBcdTI2QTEgU1VSR0UgSElUISBSb3cgJHtyb3d9IGRvdWJsZWQgKFx1MDBENzIpIFx1MjAxNCBhZGFwdCBtdWx0aXBsaWVycyBvciBwdWxsIFx1MDBGNzIgdmFsdmUhYDtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3ZmeDpzdXJnZVN0cmlrZScsIHJvdyk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdzdGF0ZTpjaGFuZ2VkJyk7XG4gIH1cblxuICBwcml2YXRlIGFwcGx5UGVuYWx0eShzZWNvbmRzOiBudW1iZXIsIG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIFZhdWx0QXVkaW8ucGxheVphcCgpO1xuICAgIHRoaXMudGltZUxlZnQgPSBNYXRoLm1heCgwLCB0aGlzLnRpbWVMZWZ0IC0gc2Vjb25kcyk7XG4gICAgdGhpcy5zdHJlYWsgPSAwO1xuICAgIHRoaXMuc3RhdHVzS2luZCA9ICdlcnJvcic7XG4gICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gbWVzc2FnZTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3ZmeDplcnJvcicsIG1lc3NhZ2UpO1xuXG4gICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gJ1ZBVUxUIExPQ0tET1dOISBQcmVzc3VyZSBnYXVnZSBkZXBsZXRlZC4nO1xuICAgIH1cbiAgICBnYW1lRXZlbnRzLmVtaXQoJ3N0YXRlOmNoYW5nZWQnKTtcbiAgfVxuXG4gIHB1YmxpYyBzdGVwKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5wYXVzZWQgfHwgdGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgdGhpcy50aW1lTGVmdCA9IE1hdGgubWF4KDAsIHRoaXMudGltZUxlZnQgLSBkdCk7XG4gICAgaWYgKHRoaXMudGltZUxlZnQgPD0gMCkge1xuICAgICAgVmF1bHRBdWRpby5wbGF5WmFwKCk7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLnN0YXR1c0tpbmQgPSAnZXJyb3InO1xuICAgICAgdGhpcy5zdGF0dXNNZXNzYWdlID0gJ1ZBVUxUIExPQ0tET1dOISBQcmVzc3VyZSBnYXVnZSBkZXBsZXRlZC4nO1xuICAgICAgZ2FtZUV2ZW50cy5lbWl0KCd2Zng6ZXJyb3InKTtcbiAgICAgIGdhbWVFdmVudHMuZW1pdCgnc3RhdGU6Y2hhbmdlZCcpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFZvbHRhZ2Ugc3VyZ2Ugc2NoZWR1bGluZyBpbiBQaGFzZSAxXG4gICAgY29uc3QgaW50ZXJ2YWwgPSB0aGlzLmN1cnJlbnRMZXZlbC5zdXJnZUludGVydmFsO1xuICAgIGlmIChpbnRlcnZhbCA+IDAgJiYgdGhpcy5waGFzZSA9PT0gJ3JlZHVjZScpIHtcbiAgICAgIGlmICh0aGlzLnN1cmdlV2FybmluZykge1xuICAgICAgICB0aGlzLnN1cmdlV2FybmluZ1RpbWUgLT0gZHQ7XG4gICAgICAgIGlmICh0aGlzLnN1cmdlV2FybmluZ1RpbWUgPD0gMCkge1xuICAgICAgICAgIHRoaXMuZXhlY3V0ZVZvbHRhZ2VTdXJnZSgpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnN1cmdlVGltZXIgKz0gZHQ7XG4gICAgICAgIGlmICh0aGlzLnN1cmdlVGltZXIgPj0gaW50ZXJ2YWwpIHtcbiAgICAgICAgICB0aGlzLnN1cmdlVGltZXIgPSAwO1xuICAgICAgICAgIHRoaXMudHJpZ2dlclZvbHRhZ2VTdXJnZU5vdygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGdldFNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmN1cnJlbnRMZXZlbDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsQ291bnQ6IFZBVUxUX0xFVkVMUy5sZW5ndGgsXG4gICAgICBsZXZlbE5hbWU6IGAke2x2bC5yb21hbn0gXHUwMEI3ICR7bHZsLm5hbWV9YCxcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgc3RyZWFrOiB0aGlzLnN0cmVhayxcbiAgICAgIGxpdmVzOiB0aGlzLnRpbWVMZWZ0ID4gMCA/IDEgOiAwLFxuICAgICAgdGltZUxlZnQ6IE51bWJlcih0aGlzLnRpbWVMZWZ0LnRvRml4ZWQoMikpLFxuICAgICAgdGltZUxpbWl0OiB0aGlzLnRpbWVMaW1pdCxcbiAgICAgIHN0cmF0ZWd5OiB0aGlzLnN0cmF0ZWd5LFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBlcUE6IHsgLi4udGhpcy5lcUEgfSxcbiAgICAgIGVxQjogeyAuLi50aGlzLmVxQiB9LFxuICAgICAgbXVsdEE6IHRoaXMubXVsdEEsXG4gICAgICBtdWx0QjogdGhpcy5tdWx0QixcbiAgICAgIHNvbHZlZFg6IHRoaXMuc29sdmVkWCxcbiAgICAgIHNvbHZlZFk6IHRoaXMuc29sdmVkWSxcbiAgICAgIHN1cmdlV2FybmluZzogdGhpcy5zdXJnZVdhcm5pbmcsXG4gICAgICBzdXJnZUNvdW50OiB0aGlzLnN1cmdlQ291bnQsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogdGhpcy5zb2x2ZWRYID8/IDAsXG4gICAgICAgIHk6IHRoaXMuc29sdmVkWSA/PyAwLFxuICAgICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgICAgc3RyYXRlZ3k6IHRoaXMuc3RyYXRlZ3ksXG4gICAgICB9LFxuICAgIH07XG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi4vZXZlbnRzJztcblxuaW50ZXJmYWNlIER1c3RNb3RlIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuQXJjO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBiYXNlQWxwaGE6IG51bWJlcjtcbiAgcGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFNwYXJrUGFydGljbGUge1xuICB4OiBudW1iZXI7XG4gIHk6IG51bWJlcjtcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG4gIGNvbG9yOiBudW1iZXI7XG4gIHNpemU6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIExpZ2h0bmluZ0JvbHQge1xuICBwb2ludHM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgY29sb3I6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIFZhdWx0U2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwcml2YXRlIGJnITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdlYXJMZWZ0ITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdlYXJSaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBnZWFyVG9wTGVmdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBnZWFyVG9wUmlnaHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgdmF1bHRMb2NrITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGZ4R3JhcGhpY3MhOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgdmlnbmV0dGVHcmFwaGljcyE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGR1c3RNb3RlczogRHVzdE1vdGVbXSA9IFtdO1xuICBwcml2YXRlIHNwYXJrczogU3BhcmtQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgYm9sdHM6IExpZ2h0bmluZ0JvbHRbXSA9IFtdO1xuXG4gIHByaXZhdGUgZ2VhckJvb3N0ID0gMDtcbiAgcHJpdmF0ZSBnZWFyQm9vc3REaXIgPSAxO1xuICBwcml2YXRlIGxvY2tUYXJnZXRBbmdsZSA9IDA7XG4gIHByaXZhdGUgbG9ja0ZsYXNoQWxwaGEgPSAwO1xuICBwcml2YXRlIHN1cmdlRmxhc2hBbHBoYSA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZCA9IDA7XG5cbiAgcHJpdmF0ZSBvbkdlYXJTcGluQm91bmQhOiAoZGlyOiBudW1iZXIpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25FcnJvckJvdW5kITogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvbkFubmloaWxhdGVCb3VuZCE6ICh2OiAneCcgfCAneScpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25UdW1ibGVyTG9ja0JvdW5kITogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBvblZhdWx0VW5sb2NrQm91bmQhOiAoKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uU3VyZ2VXYXJuaW5nQm91bmQhOiAocm93OiAnQScgfCAnQicpID0+IHZvaWQ7XG4gIHByaXZhdGUgb25TdXJnZVN0cmlrZUJvdW5kITogKHJvdzogJ0EnIHwgJ0InKSA9PiB2b2lkO1xuICBwcml2YXRlIG9uUmVzaXplQm91bmQhOiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdWYXVsdFNjZW5lJyB9KTtcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YXVsdF9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvdmF1bHRfYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc19nZWFyJywgJ2Fzc2V0cy9zcHJpdGVzL2JyYXNzX2dlYXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCd2YXVsdF9sb2NrJywgJ2Fzc2V0cy9zcHJpdGVzL3ZhdWx0X2xvY2sucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5kdXN0TW90ZXMgPSBbXTtcbiAgICB0aGlzLnNwYXJrcyA9IFtdO1xuICAgIHRoaXMuYm9sdHMgPSBbXTtcbiAgICB0aGlzLmdlYXJCb29zdCA9IDA7XG4gICAgdGhpcy5sb2NrVGFyZ2V0QW5nbGUgPSAwO1xuICAgIHRoaXMubG9ja0ZsYXNoQWxwaGEgPSAwO1xuICAgIHRoaXMuc3VyZ2VGbGFzaEFscGhhID0gMDtcbiAgICB0aGlzLmVsYXBzZWQgPSAwO1xuXG4gICAgLy8gMS4gQmFja2dyb3VuZCBpbWFnZVxuICAgIHRoaXMuYmcgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAndmF1bHRfYmcnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gRmxhbmtpbmcgQXJ0LURlY28gYnJhc3MgZ2VhcnMgKGJlaGluZCB0aGUgY29uc29sZSlcbiAgICB0aGlzLmdlYXJMZWZ0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JyYXNzX2dlYXInKS5zZXRBbHBoYSgwLjUyKS5zZXREZXB0aCgyKTtcbiAgICB0aGlzLmdlYXJSaWdodCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdicmFzc19nZWFyJykuc2V0QWxwaGEoMC41Mikuc2V0RGVwdGgoMik7XG4gICAgdGhpcy5nZWFyVG9wTGVmdCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdicmFzc19nZWFyJykuc2V0QWxwaGEoMC4zMikuc2V0RGVwdGgoMSk7XG4gICAgdGhpcy5nZWFyVG9wUmlnaHQgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYnJhc3NfZ2VhcicpLnNldEFscGhhKDAuMzIpLnNldERlcHRoKDEpO1xuXG4gICAgLy8gMy4gQ2VudHJhbCB2YXVsdCBsb2NrIG1lZGFsbGlvblxuICAgIHRoaXMudmF1bHRMb2NrID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3ZhdWx0X2xvY2snKS5zZXRBbHBoYSgwLjM2KS5zZXREZXB0aCgzKTtcblxuICAgIC8vIDQuIFN1YnRsZSBkYXJrIHZpZ25ldHRlIHNvIHRoZSBicmFzcyBjaXBoZXIgcGFuZWwgcG9wc1xuICAgIHRoaXMudmlnbmV0dGVHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICAvLyA1LiBGbG9hdGluZyB3YXJtIGFtYmVyIGR1c3QgbW90ZXNcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCAyODsgaSsrKSB7XG4gICAgICBjb25zdCByID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDEuMiwgMy4wKTtcbiAgICAgIGNvbnN0IGNvbG9yID0gaSAlIDQgPT09IDAgPyAweDViZTdmZiA6IDB4ZjRjNzZiO1xuICAgICAgY29uc3QgbW90ZSA9IHRoaXMuYWRkXG4gICAgICAgIC5jaXJjbGUoUGhhc2VyLk1hdGguQmV0d2VlbigwLCB3KSwgUGhhc2VyLk1hdGguQmV0d2VlbigwLCBoKSwgciwgY29sb3IsIDAuMzUpXG4gICAgICAgIC5zZXREZXB0aCg1KTtcbiAgICAgIHRoaXMuZHVzdE1vdGVzLnB1c2goe1xuICAgICAgICBzcHJpdGU6IG1vdGUsXG4gICAgICAgIHZ4OiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLTksIDkpLFxuICAgICAgICB2eTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0xNCwgLTQpLFxuICAgICAgICBiYXNlQWxwaGE6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjE1LCAwLjQ4KSxcbiAgICAgICAgcGhhc2U6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMiksXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyA2LiBUb3AgVkZYIGdyYXBoaWNzIGxheWVyIChzcGFya3MsIGxpZ2h0bmluZyBhcmNzLCBzaG9ja3dhdmVzKVxuICAgIHRoaXMuZnhHcmFwaGljcyA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMjApO1xuXG4gICAgLy8gSW5pdGlhbCByZXNwb25zaXZlIGxheW91dFxuICAgIHRoaXMubGF5b3V0U2NlbmUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgLy8gQmluZCBldmVudHNcbiAgICB0aGlzLm9uR2VhclNwaW5Cb3VuZCA9IChkaXI6IG51bWJlcikgPT4ge1xuICAgICAgdGhpcy5nZWFyQm9vc3QgPSBNYXRoLm1pbih0aGlzLmdlYXJCb29zdCArIDIuNCwgNS4wKTtcbiAgICAgIHRoaXMuZ2VhckJvb3N0RGlyID0gZGlyIHx8IDE7XG4gICAgfTtcbiAgICB0aGlzLm9uRXJyb3JCb3VuZCA9ICgpID0+IHRoaXMuc3Bhd25FcnJvclNwYXJrcygpO1xuICAgIHRoaXMub25Bbm5paGlsYXRlQm91bmQgPSAoKSA9PiB0aGlzLnNwYXduQW5uaWhpbGF0aW9uQnVyc3QoKTtcbiAgICB0aGlzLm9uVHVtYmxlckxvY2tCb3VuZCA9ICgpID0+IHtcbiAgICAgIHRoaXMubG9ja1RhcmdldEFuZ2xlICs9IDkwO1xuICAgICAgdGhpcy5nZWFyQm9vc3QgPSAzLjI7XG4gICAgICB0aGlzLnNwYXduUmluZ1NwYXJrcyh0aGlzLnNjYWxlLndpZHRoICogMC41LCB0aGlzLnNjYWxlLmhlaWdodCAqIDAuNSwgMHhmNmM5NjcsIDI4KTtcbiAgICB9O1xuICAgIHRoaXMub25WYXVsdFVubG9ja0JvdW5kID0gKCkgPT4ge1xuICAgICAgdGhpcy5sb2NrVGFyZ2V0QW5nbGUgKz0gMjcwO1xuICAgICAgdGhpcy5sb2NrRmxhc2hBbHBoYSA9IDAuNztcbiAgICAgIHRoaXMuZ2VhckJvb3N0ID0gNi4wO1xuICAgICAgdGhpcy5zcGF3blZhdWx0VW5sb2NrRmlyZXdvcmtzKCk7XG4gICAgfTtcbiAgICB0aGlzLm9uU3VyZ2VXYXJuaW5nQm91bmQgPSAocm93OiAnQScgfCAnQicpID0+IHtcbiAgICAgIHRoaXMuc3VyZ2VGbGFzaEFscGhhID0gMC4yODtcbiAgICAgIHRoaXMuc3Bhd25MaWdodG5pbmdSb3cocm93LCAweDM4ZThmZiwgMik7XG4gICAgfTtcbiAgICB0aGlzLm9uU3VyZ2VTdHJpa2VCb3VuZCA9IChyb3c6ICdBJyB8ICdCJykgPT4ge1xuICAgICAgdGhpcy5zdXJnZUZsYXNoQWxwaGEgPSAwLjY1O1xuICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjYwLCAwLjAwOCk7XG4gICAgICB0aGlzLnNwYXduTGlnaHRuaW5nUm93KHJvdywgMHg3ZGY5ZmYsIDUpO1xuICAgICAgdGhpcy5zcGF3blJpbmdTcGFya3MoXG4gICAgICAgIHRoaXMuc2NhbGUud2lkdGggKiAwLjUsXG4gICAgICAgIHRoaXMuc2NhbGUuaGVpZ2h0ICogKHJvdyA9PT0gJ0EnID8gMC4zNiA6IDAuNTYpLFxuICAgICAgICAweDViZTdmZixcbiAgICAgICAgMzZcbiAgICAgICk7XG4gICAgfTtcbiAgICB0aGlzLm9uUmVzaXplQm91bmQgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0U2NlbmUoZ2FtZVNpemUud2lkdGgsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgfTtcblxuICAgIGdhbWVFdmVudHMub24oJ3ZmeDpnZWFyU3BpbicsIHRoaXMub25HZWFyU3BpbkJvdW5kKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd2Zng6ZXJyb3InLCB0aGlzLm9uRXJyb3JCb3VuZCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndmZ4OmFubmloaWxhdGUnLCB0aGlzLm9uQW5uaWhpbGF0ZUJvdW5kKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd2Zng6dHVtYmxlckxvY2snLCB0aGlzLm9uVHVtYmxlckxvY2tCb3VuZCk7XG4gICAgZ2FtZUV2ZW50cy5vbigndmZ4OnZhdWx0VW5sb2NrJywgdGhpcy5vblZhdWx0VW5sb2NrQm91bmQpO1xuICAgIGdhbWVFdmVudHMub24oJ3ZmeDpzdXJnZVdhcm5pbmcnLCB0aGlzLm9uU3VyZ2VXYXJuaW5nQm91bmQpO1xuICAgIGdhbWVFdmVudHMub24oJ3ZmeDpzdXJnZVN0cmlrZScsIHRoaXMub25TdXJnZVN0cmlrZUJvdW5kKTtcbiAgICB0aGlzLnNjYWxlLm9uKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZShQaGFzZXIuU2NlbmVzLkV2ZW50cy5TSFVURE9XTiwgKCkgPT4ge1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3ZmeDpnZWFyU3BpbicsIHRoaXMub25HZWFyU3BpbkJvdW5kKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd2Zng6ZXJyb3InLCB0aGlzLm9uRXJyb3JCb3VuZCk7XG4gICAgICBnYW1lRXZlbnRzLm9mZigndmZ4OmFubmloaWxhdGUnLCB0aGlzLm9uQW5uaWhpbGF0ZUJvdW5kKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCd2Zng6dHVtYmxlckxvY2snLCB0aGlzLm9uVHVtYmxlckxvY2tCb3VuZCk7XG4gICAgICBnYW1lRXZlbnRzLm9mZigndmZ4OnZhdWx0VW5sb2NrJywgdGhpcy5vblZhdWx0VW5sb2NrQm91bmQpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3ZmeDpzdXJnZVdhcm5pbmcnLCB0aGlzLm9uU3VyZ2VXYXJuaW5nQm91bmQpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ3ZmeDpzdXJnZVN0cmlrZScsIHRoaXMub25TdXJnZVN0cmlrZUJvdW5kKTtcbiAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBsYXlvdXRTY2VuZSh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXItc2NhbGUgYmFja2dyb3VuZFxuICAgIGNvbnN0IHNjYWxlWCA9IHcgLyB0aGlzLmJnLndpZHRoO1xuICAgIGNvbnN0IHNjYWxlWSA9IGggLyB0aGlzLmJnLmhlaWdodDtcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgoc2NhbGVYLCBzY2FsZVkpO1xuICAgIHRoaXMuYmcuc2V0UG9zaXRpb24odyAqIDAuNSwgaCAqIDAuNSkuc2V0U2NhbGUoY292ZXJTY2FsZSk7XG5cbiAgICBjb25zdCBtaW5EaW0gPSBNYXRoLm1pbih3LCBoKTtcbiAgICBjb25zdCBnZWFyU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCgobWluRGltICogMC4zNikgLyAyNTYsIDAuNDUsIDEuMzUpO1xuICAgIHRoaXMuZ2VhckxlZnQuc2V0UG9zaXRpb24odyAqIDAuMDgsIGggKiAwLjYyKS5zZXRTY2FsZShnZWFyU2NhbGUpO1xuICAgIHRoaXMuZ2VhclJpZ2h0LnNldFBvc2l0aW9uKHcgKiAwLjkyLCBoICogMC42Mikuc2V0U2NhbGUoZ2VhclNjYWxlKTtcbiAgICB0aGlzLmdlYXJUb3BMZWZ0LnNldFBvc2l0aW9uKHcgKiAwLjE0LCBoICogMC4yMikuc2V0U2NhbGUoZ2VhclNjYWxlICogMC42NSk7XG4gICAgdGhpcy5nZWFyVG9wUmlnaHQuc2V0UG9zaXRpb24odyAqIDAuODYsIGggKiAwLjIyKS5zZXRTY2FsZShnZWFyU2NhbGUgKiAwLjY1KTtcblxuICAgIGNvbnN0IGxvY2tTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKChtaW5EaW0gKiAwLjgyKSAvIDUxMiwgMC41LCAxLjU1KTtcbiAgICB0aGlzLnZhdWx0TG9jay5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41Mikuc2V0U2NhbGUobG9ja1NjYWxlKTtcblxuICAgIHRoaXMudmlnbmV0dGVHcmFwaGljcy5jbGVhcigpO1xuICAgIHRoaXMudmlnbmV0dGVHcmFwaGljcy5maWxsU3R5bGUoMHgwNTEwMTQsIDAuNDIpO1xuICAgIHRoaXMudmlnbmV0dGVHcmFwaGljcy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25FcnJvclNwYXJrcygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMjIwLCAwLjAwNyk7XG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNDg7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA0MjsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLCBNYXRoLlBJICogMik7XG4gICAgICBjb25zdCBzcGVlZCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigxMTAsIDQyMCk7XG4gICAgICB0aGlzLnNwYXJrcy5wdXNoKHtcbiAgICAgICAgeDogY3ggKyBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oLXcgKiAwLjIyLCB3ICogMC4yMiksXG4gICAgICAgIHk6IGN5ICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC1oICogMC4xMiwgaCAqIDAuMTIpLFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nbGUpICogc3BlZWQsXG4gICAgICAgIHZ5OiBNYXRoLnNpbihhbmdsZSkgKiBzcGVlZCAtIDYwLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4yOCwgMC42MiksXG4gICAgICAgIGNvbG9yOiBpICUgMyA9PT0gMCA/IDB4ZmY0YjNlIDogMHhmZmIzNDcsXG4gICAgICAgIHNpemU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigyLjAsIDQuNSksXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5zcGF3bkxpZ2h0bmluZ1JvdygnQScsIDB4ZmY2YjNkLCAyKTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25Bbm5paGlsYXRpb25CdXJzdCgpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgY29uc3QgY3ggPSB3ICogMC41O1xuICAgIGNvbnN0IGN5ID0gaCAqIDAuNDY7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTUwLCAwLjAwNCk7XG4gICAgdGhpcy5nZWFyQm9vc3QgPSA0LjU7XG4gICAgdGhpcy5sb2NrVGFyZ2V0QW5nbGUgKz0gNDU7XG4gICAgdGhpcy5zcGF3blJpbmdTcGFya3MoY3gsIGN5LCAweDRlZjRmZiwgNDQpO1xuICAgIHRoaXMuc3Bhd25SaW5nU3BhcmtzKGN4LCBjeSwgMHhmOGQ0NzcsIDI4KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25WYXVsdFVubG9ja0ZpcmV3b3JrcygpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgdGhpcy5zcGF3blJpbmdTcGFya3ModyAqIDAuNSwgaCAqIDAuNSwgMHhmOWQ4NzgsIDcwKTtcbiAgICB0aGlzLnNwYXduUmluZ1NwYXJrcyh3ICogMC4zNSwgaCAqIDAuNDIsIDB4NWJlN2ZmLCAzMCk7XG4gICAgdGhpcy5zcGF3blJpbmdTcGFya3ModyAqIDAuNjUsIGggKiAwLjQyLCAweDViZTdmZiwgMzApO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blJpbmdTcGFya3MoY3g6IG51bWJlciwgY3k6IG51bWJlciwgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgY291bnQ7IGkrKykge1xuICAgICAgY29uc3QgYW5nbGUgPSAoaSAvIGNvdW50KSAqIE1hdGguUEkgKiAyICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0wLjE1LCAwLjE1KTtcbiAgICAgIGNvbnN0IHNwZWVkID0gUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDEyMCwgNDYwKTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBjeCxcbiAgICAgICAgeTogY3ksXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMC4zNSwgMC44NSksXG4gICAgICAgIGNvbG9yLFxuICAgICAgICBzaXplOiBQaGFzZXIuTWF0aC5GbG9hdEJldHdlZW4oMi4yLCA1LjIpLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkxpZ2h0bmluZ1Jvdyhyb3c6ICdBJyB8ICdCJywgY29sb3I6IG51bWJlciwgY291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCB5QmFzZSA9IGggKiAocm93ID09PSAnQScgPyAwLjM3IDogMC41NSk7XG4gICAgY29uc3QgeFN0YXJ0ID0gdyAqIDAuMTY7XG4gICAgY29uc3QgeEVuZCA9IHcgKiAwLjg0O1xuXG4gICAgZm9yIChsZXQgYiA9IDA7IGIgPCBjb3VudDsgYisrKSB7XG4gICAgICBjb25zdCBwdHM6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfVtdID0gW107XG4gICAgICBjb25zdCBzZWdtZW50cyA9IDEyO1xuICAgICAgZm9yIChsZXQgcyA9IDA7IHMgPD0gc2VnbWVudHM7IHMrKykge1xuICAgICAgICBjb25zdCB0ID0gcyAvIHNlZ21lbnRzO1xuICAgICAgICBjb25zdCB4ID0gUGhhc2VyLk1hdGguTGluZWFyKHhTdGFydCwgeEVuZCwgdCk7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IHMgPT09IDAgfHwgcyA9PT0gc2VnbWVudHMgPyAwIDogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0yNiwgMjYpO1xuICAgICAgICBwdHMucHVzaCh7IHgsIHk6IHlCYXNlICsgaml0dGVyIH0pO1xuICAgICAgfVxuICAgICAgdGhpcy5ib2x0cy5wdXNoKHtcbiAgICAgICAgcG9pbnRzOiBwdHMsXG4gICAgICAgIGxpZmU6IDAsXG4gICAgICAgIG1heExpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI0LCAwLjQ2KSxcbiAgICAgICAgY29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBTcGluIGdlYXJzXG4gICAgY29uc3QgYmFzZVNwZWVkID0gMC4yMjtcbiAgICBjb25zdCBzcGluID0gKGJhc2VTcGVlZCArIHRoaXMuZ2VhckJvb3N0KSAqIGR0O1xuICAgIHRoaXMuZ2VhckxlZnQucm90YXRpb24gKz0gc3BpbiAqIHRoaXMuZ2VhckJvb3N0RGlyO1xuICAgIHRoaXMuZ2VhclJpZ2h0LnJvdGF0aW9uIC09IHNwaW4gKiB0aGlzLmdlYXJCb29zdERpcjtcbiAgICB0aGlzLmdlYXJUb3BMZWZ0LnJvdGF0aW9uIC09IHNwaW4gKiAwLjc1ICogdGhpcy5nZWFyQm9vc3REaXI7XG4gICAgdGhpcy5nZWFyVG9wUmlnaHQucm90YXRpb24gKz0gc3BpbiAqIDAuNzUgKiB0aGlzLmdlYXJCb29zdERpcjtcbiAgICB0aGlzLmdlYXJCb29zdCA9IE1hdGgubWF4KDAsIHRoaXMuZ2VhckJvb3N0IC0gZHQgKiAzLjgpO1xuXG4gICAgLy8gU21vb3RobHkgcm90YXRlIHZhdWx0IGxvY2sgdG93YXJkIHRhcmdldCBhbmdsZSArIHN1YnRsZSBpZGxlIGJyZWF0aGluZ1xuICAgIGNvbnN0IHRhcmdldFJhZCA9IFBoYXNlci5NYXRoLkRlZ1RvUmFkKHRoaXMubG9ja1RhcmdldEFuZ2xlKTtcbiAgICB0aGlzLnZhdWx0TG9jay5yb3RhdGlvbiA9IFBoYXNlci5NYXRoLkxpbmVhcih0aGlzLnZhdWx0TG9jay5yb3RhdGlvbiwgdGFyZ2V0UmFkLCBNYXRoLm1pbigxLCBkdCAqIDQuNSkpO1xuXG4gICAgLy8gVXBkYXRlIGR1c3QgbW90ZXNcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG4gICAgZm9yIChjb25zdCBtIG9mIHRoaXMuZHVzdE1vdGVzKSB7XG4gICAgICBtLnNwcml0ZS54ICs9IG0udnggKiBkdDtcbiAgICAgIG0uc3ByaXRlLnkgKz0gbS52eSAqIGR0O1xuICAgICAgaWYgKG0uc3ByaXRlLnkgPCAtMTApIHtcbiAgICAgICAgbS5zcHJpdGUueSA9IGggKyAxMDtcbiAgICAgICAgbS5zcHJpdGUueCA9IFBoYXNlci5NYXRoLkJldHdlZW4oMCwgdyk7XG4gICAgICB9XG4gICAgICBpZiAobS5zcHJpdGUueCA8IC0xMCkgbS5zcHJpdGUueCA9IHcgKyAxMDtcbiAgICAgIGlmIChtLnNwcml0ZS54ID4gdyArIDEwKSBtLnNwcml0ZS54ID0gLTEwO1xuICAgICAgbS5zcHJpdGUuYWxwaGEgPSBtLmJhc2VBbHBoYSAqICgwLjY1ICsgMC4zNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDIuMSArIG0ucGhhc2UpKTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IFZGWFxuICAgIHRoaXMuZnhHcmFwaGljcy5jbGVhcigpO1xuXG4gICAgLy8gRmxhc2ggb3ZlcmxheXNcbiAgICBpZiAodGhpcy5zdXJnZUZsYXNoQWxwaGEgPiAwLjAwNSkge1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxTdHlsZSgweDM4ZThmZiwgdGhpcy5zdXJnZUZsYXNoQWxwaGEgKiAwLjIyKTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICAgIHRoaXMuc3VyZ2VGbGFzaEFscGhhID0gTWF0aC5tYXgoMCwgdGhpcy5zdXJnZUZsYXNoQWxwaGEgLSBkdCAqIDEuOCk7XG4gICAgfVxuICAgIGlmICh0aGlzLmxvY2tGbGFzaEFscGhhID4gMC4wMDUpIHtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUoMHhmOGQ0NzcsIHRoaXMubG9ja0ZsYXNoQWxwaGEgKiAwLjI1KTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsUmVjdCgwLCAwLCB3LCBoKTtcbiAgICAgIHRoaXMubG9ja0ZsYXNoQWxwaGEgPSBNYXRoLm1heCgwLCB0aGlzLmxvY2tGbGFzaEFscGhhIC0gZHQgKiAxLjIpO1xuICAgIH1cblxuICAgIC8vIFNwYXJrc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcyA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcy5saWZlICs9IGR0O1xuICAgICAgaWYgKHMubGlmZSA+PSBzLm1heExpZmUpIHtcbiAgICAgICAgdGhpcy5zcGFya3Muc3BsaWNlKGksIDEpO1xuICAgICAgICBjb250aW51ZTtcbiAgICAgIH1cbiAgICAgIHMueCArPSBzLnZ4ICogZHQ7XG4gICAgICBzLnkgKz0gcy52eSAqIGR0O1xuICAgICAgcy52eSArPSAzMjAgKiBkdDsgLy8gc3VidGxlIGdyYXZpdHlcbiAgICAgIHMudnggKj0gMC45NztcbiAgICAgIGNvbnN0IGFscGhhID0gMSAtIHMubGlmZSAvIHMubWF4TGlmZTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5maWxsU3R5bGUocy5jb2xvciwgYWxwaGEpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmZpbGxDaXJjbGUocy54LCBzLnksIHMuc2l6ZSAqIGFscGhhICsgMC44KTtcbiAgICAgIC8vIFNwYXJrIHRyYWlsIGxpbmVcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5saW5lU3R5bGUoTWF0aC5tYXgoMSwgcy5zaXplICogMC41NSksIHMuY29sb3IsIGFscGhhICogMC42NSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubW92ZVRvKHMueCwgcy55KTtcbiAgICAgIHRoaXMuZnhHcmFwaGljcy5saW5lVG8ocy54IC0gcy52eCAqIDAuMDMyLCBzLnkgLSBzLnZ5ICogMC4wMzIpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcbiAgICB9XG5cbiAgICAvLyBMaWdodG5pbmcgYm9sdHNcbiAgICBmb3IgKGxldCBpID0gdGhpcy5ib2x0cy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYm9sdHNbaV07XG4gICAgICBiLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAoYi5saWZlID49IGIubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmJvbHRzLnNwbGljZShpLCAxKTtcbiAgICAgICAgY29udGludWU7XG4gICAgICB9XG4gICAgICBjb25zdCBhbHBoYSA9IDEgLSBiLmxpZmUgLyBiLm1heExpZmU7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVN0eWxlKDUsIGIuY29sb3IsIGFscGhhICogMC4zNSk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MuYmVnaW5QYXRoKCk7XG4gICAgICB0aGlzLmZ4R3JhcGhpY3MubW92ZVRvKGIucG9pbnRzWzBdLngsIGIucG9pbnRzWzBdLnkpO1xuICAgICAgZm9yIChsZXQgcCA9IDE7IHAgPCBiLnBvaW50cy5sZW5ndGg7IHArKykge1xuICAgICAgICB0aGlzLmZ4R3JhcGhpY3MubGluZVRvKGIucG9pbnRzW3BdLngsIGIucG9pbnRzW3BdLnkpO1xuICAgICAgfVxuICAgICAgdGhpcy5meEdyYXBoaWNzLnN0cm9rZVBhdGgoKTtcblxuICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVTdHlsZSgyLCAweGZmZmZmZiwgYWxwaGEgKiAwLjkpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5meEdyYXBoaWNzLm1vdmVUbyhiLnBvaW50c1swXS54LCBiLnBvaW50c1swXS55KTtcbiAgICAgIGZvciAobGV0IHAgPSAxOyBwIDwgYi5wb2ludHMubGVuZ3RoOyBwKyspIHtcbiAgICAgICAgdGhpcy5meEdyYXBoaWNzLmxpbmVUbyhiLnBvaW50c1twXS54LCBiLnBvaW50c1twXS55KTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZnhHcmFwaGljcy5zdHJva2VQYXRoKCk7XG4gICAgfVxuICB9XG59XG4iLCAiaW1wb3J0IHsgVmF1bHRBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuLi9ldmVudHMnO1xuaW1wb3J0IHR5cGUgeyBDaXBoZXJDb250cm9sbGVyIH0gZnJvbSAnLi4vZ2FtZUNvbnRyb2xsZXInO1xuaW1wb3J0IHtcbiAgZXF1YXRpb25HY2QsXG4gIGV2YWx1YXRlRWxpbWluYXRpb24sXG4gIGZvcm1hdERpc3BsYXlFcSxcbiAgZm9ybWF0U2luZ2xlVmFyRXEsXG4gIGZvcm1hdFRlcm0sXG4gIHNjYWxlRXF1YXRpb24sXG59IGZyb20gJy4uL2xldmVscyc7XG5pbXBvcnQgdHlwZSB7IExpbmVhckVxdWF0aW9uLCBWYXJpYWJsZU5hbWUgfSBmcm9tICcuLi90eXBlcyc7XG5cbmNvbnN0IE1VTFRJUExJRVJTID0gWy0zLCAtMiwgLTEsIDEsIDIsIDNdO1xuXG5leHBvcnQgY2xhc3MgQ2lwaGVyVUkge1xuICBwcml2YXRlIHJvb3Q6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGN0cmw6IENpcGhlckNvbnRyb2xsZXI7XG4gIHByaXZhdGUgc2hvd0hlbHAgPSBmYWxzZTtcbiAgcHJpdmF0ZSBzZWxlY3RlZEJhZGdlQWN0aXZlID0gZmFsc2U7XG5cbiAgLy8gRHJhZyBzdGF0ZSBmb3IgU3Vic3RpdHV0aW9uIGV4cHJlc3Npb24gYmFkZ2VcbiAgcHJpdmF0ZSBkcmFnZ2luZ0V4cHIgPSBmYWxzZTtcbiAgcHJpdmF0ZSBkcmFnR2hvc3Q6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG5cbiAgLy8gQ2FjaGVkIHRpbWVyIERPTSByZWZzIGZvciBzbW9vdGggNjBmcHMgdXBkYXRlcyB3aXRob3V0IGZ1bGwgcmUtcmVuZGVyXG4gIHByaXZhdGUgdGltZXJUZXh0RWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgdGltZXJGaWxsRWw6IEhUTUxFbGVtZW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGFuZWxFbDogSFRNTEVsZW1lbnQgfCBudWxsID0gbnVsbDtcblxuICBjb25zdHJ1Y3Rvcihyb290OiBIVE1MRWxlbWVudCwgY3RybDogQ2lwaGVyQ29udHJvbGxlcikge1xuICAgIHRoaXMucm9vdCA9IHJvb3Q7XG4gICAgdGhpcy5jdHJsID0gY3RybDtcblxuICAgIGdhbWVFdmVudHMub24oJ3N0YXRlOmNoYW5nZWQnLCAoKSA9PiB0aGlzLnJlbmRlcigpKTtcbiAgICBnYW1lRXZlbnRzLm9uKCd2Zng6ZXJyb3InLCAoKSA9PiB0aGlzLmZsYXNoUGFuZWwoJ3BhbmVsLWVycm9yLWZsYXNoJykpO1xuICAgIGdhbWVFdmVudHMub24oJ3ZmeDphbm5paGlsYXRlJywgKCkgPT4gdGhpcy5mbGFzaFBhbmVsKCdwYW5lbC1zdWNjZXNzLWZsYXNoJykpO1xuICAgIGdhbWVFdmVudHMub24oJ3ZmeDpzdXJnZVN0cmlrZScsICgpID0+IHRoaXMuZmxhc2hQYW5lbCgncGFuZWwtc3VyZ2UtZmxhc2gnKSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB0aGlzLmhhbmRsZUtleURvd24oZSkpO1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIChlKSA9PiB0aGlzLmhhbmRsZVBvaW50ZXJNb3ZlKGUpKTtcbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgKGUpID0+IHRoaXMuaGFuZGxlUG9pbnRlclVwKGUpKTtcblxuICAgIHRoaXMucmVuZGVyKCk7XG4gIH1cblxuICBwcml2YXRlIGZsYXNoUGFuZWwoY2xhc3NOYW1lOiBzdHJpbmcpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMucGFuZWxFbCkgcmV0dXJuO1xuICAgIHRoaXMucGFuZWxFbC5jbGFzc0xpc3QucmVtb3ZlKCdwYW5lbC1lcnJvci1mbGFzaCcsICdwYW5lbC1zdWNjZXNzLWZsYXNoJywgJ3BhbmVsLXN1cmdlLWZsYXNoJyk7XG4gICAgdm9pZCB0aGlzLnBhbmVsRWwub2Zmc2V0V2lkdGg7XG4gICAgdGhpcy5wYW5lbEVsLmNsYXNzTGlzdC5hZGQoY2xhc3NOYW1lKTtcbiAgfVxuXG4gIHB1YmxpYyB1cGRhdGVUaW1lckRpc3BsYXkoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuY3RybC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIGlmICh0aGlzLnRpbWVyVGV4dEVsKSB7XG4gICAgICBjb25zdCBzZWNzID0gTWF0aC5jZWlsKHRoaXMuY3RybC50aW1lTGVmdCk7XG4gICAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihzZWNzIC8gNjApO1xuICAgICAgY29uc3QgcmVtID0gc2VjcyAlIDYwO1xuICAgICAgdGhpcy50aW1lclRleHRFbC50ZXh0Q29udGVudCA9IGAke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhyZW0pLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICAgIHRoaXMudGltZXJUZXh0RWwuY2xhc3NMaXN0LnRvZ2dsZSgndGltZXItbG93Jywgc2VjcyA8PSAyMCk7XG4gICAgfVxuICAgIGlmICh0aGlzLnRpbWVyRmlsbEVsKSB7XG4gICAgICBjb25zdCBwY3QgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxMDAsICh0aGlzLmN0cmwudGltZUxlZnQgLyB0aGlzLmN0cmwudGltZUxpbWl0KSAqIDEwMCkpO1xuICAgICAgdGhpcy50aW1lckZpbGxFbC5zdHlsZS53aWR0aCA9IGAke3BjdC50b0ZpeGVkKDEpfSVgO1xuICAgICAgdGhpcy50aW1lckZpbGxFbC5jbGFzc0xpc3QudG9nZ2xlKCd0aW1lci1iYXItbG93JywgcGN0IDw9IDIyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZUtleURvd24oZTogS2V5Ym9hcmRFdmVudCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNob3dIZWxwKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFc2NhcGUnKSB7XG4gICAgICAgIHRoaXMuc2hvd0hlbHAgPSBmYWxzZTtcbiAgICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICAgIH1cbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5jdHJsLnNjcmVlbiA9PT0gJ3RpdGxlJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuY3RybC5zdGFydE5ld1J1bigpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBpZiAodGhpcy5jdHJsLnNjcmVlbiA9PT0gJ2xldmVsX2NsZWFyJyAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIHRoaXMuY3RybC5uZXh0TGV2ZWwoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgaWYgKHRoaXMuY3RybC5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKHRoaXMuY3RybC5waGFzZSA9PT0gJ3NvbHZlX2ZpcnN0JyB8fCB0aGlzLmN0cmwucGhhc2UgPT09ICdiYWNrX3N1YicpIHtcbiAgICAgIGlmICgvXlswLTldJC8udGVzdChlLmtleSkpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmN0cmwucHVzaEtleXBhZENoYXIoZS5rZXkpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJy0nKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5jdHJsLnB1c2hLZXlwYWRDaGFyKCctJyk7XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQmFja3NwYWNlJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY3RybC5wdXNoS2V5cGFkQ2hhcignQkFDSycpO1xuICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuY3RybC5zdWJtaXRBbnN3ZXIoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuY3RybC5waGFzZSA9PT0gJ3JlZHVjZScgJiYgdGhpcy5jdHJsLnN0cmF0ZWd5ID09PSAnZWxpbWluYXRpb24nKSB7XG4gICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLmN0cmwuZW5nYWdlQWRkUm93cygpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUG9pbnRlck1vdmUoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nRXhwciB8fCAhdGhpcy5kcmFnR2hvc3QpIHJldHVybjtcbiAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS5sZWZ0ID0gYCR7ZS5jbGllbnRYfXB4YDtcbiAgICB0aGlzLmRyYWdHaG9zdC5zdHlsZS50b3AgPSBgJHtlLmNsaWVudFl9cHhgO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyVXAoZTogUG9pbnRlckV2ZW50KTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmRyYWdnaW5nRXhwcikgcmV0dXJuO1xuICAgIHRoaXMuZHJhZ2dpbmdFeHByID0gZmFsc2U7XG4gICAgaWYgKHRoaXMuZHJhZ0dob3N0KSB7XG4gICAgICB0aGlzLmRyYWdHaG9zdC5yZW1vdmUoKTtcbiAgICAgIHRoaXMuZHJhZ0dob3N0ID0gbnVsbDtcbiAgICB9XG5cbiAgICBjb25zdCBlbCA9IGRvY3VtZW50LmVsZW1lbnRGcm9tUG9pbnQoZS5jbGllbnRYLCBlLmNsaWVudFkpO1xuICAgIGNvbnN0IHNsb3QgPSBlbD8uY2xvc2VzdD8uKCdbZGF0YS1zdWItc2xvdF0nKSBhcyBIVE1MRWxlbWVudCB8IG51bGw7XG4gICAgaWYgKHNsb3QpIHtcbiAgICAgIGNvbnN0IHRhcmdldFJvdyA9IHNsb3QuZGF0YXNldC5yb3cgYXMgJ0EnIHwgJ0InO1xuICAgICAgY29uc3QgdGFyZ2V0VmFyID0gc2xvdC5kYXRhc2V0LnZhciBhcyBWYXJpYWJsZU5hbWU7XG4gICAgICB0aGlzLnNlbGVjdGVkQmFkZ2VBY3RpdmUgPSBmYWxzZTtcbiAgICAgIHRoaXMuY3RybC5wZXJmb3JtU3Vic3RpdHV0aW9uKHRhcmdldFJvdywgdGFyZ2V0VmFyKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN0YXJ0RHJhZ2dpbmdCYWRnZShlOiBQb2ludGVyRXZlbnQsIGV4cHJUZXh0OiBzdHJpbmcpOiB2b2lkIHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgVmF1bHRBdWRpby5wbGF5Q2xpY2soKTtcbiAgICB0aGlzLnNlbGVjdGVkQmFkZ2VBY3RpdmUgPSB0cnVlO1xuICAgIHRoaXMuZHJhZ2dpbmdFeHByID0gdHJ1ZTtcblxuICAgIGNvbnN0IGdob3N0ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnZGl2Jyk7XG4gICAgZ2hvc3QuY2xhc3NOYW1lID0gJ2V4cHItZHJhZy1naG9zdCc7XG4gICAgZ2hvc3QudGV4dENvbnRlbnQgPSBgKCR7ZXhwclRleHR9KWA7XG4gICAgZ2hvc3Quc3R5bGUubGVmdCA9IGAke2UuY2xpZW50WH1weGA7XG4gICAgZ2hvc3Quc3R5bGUudG9wID0gYCR7ZS5jbGllbnRZfXB4YDtcbiAgICBkb2N1bWVudC5ib2R5LmFwcGVuZENoaWxkKGdob3N0KTtcbiAgICB0aGlzLmRyYWdHaG9zdCA9IGdob3N0O1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJFcXVhdGlvbldpdGhTbG90KFxuICAgIGVxOiBMaW5lYXJFcXVhdGlvbixcbiAgICByb3c6ICdBJyB8ICdCJyxcbiAgICB0YXJnZXRWYXI6IFZhcmlhYmxlTmFtZSB8IG51bGxcbiAgKTogc3RyaW5nIHtcbiAgICAvLyBSZW5kZXIgYSp4ICsgYip5ID0gYyB3aGVyZSB0YXJnZXRWYXIgYmVjb21lcyBhbiBpbnRlcmFjdGl2ZSBnbG93aW5nIGRyb3Agc2xvdFxuICAgIGNvbnN0IHJlbmRlclBhcnQgPSAoY29lZmY6IG51bWJlciwgdmFyaWFibGU6IFZhcmlhYmxlTmFtZSwgaXNGaXJzdDogYm9vbGVhbik6IHN0cmluZyA9PiB7XG4gICAgICBpZiAoY29lZmYgPT09IDApIHJldHVybiAnJztcbiAgICAgIGNvbnN0IGFicyA9IE1hdGguYWJzKGNvZWZmKTtcbiAgICAgIGNvbnN0IHNpZ25QcmVmaXggPSBpc0ZpcnN0ID8gKGNvZWZmIDwgMCA/ICctJyA6ICcnKSA6IGNvZWZmIDwgMCA/ICcgLSAnIDogJyArICc7XG4gICAgICBjb25zdCBjb2VmZlN0ciA9IGFicyA9PT0gMSA/ICcnIDogU3RyaW5nKGFicyk7XG4gICAgICBpZiAodGFyZ2V0VmFyID09PSB2YXJpYWJsZSkge1xuICAgICAgICByZXR1cm4gYCR7c2lnblByZWZpeH0ke2NvZWZmU3RyfTxidXR0b24gY2xhc3M9XCJzdWItdmFyLXNsb3RcIiBkYXRhLXN1Yi1zbG90PVwiMVwiIGRhdGEtcm93PVwiJHtyb3d9XCIgZGF0YS12YXI9XCIke3ZhcmlhYmxlfVwiIHRpdGxlPVwiRHJvcCBvciBjbGljayB0byBzdWJzdGl0dXRlICR7dmFyaWFibGV9XCI+JHt2YXJpYWJsZX08L2J1dHRvbj5gO1xuICAgICAgfVxuICAgICAgcmV0dXJuIGAke3NpZ25QcmVmaXh9JHtjb2VmZlN0cn08c3BhbiBjbGFzcz1cImVxLXZhclwiPiR7dmFyaWFibGV9PC9zcGFuPmA7XG4gICAgfTtcblxuICAgIGNvbnN0IHhQYXJ0ID0gcmVuZGVyUGFydChlcS5hLCAneCcsIHRydWUpO1xuICAgIGNvbnN0IHlQYXJ0ID0gcmVuZGVyUGFydChlcS5iLCAneScsIGVxLmEgPT09IDApO1xuICAgIHJldHVybiBgJHt4UGFydH0ke3lQYXJ0fSA8c3BhbiBjbGFzcz1cImVxLW9wXCI+PTwvc3Bhbj4gPHNwYW4gY2xhc3M9XCJlcS1jb25zdFwiPiR7ZXEuY308L3NwYW4+YDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyU2NhbGVkRXF1YXRpb25IdG1sKFxuICAgIGVxOiBMaW5lYXJFcXVhdGlvbixcbiAgICBtdWx0OiBudW1iZXIsXG4gICAgY2FuY2Vsc1ZhcjogVmFyaWFibGVOYW1lIHwgbnVsbFxuICApOiBzdHJpbmcge1xuICAgIGNvbnN0IHMgPSBzY2FsZUVxdWF0aW9uKGVxLCBtdWx0KTtcbiAgICBjb25zdCB4VGVybSA9IGZvcm1hdFRlcm0ocy5hLCAneCcsIHRydWUpO1xuICAgIGNvbnN0IHlUZXJtID0gZm9ybWF0VGVybShzLmIsICd5Jywgcy5hID09PSAwKTtcbiAgICBjb25zdCB4Q2xzID0gY2FuY2Vsc1ZhciA9PT0gJ3gnID8gJ3Rlcm0tY2FuY2VsLWdsb3cnIDogJ3Rlcm0teCc7XG4gICAgY29uc3QgeUNscyA9IGNhbmNlbHNWYXIgPT09ICd5JyA/ICd0ZXJtLWNhbmNlbC1nbG93JyA6ICd0ZXJtLXknO1xuICAgIHJldHVybiBgPHNwYW4gY2xhc3M9XCIke3hDbHN9XCI+JHt4VGVybX08L3NwYW4+PHNwYW4gY2xhc3M9XCIke3lDbHN9XCI+JHt5VGVybX08L3NwYW4+IDxzcGFuIGNsYXNzPVwiZXEtb3BcIj49PC9zcGFuPiA8c3BhbiBjbGFzcz1cImVxLWNvbnN0XCI+JHtzLmN9PC9zcGFuPmA7XG4gIH1cblxuICBwdWJsaWMgcmVuZGVyKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN0cmw7XG4gICAgY29uc3QgbHZsID0gYy5jdXJyZW50TGV2ZWw7XG5cbiAgICBpZiAoYy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIHRoaXMucm9vdC5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJvdmVybGF5LXNjcmVlbiB0aXRsZS1zY3JlZW5cIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjby1jYXJkIHRpdGxlLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNvcm5lciB0bFwiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRyXCI+PC9kaXY+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjby1jb3JuZXIgYmxcIj48L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNvcm5lciBiclwiPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5HUkFERSA4IEFMR0VCUkEgXHUwMEI3IE1FQ0hBTklDQUwgQ0lQSEVSPC9kaXY+XG4gICAgICAgICAgICA8aDEgY2xhc3M9XCJnYW1lLXRpdGxlXCI+VFdJTi1MT0NLPGJyLz5DSVBIRVIgVkFVTFQ8L2gxPlxuICAgICAgICAgICAgPHAgY2xhc3M9XCJ0aXRsZS1kZXNjXCI+XG4gICAgICAgICAgICAgIE9wZXJhdGUgdGhlIGR1YWwtcm93IGJyYXNzIGNpcGhlciBtYWNoaW5lLiBTY2FsZSAmYW1wOyBhbm5paGlsYXRlIG9wcG9zaXRlIHZhcmlhYmxlcyB2aWFcbiAgICAgICAgICAgICAgPHN0cm9uZz5FbGltaW5hdGlvbjwvc3Ryb25nPiwgb3IgaXNvbGF0ZSAmYW1wOyBzbG90IGV4cHJlc3Npb25zIHZpYSA8c3Ryb25nPlN1YnN0aXR1dGlvbjwvc3Ryb25nPlxuICAgICAgICAgICAgICB0byB1bmxvY2sgZWFjaCA8Y29kZT4oeCwgeSk8L2NvZGU+IHZhdWx0IHBhaXIuXG4gICAgICAgICAgICA8L3A+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtYWN0aW9uc1wiPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnJhc3MtYnRuIHByaW1hcnktYnRuXCIgaWQ9XCJidG4tc3RhcnRcIj5TVEFSVCBDUkFDS0lORzwvYnV0dG9uPlxuICAgICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnJhc3MtYnRuIHNlY29uZGFyeS1idG5cIiBpZD1cImJ0bi10aXRsZS1oZWxwXCI+SE9XIFRPIFBMQVk8L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICR7dGhpcy5zaG93SGVscCA/IHRoaXMucmVuZGVySGVscE1vZGFsSHRtbCgpIDogJyd9XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMuYmluZFRpdGxlRXZlbnRzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3Qgc2VjcyA9IE1hdGguY2VpbChjLnRpbWVMZWZ0KTtcbiAgICBjb25zdCBtaW5zID0gTWF0aC5mbG9vcihzZWNzIC8gNjApO1xuICAgIGNvbnN0IHJlbSA9IHNlY3MgJSA2MDtcbiAgICBjb25zdCB0aW1lclN0ciA9IGAke1N0cmluZyhtaW5zKS5wYWRTdGFydCgyLCAnMCcpfToke1N0cmluZyhyZW0pLnBhZFN0YXJ0KDIsICcwJyl9YDtcbiAgICBjb25zdCB0aW1lclBjdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKDEwMCwgKGMudGltZUxlZnQgLyBjLnRpbWVMaW1pdCkgKiAxMDApKTtcbiAgICBjb25zdCBpc011dGVkID0gVmF1bHRBdWRpby5pc011dGVkKCk7XG5cbiAgICBsZXQgY29uc29sZUJvZHlIdG1sID0gJyc7XG5cbiAgICBpZiAoYy5waGFzZSA9PT0gJ3JlZHVjZScpIHtcbiAgICAgIGlmIChjLnN0cmF0ZWd5ID09PSAnZWxpbWluYXRpb24nKSB7XG4gICAgICAgIGNvbnN0IGVsaW0gPSBldmFsdWF0ZUVsaW1pbmF0aW9uKGMuZXFBLCBjLm11bHRBLCBjLmVxQiwgYy5tdWx0Qik7XG4gICAgICAgIGNvbnN0IGNhbkRpdkEgPSBlcXVhdGlvbkdjZChjLmVxQSkgJSAyID09PSAwO1xuICAgICAgICBjb25zdCBjYW5EaXZCID0gZXF1YXRpb25HY2QoYy5lcUIpICUgMiA9PT0gMDtcbiAgICAgICAgY29uc3Qgc3VyZ2VSb3dBID0gYy5zdXJnZVdhcm5pbmcgJiYgYy5zdXJnZVRhcmdldFJvdyA9PT0gJ0EnO1xuICAgICAgICBjb25zdCBzdXJnZVJvd0IgPSBjLnN1cmdlV2FybmluZyAmJiBjLnN1cmdlVGFyZ2V0Um93ID09PSAnQic7XG5cbiAgICAgICAgY29uc29sZUJvZHlIdG1sID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaXBoZXItcm93c1wiPlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVxLWJheSAke3N1cmdlUm93QSA/ICdyb3ctc3VyZ2UtYWxlcnQnIDogJyd9XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlcS1iYXktaGVhZGVyXCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyb3ctdGFnXCI+TE9DSyBBPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXEtb3JpZ1wiPkJhc2U6ICR7Zm9ybWF0RGlzcGxheUVxKGMuZXFBLCBmYWxzZSl9PC9zcGFuPlxuICAgICAgICAgICAgICAgICR7Y2FuRGl2QSA/IGA8YnV0dG9uIGNsYXNzPVwibWluaS12YWx2ZS1idG5cIiBkYXRhLWRpdjI9XCJBXCIgdGl0bGU9XCJSZWxpZXZlIHZvbHRhZ2Ugc3VyZ2UgKFx1MDBGNzIpXCI+XHUwMEY3MjwvYnV0dG9uPmAgOiAnJ31cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlcS1uaXhpZS1yZWFkb3V0XCI+XG4gICAgICAgICAgICAgICAgJHt0aGlzLnJlbmRlclNjYWxlZEVxdWF0aW9uSHRtbChjLmVxQSwgYy5tdWx0QSwgZWxpbS5jYW5jZWxzKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtdWx0LXJhaWxcIiByb2xlPVwiZ3JvdXBcIiBhcmlhLWxhYmVsPVwiUm93IEEgbXVsdGlwbGllclwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmFpbC1sYWJlbFwiPlNDQUxFIEE6PC9zcGFuPlxuICAgICAgICAgICAgICAgICR7TVVMVElQTElFUlMubWFwKFxuICAgICAgICAgICAgICAgICAgKG0pID0+XG4gICAgICAgICAgICAgICAgICAgIGA8YnV0dG9uIGNsYXNzPVwibXVsdC1idG4gJHtjLm11bHRBID09PSBtID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLW11bHQtcm93PVwiQVwiIGRhdGEtbXVsdD1cIiR7bX1cIj4ke1xuICAgICAgICAgICAgICAgICAgICAgIG0gPT09IDEgPyAnXHUwMEQ3MScgOiBtID4gMCA/IGBcdTAwRDcke219YCA6IGBcdTAwRDcoJHttfSlgXG4gICAgICAgICAgICAgICAgICAgIH08L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cImVxLWJheSAke3N1cmdlUm93QiA/ICdyb3ctc3VyZ2UtYWxlcnQnIDogJyd9XCI+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlcS1iYXktaGVhZGVyXCI+XG4gICAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJyb3ctdGFnXCI+TE9DSyBCPC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXEtb3JpZ1wiPkJhc2U6ICR7Zm9ybWF0RGlzcGxheUVxKGMuZXFCLCBmYWxzZSl9PC9zcGFuPlxuICAgICAgICAgICAgICAgICR7Y2FuRGl2QiA/IGA8YnV0dG9uIGNsYXNzPVwibWluaS12YWx2ZS1idG5cIiBkYXRhLWRpdjI9XCJCXCIgdGl0bGU9XCJSZWxpZXZlIHZvbHRhZ2Ugc3VyZ2UgKFx1MDBGNzIpXCI+XHUwMEY3MjwvYnV0dG9uPmAgOiAnJ31cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlcS1uaXhpZS1yZWFkb3V0XCI+XG4gICAgICAgICAgICAgICAgJHt0aGlzLnJlbmRlclNjYWxlZEVxdWF0aW9uSHRtbChjLmVxQiwgYy5tdWx0QiwgZWxpbS5jYW5jZWxzKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJtdWx0LXJhaWxcIiByb2xlPVwiZ3JvdXBcIiBhcmlhLWxhYmVsPVwiUm93IEIgbXVsdGlwbGllclwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmFpbC1sYWJlbFwiPlNDQUxFIEI6PC9zcGFuPlxuICAgICAgICAgICAgICAgICR7TVVMVElQTElFUlMubWFwKFxuICAgICAgICAgICAgICAgICAgKG0pID0+XG4gICAgICAgICAgICAgICAgICAgIGA8YnV0dG9uIGNsYXNzPVwibXVsdC1idG4gJHtjLm11bHRCID09PSBtID8gJ2FjdGl2ZScgOiAnJ31cIiBkYXRhLW11bHQtcm93PVwiQlwiIGRhdGEtbXVsdD1cIiR7bX1cIj4ke1xuICAgICAgICAgICAgICAgICAgICAgIG0gPT09IDEgPyAnXHUwMEQ3MScgOiBtID4gMCA/IGBcdTAwRDcke219YCA6IGBcdTAwRDcoJHttfSlgXG4gICAgICAgICAgICAgICAgICAgIH08L2J1dHRvbj5gXG4gICAgICAgICAgICAgICAgKS5qb2luKCcnKX1cbiAgICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cblxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJhY3Rpb24tYmFyXCI+XG4gICAgICAgICAgICA8YnV0dG9uIGNsYXNzPVwiYnJhc3MtYnRuIGxldmVyLWJ0biAke2VsaW0uY2FuY2VscyA/ICdsZXZlci1yZWFkeScgOiAnJ31cIiBpZD1cImJ0bi1hZGQtcm93c1wiPlxuICAgICAgICAgICAgICAke1xuICAgICAgICAgICAgICAgIGVsaW0uY2FuY2Vsc1xuICAgICAgICAgICAgICAgICAgPyBgXHUyNkExIEFERCBST1dTIFx1MjAxNCBBTk5JSElMQVRFICR7ZWxpbS5jYW5jZWxzLnRvVXBwZXJDYXNlKCl9YFxuICAgICAgICAgICAgICAgICAgOiAnQUREIFJPV1MgKE1BVENIIE9QUE9TSVRFUyBGSVJTVCknXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIDwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU1VCU1RJVFVUSU9OIE1PREVcbiAgICAgICAgY29uc3QgaXNvID0gYy5pc29sYXRlZDtcbiAgICAgICAgY29uc3QgY2FuRGl2QSA9IGVxdWF0aW9uR2NkKGMuZXFBKSAlIDIgPT09IDA7XG4gICAgICAgIGNvbnN0IGNhbkRpdkIgPSBlcXVhdGlvbkdjZChjLmVxQikgJSAyID09PSAwO1xuICAgICAgICBjb25zdCBzdXJnZVJvd0EgPSBjLnN1cmdlV2FybmluZyAmJiBjLnN1cmdlVGFyZ2V0Um93ID09PSAnQSc7XG4gICAgICAgIGNvbnN0IHN1cmdlUm93QiA9IGMuc3VyZ2VXYXJuaW5nICYmIGMuc3VyZ2VUYXJnZXRSb3cgPT09ICdCJztcblxuICAgICAgICBjb25zdCByZW5kZXJTdWJSb3cgPSAocm93OiAnQScgfCAnQicsIGVxOiBMaW5lYXJFcXVhdGlvbiwgY2FuRGl2OiBib29sZWFuLCBzdXJnZTogYm9vbGVhbikgPT4ge1xuICAgICAgICAgIGNvbnN0IGlzU291cmNlID0gaXNvICYmIGlzby5zb3VyY2VSb3cgPT09IHJvdztcbiAgICAgICAgICBjb25zdCBpc1RhcmdldCA9IGlzbyAmJiBpc28uc291cmNlUm93ICE9PSByb3c7XG5cbiAgICAgICAgICBsZXQgZXFDb250ZW50ID0gJyc7XG4gICAgICAgICAgaWYgKGlzU291cmNlICYmIGlzbykge1xuICAgICAgICAgICAgZXFDb250ZW50ID0gYFxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cImVxLXZhclwiPiR7aXNvLnZhcmlhYmxlfTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJlcS1vcFwiPj08L3NwYW4+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJleHByLWJhZGdlICR7dGhpcy5zZWxlY3RlZEJhZGdlQWN0aXZlID8gJ2JhZGdlLWFybWVkJyA6ICcnfVwiIGlkPVwiZXhwci1iYWRnZS1kcmFnXCIgdGl0bGU9XCJEcmFnIGludG8gdGhlIG90aGVyIHJvdydzICR7aXNvLnZhcmlhYmxlfSBzbG90LCBvciBjbGljayB0aGVuIHRhcCB0aGUgc2xvdFwiPlxuICAgICAgICAgICAgICAgICR7aXNvLmV4cHJUZXh0fVxuICAgICAgICAgICAgICA8L2J1dHRvbj5cbiAgICAgICAgICAgIGA7XG4gICAgICAgICAgfSBlbHNlIGlmIChpc1RhcmdldCAmJiBpc28pIHtcbiAgICAgICAgICAgIGVxQ29udGVudCA9IHRoaXMucmVuZGVyRXF1YXRpb25XaXRoU2xvdChlcSwgcm93LCBpc28udmFyaWFibGUpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICBlcUNvbnRlbnQgPSB0aGlzLnJlbmRlckVxdWF0aW9uV2l0aFNsb3QoZXEsIHJvdywgbnVsbCk7XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgcmV0dXJuIGBcbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJlcS1iYXkgJHtzdXJnZSA/ICdyb3ctc3VyZ2UtYWxlcnQnIDogJyd9ICR7aXNUYXJnZXQgPyAncm93LWRyb3AtdGFyZ2V0JyA6ICcnfVwiPlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXEtYmF5LWhlYWRlclwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicm93LXRhZ1wiPkxPQ0sgJHtyb3d9PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwiZXEtb3JpZ1wiPiR7aXNTb3VyY2UgPyAnSVNPTEFURUQgRVhQUkVTU0lPTiBcdTIwMTQgRFJBRyBPUiBUQVAnIDogaXNUYXJnZXQgJiYgaXNvID8gYERST1AgSU5UTyBbJHtpc28udmFyaWFibGV9XSBTTE9UYCA6ICdDaG9vc2UgdmFyaWFibGUgdG8gaXNvbGF0ZSd9PC9zcGFuPlxuICAgICAgICAgICAgICAgICR7Y2FuRGl2ID8gYDxidXR0b24gY2xhc3M9XCJtaW5pLXZhbHZlLWJ0blwiIGRhdGEtZGl2Mj1cIiR7cm93fVwiIHRpdGxlPVwiUmVsaWV2ZSB2b2x0YWdlIHN1cmdlIChcdTAwRjcyKVwiPlx1MDBGNzI8L2J1dHRvbj5gIDogJyd9XG4gICAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgICA8ZGl2IGNsYXNzPVwiZXEtbml4aWUtcmVhZG91dCBzdWItcmVhZG91dFwiPlxuICAgICAgICAgICAgICAgICR7ZXFDb250ZW50fVxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cIm11bHQtcmFpbFwiPlxuICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicmFpbC1sYWJlbFwiPklTT0xBVEU6PC9zcGFuPlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJtdWx0LWJ0biAke2lzU291cmNlICYmIGlzbz8udmFyaWFibGUgPT09ICd4JyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1pc28tcm93PVwiJHtyb3d9XCIgZGF0YS1pc28tdmFyPVwieFwiPklTT0xBVEUgeDwvYnV0dG9uPlxuICAgICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJtdWx0LWJ0biAke2lzU291cmNlICYmIGlzbz8udmFyaWFibGUgPT09ICd5JyA/ICdhY3RpdmUnIDogJyd9XCIgZGF0YS1pc28tcm93PVwiJHtyb3d9XCIgZGF0YS1pc28tdmFyPVwieVwiPklTT0xBVEUgeTwvYnV0dG9uPlxuICAgICAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIGA7XG4gICAgICAgIH07XG5cbiAgICAgICAgY29uc29sZUJvZHlIdG1sID0gYFxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJjaXBoZXItcm93c1wiPlxuICAgICAgICAgICAgJHtyZW5kZXJTdWJSb3coJ0EnLCBjLmVxQSwgY2FuRGl2QSwgc3VyZ2VSb3dBKX1cbiAgICAgICAgICAgICR7cmVuZGVyU3ViUm93KCdCJywgYy5lcUIsIGNhbkRpdkIsIHN1cmdlUm93Qil9XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN1Yi1oaW50LXN0cmlwXCI+XG4gICAgICAgICAgICAke1xuICAgICAgICAgICAgICBpc29cbiAgICAgICAgICAgICAgICA/IGBEcmFnIDxzdHJvbmc+JHtpc28uZXhwclRleHR9PC9zdHJvbmc+IGludG8gTG9jayAke2lzby5zb3VyY2VSb3cgPT09ICdBJyA/ICdCJyA6ICdBJ30ncyBnbG93aW5nIDxzdHJvbmc+JHtpc28udmFyaWFibGV9PC9zdHJvbmc+IHNsb3QgXHUyMDE0IG9yIHNpbXBseSB0YXAgdGhlIGdsb3dpbmcgPHN0cm9uZz4ke2lzby52YXJpYWJsZX08L3N0cm9uZz4gc2xvdC5gXG4gICAgICAgICAgICAgICAgOiAnU2VsZWN0IElTT0xBVEUgeCBvciBJU09MQVRFIHkgb24gYSByb3cgd2l0aCBhIGNsZWFuIHVuaXQgY29lZmZpY2llbnQgKG9yIHN3aXRjaCB0byBFbGltaW5hdGlvbikuJ1xuICAgICAgICAgICAgfVxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICBgO1xuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoYy5waGFzZSA9PT0gJ3NvbHZlX2ZpcnN0JyAmJiBjLnJlZHVjZWQpIHtcbiAgICAgIGNvbnN0IHRhcmdldFZhciA9IGMucmVkdWNlZC52YXJpYWJsZTtcbiAgICAgIGNvbnN0IGVxU3RyID0gZm9ybWF0U2luZ2xlVmFyRXEoYy5yZWR1Y2VkLmNvZWZmLCB0YXJnZXRWYXIsIGMucmVkdWNlZC5yaHMpO1xuICAgICAgY29uc3Qgc3RlcHNIdG1sID0gYy5yZWR1Y2VkLmV4cGFuc2lvblN0ZXBzXG4gICAgICAgID8gYDxkaXYgY2xhc3M9XCJzdGVwLXRyYWlsXCI+JHtjLnJlZHVjZWQuZXhwYW5zaW9uU3RlcHMubWFwKChzKSA9PiBgPHNwYW4+JHtzfTwvc3Bhbj5gKS5qb2luKCcgXHUyMTkyICcpfTwvZGl2PmBcbiAgICAgICAgOiBgPGRpdiBjbGFzcz1cInN0ZXAtdHJhaWxcIj5PcHBvc2l0ZSB0ZXJtcyBjYW5jZWxsZWQgdG8gMDwvZGl2PmA7XG5cbiAgICAgIGNvbnNvbGVCb2R5SHRtbCA9IGBcbiAgICAgICAgPGRpdiBjbGFzcz1cInNvbHZlLWJheVwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzb2x2ZS1lcXVhdGlvbi1jYXJkXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic29sdmUtdGFnXCI+U1RFUCAyIFx1MDBCNyBTT0xWRSBGT1IgJHt0YXJnZXRWYXIudG9VcHBlckNhc2UoKX08L2Rpdj5cbiAgICAgICAgICAgICR7c3RlcHNIdG1sfVxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNvbHZlLW5peGllXCI+JHtlcVN0cn08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke3RoaXMucmVuZGVyS2V5cGFkSHRtbCh0YXJnZXRWYXIsICdMT0NLIFRVTUJMRVInKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH0gZWxzZSBpZiAoYy5waGFzZSA9PT0gJ2JhY2tfc3ViJyAmJiBjLmJhY2tTdWIpIHtcbiAgICAgIGNvbnN0IGJzID0gYy5iYWNrU3ViO1xuICAgICAgY29uc29sZUJvZHlIdG1sID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwic29sdmUtYmF5XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInNvbHZlLWVxdWF0aW9uLWNhcmRcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzb2x2ZS10YWdcIj5TVEVQIDMgXHUwMEI3IEJBQ0stU1VCU1RJVFVURSAke2JzLmtub3duVmFyfSA9ICR7YnMua25vd25WYWx9IElOVE8gTE9DSyAke2JzLnNvdXJjZVJvd308L2Rpdj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJzdGVwLXRyYWlsXCI+PHNwYW4+JHticy5zdWJzdGl0dXRlZFRleHR9PC9zcGFuPjwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInNvbHZlLW5peGllXCI+JHticy5zaW1wbGlmaWVkVGV4dH08L2Rpdj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke3RoaXMucmVuZGVyS2V5cGFkSHRtbChicy50YXJnZXRWYXIsICdVTkxPQ0sgVkFVTFQnKX1cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgIH1cblxuICAgIGNvbnN0IG1vZGFsT3ZlcmxheUh0bWwgPVxuICAgICAgYy5zY3JlZW4gPT09ICdsZXZlbF9jbGVhcidcbiAgICAgICAgPyB0aGlzLnJlbmRlckxldmVsQ2xlYXJIdG1sKClcbiAgICAgICAgOiBjLnNjcmVlbiA9PT0gJ3ZpY3RvcnknXG4gICAgICAgID8gdGhpcy5yZW5kZXJWaWN0b3J5SHRtbCgpXG4gICAgICAgIDogYy5zY3JlZW4gPT09ICdnYW1lb3ZlcidcbiAgICAgICAgPyB0aGlzLnJlbmRlckdhbWVPdmVySHRtbCgpXG4gICAgICAgIDogJyc7XG5cbiAgICB0aGlzLnJvb3QuaW5uZXJIVE1MID0gYFxuICAgICAgPGRpdiBjbGFzcz1cImh1ZC1iYXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1sZWZ0XCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1waWxsIGxldmVsLXBpbGxcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC1sYWJlbFwiPlZBVUxUICR7bHZsLnJvbWFufS8ke2MuZ2V0U25hcHNob3QoKS5sZXZlbENvdW50fTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGlsbC12YWxcIj4ke2x2bC5uYW1lfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwicGFpci1sb2NrLXBpbGxcIj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFpci1zbG90ICR7Yy5zb2x2ZWRYICE9PSBudWxsID8gJ2xvY2tlZCcgOiAnJ31cIj54PSR7Yy5zb2x2ZWRYICE9PSBudWxsID8gYy5zb2x2ZWRYIDogJz8nfTwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGFpci1zbG90ICR7Yy5zb2x2ZWRZICE9PSBudWxsID8gJ2xvY2tlZCcgOiAnJ31cIj55PSR7Yy5zb2x2ZWRZICE9PSBudWxsID8gYy5zb2x2ZWRZIDogJz8nfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgPC9kaXY+XG5cbiAgICAgICAgPGRpdiBjbGFzcz1cImh1ZC1jZW50ZXJcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGltZXItZ2F1Z2VcIj5cbiAgICAgICAgICAgIDxkaXYgY2xhc3M9XCJ0aW1lci1iYXItdHJhY2tcIj5cbiAgICAgICAgICAgICAgPGRpdiBjbGFzcz1cInRpbWVyLWJhci1maWxsICR7dGltZXJQY3QgPD0gMjIgPyAndGltZXItYmFyLWxvdycgOiAnJ31cIiBpZD1cImh1ZC10aW1lci1maWxsXCIgc3R5bGU9XCJ3aWR0aDoke3RpbWVyUGN0LnRvRml4ZWQoMSl9JVwiPjwvZGl2PlxuICAgICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInRpbWVyLXJlYWRvdXQgJHtzZWNzIDw9IDIwID8gJ3RpbWVyLWxvdycgOiAnJ31cIiBpZD1cImh1ZC10aW1lci10ZXh0XCI+JHt0aW1lclN0cn08L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgIDwvZGl2PlxuXG4gICAgICAgIDxkaXYgY2xhc3M9XCJodWQtcmlnaHRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiaHVkLXBpbGwgc2NvcmUtcGlsbFwiPlxuICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaWxsLWxhYmVsXCI+U0NPUkU8L3NwYW4+XG4gICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBpbGwtdmFsXCI+JHtjLnNjb3JlfTwvc3Bhbj5cbiAgICAgICAgICA8L2Rpdj5cbiAgICAgICAgICAke2Muc3RyZWFrID4gMCA/IGA8ZGl2IGNsYXNzPVwic3RyZWFrLWJhZGdlXCI+XHUyNjA1IFx1MDBENyR7Yy5zdHJlYWt9PC9kaXY+YCA6ICcnfVxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJpY29uLWJ0blwiIGlkPVwiYnRuLW11dGVcIiB0aXRsZT1cIlRvZ2dsZSBBdWRpb1wiPiR7aXNNdXRlZCA/ICdcdUQ4M0RcdUREMDcnIDogJ1x1RDgzRFx1REQwQSd9PC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImljb24tYnRuXCIgaWQ9XCJidG4taGVscFwiIHRpdGxlPVwiSG93IHRvIFBsYXlcIj4/PC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgIDxkaXYgY2xhc3M9XCJjb25zb2xlLXdyYXBwZXJcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImNpcGhlci1jb25zb2xlXCIgaWQ9XCJjaXBoZXItY29uc29sZS1wYW5lbFwiPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNvcm5lciB0bFwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNvcm5lciB0clwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNvcm5lciBibFwiPjwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNvcm5lciBiclwiPjwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cImNvbnNvbGUtdG9wLXN0cmlwXCI+XG4gICAgICAgICAgICA8ZGl2IGNsYXNzPVwic3RyYXRlZ3ktdGFic1wiIHJvbGU9XCJ0YWJsaXN0XCI+XG4gICAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJ0YWItYnRuICR7Yy5zdHJhdGVneSA9PT0gJ2VsaW1pbmF0aW9uJyA/ICdhY3RpdmUnIDogJyd9XCIgaWQ9XCJ0YWItZWxpbVwiICR7XG4gICAgICBjLnBoYXNlICE9PSAncmVkdWNlJyA/ICdkaXNhYmxlZCcgOiAnJ1xuICAgIH0+RUxJTUlOQVRJT048L2J1dHRvbj5cbiAgICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cInRhYi1idG4gJHtjLnN0cmF0ZWd5ID09PSAnc3Vic3RpdHV0aW9uJyA/ICdhY3RpdmUnIDogJyd9XCIgaWQ9XCJ0YWItc3ViXCIgJHtcbiAgICAgIGMucGhhc2UgIT09ICdyZWR1Y2UnID8gJ2Rpc2FibGVkJyA6ICcnXG4gICAgfT5TVUJTVElUVVRJT048L2J1dHRvbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgICAgPGRpdiBjbGFzcz1cInBoYXNlLXN0ZXBzXCI+XG4gICAgICAgICAgICAgIDxzcGFuIGNsYXNzPVwicGhhc2UtZG90ICR7Yy5waGFzZSA9PT0gJ3JlZHVjZScgPyAnY3VycmVudCcgOiAnZG9uZSd9XCI+MS4gUkVEVUNFPC9zcGFuPlxuICAgICAgICAgICAgICA8c3BhbiBjbGFzcz1cInBoYXNlLWRvdCAke2MucGhhc2UgPT09ICdzb2x2ZV9maXJzdCcgPyAnY3VycmVudCcgOiBjLnBoYXNlID09PSAnYmFja19zdWInIHx8IGMucGhhc2UgPT09ICd1bmxvY2tlZCcgPyAnZG9uZScgOiAnJ31cIj4yLiBTT0xWRTwvc3Bhbj5cbiAgICAgICAgICAgICAgPHNwYW4gY2xhc3M9XCJwaGFzZS1kb3QgJHtjLnBoYXNlID09PSAnYmFja19zdWInID8gJ2N1cnJlbnQnIDogYy5waGFzZSA9PT0gJ3VubG9ja2VkJyA/ICdkb25lJyA6ICcnfVwiPjMuIFVOTE9DSzwvc3Bhbj5cbiAgICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgPGRpdiBjbGFzcz1cInN0YXR1cy1iYW5uZXIgc3RhdHVzLSR7Yy5zdGF0dXNLaW5kfVwiPlxuICAgICAgICAgICAgJHtjLnN1cmdlV2FybmluZyA/ICdcdTI2QTEgJyA6ICcnfSR7Yy5zdGF0dXNNZXNzYWdlfVxuICAgICAgICAgIDwvZGl2PlxuXG4gICAgICAgICAgJHtjb25zb2xlQm9keUh0bWx9XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG5cbiAgICAgICR7bW9kYWxPdmVybGF5SHRtbH1cbiAgICAgICR7dGhpcy5zaG93SGVscCA/IHRoaXMucmVuZGVySGVscE1vZGFsSHRtbCgpIDogJyd9XG4gICAgYDtcblxuICAgIHRoaXMudGltZXJUZXh0RWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2h1ZC10aW1lci10ZXh0Jyk7XG4gICAgdGhpcy50aW1lckZpbGxFbCA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjaHVkLXRpbWVyLWZpbGwnKTtcbiAgICB0aGlzLnBhbmVsRWwgPSB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2NpcGhlci1jb25zb2xlLXBhbmVsJyk7XG4gICAgdGhpcy5iaW5kUGxheWluZ0V2ZW50cygpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJLZXlwYWRIdG1sKHZhcmlhYmxlOiBWYXJpYWJsZU5hbWUsIHN1Ym1pdExhYmVsOiBzdHJpbmcpOiBzdHJpbmcge1xuICAgIGNvbnN0IHZhbFRleHQgPSB0aGlzLmN0cmwuaW5wdXRCdWZmZXIgPT09ICcnID8gJz8nIDogdGhpcy5jdHJsLmlucHV0QnVmZmVyO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwia2V5cGFkLWJveFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiYW5zd2VyLWRpc3BsYXlcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cImFucy12YXJcIj4ke3ZhcmlhYmxlfSA9PC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwiYW5zLXZhbCAke3RoaXMuY3RybC5pbnB1dEJ1ZmZlciA9PT0gJycgPyAncGxhY2Vob2xkZXInIDogJyd9XCI+JHt2YWxUZXh0fTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJrZXlwYWQtZ3JpZFwiPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCIxXCI+MTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCIyXCI+MjwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCIzXCI+MzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCI0XCI+NDwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCI1XCI+NTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCI2XCI+NjwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCI3XCI+NzwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCI4XCI+ODwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuXCIgZGF0YS1rZXk9XCI5XCI+OTwvYnV0dG9uPlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJrZXktYnRuIGtleS1zaWduXCIgZGF0YS1rZXk9XCItXCI+XHUwMEIxPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImtleS1idG5cIiBkYXRhLWtleT1cIjBcIj4wPC9idXR0b24+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImtleS1idG4ga2V5LWJhY2tcIiBkYXRhLWtleT1cIkJBQ0tcIj5cdTIzMkI8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxidXR0b24gY2xhc3M9XCJicmFzcy1idG4gcHJpbWFyeS1idG4gc3VibWl0LWJ0blwiIGlkPVwiYnRuLXN1Ym1pdC1hbnN3ZXJcIj4ke3N1Ym1pdExhYmVsfTwvYnV0dG9uPlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyTGV2ZWxDbGVhckh0bWwoKTogc3RyaW5nIHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmN0cmwuY3VycmVudExldmVsO1xuICAgIHJldHVybiBgXG4gICAgICA8ZGl2IGNsYXNzPVwib3ZlcmxheS1zY3JlZW4gbW9kYWwtYmFja2Ryb3BcIj5cbiAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY2FyZCBtb2RhbC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRsXCI+PC9kaXY+PGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRyXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIGJsXCI+PC9kaXY+PGRpdiBjbGFzcz1cImRlY28tY29ybmVyIGJyXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5WQVVMVCAke2x2bC5yb21hbn0gVU5MT0NLRUQ8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPiR7bHZsLm5hbWV9IENSQUNLRUQ8L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzb2x1dGlvbi1wbGFxdWVcIj4oeCwgeSkgPSAoJHtsdmwuc29sWH0sICR7bHZsLnNvbFl9KTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1zdGF0c1wiPlxuICAgICAgICAgICAgPHNwYW4+VmF1bHQgQm9udXM6IDxzdHJvbmc+KyR7dGhpcy5jdHJsLmxhc3RMZXZlbEJvbnVzfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPlRvdGFsIFNjb3JlOiA8c3Ryb25nPiR7dGhpcy5jdHJsLnNjb3JlfTwvc3Ryb25nPjwvc3Bhbj5cbiAgICAgICAgICAgIDxzcGFuPlN0cmVhazogPHN0cm9uZz5cdTAwRDcke3RoaXMuY3RybC5zdHJlYWt9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJicmFzcy1idG4gcHJpbWFyeS1idG5cIiBpZD1cImJ0bi1uZXh0LWxldmVsXCI+TkVYVCBWQVVMVCBcdTIxOTI8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJWaWN0b3J5SHRtbCgpOiBzdHJpbmcge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuY3RybC5jdXJyZW50TGV2ZWw7XG4gICAgcmV0dXJuIGBcbiAgICAgIDxkaXYgY2xhc3M9XCJvdmVybGF5LXNjcmVlbiBtb2RhbC1iYWNrZHJvcFwiPlxuICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjby1jYXJkIG1vZGFsLWNhcmRcIj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjby1jb3JuZXIgdGxcIj48L2Rpdj48ZGl2IGNsYXNzPVwiZGVjby1jb3JuZXIgdHJcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwiZGVjby1jb3JuZXIgYmxcIj48L2Rpdj48ZGl2IGNsYXNzPVwiZGVjby1jb3JuZXIgYnJcIj48L2Rpdj5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwidGl0bGUtZXllYnJvd1wiPkFMTCA2IENJUEhFUiBWQVVMVFMgQlJFQUNIRUQ8L2Rpdj5cbiAgICAgICAgICA8aDIgY2xhc3M9XCJtb2RhbC10aXRsZVwiPk1BU1RFUiBDUllQVEFOQUxZU1Q8L2gyPlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJzb2x1dGlvbi1wbGFxdWVcIj5GaW5hbCBMb2NrOiAoJHtsdmwuc29sWH0sICR7bHZsLnNvbFl9KTwvZGl2PlxuICAgICAgICAgIDxkaXYgY2xhc3M9XCJtb2RhbC1zdGF0c1wiPlxuICAgICAgICAgICAgPHNwYW4+RmluYWwgU2NvcmU6IDxzdHJvbmc+JHt0aGlzLmN0cmwuc2NvcmV9PC9zdHJvbmc+PC9zcGFuPlxuICAgICAgICAgICAgPHNwYW4+RmluYWwgU3RyZWFrOiA8c3Ryb25nPlx1MDBENyR7dGhpcy5jdHJsLnN0cmVha308L3N0cm9uZz48L3NwYW4+XG4gICAgICAgICAgPC9kaXY+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJyYXNzLWJ0biBwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXBsYXktYWdhaW5cIj5QTEFZIEFHQUlOPC9idXR0b24+XG4gICAgICAgIDwvZGl2PlxuICAgICAgPC9kaXY+XG4gICAgYDtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyR2FtZU92ZXJIdG1sKCk6IHN0cmluZyB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5jdHJsLmN1cnJlbnRMZXZlbDtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm92ZXJsYXktc2NyZWVuIG1vZGFsLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNhcmQgbW9kYWwtY2FyZCBlcnJvci1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRsXCI+PC9kaXY+PGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRyXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIGJsXCI+PC9kaXY+PGRpdiBjbGFzcz1cImRlY28tY29ybmVyIGJyXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cInRpdGxlLWV5ZWJyb3dcIj5QUkVTU1VSRSBHQVVHRSBERVBMRVRFRDwvZGl2PlxuICAgICAgICAgIDxoMiBjbGFzcz1cIm1vZGFsLXRpdGxlXCI+VkFVTFQgTE9DS0RPV048L2gyPlxuICAgICAgICAgIDxwIGNsYXNzPVwibW9kYWwtY29weVwiPlZhdWx0ICR7bHZsLnJvbWFufSAoJHtsdmwubmFtZX0pIHNlYWxlZCBiZWZvcmUgdGhlIHBhaXIgd2FzIHVubG9ja2VkLjwvcD5cbiAgICAgICAgICA8ZGl2IGNsYXNzPVwibW9kYWwtYWN0aW9uc1wiPlxuICAgICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJyYXNzLWJ0biBwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLXJldHJ5LWxldmVsXCI+UkVUUlkgVkFVTFQ8L2J1dHRvbj5cbiAgICAgICAgICAgIDxidXR0b24gY2xhc3M9XCJicmFzcy1idG4gc2Vjb25kYXJ5LWJ0blwiIGlkPVwiYnRuLXJlc3RhcnQtcnVuXCI+TkVXIFJVTjwvYnV0dG9uPlxuICAgICAgICAgIDwvZGl2PlxuICAgICAgICA8L2Rpdj5cbiAgICAgIDwvZGl2PlxuICAgIGA7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlckhlbHBNb2RhbEh0bWwoKTogc3RyaW5nIHtcbiAgICByZXR1cm4gYFxuICAgICAgPGRpdiBjbGFzcz1cIm92ZXJsYXktc2NyZWVuIG1vZGFsLWJhY2tkcm9wXCIgaWQ9XCJoZWxwLWJhY2tkcm9wXCI+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJkZWNvLWNhcmQgaGVscC1jYXJkXCI+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRsXCI+PC9kaXY+PGRpdiBjbGFzcz1cImRlY28tY29ybmVyIHRyXCI+PC9kaXY+XG4gICAgICAgICAgPGRpdiBjbGFzcz1cImRlY28tY29ybmVyIGJsXCI+PC9kaXY+PGRpdiBjbGFzcz1cImRlY28tY29ybmVyIGJyXCI+PC9kaXY+XG4gICAgICAgICAgPGgyIGNsYXNzPVwibW9kYWwtdGl0bGVcIj5DUllQVEFOQUxZU1QgTUFOVUFMPC9oMj5cbiAgICAgICAgICA8dWwgY2xhc3M9XCJoZWxwLWxpc3RcIj5cbiAgICAgICAgICAgIDxsaT48c3Ryb25nPkVMSU1JTkFUSU9OOjwvc3Ryb25nPiBDaG9vc2UgbXVsdGlwbGllcnMgZm9yIExvY2sgQSAmYW1wOyBMb2NrIEIgdW50aWwgZWl0aGVyIHRoZSA8ZW0+eDwvZW0+LXRlcm1zIG9yIDxlbT55PC9lbT4tdGVybXMgYXJlIGV4YWN0IG9wcG9zaXRlcyAobGlrZSA8Y29kZT4rMnk8L2NvZGU+IGFuZCA8Y29kZT4tMnk8L2NvZGU+KSwgdGhlbiBwdWxsIDxzdHJvbmc+QUREIFJPV1M8L3N0cm9uZz4gdG8gYW5uaWhpbGF0ZSB0aGVtIHRvIHplcm8uPC9saT5cbiAgICAgICAgICAgIDxsaT48c3Ryb25nPlNVQlNUSVRVVElPTjo8L3N0cm9uZz4gSXNvbGF0ZSA8ZW0+eDwvZW0+IG9yIDxlbT55PC9lbT4gb24gb25lIHJvdywgdGhlbiBkcmFnIChvciB0YXApIHRoZSBnbG93aW5nIGV4cHJlc3Npb24gYmFkZ2UgaW50byB0aGUgbWF0Y2hpbmcgdmFyaWFibGUgc2xvdCBpbiB0aGUgb3RoZXIgcm93LjwvbGk+XG4gICAgICAgICAgICA8bGk+PHN0cm9uZz5CQUNLLVNVQlNUSVRVVElPTjo8L3N0cm9uZz4gU29sdmUgdGhlIHNpbmdsZS12YXJpYWJsZSBlcXVhdGlvbiB1c2luZyB0aGUga2V5cGFkIG9yIGtleWJvYXJkLCB0aGVuIHBsdWcgdGhhdCB2YWx1ZSBiYWNrIGluIHRvIHVubG9jayB0aGUgc2Vjb25kIHZhcmlhYmxlITwvbGk+XG4gICAgICAgICAgICA8bGk+PHN0cm9uZz5WT0xUQUdFIFNVUkdFUzo8L3N0cm9uZz4gTWlkLXB1enpsZSBzdXJnZXMgcmFuZG9tbHkgZG91YmxlIG9uZSByb3cncyBjb2VmZmljaWVudHMgKFx1MDBENzIpLiBBZGFwdCB5b3VyIG11bHRpcGxpZXIgb3IgcHVsbCB0aGUgPGNvZGU+XHUwMEY3MjwvY29kZT4gcmVsaWVmIHZhbHZlISBXcm9uZyBtb3ZlcyBzcGFyayBhbmQgZHJhaW4gdGltZS48L2xpPlxuICAgICAgICAgIDwvdWw+XG4gICAgICAgICAgPGJ1dHRvbiBjbGFzcz1cImJyYXNzLWJ0biBwcmltYXJ5LWJ0blwiIGlkPVwiYnRuLWNsb3NlLWhlbHBcIj5DTE9TRSBNQU5VQUw8L2J1dHRvbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICA8L2Rpdj5cbiAgICBgO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kVGl0bGVFdmVudHMoKTogdm9pZCB7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tc3RhcnQnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmN0cmwuc3RhcnROZXdSdW4oKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi10aXRsZS1oZWxwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgVmF1bHRBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgVmF1bHRBdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2hvd0hlbHAgPSB0cnVlO1xuICAgICAgdGhpcy5yZW5kZXIoKTtcbiAgICB9KTtcbiAgICB0aGlzLmJpbmRIZWxwQ2xvc2UoKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZEhlbHBDbG9zZSgpOiB2b2lkIHtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1jbG9zZS1oZWxwJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgVmF1bHRBdWRpby5wbGF5Q2xpY2soKTtcbiAgICAgIHRoaXMuc2hvd0hlbHAgPSBmYWxzZTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRQbGF5aW5nRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW11dGUnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBWYXVsdEF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBWYXVsdEF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4taGVscCcpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIFZhdWx0QXVkaW8ucGxheUNsaWNrKCk7XG4gICAgICB0aGlzLnNob3dIZWxwID0gdHJ1ZTtcbiAgICAgIHRoaXMucmVuZGVyKCk7XG4gICAgfSk7XG4gICAgdGhpcy5iaW5kSGVscENsb3NlKCk7XG5cbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI3RhYi1lbGltJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jdHJsLnNldFN0cmF0ZWd5KCdlbGltaW5hdGlvbicpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjdGFiLXN1YicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY3RybC5zZXRTdHJhdGVneSgnc3Vic3RpdHV0aW9uJyk7XG4gICAgfSk7XG5cbiAgICAvLyBNdWx0aXBsaWVyc1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtbXVsdC1yb3ddJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHJvdyA9IGJ0bi5kYXRhc2V0Lm11bHRSb3cgYXMgJ0EnIHwgJ0InO1xuICAgICAgICBjb25zdCBtdWx0ID0gTnVtYmVyKGJ0bi5kYXRhc2V0Lm11bHQpO1xuICAgICAgICB0aGlzLmN0cmwuc2V0TXVsdGlwbGllcihyb3csIG11bHQpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBEaXZpZGUtYnktMiByZWxpZWYgdmFsdmVcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJ1tkYXRhLWRpdjJdJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IHJvdyA9IGJ0bi5kYXRhc2V0LmRpdjIgYXMgJ0EnIHwgJ0InO1xuICAgICAgICB0aGlzLmN0cmwuc2ltcGxpZnlSb3dCeVR3byhyb3cpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBBZGQgUm93cyBsZXZlclxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLWFkZC1yb3dzJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jdHJsLmVuZ2FnZUFkZFJvd3MoKTtcbiAgICB9KTtcblxuICAgIC8vIElzb2xhdGUgYnV0dG9uc1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtaXNvLXJvd10nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgcm93ID0gYnRuLmRhdGFzZXQuaXNvUm93IGFzICdBJyB8ICdCJztcbiAgICAgICAgY29uc3QgdiA9IGJ0bi5kYXRhc2V0Lmlzb1ZhciBhcyBWYXJpYWJsZU5hbWU7XG4gICAgICAgIHRoaXMuc2VsZWN0ZWRCYWRnZUFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLmN0cmwuaXNvbGF0ZVZhcmlhYmxlKHJvdywgdik7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIERyYWdnYWJsZSAvIHRhcHBhYmxlIGV4cHJlc3Npb24gYmFkZ2VcbiAgICBjb25zdCBiYWRnZSA9IHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjZXhwci1iYWRnZS1kcmFnJykgYXMgSFRNTEVsZW1lbnQgfCBudWxsO1xuICAgIGlmIChiYWRnZSAmJiB0aGlzLmN0cmwuaXNvbGF0ZWQpIHtcbiAgICAgIGNvbnN0IGV4cHJUZXh0ID0gdGhpcy5jdHJsLmlzb2xhdGVkLmV4cHJUZXh0O1xuICAgICAgYmFkZ2UuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCAoZSkgPT4ge1xuICAgICAgICB0aGlzLnN0YXJ0RHJhZ2dpbmdCYWRnZShlIGFzIFBvaW50ZXJFdmVudCwgZXhwclRleHQpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gVGFyZ2V0IHZhcmlhYmxlIHNsb3RzIChhY2NlcHQgZGlyZWN0IGNsaWNrL3RhcCBhcyB3ZWxsIGFzIGRyb3AhKVxuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignW2RhdGEtc3ViLXNsb3RdJykuZm9yRWFjaCgoc2xvdCkgPT4ge1xuICAgICAgc2xvdC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgY29uc3Qgcm93ID0gc2xvdC5kYXRhc2V0LnJvdyBhcyAnQScgfCAnQic7XG4gICAgICAgIGNvbnN0IHYgPSBzbG90LmRhdGFzZXQudmFyIGFzIFZhcmlhYmxlTmFtZTtcbiAgICAgICAgdGhpcy5zZWxlY3RlZEJhZGdlQWN0aXZlID0gZmFsc2U7XG4gICAgICAgIHRoaXMuY3RybC5wZXJmb3JtU3Vic3RpdHV0aW9uKHJvdywgdik7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIC8vIEtleXBhZCBidXR0b25zXG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdbZGF0YS1rZXldJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGtleSA9IGJ0bi5kYXRhc2V0LmtleSB8fCAnJztcbiAgICAgICAgdGhpcy5jdHJsLnB1c2hLZXlwYWRDaGFyKGtleSk7XG4gICAgICB9KTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1zdWJtaXQtYW5zd2VyJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jdHJsLnN1Ym1pdEFuc3dlcigpO1xuICAgIH0pO1xuXG4gICAgLy8gTW9kYWwgQ1RBc1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLW5leHQtbGV2ZWwnKT8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmN0cmwubmV4dExldmVsKCk7XG4gICAgfSk7XG4gICAgdGhpcy5yb290LnF1ZXJ5U2VsZWN0b3IoJyNidG4tcGxheS1hZ2FpbicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY3RybC5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuICAgIHRoaXMucm9vdC5xdWVyeVNlbGVjdG9yKCcjYnRuLXJldHJ5LWxldmVsJyk/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5jdHJsLnJldHJ5TGV2ZWwoKTtcbiAgICB9KTtcbiAgICB0aGlzLnJvb3QucXVlcnlTZWxlY3RvcignI2J0bi1yZXN0YXJ0LXJ1bicpPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuY3RybC5zdGFydE5ld1J1bigpO1xuICAgIH0pO1xuICB9XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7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LFVBQU0sU0FBUyxTQUFTLGVBQWUsU0FBUztBQUNoRCxRQUFJLENBQUMsWUFBWSxDQUFDLE9BQVE7QUFFMUIsVUFBTSxhQUFhLElBQUksaUJBQWlCO0FBQ3hDLFVBQU0sS0FBSyxJQUFJLFNBQVMsUUFBUSxVQUFVO0FBRTFDLFVBQU0sYUFBYSxJQUFJLGVBQUFDLFFBQU8sS0FBSztBQUFBLE1BQ2pDLE1BQU0sZUFBQUEsUUFBTztBQUFBLE1BQ2IsUUFBUTtBQUFBLE1BQ1IsT0FBTyxPQUFPO0FBQUEsTUFDZCxRQUFRLE9BQU87QUFBQSxNQUNmLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsWUFBWSxlQUFBQSxRQUFPLE1BQU07QUFBQSxNQUMzQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsVUFBVTtBQUFBLElBQ3BCLENBQUM7QUFHRCxlQUFXLFFBQVEsaUJBQWlCLG9CQUFvQixDQUFDLE1BQU07QUFDN0QsUUFBRSxlQUFlO0FBQUEsSUFDbkIsQ0FBQztBQUdELFFBQUksU0FBUyxZQUFZLElBQUk7QUFDN0IsVUFBTSxPQUFPLENBQUMsUUFBZ0I7QUFDNUIsWUFBTSxLQUFLLEtBQUssS0FBSyxNQUFNLFVBQVUsS0FBTSxHQUFHO0FBQzlDLGVBQVM7QUFDVCxpQkFBVyxLQUFLLEVBQUU7QUFDbEIsU0FBRyxtQkFBbUI7QUFDdEIsNEJBQXNCLElBQUk7QUFBQSxJQUM1QjtBQUNBLDBCQUFzQixJQUFJO0FBRzFCLFdBQU8sT0FBTztBQUFBLE1BQ1osSUFBSSxRQUFRO0FBQ1YsZUFBTyxXQUFXLFlBQVk7QUFBQSxNQUNoQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsSUFBSSxDQUFDO0FBQ25ELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixxQkFBVyxLQUFLLEVBQUU7QUFBQSxRQUNwQjtBQUNBLFdBQUcsbUJBQW1CO0FBQUEsTUFDeEI7QUFBQSxNQUNBLFFBQVE7QUFDTixtQkFBVyxTQUFTO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFNBQVM7QUFDUCxtQkFBVyxTQUFTO0FBQUEsTUFDdEI7QUFBQSxNQUNBLFlBQVk7QUFDVixtQkFBVyxZQUFZO0FBQUEsTUFDekI7QUFBQSxNQUNBLGVBQWU7QUFDYixtQkFBVyx1QkFBdUI7QUFBQSxNQUNwQztBQUFBLElBQ0Y7QUFBQSxFQUNGO0FBRUEsT0FBSyxVQUFVOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJsb2FkZWQiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
