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

  // ../tmp/pf-build-phaser-shim-S32kbq/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-S32kbq/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/DeskScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/events.ts
  var gameEvents = new eventemitter3_default();

  // src/scenes/DeskScene.ts
  var DeskScene = class extends import_phaser.default.Scene {
    bg;
    inkwell;
    stampSprite;
    coinStack = [];
    stampBaseX = 0;
    stampBaseY = 0;
    currentCoinCount = 0;
    boundOnStampSuccess;
    boundOnStampError;
    boundOnPromotion;
    boundOnNewShift;
    boundOnResize;
    constructor() {
      super("DeskScene");
    }
    preload() {
      this.load.image("bank_desk", "assets/backgrounds/bank_desk.png");
      this.load.image("golden_stamp", "assets/sprites/golden_stamp.png");
      this.load.image("gold_coin", "assets/sprites/gold_coin.png");
      this.load.image("brass_inkwell", "assets/sprites/brass_inkwell.png");
    }
    create() {
      this.coinStack = [];
      this.currentCoinCount = 0;
      if (!this.textures.exists("gold_sparkle")) {
        const g = this.make.graphics({ x: 0, y: 0 });
        g.fillStyle(16773560, 1);
        g.fillCircle(12, 12, 5);
        g.fillStyle(15055180, 0.9);
        g.fillRect(10, 1, 4, 22);
        g.fillRect(1, 10, 22, 4);
        g.generateTexture("gold_sparkle", 24, 24);
        g.destroy();
      }
      this.bg = this.add.image(0, 0, "bank_desk").setOrigin(0.5, 0.5).setDepth(0);
      this.inkwell = this.add.image(0, 0, "brass_inkwell").setOrigin(0.5, 0.5).setDepth(2).setAlpha(0.92);
      this.stampSprite = this.add.image(0, 0, "golden_stamp").setOrigin(0.5, 0.72).setDepth(12);
      this.tweens.add({
        targets: this.stampSprite,
        angle: { from: -3, to: 3 },
        duration: 2400,
        yoyo: true,
        repeat: -1,
        ease: "Sine.easeInOut"
      });
      this.layout(this.scale.width, this.scale.height);
      this.boundOnResize = (gameSize) => {
        this.layout(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.boundOnResize);
      this.boundOnStampSuccess = ({ totalBalancedCount }) => {
        this.playStampSuccessAnimation(totalBalancedCount);
      };
      this.boundOnStampError = () => {
        this.cameras.main.shake(180, 4e-3);
      };
      this.boundOnPromotion = () => {
        this.playPromotionCelebration();
      };
      this.boundOnNewShift = ({ quotaDone }) => {
        this.syncCoinStack(quotaDone);
      };
      gameEvents.on("desk:stamp-success", this.boundOnStampSuccess);
      gameEvents.on("desk:stamp-error", this.boundOnStampError);
      gameEvents.on("desk:promotion", this.boundOnPromotion);
      gameEvents.on("desk:new-shift", this.boundOnNewShift);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.boundOnResize);
        gameEvents.off("desk:stamp-success", this.boundOnStampSuccess);
        gameEvents.off("desk:stamp-error", this.boundOnStampError);
        gameEvents.off("desk:promotion", this.boundOnPromotion);
        gameEvents.off("desk:new-shift", this.boundOnNewShift);
      });
    }
    layout(w, h) {
      if (!this.bg) return;
      const tex = this.textures.get("bank_desk").getSourceImage();
      const texW = tex?.width || 2048;
      const texH = tex?.height || 1024;
      const coverScale = Math.max(w / texW, h / texH);
      this.bg.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
      const minDim = Math.min(w, h);
      const propScale = import_phaser.default.Math.Clamp(minDim / 760, 0.45, 1);
      this.inkwell.setPosition(w - 72 * propScale, 92 * propScale).setScale(0.32 * propScale);
      this.stampBaseX = w - 68 * propScale;
      this.stampBaseY = h - 70 * propScale;
      this.stampSprite.setPosition(this.stampBaseX, this.stampBaseY).setScale(0.38 * propScale);
      this.repositionCoinStack(w, h, propScale);
    }
    syncCoinStack(count) {
      this.currentCoinCount = Math.min(count, 10);
      while (this.coinStack.length > this.currentCoinCount) {
        const c = this.coinStack.pop();
        c?.destroy();
      }
      while (this.coinStack.length < this.currentCoinCount) {
        const coin = this.add.image(0, 0, "gold_coin").setDepth(4 + this.coinStack.length);
        this.coinStack.push(coin);
      }
      const minDim = Math.min(this.scale.width, this.scale.height);
      const propScale = import_phaser.default.Math.Clamp(minDim / 760, 0.45, 1);
      this.repositionCoinStack(this.scale.width, this.scale.height, propScale);
    }
    repositionCoinStack(w, h, propScale) {
      const baseX = 56 * propScale;
      const baseY = h - 56 * propScale;
      this.coinStack.forEach((coin, i) => {
        const jitterX = (i % 2 === 0 ? -3 : 3) * propScale;
        coin.setPosition(baseX + jitterX, baseY - i * 8 * propScale).setScale(0.24 * propScale);
      });
    }
    playStampSuccessAnimation(totalBalancedCount) {
      const w = this.scale.width;
      const h = this.scale.height;
      const targetX = w * 0.36;
      const targetY = h * 0.62;
      const minDim = Math.min(w, h);
      const propScale = import_phaser.default.Math.Clamp(minDim / 760, 0.45, 1);
      const restScale = 0.38 * propScale;
      this.tweens.killTweensOf(this.stampSprite);
      this.stampSprite.setAngle(-8);
      this.tweens.chain({
        targets: this.stampSprite,
        tweens: [
          {
            x: targetX,
            y: targetY - 40,
            scale: restScale * 1.25,
            duration: 150,
            ease: "Cubic.easeOut"
          },
          {
            y: targetY,
            scale: restScale * 0.92,
            duration: 75,
            ease: "Cubic.easeIn",
            onComplete: () => {
              this.spawnGoldenInkBurst(targetX, targetY);
              this.syncCoinStack(totalBalancedCount);
              this.cameras.main.shake(90, 25e-4);
            }
          },
          {
            y: targetY - 26,
            scale: restScale * 1.08,
            duration: 130,
            ease: "Back.easeOut"
          },
          {
            x: this.stampBaseX,
            y: this.stampBaseY,
            scale: restScale,
            angle: 0,
            duration: 280,
            ease: "Cubic.easeInOut"
          }
        ]
      });
    }
    spawnGoldenInkBurst(x, y) {
      const ring = this.add.circle(x, y, 22, 15911244, 0.42).setDepth(11);
      ring.setStrokeStyle(4, 16771481, 0.95);
      this.tweens.add({
        targets: ring,
        scale: 3.4,
        alpha: 0,
        duration: 460,
        ease: "Cubic.easeOut",
        onComplete: () => ring.destroy()
      });
      const sparkles = this.add.particles(x, y, "gold_sparkle", {
        speed: { min: 90, max: 260 },
        angle: { min: 0, max: 360 },
        scale: { start: 1.1, end: 0 },
        alpha: { start: 1, end: 0 },
        lifespan: { min: 450, max: 850 },
        gravityY: 160,
        tint: [16773810, 15187554, 13212219, 8570010],
        emitting: false
      });
      sparkles.setDepth(15);
      sparkles.explode(26);
      const coins = this.add.particles(x, y, "gold_coin", {
        speed: { min: 110, max: 240 },
        angle: { min: 210, max: 330 },
        scale: { start: 0.16, end: 0.08 },
        rotate: { min: -180, max: 180 },
        alpha: { start: 1, end: 0 },
        lifespan: 750,
        gravityY: 360,
        emitting: false
      });
      coins.setDepth(14);
      coins.explode(7);
      this.time.delayedCall(950, () => {
        sparkles.destroy();
        coins.destroy();
      });
    }
    playPromotionCelebration() {
      const w = this.scale.width;
      const h = this.scale.height;
      const confetti = this.add.particles(w * 0.5, h * 0.25, "gold_sparkle", {
        x: { min: -w * 0.35, max: w * 0.35 },
        speedY: { min: -180, max: 60 },
        speedX: { min: -140, max: 140 },
        scale: { start: 1.25, end: 0.2 },
        alpha: { start: 1, end: 0 },
        lifespan: 1400,
        gravityY: 220,
        tint: [16773810, 15187554, 8570010, 16183264],
        emitting: false
      });
      confetti.setDepth(20);
      confetti.explode(56);
      const coinShower = this.add.particles(w * 0.5, h * 0.2, "gold_coin", {
        x: { min: -w * 0.3, max: w * 0.3 },
        speedY: { min: -140, max: 40 },
        speedX: { min: -120, max: 120 },
        scale: { start: 0.2, end: 0.12 },
        rotate: { min: -240, max: 240 },
        alpha: { start: 1, end: 0 },
        lifespan: 1300,
        gravityY: 380,
        emitting: false
      });
      coinShower.setDepth(19);
      coinShower.explode(16);
      this.time.delayedCall(1550, () => {
        confetti.destroy();
        coinShower.destroy();
      });
    }
  };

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
    bgm_lounge: "assets/audio/bgm_lounge.mp3",
    dial_click: "assets/audio/dial_click.wav",
    coin_clink: "assets/audio/coin_clink.wav",
    stamp_success: "assets/audio/stamp_success.wav",
    ledger_error: "assets/audio/ledger_error.wav",
    promotion_fanfare: "assets/audio/promotion_fanfare.wav",
    paper_slide: "assets/audio/paper_slide.wav",
    clock_tick: "assets/audio/clock_tick.wav"
  };
  var BankAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "brass_ledger_audit_muted",
        defaultSfxMinGapMs: 35
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.mgr.load(TRACKS);
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm_lounge", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      this.mgr.unlock();
      const muted = this.mgr.toggleMute();
      if (!muted && !this.bgmStarted) {
        this.unlockAndStartBgm();
      }
      return muted;
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var bankAudio = new BankAudio();

  // src/puzzles.ts
  var PRINCIPAL_STEPS = [100, 200, 250, 300, 400, 500, 600, 800, 1e3, 1200, 1500, 2e3];
  var RATE_STEPS = [2, 3, 4, 5, 6, 8, 10, 12];
  var TIME_YEAR_STEPS = [0.25, 0.5, 0.75, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 9, 12];
  var RANKS = [
    { day: 1, title: "Junior Auditor", quota: 4, shiftSeconds: 135 },
    { day: 2, title: "Senior Teller", quota: 5, shiftSeconds: 150 },
    { day: 3, title: "Vault Examiner", quota: 6, shiftSeconds: 165 },
    { day: 4, title: "Chief Auditor", quota: 6, shiftSeconds: 165 },
    { day: 5, title: "Master Comptroller", quota: 7, shiftSeconds: 180 }
  ];
  function getRankForDay(day) {
    const idx = Math.max(0, Math.min(day - 1, RANKS.length - 1));
    const base = RANKS[idx];
    if (day <= RANKS.length) return base;
    return {
      day,
      title: "Master Comptroller",
      quota: 7,
      shiftSeconds: 180
    };
  }
  function getNextRankTitle(day) {
    const next = getRankForDay(day + 1);
    return next.title;
  }
  var LECTURE_LINES = [
    `"Five o'clock already, Junior! The civic vault ledgers must balance before the brass bell rings. Check your month-to-year conversions and try today's shift again\u2014no mark on your record!"`,
    '"Closing time! Remember: 6 months is 0.5 years, and percent error always divides by the Actual vault figure. Dust off your brass dials and give it another go!"',
    `"The brass clock waits for no banker! Take a steady breath, read whether the certificate asks for Interest or Total Balance, and re-open today's shift."`
  ];
  var PROMOTION_LINES = [
    '"Splendid ledger work! Every savings certificate and vault check balanced to the penny before closing time."',
    '"Crisp arithmetic and steady brass dials! The Civic Credit Union Board is proud to advance your standing."',
    `"Not a single misplaced decimal in the vault! You've earned your golden seal and a well-deserved promotion."`
  ];
  var INTEREST_TEMPLATES = [
    {
      badge: "SAVINGS CERTIFICATE",
      title: "Youth Savings Certificate",
      promptInterest: "A young saver opens a civic certificate. Dial P, r, and t (in years) to find the Simple Interest earned.",
      promptTotal: "A youth certificate reaches maturity. Dial P, r, and t (in years) and stamp the Total Balance (P + I)."
    },
    {
      badge: "MICRO-LOAN LEDGER",
      title: "Neighborhood Micro-Loan",
      promptInterest: "A local bakery takes a short-term civic micro-loan. Calculate the exact Simple Interest owed.",
      promptTotal: "A corner bookshop repays its micro-loan in full. Compute the Total Repayment (P + I)."
    },
    {
      badge: "CIVIC BOND",
      title: "Library Expansion Bond",
      promptInterest: "A community member invests in a municipal bond. Determine the Simple Interest accrued.",
      promptTotal: "The civic library bond matures today. Stamp the Total Payout (P + I) on the ledger."
    }
  ];
  var TIME_SPECS = [
    { years: 1, display: "1 year", isMonths: false, minDay: 1 },
    { years: 2, display: "2 years", isMonths: false, minDay: 1 },
    { years: 3, display: "3 years", isMonths: false, minDay: 1 },
    { years: 0.5, display: "6 months", isMonths: true, rawMonths: 6, minDay: 1 },
    { years: 1.5, display: "18 months", isMonths: true, rawMonths: 18, minDay: 1 },
    { years: 0.25, display: "3 months", isMonths: true, rawMonths: 3, minDay: 2 },
    { years: 0.75, display: "9 months", isMonths: true, rawMonths: 9, minDay: 2 },
    { years: 2.5, display: "30 months", isMonths: true, rawMonths: 30, minDay: 2 },
    { years: 4, display: "4 years", isMonths: false, minDay: 2 },
    { years: 5, display: "5 years", isMonths: false, minDay: 3 }
  ];
  var ERROR_SCENARIOS = [
    { title: "Gold Coin Tray Audit", prompt: "Compare the teller estimate against the actual vault coin count.", unit: "coins", actual: 50, estimate: 45, errorPct: 10, minDay: 1 },
    { title: "Daily Deposit Forecast", prompt: "Audit the branch manager estimate against actual closing deposits.", unit: "$", actual: 200, estimate: 190, errorPct: 5, minDay: 1 },
    { title: "Youth Vault Yield Check", prompt: "Find the percent error between the projected and actual vault yield.", unit: "$", actual: 500, estimate: 480, errorPct: 4, minDay: 1 },
    { title: "Silver Roll Inventory", prompt: "Verify the percent error in this morning coin roll estimate.", unit: "coins", actual: 40, estimate: 46, errorPct: 15, minDay: 1 },
    { title: "Bond Reserve Audit", prompt: "Audit the estimated bond reserve against the actual counted reserve.", unit: "$", actual: 250, estimate: 220, errorPct: 12, minDay: 1 },
    { title: "Branch Cash Drawer Check", prompt: "Compute the percent error between estimated and actual drawer cash.", unit: "$", actual: 400, estimate: 432, errorPct: 8, minDay: 2 },
    { title: "Micro-Loan Collection Audit", prompt: "Check the percent error of the weekly repayment forecast.", unit: "$", actual: 800, estimate: 700, errorPct: 12.5, minDay: 2 },
    { title: "Vault Bullion Weigh-In", prompt: "Calculate the percent error between estimated and actual gold coins.", unit: "coins", actual: 80, estimate: 64, errorPct: 20, minDay: 2 },
    { title: "Quarterly Dividend Audit", prompt: "Determine the percent error in the quarterly dividend estimate.", unit: "$", actual: 160, estimate: 156, errorPct: 2.5, minDay: 3 },
    { title: "Civic Treasury Count", prompt: "Audit the estimated treasury balance against the verified actual balance.", unit: "$", actual: 320, estimate: 400, errorPct: 25, minDay: 3 },
    { title: "Savings Club Tally", prompt: "Compute the percent error in the student savings club estimate.", unit: "$", actual: 120, estimate: 111, errorPct: 7.5, minDay: 3 },
    { title: "Safe Deposit Fee Audit", prompt: "Calculate the percent error for the monthly vault fee projection.", unit: "$", actual: 200, estimate: 235, errorPct: 17.5, minDay: 2 }
  ];
  var ticketSeq = 101;
  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function roundMoney(val) {
    return Math.round(val * 100) / 100;
  }
  function formatMoney(val) {
    const rounded = roundMoney(val);
    const isWhole = Math.abs(rounded - Math.round(rounded)) < 1e-3;
    return isWhole ? `$${Math.round(rounded).toLocaleString("en-US")}` : `$${rounded.toFixed(2)}`;
  }
  function formatUnitVal(val, unit) {
    if (unit === "$") return formatMoney(val);
    return `${val} ${unit}`;
  }
  function generateSimpleInterestTicket(day, forceMonths) {
    const eligibleTimes = TIME_SPECS.filter((t) => t.minDay <= day && (forceMonths ? t.isMonths : true));
    const timeSpec = pickRandom(eligibleTimes.length > 0 ? eligibleTimes : TIME_SPECS.slice(0, 4));
    const principalPool = day === 1 ? [100, 200, 400, 500, 600, 800, 1e3] : PRINCIPAL_STEPS;
    const ratePool = day === 1 ? [2, 4, 5, 6, 8, 10] : RATE_STEPS;
    let principal = 400;
    let ratePct = 5;
    for (let tries = 0; tries < 25; tries++) {
      const p = pickRandom(principalPool);
      const r = pickRandom(ratePool);
      const interest = p * (r / 100) * timeSpec.years;
      if (Math.abs(interest * 2 - Math.round(interest * 2)) < 1e-4 && interest >= 2) {
        principal = p;
        ratePct = r;
        break;
      }
    }
    const expectedInterest = roundMoney(principal * (ratePct / 100) * timeSpec.years);
    const targetType = day === 1 ? "interest" : Math.random() < 0.42 ? "total" : "interest";
    const expectedAnswer = targetType === "total" ? roundMoney(principal + expectedInterest) : expectedInterest;
    const tpl = pickRandom(INTEREST_TEMPLATES);
    const id = `#CV-${ticketSeq++}`;
    return {
      kind: "interest",
      id,
      badge: tpl.badge,
      title: tpl.title,
      prompt: targetType === "total" ? tpl.promptTotal : tpl.promptInterest,
      principal,
      ratePct,
      timeYears: timeSpec.years,
      timeDisplay: timeSpec.display,
      isMonths: timeSpec.isMonths,
      rawMonths: timeSpec.rawMonths,
      targetType,
      expectedInterest,
      expectedAnswer
    };
  }
  function generatePercentErrorTicket(day) {
    const eligible = ERROR_SCENARIOS.filter((s2) => s2.minDay <= day);
    const s = pickRandom(eligible.length > 0 ? eligible : ERROR_SCENARIOS.slice(0, 5));
    const id = `#VA-${ticketSeq++}`;
    return {
      kind: "error",
      id,
      badge: "VAULT AUDIT CHECK",
      title: s.title,
      prompt: s.prompt,
      itemUnit: s.unit,
      estimate: s.estimate,
      actual: s.actual,
      expectedErrorPct: s.errorPct
    };
  }
  function buildShiftQueue(day, mode, quota) {
    const queue = [];
    for (let i = 0; i < quota + 2; i++) {
      if (mode === "interest") {
        queue.push(generateSimpleInterestTicket(day, i % 2 === 1));
      } else if (mode === "error") {
        queue.push(generatePercentErrorTicket(day));
      } else {
        if (i % 3 === 2) {
          queue.push(generatePercentErrorTicket(day));
        } else {
          queue.push(generateSimpleInterestTicket(day, i % 3 === 1));
        }
      }
    }
    return queue;
  }

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highestDay: 1,
    bestRank: "Junior Auditor",
    lifetimeBalanced: 0,
    lifetimeTickets: 0,
    highScore: 0
  };
  function qs(id) {
    const el = document.getElementById(id);
    if (!el) throw new Error(`Missing required element #${id}`);
    return el;
  }
  var BrassLedgerGame = class {
    phaserGame;
    saveData = structuredClone(DEFAULT_SAVE);
    screen = "title";
    mode = "mixed";
    paused = false;
    day = 1;
    rank = "Junior Auditor";
    quotaDone = 0;
    quotaTarget = 4;
    shiftDuration = 135;
    timeRemaining = 135;
    score = 0;
    // Balanced dollar/vault total for this shift
    attempts = 0;
    correctCount = 0;
    lastTickSecond = -1;
    ticketQueue = [];
    currentTicket = null;
    stampLocked = false;
    // Dial states
    pIndex = 1;
    rIndex = 2;
    tIndex = 3;
    targetToggle = "interest";
    errValue = 10;
    // DOM refs
    hudBar = qs("hud-bar");
    deskWorkspace = qs("desk-workspace");
    titleOverlay = qs("title-overlay");
    resultOverlay = qs("result-overlay");
    hudDay = qs("hud-day");
    hudRank = qs("hud-rank");
    hudQuotaText = qs("hud-quota-text");
    hudQuotaFill = qs("hud-quota-fill");
    hudScore = qs("hud-score");
    hudClockPlate = qs("hud-clock-plate");
    hudClock = qs("hud-clock");
    hudTimerSec = qs("hud-timer-sec");
    btnMute = qs("btn-mute");
    ledgerCard = document.querySelector(".ledger-card");
    ticketBadge = qs("ticket-badge");
    ticketNumber = qs("ticket-number");
    ticketTitle = qs("ticket-title");
    ticketPrompt = qs("ticket-prompt");
    ticketTerms = qs("ticket-terms");
    ticketAskValue = qs("ticket-ask-value");
    feedbackBanner = qs("feedback-banner");
    feedbackTitle = qs("feedback-title");
    feedbackDetail = qs("feedback-detail");
    stampSeal = qs("stamp-seal");
    stampSealAmount = qs("stamp-seal-amount");
    panelInterest = qs("panel-interest");
    panelError = qs("panel-error");
    sliderP = qs("slider-p");
    sliderR = qs("slider-r");
    sliderT = qs("slider-t");
    valP = qs("val-p");
    valR = qs("val-r");
    valT = qs("val-t");
    timelineRateNote = qs("timeline-rate-note");
    timelineTicks = qs("timeline-ticks");
    timelineFill = qs("timeline-fill");
    toggleInterest = qs("toggle-interest");
    toggleTotal = qs("toggle-total");
    outputReadoutLabel = qs("output-readout-label");
    outputReadoutVal = qs("output-readout-val");
    btnFormulaHint = qs("btn-formula-hint");
    errorFormulaBox = qs("error-formula-box");
    barEstimate = qs("bar-estimate");
    barActual = qs("bar-actual");
    compareEstVal = qs("compare-est-val");
    compareActVal = qs("compare-act-val");
    compareDiffVal = qs("compare-diff-val");
    sliderErr = qs("slider-err");
    valErr = qs("val-err");
    btnStamp = qs("btn-stamp");
    btnStart = qs("btn-start");
    titleStats = qs("title-stats");
    statBestRank = qs("stat-best-rank");
    statLifetime = qs("stat-lifetime");
    controlsHint = qs("controls-hint");
    resultPortraitProud = qs("result-portrait-proud");
    resultPortraitStern = qs("result-portrait-stern");
    resultKicker = qs("result-kicker");
    resultHeading = qs("result-heading");
    resultDialogue = qs("result-dialogue");
    resultTickets = qs("result-tickets");
    resultTotal = qs("result-total");
    resultAccuracy = qs("result-accuracy");
    btnResultPrimary = qs("btn-result-primary");
    btnResultTitle = qs("btn-result-title");
    lastRafTime = 0;
    async boot() {
      await document.fonts.ready.catch(() => {
      });
      this.phaserGame = new import_phaser2.default.Game({
        type: import_phaser2.default.AUTO,
        parent: "game-root",
        width: window.innerWidth,
        height: window.innerHeight,
        backgroundColor: "#2f1b10",
        scale: {
          mode: import_phaser2.default.Scale.RESIZE,
          autoCenter: import_phaser2.default.Scale.NO_CENTER
        },
        render: {
          antialias: true,
          mipmapFilter: "LINEAR_MIPMAP_LINEAR"
        },
        scene: [DeskScene]
      });
      const canvas = this.phaserGame.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
        });
      }
      if (window.matchMedia("(pointer: coarse)").matches) {
        this.controlsHint.textContent = "Tap or drag the brass dials, then tap Stamp Ledger";
      }
      this.bindUI();
      this.registerWindowHandle();
      await Promise.all([this.hydrateSave(), bankAudio.init()]);
      this.updateMuteButton();
      registerAutoSave(() => ({
        brass_ledger_save: this.saveData,
        high_score: this.saveData.highScore
      }));
      this.lastRafTime = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.1, Math.max(0, (now - this.lastRafTime) / 1e3));
        this.lastRafTime = now;
        if (!this.paused && this.screen === "playing") {
          this.stepSimulation(dt);
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
    async hydrateSave() {
      try {
        const raw = await loadState("brass_ledger_save", DEFAULT_SAVE);
        if (raw && typeof raw === "object") {
          this.saveData = {
            ...structuredClone(DEFAULT_SAVE),
            ...raw,
            highestDay: Number.isFinite(raw.highestDay) ? Math.max(1, raw.highestDay) : 1,
            lifetimeBalanced: Number.isFinite(raw.lifetimeBalanced) ? Math.max(0, raw.lifetimeBalanced) : 0,
            lifetimeTickets: Number.isFinite(raw.lifetimeTickets) ? Math.max(0, raw.lifetimeTickets) : 0,
            highScore: Number.isFinite(raw.highScore) ? Math.max(0, raw.highScore) : 0,
            bestRank: typeof raw.bestRank === "string" && raw.bestRank ? raw.bestRank : "Junior Auditor"
          };
        }
      } catch {
        this.saveData = structuredClone(DEFAULT_SAVE);
      }
      this.refreshTitleStats();
    }
    refreshTitleStats() {
      if (this.saveData.lifetimeTickets > 0) {
        this.titleStats.classList.remove("hidden");
        this.statBestRank.textContent = this.saveData.bestRank;
        this.statLifetime.textContent = formatMoney(this.saveData.lifetimeBalanced);
      } else {
        this.titleStats.classList.add("hidden");
      }
    }
    bindUI() {
      document.querySelectorAll(".mode-pill").forEach((btn) => {
        btn.addEventListener("click", () => {
          bankAudio.unlockAndStartBgm();
          bankAudio.play("dial_click");
          const m = btn.dataset.mode;
          if (!m) return;
          this.mode = m;
          document.querySelectorAll(".mode-pill").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
        });
      });
      this.btnStart.addEventListener("click", () => {
        bankAudio.unlockAndStartBgm();
        bankAudio.play("paper_slide");
        this.startShift(this.day);
      });
      this.btnMute.addEventListener("click", () => {
        bankAudio.toggleMute();
        this.updateMuteButton();
      });
      this.sliderP.addEventListener("input", () => {
        this.pIndex = Number(this.sliderP.value);
        bankAudio.play("dial_click", { jitter: 0.08 });
        this.updateInterestConsole();
      });
      this.sliderR.addEventListener("input", () => {
        this.rIndex = Number(this.sliderR.value);
        bankAudio.play("dial_click", { jitter: 0.08 });
        this.updateInterestConsole();
      });
      this.sliderT.addEventListener("input", () => {
        this.tIndex = Number(this.sliderT.value);
        bankAudio.play("dial_click", { jitter: 0.08 });
        this.updateInterestConsole();
      });
      this.sliderErr.addEventListener("input", () => {
        this.errValue = Number(this.sliderErr.value);
        bankAudio.play("dial_click", { jitter: 0.08 });
        this.updateErrorConsole();
      });
      document.querySelectorAll(".step-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const dial = btn.dataset.dial;
          const dir = Number(btn.dataset.dir || "0");
          bankAudio.play("dial_click", { jitter: 0.06 });
          if (dial === "p") {
            this.pIndex = import_phaser2.default.Math.Clamp(this.pIndex + dir, 0, PRINCIPAL_STEPS.length - 1);
            this.sliderP.value = String(this.pIndex);
            this.updateInterestConsole();
          } else if (dial === "r") {
            this.rIndex = import_phaser2.default.Math.Clamp(this.rIndex + dir, 0, RATE_STEPS.length - 1);
            this.sliderR.value = String(this.rIndex);
            this.updateInterestConsole();
          } else if (dial === "t") {
            this.tIndex = import_phaser2.default.Math.Clamp(this.tIndex + dir, 0, TIME_YEAR_STEPS.length - 1);
            this.sliderT.value = String(this.tIndex);
            this.updateInterestConsole();
          } else if (dial === "err") {
            this.errValue = Math.round(import_phaser2.default.Math.Clamp(this.errValue + dir, 0, 50) * 2) / 2;
            this.sliderErr.value = String(this.errValue);
            this.updateErrorConsole();
          }
        });
      });
      this.toggleInterest.addEventListener("click", () => {
        this.targetToggle = "interest";
        bankAudio.play("dial_click");
        this.updateInterestConsole();
      });
      this.toggleTotal.addEventListener("click", () => {
        this.targetToggle = "total";
        bankAudio.play("dial_click");
        this.updateInterestConsole();
      });
      this.btnFormulaHint.addEventListener("click", () => {
        bankAudio.play("dial_click");
        const hidden = this.errorFormulaBox.classList.toggle("hidden");
        this.btnFormulaHint.textContent = hidden ? "Show Formula" : "Hide Formula";
      });
      this.btnStamp.addEventListener("click", () => {
        this.handleStampSubmit();
      });
      this.btnResultPrimary.addEventListener("click", () => {
        bankAudio.play("paper_slide");
        if (this.screen === "promotion") {
          this.startShift(this.day + 1);
        } else {
          this.startShift(this.day);
        }
      });
      this.btnResultTitle.addEventListener("click", () => {
        bankAudio.play("dial_click");
        this.showTitle();
      });
      window.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          if (this.screen === "title") {
            bankAudio.unlockAndStartBgm();
            this.startShift(this.day);
          } else if (this.screen === "playing" && !this.stampLocked) {
            this.handleStampSubmit();
          } else if (this.screen === "promotion" || this.screen === "lecture") {
            this.btnResultPrimary.click();
          }
        } else if (e.key === "m" || e.key === "M") {
          bankAudio.toggleMute();
          this.updateMuteButton();
        }
      });
    }
    updateMuteButton() {
      const muted = bankAudio.isMuted();
      this.btnMute.classList.toggle("muted", muted);
      this.btnMute.setAttribute("aria-pressed", String(muted));
    }
    showTitle() {
      this.screen = "title";
      this.hudBar.classList.add("hidden");
      this.deskWorkspace.classList.add("hidden");
      this.resultOverlay.classList.add("hidden");
      this.titleOverlay.classList.remove("hidden");
      this.refreshTitleStats();
    }
    startShift(day = 1) {
      const info = getRankForDay(day);
      this.day = day;
      this.rank = info.title;
      this.quotaTarget = info.quota;
      this.quotaDone = 0;
      this.shiftDuration = info.shiftSeconds;
      this.timeRemaining = info.shiftSeconds;
      this.score = 0;
      this.attempts = 0;
      this.correctCount = 0;
      this.lastTickSecond = -1;
      this.stampLocked = false;
      this.screen = "playing";
      this.ticketQueue = buildShiftQueue(this.day, this.mode, this.quotaTarget);
      this.titleOverlay.classList.add("hidden");
      this.resultOverlay.classList.add("hidden");
      this.hudBar.classList.remove("hidden");
      this.deskWorkspace.classList.remove("hidden");
      gameEvents.emit("desk:new-shift", { quotaDone: 0 });
      this.updateHud();
      this.loadNextTicket();
    }
    loadNextTicket() {
      if (this.ticketQueue.length === 0) {
        this.ticketQueue = buildShiftQueue(this.day, this.mode, 3);
      }
      this.currentTicket = this.ticketQueue.shift() || null;
      this.stampLocked = false;
      this.btnStamp.disabled = false;
      this.feedbackBanner.classList.add("hidden");
      this.stampSeal.classList.add("hidden");
      this.ledgerCard.classList.remove("slide-in", "shake");
      void this.ledgerCard.offsetWidth;
      this.ledgerCard.classList.add("slide-in");
      if (!this.currentTicket) return;
      this.ticketNumber.textContent = this.currentTicket.id;
      this.ticketTitle.textContent = this.currentTicket.title;
      this.ticketPrompt.textContent = this.currentTicket.prompt;
      this.ticketBadge.textContent = this.currentTicket.badge;
      if (this.currentTicket.kind === "interest") {
        this.ticketBadge.classList.remove("audit");
        const t = this.currentTicket;
        this.ticketTerms.innerHTML = `
        <div class="term-row">
          <span class="term-key">Principal (P)</span>
          <span class="term-val">${formatMoney(t.principal)}</span>
        </div>
        <div class="term-row">
          <span class="term-key">Annual Simple Rate (r)</span>
          <span class="term-val">${t.ratePct}%</span>
        </div>
        <div class="term-row">
          <span class="term-key">Term Length</span>
          <span class="term-val ${t.isMonths ? "highlight-months" : ""}">${t.timeDisplay}</span>
        </div>
      `;
        this.ticketAskValue.textContent = t.targetType === "total" ? "Total Balance (P + I)" : "Interest Earned (I)";
        this.pIndex = 1;
        this.rIndex = 2;
        this.tIndex = 3;
        this.targetToggle = "interest";
        this.sliderP.value = String(this.pIndex);
        this.sliderR.value = String(this.rIndex);
        this.sliderT.value = String(this.tIndex);
        this.panelError.classList.add("hidden");
        this.panelInterest.classList.remove("hidden");
        this.updateInterestConsole();
      } else {
        this.ticketBadge.classList.add("audit");
        const e = this.currentTicket;
        this.ticketTerms.innerHTML = `
        <div class="term-row">
          <span class="term-key">Estimated Vault Figure</span>
          <span class="term-val">${formatUnitVal(e.estimate, e.itemUnit)}</span>
        </div>
        <div class="term-row">
          <span class="term-key">Actual Verified Figure</span>
          <span class="term-val">${formatUnitVal(e.actual, e.itemUnit)}</span>
        </div>
      `;
        this.ticketAskValue.textContent = "Percent Error (%)";
        this.errValue = 10;
        this.sliderErr.value = "10";
        this.errorFormulaBox.classList.add("hidden");
        this.btnFormulaHint.textContent = "Show Formula";
        this.panelInterest.classList.add("hidden");
        this.panelError.classList.remove("hidden");
        this.updateErrorConsole();
      }
    }
    updateInterestConsole() {
      const p = PRINCIPAL_STEPS[this.pIndex];
      const rPct = RATE_STEPS[this.rIndex];
      const tYr = TIME_YEAR_STEPS[this.tIndex];
      const rDec = rPct / 100;
      const annualInterest = roundMoney(p * rDec);
      const interest = roundMoney(p * rDec * tYr);
      const total = roundMoney(p + interest);
      this.valP.textContent = formatMoney(p);
      this.valR.textContent = `${rPct}% (${rDec.toFixed(2)})`;
      const monthsEquiv = Math.round(tYr * 12);
      this.valT.textContent = tYr < 1 ? `${tYr} yr (${monthsEquiv} mo)` : `${tYr} ${tYr === 1 ? "yr" : "yrs"}`;
      this.timelineRateNote.textContent = `${formatMoney(annualInterest)} / yr`;
      const pctFill = import_phaser2.default.Math.Clamp(tYr / 5 * 100, 5, 100);
      this.timelineFill.style.width = `${pctFill}%`;
      const midT = Math.round(tYr / 2 * 100) / 100;
      const midInt = roundMoney(interest / 2);
      this.timelineTicks.innerHTML = `
      <span>0 yr ($0)</span>
      <span>${midT} yr (${formatMoney(midInt)})</span>
      <span>${tYr} yr (${formatMoney(interest)})</span>
    `;
      this.toggleInterest.classList.toggle("active", this.targetToggle === "interest");
      this.toggleTotal.classList.toggle("active", this.targetToggle === "total");
      if (this.targetToggle === "total") {
        this.outputReadoutLabel.textContent = "TOTAL BALANCE (P + I)";
        this.outputReadoutVal.textContent = formatMoney(total);
      } else {
        this.outputReadoutLabel.textContent = "COMPUTED INTEREST (I)";
        this.outputReadoutVal.textContent = formatMoney(interest);
      }
    }
    updateErrorConsole() {
      if (!this.currentTicket || this.currentTicket.kind !== "error") return;
      const e = this.currentTicket;
      const maxVal = Math.max(e.estimate, e.actual, 1);
      this.barEstimate.style.width = `${Math.round(e.estimate / maxVal * 100)}%`;
      this.barActual.style.width = `${Math.round(e.actual / maxVal * 100)}%`;
      this.compareEstVal.textContent = formatUnitVal(e.estimate, e.itemUnit);
      this.compareActVal.textContent = formatUnitVal(e.actual, e.itemUnit);
      this.compareDiffVal.textContent = formatUnitVal(Math.abs(e.actual - e.estimate), e.itemUnit);
      const pctStr = Number.isInteger(this.errValue) ? `${this.errValue}%` : `${this.errValue.toFixed(1)}%`;
      this.valErr.textContent = pctStr;
    }
    handleStampSubmit() {
      if (this.screen !== "playing" || !this.currentTicket || this.stampLocked) return;
      this.attempts++;
      if (this.currentTicket.kind === "interest") {
        const t = this.currentTicket;
        const p = PRINCIPAL_STEPS[this.pIndex];
        const rPct = RATE_STEPS[this.rIndex];
        const tYr = TIME_YEAR_STEPS[this.tIndex];
        const interest = roundMoney(p * (rPct / 100) * tYr);
        const computed = this.targetToggle === "total" ? roundMoney(p + interest) : interest;
        const exactMatch = p === t.principal && rPct === t.ratePct && Math.abs(tYr - t.timeYears) < 1e-3 && this.targetToggle === t.targetType;
        if (exactMatch) {
          this.onTicketSuccess(formatMoney(computed), Math.max(25, Math.round(t.expectedInterest + 20)));
        } else {
          let title = "Ledger Misbalanced";
          let detail = "Check each dial against the certificate terms.";
          if (t.isMonths && t.rawMonths && Math.abs(tYr - t.rawMonths) < 0.01) {
            title = "Time Conversion Error!";
            detail = `Convert months to years: ${t.rawMonths} months \xF7 12 = ${t.timeYears} years (not ${t.rawMonths} years).`;
          } else if (Math.abs(tYr - t.timeYears) >= 1e-3) {
            title = "Check Time (t in years)";
            detail = t.isMonths && t.rawMonths ? `${t.timeDisplay} equals ${t.rawMonths} \xF7 12 = ${t.timeYears} years.` : `Dial Time (t) to ${t.timeYears} ${t.timeYears === 1 ? "year" : "years"}.`;
          } else if (p !== t.principal) {
            title = "Check Principal (P)";
            detail = `The certificate Principal is ${formatMoney(t.principal)}, not ${formatMoney(p)}.`;
          } else if (rPct !== t.ratePct) {
            title = "Check Annual Rate (r)";
            detail = `The certificate Rate is ${t.ratePct}%, not ${rPct}%.`;
          } else if (this.targetToggle !== t.targetType) {
            title = "Check Required Stamp Value";
            detail = t.targetType === "total" ? "This ticket asks for Total Balance (P + I). Switch the toggle to Total (P + I)!" : "This ticket asks for Interest Earned (I) only. Switch the toggle to Interest (I)!";
          }
          this.onTicketError(title, detail);
        }
      } else {
        const e = this.currentTicket;
        if (Math.abs(this.errValue - e.expectedErrorPct) < 0.05) {
          const label = Number.isInteger(e.expectedErrorPct) ? `${e.expectedErrorPct}% ERR` : `${e.expectedErrorPct.toFixed(1)}% ERR`;
          this.onTicketSuccess(label, 60);
        } else {
          const diff = Math.abs(e.actual - e.estimate);
          const wrongDivByEst = Math.round(diff / e.estimate * 100 * 2) / 2;
          let title = "Audit Discrepancy";
          let detail = `Use |Actual \u2212 Estimate| \xF7 Actual \xD7 100% = ${diff} \xF7 ${e.actual} \xD7 100%.`;
          if (Math.abs(this.errValue - wrongDivByEst) < 0.6 && Math.abs(wrongDivByEst - e.expectedErrorPct) > 0.2) {
            title = "Divide by Actual, Not Estimate!";
            detail = `Percent error divides by the Actual figure (${e.actual}), not the Estimate (${e.estimate}).`;
          }
          this.errorFormulaBox.classList.remove("hidden");
          this.btnFormulaHint.textContent = "Hide Formula";
          this.onTicketError(title, detail);
        }
      }
    }
    onTicketSuccess(sealText, valueEarned) {
      this.stampLocked = true;
      this.btnStamp.disabled = true;
      this.correctCount++;
      this.quotaDone++;
      this.score += valueEarned;
      this.feedbackBanner.classList.add("hidden");
      this.stampSealAmount.textContent = sealText;
      this.stampSeal.classList.remove("hidden");
      bankAudio.play("stamp_success");
      setTimeout(() => bankAudio.play("coin_clink", { volume: 0.55 }), 160);
      navigator.vibrate?.(18);
      gameEvents.emit("desk:stamp-success", {
        amountText: sealText,
        totalBalancedCount: this.quotaDone
      });
      this.saveData.lifetimeBalanced += valueEarned;
      this.saveData.lifetimeTickets += 1;
      this.saveData.highScore = Math.max(this.saveData.highScore, this.score);
      void saveState("brass_ledger_save", this.saveData);
      this.updateHud();
      if (this.quotaDone >= this.quotaTarget) {
        setTimeout(() => this.triggerPromotion(), 780);
      } else {
        setTimeout(() => {
          if (this.screen === "playing") {
            bankAudio.play("paper_slide");
            this.loadNextTicket();
          }
        }, 780);
      }
    }
    onTicketError(title, detail) {
      bankAudio.play("ledger_error");
      navigator.vibrate?.([20, 40, 20]);
      gameEvents.emit("desk:stamp-error");
      this.feedbackTitle.textContent = title;
      this.feedbackDetail.textContent = detail;
      this.feedbackBanner.classList.remove("hidden");
      this.ledgerCard.classList.remove("shake");
      void this.ledgerCard.offsetWidth;
      this.ledgerCard.classList.add("shake");
    }
    triggerPromotion() {
      this.screen = "promotion";
      const nextRank = getNextRankTitle(this.day);
      if (this.day + 1 > this.saveData.highestDay) {
        this.saveData.highestDay = this.day + 1;
        this.saveData.bestRank = nextRank;
      }
      void saveState("brass_ledger_save", this.saveData);
      bankAudio.play("promotion_fanfare");
      gameEvents.emit("desk:promotion");
      const acc = this.attempts > 0 ? Math.round(this.correctCount / this.attempts * 100) : 100;
      this.resultPortraitProud.classList.remove("hidden");
      this.resultPortraitStern.classList.add("hidden");
      this.resultKicker.textContent = "DAILY QUOTA BALANCED";
      this.resultKicker.classList.remove("lecture");
      this.resultHeading.textContent = nextRank === this.rank ? `Day ${this.day} Honors!` : `Promoted to ${nextRank}!`;
      this.resultDialogue.textContent = PROMOTION_LINES[(this.day - 1) % PROMOTION_LINES.length];
      this.resultTickets.textContent = `${this.quotaDone} / ${this.quotaTarget}`;
      this.resultTotal.textContent = formatMoney(this.score);
      this.resultAccuracy.textContent = `${acc}%`;
      this.btnResultPrimary.textContent = `Start Day ${this.day + 1}`;
      this.resultOverlay.classList.remove("hidden");
    }
    triggerHeadBankerLecture() {
      this.screen = "lecture";
      bankAudio.play("ledger_error");
      const acc = this.attempts > 0 ? Math.round(this.correctCount / this.attempts * 100) : 0;
      this.resultPortraitProud.classList.add("hidden");
      this.resultPortraitStern.classList.remove("hidden");
      this.resultKicker.textContent = "5:00 PM \u2014 CLOSING BELL";
      this.resultKicker.classList.add("lecture");
      this.resultHeading.textContent = "A Word from the Head Banker";
      this.resultDialogue.textContent = LECTURE_LINES[(this.day - 1) % LECTURE_LINES.length];
      this.resultTickets.textContent = `${this.quotaDone} / ${this.quotaTarget}`;
      this.resultTotal.textContent = formatMoney(this.score);
      this.resultAccuracy.textContent = `${acc}%`;
      this.btnResultPrimary.textContent = `Retry Day ${this.day}`;
      this.resultOverlay.classList.remove("hidden");
    }
    stepSimulation(dt) {
      if (this.screen !== "playing") return;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      this.updateClockDisplay();
      const wholeSec = Math.ceil(this.timeRemaining);
      if (wholeSec <= 15 && wholeSec > 0 && wholeSec !== this.lastTickSecond) {
        this.lastTickSecond = wholeSec;
        bankAudio.play("clock_tick", { volume: 0.45 });
      }
      if (this.timeRemaining <= 0) {
        this.triggerHeadBankerLecture();
      }
    }
    updateHud() {
      this.hudDay.textContent = String(this.day);
      this.hudRank.textContent = this.rank;
      this.hudQuotaText.textContent = `${this.quotaDone} / ${this.quotaTarget}`;
      const pct = Math.min(100, Math.round(this.quotaDone / Math.max(1, this.quotaTarget) * 100));
      this.hudQuotaFill.style.width = `${pct}%`;
      this.hudScore.textContent = formatMoney(this.score);
      this.updateClockDisplay();
    }
    updateClockDisplay() {
      const elapsedRatio = 1 - this.timeRemaining / Math.max(1, this.shiftDuration);
      const totalMinutes = Math.round(9 * 60 + elapsedRatio * 8 * 60);
      const hr24 = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      const ampm = hr24 >= 12 ? "PM" : "AM";
      const hr12 = hr24 > 12 ? hr24 - 12 : hr24;
      this.hudClock.textContent = `${hr12}:${String(mins).padStart(2, "0")} ${ampm}`;
      const remSec = Math.ceil(this.timeRemaining);
      const m = Math.floor(remSec / 60);
      const s = remSec % 60;
      this.hudTimerSec.textContent = `${m}:${String(s).padStart(2, "0")}`;
      this.hudClockPlate.classList.toggle("urgent", remSec <= 15);
    }
    getStateSnapshot() {
      return {
        screen: this.screen,
        mode: this.mode,
        day: this.day,
        rank: this.rank,
        score: this.score,
        lives: Math.max(1, this.quotaTarget - this.quotaDone),
        quotaDone: this.quotaDone,
        quotaTarget: this.quotaTarget,
        timeRemaining: Math.round(this.timeRemaining * 10) / 10,
        shiftDuration: this.shiftDuration,
        attempts: this.attempts,
        correctCount: this.correctCount,
        player: { x: 0, y: 0, rank: this.rank },
        currentTicket: this.currentTicket
      };
    }
    solveCurrentForTest() {
      if (this.screen !== "playing" || !this.currentTicket) return;
      if (this.currentTicket.kind === "interest") {
        const t = this.currentTicket;
        const pi = PRINCIPAL_STEPS.indexOf(t.principal);
        const ri = RATE_STEPS.indexOf(t.ratePct);
        const ti = TIME_YEAR_STEPS.findIndex((v) => Math.abs(v - t.timeYears) < 1e-3);
        if (pi >= 0) this.pIndex = pi;
        if (ri >= 0) this.rIndex = ri;
        if (ti >= 0) this.tIndex = ti;
        this.targetToggle = t.targetType;
        this.sliderP.value = String(this.pIndex);
        this.sliderR.value = String(this.rIndex);
        this.sliderT.value = String(this.tIndex);
        this.updateInterestConsole();
      } else {
        this.errValue = this.currentTicket.expectedErrorPct;
        this.sliderErr.value = String(this.errValue);
        this.updateErrorConsole();
      }
      this.handleStampSubmit();
    }
    registerWindowHandle() {
      const self = this;
      window.game = {
        get state() {
          return self.getStateSnapshot();
        },
        sim(seconds) {
          const steps = Math.max(1, Math.ceil(seconds / 0.1));
          const dt = seconds / steps;
          for (let i = 0; i < steps; i++) {
            self.stepSimulation(dt);
          }
        },
        pause() {
          self.paused = true;
        },
        resume() {
          self.paused = false;
        },
        startShift(day) {
          self.startShift(day ?? self.day);
        },
        solveCurrentForTest() {
          self.solveCurrentForTest();
        }
      };
    }
  };
  var app = new BrassLedgerGame();
  void app.boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLVMzMmticS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9zY2VuZXMvRGVza1NjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2V2ZW50cy50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9hdWRpby50cyIsICIuLi9zcmMvcHV6emxlcy50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IERlc2tTY2VuZSB9IGZyb20gJy4vc2NlbmVzL0Rlc2tTY2VuZSc7XG5pbXBvcnQgeyBiYW5rQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB7IGdhbWVFdmVudHMgfSBmcm9tICcuL2V2ZW50cyc7XG5pbXBvcnQge1xuICBidWlsZFNoaWZ0UXVldWUsXG4gIGZvcm1hdE1vbmV5LFxuICBmb3JtYXRVbml0VmFsLFxuICBnZXROZXh0UmFua1RpdGxlLFxuICBnZXRSYW5rRm9yRGF5LFxuICBMRUNUVVJFX0xJTkVTLFxuICBQUklOQ0lQQUxfU1RFUFMsXG4gIFBST01PVElPTl9MSU5FUyxcbiAgUkFURV9TVEVQUyxcbiAgcm91bmRNb25leSxcbiAgVElNRV9ZRUFSX1NURVBTLFxufSBmcm9tICcuL3B1enpsZXMnO1xuaW1wb3J0IHR5cGUge1xuICBBdWRpdFRpY2tldCxcbiAgR2FtZVNjcmVlbixcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIEludGVyZXN0VGFyZ2V0VHlwZSxcbiAgU2F2ZURhdGEsXG4gIFNoaWZ0TW9kZSxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hlc3REYXk6IDEsXG4gIGJlc3RSYW5rOiAnSnVuaW9yIEF1ZGl0b3InLFxuICBsaWZldGltZUJhbGFuY2VkOiAwLFxuICBsaWZldGltZVRpY2tldHM6IDAsXG4gIGhpZ2hTY29yZTogMCxcbn07XG5cbmZ1bmN0aW9uIHFzPFQgZXh0ZW5kcyBIVE1MRWxlbWVudD4oaWQ6IHN0cmluZyk6IFQge1xuICBjb25zdCBlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKGlkKTtcbiAgaWYgKCFlbCkgdGhyb3cgbmV3IEVycm9yKGBNaXNzaW5nIHJlcXVpcmVkIGVsZW1lbnQgIyR7aWR9YCk7XG4gIHJldHVybiBlbCBhcyBUO1xufVxuXG5jbGFzcyBCcmFzc0xlZGdlckdhbWUge1xuICBwcml2YXRlIHBoYXNlckdhbWUhOiBQaGFzZXIuR2FtZTtcbiAgcHJpdmF0ZSBzYXZlRGF0YTogU2F2ZURhdGEgPSBzdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKTtcbiAgcHJpdmF0ZSBzY3JlZW46IEdhbWVTY3JlZW4gPSAndGl0bGUnO1xuICBwcml2YXRlIG1vZGU6IFNoaWZ0TW9kZSA9ICdtaXhlZCc7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgcHJpdmF0ZSBkYXkgPSAxO1xuICBwcml2YXRlIHJhbmsgPSAnSnVuaW9yIEF1ZGl0b3InO1xuICBwcml2YXRlIHF1b3RhRG9uZSA9IDA7XG4gIHByaXZhdGUgcXVvdGFUYXJnZXQgPSA0O1xuICBwcml2YXRlIHNoaWZ0RHVyYXRpb24gPSAxMzU7XG4gIHByaXZhdGUgdGltZVJlbWFpbmluZyA9IDEzNTtcbiAgcHJpdmF0ZSBzY29yZSA9IDA7IC8vIEJhbGFuY2VkIGRvbGxhci92YXVsdCB0b3RhbCBmb3IgdGhpcyBzaGlmdFxuICBwcml2YXRlIGF0dGVtcHRzID0gMDtcbiAgcHJpdmF0ZSBjb3JyZWN0Q291bnQgPSAwO1xuICBwcml2YXRlIGxhc3RUaWNrU2Vjb25kID0gLTE7XG5cbiAgcHJpdmF0ZSB0aWNrZXRRdWV1ZTogQXVkaXRUaWNrZXRbXSA9IFtdO1xuICBwcml2YXRlIGN1cnJlbnRUaWNrZXQ6IEF1ZGl0VGlja2V0IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgc3RhbXBMb2NrZWQgPSBmYWxzZTtcblxuICAvLyBEaWFsIHN0YXRlc1xuICBwcml2YXRlIHBJbmRleCA9IDE7XG4gIHByaXZhdGUgckluZGV4ID0gMjtcbiAgcHJpdmF0ZSB0SW5kZXggPSAzO1xuICBwcml2YXRlIHRhcmdldFRvZ2dsZTogSW50ZXJlc3RUYXJnZXRUeXBlID0gJ2ludGVyZXN0JztcbiAgcHJpdmF0ZSBlcnJWYWx1ZSA9IDEwO1xuXG4gIC8vIERPTSByZWZzXG4gIHByaXZhdGUgaHVkQmFyID0gcXM8SFRNTEVsZW1lbnQ+KCdodWQtYmFyJyk7XG4gIHByaXZhdGUgZGVza1dvcmtzcGFjZSA9IHFzPEhUTUxFbGVtZW50PignZGVzay13b3Jrc3BhY2UnKTtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBxczxIVE1MRWxlbWVudD4oJ3RpdGxlLW92ZXJsYXknKTtcbiAgcHJpdmF0ZSByZXN1bHRPdmVybGF5ID0gcXM8SFRNTEVsZW1lbnQ+KCdyZXN1bHQtb3ZlcmxheScpO1xuXG4gIHByaXZhdGUgaHVkRGF5ID0gcXM8SFRNTEVsZW1lbnQ+KCdodWQtZGF5Jyk7XG4gIHByaXZhdGUgaHVkUmFuayA9IHFzPEhUTUxFbGVtZW50PignaHVkLXJhbmsnKTtcbiAgcHJpdmF0ZSBodWRRdW90YVRleHQgPSBxczxIVE1MRWxlbWVudD4oJ2h1ZC1xdW90YS10ZXh0Jyk7XG4gIHByaXZhdGUgaHVkUXVvdGFGaWxsID0gcXM8SFRNTEVsZW1lbnQ+KCdodWQtcXVvdGEtZmlsbCcpO1xuICBwcml2YXRlIGh1ZFNjb3JlID0gcXM8SFRNTEVsZW1lbnQ+KCdodWQtc2NvcmUnKTtcbiAgcHJpdmF0ZSBodWRDbG9ja1BsYXRlID0gcXM8SFRNTEVsZW1lbnQ+KCdodWQtY2xvY2stcGxhdGUnKTtcbiAgcHJpdmF0ZSBodWRDbG9jayA9IHFzPEhUTUxFbGVtZW50PignaHVkLWNsb2NrJyk7XG4gIHByaXZhdGUgaHVkVGltZXJTZWMgPSBxczxIVE1MRWxlbWVudD4oJ2h1ZC10aW1lci1zZWMnKTtcbiAgcHJpdmF0ZSBidG5NdXRlID0gcXM8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tbXV0ZScpO1xuXG4gIHByaXZhdGUgbGVkZ2VyQ2FyZCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJy5sZWRnZXItY2FyZCcpIGFzIEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHRpY2tldEJhZGdlID0gcXM8SFRNTEVsZW1lbnQ+KCd0aWNrZXQtYmFkZ2UnKTtcbiAgcHJpdmF0ZSB0aWNrZXROdW1iZXIgPSBxczxIVE1MRWxlbWVudD4oJ3RpY2tldC1udW1iZXInKTtcbiAgcHJpdmF0ZSB0aWNrZXRUaXRsZSA9IHFzPEhUTUxFbGVtZW50PigndGlja2V0LXRpdGxlJyk7XG4gIHByaXZhdGUgdGlja2V0UHJvbXB0ID0gcXM8SFRNTEVsZW1lbnQ+KCd0aWNrZXQtcHJvbXB0Jyk7XG4gIHByaXZhdGUgdGlja2V0VGVybXMgPSBxczxIVE1MRWxlbWVudD4oJ3RpY2tldC10ZXJtcycpO1xuICBwcml2YXRlIHRpY2tldEFza1ZhbHVlID0gcXM8SFRNTEVsZW1lbnQ+KCd0aWNrZXQtYXNrLXZhbHVlJyk7XG4gIHByaXZhdGUgZmVlZGJhY2tCYW5uZXIgPSBxczxIVE1MRWxlbWVudD4oJ2ZlZWRiYWNrLWJhbm5lcicpO1xuICBwcml2YXRlIGZlZWRiYWNrVGl0bGUgPSBxczxIVE1MRWxlbWVudD4oJ2ZlZWRiYWNrLXRpdGxlJyk7XG4gIHByaXZhdGUgZmVlZGJhY2tEZXRhaWwgPSBxczxIVE1MRWxlbWVudD4oJ2ZlZWRiYWNrLWRldGFpbCcpO1xuICBwcml2YXRlIHN0YW1wU2VhbCA9IHFzPEhUTUxFbGVtZW50Pignc3RhbXAtc2VhbCcpO1xuICBwcml2YXRlIHN0YW1wU2VhbEFtb3VudCA9IHFzPEhUTUxFbGVtZW50Pignc3RhbXAtc2VhbC1hbW91bnQnKTtcblxuICBwcml2YXRlIHBhbmVsSW50ZXJlc3QgPSBxczxIVE1MRWxlbWVudD4oJ3BhbmVsLWludGVyZXN0Jyk7XG4gIHByaXZhdGUgcGFuZWxFcnJvciA9IHFzPEhUTUxFbGVtZW50PigncGFuZWwtZXJyb3InKTtcblxuICBwcml2YXRlIHNsaWRlclAgPSBxczxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLXAnKTtcbiAgcHJpdmF0ZSBzbGlkZXJSID0gcXM8SFRNTElucHV0RWxlbWVudD4oJ3NsaWRlci1yJyk7XG4gIHByaXZhdGUgc2xpZGVyVCA9IHFzPEhUTUxJbnB1dEVsZW1lbnQ+KCdzbGlkZXItdCcpO1xuICBwcml2YXRlIHZhbFAgPSBxczxIVE1MRWxlbWVudD4oJ3ZhbC1wJyk7XG4gIHByaXZhdGUgdmFsUiA9IHFzPEhUTUxFbGVtZW50PigndmFsLXInKTtcbiAgcHJpdmF0ZSB2YWxUID0gcXM8SFRNTEVsZW1lbnQ+KCd2YWwtdCcpO1xuICBwcml2YXRlIHRpbWVsaW5lUmF0ZU5vdGUgPSBxczxIVE1MRWxlbWVudD4oJ3RpbWVsaW5lLXJhdGUtbm90ZScpO1xuICBwcml2YXRlIHRpbWVsaW5lVGlja3MgPSBxczxIVE1MRWxlbWVudD4oJ3RpbWVsaW5lLXRpY2tzJyk7XG4gIHByaXZhdGUgdGltZWxpbmVGaWxsID0gcXM8SFRNTEVsZW1lbnQ+KCd0aW1lbGluZS1maWxsJyk7XG4gIHByaXZhdGUgdG9nZ2xlSW50ZXJlc3QgPSBxczxIVE1MQnV0dG9uRWxlbWVudD4oJ3RvZ2dsZS1pbnRlcmVzdCcpO1xuICBwcml2YXRlIHRvZ2dsZVRvdGFsID0gcXM8SFRNTEJ1dHRvbkVsZW1lbnQ+KCd0b2dnbGUtdG90YWwnKTtcbiAgcHJpdmF0ZSBvdXRwdXRSZWFkb3V0TGFiZWwgPSBxczxIVE1MRWxlbWVudD4oJ291dHB1dC1yZWFkb3V0LWxhYmVsJyk7XG4gIHByaXZhdGUgb3V0cHV0UmVhZG91dFZhbCA9IHFzPEhUTUxFbGVtZW50Pignb3V0cHV0LXJlYWRvdXQtdmFsJyk7XG5cbiAgcHJpdmF0ZSBidG5Gb3JtdWxhSGludCA9IHFzPEhUTUxCdXR0b25FbGVtZW50PignYnRuLWZvcm11bGEtaGludCcpO1xuICBwcml2YXRlIGVycm9yRm9ybXVsYUJveCA9IHFzPEhUTUxFbGVtZW50PignZXJyb3ItZm9ybXVsYS1ib3gnKTtcbiAgcHJpdmF0ZSBiYXJFc3RpbWF0ZSA9IHFzPEhUTUxFbGVtZW50PignYmFyLWVzdGltYXRlJyk7XG4gIHByaXZhdGUgYmFyQWN0dWFsID0gcXM8SFRNTEVsZW1lbnQ+KCdiYXItYWN0dWFsJyk7XG4gIHByaXZhdGUgY29tcGFyZUVzdFZhbCA9IHFzPEhUTUxFbGVtZW50PignY29tcGFyZS1lc3QtdmFsJyk7XG4gIHByaXZhdGUgY29tcGFyZUFjdFZhbCA9IHFzPEhUTUxFbGVtZW50PignY29tcGFyZS1hY3QtdmFsJyk7XG4gIHByaXZhdGUgY29tcGFyZURpZmZWYWwgPSBxczxIVE1MRWxlbWVudD4oJ2NvbXBhcmUtZGlmZi12YWwnKTtcbiAgcHJpdmF0ZSBzbGlkZXJFcnIgPSBxczxIVE1MSW5wdXRFbGVtZW50Pignc2xpZGVyLWVycicpO1xuICBwcml2YXRlIHZhbEVyciA9IHFzPEhUTUxFbGVtZW50PigndmFsLWVycicpO1xuXG4gIHByaXZhdGUgYnRuU3RhbXAgPSBxczxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1zdGFtcCcpO1xuICBwcml2YXRlIGJ0blN0YXJ0ID0gcXM8SFRNTEJ1dHRvbkVsZW1lbnQ+KCdidG4tc3RhcnQnKTtcbiAgcHJpdmF0ZSB0aXRsZVN0YXRzID0gcXM8SFRNTEVsZW1lbnQ+KCd0aXRsZS1zdGF0cycpO1xuICBwcml2YXRlIHN0YXRCZXN0UmFuayA9IHFzPEhUTUxFbGVtZW50Pignc3RhdC1iZXN0LXJhbmsnKTtcbiAgcHJpdmF0ZSBzdGF0TGlmZXRpbWUgPSBxczxIVE1MRWxlbWVudD4oJ3N0YXQtbGlmZXRpbWUnKTtcbiAgcHJpdmF0ZSBjb250cm9sc0hpbnQgPSBxczxIVE1MRWxlbWVudD4oJ2NvbnRyb2xzLWhpbnQnKTtcblxuICBwcml2YXRlIHJlc3VsdFBvcnRyYWl0UHJvdWQgPSBxczxIVE1MSW1hZ2VFbGVtZW50PigncmVzdWx0LXBvcnRyYWl0LXByb3VkJyk7XG4gIHByaXZhdGUgcmVzdWx0UG9ydHJhaXRTdGVybiA9IHFzPEhUTUxJbWFnZUVsZW1lbnQ+KCdyZXN1bHQtcG9ydHJhaXQtc3Rlcm4nKTtcbiAgcHJpdmF0ZSByZXN1bHRLaWNrZXIgPSBxczxIVE1MRWxlbWVudD4oJ3Jlc3VsdC1raWNrZXInKTtcbiAgcHJpdmF0ZSByZXN1bHRIZWFkaW5nID0gcXM8SFRNTEVsZW1lbnQ+KCdyZXN1bHQtaGVhZGluZycpO1xuICBwcml2YXRlIHJlc3VsdERpYWxvZ3VlID0gcXM8SFRNTEVsZW1lbnQ+KCdyZXN1bHQtZGlhbG9ndWUnKTtcbiAgcHJpdmF0ZSByZXN1bHRUaWNrZXRzID0gcXM8SFRNTEVsZW1lbnQ+KCdyZXN1bHQtdGlja2V0cycpO1xuICBwcml2YXRlIHJlc3VsdFRvdGFsID0gcXM8SFRNTEVsZW1lbnQ+KCdyZXN1bHQtdG90YWwnKTtcbiAgcHJpdmF0ZSByZXN1bHRBY2N1cmFjeSA9IHFzPEhUTUxFbGVtZW50PigncmVzdWx0LWFjY3VyYWN5Jyk7XG4gIHByaXZhdGUgYnRuUmVzdWx0UHJpbWFyeSA9IHFzPEhUTUxCdXR0b25FbGVtZW50PignYnRuLXJlc3VsdC1wcmltYXJ5Jyk7XG4gIHByaXZhdGUgYnRuUmVzdWx0VGl0bGUgPSBxczxIVE1MQnV0dG9uRWxlbWVudD4oJ2J0bi1yZXN1bHQtdGl0bGUnKTtcblxuICBwcml2YXRlIGxhc3RSYWZUaW1lID0gMDtcblxuICBhc3luYyBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGF3YWl0IGRvY3VtZW50LmZvbnRzLnJlYWR5LmNhdGNoKCgpID0+IHt9KTtcblxuICAgIC8vIEJvb3QgUGhhc2VyIDQgZnVsbC12aWV3cG9ydCBkZXNrIHNjZW5lXG4gICAgdGhpcy5waGFzZXJHYW1lID0gbmV3IFBoYXNlci5HYW1lKHtcbiAgICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgICAgcGFyZW50OiAnZ2FtZS1yb290JyxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgICAgYmFja2dyb3VuZENvbG9yOiAnIzJmMWIxMCcsXG4gICAgICBzY2FsZToge1xuICAgICAgICBtb2RlOiBQaGFzZXIuU2NhbGUuUkVTSVpFLFxuICAgICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgICAgfSxcbiAgICAgIHJlbmRlcjoge1xuICAgICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICAgIH0sXG4gICAgICBzY2VuZTogW0Rlc2tTY2VuZV0sXG4gICAgfSk7XG5cbiAgICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgICBjb25zdCBjYW52YXMgPSB0aGlzLnBoYXNlckdhbWUuY2FudmFzO1xuICAgIGlmIChjYW52YXMpIHtcbiAgICAgIGNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfSk7XG4gICAgfVxuXG4gICAgLy8gQ29hcnNlLXBvaW50ZXIgY29weSBmb3IgdG91Y2ggc2NyZWVuc1xuICAgIGlmICh3aW5kb3cubWF0Y2hNZWRpYSgnKHBvaW50ZXI6IGNvYXJzZSknKS5tYXRjaGVzKSB7XG4gICAgICB0aGlzLmNvbnRyb2xzSGludC50ZXh0Q29udGVudCA9ICdUYXAgb3IgZHJhZyB0aGUgYnJhc3MgZGlhbHMsIHRoZW4gdGFwIFN0YW1wIExlZGdlcic7XG4gICAgfVxuXG4gICAgdGhpcy5iaW5kVUkoKTtcbiAgICB0aGlzLnJlZ2lzdGVyV2luZG93SGFuZGxlKCk7XG4gICAgYXdhaXQgUHJvbWlzZS5hbGwoW3RoaXMuaHlkcmF0ZVNhdmUoKSwgYmFua0F1ZGlvLmluaXQoKV0pO1xuICAgIHRoaXMudXBkYXRlTXV0ZUJ1dHRvbigpO1xuXG4gICAgcmVnaXN0ZXJBdXRvU2F2ZSgoKSA9PiAoe1xuICAgICAgYnJhc3NfbGVkZ2VyX3NhdmU6IHRoaXMuc2F2ZURhdGEsXG4gICAgICBoaWdoX3Njb3JlOiB0aGlzLnNhdmVEYXRhLmhpZ2hTY29yZSxcbiAgICB9KSk7XG5cbiAgICAvLyBNYWluIHJBRiBsb29wIGZvciBzaGlmdCBjbG9ja1xuICAgIHRoaXMubGFzdFJhZlRpbWUgPSBwZXJmb3JtYW5jZS5ub3coKTtcbiAgICBjb25zdCB0aWNrID0gKG5vdzogbnVtYmVyKSA9PiB7XG4gICAgICBjb25zdCBkdCA9IE1hdGgubWluKDAuMSwgTWF0aC5tYXgoMCwgKG5vdyAtIHRoaXMubGFzdFJhZlRpbWUpIC8gMTAwMCkpO1xuICAgICAgdGhpcy5sYXN0UmFmVGltZSA9IG5vdztcbiAgICAgIGlmICghdGhpcy5wYXVzZWQgJiYgdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJykge1xuICAgICAgICB0aGlzLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgIH1cbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgICB9O1xuICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZSh0aWNrKTtcbiAgfVxuXG4gIHByaXZhdGUgYXN5bmMgaHlkcmF0ZVNhdmUoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFNhdmVEYXRhPj4oJ2JyYXNzX2xlZGdlcl9zYXZlJywgREVGQVVMVF9TQVZFKTtcbiAgICAgIGlmIChyYXcgJiYgdHlwZW9mIHJhdyA9PT0gJ29iamVjdCcpIHtcbiAgICAgICAgdGhpcy5zYXZlRGF0YSA9IHtcbiAgICAgICAgICAuLi5zdHJ1Y3R1cmVkQ2xvbmUoREVGQVVMVF9TQVZFKSxcbiAgICAgICAgICAuLi5yYXcsXG4gICAgICAgICAgaGlnaGVzdERheTogTnVtYmVyLmlzRmluaXRlKHJhdy5oaWdoZXN0RGF5KSA/IE1hdGgubWF4KDEsIHJhdy5oaWdoZXN0RGF5ISkgOiAxLFxuICAgICAgICAgIGxpZmV0aW1lQmFsYW5jZWQ6IE51bWJlci5pc0Zpbml0ZShyYXcubGlmZXRpbWVCYWxhbmNlZCkgPyBNYXRoLm1heCgwLCByYXcubGlmZXRpbWVCYWxhbmNlZCEpIDogMCxcbiAgICAgICAgICBsaWZldGltZVRpY2tldHM6IE51bWJlci5pc0Zpbml0ZShyYXcubGlmZXRpbWVUaWNrZXRzKSA/IE1hdGgubWF4KDAsIHJhdy5saWZldGltZVRpY2tldHMhKSA6IDAsXG4gICAgICAgICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3LmhpZ2hTY29yZSkgPyBNYXRoLm1heCgwLCByYXcuaGlnaFNjb3JlISkgOiAwLFxuICAgICAgICAgIGJlc3RSYW5rOiB0eXBlb2YgcmF3LmJlc3RSYW5rID09PSAnc3RyaW5nJyAmJiByYXcuYmVzdFJhbmsgPyByYXcuYmVzdFJhbmsgOiAnSnVuaW9yIEF1ZGl0b3InLFxuICAgICAgICB9O1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgdGhpcy5zYXZlRGF0YSA9IHN0cnVjdHVyZWRDbG9uZShERUZBVUxUX1NBVkUpO1xuICAgIH1cbiAgICB0aGlzLnJlZnJlc2hUaXRsZVN0YXRzKCk7XG4gIH1cblxuICBwcml2YXRlIHJlZnJlc2hUaXRsZVN0YXRzKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNhdmVEYXRhLmxpZmV0aW1lVGlja2V0cyA+IDApIHtcbiAgICAgIHRoaXMudGl0bGVTdGF0cy5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc3RhdEJlc3RSYW5rLnRleHRDb250ZW50ID0gdGhpcy5zYXZlRGF0YS5iZXN0UmFuaztcbiAgICAgIHRoaXMuc3RhdExpZmV0aW1lLnRleHRDb250ZW50ID0gZm9ybWF0TW9uZXkodGhpcy5zYXZlRGF0YS5saWZldGltZUJhbGFuY2VkKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aXRsZVN0YXRzLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgYmluZFVJKCk6IHZvaWQge1xuICAgIC8vIE1vZGUgc2VsZWN0b3IgcGlsbHMgb24gdGl0bGUgc2NyZWVuXG4gICAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbDxIVE1MQnV0dG9uRWxlbWVudD4oJy5tb2RlLXBpbGwnKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICAgIGJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgICAgYmFua0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICAgIGJhbmtBdWRpby5wbGF5KCdkaWFsX2NsaWNrJyk7XG4gICAgICAgIGNvbnN0IG0gPSBidG4uZGF0YXNldC5tb2RlIGFzIFNoaWZ0TW9kZSB8IHVuZGVmaW5lZDtcbiAgICAgICAgaWYgKCFtKSByZXR1cm47XG4gICAgICAgIHRoaXMubW9kZSA9IG07XG4gICAgICAgIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoJy5tb2RlLXBpbGwnKS5mb3JFYWNoKChiKSA9PiBiLmNsYXNzTGlzdC5yZW1vdmUoJ2FjdGl2ZScpKTtcbiAgICAgICAgYnRuLmNsYXNzTGlzdC5hZGQoJ2FjdGl2ZScpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYmFua0F1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICBiYW5rQXVkaW8ucGxheSgncGFwZXJfc2xpZGUnKTtcbiAgICAgIHRoaXMuc3RhcnRTaGlmdCh0aGlzLmRheSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0bk11dGUuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBiYW5rQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgdGhpcy51cGRhdGVNdXRlQnV0dG9uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBCcmFzcyBkaWFsIHNsaWRlcnNcbiAgICB0aGlzLnNsaWRlclAuYWRkRXZlbnRMaXN0ZW5lcignaW5wdXQnLCAoKSA9PiB7XG4gICAgICB0aGlzLnBJbmRleCA9IE51bWJlcih0aGlzLnNsaWRlclAudmFsdWUpO1xuICAgICAgYmFua0F1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snLCB7IGppdHRlcjogMC4wOCB9KTtcbiAgICAgIHRoaXMudXBkYXRlSW50ZXJlc3RDb25zb2xlKCk7XG4gICAgfSk7XG4gICAgdGhpcy5zbGlkZXJSLmFkZEV2ZW50TGlzdGVuZXIoJ2lucHV0JywgKCkgPT4ge1xuICAgICAgdGhpcy5ySW5kZXggPSBOdW1iZXIodGhpcy5zbGlkZXJSLnZhbHVlKTtcbiAgICAgIGJhbmtBdWRpby5wbGF5KCdkaWFsX2NsaWNrJywgeyBqaXR0ZXI6IDAuMDggfSk7XG4gICAgICB0aGlzLnVwZGF0ZUludGVyZXN0Q29uc29sZSgpO1xuICAgIH0pO1xuICAgIHRoaXMuc2xpZGVyVC5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMudEluZGV4ID0gTnVtYmVyKHRoaXMuc2xpZGVyVC52YWx1ZSk7XG4gICAgICBiYW5rQXVkaW8ucGxheSgnZGlhbF9jbGljaycsIHsgaml0dGVyOiAwLjA4IH0pO1xuICAgICAgdGhpcy51cGRhdGVJbnRlcmVzdENvbnNvbGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLnNsaWRlckVyci5hZGRFdmVudExpc3RlbmVyKCdpbnB1dCcsICgpID0+IHtcbiAgICAgIHRoaXMuZXJyVmFsdWUgPSBOdW1iZXIodGhpcy5zbGlkZXJFcnIudmFsdWUpO1xuICAgICAgYmFua0F1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snLCB7IGppdHRlcjogMC4wOCB9KTtcbiAgICAgIHRoaXMudXBkYXRlRXJyb3JDb25zb2xlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBCcmFzcyBzdGVwcGVyIGJ1dHRvbnNcbiAgICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsPEhUTUxCdXR0b25FbGVtZW50PignLnN0ZXAtYnRuJykuZm9yRWFjaCgoYnRuKSA9PiB7XG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIGNvbnN0IGRpYWwgPSBidG4uZGF0YXNldC5kaWFsO1xuICAgICAgICBjb25zdCBkaXIgPSBOdW1iZXIoYnRuLmRhdGFzZXQuZGlyIHx8ICcwJyk7XG4gICAgICAgIGJhbmtBdWRpby5wbGF5KCdkaWFsX2NsaWNrJywgeyBqaXR0ZXI6IDAuMDYgfSk7XG4gICAgICAgIGlmIChkaWFsID09PSAncCcpIHtcbiAgICAgICAgICB0aGlzLnBJbmRleCA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMucEluZGV4ICsgZGlyLCAwLCBQUklOQ0lQQUxfU1RFUFMubGVuZ3RoIC0gMSk7XG4gICAgICAgICAgdGhpcy5zbGlkZXJQLnZhbHVlID0gU3RyaW5nKHRoaXMucEluZGV4KTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUludGVyZXN0Q29uc29sZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKGRpYWwgPT09ICdyJykge1xuICAgICAgICAgIHRoaXMuckluZGV4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy5ySW5kZXggKyBkaXIsIDAsIFJBVEVfU1RFUFMubGVuZ3RoIC0gMSk7XG4gICAgICAgICAgdGhpcy5zbGlkZXJSLnZhbHVlID0gU3RyaW5nKHRoaXMuckluZGV4KTtcbiAgICAgICAgICB0aGlzLnVwZGF0ZUludGVyZXN0Q29uc29sZSgpO1xuICAgICAgICB9IGVsc2UgaWYgKGRpYWwgPT09ICd0Jykge1xuICAgICAgICAgIHRoaXMudEluZGV4ID0gUGhhc2VyLk1hdGguQ2xhbXAodGhpcy50SW5kZXggKyBkaXIsIDAsIFRJTUVfWUVBUl9TVEVQUy5sZW5ndGggLSAxKTtcbiAgICAgICAgICB0aGlzLnNsaWRlclQudmFsdWUgPSBTdHJpbmcodGhpcy50SW5kZXgpO1xuICAgICAgICAgIHRoaXMudXBkYXRlSW50ZXJlc3RDb25zb2xlKCk7XG4gICAgICAgIH0gZWxzZSBpZiAoZGlhbCA9PT0gJ2VycicpIHtcbiAgICAgICAgICB0aGlzLmVyclZhbHVlID0gTWF0aC5yb3VuZChQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmVyclZhbHVlICsgZGlyLCAwLCA1MCkgKiAyKSAvIDI7XG4gICAgICAgICAgdGhpcy5zbGlkZXJFcnIudmFsdWUgPSBTdHJpbmcodGhpcy5lcnJWYWx1ZSk7XG4gICAgICAgICAgdGhpcy51cGRhdGVFcnJvckNvbnNvbGUoKTtcbiAgICAgICAgfVxuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgICAvLyBJbnRlcmVzdCB2cyBUb3RhbCBCYWxhbmNlIHRvZ2dsZVxuICAgIHRoaXMudG9nZ2xlSW50ZXJlc3QuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnRhcmdldFRvZ2dsZSA9ICdpbnRlcmVzdCc7XG4gICAgICBiYW5rQXVkaW8ucGxheSgnZGlhbF9jbGljaycpO1xuICAgICAgdGhpcy51cGRhdGVJbnRlcmVzdENvbnNvbGUoKTtcbiAgICB9KTtcbiAgICB0aGlzLnRvZ2dsZVRvdGFsLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy50YXJnZXRUb2dnbGUgPSAndG90YWwnO1xuICAgICAgYmFua0F1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snKTtcbiAgICAgIHRoaXMudXBkYXRlSW50ZXJlc3RDb25zb2xlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBQZXJjZW50IEVycm9yIGZvcm11bGEgaGludCB0b2dnbGVcbiAgICB0aGlzLmJ0bkZvcm11bGFIaW50LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYmFua0F1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snKTtcbiAgICAgIGNvbnN0IGhpZGRlbiA9IHRoaXMuZXJyb3JGb3JtdWxhQm94LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5Gb3JtdWxhSGludC50ZXh0Q29udGVudCA9IGhpZGRlbiA/ICdTaG93IEZvcm11bGEnIDogJ0hpZGUgRm9ybXVsYSc7XG4gICAgfSk7XG5cbiAgICAvLyBTdGFtcCBhY3Rpb25cbiAgICB0aGlzLmJ0blN0YW1wLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5oYW5kbGVTdGFtcFN1Ym1pdCgpO1xuICAgIH0pO1xuXG4gICAgLy8gUmVzdWx0IG1vZGFsIGJ1dHRvbnNcbiAgICB0aGlzLmJ0blJlc3VsdFByaW1hcnkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBiYW5rQXVkaW8ucGxheSgncGFwZXJfc2xpZGUnKTtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3Byb21vdGlvbicpIHtcbiAgICAgICAgdGhpcy5zdGFydFNoaWZ0KHRoaXMuZGF5ICsgMSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICAvLyBNaXNzZWQgcXVvdGEgLT4gcmV0cnkgc2FtZSBkYXkgd2l0aCBubyBwZW5hbHR5XG4gICAgICAgIHRoaXMuc3RhcnRTaGlmdCh0aGlzLmRheSk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmJ0blJlc3VsdFRpdGxlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgYmFua0F1ZGlvLnBsYXkoJ2RpYWxfY2xpY2snKTtcbiAgICAgIHRoaXMuc2hvd1RpdGxlKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgKEVudGVyIHRvIHN0YW1wL3N0YXJ0LCBNIHRvIG11dGUpXG4gICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInKSB7XG4gICAgICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgICAgIGJhbmtBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICAgIHRoaXMuc3RhcnRTaGlmdCh0aGlzLmRheSk7XG4gICAgICAgIH0gZWxzZSBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5zdGFtcExvY2tlZCkge1xuICAgICAgICAgIHRoaXMuaGFuZGxlU3RhbXBTdWJtaXQoKTtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3Byb21vdGlvbicgfHwgdGhpcy5zY3JlZW4gPT09ICdsZWN0dXJlJykge1xuICAgICAgICAgIHRoaXMuYnRuUmVzdWx0UHJpbWFyeS5jbGljaygpO1xuICAgICAgICB9XG4gICAgICB9IGVsc2UgaWYgKGUua2V5ID09PSAnbScgfHwgZS5rZXkgPT09ICdNJykge1xuICAgICAgICBiYW5rQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVCdXR0b24oKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUJ1dHRvbigpOiB2b2lkIHtcbiAgICBjb25zdCBtdXRlZCA9IGJhbmtBdWRpby5pc011dGVkKCk7XG4gICAgdGhpcy5idG5NdXRlLmNsYXNzTGlzdC50b2dnbGUoJ211dGVkJywgbXV0ZWQpO1xuICAgIHRoaXMuYnRuTXV0ZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtcHJlc3NlZCcsIFN0cmluZyhtdXRlZCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBzaG93VGl0bGUoKTogdm9pZCB7XG4gICAgdGhpcy5zY3JlZW4gPSAndGl0bGUnO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuZGVza1dvcmtzcGFjZS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZWZyZXNoVGl0bGVTdGF0cygpO1xuICB9XG5cbiAgcHVibGljIHN0YXJ0U2hpZnQoZGF5ID0gMSk6IHZvaWQge1xuICAgIGNvbnN0IGluZm8gPSBnZXRSYW5rRm9yRGF5KGRheSk7XG4gICAgdGhpcy5kYXkgPSBkYXk7XG4gICAgdGhpcy5yYW5rID0gaW5mby50aXRsZTtcbiAgICB0aGlzLnF1b3RhVGFyZ2V0ID0gaW5mby5xdW90YTtcbiAgICB0aGlzLnF1b3RhRG9uZSA9IDA7XG4gICAgdGhpcy5zaGlmdER1cmF0aW9uID0gaW5mby5zaGlmdFNlY29uZHM7XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gaW5mby5zaGlmdFNlY29uZHM7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5hdHRlbXB0cyA9IDA7XG4gICAgdGhpcy5jb3JyZWN0Q291bnQgPSAwO1xuICAgIHRoaXMubGFzdFRpY2tTZWNvbmQgPSAtMTtcbiAgICB0aGlzLnN0YW1wTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5zY3JlZW4gPSAncGxheWluZyc7XG5cbiAgICB0aGlzLnRpY2tldFF1ZXVlID0gYnVpbGRTaGlmdFF1ZXVlKHRoaXMuZGF5LCB0aGlzLm1vZGUsIHRoaXMucXVvdGFUYXJnZXQpO1xuXG4gICAgdGhpcy50aXRsZU92ZXJsYXkuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMuaHVkQmFyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMuZGVza1dvcmtzcGFjZS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGdhbWVFdmVudHMuZW1pdCgnZGVzazpuZXctc2hpZnQnLCB7IHF1b3RhRG9uZTogMCB9KTtcbiAgICB0aGlzLnVwZGF0ZUh1ZCgpO1xuICAgIHRoaXMubG9hZE5leHRUaWNrZXQoKTtcbiAgfVxuXG4gIHByaXZhdGUgbG9hZE5leHRUaWNrZXQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMudGlja2V0UXVldWUubGVuZ3RoID09PSAwKSB7XG4gICAgICB0aGlzLnRpY2tldFF1ZXVlID0gYnVpbGRTaGlmdFF1ZXVlKHRoaXMuZGF5LCB0aGlzLm1vZGUsIDMpO1xuICAgIH1cbiAgICB0aGlzLmN1cnJlbnRUaWNrZXQgPSB0aGlzLnRpY2tldFF1ZXVlLnNoaWZ0KCkgfHwgbnVsbDtcbiAgICB0aGlzLnN0YW1wTG9ja2VkID0gZmFsc2U7XG4gICAgdGhpcy5idG5TdGFtcC5kaXNhYmxlZCA9IGZhbHNlO1xuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdGFtcFNlYWwuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG5cbiAgICAvLyBTbGlkZS1pbiBhbmltYXRpb25cbiAgICB0aGlzLmxlZGdlckNhcmQuY2xhc3NMaXN0LnJlbW92ZSgnc2xpZGUtaW4nLCAnc2hha2UnKTtcbiAgICB2b2lkIHRoaXMubGVkZ2VyQ2FyZC5vZmZzZXRXaWR0aDtcbiAgICB0aGlzLmxlZGdlckNhcmQuY2xhc3NMaXN0LmFkZCgnc2xpZGUtaW4nKTtcblxuICAgIGlmICghdGhpcy5jdXJyZW50VGlja2V0KSByZXR1cm47XG5cbiAgICB0aGlzLnRpY2tldE51bWJlci50ZXh0Q29udGVudCA9IHRoaXMuY3VycmVudFRpY2tldC5pZDtcbiAgICB0aGlzLnRpY2tldFRpdGxlLnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50VGlja2V0LnRpdGxlO1xuICAgIHRoaXMudGlja2V0UHJvbXB0LnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50VGlja2V0LnByb21wdDtcbiAgICB0aGlzLnRpY2tldEJhZGdlLnRleHRDb250ZW50ID0gdGhpcy5jdXJyZW50VGlja2V0LmJhZGdlO1xuXG4gICAgaWYgKHRoaXMuY3VycmVudFRpY2tldC5raW5kID09PSAnaW50ZXJlc3QnKSB7XG4gICAgICB0aGlzLnRpY2tldEJhZGdlLmNsYXNzTGlzdC5yZW1vdmUoJ2F1ZGl0Jyk7XG4gICAgICBjb25zdCB0ID0gdGhpcy5jdXJyZW50VGlja2V0O1xuICAgICAgdGhpcy50aWNrZXRUZXJtcy5pbm5lckhUTUwgPSBgXG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0ZXJtLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVybS1rZXlcIj5QcmluY2lwYWwgKFApPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVybS12YWxcIj4ke2Zvcm1hdE1vbmV5KHQucHJpbmNpcGFsKX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgICA8ZGl2IGNsYXNzPVwidGVybS1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlcm0ta2V5XCI+QW5udWFsIFNpbXBsZSBSYXRlIChyKTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlcm0tdmFsXCI+JHt0LnJhdGVQY3R9JTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0ZXJtLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVybS1rZXlcIj5UZXJtIExlbmd0aDwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlcm0tdmFsICR7dC5pc01vbnRocyA/ICdoaWdobGlnaHQtbW9udGhzJyA6ICcnfVwiPiR7dC50aW1lRGlzcGxheX08L3NwYW4+XG4gICAgICAgIDwvZGl2PlxuICAgICAgYDtcbiAgICAgIHRoaXMudGlja2V0QXNrVmFsdWUudGV4dENvbnRlbnQgPVxuICAgICAgICB0LnRhcmdldFR5cGUgPT09ICd0b3RhbCcgPyAnVG90YWwgQmFsYW5jZSAoUCArIEkpJyA6ICdJbnRlcmVzdCBFYXJuZWQgKEkpJztcblxuICAgICAgLy8gUmVzZXQgZGlhbHMgdG8gbmV1dHJhbCBub24tYW5zd2VyIHN0YXJ0aW5nIHBvc2l0aW9ucyBzbyBwbGF5ZXIgYWN0aXZlbHkgZGlhbHMgdGhlbVxuICAgICAgdGhpcy5wSW5kZXggPSAxOyAvLyAkMjAwXG4gICAgICB0aGlzLnJJbmRleCA9IDI7IC8vIDQlXG4gICAgICB0aGlzLnRJbmRleCA9IDM7IC8vIDEgeXJcbiAgICAgIHRoaXMudGFyZ2V0VG9nZ2xlID0gJ2ludGVyZXN0JztcbiAgICAgIHRoaXMuc2xpZGVyUC52YWx1ZSA9IFN0cmluZyh0aGlzLnBJbmRleCk7XG4gICAgICB0aGlzLnNsaWRlclIudmFsdWUgPSBTdHJpbmcodGhpcy5ySW5kZXgpO1xuICAgICAgdGhpcy5zbGlkZXJULnZhbHVlID0gU3RyaW5nKHRoaXMudEluZGV4KTtcblxuICAgICAgdGhpcy5wYW5lbEVycm9yLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5wYW5lbEludGVyZXN0LmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51cGRhdGVJbnRlcmVzdENvbnNvbGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy50aWNrZXRCYWRnZS5jbGFzc0xpc3QuYWRkKCdhdWRpdCcpO1xuICAgICAgY29uc3QgZSA9IHRoaXMuY3VycmVudFRpY2tldDtcbiAgICAgIHRoaXMudGlja2V0VGVybXMuaW5uZXJIVE1MID0gYFxuICAgICAgICA8ZGl2IGNsYXNzPVwidGVybS1yb3dcIj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlcm0ta2V5XCI+RXN0aW1hdGVkIFZhdWx0IEZpZ3VyZTwvc3Bhbj5cbiAgICAgICAgICA8c3BhbiBjbGFzcz1cInRlcm0tdmFsXCI+JHtmb3JtYXRVbml0VmFsKGUuZXN0aW1hdGUsIGUuaXRlbVVuaXQpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICAgIDxkaXYgY2xhc3M9XCJ0ZXJtLXJvd1wiPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVybS1rZXlcIj5BY3R1YWwgVmVyaWZpZWQgRmlndXJlPC9zcGFuPlxuICAgICAgICAgIDxzcGFuIGNsYXNzPVwidGVybS12YWxcIj4ke2Zvcm1hdFVuaXRWYWwoZS5hY3R1YWwsIGUuaXRlbVVuaXQpfTwvc3Bhbj5cbiAgICAgICAgPC9kaXY+XG4gICAgICBgO1xuICAgICAgdGhpcy50aWNrZXRBc2tWYWx1ZS50ZXh0Q29udGVudCA9ICdQZXJjZW50IEVycm9yICglKSc7XG5cbiAgICAgIHRoaXMuZXJyVmFsdWUgPSAxMDtcbiAgICAgIHRoaXMuc2xpZGVyRXJyLnZhbHVlID0gJzEwJztcbiAgICAgIHRoaXMuZXJyb3JGb3JtdWxhQm94LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5idG5Gb3JtdWxhSGludC50ZXh0Q29udGVudCA9ICdTaG93IEZvcm11bGEnO1xuXG4gICAgICB0aGlzLnBhbmVsSW50ZXJlc3QuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnBhbmVsRXJyb3IuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnVwZGF0ZUVycm9yQ29uc29sZSgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlSW50ZXJlc3RDb25zb2xlKCk6IHZvaWQge1xuICAgIGNvbnN0IHAgPSBQUklOQ0lQQUxfU1RFUFNbdGhpcy5wSW5kZXhdO1xuICAgIGNvbnN0IHJQY3QgPSBSQVRFX1NURVBTW3RoaXMuckluZGV4XTtcbiAgICBjb25zdCB0WXIgPSBUSU1FX1lFQVJfU1RFUFNbdGhpcy50SW5kZXhdO1xuICAgIGNvbnN0IHJEZWMgPSByUGN0IC8gMTAwO1xuICAgIGNvbnN0IGFubnVhbEludGVyZXN0ID0gcm91bmRNb25leShwICogckRlYyk7XG4gICAgY29uc3QgaW50ZXJlc3QgPSByb3VuZE1vbmV5KHAgKiByRGVjICogdFlyKTtcbiAgICBjb25zdCB0b3RhbCA9IHJvdW5kTW9uZXkocCArIGludGVyZXN0KTtcblxuICAgIHRoaXMudmFsUC50ZXh0Q29udGVudCA9IGZvcm1hdE1vbmV5KHApO1xuICAgIHRoaXMudmFsUi50ZXh0Q29udGVudCA9IGAke3JQY3R9JSAoJHtyRGVjLnRvRml4ZWQoMil9KWA7XG4gICAgY29uc3QgbW9udGhzRXF1aXYgPSBNYXRoLnJvdW5kKHRZciAqIDEyKTtcbiAgICB0aGlzLnZhbFQudGV4dENvbnRlbnQgPVxuICAgICAgdFlyIDwgMSA/IGAke3RZcn0geXIgKCR7bW9udGhzRXF1aXZ9IG1vKWAgOiBgJHt0WXJ9ICR7dFlyID09PSAxID8gJ3lyJyA6ICd5cnMnfWA7XG5cbiAgICAvLyBMaW5lYXIgdGltZWxpbmUgdmlzdWFsaXphdGlvblxuICAgIHRoaXMudGltZWxpbmVSYXRlTm90ZS50ZXh0Q29udGVudCA9IGAke2Zvcm1hdE1vbmV5KGFubnVhbEludGVyZXN0KX0gLyB5cmA7XG4gICAgY29uc3QgcGN0RmlsbCA9IFBoYXNlci5NYXRoLkNsYW1wKCh0WXIgLyA1KSAqIDEwMCwgNSwgMTAwKTtcbiAgICB0aGlzLnRpbWVsaW5lRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdEZpbGx9JWA7XG5cbiAgICBjb25zdCBtaWRUID0gTWF0aC5yb3VuZCgodFlyIC8gMikgKiAxMDApIC8gMTAwO1xuICAgIGNvbnN0IG1pZEludCA9IHJvdW5kTW9uZXkoaW50ZXJlc3QgLyAyKTtcbiAgICB0aGlzLnRpbWVsaW5lVGlja3MuaW5uZXJIVE1MID0gYFxuICAgICAgPHNwYW4+MCB5ciAoJDApPC9zcGFuPlxuICAgICAgPHNwYW4+JHttaWRUfSB5ciAoJHtmb3JtYXRNb25leShtaWRJbnQpfSk8L3NwYW4+XG4gICAgICA8c3Bhbj4ke3RZcn0geXIgKCR7Zm9ybWF0TW9uZXkoaW50ZXJlc3QpfSk8L3NwYW4+XG4gICAgYDtcblxuICAgIHRoaXMudG9nZ2xlSW50ZXJlc3QuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy50YXJnZXRUb2dnbGUgPT09ICdpbnRlcmVzdCcpO1xuICAgIHRoaXMudG9nZ2xlVG90YWwuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgdGhpcy50YXJnZXRUb2dnbGUgPT09ICd0b3RhbCcpO1xuXG4gICAgaWYgKHRoaXMudGFyZ2V0VG9nZ2xlID09PSAndG90YWwnKSB7XG4gICAgICB0aGlzLm91dHB1dFJlYWRvdXRMYWJlbC50ZXh0Q29udGVudCA9ICdUT1RBTCBCQUxBTkNFIChQICsgSSknO1xuICAgICAgdGhpcy5vdXRwdXRSZWFkb3V0VmFsLnRleHRDb250ZW50ID0gZm9ybWF0TW9uZXkodG90YWwpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLm91dHB1dFJlYWRvdXRMYWJlbC50ZXh0Q29udGVudCA9ICdDT01QVVRFRCBJTlRFUkVTVCAoSSknO1xuICAgICAgdGhpcy5vdXRwdXRSZWFkb3V0VmFsLnRleHRDb250ZW50ID0gZm9ybWF0TW9uZXkoaW50ZXJlc3QpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlRXJyb3JDb25zb2xlKCk6IHZvaWQge1xuICAgIGlmICghdGhpcy5jdXJyZW50VGlja2V0IHx8IHRoaXMuY3VycmVudFRpY2tldC5raW5kICE9PSAnZXJyb3InKSByZXR1cm47XG4gICAgY29uc3QgZSA9IHRoaXMuY3VycmVudFRpY2tldDtcbiAgICBjb25zdCBtYXhWYWwgPSBNYXRoLm1heChlLmVzdGltYXRlLCBlLmFjdHVhbCwgMSk7XG4gICAgdGhpcy5iYXJFc3RpbWF0ZS5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoKGUuZXN0aW1hdGUgLyBtYXhWYWwpICogMTAwKX0lYDtcbiAgICB0aGlzLmJhckFjdHVhbC5zdHlsZS53aWR0aCA9IGAke01hdGgucm91bmQoKGUuYWN0dWFsIC8gbWF4VmFsKSAqIDEwMCl9JWA7XG4gICAgdGhpcy5jb21wYXJlRXN0VmFsLnRleHRDb250ZW50ID0gZm9ybWF0VW5pdFZhbChlLmVzdGltYXRlLCBlLml0ZW1Vbml0KTtcbiAgICB0aGlzLmNvbXBhcmVBY3RWYWwudGV4dENvbnRlbnQgPSBmb3JtYXRVbml0VmFsKGUuYWN0dWFsLCBlLml0ZW1Vbml0KTtcbiAgICB0aGlzLmNvbXBhcmVEaWZmVmFsLnRleHRDb250ZW50ID0gZm9ybWF0VW5pdFZhbChNYXRoLmFicyhlLmFjdHVhbCAtIGUuZXN0aW1hdGUpLCBlLml0ZW1Vbml0KTtcblxuICAgIGNvbnN0IHBjdFN0ciA9IE51bWJlci5pc0ludGVnZXIodGhpcy5lcnJWYWx1ZSkgPyBgJHt0aGlzLmVyclZhbHVlfSVgIDogYCR7dGhpcy5lcnJWYWx1ZS50b0ZpeGVkKDEpfSVgO1xuICAgIHRoaXMudmFsRXJyLnRleHRDb250ZW50ID0gcGN0U3RyO1xuICB9XG5cbiAgcHJpdmF0ZSBoYW5kbGVTdGFtcFN1Ym1pdCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCAhdGhpcy5jdXJyZW50VGlja2V0IHx8IHRoaXMuc3RhbXBMb2NrZWQpIHJldHVybjtcbiAgICB0aGlzLmF0dGVtcHRzKys7XG5cbiAgICBpZiAodGhpcy5jdXJyZW50VGlja2V0LmtpbmQgPT09ICdpbnRlcmVzdCcpIHtcbiAgICAgIGNvbnN0IHQgPSB0aGlzLmN1cnJlbnRUaWNrZXQ7XG4gICAgICBjb25zdCBwID0gUFJJTkNJUEFMX1NURVBTW3RoaXMucEluZGV4XTtcbiAgICAgIGNvbnN0IHJQY3QgPSBSQVRFX1NURVBTW3RoaXMuckluZGV4XTtcbiAgICAgIGNvbnN0IHRZciA9IFRJTUVfWUVBUl9TVEVQU1t0aGlzLnRJbmRleF07XG4gICAgICBjb25zdCBpbnRlcmVzdCA9IHJvdW5kTW9uZXkocCAqIChyUGN0IC8gMTAwKSAqIHRZcik7XG4gICAgICBjb25zdCBjb21wdXRlZCA9IHRoaXMudGFyZ2V0VG9nZ2xlID09PSAndG90YWwnID8gcm91bmRNb25leShwICsgaW50ZXJlc3QpIDogaW50ZXJlc3Q7XG5cbiAgICAgIGNvbnN0IGV4YWN0TWF0Y2ggPVxuICAgICAgICBwID09PSB0LnByaW5jaXBhbCAmJlxuICAgICAgICByUGN0ID09PSB0LnJhdGVQY3QgJiZcbiAgICAgICAgTWF0aC5hYnModFlyIC0gdC50aW1lWWVhcnMpIDwgMC4wMDEgJiZcbiAgICAgICAgdGhpcy50YXJnZXRUb2dnbGUgPT09IHQudGFyZ2V0VHlwZTtcblxuICAgICAgaWYgKGV4YWN0TWF0Y2gpIHtcbiAgICAgICAgdGhpcy5vblRpY2tldFN1Y2Nlc3MoZm9ybWF0TW9uZXkoY29tcHV0ZWQpLCBNYXRoLm1heCgyNSwgTWF0aC5yb3VuZCh0LmV4cGVjdGVkSW50ZXJlc3QgKyAyMCkpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFNtYXJ0IEdyYWRlIDcgZWR1Y2F0aW9uYWwgZGlhZ25vc3RpY3MhXG4gICAgICAgIGxldCB0aXRsZSA9ICdMZWRnZXIgTWlzYmFsYW5jZWQnO1xuICAgICAgICBsZXQgZGV0YWlsID0gJ0NoZWNrIGVhY2ggZGlhbCBhZ2FpbnN0IHRoZSBjZXJ0aWZpY2F0ZSB0ZXJtcy4nO1xuXG4gICAgICAgIGlmICh0LmlzTW9udGhzICYmIHQucmF3TW9udGhzICYmIE1hdGguYWJzKHRZciAtIHQucmF3TW9udGhzKSA8IDAuMDEpIHtcbiAgICAgICAgICB0aXRsZSA9ICdUaW1lIENvbnZlcnNpb24gRXJyb3IhJztcbiAgICAgICAgICBkZXRhaWwgPSBgQ29udmVydCBtb250aHMgdG8geWVhcnM6ICR7dC5yYXdNb250aHN9IG1vbnRocyBcdTAwRjcgMTIgPSAke3QudGltZVllYXJzfSB5ZWFycyAobm90ICR7dC5yYXdNb250aHN9IHllYXJzKS5gO1xuICAgICAgICB9IGVsc2UgaWYgKE1hdGguYWJzKHRZciAtIHQudGltZVllYXJzKSA+PSAwLjAwMSkge1xuICAgICAgICAgIHRpdGxlID0gJ0NoZWNrIFRpbWUgKHQgaW4geWVhcnMpJztcbiAgICAgICAgICBkZXRhaWwgPSB0LmlzTW9udGhzICYmIHQucmF3TW9udGhzXG4gICAgICAgICAgICA/IGAke3QudGltZURpc3BsYXl9IGVxdWFscyAke3QucmF3TW9udGhzfSBcdTAwRjcgMTIgPSAke3QudGltZVllYXJzfSB5ZWFycy5gXG4gICAgICAgICAgICA6IGBEaWFsIFRpbWUgKHQpIHRvICR7dC50aW1lWWVhcnN9ICR7dC50aW1lWWVhcnMgPT09IDEgPyAneWVhcicgOiAneWVhcnMnfS5gO1xuICAgICAgICB9IGVsc2UgaWYgKHAgIT09IHQucHJpbmNpcGFsKSB7XG4gICAgICAgICAgdGl0bGUgPSAnQ2hlY2sgUHJpbmNpcGFsIChQKSc7XG4gICAgICAgICAgZGV0YWlsID0gYFRoZSBjZXJ0aWZpY2F0ZSBQcmluY2lwYWwgaXMgJHtmb3JtYXRNb25leSh0LnByaW5jaXBhbCl9LCBub3QgJHtmb3JtYXRNb25leShwKX0uYDtcbiAgICAgICAgfSBlbHNlIGlmIChyUGN0ICE9PSB0LnJhdGVQY3QpIHtcbiAgICAgICAgICB0aXRsZSA9ICdDaGVjayBBbm51YWwgUmF0ZSAociknO1xuICAgICAgICAgIGRldGFpbCA9IGBUaGUgY2VydGlmaWNhdGUgUmF0ZSBpcyAke3QucmF0ZVBjdH0lLCBub3QgJHtyUGN0fSUuYDtcbiAgICAgICAgfSBlbHNlIGlmICh0aGlzLnRhcmdldFRvZ2dsZSAhPT0gdC50YXJnZXRUeXBlKSB7XG4gICAgICAgICAgdGl0bGUgPSAnQ2hlY2sgUmVxdWlyZWQgU3RhbXAgVmFsdWUnO1xuICAgICAgICAgIGRldGFpbCA9XG4gICAgICAgICAgICB0LnRhcmdldFR5cGUgPT09ICd0b3RhbCdcbiAgICAgICAgICAgICAgPyAnVGhpcyB0aWNrZXQgYXNrcyBmb3IgVG90YWwgQmFsYW5jZSAoUCArIEkpLiBTd2l0Y2ggdGhlIHRvZ2dsZSB0byBUb3RhbCAoUCArIEkpISdcbiAgICAgICAgICAgICAgOiAnVGhpcyB0aWNrZXQgYXNrcyBmb3IgSW50ZXJlc3QgRWFybmVkIChJKSBvbmx5LiBTd2l0Y2ggdGhlIHRvZ2dsZSB0byBJbnRlcmVzdCAoSSkhJztcbiAgICAgICAgfVxuICAgICAgICB0aGlzLm9uVGlja2V0RXJyb3IodGl0bGUsIGRldGFpbCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGNvbnN0IGUgPSB0aGlzLmN1cnJlbnRUaWNrZXQ7XG4gICAgICBpZiAoTWF0aC5hYnModGhpcy5lcnJWYWx1ZSAtIGUuZXhwZWN0ZWRFcnJvclBjdCkgPCAwLjA1KSB7XG4gICAgICAgIGNvbnN0IGxhYmVsID0gTnVtYmVyLmlzSW50ZWdlcihlLmV4cGVjdGVkRXJyb3JQY3QpXG4gICAgICAgICAgPyBgJHtlLmV4cGVjdGVkRXJyb3JQY3R9JSBFUlJgXG4gICAgICAgICAgOiBgJHtlLmV4cGVjdGVkRXJyb3JQY3QudG9GaXhlZCgxKX0lIEVSUmA7XG4gICAgICAgIHRoaXMub25UaWNrZXRTdWNjZXNzKGxhYmVsLCA2MCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBjb25zdCBkaWZmID0gTWF0aC5hYnMoZS5hY3R1YWwgLSBlLmVzdGltYXRlKTtcbiAgICAgICAgY29uc3Qgd3JvbmdEaXZCeUVzdCA9IE1hdGgucm91bmQoKChkaWZmIC8gZS5lc3RpbWF0ZSkgKiAxMDApICogMikgLyAyO1xuICAgICAgICBsZXQgdGl0bGUgPSAnQXVkaXQgRGlzY3JlcGFuY3knO1xuICAgICAgICBsZXQgZGV0YWlsID0gYFVzZSB8QWN0dWFsIFx1MjIxMiBFc3RpbWF0ZXwgXHUwMEY3IEFjdHVhbCBcdTAwRDcgMTAwJSA9ICR7ZGlmZn0gXHUwMEY3ICR7ZS5hY3R1YWx9IFx1MDBENyAxMDAlLmA7XG4gICAgICAgIGlmIChNYXRoLmFicyh0aGlzLmVyclZhbHVlIC0gd3JvbmdEaXZCeUVzdCkgPCAwLjYgJiYgTWF0aC5hYnMod3JvbmdEaXZCeUVzdCAtIGUuZXhwZWN0ZWRFcnJvclBjdCkgPiAwLjIpIHtcbiAgICAgICAgICB0aXRsZSA9ICdEaXZpZGUgYnkgQWN0dWFsLCBOb3QgRXN0aW1hdGUhJztcbiAgICAgICAgICBkZXRhaWwgPSBgUGVyY2VudCBlcnJvciBkaXZpZGVzIGJ5IHRoZSBBY3R1YWwgZmlndXJlICgke2UuYWN0dWFsfSksIG5vdCB0aGUgRXN0aW1hdGUgKCR7ZS5lc3RpbWF0ZX0pLmA7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lcnJvckZvcm11bGFCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICAgIHRoaXMuYnRuRm9ybXVsYUhpbnQudGV4dENvbnRlbnQgPSAnSGlkZSBGb3JtdWxhJztcbiAgICAgICAgdGhpcy5vblRpY2tldEVycm9yKHRpdGxlLCBkZXRhaWwpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgb25UaWNrZXRTdWNjZXNzKHNlYWxUZXh0OiBzdHJpbmcsIHZhbHVlRWFybmVkOiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLnN0YW1wTG9ja2VkID0gdHJ1ZTtcbiAgICB0aGlzLmJ0blN0YW1wLmRpc2FibGVkID0gdHJ1ZTtcbiAgICB0aGlzLmNvcnJlY3RDb3VudCsrO1xuICAgIHRoaXMucXVvdGFEb25lKys7XG4gICAgdGhpcy5zY29yZSArPSB2YWx1ZUVhcm5lZDtcblxuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5zdGFtcFNlYWxBbW91bnQudGV4dENvbnRlbnQgPSBzZWFsVGV4dDtcbiAgICB0aGlzLnN0YW1wU2VhbC5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIGJhbmtBdWRpby5wbGF5KCdzdGFtcF9zdWNjZXNzJyk7XG4gICAgc2V0VGltZW91dCgoKSA9PiBiYW5rQXVkaW8ucGxheSgnY29pbl9jbGluaycsIHsgdm9sdW1lOiAwLjU1IH0pLCAxNjApO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oMTgpO1xuXG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdkZXNrOnN0YW1wLXN1Y2Nlc3MnLCB7XG4gICAgICBhbW91bnRUZXh0OiBzZWFsVGV4dCxcbiAgICAgIHRvdGFsQmFsYW5jZWRDb3VudDogdGhpcy5xdW90YURvbmUsXG4gICAgfSk7XG5cbiAgICAvLyBVcGRhdGUgcGVyc2lzdGVudCBzdGF0c1xuICAgIHRoaXMuc2F2ZURhdGEubGlmZXRpbWVCYWxhbmNlZCArPSB2YWx1ZUVhcm5lZDtcbiAgICB0aGlzLnNhdmVEYXRhLmxpZmV0aW1lVGlja2V0cyArPSAxO1xuICAgIHRoaXMuc2F2ZURhdGEuaGlnaFNjb3JlID0gTWF0aC5tYXgodGhpcy5zYXZlRGF0YS5oaWdoU2NvcmUsIHRoaXMuc2NvcmUpO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCdicmFzc19sZWRnZXJfc2F2ZScsIHRoaXMuc2F2ZURhdGEpO1xuXG4gICAgdGhpcy51cGRhdGVIdWQoKTtcblxuICAgIGlmICh0aGlzLnF1b3RhRG9uZSA+PSB0aGlzLnF1b3RhVGFyZ2V0KSB7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHRoaXMudHJpZ2dlclByb21vdGlvbigpLCA3ODApO1xuICAgIH0gZWxzZSB7XG4gICAgICBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgICAgICBiYW5rQXVkaW8ucGxheSgncGFwZXJfc2xpZGUnKTtcbiAgICAgICAgICB0aGlzLmxvYWROZXh0VGlja2V0KCk7XG4gICAgICAgIH1cbiAgICAgIH0sIDc4MCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBvblRpY2tldEVycm9yKHRpdGxlOiBzdHJpbmcsIGRldGFpbDogc3RyaW5nKTogdm9pZCB7XG4gICAgYmFua0F1ZGlvLnBsYXkoJ2xlZGdlcl9lcnJvcicpO1xuICAgIG5hdmlnYXRvci52aWJyYXRlPy4oWzIwLCA0MCwgMjBdKTtcbiAgICBnYW1lRXZlbnRzLmVtaXQoJ2Rlc2s6c3RhbXAtZXJyb3InKTtcblxuICAgIHRoaXMuZmVlZGJhY2tUaXRsZS50ZXh0Q29udGVudCA9IHRpdGxlO1xuICAgIHRoaXMuZmVlZGJhY2tEZXRhaWwudGV4dENvbnRlbnQgPSBkZXRhaWw7XG4gICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcblxuICAgIHRoaXMubGVkZ2VyQ2FyZC5jbGFzc0xpc3QucmVtb3ZlKCdzaGFrZScpO1xuICAgIHZvaWQgdGhpcy5sZWRnZXJDYXJkLm9mZnNldFdpZHRoO1xuICAgIHRoaXMubGVkZ2VyQ2FyZC5jbGFzc0xpc3QuYWRkKCdzaGFrZScpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUHJvbW90aW9uKCk6IHZvaWQge1xuICAgIHRoaXMuc2NyZWVuID0gJ3Byb21vdGlvbic7XG4gICAgY29uc3QgbmV4dFJhbmsgPSBnZXROZXh0UmFua1RpdGxlKHRoaXMuZGF5KTtcbiAgICBpZiAodGhpcy5kYXkgKyAxID4gdGhpcy5zYXZlRGF0YS5oaWdoZXN0RGF5KSB7XG4gICAgICB0aGlzLnNhdmVEYXRhLmhpZ2hlc3REYXkgPSB0aGlzLmRheSArIDE7XG4gICAgICB0aGlzLnNhdmVEYXRhLmJlc3RSYW5rID0gbmV4dFJhbms7XG4gICAgfVxuICAgIHZvaWQgc2F2ZVN0YXRlKCdicmFzc19sZWRnZXJfc2F2ZScsIHRoaXMuc2F2ZURhdGEpO1xuXG4gICAgYmFua0F1ZGlvLnBsYXkoJ3Byb21vdGlvbl9mYW5mYXJlJyk7XG4gICAgZ2FtZUV2ZW50cy5lbWl0KCdkZXNrOnByb21vdGlvbicpO1xuXG4gICAgY29uc3QgYWNjID0gdGhpcy5hdHRlbXB0cyA+IDAgPyBNYXRoLnJvdW5kKCh0aGlzLmNvcnJlY3RDb3VudCAvIHRoaXMuYXR0ZW1wdHMpICogMTAwKSA6IDEwMDtcbiAgICB0aGlzLnJlc3VsdFBvcnRyYWl0UHJvdWQuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRQb3J0cmFpdFN0ZXJuLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVzdWx0S2lja2VyLnRleHRDb250ZW50ID0gJ0RBSUxZIFFVT1RBIEJBTEFOQ0VEJztcbiAgICB0aGlzLnJlc3VsdEtpY2tlci5jbGFzc0xpc3QucmVtb3ZlKCdsZWN0dXJlJyk7XG4gICAgdGhpcy5yZXN1bHRIZWFkaW5nLnRleHRDb250ZW50ID1cbiAgICAgIG5leHRSYW5rID09PSB0aGlzLnJhbmsgPyBgRGF5ICR7dGhpcy5kYXl9IEhvbm9ycyFgIDogYFByb21vdGVkIHRvICR7bmV4dFJhbmt9IWA7XG4gICAgdGhpcy5yZXN1bHREaWFsb2d1ZS50ZXh0Q29udGVudCA9IFBST01PVElPTl9MSU5FU1sodGhpcy5kYXkgLSAxKSAlIFBST01PVElPTl9MSU5FUy5sZW5ndGhdO1xuICAgIHRoaXMucmVzdWx0VGlja2V0cy50ZXh0Q29udGVudCA9IGAke3RoaXMucXVvdGFEb25lfSAvICR7dGhpcy5xdW90YVRhcmdldH1gO1xuICAgIHRoaXMucmVzdWx0VG90YWwudGV4dENvbnRlbnQgPSBmb3JtYXRNb25leSh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnJlc3VsdEFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHRoaXMuYnRuUmVzdWx0UHJpbWFyeS50ZXh0Q29udGVudCA9IGBTdGFydCBEYXkgJHt0aGlzLmRheSArIDF9YDtcbiAgICB0aGlzLnJlc3VsdE92ZXJsYXkuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gIH1cblxuICBwcml2YXRlIHRyaWdnZXJIZWFkQmFua2VyTGVjdHVyZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNjcmVlbiA9ICdsZWN0dXJlJztcbiAgICBiYW5rQXVkaW8ucGxheSgnbGVkZ2VyX2Vycm9yJyk7XG5cbiAgICBjb25zdCBhY2MgPSB0aGlzLmF0dGVtcHRzID4gMCA/IE1hdGgucm91bmQoKHRoaXMuY29ycmVjdENvdW50IC8gdGhpcy5hdHRlbXB0cykgKiAxMDApIDogMDtcbiAgICB0aGlzLnJlc3VsdFBvcnRyYWl0UHJvdWQuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgdGhpcy5yZXN1bHRQb3J0cmFpdFN0ZXJuLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgIHRoaXMucmVzdWx0S2lja2VyLnRleHRDb250ZW50ID0gJzU6MDAgUE0gXHUyMDE0IENMT1NJTkcgQkVMTCc7XG4gICAgdGhpcy5yZXN1bHRLaWNrZXIuY2xhc3NMaXN0LmFkZCgnbGVjdHVyZScpO1xuICAgIHRoaXMucmVzdWx0SGVhZGluZy50ZXh0Q29udGVudCA9ICdBIFdvcmQgZnJvbSB0aGUgSGVhZCBCYW5rZXInO1xuICAgIHRoaXMucmVzdWx0RGlhbG9ndWUudGV4dENvbnRlbnQgPSBMRUNUVVJFX0xJTkVTWyh0aGlzLmRheSAtIDEpICUgTEVDVFVSRV9MSU5FUy5sZW5ndGhdO1xuICAgIHRoaXMucmVzdWx0VGlja2V0cy50ZXh0Q29udGVudCA9IGAke3RoaXMucXVvdGFEb25lfSAvICR7dGhpcy5xdW90YVRhcmdldH1gO1xuICAgIHRoaXMucmVzdWx0VG90YWwudGV4dENvbnRlbnQgPSBmb3JtYXRNb25leSh0aGlzLnNjb3JlKTtcbiAgICB0aGlzLnJlc3VsdEFjY3VyYWN5LnRleHRDb250ZW50ID0gYCR7YWNjfSVgO1xuICAgIHRoaXMuYnRuUmVzdWx0UHJpbWFyeS50ZXh0Q29udGVudCA9IGBSZXRyeSBEYXkgJHt0aGlzLmRheX1gO1xuICAgIHRoaXMucmVzdWx0T3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfVxuXG4gIHByaXZhdGUgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgdGhpcy50aW1lUmVtYWluaW5nID0gTWF0aC5tYXgoMCwgdGhpcy50aW1lUmVtYWluaW5nIC0gZHQpO1xuICAgIHRoaXMudXBkYXRlQ2xvY2tEaXNwbGF5KCk7XG5cbiAgICAvLyBHZW50bGUgYnJhc3MgY2xvY2sgdGljayBpbiB0aGUgZmluYWwgMTUgc2Vjb25kc1xuICAgIGNvbnN0IHdob2xlU2VjID0gTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZyk7XG4gICAgaWYgKHdob2xlU2VjIDw9IDE1ICYmIHdob2xlU2VjID4gMCAmJiB3aG9sZVNlYyAhPT0gdGhpcy5sYXN0VGlja1NlY29uZCkge1xuICAgICAgdGhpcy5sYXN0VGlja1NlY29uZCA9IHdob2xlU2VjO1xuICAgICAgYmFua0F1ZGlvLnBsYXkoJ2Nsb2NrX3RpY2snLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy50aW1lUmVtYWluaW5nIDw9IDApIHtcbiAgICAgIHRoaXMudHJpZ2dlckhlYWRCYW5rZXJMZWN0dXJlKCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB1cGRhdGVIdWQoKTogdm9pZCB7XG4gICAgdGhpcy5odWREYXkudGV4dENvbnRlbnQgPSBTdHJpbmcodGhpcy5kYXkpO1xuICAgIHRoaXMuaHVkUmFuay50ZXh0Q29udGVudCA9IHRoaXMucmFuaztcbiAgICB0aGlzLmh1ZFF1b3RhVGV4dC50ZXh0Q29udGVudCA9IGAke3RoaXMucXVvdGFEb25lfSAvICR7dGhpcy5xdW90YVRhcmdldH1gO1xuICAgIGNvbnN0IHBjdCA9IE1hdGgubWluKDEwMCwgTWF0aC5yb3VuZCgodGhpcy5xdW90YURvbmUgLyBNYXRoLm1heCgxLCB0aGlzLnF1b3RhVGFyZ2V0KSkgKiAxMDApKTtcbiAgICB0aGlzLmh1ZFF1b3RhRmlsbC5zdHlsZS53aWR0aCA9IGAke3BjdH0lYDtcbiAgICB0aGlzLmh1ZFNjb3JlLnRleHRDb250ZW50ID0gZm9ybWF0TW9uZXkodGhpcy5zY29yZSk7XG4gICAgdGhpcy51cGRhdGVDbG9ja0Rpc3BsYXkoKTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlQ2xvY2tEaXNwbGF5KCk6IHZvaWQge1xuICAgIGNvbnN0IGVsYXBzZWRSYXRpbyA9IDEgLSB0aGlzLnRpbWVSZW1haW5pbmcgLyBNYXRoLm1heCgxLCB0aGlzLnNoaWZ0RHVyYXRpb24pO1xuICAgIC8vIE1hcCAwLi4xIHRvIDk6MDAgQU0gLi4gNTowMCBQTSAoOCBob3VycyA9IDQ4MCBtaW51dGVzKVxuICAgIGNvbnN0IHRvdGFsTWludXRlcyA9IE1hdGgucm91bmQoOSAqIDYwICsgZWxhcHNlZFJhdGlvICogOCAqIDYwKTtcbiAgICBjb25zdCBocjI0ID0gTWF0aC5mbG9vcih0b3RhbE1pbnV0ZXMgLyA2MCk7XG4gICAgY29uc3QgbWlucyA9IHRvdGFsTWludXRlcyAlIDYwO1xuICAgIGNvbnN0IGFtcG0gPSBocjI0ID49IDEyID8gJ1BNJyA6ICdBTSc7XG4gICAgY29uc3QgaHIxMiA9IGhyMjQgPiAxMiA/IGhyMjQgLSAxMiA6IGhyMjQ7XG4gICAgdGhpcy5odWRDbG9jay50ZXh0Q29udGVudCA9IGAke2hyMTJ9OiR7U3RyaW5nKG1pbnMpLnBhZFN0YXJ0KDIsICcwJyl9ICR7YW1wbX1gO1xuXG4gICAgY29uc3QgcmVtU2VjID0gTWF0aC5jZWlsKHRoaXMudGltZVJlbWFpbmluZyk7XG4gICAgY29uc3QgbSA9IE1hdGguZmxvb3IocmVtU2VjIC8gNjApO1xuICAgIGNvbnN0IHMgPSByZW1TZWMgJSA2MDtcbiAgICB0aGlzLmh1ZFRpbWVyU2VjLnRleHRDb250ZW50ID0gYCR7bX06JHtTdHJpbmcocykucGFkU3RhcnQoMiwgJzAnKX1gO1xuICAgIHRoaXMuaHVkQ2xvY2tQbGF0ZS5jbGFzc0xpc3QudG9nZ2xlKCd1cmdlbnQnLCByZW1TZWMgPD0gMTUpO1xuICB9XG5cbiAgcHJpdmF0ZSBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICByZXR1cm4ge1xuICAgICAgc2NyZWVuOiB0aGlzLnNjcmVlbixcbiAgICAgIG1vZGU6IHRoaXMubW9kZSxcbiAgICAgIGRheTogdGhpcy5kYXksXG4gICAgICByYW5rOiB0aGlzLnJhbmssXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiBNYXRoLm1heCgxLCB0aGlzLnF1b3RhVGFyZ2V0IC0gdGhpcy5xdW90YURvbmUpLFxuICAgICAgcXVvdGFEb25lOiB0aGlzLnF1b3RhRG9uZSxcbiAgICAgIHF1b3RhVGFyZ2V0OiB0aGlzLnF1b3RhVGFyZ2V0LFxuICAgICAgdGltZVJlbWFpbmluZzogTWF0aC5yb3VuZCh0aGlzLnRpbWVSZW1haW5pbmcgKiAxMCkgLyAxMCxcbiAgICAgIHNoaWZ0RHVyYXRpb246IHRoaXMuc2hpZnREdXJhdGlvbixcbiAgICAgIGF0dGVtcHRzOiB0aGlzLmF0dGVtcHRzLFxuICAgICAgY29ycmVjdENvdW50OiB0aGlzLmNvcnJlY3RDb3VudCxcbiAgICAgIHBsYXllcjogeyB4OiAwLCB5OiAwLCByYW5rOiB0aGlzLnJhbmsgfSxcbiAgICAgIGN1cnJlbnRUaWNrZXQ6IHRoaXMuY3VycmVudFRpY2tldCxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIHNvbHZlQ3VycmVudEZvclRlc3QoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgIXRoaXMuY3VycmVudFRpY2tldCkgcmV0dXJuO1xuICAgIGlmICh0aGlzLmN1cnJlbnRUaWNrZXQua2luZCA9PT0gJ2ludGVyZXN0Jykge1xuICAgICAgY29uc3QgdCA9IHRoaXMuY3VycmVudFRpY2tldDtcbiAgICAgIGNvbnN0IHBpID0gUFJJTkNJUEFMX1NURVBTLmluZGV4T2YodC5wcmluY2lwYWwpO1xuICAgICAgY29uc3QgcmkgPSBSQVRFX1NURVBTLmluZGV4T2YodC5yYXRlUGN0KTtcbiAgICAgIGNvbnN0IHRpID0gVElNRV9ZRUFSX1NURVBTLmZpbmRJbmRleCgodikgPT4gTWF0aC5hYnModiAtIHQudGltZVllYXJzKSA8IDAuMDAxKTtcbiAgICAgIGlmIChwaSA+PSAwKSB0aGlzLnBJbmRleCA9IHBpO1xuICAgICAgaWYgKHJpID49IDApIHRoaXMuckluZGV4ID0gcmk7XG4gICAgICBpZiAodGkgPj0gMCkgdGhpcy50SW5kZXggPSB0aTtcbiAgICAgIHRoaXMudGFyZ2V0VG9nZ2xlID0gdC50YXJnZXRUeXBlO1xuICAgICAgdGhpcy5zbGlkZXJQLnZhbHVlID0gU3RyaW5nKHRoaXMucEluZGV4KTtcbiAgICAgIHRoaXMuc2xpZGVyUi52YWx1ZSA9IFN0cmluZyh0aGlzLnJJbmRleCk7XG4gICAgICB0aGlzLnNsaWRlclQudmFsdWUgPSBTdHJpbmcodGhpcy50SW5kZXgpO1xuICAgICAgdGhpcy51cGRhdGVJbnRlcmVzdENvbnNvbGUoKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5lcnJWYWx1ZSA9IHRoaXMuY3VycmVudFRpY2tldC5leHBlY3RlZEVycm9yUGN0O1xuICAgICAgdGhpcy5zbGlkZXJFcnIudmFsdWUgPSBTdHJpbmcodGhpcy5lcnJWYWx1ZSk7XG4gICAgICB0aGlzLnVwZGF0ZUVycm9yQ29uc29sZSgpO1xuICAgIH1cbiAgICB0aGlzLmhhbmRsZVN0YW1wU3VibWl0KCk7XG4gIH1cblxuICBwcml2YXRlIHJlZ2lzdGVyV2luZG93SGFuZGxlKCk6IHZvaWQge1xuICAgIGNvbnN0IHNlbGYgPSB0aGlzO1xuICAgIHdpbmRvdy5nYW1lID0ge1xuICAgICAgZ2V0IHN0YXRlKCkge1xuICAgICAgICByZXR1cm4gc2VsZi5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICB9LFxuICAgICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGguY2VpbChzZWNvbmRzIC8gMC4xKSk7XG4gICAgICAgIGNvbnN0IGR0ID0gc2Vjb25kcyAvIHN0ZXBzO1xuICAgICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgICBzZWxmLnN0ZXBTaW11bGF0aW9uKGR0KTtcbiAgICAgICAgfVxuICAgICAgfSxcbiAgICAgIHBhdXNlKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IHRydWU7XG4gICAgICB9LFxuICAgICAgcmVzdW1lKCkge1xuICAgICAgICBzZWxmLnBhdXNlZCA9IGZhbHNlO1xuICAgICAgfSxcbiAgICAgIHN0YXJ0U2hpZnQoZGF5PzogbnVtYmVyKSB7XG4gICAgICAgIHNlbGYuc3RhcnRTaGlmdChkYXkgPz8gc2VsZi5kYXkpO1xuICAgICAgfSxcbiAgICAgIHNvbHZlQ3VycmVudEZvclRlc3QoKSB7XG4gICAgICAgIHNlbGYuc29sdmVDdXJyZW50Rm9yVGVzdCgpO1xuICAgICAgfSxcbiAgICB9O1xuICB9XG59XG5cbmNvbnN0IGFwcCA9IG5ldyBCcmFzc0xlZGdlckdhbWUoKTtcbnZvaWQgYXBwLmJvb3QoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBnYW1lRXZlbnRzIH0gZnJvbSAnLi4vZXZlbnRzJztcblxuZXhwb3J0IGNsYXNzIERlc2tTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHByaXZhdGUgYmchOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgaW5rd2VsbCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzdGFtcFNwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjb2luU3RhY2s6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZVtdID0gW107XG4gIHByaXZhdGUgc3RhbXBCYXNlWCA9IDA7XG4gIHByaXZhdGUgc3RhbXBCYXNlWSA9IDA7XG4gIHByaXZhdGUgY3VycmVudENvaW5Db3VudCA9IDA7XG5cbiAgcHJpdmF0ZSBib3VuZE9uU3RhbXBTdWNjZXNzITogKHA6IHsgYW1vdW50VGV4dDogc3RyaW5nOyB0b3RhbEJhbGFuY2VkQ291bnQ6IG51bWJlciB9KSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kT25TdGFtcEVycm9yITogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZE9uUHJvbW90aW9uITogKCkgPT4gdm9pZDtcbiAgcHJpdmF0ZSBib3VuZE9uTmV3U2hpZnQhOiAocDogeyBxdW90YURvbmU6IG51bWJlciB9KSA9PiB2b2lkO1xuICBwcml2YXRlIGJvdW5kT25SZXNpemUhOiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoJ0Rlc2tTY2VuZScpO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JhbmtfZGVzaycsICdhc3NldHMvYmFja2dyb3VuZHMvYmFua19kZXNrLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnZ29sZGVuX3N0YW1wJywgJ2Fzc2V0cy9zcHJpdGVzL2dvbGRlbl9zdGFtcC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2dvbGRfY29pbicsICdhc3NldHMvc3ByaXRlcy9nb2xkX2NvaW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdicmFzc19pbmt3ZWxsJywgJ2Fzc2V0cy9zcHJpdGVzL2JyYXNzX2lua3dlbGwucG5nJyk7XG4gIH1cblxuICBjcmVhdGUoKTogdm9pZCB7XG4gICAgLy8gUmVzZXQgcGVyLXJ1biBjb2xsZWN0aW9ucyBvbiBzY2VuZSByZXN0YXJ0XG4gICAgdGhpcy5jb2luU3RhY2sgPSBbXTtcbiAgICB0aGlzLmN1cnJlbnRDb2luQ291bnQgPSAwO1xuXG4gICAgLy8gQ3JlYXRlIGEgY3Jpc3Agc29mdCBzcGFya2xlIHBhcnRpY2xlIHRleHR1cmUgb25jZVxuICAgIGlmICghdGhpcy50ZXh0dXJlcy5leGlzdHMoJ2dvbGRfc3BhcmtsZScpKSB7XG4gICAgICBjb25zdCBnID0gdGhpcy5tYWtlLmdyYXBoaWNzKHsgeDogMCwgeTogMCB9KTtcbiAgICAgIGcuZmlsbFN0eWxlKDB4ZmZmMWI4LCAxKTtcbiAgICAgIGcuZmlsbENpcmNsZSgxMiwgMTIsIDUpO1xuICAgICAgZy5maWxsU3R5bGUoMHhlNWI5NGMsIDAuOSk7XG4gICAgICBnLmZpbGxSZWN0KDEwLCAxLCA0LCAyMik7XG4gICAgICBnLmZpbGxSZWN0KDEsIDEwLCAyMiwgNCk7XG4gICAgICBnLmdlbmVyYXRlVGV4dHVyZSgnZ29sZF9zcGFya2xlJywgMjQsIDI0KTtcbiAgICAgIGcuZGVzdHJveSgpO1xuICAgIH1cblxuICAgIC8vIEJhY2tncm91bmQgYmFuayBkZXNrXG4gICAgdGhpcy5iZyA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdiYW5rX2Rlc2snKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDApO1xuXG4gICAgLy8gRGVjb3JhdGl2ZSB0b3AtcmlnaHQgYnJhc3MgaW5rd2VsbCAmIGZvdW50YWluIHBlblxuICAgIHRoaXMuaW5rd2VsbCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdicmFzc19pbmt3ZWxsJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgyKS5zZXRBbHBoYSgwLjkyKTtcblxuICAgIC8vIEludGVyYWN0aXZlIGJyYXNzL3dhbG51dCBzdGFtcCByZXN0aW5nIGluIGJvdHRvbS1yaWdodCBjb3JuZXJcbiAgICB0aGlzLnN0YW1wU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2dvbGRlbl9zdGFtcCcpLnNldE9yaWdpbigwLjUsIDAuNzIpLnNldERlcHRoKDEyKTtcblxuICAgIC8vIFN1YnRsZSBpZGxlIGZsb2F0IG9uIHN0YW1wIHNvIHRoZSB3b3JsZCBmZWVscyBhbGl2ZSBvbiB0aXRsZSBzY3JlZW5cbiAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgdGFyZ2V0czogdGhpcy5zdGFtcFNwcml0ZSxcbiAgICAgIGFuZ2xlOiB7IGZyb206IC0zLCB0bzogMyB9LFxuICAgICAgZHVyYXRpb246IDI0MDAsXG4gICAgICB5b3lvOiB0cnVlLFxuICAgICAgcmVwZWF0OiAtMSxcbiAgICAgIGVhc2U6ICdTaW5lLmVhc2VJbk91dCcsXG4gICAgfSk7XG5cbiAgICB0aGlzLmxheW91dCh0aGlzLnNjYWxlLndpZHRoLCB0aGlzLnNjYWxlLmhlaWdodCk7XG5cbiAgICB0aGlzLmJvdW5kT25SZXNpemUgPSAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHtcbiAgICAgIHRoaXMubGF5b3V0KGdhbWVTaXplLndpZHRoLCBnYW1lU2l6ZS5oZWlnaHQpO1xuICAgIH07XG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcblxuICAgIHRoaXMuYm91bmRPblN0YW1wU3VjY2VzcyA9ICh7IHRvdGFsQmFsYW5jZWRDb3VudCB9KSA9PiB7XG4gICAgICB0aGlzLnBsYXlTdGFtcFN1Y2Nlc3NBbmltYXRpb24odG90YWxCYWxhbmNlZENvdW50KTtcbiAgICB9O1xuICAgIHRoaXMuYm91bmRPblN0YW1wRXJyb3IgPSAoKSA9PiB7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxODAsIDAuMDA0KTtcbiAgICB9O1xuICAgIHRoaXMuYm91bmRPblByb21vdGlvbiA9ICgpID0+IHtcbiAgICAgIHRoaXMucGxheVByb21vdGlvbkNlbGVicmF0aW9uKCk7XG4gICAgfTtcbiAgICB0aGlzLmJvdW5kT25OZXdTaGlmdCA9ICh7IHF1b3RhRG9uZSB9KSA9PiB7XG4gICAgICB0aGlzLnN5bmNDb2luU3RhY2socXVvdGFEb25lKTtcbiAgICB9O1xuXG4gICAgZ2FtZUV2ZW50cy5vbignZGVzazpzdGFtcC1zdWNjZXNzJywgdGhpcy5ib3VuZE9uU3RhbXBTdWNjZXNzKTtcbiAgICBnYW1lRXZlbnRzLm9uKCdkZXNrOnN0YW1wLWVycm9yJywgdGhpcy5ib3VuZE9uU3RhbXBFcnJvcik7XG4gICAgZ2FtZUV2ZW50cy5vbignZGVzazpwcm9tb3Rpb24nLCB0aGlzLmJvdW5kT25Qcm9tb3Rpb24pO1xuICAgIGdhbWVFdmVudHMub24oJ2Rlc2s6bmV3LXNoaWZ0JywgdGhpcy5ib3VuZE9uTmV3U2hpZnQpO1xuXG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5ib3VuZE9uUmVzaXplKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCdkZXNrOnN0YW1wLXN1Y2Nlc3MnLCB0aGlzLmJvdW5kT25TdGFtcFN1Y2Nlc3MpO1xuICAgICAgZ2FtZUV2ZW50cy5vZmYoJ2Rlc2s6c3RhbXAtZXJyb3InLCB0aGlzLmJvdW5kT25TdGFtcEVycm9yKTtcbiAgICAgIGdhbWVFdmVudHMub2ZmKCdkZXNrOnByb21vdGlvbicsIHRoaXMuYm91bmRPblByb21vdGlvbik7XG4gICAgICBnYW1lRXZlbnRzLm9mZignZGVzazpuZXctc2hpZnQnLCB0aGlzLmJvdW5kT25OZXdTaGlmdCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIGxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICghdGhpcy5iZykgcmV0dXJuO1xuXG4gICAgLy8gQ292ZXIgdmlld3BvcnQgY2xlYW5seVxuICAgIGNvbnN0IHRleCA9IHRoaXMudGV4dHVyZXMuZ2V0KCdiYW5rX2Rlc2snKS5nZXRTb3VyY2VJbWFnZSgpIGFzIEhUTUxJbWFnZUVsZW1lbnQ7XG4gICAgY29uc3QgdGV4VyA9IHRleD8ud2lkdGggfHwgMjA0ODtcbiAgICBjb25zdCB0ZXhIID0gdGV4Py5oZWlnaHQgfHwgMTAyNDtcbiAgICBjb25zdCBjb3ZlclNjYWxlID0gTWF0aC5tYXgodyAvIHRleFcsIGggLyB0ZXhIKTtcbiAgICB0aGlzLmJnLnNldFBvc2l0aW9uKHcgKiAwLjUsIGggKiAwLjUpLnNldFNjYWxlKGNvdmVyU2NhbGUpO1xuXG4gICAgY29uc3QgbWluRGltID0gTWF0aC5taW4odywgaCk7XG4gICAgY29uc3QgcHJvcFNjYWxlID0gUGhhc2VyLk1hdGguQ2xhbXAobWluRGltIC8gNzYwLCAwLjQ1LCAxLjApO1xuXG4gICAgLy8gUGxhY2UgaW5rd2VsbCBnZW50bHkgaW4gdXBwZXItcmlnaHQgbWFyZ2luXG4gICAgdGhpcy5pbmt3ZWxsLnNldFBvc2l0aW9uKHcgLSA3MiAqIHByb3BTY2FsZSwgOTIgKiBwcm9wU2NhbGUpLnNldFNjYWxlKDAuMzIgKiBwcm9wU2NhbGUpO1xuXG4gICAgLy8gUGxhY2UgZ29sZGVuIHN0YW1wIGluIGxvd2VyLXJpZ2h0IGRlc2sgY29ybmVyXG4gICAgdGhpcy5zdGFtcEJhc2VYID0gdyAtIDY4ICogcHJvcFNjYWxlO1xuICAgIHRoaXMuc3RhbXBCYXNlWSA9IGggLSA3MCAqIHByb3BTY2FsZTtcbiAgICB0aGlzLnN0YW1wU3ByaXRlLnNldFBvc2l0aW9uKHRoaXMuc3RhbXBCYXNlWCwgdGhpcy5zdGFtcEJhc2VZKS5zZXRTY2FsZSgwLjM4ICogcHJvcFNjYWxlKTtcblxuICAgIHRoaXMucmVwb3NpdGlvbkNvaW5TdGFjayh3LCBoLCBwcm9wU2NhbGUpO1xuICB9XG5cbiAgcHJpdmF0ZSBzeW5jQ29pblN0YWNrKGNvdW50OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmN1cnJlbnRDb2luQ291bnQgPSBNYXRoLm1pbihjb3VudCwgMTApO1xuICAgIHdoaWxlICh0aGlzLmNvaW5TdGFjay5sZW5ndGggPiB0aGlzLmN1cnJlbnRDb2luQ291bnQpIHtcbiAgICAgIGNvbnN0IGMgPSB0aGlzLmNvaW5TdGFjay5wb3AoKTtcbiAgICAgIGM/LmRlc3Ryb3koKTtcbiAgICB9XG4gICAgd2hpbGUgKHRoaXMuY29pblN0YWNrLmxlbmd0aCA8IHRoaXMuY3VycmVudENvaW5Db3VudCkge1xuICAgICAgY29uc3QgY29pbiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdnb2xkX2NvaW4nKS5zZXREZXB0aCg0ICsgdGhpcy5jb2luU3RhY2subGVuZ3RoKTtcbiAgICAgIHRoaXMuY29pblN0YWNrLnB1c2goY29pbik7XG4gICAgfVxuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcbiAgICBjb25zdCBwcm9wU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcChtaW5EaW0gLyA3NjAsIDAuNDUsIDEuMCk7XG4gICAgdGhpcy5yZXBvc2l0aW9uQ29pblN0YWNrKHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0LCBwcm9wU2NhbGUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZXBvc2l0aW9uQ29pblN0YWNrKHc6IG51bWJlciwgaDogbnVtYmVyLCBwcm9wU2NhbGU6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGJhc2VYID0gNTYgKiBwcm9wU2NhbGU7XG4gICAgY29uc3QgYmFzZVkgPSBoIC0gNTYgKiBwcm9wU2NhbGU7XG4gICAgdGhpcy5jb2luU3RhY2suZm9yRWFjaCgoY29pbiwgaSkgPT4ge1xuICAgICAgY29uc3Qgaml0dGVyWCA9IChpICUgMiA9PT0gMCA/IC0zIDogMykgKiBwcm9wU2NhbGU7XG4gICAgICBjb2luXG4gICAgICAgIC5zZXRQb3NpdGlvbihiYXNlWCArIGppdHRlclgsIGJhc2VZIC0gaSAqIDggKiBwcm9wU2NhbGUpXG4gICAgICAgIC5zZXRTY2FsZSgwLjI0ICogcHJvcFNjYWxlKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcGxheVN0YW1wU3VjY2Vzc0FuaW1hdGlvbih0b3RhbEJhbGFuY2VkQ291bnQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHcgPSB0aGlzLnNjYWxlLndpZHRoO1xuICAgIGNvbnN0IGggPSB0aGlzLnNjYWxlLmhlaWdodDtcbiAgICBjb25zdCB0YXJnZXRYID0gdyAqIDAuMzY7XG4gICAgY29uc3QgdGFyZ2V0WSA9IGggKiAwLjYyO1xuICAgIGNvbnN0IG1pbkRpbSA9IE1hdGgubWluKHcsIGgpO1xuICAgIGNvbnN0IHByb3BTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKG1pbkRpbSAvIDc2MCwgMC40NSwgMS4wKTtcbiAgICBjb25zdCByZXN0U2NhbGUgPSAwLjM4ICogcHJvcFNjYWxlO1xuXG4gICAgdGhpcy50d2VlbnMua2lsbFR3ZWVuc09mKHRoaXMuc3RhbXBTcHJpdGUpO1xuICAgIHRoaXMuc3RhbXBTcHJpdGUuc2V0QW5nbGUoLTgpO1xuXG4gICAgLy8gU3dvb3AgaW4gLT4gc2xhbSBkb3duIC0+IGdvbGRlbiBmbGFzaCArIGNvbmZldHRpIHNwYXJrbGVzIC0+IHJldHVybiB0byBjb3JuZXJcbiAgICB0aGlzLnR3ZWVucy5jaGFpbih7XG4gICAgICB0YXJnZXRzOiB0aGlzLnN0YW1wU3ByaXRlLFxuICAgICAgdHdlZW5zOiBbXG4gICAgICAgIHtcbiAgICAgICAgICB4OiB0YXJnZXRYLFxuICAgICAgICAgIHk6IHRhcmdldFkgLSA0MCxcbiAgICAgICAgICBzY2FsZTogcmVzdFNjYWxlICogMS4yNSxcbiAgICAgICAgICBkdXJhdGlvbjogMTUwLFxuICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHk6IHRhcmdldFksXG4gICAgICAgICAgc2NhbGU6IHJlc3RTY2FsZSAqIDAuOTIsXG4gICAgICAgICAgZHVyYXRpb246IDc1LFxuICAgICAgICAgIGVhc2U6ICdDdWJpYy5lYXNlSW4nLFxuICAgICAgICAgIG9uQ29tcGxldGU6ICgpID0+IHtcbiAgICAgICAgICAgIHRoaXMuc3Bhd25Hb2xkZW5JbmtCdXJzdCh0YXJnZXRYLCB0YXJnZXRZKTtcbiAgICAgICAgICAgIHRoaXMuc3luY0NvaW5TdGFjayh0b3RhbEJhbGFuY2VkQ291bnQpO1xuICAgICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoOTAsIDAuMDAyNSk7XG4gICAgICAgICAgfSxcbiAgICAgICAgfSxcbiAgICAgICAge1xuICAgICAgICAgIHk6IHRhcmdldFkgLSAyNixcbiAgICAgICAgICBzY2FsZTogcmVzdFNjYWxlICogMS4wOCxcbiAgICAgICAgICBkdXJhdGlvbjogMTMwLFxuICAgICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICB9LFxuICAgICAgICB7XG4gICAgICAgICAgeDogdGhpcy5zdGFtcEJhc2VYLFxuICAgICAgICAgIHk6IHRoaXMuc3RhbXBCYXNlWSxcbiAgICAgICAgICBzY2FsZTogcmVzdFNjYWxlLFxuICAgICAgICAgIGFuZ2xlOiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiAyODAsXG4gICAgICAgICAgZWFzZTogJ0N1YmljLmVhc2VJbk91dCcsXG4gICAgICAgIH0sXG4gICAgICBdLFxuICAgIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3bkdvbGRlbklua0J1cnN0KHg6IG51bWJlciwgeTogbnVtYmVyKTogdm9pZCB7XG4gICAgLy8gR2xvd2luZyBnb2xkZW4gaW5rIHJpbmdcbiAgICBjb25zdCByaW5nID0gdGhpcy5hZGQuY2lyY2xlKHgsIHksIDIyLCAweGYyYzk0YywgMC40Mikuc2V0RGVwdGgoMTEpO1xuICAgIHJpbmcuc2V0U3Ryb2tlU3R5bGUoNCwgMHhmZmU5OTksIDAuOTUpO1xuICAgIHRoaXMudHdlZW5zLmFkZCh7XG4gICAgICB0YXJnZXRzOiByaW5nLFxuICAgICAgc2NhbGU6IDMuNCxcbiAgICAgIGFscGhhOiAwLFxuICAgICAgZHVyYXRpb246IDQ2MCxcbiAgICAgIGVhc2U6ICdDdWJpYy5lYXNlT3V0JyxcbiAgICAgIG9uQ29tcGxldGU6ICgpID0+IHJpbmcuZGVzdHJveSgpLFxuICAgIH0pO1xuXG4gICAgLy8gU3BhcmtsZXMgJiBjb25mZXR0aVxuICAgIGNvbnN0IHNwYXJrbGVzID0gdGhpcy5hZGQucGFydGljbGVzKHgsIHksICdnb2xkX3NwYXJrbGUnLCB7XG4gICAgICBzcGVlZDogeyBtaW46IDkwLCBtYXg6IDI2MCB9LFxuICAgICAgYW5nbGU6IHsgbWluOiAwLCBtYXg6IDM2MCB9LFxuICAgICAgc2NhbGU6IHsgc3RhcnQ6IDEuMSwgZW5kOiAwIH0sXG4gICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICBsaWZlc3BhbjogeyBtaW46IDQ1MCwgbWF4OiA4NTAgfSxcbiAgICAgIGdyYXZpdHlZOiAxNjAsXG4gICAgICB0aW50OiBbMHhmZmYyYjIsIDB4ZTdiZTYyLCAweGM5OWEzYiwgMHg4MmM0OWFdLFxuICAgICAgZW1pdHRpbmc6IGZhbHNlLFxuICAgIH0pO1xuICAgIHNwYXJrbGVzLnNldERlcHRoKDE1KTtcbiAgICBzcGFya2xlcy5leHBsb2RlKDI2KTtcblxuICAgIC8vIEZseWluZyBnb2xkIGNvaW5zXG4gICAgY29uc3QgY29pbnMgPSB0aGlzLmFkZC5wYXJ0aWNsZXMoeCwgeSwgJ2dvbGRfY29pbicsIHtcbiAgICAgIHNwZWVkOiB7IG1pbjogMTEwLCBtYXg6IDI0MCB9LFxuICAgICAgYW5nbGU6IHsgbWluOiAyMTAsIG1heDogMzMwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMC4xNiwgZW5kOiAwLjA4IH0sXG4gICAgICByb3RhdGU6IHsgbWluOiAtMTgwLCBtYXg6IDE4MCB9LFxuICAgICAgYWxwaGE6IHsgc3RhcnQ6IDEsIGVuZDogMCB9LFxuICAgICAgbGlmZXNwYW46IDc1MCxcbiAgICAgIGdyYXZpdHlZOiAzNjAsXG4gICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgfSk7XG4gICAgY29pbnMuc2V0RGVwdGgoMTQpO1xuICAgIGNvaW5zLmV4cGxvZGUoNyk7XG5cbiAgICB0aGlzLnRpbWUuZGVsYXllZENhbGwoOTUwLCAoKSA9PiB7XG4gICAgICBzcGFya2xlcy5kZXN0cm95KCk7XG4gICAgICBjb2lucy5kZXN0cm95KCk7XG4gICAgfSk7XG4gIH1cblxuICBwcml2YXRlIHBsYXlQcm9tb3Rpb25DZWxlYnJhdGlvbigpOiB2b2lkIHtcbiAgICBjb25zdCB3ID0gdGhpcy5zY2FsZS53aWR0aDtcbiAgICBjb25zdCBoID0gdGhpcy5zY2FsZS5oZWlnaHQ7XG5cbiAgICBjb25zdCBjb25mZXR0aSA9IHRoaXMuYWRkLnBhcnRpY2xlcyh3ICogMC41LCBoICogMC4yNSwgJ2dvbGRfc3BhcmtsZScsIHtcbiAgICAgIHg6IHsgbWluOiAtdyAqIDAuMzUsIG1heDogdyAqIDAuMzUgfSxcbiAgICAgIHNwZWVkWTogeyBtaW46IC0xODAsIG1heDogNjAgfSxcbiAgICAgIHNwZWVkWDogeyBtaW46IC0xNDAsIG1heDogMTQwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMS4yNSwgZW5kOiAwLjIgfSxcbiAgICAgIGFscGhhOiB7IHN0YXJ0OiAxLCBlbmQ6IDAgfSxcbiAgICAgIGxpZmVzcGFuOiAxNDAwLFxuICAgICAgZ3Jhdml0eVk6IDIyMCxcbiAgICAgIHRpbnQ6IFsweGZmZjJiMiwgMHhlN2JlNjIsIDB4ODJjNDlhLCAweGY2ZWZlMF0sXG4gICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgfSk7XG4gICAgY29uZmV0dGkuc2V0RGVwdGgoMjApO1xuICAgIGNvbmZldHRpLmV4cGxvZGUoNTYpO1xuXG4gICAgY29uc3QgY29pblNob3dlciA9IHRoaXMuYWRkLnBhcnRpY2xlcyh3ICogMC41LCBoICogMC4yLCAnZ29sZF9jb2luJywge1xuICAgICAgeDogeyBtaW46IC13ICogMC4zLCBtYXg6IHcgKiAwLjMgfSxcbiAgICAgIHNwZWVkWTogeyBtaW46IC0xNDAsIG1heDogNDAgfSxcbiAgICAgIHNwZWVkWDogeyBtaW46IC0xMjAsIG1heDogMTIwIH0sXG4gICAgICBzY2FsZTogeyBzdGFydDogMC4yLCBlbmQ6IDAuMTIgfSxcbiAgICAgIHJvdGF0ZTogeyBtaW46IC0yNDAsIG1heDogMjQwIH0sXG4gICAgICBhbHBoYTogeyBzdGFydDogMSwgZW5kOiAwIH0sXG4gICAgICBsaWZlc3BhbjogMTMwMCxcbiAgICAgIGdyYXZpdHlZOiAzODAsXG4gICAgICBlbWl0dGluZzogZmFsc2UsXG4gICAgfSk7XG4gICAgY29pblNob3dlci5zZXREZXB0aCgxOSk7XG4gICAgY29pblNob3dlci5leHBsb2RlKDE2KTtcblxuICAgIHRoaXMudGltZS5kZWxheWVkQ2FsbCgxNTUwLCAoKSA9PiB7XG4gICAgICBjb25mZXR0aS5kZXN0cm95KCk7XG4gICAgICBjb2luU2hvd2VyLmRlc3Ryb3koKTtcbiAgICB9KTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZUV2ZW50cyB7XG4gICdkZXNrOnN0YW1wLXN1Y2Nlc3MnOiAocGF5bG9hZDogeyBhbW91bnRUZXh0OiBzdHJpbmc7IHRvdGFsQmFsYW5jZWRDb3VudDogbnVtYmVyIH0pID0+IHZvaWQ7XG4gICdkZXNrOnN0YW1wLWVycm9yJzogKCkgPT4gdm9pZDtcbiAgJ2Rlc2s6cHJvbW90aW9uJzogKCkgPT4gdm9pZDtcbiAgJ2Rlc2s6bmV3LXNoaWZ0JzogKHBheWxvYWQ6IHsgcXVvdGFEb25lOiBudW1iZXIgfSkgPT4gdm9pZDtcbiAgJ2Rlc2s6ZGlhbC10aWNrJzogKCkgPT4gdm9pZDtcbn1cblxuZXhwb3J0IGNvbnN0IGdhbWVFdmVudHMgPSBuZXcgRXZlbnRFbWl0dGVyPEdhbWVFdmVudHM+KCk7XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPVxuICB8ICdkaWFsX2NsaWNrJ1xuICB8ICdjb2luX2NsaW5rJ1xuICB8ICdzdGFtcF9zdWNjZXNzJ1xuICB8ICdsZWRnZXJfZXJyb3InXG4gIHwgJ3Byb21vdGlvbl9mYW5mYXJlJ1xuICB8ICdwYXBlcl9zbGlkZSdcbiAgfCAnY2xvY2tfdGljayc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtX2xvdW5nZTogJ2Fzc2V0cy9hdWRpby9iZ21fbG91bmdlLm1wMycsXG4gIGRpYWxfY2xpY2s6ICdhc3NldHMvYXVkaW8vZGlhbF9jbGljay53YXYnLFxuICBjb2luX2NsaW5rOiAnYXNzZXRzL2F1ZGlvL2NvaW5fY2xpbmsud2F2JyxcbiAgc3RhbXBfc3VjY2VzczogJ2Fzc2V0cy9hdWRpby9zdGFtcF9zdWNjZXNzLndhdicsXG4gIGxlZGdlcl9lcnJvcjogJ2Fzc2V0cy9hdWRpby9sZWRnZXJfZXJyb3Iud2F2JyxcbiAgcHJvbW90aW9uX2ZhbmZhcmU6ICdhc3NldHMvYXVkaW8vcHJvbW90aW9uX2ZhbmZhcmUud2F2JyxcbiAgcGFwZXJfc2xpZGU6ICdhc3NldHMvYXVkaW8vcGFwZXJfc2xpZGUud2F2JyxcbiAgY2xvY2tfdGljazogJ2Fzc2V0cy9hdWRpby9jbG9ja190aWNrLndhdicsXG59O1xuXG5jbGFzcyBCYW5rQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAnYnJhc3NfbGVkZ2VyX2F1ZGl0X211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogMzUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBpbml0KCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5tZ3IubG9hZChUUkFDS1MpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gTm9uLWZhdGFsIGluIGhlYWRsZXNzIGVudmlyb25tZW50cyB3aXRob3V0IGF1ZGlvIGNvZGVjIHN1cHBvcnRcbiAgICB9XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMubWdyLnBsYXlCZ20oJ2JnbV9sb3VuZ2UnLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheShrZXk6IFNmeEtleSwgb3B0cz86IHsgdm9sdW1lPzogbnVtYmVyOyByYXRlPzogbnVtYmVyOyBqaXR0ZXI/OiBudW1iZXIgfSk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIHRoaXMubWdyLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5tZ3IudW5sb2NrKCk7XG4gICAgY29uc3QgbXV0ZWQgPSB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gICAgaWYgKCFtdXRlZCAmJiAhdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgfVxuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMubWdyLmlzTXV0ZWQoKTtcbiAgfVxufVxuXG5leHBvcnQgY29uc3QgYmFua0F1ZGlvID0gbmV3IEJhbmtBdWRpbygpO1xuIiwgImltcG9ydCB0eXBlIHtcbiAgQXVkaXRUaWNrZXQsXG4gIEludGVyZXN0VGFyZ2V0VHlwZSxcbiAgUGVyY2VudEVycm9yVGlja2V0LFxuICBSYW5rSW5mbyxcbiAgU2hpZnRNb2RlLFxuICBTaW1wbGVJbnRlcmVzdFRpY2tldCxcbn0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBQUklOQ0lQQUxfU1RFUFMgPSBbMTAwLCAyMDAsIDI1MCwgMzAwLCA0MDAsIDUwMCwgNjAwLCA4MDAsIDEwMDAsIDEyMDAsIDE1MDAsIDIwMDBdO1xuZXhwb3J0IGNvbnN0IFJBVEVfU1RFUFMgPSBbMiwgMywgNCwgNSwgNiwgOCwgMTAsIDEyXTtcbmV4cG9ydCBjb25zdCBUSU1FX1lFQVJfU1RFUFMgPSBbMC4yNSwgMC41LCAwLjc1LCAxLCAxLjUsIDIsIDIuNSwgMywgNCwgNSwgNiwgOSwgMTJdO1xuXG5leHBvcnQgY29uc3QgUkFOS1M6IFJhbmtJbmZvW10gPSBbXG4gIHsgZGF5OiAxLCB0aXRsZTogJ0p1bmlvciBBdWRpdG9yJywgcXVvdGE6IDQsIHNoaWZ0U2Vjb25kczogMTM1IH0sXG4gIHsgZGF5OiAyLCB0aXRsZTogJ1NlbmlvciBUZWxsZXInLCBxdW90YTogNSwgc2hpZnRTZWNvbmRzOiAxNTAgfSxcbiAgeyBkYXk6IDMsIHRpdGxlOiAnVmF1bHQgRXhhbWluZXInLCBxdW90YTogNiwgc2hpZnRTZWNvbmRzOiAxNjUgfSxcbiAgeyBkYXk6IDQsIHRpdGxlOiAnQ2hpZWYgQXVkaXRvcicsIHF1b3RhOiA2LCBzaGlmdFNlY29uZHM6IDE2NSB9LFxuICB7IGRheTogNSwgdGl0bGU6ICdNYXN0ZXIgQ29tcHRyb2xsZXInLCBxdW90YTogNywgc2hpZnRTZWNvbmRzOiAxODAgfSxcbl07XG5cbmV4cG9ydCBmdW5jdGlvbiBnZXRSYW5rRm9yRGF5KGRheTogbnVtYmVyKTogUmFua0luZm8ge1xuICBjb25zdCBpZHggPSBNYXRoLm1heCgwLCBNYXRoLm1pbihkYXkgLSAxLCBSQU5LUy5sZW5ndGggLSAxKSk7XG4gIGNvbnN0IGJhc2UgPSBSQU5LU1tpZHhdO1xuICBpZiAoZGF5IDw9IFJBTktTLmxlbmd0aCkgcmV0dXJuIGJhc2U7XG4gIHJldHVybiB7XG4gICAgZGF5LFxuICAgIHRpdGxlOiAnTWFzdGVyIENvbXB0cm9sbGVyJyxcbiAgICBxdW90YTogNyxcbiAgICBzaGlmdFNlY29uZHM6IDE4MCxcbiAgfTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGdldE5leHRSYW5rVGl0bGUoZGF5OiBudW1iZXIpOiBzdHJpbmcge1xuICBjb25zdCBuZXh0ID0gZ2V0UmFua0ZvckRheShkYXkgKyAxKTtcbiAgcmV0dXJuIG5leHQudGl0bGU7XG59XG5cbmV4cG9ydCBjb25zdCBMRUNUVVJFX0xJTkVTID0gW1xuICBcIlxcXCJGaXZlIG8nY2xvY2sgYWxyZWFkeSwgSnVuaW9yISBUaGUgY2l2aWMgdmF1bHQgbGVkZ2VycyBtdXN0IGJhbGFuY2UgYmVmb3JlIHRoZSBicmFzcyBiZWxsIHJpbmdzLiBDaGVjayB5b3VyIG1vbnRoLXRvLXllYXIgY29udmVyc2lvbnMgYW5kIHRyeSB0b2RheSdzIHNoaWZ0IGFnYWluXHUyMDE0bm8gbWFyayBvbiB5b3VyIHJlY29yZCFcXFwiXCIsXG4gIFwiXFxcIkNsb3NpbmcgdGltZSEgUmVtZW1iZXI6IDYgbW9udGhzIGlzIDAuNSB5ZWFycywgYW5kIHBlcmNlbnQgZXJyb3IgYWx3YXlzIGRpdmlkZXMgYnkgdGhlIEFjdHVhbCB2YXVsdCBmaWd1cmUuIER1c3Qgb2ZmIHlvdXIgYnJhc3MgZGlhbHMgYW5kIGdpdmUgaXQgYW5vdGhlciBnbyFcXFwiXCIsXG4gIFwiXFxcIlRoZSBicmFzcyBjbG9jayB3YWl0cyBmb3Igbm8gYmFua2VyISBUYWtlIGEgc3RlYWR5IGJyZWF0aCwgcmVhZCB3aGV0aGVyIHRoZSBjZXJ0aWZpY2F0ZSBhc2tzIGZvciBJbnRlcmVzdCBvciBUb3RhbCBCYWxhbmNlLCBhbmQgcmUtb3BlbiB0b2RheSdzIHNoaWZ0LlxcXCJcIixcbl07XG5cbmV4cG9ydCBjb25zdCBQUk9NT1RJT05fTElORVMgPSBbXG4gIFwiXFxcIlNwbGVuZGlkIGxlZGdlciB3b3JrISBFdmVyeSBzYXZpbmdzIGNlcnRpZmljYXRlIGFuZCB2YXVsdCBjaGVjayBiYWxhbmNlZCB0byB0aGUgcGVubnkgYmVmb3JlIGNsb3NpbmcgdGltZS5cXFwiXCIsXG4gIFwiXFxcIkNyaXNwIGFyaXRobWV0aWMgYW5kIHN0ZWFkeSBicmFzcyBkaWFscyEgVGhlIENpdmljIENyZWRpdCBVbmlvbiBCb2FyZCBpcyBwcm91ZCB0byBhZHZhbmNlIHlvdXIgc3RhbmRpbmcuXFxcIlwiLFxuICBcIlxcXCJOb3QgYSBzaW5nbGUgbWlzcGxhY2VkIGRlY2ltYWwgaW4gdGhlIHZhdWx0ISBZb3UndmUgZWFybmVkIHlvdXIgZ29sZGVuIHNlYWwgYW5kIGEgd2VsbC1kZXNlcnZlZCBwcm9tb3Rpb24uXFxcIlwiLFxuXTtcblxuaW50ZXJmYWNlIEludGVyZXN0VGVtcGxhdGUge1xuICBiYWRnZTogc3RyaW5nO1xuICB0aXRsZTogc3RyaW5nO1xuICBwcm9tcHRJbnRlcmVzdDogc3RyaW5nO1xuICBwcm9tcHRUb3RhbDogc3RyaW5nO1xufVxuXG5jb25zdCBJTlRFUkVTVF9URU1QTEFURVM6IEludGVyZXN0VGVtcGxhdGVbXSA9IFtcbiAge1xuICAgIGJhZGdlOiAnU0FWSU5HUyBDRVJUSUZJQ0FURScsXG4gICAgdGl0bGU6ICdZb3V0aCBTYXZpbmdzIENlcnRpZmljYXRlJyxcbiAgICBwcm9tcHRJbnRlcmVzdDogJ0EgeW91bmcgc2F2ZXIgb3BlbnMgYSBjaXZpYyBjZXJ0aWZpY2F0ZS4gRGlhbCBQLCByLCBhbmQgdCAoaW4geWVhcnMpIHRvIGZpbmQgdGhlIFNpbXBsZSBJbnRlcmVzdCBlYXJuZWQuJyxcbiAgICBwcm9tcHRUb3RhbDogJ0EgeW91dGggY2VydGlmaWNhdGUgcmVhY2hlcyBtYXR1cml0eS4gRGlhbCBQLCByLCBhbmQgdCAoaW4geWVhcnMpIGFuZCBzdGFtcCB0aGUgVG90YWwgQmFsYW5jZSAoUCArIEkpLicsXG4gIH0sXG4gIHtcbiAgICBiYWRnZTogJ01JQ1JPLUxPQU4gTEVER0VSJyxcbiAgICB0aXRsZTogJ05laWdoYm9yaG9vZCBNaWNyby1Mb2FuJyxcbiAgICBwcm9tcHRJbnRlcmVzdDogJ0EgbG9jYWwgYmFrZXJ5IHRha2VzIGEgc2hvcnQtdGVybSBjaXZpYyBtaWNyby1sb2FuLiBDYWxjdWxhdGUgdGhlIGV4YWN0IFNpbXBsZSBJbnRlcmVzdCBvd2VkLicsXG4gICAgcHJvbXB0VG90YWw6ICdBIGNvcm5lciBib29rc2hvcCByZXBheXMgaXRzIG1pY3JvLWxvYW4gaW4gZnVsbC4gQ29tcHV0ZSB0aGUgVG90YWwgUmVwYXltZW50IChQICsgSSkuJyxcbiAgfSxcbiAge1xuICAgIGJhZGdlOiAnQ0lWSUMgQk9ORCcsXG4gICAgdGl0bGU6ICdMaWJyYXJ5IEV4cGFuc2lvbiBCb25kJyxcbiAgICBwcm9tcHRJbnRlcmVzdDogJ0EgY29tbXVuaXR5IG1lbWJlciBpbnZlc3RzIGluIGEgbXVuaWNpcGFsIGJvbmQuIERldGVybWluZSB0aGUgU2ltcGxlIEludGVyZXN0IGFjY3J1ZWQuJyxcbiAgICBwcm9tcHRUb3RhbDogJ1RoZSBjaXZpYyBsaWJyYXJ5IGJvbmQgbWF0dXJlcyB0b2RheS4gU3RhbXAgdGhlIFRvdGFsIFBheW91dCAoUCArIEkpIG9uIHRoZSBsZWRnZXIuJyxcbiAgfSxcbl07XG5cbmludGVyZmFjZSBUaW1lU3BlYyB7XG4gIHllYXJzOiBudW1iZXI7XG4gIGRpc3BsYXk6IHN0cmluZztcbiAgaXNNb250aHM6IGJvb2xlYW47XG4gIHJhd01vbnRocz86IG51bWJlcjtcbiAgbWluRGF5OiBudW1iZXI7XG59XG5cbmNvbnN0IFRJTUVfU1BFQ1M6IFRpbWVTcGVjW10gPSBbXG4gIHsgeWVhcnM6IDEsIGRpc3BsYXk6ICcxIHllYXInLCBpc01vbnRoczogZmFsc2UsIG1pbkRheTogMSB9LFxuICB7IHllYXJzOiAyLCBkaXNwbGF5OiAnMiB5ZWFycycsIGlzTW9udGhzOiBmYWxzZSwgbWluRGF5OiAxIH0sXG4gIHsgeWVhcnM6IDMsIGRpc3BsYXk6ICczIHllYXJzJywgaXNNb250aHM6IGZhbHNlLCBtaW5EYXk6IDEgfSxcbiAgeyB5ZWFyczogMC41LCBkaXNwbGF5OiAnNiBtb250aHMnLCBpc01vbnRoczogdHJ1ZSwgcmF3TW9udGhzOiA2LCBtaW5EYXk6IDEgfSxcbiAgeyB5ZWFyczogMS41LCBkaXNwbGF5OiAnMTggbW9udGhzJywgaXNNb250aHM6IHRydWUsIHJhd01vbnRoczogMTgsIG1pbkRheTogMSB9LFxuICB7IHllYXJzOiAwLjI1LCBkaXNwbGF5OiAnMyBtb250aHMnLCBpc01vbnRoczogdHJ1ZSwgcmF3TW9udGhzOiAzLCBtaW5EYXk6IDIgfSxcbiAgeyB5ZWFyczogMC43NSwgZGlzcGxheTogJzkgbW9udGhzJywgaXNNb250aHM6IHRydWUsIHJhd01vbnRoczogOSwgbWluRGF5OiAyIH0sXG4gIHsgeWVhcnM6IDIuNSwgZGlzcGxheTogJzMwIG1vbnRocycsIGlzTW9udGhzOiB0cnVlLCByYXdNb250aHM6IDMwLCBtaW5EYXk6IDIgfSxcbiAgeyB5ZWFyczogNCwgZGlzcGxheTogJzQgeWVhcnMnLCBpc01vbnRoczogZmFsc2UsIG1pbkRheTogMiB9LFxuICB7IHllYXJzOiA1LCBkaXNwbGF5OiAnNSB5ZWFycycsIGlzTW9udGhzOiBmYWxzZSwgbWluRGF5OiAzIH0sXG5dO1xuXG5pbnRlcmZhY2UgRXJyb3JTY2VuYXJpbyB7XG4gIHRpdGxlOiBzdHJpbmc7XG4gIHByb21wdDogc3RyaW5nO1xuICB1bml0OiBzdHJpbmc7XG4gIGFjdHVhbDogbnVtYmVyO1xuICBlc3RpbWF0ZTogbnVtYmVyO1xuICBlcnJvclBjdDogbnVtYmVyO1xuICBtaW5EYXk6IG51bWJlcjtcbn1cblxuLy8gQ2FyZWZ1bGx5IGN1cmF0ZWQgR3JhZGUgNyBleGFjdCBwZXJjZW50IGVycm9yIHByb2JsZW1zIChjbGVhbiB0ZXJtaW5hdGluZyBwZXJjZW50YWdlcywgMC41JSBpbmNyZW1lbnRzKVxuY29uc3QgRVJST1JfU0NFTkFSSU9TOiBFcnJvclNjZW5hcmlvW10gPSBbXG4gIHsgdGl0bGU6ICdHb2xkIENvaW4gVHJheSBBdWRpdCcsIHByb21wdDogJ0NvbXBhcmUgdGhlIHRlbGxlciBlc3RpbWF0ZSBhZ2FpbnN0IHRoZSBhY3R1YWwgdmF1bHQgY29pbiBjb3VudC4nLCB1bml0OiAnY29pbnMnLCBhY3R1YWw6IDUwLCBlc3RpbWF0ZTogNDUsIGVycm9yUGN0OiAxMCwgbWluRGF5OiAxIH0sXG4gIHsgdGl0bGU6ICdEYWlseSBEZXBvc2l0IEZvcmVjYXN0JywgcHJvbXB0OiAnQXVkaXQgdGhlIGJyYW5jaCBtYW5hZ2VyIGVzdGltYXRlIGFnYWluc3QgYWN0dWFsIGNsb3NpbmcgZGVwb3NpdHMuJywgdW5pdDogJyQnLCBhY3R1YWw6IDIwMCwgZXN0aW1hdGU6IDE5MCwgZXJyb3JQY3Q6IDUsIG1pbkRheTogMSB9LFxuICB7IHRpdGxlOiAnWW91dGggVmF1bHQgWWllbGQgQ2hlY2snLCBwcm9tcHQ6ICdGaW5kIHRoZSBwZXJjZW50IGVycm9yIGJldHdlZW4gdGhlIHByb2plY3RlZCBhbmQgYWN0dWFsIHZhdWx0IHlpZWxkLicsIHVuaXQ6ICckJywgYWN0dWFsOiA1MDAsIGVzdGltYXRlOiA0ODAsIGVycm9yUGN0OiA0LCBtaW5EYXk6IDEgfSxcbiAgeyB0aXRsZTogJ1NpbHZlciBSb2xsIEludmVudG9yeScsIHByb21wdDogJ1ZlcmlmeSB0aGUgcGVyY2VudCBlcnJvciBpbiB0aGlzIG1vcm5pbmcgY29pbiByb2xsIGVzdGltYXRlLicsIHVuaXQ6ICdjb2lucycsIGFjdHVhbDogNDAsIGVzdGltYXRlOiA0NiwgZXJyb3JQY3Q6IDE1LCBtaW5EYXk6IDEgfSxcbiAgeyB0aXRsZTogJ0JvbmQgUmVzZXJ2ZSBBdWRpdCcsIHByb21wdDogJ0F1ZGl0IHRoZSBlc3RpbWF0ZWQgYm9uZCByZXNlcnZlIGFnYWluc3QgdGhlIGFjdHVhbCBjb3VudGVkIHJlc2VydmUuJywgdW5pdDogJyQnLCBhY3R1YWw6IDI1MCwgZXN0aW1hdGU6IDIyMCwgZXJyb3JQY3Q6IDEyLCBtaW5EYXk6IDEgfSxcbiAgeyB0aXRsZTogJ0JyYW5jaCBDYXNoIERyYXdlciBDaGVjaycsIHByb21wdDogJ0NvbXB1dGUgdGhlIHBlcmNlbnQgZXJyb3IgYmV0d2VlbiBlc3RpbWF0ZWQgYW5kIGFjdHVhbCBkcmF3ZXIgY2FzaC4nLCB1bml0OiAnJCcsIGFjdHVhbDogNDAwLCBlc3RpbWF0ZTogNDMyLCBlcnJvclBjdDogOCwgbWluRGF5OiAyIH0sXG4gIHsgdGl0bGU6ICdNaWNyby1Mb2FuIENvbGxlY3Rpb24gQXVkaXQnLCBwcm9tcHQ6ICdDaGVjayB0aGUgcGVyY2VudCBlcnJvciBvZiB0aGUgd2Vla2x5IHJlcGF5bWVudCBmb3JlY2FzdC4nLCB1bml0OiAnJCcsIGFjdHVhbDogODAwLCBlc3RpbWF0ZTogNzAwLCBlcnJvclBjdDogMTIuNSwgbWluRGF5OiAyIH0sXG4gIHsgdGl0bGU6ICdWYXVsdCBCdWxsaW9uIFdlaWdoLUluJywgcHJvbXB0OiAnQ2FsY3VsYXRlIHRoZSBwZXJjZW50IGVycm9yIGJldHdlZW4gZXN0aW1hdGVkIGFuZCBhY3R1YWwgZ29sZCBjb2lucy4nLCB1bml0OiAnY29pbnMnLCBhY3R1YWw6IDgwLCBlc3RpbWF0ZTogNjQsIGVycm9yUGN0OiAyMCwgbWluRGF5OiAyIH0sXG4gIHsgdGl0bGU6ICdRdWFydGVybHkgRGl2aWRlbmQgQXVkaXQnLCBwcm9tcHQ6ICdEZXRlcm1pbmUgdGhlIHBlcmNlbnQgZXJyb3IgaW4gdGhlIHF1YXJ0ZXJseSBkaXZpZGVuZCBlc3RpbWF0ZS4nLCB1bml0OiAnJCcsIGFjdHVhbDogMTYwLCBlc3RpbWF0ZTogMTU2LCBlcnJvclBjdDogMi41LCBtaW5EYXk6IDMgfSxcbiAgeyB0aXRsZTogJ0NpdmljIFRyZWFzdXJ5IENvdW50JywgcHJvbXB0OiAnQXVkaXQgdGhlIGVzdGltYXRlZCB0cmVhc3VyeSBiYWxhbmNlIGFnYWluc3QgdGhlIHZlcmlmaWVkIGFjdHVhbCBiYWxhbmNlLicsIHVuaXQ6ICckJywgYWN0dWFsOiAzMjAsIGVzdGltYXRlOiA0MDAsIGVycm9yUGN0OiAyNSwgbWluRGF5OiAzIH0sXG4gIHsgdGl0bGU6ICdTYXZpbmdzIENsdWIgVGFsbHknLCBwcm9tcHQ6ICdDb21wdXRlIHRoZSBwZXJjZW50IGVycm9yIGluIHRoZSBzdHVkZW50IHNhdmluZ3MgY2x1YiBlc3RpbWF0ZS4nLCB1bml0OiAnJCcsIGFjdHVhbDogMTIwLCBlc3RpbWF0ZTogMTExLCBlcnJvclBjdDogNy41LCBtaW5EYXk6IDMgfSxcbiAgeyB0aXRsZTogJ1NhZmUgRGVwb3NpdCBGZWUgQXVkaXQnLCBwcm9tcHQ6ICdDYWxjdWxhdGUgdGhlIHBlcmNlbnQgZXJyb3IgZm9yIHRoZSBtb250aGx5IHZhdWx0IGZlZSBwcm9qZWN0aW9uLicsIHVuaXQ6ICckJywgYWN0dWFsOiAyMDAsIGVzdGltYXRlOiAyMzUsIGVycm9yUGN0OiAxNy41LCBtaW5EYXk6IDIgfSxcbl07XG5cbmxldCB0aWNrZXRTZXEgPSAxMDE7XG5cbmZ1bmN0aW9uIHBpY2tSYW5kb208VD4oYXJyOiBUW10pOiBUIHtcbiAgcmV0dXJuIGFycltNYXRoLmZsb29yKE1hdGgucmFuZG9tKCkgKiBhcnIubGVuZ3RoKV07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiByb3VuZE1vbmV5KHZhbDogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE1hdGgucm91bmQodmFsICogMTAwKSAvIDEwMDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGZvcm1hdE1vbmV5KHZhbDogbnVtYmVyKTogc3RyaW5nIHtcbiAgY29uc3Qgcm91bmRlZCA9IHJvdW5kTW9uZXkodmFsKTtcbiAgY29uc3QgaXNXaG9sZSA9IE1hdGguYWJzKHJvdW5kZWQgLSBNYXRoLnJvdW5kKHJvdW5kZWQpKSA8IDAuMDAxO1xuICByZXR1cm4gaXNXaG9sZSA/IGAkJHtNYXRoLnJvdW5kKHJvdW5kZWQpLnRvTG9jYWxlU3RyaW5nKCdlbi1VUycpfWAgOiBgJCR7cm91bmRlZC50b0ZpeGVkKDIpfWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRVbml0VmFsKHZhbDogbnVtYmVyLCB1bml0OiBzdHJpbmcpOiBzdHJpbmcge1xuICBpZiAodW5pdCA9PT0gJyQnKSByZXR1cm4gZm9ybWF0TW9uZXkodmFsKTtcbiAgcmV0dXJuIGAke3ZhbH0gJHt1bml0fWA7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZVNpbXBsZUludGVyZXN0VGlja2V0KGRheTogbnVtYmVyLCBmb3JjZU1vbnRocz86IGJvb2xlYW4pOiBTaW1wbGVJbnRlcmVzdFRpY2tldCB7XG4gIGNvbnN0IGVsaWdpYmxlVGltZXMgPSBUSU1FX1NQRUNTLmZpbHRlcigodCkgPT4gdC5taW5EYXkgPD0gZGF5ICYmIChmb3JjZU1vbnRocyA/IHQuaXNNb250aHMgOiB0cnVlKSk7XG4gIGNvbnN0IHRpbWVTcGVjID0gcGlja1JhbmRvbShlbGlnaWJsZVRpbWVzLmxlbmd0aCA+IDAgPyBlbGlnaWJsZVRpbWVzIDogVElNRV9TUEVDUy5zbGljZSgwLCA0KSk7XG5cbiAgLy8gUGljayBQcmluY2lwYWwgJiBSYXRlIHNvIEkgPSBQICogKHIvMTAwKSAqIHQgaXMgY2xlYW4gKGV4YWN0IGludGVnZXIgb3IgLjUwKVxuICBjb25zdCBwcmluY2lwYWxQb29sID0gZGF5ID09PSAxID8gWzEwMCwgMjAwLCA0MDAsIDUwMCwgNjAwLCA4MDAsIDEwMDBdIDogUFJJTkNJUEFMX1NURVBTO1xuICBjb25zdCByYXRlUG9vbCA9IGRheSA9PT0gMSA/IFsyLCA0LCA1LCA2LCA4LCAxMF0gOiBSQVRFX1NURVBTO1xuXG4gIGxldCBwcmluY2lwYWwgPSA0MDA7XG4gIGxldCByYXRlUGN0ID0gNTtcbiAgZm9yIChsZXQgdHJpZXMgPSAwOyB0cmllcyA8IDI1OyB0cmllcysrKSB7XG4gICAgY29uc3QgcCA9IHBpY2tSYW5kb20ocHJpbmNpcGFsUG9vbCk7XG4gICAgY29uc3QgciA9IHBpY2tSYW5kb20ocmF0ZVBvb2wpO1xuICAgIGNvbnN0IGludGVyZXN0ID0gcCAqIChyIC8gMTAwKSAqIHRpbWVTcGVjLnllYXJzO1xuICAgIC8vIEtlZXAgaW50ZXJlc3QgY2xlYW4gKHdob2xlIGRvbGxhcnMgb3IgaGFsZiBkb2xsYXJzKVxuICAgIGlmIChNYXRoLmFicyhpbnRlcmVzdCAqIDIgLSBNYXRoLnJvdW5kKGludGVyZXN0ICogMikpIDwgMC4wMDAxICYmIGludGVyZXN0ID49IDIpIHtcbiAgICAgIHByaW5jaXBhbCA9IHA7XG4gICAgICByYXRlUGN0ID0gcjtcbiAgICAgIGJyZWFrO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGV4cGVjdGVkSW50ZXJlc3QgPSByb3VuZE1vbmV5KHByaW5jaXBhbCAqIChyYXRlUGN0IC8gMTAwKSAqIHRpbWVTcGVjLnllYXJzKTtcbiAgY29uc3QgdGFyZ2V0VHlwZTogSW50ZXJlc3RUYXJnZXRUeXBlID1cbiAgICBkYXkgPT09IDEgPyAnaW50ZXJlc3QnIDogTWF0aC5yYW5kb20oKSA8IDAuNDIgPyAndG90YWwnIDogJ2ludGVyZXN0JztcbiAgY29uc3QgZXhwZWN0ZWRBbnN3ZXIgPSB0YXJnZXRUeXBlID09PSAndG90YWwnID8gcm91bmRNb25leShwcmluY2lwYWwgKyBleHBlY3RlZEludGVyZXN0KSA6IGV4cGVjdGVkSW50ZXJlc3Q7XG4gIGNvbnN0IHRwbCA9IHBpY2tSYW5kb20oSU5URVJFU1RfVEVNUExBVEVTKTtcblxuICBjb25zdCBpZCA9IGAjQ1YtJHt0aWNrZXRTZXErK31gO1xuICByZXR1cm4ge1xuICAgIGtpbmQ6ICdpbnRlcmVzdCcsXG4gICAgaWQsXG4gICAgYmFkZ2U6IHRwbC5iYWRnZSxcbiAgICB0aXRsZTogdHBsLnRpdGxlLFxuICAgIHByb21wdDogdGFyZ2V0VHlwZSA9PT0gJ3RvdGFsJyA/IHRwbC5wcm9tcHRUb3RhbCA6IHRwbC5wcm9tcHRJbnRlcmVzdCxcbiAgICBwcmluY2lwYWwsXG4gICAgcmF0ZVBjdCxcbiAgICB0aW1lWWVhcnM6IHRpbWVTcGVjLnllYXJzLFxuICAgIHRpbWVEaXNwbGF5OiB0aW1lU3BlYy5kaXNwbGF5LFxuICAgIGlzTW9udGhzOiB0aW1lU3BlYy5pc01vbnRocyxcbiAgICByYXdNb250aHM6IHRpbWVTcGVjLnJhd01vbnRocyxcbiAgICB0YXJnZXRUeXBlLFxuICAgIGV4cGVjdGVkSW50ZXJlc3QsXG4gICAgZXhwZWN0ZWRBbnN3ZXIsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBnZW5lcmF0ZVBlcmNlbnRFcnJvclRpY2tldChkYXk6IG51bWJlcik6IFBlcmNlbnRFcnJvclRpY2tldCB7XG4gIGNvbnN0IGVsaWdpYmxlID0gRVJST1JfU0NFTkFSSU9TLmZpbHRlcigocykgPT4gcy5taW5EYXkgPD0gZGF5KTtcbiAgY29uc3QgcyA9IHBpY2tSYW5kb20oZWxpZ2libGUubGVuZ3RoID4gMCA/IGVsaWdpYmxlIDogRVJST1JfU0NFTkFSSU9TLnNsaWNlKDAsIDUpKTtcbiAgY29uc3QgaWQgPSBgI1ZBLSR7dGlja2V0U2VxKyt9YDtcbiAgcmV0dXJuIHtcbiAgICBraW5kOiAnZXJyb3InLFxuICAgIGlkLFxuICAgIGJhZGdlOiAnVkFVTFQgQVVESVQgQ0hFQ0snLFxuICAgIHRpdGxlOiBzLnRpdGxlLFxuICAgIHByb21wdDogcy5wcm9tcHQsXG4gICAgaXRlbVVuaXQ6IHMudW5pdCxcbiAgICBlc3RpbWF0ZTogcy5lc3RpbWF0ZSxcbiAgICBhY3R1YWw6IHMuYWN0dWFsLFxuICAgIGV4cGVjdGVkRXJyb3JQY3Q6IHMuZXJyb3JQY3QsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBidWlsZFNoaWZ0UXVldWUoZGF5OiBudW1iZXIsIG1vZGU6IFNoaWZ0TW9kZSwgcXVvdGE6IG51bWJlcik6IEF1ZGl0VGlja2V0W10ge1xuICBjb25zdCBxdWV1ZTogQXVkaXRUaWNrZXRbXSA9IFtdO1xuICBmb3IgKGxldCBpID0gMDsgaSA8IHF1b3RhICsgMjsgaSsrKSB7XG4gICAgaWYgKG1vZGUgPT09ICdpbnRlcmVzdCcpIHtcbiAgICAgIHF1ZXVlLnB1c2goZ2VuZXJhdGVTaW1wbGVJbnRlcmVzdFRpY2tldChkYXksIGkgJSAyID09PSAxKSk7XG4gICAgfSBlbHNlIGlmIChtb2RlID09PSAnZXJyb3InKSB7XG4gICAgICBxdWV1ZS5wdXNoKGdlbmVyYXRlUGVyY2VudEVycm9yVGlja2V0KGRheSkpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBNaXhlZCBkYWlseSBzaGlmdDogYWx0ZXJuYXRlIHNtb290aGx5LCBlbnN1cmluZyBtb250aHMgY29udmVyc2lvbiBhcHBlYXJzIGVhcmx5IGFuZCBwZXJjZW50IGVycm9yIGFwcGVhcnMgZXZlcnkgM3JkIHRpY2tldFxuICAgICAgaWYgKGkgJSAzID09PSAyKSB7XG4gICAgICAgIHF1ZXVlLnB1c2goZ2VuZXJhdGVQZXJjZW50RXJyb3JUaWNrZXQoZGF5KSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBxdWV1ZS5wdXNoKGdlbmVyYXRlU2ltcGxlSW50ZXJlc3RUaWNrZXQoZGF5LCBpICUgMyA9PT0gMSkpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuICByZXR1cm4gcXVldWU7XG59XG4iXSwKICAibWFwcGluZ3MiOiAiOzs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7OztBQUFBO0FBQUE7QUFBQSxhQUFPLFVBQVUsV0FBVztBQUFBO0FBQUE7OztBQ0E1QjtBQUFBO0FBQUE7QUFFQSxVQUFJLE1BQU0sT0FBTyxVQUFVO0FBQTNCLFVBQ0ksU0FBUztBQVNiLGVBQVMsU0FBUztBQUFBLE1BQUM7QUFTbkIsVUFBSSxPQUFPLFFBQVE7QUFDakIsZUFBTyxZQUFZLHVCQUFPLE9BQU8sSUFBSTtBQU1yQyxZQUFJLENBQUMsSUFBSSxPQUFPLEVBQUUsVUFBVyxVQUFTO0FBQUEsTUFDeEM7QUFXQSxlQUFTLEdBQUcsSUFBSSxTQUFTLE1BQU07QUFDN0IsYUFBSyxLQUFLO0FBQ1YsYUFBSyxVQUFVO0FBQ2YsYUFBSyxPQUFPLFFBQVE7QUFBQSxNQUN0QjtBQWFBLGVBQVMsWUFBWSxTQUFTLE9BQU8sSUFBSSxTQUFTLE1BQU07QUFDdEQsWUFBSSxPQUFPLE9BQU8sWUFBWTtBQUM1QixnQkFBTSxJQUFJLFVBQVUsaUNBQWlDO0FBQUEsUUFDdkQ7QUFFQSxZQUFJLFdBQVcsSUFBSSxHQUFHLElBQUksV0FBVyxTQUFTLElBQUksR0FDOUMsTUFBTSxTQUFTLFNBQVMsUUFBUTtBQUVwQyxZQUFJLENBQUMsUUFBUSxRQUFRLEdBQUcsRUFBRyxTQUFRLFFBQVEsR0FBRyxJQUFJLFVBQVUsUUFBUTtBQUFBLGlCQUMzRCxDQUFDLFFBQVEsUUFBUSxHQUFHLEVBQUUsR0FBSSxTQUFRLFFBQVEsR0FBRyxFQUFFLEtBQUssUUFBUTtBQUFBLFlBQ2hFLFNBQVEsUUFBUSxHQUFHLElBQUksQ0FBQyxRQUFRLFFBQVEsR0FBRyxHQUFHLFFBQVE7QUFFM0QsZUFBTztBQUFBLE1BQ1Q7QUFTQSxlQUFTLFdBQVcsU0FBUyxLQUFLO0FBQ2hDLFlBQUksRUFBRSxRQUFRLGlCQUFpQixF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QUssY0FBZTtBQUN0RCxVQUFJLEtBQUssY0FBYyxTQUFTLFlBQVk7QUFDMUMsY0FBTSxJQUFJLEtBQUs7QUFDZixjQUFNLEtBQUssZ0JBQWdCLFFBQVEsRUFBRSxTQUFTO0FBQzlDLGNBQU0sS0FBSyxXQUFXLFFBQVEsRUFBRSxPQUFPO0FBQ3ZDLGNBQU0sS0FBSyxnQkFBZ0IsVUFBVSxDQUFDLE1BQU0sS0FBSyxJQUFJLElBQUksRUFBRSxTQUFTLElBQUksSUFBSztBQUM3RSxZQUFJLE1BQU0sRUFBRyxNQUFLLFNBQVM7QUFDM0IsWUFBSSxNQUFNLEVBQUcsTUFBSyxTQUFTO0FBQzNCLFlBQUksTUFBTSxFQUFHLE1BQUssU0FBUztBQUMzQixhQUFLLGVBQWUsRUFBRTtBQUN0QixhQUFLLFFBQVEsUUFBUSxPQUFPLEtBQUssTUFBTTtBQUN2QyxhQUFLLFFBQVEsUUFBUSxPQUFPLEtBQUssTUFBTTtBQUN2QyxhQUFLLFFBQVEsUUFBUSxPQUFPLEtBQUssTUFBTTtBQUN2QyxhQUFLLHNCQUFzQjtBQUFBLE1BQzdCLE9BQU87QUFDTCxhQUFLLFdBQVcsS0FBSyxjQUFjO0FBQ25DLGFBQUssVUFBVSxRQUFRLE9BQU8sS0FBSyxRQUFRO0FBQzNDLGFBQUssbUJBQW1CO0FBQUEsTUFDMUI7QUFDQSxXQUFLLGtCQUFrQjtBQUFBLElBQ3pCO0FBQUEsSUFFUSx1QkFBNkI7QUFDbkMsWUFBTSxPQUFPO0FBQ2IsYUFBTyxPQUFPO0FBQUEsUUFDWixJQUFJLFFBQVE7QUFDVixpQkFBTyxLQUFLLGlCQUFpQjtBQUFBLFFBQy9CO0FBQUEsUUFDQSxJQUFJLFNBQWlCO0FBQ25CLGdCQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxLQUFLLFVBQVUsR0FBRyxDQUFDO0FBQ2xELGdCQUFNLEtBQUssVUFBVTtBQUNyQixtQkFBUyxJQUFJLEdBQUcsSUFBSSxPQUFPLEtBQUs7QUFDOUIsaUJBQUssZUFBZSxFQUFFO0FBQUEsVUFDeEI7QUFBQSxRQUNGO0FBQUEsUUFDQSxRQUFRO0FBQ04sZUFBSyxTQUFTO0FBQUEsUUFDaEI7QUFBQSxRQUNBLFNBQVM7QUFDUCxlQUFLLFNBQVM7QUFBQSxRQUNoQjtBQUFBLFFBQ0EsV0FBVyxLQUFjO0FBQ3ZCLGVBQUssV0FBVyxPQUFPLEtBQUssR0FBRztBQUFBLFFBQ2pDO0FBQUEsUUFDQSxzQkFBc0I7QUFDcEIsZUFBSyxvQkFBb0I7QUFBQSxRQUMzQjtBQUFBLE1BQ0Y7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE1BQU0sTUFBTSxJQUFJLGdCQUFnQjtBQUNoQyxPQUFLLElBQUksS0FBSzsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgIlBoYXNlciIsICJzIiwgIlBoYXNlciJdCn0K
