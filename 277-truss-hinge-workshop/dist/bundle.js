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

  // ../tmp/pf-build-phaser-shim-aElN1R/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-aElN1R/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/WorkshopScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/data/challenges.ts
  var SHIFT_CHALLENGES = [
    {
      id: "span-01",
      spanCode: "SPAN 01",
      mode: "SSS",
      modeLabel: "3 STEEL GIRDERS (SSS)",
      parts: [
        { id: "s1-base", kind: "side", value: 8, label: "8m", slotRole: "base" },
        { id: "s1-left", kind: "side", value: 5, label: "5m", slotRole: "left" },
        { id: "s1-right", kind: "side", value: 6, label: "6m", slotRole: "right" }
      ],
      verdict: "unique",
      formulaSummary: "5 + 6 = 11 > 8",
      explanation: "The two shorter girders exceed the longest (5 + 6 > 8), locking into 1 unique rigid truss.",
      truckTons: 14
    },
    {
      id: "span-02",
      spanCode: "SPAN 02",
      mode: "SSS",
      modeLabel: "3 STEEL GIRDERS (SSS)",
      parts: [
        { id: "s2-base", kind: "side", value: 9, label: "9m", slotRole: "base" },
        { id: "s2-left", kind: "side", value: 3, label: "3m", slotRole: "left" },
        { id: "s2-right", kind: "side", value: 4, label: "4m", slotRole: "right" }
      ],
      verdict: "impossible",
      formulaSummary: "3 + 4 = 7 <= 9",
      explanation: "3 + 4 = 7 is shorter than the 9m base \u2014 the arms fall flat with a 2m gap!",
      truckTons: 14
    },
    {
      id: "span-03",
      spanCode: "SPAN 03",
      mode: "SSS",
      modeLabel: "3 STEEL GIRDERS (SSS)",
      parts: [
        { id: "s3-base", kind: "side", value: 8, label: "8m", slotRole: "base" },
        { id: "s3-left", kind: "side", value: 4, label: "4m", slotRole: "left" },
        { id: "s3-right", kind: "side", value: 4, label: "4m", slotRole: "right" }
      ],
      verdict: "impossible",
      formulaSummary: "4 + 4 = 8 <= 8",
      explanation: "4 + 4 equals 8 (not strictly greater!), so the girders collapse flat onto the deck.",
      hasTremor: true,
      truckTons: 16
    },
    {
      id: "span-04",
      spanCode: "SPAN 04",
      mode: "AAA",
      modeLabel: "3 ANGLE BRACKETS (AAA)",
      parts: [
        { id: "s4-a", kind: "angle", value: 60, label: "60\xB0", slotRole: "base" },
        { id: "s4-b", kind: "angle", value: 60, label: "60\xB0", slotRole: "left" },
        { id: "s4-c", kind: "angle", value: 60, label: "60\xB0", slotRole: "right" }
      ],
      verdict: "multiple",
      formulaSummary: "60\xB0 + 60\xB0 + 60\xB0 = 180\xB0 (No Fixed Side)",
      explanation: "Three angles summing to 180\xB0 create infinitely many similar triangles of any scale!",
      truckTons: 12
    },
    {
      id: "span-05",
      spanCode: "SPAN 05",
      mode: "SAS",
      modeLabel: "SIDE \xB7 ANGLE \xB7 SIDE (SAS)",
      parts: [
        { id: "s5-base", kind: "side", value: 8, label: "8m", slotRole: "base" },
        { id: "s5-ang", kind: "angle", value: 60, label: "60\xB0", slotRole: "left" },
        { id: "s5-side", kind: "side", value: 6, label: "6m", slotRole: "right" }
      ],
      verdict: "unique",
      formulaSummary: "SAS: 8m, 60\xB0, 6m -> Fixed Opposite Span",
      explanation: "Two sides with the included 60\xB0 angle lock the third girder to exactly one unique truss.",
      truckTons: 18
    },
    {
      id: "span-06",
      spanCode: "SPAN 06",
      mode: "ASA",
      modeLabel: "ANGLE \xB7 SIDE \xB7 ANGLE (ASA)",
      parts: [
        { id: "s6-base", kind: "side", value: 8, label: "8m", slotRole: "base" },
        { id: "s6-a", kind: "angle", value: 50, label: "50\xB0", slotRole: "left" },
        { id: "s6-b", kind: "angle", value: 60, label: "60\xB0", slotRole: "right" }
      ],
      verdict: "unique",
      formulaSummary: "50\xB0 + 60\xB0 = 110\xB0 < 180\xB0 (Fixed 8m Base)",
      explanation: "Two angles under 180\xB0 on a fixed 8m base meet at one unique apex (70\xB0).",
      hasTremor: true,
      truckTons: 20
    },
    {
      id: "span-07",
      spanCode: "SPAN 07",
      mode: "ASA",
      modeLabel: "ANGLE \xB7 SIDE \xB7 ANGLE (ASA)",
      parts: [
        { id: "s7-base", kind: "side", value: 7, label: "7m", slotRole: "base" },
        { id: "s7-a", kind: "angle", value: 100, label: "100\xB0", slotRole: "left" },
        { id: "s7-b", kind: "angle", value: 95, label: "95\xB0", slotRole: "right" }
      ],
      verdict: "impossible",
      formulaSummary: "100\xB0 + 95\xB0 = 195\xB0 >= 180\xB0",
      explanation: "Two angles already sum to 195\xB0 \u2014 the girders flare apart and can never meet!",
      truckTons: 18
    },
    {
      id: "span-08",
      spanCode: "SPAN 08",
      mode: "AAA",
      modeLabel: "3 ANGLE BRACKETS (AAA)",
      parts: [
        { id: "s8-a", kind: "angle", value: 45, label: "45\xB0", slotRole: "base" },
        { id: "s8-b", kind: "angle", value: 60, label: "60\xB0", slotRole: "left" },
        { id: "s8-c", kind: "angle", value: 75, label: "75\xB0", slotRole: "right" }
      ],
      verdict: "multiple",
      formulaSummary: "45\xB0 + 60\xB0 + 75\xB0 = 180\xB0 (Scalable)",
      explanation: "All three angles sum to 180\xB0, but without a fixed girder length, many similar trusses fit.",
      hasTremor: true,
      truckTons: 16
    },
    {
      id: "span-09",
      spanCode: "SPAN 09",
      mode: "SSA",
      modeLabel: "SIDE \xB7 SIDE \xB7 ANGLE (SSA)",
      parts: [
        { id: "s9-ac", kind: "side", value: 7, label: "7m", slotRole: "base" },
        { id: "s9-ang", kind: "angle", value: 35, label: "35\xB0", slotRole: "left" },
        { id: "s9-bc", kind: "side", value: 5, label: "5m", slotRole: "right" }
      ],
      verdict: "multiple",
      formulaSummary: "SSA Ambiguous: 5m Arm Swings To 2 Pins",
      explanation: "Non-included 35\xB0 angle lets the 5m girder lock at two different base pins (acute & obtuse)!",
      truckTons: 22
    },
    {
      id: "span-10",
      spanCode: "SPAN 10",
      mode: "SSS",
      modeLabel: "MASTER SPAN \xB7 3 GIRDERS (SSS)",
      parts: [
        { id: "s10-base", kind: "side", value: 10, label: "10m", slotRole: "base" },
        { id: "s10-left", kind: "side", value: 6, label: "6m", slotRole: "left" },
        { id: "s10-right", kind: "side", value: 8, label: "8m", slotRole: "right" }
      ],
      verdict: "unique",
      formulaSummary: "6 + 8 = 14 > 10 (6-8-10 Right Truss)",
      explanation: "6 + 8 > 10 locks into a rock-solid 90\xB0 right truss \u2014 holds the heavy 24t test rig!",
      hasTremor: true,
      truckTons: 24
    }
  ];

  // src/systems/geometry.ts
  var DEG2RAD = Math.PI / 180;
  var RAD2DEG = 180 / Math.PI;
  function solveChallengeGeometry(ch) {
    const [p0, p1, p2] = ch.parts;
    if (ch.mode === "SSS") {
      const base = p0.value;
      const left = p1.value;
      const right = p2.value;
      const a2 = { x: 0, y: 0 };
      const b = { x: base, y: 0 };
      if (left + right <= base + 1e-6) {
        return {
          a: a2,
          b,
          c: { x: base * 0.5, y: 0 },
          sideAB: base,
          sideAC: left,
          sideBC: right,
          angleA: 0,
          angleB: 0,
          angleC: 180,
          closes: false,
          failReason: "side_inequality",
          leftArmLen: left,
          rightArmLen: right
        };
      }
      const cosA = clamp((base * base + left * left - right * right) / (2 * base * left), -1, 1);
      const radA2 = Math.acos(cosA);
      const cx2 = left * Math.cos(radA2);
      const cy2 = -left * Math.sin(radA2);
      const cosB = clamp((base * base + right * right - left * left) / (2 * base * right), -1, 1);
      const degA = Math.round(radA2 * RAD2DEG);
      const degB = Math.round(Math.acos(cosB) * RAD2DEG);
      const degC = Math.max(1, 180 - degA - degB);
      return {
        a: a2,
        b,
        c: { x: cx2, y: cy2 },
        sideAB: base,
        sideAC: left,
        sideBC: right,
        angleA: degA,
        angleB: degB,
        angleC: degC,
        closes: true
      };
    }
    if (ch.mode === "SAS") {
      const base = p0.value;
      const angA2 = p1.value;
      const left = p2.value;
      const a2 = { x: 0, y: 0 };
      const b = { x: base, y: 0 };
      if (angA2 <= 0 || angA2 >= 180) {
        return {
          a: a2,
          b,
          c: { x: base * 0.5, y: 0 },
          sideAB: base,
          sideAC: left,
          sideBC: base + left,
          angleA: angA2,
          angleB: 0,
          angleC: 0,
          closes: false,
          failReason: "angle_sum"
        };
      }
      const radA2 = angA2 * DEG2RAD;
      const cx2 = left * Math.cos(radA2);
      const cy2 = -left * Math.sin(radA2);
      const right = Math.hypot(base - cx2, cy2);
      const cosB = clamp((base * base + right * right - left * left) / (2 * base * right), -1, 1);
      const degB = Math.round(Math.acos(cosB) * RAD2DEG);
      const degC = Math.max(1, 180 - angA2 - degB);
      return {
        a: a2,
        b,
        c: { x: cx2, y: cy2 },
        sideAB: base,
        sideAC: left,
        sideBC: Math.round(right * 10) / 10,
        angleA: angA2,
        angleB: degB,
        angleC: degC,
        closes: true
      };
    }
    if (ch.mode === "ASA") {
      const base = p0.value;
      const angA2 = p1.value;
      const angB = p2.value;
      const a2 = { x: 0, y: 0 };
      const b = { x: base, y: 0 };
      if (angA2 + angB >= 180) {
        return {
          a: a2,
          b,
          c: { x: base * 0.5, y: -base * 0.5 },
          sideAB: base,
          sideAC: base * 0.85,
          sideBC: base * 0.85,
          angleA: angA2,
          angleB: angB,
          angleC: 0,
          closes: false,
          failReason: "angle_sum",
          rayAngleA: angA2,
          rayAngleB: angB
        };
      }
      const angC = 180 - angA2 - angB;
      const sinC = Math.sin(angC * DEG2RAD);
      const left = base * Math.sin(angB * DEG2RAD) / sinC;
      const right = base * Math.sin(angA2 * DEG2RAD) / sinC;
      const radA2 = angA2 * DEG2RAD;
      return {
        a: a2,
        b,
        c: { x: left * Math.cos(radA2), y: -left * Math.sin(radA2) },
        sideAB: base,
        sideAC: Math.round(left * 10) / 10,
        sideBC: Math.round(right * 10) / 10,
        angleA: angA2,
        angleB: angB,
        angleC: angC,
        closes: true
      };
    }
    if (ch.mode === "AAA") {
      const angA2 = p0.value;
      const angB = p1.value;
      const angC = p2.value;
      const nominalBase = 8;
      const a2 = { x: 0, y: 0 };
      const b = { x: nominalBase, y: 0 };
      if (Math.abs(angA2 + angB + angC - 180) > 0.1) {
        return {
          a: a2,
          b,
          c: { x: nominalBase * 0.5, y: -4 },
          sideAB: nominalBase,
          sideAC: 6,
          sideBC: 6,
          angleA: angA2,
          angleB: angB,
          angleC: angC,
          closes: false,
          failReason: "angle_sum",
          rayAngleA: angA2,
          rayAngleB: angB
        };
      }
      const sinC = Math.sin(angC * DEG2RAD);
      const left = nominalBase * Math.sin(angB * DEG2RAD) / sinC;
      const right = nominalBase * Math.sin(angA2 * DEG2RAD) / sinC;
      const radA2 = angA2 * DEG2RAD;
      return {
        a: a2,
        b,
        c: { x: left * Math.cos(radA2), y: -left * Math.sin(radA2) },
        sideAB: nominalBase,
        sideAC: Math.round(left * 10) / 10,
        sideBC: Math.round(right * 10) / 10,
        angleA: angA2,
        angleB: angB,
        angleC: angC,
        closes: true
      };
    }
    const sideAC = p0.value;
    const angA = p1.value;
    const sideBC = p2.value;
    const radA = angA * DEG2RAD;
    const cx = sideAC * Math.cos(radA);
    const cy = -sideAC * Math.sin(radA);
    const h = Math.abs(cy);
    const a = { x: 0, y: 0 };
    if (sideBC < h - 1e-6) {
      return {
        a,
        b: { x: sideAC * 1.1, y: 0 },
        c: { x: cx, y: cy },
        sideAB: sideAC,
        sideAC,
        sideBC,
        angleA: angA,
        angleB: 0,
        angleC: 0,
        closes: false,
        failReason: "side_inequality",
        leftArmLen: sideAC,
        rightArmLen: sideBC
      };
    }
    const dx = Math.sqrt(Math.max(0, sideBC * sideBC - h * h));
    const b1x = cx + dx;
    const b2x = Math.max(0.5, cx - dx);
    return {
      a,
      b: { x: b1x, y: 0 },
      c: { x: cx, y: cy },
      cAlt: { x: b2x, y: 0 },
      sideAB: Math.round(b1x * 10) / 10,
      sideAC,
      sideBC,
      angleA: angA,
      angleB: Math.round(Math.asin(clamp(h / sideBC, -1, 1)) * RAD2DEG),
      angleC: Math.round(180 - angA - Math.asin(clamp(h / sideBC, -1, 1)) * RAD2DEG),
      closes: true
    };
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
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

  // src/systems/audio.ts
  var WorkshopAudio = class {
    mgr;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.mgr = createAudio({
        bgmVolume: 0.32,
        sfxVolume: 0.72,
        muteStorageKey: "truss_hinge_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.mgr.load({
        bgm: "assets/audio/workshop_bgm.mp3",
        pin_click: "assets/audio/pin_click.wav",
        magnetic_lock: "assets/audio/magnetic_lock.wav",
        metallic_snap: "assets/audio/metallic_snap.wav",
        truck_rumble: "assets/audio/truck_rumble.wav",
        tremor_rumble: "assets/audio/tremor_rumble.wav",
        ui_click: "assets/audio/ui_click.wav",
        combo_chime: "assets/audio/combo_chime.wav",
        wrong_buzz: "assets/audio/wrong_buzz.wav"
      });
    }
    unlockAndStartBgm() {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm("bgm", { loop: true, volume: 0.32, fadeMs: 600 });
      }
    }
    playSfx(key, opts) {
      this.mgr.unlock();
      this.mgr.playSfx(key, opts);
    }
    toggleMute() {
      return this.mgr.toggleMute();
    }
    isMuted() {
      return this.mgr.isMuted();
    }
  };
  var workshopAudio = new WorkshopAudio();

  // src/scenes/WorkshopScene.ts
  var WorkshopScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    screen = "title";
    phase = "pinning";
    score = 0;
    highScore = 0;
    combo = 0;
    bestCombo = 1;
    lives = 3;
    maxLives = 3;
    contractIndex = 0;
    pinnedMask = [false, false, false];
    currentChallenge = SHIFT_CHALLENGES[0];
    currentGeom = solveChallengeGeometry(SHIFT_CHALLENGES[0]);
    // Animation timers (deterministic via update dt)
    elapsed = 0;
    hingeAnimT = 0;
    hingeLockedPlayed = false;
    truckT = 0;
    tremorTimer = 0;
    tremorActive = false;
    tremorTriggeredThisRound = false;
    tremorBonusAwarded = false;
    verdictCorrectPending = false;
    titleDemoT = 0;
    // Layout
    layout;
    // Display objects
    bgImage;
    jigGfx;
    overlayGfx;
    sparkGfx;
    girderBase;
    girderLeft;
    girderRight;
    bracketA;
    bracketB;
    bracketC;
    pinA;
    pinB;
    pinC;
    truckSprite;
    dimTexts = [];
    calloutText;
    loadBadgeText;
    // Interactive Tray
    trayCards = [];
    draggingIndex = null;
    dragStartPos = { x: 0, y: 0 };
    dragMoved = false;
    // Particles
    sparks = [];
    // Bound handlers for clean shutdown
    onResizeBound;
    constructor() {
      super({ key: "WorkshopScene" });
    }
    setInitialRecords(highScore, bestCombo) {
      this.highScore = Math.max(this.highScore, highScore);
      this.bestCombo = Math.max(this.bestCombo, bestCombo);
    }
    preload() {
      this.load.image("drafting_board", "assets/backgrounds/drafting_board.png");
      this.load.image("brass_pin", "assets/sprites/brass_pin.png");
      this.load.image("steel_girder", "assets/sprites/steel_girder.png");
      this.load.image("angle_bracket", "assets/sprites/angle_bracket.png");
      this.load.image("test_truck", "assets/sprites/test_truck.png");
    }
    create() {
      this.sparks = [];
      this.trayCards = [];
      this.draggingIndex = null;
      this.dimTexts = [];
      this.layout = this.computeLayout(this.scale.width, this.scale.height);
      this.bgImage = this.add.image(this.layout.w * 0.5, this.layout.h * 0.5, "drafting_board");
      this.bgImage.setDepth(0);
      this.jigGfx = this.add.graphics().setDepth(2);
      this.girderBase = this.add.image(0, 0, "steel_girder").setOrigin(0, 0.5).setDepth(5).setVisible(false);
      this.girderLeft = this.add.image(0, 0, "steel_girder").setOrigin(0, 0.5).setDepth(6).setVisible(false);
      this.girderRight = this.add.image(0, 0, "steel_girder").setOrigin(0, 0.5).setDepth(6).setVisible(false);
      this.bracketA = this.add.image(0, 0, "angle_bracket").setOrigin(0.5, 0.5).setDepth(4).setVisible(false);
      this.bracketB = this.add.image(0, 0, "angle_bracket").setOrigin(0.5, 0.5).setDepth(4).setVisible(false);
      this.bracketC = this.add.image(0, 0, "angle_bracket").setOrigin(0.5, 0.5).setDepth(4).setVisible(false);
      this.pinA = this.add.image(0, 0, "brass_pin").setOrigin(0.5, 0.5).setDepth(10);
      this.pinB = this.add.image(0, 0, "brass_pin").setOrigin(0.5, 0.5).setDepth(10);
      this.pinC = this.add.image(0, 0, "brass_pin").setOrigin(0.5, 0.5).setDepth(10);
      this.overlayGfx = this.add.graphics().setDepth(11);
      this.truckSprite = this.add.image(-300, 0, "test_truck").setOrigin(0.5, 0.5).setDepth(14).setVisible(false);
      this.sparkGfx = this.add.graphics().setDepth(18);
      for (let i = 0; i < 6; i++) {
        const txt = this.add.text(0, 0, "", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#f4eedc",
          backgroundColor: "rgba(13, 27, 42, 0.86)",
          padding: { x: 6, y: 3 }
        }).setOrigin(0.5, 0.5).setDepth(12).setVisible(false);
        this.dimTexts.push(txt);
      }
      this.calloutText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "20px",
        fontStyle: "bold",
        color: "#ffd36e",
        backgroundColor: "rgba(12, 25, 40, 0.90)",
        padding: { x: 12, y: 5 }
      }).setOrigin(0.5, 0.5).setDepth(15).setVisible(false);
      this.loadBadgeText = this.add.text(0, 0, "", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "17px",
        fontStyle: "bold",
        color: "#43d18d",
        backgroundColor: "rgba(12, 25, 40, 0.92)",
        padding: { x: 10, y: 4 }
      }).setOrigin(0.5, 0.5).setDepth(16).setVisible(false);
      this.input.on("pointermove", (pointer) => {
        if (this.draggingIndex === null || this.screen !== "playing" || this.phase !== "pinning") return;
        const card = this.trayCards[this.draggingIndex];
        if (!card || card.pinned) return;
        const dist = import_phaser.default.Math.Distance.Between(pointer.x, pointer.y, this.dragStartPos.x, this.dragStartPos.y);
        if (dist > 8) this.dragMoved = true;
        card.container.setPosition(pointer.x, pointer.y);
        card.container.setScale(1.06);
      });
      this.input.on("pointerup", (pointer) => {
        if (this.draggingIndex === null) return;
        const idx = this.draggingIndex;
        this.draggingIndex = null;
        const card = this.trayCards[idx];
        if (!card || card.pinned) return;
        const draggedUp = pointer.y < this.layout.h - this.layout.bottomZoneH + 35;
        if (!this.dragMoved || draggedUp) {
          this.pinPart(idx);
        } else {
          this.tweens.add({
            targets: card.container,
            x: card.homeX,
            y: card.homeY,
            scale: 1,
            duration: 180,
            ease: "Back.easeOut"
          });
        }
      });
      this.onResizeBound = (gameSize) => {
        this.layout = this.computeLayout(gameSize.width, gameSize.height);
        this.applyLayout();
      };
      this.scale.on("resize", this.onResizeBound);
      this.events.once("shutdown", () => {
        if (this.onResizeBound) {
          this.scale.off("resize", this.onResizeBound);
        }
        this.clearTrayCards();
      });
      this.applyLayout();
      this.emitState();
      this.bus.emit("ready");
    }
    computeLayout(w, h) {
      const compact = h < 480 || w < 720;
      const topHudH = compact ? 56 : 82;
      const bottomZoneH = compact ? 92 : 138;
      const jigH = Math.max(180, h - topHudH - bottomZoneH);
      const jigCenterX = w * 0.5;
      const deckY = topHudH + jigH * 0.74;
      const pxPerMeter = Math.min(w * 0.56 / 10, jigH * 0.62 / 6.2);
      return {
        w,
        h,
        topHudH,
        bottomZoneH,
        jigCenterX,
        deckY,
        pxPerMeter: Math.max(22, Math.min(68, pxPerMeter)),
        compact
      };
    }
    applyLayout() {
      const { w, h } = this.layout;
      if (this.bgImage) {
        this.bgImage.setPosition(w * 0.5, h * 0.5);
        const scale = Math.max(w / 2048, h / 1024);
        this.bgImage.setScale(scale);
      }
      this.rebuildTrayCardsLayout();
    }
    // ---- Public Game Controls ----
    startNewShift() {
      workshopAudio.unlockAndStartBgm();
      workshopAudio.playSfx("ui_click");
      this.screen = "playing";
      this.score = 0;
      this.combo = 0;
      this.lives = this.maxLives;
      this.contractIndex = 0;
      this.loadContract(0);
    }
    loadContract(index) {
      this.contractIndex = index;
      this.currentChallenge = SHIFT_CHALLENGES[index % SHIFT_CHALLENGES.length];
      this.currentGeom = solveChallengeGeometry(this.currentChallenge);
      this.phase = "pinning";
      this.pinnedMask = [false, false, false];
      this.hingeAnimT = 0;
      this.hingeLockedPlayed = false;
      this.truckT = 0;
      this.tremorActive = false;
      this.tremorTimer = 0;
      this.tremorTriggeredThisRound = false;
      this.tremorBonusAwarded = false;
      this.truckSprite.setVisible(false);
      this.calloutText.setVisible(false);
      this.loadBadgeText.setVisible(false);
      this.bus.emit("tremor", false);
      this.buildTrayCards();
      this.emitState();
    }
    pinNextPart() {
      if (this.screen !== "playing" || this.phase !== "pinning") return false;
      const nextIdx = this.pinnedMask.findIndex((p) => !p);
      if (nextIdx === -1) return false;
      this.pinPart(nextIdx);
      return true;
    }
    pinPart(index) {
      if (this.screen !== "playing" || this.phase !== "pinning") return;
      if (index < 0 || index > 2 || this.pinnedMask[index]) return;
      this.pinnedMask[index] = true;
      const card = this.trayCards[index];
      if (card) {
        card.pinned = true;
        card.container.setPosition(card.homeX, card.homeY);
        card.container.setScale(0.95);
        card.container.setAlpha(0.38);
        card.subLabel.setText("PINNED \u2713");
        card.subLabel.setColor("#43d18d");
      }
      workshopAudio.playSfx("pin_click", { rate: 0.94 + index * 0.08 });
      if (navigator.vibrate) navigator.vibrate(12);
      const pins = this.getScreenPins(1);
      const sparkTarget = index === 0 ? pins.a : index === 1 ? pins.b : pins.c;
      this.spawnSparks(sparkTarget.x, sparkTarget.y, 10, 16765806);
      if (this.pinnedMask[0] && this.pinnedMask[1] && this.pinnedMask[2]) {
        this.phase = "animating_hinge";
        this.hingeAnimT = 0;
        this.hingeLockedPlayed = false;
        this.setTrayVisible(false);
      }
      this.emitState();
    }
    submitVerdict(verdict) {
      if (this.screen !== "playing" || this.phase !== "verdict") return;
      const correct = verdict === this.currentChallenge.verdict;
      this.verdictCorrectPending = correct;
      if (correct) {
        this.combo += 1;
        this.bestCombo = Math.max(this.bestCombo, this.combo);
        const mult = 1 + Math.min(this.combo - 1, 5) * 0.25;
        const basePts = 200;
        let earned = Math.round(basePts * mult);
        if (this.currentChallenge.hasTremor && this.currentChallenge.verdict === "unique" && !this.tremorBonusAwarded) {
          this.tremorBonusAwarded = true;
          earned += 150;
        }
        this.score += earned;
        if (this.score > this.highScore) {
          this.highScore = this.score;
        }
        if (this.combo >= 2) {
          workshopAudio.playSfx("combo_chime");
        } else {
          workshopAudio.playSfx("magnetic_lock");
        }
        if (this.currentChallenge.verdict !== "impossible") {
          this.phase = "truck_test";
          this.truckT = 0;
          this.truckSprite.setVisible(true);
          workshopAudio.playSfx("truck_rumble");
          if (this.currentChallenge.hasTremor && !this.tremorTriggeredThisRound) {
            this.triggerTremor();
          }
          this.emitState();
        } else {
          this.phase = "feedback";
          this.calloutText.setText("REJECTED \u2014 BRIDGE SAVED!").setColor("#43d18d").setVisible(true);
          this.emitState();
          this.emitFeedback(true);
        }
      } else {
        workshopAudio.playSfx("wrong_buzz");
        this.cameras.main.shake(220, 8e-3);
        this.combo = 0;
        this.lives = Math.max(0, this.lives - 1);
        this.phase = "feedback";
        this.emitState();
        this.emitFeedback(false);
      }
    }
    nextContract() {
      if (this.screen !== "playing") return;
      workshopAudio.playSfx("ui_click");
      if (this.lives <= 0) {
        this.screen = "gameover";
        this.emitState();
        this.bus.emit("shiftEnded", {
          victory: false,
          score: this.score,
          bestCombo: this.bestCombo,
          highScore: this.highScore
        });
        return;
      }
      if (this.contractIndex + 1 >= SHIFT_CHALLENGES.length) {
        this.screen = "victory";
        this.emitState();
        this.bus.emit("shiftEnded", {
          victory: true,
          score: this.score,
          bestCombo: this.bestCombo,
          highScore: this.highScore
        });
        return;
      }
      this.loadContract(this.contractIndex + 1);
    }
    stepSimulation(seconds) {
      const dt = 1 / 60;
      const steps = Math.max(1, Math.round(seconds / dt));
      for (let i = 0; i < steps; i++) {
        this.advanceTick(dt);
      }
    }
    getStateSnapshot() {
      const pinnedCount = this.pinnedMask.filter(Boolean).length;
      return {
        screen: this.screen,
        phase: this.phase,
        score: this.score,
        highScore: this.highScore,
        combo: this.combo,
        bestCombo: this.bestCombo,
        lives: this.lives,
        maxLives: this.maxLives,
        contractIndex: this.contractIndex,
        totalContracts: SHIFT_CHALLENGES.length,
        pinnedCount,
        currentVerdict: this.screen === "playing" ? this.currentChallenge.verdict : null,
        currentMode: this.screen === "playing" ? this.currentChallenge.mode : null,
        tremorActive: this.tremorActive,
        player: {
          pinnedParts: pinnedCount,
          combo: this.combo,
          score: this.score
        }
      };
    }
    emitState() {
      this.bus.emit("stateChanged", this.getStateSnapshot());
    }
    emitFeedback(correct) {
      const ch = this.currentChallenge;
      const verdictWord = ch.verdict === "unique" ? "UNIQUE TRUSS" : ch.verdict === "multiple" ? "MANY TRIANGLES" : "NO TRIANGLE";
      const heading = correct ? ch.verdict === "impossible" ? "UNSAFE SPAN REJECTED!" : `TRUSS CERTIFIED \xB7 ${ch.truckTons}t PASS!` : `MISMATCH \u2014 ANSWER: ${verdictWord}`;
      this.bus.emit("feedback", {
        correct,
        heading,
        math: `${ch.formulaSummary} \u2014 ${ch.explanation}`,
        isLastContract: this.contractIndex + 1 >= SHIFT_CHALLENGES.length,
        gameOver: this.lives <= 0
      });
    }
    // ---- Interactive Component Tray ----
    clearTrayCards() {
      for (const card of this.trayCards) {
        card.container.destroy(true);
      }
      this.trayCards = [];
    }
    setTrayVisible(visible) {
      for (const card of this.trayCards) {
        card.container.setVisible(visible);
      }
    }
    buildTrayCards() {
      this.clearTrayCards();
      const parts = this.currentChallenge.parts;
      for (let i = 0; i < 3; i++) {
        const part = parts[i];
        const container = this.add.container(0, 0).setDepth(13);
        const bg = this.add.graphics();
        const iconKey = part.kind === "side" ? "steel_girder" : "angle_bracket";
        const icon = this.add.image(0, -10, iconKey).setOrigin(0.5, 0.5);
        const label = this.add.text(0, 18, `${part.label} ${part.kind === "side" ? "GIRDER" : "ANGLE"}`, {
          fontFamily: "ChakraPetch, sans-serif",
          fontSize: "15px",
          fontStyle: "bold",
          color: "#f4eedc"
        }).setOrigin(0.5, 0.5);
        const subLabel = this.add.text(0, 35, "TAP OR DRAG", {
          fontFamily: "SpaceMono, monospace",
          fontSize: "10px",
          color: "#e6b14a"
        }).setOrigin(0.5, 0.5);
        container.add([bg, icon, label, subLabel]);
        container.setInteractive(new import_phaser.default.Geom.Rectangle(-95, -45, 190, 90), import_phaser.default.Geom.Rectangle.Contains);
        container.on("pointerdown", (pointer) => {
          if (this.screen !== "playing" || this.phase !== "pinning") return;
          if (this.pinnedMask[i]) return;
          workshopAudio.unlockAndStartBgm();
          this.draggingIndex = i;
          this.dragStartPos = { x: pointer.x, y: pointer.y };
          this.dragMoved = false;
          container.setDepth(20);
        });
        this.trayCards.push({
          part,
          index: i,
          container,
          bg,
          icon,
          label,
          subLabel,
          homeX: 0,
          homeY: 0,
          width: 190,
          height: 86,
          pinned: false
        });
      }
      this.rebuildTrayCardsLayout();
    }
    rebuildTrayCardsLayout() {
      if (this.trayCards.length === 0) return;
      const { w, h, compact } = this.layout;
      const cardW = Math.min(206, Math.max(116, (w - 64) / 3 - 14));
      const cardH = compact ? 68 : 88;
      const gap = compact ? 10 : 18;
      const totalW = cardW * 3 + gap * 2;
      const startX = (w - totalW) * 0.5 + cardW * 0.5;
      const centerY = h - (compact ? 44 : 62);
      for (let i = 0; i < this.trayCards.length; i++) {
        const card = this.trayCards[i];
        card.width = cardW;
        card.height = cardH;
        card.homeX = startX + i * (cardW + gap);
        card.homeY = centerY;
        card.bg.clear();
        card.bg.fillStyle(924975, 0.92);
        card.bg.fillRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 10);
        card.bg.lineStyle(2, 15118666, 0.72);
        card.bg.strokeRoundedRect(-cardW * 0.5, -cardH * 0.5, cardW, cardH, 10);
        if (card.part.kind === "side") {
          const lenRatio = import_phaser.default.Math.Clamp(card.part.value / 10, 0.48, 1);
          const targetW = (cardW - 28) * lenRatio;
          card.icon.setDisplaySize(targetW, compact ? 18 : 24);
          card.icon.setPosition(0, compact ? -14 : -17);
        } else {
          const s = compact ? 30 : 40;
          card.icon.setDisplaySize(s, s);
          card.icon.setPosition(0, compact ? -13 : -16);
        }
        card.label.setFontSize(compact ? "13px" : "15px");
        card.label.setPosition(0, compact ? 12 : 16);
        card.subLabel.setVisible(!compact);
        card.subLabel.setPosition(0, 32);
        card.container.setInteractive(
          new import_phaser.default.Geom.Rectangle(-cardW * 0.5, -cardH * 0.5, cardW, cardH),
          import_phaser.default.Geom.Rectangle.Contains
        );
        if (this.draggingIndex !== i) {
          card.container.setPosition(card.homeX, card.homeY);
        }
        card.container.setVisible(this.screen === "playing" && this.phase === "pinning");
      }
    }
    // ---- Main Update Loop ----
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.advanceTick(dt);
    }
    advanceTick(dt) {
      this.elapsed += dt;
      if (this.tremorActive) {
        this.tremorTimer -= dt;
        if (this.tremorTimer <= 0) {
          this.tremorActive = false;
          this.bus.emit("tremor", false);
        }
      }
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const p = this.sparks[i];
        p.life -= dt;
        if (p.life <= 0) {
          this.sparks.splice(i, 1);
        } else {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.94;
          p.vy *= 0.94;
        }
      }
      if (this.screen === "title") {
        this.titleDemoT += dt;
        this.renderTitleDemo();
        this.renderSparks();
        return;
      }
      const comboSpeed = 1 + Math.min(this.combo, 5) * 0.14;
      if (this.phase === "animating_hinge") {
        this.hingeAnimT = Math.min(1, this.hingeAnimT + dt * 1.15 * comboSpeed);
        if (!this.hingeLockedPlayed) {
          if (this.currentGeom.closes && this.hingeAnimT >= 0.96) {
            this.hingeLockedPlayed = true;
            workshopAudio.playSfx("magnetic_lock");
            const pins = this.getScreenPins(1);
            this.spawnSparks(pins.c.x, pins.c.y, 28, this.currentChallenge.verdict === "multiple" ? 5818869 : 16765806);
            this.cameras.main.shake(110, 4e-3);
            if (this.currentChallenge.hasTremor && this.currentChallenge.verdict !== "unique") {
              this.triggerTremor();
            }
          } else if (!this.currentGeom.closes && this.hingeAnimT >= 0.78) {
            this.hingeLockedPlayed = true;
            workshopAudio.playSfx("metallic_snap");
            const pins = this.getScreenPins(1);
            this.spawnSparks((pins.a.x + pins.b.x) * 0.5, pins.a.y, 18, 15686482);
            this.cameras.main.shake(130, 5e-3);
          }
        }
        if (this.hingeAnimT >= 1) {
          this.phase = "verdict";
          this.emitState();
        }
      } else if (this.phase === "truck_test") {
        this.truckT += dt * 0.68 * comboSpeed;
        if (this.truckT >= 1) {
          this.truckT = 1;
          this.truckSprite.setVisible(false);
          this.loadBadgeText.setVisible(false);
          this.phase = "feedback";
          this.emitState();
          this.emitFeedback(this.verdictCorrectPending);
        }
      }
      this.renderWorkshopJig();
      this.renderSparks();
    }
    triggerTremor() {
      if (this.tremorTriggeredThisRound) return;
      this.tremorTriggeredThisRound = true;
      this.tremorActive = true;
      this.tremorTimer = 1.25;
      workshopAudio.playSfx("tremor_rumble");
      this.cameras.main.shake(950, 75e-4);
      this.bus.emit("tremor", true);
      for (let i = 0; i < 14; i++) {
        this.sparks.push({
          x: import_phaser.default.Math.Between(80, Math.max(100, this.layout.w - 80)),
          y: import_phaser.default.Math.Between(80, Math.max(100, this.layout.h - 140)),
          vx: import_phaser.default.Math.FloatBetween(-25, 25),
          vy: import_phaser.default.Math.FloatBetween(-20, 20),
          life: 0.85,
          maxLife: 0.85,
          size: import_phaser.default.Math.FloatBetween(2, 4),
          color: 15118666
        });
      }
    }
    spawnSparks(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const ang = Math.PI * 2 * i / count + import_phaser.default.Math.FloatBetween(-0.22, 0.22);
        const spd = import_phaser.default.Math.FloatBetween(85, 260);
        this.sparks.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: import_phaser.default.Math.FloatBetween(0.28, 0.58),
          maxLife: 0.58,
          size: import_phaser.default.Math.FloatBetween(2.5, 5.5),
          color
        });
      }
    }
    // ---- Screen Coordinate Helpers ----
    getScreenPins(scaleMult = 1) {
      const g = this.currentGeom;
      const ppm = this.layout.pxPerMeter * scaleMult;
      const midX = (g.a.x + g.b.x) * 0.5;
      const jitterX = this.tremorActive ? Math.sin(this.elapsed * 58) * 3.5 : 0;
      const jitterY = this.tremorActive ? Math.cos(this.elapsed * 64) * 2.5 : 0;
      const toScreen = (pt) => ({
        x: this.layout.jigCenterX + (pt.x - midX) * ppm + jitterX,
        y: this.layout.deckY + pt.y * ppm + jitterY
      });
      return {
        a: toScreen(g.a),
        b: toScreen(g.b),
        c: toScreen(g.c),
        cAlt: g.cAlt ? toScreen(g.cAlt) : void 0
      };
    }
    // ---- Renderers ----
    renderTitleDemo() {
      this.jigGfx.clear();
      this.overlayGfx.clear();
      this.hideDimTexts();
      this.calloutText.setVisible(false);
      this.loadBadgeText.setVisible(false);
      this.truckSprite.setVisible(false);
      this.bracketA.setVisible(false);
      this.bracketB.setVisible(false);
      this.bracketC.setVisible(false);
      const { jigCenterX, deckY, pxPerMeter } = this.layout;
      const basePx = 8 * pxPerMeter;
      const a = { x: jigCenterX - basePx * 0.5, y: deckY };
      const b = { x: jigCenterX + basePx * 0.5, y: deckY };
      const c = { x: jigCenterX - basePx * 0.12, y: deckY - 4.8 * pxPerMeter };
      this.drawBridgeAbutments(a, b);
      this.placeGirder(this.girderBase, a, b);
      this.placeGirder(this.girderLeft, a, c);
      this.placeGirder(this.girderRight, b, c);
      this.placePin(this.pinA, a, 1);
      this.placePin(this.pinB, b, 1);
      this.placePin(this.pinC, c, 1);
      const pulse = 0.55 + 0.35 * Math.sin(this.titleDemoT * 2.2);
      this.drawAngleArc(a, b, c, 34, 15118666, pulse);
      this.drawAngleArc(b, c, a, 34, 15118666, pulse);
      this.drawAngleArc(c, a, b, 34, 15118666, pulse);
    }
    renderWorkshopJig() {
      this.jigGfx.clear();
      this.overlayGfx.clear();
      this.hideDimTexts();
      const ch = this.currentChallenge;
      const g = this.currentGeom;
      let activeScale = 1;
      if (ch.mode === "AAA" && g.closes && (this.phase === "verdict" || this.phase === "truck_test" || this.phase === "feedback")) {
        activeScale = 0.94 + 0.18 * Math.sin(this.elapsed * 2.3);
      }
      const pins = this.getScreenPins(activeScale);
      const refPins = this.getScreenPins(1);
      this.drawBridgeAbutments(refPins.a, refPins.b);
      if (this.draggingIndex !== null && this.phase === "pinning") {
        const card = this.trayCards[this.draggingIndex];
        const target = this.draggingIndex === 0 ? refPins.a : this.draggingIndex === 1 ? refPins.b : refPins.c;
        this.overlayGfx.lineStyle(2, 16765806, 0.65);
        this.drawDashedLine(this.overlayGfx, card.container.x, card.container.y, target.x, target.y, 8, 6);
      }
      this.girderBase.setVisible(false);
      this.girderLeft.setVisible(false);
      this.girderRight.setVisible(false);
      this.bracketA.setVisible(false);
      this.bracketB.setVisible(false);
      this.bracketC.setVisible(false);
      const p0 = this.pinnedMask[0];
      const p1 = this.pinnedMask[1];
      const p2 = this.pinnedMask[2];
      const allPinned = p0 && p1 && p2;
      this.placePin(this.pinA, pins.a, p0 ? 1 : 0.45);
      this.placePin(this.pinB, pins.b, p1 ? 1 : 0.45);
      this.placePin(this.pinC, pins.c, p2 && g.closes ? 1 : 0.3);
      if (this.phase === "pinning") {
        const pulse = 18 + Math.sin(this.elapsed * 6) * 4;
        this.overlayGfx.lineStyle(2, 16765806, 0.7);
        if (!p0) this.overlayGfx.strokeCircle(refPins.a.x, refPins.a.y, pulse);
        if (!p1) this.overlayGfx.strokeCircle(refPins.b.x, refPins.b.y, pulse);
        if (!p2) this.overlayGfx.strokeCircle(refPins.c.x, refPins.c.y, pulse);
      }
      const easeT = import_phaser.default.Math.Easing.Cubic.Out(this.hingeAnimT);
      if (ch.mode === "SSS") {
        if (p0) {
          this.placeGirder(this.girderBase, pins.a, pins.b);
          this.showDimText(0, (pins.a.x + pins.b.x) * 0.5, pins.a.y + 26, `${g.sideAB}m`, "#f4eedc");
        }
        if (g.closes) {
          const targetAngA = Math.atan2(pins.c.y - pins.a.y, pins.c.x - pins.a.x);
          const startAngA = -Math.PI * 0.72;
          const curAngA = allPinned ? import_phaser.default.Math.Linear(startAngA, targetAngA, easeT) : startAngA;
          const targetAngB = Math.atan2(pins.c.y - pins.b.y, pins.c.x - pins.b.x);
          const startAngB = -Math.PI * 0.28;
          const curAngB = allPinned ? import_phaser.default.Math.Linear(startAngB, targetAngB, easeT) : startAngB;
          const lenLeft = g.sideAC * this.layout.pxPerMeter;
          const lenRight = g.sideBC * this.layout.pxPerMeter;
          if (p1) {
            const tipL = { x: pins.a.x + Math.cos(curAngA) * lenLeft, y: pins.a.y + Math.sin(curAngA) * lenLeft };
            this.placeGirder(this.girderLeft, pins.a, tipL);
            this.showDimText(1, (pins.a.x + tipL.x) * 0.5 - 24, (pins.a.y + tipL.y) * 0.5 - 10, `${g.sideAC}m`, "#f4eedc");
          }
          if (p2) {
            const tipR = { x: pins.b.x + Math.cos(curAngB) * lenRight, y: pins.b.y + Math.sin(curAngB) * lenRight };
            this.placeGirder(this.girderRight, pins.b, tipR);
            this.showDimText(2, (pins.b.x + tipR.x) * 0.5 + 24, (pins.b.y + tipR.y) * 0.5 - 10, `${g.sideBC}m`, "#f4eedc");
          }
          if (allPinned && this.hingeAnimT >= 0.96) {
            this.drawAngleArc(pins.a, pins.b, pins.c, 32, 4444557, 0.9);
            this.drawAngleArc(pins.b, pins.c, pins.a, 32, 4444557, 0.9);
            this.drawAngleArc(pins.c, pins.a, pins.b, 32, 4444557, 0.9);
            this.placePin(this.pinC, pins.c, 1.15);
            if (this.tremorActive) {
              this.drawTremorHoldLines(pins.a, pins.b, pins.c);
            }
          }
        } else {
          const fallT = allPinned ? Math.min(1, this.hingeAnimT / 0.78) : 0;
          const bounce = allPinned && this.hingeAnimT > 0.78 ? Math.sin((this.hingeAnimT - 0.78) * Math.PI * 4.5) * 0.08 * (1 - this.hingeAnimT) : 0;
          const angA = import_phaser.default.Math.Linear(-Math.PI * 0.36, 0, import_phaser.default.Math.Easing.Bounce.Out(fallT)) - Math.abs(bounce);
          const angB = import_phaser.default.Math.Linear(-Math.PI * 0.64, -Math.PI, import_phaser.default.Math.Easing.Bounce.Out(fallT)) + Math.abs(bounce);
          const lenLeft = (g.leftArmLen ?? g.sideAC) * this.layout.pxPerMeter;
          const lenRight = (g.rightArmLen ?? g.sideBC) * this.layout.pxPerMeter;
          let tipL = pins.a;
          let tipR = pins.b;
          if (p1) {
            tipL = { x: pins.a.x + Math.cos(angA) * lenLeft, y: pins.a.y + Math.sin(angA) * lenLeft };
            this.placeGirder(this.girderLeft, pins.a, tipL, 15902109);
            this.showDimText(1, (pins.a.x + tipL.x) * 0.5, tipL.y - 24, `${g.sideAC}m`, "#ffb3ab");
          }
          if (p2) {
            tipR = { x: pins.b.x + Math.cos(angB) * lenRight, y: pins.b.y + Math.sin(angB) * lenRight };
            this.placeGirder(this.girderRight, pins.b, tipR, 15902109);
            this.showDimText(2, (pins.b.x + tipR.x) * 0.5, tipR.y - 24, `${g.sideBC}m`, "#ffb3ab");
          }
          this.pinC.setVisible(false);
          if (allPinned && this.hingeAnimT >= 0.78) {
            const gapM = Math.round((g.sideAB - (g.sideAC + g.sideBC)) * 10) / 10;
            const gapY = pins.a.y - 46;
            this.overlayGfx.lineStyle(3, 15686482, 0.95);
            if (gapM > 0.05) {
              this.overlayGfx.lineBetween(tipL.x, gapY, tipR.x, gapY);
              this.overlayGfx.lineBetween(tipL.x, gapY - 8, tipL.x, gapY + 8);
              this.overlayGfx.lineBetween(tipR.x, gapY - 8, tipR.x, gapY + 8);
            }
            const msg = gapM > 0.05 ? `${g.sideAC} + ${g.sideBC} = ${g.sideAC + g.sideBC} < ${g.sideAB} (GAP: ${gapM}m!)` : `${g.sideAC} + ${g.sideBC} = ${g.sideAB} \u2014 COLLAPSES FLAT!`;
            this.calloutText.setPosition(this.layout.jigCenterX, pins.a.y - 84).setText(msg).setColor("#ff7b72").setVisible(true);
          }
        }
      } else if (ch.mode === "SAS") {
        if (p0) {
          this.placeGirder(this.girderBase, pins.a, pins.b);
          this.showDimText(0, (pins.a.x + pins.b.x) * 0.5, pins.a.y + 26, `${g.sideAB}m`, "#f4eedc");
        }
        if (p1) {
          this.placeBracket(this.bracketA, pins.a);
          this.drawAngleArc(pins.a, pins.b, pins.c, 36, 16765806, 0.95);
          this.showDimText(3, pins.a.x + 48, pins.a.y - 26, `${g.angleA}\xB0`, "#ffd36e");
        }
        if (p2) {
          const curC = allPinned ? { x: import_phaser.default.Math.Linear(pins.a.x, pins.c.x, easeT), y: import_phaser.default.Math.Linear(pins.a.y, pins.c.y, easeT) } : pins.c;
          this.placeGirder(this.girderLeft, pins.a, curC);
          this.showDimText(1, (pins.a.x + curC.x) * 0.5 - 24, (pins.a.y + curC.y) * 0.5 - 8, `${g.sideAC}m`, "#f4eedc");
        }
        if (allPinned) {
          const curBToC = {
            x: import_phaser.default.Math.Linear(pins.b.x, pins.c.x, easeT),
            y: import_phaser.default.Math.Linear(pins.b.y, pins.c.y, easeT)
          };
          this.placeGirder(this.girderRight, pins.b, curBToC);
          if (this.hingeAnimT >= 0.96) {
            this.placePin(this.pinC, pins.c, 1.15);
            this.showDimText(2, (pins.b.x + pins.c.x) * 0.5 + 28, (pins.b.y + pins.c.y) * 0.5 - 8, `${g.sideBC}m`, "#43d18d");
          }
        }
      } else if (ch.mode === "ASA") {
        if (p0) {
          this.placeGirder(this.girderBase, pins.a, pins.b);
          this.showDimText(0, (pins.a.x + pins.b.x) * 0.5, pins.a.y + 26, `${g.sideAB}m`, "#f4eedc");
        }
        if (p1) {
          this.placeBracket(this.bracketA, pins.a);
          this.showDimText(3, pins.a.x + 44, pins.a.y - 26, `${g.angleA}\xB0`, "#ffd36e");
        }
        if (p2) {
          this.placeBracket(this.bracketB, pins.b);
          this.showDimText(4, pins.b.x - 44, pins.b.y - 26, `${g.angleB}\xB0`, "#ffd36e");
        }
        if (g.closes && allPinned) {
          const curL = { x: import_phaser.default.Math.Linear(pins.a.x, pins.c.x, easeT), y: import_phaser.default.Math.Linear(pins.a.y, pins.c.y, easeT) };
          const curR = { x: import_phaser.default.Math.Linear(pins.b.x, pins.c.x, easeT), y: import_phaser.default.Math.Linear(pins.b.y, pins.c.y, easeT) };
          this.placeGirder(this.girderLeft, pins.a, curL);
          this.placeGirder(this.girderRight, pins.b, curR);
          this.drawAngleArc(pins.a, pins.b, pins.c, 34, 16765806, 0.9);
          this.drawAngleArc(pins.b, pins.c, pins.a, 34, 16765806, 0.9);
          if (this.hingeAnimT >= 0.96) {
            this.placePin(this.pinC, pins.c, 1.15);
            this.showDimText(5, pins.c.x, pins.c.y - 30, `${g.angleC}\xB0`, "#43d18d");
            if (this.tremorActive) {
              this.drawTremorHoldLines(pins.a, pins.b, pins.c);
            }
          }
        } else if (!g.closes && allPinned) {
          this.pinC.setVisible(false);
          const rayLen = 4.2 * this.layout.pxPerMeter * easeT;
          const radA = -((g.rayAngleA ?? 100) * Math.PI) / 180;
          const radB = -Math.PI + (g.rayAngleB ?? 95) * Math.PI / 180;
          const endA = { x: pins.a.x + Math.cos(radA) * rayLen, y: pins.a.y + Math.sin(radA) * rayLen };
          const endB = { x: pins.b.x + Math.cos(radB) * rayLen, y: pins.b.y + Math.sin(radB) * rayLen };
          this.placeGirder(this.girderLeft, pins.a, endA, 15902109);
          this.placeGirder(this.girderRight, pins.b, endB, 15902109);
          this.overlayGfx.lineStyle(2.5, 15686482, 0.85);
          this.drawDashedLine(this.overlayGfx, endA.x, endA.y, endA.x + Math.cos(radA) * 55, endA.y + Math.sin(radA) * 55, 7, 5);
          this.drawDashedLine(this.overlayGfx, endB.x, endB.y, endB.x + Math.cos(radB) * 55, endB.y + Math.sin(radB) * 55, 7, 5);
          if (this.hingeAnimT >= 0.78) {
            this.calloutText.setPosition(this.layout.jigCenterX, pins.a.y - 115).setText(`${g.angleA}\xB0 + ${g.angleB}\xB0 = ${g.angleA + g.angleB}\xB0 >= 180\xB0 \u2014 RAYS DIVERGE!`).setColor("#ff7b72").setVisible(true);
          }
        }
      } else if (ch.mode === "AAA") {
        if (allPinned && this.hingeAnimT >= 0.85) {
          for (const ghostScale of [0.74, 1.12]) {
            const gp = this.getScreenPins(ghostScale);
            this.overlayGfx.lineStyle(1.8, 5818869, 0.42);
            this.drawDashedLine(this.overlayGfx, gp.a.x, gp.a.y, gp.b.x, gp.b.y, 7, 5);
            this.drawDashedLine(this.overlayGfx, gp.a.x, gp.a.y, gp.c.x, gp.c.y, 7, 5);
            this.drawDashedLine(this.overlayGfx, gp.b.x, gp.b.y, gp.c.x, gp.c.y, 7, 5);
          }
        }
        if (p0) {
          this.placeBracket(this.bracketA, pins.a);
          this.showDimText(3, pins.a.x + 42, pins.a.y - 24, `${g.angleA}\xB0`, "#58c9f5");
        }
        if (p1) {
          this.placeBracket(this.bracketB, pins.b);
          this.showDimText(4, pins.b.x - 42, pins.b.y - 24, `${g.angleB}\xB0`, "#58c9f5");
        }
        if (p2) {
          this.placeBracket(this.bracketC, pins.c);
          this.showDimText(5, pins.c.x, pins.c.y - 30, `${g.angleC}\xB0`, "#58c9f5");
        }
        if (allPinned) {
          this.placeGirder(this.girderBase, pins.a, pins.b, 10281727);
          this.placeGirder(this.girderLeft, pins.a, pins.c, 10281727);
          this.placeGirder(this.girderRight, pins.b, pins.c, 10281727);
          this.drawAngleArc(pins.a, pins.b, pins.c, 32, 5818869, 0.9);
          this.drawAngleArc(pins.b, pins.c, pins.a, 32, 5818869, 0.9);
          this.drawAngleArc(pins.c, pins.a, pins.b, 32, 5818869, 0.9);
          if (this.hingeAnimT >= 0.95) {
            const pct = Math.round(activeScale * 100);
            this.calloutText.setPosition(this.layout.jigCenterX, pins.a.y + 34).setText(`SIMILAR TRIANGLES \xB7 SCALE ${pct}% (SAME ANGLES!)`).setColor("#58c9f5").setVisible(true);
          }
        }
      } else if (ch.mode === "SSA") {
        const b1 = pins.b;
        const b2 = pins.cAlt ?? pins.b;
        const toggleWave = 0.5 + 0.5 * Math.sin(this.elapsed * 1.9);
        const activeB = allPinned && this.hingeAnimT >= 0.95 ? { x: import_phaser.default.Math.Linear(b1.x, b2.x, import_phaser.default.Math.Easing.Sine.InOut(toggleWave)), y: b1.y } : b1;
        if (p0) {
          this.placeGirder(this.girderLeft, pins.a, pins.c);
          this.showDimText(1, (pins.a.x + pins.c.x) * 0.5 - 22, (pins.a.y + pins.c.y) * 0.5 - 12, `${g.sideAC}m`, "#f4eedc");
        }
        if (p1) {
          this.placeBracket(this.bracketA, pins.a);
          this.drawAngleArc(pins.a, b1, pins.c, 36, 16765806, 0.9);
          this.showDimText(3, pins.a.x + 48, pins.a.y - 22, `${g.angleA}\xB0`, "#ffd36e");
        }
        if (p2) {
          const rPx = g.sideBC * this.layout.pxPerMeter;
          this.overlayGfx.lineStyle(2, 5818869, 0.55);
          this.overlayGfx.beginPath();
          this.overlayGfx.arc(pins.c.x, pins.c.y, rPx, Math.PI * 0.18, Math.PI * 0.82, false);
          this.overlayGfx.strokePath();
          this.overlayGfx.fillStyle(5818869, 0.8);
          this.overlayGfx.fillCircle(b1.x, b1.y, 7);
          this.overlayGfx.fillCircle(b2.x, b2.y, 7);
          const tip = allPinned ? { x: import_phaser.default.Math.Linear(pins.c.x, activeB.x, easeT), y: import_phaser.default.Math.Linear(pins.c.y, activeB.y, easeT) } : b1;
          this.placeGirder(this.girderRight, pins.c, tip, 10281727);
          this.placeGirder(this.girderBase, pins.a, activeB, 9416903);
          this.placePin(this.pinB, activeB, 1);
          this.showDimText(2, (pins.c.x + tip.x) * 0.5 + 24, (pins.c.y + tip.y) * 0.5, `${g.sideBC}m`, "#58c9f5");
          if (allPinned && this.hingeAnimT >= 0.95) {
            this.calloutText.setPosition(this.layout.jigCenterX, pins.a.y + 34).setText("2 VALID SNAP PINS \u2014 ACUTE OR OBTUSE!").setColor("#58c9f5").setVisible(true);
          }
        }
      }
      if (this.phase === "truck_test") {
        const startX = refPins.a.x - 140;
        const endX = refPins.b.x + 140;
        const tx = import_phaser.default.Math.Linear(startX, endX, this.truckT);
        const bounce = Math.sin(this.elapsed * 26) * 1.5;
        const flex = ch.verdict === "multiple" ? Math.sin(this.truckT * Math.PI) * 7 : 0;
        const truckScale = Math.max(0.24, Math.min(0.42, this.layout.pxPerMeter / 118));
        this.truckSprite.setVisible(true).setScale(truckScale).setPosition(tx, refPins.a.y - 26 * (truckScale / 0.34) + bounce + flex);
        this.loadBadgeText.setVisible(true).setPosition(tx, this.truckSprite.y - 34).setText(`${ch.truckTons}t LOAD TEST`).setColor(ch.verdict === "unique" ? "#43d18d" : "#58c9f5");
      }
    }
    drawBridgeAbutments(a, b) {
      const g = this.jigGfx;
      const deckY = a.y;
      const leftEdge = Math.max(24, a.x - 120);
      const rightEdge = Math.min(this.layout.w - 24, b.x + 120);
      g.lineStyle(1.5, 8172504, 0.35);
      g.lineBetween(leftEdge, deckY, rightEdge, deckY);
      g.fillStyle(2177103, 0.88);
      g.lineStyle(2, 9284031, 0.7);
      g.fillRoundedRect(leftEdge, deckY - 12, Math.max(28, a.x - leftEdge - 6), 24, 4);
      g.strokeRoundedRect(leftEdge, deckY - 12, Math.max(28, a.x - leftEdge - 6), 24, 4);
      g.fillRoundedRect(b.x + 6, deckY - 12, Math.max(28, rightEdge - b.x - 6), 24, 4);
      g.strokeRoundedRect(b.x + 6, deckY - 12, Math.max(28, rightEdge - b.x - 6), 24, 4);
      const tickY = deckY + 12;
      const spanPx = Math.max(10, b.x - a.x);
      const ticks = Math.max(4, Math.round(spanPx / this.layout.pxPerMeter));
      g.lineStyle(1, 10405344, 0.4);
      for (let i = 0; i <= ticks; i++) {
        const tx = a.x + spanPx * i / ticks;
        g.lineBetween(tx, tickY, tx, tickY + (i % 2 === 0 ? 7 : 4));
      }
    }
    drawTremorHoldLines(a, b, c) {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 24);
      this.overlayGfx.lineStyle(4, 4444557, 0.65 * pulse);
      this.overlayGfx.lineBetween(a.x, a.y, b.x, b.y);
      this.overlayGfx.lineBetween(a.x, a.y, c.x, c.y);
      this.overlayGfx.lineBetween(b.x, b.y, c.x, c.y);
    }
    placeGirder(img, p1, p2, tint) {
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const dist = Math.max(12, Math.hypot(dx, dy));
      const ang = Math.atan2(dy, dx);
      const thickness = Math.max(18, Math.min(30, this.layout.pxPerMeter * 0.48));
      const totalLen = dist / 0.84;
      img.setVisible(true);
      img.setPosition(p1.x, p1.y);
      img.setRotation(ang);
      img.setDisplaySize(totalLen, thickness);
      img.setOrigin(0.08, 0.5);
      if (tint !== void 0) {
        img.setTint(tint);
      } else {
        img.clearTint();
      }
    }
    placePin(img, p, scaleBoost) {
      const sz = Math.max(22, Math.min(34, this.layout.pxPerMeter * 0.58)) * scaleBoost;
      img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(sz, sz);
    }
    placeBracket(img, p) {
      const sz = Math.max(42, Math.min(64, this.layout.pxPerMeter * 1.15));
      img.setVisible(true).setPosition(p.x, p.y).setDisplaySize(sz, sz).setAlpha(0.92);
    }
    drawAngleArc(vertex, p1, p2, radius, color, alpha) {
      const a1 = Math.atan2(p1.y - vertex.y, p1.x - vertex.x);
      const a2 = Math.atan2(p2.y - vertex.y, p2.x - vertex.x);
      let diff = a2 - a1;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.overlayGfx.lineStyle(2.5, color, alpha);
      this.overlayGfx.beginPath();
      this.overlayGfx.arc(vertex.x, vertex.y, radius, a1, a1 + diff, diff < 0);
      this.overlayGfx.strokePath();
    }
    drawDashedLine(gfx, x1, y1, x2, y2, dash, gap) {
      const dist = Math.hypot(x2 - x1, y2 - y1);
      if (dist < 1) return;
      const ux = (x2 - x1) / dist;
      const uy = (y2 - y1) / dist;
      let d = 0;
      while (d < dist) {
        const next = Math.min(dist, d + dash);
        gfx.lineBetween(x1 + ux * d, y1 + uy * d, x1 + ux * next, y1 + uy * next);
        d += dash + gap;
      }
    }
    hideDimTexts() {
      for (const t of this.dimTexts) {
        t.setVisible(false);
      }
    }
    showDimText(slot, x, y, text, color) {
      const t = this.dimTexts[slot];
      if (!t) return;
      t.setPosition(x, y).setText(text).setColor(color).setVisible(true);
    }
    renderSparks() {
      this.sparkGfx.clear();
      for (const p of this.sparks) {
        const a = import_phaser.default.Math.Clamp(p.life / p.maxLife, 0, 1);
        this.sparkGfx.fillStyle(p.color, a);
        this.sparkGfx.fillCircle(p.x, p.y, p.size * a);
        this.sparkGfx.fillStyle(16777215, a * 0.7);
        this.sparkGfx.fillCircle(p.x, p.y, p.size * a * 0.45);
      }
    }
  };

  // src/main.ts
  var DEFAULT_SAVE = {
    schemaVersion: 1,
    highScore: 0,
    bestCombo: 1
  };
  async function bootstrap() {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const rawSave = await loadState("truss_workshop_records", DEFAULT_SAVE);
    const saved = {
      schemaVersion: 1,
      highScore: Number.isFinite(rawSave?.highScore) ? Number(rawSave.highScore) : 0,
      bestCombo: Number.isFinite(rawSave?.bestCombo) ? Math.max(1, Number(rawSave.bestCombo)) : 1
    };
    void workshopAudio.init();
    const scene = new WorkshopScene();
    scene.setInitialRecords(saved.highScore, saved.bestCombo);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: "#132438",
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
    game.canvas?.addEventListener("webglcontextlost", (ev) => {
      ev.preventDefault();
    });
    const elContract = document.getElementById("hud-contract");
    const elScore = document.getElementById("hud-score");
    const elCombo = document.getElementById("hud-combo");
    const elHearts = document.getElementById("hud-hearts");
    const elContractTitle = document.getElementById("hud-contract-title");
    const elCue = document.getElementById("hud-cue");
    const elTremor = document.getElementById("tremor-alert");
    const elVerdictDock = document.getElementById("verdict-dock");
    const elFeedback = document.getElementById("feedback-banner");
    const elFeedbackHeading = document.getElementById("feedback-heading");
    const elFeedbackMath = document.getElementById("feedback-math");
    const btnNext = document.getElementById("btn-next");
    const titleOverlay = document.getElementById("title-overlay");
    const btnStart = document.getElementById("btn-start");
    const elTitleBest = document.getElementById("title-best");
    const endOverlay = document.getElementById("end-overlay");
    const elEndKicker = document.getElementById("end-kicker");
    const elEndTitle = document.getElementById("end-title");
    const elEndSubtitle = document.getElementById("end-subtitle");
    const elEndScore = document.getElementById("end-score");
    const elEndCombo = document.getElementById("end-combo");
    const elEndBest = document.getElementById("end-best");
    const btnRestart = document.getElementById("btn-restart");
    const helpOverlay = document.getElementById("help-overlay");
    const btnHelp = document.getElementById("btn-help");
    const btnCloseHelp = document.getElementById("btn-close-help");
    const btnMute = document.getElementById("btn-mute");
    const isCoarsePointer = window.matchMedia?.("(pointer: coarse)")?.matches ?? false;
    elTitleBest.textContent = `BEST SCORE: ${saved.highScore}`;
    let latestState = scene.getStateSnapshot();
    const persistRecords = () => {
      const nextSave = {
        schemaVersion: 1,
        highScore: Math.max(saved.highScore, latestState.highScore),
        bestCombo: Math.max(saved.bestCombo, latestState.bestCombo)
      };
      saved.highScore = nextSave.highScore;
      saved.bestCombo = nextSave.bestCombo;
      void saveState("truss_workshop_records", nextSave);
    };
    registerAutoSave(
      () => ({
        truss_workshop_records: {
          schemaVersion: 1,
          highScore: Math.max(saved.highScore, latestState.highScore),
          bestCombo: Math.max(saved.bestCombo, latestState.bestCombo)
        }
      }),
      { intervalMs: 12e3 }
    );
    const syncHud = (st) => {
      latestState = st;
      elContract.textContent = `${Math.min(st.contractIndex + 1, st.totalContracts)} / ${st.totalContracts}`;
      elScore.textContent = String(st.score);
      const mult = st.combo >= 1 ? `x${st.combo}` : "x1";
      elCombo.textContent = mult;
      elCombo.classList.toggle("hot", st.combo >= 3);
      const pips = elHearts.querySelectorAll(".heart-pip");
      pips.forEach((pip, idx) => {
        pip.classList.toggle("lost", idx >= st.lives);
      });
      const ch = SHIFT_CHALLENGES[st.contractIndex % SHIFT_CHALLENGES.length];
      elContractTitle.textContent = `${ch.spanCode} \xB7 ${ch.modeLabel}`;
      if (st.phase === "pinning") {
        const rem = 3 - st.pinnedCount;
        elCue.textContent = isCoarsePointer ? `Tap or drag ${rem} more part${rem === 1 ? "" : "s"} onto the brass pins` : `Click or drag ${rem} more part${rem === 1 ? "" : "s"} onto the brass pins (keys 1-3)`;
      } else if (st.phase === "animating_hinge") {
        elCue.textContent = "Testing live geometric hinge mechanism...";
      } else if (st.phase === "verdict") {
        elCue.textContent = "Stamp your verdict: Unique, Many Triangles, or No Triangle?";
      } else if (st.phase === "truck_test") {
        elCue.textContent = `Load-testing truss with ${ch.truckTons}-ton flatbed rig...`;
      } else {
        elCue.textContent = "Review blueprint math and advance to next span";
      }
      elVerdictDock.classList.toggle("hidden", st.screen !== "playing" || st.phase !== "verdict");
      if (st.phase !== "feedback") {
        elFeedback.classList.add("hidden");
      }
      titleOverlay.classList.toggle("hidden", st.screen !== "title");
      endOverlay.classList.toggle("hidden", st.screen !== "gameover" && st.screen !== "victory");
      const hudLayer = document.getElementById("hud-layer");
      if (hudLayer) {
        hudLayer.style.visibility = st.screen === "title" ? "hidden" : "visible";
      }
      if (window.game) {
        window.game.state = st;
      }
    };
    scene.bus.on("ready", () => {
      btnStart.disabled = false;
      btnStart.textContent = "START WORKSHOP";
      syncHud(scene.getStateSnapshot());
    });
    scene.bus.on("stateChanged", (st) => {
      syncHud(st);
    });
    scene.bus.on("tremor", (active) => {
      elTremor.classList.toggle("visible", active);
    });
    scene.bus.on("feedback", (fb) => {
      elFeedback.classList.remove("hidden", "ok", "bad");
      elFeedback.classList.add(fb.correct ? "ok" : "bad");
      elFeedbackHeading.textContent = fb.heading;
      elFeedbackMath.textContent = fb.math;
      btnNext.textContent = fb.gameOver ? "VIEW REPORT \u2192" : fb.isLastContract ? "FINISH SHIFT \u2192" : "NEXT SPAN \u2192";
      persistRecords();
    });
    scene.bus.on("shiftEnded", (res) => {
      elEndKicker.textContent = res.victory ? "MASTER BRIDGE APPRENTICE" : "WORKSHOP INTEGRITY DEPLETED";
      elEndTitle.textContent = res.victory ? "SHIFT COMPLETE!" : "SHIFT ENDED";
      elEndSubtitle.textContent = res.victory ? "All 10 bridge trusses tested under Triangle Inequality & Congruence rules!" : "Review a + b > c and Unique vs. Multiple triangle rules, then try another shift.";
      elEndScore.textContent = String(res.score);
      elEndCombo.textContent = `x${res.bestCombo}`;
      elEndBest.textContent = String(res.highScore);
      elTitleBest.textContent = `BEST SCORE: ${res.highScore}`;
      persistRecords();
    });
    btnStart.addEventListener("click", () => {
      if (btnStart.disabled) return;
      scene.startNewShift();
    });
    btnRestart.addEventListener("click", () => {
      scene.startNewShift();
    });
    btnNext.addEventListener("click", () => {
      scene.nextContract();
    });
    document.querySelectorAll(".verdict-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const verdict = btn.dataset.verdict;
        if (verdict) {
          scene.submitVerdict(verdict);
        }
      });
    });
    btnHelp.addEventListener("click", () => {
      workshopAudio.playSfx("ui_click");
      helpOverlay.classList.remove("hidden");
    });
    btnCloseHelp.addEventListener("click", () => {
      workshopAudio.playSfx("ui_click");
      helpOverlay.classList.add("hidden");
    });
    const syncMuteLabel = () => {
      btnMute.textContent = workshopAudio.isMuted() ? "SFX OFF" : "SFX ON";
    };
    syncMuteLabel();
    btnMute.addEventListener("click", () => {
      workshopAudio.toggleMute();
      syncMuteLabel();
    });
    window.addEventListener("keydown", (e) => {
      if (!helpOverlay.classList.contains("hidden")) {
        if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
          helpOverlay.classList.add("hidden");
        }
        return;
      }
      if (latestState.screen === "title" && (e.key === "Enter" || e.key === " ")) {
        if (!btnStart.disabled) scene.startNewShift();
        return;
      }
      if ((latestState.screen === "gameover" || latestState.screen === "victory") && (e.key === "Enter" || e.key === " ")) {
        scene.startNewShift();
        return;
      }
      if (latestState.screen !== "playing") return;
      if (latestState.phase === "pinning") {
        if (e.key === "1") scene.pinPart(0);
        else if (e.key === "2") scene.pinPart(1);
        else if (e.key === "3") scene.pinPart(2);
        else if (e.key === " ") scene.pinNextPart();
      } else if (latestState.phase === "verdict") {
        if (e.key === "1" || e.key.toLowerCase() === "q") scene.submitVerdict("unique");
        else if (e.key === "2" || e.key.toLowerCase() === "w") scene.submitVerdict("multiple");
        else if (e.key === "3" || e.key.toLowerCase() === "e") scene.submitVerdict("impossible");
      } else if (latestState.phase === "feedback" && (e.key === "Enter" || e.key === " ")) {
        scene.nextContract();
      }
    });
    window.game = {
      state: scene.getStateSnapshot(),
      sim(seconds) {
        scene.stepSimulation(seconds);
      },
      pause() {
        game.scene.pause("WorkshopScene");
      },
      resume() {
        game.scene.resume("WorkshopScene");
      },
      startGame() {
        scene.startNewShift();
      },
      pinNextPart() {
        return scene.pinNextPart();
      },
      submitVerdict(verdict) {
        scene.submitVerdict(verdict);
      },
      nextContract() {
        scene.nextContract();
      }
    };
  }
  void bootstrap();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWFFbE4xUi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtLnRzIiwgIi4uL3NyYy9zY2VuZXMvV29ya3Nob3BTY2VuZS50cyIsICIuLi8uLi9ob21lL3NhbmRib3gvbm9kZV9tb2R1bGVzL2V2ZW50ZW1pdHRlcjMvaW5kZXgubWpzIiwgIi4uL3NyYy9kYXRhL2NoYWxsZW5nZXMudHMiLCAiLi4vc3JjL3N5c3RlbXMvZ2VvbWV0cnkudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvc3lzdGVtcy9hdWRpby50cyJdLAogICJzb3VyY2VzQ29udGVudCI6IFsibW9kdWxlLmV4cG9ydHMgPSBnbG9iYWxUaGlzLlBoYXNlcjtcbiIsICIndXNlIHN0cmljdCc7XG5cbnZhciBoYXMgPSBPYmplY3QucHJvdG90eXBlLmhhc093blByb3BlcnR5XG4gICwgcHJlZml4ID0gJ34nO1xuXG4vKipcbiAqIENvbnN0cnVjdG9yIHRvIGNyZWF0ZSBhIHN0b3JhZ2UgZm9yIG91ciBgRUVgIG9iamVjdHMuXG4gKiBBbiBgRXZlbnRzYCBpbnN0YW5jZSBpcyBhIHBsYWluIG9iamVjdCB3aG9zZSBwcm9wZXJ0aWVzIGFyZSBldmVudCBuYW1lcy5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEV2ZW50cygpIHt9XG5cbi8vXG4vLyBXZSB0cnkgdG8gbm90IGluaGVyaXQgZnJvbSBgT2JqZWN0LnByb3RvdHlwZWAuIEluIHNvbWUgZW5naW5lcyBjcmVhdGluZyBhblxuLy8gaW5zdGFuY2UgaW4gdGhpcyB3YXkgaXMgZmFzdGVyIHRoYW4gY2FsbGluZyBgT2JqZWN0LmNyZWF0ZShudWxsKWAgZGlyZWN0bHkuXG4vLyBJZiBgT2JqZWN0LmNyZWF0ZShudWxsKWAgaXMgbm90IHN1cHBvcnRlZCB3ZSBwcmVmaXggdGhlIGV2ZW50IG5hbWVzIHdpdGggYVxuLy8gY2hhcmFjdGVyIHRvIG1ha2Ugc3VyZSB0aGF0IHRoZSBidWlsdC1pbiBvYmplY3QgcHJvcGVydGllcyBhcmUgbm90XG4vLyBvdmVycmlkZGVuIG9yIHVzZWQgYXMgYW4gYXR0YWNrIHZlY3Rvci5cbi8vXG5pZiAoT2JqZWN0LmNyZWF0ZSkge1xuICBFdmVudHMucHJvdG90eXBlID0gT2JqZWN0LmNyZWF0ZShudWxsKTtcblxuICAvL1xuICAvLyBUaGlzIGhhY2sgaXMgbmVlZGVkIGJlY2F1c2UgdGhlIGBfX3Byb3RvX19gIHByb3BlcnR5IGlzIHN0aWxsIGluaGVyaXRlZCBpblxuICAvLyBzb21lIG9sZCBicm93c2VycyBsaWtlIEFuZHJvaWQgNCwgaVBob25lIDUuMSwgT3BlcmEgMTEgYW5kIFNhZmFyaSA1LlxuICAvL1xuICBpZiAoIW5ldyBFdmVudHMoKS5fX3Byb3RvX18pIHByZWZpeCA9IGZhbHNlO1xufVxuXG4vKipcbiAqIFJlcHJlc2VudGF0aW9uIG9mIGEgc2luZ2xlIGV2ZW50IGxpc3RlbmVyLlxuICpcbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IFtvbmNlPWZhbHNlXSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFRShmbiwgY29udGV4dCwgb25jZSkge1xuICB0aGlzLmZuID0gZm47XG4gIHRoaXMuY29udGV4dCA9IGNvbnRleHQ7XG4gIHRoaXMub25jZSA9IG9uY2UgfHwgZmFsc2U7XG59XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9XG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBhZGRMaXN0ZW5lcihlbWl0dGVyLCBldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgaWYgKHR5cGVvZiBmbiAhPT0gJ2Z1bmN0aW9uJykge1xuICAgIHRocm93IG5ldyBUeXBlRXJyb3IoJ1RoZSBsaXN0ZW5lciBtdXN0IGJlIGEgZnVuY3Rpb24nKTtcbiAgfVxuXG4gIHZhciBsaXN0ZW5lciA9IG5ldyBFRShmbiwgY29udGV4dCB8fCBlbWl0dGVyLCBvbmNlKVxuICAgICwgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdKSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IGxpc3RlbmVyLCBlbWl0dGVyLl9ldmVudHNDb3VudCsrO1xuICBlbHNlIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0uZm4pIGVtaXR0ZXIuX2V2ZW50c1tldnRdLnB1c2gobGlzdGVuZXIpO1xuICBlbHNlIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gW2VtaXR0ZXIuX2V2ZW50c1tldnRdLCBsaXN0ZW5lcl07XG5cbiAgcmV0dXJuIGVtaXR0ZXI7XG59XG5cbi8qKlxuICogQ2xlYXIgZXZlbnQgYnkgbmFtZS5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2dCBUaGUgRXZlbnQgbmFtZS5cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGNsZWFyRXZlbnQoZW1pdHRlciwgZXZ0KSB7XG4gIGlmICgtLWVtaXR0ZXIuX2V2ZW50c0NvdW50ID09PSAwKSBlbWl0dGVyLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIGVsc2UgZGVsZXRlIGVtaXR0ZXIuX2V2ZW50c1tldnRdO1xufVxuXG4vKipcbiAqIE1pbmltYWwgYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlIHRoYXQgaXMgbW9sZGVkIGFnYWluc3QgdGhlIE5vZGUuanNcbiAqIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZS5cbiAqXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwdWJsaWNcbiAqL1xuZnVuY3Rpb24gRXZlbnRFbWl0dGVyKCkge1xuICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbn1cblxuLyoqXG4gKiBSZXR1cm4gYW4gYXJyYXkgbGlzdGluZyB0aGUgZXZlbnRzIGZvciB3aGljaCB0aGUgZW1pdHRlciBoYXMgcmVnaXN0ZXJlZFxuICogbGlzdGVuZXJzLlxuICpcbiAqIEByZXR1cm5zIHtBcnJheX1cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5ldmVudE5hbWVzID0gZnVuY3Rpb24gZXZlbnROYW1lcygpIHtcbiAgdmFyIG5hbWVzID0gW11cbiAgICAsIGV2ZW50c1xuICAgICwgbmFtZTtcblxuICBpZiAodGhpcy5fZXZlbnRzQ291bnQgPT09IDApIHJldHVybiBuYW1lcztcblxuICBmb3IgKG5hbWUgaW4gKGV2ZW50cyA9IHRoaXMuX2V2ZW50cykpIHtcbiAgICBpZiAoaGFzLmNhbGwoZXZlbnRzLCBuYW1lKSkgbmFtZXMucHVzaChwcmVmaXggPyBuYW1lLnNsaWNlKDEpIDogbmFtZSk7XG4gIH1cblxuICBpZiAoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scykge1xuICAgIHJldHVybiBuYW1lcy5jb25jYXQoT2JqZWN0LmdldE93blByb3BlcnR5U3ltYm9scyhldmVudHMpKTtcbiAgfVxuXG4gIHJldHVybiBuYW1lcztcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7QXJyYXl9IFRoZSByZWdpc3RlcmVkIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lcnMgPSBmdW5jdGlvbiBsaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGhhbmRsZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFoYW5kbGVycykgcmV0dXJuIFtdO1xuICBpZiAoaGFuZGxlcnMuZm4pIHJldHVybiBbaGFuZGxlcnMuZm5dO1xuXG4gIGZvciAodmFyIGkgPSAwLCBsID0gaGFuZGxlcnMubGVuZ3RoLCBlZSA9IG5ldyBBcnJheShsKTsgaSA8IGw7IGkrKykge1xuICAgIGVlW2ldID0gaGFuZGxlcnNbaV0uZm47XG4gIH1cblxuICByZXR1cm4gZWU7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbnVtYmVyIG9mIGxpc3RlbmVycyBsaXN0ZW5pbmcgdG8gYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7TnVtYmVyfSBUaGUgbnVtYmVyIG9mIGxpc3RlbmVycy5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5saXN0ZW5lckNvdW50ID0gZnVuY3Rpb24gbGlzdGVuZXJDb3VudChldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKCFsaXN0ZW5lcnMpIHJldHVybiAwO1xuICBpZiAobGlzdGVuZXJzLmZuKSByZXR1cm4gMTtcbiAgcmV0dXJuIGxpc3RlbmVycy5sZW5ndGg7XG59O1xuXG4vKipcbiAqIENhbGxzIGVhY2ggb2YgdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtCb29sZWFufSBgdHJ1ZWAgaWYgdGhlIGV2ZW50IGhhZCBsaXN0ZW5lcnMsIGVsc2UgYGZhbHNlYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5lbWl0ID0gZnVuY3Rpb24gZW1pdChldmVudCwgYTEsIGEyLCBhMywgYTQsIGE1KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiBmYWxzZTtcblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF1cbiAgICAsIGxlbiA9IGFyZ3VtZW50cy5sZW5ndGhcbiAgICAsIGFyZ3NcbiAgICAsIGk7XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChsaXN0ZW5lcnMub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgc3dpdGNoIChsZW4pIHtcbiAgICAgIGNhc2UgMTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgMjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSksIHRydWU7XG4gICAgICBjYXNlIDM6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNDogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzKSwgdHJ1ZTtcbiAgICAgIGNhc2UgNTogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCksIHRydWU7XG4gICAgICBjYXNlIDY6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQsIGE1KSwgdHJ1ZTtcbiAgICB9XG5cbiAgICBmb3IgKGkgPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGkgPCBsZW47IGkrKykge1xuICAgICAgYXJnc1tpIC0gMV0gPSBhcmd1bWVudHNbaV07XG4gICAgfVxuXG4gICAgbGlzdGVuZXJzLmZuLmFwcGx5KGxpc3RlbmVycy5jb250ZXh0LCBhcmdzKTtcbiAgfSBlbHNlIHtcbiAgICB2YXIgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aFxuICAgICAgLCBqO1xuXG4gICAgZm9yIChpID0gMDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAobGlzdGVuZXJzW2ldLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVyc1tpXS5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgICAgc3dpdGNoIChsZW4pIHtcbiAgICAgICAgY2FzZSAxOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCk7IGJyZWFrO1xuICAgICAgICBjYXNlIDI6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSk7IGJyZWFrO1xuICAgICAgICBjYXNlIDM6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIpOyBicmVhaztcbiAgICAgICAgY2FzZSA0OiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyLCBhMyk7IGJyZWFrO1xuICAgICAgICBkZWZhdWx0OlxuICAgICAgICAgIGlmICghYXJncykgZm9yIChqID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBqIDwgbGVuOyBqKyspIHtcbiAgICAgICAgICAgIGFyZ3NbaiAtIDFdID0gYXJndW1lbnRzW2pdO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGxpc3RlbmVyc1tpXS5mbi5hcHBseShsaXN0ZW5lcnNbaV0uY29udGV4dCwgYXJncyk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcmV0dXJuIHRydWU7XG59O1xuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uID0gZnVuY3Rpb24gb24oZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIGZhbHNlKTtcbn07XG5cbi8qKlxuICogQWRkIGEgb25lLXRpbWUgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub25jZSA9IGZ1bmN0aW9uIG9uY2UoZXZlbnQsIGZuLCBjb250ZXh0KSB7XG4gIHJldHVybiBhZGRMaXN0ZW5lcih0aGlzLCBldmVudCwgZm4sIGNvbnRleHQsIHRydWUpO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgdGhlIGxpc3RlbmVycyBvZiBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBtYXRjaCB0aGlzIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IE9ubHkgcmVtb3ZlIHRoZSBsaXN0ZW5lcnMgdGhhdCBoYXZlIHRoaXMgY29udGV4dC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBPbmx5IHJlbW92ZSBvbmUtdGltZSBsaXN0ZW5lcnMuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXIgPSBmdW5jdGlvbiByZW1vdmVMaXN0ZW5lcihldmVudCwgZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIHRoaXM7XG4gIGlmICghZm4pIHtcbiAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgcmV0dXJuIHRoaXM7XG4gIH1cblxuICB2YXIgbGlzdGVuZXJzID0gdGhpcy5fZXZlbnRzW2V2dF07XG5cbiAgaWYgKGxpc3RlbmVycy5mbikge1xuICAgIGlmIChcbiAgICAgIGxpc3RlbmVycy5mbiA9PT0gZm4gJiZcbiAgICAgICghb25jZSB8fCBsaXN0ZW5lcnMub25jZSkgJiZcbiAgICAgICghY29udGV4dCB8fCBsaXN0ZW5lcnMuY29udGV4dCA9PT0gY29udGV4dClcbiAgICApIHtcbiAgICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICB9XG4gIH0gZWxzZSB7XG4gICAgZm9yICh2YXIgaSA9IDAsIGV2ZW50cyA9IFtdLCBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChcbiAgICAgICAgbGlzdGVuZXJzW2ldLmZuICE9PSBmbiB8fFxuICAgICAgICAob25jZSAmJiAhbGlzdGVuZXJzW2ldLm9uY2UpIHx8XG4gICAgICAgIChjb250ZXh0ICYmIGxpc3RlbmVyc1tpXS5jb250ZXh0ICE9PSBjb250ZXh0KVxuICAgICAgKSB7XG4gICAgICAgIGV2ZW50cy5wdXNoKGxpc3RlbmVyc1tpXSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy9cbiAgICAvLyBSZXNldCB0aGUgYXJyYXksIG9yIHJlbW92ZSBpdCBjb21wbGV0ZWx5IGlmIHdlIGhhdmUgbm8gbW9yZSBsaXN0ZW5lcnMuXG4gICAgLy9cbiAgICBpZiAoZXZlbnRzLmxlbmd0aCkgdGhpcy5fZXZlbnRzW2V2dF0gPSBldmVudHMubGVuZ3RoID09PSAxID8gZXZlbnRzWzBdIDogZXZlbnRzO1xuICAgIGVsc2UgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vKipcbiAqIFJlbW92ZSBhbGwgbGlzdGVuZXJzLCBvciB0aG9zZSBvZiB0aGUgc3BlY2lmaWVkIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBbZXZlbnRdIFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUFsbExpc3RlbmVycyA9IGZ1bmN0aW9uIHJlbW92ZUFsbExpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0O1xuXG4gIGlmIChldmVudCkge1xuICAgIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG4gICAgaWYgKHRoaXMuX2V2ZW50c1tldnRdKSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH0gZWxzZSB7XG4gICAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICAgIHRoaXMuX2V2ZW50c0NvdW50ID0gMDtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLy9cbi8vIEFsaWFzIG1ldGhvZHMgbmFtZXMgYmVjYXVzZSBwZW9wbGUgcm9sbCBsaWtlIHRoYXQuXG4vL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vZmYgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyO1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5hZGRMaXN0ZW5lciA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUub247XG5cbi8vXG4vLyBFeHBvc2UgdGhlIHByZWZpeC5cbi8vXG5FdmVudEVtaXR0ZXIucHJlZml4ZWQgPSBwcmVmaXg7XG5cbi8vXG4vLyBBbGxvdyBgRXZlbnRFbWl0dGVyYCB0byBiZSBpbXBvcnRlZCBhcyBtb2R1bGUgbmFtZXNwYWNlLlxuLy9cbkV2ZW50RW1pdHRlci5FdmVudEVtaXR0ZXIgPSBFdmVudEVtaXR0ZXI7XG5cbi8vXG4vLyBFeHBvc2UgdGhlIG1vZHVsZS5cbi8vXG5pZiAoJ3VuZGVmaW5lZCcgIT09IHR5cGVvZiBtb2R1bGUpIHtcbiAgbW9kdWxlLmV4cG9ydHMgPSBFdmVudEVtaXR0ZXI7XG59XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUsIHJlZ2lzdGVyQXV0b1NhdmUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcbmltcG9ydCB7IFdvcmtzaG9wU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9Xb3Jrc2hvcFNjZW5lJztcbmltcG9ydCB7IHdvcmtzaG9wQXVkaW8gfSBmcm9tICcuL3N5c3RlbXMvYXVkaW8nO1xuaW1wb3J0IHsgU0hJRlRfQ0hBTExFTkdFUyB9IGZyb20gJy4vZGF0YS9jaGFsbGVuZ2VzJztcbmltcG9ydCB7IEdhbWVTdGF0ZVNuYXBzaG90LCBTYXZlRGF0YSwgVHJ1c3NWZXJkaWN0IH0gZnJvbSAnLi90eXBlcyc7XG5cbmNvbnN0IERFRkFVTFRfU0FWRTogU2F2ZURhdGEgPSB7XG4gIHNjaGVtYVZlcnNpb246IDEsXG4gIGhpZ2hTY29yZTogMCxcbiAgYmVzdENvbWJvOiAxLFxufTtcblxuYXN5bmMgZnVuY3Rpb24gYm9vdHN0cmFwKCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBPRkwgQGZvbnQtZmFjZSBmb250cyBzbyBjYW52YXMgdGV4dCByZW5kZXJzIGNyaXNwbHlcbiAgaWYgKGRvY3VtZW50LmZvbnRzICYmIGRvY3VtZW50LmZvbnRzLnJlYWR5KSB7XG4gICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gIH1cblxuICAvLyBIeWRyYXRlIHBlcnNpc3RlbnQgcmVjb3JkcyBkZWZlbnNpdmVseVxuICBjb25zdCByYXdTYXZlID0gYXdhaXQgbG9hZFN0YXRlPFBhcnRpYWw8U2F2ZURhdGE+PigndHJ1c3Nfd29ya3Nob3BfcmVjb3JkcycsIERFRkFVTFRfU0FWRSk7XG4gIGNvbnN0IHNhdmVkOiBTYXZlRGF0YSA9IHtcbiAgICBzY2hlbWFWZXJzaW9uOiAxLFxuICAgIGhpZ2hTY29yZTogTnVtYmVyLmlzRmluaXRlKHJhd1NhdmU/LmhpZ2hTY29yZSkgPyBOdW1iZXIocmF3U2F2ZS5oaWdoU2NvcmUpIDogMCxcbiAgICBiZXN0Q29tYm86IE51bWJlci5pc0Zpbml0ZShyYXdTYXZlPy5iZXN0Q29tYm8pID8gTWF0aC5tYXgoMSwgTnVtYmVyKHJhd1NhdmUuYmVzdENvbWJvKSkgOiAxLFxuICB9O1xuXG4gIC8vIFN0YXJ0IGxvYWRpbmcgYXVkaW8gYXNzZXRzIGluIHBhcmFsbGVsXG4gIHZvaWQgd29ya3Nob3BBdWRpby5pbml0KCk7XG5cbiAgY29uc3Qgc2NlbmUgPSBuZXcgV29ya3Nob3BTY2VuZSgpO1xuICBzY2VuZS5zZXRJbml0aWFsUmVjb3JkcyhzYXZlZC5oaWdoU2NvcmUsIHNhdmVkLmJlc3RDb21ibyk7XG5cbiAgY29uc3QgZ2FtZSA9IG5ldyBQaGFzZXIuR2FtZSh7XG4gICAgdHlwZTogUGhhc2VyLkFVVE8sXG4gICAgcGFyZW50OiAnZ2FtZS1jb250YWluZXInLFxuICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMTMyNDM4JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIGF1dG9DZW50ZXI6IFBoYXNlci5TY2FsZS5OT19DRU5URVIsXG4gICAgfSxcbiAgICByZW5kZXI6IHtcbiAgICAgIGFudGlhbGlhczogdHJ1ZSxcbiAgICAgIG1pcG1hcEZpbHRlcjogJ0xJTkVBUl9NSVBNQVBfTElORUFSJyxcbiAgICB9LFxuICAgIHNjZW5lOiBbc2NlbmVdLFxuICB9KTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5jYW52YXM/LmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXYpID0+IHtcbiAgICBldi5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBET00gUmVmZXJlbmNlc1xuICBjb25zdCBlbENvbnRyYWN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1jb250cmFjdCcpITtcbiAgY29uc3QgZWxTY29yZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc2NvcmUnKSE7XG4gIGNvbnN0IGVsQ29tYm8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbWJvJykhO1xuICBjb25zdCBlbEhlYXJ0cyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaGVhcnRzJykhO1xuICBjb25zdCBlbENvbnRyYWN0VGl0bGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWNvbnRyYWN0LXRpdGxlJykhO1xuICBjb25zdCBlbEN1ZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtY3VlJykhO1xuICBjb25zdCBlbFRyZW1vciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0cmVtb3ItYWxlcnQnKSE7XG4gIGNvbnN0IGVsVmVyZGljdERvY2sgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndmVyZGljdC1kb2NrJykhO1xuICBjb25zdCBlbEZlZWRiYWNrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWJhbm5lcicpITtcbiAgY29uc3QgZWxGZWVkYmFja0hlYWRpbmcgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2staGVhZGluZycpITtcbiAgY29uc3QgZWxGZWVkYmFja01hdGggPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stbWF0aCcpITtcbiAgY29uc3QgYnRuTmV4dCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tbmV4dCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIGNvbnN0IHRpdGxlT3ZlcmxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCd0aXRsZS1vdmVybGF5JykhO1xuICBjb25zdCBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgY29uc3QgZWxUaXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcblxuICBjb25zdCBlbmRPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1vdmVybGF5JykhO1xuICBjb25zdCBlbEVuZEtpY2tlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQta2lja2VyJykhO1xuICBjb25zdCBlbEVuZFRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC10aXRsZScpITtcbiAgY29uc3QgZWxFbmRTdWJ0aXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlbmQtc3VidGl0bGUnKSE7XG4gIGNvbnN0IGVsRW5kU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZW5kLXNjb3JlJykhO1xuICBjb25zdCBlbEVuZENvbWJvID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1jb21ibycpITtcbiAgY29uc3QgZWxFbmRCZXN0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VuZC1iZXN0JykhO1xuICBjb25zdCBidG5SZXN0YXJ0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1yZXN0YXJ0JykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3QgaGVscE92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaGVscC1vdmVybGF5JykhO1xuICBjb25zdCBidG5IZWxwID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1oZWxwJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIGNvbnN0IGJ0bkNsb3NlSGVscCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xvc2UtaGVscCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBjb25zdCBidG5NdXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi1tdXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgY29uc3QgaXNDb2Fyc2VQb2ludGVyID0gd2luZG93Lm1hdGNoTWVkaWE/LignKHBvaW50ZXI6IGNvYXJzZSknKT8ubWF0Y2hlcyA/PyBmYWxzZTtcblxuICBlbFRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke3NhdmVkLmhpZ2hTY29yZX1gO1xuXG4gIGxldCBsYXRlc3RTdGF0ZTogR2FtZVN0YXRlU25hcHNob3QgPSBzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG5cbiAgY29uc3QgcGVyc2lzdFJlY29yZHMgPSAoKSA9PiB7XG4gICAgY29uc3QgbmV4dFNhdmU6IFNhdmVEYXRhID0ge1xuICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgIGhpZ2hTY29yZTogTWF0aC5tYXgoc2F2ZWQuaGlnaFNjb3JlLCBsYXRlc3RTdGF0ZS5oaWdoU2NvcmUpLFxuICAgICAgYmVzdENvbWJvOiBNYXRoLm1heChzYXZlZC5iZXN0Q29tYm8sIGxhdGVzdFN0YXRlLmJlc3RDb21ibyksXG4gICAgfTtcbiAgICBzYXZlZC5oaWdoU2NvcmUgPSBuZXh0U2F2ZS5oaWdoU2NvcmU7XG4gICAgc2F2ZWQuYmVzdENvbWJvID0gbmV4dFNhdmUuYmVzdENvbWJvO1xuICAgIHZvaWQgc2F2ZVN0YXRlKCd0cnVzc193b3Jrc2hvcF9yZWNvcmRzJywgbmV4dFNhdmUpO1xuICB9O1xuXG4gIHJlZ2lzdGVyQXV0b1NhdmUoXG4gICAgKCkgPT4gKHtcbiAgICAgIHRydXNzX3dvcmtzaG9wX3JlY29yZHM6IHtcbiAgICAgICAgc2NoZW1hVmVyc2lvbjogMSxcbiAgICAgICAgaGlnaFNjb3JlOiBNYXRoLm1heChzYXZlZC5oaWdoU2NvcmUsIGxhdGVzdFN0YXRlLmhpZ2hTY29yZSksXG4gICAgICAgIGJlc3RDb21ibzogTWF0aC5tYXgoc2F2ZWQuYmVzdENvbWJvLCBsYXRlc3RTdGF0ZS5iZXN0Q29tYm8pLFxuICAgICAgfSxcbiAgICB9KSxcbiAgICB7IGludGVydmFsTXM6IDEyMDAwIH0sXG4gICk7XG5cbiAgY29uc3Qgc3luY0h1ZCA9IChzdDogR2FtZVN0YXRlU25hcHNob3QpID0+IHtcbiAgICBsYXRlc3RTdGF0ZSA9IHN0O1xuICAgIGVsQ29udHJhY3QudGV4dENvbnRlbnQgPSBgJHtNYXRoLm1pbihzdC5jb250cmFjdEluZGV4ICsgMSwgc3QudG90YWxDb250cmFjdHMpfSAvICR7c3QudG90YWxDb250cmFjdHN9YDtcbiAgICBlbFNjb3JlLnRleHRDb250ZW50ID0gU3RyaW5nKHN0LnNjb3JlKTtcblxuICAgIGNvbnN0IG11bHQgPSBzdC5jb21ibyA+PSAxID8gYHgke3N0LmNvbWJvfWAgOiAneDEnO1xuICAgIGVsQ29tYm8udGV4dENvbnRlbnQgPSBtdWx0O1xuICAgIGVsQ29tYm8uY2xhc3NMaXN0LnRvZ2dsZSgnaG90Jywgc3QuY29tYm8gPj0gMyk7XG5cbiAgICBjb25zdCBwaXBzID0gZWxIZWFydHMucXVlcnlTZWxlY3RvckFsbCgnLmhlYXJ0LXBpcCcpO1xuICAgIHBpcHMuZm9yRWFjaCgocGlwLCBpZHgpID0+IHtcbiAgICAgIHBpcC5jbGFzc0xpc3QudG9nZ2xlKCdsb3N0JywgaWR4ID49IHN0LmxpdmVzKTtcbiAgICB9KTtcblxuICAgIGNvbnN0IGNoID0gU0hJRlRfQ0hBTExFTkdFU1tzdC5jb250cmFjdEluZGV4ICUgU0hJRlRfQ0hBTExFTkdFUy5sZW5ndGhdO1xuICAgIGVsQ29udHJhY3RUaXRsZS50ZXh0Q29udGVudCA9IGAke2NoLnNwYW5Db2RlfSBcdTAwQjcgJHtjaC5tb2RlTGFiZWx9YDtcblxuICAgIGlmIChzdC5waGFzZSA9PT0gJ3Bpbm5pbmcnKSB7XG4gICAgICBjb25zdCByZW0gPSAzIC0gc3QucGlubmVkQ291bnQ7XG4gICAgICBlbEN1ZS50ZXh0Q29udGVudCA9IGlzQ29hcnNlUG9pbnRlclxuICAgICAgICA/IGBUYXAgb3IgZHJhZyAke3JlbX0gbW9yZSBwYXJ0JHtyZW0gPT09IDEgPyAnJyA6ICdzJ30gb250byB0aGUgYnJhc3MgcGluc2BcbiAgICAgICAgOiBgQ2xpY2sgb3IgZHJhZyAke3JlbX0gbW9yZSBwYXJ0JHtyZW0gPT09IDEgPyAnJyA6ICdzJ30gb250byB0aGUgYnJhc3MgcGlucyAoa2V5cyAxLTMpYDtcbiAgICB9IGVsc2UgaWYgKHN0LnBoYXNlID09PSAnYW5pbWF0aW5nX2hpbmdlJykge1xuICAgICAgZWxDdWUudGV4dENvbnRlbnQgPSAnVGVzdGluZyBsaXZlIGdlb21ldHJpYyBoaW5nZSBtZWNoYW5pc20uLi4nO1xuICAgIH0gZWxzZSBpZiAoc3QucGhhc2UgPT09ICd2ZXJkaWN0Jykge1xuICAgICAgZWxDdWUudGV4dENvbnRlbnQgPSAnU3RhbXAgeW91ciB2ZXJkaWN0OiBVbmlxdWUsIE1hbnkgVHJpYW5nbGVzLCBvciBObyBUcmlhbmdsZT8nO1xuICAgIH0gZWxzZSBpZiAoc3QucGhhc2UgPT09ICd0cnVja190ZXN0Jykge1xuICAgICAgZWxDdWUudGV4dENvbnRlbnQgPSBgTG9hZC10ZXN0aW5nIHRydXNzIHdpdGggJHtjaC50cnVja1RvbnN9LXRvbiBmbGF0YmVkIHJpZy4uLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIGVsQ3VlLnRleHRDb250ZW50ID0gJ1JldmlldyBibHVlcHJpbnQgbWF0aCBhbmQgYWR2YW5jZSB0byBuZXh0IHNwYW4nO1xuICAgIH1cblxuICAgIGVsVmVyZGljdERvY2suY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3Quc2NyZWVuICE9PSAncGxheWluZycgfHwgc3QucGhhc2UgIT09ICd2ZXJkaWN0Jyk7XG4gICAgaWYgKHN0LnBoYXNlICE9PSAnZmVlZGJhY2snKSB7XG4gICAgICBlbEZlZWRiYWNrLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIHRpdGxlT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzdC5zY3JlZW4gIT09ICd0aXRsZScpO1xuICAgIGVuZE92ZXJsYXkuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgc3Quc2NyZWVuICE9PSAnZ2FtZW92ZXInICYmIHN0LnNjcmVlbiAhPT0gJ3ZpY3RvcnknKTtcbiAgICBjb25zdCBodWRMYXllciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGF5ZXInKTtcbiAgICBpZiAoaHVkTGF5ZXIpIHtcbiAgICAgIGh1ZExheWVyLnN0eWxlLnZpc2liaWxpdHkgPSBzdC5zY3JlZW4gPT09ICd0aXRsZScgPyAnaGlkZGVuJyA6ICd2aXNpYmxlJztcbiAgICB9XG5cbiAgICBpZiAod2luZG93LmdhbWUpIHtcbiAgICAgIHdpbmRvdy5nYW1lLnN0YXRlID0gc3Q7XG4gICAgfVxuICB9O1xuXG4gIHNjZW5lLmJ1cy5vbigncmVhZHknLCAoKSA9PiB7XG4gICAgYnRuU3RhcnQuZGlzYWJsZWQgPSBmYWxzZTtcbiAgICBidG5TdGFydC50ZXh0Q29udGVudCA9ICdTVEFSVCBXT1JLU0hPUCc7XG4gICAgc3luY0h1ZChzY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCkpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ3N0YXRlQ2hhbmdlZCcsIChzdCkgPT4ge1xuICAgIHN5bmNIdWQoc3QpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ3RyZW1vcicsIChhY3RpdmUpID0+IHtcbiAgICBlbFRyZW1vci5jbGFzc0xpc3QudG9nZ2xlKCd2aXNpYmxlJywgYWN0aXZlKTtcbiAgfSk7XG5cbiAgc2NlbmUuYnVzLm9uKCdmZWVkYmFjaycsIChmYikgPT4ge1xuICAgIGVsRmVlZGJhY2suY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ29rJywgJ2JhZCcpO1xuICAgIGVsRmVlZGJhY2suY2xhc3NMaXN0LmFkZChmYi5jb3JyZWN0ID8gJ29rJyA6ICdiYWQnKTtcbiAgICBlbEZlZWRiYWNrSGVhZGluZy50ZXh0Q29udGVudCA9IGZiLmhlYWRpbmc7XG4gICAgZWxGZWVkYmFja01hdGgudGV4dENvbnRlbnQgPSBmYi5tYXRoO1xuICAgIGJ0bk5leHQudGV4dENvbnRlbnQgPSBmYi5nYW1lT3ZlclxuICAgICAgPyAnVklFVyBSRVBPUlQgXHUyMTkyJ1xuICAgICAgOiBmYi5pc0xhc3RDb250cmFjdFxuICAgICAgICA/ICdGSU5JU0ggU0hJRlQgXHUyMTkyJ1xuICAgICAgICA6ICdORVhUIFNQQU4gXHUyMTkyJztcbiAgICBwZXJzaXN0UmVjb3JkcygpO1xuICB9KTtcblxuICBzY2VuZS5idXMub24oJ3NoaWZ0RW5kZWQnLCAocmVzKSA9PiB7XG4gICAgZWxFbmRLaWNrZXIudGV4dENvbnRlbnQgPSByZXMudmljdG9yeSA/ICdNQVNURVIgQlJJREdFIEFQUFJFTlRJQ0UnIDogJ1dPUktTSE9QIElOVEVHUklUWSBERVBMRVRFRCc7XG4gICAgZWxFbmRUaXRsZS50ZXh0Q29udGVudCA9IHJlcy52aWN0b3J5ID8gJ1NISUZUIENPTVBMRVRFIScgOiAnU0hJRlQgRU5ERUQnO1xuICAgIGVsRW5kU3VidGl0bGUudGV4dENvbnRlbnQgPSByZXMudmljdG9yeVxuICAgICAgPyAnQWxsIDEwIGJyaWRnZSB0cnVzc2VzIHRlc3RlZCB1bmRlciBUcmlhbmdsZSBJbmVxdWFsaXR5ICYgQ29uZ3J1ZW5jZSBydWxlcyEnXG4gICAgICA6ICdSZXZpZXcgYSArIGIgPiBjIGFuZCBVbmlxdWUgdnMuIE11bHRpcGxlIHRyaWFuZ2xlIHJ1bGVzLCB0aGVuIHRyeSBhbm90aGVyIHNoaWZ0Lic7XG4gICAgZWxFbmRTY29yZS50ZXh0Q29udGVudCA9IFN0cmluZyhyZXMuc2NvcmUpO1xuICAgIGVsRW5kQ29tYm8udGV4dENvbnRlbnQgPSBgeCR7cmVzLmJlc3RDb21ib31gO1xuICAgIGVsRW5kQmVzdC50ZXh0Q29udGVudCA9IFN0cmluZyhyZXMuaGlnaFNjb3JlKTtcbiAgICBlbFRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke3Jlcy5oaWdoU2NvcmV9YDtcbiAgICBwZXJzaXN0UmVjb3JkcygpO1xuICB9KTtcblxuICAvLyBCdXR0b24gbGlzdGVuZXJzXG4gIGJ0blN0YXJ0LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIGlmIChidG5TdGFydC5kaXNhYmxlZCkgcmV0dXJuO1xuICAgIHNjZW5lLnN0YXJ0TmV3U2hpZnQoKTtcbiAgfSk7XG5cbiAgYnRuUmVzdGFydC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICBzY2VuZS5zdGFydE5ld1NoaWZ0KCk7XG4gIH0pO1xuXG4gIGJ0bk5leHQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgc2NlbmUubmV4dENvbnRyYWN0KCk7XG4gIH0pO1xuXG4gIGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGw8SFRNTEJ1dHRvbkVsZW1lbnQ+KCcudmVyZGljdC1idG4nKS5mb3JFYWNoKChidG4pID0+IHtcbiAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICBjb25zdCB2ZXJkaWN0ID0gYnRuLmRhdGFzZXQudmVyZGljdCBhcyBUcnVzc1ZlcmRpY3QgfCB1bmRlZmluZWQ7XG4gICAgICBpZiAodmVyZGljdCkge1xuICAgICAgICBzY2VuZS5zdWJtaXRWZXJkaWN0KHZlcmRpY3QpO1xuICAgICAgfVxuICAgIH0pO1xuICB9KTtcblxuICBidG5IZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIHdvcmtzaG9wQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICBoZWxwT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgfSk7XG5cbiAgYnRuQ2xvc2VIZWxwLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIHdvcmtzaG9wQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICBoZWxwT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgfSk7XG5cbiAgY29uc3Qgc3luY011dGVMYWJlbCA9ICgpID0+IHtcbiAgICBidG5NdXRlLnRleHRDb250ZW50ID0gd29ya3Nob3BBdWRpby5pc011dGVkKCkgPyAnU0ZYIE9GRicgOiAnU0ZYIE9OJztcbiAgfTtcbiAgc3luY011dGVMYWJlbCgpO1xuICBidG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgIHdvcmtzaG9wQXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHN5bmNNdXRlTGFiZWwoKTtcbiAgfSk7XG5cbiAgLy8gS2V5Ym9hcmQgc2hvcnRjdXRzIGZvciBjcmlzcCBkZXNrdG9wIHBsYXlcbiAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCAoZSkgPT4ge1xuICAgIGlmICghaGVscE92ZXJsYXkuY2xhc3NMaXN0LmNvbnRhaW5zKCdoaWRkZW4nKSkge1xuICAgICAgaWYgKGUua2V5ID09PSAnRXNjYXBlJyB8fCBlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgIGhlbHBPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChsYXRlc3RTdGF0ZS5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICBpZiAoIWJ0blN0YXJ0LmRpc2FibGVkKSBzY2VuZS5zdGFydE5ld1NoaWZ0KCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgaWYgKChsYXRlc3RTdGF0ZS5zY3JlZW4gPT09ICdnYW1lb3ZlcicgfHwgbGF0ZXN0U3RhdGUuc2NyZWVuID09PSAndmljdG9yeScpICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgc2NlbmUuc3RhcnROZXdTaGlmdCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmIChsYXRlc3RTdGF0ZS5zY3JlZW4gIT09ICdwbGF5aW5nJykgcmV0dXJuO1xuXG4gICAgaWYgKGxhdGVzdFN0YXRlLnBoYXNlID09PSAncGlubmluZycpIHtcbiAgICAgIGlmIChlLmtleSA9PT0gJzEnKSBzY2VuZS5waW5QYXJ0KDApO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICcyJykgc2NlbmUucGluUGFydCgxKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMycpIHNjZW5lLnBpblBhcnQoMik7XG4gICAgICBlbHNlIGlmIChlLmtleSA9PT0gJyAnKSBzY2VuZS5waW5OZXh0UGFydCgpO1xuICAgIH0gZWxzZSBpZiAobGF0ZXN0U3RhdGUucGhhc2UgPT09ICd2ZXJkaWN0Jykge1xuICAgICAgaWYgKGUua2V5ID09PSAnMScgfHwgZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3EnKSBzY2VuZS5zdWJtaXRWZXJkaWN0KCd1bmlxdWUnKTtcbiAgICAgIGVsc2UgaWYgKGUua2V5ID09PSAnMicgfHwgZS5rZXkudG9Mb3dlckNhc2UoKSA9PT0gJ3cnKSBzY2VuZS5zdWJtaXRWZXJkaWN0KCdtdWx0aXBsZScpO1xuICAgICAgZWxzZSBpZiAoZS5rZXkgPT09ICczJyB8fCBlLmtleS50b0xvd2VyQ2FzZSgpID09PSAnZScpIHNjZW5lLnN1Ym1pdFZlcmRpY3QoJ2ltcG9zc2libGUnKTtcbiAgICB9IGVsc2UgaWYgKGxhdGVzdFN0YXRlLnBoYXNlID09PSAnZmVlZGJhY2snICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgc2NlbmUubmV4dENvbnRyYWN0KCk7XG4gICAgfVxuICB9KTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBmLWluc3BlY3QgLyBwZi1wbGF5dGVzdFxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBzdGF0ZTogc2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpLFxuICAgIHNpbShzZWNvbmRzOiBudW1iZXIpIHtcbiAgICAgIHNjZW5lLnN0ZXBTaW11bGF0aW9uKHNlY29uZHMpO1xuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdXb3Jrc2hvcFNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnV29ya3Nob3BTY2VuZScpO1xuICAgIH0sXG4gICAgc3RhcnRHYW1lKCkge1xuICAgICAgc2NlbmUuc3RhcnROZXdTaGlmdCgpO1xuICAgIH0sXG4gICAgcGluTmV4dFBhcnQoKSB7XG4gICAgICByZXR1cm4gc2NlbmUucGluTmV4dFBhcnQoKTtcbiAgICB9LFxuICAgIHN1Ym1pdFZlcmRpY3QodmVyZGljdDogVHJ1c3NWZXJkaWN0KSB7XG4gICAgICBzY2VuZS5zdWJtaXRWZXJkaWN0KHZlcmRpY3QpO1xuICAgIH0sXG4gICAgbmV4dENvbnRyYWN0KCkge1xuICAgICAgc2NlbmUubmV4dENvbnRyYWN0KCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290c3RyYXAoKTtcbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgUGxhdGZvcm0gc3RvcmFnZSwgYXV0by1zYXZlLCBhbmQgdG91Y2gtZ2FtZXBhZCBoZWxwZXJzIGZvclxuICogUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogV3JhcHMgYHdpbmRvdy5waWxsb3dmb3J0Py5zdG9yYWdlYCAod2l0aCBhIHNhZmUgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2sgZm9yXG4gKiBsb2NhbCBwbGF5dGVzdHMgYW5kIHN0YW5kYWxvbmUgcHJldmlld3MpIGFuZCBgd2luZG93LnBpbGxvd2ZvcnQ/LmdhbWVwYWRgXG4gKiBzbyBnYW1lcyBkbyBub3QgbmVlZCB0byByZS1pbXBsZW1lbnQgcGVyc2lzdGVuY2UgcGx1bWJpbmcgb3IgcmVhZCBTREsgYC5kLnRzYFxuICogZmlsZXMgb24gZXZlcnkgYnVpbGQuXG4gKi9cblxuLyoqIEEgdG91Y2gtZ2FtZXBhZCBidXR0b24gc3BlYyBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IHR5cGUgR2FtZXBhZEJ1dHRvbiA9IHRydWUgfCBzdHJpbmcgfCB7bGFiZWw6IHN0cmluZzsga2V5OiBzdHJpbmd9O1xuXG4vKiogVG91Y2gtZ2FtZXBhZCBjb250cm9sIGxheW91dCBtYXRjaGluZyBgcGlsbG93Zm9ydC9nYW1lcGFkLmQudHNgLiAqL1xuZXhwb3J0IGludGVyZmFjZSBHYW1lcGFkQ29udHJvbHMge1xuICBkcGFkPzogdHJ1ZSB8ICdhcnJvd3MnIHwgJ3dhc2QnO1xuICBhPzogR2FtZXBhZEJ1dHRvbjtcbiAgYj86IEdhbWVwYWRCdXR0b247XG4gIHg/OiBHYW1lcGFkQnV0dG9uO1xuICB5PzogR2FtZXBhZEJ1dHRvbjtcbiAgbG9vaz86IChkeDogbnVtYmVyLCBkeTogbnVtYmVyKSA9PiB2b2lkO1xuICB6b29tPzogdHJ1ZTtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHJlZ2lzdGVyQXV0b1NhdmUoKSwgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvc3RvcmFnZS5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXV0b1NhdmVPcHRpb25zIHtcbiAgLyoqIFBlcmlvZGljIHNhdmUgaW50ZXJ2YWwgaW4gbXMgKGRlZmF1bHQgMTAwMDAsIG1pbiAxMDAwOyAwIGRpc2FibGVzKS4gKi9cbiAgaW50ZXJ2YWxNcz86IG51bWJlcjtcbiAgLyoqIFdoZW4gc2V0LCBwZXJzaXN0cyB0aGUgY2FsbGJhY2sncyByZXR1cm4gdmFsdWUgdW5kZXIgdGhpcyBzaW5nbGUga2V5LiAqL1xuICBrZXk/OiBzdHJpbmc7XG59XG5cbi8qKiBDYWxsYmFjayBwYXNzZWQgdG8gcmVnaXN0ZXJBdXRvU2F2ZSgpLiAqL1xuZXhwb3J0IHR5cGUgQXV0b1NhdmVDYWxsYmFjayA9IChcbiAgcmVhc29uOiBzdHJpbmcsXG4pID0+XG4gIHwgUmVjb3JkPHN0cmluZywgdW5rbm93bj5cbiAgfCB1bmtub3duXG4gIHwgdm9pZFxuICB8IFByb21pc2U8UmVjb3JkPHN0cmluZywgdW5rbm93bj4gfCB1bmtub3duIHwgdm9pZD47XG5cbmludGVyZmFjZSBQaWxsb3dmb3J0U3RvcmFnZSB7XG4gIGdldDxUID0gdW5rbm93bj4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZT86IFQpOiBQcm9taXNlPFQgfCBudWxsPjtcbiAgc2V0PFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD47XG4gIGRlbGV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8dm9pZD47XG4gIG9uQXV0b1NhdmUoY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssIG9wdGlvbnM/OiBBdXRvU2F2ZU9wdGlvbnMpOiAoKSA9PiB2b2lkO1xufVxuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydEdsb2JhbCB7XG4gIHN0b3JhZ2U/OiBQaWxsb3dmb3J0U3RvcmFnZTtcbiAgZ2FtZXBhZD86IHtcbiAgICBzZXRDb250cm9scyhjb250cm9sczogR2FtZXBhZENvbnRyb2xzIHwgbnVsbCk6IHZvaWQ7XG4gIH07XG59XG5cbi8qKlxuICogTWF4IHRpbWUgKG1zKSB0byB3YWl0IGZvciB0aGUgcGFyZW50LWZyYW1lIHN0b3JhZ2UgYnJpZGdlIGJlZm9yZSBmYWxsaW5nIGJhY2tcbiAqIHRvIGBsb2NhbFN0b3JhZ2VgLiBQcmV2ZW50cyAxNXMgZnJlZXplcyB3aGVuIGEgZ2FtZSBpcyBlbWJlZGRlZCBpbiBhbiBpZnJhbWVcbiAqIHdpdGhvdXQgUGlsbG93Zm9ydCdzIHN0b3JhZ2UgaG9zdCAoZS5nLiBaaXBsaW5lIFN4UyBvciBDcm93ZFBpeCkuXG4gKi9cbmNvbnN0IEhPU1RfU1RPUkFHRV9USU1FT1VUX01TID0gMjAwMDtcblxuLyoqIFN0b3JhZ2UgaW5zdGFuY2VzIHRoYXQgdGltZWQgb3V0IHdpdGggbm8gaG9zdCByZXNwb25kZXIgKGNpcmN1aXQgYnJlYWtlcikuICovXG5jb25zdCB0aW1lZE91dFN0b3JhZ2VzID0gbmV3IFdlYWtTZXQ8UGlsbG93Zm9ydFN0b3JhZ2U+KCk7XG5cbmZ1bmN0aW9uIGdldFBpbGxvd2ZvcnQoKTogUGlsbG93Zm9ydEdsb2JhbCB8IHVuZGVmaW5lZCB7XG4gIHJldHVybiAoZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9KS5waWxsb3dmb3J0O1xufVxuXG5mdW5jdGlvbiBjYWxsSG9zdFN0b3JhZ2U8VD4oXG4gIHN0b3JhZ2U6IFBpbGxvd2ZvcnRTdG9yYWdlLFxuICBmbjogKCkgPT4gUHJvbWlzZTxUPixcbik6IFByb21pc2U8VD4ge1xuICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICByZXR1cm4gUHJvbWlzZS5yZWplY3QobmV3IEVycm9yKCdIb3N0IHN0b3JhZ2UgdGltZWQgb3V0JykpO1xuICB9XG4gIHJldHVybiBuZXcgUHJvbWlzZTxUPigocmVzb2x2ZSwgcmVqZWN0KSA9PiB7XG4gICAgbGV0IHNldHRsZWQgPSBmYWxzZTtcbiAgICBjb25zdCB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHNldHRsZWQpIHJldHVybjtcbiAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgdGltZWRPdXRTdG9yYWdlcy5hZGQoc3RvcmFnZSk7XG4gICAgICBjb25zb2xlLndhcm4oXG4gICAgICAgICdbd2ViLWtpdF0gaG9zdCBzdG9yYWdlIHRpbWVkIG91dDsgZmFsbGluZyBiYWNrIHRvIGxvY2FsU3RvcmFnZSBmb3IgdGhpcyBzZXNzaW9uLicsXG4gICAgICApO1xuICAgICAgcmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgICB9LCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyk7XG5cbiAgICBQcm9taXNlLnJlc29sdmUoKVxuICAgICAgLnRoZW4oZm4pXG4gICAgICAudGhlbihcbiAgICAgICAgKHZhbHVlKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVzb2x2ZSh2YWx1ZSk7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgICAoZXJyKSA9PiB7XG4gICAgICAgICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICAgICAgICBpZiAoIXNldHRsZWQpIHtcbiAgICAgICAgICAgIHNldHRsZWQgPSB0cnVlO1xuICAgICAgICAgICAgcmVqZWN0KGVycik7XG4gICAgICAgICAgfVxuICAgICAgICB9LFxuICAgICAgKTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIHJlYWRMb2NhbFN0b3JhZ2U8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFQge1xuICB0cnkge1xuICAgIGNvbnN0IHJhdyA9IGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5nZXRJdGVtKGtleSk7XG4gICAgaWYgKHJhdyA9PT0gbnVsbCB8fCByYXcgPT09IHVuZGVmaW5lZCkgcmV0dXJuIGRlZmF1bHRWYWx1ZTtcbiAgICByZXR1cm4gSlNPTi5wYXJzZShyYXcpIGFzIFQ7XG4gIH0gY2F0Y2gge1xuICAgIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gIH1cbn1cblxuZnVuY3Rpb24gd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5OiBzdHJpbmcsIHZhbHVlOiB1bmtub3duKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgaWYgKHZhbHVlID09PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIGNvbnN0IHNlcmlhbGl6ZWQgPSBKU09OLnN0cmluZ2lmeSh2YWx1ZSk7XG4gICAgaWYgKHNlcmlhbGl6ZWQgIT09IHVuZGVmaW5lZCkge1xuICAgICAgZ2xvYmFsVGhpcy5sb2NhbFN0b3JhZ2U/LnNldEl0ZW0oa2V5LCBzZXJpYWxpemVkKTtcbiAgICB9XG4gIH0gY2F0Y2gge1xuICAgIC8vIE9wYXF1ZSBibG9iOiBpZnJhbWVzIGFuZCBxdW90YSBlcnJvcnMgdGhyb3c7IGlnbm9yZSBzYWZlbHkuXG4gIH1cbn1cblxuLyoqXG4gKiBSZWFkcyBwZXJzaXN0ZWQgSlNPTiBmb3IgYGtleWAsIGZhbGxpbmcgYmFjayB0byBgbG9jYWxTdG9yYWdlYCBhbmQgdGhlblxuICogYGRlZmF1bHRWYWx1ZWAgd2hlbiBtaXNzaW5nIG9yIHVucmVhZGFibGUuXG4gKi9cbmV4cG9ydCBhc3luYyBmdW5jdGlvbiBsb2FkU3RhdGU8VD4oa2V5OiBzdHJpbmcsIGRlZmF1bHRWYWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uZ2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+XG4gICAgICAgIHN0b3JhZ2UuZ2V0PFQ+KGtleSwgZGVmYXVsdFZhbHVlKSxcbiAgICAgICk7XG4gICAgICByZXR1cm4gdmFsdWUgPT09IG51bGwgfHwgdmFsdWUgPT09IHVuZGVmaW5lZCA/IGRlZmF1bHRWYWx1ZSA6IHZhbHVlO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgcmV0dXJuIHJlYWRMb2NhbFN0b3JhZ2Uoa2V5LCBkZWZhdWx0VmFsdWUpO1xufVxuXG4vKipcbiAqIFBlcnNpc3RzIEpTT04tc2VyaWFsaXphYmxlIGB2YWx1ZWAgdW5kZXIgYGtleWAgdmlhIHBsYXRmb3JtIHN0b3JhZ2UsIGZhbGxpbmdcbiAqIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAuIE5ldmVyIHRocm93cyBvbiBzdG9yYWdlIHVuYXZhaWxhYmlsaXR5LlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVN0YXRlPFQ+KGtleTogc3RyaW5nLCB2YWx1ZTogVCk6IFByb21pc2U8VD4ge1xuICBjb25zdCBzdG9yYWdlID0gZ2V0UGlsbG93Zm9ydCgpPy5zdG9yYWdlO1xuICBpZiAoc3RvcmFnZT8uc2V0KSB7XG4gICAgdHJ5IHtcbiAgICAgIHJldHVybiBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5zZXQoa2V5LCB2YWx1ZSkpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgd3JpdGVMb2NhbFN0b3JhZ2Uoa2V5LCB2YWx1ZSk7XG4gIHJldHVybiB2YWx1ZTtcbn1cblxuLyoqIERlbGV0ZXMgYGtleWAgZnJvbSBwbGF0Zm9ybSBzdG9yYWdlIChvciBgbG9jYWxTdG9yYWdlYCBmYWxsYmFjaykuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gZGVsZXRlU3RhdGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmRlbGV0ZSkge1xuICAgIHRyeSB7XG4gICAgICBhd2FpdCBjYWxsSG9zdFN0b3JhZ2Uoc3RvcmFnZSwgKCkgPT4gc3RvcmFnZS5kZWxldGUoa2V5KSk7XG4gICAgICByZXR1cm47XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBGYWxsIHRocm91Z2ggdG8gbG9jYWxTdG9yYWdlIGZhbGxiYWNrLlxuICAgIH1cbiAgfVxuICB0cnkge1xuICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5yZW1vdmVJdGVtKGtleSk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpbiBvcGFxdWUgaWZyYW1lcy5cbiAgfVxufVxuXG5mdW5jdGlvbiBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKFxuICBkYXRhOiB1bmtub3duLFxuICBvcHRpb25zOiBBdXRvU2F2ZU9wdGlvbnMsXG4pOiB2b2lkIHtcbiAgaWYgKGRhdGEgPT09IHVuZGVmaW5lZCB8fCBkYXRhID09PSBudWxsKSByZXR1cm47XG4gIGlmIChvcHRpb25zLmtleSkge1xuICAgIHdyaXRlTG9jYWxTdG9yYWdlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBmb3IgKGNvbnN0IFtrLCB2XSBvZiBPYmplY3QuZW50cmllcyhkYXRhIGFzIFJlY29yZDxzdHJpbmcsIHVua25vd24+KSkge1xuICAgICAgaWYgKHYgIT09IHVuZGVmaW5lZCkgd3JpdGVMb2NhbFN0b3JhZ2Uoaywgdik7XG4gICAgfVxuICB9XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICBhd2FpdCBzYXZlU3RhdGUob3B0aW9ucy5rZXksIGRhdGEpO1xuICB9IGVsc2UgaWYgKHR5cGVvZiBkYXRhID09PSAnb2JqZWN0JyAmJiAhQXJyYXkuaXNBcnJheShkYXRhKSkge1xuICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPilcbiAgICAgICAgLmZpbHRlcigoWywgdl0pID0+IHYgIT09IHVuZGVmaW5lZClcbiAgICAgICAgLm1hcCgoW2ssIHZdKSA9PiBzYXZlU3RhdGUoaywgdikpLFxuICAgICk7XG4gIH1cbn1cblxuLyoqXG4gKiBSZWdpc3RlcnMgYW4gYXV0by1zYXZlIGNhbGxiYWNrIHVzaW5nIGBwaWxsb3dmb3J0LnN0b3JhZ2Uub25BdXRvU2F2ZWAgd2hlblxuICogYXZhaWxhYmxlLCBvciBmYWxscyBiYWNrIHRvIGB2aXNpYmlsaXR5Y2hhbmdlYCwgYHBhZ2VoaWRlYCwgYW5kIGEgcGVyaW9kaWNcbiAqIHRpbWVyIHdyaXRpbmcgdGhyb3VnaCBgc2F2ZVN0YXRlYC4gUmV0dXJucyBgdW5zdWJzY3JpYmUoKWAuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiByZWdpc3RlckF1dG9TYXZlKFxuICBjYWxsYmFjazogQXV0b1NhdmVDYWxsYmFjayxcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zID0ge30sXG4pOiAoKSA9PiB2b2lkIHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/Lm9uQXV0b1NhdmUgJiYgIXRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIHN0b3JhZ2Uub25BdXRvU2F2ZShhc3luYyAocmVhc29uKSA9PiB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGlmICh0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgICAgICBhd2FpdCBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoZGF0YSwgb3B0aW9ucyk7XG4gICAgICAgIHJldHVybiB1bmRlZmluZWQ7XG4gICAgICB9XG4gICAgICAvLyBNaXJyb3IgdG8gbG9jYWxTdG9yYWdlIChjYXVnaHQgbm8tb3AgaW4gcmVhbCBQaWxsb3dmb3J0IGdhbWUgaWZyYW1lcylcbiAgICAgIC8vIHNvIGhvc3RsZXNzIGlmcmFtZXMgc3RpbGwgcGVyc2lzdCBpZiBubyBlYXJsaWVyIHJlYWQgdGltZWQgb3V0LCB3aGlsZVxuICAgICAgLy8gcmV0dXJuaW5nIGBkYXRhYCBwcmVzZXJ2ZXMgc3RvcmFnZS5qcydzIHNldEJhdGNoICsgZmx1c2hJbW1lZGlhdGUuXG4gICAgICBtaXJyb3JBdXRvU2F2ZVRvTG9jYWxTdG9yYWdlKGRhdGEsIG9wdGlvbnMpO1xuICAgICAgcmV0dXJuIGRhdGE7XG4gICAgfSwgb3B0aW9ucyk7XG4gIH1cblxuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgY29uc3QgcnVuID0gYXN5bmMgKHJlYXNvbjogc3RyaW5nKSA9PiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgdHJ5IHtcbiAgICAgIGNvbnN0IGRhdGEgPSBhd2FpdCBjYWxsYmFjayhyZWFzb24pO1xuICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgIH0gY2F0Y2ggKGVycm9yKSB7XG4gICAgICBjb25zb2xlLmVycm9yKCdbd2ViLWtpdF0gYXV0by1zYXZlOicsIGVycm9yKTtcbiAgICB9XG4gIH07XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbmVyT3B0cyA9IHtzaWduYWw6IGFib3J0LnNpZ25hbH07XG4gIGNvbnN0IGRvYyA9IChnbG9iYWxUaGlzIGFzIHtkb2N1bWVudD86IERvY3VtZW50fSkuZG9jdW1lbnQ7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGRvYz8uYWRkRXZlbnRMaXN0ZW5lcihcbiAgICAndmlzaWJpbGl0eWNoYW5nZScsXG4gICAgKCkgPT4ge1xuICAgICAgaWYgKGRvYz8udmlzaWJpbGl0eVN0YXRlID09PSAnaGlkZGVuJykgdm9pZCBydW4oJ3Zpc2liaWxpdHljaGFuZ2UnKTtcbiAgICB9LFxuICAgIGxpc3RlbmVyT3B0cyxcbiAgKTtcbiAgd2luPy5hZGRFdmVudExpc3RlbmVyKCdwYWdlaGlkZScsICgpID0+IHZvaWQgcnVuKCdwYWdlaGlkZScpLCBsaXN0ZW5lck9wdHMpO1xuXG4gIGNvbnN0IHJhd0ludGVydmFsID0gb3B0aW9ucy5pbnRlcnZhbE1zID8/IDEwMDAwO1xuICBsZXQgdGltZXI6IFJldHVyblR5cGU8dHlwZW9mIHNldEludGVydmFsPiB8IG51bGwgPSBudWxsO1xuICBpZiAoTnVtYmVyLmlzRmluaXRlKHJhd0ludGVydmFsKSAmJiByYXdJbnRlcnZhbCA+IDApIHtcbiAgICBjb25zdCBjbGFtcGVkTXMgPSBNYXRoLm1heCgxMDAwLCByYXdJbnRlcnZhbCk7XG4gICAgdGltZXIgPSBzZXRJbnRlcnZhbCgoKSA9PiB2b2lkIHJ1bignaW50ZXJ2YWwnKSwgY2xhbXBlZE1zKTtcbiAgfVxuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIGFib3J0LmFib3J0KCk7XG4gICAgaWYgKHRpbWVyICE9PSBudWxsKSBjbGVhckludGVydmFsKHRpbWVyKTtcbiAgfTtcbn1cblxuLyoqXG4gKiBTaG93cyBvciB1cGRhdGVzIHRvdWNoIGNvbnRyb2xzIG9uIHBob25lcywgb3IgaGlkZXMgdGhlbSB3aGVuIGBudWxsYC5cbiAqIFNhZmUgbm8tb3Agd2hlbiB0aGUgdG91Y2gtZ2FtZXBhZCBzY3JpcHQgaXMgbm90IGxvYWRlZC5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldFRvdWNoQ29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkIHtcbiAgdHJ5IHtcbiAgICAoXG4gICAgICBnbG9iYWxUaGlzIGFzIHtwaWxsb3dmb3J0PzogUGlsbG93Zm9ydEdsb2JhbH1cbiAgICApLnBpbGxvd2ZvcnQ/LmdhbWVwYWQ/LnNldENvbnRyb2xzKGNvbnRyb2xzKTtcbiAgfSBjYXRjaCB7XG4gICAgLy8gSWdub3JlIGlmIHRvdWNoLWdhbWVwYWQgaG9zdCBzY3JpcHQgaXMgdW5hdmFpbGFibGUuXG4gIH1cbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJ2V2ZW50ZW1pdHRlcjMnO1xuaW1wb3J0IHsgU0hJRlRfQ0hBTExFTkdFUyB9IGZyb20gJy4uL2RhdGEvY2hhbGxlbmdlcyc7XG5pbXBvcnQgeyBzb2x2ZUNoYWxsZW5nZUdlb21ldHJ5IH0gZnJvbSAnLi4vc3lzdGVtcy9nZW9tZXRyeSc7XG5pbXBvcnQgeyB3b3Jrc2hvcEF1ZGlvIH0gZnJvbSAnLi4vc3lzdGVtcy9hdWRpbyc7XG5pbXBvcnQge1xuICBHYW1lU2NyZWVuLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgUm91bmRQaGFzZSxcbiAgVHJpYW5nbGVHZW9tZXRyeSxcbiAgVHJ1c3NDaGFsbGVuZ2UsXG4gIFRydXNzUGFydCxcbiAgVHJ1c3NWZXJkaWN0LFxuICBWZWMyLFxufSBmcm9tICcuLi90eXBlcyc7XG5cbmV4cG9ydCBpbnRlcmZhY2UgV29ya3Nob3BFdmVudHMge1xuICByZWFkeTogW107XG4gIHN0YXRlQ2hhbmdlZDogW0dhbWVTdGF0ZVNuYXBzaG90XTtcbiAgZmVlZGJhY2s6IFtcbiAgICB7XG4gICAgICBjb3JyZWN0OiBib29sZWFuO1xuICAgICAgaGVhZGluZzogc3RyaW5nO1xuICAgICAgbWF0aDogc3RyaW5nO1xuICAgICAgaXNMYXN0Q29udHJhY3Q6IGJvb2xlYW47XG4gICAgICBnYW1lT3ZlcjogYm9vbGVhbjtcbiAgICB9LFxuICBdO1xuICB0cmVtb3I6IFtib29sZWFuXTtcbiAgc2hpZnRFbmRlZDogW3sgdmljdG9yeTogYm9vbGVhbjsgc2NvcmU6IG51bWJlcjsgYmVzdENvbWJvOiBudW1iZXI7IGhpZ2hTY29yZTogbnVtYmVyIH1dO1xufVxuXG5pbnRlcmZhY2UgU3BhcmtQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG4gIG1heExpZmU6IG51bWJlcjtcbiAgc2l6ZTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgVHJheUNhcmRVSSB7XG4gIHBhcnQ6IFRydXNzUGFydDtcbiAgaW5kZXg6IG51bWJlcjtcbiAgY29udGFpbmVyOiBQaGFzZXIuR2FtZU9iamVjdHMuQ29udGFpbmVyO1xuICBiZzogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzO1xuICBpY29uOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGxhYmVsOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgc3ViTGFiZWw6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBob21lWDogbnVtYmVyO1xuICBob21lWTogbnVtYmVyO1xuICB3aWR0aDogbnVtYmVyO1xuICBoZWlnaHQ6IG51bWJlcjtcbiAgcGlubmVkOiBib29sZWFuO1xufVxuXG5pbnRlcmZhY2UgTGF5b3V0TWV0cmljcyB7XG4gIHc6IG51bWJlcjtcbiAgaDogbnVtYmVyO1xuICB0b3BIdWRIOiBudW1iZXI7XG4gIGJvdHRvbVpvbmVIOiBudW1iZXI7XG4gIGppZ0NlbnRlclg6IG51bWJlcjtcbiAgZGVja1k6IG51bWJlcjtcbiAgcHhQZXJNZXRlcjogbnVtYmVyO1xuICBjb21wYWN0OiBib29sZWFuO1xufVxuXG5leHBvcnQgY2xhc3MgV29ya3Nob3BTY2VuZSBleHRlbmRzIFBoYXNlci5TY2VuZSB7XG4gIHB1YmxpYyByZWFkb25seSBidXMgPSBuZXcgRXZlbnRFbWl0dGVyPFdvcmtzaG9wRXZlbnRzPigpO1xuXG4gIHByaXZhdGUgc2NyZWVuOiBHYW1lU2NyZWVuID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBwaGFzZTogUm91bmRQaGFzZSA9ICdwaW5uaW5nJztcbiAgcHJpdmF0ZSBzY29yZSA9IDA7XG4gIHByaXZhdGUgaGlnaFNjb3JlID0gMDtcbiAgcHJpdmF0ZSBjb21ibyA9IDA7XG4gIHByaXZhdGUgYmVzdENvbWJvID0gMTtcbiAgcHJpdmF0ZSBsaXZlcyA9IDM7XG4gIHByaXZhdGUgcmVhZG9ubHkgbWF4TGl2ZXMgPSAzO1xuICBwcml2YXRlIGNvbnRyYWN0SW5kZXggPSAwO1xuICBwcml2YXRlIHBpbm5lZE1hc2s6IFtib29sZWFuLCBib29sZWFuLCBib29sZWFuXSA9IFtmYWxzZSwgZmFsc2UsIGZhbHNlXTtcbiAgcHJpdmF0ZSBjdXJyZW50Q2hhbGxlbmdlOiBUcnVzc0NoYWxsZW5nZSA9IFNISUZUX0NIQUxMRU5HRVNbMF07XG4gIHByaXZhdGUgY3VycmVudEdlb206IFRyaWFuZ2xlR2VvbWV0cnkgPSBzb2x2ZUNoYWxsZW5nZUdlb21ldHJ5KFNISUZUX0NIQUxMRU5HRVNbMF0pO1xuXG4gIC8vIEFuaW1hdGlvbiB0aW1lcnMgKGRldGVybWluaXN0aWMgdmlhIHVwZGF0ZSBkdClcbiAgcHJpdmF0ZSBlbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBoaW5nZUFuaW1UID0gMDtcbiAgcHJpdmF0ZSBoaW5nZUxvY2tlZFBsYXllZCA9IGZhbHNlO1xuICBwcml2YXRlIHRydWNrVCA9IDA7XG4gIHByaXZhdGUgdHJlbW9yVGltZXIgPSAwO1xuICBwcml2YXRlIHRyZW1vckFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIHRyZW1vclRyaWdnZXJlZFRoaXNSb3VuZCA9IGZhbHNlO1xuICBwcml2YXRlIHRyZW1vckJvbnVzQXdhcmRlZCA9IGZhbHNlO1xuICBwcml2YXRlIHZlcmRpY3RDb3JyZWN0UGVuZGluZyA9IGZhbHNlO1xuICBwcml2YXRlIHRpdGxlRGVtb1QgPSAwO1xuXG4gIC8vIExheW91dFxuICBwcml2YXRlIGxheW91dCE6IExheW91dE1ldHJpY3M7XG5cbiAgLy8gRGlzcGxheSBvYmplY3RzXG4gIHByaXZhdGUgYmdJbWFnZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBqaWdHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgb3ZlcmxheUdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBzcGFya0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcblxuICBwcml2YXRlIGdpcmRlckJhc2UhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgZ2lyZGVyTGVmdCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBnaXJkZXJSaWdodCE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBicmFja2V0QSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBicmFja2V0QiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBicmFja2V0QyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBwaW5BITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIHBpbkIhOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgcGluQyE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSB0cnVja1Nwcml0ZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcblxuICBwcml2YXRlIGRpbVRleHRzOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dFtdID0gW107XG4gIHByaXZhdGUgY2FsbG91dFRleHQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBsb2FkQmFkZ2VUZXh0ITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG5cbiAgLy8gSW50ZXJhY3RpdmUgVHJheVxuICBwcml2YXRlIHRyYXlDYXJkczogVHJheUNhcmRVSVtdID0gW107XG4gIHByaXZhdGUgZHJhZ2dpbmdJbmRleDogbnVtYmVyIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZHJhZ1N0YXJ0UG9zOiBWZWMyID0geyB4OiAwLCB5OiAwIH07XG4gIHByaXZhdGUgZHJhZ01vdmVkID0gZmFsc2U7XG5cbiAgLy8gUGFydGljbGVzXG4gIHByaXZhdGUgc3BhcmtzOiBTcGFya1BhcnRpY2xlW10gPSBbXTtcblxuICAvLyBCb3VuZCBoYW5kbGVycyBmb3IgY2xlYW4gc2h1dGRvd25cbiAgcHJpdmF0ZSBvblJlc2l6ZUJvdW5kPzogKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB2b2lkO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnV29ya3Nob3BTY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0SW5pdGlhbFJlY29yZHMoaGlnaFNjb3JlOiBudW1iZXIsIGJlc3RDb21ibzogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5oaWdoU2NvcmUgPSBNYXRoLm1heCh0aGlzLmhpZ2hTY29yZSwgaGlnaFNjb3JlKTtcbiAgICB0aGlzLmJlc3RDb21ibyA9IE1hdGgubWF4KHRoaXMuYmVzdENvbWJvLCBiZXN0Q29tYm8pO1xuICB9XG5cbiAgcHJlbG9hZCgpOiB2b2lkIHtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2RyYWZ0aW5nX2JvYXJkJywgJ2Fzc2V0cy9iYWNrZ3JvdW5kcy9kcmFmdGluZ19ib2FyZC5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2JyYXNzX3BpbicsICdhc3NldHMvc3ByaXRlcy9icmFzc19waW4ucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdzdGVlbF9naXJkZXInLCAnYXNzZXRzL3Nwcml0ZXMvc3RlZWxfZ2lyZGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnYW5nbGVfYnJhY2tldCcsICdhc3NldHMvc3ByaXRlcy9hbmdsZV9icmFja2V0LnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgndGVzdF90cnVjaycsICdhc3NldHMvc3ByaXRlcy90ZXN0X3RydWNrLnBuZycpO1xuICB9XG5cbiAgY3JlYXRlKCk6IHZvaWQge1xuICAgIHRoaXMuc3BhcmtzID0gW107XG4gICAgdGhpcy50cmF5Q2FyZHMgPSBbXTtcbiAgICB0aGlzLmRyYWdnaW5nSW5kZXggPSBudWxsO1xuICAgIHRoaXMuZGltVGV4dHMgPSBbXTtcblxuICAgIHRoaXMubGF5b3V0ID0gdGhpcy5jb21wdXRlTGF5b3V0KHRoaXMuc2NhbGUud2lkdGgsIHRoaXMuc2NhbGUuaGVpZ2h0KTtcblxuICAgIC8vIEJhY2tncm91bmQgZHJhZnRpbmcgYm9hcmRcbiAgICB0aGlzLmJnSW1hZ2UgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLmxheW91dC53ICogMC41LCB0aGlzLmxheW91dC5oICogMC41LCAnZHJhZnRpbmdfYm9hcmQnKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0RGVwdGgoMCk7XG5cbiAgICAvLyBHcmFwaGljcyBsYXllcnNcbiAgICB0aGlzLmppZ0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMik7XG5cbiAgICAvLyBHaXJkZXIgJiBicmFja2V0IHNwcml0ZXMgKHJldXNlZCBwZXIgcm91bmQpXG4gICAgdGhpcy5naXJkZXJCYXNlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0ZWVsX2dpcmRlcicpLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDUpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuZ2lyZGVyTGVmdCA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzdGVlbF9naXJkZXInKS5zZXRPcmlnaW4oMCwgMC41KS5zZXREZXB0aCg2KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmdpcmRlclJpZ2h0ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3N0ZWVsX2dpcmRlcicpLnNldE9yaWdpbigwLCAwLjUpLnNldERlcHRoKDYpLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgdGhpcy5icmFja2V0QSA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdhbmdsZV9icmFja2V0Jykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg0KS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJyYWNrZXRCID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2FuZ2xlX2JyYWNrZXQnKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDQpLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuYnJhY2tldEMgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYW5nbGVfYnJhY2tldCcpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNCkuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBCcmFzcyBwaXZvdCBwaW5zXG4gICAgdGhpcy5waW5BID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2JyYXNzX3BpbicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoMTApO1xuICAgIHRoaXMucGluQiA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdicmFzc19waW4nKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDEwKTtcbiAgICB0aGlzLnBpbkMgPSB0aGlzLmFkZC5pbWFnZSgwLCAwLCAnYnJhc3NfcGluJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxMCk7XG5cbiAgICAvLyBMaXZlIHZlY3RvciBhbmdsZSBhcmNzLCBydWxlcnMsIGdhcCBhcnJvd3NcbiAgICB0aGlzLm92ZXJsYXlHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDExKTtcblxuICAgIC8vIExvYWQtdGVzdCBmbGF0YmVkIHRydWNrXG4gICAgdGhpcy50cnVja1Nwcml0ZSA9IHRoaXMuYWRkLmltYWdlKC0zMDAsIDAsICd0ZXN0X3RydWNrJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgxNCkuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAvLyBHb2xkZW4gc3BhcmsgJiBkdXN0IHBhcnRpY2xlIGdyYXBoaWNzXG4gICAgdGhpcy5zcGFya0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTgpO1xuXG4gICAgLy8gRGltZW5zaW9uICYgYW5nbGUgbGFiZWxzIChwb29sIG9mIDYpXG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCA2OyBpKyspIHtcbiAgICAgIGNvbnN0IHR4dCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDAsICcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y0ZWVkYycsXG4gICAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMywgMjcsIDQyLCAwLjg2KScsXG4gICAgICAgICAgcGFkZGluZzogeyB4OiA2LCB5OiAzIH0sXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgdGhpcy5kaW1UZXh0cy5wdXNoKHR4dCk7XG4gICAgfVxuXG4gICAgLy8gQ2VudGVyIGJsdWVwcmludCBzdGF0dXMgY2FsbG91dFxuICAgIHRoaXMuY2FsbG91dFRleHQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJycsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcyMHB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDM2ZScsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoMTIsIDI1LCA0MCwgMC45MCknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDEyLCB5OiA1IH0sXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDAuNSlcbiAgICAgIC5zZXREZXB0aCgxNSlcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIC8vIEZsb2F0aW5nIHRydWNrIGxvYWQgdGVzdCBiYWRnZVxuICAgIHRoaXMubG9hZEJhZGdlVGV4dCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnQ2hha3JhUGV0Y2gsIHNhbnMtc2VyaWYnLFxuICAgICAgICBmb250U2l6ZTogJzE3cHgnLFxuICAgICAgICBmb250U3R5bGU6ICdib2xkJyxcbiAgICAgICAgY29sb3I6ICcjNDNkMThkJyxcbiAgICAgICAgYmFja2dyb3VuZENvbG9yOiAncmdiYSgxMiwgMjUsIDQwLCAwLjkyKScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogMTAsIHk6IDQgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMC41KVxuICAgICAgLnNldERlcHRoKDE2KVxuICAgICAgLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgLy8gR2xvYmFsIHBvaW50ZXIgbW92ZS91cCBmb3IgZHJhZ2dpbmcgdHJheSBwYXJ0c1xuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJtb3ZlJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5kcmFnZ2luZ0luZGV4ID09PSBudWxsIHx8IHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3Bpbm5pbmcnKSByZXR1cm47XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy50cmF5Q2FyZHNbdGhpcy5kcmFnZ2luZ0luZGV4XTtcbiAgICAgIGlmICghY2FyZCB8fCBjYXJkLnBpbm5lZCkgcmV0dXJuO1xuICAgICAgY29uc3QgZGlzdCA9IFBoYXNlci5NYXRoLkRpc3RhbmNlLkJldHdlZW4ocG9pbnRlci54LCBwb2ludGVyLnksIHRoaXMuZHJhZ1N0YXJ0UG9zLngsIHRoaXMuZHJhZ1N0YXJ0UG9zLnkpO1xuICAgICAgaWYgKGRpc3QgPiA4KSB0aGlzLmRyYWdNb3ZlZCA9IHRydWU7XG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXRQb3NpdGlvbihwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXRTY2FsZSgxLjA2KTtcbiAgICB9KTtcblxuICAgIHRoaXMuaW5wdXQub24oJ3BvaW50ZXJ1cCcsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdJbmRleCA9PT0gbnVsbCkgcmV0dXJuO1xuICAgICAgY29uc3QgaWR4ID0gdGhpcy5kcmFnZ2luZ0luZGV4O1xuICAgICAgdGhpcy5kcmFnZ2luZ0luZGV4ID0gbnVsbDtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLnRyYXlDYXJkc1tpZHhdO1xuICAgICAgaWYgKCFjYXJkIHx8IGNhcmQucGlubmVkKSByZXR1cm47XG5cbiAgICAgIC8vIFRhcCBhbnl3aGVyZSBvbiBjYXJkIE9SIGRyYWcgdXAgdG93YXJkIGppZyBwaW5zIHRoZSBwYXJ0XG4gICAgICBjb25zdCBkcmFnZ2VkVXAgPSBwb2ludGVyLnkgPCB0aGlzLmxheW91dC5oIC0gdGhpcy5sYXlvdXQuYm90dG9tWm9uZUggKyAzNTtcbiAgICAgIGlmICghdGhpcy5kcmFnTW92ZWQgfHwgZHJhZ2dlZFVwKSB7XG4gICAgICAgIHRoaXMucGluUGFydChpZHgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgLy8gU25hcCBiYWNrIHRvIHRyYXkgaG9tZVxuICAgICAgICB0aGlzLnR3ZWVucy5hZGQoe1xuICAgICAgICAgIHRhcmdldHM6IGNhcmQuY29udGFpbmVyLFxuICAgICAgICAgIHg6IGNhcmQuaG9tZVgsXG4gICAgICAgICAgeTogY2FyZC5ob21lWSxcbiAgICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgICBkdXJhdGlvbjogMTgwLFxuICAgICAgICAgIGVhc2U6ICdCYWNrLmVhc2VPdXQnLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIC8vIFJlc2l6ZSBsaXN0ZW5lciB3aXRoIGNsZWFuIHRlYXJkb3duXG4gICAgdGhpcy5vblJlc2l6ZUJvdW5kID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmxheW91dCA9IHRoaXMuY29tcHV0ZUxheW91dChnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICAgIHRoaXMuYXBwbHlMYXlvdXQoKTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMub25SZXNpemVCb3VuZCk7XG4gICAgdGhpcy5ldmVudHMub25jZSgnc2h1dGRvd24nLCAoKSA9PiB7XG4gICAgICBpZiAodGhpcy5vblJlc2l6ZUJvdW5kKSB7XG4gICAgICAgIHRoaXMuc2NhbGUub2ZmKCdyZXNpemUnLCB0aGlzLm9uUmVzaXplQm91bmQpO1xuICAgICAgfVxuICAgICAgdGhpcy5jbGVhclRyYXlDYXJkcygpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5hcHBseUxheW91dCgpO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgdGhpcy5idXMuZW1pdCgncmVhZHknKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxheW91dCh3OiBudW1iZXIsIGg6IG51bWJlcik6IExheW91dE1ldHJpY3Mge1xuICAgIGNvbnN0IGNvbXBhY3QgPSBoIDwgNDgwIHx8IHcgPCA3MjA7XG4gICAgY29uc3QgdG9wSHVkSCA9IGNvbXBhY3QgPyA1NiA6IDgyO1xuICAgIGNvbnN0IGJvdHRvbVpvbmVIID0gY29tcGFjdCA/IDkyIDogMTM4O1xuICAgIGNvbnN0IGppZ0ggPSBNYXRoLm1heCgxODAsIGggLSB0b3BIdWRIIC0gYm90dG9tWm9uZUgpO1xuICAgIGNvbnN0IGppZ0NlbnRlclggPSB3ICogMC41O1xuICAgIGNvbnN0IGRlY2tZID0gdG9wSHVkSCArIGppZ0ggKiAwLjc0O1xuICAgIGNvbnN0IHB4UGVyTWV0ZXIgPSBNYXRoLm1pbigodyAqIDAuNTYpIC8gMTAsIChqaWdIICogMC42MikgLyA2LjIpO1xuICAgIHJldHVybiB7XG4gICAgICB3LFxuICAgICAgaCxcbiAgICAgIHRvcEh1ZEgsXG4gICAgICBib3R0b21ab25lSCxcbiAgICAgIGppZ0NlbnRlclgsXG4gICAgICBkZWNrWSxcbiAgICAgIHB4UGVyTWV0ZXI6IE1hdGgubWF4KDIyLCBNYXRoLm1pbig2OCwgcHhQZXJNZXRlcikpLFxuICAgICAgY29tcGFjdCxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBhcHBseUxheW91dCgpOiB2b2lkIHtcbiAgICBjb25zdCB7IHcsIGggfSA9IHRoaXMubGF5b3V0O1xuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3ICogMC41LCBoICogMC41KTtcbiAgICAgIGNvbnN0IHNjYWxlID0gTWF0aC5tYXgodyAvIDIwNDgsIGggLyAxMDI0KTtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRTY2FsZShzY2FsZSk7XG4gICAgfVxuICAgIHRoaXMucmVidWlsZFRyYXlDYXJkc0xheW91dCgpO1xuICB9XG5cbiAgLy8gLS0tLSBQdWJsaWMgR2FtZSBDb250cm9scyAtLS0tXG5cbiAgcHVibGljIHN0YXJ0TmV3U2hpZnQoKTogdm9pZCB7XG4gICAgd29ya3Nob3BBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgIHdvcmtzaG9wQXVkaW8ucGxheVNmeCgndWlfY2xpY2snKTtcbiAgICB0aGlzLnNjcmVlbiA9ICdwbGF5aW5nJztcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmNvbWJvID0gMDtcbiAgICB0aGlzLmxpdmVzID0gdGhpcy5tYXhMaXZlcztcbiAgICB0aGlzLmNvbnRyYWN0SW5kZXggPSAwO1xuICAgIHRoaXMubG9hZENvbnRyYWN0KDApO1xuICB9XG5cbiAgcHVibGljIGxvYWRDb250cmFjdChpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jb250cmFjdEluZGV4ID0gaW5kZXg7XG4gICAgdGhpcy5jdXJyZW50Q2hhbGxlbmdlID0gU0hJRlRfQ0hBTExFTkdFU1tpbmRleCAlIFNISUZUX0NIQUxMRU5HRVMubGVuZ3RoXTtcbiAgICB0aGlzLmN1cnJlbnRHZW9tID0gc29sdmVDaGFsbGVuZ2VHZW9tZXRyeSh0aGlzLmN1cnJlbnRDaGFsbGVuZ2UpO1xuICAgIHRoaXMucGhhc2UgPSAncGlubmluZyc7XG4gICAgdGhpcy5waW5uZWRNYXNrID0gW2ZhbHNlLCBmYWxzZSwgZmFsc2VdO1xuICAgIHRoaXMuaGluZ2VBbmltVCA9IDA7XG4gICAgdGhpcy5oaW5nZUxvY2tlZFBsYXllZCA9IGZhbHNlO1xuICAgIHRoaXMudHJ1Y2tUID0gMDtcbiAgICB0aGlzLnRyZW1vckFjdGl2ZSA9IGZhbHNlO1xuICAgIHRoaXMudHJlbW9yVGltZXIgPSAwO1xuICAgIHRoaXMudHJlbW9yVHJpZ2dlcmVkVGhpc1JvdW5kID0gZmFsc2U7XG4gICAgdGhpcy50cmVtb3JCb251c0F3YXJkZWQgPSBmYWxzZTtcbiAgICB0aGlzLnRydWNrU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuY2FsbG91dFRleHQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5sb2FkQmFkZ2VUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3RyZW1vcicsIGZhbHNlKTtcblxuICAgIHRoaXMuYnVpbGRUcmF5Q2FyZHMoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHBpbk5leHRQYXJ0KCk6IGJvb2xlYW4ge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdwaW5uaW5nJykgcmV0dXJuIGZhbHNlO1xuICAgIGNvbnN0IG5leHRJZHggPSB0aGlzLnBpbm5lZE1hc2suZmluZEluZGV4KChwKSA9PiAhcCk7XG4gICAgaWYgKG5leHRJZHggPT09IC0xKSByZXR1cm4gZmFsc2U7XG4gICAgdGhpcy5waW5QYXJ0KG5leHRJZHgpO1xuICAgIHJldHVybiB0cnVlO1xuICB9XG5cbiAgcHVibGljIHBpblBhcnQoaW5kZXg6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucGhhc2UgIT09ICdwaW5uaW5nJykgcmV0dXJuO1xuICAgIGlmIChpbmRleCA8IDAgfHwgaW5kZXggPiAyIHx8IHRoaXMucGlubmVkTWFza1tpbmRleF0pIHJldHVybjtcblxuICAgIHRoaXMucGlubmVkTWFza1tpbmRleF0gPSB0cnVlO1xuICAgIGNvbnN0IGNhcmQgPSB0aGlzLnRyYXlDYXJkc1tpbmRleF07XG4gICAgaWYgKGNhcmQpIHtcbiAgICAgIGNhcmQucGlubmVkID0gdHJ1ZTtcbiAgICAgIGNhcmQuY29udGFpbmVyLnNldFBvc2l0aW9uKGNhcmQuaG9tZVgsIGNhcmQuaG9tZVkpO1xuICAgICAgY2FyZC5jb250YWluZXIuc2V0U2NhbGUoMC45NSk7XG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXRBbHBoYSgwLjM4KTtcbiAgICAgIGNhcmQuc3ViTGFiZWwuc2V0VGV4dCgnUElOTkVEIFx1MjcxMycpO1xuICAgICAgY2FyZC5zdWJMYWJlbC5zZXRDb2xvcignIzQzZDE4ZCcpO1xuICAgIH1cblxuICAgIHdvcmtzaG9wQXVkaW8ucGxheVNmeCgncGluX2NsaWNrJywgeyByYXRlOiAwLjk0ICsgaW5kZXggKiAwLjA4IH0pO1xuICAgIGlmIChuYXZpZ2F0b3IudmlicmF0ZSkgbmF2aWdhdG9yLnZpYnJhdGUoMTIpO1xuXG4gICAgLy8gU3Bhd24gYSB0aW55IGJyYXNzIGNsaWNrIHNwYXJrIGF0IHRoZSBjb3JyZXNwb25kaW5nIHBpblxuICAgIGNvbnN0IHBpbnMgPSB0aGlzLmdldFNjcmVlblBpbnMoMS4wKTtcbiAgICBjb25zdCBzcGFya1RhcmdldCA9IGluZGV4ID09PSAwID8gcGlucy5hIDogaW5kZXggPT09IDEgPyBwaW5zLmIgOiBwaW5zLmM7XG4gICAgdGhpcy5zcGF3blNwYXJrcyhzcGFya1RhcmdldC54LCBzcGFya1RhcmdldC55LCAxMCwgMHhmZmQzNmUpO1xuXG4gICAgLy8gQ2hlY2sgaWYgYWxsIDMgcGFydHMgYXJlIG5vdyBwaW5uZWRcbiAgICBpZiAodGhpcy5waW5uZWRNYXNrWzBdICYmIHRoaXMucGlubmVkTWFza1sxXSAmJiB0aGlzLnBpbm5lZE1hc2tbMl0pIHtcbiAgICAgIHRoaXMucGhhc2UgPSAnYW5pbWF0aW5nX2hpbmdlJztcbiAgICAgIHRoaXMuaGluZ2VBbmltVCA9IDA7XG4gICAgICB0aGlzLmhpbmdlTG9ja2VkUGxheWVkID0gZmFsc2U7XG4gICAgICB0aGlzLnNldFRyYXlWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHN1Ym1pdFZlcmRpY3QodmVyZGljdDogVHJ1c3NWZXJkaWN0KTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3ZlcmRpY3QnKSByZXR1cm47XG5cbiAgICBjb25zdCBjb3JyZWN0ID0gdmVyZGljdCA9PT0gdGhpcy5jdXJyZW50Q2hhbGxlbmdlLnZlcmRpY3Q7XG4gICAgdGhpcy52ZXJkaWN0Q29ycmVjdFBlbmRpbmcgPSBjb3JyZWN0O1xuXG4gICAgaWYgKGNvcnJlY3QpIHtcbiAgICAgIHRoaXMuY29tYm8gKz0gMTtcbiAgICAgIHRoaXMuYmVzdENvbWJvID0gTWF0aC5tYXgodGhpcy5iZXN0Q29tYm8sIHRoaXMuY29tYm8pO1xuICAgICAgY29uc3QgbXVsdCA9IDEgKyBNYXRoLm1pbih0aGlzLmNvbWJvIC0gMSwgNSkgKiAwLjI1O1xuICAgICAgY29uc3QgYmFzZVB0cyA9IDIwMDtcbiAgICAgIGxldCBlYXJuZWQgPSBNYXRoLnJvdW5kKGJhc2VQdHMgKiBtdWx0KTtcblxuICAgICAgaWYgKHRoaXMuY3VycmVudENoYWxsZW5nZS5oYXNUcmVtb3IgJiYgdGhpcy5jdXJyZW50Q2hhbGxlbmdlLnZlcmRpY3QgPT09ICd1bmlxdWUnICYmICF0aGlzLnRyZW1vckJvbnVzQXdhcmRlZCkge1xuICAgICAgICB0aGlzLnRyZW1vckJvbnVzQXdhcmRlZCA9IHRydWU7XG4gICAgICAgIGVhcm5lZCArPSAxNTA7XG4gICAgICB9XG5cbiAgICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgICAgaWYgKHRoaXMuc2NvcmUgPiB0aGlzLmhpZ2hTY29yZSkge1xuICAgICAgICB0aGlzLmhpZ2hTY29yZSA9IHRoaXMuc2NvcmU7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmNvbWJvID49IDIpIHtcbiAgICAgICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCdjb21ib19jaGltZScpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCdtYWduZXRpY19sb2NrJyk7XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmN1cnJlbnRDaGFsbGVuZ2UudmVyZGljdCAhPT0gJ2ltcG9zc2libGUnKSB7XG4gICAgICAgIC8vIExhdW5jaCBtaW5pYXR1cmUgbG9hZC10ZXN0IHRydWNrIGFjcm9zcyB0aGUgYnJpZGdlIHRydXNzIVxuICAgICAgICB0aGlzLnBoYXNlID0gJ3RydWNrX3Rlc3QnO1xuICAgICAgICB0aGlzLnRydWNrVCA9IDA7XG4gICAgICAgIHRoaXMudHJ1Y2tTcHJpdGUuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCd0cnVja19ydW1ibGUnKTtcbiAgICAgICAgaWYgKHRoaXMuY3VycmVudENoYWxsZW5nZS5oYXNUcmVtb3IgJiYgIXRoaXMudHJlbW9yVHJpZ2dlcmVkVGhpc1JvdW5kKSB7XG4gICAgICAgICAgdGhpcy50cmlnZ2VyVHJlbW9yKCk7XG4gICAgICAgIH1cbiAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFJlamVjdGVkIHVuc2FmZSBzcGFuIGltbWVkaWF0ZWx5XG4gICAgICAgIHRoaXMucGhhc2UgPSAnZmVlZGJhY2snO1xuICAgICAgICB0aGlzLmNhbGxvdXRUZXh0XG4gICAgICAgICAgLnNldFRleHQoJ1JFSkVDVEVEIFx1MjAxNCBCUklER0UgU0FWRUQhJylcbiAgICAgICAgICAuc2V0Q29sb3IoJyM0M2QxOGQnKVxuICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICB0aGlzLmVtaXRGZWVkYmFjayh0cnVlKTtcbiAgICAgIH1cbiAgICB9IGVsc2Uge1xuICAgICAgLy8gV3JvbmcgdmVyZGljdFxuICAgICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCd3cm9uZ19idXp6Jyk7XG4gICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgyMjAsIDAuMDA4KTtcbiAgICAgIHRoaXMuY29tYm8gPSAwO1xuICAgICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDAsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICAgIHRoaXMucGhhc2UgPSAnZmVlZGJhY2snO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHRoaXMuZW1pdEZlZWRiYWNrKGZhbHNlKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbmV4dENvbnRyYWN0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG4gICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCd1aV9jbGljaycpO1xuXG4gICAgaWYgKHRoaXMubGl2ZXMgPD0gMCkge1xuICAgICAgdGhpcy5zY3JlZW4gPSAnZ2FtZW92ZXInO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHRoaXMuYnVzLmVtaXQoJ3NoaWZ0RW5kZWQnLCB7XG4gICAgICAgIHZpY3Rvcnk6IGZhbHNlLFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgICAgYmVzdENvbWJvOiB0aGlzLmJlc3RDb21ibyxcbiAgICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLmNvbnRyYWN0SW5kZXggKyAxID49IFNISUZUX0NIQUxMRU5HRVMubGVuZ3RoKSB7XG4gICAgICB0aGlzLnNjcmVlbiA9ICd2aWN0b3J5JztcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICB0aGlzLmJ1cy5lbWl0KCdzaGlmdEVuZGVkJywge1xuICAgICAgICB2aWN0b3J5OiB0cnVlLFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgICAgYmVzdENvbWJvOiB0aGlzLmJlc3RDb21ibyxcbiAgICAgICAgaGlnaFNjb3JlOiB0aGlzLmhpZ2hTY29yZSxcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIHRoaXMubG9hZENvbnRyYWN0KHRoaXMuY29udHJhY3RJbmRleCArIDEpO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW11bGF0aW9uKHNlY29uZHM6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gMSAvIDYwO1xuICAgIGNvbnN0IHN0ZXBzID0gTWF0aC5tYXgoMSwgTWF0aC5yb3VuZChzZWNvbmRzIC8gZHQpKTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgIHRoaXMuYWR2YW5jZVRpY2soZHQpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRTdGF0ZVNuYXBzaG90KCk6IEdhbWVTdGF0ZVNuYXBzaG90IHtcbiAgICBjb25zdCBwaW5uZWRDb3VudCA9IHRoaXMucGlubmVkTWFzay5maWx0ZXIoQm9vbGVhbikubGVuZ3RoO1xuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW46IHRoaXMuc2NyZWVuLFxuICAgICAgcGhhc2U6IHRoaXMucGhhc2UsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBjb21ibzogdGhpcy5jb21ibyxcbiAgICAgIGJlc3RDb21ibzogdGhpcy5iZXN0Q29tYm8sXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIG1heExpdmVzOiB0aGlzLm1heExpdmVzLFxuICAgICAgY29udHJhY3RJbmRleDogdGhpcy5jb250cmFjdEluZGV4LFxuICAgICAgdG90YWxDb250cmFjdHM6IFNISUZUX0NIQUxMRU5HRVMubGVuZ3RoLFxuICAgICAgcGlubmVkQ291bnQsXG4gICAgICBjdXJyZW50VmVyZGljdDogdGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyA/IHRoaXMuY3VycmVudENoYWxsZW5nZS52ZXJkaWN0IDogbnVsbCxcbiAgICAgIGN1cnJlbnRNb2RlOiB0aGlzLnNjcmVlbiA9PT0gJ3BsYXlpbmcnID8gdGhpcy5jdXJyZW50Q2hhbGxlbmdlLm1vZGUgOiBudWxsLFxuICAgICAgdHJlbW9yQWN0aXZlOiB0aGlzLnRyZW1vckFjdGl2ZSxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICBwaW5uZWRQYXJ0czogcGlubmVkQ291bnQsXG4gICAgICAgIGNvbWJvOiB0aGlzLmNvbWJvLFxuICAgICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIH0sXG4gICAgfTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpKTtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdEZlZWRiYWNrKGNvcnJlY3Q6IGJvb2xlYW4pOiB2b2lkIHtcbiAgICBjb25zdCBjaCA9IHRoaXMuY3VycmVudENoYWxsZW5nZTtcbiAgICBjb25zdCB2ZXJkaWN0V29yZCA9XG4gICAgICBjaC52ZXJkaWN0ID09PSAndW5pcXVlJ1xuICAgICAgICA/ICdVTklRVUUgVFJVU1MnXG4gICAgICAgIDogY2gudmVyZGljdCA9PT0gJ211bHRpcGxlJ1xuICAgICAgICAgID8gJ01BTlkgVFJJQU5HTEVTJ1xuICAgICAgICAgIDogJ05PIFRSSUFOR0xFJztcbiAgICBjb25zdCBoZWFkaW5nID0gY29ycmVjdFxuICAgICAgPyBjaC52ZXJkaWN0ID09PSAnaW1wb3NzaWJsZSdcbiAgICAgICAgPyAnVU5TQUZFIFNQQU4gUkVKRUNURUQhJ1xuICAgICAgICA6IGBUUlVTUyBDRVJUSUZJRUQgXHUwMEI3ICR7Y2gudHJ1Y2tUb25zfXQgUEFTUyFgXG4gICAgICA6IGBNSVNNQVRDSCBcdTIwMTQgQU5TV0VSOiAke3ZlcmRpY3RXb3JkfWA7XG5cbiAgICB0aGlzLmJ1cy5lbWl0KCdmZWVkYmFjaycsIHtcbiAgICAgIGNvcnJlY3QsXG4gICAgICBoZWFkaW5nLFxuICAgICAgbWF0aDogYCR7Y2guZm9ybXVsYVN1bW1hcnl9IFx1MjAxNCAke2NoLmV4cGxhbmF0aW9ufWAsXG4gICAgICBpc0xhc3RDb250cmFjdDogdGhpcy5jb250cmFjdEluZGV4ICsgMSA+PSBTSElGVF9DSEFMTEVOR0VTLmxlbmd0aCxcbiAgICAgIGdhbWVPdmVyOiB0aGlzLmxpdmVzIDw9IDAsXG4gICAgfSk7XG4gIH1cblxuICAvLyAtLS0tIEludGVyYWN0aXZlIENvbXBvbmVudCBUcmF5IC0tLS1cblxuICBwcml2YXRlIGNsZWFyVHJheUNhcmRzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLnRyYXlDYXJkcykge1xuICAgICAgY2FyZC5jb250YWluZXIuZGVzdHJveSh0cnVlKTtcbiAgICB9XG4gICAgdGhpcy50cmF5Q2FyZHMgPSBbXTtcbiAgfVxuXG4gIHByaXZhdGUgc2V0VHJheVZpc2libGUodmlzaWJsZTogYm9vbGVhbik6IHZvaWQge1xuICAgIGZvciAoY29uc3QgY2FyZCBvZiB0aGlzLnRyYXlDYXJkcykge1xuICAgICAgY2FyZC5jb250YWluZXIuc2V0VmlzaWJsZSh2aXNpYmxlKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGJ1aWxkVHJheUNhcmRzKCk6IHZvaWQge1xuICAgIHRoaXMuY2xlYXJUcmF5Q2FyZHMoKTtcbiAgICBjb25zdCBwYXJ0cyA9IHRoaXMuY3VycmVudENoYWxsZW5nZS5wYXJ0cztcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDM7IGkrKykge1xuICAgICAgY29uc3QgcGFydCA9IHBhcnRzW2ldO1xuICAgICAgY29uc3QgY29udGFpbmVyID0gdGhpcy5hZGQuY29udGFpbmVyKDAsIDApLnNldERlcHRoKDEzKTtcbiAgICAgIGNvbnN0IGJnID0gdGhpcy5hZGQuZ3JhcGhpY3MoKTtcbiAgICAgIGNvbnN0IGljb25LZXkgPSBwYXJ0LmtpbmQgPT09ICdzaWRlJyA/ICdzdGVlbF9naXJkZXInIDogJ2FuZ2xlX2JyYWNrZXQnO1xuICAgICAgY29uc3QgaWNvbiA9IHRoaXMuYWRkLmltYWdlKDAsIC0xMCwgaWNvbktleSkuc2V0T3JpZ2luKDAuNSwgMC41KTtcblxuICAgICAgY29uc3QgbGFiZWwgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCgwLCAxOCwgYCR7cGFydC5sYWJlbH0gJHtwYXJ0LmtpbmQgPT09ICdzaWRlJyA/ICdHSVJERVInIDogJ0FOR0xFJ31gLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICAgIGZvbnRTdHlsZTogJ2JvbGQnLFxuICAgICAgICAgIGNvbG9yOiAnI2Y0ZWVkYycsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb25zdCBzdWJMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KDAsIDM1LCAnVEFQIE9SIERSQUcnLCB7XG4gICAgICAgICAgZm9udEZhbWlseTogJ1NwYWNlTW9ubywgbW9ub3NwYWNlJyxcbiAgICAgICAgICBmb250U2l6ZTogJzEwcHgnLFxuICAgICAgICAgIGNvbG9yOiAnI2U2YjE0YScsXG4gICAgICAgIH0pXG4gICAgICAgIC5zZXRPcmlnaW4oMC41LCAwLjUpO1xuXG4gICAgICBjb250YWluZXIuYWRkKFtiZywgaWNvbiwgbGFiZWwsIHN1YkxhYmVsXSk7XG4gICAgICBjb250YWluZXIuc2V0SW50ZXJhY3RpdmUobmV3IFBoYXNlci5HZW9tLlJlY3RhbmdsZSgtOTUsIC00NSwgMTkwLCA5MCksIFBoYXNlci5HZW9tLlJlY3RhbmdsZS5Db250YWlucyk7XG5cbiAgICAgIGNvbnRhaW5lci5vbigncG9pbnRlcmRvd24nLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5waGFzZSAhPT0gJ3Bpbm5pbmcnKSByZXR1cm47XG4gICAgICAgIGlmICh0aGlzLnBpbm5lZE1hc2tbaV0pIHJldHVybjtcbiAgICAgICAgd29ya3Nob3BBdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgICB0aGlzLmRyYWdnaW5nSW5kZXggPSBpO1xuICAgICAgICB0aGlzLmRyYWdTdGFydFBvcyA9IHsgeDogcG9pbnRlci54LCB5OiBwb2ludGVyLnkgfTtcbiAgICAgICAgdGhpcy5kcmFnTW92ZWQgPSBmYWxzZTtcbiAgICAgICAgY29udGFpbmVyLnNldERlcHRoKDIwKTtcbiAgICAgIH0pO1xuXG4gICAgICB0aGlzLnRyYXlDYXJkcy5wdXNoKHtcbiAgICAgICAgcGFydCxcbiAgICAgICAgaW5kZXg6IGksXG4gICAgICAgIGNvbnRhaW5lcixcbiAgICAgICAgYmcsXG4gICAgICAgIGljb24sXG4gICAgICAgIGxhYmVsLFxuICAgICAgICBzdWJMYWJlbCxcbiAgICAgICAgaG9tZVg6IDAsXG4gICAgICAgIGhvbWVZOiAwLFxuICAgICAgICB3aWR0aDogMTkwLFxuICAgICAgICBoZWlnaHQ6IDg2LFxuICAgICAgICBwaW5uZWQ6IGZhbHNlLFxuICAgICAgfSk7XG4gICAgfVxuICAgIHRoaXMucmVidWlsZFRyYXlDYXJkc0xheW91dCgpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkVHJheUNhcmRzTGF5b3V0KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRyYXlDYXJkcy5sZW5ndGggPT09IDApIHJldHVybjtcbiAgICBjb25zdCB7IHcsIGgsIGNvbXBhY3QgfSA9IHRoaXMubGF5b3V0O1xuICAgIGNvbnN0IGNhcmRXID0gTWF0aC5taW4oMjA2LCBNYXRoLm1heCgxMTYsICh3IC0gNjQpIC8gMyAtIDE0KSk7XG4gICAgY29uc3QgY2FyZEggPSBjb21wYWN0ID8gNjggOiA4ODtcbiAgICBjb25zdCBnYXAgPSBjb21wYWN0ID8gMTAgOiAxODtcbiAgICBjb25zdCB0b3RhbFcgPSBjYXJkVyAqIDMgKyBnYXAgKiAyO1xuICAgIGNvbnN0IHN0YXJ0WCA9ICh3IC0gdG90YWxXKSAqIDAuNSArIGNhcmRXICogMC41O1xuICAgIGNvbnN0IGNlbnRlclkgPSBoIC0gKGNvbXBhY3QgPyA0NCA6IDYyKTtcblxuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgdGhpcy50cmF5Q2FyZHMubGVuZ3RoOyBpKyspIHtcbiAgICAgIGNvbnN0IGNhcmQgPSB0aGlzLnRyYXlDYXJkc1tpXTtcbiAgICAgIGNhcmQud2lkdGggPSBjYXJkVztcbiAgICAgIGNhcmQuaGVpZ2h0ID0gY2FyZEg7XG4gICAgICBjYXJkLmhvbWVYID0gc3RhcnRYICsgaSAqIChjYXJkVyArIGdhcCk7XG4gICAgICBjYXJkLmhvbWVZID0gY2VudGVyWTtcblxuICAgICAgY2FyZC5iZy5jbGVhcigpO1xuICAgICAgY2FyZC5iZy5maWxsU3R5bGUoMHgwZTFkMmYsIDAuOTIpO1xuICAgICAgY2FyZC5iZy5maWxsUm91bmRlZFJlY3QoLWNhcmRXICogMC41LCAtY2FyZEggKiAwLjUsIGNhcmRXLCBjYXJkSCwgMTApO1xuICAgICAgY2FyZC5iZy5saW5lU3R5bGUoMiwgMHhlNmIxNGEsIDAuNzIpO1xuICAgICAgY2FyZC5iZy5zdHJva2VSb3VuZGVkUmVjdCgtY2FyZFcgKiAwLjUsIC1jYXJkSCAqIDAuNSwgY2FyZFcsIGNhcmRILCAxMCk7XG5cbiAgICAgIGlmIChjYXJkLnBhcnQua2luZCA9PT0gJ3NpZGUnKSB7XG4gICAgICAgIGNvbnN0IGxlblJhdGlvID0gUGhhc2VyLk1hdGguQ2xhbXAoY2FyZC5wYXJ0LnZhbHVlIC8gMTAsIDAuNDgsIDEuMCk7XG4gICAgICAgIGNvbnN0IHRhcmdldFcgPSAoY2FyZFcgLSAyOCkgKiBsZW5SYXRpbztcbiAgICAgICAgY2FyZC5pY29uLnNldERpc3BsYXlTaXplKHRhcmdldFcsIGNvbXBhY3QgPyAxOCA6IDI0KTtcbiAgICAgICAgY2FyZC5pY29uLnNldFBvc2l0aW9uKDAsIGNvbXBhY3QgPyAtMTQgOiAtMTcpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3QgcyA9IGNvbXBhY3QgPyAzMCA6IDQwO1xuICAgICAgICBjYXJkLmljb24uc2V0RGlzcGxheVNpemUocywgcyk7XG4gICAgICAgIGNhcmQuaWNvbi5zZXRQb3NpdGlvbigwLCBjb21wYWN0ID8gLTEzIDogLTE2KTtcbiAgICAgIH1cblxuICAgICAgY2FyZC5sYWJlbC5zZXRGb250U2l6ZShjb21wYWN0ID8gJzEzcHgnIDogJzE1cHgnKTtcbiAgICAgIGNhcmQubGFiZWwuc2V0UG9zaXRpb24oMCwgY29tcGFjdCA/IDEyIDogMTYpO1xuICAgICAgY2FyZC5zdWJMYWJlbC5zZXRWaXNpYmxlKCFjb21wYWN0KTtcbiAgICAgIGNhcmQuc3ViTGFiZWwuc2V0UG9zaXRpb24oMCwgMzIpO1xuXG4gICAgICBjYXJkLmNvbnRhaW5lci5zZXRJbnRlcmFjdGl2ZShcbiAgICAgICAgbmV3IFBoYXNlci5HZW9tLlJlY3RhbmdsZSgtY2FyZFcgKiAwLjUsIC1jYXJkSCAqIDAuNSwgY2FyZFcsIGNhcmRIKSxcbiAgICAgICAgUGhhc2VyLkdlb20uUmVjdGFuZ2xlLkNvbnRhaW5zLFxuICAgICAgKTtcblxuICAgICAgaWYgKHRoaXMuZHJhZ2dpbmdJbmRleCAhPT0gaSkge1xuICAgICAgICBjYXJkLmNvbnRhaW5lci5zZXRQb3NpdGlvbihjYXJkLmhvbWVYLCBjYXJkLmhvbWVZKTtcbiAgICAgIH1cbiAgICAgIGNhcmQuY29udGFpbmVyLnNldFZpc2libGUodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiB0aGlzLnBoYXNlID09PSAncGlubmluZycpO1xuICAgIH1cbiAgfVxuXG4gIC8vIC0tLS0gTWFpbiBVcGRhdGUgTG9vcCAtLS0tXG5cbiAgdXBkYXRlKF90aW1lOiBudW1iZXIsIGRlbHRhOiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBkdCA9IE1hdGgubWluKGRlbHRhIC8gMTAwMCwgMC4wNSk7XG4gICAgdGhpcy5hZHZhbmNlVGljayhkdCk7XG4gIH1cblxuICBwcml2YXRlIGFkdmFuY2VUaWNrKGR0OiBudW1iZXIpOiB2b2lkIHtcbiAgICB0aGlzLmVsYXBzZWQgKz0gZHQ7XG5cbiAgICAvLyBVcGRhdGUgdHJlbW9yIHRpbWVyXG4gICAgaWYgKHRoaXMudHJlbW9yQWN0aXZlKSB7XG4gICAgICB0aGlzLnRyZW1vclRpbWVyIC09IGR0O1xuICAgICAgaWYgKHRoaXMudHJlbW9yVGltZXIgPD0gMCkge1xuICAgICAgICB0aGlzLnRyZW1vckFjdGl2ZSA9IGZhbHNlO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCd0cmVtb3InLCBmYWxzZSk7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gVXBkYXRlIHBhcnRpY2xlc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLnNwYXJrcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgcCA9IHRoaXMuc3BhcmtzW2ldO1xuICAgICAgcC5saWZlIC09IGR0O1xuICAgICAgaWYgKHAubGlmZSA8PSAwKSB7XG4gICAgICAgIHRoaXMuc3BhcmtzLnNwbGljZShpLCAxKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHAueCArPSBwLnZ4ICogZHQ7XG4gICAgICAgIHAueSArPSBwLnZ5ICogZHQ7XG4gICAgICAgIHAudnggKj0gMC45NDtcbiAgICAgICAgcC52eSAqPSAwLjk0O1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRpdGxlIHNjcmVlbiBsaXZlIGFtYmllbnQgdHJ1c3MgZGVtb1xuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgdGhpcy50aXRsZURlbW9UICs9IGR0O1xuICAgICAgdGhpcy5yZW5kZXJUaXRsZURlbW8oKTtcbiAgICAgIHRoaXMucmVuZGVyU3BhcmtzKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgLy8gU3BlZWQgYm9udXMgZnJvbSBjb21ibyBtdWx0aXBsaWVyIVxuICAgIGNvbnN0IGNvbWJvU3BlZWQgPSAxICsgTWF0aC5taW4odGhpcy5jb21ibywgNSkgKiAwLjE0O1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdhbmltYXRpbmdfaGluZ2UnKSB7XG4gICAgICB0aGlzLmhpbmdlQW5pbVQgPSBNYXRoLm1pbigxLCB0aGlzLmhpbmdlQW5pbVQgKyBkdCAqIDEuMTUgKiBjb21ib1NwZWVkKTtcblxuICAgICAgLy8gVHJpZ2dlciBsb2NrL3NuYXAgZmVlZGJhY2sgYXQga2V5IG1vbWVudFxuICAgICAgaWYgKCF0aGlzLmhpbmdlTG9ja2VkUGxheWVkKSB7XG4gICAgICAgIGlmICh0aGlzLmN1cnJlbnRHZW9tLmNsb3NlcyAmJiB0aGlzLmhpbmdlQW5pbVQgPj0gMC45Nikge1xuICAgICAgICAgIHRoaXMuaGluZ2VMb2NrZWRQbGF5ZWQgPSB0cnVlO1xuICAgICAgICAgIHdvcmtzaG9wQXVkaW8ucGxheVNmeCgnbWFnbmV0aWNfbG9jaycpO1xuICAgICAgICAgIGNvbnN0IHBpbnMgPSB0aGlzLmdldFNjcmVlblBpbnMoMS4wKTtcbiAgICAgICAgICB0aGlzLnNwYXduU3BhcmtzKHBpbnMuYy54LCBwaW5zLmMueSwgMjgsIHRoaXMuY3VycmVudENoYWxsZW5nZS52ZXJkaWN0ID09PSAnbXVsdGlwbGUnID8gMHg1OGM5ZjUgOiAweGZmZDM2ZSk7XG4gICAgICAgICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoMTEwLCAwLjAwNCk7XG4gICAgICAgICAgaWYgKHRoaXMuY3VycmVudENoYWxsZW5nZS5oYXNUcmVtb3IgJiYgdGhpcy5jdXJyZW50Q2hhbGxlbmdlLnZlcmRpY3QgIT09ICd1bmlxdWUnKSB7XG4gICAgICAgICAgICB0aGlzLnRyaWdnZXJUcmVtb3IoKTtcbiAgICAgICAgICB9XG4gICAgICAgIH0gZWxzZSBpZiAoIXRoaXMuY3VycmVudEdlb20uY2xvc2VzICYmIHRoaXMuaGluZ2VBbmltVCA+PSAwLjc4KSB7XG4gICAgICAgICAgdGhpcy5oaW5nZUxvY2tlZFBsYXllZCA9IHRydWU7XG4gICAgICAgICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCdtZXRhbGxpY19zbmFwJyk7XG4gICAgICAgICAgY29uc3QgcGlucyA9IHRoaXMuZ2V0U2NyZWVuUGlucygxLjApO1xuICAgICAgICAgIHRoaXMuc3Bhd25TcGFya3MoKHBpbnMuYS54ICsgcGlucy5iLngpICogMC41LCBwaW5zLmEueSwgMTgsIDB4ZWY1YjUyKTtcbiAgICAgICAgICB0aGlzLmNhbWVyYXMubWFpbi5zaGFrZSgxMzAsIDAuMDA1KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5oaW5nZUFuaW1UID49IDEpIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICd2ZXJkaWN0JztcbiAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMucGhhc2UgPT09ICd0cnVja190ZXN0Jykge1xuICAgICAgdGhpcy50cnVja1QgKz0gZHQgKiAwLjY4ICogY29tYm9TcGVlZDtcbiAgICAgIGlmICh0aGlzLnRydWNrVCA+PSAxKSB7XG4gICAgICAgIHRoaXMudHJ1Y2tUID0gMTtcbiAgICAgICAgdGhpcy50cnVja1Nwcml0ZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICAgICAgdGhpcy5sb2FkQmFkZ2VUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgICAgICB0aGlzLnBoYXNlID0gJ2ZlZWRiYWNrJztcbiAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgICAgdGhpcy5lbWl0RmVlZGJhY2sodGhpcy52ZXJkaWN0Q29ycmVjdFBlbmRpbmcpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMucmVuZGVyV29ya3Nob3BKaWcoKTtcbiAgICB0aGlzLnJlbmRlclNwYXJrcygpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyVHJlbW9yKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnRyZW1vclRyaWdnZXJlZFRoaXNSb3VuZCkgcmV0dXJuO1xuICAgIHRoaXMudHJlbW9yVHJpZ2dlcmVkVGhpc1JvdW5kID0gdHJ1ZTtcbiAgICB0aGlzLnRyZW1vckFjdGl2ZSA9IHRydWU7XG4gICAgdGhpcy50cmVtb3JUaW1lciA9IDEuMjU7XG4gICAgd29ya3Nob3BBdWRpby5wbGF5U2Z4KCd0cmVtb3JfcnVtYmxlJyk7XG4gICAgdGhpcy5jYW1lcmFzLm1haW4uc2hha2UoOTUwLCAwLjAwNzUpO1xuICAgIHRoaXMuYnVzLmVtaXQoJ3RyZW1vcicsIHRydWUpO1xuICAgIC8vIER1c3QgbW90ZXNcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IDE0OyBpKyspIHtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKDgwLCBNYXRoLm1heCgxMDAsIHRoaXMubGF5b3V0LncgLSA4MCkpLFxuICAgICAgICB5OiBQaGFzZXIuTWF0aC5CZXR3ZWVuKDgwLCBNYXRoLm1heCgxMDAsIHRoaXMubGF5b3V0LmggLSAxNDApKSxcbiAgICAgICAgdng6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMjUsIDI1KSxcbiAgICAgICAgdnk6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigtMjAsIDIwKSxcbiAgICAgICAgbGlmZTogMC44NSxcbiAgICAgICAgbWF4TGlmZTogMC44NSxcbiAgICAgICAgc2l6ZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDIsIDQpLFxuICAgICAgICBjb2xvcjogMHhlNmIxNGEsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHNwYXduU3BhcmtzKHg6IG51bWJlciwgeTogbnVtYmVyLCBjb3VudDogbnVtYmVyLCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgZm9yIChsZXQgaSA9IDA7IGkgPCBjb3VudDsgaSsrKSB7XG4gICAgICBjb25zdCBhbmcgPSAoTWF0aC5QSSAqIDIgKiBpKSAvIGNvdW50ICsgUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKC0wLjIyLCAwLjIyKTtcbiAgICAgIGNvbnN0IHNwZCA9IFBoYXNlci5NYXRoLkZsb2F0QmV0d2Vlbig4NSwgMjYwKTtcbiAgICAgIHRoaXMuc3BhcmtzLnB1c2goe1xuICAgICAgICB4LFxuICAgICAgICB5LFxuICAgICAgICB2eDogTWF0aC5jb3MoYW5nKSAqIHNwZCxcbiAgICAgICAgdnk6IE1hdGguc2luKGFuZykgKiBzcGQsXG4gICAgICAgIGxpZmU6IFBoYXNlci5NYXRoLkZsb2F0QmV0d2VlbigwLjI4LCAwLjU4KSxcbiAgICAgICAgbWF4TGlmZTogMC41OCxcbiAgICAgICAgc2l6ZTogUGhhc2VyLk1hdGguRmxvYXRCZXR3ZWVuKDIuNSwgNS41KSxcbiAgICAgICAgY29sb3IsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICAvLyAtLS0tIFNjcmVlbiBDb29yZGluYXRlIEhlbHBlcnMgLS0tLVxuXG4gIHByaXZhdGUgZ2V0U2NyZWVuUGlucyhzY2FsZU11bHQgPSAxLjApOiB7IGE6IFZlYzI7IGI6IFZlYzI7IGM6IFZlYzI7IGNBbHQ/OiBWZWMyIH0ge1xuICAgIGNvbnN0IGcgPSB0aGlzLmN1cnJlbnRHZW9tO1xuICAgIGNvbnN0IHBwbSA9IHRoaXMubGF5b3V0LnB4UGVyTWV0ZXIgKiBzY2FsZU11bHQ7XG4gICAgY29uc3QgbWlkWCA9IChnLmEueCArIGcuYi54KSAqIDAuNTtcbiAgICBjb25zdCBqaXR0ZXJYID0gdGhpcy50cmVtb3JBY3RpdmUgPyBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiA1OCkgKiAzLjUgOiAwO1xuICAgIGNvbnN0IGppdHRlclkgPSB0aGlzLnRyZW1vckFjdGl2ZSA/IE1hdGguY29zKHRoaXMuZWxhcHNlZCAqIDY0KSAqIDIuNSA6IDA7XG5cbiAgICBjb25zdCB0b1NjcmVlbiA9IChwdDogVmVjMik6IFZlYzIgPT4gKHtcbiAgICAgIHg6IHRoaXMubGF5b3V0LmppZ0NlbnRlclggKyAocHQueCAtIG1pZFgpICogcHBtICsgaml0dGVyWCxcbiAgICAgIHk6IHRoaXMubGF5b3V0LmRlY2tZICsgcHQueSAqIHBwbSArIGppdHRlclksXG4gICAgfSk7XG5cbiAgICByZXR1cm4ge1xuICAgICAgYTogdG9TY3JlZW4oZy5hKSxcbiAgICAgIGI6IHRvU2NyZWVuKGcuYiksXG4gICAgICBjOiB0b1NjcmVlbihnLmMpLFxuICAgICAgY0FsdDogZy5jQWx0ID8gdG9TY3JlZW4oZy5jQWx0KSA6IHVuZGVmaW5lZCxcbiAgICB9O1xuICB9XG5cbiAgLy8gLS0tLSBSZW5kZXJlcnMgLS0tLVxuXG4gIHByaXZhdGUgcmVuZGVyVGl0bGVEZW1vKCk6IHZvaWQge1xuICAgIHRoaXMuamlnR2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmNsZWFyKCk7XG4gICAgdGhpcy5oaWRlRGltVGV4dHMoKTtcbiAgICB0aGlzLmNhbGxvdXRUZXh0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMubG9hZEJhZGdlVGV4dC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLnRydWNrU3ByaXRlLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuYnJhY2tldEEuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5icmFja2V0Qi5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJyYWNrZXRDLnNldFZpc2libGUoZmFsc2UpO1xuXG4gICAgY29uc3QgeyBqaWdDZW50ZXJYLCBkZWNrWSwgcHhQZXJNZXRlciB9ID0gdGhpcy5sYXlvdXQ7XG4gICAgY29uc3QgYmFzZVB4ID0gOCAqIHB4UGVyTWV0ZXI7XG4gICAgY29uc3QgYSA9IHsgeDogamlnQ2VudGVyWCAtIGJhc2VQeCAqIDAuNSwgeTogZGVja1kgfTtcbiAgICBjb25zdCBiID0geyB4OiBqaWdDZW50ZXJYICsgYmFzZVB4ICogMC41LCB5OiBkZWNrWSB9O1xuICAgIGNvbnN0IGMgPSB7IHg6IGppZ0NlbnRlclggLSBiYXNlUHggKiAwLjEyLCB5OiBkZWNrWSAtIDQuOCAqIHB4UGVyTWV0ZXIgfTtcblxuICAgIHRoaXMuZHJhd0JyaWRnZUFidXRtZW50cyhhLCBiKTtcbiAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyQmFzZSwgYSwgYik7XG4gICAgdGhpcy5wbGFjZUdpcmRlcih0aGlzLmdpcmRlckxlZnQsIGEsIGMpO1xuICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJSaWdodCwgYiwgYyk7XG4gICAgdGhpcy5wbGFjZVBpbih0aGlzLnBpbkEsIGEsIDEpO1xuICAgIHRoaXMucGxhY2VQaW4odGhpcy5waW5CLCBiLCAxKTtcbiAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQywgYywgMSk7XG5cbiAgICAvLyBTdWJ0bGUgcHVsc2luZyBnb2xkIGFyY3NcbiAgICBjb25zdCBwdWxzZSA9IDAuNTUgKyAwLjM1ICogTWF0aC5zaW4odGhpcy50aXRsZURlbW9UICogMi4yKTtcbiAgICB0aGlzLmRyYXdBbmdsZUFyYyhhLCBiLCBjLCAzNCwgMHhlNmIxNGEsIHB1bHNlKTtcbiAgICB0aGlzLmRyYXdBbmdsZUFyYyhiLCBjLCBhLCAzNCwgMHhlNmIxNGEsIHB1bHNlKTtcbiAgICB0aGlzLmRyYXdBbmdsZUFyYyhjLCBhLCBiLCAzNCwgMHhlNmIxNGEsIHB1bHNlKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVuZGVyV29ya3Nob3BKaWcoKTogdm9pZCB7XG4gICAgdGhpcy5qaWdHZnguY2xlYXIoKTtcbiAgICB0aGlzLm92ZXJsYXlHZnguY2xlYXIoKTtcbiAgICB0aGlzLmhpZGVEaW1UZXh0cygpO1xuXG4gICAgY29uc3QgY2ggPSB0aGlzLmN1cnJlbnRDaGFsbGVuZ2U7XG4gICAgY29uc3QgZyA9IHRoaXMuY3VycmVudEdlb207XG5cbiAgICAvLyBMaXZlIEFBQSBzY2FsZSBicmVhdGhpbmcgd2hlbiBsb2NrZWRcbiAgICBsZXQgYWN0aXZlU2NhbGUgPSAxLjA7XG4gICAgaWYgKGNoLm1vZGUgPT09ICdBQUEnICYmIGcuY2xvc2VzICYmICh0aGlzLnBoYXNlID09PSAndmVyZGljdCcgfHwgdGhpcy5waGFzZSA9PT0gJ3RydWNrX3Rlc3QnIHx8IHRoaXMucGhhc2UgPT09ICdmZWVkYmFjaycpKSB7XG4gICAgICBhY3RpdmVTY2FsZSA9IDAuOTQgKyAwLjE4ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkICogMi4zKTtcbiAgICB9XG5cbiAgICBjb25zdCBwaW5zID0gdGhpcy5nZXRTY3JlZW5QaW5zKGFjdGl2ZVNjYWxlKTtcbiAgICBjb25zdCByZWZQaW5zID0gdGhpcy5nZXRTY3JlZW5QaW5zKDEuMCk7XG5cbiAgICAvLyBEcmF3IGJyaWRnZSBhYnV0bWVudHMgYW5kIGRyYWZ0aW5nIGRlY2sgbGluZVxuICAgIHRoaXMuZHJhd0JyaWRnZUFidXRtZW50cyhyZWZQaW5zLmEsIHJlZlBpbnMuYik7XG5cbiAgICAvLyBTdWJ0bGUgZHJhZyBndWlkZSB0ZXRoZXIgaWYgZHJhZ2dpbmcgYSBwYXJ0IGZyb20gdHJheVxuICAgIGlmICh0aGlzLmRyYWdnaW5nSW5kZXggIT09IG51bGwgJiYgdGhpcy5waGFzZSA9PT0gJ3Bpbm5pbmcnKSB7XG4gICAgICBjb25zdCBjYXJkID0gdGhpcy50cmF5Q2FyZHNbdGhpcy5kcmFnZ2luZ0luZGV4XTtcbiAgICAgIGNvbnN0IHRhcmdldCA9IHRoaXMuZHJhZ2dpbmdJbmRleCA9PT0gMCA/IHJlZlBpbnMuYSA6IHRoaXMuZHJhZ2dpbmdJbmRleCA9PT0gMSA/IHJlZlBpbnMuYiA6IHJlZlBpbnMuYztcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgMHhmZmQzNmUsIDAuNjUpO1xuICAgICAgdGhpcy5kcmF3RGFzaGVkTGluZSh0aGlzLm92ZXJsYXlHZngsIGNhcmQuY29udGFpbmVyLngsIGNhcmQuY29udGFpbmVyLnksIHRhcmdldC54LCB0YXJnZXQueSwgOCwgNik7XG4gICAgfVxuXG4gICAgLy8gUmVzZXQgc3ByaXRlIHZpc2liaWxpdGllcyBiZWZvcmUgcGxhY2luZyBhY3RpdmUgb25lc1xuICAgIHRoaXMuZ2lyZGVyQmFzZS5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmdpcmRlckxlZnQuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5naXJkZXJSaWdodC5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB0aGlzLmJyYWNrZXRBLnNldFZpc2libGUoZmFsc2UpO1xuICAgIHRoaXMuYnJhY2tldEIuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgdGhpcy5icmFja2V0Qy5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIGNvbnN0IHAwID0gdGhpcy5waW5uZWRNYXNrWzBdO1xuICAgIGNvbnN0IHAxID0gdGhpcy5waW5uZWRNYXNrWzFdO1xuICAgIGNvbnN0IHAyID0gdGhpcy5waW5uZWRNYXNrWzJdO1xuICAgIGNvbnN0IGFsbFBpbm5lZCA9IHAwICYmIHAxICYmIHAyO1xuXG4gICAgLy8gUGluIG1hcmtlcnMgKHNob3cgZW1wdHkgcHVsc2luZyBzb2NrZXQgcmluZ3Mgd2hpbGUgcGlubmluZylcbiAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQSwgcGlucy5hLCBwMCA/IDEgOiAwLjQ1KTtcbiAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQiwgcGlucy5iLCBwMSA/IDEgOiAwLjQ1KTtcbiAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQywgcGlucy5jLCBwMiAmJiBnLmNsb3NlcyA/IDEgOiAwLjMpO1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwaW5uaW5nJykge1xuICAgICAgY29uc3QgcHVsc2UgPSAxOCArIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDYpICogNDtcbiAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lU3R5bGUoMiwgMHhmZmQzNmUsIDAuNyk7XG4gICAgICBpZiAoIXAwKSB0aGlzLm92ZXJsYXlHZnguc3Ryb2tlQ2lyY2xlKHJlZlBpbnMuYS54LCByZWZQaW5zLmEueSwgcHVsc2UpO1xuICAgICAgaWYgKCFwMSkgdGhpcy5vdmVybGF5R2Z4LnN0cm9rZUNpcmNsZShyZWZQaW5zLmIueCwgcmVmUGlucy5iLnksIHB1bHNlKTtcbiAgICAgIGlmICghcDIpIHRoaXMub3ZlcmxheUdmeC5zdHJva2VDaXJjbGUocmVmUGlucy5jLngsIHJlZlBpbnMuYy55LCBwdWxzZSk7XG4gICAgfVxuXG4gICAgLy8gLS0tLSBNb2RlLVNwZWNpZmljIFJlbmRlcmluZyAtLS0tXG4gICAgY29uc3QgZWFzZVQgPSBQaGFzZXIuTWF0aC5FYXNpbmcuQ3ViaWMuT3V0KHRoaXMuaGluZ2VBbmltVCk7XG5cbiAgICBpZiAoY2gubW9kZSA9PT0gJ1NTUycpIHtcbiAgICAgIGlmIChwMCkge1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyQmFzZSwgcGlucy5hLCBwaW5zLmIpO1xuICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDAsIChwaW5zLmEueCArIHBpbnMuYi54KSAqIDAuNSwgcGlucy5hLnkgKyAyNiwgYCR7Zy5zaWRlQUJ9bWAsICcjZjRlZWRjJyk7XG4gICAgICB9XG5cbiAgICAgIGlmIChnLmNsb3Nlcykge1xuICAgICAgICAvLyBMZWZ0ICYgUmlnaHQgYXJtcyBzd2luZyBmcm9tIG9wZW4gcG9zaXRpb24gdG8gQXBleCBDXG4gICAgICAgIGNvbnN0IHRhcmdldEFuZ0EgPSBNYXRoLmF0YW4yKHBpbnMuYy55IC0gcGlucy5hLnksIHBpbnMuYy54IC0gcGlucy5hLngpO1xuICAgICAgICBjb25zdCBzdGFydEFuZ0EgPSAtTWF0aC5QSSAqIDAuNzI7XG4gICAgICAgIGNvbnN0IGN1ckFuZ0EgPSBhbGxQaW5uZWQgPyBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRBbmdBLCB0YXJnZXRBbmdBLCBlYXNlVCkgOiBzdGFydEFuZ0E7XG5cbiAgICAgICAgY29uc3QgdGFyZ2V0QW5nQiA9IE1hdGguYXRhbjIocGlucy5jLnkgLSBwaW5zLmIueSwgcGlucy5jLnggLSBwaW5zLmIueCk7XG4gICAgICAgIGNvbnN0IHN0YXJ0QW5nQiA9IC1NYXRoLlBJICogMC4yODtcbiAgICAgICAgY29uc3QgY3VyQW5nQiA9IGFsbFBpbm5lZCA/IFBoYXNlci5NYXRoLkxpbmVhcihzdGFydEFuZ0IsIHRhcmdldEFuZ0IsIGVhc2VUKSA6IHN0YXJ0QW5nQjtcblxuICAgICAgICBjb25zdCBsZW5MZWZ0ID0gZy5zaWRlQUMgKiB0aGlzLmxheW91dC5weFBlck1ldGVyO1xuICAgICAgICBjb25zdCBsZW5SaWdodCA9IGcuc2lkZUJDICogdGhpcy5sYXlvdXQucHhQZXJNZXRlcjtcblxuICAgICAgICBpZiAocDEpIHtcbiAgICAgICAgICBjb25zdCB0aXBMID0geyB4OiBwaW5zLmEueCArIE1hdGguY29zKGN1ckFuZ0EpICogbGVuTGVmdCwgeTogcGlucy5hLnkgKyBNYXRoLnNpbihjdXJBbmdBKSAqIGxlbkxlZnQgfTtcbiAgICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyTGVmdCwgcGlucy5hLCB0aXBMKTtcbiAgICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDEsIChwaW5zLmEueCArIHRpcEwueCkgKiAwLjUgLSAyNCwgKHBpbnMuYS55ICsgdGlwTC55KSAqIDAuNSAtIDEwLCBgJHtnLnNpZGVBQ31tYCwgJyNmNGVlZGMnKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAocDIpIHtcbiAgICAgICAgICBjb25zdCB0aXBSID0geyB4OiBwaW5zLmIueCArIE1hdGguY29zKGN1ckFuZ0IpICogbGVuUmlnaHQsIHk6IHBpbnMuYi55ICsgTWF0aC5zaW4oY3VyQW5nQikgKiBsZW5SaWdodCB9O1xuICAgICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJSaWdodCwgcGlucy5iLCB0aXBSKTtcbiAgICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDIsIChwaW5zLmIueCArIHRpcFIueCkgKiAwLjUgKyAyNCwgKHBpbnMuYi55ICsgdGlwUi55KSAqIDAuNSAtIDEwLCBgJHtnLnNpZGVCQ31tYCwgJyNmNGVlZGMnKTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChhbGxQaW5uZWQgJiYgdGhpcy5oaW5nZUFuaW1UID49IDAuOTYpIHtcbiAgICAgICAgICB0aGlzLmRyYXdBbmdsZUFyYyhwaW5zLmEsIHBpbnMuYiwgcGlucy5jLCAzMiwgMHg0M2QxOGQsIDAuOSk7XG4gICAgICAgICAgdGhpcy5kcmF3QW5nbGVBcmMocGlucy5iLCBwaW5zLmMsIHBpbnMuYSwgMzIsIDB4NDNkMThkLCAwLjkpO1xuICAgICAgICAgIHRoaXMuZHJhd0FuZ2xlQXJjKHBpbnMuYywgcGlucy5hLCBwaW5zLmIsIDMyLCAweDQzZDE4ZCwgMC45KTtcbiAgICAgICAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQywgcGlucy5jLCAxLjE1KTtcbiAgICAgICAgICBpZiAodGhpcy50cmVtb3JBY3RpdmUpIHtcbiAgICAgICAgICAgIHRoaXMuZHJhd1RyZW1vckhvbGRMaW5lcyhwaW5zLmEsIHBpbnMuYiwgcGlucy5jKTtcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIC8vIFNTUyBJTVBPU1NJQkxFIChhICsgYiA8PSBjKTogQXJtcyBzd2luZyBkb3duIGFuZCBmYWxsIGZsYXQhXG4gICAgICAgIGNvbnN0IGZhbGxUID0gYWxsUGlubmVkID8gTWF0aC5taW4oMSwgdGhpcy5oaW5nZUFuaW1UIC8gMC43OCkgOiAwO1xuICAgICAgICBjb25zdCBib3VuY2UgPSBhbGxQaW5uZWQgJiYgdGhpcy5oaW5nZUFuaW1UID4gMC43OCA/IE1hdGguc2luKCh0aGlzLmhpbmdlQW5pbVQgLSAwLjc4KSAqIE1hdGguUEkgKiA0LjUpICogMC4wOCAqICgxIC0gdGhpcy5oaW5nZUFuaW1UKSA6IDA7XG4gICAgICAgIGNvbnN0IGFuZ0EgPSBQaGFzZXIuTWF0aC5MaW5lYXIoLU1hdGguUEkgKiAwLjM2LCAwLCBQaGFzZXIuTWF0aC5FYXNpbmcuQm91bmNlLk91dChmYWxsVCkpIC0gTWF0aC5hYnMoYm91bmNlKTtcbiAgICAgICAgY29uc3QgYW5nQiA9IFBoYXNlci5NYXRoLkxpbmVhcigtTWF0aC5QSSAqIDAuNjQsIC1NYXRoLlBJLCBQaGFzZXIuTWF0aC5FYXNpbmcuQm91bmNlLk91dChmYWxsVCkpICsgTWF0aC5hYnMoYm91bmNlKTtcblxuICAgICAgICBjb25zdCBsZW5MZWZ0ID0gKGcubGVmdEFybUxlbiA/PyBnLnNpZGVBQykgKiB0aGlzLmxheW91dC5weFBlck1ldGVyO1xuICAgICAgICBjb25zdCBsZW5SaWdodCA9IChnLnJpZ2h0QXJtTGVuID8/IGcuc2lkZUJDKSAqIHRoaXMubGF5b3V0LnB4UGVyTWV0ZXI7XG5cbiAgICAgICAgbGV0IHRpcEwgPSBwaW5zLmE7XG4gICAgICAgIGxldCB0aXBSID0gcGlucy5iO1xuXG4gICAgICAgIGlmIChwMSkge1xuICAgICAgICAgIHRpcEwgPSB7IHg6IHBpbnMuYS54ICsgTWF0aC5jb3MoYW5nQSkgKiBsZW5MZWZ0LCB5OiBwaW5zLmEueSArIE1hdGguc2luKGFuZ0EpICogbGVuTGVmdCB9O1xuICAgICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJMZWZ0LCBwaW5zLmEsIHRpcEwsIDB4ZjJhNTlkKTtcbiAgICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDEsIChwaW5zLmEueCArIHRpcEwueCkgKiAwLjUsIHRpcEwueSAtIDI0LCBgJHtnLnNpZGVBQ31tYCwgJyNmZmIzYWInKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAocDIpIHtcbiAgICAgICAgICB0aXBSID0geyB4OiBwaW5zLmIueCArIE1hdGguY29zKGFuZ0IpICogbGVuUmlnaHQsIHk6IHBpbnMuYi55ICsgTWF0aC5zaW4oYW5nQikgKiBsZW5SaWdodCB9O1xuICAgICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJSaWdodCwgcGlucy5iLCB0aXBSLCAweGYyYTU5ZCk7XG4gICAgICAgICAgdGhpcy5zaG93RGltVGV4dCgyLCAocGlucy5iLnggKyB0aXBSLngpICogMC41LCB0aXBSLnkgLSAyNCwgYCR7Zy5zaWRlQkN9bWAsICcjZmZiM2FiJyk7XG4gICAgICAgIH1cblxuICAgICAgICB0aGlzLnBpbkMuc2V0VmlzaWJsZShmYWxzZSk7XG5cbiAgICAgICAgaWYgKGFsbFBpbm5lZCAmJiB0aGlzLmhpbmdlQW5pbVQgPj0gMC43OCkge1xuICAgICAgICAgIGNvbnN0IGdhcE0gPSBNYXRoLnJvdW5kKChnLnNpZGVBQiAtIChnLnNpZGVBQyArIGcuc2lkZUJDKSkgKiAxMCkgLyAxMDtcbiAgICAgICAgICBjb25zdCBnYXBZID0gcGlucy5hLnkgLSA0NjtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDMsIDB4ZWY1YjUyLCAwLjk1KTtcbiAgICAgICAgICBpZiAoZ2FwTSA+IDAuMDUpIHtcbiAgICAgICAgICAgIHRoaXMub3ZlcmxheUdmeC5saW5lQmV0d2Vlbih0aXBMLngsIGdhcFksIHRpcFIueCwgZ2FwWSk7XG4gICAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZUJldHdlZW4odGlwTC54LCBnYXBZIC0gOCwgdGlwTC54LCBnYXBZICsgOCk7XG4gICAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZUJldHdlZW4odGlwUi54LCBnYXBZIC0gOCwgdGlwUi54LCBnYXBZICsgOCk7XG4gICAgICAgICAgfVxuICAgICAgICAgIGNvbnN0IG1zZyA9XG4gICAgICAgICAgICBnYXBNID4gMC4wNVxuICAgICAgICAgICAgICA/IGAke2cuc2lkZUFDfSArICR7Zy5zaWRlQkN9ID0gJHtnLnNpZGVBQyArIGcuc2lkZUJDfSA8ICR7Zy5zaWRlQUJ9IChHQVA6ICR7Z2FwTX1tISlgXG4gICAgICAgICAgICAgIDogYCR7Zy5zaWRlQUN9ICsgJHtnLnNpZGVCQ30gPSAke2cuc2lkZUFCfSBcdTIwMTQgQ09MTEFQU0VTIEZMQVQhYDtcbiAgICAgICAgICB0aGlzLmNhbGxvdXRUZXh0XG4gICAgICAgICAgICAuc2V0UG9zaXRpb24odGhpcy5sYXlvdXQuamlnQ2VudGVyWCwgcGlucy5hLnkgLSA4NClcbiAgICAgICAgICAgIC5zZXRUZXh0KG1zZylcbiAgICAgICAgICAgIC5zZXRDb2xvcignI2ZmN2I3MicpXG4gICAgICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgIH0gZWxzZSBpZiAoY2gubW9kZSA9PT0gJ1NBUycpIHtcbiAgICAgIGlmIChwMCkge1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyQmFzZSwgcGlucy5hLCBwaW5zLmIpO1xuICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDAsIChwaW5zLmEueCArIHBpbnMuYi54KSAqIDAuNSwgcGlucy5hLnkgKyAyNiwgYCR7Zy5zaWRlQUJ9bWAsICcjZjRlZWRjJyk7XG4gICAgICB9XG4gICAgICBpZiAocDEpIHtcbiAgICAgICAgdGhpcy5wbGFjZUJyYWNrZXQodGhpcy5icmFja2V0QSwgcGlucy5hKTtcbiAgICAgICAgdGhpcy5kcmF3QW5nbGVBcmMocGlucy5hLCBwaW5zLmIsIHBpbnMuYywgMzYsIDB4ZmZkMzZlLCAwLjk1KTtcbiAgICAgICAgdGhpcy5zaG93RGltVGV4dCgzLCBwaW5zLmEueCArIDQ4LCBwaW5zLmEueSAtIDI2LCBgJHtnLmFuZ2xlQX1cdTAwQjBgLCAnI2ZmZDM2ZScpO1xuICAgICAgfVxuICAgICAgaWYgKHAyKSB7XG4gICAgICAgIGNvbnN0IGN1ckMgPSBhbGxQaW5uZWRcbiAgICAgICAgICA/IHsgeDogUGhhc2VyLk1hdGguTGluZWFyKHBpbnMuYS54LCBwaW5zLmMueCwgZWFzZVQpLCB5OiBQaGFzZXIuTWF0aC5MaW5lYXIocGlucy5hLnksIHBpbnMuYy55LCBlYXNlVCkgfVxuICAgICAgICAgIDogcGlucy5jO1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyTGVmdCwgcGlucy5hLCBjdXJDKTtcbiAgICAgICAgdGhpcy5zaG93RGltVGV4dCgxLCAocGlucy5hLnggKyBjdXJDLngpICogMC41IC0gMjQsIChwaW5zLmEueSArIGN1ckMueSkgKiAwLjUgLSA4LCBgJHtnLnNpZGVBQ31tYCwgJyNmNGVlZGMnKTtcbiAgICAgIH1cbiAgICAgIGlmIChhbGxQaW5uZWQpIHtcbiAgICAgICAgY29uc3QgY3VyQlRvQyA9IHtcbiAgICAgICAgICB4OiBQaGFzZXIuTWF0aC5MaW5lYXIocGlucy5iLngsIHBpbnMuYy54LCBlYXNlVCksXG4gICAgICAgICAgeTogUGhhc2VyLk1hdGguTGluZWFyKHBpbnMuYi55LCBwaW5zLmMueSwgZWFzZVQpLFxuICAgICAgICB9O1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyUmlnaHQsIHBpbnMuYiwgY3VyQlRvQyk7XG4gICAgICAgIGlmICh0aGlzLmhpbmdlQW5pbVQgPj0gMC45Nikge1xuICAgICAgICAgIHRoaXMucGxhY2VQaW4odGhpcy5waW5DLCBwaW5zLmMsIDEuMTUpO1xuICAgICAgICAgIHRoaXMuc2hvd0RpbVRleHQoMiwgKHBpbnMuYi54ICsgcGlucy5jLngpICogMC41ICsgMjgsIChwaW5zLmIueSArIHBpbnMuYy55KSAqIDAuNSAtIDgsIGAke2cuc2lkZUJDfW1gLCAnIzQzZDE4ZCcpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChjaC5tb2RlID09PSAnQVNBJykge1xuICAgICAgaWYgKHAwKSB7XG4gICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJCYXNlLCBwaW5zLmEsIHBpbnMuYik7XG4gICAgICAgIHRoaXMuc2hvd0RpbVRleHQoMCwgKHBpbnMuYS54ICsgcGlucy5iLngpICogMC41LCBwaW5zLmEueSArIDI2LCBgJHtnLnNpZGVBQn1tYCwgJyNmNGVlZGMnKTtcbiAgICAgIH1cbiAgICAgIGlmIChwMSkge1xuICAgICAgICB0aGlzLnBsYWNlQnJhY2tldCh0aGlzLmJyYWNrZXRBLCBwaW5zLmEpO1xuICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDMsIHBpbnMuYS54ICsgNDQsIHBpbnMuYS55IC0gMjYsIGAke2cuYW5nbGVBfVx1MDBCMGAsICcjZmZkMzZlJyk7XG4gICAgICB9XG4gICAgICBpZiAocDIpIHtcbiAgICAgICAgdGhpcy5wbGFjZUJyYWNrZXQodGhpcy5icmFja2V0QiwgcGlucy5iKTtcbiAgICAgICAgdGhpcy5zaG93RGltVGV4dCg0LCBwaW5zLmIueCAtIDQ0LCBwaW5zLmIueSAtIDI2LCBgJHtnLmFuZ2xlQn1cdTAwQjBgLCAnI2ZmZDM2ZScpO1xuICAgICAgfVxuXG4gICAgICBpZiAoZy5jbG9zZXMgJiYgYWxsUGlubmVkKSB7XG4gICAgICAgIGNvbnN0IGN1ckwgPSB7IHg6IFBoYXNlci5NYXRoLkxpbmVhcihwaW5zLmEueCwgcGlucy5jLngsIGVhc2VUKSwgeTogUGhhc2VyLk1hdGguTGluZWFyKHBpbnMuYS55LCBwaW5zLmMueSwgZWFzZVQpIH07XG4gICAgICAgIGNvbnN0IGN1clIgPSB7IHg6IFBoYXNlci5NYXRoLkxpbmVhcihwaW5zLmIueCwgcGlucy5jLngsIGVhc2VUKSwgeTogUGhhc2VyLk1hdGguTGluZWFyKHBpbnMuYi55LCBwaW5zLmMueSwgZWFzZVQpIH07XG4gICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJMZWZ0LCBwaW5zLmEsIGN1ckwpO1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyUmlnaHQsIHBpbnMuYiwgY3VyUik7XG4gICAgICAgIHRoaXMuZHJhd0FuZ2xlQXJjKHBpbnMuYSwgcGlucy5iLCBwaW5zLmMsIDM0LCAweGZmZDM2ZSwgMC45KTtcbiAgICAgICAgdGhpcy5kcmF3QW5nbGVBcmMocGlucy5iLCBwaW5zLmMsIHBpbnMuYSwgMzQsIDB4ZmZkMzZlLCAwLjkpO1xuICAgICAgICBpZiAodGhpcy5oaW5nZUFuaW1UID49IDAuOTYpIHtcbiAgICAgICAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQywgcGlucy5jLCAxLjE1KTtcbiAgICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDUsIHBpbnMuYy54LCBwaW5zLmMueSAtIDMwLCBgJHtnLmFuZ2xlQ31cdTAwQjBgLCAnIzQzZDE4ZCcpO1xuICAgICAgICAgIGlmICh0aGlzLnRyZW1vckFjdGl2ZSkge1xuICAgICAgICAgICAgdGhpcy5kcmF3VHJlbW9ySG9sZExpbmVzKHBpbnMuYSwgcGlucy5iLCBwaW5zLmMpO1xuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgfSBlbHNlIGlmICghZy5jbG9zZXMgJiYgYWxsUGlubmVkKSB7XG4gICAgICAgIC8vIERpdmVyZ2luZyByYXlzIVxuICAgICAgICB0aGlzLnBpbkMuc2V0VmlzaWJsZShmYWxzZSk7XG4gICAgICAgIGNvbnN0IHJheUxlbiA9IDQuMiAqIHRoaXMubGF5b3V0LnB4UGVyTWV0ZXIgKiBlYXNlVDtcbiAgICAgICAgY29uc3QgcmFkQSA9IC0oKGcucmF5QW5nbGVBID8/IDEwMCkgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICAgICAgY29uc3QgcmFkQiA9IC1NYXRoLlBJICsgKChnLnJheUFuZ2xlQiA/PyA5NSkgKiBNYXRoLlBJKSAvIDE4MDtcbiAgICAgICAgY29uc3QgZW5kQSA9IHsgeDogcGlucy5hLnggKyBNYXRoLmNvcyhyYWRBKSAqIHJheUxlbiwgeTogcGlucy5hLnkgKyBNYXRoLnNpbihyYWRBKSAqIHJheUxlbiB9O1xuICAgICAgICBjb25zdCBlbmRCID0geyB4OiBwaW5zLmIueCArIE1hdGguY29zKHJhZEIpICogcmF5TGVuLCB5OiBwaW5zLmIueSArIE1hdGguc2luKHJhZEIpICogcmF5TGVuIH07XG4gICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJMZWZ0LCBwaW5zLmEsIGVuZEEsIDB4ZjJhNTlkKTtcbiAgICAgICAgdGhpcy5wbGFjZUdpcmRlcih0aGlzLmdpcmRlclJpZ2h0LCBwaW5zLmIsIGVuZEIsIDB4ZjJhNTlkKTtcblxuICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDIuNSwgMHhlZjViNTIsIDAuODUpO1xuICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKHRoaXMub3ZlcmxheUdmeCwgZW5kQS54LCBlbmRBLnksIGVuZEEueCArIE1hdGguY29zKHJhZEEpICogNTUsIGVuZEEueSArIE1hdGguc2luKHJhZEEpICogNTUsIDcsIDUpO1xuICAgICAgICB0aGlzLmRyYXdEYXNoZWRMaW5lKHRoaXMub3ZlcmxheUdmeCwgZW5kQi54LCBlbmRCLnksIGVuZEIueCArIE1hdGguY29zKHJhZEIpICogNTUsIGVuZEIueSArIE1hdGguc2luKHJhZEIpICogNTUsIDcsIDUpO1xuXG4gICAgICAgIGlmICh0aGlzLmhpbmdlQW5pbVQgPj0gMC43OCkge1xuICAgICAgICAgIHRoaXMuY2FsbG91dFRleHRcbiAgICAgICAgICAgIC5zZXRQb3NpdGlvbih0aGlzLmxheW91dC5qaWdDZW50ZXJYLCBwaW5zLmEueSAtIDExNSlcbiAgICAgICAgICAgIC5zZXRUZXh0KGAke2cuYW5nbGVBfVx1MDBCMCArICR7Zy5hbmdsZUJ9XHUwMEIwID0gJHtnLmFuZ2xlQSArIGcuYW5nbGVCfVx1MDBCMCA+PSAxODBcdTAwQjAgXHUyMDE0IFJBWVMgRElWRVJHRSFgKVxuICAgICAgICAgICAgLnNldENvbG9yKCcjZmY3YjcyJylcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChjaC5tb2RlID09PSAnQUFBJykge1xuICAgICAgLy8gRHJhdyBnaG9zdCByZWZlcmVuY2UgdHJpYW5nbGVzIHRvIGNsZWFybHkgdmlzdWFsaXplIFwiTWFueSBTaW1pbGFyIFRyaWFuZ2xlc1wiXG4gICAgICBpZiAoYWxsUGlubmVkICYmIHRoaXMuaGluZ2VBbmltVCA+PSAwLjg1KSB7XG4gICAgICAgIGZvciAoY29uc3QgZ2hvc3RTY2FsZSBvZiBbMC43NCwgMS4xMl0pIHtcbiAgICAgICAgICBjb25zdCBncCA9IHRoaXMuZ2V0U2NyZWVuUGlucyhnaG9zdFNjYWxlKTtcbiAgICAgICAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDEuOCwgMHg1OGM5ZjUsIDAuNDIpO1xuICAgICAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUodGhpcy5vdmVybGF5R2Z4LCBncC5hLngsIGdwLmEueSwgZ3AuYi54LCBncC5iLnksIDcsIDUpO1xuICAgICAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUodGhpcy5vdmVybGF5R2Z4LCBncC5hLngsIGdwLmEueSwgZ3AuYy54LCBncC5jLnksIDcsIDUpO1xuICAgICAgICAgIHRoaXMuZHJhd0Rhc2hlZExpbmUodGhpcy5vdmVybGF5R2Z4LCBncC5iLngsIGdwLmIueSwgZ3AuYy54LCBncC5jLnksIDcsIDUpO1xuICAgICAgICB9XG4gICAgICB9XG5cbiAgICAgIGlmIChwMCkge1xuICAgICAgICB0aGlzLnBsYWNlQnJhY2tldCh0aGlzLmJyYWNrZXRBLCBwaW5zLmEpO1xuICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDMsIHBpbnMuYS54ICsgNDIsIHBpbnMuYS55IC0gMjQsIGAke2cuYW5nbGVBfVx1MDBCMGAsICcjNThjOWY1Jyk7XG4gICAgICB9XG4gICAgICBpZiAocDEpIHtcbiAgICAgICAgdGhpcy5wbGFjZUJyYWNrZXQodGhpcy5icmFja2V0QiwgcGlucy5iKTtcbiAgICAgICAgdGhpcy5zaG93RGltVGV4dCg0LCBwaW5zLmIueCAtIDQyLCBwaW5zLmIueSAtIDI0LCBgJHtnLmFuZ2xlQn1cdTAwQjBgLCAnIzU4YzlmNScpO1xuICAgICAgfVxuICAgICAgaWYgKHAyKSB7XG4gICAgICAgIHRoaXMucGxhY2VCcmFja2V0KHRoaXMuYnJhY2tldEMsIHBpbnMuYyk7XG4gICAgICAgIHRoaXMuc2hvd0RpbVRleHQoNSwgcGlucy5jLngsIHBpbnMuYy55IC0gMzAsIGAke2cuYW5nbGVDfVx1MDBCMGAsICcjNThjOWY1Jyk7XG4gICAgICB9XG5cbiAgICAgIGlmIChhbGxQaW5uZWQpIHtcbiAgICAgICAgdGhpcy5wbGFjZUdpcmRlcih0aGlzLmdpcmRlckJhc2UsIHBpbnMuYSwgcGlucy5iLCAweDljZTJmZik7XG4gICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJMZWZ0LCBwaW5zLmEsIHBpbnMuYywgMHg5Y2UyZmYpO1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyUmlnaHQsIHBpbnMuYiwgcGlucy5jLCAweDljZTJmZik7XG4gICAgICAgIHRoaXMuZHJhd0FuZ2xlQXJjKHBpbnMuYSwgcGlucy5iLCBwaW5zLmMsIDMyLCAweDU4YzlmNSwgMC45KTtcbiAgICAgICAgdGhpcy5kcmF3QW5nbGVBcmMocGlucy5iLCBwaW5zLmMsIHBpbnMuYSwgMzIsIDB4NThjOWY1LCAwLjkpO1xuICAgICAgICB0aGlzLmRyYXdBbmdsZUFyYyhwaW5zLmMsIHBpbnMuYSwgcGlucy5iLCAzMiwgMHg1OGM5ZjUsIDAuOSk7XG5cbiAgICAgICAgaWYgKHRoaXMuaGluZ2VBbmltVCA+PSAwLjk1KSB7XG4gICAgICAgICAgY29uc3QgcGN0ID0gTWF0aC5yb3VuZChhY3RpdmVTY2FsZSAqIDEwMCk7XG4gICAgICAgICAgdGhpcy5jYWxsb3V0VGV4dFxuICAgICAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMubGF5b3V0LmppZ0NlbnRlclgsIHBpbnMuYS55ICsgMzQpXG4gICAgICAgICAgICAuc2V0VGV4dChgU0lNSUxBUiBUUklBTkdMRVMgXHUwMEI3IFNDQUxFICR7cGN0fSUgKFNBTUUgQU5HTEVTISlgKVxuICAgICAgICAgICAgLnNldENvbG9yKCcjNThjOWY1JylcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfSBlbHNlIGlmIChjaC5tb2RlID09PSAnU1NBJykge1xuICAgICAgLy8gU1NBIEFtYmlndW91cyBjYXNlOiBmaXhlZCBzaWRlIEFDIGF0IGFuZ2xlQSwgc3dpbmdpbmcgc2lkZSBCQyBhbHRlcm5hdGluZyBiZXR3ZWVuIGIxIGFuZCBiMiFcbiAgICAgIGNvbnN0IGIxID0gcGlucy5iO1xuICAgICAgY29uc3QgYjIgPSBwaW5zLmNBbHQgPz8gcGlucy5iO1xuICAgICAgY29uc3QgdG9nZ2xlV2F2ZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDEuOSk7XG4gICAgICBjb25zdCBhY3RpdmVCID1cbiAgICAgICAgYWxsUGlubmVkICYmIHRoaXMuaGluZ2VBbmltVCA+PSAwLjk1XG4gICAgICAgICAgPyB7IHg6IFBoYXNlci5NYXRoLkxpbmVhcihiMS54LCBiMi54LCBQaGFzZXIuTWF0aC5FYXNpbmcuU2luZS5Jbk91dCh0b2dnbGVXYXZlKSksIHk6IGIxLnkgfVxuICAgICAgICAgIDogYjE7XG5cbiAgICAgIGlmIChwMCkge1xuICAgICAgICB0aGlzLnBsYWNlR2lyZGVyKHRoaXMuZ2lyZGVyTGVmdCwgcGlucy5hLCBwaW5zLmMpO1xuICAgICAgICB0aGlzLnNob3dEaW1UZXh0KDEsIChwaW5zLmEueCArIHBpbnMuYy54KSAqIDAuNSAtIDIyLCAocGlucy5hLnkgKyBwaW5zLmMueSkgKiAwLjUgLSAxMiwgYCR7Zy5zaWRlQUN9bWAsICcjZjRlZWRjJyk7XG4gICAgICB9XG4gICAgICBpZiAocDEpIHtcbiAgICAgICAgdGhpcy5wbGFjZUJyYWNrZXQodGhpcy5icmFja2V0QSwgcGlucy5hKTtcbiAgICAgICAgdGhpcy5kcmF3QW5nbGVBcmMocGlucy5hLCBiMSwgcGlucy5jLCAzNiwgMHhmZmQzNmUsIDAuOSk7XG4gICAgICAgIHRoaXMuc2hvd0RpbVRleHQoMywgcGlucy5hLnggKyA0OCwgcGlucy5hLnkgLSAyMiwgYCR7Zy5hbmdsZUF9XHUwMEIwYCwgJyNmZmQzNmUnKTtcbiAgICAgIH1cbiAgICAgIGlmIChwMikge1xuICAgICAgICAvLyBEcmF3IGRhc2hlZCBjb21wYXNzIGFyYyBmcm9tIEMgd2l0aCByYWRpdXMgc2lkZUJDXG4gICAgICAgIGNvbnN0IHJQeCA9IGcuc2lkZUJDICogdGhpcy5sYXlvdXQucHhQZXJNZXRlcjtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmxpbmVTdHlsZSgyLCAweDU4YzlmNSwgMC41NSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5iZWdpblBhdGgoKTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmFyYyhwaW5zLmMueCwgcGlucy5jLnksIHJQeCwgTWF0aC5QSSAqIDAuMTgsIE1hdGguUEkgKiAwLjgyLCBmYWxzZSk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgICAgLy8gRHJhdyBib3RoIHZhbGlkIHNuYXAgcGlucyBvbiB0aGUgYmFzZSByYXlcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxTdHlsZSgweDU4YzlmNSwgMC44KTtcbiAgICAgICAgdGhpcy5vdmVybGF5R2Z4LmZpbGxDaXJjbGUoYjEueCwgYjEueSwgNyk7XG4gICAgICAgIHRoaXMub3ZlcmxheUdmeC5maWxsQ2lyY2xlKGIyLngsIGIyLnksIDcpO1xuXG4gICAgICAgIC8vIEFjdGl2ZSBzd2luZ2luZyBnaXJkZXJcbiAgICAgICAgY29uc3QgdGlwID0gYWxsUGlubmVkXG4gICAgICAgICAgPyB7IHg6IFBoYXNlci5NYXRoLkxpbmVhcihwaW5zLmMueCwgYWN0aXZlQi54LCBlYXNlVCksIHk6IFBoYXNlci5NYXRoLkxpbmVhcihwaW5zLmMueSwgYWN0aXZlQi55LCBlYXNlVCkgfVxuICAgICAgICAgIDogYjE7XG4gICAgICAgIHRoaXMucGxhY2VHaXJkZXIodGhpcy5naXJkZXJSaWdodCwgcGlucy5jLCB0aXAsIDB4OWNlMmZmKTtcbiAgICAgICAgdGhpcy5wbGFjZUdpcmRlcih0aGlzLmdpcmRlckJhc2UsIHBpbnMuYSwgYWN0aXZlQiwgMHg4ZmIwYzcpO1xuICAgICAgICB0aGlzLnBsYWNlUGluKHRoaXMucGluQiwgYWN0aXZlQiwgMS4wKTtcbiAgICAgICAgdGhpcy5zaG93RGltVGV4dCgyLCAocGlucy5jLnggKyB0aXAueCkgKiAwLjUgKyAyNCwgKHBpbnMuYy55ICsgdGlwLnkpICogMC41LCBgJHtnLnNpZGVCQ31tYCwgJyM1OGM5ZjUnKTtcblxuICAgICAgICBpZiAoYWxsUGlubmVkICYmIHRoaXMuaGluZ2VBbmltVCA+PSAwLjk1KSB7XG4gICAgICAgICAgdGhpcy5jYWxsb3V0VGV4dFxuICAgICAgICAgICAgLnNldFBvc2l0aW9uKHRoaXMubGF5b3V0LmppZ0NlbnRlclgsIHBpbnMuYS55ICsgMzQpXG4gICAgICAgICAgICAuc2V0VGV4dCgnMiBWQUxJRCBTTkFQIFBJTlMgXHUyMDE0IEFDVVRFIE9SIE9CVFVTRSEnKVxuICAgICAgICAgICAgLnNldENvbG9yKCcjNThjOWY1JylcbiAgICAgICAgICAgIC5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gLS0tLSBMb2FkLVRlc3QgVHJ1Y2sgLS0tLVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAndHJ1Y2tfdGVzdCcpIHtcbiAgICAgIGNvbnN0IHN0YXJ0WCA9IHJlZlBpbnMuYS54IC0gMTQwO1xuICAgICAgY29uc3QgZW5kWCA9IHJlZlBpbnMuYi54ICsgMTQwO1xuICAgICAgY29uc3QgdHggPSBQaGFzZXIuTWF0aC5MaW5lYXIoc3RhcnRYLCBlbmRYLCB0aGlzLnRydWNrVCk7XG4gICAgICBjb25zdCBib3VuY2UgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWQgKiAyNikgKiAxLjU7XG4gICAgICBjb25zdCBmbGV4ID1cbiAgICAgICAgY2gudmVyZGljdCA9PT0gJ211bHRpcGxlJyA/IE1hdGguc2luKHRoaXMudHJ1Y2tUICogTWF0aC5QSSkgKiA3IDogMDtcbiAgICAgIGNvbnN0IHRydWNrU2NhbGUgPSBNYXRoLm1heCgwLjI0LCBNYXRoLm1pbigwLjQyLCB0aGlzLmxheW91dC5weFBlck1ldGVyIC8gMTE4KSk7XG4gICAgICB0aGlzLnRydWNrU3ByaXRlXG4gICAgICAgIC5zZXRWaXNpYmxlKHRydWUpXG4gICAgICAgIC5zZXRTY2FsZSh0cnVja1NjYWxlKVxuICAgICAgICAuc2V0UG9zaXRpb24odHgsIHJlZlBpbnMuYS55IC0gMjYgKiAodHJ1Y2tTY2FsZSAvIDAuMzQpICsgYm91bmNlICsgZmxleCk7XG5cbiAgICAgIHRoaXMubG9hZEJhZGdlVGV4dFxuICAgICAgICAuc2V0VmlzaWJsZSh0cnVlKVxuICAgICAgICAuc2V0UG9zaXRpb24odHgsIHRoaXMudHJ1Y2tTcHJpdGUueSAtIDM0KVxuICAgICAgICAuc2V0VGV4dChgJHtjaC50cnVja1RvbnN9dCBMT0FEIFRFU1RgKVxuICAgICAgICAuc2V0Q29sb3IoY2gudmVyZGljdCA9PT0gJ3VuaXF1ZScgPyAnIzQzZDE4ZCcgOiAnIzU4YzlmNScpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0JyaWRnZUFidXRtZW50cyhhOiBWZWMyLCBiOiBWZWMyKTogdm9pZCB7XG4gICAgY29uc3QgZyA9IHRoaXMuamlnR2Z4O1xuICAgIGNvbnN0IGRlY2tZID0gYS55O1xuICAgIGNvbnN0IGxlZnRFZGdlID0gTWF0aC5tYXgoMjQsIGEueCAtIDEyMCk7XG4gICAgY29uc3QgcmlnaHRFZGdlID0gTWF0aC5taW4odGhpcy5sYXlvdXQudyAtIDI0LCBiLnggKyAxMjApO1xuXG4gICAgLy8gU3VidGxlIGJsdWVwcmludCBob3Jpem9udGFsIGRhdHVtIGxpbmVcbiAgICBnLmxpbmVTdHlsZSgxLjUsIDB4N2NiM2Q4LCAwLjM1KTtcbiAgICBnLmxpbmVCZXR3ZWVuKGxlZnRFZGdlLCBkZWNrWSwgcmlnaHRFZGdlLCBkZWNrWSk7XG5cbiAgICAvLyBMZWZ0ICYgcmlnaHQgc3RlZWwgYWJ1dG1lbnQgYmxvY2tzXG4gICAgZy5maWxsU3R5bGUoMHgyMTM4NGYsIDAuODgpO1xuICAgIGcubGluZVN0eWxlKDIsIDB4OGRhOWJmLCAwLjcpO1xuICAgIGcuZmlsbFJvdW5kZWRSZWN0KGxlZnRFZGdlLCBkZWNrWSAtIDEyLCBNYXRoLm1heCgyOCwgYS54IC0gbGVmdEVkZ2UgLSA2KSwgMjQsIDQpO1xuICAgIGcuc3Ryb2tlUm91bmRlZFJlY3QobGVmdEVkZ2UsIGRlY2tZIC0gMTIsIE1hdGgubWF4KDI4LCBhLnggLSBsZWZ0RWRnZSAtIDYpLCAyNCwgNCk7XG5cbiAgICBnLmZpbGxSb3VuZGVkUmVjdChiLnggKyA2LCBkZWNrWSAtIDEyLCBNYXRoLm1heCgyOCwgcmlnaHRFZGdlIC0gYi54IC0gNiksIDI0LCA0KTtcbiAgICBnLnN0cm9rZVJvdW5kZWRSZWN0KGIueCArIDYsIGRlY2tZIC0gMTIsIE1hdGgubWF4KDI4LCByaWdodEVkZ2UgLSBiLnggLSA2KSwgMjQsIDQpO1xuXG4gICAgLy8gTWlsbGltZXRlciBydWxlciB0aWNrcyBiZW5lYXRoIHNwYW5cbiAgICBjb25zdCB0aWNrWSA9IGRlY2tZICsgMTI7XG4gICAgY29uc3Qgc3BhblB4ID0gTWF0aC5tYXgoMTAsIGIueCAtIGEueCk7XG4gICAgY29uc3QgdGlja3MgPSBNYXRoLm1heCg0LCBNYXRoLnJvdW5kKHNwYW5QeCAvIHRoaXMubGF5b3V0LnB4UGVyTWV0ZXIpKTtcbiAgICBnLmxpbmVTdHlsZSgxLCAweDllYzVlMCwgMC40KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8PSB0aWNrczsgaSsrKSB7XG4gICAgICBjb25zdCB0eCA9IGEueCArIChzcGFuUHggKiBpKSAvIHRpY2tzO1xuICAgICAgZy5saW5lQmV0d2Vlbih0eCwgdGlja1ksIHR4LCB0aWNrWSArIChpICUgMiA9PT0gMCA/IDcgOiA0KSk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBkcmF3VHJlbW9ySG9sZExpbmVzKGE6IFZlYzIsIGI6IFZlYzIsIGM6IFZlYzIpOiB2b2lkIHtcbiAgICBjb25zdCBwdWxzZSA9IDAuNSArIDAuNSAqIE1hdGguc2luKHRoaXMuZWxhcHNlZCAqIDI0KTtcbiAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDQsIDB4NDNkMThkLCAwLjY1ICogcHVsc2UpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5saW5lQmV0d2VlbihhLngsIGEueSwgYi54LCBiLnkpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5saW5lQmV0d2VlbihhLngsIGEueSwgYy54LCBjLnkpO1xuICAgIHRoaXMub3ZlcmxheUdmeC5saW5lQmV0d2VlbihiLngsIGIueSwgYy54LCBjLnkpO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZUdpcmRlcihpbWc6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSwgcDE6IFZlYzIsIHAyOiBWZWMyLCB0aW50PzogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgZHggPSBwMi54IC0gcDEueDtcbiAgICBjb25zdCBkeSA9IHAyLnkgLSBwMS55O1xuICAgIGNvbnN0IGRpc3QgPSBNYXRoLm1heCgxMiwgTWF0aC5oeXBvdChkeCwgZHkpKTtcbiAgICBjb25zdCBhbmcgPSBNYXRoLmF0YW4yKGR5LCBkeCk7XG4gICAgY29uc3QgdGhpY2tuZXNzID0gTWF0aC5tYXgoMTgsIE1hdGgubWluKDMwLCB0aGlzLmxheW91dC5weFBlck1ldGVyICogMC40OCkpO1xuICAgIC8vIHN0ZWVsX2dpcmRlci5wbmcgZXllbGV0cyBzaXQgYXQgfjglIGFuZCB+OTIlIG9mIHdpZHRoICg4NCUgY2VudGVyLXRvLWNlbnRlcilcbiAgICBjb25zdCB0b3RhbExlbiA9IGRpc3QgLyAwLjg0O1xuICAgIGltZy5zZXRWaXNpYmxlKHRydWUpO1xuICAgIGltZy5zZXRQb3NpdGlvbihwMS54LCBwMS55KTtcbiAgICBpbWcuc2V0Um90YXRpb24oYW5nKTtcbiAgICBpbWcuc2V0RGlzcGxheVNpemUodG90YWxMZW4sIHRoaWNrbmVzcyk7XG4gICAgaW1nLnNldE9yaWdpbigwLjA4LCAwLjUpO1xuICAgIGlmICh0aW50ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGltZy5zZXRUaW50KHRpbnQpO1xuICAgIH0gZWxzZSB7XG4gICAgICBpbWcuY2xlYXJUaW50KCk7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZVBpbihpbWc6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZSwgcDogVmVjMiwgc2NhbGVCb29zdDogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3Qgc3ogPSBNYXRoLm1heCgyMiwgTWF0aC5taW4oMzQsIHRoaXMubGF5b3V0LnB4UGVyTWV0ZXIgKiAwLjU4KSkgKiBzY2FsZUJvb3N0O1xuICAgIGltZy5zZXRWaXNpYmxlKHRydWUpLnNldFBvc2l0aW9uKHAueCwgcC55KS5zZXREaXNwbGF5U2l6ZShzeiwgc3opO1xuICB9XG5cbiAgcHJpdmF0ZSBwbGFjZUJyYWNrZXQoaW1nOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2UsIHA6IFZlYzIpOiB2b2lkIHtcbiAgICBjb25zdCBzeiA9IE1hdGgubWF4KDQyLCBNYXRoLm1pbig2NCwgdGhpcy5sYXlvdXQucHhQZXJNZXRlciAqIDEuMTUpKTtcbiAgICBpbWcuc2V0VmlzaWJsZSh0cnVlKS5zZXRQb3NpdGlvbihwLngsIHAueSkuc2V0RGlzcGxheVNpemUoc3osIHN6KS5zZXRBbHBoYSgwLjkyKTtcbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FuZ2xlQXJjKHZlcnRleDogVmVjMiwgcDE6IFZlYzIsIHAyOiBWZWMyLCByYWRpdXM6IG51bWJlciwgY29sb3I6IG51bWJlciwgYWxwaGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGExID0gTWF0aC5hdGFuMihwMS55IC0gdmVydGV4LnksIHAxLnggLSB2ZXJ0ZXgueCk7XG4gICAgY29uc3QgYTIgPSBNYXRoLmF0YW4yKHAyLnkgLSB2ZXJ0ZXgueSwgcDIueCAtIHZlcnRleC54KTtcbiAgICBsZXQgZGlmZiA9IGEyIC0gYTE7XG4gICAgd2hpbGUgKGRpZmYgPiBNYXRoLlBJKSBkaWZmIC09IE1hdGguUEkgKiAyO1xuICAgIHdoaWxlIChkaWZmIDwgLU1hdGguUEkpIGRpZmYgKz0gTWF0aC5QSSAqIDI7XG5cbiAgICB0aGlzLm92ZXJsYXlHZngubGluZVN0eWxlKDIuNSwgY29sb3IsIGFscGhhKTtcbiAgICB0aGlzLm92ZXJsYXlHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5vdmVybGF5R2Z4LmFyYyh2ZXJ0ZXgueCwgdmVydGV4LnksIHJhZGl1cywgYTEsIGExICsgZGlmZiwgZGlmZiA8IDApO1xuICAgIHRoaXMub3ZlcmxheUdmeC5zdHJva2VQYXRoKCk7XG4gIH1cblxuICBwcml2YXRlIGRyYXdEYXNoZWRMaW5lKFxuICAgIGdmeDogUGhhc2VyLkdhbWVPYmplY3RzLkdyYXBoaWNzLFxuICAgIHgxOiBudW1iZXIsXG4gICAgeTE6IG51bWJlcixcbiAgICB4MjogbnVtYmVyLFxuICAgIHkyOiBudW1iZXIsXG4gICAgZGFzaDogbnVtYmVyLFxuICAgIGdhcDogbnVtYmVyLFxuICApOiB2b2lkIHtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdCh4MiAtIHgxLCB5MiAtIHkxKTtcbiAgICBpZiAoZGlzdCA8IDEpIHJldHVybjtcbiAgICBjb25zdCB1eCA9ICh4MiAtIHgxKSAvIGRpc3Q7XG4gICAgY29uc3QgdXkgPSAoeTIgLSB5MSkgLyBkaXN0O1xuICAgIGxldCBkID0gMDtcbiAgICB3aGlsZSAoZCA8IGRpc3QpIHtcbiAgICAgIGNvbnN0IG5leHQgPSBNYXRoLm1pbihkaXN0LCBkICsgZGFzaCk7XG4gICAgICBnZngubGluZUJldHdlZW4oeDEgKyB1eCAqIGQsIHkxICsgdXkgKiBkLCB4MSArIHV4ICogbmV4dCwgeTEgKyB1eSAqIG5leHQpO1xuICAgICAgZCArPSBkYXNoICsgZ2FwO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgaGlkZURpbVRleHRzKCk6IHZvaWQge1xuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLmRpbVRleHRzKSB7XG4gICAgICB0LnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgc2hvd0RpbVRleHQoc2xvdDogbnVtYmVyLCB4OiBudW1iZXIsIHk6IG51bWJlciwgdGV4dDogc3RyaW5nLCBjb2xvcjogc3RyaW5nKTogdm9pZCB7XG4gICAgY29uc3QgdCA9IHRoaXMuZGltVGV4dHNbc2xvdF07XG4gICAgaWYgKCF0KSByZXR1cm47XG4gICAgdC5zZXRQb3NpdGlvbih4LCB5KS5zZXRUZXh0KHRleHQpLnNldENvbG9yKGNvbG9yKS5zZXRWaXNpYmxlKHRydWUpO1xuICB9XG5cbiAgcHJpdmF0ZSByZW5kZXJTcGFya3MoKTogdm9pZCB7XG4gICAgdGhpcy5zcGFya0dmeC5jbGVhcigpO1xuICAgIGZvciAoY29uc3QgcCBvZiB0aGlzLnNwYXJrcykge1xuICAgICAgY29uc3QgYSA9IFBoYXNlci5NYXRoLkNsYW1wKHAubGlmZSAvIHAubWF4TGlmZSwgMCwgMSk7XG4gICAgICB0aGlzLnNwYXJrR2Z4LmZpbGxTdHlsZShwLmNvbG9yLCBhKTtcbiAgICAgIHRoaXMuc3BhcmtHZnguZmlsbENpcmNsZShwLngsIHAueSwgcC5zaXplICogYSk7XG4gICAgICB0aGlzLnNwYXJrR2Z4LmZpbGxTdHlsZSgweGZmZmZmZiwgYSAqIDAuNyk7XG4gICAgICB0aGlzLnNwYXJrR2Z4LmZpbGxDaXJjbGUocC54LCBwLnksIHAuc2l6ZSAqIGEgKiAwLjQ1KTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBUcnVzc0NoYWxsZW5nZSB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNvbnN0IFNISUZUX0NIQUxMRU5HRVM6IFRydXNzQ2hhbGxlbmdlW10gPSBbXG4gIHtcbiAgICBpZDogJ3NwYW4tMDEnLFxuICAgIHNwYW5Db2RlOiAnU1BBTiAwMScsXG4gICAgbW9kZTogJ1NTUycsXG4gICAgbW9kZUxhYmVsOiAnMyBTVEVFTCBHSVJERVJTIChTU1MpJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyBpZDogJ3MxLWJhc2UnLCBraW5kOiAnc2lkZScsIHZhbHVlOiA4LCBsYWJlbDogJzhtJywgc2xvdFJvbGU6ICdiYXNlJyB9LFxuICAgICAgeyBpZDogJ3MxLWxlZnQnLCBraW5kOiAnc2lkZScsIHZhbHVlOiA1LCBsYWJlbDogJzVtJywgc2xvdFJvbGU6ICdsZWZ0JyB9LFxuICAgICAgeyBpZDogJ3MxLXJpZ2h0Jywga2luZDogJ3NpZGUnLCB2YWx1ZTogNiwgbGFiZWw6ICc2bScsIHNsb3RSb2xlOiAncmlnaHQnIH0sXG4gICAgXSxcbiAgICB2ZXJkaWN0OiAndW5pcXVlJyxcbiAgICBmb3JtdWxhU3VtbWFyeTogJzUgKyA2ID0gMTEgPiA4JyxcbiAgICBleHBsYW5hdGlvbjogJ1RoZSB0d28gc2hvcnRlciBnaXJkZXJzIGV4Y2VlZCB0aGUgbG9uZ2VzdCAoNSArIDYgPiA4KSwgbG9ja2luZyBpbnRvIDEgdW5pcXVlIHJpZ2lkIHRydXNzLicsXG4gICAgdHJ1Y2tUb25zOiAxNCxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3Bhbi0wMicsXG4gICAgc3BhbkNvZGU6ICdTUEFOIDAyJyxcbiAgICBtb2RlOiAnU1NTJyxcbiAgICBtb2RlTGFiZWw6ICczIFNURUVMIEdJUkRFUlMgKFNTUyknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IGlkOiAnczItYmFzZScsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDksIGxhYmVsOiAnOW0nLCBzbG90Um9sZTogJ2Jhc2UnIH0sXG4gICAgICB7IGlkOiAnczItbGVmdCcsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDMsIGxhYmVsOiAnM20nLCBzbG90Um9sZTogJ2xlZnQnIH0sXG4gICAgICB7IGlkOiAnczItcmlnaHQnLCBraW5kOiAnc2lkZScsIHZhbHVlOiA0LCBsYWJlbDogJzRtJywgc2xvdFJvbGU6ICdyaWdodCcgfSxcbiAgICBdLFxuICAgIHZlcmRpY3Q6ICdpbXBvc3NpYmxlJyxcbiAgICBmb3JtdWxhU3VtbWFyeTogJzMgKyA0ID0gNyA8PSA5JyxcbiAgICBleHBsYW5hdGlvbjogJzMgKyA0ID0gNyBpcyBzaG9ydGVyIHRoYW4gdGhlIDltIGJhc2UgXHUyMDE0IHRoZSBhcm1zIGZhbGwgZmxhdCB3aXRoIGEgMm0gZ2FwIScsXG4gICAgdHJ1Y2tUb25zOiAxNCxcbiAgfSxcbiAge1xuICAgIGlkOiAnc3Bhbi0wMycsXG4gICAgc3BhbkNvZGU6ICdTUEFOIDAzJyxcbiAgICBtb2RlOiAnU1NTJyxcbiAgICBtb2RlTGFiZWw6ICczIFNURUVMIEdJUkRFUlMgKFNTUyknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IGlkOiAnczMtYmFzZScsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDgsIGxhYmVsOiAnOG0nLCBzbG90Um9sZTogJ2Jhc2UnIH0sXG4gICAgICB7IGlkOiAnczMtbGVmdCcsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDQsIGxhYmVsOiAnNG0nLCBzbG90Um9sZTogJ2xlZnQnIH0sXG4gICAgICB7IGlkOiAnczMtcmlnaHQnLCBraW5kOiAnc2lkZScsIHZhbHVlOiA0LCBsYWJlbDogJzRtJywgc2xvdFJvbGU6ICdyaWdodCcgfSxcbiAgICBdLFxuICAgIHZlcmRpY3Q6ICdpbXBvc3NpYmxlJyxcbiAgICBmb3JtdWxhU3VtbWFyeTogJzQgKyA0ID0gOCA8PSA4JyxcbiAgICBleHBsYW5hdGlvbjogJzQgKyA0IGVxdWFscyA4IChub3Qgc3RyaWN0bHkgZ3JlYXRlciEpLCBzbyB0aGUgZ2lyZGVycyBjb2xsYXBzZSBmbGF0IG9udG8gdGhlIGRlY2suJyxcbiAgICBoYXNUcmVtb3I6IHRydWUsXG4gICAgdHJ1Y2tUb25zOiAxNixcbiAgfSxcbiAge1xuICAgIGlkOiAnc3Bhbi0wNCcsXG4gICAgc3BhbkNvZGU6ICdTUEFOIDA0JyxcbiAgICBtb2RlOiAnQUFBJyxcbiAgICBtb2RlTGFiZWw6ICczIEFOR0xFIEJSQUNLRVRTIChBQUEpJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyBpZDogJ3M0LWEnLCBraW5kOiAnYW5nbGUnLCB2YWx1ZTogNjAsIGxhYmVsOiAnNjBcdTAwQjAnLCBzbG90Um9sZTogJ2Jhc2UnIH0sXG4gICAgICB7IGlkOiAnczQtYicsIGtpbmQ6ICdhbmdsZScsIHZhbHVlOiA2MCwgbGFiZWw6ICc2MFx1MDBCMCcsIHNsb3RSb2xlOiAnbGVmdCcgfSxcbiAgICAgIHsgaWQ6ICdzNC1jJywga2luZDogJ2FuZ2xlJywgdmFsdWU6IDYwLCBsYWJlbDogJzYwXHUwMEIwJywgc2xvdFJvbGU6ICdyaWdodCcgfSxcbiAgICBdLFxuICAgIHZlcmRpY3Q6ICdtdWx0aXBsZScsXG4gICAgZm9ybXVsYVN1bW1hcnk6ICc2MFx1MDBCMCArIDYwXHUwMEIwICsgNjBcdTAwQjAgPSAxODBcdTAwQjAgKE5vIEZpeGVkIFNpZGUpJyxcbiAgICBleHBsYW5hdGlvbjogJ1RocmVlIGFuZ2xlcyBzdW1taW5nIHRvIDE4MFx1MDBCMCBjcmVhdGUgaW5maW5pdGVseSBtYW55IHNpbWlsYXIgdHJpYW5nbGVzIG9mIGFueSBzY2FsZSEnLFxuICAgIHRydWNrVG9uczogMTIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwYW4tMDUnLFxuICAgIHNwYW5Db2RlOiAnU1BBTiAwNScsXG4gICAgbW9kZTogJ1NBUycsXG4gICAgbW9kZUxhYmVsOiAnU0lERSBcdTAwQjcgQU5HTEUgXHUwMEI3IFNJREUgKFNBUyknLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IGlkOiAnczUtYmFzZScsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDgsIGxhYmVsOiAnOG0nLCBzbG90Um9sZTogJ2Jhc2UnIH0sXG4gICAgICB7IGlkOiAnczUtYW5nJywga2luZDogJ2FuZ2xlJywgdmFsdWU6IDYwLCBsYWJlbDogJzYwXHUwMEIwJywgc2xvdFJvbGU6ICdsZWZ0JyB9LFxuICAgICAgeyBpZDogJ3M1LXNpZGUnLCBraW5kOiAnc2lkZScsIHZhbHVlOiA2LCBsYWJlbDogJzZtJywgc2xvdFJvbGU6ICdyaWdodCcgfSxcbiAgICBdLFxuICAgIHZlcmRpY3Q6ICd1bmlxdWUnLFxuICAgIGZvcm11bGFTdW1tYXJ5OiAnU0FTOiA4bSwgNjBcdTAwQjAsIDZtIC0+IEZpeGVkIE9wcG9zaXRlIFNwYW4nLFxuICAgIGV4cGxhbmF0aW9uOiAnVHdvIHNpZGVzIHdpdGggdGhlIGluY2x1ZGVkIDYwXHUwMEIwIGFuZ2xlIGxvY2sgdGhlIHRoaXJkIGdpcmRlciB0byBleGFjdGx5IG9uZSB1bmlxdWUgdHJ1c3MuJyxcbiAgICB0cnVja1RvbnM6IDE4LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGFuLTA2JyxcbiAgICBzcGFuQ29kZTogJ1NQQU4gMDYnLFxuICAgIG1vZGU6ICdBU0EnLFxuICAgIG1vZGVMYWJlbDogJ0FOR0xFIFx1MDBCNyBTSURFIFx1MDBCNyBBTkdMRSAoQVNBKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgaWQ6ICdzNi1iYXNlJywga2luZDogJ3NpZGUnLCB2YWx1ZTogOCwgbGFiZWw6ICc4bScsIHNsb3RSb2xlOiAnYmFzZScgfSxcbiAgICAgIHsgaWQ6ICdzNi1hJywga2luZDogJ2FuZ2xlJywgdmFsdWU6IDUwLCBsYWJlbDogJzUwXHUwMEIwJywgc2xvdFJvbGU6ICdsZWZ0JyB9LFxuICAgICAgeyBpZDogJ3M2LWInLCBraW5kOiAnYW5nbGUnLCB2YWx1ZTogNjAsIGxhYmVsOiAnNjBcdTAwQjAnLCBzbG90Um9sZTogJ3JpZ2h0JyB9LFxuICAgIF0sXG4gICAgdmVyZGljdDogJ3VuaXF1ZScsXG4gICAgZm9ybXVsYVN1bW1hcnk6ICc1MFx1MDBCMCArIDYwXHUwMEIwID0gMTEwXHUwMEIwIDwgMTgwXHUwMEIwIChGaXhlZCA4bSBCYXNlKScsXG4gICAgZXhwbGFuYXRpb246ICdUd28gYW5nbGVzIHVuZGVyIDE4MFx1MDBCMCBvbiBhIGZpeGVkIDhtIGJhc2UgbWVldCBhdCBvbmUgdW5pcXVlIGFwZXggKDcwXHUwMEIwKS4nLFxuICAgIGhhc1RyZW1vcjogdHJ1ZSxcbiAgICB0cnVja1RvbnM6IDIwLFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGFuLTA3JyxcbiAgICBzcGFuQ29kZTogJ1NQQU4gMDcnLFxuICAgIG1vZGU6ICdBU0EnLFxuICAgIG1vZGVMYWJlbDogJ0FOR0xFIFx1MDBCNyBTSURFIFx1MDBCNyBBTkdMRSAoQVNBKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgaWQ6ICdzNy1iYXNlJywga2luZDogJ3NpZGUnLCB2YWx1ZTogNywgbGFiZWw6ICc3bScsIHNsb3RSb2xlOiAnYmFzZScgfSxcbiAgICAgIHsgaWQ6ICdzNy1hJywga2luZDogJ2FuZ2xlJywgdmFsdWU6IDEwMCwgbGFiZWw6ICcxMDBcdTAwQjAnLCBzbG90Um9sZTogJ2xlZnQnIH0sXG4gICAgICB7IGlkOiAnczctYicsIGtpbmQ6ICdhbmdsZScsIHZhbHVlOiA5NSwgbGFiZWw6ICc5NVx1MDBCMCcsIHNsb3RSb2xlOiAncmlnaHQnIH0sXG4gICAgXSxcbiAgICB2ZXJkaWN0OiAnaW1wb3NzaWJsZScsXG4gICAgZm9ybXVsYVN1bW1hcnk6ICcxMDBcdTAwQjAgKyA5NVx1MDBCMCA9IDE5NVx1MDBCMCA+PSAxODBcdTAwQjAnLFxuICAgIGV4cGxhbmF0aW9uOiAnVHdvIGFuZ2xlcyBhbHJlYWR5IHN1bSB0byAxOTVcdTAwQjAgXHUyMDE0IHRoZSBnaXJkZXJzIGZsYXJlIGFwYXJ0IGFuZCBjYW4gbmV2ZXIgbWVldCEnLFxuICAgIHRydWNrVG9uczogMTgsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwYW4tMDgnLFxuICAgIHNwYW5Db2RlOiAnU1BBTiAwOCcsXG4gICAgbW9kZTogJ0FBQScsXG4gICAgbW9kZUxhYmVsOiAnMyBBTkdMRSBCUkFDS0VUUyAoQUFBKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgaWQ6ICdzOC1hJywga2luZDogJ2FuZ2xlJywgdmFsdWU6IDQ1LCBsYWJlbDogJzQ1XHUwMEIwJywgc2xvdFJvbGU6ICdiYXNlJyB9LFxuICAgICAgeyBpZDogJ3M4LWInLCBraW5kOiAnYW5nbGUnLCB2YWx1ZTogNjAsIGxhYmVsOiAnNjBcdTAwQjAnLCBzbG90Um9sZTogJ2xlZnQnIH0sXG4gICAgICB7IGlkOiAnczgtYycsIGtpbmQ6ICdhbmdsZScsIHZhbHVlOiA3NSwgbGFiZWw6ICc3NVx1MDBCMCcsIHNsb3RSb2xlOiAncmlnaHQnIH0sXG4gICAgXSxcbiAgICB2ZXJkaWN0OiAnbXVsdGlwbGUnLFxuICAgIGZvcm11bGFTdW1tYXJ5OiAnNDVcdTAwQjAgKyA2MFx1MDBCMCArIDc1XHUwMEIwID0gMTgwXHUwMEIwIChTY2FsYWJsZSknLFxuICAgIGV4cGxhbmF0aW9uOiAnQWxsIHRocmVlIGFuZ2xlcyBzdW0gdG8gMTgwXHUwMEIwLCBidXQgd2l0aG91dCBhIGZpeGVkIGdpcmRlciBsZW5ndGgsIG1hbnkgc2ltaWxhciB0cnVzc2VzIGZpdC4nLFxuICAgIGhhc1RyZW1vcjogdHJ1ZSxcbiAgICB0cnVja1RvbnM6IDE2LFxuICB9LFxuICB7XG4gICAgaWQ6ICdzcGFuLTA5JyxcbiAgICBzcGFuQ29kZTogJ1NQQU4gMDknLFxuICAgIG1vZGU6ICdTU0EnLFxuICAgIG1vZGVMYWJlbDogJ1NJREUgXHUwMEI3IFNJREUgXHUwMEI3IEFOR0xFIChTU0EpJyxcbiAgICBwYXJ0czogW1xuICAgICAgeyBpZDogJ3M5LWFjJywga2luZDogJ3NpZGUnLCB2YWx1ZTogNywgbGFiZWw6ICc3bScsIHNsb3RSb2xlOiAnYmFzZScgfSxcbiAgICAgIHsgaWQ6ICdzOS1hbmcnLCBraW5kOiAnYW5nbGUnLCB2YWx1ZTogMzUsIGxhYmVsOiAnMzVcdTAwQjAnLCBzbG90Um9sZTogJ2xlZnQnIH0sXG4gICAgICB7IGlkOiAnczktYmMnLCBraW5kOiAnc2lkZScsIHZhbHVlOiA1LCBsYWJlbDogJzVtJywgc2xvdFJvbGU6ICdyaWdodCcgfSxcbiAgICBdLFxuICAgIHZlcmRpY3Q6ICdtdWx0aXBsZScsXG4gICAgZm9ybXVsYVN1bW1hcnk6ICdTU0EgQW1iaWd1b3VzOiA1bSBBcm0gU3dpbmdzIFRvIDIgUGlucycsXG4gICAgZXhwbGFuYXRpb246ICdOb24taW5jbHVkZWQgMzVcdTAwQjAgYW5nbGUgbGV0cyB0aGUgNW0gZ2lyZGVyIGxvY2sgYXQgdHdvIGRpZmZlcmVudCBiYXNlIHBpbnMgKGFjdXRlICYgb2J0dXNlKSEnLFxuICAgIHRydWNrVG9uczogMjIsXG4gIH0sXG4gIHtcbiAgICBpZDogJ3NwYW4tMTAnLFxuICAgIHNwYW5Db2RlOiAnU1BBTiAxMCcsXG4gICAgbW9kZTogJ1NTUycsXG4gICAgbW9kZUxhYmVsOiAnTUFTVEVSIFNQQU4gXHUwMEI3IDMgR0lSREVSUyAoU1NTKScsXG4gICAgcGFydHM6IFtcbiAgICAgIHsgaWQ6ICdzMTAtYmFzZScsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDEwLCBsYWJlbDogJzEwbScsIHNsb3RSb2xlOiAnYmFzZScgfSxcbiAgICAgIHsgaWQ6ICdzMTAtbGVmdCcsIGtpbmQ6ICdzaWRlJywgdmFsdWU6IDYsIGxhYmVsOiAnNm0nLCBzbG90Um9sZTogJ2xlZnQnIH0sXG4gICAgICB7IGlkOiAnczEwLXJpZ2h0Jywga2luZDogJ3NpZGUnLCB2YWx1ZTogOCwgbGFiZWw6ICc4bScsIHNsb3RSb2xlOiAncmlnaHQnIH0sXG4gICAgXSxcbiAgICB2ZXJkaWN0OiAndW5pcXVlJyxcbiAgICBmb3JtdWxhU3VtbWFyeTogJzYgKyA4ID0gMTQgPiAxMCAoNi04LTEwIFJpZ2h0IFRydXNzKScsXG4gICAgZXhwbGFuYXRpb246ICc2ICsgOCA+IDEwIGxvY2tzIGludG8gYSByb2NrLXNvbGlkIDkwXHUwMEIwIHJpZ2h0IHRydXNzIFx1MjAxNCBob2xkcyB0aGUgaGVhdnkgMjR0IHRlc3QgcmlnIScsXG4gICAgaGFzVHJlbW9yOiB0cnVlLFxuICAgIHRydWNrVG9uczogMjQsXG4gIH0sXG5dO1xuIiwgImltcG9ydCB7IFRyaWFuZ2xlR2VvbWV0cnksIFRydXNzQ2hhbGxlbmdlIH0gZnJvbSAnLi4vdHlwZXMnO1xuXG5jb25zdCBERUcyUkFEID0gTWF0aC5QSSAvIDE4MDtcbmNvbnN0IFJBRDJERUcgPSAxODAgLyBNYXRoLlBJO1xuXG4vKipcbiAqIFNvbHZlcyBleGFjdCAyRCBibHVlcHJpbnQgZ2VvbWV0cnkgKGluIG1ldGVycywgeS11cCBuZWdhdGVkIHRvIHNjcmVlbiB5LWRvd24pXG4gKiBmb3IgU1NTLCBTQVMsIEFTQSwgQUFBLCBhbmQgU1NBIGNoYWxsZW5nZXMuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzb2x2ZUNoYWxsZW5nZUdlb21ldHJ5KGNoOiBUcnVzc0NoYWxsZW5nZSk6IFRyaWFuZ2xlR2VvbWV0cnkge1xuICBjb25zdCBbcDAsIHAxLCBwMl0gPSBjaC5wYXJ0cztcblxuICBpZiAoY2gubW9kZSA9PT0gJ1NTUycpIHtcbiAgICAvLyBCYXNlIGlzIGFsd2F5cyB0aGUgbG9uZ2VzdCBzaWRlIChwMCkgc28gdGhlIGhpbmdlIHZpc3VhbGx5IHRlc3RzIGEgKyBiIHZzIGNcbiAgICBjb25zdCBiYXNlID0gcDAudmFsdWU7XG4gICAgY29uc3QgbGVmdCA9IHAxLnZhbHVlO1xuICAgIGNvbnN0IHJpZ2h0ID0gcDIudmFsdWU7XG5cbiAgICBjb25zdCBhID0geyB4OiAwLCB5OiAwIH07XG4gICAgY29uc3QgYiA9IHsgeDogYmFzZSwgeTogMCB9O1xuXG4gICAgaWYgKGxlZnQgKyByaWdodCA8PSBiYXNlICsgMWUtNikge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgYSxcbiAgICAgICAgYixcbiAgICAgICAgYzogeyB4OiBiYXNlICogMC41LCB5OiAwIH0sXG4gICAgICAgIHNpZGVBQjogYmFzZSxcbiAgICAgICAgc2lkZUFDOiBsZWZ0LFxuICAgICAgICBzaWRlQkM6IHJpZ2h0LFxuICAgICAgICBhbmdsZUE6IDAsXG4gICAgICAgIGFuZ2xlQjogMCxcbiAgICAgICAgYW5nbGVDOiAxODAsXG4gICAgICAgIGNsb3NlczogZmFsc2UsXG4gICAgICAgIGZhaWxSZWFzb246ICdzaWRlX2luZXF1YWxpdHknLFxuICAgICAgICBsZWZ0QXJtTGVuOiBsZWZ0LFxuICAgICAgICByaWdodEFybUxlbjogcmlnaHQsXG4gICAgICB9O1xuICAgIH1cblxuICAgIC8vIExhdyBvZiBjb3NpbmVzIGZvciBhcGV4IENcbiAgICBjb25zdCBjb3NBID0gY2xhbXAoKGJhc2UgKiBiYXNlICsgbGVmdCAqIGxlZnQgLSByaWdodCAqIHJpZ2h0KSAvICgyICogYmFzZSAqIGxlZnQpLCAtMSwgMSk7XG4gICAgY29uc3QgcmFkQSA9IE1hdGguYWNvcyhjb3NBKTtcbiAgICBjb25zdCBjeCA9IGxlZnQgKiBNYXRoLmNvcyhyYWRBKTtcbiAgICBjb25zdCBjeSA9IC1sZWZ0ICogTWF0aC5zaW4ocmFkQSk7XG5cbiAgICBjb25zdCBjb3NCID0gY2xhbXAoKGJhc2UgKiBiYXNlICsgcmlnaHQgKiByaWdodCAtIGxlZnQgKiBsZWZ0KSAvICgyICogYmFzZSAqIHJpZ2h0KSwgLTEsIDEpO1xuICAgIGNvbnN0IGRlZ0EgPSBNYXRoLnJvdW5kKHJhZEEgKiBSQUQyREVHKTtcbiAgICBjb25zdCBkZWdCID0gTWF0aC5yb3VuZChNYXRoLmFjb3MoY29zQikgKiBSQUQyREVHKTtcbiAgICBjb25zdCBkZWdDID0gTWF0aC5tYXgoMSwgMTgwIC0gZGVnQSAtIGRlZ0IpO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGEsXG4gICAgICBiLFxuICAgICAgYzogeyB4OiBjeCwgeTogY3kgfSxcbiAgICAgIHNpZGVBQjogYmFzZSxcbiAgICAgIHNpZGVBQzogbGVmdCxcbiAgICAgIHNpZGVCQzogcmlnaHQsXG4gICAgICBhbmdsZUE6IGRlZ0EsXG4gICAgICBhbmdsZUI6IGRlZ0IsXG4gICAgICBhbmdsZUM6IGRlZ0MsXG4gICAgICBjbG9zZXM6IHRydWUsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChjaC5tb2RlID09PSAnU0FTJykge1xuICAgIC8vIHAwID0gYmFzZSBzaWRlLCBwMSA9IGluY2x1ZGVkIGFuZ2xlIGF0IEEsIHAyID0gbGVmdCBzaWRlIEFDXG4gICAgY29uc3QgYmFzZSA9IHAwLnZhbHVlO1xuICAgIGNvbnN0IGFuZ0EgPSBwMS52YWx1ZTtcbiAgICBjb25zdCBsZWZ0ID0gcDIudmFsdWU7XG5cbiAgICBjb25zdCBhID0geyB4OiAwLCB5OiAwIH07XG4gICAgY29uc3QgYiA9IHsgeDogYmFzZSwgeTogMCB9O1xuXG4gICAgaWYgKGFuZ0EgPD0gMCB8fCBhbmdBID49IDE4MCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgYSxcbiAgICAgICAgYixcbiAgICAgICAgYzogeyB4OiBiYXNlICogMC41LCB5OiAwIH0sXG4gICAgICAgIHNpZGVBQjogYmFzZSxcbiAgICAgICAgc2lkZUFDOiBsZWZ0LFxuICAgICAgICBzaWRlQkM6IGJhc2UgKyBsZWZ0LFxuICAgICAgICBhbmdsZUE6IGFuZ0EsXG4gICAgICAgIGFuZ2xlQjogMCxcbiAgICAgICAgYW5nbGVDOiAwLFxuICAgICAgICBjbG9zZXM6IGZhbHNlLFxuICAgICAgICBmYWlsUmVhc29uOiAnYW5nbGVfc3VtJyxcbiAgICAgIH07XG4gICAgfVxuXG4gICAgY29uc3QgcmFkQSA9IGFuZ0EgKiBERUcyUkFEO1xuICAgIGNvbnN0IGN4ID0gbGVmdCAqIE1hdGguY29zKHJhZEEpO1xuICAgIGNvbnN0IGN5ID0gLWxlZnQgKiBNYXRoLnNpbihyYWRBKTtcbiAgICBjb25zdCByaWdodCA9IE1hdGguaHlwb3QoYmFzZSAtIGN4LCBjeSk7XG4gICAgY29uc3QgY29zQiA9IGNsYW1wKChiYXNlICogYmFzZSArIHJpZ2h0ICogcmlnaHQgLSBsZWZ0ICogbGVmdCkgLyAoMiAqIGJhc2UgKiByaWdodCksIC0xLCAxKTtcbiAgICBjb25zdCBkZWdCID0gTWF0aC5yb3VuZChNYXRoLmFjb3MoY29zQikgKiBSQUQyREVHKTtcbiAgICBjb25zdCBkZWdDID0gTWF0aC5tYXgoMSwgMTgwIC0gYW5nQSAtIGRlZ0IpO1xuXG4gICAgcmV0dXJuIHtcbiAgICAgIGEsXG4gICAgICBiLFxuICAgICAgYzogeyB4OiBjeCwgeTogY3kgfSxcbiAgICAgIHNpZGVBQjogYmFzZSxcbiAgICAgIHNpZGVBQzogbGVmdCxcbiAgICAgIHNpZGVCQzogTWF0aC5yb3VuZChyaWdodCAqIDEwKSAvIDEwLFxuICAgICAgYW5nbGVBOiBhbmdBLFxuICAgICAgYW5nbGVCOiBkZWdCLFxuICAgICAgYW5nbGVDOiBkZWdDLFxuICAgICAgY2xvc2VzOiB0cnVlLFxuICAgIH07XG4gIH1cblxuICBpZiAoY2gubW9kZSA9PT0gJ0FTQScpIHtcbiAgICAvLyBwMCA9IGJhc2Ugc2lkZSwgcDEgPSBhbmdsZSBhdCBBLCBwMiA9IGFuZ2xlIGF0IEJcbiAgICBjb25zdCBiYXNlID0gcDAudmFsdWU7XG4gICAgY29uc3QgYW5nQSA9IHAxLnZhbHVlO1xuICAgIGNvbnN0IGFuZ0IgPSBwMi52YWx1ZTtcbiAgICBjb25zdCBhID0geyB4OiAwLCB5OiAwIH07XG4gICAgY29uc3QgYiA9IHsgeDogYmFzZSwgeTogMCB9O1xuXG4gICAgaWYgKGFuZ0EgKyBhbmdCID49IDE4MCkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgYSxcbiAgICAgICAgYixcbiAgICAgICAgYzogeyB4OiBiYXNlICogMC41LCB5OiAtYmFzZSAqIDAuNSB9LFxuICAgICAgICBzaWRlQUI6IGJhc2UsXG4gICAgICAgIHNpZGVBQzogYmFzZSAqIDAuODUsXG4gICAgICAgIHNpZGVCQzogYmFzZSAqIDAuODUsXG4gICAgICAgIGFuZ2xlQTogYW5nQSxcbiAgICAgICAgYW5nbGVCOiBhbmdCLFxuICAgICAgICBhbmdsZUM6IDAsXG4gICAgICAgIGNsb3NlczogZmFsc2UsXG4gICAgICAgIGZhaWxSZWFzb246ICdhbmdsZV9zdW0nLFxuICAgICAgICByYXlBbmdsZUE6IGFuZ0EsXG4gICAgICAgIHJheUFuZ2xlQjogYW5nQixcbiAgICAgIH07XG4gICAgfVxuXG4gICAgY29uc3QgYW5nQyA9IDE4MCAtIGFuZ0EgLSBhbmdCO1xuICAgIGNvbnN0IHNpbkMgPSBNYXRoLnNpbihhbmdDICogREVHMlJBRCk7XG4gICAgY29uc3QgbGVmdCA9IChiYXNlICogTWF0aC5zaW4oYW5nQiAqIERFRzJSQUQpKSAvIHNpbkM7XG4gICAgY29uc3QgcmlnaHQgPSAoYmFzZSAqIE1hdGguc2luKGFuZ0EgKiBERUcyUkFEKSkgLyBzaW5DO1xuICAgIGNvbnN0IHJhZEEgPSBhbmdBICogREVHMlJBRDtcblxuICAgIHJldHVybiB7XG4gICAgICBhLFxuICAgICAgYixcbiAgICAgIGM6IHsgeDogbGVmdCAqIE1hdGguY29zKHJhZEEpLCB5OiAtbGVmdCAqIE1hdGguc2luKHJhZEEpIH0sXG4gICAgICBzaWRlQUI6IGJhc2UsXG4gICAgICBzaWRlQUM6IE1hdGgucm91bmQobGVmdCAqIDEwKSAvIDEwLFxuICAgICAgc2lkZUJDOiBNYXRoLnJvdW5kKHJpZ2h0ICogMTApIC8gMTAsXG4gICAgICBhbmdsZUE6IGFuZ0EsXG4gICAgICBhbmdsZUI6IGFuZ0IsXG4gICAgICBhbmdsZUM6IGFuZ0MsXG4gICAgICBjbG9zZXM6IHRydWUsXG4gICAgfTtcbiAgfVxuXG4gIGlmIChjaC5tb2RlID09PSAnQUFBJykge1xuICAgIC8vIHAwID0gYW5nbGVBLCBwMSA9IGFuZ2xlQiwgcDIgPSBhbmdsZUNcbiAgICBjb25zdCBhbmdBID0gcDAudmFsdWU7XG4gICAgY29uc3QgYW5nQiA9IHAxLnZhbHVlO1xuICAgIGNvbnN0IGFuZ0MgPSBwMi52YWx1ZTtcbiAgICBjb25zdCBub21pbmFsQmFzZSA9IDg7XG4gICAgY29uc3QgYSA9IHsgeDogMCwgeTogMCB9O1xuICAgIGNvbnN0IGIgPSB7IHg6IG5vbWluYWxCYXNlLCB5OiAwIH07XG5cbiAgICBpZiAoTWF0aC5hYnMoYW5nQSArIGFuZ0IgKyBhbmdDIC0gMTgwKSA+IDAuMSkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgYSxcbiAgICAgICAgYixcbiAgICAgICAgYzogeyB4OiBub21pbmFsQmFzZSAqIDAuNSwgeTogLTQgfSxcbiAgICAgICAgc2lkZUFCOiBub21pbmFsQmFzZSxcbiAgICAgICAgc2lkZUFDOiA2LFxuICAgICAgICBzaWRlQkM6IDYsXG4gICAgICAgIGFuZ2xlQTogYW5nQSxcbiAgICAgICAgYW5nbGVCOiBhbmdCLFxuICAgICAgICBhbmdsZUM6IGFuZ0MsXG4gICAgICAgIGNsb3NlczogZmFsc2UsXG4gICAgICAgIGZhaWxSZWFzb246ICdhbmdsZV9zdW0nLFxuICAgICAgICByYXlBbmdsZUE6IGFuZ0EsXG4gICAgICAgIHJheUFuZ2xlQjogYW5nQixcbiAgICAgIH07XG4gICAgfVxuXG4gICAgY29uc3Qgc2luQyA9IE1hdGguc2luKGFuZ0MgKiBERUcyUkFEKTtcbiAgICBjb25zdCBsZWZ0ID0gKG5vbWluYWxCYXNlICogTWF0aC5zaW4oYW5nQiAqIERFRzJSQUQpKSAvIHNpbkM7XG4gICAgY29uc3QgcmlnaHQgPSAobm9taW5hbEJhc2UgKiBNYXRoLnNpbihhbmdBICogREVHMlJBRCkpIC8gc2luQztcbiAgICBjb25zdCByYWRBID0gYW5nQSAqIERFRzJSQUQ7XG5cbiAgICByZXR1cm4ge1xuICAgICAgYSxcbiAgICAgIGIsXG4gICAgICBjOiB7IHg6IGxlZnQgKiBNYXRoLmNvcyhyYWRBKSwgeTogLWxlZnQgKiBNYXRoLnNpbihyYWRBKSB9LFxuICAgICAgc2lkZUFCOiBub21pbmFsQmFzZSxcbiAgICAgIHNpZGVBQzogTWF0aC5yb3VuZChsZWZ0ICogMTApIC8gMTAsXG4gICAgICBzaWRlQkM6IE1hdGgucm91bmQocmlnaHQgKiAxMCkgLyAxMCxcbiAgICAgIGFuZ2xlQTogYW5nQSxcbiAgICAgIGFuZ2xlQjogYW5nQixcbiAgICAgIGFuZ2xlQzogYW5nQyxcbiAgICAgIGNsb3NlczogdHJ1ZSxcbiAgICB9O1xuICB9XG5cbiAgLy8gU1NBIEFtYmlndW91cyBjYXNlOiBwMCA9IGtub3duIGFkamFjZW50IHNpZGUgQUMgKDdtKSwgcDEgPSBhbmdsZSBhdCBBICgzNVx1MDBCMCksIHAyID0gc3dpbmdpbmcgb3Bwb3NpdGUgc2lkZSBCQyAoNW0pXG4gIC8vIFBsYWNlIEEgYXQgKDAsMCksIGtub3duIHNpZGUgQUMgZ29pbmcgdXAtcmlnaHQgYXQgYW5nbGVBLCBhbmQgc3dpbmdpbmcgc2lkZSBCQyBmcm9tIEMgZG93biB0byB0aGUgaG9yaXpvbnRhbCByYXkgZnJvbSBBIVxuICBjb25zdCBzaWRlQUMgPSBwMC52YWx1ZTtcbiAgY29uc3QgYW5nQSA9IHAxLnZhbHVlO1xuICBjb25zdCBzaWRlQkMgPSBwMi52YWx1ZTtcbiAgY29uc3QgcmFkQSA9IGFuZ0EgKiBERUcyUkFEO1xuICBjb25zdCBjeCA9IHNpZGVBQyAqIE1hdGguY29zKHJhZEEpO1xuICBjb25zdCBjeSA9IC1zaWRlQUMgKiBNYXRoLnNpbihyYWRBKTtcbiAgY29uc3QgaCA9IE1hdGguYWJzKGN5KTsgLy8gYWx0aXR1ZGUgZnJvbSBDIHRvIGhvcml6b250YWwgcmF5XG5cbiAgY29uc3QgYSA9IHsgeDogMCwgeTogMCB9O1xuICBpZiAoc2lkZUJDIDwgaCAtIDFlLTYpIHtcbiAgICByZXR1cm4ge1xuICAgICAgYSxcbiAgICAgIGI6IHsgeDogc2lkZUFDICogMS4xLCB5OiAwIH0sXG4gICAgICBjOiB7IHg6IGN4LCB5OiBjeSB9LFxuICAgICAgc2lkZUFCOiBzaWRlQUMsXG4gICAgICBzaWRlQUMsXG4gICAgICBzaWRlQkMsXG4gICAgICBhbmdsZUE6IGFuZ0EsXG4gICAgICBhbmdsZUI6IDAsXG4gICAgICBhbmdsZUM6IDAsXG4gICAgICBjbG9zZXM6IGZhbHNlLFxuICAgICAgZmFpbFJlYXNvbjogJ3NpZGVfaW5lcXVhbGl0eScsXG4gICAgICBsZWZ0QXJtTGVuOiBzaWRlQUMsXG4gICAgICByaWdodEFybUxlbjogc2lkZUJDLFxuICAgIH07XG4gIH1cblxuICBjb25zdCBkeCA9IE1hdGguc3FydChNYXRoLm1heCgwLCBzaWRlQkMgKiBzaWRlQkMgLSBoICogaCkpO1xuICBjb25zdCBiMXggPSBjeCArIGR4OyAvLyBsYXJnZXIgYWN1dGUgdHJpYW5nbGVcbiAgY29uc3QgYjJ4ID0gTWF0aC5tYXgoMC41LCBjeCAtIGR4KTsgLy8gc21hbGxlciBvYnR1c2UgdHJpYW5nbGVcblxuICAvLyBTdG9yZSBDIGFzIGFwZXgsIGIgYXMgcHJpbWFyeSBiYXNlIHBpbiwgY0FsdCBhcyBhbHRlcm5hdGUgQiBwaW4gKHdlIGhhbmRsZSBTU0EgZXhwbGljaXRseSBpbiByZW5kZXJlcilcbiAgcmV0dXJuIHtcbiAgICBhLFxuICAgIGI6IHsgeDogYjF4LCB5OiAwIH0sXG4gICAgYzogeyB4OiBjeCwgeTogY3kgfSxcbiAgICBjQWx0OiB7IHg6IGIyeCwgeTogMCB9LFxuICAgIHNpZGVBQjogTWF0aC5yb3VuZChiMXggKiAxMCkgLyAxMCxcbiAgICBzaWRlQUMsXG4gICAgc2lkZUJDLFxuICAgIGFuZ2xlQTogYW5nQSxcbiAgICBhbmdsZUI6IE1hdGgucm91bmQoTWF0aC5hc2luKGNsYW1wKGggLyBzaWRlQkMsIC0xLCAxKSkgKiBSQUQyREVHKSxcbiAgICBhbmdsZUM6IE1hdGgucm91bmQoMTgwIC0gYW5nQSAtIE1hdGguYXNpbihjbGFtcChoIC8gc2lkZUJDLCAtMSwgMSkpICogUkFEMkRFRyksXG4gICAgY2xvc2VzOiB0cnVlLFxuICB9O1xufVxuXG5mdW5jdGlvbiBjbGFtcCh2OiBudW1iZXIsIG1pbjogbnVtYmVyLCBtYXg6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBNYXRoLm1heChtaW4sIE1hdGgubWluKG1heCwgdikpO1xufVxuIiwgIi8qKlxuICogQGZpbGVvdmVydmlldyBFbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIHBsdW1iaW5nIGZvciBQaWxsb3dmb3J0IFdlYiBnYW1lcy5cbiAqXG4gKiBIYW5kbGVzIGZpcnN0LWdlc3R1cmUgQXVkaW9Db250ZXh0IHVubG9jaywgaWZyYW1lLXNhZmUgYGZldGNoKHN0cmluZylgIGF1ZGlvXG4gKiBsb2FkaW5nLCBsb29waW5nIEJHTSB3aXRoIGNyb3NzZmFkZS9zdG9wLCByYXRlLWxpbWl0ZWQgb25lLXNob3QgU0ZYLCB2b2x1bWVcbiAqIGJ1c2VzLCBhbmQgb3B0aW9uYWwgbXV0ZSBwZXJzaXN0ZW5jZS4gQ29udGFpbnMgbm8gcHJlc2V0IHNvdW5kczsgZXhwb3Nlc1xuICogYGNvbnRleHRgIGFuZCBgc2Z4R2FpbmAvYGJnbUdhaW5gIHNvIGdhbWVzIHdpdGggY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMgY2FuXG4gKiBjb25uZWN0IGludG8gdGhlIHNhbWUgdW5sb2NrZWQsIG11dGUtYXdhcmUgYnVzLlxuICovXG5cbmltcG9ydCB7bG9hZFN0YXRlLCBzYXZlU3RhdGV9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvcGxhdGZvcm0nO1xuXG4vKiogT3B0aW9ucyBmb3IgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9PcHRpb25zIHtcbiAgLyoqIEluaXRpYWwgQkdNIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjUuICovXG4gIGJnbVZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgU0ZYIGJ1cyBnYWluIGluIFswLCAxXS4gRGVmYXVsdCAwLjguICovXG4gIHNmeFZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEluaXRpYWwgbXV0ZSBzdGF0ZSAob3ZlcnJpZGRlbiBpZiBgbXV0ZVN0b3JhZ2VLZXlgIGhhcyBhIHNhdmVkIHZhbHVlKS4gKi9cbiAgbXV0ZWQ/OiBib29sZWFuO1xuICAvKiogV2hlbiBzZXQsIGxvYWRzIGFuZCBwZXJzaXN0cyB0aGUgbXV0ZSBib29sZWFuIHVuZGVyIHRoaXMgc3RvcmFnZSBrZXkuICovXG4gIG11dGVTdG9yYWdlS2V5Pzogc3RyaW5nO1xuICAvKiogRGVmYXVsdCBtaW5pbXVtIG1zIGJldHdlZW4gaWRlbnRpY2FsIFNGWCBwbGF5cy4gRGVmYXVsdCA0MC4gKi9cbiAgZGVmYXVsdFNmeE1pbkdhcE1zPzogbnVtYmVyO1xuICAvKiogVGVzdCBob29rIGZvciBzdXBwbHlpbmcgYSBmYWtlIEF1ZGlvQ29udGV4dC4gKi9cbiAgY3JlYXRlQ29udGV4dD86ICgpID0+IEF1ZGlvQ29udGV4dDtcbiAgLyoqIFRlc3QgaG9vayBmb3IgdGhlIG1vbm90b25pYyBjbG9jayAobXMpLiBEZWZhdWx0cyB0byBgcGVyZm9ybWFuY2Uubm93YC4gKi9cbiAgbm93PzogKCkgPT4gbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheUJnbSgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBCZ21QbGF5T3B0aW9ucyB7XG4gIGxvb3A/OiBib29sZWFuO1xuICAvKiogUGVyLXRyYWNrIGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogT3B0aW9uYWwgZmFkZS1pbi9vdXQgZHVyYXRpb24gaW4gbXMuIERlZmF1bHQgMC4gKi9cbiAgZmFkZU1zPzogbnVtYmVyO1xufVxuXG4vKiogT3B0aW9ucyBmb3IgcGxheVNmeCgpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBTZnhQbGF5T3B0aW9ucyB7XG4gIC8qKiBQZXItcGxheSBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIEJhc2UgcGxheWJhY2sgcmF0ZS4gRGVmYXVsdCAxLiAqL1xuICByYXRlPzogbnVtYmVyO1xuICAvKiogUmFuZG9tIFx1MDBCMSBwbGF5YmFjayByYXRlIHNwcmVhZCAoZS5nLiAwLjA4IFx1MjE5MiBbcmF0ZS0wLjA4LCByYXRlKzAuMDhdKS4gKi9cbiAgaml0dGVyPzogbnVtYmVyO1xuICAvKiogTWluaW11bSBtcyBiZXR3ZWVuIHBsYXlzIG9mIHRoZSBzYW1lIGtleS4gRGVmYXVsdHMgdG8gYGRlZmF1bHRTZnhNaW5HYXBNc2AuICovXG4gIG1pbkdhcE1zPzogbnVtYmVyO1xufVxuXG4vKiogSGFuZGxlIHJldHVybmVkIGJ5IGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvTWFuYWdlciB7XG4gIC8qKiBVbmxvY2tlZCBBdWRpb0NvbnRleHQgKG51bGwgYmVmb3JlIGZpcnN0IHVubG9jayBvciB3aGVuIHVuc3VwcG9ydGVkKS4gKi9cbiAgcmVhZG9ubHkgY29udGV4dDogQXVkaW9Db250ZXh0IHwgbnVsbDtcbiAgLyoqIEJHTSBnYWluIGJ1cyBmb3IgY3VzdG9tIHJvdXRpbmcuICovXG4gIHJlYWRvbmx5IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIFNGWCBnYWluIGJ1cyBmb3IgY3VzdG9tIFdlYiBBdWRpbyBzeW50aHMuICovXG4gIHJlYWRvbmx5IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbDtcbiAgLyoqIExhemlseSBjcmVhdGVzIGFuZCByZXN1bWVzIHRoZSBBdWRpb0NvbnRleHQ7IHNhZmUgdG8gY2FsbCByZXBlYXRlZGx5LiAqL1xuICB1bmxvY2soKTogUHJvbWlzZTx2b2lkPjtcbiAgLyoqIFByZWxvYWRzIG5hbWVkIGF1ZGlvIFVSTHMgaW4gcGFyYWxsZWw7IG5ldmVyIHJlamVjdHMgb24gbWlzc2luZyBmaWxlcy4gKi9cbiAgbG9hZChcbiAgICB0cmFja3M6IFJlY29yZDxzdHJpbmcsIHN0cmluZyB8IFVSTD4sXG4gICk6IFByb21pc2U8e2xvYWRlZDogc3RyaW5nW107IGZhaWxlZDogc3RyaW5nW119PjtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgbG9vcGluZyBCR00uICovXG4gIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IEJnbVBsYXlPcHRpb25zKTogdm9pZDtcbiAgLyoqIFN0b3BzIGFjdGl2ZSBCR00gKHdpdGggb3B0aW9uYWwgZmFkZS1vdXQgaW4gbXMpLiAqL1xuICBzdG9wQmdtKGZhZGVNcz86IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGEgb25lLXNob3QgU0ZYLiAqL1xuICBwbGF5U2Z4KGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBTZnhQbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIHNldE11dGVkKG11dGVkOiBib29sZWFuKTogdm9pZDtcbiAgdG9nZ2xlTXV0ZSgpOiBib29sZWFuO1xuICBpc011dGVkKCk6IGJvb2xlYW47XG4gIHNldEJnbVZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIHNldFNmeFZvbHVtZSh2b2x1bWU6IG51bWJlcik6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhdWRpbywgcmVtb3ZlcyBnZXN0dXJlIGxpc3RlbmVycywgYW5kIGNsb3NlcyB0aGUgQXVkaW9Db250ZXh0LiAqL1xuICBkaXNwb3NlKCk6IHZvaWQ7XG59XG5cbmZ1bmN0aW9uIGNsYW1wMDEodjogbnVtYmVyKTogbnVtYmVyIHtcbiAgcmV0dXJuIE51bWJlci5pc0Zpbml0ZSh2KSA/IE1hdGgubWluKDEsIE1hdGgubWF4KDAsIHYpKSA6IDA7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIHJlYWRTYXZlZE11dGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPGJvb2xlYW4gfCBudWxsPiB7XG4gIGNvbnN0IHZhbCA9IGF3YWl0IGxvYWRTdGF0ZTxib29sZWFuIHwgbnVsbD4oa2V5LCBudWxsKTtcbiAgcmV0dXJuIHR5cGVvZiB2YWwgPT09ICdib29sZWFuJyA/IHZhbCA6IG51bGw7XG59XG5cbmZ1bmN0aW9uIHdyaXRlU2F2ZWRNdXRlKGtleTogc3RyaW5nLCBtdXRlZDogYm9vbGVhbik6IHZvaWQge1xuICB2b2lkIHNhdmVTdGF0ZShrZXksIG11dGVkKTtcbn1cblxuLyoqIENyZWF0ZXMgYW4gZW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBtYW5hZ2VyIHdpdGggYXV0b21hdGljIGdlc3R1cmUgdW5sb2NrLiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNyZWF0ZUF1ZGlvKG9wdGlvbnM6IEF1ZGlvT3B0aW9ucyA9IHt9KTogQXVkaW9NYW5hZ2VyIHtcbiAgbGV0IGJnbVZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5iZ21Wb2x1bWUgPz8gMC41KTtcbiAgbGV0IHNmeFZvbHVtZSA9IGNsYW1wMDEob3B0aW9ucy5zZnhWb2x1bWUgPz8gMC44KTtcbiAgbGV0IG11dGVkID0gQm9vbGVhbihvcHRpb25zLm11dGVkID8/IGZhbHNlKTtcbiAgY29uc3QgbXV0ZVN0b3JhZ2VLZXkgPSBvcHRpb25zLm11dGVTdG9yYWdlS2V5O1xuICBjb25zdCBkZWZhdWx0U2Z4TWluR2FwTXMgPSBNYXRoLm1heCgwLCBvcHRpb25zLmRlZmF1bHRTZnhNaW5HYXBNcyA/PyA0MCk7XG4gIGNvbnN0IG5vdyA9IG9wdGlvbnMubm93ID8/ICgoKSA9PiBwZXJmb3JtYW5jZS5ub3coKSk7XG5cbiAgbGV0IGN0eDogQXVkaW9Db250ZXh0IHwgbnVsbCA9IG51bGw7XG4gIGxldCBtYXN0ZXJHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IHNmeEdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBkaXNwb3NlZCA9IGZhbHNlO1xuICBsZXQgbXV0ZUV4cGxpY2l0bHlTZXQgPSBmYWxzZTtcblxuICBjb25zdCByYXdCeXRlcyA9IG5ldyBNYXA8c3RyaW5nLCBBcnJheUJ1ZmZlcj4oKTtcbiAgY29uc3QgZGVjb2RlZCA9IG5ldyBNYXA8c3RyaW5nLCBBdWRpb0J1ZmZlcj4oKTtcbiAgY29uc3QgcGVuZGluZ0xvYWRzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8dm9pZD4+KCk7XG4gIGNvbnN0IHJlZ2lzdGVyZWRLZXlzID0gbmV3IFNldDxzdHJpbmc+KCk7XG4gIGNvbnN0IHBlbmRpbmdEZWNvZGVzID0gbmV3IE1hcDxzdHJpbmcsIFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPj4oKTtcbiAgY29uc3QgbGFzdFNmeEF0ID0gbmV3IE1hcDxzdHJpbmcsIG51bWJlcj4oKTtcblxuICBsZXQgY3VycmVudEJnbToge1xuICAgIGtleTogc3RyaW5nO1xuICAgIHNvdXJjZTogQXVkaW9CdWZmZXJTb3VyY2VOb2RlO1xuICAgIGdhaW46IEdhaW5Ob2RlO1xuICB9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBwZW5kaW5nQmdtOiB7a2V5OiBzdHJpbmc7IG9wdHM6IEJnbVBsYXlPcHRpb25zfSB8IG51bGwgPSBudWxsO1xuICBsZXQgbG9hZGluZ0JnbUtleTogc3RyaW5nIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HZW5lcmF0aW9uID0gMDtcblxuICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHtcbiAgICB2b2lkIHJlYWRTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXkpLnRoZW4oKHNhdmVkKSA9PiB7XG4gICAgICBpZiAoIWRpc3Bvc2VkICYmICFtdXRlRXhwbGljaXRseVNldCAmJiBzYXZlZCAhPT0gbnVsbCkge1xuICAgICAgICBtdXRlZCA9IHNhdmVkO1xuICAgICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN5bmNHYWlucygpOiB2b2lkIHtcbiAgICBpZiAobWFzdGVyR2FpbikgbWFzdGVyR2Fpbi5nYWluLnZhbHVlID0gbXV0ZWQgPyAwIDogMTtcbiAgICBpZiAoYmdtR2FpbikgYmdtR2Fpbi5nYWluLnZhbHVlID0gYmdtVm9sdW1lO1xuICAgIGlmIChzZnhHYWluKSBzZnhHYWluLmdhaW4udmFsdWUgPSBzZnhWb2x1bWU7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVDb250ZXh0KCk6IEF1ZGlvQ29udGV4dCB8IG51bGwge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgaWYgKGN0eCkgcmV0dXJuIGN0eDtcbiAgICBjb25zdCBjdG9yID1cbiAgICAgIG9wdGlvbnMuY3JlYXRlQ29udGV4dCA/P1xuICAgICAgKCgpID0+IHtcbiAgICAgICAgY29uc3QgQXVkaW9DdHggPVxuICAgICAgICAgIGdsb2JhbFRoaXMuQXVkaW9Db250ZXh0ID8/XG4gICAgICAgICAgKGdsb2JhbFRoaXMgYXMge3dlYmtpdEF1ZGlvQ29udGV4dD86IHR5cGVvZiBBdWRpb0NvbnRleHR9KVxuICAgICAgICAgICAgLndlYmtpdEF1ZGlvQ29udGV4dDtcbiAgICAgICAgaWYgKCFBdWRpb0N0eCkgdGhyb3cgbmV3IEVycm9yKCdBdWRpb0NvbnRleHQgdW5hdmFpbGFibGUnKTtcbiAgICAgICAgcmV0dXJuIG5ldyBBdWRpb0N0eCgpO1xuICAgICAgfSk7XG4gICAgdHJ5IHtcbiAgICAgIGN0eCA9IGN0b3IoKTtcbiAgICAgIG1hc3RlckdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBzZnhHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIHNmeEdhaW4uY29ubmVjdChtYXN0ZXJHYWluKTtcbiAgICAgIG1hc3RlckdhaW4uY29ubmVjdChjdHguZGVzdGluYXRpb24pO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0gY2F0Y2gge1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIGZldGNoQnl0ZXModXJsOiBzdHJpbmcgfCBVUkwpOiBQcm9taXNlPEFycmF5QnVmZmVyIHwgbnVsbD4ge1xuICAgIHRyeSB7XG4gICAgICAvLyBQbGFpbiBzdHJpbmcgZmV0Y2goKSB3b3JrcyBpbnNpZGUgdGhlIGJsb2I6IHByZXZpZXcgaWZyYW1lIGJyaWRnZS5cbiAgICAgIGNvbnN0IHJlcyA9IGF3YWl0IGZldGNoKFN0cmluZyh1cmwpKTtcbiAgICAgIGlmICghcmVzLm9rKSByZXR1cm4gbnVsbDtcbiAgICAgIHJldHVybiBhd2FpdCByZXMuYXJyYXlCdWZmZXIoKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHJlc29sdmVCdWZmZXIoa2V5T3JVcmw6IHN0cmluZyk6IFByb21pc2U8QXVkaW9CdWZmZXIgfCBudWxsPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBjb25zdCBjYWNoZWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgaWYgKGNhY2hlZCkgcmV0dXJuIGNhY2hlZDtcbiAgICBjb25zdCBpbmZsaWdodCA9IHBlbmRpbmdEZWNvZGVzLmdldChrZXlPclVybCk7XG4gICAgaWYgKGluZmxpZ2h0KSByZXR1cm4gaW5mbGlnaHQ7XG5cbiAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGNvbnN0IHBlbmRpbmdMb2FkID0gcGVuZGluZ0xvYWRzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmIChwZW5kaW5nTG9hZCkge1xuICAgICAgICAgIGF3YWl0IHBlbmRpbmdMb2FkO1xuICAgICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgYWZ0ZXJMb2FkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmIChhZnRlckxvYWQpIHJldHVybiBhZnRlckxvYWQ7XG4gICAgICAgIH1cbiAgICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICAgIGlmICghYXVkaW9DdHgpIHJldHVybiBudWxsO1xuICAgICAgICBsZXQgYnl0ZXMgPSByYXdCeXRlcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAoIWJ5dGVzKSB7XG4gICAgICAgICAgaWYgKHJlZ2lzdGVyZWRLZXlzLmhhcyhrZXlPclVybCkpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGZldGNoZWQgPSBhd2FpdCBmZXRjaEJ5dGVzKGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoIWZldGNoZWQgfHwgZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGJ5dGVzID0gZmV0Y2hlZDtcbiAgICAgICAgfVxuICAgICAgICAvLyBTbGljZSBzbyBkZWNvZGVBdWRpb0RhdGEgZGV0YWNoaW5nIHRoZSBidWZmZXIgZG9lcyBub3QgY29ycnVwdCBjYWNoZS5cbiAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgYXVkaW9DdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgZGVjb2RlZC5zZXQoa2V5T3JVcmwsIGJ1Zik7XG4gICAgICAgIHJldHVybiBidWY7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmF3Qnl0ZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgICAgcmV0dXJuIG51bGw7XG4gICAgICB9IGZpbmFsbHkge1xuICAgICAgICBwZW5kaW5nRGVjb2Rlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgfVxuICAgIH0pKCk7XG4gICAgcGVuZGluZ0RlY29kZXMuc2V0KGtleU9yVXJsLCB0YXNrKTtcbiAgICByZXR1cm4gdGFzaztcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0b3BCZ20oZmFkZU1zID0gMCk6IHZvaWQge1xuICAgIGJnbUdlbmVyYXRpb24rKztcbiAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICBpZiAoIWN1cnJlbnRCZ20pIHJldHVybjtcbiAgICBjb25zdCBhY3RpdmUgPSBjdXJyZW50QmdtO1xuICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgIHRyeSB7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBjdHggJiYgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmNhbmNlbFNjaGVkdWxlZFZhbHVlcz8uKHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oYWN0aXZlLmdhaW4uZ2Fpbi52YWx1ZSwgdCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUoMCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AodCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKCk7XG4gICAgICB9XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBTb3VyY2UgbWF5IGFscmVhZHkgaGF2ZSBlbmRlZC5cbiAgICB9XG4gIH1cblxuICBmdW5jdGlvbiBzdGFydEJnbU5vdyhrZXk6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMsIGdlbjogbnVtYmVyKTogdm9pZCB7XG4gICAgbG9hZGluZ0JnbUtleSA9IGtleTtcbiAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5KS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgIGlmIChnZW4gPT09IGJnbUdlbmVyYXRpb24gJiYgbG9hZGluZ0JnbUtleSA9PT0ga2V5KSB7XG4gICAgICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgICAgfVxuICAgICAgaWYgKGRpc3Bvc2VkIHx8IGdlbiAhPT0gYmdtR2VuZXJhdGlvbiB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIWJnbUdhaW4pIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKGN0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgICAgcGVuZGluZ0JnbSA9IHtrZXksIG9wdHN9O1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGNvbnN0IHRhcmdldFZvbCA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgc291cmNlLmxvb3AgPSBvcHRzLmxvb3AgPz8gdHJ1ZTtcbiAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgZ2Fpbi5jb25uZWN0KGJnbUdhaW4pO1xuICAgICAgY29uc3QgZmFkZU1zID0gTWF0aC5tYXgoMCwgb3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgICBpZiAoZmFkZU1zID4gMCAmJiBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgZ2Fpbi5nYWluLnNldFZhbHVlQXRUaW1lPy4oMCwgdCk7XG4gICAgICAgIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSh0YXJnZXRWb2wsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IHRhcmdldFZvbDtcbiAgICAgIH1cbiAgICAgIHNvdXJjZS5vbmVuZGVkID0gKCkgPT4ge1xuICAgICAgICBpZiAoY3VycmVudEJnbT8uc291cmNlID09PSBzb3VyY2UpIHtcbiAgICAgICAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICAgICAgfVxuICAgICAgfTtcbiAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgY3VycmVudEJnbSA9IHtrZXksIHNvdXJjZSwgZ2Fpbn07XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zID0ge30pOiB2b2lkIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBpZiAoY3VycmVudEJnbT8ua2V5ID09PSBrZXlPclVybCB8fCBsb2FkaW5nQmdtS2V5ID09PSBrZXlPclVybCkgcmV0dXJuO1xuICAgIHN0b3BCZ20ob3B0cy5mYWRlTXMgPz8gMCk7XG4gICAgY29uc3QgZ2VuID0gKytiZ21HZW5lcmF0aW9uO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICBwZW5kaW5nQmdtID0ge2tleToga2V5T3JVcmwsIG9wdHN9O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBzdGFydEJnbU5vdyhrZXlPclVybCwgb3B0cywgZ2VuKTtcbiAgfVxuXG4gIGFzeW5jIGZ1bmN0aW9uIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm47XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgdHJ5IHtcbiAgICAgICAgYXdhaXQgYXVkaW9DdHgucmVzdW1lKCk7XG4gICAgICB9IGNhdGNoIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdydW5uaW5nJykge1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGlmIChwZW5kaW5nQmdtICYmICFkaXNwb3NlZCkge1xuICAgICAgICBjb25zdCB7a2V5LCBvcHRzfSA9IHBlbmRpbmdCZ207XG4gICAgICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgICAgICBzdGFydEJnbU5vdyhrZXksIG9wdHMsIGJnbUdlbmVyYXRpb24pO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBpZiAod2luPy5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgY29uc3Qgb25HZXN0dXJlID0gKCkgPT4ge1xuICAgICAgdm9pZCB1bmxvY2soKTtcbiAgICB9O1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ2tleWRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICB9XG5cbiAgcmV0dXJuIHtcbiAgICBnZXQgY29udGV4dCgpIHtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSxcbiAgICBnZXQgYmdtR2FpbigpIHtcbiAgICAgIHJldHVybiBiZ21HYWluO1xuICAgIH0sXG4gICAgZ2V0IHNmeEdhaW4oKSB7XG4gICAgICByZXR1cm4gc2Z4R2FpbjtcbiAgICB9LFxuICAgIHVubG9jayxcbiAgICBhc3luYyBsb2FkKHRyYWNrcykge1xuICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4ge2xvYWRlZDogW10sIGZhaWxlZDogT2JqZWN0LmtleXModHJhY2tzKX07XG4gICAgICBjb25zdCBsb2FkZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBjb25zdCBmYWlsZWQ6IHN0cmluZ1tdID0gW107XG4gICAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgICAgT2JqZWN0LmVudHJpZXModHJhY2tzKS5tYXAoKFtrZXksIHVybF0pID0+IHtcbiAgICAgICAgICByZWdpc3RlcmVkS2V5cy5hZGQoa2V5KTtcbiAgICAgICAgICBjb25zdCB0YXNrID0gKGFzeW5jICgpID0+IHtcbiAgICAgICAgICAgIGNvbnN0IGJ5dGVzID0gYXdhaXQgZmV0Y2hCeXRlcyh1cmwpO1xuICAgICAgICAgICAgaWYgKCFieXRlcyB8fCBkaXNwb3NlZCkge1xuICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICBpZiAoY3R4KSB7XG4gICAgICAgICAgICAgIHRyeSB7XG4gICAgICAgICAgICAgICAgY29uc3QgYnVmID0gYXdhaXQgY3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgICAgICAgICAgaWYgKGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICAgIH1cbiAgICAgICAgICAgICAgICBkZWNvZGVkLnNldChrZXksIGJ1Zik7XG4gICAgICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH0gY2F0Y2gge1xuICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgICByYXdCeXRlcy5zZXQoa2V5LCBieXRlcyk7XG4gICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgIH0pKCk7XG4gICAgICAgICAgY29uc3QgdHJhY2tlZCA9IHRhc2suZmluYWxseSgoKSA9PiB7XG4gICAgICAgICAgICBpZiAocGVuZGluZ0xvYWRzLmdldChrZXkpID09PSB0cmFja2VkKSB7XG4gICAgICAgICAgICAgIHBlbmRpbmdMb2Fkcy5kZWxldGUoa2V5KTtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9KTtcbiAgICAgICAgICBwZW5kaW5nTG9hZHMuc2V0KGtleSwgdHJhY2tlZCk7XG4gICAgICAgICAgcmV0dXJuIHRyYWNrZWQ7XG4gICAgICAgIH0pLFxuICAgICAgKTtcbiAgICAgIHJldHVybiB7bG9hZGVkLCBmYWlsZWR9O1xuICAgIH0sXG4gICAgcGxheUJnbSxcbiAgICBzdG9wQmdtLFxuICAgIHBsYXlTZngoa2V5T3JVcmwsIG9wdHMgPSB7fSkge1xuICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkKSByZXR1cm47XG4gICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgIGlmICghYXVkaW9DdHggfHwgYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnIHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICBjb25zdCBtaW5HYXAgPSBvcHRzLm1pbkdhcE1zID8/IGRlZmF1bHRTZnhNaW5HYXBNcztcbiAgICAgIGNvbnN0IHQgPSBub3coKTtcbiAgICAgIGNvbnN0IHByZXYgPSBsYXN0U2Z4QXQuZ2V0KGtleU9yVXJsKTtcbiAgICAgIGlmIChtaW5HYXAgPiAwICYmIHByZXYgIT09IHVuZGVmaW5lZCAmJiB0IC0gcHJldiA8IG1pbkdhcCkgcmV0dXJuO1xuICAgICAgbGFzdFNmeEF0LnNldChrZXlPclVybCwgdCk7XG5cbiAgICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXlPclVybCkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCB8fCAhYnVmZmVyIHx8ICFjdHggfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgICBjb25zdCBnYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgICAgY29uc3QgYmFzZVJhdGUgPSBvcHRzLnJhdGUgPz8gMTtcbiAgICAgICAgY29uc3Qgaml0dGVyID0gb3B0cy5qaXR0ZXIgPz8gMDtcbiAgICAgICAgaWYgKHNvdXJjZS5wbGF5YmFja1JhdGUpIHtcbiAgICAgICAgICBzb3VyY2UucGxheWJhY2tSYXRlLnZhbHVlID1cbiAgICAgICAgICAgIGppdHRlciA+IDBcbiAgICAgICAgICAgICAgPyBNYXRoLm1heCgwLjI1LCBiYXNlUmF0ZSArIChNYXRoLnJhbmRvbSgpICogMiAtIDEpICogaml0dGVyKVxuICAgICAgICAgICAgICA6IGJhc2VSYXRlO1xuICAgICAgICB9XG4gICAgICAgIGdhaW4uZ2Fpbi52YWx1ZSA9IGNsYW1wMDEob3B0cy52b2x1bWUgPz8gMSk7XG4gICAgICAgIHNvdXJjZS5jb25uZWN0KGdhaW4pO1xuICAgICAgICBnYWluLmNvbm5lY3Qoc2Z4R2Fpbik7XG4gICAgICAgIHNvdXJjZS5zdGFydCgpO1xuICAgICAgfSk7XG4gICAgfSxcbiAgICBzZXRNdXRlZChuZXh0KSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9IEJvb2xlYW4obmV4dCk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICB9LFxuICAgIHRvZ2dsZU11dGUoKSB7XG4gICAgICBtdXRlRXhwbGljaXRseVNldCA9IHRydWU7XG4gICAgICBtdXRlZCA9ICFtdXRlZDtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgICAgcmV0dXJuIG11dGVkO1xuICAgIH0sXG4gICAgaXNNdXRlZDogKCkgPT4gbXV0ZWQsXG4gICAgc2V0QmdtVm9sdW1lKHZvbHVtZSkge1xuICAgICAgYmdtVm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBzZXRTZnhWb2x1bWUodm9sdW1lKSB7XG4gICAgICBzZnhWb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIGRpc3Bvc2UoKSB7XG4gICAgICBkaXNwb3NlZCA9IHRydWU7XG4gICAgICBzdG9wQmdtKCk7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgY29uc3QgdG9DbG9zZSA9IGN0eDtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICBtYXN0ZXJHYWluID0gbnVsbDtcbiAgICAgIGJnbUdhaW4gPSBudWxsO1xuICAgICAgc2Z4R2FpbiA9IG51bGw7XG4gICAgICB2b2lkIHRvQ2xvc2U/LmNsb3NlPy4oKS5jYXRjaCgoKSA9PiB7fSk7XG4gICAgfSxcbiAgfTtcbn1cbiIsICJpbXBvcnQgeyBjcmVhdGVBdWRpbywgdHlwZSBBdWRpb01hbmFnZXIgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvJztcblxuZXhwb3J0IHR5cGUgU2Z4S2V5ID1cbiAgfCAncGluX2NsaWNrJ1xuICB8ICdtYWduZXRpY19sb2NrJ1xuICB8ICdtZXRhbGxpY19zbmFwJ1xuICB8ICd0cnVja19ydW1ibGUnXG4gIHwgJ3RyZW1vcl9ydW1ibGUnXG4gIHwgJ3VpX2NsaWNrJ1xuICB8ICdjb21ib19jaGltZSdcbiAgfCAnd3JvbmdfYnV6eic7XG5cbmNsYXNzIFdvcmtzaG9wQXVkaW8ge1xuICBwcml2YXRlIG1ncjogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLm1nciA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zMixcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAndHJ1c3NfaGluZ2VfbXV0ZWQnLFxuICAgICAgZGVmYXVsdFNmeE1pbkdhcE1zOiA0NSxcbiAgICB9KTtcbiAgfVxuXG4gIGFzeW5jIGluaXQoKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKHRoaXMubG9hZGVkKSByZXR1cm47XG4gICAgdGhpcy5sb2FkZWQgPSB0cnVlO1xuICAgIGF3YWl0IHRoaXMubWdyLmxvYWQoe1xuICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL3dvcmtzaG9wX2JnbS5tcDMnLFxuICAgICAgcGluX2NsaWNrOiAnYXNzZXRzL2F1ZGlvL3Bpbl9jbGljay53YXYnLFxuICAgICAgbWFnbmV0aWNfbG9jazogJ2Fzc2V0cy9hdWRpby9tYWduZXRpY19sb2NrLndhdicsXG4gICAgICBtZXRhbGxpY19zbmFwOiAnYXNzZXRzL2F1ZGlvL21ldGFsbGljX3NuYXAud2F2JyxcbiAgICAgIHRydWNrX3J1bWJsZTogJ2Fzc2V0cy9hdWRpby90cnVja19ydW1ibGUud2F2JyxcbiAgICAgIHRyZW1vcl9ydW1ibGU6ICdhc3NldHMvYXVkaW8vdHJlbW9yX3J1bWJsZS53YXYnLFxuICAgICAgdWlfY2xpY2s6ICdhc3NldHMvYXVkaW8vdWlfY2xpY2sud2F2JyxcbiAgICAgIGNvbWJvX2NoaW1lOiAnYXNzZXRzL2F1ZGlvL2NvbWJvX2NoaW1lLndhdicsXG4gICAgICB3cm9uZ19idXp6OiAnYXNzZXRzL2F1ZGlvL3dyb25nX2J1enoud2F2JyxcbiAgICB9KTtcbiAgfVxuXG4gIHVubG9ja0FuZFN0YXJ0QmdtKCk6IHZvaWQge1xuICAgIHRoaXMubWdyLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5tZ3IucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzIsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXlTZngoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLm1nci51bmxvY2soKTtcbiAgICB0aGlzLm1nci5wbGF5U2Z4KGtleSwgb3B0cyk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci50b2dnbGVNdXRlKCk7XG4gIH1cblxuICBpc011dGVkKCk6IGJvb2xlYW4ge1xuICAgIHJldHVybiB0aGlzLm1nci5pc011dGVkKCk7XG4gIH1cbn1cblxuZXhwb3J0IGNvbnN0IHdvcmtzaG9wQXVkaW8gPSBuZXcgV29ya3Nob3BBdWRpbygpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7QUFBQTtBQUFBO0FBQUEsYUFBTyxVQUFVLFdBQVc7QUFBQTtBQUFBOzs7QUNBNUI7QUFBQTtBQUFBO0FBRUEsVUFBSSxNQUFNLE9BQU8sVUFBVTtBQUEzQixVQUNJLFNBQVM7QUFTYixlQUFTLFNBQVM7QUFBQSxNQUFDO0FBU25CLFVBQUksT0FBTyxRQUFRO0FBQ2pCLGVBQU8sWUFBWSx1QkFBTyxPQUFPLElBQUk7QUFNckMsWUFBSSxDQUFDLElBQUksT0FBTyxFQUFFLFVBQVcsVUFBUztBQUFBLE1BQ3hDO0FBV0EsZUFBUyxHQUFHLElBQUksU0FBUyxNQUFNO0FBQzdCLGFBQUssS0FBSztBQUNWLGFBQUssVUFBVTtBQUNmLGFBQUssT0FBTyxRQUFRO0FBQUEsTUFDdEI7QUFhQSxlQUFTLFlBQVksU0FBUyxPQUFPLElBQUksU0FBUyxNQUFNO0FBQ3RELFlBQUksT0FBTyxPQUFPLFlBQVk7QUFDNUIsZ0JBQU0sSUFBSSxVQUFVLGlDQUFpQztBQUFBLFFBQ3ZEO0FBRUEsWUFBSSxXQUFXLElBQUksR0FBRyxJQUFJLFdBQVcsU0FBUyxJQUFJLEdBQzlDLE1BQU0sU0FBUyxTQUFTLFFBQVE7QUFFcEMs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QUFLLGNBQWMsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGNBQWMsRUFBRSxVQUFVLEdBQUcsR0FBRyxFQUFFLFNBQVMsQ0FBQyxFQUFFLFdBQVcsS0FBSztBQUV0RyxXQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGVBQWUsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQyxFQUFFLFdBQVcsS0FBSztBQUN0RyxXQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGVBQWUsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQyxFQUFFLFdBQVcsS0FBSztBQUN0RyxXQUFLLFdBQVcsS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLGVBQWUsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsQ0FBQyxFQUFFLFdBQVcsS0FBSztBQUd0RyxXQUFLLE9BQU8sS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFdBQVcsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsRUFBRTtBQUM3RSxXQUFLLE9BQU8sS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFdBQVcsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsRUFBRTtBQUM3RSxXQUFLLE9BQU8sS0FBSyxJQUFJLE1BQU0sR0FBRyxHQUFHLFdBQVcsRUFBRSxVQUFVLEtBQUssR0FBRyxFQUFFLFNBQVMsRUFBRTtBQUc3RSxXQUFLLGFBQWEsS0FBSyxJQUFJLFNBQVMsRUFBRSxTQUFTLEVBQUU7QUFHakQsV0FBSyxjQUFjLEtBQUssSUFBSSxNQUFNLE1BQU0sR0FBRyxZQUFZLEVBQUUsVUFBVSxLQUFLLEdBQUcsRUFBRSxTQUFTLEVBQUUsRUFBRSxXQUFXLEtBQUs7QUFHMUcsV0FBSyxXQUFXLEtBQUssSUFBSSxTQUFTLEVBQUUsU0FBUyxFQUFFO0FBRy9DLGVBQVMsSUFBSSxHQUFHLElBQUksR0FBRyxLQUFLO0FBQzFCLGNBQU0sTUFBTSxLQUFLLElBQ2QsS0FBSyxHQUFHLEdBQUcsSUFBSTtBQUFBLFVBQ2Qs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QUFJLEVBQUUsUUFBUSxPQUFPLEVBQUUsSUFBSSxZQUFZLE1BQU0sSUFBSyxPQUFNLGNBQWMsUUFBUTtBQUFBLGlCQUNyRSxFQUFFLFFBQVEsT0FBTyxFQUFFLElBQUksWUFBWSxNQUFNLElBQUssT0FBTSxjQUFjLFVBQVU7QUFBQSxpQkFDNUUsRUFBRSxRQUFRLE9BQU8sRUFBRSxJQUFJLFlBQVksTUFBTSxJQUFLLE9BQU0sY0FBYyxZQUFZO0FBQUEsTUFDekYsV0FBVyxZQUFZLFVBQVUsZUFBZSxFQUFFLFFBQVEsV0FBVyxFQUFFLFFBQVEsTUFBTTtBQUNuRixjQUFNLGFBQWE7QUFBQSxNQUNyQjtBQUFBLElBQ0YsQ0FBQztBQUdELFdBQU8sT0FBTztBQUFBLE1BQ1osT0FBTyxNQUFNLGlCQUFpQjtBQUFBLE1BQzlCLElBQUksU0FBaUI7QUFDbkIsY0FBTSxlQUFlLE9BQU87QUFBQSxNQUM5QjtBQUFBLE1BQ0EsUUFBUTtBQUNOLGFBQUssTUFBTSxNQUFNLGVBQWU7QUFBQSxNQUNsQztBQUFBLE1BQ0EsU0FBUztBQUNQLGFBQUssTUFBTSxPQUFPLGVBQWU7QUFBQSxNQUNuQztBQUFBLE1BQ0EsWUFBWTtBQUNWLGNBQU0sY0FBYztBQUFBLE1BQ3RCO0FBQUEsTUFDQSxjQUFjO0FBQ1osZUFBTyxNQUFNLFlBQVk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsY0FBYyxTQUF1QjtBQUNuQyxjQUFNLGNBQWMsT0FBTztBQUFBLE1BQzdCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsY0FBTSxhQUFhO0FBQUEsTUFDckI7QUFBQSxJQUNGO0FBQUEsRUFDRjtBQUVBLE9BQUssVUFBVTsiLAogICJuYW1lcyI6IFsiRXZlbnRFbWl0dGVyIiwgImltcG9ydF9waGFzZXIiLCAiRXZlbnRFbWl0dGVyIiwgImEiLCAicmFkQSIsICJjeCIsICJjeSIsICJhbmdBIiwgIlBoYXNlciIsICJQaGFzZXIiXQp9Cg==
