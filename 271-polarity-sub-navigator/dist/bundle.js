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

  // ../tmp/pf-build-phaser-shim-l0DxLR/phaser-global-shim.cjs
  var require_phaser_global_shim = __commonJS({
    "../tmp/pf-build-phaser-shim-l0DxLR/phaser-global-shim.cjs"(exports, module) {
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

  // src/game/OceanScene.ts
  var import_phaser = __toESM(require_phaser_global_shim());

  // ../home/sandbox/node_modules/eventemitter3/index.mjs
  var import_index = __toESM(require_eventemitter3(), 1);
  var eventemitter3_default = import_index.default;

  // src/game/math.ts
  function makeFactor(label, value) {
    return {
      label,
      value,
      isNegative: value < 0
    };
  }
  function formatCoord(val) {
    const rounded = Math.abs(val) < 1e-9 ? 0 : Math.round(val * 100) / 100;
    if (rounded === 0) return "0";
    const sign = rounded > 0 ? "+" : "";
    return `${sign}${rounded}`;
  }
  function evaluateExpression(parts, slotValues) {
    const steps = [];
    let heading = 1;
    let negativeCount = 0;
    let complete = true;
    for (const part of parts) {
      let f = null;
      if (part.kind === "fixed" && part.factor) {
        f = part.factor;
      } else if (part.kind === "slot" && part.slotIndex !== void 0) {
        f = slotValues[part.slotIndex] ?? null;
        if (!f) complete = false;
      }
      if (f) {
        const flipped = f.isNegative;
        if (flipped) {
          negativeCount += 1;
          heading = heading === 1 ? -1 : 1;
        }
        steps.push({
          label: f.label,
          value: f.value,
          isNegative: f.isNegative,
          flipped,
          headingAfter: heading
        });
      }
    }
    let value = null;
    let valid = true;
    if (complete) {
      let acc = null;
      let pendingOp = "mul";
      for (const part of parts) {
        if (part.kind === "op" && part.op) {
          pendingOp = part.op;
          continue;
        }
        let f = null;
        if (part.kind === "fixed" && part.factor) {
          f = part.factor;
        } else if (part.kind === "slot" && part.slotIndex !== void 0) {
          f = slotValues[part.slotIndex] ?? null;
        }
        if (!f) continue;
        if (acc === null) {
          acc = f.value;
        } else if (pendingOp === "mul") {
          acc = acc * f.value;
        } else {
          if (Math.abs(f.value) < 1e-9) {
            valid = false;
            acc = null;
            break;
          }
          acc = acc / f.value;
        }
      }
      if (acc !== null && valid) {
        value = Math.round(acc * 1e4) / 1e4;
      }
    }
    const parityText = negativeCount === 0 ? "0 negatives \u2192 +Forward" : negativeCount % 2 === 1 ? `${negativeCount} negative${negativeCount > 1 ? "s" : ""} (odd) \u2192 180\xB0 Reverse (-)` : `${negativeCount} negatives (even) \u2192 +Forward`;
    const summaryText = complete ? parityText : `Preview: ${parityText}`;
    return {
      complete,
      valid,
      value,
      negativeCount,
      finalHeading: heading,
      steps,
      summaryText
    };
  }

  // src/game/levels.ts
  var LEVELS = [
    {
      id: 1,
      name: "Polarity Check",
      briefing: "A single negative factor flips your drone 180\xB0 backward.",
      startCoord: 0,
      targetCoord: -12,
      minCoord: -16,
      maxCoord: 16,
      currentKnots: 0.3,
      parts: [
        { kind: "fixed", factor: makeFactor("+4", 4) },
        { kind: "op", op: "mul" },
        { kind: "slot", slotIndex: 0 }
      ],
      slotCount: 1,
      choices: [
        makeFactor("-3", -3),
        makeFactor("+3", 3),
        makeFactor("-4", -4),
        makeFactor("+4", 4),
        makeFactor("-2", -2)
      ],
      kelp: [
        { coord: 12 },
        { coord: -15.5 }
      ]
    },
    {
      id: 2,
      name: "Double Negation",
      briefing: "Negative \xD7 Negative flips 180\xB0 twice\u2014thrusting forward into positive territory!",
      startCoord: 0,
      targetCoord: 15,
      minCoord: -18,
      maxCoord: 18,
      currentKnots: -0.4,
      parts: [
        { kind: "fixed", factor: makeFactor("-5", -5) },
        { kind: "op", op: "mul" },
        { kind: "slot", slotIndex: 0 }
      ],
      slotCount: 1,
      choices: [
        makeFactor("+3", 3),
        makeFactor("-3", -3),
        makeFactor("-5", -5),
        makeFactor("+5", 5),
        makeFactor("-2", -2)
      ],
      kelp: [
        { coord: -15 },
        { coord: -10 }
      ]
    },
    {
      id: 3,
      name: "Half-Step Current",
      briefing: "Multiply by a negative fraction to cut distance and invert heading.",
      startCoord: 0,
      targetCoord: 6,
      minCoord: -14,
      maxCoord: 14,
      currentKnots: 0.5,
      parts: [
        { kind: "fixed", factor: makeFactor("-12", -12) },
        { kind: "op", op: "mul" },
        { kind: "slot", slotIndex: 0 }
      ],
      slotCount: 1,
      choices: [
        makeFactor("+1/2", 0.5),
        makeFactor("-1/2", -0.5),
        makeFactor("-1/4", -0.25),
        makeFactor("+1/4", 0.25),
        makeFactor("-2/3", -2 / 3)
      ],
      kelp: [
        { coord: -6 },
        { coord: 11 }
      ]
    },
    {
      id: 4,
      name: "Decimal Drift",
      briefing: "Use signed decimals to hit exact fractional buoy coordinates.",
      startCoord: 0,
      targetCoord: -7.5,
      minCoord: -14,
      maxCoord: 14,
      currentKnots: -0.5,
      parts: [
        { kind: "fixed", factor: makeFactor("+5", 5) },
        { kind: "op", op: "mul" },
        { kind: "slot", slotIndex: 0 }
      ],
      slotCount: 1,
      choices: [
        makeFactor("+1.5", 1.5),
        makeFactor("-1.5", -1.5),
        makeFactor("-2.5", -2.5),
        makeFactor("-0.5", -0.5),
        makeFactor("+2.5", 2.5)
      ],
      kelp: [
        { coord: 7.5 },
        { coord: -12.5 }
      ]
    },
    {
      id: 5,
      name: "Reverse Division",
      briefing: "Dividing by a negative fraction boosts magnitude and flips polarity! Watch the drifting kelp.",
      startCoord: 0,
      targetCoord: 8,
      minCoord: -12,
      maxCoord: 12,
      currentKnots: 0.6,
      parts: [
        { kind: "fixed", factor: makeFactor("-4", -4) },
        { kind: "op", op: "div" },
        { kind: "slot", slotIndex: 0 }
      ],
      slotCount: 1,
      choices: [
        makeFactor("-2", -2),
        makeFactor("+2", 2),
        makeFactor("-1/2", -0.5),
        makeFactor("+1/2", 0.5),
        makeFactor("-1/4", -0.25)
      ],
      kelp: [
        { coord: -8 },
        { coord: 4, drifting: true, driftSpeed: 1.35, driftPhase: 0.4, driftAmp: 92 }
      ]
    },
    {
      id: 6,
      name: "Decimal Split",
      briefing: "Negative \xF7 Positive stays negative. Time your launch past the swaying kelp!",
      startCoord: 0,
      targetCoord: -9,
      minCoord: -14,
      maxCoord: 14,
      currentKnots: -0.6,
      parts: [
        { kind: "fixed", factor: makeFactor("-4.5", -4.5) },
        { kind: "op", op: "div" },
        { kind: "slot", slotIndex: 0 }
      ],
      slotCount: 1,
      choices: [
        makeFactor("-0.5", -0.5),
        makeFactor("+0.5", 0.5),
        makeFactor("+1.5", 1.5),
        makeFactor("-1.5", -1.5),
        makeFactor("+0.25", 0.25)
      ],
      kelp: [
        { coord: 9 },
        { coord: -4.5, drifting: true, driftSpeed: 1.45, driftPhase: 1.2, driftAmp: 95 }
      ]
    },
    {
      id: 7,
      name: "Triple Polarity",
      briefing: "Program TWO factors! Count your negative signs\u2014odd flips left, even thrusts right.",
      startCoord: 0,
      targetCoord: -9,
      minCoord: -14,
      maxCoord: 14,
      currentKnots: 0.7,
      parts: [
        { kind: "fixed", factor: makeFactor("-3", -3) },
        { kind: "op", op: "mul" },
        { kind: "slot", slotIndex: 0 },
        { kind: "op", op: "mul" },
        { kind: "slot", slotIndex: 1 }
      ],
      slotCount: 2,
      choices: [
        makeFactor("-1.5", -1.5),
        makeFactor("+1.5", 1.5),
        makeFactor("-2", -2),
        makeFactor("+2", 2),
        makeFactor("-3", -3),
        makeFactor("+3", 3)
      ],
      kelp: [
        { coord: 9 },
        { coord: -4.5, drifting: true, driftSpeed: 1.5, driftPhase: 0, driftAmp: 95 }
      ]
    },
    {
      id: 8,
      name: "Abyssal Master",
      briefing: "Combine signed multiplication and fraction division to nail +12 past the trench kelp!",
      startCoord: 0,
      targetCoord: 12,
      minCoord: -16,
      maxCoord: 16,
      currentKnots: -0.8,
      parts: [
        { kind: "paren", paren: "(" },
        { kind: "slot", slotIndex: 0 },
        { kind: "op", op: "mul" },
        { kind: "fixed", factor: makeFactor("-6", -6) },
        { kind: "paren", paren: ")" },
        { kind: "op", op: "div" },
        { kind: "slot", slotIndex: 1 }
      ],
      slotCount: 2,
      choices: [
        makeFactor("-1.5", -1.5),
        makeFactor("+1.5", 1.5),
        makeFactor("-3/4", -0.75),
        makeFactor("+3/4", 0.75),
        makeFactor("-1/2", -0.5),
        makeFactor("+1/2", 0.5)
      ],
      kelp: [
        { coord: -12 },
        { coord: 6, drifting: true, driftSpeed: 1.6, driftPhase: 0.8, driftAmp: 96 }
      ]
    }
  ];

  // src/game/OceanScene.ts
  var OceanScene = class extends import_phaser.default.Scene {
    bus = new eventemitter3_default();
    audio;
    levelIndex = 0;
    phase = "title";
    score = 0;
    lives = 3;
    attemptsOnLevel = 0;
    slotValues = [];
    activeSlotIndex = 0;
    lastEval;
    // Layout metrics
    viewW = 1280;
    viewH = 720;
    trackLeft = 90;
    trackRight = 1190;
    trackY = 320;
    droneBaseScale = 0.34;
    // World objects
    bgTile;
    gridGfx;
    fxGfx;
    axisLabels = [];
    drone;
    buoy;
    buoyLabel;
    droneCoordLabel;
    flipCallout;
    kelpItems = [];
    // Simulation state
    simTime = 0;
    droneCoord = 0;
    droneHeading = 1;
    droneVisualScaleX = 0.34;
    targetVisualScaleX = 0.34;
    flipFlashTimer = 0;
    // Ignition & flight state
    ignitionTimer = 0;
    ignitionStepIdx = -1;
    flightStartCoord = 0;
    flightEndCoord = 0;
    flightElapsed = 0;
    flightDuration = 1.4;
    tangleShakeTimer = 0;
    tangleCoord = 0;
    // Ambient particles
    bubbles = [];
    rings = [];
    streaks = [];
    sonarPingTimer = 0;
    bubbleEmitTimer = 0;
    // Gamepad edge tracking
    prevPadButtons = [];
    constructor() {
      super({ key: "OceanScene" });
    }
    setAudio(audio) {
      this.audio = audio;
    }
    preload() {
      this.load.image("ocean_bg", "assets/backgrounds/ocean_bg.png");
      this.load.image("drone", "assets/sprites/drone.png");
      this.load.image("buoy", "assets/sprites/buoy.png");
      this.load.image("kelp", "assets/sprites/kelp.png");
    }
    create() {
      this.simTime = 0;
      this.bubbles = [];
      this.rings = [];
      this.streaks = [];
      this.axisLabels = [];
      this.kelpItems = [];
      this.viewW = this.scale.width || 1280;
      this.viewH = this.scale.height || 720;
      this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, "ocean_bg").setOrigin(0, 0).setDepth(0);
      this.gridGfx = this.add.graphics().setDepth(2);
      this.buoy = this.add.image(0, 0, "buoy").setOrigin(0.5, 0.68).setDepth(6);
      this.buoyLabel = this.add.text(0, 0, "", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "15px",
        color: "#38e8ff",
        backgroundColor: "rgba(4, 20, 36, 0.85)",
        padding: { x: 6, y: 3 }
      }).setOrigin(0.5, 1).setDepth(12);
      this.drone = this.add.image(0, 0, "drone").setOrigin(0.5, 0.53).setDepth(8);
      this.droneCoordLabel = this.add.text(0, 0, "0", {
        fontFamily: "SpaceMono, monospace",
        fontSize: "13px",
        color: "#ffd43b",
        backgroundColor: "rgba(4, 20, 36, 0.85)",
        padding: { x: 5, y: 2 }
      }).setOrigin(0.5, 1).setDepth(12);
      this.flipCallout = this.add.text(0, 0, "180\xB0 FLIP!", {
        fontFamily: "ChakraPetch, sans-serif",
        fontSize: "16px",
        fontStyle: "bold",
        color: "#ff9f2e",
        stroke: "#041524",
        strokeThickness: 4
      }).setOrigin(0.5, 1).setDepth(15).setAlpha(0);
      this.fxGfx = this.add.graphics().setDepth(10);
      for (let i = 0; i < 24; i++) {
        this.streaks.push({
          x: Math.random() * this.viewW,
          y: Math.random() * this.viewH,
          len: 35 + Math.random() * 80,
          speed: 18 + Math.random() * 34,
          alpha: 0.08 + Math.random() * 0.14
        });
      }
      this.computeLayout();
      this.loadLevel(0, true);
      this.scale.on("resize", this.handleResize, this);
      this.events.once("shutdown", () => {
        this.scale.off("resize", this.handleResize, this);
      });
    }
    handleResize(gameSize) {
      this.viewW = Math.max(320, gameSize.width);
      this.viewH = Math.max(240, gameSize.height);
      if (this.bgTile) {
        this.bgTile.setSize(this.viewW, this.viewH);
        const scaleY = this.viewH / 1024;
        this.bgTile.setTileScale(scaleY, scaleY);
      }
      this.computeLayout();
      this.rebuildAxisLabels();
      this.syncWorldPositions();
    }
    computeLayout() {
      const compact = this.viewH < 480;
      const topMargin = compact ? 52 : 76;
      const bottomMargin = compact ? 132 : 178;
      const sidePad = Math.max(44, Math.min(96, this.viewW * 0.075));
      this.trackLeft = sidePad;
      this.trackRight = this.viewW - sidePad;
      this.trackY = topMargin + (this.viewH - topMargin - bottomMargin) * 0.52;
      const trackSpan = Math.max(260, this.trackRight - this.trackLeft);
      this.droneBaseScale = import_phaser.default.Math.Clamp(trackSpan / 3200, 0.22, 0.38);
      if (this.bgTile) {
        this.bgTile.setSize(this.viewW, this.viewH);
        const bgScale = Math.max(this.viewH / 1024, 0.5);
        this.bgTile.setTileScale(bgScale, bgScale);
      }
      if (this.buoy) {
        const buoyScale = import_phaser.default.Math.Clamp(this.droneBaseScale * 0.92, 0.2, 0.34);
        this.buoy.setScale(buoyScale);
      }
      for (const k of this.kelpItems) {
        k.baseScale = import_phaser.default.Math.Clamp(this.droneBaseScale * 1.12, 0.24, 0.42);
        k.sprite.setScale(k.baseScale);
      }
      this.targetVisualScaleX = this.droneHeading * this.droneBaseScale;
      this.droneVisualScaleX = this.targetVisualScaleX;
      if (this.drone) {
        this.drone.setScale(this.droneVisualScaleX, this.droneBaseScale);
      }
    }
    getCurrentLevel() {
      return LEVELS[this.levelIndex];
    }
    startGame() {
      this.score = 0;
      this.lives = 3;
      this.phase = "programming";
      this.loadLevel(0, false);
      this.audio?.play("ping", { volume: 0.6 });
    }
    loadLevel(index, keepTitlePhase = false) {
      this.levelIndex = import_phaser.default.Math.Clamp(index, 0, LEVELS.length - 1);
      const lvl = this.getCurrentLevel();
      this.slotValues = Array.from({ length: lvl.slotCount }, () => null);
      this.activeSlotIndex = 0;
      this.attemptsOnLevel = 0;
      this.droneCoord = lvl.startCoord;
      this.droneHeading = 1;
      this.targetVisualScaleX = this.droneBaseScale;
      this.droneVisualScaleX = this.droneBaseScale;
      this.tangleShakeTimer = 0;
      this.flipFlashTimer = 0;
      this.ignitionStepIdx = -1;
      if (!keepTitlePhase) {
        this.phase = "programming";
      }
      for (const k of this.kelpItems) {
        k.sprite.destroy();
      }
      this.kelpItems = [];
      const kelpScale = import_phaser.default.Math.Clamp(this.droneBaseScale * 1.12, 0.24, 0.42);
      for (const cfg of lvl.kelp) {
        const sp = this.add.image(this.coordToX(cfg.coord), this.trackY, "kelp").setOrigin(0.5, 0.67).setScale(kelpScale).setDepth(7);
        this.kelpItems.push({
          sprite: sp,
          coord: cfg.coord,
          drifting: Boolean(cfg.drifting),
          driftSpeed: cfg.driftSpeed ?? 1.4,
          driftPhase: cfg.driftPhase ?? 0,
          driftAmp: cfg.driftAmp ?? 90,
          baseScale: kelpScale,
          tangledHit: false
        });
      }
      this.buoy.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      this.drone.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      this.drone.setRotation(0);
      this.rebuildAxisLabels();
      this.recomputeEvaluation(false);
      this.syncWorldPositions();
      this.emitState();
    }
    setActiveSlot(slotIndex) {
      if (this.phase !== "programming") return;
      const lvl = this.getCurrentLevel();
      if (slotIndex < 0 || slotIndex >= lvl.slotCount) return;
      if (this.activeSlotIndex === slotIndex && this.slotValues[slotIndex] !== null) {
        this.slotValues[slotIndex] = null;
        this.audio?.play("click", { rate: 0.85 });
        this.recomputeEvaluation(true);
        this.emitState();
        return;
      }
      this.activeSlotIndex = slotIndex;
      this.audio?.play("click");
      this.emitState();
    }
    selectChipByIndex(chipIndex) {
      if (this.phase !== "programming") return;
      const lvl = this.getCurrentLevel();
      const chip = lvl.choices[chipIndex];
      if (!chip) return;
      const prevHeading = this.lastEval?.finalHeading ?? 1;
      this.slotValues[this.activeSlotIndex] = chip;
      const nextEmpty = this.slotValues.findIndex((s) => s === null);
      if (nextEmpty !== -1) {
        this.activeSlotIndex = nextEmpty;
      }
      this.recomputeEvaluation(true);
      const newHeading = this.lastEval.finalHeading;
      if (newHeading !== prevHeading) {
        this.triggerPolarityFlipVisual(newHeading, chip.isNegative ? "180\xB0 FLIP!" : "FLIPPED!");
      } else {
        this.audio?.play("click", { rate: chip.isNegative ? 0.92 : 1.08 });
        this.spawnPolarityRing(this.drone.x, this.drone.y, newHeading > 0 ? 3729663 : 16752430, 54);
      }
      this.emitState();
    }
    resetExpression() {
      if (this.phase === "igniting" || this.phase === "moving") return;
      const lvl = this.getCurrentLevel();
      this.slotValues = Array.from({ length: lvl.slotCount }, () => null);
      this.activeSlotIndex = 0;
      this.droneCoord = lvl.startCoord;
      this.tangleShakeTimer = 0;
      this.drone.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      this.drone.setRotation(0);
      for (const k of this.kelpItems) {
        k.tangledHit = false;
      }
      this.phase = "programming";
      this.recomputeEvaluation(true);
      this.syncWorldPositions();
      this.audio?.play("click", { rate: 0.8 });
      this.emitState();
    }
    retryAfterRun() {
      if (this.phase !== "tangled" && this.phase !== "missed") return;
      const lvl = this.getCurrentLevel();
      this.droneCoord = lvl.startCoord;
      this.tangleShakeTimer = 0;
      this.drone.clearTint().setTintMode(import_phaser.default.TintModes.MULTIPLY);
      this.drone.setRotation(0);
      for (const k of this.kelpItems) {
        k.tangledHit = false;
      }
      this.phase = "programming";
      this.recomputeEvaluation(false);
      this.syncWorldPositions();
      this.audio?.play("ping", { volume: 0.45, rate: 0.95 });
      this.emitState();
    }
    nextLevel() {
      if (this.levelIndex + 1 < LEVELS.length) {
        this.loadLevel(this.levelIndex + 1, false);
        this.audio?.play("ping", { volume: 0.6, rate: 1.1 });
      } else {
        this.startGame();
      }
    }
    launch() {
      if (this.phase !== "programming") return;
      if (!this.lastEval.complete || !this.lastEval.valid || this.lastEval.value === null) return;
      this.attemptsOnLevel += 1;
      this.phase = "igniting";
      this.ignitionTimer = 0;
      this.ignitionStepIdx = -1;
      this.droneHeading = 1;
      this.targetVisualScaleX = this.droneBaseScale;
      this.emitState();
    }
    recomputeEvaluation(animateHeading) {
      const lvl = this.getCurrentLevel();
      this.lastEval = evaluateExpression(lvl.parts, this.slotValues);
      this.droneHeading = this.lastEval.finalHeading;
      this.targetVisualScaleX = this.droneHeading * this.droneBaseScale;
      if (!animateHeading) {
        this.droneVisualScaleX = this.targetVisualScaleX;
      }
    }
    triggerPolarityFlipVisual(newHeading, text) {
      this.droneHeading = newHeading;
      this.targetVisualScaleX = newHeading * this.droneBaseScale;
      this.flipFlashTimer = 0.72;
      this.flipCallout.setText(text);
      this.flipCallout.setColor(newHeading > 0 ? "#38e8ff" : "#ff9f2e");
      this.flipCallout.setPosition(this.drone.x, this.drone.y - 44);
      this.flipCallout.setAlpha(1);
      this.spawnPolarityRing(this.drone.x, this.drone.y, newHeading > 0 ? 3729663 : 16752430, 78);
      this.audio?.play("flip", { rate: newHeading > 0 ? 1.12 : 0.92 });
    }
    spawnPolarityRing(x, y, color, maxR) {
      this.rings.push({ x, y, r: 10, maxR, color, alpha: 0.95 });
    }
    spawnBubble(x, y, vx, vy, r = 3) {
      if (this.bubbles.length > 90) return;
      this.bubbles.push({
        x,
        y,
        vx,
        vy,
        r,
        alpha: 0.8,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.55
      });
    }
    coordToX(coord) {
      const lvl = this.getCurrentLevel();
      const t = (coord - lvl.minCoord) / (lvl.maxCoord - lvl.minCoord);
      return this.trackLeft + t * (this.trackRight - this.trackLeft);
    }
    rebuildAxisLabels() {
      for (const lbl of this.axisLabels) {
        lbl.destroy();
      }
      this.axisLabels = [];
      const lvl = this.getCurrentLevel();
      const span = lvl.maxCoord - lvl.minCoord;
      const step = span <= 24 ? 2 : 4;
      for (let c = Math.ceil(lvl.minCoord / step) * step; c <= lvl.maxCoord; c += step) {
        const x = this.coordToX(c);
        const isOrigin = c === 0;
        const txt = this.add.text(x, this.trackY + 46, formatCoord(c), {
          fontFamily: "SpaceMono, monospace",
          fontSize: isOrigin ? "14px" : "11px",
          color: isOrigin ? "#ffd43b" : c > 0 ? "#66c9e0" : "#d99a5b"
        }).setOrigin(0.5, 0).setDepth(4);
        this.axisLabels.push(txt);
      }
    }
    syncWorldPositions() {
      const lvl = this.getCurrentLevel();
      const bob = Math.sin(this.simTime * 2.4) * 5;
      const bx = this.coordToX(lvl.targetCoord);
      const by = this.trackY + Math.sin(this.simTime * 2 + 1.1) * 6;
      this.buoy.setPosition(bx, by);
      this.buoyLabel.setText(`TARGET ${formatCoord(lvl.targetCoord)}`);
      this.buoyLabel.setColor(lvl.targetCoord >= 0 ? "#38e8ff" : "#ff9f2e");
      this.buoyLabel.setPosition(bx, by - 58);
      for (const k of this.kelpItems) {
        const kx = this.coordToX(k.coord);
        let ky = this.trackY + Math.sin(this.simTime * 1.8 + k.driftPhase) * 6;
        if (k.drifting) {
          const clampedAmp = Math.min(k.driftAmp, this.viewH < 480 ? 58 : 96);
          ky = this.trackY + Math.sin(this.simTime * k.driftSpeed + k.driftPhase) * clampedAmp;
        }
        k.sprite.setPosition(kx, ky);
        k.sprite.setRotation(Math.sin(this.simTime * 2.2 + k.driftPhase) * 0.07);
      }
      const dx = this.coordToX(this.droneCoord);
      const shakeX = this.tangleShakeTimer > 0 ? Math.sin(this.simTime * 55) * 6 : 0;
      const shakeY = this.tangleShakeTimer > 0 ? Math.cos(this.simTime * 48) * 4 : 0;
      const dy = this.trackY + bob + shakeY;
      this.drone.setPosition(dx + shakeX, dy);
      this.drone.setScale(this.droneVisualScaleX, this.droneBaseScale);
      this.droneCoordLabel.setText(formatCoord(this.droneCoord));
      this.droneCoordLabel.setPosition(dx, dy - 26);
      if (this.flipFlashTimer > 0) {
        this.flipCallout.setPosition(dx, dy - 52 - (0.72 - this.flipFlashTimer) * 26);
        this.flipCallout.setAlpha(Math.min(1, this.flipFlashTimer * 2.2));
      } else {
        this.flipCallout.setAlpha(0);
      }
    }
    stepSimulation(dt) {
      const lvl = this.getCurrentLevel();
      this.simTime += dt;
      if (this.bgTile) {
        this.bgTile.tilePositionX -= lvl.currentKnots * 26 * dt;
      }
      const dir = lvl.currentKnots >= 0 ? 1 : -1;
      for (const s of this.streaks) {
        s.x += dir * s.speed * dt;
        if (s.x > this.viewW + 100) s.x = -100;
        if (s.x < -100) s.x = this.viewW + 100;
      }
      this.sonarPingTimer += dt;
      if (this.sonarPingTimer >= 2.2) {
        this.sonarPingTimer = 0;
        this.spawnPolarityRing(
          this.buoy.x,
          this.buoy.y - 16,
          lvl.targetCoord >= 0 ? 3729663 : 16752430,
          74
        );
      }
      const flipRate = 14;
      this.droneVisualScaleX += (this.targetVisualScaleX - this.droneVisualScaleX) * Math.min(1, dt * flipRate);
      if (this.flipFlashTimer > 0) {
        this.flipFlashTimer = Math.max(0, this.flipFlashTimer - dt);
      }
      if (this.tangleShakeTimer > 0) {
        this.tangleShakeTimer = Math.max(0, this.tangleShakeTimer - dt);
      }
      if (this.phase === "title") {
        this.droneCoord = Math.sin(this.simTime * 0.65) * 4.5;
        const newH = Math.cos(this.simTime * 0.65) >= 0 ? 1 : -1;
        this.droneHeading = newH;
        this.targetVisualScaleX = newH * this.droneBaseScale;
      }
      if (this.phase === "igniting") {
        this.ignitionTimer += dt;
        const stepDuration = 0.34;
        const expectedStep = Math.floor(this.ignitionTimer / stepDuration);
        if (expectedStep > this.ignitionStepIdx && expectedStep < this.lastEval.steps.length) {
          this.ignitionStepIdx = expectedStep;
          const step = this.lastEval.steps[expectedStep];
          this.bus.emit("ignitionStep", expectedStep);
          if (step.flipped) {
            this.triggerPolarityFlipVisual(step.headingAfter, `${step.label} \u2192 180\xB0 FLIP!`);
          } else {
            this.spawnPolarityRing(this.drone.x, this.drone.y, 3729663, 50);
            this.audio?.play("ping", { volume: 0.45, rate: 1.15 });
          }
        }
        if (this.ignitionTimer >= this.lastEval.steps.length * stepDuration + 0.16) {
          this.phase = "moving";
          this.flightStartCoord = lvl.startCoord;
          this.flightEndCoord = import_phaser.default.Math.Clamp(
            this.lastEval.value ?? 0,
            lvl.minCoord,
            lvl.maxCoord
          );
          this.flightElapsed = 0;
          const dist = Math.abs(this.flightEndCoord - this.flightStartCoord);
          this.flightDuration = import_phaser.default.Math.Clamp(0.65 + dist * 0.065, 0.75, 1.85);
          this.audio?.play("thrust", { volume: 0.65 });
          this.emitState();
        }
      }
      if (this.phase === "moving") {
        this.flightElapsed += dt;
        const rawT = Math.min(1, this.flightElapsed / this.flightDuration);
        const easedT = 1 - Math.pow(1 - rawT, 3);
        this.droneCoord = import_phaser.default.Math.Linear(this.flightStartCoord, this.flightEndCoord, easedT);
        this.bubbleEmitTimer += dt;
        if (this.bubbleEmitTimer >= 0.03) {
          this.bubbleEmitTimer = 0;
          const tailX = this.drone.x - this.droneHeading * (this.droneBaseScale * 155);
          this.spawnBubble(
            tailX,
            this.drone.y + (Math.random() - 0.5) * 14,
            -this.droneHeading * (45 + Math.random() * 50),
            -18 - Math.random() * 24,
            2.2 + Math.random() * 2.8
          );
        }
        const droneY = this.trackY + Math.sin(this.simTime * 2.4) * 5;
        for (const k of this.kelpItems) {
          const horizDist = Math.abs(this.droneCoord - k.coord);
          const vertDist = Math.abs(k.sprite.y - droneY);
          if (horizDist < 0.72 && vertDist < 42) {
            k.tangledHit = true;
            this.tangleCoord = k.coord;
            this.handleKelpTangle();
            break;
          }
        }
        if (this.phase === "moving" && rawT >= 1) {
          this.droneCoord = this.lastEval.value ?? this.flightEndCoord;
          this.resolveArrival();
        }
      } else {
        this.bubbleEmitTimer += dt;
        if (this.bubbleEmitTimer >= 0.24) {
          this.bubbleEmitTimer = 0;
          const tailX = this.drone.x - this.droneHeading * (this.droneBaseScale * 140);
          this.spawnBubble(tailX, this.drone.y, -this.droneHeading * 10, -22, 2.2);
        }
      }
      for (let i = this.bubbles.length - 1; i >= 0; i--) {
        const b = this.bubbles[i];
        b.life += dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.alpha = Math.max(0, 0.8 * (1 - b.life / b.maxLife));
        if (b.life >= b.maxLife) {
          this.bubbles.splice(i, 1);
        }
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.r += (r.maxR - r.r) * Math.min(1, dt * 4.5) + 28 * dt;
        r.alpha = Math.max(0, 1 - r.r / r.maxR);
        if (r.r >= r.maxR) {
          this.rings.splice(i, 1);
        }
      }
      this.syncWorldPositions();
      this.drawGraphics();
    }
    handleKelpTangle() {
      this.phase = "tangled";
      this.tangleShakeTimer = 0.55;
      this.lives = Math.max(1, this.lives - 1);
      this.drone.setTint(6744202).setTintMode(import_phaser.default.TintModes.MULTIPLY);
      this.drone.setRotation(this.droneHeading * -0.18);
      this.spawnPolarityRing(this.drone.x, this.drone.y, 16734564, 88);
      this.audio?.play("tangle", { volume: 0.75 });
      this.emitState();
      const lvl = this.getCurrentLevel();
      const wrongSide = lvl.targetCoord > 0 && this.tangleCoord < 0 || lvl.targetCoord < 0 && this.tangleCoord > 0;
      const hint = wrongSide ? `Propellers tangled in kelp at ${formatCoord(this.tangleCoord)}! Your expression sent the drone in the opposite sign direction.` : `Propellers tangled in drifting kelp at ${formatCoord(this.tangleCoord)}! Watch the kelp drift cycle and launch when the lane clears.`;
      this.bus.emit("outcome", {
        kind: "tangled",
        title: "Propellers Tangled!",
        detail: hint,
        primaryLabel: "Retry Sector"
      });
    }
    resolveArrival() {
      const lvl = this.getCurrentLevel();
      const actual = this.lastEval.value ?? 0;
      const hit = Math.abs(actual - lvl.targetCoord) < 0.08;
      if (hit) {
        const bonus = this.attemptsOnLevel === 1 ? 150 : 100;
        this.score += bonus;
        this.buoy.setTint(3470760).setTintMode(import_phaser.default.TintModes.MULTIPLY);
        this.spawnPolarityRing(this.buoy.x, this.buoy.y, 3470760, 110);
        this.spawnPolarityRing(this.buoy.x, this.buoy.y, 3729663, 78);
        const isFinal = this.levelIndex + 1 >= LEVELS.length;
        if (isFinal) {
          this.phase = "victory";
          this.audio?.play("victory", { volume: 0.78 });
          this.emitState();
          this.bus.emit("outcome", {
            kind: "victory",
            title: "All Sectors Navigated!",
            detail: `Exact hit at ${formatCoord(actual)} (+${bonus} pts). Final Score: ${this.score}. You mastered signed rational multiplication & division!`,
            primaryLabel: "Play Again"
          });
        } else {
          this.phase = "captured";
          this.audio?.play("buoy", { volume: 0.75 });
          this.emitState();
          this.bus.emit("outcome", {
            kind: "captured",
            title: "Target Buoy Captured!",
            detail: `Exact hit at ${formatCoord(actual)}! (${this.lastEval.summaryText}) +${bonus} pts`,
            primaryLabel: "Next Sector"
          });
        }
      } else {
        this.phase = "missed";
        this.audio?.play("miss", { volume: 0.7 });
        this.emitState();
        const sameSign = actual >= 0 && lvl.targetCoord >= 0 || actual < 0 && lvl.targetCoord < 0;
        const hint = !sameSign ? `Drone reached ${formatCoord(actual)}, but the buoy is at ${formatCoord(lvl.targetCoord)}. Check your count of negative factors (even = +, odd = -)!` : `Drone reached ${formatCoord(actual)} (right direction!), but target buoy is at ${formatCoord(lvl.targetCoord)}. Adjust your magnitude.`;
        this.bus.emit("outcome", {
          kind: "missed",
          title: `Off Target (${formatCoord(actual)})`,
          detail: hint,
          primaryLabel: "Adjust & Retry"
        });
      }
    }
    drawGraphics() {
      const lvl = this.getCurrentLevel();
      this.gridGfx.clear();
      this.fxGfx.clear();
      this.gridGfx.lineStyle(1, 3729663, 0.08);
      const gridStep = 64;
      for (let x = this.trackLeft; x <= this.trackRight; x += gridStep) {
        this.gridGfx.lineBetween(x, 60, x, this.viewH - 120);
      }
      for (let y = 90; y < this.viewH - 130; y += gridStep) {
        this.gridGfx.lineBetween(this.trackLeft, y, this.trackRight, y);
      }
      for (const s of this.streaks) {
        this.gridGfx.lineStyle(1.5, 8319743, s.alpha);
        this.gridGfx.lineBetween(s.x, s.y, s.x + s.len, s.y);
      }
      const originX = this.coordToX(0);
      this.gridGfx.lineStyle(3, 16752430, 0.45);
      this.gridGfx.lineBetween(this.trackLeft, this.trackY + 34, originX, this.trackY + 34);
      this.gridGfx.lineStyle(3, 3729663, 0.5);
      this.gridGfx.lineBetween(originX, this.trackY + 34, this.trackRight, this.trackY + 34);
      this.gridGfx.lineStyle(2, 16766011, 0.65);
      this.gridGfx.lineBetween(originX, this.trackY - 66, originX, this.trackY + 42);
      this.gridGfx.fillStyle(16766011, 0.9);
      this.gridGfx.fillCircle(originX, this.trackY + 34, 5);
      const span = lvl.maxCoord - lvl.minCoord;
      const majorStep = span <= 24 ? 2 : 4;
      for (let c = Math.ceil(lvl.minCoord); c <= Math.floor(lvl.maxCoord); c += 1) {
        const x = this.coordToX(c);
        const isMajor = c % majorStep === 0;
        const tickColor = c === 0 ? 16766011 : c > 0 ? 3729663 : 16752430;
        this.gridGfx.lineStyle(isMajor ? 2 : 1, tickColor, isMajor ? 0.8 : 0.35);
        this.gridGfx.lineBetween(x, this.trackY + 34 - (isMajor ? 9 : 4), x, this.trackY + 34 + (isMajor ? 9 : 4));
      }
      const targetX = this.coordToX(lvl.targetCoord);
      const targetColor = lvl.targetCoord >= 0 ? 3729663 : 16752430;
      this.gridGfx.lineStyle(2, targetColor, 0.55);
      this.gridGfx.lineBetween(targetX, this.buoy.y + 30, targetX, this.trackY + 34);
      this.gridGfx.fillStyle(targetColor, 0.95);
      this.gridGfx.fillCircle(targetX, this.trackY + 34, 5);
      for (const k of this.kelpItems) {
        if (k.drifting) {
          const distToLane = Math.abs(k.sprite.y - this.trackY);
          const inDanger = distToLane < 46;
          this.fxGfx.lineStyle(2, inDanger ? 16734564 : 3470760, inDanger ? 0.65 : 0.22);
          this.fxGfx.strokeCircle(k.sprite.x, k.sprite.y, inDanger ? 34 : 26);
        }
      }
      if (this.phase === "programming" || this.phase === "igniting" || this.phase === "moving") {
        const vecColor = this.droneHeading > 0 ? 3729663 : 16752430;
        const pulse = 0.8 + 0.2 * Math.sin(this.simTime * 7);
        const noseOffset = this.droneBaseScale * 170;
        const arrowLen = this.phase === "moving" ? 88 : 68 + 10 * Math.sin(this.simTime * 5);
        const startX = this.drone.x + this.droneHeading * noseOffset;
        const endX = startX + this.droneHeading * arrowLen;
        const y = this.drone.y;
        this.fxGfx.lineStyle(8, vecColor, 0.22 * pulse);
        this.fxGfx.lineBetween(startX, y, endX, y);
        this.fxGfx.lineStyle(3, vecColor, 0.95 * pulse);
        this.fxGfx.lineBetween(startX, y, endX, y);
        const headSize = 11;
        this.fxGfx.fillStyle(vecColor, 0.95 * pulse);
        this.fxGfx.fillTriangle(
          endX + this.droneHeading * 6,
          y,
          endX - this.droneHeading * headSize,
          y - headSize * 0.72,
          endX - this.droneHeading * headSize,
          y + headSize * 0.72
        );
      }
      const propX = this.drone.x - this.droneHeading * (this.droneBaseScale * 138);
      const propSpin = Math.sin(this.simTime * (this.phase === "moving" ? 38 : 16));
      this.fxGfx.lineStyle(2.5, 9369087, 0.7);
      this.fxGfx.lineBetween(propX, this.drone.y - 12 * Math.abs(propSpin), propX, this.drone.y + 12 * Math.abs(propSpin));
      for (const b of this.bubbles) {
        this.fxGfx.lineStyle(1.2, 12122111, b.alpha);
        this.fxGfx.strokeCircle(b.x, b.y, b.r);
      }
      for (const r of this.rings) {
        this.fxGfx.lineStyle(2.5, r.color, r.alpha);
        this.fxGfx.strokeCircle(r.x, r.y, r.r);
      }
    }
    pollGamepad() {
      const pads = navigator.getGamepads?.();
      if (!pads) return;
      const pad = pads.find((p) => p && p.connected);
      if (!pad) return;
      const pressed = (idx) => {
        const cur = Boolean(pad.buttons[idx]?.pressed);
        const prev = Boolean(this.prevPadButtons[idx]);
        return cur && !prev;
      };
      if (this.phase === "title" && pressed(0)) {
        this.audio?.unlockAndStartBgm();
        this.startGame();
      } else if (this.phase === "programming") {
        if (pressed(0)) this.launch();
        if (pressed(1)) this.resetExpression();
        if (pressed(14)) this.setActiveSlot(Math.max(0, this.activeSlotIndex - 1));
        if (pressed(15)) this.setActiveSlot(Math.min(this.getCurrentLevel().slotCount - 1, this.activeSlotIndex + 1));
      } else if (this.phase === "captured" && pressed(0)) {
        this.nextLevel();
      } else if ((this.phase === "tangled" || this.phase === "missed") && pressed(0)) {
        this.retryAfterRun();
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    }
    update(_time, delta) {
      const dt = Math.min(delta / 1e3, 0.05);
      this.pollGamepad();
      this.stepSimulation(dt);
    }
    getStateSnapshot() {
      const lvl = this.getCurrentLevel();
      const screen = this.phase === "title" ? "title" : this.phase === "victory" ? "gameover" : "playing";
      return {
        screen,
        phase: this.phase,
        levelIndex: this.levelIndex,
        levelCount: LEVELS.length,
        score: this.score,
        lives: this.lives,
        attemptsOnLevel: this.attemptsOnLevel,
        targetCoord: lvl.targetCoord,
        droneCoord: Math.round(this.droneCoord * 100) / 100,
        droneHeading: this.droneHeading,
        selectedSlots: this.slotValues.map((s) => s?.label ?? null),
        player: {
          x: Math.round(this.drone?.x ?? 0),
          y: Math.round(this.drone?.y ?? 0),
          coord: Math.round(this.droneCoord * 100) / 100,
          heading: this.droneHeading
        }
      };
    }
    getActiveSlotIndex() {
      return this.activeSlotIndex;
    }
    getLastEvaluation() {
      return this.lastEval;
    }
    emitState() {
      this.bus.emit("stateChanged", this.getStateSnapshot(), this.lastEval, this.getCurrentLevel());
    }
  };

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

  // src/game/audio.ts
  var AudioController = class {
    audio;
    loaded = false;
    bgmStarted = false;
    constructor() {
      this.audio = createAudio({
        bgmVolume: 0.34,
        sfxVolume: 0.72,
        muteStorageKey: "polarity_sub_muted",
        defaultSfxMinGapMs: 45
      });
    }
    async preload() {
      if (this.loaded) return;
      this.loaded = true;
      try {
        await this.audio.load({
          bgm: "assets/audio/bgm_ocean.mp3",
          click: "assets/audio/sfx_click.wav",
          ping: "assets/audio/sfx_ping.wav",
          flip: "assets/audio/sfx_flip.wav",
          thrust: "assets/audio/sfx_thrust.wav",
          buoy: "assets/audio/sfx_buoy.wav",
          tangle: "assets/audio/sfx_tangle.wav",
          miss: "assets/audio/sfx_miss.wav",
          victory: "assets/audio/sfx_victory.wav"
        });
      } catch {
      }
    }
    unlockAndStartBgm() {
      this.audio.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm("bgm", { loop: true, volume: 0.34, fadeMs: 600 });
      }
    }
    play(key, opts) {
      this.audio.playSfx(key, opts);
    }
    toggleMute() {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      return muted;
    }
    isMuted() {
      return this.audio.isMuted();
    }
  };

  // src/game/ui.ts
  var UIController = class {
    constructor(scene, audio) {
      this.scene = scene;
      this.audio = audio;
      this.titleOverlay = document.getElementById("title-overlay");
      this.startBtn = document.getElementById("start-btn");
      this.uiLayer = document.getElementById("ui-layer");
      this.hudLevel = document.getElementById("hud-level");
      this.hudSectorName = document.getElementById("hud-sector-name");
      this.hudScore = document.getElementById("hud-score");
      this.hudTargetPlate = document.getElementById("hud-target-plate");
      this.hudTarget = document.getElementById("hud-target");
      this.hudCurrent = document.getElementById("hud-current");
      this.muteBtn = document.getElementById("mute-btn");
      this.eqDisplay = document.getElementById("equation-display");
      this.polarityStrip = document.getElementById("polarity-strip");
      this.chipBank = document.getElementById("chip-bank");
      this.resetBtn = document.getElementById("reset-btn");
      this.launchBtn = document.getElementById("launch-btn");
      this.feedbackBanner = document.getElementById("feedback-banner");
      this.feedbackTitle = document.getElementById("feedback-title");
      this.feedbackDetail = document.getElementById("feedback-detail");
      this.feedbackPrimaryBtn = document.getElementById("feedback-primary-btn");
      this.feedbackSecondaryBtn = document.getElementById("feedback-secondary-btn");
      this.bindControls();
      this.bindSceneEvents();
      this.updateMuteLabel();
    }
    scene;
    audio;
    titleOverlay;
    startBtn;
    uiLayer;
    hudLevel;
    hudSectorName;
    hudScore;
    hudTargetPlate;
    hudTarget;
    hudCurrent;
    muteBtn;
    eqDisplay;
    polarityStrip;
    chipBank;
    resetBtn;
    launchBtn;
    feedbackBanner;
    feedbackTitle;
    feedbackDetail;
    feedbackPrimaryBtn;
    feedbackSecondaryBtn;
    latestPhase = "title";
    eqFactorElements = [];
    bindControls() {
      const handleStart = () => {
        this.audio.unlockAndStartBgm();
        this.titleOverlay.classList.add("hidden");
        this.uiLayer.classList.remove("hidden");
        this.feedbackBanner.classList.add("hidden");
        this.scene.startGame();
      };
      this.startBtn.addEventListener("click", handleStart);
      this.titleOverlay.addEventListener("click", (e) => {
        if (e.target === this.titleOverlay) {
          handleStart();
        }
      });
      this.muteBtn.addEventListener("click", () => {
        this.audio.toggleMute();
        this.updateMuteLabel();
      });
      this.resetBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.feedbackBanner.classList.add("hidden");
        this.scene.resetExpression();
      });
      this.launchBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.feedbackBanner.classList.add("hidden");
        this.scene.launch();
      });
      this.feedbackPrimaryBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.feedbackBanner.classList.add("hidden");
        if (this.latestPhase === "captured" || this.latestPhase === "victory") {
          this.scene.nextLevel();
        } else {
          this.scene.retryAfterRun();
        }
      });
      this.feedbackSecondaryBtn.addEventListener("click", () => {
        this.audio.unlockAndStartBgm();
        this.feedbackBanner.classList.add("hidden");
        this.scene.resetExpression();
      });
      window.addEventListener("keydown", (e) => {
        if (e.repeat) return;
        if (e.key === "m" || e.key === "M") {
          this.audio.toggleMute();
          this.updateMuteLabel();
          return;
        }
        if (this.latestPhase === "title") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleStart();
          }
          return;
        }
        if (this.latestPhase === "captured" || this.latestPhase === "victory") {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.feedbackBanner.classList.add("hidden");
            this.scene.nextLevel();
          }
          return;
        }
        if (this.latestPhase === "tangled" || this.latestPhase === "missed") {
          if (e.key === "Enter" || e.key === " " || e.key === "r" || e.key === "R") {
            e.preventDefault();
            this.feedbackBanner.classList.add("hidden");
            this.scene.retryAfterRun();
          }
          return;
        }
        if (this.latestPhase === "programming") {
          this.audio.unlockAndStartBgm();
          const num = parseInt(e.key, 10);
          if (!Number.isNaN(num) && num >= 1 && num <= 8) {
            this.scene.selectChipByIndex(num - 1);
            return;
          }
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            this.scene.launch();
            return;
          }
          if (e.key === "Backspace" || e.key === "r" || e.key === "R") {
            e.preventDefault();
            this.scene.resetExpression();
            return;
          }
          if (e.key === "ArrowLeft") {
            this.scene.setActiveSlot(Math.max(0, this.scene.getActiveSlotIndex() - 1));
          } else if (e.key === "ArrowRight" || e.key === "Tab") {
            e.preventDefault();
            const lvl = this.scene.getCurrentLevel();
            this.scene.setActiveSlot((this.scene.getActiveSlotIndex() + 1) % lvl.slotCount);
          }
        }
      });
    }
    bindSceneEvents() {
      this.scene.bus.on("stateChanged", (snap, evalRes, level) => {
        this.renderState(snap, evalRes, level);
      });
      this.scene.bus.on("ignitionStep", (stepIndex) => {
        this.eqFactorElements.forEach((el, idx) => {
          el.classList.toggle("pulse-step", idx === stepIndex);
        });
      });
      this.scene.bus.on("outcome", (payload) => {
        this.feedbackBanner.classList.remove("hidden", "success", "danger", "warn");
        if (payload.kind === "captured" || payload.kind === "victory") {
          this.feedbackBanner.classList.add("success");
        } else if (payload.kind === "tangled") {
          this.feedbackBanner.classList.add("danger");
        } else {
          this.feedbackBanner.classList.add("warn");
        }
        this.feedbackTitle.textContent = payload.title;
        this.feedbackDetail.textContent = payload.detail;
        this.feedbackPrimaryBtn.textContent = payload.primaryLabel;
        this.feedbackSecondaryBtn.classList.toggle("hidden", !payload.showSecondary);
      });
    }
    updateMuteLabel() {
      this.muteBtn.textContent = this.audio.isMuted() ? "MUTED" : "AUDIO ON";
    }
    renderState(snap, evalRes, level) {
      this.latestPhase = snap.phase;
      if (snap.phase === "title") {
        this.titleOverlay.classList.remove("hidden");
        this.uiLayer.classList.add("hidden");
        return;
      }
      this.titleOverlay.classList.add("hidden");
      this.uiLayer.classList.remove("hidden");
      if (snap.phase === "programming" || snap.phase === "igniting" || snap.phase === "moving") {
        this.feedbackBanner.classList.add("hidden");
      }
      this.hudLevel.textContent = `${snap.levelIndex + 1} / ${snap.levelCount}`;
      this.hudSectorName.textContent = level.name;
      this.hudScore.textContent = `SCORE ${snap.score}`;
      this.hudTarget.textContent = formatCoord(level.targetCoord);
      this.hudTargetPlate.classList.toggle("neg", level.targetCoord < 0);
      const kt = Math.abs(level.currentKnots).toFixed(1);
      const arrow = level.currentKnots >= 0 ? "\u2192" : "\u2190";
      this.hudCurrent.textContent = `${kt} kt ${arrow}`;
      this.eqDisplay.innerHTML = "";
      this.eqFactorElements = [];
      const activeSlot = this.scene.getActiveSlotIndex();
      for (const part of level.parts) {
        if (part.kind === "paren") {
          const sp = document.createElement("span");
          sp.className = "eq-paren";
          sp.textContent = part.paren ?? "";
          this.eqDisplay.appendChild(sp);
        } else if (part.kind === "op") {
          const sp = document.createElement("span");
          sp.className = "eq-op";
          sp.textContent = part.op === "mul" ? "\xD7" : "\xF7";
          this.eqDisplay.appendChild(sp);
        } else if (part.kind === "fixed" && part.factor) {
          const sp = document.createElement("span");
          sp.className = `eq-token ${part.factor.isNegative ? "neg" : "pos"}`;
          sp.textContent = part.factor.label;
          this.eqDisplay.appendChild(sp);
          this.eqFactorElements.push(sp);
        } else if (part.kind === "slot" && part.slotIndex !== void 0) {
          const sIdx = part.slotIndex;
          const chosenLabel = snap.selectedSlots[sIdx];
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "eq-slot";
          if (sIdx === activeSlot && snap.phase === "programming") {
            btn.classList.add("active");
          }
          if (chosenLabel !== null) {
            const isNeg = chosenLabel.startsWith("-");
            btn.classList.add("filled", isNeg ? "neg" : "pos");
            btn.textContent = chosenLabel;
          } else {
            btn.textContent = "?";
          }
          btn.disabled = snap.phase !== "programming";
          btn.addEventListener("click", () => {
            this.audio.unlockAndStartBgm();
            this.scene.setActiveSlot(sIdx);
          });
          this.eqDisplay.appendChild(btn);
          this.eqFactorElements.push(btn);
        }
      }
      this.polarityStrip.innerHTML = "";
      for (const step of evalRes.steps) {
        const badge = document.createElement("span");
        badge.className = `pol-badge ${step.isNegative ? "neg" : "pos"}`;
        badge.textContent = step.isNegative ? `${step.label} \u21BB180\xB0` : `${step.label} \u2192`;
        this.polarityStrip.appendChild(badge);
      }
      const summary = document.createElement("span");
      summary.className = "pol-summary";
      summary.style.color = evalRes.finalHeading > 0 ? "#38e8ff" : "#ff9f2e";
      summary.textContent = evalRes.summaryText;
      this.polarityStrip.appendChild(summary);
      this.chipBank.innerHTML = "";
      level.choices.forEach((chip, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `factor-chip ${chip.isNegative ? "neg" : "pos"}`;
        btn.disabled = snap.phase !== "programming";
        const keyHint = document.createElement("span");
        keyHint.className = "chip-key";
        keyHint.textContent = String(idx + 1);
        btn.appendChild(keyHint);
        btn.appendChild(document.createTextNode(chip.label));
        btn.addEventListener("click", () => {
          this.audio.unlockAndStartBgm();
          this.scene.selectChipByIndex(idx);
        });
        this.chipBank.appendChild(btn);
      });
      this.launchBtn.disabled = !(snap.phase === "programming" && evalRes.complete && evalRes.valid);
      this.resetBtn.disabled = snap.phase === "igniting" || snap.phase === "moving";
    }
  };

  // src/main.ts
  function enableTileSpriteHardwareRepeat(game) {
    const nodes = game.renderer?.renderNodes;
    const submitter = nodes?.getNode?.("SubmitterTileSprite");
    const texturer = nodes?.getNode?.("TexturerTileSprite");
    if (!submitter || !texturer || texturer._hwRepeatPatched) return;
    texturer._hwRepeatPatched = true;
    const origRun = texturer.run;
    texturer.run = function(ctx, go, el) {
      origRun.call(this, ctx, go, el);
      const f = this.frame;
      const glTex = f?.source?.glTexture;
      const hwRepeat = !go.isCropped && glTex?.wrapS === import_phaser2.default.Textures.WrapMode.REPEAT && glTex?.wrapT === import_phaser2.default.Textures.WrapMode.REPEAT && f.u0 === 0 && f.v0 === 1 && f.u1 === 1 && f.v1 === 0;
      submitter._renderOptions.wrapFrame = !hwRepeat;
      if (hwRepeat) {
        const q = this.uvMatrix.quad;
        q[1] = 1 - q[1];
        q[3] = 1 - q[3];
        q[5] = 1 - q[5];
        q[7] = 1 - q[7];
      }
    };
  }
  async function boot() {
    if (document.fonts?.ready) {
      await document.fonts.ready.catch(() => void 0);
    }
    const audio = new AudioController();
    void audio.preload();
    const scene = new OceanScene();
    scene.setAudio(audio);
    const game = new import_phaser2.default.Game({
      type: import_phaser2.default.AUTO,
      parent: "game-container",
      width: window.innerWidth || 1280,
      height: window.innerHeight || 720,
      backgroundColor: "#041524",
      scale: {
        mode: import_phaser2.default.Scale.RESIZE,
        autoCenter: import_phaser2.default.Scale.NO_CENTER
      },
      render: {
        antialias: true,
        mipmapFilter: "LINEAR_MIPMAP_LINEAR"
      },
      callbacks: {
        postBoot: enableTileSpriteHardwareRepeat
      },
      scene: [scene]
    });
    game.canvas?.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
    });
    new UIController(scene, audio);
    window.game = {
      get state() {
        return scene.getStateSnapshot();
      },
      sim(seconds) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          scene.stepSimulation(dt);
        }
      },
      pause() {
        game.scene.pause("OceanScene");
      },
      resume() {
        game.scene.resume("OceanScene");
      },
      selectChip(chipIndex) {
        scene.selectChipByIndex(chipIndex);
      },
      launch() {
        scene.launch();
      },
      nextLevel() {
        scene.nextLevel();
      },
      resetLevel() {
        scene.resetExpression();
      }
    };
  }
  void boot();
})();
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsiLi4vLi4vdG1wL3BmLWJ1aWxkLXBoYXNlci1zaGltLWwwRHhMUi9waGFzZXItZ2xvYmFsLXNoaW0uY2pzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5qcyIsICIuLi9zcmMvbWFpbi50cyIsICIuLi9zcmMvZ2FtZS9PY2VhblNjZW5lLnRzIiwgIi4uLy4uL2hvbWUvc2FuZGJveC9ub2RlX21vZHVsZXMvZXZlbnRlbWl0dGVyMy9pbmRleC5tanMiLCAiLi4vc3JjL2dhbWUvbWF0aC50cyIsICIuLi9zcmMvZ2FtZS9sZXZlbHMudHMiLCAiLi4vLi4vb3B0L3BpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybS50cyIsICIuLi8uLi9vcHQvcGlsbG93Zm9ydC93ZWIta2l0L2F1ZGlvLnRzIiwgIi4uL3NyYy9nYW1lL2F1ZGlvLnRzIiwgIi4uL3NyYy9nYW1lL3VpLnRzIl0sCiAgInNvdXJjZXNDb250ZW50IjogWyJtb2R1bGUuZXhwb3J0cyA9IGdsb2JhbFRoaXMuUGhhc2VyO1xuIiwgIid1c2Ugc3RyaWN0JztcblxudmFyIGhhcyA9IE9iamVjdC5wcm90b3R5cGUuaGFzT3duUHJvcGVydHlcbiAgLCBwcmVmaXggPSAnfic7XG5cbi8qKlxuICogQ29uc3RydWN0b3IgdG8gY3JlYXRlIGEgc3RvcmFnZSBmb3Igb3VyIGBFRWAgb2JqZWN0cy5cbiAqIEFuIGBFdmVudHNgIGluc3RhbmNlIGlzIGEgcGxhaW4gb2JqZWN0IHdob3NlIHByb3BlcnRpZXMgYXJlIGV2ZW50IG5hbWVzLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gRXZlbnRzKCkge31cblxuLy9cbi8vIFdlIHRyeSB0byBub3QgaW5oZXJpdCBmcm9tIGBPYmplY3QucHJvdG90eXBlYC4gSW4gc29tZSBlbmdpbmVzIGNyZWF0aW5nIGFuXG4vLyBpbnN0YW5jZSBpbiB0aGlzIHdheSBpcyBmYXN0ZXIgdGhhbiBjYWxsaW5nIGBPYmplY3QuY3JlYXRlKG51bGwpYCBkaXJlY3RseS5cbi8vIElmIGBPYmplY3QuY3JlYXRlKG51bGwpYCBpcyBub3Qgc3VwcG9ydGVkIHdlIHByZWZpeCB0aGUgZXZlbnQgbmFtZXMgd2l0aCBhXG4vLyBjaGFyYWN0ZXIgdG8gbWFrZSBzdXJlIHRoYXQgdGhlIGJ1aWx0LWluIG9iamVjdCBwcm9wZXJ0aWVzIGFyZSBub3Rcbi8vIG92ZXJyaWRkZW4gb3IgdXNlZCBhcyBhbiBhdHRhY2sgdmVjdG9yLlxuLy9cbmlmIChPYmplY3QuY3JlYXRlKSB7XG4gIEV2ZW50cy5wcm90b3R5cGUgPSBPYmplY3QuY3JlYXRlKG51bGwpO1xuXG4gIC8vXG4gIC8vIFRoaXMgaGFjayBpcyBuZWVkZWQgYmVjYXVzZSB0aGUgYF9fcHJvdG9fX2AgcHJvcGVydHkgaXMgc3RpbGwgaW5oZXJpdGVkIGluXG4gIC8vIHNvbWUgb2xkIGJyb3dzZXJzIGxpa2UgQW5kcm9pZCA0LCBpUGhvbmUgNS4xLCBPcGVyYSAxMSBhbmQgU2FmYXJpIDUuXG4gIC8vXG4gIGlmICghbmV3IEV2ZW50cygpLl9fcHJvdG9fXykgcHJlZml4ID0gZmFsc2U7XG59XG5cbi8qKlxuICogUmVwcmVzZW50YXRpb24gb2YgYSBzaW5nbGUgZXZlbnQgbGlzdGVuZXIuXG4gKlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gW29uY2U9ZmFsc2VdIFNwZWNpZnkgaWYgdGhlIGxpc3RlbmVyIGlzIGEgb25lLXRpbWUgbGlzdGVuZXIuXG4gKiBAY29uc3RydWN0b3JcbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIEVFKGZuLCBjb250ZXh0LCBvbmNlKSB7XG4gIHRoaXMuZm4gPSBmbjtcbiAgdGhpcy5jb250ZXh0ID0gY29udGV4dDtcbiAgdGhpcy5vbmNlID0gb25jZSB8fCBmYWxzZTtcbn1cblxuLyoqXG4gKiBBZGQgYSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0ge0V2ZW50RW1pdHRlcn0gZW1pdHRlciBSZWZlcmVuY2UgdG8gdGhlIGBFdmVudEVtaXR0ZXJgIGluc3RhbmNlLlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBjb250ZXh0IFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEBwYXJhbSB7Qm9vbGVhbn0gb25jZSBTcGVjaWZ5IGlmIHRoZSBsaXN0ZW5lciBpcyBhIG9uZS10aW1lIGxpc3RlbmVyLlxuICogQHJldHVybnMge0V2ZW50RW1pdHRlcn1cbiAqIEBwcml2YXRlXG4gKi9cbmZ1bmN0aW9uIGFkZExpc3RlbmVyKGVtaXR0ZXIsIGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICBpZiAodHlwZW9mIGZuICE9PSAnZnVuY3Rpb24nKSB7XG4gICAgdGhyb3cgbmV3IFR5cGVFcnJvcignVGhlIGxpc3RlbmVyIG11c3QgYmUgYSBmdW5jdGlvbicpO1xuICB9XG5cbiAgdmFyIGxpc3RlbmVyID0gbmV3IEVFKGZuLCBjb250ZXh0IHx8IGVtaXR0ZXIsIG9uY2UpXG4gICAgLCBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50O1xuXG4gIGlmICghZW1pdHRlci5fZXZlbnRzW2V2dF0pIGVtaXR0ZXIuX2V2ZW50c1tldnRdID0gbGlzdGVuZXIsIGVtaXR0ZXIuX2V2ZW50c0NvdW50Kys7XG4gIGVsc2UgaWYgKCFlbWl0dGVyLl9ldmVudHNbZXZ0XS5mbikgZW1pdHRlci5fZXZlbnRzW2V2dF0ucHVzaChsaXN0ZW5lcik7XG4gIGVsc2UgZW1pdHRlci5fZXZlbnRzW2V2dF0gPSBbZW1pdHRlci5fZXZlbnRzW2V2dF0sIGxpc3RlbmVyXTtcblxuICByZXR1cm4gZW1pdHRlcjtcbn1cblxuLyoqXG4gKiBDbGVhciBldmVudCBieSBuYW1lLlxuICpcbiAqIEBwYXJhbSB7RXZlbnRFbWl0dGVyfSBlbWl0dGVyIFJlZmVyZW5jZSB0byB0aGUgYEV2ZW50RW1pdHRlcmAgaW5zdGFuY2UuXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZ0IFRoZSBFdmVudCBuYW1lLlxuICogQHByaXZhdGVcbiAqL1xuZnVuY3Rpb24gY2xlYXJFdmVudChlbWl0dGVyLCBldnQpIHtcbiAgaWYgKC0tZW1pdHRlci5fZXZlbnRzQ291bnQgPT09IDApIGVtaXR0ZXIuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgZWxzZSBkZWxldGUgZW1pdHRlci5fZXZlbnRzW2V2dF07XG59XG5cbi8qKlxuICogTWluaW1hbCBgRXZlbnRFbWl0dGVyYCBpbnRlcmZhY2UgdGhhdCBpcyBtb2xkZWQgYWdhaW5zdCB0aGUgTm9kZS5qc1xuICogYEV2ZW50RW1pdHRlcmAgaW50ZXJmYWNlLlxuICpcbiAqIEBjb25zdHJ1Y3RvclxuICogQHB1YmxpY1xuICovXG5mdW5jdGlvbiBFdmVudEVtaXR0ZXIoKSB7XG4gIHRoaXMuX2V2ZW50cyA9IG5ldyBFdmVudHMoKTtcbiAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xufVxuXG4vKipcbiAqIFJldHVybiBhbiBhcnJheSBsaXN0aW5nIHRoZSBldmVudHMgZm9yIHdoaWNoIHRoZSBlbWl0dGVyIGhhcyByZWdpc3RlcmVkXG4gKiBsaXN0ZW5lcnMuXG4gKlxuICogQHJldHVybnMge0FycmF5fVxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmV2ZW50TmFtZXMgPSBmdW5jdGlvbiBldmVudE5hbWVzKCkge1xuICB2YXIgbmFtZXMgPSBbXVxuICAgICwgZXZlbnRzXG4gICAgLCBuYW1lO1xuXG4gIGlmICh0aGlzLl9ldmVudHNDb3VudCA9PT0gMCkgcmV0dXJuIG5hbWVzO1xuXG4gIGZvciAobmFtZSBpbiAoZXZlbnRzID0gdGhpcy5fZXZlbnRzKSkge1xuICAgIGlmIChoYXMuY2FsbChldmVudHMsIG5hbWUpKSBuYW1lcy5wdXNoKHByZWZpeCA/IG5hbWUuc2xpY2UoMSkgOiBuYW1lKTtcbiAgfVxuXG4gIGlmIChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKSB7XG4gICAgcmV0dXJuIG5hbWVzLmNvbmNhdChPYmplY3QuZ2V0T3duUHJvcGVydHlTeW1ib2xzKGV2ZW50cykpO1xuICB9XG5cbiAgcmV0dXJuIG5hbWVzO1xufTtcblxuLyoqXG4gKiBSZXR1cm4gdGhlIGxpc3RlbmVycyByZWdpc3RlcmVkIGZvciBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtBcnJheX0gVGhlIHJlZ2lzdGVyZWQgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVycyA9IGZ1bmN0aW9uIGxpc3RlbmVycyhldmVudCkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudFxuICAgICwgaGFuZGxlcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWhhbmRsZXJzKSByZXR1cm4gW107XG4gIGlmIChoYW5kbGVycy5mbikgcmV0dXJuIFtoYW5kbGVycy5mbl07XG5cbiAgZm9yICh2YXIgaSA9IDAsIGwgPSBoYW5kbGVycy5sZW5ndGgsIGVlID0gbmV3IEFycmF5KGwpOyBpIDwgbDsgaSsrKSB7XG4gICAgZWVbaV0gPSBoYW5kbGVyc1tpXS5mbjtcbiAgfVxuXG4gIHJldHVybiBlZTtcbn07XG5cbi8qKlxuICogUmV0dXJuIHRoZSBudW1iZXIgb2YgbGlzdGVuZXJzIGxpc3RlbmluZyB0byBhIGdpdmVuIGV2ZW50LlxuICpcbiAqIEBwYXJhbSB7KFN0cmluZ3xTeW1ib2wpfSBldmVudCBUaGUgZXZlbnQgbmFtZS5cbiAqIEByZXR1cm5zIHtOdW1iZXJ9IFRoZSBudW1iZXIgb2YgbGlzdGVuZXJzLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmxpc3RlbmVyQ291bnQgPSBmdW5jdGlvbiBsaXN0ZW5lckNvdW50KGV2ZW50KSB7XG4gIHZhciBldnQgPSBwcmVmaXggPyBwcmVmaXggKyBldmVudCA6IGV2ZW50XG4gICAgLCBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAoIWxpc3RlbmVycykgcmV0dXJuIDA7XG4gIGlmIChsaXN0ZW5lcnMuZm4pIHJldHVybiAxO1xuICByZXR1cm4gbGlzdGVuZXJzLmxlbmd0aDtcbn07XG5cbi8qKlxuICogQ2FsbHMgZWFjaCBvZiB0aGUgbGlzdGVuZXJzIHJlZ2lzdGVyZWQgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHJldHVybnMge0Jvb2xlYW59IGB0cnVlYCBpZiB0aGUgZXZlbnQgaGFkIGxpc3RlbmVycywgZWxzZSBgZmFsc2VgLlxuICogQHB1YmxpY1xuICovXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmVtaXQgPSBmdW5jdGlvbiBlbWl0KGV2ZW50LCBhMSwgYTIsIGEzLCBhNCwgYTUpIHtcbiAgdmFyIGV2dCA9IHByZWZpeCA/IHByZWZpeCArIGV2ZW50IDogZXZlbnQ7XG5cbiAgaWYgKCF0aGlzLl9ldmVudHNbZXZ0XSkgcmV0dXJuIGZhbHNlO1xuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XVxuICAgICwgbGVuID0gYXJndW1lbnRzLmxlbmd0aFxuICAgICwgYXJnc1xuICAgICwgaTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKGxpc3RlbmVycy5vbmNlKSB0aGlzLnJlbW92ZUxpc3RlbmVyKGV2ZW50LCBsaXN0ZW5lcnMuZm4sIHVuZGVmaW5lZCwgdHJ1ZSk7XG5cbiAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgY2FzZSAxOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQpLCB0cnVlO1xuICAgICAgY2FzZSAyOiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExKSwgdHJ1ZTtcbiAgICAgIGNhc2UgMzogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIpLCB0cnVlO1xuICAgICAgY2FzZSA0OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMpLCB0cnVlO1xuICAgICAgY2FzZSA1OiByZXR1cm4gbGlzdGVuZXJzLmZuLmNhbGwobGlzdGVuZXJzLmNvbnRleHQsIGExLCBhMiwgYTMsIGE0KSwgdHJ1ZTtcbiAgICAgIGNhc2UgNjogcmV0dXJuIGxpc3RlbmVycy5mbi5jYWxsKGxpc3RlbmVycy5jb250ZXh0LCBhMSwgYTIsIGEzLCBhNCwgYTUpLCB0cnVlO1xuICAgIH1cblxuICAgIGZvciAoaSA9IDEsIGFyZ3MgPSBuZXcgQXJyYXkobGVuIC0xKTsgaSA8IGxlbjsgaSsrKSB7XG4gICAgICBhcmdzW2kgLSAxXSA9IGFyZ3VtZW50c1tpXTtcbiAgICB9XG5cbiAgICBsaXN0ZW5lcnMuZm4uYXBwbHkobGlzdGVuZXJzLmNvbnRleHQsIGFyZ3MpO1xuICB9IGVsc2Uge1xuICAgIHZhciBsZW5ndGggPSBsaXN0ZW5lcnMubGVuZ3RoXG4gICAgICAsIGo7XG5cbiAgICBmb3IgKGkgPSAwOyBpIDwgbGVuZ3RoOyBpKyspIHtcbiAgICAgIGlmIChsaXN0ZW5lcnNbaV0ub25jZSkgdGhpcy5yZW1vdmVMaXN0ZW5lcihldmVudCwgbGlzdGVuZXJzW2ldLmZuLCB1bmRlZmluZWQsIHRydWUpO1xuXG4gICAgICBzd2l0Y2ggKGxlbikge1xuICAgICAgICBjYXNlIDE6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0KTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMjogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExKTsgYnJlYWs7XG4gICAgICAgIGNhc2UgMzogbGlzdGVuZXJzW2ldLmZuLmNhbGwobGlzdGVuZXJzW2ldLmNvbnRleHQsIGExLCBhMik7IGJyZWFrO1xuICAgICAgICBjYXNlIDQ6IGxpc3RlbmVyc1tpXS5mbi5jYWxsKGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhMSwgYTIsIGEzKTsgYnJlYWs7XG4gICAgICAgIGRlZmF1bHQ6XG4gICAgICAgICAgaWYgKCFhcmdzKSBmb3IgKGogPSAxLCBhcmdzID0gbmV3IEFycmF5KGxlbiAtMSk7IGogPCBsZW47IGorKykge1xuICAgICAgICAgICAgYXJnc1tqIC0gMV0gPSBhcmd1bWVudHNbal07XG4gICAgICAgICAgfVxuXG4gICAgICAgICAgbGlzdGVuZXJzW2ldLmZuLmFwcGx5KGxpc3RlbmVyc1tpXS5jb250ZXh0LCBhcmdzKTtcbiAgICAgIH1cbiAgICB9XG4gIH1cblxuICByZXR1cm4gdHJ1ZTtcbn07XG5cbi8qKlxuICogQWRkIGEgbGlzdGVuZXIgZm9yIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gVGhlIGxpc3RlbmVyIGZ1bmN0aW9uLlxuICogQHBhcmFtIHsqfSBbY29udGV4dD10aGlzXSBUaGUgY29udGV4dCB0byBpbnZva2UgdGhlIGxpc3RlbmVyIHdpdGguXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUub24gPSBmdW5jdGlvbiBvbihldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgZmFsc2UpO1xufTtcblxuLyoqXG4gKiBBZGQgYSBvbmUtdGltZSBsaXN0ZW5lciBmb3IgYSBnaXZlbiBldmVudC5cbiAqXG4gKiBAcGFyYW0geyhTdHJpbmd8U3ltYm9sKX0gZXZlbnQgVGhlIGV2ZW50IG5hbWUuXG4gKiBAcGFyYW0ge0Z1bmN0aW9ufSBmbiBUaGUgbGlzdGVuZXIgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IFtjb250ZXh0PXRoaXNdIFRoZSBjb250ZXh0IHRvIGludm9rZSB0aGUgbGlzdGVuZXIgd2l0aC5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbmNlID0gZnVuY3Rpb24gb25jZShldmVudCwgZm4sIGNvbnRleHQpIHtcbiAgcmV0dXJuIGFkZExpc3RlbmVyKHRoaXMsIGV2ZW50LCBmbiwgY29udGV4dCwgdHJ1ZSk7XG59O1xuXG4vKipcbiAqIFJlbW92ZSB0aGUgbGlzdGVuZXJzIG9mIGEgZ2l2ZW4gZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IGV2ZW50IFRoZSBldmVudCBuYW1lLlxuICogQHBhcmFtIHtGdW5jdGlvbn0gZm4gT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IG1hdGNoIHRoaXMgZnVuY3Rpb24uXG4gKiBAcGFyYW0geyp9IGNvbnRleHQgT25seSByZW1vdmUgdGhlIGxpc3RlbmVycyB0aGF0IGhhdmUgdGhpcyBjb250ZXh0LlxuICogQHBhcmFtIHtCb29sZWFufSBvbmNlIE9ubHkgcmVtb3ZlIG9uZS10aW1lIGxpc3RlbmVycy5cbiAqIEByZXR1cm5zIHtFdmVudEVtaXR0ZXJ9IGB0aGlzYC5cbiAqIEBwdWJsaWNcbiAqL1xuRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5yZW1vdmVMaXN0ZW5lciA9IGZ1bmN0aW9uIHJlbW92ZUxpc3RlbmVyKGV2ZW50LCBmbiwgY29udGV4dCwgb25jZSkge1xuICB2YXIgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcblxuICBpZiAoIXRoaXMuX2V2ZW50c1tldnRdKSByZXR1cm4gdGhpcztcbiAgaWYgKCFmbikge1xuICAgIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgICByZXR1cm4gdGhpcztcbiAgfVxuXG4gIHZhciBsaXN0ZW5lcnMgPSB0aGlzLl9ldmVudHNbZXZ0XTtcblxuICBpZiAobGlzdGVuZXJzLmZuKSB7XG4gICAgaWYgKFxuICAgICAgbGlzdGVuZXJzLmZuID09PSBmbiAmJlxuICAgICAgKCFvbmNlIHx8IGxpc3RlbmVycy5vbmNlKSAmJlxuICAgICAgKCFjb250ZXh0IHx8IGxpc3RlbmVycy5jb250ZXh0ID09PSBjb250ZXh0KVxuICAgICkge1xuICAgICAgY2xlYXJFdmVudCh0aGlzLCBldnQpO1xuICAgIH1cbiAgfSBlbHNlIHtcbiAgICBmb3IgKHZhciBpID0gMCwgZXZlbnRzID0gW10sIGxlbmd0aCA9IGxpc3RlbmVycy5sZW5ndGg7IGkgPCBsZW5ndGg7IGkrKykge1xuICAgICAgaWYgKFxuICAgICAgICBsaXN0ZW5lcnNbaV0uZm4gIT09IGZuIHx8XG4gICAgICAgIChvbmNlICYmICFsaXN0ZW5lcnNbaV0ub25jZSkgfHxcbiAgICAgICAgKGNvbnRleHQgJiYgbGlzdGVuZXJzW2ldLmNvbnRleHQgIT09IGNvbnRleHQpXG4gICAgICApIHtcbiAgICAgICAgZXZlbnRzLnB1c2gobGlzdGVuZXJzW2ldKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvL1xuICAgIC8vIFJlc2V0IHRoZSBhcnJheSwgb3IgcmVtb3ZlIGl0IGNvbXBsZXRlbHkgaWYgd2UgaGF2ZSBubyBtb3JlIGxpc3RlbmVycy5cbiAgICAvL1xuICAgIGlmIChldmVudHMubGVuZ3RoKSB0aGlzLl9ldmVudHNbZXZ0XSA9IGV2ZW50cy5sZW5ndGggPT09IDEgPyBldmVudHNbMF0gOiBldmVudHM7XG4gICAgZWxzZSBjbGVhckV2ZW50KHRoaXMsIGV2dCk7XG4gIH1cblxuICByZXR1cm4gdGhpcztcbn07XG5cbi8qKlxuICogUmVtb3ZlIGFsbCBsaXN0ZW5lcnMsIG9yIHRob3NlIG9mIHRoZSBzcGVjaWZpZWQgZXZlbnQuXG4gKlxuICogQHBhcmFtIHsoU3RyaW5nfFN5bWJvbCl9IFtldmVudF0gVGhlIGV2ZW50IG5hbWUuXG4gKiBAcmV0dXJucyB7RXZlbnRFbWl0dGVyfSBgdGhpc2AuXG4gKiBAcHVibGljXG4gKi9cbkV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlQWxsTGlzdGVuZXJzID0gZnVuY3Rpb24gcmVtb3ZlQWxsTGlzdGVuZXJzKGV2ZW50KSB7XG4gIHZhciBldnQ7XG5cbiAgaWYgKGV2ZW50KSB7XG4gICAgZXZ0ID0gcHJlZml4ID8gcHJlZml4ICsgZXZlbnQgOiBldmVudDtcbiAgICBpZiAodGhpcy5fZXZlbnRzW2V2dF0pIGNsZWFyRXZlbnQodGhpcywgZXZ0KTtcbiAgfSBlbHNlIHtcbiAgICB0aGlzLl9ldmVudHMgPSBuZXcgRXZlbnRzKCk7XG4gICAgdGhpcy5fZXZlbnRzQ291bnQgPSAwO1xuICB9XG5cbiAgcmV0dXJuIHRoaXM7XG59O1xuXG4vL1xuLy8gQWxpYXMgbWV0aG9kcyBuYW1lcyBiZWNhdXNlIHBlb3BsZSByb2xsIGxpa2UgdGhhdC5cbi8vXG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLm9mZiA9IEV2ZW50RW1pdHRlci5wcm90b3R5cGUucmVtb3ZlTGlzdGVuZXI7XG5FdmVudEVtaXR0ZXIucHJvdG90eXBlLmFkZExpc3RlbmVyID0gRXZlbnRFbWl0dGVyLnByb3RvdHlwZS5vbjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgcHJlZml4LlxuLy9cbkV2ZW50RW1pdHRlci5wcmVmaXhlZCA9IHByZWZpeDtcblxuLy9cbi8vIEFsbG93IGBFdmVudEVtaXR0ZXJgIHRvIGJlIGltcG9ydGVkIGFzIG1vZHVsZSBuYW1lc3BhY2UuXG4vL1xuRXZlbnRFbWl0dGVyLkV2ZW50RW1pdHRlciA9IEV2ZW50RW1pdHRlcjtcblxuLy9cbi8vIEV4cG9zZSB0aGUgbW9kdWxlLlxuLy9cbmlmICgndW5kZWZpbmVkJyAhPT0gdHlwZW9mIG1vZHVsZSkge1xuICBtb2R1bGUuZXhwb3J0cyA9IEV2ZW50RW1pdHRlcjtcbn1cbiIsICJpbXBvcnQgUGhhc2VyIGZyb20gJ3BoYXNlcic7XG5pbXBvcnQgeyBPY2VhblNjZW5lIH0gZnJvbSAnLi9nYW1lL09jZWFuU2NlbmUnO1xuaW1wb3J0IHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9nYW1lL2F1ZGlvJztcbmltcG9ydCB7IFVJQ29udHJvbGxlciB9IGZyb20gJy4vZ2FtZS91aSc7XG5cbmZ1bmN0aW9uIGVuYWJsZVRpbGVTcHJpdGVIYXJkd2FyZVJlcGVhdChnYW1lOiBQaGFzZXIuR2FtZSk6IHZvaWQge1xuICBjb25zdCBub2RlcyA9IChnYW1lLnJlbmRlcmVyIGFzIHVua25vd24gYXMgeyByZW5kZXJOb2Rlcz86IHsgZ2V0Tm9kZT86IChrOiBzdHJpbmcpID0+IFJlY29yZDxzdHJpbmcsIHVua25vd24+IH0gfSlcbiAgICA/LnJlbmRlck5vZGVzO1xuICBjb25zdCBzdWJtaXR0ZXIgPSBub2Rlcz8uZ2V0Tm9kZT8uKCdTdWJtaXR0ZXJUaWxlU3ByaXRlJykgYXNcbiAgICB8IHsgX3JlbmRlck9wdGlvbnM6IHsgd3JhcEZyYW1lOiBib29sZWFuIH0gfVxuICAgIHwgdW5kZWZpbmVkO1xuICBjb25zdCB0ZXh0dXJlciA9IG5vZGVzPy5nZXROb2RlPy4oJ1RleHR1cmVyVGlsZVNwcml0ZScpIGFzXG4gICAgfCB7XG4gICAgICAgIF9od1JlcGVhdFBhdGNoZWQ/OiBib29sZWFuO1xuICAgICAgICBydW46IChjdHg6IHVua25vd24sIGdvOiB7IGlzQ3JvcHBlZD86IGJvb2xlYW4gfSwgZWw6IHVua25vd24pID0+IHZvaWQ7XG4gICAgICAgIGZyYW1lPzoge1xuICAgICAgICAgIHNvdXJjZT86IHsgZ2xUZXh0dXJlPzogeyB3cmFwUzogbnVtYmVyOyB3cmFwVDogbnVtYmVyIH0gfTtcbiAgICAgICAgICB1MDogbnVtYmVyO1xuICAgICAgICAgIHYwOiBudW1iZXI7XG4gICAgICAgICAgdTE6IG51bWJlcjtcbiAgICAgICAgICB2MTogbnVtYmVyO1xuICAgICAgICB9O1xuICAgICAgICB1dk1hdHJpeDogeyBxdWFkOiBudW1iZXJbXSB9O1xuICAgICAgfVxuICAgIHwgdW5kZWZpbmVkO1xuICBpZiAoIXN1Ym1pdHRlciB8fCAhdGV4dHVyZXIgfHwgdGV4dHVyZXIuX2h3UmVwZWF0UGF0Y2hlZCkgcmV0dXJuO1xuICB0ZXh0dXJlci5faHdSZXBlYXRQYXRjaGVkID0gdHJ1ZTtcbiAgY29uc3Qgb3JpZ1J1biA9IHRleHR1cmVyLnJ1bjtcbiAgdGV4dHVyZXIucnVuID0gZnVuY3Rpb24gKGN0eDogdW5rbm93biwgZ286IHsgaXNDcm9wcGVkPzogYm9vbGVhbiB9LCBlbDogdW5rbm93bikge1xuICAgIG9yaWdSdW4uY2FsbCh0aGlzLCBjdHgsIGdvLCBlbCk7XG4gICAgY29uc3QgZiA9IHRoaXMuZnJhbWU7XG4gICAgY29uc3QgZ2xUZXggPSBmPy5zb3VyY2U/LmdsVGV4dHVyZTtcbiAgICBjb25zdCBod1JlcGVhdCA9XG4gICAgICAhZ28uaXNDcm9wcGVkICYmXG4gICAgICBnbFRleD8ud3JhcFMgPT09IFBoYXNlci5UZXh0dXJlcy5XcmFwTW9kZS5SRVBFQVQgJiZcbiAgICAgIGdsVGV4Py53cmFwVCA9PT0gUGhhc2VyLlRleHR1cmVzLldyYXBNb2RlLlJFUEVBVCAmJlxuICAgICAgZi51MCA9PT0gMCAmJlxuICAgICAgZi52MCA9PT0gMSAmJlxuICAgICAgZi51MSA9PT0gMSAmJlxuICAgICAgZi52MSA9PT0gMDtcbiAgICBzdWJtaXR0ZXIuX3JlbmRlck9wdGlvbnMud3JhcEZyYW1lID0gIWh3UmVwZWF0O1xuICAgIGlmIChod1JlcGVhdCkge1xuICAgICAgY29uc3QgcSA9IHRoaXMudXZNYXRyaXgucXVhZDtcbiAgICAgIHFbMV0gPSAxIC0gcVsxXTtcbiAgICAgIHFbM10gPSAxIC0gcVszXTtcbiAgICAgIHFbNV0gPSAxIC0gcVs1XTtcbiAgICAgIHFbN10gPSAxIC0gcVs3XTtcbiAgICB9XG4gIH07XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGJvb3QoKTogUHJvbWlzZTx2b2lkPiB7XG4gIGlmIChkb2N1bWVudC5mb250cz8ucmVhZHkpIHtcbiAgICBhd2FpdCBkb2N1bWVudC5mb250cy5yZWFkeS5jYXRjaCgoKSA9PiB1bmRlZmluZWQpO1xuICB9XG5cbiAgY29uc3QgYXVkaW8gPSBuZXcgQXVkaW9Db250cm9sbGVyKCk7XG4gIHZvaWQgYXVkaW8ucHJlbG9hZCgpO1xuXG4gIGNvbnN0IHNjZW5lID0gbmV3IE9jZWFuU2NlbmUoKTtcbiAgc2NlbmUuc2V0QXVkaW8oYXVkaW8pO1xuXG4gIGNvbnN0IGdhbWUgPSBuZXcgUGhhc2VyLkdhbWUoe1xuICAgIHR5cGU6IFBoYXNlci5BVVRPLFxuICAgIHBhcmVudDogJ2dhbWUtY29udGFpbmVyJyxcbiAgICB3aWR0aDogd2luZG93LmlubmVyV2lkdGggfHwgMTI4MCxcbiAgICBoZWlnaHQ6IHdpbmRvdy5pbm5lckhlaWdodCB8fCA3MjAsXG4gICAgYmFja2dyb3VuZENvbG9yOiAnIzA0MTUyNCcsXG4gICAgc2NhbGU6IHtcbiAgICAgIG1vZGU6IFBoYXNlci5TY2FsZS5SRVNJWkUsXG4gICAgICBhdXRvQ2VudGVyOiBQaGFzZXIuU2NhbGUuTk9fQ0VOVEVSLFxuICAgIH0sXG4gICAgcmVuZGVyOiB7XG4gICAgICBhbnRpYWxpYXM6IHRydWUsXG4gICAgICBtaXBtYXBGaWx0ZXI6ICdMSU5FQVJfTUlQTUFQX0xJTkVBUicsXG4gICAgfSxcbiAgICBjYWxsYmFja3M6IHtcbiAgICAgIHBvc3RCb290OiBlbmFibGVUaWxlU3ByaXRlSGFyZHdhcmVSZXBlYXQsXG4gICAgfSxcbiAgICBzY2VuZTogW3NjZW5lXSxcbiAgfSk7XG5cbiAgLy8gSGFuZGxlIFdlYkdMIGNvbnRleHQgbG9zcyBncmFjZWZ1bGx5XG4gIGdhbWUuY2FudmFzPy5hZGRFdmVudExpc3RlbmVyKCd3ZWJnbGNvbnRleHRsb3N0JywgKGUpID0+IHtcbiAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gIH0pO1xuXG4gIG5ldyBVSUNvbnRyb2xsZXIoc2NlbmUsIGF1ZGlvKTtcblxuICB3aW5kb3cuZ2FtZSA9IHtcbiAgICBnZXQgc3RhdGUoKSB7XG4gICAgICByZXR1cm4gc2NlbmUuZ2V0U3RhdGVTbmFwc2hvdCgpO1xuICAgIH0sXG4gICAgc2ltKHNlY29uZHM6IG51bWJlcikge1xuICAgICAgY29uc3Qgc3RlcHMgPSBNYXRoLm1heCgxLCBNYXRoLnJvdW5kKHNlY29uZHMgKiA2MCkpO1xuICAgICAgY29uc3QgZHQgPSBzZWNvbmRzIC8gc3RlcHM7XG4gICAgICBmb3IgKGxldCBpID0gMDsgaSA8IHN0ZXBzOyBpKyspIHtcbiAgICAgICAgc2NlbmUuc3RlcFNpbXVsYXRpb24oZHQpO1xuICAgICAgfVxuICAgIH0sXG4gICAgcGF1c2UoKSB7XG4gICAgICBnYW1lLnNjZW5lLnBhdXNlKCdPY2VhblNjZW5lJyk7XG4gICAgfSxcbiAgICByZXN1bWUoKSB7XG4gICAgICBnYW1lLnNjZW5lLnJlc3VtZSgnT2NlYW5TY2VuZScpO1xuICAgIH0sXG4gICAgc2VsZWN0Q2hpcChjaGlwSW5kZXg6IG51bWJlcikge1xuICAgICAgc2NlbmUuc2VsZWN0Q2hpcEJ5SW5kZXgoY2hpcEluZGV4KTtcbiAgICB9LFxuICAgIGxhdW5jaCgpIHtcbiAgICAgIHNjZW5lLmxhdW5jaCgpO1xuICAgIH0sXG4gICAgbmV4dExldmVsKCkge1xuICAgICAgc2NlbmUubmV4dExldmVsKCk7XG4gICAgfSxcbiAgICByZXNldExldmVsKCkge1xuICAgICAgc2NlbmUucmVzZXRFeHByZXNzaW9uKCk7XG4gICAgfSxcbiAgfTtcbn1cblxudm9pZCBib290KCk7XG4iLCAiaW1wb3J0IFBoYXNlciBmcm9tICdwaGFzZXInO1xuaW1wb3J0IEV2ZW50RW1pdHRlciBmcm9tICdldmVudGVtaXR0ZXIzJztcbmltcG9ydCB7IExFVkVMUyB9IGZyb20gJy4vbGV2ZWxzJztcbmltcG9ydCB7IGV2YWx1YXRlRXhwcmVzc2lvbiwgZm9ybWF0Q29vcmQgfSBmcm9tICcuL21hdGgnO1xuaW1wb3J0IHR5cGUgeyBBdWRpb0NvbnRyb2xsZXIgfSBmcm9tICcuL2F1ZGlvJztcbmltcG9ydCB0eXBlIHtcbiAgRXZhbHVhdGlvblJlc3VsdCxcbiAgR2FtZVN0YXRlU25hcHNob3QsXG4gIExldmVsQ29uZmlnLFxuICBSYXRpb25hbEZhY3RvcixcbiAgUnVuUGhhc2UsXG59IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGludGVyZmFjZSBTY2VuZUV2ZW50cyB7XG4gIHN0YXRlQ2hhbmdlZDogKHNuYXBzaG90OiBHYW1lU3RhdGVTbmFwc2hvdCwgZXZhbFJlc3VsdDogRXZhbHVhdGlvblJlc3VsdCwgbGV2ZWw6IExldmVsQ29uZmlnKSA9PiB2b2lkO1xuICBpZ25pdGlvblN0ZXA6IChzdGVwSW5kZXg6IG51bWJlcikgPT4gdm9pZDtcbiAgb3V0Y29tZTogKHBheWxvYWQ6IHtcbiAgICBraW5kOiAnY2FwdHVyZWQnIHwgJ3RhbmdsZWQnIHwgJ21pc3NlZCcgfCAndmljdG9yeSc7XG4gICAgdGl0bGU6IHN0cmluZztcbiAgICBkZXRhaWw6IHN0cmluZztcbiAgICBwcmltYXJ5TGFiZWw6IHN0cmluZztcbiAgICBzaG93U2Vjb25kYXJ5PzogYm9vbGVhbjtcbiAgfSkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIEtlbHBSdW50aW1lIHtcbiAgc3ByaXRlOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIGNvb3JkOiBudW1iZXI7XG4gIGRyaWZ0aW5nOiBib29sZWFuO1xuICBkcmlmdFNwZWVkOiBudW1iZXI7XG4gIGRyaWZ0UGhhc2U6IG51bWJlcjtcbiAgZHJpZnRBbXA6IG51bWJlcjtcbiAgYmFzZVNjYWxlOiBudW1iZXI7XG4gIHRhbmdsZWRIaXQ6IGJvb2xlYW47XG59XG5cbmludGVyZmFjZSBCdWJibGVQYXJ0aWNsZSB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICB2eDogbnVtYmVyO1xuICB2eTogbnVtYmVyO1xuICByOiBudW1iZXI7XG4gIGFscGhhOiBudW1iZXI7XG4gIGxpZmU6IG51bWJlcjtcbiAgbWF4TGlmZTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgUG9sYXJpdHlSaW5nIHtcbiAgeDogbnVtYmVyO1xuICB5OiBudW1iZXI7XG4gIHI6IG51bWJlcjtcbiAgbWF4UjogbnVtYmVyO1xuICBjb2xvcjogbnVtYmVyO1xuICBhbHBoYTogbnVtYmVyO1xufVxuXG5pbnRlcmZhY2UgQ3VycmVudFN0cmVhayB7XG4gIHg6IG51bWJlcjtcbiAgeTogbnVtYmVyO1xuICBsZW46IG51bWJlcjtcbiAgc3BlZWQ6IG51bWJlcjtcbiAgYWxwaGE6IG51bWJlcjtcbn1cblxuZXhwb3J0IGNsYXNzIE9jZWFuU2NlbmUgZXh0ZW5kcyBQaGFzZXIuU2NlbmUge1xuICBwdWJsaWMgcmVhZG9ubHkgYnVzID0gbmV3IEV2ZW50RW1pdHRlcjxTY2VuZUV2ZW50cz4oKTtcblxuICBwcml2YXRlIGF1ZGlvITogQXVkaW9Db250cm9sbGVyO1xuICBwcml2YXRlIGxldmVsSW5kZXggPSAwO1xuICBwcml2YXRlIHBoYXNlOiBSdW5QaGFzZSA9ICd0aXRsZSc7XG4gIHByaXZhdGUgc2NvcmUgPSAwO1xuICBwcml2YXRlIGxpdmVzID0gMztcbiAgcHJpdmF0ZSBhdHRlbXB0c09uTGV2ZWwgPSAwO1xuXG4gIHByaXZhdGUgc2xvdFZhbHVlczogKFJhdGlvbmFsRmFjdG9yIHwgbnVsbClbXSA9IFtdO1xuICBwcml2YXRlIGFjdGl2ZVNsb3RJbmRleCA9IDA7XG4gIHByaXZhdGUgbGFzdEV2YWwhOiBFdmFsdWF0aW9uUmVzdWx0O1xuXG4gIC8vIExheW91dCBtZXRyaWNzXG4gIHByaXZhdGUgdmlld1cgPSAxMjgwO1xuICBwcml2YXRlIHZpZXdIID0gNzIwO1xuICBwcml2YXRlIHRyYWNrTGVmdCA9IDkwO1xuICBwcml2YXRlIHRyYWNrUmlnaHQgPSAxMTkwO1xuICBwcml2YXRlIHRyYWNrWSA9IDMyMDtcbiAgcHJpdmF0ZSBkcm9uZUJhc2VTY2FsZSA9IDAuMzQ7XG5cbiAgLy8gV29ybGQgb2JqZWN0c1xuICBwcml2YXRlIGJnVGlsZSE6IFBoYXNlci5HYW1lT2JqZWN0cy5UaWxlU3ByaXRlO1xuICBwcml2YXRlIGdyaWRHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgZnhHZnghOiBQaGFzZXIuR2FtZU9iamVjdHMuR3JhcGhpY3M7XG4gIHByaXZhdGUgYXhpc0xhYmVsczogUGhhc2VyLkdhbWVPYmplY3RzLlRleHRbXSA9IFtdO1xuICBwcml2YXRlIGRyb25lITogUGhhc2VyLkdhbWVPYmplY3RzLkltYWdlO1xuICBwcml2YXRlIGJ1b3khOiBQaGFzZXIuR2FtZU9iamVjdHMuSW1hZ2U7XG4gIHByaXZhdGUgYnVveUxhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZHJvbmVDb29yZExhYmVsITogUGhhc2VyLkdhbWVPYmplY3RzLlRleHQ7XG4gIHByaXZhdGUgZmxpcENhbGxvdXQhOiBQaGFzZXIuR2FtZU9iamVjdHMuVGV4dDtcbiAgcHJpdmF0ZSBrZWxwSXRlbXM6IEtlbHBSdW50aW1lW10gPSBbXTtcblxuICAvLyBTaW11bGF0aW9uIHN0YXRlXG4gIHByaXZhdGUgc2ltVGltZSA9IDA7XG4gIHByaXZhdGUgZHJvbmVDb29yZCA9IDA7XG4gIHByaXZhdGUgZHJvbmVIZWFkaW5nOiAxIHwgLTEgPSAxO1xuICBwcml2YXRlIGRyb25lVmlzdWFsU2NhbGVYID0gMC4zNDtcbiAgcHJpdmF0ZSB0YXJnZXRWaXN1YWxTY2FsZVggPSAwLjM0O1xuICBwcml2YXRlIGZsaXBGbGFzaFRpbWVyID0gMDtcblxuICAvLyBJZ25pdGlvbiAmIGZsaWdodCBzdGF0ZVxuICBwcml2YXRlIGlnbml0aW9uVGltZXIgPSAwO1xuICBwcml2YXRlIGlnbml0aW9uU3RlcElkeCA9IC0xO1xuICBwcml2YXRlIGZsaWdodFN0YXJ0Q29vcmQgPSAwO1xuICBwcml2YXRlIGZsaWdodEVuZENvb3JkID0gMDtcbiAgcHJpdmF0ZSBmbGlnaHRFbGFwc2VkID0gMDtcbiAgcHJpdmF0ZSBmbGlnaHREdXJhdGlvbiA9IDEuNDtcbiAgcHJpdmF0ZSB0YW5nbGVTaGFrZVRpbWVyID0gMDtcbiAgcHJpdmF0ZSB0YW5nbGVDb29yZCA9IDA7XG5cbiAgLy8gQW1iaWVudCBwYXJ0aWNsZXNcbiAgcHJpdmF0ZSBidWJibGVzOiBCdWJibGVQYXJ0aWNsZVtdID0gW107XG4gIHByaXZhdGUgcmluZ3M6IFBvbGFyaXR5UmluZ1tdID0gW107XG4gIHByaXZhdGUgc3RyZWFrczogQ3VycmVudFN0cmVha1tdID0gW107XG4gIHByaXZhdGUgc29uYXJQaW5nVGltZXIgPSAwO1xuICBwcml2YXRlIGJ1YmJsZUVtaXRUaW1lciA9IDA7XG5cbiAgLy8gR2FtZXBhZCBlZGdlIHRyYWNraW5nXG4gIHByaXZhdGUgcHJldlBhZEJ1dHRvbnM6IGJvb2xlYW5bXSA9IFtdO1xuXG4gIGNvbnN0cnVjdG9yKCkge1xuICAgIHN1cGVyKHsga2V5OiAnT2NlYW5TY2VuZScgfSk7XG4gIH1cblxuICBwdWJsaWMgc2V0QXVkaW8oYXVkaW86IEF1ZGlvQ29udHJvbGxlcik6IHZvaWQge1xuICAgIHRoaXMuYXVkaW8gPSBhdWRpbztcbiAgfVxuXG4gIHByZWxvYWQoKTogdm9pZCB7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdvY2Vhbl9iZycsICdhc3NldHMvYmFja2dyb3VuZHMvb2NlYW5fYmcucG5nJyk7XG4gICAgdGhpcy5sb2FkLmltYWdlKCdkcm9uZScsICdhc3NldHMvc3ByaXRlcy9kcm9uZS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2J1b3knLCAnYXNzZXRzL3Nwcml0ZXMvYnVveS5wbmcnKTtcbiAgICB0aGlzLmxvYWQuaW1hZ2UoJ2tlbHAnLCAnYXNzZXRzL3Nwcml0ZXMva2VscC5wbmcnKTtcbiAgfVxuXG4gIGNyZWF0ZSgpOiB2b2lkIHtcbiAgICB0aGlzLnNpbVRpbWUgPSAwO1xuICAgIHRoaXMuYnViYmxlcyA9IFtdO1xuICAgIHRoaXMucmluZ3MgPSBbXTtcbiAgICB0aGlzLnN0cmVha3MgPSBbXTtcbiAgICB0aGlzLmF4aXNMYWJlbHMgPSBbXTtcbiAgICB0aGlzLmtlbHBJdGVtcyA9IFtdO1xuXG4gICAgdGhpcy52aWV3VyA9IHRoaXMuc2NhbGUud2lkdGggfHwgMTI4MDtcbiAgICB0aGlzLnZpZXdIID0gdGhpcy5zY2FsZS5oZWlnaHQgfHwgNzIwO1xuXG4gICAgLy8gMS4gU2VhbWxlc3Mgc2Nyb2xsaW5nIG9jZWFuIGJhY2tncm91bmRcbiAgICB0aGlzLmJnVGlsZSA9IHRoaXMuYWRkLnRpbGVTcHJpdGUoMCwgMCwgdGhpcy52aWV3VywgdGhpcy52aWV3SCwgJ29jZWFuX2JnJykuc2V0T3JpZ2luKDAsIDApLnNldERlcHRoKDApO1xuXG4gICAgLy8gMi4gT2NlYW5vZ3JhcGhpYyBncmlkLCBzb25hciByaW5ncywgYW5kIHRyYWNrIGdyYXBoaWNzXG4gICAgdGhpcy5ncmlkR2Z4ID0gdGhpcy5hZGQuZ3JhcGhpY3MoKS5zZXREZXB0aCgyKTtcblxuICAgIC8vIDMuIFRhcmdldCBidW95XG4gICAgdGhpcy5idW95ID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2J1b3knKS5zZXRPcmlnaW4oMC41LCAwLjY4KS5zZXREZXB0aCg2KTtcbiAgICB0aGlzLmJ1b3lMYWJlbCA9IHRoaXMuYWRkXG4gICAgICAudGV4dCgwLCAwLCAnJywge1xuICAgICAgICBmb250RmFtaWx5OiAnU3BhY2VNb25vLCBtb25vc3BhY2UnLFxuICAgICAgICBmb250U2l6ZTogJzE1cHgnLFxuICAgICAgICBjb2xvcjogJyMzOGU4ZmYnLFxuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6ICdyZ2JhKDQsIDIwLCAzNiwgMC44NSknLFxuICAgICAgICBwYWRkaW5nOiB7IHg6IDYsIHk6IDMgfSxcbiAgICAgIH0pXG4gICAgICAuc2V0T3JpZ2luKDAuNSwgMSlcbiAgICAgIC5zZXREZXB0aCgxMik7XG5cbiAgICAvLyA0LiBTdWJtYXJpbmUgZHJvbmVcbiAgICB0aGlzLmRyb25lID0gdGhpcy5hZGQuaW1hZ2UoMCwgMCwgJ2Ryb25lJykuc2V0T3JpZ2luKDAuNSwgMC41Mykuc2V0RGVwdGgoOCk7XG4gICAgdGhpcy5kcm9uZUNvb3JkTGFiZWwgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJzAnLCB7XG4gICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgIGZvbnRTaXplOiAnMTNweCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmZDQzYicsXG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogJ3JnYmEoNCwgMjAsIDM2LCAwLjg1KScsXG4gICAgICAgIHBhZGRpbmc6IHsgeDogNSwgeTogMiB9LFxuICAgICAgfSlcbiAgICAgIC5zZXRPcmlnaW4oMC41LCAxKVxuICAgICAgLnNldERlcHRoKDEyKTtcblxuICAgIHRoaXMuZmxpcENhbGxvdXQgPSB0aGlzLmFkZFxuICAgICAgLnRleHQoMCwgMCwgJzE4MFx1MDBCMCBGTElQIScsIHtcbiAgICAgICAgZm9udEZhbWlseTogJ0NoYWtyYVBldGNoLCBzYW5zLXNlcmlmJyxcbiAgICAgICAgZm9udFNpemU6ICcxNnB4JyxcbiAgICAgICAgZm9udFN0eWxlOiAnYm9sZCcsXG4gICAgICAgIGNvbG9yOiAnI2ZmOWYyZScsXG4gICAgICAgIHN0cm9rZTogJyMwNDE1MjQnLFxuICAgICAgICBzdHJva2VUaGlja25lc3M6IDQsXG4gICAgICB9KVxuICAgICAgLnNldE9yaWdpbigwLjUsIDEpXG4gICAgICAuc2V0RGVwdGgoMTUpXG4gICAgICAuc2V0QWxwaGEoMCk7XG5cbiAgICAvLyA1LiBEeW5hbWljIHZlY3RvciBhcnJvd3MsIGJ1YmJsZXMsIHBvbGFyaXR5IHJpbmdzXG4gICAgdGhpcy5meEdmeCA9IHRoaXMuYWRkLmdyYXBoaWNzKCkuc2V0RGVwdGgoMTApO1xuXG4gICAgLy8gSW5pdGlhbGl6ZSBhbWJpZW50IGN1cnJlbnQgc3RyZWFrc1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgMjQ7IGkrKykge1xuICAgICAgdGhpcy5zdHJlYWtzLnB1c2goe1xuICAgICAgICB4OiBNYXRoLnJhbmRvbSgpICogdGhpcy52aWV3VyxcbiAgICAgICAgeTogTWF0aC5yYW5kb20oKSAqIHRoaXMudmlld0gsXG4gICAgICAgIGxlbjogMzUgKyBNYXRoLnJhbmRvbSgpICogODAsXG4gICAgICAgIHNwZWVkOiAxOCArIE1hdGgucmFuZG9tKCkgKiAzNCxcbiAgICAgICAgYWxwaGE6IDAuMDggKyBNYXRoLnJhbmRvbSgpICogMC4xNCxcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHRoaXMuY29tcHV0ZUxheW91dCgpO1xuICAgIHRoaXMubG9hZExldmVsKDAsIHRydWUpO1xuXG4gICAgdGhpcy5zY2FsZS5vbigncmVzaXplJywgdGhpcy5oYW5kbGVSZXNpemUsIHRoaXMpO1xuICAgIHRoaXMuZXZlbnRzLm9uY2UoJ3NodXRkb3duJywgKCkgPT4ge1xuICAgICAgdGhpcy5zY2FsZS5vZmYoJ3Jlc2l6ZScsIHRoaXMuaGFuZGxlUmVzaXplLCB0aGlzKTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlUmVzaXplKGdhbWVTaXplOiBQaGFzZXIuU3RydWN0cy5TaXplKTogdm9pZCB7XG4gICAgdGhpcy52aWV3VyA9IE1hdGgubWF4KDMyMCwgZ2FtZVNpemUud2lkdGgpO1xuICAgIHRoaXMudmlld0ggPSBNYXRoLm1heCgyNDAsIGdhbWVTaXplLmhlaWdodCk7XG4gICAgaWYgKHRoaXMuYmdUaWxlKSB7XG4gICAgICB0aGlzLmJnVGlsZS5zZXRTaXplKHRoaXMudmlld1csIHRoaXMudmlld0gpO1xuICAgICAgY29uc3Qgc2NhbGVZID0gdGhpcy52aWV3SCAvIDEwMjQ7XG4gICAgICB0aGlzLmJnVGlsZS5zZXRUaWxlU2NhbGUoc2NhbGVZLCBzY2FsZVkpO1xuICAgIH1cbiAgICB0aGlzLmNvbXB1dGVMYXlvdXQoKTtcbiAgICB0aGlzLnJlYnVpbGRBeGlzTGFiZWxzKCk7XG4gICAgdGhpcy5zeW5jV29ybGRQb3NpdGlvbnMoKTtcbiAgfVxuXG4gIHByaXZhdGUgY29tcHV0ZUxheW91dCgpOiB2b2lkIHtcbiAgICBjb25zdCBjb21wYWN0ID0gdGhpcy52aWV3SCA8IDQ4MDtcbiAgICBjb25zdCB0b3BNYXJnaW4gPSBjb21wYWN0ID8gNTIgOiA3NjtcbiAgICBjb25zdCBib3R0b21NYXJnaW4gPSBjb21wYWN0ID8gMTMyIDogMTc4O1xuICAgIGNvbnN0IHNpZGVQYWQgPSBNYXRoLm1heCg0NCwgTWF0aC5taW4oOTYsIHRoaXMudmlld1cgKiAwLjA3NSkpO1xuXG4gICAgdGhpcy50cmFja0xlZnQgPSBzaWRlUGFkO1xuICAgIHRoaXMudHJhY2tSaWdodCA9IHRoaXMudmlld1cgLSBzaWRlUGFkO1xuICAgIHRoaXMudHJhY2tZID0gdG9wTWFyZ2luICsgKHRoaXMudmlld0ggLSB0b3BNYXJnaW4gLSBib3R0b21NYXJnaW4pICogMC41MjtcblxuICAgIGNvbnN0IHRyYWNrU3BhbiA9IE1hdGgubWF4KDI2MCwgdGhpcy50cmFja1JpZ2h0IC0gdGhpcy50cmFja0xlZnQpO1xuICAgIHRoaXMuZHJvbmVCYXNlU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0cmFja1NwYW4gLyAzMjAwLCAwLjIyLCAwLjM4KTtcblxuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUuc2V0U2l6ZSh0aGlzLnZpZXdXLCB0aGlzLnZpZXdIKTtcbiAgICAgIGNvbnN0IGJnU2NhbGUgPSBNYXRoLm1heCh0aGlzLnZpZXdIIC8gMTAyNCwgMC41KTtcbiAgICAgIHRoaXMuYmdUaWxlLnNldFRpbGVTY2FsZShiZ1NjYWxlLCBiZ1NjYWxlKTtcbiAgICB9XG5cbiAgICBpZiAodGhpcy5idW95KSB7XG4gICAgICBjb25zdCBidW95U2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmRyb25lQmFzZVNjYWxlICogMC45MiwgMC4yLCAwLjM0KTtcbiAgICAgIHRoaXMuYnVveS5zZXRTY2FsZShidW95U2NhbGUpO1xuICAgIH1cblxuICAgIGZvciAoY29uc3QgayBvZiB0aGlzLmtlbHBJdGVtcykge1xuICAgICAgay5iYXNlU2NhbGUgPSBQaGFzZXIuTWF0aC5DbGFtcCh0aGlzLmRyb25lQmFzZVNjYWxlICogMS4xMiwgMC4yNCwgMC40Mik7XG4gICAgICBrLnNwcml0ZS5zZXRTY2FsZShrLmJhc2VTY2FsZSk7XG4gICAgfVxuXG4gICAgdGhpcy50YXJnZXRWaXN1YWxTY2FsZVggPSB0aGlzLmRyb25lSGVhZGluZyAqIHRoaXMuZHJvbmVCYXNlU2NhbGU7XG4gICAgdGhpcy5kcm9uZVZpc3VhbFNjYWxlWCA9IHRoaXMudGFyZ2V0VmlzdWFsU2NhbGVYO1xuICAgIGlmICh0aGlzLmRyb25lKSB7XG4gICAgICB0aGlzLmRyb25lLnNldFNjYWxlKHRoaXMuZHJvbmVWaXN1YWxTY2FsZVgsIHRoaXMuZHJvbmVCYXNlU2NhbGUpO1xuICAgIH1cbiAgfVxuXG4gIHB1YmxpYyBnZXRDdXJyZW50TGV2ZWwoKTogTGV2ZWxDb25maWcge1xuICAgIHJldHVybiBMRVZFTFNbdGhpcy5sZXZlbEluZGV4XTtcbiAgfVxuXG4gIHB1YmxpYyBzdGFydEdhbWUoKTogdm9pZCB7XG4gICAgdGhpcy5zY29yZSA9IDA7XG4gICAgdGhpcy5saXZlcyA9IDM7XG4gICAgdGhpcy5waGFzZSA9ICdwcm9ncmFtbWluZyc7XG4gICAgdGhpcy5sb2FkTGV2ZWwoMCwgZmFsc2UpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ3BpbmcnLCB7IHZvbHVtZTogMC42IH0pO1xuICB9XG5cbiAgcHVibGljIGxvYWRMZXZlbChpbmRleDogbnVtYmVyLCBrZWVwVGl0bGVQaGFzZSA9IGZhbHNlKTogdm9pZCB7XG4gICAgdGhpcy5sZXZlbEluZGV4ID0gUGhhc2VyLk1hdGguQ2xhbXAoaW5kZXgsIDAsIExFVkVMUy5sZW5ndGggLSAxKTtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuXG4gICAgdGhpcy5zbG90VmFsdWVzID0gQXJyYXkuZnJvbSh7IGxlbmd0aDogbHZsLnNsb3RDb3VudCB9LCAoKSA9PiBudWxsKTtcbiAgICB0aGlzLmFjdGl2ZVNsb3RJbmRleCA9IDA7XG4gICAgdGhpcy5hdHRlbXB0c09uTGV2ZWwgPSAwO1xuICAgIHRoaXMuZHJvbmVDb29yZCA9IGx2bC5zdGFydENvb3JkO1xuICAgIHRoaXMuZHJvbmVIZWFkaW5nID0gMTtcbiAgICB0aGlzLnRhcmdldFZpc3VhbFNjYWxlWCA9IHRoaXMuZHJvbmVCYXNlU2NhbGU7XG4gICAgdGhpcy5kcm9uZVZpc3VhbFNjYWxlWCA9IHRoaXMuZHJvbmVCYXNlU2NhbGU7XG4gICAgdGhpcy50YW5nbGVTaGFrZVRpbWVyID0gMDtcbiAgICB0aGlzLmZsaXBGbGFzaFRpbWVyID0gMDtcbiAgICB0aGlzLmlnbml0aW9uU3RlcElkeCA9IC0xO1xuICAgIGlmICgha2VlcFRpdGxlUGhhc2UpIHtcbiAgICAgIHRoaXMucGhhc2UgPSAncHJvZ3JhbW1pbmcnO1xuICAgIH1cblxuICAgIC8vIENsZWFyIG9sZCBrZWxwIHNwcml0ZXNcbiAgICBmb3IgKGNvbnN0IGsgb2YgdGhpcy5rZWxwSXRlbXMpIHtcbiAgICAgIGsuc3ByaXRlLmRlc3Ryb3koKTtcbiAgICB9XG4gICAgdGhpcy5rZWxwSXRlbXMgPSBbXTtcblxuICAgIC8vIFNwYXduIGtlbHAgaGF6YXJkcyBmb3IgdGhpcyBsZXZlbFxuICAgIGNvbnN0IGtlbHBTY2FsZSA9IFBoYXNlci5NYXRoLkNsYW1wKHRoaXMuZHJvbmVCYXNlU2NhbGUgKiAxLjEyLCAwLjI0LCAwLjQyKTtcbiAgICBmb3IgKGNvbnN0IGNmZyBvZiBsdmwua2VscCkge1xuICAgICAgY29uc3Qgc3AgPSB0aGlzLmFkZC5pbWFnZSh0aGlzLmNvb3JkVG9YKGNmZy5jb29yZCksIHRoaXMudHJhY2tZLCAna2VscCcpLnNldE9yaWdpbigwLjUsIDAuNjcpLnNldFNjYWxlKGtlbHBTY2FsZSkuc2V0RGVwdGgoNyk7XG4gICAgICB0aGlzLmtlbHBJdGVtcy5wdXNoKHtcbiAgICAgICAgc3ByaXRlOiBzcCxcbiAgICAgICAgY29vcmQ6IGNmZy5jb29yZCxcbiAgICAgICAgZHJpZnRpbmc6IEJvb2xlYW4oY2ZnLmRyaWZ0aW5nKSxcbiAgICAgICAgZHJpZnRTcGVlZDogY2ZnLmRyaWZ0U3BlZWQgPz8gMS40LFxuICAgICAgICBkcmlmdFBoYXNlOiBjZmcuZHJpZnRQaGFzZSA/PyAwLFxuICAgICAgICBkcmlmdEFtcDogY2ZnLmRyaWZ0QW1wID8/IDkwLFxuICAgICAgICBiYXNlU2NhbGU6IGtlbHBTY2FsZSxcbiAgICAgICAgdGFuZ2xlZEhpdDogZmFsc2UsXG4gICAgICB9KTtcbiAgICB9XG5cbiAgICB0aGlzLmJ1b3kuY2xlYXJUaW50KCkuc2V0VGludE1vZGUoUGhhc2VyLlRpbnRNb2Rlcy5NVUxUSVBMWSk7XG4gICAgdGhpcy5kcm9uZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICB0aGlzLmRyb25lLnNldFJvdGF0aW9uKDApO1xuXG4gICAgdGhpcy5yZWJ1aWxkQXhpc0xhYmVscygpO1xuICAgIHRoaXMucmVjb21wdXRlRXZhbHVhdGlvbihmYWxzZSk7XG4gICAgdGhpcy5zeW5jV29ybGRQb3NpdGlvbnMoKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNldEFjdGl2ZVNsb3Qoc2xvdEluZGV4OiBudW1iZXIpOiB2b2lkIHtcbiAgICBpZiAodGhpcy5waGFzZSAhPT0gJ3Byb2dyYW1taW5nJykgcmV0dXJuO1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgaWYgKHNsb3RJbmRleCA8IDAgfHwgc2xvdEluZGV4ID49IGx2bC5zbG90Q291bnQpIHJldHVybjtcblxuICAgIC8vIElmIGNsaWNraW5nIGFuIGFscmVhZHktZmlsbGVkIGFjdGl2ZSBzbG90LCBjbGVhciBpdCBmb3IgcXVpY2sgZWRpdGluZ1xuICAgIGlmICh0aGlzLmFjdGl2ZVNsb3RJbmRleCA9PT0gc2xvdEluZGV4ICYmIHRoaXMuc2xvdFZhbHVlc1tzbG90SW5kZXhdICE9PSBudWxsKSB7XG4gICAgICB0aGlzLnNsb3RWYWx1ZXNbc2xvdEluZGV4XSA9IG51bGw7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdjbGljaycsIHsgcmF0ZTogMC44NSB9KTtcbiAgICAgIHRoaXMucmVjb21wdXRlRXZhbHVhdGlvbih0cnVlKTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgdGhpcy5hY3RpdmVTbG90SW5kZXggPSBzbG90SW5kZXg7XG4gICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snKTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICB9XG5cbiAgcHVibGljIHNlbGVjdENoaXBCeUluZGV4KGNoaXBJbmRleDogbnVtYmVyKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgIT09ICdwcm9ncmFtbWluZycpIHJldHVybjtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIGNvbnN0IGNoaXAgPSBsdmwuY2hvaWNlc1tjaGlwSW5kZXhdO1xuICAgIGlmICghY2hpcCkgcmV0dXJuO1xuXG4gICAgY29uc3QgcHJldkhlYWRpbmcgPSB0aGlzLmxhc3RFdmFsPy5maW5hbEhlYWRpbmcgPz8gMTtcbiAgICB0aGlzLnNsb3RWYWx1ZXNbdGhpcy5hY3RpdmVTbG90SW5kZXhdID0gY2hpcDtcblxuICAgIC8vIEFkdmFuY2UgYWN0aXZlIHNsb3QgdG8gbmV4dCBlbXB0eSBzbG90IGlmIGF2YWlsYWJsZVxuICAgIGNvbnN0IG5leHRFbXB0eSA9IHRoaXMuc2xvdFZhbHVlcy5maW5kSW5kZXgoKHMpID0+IHMgPT09IG51bGwpO1xuICAgIGlmIChuZXh0RW1wdHkgIT09IC0xKSB7XG4gICAgICB0aGlzLmFjdGl2ZVNsb3RJbmRleCA9IG5leHRFbXB0eTtcbiAgICB9XG5cbiAgICB0aGlzLnJlY29tcHV0ZUV2YWx1YXRpb24odHJ1ZSk7XG4gICAgY29uc3QgbmV3SGVhZGluZyA9IHRoaXMubGFzdEV2YWwuZmluYWxIZWFkaW5nO1xuXG4gICAgaWYgKG5ld0hlYWRpbmcgIT09IHByZXZIZWFkaW5nKSB7XG4gICAgICB0aGlzLnRyaWdnZXJQb2xhcml0eUZsaXBWaXN1YWwobmV3SGVhZGluZywgY2hpcC5pc05lZ2F0aXZlID8gJzE4MFx1MDBCMCBGTElQIScgOiAnRkxJUFBFRCEnKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5hdWRpbz8ucGxheSgnY2xpY2snLCB7IHJhdGU6IGNoaXAuaXNOZWdhdGl2ZSA/IDAuOTIgOiAxLjA4IH0pO1xuICAgICAgdGhpcy5zcGF3blBvbGFyaXR5UmluZyh0aGlzLmRyb25lLngsIHRoaXMuZHJvbmUueSwgbmV3SGVhZGluZyA+IDAgPyAweDM4ZThmZiA6IDB4ZmY5ZjJlLCA1NCk7XG4gICAgfVxuXG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXNldEV4cHJlc3Npb24oKTogdm9pZCB7XG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdpZ25pdGluZycgfHwgdGhpcy5waGFzZSA9PT0gJ21vdmluZycpIHJldHVybjtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMuc2xvdFZhbHVlcyA9IEFycmF5LmZyb20oeyBsZW5ndGg6IGx2bC5zbG90Q291bnQgfSwgKCkgPT4gbnVsbCk7XG4gICAgdGhpcy5hY3RpdmVTbG90SW5kZXggPSAwO1xuICAgIHRoaXMuZHJvbmVDb29yZCA9IGx2bC5zdGFydENvb3JkO1xuICAgIHRoaXMudGFuZ2xlU2hha2VUaW1lciA9IDA7XG4gICAgdGhpcy5kcm9uZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICB0aGlzLmRyb25lLnNldFJvdGF0aW9uKDApO1xuICAgIGZvciAoY29uc3QgayBvZiB0aGlzLmtlbHBJdGVtcykge1xuICAgICAgay50YW5nbGVkSGl0ID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMucGhhc2UgPSAncHJvZ3JhbW1pbmcnO1xuICAgIHRoaXMucmVjb21wdXRlRXZhbHVhdGlvbih0cnVlKTtcbiAgICB0aGlzLnN5bmNXb3JsZFBvc2l0aW9ucygpO1xuICAgIHRoaXMuYXVkaW8/LnBsYXkoJ2NsaWNrJywgeyByYXRlOiAwLjggfSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyByZXRyeUFmdGVyUnVuKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAndGFuZ2xlZCcgJiYgdGhpcy5waGFzZSAhPT0gJ21pc3NlZCcpIHJldHVybjtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMuZHJvbmVDb29yZCA9IGx2bC5zdGFydENvb3JkO1xuICAgIHRoaXMudGFuZ2xlU2hha2VUaW1lciA9IDA7XG4gICAgdGhpcy5kcm9uZS5jbGVhclRpbnQoKS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICB0aGlzLmRyb25lLnNldFJvdGF0aW9uKDApO1xuICAgIGZvciAoY29uc3QgayBvZiB0aGlzLmtlbHBJdGVtcykge1xuICAgICAgay50YW5nbGVkSGl0ID0gZmFsc2U7XG4gICAgfVxuICAgIHRoaXMucGhhc2UgPSAncHJvZ3JhbW1pbmcnO1xuICAgIHRoaXMucmVjb21wdXRlRXZhbHVhdGlvbihmYWxzZSk7XG4gICAgdGhpcy5zeW5jV29ybGRQb3NpdGlvbnMoKTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdwaW5nJywgeyB2b2x1bWU6IDAuNDUsIHJhdGU6IDAuOTUgfSk7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHB1YmxpYyBuZXh0TGV2ZWwoKTogdm9pZCB7XG4gICAgaWYgKHRoaXMubGV2ZWxJbmRleCArIDEgPCBMRVZFTFMubGVuZ3RoKSB7XG4gICAgICB0aGlzLmxvYWRMZXZlbCh0aGlzLmxldmVsSW5kZXggKyAxLCBmYWxzZSk7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdwaW5nJywgeyB2b2x1bWU6IDAuNiwgcmF0ZTogMS4xIH0pO1xuICAgIH0gZWxzZSB7XG4gICAgICAvLyBSZXN0YXJ0IGZ1bGwgbWlzc2lvblxuICAgICAgdGhpcy5zdGFydEdhbWUoKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgbGF1bmNoKCk6IHZvaWQge1xuICAgIGlmICh0aGlzLnBoYXNlICE9PSAncHJvZ3JhbW1pbmcnKSByZXR1cm47XG4gICAgaWYgKCF0aGlzLmxhc3RFdmFsLmNvbXBsZXRlIHx8ICF0aGlzLmxhc3RFdmFsLnZhbGlkIHx8IHRoaXMubGFzdEV2YWwudmFsdWUgPT09IG51bGwpIHJldHVybjtcblxuICAgIHRoaXMuYXR0ZW1wdHNPbkxldmVsICs9IDE7XG4gICAgdGhpcy5waGFzZSA9ICdpZ25pdGluZyc7XG4gICAgdGhpcy5pZ25pdGlvblRpbWVyID0gMDtcbiAgICB0aGlzLmlnbml0aW9uU3RlcElkeCA9IC0xO1xuXG4gICAgLy8gUmVzZXQgaGVhZGluZyB0byArMSBhdCBzdGFydCBvZiBpZ25pdGlvbiBzbyBwbGF5ZXIgd2F0Y2hlcyBldmVyeSBuZWdhdGl2ZSBzaWduIGZsaXAgMTgwXHUwMEIwIGluIHNlcXVlbmNlIVxuICAgIHRoaXMuZHJvbmVIZWFkaW5nID0gMTtcbiAgICB0aGlzLnRhcmdldFZpc3VhbFNjYWxlWCA9IHRoaXMuZHJvbmVCYXNlU2NhbGU7XG4gICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgfVxuXG4gIHByaXZhdGUgcmVjb21wdXRlRXZhbHVhdGlvbihhbmltYXRlSGVhZGluZzogYm9vbGVhbik6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgdGhpcy5sYXN0RXZhbCA9IGV2YWx1YXRlRXhwcmVzc2lvbihsdmwucGFydHMsIHRoaXMuc2xvdFZhbHVlcyk7XG4gICAgdGhpcy5kcm9uZUhlYWRpbmcgPSB0aGlzLmxhc3RFdmFsLmZpbmFsSGVhZGluZztcbiAgICB0aGlzLnRhcmdldFZpc3VhbFNjYWxlWCA9IHRoaXMuZHJvbmVIZWFkaW5nICogdGhpcy5kcm9uZUJhc2VTY2FsZTtcbiAgICBpZiAoIWFuaW1hdGVIZWFkaW5nKSB7XG4gICAgICB0aGlzLmRyb25lVmlzdWFsU2NhbGVYID0gdGhpcy50YXJnZXRWaXN1YWxTY2FsZVg7XG4gICAgfVxuICB9XG5cbiAgcHJpdmF0ZSB0cmlnZ2VyUG9sYXJpdHlGbGlwVmlzdWFsKG5ld0hlYWRpbmc6IDEgfCAtMSwgdGV4dDogc3RyaW5nKTogdm9pZCB7XG4gICAgdGhpcy5kcm9uZUhlYWRpbmcgPSBuZXdIZWFkaW5nO1xuICAgIHRoaXMudGFyZ2V0VmlzdWFsU2NhbGVYID0gbmV3SGVhZGluZyAqIHRoaXMuZHJvbmVCYXNlU2NhbGU7XG4gICAgdGhpcy5mbGlwRmxhc2hUaW1lciA9IDAuNzI7XG4gICAgdGhpcy5mbGlwQ2FsbG91dC5zZXRUZXh0KHRleHQpO1xuICAgIHRoaXMuZmxpcENhbGxvdXQuc2V0Q29sb3IobmV3SGVhZGluZyA+IDAgPyAnIzM4ZThmZicgOiAnI2ZmOWYyZScpO1xuICAgIHRoaXMuZmxpcENhbGxvdXQuc2V0UG9zaXRpb24odGhpcy5kcm9uZS54LCB0aGlzLmRyb25lLnkgLSA0NCk7XG4gICAgdGhpcy5mbGlwQ2FsbG91dC5zZXRBbHBoYSgxKTtcbiAgICB0aGlzLnNwYXduUG9sYXJpdHlSaW5nKHRoaXMuZHJvbmUueCwgdGhpcy5kcm9uZS55LCBuZXdIZWFkaW5nID4gMCA/IDB4MzhlOGZmIDogMHhmZjlmMmUsIDc4KTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCdmbGlwJywgeyByYXRlOiBuZXdIZWFkaW5nID4gMCA/IDEuMTIgOiAwLjkyIH0pO1xuICB9XG5cbiAgcHJpdmF0ZSBzcGF3blBvbGFyaXR5UmluZyh4OiBudW1iZXIsIHk6IG51bWJlciwgY29sb3I6IG51bWJlciwgbWF4UjogbnVtYmVyKTogdm9pZCB7XG4gICAgdGhpcy5yaW5ncy5wdXNoKHsgeCwgeSwgcjogMTAsIG1heFIsIGNvbG9yLCBhbHBoYTogMC45NSB9KTtcbiAgfVxuXG4gIHByaXZhdGUgc3Bhd25CdWJibGUoeDogbnVtYmVyLCB5OiBudW1iZXIsIHZ4OiBudW1iZXIsIHZ5OiBudW1iZXIsIHIgPSAzKTogdm9pZCB7XG4gICAgaWYgKHRoaXMuYnViYmxlcy5sZW5ndGggPiA5MCkgcmV0dXJuO1xuICAgIHRoaXMuYnViYmxlcy5wdXNoKHtcbiAgICAgIHgsXG4gICAgICB5LFxuICAgICAgdngsXG4gICAgICB2eSxcbiAgICAgIHIsXG4gICAgICBhbHBoYTogMC44LFxuICAgICAgbGlmZTogMCxcbiAgICAgIG1heExpZmU6IDAuNTUgKyBNYXRoLnJhbmRvbSgpICogMC41NSxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgY29vcmRUb1goY29vcmQ6IG51bWJlcik6IG51bWJlciB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCB0ID0gKGNvb3JkIC0gbHZsLm1pbkNvb3JkKSAvIChsdmwubWF4Q29vcmQgLSBsdmwubWluQ29vcmQpO1xuICAgIHJldHVybiB0aGlzLnRyYWNrTGVmdCArIHQgKiAodGhpcy50cmFja1JpZ2h0IC0gdGhpcy50cmFja0xlZnQpO1xuICB9XG5cbiAgcHJpdmF0ZSByZWJ1aWxkQXhpc0xhYmVscygpOiB2b2lkIHtcbiAgICBmb3IgKGNvbnN0IGxibCBvZiB0aGlzLmF4aXNMYWJlbHMpIHtcbiAgICAgIGxibC5kZXN0cm95KCk7XG4gICAgfVxuICAgIHRoaXMuYXhpc0xhYmVscyA9IFtdO1xuXG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCBzcGFuID0gbHZsLm1heENvb3JkIC0gbHZsLm1pbkNvb3JkO1xuICAgIGNvbnN0IHN0ZXAgPSBzcGFuIDw9IDI0ID8gMiA6IDQ7XG5cbiAgICBmb3IgKGxldCBjID0gTWF0aC5jZWlsKGx2bC5taW5Db29yZCAvIHN0ZXApICogc3RlcDsgYyA8PSBsdmwubWF4Q29vcmQ7IGMgKz0gc3RlcCkge1xuICAgICAgY29uc3QgeCA9IHRoaXMuY29vcmRUb1goYyk7XG4gICAgICBjb25zdCBpc09yaWdpbiA9IGMgPT09IDA7XG4gICAgICBjb25zdCB0eHQgPSB0aGlzLmFkZFxuICAgICAgICAudGV4dCh4LCB0aGlzLnRyYWNrWSArIDQ2LCBmb3JtYXRDb29yZChjKSwge1xuICAgICAgICAgIGZvbnRGYW1pbHk6ICdTcGFjZU1vbm8sIG1vbm9zcGFjZScsXG4gICAgICAgICAgZm9udFNpemU6IGlzT3JpZ2luID8gJzE0cHgnIDogJzExcHgnLFxuICAgICAgICAgIGNvbG9yOiBpc09yaWdpbiA/ICcjZmZkNDNiJyA6IGMgPiAwID8gJyM2NmM5ZTAnIDogJyNkOTlhNWInLFxuICAgICAgICB9KVxuICAgICAgICAuc2V0T3JpZ2luKDAuNSwgMClcbiAgICAgICAgLnNldERlcHRoKDQpO1xuICAgICAgdGhpcy5heGlzTGFiZWxzLnB1c2godHh0KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHN5bmNXb3JsZFBvc2l0aW9ucygpOiB2b2lkIHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIGNvbnN0IGJvYiA9IE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDIuNCkgKiA1O1xuXG4gICAgLy8gVGFyZ2V0IGJ1b3kgcG9zaXRpb25cbiAgICBjb25zdCBieCA9IHRoaXMuY29vcmRUb1gobHZsLnRhcmdldENvb3JkKTtcbiAgICBjb25zdCBieSA9IHRoaXMudHJhY2tZICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMi4wICsgMS4xKSAqIDY7XG4gICAgdGhpcy5idW95LnNldFBvc2l0aW9uKGJ4LCBieSk7XG4gICAgdGhpcy5idW95TGFiZWwuc2V0VGV4dChgVEFSR0VUICR7Zm9ybWF0Q29vcmQobHZsLnRhcmdldENvb3JkKX1gKTtcbiAgICB0aGlzLmJ1b3lMYWJlbC5zZXRDb2xvcihsdmwudGFyZ2V0Q29vcmQgPj0gMCA/ICcjMzhlOGZmJyA6ICcjZmY5ZjJlJyk7XG4gICAgdGhpcy5idW95TGFiZWwuc2V0UG9zaXRpb24oYngsIGJ5IC0gNTgpO1xuXG4gICAgLy8gS2VscCBwb3NpdGlvbnNcbiAgICBmb3IgKGNvbnN0IGsgb2YgdGhpcy5rZWxwSXRlbXMpIHtcbiAgICAgIGNvbnN0IGt4ID0gdGhpcy5jb29yZFRvWChrLmNvb3JkKTtcbiAgICAgIGxldCBreSA9IHRoaXMudHJhY2tZICsgTWF0aC5zaW4odGhpcy5zaW1UaW1lICogMS44ICsgay5kcmlmdFBoYXNlKSAqIDY7XG4gICAgICBpZiAoay5kcmlmdGluZykge1xuICAgICAgICBjb25zdCBjbGFtcGVkQW1wID0gTWF0aC5taW4oay5kcmlmdEFtcCwgKHRoaXMudmlld0ggPCA0ODAgPyA1OCA6IDk2KSk7XG4gICAgICAgIGt5ID0gdGhpcy50cmFja1kgKyBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiBrLmRyaWZ0U3BlZWQgKyBrLmRyaWZ0UGhhc2UpICogY2xhbXBlZEFtcDtcbiAgICAgIH1cbiAgICAgIGsuc3ByaXRlLnNldFBvc2l0aW9uKGt4LCBreSk7XG4gICAgICBrLnNwcml0ZS5zZXRSb3RhdGlvbihNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAyLjIgKyBrLmRyaWZ0UGhhc2UpICogMC4wNyk7XG4gICAgfVxuXG4gICAgLy8gRHJvbmUgcG9zaXRpb25cbiAgICBjb25zdCBkeCA9IHRoaXMuY29vcmRUb1godGhpcy5kcm9uZUNvb3JkKTtcbiAgICBjb25zdCBzaGFrZVggPSB0aGlzLnRhbmdsZVNoYWtlVGltZXIgPiAwID8gTWF0aC5zaW4odGhpcy5zaW1UaW1lICogNTUpICogNiA6IDA7XG4gICAgY29uc3Qgc2hha2VZID0gdGhpcy50YW5nbGVTaGFrZVRpbWVyID4gMCA/IE1hdGguY29zKHRoaXMuc2ltVGltZSAqIDQ4KSAqIDQgOiAwO1xuICAgIGNvbnN0IGR5ID0gdGhpcy50cmFja1kgKyBib2IgKyBzaGFrZVk7XG4gICAgdGhpcy5kcm9uZS5zZXRQb3NpdGlvbihkeCArIHNoYWtlWCwgZHkpO1xuICAgIHRoaXMuZHJvbmUuc2V0U2NhbGUodGhpcy5kcm9uZVZpc3VhbFNjYWxlWCwgdGhpcy5kcm9uZUJhc2VTY2FsZSk7XG5cbiAgICB0aGlzLmRyb25lQ29vcmRMYWJlbC5zZXRUZXh0KGZvcm1hdENvb3JkKHRoaXMuZHJvbmVDb29yZCkpO1xuICAgIHRoaXMuZHJvbmVDb29yZExhYmVsLnNldFBvc2l0aW9uKGR4LCBkeSAtIDI2KTtcblxuICAgIGlmICh0aGlzLmZsaXBGbGFzaFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5mbGlwQ2FsbG91dC5zZXRQb3NpdGlvbihkeCwgZHkgLSA1MiAtICgwLjcyIC0gdGhpcy5mbGlwRmxhc2hUaW1lcikgKiAyNik7XG4gICAgICB0aGlzLmZsaXBDYWxsb3V0LnNldEFscGhhKE1hdGgubWluKDEsIHRoaXMuZmxpcEZsYXNoVGltZXIgKiAyLjIpKTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGhpcy5mbGlwQ2FsbG91dC5zZXRBbHBoYSgwKTtcbiAgICB9XG4gIH1cblxuICBwdWJsaWMgc3RlcFNpbXVsYXRpb24oZHQ6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGx2bCA9IHRoaXMuZ2V0Q3VycmVudExldmVsKCk7XG4gICAgdGhpcy5zaW1UaW1lICs9IGR0O1xuXG4gICAgLy8gU2Nyb2xsIG9jZWFuIGJhY2tncm91bmQgZ2VudGx5IHdpdGggY3VycmVudFxuICAgIGlmICh0aGlzLmJnVGlsZSkge1xuICAgICAgdGhpcy5iZ1RpbGUudGlsZVBvc2l0aW9uWCAtPSBsdmwuY3VycmVudEtub3RzICogMjYgKiBkdDtcbiAgICB9XG5cbiAgICAvLyBVcGRhdGUgYW1iaWVudCBjdXJyZW50IHN0cmVha3NcbiAgICBjb25zdCBkaXIgPSBsdmwuY3VycmVudEtub3RzID49IDAgPyAxIDogLTE7XG4gICAgZm9yIChjb25zdCBzIG9mIHRoaXMuc3RyZWFrcykge1xuICAgICAgcy54ICs9IGRpciAqIHMuc3BlZWQgKiBkdDtcbiAgICAgIGlmIChzLnggPiB0aGlzLnZpZXdXICsgMTAwKSBzLnggPSAtMTAwO1xuICAgICAgaWYgKHMueCA8IC0xMDApIHMueCA9IHRoaXMudmlld1cgKyAxMDA7XG4gICAgfVxuXG4gICAgLy8gUGVyaW9kaWMgc29uYXIgcGluZyByaW5nIGFyb3VuZCB0YXJnZXQgYnVveVxuICAgIHRoaXMuc29uYXJQaW5nVGltZXIgKz0gZHQ7XG4gICAgaWYgKHRoaXMuc29uYXJQaW5nVGltZXIgPj0gMi4yKSB7XG4gICAgICB0aGlzLnNvbmFyUGluZ1RpbWVyID0gMDtcbiAgICAgIHRoaXMuc3Bhd25Qb2xhcml0eVJpbmcoXG4gICAgICAgIHRoaXMuYnVveS54LFxuICAgICAgICB0aGlzLmJ1b3kueSAtIDE2LFxuICAgICAgICBsdmwudGFyZ2V0Q29vcmQgPj0gMCA/IDB4MzhlOGZmIDogMHhmZjlmMmUsXG4gICAgICAgIDc0LFxuICAgICAgKTtcbiAgICB9XG5cbiAgICAvLyBTbW9vdGhseSBpbnRlcnBvbGF0ZSBkcm9uZSdzIDE4MC1kZWdyZWUgdmlzdWFsIGZsaXBcbiAgICBjb25zdCBmbGlwUmF0ZSA9IDE0O1xuICAgIHRoaXMuZHJvbmVWaXN1YWxTY2FsZVggKz0gKHRoaXMudGFyZ2V0VmlzdWFsU2NhbGVYIC0gdGhpcy5kcm9uZVZpc3VhbFNjYWxlWCkgKiBNYXRoLm1pbigxLCBkdCAqIGZsaXBSYXRlKTtcblxuICAgIGlmICh0aGlzLmZsaXBGbGFzaFRpbWVyID4gMCkge1xuICAgICAgdGhpcy5mbGlwRmxhc2hUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMuZmxpcEZsYXNoVGltZXIgLSBkdCk7XG4gICAgfVxuXG4gICAgaWYgKHRoaXMudGFuZ2xlU2hha2VUaW1lciA+IDApIHtcbiAgICAgIHRoaXMudGFuZ2xlU2hha2VUaW1lciA9IE1hdGgubWF4KDAsIHRoaXMudGFuZ2xlU2hha2VUaW1lciAtIGR0KTtcbiAgICB9XG5cbiAgICAvLyBBbWJpZW50IHRpdGxlIGRlbW8gc3dheVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLmRyb25lQ29vcmQgPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAwLjY1KSAqIDQuNTtcbiAgICAgIGNvbnN0IG5ld0g6IDEgfCAtMSA9IE1hdGguY29zKHRoaXMuc2ltVGltZSAqIDAuNjUpID49IDAgPyAxIDogLTE7XG4gICAgICB0aGlzLmRyb25lSGVhZGluZyA9IG5ld0g7XG4gICAgICB0aGlzLnRhcmdldFZpc3VhbFNjYWxlWCA9IG5ld0ggKiB0aGlzLmRyb25lQmFzZVNjYWxlO1xuICAgIH1cblxuICAgIC8vIFNlcXVlbmNlZCBQb2xhcml0eSBJZ25pdGlvbiBQaGFzZVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnaWduaXRpbmcnKSB7XG4gICAgICB0aGlzLmlnbml0aW9uVGltZXIgKz0gZHQ7XG4gICAgICBjb25zdCBzdGVwRHVyYXRpb24gPSAwLjM0O1xuICAgICAgY29uc3QgZXhwZWN0ZWRTdGVwID0gTWF0aC5mbG9vcih0aGlzLmlnbml0aW9uVGltZXIgLyBzdGVwRHVyYXRpb24pO1xuXG4gICAgICBpZiAoZXhwZWN0ZWRTdGVwID4gdGhpcy5pZ25pdGlvblN0ZXBJZHggJiYgZXhwZWN0ZWRTdGVwIDwgdGhpcy5sYXN0RXZhbC5zdGVwcy5sZW5ndGgpIHtcbiAgICAgICAgdGhpcy5pZ25pdGlvblN0ZXBJZHggPSBleHBlY3RlZFN0ZXA7XG4gICAgICAgIGNvbnN0IHN0ZXAgPSB0aGlzLmxhc3RFdmFsLnN0ZXBzW2V4cGVjdGVkU3RlcF07XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ2lnbml0aW9uU3RlcCcsIGV4cGVjdGVkU3RlcCk7XG4gICAgICAgIGlmIChzdGVwLmZsaXBwZWQpIHtcbiAgICAgICAgICB0aGlzLnRyaWdnZXJQb2xhcml0eUZsaXBWaXN1YWwoc3RlcC5oZWFkaW5nQWZ0ZXIsIGAke3N0ZXAubGFiZWx9IFx1MjE5MiAxODBcdTAwQjAgRkxJUCFgKTtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICB0aGlzLnNwYXduUG9sYXJpdHlSaW5nKHRoaXMuZHJvbmUueCwgdGhpcy5kcm9uZS55LCAweDM4ZThmZiwgNTApO1xuICAgICAgICAgIHRoaXMuYXVkaW8/LnBsYXkoJ3BpbmcnLCB7IHZvbHVtZTogMC40NSwgcmF0ZTogMS4xNSB9KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5pZ25pdGlvblRpbWVyID49IHRoaXMubGFzdEV2YWwuc3RlcHMubGVuZ3RoICogc3RlcER1cmF0aW9uICsgMC4xNikge1xuICAgICAgICB0aGlzLnBoYXNlID0gJ21vdmluZyc7XG4gICAgICAgIHRoaXMuZmxpZ2h0U3RhcnRDb29yZCA9IGx2bC5zdGFydENvb3JkO1xuICAgICAgICB0aGlzLmZsaWdodEVuZENvb3JkID0gUGhhc2VyLk1hdGguQ2xhbXAoXG4gICAgICAgICAgdGhpcy5sYXN0RXZhbC52YWx1ZSA/PyAwLFxuICAgICAgICAgIGx2bC5taW5Db29yZCxcbiAgICAgICAgICBsdmwubWF4Q29vcmQsXG4gICAgICAgICk7XG4gICAgICAgIHRoaXMuZmxpZ2h0RWxhcHNlZCA9IDA7XG4gICAgICAgIGNvbnN0IGRpc3QgPSBNYXRoLmFicyh0aGlzLmZsaWdodEVuZENvb3JkIC0gdGhpcy5mbGlnaHRTdGFydENvb3JkKTtcbiAgICAgICAgdGhpcy5mbGlnaHREdXJhdGlvbiA9IFBoYXNlci5NYXRoLkNsYW1wKDAuNjUgKyBkaXN0ICogMC4wNjUsIDAuNzUsIDEuODUpO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5KCd0aHJ1c3QnLCB7IHZvbHVtZTogMC42NSB9KTtcbiAgICAgICAgdGhpcy5lbWl0U3RhdGUoKTtcbiAgICAgIH1cbiAgICB9XG5cbiAgICAvLyBQcm9wdWxzaW9uIEZsaWdodCBQaGFzZVxuICAgIGlmICh0aGlzLnBoYXNlID09PSAnbW92aW5nJykge1xuICAgICAgdGhpcy5mbGlnaHRFbGFwc2VkICs9IGR0O1xuICAgICAgY29uc3QgcmF3VCA9IE1hdGgubWluKDEsIHRoaXMuZmxpZ2h0RWxhcHNlZCAvIHRoaXMuZmxpZ2h0RHVyYXRpb24pO1xuICAgICAgLy8gU21vb3RoIGVhc2Utb3V0IGN1YmljXG4gICAgICBjb25zdCBlYXNlZFQgPSAxIC0gTWF0aC5wb3coMSAtIHJhd1QsIDMpO1xuICAgICAgdGhpcy5kcm9uZUNvb3JkID0gUGhhc2VyLk1hdGguTGluZWFyKHRoaXMuZmxpZ2h0U3RhcnRDb29yZCwgdGhpcy5mbGlnaHRFbmRDb29yZCwgZWFzZWRUKTtcblxuICAgICAgLy8gRW1pdCB0aHJ1c3RlciBqZXQgYnViYmxlcyBiZWhpbmQgZHJvbmVcbiAgICAgIHRoaXMuYnViYmxlRW1pdFRpbWVyICs9IGR0O1xuICAgICAgaWYgKHRoaXMuYnViYmxlRW1pdFRpbWVyID49IDAuMDMpIHtcbiAgICAgICAgdGhpcy5idWJibGVFbWl0VGltZXIgPSAwO1xuICAgICAgICBjb25zdCB0YWlsWCA9IHRoaXMuZHJvbmUueCAtIHRoaXMuZHJvbmVIZWFkaW5nICogKHRoaXMuZHJvbmVCYXNlU2NhbGUgKiAxNTUpO1xuICAgICAgICB0aGlzLnNwYXduQnViYmxlKFxuICAgICAgICAgIHRhaWxYLFxuICAgICAgICAgIHRoaXMuZHJvbmUueSArIChNYXRoLnJhbmRvbSgpIC0gMC41KSAqIDE0LFxuICAgICAgICAgIC10aGlzLmRyb25lSGVhZGluZyAqICg0NSArIE1hdGgucmFuZG9tKCkgKiA1MCksXG4gICAgICAgICAgLTE4IC0gTWF0aC5yYW5kb20oKSAqIDI0LFxuICAgICAgICAgIDIuMiArIE1hdGgucmFuZG9tKCkgKiAyLjgsXG4gICAgICAgICk7XG4gICAgICB9XG5cbiAgICAgIC8vIENoZWNrIGtlbHAgaGF6YXJkIGNvbGxpc2lvbiBhbG9uZyB0cmFqZWN0b3J5XG4gICAgICBjb25zdCBkcm9uZVkgPSB0aGlzLnRyYWNrWSArIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDIuNCkgKiA1O1xuICAgICAgZm9yIChjb25zdCBrIG9mIHRoaXMua2VscEl0ZW1zKSB7XG4gICAgICAgIGNvbnN0IGhvcml6RGlzdCA9IE1hdGguYWJzKHRoaXMuZHJvbmVDb29yZCAtIGsuY29vcmQpO1xuICAgICAgICBjb25zdCB2ZXJ0RGlzdCA9IE1hdGguYWJzKGsuc3ByaXRlLnkgLSBkcm9uZVkpO1xuICAgICAgICBpZiAoaG9yaXpEaXN0IDwgMC43MiAmJiB2ZXJ0RGlzdCA8IDQyKSB7XG4gICAgICAgICAgay50YW5nbGVkSGl0ID0gdHJ1ZTtcbiAgICAgICAgICB0aGlzLnRhbmdsZUNvb3JkID0gay5jb29yZDtcbiAgICAgICAgICB0aGlzLmhhbmRsZUtlbHBUYW5nbGUoKTtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5waGFzZSA9PT0gJ21vdmluZycgJiYgcmF3VCA+PSAxKSB7XG4gICAgICAgIHRoaXMuZHJvbmVDb29yZCA9IHRoaXMubGFzdEV2YWwudmFsdWUgPz8gdGhpcy5mbGlnaHRFbmRDb29yZDtcbiAgICAgICAgdGhpcy5yZXNvbHZlQXJyaXZhbCgpO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICAvLyBHZW50bGUgaWRsZSBidWJibGVzIGZyb20gcHJvcGVsbGVyXG4gICAgICB0aGlzLmJ1YmJsZUVtaXRUaW1lciArPSBkdDtcbiAgICAgIGlmICh0aGlzLmJ1YmJsZUVtaXRUaW1lciA+PSAwLjI0KSB7XG4gICAgICAgIHRoaXMuYnViYmxlRW1pdFRpbWVyID0gMDtcbiAgICAgICAgY29uc3QgdGFpbFggPSB0aGlzLmRyb25lLnggLSB0aGlzLmRyb25lSGVhZGluZyAqICh0aGlzLmRyb25lQmFzZVNjYWxlICogMTQwKTtcbiAgICAgICAgdGhpcy5zcGF3bkJ1YmJsZSh0YWlsWCwgdGhpcy5kcm9uZS55LCAtdGhpcy5kcm9uZUhlYWRpbmcgKiAxMCwgLTIyLCAyLjIpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBidWJibGVzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMuYnViYmxlcy5sZW5ndGggLSAxOyBpID49IDA7IGktLSkge1xuICAgICAgY29uc3QgYiA9IHRoaXMuYnViYmxlc1tpXTtcbiAgICAgIGIubGlmZSArPSBkdDtcbiAgICAgIGIueCArPSBiLnZ4ICogZHQ7XG4gICAgICBiLnkgKz0gYi52eSAqIGR0O1xuICAgICAgYi5hbHBoYSA9IE1hdGgubWF4KDAsIDAuOCAqICgxIC0gYi5saWZlIC8gYi5tYXhMaWZlKSk7XG4gICAgICBpZiAoYi5saWZlID49IGIubWF4TGlmZSkge1xuICAgICAgICB0aGlzLmJ1YmJsZXMuc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFVwZGF0ZSBwb2xhcml0eSAvIHNvbmFyIHJpbmdzXG4gICAgZm9yIChsZXQgaSA9IHRoaXMucmluZ3MubGVuZ3RoIC0gMTsgaSA+PSAwOyBpLS0pIHtcbiAgICAgIGNvbnN0IHIgPSB0aGlzLnJpbmdzW2ldO1xuICAgICAgci5yICs9IChyLm1heFIgLSByLnIpICogTWF0aC5taW4oMSwgZHQgKiA0LjUpICsgMjggKiBkdDtcbiAgICAgIHIuYWxwaGEgPSBNYXRoLm1heCgwLCAxIC0gci5yIC8gci5tYXhSKTtcbiAgICAgIGlmIChyLnIgPj0gci5tYXhSKSB7XG4gICAgICAgIHRoaXMucmluZ3Muc3BsaWNlKGksIDEpO1xuICAgICAgfVxuICAgIH1cblxuICAgIHRoaXMuc3luY1dvcmxkUG9zaXRpb25zKCk7XG4gICAgdGhpcy5kcmF3R3JhcGhpY3MoKTtcbiAgfVxuXG4gIHByaXZhdGUgaGFuZGxlS2VscFRhbmdsZSgpOiB2b2lkIHtcbiAgICB0aGlzLnBoYXNlID0gJ3RhbmdsZWQnO1xuICAgIHRoaXMudGFuZ2xlU2hha2VUaW1lciA9IDAuNTU7XG4gICAgdGhpcy5saXZlcyA9IE1hdGgubWF4KDEsIHRoaXMubGl2ZXMgLSAxKTtcbiAgICB0aGlzLmRyb25lLnNldFRpbnQoMHg2NmU4OGEpLnNldFRpbnRNb2RlKFBoYXNlci5UaW50TW9kZXMuTVVMVElQTFkpO1xuICAgIHRoaXMuZHJvbmUuc2V0Um90YXRpb24odGhpcy5kcm9uZUhlYWRpbmcgKiAtMC4xOCk7XG4gICAgdGhpcy5zcGF3blBvbGFyaXR5UmluZyh0aGlzLmRyb25lLngsIHRoaXMuZHJvbmUueSwgMHhmZjU5NjQsIDg4KTtcbiAgICB0aGlzLmF1ZGlvPy5wbGF5KCd0YW5nbGUnLCB7IHZvbHVtZTogMC43NSB9KTtcbiAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuXG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCB3cm9uZ1NpZGUgPVxuICAgICAgKGx2bC50YXJnZXRDb29yZCA+IDAgJiYgdGhpcy50YW5nbGVDb29yZCA8IDApIHx8XG4gICAgICAobHZsLnRhcmdldENvb3JkIDwgMCAmJiB0aGlzLnRhbmdsZUNvb3JkID4gMCk7XG4gICAgY29uc3QgaGludCA9IHdyb25nU2lkZVxuICAgICAgPyBgUHJvcGVsbGVycyB0YW5nbGVkIGluIGtlbHAgYXQgJHtmb3JtYXRDb29yZCh0aGlzLnRhbmdsZUNvb3JkKX0hIFlvdXIgZXhwcmVzc2lvbiBzZW50IHRoZSBkcm9uZSBpbiB0aGUgb3Bwb3NpdGUgc2lnbiBkaXJlY3Rpb24uYFxuICAgICAgOiBgUHJvcGVsbGVycyB0YW5nbGVkIGluIGRyaWZ0aW5nIGtlbHAgYXQgJHtmb3JtYXRDb29yZCh0aGlzLnRhbmdsZUNvb3JkKX0hIFdhdGNoIHRoZSBrZWxwIGRyaWZ0IGN5Y2xlIGFuZCBsYXVuY2ggd2hlbiB0aGUgbGFuZSBjbGVhcnMuYDtcblxuICAgIHRoaXMuYnVzLmVtaXQoJ291dGNvbWUnLCB7XG4gICAgICBraW5kOiAndGFuZ2xlZCcsXG4gICAgICB0aXRsZTogJ1Byb3BlbGxlcnMgVGFuZ2xlZCEnLFxuICAgICAgZGV0YWlsOiBoaW50LFxuICAgICAgcHJpbWFyeUxhYmVsOiAnUmV0cnkgU2VjdG9yJyxcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgcmVzb2x2ZUFycml2YWwoKTogdm9pZCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCBhY3R1YWwgPSB0aGlzLmxhc3RFdmFsLnZhbHVlID8/IDA7XG4gICAgY29uc3QgaGl0ID0gTWF0aC5hYnMoYWN0dWFsIC0gbHZsLnRhcmdldENvb3JkKSA8IDAuMDg7XG5cbiAgICBpZiAoaGl0KSB7XG4gICAgICBjb25zdCBib251cyA9IHRoaXMuYXR0ZW1wdHNPbkxldmVsID09PSAxID8gMTUwIDogMTAwO1xuICAgICAgdGhpcy5zY29yZSArPSBib251cztcbiAgICAgIHRoaXMuYnVveS5zZXRUaW50KDB4MzRmNWE4KS5zZXRUaW50TW9kZShQaGFzZXIuVGludE1vZGVzLk1VTFRJUExZKTtcbiAgICAgIHRoaXMuc3Bhd25Qb2xhcml0eVJpbmcodGhpcy5idW95LngsIHRoaXMuYnVveS55LCAweDM0ZjVhOCwgMTEwKTtcbiAgICAgIHRoaXMuc3Bhd25Qb2xhcml0eVJpbmcodGhpcy5idW95LngsIHRoaXMuYnVveS55LCAweDM4ZThmZiwgNzgpO1xuXG4gICAgICBjb25zdCBpc0ZpbmFsID0gdGhpcy5sZXZlbEluZGV4ICsgMSA+PSBMRVZFTFMubGVuZ3RoO1xuICAgICAgaWYgKGlzRmluYWwpIHtcbiAgICAgICAgdGhpcy5waGFzZSA9ICd2aWN0b3J5JztcbiAgICAgICAgdGhpcy5hdWRpbz8ucGxheSgndmljdG9yeScsIHsgdm9sdW1lOiAwLjc4IH0pO1xuICAgICAgICB0aGlzLmVtaXRTdGF0ZSgpO1xuICAgICAgICB0aGlzLmJ1cy5lbWl0KCdvdXRjb21lJywge1xuICAgICAgICAgIGtpbmQ6ICd2aWN0b3J5JyxcbiAgICAgICAgICB0aXRsZTogJ0FsbCBTZWN0b3JzIE5hdmlnYXRlZCEnLFxuICAgICAgICAgIGRldGFpbDogYEV4YWN0IGhpdCBhdCAke2Zvcm1hdENvb3JkKGFjdHVhbCl9ICgrJHtib251c30gcHRzKS4gRmluYWwgU2NvcmU6ICR7dGhpcy5zY29yZX0uIFlvdSBtYXN0ZXJlZCBzaWduZWQgcmF0aW9uYWwgbXVsdGlwbGljYXRpb24gJiBkaXZpc2lvbiFgLFxuICAgICAgICAgIHByaW1hcnlMYWJlbDogJ1BsYXkgQWdhaW4nLFxuICAgICAgICB9KTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHRoaXMucGhhc2UgPSAnY2FwdHVyZWQnO1xuICAgICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdidW95JywgeyB2b2x1bWU6IDAuNzUgfSk7XG4gICAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG4gICAgICAgIHRoaXMuYnVzLmVtaXQoJ291dGNvbWUnLCB7XG4gICAgICAgICAga2luZDogJ2NhcHR1cmVkJyxcbiAgICAgICAgICB0aXRsZTogJ1RhcmdldCBCdW95IENhcHR1cmVkIScsXG4gICAgICAgICAgZGV0YWlsOiBgRXhhY3QgaGl0IGF0ICR7Zm9ybWF0Q29vcmQoYWN0dWFsKX0hICgke3RoaXMubGFzdEV2YWwuc3VtbWFyeVRleHR9KSArJHtib251c30gcHRzYCxcbiAgICAgICAgICBwcmltYXJ5TGFiZWw6ICdOZXh0IFNlY3RvcicsXG4gICAgICAgIH0pO1xuICAgICAgfVxuICAgIH0gZWxzZSB7XG4gICAgICB0aGlzLnBoYXNlID0gJ21pc3NlZCc7XG4gICAgICB0aGlzLmF1ZGlvPy5wbGF5KCdtaXNzJywgeyB2b2x1bWU6IDAuNyB9KTtcbiAgICAgIHRoaXMuZW1pdFN0YXRlKCk7XG5cbiAgICAgIGNvbnN0IHNhbWVTaWduID0gKGFjdHVhbCA+PSAwICYmIGx2bC50YXJnZXRDb29yZCA+PSAwKSB8fCAoYWN0dWFsIDwgMCAmJiBsdmwudGFyZ2V0Q29vcmQgPCAwKTtcbiAgICAgIGNvbnN0IGhpbnQgPSAhc2FtZVNpZ25cbiAgICAgICAgPyBgRHJvbmUgcmVhY2hlZCAke2Zvcm1hdENvb3JkKGFjdHVhbCl9LCBidXQgdGhlIGJ1b3kgaXMgYXQgJHtmb3JtYXRDb29yZChsdmwudGFyZ2V0Q29vcmQpfS4gQ2hlY2sgeW91ciBjb3VudCBvZiBuZWdhdGl2ZSBmYWN0b3JzIChldmVuID0gKywgb2RkID0gLSkhYFxuICAgICAgICA6IGBEcm9uZSByZWFjaGVkICR7Zm9ybWF0Q29vcmQoYWN0dWFsKX0gKHJpZ2h0IGRpcmVjdGlvbiEpLCBidXQgdGFyZ2V0IGJ1b3kgaXMgYXQgJHtmb3JtYXRDb29yZChsdmwudGFyZ2V0Q29vcmQpfS4gQWRqdXN0IHlvdXIgbWFnbml0dWRlLmA7XG5cbiAgICAgIHRoaXMuYnVzLmVtaXQoJ291dGNvbWUnLCB7XG4gICAgICAgIGtpbmQ6ICdtaXNzZWQnLFxuICAgICAgICB0aXRsZTogYE9mZiBUYXJnZXQgKCR7Zm9ybWF0Q29vcmQoYWN0dWFsKX0pYCxcbiAgICAgICAgZGV0YWlsOiBoaW50LFxuICAgICAgICBwcmltYXJ5TGFiZWw6ICdBZGp1c3QgJiBSZXRyeScsXG4gICAgICB9KTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIGRyYXdHcmFwaGljcygpOiB2b2lkIHtcbiAgICBjb25zdCBsdmwgPSB0aGlzLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgIHRoaXMuZ3JpZEdmeC5jbGVhcigpO1xuICAgIHRoaXMuZnhHZnguY2xlYXIoKTtcblxuICAgIC8vIDEuIFN1YnRsZSBvY2Vhbm9ncmFwaGljIGRlcHRoIGdyaWRcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDEsIDB4MzhlOGZmLCAwLjA4KTtcbiAgICBjb25zdCBncmlkU3RlcCA9IDY0O1xuICAgIGZvciAobGV0IHggPSB0aGlzLnRyYWNrTGVmdDsgeCA8PSB0aGlzLnRyYWNrUmlnaHQ7IHggKz0gZ3JpZFN0ZXApIHtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2Vlbih4LCA2MCwgeCwgdGhpcy52aWV3SCAtIDEyMCk7XG4gICAgfVxuICAgIGZvciAobGV0IHkgPSA5MDsgeSA8IHRoaXMudmlld0ggLSAxMzA7IHkgKz0gZ3JpZFN0ZXApIHtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2Vlbih0aGlzLnRyYWNrTGVmdCwgeSwgdGhpcy50cmFja1JpZ2h0LCB5KTtcbiAgICB9XG5cbiAgICAvLyAyLiBBbWJpZW50IG9jZWFuIGN1cnJlbnQgZmxvdyBsaW5lc1xuICAgIGZvciAoY29uc3QgcyBvZiB0aGlzLnN0cmVha3MpIHtcbiAgICAgIHRoaXMuZ3JpZEdmeC5saW5lU3R5bGUoMS41LCAweDdlZjJmZiwgcy5hbHBoYSk7XG4gICAgICB0aGlzLmdyaWRHZngubGluZUJldHdlZW4ocy54LCBzLnksIHMueCArIHMubGVuLCBzLnkpO1xuICAgIH1cblxuICAgIC8vIDMuIEhvcml6b250YWwgc2lnbmVkIG51bWJlci1saW5lIHRyYWNrXG4gICAgY29uc3Qgb3JpZ2luWCA9IHRoaXMuY29vcmRUb1goMCk7XG4gICAgLy8gTmVnYXRpdmUgaGFsZiAoYW1iZXIgZ2xvdylcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDMsIDB4ZmY5ZjJlLCAwLjQ1KTtcbiAgICB0aGlzLmdyaWRHZngubGluZUJldHdlZW4odGhpcy50cmFja0xlZnQsIHRoaXMudHJhY2tZICsgMzQsIG9yaWdpblgsIHRoaXMudHJhY2tZICsgMzQpO1xuICAgIC8vIFBvc2l0aXZlIGhhbGYgKGN5YW4gZ2xvdylcbiAgICB0aGlzLmdyaWRHZngubGluZVN0eWxlKDMsIDB4MzhlOGZmLCAwLjUpO1xuICAgIHRoaXMuZ3JpZEdmeC5saW5lQmV0d2VlbihvcmlnaW5YLCB0aGlzLnRyYWNrWSArIDM0LCB0aGlzLnRyYWNrUmlnaHQsIHRoaXMudHJhY2tZICsgMzQpO1xuXG4gICAgLy8gT3JpZ2luIDAgdmVydGljYWwgYmVhY29uXG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgyLCAweGZmZDQzYiwgMC42NSk7XG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVCZXR3ZWVuKG9yaWdpblgsIHRoaXMudHJhY2tZIC0gNjYsIG9yaWdpblgsIHRoaXMudHJhY2tZICsgNDIpO1xuICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUoMHhmZmQ0M2IsIDAuOSk7XG4gICAgdGhpcy5ncmlkR2Z4LmZpbGxDaXJjbGUob3JpZ2luWCwgdGhpcy50cmFja1kgKyAzNCwgNSk7XG5cbiAgICAvLyBDb29yZGluYXRlIHRpY2tzXG4gICAgY29uc3Qgc3BhbiA9IGx2bC5tYXhDb29yZCAtIGx2bC5taW5Db29yZDtcbiAgICBjb25zdCBtYWpvclN0ZXAgPSBzcGFuIDw9IDI0ID8gMiA6IDQ7XG4gICAgZm9yIChsZXQgYyA9IE1hdGguY2VpbChsdmwubWluQ29vcmQpOyBjIDw9IE1hdGguZmxvb3IobHZsLm1heENvb3JkKTsgYyArPSAxKSB7XG4gICAgICBjb25zdCB4ID0gdGhpcy5jb29yZFRvWChjKTtcbiAgICAgIGNvbnN0IGlzTWFqb3IgPSBjICUgbWFqb3JTdGVwID09PSAwO1xuICAgICAgY29uc3QgdGlja0NvbG9yID0gYyA9PT0gMCA/IDB4ZmZkNDNiIDogYyA+IDAgPyAweDM4ZThmZiA6IDB4ZmY5ZjJlO1xuICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZShpc01ham9yID8gMiA6IDEsIHRpY2tDb2xvciwgaXNNYWpvciA/IDAuOCA6IDAuMzUpO1xuICAgICAgdGhpcy5ncmlkR2Z4LmxpbmVCZXR3ZWVuKHgsIHRoaXMudHJhY2tZICsgMzQgLSAoaXNNYWpvciA/IDkgOiA0KSwgeCwgdGhpcy50cmFja1kgKyAzNCArIChpc01ham9yID8gOSA6IDQpKTtcbiAgICB9XG5cbiAgICAvLyBUYXJnZXQgYnVveSB2ZXJ0aWNhbCB0ZXRoZXIgJiBjb29yZGluYXRlIG1hcmtlclxuICAgIGNvbnN0IHRhcmdldFggPSB0aGlzLmNvb3JkVG9YKGx2bC50YXJnZXRDb29yZCk7XG4gICAgY29uc3QgdGFyZ2V0Q29sb3IgPSBsdmwudGFyZ2V0Q29vcmQgPj0gMCA/IDB4MzhlOGZmIDogMHhmZjlmMmU7XG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVTdHlsZSgyLCB0YXJnZXRDb2xvciwgMC41NSk7XG4gICAgdGhpcy5ncmlkR2Z4LmxpbmVCZXR3ZWVuKHRhcmdldFgsIHRoaXMuYnVveS55ICsgMzAsIHRhcmdldFgsIHRoaXMudHJhY2tZICsgMzQpO1xuICAgIHRoaXMuZ3JpZEdmeC5maWxsU3R5bGUodGFyZ2V0Q29sb3IsIDAuOTUpO1xuICAgIHRoaXMuZ3JpZEdmeC5maWxsQ2lyY2xlKHRhcmdldFgsIHRoaXMudHJhY2tZICsgMzQsIDUpO1xuXG4gICAgLy8gNC4gRHJpZnRpbmcga2VscCBsYW5lIHdhcm5pbmcgaW5kaWNhdG9yXG4gICAgZm9yIChjb25zdCBrIG9mIHRoaXMua2VscEl0ZW1zKSB7XG4gICAgICBpZiAoay5kcmlmdGluZykge1xuICAgICAgICBjb25zdCBkaXN0VG9MYW5lID0gTWF0aC5hYnMoay5zcHJpdGUueSAtIHRoaXMudHJhY2tZKTtcbiAgICAgICAgY29uc3QgaW5EYW5nZXIgPSBkaXN0VG9MYW5lIDwgNDY7XG4gICAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIsIGluRGFuZ2VyID8gMHhmZjU5NjQgOiAweDM0ZjVhOCwgaW5EYW5nZXIgPyAwLjY1IDogMC4yMik7XG4gICAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKGsuc3ByaXRlLngsIGsuc3ByaXRlLnksIGluRGFuZ2VyID8gMzQgOiAyNik7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gNS4gR2xvd2luZyBEaXJlY3Rpb25hbCBWZWN0b3IgQXJyb3cgZnJvbSB0aGUgZHJvbmUncyBub3NlXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICdwcm9ncmFtbWluZycgfHwgdGhpcy5waGFzZSA9PT0gJ2lnbml0aW5nJyB8fCB0aGlzLnBoYXNlID09PSAnbW92aW5nJykge1xuICAgICAgY29uc3QgdmVjQ29sb3IgPSB0aGlzLmRyb25lSGVhZGluZyA+IDAgPyAweDM4ZThmZiA6IDB4ZmY5ZjJlO1xuICAgICAgY29uc3QgcHVsc2UgPSAwLjggKyAwLjIgKiBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiA3KTtcbiAgICAgIGNvbnN0IG5vc2VPZmZzZXQgPSB0aGlzLmRyb25lQmFzZVNjYWxlICogMTcwO1xuICAgICAgY29uc3QgYXJyb3dMZW4gPSB0aGlzLnBoYXNlID09PSAnbW92aW5nJyA/IDg4IDogNjggKyAxMCAqIE1hdGguc2luKHRoaXMuc2ltVGltZSAqIDUpO1xuICAgICAgY29uc3Qgc3RhcnRYID0gdGhpcy5kcm9uZS54ICsgdGhpcy5kcm9uZUhlYWRpbmcgKiBub3NlT2Zmc2V0O1xuICAgICAgY29uc3QgZW5kWCA9IHN0YXJ0WCArIHRoaXMuZHJvbmVIZWFkaW5nICogYXJyb3dMZW47XG4gICAgICBjb25zdCB5ID0gdGhpcy5kcm9uZS55O1xuXG4gICAgICAvLyBPdXRlciBnbG93IHNoYWZ0XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSg4LCB2ZWNDb2xvciwgMC4yMiAqIHB1bHNlKTtcbiAgICAgIHRoaXMuZnhHZngubGluZUJldHdlZW4oc3RhcnRYLCB5LCBlbmRYLCB5KTtcbiAgICAgIC8vIENvcmUgZ2xvd2luZyB2ZWN0b3Igc2hhZnRcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDMsIHZlY0NvbG9yLCAwLjk1ICogcHVsc2UpO1xuICAgICAgdGhpcy5meEdmeC5saW5lQmV0d2VlbihzdGFydFgsIHksIGVuZFgsIHkpO1xuXG4gICAgICAvLyBBcnJvd2hlYWQgY2hldnJvblxuICAgICAgY29uc3QgaGVhZFNpemUgPSAxMTtcbiAgICAgIHRoaXMuZnhHZnguZmlsbFN0eWxlKHZlY0NvbG9yLCAwLjk1ICogcHVsc2UpO1xuICAgICAgdGhpcy5meEdmeC5maWxsVHJpYW5nbGUoXG4gICAgICAgIGVuZFggKyB0aGlzLmRyb25lSGVhZGluZyAqIDYsXG4gICAgICAgIHksXG4gICAgICAgIGVuZFggLSB0aGlzLmRyb25lSGVhZGluZyAqIGhlYWRTaXplLFxuICAgICAgICB5IC0gaGVhZFNpemUgKiAwLjcyLFxuICAgICAgICBlbmRYIC0gdGhpcy5kcm9uZUhlYWRpbmcgKiBoZWFkU2l6ZSxcbiAgICAgICAgeSArIGhlYWRTaXplICogMC43MixcbiAgICAgICk7XG4gICAgfVxuXG4gICAgLy8gNi4gQW5pbWF0ZWQgcHJvcGVsbGVyIHNwaW4gaGlnaGxpZ2h0IGJlaGluZCBkcm9uZVxuICAgIGNvbnN0IHByb3BYID0gdGhpcy5kcm9uZS54IC0gdGhpcy5kcm9uZUhlYWRpbmcgKiAodGhpcy5kcm9uZUJhc2VTY2FsZSAqIDEzOCk7XG4gICAgY29uc3QgcHJvcFNwaW4gPSBNYXRoLnNpbih0aGlzLnNpbVRpbWUgKiAodGhpcy5waGFzZSA9PT0gJ21vdmluZycgPyAzOCA6IDE2KSk7XG4gICAgdGhpcy5meEdmeC5saW5lU3R5bGUoMi41LCAweDhlZjVmZiwgMC43KTtcbiAgICB0aGlzLmZ4R2Z4LmxpbmVCZXR3ZWVuKHByb3BYLCB0aGlzLmRyb25lLnkgLSAxMiAqIE1hdGguYWJzKHByb3BTcGluKSwgcHJvcFgsIHRoaXMuZHJvbmUueSArIDEyICogTWF0aC5hYnMocHJvcFNwaW4pKTtcblxuICAgIC8vIDcuIEJ1YmJsZXNcbiAgICBmb3IgKGNvbnN0IGIgb2YgdGhpcy5idWJibGVzKSB7XG4gICAgICB0aGlzLmZ4R2Z4LmxpbmVTdHlsZSgxLjIsIDB4YjhmN2ZmLCBiLmFscGhhKTtcbiAgICAgIHRoaXMuZnhHZnguc3Ryb2tlQ2lyY2xlKGIueCwgYi55LCBiLnIpO1xuICAgIH1cblxuICAgIC8vIDguIEV4cGFuZGluZyBwb2xhcml0eSAvIHNvbmFyIHJpbmdzXG4gICAgZm9yIChjb25zdCByIG9mIHRoaXMucmluZ3MpIHtcbiAgICAgIHRoaXMuZnhHZngubGluZVN0eWxlKDIuNSwgci5jb2xvciwgci5hbHBoYSk7XG4gICAgICB0aGlzLmZ4R2Z4LnN0cm9rZUNpcmNsZShyLngsIHIueSwgci5yKTtcbiAgICB9XG4gIH1cblxuICBwcml2YXRlIHBvbGxHYW1lcGFkKCk6IHZvaWQge1xuICAgIGNvbnN0IHBhZHMgPSBuYXZpZ2F0b3IuZ2V0R2FtZXBhZHM/LigpO1xuICAgIGlmICghcGFkcykgcmV0dXJuO1xuICAgIGNvbnN0IHBhZCA9IHBhZHMuZmluZCgocCkgPT4gcCAmJiBwLmNvbm5lY3RlZCk7XG4gICAgaWYgKCFwYWQpIHJldHVybjtcblxuICAgIGNvbnN0IHByZXNzZWQgPSAoaWR4OiBudW1iZXIpOiBib29sZWFuID0+IHtcbiAgICAgIGNvbnN0IGN1ciA9IEJvb2xlYW4ocGFkLmJ1dHRvbnNbaWR4XT8ucHJlc3NlZCk7XG4gICAgICBjb25zdCBwcmV2ID0gQm9vbGVhbih0aGlzLnByZXZQYWRCdXR0b25zW2lkeF0pO1xuICAgICAgcmV0dXJuIGN1ciAmJiAhcHJldjtcbiAgICB9O1xuXG4gICAgaWYgKHRoaXMucGhhc2UgPT09ICd0aXRsZScgJiYgcHJlc3NlZCgwKSkge1xuICAgICAgdGhpcy5hdWRpbz8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuc3RhcnRHYW1lKCk7XG4gICAgfSBlbHNlIGlmICh0aGlzLnBoYXNlID09PSAncHJvZ3JhbW1pbmcnKSB7XG4gICAgICBpZiAocHJlc3NlZCgwKSkgdGhpcy5sYXVuY2goKTtcbiAgICAgIGlmIChwcmVzc2VkKDEpKSB0aGlzLnJlc2V0RXhwcmVzc2lvbigpO1xuICAgICAgaWYgKHByZXNzZWQoMTQpKSB0aGlzLnNldEFjdGl2ZVNsb3QoTWF0aC5tYXgoMCwgdGhpcy5hY3RpdmVTbG90SW5kZXggLSAxKSk7XG4gICAgICBpZiAocHJlc3NlZCgxNSkpIHRoaXMuc2V0QWN0aXZlU2xvdChNYXRoLm1pbih0aGlzLmdldEN1cnJlbnRMZXZlbCgpLnNsb3RDb3VudCAtIDEsIHRoaXMuYWN0aXZlU2xvdEluZGV4ICsgMSkpO1xuICAgIH0gZWxzZSBpZiAodGhpcy5waGFzZSA9PT0gJ2NhcHR1cmVkJyAmJiBwcmVzc2VkKDApKSB7XG4gICAgICB0aGlzLm5leHRMZXZlbCgpO1xuICAgIH0gZWxzZSBpZiAoKHRoaXMucGhhc2UgPT09ICd0YW5nbGVkJyB8fCB0aGlzLnBoYXNlID09PSAnbWlzc2VkJykgJiYgcHJlc3NlZCgwKSkge1xuICAgICAgdGhpcy5yZXRyeUFmdGVyUnVuKCk7XG4gICAgfVxuXG4gICAgdGhpcy5wcmV2UGFkQnV0dG9ucyA9IHBhZC5idXR0b25zLm1hcCgoYikgPT4gQm9vbGVhbihiPy5wcmVzc2VkKSk7XG4gIH1cblxuICB1cGRhdGUoX3RpbWU6IG51bWJlciwgZGVsdGE6IG51bWJlcik6IHZvaWQge1xuICAgIGNvbnN0IGR0ID0gTWF0aC5taW4oZGVsdGEgLyAxMDAwLCAwLjA1KTtcbiAgICB0aGlzLnBvbGxHYW1lcGFkKCk7XG4gICAgdGhpcy5zdGVwU2ltdWxhdGlvbihkdCk7XG4gIH1cblxuICBwdWJsaWMgZ2V0U3RhdGVTbmFwc2hvdCgpOiBHYW1lU3RhdGVTbmFwc2hvdCB7XG4gICAgY29uc3QgbHZsID0gdGhpcy5nZXRDdXJyZW50TGV2ZWwoKTtcbiAgICBjb25zdCBzY3JlZW46ICd0aXRsZScgfCAncGxheWluZycgfCAnZ2FtZW92ZXInID1cbiAgICAgIHRoaXMucGhhc2UgPT09ICd0aXRsZScgPyAndGl0bGUnIDogdGhpcy5waGFzZSA9PT0gJ3ZpY3RvcnknID8gJ2dhbWVvdmVyJyA6ICdwbGF5aW5nJztcblxuICAgIHJldHVybiB7XG4gICAgICBzY3JlZW4sXG4gICAgICBwaGFzZTogdGhpcy5waGFzZSxcbiAgICAgIGxldmVsSW5kZXg6IHRoaXMubGV2ZWxJbmRleCxcbiAgICAgIGxldmVsQ291bnQ6IExFVkVMUy5sZW5ndGgsXG4gICAgICBzY29yZTogdGhpcy5zY29yZSxcbiAgICAgIGxpdmVzOiB0aGlzLmxpdmVzLFxuICAgICAgYXR0ZW1wdHNPbkxldmVsOiB0aGlzLmF0dGVtcHRzT25MZXZlbCxcbiAgICAgIHRhcmdldENvb3JkOiBsdmwudGFyZ2V0Q29vcmQsXG4gICAgICBkcm9uZUNvb3JkOiBNYXRoLnJvdW5kKHRoaXMuZHJvbmVDb29yZCAqIDEwMCkgLyAxMDAsXG4gICAgICBkcm9uZUhlYWRpbmc6IHRoaXMuZHJvbmVIZWFkaW5nLFxuICAgICAgc2VsZWN0ZWRTbG90czogdGhpcy5zbG90VmFsdWVzLm1hcCgocykgPT4gcz8ubGFiZWwgPz8gbnVsbCksXG4gICAgICBwbGF5ZXI6IHtcbiAgICAgICAgeDogTWF0aC5yb3VuZCh0aGlzLmRyb25lPy54ID8/IDApLFxuICAgICAgICB5OiBNYXRoLnJvdW5kKHRoaXMuZHJvbmU/LnkgPz8gMCksXG4gICAgICAgIGNvb3JkOiBNYXRoLnJvdW5kKHRoaXMuZHJvbmVDb29yZCAqIDEwMCkgLyAxMDAsXG4gICAgICAgIGhlYWRpbmc6IHRoaXMuZHJvbmVIZWFkaW5nLFxuICAgICAgfSxcbiAgICB9O1xuICB9XG5cbiAgcHVibGljIGdldEFjdGl2ZVNsb3RJbmRleCgpOiBudW1iZXIge1xuICAgIHJldHVybiB0aGlzLmFjdGl2ZVNsb3RJbmRleDtcbiAgfVxuXG4gIHB1YmxpYyBnZXRMYXN0RXZhbHVhdGlvbigpOiBFdmFsdWF0aW9uUmVzdWx0IHtcbiAgICByZXR1cm4gdGhpcy5sYXN0RXZhbDtcbiAgfVxuXG4gIHByaXZhdGUgZW1pdFN0YXRlKCk6IHZvaWQge1xuICAgIHRoaXMuYnVzLmVtaXQoJ3N0YXRlQ2hhbmdlZCcsIHRoaXMuZ2V0U3RhdGVTbmFwc2hvdCgpLCB0aGlzLmxhc3RFdmFsLCB0aGlzLmdldEN1cnJlbnRMZXZlbCgpKTtcbiAgfVxufVxuIiwgImltcG9ydCBFdmVudEVtaXR0ZXIgZnJvbSAnLi9pbmRleC5qcydcblxuZXhwb3J0IHsgRXZlbnRFbWl0dGVyIH1cbmV4cG9ydCBkZWZhdWx0IEV2ZW50RW1pdHRlclxuIiwgImltcG9ydCB0eXBlIHsgRXhwcmVzc2lvblBhcnQsIFJhdGlvbmFsRmFjdG9yLCBFdmFsdWF0aW9uUmVzdWx0LCBTaWduU3RlcCB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGZ1bmN0aW9uIG1ha2VGYWN0b3IobGFiZWw6IHN0cmluZywgdmFsdWU6IG51bWJlcik6IFJhdGlvbmFsRmFjdG9yIHtcbiAgcmV0dXJuIHtcbiAgICBsYWJlbCxcbiAgICB2YWx1ZSxcbiAgICBpc05lZ2F0aXZlOiB2YWx1ZSA8IDAsXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBmb3JtYXRDb29yZCh2YWw6IG51bWJlcik6IHN0cmluZyB7XG4gIGNvbnN0IHJvdW5kZWQgPSBNYXRoLmFicyh2YWwpIDwgMWUtOSA/IDAgOiBNYXRoLnJvdW5kKHZhbCAqIDEwMCkgLyAxMDA7XG4gIGlmIChyb3VuZGVkID09PSAwKSByZXR1cm4gJzAnO1xuICBjb25zdCBzaWduID0gcm91bmRlZCA+IDAgPyAnKycgOiAnJztcbiAgcmV0dXJuIGAke3NpZ259JHtyb3VuZGVkfWA7XG59XG5cbi8qKlxuICogRXZhbHVhdGVzIHRoZSBsZXZlbCdzIGV4cHJlc3Npb24gd2l0aCB0aGUgcGxheWVyJ3MgY3VycmVudGx5IHNlbGVjdGVkIHNsb3QgZmFjdG9ycy5cbiAqIEhhbmRsZXMgbGVmdC10by1yaWdodCBtdWx0aXBsaWNhdGlvbiAmIGRpdmlzaW9uIChhbmQgcGFyZW50aGVzaXplZCBmaXJzdCBwYWlycylcbiAqIGFuZCBidWlsZHMgdGhlIHN0ZXAtYnktc3RlcCBzaWduLWZsaXAgY2FzY2FkZSBmb3IgdmlzdWFsICYgZWR1Y2F0aW9uYWwgZmVlZGJhY2suXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBldmFsdWF0ZUV4cHJlc3Npb24oXG4gIHBhcnRzOiBFeHByZXNzaW9uUGFydFtdLFxuICBzbG90VmFsdWVzOiAoUmF0aW9uYWxGYWN0b3IgfCBudWxsKVtdLFxuKTogRXZhbHVhdGlvblJlc3VsdCB7XG4gIGNvbnN0IHN0ZXBzOiBTaWduU3RlcFtdID0gW107XG4gIGxldCBoZWFkaW5nOiAxIHwgLTEgPSAxO1xuICBsZXQgbmVnYXRpdmVDb3VudCA9IDA7XG4gIGxldCBjb21wbGV0ZSA9IHRydWU7XG5cbiAgLy8gRmlyc3QgcGFzczogY29sbGVjdCBzaWduLWZsaXAgY2FzY2FkZSBmb3IgYWxsIGZpbGxlZCBmYWN0b3JzXG4gIGZvciAoY29uc3QgcGFydCBvZiBwYXJ0cykge1xuICAgIGxldCBmOiBSYXRpb25hbEZhY3RvciB8IG51bGwgPSBudWxsO1xuICAgIGlmIChwYXJ0LmtpbmQgPT09ICdmaXhlZCcgJiYgcGFydC5mYWN0b3IpIHtcbiAgICAgIGYgPSBwYXJ0LmZhY3RvcjtcbiAgICB9IGVsc2UgaWYgKHBhcnQua2luZCA9PT0gJ3Nsb3QnICYmIHBhcnQuc2xvdEluZGV4ICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGYgPSBzbG90VmFsdWVzW3BhcnQuc2xvdEluZGV4XSA/PyBudWxsO1xuICAgICAgaWYgKCFmKSBjb21wbGV0ZSA9IGZhbHNlO1xuICAgIH1cblxuICAgIGlmIChmKSB7XG4gICAgICBjb25zdCBmbGlwcGVkID0gZi5pc05lZ2F0aXZlO1xuICAgICAgaWYgKGZsaXBwZWQpIHtcbiAgICAgICAgbmVnYXRpdmVDb3VudCArPSAxO1xuICAgICAgICBoZWFkaW5nID0gaGVhZGluZyA9PT0gMSA/IC0xIDogMTtcbiAgICAgIH1cbiAgICAgIHN0ZXBzLnB1c2goe1xuICAgICAgICBsYWJlbDogZi5sYWJlbCxcbiAgICAgICAgdmFsdWU6IGYudmFsdWUsXG4gICAgICAgIGlzTmVnYXRpdmU6IGYuaXNOZWdhdGl2ZSxcbiAgICAgICAgZmxpcHBlZCxcbiAgICAgICAgaGVhZGluZ0FmdGVyOiBoZWFkaW5nLFxuICAgICAgfSk7XG4gICAgfVxuICB9XG5cbiAgbGV0IHZhbHVlOiBudW1iZXIgfCBudWxsID0gbnVsbDtcbiAgbGV0IHZhbGlkID0gdHJ1ZTtcblxuICBpZiAoY29tcGxldGUpIHtcbiAgICAvLyBFdmFsdWF0ZSBsZWZ0LXRvLXJpZ2h0IChhbGwgb3VyIGxldmVscyB1c2Ugc3RhbmRhcmQgbGVmdC1hc3NvY2lhdGl2ZSBtdWwvZGl2IG9yIGV4cGxpY2l0IHBhcmVucyBvbiBmaXJzdCBwYWlyKVxuICAgIGxldCBhY2M6IG51bWJlciB8IG51bGwgPSBudWxsO1xuICAgIGxldCBwZW5kaW5nT3A6ICdtdWwnIHwgJ2RpdicgPSAnbXVsJztcblxuICAgIGZvciAoY29uc3QgcGFydCBvZiBwYXJ0cykge1xuICAgICAgaWYgKHBhcnQua2luZCA9PT0gJ29wJyAmJiBwYXJ0Lm9wKSB7XG4gICAgICAgIHBlbmRpbmdPcCA9IHBhcnQub3A7XG4gICAgICAgIGNvbnRpbnVlO1xuICAgICAgfVxuICAgICAgbGV0IGY6IFJhdGlvbmFsRmFjdG9yIHwgbnVsbCA9IG51bGw7XG4gICAgICBpZiAocGFydC5raW5kID09PSAnZml4ZWQnICYmIHBhcnQuZmFjdG9yKSB7XG4gICAgICAgIGYgPSBwYXJ0LmZhY3RvcjtcbiAgICAgIH0gZWxzZSBpZiAocGFydC5raW5kID09PSAnc2xvdCcgJiYgcGFydC5zbG90SW5kZXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBmID0gc2xvdFZhbHVlc1twYXJ0LnNsb3RJbmRleF0gPz8gbnVsbDtcbiAgICAgIH1cbiAgICAgIGlmICghZikgY29udGludWU7XG5cbiAgICAgIGlmIChhY2MgPT09IG51bGwpIHtcbiAgICAgICAgYWNjID0gZi52YWx1ZTtcbiAgICAgIH0gZWxzZSBpZiAocGVuZGluZ09wID09PSAnbXVsJykge1xuICAgICAgICBhY2MgPSBhY2MgKiBmLnZhbHVlO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaWYgKE1hdGguYWJzKGYudmFsdWUpIDwgMWUtOSkge1xuICAgICAgICAgIHZhbGlkID0gZmFsc2U7XG4gICAgICAgICAgYWNjID0gbnVsbDtcbiAgICAgICAgICBicmVhaztcbiAgICAgICAgfVxuICAgICAgICBhY2MgPSBhY2MgLyBmLnZhbHVlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGlmIChhY2MgIT09IG51bGwgJiYgdmFsaWQpIHtcbiAgICAgIC8vIFNuYXAgdGlueSBmbG9hdGluZy1wb2ludCBub2lzZVxuICAgICAgdmFsdWUgPSBNYXRoLnJvdW5kKGFjYyAqIDEwMDAwKSAvIDEwMDAwO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHBhcml0eVRleHQgPVxuICAgIG5lZ2F0aXZlQ291bnQgPT09IDBcbiAgICAgID8gJzAgbmVnYXRpdmVzIFx1MjE5MiArRm9yd2FyZCdcbiAgICAgIDogbmVnYXRpdmVDb3VudCAlIDIgPT09IDFcbiAgICAgICAgPyBgJHtuZWdhdGl2ZUNvdW50fSBuZWdhdGl2ZSR7bmVnYXRpdmVDb3VudCA+IDEgPyAncycgOiAnJ30gKG9kZCkgXHUyMTkyIDE4MFx1MDBCMCBSZXZlcnNlICgtKWBcbiAgICAgICAgOiBgJHtuZWdhdGl2ZUNvdW50fSBuZWdhdGl2ZXMgKGV2ZW4pIFx1MjE5MiArRm9yd2FyZGA7XG5cbiAgY29uc3Qgc3VtbWFyeVRleHQgPSBjb21wbGV0ZSA/IHBhcml0eVRleHQgOiBgUHJldmlldzogJHtwYXJpdHlUZXh0fWA7XG5cbiAgcmV0dXJuIHtcbiAgICBjb21wbGV0ZSxcbiAgICB2YWxpZCxcbiAgICB2YWx1ZSxcbiAgICBuZWdhdGl2ZUNvdW50LFxuICAgIGZpbmFsSGVhZGluZzogaGVhZGluZyxcbiAgICBzdGVwcyxcbiAgICBzdW1tYXJ5VGV4dCxcbiAgfTtcbn1cbiIsICJpbXBvcnQgdHlwZSB7IExldmVsQ29uZmlnIH0gZnJvbSAnLi4vdHlwZXMnO1xuaW1wb3J0IHsgbWFrZUZhY3RvciB9IGZyb20gJy4vbWF0aCc7XG5cbmV4cG9ydCBjb25zdCBMRVZFTFM6IExldmVsQ29uZmlnW10gPSBbXG4gIHtcbiAgICBpZDogMSxcbiAgICBuYW1lOiAnUG9sYXJpdHkgQ2hlY2snLFxuICAgIGJyaWVmaW5nOiAnQSBzaW5nbGUgbmVnYXRpdmUgZmFjdG9yIGZsaXBzIHlvdXIgZHJvbmUgMTgwXHUwMEIwIGJhY2t3YXJkLicsXG4gICAgc3RhcnRDb29yZDogMCxcbiAgICB0YXJnZXRDb29yZDogLTEyLFxuICAgIG1pbkNvb3JkOiAtMTYsXG4gICAgbWF4Q29vcmQ6IDE2LFxuICAgIGN1cnJlbnRLbm90czogMC4zLFxuICAgIHBhcnRzOiBbXG4gICAgICB7IGtpbmQ6ICdmaXhlZCcsIGZhY3RvcjogbWFrZUZhY3RvcignKzQnLCA0KSB9LFxuICAgICAgeyBraW5kOiAnb3AnLCBvcDogJ211bCcgfSxcbiAgICAgIHsga2luZDogJ3Nsb3QnLCBzbG90SW5kZXg6IDAgfSxcbiAgICBdLFxuICAgIHNsb3RDb3VudDogMSxcbiAgICBjaG9pY2VzOiBbXG4gICAgICBtYWtlRmFjdG9yKCctMycsIC0zKSxcbiAgICAgIG1ha2VGYWN0b3IoJyszJywgMyksXG4gICAgICBtYWtlRmFjdG9yKCctNCcsIC00KSxcbiAgICAgIG1ha2VGYWN0b3IoJys0JywgNCksXG4gICAgICBtYWtlRmFjdG9yKCctMicsIC0yKSxcbiAgICBdLFxuICAgIGtlbHA6IFtcbiAgICAgIHsgY29vcmQ6IDEyIH0sXG4gICAgICB7IGNvb3JkOiAtMTUuNSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogMixcbiAgICBuYW1lOiAnRG91YmxlIE5lZ2F0aW9uJyxcbiAgICBicmllZmluZzogJ05lZ2F0aXZlIFx1MDBENyBOZWdhdGl2ZSBmbGlwcyAxODBcdTAwQjAgdHdpY2VcdTIwMTR0aHJ1c3RpbmcgZm9yd2FyZCBpbnRvIHBvc2l0aXZlIHRlcnJpdG9yeSEnLFxuICAgIHN0YXJ0Q29vcmQ6IDAsXG4gICAgdGFyZ2V0Q29vcmQ6IDE1LFxuICAgIG1pbkNvb3JkOiAtMTgsXG4gICAgbWF4Q29vcmQ6IDE4LFxuICAgIGN1cnJlbnRLbm90czogLTAuNCxcbiAgICBwYXJ0czogW1xuICAgICAgeyBraW5kOiAnZml4ZWQnLCBmYWN0b3I6IG1ha2VGYWN0b3IoJy01JywgLTUpIH0sXG4gICAgICB7IGtpbmQ6ICdvcCcsIG9wOiAnbXVsJyB9LFxuICAgICAgeyBraW5kOiAnc2xvdCcsIHNsb3RJbmRleDogMCB9LFxuICAgIF0sXG4gICAgc2xvdENvdW50OiAxLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIG1ha2VGYWN0b3IoJyszJywgMyksXG4gICAgICBtYWtlRmFjdG9yKCctMycsIC0zKSxcbiAgICAgIG1ha2VGYWN0b3IoJy01JywgLTUpLFxuICAgICAgbWFrZUZhY3RvcignKzUnLCA1KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0yJywgLTIpLFxuICAgIF0sXG4gICAga2VscDogW1xuICAgICAgeyBjb29yZDogLTE1IH0sXG4gICAgICB7IGNvb3JkOiAtMTAgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDMsXG4gICAgbmFtZTogJ0hhbGYtU3RlcCBDdXJyZW50JyxcbiAgICBicmllZmluZzogJ011bHRpcGx5IGJ5IGEgbmVnYXRpdmUgZnJhY3Rpb24gdG8gY3V0IGRpc3RhbmNlIGFuZCBpbnZlcnQgaGVhZGluZy4nLFxuICAgIHN0YXJ0Q29vcmQ6IDAsXG4gICAgdGFyZ2V0Q29vcmQ6IDYsXG4gICAgbWluQ29vcmQ6IC0xNCxcbiAgICBtYXhDb29yZDogMTQsXG4gICAgY3VycmVudEtub3RzOiAwLjUsXG4gICAgcGFydHM6IFtcbiAgICAgIHsga2luZDogJ2ZpeGVkJywgZmFjdG9yOiBtYWtlRmFjdG9yKCctMTInLCAtMTIpIH0sXG4gICAgICB7IGtpbmQ6ICdvcCcsIG9wOiAnbXVsJyB9LFxuICAgICAgeyBraW5kOiAnc2xvdCcsIHNsb3RJbmRleDogMCB9LFxuICAgIF0sXG4gICAgc2xvdENvdW50OiAxLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIG1ha2VGYWN0b3IoJysxLzInLCAwLjUpLFxuICAgICAgbWFrZUZhY3RvcignLTEvMicsIC0wLjUpLFxuICAgICAgbWFrZUZhY3RvcignLTEvNCcsIC0wLjI1KSxcbiAgICAgIG1ha2VGYWN0b3IoJysxLzQnLCAwLjI1KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0yLzMnLCAtMiAvIDMpLFxuICAgIF0sXG4gICAga2VscDogW1xuICAgICAgeyBjb29yZDogLTYgfSxcbiAgICAgIHsgY29vcmQ6IDExIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA0LFxuICAgIG5hbWU6ICdEZWNpbWFsIERyaWZ0JyxcbiAgICBicmllZmluZzogJ1VzZSBzaWduZWQgZGVjaW1hbHMgdG8gaGl0IGV4YWN0IGZyYWN0aW9uYWwgYnVveSBjb29yZGluYXRlcy4nLFxuICAgIHN0YXJ0Q29vcmQ6IDAsXG4gICAgdGFyZ2V0Q29vcmQ6IC03LjUsXG4gICAgbWluQ29vcmQ6IC0xNCxcbiAgICBtYXhDb29yZDogMTQsXG4gICAgY3VycmVudEtub3RzOiAtMC41LFxuICAgIHBhcnRzOiBbXG4gICAgICB7IGtpbmQ6ICdmaXhlZCcsIGZhY3RvcjogbWFrZUZhY3RvcignKzUnLCA1KSB9LFxuICAgICAgeyBraW5kOiAnb3AnLCBvcDogJ211bCcgfSxcbiAgICAgIHsga2luZDogJ3Nsb3QnLCBzbG90SW5kZXg6IDAgfSxcbiAgICBdLFxuICAgIHNsb3RDb3VudDogMSxcbiAgICBjaG9pY2VzOiBbXG4gICAgICBtYWtlRmFjdG9yKCcrMS41JywgMS41KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0xLjUnLCAtMS41KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0yLjUnLCAtMi41KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0wLjUnLCAtMC41KSxcbiAgICAgIG1ha2VGYWN0b3IoJysyLjUnLCAyLjUpLFxuICAgIF0sXG4gICAga2VscDogW1xuICAgICAgeyBjb29yZDogNy41IH0sXG4gICAgICB7IGNvb3JkOiAtMTIuNSB9LFxuICAgIF0sXG4gIH0sXG4gIHtcbiAgICBpZDogNSxcbiAgICBuYW1lOiAnUmV2ZXJzZSBEaXZpc2lvbicsXG4gICAgYnJpZWZpbmc6ICdEaXZpZGluZyBieSBhIG5lZ2F0aXZlIGZyYWN0aW9uIGJvb3N0cyBtYWduaXR1ZGUgYW5kIGZsaXBzIHBvbGFyaXR5ISBXYXRjaCB0aGUgZHJpZnRpbmcga2VscC4nLFxuICAgIHN0YXJ0Q29vcmQ6IDAsXG4gICAgdGFyZ2V0Q29vcmQ6IDgsXG4gICAgbWluQ29vcmQ6IC0xMixcbiAgICBtYXhDb29yZDogMTIsXG4gICAgY3VycmVudEtub3RzOiAwLjYsXG4gICAgcGFydHM6IFtcbiAgICAgIHsga2luZDogJ2ZpeGVkJywgZmFjdG9yOiBtYWtlRmFjdG9yKCctNCcsIC00KSB9LFxuICAgICAgeyBraW5kOiAnb3AnLCBvcDogJ2RpdicgfSxcbiAgICAgIHsga2luZDogJ3Nsb3QnLCBzbG90SW5kZXg6IDAgfSxcbiAgICBdLFxuICAgIHNsb3RDb3VudDogMSxcbiAgICBjaG9pY2VzOiBbXG4gICAgICBtYWtlRmFjdG9yKCctMicsIC0yKSxcbiAgICAgIG1ha2VGYWN0b3IoJysyJywgMiksXG4gICAgICBtYWtlRmFjdG9yKCctMS8yJywgLTAuNSksXG4gICAgICBtYWtlRmFjdG9yKCcrMS8yJywgMC41KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0xLzQnLCAtMC4yNSksXG4gICAgXSxcbiAgICBrZWxwOiBbXG4gICAgICB7IGNvb3JkOiAtOCB9LFxuICAgICAgeyBjb29yZDogNCwgZHJpZnRpbmc6IHRydWUsIGRyaWZ0U3BlZWQ6IDEuMzUsIGRyaWZ0UGhhc2U6IDAuNCwgZHJpZnRBbXA6IDkyIH0sXG4gICAgXSxcbiAgfSxcbiAge1xuICAgIGlkOiA2LFxuICAgIG5hbWU6ICdEZWNpbWFsIFNwbGl0JyxcbiAgICBicmllZmluZzogJ05lZ2F0aXZlIFx1MDBGNyBQb3NpdGl2ZSBzdGF5cyBuZWdhdGl2ZS4gVGltZSB5b3VyIGxhdW5jaCBwYXN0IHRoZSBzd2F5aW5nIGtlbHAhJyxcbiAgICBzdGFydENvb3JkOiAwLFxuICAgIHRhcmdldENvb3JkOiAtOSxcbiAgICBtaW5Db29yZDogLTE0LFxuICAgIG1heENvb3JkOiAxNCxcbiAgICBjdXJyZW50S25vdHM6IC0wLjYsXG4gICAgcGFydHM6IFtcbiAgICAgIHsga2luZDogJ2ZpeGVkJywgZmFjdG9yOiBtYWtlRmFjdG9yKCctNC41JywgLTQuNSkgfSxcbiAgICAgIHsga2luZDogJ29wJywgb3A6ICdkaXYnIH0sXG4gICAgICB7IGtpbmQ6ICdzbG90Jywgc2xvdEluZGV4OiAwIH0sXG4gICAgXSxcbiAgICBzbG90Q291bnQ6IDEsXG4gICAgY2hvaWNlczogW1xuICAgICAgbWFrZUZhY3RvcignLTAuNScsIC0wLjUpLFxuICAgICAgbWFrZUZhY3RvcignKzAuNScsIDAuNSksXG4gICAgICBtYWtlRmFjdG9yKCcrMS41JywgMS41KSxcbiAgICAgIG1ha2VGYWN0b3IoJy0xLjUnLCAtMS41KSxcbiAgICAgIG1ha2VGYWN0b3IoJyswLjI1JywgMC4yNSksXG4gICAgXSxcbiAgICBrZWxwOiBbXG4gICAgICB7IGNvb3JkOiA5IH0sXG4gICAgICB7IGNvb3JkOiAtNC41LCBkcmlmdGluZzogdHJ1ZSwgZHJpZnRTcGVlZDogMS40NSwgZHJpZnRQaGFzZTogMS4yLCBkcmlmdEFtcDogOTUgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDcsXG4gICAgbmFtZTogJ1RyaXBsZSBQb2xhcml0eScsXG4gICAgYnJpZWZpbmc6ICdQcm9ncmFtIFRXTyBmYWN0b3JzISBDb3VudCB5b3VyIG5lZ2F0aXZlIHNpZ25zXHUyMDE0b2RkIGZsaXBzIGxlZnQsIGV2ZW4gdGhydXN0cyByaWdodC4nLFxuICAgIHN0YXJ0Q29vcmQ6IDAsXG4gICAgdGFyZ2V0Q29vcmQ6IC05LFxuICAgIG1pbkNvb3JkOiAtMTQsXG4gICAgbWF4Q29vcmQ6IDE0LFxuICAgIGN1cnJlbnRLbm90czogMC43LFxuICAgIHBhcnRzOiBbXG4gICAgICB7IGtpbmQ6ICdmaXhlZCcsIGZhY3RvcjogbWFrZUZhY3RvcignLTMnLCAtMykgfSxcbiAgICAgIHsga2luZDogJ29wJywgb3A6ICdtdWwnIH0sXG4gICAgICB7IGtpbmQ6ICdzbG90Jywgc2xvdEluZGV4OiAwIH0sXG4gICAgICB7IGtpbmQ6ICdvcCcsIG9wOiAnbXVsJyB9LFxuICAgICAgeyBraW5kOiAnc2xvdCcsIHNsb3RJbmRleDogMSB9LFxuICAgIF0sXG4gICAgc2xvdENvdW50OiAyLFxuICAgIGNob2ljZXM6IFtcbiAgICAgIG1ha2VGYWN0b3IoJy0xLjUnLCAtMS41KSxcbiAgICAgIG1ha2VGYWN0b3IoJysxLjUnLCAxLjUpLFxuICAgICAgbWFrZUZhY3RvcignLTInLCAtMiksXG4gICAgICBtYWtlRmFjdG9yKCcrMicsIDIpLFxuICAgICAgbWFrZUZhY3RvcignLTMnLCAtMyksXG4gICAgICBtYWtlRmFjdG9yKCcrMycsIDMpLFxuICAgIF0sXG4gICAga2VscDogW1xuICAgICAgeyBjb29yZDogOSB9LFxuICAgICAgeyBjb29yZDogLTQuNSwgZHJpZnRpbmc6IHRydWUsIGRyaWZ0U3BlZWQ6IDEuNSwgZHJpZnRQaGFzZTogMC4wLCBkcmlmdEFtcDogOTUgfSxcbiAgICBdLFxuICB9LFxuICB7XG4gICAgaWQ6IDgsXG4gICAgbmFtZTogJ0FieXNzYWwgTWFzdGVyJyxcbiAgICBicmllZmluZzogJ0NvbWJpbmUgc2lnbmVkIG11bHRpcGxpY2F0aW9uIGFuZCBmcmFjdGlvbiBkaXZpc2lvbiB0byBuYWlsICsxMiBwYXN0IHRoZSB0cmVuY2gga2VscCEnLFxuICAgIHN0YXJ0Q29vcmQ6IDAsXG4gICAgdGFyZ2V0Q29vcmQ6IDEyLFxuICAgIG1pbkNvb3JkOiAtMTYsXG4gICAgbWF4Q29vcmQ6IDE2LFxuICAgIGN1cnJlbnRLbm90czogLTAuOCxcbiAgICBwYXJ0czogW1xuICAgICAgeyBraW5kOiAncGFyZW4nLCBwYXJlbjogJygnIH0sXG4gICAgICB7IGtpbmQ6ICdzbG90Jywgc2xvdEluZGV4OiAwIH0sXG4gICAgICB7IGtpbmQ6ICdvcCcsIG9wOiAnbXVsJyB9LFxuICAgICAgeyBraW5kOiAnZml4ZWQnLCBmYWN0b3I6IG1ha2VGYWN0b3IoJy02JywgLTYpIH0sXG4gICAgICB7IGtpbmQ6ICdwYXJlbicsIHBhcmVuOiAnKScgfSxcbiAgICAgIHsga2luZDogJ29wJywgb3A6ICdkaXYnIH0sXG4gICAgICB7IGtpbmQ6ICdzbG90Jywgc2xvdEluZGV4OiAxIH0sXG4gICAgXSxcbiAgICBzbG90Q291bnQ6IDIsXG4gICAgY2hvaWNlczogW1xuICAgICAgbWFrZUZhY3RvcignLTEuNScsIC0xLjUpLFxuICAgICAgbWFrZUZhY3RvcignKzEuNScsIDEuNSksXG4gICAgICBtYWtlRmFjdG9yKCctMy80JywgLTAuNzUpLFxuICAgICAgbWFrZUZhY3RvcignKzMvNCcsIDAuNzUpLFxuICAgICAgbWFrZUZhY3RvcignLTEvMicsIC0wLjUpLFxuICAgICAgbWFrZUZhY3RvcignKzEvMicsIDAuNSksXG4gICAgXSxcbiAgICBrZWxwOiBbXG4gICAgICB7IGNvb3JkOiAtMTIgfSxcbiAgICAgIHsgY29vcmQ6IDYsIGRyaWZ0aW5nOiB0cnVlLCBkcmlmdFNwZWVkOiAxLjYsIGRyaWZ0UGhhc2U6IDAuOCwgZHJpZnRBbXA6IDk2IH0sXG4gICAgXSxcbiAgfSxcbl07XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IFBsYXRmb3JtIHN0b3JhZ2UsIGF1dG8tc2F2ZSwgYW5kIHRvdWNoLWdhbWVwYWQgaGVscGVycyBmb3JcbiAqIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIFdyYXBzIGB3aW5kb3cucGlsbG93Zm9ydD8uc3RvcmFnZWAgKHdpdGggYSBzYWZlIGBsb2NhbFN0b3JhZ2VgIGZhbGxiYWNrIGZvclxuICogbG9jYWwgcGxheXRlc3RzIGFuZCBzdGFuZGFsb25lIHByZXZpZXdzKSBhbmQgYHdpbmRvdy5waWxsb3dmb3J0Py5nYW1lcGFkYFxuICogc28gZ2FtZXMgZG8gbm90IG5lZWQgdG8gcmUtaW1wbGVtZW50IHBlcnNpc3RlbmNlIHBsdW1iaW5nIG9yIHJlYWQgU0RLIGAuZC50c2BcbiAqIGZpbGVzIG9uIGV2ZXJ5IGJ1aWxkLlxuICovXG5cbi8qKiBBIHRvdWNoLWdhbWVwYWQgYnV0dG9uIHNwZWMgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCB0eXBlIEdhbWVwYWRCdXR0b24gPSB0cnVlIHwgc3RyaW5nIHwge2xhYmVsOiBzdHJpbmc7IGtleTogc3RyaW5nfTtcblxuLyoqIFRvdWNoLWdhbWVwYWQgY29udHJvbCBsYXlvdXQgbWF0Y2hpbmcgYHBpbGxvd2ZvcnQvZ2FtZXBhZC5kLnRzYC4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgR2FtZXBhZENvbnRyb2xzIHtcbiAgZHBhZD86IHRydWUgfCAnYXJyb3dzJyB8ICd3YXNkJztcbiAgYT86IEdhbWVwYWRCdXR0b247XG4gIGI/OiBHYW1lcGFkQnV0dG9uO1xuICB4PzogR2FtZXBhZEJ1dHRvbjtcbiAgeT86IEdhbWVwYWRCdXR0b247XG4gIGxvb2s/OiAoZHg6IG51bWJlciwgZHk6IG51bWJlcikgPT4gdm9pZDtcbiAgem9vbT86IHRydWU7XG59XG5cbi8qKiBPcHRpb25zIGZvciByZWdpc3RlckF1dG9TYXZlKCksIG1hdGNoaW5nIGBwaWxsb3dmb3J0L3N0b3JhZ2UuZC50c2AuICovXG5leHBvcnQgaW50ZXJmYWNlIEF1dG9TYXZlT3B0aW9ucyB7XG4gIC8qKiBQZXJpb2RpYyBzYXZlIGludGVydmFsIGluIG1zIChkZWZhdWx0IDEwMDAwLCBtaW4gMTAwMDsgMCBkaXNhYmxlcykuICovXG4gIGludGVydmFsTXM/OiBudW1iZXI7XG4gIC8qKiBXaGVuIHNldCwgcGVyc2lzdHMgdGhlIGNhbGxiYWNrJ3MgcmV0dXJuIHZhbHVlIHVuZGVyIHRoaXMgc2luZ2xlIGtleS4gKi9cbiAga2V5Pzogc3RyaW5nO1xufVxuXG4vKiogQ2FsbGJhY2sgcGFzc2VkIHRvIHJlZ2lzdGVyQXV0b1NhdmUoKS4gKi9cbmV4cG9ydCB0eXBlIEF1dG9TYXZlQ2FsbGJhY2sgPSAoXG4gIHJlYXNvbjogc3RyaW5nLFxuKSA9PlxuICB8IFJlY29yZDxzdHJpbmcsIHVua25vd24+XG4gIHwgdW5rbm93blxuICB8IHZvaWRcbiAgfCBQcm9taXNlPFJlY29yZDxzdHJpbmcsIHVua25vd24+IHwgdW5rbm93biB8IHZvaWQ+O1xuXG5pbnRlcmZhY2UgUGlsbG93Zm9ydFN0b3JhZ2Uge1xuICBnZXQ8VCA9IHVua25vd24+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU/OiBUKTogUHJvbWlzZTxUIHwgbnVsbD47XG4gIHNldDxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+O1xuICBkZWxldGUoa2V5OiBzdHJpbmcpOiBQcm9taXNlPHZvaWQ+O1xuICBvbkF1dG9TYXZlKGNhbGxiYWNrOiBBdXRvU2F2ZUNhbGxiYWNrLCBvcHRpb25zPzogQXV0b1NhdmVPcHRpb25zKTogKCkgPT4gdm9pZDtcbn1cblxuaW50ZXJmYWNlIFBpbGxvd2ZvcnRHbG9iYWwge1xuICBzdG9yYWdlPzogUGlsbG93Zm9ydFN0b3JhZ2U7XG4gIGdhbWVwYWQ/OiB7XG4gICAgc2V0Q29udHJvbHMoY29udHJvbHM6IEdhbWVwYWRDb250cm9scyB8IG51bGwpOiB2b2lkO1xuICB9O1xufVxuXG4vKipcbiAqIE1heCB0aW1lIChtcykgdG8gd2FpdCBmb3IgdGhlIHBhcmVudC1mcmFtZSBzdG9yYWdlIGJyaWRnZSBiZWZvcmUgZmFsbGluZyBiYWNrXG4gKiB0byBgbG9jYWxTdG9yYWdlYC4gUHJldmVudHMgMTVzIGZyZWV6ZXMgd2hlbiBhIGdhbWUgaXMgZW1iZWRkZWQgaW4gYW4gaWZyYW1lXG4gKiB3aXRob3V0IFBpbGxvd2ZvcnQncyBzdG9yYWdlIGhvc3QgKGUuZy4gWmlwbGluZSBTeFMgb3IgQ3Jvd2RQaXgpLlxuICovXG5jb25zdCBIT1NUX1NUT1JBR0VfVElNRU9VVF9NUyA9IDIwMDA7XG5cbi8qKiBTdG9yYWdlIGluc3RhbmNlcyB0aGF0IHRpbWVkIG91dCB3aXRoIG5vIGhvc3QgcmVzcG9uZGVyIChjaXJjdWl0IGJyZWFrZXIpLiAqL1xuY29uc3QgdGltZWRPdXRTdG9yYWdlcyA9IG5ldyBXZWFrU2V0PFBpbGxvd2ZvcnRTdG9yYWdlPigpO1xuXG5mdW5jdGlvbiBnZXRQaWxsb3dmb3J0KCk6IFBpbGxvd2ZvcnRHbG9iYWwgfCB1bmRlZmluZWQge1xuICByZXR1cm4gKGdsb2JhbFRoaXMgYXMge3BpbGxvd2ZvcnQ/OiBQaWxsb3dmb3J0R2xvYmFsfSkucGlsbG93Zm9ydDtcbn1cblxuZnVuY3Rpb24gY2FsbEhvc3RTdG9yYWdlPFQ+KFxuICBzdG9yYWdlOiBQaWxsb3dmb3J0U3RvcmFnZSxcbiAgZm46ICgpID0+IFByb21pc2U8VD4sXG4pOiBQcm9taXNlPFQ+IHtcbiAgaWYgKHRpbWVkT3V0U3RvcmFnZXMuaGFzKHN0b3JhZ2UpKSB7XG4gICAgcmV0dXJuIFByb21pc2UucmVqZWN0KG5ldyBFcnJvcignSG9zdCBzdG9yYWdlIHRpbWVkIG91dCcpKTtcbiAgfVxuICByZXR1cm4gbmV3IFByb21pc2U8VD4oKHJlc29sdmUsIHJlamVjdCkgPT4ge1xuICAgIGxldCBzZXR0bGVkID0gZmFsc2U7XG4gICAgY29uc3QgdGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgIGlmIChzZXR0bGVkKSByZXR1cm47XG4gICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgIHRpbWVkT3V0U3RvcmFnZXMuYWRkKHN0b3JhZ2UpO1xuICAgICAgY29uc29sZS53YXJuKFxuICAgICAgICAnW3dlYi1raXRdIGhvc3Qgc3RvcmFnZSB0aW1lZCBvdXQ7IGZhbGxpbmcgYmFjayB0byBsb2NhbFN0b3JhZ2UgZm9yIHRoaXMgc2Vzc2lvbi4nLFxuICAgICAgKTtcbiAgICAgIHJlamVjdChuZXcgRXJyb3IoJ0hvc3Qgc3RvcmFnZSB0aW1lZCBvdXQnKSk7XG4gICAgfSwgSE9TVF9TVE9SQUdFX1RJTUVPVVRfTVMpO1xuXG4gICAgUHJvbWlzZS5yZXNvbHZlKClcbiAgICAgIC50aGVuKGZuKVxuICAgICAgLnRoZW4oXG4gICAgICAgICh2YWx1ZSkgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlc29sdmUodmFsdWUpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICAgKGVycikgPT4ge1xuICAgICAgICAgIGNsZWFyVGltZW91dCh0aW1lcik7XG4gICAgICAgICAgaWYgKCFzZXR0bGVkKSB7XG4gICAgICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgICAgIHJlamVjdChlcnIpO1xuICAgICAgICAgIH1cbiAgICAgICAgfSxcbiAgICAgICk7XG4gIH0pO1xufVxuXG5mdW5jdGlvbiByZWFkTG9jYWxTdG9yYWdlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBUIHtcbiAgdHJ5IHtcbiAgICBjb25zdCByYXcgPSBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8uZ2V0SXRlbShrZXkpO1xuICAgIGlmIChyYXcgPT09IG51bGwgfHwgcmF3ID09PSB1bmRlZmluZWQpIHJldHVybiBkZWZhdWx0VmFsdWU7XG4gICAgcmV0dXJuIEpTT04ucGFyc2UocmF3KSBhcyBUO1xuICB9IGNhdGNoIHtcbiAgICByZXR1cm4gZGVmYXVsdFZhbHVlO1xuICB9XG59XG5cbmZ1bmN0aW9uIHdyaXRlTG9jYWxTdG9yYWdlKGtleTogc3RyaW5nLCB2YWx1ZTogdW5rbm93bik6IHZvaWQge1xuICB0cnkge1xuICAgIGlmICh2YWx1ZSA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjb25zdCBzZXJpYWxpemVkID0gSlNPTi5zdHJpbmdpZnkodmFsdWUpO1xuICAgIGlmIChzZXJpYWxpemVkICE9PSB1bmRlZmluZWQpIHtcbiAgICAgIGdsb2JhbFRoaXMubG9jYWxTdG9yYWdlPy5zZXRJdGVtKGtleSwgc2VyaWFsaXplZCk7XG4gICAgfVxuICB9IGNhdGNoIHtcbiAgICAvLyBPcGFxdWUgYmxvYjogaWZyYW1lcyBhbmQgcXVvdGEgZXJyb3JzIHRocm93OyBpZ25vcmUgc2FmZWx5LlxuICB9XG59XG5cbi8qKlxuICogUmVhZHMgcGVyc2lzdGVkIEpTT04gZm9yIGBrZXlgLCBmYWxsaW5nIGJhY2sgdG8gYGxvY2FsU3RvcmFnZWAgYW5kIHRoZW5cbiAqIGBkZWZhdWx0VmFsdWVgIHdoZW4gbWlzc2luZyBvciB1bnJlYWRhYmxlLlxuICovXG5leHBvcnQgYXN5bmMgZnVuY3Rpb24gbG9hZFN0YXRlPFQ+KGtleTogc3RyaW5nLCBkZWZhdWx0VmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LmdldCkge1xuICAgIHRyeSB7XG4gICAgICBjb25zdCB2YWx1ZSA9IGF3YWl0IGNhbGxIb3N0U3RvcmFnZShzdG9yYWdlLCAoKSA9PlxuICAgICAgICBzdG9yYWdlLmdldDxUPihrZXksIGRlZmF1bHRWYWx1ZSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHZhbHVlID09PSBudWxsIHx8IHZhbHVlID09PSB1bmRlZmluZWQgPyBkZWZhdWx0VmFsdWUgOiB2YWx1ZTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHJldHVybiByZWFkTG9jYWxTdG9yYWdlKGtleSwgZGVmYXVsdFZhbHVlKTtcbn1cblxuLyoqXG4gKiBQZXJzaXN0cyBKU09OLXNlcmlhbGl6YWJsZSBgdmFsdWVgIHVuZGVyIGBrZXlgIHZpYSBwbGF0Zm9ybSBzdG9yYWdlLCBmYWxsaW5nXG4gKiBiYWNrIHRvIGBsb2NhbFN0b3JhZ2VgLiBOZXZlciB0aHJvd3Mgb24gc3RvcmFnZSB1bmF2YWlsYWJpbGl0eS5cbiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIHNhdmVTdGF0ZTxUPihrZXk6IHN0cmluZywgdmFsdWU6IFQpOiBQcm9taXNlPFQ+IHtcbiAgY29uc3Qgc3RvcmFnZSA9IGdldFBpbGxvd2ZvcnQoKT8uc3RvcmFnZTtcbiAgaWYgKHN0b3JhZ2U/LnNldCkge1xuICAgIHRyeSB7XG4gICAgICByZXR1cm4gYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2Uuc2V0KGtleSwgdmFsdWUpKTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIEZhbGwgdGhyb3VnaCB0byBsb2NhbFN0b3JhZ2UgZmFsbGJhY2suXG4gICAgfVxuICB9XG4gIHdyaXRlTG9jYWxTdG9yYWdlKGtleSwgdmFsdWUpO1xuICByZXR1cm4gdmFsdWU7XG59XG5cbi8qKiBEZWxldGVzIGBrZXlgIGZyb20gcGxhdGZvcm0gc3RvcmFnZSAob3IgYGxvY2FsU3RvcmFnZWAgZmFsbGJhY2spLiAqL1xuZXhwb3J0IGFzeW5jIGZ1bmN0aW9uIGRlbGV0ZVN0YXRlKGtleTogc3RyaW5nKTogUHJvbWlzZTx2b2lkPiB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5kZWxldGUpIHtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgY2FsbEhvc3RTdG9yYWdlKHN0b3JhZ2UsICgpID0+IHN0b3JhZ2UuZGVsZXRlKGtleSkpO1xuICAgICAgcmV0dXJuO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gRmFsbCB0aHJvdWdoIHRvIGxvY2FsU3RvcmFnZSBmYWxsYmFjay5cbiAgICB9XG4gIH1cbiAgdHJ5IHtcbiAgICBnbG9iYWxUaGlzLmxvY2FsU3RvcmFnZT8ucmVtb3ZlSXRlbShrZXkpO1xuICB9IGNhdGNoIHtcbiAgICAvLyBJZ25vcmUgaW4gb3BhcXVlIGlmcmFtZXMuXG4gIH1cbn1cblxuZnVuY3Rpb24gbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShcbiAgZGF0YTogdW5rbm93bixcbiAgb3B0aW9uczogQXV0b1NhdmVPcHRpb25zLFxuKTogdm9pZCB7XG4gIGlmIChkYXRhID09PSB1bmRlZmluZWQgfHwgZGF0YSA9PT0gbnVsbCkgcmV0dXJuO1xuICBpZiAob3B0aW9ucy5rZXkpIHtcbiAgICB3cml0ZUxvY2FsU3RvcmFnZShvcHRpb25zLmtleSwgZGF0YSk7XG4gIH0gZWxzZSBpZiAodHlwZW9mIGRhdGEgPT09ICdvYmplY3QnICYmICFBcnJheS5pc0FycmF5KGRhdGEpKSB7XG4gICAgZm9yIChjb25zdCBbaywgdl0gb2YgT2JqZWN0LmVudHJpZXMoZGF0YSBhcyBSZWNvcmQ8c3RyaW5nLCB1bmtub3duPikpIHtcbiAgICAgIGlmICh2ICE9PSB1bmRlZmluZWQpIHdyaXRlTG9jYWxTdG9yYWdlKGssIHYpO1xuICAgIH1cbiAgfVxufVxuXG5hc3luYyBmdW5jdGlvbiBwZXJzaXN0QXV0b1NhdmVSZXN1bHQoXG4gIGRhdGE6IHVua25vd24sXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyxcbik6IFByb21pc2U8dm9pZD4ge1xuICBpZiAoZGF0YSA9PT0gdW5kZWZpbmVkIHx8IGRhdGEgPT09IG51bGwpIHJldHVybjtcbiAgaWYgKG9wdGlvbnMua2V5KSB7XG4gICAgYXdhaXQgc2F2ZVN0YXRlKG9wdGlvbnMua2V5LCBkYXRhKTtcbiAgfSBlbHNlIGlmICh0eXBlb2YgZGF0YSA9PT0gJ29iamVjdCcgJiYgIUFycmF5LmlzQXJyYXkoZGF0YSkpIHtcbiAgICBhd2FpdCBQcm9taXNlLmFsbChcbiAgICAgIE9iamVjdC5lbnRyaWVzKGRhdGEgYXMgUmVjb3JkPHN0cmluZywgdW5rbm93bj4pXG4gICAgICAgIC5maWx0ZXIoKFssIHZdKSA9PiB2ICE9PSB1bmRlZmluZWQpXG4gICAgICAgIC5tYXAoKFtrLCB2XSkgPT4gc2F2ZVN0YXRlKGssIHYpKSxcbiAgICApO1xuICB9XG59XG5cbi8qKlxuICogUmVnaXN0ZXJzIGFuIGF1dG8tc2F2ZSBjYWxsYmFjayB1c2luZyBgcGlsbG93Zm9ydC5zdG9yYWdlLm9uQXV0b1NhdmVgIHdoZW5cbiAqIGF2YWlsYWJsZSwgb3IgZmFsbHMgYmFjayB0byBgdmlzaWJpbGl0eWNoYW5nZWAsIGBwYWdlaGlkZWAsIGFuZCBhIHBlcmlvZGljXG4gKiB0aW1lciB3cml0aW5nIHRocm91Z2ggYHNhdmVTdGF0ZWAuIFJldHVybnMgYHVuc3Vic2NyaWJlKClgLlxuICovXG5leHBvcnQgZnVuY3Rpb24gcmVnaXN0ZXJBdXRvU2F2ZShcbiAgY2FsbGJhY2s6IEF1dG9TYXZlQ2FsbGJhY2ssXG4gIG9wdGlvbnM6IEF1dG9TYXZlT3B0aW9ucyA9IHt9LFxuKTogKCkgPT4gdm9pZCB7XG4gIGNvbnN0IHN0b3JhZ2UgPSBnZXRQaWxsb3dmb3J0KCk/LnN0b3JhZ2U7XG4gIGlmIChzdG9yYWdlPy5vbkF1dG9TYXZlICYmICF0aW1lZE91dFN0b3JhZ2VzLmhhcyhzdG9yYWdlKSkge1xuICAgIHJldHVybiBzdG9yYWdlLm9uQXV0b1NhdmUoYXN5bmMgKHJlYXNvbikgPT4ge1xuICAgICAgY29uc3QgZGF0YSA9IGF3YWl0IGNhbGxiYWNrKHJlYXNvbik7XG4gICAgICBpZiAodGltZWRPdXRTdG9yYWdlcy5oYXMoc3RvcmFnZSkpIHtcbiAgICAgICAgYXdhaXQgcGVyc2lzdEF1dG9TYXZlUmVzdWx0KGRhdGEsIG9wdGlvbnMpO1xuICAgICAgICByZXR1cm4gdW5kZWZpbmVkO1xuICAgICAgfVxuICAgICAgLy8gTWlycm9yIHRvIGxvY2FsU3RvcmFnZSAoY2F1Z2h0IG5vLW9wIGluIHJlYWwgUGlsbG93Zm9ydCBnYW1lIGlmcmFtZXMpXG4gICAgICAvLyBzbyBob3N0bGVzcyBpZnJhbWVzIHN0aWxsIHBlcnNpc3QgaWYgbm8gZWFybGllciByZWFkIHRpbWVkIG91dCwgd2hpbGVcbiAgICAgIC8vIHJldHVybmluZyBgZGF0YWAgcHJlc2VydmVzIHN0b3JhZ2UuanMncyBzZXRCYXRjaCArIGZsdXNoSW1tZWRpYXRlLlxuICAgICAgbWlycm9yQXV0b1NhdmVUb0xvY2FsU3RvcmFnZShkYXRhLCBvcHRpb25zKTtcbiAgICAgIHJldHVybiBkYXRhO1xuICAgIH0sIG9wdGlvbnMpO1xuICB9XG5cbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGNvbnN0IHJ1biA9IGFzeW5jIChyZWFzb246IHN0cmluZykgPT4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIHRyeSB7XG4gICAgICBjb25zdCBkYXRhID0gYXdhaXQgY2FsbGJhY2socmVhc29uKTtcbiAgICAgIGF3YWl0IHBlcnNpc3RBdXRvU2F2ZVJlc3VsdChkYXRhLCBvcHRpb25zKTtcbiAgICB9IGNhdGNoIChlcnJvcikge1xuICAgICAgY29uc29sZS5lcnJvcignW3dlYi1raXRdIGF1dG8tc2F2ZTonLCBlcnJvcik7XG4gICAgfVxuICB9O1xuXG4gIGNvbnN0IGFib3J0ID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW5lck9wdHMgPSB7c2lnbmFsOiBhYm9ydC5zaWduYWx9O1xuICBjb25zdCBkb2MgPSAoZ2xvYmFsVGhpcyBhcyB7ZG9jdW1lbnQ/OiBEb2N1bWVudH0pLmRvY3VtZW50O1xuICBjb25zdCB3aW4gPSAoZ2xvYmFsVGhpcyBhcyB7d2luZG93PzogV2luZG93fSkud2luZG93O1xuICBkb2M/LmFkZEV2ZW50TGlzdGVuZXIoXG4gICAgJ3Zpc2liaWxpdHljaGFuZ2UnLFxuICAgICgpID0+IHtcbiAgICAgIGlmIChkb2M/LnZpc2liaWxpdHlTdGF0ZSA9PT0gJ2hpZGRlbicpIHZvaWQgcnVuKCd2aXNpYmlsaXR5Y2hhbmdlJyk7XG4gICAgfSxcbiAgICBsaXN0ZW5lck9wdHMsXG4gICk7XG4gIHdpbj8uYWRkRXZlbnRMaXN0ZW5lcigncGFnZWhpZGUnLCAoKSA9PiB2b2lkIHJ1bigncGFnZWhpZGUnKSwgbGlzdGVuZXJPcHRzKTtcblxuICBjb25zdCByYXdJbnRlcnZhbCA9IG9wdGlvbnMuaW50ZXJ2YWxNcyA/PyAxMDAwMDtcbiAgbGV0IHRpbWVyOiBSZXR1cm5UeXBlPHR5cGVvZiBzZXRJbnRlcnZhbD4gfCBudWxsID0gbnVsbDtcbiAgaWYgKE51bWJlci5pc0Zpbml0ZShyYXdJbnRlcnZhbCkgJiYgcmF3SW50ZXJ2YWwgPiAwKSB7XG4gICAgY29uc3QgY2xhbXBlZE1zID0gTWF0aC5tYXgoMTAwMCwgcmF3SW50ZXJ2YWwpO1xuICAgIHRpbWVyID0gc2V0SW50ZXJ2YWwoKCkgPT4gdm9pZCBydW4oJ2ludGVydmFsJyksIGNsYW1wZWRNcyk7XG4gIH1cblxuICByZXR1cm4gKCkgPT4ge1xuICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICBhYm9ydC5hYm9ydCgpO1xuICAgIGlmICh0aW1lciAhPT0gbnVsbCkgY2xlYXJJbnRlcnZhbCh0aW1lcik7XG4gIH07XG59XG5cbi8qKlxuICogU2hvd3Mgb3IgdXBkYXRlcyB0b3VjaCBjb250cm9scyBvbiBwaG9uZXMsIG9yIGhpZGVzIHRoZW0gd2hlbiBgbnVsbGAuXG4gKiBTYWZlIG5vLW9wIHdoZW4gdGhlIHRvdWNoLWdhbWVwYWQgc2NyaXB0IGlzIG5vdCBsb2FkZWQuXG4gKi9cbmV4cG9ydCBmdW5jdGlvbiBzZXRUb3VjaENvbnRyb2xzKGNvbnRyb2xzOiBHYW1lcGFkQ29udHJvbHMgfCBudWxsKTogdm9pZCB7XG4gIHRyeSB7XG4gICAgKFxuICAgICAgZ2xvYmFsVGhpcyBhcyB7cGlsbG93Zm9ydD86IFBpbGxvd2ZvcnRHbG9iYWx9XG4gICAgKS5waWxsb3dmb3J0Py5nYW1lcGFkPy5zZXRDb250cm9scyhjb250cm9scyk7XG4gIH0gY2F0Y2gge1xuICAgIC8vIElnbm9yZSBpZiB0b3VjaC1nYW1lcGFkIGhvc3Qgc2NyaXB0IGlzIHVuYXZhaWxhYmxlLlxuICB9XG59XG4iLCAiLyoqXG4gKiBAZmlsZW92ZXJ2aWV3IEVuZ2luZS1hZ25vc3RpYyBXZWIgQXVkaW8gcGx1bWJpbmcgZm9yIFBpbGxvd2ZvcnQgV2ViIGdhbWVzLlxuICpcbiAqIEhhbmRsZXMgZmlyc3QtZ2VzdHVyZSBBdWRpb0NvbnRleHQgdW5sb2NrLCBpZnJhbWUtc2FmZSBgZmV0Y2goc3RyaW5nKWAgYXVkaW9cbiAqIGxvYWRpbmcsIGxvb3BpbmcgQkdNIHdpdGggY3Jvc3NmYWRlL3N0b3AsIHJhdGUtbGltaXRlZCBvbmUtc2hvdCBTRlgsIHZvbHVtZVxuICogYnVzZXMsIGFuZCBvcHRpb25hbCBtdXRlIHBlcnNpc3RlbmNlLiBDb250YWlucyBubyBwcmVzZXQgc291bmRzOyBleHBvc2VzXG4gKiBgY29udGV4dGAgYW5kIGBzZnhHYWluYC9gYmdtR2FpbmAgc28gZ2FtZXMgd2l0aCBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocyBjYW5cbiAqIGNvbm5lY3QgaW50byB0aGUgc2FtZSB1bmxvY2tlZCwgbXV0ZS1hd2FyZSBidXMuXG4gKi9cblxuaW1wb3J0IHtsb2FkU3RhdGUsIHNhdmVTdGF0ZX0gZnJvbSAnQHBpbGxvd2ZvcnQvd2ViLWtpdC9wbGF0Zm9ybSc7XG5cbi8qKiBPcHRpb25zIGZvciBjcmVhdGVBdWRpbygpLiAqL1xuZXhwb3J0IGludGVyZmFjZSBBdWRpb09wdGlvbnMge1xuICAvKiogSW5pdGlhbCBCR00gYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuNS4gKi9cbiAgYmdtVm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBTRlggYnVzIGdhaW4gaW4gWzAsIDFdLiBEZWZhdWx0IDAuOC4gKi9cbiAgc2Z4Vm9sdW1lPzogbnVtYmVyO1xuICAvKiogSW5pdGlhbCBtdXRlIHN0YXRlIChvdmVycmlkZGVuIGlmIGBtdXRlU3RvcmFnZUtleWAgaGFzIGEgc2F2ZWQgdmFsdWUpLiAqL1xuICBtdXRlZD86IGJvb2xlYW47XG4gIC8qKiBXaGVuIHNldCwgbG9hZHMgYW5kIHBlcnNpc3RzIHRoZSBtdXRlIGJvb2xlYW4gdW5kZXIgdGhpcyBzdG9yYWdlIGtleS4gKi9cbiAgbXV0ZVN0b3JhZ2VLZXk/OiBzdHJpbmc7XG4gIC8qKiBEZWZhdWx0IG1pbmltdW0gbXMgYmV0d2VlbiBpZGVudGljYWwgU0ZYIHBsYXlzLiBEZWZhdWx0IDQwLiAqL1xuICBkZWZhdWx0U2Z4TWluR2FwTXM/OiBudW1iZXI7XG4gIC8qKiBUZXN0IGhvb2sgZm9yIHN1cHBseWluZyBhIGZha2UgQXVkaW9Db250ZXh0LiAqL1xuICBjcmVhdGVDb250ZXh0PzogKCkgPT4gQXVkaW9Db250ZXh0O1xuICAvKiogVGVzdCBob29rIGZvciB0aGUgbW9ub3RvbmljIGNsb2NrIChtcykuIERlZmF1bHRzIHRvIGBwZXJmb3JtYW5jZS5ub3dgLiAqL1xuICBub3c/OiAoKSA9PiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5QmdtKCkuICovXG5leHBvcnQgaW50ZXJmYWNlIEJnbVBsYXlPcHRpb25zIHtcbiAgbG9vcD86IGJvb2xlYW47XG4gIC8qKiBQZXItdHJhY2sgZ2FpbiBtdWx0aXBsaWVyIGluIFswLCAxXS4gRGVmYXVsdCAxLiAqL1xuICB2b2x1bWU/OiBudW1iZXI7XG4gIC8qKiBPcHRpb25hbCBmYWRlLWluL291dCBkdXJhdGlvbiBpbiBtcy4gRGVmYXVsdCAwLiAqL1xuICBmYWRlTXM/OiBudW1iZXI7XG59XG5cbi8qKiBPcHRpb25zIGZvciBwbGF5U2Z4KCkuICovXG5leHBvcnQgaW50ZXJmYWNlIFNmeFBsYXlPcHRpb25zIHtcbiAgLyoqIFBlci1wbGF5IGdhaW4gbXVsdGlwbGllciBpbiBbMCwgMV0uIERlZmF1bHQgMS4gKi9cbiAgdm9sdW1lPzogbnVtYmVyO1xuICAvKiogQmFzZSBwbGF5YmFjayByYXRlLiBEZWZhdWx0IDEuICovXG4gIHJhdGU/OiBudW1iZXI7XG4gIC8qKiBSYW5kb20gXHUwMEIxIHBsYXliYWNrIHJhdGUgc3ByZWFkIChlLmcuIDAuMDggXHUyMTkyIFtyYXRlLTAuMDgsIHJhdGUrMC4wOF0pLiAqL1xuICBqaXR0ZXI/OiBudW1iZXI7XG4gIC8qKiBNaW5pbXVtIG1zIGJldHdlZW4gcGxheXMgb2YgdGhlIHNhbWUga2V5LiBEZWZhdWx0cyB0byBgZGVmYXVsdFNmeE1pbkdhcE1zYC4gKi9cbiAgbWluR2FwTXM/OiBudW1iZXI7XG59XG5cbi8qKiBIYW5kbGUgcmV0dXJuZWQgYnkgY3JlYXRlQXVkaW8oKS4gKi9cbmV4cG9ydCBpbnRlcmZhY2UgQXVkaW9NYW5hZ2VyIHtcbiAgLyoqIFVubG9ja2VkIEF1ZGlvQ29udGV4dCAobnVsbCBiZWZvcmUgZmlyc3QgdW5sb2NrIG9yIHdoZW4gdW5zdXBwb3J0ZWQpLiAqL1xuICByZWFkb25seSBjb250ZXh0OiBBdWRpb0NvbnRleHQgfCBudWxsO1xuICAvKiogQkdNIGdhaW4gYnVzIGZvciBjdXN0b20gcm91dGluZy4gKi9cbiAgcmVhZG9ubHkgYmdtR2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogU0ZYIGdhaW4gYnVzIGZvciBjdXN0b20gV2ViIEF1ZGlvIHN5bnRocy4gKi9cbiAgcmVhZG9ubHkgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsO1xuICAvKiogTGF6aWx5IGNyZWF0ZXMgYW5kIHJlc3VtZXMgdGhlIEF1ZGlvQ29udGV4dDsgc2FmZSB0byBjYWxsIHJlcGVhdGVkbHkuICovXG4gIHVubG9jaygpOiBQcm9taXNlPHZvaWQ+O1xuICAvKiogUHJlbG9hZHMgbmFtZWQgYXVkaW8gVVJMcyBpbiBwYXJhbGxlbDsgbmV2ZXIgcmVqZWN0cyBvbiBtaXNzaW5nIGZpbGVzLiAqL1xuICBsb2FkKFxuICAgIHRyYWNrczogUmVjb3JkPHN0cmluZywgc3RyaW5nIHwgVVJMPixcbiAgKTogUHJvbWlzZTx7bG9hZGVkOiBzdHJpbmdbXTsgZmFpbGVkOiBzdHJpbmdbXX0+O1xuICAvKiogUGxheXMgYSBwcmVsb2FkZWQga2V5IG9yIFVSTCBhcyBsb29waW5nIEJHTS4gKi9cbiAgcGxheUJnbShrZXlPclVybDogc3RyaW5nLCBvcHRpb25zPzogQmdtUGxheU9wdGlvbnMpOiB2b2lkO1xuICAvKiogU3RvcHMgYWN0aXZlIEJHTSAod2l0aCBvcHRpb25hbCBmYWRlLW91dCBpbiBtcykuICovXG4gIHN0b3BCZ20oZmFkZU1zPzogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFBsYXlzIGEgcHJlbG9hZGVkIGtleSBvciBVUkwgYXMgYSBvbmUtc2hvdCBTRlguICovXG4gIHBsYXlTZngoa2V5T3JVcmw6IHN0cmluZywgb3B0aW9ucz86IFNmeFBsYXlPcHRpb25zKTogdm9pZDtcbiAgc2V0TXV0ZWQobXV0ZWQ6IGJvb2xlYW4pOiB2b2lkO1xuICB0b2dnbGVNdXRlKCk6IGJvb2xlYW47XG4gIGlzTXV0ZWQoKTogYm9vbGVhbjtcbiAgc2V0QmdtVm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgc2V0U2Z4Vm9sdW1lKHZvbHVtZTogbnVtYmVyKTogdm9pZDtcbiAgLyoqIFN0b3BzIGF1ZGlvLCByZW1vdmVzIGdlc3R1cmUgbGlzdGVuZXJzLCBhbmQgY2xvc2VzIHRoZSBBdWRpb0NvbnRleHQuICovXG4gIGRpc3Bvc2UoKTogdm9pZDtcbn1cblxuZnVuY3Rpb24gY2xhbXAwMSh2OiBudW1iZXIpOiBudW1iZXIge1xuICByZXR1cm4gTnVtYmVyLmlzRmluaXRlKHYpID8gTWF0aC5taW4oMSwgTWF0aC5tYXgoMCwgdikpIDogMDtcbn1cblxuYXN5bmMgZnVuY3Rpb24gcmVhZFNhdmVkTXV0ZShrZXk6IHN0cmluZyk6IFByb21pc2U8Ym9vbGVhbiB8IG51bGw+IHtcbiAgY29uc3QgdmFsID0gYXdhaXQgbG9hZFN0YXRlPGJvb2xlYW4gfCBudWxsPihrZXksIG51bGwpO1xuICByZXR1cm4gdHlwZW9mIHZhbCA9PT0gJ2Jvb2xlYW4nID8gdmFsIDogbnVsbDtcbn1cblxuZnVuY3Rpb24gd3JpdGVTYXZlZE11dGUoa2V5OiBzdHJpbmcsIG11dGVkOiBib29sZWFuKTogdm9pZCB7XG4gIHZvaWQgc2F2ZVN0YXRlKGtleSwgbXV0ZWQpO1xufVxuXG4vKiogQ3JlYXRlcyBhbiBlbmdpbmUtYWdub3N0aWMgV2ViIEF1ZGlvIG1hbmFnZXIgd2l0aCBhdXRvbWF0aWMgZ2VzdHVyZSB1bmxvY2suICovXG5leHBvcnQgZnVuY3Rpb24gY3JlYXRlQXVkaW8ob3B0aW9uczogQXVkaW9PcHRpb25zID0ge30pOiBBdWRpb01hbmFnZXIge1xuICBsZXQgYmdtVm9sdW1lID0gY2xhbXAwMShvcHRpb25zLmJnbVZvbHVtZSA/PyAwLjUpO1xuICBsZXQgc2Z4Vm9sdW1lID0gY2xhbXAwMShvcHRpb25zLnNmeFZvbHVtZSA/PyAwLjgpO1xuICBsZXQgbXV0ZWQgPSBCb29sZWFuKG9wdGlvbnMubXV0ZWQgPz8gZmFsc2UpO1xuICBjb25zdCBtdXRlU3RvcmFnZUtleSA9IG9wdGlvbnMubXV0ZVN0b3JhZ2VLZXk7XG4gIGNvbnN0IGRlZmF1bHRTZnhNaW5HYXBNcyA9IE1hdGgubWF4KDAsIG9wdGlvbnMuZGVmYXVsdFNmeE1pbkdhcE1zID8/IDQwKTtcbiAgY29uc3Qgbm93ID0gb3B0aW9ucy5ub3cgPz8gKCgpID0+IHBlcmZvcm1hbmNlLm5vdygpKTtcblxuICBsZXQgY3R4OiBBdWRpb0NvbnRleHQgfCBudWxsID0gbnVsbDtcbiAgbGV0IG1hc3RlckdhaW46IEdhaW5Ob2RlIHwgbnVsbCA9IG51bGw7XG4gIGxldCBiZ21HYWluOiBHYWluTm9kZSB8IG51bGwgPSBudWxsO1xuICBsZXQgc2Z4R2FpbjogR2Fpbk5vZGUgfCBudWxsID0gbnVsbDtcbiAgbGV0IGRpc3Bvc2VkID0gZmFsc2U7XG4gIGxldCBtdXRlRXhwbGljaXRseVNldCA9IGZhbHNlO1xuXG4gIGNvbnN0IHJhd0J5dGVzID0gbmV3IE1hcDxzdHJpbmcsIEFycmF5QnVmZmVyPigpO1xuICBjb25zdCBkZWNvZGVkID0gbmV3IE1hcDxzdHJpbmcsIEF1ZGlvQnVmZmVyPigpO1xuICBjb25zdCBwZW5kaW5nTG9hZHMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTx2b2lkPj4oKTtcbiAgY29uc3QgcmVnaXN0ZXJlZEtleXMgPSBuZXcgU2V0PHN0cmluZz4oKTtcbiAgY29uc3QgcGVuZGluZ0RlY29kZXMgPSBuZXcgTWFwPHN0cmluZywgUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+PigpO1xuICBjb25zdCBsYXN0U2Z4QXQgPSBuZXcgTWFwPHN0cmluZywgbnVtYmVyPigpO1xuXG4gIGxldCBjdXJyZW50QmdtOiB7XG4gICAga2V5OiBzdHJpbmc7XG4gICAgc291cmNlOiBBdWRpb0J1ZmZlclNvdXJjZU5vZGU7XG4gICAgZ2FpbjogR2Fpbk5vZGU7XG4gIH0gfCBudWxsID0gbnVsbDtcbiAgbGV0IHBlbmRpbmdCZ206IHtrZXk6IHN0cmluZzsgb3B0czogQmdtUGxheU9wdGlvbnN9IHwgbnVsbCA9IG51bGw7XG4gIGxldCBsb2FkaW5nQmdtS2V5OiBzdHJpbmcgfCBudWxsID0gbnVsbDtcbiAgbGV0IGJnbUdlbmVyYXRpb24gPSAwO1xuXG4gIGlmIChtdXRlU3RvcmFnZUtleSkge1xuICAgIHZvaWQgcmVhZFNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSkudGhlbigoc2F2ZWQpID0+IHtcbiAgICAgIGlmICghZGlzcG9zZWQgJiYgIW11dGVFeHBsaWNpdGx5U2V0ICYmIHNhdmVkICE9PSBudWxsKSB7XG4gICAgICAgIG11dGVkID0gc2F2ZWQ7XG4gICAgICAgIHN5bmNHYWlucygpO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc3luY0dhaW5zKCk6IHZvaWQge1xuICAgIGlmIChtYXN0ZXJHYWluKSBtYXN0ZXJHYWluLmdhaW4udmFsdWUgPSBtdXRlZCA/IDAgOiAxO1xuICAgIGlmIChiZ21HYWluKSBiZ21HYWluLmdhaW4udmFsdWUgPSBiZ21Wb2x1bWU7XG4gICAgaWYgKHNmeEdhaW4pIHNmeEdhaW4uZ2Fpbi52YWx1ZSA9IHNmeFZvbHVtZTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVuc3VyZUNvbnRleHQoKTogQXVkaW9Db250ZXh0IHwgbnVsbCB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICBpZiAoY3R4KSByZXR1cm4gY3R4O1xuICAgIGNvbnN0IGN0b3IgPVxuICAgICAgb3B0aW9ucy5jcmVhdGVDb250ZXh0ID8/XG4gICAgICAoKCkgPT4ge1xuICAgICAgICBjb25zdCBBdWRpb0N0eCA9XG4gICAgICAgICAgZ2xvYmFsVGhpcy5BdWRpb0NvbnRleHQgPz9cbiAgICAgICAgICAoZ2xvYmFsVGhpcyBhcyB7d2Via2l0QXVkaW9Db250ZXh0PzogdHlwZW9mIEF1ZGlvQ29udGV4dH0pXG4gICAgICAgICAgICAud2Via2l0QXVkaW9Db250ZXh0O1xuICAgICAgICBpZiAoIUF1ZGlvQ3R4KSB0aHJvdyBuZXcgRXJyb3IoJ0F1ZGlvQ29udGV4dCB1bmF2YWlsYWJsZScpO1xuICAgICAgICByZXR1cm4gbmV3IEF1ZGlvQ3R4KCk7XG4gICAgICB9KTtcbiAgICB0cnkge1xuICAgICAgY3R4ID0gY3RvcigpO1xuICAgICAgbWFzdGVyR2FpbiA9IGN0eC5jcmVhdGVHYWluKCk7XG4gICAgICBiZ21HYWluID0gY3R4LmNyZWF0ZUdhaW4oKTtcbiAgICAgIHNmeEdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgYmdtR2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgc2Z4R2Fpbi5jb25uZWN0KG1hc3RlckdhaW4pO1xuICAgICAgbWFzdGVyR2Fpbi5jb25uZWN0KGN0eC5kZXN0aW5hdGlvbik7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICAgIHJldHVybiBjdHg7XG4gICAgfSBjYXRjaCB7XG4gICAgICBjdHggPSBudWxsO1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gZmV0Y2hCeXRlcyh1cmw6IHN0cmluZyB8IFVSTCk6IFByb21pc2U8QXJyYXlCdWZmZXIgfCBudWxsPiB7XG4gICAgdHJ5IHtcbiAgICAgIC8vIFBsYWluIHN0cmluZyBmZXRjaCgpIHdvcmtzIGluc2lkZSB0aGUgYmxvYjogcHJldmlldyBpZnJhbWUgYnJpZGdlLlxuICAgICAgY29uc3QgcmVzID0gYXdhaXQgZmV0Y2goU3RyaW5nKHVybCkpO1xuICAgICAgaWYgKCFyZXMub2spIHJldHVybiBudWxsO1xuICAgICAgcmV0dXJuIGF3YWl0IHJlcy5hcnJheUJ1ZmZlcigpO1xuICAgIH0gY2F0Y2gge1xuICAgICAgcmV0dXJuIG51bGw7XG4gICAgfVxuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gcmVzb2x2ZUJ1ZmZlcihrZXlPclVybDogc3RyaW5nKTogUHJvbWlzZTxBdWRpb0J1ZmZlciB8IG51bGw+IHtcbiAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgIGNvbnN0IGNhY2hlZCA9IGRlY29kZWQuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkO1xuICAgIGNvbnN0IGluZmxpZ2h0ID0gcGVuZGluZ0RlY29kZXMuZ2V0KGtleU9yVXJsKTtcbiAgICBpZiAoaW5mbGlnaHQpIHJldHVybiBpbmZsaWdodDtcblxuICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgdHJ5IHtcbiAgICAgICAgY29uc3QgcGVuZGluZ0xvYWQgPSBwZW5kaW5nTG9hZHMuZ2V0KGtleU9yVXJsKTtcbiAgICAgICAgaWYgKHBlbmRpbmdMb2FkKSB7XG4gICAgICAgICAgYXdhaXQgcGVuZGluZ0xvYWQ7XG4gICAgICAgICAgaWYgKGRpc3Bvc2VkKSByZXR1cm4gbnVsbDtcbiAgICAgICAgICBjb25zdCBhZnRlckxvYWQgPSBkZWNvZGVkLmdldChrZXlPclVybCk7XG4gICAgICAgICAgaWYgKGFmdGVyTG9hZCkgcmV0dXJuIGFmdGVyTG9hZDtcbiAgICAgICAgfVxuICAgICAgICBjb25zdCBhdWRpb0N0eCA9IGVuc3VyZUNvbnRleHQoKTtcbiAgICAgICAgaWYgKCFhdWRpb0N0eCkgcmV0dXJuIG51bGw7XG4gICAgICAgIGxldCBieXRlcyA9IHJhd0J5dGVzLmdldChrZXlPclVybCk7XG4gICAgICAgIGlmICghYnl0ZXMpIHtcbiAgICAgICAgICBpZiAocmVnaXN0ZXJlZEtleXMuaGFzKGtleU9yVXJsKSkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgY29uc3QgZmV0Y2hlZCA9IGF3YWl0IGZldGNoQnl0ZXMoa2V5T3JVcmwpO1xuICAgICAgICAgIGlmICghZmV0Y2hlZCB8fCBkaXNwb3NlZCkgcmV0dXJuIG51bGw7XG4gICAgICAgICAgYnl0ZXMgPSBmZXRjaGVkO1xuICAgICAgICB9XG4gICAgICAgIC8vIFNsaWNlIHNvIGRlY29kZUF1ZGlvRGF0YSBkZXRhY2hpbmcgdGhlIGJ1ZmZlciBkb2VzIG5vdCBjb3JydXB0IGNhY2hlLlxuICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBhdWRpb0N0eC5kZWNvZGVBdWRpb0RhdGEoYnl0ZXMuc2xpY2UoMCkpO1xuICAgICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiBudWxsO1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICBkZWNvZGVkLnNldChrZXlPclVybCwgYnVmKTtcbiAgICAgICAgcmV0dXJuIGJ1ZjtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByYXdCeXRlcy5kZWxldGUoa2V5T3JVcmwpO1xuICAgICAgICByZXR1cm4gbnVsbDtcbiAgICAgIH0gZmluYWxseSB7XG4gICAgICAgIHBlbmRpbmdEZWNvZGVzLmRlbGV0ZShrZXlPclVybCk7XG4gICAgICB9XG4gICAgfSkoKTtcbiAgICBwZW5kaW5nRGVjb2Rlcy5zZXQoa2V5T3JVcmwsIHRhc2spO1xuICAgIHJldHVybiB0YXNrO1xuICB9XG5cbiAgZnVuY3Rpb24gc3RvcEJnbShmYWRlTXMgPSAwKTogdm9pZCB7XG4gICAgYmdtR2VuZXJhdGlvbisrO1xuICAgIHBlbmRpbmdCZ20gPSBudWxsO1xuICAgIGxvYWRpbmdCZ21LZXkgPSBudWxsO1xuICAgIGlmICghY3VycmVudEJnbSkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnRCZ207XG4gICAgY3VycmVudEJnbSA9IG51bGw7XG4gICAgdHJ5IHtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGN0eCAmJiBhY3RpdmUuZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKSB7XG4gICAgICAgIGNvbnN0IHQgPSBjdHguY3VycmVudFRpbWU7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uY2FuY2VsU2NoZWR1bGVkVmFsdWVzPy4odCk7XG4gICAgICAgIGFjdGl2ZS5nYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LihhY3RpdmUuZ2Fpbi5nYWluLnZhbHVlLCB0KTtcbiAgICAgICAgYWN0aXZlLmdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSgwLCB0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICAgIGFjdGl2ZS5zb3VyY2Uuc3RvcCh0ICsgZmFkZU1zIC8gMTAwMCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBhY3RpdmUuc291cmNlLnN0b3AoKTtcbiAgICAgIH1cbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIFNvdXJjZSBtYXkgYWxyZWFkeSBoYXZlIGVuZGVkLlxuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0QmdtTm93KGtleTogc3RyaW5nLCBvcHRzOiBCZ21QbGF5T3B0aW9ucywgZ2VuOiBudW1iZXIpOiB2b2lkIHtcbiAgICBsb2FkaW5nQmdtS2V5ID0ga2V5O1xuICAgIHZvaWQgcmVzb2x2ZUJ1ZmZlcihrZXkpLnRoZW4oKGJ1ZmZlcikgPT4ge1xuICAgICAgaWYgKGdlbiA9PT0gYmdtR2VuZXJhdGlvbiAmJiBsb2FkaW5nQmdtS2V5ID09PSBrZXkpIHtcbiAgICAgICAgbG9hZGluZ0JnbUtleSA9IG51bGw7XG4gICAgICB9XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgZ2VuICE9PSBiZ21HZW5lcmF0aW9uIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhYmdtR2Fpbikge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgICBpZiAoY3R4LnN0YXRlID09PSAnc3VzcGVuZGVkJykge1xuICAgICAgICBwZW5kaW5nQmdtID0ge2tleSwgb3B0c307XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cbiAgICAgIGNvbnN0IHNvdXJjZSA9IGN0eC5jcmVhdGVCdWZmZXJTb3VyY2UoKTtcbiAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgY29uc3QgdGFyZ2V0Vm9sID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgIHNvdXJjZS5idWZmZXIgPSBidWZmZXI7XG4gICAgICBzb3VyY2UubG9vcCA9IG9wdHMubG9vcCA/PyB0cnVlO1xuICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICBnYWluLmNvbm5lY3QoYmdtR2Fpbik7XG4gICAgICBjb25zdCBmYWRlTXMgPSBNYXRoLm1heCgwLCBvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICAgIGlmIChmYWRlTXMgPiAwICYmIGdhaW4uZ2Fpbi5saW5lYXJSYW1wVG9WYWx1ZUF0VGltZSkge1xuICAgICAgICBjb25zdCB0ID0gY3R4LmN1cnJlbnRUaW1lO1xuICAgICAgICBnYWluLmdhaW4uc2V0VmFsdWVBdFRpbWU/LigwLCB0KTtcbiAgICAgICAgZ2Fpbi5nYWluLmxpbmVhclJhbXBUb1ZhbHVlQXRUaW1lKHRhcmdldFZvbCwgdCArIGZhZGVNcyAvIDEwMDApO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gdGFyZ2V0Vm9sO1xuICAgICAgfVxuICAgICAgc291cmNlLm9uZW5kZWQgPSAoKSA9PiB7XG4gICAgICAgIGlmIChjdXJyZW50QmdtPy5zb3VyY2UgPT09IHNvdXJjZSkge1xuICAgICAgICAgIGN1cnJlbnRCZ20gPSBudWxsO1xuICAgICAgICB9XG4gICAgICB9O1xuICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICBjdXJyZW50QmdtID0ge2tleSwgc291cmNlLCBnYWlufTtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHBsYXlCZ20oa2V5T3JVcmw6IHN0cmluZywgb3B0czogQmdtUGxheU9wdGlvbnMgPSB7fSk6IHZvaWQge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGlmIChjdXJyZW50QmdtPy5rZXkgPT09IGtleU9yVXJsIHx8IGxvYWRpbmdCZ21LZXkgPT09IGtleU9yVXJsKSByZXR1cm47XG4gICAgc3RvcEJnbShvcHRzLmZhZGVNcyA/PyAwKTtcbiAgICBjb25zdCBnZW4gPSArK2JnbUdlbmVyYXRpb247XG4gICAgY29uc3QgYXVkaW9DdHggPSBlbnN1cmVDb250ZXh0KCk7XG4gICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcpIHtcbiAgICAgIHBlbmRpbmdCZ20gPSB7a2V5OiBrZXlPclVybCwgb3B0c307XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIHN0YXJ0QmdtTm93KGtleU9yVXJsLCBvcHRzLCBnZW4pO1xuICB9XG5cbiAgYXN5bmMgZnVuY3Rpb24gdW5sb2NrKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmIChkaXNwb3NlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgIGlmICghYXVkaW9DdHgpIHJldHVybjtcbiAgICBpZiAoYXVkaW9DdHguc3RhdGUgPT09ICdzdXNwZW5kZWQnKSB7XG4gICAgICB0cnkge1xuICAgICAgICBhd2FpdCBhdWRpb0N0eC5yZXN1bWUoKTtcbiAgICAgIH0gY2F0Y2gge1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG4gICAgfVxuICAgIGlmIChhdWRpb0N0eC5zdGF0ZSA9PT0gJ3J1bm5pbmcnKSB7XG4gICAgICBhYm9ydC5hYm9ydCgpO1xuICAgICAgaWYgKHBlbmRpbmdCZ20gJiYgIWRpc3Bvc2VkKSB7XG4gICAgICAgIGNvbnN0IHtrZXksIG9wdHN9ID0gcGVuZGluZ0JnbTtcbiAgICAgICAgcGVuZGluZ0JnbSA9IG51bGw7XG4gICAgICAgIHN0YXJ0QmdtTm93KGtleSwgb3B0cywgYmdtR2VuZXJhdGlvbik7XG4gICAgICB9XG4gICAgfVxuICB9XG5cbiAgY29uc3QgYWJvcnQgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IHdpbiA9IChnbG9iYWxUaGlzIGFzIHt3aW5kb3c/OiBXaW5kb3d9KS53aW5kb3c7XG4gIGlmICh3aW4/LmFkZEV2ZW50TGlzdGVuZXIpIHtcbiAgICBjb25zdCBvbkdlc3R1cmUgPSAoKSA9PiB7XG4gICAgICB2b2lkIHVubG9jaygpO1xuICAgIH07XG4gICAgd2luLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgb25HZXN0dXJlLCB7c2lnbmFsOiBhYm9ydC5zaWduYWx9KTtcbiAgICB3aW4uYWRkRXZlbnRMaXN0ZW5lcigna2V5ZG93bicsIG9uR2VzdHVyZSwge3NpZ25hbDogYWJvcnQuc2lnbmFsfSk7XG4gIH1cblxuICByZXR1cm4ge1xuICAgIGdldCBjb250ZXh0KCkge1xuICAgICAgcmV0dXJuIGN0eDtcbiAgICB9LFxuICAgIGdldCBiZ21HYWluKCkge1xuICAgICAgcmV0dXJuIGJnbUdhaW47XG4gICAgfSxcbiAgICBnZXQgc2Z4R2FpbigpIHtcbiAgICAgIHJldHVybiBzZnhHYWluO1xuICAgIH0sXG4gICAgdW5sb2NrLFxuICAgIGFzeW5jIGxvYWQodHJhY2tzKSB7XG4gICAgICBpZiAoZGlzcG9zZWQpIHJldHVybiB7bG9hZGVkOiBbXSwgZmFpbGVkOiBPYmplY3Qua2V5cyh0cmFja3MpfTtcbiAgICAgIGNvbnN0IGxvYWRlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGNvbnN0IGZhaWxlZDogc3RyaW5nW10gPSBbXTtcbiAgICAgIGF3YWl0IFByb21pc2UuYWxsKFxuICAgICAgICBPYmplY3QuZW50cmllcyh0cmFja3MpLm1hcCgoW2tleSwgdXJsXSkgPT4ge1xuICAgICAgICAgIHJlZ2lzdGVyZWRLZXlzLmFkZChrZXkpO1xuICAgICAgICAgIGNvbnN0IHRhc2sgPSAoYXN5bmMgKCkgPT4ge1xuICAgICAgICAgICAgY29uc3QgYnl0ZXMgPSBhd2FpdCBmZXRjaEJ5dGVzKHVybCk7XG4gICAgICAgICAgICBpZiAoIWJ5dGVzIHx8IGRpc3Bvc2VkKSB7XG4gICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIGlmIChjdHgpIHtcbiAgICAgICAgICAgICAgdHJ5IHtcbiAgICAgICAgICAgICAgICBjb25zdCBidWYgPSBhd2FpdCBjdHguZGVjb2RlQXVkaW9EYXRhKGJ5dGVzLnNsaWNlKDApKTtcbiAgICAgICAgICAgICAgICBpZiAoZGlzcG9zZWQpIHtcbiAgICAgICAgICAgICAgICAgIGZhaWxlZC5wdXNoKGtleSk7XG4gICAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgICAgIGRlY29kZWQuc2V0KGtleSwgYnVmKTtcbiAgICAgICAgICAgICAgICBsb2FkZWQucHVzaChrZXkpO1xuICAgICAgICAgICAgICAgIHJldHVybjtcbiAgICAgICAgICAgICAgfSBjYXRjaCB7XG4gICAgICAgICAgICAgICAgZmFpbGVkLnB1c2goa2V5KTtcbiAgICAgICAgICAgICAgICByZXR1cm47XG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICAgIHJhd0J5dGVzLnNldChrZXksIGJ5dGVzKTtcbiAgICAgICAgICAgIGxvYWRlZC5wdXNoKGtleSk7XG4gICAgICAgICAgfSkoKTtcbiAgICAgICAgICBjb25zdCB0cmFja2VkID0gdGFzay5maW5hbGx5KCgpID0+IHtcbiAgICAgICAgICAgIGlmIChwZW5kaW5nTG9hZHMuZ2V0KGtleSkgPT09IHRyYWNrZWQpIHtcbiAgICAgICAgICAgICAgcGVuZGluZ0xvYWRzLmRlbGV0ZShrZXkpO1xuICAgICAgICAgICAgfVxuICAgICAgICAgIH0pO1xuICAgICAgICAgIHBlbmRpbmdMb2Fkcy5zZXQoa2V5LCB0cmFja2VkKTtcbiAgICAgICAgICByZXR1cm4gdHJhY2tlZDtcbiAgICAgICAgfSksXG4gICAgICApO1xuICAgICAgcmV0dXJuIHtsb2FkZWQsIGZhaWxlZH07XG4gICAgfSxcbiAgICBwbGF5QmdtLFxuICAgIHN0b3BCZ20sXG4gICAgcGxheVNmeChrZXlPclVybCwgb3B0cyA9IHt9KSB7XG4gICAgICBpZiAoZGlzcG9zZWQgfHwgbXV0ZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IGF1ZGlvQ3R4ID0gZW5zdXJlQ29udGV4dCgpO1xuICAgICAgaWYgKCFhdWRpb0N0eCB8fCBhdWRpb0N0eC5zdGF0ZSA9PT0gJ3N1c3BlbmRlZCcgfHwgIXNmeEdhaW4pIHJldHVybjtcbiAgICAgIGNvbnN0IG1pbkdhcCA9IG9wdHMubWluR2FwTXMgPz8gZGVmYXVsdFNmeE1pbkdhcE1zO1xuICAgICAgY29uc3QgdCA9IG5vdygpO1xuICAgICAgY29uc3QgcHJldiA9IGxhc3RTZnhBdC5nZXQoa2V5T3JVcmwpO1xuICAgICAgaWYgKG1pbkdhcCA+IDAgJiYgcHJldiAhPT0gdW5kZWZpbmVkICYmIHQgLSBwcmV2IDwgbWluR2FwKSByZXR1cm47XG4gICAgICBsYXN0U2Z4QXQuc2V0KGtleU9yVXJsLCB0KTtcblxuICAgICAgdm9pZCByZXNvbHZlQnVmZmVyKGtleU9yVXJsKS50aGVuKChidWZmZXIpID0+IHtcbiAgICAgICAgaWYgKGRpc3Bvc2VkIHx8IG11dGVkIHx8ICFidWZmZXIgfHwgIWN0eCB8fCAhc2Z4R2FpbikgcmV0dXJuO1xuICAgICAgICBjb25zdCBzb3VyY2UgPSBjdHguY3JlYXRlQnVmZmVyU291cmNlKCk7XG4gICAgICAgIGNvbnN0IGdhaW4gPSBjdHguY3JlYXRlR2FpbigpO1xuICAgICAgICBzb3VyY2UuYnVmZmVyID0gYnVmZmVyO1xuICAgICAgICBjb25zdCBiYXNlUmF0ZSA9IG9wdHMucmF0ZSA/PyAxO1xuICAgICAgICBjb25zdCBqaXR0ZXIgPSBvcHRzLmppdHRlciA/PyAwO1xuICAgICAgICBpZiAoc291cmNlLnBsYXliYWNrUmF0ZSkge1xuICAgICAgICAgIHNvdXJjZS5wbGF5YmFja1JhdGUudmFsdWUgPVxuICAgICAgICAgICAgaml0dGVyID4gMFxuICAgICAgICAgICAgICA/IE1hdGgubWF4KDAuMjUsIGJhc2VSYXRlICsgKE1hdGgucmFuZG9tKCkgKiAyIC0gMSkgKiBqaXR0ZXIpXG4gICAgICAgICAgICAgIDogYmFzZVJhdGU7XG4gICAgICAgIH1cbiAgICAgICAgZ2Fpbi5nYWluLnZhbHVlID0gY2xhbXAwMShvcHRzLnZvbHVtZSA/PyAxKTtcbiAgICAgICAgc291cmNlLmNvbm5lY3QoZ2Fpbik7XG4gICAgICAgIGdhaW4uY29ubmVjdChzZnhHYWluKTtcbiAgICAgICAgc291cmNlLnN0YXJ0KCk7XG4gICAgICB9KTtcbiAgICB9LFxuICAgIHNldE11dGVkKG5leHQpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gQm9vbGVhbihuZXh0KTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgICAgaWYgKG11dGVTdG9yYWdlS2V5KSB3cml0ZVNhdmVkTXV0ZShtdXRlU3RvcmFnZUtleSwgbXV0ZWQpO1xuICAgIH0sXG4gICAgdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIG11dGVFeHBsaWNpdGx5U2V0ID0gdHJ1ZTtcbiAgICAgIG11dGVkID0gIW11dGVkO1xuICAgICAgc3luY0dhaW5zKCk7XG4gICAgICBpZiAobXV0ZVN0b3JhZ2VLZXkpIHdyaXRlU2F2ZWRNdXRlKG11dGVTdG9yYWdlS2V5LCBtdXRlZCk7XG4gICAgICByZXR1cm4gbXV0ZWQ7XG4gICAgfSxcbiAgICBpc011dGVkOiAoKSA9PiBtdXRlZCxcbiAgICBzZXRCZ21Wb2x1bWUodm9sdW1lKSB7XG4gICAgICBiZ21Wb2x1bWUgPSBjbGFtcDAxKHZvbHVtZSk7XG4gICAgICBzeW5jR2FpbnMoKTtcbiAgICB9LFxuICAgIHNldFNmeFZvbHVtZSh2b2x1bWUpIHtcbiAgICAgIHNmeFZvbHVtZSA9IGNsYW1wMDEodm9sdW1lKTtcbiAgICAgIHN5bmNHYWlucygpO1xuICAgIH0sXG4gICAgZGlzcG9zZSgpIHtcbiAgICAgIGRpc3Bvc2VkID0gdHJ1ZTtcbiAgICAgIHN0b3BCZ20oKTtcbiAgICAgIGFib3J0LmFib3J0KCk7XG4gICAgICBjb25zdCB0b0Nsb3NlID0gY3R4O1xuICAgICAgY3R4ID0gbnVsbDtcbiAgICAgIG1hc3RlckdhaW4gPSBudWxsO1xuICAgICAgYmdtR2FpbiA9IG51bGw7XG4gICAgICBzZnhHYWluID0gbnVsbDtcbiAgICAgIHZvaWQgdG9DbG9zZT8uY2xvc2U/LigpLmNhdGNoKCgpID0+IHt9KTtcbiAgICB9LFxuICB9O1xufVxuIiwgImltcG9ydCB7IGNyZWF0ZUF1ZGlvLCB0eXBlIEF1ZGlvTWFuYWdlciB9IGZyb20gJ0BwaWxsb3dmb3J0L3dlYi1raXQvYXVkaW8nO1xuXG5leHBvcnQgdHlwZSBTZnhLZXkgPSAnY2xpY2snIHwgJ3BpbmcnIHwgJ2ZsaXAnIHwgJ3RocnVzdCcgfCAnYnVveScgfCAndGFuZ2xlJyB8ICdtaXNzJyB8ICd2aWN0b3J5JztcblxuZXhwb3J0IGNsYXNzIEF1ZGlvQ29udHJvbGxlciB7XG4gIHByaXZhdGUgYXVkaW86IEF1ZGlvTWFuYWdlcjtcbiAgcHJpdmF0ZSBsb2FkZWQgPSBmYWxzZTtcbiAgcHJpdmF0ZSBiZ21TdGFydGVkID0gZmFsc2U7XG5cbiAgY29uc3RydWN0b3IoKSB7XG4gICAgdGhpcy5hdWRpbyA9IGNyZWF0ZUF1ZGlvKHtcbiAgICAgIGJnbVZvbHVtZTogMC4zNCxcbiAgICAgIHNmeFZvbHVtZTogMC43MixcbiAgICAgIG11dGVTdG9yYWdlS2V5OiAncG9sYXJpdHlfc3ViX211dGVkJyxcbiAgICAgIGRlZmF1bHRTZnhNaW5HYXBNczogNDUsXG4gICAgfSk7XG4gIH1cblxuICBhc3luYyBwcmVsb2FkKCk6IFByb21pc2U8dm9pZD4ge1xuICAgIGlmICh0aGlzLmxvYWRlZCkgcmV0dXJuO1xuICAgIHRoaXMubG9hZGVkID0gdHJ1ZTtcbiAgICB0cnkge1xuICAgICAgYXdhaXQgdGhpcy5hdWRpby5sb2FkKHtcbiAgICAgICAgYmdtOiAnYXNzZXRzL2F1ZGlvL2JnbV9vY2Vhbi5tcDMnLFxuICAgICAgICBjbGljazogJ2Fzc2V0cy9hdWRpby9zZnhfY2xpY2sud2F2JyxcbiAgICAgICAgcGluZzogJ2Fzc2V0cy9hdWRpby9zZnhfcGluZy53YXYnLFxuICAgICAgICBmbGlwOiAnYXNzZXRzL2F1ZGlvL3NmeF9mbGlwLndhdicsXG4gICAgICAgIHRocnVzdDogJ2Fzc2V0cy9hdWRpby9zZnhfdGhydXN0LndhdicsXG4gICAgICAgIGJ1b3k6ICdhc3NldHMvYXVkaW8vc2Z4X2J1b3kud2F2JyxcbiAgICAgICAgdGFuZ2xlOiAnYXNzZXRzL2F1ZGlvL3NmeF90YW5nbGUud2F2JyxcbiAgICAgICAgbWlzczogJ2Fzc2V0cy9hdWRpby9zZnhfbWlzcy53YXYnLFxuICAgICAgICB2aWN0b3J5OiAnYXNzZXRzL2F1ZGlvL3NmeF92aWN0b3J5LndhdicsXG4gICAgICB9KTtcbiAgICB9IGNhdGNoIHtcbiAgICAgIC8vIE5vbi1mYXRhbCBpbiBoZWFkbGVzcyBvciBvZmZsaW5lIHRlc3QgZW52aXJvbm1lbnRzXG4gICAgfVxuICB9XG5cbiAgdW5sb2NrQW5kU3RhcnRCZ20oKTogdm9pZCB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBpZiAoIXRoaXMuYmdtU3RhcnRlZCkge1xuICAgICAgdGhpcy5iZ21TdGFydGVkID0gdHJ1ZTtcbiAgICAgIHRoaXMuYXVkaW8ucGxheUJnbSgnYmdtJywgeyBsb29wOiB0cnVlLCB2b2x1bWU6IDAuMzQsIGZhZGVNczogNjAwIH0pO1xuICAgIH1cbiAgfVxuXG4gIHBsYXkoa2V5OiBTZnhLZXksIG9wdHM/OiB7IHZvbHVtZT86IG51bWJlcjsgcmF0ZT86IG51bWJlcjsgaml0dGVyPzogbnVtYmVyIH0pOiB2b2lkIHtcbiAgICB0aGlzLmF1ZGlvLnBsYXlTZngoa2V5LCBvcHRzKTtcbiAgfVxuXG4gIHRvZ2dsZU11dGUoKTogYm9vbGVhbiB7XG4gICAgdGhpcy5hdWRpby51bmxvY2soKTtcbiAgICBjb25zdCBtdXRlZCA9IHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgIHJldHVybiBtdXRlZDtcbiAgfVxuXG4gIGlzTXV0ZWQoKTogYm9vbGVhbiB7XG4gICAgcmV0dXJuIHRoaXMuYXVkaW8uaXNNdXRlZCgpO1xuICB9XG59XG4iLCAiaW1wb3J0IHR5cGUgeyBPY2VhblNjZW5lIH0gZnJvbSAnLi9PY2VhblNjZW5lJztcbmltcG9ydCB0eXBlIHsgQXVkaW9Db250cm9sbGVyIH0gZnJvbSAnLi9hdWRpbyc7XG5pbXBvcnQgeyBmb3JtYXRDb29yZCB9IGZyb20gJy4vbWF0aCc7XG5pbXBvcnQgdHlwZSB7IEV2YWx1YXRpb25SZXN1bHQsIEdhbWVTdGF0ZVNuYXBzaG90LCBMZXZlbENvbmZpZyB9IGZyb20gJy4uL3R5cGVzJztcblxuZXhwb3J0IGNsYXNzIFVJQ29udHJvbGxlciB7XG4gIHByaXZhdGUgdGl0bGVPdmVybGF5OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBzdGFydEJ0bjogSFRNTEJ1dHRvbkVsZW1lbnQ7XG4gIHByaXZhdGUgdWlMYXllcjogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkTGV2ZWw6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNlY3Rvck5hbWU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGh1ZFNjb3JlOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRUYXJnZXRQbGF0ZTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgaHVkVGFyZ2V0OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBodWRDdXJyZW50OiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBtdXRlQnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGVxRGlzcGxheTogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgcG9sYXJpdHlTdHJpcDogSFRNTEVsZW1lbnQ7XG4gIHByaXZhdGUgY2hpcEJhbms6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIHJlc2V0QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcbiAgcHJpdmF0ZSBsYXVuY2hCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuXG4gIHByaXZhdGUgZmVlZGJhY2tCYW5uZXI6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrVGl0bGU6IEhUTUxFbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrRGV0YWlsOiBIVE1MRWxlbWVudDtcbiAgcHJpdmF0ZSBmZWVkYmFja1ByaW1hcnlCdG46IEhUTUxCdXR0b25FbGVtZW50O1xuICBwcml2YXRlIGZlZWRiYWNrU2Vjb25kYXJ5QnRuOiBIVE1MQnV0dG9uRWxlbWVudDtcblxuICBwcml2YXRlIGxhdGVzdFBoYXNlID0gJ3RpdGxlJztcbiAgcHJpdmF0ZSBlcUZhY3RvckVsZW1lbnRzOiBIVE1MRWxlbWVudFtdID0gW107XG5cbiAgY29uc3RydWN0b3IoXG4gICAgcHJpdmF0ZSBzY2VuZTogT2NlYW5TY2VuZSxcbiAgICBwcml2YXRlIGF1ZGlvOiBBdWRpb0NvbnRyb2xsZXIsXG4gICkge1xuICAgIHRoaXMudGl0bGVPdmVybGF5ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3RpdGxlLW92ZXJsYXknKSE7XG4gICAgdGhpcy5zdGFydEJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdzdGFydC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcbiAgICB0aGlzLnVpTGF5ZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgndWktbGF5ZXInKSE7XG4gICAgdGhpcy5odWRMZXZlbCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdodWQtbGV2ZWwnKSE7XG4gICAgdGhpcy5odWRTZWN0b3JOYW1lID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zZWN0b3ItbmFtZScpITtcbiAgICB0aGlzLmh1ZFNjb3JlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC1zY29yZScpITtcbiAgICB0aGlzLmh1ZFRhcmdldFBsYXRlID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2h1ZC10YXJnZXQtcGxhdGUnKSE7XG4gICAgdGhpcy5odWRUYXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLXRhcmdldCcpITtcbiAgICB0aGlzLmh1ZEN1cnJlbnQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnaHVkLWN1cnJlbnQnKSE7XG4gICAgdGhpcy5tdXRlQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ211dGUtYnRuJykgYXMgSFRNTEJ1dHRvbkVsZW1lbnQ7XG5cbiAgICB0aGlzLmVxRGlzcGxheSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdlcXVhdGlvbi1kaXNwbGF5JykhO1xuICAgIHRoaXMucG9sYXJpdHlTdHJpcCA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdwb2xhcml0eS1zdHJpcCcpITtcbiAgICB0aGlzLmNoaXBCYW5rID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2NoaXAtYmFuaycpITtcbiAgICB0aGlzLnJlc2V0QnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ3Jlc2V0LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMubGF1bmNoQnRuID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2xhdW5jaC1idG4nKSBhcyBIVE1MQnV0dG9uRWxlbWVudDtcblxuICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stYmFubmVyJykhO1xuICAgIHRoaXMuZmVlZGJhY2tUaXRsZSA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay10aXRsZScpITtcbiAgICB0aGlzLmZlZWRiYWNrRGV0YWlsID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoJ2ZlZWRiYWNrLWRldGFpbCcpITtcbiAgICB0aGlzLmZlZWRiYWNrUHJpbWFyeUJ0biA9IGRvY3VtZW50LmdldEVsZW1lbnRCeUlkKCdmZWVkYmFjay1wcmltYXJ5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuICAgIHRoaXMuZmVlZGJhY2tTZWNvbmRhcnlCdG4gPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZCgnZmVlZGJhY2stc2Vjb25kYXJ5LWJ0bicpIGFzIEhUTUxCdXR0b25FbGVtZW50O1xuXG4gICAgdGhpcy5iaW5kQ29udHJvbHMoKTtcbiAgICB0aGlzLmJpbmRTY2VuZUV2ZW50cygpO1xuICAgIHRoaXMudXBkYXRlTXV0ZUxhYmVsKCk7XG4gIH1cblxuICBwcml2YXRlIGJpbmRDb250cm9scygpOiB2b2lkIHtcbiAgICBjb25zdCBoYW5kbGVTdGFydCA9ICgpOiB2b2lkID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMudGl0bGVPdmVybGF5LmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy51aUxheWVyLmNsYXNzTGlzdC5yZW1vdmUoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NlbmUuc3RhcnRHYW1lKCk7XG4gICAgfTtcblxuICAgIHRoaXMuc3RhcnRCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCBoYW5kbGVTdGFydCk7XG4gICAgdGhpcy50aXRsZU92ZXJsYXkuYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoZSkgPT4ge1xuICAgICAgaWYgKGUudGFyZ2V0ID09PSB0aGlzLnRpdGxlT3ZlcmxheSkge1xuICAgICAgICBoYW5kbGVTdGFydCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgdGhpcy5tdXRlQnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby50b2dnbGVNdXRlKCk7XG4gICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5yZXNldEJ0bi5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IHtcbiAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnaGlkZGVuJyk7XG4gICAgICB0aGlzLnNjZW5lLnJlc2V0RXhwcmVzc2lvbigpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5sYXVuY2hCdG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICB0aGlzLmF1ZGlvLnVubG9ja0FuZFN0YXJ0QmdtKCk7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgICAgdGhpcy5zY2VuZS5sYXVuY2goKTtcbiAgICB9KTtcblxuICAgIHRoaXMuZmVlZGJhY2tQcmltYXJ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIGlmICh0aGlzLmxhdGVzdFBoYXNlID09PSAnY2FwdHVyZWQnIHx8IHRoaXMubGF0ZXN0UGhhc2UgPT09ICd2aWN0b3J5Jykge1xuICAgICAgICB0aGlzLnNjZW5lLm5leHRMZXZlbCgpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgdGhpcy5zY2VuZS5yZXRyeUFmdGVyUnVuKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICB0aGlzLmZlZWRiYWNrU2Vjb25kYXJ5QnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgdGhpcy5hdWRpby51bmxvY2tBbmRTdGFydEJnbSgpO1xuICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMuc2NlbmUucmVzZXRFeHByZXNzaW9uKCk7XG4gICAgfSk7XG5cbiAgICAvLyBLZXlib2FyZCBzaG9ydGN1dHMgZm9yIGRlc2t0b3AgYWNjZXNzaWJpbGl0eVxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKCdrZXlkb3duJywgKGUpID0+IHtcbiAgICAgIGlmIChlLnJlcGVhdCkgcmV0dXJuO1xuXG4gICAgICBpZiAoZS5rZXkgPT09ICdtJyB8fCBlLmtleSA9PT0gJ00nKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udG9nZ2xlTXV0ZSgpO1xuICAgICAgICB0aGlzLnVwZGF0ZU11dGVMYWJlbCgpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmxhdGVzdFBoYXNlID09PSAndGl0bGUnKSB7XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIGhhbmRsZVN0YXJ0KCk7XG4gICAgICAgIH1cbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBpZiAodGhpcy5sYXRlc3RQaGFzZSA9PT0gJ2NhcHR1cmVkJyB8fCB0aGlzLmxhdGVzdFBoYXNlID09PSAndmljdG9yeScpIHtcbiAgICAgICAgaWYgKGUua2V5ID09PSAnRW50ZXInIHx8IGUua2V5ID09PSAnICcpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLm5leHRMZXZlbCgpO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHRoaXMubGF0ZXN0UGhhc2UgPT09ICd0YW5nbGVkJyB8fCB0aGlzLmxhdGVzdFBoYXNlID09PSAnbWlzc2VkJykge1xuICAgICAgICBpZiAoZS5rZXkgPT09ICdFbnRlcicgfHwgZS5rZXkgPT09ICcgJyB8fCBlLmtleSA9PT0gJ3InIHx8IGUua2V5ID09PSAnUicpIHtcbiAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLnJldHJ5QWZ0ZXJSdW4oKTtcbiAgICAgICAgfVxuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIGlmICh0aGlzLmxhdGVzdFBoYXNlID09PSAncHJvZ3JhbW1pbmcnKSB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgY29uc3QgbnVtID0gcGFyc2VJbnQoZS5rZXksIDEwKTtcbiAgICAgICAgaWYgKCFOdW1iZXIuaXNOYU4obnVtKSAmJiBudW0gPj0gMSAmJiBudW0gPD0gOCkge1xuICAgICAgICAgIHRoaXMuc2NlbmUuc2VsZWN0Q2hpcEJ5SW5kZXgobnVtIC0gMSk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0VudGVyJyB8fCBlLmtleSA9PT0gJyAnKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUubGF1bmNoKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0JhY2tzcGFjZScgfHwgZS5rZXkgPT09ICdyJyB8fCBlLmtleSA9PT0gJ1InKSB7XG4gICAgICAgICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUucmVzZXRFeHByZXNzaW9uKCk7XG4gICAgICAgICAgcmV0dXJuO1xuICAgICAgICB9XG4gICAgICAgIGlmIChlLmtleSA9PT0gJ0Fycm93TGVmdCcpIHtcbiAgICAgICAgICB0aGlzLnNjZW5lLnNldEFjdGl2ZVNsb3QoTWF0aC5tYXgoMCwgdGhpcy5zY2VuZS5nZXRBY3RpdmVTbG90SW5kZXgoKSAtIDEpKTtcbiAgICAgICAgfSBlbHNlIGlmIChlLmtleSA9PT0gJ0Fycm93UmlnaHQnIHx8IGUua2V5ID09PSAnVGFiJykge1xuICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgICAgICBjb25zdCBsdmwgPSB0aGlzLnNjZW5lLmdldEN1cnJlbnRMZXZlbCgpO1xuICAgICAgICAgIHRoaXMuc2NlbmUuc2V0QWN0aXZlU2xvdCgodGhpcy5zY2VuZS5nZXRBY3RpdmVTbG90SW5kZXgoKSArIDEpICUgbHZsLnNsb3RDb3VudCk7XG4gICAgICAgIH1cbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgYmluZFNjZW5lRXZlbnRzKCk6IHZvaWQge1xuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdzdGF0ZUNoYW5nZWQnLCAoc25hcCwgZXZhbFJlcywgbGV2ZWwpID0+IHtcbiAgICAgIHRoaXMucmVuZGVyU3RhdGUoc25hcCwgZXZhbFJlcywgbGV2ZWwpO1xuICAgIH0pO1xuXG4gICAgdGhpcy5zY2VuZS5idXMub24oJ2lnbml0aW9uU3RlcCcsIChzdGVwSW5kZXgpID0+IHtcbiAgICAgIHRoaXMuZXFGYWN0b3JFbGVtZW50cy5mb3JFYWNoKChlbCwgaWR4KSA9PiB7XG4gICAgICAgIGVsLmNsYXNzTGlzdC50b2dnbGUoJ3B1bHNlLXN0ZXAnLCBpZHggPT09IHN0ZXBJbmRleCk7XG4gICAgICB9KTtcbiAgICB9KTtcblxuICAgIHRoaXMuc2NlbmUuYnVzLm9uKCdvdXRjb21lJywgKHBheWxvYWQpID0+IHtcbiAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJywgJ3N1Y2Nlc3MnLCAnZGFuZ2VyJywgJ3dhcm4nKTtcbiAgICAgIGlmIChwYXlsb2FkLmtpbmQgPT09ICdjYXB0dXJlZCcgfHwgcGF5bG9hZC5raW5kID09PSAndmljdG9yeScpIHtcbiAgICAgICAgdGhpcy5mZWVkYmFja0Jhbm5lci5jbGFzc0xpc3QuYWRkKCdzdWNjZXNzJyk7XG4gICAgICB9IGVsc2UgaWYgKHBheWxvYWQua2luZCA9PT0gJ3RhbmdsZWQnKSB7XG4gICAgICAgIHRoaXMuZmVlZGJhY2tCYW5uZXIuY2xhc3NMaXN0LmFkZCgnZGFuZ2VyJyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ3dhcm4nKTtcbiAgICAgIH1cbiAgICAgIHRoaXMuZmVlZGJhY2tUaXRsZS50ZXh0Q29udGVudCA9IHBheWxvYWQudGl0bGU7XG4gICAgICB0aGlzLmZlZWRiYWNrRGV0YWlsLnRleHRDb250ZW50ID0gcGF5bG9hZC5kZXRhaWw7XG4gICAgICB0aGlzLmZlZWRiYWNrUHJpbWFyeUJ0bi50ZXh0Q29udGVudCA9IHBheWxvYWQucHJpbWFyeUxhYmVsO1xuICAgICAgdGhpcy5mZWVkYmFja1NlY29uZGFyeUJ0bi5jbGFzc0xpc3QudG9nZ2xlKCdoaWRkZW4nLCAhcGF5bG9hZC5zaG93U2Vjb25kYXJ5KTtcbiAgICB9KTtcbiAgfVxuXG4gIHByaXZhdGUgdXBkYXRlTXV0ZUxhYmVsKCk6IHZvaWQge1xuICAgIHRoaXMubXV0ZUJ0bi50ZXh0Q29udGVudCA9IHRoaXMuYXVkaW8uaXNNdXRlZCgpID8gJ01VVEVEJyA6ICdBVURJTyBPTic7XG4gIH1cblxuICBwcml2YXRlIHJlbmRlclN0YXRlKHNuYXA6IEdhbWVTdGF0ZVNuYXBzaG90LCBldmFsUmVzOiBFdmFsdWF0aW9uUmVzdWx0LCBsZXZlbDogTGV2ZWxDb25maWcpOiB2b2lkIHtcbiAgICB0aGlzLmxhdGVzdFBoYXNlID0gc25hcC5waGFzZTtcblxuICAgIGlmIChzbmFwLnBoYXNlID09PSAndGl0bGUnKSB7XG4gICAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QucmVtb3ZlKCdoaWRkZW4nKTtcbiAgICAgIHRoaXMudWlMYXllci5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB0aGlzLnRpdGxlT3ZlcmxheS5jbGFzc0xpc3QuYWRkKCdoaWRkZW4nKTtcbiAgICB0aGlzLnVpTGF5ZXIuY2xhc3NMaXN0LnJlbW92ZSgnaGlkZGVuJyk7XG5cbiAgICBpZiAoc25hcC5waGFzZSA9PT0gJ3Byb2dyYW1taW5nJyB8fCBzbmFwLnBoYXNlID09PSAnaWduaXRpbmcnIHx8IHNuYXAucGhhc2UgPT09ICdtb3ZpbmcnKSB7XG4gICAgICB0aGlzLmZlZWRiYWNrQmFubmVyLmNsYXNzTGlzdC5hZGQoJ2hpZGRlbicpO1xuICAgIH1cblxuICAgIC8vIFRvcCBUZWxlbWV0cnkgQmFyXG4gICAgdGhpcy5odWRMZXZlbC50ZXh0Q29udGVudCA9IGAke3NuYXAubGV2ZWxJbmRleCArIDF9IC8gJHtzbmFwLmxldmVsQ291bnR9YDtcbiAgICB0aGlzLmh1ZFNlY3Rvck5hbWUudGV4dENvbnRlbnQgPSBsZXZlbC5uYW1lO1xuICAgIHRoaXMuaHVkU2NvcmUudGV4dENvbnRlbnQgPSBgU0NPUkUgJHtzbmFwLnNjb3JlfWA7XG4gICAgdGhpcy5odWRUYXJnZXQudGV4dENvbnRlbnQgPSBmb3JtYXRDb29yZChsZXZlbC50YXJnZXRDb29yZCk7XG4gICAgdGhpcy5odWRUYXJnZXRQbGF0ZS5jbGFzc0xpc3QudG9nZ2xlKCduZWcnLCBsZXZlbC50YXJnZXRDb29yZCA8IDApO1xuXG4gICAgY29uc3Qga3QgPSBNYXRoLmFicyhsZXZlbC5jdXJyZW50S25vdHMpLnRvRml4ZWQoMSk7XG4gICAgY29uc3QgYXJyb3cgPSBsZXZlbC5jdXJyZW50S25vdHMgPj0gMCA/ICdcdTIxOTInIDogJ1x1MjE5MCc7XG4gICAgdGhpcy5odWRDdXJyZW50LnRleHRDb250ZW50ID0gYCR7a3R9IGt0ICR7YXJyb3d9YDtcblxuICAgIC8vIEVxdWF0aW9uIEJ1aWxkZXJcbiAgICB0aGlzLmVxRGlzcGxheS5pbm5lckhUTUwgPSAnJztcbiAgICB0aGlzLmVxRmFjdG9yRWxlbWVudHMgPSBbXTtcbiAgICBjb25zdCBhY3RpdmVTbG90ID0gdGhpcy5zY2VuZS5nZXRBY3RpdmVTbG90SW5kZXgoKTtcblxuICAgIGZvciAoY29uc3QgcGFydCBvZiBsZXZlbC5wYXJ0cykge1xuICAgICAgaWYgKHBhcnQua2luZCA9PT0gJ3BhcmVuJykge1xuICAgICAgICBjb25zdCBzcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgc3AuY2xhc3NOYW1lID0gJ2VxLXBhcmVuJztcbiAgICAgICAgc3AudGV4dENvbnRlbnQgPSBwYXJ0LnBhcmVuID8/ICcnO1xuICAgICAgICB0aGlzLmVxRGlzcGxheS5hcHBlbmRDaGlsZChzcCk7XG4gICAgICB9IGVsc2UgaWYgKHBhcnQua2luZCA9PT0gJ29wJykge1xuICAgICAgICBjb25zdCBzcCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgICAgc3AuY2xhc3NOYW1lID0gJ2VxLW9wJztcbiAgICAgICAgc3AudGV4dENvbnRlbnQgPSBwYXJ0Lm9wID09PSAnbXVsJyA/ICdcdTAwRDcnIDogJ1x1MDBGNyc7XG4gICAgICAgIHRoaXMuZXFEaXNwbGF5LmFwcGVuZENoaWxkKHNwKTtcbiAgICAgIH0gZWxzZSBpZiAocGFydC5raW5kID09PSAnZml4ZWQnICYmIHBhcnQuZmFjdG9yKSB7XG4gICAgICAgIGNvbnN0IHNwID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgICBzcC5jbGFzc05hbWUgPSBgZXEtdG9rZW4gJHtwYXJ0LmZhY3Rvci5pc05lZ2F0aXZlID8gJ25lZycgOiAncG9zJ31gO1xuICAgICAgICBzcC50ZXh0Q29udGVudCA9IHBhcnQuZmFjdG9yLmxhYmVsO1xuICAgICAgICB0aGlzLmVxRGlzcGxheS5hcHBlbmRDaGlsZChzcCk7XG4gICAgICAgIHRoaXMuZXFGYWN0b3JFbGVtZW50cy5wdXNoKHNwKTtcbiAgICAgIH0gZWxzZSBpZiAocGFydC5raW5kID09PSAnc2xvdCcgJiYgcGFydC5zbG90SW5kZXggIT09IHVuZGVmaW5lZCkge1xuICAgICAgICBjb25zdCBzSWR4ID0gcGFydC5zbG90SW5kZXg7XG4gICAgICAgIGNvbnN0IGNob3NlbkxhYmVsID0gc25hcC5zZWxlY3RlZFNsb3RzW3NJZHhdO1xuICAgICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgICAgYnRuLnR5cGUgPSAnYnV0dG9uJztcbiAgICAgICAgYnRuLmNsYXNzTmFtZSA9ICdlcS1zbG90JztcbiAgICAgICAgaWYgKHNJZHggPT09IGFjdGl2ZVNsb3QgJiYgc25hcC5waGFzZSA9PT0gJ3Byb2dyYW1taW5nJykge1xuICAgICAgICAgIGJ0bi5jbGFzc0xpc3QuYWRkKCdhY3RpdmUnKTtcbiAgICAgICAgfVxuICAgICAgICBpZiAoY2hvc2VuTGFiZWwgIT09IG51bGwpIHtcbiAgICAgICAgICBjb25zdCBpc05lZyA9IGNob3NlbkxhYmVsLnN0YXJ0c1dpdGgoJy0nKTtcbiAgICAgICAgICBidG4uY2xhc3NMaXN0LmFkZCgnZmlsbGVkJywgaXNOZWcgPyAnbmVnJyA6ICdwb3MnKTtcbiAgICAgICAgICBidG4udGV4dENvbnRlbnQgPSBjaG9zZW5MYWJlbDtcbiAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICBidG4udGV4dENvbnRlbnQgPSAnPyc7XG4gICAgICAgIH1cbiAgICAgICAgYnRuLmRpc2FibGVkID0gc25hcC5waGFzZSAhPT0gJ3Byb2dyYW1taW5nJztcbiAgICAgICAgYnRuLmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4ge1xuICAgICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgICB0aGlzLnNjZW5lLnNldEFjdGl2ZVNsb3Qoc0lkeCk7XG4gICAgICAgIH0pO1xuICAgICAgICB0aGlzLmVxRGlzcGxheS5hcHBlbmRDaGlsZChidG4pO1xuICAgICAgICB0aGlzLmVxRmFjdG9yRWxlbWVudHMucHVzaChidG4pO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFBvbGFyaXR5IENhc2NhZGUgU3RyaXBcbiAgICB0aGlzLnBvbGFyaXR5U3RyaXAuaW5uZXJIVE1MID0gJyc7XG4gICAgZm9yIChjb25zdCBzdGVwIG9mIGV2YWxSZXMuc3RlcHMpIHtcbiAgICAgIGNvbnN0IGJhZGdlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgICAgYmFkZ2UuY2xhc3NOYW1lID0gYHBvbC1iYWRnZSAke3N0ZXAuaXNOZWdhdGl2ZSA/ICduZWcnIDogJ3Bvcyd9YDtcbiAgICAgIGJhZGdlLnRleHRDb250ZW50ID0gc3RlcC5pc05lZ2F0aXZlID8gYCR7c3RlcC5sYWJlbH0gXHUyMUJCMTgwXHUwMEIwYCA6IGAke3N0ZXAubGFiZWx9IFx1MjE5MmA7XG4gICAgICB0aGlzLnBvbGFyaXR5U3RyaXAuYXBwZW5kQ2hpbGQoYmFkZ2UpO1xuICAgIH1cbiAgICBjb25zdCBzdW1tYXJ5ID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpO1xuICAgIHN1bW1hcnkuY2xhc3NOYW1lID0gJ3BvbC1zdW1tYXJ5JztcbiAgICBzdW1tYXJ5LnN0eWxlLmNvbG9yID0gZXZhbFJlcy5maW5hbEhlYWRpbmcgPiAwID8gJyMzOGU4ZmYnIDogJyNmZjlmMmUnO1xuICAgIHN1bW1hcnkudGV4dENvbnRlbnQgPSBldmFsUmVzLnN1bW1hcnlUZXh0O1xuICAgIHRoaXMucG9sYXJpdHlTdHJpcC5hcHBlbmRDaGlsZChzdW1tYXJ5KTtcblxuICAgIC8vIEZhY3RvciBDaGlwIEJhbmtcbiAgICB0aGlzLmNoaXBCYW5rLmlubmVySFRNTCA9ICcnO1xuICAgIGxldmVsLmNob2ljZXMuZm9yRWFjaCgoY2hpcCwgaWR4KSA9PiB7XG4gICAgICBjb25zdCBidG4gPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdidXR0b24nKTtcbiAgICAgIGJ0bi50eXBlID0gJ2J1dHRvbic7XG4gICAgICBidG4uY2xhc3NOYW1lID0gYGZhY3Rvci1jaGlwICR7Y2hpcC5pc05lZ2F0aXZlID8gJ25lZycgOiAncG9zJ31gO1xuICAgICAgYnRuLmRpc2FibGVkID0gc25hcC5waGFzZSAhPT0gJ3Byb2dyYW1taW5nJztcblxuICAgICAgY29uc3Qga2V5SGludCA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3NwYW4nKTtcbiAgICAgIGtleUhpbnQuY2xhc3NOYW1lID0gJ2NoaXAta2V5JztcbiAgICAgIGtleUhpbnQudGV4dENvbnRlbnQgPSBTdHJpbmcoaWR4ICsgMSk7XG4gICAgICBidG4uYXBwZW5kQ2hpbGQoa2V5SGludCk7XG4gICAgICBidG4uYXBwZW5kQ2hpbGQoZG9jdW1lbnQuY3JlYXRlVGV4dE5vZGUoY2hpcC5sYWJlbCkpO1xuXG4gICAgICBidG4uYWRkRXZlbnRMaXN0ZW5lcignY2xpY2snLCAoKSA9PiB7XG4gICAgICAgIHRoaXMuYXVkaW8udW5sb2NrQW5kU3RhcnRCZ20oKTtcbiAgICAgICAgdGhpcy5zY2VuZS5zZWxlY3RDaGlwQnlJbmRleChpZHgpO1xuICAgICAgfSk7XG4gICAgICB0aGlzLmNoaXBCYW5rLmFwcGVuZENoaWxkKGJ0bik7XG4gICAgfSk7XG5cbiAgICAvLyBMYXVuY2ggJiBSZXNldCBCdXR0b25zXG4gICAgdGhpcy5sYXVuY2hCdG4uZGlzYWJsZWQgPSAhKHNuYXAucGhhc2UgPT09ICdwcm9ncmFtbWluZycgJiYgZXZhbFJlcy5jb21wbGV0ZSAmJiBldmFsUmVzLnZhbGlkKTtcbiAgICB0aGlzLnJlc2V0QnRuLmRpc2FibGVkID0gc25hcC5waGFzZSA9PT0gJ2ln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
