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

  // ../tmp/pf-build-phaser-shim-NiXXhU/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-NiXXhU/phaser-global-shim.cjs"(exports, module) {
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

  // src/scenes/RadarScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/missions.ts
  var GRID_MIN = -6;
  var GRID_MAX = 6;
  var MISSIONS = [
    {
      id: 1,
      codename: "HARBOR ENTRY",
      amber: {
        display: "y = x + 1",
        a: -1,
        b: 1,
        c: 1,
        yIntercept: 1,
        slopeText: "1",
        samplePoint: { x: 2, y: 3 }
      },
      cyan: {
        display: "y = -x + 5",
        a: 1,
        b: 1,
        c: 5,
        yIntercept: 5,
        slopeText: "-1",
        samplePoint: { x: 2, y: 3 }
      },
      solutionType: "unique",
      intersection: { x: 2, y: 3 }
    },
    {
      id: 2,
      codename: "CHANNEL CROSSING",
      amber: {
        display: "y = 2x - 3",
        a: -2,
        b: 1,
        c: -3,
        yIntercept: -3,
        slopeText: "2",
        samplePoint: { x: 2, y: 1 }
      },
      cyan: {
        display: "y = -x + 3",
        a: 1,
        b: 1,
        c: 3,
        yIntercept: 3,
        slopeText: "-1",
        samplePoint: { x: 2, y: 1 }
      },
      solutionType: "unique",
      intersection: { x: 2, y: 1 }
    },
    {
      id: 3,
      codename: "NORTHWEST SQUALL",
      amber: {
        display: "y = x + 4",
        a: -1,
        b: 1,
        c: 4,
        yIntercept: 4,
        slopeText: "1",
        samplePoint: { x: -2, y: 2 }
      },
      cyan: {
        display: "y = -2x - 2",
        a: 2,
        b: 1,
        c: -2,
        yIntercept: -2,
        slopeText: "-2",
        samplePoint: { x: -2, y: 2 }
      },
      solutionType: "unique",
      intersection: { x: -2, y: 2 }
    },
    {
      id: 4,
      codename: "SOUTHERN DRIFT",
      amber: {
        display: "y = -2",
        a: 0,
        b: 1,
        c: -2,
        yIntercept: -2,
        slopeText: "0 (horizontal)",
        samplePoint: { x: -3, y: -2 }
      },
      cyan: {
        display: "y = x + 1",
        a: -1,
        b: 1,
        c: 1,
        yIntercept: 1,
        slopeText: "1",
        samplePoint: { x: -3, y: -2 }
      },
      solutionType: "unique",
      intersection: { x: -3, y: -2 }
    },
    {
      id: 5,
      codename: "TWIN CONVOY",
      amber: {
        display: "y = 2x + 1",
        a: -2,
        b: 1,
        c: 1,
        yIntercept: 1,
        slopeText: "2",
        samplePoint: { x: 1, y: 3 }
      },
      cyan: {
        display: "y = 2x - 3",
        a: -2,
        b: 1,
        c: -3,
        yIntercept: -3,
        slopeText: "2",
        samplePoint: { x: 2, y: 1 }
      },
      solutionType: "no_solution",
      intersection: null
    },
    {
      id: 6,
      codename: "SHOAL VECTOR",
      amber: {
        display: "y = (1/2)x - 1",
        a: -1,
        b: 2,
        c: -2,
        yIntercept: -1,
        slopeText: "1/2",
        samplePoint: { x: 4, y: 1 }
      },
      cyan: {
        display: "y = -x + 5",
        a: 1,
        b: 1,
        c: 5,
        yIntercept: 5,
        slopeText: "-1",
        samplePoint: { x: 4, y: 1 }
      },
      solutionType: "unique",
      intersection: { x: 4, y: 1 }
    },
    {
      id: 7,
      codename: "REEF APPROACH",
      amber: {
        display: "y = (-2/3)x + 2",
        a: 2,
        b: 3,
        c: 6,
        yIntercept: 2,
        slopeText: "-2/3",
        samplePoint: { x: 3, y: 0 }
      },
      cyan: {
        display: "y = x - 3",
        a: -1,
        b: 1,
        c: -3,
        yIntercept: -3,
        slopeText: "1",
        samplePoint: { x: 3, y: 0 }
      },
      solutionType: "unique",
      intersection: { x: 3, y: 0 }
    },
    {
      id: 8,
      codename: "SHARED CORRIDOR",
      amber: {
        display: "y = -x + 2",
        a: 1,
        b: 1,
        c: 2,
        yIntercept: 2,
        slopeText: "-1",
        samplePoint: { x: 2, y: 0 }
      },
      cyan: {
        display: "x + y = 2",
        a: 1,
        b: 1,
        c: 2,
        yIntercept: 2,
        slopeText: "-1",
        samplePoint: { x: -2, y: 4 }
      },
      solutionType: "infinite",
      intersection: null
    },
    {
      id: 9,
      codename: "STORM FRONT",
      amber: {
        display: "2x + y = 4",
        a: 2,
        b: 1,
        c: 4,
        yIntercept: 4,
        slopeText: "-2",
        samplePoint: { x: 2, y: 0 }
      },
      cyan: {
        display: "y = (1/2)x - 1",
        a: -1,
        b: 2,
        c: -2,
        yIntercept: -1,
        slopeText: "1/2",
        samplePoint: { x: 2, y: 0 }
      },
      solutionType: "unique",
      intersection: { x: 2, y: 0 }
    },
    {
      id: 10,
      codename: "DEEP SEA RENDEZVOUS",
      amber: {
        display: "y = (3/2)x - 2",
        a: -3,
        b: 2,
        c: -4,
        yIntercept: -2,
        slopeText: "3/2",
        samplePoint: { x: 2, y: 1 }
      },
      cyan: {
        display: "x + 2y = 4",
        a: 1,
        b: 2,
        c: 4,
        yIntercept: 2,
        slopeText: "-1/2",
        samplePoint: { x: 2, y: 1 }
      },
      solutionType: "unique",
      intersection: { x: 2, y: 1 }
    }
  ];
  function pointsEqual(p1, p2) {
    return p1.x === p2.x && p1.y === p2.y;
  }
  function isPointOnEquation(pt, eq) {
    return Math.abs(eq.a * pt.x + eq.b * pt.y - eq.c) < 1e-6;
  }
  function doesPlottedLineMatchEquation(pts, eq) {
    if (pts.length < 2) return false;
    if (pointsEqual(pts[0], pts[1])) return false;
    return isPointOnEquation(pts[0], eq) && isPointOnEquation(pts[1], eq);
  }
  function clipLineToGrid(p1, p2, minVal = GRID_MIN, maxVal = GRID_MAX) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    if (Math.abs(dx) < 1e-9 && Math.abs(dy) < 1e-9) return null;
    const intersections = [];
    const pushUnique = (x, y) => {
      if (x < minVal - 1e-5 || x > maxVal + 1e-5 || y < minVal - 1e-5 || y > maxVal + 1e-5) {
        return;
      }
      const cx = Math.max(minVal, Math.min(maxVal, x));
      const cy = Math.max(minVal, Math.min(maxVal, y));
      for (const existing of intersections) {
        if (Math.hypot(existing.x - cx, existing.y - cy) < 1e-4) return;
      }
      intersections.push({ x: cx, y: cy });
    };
    if (Math.abs(dx) > 1e-9) {
      const tLeft = (minVal - p1.x) / dx;
      pushUnique(minVal, p1.y + tLeft * dy);
      const tRight = (maxVal - p1.x) / dx;
      pushUnique(maxVal, p1.y + tRight * dy);
    }
    if (Math.abs(dy) > 1e-9) {
      const tBottom = (minVal - p1.y) / dy;
      pushUnique(p1.x + tBottom * dx, minVal);
      const tTop = (maxVal - p1.y) / dy;
      pushUnique(p1.x + tTop * dx, maxVal);
    }
    if (intersections.length < 2) return null;
    intersections.sort((a, b) => Math.abs(a.x - b.x) > 1e-4 ? a.x - b.x : a.y - b.y);
    return [intersections[0], intersections[intersections.length - 1]];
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

  // src/storage.ts
  var DEFAULT_RECORDS = {
    highScore: 0,
    bestStreak: 0
  };
  async function loadRecords() {
    const raw = await loadState("radar_rescue_records", DEFAULT_RECORDS);
    return {
      highScore: Number.isFinite(raw?.highScore) ? Math.max(0, raw.highScore) : 0,
      bestStreak: Number.isFinite(raw?.bestStreak) ? Math.max(0, raw.bestStreak) : 0
    };
  }
  async function saveRecords(records) {
    await saveState("radar_rescue_records", {
      highScore: Math.max(0, Math.floor(records.highScore)),
      bestStreak: Math.max(0, Math.floor(records.bestStreak))
    });
  }

  // src/scenes/RadarScene.ts
  var MAX_LIVES = 4;
  var COLOR_EMERALD = 1693326;
  var COLOR_AMBER = 16756267;
  var COLOR_CYAN = 58879;
  var COLOR_DANGER = 16731482;
  var RadarScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    // Game state
    screen = "title";
    missionIndex = 0;
    score = 0;
    highScore = 0;
    lives = MAX_LIVES;
    streak = 0;
    bestStreak = 0;
    rescuesCompleted = 0;
    victory = false;
    mode = "amber";
    amberPoints = [];
    cyanPoints = [];
    hintActive = false;
    feedback = null;
    paused = false;
    // Resolution / animation state
    resolving = false;
    resolveTimer = 0;
    resolveOutcome = "none";
    resolveTargetGrid = null;
    flashAlpha = 0;
    flashColor = COLOR_EMERALD;
    // Radar & entity kinematics
    layout = {
      width: 1280,
      height: 720,
      centerX: 480,
      centerY: 380,
      gridSize: 520,
      cellSize: 40,
      left: 220,
      top: 120,
      right: 740,
      bottom: 640,
      isPortrait: false
    };
    sweepAngle = -Math.PI / 2;
    hoverGrid = null;
    pointerDownPos = null;
    elapsedSec = 0;
    // Ship motion t in [0, 1] along their clipped line
    amberShipT = 0.15;
    cyanShipT = 0.85;
    echoSpawnAccum = 0;
    echoes = [];
    rings = [];
    // Chopper state in grid coordinates (can go slightly outside [-6, 6] for standby pad)
    chopperGrid = { x: -5.4, y: -5.4 };
    chopperStart = { x: -5.4, y: -5.4 };
    chopperTarget = { x: -5.4, y: -5.4 };
    chopperFlightT = 1;
    chopperFlightDuration = 0.85;
    chopperHeading = 0;
    rotorAngle = 0;
    // Phaser display objects
    bgImage;
    gridGfx;
    dynamicGfx;
    rotorGfx;
    flashRect;
    shipAmber;
    shipCyan;
    chopperSprite;
    axisTexts = [];
    coordTooltip;
    resizeHandler;
    constructor() {
      super({ key: "RadarScene" });
    }
    configure(audio, initialHighScore, initialBestStreak) {
      this.audio = audio;
      this.highScore = initialHighScore;
      this.bestStreak = initialBestStreak;
    }
    preload() {
      this.load.image("ocean_radar_bg", "assets/backgrounds/ocean_radar_bg.png");
      this.load.image("chopper", "assets/sprites/chopper.png");
      this.load.image("ship_amber", "assets/sprites/ship_amber.png");
      this.load.image("ship_cyan", "assets/sprites/ship_cyan.png");
    }
    create() {
      this.axisTexts = [];
      this.echoes = [];
      this.rings = [];
      this.resolving = false;
      this.resolveOutcome = "none";
      this.bgImage = this.add.image(0, 0, "ocean_radar_bg").setOrigin(0.5, 0.5).setDepth(0);
      this.bgImage.setTint(10405080);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.dynamicGfx = this.add.graphics().setDepth(4);
      this.shipAmber = this.add.image(0, 0, "ship_amber").setOrigin(0.5, 0.5).setDepth(6);
      this.shipCyan = this.add.image(0, 0, "ship_cyan").setOrigin(0.5, 0.5).setDepth(6);
      this.chopperSprite = this.add.image(0, 0, "chopper").setOrigin(0.5, 0.5).setDepth(8);
      this.rotorGfx = this.add.graphics().setDepth(9);
      this.coordTooltip = this.add.text(0, 0, "(0, 0)", {
        fontFamily: '"Space Mono", monospace',
        fontSize: "13px",
        color: "#19d68e",
        backgroundColor: "rgba(4, 15, 28, 0.90)",
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5, 1).setDepth(12).setVisible(false);
      this.flashRect = this.add.rectangle(0, 0, this.scale.width, this.scale.height, COLOR_EMERALD, 0).setOrigin(0, 0).setDepth(15);
      this.handleResize(this.scale.width, this.scale.height);
      this.resizeHandler = (gameSize) => {
        this.handleResize(gameSize.width, gameSize.height);
      };
      this.scale.on("resize", this.resizeHandler);
      this.input.on("pointermove", (pointer) => {
        if (this.screen !== "playing" || this.resolving) {
          this.hoverGrid = null;
          return;
        }
        this.hoverGrid = this.screenToGrid(pointer.x, pointer.y);
      });
      this.input.on("pointerdown", (pointer) => {
        if (this.screen !== "playing" || this.resolving) return;
        this.pointerDownPos = { x: pointer.x, y: pointer.y };
        const snapped = this.screenToGrid(pointer.x, pointer.y);
        this.hoverGrid = snapped;
      });
      this.input.on("pointerup", (pointer) => {
        if (this.screen !== "playing" || this.resolving) return;
        const down = this.pointerDownPos;
        this.pointerDownPos = null;
        if (down && Math.hypot(pointer.x - down.x, pointer.y - down.y) > 28) {
          return;
        }
        const snapped = this.screenToGrid(pointer.x, pointer.y);
        if (snapped) {
          this.handleGridTap(snapped);
        }
      });
      this.events.once("shutdown", () => {
        if (this.resizeHandler) {
          this.scale.off("resize", this.resizeHandler);
          this.resizeHandler = void 0;
        }
      });
      this.emitState();
      this.renderDynamicFrame();
    }
    getCurrentMission() {
      return MISSIONS[Math.min(this.missionIndex, MISSIONS.length - 1)];
    }
    getStateSnapshot() {
      const m = this.getCurrentMission();
      return {
        screen: this.screen,
        missionIndex: this.missionIndex,
        missionCount: MISSIONS.length,
        missionCodename: m.codename,
        score: this.score,
        highScore: this.highScore,
        lives: this.lives,
        maxLives: MAX_LIVES,
        streak: this.streak,
        bestStreak: this.bestStreak,
        rescuesCompleted: this.rescuesCompleted,
        victory: this.victory,
        mode: this.mode,
        amberPoints: this.amberPoints.map((p) => ({ ...p })),
        cyanPoints: this.cyanPoints.map((p) => ({ ...p })),
        amberEquation: m.amber.display,
        cyanEquation: m.cyan.display,
        hintActive: this.hintActive,
        resolving: this.resolving,
        feedback: this.feedback ? { ...this.feedback } : null,
        player: {
          x: Math.round(this.chopperGrid.x * 100) / 100,
          y: Math.round(this.chopperGrid.y * 100) / 100,
          mode: this.mode
        }
      };
    }
    emitState() {
      this.bus.emit("state", this.getStateSnapshot());
    }
    // ---------- Public Game Actions ----------
    startNewGame() {
      this.audio?.unlockAndStartBgm();
      this.audio?.playPing();
      this.screen = "playing";
      this.missionIndex = 0;
      this.score = 0;
      this.lives = MAX_LIVES;
      this.streak = 0;
      this.rescuesCompleted = 0;
      this.victory = false;
      this.setupMission(0);
      this.emitState();
    }
    setupMission(index) {
      this.missionIndex = index;
      this.mode = "amber";
      this.amberPoints = [];
      this.cyanPoints = [];
      this.hintActive = false;
      this.resolving = false;
      this.resolveOutcome = "none";
      this.resolveTargetGrid = null;
      this.resolveTimer = 0;
      this.feedback = null;
      this.echoes = [];
      this.rings = [];
      this.amberShipT = 0.12;
      this.cyanShipT = 0.88;
      this.resetChopperToPad();
    }
    resetChopperToPad() {
      this.chopperGrid = { x: -5.35, y: -5.35 };
      this.chopperStart = { x: -5.35, y: -5.35 };
      this.chopperTarget = { x: -5.35, y: -5.35 };
      this.chopperFlightT = 1;
      this.chopperHeading = -Math.PI / 4;
    }
    selectMode(nextMode) {
      if (this.screen !== "playing" || this.resolving) return;
      if (nextMode === "dispatch" && (this.amberPoints.length < 2 || this.cyanPoints.length < 2)) {
        this.feedback = {
          text: "Plot both Amber and Cyan tracks first before dispatching.",
          kind: "info"
        };
        this.audio?.playError();
        this.emitState();
        return;
      }
      this.mode = nextMode;
      this.audio?.playClick();
      if (nextMode === "amber" && this.amberPoints.length === 2) {
        this.amberPoints = [];
      } else if (nextMode === "cyan" && this.cyanPoints.length === 2) {
        this.cyanPoints = [];
      }
      this.emitState();
    }
    undoPoint() {
      if (this.screen !== "playing" || this.resolving) return;
      this.audio?.playClick();
      if (this.mode === "dispatch") {
        this.cyanPoints.pop();
        this.mode = "cyan";
      } else if (this.mode === "cyan") {
        if (this.cyanPoints.length > 0) {
          this.cyanPoints.pop();
        } else if (this.amberPoints.length > 0) {
          this.amberPoints.pop();
          this.mode = "amber";
        }
      } else if (this.amberPoints.length > 0) {
        this.amberPoints.pop();
      }
      this.feedback = null;
      this.emitState();
    }
    clearCurrent() {
      if (this.screen !== "playing" || this.resolving) return;
      this.audio?.playClick();
      if (this.mode === "amber") {
        this.amberPoints = [];
      } else if (this.mode === "cyan") {
        this.cyanPoints = [];
      } else {
        this.amberPoints = [];
        this.cyanPoints = [];
        this.mode = "amber";
      }
      this.feedback = null;
      this.emitState();
    }
    toggleHint() {
      if (this.screen !== "playing" || this.resolving) return;
      this.audio?.playClick();
      this.hintActive = !this.hintActive;
      if (this.hintActive) {
        const m = this.getCurrentMission();
        if (this.mode === "amber") {
          this.feedback = {
            text: `HINT (Alpha): Start at y-intercept (0, ${m.amber.yIntercept}), slope = ${m.amber.slopeText}.`,
            kind: "info"
          };
        } else if (this.mode === "cyan") {
          this.feedback = {
            text: `HINT (Bravo): Start at y-intercept (0, ${m.cyan.yIntercept}), slope = ${m.cyan.slopeText}.`,
            kind: "info"
          };
        } else {
          this.feedback = {
            text: "HINT: Tap where the two tracks cross \u2014 or flag Parallel / Same Line.",
            kind: "info"
          };
        }
      }
      this.emitState();
    }
    handleGridTap(pt) {
      if (this.screen !== "playing" || this.resolving) return;
      this.audio?.unlockAndStartBgm();
      if (this.mode === "amber") {
        if (this.amberPoints.length === 1 && pointsEqual(this.amberPoints[0], pt)) {
          this.amberPoints = [];
          this.audio?.playClick();
          this.emitState();
          return;
        }
        if (this.amberPoints.length >= 2) {
          this.amberPoints = [pt];
          this.audio?.playClick();
        } else {
          this.amberPoints.push(pt);
          this.spawnPing(pt, COLOR_AMBER);
          if (this.amberPoints.length === 2) {
            this.audio?.playLock();
            this.feedback = null;
            this.mode = this.cyanPoints.length < 2 ? "cyan" : "dispatch";
          } else {
            this.audio?.playClick();
          }
        }
        this.emitState();
        return;
      }
      if (this.mode === "cyan") {
        if (this.cyanPoints.length === 1 && pointsEqual(this.cyanPoints[0], pt)) {
          this.cyanPoints = [];
          this.audio?.playClick();
          this.emitState();
          return;
        }
        if (this.cyanPoints.length >= 2) {
          this.cyanPoints = [pt];
          this.audio?.playClick();
        } else {
          this.cyanPoints.push(pt);
          this.spawnPing(pt, COLOR_CYAN);
          if (this.cyanPoints.length === 2) {
            this.audio?.playLock();
            this.feedback = null;
            this.mode = this.amberPoints.length < 2 ? "amber" : "dispatch";
          } else {
            this.audio?.playClick();
          }
        }
        this.emitState();
        return;
      }
      this.evaluateDispatch({ kind: "point", pt });
    }
    flagSpecialCase(special) {
      if (this.screen !== "playing" || this.resolving) return;
      this.audio?.unlockAndStartBgm();
      if (this.amberPoints.length < 2 || this.cyanPoints.length < 2) {
        this.audio?.playError();
        this.feedback = {
          text: "Plot both Amber and Cyan lines on the radar before flagging special routes!",
          kind: "info"
        };
        this.emitState();
        return;
      }
      this.evaluateDispatch({ kind: "special", special });
    }
    evaluateDispatch(attempt) {
      const mission = this.getCurrentMission();
      const amberValid = doesPlottedLineMatchEquation(this.amberPoints, mission.amber);
      const cyanValid = doesPlottedLineMatchEquation(this.cyanPoints, mission.cyan);
      if (!amberValid || !cyanValid) {
        const targetPt = attempt.kind === "point" ? attempt.pt : { x: 0, y: 0 };
        let msg = "";
        if (!amberValid && !cyanValid) {
          msg = `Both tracks are off-course! Check Alpha (${mission.amber.display}) and Bravo (${mission.cyan.display}).`;
        } else if (!amberValid) {
          msg = `Alpha (Amber) track is off-course! Check ${mission.amber.display} (y-int: ${mission.amber.yIntercept}).`;
        } else {
          msg = `Bravo (Cyan) track is off-course! Check ${mission.cyan.display} (y-int: ${mission.cyan.yIntercept}).`;
        }
        this.triggerFailure(targetPt, msg, !amberValid ? "amber" : "cyan");
        return;
      }
      if (attempt.kind === "point") {
        if (mission.solutionType === "unique" && mission.intersection && pointsEqual(attempt.pt, mission.intersection)) {
          this.triggerSuccess(
            attempt.pt,
            `INTERCEPT CONFIRMED AT (${attempt.pt.x}, ${attempt.pt.y})! Rescue complete.`
          );
        } else if (mission.solutionType === "no_solution") {
          this.triggerFailure(
            attempt.pt,
            "Chopper over empty ocean! These tracks are parallel \u2014 use NO SOLUTION.",
            "dispatch"
          );
        } else if (mission.solutionType === "infinite") {
          this.triggerFailure(
            attempt.pt,
            "Both ships share the exact same line! Use INFINITELY MANY.",
            "dispatch"
          );
        } else {
          this.triggerFailure(
            attempt.pt,
            `Chopper drifted over empty ocean at (${attempt.pt.x}, ${attempt.pt.y})! Tap where both lines cross.`,
            "dispatch"
          );
        }
        return;
      }
      if (attempt.special === "no_solution") {
        if (mission.solutionType === "no_solution") {
          this.triggerSuccess(
            { x: 0, y: 0 },
            "PARALLEL ROUTES VERIFIED \u2014 No intersection exists. Vessels cleared!"
          );
        } else if (mission.solutionType === "infinite") {
          this.triggerFailure(
            { x: 0, y: 0 },
            "Lines overlap completely, not parallel! Use INFINITELY MANY.",
            "dispatch"
          );
        } else {
          this.triggerFailure(
            { x: 0, y: 0 },
            "These tracks DO intersect! Tap their crossing point on the radar.",
            "dispatch"
          );
        }
      } else {
        if (mission.solutionType === "infinite") {
          this.triggerSuccess(
            { x: 0, y: mission.amber.yIntercept },
            "COINCIDENT ROUTES VERIFIED \u2014 Infinitely many intercept points!"
          );
        } else if (mission.solutionType === "no_solution") {
          this.triggerFailure(
            { x: 0, y: 0 },
            "Lines are parallel and never meet! Use NO SOLUTION.",
            "dispatch"
          );
        } else {
          this.triggerFailure(
            { x: 0, y: 0 },
            "These tracks cross at a single point! Tap their (x, y) intersection.",
            "dispatch"
          );
        }
      }
    }
    triggerSuccess(targetGrid, message) {
      this.resolving = true;
      this.resolveOutcome = "success";
      this.resolveTimer = 1.65;
      this.resolveTargetGrid = targetGrid;
      this.streak += 1;
      this.rescuesCompleted += 1;
      const earned = 100 + Math.min(this.streak - 1, 5) * 25;
      this.score += earned;
      if (this.score > this.highScore) this.highScore = this.score;
      if (this.streak > this.bestStreak) this.bestStreak = this.streak;
      void saveRecords({ highScore: this.highScore, bestStreak: this.bestStreak });
      this.feedback = { text: `${message} (+${earned})`, kind: "success" };
      this.launchChopperTo(targetGrid, 0.72);
      this.audio?.playDispatch();
      this.audio?.playRescue();
      this.flashColor = COLOR_EMERALD;
      this.flashAlpha = 0.28;
      this.spawnPing(targetGrid, COLOR_EMERALD);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(18);
      }
      this.emitState();
    }
    triggerFailure(targetGrid, message, nextModeAfter) {
      this.resolving = true;
      this.resolveOutcome = "fail";
      this.resolveTimer = 1.35;
      this.resolveTargetGrid = targetGrid;
      this.lives = Math.max(0, this.lives - 1);
      this.streak = 0;
      this.feedback = { text: message, kind: "error" };
      const driftTarget = {
        x: Math.max(GRID_MIN + 0.5, Math.min(GRID_MAX - 0.5, targetGrid.x + 0.45)),
        y: Math.max(GRID_MIN + 0.5, Math.min(GRID_MAX - 0.5, targetGrid.y - 0.35))
      };
      this.launchChopperTo(driftTarget, 0.7);
      this.audio?.playError();
      this.flashColor = COLOR_DANGER;
      this.flashAlpha = 0.24;
      this.spawnPing(targetGrid, COLOR_DANGER);
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate([20, 40, 20]);
      }
      this.mode = nextModeAfter;
      if (nextModeAfter === "amber") this.amberPoints = [];
      if (nextModeAfter === "cyan") this.cyanPoints = [];
      this.emitState();
    }
    launchChopperTo(target, duration) {
      this.chopperStart = { ...this.chopperGrid };
      this.chopperTarget = { ...target };
      this.chopperFlightT = 0;
      this.chopperFlightDuration = duration;
      const startPx = this.gridToScreen(this.chopperStart.x, this.chopperStart.y);
      const endPx = this.gridToScreen(this.chopperTarget.x, this.chopperTarget.y);
      if (Math.hypot(endPx.x - startPx.x, endPx.y - startPx.y) > 4) {
        this.chopperHeading = Math.atan2(endPx.y - startPx.y, endPx.x - startPx.x) + Math.PI / 2;
      }
    }
    spawnPing(pt, color) {
      const px = this.gridToScreen(pt.x, pt.y);
      this.rings.push({
        x: px.x,
        y: px.y,
        color,
        radius: 4,
        maxRadius: Math.max(46, this.layout.cellSize * 1.6),
        alpha: 0.95
      });
    }
    // ---------- Pause / Sim Loop ----------
    setPaused(p) {
      this.paused = p;
    }
    stepSim(dt) {
      if (this.paused) return;
      const clampedDt = Math.min(dt, 0.05);
      this.elapsedSec += clampedDt;
      this.sweepAngle = (this.sweepAngle + clampedDt * 0.85) % (Math.PI * 2);
      this.rotorAngle = (this.rotorAngle + clampedDt * 24) % (Math.PI * 2);
      if (this.flashAlpha > 0) {
        this.flashAlpha = Math.max(0, this.flashAlpha - clampedDt * 0.75);
      }
      this.amberShipT = (this.amberShipT + clampedDt * 0.085) % 1;
      this.cyanShipT = (this.cyanShipT + clampedDt * 0.085) % 1;
      if (this.chopperFlightT < 1) {
        this.chopperFlightT = Math.min(1, this.chopperFlightT + clampedDt / this.chopperFlightDuration);
        const ease = 1 - Math.pow(1 - this.chopperFlightT, 3);
        this.chopperGrid.x = this.chopperStart.x + (this.chopperTarget.x - this.chopperStart.x) * ease;
        this.chopperGrid.y = this.chopperStart.y + (this.chopperTarget.y - this.chopperStart.y) * ease;
      }
      this.echoSpawnAccum += clampedDt;
      if (this.echoSpawnAccum >= 0.14) {
        this.echoSpawnAccum = 0;
        if (this.shipAmber.visible) {
          this.echoes.push({
            x: this.shipAmber.x,
            y: this.shipAmber.y,
            color: COLOR_AMBER,
            radius: 4.5,
            alpha: 0.65,
            life: 0,
            maxLife: 1.1
          });
        }
        if (this.shipCyan.visible) {
          this.echoes.push({
            x: this.shipCyan.x,
            y: this.shipCyan.y,
            color: COLOR_CYAN,
            radius: 4.5,
            alpha: 0.65,
            life: 0,
            maxLife: 1.1
          });
        }
        if (this.chopperFlightT < 1 || this.resolveOutcome === "success") {
          this.echoes.push({
            x: this.chopperSprite.x,
            y: this.chopperSprite.y,
            color: this.resolveOutcome === "fail" ? COLOR_DANGER : COLOR_EMERALD,
            radius: 5,
            alpha: 0.72,
            life: 0,
            maxLife: 0.9
          });
        }
        if (this.echoes.length > 48) {
          this.echoes.splice(0, this.echoes.length - 48);
        }
      }
      for (let i = this.echoes.length - 1; i >= 0; i--) {
        const e = this.echoes[i];
        e.life += clampedDt;
        if (e.life >= e.maxLife) {
          this.echoes.splice(i, 1);
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.radius += clampedDt * 95;
        r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);
        if (r.radius >= r.maxRadius) {
          this.rings.splice(i, 1);
        }
      }
      if (this.resolving) {
        this.resolveTimer -= clampedDt;
        if (this.resolveOutcome === "success" && this.resolveTargetGrid && Math.random() < clampedDt * 2.5) {
          this.spawnPing(this.resolveTargetGrid, COLOR_EMERALD);
        }
        if (this.resolveTimer <= 0) {
          if (this.resolveOutcome === "success") {
            if (this.missionIndex + 1 >= MISSIONS.length) {
              this.screen = "gameover";
              this.victory = true;
              this.resolving = false;
              this.audio?.playComplete();
              this.emitState();
            } else {
              this.setupMission(this.missionIndex + 1);
              this.audio?.playPing();
              this.emitState();
            }
          } else {
            if (this.lives <= 0) {
              this.screen = "gameover";
              this.victory = false;
              this.resolving = false;
              this.emitState();
            } else {
              this.resolving = false;
              this.resolveOutcome = "none";
              this.resetChopperToPad();
              this.emitState();
            }
          }
        }
      }
      this.renderDynamicFrame();
    }
    update(_time, delta) {
      this.stepSim(delta / 1e3);
    }
    // ---------- Layout & Coordinate Conversion ----------
    handleResize(width, height) {
      const isPortrait = width < height * 1.1;
      let availLeft = 18;
      let availRight = width - 18;
      let availTop = 64;
      let availBottom = height - 18;
      if (isPortrait) {
        availTop = 58;
        availBottom = Math.max(availTop + 200, height - 254);
      } else {
        const compactH = height < 460;
        availTop = compactH ? 48 : 64;
        availBottom = height - (compactH ? 12 : 18);
        const consoleW = compactH ? 260 : Math.min(352, Math.max(276, width * 0.29));
        availRight = Math.max(availLeft + 220, width - consoleW - 22);
      }
      const availW = availRight - availLeft;
      const availH = availBottom - availTop;
      const maxSquare = Math.max(180, Math.min(availW, availH) - 26);
      const totalUnits = GRID_MAX - GRID_MIN;
      const cellSize = Math.floor(maxSquare / totalUnits);
      const gridSize = cellSize * totalUnits;
      const centerX = Math.round(availLeft + availW / 2);
      const centerY = Math.round(availTop + availH / 2);
      this.layout = {
        width,
        height,
        centerX,
        centerY,
        gridSize,
        cellSize,
        left: centerX - gridSize / 2,
        top: centerY - gridSize / 2,
        right: centerX + gridSize / 2,
        bottom: centerY + gridSize / 2,
        isPortrait
      };
      if (this.bgImage) {
        this.bgImage.setPosition(width / 2, height / 2);
        const scaleX = width / this.bgImage.width;
        const scaleY = height / this.bgImage.height;
        this.bgImage.setScale(Math.max(scaleX, scaleY));
      }
      if (this.flashRect) {
        this.flashRect.setPosition(0, 0).setSize(width, height);
      }
      const shipDisplayH = Math.max(28, Math.min(54, cellSize * 1.15));
      const shipScale = shipDisplayH / 256;
      this.shipAmber?.setScale(shipScale);
      this.shipCyan?.setScale(shipScale);
      const chopperDisplay = Math.max(36, Math.min(64, cellSize * 1.35));
      this.chopperSprite?.setScale(chopperDisplay / 256);
      this.redrawStaticGrid();
      this.renderDynamicFrame();
    }
    gridToScreen(gx, gy) {
      return {
        x: this.layout.centerX + gx * this.layout.cellSize,
        y: this.layout.centerY - gy * this.layout.cellSize
      };
    }
    screenToGrid(sx, sy) {
      const pad = this.layout.cellSize * 0.65;
      if (sx < this.layout.left - pad || sx > this.layout.right + pad || sy < this.layout.top - pad || sy > this.layout.bottom + pad) {
        return null;
      }
      const gx = Math.round((sx - this.layout.centerX) / this.layout.cellSize);
      const gy = Math.round((this.layout.centerY - sy) / this.layout.cellSize);
      if (gx < GRID_MIN || gx > GRID_MAX || gy < GRID_MIN || gy > GRID_MAX) {
        return null;
      }
      return { x: gx, y: gy };
    }
    // ---------- Static Radar Grid Rendering ----------
    redrawStaticGrid() {
      if (!this.gridGfx) return;
      this.gridGfx.clear();
      for (const t of this.axisTexts) {
        t.destroy();
      }
      this.axisTexts = [];
      const { centerX, centerY, left, top, right, bottom, gridSize, cellSize } = this.layout;
      const outerPad = Math.max(12, Math.round(cellSize * 0.42));
      this.gridGfx.fillStyle(200989, 0.84);
      this.gridGfx.fillRoundedRect(
        left - outerPad,
        top - outerPad,
        gridSize + outerPad * 2,
        gridSize + outerPad * 2,
        12
      );
      this.gridGfx.lineStyle(1.5, COLOR_EMERALD, 0.42);
      this.gridGfx.strokeRoundedRect(
        left - outerPad,
        top - outerPad,
        gridSize + outerPad * 2,
        gridSize + outerPad * 2,
        12
      );
      this.gridGfx.lineStyle(1, COLOR_EMERALD, 0.12);
      for (const rUnits of [2, 4, 6]) {
        this.gridGfx.strokeCircle(centerX, centerY, rUnits * cellSize);
      }
      for (let i = GRID_MIN; i <= GRID_MAX; i++) {
        if (i === 0) continue;
        const gx = centerX + i * cellSize;
        const gy = centerY - i * cellSize;
        const alpha = i % 2 === 0 ? 0.22 : 0.11;
        this.gridGfx.lineStyle(1, COLOR_EMERALD, alpha);
        this.gridGfx.beginPath();
        this.gridGfx.moveTo(gx, top);
        this.gridGfx.lineTo(gx, bottom);
        this.gridGfx.moveTo(left, gy);
        this.gridGfx.lineTo(right, gy);
        this.gridGfx.strokePath();
      }
      this.gridGfx.lineStyle(2.2, COLOR_EMERALD, 0.72);
      this.gridGfx.beginPath();
      this.gridGfx.moveTo(left, centerY);
      this.gridGfx.lineTo(right, centerY);
      this.gridGfx.moveTo(centerX, top);
      this.gridGfx.lineTo(centerX, bottom);
      this.gridGfx.strokePath();
      const arrow = 6;
      this.gridGfx.fillStyle(COLOR_EMERALD, 0.85);
      this.gridGfx.fillTriangle(right + 5, centerY, right - arrow, centerY - 4, right - arrow, centerY + 4);
      this.gridGfx.fillTriangle(centerX, top - 5, centerX - 4, top + arrow, centerX + 4, top + arrow);
      this.gridGfx.fillStyle(COLOR_EMERALD, 0.25);
      for (let x = GRID_MIN; x <= GRID_MAX; x++) {
        for (let y = GRID_MIN; y <= GRID_MAX; y++) {
          if (x === 0 || y === 0) continue;
          this.gridGfx.fillCircle(centerX + x * cellSize, centerY - y * cellSize, 1.4);
        }
      }
      const tickFontSize = cellSize < 26 ? 9 : cellSize < 34 ? 10 : 12;
      const step = cellSize < 24 ? 2 : 1;
      const textStyle = {
        fontFamily: '"Space Mono", monospace',
        fontSize: `${tickFontSize}px`,
        color: "#7edbb4"
      };
      for (let i = GRID_MIN; i <= GRID_MAX; i += step) {
        if (i === 0) continue;
        const tx = this.add.text(centerX + i * cellSize, centerY + 6, `${i}`, textStyle).setOrigin(0.5, 0).setDepth(3);
        this.axisTexts.push(tx);
        const ty = this.add.text(centerX - 7, centerY - i * cellSize, `${i}`, textStyle).setOrigin(1, 0.5).setDepth(3);
        this.axisTexts.push(ty);
      }
      const padPx = this.gridToScreen(-5.35, -5.35);
      this.gridGfx.lineStyle(1.2, COLOR_EMERALD, 0.35);
      this.gridGfx.strokeCircle(padPx.x, padPx.y, Math.max(12, cellSize * 0.42));
      const axisLabelStyle = {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${tickFontSize + 3}px`,
        fontStyle: "bold",
        color: "#19d68e"
      };
      this.axisTexts.push(
        this.add.text(centerX - 6, centerY + 5, "0", textStyle).setOrigin(1, 0).setDepth(3),
        this.add.text(right - 2, centerY - 14, "x", axisLabelStyle).setOrigin(1, 0.5).setDepth(3),
        this.add.text(centerX + 10, top + 2, "y", axisLabelStyle).setOrigin(0, 0).setDepth(3)
      );
    }
    // ---------- Dynamic Per-Frame Radar Rendering ----------
    renderDynamicFrame() {
      if (!this.dynamicGfx || !this.rotorGfx) return;
      this.dynamicGfx.clear();
      this.rotorGfx.clear();
      const { centerX, centerY, gridSize, cellSize } = this.layout;
      const radarRadius = gridSize * 0.5;
      const wedgeSlices = 18;
      const wedgeSpan = 0.55;
      for (let i = 0; i < wedgeSlices; i++) {
        const t0 = i / wedgeSlices;
        const t1 = (i + 1) / wedgeSlices;
        const a0 = this.sweepAngle - wedgeSpan * (1 - t0);
        const a1 = this.sweepAngle - wedgeSpan * (1 - t1);
        const alpha = 0.015 + 0.14 * Math.pow(t1, 2.2);
        this.dynamicGfx.fillStyle(COLOR_EMERALD, alpha);
        this.dynamicGfx.beginPath();
        this.dynamicGfx.moveTo(centerX, centerY);
        this.dynamicGfx.lineTo(centerX + Math.cos(a0) * radarRadius, centerY + Math.sin(a0) * radarRadius);
        this.dynamicGfx.lineTo(centerX + Math.cos(a1) * radarRadius, centerY + Math.sin(a1) * radarRadius);
        this.dynamicGfx.closePath();
        this.dynamicGfx.fillPath();
      }
      this.dynamicGfx.lineStyle(2, COLOR_EMERALD, 0.85);
      this.dynamicGfx.beginPath();
      this.dynamicGfx.moveTo(centerX, centerY);
      this.dynamicGfx.lineTo(
        centerX + Math.cos(this.sweepAngle) * radarRadius,
        centerY + Math.sin(this.sweepAngle) * radarRadius
      );
      this.dynamicGfx.strokePath();
      let amberPts = this.amberPoints;
      let cyanPts = this.cyanPoints;
      if (this.screen === "title") {
        amberPts = [{ x: -4, y: -3 }, { x: 4, y: 5 }];
        cyanPts = [{ x: -3, y: 5 }, { x: 5, y: -3 }];
      }
      const amberClip = amberPts.length >= 2 ? clipLineToGrid(amberPts[0], amberPts[1]) : null;
      const cyanClip = cyanPts.length >= 2 ? clipLineToGrid(cyanPts[0], cyanPts[1]) : null;
      if (amberClip) {
        this.drawPlottedTrack(amberClip[0], amberClip[1], COLOR_AMBER, false);
      }
      const coincident = amberClip !== null && cyanClip !== null && Math.hypot(amberClip[0].x - cyanClip[0].x, amberClip[0].y - cyanClip[0].y) < 0.05 && Math.hypot(amberClip[1].x - cyanClip[1].x, amberClip[1].y - cyanClip[1].y) < 0.05;
      if (cyanClip) {
        this.drawPlottedTrack(cyanClip[0], cyanClip[1], COLOR_CYAN, coincident);
      }
      if (this.screen === "playing" && !this.resolving && this.hoverGrid) {
        if (this.mode === "amber" && this.amberPoints.length === 1 && !pointsEqual(this.amberPoints[0], this.hoverGrid)) {
          const prev = clipLineToGrid(this.amberPoints[0], this.hoverGrid);
          if (prev) this.drawPreviewTrack(prev[0], prev[1], COLOR_AMBER);
        } else if (this.mode === "cyan" && this.cyanPoints.length === 1 && !pointsEqual(this.cyanPoints[0], this.hoverGrid)) {
          const prev = clipLineToGrid(this.cyanPoints[0], this.hoverGrid);
          if (prev) this.drawPreviewTrack(prev[0], prev[1], COLOR_CYAN);
        }
      }
      if (this.screen === "playing" && this.hintActive && !this.resolving) {
        const m = this.getCurrentMission();
        const pulse = 0.55 + 0.45 * Math.sin(this.elapsedSec * 5.5);
        if (this.mode === "amber") {
          const p = this.gridToScreen(0, m.amber.yIntercept);
          this.dynamicGfx.lineStyle(2.5, COLOR_AMBER, pulse);
          this.dynamicGfx.strokeCircle(p.x, p.y, 11 + pulse * 5);
        } else if (this.mode === "cyan") {
          const p = this.gridToScreen(0, m.cyan.yIntercept);
          this.dynamicGfx.lineStyle(2.5, COLOR_CYAN, pulse);
          this.dynamicGfx.strokeCircle(p.x, p.y, 11 + pulse * 5);
        }
      }
      if (this.screen === "playing") {
        for (const pt of this.amberPoints) {
          this.drawAnchorPip(pt, COLOR_AMBER);
        }
        for (const pt of this.cyanPoints) {
          this.drawAnchorPip(pt, COLOR_CYAN);
        }
      }
      for (const e of this.echoes) {
        const frac = 1 - e.life / e.maxLife;
        this.dynamicGfx.fillStyle(e.color, e.alpha * frac);
        this.dynamicGfx.fillCircle(e.x, e.y, e.radius * (0.4 + 0.6 * frac));
      }
      for (const r of this.rings) {
        this.dynamicGfx.lineStyle(2.5, r.color, r.alpha);
        this.dynamicGfx.strokeCircle(r.x, r.y, r.radius);
      }
      if (amberClip) {
        const p0 = this.gridToScreen(amberClip[0].x, amberClip[0].y);
        const p1 = this.gridToScreen(amberClip[1].x, amberClip[1].y);
        const sx = p0.x + (p1.x - p0.x) * this.amberShipT;
        const sy = p0.y + (p1.y - p0.y) * this.amberShipT;
        this.shipAmber.setPosition(sx, sy).setVisible(true);
        this.shipAmber.setRotation(Math.atan2(p1.y - p0.y, p1.x - p0.x) + Math.PI / 2);
      } else {
        this.shipAmber.setVisible(false);
      }
      if (cyanClip) {
        const p0 = this.gridToScreen(cyanClip[0].x, cyanClip[0].y);
        const p1 = this.gridToScreen(cyanClip[1].x, cyanClip[1].y);
        const t = 1 - this.cyanShipT;
        const sx = p0.x + (p1.x - p0.x) * t;
        const sy = p0.y + (p1.y - p0.y) * t;
        this.shipCyan.setPosition(sx, sy).setVisible(true);
        this.shipCyan.setRotation(Math.atan2(p0.y - p1.y, p0.x - p1.x) + Math.PI / 2);
      } else {
        this.shipCyan.setVisible(false);
      }
      if (this.screen === "title") {
        const hoverX = Math.cos(this.elapsedSec * 0.7) * 0.25 + 1;
        const hoverY = Math.sin(this.elapsedSec * 0.9) * 0.25 + 2;
        const cPx = this.gridToScreen(hoverX, hoverY);
        this.chopperSprite.setPosition(cPx.x, cPx.y).setRotation(0.35 + Math.sin(this.elapsedSec) * 0.1).setVisible(true);
        this.drawChopperRotor(cPx.x, cPx.y, cellSize * 0.62);
      } else {
        const bob = Math.sin(this.elapsedSec * 5.2) * 2.2;
        const cPx = this.gridToScreen(this.chopperGrid.x, this.chopperGrid.y);
        this.chopperSprite.setPosition(cPx.x, cPx.y + bob).setRotation(this.chopperHeading).setVisible(true);
        this.drawChopperRotor(cPx.x, cPx.y + bob, cellSize * 0.62);
        if (this.resolveOutcome === "success" && this.chopperFlightT >= 0.95) {
          const beamPulse = 0.55 + 0.45 * Math.sin(this.elapsedSec * 12);
          this.dynamicGfx.fillStyle(COLOR_EMERALD, 0.16 * beamPulse);
          this.dynamicGfx.fillCircle(cPx.x, cPx.y, cellSize * 0.95);
          this.dynamicGfx.lineStyle(2.5, COLOR_EMERALD, 0.9);
          this.dynamicGfx.strokeCircle(cPx.x, cPx.y, cellSize * (0.55 + 0.2 * beamPulse));
        }
      }
      if (this.screen === "playing" && !this.resolving && this.hoverGrid) {
        const hp = this.gridToScreen(this.hoverGrid.x, this.hoverGrid.y);
        const reticleColor = this.mode === "amber" ? COLOR_AMBER : this.mode === "cyan" ? COLOR_CYAN : COLOR_EMERALD;
        this.dynamicGfx.lineStyle(2, reticleColor, 0.95);
        this.dynamicGfx.strokeCircle(hp.x, hp.y, 9);
        this.dynamicGfx.beginPath();
        this.dynamicGfx.moveTo(hp.x - 14, hp.y);
        this.dynamicGfx.lineTo(hp.x - 6, hp.y);
        this.dynamicGfx.moveTo(hp.x + 6, hp.y);
        this.dynamicGfx.lineTo(hp.x + 14, hp.y);
        this.dynamicGfx.moveTo(hp.x, hp.y - 14);
        this.dynamicGfx.lineTo(hp.x, hp.y - 6);
        this.dynamicGfx.moveTo(hp.x, hp.y + 6);
        this.dynamicGfx.lineTo(hp.x, hp.y + 14);
        this.dynamicGfx.strokePath();
        this.coordTooltip.setText(`(${this.hoverGrid.x}, ${this.hoverGrid.y})`).setColor(this.mode === "amber" ? "#ffae2b" : this.mode === "cyan" ? "#00e5ff" : "#19d68e").setPosition(
          Math.max(this.layout.left + 32, Math.min(this.layout.right - 32, hp.x)),
          Math.max(this.layout.top + 28, hp.y - 16)
        ).setVisible(true);
      } else {
        this.coordTooltip.setVisible(false);
      }
      if (this.flashRect) {
        this.flashRect.setFillStyle(this.flashColor, this.flashAlpha);
      }
    }
    drawPlottedTrack(p1, p2, color, dashed) {
      const a = this.gridToScreen(p1.x, p1.y);
      const b = this.gridToScreen(p2.x, p2.y);
      if (!dashed) {
        this.dynamicGfx.lineStyle(8, color, 0.22);
        this.dynamicGfx.beginPath();
        this.dynamicGfx.moveTo(a.x, a.y);
        this.dynamicGfx.lineTo(b.x, b.y);
        this.dynamicGfx.strokePath();
        this.dynamicGfx.lineStyle(3, color, 0.96);
        this.dynamicGfx.beginPath();
        this.dynamicGfx.moveTo(a.x, a.y);
        this.dynamicGfx.lineTo(b.x, b.y);
        this.dynamicGfx.strokePath();
      } else {
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        const segLen = 14;
        const steps = Math.max(1, Math.floor(dist / segLen));
        this.dynamicGfx.lineStyle(3.5, color, 0.96);
        for (let i = 0; i < steps; i += 2) {
          const t0 = i / steps;
          const t1 = Math.min(1, (i + 1) / steps);
          this.dynamicGfx.beginPath();
          this.dynamicGfx.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
          this.dynamicGfx.lineTo(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
          this.dynamicGfx.strokePath();
        }
      }
    }
    drawPreviewTrack(p1, p2, color) {
      const a = this.gridToScreen(p1.x, p1.y);
      const b = this.gridToScreen(p2.x, p2.y);
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const segLen = 10;
      const steps = Math.max(1, Math.floor(dist / segLen));
      this.dynamicGfx.lineStyle(2, color, 0.65);
      for (let i = 0; i < steps; i += 2) {
        const t0 = i / steps;
        const t1 = Math.min(1, (i + 1) / steps);
        this.dynamicGfx.beginPath();
        this.dynamicGfx.moveTo(a.x + (b.x - a.x) * t0, a.y + (b.y - a.y) * t0);
        this.dynamicGfx.lineTo(a.x + (b.x - a.x) * t1, a.y + (b.y - a.y) * t1);
        this.dynamicGfx.strokePath();
      }
    }
    drawAnchorPip(pt, color) {
      const p = this.gridToScreen(pt.x, pt.y);
      this.dynamicGfx.fillStyle(color, 0.3);
      this.dynamicGfx.fillCircle(p.x, p.y, 10);
      this.dynamicGfx.fillStyle(color, 1);
      this.dynamicGfx.fillCircle(p.x, p.y, 5);
      this.dynamicGfx.lineStyle(1.5, 16777215, 0.9);
      this.dynamicGfx.strokeCircle(p.x, p.y, 5);
    }
    drawChopperRotor(x, y, radius) {
      this.rotorGfx.lineStyle(1.5, 14679794, 0.22);
      this.rotorGfx.strokeCircle(x, y, radius);
      this.rotorGfx.lineStyle(2, 15269878, 0.45);
      for (let i = 0; i < 4; i++) {
        const a = this.rotorAngle + i * Math.PI / 2;
        this.rotorGfx.beginPath();
        this.rotorGfx.moveTo(x, y);
        this.rotorGfx.lineTo(x + Math.cos(a) * radius, y + Math.sin(a) * radius);
        this.rotorGfx.strokePath();
      }
    }
  };

  // src/ui.ts
  var UIController = class {
    scene;
    audio;
    // DOM refs
    hudTop = document.getElementById("hud-top");
    consoleEl = document.getElementById("tactical-console");
    titleOverlay = document.getElementById("title-overlay");
    gameoverOverlay = document.getElementById("gameover-overlay");
    hudMission = document.getElementById("hud-mission");
    hudScore = document.getElementById("hud-score");
    hudStreak = document.getElementById("hud-streak");
    hudIntegrity = document.getElementById("hud-integrity");
    btnMute = document.getElementById("btn-mute");
    phaseBanner = document.getElementById("phase-banner");
    phaseTitle = document.getElementById("phase-title");
    phaseSub = document.getElementById("phase-sub");
    btnAmber = document.getElementById("btn-vessel-amber");
    statusAmber = document.getElementById("status-amber");
    eqAmber = document.getElementById("eq-amber");
    ptsAmber = document.getElementById("pts-amber");
    btnCyan = document.getElementById("btn-vessel-cyan");
    statusCyan = document.getElementById("status-cyan");
    eqCyan = document.getElementById("eq-cyan");
    ptsCyan = document.getElementById("pts-cyan");
    btnNoSolution = document.getElementById("btn-no-solution");
    btnInfinite = document.getElementById("btn-infinite");
    btnHint = document.getElementById("btn-hint");
    btnUndo = document.getElementById("btn-undo");
    btnClear = document.getElementById("btn-clear");
    feedbackBox = document.getElementById("feedback-box");
    btnStart = document.getElementById("btn-start");
    titleBest = document.getElementById("title-best");
    goKicker = document.getElementById("go-kicker");
    goTitle = document.getElementById("go-title");
    goSub = document.getElementById("go-sub");
    goScore = document.getElementById("go-score");
    goBest = document.getElementById("go-best");
    goRescues = document.getElementById("go-rescues");
    goStreak = document.getElementById("go-streak");
    btnReplay = document.getElementById("btn-replay");
    isTouch = window.matchMedia?.("(pointer: coarse)").matches ?? false;
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.bindEvents();
      this.scene.bus.on("state", (snap) => this.render(snap));
    }
    bindEvents() {
      this.btnStart.addEventListener("click", () => {
        this.scene.startNewGame();
      });
      this.btnReplay.addEventListener("click", () => {
        this.scene.startNewGame();
      });
      this.btnMute.addEventListener("click", () => {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
      });
      this.btnAmber.addEventListener("click", () => this.scene.selectMode("amber"));
      this.btnCyan.addEventListener("click", () => this.scene.selectMode("cyan"));
      this.btnNoSolution.addEventListener("click", () => this.scene.flagSpecialCase("no_solution"));
      this.btnInfinite.addEventListener("click", () => this.scene.flagSpecialCase("infinite"));
      this.btnHint.addEventListener("click", () => this.scene.toggleHint());
      this.btnUndo.addEventListener("click", () => this.scene.undoPoint());
      this.btnClear.addEventListener("click", () => this.scene.clearCurrent());
      window.addEventListener("keydown", (e) => {
        const snap = this.scene.getStateSnapshot();
        if (snap.screen === "title" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.scene.startNewGame();
          return;
        }
        if (snap.screen === "gameover" && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          this.scene.startNewGame();
          return;
        }
        if (snap.screen !== "playing") return;
        const k = e.key.toLowerCase();
        if (k === "1") this.scene.selectMode("amber");
        else if (k === "2") this.scene.selectMode("cyan");
        else if (k === "3") this.scene.selectMode("dispatch");
        else if (k === "n") this.scene.flagSpecialCase("no_solution");
        else if (k === "i") this.scene.flagSpecialCase("infinite");
        else if (k === "h") this.scene.toggleHint();
        else if (k === "backspace" || k === "z") this.scene.undoPoint();
        else if (k === "r" || k === "c") this.scene.clearCurrent();
        else if (k === "m") {
          const muted = this.audio.toggleMute();
          this.btnMute.textContent = muted ? "MUTED" : "SFX ON";
        }
      });
    }
    render(s) {
      this.titleOverlay.classList.toggle("hidden", s.screen !== "title");
      this.gameoverOverlay.classList.toggle("hidden", s.screen !== "gameover");
      this.hudTop.classList.toggle("hidden", s.screen !== "playing");
      this.consoleEl.classList.toggle("hidden", s.screen !== "playing");
      this.titleBest.textContent = `BEST SCORE: ${s.highScore}`;
      this.btnMute.textContent = this.audio.isMuted() ? "MUTED" : "SFX ON";
      const mNum = String(s.missionIndex + 1).padStart(2, "0");
      const mTot = String(s.missionCount).padStart(2, "0");
      this.hudMission.textContent = `${mNum} / ${mTot}`;
      this.hudScore.textContent = `${s.score}`;
      this.hudStreak.textContent = `${s.streak}`;
      const bars = this.hudIntegrity.querySelectorAll(".integrity-bar");
      bars.forEach((bar, i) => {
        bar.classList.toggle("lost", i >= s.lives);
      });
      const verb = this.isTouch ? "Tap" : "Click";
      this.phaseBanner.className = `console-card mode-${s.mode}`;
      if (s.mode === "amber") {
        this.phaseTitle.textContent = "STEP 1 \u2022 PLOT AMBER TRACK";
        this.phaseSub.textContent = s.amberPoints.length === 0 ? `${verb} 2 grid points on Alpha's line.` : `${verb} a 2nd point to lock Alpha's line.`;
      } else if (s.mode === "cyan") {
        this.phaseTitle.textContent = "STEP 2 \u2022 PLOT CYAN TRACK";
        this.phaseSub.textContent = s.cyanPoints.length === 0 ? `${verb} 2 grid points on Bravo's line.` : `${verb} a 2nd point to lock Bravo's line.`;
      } else {
        this.phaseTitle.textContent = "STEP 3 \u2022 DISPATCH CHOPPER";
        this.phaseSub.textContent = `${verb} the (x, y) intersection \u2014 or flag a special route below.`;
      }
      this.eqAmber.textContent = s.amberEquation;
      const amberDone = s.amberPoints.length === 2;
      this.btnAmber.classList.toggle("active", s.mode === "amber");
      this.btnAmber.classList.toggle("plotted", amberDone);
      this.statusAmber.textContent = amberDone ? "LOCKED" : s.mode === "amber" ? "PLOTTING" : "PENDING";
      this.statusAmber.className = `vessel-status ${amberDone ? "done" : s.mode === "amber" ? "plotting" : ""}`;
      this.ptsAmber.textContent = `Points: ${s.amberPoints[0] ? `(${s.amberPoints[0].x},${s.amberPoints[0].y})` : "--"} , ${s.amberPoints[1] ? `(${s.amberPoints[1].x},${s.amberPoints[1].y})` : "--"}`;
      this.eqCyan.textContent = s.cyanEquation;
      const cyanDone = s.cyanPoints.length === 2;
      this.btnCyan.classList.toggle("active", s.mode === "cyan");
      this.btnCyan.classList.toggle("plotted", cyanDone);
      this.statusCyan.textContent = cyanDone ? "LOCKED" : s.mode === "cyan" ? "PLOTTING" : "PENDING";
      this.statusCyan.className = `vessel-status ${cyanDone ? "done" : s.mode === "cyan" ? "plotting" : ""}`;
      this.ptsCyan.textContent = `Points: ${s.cyanPoints[0] ? `(${s.cyanPoints[0].x},${s.cyanPoints[0].y})` : "--"} , ${s.cyanPoints[1] ? `(${s.cyanPoints[1].x},${s.cyanPoints[1].y})` : "--"}`;
      const readyToDispatch = amberDone && cyanDone;
      this.btnNoSolution.classList.toggle("dispatch-ready", readyToDispatch);
      this.btnInfinite.classList.toggle("dispatch-ready", readyToDispatch);
      this.btnHint.classList.toggle("hint-active", s.hintActive);
      if (s.feedback) {
        this.feedbackBox.classList.remove("hidden");
        this.feedbackBox.className = s.feedback.kind === "error" ? "error" : s.feedback.kind === "info" ? "info" : "";
        this.feedbackBox.textContent = s.feedback.text;
      } else {
        this.feedbackBox.classList.add("hidden");
      }
      if (s.screen === "gameover") {
        this.goKicker.textContent = s.victory ? "CAMPAIGN COMPLETE" : "SIGNAL LOST";
        this.goTitle.textContent = s.victory ? "ALL RESCUES COMPLETE" : "RADAR INTEGRITY DEPLETED";
        this.goSub.textContent = s.victory ? "Every maritime intercept plotted with precision, Commander!" : "Recalibrate your linear vectors and launch a new rescue sweep.";
        this.goScore.textContent = `${s.score}`;
        this.goBest.textContent = `${s.highScore}`;
        this.goRescues.textContent = `${s.rescuesCompleted} / ${s.missionCount}`;
        this.goStreak.textContent = `${s.bestStreak}`;
      }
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
    bgm: "assets/audio/bgm_radar.mp3",
    ping: "assets/audio/sfx_ping.wav",
    click: "assets/audio/sfx_click.wav",
    lock: "assets/audio/sfx_lock.wav",
    dispatch: "assets/audio/sfx_dispatch.wav",
    rescue: "assets/audio/sfx_rescue.wav",
    error: "assets/audio/sfx_error.wav",
    complete: "assets/audio/sfx_mission_complete.wav"
  };
  var RadarAudio = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "radar_rescue_mute",
        defaultSfxMinGapMs: 45
      });
    }
    async init() {
      if (this.loaded) return;
      this.loaded = true;
      await this.audio.load(TRACKS);
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    playClick() {
      this.audio.unlock();
      this.audio.playSfx("click", { volume: 0.65, jitter: 0.05 });
    }
    playLock() {
      this.audio.unlock();
      this.audio.playSfx("lock", { volume: 0.75 });
    }
    playPing() {
      this.audio.unlock();
      this.audio.playSfx("ping", { volume: 0.45 });
    }
    playDispatch() {
      this.audio.unlock();
      this.audio.playSfx("dispatch", { volume: 0.72 });
    }
    playRescue() {
      this.audio.unlock();
      this.audio.playSfx("rescue", { volume: 0.8 });
    }
    playError() {
      this.audio.unlock();
      this.audio.playSfx("error", { volume: 0.72 });
    }
    playComplete() {
      this.audio.unlock();
      this.audio.playSfx("complete", { volume: 0.82 });
    }
    toggleMute() {
      this.audio.unlock();
      return this.audio.toggleMute();
    }
    isMuted() {
      return this.audio.isMuted();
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
    const audio = new RadarAudio();
    const records = await loadRecords();
    void audio.init();
    const radarScene = new RadarScene();
    radarScene.configure(audio, records.highScore, records.bestStreak);
    const config = {
      type: import_phaser2.default.AUTO,
      parent: "phaser-container",
      backgroundColor: "#040d18",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        width: window.innerWidth,
        height: window.innerHeight
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      scene: [radarScene]
    };
    const game = new import_phaser2.default.Game(config);
    game.events.once("ready", () => {
      const canvas = game.canvas;
      if (canvas) {
        canvas.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
        });
      }
    });
    const ui = new UIController(radarScene, audio);
    ui.render(radarScene.getStateSnapshot());
    const handle = {
      get state() {
        return radarScene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          radarScene.stepSim(dt);
        }
      },
      pause() {
        radarScene.setPaused(true);
      },
      resume() {
        radarScene.setPaused(false);
      },
      startMission() {
        radarScene.startNewGame();
      },
      plotGridPoint(x, y) {
        radarScene.handleGridTap({ x, y });
      },
      flagSpecial(type) {
        radarScene.flagSpecialCase(type);
      }
    };
    window.game = handle;
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLU5pWFhoVS9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvc2NlbmVzL1JhZGFyU2NlbmUudHMiLCAiLi4vLi4vaG9tZS9zYW5kYm94L25vZGVfbW9kdWxlcy9ldmVudGVtaXR0ZXIzL2luZGV4Lm1qcyIsICIuLi9zcmMvbWlzc2lvbnMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi9zcmMvc3RvcmFnZS50cyIsICIuLi9zcmMvdWkudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpby50cyIsICIuLi9zcmMvYXVkaW8udHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbIm1vZHVsZS5leHBvcnRzID0gZ2xvYmFsVGhpcy5QaGFzZXI7XG4iLCAiJ3VzZSBzdHJpY3QnO1xuXG52YXIgaGFzID0gT2JqZWN0LnByb3RvdHlwZS5oYXNPd25Qcm9wZXJ0eVxuICAsIHByZWZpeCA9ICd+JztcblxuLyoqXG4gKiBDb25zdHJ1Y3RvciB0byBjcmVhdGUgYSBzdG9yYWdlIGZvciBvdXIgYEVFYCBvYmplY3RzLlxuICogQW4gYEV2ZW50c2AgaW5zdGFuY2UgaXMgYSBwbGFpbiBvYmplY3Qgd2hvc2UgcHJvcGVydGllcyBhcmUgZXZlbnQgbmFtZXMuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBFdmVudHMoKSB7fVxuXG4vL1xuLy8gV2UgdHJ5IHRvIG5vdCBpbmhlcml0IGZyb20gYE9iamVjdC5wcm90b3R5cGVgLiBJbiBzb21lIGVuZ2luZXMgY3JlYXRpbmcgYW5cbi8vIGluc3RhbmNlIGluIHRoaXMgd2F5IGlzIGZhc3RlciB0aGFuIGNhbGxpbmcgYE9iamVjdC5jcmVhdGUobnVsbClgIGRpcmVjdGx5LlxuLy8gSWYgYE9iamVjdC5jcmVhdGUobnVsbClgIGlzIG5vdCBzdXBwb3J0ZWQgd2UgcHJlZml4IHRoZSBldmVudCBuYW1lcyB3aXRoIGFcbi8vIGNoYXJhY3RlciB0byBtYWtlIHN1cmUgdGhhdCB0aGUgYnVpbHQtaW4gb2JqZWN0IHByb3BlcnRpZXMgYXJlIG5vdFxuLy8gb3ZlcnJpZGRlbiBvciB1c2VkIGFzIGFuIGF0dGFjayB2ZWN0b3IuXG4vL1xuaWYgKE9iamVjdC5jcmVhdGUpIHtcbiAgRXZlbnRzLnByb3RvdHlwZSA9IE9iamVjdC5jcmVhdGUobnVsbCk7XG5cbiAgLy9cbiAgLy8gVGhpcyBoYWNrIGlzIG5lZWRlZCBiZWNhdXNlIHRoZSBgX19wcm90b19fYCBwcm9wZXJ0eSBpcyBzdGlsbCBpbmhlcml0ZWQgaW5cbiAgLy8gc29tZSBvbGQgYnJvd3NlcnMgbGlrZSBBbmRyb2lkIDQsIGlQaG9uZSA1LjEsIE9wZXJhIDExIGFuZCBTYWZhcmkgNS5cbiAgLy9cbiAgaWYgKCFuZXcgRXZlbnRzKCkuX19wcm90b19fKSBwcmVmaXggPSBmYWxzZTtcbn1cblxuLyoqXG4gKiBSZXByZXNlbnRhdGlvbiBvZiBhIHNpbmdsZSBldmVudCBsaXN0ZW5lci5cbiAqXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBbb25jZT1mYWxzZV0gU3BlY2lmeSBpZiB0aGUgbGlzdGVuZXIgaXMgYSBvbmUtdGltZSBsaXN0ZW5lci5cbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRUUoZm4sIGNvbnRleHQsIG9uY2UpIHtcbiAgdGhpcy5mbiA9IGZuO1xuICB0aGlzLmNvbnRleHQgPSBjb250ZXh0O1xuICB0aGlzLm9uY2UgPSBvbmNlIHx8IGZhbHNlO1xufVxuXG4vKipcbiAqIEFkZCBhIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfVxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gYWRkTGlzdGVuZXIoZW1pdHRlciwgZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIGlmICh0eXBlb2YgZm4gIT09ICdmdW5jdGlvbicpIHtcbiAgICB0aHJvdyBuZXcgVHlwZUVycm9yKCdUaGUgbGlzdGVuZXIgbXVzdCBiZSBhIGZ1bmN0aW9uJyk7XG4gIH1cblxuICB2YXIgbGlzdGVuZXIgPSBuZXcgRUUoZm4sIGNvbnRleHQgfHwgZW1pdHRlciwgb25jZSlcbiAgICAsIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XSkgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBsaXN0ZW5lciwgZW1pdHRlci5fZXZlbnRzQ291bnQrKztcbiAgZWxzZSBpZiAoIWVtaXR0ZXIuX2V2ZW50c1tldnRdLmZuKSBlbWl0dGVyLl9ldmVudHNbZXZ0XS5wdXNoKGxpc3RlbmVyKTtcbiAgZWxzZSBlbWl0dGVyLl9ldmVudHNbZXZ0XSA9IFtlbWl0dGVyLl9ldmVudHNbZXZ0XSwgbGlzdGVuZXJdO1xuXG4gIHJldHVybiBlbWl0dGVyO1xufVxuXG4vKipcbiAqIENsZWFyIGV2ZW50IGJ5IG5hbWUuXG4gKlxuICogQHBhcmFtIHtFdmVudEVtaXR0ZXJ9IGVtaXR0ZXIgUmVmZXJlbmNlIHRvIHRoZSBgRXZlbnRFbWl0dGVyYCBpbnN0YW5jZS5cbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldnQgVGhlIEV2ZW50IG5hbWUuXG4gKiBAcHJpdmF0ZVxuICovXG5mdW5jdGlvbiBjbGVhckV2ZW50KGVtaXR0ZXIsIGV2dCkge1xuICBpZiAoLS1lbWl0dGVyLl9ldmVudHNDb3VudCA9PT0gMCkgZW1pdHRlci5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICBlbHNlIGRlbGV0ZSBlbWl0dGVyLl9ldmVudHNbZXZ0XTtcbn1cblxuLyoqXG4gKiBNaW5pbWFsIGBFdmVudEVtaXR0ZXJgIGludGVyZmFjZSB0aGF0IGlzIG1vbGRlZCBhZ2FpbnN0IHRoZSBOb2RlLmpzXG4gKiBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UuXG4gKlxuICogQGNvbnN0cnVjdG9yXG4gKiBAcHVibGljXG4gKi9cbmZ1bmN0aW9uIEV2ZW50RW1pdHRlcigpIHtcbiAgdGhpcy5fZXZlbnRzID0gbmV3IEV2ZW50cygpO1xuICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG59XG5cbi8qKlxuICogUmV0dXJuIGFuIGFycmF5IGxpc3RpbmcgdGhlIGV2ZW50cyBmb3Igd2hpY2ggdGhlIGVtaXR0ZXIgaGFzIHJlZ2lzdGVyZWRcbiAqIGxpc3RlbmVycy5cbiAqXG4gKiBAcmV0dXJucyB7QXJyYXl9XG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZXZlbnROYW1lcyA9IGZ1bmN0aW9uIGV2ZW50TmFtZXMoKSB7XG4gIHZhciBuYW1lcyA9IFtdXG4gICAgLCBldmVudHNcbiAgICAsIG5hbWU7XG5cbiAgaWYgKHRoaXMuX2V2ZW50c0NvdW50ID09PSAwKSByZXR1cm4gbmFtZXM7XG5cbiAgZm9yIChuYW1lIGluIChldmVudHMgPSB0aGlzLl9ldmVudHMpKSB7XG4gICAgaWYgKGhhcy5jYWxsKGV2ZW50cywgbmFtZSkpIG5hbWVzLnB1c2gocHJlZml4ID8gbmFtZS5zbGljZSgxKSA6IG5hbWUpO1xuICB9XG5cbiAgaWYgKE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMpIHtcbiAgICByZXR1cm4gbmFtZXMuY29uY2F0KE9iamVjdC5nZXRPd25Qcm9wZXJ0eVN5bWJvbHMoZXZlbnRzKSk7XG4gIH1cblxuICByZXR1cm4gbmFtZXM7XG59O1xuXG4vKipcbiAqIFJldHVybiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0FycmF5fSBUaGUgcmVnaXN0ZXJlZCBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJzID0gZnVuY3Rpb24gbGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBoYW5kbGVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghaGFuZGxlcnMpIHJldHVybiBbXTtcbiAgaWYgKGhhbmRsZXJzLmZuKSByZXR1cm4gW2hhbmRsZXJzLmZuXTtcblxuICBmb3IgKHZhciBpID0gMCwgbCA9IGhhbmRsZXJzLmxlbmd0aCwgZWUgPSBuZXcgQXJyYXkobCk7IGkgPCBsOyBpKyspIHtcbiAgICBlZVtpXSA9IGhhbmRsZXJzW2ldLmZuO1xuICB9XG5cbiAgcmV0dXJuIGVlO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIG51bWJlciBvZiBsaXN0ZW5lcnMgbGlzdGVuaW5nIHRvIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge051bWJlcn0gVGhlIG51bWJlciBvZiBsaXN0ZW5lcnMuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUubGlzdGVuZXJDb3VudCA9IGZ1bmN0aW9uIGxpc3RlbmVyQ291bnQoZXZlbnQpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnRcbiAgICAsIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmICghbGlzdGVuZXJzKSByZXR1cm4gMDtcbiAgaWYgKGxpc3RlbmVycy5mbikgcmV0dXJuIDE7XG4gIHJldHVybiBsaXN0ZW5lcnMubGVuZ3RoO1xufTtcblxuLyoqXG4gKiBDYWxscyBlYWNoIG9mIHRoZSBsaXN0ZW5lcnMgcmVnaXN0ZXJlZCBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7Qm9vbGVhbn0gYHRydWVgIGlmIHRoZSBldmVudCBoYWQgbGlzdGVuZXJzLCBlbHNlIGBmYWxzZWAuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuZW1pdCA9IGZ1bmN0aW9uIGVtaXQoZXZlbnQsIGExLCBhMiwgYTMsIGE0LCBhNSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gZmFsc2U7XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdXG4gICAgLCBsZW4gPSBhcmd1bWVudHMubGVuZ3RoXG4gICAgLCBhcmdzXG4gICAgLCBpO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAobGlzdGVuZXJzLm9uY2UpIHRoaXMucmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGxpc3RlbmVycy5mbiwgdW5kZWZpbmVkLCB0cnVlKTtcblxuICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICBjYXNlIDE6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCksIHRydWU7XG4gICAgICBjYXNlIDI6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEpLCB0cnVlO1xuICAgICAgY2FzZSAzOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiksIHRydWU7XG4gICAgICBjYXNlIDQ6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMyksIHRydWU7XG4gICAgICBjYXNlIDU6IHJldHVybiBsaXN0ZW5lcnMuZm4uY2FsbChsaXN0ZW5lcnMuY29udGV4dCwgYTEsIGEyLCBhMywgYTQpLCB0cnVlO1xuICAgICAgY2FzZSA2OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0LCBhNSksIHRydWU7XG4gICAgfVxuXG4gICAgZm9yIChpID0gMSwgYXJncyA9IG5ldyBBcnJheShsZW4gLTEpOyBpIDwgbGVuOyBpKyspIHtcbiAgICAgIGFyZ3NbaSAtIDFdID0gYXJndW1lbnRzW2ldO1xuICAgIH1cblxuICAgIGxpc3RlbmVycy5mbi5hcHBseShsaXN0ZW5lcnMuY29udGV4dCwgYXJncyk7XG4gIH0gZWxzZSB7XG4gICAgdmFyIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGhcbiAgICAgICwgajtcblxuICAgIGZvciAoaSA9IDA7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKGxpc3RlbmVyc1tpXS5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnNbaV0uZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICAgIHN3aXRjaCAobGVuKSB7XG4gICAgICAgIGNhc2UgMTogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQpOyBicmVhaztcbiAgICAgICAgY2FzZSAyOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEpOyBicmVhaztcbiAgICAgICAgY2FzZSAzOiBsaXN0ZW5lcnNbaV0uZm4uY2FsbChsaXN0ZW5lcnNbaV0uY29udGV4dCwgYTEsIGEyKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgNDogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMiwgYTMpOyBicmVhaztcbiAgICAgICAgZGVmYXVsdDpcbiAgICAgICAgICBpZiAoIWFyZ3MpIGZvciAoaiA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaiA8IGxlbjsgaisrKSB7XG4gICAgICAgICAgICBhcmdzW2ogLSAxXSA9IGFyZ3VtZW50c1tqXTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBsaXN0ZW5lcnNbaV0uZm4uYXBwbHkobGlzdGVuZXJzW2ldLmNvbnRleHQsIGFyZ3MpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHJldHVybiB0cnVlO1xufTtcblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbiA9IGZ1bmN0aW9uIG9uKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCBmYWxzZSk7XG59O1xuXG4vKipcbiAqIEFkZCBhIG9uZS10aW1lIGxpc3RlbmVyIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEBwYXJhbSB7RnVuY3Rpb259IGZuIFRoZSBsaXN0ZW5lciBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gW2NvbnRleHQ9dGhpc10gVGhlIGNvbnRleHQgdG8gaW52b2tlIHRoZSBsaXN0ZW5lciB3aXRoLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uY2UgPSBmdW5jdGlvbiBvbmNlKGV2ZW50LCBmbiwgY29udGV4dCkge1xuICByZXR1cm4gYWRkTGlzdGVuZXIodGhpcywgZXZlbnQsIGZuLCBjb250ZXh0LCB0cnVlKTtcbn07XG5cbi8qKlxuICogUmVtb3ZlIHRoZSBsaXN0ZW5lcnMgb2YgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgbWF0Y2ggdGhpcyBmdW5jdGlvbi5cbiAqIEBwYXJhbSB7Kn0gY29udGV4dCBPbmx5IHJlbW92ZSB0aGUgbGlzdGVuZXJzIHRoYXQgaGF2ZSB0aGlzIGNvbnRleHQuXG4gKiBAcGFyYW0ge0Jvb2xlYW59IG9uY2UgT25seSByZW1vdmUgb25lLXRpbWUgbGlzdGVuZXJzLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn0gYHRoaXNgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLnJlbW92ZUxpc3RlbmVyID0gZnVuY3Rpb24gcmVtb3ZlTGlzdGVuZXIoZXZlbnQsIGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghdGhpcy5fZXZlbnRzW2V2dF0pIHJldHVybiB0aGlzO1xuICBpZiAoIWZuKSB7XG4gICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIHJldHVybiB0aGlzO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVycyA9IHRoaXMuX2V2ZW50c1tldnRdO1xuXG4gIGlmIChsaXN0ZW5lcnMuZm4pIHtcbiAgICBpZiAoXG4gICAgICBsaXN0ZW5lcnMuZm4gPT09IGZuICYmXG4gICAgICAoIW9uY2UgfHwgbGlzdGVuZXJzLm9uY2UpICYmXG4gICAgICAoIWNvbnRleHQgfHwgbGlzdGVuZXJzLmNvbnRleHQgPT09IGNvbnRleHQpXG4gICAgKSB7XG4gICAgICBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gICAgfVxuICB9IGVsc2Uge1xuICAgIGZvciAodmFyIGkgPSAwLCBldmVudHMgPSBbXSwgbGVuZ3RoID0gbGlzdGVuZXJzLmxlbmd0aDsgaSA8IGxlbmd0aDsgaSsrKSB7XG4gICAgICBpZiAoXG4gICAgICAgIGxpc3RlbmVyc1tpXS5mbiAhPT0gZm4gfHxcbiAgICAgICAgKG9uY2UgJiYgIWxpc3RlbmVyc1tpXS5vbmNlKSB8fFxuICAgICAgICAoY29udGV4dCAmJiBsaXN0ZW5lcnNbaV0uY29udGV4dCAhPT0gY29udGV4dClcbiAgICAgICkge1xuICAgICAgICBldmVudHMucHVzaChsaXN0ZW5lcnNbaV0pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vXG4gICAgLy8gUmVzZXQgdGhlIGFycmF5LCBvciByZW1vdmUgaXQgY29tcGxldGVseSBpZiB3ZSBoYXZlIG5vIG1vcmUgbGlzdGVuZXJzLlxuICAgIC8vXG4gICAgaWYgKGV2ZW50cy5sZW5ndGgpIHRoaXMuX2V2ZW50c1tldnRdID0gZXZlbnRzLmxlbmd0aCA9PT0gMSA/IGV2ZW50c1swXSA6IGV2ZW50cztcbiAgICBlbHNlIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfVxuXG4gIHJldHVybiB0aGlzO1xufTtcblxuLyoqXG4gKiBSZW1vdmUgYWxsIGxpc3RlbmVycywgb3IgdGhvc2Ugb2YgdGhlIHNwZWNpZmllZCBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gW2V2ZW50XSBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVBbGxMaXN0ZW5lcnMgPSBmdW5jdGlvbiByZW1vdmVBbGxMaXN0ZW5lcnMoZXZlbnQpIHtcbiAgdmFyIGV2dDtcblxuICBpZiAoZXZlbnQpIHtcbiAgICBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuICAgIGlmICh0aGlzLl9ldmVudHNbZXZ0XSkgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICB9IGVsc2Uge1xuICAgIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgICB0aGlzLl9ldmVudHNDb3VudCA9IDA7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8vXG4vLyBBbGlhcyBtZXRob2RzIG5hbWVzIGJlY2F1c2UgcGVvcGxlIHJvbGwgbGlrZSB0aGF0LlxuLy9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub2ZmID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lcjtcbkV2ZW50RW1pdHRlci5wcm90b3R5cGUuYWRkTGlzdGVuZXIgPSBFdmVudEVtaXR0ZXIucHJvdG90eXBlLm9uO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBwcmVmaXguXG4vL1xuRXZlbnRFbWl0dGVyLnByZWZpeGVkID0gcHJlZml4O1xuXG4vL1xuLy8gQWxsb3cgYEV2ZW50RW1pdHRlcmAgdG8gYmUgaW1wb3J0ZWQgYXMgbW9kdWxlIG5hbWVzcGFjZS5cbi8vXG5FdmVudEVtaXR0ZXIuRXZlbnRFbWl0dGVyID0gRXZlbnRFbWl0dGVyO1xuXG4vL1xuLy8gRXhwb3NlIHRoZSBtb2R1bGUuXG4vL1xuaWYgKCd1bmRlZmluZWQnICE9PSB0eXBlb2YgbW9kdWxlKSB7XG4gIG1vZHVsZS5leHBvcnRzID0gRXZlbnRFbWl0dGVyO1xufVxuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCB7IFJhZGFyU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9SYWRhclNjZW5lJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vdWknO1xuaW1wb3J0IHsgUmFkYXJBdWRpbyB9IGZyb20gJy4vYXVkaW8nO1xuaW1wb3J0IHsgbG9hZFJlY29yZHMgfSBmcm9tICcuL3N0b3JhZ2UnO1xuaW1wb3J0IHsgR2FtZUhhbmRsZSB9IGZyb20gJy4vdHlwZXMnO1xuXG5hc3luYyBmdW5jdGlvbiBib290KCk6IFByb21pc2U8dm9pZD4ge1xuICAvLyBXYWl0IGZvciBsb2NhbCBvZmZsaW5lIGZvbnRzIHRvIGxvYWQgYmVmb3JlIGNyZWF0aW5nIFBoYXNlciBjYW52YXMgdGV4dFxuICBpZiAoZG9jdW1lbnQuZm9udHMgJiYgZG9jdW1lbnQuZm9udHMucmVhZHkpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgZG9jdW1lbnQuZm9udHMucmVhZHk7XG4gICAgfSBjYXRjaCB7XG4gICAgICAvLyBpZ25vcmUgZm9udCBsb2FkIGVycm9yc1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IGF1ZGlvID0gbmV3IFJhZGFyQXVkaW8oKTtcbiAgY29uc3QgcmVjb3JkcyA9IGF3YWl0IGxvYWRSZWNvcmRzKCk7XG4gIC8vIEZpcmUgYXVkaW8gcHJlbG9hZCBpbiBiYWNrZ3JvdW5kIHNvIGJvb3QgaXMgaW5zdGFudFxuICB2b2lkIGF1ZGlvLmluaXQoKTtcblxuICBjb25zdCByYWRhclNjZW5lID0gbmV3IFJhZGFyU2NlbmUoKTtcbiAgcmFkYXJTY2VuZS5jb25maWd1cmUoYXVkaW8sIHJlY29yZHMuaGlnaFNjb3JlLCByZWNvcmRzLmJlc3RTdHJlYWspO1xuXG4gIGNvbnN0IGNvbmZpZzogUGhhc2VyLlR5cGVzLkNvcmUuR2FtZUNvbmZpZyA9IHtcbiAgICB0eXBlOiBQaGFzZXIuQVVUTyxcbiAgICBwYXJlbnQ6ICdwaGFzZXItY29udGFpbmVyJyxcbiAgICBiYWNrZ3JvdW5kQ29sb3I6ICcjMDQwZDE4JyxcbiAgICBzY2FsZToge1xuICAgICAgbW9kZTogUGhhc2VyLlNjYWxlLlJFU0laRSxcbiAgICAgIHdpZHRoOiB3aW5kb3cuaW5uZXJXaWR0aCxcbiAgICAgIGhlaWdodDogd2luZG93LmlubmVySGVpZ2h0LFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBzY2VuZTogW3JhZGFyU2NlbmVdLFxuICB9O1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoY29uZmlnKTtcblxuICAvLyBIYW5kbGUgV2ViR0wgY29udGV4dCBsb3NzIGdyYWNlZnVsbHlcbiAgZ2FtZS5ldmVudHMub25jZSgncmVhZHknLCAoKSA9PiB7XG4gICAgY29uc3QgY2FudmFzID0gZ2FtZS5jYW52YXM7XG4gICAgaWYgKGNhbnZhcykge1xuICAgICAgY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoJ3dlYmdsY29udGV4dGxvc3QnLCAoZXZlbnQpID0+IHtcbiAgICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgY29uc3QgdWkgPSBuZXcgVUlDb250cm9sbGVyKHJhZGFyU2NlbmUsIGF1ZGlvKTtcbiAgdWkucmVuZGVyKHJhZGFyU2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpKTtcblxuICAvLyBFeHBvc2UgZGV0ZXJtaW5pc3RpYyB3aW5kb3cuZ2FtZSBoYW5kbGUgZm9yIHBsYXl0ZXN0aW5nICYgZGVidWdnaW5nXG4gIGNvbnN0IGhhbmRsZTogR2FtZUhhbmRsZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gcmFkYXJTY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgfSxcbiAgICBzaW0oc2Vjb25kczogbnVtYmVyKSB7XG4gICAgICBjb25zdCBzdGVwcyA9IE1hdGgubWF4KDEsIE1hdGgucm91bmQoc2Vjb25kcyAqIDYwKSk7XG4gICAgICBjb25zdCBkdCA9IHNlY29uZHMgLyBzdGVwcztcbiAgICAgIGZvciAobGV0IGkgPSAwOyBpIDwgc3RlcHM7IGkrKykge1xuICAgICAgICByYWRhclNjZW5lLnN0ZXBTaW0oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICByYWRhclNjZW5lLnNldFBhdXNlZCh0cnVlKTtcbiAgICB9LFxuICAgIHJlc3VtZSgpIHtcbiAgICAgIHJhZGFyU2NlbmUuc2V0UGF1c2VkKGZhbHNlKTtcbiAgICB9LFxuICAgIHN0YXJ0TWlzc2lvbigpIHtcbiAgICAgIHJhZGFyU2NlbmUuc3RhcnROZXdHYW1lKCk7XG4gICAgfSxcbiAgICBwbG90R3JpZFBvaW50KHg6IG51bWJlciwgeTogbnVtYmVyKSB7XG4gICAgICByYWRhclNjZW5lLmhhbmRsZUdyaWRUYXAoeyB4LCB5IH0pO1xuICAgIH0sXG4gICAgZmxhZ1NwZWNpYWwodHlwZTogJ25vX3NvbHV0aW9uJyB8ICdpbmZpbml0ZScpIHtcbiAgICAgIHJhZGFyU2NlbmUuZmxhZ1NwZWNpYWxDYXNlKHR5cGUpO1xuICAgIH0sXG4gIH07XG5cbiAgd2luZG93LmdhbWUgPSBoYW5kbGU7XG59XG5cbnZvaWQgYm9vdCgpO1xuIiwgImltcG9ydCBQaGFzZXIgZnJvbSAncGhhc2VyJztcbmltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnZXZlbnRlbWl0dGVyMyc7XG5pbXBvcnQge1xuICBGZWVkYmFja1N0YXRlLFxuICBHYW1lU3RhdGVTbmFwc2hvdCxcbiAgR3JpZFBvaW50LFxuICBNaXNzaW9uQ29uZmlnLFxuICBQbG90TW9kZSxcbiAgU2NyZWVuU3RhdGUsXG59IGZyb20gJy4uL3R5cGVzJztcbmltcG9ydCB7XG4gIEdSSURfTUFYLFxuICBHUklEX01JTixcbiAgTUlTU0lPTlMsXG4gIGNsaXBMaW5lVG9HcmlkLFxuICBkb2VzUGxvdHRlZExpbmVNYXRjaEVxdWF0aW9uLFxuICBwb2ludHNFcXVhbCxcbn0gZnJvbSAnLi4vbWlzc2lvbnMnO1xuaW1wb3J0IHsgUmFkYXJBdWRpbyB9IGZyb20gJy4uL2F1ZGlvJztcbmltcG9ydCB7IHNhdmVSZWNvcmRzIH0gZnJvbSAnLi4vc3RvcmFnZSc7XG5cbmludGVyZmFjZSBSYWRhckxheW91dCB7XG4gIHdpZHRoOiBudW1iZXI7XG4gIGhlaWdodDogbnVtYmVyO1xuICBjZW50ZXJYOiBudW1iZXI7XG4gIGNlbnRlclk6IG51bWJlcjtcbiAgZ3JpZFNpemU6IG51bWJlcjsgLy8gdG90YWwgcGl4ZWwgd2lkdGgvaGVpZ2h0IG9mIHRoZSBbLTYsIDZdIGdyaWRcbiAgY2VsbFNpemU6IG51bWJlcjsgLy8gcGl4ZWxzIHBlciAxIGdyaWQgdW5pdFxuICBsZWZ0OiBudW1iZXI7XG4gIHRvcDogbnVtYmVyO1xuICByaWdodDogbnVtYmVyO1xuICBib3R0b206IG51bWJlcjtcbiAgaXNQb3J0cmFpdDogYm9vbGVhbjtcbn1cblxuaW50ZXJmYWNlIFRyYWlsRWNobyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xuICBsaWZlOiBudW1iZXI7XG59XG5cbmludGVyZmFjZSBQaW5nUmluZyB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICByYWRpdXM6IG51bWJlcjtcbiAgbWF4UmFkaXVzOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG59XG5cbmNvbnN0IE1BWF9MSVZFUyA9IDQ7XG5jb25zdCBDT0xPUl9FTUVSQUxEID0gMHgxOWQ2OGU7XG5jb25zdCBDT0xPUl9BTUJFUiA9IDB4ZmZhZTJiO1xuY29uc3QgQ09MT1JfQ1lBTiA9IDB4MDBlNWZmO1xuY29uc3QgQ09MT1JfREFOR0VSID0gMHhmZjRkNWE7XG5cbmV4cG9ydCBjbGFzcyBSYWRhclNjZW5lIGV4dGVuZHMgUGhhc2VyLlNjZW5lIHtcbiAgcHVibGljIHJlYWRvbmx5IGJ1cyA9IG5ldyBFdmVudEVtaXR0ZXIoKTtcbiAgcHJpdmF0ZSBhdWRpbyE6IFJhZGFyQXVkaW87XG5cbiAgLy8gR2FtZSBzdGF0ZVxuICBwcml2YXRlIHNjcmVlbjogU2NyZWVuU3RhdGUgPSAndGl0bGUnO1xuICBwcml2YXRlIG1pc3Npb25JbmRleCA9IDA7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGhpZ2hTY29yZSA9IDA7XG4gIHByaXZhdGUgbGl2ZXMgPSBNQVhfTElWRVM7XG4gIHByaXZhdGUgc3RyZWFrID0gMDtcbiAgcHJpdmF0ZSBiZXN0U3RyZWFrID0gMDtcbiAgcHJpdmF0ZSByZXNjdWVzQ29tcGxldGVkID0gMDtcbiAgcHJpdmF0ZSB2aWN0b3J5ID0gZmFsc2U7XG4gIHByaXZhdGUgbW9kZTogUGxvdE1vZGUgPSAnYW1iZXInO1xuICBwcml2YXRlIGFtYmVyUG9pbnRzOiBHcmlkUG9pbnRbXSA9IFtdO1xuICBwcml2YXRlIGN5YW5Qb2ludHM6IEdyaWRQb2ludFtdID0gW107XG4gIHByaXZhdGUgaGludEFjdGl2ZSA9IGZhbHNlO1xuICBwcml2YXRlIGZlZWRiYWNrOiBGZWVkYmFja1N0YXRlIHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcGF1c2VkID0gZmFsc2U7XG5cbiAgLy8gUmVzb2x1dGlvbiAvIGFuaW1hdGlvbiBzdGF0ZVxuICBwcml2YXRlIHJlc29sdmluZyA9IGZhbHNlO1xuICBwcml2YXRlIHJlc29sdmVUaW1lciA9IDA7XG4gIHByaXZhdGUgcmVzb2x2ZU91dGNvbWU6ICdub25lJyB8ICdzdWNjZXNzJyB8ICdmYWlsJyA9ICdub25lJztcbiAgcHJpdmF0ZSByZXNvbHZlVGFyZ2V0R3JpZDogR3JpZFBvaW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgZmxhc2hBbHBoYSA9IDA7XG4gIHByaXZhdGUgZmxhc2hDb2xvciA9IENPTE9SX0VNRVJBTEQ7XG5cbiAgLy8gUmFkYXIgJiBlbnRpdHkga2luZW1hdGljc1xuICBwcml2YXRlIGxheW91dDogUmFkYXJMYXlvdXQgPSB7XG4gICAgd2lkdGg6IDEyODAsXG4gICAgaGVpZ2h0OiA3MjAsXG4gICAgY2VudGVyWDogNDgwLFxuICAgIGNlbnRlclk6IDM4MCxcbiAgICBncmlkU2l6ZTogNTIwLFxuICAgIGNlbGxTaXplOiA0MCxcbiAgICBsZWZ0OiAyMjAsXG4gICAgdG9wOiAxMjAsXG4gICAgcmlnaHQ6IDc0MCxcbiAgICBib3R0b206IDY0MCxcbiAgICBpc1BvcnRyYWl0OiBmYWxzZSxcbiAgfTtcbiAgcHJpdmF0ZSBzd2VlcEFuZ2xlID0gLU1hdGguUEkgLyAyO1xuICBwcml2YXRlIGhvdmVyR3JpZDogR3JpZFBvaW50IHwgbnVsbCA9IG51bGw7XG4gIHByaXZhdGUgcG9pbnRlckRvd25Qb3M6IHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfSB8IG51bGwgPSBudWxsO1xuICBwcml2YXRlIGVsYXBzZWRTZWMgPSAwO1xuXG4gIC8vIFNoaXAgbW90aW9uIHQgaW4gWzAsIDFdIGFsb25nIHRoZWlyIGNsaXBwZWQgbGluZVxuICBwcml2YXRlIGFtYmVyU2hpcFQgPSAwLjE1O1xuICBwcml2YXRlIGN5YW5TaGlwVCA9IDAuODU7XG4gIHByaXZhdGUgZWNob1NwYXduQWNjdW0gPSAwO1xuICBwcml2YXRlIGVjaG9lczogVHJhaWxFY2hvW10gPSBbXTtcbiAgcHJpdmF0ZSByaW5nczogUGluZ1JpbmdbXSA9IFtdO1xuXG4gIC8vIENob3BwZXIgc3RhdGUgaW4gZ3JpZCBjb29yZGluYXRlcyAoY2FuIGdvIHNsaWdodGx5IG91dHNpZGUgWy02LCA2XSBmb3Igc3RhbmRieSBwYWQpXG4gIHByaXZhdGUgY2hvcHBlckdyaWQgPSB7IHg6IC01LjQsIHk6IC01LjQgfTtcbiAgcHJpdmF0ZSBjaG9wcGVyU3RhcnQgPSB7IHg6IC01LjQsIHk6IC01LjQgfTtcbiAgcHJpdmF0ZSBjaG9wcGVyVGFyZ2V0ID0geyB4OiAtNS40LCB5OiAtNS40IH07XG4gIHByaXZhdGUgY2hvcHBlckZsaWdodFQgPSAxO1xuICBwcml2YXRlIGNob3BwZXJGbGlnaHREdXJhdGlvbiA9IDAuODU7XG4gIHByaXZhdGUgY2hvcHBlckhlYWRpbmcgPSAwO1xuICBwcml2YXRlIHJvdG9yQW5nbGUgPSAwO1xuXG4gIC8vIFBoYXNlciBkaXNwbGF5IG9iamVjdHNcbiAgcHJpdmF0ZSBiZ0ltYWdlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGdyaWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZHluYW1pY0dmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSByb3RvckdmeCE6IFBoYXNlci5HYW1lT2JqZWN0cy5HcmFwaGljcztcbiAgcHJpdmF0ZSBmbGFzaFJlY3QhOiBQaGFzZXIuR2FtZU9iamVjdHMuUmVjdGFuZ2xlO1xuICBwcml2YXRlIHNoaXBBbWJlciE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBzaGlwQ3lhbiE6IFBoYXNlci5HYW1lT2JqZWN0cy5JbWFnZTtcbiAgcHJpdmF0ZSBjaG9wcGVyU3ByaXRlITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGF4aXNUZXh0czogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGNvb3JkVG9vbHRpcCE6IFBoYXNlci5HYW1lT2JqZWN0cy5UZXh0O1xuICBwcml2YXRlIHJlc2l6ZUhhbmRsZXI/OiAoZ2FtZVNpemU6IFBoYXNlci5TdHJ1Y3RzLlNpemUpID0+IHZvaWQ7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgc3VwZXIoeyBrZXk6ICdSYWRhclNjZW5lJyB9KTtcbiAgfVxuXG4gIHB1YmxpYyBjb25maWd1cmUoYXVkaW86IFJhZGFyQXVkaW8sIGluaXRpYWxIaWdoU2NvcmU6IG51bWJlciwgaW5pdGlhbEJlc3RTdHJlYWs6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgICB0aGlzLmhpZ2hTY29yZSA9IGluaXRpYWxIaWdoU2NvcmU7XG4gICAgdGhpcy5iZXN0U3RyZWFrID0gaW5pdGlhbEJlc3RTdHJlYWs7XG4gIH1cblxuICBwcmVsb2FkKCk6IHZvaWQge1xuICAgIHRoaXMubG9hZC5pbWFnZSgnb2NlYW5fcmFkYXJfYmcnLCAnYXNzZXRzL2JhY2tncm91bmRzL29jZWFuX3JhZGFyX2JnLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnY2hvcHBlcicsICdhc3NldHMvc3ByaXRlcy9jaG9wcGVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hpcF9hbWJlcicsICdhc3NldHMvc3ByaXRlcy9zaGlwX2FtYmVyLnBuZycpO1xuICAgIHRoaXMubG9hZC5pbWFnZSgnc2hpcF9jeWFuJywgJ2Fzc2V0cy9zcHJpdGVzL3NoaXBfY3lhbi5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICAvLyBSZXNldCB2aXN1YWwgY29sbGVjdGlvbnMgb24gc2NlbmUgcmVzdGFydFxuICAgIHRoaXMuYXhpc1RleHRzID0gW107XG4gICAgdGhpcy5lY2hvZXMgPSBbXTtcbiAgICB0aGlzLnJpbmdzID0gW107XG4gICAgdGhpcy5yZXNvbHZpbmcgPSBmYWxzZTtcbiAgICB0aGlzLnJlc29sdmVPdXRjb21lID0gJ25vbmUnO1xuXG4gICAgdGhpcy5iZ0ltYWdlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ29jZWFuX3JhZGFyX2JnJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCgwKTtcbiAgICB0aGlzLmJnSW1hZ2Uuc2V0VGludCgweDllYzRkOCk7XG5cbiAgICB0aGlzLmdyaWRHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDIpO1xuICAgIHRoaXMuZHluYW1pY0dmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoNCk7XG5cbiAgICB0aGlzLnNoaXBBbWJlciA9IHRoaXMuYWRkLmltYWdlKDAsIDAsICdzaGlwX2FtYmVyJykuc2V0T3JpZ2luKDAuNSwgMC41KS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLnNoaXBDeWFuID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ3NoaXBfY3lhbicpLnNldE9yaWdpbigwLjUsIDAuNSkuc2V0RGVwdGgoNik7XG4gICAgdGhpcy5jaG9wcGVyU3ByaXRlID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Nob3BwZXInKS5zZXRPcmlnaW4oMC41LCAwLjUpLnNldERlcHRoKDgpO1xuICAgIHRoaXMucm90b3JHZnggPSB0aGlzLmFkZC5ncmFwaGljcygpLnNldERlcHRoKDkpO1xuXG4gICAgdGhpcy5jb29yZFRvb2x0aXAgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJygwLCAwKScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzEzcHgnLFxuICAgICAgICBjb2xvcjogJyMxOWQ2OGUnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDQsIDE1LCAyOCwgMC45MCknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDMgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCgxMilcbiAgICAgIC5zZXRWaXNpYmxlKGZhbHNlKTtcblxuICAgIHRoaXMuZmxhc2hSZWN0ID0gdGhpcy5hZGRcbiAgICAgIC5yZWN0YW5nbGUoMCwgMCwgdGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQsIENPTE9SX0VNRVJBTEQsIDApXG4gICAgICAuc2V0T3JpZ2luKDAsIDApXG4gICAgICAuc2V0RGVwdGgoMTUpO1xuXG4gICAgdGhpcy5oYW5kbGVSZXNpemUodGhpcy5zY2FsZS53aWR0aCwgdGhpcy5zY2FsZS5oZWlnaHQpO1xuXG4gICAgdGhpcy5yZXNpemVIYW5kbGVyID0gKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKSA9PiB7XG4gICAgICB0aGlzLmhhbmRsZVJlc2l6ZShnYW1lU2l6ZS53aWR0aCwgZ2FtZVNpemUuaGVpZ2h0KTtcbiAgICB9O1xuICAgIHRoaXMuc2NhbGUub24oJ3Jlc2l6ZScsIHRoaXMucmVzaXplSGFuZGxlcik7XG5cbiAgICAvLyBJbnB1dCBoYW5kbGVycyBvbiB0aGUgcmFkYXIgY2FudmFzXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcm1vdmUnLCAocG9pbnRlcjogUGhhc2VyLklucHV0LlBvaW50ZXIpID0+IHtcbiAgICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucmVzb2x2aW5nKSB7XG4gICAgICAgIHRoaXMuaG92ZXJHcmlkID0gbnVsbDtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgdGhpcy5ob3ZlckdyaWQgPSB0aGlzLnNjcmVlblRvR3JpZChwb2ludGVyLngsIHBvaW50ZXIueSk7XG4gICAgfSk7XG5cbiAgICB0aGlzLmlucHV0Lm9uKCdwb2ludGVyZG93bicsIChwb2ludGVyOiBQaGFzZXIuSW5wdXQuUG9pbnRlcikgPT4ge1xuICAgICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5yZXNvbHZpbmcpIHJldHVybjtcbiAgICAgIHRoaXMucG9pbnRlckRvd25Qb3MgPSB7IHg6IHBvaW50ZXIueCwgeTogcG9pbnRlci55IH07XG4gICAgICBjb25zdCBzbmFwcGVkID0gdGhpcy5zY3JlZW5Ub0dyaWQocG9pbnRlci54LCBwb2ludGVyLnkpO1xuICAgICAgdGhpcy5ob3ZlckdyaWQgPSBzbmFwcGVkO1xuICAgIH0pO1xuXG4gICAgdGhpcy5pbnB1dC5vbigncG9pbnRlcnVwJywgKHBvaW50ZXI6IFBoYXNlci5JbnB1dC5Qb2ludGVyKSA9PiB7XG4gICAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnJlc29sdmluZykgcmV0dXJuO1xuICAgICAgY29uc3QgZG93biA9IHRoaXMucG9pbnRlckRvd25Qb3M7XG4gICAgICB0aGlzLnBvaW50ZXJEb3duUG9zID0gbnVsbDtcbiAgICAgIGlmIChkb3duICYmIE1hdGguaHlwb3QocG9pbnRlci54IC0gZG93bi54LCBwb2ludGVyLnkgLSBkb3duLnkpID4gMjgpIHtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc25hcHBlZCA9IHRoaXMuc2NyZWVuVG9HcmlkKHBvaW50ZXIueCwgcG9pbnRlci55KTtcbiAgICAgIGlmIChzbmFwcGVkKSB7XG4gICAgICAgIHRoaXMuaGFuZGxlR3JpZFRhcChzbmFwcGVkKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgaWYgKHRoaXMucmVzaXplSGFuZGxlcikge1xuICAgICAgICB0aGlzLnNjYWxlLm9mZigncmVzaXplJywgdGhpcy5yZXNpemVIYW5kbGVyKTtcbiAgICAgICAgdGhpcy5yZXNpemVIYW5kbGVyID0gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICB0aGlzLnJlbmRlckR5bmFtaWNGcmFtZSgpO1xuICB9XG5cbiAgcHVibGljIGdldEN1cnJlbnRNaXNzaW9uKCk6IE1pc3Npb25Db25maWcge1xuICAgIHJldHVybiBNSVNTSU9OU1tNYXRoLm1pbih0aGlzLm1pc3Npb25JbmRleCwgTUlTU0lPTlMubGVuZ3RoIC0gMSldO1xuICB9XG5cbiAgcHVibGljIGdldFN0YXRlU25hcHNob3QoKTogR2FtZVN0YXRlU25hcHNob3Qge1xuICAgIGNvbnN0IG0gPSB0aGlzLmdldEN1cnJlbnRNaXNzaW9uKCk7XG4gICAgcmV0dXJuIHtcbiAgICAgIHNjcmVlbjogdGhpcy5zY3JlZW4sXG4gICAgICBtaXNzaW9uSW5kZXg6IHRoaXMubWlzc2lvbkluZGV4LFxuICAgICAgbWlzc2lvbkNvdW50OiBNSVNTSU9OUy5sZW5ndGgsXG4gICAgICBtaXNzaW9uQ29kZW5hbWU6IG0uY29kZW5hbWUsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGhpZ2hTY29yZTogdGhpcy5oaWdoU2NvcmUsXG4gICAgICBsaXZlczogdGhpcy5saXZlcyxcbiAgICAgIG1heExpdmVzOiBNQVhfTElWRVMsXG4gICAgICBzdHJlYWs6IHRoaXMuc3RyZWFrLFxuICAgICAgYmVzdFN0cmVhazogdGhpcy5iZXN0U3RyZWFrLFxuICAgICAgcmVzY3Vlc0NvbXBsZXRlZDogdGhpcy5yZXNjdWVzQ29tcGxldGVkLFxuICAgICAgdmljdG9yeTogdGhpcy52aWN0b3J5LFxuICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgYW1iZXJQb2ludHM6IHRoaXMuYW1iZXJQb2ludHMubWFwKChwKSA9PiAoeyAuLi5wIH0pKSxcbiAgICAgIGN5YW5Qb2ludHM6IHRoaXMuY3lhblBvaW50cy5tYXAoKHApID0+ICh7IC4uLnAgfSkpLFxuICAgICAgYW1iZXJFcXVhdGlvbjogbS5hbWJlci5kaXNwbGF5LFxuICAgICAgY3lhbkVxdWF0aW9uOiBtLmN5YW4uZGlzcGxheSxcbiAgICAgIGhpbnRBY3RpdmU6IHRoaXMuaGludEFjdGl2ZSxcbiAgICAgIHJlc29sdmluZzogdGhpcy5yZXNvbHZpbmcsXG4gICAgICBmZWVkYmFjazogdGhpcy5mZWVkYmFjayA/IHsgLi4udGhpcy5mZWVkYmFjayB9IDogbnVsbCxcbiAgICAgIHBsYXllcjoge1xuICAgICAgICB4OiBNYXRoLnJvdW5kKHRoaXMuY2hvcHBlckdyaWQueCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIHk6IE1hdGgucm91bmQodGhpcy5jaG9wcGVyR3JpZC55ICogMTAwKSAvIDEwMCxcbiAgICAgICAgbW9kZTogdGhpcy5tb2RlLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBlbWl0U3RhdGUoKTogdm9pZCB7XG4gICAgdGhpcy5idXMuZW1pdCgnc3RhdGUnLCB0aGlzLmdldFN0YXRlU25hcHNob3QoKSk7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIFB1YmxpYyBHYW1lIEFjdGlvbnMgLS0tLS0tLS0tLVxuXG4gIHB1YmxpYyBzdGFydE5ld0dhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5UGluZygpO1xuICAgIHRoaXMuc2NyZWVuID0gJ3BsYXlpbmcnO1xuICAgIHRoaXMubWlzc2lvbkluZGV4ID0gMDtcbiAgICB0aGlzLnNjb3JlID0gMDtcbiAgICB0aGlzLmxpdmVzID0gTUFYX0xJVkVTO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLnJlc2N1ZXNDb21wbGV0ZWQgPSAwO1xuICAgIHRoaXMudmljdG9yeSA9IGZhbHNlO1xuICAgIHRoaXMuc2V0dXBNaXNzaW9uKDApO1xuICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gIH1cblxuICBwcml2YXRlIHNldHVwTWlzc2lvbihpbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5taXNzaW9uSW5kZXggPSBpbmRleDtcbiAgICB0aGlzLm1vZGUgPSAnYW1iZXInO1xuICAgIHRoaXMuYW1iZXJQb2ludHMgPSBbXTtcbiAgICB0aGlzLmN5YW5Qb2ludHMgPSBbXTtcbiAgICB0aGlzLmhpbnRBY3RpdmUgPSBmYWxzZTtcbiAgICB0aGlzLnJlc29sdmluZyA9IGZhbHNlO1xuICAgIHRoaXMucmVzb2x2ZU91dGNvbWUgPSAnbm9uZSc7XG4gICAgdGhpcy5yZXNvbHZlVGFyZ2V0R3JpZCA9IG51bGw7XG4gICAgdGhpcy5yZXNvbHZlVGltZXIgPSAwO1xuICAgIHRoaXMuZmVlZGJhY2sgPSBudWxsO1xuICAgIHRoaXMuZWNob2VzID0gW107XG4gICAgdGhpcy5yaW5ncyA9IFtdO1xuICAgIHRoaXMuYW1iZXJTaGlwVCA9IDAuMTI7XG4gICAgdGhpcy5jeWFuU2hpcFQgPSAwLjg4O1xuICAgIHRoaXMucmVzZXRDaG9wcGVyVG9QYWQoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzZXRDaG9wcGVyVG9QYWQoKTogdm9pZCB7XG4gICAgdGhpcy5jaG9wcGVyR3JpZCA9IHsgeDogLTUuMzUsIHk6IC01LjM1IH07XG4gICAgdGhpcy5jaG9wcGVyU3RhcnQgPSB7IHg6IC01LjM1LCB5OiAtNS4zNSB9O1xuICAgIHRoaXMuY2hvcHBlclRhcmdldCA9IHsgeDogLTUuMzUsIHk6IC01LjM1IH07XG4gICAgdGhpcy5jaG9wcGVyRmxpZ2h0VCA9IDE7XG4gICAgdGhpcy5jaG9wcGVySGVhZGluZyA9IC1NYXRoLlBJIC8gNDtcbiAgfVxuXG4gIHB1YmxpYyBzZWxlY3RNb2RlKG5leHRNb2RlOiBQbG90TW9kZSk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucmVzb2x2aW5nKSByZXR1cm47XG4gICAgaWYgKG5leHRNb2RlID09PSAnZGlzcGF0Y2gnICYmICh0aGlzLmFtYmVyUG9pbnRzLmxlbmd0aCA8IDIgfHwgdGhpcy5jeWFuUG9pbnRzLmxlbmd0aCA8IDIpKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAgICB0ZXh0OiAnUGxvdCBib3RoIEFtYmVyIGFuZCBDeWFuIHRyYWNrcyBmaXJzdCBiZWZvcmUgZGlzcGF0Y2hpbmcuJyxcbiAgICAgICAga2luZDogJ2luZm8nLFxuICAgICAgfTtcbiAgICAgIHRoaXMuYXVkaW8/LnBsYXlFcnJvcigpO1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5tb2RlID0gbmV4dE1vZGU7XG4gICAgdGhpcy5hdWRpbz8ucGxheUNsaWNrKCk7XG4gICAgaWYgKG5leHRNb2RlID09PSAnYW1iZXInICYmIHRoaXMuYW1iZXJQb2ludHMubGVuZ3RoID09PSAyKSB7XG4gICAgICB0aGlzLmFtYmVyUG9pbnRzID0gW107XG4gICAgfSBlbHNlIGlmIChuZXh0TW9kZSA9PT0gJ2N5YW4nICYmIHRoaXMuY3lhblBvaW50cy5sZW5ndGggPT09IDIpIHtcbiAgICAgIHRoaXMuY3lhblBvaW50cyA9IFtdO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHVuZG9Qb2ludCgpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnJlc29sdmluZykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygpO1xuICAgIGlmICh0aGlzLm1vZGUgPT09ICdkaXNwYXRjaCcpIHtcbiAgICAgIHRoaXMuY3lhblBvaW50cy5wb3AoKTtcbiAgICAgIHRoaXMubW9kZSA9ICdjeWFuJztcbiAgICB9IGVsc2UgaWYgKHRoaXMubW9kZSA9PT0gJ2N5YW4nKSB7XG4gICAgICBpZiAodGhpcy5jeWFuUG9pbnRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5jeWFuUG9pbnRzLnBvcCgpO1xuICAgICAgfSBlbHNlIGlmICh0aGlzLmFtYmVyUG9pbnRzLmxlbmd0aCA+IDApIHtcbiAgICAgICAgdGhpcy5hbWJlclBvaW50cy5wb3AoKTtcbiAgICAgICAgdGhpcy5tb2RlID0gJ2FtYmVyJztcbiAgICAgIH1cbiAgICB9IGVsc2UgaWYgKHRoaXMuYW1iZXJQb2ludHMubGVuZ3RoID4gMCkge1xuICAgICAgdGhpcy5hbWJlclBvaW50cy5wb3AoKTtcbiAgICB9XG4gICAgdGhpcy5mZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBjbGVhckN1cnJlbnQoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuc2NyZWVuICE9PSAncGxheWluZycgfHwgdGhpcy5yZXNvbHZpbmcpIHJldHVybjtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5Q2xpY2soKTtcbiAgICBpZiAodGhpcy5tb2RlID09PSAnYW1iZXInKSB7XG4gICAgICB0aGlzLmFtYmVyUG9pbnRzID0gW107XG4gICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdjeWFuJykge1xuICAgICAgdGhpcy5jeWFuUG9pbnRzID0gW107XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuYW1iZXJQb2ludHMgPSBbXTtcbiAgICAgIHRoaXMuY3lhblBvaW50cyA9IFtdO1xuICAgICAgdGhpcy5tb2RlID0gJ2FtYmVyJztcbiAgICB9XG4gICAgdGhpcy5mZWVkYmFjayA9IG51bGw7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyB0b2dnbGVIaW50KCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucmVzb2x2aW5nKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8ucGxheUNsaWNrKCk7XG4gICAgdGhpcy5oaW50QWN0aXZlID0gIXRoaXMuaGludEFjdGl2ZTtcbiAgICBpZiAodGhpcy5oaW50QWN0aXZlKSB7XG4gICAgICBjb25zdCBtID0gdGhpcy5nZXRDdXJyZW50TWlzc2lvbigpO1xuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2FtYmVyJykge1xuICAgICAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAgICAgIHRleHQ6IGBISU5UIChBbHBoYSk6IFN0YXJ0IGF0IHktaW50ZXJjZXB0ICgwLCAke20uYW1iZXIueUludGVyY2VwdH0pLCBzbG9wZSA9ICR7bS5hbWJlci5zbG9wZVRleHR9LmAsXG4gICAgICAgICAga2luZDogJ2luZm8nLFxuICAgICAgICB9O1xuICAgICAgfSBlbHNlIGlmICh0aGlzLm1vZGUgPT09ICdjeWFuJykge1xuICAgICAgICB0aGlzLmZlZWRiYWNrID0ge1xuICAgICAgICAgIHRleHQ6IGBISU5UIChCcmF2byk6IFN0YXJ0IGF0IHktaW50ZXJjZXB0ICgwLCAke20uY3lhbi55SW50ZXJjZXB0fSksIHNsb3BlID0gJHttLmN5YW4uc2xvcGVUZXh0fS5gLFxuICAgICAgICAgIGtpbmQ6ICdpbmZvJyxcbiAgICAgICAgfTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2sgPSB7XG4gICAgICAgICAgdGV4dDogJ0hJTlQ6IFRhcCB3aGVyZSB0aGUgdHdvIHRyYWNrcyBjcm9zcyBcdTIwMTQgb3IgZmxhZyBQYXJhbGxlbCAvIFNhbWUgTGluZS4nLFxuICAgICAgICAgIGtpbmQ6ICdpbmZvJyxcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICB9XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBoYW5kbGVHcmlkVGFwKHB0OiBHcmlkUG9pbnQpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5zY3JlZW4gIT09ICdwbGF5aW5nJyB8fCB0aGlzLnJlc29sdmluZykgcmV0dXJuO1xuICAgIHRoaXMuYXVkaW8/LnVubG9ja0FuZFN0YXJ0QmdtKCk7XG5cbiAgICBpZiAodGhpcy5tb2RlID09PSAnYW1iZXInKSB7XG4gICAgICBpZiAodGhpcy5hbWJlclBvaW50cy5sZW5ndGggPT09IDEgJiYgcG9pbnRzRXF1YWwodGhpcy5hbWJlclBvaW50c1swXSwgcHQpKSB7XG4gICAgICAgIHRoaXMuYW1iZXJQb2ludHMgPSBbXTtcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheUNsaWNrKCk7XG4gICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLmFtYmVyUG9pbnRzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIHRoaXMuYW1iZXJQb2ludHMgPSBbcHRdO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5Q2xpY2soKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMuYW1iZXJQb2ludHMucHVzaChwdCk7XG4gICAgICAgIHRoaXMuc3Bhd25QaW5nKHB0LCBDT0xPUl9BTUJFUik7XG4gICAgICAgIGlmICh0aGlzLmFtYmVyUG9pbnRzLmxlbmd0aCA9PT0gMikge1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlMb2NrKCk7XG4gICAgICAgICAgdGhpcy5mZWVkYmFjayA9IG51bGw7XG4gICAgICAgICAgdGhpcy5tb2RlID0gdGhpcy5jeWFuUG9pbnRzLmxlbmd0aCA8IDIgPyAnY3lhbicgOiAnZGlzcGF0Y2gnO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygpO1xuICAgICAgICB9XG4gICAgICB9XG4gICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGlmICh0aGlzLm1vZGUgPT09ICdjeWFuJykge1xuICAgICAgaWYgKHRoaXMuY3lhblBvaW50cy5sZW5ndGggPT09IDEgJiYgcG9pbnRzRXF1YWwodGhpcy5jeWFuUG9pbnRzWzBdLCBwdCkpIHtcbiAgICAgICAgdGhpcy5jeWFuUG9pbnRzID0gW107XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygpO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jeWFuUG9pbnRzLmxlbmd0aCA+PSAyKSB7XG4gICAgICAgIHRoaXMuY3lhblBvaW50cyA9IFtwdF07XG4gICAgICAgIHRoaXMuYXVkaW8/LnBsYXlDbGljaygpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5jeWFuUG9pbnRzLnB1c2gocHQpO1xuICAgICAgICB0aGlzLnNwYXduUGluZyhwdCwgQ09MT1JfQ1lBTik7XG4gICAgICAgIGlmICh0aGlzLmN5YW5Qb2ludHMubGVuZ3RoID09PSAyKSB7XG4gICAgICAgICAgdGhpcy5hdWRpbz8ucGxheUxvY2soKTtcbiAgICAgICAgICB0aGlzLmZlZWRiYWNrID0gbnVsbDtcbiAgICAgICAgICB0aGlzLm1vZGUgPSB0aGlzLmFtYmVyUG9pbnRzLmxlbmd0aCA8IDIgPyAnYW1iZXInIDogJ2Rpc3BhdGNoJztcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5Q2xpY2soKTtcbiAgICAgICAgfVxuICAgICAgfVxuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBEaXNwYXRjaCBtb2RlOiB2ZXJpZnkgYm90aCBwbG90dGVkIHRyYWNrcyArIHRhcHBlZCBpbnRlcnNlY3Rpb24gY29vcmRpbmF0ZVxuICAgIHRoaXMuZXZhbHVhdGVEaXNwYXRjaCh7IGtpbmQ6ICdwb2ludCcsIHB0IH0pO1xuICB9XG5cbiAgcHVibGljIGZsYWdTcGVjaWFsQ2FzZShzcGVjaWFsOiAnbm9fc29sdXRpb24nIHwgJ2luZmluaXRlJyk6IHZvaWQge1xuICAgIGlmICh0aGlzLnNjcmVlbiAhPT0gJ3BsYXlpbmcnIHx8IHRoaXMucmVzb2x2aW5nKSByZXR1cm47XG4gICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICBpZiAodGhpcy5hbWJlclBvaW50cy5sZW5ndGggPCAyIHx8IHRoaXMuY3lhblBvaW50cy5sZW5ndGggPCAyKSB7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5RXJyb3IoKTtcbiAgICAgIHRoaXMuZmVlZGJhY2sgPSB7XG4gICAgICAgIHRleHQ6ICdQbG90IGJvdGggQW1iZXIgYW5kIEN5YW4gbGluZXMgb24gdGhlIHJhZGFyIGJlZm9yZSBmbGFnZ2luZyBzcGVjaWFsIHJvdXRlcyEnLFxuICAgICAgICBraW5kOiAnaW5mbycsXG4gICAgICB9O1xuICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdGhpcy5ldmFsdWF0ZURpc3BhdGNoKHsga2luZDogJ3NwZWNpYWwnLCBzcGVjaWFsIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBldmFsdWF0ZURpc3BhdGNoKFxuICAgIGF0dGVtcHQ6IHsga2luZDogJ3BvaW50JzsgcHQ6IEdyaWRQb2ludCB9IHwgeyBraW5kOiAnc3BlY2lhbCc7IHNwZWNpYWw6ICdub19zb2x1dGlvbicgfCAnaW5maW5pdGUnIH1cbiAgKTogdm9pZCB7XG4gICAgY29uc3QgbWlzc2lvbiA9IHRoaXMuZ2V0Q3VycmVudE1pc3Npb24oKTtcbiAgICBjb25zdCBhbWJlclZhbGlkID0gZG9lc1Bsb3R0ZWRMaW5lTWF0Y2hFcXVhdGlvbih0aGlzLmFtYmVyUG9pbnRzLCBtaXNzaW9uLmFtYmVyKTtcbiAgICBjb25zdCBjeWFuVmFsaWQgPSBkb2VzUGxvdHRlZExpbmVNYXRjaEVxdWF0aW9uKHRoaXMuY3lhblBvaW50cywgbWlzc2lvbi5jeWFuKTtcblxuICAgIGlmICghYW1iZXJWYWxpZCB8fCAhY3lhblZhbGlkKSB7XG4gICAgICBjb25zdCB0YXJnZXRQdCA9XG4gICAgICAgIGF0dGVtcHQua2luZCA9PT0gJ3BvaW50J1xuICAgICAgICAgID8gYXR0ZW1wdC5wdFxuICAgICAgICAgIDogeyB4OiAwLCB5OiAwIH07XG4gICAgICBsZXQgbXNnID0gJyc7XG4gICAgICBpZiAoIWFtYmVyVmFsaWQgJiYgIWN5YW5WYWxpZCkge1xuICAgICAgICBtc2cgPSBgQm90aCB0cmFja3MgYXJlIG9mZi1jb3Vyc2UhIENoZWNrIEFscGhhICgke21pc3Npb24uYW1iZXIuZGlzcGxheX0pIGFuZCBCcmF2byAoJHttaXNzaW9uLmN5YW4uZGlzcGxheX0pLmA7XG4gICAgICB9IGVsc2UgaWYgKCFhbWJlclZhbGlkKSB7XG4gICAgICAgIG1zZyA9IGBBbHBoYSAoQW1iZXIpIHRyYWNrIGlzIG9mZi1jb3Vyc2UhIENoZWNrICR7bWlzc2lvbi5hbWJlci5kaXNwbGF5fSAoeS1pbnQ6ICR7bWlzc2lvbi5hbWJlci55SW50ZXJjZXB0fSkuYDtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIG1zZyA9IGBCcmF2byAoQ3lhbikgdHJhY2sgaXMgb2ZmLWNvdXJzZSEgQ2hlY2sgJHttaXNzaW9uLmN5YW4uZGlzcGxheX0gKHktaW50OiAke21pc3Npb24uY3lhbi55SW50ZXJjZXB0fSkuYDtcbiAgICAgIH1cbiAgICAgIHRoaXMudHJpZ2dlckZhaWx1cmUodGFyZ2V0UHQsIG1zZywgIWFtYmVyVmFsaWQgPyAnYW1iZXInIDogJ2N5YW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICAvLyBCb3RoIHBsb3R0ZWQgbGluZXMgYXJlIG1hdGhlbWF0aWNhbGx5IGFjY3VyYXRlISBOb3cgY2hlY2sgdGhlIGludGVyY2VwdCAvIHNwZWNpYWwgZmxhZy5cbiAgICBpZiAoYXR0ZW1wdC5raW5kID09PSAncG9pbnQnKSB7XG4gICAgICBpZiAoXG4gICAgICAgIG1pc3Npb24uc29sdXRpb25UeXBlID09PSAndW5pcXVlJyAmJlxuICAgICAgICBtaXNzaW9uLmludGVyc2VjdGlvbiAmJlxuICAgICAgICBwb2ludHNFcXVhbChhdHRlbXB0LnB0LCBtaXNzaW9uLmludGVyc2VjdGlvbilcbiAgICAgICkge1xuICAgICAgICB0aGlzLnRyaWdnZXJTdWNjZXNzKFxuICAgICAgICAgIGF0dGVtcHQucHQsXG4gICAgICAgICAgYElOVEVSQ0VQVCBDT05GSVJNRUQgQVQgKCR7YXR0ZW1wdC5wdC54fSwgJHthdHRlbXB0LnB0Lnl9KSEgUmVzY3VlIGNvbXBsZXRlLmBcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAobWlzc2lvbi5zb2x1dGlvblR5cGUgPT09ICdub19zb2x1dGlvbicpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyRmFpbHVyZShcbiAgICAgICAgICBhdHRlbXB0LnB0LFxuICAgICAgICAgICdDaG9wcGVyIG92ZXIgZW1wdHkgb2NlYW4hIFRoZXNlIHRyYWNrcyBhcmUgcGFyYWxsZWwgXHUyMDE0IHVzZSBOTyBTT0xVVElPTi4nLFxuICAgICAgICAgICdkaXNwYXRjaCdcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAobWlzc2lvbi5zb2x1dGlvblR5cGUgPT09ICdpbmZpbml0ZScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyRmFpbHVyZShcbiAgICAgICAgICBhdHRlbXB0LnB0LFxuICAgICAgICAgICdCb3RoIHNoaXBzIHNoYXJlIHRoZSBleGFjdCBzYW1lIGxpbmUhIFVzZSBJTkZJTklURUxZIE1BTlkuJyxcbiAgICAgICAgICAnZGlzcGF0Y2gnXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnRyaWdnZXJGYWlsdXJlKFxuICAgICAgICAgIGF0dGVtcHQucHQsXG4gICAgICAgICAgYENob3BwZXIgZHJpZnRlZCBvdmVyIGVtcHR5IG9jZWFuIGF0ICgke2F0dGVtcHQucHQueH0sICR7YXR0ZW1wdC5wdC55fSkhIFRhcCB3aGVyZSBib3RoIGxpbmVzIGNyb3NzLmAsXG4gICAgICAgICAgJ2Rpc3BhdGNoJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIC8vIFNwZWNpYWwgZmxhZyBhdHRlbXB0XG4gICAgaWYgKGF0dGVtcHQuc3BlY2lhbCA9PT0gJ25vX3NvbHV0aW9uJykge1xuICAgICAgaWYgKG1pc3Npb24uc29sdXRpb25UeXBlID09PSAnbm9fc29sdXRpb24nKSB7XG4gICAgICAgIHRoaXMudHJpZ2dlclN1Y2Nlc3MoXG4gICAgICAgICAgeyB4OiAwLCB5OiAwIH0sXG4gICAgICAgICAgJ1BBUkFMTEVMIFJPVVRFUyBWRVJJRklFRCBcdTIwMTQgTm8gaW50ZXJzZWN0aW9uIGV4aXN0cy4gVmVzc2VscyBjbGVhcmVkISdcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSBpZiAobWlzc2lvbi5zb2x1dGlvblR5cGUgPT09ICdpbmZpbml0ZScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyRmFpbHVyZShcbiAgICAgICAgICB7IHg6IDAsIHk6IDAgfSxcbiAgICAgICAgICAnTGluZXMgb3ZlcmxhcCBjb21wbGV0ZWx5LCBub3QgcGFyYWxsZWwhIFVzZSBJTkZJTklURUxZIE1BTlkuJyxcbiAgICAgICAgICAnZGlzcGF0Y2gnXG4gICAgICAgICk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLnRyaWdnZXJGYWlsdXJlKFxuICAgICAgICAgIHsgeDogMCwgeTogMCB9LFxuICAgICAgICAgICdUaGVzZSB0cmFja3MgRE8gaW50ZXJzZWN0ISBUYXAgdGhlaXIgY3Jvc3NpbmcgcG9pbnQgb24gdGhlIHJhZGFyLicsXG4gICAgICAgICAgJ2Rpc3BhdGNoJ1xuICAgICAgICApO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICBpZiAobWlzc2lvbi5zb2x1dGlvblR5cGUgPT09ICdpbmZpbml0ZScpIHtcbiAgICAgICAgdGhpcy50cmlnZ2VyU3VjY2VzcyhcbiAgICAgICAgICB7IHg6IDAsIHk6IG1pc3Npb24uYW1iZXIueUludGVyY2VwdCB9LFxuICAgICAgICAgICdDT0lOQ0lERU5UIFJPVVRFUyBWRVJJRklFRCBcdTIwMTQgSW5maW5pdGVseSBtYW55IGludGVyY2VwdCBwb2ludHMhJ1xuICAgICAgICApO1xuICAgICAgfSBlbHNlIGlmIChtaXNzaW9uLnNvbHV0aW9uVHlwZSA9PT0gJ25vX3NvbHV0aW9uJykge1xuICAgICAgICB0aGlzLnRyaWdnZXJGYWlsdXJlKFxuICAgICAgICAgIHsgeDogMCwgeTogMCB9LFxuICAgICAgICAgICdMaW5lcyBhcmUgcGFyYWxsZWwgYW5kIG5ldmVyIG1lZXQhIFVzZSBOTyBTT0xVVElPTi4nLFxuICAgICAgICAgICdkaXNwYXRjaCdcbiAgICAgICAgKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMudHJpZ2dlckZhaWx1cmUoXG4gICAgICAgICAgeyB4OiAwLCB5OiAwIH0sXG4gICAgICAgICAgJ1RoZXNlIHRyYWNrcyBjcm9zcyBhdCBhIHNpbmdsZSBwb2ludCEgVGFwIHRoZWlyICh4LCB5KSBpbnRlcnNlY3Rpb24uJyxcbiAgICAgICAgICAnZGlzcGF0Y2gnXG4gICAgICAgICk7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyU3VjY2Vzcyh0YXJnZXRHcmlkOiBHcmlkUG9pbnQsIG1lc3NhZ2U6IHN0cmluZyk6IHZvaWQge1xuICAgIHRoaXMucmVzb2x2aW5nID0gdHJ1ZTtcbiAgICB0aGlzLnJlc29sdmVPdXRjb21lID0gJ3N1Y2Nlc3MnO1xuICAgIHRoaXMucmVzb2x2ZVRpbWVyID0gMS42NTtcbiAgICB0aGlzLnJlc29sdmVUYXJnZXRHcmlkID0gdGFyZ2V0R3JpZDtcblxuICAgIHRoaXMuc3RyZWFrICs9IDE7XG4gICAgdGhpcy5yZXNjdWVzQ29tcGxldGVkICs9IDE7XG4gICAgY29uc3QgZWFybmVkID0gMTAwICsgTWF0aC5taW4odGhpcy5zdHJlYWsgLSAxLCA1KSAqIDI1O1xuICAgIHRoaXMuc2NvcmUgKz0gZWFybmVkO1xuICAgIGlmICh0aGlzLnNjb3JlID4gdGhpcy5oaWdoU2NvcmUpIHRoaXMuaGlnaFNjb3JlID0gdGhpcy5zY29yZTtcbiAgICBpZiAodGhpcy5zdHJlYWsgPiB0aGlzLmJlc3RTdHJlYWspIHRoaXMuYmVzdFN0cmVhayA9IHRoaXMuc3RyZWFrO1xuICAgIHZvaWQgc2F2ZVJlY29yZHMoeyBoaWdoU2NvcmU6IHRoaXMuaGlnaFNjb3JlLCBiZXN0U3RyZWFrOiB0aGlzLmJlc3RTdHJlYWsgfSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrID0geyB0ZXh0OiBgJHttZXNzYWdlfSAoKyR7ZWFybmVkfSlgLCBraW5kOiAnc3VjY2VzcycgfTtcbiAgICB0aGlzLmxhdW5jaENob3BwZXJUbyh0YXJnZXRHcmlkLCAwLjcyKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5RGlzcGF0Y2goKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5UmVzY3VlKCk7XG4gICAgdGhpcy5mbGFzaENvbG9yID0gQ09MT1JfRU1FUkFMRDtcbiAgICB0aGlzLmZsYXNoQWxwaGEgPSAwLjI4O1xuICAgIHRoaXMuc3Bhd25QaW5nKHRhcmdldEdyaWQsIENPTE9SX0VNRVJBTEQpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoMTgpO1xuICAgIH1cbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyRmFpbHVyZSh0YXJnZXRHcmlkOiBHcmlkUG9pbnQsIG1lc3NhZ2U6IHN0cmluZywgbmV4dE1vZGVBZnRlcjogUGxvdE1vZGUpOiB2b2lkIHtcbiAgICB0aGlzLnJlc29sdmluZyA9IHRydWU7XG4gICAgdGhpcy5yZXNvbHZlT3V0Y29tZSA9ICdmYWlsJztcbiAgICB0aGlzLnJlc29sdmVUaW1lciA9IDEuMzU7XG4gICAgdGhpcy5yZXNvbHZlVGFyZ2V0R3JpZCA9IHRhcmdldEdyaWQ7XG5cbiAgICB0aGlzLmxpdmVzID0gTWF0aC5tYXgoMCwgdGhpcy5saXZlcyAtIDEpO1xuICAgIHRoaXMuc3RyZWFrID0gMDtcbiAgICB0aGlzLmZlZWRiYWNrID0geyB0ZXh0OiBtZXNzYWdlLCBraW5kOiAnZXJyb3InIH07XG5cbiAgICAvLyBDaG9wcGVyIGRyaWZ0cyBzbGlnaHRseSBvZmYtY291cnNlIG92ZXIgZW1wdHkgb2NlYW5cbiAgICBjb25zdCBkcmlmdFRhcmdldCA9IHtcbiAgICAgIHg6IE1hdGgubWF4KEdSSURfTUlOICsgMC41LCBNYXRoLm1pbihHUklEX01BWCAtIDAuNSwgdGFyZ2V0R3JpZC54ICsgMC40NSkpLFxuICAgICAgeTogTWF0aC5tYXgoR1JJRF9NSU4gKyAwLjUsIE1hdGgubWluKEdSSURfTUFYIC0gMC41LCB0YXJnZXRHcmlkLnkgLSAwLjM1KSksXG4gICAgfTtcbiAgICB0aGlzLmxhdW5jaENob3BwZXJUbyhkcmlmdFRhcmdldCwgMC43KTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5RXJyb3IoKTtcbiAgICB0aGlzLmZsYXNoQ29sb3IgPSBDT0xPUl9EQU5HRVI7XG4gICAgdGhpcy5mbGFzaEFscGhhID0gMC4yNDtcbiAgICB0aGlzLnNwYXduUGluZyh0YXJnZXRHcmlkLCBDT0xPUl9EQU5HRVIpO1xuICAgIGlmICh0eXBlb2YgbmF2aWdhdG9yICE9PSAndW5kZWZpbmVkJyAmJiBuYXZpZ2F0b3IudmlicmF0ZSkge1xuICAgICAgbmF2aWdhdG9yLnZpYnJhdGUoWzIwLCA0MCwgMjBdKTtcbiAgICB9XG5cbiAgICAvLyBQcmVwYXJlIG1vZGUgdG8gcmV0dXJuIHRvIGFmdGVyIGVycm9yIGJlYXRcbiAgICB0aGlzLm1vZGUgPSBuZXh0TW9kZUFmdGVyO1xuICAgIGlmIChuZXh0TW9kZUFmdGVyID09PSAnYW1iZXInKSB0aGlzLmFtYmVyUG9pbnRzID0gW107XG4gICAgaWYgKG5leHRNb2RlQWZ0ZXIgPT09ICdjeWFuJykgdGhpcy5jeWFuUG9pbnRzID0gW107XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgbGF1bmNoQ2hvcHBlclRvKHRhcmdldDogR3JpZFBvaW50LCBkdXJhdGlvbjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5jaG9wcGVyU3RhcnQgPSB7IC4uLnRoaXMuY2hvcHBlckdyaWQgfTtcbiAgICB0aGlzLmNob3BwZXJUYXJnZXQgPSB7IC4uLnRhcmdldCB9O1xuICAgIHRoaXMuY2hvcHBlckZsaWdodFQgPSAwO1xuICAgIHRoaXMuY2hvcHBlckZsaWdodER1cmF0aW9uID0gZHVyYXRpb247XG4gICAgY29uc3Qgc3RhcnRQeCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHRoaXMuY2hvcHBlclN0YXJ0LngsIHRoaXMuY2hvcHBlclN0YXJ0LnkpO1xuICAgIGNvbnN0IGVuZFB4ID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5jaG9wcGVyVGFyZ2V0LngsIHRoaXMuY2hvcHBlclRhcmdldC55KTtcbiAgICBpZiAoTWF0aC5oeXBvdChlbmRQeC54IC0gc3RhcnRQeC54LCBlbmRQeC55IC0gc3RhcnRQeC55KSA+IDQpIHtcbiAgICAgIHRoaXMuY2hvcHBlckhlYWRpbmcgPSBNYXRoLmF0YW4yKGVuZFB4LnkgLSBzdGFydFB4LnksIGVuZFB4LnggLSBzdGFydFB4LngpICsgTWF0aC5QSSAvIDI7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBpbmcocHQ6IEdyaWRQb2ludCwgY29sb3I6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IHB4ID0gdGhpcy5ncmlkVG9TY3JlZW4ocHQueCwgcHQueSk7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHtcbiAgICAgIHg6IHB4LngsXG4gICAgICB5OiBweC55LFxuICAgICAgY29sb3IsXG4gICAgICByYWRpdXM6IDQsXG4gICAgICBtYXhSYWRpdXM6IE1hdGgubWF4KDQ2LCB0aGlzLmxheW91dC5jZWxsU2l6ZSAqIDEuNiksXG4gICAgICBhbHBoYTogMC45NSxcbiAgICB9KTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gUGF1c2UgLyBTaW0gTG9vcCAtLS0tLS0tLS0tXG5cbiAgcHVibGljIHNldFBhdXNlZChwOiBib29sZWFuKTogdm9pZCB7XG4gICAgdGhpcy5wYXVzZWQgPSBwO1xuICB9XG5cbiAgcHVibGljIHN0ZXBTaW0oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGlmICh0aGlzLnBhdXNlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGNsYW1wZWREdCA9IE1hdGgubWluKGR0LCAwLjA1KTtcbiAgICB0aGlzLmVsYXBzZWRTZWMgKz0gY2xhbXBlZER0O1xuXG4gICAgLy8gUmFkYXIgc3dlZXBcbiAgICB0aGlzLnN3ZWVwQW5nbGUgPSAodGhpcy5zd2VlcEFuZ2xlICsgY2xhbXBlZER0ICogMC44NSkgJSAoTWF0aC5QSSAqIDIpO1xuXG4gICAgLy8gUm90b3Igc3BpblxuICAgIHRoaXMucm90b3JBbmdsZSA9ICh0aGlzLnJvdG9yQW5nbGUgKyBjbGFtcGVkRHQgKiAyNCkgJSAoTWF0aC5QSSAqIDIpO1xuXG4gICAgLy8gU2NyZWVuIGZsYXNoIGRlY2F5XG4gICAgaWYgKHRoaXMuZmxhc2hBbHBoYSA+IDApIHtcbiAgICAgIHRoaXMuZmxhc2hBbHBoYSA9IE1hdGgubWF4KDAsIHRoaXMuZmxhc2hBbHBoYSAtIGNsYW1wZWREdCAqIDAuNzUpO1xuICAgIH1cblxuICAgIC8vIFNoaXAgbW90aW9uIGFsb25nIHRyYWNrc1xuICAgIHRoaXMuYW1iZXJTaGlwVCA9ICh0aGlzLmFtYmVyU2hpcFQgKyBjbGFtcGVkRHQgKiAwLjA4NSkgJSAxO1xuICAgIHRoaXMuY3lhblNoaXBUID0gKHRoaXMuY3lhblNoaXBUICsgY2xhbXBlZER0ICogMC4wODUpICUgMTtcblxuICAgIC8vIENob3BwZXIgZmxpZ2h0IGludGVycG9sYXRpb25cbiAgICBpZiAodGhpcy5jaG9wcGVyRmxpZ2h0VCA8IDEpIHtcbiAgICAgIHRoaXMuY2hvcHBlckZsaWdodFQgPSBNYXRoLm1pbigxLCB0aGlzLmNob3BwZXJGbGlnaHRUICsgY2xhbXBlZER0IC8gdGhpcy5jaG9wcGVyRmxpZ2h0RHVyYXRpb24pO1xuICAgICAgY29uc3QgZWFzZSA9IDEgLSBNYXRoLnBvdygxIC0gdGhpcy5jaG9wcGVyRmxpZ2h0VCwgMyk7XG4gICAgICB0aGlzLmNob3BwZXJHcmlkLnggPSB0aGlzLmNob3BwZXJTdGFydC54ICsgKHRoaXMuY2hvcHBlclRhcmdldC54IC0gdGhpcy5jaG9wcGVyU3RhcnQueCkgKiBlYXNlO1xuICAgICAgdGhpcy5jaG9wcGVyR3JpZC55ID0gdGhpcy5jaG9wcGVyU3RhcnQueSArICh0aGlzLmNob3BwZXJUYXJnZXQueSAtIHRoaXMuY2hvcHBlclN0YXJ0LnkpICogZWFzZTtcbiAgICB9XG5cbiAgICAvLyBTcGF3biB0cmFpbCBlY2hvZXMgcGVyaW9kaWNhbGx5XG4gICAgdGhpcy5lY2hvU3Bhd25BY2N1bSArPSBjbGFtcGVkRHQ7XG4gICAgaWYgKHRoaXMuZWNob1NwYXduQWNjdW0gPj0gMC4xNCkge1xuICAgICAgdGhpcy5lY2hvU3Bhd25BY2N1bSA9IDA7XG4gICAgICBpZiAodGhpcy5zaGlwQW1iZXIudmlzaWJsZSkge1xuICAgICAgICB0aGlzLmVjaG9lcy5wdXNoKHtcbiAgICAgICAgICB4OiB0aGlzLnNoaXBBbWJlci54LFxuICAgICAgICAgIHk6IHRoaXMuc2hpcEFtYmVyLnksXG4gICAgICAgICAgY29sb3I6IENPTE9SX0FNQkVSLFxuICAgICAgICAgIHJhZGl1czogNC41LFxuICAgICAgICAgIGFscGhhOiAwLjY1LFxuICAgICAgICAgIGxpZmU6IDAsXG4gICAgICAgICAgbWF4TGlmZTogMS4xLFxuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICAgIGlmICh0aGlzLnNoaXBDeWFuLnZpc2libGUpIHtcbiAgICAgICAgdGhpcy5lY2hvZXMucHVzaCh7XG4gICAgICAgICAgeDogdGhpcy5zaGlwQ3lhbi54LFxuICAgICAgICAgIHk6IHRoaXMuc2hpcEN5YW4ueSxcbiAgICAgICAgICBjb2xvcjogQ09MT1JfQ1lBTixcbiAgICAgICAgICByYWRpdXM6IDQuNSxcbiAgICAgICAgICBhbHBoYTogMC42NSxcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDEuMSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5jaG9wcGVyRmxpZ2h0VCA8IDEgfHwgdGhpcy5yZXNvbHZlT3V0Y29tZSA9PT0gJ3N1Y2Nlc3MnKSB7XG4gICAgICAgIHRoaXMuZWNob2VzLnB1c2goe1xuICAgICAgICAgIHg6IHRoaXMuY2hvcHBlclNwcml0ZS54LFxuICAgICAgICAgIHk6IHRoaXMuY2hvcHBlclNwcml0ZS55LFxuICAgICAgICAgIGNvbG9yOiB0aGlzLnJlc29sdmVPdXRjb21lID09PSAnZmFpbCcgPyBDT0xPUl9EQU5HRVIgOiBDT0xPUl9FTUVSQUxELFxuICAgICAgICAgIHJhZGl1czogNSxcbiAgICAgICAgICBhbHBoYTogMC43MixcbiAgICAgICAgICBsaWZlOiAwLFxuICAgICAgICAgIG1heExpZmU6IDAuOSxcbiAgICAgICAgfSk7XG4gICAgICB9XG4gICAgICBpZiAodGhpcy5lY2hvZXMubGVuZ3RoID4gNDgpIHtcbiAgICAgICAgdGhpcy5lY2hvZXMuc3BsaWNlKDAsIHRoaXMuZWNob2VzLmxlbmd0aCAtIDQ4KTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgZWNob2VzICYgcGluZyByaW5nc1xuICAgIGZvciAobGV0IGkgPSB0aGlzLmVjaG9lcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgZSA9IHRoaXMuZWNob2VzW2ldO1xuICAgICAgZS5saWZlICs9IGNsYW1wZWREdDtcbiAgICAgIGlmIChlLmxpZmUgPj0gZS5tYXhMaWZlKSB7XG4gICAgICAgIHRoaXMuZWNob2VzLnNwbGljZShpLCAxKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5yYWRpdXMgKz0gY2xhbXBlZER0ICogOTU7XG4gICAgICByLmFscGhhID0gTWF0aC5tYXgoMCwgMSAtIHIucmFkaXVzIC8gci5tYXhSYWRpdXMpO1xuICAgICAgaWYgKHIucmFkaXVzID49IHIubWF4UmFkaXVzKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFJlc29sdXRpb24gdGltZXJcbiAgICBpZiAodGhpcy5yZXNvbHZpbmcpIHtcbiAgICAgIHRoaXMucmVzb2x2ZVRpbWVyIC09IGNsYW1wZWREdDtcbiAgICAgIGlmICh0aGlzLnJlc29sdmVPdXRjb21lID09PSAnc3VjY2VzcycgJiYgdGhpcy5yZXNvbHZlVGFyZ2V0R3JpZCAmJiBNYXRoLnJhbmRvbSgpIDwgY2xhbXBlZER0ICogMi41KSB7XG4gICAgICAgIHRoaXMuc3Bhd25QaW5nKHRoaXMucmVzb2x2ZVRhcmdldEdyaWQsIENPTE9SX0VNRVJBTEQpO1xuICAgICAgfVxuICAgICAgaWYgKHRoaXMucmVzb2x2ZVRpbWVyIDw9IDApIHtcbiAgICAgICAgaWYgKHRoaXMucmVzb2x2ZU91dGNvbWUgPT09ICdzdWNjZXNzJykge1xuICAgICAgICAgIGlmICh0aGlzLm1pc3Npb25JbmRleCArIDEgPj0gTUlTU0lPTlMubGVuZ3RoKSB7XG4gICAgICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICAgICAgICB0aGlzLnZpY3RvcnkgPSB0cnVlO1xuICAgICAgICAgICAgdGhpcy5yZXNvbHZpbmcgPSBmYWxzZTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlDb21wbGV0ZSgpO1xuICAgICAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgICAgdGhpcy5zZXR1cE1pc3Npb24odGhpcy5taXNzaW9uSW5kZXggKyAxKTtcbiAgICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXlQaW5nKCk7XG4gICAgICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBpZiAodGhpcy5saXZlcyA8PSAwKSB7XG4gICAgICAgICAgICB0aGlzLnNjcmVlbiA9ICdnYW1lb3Zlcic7XG4gICAgICAgICAgICB0aGlzLnZpY3RvcnkgPSBmYWxzZTtcbiAgICAgICAgICAgIHRoaXMucmVzb2x2aW5nID0gZmFsc2U7XG4gICAgICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgICB0aGlzLnJlc29sdmluZyA9IGZhbHNlO1xuICAgICAgICAgICAgdGhpcy5yZXNvbHZlT3V0Y29tZSA9ICdub25lJztcbiAgICAgICAgICAgIHRoaXMucmVzZXRDaG9wcGVyVG9QYWQoKTtcbiAgICAgICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgICAgfVxuICAgICAgICB9XG4gICAgICB9XG4gICAgfVxuXG4gICAgdGhpcy5yZW5kZXJEeW5hbWljRnJhbWUoKTtcbiAgfVxuXG4gIG92ZXJyaWRlIHVwZGF0ZShfdGltZTogbnVtYmVyLCBkZWx0YTogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5zdGVwU2ltKGRlbHRhIC8gMTAwMCk7XG4gIH1cblxuICAvLyAtLS0tLS0tLS0tIExheW91dCAmIENvb3JkaW5hdGUgQ29udmVyc2lvbiAtLS0tLS0tLS0tXG5cbiAgcHJpdmF0ZSBoYW5kbGVSZXNpemUod2lkdGg6IG51bWJlciwgaGVpZ2h0OiBudW1iZXIpOiB2b2lkIHtcbiAgICBjb25zdCBpc1BvcnRyYWl0ID0gd2lkdGggPCBoZWlnaHQgKiAxLjE7XG4gICAgbGV0IGF2YWlsTGVmdCA9IDE4O1xuICAgIGxldCBhdmFpbFJpZ2h0ID0gd2lkdGggLSAxODtcbiAgICBsZXQgYXZhaWxUb3AgPSA2NDtcbiAgICBsZXQgYXZhaWxCb3R0b20gPSBoZWlnaHQgLSAxODtcblxuICAgIGlmIChpc1BvcnRyYWl0KSB7XG4gICAgICBhdmFpbFRvcCA9IDU4O1xuICAgICAgYXZhaWxCb3R0b20gPSBNYXRoLm1heChhdmFpbFRvcCArIDIwMCwgaGVpZ2h0IC0gMjU0KTtcbiAgICB9IGVsc2Uge1xuICAgICAgY29uc3QgY29tcGFjdEggPSBoZWlnaHQgPCA0NjA7XG4gICAgICBhdmFpbFRvcCA9IGNvbXBhY3RIID8gNDggOiA2NDtcbiAgICAgIGF2YWlsQm90dG9tID0gaGVpZ2h0IC0gKGNvbXBhY3RIID8gMTIgOiAxOCk7XG4gICAgICBjb25zdCBjb25zb2xlVyA9IGNvbXBhY3RIID8gMjYwIDogTWF0aC5taW4oMzUyLCBNYXRoLm1heCgyNzYsIHdpZHRoICogMC4yOSkpO1xuICAgICAgYXZhaWxSaWdodCA9IE1hdGgubWF4KGF2YWlsTGVmdCArIDIyMCwgd2lkdGggLSBjb25zb2xlVyAtIDIyKTtcbiAgICB9XG5cbiAgICBjb25zdCBhdmFpbFcgPSBhdmFpbFJpZ2h0IC0gYXZhaWxMZWZ0O1xuICAgIGNvbnN0IGF2YWlsSCA9IGF2YWlsQm90dG9tIC0gYXZhaWxUb3A7XG4gICAgY29uc3QgbWF4U3F1YXJlID0gTWF0aC5tYXgoMTgwLCBNYXRoLm1pbihhdmFpbFcsIGF2YWlsSCkgLSAyNik7XG4gICAgY29uc3QgdG90YWxVbml0cyA9IEdSSURfTUFYIC0gR1JJRF9NSU47IC8vIDEyXG4gICAgY29uc3QgY2VsbFNpemUgPSBNYXRoLmZsb29yKG1heFNxdWFyZSAvIHRvdGFsVW5pdHMpO1xuICAgIGNvbnN0IGdyaWRTaXplID0gY2VsbFNpemUgKiB0b3RhbFVuaXRzO1xuICAgIGNvbnN0IGNlbnRlclggPSBNYXRoLnJvdW5kKGF2YWlsTGVmdCArIGF2YWlsVyAvIDIpO1xuICAgIGNvbnN0IGNlbnRlclkgPSBNYXRoLnJvdW5kKGF2YWlsVG9wICsgYXZhaWxIIC8gMik7XG5cbiAgICB0aGlzLmxheW91dCA9IHtcbiAgICAgIHdpZHRoLFxuICAgICAgaGVpZ2h0LFxuICAgICAgY2VudGVyWCxcbiAgICAgIGNlbnRlclksXG4gICAgICBncmlkU2l6ZSxcbiAgICAgIGNlbGxTaXplLFxuICAgICAgbGVmdDogY2VudGVyWCAtIGdyaWRTaXplIC8gMixcbiAgICAgIHRvcDogY2VudGVyWSAtIGdyaWRTaXplIC8gMixcbiAgICAgIHJpZ2h0OiBjZW50ZXJYICsgZ3JpZFNpemUgLyAyLFxuICAgICAgYm90dG9tOiBjZW50ZXJZICsgZ3JpZFNpemUgLyAyLFxuICAgICAgaXNQb3J0cmFpdCxcbiAgICB9O1xuXG4gICAgLy8gQ292ZXIgYmFja2dyb3VuZCBpbWFnZVxuICAgIGlmICh0aGlzLmJnSW1hZ2UpIHtcbiAgICAgIHRoaXMuYmdJbWFnZS5zZXRQb3NpdGlvbih3aWR0aCAvIDIsIGhlaWdodCAvIDIpO1xuICAgICAgY29uc3Qgc2NhbGVYID0gd2lkdGggLyB0aGlzLmJnSW1hZ2Uud2lkdGg7XG4gICAgICBjb25zdCBzY2FsZVkgPSBoZWlnaHQgLyB0aGlzLmJnSW1hZ2UuaGVpZ2h0O1xuICAgICAgdGhpcy5iZ0ltYWdlLnNldFNjYWxlKE1hdGgubWF4KHNjYWxlWCwgc2NhbGVZKSk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMuZmxhc2hSZWN0KSB7XG4gICAgICB0aGlzLmZsYXNoUmVjdC5zZXRQb3NpdGlvbigwLCAwKS5zZXRTaXplKHdpZHRoLCBoZWlnaHQpO1xuICAgIH1cblxuICAgIC8vIFNjYWxlIHNwcml0ZXMgcHJvcG9ydGlvbmFsbHkgdG8gY2VsbFNpemUgKGNyaXNwIG1pcG1hcHBlZCBkb3duc2NhbGUpXG4gICAgY29uc3Qgc2hpcERpc3BsYXlIID0gTWF0aC5tYXgoMjgsIE1hdGgubWluKDU0LCBjZWxsU2l6ZSAqIDEuMTUpKTtcbiAgICBjb25zdCBzaGlwU2NhbGUgPSBzaGlwRGlzcGxheUggLyAyNTY7XG4gICAgdGhpcy5zaGlwQW1iZXI/LnNldFNjYWxlKHNoaXBTY2FsZSk7XG4gICAgdGhpcy5zaGlwQ3lhbj8uc2V0U2NhbGUoc2hpcFNjYWxlKTtcblxuICAgIGNvbnN0IGNob3BwZXJEaXNwbGF5ID0gTWF0aC5tYXgoMzYsIE1hdGgubWluKDY0LCBjZWxsU2l6ZSAqIDEuMzUpKTtcbiAgICB0aGlzLmNob3BwZXJTcHJpdGU/LnNldFNjYWxlKGNob3BwZXJEaXNwbGF5IC8gMjU2KTtcblxuICAgIHRoaXMucmVkcmF3U3RhdGljR3JpZCgpO1xuICAgIHRoaXMucmVuZGVyRHluYW1pY0ZyYW1lKCk7XG4gIH1cblxuICBwcml2YXRlIGdyaWRUb1NjcmVlbihneDogbnVtYmVyLCBneTogbnVtYmVyKTogeyB4OiBudW1iZXI7IHk6IG51bWJlciB9IHtcbiAgICByZXR1cm4ge1xuICAgICAgeDogdGhpcy5sYXlvdXQuY2VudGVyWCArIGd4ICogdGhpcy5sYXlvdXQuY2VsbFNpemUsXG4gICAgICB5OiB0aGlzLmxheW91dC5jZW50ZXJZIC0gZ3kgKiB0aGlzLmxheW91dC5jZWxsU2l6ZSxcbiAgICB9O1xuICB9XG5cbiAgcHJpdmF0ZSBzY3JlZW5Ub0dyaWQoc3g6IG51bWJlciwgc3k6IG51bWJlcik6IEdyaWRQb2ludCB8IG51bGwge1xuICAgIGNvbnN0IHBhZCA9IHRoaXMubGF5b3V0LmNlbGxTaXplICogMC42NTtcbiAgICBpZiAoXG4gICAgICBzeCA8IHRoaXMubGF5b3V0LmxlZnQgLSBwYWQgfHxcbiAgICAgIHN4ID4gdGhpcy5sYXlvdXQucmlnaHQgKyBwYWQgfHxcbiAgICAgIHN5IDwgdGhpcy5sYXlvdXQudG9wIC0gcGFkIHx8XG4gICAgICBzeSA+IHRoaXMubGF5b3V0LmJvdHRvbSArIHBhZFxuICAgICkge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICAgIGNvbnN0IGd4ID0gTWF0aC5yb3VuZCgoc3ggLSB0aGlzLmxheW91dC5jZW50ZXJYKSAvIHRoaXMubGF5b3V0LmNlbGxTaXplKTtcbiAgICBjb25zdCBneSA9IE1hdGgucm91bmQoKHRoaXMubGF5b3V0LmNlbnRlclkgLSBzeSkgLyB0aGlzLmxheW91dC5jZWxsU2l6ZSk7XG4gICAgaWYgKGd4IDwgR1JJRF9NSU4gfHwgZ3ggPiBHUklEX01BWCB8fCBneSA8IEdSSURfTUlOIHx8IGd5ID4gR1JJRF9NQVgpIHtcbiAgICAgIHJldHVybiBudWxsO1xuICAgIH1cbiAgICByZXR1cm4geyB4OiBneCwgeTogZ3kgfTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gU3RhdGljIFJhZGFyIEdyaWQgUmVuZGVyaW5nIC0tLS0tLS0tLS1cblxuICBwcml2YXRlIHJlZHJhd1N0YXRpY0dyaWQoKTogdm9pZCB7XG4gICAgaWYgKCF0aGlzLmdyaWRHZngpIHJldHVybjtcbiAgICB0aGlzLmdyaWRHZnguY2xlYXIoKTtcblxuICAgIGZvciAoY29uc3QgdCBvZiB0aGlzLmF4aXNUZXh0cykge1xuICAgICAgdC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYXhpc1RleHRzID0gW107XG5cbiAgICBjb25zdCB7IGNlbnRlclgsIGNlbnRlclksIGxlZnQsIHRvcCwgcmlnaHQsIGJvdHRvbSwgZ3JpZFNpemUsIGNlbGxTaXplIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCBvdXRlclBhZCA9IE1hdGgubWF4KDEyLCBNYXRoLnJvdW5kKGNlbGxTaXplICogMC40MikpO1xuXG4gICAgLy8gRGFyayB0YWN0aWNhbCByYWRhciBiYWNraW5nIHBsYXRlIGZvciBoaWdoIGNvbnRyYXN0XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxTdHlsZSgweDAzMTExZCwgMC44NCk7XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxSb3VuZGVkUmVjdChcbiAgICAgIGxlZnQgLSBvdXRlclBhZCxcbiAgICAgIHRvcCAtIG91dGVyUGFkLFxuICAgICAgZ3JpZFNpemUgKyBvdXRlclBhZCAqIDIsXG4gICAgICBncmlkU2l6ZSArIG91dGVyUGFkICogMixcbiAgICAgIDEyXG4gICAgKTtcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEuNSwgQ09MT1JfRU1FUkFMRCwgMC40Mik7XG4gICAgdGhpcy5ncmlkR2Z4LnN0cm9rZVJvdW5kZWRSZWN0KFxuICAgICAgbGVmdCAtIG91dGVyUGFkLFxuICAgICAgdG9wIC0gb3V0ZXJQYWQsXG4gICAgICBncmlkU2l6ZSArIG91dGVyUGFkICogMixcbiAgICAgIGdyaWRTaXplICsgb3V0ZXJQYWQgKiAyLFxuICAgICAgMTJcbiAgICApO1xuXG4gICAgLy8gU3VidGxlIGNvbmNlbnRyaWMgcmFkYXIgcmFuZ2UgcmluZ3NcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEsIENPTE9SX0VNRVJBTEQsIDAuMTIpO1xuICAgIGZvciAoY29uc3QgclVuaXRzIG9mIFsyLCA0LCA2XSkge1xuICAgICAgdGhpcy5ncmlkR2Z4LnN0cm9rZUNpcmNsZShjZW50ZXJYLCBjZW50ZXJZLCByVW5pdHMgKiBjZWxsU2l6ZSk7XG4gICAgfVxuXG4gICAgLy8gU3VidGxlIGdsb3dpbmcgY29vcmRpbmF0ZSBncmlkIGxpbmVzXG4gICAgZm9yIChsZXQgaSA9IEdSSURfTUlOOyBpIDw9IEdSSURfTUFYOyBpKyspIHtcbiAgICAgIGlmIChpID09PSAwKSBjb250aW51ZTtcbiAgICAgIGNvbnN0IGd4ID0gY2VudGVyWCArIGkgKiBjZWxsU2l6ZTtcbiAgICAgIGNvbnN0IGd5ID0gY2VudGVyWSAtIGkgKiBjZWxsU2l6ZTtcbiAgICAgIGNvbnN0IGFscGhhID0gaSAlIDIgPT09IDAgPyAwLjIyIDogMC4xMTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMSwgQ09MT1JfRU1FUkFMRCwgYWxwaGEpO1xuICAgICAgdGhpcy5ncmlkR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5ncmlkR2Z4Lm1vdmVUbyhneCwgdG9wKTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lVG8oZ3gsIGJvdHRvbSk7XG4gICAgICB0aGlzLmdyaWRHZngubW92ZVRvKGxlZnQsIGd5KTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lVG8ocmlnaHQsIGd5KTtcbiAgICAgIHRoaXMuZ3JpZEdmeC5zdHJva2VQYXRoKCk7XG4gICAgfVxuXG4gICAgLy8gR2xvd2luZyBtYWpvciBYICYgWSBheGVzXG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgyLjIsIENPTE9SX0VNRVJBTEQsIDAuNzIpO1xuICAgIHRoaXMuZ3JpZEdmeC5iZWdpblBhdGgoKTtcbiAgICB0aGlzLmdyaWRHZngubW92ZVRvKGxlZnQsIGNlbnRlclkpO1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lVG8ocmlnaHQsIGNlbnRlclkpO1xuICAgIHRoaXMuZ3JpZEdmeC5tb3ZlVG8oY2VudGVyWCwgdG9wKTtcbiAgICB0aGlzLmdyaWRHZngubGluZVRvKGNlbnRlclgsIGJvdHRvbSk7XG4gICAgdGhpcy5ncmlkR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgIC8vIEF4aXMgYXJyb3doZWFkc1xuICAgIGNvbnN0IGFycm93ID0gNjtcbiAgICB0aGlzLmdyaWRHZnguZmlsbFN0eWxlKENPTE9SX0VNRVJBTEQsIDAuODUpO1xuICAgIC8vICt4XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxUcmlhbmdsZShyaWdodCArIDUsIGNlbnRlclksIHJpZ2h0IC0gYXJyb3csIGNlbnRlclkgLSA0LCByaWdodCAtIGFycm93LCBjZW50ZXJZICsgNCk7XG4gICAgLy8gK3lcbiAgICB0aGlzLmdyaWRHZnguZmlsbFRyaWFuZ2xlKGNlbnRlclgsIHRvcCAtIDUsIGNlbnRlclggLSA0LCB0b3AgKyBhcnJvdywgY2VudGVyWCArIDQsIHRvcCArIGFycm93KTtcblxuICAgIC8vIFN1YnRsZSBjb29yZGluYXRlIGxhdHRpY2UgcGlwc1xuICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUoQ09MT1JfRU1FUkFMRCwgMC4yNSk7XG4gICAgZm9yIChsZXQgeCA9IEdSSURfTUlOOyB4IDw9IEdSSURfTUFYOyB4KyspIHtcbiAgICAgIGZvciAobGV0IHkgPSBHUklEX01JTjsgeSA8PSBHUklEX01BWDsgeSsrKSB7XG4gICAgICAgIGlmICh4ID09PSAwIHx8IHkgPT09IDApIGNvbnRpbnVlO1xuICAgICAgICB0aGlzLmdyaWRHZnguZmlsbENpcmNsZShjZW50ZXJYICsgeCAqIGNlbGxTaXplLCBjZW50ZXJZIC0geSAqIGNlbGxTaXplLCAxLjQpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIEF4aXMgdGljayBudW1iZXJzXG4gICAgY29uc3QgdGlja0ZvbnRTaXplID0gY2VsbFNpemUgPCAyNiA/IDkgOiBjZWxsU2l6ZSA8IDM0ID8gMTAgOiAxMjtcbiAgICBjb25zdCBzdGVwID0gY2VsbFNpemUgPCAyNCA/IDIgOiAxO1xuICAgIGNvbnN0IHRleHRTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiU3BhY2UgTW9ub1wiLCBtb25vc3BhY2UnLFxuICAgICAgZm9udFNpemU6IGAke3RpY2tGb250U2l6ZX1weGAsXG4gICAgICBjb2xvcjogJyM3ZWRiYjQnLFxuICAgIH07XG5cbiAgICBmb3IgKGxldCBpID0gR1JJRF9NSU47IGkgPD0gR1JJRF9NQVg7IGkgKz0gc3RlcCkge1xuICAgICAgaWYgKGkgPT09IDApIGNvbnRpbnVlO1xuICAgICAgLy8gWC1heGlzIHRpY2sgbGFiZWxcbiAgICAgIGNvbnN0IHR4ID0gdGhpcy5hZGRcbiAgICAgICAgLnRleHQoY2VudGVyWCArIGkgKiBjZWxsU2l6ZSwgY2VudGVyWSArIDYsIGAke2l9YCwgdGV4dFN0eWxlKVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDMpO1xuICAgICAgdGhpcy5heGlzVGV4dHMucHVzaCh0eCk7XG5cbiAgICAgIC8vIFktYXhpcyB0aWNrIGxhYmVsXG4gICAgICBjb25zdCB0eSA9IHRoaXMuYWRkXG4gICAgICAgIC50ZXh0KGNlbnRlclggLSA3LCBjZW50ZXJZIC0gaSAqIGNlbGxTaXplLCBgJHtpfWAsIHRleHRTdHlsZSlcbiAgICAgICAgLnNldE9yaWdpbigxLCAwLjUpXG4gICAgICAgIC5zZXREZXB0aCgzKTtcbiAgICAgIHRoaXMuYXhpc1RleHRzLnB1c2godHkpO1xuICAgIH1cblxuICAgIC8vIFN0YW5kYnkgaGVsaXBhZCByaW5nIGluIGJvdHRvbS1sZWZ0IGNvcm5lclxuICAgIGNvbnN0IHBhZFB4ID0gdGhpcy5ncmlkVG9TY3JlZW4oLTUuMzUsIC01LjM1KTtcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEuMiwgQ09MT1JfRU1FUkFMRCwgMC4zNSk7XG4gICAgdGhpcy5ncmlkR2Z4LnN0cm9rZUNpcmNsZShwYWRQeC54LCBwYWRQeC55LCBNYXRoLm1heCgxMiwgY2VsbFNpemUgKiAwLjQyKSk7XG5cbiAgICAvLyBPcmlnaW4gMCwgeCwgeSBsYWJlbHNcbiAgICBjb25zdCBheGlzTGFiZWxTdHlsZTogUGhhc2VyLlR5cGVzLkdhbWVPYmplY3RzLlRleHQuVGV4dFN0eWxlID0ge1xuICAgICAgZm9udEZhbWlseTogJ1wiQ2hha3JhIFBldGNoXCIsIHNhbnMtc2VyaWYnLFxuICAgICAgZm9udFNpemU6IGAke3RpY2tGb250U2l6ZSArIDN9cHhgLFxuICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICBjb2xvcjogJyMxOWQ2OGUnLFxuICAgIH07XG4gICAgdGhpcy5heGlzVGV4dHMucHVzaChcbiAgICAgIHRoaXMuYWRkLnRleHQoY2VudGVyWCAtIDYsIGNlbnRlclkgKyA1LCAnMCcsIHRleHRTdHlsZSkuc2V0T3JpZ2luKDEsIDApLnNldERlcHRoKDMpLFxuICAgICAgdGhpcy5hZGQudGV4dChyaWdodCAtIDIsIGNlbnRlclkgLSAxNCwgJ3gnLCBheGlzTGFiZWxTdHlsZSkuc2V0T3JpZ2luKDEsIDAuNSkuc2V0RGVwdGgoMyksXG4gICAgICB0aGlzLmFkZC50ZXh0KGNlbnRlclggKyAxMCwgdG9wICsgMiwgJ3knLCBheGlzTGFiZWxTdHlsZSkuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDMpXG4gICAgKTtcbiAgfVxuXG4gIC8vIC0tLS0tLS0tLS0gRHluYW1pYyBQZXItRnJhbWUgUmFkYXIgUmVuZGVyaW5nIC0tLS0tLS0tLS1cblxuICBwcml2YXRlIHJlbmRlckR5bmFtaWNGcmFtZSgpOiB2b2lkIHtcbiAgICBpZiAoIXRoaXMuZHluYW1pY0dmeCB8fCAhdGhpcy5yb3RvckdmeCkgcmV0dXJuO1xuICAgIHRoaXMuZHluYW1pY0dmeC5jbGVhcigpO1xuICAgIHRoaXMucm90b3JHZnguY2xlYXIoKTtcblxuICAgIGNvbnN0IHsgY2VudGVyWCwgY2VudGVyWSwgZ3JpZFNpemUsIGNlbGxTaXplIH0gPSB0aGlzLmxheW91dDtcbiAgICBjb25zdCByYWRhclJhZGl1cyA9IGdyaWRTaXplICogMC41O1xuXG4gICAgLy8gMS4gU3dlZXBpbmcgZW1lcmFsZCByYWRhciBzY2FubGluZSArIHBob3NwaG9yIHdlZGdlIHRyYWlsXG4gICAgY29uc3Qgd2VkZ2VTbGljZXMgPSAxODtcbiAgICBjb25zdCB3ZWRnZVNwYW4gPSAwLjU1O1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgd2VkZ2VTbGljZXM7IGkrKykge1xuICAgICAgY29uc3QgdDAgPSBpIC8gd2VkZ2VTbGljZXM7XG4gICAgICBjb25zdCB0MSA9IChpICsgMSkgLyB3ZWRnZVNsaWNlcztcbiAgICAgIGNvbnN0IGEwID0gdGhpcy5zd2VlcEFuZ2xlIC0gd2VkZ2VTcGFuICogKDEgLSB0MCk7XG4gICAgICBjb25zdCBhMSA9IHRoaXMuc3dlZXBBbmdsZSAtIHdlZGdlU3BhbiAqICgxIC0gdDEpO1xuICAgICAgY29uc3QgYWxwaGEgPSAwLjAxNSArIDAuMTQgKiBNYXRoLnBvdyh0MSwgMi4yKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5maWxsU3R5bGUoQ09MT1JfRU1FUkFMRCwgYWxwaGEpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4Lm1vdmVUbyhjZW50ZXJYLCBjZW50ZXJZKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lVG8oY2VudGVyWCArIE1hdGguY29zKGEwKSAqIHJhZGFyUmFkaXVzLCBjZW50ZXJZICsgTWF0aC5zaW4oYTApICogcmFkYXJSYWRpdXMpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmxpbmVUbyhjZW50ZXJYICsgTWF0aC5jb3MoYTEpICogcmFkYXJSYWRpdXMsIGNlbnRlclkgKyBNYXRoLnNpbihhMSkgKiByYWRhclJhZGl1cyk7XG4gICAgICB0aGlzLmR5bmFtaWNHZnguY2xvc2VQYXRoKCk7XG4gICAgICB0aGlzLmR5bmFtaWNHZnguZmlsbFBhdGgoKTtcbiAgICB9XG4gICAgdGhpcy5keW5hbWljR2Z4LmxpbmVTdHlsZSgyLCBDT0xPUl9FTUVSQUxELCAwLjg1KTtcbiAgICB0aGlzLmR5bmFtaWNHZnguYmVnaW5QYXRoKCk7XG4gICAgdGhpcy5keW5hbWljR2Z4Lm1vdmVUbyhjZW50ZXJYLCBjZW50ZXJZKTtcbiAgICB0aGlzLmR5bmFtaWNHZngubGluZVRvKFxuICAgICAgY2VudGVyWCArIE1hdGguY29zKHRoaXMuc3dlZXBBbmdsZSkgKiByYWRhclJhZGl1cyxcbiAgICAgIGNlbnRlclkgKyBNYXRoLnNpbih0aGlzLnN3ZWVwQW5nbGUpICogcmFkYXJSYWRpdXNcbiAgICApO1xuICAgIHRoaXMuZHluYW1pY0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAvLyAyLiBEZXRlcm1pbmUgYWN0aXZlIHRyYWNrcyAoZGVtbyB0cmFja3Mgb24gdGl0bGUgc2NyZWVuLCBwbGF5ZXItcGxvdHRlZCBkdXJpbmcgZ2FtZXBsYXkpXG4gICAgbGV0IGFtYmVyUHRzID0gdGhpcy5hbWJlclBvaW50cztcbiAgICBsZXQgY3lhblB0cyA9IHRoaXMuY3lhblBvaW50cztcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICd0aXRsZScpIHtcbiAgICAgIGFtYmVyUHRzID0gW3sgeDogLTQsIHk6IC0zIH0sIHsgeDogNCwgeTogNSB9XTtcbiAgICAgIGN5YW5QdHMgPSBbeyB4OiAtMywgeTogNSB9LCB7IHg6IDUsIHk6IC0zIH1dO1xuICAgIH1cblxuICAgIGNvbnN0IGFtYmVyQ2xpcCA9IGFtYmVyUHRzLmxlbmd0aCA+PSAyID8gY2xpcExpbmVUb0dyaWQoYW1iZXJQdHNbMF0sIGFtYmVyUHRzWzFdKSA6IG51bGw7XG4gICAgY29uc3QgY3lhbkNsaXAgPSBjeWFuUHRzLmxlbmd0aCA+PSAyID8gY2xpcExpbmVUb0dyaWQoY3lhblB0c1swXSwgY3lhblB0c1sxXSkgOiBudWxsO1xuXG4gICAgLy8gRHJhdyBwbG90dGVkIEFtYmVyIHRyYWNrXG4gICAgaWYgKGFtYmVyQ2xpcCkge1xuICAgICAgdGhpcy5kcmF3UGxvdHRlZFRyYWNrKGFtYmVyQ2xpcFswXSwgYW1iZXJDbGlwWzFdLCBDT0xPUl9BTUJFUiwgZmFsc2UpO1xuICAgIH1cbiAgICAvLyBEcmF3IHBsb3R0ZWQgQ3lhbiB0cmFjayAob2Zmc2V0IGRhc2ggc2xpZ2h0bHkgaWYgY29pbmNpZGVudCB3aXRoIEFtYmVyIHNvIGJvdGggc2hpbmUhKVxuICAgIGNvbnN0IGNvaW5jaWRlbnQgPVxuICAgICAgYW1iZXJDbGlwICE9PSBudWxsICYmXG4gICAgICBjeWFuQ2xpcCAhPT0gbnVsbCAmJlxuICAgICAgTWF0aC5oeXBvdChhbWJlckNsaXBbMF0ueCAtIGN5YW5DbGlwWzBdLngsIGFtYmVyQ2xpcFswXS55IC0gY3lhbkNsaXBbMF0ueSkgPCAwLjA1ICYmXG4gICAgICBNYXRoLmh5cG90KGFtYmVyQ2xpcFsxXS54IC0gY3lhbkNsaXBbMV0ueCwgYW1iZXJDbGlwWzFdLnkgLSBjeWFuQ2xpcFsxXS55KSA8IDAuMDU7XG4gICAgaWYgKGN5YW5DbGlwKSB7XG4gICAgICB0aGlzLmRyYXdQbG90dGVkVHJhY2soY3lhbkNsaXBbMF0sIGN5YW5DbGlwWzFdLCBDT0xPUl9DWUFOLCBjb2luY2lkZW50KTtcbiAgICB9XG5cbiAgICAvLyBEcmF3IGxpdmUgcHJldmlldyBsaW5lIHdoaWxlIHBsb3R0aW5nIHBvaW50IDJcbiAgICBpZiAodGhpcy5zY3JlZW4gPT09ICdwbGF5aW5nJyAmJiAhdGhpcy5yZXNvbHZpbmcgJiYgdGhpcy5ob3ZlckdyaWQpIHtcbiAgICAgIGlmICh0aGlzLm1vZGUgPT09ICdhbWJlcicgJiYgdGhpcy5hbWJlclBvaW50cy5sZW5ndGggPT09IDEgJiYgIXBvaW50c0VxdWFsKHRoaXMuYW1iZXJQb2ludHNbMF0sIHRoaXMuaG92ZXJHcmlkKSkge1xuICAgICAgICBjb25zdCBwcmV2ID0gY2xpcExpbmVUb0dyaWQodGhpcy5hbWJlclBvaW50c1swXSwgdGhpcy5ob3ZlckdyaWQpO1xuICAgICAgICBpZiAocHJldikgdGhpcy5kcmF3UHJldmlld1RyYWNrKHByZXZbMF0sIHByZXZbMV0sIENPTE9SX0FNQkVSKTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAnY3lhbicgJiYgdGhpcy5jeWFuUG9pbnRzLmxlbmd0aCA9PT0gMSAmJiAhcG9pbnRzRXF1YWwodGhpcy5jeWFuUG9pbnRzWzBdLCB0aGlzLmhvdmVyR3JpZCkpIHtcbiAgICAgICAgY29uc3QgcHJldiA9IGNsaXBMaW5lVG9HcmlkKHRoaXMuY3lhblBvaW50c1swXSwgdGhpcy5ob3ZlckdyaWQpO1xuICAgICAgICBpZiAocHJldikgdGhpcy5kcmF3UHJldmlld1RyYWNrKHByZXZbMF0sIHByZXZbMV0sIENPTE9SX0NZQU4pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDMuIEhpbnQgeS1pbnRlcmNlcHQgYmVhY29uXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgdGhpcy5oaW50QWN0aXZlICYmICF0aGlzLnJlc29sdmluZykge1xuICAgICAgY29uc3QgbSA9IHRoaXMuZ2V0Q3VycmVudE1pc3Npb24oKTtcbiAgICAgIGNvbnN0IHB1bHNlID0gMC41NSArIDAuNDUgKiBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiA1LjUpO1xuICAgICAgaWYgKHRoaXMubW9kZSA9PT0gJ2FtYmVyJykge1xuICAgICAgICBjb25zdCBwID0gdGhpcy5ncmlkVG9TY3JlZW4oMCwgbS5hbWJlci55SW50ZXJjZXB0KTtcbiAgICAgICAgdGhpcy5keW5hbWljR2Z4LmxpbmVTdHlsZSgyLjUsIENPTE9SX0FNQkVSLCBwdWxzZSk7XG4gICAgICAgIHRoaXMuZHluYW1pY0dmeC5zdHJva2VDaXJjbGUocC54LCBwLnksIDExICsgcHVsc2UgKiA1KTtcbiAgICAgIH0gZWxzZSBpZiAodGhpcy5tb2RlID09PSAnY3lhbicpIHtcbiAgICAgICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvU2NyZWVuKDAsIG0uY3lhbi55SW50ZXJjZXB0KTtcbiAgICAgICAgdGhpcy5keW5hbWljR2Z4LmxpbmVTdHlsZSgyLjUsIENPTE9SX0NZQU4sIHB1bHNlKTtcbiAgICAgICAgdGhpcy5keW5hbWljR2Z4LnN0cm9rZUNpcmNsZShwLngsIHAueSwgMTEgKyBwdWxzZSAqIDUpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDQuIEFuY2hvciBwb2ludCBwaXBzXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycpIHtcbiAgICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5hbWJlclBvaW50cykge1xuICAgICAgICB0aGlzLmRyYXdBbmNob3JQaXAocHQsIENPTE9SX0FNQkVSKTtcbiAgICAgIH1cbiAgICAgIGZvciAoY29uc3QgcHQgb2YgdGhpcy5jeWFuUG9pbnRzKSB7XG4gICAgICAgIHRoaXMuZHJhd0FuY2hvclBpcChwdCwgQ09MT1JfQ1lBTik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gRmFkaW5nIHRyYWlsIGVjaG9lc1xuICAgIGZvciAoY29uc3QgZSBvZiB0aGlzLmVjaG9lcykge1xuICAgICAgY29uc3QgZnJhYyA9IDEgLSBlLmxpZmUgLyBlLm1heExpZmU7XG4gICAgICB0aGlzLmR5bmFtaWNHZnguZmlsbFN0eWxlKGUuY29sb3IsIGUuYWxwaGEgKiBmcmFjKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5maWxsQ2lyY2xlKGUueCwgZS55LCBlLnJhZGl1cyAqICgwLjQgKyAwLjYgKiBmcmFjKSk7XG4gICAgfVxuXG4gICAgLy8gNi4gRXhwYW5kaW5nIHNvbmFyIC8gcmVzY3VlIHJpbmdzXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmluZ3MpIHtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lU3R5bGUoMi41LCByLmNvbG9yLCByLmFscGhhKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5zdHJva2VDaXJjbGUoci54LCByLnksIHIucmFkaXVzKTtcbiAgICB9XG5cbiAgICAvLyA3LiBQb3NpdGlvbiBzaGlwIHNwcml0ZXMgYWxvbmcgdGhlaXIgcGxvdHRlZCBsaW5lc1xuICAgIGlmIChhbWJlckNsaXApIHtcbiAgICAgIGNvbnN0IHAwID0gdGhpcy5ncmlkVG9TY3JlZW4oYW1iZXJDbGlwWzBdLngsIGFtYmVyQ2xpcFswXS55KTtcbiAgICAgIGNvbnN0IHAxID0gdGhpcy5ncmlkVG9TY3JlZW4oYW1iZXJDbGlwWzFdLngsIGFtYmVyQ2xpcFsxXS55KTtcbiAgICAgIGNvbnN0IHN4ID0gcDAueCArIChwMS54IC0gcDAueCkgKiB0aGlzLmFtYmVyU2hpcFQ7XG4gICAgICBjb25zdCBzeSA9IHAwLnkgKyAocDEueSAtIHAwLnkpICogdGhpcy5hbWJlclNoaXBUO1xuICAgICAgdGhpcy5zaGlwQW1iZXIuc2V0UG9zaXRpb24oc3gsIHN5KS5zZXRWaXNpYmxlKHRydWUpO1xuICAgICAgdGhpcy5zaGlwQW1iZXIuc2V0Um90YXRpb24oTWF0aC5hdGFuMihwMS55IC0gcDAueSwgcDEueCAtIHAwLngpICsgTWF0aC5QSSAvIDIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoaXBBbWJlci5zZXRWaXNpYmxlKGZhbHNlKTtcbiAgICB9XG5cbiAgICBpZiAoY3lhbkNsaXApIHtcbiAgICAgIGNvbnN0IHAwID0gdGhpcy5ncmlkVG9TY3JlZW4oY3lhbkNsaXBbMF0ueCwgY3lhbkNsaXBbMF0ueSk7XG4gICAgICBjb25zdCBwMSA9IHRoaXMuZ3JpZFRvU2NyZWVuKGN5YW5DbGlwWzFdLngsIGN5YW5DbGlwWzFdLnkpO1xuICAgICAgY29uc3QgdCA9IDEgLSB0aGlzLmN5YW5TaGlwVDtcbiAgICAgIGNvbnN0IHN4ID0gcDAueCArIChwMS54IC0gcDAueCkgKiB0O1xuICAgICAgY29uc3Qgc3kgPSBwMC55ICsgKHAxLnkgLSBwMC55KSAqIHQ7XG4gICAgICB0aGlzLnNoaXBDeWFuLnNldFBvc2l0aW9uKHN4LCBzeSkuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMuc2hpcEN5YW4uc2V0Um90YXRpb24oTWF0aC5hdGFuMihwMC55IC0gcDEueSwgcDAueCAtIHAxLngpICsgTWF0aC5QSSAvIDIpO1xuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnNoaXBDeWFuLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIDguIFBvc2l0aW9uIHJlc2N1ZSBoZWxpY29wdGVyICsgYW5pbWF0ZWQgcm90b3IgYmx1clxuICAgIGlmICh0aGlzLnNjcmVlbiA9PT0gJ3RpdGxlJykge1xuICAgICAgY29uc3QgaG92ZXJYID0gTWF0aC5jb3ModGhpcy5lbGFwc2VkU2VjICogMC43KSAqIDAuMjUgKyAxO1xuICAgICAgY29uc3QgaG92ZXJZID0gTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMC45KSAqIDAuMjUgKyAyO1xuICAgICAgY29uc3QgY1B4ID0gdGhpcy5ncmlkVG9TY3JlZW4oaG92ZXJYLCBob3ZlclkpO1xuICAgICAgdGhpcy5jaG9wcGVyU3ByaXRlLnNldFBvc2l0aW9uKGNQeC54LCBjUHgueSkuc2V0Um90YXRpb24oMC4zNSArIE1hdGguc2luKHRoaXMuZWxhcHNlZFNlYykgKiAwLjEpLnNldFZpc2libGUodHJ1ZSk7XG4gICAgICB0aGlzLmRyYXdDaG9wcGVyUm90b3IoY1B4LngsIGNQeC55LCBjZWxsU2l6ZSAqIDAuNjIpO1xuICAgIH0gZWxzZSB7XG4gICAgICBjb25zdCBib2IgPSBNYXRoLnNpbih0aGlzLmVsYXBzZWRTZWMgKiA1LjIpICogMi4yO1xuICAgICAgY29uc3QgY1B4ID0gdGhpcy5ncmlkVG9TY3JlZW4odGhpcy5jaG9wcGVyR3JpZC54LCB0aGlzLmNob3BwZXJHcmlkLnkpO1xuICAgICAgdGhpcy5jaG9wcGVyU3ByaXRlLnNldFBvc2l0aW9uKGNQeC54LCBjUHgueSArIGJvYikuc2V0Um90YXRpb24odGhpcy5jaG9wcGVySGVhZGluZykuc2V0VmlzaWJsZSh0cnVlKTtcbiAgICAgIHRoaXMuZHJhd0Nob3BwZXJSb3RvcihjUHgueCwgY1B4LnkgKyBib2IsIGNlbGxTaXplICogMC42Mik7XG5cbiAgICAgIC8vIEVtZXJhbGQgcmVzY3VlIGhvdmVyIHJpbmcgd2hlbiBob3ZlcmluZyBvbiB0YXJnZXRcbiAgICAgIGlmICh0aGlzLnJlc29sdmVPdXRjb21lID09PSAnc3VjY2VzcycgJiYgdGhpcy5jaG9wcGVyRmxpZ2h0VCA+PSAwLjk1KSB7XG4gICAgICAgIGNvbnN0IGJlYW1QdWxzZSA9IDAuNTUgKyAwLjQ1ICogTWF0aC5zaW4odGhpcy5lbGFwc2VkU2VjICogMTIpO1xuICAgICAgICB0aGlzLmR5bmFtaWNHZnguZmlsbFN0eWxlKENPTE9SX0VNRVJBTEQsIDAuMTYgKiBiZWFtUHVsc2UpO1xuICAgICAgICB0aGlzLmR5bmFtaWNHZnguZmlsbENpcmNsZShjUHgueCwgY1B4LnksIGNlbGxTaXplICogMC45NSk7XG4gICAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lU3R5bGUoMi41LCBDT0xPUl9FTUVSQUxELCAwLjkpO1xuICAgICAgICB0aGlzLmR5bmFtaWNHZnguc3Ryb2tlQ2lyY2xlKGNQeC54LCBjUHgueSwgY2VsbFNpemUgKiAoMC41NSArIDAuMiAqIGJlYW1QdWxzZSkpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIDkuIEhvdmVyIGN1cnNvciByZXRpY2xlICYgY29vcmRpbmF0ZSB0b29sdGlwXG4gICAgaWYgKHRoaXMuc2NyZWVuID09PSAncGxheWluZycgJiYgIXRoaXMucmVzb2x2aW5nICYmIHRoaXMuaG92ZXJHcmlkKSB7XG4gICAgICBjb25zdCBocCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHRoaXMuaG92ZXJHcmlkLngsIHRoaXMuaG92ZXJHcmlkLnkpO1xuICAgICAgY29uc3QgcmV0aWNsZUNvbG9yID1cbiAgICAgICAgdGhpcy5tb2RlID09PSAnYW1iZXInID8gQ09MT1JfQU1CRVIgOiB0aGlzLm1vZGUgPT09ICdjeWFuJyA/IENPTE9SX0NZQU4gOiBDT0xPUl9FTUVSQUxEO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmxpbmVTdHlsZSgyLCByZXRpY2xlQ29sb3IsIDAuOTUpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LnN0cm9rZUNpcmNsZShocC54LCBocC55LCA5KTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5tb3ZlVG8oaHAueCAtIDE0LCBocC55KTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lVG8oaHAueCAtIDYsIGhwLnkpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4Lm1vdmVUbyhocC54ICsgNiwgaHAueSk7XG4gICAgICB0aGlzLmR5bmFtaWNHZngubGluZVRvKGhwLnggKyAxNCwgaHAueSk7XG4gICAgICB0aGlzLmR5bmFtaWNHZngubW92ZVRvKGhwLngsIGhwLnkgLSAxNCk7XG4gICAgICB0aGlzLmR5bmFtaWNHZngubGluZVRvKGhwLngsIGhwLnkgLSA2KTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5tb3ZlVG8oaHAueCwgaHAueSArIDYpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmxpbmVUbyhocC54LCBocC55ICsgMTQpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LnN0cm9rZVBhdGgoKTtcblxuICAgICAgdGhpcy5jb29yZFRvb2x0aXBcbiAgICAgICAgLnNldFRleHQoYCgke3RoaXMuaG92ZXJHcmlkLnh9LCAke3RoaXMuaG92ZXJHcmlkLnl9KWApXG4gICAgICAgIC5zZXRDb2xvcih0aGlzLm1vZGUgPT09ICdhbWJlcicgPyAnI2ZmYWUyYicgOiB0aGlzLm1vZGUgPT09ICdjeWFuJyA/ICcjMDBlNWZmJyA6ICcjMTlkNjhlJylcbiAgICAgICAgLnNldFBvc2l0aW9uKFxuICAgICAgICAgIE1hdGgubWF4KHRoaXMubGF5b3V0LmxlZnQgKyAzMiwgTWF0aC5taW4odGhpcy5sYXlvdXQucmlnaHQgLSAzMiwgaHAueCkpLFxuICAgICAgICAgIE1hdGgubWF4KHRoaXMubGF5b3V0LnRvcCArIDI4LCBocC55IC0gMTYpXG4gICAgICAgIClcbiAgICAgICAgLnNldFZpc2libGUodHJ1ZSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMuY29vcmRUb29sdGlwLnNldFZpc2libGUoZmFsc2UpO1xuICAgIH1cblxuICAgIC8vIDEwLiBTY3JlZW4gZmxhc2ggb3ZlcmxheVxuICAgIGlmICh0aGlzLmZsYXNoUmVjdCkge1xuICAgICAgdGhpcy5mbGFzaFJlY3Quc2V0RmlsbFN0eWxlKHRoaXMuZmxhc2hDb2xvciwgdGhpcy5mbGFzaEFscGhhKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdQbG90dGVkVHJhY2socDE6IEdyaWRQb2ludCwgcDI6IEdyaWRQb2ludCwgY29sb3I6IG51bWJlciwgZGFzaGVkOiBib29sZWFuKTogdm9pZCB7XG4gICAgY29uc3QgYSA9IHRoaXMuZ3JpZFRvU2NyZWVuKHAxLngsIHAxLnkpO1xuICAgIGNvbnN0IGIgPSB0aGlzLmdyaWRUb1NjcmVlbihwMi54LCBwMi55KTtcblxuICAgIGlmICghZGFzaGVkKSB7XG4gICAgICAvLyBTb2Z0IG91dGVyIGdsb3dcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lU3R5bGUoOCwgY29sb3IsIDAuMjIpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4Lm1vdmVUbyhhLngsIGEueSk7XG4gICAgICB0aGlzLmR5bmFtaWNHZngubGluZVRvKGIueCwgYi55KTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5zdHJva2VQYXRoKCk7XG5cbiAgICAgIC8vIEJyaWdodCBpbm5lciBjb3JlXG4gICAgICB0aGlzLmR5bmFtaWNHZngubGluZVN0eWxlKDMsIGNvbG9yLCAwLjk2KTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5iZWdpblBhdGgoKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5tb3ZlVG8oYS54LCBhLnkpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmxpbmVUbyhiLngsIGIueSk7XG4gICAgICB0aGlzLmR5bmFtaWNHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBEYXNoZWQgY3lhbiBvdmVybGF5IHNvIGNvaW5jaWRlbnQgQW1iZXIrQ3lhbiB0cmFja3MgYm90aCByZWFkIGNsZWFybHlcbiAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmh5cG90KGIueCAtIGEueCwgYi55IC0gYS55KTtcbiAgICAgIGNvbnN0IHNlZ0xlbiA9IDE0O1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKGRpc3QgLyBzZWdMZW4pKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lU3R5bGUoMy41LCBjb2xvciwgMC45Nik7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpICs9IDIpIHtcbiAgICAgICAgY29uc3QgdDAgPSBpIC8gc3RlcHM7XG4gICAgICAgIGNvbnN0IHQxID0gTWF0aC5taW4oMSwgKGkgKyAxKSAvIHN0ZXBzKTtcbiAgICAgICAgdGhpcy5keW5hbWljR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgICB0aGlzLmR5bmFtaWNHZngubW92ZVRvKGEueCArIChiLnggLSBhLngpICogdDAsIGEueSArIChiLnkgLSBhLnkpICogdDApO1xuICAgICAgICB0aGlzLmR5bmFtaWNHZngubGluZVRvKGEueCArIChiLnggLSBhLngpICogdDEsIGEueSArIChiLnkgLSBhLnkpICogdDEpO1xuICAgICAgICB0aGlzLmR5bmFtaWNHZnguc3Ryb2tlUGF0aCgpO1xuICAgICAgfVxuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd1ByZXZpZXdUcmFjayhwMTogR3JpZFBvaW50LCBwMjogR3JpZFBvaW50LCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgYSA9IHRoaXMuZ3JpZFRvU2NyZWVuKHAxLngsIHAxLnkpO1xuICAgIGNvbnN0IGIgPSB0aGlzLmdyaWRUb1NjcmVlbihwMi54LCBwMi55KTtcbiAgICBjb25zdCBkaXN0ID0gTWF0aC5oeXBvdChiLnggLSBhLngsIGIueSAtIGEueSk7XG4gICAgY29uc3Qgc2VnTGVuID0gMTA7XG4gICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLmZsb29yKGRpc3QgLyBzZWdMZW4pKTtcbiAgICB0aGlzLmR5bmFtaWNHZngubGluZVN0eWxlKDIsIGNvbG9yLCAwLjY1KTtcbiAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpICs9IDIpIHtcbiAgICAgIGNvbnN0IHQwID0gaSAvIHN0ZXBzO1xuICAgICAgY29uc3QgdDEgPSBNYXRoLm1pbigxLCAoaSArIDEpIC8gc3RlcHMpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5keW5hbWljR2Z4Lm1vdmVUbyhhLnggKyAoYi54IC0gYS54KSAqIHQwLCBhLnkgKyAoYi55IC0gYS55KSAqIHQwKTtcbiAgICAgIHRoaXMuZHluYW1pY0dmeC5saW5lVG8oYS54ICsgKGIueCAtIGEueCkgKiB0MSwgYS55ICsgKGIueSAtIGEueSkgKiB0MSk7XG4gICAgICB0aGlzLmR5bmFtaWNHZnguc3Ryb2tlUGF0aCgpO1xuICAgIH1cbiAgfVxuXG4gIHByaXZhdGUgZHJhd0FuY2hvclBpcChwdDogR3JpZFBvaW50LCBjb2xvcjogbnVtYmVyKTogdm9pZCB7XG4gICAgY29uc3QgcCA9IHRoaXMuZ3JpZFRvU2NyZWVuKHB0LngsIHB0LnkpO1xuICAgIHRoaXMuZHluYW1pY0dmeC5maWxsU3R5bGUoY29sb3IsIDAuMyk7XG4gICAgdGhpcy5keW5hbWljR2Z4LmZpbGxDaXJjbGUocC54LCBwLnksIDEwKTtcbiAgICB0aGlzLmR5bmFtaWNHZnguZmlsbFN0eWxlKGNvbG9yLCAxKTtcbiAgICB0aGlzLmR5bmFtaWNHZnguZmlsbENpcmNsZShwLngsIHAueSwgNSk7XG4gICAgdGhpcy5keW5hbWljR2Z4LmxpbmVTdHlsZSgxLjUsIDB4ZmZmZmZmLCAwLjkpO1xuICAgIHRoaXMuZHluYW1pY0dmeC5zdHJva2VDaXJjbGUocC54LCBwLnksIDUpO1xuICB9XG5cbiAgcHJpdmF0ZSBkcmF3Q2hvcHBlclJvdG9yKHg6IG51bWJlciwgeTogbnVtYmVyLCByYWRpdXM6IG51bWJlcik6IHZvaWQge1xuICAgIHRoaXMucm90b3JHZngubGluZVN0eWxlKDEuNSwgMHhkZmZlZjIsIDAuMjIpO1xuICAgIHRoaXMucm90b3JHZnguc3Ryb2tlQ2lyY2xlKHgsIHksIHJhZGl1cyk7XG4gICAgdGhpcy5yb3RvckdmeC5saW5lU3R5bGUoMiwgMHhlOGZmZjYsIDAuNDUpO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgNDsgaSsrKSB7XG4gICAgICBjb25zdCBhID0gdGhpcy5yb3RvckFuZ2xlICsgKGkgKiBNYXRoLlBJKSAvIDI7XG4gICAgICB0aGlzLnJvdG9yR2Z4LmJlZ2luUGF0aCgpO1xuICAgICAgdGhpcy5yb3RvckdmeC5tb3ZlVG8oeCwgeSk7XG4gICAgICB0aGlzLnJvdG9yR2Z4LmxpbmVUbyh4ICsgTWF0aC5jb3MoYSkgKiByYWRpdXMsIHkgKyBNYXRoLnNpbihhKSAqIHJhZGl1cyk7XG4gICAgICB0aGlzLnJvdG9yR2Z4LnN0cm9rZVBhdGgoKTtcbiAgICB9XG4gIH1cbn1cbiIsICJpbXBvcnQgRXZlbnRFbWl0dGVyIGZyb20gJy4vaW5kZXguanMnXG5cbmV4cG9ydCB7IEV2ZW50RW1pdHRlciB9XG5leHBvcnQgZGVmYXVsdCBFdmVudEVtaXR0ZXJcbiIsICJpbXBvcnQgeyBHcmlkUG9pbnQsIExpbmVhckVxdWF0aW9uLCBNaXNzaW9uQ29uZmlnIH0gZnJvbSAnLi90eXBlcyc7XG5cbmV4cG9ydCBjb25zdCBHUklEX01JTiA9IC02O1xuZXhwb3J0IGNvbnN0IEdSSURfTUFYID0gNjtcblxuLyoqXG4gKiAxMCBwcm9ncmVzc2l2ZSBHcmFkZSA4IE1hdGggbWlzc2lvbnMgY292ZXJpbmc6XG4gKiAtIFBvc2l0aXZlICYgbmVnYXRpdmUgaW50ZWdlciBzbG9wZXNcbiAqIC0gTmVnYXRpdmUgY29vcmRpbmF0ZXMgJiBob3Jpem9udGFsIGxpbmVzXG4gKiAtIFBhcmFsbGVsIGxpbmVzIChObyBTb2x1dGlvbilcbiAqIC0gRnJhY3Rpb25hbCBzbG9wZXMgKDEvMiwgLTIvMywgMy8yKVxuICogLSBDb2luY2lkZW50IC8gb3ZlcmxhcHBpbmcgbGluZXMgKEluZmluaXRlbHkgTWFueSlcbiAqIC0gU3RhbmRhcmQgZm9ybSBlcXVhdGlvbnMgKEF4ICsgQnkgPSBDKVxuICovXG5leHBvcnQgY29uc3QgTUlTU0lPTlM6IE1pc3Npb25Db25maWdbXSA9IFtcbiAge1xuICAgIGlkOiAxLFxuICAgIGNvZGVuYW1lOiAnSEFSQk9SIEVOVFJZJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSB4ICsgMScsXG4gICAgICBhOiAtMSwgYjogMSwgYzogMSxcbiAgICAgIHlJbnRlcmNlcHQ6IDEsXG4gICAgICBzbG9wZVRleHQ6ICcxJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IDIsIHk6IDMgfSxcbiAgICB9LFxuICAgIGN5YW46IHtcbiAgICAgIGRpc3BsYXk6ICd5ID0gLXggKyA1JyxcbiAgICAgIGE6IDEsIGI6IDEsIGM6IDUsXG4gICAgICB5SW50ZXJjZXB0OiA1LFxuICAgICAgc2xvcGVUZXh0OiAnLTEnLFxuICAgICAgc2FtcGxlUG9pbnQ6IHsgeDogMiwgeTogMyB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAndW5pcXVlJyxcbiAgICBpbnRlcnNlY3Rpb246IHsgeDogMiwgeTogMyB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDIsXG4gICAgY29kZW5hbWU6ICdDSEFOTkVMIENST1NTSU5HJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSAyeCAtIDMnLFxuICAgICAgYTogLTIsIGI6IDEsIGM6IC0zLFxuICAgICAgeUludGVyY2VwdDogLTMsXG4gICAgICBzbG9wZVRleHQ6ICcyJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IDIsIHk6IDEgfSxcbiAgICB9LFxuICAgIGN5YW46IHtcbiAgICAgIGRpc3BsYXk6ICd5ID0gLXggKyAzJyxcbiAgICAgIGE6IDEsIGI6IDEsIGM6IDMsXG4gICAgICB5SW50ZXJjZXB0OiAzLFxuICAgICAgc2xvcGVUZXh0OiAnLTEnLFxuICAgICAgc2FtcGxlUG9pbnQ6IHsgeDogMiwgeTogMSB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAndW5pcXVlJyxcbiAgICBpbnRlcnNlY3Rpb246IHsgeDogMiwgeTogMSB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgY29kZW5hbWU6ICdOT1JUSFdFU1QgU1FVQUxMJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSB4ICsgNCcsXG4gICAgICBhOiAtMSwgYjogMSwgYzogNCxcbiAgICAgIHlJbnRlcmNlcHQ6IDQsXG4gICAgICBzbG9wZVRleHQ6ICcxJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IC0yLCB5OiAyIH0sXG4gICAgfSxcbiAgICBjeWFuOiB7XG4gICAgICBkaXNwbGF5OiAneSA9IC0yeCAtIDInLFxuICAgICAgYTogMiwgYjogMSwgYzogLTIsXG4gICAgICB5SW50ZXJjZXB0OiAtMixcbiAgICAgIHNsb3BlVGV4dDogJy0yJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IC0yLCB5OiAyIH0sXG4gICAgfSxcbiAgICBzb2x1dGlvblR5cGU6ICd1bmlxdWUnLFxuICAgIGludGVyc2VjdGlvbjogeyB4OiAtMiwgeTogMiB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDQsXG4gICAgY29kZW5hbWU6ICdTT1VUSEVSTiBEUklGVCcsXG4gICAgYW1iZXI6IHtcbiAgICAgIGRpc3BsYXk6ICd5ID0gLTInLFxuICAgICAgYTogMCwgYjogMSwgYzogLTIsXG4gICAgICB5SW50ZXJjZXB0OiAtMixcbiAgICAgIHNsb3BlVGV4dDogJzAgKGhvcml6b250YWwpJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IC0zLCB5OiAtMiB9LFxuICAgIH0sXG4gICAgY3lhbjoge1xuICAgICAgZGlzcGxheTogJ3kgPSB4ICsgMScsXG4gICAgICBhOiAtMSwgYjogMSwgYzogMSxcbiAgICAgIHlJbnRlcmNlcHQ6IDEsXG4gICAgICBzbG9wZVRleHQ6ICcxJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IC0zLCB5OiAtMiB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAndW5pcXVlJyxcbiAgICBpbnRlcnNlY3Rpb246IHsgeDogLTMsIHk6IC0yIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBjb2RlbmFtZTogJ1RXSU4gQ09OVk9ZJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSAyeCArIDEnLFxuICAgICAgYTogLTIsIGI6IDEsIGM6IDEsXG4gICAgICB5SW50ZXJjZXB0OiAxLFxuICAgICAgc2xvcGVUZXh0OiAnMicsXG4gICAgICBzYW1wbGVQb2ludDogeyB4OiAxLCB5OiAzIH0sXG4gICAgfSxcbiAgICBjeWFuOiB7XG4gICAgICBkaXNwbGF5OiAneSA9IDJ4IC0gMycsXG4gICAgICBhOiAtMiwgYjogMSwgYzogLTMsXG4gICAgICB5SW50ZXJjZXB0OiAtMyxcbiAgICAgIHNsb3BlVGV4dDogJzInLFxuICAgICAgc2FtcGxlUG9pbnQ6IHsgeDogMiwgeTogMSB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAnbm9fc29sdXRpb24nLFxuICAgIGludGVyc2VjdGlvbjogbnVsbCxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIGNvZGVuYW1lOiAnU0hPQUwgVkVDVE9SJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSAoMS8yKXggLSAxJyxcbiAgICAgIGE6IC0xLCBiOiAyLCBjOiAtMixcbiAgICAgIHlJbnRlcmNlcHQ6IC0xLFxuICAgICAgc2xvcGVUZXh0OiAnMS8yJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IDQsIHk6IDEgfSxcbiAgICB9LFxuICAgIGN5YW46IHtcbiAgICAgIGRpc3BsYXk6ICd5ID0gLXggKyA1JyxcbiAgICAgIGE6IDEsIGI6IDEsIGM6IDUsXG4gICAgICB5SW50ZXJjZXB0OiA1LFxuICAgICAgc2xvcGVUZXh0OiAnLTEnLFxuICAgICAgc2FtcGxlUG9pbnQ6IHsgeDogNCwgeTogMSB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAndW5pcXVlJyxcbiAgICBpbnRlcnNlY3Rpb246IHsgeDogNCwgeTogMSB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDcsXG4gICAgY29kZW5hbWU6ICdSRUVGIEFQUFJPQUNIJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSAoLTIvMyl4ICsgMicsXG4gICAgICBhOiAyLCBiOiAzLCBjOiA2LFxuICAgICAgeUludGVyY2VwdDogMixcbiAgICAgIHNsb3BlVGV4dDogJy0yLzMnLFxuICAgICAgc2FtcGxlUG9pbnQ6IHsgeDogMywgeTogMCB9LFxuICAgIH0sXG4gICAgY3lhbjoge1xuICAgICAgZGlzcGxheTogJ3kgPSB4IC0gMycsXG4gICAgICBhOiAtMSwgYjogMSwgYzogLTMsXG4gICAgICB5SW50ZXJjZXB0OiAtMyxcbiAgICAgIHNsb3BlVGV4dDogJzEnLFxuICAgICAgc2FtcGxlUG9pbnQ6IHsgeDogMywgeTogMCB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAndW5pcXVlJyxcbiAgICBpbnRlcnNlY3Rpb246IHsgeDogMywgeTogMCB9LFxuICB9LFxuICB7XG4gICAgaWQ6IDgsXG4gICAgY29kZW5hbWU6ICdTSEFSRUQgQ09SUklET1InLFxuICAgIGFtYmVyOiB7XG4gICAgICBkaXNwbGF5OiAneSA9IC14ICsgMicsXG4gICAgICBhOiAxLCBiOiAxLCBjOiAyLFxuICAgICAgeUludGVyY2VwdDogMixcbiAgICAgIHNsb3BlVGV4dDogJy0xJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IDIsIHk6IDAgfSxcbiAgICB9LFxuICAgIGN5YW46IHtcbiAgICAgIGRpc3BsYXk6ICd4ICsgeSA9IDInLFxuICAgICAgYTogMSwgYjogMSwgYzogMixcbiAgICAgIHlJbnRlcmNlcHQ6IDIsXG4gICAgICBzbG9wZVRleHQ6ICctMScsXG4gICAgICBzYW1wbGVQb2ludDogeyB4OiAtMiwgeTogNCB9LFxuICAgIH0sXG4gICAgc29sdXRpb25UeXBlOiAnaW5maW5pdGUnLFxuICAgIGludGVyc2VjdGlvbjogbnVsbCxcbiAgfSxcbiAge1xuICAgIGlkOiA5LFxuICAgIGNvZGVuYW1lOiAnU1RPUk0gRlJPTlQnLFxuICAgIGFtYmVyOiB7XG4gICAgICBkaXNwbGF5OiAnMnggKyB5ID0gNCcsXG4gICAgICBhOiAyLCBiOiAxLCBjOiA0LFxuICAgICAgeUludGVyY2VwdDogNCxcbiAgICAgIHNsb3BlVGV4dDogJy0yJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IDIsIHk6IDAgfSxcbiAgICB9LFxuICAgIGN5YW46IHtcbiAgICAgIGRpc3BsYXk6ICd5ID0gKDEvMil4IC0gMScsXG4gICAgICBhOiAtMSwgYjogMiwgYzogLTIsXG4gICAgICB5SW50ZXJjZXB0OiAtMSxcbiAgICAgIHNsb3BlVGV4dDogJzEvMicsXG4gICAgICBzYW1wbGVQb2ludDogeyB4OiAyLCB5OiAwIH0sXG4gICAgfSxcbiAgICBzb2x1dGlvblR5cGU6ICd1bmlxdWUnLFxuICAgIGludGVyc2VjdGlvbjogeyB4OiAyLCB5OiAwIH0sXG4gIH0sXG4gIHtcbiAgICBpZDogMTAsXG4gICAgY29kZW5hbWU6ICdERUVQIFNFQSBSRU5ERVpWT1VTJyxcbiAgICBhbWJlcjoge1xuICAgICAgZGlzcGxheTogJ3kgPSAoMy8yKXggLSAyJyxcbiAgICAgIGE6IC0zLCBiOiAyLCBjOiAtNCxcbiAgICAgIHlJbnRlcmNlcHQ6IC0yLFxuICAgICAgc2xvcGVUZXh0OiAnMy8yJyxcbiAgICAgIHNhbXBsZVBvaW50OiB7IHg6IDIsIHk6IDEgfSxcbiAgICB9LFxuICAgIGN5YW46IHtcbiAgICAgIGRpc3BsYXk6ICd4ICsgMnkgPSA0JyxcbiAgICAgIGE6IDEsIGI6IDIsIGM6IDQsXG4gICAgICB5SW50ZXJjZXB0OiAyLFxuICAgICAgc2xvcGVUZXh0OiAnLTEvMicsXG4gICAgICBzYW1wbGVQb2ludDogeyB4OiAyLCB5OiAxIH0sXG4gICAgfSxcbiAgICBzb2x1dGlvblR5cGU6ICd1bmlxdWUnLFxuICAgIGludGVyc2VjdGlvbjogeyB4OiAyLCB5OiAxIH0sXG4gIH0sXG5dO1xuXG5leHBvcnQgZnVuY3Rpb24gcG9pbnRzRXF1YWwocDE6IEdyaWRQb2ludCwgcDI6IEdyaWRQb2ludCk6IGJvb2xlYW4ge1xuICByZXR1cm4gcDEueCA9PT0gcDIueCAmJiBwMS55ID09PSBwMi55O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaXNQb2ludE9uRXF1YXRpb24ocHQ6IEdyaWRQb2ludCwgZXE6IExpbmVhckVxdWF0aW9uKTogYm9vbGVhbiB7XG4gIHJldHVybiBNYXRoLmFicyhlcS5hICogcHQueCArIGVxLmIgKiBwdC55IC0gZXEuYykgPCAxZS02O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gZG9lc1Bsb3R0ZWRMaW5lTWF0Y2hFcXVhdGlvbihcbiAgcHRzOiBHcmlkUG9pbnRbXSxcbiAgZXE6IExpbmVhckVxdWF0aW9uXG4pOiBib29sZWFuIHtcbiAgaWYgKHB0cy5sZW5ndGggPCAyKSByZXR1cm4gZmFsc2U7XG4gIGlmIChwb2ludHNFcXVhbChwdHNbMF0sIHB0c1sxXSkpIHJldHVybiBmYWxzZTtcbiAgcmV0dXJuIGlzUG9pbnRPbkVxdWF0aW9uKHB0c1swXSwgZXEpICYmIGlzUG9pbnRPbkVxdWF0aW9uKHB0c1sxXSwgZXEpO1xufVxuXG4vKipcbiAqIENsaXBzIHRoZSBpbmZpbml0ZSBsaW5lIHRocm91Z2ggcDEgYW5kIHAyIGFnYWluc3QgdGhlIGJveCBbbWluLCBtYXhdIHggW21pbiwgbWF4XS5cbiAqIFJldHVybnMgdHdvIGVuZHBvaW50cyBvbiB0aGUgYm94IGJvdW5kYXJ5LCBvciBudWxsIGlmIHAxID09IHAyIG9yIG5vIGludGVyc2VjdGlvbi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIGNsaXBMaW5lVG9HcmlkKFxuICBwMTogR3JpZFBvaW50LFxuICBwMjogR3JpZFBvaW50LFxuICBtaW5WYWwgPSBHUklEX01JTixcbiAgbWF4VmFsID0gR1JJRF9NQVhcbik6IFtHcmlkUG9pbnQsIEdyaWRQb2ludF0gfCBudWxsIHtcbiAgY29uc3QgZHggPSBwMi54IC0gcDEueDtcbiAgY29uc3QgZHkgPSBwMi55IC0gcDEueTtcbiAgaWYgKE1hdGguYWJzKGR4KSA8IDFlLTkgJiYgTWF0aC5hYnMoZHkpIDwgMWUtOSkgcmV0dXJuIG51bGw7XG5cbiAgY29uc3QgaW50ZXJzZWN0aW9uczogR3JpZFBvaW50W10gPSBbXTtcbiAgY29uc3QgcHVzaFVuaXF1ZSA9ICh4OiBudW1iZXIsIHk6IG51bWJlcikgPT4ge1xuICAgIGlmICh4IDwgbWluVmFsIC0gMWUtNSB8fCB4ID4gbWF4VmFsICsgMWUtNSB8fCB5IDwgbWluVmFsIC0gMWUtNSB8fCB5ID4gbWF4VmFsICsgMWUtNSkge1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBjeCA9IE1hdGgubWF4KG1pblZhbCwgTWF0aC5taW4obWF4VmFsLCB4KSk7XG4gICAgY29uc3QgY3kgPSBNYXRoLm1heChtaW5WYWwsIE1hdGgubWluKG1heFZhbCwgeSkpO1xuICAgIGZvciAoY29uc3QgZXhpc3Rpbmcgb2YgaW50ZXJzZWN0aW9ucykge1xuICAgICAgaWYgKE1hdGguaHlwb3QoZXhpc3RpbmcueCAtIGN4LCBleGlzdGluZy55IC0gY3kpIDwgMWUtNCkgcmV0dXJuO1xuICAgIH1cbiAgICBpbnRlcnNlY3Rpb25zLnB1c2goeyB4OiBjeCwgeTogY3kgfSk7XG4gIH07XG5cbiAgaWYgKE1hdGguYWJzKGR4KSA+IDFlLTkpIHtcbiAgICBjb25zdCB0TGVmdCA9IChtaW5WYWwgLSBwMS54KSAvIGR4O1xuICAgIHB1c2hVbmlxdWUobWluVmFsLCBwMS55ICsgdExlZnQgKiBkeSk7XG4gICAgY29uc3QgdFJpZ2h0ID0gKG1heFZhbCAtIHAxLngpIC8gZHg7XG4gICAgcHVzaFVuaXF1ZShtYXhWYWwsIHAxLnkgKyB0UmlnaHQgKiBkeSk7XG4gIH1cbiAgaWYgKE1hdGguYWJzKGR5KSA+IDFlLTkpIHtcbiAgICBjb25zdCB0Qm90dG9tID0gKG1pblZhbCAtIHAxLnkpIC8gZHk7XG4gICAgcHVzaFVuaXF1ZShwMS54ICsgdEJvdHRvbSAqIGR4LCBtaW5WYWwpO1xuICAgIGNvbnN0IHRUb3AgPSAobWF4VmFsIC0gcDEueSkgLyBkeTtcbiAgICBwdXNoVW5pcXVlKHAxLnggKyB0VG9wICogZHgsIG1heFZhbCk7XG4gIH1cblxuICBpZiAoaW50ZXJzZWN0aW9ucy5sZW5ndGggPCAyKSByZXR1cm4gbnVsbDtcbiAgLy8gU29ydCBkZXRlcm1pbmlzdGljYWxseSBieSB4IHRoZW4geSBzbyBzaGlwIHRyYXZlbCBkaXJlY3Rpb24gaXMgY29uc2lzdGVudFxuICBpbnRlcnNlY3Rpb25zLnNvcnQoKGEsIGIpID0+IChNYXRoLmFicyhhLnggLSBiLngpID4gMWUtNCA/IGEueCAtIGIueCA6IGEueSAtIGIueSkpO1xuICByZXR1cm4gW2ludGVyc2VjdGlvbnNbMF0sIGludGVyc2VjdGlvbnNbaW50ZXJzZWN0aW9ucy5sZW5ndGggLSAxXV07XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiaW1wb3J0IHsgbG9hZFN0YXRlLCBzYXZlU3RhdGUgfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuZXhwb3J0IGludGVyZmFjZSBSYWRhclJlY29yZHMge1xuICBoaWdoU2NvcmU6IG51bWJlcjtcbiAgYmVzdFN0cmVhazogbnVtYmVyO1xufVxuXG5jb25zdCBERUZBVUxUX1JFQ09SRFM6IFJhZGFyUmVjb3JkcyA9IHtcbiAgaGlnaFNjb3JlOiAwLFxuICBiZXN0U3RyZWFrOiAwLFxufTtcblxuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGxvYWRSZWNvcmRzKCk6IFByb21pc2U8UmFkYXJSZWNvcmRzPiB7XG4gIGNvbnN0IHJhdyA9IGF3YWl0IGxvYWRTdGF0ZTxQYXJ0aWFsPFJhZGFyUmVjb3Jkcz4+KCdyYWRhcl9yZXNjdWVfcmVjb3JkcycsIERFRkFVTFRfUkVDT1JEUyk7XG4gIHJldHVybiB7XG4gICAgaGlnaFNjb3JlOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5oaWdoU2NvcmUpID8gTWF0aC5tYXgoMCwgcmF3LmhpZ2hTY29yZSEpIDogMCxcbiAgICBiZXN0U3RyZWFrOiBOdW1iZXIuaXNGaW5pdGUocmF3Py5iZXN0U3RyZWFrKSA/IE1hdGgubWF4KDAsIHJhdy5iZXN0U3RyZWFrISkgOiAwLFxuICB9O1xufVxuXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gc2F2ZVJlY29yZHMocmVjb3JkczogUmFkYXJSZWNvcmRzKTogUHJvbWlzZTx2b2lkPiB7XG4gIGF3YWl0IHNhdmVTdGF0ZSgncmFkYXJfcmVzY3VlX3JlY29yZHMnLCB7XG4gICAgaGlnaFNjb3JlOiBNYXRoLm1heCgwLCBNYXRoLmZsb29yKHJlY29yZHMuaGlnaFNjb3JlKSksXG4gICAgYmVzdFN0cmVhazogTWF0aC5tYXgoMCwgTWF0aC5mbG9vcihyZWNvcmRzLmJlc3RTdHJlYWspKSxcbiAgfSk7XG59XG4iLCAiaW1wb3J0IHsgR2FtZVN0YXRlU25hcHNob3QgfSBmcm9tICcuL3R5cGVzJztcbmltcG9ydCB7IFJhZGFyU2NlbmUgfSBmcm9tICcuL3NjZW5lcy9SYWRhclNjZW5lJztcbmltcG9ydCB7IFJhZGFyQXVkaW8gfSBmcm9tICcuL2F1ZGlvJztcblxuZXhwb3J0IGNsYXNzIFVJQ29udHJvbGxlciB7XG4gIHByaXZhdGUgc2NlbmU6IFJhZGFyU2NlbmU7XG4gIHByaXZhdGUgYXVkaW86IFJhZGFyQXVkaW87XG5cbiAgLy8gRE9NIHJlZnNcbiAgcHJpdmF0ZSBodWRUb3AgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRvcCcpITtcbiAgcHJpdmF0ZSBjb25zb2xlRWwgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGFjdGljYWwtY29uc29sZScpITtcbiAgcHJpdmF0ZSB0aXRsZU92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtb3ZlcmxheScpITtcbiAgcHJpdmF0ZSBnYW1lb3Zlck92ZXJsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZ2FtZW92ZXItb3ZlcmxheScpITtcblxuICBwcml2YXRlIGh1ZE1pc3Npb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLW1pc3Npb24nKSE7XG4gIHByaXZhdGUgaHVkU2NvcmUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXNjb3JlJykhO1xuICBwcml2YXRlIGh1ZFN0cmVhayA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtc3RyZWFrJykhO1xuICBwcml2YXRlIGh1ZEludGVncml0eSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtaW50ZWdyaXR5JykhO1xuICBwcml2YXRlIGJ0bk11dGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW11dGUnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIHBoYXNlQmFubmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLWJhbm5lcicpITtcbiAgcHJpdmF0ZSBwaGFzZVRpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLXRpdGxlJykhO1xuICBwcml2YXRlIHBoYXNlU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3BoYXNlLXN1YicpITtcblxuICBwcml2YXRlIGJ0bkFtYmVyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12ZXNzZWwtYW1iZXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGF0dXNBbWJlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGF0dXMtYW1iZXInKSE7XG4gIHByaXZhdGUgZXFBbWJlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcS1hbWJlcicpITtcbiAgcHJpdmF0ZSBwdHNBbWJlciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwdHMtYW1iZXInKSE7XG5cbiAgcHJpdmF0ZSBidG5DeWFuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2J0bi12ZXNzZWwtY3lhbicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIHN0YXR1c0N5YW4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnc3RhdHVzLWN5YW4nKSE7XG4gIHByaXZhdGUgZXFDeWFuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2VxLWN5YW4nKSE7XG4gIHByaXZhdGUgcHRzQ3lhbiA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwdHMtY3lhbicpITtcblxuICBwcml2YXRlIGJ0bk5vU29sdXRpb24gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLW5vLXNvbHV0aW9uJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSW5maW5pdGUgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLWluZmluaXRlJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgYnRuSGludCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4taGludCcpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGJ0blVuZG8gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXVuZG8nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBidG5DbGVhciA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tY2xlYXInKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja0JveCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1ib3gnKSE7XG5cbiAgcHJpdmF0ZSBidG5TdGFydCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdidG4tc3RhcnQnKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSB0aXRsZUJlc3QgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndGl0bGUtYmVzdCcpITtcblxuICBwcml2YXRlIGdvS2lja2VyID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLWtpY2tlcicpITtcbiAgcHJpdmF0ZSBnb1RpdGxlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXRpdGxlJykhO1xuICBwcml2YXRlIGdvU3ViID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXN1YicpITtcbiAgcHJpdmF0ZSBnb1Njb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXNjb3JlJykhO1xuICBwcml2YXRlIGdvQmVzdCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1iZXN0JykhO1xuICBwcml2YXRlIGdvUmVzY3VlcyA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdnby1yZXNjdWVzJykhO1xuICBwcml2YXRlIGdvU3RyZWFrID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2dvLXN0cmVhaycpITtcbiAgcHJpdmF0ZSBidG5SZXBsYXkgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnYnRuLXJlcGxheScpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgaXNUb3VjaCA9IHdpbmRvdy5tYXRjaE1lZGlhPy4oJyhwb2ludGVyOiBjb2Fyc2UpJykubWF0Y2hlcyA/PyBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcihzY2VuZTogUmFkYXJTY2VuZSwgYXVkaW86IFJhZGFyQXVkaW8pIHtcbiAgICB0aGlzLnNjZW5lID0gc2NlbmU7XG4gICAgdGhpcy5hdWRpbyA9IGF1ZGlvO1xuICAgIHRoaXMuYmluZEV2ZW50cygpO1xuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdzdGF0ZScsIChzbmFwOiBHYW1lU3RhdGVTbmFwc2hvdCkgPT4gdGhpcy5yZW5kZXIoc25hcCkpO1xuICB9XG5cbiAgcHJpdmF0ZSBiaW5kRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuYnRuU3RhcnQuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5SZXBsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLnNjZW5lLnN0YXJ0TmV3R2FtZSgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5NdXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgY29uc3QgbXV0ZWQgPSB0aGlzLmF1ZGlvLnRvZ2dsZU11dGUoKTtcbiAgICAgIHRoaXMuYnRuTXV0ZS50ZXh0Q29udGVudCA9IG11dGVkID8gJ01VVEVEJyA6ICdTRlggT04nO1xuICAgIH0pO1xuXG4gICAgdGhpcy5idG5BbWJlci5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuc2VsZWN0TW9kZSgnYW1iZXInKSk7XG4gICAgdGhpcy5idG5DeWFuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5zZWxlY3RNb2RlKCdjeWFuJykpO1xuICAgIHRoaXMuYnRuTm9Tb2x1dGlvbi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUuZmxhZ1NwZWNpYWxDYXNlKCdub19zb2x1dGlvbicpKTtcbiAgICB0aGlzLmJ0bkluZmluaXRlLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5mbGFnU3BlY2lhbENhc2UoJ2luZmluaXRlJykpO1xuICAgIHRoaXMuYnRuSGludC5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHRoaXMuc2NlbmUudG9nZ2xlSGludCgpKTtcbiAgICB0aGlzLmJ0blVuZG8uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB0aGlzLnNjZW5lLnVuZG9Qb2ludCgpKTtcbiAgICB0aGlzLmJ0bkNsZWFyLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gdGhpcy5zY2VuZS5jbGVhckN1cnJlbnQoKSk7XG5cbiAgICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIChlKSA9PiB7XG4gICAgICBjb25zdCBzbmFwID0gdGhpcy5zY2VuZS5nZXRTdGF0ZVNuYXBzaG90KCk7XG4gICAgICBpZiAoc25hcC5zY3JlZW4gPT09ICd0aXRsZScgJiYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpKSB7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zdGFydE5ld0dhbWUoKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgaWYgKHNuYXAuc2NyZWVuID09PSAnZ2FtZW92ZXInICYmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSkge1xuICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgIHRoaXMuc2NlbmUuc3RhcnROZXdHYW1lKCk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChzbmFwLnNjcmVlbiAhPT0gJ3BsYXlpbmcnKSByZXR1cm47XG5cbiAgICAgIGNvbnN0IGsgPSBlLmtleS50b0xvd2VyQ2FzZSgpO1xuICAgICAgaWYgKGsgPT09ICcxJykgdGhpcy5zY2VuZS5zZWxlY3RNb2RlKCdhbWJlcicpO1xuICAgICAgZWxzZSBpZiAoayA9PT0gJzInKSB0aGlzLnNjZW5lLnNlbGVjdE1vZGUoJ2N5YW4nKTtcbiAgICAgIGVsc2UgaWYgKGsgPT09ICczJykgdGhpcy5zY2VuZS5zZWxlY3RNb2RlKCdkaXNwYXRjaCcpO1xuICAgICAgZWxzZSBpZiAoayA9PT0gJ24nKSB0aGlzLnNjZW5lLmZsYWdTcGVjaWFsQ2FzZSgnbm9fc29sdXRpb24nKTtcbiAgICAgIGVsc2UgaWYgKGsgPT09ICdpJykgdGhpcy5zY2VuZS5mbGFnU3BlY2lhbENhc2UoJ2luZmluaXRlJyk7XG4gICAgICBlbHNlIGlmIChrID09PSAnaCcpIHRoaXMuc2NlbmUudG9nZ2xlSGludCgpO1xuICAgICAgZWxzZSBpZiAoayA9PT0gJ2JhY2tzcGFjZScgfHwgayA9PT0gJ3onKSB0aGlzLnNjZW5lLnVuZG9Qb2ludCgpO1xuICAgICAgZWxzZSBpZiAoayA9PT0gJ3InIHx8IGsgPT09ICdjJykgdGhpcy5zY2VuZS5jbGVhckN1cnJlbnQoKTtcbiAgICAgIGVsc2UgaWYgKGsgPT09ICdtJykge1xuICAgICAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLmJ0bk11dGUudGV4dENvbnRlbnQgPSBtdXRlZCA/ICdNVVRFRCcgOiAnU0ZYIE9OJztcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHB1YmxpYyByZW5kZXIoczogR2FtZVN0YXRlU25hcHNob3QpOiB2b2lkIHtcbiAgICAvLyBTY3JlZW4gdmlzaWJpbGl0eVxuICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC50b2dnbGUoJ2hpZGRlbicsIHMuc2NyZWVuICE9PSAndGl0bGUnKTtcbiAgICB0aGlzLmdhbWVvdmVyT3ZlcmxheS5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCBzLnNjcmVlbiAhPT0gJ2dhbWVvdmVyJyk7XG4gICAgdGhpcy5odWRUb3AuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG4gICAgdGhpcy5jb25zb2xlRWwuY2xhc3NMaXN0LnRvZ2dsZSgnaGlkZGVuJywgcy5zY3JlZW4gIT09ICdwbGF5aW5nJyk7XG5cbiAgICB0aGlzLnRpdGxlQmVzdC50ZXh0Q29udGVudCA9IGBCRVNUIFNDT1JFOiAke3MuaGlnaFNjb3JlfWA7XG4gICAgdGhpcy5idG5NdXRlLnRleHRDb250ZW50ID0gdGhpcy5hdWRpby5pc011dGVkKCkgPyAnTVVURUQnIDogJ1NGWCBPTic7XG5cbiAgICAvLyBUb3AgYmFyXG4gICAgY29uc3QgbU51bSA9IFN0cmluZyhzLm1pc3Npb25JbmRleCArIDEpLnBhZFN0YXJ0KDIsICcwJyk7XG4gICAgY29uc3QgbVRvdCA9IFN0cmluZyhzLm1pc3Npb25Db3VudCkucGFkU3RhcnQoMiwgJzAnKTtcbiAgICB0aGlzLmh1ZE1pc3Npb24udGV4dENvbnRlbnQgPSBgJHttTnVtfSAvICR7bVRvdH1gO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgJHtzLnNjb3JlfWA7XG4gICAgdGhpcy5odWRTdHJlYWsudGV4dENvbnRlbnQgPSBgJHtzLnN0cmVha31gO1xuXG4gICAgY29uc3QgYmFycyA9IHRoaXMuaHVkSW50ZWdyaXR5LnF1ZXJ5U2VsZWN0b3JBbGwoJy5pbnRlZ3JpdHktYmFyJyk7XG4gICAgYmFycy5mb3JFYWNoKChiYXIsIGkpID0+IHtcbiAgICAgIGJhci5jbGFzc0xpc3QudG9nZ2xlKCdsb3N0JywgaSA+PSBzLmxpdmVzKTtcbiAgICB9KTtcblxuICAgIC8vIFBoYXNlIGJhbm5lclxuICAgIGNvbnN0IHZlcmIgPSB0aGlzLmlzVG91Y2ggPyAnVGFwJyA6ICdDbGljayc7XG4gICAgdGhpcy5waGFzZUJhbm5lci5jbGFzc05hbWUgPSBgY29uc29sZS1jYXJkIG1vZGUtJHtzLm1vZGV9YDtcbiAgICBpZiAocy5tb2RlID09PSAnYW1iZXInKSB7XG4gICAgICB0aGlzLnBoYXNlVGl0bGUudGV4dENvbnRlbnQgPSAnU1RFUCAxIFx1MjAyMiBQTE9UIEFNQkVSIFRSQUNLJztcbiAgICAgIHRoaXMucGhhc2VTdWIudGV4dENvbnRlbnQgPVxuICAgICAgICBzLmFtYmVyUG9pbnRzLmxlbmd0aCA9PT0gMFxuICAgICAgICAgID8gYCR7dmVyYn0gMiBncmlkIHBvaW50cyBvbiBBbHBoYSdzIGxpbmUuYFxuICAgICAgICAgIDogYCR7dmVyYn0gYSAybmQgcG9pbnQgdG8gbG9jayBBbHBoYSdzIGxpbmUuYDtcbiAgICB9IGVsc2UgaWYgKHMubW9kZSA9PT0gJ2N5YW4nKSB7XG4gICAgICB0aGlzLnBoYXNlVGl0bGUudGV4dENvbnRlbnQgPSAnU1RFUCAyIFx1MjAyMiBQTE9UIENZQU4gVFJBQ0snO1xuICAgICAgdGhpcy5waGFzZVN1Yi50ZXh0Q29udGVudCA9XG4gICAgICAgIHMuY3lhblBvaW50cy5sZW5ndGggPT09IDBcbiAgICAgICAgICA/IGAke3ZlcmJ9IDIgZ3JpZCBwb2ludHMgb24gQnJhdm8ncyBsaW5lLmBcbiAgICAgICAgICA6IGAke3ZlcmJ9IGEgMm5kIHBvaW50IHRvIGxvY2sgQnJhdm8ncyBsaW5lLmA7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRoaXMucGhhc2VUaXRsZS50ZXh0Q29udGVudCA9ICdTVEVQIDMgXHUyMDIyIERJU1BBVENIIENIT1BQRVInO1xuICAgICAgdGhpcy5waGFzZVN1Yi50ZXh0Q29udGVudCA9IGAke3ZlcmJ9IHRoZSAoeCwgeSkgaW50ZXJzZWN0aW9uIFx1MjAxNCBvciBmbGFnIGEgc3BlY2lhbCByb3V0ZSBiZWxvdy5gO1xuICAgIH1cblxuICAgIC8vIFZlc3NlbCBBbWJlciBjYXJkXG4gICAgdGhpcy5lcUFtYmVyLnRleHRDb250ZW50ID0gcy5hbWJlckVxdWF0aW9uO1xuICAgIGNvbnN0IGFtYmVyRG9uZSA9IHMuYW1iZXJQb2ludHMubGVuZ3RoID09PSAyO1xuICAgIHRoaXMuYnRuQW1iZXIuY2xhc3NMaXN0LnRvZ2dsZSgnYWN0aXZlJywgcy5tb2RlID09PSAnYW1iZXInKTtcbiAgICB0aGlzLmJ0bkFtYmVyLmNsYXNzTGlzdC50b2dnbGUoJ3Bsb3R0ZWQnLCBhbWJlckRvbmUpO1xuICAgIHRoaXMuc3RhdHVzQW1iZXIudGV4dENvbnRlbnQgPSBhbWJlckRvbmUgPyAnTE9DS0VEJyA6IHMubW9kZSA9PT0gJ2FtYmVyJyA/ICdQTE9UVElORycgOiAnUEVORElORyc7XG4gICAgdGhpcy5zdGF0dXNBbWJlci5jbGFzc05hbWUgPSBgdmVzc2VsLXN0YXR1cyAke2FtYmVyRG9uZSA/ICdkb25lJyA6IHMubW9kZSA9PT0gJ2FtYmVyJyA/ICdwbG90dGluZycgOiAnJ31gO1xuICAgIHRoaXMucHRzQW1iZXIudGV4dENvbnRlbnQgPSBgUG9pbnRzOiAke3MuYW1iZXJQb2ludHNbMF0gPyBgKCR7cy5hbWJlclBvaW50c1swXS54fSwke3MuYW1iZXJQb2ludHNbMF0ueX0pYCA6ICctLSd9ICwgJHtzLmFtYmVyUG9pbnRzWzFdID8gYCgke3MuYW1iZXJQb2ludHNbMV0ueH0sJHtzLmFtYmVyUG9pbnRzWzFdLnl9KWAgOiAnLS0nfWA7XG5cbiAgICAvLyBWZXNzZWwgQ3lhbiBjYXJkXG4gICAgdGhpcy5lcUN5YW4udGV4dENvbnRlbnQgPSBzLmN5YW5FcXVhdGlvbjtcbiAgICBjb25zdCBjeWFuRG9uZSA9IHMuY3lhblBvaW50cy5sZW5ndGggPT09IDI7XG4gICAgdGhpcy5idG5DeWFuLmNsYXNzTGlzdC50b2dnbGUoJ2FjdGl2ZScsIHMubW9kZSA9PT0gJ2N5YW4nKTtcbiAgICB0aGlzLmJ0bkN5YW4uY2xhc3NMaXN0LnRvZ2dsZSgncGxvdHRlZCcsIGN5YW5Eb25lKTtcbiAgICB0aGlzLnN0YXR1c0N5YW4udGV4dENvbnRlbnQgPSBjeWFuRG9uZSA/ICdMT0NLRUQnIDogcy5tb2RlID09PSAnY3lhbicgPyAnUExPVFRJTkcnIDogJ1BFTkRJTkcnO1xuICAgIHRoaXMuc3RhdHVzQ3lhbi5jbGFzc05hbWUgPSBgdmVzc2VsLXN0YXR1cyAke2N5YW5Eb25lID8gJ2RvbmUnIDogcy5tb2RlID09PSAnY3lhbicgPyAncGxvdHRpbmcnIDogJyd9YDtcbiAgICB0aGlzLnB0c0N5YW4udGV4dENvbnRlbnQgPSBgUG9pbnRzOiAke3MuY3lhblBvaW50c1swXSA/IGAoJHtzLmN5YW5Qb2ludHNbMF0ueH0sJHtzLmN5YW5Qb2ludHNbMF0ueX0pYCA6ICctLSd9ICwgJHtzLmN5YW5Qb2ludHNbMV0gPyBgKCR7cy5jeWFuUG9pbnRzWzFdLnh9LCR7cy5jeWFuUG9pbnRzWzFdLnl9KWAgOiAnLS0nfWA7XG5cbiAgICAvLyBTcGVjaWFsIGJ1dHRvbnMgaGlnaGxpZ2h0IHdoZW4gcmVhZHlcbiAgICBjb25zdCByZWFkeVRvRGlzcGF0Y2ggPSBhbWJlckRvbmUgJiYgY3lhbkRvbmU7XG4gICAgdGhpcy5idG5Ob1NvbHV0aW9uLmNsYXNzTGlzdC50b2dnbGUoJ2Rpc3BhdGNoLXJlYWR5JywgcmVhZHlUb0Rpc3BhdGNoKTtcbiAgICB0aGlzLmJ0bkluZmluaXRlLmNsYXNzTGlzdC50b2dnbGUoJ2Rpc3BhdGNoLXJlYWR5JywgcmVhZHlUb0Rpc3BhdGNoKTtcbiAgICB0aGlzLmJ0bkhpbnQuY2xhc3NMaXN0LnRvZ2dsZSgnaGludC1hY3RpdmUnLCBzLmhpbnRBY3RpdmUpO1xuXG4gICAgLy8gRmVlZGJhY2sgYm94XG4gICAgaWYgKHMuZmVlZGJhY2spIHtcbiAgICAgIHRoaXMuZmVlZGJhY2tCb3guY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG4gICAgICB0aGlzLmZlZWRiYWNrQm94LmNsYXNzTmFtZSA9IHMuZmVlZGJhY2sua2luZCA9PT0gJ2Vycm9yJyA/ICdlcnJvcicgOiBzLmZlZWRiYWNrLmtpbmQgPT09ICdpbmZvJyA/ICdpbmZvJyA6ICcnO1xuICAgICAgdGhpcy5mZWVkYmFja0JveC50ZXh0Q29udGVudCA9IHMuZmVlZGJhY2sudGV4dDtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mZWVkYmFja0JveC5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB9XG5cbiAgICAvLyBHYW1lIE92ZXIgLyBWaWN0b3J5IFN1bW1hcnlcbiAgICBpZiAocy5zY3JlZW4gPT09ICdnYW1lb3ZlcicpIHtcbiAgICAgIHRoaXMuZ29LaWNrZXIudGV4dENvbnRlbnQgPSBzLnZpY3RvcnkgPyAnQ0FNUEFJR04gQ09NUExFVEUnIDogJ1NJR05BTCBMT1NUJztcbiAgICAgIHRoaXMuZ29UaXRsZS50ZXh0Q29udGVudCA9IHMudmljdG9yeSA/ICdBTEwgUkVTQ1VFUyBDT01QTEVURScgOiAnUkFEQVIgSU5URUdSSVRZIERFUExFVEVEJztcbiAgICAgIHRoaXMuZ29TdWIudGV4dENvbnRlbnQgPSBzLnZpY3RvcnlcbiAgICAgICAgPyAnRXZlcnkgbWFyaXRpbWUgaW50ZXJjZXB0IHBsb3R0ZWQgd2l0aCBwcmVjaXNpb24sIENvbW1hbmRlciEnXG4gICAgICAgIDogJ1JlY2FsaWJyYXRlIHlvdXIgbGluZWFyIHZlY3RvcnMgYW5kIGxhdW5jaCBhIG5ldyByZXNjdWUgc3dlZXAuJztcbiAgICAgIHRoaXMuZ29TY29yZS50ZXh0Q29udGVudCA9IGAke3Muc2NvcmV9YDtcbiAgICAgIHRoaXMuZ29CZXN0LnRleHRDb250ZW50ID0gYCR7cy5oaWdoU2NvcmV9YDtcbiAgICAgIHRoaXMuZ29SZXNjdWVzLnRleHRDb250ZW50ID0gYCR7cy5yZXNjdWVzQ29tcGxldGVkfSAvICR7cy5taXNzaW9uQ291bnR9YDtcbiAgICAgIHRoaXMuZ29TdHJlYWsudGV4dENvbnRlbnQgPSBgJHtzLmJlc3RTdHJlYWt9YDtcbiAgICB9XG4gIH1cbn1cbiIsICIvKipcbiAqIEBmaWxlb3ZlcnZpZXcgRW5naW5lLWFnbm9zdGljIFdlYiBBdWRpbyBwbHVtYmluZyBmb3IgUGlsbG93Zm9ydCBXZWIgZ2FtZXMuXG4gKlxuICogSGFuZGxlcyBmaXJzdC1nZXN0dXJlIEF1ZGlvQ29udGV4dCB1bmxvY2ssIGlmcmFtZS1zYWZlIGBmZXRjaChzdHJpbmcpYCBhdWRpb1xuICogbG9hZGluZywgbG9vcGluZyBCR00gd2l0aCBjcm9zc2ZhZGUvc3RvcCwgcmF0ZS1saW1pdGVkIG9uZS1zaG90IFNGWCwgdm9sdW1lXG4gKiBidXNlcywgYW5kIG9wdGlvbmFsIG11dGUgcGVyc2lzdGVuY2UuIENvbnRhaW5zIG5vIHByZXNldCBzb3VuZHM7IGV4cG9zZXNcbiAqIGBjb250ZXh0YCBhbmQgYHNmeEdhaW5gL2BiZ21HYWluYCBzbyBnYW1lcyB3aXRoIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzIGNhblxuICogY29ubmVjdCBpbnRvIHRoZSBzYW1lIHVubG9ja2VkLCBtdXRlLWF3YXJlIGJ1cy5cbiAqL1xuXG5pbXBvcnQge2xvYWRTdGF0ZSwgc2F2ZVN0YXRlfSBmcm9tICdAcGlsbG93Zm9ydC93ZWIta2l0L3BsYXRmb3JtJztcblxuLyoqIE9wdGlvbnMgZm9yIGNyZWF0ZUF1ZGlvKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1ZGlvT3B0aW9ucyB7XG4gIC8qKiBJbml0aWFsIEJHTSBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC41LiAqL1xuICBiZ21Wb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIFNGWCBidXMgZ2FpbiBpbiBbMCwgMV0uIERlZmF1bHQgMC44LiAqL1xuICBzZnhWb2x1bWU/OiBudW1iZXI7XG4gIC8qKiBJbml0aWFsIG11dGUgc3RhdGUgKG92ZXJyaWRkZW4gaWYgYG11dGVTdG9yYWdlS2V5YCBoYXMgYSBzYXZlZCB2YWx1ZSkuICovXG4gIG11dGVkPzogYm9vbGVhbjtcbiAgLyoqIFdoZW4gc2V0LCBsb2FkcyBhbmQgcGVyc2lzdHMgdGhlIG11dGUgYm9vbGVhbiB1bmRlciB0aGlzIHN0b3JhZ2Uga2V5LiAqL1xuICBtdXRlU3RvcmFnZUtleT86IHN0cmluZztcbiAgLyoqIERlZmF1bHQgbWluaW11bSBtcyBiZXR3ZWVuIGlkZW50aWNhbCBTRlggcGxheXMuIERlZmF1bHQgNDAuICovXG4gIGRlZmF1bHRTZnhNaW5HYXBNcz86IG51bWJlcjtcbiAgLyoqIFRlc3QgaG9vayBmb3Igc3VwcGx5aW5nIGEgZmFrZSBBdWRpb0NvbnRleHQuICovXG4gIGNyZWF0ZUNvbnRleHQ/OiAoKSA9PiBBdWRpb0NvbnRleHQ7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHRoZSBtb25vdG9uaWMgY2xvY2sgKG1zKS4gRGVmYXVsdHMgdG8gYHBlcmZvcm1hbmNlLm5vd2AuICovXG4gIG5vdz86ICgpID0+IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlCZ20oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQmdtUGxheU9wdGlvbnMge1xuICBsb29wPzogYm9vbGVhbjtcbiAgLyoqIFBlci10cmFjayBnYWluIG11bHRpcGxpZXIgaW4gWzAsIDFdLiBEZWZhdWx0IDEuICovXG4gIHZvbHVtZT86IG51bWJlcjtcbiAgLyoqIE9wdGlvbmFsIGZhZGUtaW4vb3V0IGR1cmF0aW9uIGluIG1zLiBEZWZhdWx0IDAuICovXG4gIGZhZGVNcz86IG51bWJlcjtcbn1cblxuLyoqIE9wdGlvbnMgZm9yIHBsYXlTZngoKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgU2Z4UGxheU9wdGlvbnMge1xuICAvKiogUGVyLXBsYXkgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBCYXNlIHBsYXliYWNrIHJhdGUuIERlZmF1bHQgMS4gKi9cbiAgcmF0ZT86IG51bWJlcjtcbiAgLyoqIFJhbmRvbSBcdTAwQjEgcGxheWJhY2sgcmF0ZSBzcHJlYWQgKGUuZy4gMC4wOCBcdTIxOTIgW3JhdGUtMC4wOCwgcmF0ZSswLjA4XSkuICovXG4gIGppdHRlcj86IG51bWJlcjtcbiAgLyoqIE1pbmltdW0gbXMgYmV0d2VlbiBwbGF5cyBvZiB0aGUgc2FtZSBrZXkuIERlZmF1bHRzIHRvIGBkZWZhdWx0U2Z4TWluR2FwTXNgLiAqL1xuICBtaW5HYXBNcz86IG51bWJlcjtcbn1cblxuLyoqIEhhbmRsZSByZXR1cm5lZCBieSBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb01hbmFnZXIge1xuICAvKiogVW5sb2NrZWQgQXVkaW9Db250ZXh0IChudWxsIGJlZm9yZSBmaXJzdCB1bmxvY2sgb3Igd2hlbiB1bnN1cHBvcnRlZCkuICovXG4gIHJlYWRvbmx5IGNvbnRleHQ6IEF1ZGlvQ29udGV4dCB8IG51bGw7XG4gIC8qKiBCR00gZ2FpbiBidXMgZm9yIGN1c3RvbSByb3V0aW5nLiAqL1xuICByZWFkb25seSBiZ21HYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBTRlggZ2FpbiBidXMgZm9yIGN1c3RvbSBXZWIgQXVkaW8gc3ludGhzLiAqL1xuICByZWFkb25seSBzZnhHYWluOiBHYWluTm9kZSB8IG51bGw7XG4gIC8qKiBMYXppbHkgY3JlYXRlcyBhbmQgcmVzdW1lcyB0aGUgQXVkaW9Db250ZXh0OyBzYWZlIHRvIGNhbGwgcmVwZWF0ZWRseS4gKi9cbiAgdW5sb2NrKCk6IFByb21pc2U8dm9pZD47XG4gIC8qKiBQcmVsb2FkcyBuYW1lZCBhdWRpbyBVUkxzIGluIHBhcmFsbGVsOyBuZXZlciByZWplY3RzIG9uIG1pc3NpbmcgZmlsZXMuICovXG4gIGxvYWQoXG4gICAgdHJhY2tzOiBSZWNvcmQ8c3RyaW5nLCBzdHJpbmcgfCBVUkw+LFxuICApOiBQcm9taXNlPHtsb2FkZWQ6IHN0cmluZ1tdOyBmYWlsZWQ6IHN0cmluZ1tdfT47XG4gIC8qKiBQbGF5cyBhIHByZWxvYWRlZCBrZXkgb3IgVVJMIGFzIGxvb3BpbmcgQkdNLiAqL1xuICBwbGF5QmdtKGtleU9yVXJsOiBzdHJpbmcsIG9wdGlvbnM/OiBCZ21QbGF5T3B0aW9ucyk6IHZvaWQ7XG4gIC8qKiBTdG9wcyBhY3RpdmUgQkdNICh3aXRoIG9wdGlvbmFsIGZhZGUtb3V0IGluIG1zKS4gKi9cbiAgc3RvcEJnbShmYWRlTXM/OiBudW1iZXIpOiB2b2lkO1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBhIG9uZS1zaG90IFNGWC4gKi9cbiAgcGxheVNmeChrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogU2Z4UGxheU9wdGlvbnMpOiB2b2lkO1xuICBzZXRNdXRlZChtdXRlZDogYm9vbGVhbik6IHZvaWQ7XG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbjtcbiAgaXNNdXRlZCgpOiBib29sZWFuO1xuICBzZXRCZ21Wb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICBzZXRTZnhWb2x1bWUodm9sdW1lOiBudW1iZXIpOiB2b2lkO1xuICAvKiogU3RvcHMgYXVkaW8sIHJlbW92ZXMgZ2VzdHVyZSBsaXN0ZW5lcnMsIGFuZCBjbG9zZXMgdGhlIEF1ZGlvQ29udGV4dC4gKi9cbiAgZGlzcG9zZSgpOiB2b2lkO1xufVxuXG5mdW5jdGlvbiBjbGFtcDAxKHY6IG51bWJlcik6IG51bWJlciB7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodikgPyBNYXRoLm1pbigxLCBNYXRoLm1heCgwLCB2KSkgOiAwO1xufVxuXG5hc3luYyBmdW5jdGlvbiByZWFkU2F2ZWRNdXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuIHwgbnVsbD4ge1xuICBjb25zdCB2YWwgPSBhd2FpdCBsb2FkU3RhdGU8Ym9vbGVhbiB8IG51bGw+KGtleSwgbnVsbCk7XG4gIHJldHVybiB0eXBlb2YgdmFsID09PSAnYm9vbGVhbicgPyB2YWwgOiBudWxsO1xufVxuXG5mdW5jdGlvbiB3cml0ZVNhdmVkTXV0ZShrZXk6IHN0cmluZywgbXV0ZWQ6IGJvb2xlYW4pOiB2b2lkIHtcbiAgdm9pZCBzYXZlU3RhdGUoa2V5LCBtdXRlZCk7XG59XG5cbi8qKiBDcmVhdGVzIGFuIGVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gbWFuYWdlciB3aXRoIGF1dG9tYXRpYyBnZXN0dXJlIHVubG9jay4gKi9cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVBdWRpbyhvcHRpb25zOiBBdWRpb09wdGlvbnMgPSB7fSk6IEF1ZGlvTWFuYWdlciB7XG4gIGxldCBiZ21Wb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuYmdtVm9sdW1lID8/IDAuNSk7XG4gIGxldCBzZnhWb2x1bWUgPSBjbGFtcDAxKG9wdGlvbnMuc2Z4Vm9sdW1lID8/IDAuOCk7XG4gIGxldCBtdXRlZCA9IEJvb2xlYW4ob3B0aW9ucy5tdXRlZCA/PyBmYWxzZSk7XG4gIGNvbnN0IG11dGVTdG9yYWdlS2V5ID0gb3B0aW9ucy5tdXRlU3RvcmFnZUtleTtcbiAgY29uc3QgZGVmYXVsdFNmeE1pbkdhcE1zID0gTWF0aC5tYXgoMCwgb3B0aW9ucy5kZWZhdWx0U2Z4TWluR2FwTXMgPz8gNDApO1xuICBjb25zdCBub3cgPSBvcHRpb25zLm5vdyA/PyAoKCkgPT4gcGVyZm9ybWFuY2Uubm93KCkpO1xuXG4gIGxldCBjdHg6IEF1ZGlvQ29udGV4dCB8IG51bGwgPSBudWxsO1xuICBsZXQgbWFzdGVyR2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBzZnhHYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IG11dGVFeHBsaWNpdGx5U2V0ID0gZmFsc2U7XG5cbiAgY29uc3QgcmF3Qnl0ZXMgPSBuZXcgTWFwPHN0cmluZywgQXJyYXlCdWZmZXI+KCk7XG4gIGNvbnN0IGRlY29kZWQgPSBuZXcgTWFwPHN0cmluZywgQXVkaW9CdWZmZXI+KCk7XG4gIGNvbnN0IHBlbmRpbmdMb2FkcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPHZvaWQ+PigpO1xuICBjb25zdCByZWdpc3RlcmVkS2V5cyA9IG5ldyBTZXQ8c3RyaW5nPigpO1xuICBjb25zdCBwZW5kaW5nRGVjb2RlcyA9IG5ldyBNYXA8c3RyaW5nLCBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4+KCk7XG4gIGNvbnN0IGxhc3RTZnhBdCA9IG5ldyBNYXA8c3RyaW5nLCBudW1iZXI+KCk7XG5cbiAgbGV0IGN1cnJlbnRCZ206IHtcbiAgICBrZXk6IHN0cmluZztcbiAgICBzb3VyY2U6IEF1ZGlvQnVmZmVyU291cmNlTm9kZTtcbiAgICBnYWluOiBHYWluTm9kZTtcbiAgfSB8IG51bGwgPSBudWxsO1xuICBsZXQgcGVuZGluZ0JnbToge2tleTogc3RyaW5nOyBvcHRzOiBCZ21QbGF5T3B0aW9uc30gfCBudWxsID0gbnVsbDtcbiAgbGV0IGxvYWRpbmdCZ21LZXk6IHN0cmluZyB8IG51bGwgPSBudWxsO1xuICBsZXQgYmdtR2VuZXJhdGlvbiA9IDA7XG5cbiAgaWYgKG11dGVTdG9yYWdlS2V5KSB7XG4gICAgdm9pZCByZWFkU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5KS50aGVuKChzYXZlZCkgPT4ge1xuICAgICAgaWYgKCFkaXNwb3NlZCAmJiAhbXV0ZUV4cGxpY2l0bHlTZXQgJiYgc2F2ZWQgIT09IG51bGwpIHtcbiAgICAgICAgbXV0ZWQgPSBzYXZlZDtcbiAgICAgICAgc3luY0dhaW5zKCk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzeW5jR2FpbnMoKTogdm9pZCB7XG4gICAgaWYgKG1hc3RlckdhaW4pIG1hc3RlckdhaW4uZ2Fpbi52YWx1ZSA9IG11dGVkID8gMCA6IDE7XG4gICAgaWYgKGJnbUdhaW4pIGJnbUdhaW4uZ2Fpbi52YWx1ZSA9IGJnbVZvbHVtZTtcbiAgICBpZiAoc2Z4R2Fpbikgc2Z4R2Fpbi5nYWluLnZhbHVlID0gc2Z4Vm9sdW1lO1xuICB9XG5cbiAgZnVuY3Rpb24gZW5zdXJlQ29udGV4dCgpOiBBdWRpb0NvbnRleHQgfCBudWxsIHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGlmIChjdHgpIHJldHVybiBjdHg7XG4gICAgY29uc3QgY3RvciA9XG4gICAgICBvcHRpb25zLmNyZWF0ZUNvbnRleHQgPz9cbiAgICAgICgoKSA9PiB7XG4gICAgICAgIGNvbnN0IEF1ZGlvQ3R4ID1cbiAgICAgICAgICBnbG9iYWxUaGlzLkF1ZGlvQ29udGV4dCA/P1xuICAgICAgICAgIChnbG9iYWxUaGlzIGFzIHt3ZWJraXRBdWRpb0NvbnRleHQ/OiB0eXBlb2YgQXVkaW9Db250ZXh0fSlcbiAgICAgICAgICAgIC53ZWJraXRBdWRpb0NvbnRleHQ7XG4gICAgICAgIGlmICghQXVkaW9DdHgpIHRocm93IG5ldyBFcnJvcignQXVkaW9Db250ZXh0IHVuYXZhaWxhYmxlJyk7XG4gICAgICAgIHJldHVybiBuZXcgQXVkaW9DdHgoKTtcbiAgICAgIH0pO1xuICAgIHRyeSB7XG4gICAgICBjdHggPSBjdG9yKCk7XG4gICAgICBtYXN0ZXJHYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIGJnbUdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgc2Z4R2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBzZnhHYWluLmNvbm5lY3QobWFzdGVyR2Fpbik7XG4gICAgICBtYXN0ZXJHYWluLmNvbm5lY3QoY3R4LmRlc3RpbmF0aW9uKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9IGNhdGNoIHtcbiAgICAgIGN0eCA9IG51bGw7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiBmZXRjaEJ5dGVzKHVybDogc3RyaW5nIHwgVVJMKTogUHJvbWlzZTxBcnJheUJ1ZmZlciB8IG51bGw+IHtcbiAgICB0cnkge1xuICAgICAgLy8gUGxhaW4gc3RyaW5nIGZldGNoKCkgd29ya3MgaW5zaWRlIHRoZSBibG9iOiBwcmV2aWV3IGlmcmFtZSBicmlkZ2UuXG4gICAgICBjb25zdCByZXMgPSBhd2FpdCBmZXRjaChTdHJpbmcodXJsKSk7XG4gICAgICBpZiAoIXJlcy5vaykgcmV0dXJuIG51bGw7XG4gICAgICByZXR1cm4gYXdhaXQgcmVzLmFycmF5QnVmZmVyKCk7XG4gICAgfSBjYXRjaCB7XG4gICAgICByZXR1cm4gbnVsbDtcbiAgICB9XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiByZXNvbHZlQnVmZmVyKGtleU9yVXJsOiBzdHJpbmcpOiBQcm9taXNlPEF1ZGlvQnVmZmVyIHwgbnVsbD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgY29uc3QgY2FjaGVkID0gZGVjb2RlZC5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChjYWNoZWQpIHJldHVybiBjYWNoZWQ7XG4gICAgY29uc3QgaW5mbGlnaHQgPSBwZW5kaW5nRGVjb2Rlcy5nZXQoa2V5T3JVcmwpO1xuICAgIGlmIChpbmZsaWdodCkgcmV0dXJuIGluZmxpZ2h0O1xuXG4gICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICB0cnkge1xuICAgICAgICBjb25zdCBwZW5kaW5nTG9hZCA9IHBlbmRpbmdMb2Fkcy5nZXQoa2V5T3JVcmwpO1xuICAgICAgICBpZiAocGVuZGluZ0xvYWQpIHtcbiAgICAgICAgICBhd2FpdCBwZW5kaW5nTG9hZDtcbiAgICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICAgIGNvbnN0IGFmdGVyTG9hZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgICBpZiAoYWZ0ZXJMb2FkKSByZXR1cm4gYWZ0ZXJMb2FkO1xuICAgICAgICB9XG4gICAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgICBpZiAoIWF1ZGlvQ3R4KSByZXR1cm4gbnVsbDtcbiAgICAgICAgbGV0IGJ5dGVzID0gcmF3Qnl0ZXMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKCFieXRlcykge1xuICAgICAgICAgIGlmIChyZWdpc3RlcmVkS2V5cy5oYXMoa2V5T3JVcmwpKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBmZXRjaGVkID0gYXdhaXQgZmV0Y2hCeXRlcyhrZXlPclVybCk7XG4gICAgICAgICAgaWYgKCFmZXRjaGVkIHx8IGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBieXRlcyA9IGZldGNoZWQ7XG4gICAgICAgIH1cbiAgICAgICAgLy8gU2xpY2Ugc28gZGVjb2RlQXVkaW9EYXRhIGRldGFjaGluZyB0aGUgYnVmZmVyIGRvZXMgbm90IGNvcnJ1cHQgY2FjaGUuXG4gICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGF1ZGlvQ3R4LmRlY29kZUF1ZGlvRGF0YShieXRlcy5zbGljZSgwKSk7XG4gICAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIGRlY29kZWQuc2V0KGtleU9yVXJsLCBidWYpO1xuICAgICAgICByZXR1cm4gYnVmO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJhd0J5dGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSBmaW5hbGx5IHtcbiAgICAgICAgcGVuZGluZ0RlY29kZXMuZGVsZXRlKGtleU9yVXJsKTtcbiAgICAgIH1cbiAgICB9KSgpO1xuICAgIHBlbmRpbmdEZWNvZGVzLnNldChrZXlPclVybCwgdGFzayk7XG4gICAgcmV0dXJuIHRhc2s7XG4gIH1cblxuICBmdW5jdGlvbiBzdG9wQmdtKGZhZGVNcyA9IDApOiB2b2lkIHtcbiAgICBiZ21HZW5lcmF0aW9uKys7XG4gICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgaWYgKCFjdXJyZW50QmdtKSByZXR1cm47XG4gICAgY29uc3QgYWN0aXZlID0gY3VycmVudEJnbTtcbiAgICBjdXJyZW50QmdtID0gbnVsbDtcbiAgICB0cnkge1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgY3R4ICYmIGFjdGl2ZS5nYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUpIHtcbiAgICAgICAgY29uc3QgdCA9IGN0eC5jdXJyZW50VGltZTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5jYW5jZWxTY2hlZHVsZWRWYWx1ZXM/Lih0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKGFjdGl2ZS5nYWluLmdhaW4udmFsdWUsIHQpO1xuICAgICAgICBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKDAsIHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgICAgYWN0aXZlLnNvdXJjZS5zdG9wKHQgKyBmYWRlTXMgLyAxMDAwKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCgpO1xuICAgICAgfVxuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gU291cmNlIG1heSBhbHJlYWR5IGhhdmUgZW5kZWQuXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRCZ21Ob3coa2V5OiBzdHJpbmcsIG9wdHM6IEJnbVBsYXlPcHRpb25zLCBnZW46IG51bWJlcik6IHZvaWQge1xuICAgIGxvYWRpbmdCZ21LZXkgPSBrZXk7XG4gICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleSkudGhlbigoYnVmZmVyKSA9PiB7XG4gICAgICBpZiAoZ2VuID09PSBiZ21HZW5lcmF0aW9uICYmIGxvYWRpbmdCZ21LZXkgPT09IGtleSkge1xuICAgICAgICBsb2FkaW5nQmdtS2V5ID0gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmIChkaXNwb3NlZCB8fCBnZW4gIT09IGJnbUdlbmVyYXRpb24gfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFiZ21HYWluKSB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGlmIChjdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICAgIHBlbmRpbmdCZ20gPSB7a2V5LCBvcHRzfTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgICAgY29uc3Qgc291cmNlID0gY3R4LmNyZWF0ZUJ1ZmZlclNvdXJjZSgpO1xuICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBjb25zdCB0YXJnZXRWb2wgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgc291cmNlLmJ1ZmZlciA9IGJ1ZmZlcjtcbiAgICAgIHNvdXJjZS5sb29wID0gb3B0cy5sb29wID8/IHRydWU7XG4gICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgIGdhaW4uY29ubmVjdChiZ21HYWluKTtcbiAgICAgIGNvbnN0IGZhZGVNcyA9IE1hdGgubWF4KDAsIG9wdHMuZmFkZU1zID8/IDApO1xuICAgICAgaWYgKGZhZGVNcyA+IDAgJiYgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGdhaW4uZ2Fpbi5zZXRWYWx1ZUF0VGltZT8uKDAsIHQpO1xuICAgICAgICBnYWluLmdhaW4ubGluZWFyUmFtcFRvVmFsdWVBdFRpbWUodGFyZ2V0Vm9sLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSB0YXJnZXRWb2w7XG4gICAgICB9XG4gICAgICBzb3VyY2Uub25lbmRlZCA9ICgpID0+IHtcbiAgICAgICAgaWYgKGN1cnJlbnRCZ20/LnNvdXJjZSA9PT0gc291cmNlKSB7XG4gICAgICAgICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgICAgIH1cbiAgICAgIH07XG4gICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIGN1cnJlbnRCZ20gPSB7a2V5LCBzb3VyY2UsIGdhaW59O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucyA9IHt9KTogdm9pZCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgaWYgKGN1cnJlbnRCZ20/LmtleSA9PT0ga2V5T3JVcmwgfHwgbG9hZGluZ0JnbUtleSA9PT0ga2V5T3JVcmwpIHJldHVybjtcbiAgICBzdG9wQmdtKG9wdHMuZmFkZU1zID8/IDApO1xuICAgIGNvbnN0IGdlbiA9ICsrYmdtR2VuZXJhdGlvbjtcbiAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgcGVuZGluZ0JnbSA9IHtrZXk6IGtleU9yVXJsLCBvcHRzfTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgc3RhcnRCZ21Ob3coa2V5T3JVcmwsIG9wdHMsIGdlbik7XG4gIH1cblxuICBhc3luYyBmdW5jdGlvbiB1bmxvY2soKTogUHJvbWlzZTx2b2lkPiB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuO1xuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGF3YWl0IGF1ZGlvQ3R4LnJlc3VtZSgpO1xuICAgICAgfSBjYXRjaCB7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICB9XG4gICAgaWYgKGF1ZGlvQ3R4LnN0YXRlID09PSAncnVubmluZycpIHtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBpZiAocGVuZGluZ0JnbSAmJiAhZGlzcG9zZWQpIHtcbiAgICAgICAgY29uc3Qge2tleSwgb3B0c30gPSBwZW5kaW5nQmdtO1xuICAgICAgICBwZW5kaW5nQmdtID0gbnVsbDtcbiAgICAgICAgc3RhcnRCZ21Ob3coa2V5LCBvcHRzLCBiZ21HZW5lcmF0aW9uKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICBjb25zdCBhYm9ydCA9IG5ldyBBYm9ydENvbnRyb2xsZXIoKTtcbiAgY29uc3Qgd2luID0gKGdsb2JhbFRoaXMgYXMge3dpbmRvdz86IFdpbmRvd30pLndpbmRvdztcbiAgaWYgKHdpbj8uYWRkRXZlbnRMaXN0ZW5lcikge1xuICAgIGNvbnN0IG9uR2VzdHVyZSA9ICgpID0+IHtcbiAgICAgIHZvaWQgdW5sb2NrKCk7XG4gICAgfTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBvbkdlc3R1cmUsIHtzaWduYWw6IGFib3J0LnNpZ25hbH0pO1xuICAgIHdpbi5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgfVxuXG4gIHJldHVybiB7XG4gICAgZ2V0IGNvbnRleHQoKSB7XG4gICAgICByZXR1cm4gY3R4O1xuICAgIH0sXG4gICAgZ2V0IGJnbUdhaW4oKSB7XG4gICAgICByZXR1cm4gYmdtR2FpbjtcbiAgICB9LFxuICAgIGdldCBzZnhHYWluKCkge1xuICAgICAgcmV0dXJuIHNmeEdhaW47XG4gICAgfSxcbiAgICB1bmxvY2ssXG4gICAgYXN5bmMgbG9hZCh0cmFja3MpIHtcbiAgICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuIHtsb2FkZWQ6IFtdLCBmYWlsZWQ6IE9iamVjdC5rZXlzKHRyYWNrcyl9O1xuICAgICAgY29uc3QgbG9hZGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgY29uc3QgZmFpbGVkOiBzdHJpbmdbXSA9IFtdO1xuICAgICAgYXdhaXQgUHJvbWlzZS5hbGwoXG4gICAgICAgIE9iamVjdC5lbnRyaWVzKHRyYWNrcykubWFwKChba2V5LCB1cmxdKSA9PiB7XG4gICAgICAgICAgcmVnaXN0ZXJlZEtleXMuYWRkKGtleSk7XG4gICAgICAgICAgY29uc3QgdGFzayA9IChhc3luYyAoKSA9PiB7XG4gICAgICAgICAgICBjb25zdCBieXRlcyA9IGF3YWl0IGZldGNoQnl0ZXModXJsKTtcbiAgICAgICAgICAgIGlmICghYnl0ZXMgfHwgZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuICAgICAgICAgICAgaWYgKGN0eCkge1xuICAgICAgICAgICAgICB0cnkge1xuICAgICAgICAgICAgICAgIGNvbnN0IGJ1ZiA9IGF3YWl0IGN0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICAgICAgICAgIGlmIChkaXNwb3NlZCkge1xuICAgICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgICB9XG4gICAgICAgICAgICAgICAgZGVjb2RlZC5zZXQoa2V5LCBidWYpO1xuICAgICAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgICB9IGNhdGNoIHtcbiAgICAgICAgICAgICAgICBmYWlsZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgICAgcmF3Qnl0ZXMuc2V0KGtleSwgYnl0ZXMpO1xuICAgICAgICAgICAgbG9hZGVkLnB1c2goa2V5KTtcbiAgICAgICAgICB9KSgpO1xuICAgICAgICAgIGNvbnN0IHRyYWNrZWQgPSB0YXNrLmZpbmFsbHkoKCkgPT4ge1xuICAgICAgICAgICAgaWYgKHBlbmRpbmdMb2Fkcy5nZXQoa2V5KSA9PT0gdHJhY2tlZCkge1xuICAgICAgICAgICAgICBwZW5kaW5nTG9hZHMuZGVsZXRlKGtleSk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcGVuZGluZ0xvYWRzLnNldChrZXksIHRyYWNrZWQpO1xuICAgICAgICAgIHJldHVybiB0cmFja2VkO1xuICAgICAgICB9KSxcbiAgICAgICk7XG4gICAgICByZXR1cm4ge2xvYWRlZCwgZmFpbGVkfTtcbiAgICB9LFxuICAgIHBsYXlCZ20sXG4gICAgc3RvcEJnbSxcbiAgICBwbGF5U2Z4KGtleU9yVXJsLCBvcHRzID0ge30pIHtcbiAgICAgIGlmIChkaXNwb3NlZCB8fCBtdXRlZCkgcmV0dXJuO1xuICAgICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgICBpZiAoIWF1ZGlvQ3R4IHx8IGF1ZGlvQ3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJyB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgY29uc3QgbWluR2FwID0gb3B0cy5taW5HYXBNcyA/PyBkZWZhdWx0U2Z4TWluR2FwTXM7XG4gICAgICBjb25zdCB0ID0gbm93KCk7XG4gICAgICBjb25zdCBwcmV2ID0gbGFzdFNmeEF0LmdldChrZXlPclVybCk7XG4gICAgICBpZiAobWluR2FwID4gMCAmJiBwcmV2ICE9PSB1bmRlZmluZWQgJiYgdCAtIHByZXYgPCBtaW5HYXApIHJldHVybjtcbiAgICAgIGxhc3RTZnhBdC5zZXQoa2V5T3JVcmwsIHQpO1xuXG4gICAgICB2b2lkIHJlc29sdmVCdWZmZXIoa2V5T3JVcmwpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQgfHwgIWJ1ZmZlciB8fCAhY3R4IHx8ICFzZnhHYWluKSByZXR1cm47XG4gICAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgICAgY29uc3QgZ2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICAgIGNvbnN0IGJhc2VSYXRlID0gb3B0cy5yYXRlID8/IDE7XG4gICAgICAgIGNvbnN0IGppdHRlciA9IG9wdHMuaml0dGVyID8/IDA7XG4gICAgICAgIGlmIChzb3VyY2UucGxheWJhY2tSYXRlKSB7XG4gICAgICAgICAgc291cmNlLnBsYXliYWNrUmF0ZS52YWx1ZSA9XG4gICAgICAgICAgICBqaXR0ZXIgPiAwXG4gICAgICAgICAgICAgID8gTWF0aC5tYXgoMC4yNSwgYmFzZVJhdGUgKyAoTWF0aC5yYW5kb20oKSAqIDIgLSAxKSAqIGppdHRlcilcbiAgICAgICAgICAgICAgOiBiYXNlUmF0ZTtcbiAgICAgICAgfVxuICAgICAgICBnYWluLmdhaW4udmFsdWUgPSBjbGFtcDAxKG9wdHMudm9sdW1lID8/IDEpO1xuICAgICAgICBzb3VyY2UuY29ubmVjdChnYWluKTtcbiAgICAgICAgZ2Fpbi5jb25uZWN0KHNmeEdhaW4pO1xuICAgICAgICBzb3VyY2Uuc3RhcnQoKTtcbiAgICAgIH0pO1xuICAgIH0sXG4gICAgc2V0TXV0ZWQobmV4dCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSBCb29sZWFuKG5leHQpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgfSxcbiAgICB0b2dnbGVNdXRlKCkge1xuICAgICAgbXV0ZUV4cGxpY2l0bHlTZXQgPSB0cnVlO1xuICAgICAgbXV0ZWQgPSAhbXV0ZWQ7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIGlmIChtdXRlU3RvcmFnZUtleSkgd3JpdGVTYXZlZE11dGUobXV0ZVN0b3JhZ2VLZXksIG11dGVkKTtcbiAgICAgIHJldHVybiBtdXRlZDtcbiAgICB9LFxuICAgIGlzTXV0ZWQ6ICgpID0+IG11dGVkLFxuICAgIHNldEJnbVZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIGJnbVZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgc2V0U2Z4Vm9sdW1lKHZvbHVtZSkge1xuICAgICAgc2Z4Vm9sdW1lID0gY2xhbXAwMSh2b2x1bWUpO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgfSxcbiAgICBkaXNwb3NlKCkge1xuICAgICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgICAgc3RvcEJnbSgpO1xuICAgICAgYWJvcnQuYWJvcnQoKTtcbiAgICAgIGNvbnN0IHRvQ2xvc2UgPSBjdHg7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgbWFzdGVyR2FpbiA9IG51bGw7XG4gICAgICBiZ21HYWluID0gbnVsbDtcbiAgICAgIHNmeEdhaW4gPSBudWxsO1xuICAgICAgdm9pZCB0b0Nsb3NlPy5jbG9zZT8uKCkuY2F0Y2goKCkgPT4ge30pO1xuICAgIH0sXG4gIH07XG59XG4iLCAiaW1wb3J0IHsgY3JlYXRlQXVkaW8sIHR5cGUgQXVkaW9NYW5hZ2VyIH0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9hdWRpbyc7XG5cbmNvbnN0IFRSQUNLUzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHtcbiAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9yYWRhci5tcDMnLFxuICBwaW5nOiAnYXNzZXRzL2F1ZGlvL3NmeF9waW5nLndhdicsXG4gIGNsaWNrOiAnYXNzZXRzL2F1ZGlvL3NmeF9jbGljay53YXYnLFxuICBsb2NrOiAnYXNzZXRzL2F1ZGlvL3NmeF9sb2NrLndhdicsXG4gIGRpc3BhdGNoOiAnYXNzZXRzL2F1ZGlvL3NmeF9kaXNwYXRjaC53YXYnLFxuICByZXNjdWU6ICdhc3NldHMvYXVkaW8vc2Z4X3Jlc2N1ZS53YXYnLFxuICBlcnJvcjogJ2Fzc2V0cy9hdWRpby9zZnhfZXJyb3Iud2F2JyxcbiAgY29tcGxldGU6ICdhc3NldHMvYXVkaW8vc2Z4X21pc3Npb25fY29tcGxldGUud2F2Jyxcbn07XG5cbmV4cG9ydCBjbGFzcyBSYWRhckF1ZGlvIHtcbiAgcHJpdmF0ZSBhdWRpbzogQXVkaW9NYW5hZ2VyO1xuICBwcml2YXRlIGxvYWRlZCA9IGZhbHNlO1xuICBwcml2YXRlIGJnbVN0YXJ0ZWQgPSBmYWxzZTtcblxuICBjb25zdHJ1Y3RvcigpIHtcbiAgICB0aGlzLmF1ZGlvID0gY3JlYXRlQXVkaW8oe1xuICAgICAgYmdtVm9sdW1lOiAwLjM0LFxuICAgICAgc2Z4Vm9sdW1lOiAwLjcyLFxuICAgICAgbXV0ZVN0b3JhZ2VLZXk6ICdyYWRhcl9yZXNjdWVfbXV0ZScsXG4gICAgICBkZWZhdWx0U2Z4TWluR2FwTXM6IDQ1LFxuICAgIH0pO1xuICB9XG5cbiAgYXN5bmMgaW5pdCgpOiBQcm9taXNlPHZvaWQ+IHtcbiAgICBpZiAodGhpcy5sb2FkZWQpIHJldHVybjtcbiAgICB0aGlzLmxvYWRlZCA9IHRydWU7XG4gICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKFRSQUNLUyk7XG4gIH1cblxuICB1bmxvY2tBbmRTdGFydEJnbSgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIGlmICghdGhpcy5iZ21TdGFydGVkKSB7XG4gICAgICB0aGlzLmJnbVN0YXJ0ZWQgPSB0cnVlO1xuICAgICAgdGhpcy5hdWRpby5wbGF5QmdtKCdiZ20nLCB7IGxvb3A6IHRydWUsIHZvbHVtZTogMC4zNCwgZmFkZU1zOiA2MDAgfSk7XG4gICAgfVxuICB9XG5cbiAgcGxheUNsaWNrKCk6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgdGhpcy5hdWRpby5wbGF5U2Z4KCdjbGljaycsIHsgdm9sdW1lOiAwLjY1LCBqaXR0ZXI6IDAuMDUgfSk7XG4gIH1cblxuICBwbGF5TG9jaygpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnbG9jaycsIHsgdm9sdW1lOiAwLjc1IH0pO1xuICB9XG5cbiAgcGxheVBpbmcoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3BpbmcnLCB7IHZvbHVtZTogMC40NSB9KTtcbiAgfVxuXG4gIHBsYXlEaXNwYXRjaCgpOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnVubG9jaygpO1xuICAgIHRoaXMuYXVkaW8ucGxheVNmeCgnZGlzcGF0Y2gnLCB7IHZvbHVtZTogMC43MiB9KTtcbiAgfVxuXG4gIHBsYXlSZXNjdWUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ3Jlc2N1ZScsIHsgdm9sdW1lOiAwLjggfSk7XG4gIH1cblxuICBwbGF5RXJyb3IoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2Vycm9yJywgeyB2b2x1bWU6IDAuNzIgfSk7XG4gIH1cblxuICBwbGF5Q29tcGxldGUoKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoJ2NvbXBsZXRlJywgeyB2b2x1bWU6IDAuODIgfSk7XG4gIH1cblxuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW4ge1xuICAgIHRoaXMuYXVkaW8udW5sb2NrKCk7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICB9XG5cbiAgaXNNdXRlZCgpOiBib29sZWFuIHtcbiAgICByZXR1cm4gdGhpcy5hdWRpby5pc011dGVkKCk7XG4gIH1cbn1cbiJdLAogICJtYXBwaW5ncyI6ICI7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7Ozs7O0FBQUE7QUFBQTtBQUFBLGFBQU8sVUFBVSxXQUFXO0FBQUE7QUFBQTs7O0FDQTVCO0FBQUE7QUFBQTtBQUVBLFVBQUksTUFBTSxPQUFPLFVBQVU7QUFBM0IsVUFDSSxTQUFTO0FBU2IsZUFBUyxTQUFTO0FBQUEsTUFBQztBQVNuQixVQUFJLE9BQU8sUUFBUTtBQUNqQixlQUFPLFlBQVksdUJBQU8sT0FBTyxJQUFJO0FBTXJDLFlBQUksQ0FBQyxJQUFJLE9BQU8sRUFBRSxVQUFXLFVBQVM7QUFBQSxNQUN4QztBQVdBLGVBQVMsR0FBRyxJQUFJLFNBQVMsTUFBTTtBQUM3QixhQUFLLEtBQUs7QUFDVixhQUFLLFVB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LFlBQVk7QUFFbEMsU0FBSyxNQUFNLEtBQUs7QUFFaEIsVUFBTSxhQUFhLElBQUksV0FBVztBQUNsQyxlQUFXLFVBQVUsT0FBTyxRQUFRLFdBQVcsUUFBUSxVQUFVO0FBRWpFLFVBQU0sU0FBdUM7QUFBQSxNQUMzQyxNQUFNLGVBQUFDLFFBQU87QUFBQSxNQUNiLFFBQVE7QUFBQSxNQUNSLGlCQUFpQjtBQUFBLE1BQ2pCLE9BQU87QUFBQSxRQUNMLE1BQU0sZUFBQUEsUUFBTyxNQUFNO0FBQUEsUUFDbkIsT0FBTyxPQUFPO0FBQUEsUUFDZCxRQUFRLE9BQU87QUFBQSxNQUNqQjtBQUFBLE1BQ0EsUUFBUTtBQUFBLFFBQ04sV0FBVztBQUFBLFFBQ1gsY0FBYztBQUFBLE1BQ2hCO0FBQUEsTUFDQSxPQUFPLENBQUMsVUFBVTtBQUFBLElBQ3BCO0FBRUEsVUFBTSxPQUFPLElBQUksZUFBQUEsUUFBTyxLQUFLLE1BQU07QUFHbkMsU0FBSyxPQUFPLEtBQUssU0FBUyxNQUFNO0FBQzlCLFlBQU0sU0FBUyxLQUFLO0FBQ3BCLFVBQUksUUFBUTtBQUNWLGVBQU8saUJBQWlCLG9CQUFvQixDQUFDLFVBQVU7QUFDckQsZ0JBQU0sZUFBZTtBQUFBLFFBQ3ZCLENBQUM7QUFBQSxNQUNIO0FBQUEsSUFDRixDQUFDO0FBRUQsVUFBTSxLQUFLLElBQUksYUFBYSxZQUFZLEtBQUs7QUFDN0MsT0FBRyxPQUFPLFdBQVcsaUJBQWlCLENBQUM7QUFHdkMsVUFBTSxTQUFxQjtBQUFBLE1BQ3pCLElBQUksUUFBUTtBQUNWLGVBQU8sV0FBVyxpQkFBaUI7QUFBQSxNQUNyQztBQUFBLE1BQ0EsSUFBSSxTQUFpQjtBQUNuQixjQUFNLFFBQVEsS0FBSyxJQUFJLEdBQUcsS0FBSyxNQUFNLFVBQVUsRUFBRSxDQUFDO0FBQ2xELGNBQU0sS0FBSyxVQUFVO0FBQ3JCLGlCQUFTLElBQUksR0FBRyxJQUFJLE9BQU8sS0FBSztBQUM5QixxQkFBVyxRQUFRLEVBQUU7QUFBQSxRQUN2QjtBQUFBLE1BQ0Y7QUFBQSxNQUNBLFFBQVE7QUFDTixtQkFBVyxVQUFVLElBQUk7QUFBQSxNQUMzQjtBQUFBLE1BQ0EsU0FBUztBQUNQLG1CQUFXLFVBQVUsS0FBSztBQUFBLE1BQzVCO0FBQUEsTUFDQSxlQUFlO0FBQ2IsbUJBQVcsYUFBYTtBQUFBLE1BQzFCO0FBQUEsTUFDQSxjQUFjLEdBQVcsR0FBVztBQUNsQyxtQkFBVyxjQUFjLEVBQUUsR0FBRyxFQUFFLENBQUM7QUFBQSxNQUNuQztBQUFBLE1BQ0EsWUFBWSxNQUFrQztBQUM1QyxtQkFBVyxnQkFBZ0IsSUFBSTtBQUFBLE1BQ2pDO0FBQUEsSUFDRjtBQUVBLFdBQU8sT0FBTztBQUFBLEVBQ2hCO0FBRUEsT0FBSyxLQUFLOyIsCiAgIm5hbWVzIjogWyJFdmVudEVtaXR0ZXIiLCAiaW1wb3J0X3BoYXNlciIsICJFdmVudEVtaXR0ZXIiLCAiUGhhc2VyIiwgIlBoYXNlciJdCn0K
