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

  // ../tmp/pf-build-phaser-shim-yX2BBT/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-yX2BBT/phaser-global-shim.cjs"(exports, module) {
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

  // src/audioManager.ts
  var TRACKS = {
    bgm: "assets/audio/studio_bgm.mp3",
    click: "assets/audio/divider_click.wav",
    rustle: "assets/audio/paper_rustle.wav",
    wood: "assets/audio/wood_place.wav",
    stone: "assets/audio/stone_snap.wav",
    error: "assets/audio/error_scratch.wav",
    ribbon: "assets/audio/ribbon_chime.wav",
    fanfare: "assets/audio/parade_fanfare.wav"
  };
  var StudioAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "blueprint_scale_studio_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    playClick(rate = 1) {
      this.audio.playSfx("click", { volume: 0.55, rate, jitter: 0.05, minGapMs: 40 });
    }
    playRustle() {
      this.audio.playSfx("rustle", { volume: 0.65, jitter: 0.06, minGapMs: 80 });
    }
    playWood() {
      this.audio.playSfx("wood", { volume: 0.72, jitter: 0.05, minGapMs: 60 });
    }
    playStone(rate = 1) {
      this.audio.playSfx("stone", { volume: 0.42, rate, jitter: 0.08, minGapMs: 32 });
    }
    playError() {
      this.audio.playSfx("error", { volume: 0.65, minGapMs: 120 });
    }
    playRibbon() {
      this.audio.playSfx("ribbon", { volume: 0.8, minGapMs: 120 });
    }
    playFanfare() {
      this.audio.playSfx("fanfare", { volume: 0.78, minGapMs: 250 });
    }
    toggleMute() {
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/scenes/DraftingScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/commissions.ts
  var COMMISSIONS = [
    {
      id: 1,
      name: "Sunlit Courtyard",
      subtitle: "Introductory plaza \u2014 double each blueprint length, quadruple the paving area.",
      scaleFactor: 2,
      bpWidth: 3,
      bpLength: 2,
      startWidth: 4,
      startLength: 3,
      maxRealW: 10,
      maxRealL: 8,
      props: [
        { kind: "balsa_pavilion", side: "top", scale: 0.32 },
        { kind: "balsa_tree", side: "tl", scale: 0.22 },
        { kind: "balsa_tree", side: "tr", scale: 0.22 }
      ]
    },
    {
      id: 2,
      name: "Botanical Terrace",
      subtitle: "Watch the 1 cm = 4 m trap! Scaling area by 4 leaves 3/4 of the plaza bare.",
      scaleFactor: 4,
      bpWidth: 3,
      bpLength: 2,
      startWidth: 8,
      startLength: 5,
      maxRealW: 16,
      maxRealL: 12,
      props: [
        { kind: "balsa_pavilion", side: "left", scale: 0.3 },
        { kind: "balsa_tree", side: "tr", scale: 0.24 },
        { kind: "balsa_tree", side: "br", scale: 0.22 },
        { kind: "balsa_tree", side: "top", scale: 0.21 }
      ]
    },
    {
      id: 3,
      name: "Clocktower Walk",
      subtitle: "Scale factor 3 stretches each edge \xD73 and multiplies paving area by 9.",
      scaleFactor: 3,
      bpWidth: 4,
      bpLength: 3,
      startWidth: 9,
      startLength: 6,
      maxRealW: 16,
      maxRealL: 12,
      props: [
        { kind: "balsa_tower", side: "top", scale: 0.34 },
        { kind: "balsa_tree", side: "bl", scale: 0.22 },
        { kind: "balsa_tree", side: "br", scale: 0.22 }
      ]
    },
    {
      id: 4,
      name: "Market Promenade",
      subtitle: "At 1 cm = 5 m, every single 1 cm\xB2 blueprint square needs 25 m\xB2 of stone!",
      scaleFactor: 5,
      bpWidth: 4,
      bpLength: 2,
      startWidth: 14,
      startLength: 7,
      maxRealW: 25,
      maxRealL: 15,
      props: [
        { kind: "balsa_pavilion", side: "top", scale: 0.3 },
        { kind: "balsa_pavilion", side: "bottom", scale: 0.3 },
        { kind: "balsa_tree", side: "tl", scale: 0.21 },
        { kind: "balsa_tree", side: "tr", scale: 0.21 }
      ]
    },
    {
      id: 5,
      name: "Civic Amphitheater",
      subtitle: "A wide 5 cm \xD7 3 cm ceremonial court at 1 cm = 4 m scale.",
      scaleFactor: 4,
      bpWidth: 5,
      bpLength: 3,
      startWidth: 15,
      startLength: 9,
      maxRealW: 24,
      maxRealL: 16,
      props: [
        { kind: "balsa_tower", side: "left", scale: 0.32 },
        { kind: "balsa_pavilion", side: "right", scale: 0.3 },
        { kind: "balsa_tree", side: "tl", scale: 0.2 },
        { kind: "balsa_tree", side: "bl", scale: 0.2 }
      ]
    },
    {
      id: 6,
      name: "Grand Rotunda Plaza",
      subtitle: "Master commission: 1 cm = 6 m! Lengths \xD76, paving area \xD736.",
      scaleFactor: 6,
      bpWidth: 4,
      bpLength: 3,
      startWidth: 18,
      startLength: 12,
      maxRealW: 30,
      maxRealL: 24,
      props: [
        { kind: "balsa_tower", side: "top", scale: 0.34 },
        { kind: "balsa_pavilion", side: "left", scale: 0.28 },
        { kind: "balsa_pavilion", side: "right", scale: 0.28 },
        { kind: "balsa_tree", side: "bl", scale: 0.22 },
        { kind: "balsa_tree", side: "br", scale: 0.22 }
      ]
    }
  ];

  // src/scenes/DraftingScene.ts
  var DraftingScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    // Game state
    screen = "title";
    commissionIndex = 0;
    phase = "length";
    score = 0;
    totalRibbons = 0;
    elapsedSeconds = 0;
    commissionStartTime = 0;
    mistakes = 0;
    // Current commission interactive values
    currentWidth = 4;
    currentLength = 3;
    pavingOrder = 12;
    lastDeliveredOrder = null;
    showUnitSquareHint = false;
    // Layout geometry (computed in layoutScene)
    bpBoard = { x: 40, y: 80, w: 320, h: 400 };
    realBoard = { x: 420, y: 80, w: 720, h: 400 };
    bpCellPx = 40;
    bpOriginX = 0;
    bpOriginY = 0;
    realCellPx = 28;
    realOriginX = 0;
    realOriginY = 0;
    // Persistent display objects
    bgImage;
    boardGfx;
    plazaGfx;
    overlayGfx;
    dividerSprite;
    // Dynamic layers
    propSprites = [];
    tileSprites = [];
    labelTexts = [];
    workers = [];
    particles = [];
    // Interactive drag state
    dragMode = "none";
    dividerTargetX = 320;
    dividerTargetY = 260;
    dividerIdleTime = 0;
    // Parade animation state
    paradeTimer = 0;
    paradeDuration = 2.35;
    paradeTilesRevealed = 0;
    paradeTotalTiles = 0;
    boundResize;
    constructor() {
      super({ key: "DraftingScene" });
    }
    attachAudio(audio) {
      this.audio = audio;
    }
    preload() {
      this.load.image("drafting_table", "assets/backgrounds/drafting_table.png");
      this.load.image("balsa_pavilion", "assets/sprites/balsa_pavilion.png");
      this.load.image("balsa_tower", "assets/sprites/balsa_tower.png");
      this.load.image("balsa_tree", "assets/sprites/balsa_tree.png");
      this.load.image("brass_divider", "assets/sprites/brass_divider.png");
      this.load.image("paving_tile", "assets/sprites/paving_tile.png");
      this.load.image("golden_ribbon", "assets/sprites/golden_ribbon.png");
      this.load.image("architect_worker", "assets/sprites/architect_worker.png");
    }
    create() {
      this.propSprites = [];
      this.tileSprites = [];
      this.labelTexts = [];
      this.workers = [];
      this.particles = [];
      this.dragMode = "none";
      this.bgImage = this.add.image(0, 0, "drafting_table").setOrigin(0.5, 0.5).setDepth(0);
      this.boardGfx = this.add.graphics().setDepth(10);
      this.plazaGfx = this.add.graphics().setDepth(20);
      this.overlayGfx = this.add.graphics().setDepth(45);
      this.dividerSprite = this.add.image(320, 260, "brass_divider").setOrigin(0.5, 0.92).setScale(0.42).setAngle(-18).setDepth(60);
      this.input.on("pointerdown", this.handlePointerDown, this);
      this.input.on("pointermove", this.handlePointerMove, this);
      this.input.on("pointerup", this.handlePointerUp, this);
      this.input.on("pointerupoutside", this.handlePointerUp, this);
      this.boundResize = () => {
        this.layoutScene();
        this.redrawAll();
      };
      this.scale.on("resize", this.boundResize);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.boundResize);
        this.input.off("pointerdown", this.handlePointerDown, this);
        this.input.off("pointermove", this.handlePointerMove, this);
        this.input.off("pointerup", this.handlePointerUp, this);
        this.input.off("pointerupoutside", this.handlePointerUp, this);
        this.clearDynamicObjects();
      });
      this.loadCommission(0, false);
      this.layoutScene();
      this.redrawAll();
      this.bus.emit("ready");
      this.emitState();
    }
    get currentCommission() {
      return COMMISSIONS[Math.min(this.commissionIndex, COMMISSIONS.length - 1)];
    }
    getSnapshot() {
      const c = this.currentCommission;
      const bpArea = c.bpWidth * c.bpLength;
      const targetW = c.bpWidth * c.scaleFactor;
      const targetL = c.bpLength * c.scaleFactor;
      const targetArea = targetW * targetL;
      return {
        screen: this.screen,
        score: this.score,
        lives: 3,
        ribbons: this.totalRibbons,
        maxRibbons: COMMISSIONS.length * 3,
        commissionIndex: this.commissionIndex,
        totalCommissions: COMMISSIONS.length,
        commissionName: c.name,
        scaleFactor: c.scaleFactor,
        phase: this.phase,
        bpWidth: c.bpWidth,
        bpLength: c.bpLength,
        bpArea,
        currentWidth: this.currentWidth,
        currentLength: this.currentLength,
        targetWidth: targetW,
        targetLength: targetL,
        pavingOrder: this.pavingOrder,
        targetArea,
        elapsedSeconds: Math.floor(this.elapsedSeconds),
        mistakes: this.mistakes,
        player: {
          x: Math.round(this.dividerSprite ? this.dividerSprite.x : 0),
          y: Math.round(this.dividerSprite ? this.dividerSprite.y : 0)
        }
      };
    }
    emitState() {
      this.bus.emit("stateChanged", this.getSnapshot());
    }
    // --- Public Controls ---
    startGame() {
      if (this.screen === "playing") return;
      this.audio?.unlockAndStartBgm();
      this.audio?.playRustle();
      this.screen = "playing";
      this.score = 0;
      this.totalRibbons = 0;
      this.elapsedSeconds = 0;
      this.loadCommission(0, true);
      this.emitState();
    }
    restartPortfolio() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playRustle();
      this.screen = "playing";
      this.score = 0;
      this.totalRibbons = 0;
      this.elapsedSeconds = 0;
      this.loadCommission(0, true);
      this.emitState();
    }
    adjustWidth(delta) {
      if (this.screen !== "playing" || this.phase !== "length") return;
      const c = this.currentCommission;
      const next = import_phaser.default.Math.Clamp(this.currentWidth + delta, 1, c.maxRealW);
      if (next !== this.currentWidth) {
        this.currentWidth = next;
        this.audio?.playClick(0.95 + next / c.maxRealW * 0.25);
        this.moveDividerToPlazaCorner();
        this.redrawPlazaAndOverlay();
        this.emitState();
      }
    }
    adjustLength(delta) {
      if (this.screen !== "playing" || this.phase !== "length") return;
      const c = this.currentCommission;
      const next = import_phaser.default.Math.Clamp(this.currentLength + delta, 1, c.maxRealL);
      if (next !== this.currentLength) {
        this.currentLength = next;
        this.audio?.playClick(0.95 + next / c.maxRealL * 0.25);
        this.moveDividerToPlazaCorner();
        this.redrawPlazaAndOverlay();
        this.emitState();
      }
    }
    setDimensions(w, l) {
      if (this.screen !== "playing" || this.phase !== "length") return;
      const c = this.currentCommission;
      this.currentWidth = import_phaser.default.Math.Clamp(Math.round(w), 1, c.maxRealW);
      this.currentLength = import_phaser.default.Math.Clamp(Math.round(l), 1, c.maxRealL);
      this.moveDividerToPlazaCorner();
      this.redrawPlazaAndOverlay();
      this.emitState();
    }
    lockDimensions() {
      if (this.screen !== "playing" || this.phase !== "length") return;
      const c = this.currentCommission;
      const targetW = c.bpWidth * c.scaleFactor;
      const targetL = c.bpLength * c.scaleFactor;
      if (this.currentWidth === targetW && this.currentLength === targetL) {
        this.phase = "area";
        const bpArea = c.bpWidth * c.bpLength;
        this.pavingOrder = bpArea * c.scaleFactor;
        this.lastDeliveredOrder = null;
        this.showUnitSquareHint = false;
        this.audio?.playWood();
        this.spawnDustBurst(
          this.realOriginX + targetW * this.realCellPx / 2,
          this.realOriginY + targetL * this.realCellPx / 2,
          14,
          15188589
        );
        this.bus.emit("feedback", {
          tone: "success",
          title: `Dimensions Locked: ${targetW} m \xD7 ${targetL} m!`,
          detail: `Blueprint area is ${bpArea} cm\xB2. Order the exact full-scale paving area in m\xB2!`
        });
        this.redrawAll();
        this.emitState();
      } else {
        this.mistakes += 1;
        this.audio?.playError();
        const parts = [];
        if (this.currentWidth !== targetW) {
          parts.push(`Width: ${c.bpWidth} cm \xD7 ${c.scaleFactor} = ? m`);
        }
        if (this.currentLength !== targetL) {
          parts.push(`Length: ${c.bpLength} cm \xD7 ${c.scaleFactor} = ? m`);
        }
        this.bus.emit("feedback", {
          tone: "error",
          title: "Check Your Scale Factor!",
          detail: `With 1 cm = ${c.scaleFactor} m, multiply each blueprint side by ${c.scaleFactor}. (${parts.join(" \u2022 ")})`
        });
        this.emitState();
      }
    }
    setPavingOrder(area) {
      if (this.screen !== "playing" || this.phase !== "area") return;
      const c = this.currentCommission;
      const maxOrder = Math.max(500, c.bpWidth * c.bpLength * c.scaleFactor * c.scaleFactor + 80);
      const next = import_phaser.default.Math.Clamp(Math.round(area), 1, maxOrder);
      if (next !== this.pavingOrder) {
        this.pavingOrder = next;
        this.audio?.playClick(1.05);
        this.emitState();
      }
    }
    deliverPaving() {
      if (this.screen !== "playing" || this.phase !== "area") return;
      const c = this.currentCommission;
      const bpArea = c.bpWidth * c.bpLength;
      const targetArea = bpArea * c.scaleFactor * c.scaleFactor;
      const kTrapArea = bpArea * c.scaleFactor;
      this.lastDeliveredOrder = this.pavingOrder;
      if (this.pavingOrder === targetArea) {
        this.phase = "parade";
        this.showUnitSquareHint = false;
        this.paradeTimer = 0;
        this.paradeTilesRevealed = 0;
        this.paradeTotalTiles = targetArea;
        this.bus.emit("feedback", {
          tone: "success",
          title: `Exact Match! ${targetArea} m\xB2 = ${bpArea} cm\xB2 \xD7 ${c.scaleFactor}\xB2`,
          detail: "All paving stones fit flush to the curb! Launching the Paving Parade!"
        });
        this.audio?.playFanfare();
        this.startPavingParade();
        this.emitState();
        return;
      }
      this.mistakes += 1;
      this.showUnitSquareHint = true;
      this.audio?.playError();
      this.renderPartialOrSurplusPaving(this.pavingOrder, targetArea);
      if (this.pavingOrder < targetArea) {
        const unpavedCount = targetArea - this.pavingOrder;
        const isKTrap = this.pavingOrder === kTrapArea;
        const fracText = isKTrap ? `Only 1/${c.scaleFactor} paved \u2014 ${c.scaleFactor - 1}/${c.scaleFactor} left bare!` : `${unpavedCount} m\xB2 still unpaved!`;
        this.bus.emit("feedback", {
          tone: "error",
          title: isKTrap ? `Scaled by k instead of k\xB2! (${fracText})` : `Not Enough Paving Stones! (${fracText})`,
          detail: `Each 1 cm\xB2 square expands to ${c.scaleFactor} \xD7 ${c.scaleFactor} = ${c.scaleFactor * c.scaleFactor} m\xB2. Multiply ${bpArea} cm\xB2 by ${c.scaleFactor * c.scaleFactor} (or ${this.currentWidth} \xD7 ${this.currentLength}).`
        });
      } else {
        const surplus = this.pavingOrder - targetArea;
        this.bus.emit("feedback", {
          tone: "error",
          title: `Too Many Stones! Surplus of +${surplus} m\xB2`,
          detail: `Check the locked plaza: ${this.currentWidth} m \xD7 ${this.currentLength} m (or ${bpArea} cm\xB2 \xD7 ${c.scaleFactor}\xB2).`
        });
      }
      this.emitState();
    }
    nextCommission() {
      if (this.screen !== "playing") return;
      this.audio?.playRustle();
      if (this.commissionIndex + 1 < COMMISSIONS.length) {
        this.loadCommission(this.commissionIndex + 1, true);
        this.emitState();
      } else {
        this.screen = "gameover";
        this.bus.emit("feedback", null);
        this.bus.emit("portfolioComplete", this.getSnapshot());
        this.emitState();
      }
    }
    // --- Commission Setup ---
    loadCommission(index, clearFeedback) {
      this.commissionIndex = index;
      const c = this.currentCommission;
      this.phase = "length";
      this.currentWidth = c.startWidth;
      this.currentLength = c.startLength;
      this.pavingOrder = c.bpWidth * c.bpLength * c.scaleFactor;
      this.lastDeliveredOrder = null;
      this.showUnitSquareHint = false;
      this.mistakes = 0;
      this.commissionStartTime = this.elapsedSeconds;
      this.paradeTimer = 0;
      this.clearWorkersAndTiles();
      if (clearFeedback) {
        this.bus.emit("feedback", {
          tone: "info",
          title: `Commission #${c.id}: ${c.name}`,
          detail: `Scale 1 cm = ${c.scaleFactor} m \u2014 Resize the plaza from ${c.bpWidth}\xD7${c.bpLength} cm to full-scale meters.`
        });
      }
      this.layoutScene();
      this.redrawAll();
      this.moveDividerToPlazaCorner();
    }
    // --- Layout & Responsive Framing ---
    layoutScene() {
      const w = this.scale.width || 1280;
      const h = this.scale.height || 720;
      if (this.bgImage) {
        const tex = this.textures.get("drafting_table").getSourceImage();
        const bgScale = Math.max(w / tex.width, h / tex.height);
        this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);
      }
      const isShort = h < 480;
      const topSafe = isShort ? 62 : 84;
      const bottomSafe = isShort ? 88 : 112;
      const sideMargin = Math.max(18, Math.round(w * 0.032));
      const gap = Math.max(26, Math.round(w * 0.038));
      const availW = Math.max(320, w - sideMargin * 2 - gap);
      const availH = Math.max(180, h - topSafe - bottomSafe);
      const bpW = Math.round(availW * 0.36);
      const realW = availW - bpW;
      this.bpBoard = { x: sideMargin, y: topSafe, w: bpW, h: availH };
      this.realBoard = { x: sideMargin + bpW + gap, y: topSafe, w: realW, h: availH };
      const c = this.currentCommission;
      const headerPad = isShort ? 30 : 40;
      const footerPad = isShort ? 26 : 36;
      const innerPad = isShort ? 26 : 38;
      const bpGridAvailW = Math.max(80, this.bpBoard.w - innerPad * 2);
      const bpGridAvailH = Math.max(80, this.bpBoard.h - headerPad - footerPad - innerPad);
      this.bpCellPx = Math.floor(Math.min(bpGridAvailW / (c.bpWidth + 1.6), bpGridAvailH / (c.bpLength + 1.6), 54));
      this.bpCellPx = Math.max(16, this.bpCellPx);
      const bpRectW = c.bpWidth * this.bpCellPx;
      const bpRectH = c.bpLength * this.bpCellPx;
      this.bpOriginX = Math.round(this.bpBoard.x + (this.bpBoard.w - bpRectW) / 2);
      this.bpOriginY = Math.round(this.bpBoard.y + headerPad + (this.bpBoard.h - headerPad - footerPad - bpRectH) / 2);
      const realGridAvailW = Math.max(120, this.realBoard.w - innerPad * 2);
      const realGridAvailH = Math.max(100, this.realBoard.h - headerPad - footerPad - innerPad);
      this.realCellPx = Math.floor(
        Math.min(realGridAvailW / (c.maxRealW + 1.5), realGridAvailH / (c.maxRealL + 1.5), 34)
      );
      this.realCellPx = Math.max(9, this.realCellPx);
      const realMaxWpx = c.maxRealW * this.realCellPx;
      const realMaxHpx = c.maxRealL * this.realCellPx;
      this.realOriginX = Math.round(this.realBoard.x + (this.realBoard.w - realMaxWpx) / 2);
      this.realOriginY = Math.round(
        this.realBoard.y + headerPad + (this.realBoard.h - headerPad - footerPad - realMaxHpx) / 2
      );
      if (this.dividerSprite) {
        const divScale = isShort ? 0.28 : 0.38;
        this.dividerSprite.setScale(divScale);
      }
    }
    // --- Rendering ---
    clearDynamicObjects() {
      this.propSprites.forEach((s) => s.destroy());
      this.propSprites = [];
      this.labelTexts.forEach((t) => t.destroy());
      this.labelTexts = [];
      this.clearWorkersAndTiles();
    }
    clearWorkersAndTiles() {
      this.tileSprites.forEach((t) => t.destroy());
      this.tileSprites = [];
      this.workers.forEach((w) => w.sprite.destroy());
      this.workers = [];
      this.particles.forEach((p) => p.gfx.destroy());
      this.particles = [];
      this.labelTexts = this.labelTexts.filter((t) => {
        if (t.getData("pavingBadge")) {
          t.destroy();
          return false;
        }
        return true;
      });
    }
    redrawAll() {
      this.propSprites.forEach((s) => s.destroy());
      this.propSprites = [];
      this.labelTexts.forEach((t) => t.destroy());
      this.labelTexts = [];
      this.drawBoardsAndBlueprint();
      this.placeBalsaProps();
      this.redrawPlazaAndOverlay();
      if (this.phase === "area" && this.lastDeliveredOrder !== null) {
        const c = this.currentCommission;
        const targetArea = c.bpWidth * c.bpLength * c.scaleFactor * c.scaleFactor;
        this.renderPartialOrSurplusPaving(this.lastDeliveredOrder, targetArea);
      } else if (this.phase === "parade" || this.phase === "complete") {
        const c = this.currentCommission;
        const targetArea = c.bpWidth * c.bpLength * c.scaleFactor * c.scaleFactor;
        this.renderPartialOrSurplusPaving(targetArea, targetArea);
      }
    }
    addDraftText(x, y, text, opts = {}) {
      const t = this.add.text(x, y, text, {
        fontFamily: opts.font ?? "SpaceMono, monospace",
        fontSize: `${opts.size ?? 13}px`,
        fontStyle: opts.bold ? "bold" : "normal",
        color: opts.color ?? "#2b1e14",
        backgroundColor: opts.bg,
        padding: opts.bg ? { left: 5, right: 5, top: 2, bottom: 2 } : void 0
      }).setOrigin(0.5, 0.5).setDepth(50);
      this.labelTexts.push(t);
      return t;
    }
    drawBoardsAndBlueprint() {
      const g = this.boardGfx;
      g.clear();
      const c = this.currentCommission;
      const isShort = this.scale.height < 480;
      const drawVellumSheet = (r, title, subtitle) => {
        g.fillStyle(2298891, 0.28);
        g.fillRoundedRect(r.x + 5, r.y + 6, r.w, r.h, 8);
        g.fillStyle(16314849, 0.96);
        g.fillRoundedRect(r.x, r.y, r.w, r.h, 8);
        g.lineStyle(2, 9200156, 0.85);
        g.strokeRoundedRect(r.x, r.y, r.w, r.h, 8);
        g.lineStyle(1, 13211451, 0.55);
        g.strokeRoundedRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12, 5);
        const pinOffsets = [
          [r.x + 14, r.y + 14],
          [r.x + r.w - 14, r.y + 14],
          [r.x + 14, r.y + r.h - 14],
          [r.x + r.w - 14, r.y + r.h - 14]
        ];
        for (const [px, py] of pinOffsets) {
          g.fillStyle(9200156, 1);
          g.fillCircle(px, py, 4.5);
          g.fillStyle(15188589, 1);
          g.fillCircle(px - 1, py - 1, 2.5);
        }
        this.addDraftText(r.x + r.w / 2, r.y + (isShort ? 16 : 20), title, {
          size: isShort ? 12 : 14,
          bold: true,
          color: "#3b2618",
          font: "Spectral, Georgia, serif"
        });
        this.addDraftText(r.x + r.w / 2, r.y + r.h - (isShort ? 14 : 18), subtitle, {
          size: isShort ? 10 : 11,
          color: "#6b523d"
        });
      };
      const bpArea = c.bpWidth * c.bpLength;
      drawVellumSheet(
        this.bpBoard,
        "TABLETOP BLUEPRINT (cm)",
        `Blueprint Area: ${c.bpWidth} \xD7 ${c.bpLength} = ${bpArea} cm\xB2`
      );
      drawVellumSheet(
        this.realBoard,
        "FULL-SCALE PLAZA SITE (m)",
        this.phase === "length" ? `Drag brass handles or step W & L  \u2022  1 cm = ${c.scaleFactor} m` : `Locked Plaza: ${this.currentWidth} m \xD7 ${this.currentLength} m  \u2022  Order exact m\xB2`
      );
      const midX = (this.bpBoard.x + this.bpBoard.w + this.realBoard.x) / 2;
      const midY = this.bpBoard.y + this.bpBoard.h / 2;
      g.fillStyle(3876376, 0.94);
      g.fillCircle(midX, midY, isShort ? 20 : 25);
      g.lineStyle(2, 15188589, 1);
      g.strokeCircle(midX, midY, isShort ? 20 : 25);
      this.addDraftText(midX, midY - 6, this.phase === "area" ? "AREA" : "LENGTH", {
        size: 9,
        bold: true,
        color: "#e7c26d"
      });
      this.addDraftText(midX, midY + 7, this.phase === "area" ? `\xD7${c.scaleFactor}\xB2` : `\xD7${c.scaleFactor}`, {
        size: isShort ? 13 : 15,
        bold: true,
        color: "#fff6dc"
      });
      const bpWpx = c.bpWidth * this.bpCellPx;
      const bpHpx = c.bpLength * this.bpCellPx;
      g.fillStyle(15259056, 0.85);
      g.fillRect(this.bpOriginX, this.bpOriginY, bpWpx, bpHpx);
      g.lineStyle(1, 9200156, 0.45);
      for (let i = 0; i <= c.bpWidth; i++) {
        const lx = this.bpOriginX + i * this.bpCellPx;
        g.lineBetween(lx, this.bpOriginY, lx, this.bpOriginY + bpHpx);
      }
      for (let j = 0; j <= c.bpLength; j++) {
        const ly = this.bpOriginY + j * this.bpCellPx;
        g.lineBetween(this.bpOriginX, ly, this.bpOriginX + bpWpx, ly);
      }
      g.lineStyle(2.5, 3876376, 0.92);
      g.strokeRect(this.bpOriginX, this.bpOriginY, bpWpx, bpHpx);
      const dimOffset = 14;
      g.lineStyle(1.5, 5453346, 0.85);
      g.lineBetween(this.bpOriginX, this.bpOriginY - dimOffset, this.bpOriginX + bpWpx, this.bpOriginY - dimOffset);
      g.lineBetween(this.bpOriginX, this.bpOriginY - dimOffset - 4, this.bpOriginX, this.bpOriginY - dimOffset + 4);
      g.lineBetween(
        this.bpOriginX + bpWpx,
        this.bpOriginY - dimOffset - 4,
        this.bpOriginX + bpWpx,
        this.bpOriginY - dimOffset + 4
      );
      this.addDraftText(this.bpOriginX + bpWpx / 2, this.bpOriginY - dimOffset - 10, `${c.bpWidth} cm`, {
        size: 13,
        bold: true,
        color: "#3b2618",
        bg: "#f8f1e1"
      });
      g.lineBetween(this.bpOriginX - dimOffset, this.bpOriginY, this.bpOriginX - dimOffset, this.bpOriginY + bpHpx);
      g.lineBetween(this.bpOriginX - dimOffset - 4, this.bpOriginY, this.bpOriginX - dimOffset + 4, this.bpOriginY);
      g.lineBetween(
        this.bpOriginX - dimOffset - 4,
        this.bpOriginY + bpHpx,
        this.bpOriginX - dimOffset + 4,
        this.bpOriginY + bpHpx
      );
      this.addDraftText(this.bpOriginX - dimOffset - 22, this.bpOriginY + bpHpx / 2, `${c.bpLength} cm`, {
        size: 13,
        bold: true,
        color: "#3b2618",
        bg: "#f8f1e1"
      });
      const realMaxWpx = c.maxRealW * this.realCellPx;
      const realMaxHpx = c.maxRealL * this.realCellPx;
      g.fillStyle(15919055, 0.65);
      g.fillRect(this.realOriginX, this.realOriginY, realMaxWpx, realMaxHpx);
      for (let i = 0; i <= c.maxRealW; i++) {
        const isMajor = i % c.scaleFactor === 0;
        g.lineStyle(isMajor ? 1.2 : 0.6, isMajor ? 9200156 : 11901811, isMajor ? 0.52 : 0.35);
        const lx = this.realOriginX + i * this.realCellPx;
        g.lineBetween(lx, this.realOriginY, lx, this.realOriginY + realMaxHpx);
      }
      for (let j = 0; j <= c.maxRealL; j++) {
        const isMajor = j % c.scaleFactor === 0;
        g.lineStyle(isMajor ? 1.2 : 0.6, isMajor ? 9200156 : 11901811, isMajor ? 0.52 : 0.35);
        const ly = this.realOriginY + j * this.realCellPx;
        g.lineBetween(this.realOriginX, ly, this.realOriginX + realMaxWpx, ly);
      }
      g.lineStyle(1.5, 9200156, 0.65);
      g.strokeRect(this.realOriginX, this.realOriginY, realMaxWpx, realMaxHpx);
    }
    placeBalsaProps() {
      const c = this.currentCommission;
      const bpWpx = c.bpWidth * this.bpCellPx;
      const bpHpx = c.bpLength * this.bpCellPx;
      for (const p of c.props) {
        const scale = p.scale * (this.bpCellPx / 42);
        const margin = Math.max(22, 34 * scale);
        let px = this.bpOriginX + bpWpx / 2;
        let py = this.bpOriginY + bpHpx / 2;
        switch (p.side) {
          case "top":
            px = this.bpOriginX + bpWpx / 2;
            py = this.bpOriginY - margin - 46;
            break;
          case "bottom":
            px = this.bpOriginX + bpWpx / 2;
            py = this.bpOriginY + bpHpx + margin + 16;
            break;
          case "left":
            px = this.bpOriginX - margin - 48;
            py = this.bpOriginY + bpHpx / 2;
            break;
          case "right":
            px = this.bpOriginX + bpWpx + margin + 18;
            py = this.bpOriginY + bpHpx / 2;
            break;
          case "tl":
            px = this.bpOriginX - margin - 18;
            py = this.bpOriginY - margin - 26;
            break;
          case "tr":
            px = this.bpOriginX + bpWpx + margin + 14;
            py = this.bpOriginY - margin - 26;
            break;
          case "bl":
            px = this.bpOriginX - margin - 18;
            py = this.bpOriginY + bpHpx + margin + 12;
            break;
          case "br":
            px = this.bpOriginX + bpWpx + margin + 14;
            py = this.bpOriginY + bpHpx + margin + 12;
            break;
        }
        px = import_phaser.default.Math.Clamp(px, this.bpBoard.x + 34, this.bpBoard.x + this.bpBoard.w - 34);
        py = import_phaser.default.Math.Clamp(py, this.bpBoard.y + 44, this.bpBoard.y + this.bpBoard.h - 36);
        const img = this.add.image(px, py, p.kind).setScale(Math.max(0.12, scale)).setDepth(35);
        if (p.rotation) img.setAngle(p.rotation);
        this.propSprites.push(img);
      }
    }
    redrawPlazaAndOverlay() {
      const g = this.plazaGfx;
      const og = this.overlayGfx;
      g.clear();
      og.clear();
      this.labelTexts = this.labelTexts.filter((t) => {
        if (t.getData("plazaDim")) {
          t.destroy();
          return false;
        }
        return true;
      });
      const c = this.currentCommission;
      const rw = this.currentWidth * this.realCellPx;
      const rh = this.currentLength * this.realCellPx;
      if (this.phase === "length") {
        g.fillStyle(14268800, 0.42);
      } else {
        g.fillStyle(13218186, 0.55);
      }
      g.fillRect(this.realOriginX, this.realOriginY, rw, rh);
      g.lineStyle(0.8, 7031594, 0.35);
      for (let i = 1; i < this.currentWidth; i++) {
        g.lineBetween(
          this.realOriginX + i * this.realCellPx,
          this.realOriginY,
          this.realOriginX + i * this.realCellPx,
          this.realOriginY + rh
        );
      }
      for (let j = 1; j < this.currentLength; j++) {
        g.lineBetween(
          this.realOriginX,
          this.realOriginY + j * this.realCellPx,
          this.realOriginX + rw,
          this.realOriginY + j * this.realCellPx
        );
      }
      const borderColor = this.phase === "length" ? 3876376 : 11829029;
      g.lineStyle(3, borderColor, 1);
      g.strokeRect(this.realOriginX, this.realOriginY, rw, rh);
      const wLabel = this.addDraftText(this.realOriginX + rw / 2, this.realOriginY - 14, `${this.currentWidth} m`, {
        size: 14,
        bold: true,
        color: this.phase === "length" ? "#3b2618" : "#2f5d3e",
        bg: "#f8f1e1"
      });
      wLabel.setData("plazaDim", true);
      const lLabel = this.addDraftText(this.realOriginX - 24, this.realOriginY + rh / 2, `${this.currentLength} m`, {
        size: 14,
        bold: true,
        color: this.phase === "length" ? "#3b2618" : "#2f5d3e",
        bg: "#f8f1e1"
      });
      lLabel.setData("plazaDim", true);
      if (this.phase === "length" && this.screen === "playing") {
        const cx = this.realOriginX + rw;
        const cy = this.realOriginY + rh;
        const rx = this.realOriginX + rw;
        const ry = this.realOriginY + rh / 2;
        const bx = this.realOriginX + rw / 2;
        const by = this.realOriginY + rh;
        const drawHandle = (hx, hy, radius) => {
          og.fillStyle(3876376, 0.35);
          og.fillCircle(hx + 2, hy + 2, radius);
          og.fillStyle(14659666, 1);
          og.fillCircle(hx, hy, radius);
          og.lineStyle(2.5, 3876376, 1);
          og.strokeCircle(hx, hy, radius);
          og.fillStyle(16774354, 1);
          og.fillCircle(hx - 2, hy - 2, radius * 0.32);
        };
        drawHandle(rx, ry, 8);
        drawHandle(bx, by, 8);
        drawHandle(cx, cy, 11);
      }
      if (this.showUnitSquareHint && this.phase === "area") {
        og.lineStyle(3, 13211451, 1);
        og.fillStyle(16046220, 0.35);
        og.fillRect(this.bpOriginX, this.bpOriginY, this.bpCellPx, this.bpCellPx);
        og.strokeRect(this.bpOriginX, this.bpOriginY, this.bpCellPx, this.bpCellPx);
        const bpSqLabel = this.addDraftText(
          this.bpOriginX + this.bpCellPx / 2,
          this.bpOriginY + this.bpCellPx / 2,
          "1 cm\xB2",
          { size: 10, bold: true, color: "#3b2618", bg: "#fff4d2" }
        );
        bpSqLabel.setData("plazaDim", true);
        const blockW = c.scaleFactor * this.realCellPx;
        const blockH = c.scaleFactor * this.realCellPx;
        og.lineStyle(3, 12077618, 1);
        og.strokeRect(this.realOriginX, this.realOriginY, blockW, blockH);
        const realSqLabel = this.addDraftText(
          this.realOriginX + blockW / 2,
          this.realOriginY + blockH / 2,
          `${c.scaleFactor}\xD7${c.scaleFactor} = ${c.scaleFactor * c.scaleFactor} m\xB2`,
          { size: 11, bold: true, color: "#fff6dc", bg: "#8c311d" }
        );
        realSqLabel.setData("plazaDim", true);
      }
    }
    renderPartialOrSurplusPaving(ordered, targetArea) {
      this.tileSprites.forEach((t) => t.destroy());
      this.tileSprites = [];
      this.labelTexts = this.labelTexts.filter((t) => {
        if (t.getData("pavingBadge")) {
          t.destroy();
          return false;
        }
        return true;
      });
      const cols = this.currentWidth;
      const rows = this.currentLength;
      const toPlace = Math.min(ordered, targetArea);
      let placed = 0;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          if (placed >= toPlace) break;
          const tx = this.realOriginX + (col + 0.5) * this.realCellPx;
          const ty = this.realOriginY + (r + 0.5) * this.realCellPx;
          const tile = this.add.image(tx, ty, "paving_tile").setDisplaySize(this.realCellPx - 0.5, this.realCellPx - 0.5).setDepth(25);
          this.tileSprites.push(tile);
          placed++;
        }
      }
      this.redrawPlazaAndOverlay();
      if (ordered < targetArea) {
        const og = this.overlayGfx;
        const unpavedCount = targetArea - ordered;
        og.lineStyle(1.4, 12077618, 0.55);
        for (let idx = ordered; idx < targetArea; idx++) {
          const r = Math.floor(idx / cols);
          const col = idx % cols;
          const x0 = this.realOriginX + col * this.realCellPx;
          const y0 = this.realOriginY + r * this.realCellPx;
          og.lineBetween(x0 + 2, y0 + this.realCellPx - 2, x0 + this.realCellPx - 2, y0 + 2);
        }
        const pctUnpaved = Math.round(unpavedCount / targetArea * 100);
        const badgeY = this.realOriginY + rows * this.realCellPx * 0.68;
        const badgeX = this.realOriginX + cols * this.realCellPx / 2;
        const badge = this.addDraftText(
          badgeX,
          badgeY,
          `UNPAVED: ${unpavedCount} m\xB2 (${pctUnpaved}% BARE)`,
          { size: 13, bold: true, color: "#fff6dc", bg: "#b84a32" }
        );
        badge.setData("pavingBadge", true);
      } else if (ordered > targetArea) {
        const surplus = ordered - targetArea;
        const visualExcess = Math.min(surplus, 24);
        const stackStartX = this.realOriginX + cols * this.realCellPx + 14;
        for (let i = 0; i < visualExcess; i++) {
          const sx = stackStartX + i % 3 * (this.realCellPx * 0.65);
          const sy = this.realOriginY + Math.floor(i / 3) * (this.realCellPx * 0.65) + 10;
          const clampedX = Math.min(sx, this.realBoard.x + this.realBoard.w - 14);
          const tile = this.add.image(clampedX, sy, "paving_tile").setDisplaySize(this.realCellPx * 0.6, this.realCellPx * 0.6).setTint(15246744).setDepth(26);
          this.tileSprites.push(tile);
        }
        const badge = this.addDraftText(
          this.realOriginX + cols * this.realCellPx / 2,
          this.realOriginY + rows * this.realCellPx / 2,
          `SURPLUS: +${surplus} m\xB2 OVER-ORDERED`,
          { size: 13, bold: true, color: "#fff6dc", bg: "#b84a32" }
        );
        badge.setData("pavingBadge", true);
      }
    }
    // --- Paving Parade Celebration ---
    startPavingParade() {
      this.clearWorkersAndTiles();
      this.redrawPlazaAndOverlay();
      const cols = this.currentWidth;
      const rows = this.currentLength;
      for (let r = 0; r < rows; r++) {
        for (let col = 0; col < cols; col++) {
          const tx = this.realOriginX + (col + 0.5) * this.realCellPx;
          const ty = this.realOriginY + (r + 0.5) * this.realCellPx;
          const tile = this.add.image(tx, ty, "paving_tile").setDisplaySize(this.realCellPx - 0.5, this.realCellPx - 0.5).setAlpha(0).setDepth(25);
          this.tileSprites.push(tile);
        }
      }
      const workerScale = Math.max(0.14, Math.min(0.24, this.realCellPx / 120));
      for (let i = 0; i < 3; i++) {
        const sprite = this.add.image(this.realOriginX, this.realOriginY, "architect_worker").setScale(workerScale).setDepth(55);
        this.workers.push({
          sprite,
          progress: i / 3,
          speed: 0.28,
          bobPhase: i * 2.1
        });
      }
    }
    finishParade() {
      for (const tile of this.tileSprites) {
        tile.setAlpha(1);
      }
      const c = this.currentCommission;
      const commissionDuration = Math.max(1, this.elapsedSeconds - this.commissionStartTime);
      const ribbonsEarned = this.mistakes === 0 ? 3 : this.mistakes === 1 ? 2 : 1;
      const speedBonus = Math.max(50, Math.round(250 - commissionDuration * 2.5));
      const accuracyBonus = ribbonsEarned * 150;
      const scoreBonus = speedBonus + accuracyBonus;
      this.score += scoreBonus;
      this.totalRibbons += ribbonsEarned;
      this.phase = "complete";
      this.audio?.playRibbon();
      this.spawnDustBurst(
        this.realOriginX + this.currentWidth * this.realCellPx / 2,
        this.realOriginY + this.currentLength * this.realCellPx / 2,
        28,
        16046220
      );
      const result = {
        commission: c,
        ribbonsEarned,
        scoreBonus,
        mistakes: this.mistakes,
        elapsedSeconds: Math.round(commissionDuration)
      };
      this.bus.emit("commissionComplete", result);
      this.emitState();
    }
    // --- Pointer / Touch Interaction ---
    handlePointerDown(pointer) {
      this.audio?.unlockAndStartBgm();
      if (this.screen !== "playing" || this.phase !== "length") return;
      const rw = this.currentWidth * this.realCellPx;
      const rh = this.currentLength * this.realCellPx;
      const cx = this.realOriginX + rw;
      const cy = this.realOriginY + rh;
      const rx = this.realOriginX + rw;
      const ry = this.realOriginY + rh / 2;
      const bx = this.realOriginX + rw / 2;
      const by = this.realOriginY + rh;
      const hitRadius = 30;
      if (import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, cx, cy) <= hitRadius) {
        this.dragMode = "corner";
      } else if (import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, rx, ry) <= hitRadius) {
        this.dragMode = "right";
      } else if (import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, bx, by) <= hitRadius) {
        this.dragMode = "bottom";
      } else if (pointer.x >= this.realBoard.x && pointer.x <= this.realBoard.x + this.realBoard.w && pointer.y >= this.realBoard.y && pointer.y <= this.realBoard.y + this.realBoard.h) {
        this.dragMode = "corner";
        this.applyDragPosition(pointer.x, pointer.y);
      }
    }
    handlePointerMove(pointer) {
      if (this.screen !== "playing") return;
      if (this.dragMode !== "none" && this.phase === "length") {
        this.applyDragPosition(pointer.x, pointer.y);
      } else if (pointer.x > 0 && pointer.y > 0) {
        this.dividerTargetX = import_phaser.default.Math.Clamp(pointer.x, 40, this.scale.width - 40);
        this.dividerTargetY = import_phaser.default.Math.Clamp(pointer.y, 70, this.scale.height - 70);
      }
    }
    handlePointerUp() {
      this.dragMode = "none";
    }
    applyDragPosition(px, py) {
      const c = this.currentCommission;
      let nextW = this.currentWidth;
      let nextL = this.currentLength;
      if (this.dragMode === "corner" || this.dragMode === "right") {
        nextW = import_phaser.default.Math.Clamp(Math.round((px - this.realOriginX) / this.realCellPx), 1, c.maxRealW);
      }
      if (this.dragMode === "corner" || this.dragMode === "bottom") {
        nextL = import_phaser.default.Math.Clamp(Math.round((py - this.realOriginY) / this.realCellPx), 1, c.maxRealL);
      }
      if (nextW !== this.currentWidth || nextL !== this.currentLength) {
        this.currentWidth = nextW;
        this.currentLength = nextL;
        this.audio?.playClick(0.95 + nextW / c.maxRealW * 0.25);
        this.moveDividerToPlazaCorner();
        this.redrawPlazaAndOverlay();
        this.emitState();
      }
    }
    moveDividerToPlazaCorner() {
      this.dividerTargetX = this.realOriginX + this.currentWidth * this.realCellPx;
      this.dividerTargetY = this.realOriginY + this.currentLength * this.realCellPx;
    }
    // --- Particles ---
    spawnDustBurst(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * 2 * i / count + (Math.random() - 0.5) * 0.4;
        const speed = 35 + Math.random() * 85;
        const r = 2 + Math.random() * 3.5;
        const gfx = this.add.circle(x, y, r, color, 0.9).setDepth(58);
        this.particles.push({
          gfx,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35
        });
      }
    }
    // --- Simulation Loop & Deterministic sim() ---
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.stepSimulation(dt);
    }
    sim(seconds) {
      const step = 1 / 60;
      let remaining = Math.max(0, seconds);
      while (remaining > 1e-4) {
        const dt = Math.min(step, remaining);
        this.stepSimulation(dt);
        remaining -= dt;
      }
    }
    stepSimulation(dt) {
      this.dividerIdleTime += dt;
      if (this.dividerSprite) {
        if (this.screen === "title") {
          const cx = this.bpOriginX + this.currentCommission.bpWidth * this.bpCellPx / 2;
          const cy = this.bpOriginY + this.currentCommission.bpLength * this.bpCellPx / 2;
          this.dividerTargetX = cx + Math.cos(this.dividerIdleTime * 1.1) * 70;
          this.dividerTargetY = cy + Math.sin(this.dividerIdleTime * 0.85) * 40;
        }
        const lerp = 1 - Math.exp(-12 * dt);
        this.dividerSprite.x += (this.dividerTargetX - this.dividerSprite.x) * lerp;
        this.dividerSprite.y += (this.dividerTargetY - this.dividerSprite.y) * lerp;
        this.dividerSprite.setAngle(-18 + Math.sin(this.dividerIdleTime * 2.2) * 3.5);
      }
      if (this.screen === "playing" && (this.phase === "length" || this.phase === "area")) {
        const prevSec = Math.floor(this.elapsedSeconds);
        this.elapsedSeconds += dt;
        if (Math.floor(this.elapsedSeconds) !== prevSec) {
          this.emitState();
        }
      }
      if (this.screen === "playing" && this.phase === "parade") {
        this.paradeTimer += dt;
        const frac = Math.min(1, this.paradeTimer / (this.paradeDuration * 0.78));
        const targetRevealed = Math.floor(frac * this.paradeTotalTiles);
        while (this.paradeTilesRevealed < targetRevealed && this.paradeTilesRevealed < this.tileSprites.length) {
          const tile = this.tileSprites[this.paradeTilesRevealed];
          tile.setAlpha(1);
          if (this.paradeTilesRevealed % Math.max(1, Math.floor(this.paradeTotalTiles / 18)) === 0) {
            this.audio?.playStone(0.9 + frac * 0.3);
            this.spawnDustBurst(tile.x, tile.y, 3, 15188589);
          }
          this.paradeTilesRevealed++;
        }
        const rw = this.currentWidth * this.realCellPx;
        const rh = this.currentLength * this.realCellPx;
        const pad = 16;
        const perimW = rw + pad * 2;
        const perimH = rh + pad * 2;
        const totalPerim = 2 * (perimW + perimH);
        for (const w of this.workers) {
          w.progress = (w.progress + w.speed * dt) % 1;
          w.bobPhase += dt * 11;
          const dist = w.progress * totalPerim;
          let x = this.realOriginX - pad;
          let y = this.realOriginY - pad;
          let angle = 90;
          if (dist < perimW) {
            x = this.realOriginX - pad + dist;
            y = this.realOriginY - pad;
            angle = 90;
          } else if (dist < perimW + perimH) {
            x = this.realOriginX + rw + pad;
            y = this.realOriginY - pad + (dist - perimW);
            angle = 180;
          } else if (dist < perimW * 2 + perimH) {
            x = this.realOriginX + rw + pad - (dist - perimW - perimH);
            y = this.realOriginY + rh + pad;
            angle = 270;
          } else {
            x = this.realOriginX - pad;
            y = this.realOriginY + rh + pad - (dist - perimW * 2 - perimH);
            angle = 0;
          }
          w.sprite.setPosition(x, y + Math.sin(w.bobPhase) * 2.5);
          w.sprite.setAngle(angle + Math.sin(w.bobPhase * 0.5) * 8);
        }
        if (this.paradeTimer >= this.paradeDuration) {
          this.finishParade();
        }
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          p.gfx.destroy();
          this.particles.splice(i, 1);
        } else {
          p.gfx.x += p.vx * dt;
          p.gfx.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
          p.gfx.setAlpha(1 - p.life / p.maxLife);
        }
      }
    }
  };

  // src/uiController.ts
  function formatTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  }
  var UIController = class {
    scene;
    audio;
    // DOM elements
    titleOverlay = document.getElementById("title-overlay");
    btnStart = document.getElementById("btn-start");
    titleHint = document.getElementById("title-control-hint");
    hudTop = document.getElementById("hud-top");
    hudCommissionName = document.getElementById("hud-commission-name");
    hudScaleText = document.getElementById("hud-scale-text");
    hudRibbons = document.getElementById("hud-ribbons");
    hudScore = document.getElementById("hud-score");
    hudTimer = document.getElementById("hud-timer");
    btnMute = document.getElementById("btn-mute");
    muteIcon = document.getElementById("mute-icon");
    feedbackBanner = document.getElementById("feedback-banner");
    feedbackTitle = document.getElementById("feedback-title");
    feedbackDetail = document.getElementById("feedback-detail");
    hudBottom = document.getElementById("hud-bottom");
    phaseLengthPanel = document.getElementById("phase-length-panel");
    phaseAreaPanel = document.getElementById("phase-area-panel");
    phaseParadePanel = document.getElementById("phase-parade-panel");
    lengthInstruction = document.getElementById("length-instruction");
    valWidth = document.getElementById("val-width");
    valLength = document.getElementById("val-length");
    btnWDec = document.getElementById("btn-w-dec");
    btnWInc = document.getElementById("btn-w-inc");
    btnLDec = document.getElementById("btn-l-dec");
    btnLInc = document.getElementById("btn-l-inc");
    btnLockDims = document.getElementById("btn-lock-dims");
    areaInstruction = document.getElementById("area-instruction");
    valArea = document.getElementById("val-area");
    sliderArea = document.getElementById("slider-area");
    btnAreaM10 = document.getElementById("btn-area-m10");
    btnAreaM1 = document.getElementById("btn-area-m1");
    btnAreaP1 = document.getElementById("btn-area-p1");
    btnAreaP10 = document.getElementById("btn-area-p10");
    btnDeliverPaving = document.getElementById("btn-deliver-paving");
    completeModal = document.getElementById("complete-modal");
    completeTitle = document.getElementById("complete-title");
    completeRibbons = document.getElementById("complete-ribbons");
    recapScale = document.getElementById("recap-scale");
    recapLengths = document.getElementById("recap-lengths");
    recapArea = document.getElementById("recap-area");
    recapBonus = document.getElementById("recap-bonus");
    btnNextCommission = document.getElementById("btn-next-commission");
    victoryModal = document.getElementById("victory-modal");
    victoryScore = document.getElementById("victory-score");
    victoryRibbons = document.getElementById("victory-ribbons");
    victoryTime = document.getElementById("victory-time");
    btnRestart = document.getElementById("btn-restart");
    lastState = null;
    sceneReady = false;
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      const isTouch = window.matchMedia?.("(pointer: coarse)").matches;
      if (isTouch) {
        this.titleHint.textContent = "Drag brass handles on the grid or tap steppers \u2022 1 cm \u2192 k m";
      } else {
        this.titleHint.textContent = "Drag brass handles, click steppers, or use Arrow keys + Enter";
      }
      this.bindControls();
      this.bindSceneEvents();
      this.syncMuteIcon();
    }
    bindSceneEvents() {
      this.scene.bus.on("ready", () => {
        this.sceneReady = true;
        this.btnStart.disabled = false;
        this.btnStart.textContent = "Open Drafting Studio";
      });
      this.scene.bus.on("stateChanged", (snap) => {
        this.lastState = snap;
        this.renderState(snap);
      });
      this.scene.bus.on("feedback", (msg) => {
        this.renderFeedback(msg);
      });
      this.scene.bus.on("commissionComplete", (result) => {
        this.showCompleteModal(result);
      });
      this.scene.bus.on("portfolioComplete", (snap) => {
        this.showVictoryModal(snap);
      });
    }
    bindControls() {
      this.btnStart.addEventListener("click", () => {
        if (!this.sceneReady) return;
        this.scene.startGame();
      });
      this.btnMute.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.audio.toggleMute();
        this.syncMuteIcon();
      });
      this.btnWDec.addEventListener("click", () => this.scene.adjustWidth(-1));
      this.btnWInc.addEventListener("click", () => this.scene.adjustWidth(1));
      this.btnLDec.addEventListener("click", () => this.scene.adjustLength(-1));
      this.btnLInc.addEventListener("click", () => this.scene.adjustLength(1));
      this.btnLockDims.addEventListener("click", () => this.scene.lockDimensions());
      this.btnAreaM10.addEventListener("click", () => {
        if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder - 10);
      });
      this.btnAreaM1.addEventListener("click", () => {
        if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder - 1);
      });
      this.btnAreaP1.addEventListener("click", () => {
        if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder + 1);
      });
      this.btnAreaP10.addEventListener("click", () => {
        if (this.lastState) this.scene.setPavingOrder(this.lastState.pavingOrder + 10);
      });
      this.sliderArea.addEventListener("input", () => {
        this.scene.setPavingOrder(Number(this.sliderArea.value));
      });
      this.btnDeliverPaving.addEventListener("click", () => this.scene.deliverPaving());
      this.btnNextCommission.addEventListener("click", () => {
        this.completeModal.classList.add("hidden");
        this.scene.nextCommission();
      });
      this.btnRestart.addEventListener("click", () => {
        this.victoryModal.classList.add("hidden");
        this.scene.restartPortfolio();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "m" || e.key === "M") {
          this.audio.unlockAndStartBgm();
          this.audio.toggleMute();
          this.syncMuteIcon();
          return;
        }
        if (!this.lastState) return;
        if (this.lastState.screen === "title" && this.sceneReady && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.scene.startGame();
          return;
        }
        if (this.lastState.screen === "playing") {
          if (this.lastState.phase === "length") {
            if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
              e.preventDefault();
              this.scene.adjustWidth(1);
            } else if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
              e.preventDefault();
              this.scene.adjustWidth(-1);
            } else if (e.key === "ArrowDown" || e.key === "s" || e.key === "S") {
              e.preventDefault();
              this.scene.adjustLength(1);
            } else if (e.key === "ArrowUp" || e.key === "w" || e.key === "W") {
              e.preventDefault();
              this.scene.adjustLength(-1);
            } else if (e.key === "Enter") {
              e.preventDefault();
              this.scene.lockDimensions();
            }
          } else if (this.lastState.phase === "area") {
            const step = e.shiftKey ? 10 : 1;
            if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "d" || e.key === "w") {
              e.preventDefault();
              this.scene.setPavingOrder(this.lastState.pavingOrder + step);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "a" || e.key === "s") {
              e.preventDefault();
              this.scene.setPavingOrder(this.lastState.pavingOrder - step);
            } else if (e.key === "Enter") {
              e.preventDefault();
              this.scene.deliverPaving();
            }
          } else if (this.lastState.phase === "complete" && e.key === "Enter") {
            e.preventDefault();
            this.completeModal.classList.add("hidden");
            this.scene.nextCommission();
          }
        }
      });
    }
    syncMuteIcon() {
      const muted = this.audio.isMuted();
      this.btnMute.classList.toggle("muted", muted);
      this.muteIcon.textContent = muted ? "\u2715" : "\u266A";
    }
    renderState(s) {
      const isPlaying = s.screen === "playing";
      this.titleOverlay.classList.toggle("hidden", s.screen !== "title");
      this.hudTop.classList.toggle("hidden", !isPlaying);
      this.hudBottom.classList.toggle("hidden", !isPlaying || s.phase === "complete");
      if (!isPlaying) return;
      this.hudCommissionName.textContent = `${s.commissionIndex + 1}/${s.totalCommissions} \u2022 ${s.commissionName}`;
      this.hudScaleText.textContent = `1 cm = ${s.scaleFactor} m`;
      this.hudRibbons.textContent = `${s.ribbons} / ${s.maxRibbons}`;
      this.hudScore.textContent = String(s.score);
      this.hudTimer.textContent = formatTime(s.elapsedSeconds);
      this.phaseLengthPanel.classList.toggle("hidden", s.phase !== "length");
      this.phaseAreaPanel.classList.toggle("hidden", s.phase !== "area");
      this.phaseParadePanel.classList.toggle("hidden", s.phase !== "parade");
      if (s.phase === "length") {
        this.lengthInstruction.textContent = `Scale ${s.bpWidth}\xD7${s.bpLength} cm by k = ${s.scaleFactor}`;
        this.valWidth.textContent = `${s.currentWidth} m`;
        this.valLength.textContent = `${s.currentLength} m`;
      } else if (s.phase === "area") {
        this.areaInstruction.textContent = `Blueprint: ${s.bpArea} cm\xB2 \u2022 Scale 1 cm = ${s.scaleFactor} m`;
        this.valArea.textContent = `${s.pavingOrder} m\xB2`;
        const sliderMax = Math.max(60, Math.ceil(s.targetArea * 1.4 / 10) * 10);
        this.sliderArea.max = String(sliderMax);
        this.sliderArea.value = String(Math.min(s.pavingOrder, sliderMax));
      }
    }
    renderFeedback(msg) {
      if (!msg) {
        this.feedbackBanner.classList.add("hidden");
        return;
      }
      this.feedbackBanner.classList.remove("hidden", "success", "info");
      if (msg.tone === "success") this.feedbackBanner.classList.add("success");
      if (msg.tone === "info") this.feedbackBanner.classList.add("info");
      this.feedbackTitle.textContent = msg.title;
      this.feedbackDetail.textContent = msg.detail;
    }
    showCompleteModal(res) {
      const c = res.commission;
      const bpArea = c.bpWidth * c.bpLength;
      const k = c.scaleFactor;
      const realW = c.bpWidth * k;
      const realL = c.bpLength * k;
      const realArea = realW * realL;
      this.completeTitle.textContent = c.name;
      this.recapScale.textContent = `1 cm = ${k} m (k = ${k})`;
      this.recapLengths.textContent = `${c.bpWidth}\xD7${c.bpLength} cm \u2192 ${realW}\xD7${realL} m`;
      this.recapArea.textContent = `${bpArea} cm\xB2 \xD7 ${k * k} = ${realArea} m\xB2`;
      this.recapBonus.textContent = `+${res.scoreBonus} pts`;
      this.completeRibbons.innerHTML = "";
      for (let i = 0; i < 3; i++) {
        const img = document.createElement("img");
        img.src = "assets/sprites/golden_ribbon.png";
        img.alt = i < res.ribbonsEarned ? "Earned Golden Ribbon" : "Unearned Ribbon";
        img.className = i < res.ribbonsEarned ? "ribbon-img" : "ribbon-img unearned";
        this.completeRibbons.appendChild(img);
      }
      this.btnNextCommission.textContent = c.id < 6 ? `Next: Commission #${c.id + 1}` : "View Studio Portfolio";
      this.feedbackBanner.classList.add("hidden");
      this.completeModal.classList.remove("hidden");
    }
    showVictoryModal(snap) {
      this.victoryScore.textContent = String(snap.score);
      this.victoryRibbons.textContent = `${snap.ribbons} / ${snap.maxRibbons}`;
      this.victoryTime.textContent = formatTime(snap.elapsedSeconds);
      this.victoryModal.classList.remove("hidden");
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
    const audio = new StudioAudio();
    void audio.preload();
    const scene = new DraftingScene();
    scene.attachAudio(audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-root",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#3b2618",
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
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (ev) => {
          ev.preventDefault();
        });
      }
    });
    new UIController(scene, audio);
    const handle = {
      get state() {
        return scene.getSnapshot();
      },
      sim(seconds) {
        scene.sim(seconds);
      },
      pause() {
        game.scene.pause("DraftingScene");
      },
      resume() {
        game.scene.resume("DraftingScene");
      },
      startGame() {
        scene.startGame();
      },
      setDimensions(w, l) {
        scene.setDimensions(w, l);
      },
      lockDimensions() {
        scene.lockDimensions();
      },
      setPavingOrder(area) {
        scene.setPavingOrder(area);
      },
      deliverPaving() {
        scene.deliverPaving();
      },
      nextCommission() {
        scene.nextCommission();
      }
    };
    window.game = handle;
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLXlYMkJCVC9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uLy4uL29wdC9waWxsb3dmb3J0L3dlYi1raXQvYXVkaW8udHMiLCAiLi4vc3JjL2F1ZGlvTWFuYWdlci50cyIsICIuLi9zcmMvc2NlbmVzL0RyYWZ0aW5nU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvY29tbWlzc2lvbnMudHMiLCAiLi4vc3JjL3VpQ29udHJvbGxlci50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuL2F1ZGlvTWFuYWdlcic7XG5pbXBvcnQgeyBEcmFmdGluZ1NjZW5lIH0gZnJvbSAnLi9zY2VuZXMvRHJhZnRpbmdTY2VuZSc7XG5pbXBvcnQgeyBVSUNvbnRyb2xsZXIgfSBmcm9tICcuL3VpQ29udHJvbGxlcic7XG5pbXBvcnQgdHlwZSB7IEdhbWVIYW5kbGUgfSBmcm9tICcuL3R5cGVzJztcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBFbnN1cmUgY3VyYXRlZCBvZmZsaW5lIGZvbnRzIGFyZSBsb2FkZWQgYmVmb3JlIFBoYXNlciByZW5kZXJzIENhbnZhcyB0ZXh0XG4gIGlmIChkb2N1bWVudC5mb250cyAmJiBkb2N1bWVudC5mb250cy5yZWFkeSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIElnbm9yZSBmb250IGxvYWQgZXJyb3JzIGFuZCBwcm9jZWVkIHdpdGggZmFsbGJhY2tcbiAgICB9XG4gIH1cblxuICBjb25zdCBhdWRpbyA9IG5ldyBTdHVkaW9BdWRpbygpO1xuICB2b2lkIGF1ZGlvLnByZWxvYWQoKTtcblxuICBjb25zdCBzY2VuZSA9IG5ldyBEcmFmdGluZ1NjZW5lKCk7XG4gIHNjZW5lLmF0dGFjaEF1ZGlvKGF1ZGlvKTtcblxuICBjb25zdCBnYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdnYW1lLXJvb3QnLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjM2IyNjE4JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICAgICAgZXYucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgbmV3IFVJQ29udHJvbGxlcihzY2VuZSwgYXVkaW8pO1xuXG4gIC8vIEV4cG9zZSB0eXBlZCB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIGRldGVybWluaXN0aWMgdGVzdGluZyAmIGRlYnVnZ2luZ1xuICBjb25zdCBoYW5kbGU6IEdhbWVIYW5kbGUgPSB7XG4gICAgZ2V0IHN0YXRlKCkge1xuICAgICAgcmV0dXJuIHNjZW5lLmdldFNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBzY2VuZS5zaW0oc2Vjb25kcyk7XG4gICAgfSxcbiAgICBwYXVzZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucGF1c2UoJ0RyYWZ0aW5nU2NlbmUnKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIGdhbWUuc2NlbmUucmVzdW1lKCdEcmFmdGluZ1NjZW5lJyk7XG4gICAgfSxcbiAgICBzdGFydEdhbWUoKSB7XG4gICAgICBzY2VuZS5zdGFydEdhbWUoKTtcbiAgICB9LFxuICAgIHNldERpbWVuc2lvbnModzogbnVtYmVyLCBsOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNldERpbWVuc2lvbnModywgbCk7XG4gICAgfSxcbiAgICBsb2NrRGltZW5zaW9ucygpIHtcbiAgICAgIHNjZW5lLmxvY2tEaW1lbnNpb25zKCk7XG4gICAgfSxcbiAgICBzZXRQYXZpbmdPcmRlcihhcmVhOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnNldFBhdmluZ09yZGVyKGFyZWEpO1xuICAgIH0sXG4gICAgZGVsaXZlclBhdmluZygpIHtcbiAgICAgIHNjZW5lLmRlbGl2ZXJQYXZpbmcoKTtcbiAgICB9LFxuICAgIG5leHRDb21taXNzaW9uKCkge1xuICAgICAgc2NlbmUubmV4dENvbW1pc3Npb24oKTtcbiAgICB9LFxuICB9O1xuXG4gIHdpbmRvdy5nYW1lID0gaGFuZGxlO1xufVxuXG52b2lkIGJvb3RzdHJhcCgpO1xuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBQbGF0Zm9ybSBzdG9yYWdlLCBhdXRvLXNhdmUsIGFuZCB0b3VjaC1nYW1lcGFkIGhlbHBlcnMgZm9yXG4gKiBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBXcmFwcyBgd2luZG93LnBpbGxvd2ZvcnQ/LnN0b3JhZ2VgICh3aXRoIGEgc2FmZSBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjayBmb3JcbiAqIGxvY2FsIHBsYXl0ZXN0cyBhbmQgc3RhbmRhbG9uZSBwcmV2aWV3cykgYW5kIGB3aW5kb3cucGlsbG93Zm9ydD8uZ2FtZXBhZGBcbiAqIHNvIGdhbWVzIGRvIG5vdCBuZWVkIHRvIHJlLWltcGxlbWVudCBwZXJzaXN0ZW5jZSBwbHVtYmluZyBvciByZWFkIFNESyBgLmQudHNgXG4gKiBmaWxlcyBvbiBldmVyeSBidWlsZC5cbiAqL1xuXG4vKiogQSB0b3VjaC1nYW1lcGFkIGJ1dHRvbiBzcGVjIG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgdHlwZSBHYW1lcGFkQnV0dG9uID0gdHJ1ZSB8IHN0cmluZyB8IHtsYWJlbDogc3RyaW5nOyBrZXk6IHN0cmluZ307XG5cbi8qKiBUb3VjaC1nYW1lcGFkIGNvbnRyb2wgbGF5b3V0IG1hdGNoaW5nIGBwaWxsb3dmb3J0L2dhbWVwYWQuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEdhbWVwYWRDb250cm9scyB7XG4gIGRwYWQ/OiB0cnVlIHwgJ2Fycm93cycgfCAnd2FzZCc7XG4gIGE/OiBHYW1lcGFkQnV0dG9uO1xuICBiPzogR2FtZXBhZEJ1dHRvbjtcbiAgeD86IEdhbWVwYWRCdXR0b247XG4gIHk/OiBHYW1lcGFkQnV0dG9uO1xuICBsb29rPzogKGR4OiBudW1iZXIsIGR5OiBudW1iZXIpID0+IHZvaWQ7XG4gIHpvb20/OiB0cnVlO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcmVnaXN0ZXJBdXRvU2F2ZSgpLCBtYXRjaGluZyBgcGlsbG93Zm9ydC9zdG9yYWdlLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdXRvU2F2ZU9wdGlvbnMge1xuICAvKiogUGVyaW9kaWMgc2F2ZSBpbnRlcnZhbCBpbiBtcyAoZGVmYXVsdCAxMDAwMCwgbWluIDEwMDA7IDAgZGlzYWJsZXMpLiAqL1xuICBpbnRlcnZhbE1zPzogbnVtYmVyO1xuICAvKiogV2hlbiBzZXQsIHBlcnNpc3RzIHRoZSBjYWxsYmFjaydzIHJldHVybiB2YWx1ZSB1bmRlciB0aGlzIHNpbmdsZSBrZXkuICovXG4gIGtleT86IHN0cmluZztcbn1cblxuLyoqIENhbGxiYWNrIHBhc3NlZCB0byByZWdpc3RlckF1dG9TYXZlKCkuICovXG5leHBvcnQgdHlwZSBBdXRvU2F2ZUNhbGxiYWNrID0gKFxuICByZWFzb246IHN0cmluZyxcbikgPT5cbiAgfCBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPlxuICB8IHVua25vd25cbiAgfCB2b2lkXG4gIHwgUHJvbWlzZTxSZWNvcmQ8c3RyaW5nLCB1bmtub3duPiB8IHVua25vd24gfCB2b2lkPjtcblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRTdG9yYWdlIHtcbiAgZ2V0PFQgPSB1bmtub3duPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlPzogVCk6IFByb21pc2U8VCB8IG51bGw+O1xuICBzZXQ8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPjtcbiAgZGVsZXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPjtcbiAgb25BdXRvU2F2ZShjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjaywgb3B0aW9ucz86IEF1dG9TYXZlT3B0aW9ucyk6ICgpID0+IHZvaWQ7XG59XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0R2xvYmFsIHtcbiAgc3RvcmFnZT86IFBpbGxvd2ZvcnRTdG9yYWdlO1xuICBnYW1lcGFkPzoge1xuICAgIHNldENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZDtcbiAgfTtcbn1cblxuLyoqXG4gKiBNYXggdGltZSAobXMpIHRvIHdhaXQgZm9yIHRoZSBwYXJlbnQtZnJhbWUgc3RvcmFnZSBicmlkZ2UgYmVmb3JlIGZhbGxpbmcgYmFja1xuICogdG8gYGxvY2FsU3RvcmFnZWAuIFByZXZlbnRzIDE1cyBmcmVlemVzIHdoZW4gYSBnYW1lIGlzIGVtYmVkZGVkIGluIGFuIGlmcmFtZVxuICogd2l0aG91dCBQaWxsb3dmb3J0J3Mgc3RvcmFnZSBob3N0IChlLmcuIFppcGxpbmUgU3hTIG9yIENyb3dkUGl4KS5cbiAqL1xuY29uc3QgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMgPSAyMDAwO1xuXG4vKiogU3RvcmFnZSBpbnN0YW5jZXMgdGhhdCB0aW1lZCBvdXQgd2l0aCBubyBob3N0IHJlc3BvbmRlciAoY2lyY3VpdCBicmVha2VyKS4gKi9cbmNvbnN0IHRpbWVkT3V0U3RvcmFnZXMgPSBuZXcgV2Vha1NldDxQaWxsb3dmb3J0U3RvcmFnZT4oKTtcblxuZnVuY3Rpb24gZ2V0UGlsbG93Zm9ydCgpOiBQaWxsb3dmb3J0R2xvYmFsIHwgdW5kZWZpbmVkIHtcbiAgcmV0dXJuIChnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH0pLnBpbGxvd2ZvcnQ7XG59XG5cbmZ1bmN0aW9uIGNhbGxIb3N0U3RvcmFnZTxUPihcbiAgc3RvcmFnZTogUGlsbG93Zm9ydFN0b3JhZ2UsXG4gIGZuOiAoKSA9PiBQcm9taXNlPFQ+LFxuKTogUHJvbWlzZTxUPiB7XG4gIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBQcm9taXNlLnJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gIH1cbiAgcmV0dXJuIG5ldyBQcm9taXNlPFQ+KChyZXNvbHZlLCByZWplY3QpID0+IHtcbiAgICBsZXQgc2V0dGxlZCA9IGZhbHNlO1xuICAgIGNvbnN0IHRpbWVyID0gc2V0VGltZW91dCgoKSA9PiB7XG4gICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICB0aW1lZE91dFN0b3JhZ2VzLmFkZChzdG9yYWdlKTtcbiAgICAgIGNvbnNvbGUud2FybihcbiAgICAgICAgJ1t3ZWIta2l0XSBob3N0IHN0b3JhZ2UgdGltZWQgb3V0OyBmYWxsaW5nIGJhY2sgdG8gbG9jYWxTdG9yYWdlIGZvciB0aGlzIHNlc3Npb24uJyxcbiAgICAgICk7XG4gICAgICByZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICAgIH0sIEhPU1RfU1RPUkFHRV9USU1FT1VUX01TKTtcblxuICAgIFByb21pc2UucmVzb2x2ZSgpXG4gICAgICAudGhlbihmbilcbiAgICAgIC50aGVuKFxuICAgICAgICAodmFsdWUpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZXNvbHZlKHZhbHVlKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICAgIChlcnIpID0+IHtcbiAgICAgICAgICBjbGVhclRpbWVvdXQodGltZXIpO1xuICAgICAgICAgIGlmICghc2V0dGxlZCkge1xuICAgICAgICAgICAgc2V0dGxlZCA9IHRydWU7XG4gICAgICAgICAgICByZWplY3QoZXJyKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0sXG4gICAgICApO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVhZExvY2FsU3RvcmFnZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogVCB7XG4gIHRyeSB7XG4gICAgY29uc3QgcmF3ID0gZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LmdldEl0ZW0oa2V5KTtcbiAgICBpZiAocmF3ID09PSBudWxsIHx8IHJhdyA9PT0gdW5kZWZpbmVkKSByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICAgIHJldHVybiBKU09OLnBhcnNlKHJhdykgYXMgVDtcbiAgfSBjYXRjaCB7XG4gICAgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgfVxufVxuXG5mdW5jdGlvbiB3cml0ZUxvY2FsU3RvcmFnZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICBpZiAodmFsdWUgPT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgY29uc3Qgc2VyaWFsaXplZCA9IEpTT04uc3RyaW5naWZ5KHZhbHVlKTtcbiAgICBpZiAoc2VyaWFsaXplZCAhPT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uc2V0SXRlbShrZXksIHNlcmlhbGl6ZWQpO1xuICAgIH1cbiAgfSBjYXRjaCB7XG4gICAgLy8gT3BhcXVlIGJsb2I6IGlmcmFtZXMgYW5kIHF1b3RhIGVycm9ycyB0aHJvdzsgaWdub3JlIHNhZmVseS5cbiAgfVxufVxuXG4vKipcbiAqIFJlYWRzIHBlcnNpc3RlZCBKU09OIGZvciBga2V5YCwgZmFsbGluZyBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgIGFuZCB0aGVuXG4gKiBgZGVmYXVsdFZhbHVlYCB3aGVuIG1pc3Npbmcgb3IgdW5yZWFkYWJsZS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRTdGF0ZTxUPihrZXk6IHN0cmluZywgZGVmYXVsdFZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5nZXQpIHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdmFsdWUgPSBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT5cbiAgICAgICAgc3RvcmFnZS5nZXQ8VD4oa2V5LCBkZWZhdWx0VmFsdWUpLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB2YWx1ZSA9PT0gbnVsbCB8fCB2YWx1ZSA9PT0gdW5kZWZpbmVkID8gZGVmYXVsdFZhbHVlIDogdmFsdWU7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICByZXR1cm4gcmVhZExvY2FsU3RvcmFnZShrZXksIGRlZmF1bHRWYWx1ZSk7XG59XG5cbi8qKlxuICogUGVyc2lzdHMgSlNPTi1zZXJpYWxpemFibGUgYHZhbHVlYCB1bmRlciBga2V5YCB2aWEgcGxhdGZvcm0gc3RvcmFnZSwgZmFsbGluZ1xuICogYmFjayB0byBgbG9jYWxTdG9yYWdlYC4gTmV2ZXIgdGhyb3dzIG9uIHN0b3JhZ2UgdW5hdmFpbGFiaWxpdHkuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBzYXZlU3RhdGU8VD4oa2V5OiBzdHJpbmcsIHZhbHVlOiBUKTogUHJvbWlzZTxUPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5zZXQpIHtcbiAgICB0cnkge1xuICAgICAgcmV0dXJuIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLnNldChrZXksIHZhbHVlKSk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB3cml0ZUxvY2FsU3RvcmFnZShrZXksIHZhbHVlKTtcbiAgcmV0dXJuIHZhbHVlO1xufVxuXG4vKiogRGVsZXRlcyBga2V5YCBmcm9tIHBsYXRmb3JtIHN0b3JhZ2UgKG9yIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrKS4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBkZWxldGVTdGF0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZGVsZXRlKSB7XG4gICAgdHJ5IHtcbiAgICAgIGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PiBzdG9yYWdlLmRlbGV0ZShrZXkpKTtcbiAgICAgIHJldHVybjtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHRyeSB7XG4gICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnJlbW92ZUl0ZW0oa2V5KTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGluIG9wYXF1ZSBpZnJhbWVzLlxuICB9XG59XG5cbmZ1bmN0aW9uIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IHZvaWQge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgd3JpdGVMb2NhbFN0b3JhZ2Uob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGZvciAoY29uc3QgW2ssIHZdIG9mIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pKSB7XG4gICAgICBpZiAodiAhPT0gdW5kZWZpbmVkKSB3cml0ZUxvY2FsU3RvcmFnZShrLCB2KTtcbiAgICB9XG4gIH1cbn1cblxuYXN5bmMgZnVuY3Rpb24gcGVyc2lzdEF1dG9TYXZlUmVzdWx0KFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiBQcm9taXNlPHZvaWQ+IHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIGF3YWl0IHNhdmVTdGF0ZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KVxuICAgICAgICAuZmlsdGVyKChbLCB2XSkgPT4gdiAhPT0gdW5kZWZpbmVkKVxuICAgICAgICAubWFwKChbaywgdl0pID0+IHNhdmVTdGF0ZShrLCB2KSksXG4gICAgKTtcbiAgfVxufVxuXG4vKipcbiAqIFJlZ2lzdGVycyBhbiBhdXRvLXNhdmUgY2FsbGJhY2sgdXNpbmcgYHBpbGxvd2ZvcnQuc3RvcmFnZS5vbkF1dG9TYXZlYCB3aGVuXG4gKiBhdmFpbGFibGUsIG9yIGZhbGxzIGJhY2sgdG8gYHZpc2liaWxpdHljaGFuZ2VgLCBgcGFnZWhpZGVgLCBhbmQgYSBwZXJpb2RpY1xuICogdGltZXIgd3JpdGluZyB0aHJvdWdoIGBzYXZlU3RhdGVgLiBSZXR1cm5zIGB1bnN1YnNjcmliZSgpYC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHJlZ2lzdGVyQXV0b1NhdmUoXG4gIGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMgPSB7fSxcbik6ICgpID0+IHZvaWQge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8ub25BdXRvU2F2ZSAmJiAhdGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gc3RvcmFnZS5vbkF1dG9TYXZlKGFzeW5jIChyZWFzb24pID0+IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICAgICAgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgIH1cbiAgICAgIC8vIE1pcnJvciB0byBsb2NhbFN0b3JhZ2UgKGNhdWdodCBuby1vcCBpbiByZWFsIFBpbGxvd2ZvcnQgZ2FtZSBpZnJhbWVzKVxuICAgICAgLy8gc28gaG9zdGxlc3MgaWZyYW1lcyBzdGlsbCBwZXJzaXN0IGlmIG5vIGVhcmxpZXIgcmVhZCB0aW1lZCBvdXQsIHdoaWxlXG4gICAgICAvLyByZXR1cm5pbmcgYGRhdGFgIHByZXNlcnZlcyBzdG9yYWdlLmpzJ3Mgc2V0QmF0Y2ggKyBmbHVzaEltbWVkaWF0ZS5cbiAgICAgIG1pcnJvckF1dG9TYXZlVG9Mb2NhbFN0b3JhZ2UoZGF0YSwgb3B0aW9ucyk7XG4gICAgICByZXR1cm4gZGF0YTtcbiAgICB9LCBvcHRpb25zKTtcbiAgfVxuXG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBjb25zdCBydW4gPSBhc3luYyAocmVhc29uOiBzdHJpbmcpID0+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICB0cnkge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgfSBjYXRjaCAoZXJyb3IpIHtcbiAgICAgIGNvbnNvbGUuZXJyb3IoJ1t3ZWIta2l0XSBhdXRvLXNhdmU6JywgZXJyb3IpO1xuICAgIH1cbiAgfTtcblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3QgbGlzdGVuZXJPcHRzID0ge3NpZ25hbDogYWJvcnQuc2lnbmFsfTtcbiAgY29uc3QgZG9jID0gKGdsb2JhbFRoaXMgYXMge2RvY3VtZW50PzogRG9jdW1lbnR9KS5kb2N1bWVudDtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgZG9jPy5hZGRFdmVudExpc3RlbmVyKFxuICAgICd2aXNpYmlsaXR5Y2hhbmdlJyxcbiAgICAoKSA9PiB7XG4gICAgICBpZiAoZG9jPy52aXNpYmlsaXR5U3RhdGUgPT09ICdoaWRkZW4nKSB2b2lkIHJ1bigndmlzaWJpbGl0eWNoYW5nZScpO1xuICAgIH0sXG4gICAgbGlzdGVuZXJPcHRzLFxuICApO1xuICB3aW4/LmFkZEV2ZW50TGlzdGVuZXIoJ3BhZ2VoaWRlJywgKCkgPT4gdm9pZCBydW4oJ3BhZ2VoaWRlJyksIGxpc3RlbmVyT3B0cyk7XG5cbiAgY29uc3QgcmF3SW50ZXJ2YWwgPSBvcHRpb25zLmludGVydmFsTXMgPz8gMTAwMDA7XG4gIGxldCB0aW1lcjogUmV0dXJuVHlwZTx0eXBlb2Ygc2V0SW50ZXJ2YWw+IHwgbnVsbCA9IG51bGw7XG4gIGlmIChOdW1iZXIuaXNGaW5pdGUocmF3SW50ZXJ2YWwpICYmIHJhd0ludGVydmFsID4gMCkge1xuICAgIGNvbnN0IGNsYW1wZWRNcyA9IE1hdGgubWF4KDEwMDAsIHJhd0ludGVydmFsKTtcbiAgICB0aW1lciA9IHNldEludGVydmFsKCgpID0+IHZvaWQgcnVuKCdpbnRlcnZhbCcpLCBjbGFtcGVkTXMpO1xuICB9XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgYWJvcnQuYWJvcnQoKTtcbiAgICBpZiAodGltZXIgIT09IG51bGwpIGNsZWFySW50ZXJ2YWwodGltZXIpO1xuICB9O1xufVxuXG4vKipcbiAqIFNob3dzIG9yIHVwZGF0ZXMgdG91Y2ggY29udHJvbHMgb24gcGhvbmVzLCBvciBoaWRlcyB0aGVtIHdoZW4gYG51bGxgLlxuICogU2FmZSBuby1vcCB3aGVuIHRoZSB0b3VjaC1nYW1lcGFkIHNjcmlwdCBpcyBub3QgbG9hZGVkLlxuICovXG5leHBvcnQgZnVuY3Rpb24gc2V0VG91Y2hDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQge1xuICB0cnkge1xuICAgIChcbiAgICAgIGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfVxuICAgICkucGlsbG93Zm9ydD8uZ2FtZXBhZD8uc2V0Q29udHJvbHMoY29udHJvbHMpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaWYgdG91Y2gtZ2FtZXBhZCBob3N0IHNjcmlwdCBpcyB1bmF2YWlsYWJsZS5cbiAgfVxufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuY29uc3QgVFJBQ0tTOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmc+ID0ge1xuICBiZ206ICdhc3NldHMvYXVkaW8vc3R1ZGlvX2JnbS5tcDMnLFxuICBjbGljazogJ2Fzc2V0cy9hdWRpby9kaXZpZGVyX2NsaWNrLndhdicsXG4gIHJ1c3RsZTogJ2Fzc2V0cy9hdWRpby9wYXBlcl9ydXN0bGUud2F2JyxcbiAgd29vZDogJ2Fzc2V0cy9hdWRpby93b29kX3BsYWNlLndhdicsXG4gIHN0b25lOiAnYXNzZXRzL2F1ZGlvL3N0b25lX3NuYXAud2F2JyxcbiAgZXJyb3I6ICdhc3NldHMvYXVkaW8vZXJyb3Jfc2NyYXRjaC53YXYnLFxuICByaWJib246ICdhc3NldHMvYXVkaW8vcmliYm9uX2NoaW1lLndhdicsXG4gIGZhbmZhcmU6ICdhc3NldHMvYXVkaW8vcGFyYWRlX2ZhbmZhcmUud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBTdHVkaW9BdWRpbyB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYmx1ZXByaW50X3NjYWxlX3N0dWRpb19tdXRlZCcsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgcHJlbG9hZCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zMiwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUNsaWNrKHJhdGUgPSAxLjApOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NsaWNrJywgeyB2b2x1bWU6IDAuNTUsIHJhdGUsIGppdHRlcjogMC4wNSwgbWluR2FwTXM6IDQwIH0pO1xuICB9XG5cbiAgcGxheVJ1c3RsZSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3J1c3RsZScsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDYsIG1pbkdhcE1zOiA4MCB9KTtcbiAgfVxuXG4gIHBsYXlXb29kKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnd29vZCcsIHsgdm9sdW1lOiAwLjcyLCBqaXR0ZXI6IDAuMDUsIG1pbkdhcE1zOiA2MCB9KTtcbiAgfVxuXG4gIHBsYXlTdG9uZShyYXRlID0gMS4wKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdzdG9uZScsIHsgdm9sdW1lOiAwLjQyLCByYXRlLCBqaXR0ZXI6IDAuMDgsIG1pbkdhcE1zOiAzMiB9KTtcbiAgfVxuXG4gIHBsYXlFcnJvcigpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Vycm9yJywgeyB2b2x1bWU6IDAuNjUsIG1pbkdhcE1zOiAxMjAgfSk7XG4gIH1cblxuICBwbGF5UmliYm9uKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgncmliYm9uJywgeyB2b2x1bWU6IDAuOCwgbWluR2FwTXM6IDEyMCB9KTtcbiAgfVxuXG4gIHBsYXlGYW5mYXJlKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZmFuZmFyZScsIHsgdm9sdW1lOiAwLjc4LCBtaW5HYXBNczogMjUwIH0pO1xuICB9XG5cbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLmF1ZGlvLmlzTXV0ZWQoKTtcbiAgfVxufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQgeyBDT01NSVNTSU9OUyB9IGZyb20gJy4uL2NvbW1pc3Npb25zJztcbmltcG9ydCB0eXBlIHsgU3R1ZGlvQXVkaW8gfSBmcm9tICcuLi9hdWRpb01hbmFnZXInO1xuaW1wb3J0IHR5cGUge1xuICBDb21taXNzaW9uLFxuICBDb21taXNzaW9uUGhhc2UsXG4gIENvbW1pc3Npb25SZXN1bHQsXG4gIEZlZWRiYWNrTWVzc2FnZSxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIFNjcmVlblN0YXRlLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgU2NlbmVFdmVudHMge1xuICByZWFkeTogKCkgPT4gdm9pZDtcbiAgc3RhdGVDaGFuZ2VkOiAoc25hcHNob3Q6IEdhbWVTdGF0ZVNuYXBzaG90KSA9PiB2b2lkO1xuICBmZWVkYmFjazogKG1zZzogRmVlZGJhY2tNZXNzYWdlIHwgbnVsbCkgPT4gdm9pZDtcbiAgY29tbWlzc2lvbkNvbXBsZXRlOiAocmVzdWx0OiBDb21taXNzaW9uUmVzdWx0KSA9PiB2b2lkO1xuICBwb3J0Zm9saW9Db21wbGV0ZTogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIEJvYXJkUmVjdCB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB3OiBudW1iZXI7XG4gIGg6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIFBhcmFkZVdvcmtlciB7XG4gIHNwcml0ZTogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcm9ncmVzczogbnVtYmVyOyAvLyAwLi4xIGFyb3VuZCBwZXJpbWV0ZXJcbiAgc3BlZWQ6IG51bWJlcjtcbiAgYm9iUGhhc2U6IG51bWJlcjtcbn1cblxuaW50ZXJmYWNlIER1c3RQYXJ0aWNsZSB7XG4gIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkFyYztcbiAgdng6IG51bWJlcjtcbiAgdnk6IG51bWJlcjtcbiAgbGlmZTogbnVtYmVyO1xuICBtYXhMaWZlOiBudW1iZXI7XG59XG5cbmV4cG9ydCBjbGFzcyBEcmFmdGluZ1NjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHJlYWRvbmx5IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXI8U2NlbmVFdmVudHM+KCk7XG4gIHByaXZhdGUgYXVkaW8hOiBTdHVkaW9BdWRpbztcblxuICAvLyBHYW1lIHN0YXRlXG4gIHByaXZhdGUgc2NyZWVuOiBTY3JlZW5TdGF0ZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgY29tbWlzc2lvbkluZGV4ID0gMDtcbiAgcHJpdmF0ZSBwaGFzZTogQ29tbWlzc2lvblBoYXNlID0gJ2xlbmd0aCc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIHRvdGFsUmliYm9ucyA9IDA7XG4gIHByaXZhdGUgZWxhcHNlZFNlY29uZHMgPSAwO1xuICBwcml2YXRlIGNvbW1pc3Npb25TdGFydFRpbWUgPSAwO1xuICBwcml2YXRlIG1pc3Rha2VzID0gMDtcblxuICAvLyBDdXJyZW50IGNvbW1pc3Npb24gaW50ZXJhY3RpdmUgdmFsdWVzXG4gIHByaXZhdGUgY3VycmVudFdpZHRoID0gNDtcbiAgcHJpdmF0ZSBjdXJyZW50TGVuZ3RoID0gMztcbiAgcHJpdmF0ZSBwYXZpbmdPcmRlciA9IDEyO1xuICBwcml2YXRlIGxhc3REZWxpdmVyZWRPcmRlcjogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc2hvd1VuaXRTcXVhcmVIaW50ID0gZmFsc2U7XG5cbiAgLy8gTGF5b3V0IGdlb21ldHJ5IChjb21wdXRlZCBpbiBsYXlvdXRTY2VuZSlcbiAgcHJpdmF0ZSBicEJvYXJkOiBCb2FyZFJlY3QgPSB7IHg6IDQwLCB5OiA4MCwgdzogMzIwLCBoOiA0MDAgfTtcbiAgcHJpdmF0ZSByZWFsQm9hcmQ6IEJvYXJkUmVjdCA9IHsgeDogNDIwLCB5OiA4MCwgdzogNzIwLCBoOiA0MDAgfTtcbiAgcHJpdmF0ZSBicENlbGxQeCA9IDQwO1xuICBwcml2YXRlIGJwT3JpZ2luWCA9IDA7XG4gIHByaXZhdGUgYnBPcmlnaW5ZID0gMDtcbiAgcHJpdmF0ZSByZWFsQ2VsbFB4ID0gMjg7XG4gIHByaXZhdGUgcmVhbE9yaWdpblggPSAwO1xuICBwcml2YXRlIHJlYWxPcmlnaW5ZID0gMDtcblxuICAvLyBQZXJzaXN0ZW50IGRpc3BsYXkgb2JqZWN0c1xuICBwcml2YXRlIGJnSW1hZ2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYm9hcmRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgcGxhemFHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBkaXZpZGVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuXG4gIC8vIER5bmFtaWMgbGF5ZXJzXG4gIHByaXZhdGUgcHJvcFNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgdGlsZVNwcml0ZXM6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgbGFiZWxUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIHdvcmtlcnM6IFBhcmFkZVdvcmtlcltdID0gW107XG4gIHByaXZhdGUgcGFydGljbGVzOiBEdXN0UGFydGljbGVbXSA9IFtdO1xuXG4gIC8vIEludGVyYWN0aXZlIGRyYWcgc3RhdGVcbiAgcHJpdmF0ZSBkcmFnTW9kZTogJ25vbmUnIHwgJ2Nvcm5lcicgfCAncmlnaHQnIHwgJ2JvdHRvbScgPSAnbm9uZSc7XG4gIHByaXZhdGUgZGl2aWRlclRhcmdldFggPSAzMjA7XG4gIHByaXZhdGUgZGl2aWRlclRhcmdldFkgPSAyNjA7XG4gIHByaXZhdGUgZGl2aWRlcklkbGVUaW1lID0gMDtcblxuICAvLyBQYXJhZGUgYW5pbWF0aW9uIHN0YXRlXG4gIHByaXZhdGUgcGFyYWRlVGltZXIgPSAwO1xuICBwcml2YXRlIHBhcmFkZUR1cmF0aW9uID0gMi4zNTtcbiAgcHJpdmF0ZSBwYXJhZGVUaWxlc1JldmVhbGVkID0gMDtcbiAgcHJpdmF0ZSBwYXJhZGVUb3RhbFRpbGVzID0gMDtcblxuICBwcml2YXRlIGJvdW5kUmVzaXplITogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnRHJhZnRpbmdTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgYXR0YWNoQXVkaW8oYXVkaW86IFN0dWRpb0F1ZGlvKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RyYWZ0aW5nX3RhYmxlJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9kcmFmdGluZ190YWJsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhbHNhX3BhdmlsaW9uJywgJ2Fzc2V0cy9zcHJpdGVzL2JhbHNhX3BhdmlsaW9uLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYmFsc2FfdG93ZXInLCAnYXNzZXRzL3Nwcml0ZXMvYmFsc2FfdG93ZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdiYWxzYV90cmVlJywgJ2Fzc2V0cy9zcHJpdGVzL2JhbHNhX3RyZWUucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc19kaXZpZGVyJywgJ2Fzc2V0cy9zcHJpdGVzL2JyYXNzX2RpdmlkZXIucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdwYXZpbmdfdGlsZScsICdhc3NldHMvc3ByaXRlcy9wYXZpbmdfdGlsZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dvbGRlbl9yaWJib24nLCAnYXNzZXRzL3Nwcml0ZXMvZ29sZGVuX3JpYmJvbi5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2FyY2hpdGVjdF93b3JrZXInLCAnYXNzZXRzL3Nwcml0ZXMvYXJjaGl0ZWN0X3dvcmtlci5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCBwZXItcnVuIGNvbGxlY3Rpb25zIHNhZmVseSBvbiBzY2VuZSBjcmVhdGUvcmVzdGFydFxuICAgIHRoaXMucHJvcFNwcml0ZXMgPSBbXTtcbiAgICB0aGlzLnRpbGVTcHJpdGVzID0gW107XG4gICAgdGhpcy5sYWJlbFRleHRzID0gW107XG4gICAgdGhpcy53b3JrZXJzID0gW107XG4gICAgdGhpcy5wYXJ0aWNsZXMgPSBbXTtcbiAgICB0aGlzLmRyYWdNb2RlID0gJ25vbmUnO1xuXG4gICAgLy8gQmFja2dyb3VuZCBkcmFmdGluZyB0YWJsZVxuICAgIHRoaXMuYmdJbWFnZSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdkcmFmdGluZ190YWJsZScpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBMYXllciBncmFwaGljc1xuICAgIHRoaXMuYm9hcmRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDEwKTtcbiAgICB0aGlzLnBsYXphR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyMCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCg0NSk7XG5cbiAgICAvLyBCcmFzcyBkaXZpZGVyIHRvb2wgKGFyY2hpdGVjdCdzIHBsYXllciBjdXJzb3IvYXZhdGFyKVxuICAgIHRoaXMuZGl2aWRlclNwcml0ZSA9IHRoaXMuYWRkXG4gICAgICAuaW1hZ2UoMzIwLCAyNjAsICdicmFzc19kaXZpZGVyJylcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjkyKVxuICAgICAgLnNldFNjYWxlKDAuNDIpXG4gICAgICAuc2V0QW5nbGUoLTE4KVxuICAgICAgLnNldERlcHRoKDYwKTtcblxuICAgIC8vIFBvaW50ZXIgaW50ZXJhY3Rpb24gZm9yIGRyYWdnaW5nIHRoZSBmdWxsLXNjYWxlIHBsYXphIGhhbmRsZXNcbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIHRoaXMuaGFuZGxlUG9pbnRlckRvd24sIHRoaXMpO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgdGhpcy5oYW5kbGVQb2ludGVyTW92ZSwgdGhpcyk7XG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgdGhpcy5oYW5kbGVQb2ludGVyVXAsIHRoaXMpO1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cG91dHNpZGUnLCB0aGlzLmhhbmRsZVBvaW50ZXJVcCwgdGhpcyk7XG5cbiAgICB0aGlzLmJvdW5kUmVzaXplID0gKCkgPT4ge1xuICAgICAgdGhpcy5sYXlvdXRTY2VuZSgpO1xuICAgICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMuYm91bmRSZXNpemUpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZFJlc2l6ZSk7XG4gICAgICB0aGlzLmlucHV0Lm9mZigncG9pbnRlcmRvd24nLCB0aGlzLmhhbmRsZVBvaW50ZXJEb3duLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQub2ZmKCdwb2ludGVybW92ZScsIHRoaXMuaGFuZGxlUG9pbnRlck1vdmUsIHRoaXMpO1xuICAgICAgdGhpcy5pbnB1dC5vZmYoJ3BvaW50ZXJ1cCcsIHRoaXMuaGFuZGxlUG9pbnRlclVwLCB0aGlzKTtcbiAgICAgIHRoaXMuaW5wdXQub2ZmKCdwb2ludGVydXBvdXRzaWRlJywgdGhpcy5oYW5kbGVQb2ludGVyVXAsIHRoaXMpO1xuICAgICAgdGhpcy5jbGVhckR5bmFtaWNPYmplY3RzKCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmxvYWRDb21taXNzaW9uKDAsIGZhbHNlKTtcbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcblxuICAgIHRoaXMuYnVzLmVtaXQoJ3JlYWR5Jyk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBnZXQgY3VycmVudENvbW1pc3Npb24oKTogQ29tbWlzc2lvbiB7XG4gICAgcmV0dXJuIENPTU1JU1NJT05TW01hdGgubWluKHRoaXMuY29tbWlzc2lvbkluZGV4LCBDT01NSVNTSU9OUy5sZW5ndGggLSAxKV07XG4gIH1cblxuICBwdWJsaWMgZ2V0U25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIGNvbnN0IGJwQXJlYSA9IGMuYnBXaWR0aCAqIGMuYnBMZW5ndGg7XG4gICAgY29uc3QgdGFyZ2V0VyA9IGMuYnBXaWR0aCAqIGMuc2NhbGVGYWN0b3I7XG4gICAgY29uc3QgdGFyZ2V0TCA9IGMuYnBMZW5ndGggKiBjLnNjYWxlRmFjdG9yO1xuICAgIGNvbnN0IHRhcmdldEFyZWEgPSB0YXJnZXRXICogdGFyZ2V0TDtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIHNjb3JlOiB0aGlzLnNjb3JlLFxuICAgICAgbGl2ZXM6IDMsXG4gICAgICByaWJib25zOiB0aGlzLnRvdGFsUmliYm9ucyxcbiAgICAgIG1heFJpYmJvbnM6IENPTU1JU1NJT05TLmxlbmd0aCAqIDMsXG4gICAgICBjb21taXNzaW9uSW5kZXg6IHRoaXMuY29tbWlzc2lvbkluZGV4LFxuICAgICAgdG90YWxDb21taXNzaW9uczogQ09NTUlTU0lPTlMubGVuZ3RoLFxuICAgICAgY29tbWlzc2lvbk5hbWU6IGMubmFtZSxcbiAgICAgIHNjYWxlRmFjdG9yOiBjLnNjYWxlRmFjdG9yLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBicFdpZHRoOiBjLmJwV2lkdGgsXG4gICAgICBicExlbmd0aDogYy5icExlbmd0aCxcbiAgICAgIGJwQXJlYSxcbiAgICAgIGN1cnJlbnRXaWR0aDogdGhpcy5jdXJyZW50V2lkdGgsXG4gICAgICBjdXJyZW50TGVuZ3RoOiB0aGlzLmN1cnJlbnRMZW5ndGgsXG4gICAgICB0YXJnZXRXaWR0aDogdGFyZ2V0VyxcbiAgICAgIHRhcmdldExlbmd0aDogdGFyZ2V0TCxcbiAgICAgIHBhdmluZ09yZGVyOiB0aGlzLnBhdmluZ09yZGVyLFxuICAgICAgdGFyZ2V0QXJlYSxcbiAgICAgIGVsYXBzZWRTZWNvbmRzOiBNYXRoLmZsb29yKHRoaXMuZWxhcHNlZFNlY29uZHMpLFxuICAgICAgbWlzdGFrZXM6IHRoaXMubWlzdGFrZXMsXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmRpdmlkZXJTcHJpdGUgPyB0aGlzLmRpdmlkZXJTcHJpdGUueCA6IDApLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuZGl2aWRlclNwcml0ZSA/IHRoaXMuZGl2aWRlclNwcml0ZS55IDogMCksXG4gICAgICB9LFxuICAgIH07XG4gIH1cblxuICBwcml2YXRlIGVtaXRTdGF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLmJ1cy5lbWl0KCdzdGF0ZUNoYW5nZWQnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICB9XG5cbiAgLy8gLS0tIFB1YmxpYyBDb250cm9scyAtLS1cblxuICBwdWJsaWMgc3RhcnRHYW1lKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5UnVzdGxlKCk7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy50b3RhbFJpYmJvbnMgPSAwO1xuICAgIHRoaXMuZWxhcHNlZFNlY29uZHMgPSAwO1xuICAgIHRoaXMubG9hZENvbW1pc3Npb24oMCwgdHJ1ZSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXN0YXJ0UG9ydGZvbGlvKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgdGhpcy5hdWRpbz8ucGxheVJ1c3RsZSgpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMuc2NvcmUgPSAwO1xuICAgIHRoaXMudG90YWxSaWJib25zID0gMDtcbiAgICB0aGlzLmVsYXBzZWRTZWNvbmRzID0gMDtcbiAgICB0aGlzLmxvYWRDb21taXNzaW9uKDAsIHRydWUpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwdWJsaWMgYWRqdXN0V2lkdGgoZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdsZW5ndGgnKSByZXR1cm47XG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENvbW1pc3Npb247XG4gICAgY29uc3QgbmV4dCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuY3VycmVudFdpZHRoICsgZGVsdGEsIDEsIGMubWF4UmVhbFcpO1xuICAgIGlmIChuZXh0ICE9PSB0aGlzLmN1cnJlbnRXaWR0aCkge1xuICAgICAgdGhpcy5jdXJyZW50V2lkdGggPSBuZXh0O1xuICAgICAgdGhpcy5hdWRpbz8ucGxheUNsaWNrKDAuOTUgKyAobmV4dCAvIGMubWF4UmVhbFcpICogMC4yNSk7XG4gICAgICB0aGlzLm1vdmVEaXZpZGVyVG9QbGF6YUNvcm5lcigpO1xuICAgICAgdGhpcy5yZWRyYXdQbGF6YUFuZE92ZXJsYXkoKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGFkanVzdExlbmd0aChkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2xlbmd0aCcpIHJldHVybjtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q29tbWlzc2lvbjtcbiAgICBjb25zdCBuZXh0ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5jdXJyZW50TGVuZ3RoICsgZGVsdGEsIDEsIGMubWF4UmVhbEwpO1xuICAgIGlmIChuZXh0ICE9PSB0aGlzLmN1cnJlbnRMZW5ndGgpIHtcbiAgICAgIHRoaXMuY3VycmVudExlbmd0aCA9IG5leHQ7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5Q2xpY2soMC45NSArIChuZXh0IC8gYy5tYXhSZWFsTCkgKiAwLjI1KTtcbiAgICAgIHRoaXMubW92ZURpdmlkZXJUb1BsYXphQ29ybmVyKCk7XG4gICAgICB0aGlzLnJlZHJhd1BsYXphQW5kT3ZlcmxheSgpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0RGltZW5zaW9ucyh3OiBudW1iZXIsIGw6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdsZW5ndGgnKSByZXR1cm47XG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENvbW1pc3Npb247XG4gICAgdGhpcy5jdXJyZW50V2lkdGggPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKHcpLCAxLCBjLm1heFJlYWxXKTtcbiAgICB0aGlzLmN1cnJlbnRMZW5ndGggPSBQaGFzZXIuTWF0aC5DbGFtcChNYXRoLnJvdW5kKGwpLCAxLCBjLm1heFJlYWxMKTtcbiAgICB0aGlzLm1vdmVEaXZpZGVyVG9QbGF6YUNvcm5lcigpO1xuICAgIHRoaXMucmVkcmF3UGxhemFBbmRPdmVybGF5KCk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBsb2NrRGltZW5zaW9ucygpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnbGVuZ3RoJykgcmV0dXJuO1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIGNvbnN0IHRhcmdldFcgPSBjLmJwV2lkdGggKiBjLnNjYWxlRmFjdG9yO1xuICAgIGNvbnN0IHRhcmdldEwgPSBjLmJwTGVuZ3RoICogYy5zY2FsZUZhY3RvcjtcblxuICAgIGlmICh0aGlzLmN1cnJlbnRXaWR0aCA9PT0gdGFyZ2V0VyAmJiB0aGlzLmN1cnJlbnRMZW5ndGggPT09IHRhcmdldEwpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnYXJlYSc7XG4gICAgICAvLyBTdGFydCBwYXZpbmcgb3JkZXIgYXQgYmx1ZXByaW50QXJlYSAqIGsgKHN1YnRsZSBwZWRhZ29naWNhbCBzdGFydGluZyBwb2ludCwgb3Igc2xpZ2h0bHkgb2Zmc2V0KVxuICAgICAgLy8gQmV0dGVyOiBzdGFydCBhdCBibHVlcHJpbnRBcmVhICogayAvIDIgb3IgYSBjbGVhbiBzbWFsbCBtdWx0aXBsZSBzbyBwbGF5ZXIgYWN0aXZlbHkgY2FsY3VsYXRlcyFcbiAgICAgIGNvbnN0IGJwQXJlYSA9IGMuYnBXaWR0aCAqIGMuYnBMZW5ndGg7XG4gICAgICB0aGlzLnBhdmluZ09yZGVyID0gYnBBcmVhICogYy5zY2FsZUZhY3RvcjsgLy8gRGVsaWJlcmF0ZWx5IHN0YXJ0cyBhdCB0aGUgY2xhc3NpYyBrLXRyYXAgdmFsdWUgc28gcGxheWVyIG11c3QgdGhpbmshXG4gICAgICB0aGlzLmxhc3REZWxpdmVyZWRPcmRlciA9IG51bGw7XG4gICAgICB0aGlzLnNob3dVbml0U3F1YXJlSGludCA9IGZhbHNlO1xuICAgICAgdGhpcy5hdWRpbz8ucGxheVdvb2QoKTtcbiAgICAgIHRoaXMuc3Bhd25EdXN0QnVyc3QoXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblggKyAodGFyZ2V0VyAqIHRoaXMucmVhbENlbGxQeCkgLyAyLFxuICAgICAgICB0aGlzLnJlYWxPcmlnaW5ZICsgKHRhcmdldEwgKiB0aGlzLnJlYWxDZWxsUHgpIC8gMixcbiAgICAgICAgMTQsXG4gICAgICAgIDB4ZTdjMjZkXG4gICAgICApO1xuICAgICAgdGhpcy5idXMuZW1pdCgnZmVlZGJhY2snLCB7XG4gICAgICAgIHRvbmU6ICdzdWNjZXNzJyxcbiAgICAgICAgdGl0bGU6IGBEaW1lbnNpb25zIExvY2tlZDogJHt0YXJnZXRXfSBtIFx1MDBENyAke3RhcmdldEx9IG0hYCxcbiAgICAgICAgZGV0YWlsOiBgQmx1ZXByaW50IGFyZWEgaXMgJHticEFyZWF9IGNtXHUwMEIyLiBPcmRlciB0aGUgZXhhY3QgZnVsbC1zY2FsZSBwYXZpbmcgYXJlYSBpbiBtXHUwMEIyIWAsXG4gICAgICB9KTtcbiAgICAgIHRoaXMucmVkcmF3QWxsKCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm1pc3Rha2VzICs9IDE7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5RXJyb3IoKTtcbiAgICAgIGNvbnN0IHBhcnRzOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgaWYgKHRoaXMuY3VycmVudFdpZHRoICE9PSB0YXJnZXRXKSB7XG4gICAgICAgIHBhcnRzLnB1c2goYFdpZHRoOiAke2MuYnBXaWR0aH0gY20gXHUwMEQ3ICR7Yy5zY2FsZUZhY3Rvcn0gPSA/IG1gKTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmN1cnJlbnRMZW5ndGggIT09IHRhcmdldEwpIHtcbiAgICAgICAgcGFydHMucHVzaChgTGVuZ3RoOiAke2MuYnBMZW5ndGh9IGNtIFx1MDBENyAke2Muc2NhbGVGYWN0b3J9ID0gPyBtYCk7XG4gICAgICB9XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdmZWVkYmFjaycsIHtcbiAgICAgICAgdG9uZTogJ2Vycm9yJyxcbiAgICAgICAgdGl0bGU6ICdDaGVjayBZb3VyIFNjYWxlIEZhY3RvciEnLFxuICAgICAgICBkZXRhaWw6IGBXaXRoIDEgY20gPSAke2Muc2NhbGVGYWN0b3J9IG0sIG11bHRpcGx5IGVhY2ggYmx1ZXByaW50IHNpZGUgYnkgJHtjLnNjYWxlRmFjdG9yfS4gKCR7cGFydHMuam9pbignIFx1MjAyMiAnKX0pYCxcbiAgICAgIH0pO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc2V0UGF2aW5nT3JkZXIoYXJlYTogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2FyZWEnKSByZXR1cm47XG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENvbW1pc3Npb247XG4gICAgY29uc3QgbWF4T3JkZXIgPSBNYXRoLm1heCg1MDAsIGMuYnBXaWR0aCAqIGMuYnBMZW5ndGggKiBjLnNjYWxlRmFjdG9yICogYy5zY2FsZUZhY3RvciArIDgwKTtcbiAgICBjb25zdCBuZXh0ID0gUGhhc2VyLk1hdGguQ2xhbXAoTWF0aC5yb3VuZChhcmVhKSwgMSwgbWF4T3JkZXIpO1xuICAgIGlmIChuZXh0ICE9PSB0aGlzLnBhdmluZ09yZGVyKSB7XG4gICAgICB0aGlzLnBhdmluZ09yZGVyID0gbmV4dDtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygxLjA1KTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgcHVibGljIGRlbGl2ZXJQYXZpbmcoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ2FyZWEnKSByZXR1cm47XG4gICAgY29uc3QgYyA9IHRoaXMuY3VycmVudENvbW1pc3Npb247XG4gICAgY29uc3QgYnBBcmVhID0gYy5icFdpZHRoICogYy5icExlbmd0aDtcbiAgICBjb25zdCB0YXJnZXRBcmVhID0gYnBBcmVhICogYy5zY2FsZUZhY3RvciAqIGMuc2NhbGVGYWN0b3I7XG4gICAgY29uc3Qga1RyYXBBcmVhID0gYnBBcmVhICogYy5zY2FsZUZhY3RvcjtcblxuICAgIHRoaXMubGFzdERlbGl2ZXJlZE9yZGVyID0gdGhpcy5wYXZpbmdPcmRlcjtcblxuICAgIGlmICh0aGlzLnBhdmluZ09yZGVyID09PSB0YXJnZXRBcmVhKSB7XG4gICAgICAvLyBFeGFjdCBtYXRjaCEgTGF1bmNoIFBhdmluZyBQYXJhZGUhXG4gICAgICB0aGlzLnBoYXNlID0gJ3BhcmFkZSc7XG4gICAgICB0aGlzLnNob3dVbml0U3F1YXJlSGludCA9IGZhbHNlO1xuICAgICAgdGhpcy5wYXJhZGVUaW1lciA9IDA7XG4gICAgICB0aGlzLnBhcmFkZVRpbGVzUmV2ZWFsZWQgPSAwO1xuICAgICAgdGhpcy5wYXJhZGVUb3RhbFRpbGVzID0gdGFyZ2V0QXJlYTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ2ZlZWRiYWNrJywge1xuICAgICAgICB0b25lOiAnc3VjY2VzcycsXG4gICAgICAgIHRpdGxlOiBgRXhhY3QgTWF0Y2ghICR7dGFyZ2V0QXJlYX0gbVx1MDBCMiA9ICR7YnBBcmVhfSBjbVx1MDBCMiBcdTAwRDcgJHtjLnNjYWxlRmFjdG9yfVx1MDBCMmAsXG4gICAgICAgIGRldGFpbDogJ0FsbCBwYXZpbmcgc3RvbmVzIGZpdCBmbHVzaCB0byB0aGUgY3VyYiEgTGF1bmNoaW5nIHRoZSBQYXZpbmcgUGFyYWRlIScsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlGYW5mYXJlKCk7XG4gICAgICB0aGlzLnN0YXJ0UGF2aW5nUGFyYWRlKCk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFdyb25nIG9yZGVyIFx1MjAxNCBzaG93IHZpdmlkIHZpc3VhbCBjb25zZXF1ZW5jZSFcbiAgICB0aGlzLm1pc3Rha2VzICs9IDE7XG4gICAgdGhpcy5zaG93VW5pdFNxdWFyZUhpbnQgPSB0cnVlO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlFcnJvcigpO1xuICAgIHRoaXMucmVuZGVyUGFydGlhbE9yU3VycGx1c1BhdmluZyh0aGlzLnBhdmluZ09yZGVyLCB0YXJnZXRBcmVhKTtcblxuICAgIGlmICh0aGlzLnBhdmluZ09yZGVyIDwgdGFyZ2V0QXJlYSkge1xuICAgICAgY29uc3QgdW5wYXZlZENvdW50ID0gdGFyZ2V0QXJlYSAtIHRoaXMucGF2aW5nT3JkZXI7XG4gICAgICBjb25zdCBpc0tUcmFwID0gdGhpcy5wYXZpbmdPcmRlciA9PT0ga1RyYXBBcmVhO1xuICAgICAgY29uc3QgZnJhY1RleHQgPSBpc0tUcmFwXG4gICAgICAgID8gYE9ubHkgMS8ke2Muc2NhbGVGYWN0b3J9IHBhdmVkIFx1MjAxNCAke2Muc2NhbGVGYWN0b3IgLSAxfS8ke2Muc2NhbGVGYWN0b3J9IGxlZnQgYmFyZSFgXG4gICAgICAgIDogYCR7dW5wYXZlZENvdW50fSBtXHUwMEIyIHN0aWxsIHVucGF2ZWQhYDtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ2ZlZWRiYWNrJywge1xuICAgICAgICB0b25lOiAnZXJyb3InLFxuICAgICAgICB0aXRsZTogaXNLVHJhcFxuICAgICAgICAgID8gYFNjYWxlZCBieSBrIGluc3RlYWQgb2Yga1x1MDBCMiEgKCR7ZnJhY1RleHR9KWBcbiAgICAgICAgICA6IGBOb3QgRW5vdWdoIFBhdmluZyBTdG9uZXMhICgke2ZyYWNUZXh0fSlgLFxuICAgICAgICBkZXRhaWw6IGBFYWNoIDEgY21cdTAwQjIgc3F1YXJlIGV4cGFuZHMgdG8gJHtjLnNjYWxlRmFjdG9yfSBcdTAwRDcgJHtjLnNjYWxlRmFjdG9yfSA9ICR7Yy5zY2FsZUZhY3RvciAqIGMuc2NhbGVGYWN0b3J9IG1cdTAwQjIuIE11bHRpcGx5ICR7YnBBcmVhfSBjbVx1MDBCMiBieSAke2Muc2NhbGVGYWN0b3IgKiBjLnNjYWxlRmFjdG9yfSAob3IgJHt0aGlzLmN1cnJlbnRXaWR0aH0gXHUwMEQ3ICR7dGhpcy5jdXJyZW50TGVuZ3RofSkuYCxcbiAgICAgIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBzdXJwbHVzID0gdGhpcy5wYXZpbmdPcmRlciAtIHRhcmdldEFyZWE7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdmZWVkYmFjaycsIHtcbiAgICAgICAgdG9uZTogJ2Vycm9yJyxcbiAgICAgICAgdGl0bGU6IGBUb28gTWFueSBTdG9uZXMhIFN1cnBsdXMgb2YgKyR7c3VycGx1c30gbVx1MDBCMmAsXG4gICAgICAgIGRldGFpbDogYENoZWNrIHRoZSBsb2NrZWQgcGxhemE6ICR7dGhpcy5jdXJyZW50V2lkdGh9IG0gXHUwMEQ3ICR7dGhpcy5jdXJyZW50TGVuZ3RofSBtIChvciAke2JwQXJlYX0gY21cdTAwQjIgXHUwMEQ3ICR7Yy5zY2FsZUZhY3Rvcn1cdTAwQjIpLmAsXG4gICAgICB9KTtcbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0Q29tbWlzc2lvbigpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlSdXN0bGUoKTtcbiAgICBpZiAodGhpcy5jb21taXNzaW9uSW5kZXggKyAxIDwgQ09NTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRDb21taXNzaW9uKHRoaXMuY29tbWlzc2lvbkluZGV4ICsgMSwgdHJ1ZSk7XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdmZWVkYmFjaycsIG51bGwpO1xuICAgICAgdGhpcy5idXMuZW1pdCgncG9ydGZvbGlvQ29tcGxldGUnLCB0aGlzLmdldFNuYXBzaG90KCkpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0gQ29tbWlzc2lvbiBTZXR1cCAtLS1cblxuICBwcml2YXRlIGxvYWRDb21taXNzaW9uKGluZGV4OiBudW1iZXIsIGNsZWFyRmVlZGJhY2s6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICB0aGlzLmNvbW1pc3Npb25JbmRleCA9IGluZGV4O1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIHRoaXMucGhhc2UgPSAnbGVuZ3RoJztcbiAgICB0aGlzLmN1cnJlbnRXaWR0aCA9IGMuc3RhcnRXaWR0aDtcbiAgICB0aGlzLmN1cnJlbnRMZW5ndGggPSBjLnN0YXJ0TGVuZ3RoO1xuICAgIHRoaXMucGF2aW5nT3JkZXIgPSBjLmJwV2lkdGggKiBjLmJwTGVuZ3RoICogYy5zY2FsZUZhY3RvcjtcbiAgICB0aGlzLmxhc3REZWxpdmVyZWRPcmRlciA9IG51bGw7XG4gICAgdGhpcy5zaG93VW5pdFNxdWFyZUhpbnQgPSBmYWxzZTtcbiAgICB0aGlzLm1pc3Rha2VzID0gMDtcbiAgICB0aGlzLmNvbW1pc3Npb25TdGFydFRpbWUgPSB0aGlzLmVsYXBzZWRTZWNvbmRzO1xuICAgIHRoaXMucGFyYWRlVGltZXIgPSAwO1xuICAgIHRoaXMuY2xlYXJXb3JrZXJzQW5kVGlsZXMoKTtcblxuICAgIGlmIChjbGVhckZlZWRiYWNrKSB7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdmZWVkYmFjaycsIHtcbiAgICAgICAgdG9uZTogJ2luZm8nLFxuICAgICAgICB0aXRsZTogYENvbW1pc3Npb24gIyR7Yy5pZH06ICR7Yy5uYW1lfWAsXG4gICAgICAgIGRldGFpbDogYFNjYWxlIDEgY20gPSAke2Muc2NhbGVGYWN0b3J9IG0gXHUyMDE0IFJlc2l6ZSB0aGUgcGxhemEgZnJvbSAke2MuYnBXaWR0aH1cdTAwRDcke2MuYnBMZW5ndGh9IGNtIHRvIGZ1bGwtc2NhbGUgbWV0ZXJzLmAsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmxheW91dFNjZW5lKCk7XG4gICAgdGhpcy5yZWRyYXdBbGwoKTtcbiAgICB0aGlzLm1vdmVEaXZpZGVyVG9QbGF6YUNvcm5lcigpO1xuICB9XG5cbiAgLy8gLS0tIExheW91dCAmIFJlc3BvbnNpdmUgRnJhbWluZyAtLS1cblxuICBwcml2YXRlIGxheW91dFNjZW5lKCk6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoIHx8IDEyODA7XG4gICAgY29uc3QgaCA9IHRoaXMuc2NhbGUuaGVpZ2h0IHx8IDcyMDtcblxuICAgIC8vIENvdmVyLXNjYWxlIGRyYWZ0aW5nIHRhYmxlIGJhY2tncm91bmRcbiAgICBpZiAodGhpcy5iZ0ltYWdlKSB7XG4gICAgICBjb25zdCB0ZXggPSB0aGlzLnRleHR1cmVzLmdldCgnZHJhZnRpbmdfdGFibGUnKS5nZXRTb3VyY2VJbWFnZSgpO1xuICAgICAgY29uc3QgYmdTY2FsZSA9IE1hdGgubWF4KHcgLyB0ZXgud2lkdGgsIGggLyB0ZXguaGVpZ2h0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3IC8gMiwgaCAvIDIpLnNldFNjYWxlKGJnU2NhbGUpO1xuICAgIH1cblxuICAgIC8vIFJlc2VydmUgc2FmZSB0b3AgJiBib3R0b20gYmFuZHMgZm9yIEhVRCBwbGF0ZXNcbiAgICBjb25zdCBpc1Nob3J0ID0gaCA8IDQ4MDtcbiAgICBjb25zdCB0b3BTYWZlID0gaXNTaG9ydCA/IDYyIDogODQ7XG4gICAgY29uc3QgYm90dG9tU2FmZSA9IGlzU2hvcnQgPyA4OCA6IDExMjtcbiAgICBjb25zdCBzaWRlTWFyZ2luID0gTWF0aC5tYXgoMTgsIE1hdGgucm91bmQodyAqIDAuMDMyKSk7XG4gICAgY29uc3QgZ2FwID0gTWF0aC5tYXgoMjYsIE1hdGgucm91bmQodyAqIDAuMDM4KSk7XG5cbiAgICBjb25zdCBhdmFpbFcgPSBNYXRoLm1heCgzMjAsIHcgLSBzaWRlTWFyZ2luICogMiAtIGdhcCk7XG4gICAgY29uc3QgYXZhaWxIID0gTWF0aC5tYXgoMTgwLCBoIC0gdG9wU2FmZSAtIGJvdHRvbVNhZmUpO1xuXG4gICAgY29uc3QgYnBXID0gTWF0aC5yb3VuZChhdmFpbFcgKiAwLjM2KTtcbiAgICBjb25zdCByZWFsVyA9IGF2YWlsVyAtIGJwVztcblxuICAgIHRoaXMuYnBCb2FyZCA9IHsgeDogc2lkZU1hcmdpbiwgeTogdG9wU2FmZSwgdzogYnBXLCBoOiBhdmFpbEggfTtcbiAgICB0aGlzLnJlYWxCb2FyZCA9IHsgeDogc2lkZU1hcmdpbiArIGJwVyArIGdhcCwgeTogdG9wU2FmZSwgdzogcmVhbFcsIGg6IGF2YWlsSCB9O1xuXG4gICAgLy8gQ29tcHV0ZSBjZWxsIHNpemVzIGZvciBjdXJyZW50IGNvbW1pc3Npb24gc28gZ3JpZHMgKyBzdXJyb3VuZGluZyBiYWxzYSBtb2RlbHMgZml0IGNsZWFubHlcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q29tbWlzc2lvbjtcbiAgICBjb25zdCBoZWFkZXJQYWQgPSBpc1Nob3J0ID8gMzAgOiA0MDtcbiAgICBjb25zdCBmb290ZXJQYWQgPSBpc1Nob3J0ID8gMjYgOiAzNjtcbiAgICBjb25zdCBpbm5lclBhZCA9IGlzU2hvcnQgPyAyNiA6IDM4O1xuXG4gICAgY29uc3QgYnBHcmlkQXZhaWxXID0gTWF0aC5tYXgoODAsIHRoaXMuYnBCb2FyZC53IC0gaW5uZXJQYWQgKiAyKTtcbiAgICBjb25zdCBicEdyaWRBdmFpbEggPSBNYXRoLm1heCg4MCwgdGhpcy5icEJvYXJkLmggLSBoZWFkZXJQYWQgLSBmb290ZXJQYWQgLSBpbm5lclBhZCk7XG4gICAgdGhpcy5icENlbGxQeCA9IE1hdGguZmxvb3IoTWF0aC5taW4oYnBHcmlkQXZhaWxXIC8gKGMuYnBXaWR0aCArIDEuNiksIGJwR3JpZEF2YWlsSCAvIChjLmJwTGVuZ3RoICsgMS42KSwgNTQpKTtcbiAgICB0aGlzLmJwQ2VsbFB4ID0gTWF0aC5tYXgoMTYsIHRoaXMuYnBDZWxsUHgpO1xuXG4gICAgY29uc3QgYnBSZWN0VyA9IGMuYnBXaWR0aCAqIHRoaXMuYnBDZWxsUHg7XG4gICAgY29uc3QgYnBSZWN0SCA9IGMuYnBMZW5ndGggKiB0aGlzLmJwQ2VsbFB4O1xuICAgIHRoaXMuYnBPcmlnaW5YID0gTWF0aC5yb3VuZCh0aGlzLmJwQm9hcmQueCArICh0aGlzLmJwQm9hcmQudyAtIGJwUmVjdFcpIC8gMik7XG4gICAgdGhpcy5icE9yaWdpblkgPSBNYXRoLnJvdW5kKHRoaXMuYnBCb2FyZC55ICsgaGVhZGVyUGFkICsgKHRoaXMuYnBCb2FyZC5oIC0gaGVhZGVyUGFkIC0gZm9vdGVyUGFkIC0gYnBSZWN0SCkgLyAyKTtcblxuICAgIGNvbnN0IHJlYWxHcmlkQXZhaWxXID0gTWF0aC5tYXgoMTIwLCB0aGlzLnJlYWxCb2FyZC53IC0gaW5uZXJQYWQgKiAyKTtcbiAgICBjb25zdCByZWFsR3JpZEF2YWlsSCA9IE1hdGgubWF4KDEwMCwgdGhpcy5yZWFsQm9hcmQuaCAtIGhlYWRlclBhZCAtIGZvb3RlclBhZCAtIGlubmVyUGFkKTtcbiAgICB0aGlzLnJlYWxDZWxsUHggPSBNYXRoLmZsb29yKFxuICAgICAgTWF0aC5taW4ocmVhbEdyaWRBdmFpbFcgLyAoYy5tYXhSZWFsVyArIDEuNSksIHJlYWxHcmlkQXZhaWxIIC8gKGMubWF4UmVhbEwgKyAxLjUpLCAzNClcbiAgICApO1xuICAgIHRoaXMucmVhbENlbGxQeCA9IE1hdGgubWF4KDksIHRoaXMucmVhbENlbGxQeCk7XG5cbiAgICBjb25zdCByZWFsTWF4V3B4ID0gYy5tYXhSZWFsVyAqIHRoaXMucmVhbENlbGxQeDtcbiAgICBjb25zdCByZWFsTWF4SHB4ID0gYy5tYXhSZWFsTCAqIHRoaXMucmVhbENlbGxQeDtcbiAgICB0aGlzLnJlYWxPcmlnaW5YID0gTWF0aC5yb3VuZCh0aGlzLnJlYWxCb2FyZC54ICsgKHRoaXMucmVhbEJvYXJkLncgLSByZWFsTWF4V3B4KSAvIDIpO1xuICAgIHRoaXMucmVhbE9yaWdpblkgPSBNYXRoLnJvdW5kKFxuICAgICAgdGhpcy5yZWFsQm9hcmQueSArIGhlYWRlclBhZCArICh0aGlzLnJlYWxCb2FyZC5oIC0gaGVhZGVyUGFkIC0gZm9vdGVyUGFkIC0gcmVhbE1heEhweCkgLyAyXG4gICAgKTtcblxuICAgIGlmICh0aGlzLmRpdmlkZXJTcHJpdGUpIHtcbiAgICAgIGNvbnN0IGRpdlNjYWxlID0gaXNTaG9ydCA/IDAuMjggOiAwLjM4O1xuICAgICAgdGhpcy5kaXZpZGVyU3ByaXRlLnNldFNjYWxlKGRpdlNjYWxlKTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0gUmVuZGVyaW5nIC0tLVxuXG4gIHByaXZhdGUgY2xlYXJEeW5hbWljT2JqZWN0cygpOiB2b2lkIHtcbiAgICB0aGlzLnByb3BTcHJpdGVzLmZvckVhY2goKHMpID0+IHMuZGVzdHJveSgpKTtcbiAgICB0aGlzLnByb3BTcHJpdGVzID0gW107XG4gICAgdGhpcy5sYWJlbFRleHRzLmZvckVhY2goKHQpID0+IHQuZGVzdHJveSgpKTtcbiAgICB0aGlzLmxhYmVsVGV4dHMgPSBbXTtcbiAgICB0aGlzLmNsZWFyV29ya2Vyc0FuZFRpbGVzKCk7XG4gIH1cblxuICBwcml2YXRlIGNsZWFyV29ya2Vyc0FuZFRpbGVzKCk6IHZvaWQge1xuICAgIHRoaXMudGlsZVNwcml0ZXMuZm9yRWFjaCgodCkgPT4gdC5kZXN0cm95KCkpO1xuICAgIHRoaXMudGlsZVNwcml0ZXMgPSBbXTtcbiAgICB0aGlzLndvcmtlcnMuZm9yRWFjaCgodykgPT4gdy5zcHJpdGUuZGVzdHJveSgpKTtcbiAgICB0aGlzLndvcmtlcnMgPSBbXTtcbiAgICB0aGlzLnBhcnRpY2xlcy5mb3JFYWNoKChwKSA9PiBwLmdmeC5kZXN0cm95KCkpO1xuICAgIHRoaXMucGFydGljbGVzID0gW107XG4gICAgdGhpcy5sYWJlbFRleHRzID0gdGhpcy5sYWJlbFRleHRzLmZpbHRlcigodCkgPT4ge1xuICAgICAgaWYgKHQuZ2V0RGF0YSgncGF2aW5nQmFkZ2UnKSkge1xuICAgICAgICB0LmRlc3Ryb3koKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHJlZHJhd0FsbCgpOiB2b2lkIHtcbiAgICB0aGlzLnByb3BTcHJpdGVzLmZvckVhY2goKHMpID0+IHMuZGVzdHJveSgpKTtcbiAgICB0aGlzLnByb3BTcHJpdGVzID0gW107XG4gICAgdGhpcy5sYWJlbFRleHRzLmZvckVhY2goKHQpID0+IHQuZGVzdHJveSgpKTtcbiAgICB0aGlzLmxhYmVsVGV4dHMgPSBbXTtcblxuICAgIHRoaXMuZHJhd0JvYXJkc0FuZEJsdWVwcmludCgpO1xuICAgIHRoaXMucGxhY2VCYWxzYVByb3BzKCk7XG4gICAgdGhpcy5yZWRyYXdQbGF6YUFuZE92ZXJsYXkoKTtcblxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnYXJlYScgJiYgdGhpcy5sYXN0RGVsaXZlcmVkT3JkZXIgIT09IG51bGwpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgICAgY29uc3QgdGFyZ2V0QXJlYSA9IGMuYnBXaWR0aCAqIGMuYnBMZW5ndGggKiBjLnNjYWxlRmFjdG9yICogYy5zY2FsZUZhY3RvcjtcbiAgICAgIHRoaXMucmVuZGVyUGFydGlhbE9yU3VycGx1c1BhdmluZyh0aGlzLmxhc3REZWxpdmVyZWRPcmRlciwgdGFyZ2V0QXJlYSk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncGFyYWRlJyB8fCB0aGlzLnBoYXNlID09PSAnY29tcGxldGUnKSB7XG4gICAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q29tbWlzc2lvbjtcbiAgICAgIGNvbnN0IHRhcmdldEFyZWEgPSBjLmJwV2lkdGggKiBjLmJwTGVuZ3RoICogYy5zY2FsZUZhY3RvciAqIGMuc2NhbGVGYWN0b3I7XG4gICAgICB0aGlzLnJlbmRlclBhcnRpYWxPclN1cnBsdXNQYXZpbmcodGFyZ2V0QXJlYSwgdGFyZ2V0QXJlYSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBhZGREcmFmdFRleHQoXG4gICAgeDogbnVtYmVyLFxuICAgIHk6IG51bWJlcixcbiAgICB0ZXh0OiBzdHJpbmcsXG4gICAgb3B0czogeyBzaXplPzogbnVtYmVyOyBjb2xvcj86IHN0cmluZzsgZm9udD86IHN0cmluZzsgYm9sZD86IGJvb2xlYW47IGJnPzogc3RyaW5nIH0gPSB7fVxuICApOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dCB7XG4gICAgY29uc3QgdCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCh4LCB5LCB0ZXh0LCB7XG4gICAgICAgIGZvbnRGYW1pbHk6IG9wdHMuZm9udCA/PyAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogYCR7b3B0cy5zaXplID8/IDEzfXB4YCxcbiAgICAgICAgZm9udFN0eWxlOiBvcHRzLmJvbGQgPyAnYm9sZCcgOiAnbm9ybWFsJyxcbiAgICAgICAgY29sb3I6IG9wdHMuY29sb3IgPz8gJyMyYjFlMTQnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IG9wdHMuYmcsXG4gICAgICAgIHBhZGRpbmc6IG9wdHMuYmcgPyB7IGxlZnQ6IDUsIHJpZ2h0OiA1LCB0b3A6IDIsIGJvdHRvbTogMiB9IDogdW5kZWZpbmVkLFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAuc2V0RGVwdGgoNTApO1xuICAgIHRoaXMubGFiZWxUZXh0cy5wdXNoKHQpO1xuICAgIHJldHVybiB0O1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Qm9hcmRzQW5kQmx1ZXByaW50KCk6IHZvaWQge1xuICAgIGNvbnN0IGcgPSB0aGlzLmJvYXJkR2Z4O1xuICAgIGcuY2xlYXIoKTtcbiAgICBjb25zdCBjID0gdGhpcy5jdXJyZW50Q29tbWlzc2lvbjtcbiAgICBjb25zdCBpc1Nob3J0ID0gdGhpcy5zY2FsZS5oZWlnaHQgPCA0ODA7XG5cbiAgICAvLyBEcmF3IGJvdGggY3JlYW0gdmVsbHVtIGRyYWZ0aW5nIHNoZWV0cyB3aXRoIHN1YnRsZSBkcm9wIHNoYWRvdyAmIGJyYXNzIGNvcm5lciBwaW5zXG4gICAgY29uc3QgZHJhd1ZlbGx1bVNoZWV0ID0gKHI6IEJvYXJkUmVjdCwgdGl0bGU6IHN0cmluZywgc3VidGl0bGU6IHN0cmluZykgPT4ge1xuICAgICAgLy8gRHJvcCBzaGFkb3dcbiAgICAgIGcuZmlsbFN0eWxlKDB4MjMxNDBiLCAwLjI4KTtcbiAgICAgIGcuZmlsbFJvdW5kZWRSZWN0KHIueCArIDUsIHIueSArIDYsIHIudywgci5oLCA4KTtcbiAgICAgIC8vIFBhcGVyIHNoZWV0XG4gICAgICBnLmZpbGxTdHlsZSgweGY4ZjFlMSwgMC45Nik7XG4gICAgICBnLmZpbGxSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDgpO1xuICAgICAgLy8gRG91YmxlIGRyYWZ0aW5nIGJvcmRlclxuICAgICAgZy5saW5lU3R5bGUoMiwgMHg4YzYyMWMsIDAuODUpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChyLngsIHIueSwgci53LCByLmgsIDgpO1xuICAgICAgZy5saW5lU3R5bGUoMSwgMHhjOTk3M2IsIDAuNTUpO1xuICAgICAgZy5zdHJva2VSb3VuZGVkUmVjdChyLnggKyA2LCByLnkgKyA2LCByLncgLSAxMiwgci5oIC0gMTIsIDUpO1xuXG4gICAgICAvLyBCcmFzcyBjb3JuZXIgdGh1bWJ0YWNrc1xuICAgICAgY29uc3QgcGluT2Zmc2V0cyA9IFtcbiAgICAgICAgW3IueCArIDE0LCByLnkgKyAxNF0sXG4gICAgICAgIFtyLnggKyByLncgLSAxNCwgci55ICsgMTRdLFxuICAgICAgICBbci54ICsgMTQsIHIueSArIHIuaCAtIDE0XSxcbiAgICAgICAgW3IueCArIHIudyAtIDE0LCByLnkgKyByLmggLSAxNF0sXG4gICAgICBdO1xuICAgICAgZm9yIChjb25zdCBbcHgsIHB5XSBvZiBwaW5PZmZzZXRzKSB7XG4gICAgICAgIGcuZmlsbFN0eWxlKDB4OGM2MjFjLCAxKTtcbiAgICAgICAgZy5maWxsQ2lyY2xlKHB4LCBweSwgNC41KTtcbiAgICAgICAgZy5maWxsU3R5bGUoMHhlN2MyNmQsIDEpO1xuICAgICAgICBnLmZpbGxDaXJjbGUocHggLSAxLCBweSAtIDEsIDIuNSk7XG4gICAgICB9XG5cbiAgICAgIC8vIEhlYWRlciBiYW5kXG4gICAgICB0aGlzLmFkZERyYWZ0VGV4dChyLnggKyByLncgLyAyLCByLnkgKyAoaXNTaG9ydCA/IDE2IDogMjApLCB0aXRsZSwge1xuICAgICAgICBzaXplOiBpc1Nob3J0ID8gMTIgOiAxNCxcbiAgICAgICAgYm9sZDogdHJ1ZSxcbiAgICAgICAgY29sb3I6ICcjM2IyNjE4JyxcbiAgICAgICAgZm9udDogJ1NwZWN0cmFsLCBHZW9yZ2lhLCBzZXJpZicsXG4gICAgICB9KTtcbiAgICAgIHRoaXMuYWRkRHJhZnRUZXh0KHIueCArIHIudyAvIDIsIHIueSArIHIuaCAtIChpc1Nob3J0ID8gMTQgOiAxOCksIHN1YnRpdGxlLCB7XG4gICAgICAgIHNpemU6IGlzU2hvcnQgPyAxMCA6IDExLFxuICAgICAgICBjb2xvcjogJyM2YjUyM2QnLFxuICAgICAgfSk7XG4gICAgfTtcblxuICAgIGNvbnN0IGJwQXJlYSA9IGMuYnBXaWR0aCAqIGMuYnBMZW5ndGg7XG4gICAgZHJhd1ZlbGx1bVNoZWV0KFxuICAgICAgdGhpcy5icEJvYXJkLFxuICAgICAgJ1RBQkxFVE9QIEJMVUVQUklOVCAoY20pJyxcbiAgICAgIGBCbHVlcHJpbnQgQXJlYTogJHtjLmJwV2lkdGh9IFx1MDBENyAke2MuYnBMZW5ndGh9ID0gJHticEFyZWF9IGNtXHUwMEIyYFxuICAgICk7XG4gICAgZHJhd1ZlbGx1bVNoZWV0KFxuICAgICAgdGhpcy5yZWFsQm9hcmQsXG4gICAgICAnRlVMTC1TQ0FMRSBQTEFaQSBTSVRFIChtKScsXG4gICAgICB0aGlzLnBoYXNlID09PSAnbGVuZ3RoJ1xuICAgICAgICA/IGBEcmFnIGJyYXNzIGhhbmRsZXMgb3Igc3RlcCBXICYgTCAgXHUyMDIyICAxIGNtID0gJHtjLnNjYWxlRmFjdG9yfSBtYFxuICAgICAgICA6IGBMb2NrZWQgUGxhemE6ICR7dGhpcy5jdXJyZW50V2lkdGh9IG0gXHUwMEQ3ICR7dGhpcy5jdXJyZW50TGVuZ3RofSBtICBcdTIwMjIgIE9yZGVyIGV4YWN0IG1cdTAwQjJgXG4gICAgKTtcblxuICAgIC8vIENlbnRlciBzY2FsZSBicmlkZ2UgYmFkZ2UgYmV0d2VlbiBib2FyZHNcbiAgICBjb25zdCBtaWRYID0gKHRoaXMuYnBCb2FyZC54ICsgdGhpcy5icEJvYXJkLncgKyB0aGlzLnJlYWxCb2FyZC54KSAvIDI7XG4gICAgY29uc3QgbWlkWSA9IHRoaXMuYnBCb2FyZC55ICsgdGhpcy5icEJvYXJkLmggLyAyO1xuICAgIGcuZmlsbFN0eWxlKDB4M2IyNjE4LCAwLjk0KTtcbiAgICBnLmZpbGxDaXJjbGUobWlkWCwgbWlkWSwgaXNTaG9ydCA/IDIwIDogMjUpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4ZTdjMjZkLCAxKTtcbiAgICBnLnN0cm9rZUNpcmNsZShtaWRYLCBtaWRZLCBpc1Nob3J0ID8gMjAgOiAyNSk7XG4gICAgdGhpcy5hZGREcmFmdFRleHQobWlkWCwgbWlkWSAtIDYsIHRoaXMucGhhc2UgPT09ICdhcmVhJyA/ICdBUkVBJyA6ICdMRU5HVEgnLCB7XG4gICAgICBzaXplOiA5LFxuICAgICAgYm9sZDogdHJ1ZSxcbiAgICAgIGNvbG9yOiAnI2U3YzI2ZCcsXG4gICAgfSk7XG4gICAgdGhpcy5hZGREcmFmdFRleHQobWlkWCwgbWlkWSArIDcsIHRoaXMucGhhc2UgPT09ICdhcmVhJyA/IGBcdTAwRDcke2Muc2NhbGVGYWN0b3J9XHUwMEIyYCA6IGBcdTAwRDcke2Muc2NhbGVGYWN0b3J9YCwge1xuICAgICAgc2l6ZTogaXNTaG9ydCA/IDEzIDogMTUsXG4gICAgICBib2xkOiB0cnVlLFxuICAgICAgY29sb3I6ICcjZmZmNmRjJyxcbiAgICB9KTtcblxuICAgIC8vIERyYXcgQmx1ZXByaW50IDEtY20gY291cnR5YXJkIHJlY3RhbmdsZSAmIGdyaWRcbiAgICBjb25zdCBicFdweCA9IGMuYnBXaWR0aCAqIHRoaXMuYnBDZWxsUHg7XG4gICAgY29uc3QgYnBIcHggPSBjLmJwTGVuZ3RoICogdGhpcy5icENlbGxQeDtcblxuICAgIC8vIFNoYWRlZCBibHVlcHJpbnQgY291cnR5YXJkIGZpbGwgKHdhcm0gc2FuZHN0b25lIHRpbnQpXG4gICAgZy5maWxsU3R5bGUoMHhlOGQ1YjAsIDAuODUpO1xuICAgIGcuZmlsbFJlY3QodGhpcy5icE9yaWdpblgsIHRoaXMuYnBPcmlnaW5ZLCBicFdweCwgYnBIcHgpO1xuXG4gICAgLy8gMSBjbVx1MDBCMiBncmlkIGxpbmVzXG4gICAgZy5saW5lU3R5bGUoMSwgMHg4YzYyMWMsIDAuNDUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDw9IGMuYnBXaWR0aDsgaSsrKSB7XG4gICAgICBjb25zdCBseCA9IHRoaXMuYnBPcmlnaW5YICsgaSAqIHRoaXMuYnBDZWxsUHg7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGx4LCB0aGlzLmJwT3JpZ2luWSwgbHgsIHRoaXMuYnBPcmlnaW5ZICsgYnBIcHgpO1xuICAgIH1cbiAgICBmb3IgKGxldCBqID0gMDsgaiA8PSBjLmJwTGVuZ3RoOyBqKyspIHtcbiAgICAgIGNvbnN0IGx5ID0gdGhpcy5icE9yaWdpblkgKyBqICogdGhpcy5icENlbGxQeDtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5icE9yaWdpblgsIGx5LCB0aGlzLmJwT3JpZ2luWCArIGJwV3B4LCBseSk7XG4gICAgfVxuXG4gICAgLy8gQ3Jpc3AgYmx1ZXByaW50IGJvcmRlclxuICAgIGcubGluZVN0eWxlKDIuNSwgMHgzYjI2MTgsIDAuOTIpO1xuICAgIGcuc3Ryb2tlUmVjdCh0aGlzLmJwT3JpZ2luWCwgdGhpcy5icE9yaWdpblksIGJwV3B4LCBicEhweCk7XG5cbiAgICAvLyBCbHVlcHJpbnQgZGltZW5zaW9uIGNhbGxvdXRzXG4gICAgY29uc3QgZGltT2Zmc2V0ID0gMTQ7XG4gICAgZy5saW5lU3R5bGUoMS41LCAweDUzMzYyMiwgMC44NSk7XG4gICAgLy8gVG9wIHdpZHRoIGxpbmVcbiAgICBnLmxpbmVCZXR3ZWVuKHRoaXMuYnBPcmlnaW5YLCB0aGlzLmJwT3JpZ2luWSAtIGRpbU9mZnNldCwgdGhpcy5icE9yaWdpblggKyBicFdweCwgdGhpcy5icE9yaWdpblkgLSBkaW1PZmZzZXQpO1xuICAgIGcubGluZUJldHdlZW4odGhpcy5icE9yaWdpblgsIHRoaXMuYnBPcmlnaW5ZIC0gZGltT2Zmc2V0IC0gNCwgdGhpcy5icE9yaWdpblgsIHRoaXMuYnBPcmlnaW5ZIC0gZGltT2Zmc2V0ICsgNCk7XG4gICAgZy5saW5lQmV0d2VlbihcbiAgICAgIHRoaXMuYnBPcmlnaW5YICsgYnBXcHgsXG4gICAgICB0aGlzLmJwT3JpZ2luWSAtIGRpbU9mZnNldCAtIDQsXG4gICAgICB0aGlzLmJwT3JpZ2luWCArIGJwV3B4LFxuICAgICAgdGhpcy5icE9yaWdpblkgLSBkaW1PZmZzZXQgKyA0XG4gICAgKTtcbiAgICB0aGlzLmFkZERyYWZ0VGV4dCh0aGlzLmJwT3JpZ2luWCArIGJwV3B4IC8gMiwgdGhpcy5icE9yaWdpblkgLSBkaW1PZmZzZXQgLSAxMCwgYCR7Yy5icFdpZHRofSBjbWAsIHtcbiAgICAgIHNpemU6IDEzLFxuICAgICAgYm9sZDogdHJ1ZSxcbiAgICAgIGNvbG9yOiAnIzNiMjYxOCcsXG4gICAgICBiZzogJyNmOGYxZTEnLFxuICAgIH0pO1xuXG4gICAgLy8gTGVmdCBsZW5ndGggbGluZVxuICAgIGcubGluZUJldHdlZW4odGhpcy5icE9yaWdpblggLSBkaW1PZmZzZXQsIHRoaXMuYnBPcmlnaW5ZLCB0aGlzLmJwT3JpZ2luWCAtIGRpbU9mZnNldCwgdGhpcy5icE9yaWdpblkgKyBicEhweCk7XG4gICAgZy5saW5lQmV0d2Vlbih0aGlzLmJwT3JpZ2luWCAtIGRpbU9mZnNldCAtIDQsIHRoaXMuYnBPcmlnaW5ZLCB0aGlzLmJwT3JpZ2luWCAtIGRpbU9mZnNldCArIDQsIHRoaXMuYnBPcmlnaW5ZKTtcbiAgICBnLmxpbmVCZXR3ZWVuKFxuICAgICAgdGhpcy5icE9yaWdpblggLSBkaW1PZmZzZXQgLSA0LFxuICAgICAgdGhpcy5icE9yaWdpblkgKyBicEhweCxcbiAgICAgIHRoaXMuYnBPcmlnaW5YIC0gZGltT2Zmc2V0ICsgNCxcbiAgICAgIHRoaXMuYnBPcmlnaW5ZICsgYnBIcHhcbiAgICApO1xuICAgIHRoaXMuYWRkRHJhZnRUZXh0KHRoaXMuYnBPcmlnaW5YIC0gZGltT2Zmc2V0IC0gMjIsIHRoaXMuYnBPcmlnaW5ZICsgYnBIcHggLyAyLCBgJHtjLmJwTGVuZ3RofSBjbWAsIHtcbiAgICAgIHNpemU6IDEzLFxuICAgICAgYm9sZDogdHJ1ZSxcbiAgICAgIGNvbG9yOiAnIzNiMjYxOCcsXG4gICAgICBiZzogJyNmOGYxZTEnLFxuICAgIH0pO1xuXG4gICAgLy8gRHJhdyBSZWFsLVNjYWxlIHNpdGUgMS1tIHJlZmVyZW5jZSBncmlkXG4gICAgY29uc3QgcmVhbE1heFdweCA9IGMubWF4UmVhbFcgKiB0aGlzLnJlYWxDZWxsUHg7XG4gICAgY29uc3QgcmVhbE1heEhweCA9IGMubWF4UmVhbEwgKiB0aGlzLnJlYWxDZWxsUHg7XG5cbiAgICBnLmZpbGxTdHlsZSgweGYyZTdjZiwgMC42NSk7XG4gICAgZy5maWxsUmVjdCh0aGlzLnJlYWxPcmlnaW5YLCB0aGlzLnJlYWxPcmlnaW5ZLCByZWFsTWF4V3B4LCByZWFsTWF4SHB4KTtcblxuICAgIC8vIFN1YnRsZSAxLW0gZ3JpZCBsaW5lcyAoYm9sZGVyIGV2ZXJ5IGsgbWV0ZXJzIHNvIHNjYWxlIGZhY3RvciBzdGVwcyBhcmUgdmlzdWFsbHkgbGVnaWJsZSEpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPD0gYy5tYXhSZWFsVzsgaSsrKSB7XG4gICAgICBjb25zdCBpc01ham9yID0gaSAlIGMuc2NhbGVGYWN0b3IgPT09IDA7XG4gICAgICBnLmxpbmVTdHlsZShpc01ham9yID8gMS4yIDogMC42LCBpc01ham9yID8gMHg4YzYyMWMgOiAweGI1OWI3MywgaXNNYWpvciA/IDAuNTIgOiAwLjM1KTtcbiAgICAgIGNvbnN0IGx4ID0gdGhpcy5yZWFsT3JpZ2luWCArIGkgKiB0aGlzLnJlYWxDZWxsUHg7XG4gICAgICBnLmxpbmVCZXR3ZWVuKGx4LCB0aGlzLnJlYWxPcmlnaW5ZLCBseCwgdGhpcy5yZWFsT3JpZ2luWSArIHJlYWxNYXhIcHgpO1xuICAgIH1cbiAgICBmb3IgKGxldCBqID0gMDsgaiA8PSBjLm1heFJlYWxMOyBqKyspIHtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBqICUgYy5zY2FsZUZhY3RvciA9PT0gMDtcbiAgICAgIGcubGluZVN0eWxlKGlzTWFqb3IgPyAxLjIgOiAwLjYsIGlzTWFqb3IgPyAweDhjNjIxYyA6IDB4YjU5YjczLCBpc01ham9yID8gMC41MiA6IDAuMzUpO1xuICAgICAgY29uc3QgbHkgPSB0aGlzLnJlYWxPcmlnaW5ZICsgaiAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgIGcubGluZUJldHdlZW4odGhpcy5yZWFsT3JpZ2luWCwgbHksIHRoaXMucmVhbE9yaWdpblggKyByZWFsTWF4V3B4LCBseSk7XG4gICAgfVxuICAgIGcubGluZVN0eWxlKDEuNSwgMHg4YzYyMWMsIDAuNjUpO1xuICAgIGcuc3Ryb2tlUmVjdCh0aGlzLnJlYWxPcmlnaW5YLCB0aGlzLnJlYWxPcmlnaW5ZLCByZWFsTWF4V3B4LCByZWFsTWF4SHB4KTtcbiAgfVxuXG4gIHByaXZhdGUgcGxhY2VCYWxzYVByb3BzKCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIGNvbnN0IGJwV3B4ID0gYy5icFdpZHRoICogdGhpcy5icENlbGxQeDtcbiAgICBjb25zdCBicEhweCA9IGMuYnBMZW5ndGggKiB0aGlzLmJwQ2VsbFB4O1xuXG4gICAgLy8gUGxhY2UgbWluaWF0dXJlIGJhbHNhIHByb3BzIG5lYXRseSBhcm91bmQgdGhlIGJsdWVwcmludCBwZXJpbWV0ZXIgd2l0aCBjbGVhcmFuY2UgZm9yIGRpbWVuc2lvbiBjYWxsb3V0c1xuICAgIGZvciAoY29uc3QgcCBvZiBjLnByb3BzKSB7XG4gICAgICBjb25zdCBzY2FsZSA9IHAuc2NhbGUgKiAodGhpcy5icENlbGxQeCAvIDQyKTtcbiAgICAgIGNvbnN0IG1hcmdpbiA9IE1hdGgubWF4KDIyLCAzNCAqIHNjYWxlKTtcbiAgICAgIGxldCBweCA9IHRoaXMuYnBPcmlnaW5YICsgYnBXcHggLyAyO1xuICAgICAgbGV0IHB5ID0gdGhpcy5icE9yaWdpblkgKyBicEhweCAvIDI7XG5cbiAgICAgIHN3aXRjaCAocC5zaWRlKSB7XG4gICAgICAgIGNhc2UgJ3RvcCc6XG4gICAgICAgICAgcHggPSB0aGlzLmJwT3JpZ2luWCArIGJwV3B4IC8gMjtcbiAgICAgICAgICBweSA9IHRoaXMuYnBPcmlnaW5ZIC0gbWFyZ2luIC0gNDY7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ2JvdHRvbSc6XG4gICAgICAgICAgcHggPSB0aGlzLmJwT3JpZ2luWCArIGJwV3B4IC8gMjtcbiAgICAgICAgICBweSA9IHRoaXMuYnBPcmlnaW5ZICsgYnBIcHggKyBtYXJnaW4gKyAxNjtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnbGVmdCc6XG4gICAgICAgICAgcHggPSB0aGlzLmJwT3JpZ2luWCAtIG1hcmdpbiAtIDQ4O1xuICAgICAgICAgIHB5ID0gdGhpcy5icE9yaWdpblkgKyBicEhweCAvIDI7XG4gICAgICAgICAgYnJlYWs7XG4gICAgICAgIGNhc2UgJ3JpZ2h0JzpcbiAgICAgICAgICBweCA9IHRoaXMuYnBPcmlnaW5YICsgYnBXcHggKyBtYXJnaW4gKyAxODtcbiAgICAgICAgICBweSA9IHRoaXMuYnBPcmlnaW5ZICsgYnBIcHggLyAyO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgICBjYXNlICd0bCc6XG4gICAgICAgICAgcHggPSB0aGlzLmJwT3JpZ2luWCAtIG1hcmdpbiAtIDE4O1xuICAgICAgICAgIHB5ID0gdGhpcy5icE9yaWdpblkgLSBtYXJnaW4gLSAyNjtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAndHInOlxuICAgICAgICAgIHB4ID0gdGhpcy5icE9yaWdpblggKyBicFdweCArIG1hcmdpbiArIDE0O1xuICAgICAgICAgIHB5ID0gdGhpcy5icE9yaWdpblkgLSBtYXJnaW4gLSAyNjtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYmwnOlxuICAgICAgICAgIHB4ID0gdGhpcy5icE9yaWdpblggLSBtYXJnaW4gLSAxODtcbiAgICAgICAgICBweSA9IHRoaXMuYnBPcmlnaW5ZICsgYnBIcHggKyBtYXJnaW4gKyAxMjtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgY2FzZSAnYnInOlxuICAgICAgICAgIHB4ID0gdGhpcy5icE9yaWdpblggKyBicFdweCArIG1hcmdpbiArIDE0O1xuICAgICAgICAgIHB5ID0gdGhpcy5icE9yaWdpblkgKyBicEhweCArIG1hcmdpbiArIDEyO1xuICAgICAgICAgIGJyZWFrO1xuICAgICAgfVxuXG4gICAgICAvLyBDbGFtcCBpbnNpZGUgYmx1ZXByaW50IHZlbGx1bSBzaGVldCBzYWZlbHlcbiAgICAgIHB4ID0gUGhhc2VyLk1hdGguQ2xhbXAocHgsIHRoaXMuYnBCb2FyZC54ICsgMzQsIHRoaXMuYnBCb2FyZC54ICsgdGhpcy5icEJvYXJkLncgLSAzNCk7XG4gICAgICBweSA9IFBoYXNlci5NYXRoLkNsYW1wKHB5LCB0aGlzLmJwQm9hcmQueSArIDQ0LCB0aGlzLmJwQm9hcmQueSArIHRoaXMuYnBCb2FyZC5oIC0gMzYpO1xuXG4gICAgICBjb25zdCBpbWcgPSB0aGlzLmFkZC5pbWFnZShweCwgcHksIHAua2luZCkuc2V0U2NhbGUoTWF0aC5tYXgoMC4xMiwgc2NhbGUpKS5zZXREZXB0aCgzNSk7XG4gICAgICBpZiAocC5yb3RhdGlvbikgaW1nLnNldEFuZ2xlKHAucm90YXRpb24pO1xuICAgICAgdGhpcy5wcm9wU3ByaXRlcy5wdXNoKGltZyk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZWRyYXdQbGF6YUFuZE92ZXJsYXkoKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMucGxhemFHZng7XG4gICAgY29uc3Qgb2cgPSB0aGlzLm92ZXJsYXlHZng7XG4gICAgZy5jbGVhcigpO1xuICAgIG9nLmNsZWFyKCk7XG5cbiAgICAvLyBSZW1vdmUgcHJldmlvdXMgZHluYW1pYyBwbGF6YSBkaW1lbnNpb24gbGFiZWxzIChrZWVwIGJvYXJkL2JwIGxhYmVscylcbiAgICAvLyBTaW1wbGVyOiB0YWcgZHluYW1pYyBsYWJlbHMgd2l0aCBkYXRhICdwbGF6YURpbSdcbiAgICB0aGlzLmxhYmVsVGV4dHMgPSB0aGlzLmxhYmVsVGV4dHMuZmlsdGVyKCh0KSA9PiB7XG4gICAgICBpZiAodC5nZXREYXRhKCdwbGF6YURpbScpKSB7XG4gICAgICAgIHQuZGVzdHJveSgpO1xuICAgICAgICByZXR1cm4gZmFsc2U7XG4gICAgICB9XG4gICAgICByZXR1cm4gdHJ1ZTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIGNvbnN0IHJ3ID0gdGhpcy5jdXJyZW50V2lkdGggKiB0aGlzLnJlYWxDZWxsUHg7XG4gICAgY29uc3QgcmggPSB0aGlzLmN1cnJlbnRMZW5ndGggKiB0aGlzLnJlYWxDZWxsUHg7XG5cbiAgICAvLyBCYXJlIHZlbGx1bS9lYXJ0aCBmaWxsIGluc2lkZSB0aGUgcGxheWVyJ3MgY3VycmVudCBwbGF6YSByZWN0YW5nbGVcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcpIHtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZDliOTgwLCAwLjQyKTtcbiAgICB9IGVsc2Uge1xuICAgICAgLy8gQmFyZSBzZXBpYSBlYXJ0aCB3YWl0aW5nIHRvIGJlIHBhdmVkXG4gICAgICBnLmZpbGxTdHlsZSgweGM5YjE4YSwgMC41NSk7XG4gICAgfVxuICAgIGcuZmlsbFJlY3QodGhpcy5yZWFsT3JpZ2luWCwgdGhpcy5yZWFsT3JpZ2luWSwgcncsIHJoKTtcblxuICAgIC8vIFN1YnRsZSAxIG1cdTAwQjIgdGlsZXMgb3V0bGluZSBpbnNpZGUgY3VycmVudCBwbGF6YVxuICAgIGcubGluZVN0eWxlKDAuOCwgMHg2YjRiMmEsIDAuMzUpO1xuICAgIGZvciAobGV0IGkgPSAxOyBpIDwgdGhpcy5jdXJyZW50V2lkdGg7IGkrKykge1xuICAgICAgZy5saW5lQmV0d2VlbihcbiAgICAgICAgdGhpcy5yZWFsT3JpZ2luWCArIGkgKiB0aGlzLnJlYWxDZWxsUHgsXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblksXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblggKyBpICogdGhpcy5yZWFsQ2VsbFB4LFxuICAgICAgICB0aGlzLnJlYWxPcmlnaW5ZICsgcmhcbiAgICAgICk7XG4gICAgfVxuICAgIGZvciAobGV0IGogPSAxOyBqIDwgdGhpcy5jdXJyZW50TGVuZ3RoOyBqKyspIHtcbiAgICAgIGcubGluZUJldHdlZW4oXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblgsXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblkgKyBqICogdGhpcy5yZWFsQ2VsbFB4LFxuICAgICAgICB0aGlzLnJlYWxPcmlnaW5YICsgcncsXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblkgKyBqICogdGhpcy5yZWFsQ2VsbFB4XG4gICAgICApO1xuICAgIH1cblxuICAgIC8vIFBsYXphIHBlcmltZXRlciBib3JkZXIgKGdvbGRlbi1icmFzcyB3aGVuIGxvY2tlZCwgd2FsbnV0LWluayB3aGVuIHJlc2l6aW5nKVxuICAgIGNvbnN0IGJvcmRlckNvbG9yID0gdGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcgPyAweDNiMjYxOCA6IDB4YjQ3ZjI1O1xuICAgIGcubGluZVN0eWxlKDMsIGJvcmRlckNvbG9yLCAxKTtcbiAgICBnLnN0cm9rZVJlY3QodGhpcy5yZWFsT3JpZ2luWCwgdGhpcy5yZWFsT3JpZ2luWSwgcncsIHJoKTtcblxuICAgIC8vIExpdmUgZGltZW5zaW9uIGxhYmVscyBmb3IgRnVsbC1TY2FsZSBQbGF6YVxuICAgIGNvbnN0IHdMYWJlbCA9IHRoaXMuYWRkRHJhZnRUZXh0KHRoaXMucmVhbE9yaWdpblggKyBydyAvIDIsIHRoaXMucmVhbE9yaWdpblkgLSAxNCwgYCR7dGhpcy5jdXJyZW50V2lkdGh9IG1gLCB7XG4gICAgICBzaXplOiAxNCxcbiAgICAgIGJvbGQ6IHRydWUsXG4gICAgICBjb2xvcjogdGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcgPyAnIzNiMjYxOCcgOiAnIzJmNWQzZScsXG4gICAgICBiZzogJyNmOGYxZTEnLFxuICAgIH0pO1xuICAgIHdMYWJlbC5zZXREYXRhKCdwbGF6YURpbScsIHRydWUpO1xuXG4gICAgY29uc3QgbExhYmVsID0gdGhpcy5hZGREcmFmdFRleHQodGhpcy5yZWFsT3JpZ2luWCAtIDI0LCB0aGlzLnJlYWxPcmlnaW5ZICsgcmggLyAyLCBgJHt0aGlzLmN1cnJlbnRMZW5ndGh9IG1gLCB7XG4gICAgICBzaXplOiAxNCxcbiAgICAgIGJvbGQ6IHRydWUsXG4gICAgICBjb2xvcjogdGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcgPyAnIzNiMjYxOCcgOiAnIzJmNWQzZScsXG4gICAgICBiZzogJyNmOGYxZTEnLFxuICAgIH0pO1xuICAgIGxMYWJlbC5zZXREYXRhKCdwbGF6YURpbScsIHRydWUpO1xuXG4gICAgLy8gUGhhc2UgMTogRHJhZ2dhYmxlIEJyYXNzIEhhbmRsZXNcbiAgICBpZiAodGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgY29uc3QgY3ggPSB0aGlzLnJlYWxPcmlnaW5YICsgcnc7XG4gICAgICBjb25zdCBjeSA9IHRoaXMucmVhbE9yaWdpblkgKyByaDtcbiAgICAgIGNvbnN0IHJ4ID0gdGhpcy5yZWFsT3JpZ2luWCArIHJ3O1xuICAgICAgY29uc3QgcnkgPSB0aGlzLnJlYWxPcmlnaW5ZICsgcmggLyAyO1xuICAgICAgY29uc3QgYnggPSB0aGlzLnJlYWxPcmlnaW5YICsgcncgLyAyO1xuICAgICAgY29uc3QgYnkgPSB0aGlzLnJlYWxPcmlnaW5ZICsgcmg7XG5cbiAgICAgIGNvbnN0IGRyYXdIYW5kbGUgPSAoaHg6IG51bWJlciwgaHk6IG51bWJlciwgcmFkaXVzOiBudW1iZXIpID0+IHtcbiAgICAgICAgb2cuZmlsbFN0eWxlKDB4M2IyNjE4LCAwLjM1KTtcbiAgICAgICAgb2cuZmlsbENpcmNsZShoeCArIDIsIGh5ICsgMiwgcmFkaXVzKTtcbiAgICAgICAgb2cuZmlsbFN0eWxlKDB4ZGZiMDUyLCAxKTtcbiAgICAgICAgb2cuZmlsbENpcmNsZShoeCwgaHksIHJhZGl1cyk7XG4gICAgICAgIG9nLmxpbmVTdHlsZSgyLjUsIDB4M2IyNjE4LCAxKTtcbiAgICAgICAgb2cuc3Ryb2tlQ2lyY2xlKGh4LCBoeSwgcmFkaXVzKTtcbiAgICAgICAgb2cuZmlsbFN0eWxlKDB4ZmZmNGQyLCAxKTtcbiAgICAgICAgb2cuZmlsbENpcmNsZShoeCAtIDIsIGh5IC0gMiwgcmFkaXVzICogMC4zMik7XG4gICAgICB9O1xuXG4gICAgICBkcmF3SGFuZGxlKHJ4LCByeSwgOCk7XG4gICAgICBkcmF3SGFuZGxlKGJ4LCBieSwgOCk7XG4gICAgICBkcmF3SGFuZGxlKGN4LCBjeSwgMTEpO1xuICAgIH1cblxuICAgIC8vIFZpc3VhbCBrIHZzIGtcdTAwQjIgcGVkYWdvZ2ljYWwgaGlnaGxpZ2h0OiAxIGNtXHUwMEIyIGJsdWVwcmludCBzcXVhcmUgLT4gayBcdTAwRDcgayBtXHUwMEIyIHBsYXphIGJsb2NrIVxuICAgIGlmICh0aGlzLnNob3dVbml0U3F1YXJlSGludCAmJiB0aGlzLnBoYXNlID09PSAnYXJlYScpIHtcbiAgICAgIC8vIEJsdWVwcmludCB0b3AtbGVmdCAxIGNtXHUwMEIyIHNxdWFyZVxuICAgICAgb2cubGluZVN0eWxlKDMsIDB4Yzk5NzNiLCAxKTtcbiAgICAgIG9nLmZpbGxTdHlsZSgweGY0ZDg4YywgMC4zNSk7XG4gICAgICBvZy5maWxsUmVjdCh0aGlzLmJwT3JpZ2luWCwgdGhpcy5icE9yaWdpblksIHRoaXMuYnBDZWxsUHgsIHRoaXMuYnBDZWxsUHgpO1xuICAgICAgb2cuc3Ryb2tlUmVjdCh0aGlzLmJwT3JpZ2luWCwgdGhpcy5icE9yaWdpblksIHRoaXMuYnBDZWxsUHgsIHRoaXMuYnBDZWxsUHgpO1xuXG4gICAgICBjb25zdCBicFNxTGFiZWwgPSB0aGlzLmFkZERyYWZ0VGV4dChcbiAgICAgICAgdGhpcy5icE9yaWdpblggKyB0aGlzLmJwQ2VsbFB4IC8gMixcbiAgICAgICAgdGhpcy5icE9yaWdpblkgKyB0aGlzLmJwQ2VsbFB4IC8gMixcbiAgICAgICAgJzEgY21cdTAwQjInLFxuICAgICAgICB7IHNpemU6IDEwLCBib2xkOiB0cnVlLCBjb2xvcjogJyMzYjI2MTgnLCBiZzogJyNmZmY0ZDInIH1cbiAgICAgICk7XG4gICAgICBicFNxTGFiZWwuc2V0RGF0YSgncGxhemFEaW0nLCB0cnVlKTtcblxuICAgICAgLy8gUmVhbCBwbGF6YSB0b3AtbGVmdCBrIFx1MDBENyBrIGJsb2NrXG4gICAgICBjb25zdCBibG9ja1cgPSBjLnNjYWxlRmFjdG9yICogdGhpcy5yZWFsQ2VsbFB4O1xuICAgICAgY29uc3QgYmxvY2tIID0gYy5zY2FsZUZhY3RvciAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgIG9nLmxpbmVTdHlsZSgzLCAweGI4NGEzMiwgMSk7XG4gICAgICBvZy5zdHJva2VSZWN0KHRoaXMucmVhbE9yaWdpblgsIHRoaXMucmVhbE9yaWdpblksIGJsb2NrVywgYmxvY2tIKTtcblxuICAgICAgY29uc3QgcmVhbFNxTGFiZWwgPSB0aGlzLmFkZERyYWZ0VGV4dChcbiAgICAgICAgdGhpcy5yZWFsT3JpZ2luWCArIGJsb2NrVyAvIDIsXG4gICAgICAgIHRoaXMucmVhbE9yaWdpblkgKyBibG9ja0ggLyAyLFxuICAgICAgICBgJHtjLnNjYWxlRmFjdG9yfVx1MDBENyR7Yy5zY2FsZUZhY3Rvcn0gPSAke2Muc2NhbGVGYWN0b3IgKiBjLnNjYWxlRmFjdG9yfSBtXHUwMEIyYCxcbiAgICAgICAgeyBzaXplOiAxMSwgYm9sZDogdHJ1ZSwgY29sb3I6ICcjZmZmNmRjJywgYmc6ICcjOGMzMTFkJyB9XG4gICAgICApO1xuICAgICAgcmVhbFNxTGFiZWwuc2V0RGF0YSgncGxhemFEaW0nLCB0cnVlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclBhcnRpYWxPclN1cnBsdXNQYXZpbmcob3JkZXJlZDogbnVtYmVyLCB0YXJnZXRBcmVhOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnRpbGVTcHJpdGVzLmZvckVhY2goKHQpID0+IHQuZGVzdHJveSgpKTtcbiAgICB0aGlzLnRpbGVTcHJpdGVzID0gW107XG5cbiAgICAvLyBDbGVhciBwcmV2aW91cyB1bnBhdmVkL3N1cnBsdXMgY2FsbG91dCB0ZXh0XG4gICAgdGhpcy5sYWJlbFRleHRzID0gdGhpcy5sYWJlbFRleHRzLmZpbHRlcigodCkgPT4ge1xuICAgICAgaWYgKHQuZ2V0RGF0YSgncGF2aW5nQmFkZ2UnKSkge1xuICAgICAgICB0LmRlc3Ryb3koKTtcbiAgICAgICAgcmV0dXJuIGZhbHNlO1xuICAgICAgfVxuICAgICAgcmV0dXJuIHRydWU7XG4gICAgfSk7XG5cbiAgICBjb25zdCBjb2xzID0gdGhpcy5jdXJyZW50V2lkdGg7XG4gICAgY29uc3Qgcm93cyA9IHRoaXMuY3VycmVudExlbmd0aDtcbiAgICBjb25zdCB0b1BsYWNlID0gTWF0aC5taW4ob3JkZXJlZCwgdGFyZ2V0QXJlYSk7XG5cbiAgICBsZXQgcGxhY2VkID0gMDtcbiAgICBmb3IgKGxldCByID0gMDsgciA8IHJvd3M7IHIrKykge1xuICAgICAgZm9yIChsZXQgY29sID0gMDsgY29sIDwgY29sczsgY29sKyspIHtcbiAgICAgICAgaWYgKHBsYWNlZCA+PSB0b1BsYWNlKSBicmVhaztcbiAgICAgICAgY29uc3QgdHggPSB0aGlzLnJlYWxPcmlnaW5YICsgKGNvbCArIDAuNSkgKiB0aGlzLnJlYWxDZWxsUHg7XG4gICAgICAgIGNvbnN0IHR5ID0gdGhpcy5yZWFsT3JpZ2luWSArIChyICsgMC41KSAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMuYWRkXG4gICAgICAgICAgLmltYWdlKHR4LCB0eSwgJ3BhdmluZ190aWxlJylcbiAgICAgICAgICAuc2V0RGlzcGxheVNpemUodGhpcy5yZWFsQ2VsbFB4IC0gMC41LCB0aGlzLnJlYWxDZWxsUHggLSAwLjUpXG4gICAgICAgICAgLnNldERlcHRoKDI1KTtcbiAgICAgICAgdGhpcy50aWxlU3ByaXRlcy5wdXNoKHRpbGUpO1xuICAgICAgICBwbGFjZWQrKztcbiAgICAgIH1cbiAgICB9XG5cbiAgICB0aGlzLnJlZHJhd1BsYXphQW5kT3ZlcmxheSgpO1xuXG4gICAgLy8gSWYgdW5kZXItb3JkZXJlZCwgZHJhdyBjcmlzcCByZWQtaW5rIGRpYWdvbmFsIGhhdGNoaW5nIG92ZXIgdGhlIHVucGF2ZWQgcG9ydGlvbiArIGNhbGxvdXQhXG4gICAgaWYgKG9yZGVyZWQgPCB0YXJnZXRBcmVhKSB7XG4gICAgICBjb25zdCBvZyA9IHRoaXMub3ZlcmxheUdmeDtcbiAgICAgIGNvbnN0IHVucGF2ZWRDb3VudCA9IHRhcmdldEFyZWEgLSBvcmRlcmVkO1xuICAgICAgb2cubGluZVN0eWxlKDEuNCwgMHhiODRhMzIsIDAuNTUpO1xuICAgICAgZm9yIChsZXQgaWR4ID0gb3JkZXJlZDsgaWR4IDwgdGFyZ2V0QXJlYTsgaWR4KyspIHtcbiAgICAgICAgY29uc3QgciA9IE1hdGguZmxvb3IoaWR4IC8gY29scyk7XG4gICAgICAgIGNvbnN0IGNvbCA9IGlkeCAlIGNvbHM7XG4gICAgICAgIGNvbnN0IHgwID0gdGhpcy5yZWFsT3JpZ2luWCArIGNvbCAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgICAgY29uc3QgeTAgPSB0aGlzLnJlYWxPcmlnaW5ZICsgciAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgICAgb2cubGluZUJldHdlZW4oeDAgKyAyLCB5MCArIHRoaXMucmVhbENlbGxQeCAtIDIsIHgwICsgdGhpcy5yZWFsQ2VsbFB4IC0gMiwgeTAgKyAyKTtcbiAgICAgIH1cblxuICAgICAgY29uc3QgcGN0VW5wYXZlZCA9IE1hdGgucm91bmQoKHVucGF2ZWRDb3VudCAvIHRhcmdldEFyZWEpICogMTAwKTtcbiAgICAgIGNvbnN0IGJhZGdlWSA9IHRoaXMucmVhbE9yaWdpblkgKyAocm93cyAqIHRoaXMucmVhbENlbGxQeCkgKiAwLjY4O1xuICAgICAgY29uc3QgYmFkZ2VYID0gdGhpcy5yZWFsT3JpZ2luWCArIChjb2xzICogdGhpcy5yZWFsQ2VsbFB4KSAvIDI7XG4gICAgICBjb25zdCBiYWRnZSA9IHRoaXMuYWRkRHJhZnRUZXh0KFxuICAgICAgICBiYWRnZVgsXG4gICAgICAgIGJhZGdlWSxcbiAgICAgICAgYFVOUEFWRUQ6ICR7dW5wYXZlZENvdW50fSBtXHUwMEIyICgke3BjdFVucGF2ZWR9JSBCQVJFKWAsXG4gICAgICAgIHsgc2l6ZTogMTMsIGJvbGQ6IHRydWUsIGNvbG9yOiAnI2ZmZjZkYycsIGJnOiAnI2I4NGEzMicgfVxuICAgICAgKTtcbiAgICAgIGJhZGdlLnNldERhdGEoJ3BhdmluZ0JhZGdlJywgdHJ1ZSk7XG4gICAgfSBlbHNlIGlmIChvcmRlcmVkID4gdGFyZ2V0QXJlYSkge1xuICAgICAgLy8gU2hvdyBzdXJwbHVzIHRpbGVzIHN0YWNrZWQgbmVhdGx5IHRvIHRoZSByaWdodCBvZiB0aGUgcGxhemFcbiAgICAgIGNvbnN0IHN1cnBsdXMgPSBvcmRlcmVkIC0gdGFyZ2V0QXJlYTtcbiAgICAgIGNvbnN0IHZpc3VhbEV4Y2VzcyA9IE1hdGgubWluKHN1cnBsdXMsIDI0KTtcbiAgICAgIGNvbnN0IHN0YWNrU3RhcnRYID0gdGhpcy5yZWFsT3JpZ2luWCArIGNvbHMgKiB0aGlzLnJlYWxDZWxsUHggKyAxNDtcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdmlzdWFsRXhjZXNzOyBpKyspIHtcbiAgICAgICAgY29uc3Qgc3ggPSBzdGFja1N0YXJ0WCArIChpICUgMykgKiAodGhpcy5yZWFsQ2VsbFB4ICogMC42NSk7XG4gICAgICAgIGNvbnN0IHN5ID0gdGhpcy5yZWFsT3JpZ2luWSArIE1hdGguZmxvb3IoaSAvIDMpICogKHRoaXMucmVhbENlbGxQeCAqIDAuNjUpICsgMTA7XG4gICAgICAgIGNvbnN0IGNsYW1wZWRYID0gTWF0aC5taW4oc3gsIHRoaXMucmVhbEJvYXJkLnggKyB0aGlzLnJlYWxCb2FyZC53IC0gMTQpO1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UoY2xhbXBlZFgsIHN5LCAncGF2aW5nX3RpbGUnKVxuICAgICAgICAgIC5zZXREaXNwbGF5U2l6ZSh0aGlzLnJlYWxDZWxsUHggKiAwLjYsIHRoaXMucmVhbENlbGxQeCAqIDAuNilcbiAgICAgICAgICAuc2V0VGludCgweGU4YTU5OClcbiAgICAgICAgICAuc2V0RGVwdGgoMjYpO1xuICAgICAgICB0aGlzLnRpbGVTcHJpdGVzLnB1c2godGlsZSk7XG4gICAgICB9XG4gICAgICBjb25zdCBiYWRnZSA9IHRoaXMuYWRkRHJhZnRUZXh0KFxuICAgICAgICB0aGlzLnJlYWxPcmlnaW5YICsgKGNvbHMgKiB0aGlzLnJlYWxDZWxsUHgpIC8gMixcbiAgICAgICAgdGhpcy5yZWFsT3JpZ2luWSArIChyb3dzICogdGhpcy5yZWFsQ2VsbFB4KSAvIDIsXG4gICAgICAgIGBTVVJQTFVTOiArJHtzdXJwbHVzfSBtXHUwMEIyIE9WRVItT1JERVJFRGAsXG4gICAgICAgIHsgc2l6ZTogMTMsIGJvbGQ6IHRydWUsIGNvbG9yOiAnI2ZmZjZkYycsIGJnOiAnI2I4NGEzMicgfVxuICAgICAgKTtcbiAgICAgIGJhZGdlLnNldERhdGEoJ3BhdmluZ0JhZGdlJywgdHJ1ZSk7XG4gICAgfVxuICB9XG5cbiAgLy8gLS0tIFBhdmluZyBQYXJhZGUgQ2VsZWJyYXRpb24gLS0tXG5cbiAgcHJpdmF0ZSBzdGFydFBhdmluZ1BhcmFkZSgpOiB2b2lkIHtcbiAgICB0aGlzLmNsZWFyV29ya2Vyc0FuZFRpbGVzKCk7XG4gICAgdGhpcy5yZWRyYXdQbGF6YUFuZE92ZXJsYXkoKTtcblxuICAgIGNvbnN0IGNvbHMgPSB0aGlzLmN1cnJlbnRXaWR0aDtcbiAgICBjb25zdCByb3dzID0gdGhpcy5jdXJyZW50TGVuZ3RoO1xuXG4gICAgLy8gUHJlLWNyZWF0ZSBhbGwgcGF2aW5nIHRpbGVzIGhpZGRlbiAoYWxwaGEgMCwgc2NhbGUgMC4zKSBhbmQgcmV2ZWFsIHRoZW0gd2F2ZS1ieS13YXZlIGluIHVwZGF0ZVxuICAgIGZvciAobGV0IHIgPSAwOyByIDwgcm93czsgcisrKSB7XG4gICAgICBmb3IgKGxldCBjb2wgPSAwOyBjb2wgPCBjb2xzOyBjb2wrKykge1xuICAgICAgICBjb25zdCB0eCA9IHRoaXMucmVhbE9yaWdpblggKyAoY29sICsgMC41KSAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgICAgY29uc3QgdHkgPSB0aGlzLnJlYWxPcmlnaW5ZICsgKHIgKyAwLjUpICogdGhpcy5yZWFsQ2VsbFB4O1xuICAgICAgICBjb25zdCB0aWxlID0gdGhpcy5hZGRcbiAgICAgICAgICAuaW1hZ2UodHgsIHR5LCAncGF2aW5nX3RpbGUnKVxuICAgICAgICAgIC5zZXREaXNwbGF5U2l6ZSh0aGlzLnJlYWxDZWxsUHggLSAwLjUsIHRoaXMucmVhbENlbGxQeCAtIDAuNSlcbiAgICAgICAgICAuc2V0QWxwaGEoMClcbiAgICAgICAgICAuc2V0RGVwdGgoMjUpO1xuICAgICAgICB0aGlzLnRpbGVTcHJpdGVzLnB1c2godGlsZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gU3Bhd24gMyBjaGVlcmZ1bCBiYWxzYSBhcmNoaXRlY3QtbWFzb24gZmlndXJpbmVzIG1hcmNoaW5nIGFyb3VuZCB0aGUgcGxhemEgcGVyaW1ldGVyXG4gICAgY29uc3Qgd29ya2VyU2NhbGUgPSBNYXRoLm1heCgwLjE0LCBNYXRoLm1pbigwLjI0LCB0aGlzLnJlYWxDZWxsUHggLyAxMjApKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3Qgc3ByaXRlID0gdGhpcy5hZGRcbiAgICAgICAgLmltYWdlKHRoaXMucmVhbE9yaWdpblgsIHRoaXMucmVhbE9yaWdpblksICdhcmNoaXRlY3Rfd29ya2VyJylcbiAgICAgICAgLnNldFNjYWxlKHdvcmtlclNjYWxlKVxuICAgICAgICAuc2V0RGVwdGgoNTUpO1xuICAgICAgdGhpcy53b3JrZXJzLnB1c2goe1xuICAgICAgICBzcHJpdGUsXG4gICAgICAgIHByb2dyZXNzOiBpIC8gMyxcbiAgICAgICAgc3BlZWQ6IDAuMjgsXG4gICAgICAgIGJvYlBoYXNlOiBpICogMi4xLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBmaW5pc2hQYXJhZGUoKTogdm9pZCB7XG4gICAgLy8gUmV2ZWFsIGFueSByZW1haW5pbmcgdGlsZXMgY2xlYW5seVxuICAgIGZvciAoY29uc3QgdGlsZSBvZiB0aGlzLnRpbGVTcHJpdGVzKSB7XG4gICAgICB0aWxlLnNldEFscGhhKDEpO1xuICAgIH1cblxuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIGNvbnN0IGNvbW1pc3Npb25EdXJhdGlvbiA9IE1hdGgubWF4KDEsIHRoaXMuZWxhcHNlZFNlY29uZHMgLSB0aGlzLmNvbW1pc3Npb25TdGFydFRpbWUpO1xuICAgIGNvbnN0IHJpYmJvbnNFYXJuZWQgPSB0aGlzLm1pc3Rha2VzID09PSAwID8gMyA6IHRoaXMubWlzdGFrZXMgPT09IDEgPyAyIDogMTtcbiAgICBjb25zdCBzcGVlZEJvbnVzID0gTWF0aC5tYXgoNTAsIE1hdGgucm91bmQoMjUwIC0gY29tbWlzc2lvbkR1cmF0aW9uICogMi41KSk7XG4gICAgY29uc3QgYWNjdXJhY3lCb251cyA9IHJpYmJvbnNFYXJuZWQgKiAxNTA7XG4gICAgY29uc3Qgc2NvcmVCb251cyA9IHNwZWVkQm9udXMgKyBhY2N1cmFjeUJvbnVzO1xuXG4gICAgdGhpcy5zY29yZSArPSBzY29yZUJvbnVzO1xuICAgIHRoaXMudG90YWxSaWJib25zICs9IHJpYmJvbnNFYXJuZWQ7XG4gICAgdGhpcy5waGFzZSA9ICdjb21wbGV0ZSc7XG5cbiAgICB0aGlzLmF1ZGlvPy5wbGF5UmliYm9uKCk7XG4gICAgdGhpcy5zcGF3bkR1c3RCdXJzdChcbiAgICAgIHRoaXMucmVhbE9yaWdpblggKyAodGhpcy5jdXJyZW50V2lkdGggKiB0aGlzLnJlYWxDZWxsUHgpIC8gMixcbiAgICAgIHRoaXMucmVhbE9yaWdpblkgKyAodGhpcy5jdXJyZW50TGVuZ3RoICogdGhpcy5yZWFsQ2VsbFB4KSAvIDIsXG4gICAgICAyOCxcbiAgICAgIDB4ZjRkODhjXG4gICAgKTtcblxuICAgIGNvbnN0IHJlc3VsdDogQ29tbWlzc2lvblJlc3VsdCA9IHtcbiAgICAgIGNvbW1pc3Npb246IGMsXG4gICAgICByaWJib25zRWFybmVkLFxuICAgICAgc2NvcmVCb251cyxcbiAgICAgIG1pc3Rha2VzOiB0aGlzLm1pc3Rha2VzLFxuICAgICAgZWxhcHNlZFNlY29uZHM6IE1hdGgucm91bmQoY29tbWlzc2lvbkR1cmF0aW9uKSxcbiAgICB9O1xuXG4gICAgdGhpcy5idXMuZW1pdCgnY29tbWlzc2lvbkNvbXBsZXRlJywgcmVzdWx0KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgLy8gLS0tIFBvaW50ZXIgLyBUb3VjaCBJbnRlcmFjdGlvbiAtLS1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJEb3duKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnBoYXNlICE9PSAnbGVuZ3RoJykgcmV0dXJuO1xuXG4gICAgY29uc3QgcncgPSB0aGlzLmN1cnJlbnRXaWR0aCAqIHRoaXMucmVhbENlbGxQeDtcbiAgICBjb25zdCByaCA9IHRoaXMuY3VycmVudExlbmd0aCAqIHRoaXMucmVhbENlbGxQeDtcbiAgICBjb25zdCBjeCA9IHRoaXMucmVhbE9yaWdpblggKyBydztcbiAgICBjb25zdCBjeSA9IHRoaXMucmVhbE9yaWdpblkgKyByaDtcbiAgICBjb25zdCByeCA9IHRoaXMucmVhbE9yaWdpblggKyBydztcbiAgICBjb25zdCByeSA9IHRoaXMucmVhbE9yaWdpblkgKyByaCAvIDI7XG4gICAgY29uc3QgYnggPSB0aGlzLnJlYWxPcmlnaW5YICsgcncgLyAyO1xuICAgIGNvbnN0IGJ5ID0gdGhpcy5yZWFsT3JpZ2luWSArIHJoO1xuXG4gICAgY29uc3QgaGl0UmFkaXVzID0gMzA7XG4gICAgaWYgKFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocG9pbnRlci54LCBwb2ludGVyLnksIGN4LCBjeSkgPD0gaGl0UmFkaXVzKSB7XG4gICAgICB0aGlzLmRyYWdNb2RlID0gJ2Nvcm5lcic7XG4gICAgfSBlbHNlIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCByeCwgcnkpIDw9IGhpdFJhZGl1cykge1xuICAgICAgdGhpcy5kcmFnTW9kZSA9ICdyaWdodCc7XG4gICAgfSBlbHNlIGlmIChQaGFzZXIuTWF0aC5EaXN0YW5jZS5CZXR3ZWVuKHBvaW50ZXIueCwgcG9pbnRlci55LCBieCwgYnkpIDw9IGhpdFJhZGl1cykge1xuICAgICAgdGhpcy5kcmFnTW9kZSA9ICdib3R0b20nO1xuICAgIH0gZWxzZSBpZiAoXG4gICAgICBwb2ludGVyLnggPj0gdGhpcy5yZWFsQm9hcmQueCAmJlxuICAgICAgcG9pbnRlci54IDw9IHRoaXMucmVhbEJvYXJkLnggKyB0aGlzLnJlYWxCb2FyZC53ICYmXG4gICAgICBwb2ludGVyLnkgPj0gdGhpcy5yZWFsQm9hcmQueSAmJlxuICAgICAgcG9pbnRlci55IDw9IHRoaXMucmVhbEJvYXJkLnkgKyB0aGlzLnJlYWxCb2FyZC5oXG4gICAgKSB7XG4gICAgICAvLyBBbGxvdyBkaXJlY3QgdGFwL2RyYWcgYW55d2hlcmUgb24gdGhlIHJpZ2h0IGRyYWZ0aW5nIGdyaWQgZm9yIGVmZm9ydGxlc3MgcGhvbmUgJiBtb3VzZSBwbGF5XG4gICAgICB0aGlzLmRyYWdNb2RlID0gJ2Nvcm5lcic7XG4gICAgICB0aGlzLmFwcGx5RHJhZ1Bvc2l0aW9uKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGhhbmRsZVBvaW50ZXJNb3ZlKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycpIHJldHVybjtcblxuICAgIGlmICh0aGlzLmRyYWdNb2RlICE9PSAnbm9uZScgJiYgdGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcpIHtcbiAgICAgIHRoaXMuYXBwbHlEcmFnUG9zaXRpb24ocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgIH0gZWxzZSBpZiAocG9pbnRlci54ID4gMCAmJiBwb2ludGVyLnkgPiAwKSB7XG4gICAgICAvLyBHZW50bHkgZm9sbG93IGN1cnNvciB3aXRoIGJyYXNzIGRpdmlkZXIgd2l0aGluIHRoZSBkcmFmdGluZyB0YWJsZVxuICAgICAgdGhpcy5kaXZpZGVyVGFyZ2V0WCA9IFBoYXNlci5NYXRoLkNsYW1wKHBvaW50ZXIueCwgNDAsIHRoaXMuc2NhbGUud2lkdGggLSA0MCk7XG4gICAgICB0aGlzLmRpdmlkZXJUYXJnZXRZID0gUGhhc2VyLk1hdGguQ2xhbXAocG9pbnRlci55LCA3MCwgdGhpcy5zY2FsZS5oZWlnaHQgLSA3MCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVQb2ludGVyVXAoKTogdm9pZCB7XG4gICAgdGhpcy5kcmFnTW9kZSA9ICdub25lJztcbiAgfVxuXG4gIHByaXZhdGUgYXBwbHlEcmFnUG9zaXRpb24ocHg6IG51bWJlciwgcHk6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGMgPSB0aGlzLmN1cnJlbnRDb21taXNzaW9uO1xuICAgIGxldCBuZXh0VyA9IHRoaXMuY3VycmVudFdpZHRoO1xuICAgIGxldCBuZXh0TCA9IHRoaXMuY3VycmVudExlbmd0aDtcblxuICAgIGlmICh0aGlzLmRyYWdNb2RlID09PSAnY29ybmVyJyB8fCB0aGlzLmRyYWdNb2RlID09PSAncmlnaHQnKSB7XG4gICAgICBuZXh0VyA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoKHB4IC0gdGhpcy5yZWFsT3JpZ2luWCkgLyB0aGlzLnJlYWxDZWxsUHgpLCAxLCBjLm1heFJlYWxXKTtcbiAgICB9XG4gICAgaWYgKHRoaXMuZHJhZ01vZGUgPT09ICdjb3JuZXInIHx8IHRoaXMuZHJhZ01vZGUgPT09ICdib3R0b20nKSB7XG4gICAgICBuZXh0TCA9IFBoYXNlci5NYXRoLkNsYW1wKE1hdGgucm91bmQoKHB5IC0gdGhpcy5yZWFsT3JpZ2luWSkgLyB0aGlzLnJlYWxDZWxsUHgpLCAxLCBjLm1heFJlYWxMKTtcbiAgICB9XG5cbiAgICBpZiAobmV4dFcgIT09IHRoaXMuY3VycmVudFdpZHRoIHx8IG5leHRMICE9PSB0aGlzLmN1cnJlbnRMZW5ndGgpIHtcbiAgICAgIHRoaXMuY3VycmVudFdpZHRoID0gbmV4dFc7XG4gICAgICB0aGlzLmN1cnJlbnRMZW5ndGggPSBuZXh0TDtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygwLjk1ICsgKG5leHRXIC8gYy5tYXhSZWFsVykgKiAwLjI1KTtcbiAgICAgIHRoaXMubW92ZURpdmlkZXJUb1BsYXphQ29ybmVyKCk7XG4gICAgICB0aGlzLnJlZHJhd1BsYXphQW5kT3ZlcmxheSgpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIG1vdmVEaXZpZGVyVG9QbGF6YUNvcm5lcigpOiB2b2lkIHtcbiAgICB0aGlzLmRpdmlkZXJUYXJnZXRYID0gdGhpcy5yZWFsT3JpZ2luWCArIHRoaXMuY3VycmVudFdpZHRoICogdGhpcy5yZWFsQ2VsbFB4O1xuICAgIHRoaXMuZGl2aWRlclRhcmdldFkgPSB0aGlzLnJlYWxPcmlnaW5ZICsgdGhpcy5jdXJyZW50TGVuZ3RoICogdGhpcy5yZWFsQ2VsbFB4O1xuICB9XG5cbiAgLy8gLS0tIFBhcnRpY2xlcyAtLS1cblxuICBwcml2YXRlIHNwYXduRHVzdEJ1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyLCBjb3VudDogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmdsZSA9IChNYXRoLlBJICogMiAqIGkpIC8gY291bnQgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAwLjQ7XG4gICAgICBjb25zdCBzcGVlZCA9IDM1ICsgTWF0aC5yYW5kb20oKSAqIDg1O1xuICAgICAgY29uc3QgciA9IDIgKyBNYXRoLnJhbmRvbSgpICogMy41O1xuICAgICAgY29uc3QgZ2Z4ID0gdGhpcy5hZGQuY2lyY2xlKHgsIHksIHIsIGNvbG9yLCAwLjkpLnNldERlcHRoKDU4KTtcbiAgICAgIHRoaXMucGFydGljbGVzLnB1c2goe1xuICAgICAgICBnZngsXG4gICAgICAgIHZ4OiBNYXRoLmNvcyhhbmdsZSkgKiBzcGVlZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZ2xlKSAqIHNwZWVkLFxuICAgICAgICBsaWZlOiAwLFxuICAgICAgICBtYXhMaWZlOiAwLjQ1ICsgTWF0aC5yYW5kb20oKSAqIDAuMzUsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0gU2ltdWxhdGlvbiBMb29wICYgRGV0ZXJtaW5pc3RpYyBzaW0oKSAtLS1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgfVxuXG4gIHB1YmxpYyBzaW0oc2Vjb25kczogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3RlcCA9IDEgLyA2MDtcbiAgICBsZXQgcmVtYWluaW5nID0gTWF0aC5tYXgoMCwgc2Vjb25kcyk7XG4gICAgd2hpbGUgKHJlbWFpbmluZyA+IDAuMDAwMSkge1xuICAgICAgY29uc3QgZHQgPSBNYXRoLm1pbihzdGVwLCByZW1haW5pbmcpO1xuICAgICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gICAgICByZW1haW5pbmcgLT0gZHQ7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzdGVwU2ltdWxhdGlvbihkdDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5kaXZpZGVySWRsZVRpbWUgKz0gZHQ7XG5cbiAgICAvLyBHZW50bGUgYW5pbWF0ZWQgYnJhc3MgZGl2aWRlciBtb3Rpb24gb24gdGl0bGUgc2NyZWVuIG9yIHNtb290aCBmb2xsb3cgZHVyaW5nIGdhbWVwbGF5XG4gICAgaWYgKHRoaXMuZGl2aWRlclNwcml0ZSkge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAndGl0bGUnKSB7XG4gICAgICAgIGNvbnN0IGN4ID0gdGhpcy5icE9yaWdpblggKyAodGhpcy5jdXJyZW50Q29tbWlzc2lvbi5icFdpZHRoICogdGhpcy5icENlbGxQeCkgLyAyO1xuICAgICAgICBjb25zdCBjeSA9IHRoaXMuYnBPcmlnaW5ZICsgKHRoaXMuY3VycmVudENvbW1pc3Npb24uYnBMZW5ndGggKiB0aGlzLmJwQ2VsbFB4KSAvIDI7XG4gICAgICAgIHRoaXMuZGl2aWRlclRhcmdldFggPSBjeCArIE1hdGguY29zKHRoaXMuZGl2aWRlcklkbGVUaW1lICogMS4xKSAqIDcwO1xuICAgICAgICB0aGlzLmRpdmlkZXJUYXJnZXRZID0gY3kgKyBNYXRoLnNpbih0aGlzLmRpdmlkZXJJZGxlVGltZSAqIDAuODUpICogNDA7XG4gICAgICB9XG4gICAgICBjb25zdCBsZXJwID0gMSAtIE1hdGguZXhwKC0xMiAqIGR0KTtcbiAgICAgIHRoaXMuZGl2aWRlclNwcml0ZS54ICs9ICh0aGlzLmRpdmlkZXJUYXJnZXRYIC0gdGhpcy5kaXZpZGVyU3ByaXRlLngpICogbGVycDtcbiAgICAgIHRoaXMuZGl2aWRlclNwcml0ZS55ICs9ICh0aGlzLmRpdmlkZXJUYXJnZXRZIC0gdGhpcy5kaXZpZGVyU3ByaXRlLnkpICogbGVycDtcbiAgICAgIHRoaXMuZGl2aWRlclNwcml0ZS5zZXRBbmdsZSgtMTggKyBNYXRoLnNpbih0aGlzLmRpdmlkZXJJZGxlVGltZSAqIDIuMikgKiAzLjUpO1xuICAgIH1cblxuICAgIC8vIEFjdGl2ZSB0aW1lciBkdXJpbmcgZ2FtZXBsYXlcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAodGhpcy5waGFzZSA9PT0gJ2xlbmd0aCcgfHwgdGhpcy5waGFzZSA9PT0gJ2FyZWEnKSkge1xuICAgICAgY29uc3QgcHJldlNlYyA9IE1hdGguZmxvb3IodGhpcy5lbGFwc2VkU2Vjb25kcyk7XG4gICAgICB0aGlzLmVsYXBzZWRTZWNvbmRzICs9IGR0O1xuICAgICAgaWYgKE1hdGguZmxvb3IodGhpcy5lbGFwc2VkU2Vjb25kcykgIT09IHByZXZTZWMpIHtcbiAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQYXZpbmcgUGFyYWRlIHdhdmUgcmV2ZWFsICYgbWFyY2hpbmcgbWluaWF0dXJlIHdvcmtlcnNcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnBoYXNlID09PSAncGFyYWRlJykge1xuICAgICAgdGhpcy5wYXJhZGVUaW1lciArPSBkdDtcbiAgICAgIGNvbnN0IGZyYWMgPSBNYXRoLm1pbigxLCB0aGlzLnBhcmFkZVRpbWVyIC8gKHRoaXMucGFyYWRlRHVyYXRpb24gKiAwLjc4KSk7XG4gICAgICBjb25zdCB0YXJnZXRSZXZlYWxlZCA9IE1hdGguZmxvb3IoZnJhYyAqIHRoaXMucGFyYWRlVG90YWxUaWxlcyk7XG4gICAgICB3aGlsZSAodGhpcy5wYXJhZGVUaWxlc1JldmVhbGVkIDwgdGFyZ2V0UmV2ZWFsZWQgJiYgdGhpcy5wYXJhZGVUaWxlc1JldmVhbGVkIDwgdGhpcy50aWxlU3ByaXRlcy5sZW5ndGgpIHtcbiAgICAgICAgY29uc3QgdGlsZSA9IHRoaXMudGlsZVNwcml0ZXNbdGhpcy5wYXJhZGVUaWxlc1JldmVhbGVkXTtcbiAgICAgICAgdGlsZS5zZXRBbHBoYSgxKTtcbiAgICAgICAgaWYgKHRoaXMucGFyYWRlVGlsZXNSZXZlYWxlZCAlIE1hdGgubWF4KDEsIE1hdGguZmxvb3IodGhpcy5wYXJhZGVUb3RhbFRpbGVzIC8gMTgpKSA9PT0gMCkge1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlTdG9uZSgwLjkgKyBmcmFjICogMC4zKTtcbiAgICAgICAgICB0aGlzLnNwYXduRHVzdEJ1cnN0KHRpbGUueCwgdGlsZS55LCAzLCAweGU3YzI2ZCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5wYXJhZGVUaWxlc1JldmVhbGVkKys7XG4gICAgICB9XG5cbiAgICAgIC8vIE1hcmNoIHdvcmtlcnMgYXJvdW5kIHBsYXphIHBlcmltZXRlclxuICAgICAgY29uc3QgcncgPSB0aGlzLmN1cnJlbnRXaWR0aCAqIHRoaXMucmVhbENlbGxQeDtcbiAgICAgIGNvbnN0IHJoID0gdGhpcy5jdXJyZW50TGVuZ3RoICogdGhpcy5yZWFsQ2VsbFB4O1xuICAgICAgY29uc3QgcGFkID0gMTY7XG4gICAgICBjb25zdCBwZXJpbVcgPSBydyArIHBhZCAqIDI7XG4gICAgICBjb25zdCBwZXJpbUggPSByaCArIHBhZCAqIDI7XG4gICAgICBjb25zdCB0b3RhbFBlcmltID0gMiAqIChwZXJpbVcgKyBwZXJpbUgpO1xuXG4gICAgICBmb3IgKGNvbnN0IHcgb2YgdGhpcy53b3JrZXJzKSB7XG4gICAgICAgIHcucHJvZ3Jlc3MgPSAody5wcm9ncmVzcyArIHcuc3BlZWQgKiBkdCkgJSAxO1xuICAgICAgICB3LmJvYlBoYXNlICs9IGR0ICogMTE7XG4gICAgICAgIGNvbnN0IGRpc3QgPSB3LnByb2dyZXNzICogdG90YWxQZXJpbTtcbiAgICAgICAgbGV0IHggPSB0aGlzLnJlYWxPcmlnaW5YIC0gcGFkO1xuICAgICAgICBsZXQgeSA9IHRoaXMucmVhbE9yaWdpblkgLSBwYWQ7XG4gICAgICAgIGxldCBhbmdsZSA9IDkwO1xuXG4gICAgICAgIGlmIChkaXN0IDwgcGVyaW1XKSB7XG4gICAgICAgICAgeCA9IHRoaXMucmVhbE9yaWdpblggLSBwYWQgKyBkaXN0O1xuICAgICAgICAgIHkgPSB0aGlzLnJlYWxPcmlnaW5ZIC0gcGFkO1xuICAgICAgICAgIGFuZ2xlID0gOTA7XG4gICAgICAgIH0gZWxzZSBpZiAoZGlzdCA8IHBlcmltVyArIHBlcmltSCkge1xuICAgICAgICAgIHggPSB0aGlzLnJlYWxPcmlnaW5YICsgcncgKyBwYWQ7XG4gICAgICAgICAgeSA9IHRoaXMucmVhbE9yaWdpblkgLSBwYWQgKyAoZGlzdCAtIHBlcmltVyk7XG4gICAgICAgICAgYW5nbGUgPSAxODA7XG4gICAgICAgIH0gZWxzZSBpZiAoZGlzdCA8IHBlcmltVyAqIDIgKyBwZXJpbUgpIHtcbiAgICAgICAgICB4ID0gdGhpcy5yZWFsT3JpZ2luWCArIHJ3ICsgcGFkIC0gKGRpc3QgLSBwZXJpbVcgLSBwZXJpbUgpO1xuICAgICAgICAgIHkgPSB0aGlzLnJlYWxPcmlnaW5ZICsgcmggKyBwYWQ7XG4gICAgICAgICAgYW5nbGUgPSAyNzA7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgeCA9IHRoaXMucmVhbE9yaWdpblggLSBwYWQ7XG4gICAgICAgICAgeSA9IHRoaXMucmVhbE9yaWdpblkgKyByaCArIHBhZCAtIChkaXN0IC0gcGVyaW1XICogMiAtIHBlcmltSCk7XG4gICAgICAgICAgYW5nbGUgPSAwO1xuICAgICAgICB9XG5cbiAgICAgICAgdy5zcHJpdGUuc2V0UG9zaXRpb24oeCwgeSArIE1hdGguc2luKHcuYm9iUGhhc2UpICogMi41KTtcbiAgICAgICAgdy5zcHJpdGUuc2V0QW5nbGUoYW5nbGUgKyBNYXRoLnNpbih3LmJvYlBoYXNlICogMC41KSAqIDgpO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5wYXJhZGVUaW1lciA+PSB0aGlzLnBhcmFkZUR1cmF0aW9uKSB7XG4gICAgICAgIHRoaXMuZmluaXNoUGFyYWRlKCk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIGR1c3QgcGFydGljbGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucGFydGljbGVzLmxlbmd0aCAtIDE7IGkgPj0gMDsgaS0tKSB7XG4gICAgICBjb25zdCBwID0gdGhpcy5wYXJ0aWNsZXNbaV07XG4gICAgICBwLmxpZmUgKz0gZHQ7XG4gICAgICBpZiAocC5saWZlID49IHAubWF4TGlmZSkge1xuICAgICAgICBwLmdmeC5kZXN0cm95KCk7XG4gICAgICAgIHRoaXMucGFydGljbGVzLnNwbGljZShpLCAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAuZ2Z4LnggKz0gcC52eCAqIGR0O1xuICAgICAgICBwLmdmeC55ICs9IHAudnkgKiBkdDtcbiAgICAgICAgcC52eCAqPSAwLjk0O1xuICAgICAgICBwLnZ5ICo9IDAuOTQ7XG4gICAgICAgIHAuZ2Z4LnNldEFscGhhKDEgLSBwLmxpZmUgLyBwLm1heExpZmUpO1xuICAgICAgfVxuICAgIH1cbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB0eXBlIHsgQ29tbWlzc2lvbiB9IGZyb20gJy4vdHlwZXMnO1xuXG5leHBvcnQgY29uc3QgQ09NTUlTU0lPTlM6IENvbW1pc3Npb25bXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIG5hbWU6ICdTdW5saXQgQ291cnR5YXJkJyxcbiAgICBzdWJ0aXRsZTogJ0ludHJvZHVjdG9yeSBwbGF6YSBcdTIwMTQgZG91YmxlIGVhY2ggYmx1ZXByaW50IGxlbmd0aCwgcXVhZHJ1cGxlIHRoZSBwYXZpbmcgYXJlYS4nLFxuICAgIHNjYWxlRmFjdG9yOiAyLFxuICAgIGJwV2lkdGg6IDMsXG4gICAgYnBMZW5ndGg6IDIsXG4gICAgc3RhcnRXaWR0aDogNCxcbiAgICBzdGFydExlbmd0aDogMyxcbiAgICBtYXhSZWFsVzogMTAsXG4gICAgbWF4UmVhbEw6IDgsXG4gICAgcHJvcHM6IFtcbiAgICAgIHsga2luZDogJ2JhbHNhX3BhdmlsaW9uJywgc2lkZTogJ3RvcCcsIHNjYWxlOiAwLjMyIH0sXG4gICAgICB7IGtpbmQ6ICdiYWxzYV90cmVlJywgc2lkZTogJ3RsJywgc2NhbGU6IDAuMjIgfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3RyZWUnLCBzaWRlOiAndHInLCBzY2FsZTogMC4yMiB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnQm90YW5pY2FsIFRlcnJhY2UnLFxuICAgIHN1YnRpdGxlOiAnV2F0Y2ggdGhlIDEgY20gPSA0IG0gdHJhcCEgU2NhbGluZyBhcmVhIGJ5IDQgbGVhdmVzIDMvNCBvZiB0aGUgcGxhemEgYmFyZS4nLFxuICAgIHNjYWxlRmFjdG9yOiA0LFxuICAgIGJwV2lkdGg6IDMsXG4gICAgYnBMZW5ndGg6IDIsXG4gICAgc3RhcnRXaWR0aDogOCxcbiAgICBzdGFydExlbmd0aDogNSxcbiAgICBtYXhSZWFsVzogMTYsXG4gICAgbWF4UmVhbEw6IDEyLFxuICAgIHByb3BzOiBbXG4gICAgICB7IGtpbmQ6ICdiYWxzYV9wYXZpbGlvbicsIHNpZGU6ICdsZWZ0Jywgc2NhbGU6IDAuMzAgfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3RyZWUnLCBzaWRlOiAndHInLCBzY2FsZTogMC4yNCB9LFxuICAgICAgeyBraW5kOiAnYmFsc2FfdHJlZScsIHNpZGU6ICdicicsIHNjYWxlOiAwLjIyIH0sXG4gICAgICB7IGtpbmQ6ICdiYWxzYV90cmVlJywgc2lkZTogJ3RvcCcsIHNjYWxlOiAwLjIxIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiAzLFxuICAgIG5hbWU6ICdDbG9ja3Rvd2VyIFdhbGsnLFxuICAgIHN1YnRpdGxlOiAnU2NhbGUgZmFjdG9yIDMgc3RyZXRjaGVzIGVhY2ggZWRnZSBcdTAwRDczIGFuZCBtdWx0aXBsaWVzIHBhdmluZyBhcmVhIGJ5IDkuJyxcbiAgICBzY2FsZUZhY3RvcjogMyxcbiAgICBicFdpZHRoOiA0LFxuICAgIGJwTGVuZ3RoOiAzLFxuICAgIHN0YXJ0V2lkdGg6IDksXG4gICAgc3RhcnRMZW5ndGg6IDYsXG4gICAgbWF4UmVhbFc6IDE2LFxuICAgIG1heFJlYWxMOiAxMixcbiAgICBwcm9wczogW1xuICAgICAgeyBraW5kOiAnYmFsc2FfdG93ZXInLCBzaWRlOiAndG9wJywgc2NhbGU6IDAuMzQgfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3RyZWUnLCBzaWRlOiAnYmwnLCBzY2FsZTogMC4yMiB9LFxuICAgICAgeyBraW5kOiAnYmFsc2FfdHJlZScsIHNpZGU6ICdicicsIHNjYWxlOiAwLjIyIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdNYXJrZXQgUHJvbWVuYWRlJyxcbiAgICBzdWJ0aXRsZTogJ0F0IDEgY20gPSA1IG0sIGV2ZXJ5IHNpbmdsZSAxIGNtXHUwMEIyIGJsdWVwcmludCBzcXVhcmUgbmVlZHMgMjUgbVx1MDBCMiBvZiBzdG9uZSEnLFxuICAgIHNjYWxlRmFjdG9yOiA1LFxuICAgIGJwV2lkdGg6IDQsXG4gICAgYnBMZW5ndGg6IDIsXG4gICAgc3RhcnRXaWR0aDogMTQsXG4gICAgc3RhcnRMZW5ndGg6IDcsXG4gICAgbWF4UmVhbFc6IDI1LFxuICAgIG1heFJlYWxMOiAxNSxcbiAgICBwcm9wczogW1xuICAgICAgeyBraW5kOiAnYmFsc2FfcGF2aWxpb24nLCBzaWRlOiAndG9wJywgc2NhbGU6IDAuMzAgfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3BhdmlsaW9uJywgc2lkZTogJ2JvdHRvbScsIHNjYWxlOiAwLjMwIH0sXG4gICAgICB7IGtpbmQ6ICdiYWxzYV90cmVlJywgc2lkZTogJ3RsJywgc2NhbGU6IDAuMjEgfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3RyZWUnLCBzaWRlOiAndHInLCBzY2FsZTogMC4yMSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBuYW1lOiAnQ2l2aWMgQW1waGl0aGVhdGVyJyxcbiAgICBzdWJ0aXRsZTogJ0Egd2lkZSA1IGNtIFx1MDBENyAzIGNtIGNlcmVtb25pYWwgY291cnQgYXQgMSBjbSA9IDQgbSBzY2FsZS4nLFxuICAgIHNjYWxlRmFjdG9yOiA0LFxuICAgIGJwV2lkdGg6IDUsXG4gICAgYnBMZW5ndGg6IDMsXG4gICAgc3RhcnRXaWR0aDogMTUsXG4gICAgc3RhcnRMZW5ndGg6IDksXG4gICAgbWF4UmVhbFc6IDI0LFxuICAgIG1heFJlYWxMOiAxNixcbiAgICBwcm9wczogW1xuICAgICAgeyBraW5kOiAnYmFsc2FfdG93ZXInLCBzaWRlOiAnbGVmdCcsIHNjYWxlOiAwLjMyIH0sXG4gICAgICB7IGtpbmQ6ICdiYWxzYV9wYXZpbGlvbicsIHNpZGU6ICdyaWdodCcsIHNjYWxlOiAwLjMwIH0sXG4gICAgICB7IGtpbmQ6ICdiYWxzYV90cmVlJywgc2lkZTogJ3RsJywgc2NhbGU6IDAuMjAgfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3RyZWUnLCBzaWRlOiAnYmwnLCBzY2FsZTogMC4yMCB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNixcbiAgICBuYW1lOiAnR3JhbmQgUm90dW5kYSBQbGF6YScsXG4gICAgc3VidGl0bGU6ICdNYXN0ZXIgY29tbWlzc2lvbjogMSBjbSA9IDYgbSEgTGVuZ3RocyBcdTAwRDc2LCBwYXZpbmcgYXJlYSBcdTAwRDczNi4nLFxuICAgIHNjYWxlRmFjdG9yOiA2LFxuICAgIGJwV2lkdGg6IDQsXG4gICAgYnBMZW5ndGg6IDMsXG4gICAgc3RhcnRXaWR0aDogMTgsXG4gICAgc3RhcnRMZW5ndGg6IDEyLFxuICAgIG1heFJlYWxXOiAzMCxcbiAgICBtYXhSZWFsTDogMjQsXG4gICAgcHJvcHM6IFtcbiAgICAgIHsga2luZDogJ2JhbHNhX3Rvd2VyJywgc2lkZTogJ3RvcCcsIHNjYWxlOiAwLjM0IH0sXG4gICAgICB7IGtpbmQ6ICdiYWxzYV9wYXZpbGlvbicsIHNpZGU6ICdsZWZ0Jywgc2NhbGU6IDAuMjggfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3BhdmlsaW9uJywgc2lkZTogJ3JpZ2h0Jywgc2NhbGU6IDAuMjggfSxcbiAgICAgIHsga2luZDogJ2JhbHNhX3RyZWUnLCBzaWRlOiAnYmwnLCBzY2FsZTogMC4yMiB9LFxuICAgICAgeyBraW5kOiAnYmFsc2FfdHJlZScsIHNpZGU6ICdicicsIHNjYWxlOiAwLjIyIH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiaW1wb3J0IHR5cGUgeyBTdHVkaW9BdWRpbyB9IGZyb20gJy4vYXVkaW9NYW5hZ2VyJztcbmltcG9ydCB0eXBlIHsgRHJhZnRpbmdTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0RyYWZ0aW5nU2NlbmUnO1xuaW1wb3J0IHR5cGUgeyBDb21taXNzaW9uUmVzdWx0LCBGZWVkYmFja01lc3NhZ2UsIEdhbWVTdGF0ZVNuYXBzaG90IH0gZnJvbSAnLi90eXBlcyc7XG5cbmZ1bmN0aW9uIGZvcm1hdFRpbWUodG90YWxTZWNvbmRzOiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBtID0gTWF0aC5mbG9vcih0b3RhbFNlY29uZHMgLyA2MCk7XG4gIGNvbnN0IHMgPSB0b3RhbFNlY29uZHMgJSA2MDtcbiAgcmV0dXJuIGAke219OiR7cyA8IDEwID8gJzAnIDogJyd9JHtzfWA7XG59XG5cbmV4cG9ydCBjbGFzcyBVSUNvbnRyb2xsZXIge1xuICBwcml2YXRlIHNjZW5lOiBEcmFmdGluZ1NjZW5lO1xuICBwcml2YXRlIGF1ZGlvOiBTdHVkaW9BdWRpbztcblxuICAvLyBET00gZWxlbWVudHNcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUhpbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtY29udHJvbC1oaW50JykhO1xuXG4gIHByaXZhdGUgaHVkVG9wID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10b3AnKSE7XG4gIHByaXZhdGUgaHVkQ29tbWlzc2lvbk5hbWUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbW1pc3Npb24tbmFtZScpITtcbiAgcHJpdmF0ZSBodWRTY2FsZVRleHQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjYWxlLXRleHQnKSE7XG4gIHByaXZhdGUgaHVkUmliYm9ucyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtcmliYm9ucycpITtcbiAgcHJpdmF0ZSBodWRTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIHByaXZhdGUgaHVkVGltZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRpbWVyJykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlSWNvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdtdXRlLWljb24nKSE7XG5cbiAgcHJpdmF0ZSBmZWVkYmFja0Jhbm5lciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1iYW5uZXInKSE7XG4gIHByaXZhdGUgZmVlZGJhY2tUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10aXRsZScpITtcbiAgcHJpdmF0ZSBmZWVkYmFja0RldGFpbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1kZXRhaWwnKSE7XG5cbiAgcHJpdmF0ZSBodWRCb3R0b20gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWJvdHRvbScpITtcbiAgcHJpdmF0ZSBwaGFzZUxlbmd0aFBhbmVsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLWxlbmd0aC1wYW5lbCcpITtcbiAgcHJpdmF0ZSBwaGFzZUFyZWFQYW5lbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwaGFzZS1hcmVhLXBhbmVsJykhO1xuICBwcml2YXRlIHBoYXNlUGFyYWRlUGFuZWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncGhhc2UtcGFyYWRlLXBhbmVsJykhO1xuXG4gIHByaXZhdGUgbGVuZ3RoSW5zdHJ1Y3Rpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnbGVuZ3RoLWluc3RydWN0aW9uJykhO1xuICBwcml2YXRlIHZhbFdpZHRoID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZhbC13aWR0aCcpITtcbiAgcHJpdmF0ZSB2YWxMZW5ndGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWxlbmd0aCcpITtcbiAgcHJpdmF0ZSBidG5XRGVjID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi13LWRlYycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bldJbmMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXctaW5jJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuTERlYyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbC1kZWMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5MSW5jID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sLWluYycpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkxvY2tEaW1zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1sb2NrLWRpbXMnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGFyZWFJbnN0cnVjdGlvbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdhcmVhLWluc3RydWN0aW9uJykhO1xuICBwcml2YXRlIHZhbEFyZWEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmFsLWFyZWEnKSE7XG4gIHByaXZhdGUgc2xpZGVyQXJlYSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzbGlkZXItYXJlYScpIGFzIEhUTUxJbnB1dEVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuQXJlYU0xMCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tYXJlYS1tMTAnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BcmVhTTEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFyZWEtbTEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BcmVhUDEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWFyZWEtcDEnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5BcmVhUDEwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1hcmVhLXAxMCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0bkRlbGl2ZXJQYXZpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWRlbGl2ZXItcGF2aW5nJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgcHJpdmF0ZSBjb21wbGV0ZU1vZGFsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLW1vZGFsJykhO1xuICBwcml2YXRlIGNvbXBsZXRlVGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnY29tcGxldGUtdGl0bGUnKSE7XG4gIHByaXZhdGUgY29tcGxldGVSaWJib25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NvbXBsZXRlLXJpYmJvbnMnKSE7XG4gIHByaXZhdGUgcmVjYXBTY2FsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdyZWNhcC1zY2FsZScpITtcbiAgcHJpdmF0ZSByZWNhcExlbmd0aHMgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVjYXAtbGVuZ3RocycpITtcbiAgcHJpdmF0ZSByZWNhcEFyZWEgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgncmVjYXAtYXJlYScpITtcbiAgcHJpdmF0ZSByZWNhcEJvbnVzID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3JlY2FwLWJvbnVzJykhO1xuICBwcml2YXRlIGJ0bk5leHRDb21taXNzaW9uID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1uZXh0LWNvbW1pc3Npb24nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHZpY3RvcnlNb2RhbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LW1vZGFsJykhO1xuICBwcml2YXRlIHZpY3RvcnlTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LXNjb3JlJykhO1xuICBwcml2YXRlIHZpY3RvcnlSaWJib25zID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3ZpY3RvcnktcmliYm9ucycpITtcbiAgcHJpdmF0ZSB2aWN0b3J5VGltZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd2aWN0b3J5LXRpbWUnKSE7XG4gIHByaXZhdGUgYnRuUmVzdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tcmVzdGFydCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgbGFzdFN0YXRlOiBHYW1lU3RhdGVTbmFwc2hvdCB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIHNjZW5lUmVhZHkgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogRHJhZnRpbmdTY2VuZSwgYXVkaW86IFN0dWRpb0F1ZGlvKSB7XG4gICAgdGhpcy5zY2VuZSA9IHNjZW5lO1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcblxuICAgIC8vIERldmljZS1hd2FyZSBjb250cm9sIGhpbnRcbiAgICBjb25zdCBpc1RvdWNoID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzO1xuICAgIGlmIChpc1RvdWNoKSB7XG4gICAgICB0aGlzLnRpdGxlSGludC50ZXh0Q29udGVudCA9ICdEcmFnIGJyYXNzIGhhbmRsZXMgb24gdGhlIGdyaWQgb3IgdGFwIHN0ZXBwZXJzIFx1MjAyMiAxIGNtIFx1MjE5MiBrIG0nO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnRpdGxlSGludC50ZXh0Q29udGVudCA9ICdEcmFnIGJyYXNzIGhhbmRsZXMsIGNsaWNrIHN0ZXBwZXJzLCBvciB1c2UgQXJyb3cga2V5cyArIEVudGVyJztcbiAgICB9XG5cbiAgICB0aGlzLmJpbmRDb250cm9scygpO1xuICAgIHRoaXMuYmluZFNjZW5lRXZlbnRzKCk7XG4gICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNjZW5lRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdyZWFkeScsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmVSZWFkeSA9IHRydWU7XG4gICAgICB0aGlzLmJ0blN0YXJ0LmRpc2FibGVkID0gZmFsc2U7XG4gICAgICB0aGlzLmJ0blN0YXJ0LnRleHRDb250ZW50ID0gJ09wZW4gRHJhZnRpbmcgU3R1ZGlvJztcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdzdGF0ZUNoYW5nZWQnLCAoc25hcCkgPT4ge1xuICAgICAgdGhpcy5sYXN0U3RhdGUgPSBzbmFwO1xuICAgICAgdGhpcy5yZW5kZXJTdGF0ZShzbmFwKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdmZWVkYmFjaycsIChtc2cpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyRmVlZGJhY2sobXNnKTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdjb21taXNzaW9uQ29tcGxldGUnLCAocmVzdWx0KSA9PiB7XG4gICAgICB0aGlzLnNob3dDb21wbGV0ZU1vZGFsKHJlc3VsdCk7XG4gICAgfSk7XG5cbiAgICB0aGlzLnNjZW5lLmJ1cy5vbigncG9ydGZvbGlvQ29tcGxldGUnLCAoc25hcCkgPT4ge1xuICAgICAgdGhpcy5zaG93VmljdG9yeU1vZGFsKHNuYXApO1xuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kQ29udHJvbHMoKTogdm9pZCB7XG4gICAgdGhpcy5idG5TdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICghdGhpcy5zY2VuZVJlYWR5KSByZXR1cm47XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgLy8gQWxsb3cgdGFwcGluZyBhbnl3aGVyZSBvbiB0aGUgdGl0bGUgYmFja2Ryb3AgY2FyZCBvbmNlIHJlYWR5PyBLZWVwIENUQSBleHBsaWNpdCArIEVudGVyL1NwYWNlXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnN5bmNNdXRlSWNvbigpO1xuICAgIH0pO1xuXG4gICAgLy8gUGhhc2UgMSBzdGVwcGVyc1xuICAgIHRoaXMuYnRuV0RlYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuYWRqdXN0V2lkdGgoLTEpKTtcbiAgICB0aGlzLmJ0bldJbmMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLmFkanVzdFdpZHRoKDEpKTtcbiAgICB0aGlzLmJ0bkxEZWMuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLmFkanVzdExlbmd0aCgtMSkpO1xuICAgIHRoaXMuYnRuTEluYy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuYWRqdXN0TGVuZ3RoKDEpKTtcbiAgICB0aGlzLmJ0bkxvY2tEaW1zLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5sb2NrRGltZW5zaW9ucygpKTtcblxuICAgIC8vIFBoYXNlIDIgYXJlYSBzdGVwcGVycyAmIHNsaWRlclxuICAgIHRoaXMuYnRuQXJlYU0xMC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5zY2VuZS5zZXRQYXZpbmdPcmRlcih0aGlzLmxhc3RTdGF0ZS5wYXZpbmdPcmRlciAtIDEwKTtcbiAgICB9KTtcbiAgICB0aGlzLmJ0bkFyZWFNMS5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZSkgdGhpcy5zY2VuZS5zZXRQYXZpbmdPcmRlcih0aGlzLmxhc3RTdGF0ZS5wYXZpbmdPcmRlciAtIDEpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuQXJlYVAxLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdFN0YXRlKSB0aGlzLnNjZW5lLnNldFBhdmluZ09yZGVyKHRoaXMubGFzdFN0YXRlLnBhdmluZ09yZGVyICsgMSk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5BcmVhUDEwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMubGFzdFN0YXRlKSB0aGlzLnNjZW5lLnNldFBhdmluZ09yZGVyKHRoaXMubGFzdFN0YXRlLnBhdmluZ09yZGVyICsgMTApO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyQXJlYS5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuc2NlbmUuc2V0UGF2aW5nT3JkZXIoTnVtYmVyKHRoaXMuc2xpZGVyQXJlYS52YWx1ZSkpO1xuICAgIH0pO1xuICAgIHRoaXMuYnRuRGVsaXZlclBhdmluZy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuZGVsaXZlclBhdmluZygpKTtcblxuICAgIC8vIE1vZGFsc1xuICAgIHRoaXMuYnRuTmV4dENvbW1pc3Npb24uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLm5leHRDb21taXNzaW9uKCk7XG4gICAgfSk7XG4gICAgdGhpcy5idG5SZXN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnJlc3RhcnRQb3J0Zm9saW8oKTtcbiAgICB9KTtcblxuICAgIC8vIEtleWJvYXJkIHNob3J0Y3V0c1xuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLmtleSA9PT0gJ20nIHx8IGUua2V5ID09PSAnTScpIHtcbiAgICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgICAgdGhpcy5zeW5jTXV0ZUljb24oKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAoIXRoaXMubGFzdFN0YXRlKSByZXR1cm47XG4gICAgICBpZiAodGhpcy5sYXN0U3RhdGUuc2NyZWVuID09PSAndGl0bGUnICYmIHRoaXMuc2NlbmVSZWFkeSAmJiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJykpIHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICB0aGlzLnNjZW5lLnN0YXJ0R2FtZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmxhc3RTdGF0ZS5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICBpZiAodGhpcy5sYXN0U3RhdGUucGhhc2UgPT09ICdsZW5ndGgnKSB7XG4gICAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdkJyB8fCBlLmtleSA9PT0gJ0QnKSB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICB0aGlzLnNjZW5lLmFkanVzdFdpZHRoKDEpO1xuICAgICAgICAgIH0gZWxzZSBpZiAoZS5rZXkgPT09ICdBcnJvd0xlZnQnIHx8IGUua2V5ID09PSAnYScgfHwgZS5rZXkgPT09ICdBJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5zY2VuZS5hZGp1c3RXaWR0aCgtMSk7XG4gICAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdzJyB8fCBlLmtleSA9PT0gJ1MnKSB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICB0aGlzLnNjZW5lLmFkanVzdExlbmd0aCgxKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dVcCcgfHwgZS5rZXkgPT09ICd3JyB8fCBlLmtleSA9PT0gJ1cnKSB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICB0aGlzLnNjZW5lLmFkanVzdExlbmd0aCgtMSk7XG4gICAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5zY2VuZS5sb2NrRGltZW5zaW9ucygpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLmxhc3RTdGF0ZS5waGFzZSA9PT0gJ2FyZWEnKSB7XG4gICAgICAgICAgY29uc3Qgc3RlcCA9IGUuc2hpZnRLZXkgPyAxMCA6IDE7XG4gICAgICAgICAgaWYgKGUua2V5ID09PSAnQXJyb3dSaWdodCcgfHwgZS5rZXkgPT09ICdBcnJvd1VwJyB8fCBlLmtleSA9PT0gJ2QnIHx8IGUua2V5ID09PSAndycpIHtcbiAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICAgIHRoaXMuc2NlbmUuc2V0UGF2aW5nT3JkZXIodGhpcy5sYXN0U3RhdGUucGF2aW5nT3JkZXIgKyBzdGVwKTtcbiAgICAgICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnQXJyb3dMZWZ0JyB8fCBlLmtleSA9PT0gJ0Fycm93RG93bicgfHwgZS5rZXkgPT09ICdhJyB8fCBlLmtleSA9PT0gJ3MnKSB7XG4gICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgICB0aGlzLnNjZW5lLnNldFBhdmluZ09yZGVyKHRoaXMubGFzdFN0YXRlLnBhdmluZ09yZGVyIC0gc3RlcCk7XG4gICAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0VudGVyJykge1xuICAgICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgICAgdGhpcy5zY2VuZS5kZWxpdmVyUGF2aW5nKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9IGVsc2UgaWYgKHRoaXMubGFzdFN0YXRlLnBoYXNlID09PSAnY29tcGxldGUnICYmIGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuY29tcGxldGVNb2RhbC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLm5leHRDb21taXNzaW9uKCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3luY011dGVJY29uKCk6IHZvaWQge1xuICAgIGNvbnN0IG11dGVkID0gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICAgIHRoaXMubXV0ZUljb24udGV4dENvbnRlbnQgPSBtdXRlZCA/ICdcdTI3MTUnIDogJ1x1MjY2QSc7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN0YXRlKHM6IEdhbWVTdGF0ZVNuYXBzaG90KTogdm9pZCB7XG4gICAgY29uc3QgaXNQbGF5aW5nID0gcy5zY3JlZW4gPT09ICdwbGF5aW5nJztcbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnNjcmVlbiAhPT0gJ3RpdGxlJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyk7XG4gICAgdGhpcy5odWRCb3R0b20uY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgIWlzUGxheWluZyB8fCBzLnBoYXNlID09PSAnY29tcGxldGUnKTtcblxuICAgIGlmICghaXNQbGF5aW5nKSByZXR1cm47XG5cbiAgICB0aGlzLmh1ZENvbW1pc3Npb25OYW1lLnRleHRDb250ZW50ID0gYCR7cy5jb21taXNzaW9uSW5kZXggKyAxfS8ke3MudG90YWxDb21taXNzaW9uc30gXHUyMDIyICR7cy5jb21taXNzaW9uTmFtZX1gO1xuICAgIHRoaXMuaHVkU2NhbGVUZXh0LnRleHRDb250ZW50ID0gYDEgY20gPSAke3Muc2NhbGVGYWN0b3J9IG1gO1xuICAgIHRoaXMuaHVkUmliYm9ucy50ZXh0Q29udGVudCA9IGAke3MucmliYm9uc30gLyAke3MubWF4UmliYm9uc31gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBTdHJpbmcocy5zY29yZSk7XG4gICAgdGhpcy5odWRUaW1lci50ZXh0Q29udGVudCA9IGZvcm1hdFRpbWUocy5lbGFwc2VkU2Vjb25kcyk7XG5cbiAgICAvLyBQaGFzZSBwYW5lbHNcbiAgICB0aGlzLnBoYXNlTGVuZ3RoUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5waGFzZSAhPT0gJ2xlbmd0aCcpO1xuICAgIHRoaXMucGhhc2VBcmVhUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5waGFzZSAhPT0gJ2FyZWEnKTtcbiAgICB0aGlzLnBoYXNlUGFyYWRlUGFuZWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5waGFzZSAhPT0gJ3BhcmFkZScpO1xuXG4gICAgaWYgKHMucGhhc2UgPT09ICdsZW5ndGgnKSB7XG4gICAgICB0aGlzLmxlbmd0aEluc3RydWN0aW9uLnRleHRDb250ZW50ID0gYFNjYWxlICR7cy5icFdpZHRofVx1MDBENyR7cy5icExlbmd0aH0gY20gYnkgayA9ICR7cy5zY2FsZUZhY3Rvcn1gO1xuICAgICAgdGhpcy52YWxXaWR0aC50ZXh0Q29udGVudCA9IGAke3MuY3VycmVudFdpZHRofSBtYDtcbiAgICAgIHRoaXMudmFsTGVuZ3RoLnRleHRDb250ZW50ID0gYCR7cy5jdXJyZW50TGVuZ3RofSBtYDtcbiAgICB9IGVsc2UgaWYgKHMucGhhc2UgPT09ICdhcmVhJykge1xuICAgICAgdGhpcy5hcmVhSW5zdHJ1Y3Rpb24udGV4dENvbnRlbnQgPSBgQmx1ZXByaW50OiAke3MuYnBBcmVhfSBjbVx1MDBCMiBcdTIwMjIgU2NhbGUgMSBjbSA9ICR7cy5zY2FsZUZhY3Rvcn0gbWA7XG4gICAgICB0aGlzLnZhbEFyZWEudGV4dENvbnRlbnQgPSBgJHtzLnBhdmluZ09yZGVyfSBtXHUwMEIyYDtcbiAgICAgIGNvbnN0IHNsaWRlck1heCA9IE1hdGgubWF4KDYwLCBNYXRoLmNlaWwoKHMudGFyZ2V0QXJlYSAqIDEuNCkgLyAxMCkgKiAxMCk7XG4gICAgICB0aGlzLnNsaWRlckFyZWEubWF4ID0gU3RyaW5nKHNsaWRlck1heCk7XG4gICAgICB0aGlzLnNsaWRlckFyZWEudmFsdWUgPSBTdHJpbmcoTWF0aC5taW4ocy5wYXZpbmdPcmRlciwgc2xpZGVyTWF4KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJGZWVkYmFjayhtc2c6IEZlZWRiYWNrTWVzc2FnZSB8IG51bGwpOiB2b2lkIHtcbiAgICBpZiAoIW1zZykge1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nLCAnc3VjY2VzcycsICdpbmZvJyk7XG4gICAgaWYgKG1zZy50b25lID09PSAnc3VjY2VzcycpIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnc3VjY2VzcycpO1xuICAgIGlmIChtc2cudG9uZSA9PT0gJ2luZm8nKSB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2luZm8nKTtcbiAgICB0aGlzLmZlZWRiYWNrVGl0bGUudGV4dENvbnRlbnQgPSBtc2cudGl0bGU7XG4gICAgdGhpcy5mZWVkYmFja0RldGFpbC50ZXh0Q29udGVudCA9IG1zZy5kZXRhaWw7XG4gIH1cblxuICBwcml2YXRlIHNob3dDb21wbGV0ZU1vZGFsKHJlczogQ29tbWlzc2lvblJlc3VsdCk6IHZvaWQge1xuICAgIGNvbnN0IGMgPSByZXMuY29tbWlzc2lvbjtcbiAgICBjb25zdCBicEFyZWEgPSBjLmJwV2lkdGggKiBjLmJwTGVuZ3RoO1xuICAgIGNvbnN0IGsgPSBjLnNjYWxlRmFjdG9yO1xuICAgIGNvbnN0IHJlYWxXID0gYy5icFdpZHRoICogaztcbiAgICBjb25zdCByZWFsTCA9IGMuYnBMZW5ndGggKiBrO1xuICAgIGNvbnN0IHJlYWxBcmVhID0gcmVhbFcgKiByZWFsTDtcblxuICAgIHRoaXMuY29tcGxldGVUaXRsZS50ZXh0Q29udGVudCA9IGMubmFtZTtcbiAgICB0aGlzLnJlY2FwU2NhbGUudGV4dENvbnRlbnQgPSBgMSBjbSA9ICR7a30gbSAoayA9ICR7a30pYDtcbiAgICB0aGlzLnJlY2FwTGVuZ3Rocy50ZXh0Q29udGVudCA9IGAke2MuYnBXaWR0aH1cdTAwRDcke2MuYnBMZW5ndGh9IGNtIFx1MjE5MiAke3JlYWxXfVx1MDBENyR7cmVhbEx9IG1gO1xuICAgIHRoaXMucmVjYXBBcmVhLnRleHRDb250ZW50ID0gYCR7YnBBcmVhfSBjbVx1MDBCMiBcdTAwRDcgJHtrICoga30gPSAke3JlYWxBcmVhfSBtXHUwMEIyYDtcbiAgICB0aGlzLnJlY2FwQm9udXMudGV4dENvbnRlbnQgPSBgKyR7cmVzLnNjb3JlQm9udXN9IHB0c2A7XG5cbiAgICB0aGlzLmNvbXBsZXRlUmliYm9ucy5pbm5lckhUTUwgPSAnJztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgaW1nID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnaW1nJyk7XG4gICAgICBpbWcuc3JjID0gJ2Fzc2V0cy9zcHJpdGVzL2dvbGRlbl9yaWJib24ucG5nJztcbiAgICAgIGltZy5hbHQgPSBpIDwgcmVzLnJpYmJvbnNFYXJuZWQgPyAnRWFybmVkIEdvbGRlbiBSaWJib24nIDogJ1VuZWFybmVkIFJpYmJvbic7XG4gICAgICBpbWcuY2xhc3NOYW1lID0gaSA8IHJlcy5yaWJib25zRWFybmVkID8gJ3JpYmJvbi1pbWcnIDogJ3JpYmJvbi1pbWcgdW5lYXJuZWQnO1xuICAgICAgdGhpcy5jb21wbGV0ZVJpYmJvbnMuYXBwZW5kQ2hpbGQoaW1nKTtcbiAgICB9XG5cbiAgICB0aGlzLmJ0bk5leHRDb21taXNzaW9uLnRleHRDb250ZW50ID1cbiAgICAgIGMuaWQgPCA2ID8gYE5leHQ6IENvbW1pc3Npb24gIyR7Yy5pZCArIDF9YCA6ICdWaWV3IFN0dWRpbyBQb3J0Zm9saW8nO1xuXG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLmNvbXBsZXRlTW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHNob3dWaWN0b3J5TW9kYWwoc25hcDogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICB0aGlzLnZpY3RvcnlTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhzbmFwLnNjb3JlKTtcbiAgICB0aGlzLnZpY3RvcnlSaWJib25zLnRleHRDb250ZW50ID0gYCR7c25hcC5yaWJib25zfSAvICR7c25hcC5tYXhSaWJib25zfWA7XG4gICAgdGhpcy52aWN0b3J5VGltZS50ZXh0Q29udGVudCA9IGZvcm1hdFRpbWUoc25hcC5lbGFwc2VkU2Vjb25kcyk7XG4gICAgdGhpcy52aWN0b3J5TW9kYWwuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVBQVU7QUFDZixhQUFLLE9BQU8sUUFBUTtBQUFBLE1BQ3RCO0FBYUEsZUFBUyxZQUFZLFNBQVMsT0FBTyxJQUFJLFNBQVMsTUFBTTtBQUN0RCxZQUFJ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RCxRQUFJLGFBQWEsT0FBTyxLQUFLO0FBRzdCLFVBQU0sU0FBcUI7QUFBQSxNQUN6QixJQUFJLFFBQVE7QUFDVixlQUFPLE1BQU0sWUFBWTtBQUFBLE1BQzNCO0FBQUEsTUFDQSxJQUFJLFNBQWlCO0FBQ25CLGNBQU0sSUFBSSxPQUFPO0FBQUEsTUFDbkI7QUFBQSxNQUNBLFFBQVE7QUFDTixhQUFLLE1BQU0sTUFBTSxlQUFlO0FBQUEsTUFDbEM7QUFBQSxNQUNBLFNBQVM7QUFDUCxhQUFLLE1BQU0sT0FBTyxlQUFlO0FBQUEsTUFDbkM7QUFBQSxNQUNBLFlBQVk7QUFDVixjQUFNLFVBQVU7QUFBQSxNQUNsQjtBQUFBLE1BQ0EsY0FBYyxHQUFXLEdBQVc7QUFDbEMsY0FBTSxjQUFjLEdBQUcsQ0FBQztBQUFBLE1BQzFCO0FBQUEsTUFDQSxpQkFBaUI7QUFDZixjQUFNLGVBQWU7QUFBQSxNQUN2QjtBQUFBLE1BQ0EsZUFBZSxNQUFjO0FBQzNCLGNBQU0sZUFBZSxJQUFJO0FBQUEsTUFDM0I7QUFBQSxNQUNBLGdCQUFnQjtBQUNkLGNBQU0sY0FBYztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxpQkFBaUI7QUFDZixjQUFNLGVBQWU7QUFBQSxNQUN2QjtBQUFBLElBQ0Y7QUFFQSxXQUFPLE9BQU87QUFBQSxFQUNoQjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
